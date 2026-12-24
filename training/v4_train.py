"""EDRAS v4: healthy (CDR 0) vs any impairment (CDR > 0) in people aged 60+, trained on OASIS-2.

Runs without a GPU. Scans stay on the machine running this; only scores are printed.
Rules fixed before any result was seen:
  * 45 of 150 people are locked away (all visits together) and scored once, at the end.
  * The v4 candidate is chosen by cross-validation on the other 105 people.
  * v4 ships only if locked-test AUC >= 0.75, balanced accuracy >= 0.70, and it beats v1's
    AUC on the same visits in at least 90% of patient-level bootstrap samples.
"""
import os, sys, glob, json, time, warnings, subprocess
os.environ.setdefault("ITK_GLOBAL_DEFAULT_NUMBER_OF_THREADS", "1")
warnings.filterwarnings("ignore")
import numpy as np, pandas as pd, nibabel as nib
from multiprocessing import get_context

ROOT = os.environ.get("OAS2_DIR", "/content/oas2")
WORK = os.environ.get("V4_WORK", "/content/v4work")
V1 = os.environ.get("V1_ONNX", "/content/v1.onnx")
TEST_MODE = os.environ.get("EDRAS_TEST") == "1"
N_TEST, SEED, FOLDS = (6, 42, 3) if TEST_MODE else (45, 42, 5)
MEAN, STD = np.array([.485, .456, .406], "f4"), np.array([.229, .224, .225], "f4")
os.makedirs(WORK, exist_ok=True)

def raw_volume(hdr):
    """(A, S, L) array, whatever order the file stores."""
    im = nib.load(hdr)
    im = nib.Nifti1Image(np.asarray(im.dataobj, "f4").reshape(im.shape[:3]), im.affine)
    im = im.as_reoriented(nib.orientations.ornt_transform(nib.io_orientation(im.affine), nib.orientations.axcodes2ornt("ASL")))
    return im

def test_people(demo):
    rng = np.random.default_rng(SEED); pl = demo.groupby("sub").y.max(); test = set()
    for lab in (0, 1):
        pts = np.array(sorted(pl[pl == lab].index)); test |= set(rng.permutation(pts)[:round(N_TEST * (pl == lab).mean())])
    return test

def prep(job):
    """One visit -> raw axial slices (as v1 saw them) + brain volume aligned to MNI."""
    sess, hdr, mask_path = job
    out = f"{WORK}/{sess}.npz"
    if os.path.exists(out): return sess, None
    try:
        import ants, cv2
        im = raw_volume(hdr); a = im.get_fdata(dtype="f4")
        ks = np.arange(92, 169, 4)
        sl = []
        for k in ks:                                  # width = back->front, height = left/right
            s = a[:, k, :].T; s = (s - s.min()) / max(np.ptp(s), 1e-6) * 255
            sl.append(cv2.resize(cv2.resize(s, (496, 248)), (224, 224), interpolation=cv2.INTER_AREA).astype("u1"))
        t1 = ants.image_read(f"{WORK}/{sess}_t1.nii.gz"); m = ants.image_read(mask_path)
        # brightness correction and alignment are estimated on a cropped 3 mm copy (about 5x faster), then applied to the full scan
        ix = np.where(m.numpy() > 0); lo = [int(max(0, i.min() - 6)) for i in ix]; hi = [int(min(n, i.max() + 7)) for i, n in zip(ix, m.shape)]
        t1, m = ants.crop_indices(t1, lo, hi), ants.crop_indices(m, lo, hi); mm3 = (3, 3, 3)
        bias = ants.n4_bias_field_correction(ants.resample_image(t1, mm3, False, 0), mask=ants.resample_image(m, mm3, False, 1), shrink_factor=2,
                                             convergence={"iters": [30, 30], "tol": 1e-6}, return_bias_field=True)
        bf = ants.resample_image_to_target(bias, t1, "linear").numpy()
        brain = t1.new_image_like((t1.numpy() / np.where(bf > 1e-3, bf, 1) * (m.numpy() > 0)).astype("f4"))
        mni1 = ants.image_read(f"{WORK}/mni15.nii.gz")
        reg = ants.registration(ants.resample_image(ants.image_read(f"{WORK}/mni2.nii.gz"), mm3, False, 0), ants.resample_image(brain, mm3, False, 0),
                                type_of_transform="Affine", random_seed=1, aff_iterations=(500, 250, 100), aff_shrink_factors=(4, 2, 1), aff_smoothing_sigmas=(2, 1, 0))
        w = ants.apply_transforms(mni1, brain, reg["fwdtransforms"])
        mw = ants.apply_transforms(mni1, m, reg["fwdtransforms"], interpolator="nearestNeighbor").numpy() > 0
        v = w.numpy(); hi = np.percentile(v[mw], 99); v = np.clip(v / hi, 0, 1.2)
        cc = float(np.corrcoef(v[::2, ::2, ::2].ravel(), mni1.numpy()[::2, ::2, ::2].ravel())[0, 1])
        scale = float(m.sum() * np.prod(m.spacing) / 1000)
        np.savez_compressed(out, raw=np.stack(sl), ks=ks, vol=(v / 1.2 * 255).astype("u1"), mask=mw, cc=cc, brain_ml=scale)
        for f in reg["fwdtransforms"]: os.path.exists(f) and os.remove(f)
        return sess, None
    except Exception as e:
        return sess, repr(e)[:200]

def tissue(d):
    """Coarse maps of fluid / grey / white matter in standard space: shows shrinkage and enlarged ventricles."""
    from sklearn.mixture import GaussianMixture
    v, m = d["vol"].astype("f4") / 255, d["mask"]
    x = v[m][:, None]; g = GaussianMixture(3, means_init=np.quantile(x, [.08, .4, .8])[:, None], random_state=0, max_iter=60).fit(x[::17])
    o = np.argsort(g.means_.ravel()); p = g.predict_proba(x)[:, o].astype("f4")
    feats = []
    for c in range(3):
        f = np.zeros(m.shape, "f4"); f[m] = p[:, c]
        s = [n // 8 * 8 for n in f.shape]
        feats.append(f[:s[0], :s[1], :s[2]].reshape(s[0]//8, 8, s[1]//8, 8, s[2]//8, 8).mean((1, 3, 5)).ravel())
    return np.concatenate(feats), p.mean(0)

def prepare():
    """Brain extraction and alignment for every visit; finished visits are kept, so a rerun carries on."""
    import torch
    from nilearn.datasets import load_mni152_template
    from nilearn.image import resample_img
    torch.set_num_threads(os.cpu_count() or 2)
    demo = pd.read_excel(f"{ROOT}/demo.xlsx").rename(columns={"Subject ID": "sub", "MRI ID": "sess"})
    for r, n in ((2, "mni2"), (1.5, "mni15")):
        if not os.path.exists(f"{WORK}/{n}.nii.gz"): nib.save(resample_img(load_mni152_template(resolution=1), target_affine=np.diag([r, r, r]).astype(float), copy_header=True, force_resample=True), f"{WORK}/{n}.nii.gz")
    hdrs = {}
    for h in sorted(glob.glob(f"{ROOT}/**/RAW/mpr-*.hdr", recursive=True)): hdrs.setdefault(h.split("/")[-3], h)
    demo = demo[demo.sess.isin(hdrs)].reset_index(drop=True)
    demo["y"] = (demo.CDR > 0).astype(int)
    print(f"visits {len(demo)} | people {demo['sub'].nunique()} | impaired visits {demo.y.mean():.0%}", flush=True)

    # 1. brain extraction
    t0 = time.time(); todo = []
    for s in demo.sess:
        if os.path.exists(f"{WORK}/{s}.npz"): continue
        p = f"{WORK}/{s}_t1.nii.gz"
        if not os.path.exists(p): nib.save(nib.as_closest_canonical(raw_volume(hdrs[s])), p)
        if not os.path.exists(f"{WORK}/{s}_mask.nii.gz"): todo.append(s)
    if todo:
        with open(f"{WORK}/bet.txt", "w") as f: f.writelines(f"{WORK}/{s}_t1.nii.gz\t{WORK}/{s}_mask.nii.gz\n" for s in todo)
        subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "v4_bet.py"), f"{WORK}/bet.txt"],
                       env={**os.environ, "PYTHONPATH": os.environ["OLD_TORCH"]}, check=True, stderr=subprocess.DEVNULL)
    # 2. alignment
    jobs = [(s, hdrs[s], f"{WORK}/{s}_mask.nii.gz") for s in demo.sess]; t0 = time.time(); bad = {}
    with get_context("spawn").Pool(os.cpu_count() or 2) as pool:
        for i, (s, e) in enumerate(pool.imap_unordered(prep, jobs), 1):
            if e: bad[s] = e
            if i % 20 == 0 or i == len(jobs): print(f"aligned {i}/{len(jobs)} ({time.time()-t0:.0f}s) failed {len(bad)}", flush=True)
    if bad: print("first failure:", next(iter(bad.values())))
    return demo[~demo.sess.isin(bad)].reset_index(drop=True)

def main():
    import cv2, torch, torchvision, onnxruntime as ort
    demo = prepare()
    # 3. features
    net = torchvision.models.efficientnet_b0(weights=None if TEST_MODE else "IMAGENET1K_V1").eval(); net.classifier = torch.nn.Identity()
    v1 = ort.InferenceSession(V1, providers=["CPUExecutionProvider"]) if os.path.exists(V1) else None
    def batch(imgs): return np.repeat(((np.stack([cv2.resize(i, (224, 224)) for i in imgs]).astype("f4") / 255)[:, None]), 3, 1)
    norm = lambda b: ((b - MEAN[None, :, None, None]) / STD[None, :, None, None]).astype("f4")
    F = {"raw_slices": [], "aligned_slices": [], "tissue_maps": []}; glob_t, v1p, ccs = [], [], []
    t0 = time.time()
    for i, s in enumerate(demo.sess):
        d = np.load(f"{WORK}/{s}.npz"); ccs.append(float(d["cc"])); ks = d["ks"]
        vol = d["vol"]; nx, ny, nz = vol.shape                       # x right, y front, z up; 1.5 mm
        zi = lambda mm: int((mm + 72) / 1.5); yi = lambda mm: int((mm + 134) / 1.5)
        cor = [np.rot90(vol[:, yi(y), :]) for y in (-40, -32, -24, -16, -8, 0)]
        axi = [np.rot90(vol[:, :, zi(z)]) for z in (-20, -12, 0, 10, 20, 32)]
        with torch.no_grad():
            r = net(torch.from_numpy(norm(batch(d["raw"])))).numpy(); a = net(torch.from_numpy(norm(batch(cor + axi)))).numpy()
        F["raw_slices"].append(np.concatenate([z.mean(0) for z in np.array_split(r, 3)]))
        F["aligned_slices"].append(np.concatenate([a[:3].mean(0), a[3:6].mean(0), a[6:9].mean(0), a[9:].mean(0)]))
        t, g = tissue(d); F["tissue_maps"].append(t); glob_t.append(g)
        if v1:
            use = [(ks >= 100) & (ks <= 160), (255 - ks >= 100) & (255 - ks <= 160)]   # slice numbering may run either way
            p = 1 - v1.run(None, {v1.get_inputs()[0].name: norm(batch(d["raw"]))})[0][:, 0]
            v1p.append([p[u].mean() for u in use])
        if (i + 1) % 50 == 0: print(f"features {i+1}/{len(demo)} ({time.time()-t0:.0f}s)", flush=True)
    F = {k: np.stack(v).astype("f8") for k, v in F.items()}
    if TEST_MODE:                                        # the untrained test network outputs ~1e-14; bring it to a normal size
        for k in ("raw_slices", "aligned_slices"): F[k] /= F[k].std() or 1
    for k, v in F.items():
        rows = np.where(~np.isfinite(v).all(1))[0]
        if len(rows): raise SystemExit(f"blank values in {k}: {len(rows)} visits, e.g. {demo.sess[rows[0]]}, largest {np.nanmax(np.abs(v)):.3g}")
    ccs = np.array(ccs); glob_t = np.array(glob_t)
    print(f"alignment quality (correlation with standard brain): median {np.median(ccs):.2f}, lowest {ccs.min():.2f}, below 0.7: {(ccs < .7).sum()}")
    evaluate(demo, F, glob_t, np.array(v1p) if v1 else None)

def evaluate(demo, F, glob_t, v1p):
    from sklearn.pipeline import make_pipeline
    from sklearn.preprocessing import StandardScaler
    from sklearn.decomposition import PCA
    from sklearn.feature_selection import VarianceThreshold   # near-constant map cells carry nothing and break scaling
    from sklearn.linear_model import LogisticRegression
    from sklearn.model_selection import StratifiedGroupKFold
    from sklearn.metrics import roc_auc_score, balanced_accuracy_score
    y, sub = demo.y.values, demo["sub"].values
    test = test_people(demo)
    te = demo["sub"].isin(test).values; dv = ~te
    assert not set(sub[te]) & set(sub[dv])
    print(f"dev {len(set(sub[dv]))} people / {dv.sum()} visits | LOCKED {len(test)} people / {te.sum()} visits, {y[te].mean():.0%} impaired")
    def weights(g): return 1 / pd.Series(g).map(pd.Series(g).value_counts()).values      # each person counts once
    def model(C, n): return make_pipeline(VarianceThreshold(1e-8), StandardScaler(), PCA(n, random_state=0), LogisticRegression(C=C, class_weight="balanced", max_iter=3000))
    def fit(X, idx):
        n = min(40, len(idx) - 1); best = (-1, None)
        inner = list(StratifiedGroupKFold(FOLDS, shuffle=True, random_state=1).split(X[idx], y[idx], sub[idx]))
        for C in (1e-4, 1e-3, 1e-2, 1e-1):
            p = np.zeros(len(idx))
            for a, b in inner:
                m = model(C, min(n, len(a) - 1)).fit(X[idx][a], y[idx][a], logisticregression__sample_weight=weights(sub[idx][a])); p[b] = m.predict_proba(X[idx][b])[:, 1]
            s = roc_auc_score(y[idx], p)
            if s > best[0]: best = (s, C)
        return model(best[1], n).fit(X[idx], y[idx], logisticregression__sample_weight=weights(sub[idx]))
    di = np.where(dv)[0]; seeds = range(1 if TEST_MODE else 3); oof = {k: np.zeros(len(di)) for k in F}
    for sd in seeds:
        for a, b in StratifiedGroupKFold(FOLDS, shuffle=True, random_state=100 + sd).split(di, y[di], sub[di]):
            for k, X in F.items(): oof[k][b] += fit(X, di[a]).predict_proba(X[di[b]])[:, 1] / len(seeds)
    oof["aligned+tissue"] = (oof["aligned_slices"] + oof["tissue_maps"]) / 2
    oof["all_three"] = (oof["raw_slices"] + oof["aligned_slices"] + oof["tissue_maps"]) / 3
    parts = {**{k: [k] for k in F}, "aligned+tissue": ["aligned_slices", "tissue_maps"], "all_three": list(F)}
    cv = {k: roc_auc_score(y[di], p) for k, p in oof.items()}
    print("\nCROSS-VALIDATION on dev people (AUC, balanced accuracy)")
    for k in cv: print(f"  {k:16s} {cv[k]:.3f}  {balanced_accuracy_score(y[di], oof[k] >= .5):.1%}")
    print(f"  {'brain fluid only':16s} {roc_auc_score(y[di], glob_t[di, 0]):.3f}\n  {'age only':16s} {roc_auc_score(y[di], demo.Age.values[di]):.3f}")
    direction = 0
    if v1p is not None:
        dirs = [roc_auc_score(y[di], v1p[di, j]) for j in (0, 1)]; direction = int(np.argmax(dirs))
        print(f"  {'v1 (live)':16s} {dirs[direction]:.3f}  {balanced_accuracy_score(y[di], v1p[di, direction] >= .5):.1%}  (other slice order {dirs[1-direction]:.3f})")
    pick = max(cv, key=cv.get); print("chosen by cross-validation:", pick)

    P = {k: fit(F[k], di).predict_proba(F[k][te])[:, 1] for k in F}; ens = lambda k: np.mean([P[j] for j in parts[k]], 0)
    yt, st = y[te], sub[te]; old = v1p[te, direction] if v1p is not None else np.full(te.sum(), .5)
    def report(p):
        h = p >= .5; return dict(auc=roc_auc_score(yt, p), balanced_acc=balanced_accuracy_score(yt, h), acc=float((h == yt).mean()),
                                 sensitivity=float(h[yt == 1].mean()), specificity=float((~h[yt == 0]).mean()))
    res = {"v4:" + pick: report(ens(pick)), "v1": report(old)}
    if pick != "raw_slices": res["raw_slices (upload-friendly, information only)"] = report(ens("raw_slices"))
    br = np.random.default_rng(0); us = np.array(sorted(set(st))); loc = {u: np.where(st == u)[0] for u in us}; A, D = [], []
    pn = ens(pick)
    for _ in range(2000):
        ix = np.concatenate([loc[u] for u in br.choice(us, len(us))])
        if len(set(yt[ix])) < 2: continue
        n, o = roc_auc_score(yt[ix], pn[ix]), roc_auc_score(yt[ix], old[ix]); A.append(n); D.append(n - o)
    wins = float((np.array(D) > 0).mean()); r = res["v4:" + pick]
    ship = bool(r["auc"] >= .75 and r["balanced_acc"] >= .70 and wins >= .90)
    print("\nLOCKED TEST (scored once)")
    for k, v in res.items(): print(f"  {k:48s} " + "  ".join(f"{a} {b:.3f}" for a, b in v.items()))
    print(f"  v4 AUC 95% range {np.percentile(A, 2.5):.2f} to {np.percentile(A, 97.5):.2f} | beats v1 in {wins:.0%} of resamples")
    print("DECISION, ship v4:", ship)
    json.dump({"cv_auc": cv, "pick": pick, "locked_test": res, "auc_ci": [float(np.percentile(A, q)) for q in (2.5, 97.5)], "beats_v1": wins,
               "ship": ship, "test_people": len(test), "test_visits": int(te.sum())}, open(f"{WORK}/v4_results.json", "w"), indent=2)
    print("V4 FINISHED")

if __name__ == "__main__": main()
