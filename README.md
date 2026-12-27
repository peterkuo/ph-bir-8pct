# PH BIR 8% vs Graduated Tax

A fast, offline-first tax comparison calculator for Philippine freelancers, professionals, and sole proprietors (`data-region="PH"`).

Compare the **BIR 8% Flat Income Tax Rate** (on gross receipts > PHP 250,000 and ≤ PHP 3,000,000) side-by-side against **Graduated Income Tax** (TRAIN Law brackets with 40% OSD or Itemized Expenses) **+ 3% Percentage Tax** (Sec. 116).

## Features

- **Exact Integer Centavo Math**: Computes all PHP figures in integer centavos with zero rounding drift.
- **Instant Side-by-Side Verdict**: Shows winning regime, annual savings, effective tax rate, net take-home, and the exact itemized expense break-even point.
- **PHP 3,000,000 VAT Cap Tracker**: Visual meter and automatic switchover warning when gross receipts exceed ₱3M.
- **Taxpayer & Credit Options**: Supports Purely Self-Employed (₱250k exempt) vs Mixed-Income Earner, plus Creditable Withholding Tax (Form 2307) credits.
- **A4 Print Worksheet & Privacy-Safe Share**: Built-in `@media print` A4 worksheet and `#fragment` parameter sharing without uploading any financial data.
- **100% Local & Offline PWA**: Works offline with Service Worker caching and downloadable standalone `offline.html`.

## Legal Basis (Philippines · Tax Year 2025–2026)

- NIRC Sec. 24(A)(2)(b) — 8% flat income tax option (TRAIN Law RA 10963)
- NIRC Sec. 34(L) — 40% Optional Standard Deduction (OSD)
- NIRC Sec. 116 — 3% Percentage Tax & Ease of Paying Taxes (EOPT Act RA 11976)

> Disclaimer: For estimation and comparison only — not official tax or legal advice. Always verify with the Philippine Bureau of Internal Revenue (BIR) or a licensed CPA.

## Public Directory

Browse more offline tools at [TaiOne Web Apps](https://peterkuo.github.io/webApps/).

## Development & Verification

```powershell
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node ../webapp-kit/tools/stability-lint.mjs . --strict
node ../webapp-kit/tools/stability-smoke.mjs .
```

## License

MIT License — see [LICENSE](LICENSE).
