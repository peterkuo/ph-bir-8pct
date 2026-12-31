# LAW-SPEC: Philippines BIR 8% Flat Income Tax Option (`ph-bir-8pct`)

## 1. Metadata & Effective Window
- **App Slug**: `ph-bir-8pct`
- **Jurisdiction**: Philippines (PH — Bureau of Internal Revenue / BIR)
- **Statute / Scheme**: NIRC Sec. 24(A)(2)(b) as amended by RA 10963 (TRAIN Law) — 8% Optional Flat Income Tax Rate on Gross Sales/Receipts (PHP 3,000,000 VAT Threshold & PHP 250,000 Purely Self-Employed Exemption)
- **Active Law Window**: `2018-01-01` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-15`
- **Currency & Rounding**: PHP (₱); rounded half-up to 2 decimal places (`r2`).
- **R0 Status**: `R0-VERIFIED`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | Bureau of Internal Revenue (BIR) | Revenue Regulations No. 8-2018 (TRAIN Law 8% Income Tax Rate Option for Self-Employed & Professionals) | https://www.bir.gov.ph/ |
| S2 | Official Gazette of the Philippines | Republic Act No. 10963 (Tax Reform for Acceleration and Inclusion / TRAIN Law) | https://www.officialgazette.gov.ph/ |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `grossReceiptsPhp` | number | `>= 0` | `1000000` | Annual gross sales/receipts and other non-operating income in PHP. |
| `taxpayerType` | enum | `purely_self_employed` \| `mixed_income` | `purely_self_employed` | Purely self-employed gets PHP 250,000 deduction; mixed-income earner gets PHP 0 deduction on business receipts. |

### 3.2 Core Statutory Constants (2026)
1. **VAT Eligibility Threshold (S1, S2)**: **`PHP 3,000,000`** annual gross sales/receipts. Exceeding `PHP 3,000,000` disqualifies the taxpayer from the 8% option (graduated tax + 12% VAT applies).
2. **8% Flat Rate (In Lieu of Graduated Tax + 3% Percentage Tax, S1)**:
   - **Purely Self-Employed / Professional**: `taxDue = max(0, grossReceiptsPhp - 250000) * 0.08`.
   - **Mixed-Income Earner (Business Portion)**: `taxDue = grossReceiptsPhp * 0.08` (no PHP 250,000 deduction because it is already embedded in the compensation graduated bracket).

### 3.3 Exact Calculation Algorithm
```text
eligible = (grossReceiptsPhp <= 3000000)
exemption = (taxpayerType == 'purely_self_employed') ? 250000 : 0
taxableBase = max(0, grossReceiptsPhp - exemption)
taxDuePhp = eligible ? round2(taxableBase * 0.08) : null
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (Purely Self-Employed PHP 1,000,000 -> (1M - 250k) × 8% = PHP 60,000)**: `grossReceiptsPhp=1000000, taxpayerType=purely_self_employed, eligible=true, taxableBase=750000, taxDuePhp=60000` (S1).
2. **Case 2 (Purely Self-Employed PHP 250,000 -> PHP 0)**: `grossReceiptsPhp=250000, taxpayerType=purely_self_employed, eligible=true, taxableBase=0, taxDuePhp=0` (S1).
3. **Case 3 (Mixed-Income Earner PHP 1,000,000 -> no 250k deduction -> 1M × 8% = PHP 80,000)**: `grossReceiptsPhp=1000000, taxpayerType=mixed_income, eligible=true, taxableBase=1000000, taxDuePhp=80000` (S1).
4. **Case 4 (Purely Self-Employed at VAT ceiling PHP 3,000,000 -> 2.75M × 8% = PHP 220,000)**: `grossReceiptsPhp=3000000, taxpayerType=purely_self_employed, eligible=true, taxableBase=2750000, taxDuePhp=220000` (S1).
5. **Case 5 (Exceeds VAT threshold PHP 3,500,000 -> ineligible)**: `grossReceiptsPhp=3500000, taxpayerType=purely_self_employed, eligible=false` (S2).

## 5. Uncertainties & Open Questions
- None.

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified Philippines BIR 8% flat income tax option, PHP 3M VAT threshold, and PHP 250k purely self-employed deduction across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | R0 Auditor P2-T1-B9 | `verified-enacted-in-force` | Blind runtime audit of `calc.js` and `app.js` matched PHP 3M VAT ceiling, PHP 250k deduction, mixed-income 0 deduction, 8% rate, and all 5 spot checks; upgraded to R0-VERIFIED. | S1, S2 |
