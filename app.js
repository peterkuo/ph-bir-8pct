'use strict';

(() => {
  const STORAGE_KEY = 'ph-bir-8pct.state.v1';
  const calc = window.__phBirCalc;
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
      return calc.normalizeState(JSON.parse(raw));
    } catch {
      return calc.normalizeState();
    }
  }

  function saveState(st) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
    } catch { /* ignore storage quota or private mode restrictions */ }
  }

  const fromHashInit = calc.decodeShareHash(location.hash);
  let state = loadInitialState();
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
    syncInputs();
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

  // Mobile 2-tab switching (Compare shows panelCompare + panelVerdict; Details shows panelDetails)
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

  function formatInputPlain(centavos) {
    if (!centavos) return '';
    const pesos = centavos / 100;
    const hasCentavos = centavos % 100 !== 0;
    return new Intl.NumberFormat('en-PH', {
      minimumFractionDigits: hasCentavos ? 2 : 0,
      maximumFractionDigits: 2
    }).format(pesos);
  }

  function syncInputs() {
    const grossEl = el('grossInput');
    if (grossEl) grossEl.value = formatInputPlain(state.grossCentavos) || '0';
    const expEl = el('expensesInput');
    if (expEl) expEl.value = formatInputPlain(state.expensesCentavos);
    const cwtEl = el('cwtInput');
    if (cwtEl) cwtEl.value = formatInputPlain(state.cwtCentavos);
    const ptCheck = el('deductPtCheck');
    if (ptCheck) ptCheck.checked = state.deductPtInItemized;
  }

  // Input listeners
  el('grossInput')?.addEventListener('input', e => {
    state.grossCentavos = calc.parsePhpToCentavos(e.target.value);
    saveState(state);
    render();
  });
  el('grossInput')?.addEventListener('blur', e => {
    e.target.value = formatInputPlain(state.grossCentavos) || '0';
  });

  el('expensesInput')?.addEventListener('input', e => {
    state.expensesCentavos = calc.parsePhpToCentavos(e.target.value);
    saveState(state);
    render();
  });
  el('expensesInput')?.addEventListener('blur', e => {
    e.target.value = formatInputPlain(state.expensesCentavos);
  });

  el('cwtInput')?.addEventListener('input', e => {
    state.cwtCentavos = calc.parsePhpToCentavos(e.target.value);
    saveState(state);
    render();
  });
  el('cwtInput')?.addEventListener('blur', e => {
    e.target.value = formatInputPlain(state.cwtCentavos);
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
      saveState(state);
      syncInputs();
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
    syncInputs();
    render();
    showToast(dict.sampleLoaded, {
      onUndo: () => {
        state = prev;
        saveState(state);
        syncInputs();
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
    syncInputs();
    render();
    showToast(dict.resetDone, {
      onUndo: () => {
        state = prev;
        saveState(state);
        syncInputs();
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
    const res = calc.evaluateComparison(state);
    const summary = buildPlainSummary(res);
    const baseUrl = location.protocol === 'file:'
      ? 'https://peterkuo.github.io/ph-bir-8pct/'
      : location.origin + location.pathname;
    const shareUrl = baseUrl + calc.encodeShareHash(state);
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
    const res = calc.evaluateComparison(state);
    const ok = await copyTextWithFallback(buildPlainSummary(res));
    showToast(ok ? dict.copiedToast : dict.shareFailed);
  });

  el('printBtn')?.addEventListener('click', () => {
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

  function render() {
    const res = calc.evaluateComparison(state);
    const cfg = res.config;

    // Input controls state
    el('modeOsdBtn')?.setAttribute('aria-pressed', cfg.deductionMode === 'osd' ? 'true' : 'false');
    el('modeItemizedBtn')?.setAttribute('aria-pressed', cfg.deductionMode === 'itemized' ? 'true' : 'false');
    el('itemizedBox').hidden = cfg.deductionMode !== 'itemized';
    el('typePureBtn')?.setAttribute('aria-pressed', cfg.taxpayerType === 'pure' ? 'true' : 'false');
    el('typeMixedBtn')?.setAttribute('aria-pressed', cfg.taxpayerType === 'mixed' ? 'true' : 'false');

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

  syncInputs();
  render();
})();

;(() => {
  const b = typeof document !== 'undefined' && document.getElementById('helpShareApp');
  if (!b || b.dataset.boundShareApp) return;
  b.dataset.boundShareApp = '1';
  b.addEventListener('click', async () => {
    const u = (location.protocol === 'http:' || location.protocol === 'https:') ? (location.origin + location.pathname) : location.href;
    const title = document.title || '';
    try {
      if (navigator.share) { await navigator.share({ title, url: u }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(u); } catch { window.prompt('URL', u); }
  });
})();
