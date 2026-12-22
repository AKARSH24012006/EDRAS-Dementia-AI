# EDRAS model results (locked test set: 53 patients, 54 scans)

| Model | Scan accuracy, all | Age 60+ (26 scans) | Under 60 (28 scans) | 5-fold CV scan accuracy |
|---|---|---|---|---|
| v1 EfficientNet-B0, 224x224 (deployed) | 77.8% | 53.8% | 100% | not run |
| v2 EfficientNet-B0, 384x192, 5-fold CV | 75.9% | 50.0% | 100% | 82.1% |
| v2 + age + sex | 72.2% | | | 71.8% |
| v2 + age + sex + MMSE | 77.8% | | | 82.4% |
| v3 A: 5-model EfficientNet-B0 ensemble | 75.9% | 50.0% | 100% | 80.8% |
| Baseline: always "Non Demented" | 48% | 50.0% | 100% | |

Age-60+ test labels: 13 Non Demented, 9 Very Mild, 3 Mild, 1 Moderate.

Findings (21 Dec 2026)
- Image labels match OASIS CDR for 100% of scans that have a CDR. The 166 scans without CDR are people aged 18-57, all labelled Non Demented; these young brains make the overall accuracy look better than it is for older adults.
- v2 did not beat v1 on the locked test, so v1 stays deployed. Differences of one or two scans are within noise on 54 scans.
- Fusion with age/sex hurt; adding MMSE only matched v1. Fusion is not deployed.
- The limiting factor is data: 21 Mild and 2 Moderate patients. See the OASIS-3 / ADNI application plan.
- Next experiments should report age-60+ accuracy and ideally train/evaluate on age 60+ only.

Deployment: Netlify (frontend) and Render (backend) both redeploy automatically on every push to main.

## v3 (22 Dec 2026): ensemble and age-60+ screening, decision rules fixed before training

| Experiment | Locked-test result | Rule | Shipped |
|---|---|---|---|
| A: 5-model ensemble, 4 stages | 75.9% all, 50.0% age 60+ | must be >= 77.8% and >= 53.8% | No |
| B: 60+ healthy-vs-impaired screening (140 dev patients 60+) | 57.7% accuracy, AUC 0.61, sensitivity 46%, specificity 69% (26 scans) | >= 65% and AUC >= 0.70 | No |
| v1 used as a screener, same 26 scans | 53.8% accuracy, AUC 0.60 | | |

Cross-validation for B was 67.1% / AUC 0.70, so the test shortfall is partly the small test set (26 scans: one scan = 3.8 points).

Conclusion: three model designs (v1, v2, v3) all land at about 50-58% for people aged 60+. Single-slice image models on OASIS-1 have hit the limit of this data. More training on it is not worthwhile; the next gain needs more older, impaired patients (OASIS-3 / ADNI) or full 3D scans. The locked test has now been used to compare three designs, so its numbers carry a little selection bias; a fresh test set should come with new data.
