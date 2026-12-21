import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Upload, X, AlertTriangle, Info, Printer, TrendingUp, TrendingDown, Minus, RotateCcw, Loader2, ImagePlus } from 'lucide-react';
import { http, isNetworkError, serverMessage, markOffline } from '../lib/backend';
import { demoAnalyze, probabilities } from '../lib/mriDemo';
import { PageHeader, ProbBars, Notice } from '../components/ui';
import { STAGES, stageMeta } from '../lib/stages';

const Brain3DVisualizer = lazy(() => import('../components/Brain3DVisualizer'));

const SAMPLE_SETS = {
  'Non Demented': ['non_demented-0244-113', 'non_demented-0284-139', 'non_demented-0326-123'],
  'Very Mild Dementia': ['very_mild_dementia-0046-115', 'very_mild_dementia-0142-131', 'very_mild_dementia-0362-153'],
  'Mild Dementia': ['mild_dementia-0184-110', 'mild_dementia-0184-137', 'mild_dementia-0291-102'],
  'Moderate Dementia': ['moderate_dementia-0351-138', 'moderate_dementia-0351-150', 'moderate_dementia-0351-157'],
};
const MAX_SLICES = 8;

export default function ScanAnalysis({ theme }) {
  const [files, setFiles] = useState([]); // [{ file, url }]
  const [active, setActive] = useState(0);
  const [sampleOf, setSampleOf] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [loadingSample, setLoadingSample] = useState(null);

  const [patientName, setPatientName] = useState('');
  const [patientAge, setPatientAge] = useState('');
  const [gender, setGender] = useState('Female');
  const [mmseScore, setMmseScore] = useState('');
  const [mocaScore, setMocaScore] = useState('');

  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [probs, setProbs] = useState(null);
  const [source, setSource] = useState(null);
  const [info, setInfo] = useState(null);
  const [previous, setPrevious] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [inputWarning, setInputWarning] = useState(null);

  const inputRef = useRef(null);
  const reportRef = useRef(null);
  const urlsRef = useRef([]);
  useEffect(() => () => urlsRef.current.forEach((u) => URL.revokeObjectURL(u)), []);

  const setSlices = (list, sample = null) => {
    const imgs = Array.from(list).filter((f) => f && f.type?.startsWith('image/')).slice(0, MAX_SLICES);
    if (!imgs.length) { setErrorMsg('Choose JPG or PNG images of axial MRI slices.'); return; }
    urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    const next = imgs.map((file) => ({ file, url: URL.createObjectURL(file) }));
    urlsRef.current = next.map((n) => n.url);
    setFiles(next); setActive(0); setSampleOf(sample);
    setResult(null); setErrorMsg(''); setInputWarning(null);
  };

  const removeSlice = (i) => {
    const gone = files[i];
    URL.revokeObjectURL(gone.url);
    const next = files.filter((_, j) => j !== i);
    urlsRef.current = next.map((n) => n.url);
    setFiles(next); setActive(0); setResult(null);
    if (!next.length) setSampleOf(null);
  };

  const loadSample = async (stage) => {
    setLoadingSample(stage);
    try {
      const list = await Promise.all(SAMPLE_SETS[stage].map(async (n) => {
        const b = await fetch(`/samples/${n}.jpg`).then((r) => r.blob());
        return new File([b], `${n}.jpg`, { type: 'image/jpeg' });
      }));
      setSlices(list, stage);
    } catch { setErrorMsg('The sample scans could not be loaded. Check your connection.'); }
    finally { setLoadingSample(null); }
  };

  const run = async () => {
    if (!files.length) { setErrorMsg('Add at least one MRI slice first.'); return; }
    if (mmseScore !== '' && (Number(mmseScore) < 0 || Number(mmseScore) > 30)) { setErrorMsg('MMSE must be between 0 and 30.'); return; }
    setAnalyzing(true); setErrorMsg(''); setResult(null);
    const started = Date.now();
    const finish = async (data, src) => {
      const wait = 900 - (Date.now() - started);
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      setResult(data.scan);
      setProbs(data.class_probabilities || probabilities(data.scan.dementia_risk_score));
      setSource(src);
      setInputWarning(data.input_warning || null);
      setInfo({ slices: data.slices_used || 1, inputs: data.inputs_used || 'image' });
      setAnalyzing(false);
      requestAnimationFrame(() => { if (window.innerWidth < 1024) reportRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); reportRef.current?.focus({ preventScroll: true }); });
    };

    let prev = null;
    if (patientName.trim()) {
      try {
        const { data } = await http.get('/api/assessments/scans', { timeout: 6000 });
        prev = (data || []).filter((x) => x.patient_name === patientName).sort((a, b) => (b.scan_date || '').localeCompare(a.scan_date || ''))[0] || null;
      } catch { /* offline: no history */ }
    }
    setPrevious(prev);

    try {
      const fd = new FormData();
      files.forEach(({ file }) => fd.append('files', file));
      if (mmseScore !== '') fd.append('mmse', mmseScore);
      fd.append('patient_name', patientName.trim() || 'Anonymous Patient');
      if (patientAge !== '') fd.append('patient_age', patientAge);
      fd.append('gender', gender);
      const { data } = await http.post('/api/assessments/analyze-mri', fd, { timeout: 90000 });
      if (data?.scan) await finish(data, 'model'); else throw new Error('empty');
    } catch (err) {
      if (err?.response) { setErrorMsg(serverMessage(err, 'The server could not analyse these images. Check that they are MRI slices and try again.')); setAnalyzing(false); return; }
      if (isNetworkError(err)) markOffline();
      await finish(await demoAnalyze({ file: files[0].file, patientName: patientName || 'Anonymous Patient', patientAge: patientAge || 70, gender }), 'demo');
    }
  };

  const reset = () => { setFiles([]); setSampleOf(null); setResult(null); setErrorMsg(''); setInputWarning(null); urlsRef.current.forEach((u) => URL.revokeObjectURL(u)); urlsRef.current = []; };

  const hasCognitive = mmseScore !== '' || mocaScore !== '';
  const cognitiveFlag = (mmseScore !== '' && Number(mmseScore) < 24) || (mocaScore !== '' && Number(mocaScore) < 26);
  const imagingFlag = result ? stageMeta(result.predicted_stage).i >= 1 : false;
  const delta = result && previous ? result.dementia_risk_score - previous.dementia_risk_score : null;
  const conf = result ? Number(result.confidence_interval) : 0;
  const when = result ? new Date(result.scan_date || Date.now()) : null;

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-8 max-w-[78rem]">
      <div className="no-print">
        <PageHeader title="Scan analysis" subtitle="Add axial T1 slices from one MRI scan. The model scores each slice and averages them into one estimate." />
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] gap-6 items-start">
        {/* ---------- input ---------- */}
        <div className="space-y-5 no-print min-w-0">
          <section className="sheet p-4 sm:p-5" aria-labelledby="slices-h">
            <div className="flex items-baseline justify-between gap-3 mb-3">
              <h2 id="slices-h" className="font-semibold text-ink">MRI slices</h2>
              {files.length > 0 && <button onClick={reset} className="text-sm text-muted hover:text-ink inline-flex items-center gap-1.5 min-h-9 cursor-pointer"><RotateCcw className="w-3.5 h-3.5" />Clear</button>}
            </div>

            <div
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => { e.preventDefault(); setDragging(false); setSlices(e.dataTransfer.files); }}
              className={`relative lightbox overflow-hidden transition-[outline-color] outline-2 outline-offset-2 ${dragging ? 'outline outline-[var(--violet)]' : 'outline-transparent'}`}
            >
              {files.length ? (
                <div className="relative aspect-[2/1] grid place-items-center">
                  <img src={files[active]?.url} alt={`MRI slice ${active + 1} of ${files.length}`} className="w-full h-full object-contain" />
                  {analyzing && <div className="sweep" aria-hidden="true" />}
                  <span className="absolute left-3 top-2 text-xs text-white/60 tnum">Slice {active + 1} of {files.length}</span>
                </div>
              ) : (
                <button onClick={() => inputRef.current?.click()} className="w-full min-h-[13rem] sm:min-h-0 sm:aspect-[2/1] flex flex-col items-center justify-center gap-3 text-center px-6 cursor-pointer group">
                  <span className="w-12 h-12 rounded-full border border-white/25 grid place-items-center group-hover:border-white/60 transition-colors"><Upload className="w-5 h-5" aria-hidden="true" /></span>
                  <span className="font-semibold text-white">Drop slices here or choose files</span>
                  <span className="text-sm text-white/60 max-w-xs">JPG or PNG, up to {MAX_SLICES} slices of the same scan. Three to five work best.</span>
                </button>
              )}
              <input ref={inputRef} type="file" accept="image/png,image/jpeg" multiple className="sr-only" tabIndex={-1} aria-label="Choose MRI slice images" onChange={(e) => { setSlices(e.target.files); e.target.value = ''; }} />
            </div>

            {files.length > 0 && (
              <ul className="mt-3 flex gap-2 overflow-x-auto pb-1" aria-label="Slices">
                {files.map((f, i) => (
                  <li key={f.url} className="relative shrink-0">
                    <button onClick={() => setActive(i)} aria-label={`Show slice ${i + 1}`} aria-pressed={i === active}
                      className={`block w-24 rounded-md overflow-hidden border-2 cursor-pointer ${i === active ? 'border-violet' : 'border-transparent hover:border-line-strong'}`}>
                      <img src={f.url} alt="" className="w-full aspect-[2/1] object-cover bg-black" />
                    </button>
                    <button onClick={() => removeSlice(i)} aria-label={`Remove slice ${i + 1}`} className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-surface border border-line grid place-items-center text-muted hover:text-ink cursor-pointer"><X className="w-3.5 h-3.5" /></button>
                  </li>
                ))}
                {files.length < MAX_SLICES && (
                  <li className="shrink-0">
                    <button onClick={() => inputRef.current?.click()} className="w-24 aspect-[2/1] rounded-md border border-dashed border-line-strong grid place-items-center text-muted hover:text-ink hover:border-ink-soft cursor-pointer" aria-label="Add more slices"><ImagePlus className="w-4 h-4" /></button>
                  </li>
                )}
              </ul>
            )}

            <div className="mt-4">
              <p className="text-sm text-ink-soft">No scan at hand? Load three held-out slices for a stage:</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {STAGES.map((s) => (
                  <button key={s} onClick={() => loadSample(s)} disabled={!!loadingSample} aria-pressed={sampleOf === s}
                    className={`btn btn-sm ${sampleOf === s ? 'btn-primary' : 'btn-quiet'}`}>
                    {loadingSample === s && <Loader2 className="w-3.5 h-3.5 animate-spin" />}{stageMeta(s).short}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className="sheet p-4 sm:p-5" aria-labelledby="patient-h">
            <h2 id="patient-h" className="font-semibold text-ink">Patient details <span className="font-normal text-muted text-sm">optional</span></h2>
            <p className="text-sm text-muted mt-1">Age and MMSE help the model when given. A name links this scan to earlier ones.</p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label htmlFor="pname" className="label">Name or ID</label>
                <input id="pname" value={patientName} onChange={(e) => setPatientName(e.target.value)} className="field" autoComplete="off" />
              </div>
              <div>
                <label htmlFor="page" className="label">Age</label>
                <input id="page" type="number" inputMode="numeric" min="18" max="110" value={patientAge} onChange={(e) => setPatientAge(e.target.value)} className="field tnum" />
              </div>
              <div>
                <label htmlFor="psex" className="label">Sex</label>
                <select id="psex" value={gender} onChange={(e) => setGender(e.target.value)} className="field">
                  <option value="Female">Female</option><option value="Male">Male</option><option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label htmlFor="pmmse" className="label">MMSE <span className="font-normal text-muted">0–30</span></label>
                <input id="pmmse" type="number" inputMode="numeric" min="0" max="30" value={mmseScore} onChange={(e) => setMmseScore(e.target.value)} className="field tnum" />
              </div>
              <div>
                <label htmlFor="pmoca" className="label">MoCA <span className="font-normal text-muted">0–30</span></label>
                <input id="pmoca" type="number" inputMode="numeric" min="0" max="30" value={mocaScore} onChange={(e) => setMocaScore(e.target.value)} className="field tnum" />
              </div>
            </div>
          </section>

          {errorMsg && <Notice tone="error" icon={AlertTriangle}>{errorMsg}</Notice>}
          <button onClick={run} disabled={analyzing || !files.length} className="btn btn-primary w-full text-base">
            {analyzing ? <><Loader2 className="w-4 h-4 animate-spin" />Reading {files.length} slice{files.length > 1 ? 's' : ''}…</> : files.length ? `Analyse ${files.length} slice${files.length > 1 ? 's' : ''}` : 'Add slices to analyse'}
          </button>
        </div>

        {/* ---------- report ---------- */}
        <div ref={reportRef} tabIndex={-1} className="outline-none lg:sticky lg:top-20 scroll-mt-20" aria-live="polite">
          {result ? (
            <article className="sheet p-5 sm:p-7 rise" aria-label="Scan report">
              <div className="print-only mb-4">
                <p className="text-lg font-bold">EDRAS scan report</p>
                <p className="text-sm">{result.patient_name}{result.patient_age ? `, ${result.patient_age} yrs` : ''}{result.gender ? `, ${result.gender}` : ''} · {when.toLocaleString()} · {info?.slices || 1} slice(s)</p>
              </div>

              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-sm text-muted">Estimated stage</p>
                  <p className="display text-[2.6rem] leading-none mt-1 text-ink">{stageMeta(result.predicted_stage).short}</p>
                  <p className="mt-2 text-sm text-ink-soft">{stageMeta(result.predicted_stage).cdr} on the clinical dementia rating scale</p>
                </div>
                <div className="sm:text-right">
                  <p className="text-sm text-muted">Model confidence</p>
                  <p className="display text-[2.6rem] leading-none mt-1 tnum text-ink">{Math.round(conf)}%</p>
                  <p className="mt-2 text-sm text-ink-soft">{info?.slices || 1} slice{(info?.slices || 1) > 1 ? 's' : ''}{info && info.inputs !== 'image' ? ` + ${info.inputs.replace('image+', '').replace(/\+/g, ', ')}` : ''}</p>
                </div>
              </div>

              <div className="mt-5 space-y-2.5">
                {source === 'demo' && <Notice tone="warn" icon={Info}>Demo estimate. The server is unreachable, so this is a rough guess from image brightness, not the trained model.</Notice>}
                {inputWarning && <Notice tone="warn" icon={AlertTriangle}>{inputWarning}</Notice>}
                {source === 'model' && conf < 55 && !inputWarning && <Notice tone="info" icon={Info}>The model is unsure between stages. Treat this as a prompt for clinical review, not an answer.</Notice>}
                {sampleOf && source === 'model' && (
                  <Notice tone={sampleOf === result.predicted_stage ? 'ok' : 'info'} icon={Info}>
                    These are held-out slices from a patient clinically rated <strong>{stageMeta(sampleOf).short}</strong>. The model {sampleOf === result.predicted_stage ? 'agrees.' : 'disagrees, which happens: see its accuracy by stage on the home page.'}
                  </Notice>
                )}
              </div>

              <div className="mt-6">
                <h3 className="font-semibold text-ink mb-3">Probability of each stage</h3>
                <ProbBars probs={probs} predicted={result.predicted_stage} />
              </div>

              <div className="mt-7 grid sm:grid-cols-2 gap-4">
                <div className="well p-4">
                  <h3 className="text-sm font-semibold text-ink">Since the last scan</h3>
                  {delta === null ? (
                    <p className="mt-1.5 text-sm text-ink-soft">{patientName.trim() ? `First scan on record for ${result.patient_name}.` : 'Add a patient name to compare with earlier scans.'}</p>
                  ) : (
                    <p className={`mt-1.5 text-sm font-semibold flex items-center gap-1.5 ${delta > 3 ? 'text-st3' : delta < -3 ? 'text-st0' : 'text-ink'}`}>
                      {delta > 3 ? <TrendingUp className="w-4 h-4" /> : delta < -3 ? <TrendingDown className="w-4 h-4" /> : <Minus className="w-4 h-4" />}
                      {delta > 0 ? '+' : ''}{delta.toFixed(1)} risk points since {new Date(previous.scan_date).toLocaleDateString()}
                    </p>
                  )}
                </div>
                <div className="well p-4">
                  <h3 className="text-sm font-semibold text-ink">Scan and memory tests</h3>
                  <p className="mt-1.5 text-sm text-ink-soft">
                    {!hasCognitive ? 'Enter an MMSE or MoCA score to compare the scan with memory testing.'
                      : imagingFlag === cognitiveFlag
                        ? (imagingFlag ? 'They agree: both point to impairment.' : 'They agree: both are within normal limits.')
                        : imagingFlag
                          ? 'They disagree: the scan shows change but test scores are normal. Consider early-stage change and repeat testing.'
                          : 'They disagree: test scores are low but the scan looks typical. Rule out depression, B12, thyroid and medication effects.'}
                  </p>
                </div>
              </div>

              <div className="mt-7">
                <h3 className="font-semibold text-ink">Suggested next step</h3>
                <p className="mt-1.5 text-ink-soft leading-relaxed">{result.recommendations}</p>
              </div>

              <details className="mt-7 group no-print">
                <summary className="cursor-pointer text-sm font-semibold text-violet min-h-10 flex items-center">Show the 3D brain illustration</summary>
                <p className="text-sm text-muted mb-3">An illustration of the regions dementia affects, shaded by the estimated stage. It is not reconstructed from this scan.</p>
                <Suspense fallback={<div className="h-60 rounded-xl bg-line/50 animate-pulse" />}>
                  <Brain3DVisualizer riskScore={result.dementia_risk_score} stage={result.predicted_stage} height={260} theme={theme} />
                </Suspense>
              </details>

              <p className="mt-7 pt-5 border-t border-line text-sm text-muted leading-relaxed">
                EDRAS is a student research project. This is an AI estimate from {info?.slices > 1 ? 'a few images' : 'one image'}, not a medical diagnosis. Talk to a doctor about any concern.
              </p>

              <div className="mt-5 flex flex-wrap gap-2 no-print">
                <button onClick={() => window.print()} className="btn btn-quiet"><Printer className="w-4 h-4" />Print or save as PDF</button>
                <button onClick={reset} className="btn btn-ghost"><RotateCcw className="w-4 h-4" />New scan</button>
              </div>
            </article>
          ) : (
            <div className="sheet p-6 sm:p-8">
              {analyzing ? (
                <div className="py-10 text-center" role="status">
                  <Loader2 className="w-7 h-7 mx-auto animate-spin text-violet" />
                  <p className="mt-4 font-semibold text-ink">Reading the slices</p>
                  <p className="mt-1 text-sm text-muted">If the server has been idle it needs about a minute to wake up.</p>
                </div>
              ) : (
                <>
                  <h2 className="display text-[1.7rem] leading-tight text-ink">The report appears here</h2>
                  <p className="mt-2 text-ink-soft">You'll see the most likely stage, the probability of each stage, and warnings when the input looks unusual.</p>
                  <h3 className="mt-6 font-semibold text-ink">For a reliable result</h3>
                  <ul className="mt-2 space-y-2 text-ink-soft text-[0.97rem]">
                    <li className="flex gap-2.5"><span className="mt-2 w-1.5 h-1.5 rounded-full bg-violet shrink-0" />Use axial (top-down) T1-weighted slices through the middle of the brain.</li>
                    <li className="flex gap-2.5"><span className="mt-2 w-1.5 h-1.5 rounded-full bg-violet shrink-0" />Add three to five slices from the same scan, not one slice each from different scans.</li>
                    <li className="flex gap-2.5"><span className="mt-2 w-1.5 h-1.5 rounded-full bg-violet shrink-0" />Crop away figure labels, rulers and side-by-side panels.</li>
                  </ul>
                  <div className="mt-6 grid grid-cols-4 gap-1.5" aria-hidden="true">
                    {STAGES.map((s) => (
                      <div key={s}>
                        <div className={`h-1.5 rounded-full ${stageMeta(s).fill}`} />
                        <p className="mt-1.5 text-xs text-muted">{stageMeta(s).short}</p>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
