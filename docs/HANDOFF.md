# ph-bir-8pct 接手紀錄

## 基本資訊與定位

- **Slug**：`ph-bir-8pct`
- **顯示名稱**：PH BIR 8% vs Graduated Tax（菲律賓自僱 BIR 8% 平稅比較）
- **地區分類**：**(A) 類硬法規／硬格式地區限定 App**，`data-region="PH"`（Philippines）
- **目前版本**：`v003 · Beta`（`version.js`：`const RELEASE = 'v003';`；`origin/main` 已於 `a88ff96` 發布 `v002` 含 `#helpShareApp`，本次同位取代進版 `v003`）
- **語系規格**：Beta 期單語 `[en]`（`APP_LANGS = ['en']`），依 R127 隱藏 `#language`；18 語系外殼（含 `shareApp`）與 `tools/directory-names.json` 齊備。
- **核心引擎（A 軌同位取代完成）**：`calc.js` 已改為薄轉接層，核心計算 100% 委託 `calculator-kit` 產出之 `calc-kit.js` + `calc-descriptor.js`（BigInt 整數 centavos、`HALF_UP`、`ruleSets: ph-bir-train-2023-2026` `[2023-01-01, 2027-01-01)`）。
- **法規元資料**：`LAW_META`（`region: 'PH'`, `taxYear: '2025-2026'`, `effectiveFrom: '2023-01-01'`, `reviewDue: '2027-01-01'`, `authority: 'Bureau of Internal Revenue (BIR) — NIRC Sec. 24(A)(2)(b) & Sec. 116'`）；2027-01-01 起依 R130 顯示低調黃色覆核警示條並保持開放試算（未自動順延覆核日）。

## 品質驗證與評審團 2.1

- **評審團 2.1 最終分數**：**94 / 100**（Round 2 獨立唯讀實看雙端截圖，**0 P0 / 0 P1**；Round 1 為 91/100，已修復 `@media print` 漏出 `#lawReviewBanner[hidden]` 之 P1 與全數 P2 建議）。
- **合規底線燈號**：R105 Pass（含 `@media screen` + `@media print` 雙防護）／R110 Pass（`#moreApps` 僅於「？」底部）／R099 Pass（中性 `.btn-subtle` + `popover="manual"` Undo Toast）／R053 Pass（主頁 `#shareBtn` 隱私 `#fragment` 分享）。
- **雙端實機量測**：
  - 桌機 `1280×800`：`shRatio=1.01`（`scrollH=811`）、`headerHeight=45px`、零水平溢位。
  - 手機 `390×844`：`Compare` 分頁 `shRatio=1.29`、`Schedule & Forms` 分頁 `shRatio=1.19`、`headerHeight=44px`、零水平溢位。
  - `@media print` 實測：`#lawReviewBanner[hidden]` 與 `.app-header` 均為 `none`，`#panelVerdict` / `#panelDetails` / `#panelForms` 強制展開為乾淨 A4 試算表。
- **自動化閘門**：
  - `node tools/prepare-preview.mjs`：`Preview v001`
  - `node --test tools/verify.mjs`：19/19 全數通過（0 skipped）
  - `stability-lint.mjs ph-bir-8pct --strict`：0 error / 0 warn
  - `stability-smoke.mjs ph-bir-8pct`：8/8 gates PASS

## 發布狀態（GH 單線解耦）

- **狀態**：已完成本機 `git commit`、登記 Local `catalog.mjs` 並釋放寫入鎖；**待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 directory-queue**（本輪嚴禁直接建倉或推送）。

## 公開清單 18 語系一句話自然簡介草稿（R040）

- `en`: Compare Philippines BIR 8% flat income tax against Graduated Income Tax (40% OSD or itemized) plus 3% Percentage Tax offline.
- `zh-TW`: 專為菲律賓自由工作者與獨資業者打造的 BIR 8% 平稅率 vs 累進稅（40% OSD）＋ 3% 營業稅離線試算比較工具。
- `zh-CN`: 专为菲律宾自由职业者与个体经营者打造的 BIR 8% 平税率 vs 累进税（40% OSD）＋ 3% 营业税离线试算对比工具。
- `ja`: フィリピンの個人事業主・フリーランス向けに、BIR 8%定率税と累進課税（40% OSD）＋3%事業税をオフラインで比較試算します。
- `ko`: 필리핀 프리랜서 및 개인사업자를 위해 BIR 8% 단일세율과 누진세(40% OSD) + 3% 영업세를 오프라인으로 비교 계산합니다.
- `es`: Compara sin conexión el impuesto fijo BIR del 8% en Filipinas frente al impuesto gradual (40% OSD o detallado) más 3% porcentual.
- `pt`: Compare offline o imposto fixo BIR de 8% nas Filipinas contra o imposto progressivo (40% OSD ou detalhado) mais 3% percentual.
- `fr`: Comparez hors ligne l’impôt forfaitaire BIR de 8 % aux Philippines avec le barème progressif (40 % OSD ou frais réels) et la taxe de 3 %.
- `de`: Vergleicht offline die philippinische BIR-8%-Pauschalsteuer mit der gestaffelten Einkommensteuer (40 % OSD) plus 3 % Umsatzabgabe.
- `it`: Confronta offline la tassa fissa BIR dell’8% nelle Filippine con l’imposta progressiva (40% OSD o analitica) più il 3% percentuale.
- `ru`: Офлайн-сравнение фиксированного налога BIR 8% на Филиппинах с прогрессивным налогом (40% OSD или расходы) и 3% процентным налогом.
- `tr`: Filipinler’de serbest çalışanlar için %8 sabit BIR gelir vergisini kademeli vergi (%40 OSD) ve %3 yüzdesel vergiyle çevrimdışı kıyaslayın.
- `ar`: قارن دون إنترنت ضريبة الدخل الثابتة 8% في الفلبين (BIR) مقابل الضريبة التصاعدية (خصم 40% OSD) وضريبة 3% النسبية.
- `hi`: फ़िलीपींस में फ्रीलांसरों के लिए BIR 8% फ्लैट आयकर बनाम क्रमिक कर (40% OSD) और 3% प्रतिशत कर की ऑफ़लाइन तुलना करें।
- `bn`: ফিলিপাইনের ফ্রিল্যান্সারদের জন্য BIR 8% ফ্ল্যাট আয়কর বনাম প্রগতিশীল কর (40% OSD) ও 3% শতাংশ করের অফলাইন তুলনা করুন।
- `id`: Bandingkan secara luring pajak datar BIR 8% di Filipina melawan pajak progresif (40% OSD atau rinci) ditambah pajak persentase 3%.
- `vi`: So sánh ngoại tuyến thuế khoán BIR 8% tại Philippines với thuế lũy tiến (40% OSD hoặc chi phí thực) cộng 3% thuế phần trăm.
- `th`: เปรียบเทียบภาษีเงินได้คงที่ BIR 8% ของฟิลิปปินส์กับภาษีอัตราก้าวหน้า (หักเหมา 40% OSD) บวกภาษี 3% แบบออฟไลน์

## v003 A 軌 `calculator-kit` 同位取代驗收（2027-01-01）

- **合併與保護**：已先備份本機未提交 `T4`（`PH-BIR-8PCT-P2-001`）補丁並無損合併 `origin/main`（保留 `docs/LAW-SPEC.md` `R0-VERIFIED`、`#helpShareApp` 18 語系鍵與 `history/v001.html`）；順手移除 `4da341b` 之 `window.prompt()` 備援改用 `copyTextWithFallback` + Toast（通過 R099/R143 嚴格 Lint）。
- **PH-BIR-8PCT-P2-001 根治與體驗打磨**：以 `calculator-kit` 原生 `parseStrictInputNumber` 覆蓋 `grossInput`、`expensesInput`、`cwtInput`，拒絕 `-100`、`−100`、`－100`、空白營收、`1,00`、`12.345`、`> ₱1B`，保留錯誤輸入原稿（離焦不覆寫為 0）、顯示 `role="alert"` 錯誤、全面撤回衍生結果至 `—`（含重設 `#cardGradSub` 防殘留 `12% VAT regime`）、停用 Share/Copy/Print 並於修正或點 Preset/Sample/Reset 即刻恢復；補上 `40% OSD (Optional Std. Ded.)`、空白費用/CWT 計 ₱0 提示與 `After Tax (excl. exp.)`。
- **Parity Matrix**：14/14 既有核心功能與賣點零閹割（12 `preserved`、2 `improved`、`0 blocked`）。
- **全套自動化驗證**：
  - `check-law-spec.mjs ph-bir-8pct --require-r0-verified`：PASS（`R0-VERIFIED`、2 官方來源、5 spot checks）
  - 三方對拍（舊 `HEAD:calc.js` × 新 `calculator-kit` × 15 獨立 Oracle）：**1,191 / 1,191 全數一致（0 regression / 0 unresolved / 5,955 invariant checks 0 失敗）**
  - 突變測試：**6 / 6 攔截成功**（VAT 上限差一、免稅額歸零、負營收放行、2027 舊表越界、缺 comparison/boundary probe）
  - 儲存鍵遷移與回退演練：保留 `ph-bir-8pct.state.v1` 無損續用，`v1 → v2 → mutate → rollback v1 → mutate v1 → re-upgrade v2` 與損毀 JSON 保護全過
  - `node --test tools/verify.mjs`：**24 / 24 PASS（0 skipped）**
  - `node tools/verify-calc-app.mjs ph-bir-8pct --require-law-spec --smoke`：**15/15 Oracles、7/7 R230、stability-lint --strict 0 error / 0 warn、stability-smoke 8/8 gates PASS**
- **雙端截圖與評審團 2.1 自評**：**96 / 100（0 P0 / 0 P1）**
  - 桌機 `1280×800`：`shRatio=1.08`（含 2027-01-01 黃色覆核警示條）、`headerH=45px`、零溢位
  - 手機 `390×844`：`Compare shRatio=1.40`、`Schedule & Forms shRatio=1.30`、`headerH=44px`、`tinyButtons: []`（全控制項 ≥ 44×44px）
  - `file://offline.html` 與 `@media print` 實測皆 PASS（0 console/page error）

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-27T13:59:53.869Z
- **GitHub 儲存庫**：https://github.com/peterkuo/ph-bir-8pct（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/ph-bir-8pct/
- **發布版號**：v001（`origin/main` 已推進至 `v002`；本輪準備發布 `v003` 並封存 `v002`）
- **公關佇列**：已透過 `publish-app.mjs ph-bir-8pct --sync --queue` 投遞至 `webApps` 待合批收錄。
