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

## v4 (23 Dec 2026): OASIS-2, healthy (CDR 0) vs any impairment (CDR > 0), ages 60+

150 people, 373 visits. 45 people (105 visits) were locked away and scored once. Pass rules were fixed before the run.

| Model, on the 45 locked people | AUC | Balanced accuracy | Accuracy | Impaired found | Healthy found |
|---|---|---|---|---|---|
| v4 (three brain views combined, chosen by cross-validation, CV AUC 0.709) | 0.742 (95% range 0.60 to 0.86) | 62.4% | 61.9% | 69.4% | 55.4% |
| v1 (live), up to 16 slices per scan | 0.707 | 68.1% | 69.5% | 46.9% | 89.3% |
| Raw slices only (information only) | 0.614 | 61.4% | 61.0% | 67.3% | 55.4% |
| Always "healthy" | 0.500 | 50.0% | 53.3% | 0% | 100% |

Decision: not shipped. Needed AUC >= 0.75 (got 0.742), balanced accuracy >= 70% (got 62.4%), better than v1 in >= 90% of resamples (got 67%). v1 stays live.

- This is a different question from the 4-stage scores above, so the percentages can't be compared with 77.8% or 53.8%.
- v1 was trained on OASIS-1. Some people may be in both datasets, which would flatter v1 here; the public files don't say.
- These 45 people are now used up as a test set. Choosing a new threshold or model on them would need a fresh test set.

## v5 (24 Dec 2026): measured hippocampus, ventricles and brain tissue, OASIS-2, healthy vs any impairment

Same 105 development and 45 test people as v4. Rules were fixed before the run. All 373 visits were measured.

| Cross-validation, 105 development people | AUC | Balanced accuracy |
|---|---|---|
| hippo (hippocampus / head size, age, sex) | 0.798 | 75.9% |
| volumes (+ ventricles, tissue) | 0.785 | 75.0% |
| volumes_v1 (+ v1's score), chosen | 0.835 | 82.7% |
| volumes_v1 + MMSE, information only | 0.897 | 83.0% |
| v1 alone (live) | 0.831 | - |

| 45 test people (second look, already used once for v4) | AUC | Balanced accuracy | Accuracy | Impaired found | Healthy found |
|---|---|---|---|---|---|
| volumes_v1 | 0.754 (95% range 0.61 to 0.88) | 70.8% | 71.4% | 61.2% | 80.4% |
| volumes_v1 + MMSE, information only | 0.887 | 82.5% | 82.9% | 77.6% | 87.5% |
| v1 (live) | 0.707 | 68.1% | 69.5% | 46.9% | 89.3% |

Decision: not shipped. AUC (0.754 >= 0.75) and balanced accuracy (70.8% >= 70%) passed; "beats v1 in >= 90% of resamples" failed (86%).

- MMSE is part of how impairment is judged, so scores that use it are partly circular.
- v1 scores 0.831 on the development people but 0.707 on the test people. One possible reason is that v1 saw some of these people in OASIS-1 training.
  That would also flatter volumes_v1. The hippo model never used v1, so it is the cleaner result.
- Next check: the hippo model, unchanged, on OASIS-1 people aged 60+, leaving out anyone who may also be in OASIS-2.
  Models that use v1's score can only be tested on v1's 53 held-out OASIS-1 people, because v1 trained on the rest.
