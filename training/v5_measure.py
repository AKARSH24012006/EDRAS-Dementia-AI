"""Slow part of v5 (brain extraction, alignment, hippocampus) for every downloaded visit. Needs no patient file or labels."""
import os, sys, glob
import pandas as pd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import v4_train as v4, v5_train as v5
s = sorted({h.split("/")[-3] for h in glob.glob(f"{v4.ROOT}/**/RAW/mpr-*.hdr", recursive=True)})
stub = pd.DataFrame({"Subject ID": [x.rsplit("_", 1)[0] for x in s], "MRI ID": s, "CDR": 0})
real = pd.read_excel
if __name__ == "__main__":
    pd.read_excel = lambda *a, **k: stub      # placeholder list of visits; no labels involved in measuring
    print("measuring", len(s), "visits (the 'impaired' figure on the next line is a placeholder)", flush=True)
    v5.hippocampus(v4.prepare()); print("MEASURED", flush=True)
