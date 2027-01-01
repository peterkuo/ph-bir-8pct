'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "ph-bir-8pct",
  "revision": "1.0.0",
  "mode": "production",
  "templates": [
    "A",
    "C",
    "D"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "PH",
    "jurisdiction": "PH-National",
    "taxYear": "2025-2026",
    "effectiveFrom": "2023-01-01",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2027-01-01",
    "authority": "Bureau of Internal Revenue (BIR) — NIRC Sec. 24(A)(2)(b) & Sec. 116",
    "officialUrl": "https://www.bir.gov.ph/",
    "checkedAt": "2026-12-31",
    "timeZone": "Asia/Manila",
    "sources": [
      "BIR Revenue Regulations No. 8-2018 (TRAIN Law 8% Income Tax Rate Option)",
      "Republic Act No. 10963 (TRAIN Law 2023+ permanent graduated brackets)",
      "NIRC Sec. 34(L) (40% Optional Standard Deduction), Sec. 116 (3% Percentage Tax), RA 11976 (EOPT Act)"
    ],
    "exclusions": [
      "Mixed-income Option B estimates business/professional receipts standalone without stacking employer compensation",
      "Mandatory 12% VAT regime applies when gross annual receipts exceed PHP 3,000,000"
    ],
    "assumptions": [
      "All PHP amounts are computed in exact integer centavos (1 PHP = 100 centavos) with HALF_UP rounding"
    ]
  },
  "ruleSets": [
    {
      "id": "ph-bir-train-2023-2026",
      "from": "2023-01-01",
      "toExclusive": "2027-01-01",
      "paramsRef": "ph2026"
    }
  ],
  "format": {
    "currency": "PHP",
    "moneyDigits": 2,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "grossCentavos",
      "type": "money",
      "min": "0",
      "max": "100000000000",
      "default": "1200000.00",
      "allowGrouping": true,
      "privacy": "private",
      "required": true
    },
    {
      "id": "deductionMode",
      "type": "enum",
      "options": [
        "osd",
        "itemized"
      ],
      "default": "osd",
      "privacy": "public",
      "required": true
    },
    {
      "id": "expensesCentavos",
      "type": "money",
      "min": "0",
      "max": "100000000000",
      "default": "0.00",
      "emptyValue": "0",
      "allowGrouping": true,
      "privacy": "private",
      "required": false
    },
    {
      "id": "taxpayerType",
      "type": "enum",
      "options": [
        "pure",
        "mixed"
      ],
      "default": "pure",
      "privacy": "public",
      "required": true
    },
    {
      "id": "cwtCentavos",
      "type": "money",
      "min": "0",
      "max": "100000000000",
      "default": "0.00",
      "emptyValue": "0",
      "allowGrouping": true,
      "privacy": "private",
      "required": false
    },
    {
      "id": "deductPtInItemized",
      "type": "boolean",
      "default": true,
      "privacy": "public",
      "required": true
    }
  ],
  "presets": [
    {
      "id": "gross-300k",
      "kind": "synthetic",
      "values": {
        "grossCentavos": "300000.00"
      }
    },
    {
      "id": "gross-600k",
      "kind": "synthetic",
      "values": {
        "grossCentavos": "600000.00"
      }
    },
    {
      "id": "gross-1200k",
      "kind": "synthetic",
      "values": {
        "grossCentavos": "1200000.00"
      }
    },
    {
      "id": "gross-2400k",
      "kind": "synthetic",
      "values": {
        "grossCentavos": "2400000.00"
      }
    },
    {
      "id": "gross-3000k",
      "kind": "synthetic",
      "values": {
        "grossCentavos": "3000000.00"
      }
    }
  ],
  "params": {
    "ph2026": {
      "maxAmountCentavos": "100000000000",
      "vatThresholdCentavos": "300000000",
      "exempt250kCentavos": "25000000",
      "flatRatePct": "8",
      "percentageTaxRatePct": "3",
      "osdRatePct": "40",
      "graduatedTiers": [
        {
          "upTo": "25000000",
          "rateNum": "0"
        },
        {
          "upTo": "40000000",
          "rateNum": "15"
        },
        {
          "upTo": "80000000",
          "rateNum": "20"
        },
        {
          "upTo": "200000000",
          "rateNum": "25"
        },
        {
          "upTo": "800000000",
          "rateNum": "30"
        },
        {
          "upTo": null,
          "rateNum": "35"
        }
      ],
      "invB1Min": "25000000",
      "invB1MaxTax": "2250000",
      "invB1Rate": "15",
      "invB2Min": "40000000",
      "invB2Base": "2250000",
      "invB2MaxTax": "10250000",
      "invB2Rate": "20",
      "invB3Min": "80000000",
      "invB3Base": "10250000",
      "invB3MaxTax": "40250000",
      "invB3Rate": "25",
      "invB4Min": "200000000",
      "invB4Base": "40250000",
      "invB4MaxTax": "220250000",
      "invB4Rate": "30",
      "invB5Min": "800000000",
      "invB5Base": "220250000",
      "invB5Rate": "35"
    }
  },
  "nodes": [
    {
      "id": "checkedGross",
      "op": "round.clamp",
      "args": [
        "$in.grossCentavos"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxAmountCentavos",
      "errorField": "grossCentavos"
    },
    {
      "id": "checkedExpenses",
      "op": "round.clamp",
      "args": [
        "$in.expensesCentavos"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxAmountCentavos",
      "errorField": "expensesCentavos"
    },
    {
      "id": "checkedCwt",
      "op": "round.clamp",
      "args": [
        "$in.cwtCentavos"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxAmountCentavos",
      "errorField": "cwtCentavos"
    },
    {
      "id": "eligible8Pct",
      "op": "logic.lte",
      "args": [
        "$n.checkedGross",
        "$p.vatThresholdCentavos"
      ]
    },
    {
      "id": "headroomCentavos",
      "op": "math.sub",
      "args": [
        "$p.vatThresholdCentavos",
        "$n.checkedGross"
      ]
    },
    {
      "id": "isPure",
      "op": "logic.eq",
      "args": [
        "$in.taxpayerType",
        {
          "literal": "pure"
        }
      ]
    },
    {
      "id": "isOsd",
      "op": "logic.eq",
      "args": [
        "$in.deductionMode",
        {
          "literal": "osd"
        }
      ]
    },
    {
      "id": "exemptCap",
      "op": "math.min",
      "args": [
        "$n.checkedGross",
        "$p.exempt250kCentavos"
      ]
    },
    {
      "id": "flatExemptApplied",
      "op": "logic.if",
      "args": [
        "$n.isPure",
        "$n.exemptCap",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "flatBaseRaw",
      "op": "math.sub",
      "args": [
        "$n.checkedGross",
        "$n.flatExemptApplied"
      ]
    },
    {
      "id": "flatTaxableBase",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.flatBaseRaw"
      ]
    },
    {
      "id": "flatTaxRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.flatTaxableBase",
        "$p.flatRatePct",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "flatTotalTax",
      "op": "logic.if",
      "args": [
        "$n.eligible8Pct",
        "$n.flatTaxRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "flatDueRaw",
      "op": "math.sub",
      "args": [
        "$n.flatTotalTax",
        "$n.checkedCwt"
      ]
    },
    {
      "id": "flatNetDueAfterCwt",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.flatDueRaw"
      ]
    },
    {
      "id": "flatExcessRaw",
      "op": "math.sub",
      "args": [
        "$n.checkedCwt",
        "$n.flatTotalTax"
      ]
    },
    {
      "id": "flatCwtExcess",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.flatExcessRaw"
      ]
    },
    {
      "id": "flatKeepRaw",
      "op": "math.sub",
      "args": [
        "$n.checkedGross",
        "$n.flatTotalTax"
      ]
    },
    {
      "id": "flatNetTakeHome",
      "op": "logic.if",
      "args": [
        "$n.eligible8Pct",
        "$n.flatKeepRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "pctTaxRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.checkedGross",
        "$p.percentageTaxRatePct",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "percentageTax",
      "op": "logic.if",
      "args": [
        "$n.eligible8Pct",
        "$n.pctTaxRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "osdRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.checkedGross",
        "$p.osdRatePct",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "osdCentavos",
      "op": "logic.if",
      "args": [
        "$n.isOsd",
        "$n.osdRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "itemizedOpexCap",
      "op": "math.min",
      "args": [
        "$n.checkedGross",
        "$n.checkedExpenses"
      ]
    },
    {
      "id": "itemizedOpexCentavos",
      "op": "logic.if",
      "args": [
        "$n.isOsd",
        {
          "int": "0"
        },
        "$n.itemizedOpexCap"
      ]
    },
    {
      "id": "afterOpexRaw",
      "op": "math.sub",
      "args": [
        "$n.checkedGross",
        "$n.itemizedOpexCap"
      ]
    },
    {
      "id": "afterOpex",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.afterOpexRaw"
      ]
    },
    {
      "id": "deductiblePtCap",
      "op": "math.min",
      "args": [
        "$n.afterOpex",
        "$n.percentageTax"
      ]
    },
    {
      "id": "shouldDeductPt",
      "op": "logic.and",
      "args": [
        "$n.eligible8Pct",
        "$in.deductPtInItemized"
      ]
    },
    {
      "id": "deductiblePtWhenItem",
      "op": "logic.if",
      "args": [
        "$n.shouldDeductPt",
        "$n.deductiblePtCap",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "deductiblePtCentavos",
      "op": "logic.if",
      "args": [
        "$n.isOsd",
        {
          "int": "0"
        },
        "$n.deductiblePtWhenItem"
      ]
    },
    {
      "id": "itemizedSum",
      "op": "math.add",
      "args": [
        "$n.itemizedOpexCap",
        "$n.deductiblePtWhenItem"
      ]
    },
    {
      "id": "itemizedDedCap",
      "op": "math.min",
      "args": [
        "$n.checkedGross",
        "$n.itemizedSum"
      ]
    },
    {
      "id": "deductionCentavos",
      "op": "logic.if",
      "args": [
        "$n.isOsd",
        "$n.osdRaw",
        "$n.itemizedDedCap"
      ]
    },
    {
      "id": "gradTaxableRaw",
      "op": "math.sub",
      "args": [
        "$n.checkedGross",
        "$n.deductionCentavos"
      ]
    },
    {
      "id": "gradTaxableIncome",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.gradTaxableRaw"
      ]
    },
    {
      "id": "gradTaxCalc",
      "op": "tier.progressive",
      "args": [
        "$n.gradTaxableIncome",
        "$p.graduatedTiers"
      ],
      "rateDenominator": 100,
      "roundAt": "perTier",
      "rounding": "HALF_UP"
    },
    {
      "id": "gradTotalTax",
      "op": "math.add",
      "args": [
        "$n.gradTaxCalc",
        "$n.percentageTax"
      ]
    },
    {
      "id": "gradDueRaw",
      "op": "math.sub",
      "args": [
        "$n.gradTotalTax",
        "$n.checkedCwt"
      ]
    },
    {
      "id": "gradNetDueAfterCwt",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.gradDueRaw"
      ]
    },
    {
      "id": "gradExcessRaw",
      "op": "math.sub",
      "args": [
        "$n.checkedCwt",
        "$n.gradTotalTax"
      ]
    },
    {
      "id": "gradCwtExcess",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.gradExcessRaw"
      ]
    },
    {
      "id": "gradNetTakeHome",
      "op": "math.sub",
      "args": [
        "$n.checkedGross",
        "$n.gradTotalTax"
      ]
    },
    {
      "id": "costComparison",
      "op": "compare.cost",
      "args": [
        "$n.flatTotalTax",
        "$n.gradTotalTax"
      ],
      "planIds": [
        "8pct",
        "graduated"
      ]
    },
    {
      "id": "flatLessGrad",
      "op": "logic.lt",
      "args": [
        "$n.flatTotalTax",
        "$n.gradTotalTax"
      ]
    },
    {
      "id": "gradLessFlat",
      "op": "logic.lt",
      "args": [
        "$n.gradTotalTax",
        "$n.flatTotalTax"
      ]
    },
    {
      "id": "eligibleWinnerLabel",
      "op": "logic.if",
      "args": [
        "$n.flatLessGrad",
        {
          "literal": "8pct"
        },
        "$n.gradOrTieLabel"
      ]
    },
    {
      "id": "gradOrTieLabel",
      "op": "logic.if",
      "args": [
        "$n.gradLessFlat",
        {
          "literal": "graduated"
        },
        {
          "literal": "tie"
        }
      ]
    },
    {
      "id": "winner",
      "op": "logic.if",
      "args": [
        "$n.eligible8Pct",
        "$n.eligibleWinnerLabel",
        {
          "literal": "vat-required"
        }
      ]
    },
    {
      "id": "saveFlat",
      "op": "math.sub",
      "args": [
        "$n.gradTotalTax",
        "$n.flatTotalTax"
      ]
    },
    {
      "id": "saveGrad",
      "op": "math.sub",
      "args": [
        "$n.flatTotalTax",
        "$n.gradTotalTax"
      ]
    },
    {
      "id": "absSavings",
      "op": "logic.if",
      "args": [
        "$n.flatLessGrad",
        "$n.saveFlat",
        "$n.saveGradOrZero"
      ]
    },
    {
      "id": "saveGradOrZero",
      "op": "logic.if",
      "args": [
        "$n.gradLessFlat",
        "$n.saveGrad",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "savingsCentavos",
      "op": "logic.if",
      "args": [
        "$n.eligible8Pct",
        "$n.absSavings",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "grossPos",
      "op": "logic.gt",
      "args": [
        "$n.checkedGross",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "flatGtPt",
      "op": "logic.gt",
      "args": [
        "$n.flatTotalTax",
        "$n.percentageTax"
      ]
    },
    {
      "id": "canHaveBreakEven",
      "op": "logic.and",
      "args": [
        "$n.eligible8Pct",
        "$n.grossPos",
        "$n.flatGtPt"
      ]
    },
    {
      "id": "targetGradItRaw",
      "op": "math.sub",
      "args": [
        "$n.flatTotalTax",
        "$n.percentageTax"
      ]
    },
    {
      "id": "targetGradIt",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.targetGradItRaw"
      ]
    },
    {
      "id": "inB1",
      "op": "logic.lte",
      "args": [
        "$n.targetGradIt",
        "$p.invB1MaxTax"
      ]
    },
    {
      "id": "inB2",
      "op": "logic.lte",
      "args": [
        "$n.targetGradIt",
        "$p.invB2MaxTax"
      ]
    },
    {
      "id": "inB3",
      "op": "logic.lte",
      "args": [
        "$n.targetGradIt",
        "$p.invB3MaxTax"
      ]
    },
    {
      "id": "inB4",
      "op": "logic.lte",
      "args": [
        "$n.targetGradIt",
        "$p.invB4MaxTax"
      ]
    },
    {
      "id": "b1Excess",
      "op": "math.mulDivRound",
      "args": [
        "$n.targetGradIt",
        {
          "int": "100"
        },
        "$p.invB1Rate"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "b1Taxable",
      "op": "math.add",
      "args": [
        "$p.invB1Min",
        "$n.b1Excess"
      ]
    },
    {
      "id": "b2Diff",
      "op": "math.sub",
      "args": [
        "$n.targetGradIt",
        "$p.invB2Base"
      ]
    },
    {
      "id": "b2Pos",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.b2Diff"
      ]
    },
    {
      "id": "b2Excess",
      "op": "math.mulDivRound",
      "args": [
        "$n.b2Pos",
        {
          "int": "100"
        },
        "$p.invB2Rate"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "b2Taxable",
      "op": "math.add",
      "args": [
        "$p.invB2Min",
        "$n.b2Excess"
      ]
    },
    {
      "id": "b3Diff",
      "op": "math.sub",
      "args": [
        "$n.targetGradIt",
        "$p.invB3Base"
      ]
    },
    {
      "id": "b3Pos",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.b3Diff"
      ]
    },
    {
      "id": "b3Excess",
      "op": "math.mulDivRound",
      "args": [
        "$n.b3Pos",
        {
          "int": "100"
        },
        "$p.invB3Rate"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "b3Taxable",
      "op": "math.add",
      "args": [
        "$p.invB3Min",
        "$n.b3Excess"
      ]
    },
    {
      "id": "b4Diff",
      "op": "math.sub",
      "args": [
        "$n.targetGradIt",
        "$p.invB4Base"
      ]
    },
    {
      "id": "b4Pos",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.b4Diff"
      ]
    },
    {
      "id": "b4Excess",
      "op": "math.mulDivRound",
      "args": [
        "$n.b4Pos",
        {
          "int": "100"
        },
        "$p.invB4Rate"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "b4Taxable",
      "op": "math.add",
      "args": [
        "$p.invB4Min",
        "$n.b4Excess"
      ]
    },
    {
      "id": "b5Diff",
      "op": "math.sub",
      "args": [
        "$n.targetGradIt",
        "$p.invB5Base"
      ]
    },
    {
      "id": "b5Pos",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.b5Diff"
      ]
    },
    {
      "id": "b5Excess",
      "op": "math.mulDivRound",
      "args": [
        "$n.b5Pos",
        {
          "int": "100"
        },
        "$p.invB5Rate"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "b5Taxable",
      "op": "math.add",
      "args": [
        "$p.invB5Min",
        "$n.b5Excess"
      ]
    },
    {
      "id": "inv45",
      "op": "logic.if",
      "args": [
        "$n.inB4",
        "$n.b4Taxable",
        "$n.b5Taxable"
      ]
    },
    {
      "id": "inv345",
      "op": "logic.if",
      "args": [
        "$n.inB3",
        "$n.b3Taxable",
        "$n.inv45"
      ]
    },
    {
      "id": "inv2345",
      "op": "logic.if",
      "args": [
        "$n.inB2",
        "$n.b2Taxable",
        "$n.inv345"
      ]
    },
    {
      "id": "maxTaxableForTie",
      "op": "logic.if",
      "args": [
        "$n.inB1",
        "$n.b1Taxable",
        "$n.inv2345"
      ]
    },
    {
      "id": "neededDedRaw",
      "op": "math.sub",
      "args": [
        "$n.checkedGross",
        "$n.maxTaxableForTie"
      ]
    },
    {
      "id": "neededTotalDed",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.neededDedRaw"
      ]
    },
    {
      "id": "neededMinusPtRaw",
      "op": "math.sub",
      "args": [
        "$n.neededTotalDed",
        "$n.percentageTax"
      ]
    },
    {
      "id": "neededMinusPt",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.neededMinusPtRaw"
      ]
    },
    {
      "id": "neededOpex",
      "op": "logic.if",
      "args": [
        "$in.deductPtInItemized",
        "$n.neededMinusPt",
        "$n.neededTotalDed"
      ]
    },
    {
      "id": "opexWithinGross",
      "op": "logic.lte",
      "args": [
        "$n.neededOpex",
        "$n.checkedGross"
      ]
    },
    {
      "id": "breakEvenApplicable",
      "op": "logic.and",
      "args": [
        "$n.canHaveBreakEven",
        "$n.opexWithinGross"
      ]
    },
    {
      "id": "breakEvenExpensesCentavos",
      "op": "logic.if",
      "args": [
        "$n.breakEvenApplicable",
        "$n.neededOpex",
        {
          "int": "0"
        }
      ]
    }
  ],
  "outputs": [
    {
      "id": "grossCentavos",
      "ref": "$n.checkedGross",
      "type": "money"
    },
    {
      "id": "eligible8Pct",
      "ref": "$n.eligible8Pct",
      "type": "boolean"
    },
    {
      "id": "headroomCentavos",
      "ref": "$n.headroomCentavos",
      "type": "money"
    },
    {
      "id": "flatExemptAppliedCentavos",
      "ref": "$n.flatExemptApplied",
      "type": "money"
    },
    {
      "id": "flatTaxableBaseCentavos",
      "ref": "$n.flatTaxableBase",
      "type": "money"
    },
    {
      "id": "flatTotalTaxCentavos",
      "ref": "$n.flatTotalTax",
      "type": "money"
    },
    {
      "id": "flatNetDueAfterCwtCentavos",
      "ref": "$n.flatNetDueAfterCwt",
      "type": "money"
    },
    {
      "id": "flatCwtExcessCentavos",
      "ref": "$n.flatCwtExcess",
      "type": "money"
    },
    {
      "id": "flatNetTakeHomeCentavos",
      "ref": "$n.flatNetTakeHome",
      "type": "money"
    },
    {
      "id": "osdCentavos",
      "ref": "$n.osdCentavos",
      "type": "money"
    },
    {
      "id": "itemizedOpexCentavos",
      "ref": "$n.itemizedOpexCentavos",
      "type": "money"
    },
    {
      "id": "deductiblePtCentavos",
      "ref": "$n.deductiblePtCentavos",
      "type": "money"
    },
    {
      "id": "deductionCentavos",
      "ref": "$n.deductionCentavos",
      "type": "money"
    },
    {
      "id": "gradTaxableIncomeCentavos",
      "ref": "$n.gradTaxableIncome",
      "type": "money"
    },
    {
      "id": "gradMarginalRatePct",
      "ref": "$n.gradTaxCalc.marginalRateNum",
      "type": "integer",
      "unit": "%"
    },
    {
      "id": "gradIncomeTaxCentavos",
      "ref": "$n.gradTaxCalc",
      "type": "money"
    },
    {
      "id": "percentageTaxCentavos",
      "ref": "$n.percentageTax",
      "type": "money"
    },
    {
      "id": "gradTotalTaxCentavos",
      "ref": "$n.gradTotalTax",
      "type": "money"
    },
    {
      "id": "gradNetDueAfterCwtCentavos",
      "ref": "$n.gradNetDueAfterCwt",
      "type": "money"
    },
    {
      "id": "gradCwtExcessCentavos",
      "ref": "$n.gradCwtExcess",
      "type": "money"
    },
    {
      "id": "gradNetTakeHomeCentavos",
      "ref": "$n.gradNetTakeHome",
      "type": "money"
    },
    {
      "id": "costComparison",
      "ref": "$n.costComparison",
      "type": "comparison"
    },
    {
      "id": "winner",
      "ref": "$n.winner",
      "type": "text"
    },
    {
      "id": "savingsCentavos",
      "ref": "$n.savingsCentavos",
      "type": "money"
    },
    {
      "id": "breakEvenApplicable",
      "ref": "$n.breakEvenApplicable",
      "type": "boolean"
    },
    {
      "id": "breakEvenExpensesCentavos",
      "ref": "$n.breakEvenExpensesCentavos",
      "type": "money"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "kpi",
        "refs": [
          "flatTotalTaxCentavos",
          "gradTotalTaxCentavos",
          "savingsCentavos",
          "headroomCentavos"
        ]
      },
      {
        "type": "compare"
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "compare",
      "details"
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "allowlist",
    "shareFields": [
      "deductionMode",
      "taxpayerType",
      "deductPtInItemized"
    ],
    "allowSensitiveShare": false
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "PH-BIR-LAW-S1-PURE-1M",
      "PH-BIR-LAW-S1-PURE-250K",
      "PH-BIR-LAW-S1-MIXED-1M",
      "PH-BIR-LAW-S1-PURE-3M-CEIL",
      "PH-BIR-LAW-S2-OVER-3P5M",
      "PH-BIR-OSD-TIE-400K",
      "PH-BIR-OSD-GRAD-WINS-420K",
      "PH-BIR-ITEMIZED-950K-500K-CODEX",
      "PH-BIR-ROUND-HALF-UP-300K-50",
      "PH-BIR-HIGH-BRACKET-25M"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "comparison",
      "field"
    ],
    "print": true,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
