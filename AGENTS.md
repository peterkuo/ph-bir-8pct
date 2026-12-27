# ph-bir-8pct 專案規則

此為獨立的 GitHub Pages Web App。先讀共用庫 `../webapp-kit/NEW-APP-PLAYBOOK.md`、`../webapp-kit/languages.md`、`../webapp-kit/docs/KNOWLEDGE-CALC-FINANCE.md` 及本專案 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`（必先完整讀完第一層與第二層）。無法存取共用庫時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。用繁體中文溝通。

## 本專案特有規格與分類

- **地區與分類**：**(A) 類硬法規地區限定 App**，ISO 3166-1 alpha-2 `data-region="PH"`（Philippines）。
- **核心法規範圍**：菲律賓 BIR 自僱者／獨資業者 8% 平稅率（年營收 > ₱250,000 且 ≤ ₱3,000,000，NIRC Sec. 24(A)(2)(b)）vs 累進所得稅（TRAIN Law 2023+ 永久級距，40% OSD Sec. 34(L) 或實報費用）+ 3% 營業稅（Percentage Tax Sec. 116，BIR Form 2551Q / EOPT RA 11976）。
- **語系狀態（R127）**：Beta 期為單語 `[en]`（`APP_LANGS = ['en']`），強制隱藏 `#language`（`<header>` 與「？」內皆不顯示語言選單），外殼 18 語系與 `tools/directory-names.json` 18 語系名稱完整保留。摘 `Beta` 轉正式版前必補齊全 18 語系 UI 與過 `PERSONA-QA.md`。
- **法規常數與免責（R130）**：`calc.js` 導出標準 `LAW_META`（`region: 'PH'`, `taxYear: '2025-2026'`, `effectiveFrom: '2023-01-01'`, `reviewDue: '2027-01-01'`）並採整數 centavos 運算與 `Date.UTC()` 比對 `reviewDue`；到期自動顯示黃色警示條並維持開放試算；結果區與「？」內皆具備免責三要素。
- **導流與離線（R110 / R053）**：`#moreApps` 僅放「？」底部（`offline.html` 保留並列入 `tools/verify.mjs` 精確白名單）；`#shareBtn`（`data-role="share"`）放主頁結果操作列，使用無個資 `#fragment` 參數連結。
- **發版前必過指令**：
  - `node tools/prepare-preview.mjs`
  - `node --test tools/verify.mjs`
  - `node ../webapp-kit/tools/stability-lint.mjs . --strict`
  - `node ../webapp-kit/tools/stability-smoke.mjs .`
