import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Loader2, Printer, Upload, X } from 'lucide-react';
import { http, isNetworkError, serverMessage, markOffline } from '../lib/backend';
import { demoAnalyze, probabilities } from '../lib/mriDemo';
import { H2, Note, Page, ProbBars, StageScale } from '../components/ui';
import { Typed } from '../components/Lively';
import { riskToAtrophy, useBrain } from '../lib/brain';
import { STAGES, stageMeta } from '../lib/stages';

const SAMPLE_SETS = {
  'Non Demented': [1, 2, 3].map((k) => `synthetic-healthy-${k}`),
  'Very Mild Dementia': [1, 2, 3].map((k) => `synthetic-very-mild-${k}`),
  'Mild Dementia': [1, 2, 3].map((k) => `synthetic-mild-${k}`),
  'Moderate Dementia': [1, 2, 3].map((k) => `synthetic-moderate-${k}`),
};
const MAX_SLICES = 8;

export default function ScanAnalysis() {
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
  const [screening, setScreening] = useState(null); // optional 60+ healthy-or-not model, when the server has it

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
      setScreening(data.screening || null);
      setInfo({ slices: data.slices_used || 1, inputs: data.inputs_used || 'image' });
      setAnalyzing(false);
      requestAnimationFrame(() => { if (window.innerWidth < 1024) reportRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); else window.scrollTo({ top: 0, behavior: 'smooth' }); reportRef.current?.focus({ preventScroll: true }); });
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
  const conf = !result ? 0 : source === 'demo' && probs ? probs[result.predicted_stage] * 100 : Number(result.confidence_interval);
  const when = result ? new Date(result.scan_date || Date.now()) : null;


  // While the model reads, the plane sweeps through the brain; the result then reshapes it.
  const [cut, setCut] = useState(0.8);
  useEffect(() => {
    if (!analyzing) return undefined;
    let down = true; setCut(-0.4);
    const t = setInterval(() => { down = !down; setCut(down ? -0.4 : 0.75); }, 900);
    return () => clearInterval(t);
  }, [analyzing]);
  useBrain({ slice: analyzing ? 1 : 0, sliceY: analyzing ? cut : 0.8, atrophy: result ? riskToAtrophy(result.dementia_risk_score) : 0, y: result ? 0.42 : 0.12, scale: result ? 0.58 : 0.78, spin: analyzing ? 0.001 : 0.002 }, { y: 1.2, scale: 0.54 });

  const many = (n) => `${n} slice${n === 1 ? '' : 's'}`;
  return (
    <>
      <Page className="pt-[17rem] lg:pt-14 pb-10 grid lg:grid-cols-2 gap-x-16 gap-y-14 items-start">
        <div className="no-print min-w-0">
          <Typed as="h1" className="display text-[2.9rem] sm:text-[4.2rem] lg:text-[4.8rem]" text="Read a brain scan." />
          <p className="lede mt-5">Add slices from one MRI. The model reads each one, then answers for the whole scan.</p>

          <div onDragOver={(e) => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={(e) => { e.preventDefault(); setDragging(false); setSlices(e.dataTransfer.files); }}
            className="mt-9 rounded-[2rem] overflow-hidden transition-shadow" style={dragging ? { boxShadow: '0 0 0 4px var(--w-b)' } : {}}>
            {files.length ? (
              <div className="relative bg-black aspect-[2/1] grid place-items-center">
                <img src={files[active]?.url} alt={`MRI slice ${active + 1} of ${files.length}`} className="w-full h-full object-contain" />
                {analyzing && <div className="sweep" aria-hidden="true" />}
                <span className="absolute left-4 bottom-3 text-sm text-white/80 tnum">{active + 1} of {files.length}</span>
              </div>
            ) : (
              <button onClick={() => inputRef.current?.click()} className="surface w-full min-h-[14rem] flex flex-col items-center justify-center gap-3 text-center px-6">
                <Upload className="w-9 h-9 text-accent" aria-hidden="true" /><span className="text-xl font-semibold">Drop slices here, or choose files</span><span className="text-dim max-w-sm">JPG or PNG, seen from above (axial T1). Several from the same scan are better than one.</span>
              </button>
            )}
          </div>
          <input ref={inputRef} type="file" accept="image/png,image/jpeg" multiple className="sr-only" tabIndex={-1} aria-label="Choose MRI slice images" onChange={(e) => { setSlices(e.target.files); e.target.value = ''; }} />

          {files.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-3" aria-label="Slices">
              {files.map((f, i) => (
                <li key={f.url} className="relative">
                  <button onClick={() => setActive(i)} aria-label={`Show slice ${i + 1}`} aria-pressed={i === active} className={`block w-24 rounded-2xl overflow-hidden border-3 ${i === active ? 'border-ink' : 'border-transparent opacity-70 hover:opacity-100'}`}><img src={f.url} alt="" className="w-full aspect-[2/1] object-cover bg-black" /></button>
                  <button onClick={() => removeSlice(i)} aria-label={`Remove slice ${i + 1}`} className="absolute -top-2.5 -right-2.5 w-8 h-8 rounded-full bg-solid border border-line grid place-items-center"><X className="w-4 h-4" /></button>
                </li>
              ))}
              {files.length < MAX_SLICES && <li><button onClick={() => inputRef.current?.click()} aria-label="Add more slices" className="w-24 aspect-[2/1] rounded-2xl border-2 border-dashed border-dim grid place-items-center text-dim hover:text-ink"><ImagePlus className="w-5 h-5" /></button></li>}
            </ul>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-2" role="group" aria-label="Sample scans">
            <span className="text-dim mr-1">Or try a computer-drawn one:</span>
            {STAGES.map((s) => <button key={s} onClick={() => loadSample(s)} disabled={!!loadingSample || analyzing} aria-pressed={sampleOf === s} className="s-chip">{loadingSample === s ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <span className="w-2.5 h-2.5 rounded-full" style={{ background: stageMeta(s).color }} aria-hidden="true" />}{stageMeta(s).short}</button>)}
          </div>

          <details className="mt-7 border-y border-line">
            <summary className="py-4 font-semibold">Add patient details <span className="font-normal text-dim">(optional)</span></summary>
            <div className="pb-6 grid grid-cols-2 gap-4">
              <div className="col-span-2"><label htmlFor="pname" className="label">Name or ID, to compare with earlier scans</label><input id="pname" value={patientName} onChange={(e) => setPatientName(e.target.value)} className="field" autoComplete="off" /></div>
              <div><label htmlFor="page" className="label">Age</label><input id="page" type="number" inputMode="numeric" min="18" max="110" value={patientAge} onChange={(e) => setPatientAge(e.target.value)} className="field tnum" /></div>
              <div><label htmlFor="psex" className="label">Sex</label><select id="psex" value={gender} onChange={(e) => setGender(e.target.value)} className="field"><option>Female</option><option>Male</option><option>Other</option></select></div>
              <div><label htmlFor="pmmse" className="label">MMSE, 0 to 30</label><input id="pmmse" type="number" inputMode="numeric" min="0" max="30" value={mmseScore} onChange={(e) => setMmseScore(e.target.value)} className="field tnum" /></div>
              <div><label htmlFor="pmoca" className="label">MoCA, 0 to 30</label><input id="pmoca" type="number" inputMode="numeric" min="0" max="30" value={mocaScore} onChange={(e) => setMocaScore(e.target.value)} className="field tnum" /></div>
            </div>
          </details>
          {errorMsg && <Note tone="error" className="mt-5">{errorMsg}</Note>}
          <button onClick={run} disabled={analyzing || !files.length} className="s-btn s-btn-main mt-7 w-full sm:w-auto sm:min-w-[16rem]">{analyzing ? <><Loader2 className="w-5 h-5 animate-spin" />Reading {many(files.length)}…</> : files.length ? `Read ${many(files.length)}` : 'Add slices first'}</button>
          {analyzing && <p className="mt-3 text-dim" role="status">If the server was asleep, this can take a minute.</p>}
        </div>

        <div ref={reportRef} tabIndex={-1} className="outline-none scroll-mt-24 min-w-0 lg:pt-[24rem]" aria-live="polite">
          {result && (
            <article aria-label="Scan report" className="rise">
              <div className="print-only mb-6"><p className="text-xl font-bold">EDRAS scan report</p><p>{[result.patient_name, result.patient_age && `${result.patient_age} years`, result.gender].filter(Boolean).join(', ')}. {when.toLocaleString()}</p></div>
              <h2 className="text-dim text-lg">Estimated stage</h2>
              <p className="display text-[3.6rem] sm:text-[5rem]">{stageMeta(result.predicted_stage).short}</p>
              <p className="mt-3 text-lg text-dim"><b className="text-ink tnum">{Math.round(conf)}% sure</b>, from {many(info?.slices || 1)}{info && info.inputs !== 'image' ? ` with ${info.inputs.replace('image+', '').replace(/\+/g, ', ')}` : ''}. {stageMeta(result.predicted_stage).cdr} on the clinical scale.</p>
              <div className="mt-8 max-w-[34rem]"><StageScale stage={result.predicted_stage} /></div>
            </article>
          )}
        </div>
      </Page>

      {result && (
        <Page className="py-8 rise">
          <div className="space-y-3">
            {source === 'demo' && <Note tone="warn"><strong>Demo estimate.</strong> The server is unreachable, so this is a rough guess from image brightness, not the trained model.</Note>}
            {inputWarning && source === 'model' && <Note tone="warn">{inputWarning}</Note>}
            {source === 'model' && conf < 55 && !inputWarning && <Note tone="warn">The model is torn between stages. Treat this as a reason to look closer, not an answer.</Note>}
            {sampleOf && source === 'model' && <Note tone="info">This is a <strong>computer drawing</strong>, not a patient. It shows how the report works. The answer says nothing about how accurate EDRAS is.</Note>}
          </div>
          <div className="mt-12 grid lg:grid-cols-2 gap-x-20 gap-y-12">
            <section><H2>How sure it is</H2><div className="mt-7"><ProbBars probs={probs} predicted={result.predicted_stage} /></div></section>
            <section>
              <H2>What it means next</H2>
              <p className="mt-6 text-lg leading-relaxed">{result.recommendations}</p>
              <dl className="mt-7 rows">
                <div className="py-4"><dt className="font-semibold">Compared with last time</dt><dd className="mt-1 text-dim">{delta === null ? (patientName.trim() ? `This is the first scan on record for ${result.patient_name}.` : 'Add a name to compare with earlier scans.') : `Risk is ${Math.abs(delta) < 3 ? 'about the same as' : delta > 0 ? `${delta.toFixed(0)} points higher than` : `${Math.abs(delta).toFixed(0)} points lower than`} on ${new Date(previous.scan_date).toLocaleDateString()}.`}</dd></div>
                {screening && source === 'model' && <div className="py-4"><dt className="font-semibold">Second check for people over 60</dt><dd className="mt-1 text-dim">{screening.result}, {screening.impairment_probability}% chance of impairment. This separate model was right for {screening.test_accuracy}% of unseen patients. {screening.note}</dd></div>}
                <div className="py-4"><dt className="font-semibold">Compared with memory tests</dt><dd className="mt-1 text-dim">{!hasCognitive ? 'Add an MMSE or MoCA score to check them against the scan.' : imagingFlag === cognitiveFlag ? (imagingFlag ? 'They agree: both point to impairment.' : 'They agree: both are in the usual range.') : imagingFlag ? 'They disagree: the scan shows change but the scores are normal. Consider early change, and test again later.' : 'They disagree: the scores are low but the scan looks typical. Rule out depression, B12, thyroid and medication effects.'}</dd></div>
              </dl>
            </section>
          </div>
          <p className="mt-10 text-dim max-w-[46rem]">This is an AI estimate from a student research project, not a diagnosis. The 3D brain is an illustration shaded by the result; it isn't built from this scan.</p>
          <div className="mt-6 flex flex-wrap gap-3 no-print"><button onClick={() => window.print()} className="s-btn s-btn-main"><Printer className="w-4 h-4" />Print or save as PDF</button><button onClick={() => { reset(); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="s-btn s-btn-line">Read another scan</button></div>
        </Page>
      )}
    </>
  );
}
