'use strict';

// Philippine BIR 8% Flat Income Tax vs Graduated Income Tax (40% OSD / Itemized) + 3% Percentage Tax
// Legal basis: NIRC Sec. 24(A)(2)(b) (TRAIN Law RA 10963), Sec. 34(L) (40% OSD), Sec. 116 (3% PT), EOPT Act (RA 11976).
// All monetary values are computed in integer centavos (1 PHP = 100 centavos) for exact zero-drift arithmetic.

const LAW_META = Object.freeze({
  region: 'PH',
  taxYear: '2025-2026',
  effectiveFrom: '2023-01-01',
  reviewDue: '2027-01-01',
  authority: 'Bureau of Internal Revenue (BIR) — NIRC Sec. 24(A)(2)(b) & Sec. 116',
  officialUrl: 'https://www.bir.gov.ph/'
});

const VAT_THRESHOLD_CENTAVOS = 300_000_000;      // PHP 3,000,000.00
const EXEMPT_250K_CENTAVOS = 25_000_000;         // PHP 250,000.00
const MAX_AMOUNT_CENTAVOS = 100_000_000_000;     // PHP 1,000,000,000.00 (1B cap)
const DEFAULT_GROSS_CENTAVOS = 120_000_000;      // PHP 1,200,000.00 (PHP 100k/mo freelancer sample)

// TRAIN Law 2023+ permanent graduated income tax brackets (in integer centavos)
const GRADUATED_BRACKETS = Object.freeze([
  Object.freeze({ min: 0, max: 25_000_000, base: 0, ratePct: 0, label: 'Up to ₱250k (0%)' }),
  Object.freeze({ min: 25_000_000, max: 40_000_000, base: 0, ratePct: 15, label: '₱250k–₱400k (15%)' }),
  Object.freeze({ min: 40_000_000, max: 80_000_000, base: 2_250_000, ratePct: 20, label: '₱400k–₱800k (20%)' }),
  Object.freeze({ min: 80_000_000, max: 200_000_000, base: 10_250_000, ratePct: 25, label: '₱800k–₱2M (25%)' }),
  Object.freeze({ min: 200_000_000, max: 800_000_000, base: 40_250_000, ratePct: 30, label: '₱2M–₱8M (30%)' }),
  Object.freeze({ min: 800_000_000, max: Infinity, base: 220_250_000, ratePct: 35, label: 'Over ₱8M (35%)' })
]);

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

function parsePhpToCentavos(raw) {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw < 0) return 0;
    return Math.min(MAX_AMOUNT_CENTAVOS, Math.round(raw * 100));
  }
  const cleaned = String(raw ?? '').replace(/[₱,\s]/g, '').trim();
  if (!cleaned) return 0;
  const num = Number.parseFloat(cleaned);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.min(MAX_AMOUNT_CENTAVOS, Math.round(num * 100));
}

function clampCentavos(val, fallback = 0) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(MAX_AMOUNT_CENTAVOS, Math.max(0, Math.round(n)));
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
      const excess = Math.max(0, taxable - b.min);
      const excessTax = Math.round((excess * b.ratePct) / 100);
      return {
        taxableCentavos: taxable,
        incomeTaxCentavos: b.base + excessTax,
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
      const excessNeeded = Math.round(((target - b.base) * 100) / b.ratePct);
      return b.min + excessNeeded;
    }
  }
  return 0;
}

function normalizeState(raw = {}) {
  const grossCentavos = raw.grossCentavos !== undefined
    ? clampCentavos(raw.grossCentavos, DEFAULT_GROSS_CENTAVOS)
    : DEFAULT_GROSS_CENTAVOS;
  const deductionMode = raw.deductionMode === 'itemized' ? 'itemized' : 'osd';
  const expensesCentavos = clampCentavos(raw.expensesCentavos ?? 0, 0);
  const taxpayerType = raw.taxpayerType === 'mixed' ? 'mixed' : 'pure';
  const cwtCentavos = clampCentavos(raw.cwtCentavos ?? 0, 0);
  const deductPtInItemized = raw.deductPtInItemized !== false;
  return {
    grossCentavos,
    deductionMode,
    expensesCentavos,
    taxpayerType,
    cwtCentavos,
    deductPtInItemized
  };
}

function evaluateComparison(rawInput = {}) {
  const cfg = normalizeState(rawInput);
  const gross = cfg.grossCentavos;
  const eligible8Pct = gross <= VAT_THRESHOLD_CENTAVOS;
  const vatThresholdUsedPct = VAT_THRESHOLD_CENTAVOS > 0 ? (gross / VAT_THRESHOLD_CENTAVOS) * 100 : 0;
  const headroomCentavos = VAT_THRESHOLD_CENTAVOS - gross;

  // Option A: 8% Flat Income Tax Rate (replaces both Income Tax & 3% Percentage Tax)
  const flatExemptApplied = cfg.taxpayerType === 'pure' ? Math.min(gross, EXEMPT_250K_CENTAVOS) : 0;
  const flatTaxableBase = Math.max(0, gross - flatExemptApplied);
  const flatIncomeTax = eligible8Pct ? Math.round((flatTaxableBase * 8) / 100) : null;
  const flatTotalTax = eligible8Pct ? flatIncomeTax : null;
  const flatNetDueAfterCwt = eligible8Pct ? Math.max(0, flatTotalTax - cfg.cwtCentavos) : null;
  const flatCwtExcess = eligible8Pct ? Math.max(0, cfg.cwtCentavos - flatTotalTax) : 0;
  const flatNetTakeHome = eligible8Pct ? gross - flatTotalTax : null;
  const flatEffectiveRate = eligible8Pct && gross > 0 ? flatTotalTax / gross : 0;

  // Option B: Graduated Income Tax + 3% Percentage Tax (if <= PHP 3M; else VAT regime)
  const percentageTax = eligible8Pct ? Math.round((gross * 3) / 100) : 0;
  let deductionCentavos = 0;
  let osdCentavos = 0;
  let itemizedOpexCentavos = 0;
  let deductiblePtCentavos = 0;

  if (cfg.deductionMode === 'osd') {
    osdCentavos = Math.round((gross * 40) / 100);
    deductionCentavos = osdCentavos;
  } else {
    itemizedOpexCentavos = Math.min(gross, cfg.expensesCentavos);
    deductiblePtCentavos = eligible8Pct && cfg.deductPtInItemized
      ? Math.min(Math.max(0, gross - itemizedOpexCentavos), percentageTax)
      : 0;
    deductionCentavos = Math.min(gross, itemizedOpexCentavos + deductiblePtCentavos);
  }

  const gradTaxableIncome = Math.max(0, gross - deductionCentavos);
  const gradCalc = computeGraduatedIncomeTax(gradTaxableIncome);
  const gradIncomeTax = gradCalc.incomeTaxCentavos;
  const gradTotalTax = gradIncomeTax + percentageTax;
  const gradNetDueAfterCwt = Math.max(0, gradTotalTax - cfg.cwtCentavos);
  const gradCwtExcess = Math.max(0, cfg.cwtCentavos - gradTotalTax);
  const gradNetTakeHome = gross - gradTotalTax;
  const gradEffectiveRate = gross > 0 ? gradTotalTax / gross : 0;

  // Winner & savings comparison
  let winner = 'graduated';
  let savingsCentavos = 0;
  if (!eligible8Pct) {
    winner = 'vat-required';
    savingsCentavos = 0;
  } else if (flatTotalTax < gradTotalTax) {
    winner = '8pct';
    savingsCentavos = gradTotalTax - flatTotalTax;
  } else if (gradTotalTax < flatTotalTax) {
    winner = 'graduated';
    savingsCentavos = flatTotalTax - gradTotalTax;
  } else {
    winner = 'tie';
    savingsCentavos = 0;
  }

  // Exact break-even documented expenses needed for Graduated + 3% PT to match 8% Flat
  let breakEvenExpensesCentavos = null;
  let breakEvenExpensesPct = null;
  if (eligible8Pct && gross > 0) {
    if (flatTotalTax <= percentageTax) {
      // Even at 0 income tax, 3% PT already meets or exceeds 8% tax
      breakEvenExpensesCentavos = null;
    } else {
      const targetGradIncomeTax = flatTotalTax - percentageTax;
      const maxTaxableForTie = inverseGraduatedIncomeTax(targetGradIncomeTax);
      const neededTotalDeduction = Math.max(0, gross - maxTaxableForTie);
      const neededOpex = cfg.deductPtInItemized
        ? Math.max(0, neededTotalDeduction - percentageTax)
        : neededTotalDeduction;
      if (neededOpex <= gross) {
        breakEvenExpensesCentavos = neededOpex;
        breakEvenExpensesPct = (neededOpex / gross) * 100;
      }
    }
  }

  return {
    config: cfg,
    eligible8Pct,
    vatThresholdCentavos: VAT_THRESHOLD_CENTAVOS,
    vatThresholdUsedPct,
    headroomCentavos,
    flat: {
      eligible: eligible8Pct,
      exemptAppliedCentavos: flatExemptApplied,
      taxableBaseCentavos: flatTaxableBase,
      incomeTaxCentavos: flatIncomeTax,
      percentageTaxCentavos: 0,
      totalTaxCentavos: flatTotalTax,
      netDueAfterCwtCentavos: flatNetDueAfterCwt,
      cwtExcessCentavos: flatCwtExcess,
      netTakeHomeCentavos: flatNetTakeHome,
      effectiveRate: flatEffectiveRate
    },
    graduated: {
      deductionMode: cfg.deductionMode,
      osdCentavos,
      itemizedOpexCentavos,
      deductiblePtCentavos,
      deductionCentavos,
      taxableIncomeCentavos: gradTaxableIncome,
      bracketLabel: gradCalc.bracketLabel,
      marginalRatePct: gradCalc.marginalRatePct,
      incomeTaxCentavos: gradIncomeTax,
      percentageTaxCentavos: percentageTax,
      totalTaxCentavos: gradTotalTax,
      netDueAfterCwtCentavos: gradNetDueAfterCwt,
      cwtExcessCentavos: gradCwtExcess,
      netTakeHomeCentavos: gradNetTakeHome,
      effectiveRate: gradEffectiveRate
    },
    winner,
    savingsCentavos,
    breakEvenExpensesCentavos,
    breakEvenExpensesPct
  };
}

function encodeShareHash(state) {
  const cfg = normalizeState(state);
  const params = new URLSearchParams();
  params.set('g', String(Math.round(cfg.grossCentavos / 100)));
  if (cfg.deductionMode !== 'osd') params.set('m', cfg.deductionMode);
  if (cfg.deductionMode === 'itemized' && cfg.expensesCentavos > 0) {
    params.set('e', String(Math.round(cfg.expensesCentavos / 100)));
  }
  if (cfg.taxpayerType !== 'pure') params.set('t', cfg.taxpayerType);
  if (cfg.cwtCentavos > 0) params.set('c', String(Math.round(cfg.cwtCentavos / 100)));
  if (!cfg.deductPtInItemized) params.set('p', '0');
  return '#' + params.toString();
}

function decodeShareHash(hashStr) {
  const raw = String(hashStr || '').replace(/^#/, '');
  if (!raw) return null;
  const params = new URLSearchParams(raw);
  if (!params.has('g')) return null;
  const grossPhp = Number(params.get('g'));
  if (!Number.isFinite(grossPhp) || grossPhp < 0) return null;
  return normalizeState({
    grossCentavos: Math.round(grossPhp * 100),
    deductionMode: params.get('m') === 'itemized' ? 'itemized' : 'osd',
    expensesCentavos: Math.round(Math.max(0, Number(params.get('e') || 0)) * 100),
    taxpayerType: params.get('t') === 'mixed' ? 'mixed' : 'pure',
    cwtCentavos: Math.round(Math.max(0, Number(params.get('c') || 0)) * 100),
    deductPtInItemized: params.get('p') !== '0'
  });
}

const calcExports = {
  LAW_META,
  VAT_THRESHOLD_CENTAVOS,
  EXEMPT_250K_CENTAVOS,
  MAX_AMOUNT_CENTAVOS,
  DEFAULT_GROSS_CENTAVOS,
  GRADUATED_BRACKETS,
  parseIsoDateUtc,
  isLawReviewDue,
  daysUntilReviewDue,
  parsePhpToCentavos,
  clampCentavos,
  formatPhp,
  formatPct,
  computeGraduatedIncomeTax,
  inverseGraduatedIncomeTax,
  normalizeState,
  evaluateComparison,
  encodeShareHash,
  decodeShareHash
};

if (typeof module !== 'undefined' && typeof document === 'undefined') {
  module.exports = calcExports;
} else if (typeof window !== 'undefined') {
  window.__phBirCalc = calcExports;
}
