'use strict';

// Philippine BIR 8% Flat Income Tax vs Graduated Income Tax (40% OSD / Itemized) + 3% Percentage Tax
// Powered by self-contained calculator-kit deterministic BigInt engine (calc-kit.js + calc-descriptor.js).
// Legal basis: NIRC Sec. 24(A)(2)(b) (TRAIN Law RA 10963), Sec. 34(L) (40% OSD), Sec. 116 (3% PT), EOPT Act (RA 11976).

const isCommonJsNode = typeof module !== 'undefined' && typeof document === 'undefined';
const kit = isCommonJsNode ? require('./calc-kit.js') : globalThis.CalculatorKit;
const descriptor = isCommonJsNode ? require('./calc-descriptor.js') : globalThis.CalculatorDescriptor;

if (!kit || !descriptor) {
  throw new Error('calculator-kit runtime or descriptor failed to load before calc.js');
}

const STORAGE_KEY = 'ph-bir-8pct.state.v1';
const ACTIVE_EVAL_DATE = '2026-12-31';
const KIT_ENGINE = kit.createCalculatorEngine(descriptor);

const LAW_META = Object.freeze({
  region: descriptor.LAW_META.region,
  taxYear: descriptor.LAW_META.taxYear,
  effectiveFrom: descriptor.LAW_META.effectiveFrom,
  effectiveTo: descriptor.LAW_META.effectiveTo,
  reviewDue: descriptor.LAW_META.reviewDue,
  authority: descriptor.LAW_META.authority,
  officialUrl: descriptor.LAW_META.officialUrl,
  timeZone: descriptor.LAW_META.timeZone
});

const VAT_THRESHOLD_CENTAVOS = 300_000_000;      // PHP 3,000,000.00
const EXEMPT_250K_CENTAVOS = 25_000_000;         // PHP 250,000.00
const MAX_AMOUNT_CENTAVOS = 100_000_000_000;     // PHP 1,000,000,000.00 (1B cap)
const DEFAULT_GROSS_CENTAVOS = 120_000_000;      // PHP 1,200,000.00 (PHP 100k/mo freelancer sample)

// TRAIN Law 2023+ permanent graduated income tax brackets (mirrored from descriptor params for display/compat)
const GRADUATED_BRACKETS = Object.freeze([
  Object.freeze({ min: 0, max: 25_000_000, base: 0, ratePct: 0, label: 'Up to ₱250k (0%)' }),
  Object.freeze({ min: 25_000_000, max: 40_000_000, base: 0, ratePct: 15, label: '₱250k–₱400k (15%)' }),
  Object.freeze({ min: 40_000_000, max: 80_000_000, base: 2_250_000, ratePct: 20, label: '₱400k–₱800k (20%)' }),
  Object.freeze({ min: 80_000_000, max: 200_000_000, base: 10_250_000, ratePct: 25, label: '₱800k–₱2M (25%)' }),
  Object.freeze({ min: 200_000_000, max: 800_000_000, base: 40_250_000, ratePct: 30, label: '₱2M–₱8M (30%)' }),
  Object.freeze({ min: 800_000_000, max: Infinity, base: 220_250_000, ratePct: 35, label: 'Over ₱8M (35%)' })
]);

const BRACKET_LABEL_BY_RATE = Object.freeze(
  Object.fromEntries(GRADUATED_BRACKETS.map(b => [b.ratePct, b.label]))
);

function parseIsoDateUtc(isoDate) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || '').trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]) - 1;
  const day = Number(m[3]);
  const utc = Date.UTC(year, month, day);
  const check = new Date(utc);
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month || check.getUTCDate() !== day) {
    return null;
  }
  return utc;
}

function isLawReviewDue(meta = LAW_META, nowMs = Date.now()) {
  const dueUtc = parseIsoDateUtc(meta?.reviewDue);
  if (dueUtc === null) return false;
  const d = new Date(nowMs);
  const todayUtc = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  return todayUtc >= dueUtc;
}

function daysUntilReviewDue(meta = LAW_META, nowMs = Date.now()) {
  const dueUtc = parseIsoDateUtc(meta?.reviewDue);
  if (dueUtc === null) return null;
  const d = new Date(nowMs);
  const todayUtc = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  return Math.round((dueUtc - todayUtc) / 86_400_000);
}

// Strict parser backed by calculator-kit (rejects negatives, unicode minus, malformed grouping, >2 decimals, >₱1B).
// Optional single leading ₱ currency symbol is allowed when pasting formatted PHP values.
function parseStrictPhpField(raw, { required = true } = {}) {
  let str;
  if (raw === undefined || raw === null) {
    str = '';
  } else if (typeof raw === 'number') {
    if (!Number.isFinite(raw)) {
      return { status: 'invalid', value: null, centavos: null, reason: 'non-finite', raw: String(raw) };
    }
    str = String(raw);
  } else {
    str = String(raw);
  }
  const trimmed = str.trim();
  if (!trimmed) {
    if (!required) return { status: 'ok', value: 0n, centavos: 0, wasEmpty: true, normalized: '0.00' };
    return { status: 'missing', value: null, centavos: null, reason: 'empty' };
  }
  const cleaned = trimmed.replace(/^₱[\s\u00a0]*/, '');
  if (!cleaned) {
    if (!required) return { status: 'ok', value: 0n, centavos: 0, wasEmpty: true, normalized: '0.00' };
    return { status: 'missing', value: null, centavos: null, reason: 'empty' };
  }
  const parsed = kit.parseStrictInputNumber(cleaned, {
    digits: 2,
    decimal: '.',
    group: ',',
    allowGrouping: true,
    signed: false,
    min: 0n,
    max: BigInt(MAX_AMOUNT_CENTAVOS)
  });
  if (parsed.status !== 'ok') {
    return { status: parsed.status, value: null, centavos: null, reason: parsed.reason };
  }
  return {
    status: 'ok',
    value: parsed.value,
    centavos: kit.toSafeIntegerOrThrow(parsed.value),
    wasEmpty: false,
    normalized: kit.formatMinorToDecimalString(parsed.value, 2, '.')
  };
}

// Legacy numeric convenience helper (clamps invalid to 0 for backward compat with callers expecting integer centavos).
function parsePhpToCentavos(raw) {
  const res = parseStrictPhpField(raw, { required: true });
  return res.status === 'ok' ? res.centavos : 0;
}

function clampCentavos(val, fallback = 0) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(MAX_AMOUNT_CENTAVOS, Math.max(0, Math.round(n)));
}

function centavosToEngineString(centavos) {
  return kit.formatMinorToDecimalString(BigInt(clampCentavos(centavos, 0)), 2, '.');
}

function formatPhp(centavos, opts = {}) {
  const { decimals = 2, compact = false } = opts;
  const negative = centavos < 0;
  const absVal = Math.abs(Math.round(centavos)) / 100;
  const prefix = negative ? '-₱' : '₱';
  if (compact && absVal >= 1_000_000) {
    return `${prefix}${(absVal / 1_000_000).toFixed(2).replace(/\.00$/, '')}M`;
  }
  try {
    return prefix + new Intl.NumberFormat('en-PH', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    }).format(absVal);
  } catch {
    return prefix + absVal.toFixed(decimals);
  }
}

function formatPct(rateRatio) {
  if (!Number.isFinite(rateRatio)) return '0.00%';
  return `${(rateRatio * 100).toFixed(2)}%`;
}

function computeGraduatedIncomeTax(taxableCentavos) {
  const taxable = Math.max(0, Math.round(taxableCentavos));
  for (const b of GRADUATED_BRACKETS) {
    if (taxable <= b.max) {
      const excess = BigInt(Math.max(0, taxable - b.min));
      const excessTax = kit.divRoundBigInt(excess * BigInt(b.ratePct), 100n, 'HALF_UP');
      return {
        taxableCentavos: taxable,
        incomeTaxCentavos: b.base + Number(excessTax),
        bracketLabel: b.label,
        marginalRatePct: b.ratePct
      };
    }
  }
  return { taxableCentavos: taxable, incomeTaxCentavos: 0, bracketLabel: 'Up to ₱250k (0%)', marginalRatePct: 0 };
}

function inverseGraduatedIncomeTax(targetTaxCentavos) {
  const target = Math.max(0, Math.round(targetTaxCentavos));
  if (target <= 0) return EXEMPT_250K_CENTAVOS;
  for (let i = 1; i < GRADUATED_BRACKETS.length; i++) {
    const b = GRADUATED_BRACKETS[i];
    const maxTaxInBracket = Number.isFinite(b.max)
      ? b.base + Math.round(((b.max - b.min) * b.ratePct) / 100)
      : Infinity;
    if (target <= maxTaxInBracket) {
      const excessNeeded = Number(kit.divRoundBigInt(BigInt(target - b.base) * 100n, BigInt(b.ratePct), 'HALF_UP'));
      return b.min + excessNeeded;
    }
  }
  return 0;
}

function normalizeState(raw = {}) {
  const obj = raw && typeof raw === 'object' ? raw : {};
  const grossCentavos = obj.grossCentavos !== undefined
    ? clampCentavos(obj.grossCentavos, DEFAULT_GROSS_CENTAVOS)
    : DEFAULT_GROSS_CENTAVOS;
  const deductionMode = obj.deductionMode === 'itemized' ? 'itemized' : 'osd';
  const expensesCentavos = clampCentavos(obj.expensesCentavos ?? 0, 0);
  const taxpayerType = obj.taxpayerType === 'mixed' ? 'mixed' : 'pure';
  const cwtCentavos = clampCentavos(obj.cwtCentavos ?? 0, 0);
  const deductPtInItemized = obj.deductPtInItemized !== false;
  return {
    grossCentavos,
    deductionMode,
    expensesCentavos,
    taxpayerType,
    cwtCentavos,
    deductPtInItemized
  };
}

function mapEngineSnapshot(cfg, evalRes) {
  const o = evalRes.snapshot.outputs;
  const toNum = v => kit.toSafeIntegerOrThrow(v);
  const gross = toNum(o.grossCentavos);
  const eligible8Pct = Boolean(o.eligible8Pct);
  const vatThresholdUsedPct = VAT_THRESHOLD_CENTAVOS > 0 ? (gross / VAT_THRESHOLD_CENTAVOS) * 100 : 0;
  const headroomCentavos = toNum(o.headroomCentavos);

  const flatTotalTax = eligible8Pct ? toNum(o.flatTotalTaxCentavos) : null;
  const flatEffectiveRate = eligible8Pct && gross > 0 ? flatTotalTax / gross : 0;

  const gradTotalTax = toNum(o.gradTotalTaxCentavos);
  const gradEffectiveRate = gross > 0 ? gradTotalTax / gross : 0;
  const marginalRatePct = toNum(o.gradMarginalRatePct);

  const breakEvenApplicable = Boolean(o.breakEvenApplicable);
  const breakEvenExpensesCentavos = breakEvenApplicable ? toNum(o.breakEvenExpensesCentavos) : null;
  const breakEvenExpensesPct = breakEvenApplicable && gross > 0
    ? (breakEvenExpensesCentavos / gross) * 100
    : null;

  return {
    config: cfg,
    status: evalRes.status,
    actionsAllowed: true,
    ruleSetId: evalRes.ruleSetId,
    engineVersion: evalRes.snapshot.engineVersion,
    reviewNotice: evalRes.reviewNotice,
    eligible8Pct,
    vatThresholdCentavos: VAT_THRESHOLD_CENTAVOS,
    vatThresholdUsedPct,
    headroomCentavos,
    flat: {
      eligible: eligible8Pct,
      exemptAppliedCentavos: toNum(o.flatExemptAppliedCentavos),
      taxableBaseCentavos: toNum(o.flatTaxableBaseCentavos),
      incomeTaxCentavos: flatTotalTax,
      percentageTaxCentavos: 0,
      totalTaxCentavos: flatTotalTax,
      netDueAfterCwtCentavos: eligible8Pct ? toNum(o.flatNetDueAfterCwtCentavos) : null,
      cwtExcessCentavos: eligible8Pct ? toNum(o.flatCwtExcessCentavos) : 0,
      netTakeHomeCentavos: eligible8Pct ? toNum(o.flatNetTakeHomeCentavos) : null,
      effectiveRate: flatEffectiveRate
    },
    graduated: {
      deductionMode: cfg.deductionMode,
      osdCentavos: toNum(o.osdCentavos),
      itemizedOpexCentavos: toNum(o.itemizedOpexCentavos),
      deductiblePtCentavos: toNum(o.deductiblePtCentavos),
      deductionCentavos: toNum(o.deductionCentavos),
      taxableIncomeCentavos: toNum(o.gradTaxableIncomeCentavos),
      bracketLabel: BRACKET_LABEL_BY_RATE[marginalRatePct] || 'Up to ₱250k (0%)',
      marginalRatePct,
      incomeTaxCentavos: toNum(o.gradIncomeTaxCentavos),
      percentageTaxCentavos: toNum(o.percentageTaxCentavos),
      totalTaxCentavos: gradTotalTax,
      netDueAfterCwtCentavos: toNum(o.gradNetDueAfterCwtCentavos),
      cwtExcessCentavos: toNum(o.gradCwtExcessCentavos),
      netTakeHomeCentavos: toNum(o.gradNetTakeHomeCentavos),
      effectiveRate: gradEffectiveRate
    },
    winner: String(o.winner),
    savingsCentavos: toNum(o.savingsCentavos),
    breakEvenExpensesCentavos,
    breakEvenExpensesPct
  };
}

function evaluateComparison(rawInput = {}, opts = {}) {
  const cfg = normalizeState(rawInput);
  const evaluationDate = opts.evaluationDate ?? ACTIVE_EVAL_DATE;
  const evalRes = KIT_ENGINE.evaluate({
    grossCentavos: centavosToEngineString(cfg.grossCentavos),
    deductionMode: cfg.deductionMode,
    expensesCentavos: centavosToEngineString(cfg.expensesCentavos),
    taxpayerType: cfg.taxpayerType,
    cwtCentavos: centavosToEngineString(cfg.cwtCentavos),
    deductPtInItemized: cfg.deductPtInItemized
  }, { evaluationDate });
  if (!evalRes.actionsAllowed) {
    return {
      config: cfg,
      status: evalRes.status,
      errorField: evalRes.errorField,
      reason: evalRes.reason,
      actionsAllowed: false,
      ruleSetId: evalRes.ruleSetId,
      reviewNotice: evalRes.reviewNotice
    };
  }
  return mapEngineSnapshot(cfg, evalRes);
}

// Strict UI evaluator: refuses to coerce negative, unicode-minus, empty gross, or malformed inputs to 0.
function evaluateStrict(rawDraft = {}, opts = {}) {
  const deductionMode = rawDraft.deductionMode === 'itemized' ? 'itemized' : 'osd';
  const taxpayerType = rawDraft.taxpayerType === 'mixed' ? 'mixed' : 'pure';
  const deductPtInItemized = rawDraft.deductPtInItemized !== false;

  const grossCheck = parseStrictPhpField(rawDraft.gross, { required: true });
  const expensesCheck = deductionMode === 'itemized'
    ? parseStrictPhpField(rawDraft.expenses, { required: false })
    : { status: 'ok', value: 0n, centavos: 0, wasEmpty: true, normalized: '0.00' };
  const cwtCheck = parseStrictPhpField(rawDraft.cwt, { required: false });

  const errors = {};
  if (grossCheck.status !== 'ok') errors.gross = grossCheck;
  if (expensesCheck.status !== 'ok') errors.expenses = expensesCheck;
  if (cwtCheck.status !== 'ok') errors.cwt = cwtCheck;

  if (Object.keys(errors).length > 0) {
    return { ok: false, actionsAllowed: false, status: 'invalid', errors, result: null };
  }

  const cfg = {
    grossCentavos: grossCheck.centavos,
    deductionMode,
    expensesCentavos: expensesCheck.centavos,
    taxpayerType,
    cwtCentavos: cwtCheck.centavos,
    deductPtInItemized
  };
  const evalRes = KIT_ENGINE.evaluate({
    grossCentavos: grossCheck.normalized,
    deductionMode,
    expensesCentavos: expensesCheck.normalized,
    taxpayerType,
    cwtCentavos: cwtCheck.normalized,
    deductPtInItemized
  }, { evaluationDate: opts.evaluationDate ?? ACTIVE_EVAL_DATE });

  if (!evalRes.actionsAllowed) {
    return {
      ok: false,
      actionsAllowed: false,
      status: evalRes.status,
      errors: { [evalRes.errorField || 'gross']: { status: evalRes.status, reason: evalRes.reason } },
      result: null
    };
  }
  return {
    ok: true,
    actionsAllowed: true,
    status: 'ok',
    errors: {},
    result: mapEngineSnapshot(cfg, evalRes)
  };
}

function centavosToHashParam(centavos) {
  const c = clampCentavos(centavos, 0);
  if (c % 100 === 0) return String(c / 100);
  return kit.formatMinorToDecimalString(BigInt(c), 2, '.');
}

function encodeShareHash(state) {
  const cfg = normalizeState(state);
  const params = new URLSearchParams();
  params.set('g', centavosToHashParam(cfg.grossCentavos));
  if (cfg.deductionMode !== 'osd') params.set('m', cfg.deductionMode);
  if (cfg.deductionMode === 'itemized' && cfg.expensesCentavos > 0) {
    params.set('e', centavosToHashParam(cfg.expensesCentavos));
  }
  if (cfg.taxpayerType !== 'pure') params.set('t', cfg.taxpayerType);
  if (cfg.cwtCentavos > 0) params.set('c', centavosToHashParam(cfg.cwtCentavos));
  if (!cfg.deductPtInItemized) params.set('p', '0');
  return '#' + params.toString();
}

function decodeShareHash(hashStr) {
  const raw = String(hashStr || '').replace(/^#/, '');
  if (!raw) return null;
  const params = new URLSearchParams(raw);
  if (!params.has('g')) return null;
  const gCheck = parseStrictPhpField(params.get('g'), { required: true });
  if (gCheck.status !== 'ok') return null;
  const eCheck = parseStrictPhpField(params.get('e') ?? '', { required: false });
  const cCheck = parseStrictPhpField(params.get('c') ?? '', { required: false });
  if (eCheck.status !== 'ok' || cCheck.status !== 'ok') return null;
  return normalizeState({
    grossCentavos: gCheck.centavos,
    deductionMode: params.get('m') === 'itemized' ? 'itemized' : 'osd',
    expensesCentavos: eCheck.centavos,
    taxpayerType: params.get('t') === 'mixed' ? 'mixed' : 'pure',
    cwtCentavos: cCheck.centavos,
    deductPtInItemized: params.get('p') !== '0'
  });
}

const calcExports = {
  STORAGE_KEY,
  ACTIVE_EVAL_DATE,
  KIT_ENGINE,
  LAW_META,
  VAT_THRESHOLD_CENTAVOS,
  EXEMPT_250K_CENTAVOS,
  MAX_AMOUNT_CENTAVOS,
  DEFAULT_GROSS_CENTAVOS,
  GRADUATED_BRACKETS,
  parseIsoDateUtc,
  isLawReviewDue,
  daysUntilReviewDue,
  parseStrictPhpField,
  parsePhpToCentavos,
  clampCentavos,
  formatPhp,
  formatPct,
  computeGraduatedIncomeTax,
  inverseGraduatedIncomeTax,
  normalizeState,
  evaluateComparison,
  evaluateStrict,
  encodeShareHash,
  decodeShareHash
};

if (isCommonJsNode) {
  module.exports = calcExports;
} else if (typeof window !== 'undefined') {
  window.__phBirCalc = calcExports;
}
