# ph-bir-8pct 專案知識庫

> 最後壓縮日期：2027-01-01
> 本檔為 `ph-bir-8pct` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手）。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

### 專案願景與「為什麼要做」
- 讓菲律賓自由工作者、執業專業者與獨資業者（`data-region="PH"`），免上傳任何財務個資、1 秒離線精算比較「BIR 8% 平稅率（₱250k 免稅、上限 ₱3M）」與「TRAIN 累進稅（40% OSD 或實報費用）+ 3% 營業稅」，並直接給出省稅金額與實報費用損益兩平點。

### 🏛️ 不可動憲法原則
- 金額一律以**整數 centavos**（1 PHP = 100 centavos）運算，確保零尾差守恆。
- 日期比對（`LAW_META.reviewDue`）一律使用 `Date.UTC()` 免疫時區與 DST 誤差；跨年度到期只顯示低調黃條提醒，**保持開放試算**。
- Beta 期採單語 `[en]`（隱藏 `#language`），但 `tools/directory-names.json` 與 `locales.js` 外殼 18 語系必須齊全；摘 `Beta` 轉正式版前必補齊全 18 語系 UI 與過 `PERSONA-QA.md`。

### 🗣️ 真人關鍵原話摘錄
- `2026-12-27`：「真人比評審團更貴。減少真人的介入」——新 App 出廠前必先在 AI 內部完成硬防線全綠 ⇄ 評審團 2.1 雙端截圖實檢閉環（≥ 90 分且零 P0/P1）。

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

- **40% OSD vs 8% 平稅的數學轉折點**：純自僱者（享有 ₱250k 免稅）在 40% OSD 下，營收 `≤ ₱250k` 時 8% 稅為 `₱0`、但累進制仍需繳 3% 營業稅（`Sec. 116`）故 8% 較省；在 `₱400,000` 兩者剛好平手（`₱12,000`）；在 `₱400,001–₱437,500` 區間因 40% OSD 把應稅所得壓在 ₱262.5k 以下，累進+3% 反而略省一點；超過 `₱437,500` 至 `₱3,000,000` 則由 8% 一路大幅勝出。超過 `₱3,000,000` 即觸發 12% VAT 強制門檻，依法喪失 8% 資格。
- **Mixed-Income Earner 口徑取捨**：兼職受僱者之 ₱250k 免稅額已於薪資扣繳使用，故 Option A（8%）依規定對營業總收入全額乘以 8%；Option B（累進稅）則採獨立估算商業所得口徑（未疊加未知薪資級距），並於「？」說明明確揭露。
- **Itemized Expenses 預設扣除 3% PT**：依菲律賓 NIRC，採用實報費用（Itemized）時已繳納之 Sec. 116 3% 營業稅屬於可扣除營業稅費，故系統預設勾選扣除並提供獨立核取方塊切換。

## ⭐ 第三層：核心決策與踩坑解法

### 關鍵決策
- `2026-12-27`｜雙端版面佈局｜桌機 `1280×800` 採 2×2 Grid（左欄輸入＋₱3M 門檻＋BIR 申報表單；右欄結論卡＋逐行明細表）壓低至 `shRatio=1.01`；手機 `390×844` 採雙分頁（`Compare` 同時顯示輸入與即時結論；`Schedule & Forms` 顯示明細表與門檻／申報卡）。

### 踩坑與解法
- `2026-12-27`｜R161 `@media screen` 限縮 `[hidden]` 導致 `@media print` 印出空白 `#lawReviewBanner[hidden]`｜評審團 2.1 Round 1 實測抓出 `.law-warn-banner { display: flex }` 在列印媒體蓋過原生 `[hidden]`｜於 `@media print` 顯式補上 `[hidden], .law-warn-banner[hidden] { display: none !important; }` 並以 CDP `Emulation.setEmulatedMedia({ media: 'print' })` 驗證為 `none`。（`[promote:family]`）
- `2027-01-01`｜A 軌 `calculator-kit` 同位取代與 `PH-BIR-8PCT-P2-001`｜`calc.js` 改以 BigInt DAG（`calc-kit.js` + `calc-descriptor.js`）運算並以 `parseStrictInputNumber` 拒收負數／全形負號／錯誤千分位；視覺實檢抓出 `3000001` 切 `−100` 時 `#cardGradSub` 殘留 `12% VAT regime`，於 `renderRetracted()` 強制重設回當前扣抵模式副標。
- `2027-01-01`｜`origin/main` `4da341b` 之 `#helpShareApp` 含 `window.prompt()` 觸發 `stability-lint --strict` ERROR｜改為復用 `copyTextWithFallback()` + top-layer Toast，並已投遞共通規範提案提醒修正批次注入範本。（`[promote:global]`）

### 🚫 故意不做／已否決方案
- 不在未取得薪資結構下強制要求輸入雇主 Form 2316，以免干擾 80% 純自由工作者核心流程（Mixed-Income 採收折選項並加註口徑說明）。

## 📥 第四層：近期討論收件區（待壓縮）

（目前無待壓縮項目）
