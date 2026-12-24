#!/bin/bash
# Runs all of v5 inside a Colab session. Scans stay on this session's temporary disk.
set -eo pipefail
cd /content; mkdir -p oas2
R=https://raw.githubusercontent.com/AKARSH24012006/EDRAS-Dementia-AI/${REV:-main}
B=https://download.nrg.wustl.edu/data
echo "download started $(date +%T)"
for p in PART1 PART2; do [ -f oas2/$p.done ] || (set -o pipefail; curl -sSfL --retry 5 $B/OAS2_RAW_$p.tar.gz | tar xz -C oas2; touch oas2/$p.done) & pids+=($!); done
for f in v4_train.py v4_bet.py v5_train.py v5_measure.py; do curl -sSfL -O $R/training/$f; done
curl -sSfL -o v1.onnx $R/edras-system/ai_engine/models/dementia_cnn.onnx
[ -d oldt ] && SKIP=1
[ -d hippo ] || git clone -q https://github.com/bthyreau/hippodeep_pytorch hippo
git -C hippo checkout -q 97a1d81e08e95e6f2775f5185bd03f2cf6c25a2d
[ -n "$SKIP" ] || pip install -q deepbet antspyx nilearn onnxruntime 2>&1 | tail -1 || true
[ -n "$SKIP" ] || pip install -q --target /content/oldt "torch==2.9.1" "numpy<2.4" 2>&1 | tail -1 || true
echo "tools ready $(date +%T)"
for p in "${pids[@]}"; do wait $p; done
echo "scans ready $(date +%T)"
OLD_TORCH=/content/oldt python v5_measure.py 2>&1
[ -s oas2/demo.xlsx ] || for i in $(seq 200); do   # the OASIS website is sometimes slow to answer
  curl -sSfL --connect-timeout 20 --max-time 60 -A "Mozilla/5.0" -o oas2/demo.xlsx https://sites.wustl.edu/oasisbrains/files/2024/03/oasis_longitudinal_demographics-8d83e569fa2e2d30.xlsx && break
  echo "patient file: try $i failed"; sleep 30
done
[ -s oas2/demo.xlsx ] || { echo "could not get the patient file"; exit 1; }
echo "patient file ready $(date +%T)"
OLD_TORCH=/content/oldt python v5_train.py 2>&1
