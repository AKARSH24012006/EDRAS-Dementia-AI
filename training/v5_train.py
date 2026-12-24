"""EDRAS v5: measure the brain (hippocampus, fluid spaces, total tissue) instead of only looking at pictures.

Hippocampus size comes from hippodeep (github.com/bthyreau/hippodeep_pytorch), cloned at run time, not copied here.
Fixed before any result was seen:
  * Three candidates, each a plain logistic regression with C=1 and nothing tuned:
      hippo      = hippocampus / head size + age + sex
      volumes    = hippo + ventricle share + brain tissue share
      volumes_v1 = volumes + the live model's score
  * The candidate is chosen by cross-validation on the same 105 development people as v4.
  * The 45 test people were already used once for v4, so their score here is a second look, not proof.
  * v5 is PROMISING only if, on those 45: AUC >= 0.75, balanced accuracy >= 0.70, and it beats v1 in >= 90% of resamples.
    Even then it ships only after passing on new people (OASIS-1).
"""
import os, sys, json, glob, time, subprocess
import numpy as np, pandas as pd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import v4_train as v4
HIPPO = os.environ.get("HIPPO_DIR", "/content/hippo")

def hippocampus(demo):
    out = f"{v4.WORK}/hippo.csv"; have = pd.read_csv(out) if os.path.exists(out) else pd.DataFrame(columns=["sess", "tiv", "hl", "hr"])
    todo = [s for s in demo.sess if s not in set(have.sess)]; t0 = time.time()
    for i in range(0, len(todo), 25):
        b = todo[i:i+25]
        subprocess.run([sys.executable, f"{HIPPO}/hippodeep.py"] + [f"{v4.WORK}/{s}_t1.nii.gz" for s in b], check=True, cwd=v4.WORK,
                       env={**os.environ, "PYTHONPATH": os.environ["OLD_TORCH"]}, stdout=subprocess.DEVNULL)
        for s in b:
            f = f"{v4.WORK}/{s}_t1_hippoLR_volumes.csv"
            if os.path.exists(f):
                r = pd.read_csv(f).iloc[0]; have.loc[len(have)] = [s, r.eTIV, r.hippoL, r.hippoR]
            for x in glob.glob(f"{v4.WORK}/{s}_t1_*mask*.nii.gz"): os.remove(x)
        have.to_csv(out, index=False); print(f"hippocampus {i+len(b)}/{len(todo)} ({time.time()-t0:.0f}s)", flush=True)
    return demo.merge(have, on="sess", how="left")

def volumes(d):
    from sklearn.mixture import GaussianMixture
    v, m = d["vol"].astype("f4") / 255, d["mask"]; x = v[m][:, None]
    g = GaussianMixture(3, means_init=np.quantile(x, [.08, .4, .8])[:, None], random_state=0, max_iter=60).fit(x[::17])
    fluid = np.zeros(m.shape, "f4"); fluid[m] = g.predict_proba(x)[:, int(np.argmin(g.means_.ravel()))]
    ix = lambda mm, o: int((mm + o) / 1.5)                      # box around the ventricles in standard space
    box = fluid[ix(-32, 98):ix(32, 98), ix(-50, 134):ix(32, 134), ix(-6, 72):ix(34, 72)]
    return box.sum() / m.sum(), 1 - fluid[m].mean()

def main():
    import onnxruntime as ort, cv2
    from sklearn.pipeline import make_pipeline
    from sklearn.preprocessing import StandardScaler
    from sklearn.linear_model import LogisticRegression
    from sklearn.model_selection import StratifiedGroupKFold
    from sklearn.metrics import roc_auc_score as auc, balanced_accuracy_score as bal
    demo = hippocampus(v4.prepare())
    v1 = ort.InferenceSession(v4.V1, providers=["CPUExecutionProvider"]); rows = []
    for s in demo.sess:
        d = np.load(f"{v4.WORK}/{s}.npz"); ks = d["ks"]; vent, tis = volumes(d)
        x = np.repeat((d["raw"].astype("f4") / 255)[:, None], 3, 1); x = ((x - v4.MEAN[None, :, None, None]) / v4.STD[None, :, None, None]).astype("f4")
        p = 1 - v1.run(None, {v1.get_inputs()[0].name: x})[0][:, 0]
        rows.append([vent, tis, p[(ks >= 100) & (ks <= 160)].mean(), p[(255 - ks >= 100) & (255 - ks <= 160)].mean()])
    demo[["vent", "tissue", "v1a", "v1b"]] = rows
    miss = demo.hl.isna().sum(); demo = demo[demo.hl.notna()].reset_index(drop=True)
    demo["hippo"] = (demo.hl + demo.hr) / demo.tiv * 1000; demo["male"] = (demo["M/F"] == "M").astype(int)
    y, sub = demo.y.values, demo["sub"].values; te = demo["sub"].isin(v4.test_people(demo)).values; dv = ~te
    v1s = max(("v1a", "v1b"), key=lambda c: auc(y[dv], demo[c][dv])); demo["v1"] = demo[v1s]
    print(f"visits {len(demo)} (hippocampus missing in {miss}) | hippocampus size: median {np.median(demo.hl + demo.hr):.0f} mm3, "
          f"range {(demo.hl + demo.hr).min():.0f} to {(demo.hl + demo.hr).max():.0f}")
    base = ["hippo", "Age", "male"]; C = {"hippo": base, "volumes": base + ["vent", "tissue"], "volumes_v1": base + ["vent", "tissue", "v1"]}
    info = {"volumes_v1_MMSE": C["volumes_v1"] + ["MMSE"]}
    demo["MMSE"] = demo.MMSE.fillna(demo.MMSE[dv].median())
    w = lambda i: 1 / pd.Series(sub[i]).map(pd.Series(sub[i]).value_counts()).values
    fit = lambda c, i: make_pipeline(StandardScaler(), LogisticRegression(C=1, class_weight="balanced", max_iter=2000)).fit(
        demo[c].values[i], y[i], logisticregression__sample_weight=w(i))
    def cv(c, idx, reps=1 if v4.TEST_MODE else 10):
        p = np.zeros(len(idx))
        for r in range(reps):
            for a, b in StratifiedGroupKFold(v4.FOLDS, shuffle=True, random_state=r).split(idx, y[idx], sub[idx]):
                p[b] += fit(c, idx[a]).predict_proba(demo[c].values[idx[b]])[:, 1] / reps
        return p
    di, ti, al = np.where(dv)[0], np.where(te)[0], np.arange(len(demo)); score = {}
    print("\nCROSS-VALIDATION, 105 development people (AUC, balanced accuracy)")
    for k, c in {**C, **info}.items():
        p = cv(c, di); score[k] = auc(y[di], p); print(f"  {k:16s} {score[k]:.3f}  {bal(y[di], p >= .5):.1%}" + ("   information only: memory score is part of how impairment is judged" if k in info else ""))
    for k, s in (("hippo size alone", -demo.hippo), ("ventricles alone", demo.vent), ("tissue alone", -demo.tissue), ("v1 (live)", demo.v1)): print(f"  {k:16s} {auc(y[di], s[di]):.3f}")
    pick = max(C, key=score.get); print("chosen:", pick)
    def rep(p): h = p >= .5; t = y[ti]; return dict(auc=auc(t, p), bal=bal(t, h), acc=float((h == t).mean()), found_impaired=float(h[t == 1].mean()), found_healthy=float((~h[t == 0]).mean()))
    P = {k: fit(c, di).predict_proba(demo[c].values[ti])[:, 1] for k, c in {pick: C[pick], **info}.items()}; P["v1"] = demo.v1.values[ti]
    res = {k: rep(p) for k, p in P.items()}; rng = np.random.default_rng(0); st = sub[ti]; us = np.array(sorted(set(st))); loc = {u: np.where(st == u)[0] for u in us}; A, W = [], []
    for _ in range(2000):
        ix = np.concatenate([loc[u] for u in rng.choice(us, len(us))]); t = y[ti][ix]
        if len(set(t)) < 2: continue
        n = auc(t, P[pick][ix]); A.append(n); W.append(n > auc(t, P["v1"][ix]))
    r = res[pick]; ok = bool(r["auc"] >= .75 and r["bal"] >= .70 and np.mean(W) >= .90)
    print("\n45 TEST PEOPLE (second look, not proof)")
    for k, v in res.items(): print(f"  {k:16s} " + "  ".join(f"{a} {b:.3f}" for a, b in v.items()))
    pa = cv(C[pick], al); ci = [float(np.percentile(A, q)) for q in (2.5, 97.5)]
    print(f"  {pick} AUC 95% range {ci[0]:.2f} to {ci[1]:.2f} | beats v1 in {np.mean(W):.0%} of resamples")
    print(f"ALL 150 PEOPLE, cross-validated: {pick} AUC {auc(y, pa):.3f}, balanced accuracy {bal(y, pa >= .5):.1%} | v1 AUC {auc(y, demo.v1):.3f}, balanced accuracy {bal(y, demo.v1 >= .5):.1%}")
    m = fit(C[pick], al); json.dump({"pick": pick, "features": C[pick], "cv": score, "test45": res, "ci": ci, "beats_v1": float(np.mean(W)), "promising": ok,
        "all150_auc": auc(y, pa), "all150_bal": bal(y, pa >= .5), "all150_v1_auc": auc(y, demo.v1), "mean": m[0].mean_.tolist(), "sd": m[0].scale_.tolist(),
        "coef": m[1].coef_[0].tolist(), "intercept": float(m[1].intercept_[0]), "v1_direction": v1s}, open(f"{v4.WORK}/v5_results.json", "w"), indent=1)
    print("PROMISING (needs confirming on new people):", ok); print("V5 FINISHED")

if __name__ == "__main__": main()
