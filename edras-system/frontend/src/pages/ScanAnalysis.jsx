import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Upload, X, AlertTriangle, Info, Printer, TrendingUp, TrendingDown, Minus, RotateCcw, Loader2, ImagePlus, Cpu, ScanLine, Wand2, UserRound, Brain, CheckCircle2, History, ClipboardList, Stethoscope, Layers, Crop } from 'lucide-react';
import { http, isNetworkError, serverMessage, markOffline } from '../lib/backend';
import { demoAnalyze, probabilities } from '../lib/mriDemo';
import { PageHeader, ProbBars, Notice, Ring } from '../components/ui';
import { STAGES, stageMeta } from '../lib/stages';

const NeuroBrain = lazy(() => import('../components/NeuroBrain'));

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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="no-print">
        <PageHeader badge="AI MRI analysis" badgeIcon={Cpu} title="Analyse a brain MRI" subtitle="Add axial T1 slices from one scan. The model scores each slice and averages them into one estimate." />
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] gap-6 items-start">
        {/* ---------- input ---------- */}
        <div className="space-y-5 no-print min-w-0">
          <section className="glass p-4 sm:p-5" aria-labelledby="slices-h">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-3"><span className="icon-tile !w-9 !h-9 !rounded-xl"><ScanLine className="w-4 h-4" /></span><h2 id="slices-h" className="font-semibold text-ink">MRI slices</h2></div>
              {files.length > 0 && <button onClick={reset} className="text-sm text-muted hover:text-ink inline-flex items-center gap-1.5 min-h-9 cursor-pointer"><RotateCcw className="w-3.5 h-3.5" />Clear</button>}
            </div>

            <div
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => { e.preventDefault(); setDragging(false); setSlices(e.dataTransfer.files); }}
              className={`holo holo-grid transition-shadow ${dragging ? 'ring-2 ring-cyan-400 ring-offset-2 ring-offset-transparent' : ''}`}
            >
              {files.length ? (
                <div className="relative aspect-[2/1] grid place-items-center">
                  <img src={files[active]?.url} alt={`MRI slice ${active + 1} of ${files.length}`} className="w-full h-full object-contain p-3" />
                  {analyzing && <div className="sweep" aria-hidden="true" />}
                  <span className="absolute left-3 top-2.5 chip chip-dark !py-0.5 tnum">Slice {active + 1} / {files.length}</span>
                  {sampleOf && <span className="absolute right-3 top-2.5 chip chip-dark !py-0.5">Sample · {stageMeta(sampleOf).short}</span>}
                </div>
              ) : (
                <button onClick={() => inputRef.current?.click()} className="w-full min-h-[14rem] sm:min-h-0 sm:aspect-[2/1] flex flex-col items-center justify-center gap-3 text-center px-6 cursor-pointer group">
                  <span className="icon-tile !w-14 !h-14 !rounded-2xl group-hover:scale-105 transition-transform"><Upload className="w-6 h-6" aria-hidden="true" /></span>
                  <span className="font-semibold text-white text-lg">Drop MRI slices here</span>
                  <span className="text-sm text-white/65 max-w-xs">or click to choose files. JPG or PNG, up to {MAX_SLICES} slices of the same scan. Three to five work best.</span>
                </button>
              )}
              <input ref={inputRef} type="file" accept="image/png,image/jpeg" multiple className="sr-only" tabIndex={-1} aria-label="Choose MRI slice images" onChange={(e) => { setSlices(e.target.files); e.target.value = ''; }} />
            </div>

            {files.length > 0 && (
              <ul className="mt-3 flex gap-2 overflow-x-auto pb-1" aria-label="Slices">
                {files.map((f, i) => (
                  <li key={f.url} className="relative shrink-0 pt-1.5 pr-1.5">
                    <button onClick={() => setActive(i)} aria-label={`Show slice ${i + 1}`} aria-pressed={i === active}
                      className={`block w-24 rounded-xl overflow-hidden border-2 cursor-pointer transition-colors ${i === active ? 'border-blue-500 shadow-[0_8px_18px_-10px_rgba(37,99,235,.9)]' : 'border-transparent hover:border-blue-400/50'}`}>
                      <img src={f.url} alt="" className="w-full aspect-[2/1] object-cover bg-black" />
                    </button>
                    <button onClick={() => removeSlice(i)} aria-label={`Remove slice ${i + 1}`} className="absolute top-0 right-0 w-6 h-6 rounded-full bg-[var(--glass-strong)] border border-[var(--line)] grid place-items-center text-muted hover:text-red-600 cursor-pointer shadow"><X className="w-3.5 h-3.5" /></button>
                  </li>
                ))}
                {files.length < MAX_SLICES && (
                  <li className="shrink-0 pt-1.5">
                    <button onClick={() => inputRef.current?.click()} className="w-24 aspect-[2/1] rounded-xl border-2 border-dashed border-blue-400/40 grid place-items-center text-primary hover:bg-blue-500/8 cursor-pointer" aria-label="Add more slices"><ImagePlus className="w-4 h-4" /></button>
                  </li>
                )}
              </ul>
            )}

            <div className="mt-5">
              <p className="text-sm text-muted flex items-center gap-1.5"><Wand2 className="w-4 h-4 text-violet-500" />No scan at hand? Load 3 real held-out slices:</p>
              <div className="mt-2.5 grid grid-cols-2 sm:grid-cols-4 gap-2">
                {STAGES.map((s) => (
                  <button key={s} onClick={() => loadSample(s)} disabled={!!loadingSample} aria-pressed={sampleOf === s}
                    className={`btn btn-sm !justify-start ${sampleOf === s ? 'btn-primary' : 'btn-quiet'}`}>
                    {loadingSample === s ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <span className="w-2 h-2 rounded-full" style={{ background: stageMeta(s).hex }} />}{stageMeta(s).short}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className="glass p-4 sm:p-5" aria-labelledby="patient-h">
            <div className="flex items-center gap-3"><span className="icon-tile violet !w-9 !h-9 !rounded-xl"><UserRound className="w-4 h-4" /></span>
              <div><h2 id="patient-h" className="font-semibold text-ink">Patient details</h2><p className="text-xs text-muted">Optional. Age and MMSE help the model; a name links earlier scans.</p></div></div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label htmlFor="pname" className="label">Name or ID</label>
                <input id="pname" value={patientName} onChange={(e) => setPatientName(e.target.value)} className="field" autoComplete="off" placeholder="e.g. Margaret Hale" />
              </div>
              <div>
                <label htmlFor="page" className="label">Age</label>
                <input id="page" type="number" inputMode="numeric" min="18" max="110" value={patientAge} onChange={(e) => setPatientAge(e.target.value)} className="field tnum" placeholder="72" />
              </div>
              <div>
                <label htmlFor="psex" className="label">Sex</label>
                <select id="psex" value={gender} onChange={(e) => setGender(e.target.value)} className="field">
                  <option value="Female">Female</option><option value="Male">Male</option><option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label htmlFor="pmmse" className="label">MMSE <span className="font-normal text-muted">0–30</span></label>
                <input id="pmmse" type="number" inputMode="numeric" min="0" max="30" value={mmseScore} onChange={(e) => setMmseScore(e.target.value)} className="field tnum" placeholder="If known" />
              </div>
              <div>
                <label htmlFor="pmoca" className="label">MoCA <span className="font-normal text-muted">0–30</span></label>
                <input id="pmoca" type="number" inputMode="numeric" min="0" max="30" value={mocaScore} onChange={(e) => setMocaScore(e.target.value)} className="field tnum" placeholder="If known" />
              </div>
            </div>
          </section>

          {errorMsg && <Notice tone="error" icon={AlertTriangle}>{errorMsg}</Notice>}
          <button onClick={run} disabled={analyzing || !files.length} className="btn btn-primary w-full !min-h-14 text-base">
            {analyzing ? <><Loader2 className="w-5 h-5 animate-spin" />Reading {files.length} slice{files.length > 1 ? 's' : ''}…</> : files.length ? <><Brain className="w-5 h-5" />{`Analyse ${files.length} slice${files.length > 1 ? 's' : ''}`}</> : 'Add slices to analyse'}
          </button>
        </div>

        {/* ---------- report ---------- */}
        <div ref={reportRef} tabIndex={-1} className="outline-none lg:sticky lg:top-24 scroll-mt-24 min-w-0" aria-live="polite">
          {result ? (
            <article className="glass overflow-hidden rise" aria-label="Scan report">
              <div className="print-only p-6 pb-0">
                <p className="text-lg font-bold">EDRAS scan report</p>
                <p className="text-sm">{result.patient_name}{result.patient_age ? `, ${result.patient_age} yrs` : ''}{result.gender ? `, ${result.gender}` : ''} · {when.toLocaleString()} · {info?.slices || 1} slice(s)</p>
              </div>

              <div className="holo holo-grid !rounded-none relative no-print-bg">
                <div className="grid sm:grid-cols-[1fr_auto] items-center gap-4 p-6 sm:p-7 relative z-10">
                  <div>
                    <p className="text-sm text-white/65">Estimated stage</p>
                    <p className="mt-1 text-[2.4rem] sm:text-[2.8rem] font-display font-bold leading-none text-white">{stageMeta(result.predicted_stage).long}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <span className="chip chip-dark">{stageMeta(result.predicted_stage).cdr}</span>
                      <span className="chip chip-dark">{info?.slices || 1} slice{(info?.slices || 1) > 1 ? 's' : ''}{info && info.inputs !== 'image' ? ` + ${info.inputs.replace('image+', '').replace(/\+/g, ', ')}` : ''}</span>
                      {source === 'model' ? <span className="chip chip-dark"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />Trained model</span> : <span className="chip chip-dark"><span className="w-1.5 h-1.5 rounded-full bg-amber-400" />Demo estimate</span>}
                    </div>
                  </div>
                  <Ring value={conf} size={118} stroke={10} dark sub="confidence" />
                </div>
                <div className="h-44 sm:h-52 relative -mt-4 no-print">
                  <Suspense fallback={null}><NeuroBrain risk={result.dementia_risk_score} className="absolute inset-0" zoom={1.2} label={`3D brain shaded for ${stageMeta(result.predicted_stage).short} risk. An illustration, not this scan.`} /></Suspense>
                  <p className="absolute right-4 bottom-3 text-[0.7rem] text-white/75">Illustration shaded by risk, not built from this scan</p>
                </div>
              </div>

              <div className="p-5 sm:p-7">
                <div className="space-y-2.5">
                  {source === 'demo' && <Notice tone="warn" icon={Info}>Demo estimate. The server is unreachable, so this is a rough guess from image brightness, not the trained model.</Notice>}
                  {inputWarning && <Notice tone="warn" icon={AlertTriangle}>{inputWarning}</Notice>}
                  {source === 'model' && conf < 55 && !inputWarning && <Notice tone="info" icon={Info}>The model is unsure between stages. Treat this as a prompt for clinical review, not an answer.</Notice>}
                  {sampleOf && source === 'model' && (
                    <Notice tone={sampleOf === result.predicted_stage ? 'ok' : 'info'} icon={sampleOf === result.predicted_stage ? CheckCircle2 : Info}>
                      These are held-out slices from a patient a doctor rated <strong>{stageMeta(sampleOf).short}</strong>. The model {sampleOf === result.predicted_stage ? 'agrees.' : 'disagrees, which happens: see its accuracy by stage on the home page.'}
                    </Notice>
                  )}
                </div>

                <h3 className="mt-6 font-semibold text-ink mb-4">Probability of each stage</h3>
                <ProbBars probs={probs} predicted={result.predicted_stage} />

                <div className="mt-7 grid sm:grid-cols-2 gap-3">
                  <div className="rounded-2xl p-4 bg-blue-500/6 border border-blue-500/15">
                    <h3 className="text-sm font-semibold text-ink flex items-center gap-2"><History className="w-4 h-4 text-primary" />Since the last scan</h3>
                    {delta === null ? (
                      <p className="mt-1.5 text-sm text-muted">{patientName.trim() ? `First scan on record for ${result.patient_name}.` : 'Add a patient name to compare with earlier scans.'}</p>
                    ) : (
                      <p className={`mt-1.5 text-sm font-semibold flex items-center gap-1.5 ${delta > 3 ? 'text-red-600 dark:text-red-300' : delta < -3 ? 'text-emerald-600 dark:text-emerald-300' : 'text-ink'}`}>
                        {delta > 3 ? <TrendingUp className="w-4 h-4" /> : delta < -3 ? <TrendingDown className="w-4 h-4" /> : <Minus className="w-4 h-4" />}
                        {delta > 0 ? '+' : ''}{delta.toFixed(1)} risk points since {new Date(previous.scan_date).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                  <div className="rounded-2xl p-4 bg-violet-500/6 border border-violet-500/15">
                    <h3 className="text-sm font-semibold text-ink flex items-center gap-2"><ClipboardList className="w-4 h-4 text-violet-500" />Scan and memory tests</h3>
                    <p className="mt-1.5 text-sm text-muted">
                      {!hasCognitive ? 'Enter an MMSE or MoCA score to compare the scan with memory testing.'
                        : imagingFlag === cognitiveFlag
                          ? (imagingFlag ? 'They agree: both point to impairment.' : 'They agree: both are within normal limits.')
                          : imagingFlag
                            ? 'They disagree: the scan shows change but test scores are normal. Consider early-stage change and repeat testing.'
                            : 'They disagree: test scores are low but the scan looks typical. Rule out depression, B12, thyroid and medication effects.'}
                    </p>
                  </div>
                </div>

                <div className="mt-4 rounded-2xl p-4 bg-emerald-500/6 border border-emerald-500/20">
                  <h3 className="text-sm font-semibold text-ink flex items-center gap-2"><Stethoscope className="w-4 h-4 text-emerald-600 dark:text-emerald-300" />Suggested next step</h3>
                  <p className="mt-1.5 text-ink-2 leading-relaxed">{result.recommendations}</p>
                </div>

                <p className="mt-6 text-xs text-muted leading-relaxed">
                  EDRAS is a student research project. This is an AI estimate from {info?.slices > 1 ? 'a few images' : 'one image'}, not a medical diagnosis. Talk to a doctor about any concern.
                </p>

                <div className="mt-5 flex flex-wrap gap-2 no-print">
                  <button onClick={() => window.print()} className="btn btn-primary"><Printer className="w-4 h-4" />Print or save as PDF</button>
                  <button onClick={reset} className="btn btn-quiet"><RotateCcw className="w-4 h-4" />New scan</button>
                </div>
              </div>
            </article>
          ) : (
            <div className="glass overflow-hidden">
              <div className="holo holo-grid !rounded-none h-64 sm:h-72 relative">
                <Suspense fallback={null}><NeuroBrain risk={15} controls className="absolute inset-0" /></Suspense>
                {analyzing && (
                  <div className="absolute inset-0 grid place-items-center bg-black/30 backdrop-blur-[2px]" role="status">
                    <div className="text-center text-white"><Loader2 className="w-8 h-8 mx-auto animate-spin text-cyan-300" /><p className="mt-3 font-semibold">Reading the slices</p><p className="text-sm text-white/65">If the server was idle it needs about a minute to wake.</p></div>
                  </div>
                )}
              </div>
              <div className="p-6 sm:p-7">
                <h2 className="text-xl font-bold text-ink">Your report will appear here</h2>
                <p className="mt-1.5 text-muted">The most likely stage, the probability of each stage, and warnings when the input looks unusual.</p>
                <ul className="mt-5 space-y-3">
                  {[[CheckCircle2, 'Use axial (top-down) T1-weighted slices through the middle of the brain.'], [Layers, 'Add three to five slices from the same scan, not one each from different scans.'], [Crop, 'Crop away labels, rulers and side-by-side panels.']].map(([Icon, t]) => (
                    <li key={t} className="flex gap-3 text-[0.95rem] text-ink-2"><Icon className="w-5 h-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />{t}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
