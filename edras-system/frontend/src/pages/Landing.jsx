import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Lenis from 'lenis';
import { Check, X as Cross, Loader2, Play, ArrowDown, RotateCcw, Code2 } from 'lucide-react';
import { LogoMark } from '../components/Logo';
import { SAMPLE_SCANS, MODEL_FACTS, STAGES, stageMeta } from '../lib/stages';
import { http, useBackendMode } from '../lib/backend';
import { WORLDS } from '../lib/worlds';
import Reveal from '../components/Reveal';
import 'lenis/dist/lenis.css';

const BrainStage = lazy(() => import('../components/BrainStage'));
const REPO = 'https://github.com/AKARSH24012006/EDRAS-Dementia-AI';
const SEVERITY = [5, 35, 65, 92];
const riskOf = (probs) => (probs ? STAGES.reduce((a, s, i) => a + (probs[s] || 0) * SEVERITY[i], 0) : 20);
const SLICES = ['/samples/mild_dementia-0184-110.jpg', '/samples/mild_dementia-0184-137.jpg', '/samples/mild_dementia-0291-102.jpg'];
const STAGE_STOPS = [['Healthy', 0], ['Very mild', 0.33], ['Mild', 0.66], ['Moderate', 1]];

const smooth = (t) => { const x = Math.min(1, Math.max(0, t)); return x * x * x * (x * (x * 6 - 15) + 10); };
const POSE_KEYS = ['x', 'y', 'scale', 'slice', 'sliceY', 'atrophy', 'opacity', 'spin'];

// Where the brain sits in each chapter. Scrolling blends one pose into the next.
function poses(mobile, light, atrophy, risk) {
  const m = (a, b) => (mobile ? a : b);
  const base = { x: 0, y: 0, scale: 1, slice: 0, sliceY: 0.8, atrophy: 0, opacity: 1, spin: 0.0026, focus: -1 };
  return {
    hero: { ...base, x: m(0, 0.5), y: m(0.95, 0), scale: m(0.62, 0.8) },
    slice: { ...base, x: m(0, -0.45), y: m(0.95, 0), scale: m(0.62, 0.82), slice: 1, spin: 0.0012 },
    age: { ...base, x: m(0, 0.42), y: m(1.05, 0), scale: m(0.58, 0.88), sliceY: -0.47, atrophy, spin: 0.0016 },
    read: { ...base, x: m(0, -0.5), y: m(0.6, 0), scale: m(0.7, 0.78), sliceY: -0.47, atrophy: Math.max(0, (risk - 5) / 87), opacity: m(0.45, 1) },
    how: { ...base, scale: 1.25, opacity: light ? 0.14 : 0.2, spin: 0.0015 },
    try: { ...base, scale: 1.25, opacity: light ? 0.14 : 0.2, spin: 0.0015 },
    honest: { ...base, x: m(0, 0.48), y: m(0.95, 0), scale: m(0.6, 0.85), atrophy: 0.25, opacity: m(0.5, 1), focus: 1 },
    start: { ...base, y: m(1.05, 0.6), scale: m(0.58, 0.62), spin: 0.0042 },
  };
}

/* ---------------- chapter: the model reads real patients ---------------- */
function ReadDemo({ onRisk }) {
  const mode = useBackendMode();
  const [sel, setSel] = useState(SAMPLE_SCANS[1]);
  const [live, setLive] = useState({});
  const [running, setRunning] = useState(false);
  const [err, setErr] = useState('');
  const res = live[sel.id] || sel.recorded;
  const right = res.predicted === sel.truth;
  useEffect(() => { onRisk(riskOf(res.probs)); }, [res, onRisk]);

  const runLive = async () => {
    setRunning(true); setErr('');
    try {
      const blob = await fetch(sel.file).then((r) => r.blob());
      const fd = new FormData(); fd.append('files', blob, sel.file.split('/').pop()); fd.append('patient_name', 'Website sample');
      const { data } = await http.post('/api/assessments/analyze-mri', fd, { timeout: 90000 });
      setLive((l) => ({ ...l, [sel.id]: { predicted: data.scan.predicted_stage, probs: data.class_probabilities } }));
    } catch (e) { setErr(e?.response ? 'The server could not read this scan just now.' : 'The server is asleep or offline, so you are seeing the recorded answer.'); }
    finally { setRunning(false); }
  };

  return (
    <div className="s-panel p-4 sm:p-6">
      <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Choose a patient">
        {SAMPLE_SCANS.map((s) => {
          const on = s.id === sel.id; const r = live[s.id] || s.recorded;
          return (
            <button key={s.id} role="radio" aria-checked={on} onClick={() => { setSel(s); setErr(''); }}
              className={`rounded-2xl overflow-hidden border-2 text-left cursor-pointer transition-all ${on ? 'border-[var(--w-ink)]' : 'border-transparent opacity-60 hover:opacity-100'}`}>
              <img src={s.file} alt="" className="w-full aspect-[2/1] object-cover bg-black" loading="lazy" width="496" height="248" />
              <span className="flex items-center justify-between px-2 py-1.5 text-[0.72rem]">
                <span className="truncate">{stageMeta(s.truth).short}</span>
                {r.predicted === s.truth ? <Check className="w-3.5 h-3.5 shrink-0 text-emerald-400" aria-label="model agreed" /> : <Cross className="w-3.5 h-3.5 shrink-0 text-rose-400" aria-label="model disagreed" />}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-6 grid sm:grid-cols-2 gap-6 items-end">
        <div>
          <p className="text-sm" style={{ color: 'var(--w-dim)' }}>Doctor's rating</p>
          <p className="display text-[2rem] mt-1">{stageMeta(sel.truth).short}</p>
          <p className="text-sm mt-4" style={{ color: 'var(--w-dim)' }}>EDRAS says</p>
          <p className="display text-[2rem] mt-1 spectrum-text">{stageMeta(res.predicted).short}</p>
          <p className="mt-3 text-sm font-semibold flex items-center gap-1.5">{right ? <><Check className="w-4 h-4 text-emerald-400" />Same answer as the doctor</> : <><Cross className="w-4 h-4 text-rose-400" />A miss. It happens, see below.</>}</p>
        </div>
        <ul className="space-y-2.5" aria-label="How sure the model is about each stage">
          {STAGES.map((s) => {
            const p = res.probs?.[s] ?? 0; const top = s === res.predicted;
            return (
              <li key={s + sel.id + (live[sel.id] ? 'l' : '')}>
                <div className="flex justify-between text-sm" style={{ color: top ? 'var(--w-ink)' : 'var(--w-dim)' }}><span>{stageMeta(s).short}</span><span className="tabular-nums font-semibold">{Math.round(p * 100)}%</span></div>
                <div className="mt-1 h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--w-faint)' }}>
                  <div className="h-full rounded-full spectrum bar-fill" style={{ width: `${Math.max(p * 100, 1)}%`, opacity: top ? 1 : 0.45 }} />
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button onClick={runLive} disabled={running || !!live[sel.id]} className="s-btn s-btn-line !min-h-11 disabled:opacity-60 disabled:cursor-default">
          {running ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
          {live[sel.id] ? 'Read live just now' : running ? (mode === 'live' ? 'Reading the scan…' : 'Waking the server, up to a minute…') : 'Ask the live model'}
        </button>
        <span className="text-sm" style={{ color: 'var(--w-dim)' }}>{live[sel.id] ? 'Answer computed on the EDRAS server.' : 'Showing the answer the model gave before.'}</span>
      </div>
      {err && <p className="mt-3 text-sm text-rose-400" role="status">{err}</p>}
    </div>
  );
}

/* ---------------- feature: reaction test ---------------- */
function ReactionTest() {
  const [state, setState] = useState('idle');
  const [ms, setMs] = useState(null);
  const [best, setBest] = useState(null);
  const t0 = useRef(0); const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const press = () => {
    if (state === 'idle' || state === 'done' || state === 'early') {
      setState('wait'); timer.current = setTimeout(() => { t0.current = performance.now(); setState('go'); }, 1200 + Math.random() * 2000);
    } else if (state === 'wait') { clearTimeout(timer.current); setState('early'); }
    else if (state === 'go') { const v = Math.round(performance.now() - t0.current); setMs(v); setBest((b) => (b === null ? v : Math.min(b, v))); setState('done'); }
  };
  const label = { idle: 'Tap to start', wait: 'Wait for it…', go: 'Tap now!', done: `${ms} ms. Tap to go again`, early: 'Too early. Tap to retry' }[state];
  return (
    <div className="flex flex-col h-full">
      <h3 className="text-xl font-semibold">Test your reaction speed</h3>
      <p className="mt-2 text-[0.95rem]" style={{ color: 'var(--w-dim)' }}>Processing speed is one of the first things to slow. Brain Gym has four short tests like this one and tracks your trend.</p>
      <button onClick={press} aria-live="polite"
        className={`mt-6 flex-1 min-h-[11rem] rounded-[1.5rem] grid place-items-center text-lg font-semibold cursor-pointer transition-colors duration-150 select-none ${state === 'go' ? 'spectrum text-white' : ''}`}
        style={state === 'go' ? {} : { background: 'var(--w-faint)', color: state === 'early' ? '#fb7185' : 'var(--w-ink)' }}>
        <span className="flex flex-col items-center gap-2">
          <span className={`w-14 h-14 rounded-full ${state === 'go' ? 'bg-white' : ''}`} style={state === 'go' ? {} : { border: '2px solid var(--w-dim)' }} aria-hidden="true" />
          {label}
        </span>
      </button>
      <p className="mt-3 text-sm" style={{ color: 'var(--w-dim)' }}>{best !== null ? `Your best: ${best} ms. Most adults land between 200 and 300 ms.` : 'Most adults land between 200 and 300 ms.'}</p>
    </div>
  );
}

/* ---------------- feature: risk factors ---------------- */
const FACTORS = ['Hearing loss', 'High LDL cholesterol', 'Depression', 'Head injury', 'Physical inactivity', 'Diabetes', 'Smoking', 'High blood pressure', 'Obesity', 'Heavy drinking', 'Social isolation', 'Air pollution', 'Untreated vision loss', 'Less education'];
function RiskFactors() {
  const [on, setOn] = useState(() => new Set());
  const n = on.size; const C = 2 * Math.PI * 34;
  const toggle = (f) => setOn((s) => { const x = new Set(s); if (x.has(f)) x.delete(f); else x.add(f); return x; });
  return (
    <div className="flex flex-col h-full">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-xl font-semibold">Fourteen things you can change</h3>
          <p className="mt-2 text-[0.95rem]" style={{ color: 'var(--w-dim)' }}>The 2024 Lancet Commission links nearly half of dementia cases to these. Tap the ones you're already handling.</p>
        </div>
        <div className="relative w-20 h-20 shrink-0" aria-label={`${n} of 14 handled`} role="img">
          <svg viewBox="0 0 80 80" className="w-full h-full -rotate-90"><defs><linearGradient id="rf" x1="0" y1="0" x2="1" y2="1"><stop stopColor="var(--w-a)" /><stop offset="1" stopColor="var(--w-c)" /></linearGradient></defs>
            <circle cx="40" cy="40" r="34" fill="none" stroke="var(--w-faint)" strokeWidth="7" />
            <circle cx="40" cy="40" r="34" fill="none" stroke="url(#rf)" strokeWidth="7" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - n / 14)} style={{ transition: 'stroke-dashoffset .5s ease' }} />
          </svg>
          <span className="absolute inset-0 grid place-items-center text-lg font-bold tabular-nums">{n}/14</span>
        </div>
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        {FACTORS.map((f) => <button key={f} onClick={() => toggle(f)} aria-pressed={on.has(f)} className="s-chip">{on.has(f) && <Check className="w-3.5 h-3.5" />}{f}</button>)}
      </div>
      <p className="mt-auto pt-4 text-sm" style={{ color: 'var(--w-dim)' }}>{n === 0 ? 'The Risk Plan turns each one into small weekly steps.' : n < 7 ? 'Good start. The Risk Plan suggests your next step for the rest.' : n < 14 ? 'You are ahead of most people. Keep it up.' : 'All fourteen. Impressive.'}</p>
    </div>
  );
}

/* ---------------- feature: assistant ---------------- */
const QA = [
  ['What does "very mild" mean?', 'It matches a score of 0.5 on the clinical dementia rating scale: small memory slips a doctor can measure but that do not stop daily life. It is the stage where early action helps most.'],
  ['Can EDRAS diagnose me?', 'No. It gives an estimate from MRI slices that a doctor can use as one signal among many. Only a clinician can diagnose dementia.'],
  ['Which slices should I upload?', 'Axial T1 slices through the middle of the brain, three to five from the same scan. Crop away labels and rulers first.'],
];
function Assistant() {
  const [q, setQ] = useState(null); const [typed, setTyped] = useState('');
  useEffect(() => {
    if (q === null) return undefined;
    const full = QA[q][1]; let i = 0; setTyped('');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setTyped(full); return undefined; }
    const id = setInterval(() => { i += 3; setTyped(full.slice(0, i)); if (i >= full.length) clearInterval(id); }, 18);
    return () => clearInterval(id);
  }, [q]);
  return (
    <div className="flex flex-col h-full">
      <h3 className="text-xl font-semibold">Ask anything, in plain words</h3>
      <p className="mt-2 text-[0.95rem]" style={{ color: 'var(--w-dim)' }}>The assistant explains stages, scans and results, by text or voice.</p>
      <div className="mt-5 flex-1 min-h-[9rem] rounded-[1.5rem] p-4 space-y-3" style={{ background: 'var(--w-faint)' }} aria-live="polite">
        {q === null ? <p className="text-sm" style={{ color: 'var(--w-dim)' }}>Pick a question below.</p> : (
          <>
            <p className="ml-auto max-w-[85%] w-fit rounded-2xl rounded-br-md px-3.5 py-2 text-sm spectrum text-white">{QA[q][0]}</p>
            <p className="max-w-[92%] w-fit rounded-2xl rounded-bl-md px-3.5 py-2 text-sm" style={{ background: 'var(--w-panel)', border: '1px solid var(--w-panel-bd)' }}>{typed}</p>
          </>
        )}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">{QA.map(([t], i) => <button key={t} onClick={() => setQ(i)} aria-pressed={q === i} className="s-chip">{t}</button>)}</div>
    </div>
  );
}

/* ---------------- page ---------------- */
export default function Landing({ signedIn, appHome, world, setWorld }) {
  const brain = useRef(null);
  const [atrophy, setAtrophy] = useState(0);
  const [sliceIdx, setSliceIdx] = useState(0);
  const [chapter, setChapter] = useState('hero');
  const readRisk = useRef(20);
  const sliceRef = useRef(null);
  const go = signedIn ? '/app/scan-analysis' : '/signin';
  const W = WORLDS[world];

  useEffect(() => { document.title = 'EDRAS · See dementia in a brain MRI'; }, []);

  const atrophyRef = useRef(0);
  const direct = useCallback(() => {
    const vh = window.innerHeight, mobile = window.innerWidth < 900, mid = vh * 0.5;
    const P = poses(mobile, W.light, atrophyRef.current, readRisk.current);
    const els = [...document.querySelectorAll('[data-chapter]')];
    if (!els.length) return;
    let i = els.findIndex((el) => el.getBoundingClientRect().bottom > mid);
    if (i < 0) i = els.length - 1;
    const id = els[i].dataset.chapter; setChapter(id);

    const s = sliceRef.current.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, -s.top / (s.height - vh)));
    setSliceIdx(Math.min(2, Math.floor(p * 3)));
    P.slice.sliceY = 0.8 - p * 1.27;

    // near a boundary, blend this chapter's pose with its neighbour's
    const r = els[i].getBoundingClientRect(), zone = vh * 0.42;
    let from = P[id], to = P[id], t = 0;
    if (r.bottom - mid < zone && els[i + 1]) { to = P[els[i + 1].dataset.chapter]; t = smooth(0.5 - (r.bottom - mid) / zone / 2); }
    else if (mid - r.top < zone && els[i - 1]) { from = P[els[i - 1].dataset.chapter]; t = smooth(0.5 + (mid - r.top) / zone / 2); }
    const pose = { focus: P[id].focus };
    POSE_KEYS.forEach((key) => { pose[key] = from[key] + (to[key] - from[key]) * t; });
    brain.current?.set(pose);
  }, [W.light]);

  useEffect(() => {
    let raf = 0;
    const on = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(direct); };
    window.addEventListener('scroll', on, { passive: true }); window.addEventListener('resize', on);
    on();
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); cancelAnimationFrame(raf); };
  }, [direct]);

  // glide instead of stepping with the mouse wheel (off automatically for reduced motion)
  useEffect(() => { const l = new Lenis({ autoRaf: true, lerp: 0.085, anchors: true }); return () => l.destroy(); }, []);
  // let the brain gather itself once the engine has loaded
  useEffect(() => { const t = setInterval(() => { if (brain.current) { brain.current.set({ form: 1 }); direct(); clearInterval(t); } }, 100); return () => clearInterval(t); }, [direct]);
  useEffect(() => { atrophyRef.current = atrophy; direct(); }, [atrophy, direct]);
  const onRisk = useCallback((r) => { readRisk.current = r; direct(); }, [direct]);

  const stageAt = STAGE_STOPS.reduce((a, s) => (atrophy >= s[1] - 0.165 ? s : a), STAGE_STOPS[0])[0];
  const dim = { color: 'var(--w-dim)' };

  return (
    <div className="story relative min-h-screen overflow-x-clip">
      <Suspense fallback={null}>
        <BrainStage ref={brain} world={world} initial={{ form: 0 }} className="fixed inset-0 z-0" label="A 3D brain made of light. It changes as you scroll. Drag to turn it." />
      </Suspense>

      <header className="fixed top-0 inset-x-0 z-30" style={{ background: 'linear-gradient(var(--w-bg) 55%, transparent)' }}>
        <div className="max-w-[90rem] mx-auto px-5 sm:px-10 h-20 flex items-center gap-8">
          <Link to="/" className="flex items-center gap-3" aria-label="EDRAS home"><LogoMark className="w-9 h-9" /><span className="font-semibold text-lg tracking-tight">EDRAS</span></Link>
          <nav aria-label="Chapters" className="hidden md:flex gap-7 text-[0.95rem]" style={dim}>
            <a href="#slice" className="hover:text-[var(--w-ink)]">How it sees</a>
            <a href="#read" className="hover:text-[var(--w-ink)]">Try it</a>
            <a href="#try" className="hover:text-[var(--w-ink)]">More tools</a>
            <a href="#honest" className="hover:text-[var(--w-ink)]">Accuracy</a>
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <Link to={signedIn ? appHome : '/signin'} className="s-btn s-btn-line !min-h-11 !px-5 text-[0.95rem]">{signedIn ? 'Open app' : 'Sign in'}</Link>
          </div>
        </div>
      </header>

      <main className="relative z-10">
        <section data-chapter="hero" className="min-h-[100svh] flex items-end md:items-center">
          <div className="max-w-[90rem] w-full mx-auto px-5 sm:px-10 pb-16 md:pb-0 pt-[46svh] md:pt-0">
            <Reveal as="h1" className="display text-[3.1rem] sm:text-[5rem] lg:text-[6.6rem] max-w-[11ch]" text="Memory leaves a mark." />
            <Reveal as="p" className="lede mt-6" delay={260}>EDRAS finds it in a brain MRI in about three seconds, and tells you how sure it is. A research project tested on {MODEL_FACTS.testPatients} patients it had never seen.</Reveal>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link to={go} state={{ from: '/app/scan-analysis' }} className="s-btn s-btn-main">Analyse a scan</Link>
              <a href="#slice" className="s-btn s-btn-line">See how it works<ArrowDown className="w-4 h-4 s-cue" /></a>
            </div>
          </div>
        </section>

        <section id="slice" ref={sliceRef} data-chapter="slice" className="relative h-[280vh]">
          <div className="sticky top-0 h-[100svh] flex items-end md:items-center">
            <div className="max-w-[90rem] w-full mx-auto px-5 sm:px-10 pb-10 md:pb-0 grid md:grid-cols-2">
              <div className="md:col-start-2 md:pl-8">
                <Reveal as="h2" className="display text-[2.6rem] sm:text-[4rem] lg:text-[4.8rem] max-w-[12ch]" text="An MRI is a stack of slices." />
                <Reveal as="p" className="lede mt-5" delay={260}>Each image is one cut through the brain. EDRAS reads three to five from the middle, where memory lives. Keep scrolling to move the cut.</Reveal>
                <div className="mt-7 relative w-full max-w-[26rem] aspect-[2/1] rounded-[1.5rem] overflow-hidden bg-black border" style={{ borderColor: 'var(--w-faint)' }}>
                  {SLICES.map((src, i) => (
                    <img key={src} src={src} alt={i === sliceIdx ? `MRI slice ${i + 1} of 3` : ''} className="absolute inset-0 w-full h-full object-contain transition-opacity duration-500" style={{ opacity: i === sliceIdx ? 1 : 0 }} width="496" height="248" />
                  ))}
                  <span className="absolute left-3 bottom-2.5 text-xs text-white/75 tabular-nums">Slice {sliceIdx + 1} of 3</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section data-chapter="age" className="min-h-[100svh] flex items-end md:items-center">
          <div className="max-w-[90rem] w-full mx-auto px-5 sm:px-10 py-16">
            <div className="max-w-[36rem]">
              <Reveal as="h2" className="display text-[2.6rem] sm:text-[4rem] lg:text-[4.8rem]" text="Dementia reshapes the brain." />
              <Reveal as="p" className="lede mt-5" delay={260}>The memory centre, the hippocampus, shrinks. The fluid spaces in the middle, the ventricles, swell to fill the gap. Drag to watch it happen.</Reveal>
              <div className="mt-9 s-panel p-5 sm:p-6">
                <div className="flex items-baseline justify-between">
                  <label htmlFor="age-slider" className="text-sm" style={dim}>Stage</label>
                  <span className="display text-[2.2rem]" aria-live="polite">{stageAt}</span>
                </div>
                <input id="age-slider" type="range" min="0" max="100" value={Math.round(atrophy * 100)} onChange={(e) => setAtrophy(e.target.value / 100)} className="mt-2" aria-valuetext={stageAt} />
                <div className="flex justify-between text-xs" style={dim}>{STAGE_STOPS.map(([l]) => <span key={l}>{l}</span>)}</div>
                <dl className="mt-6 grid grid-cols-2 gap-4">
                  <div><dt className="text-sm" style={dim}>Ventricles</dt><dd className="display text-[1.9rem] tabular-nums mt-1">+{Math.round(atrophy * 85)}%</dd></div>
                  <div><dt className="text-sm" style={dim}>Hippocampus</dt><dd className="display text-[1.9rem] tabular-nums mt-1">−{Math.round(atrophy * 40)}%</dd></div>
                </dl>
                <p className="mt-4 text-xs" style={dim}>An illustration, exaggerated so you can see it. Real change is subtler, which is why a trained model helps.</p>
              </div>
            </div>
          </div>
        </section>

        <section id="read" data-chapter="read" className="min-h-[100svh] flex items-center scroll-mt-20">
          <div className="max-w-[90rem] w-full mx-auto px-5 sm:px-10 py-20 grid md:grid-cols-2">
            <div className="md:col-start-2 md:pl-8">
              <Reveal as="h2" className="display text-[2.6rem] sm:text-[4rem] lg:text-[4.8rem]" text="EDRAS learned to see it." />
              <Reveal as="p" className="lede mt-5 mb-8" delay={260}>Pick a patient the model never saw in training, and compare its answer with the doctor's.</Reveal>
              <ReadDemo onRisk={onRisk} />
            </div>
          </div>
        </section>

        <section data-chapter="how" className="min-h-[90svh] flex items-center">
          <div className="max-w-[90rem] w-full mx-auto px-5 sm:px-10 py-20">
            <Reveal as="h2" className="display text-[2.6rem] sm:text-[4rem] lg:text-[4.8rem] max-w-[14ch]" text="Slices in. A report out." />
            <ol className="mt-14 grid md:grid-cols-3 gap-10 md:gap-6 relative">
              <div className="hidden md:block absolute top-5 left-0 right-0 h-px spectrum opacity-60" aria-hidden="true" />
              {[['Upload', 'Drop three to five axial slices from one MRI. JPG or PNG.', '10 seconds'], ['Read', 'The network scores every slice for four stages and averages them.', 'about 3 seconds'], ['Report', 'The stage, how sure it is, warnings, and a one-page PDF for a doctor.', 'instant']].map(([t, d, time], i) => (
                <li key={t} className="relative">
                  <span className="relative z-10 grid place-items-center w-10 h-10 rounded-full spectrum text-white font-bold">{i + 1}</span>
                  <h3 className="mt-6 text-2xl font-semibold">{t}</h3>
                  <p className="mt-2 max-w-[22rem]" style={dim}>{d}</p>
                  <p className="mt-4 text-sm font-semibold spectrum-text w-fit">{time}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="try" data-chapter="try" className="min-h-[100svh] flex items-center scroll-mt-20">
          <div className="max-w-[90rem] w-full mx-auto px-5 sm:px-10 py-20">
            <Reveal as="h2" className="display text-[2.6rem] sm:text-[4rem] lg:text-[4.8rem] max-w-[15ch]" text="A scan is one signal. Try the others." />
            <div className="mt-12 grid lg:grid-cols-[1fr_1.25fr_1fr] gap-5">
              <div className="s-panel p-6"><ReactionTest /></div>
              <div className="s-panel p-6"><RiskFactors /></div>
              <div className="s-panel p-6"><Assistant /></div>
            </div>
          </div>
        </section>

        <section id="honest" data-chapter="honest" className="min-h-[100svh] flex items-center scroll-mt-20">
          <div className="max-w-[90rem] w-full mx-auto px-5 sm:px-10 py-20">
            <div className="max-w-[38rem]">
              <Reveal as="p" className="display text-[6rem] sm:text-[9rem] lg:text-[11rem] tabular-nums"><span className="spectrum-text">{MODEL_FACTS.scanAccuracy}%</span></Reveal>
              <Reveal as="h2" className="text-2xl sm:text-3xl font-semibold mt-2" delay={150} text="right on patients it had never seen." />
              <Reveal as="p" className="lede mt-4" delay={260}>Tested once, on {MODEL_FACTS.testPatients} people kept out of training. It is strong at telling healthy from impaired, and honest about what it can't do yet.</Reveal>
              <ul className="mt-9 space-y-4">
                {MODEL_FACTS.recall.map(([s, r], i) => (
                  <li key={s}>
                    <div className="flex justify-between"><span>{stageMeta(s).long}</span><span className="tabular-nums font-semibold">{r}%</span></div>
                    <div className="mt-1.5 h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--w-faint)' }}><div className="h-full rounded-full spectrum" style={{ width: `${Math.max(r, 1)}%` }} /></div>
                    {i === 3 && <p className="mt-2 text-sm" style={dim}>Only two such patients exist in the training data. More data, not more training, will fix this.</p>}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section data-chapter="start" className="min-h-[100svh] flex items-end">
          <div className="max-w-[90rem] w-full mx-auto px-5 sm:px-10 pb-16 text-center">
            <h2><Reveal as="span" className="display block text-[2.8rem] sm:text-[4.6rem] lg:text-[6rem]" text="Bring a scan." /> <Reveal as="span" className="display block text-[2.8rem] sm:text-[4.6rem] lg:text-[6rem]" delay={180} text="Or borrow one of ours." /></h2>
            <Reveal as="p" className="lede mx-auto mt-5" delay={260}>The scan page has real held-out slices for every stage. Demo accounts take one click.</Reveal>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link to={go} state={{ from: '/app/scan-analysis' }} className="s-btn s-btn-main">Analyse a scan</Link>
              <a href={REPO} target="_blank" rel="noreferrer" className="s-btn s-btn-line"><Code2 className="w-4 h-4" />Read the code</a>
            </div>
            <p className="mt-14 text-sm max-w-xl mx-auto" style={dim}>A UROP research project at SRM Institute of Science and Technology by Akarsh Nehra and Abhay Goyal. MRI data from the OASIS-1 study. EDRAS is not a medical device and does not give a diagnosis.</p>
          </div>
        </section>
      </main>

      <div className="fixed left-4 sm:left-8 bottom-4 sm:bottom-6 z-30 s-panel !rounded-full p-1.5 flex items-center gap-1" role="radiogroup" aria-label="Colour world">
        {Object.entries(WORLDS).map(([id, w]) => (
          <button key={id} role="radio" aria-checked={world === id} onClick={() => setWorld(id)} title={w.name}
            className={`flex items-center gap-2 rounded-full pl-1.5 pr-3 min-h-9 text-sm cursor-pointer transition-colors ${world === id ? 'bg-[var(--w-ink)] text-[var(--w-btn-ink)] font-semibold' : ''}`}
            style={world === id ? {} : dim}>
            <span className="w-6 h-6 rounded-full" style={{ background: `conic-gradient(${w.c1}, ${w.c2}, ${w.c3}, ${w.c1})` }} aria-hidden="true" />
            <span className={world === id ? '' : 'hidden sm:inline'}>{w.name}</span>
          </button>
        ))}
      </div>
      {chapter === 'age' && atrophy > 0 && (
        <button onClick={() => setAtrophy(0)} className="fixed right-4 sm:right-8 bottom-4 sm:bottom-6 z-30 s-btn s-btn-line !min-h-11 s-panel"><RotateCcw className="w-4 h-4" />Reset</button>
      )}
    </div>
  );
}
