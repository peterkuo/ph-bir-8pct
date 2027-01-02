'use strict';

(() => {
  const calc = window.__phBirCalc;
  const STORAGE_KEY = calc.STORAGE_KEY || 'ph-bir-8pct.state.v1';
  const el = id => document.getElementById(id);

  const fatalBanner = el('fatalBanner');
  function showFatal() {
    if (fatalBanner) fatalBanner.hidden = false;
  }
  window.addEventListener('error', showFatal);
  window.addEventListener('unhandledrejection', showFatal);

  function loadInitialState() {
    const fromHash = calc.decodeShareHash(location.hash);
    if (fromHash) return fromHash;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return calc.normalizeState();
      const parsed = JSON.parse(raw);
      return calc.normalizeState(parsed);
    } catch {
      return calc.normalizeState();
    }
  }

  function saveState(st) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
    } catch { /* ignore storage quota or private mode restrictions */ }
  }

  function formatInputPlain(centavos) {
    if (!centavos) return '';
    const pesos = centavos / 100;
    const hasCentavos = centavos % 100 !== 0;
    return new Intl.NumberFormat('en-PH', {
      minimumFractionDigits: hasCentavos ? 2 : 0,
      maximumFractionDigits: 2
    }).format(pesos);
  }

  const fromHashInit = calc.decodeShareHash(location.hash);
  let state = loadInitialState();
  let draft = {
    gross: formatInputPlain(state.grossCentavos) || '0',
    expenses: formatInputPlain(state.expensesCentavos),
    cwt: formatInputPlain(state.cwtCentavos)
  };
  let lastValidResult = calc.evaluateComparison(state);

  if (fromHashInit && (state.taxpayerType === 'mixed' || state.cwtCentavos > 0)) {
    const advEl = el('advancedOptions');
    if (advEl) advEl.open = true;
  }
  let activeTab = 'compare';
  let toastTimer = 0;
  let undoHandler = null;

  const toast = el('toast');
  const toastText = el('toastText');
  const toastUndo = el('toastUndo');

  function hideToast() {
    clearTimeout(toastTimer);
    undoHandler = null;
    if (toast) {
      toast.classList.remove('show', 'has-action');
      if (typeof toast.hidePopover === 'function') {
        try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      }
    }
    if (toastUndo) toastUndo.hidden = true;
  }

  function showToast(msg, options = {}) {
    if (!toast || !toastText) return;
    const durationMs = options.durationMs ?? (options.onUndo ? 4500 : 1800);
    clearTimeout(toastTimer);
    undoHandler = typeof options.onUndo === 'function' ? options.onUndo : null;
    toastText.textContent = String(msg ?? '');
    if (toastUndo) toastUndo.hidden = !undoHandler;
    toast.classList.toggle('has-action', Boolean(undoHandler));
    if (typeof toast.showPopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      try { toast.showPopover(); } catch {}
    }
    toast.classList.add('show');
    toastTimer = setTimeout(hideToast, durationMs);
  }

  toastUndo?.addEventListener('click', () => {
    if (!undoHandler) return;
    const fn = undoHandler;
    hideToast();
    fn();
  });

  el('fatalRecoverBtn')?.addEventListener('click', () => {
    try { localStorage.removeItem(STORAGE_KEY); } catch {}
    state = calc.normalizeState();
    syncInputsFromState();
    render();
    if (fatalBanner) fatalBanner.hidden = true;
  });

  // Version & single-language [en] initialization (R127)
  document.documentElement.lang = 'en';
  document.documentElement.dir = 'ltr';
  const versionEl = el('version');
  if (versionEl && typeof RELEASE === 'string') versionEl.textContent = RELEASE;
  const activeVersionEl = el('activeVersion');
  if (activeVersionEl && typeof RELEASE === 'string') activeVersionEl.textContent = RELEASE;

  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : 'v001';
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?app=ph-bir-8pct&v=' + encodeURIComponent(ver) + '&lang=en');
  }

  const dict = messages.en;
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (Object.hasOwn(dict, key)) node.textContent = dict[key];
  }

  // R130: Check LAW_META.reviewDue and show discreet yellow banner when overdue (keep calculator open)
  const reviewBanner = el('lawReviewBanner');
  const reviewText = el('lawReviewText');
  if (reviewBanner && reviewText && calc.isLawReviewDue(calc.LAW_META)) {
    reviewText.textContent = dict.lawReviewWarn.replace('{due}', calc.LAW_META.reviewDue);
    reviewBanner.hidden = false;
  }

  // Help dialog & keyboard shortcut
  const dialog = document.querySelector('dialog');
  el('help')?.addEventListener('click', () => dialog?.showModal());
  document.addEventListener('keydown', e => {
    if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const tag = document.activeElement?.tagName;
      if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT' && dialog && !dialog.open) {
        e.preventDefault();
        dialog.showModal();
      }
    }
  });

  // Safe update guard for site.js
  window.isSafeToReload = () => {
    const tag = document.activeElement?.tagName;
    return tag !== 'INPUT' && tag !== 'TEXTAREA';
  };

  // Mobile 2-tab switching (Compare shows panelCompare + panelVerdict; Details shows panelDetails + panelForms)
  function setTab(tab) {
    activeTab = tab === 'details' ? 'details' : 'compare';
    const isCompare = activeTab === 'compare';
    el('tabCompare')?.setAttribute('aria-selected', isCompare ? 'true' : 'false');
    el('tabDetails')?.setAttribute('aria-selected', isCompare ? 'false' : 'true');
    el('panelCompare')?.classList.toggle('is-active', isCompare);
    el('panelVerdict')?.classList.toggle('is-active', isCompare);
    el('panelDetails')?.classList.toggle('is-active', !isCompare);
    el('panelForms')?.classList.toggle('is-active', !isCompare);
  }
  el('tabCompare')?.addEventListener('click', () => setTab('compare'));
  el('tabDetails')?.addEventListener('click', () => setTab('details'));

  function syncInputsFromState() {
    draft.gross = formatInputPlain(state.grossCentavos) || '0';
    draft.expenses = formatInputPlain(state.expensesCentavos);
    draft.cwt = formatInputPlain(state.cwtCentavos);
    const grossEl = el('grossInput');
    if (grossEl) grossEl.value = draft.gross;
    const expEl = el('expensesInput');
    if (expEl) expEl.value = draft.expenses;
    const cwtEl = el('cwtInput');
    if (cwtEl) cwtEl.value = draft.cwt;
    const ptCheck = el('deductPtCheck');
    if (ptCheck) ptCheck.checked = state.deductPtInItemized;
  }

  function applyFieldError(inputId, errorId, message) {
    const inputEl = el(inputId);
    const errEl = el(errorId);
    const boxEl = inputEl?.closest('.currency-box');
    const hasErr = Boolean(message);
    if (errEl) {
      errEl.textContent = message || '';
      errEl.hidden = !hasErr;
    }
    if (boxEl) boxEl.classList.toggle('is-error', hasErr);
    if (inputEl) {
      if (hasErr) {
        inputEl.setAttribute('aria-invalid', 'true');
        inputEl.setAttribute('aria-errormessage', errorId);
      } else {
        inputEl.removeAttribute('aria-invalid');
        inputEl.removeAttribute('aria-errormessage');
      }
    }
  }

  function errorMessageFor(fieldKey, info) {
    if (!info) return '';
    if (info.status === 'outOfRange' || info.reason === 'above-max') {
      return dict.grossErrRange;
    }
    if (fieldKey === 'gross') return dict.grossErrInvalid;
    if (fieldKey === 'expenses') return dict.expensesErrInvalid;
    return dict.cwtErrInvalid;
  }

  // Input listeners: preserve invalid drafts verbatim (PH-BIR-8PCT-P2-001); never coerce invalid input to 0.
  el('grossInput')?.addEventListener('input', e => {
    draft.gross = e.target.value;
    render();
  });
  el('grossInput')?.addEventListener('blur', e => {
    const chk = calc.parseStrictPhpField(e.target.value, { required: true });
    if (chk.status === 'ok') {
      draft.gross = formatInputPlain(chk.centavos) || '0';
      e.target.value = draft.gross;
    }
  });

  el('expensesInput')?.addEventListener('input', e => {
    draft.expenses = e.target.value;
    render();
  });
  el('expensesInput')?.addEventListener('blur', e => {
    const chk = calc.parseStrictPhpField(e.target.value, { required: false });
    if (chk.status === 'ok') {
      draft.expenses = formatInputPlain(chk.centavos);
      e.target.value = draft.expenses;
    }
  });

  el('cwtInput')?.addEventListener('input', e => {
    draft.cwt = e.target.value;
    render();
  });
  el('cwtInput')?.addEventListener('blur', e => {
    const chk = calc.parseStrictPhpField(e.target.value, { required: false });
    if (chk.status === 'ok') {
      draft.cwt = formatInputPlain(chk.centavos);
      e.target.value = draft.cwt;
    }
  });

  el('deductPtCheck')?.addEventListener('change', e => {
    state.deductPtInItemized = Boolean(e.target.checked);
    saveState(state);
    render();
  });

  for (const btn of document.querySelectorAll('.preset-btn')) {
    btn.addEventListener('click', () => {
      const php = Number(btn.dataset.preset || 0);
      state.grossCentavos = calc.clampCentavos(php * 100);
      draft.gross = formatInputPlain(state.grossCentavos) || '0';
      const grossEl = el('grossInput');
      if (grossEl) grossEl.value = draft.gross;
      saveState(state);
      render();
    });
  }

  el('modeOsdBtn')?.addEventListener('click', () => {
    state.deductionMode = 'osd';
    saveState(state);
    render();
  });
  el('modeItemizedBtn')?.addEventListener('click', () => {
    state.deductionMode = 'itemized';
    saveState(state);
    render();
  });

  el('typePureBtn')?.addEventListener('click', () => {
    state.taxpayerType = 'pure';
    saveState(state);
    render();
  });
  el('typeMixedBtn')?.addEventListener('click', () => {
    state.taxpayerType = 'mixed';
    saveState(state);
    render();
  });

  el('sampleBtn')?.addEventListener('click', () => {
    const prev = calc.normalizeState(state);
    state = calc.normalizeState({
      grossCentavos: calc.DEFAULT_GROSS_CENTAVOS,
      deductionMode: 'osd',
      expensesCentavos: 0,
      taxpayerType: 'pure',
      cwtCentavos: 0
    });
    saveState(state);
    syncInputsFromState();
    render();
    showToast(dict.sampleLoaded, {
      onUndo: () => {
        state = prev;
        saveState(state);
        syncInputsFromState();
        render();
        showToast(dict.restored);
      }
    });
  });

  el('resetBtn')?.addEventListener('click', () => {
    const prev = calc.normalizeState(state);
    state = calc.normalizeState({
      grossCentavos: 0,
      deductionMode: 'osd',
      expensesCentavos: 0,
      taxpayerType: 'pure',
      cwtCentavos: 0
    });
    saveState(state);
    syncInputsFromState();
    render();
    showToast(dict.resetDone, {
      onUndo: () => {
        state = prev;
        saveState(state);
        syncInputsFromState();
        render();
        showToast(dict.restored);
      }
    });
  });

  // Clipboard helper with R189 execCommand('copy') fallback for file:// offline HTML
  async function copyTextWithFallback(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch { /* fall back to execCommand */ }
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }

  function buildPlainSummary(res) {
    const grossStr = calc.formatPhp(res.config.grossCentavos);
    const gradStr = calc.formatPhp(res.graduated.totalTaxCentavos);
    const basis = res.config.deductionMode === 'osd' ? '40% OSD' : 'Itemized';
    if (!res.eligible8Pct) {
      return `PH BIR Tax Comparison (Gross ${grossStr}): Exceeds ₱3M VAT cap — 8% ineligible; Graduated (${basis}) Income Tax = ${gradStr}.`;
    }
    const flatStr = calc.formatPhp(res.flat.totalTaxCentavos);
    const verdict = res.winner === '8pct'
      ? `8% Flat saves ${calc.formatPhp(res.savingsCentavos)}/yr`
      : res.winner === 'graduated'
        ? `Graduated + 3% PT saves ${calc.formatPhp(res.savingsCentavos)}/yr`
        : 'Tie';
    return `PH BIR Tax Comparison (Gross ${grossStr}): 8% Flat = ${flatStr} vs Graduated (${basis}) + 3% PT = ${gradStr} -> ${verdict}.`;
  }

  el('shareBtn')?.addEventListener('click', async () => {
    if (!lastValidResult) return;
    const summary = buildPlainSummary(lastValidResult);
    const baseUrl = location.protocol === 'file:'
      ? 'https://peterkuo.github.io/ph-bir-8pct/'
      : location.origin + location.pathname;
    const shareUrl = baseUrl + calc.encodeShareHash(lastValidResult.config);
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: dict.appTitle, text: summary, url: shareUrl });
        showToast(dict.shareCopied);
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
    const ok = await copyTextWithFallback(`${summary}\n${shareUrl}`);
    showToast(ok ? dict.shareCopied : dict.shareFailed);
  });

  el('copyBtn')?.addEventListener('click', async () => {
    if (!lastValidResult) return;
    const ok = await copyTextWithFallback(buildPlainSummary(lastValidResult));
    showToast(ok ? dict.copiedToast : dict.shareFailed);
  });

  el('printBtn')?.addEventListener('click', () => {
    if (!lastValidResult) return;
    if (typeof window.print === 'function') {
      try { window.print(); } catch {}
    }
  });

  function makeRow(label, flatVal, gradVal, isTotal = false) {
    const tr = document.createElement('tr');
    if (isTotal) tr.className = 'is-total';
    const th = document.createElement('td');
    th.textContent = label;
    const td1 = document.createElement('td');
    td1.className = 'num';
    td1.dir = 'ltr';
    td1.textContent = flatVal;
    const td2 = document.createElement('td');
    td2.className = 'num';
    td2.dir = 'ltr';
    td2.textContent = gradVal;
    tr.append(th, td1, td2);
    return tr;
  }

  function setActionButtonsDisabled(disabled) {
    for (const id of ['shareBtn', 'copyBtn', 'printBtn']) {
      const btn = el(id);
      if (btn) btn.disabled = disabled;
    }
  }

  function renderRetracted(errors) {
    lastValidResult = null;
    setActionButtonsDisabled(true);

    const verdictCard = el('verdictCard');
    verdictCard?.classList.add('is-retracted');
    el('panelDetails')?.classList.add('is-retracted');

    const tagEl = el('verdictTag');
    tagEl.classList.remove('is-grad', 'is-warn');
    tagEl.classList.add('is-warn');
    tagEl.textContent = dict.verdictTagInvalid;
    el('grossEcho').textContent = 'Gross: —';
    el('verdictMain').textContent = dict.verdictInvalidText;
    el('breakEvenNote').textContent = '';

    const cardFlat = el('cardFlat');
    const cardGrad = el('cardGrad');
    cardFlat.classList.remove('is-winner', 'is-ineligible');
    cardGrad.classList.remove('is-winner');
    el('flatTotalTax').textContent = '—';
    el('flatEffRate').textContent = '—';
    el('flatNetKeep').textContent = '—';
    el('gradTotalTax').textContent = '—';
    el('gradEffRate').textContent = '—';
    el('gradNetKeep').textContent = '—';
    el('cardGradSub').textContent = state.deductionMode === 'osd'
      ? dict.cardGradSubOsd
      : dict.cardGradSubItemized;

    el('bracketPill').textContent = '—';
    el('breakdownBody').replaceChildren();
    el('thresholdMeta').textContent = '—';
    const bar = el('thresholdBar');
    bar.style.width = '0%';
    bar.classList.remove('is-near', 'is-over');
    const hintEl = el('thresholdHint');
    hintEl.classList.remove('is-over');
    hintEl.textContent = dict.verdictInvalidText;

    for (const btn of document.querySelectorAll('.preset-btn')) {
      btn.classList.remove('is-active');
    }

    if (errors.cwt) {
      const advEl = el('advancedOptions');
      if (advEl) advEl.open = true;
    }
  }

  function render() {
    // Sync segmented/toggle UI states immediately regardless of validity
    el('modeOsdBtn')?.setAttribute('aria-pressed', state.deductionMode === 'osd' ? 'true' : 'false');
    el('modeItemizedBtn')?.setAttribute('aria-pressed', state.deductionMode === 'itemized' ? 'true' : 'false');
    el('itemizedBox').hidden = state.deductionMode !== 'itemized';
    el('typePureBtn')?.setAttribute('aria-pressed', state.taxpayerType === 'pure' ? 'true' : 'false');
    el('typeMixedBtn')?.setAttribute('aria-pressed', state.taxpayerType === 'mixed' ? 'true' : 'false');

    const evalOut = calc.evaluateStrict({
      gross: draft.gross,
      expenses: draft.expenses,
      cwt: draft.cwt,
      deductionMode: state.deductionMode,
      taxpayerType: state.taxpayerType,
      deductPtInItemized: state.deductPtInItemized
    });

    applyFieldError('grossInput', 'grossError', errorMessageFor('gross', evalOut.errors.gross));
    applyFieldError('expensesInput', 'expensesError', errorMessageFor('expenses', evalOut.errors.expenses));
    applyFieldError('cwtInput', 'cwtError', errorMessageFor('cwt', evalOut.errors.cwt));

    if (!evalOut.ok) {
      renderRetracted(evalOut.errors);
      return;
    }

    const res = evalOut.result;
    const cfg = res.config;
    state = cfg;
    saveState(state);
    lastValidResult = res;
    setActionButtonsDisabled(false);

    el('verdictCard')?.classList.remove('is-retracted');
    el('panelDetails')?.classList.remove('is-retracted');

    for (const btn of document.querySelectorAll('.preset-btn')) {
      const val = Number(btn.dataset.preset || 0) * 100;
      btn.classList.toggle('is-active', cfg.grossCentavos === val);
    }

    // Verdict card
    el('grossEcho').textContent = `Gross: ${calc.formatPhp(cfg.grossCentavos)}`;
    const tagEl = el('verdictTag');
    const mainEl = el('verdictMain');
    const breakEl = el('breakEvenNote');
    const cardFlat = el('cardFlat');
    const cardGrad = el('cardGrad');

    tagEl.classList.remove('is-grad', 'is-warn');
    cardFlat.classList.remove('is-winner', 'is-ineligible');
    cardGrad.classList.remove('is-winner');

    if (res.winner === 'vat-required') {
      tagEl.textContent = dict.verdictTagVat;
      tagEl.classList.add('is-warn');
      mainEl.textContent = dict.verdictVatText;
      breakEl.textContent = '';
      cardFlat.classList.add('is-ineligible');
      cardGrad.classList.add('is-winner');
    } else if (res.winner === '8pct') {
      tagEl.textContent = dict.verdictTag8;
      const pct = cfg.grossCentavos > 0 ? calc.formatPct(res.savingsCentavos / cfg.grossCentavos) : '0.00%';
      mainEl.textContent = dict.verdictSaveText
        .replace('{amount}', calc.formatPhp(res.savingsCentavos))
        .replace('{pct}', pct);
      cardFlat.classList.add('is-winner');
      if (res.breakEvenExpensesCentavos === null) {
        breakEl.textContent = dict.breakEvenNever;
      } else {
        breakEl.textContent = dict.breakEvenNote
          .replace('{amount}', calc.formatPhp(res.breakEvenExpensesCentavos))
          .replace('{pct}', `${res.breakEvenExpensesPct.toFixed(1)}%`);
      }
    } else if (res.winner === 'graduated') {
      tagEl.textContent = dict.verdictTagGrad;
      tagEl.classList.add('is-grad');
      const pct = cfg.grossCentavos > 0 ? calc.formatPct(res.savingsCentavos / cfg.grossCentavos) : '0.00%';
      mainEl.textContent = dict.verdictSaveText
        .replace('{amount}', calc.formatPhp(res.savingsCentavos))
        .replace('{pct}', pct);
      cardGrad.classList.add('is-winner');
      breakEl.textContent = dict.breakEvenGradAhead;
    } else {
      tagEl.textContent = dict.verdictTagTie;
      mainEl.textContent = dict.verdictTieText.replace('{amount}', calc.formatPhp(res.flat.totalTaxCentavos));
      breakEl.textContent = '';
    }

    // Comparison cards
    if (res.eligible8Pct) {
      el('flatTotalTax').textContent = calc.formatPhp(res.flat.totalTaxCentavos);
      el('flatEffRate').textContent = calc.formatPct(res.flat.effectiveRate);
      el('flatNetKeep').textContent = calc.formatPhp(res.flat.netTakeHomeCentavos);
    } else {
      el('flatTotalTax').textContent = dict.ineligibleLabel;
      el('flatEffRate').textContent = '—';
      el('flatNetKeep').textContent = '—';
    }

    el('cardGradSub').textContent = !res.eligible8Pct
      ? dict.cardGradSubVat
      : cfg.deductionMode === 'osd'
        ? dict.cardGradSubOsd
        : dict.cardGradSubItemized;
    el('gradTotalTax').textContent = calc.formatPhp(res.graduated.totalTaxCentavos);
    el('gradEffRate').textContent = calc.formatPct(res.graduated.effectiveRate);
    el('gradNetKeep').textContent = calc.formatPhp(res.graduated.netTakeHomeCentavos);

    // Line-by-line breakdown table
    el('bracketPill').textContent = res.graduated.bracketLabel;
    const tbody = el('breakdownBody');
    const rows = [
      makeRow(dict.tblGross, calc.formatPhp(cfg.grossCentavos), calc.formatPhp(cfg.grossCentavos)),
      makeRow(
        dict.tblExempt,
        res.eligible8Pct ? `-${calc.formatPhp(res.flat.exemptAppliedCentavos)}` : '—',
        '—'
      ),
      makeRow(
        dict.tblDeduction,
        '—',
        `-${calc.formatPhp(res.graduated.deductionCentavos)}`
      ),
      makeRow(
        dict.tblTaxable,
        res.eligible8Pct ? calc.formatPhp(res.flat.taxableBaseCentavos) : '—',
        calc.formatPhp(res.graduated.taxableIncomeCentavos)
      ),
      makeRow(
        dict.tblIncomeTax,
        res.eligible8Pct ? calc.formatPhp(res.flat.incomeTaxCentavos) : dict.ineligibleLabel,
        calc.formatPhp(res.graduated.incomeTaxCentavos)
      ),
      makeRow(
        dict.tblPctTax,
        res.eligible8Pct ? calc.formatPhp(0) : '—',
        res.eligible8Pct ? calc.formatPhp(res.graduated.percentageTaxCentavos) : '12% VAT regime'
      ),
      makeRow(
        dict.tblTotalTax,
        res.eligible8Pct ? calc.formatPhp(res.flat.totalTaxCentavos) : dict.ineligibleLabel,
        calc.formatPhp(res.graduated.totalTaxCentavos),
        true
      )
    ];
    if (cfg.cwtCentavos > 0) {
      rows.push(
        makeRow(
          dict.tblCwt,
          res.eligible8Pct ? `-${calc.formatPhp(cfg.cwtCentavos)}` : '—',
          `-${calc.formatPhp(cfg.cwtCentavos)}`
        ),
        makeRow(
          dict.tblCashDue,
          res.eligible8Pct ? calc.formatPhp(res.flat.netDueAfterCwtCentavos) : '—',
          calc.formatPhp(res.graduated.netDueAfterCwtCentavos),
          true
        )
      );
    }
    rows.push(
      makeRow(
        dict.tblNetKeep,
        res.eligible8Pct ? calc.formatPhp(res.flat.netTakeHomeCentavos) : '—',
        calc.formatPhp(res.graduated.netTakeHomeCentavos)
      )
    );
    tbody.replaceChildren(...rows);

    // PHP 3M VAT threshold meter
    const usedPct = Math.min(100, res.vatThresholdUsedPct);
    el('thresholdMeta').textContent = `${res.vatThresholdUsedPct.toFixed(1)}% of ₱3,000,000`;
    const bar = el('thresholdBar');
    bar.style.width = `${usedPct.toFixed(1)}%`;
    bar.classList.toggle('is-near', res.eligible8Pct && res.vatThresholdUsedPct >= 80);
    bar.classList.toggle('is-over', !res.eligible8Pct);

    const hintEl = el('thresholdHint');
    hintEl.classList.toggle('is-over', !res.eligible8Pct);
    if (res.eligible8Pct) {
      hintEl.textContent = dict.thresholdHeadroom.replace('{amount}', calc.formatPhp(res.headroomCentavos));
    } else {
      hintEl.textContent = dict.thresholdExceeded.replace('{amount}', calc.formatPhp(Math.abs(res.headroomCentavos)));
    }
  }

  el('helpShareApp')?.addEventListener('click', async () => {
    const u = (location.protocol === 'http:' || location.protocol === 'https:')
      ? (location.origin + location.pathname)
      : location.href;
    const title = document.title || '';
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ title, url: u });
        showToast(dict.shareCopied);
        return;
      }
    } catch (e) {
      if (e?.name === 'AbortError') return;
    }
    const ok = await copyTextWithFallback(u);
    showToast(ok ? dict.shareCopied : dict.shareFailed);
  });

  syncInputsFromState();
  render();
})();

/* taione-share-result-v1 */
;(function () {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  function getFields() {
    var form = document.querySelector('main form') || document.querySelector('form') || document.querySelector('main') || document.body;
    if (!form) return [];
    var out = [];
    var nodes = form.querySelectorAll('input, select');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!el.id || el.id === 'langSelect' || el.id === 'manualCopyArea' || el.id === 'manualCopyInput') continue;
      if (el.type === 'hidden' || el.type === 'file' || el.type === 'button' || el.type === 'submit' || el.type === 'reset') continue;
      out.push(el);
    }
    return out;
  }
  function encodeState() {
    var fields = getFields();
    var obj = {};
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (el.type === 'checkbox') obj[el.id] = el.checked ? 1 : 0;
      else if (el.type === 'radio') { if (el.checked) obj[el.id] = 1; }
      else if (el.value !== '') obj[el.id] = el.value;
    }
    try { return encodeURIComponent(JSON.stringify(obj)); } catch (_) { return ''; }
  }
  function applyHashState() {
    var h = location.hash || '';
    if (h.indexOf('#s=') !== 0) return;
    var raw = h.slice(3);
    if (!raw || raw.length > 4096) return;
    var data;
    try { data = JSON.parse(decodeURIComponent(raw)); } catch (_) { return; }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return;
    var fields = getFields();
    var changed = false;
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (!Object.prototype.hasOwnProperty.call(data, el.id)) continue;
      var val = data[el.id];
      if (el.type === 'checkbox') {
        el.checked = Boolean(val);
        el.dispatchEvent(new Event('change', { bubbles: true }));
        changed = true;
      } else if (el.type === 'radio') {
        if (val) { el.checked = true; el.dispatchEvent(new Event('change', { bubbles: true })); changed = true; }
      } else if (typeof val === 'string' || typeof val === 'number') {
        el.value = String(val);
        el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
        changed = true;
      }
    }
    if (changed && typeof window.recalc === 'function') { try { window.recalc(); } catch (_) {} }
  }
  function buildSummary() {
    var lines = [document.title || 'TaiOne'];
    for (var i = 0; i < 4; i++) {
      var v = document.getElementById('kpi' + i + 'Val');
      if (!v) continue;
      var txt = (v.textContent || '').trim();
      if (!txt || txt === '—' || txt === '-') continue;
      var card = v.closest('.kpi, .kpi-card, .metric, div');
      var lblEl = card ? card.querySelector('.kpi-label, .label, dt, small, span') : null;
      var lbl = lblEl && lblEl !== v ? (lblEl.textContent || '').trim() : '';
      lines.push(lbl ? (lbl + ': ' + txt) : txt);
    }
    if (lines.length === 1) {
      var dts = document.querySelectorAll('main dt');
      for (var j = 0; j < Math.min(4, dts.length); j++) {
        var dd = dts[j].nextElementSibling;
        if (dd && dd.tagName === 'DD' && (dd.textContent || '').trim() && (dd.textContent || '').trim() !== '—') {
          lines.push((dts[j].textContent || '').trim() + ': ' + (dd.textContent || '').trim());
        }
      }
    }
    var isHttp = /^https?:$/.test(location.protocol);
    var url = '';
    if (isHttp) {
      var enc = encodeState();
      url = location.origin + location.pathname + (location.search || '') + (enc ? '#s=' + enc : '');
      lines.push(url);
    }
    return { title: document.title || 'TaiOne', text: lines.join('\n'), url: url };
  }
  function getMsg(key, fallback) {
    var lang = document.documentElement.lang || 'en';
    var M = (typeof messages === 'object' && messages) ? messages : (window.messages || null);
    if (M) {
      var d = M[lang] || M[lang.split('-')[0]] || M.en;
      if (d && d[key]) return d[key];
    }
    return fallback;
  }
  function initShareResult() {
    applyHashState();
    var btn = document.getElementById('shareResultBtn');
    if (!btn) return;
    var copyBtn = document.getElementById('copyBtn');
    if (copyBtn && typeof MutationObserver !== 'undefined') {
      btn.disabled = !!copyBtn.disabled;
      new MutationObserver(function () { btn.disabled = !!copyBtn.disabled; })
        .observe(copyBtn, { attributes: true, attributeFilter: ['disabled'] });
    }
    btn.addEventListener('click', function () {
      var payload = buildSummary();
      if (navigator.share) {
        var shareData = payload.url ? { title: payload.title, text: payload.text, url: payload.url } : { title: payload.title, text: payload.text };
        navigator.share(shareData).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          fallbackCopy(payload.text, btn);
        });
        return;
      }
      fallbackCopy(payload.text, btn);
    });
  }
  function fallbackCopy(text, btn) {
    var orig = btn.textContent;
    var okMsg = getMsg('shareCopied', 'Copied');
    var showOk = function () {
      btn.textContent = okMsg;
      setTimeout(function () { btn.textContent = getMsg('shareResult', orig); }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(showOk).catch(function () { showManual(text); });
    } else {
      showManual(text);
    }
  }
  function showManual(text) {
    var box = document.getElementById('manualCopyBox');
    var area = document.getElementById('manualCopyArea') || document.getElementById('manualCopyInput');
    if (box && area) {
      area.value = text;
      box.hidden = false;
      area.focus();
      area.select();
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(initShareResult, 0); });
  else setTimeout(initShareResult, 0);
})();
