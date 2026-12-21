import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check, X as Cross, Puzzle, Leaf, MessageCircle, HeartHandshake, Video, FileText, Sun, Moon, Loader2, Play,
  Upload, Cpu, ClipboardCheck, ArrowRight, Sparkles, Code2, ShieldCheck,
} from 'lucide-react';
import Logo from '../components/Logo';
import { ProbBars, Ring, useReveal } from '../components/ui';
import { BackendStatus } from '../components/Shell';
import { SAMPLE_SCANS, MODEL_FACTS, stageMeta } from '../lib/stages';
import { http, useBackendMode } from '../lib/backend';

const NeuroBrain = lazy(() => import('../components/NeuroBrain'));
const REPO = 'https://github.com/AKARSH24012006/EDRAS-Dementia-AI';

function Hero({ signedIn, appHome, theme, toggleTheme }) {
  const go = signedIn ? '/app/scan-analysis' : '/signin';
  return (
    <section className="holo holo-grid !rounded-none !rounded-b-[2.25rem] overflow-hidden">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <header className="flex items-center gap-6 h-20">
          <Link to="/" aria-label="EDRAS home"><Logo light /></Link>
          <nav aria-label="Page sections" className="hidden md:flex items-center gap-7 text-[0.92rem] text-white/70 ml-4">
            <a href="#demo" className="hover:text-white">Live demo</a>
            <a href="#how" className="hover:text-white">How it works</a>
            <a href="#accuracy" className="hover:text-white">Accuracy</a>
            <a href="#features" className="hover:text-white">Features</a>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden sm:inline-flex"><BackendStatus light /></span>
            <button onClick={toggleTheme} className="btn btn-outline-light !min-h-11 !w-11 !px-0" aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}>
              {theme === 'dark' ? <Sun className="w-[1.1rem] h-[1.1rem]" /> : <Moon className="w-[1.1rem] h-[1.1rem]" />}
            </button>
            {signedIn
              ? <Link to={appHome} className="btn btn-light btn-sm sm:!min-h-11 sm:!px-5">Open app</Link>
              : <Link to="/signin" className="btn btn-light btn-sm sm:!min-h-11 sm:!px-5">Sign in</Link>}
          </div>
        </header>

        <div className="grid lg:grid-cols-[1.02fr_1fr] gap-6 lg:gap-4 items-center pt-8 sm:pt-12 pb-14 lg:pb-20">
          <div className="relative z-10">
            <span className="chip chip-dark rise"><Sparkles className="w-3.5 h-3.5 text-cyan-300" />UROP research · SRM Institute of Science and Technology</span>
            <h1 className="mt-6 text-[2.6rem] sm:text-[3.5rem] lg:text-[4.1rem] font-bold leading-[1.04] text-white rise" style={{ animationDelay: '60ms' }}>
              Spot the <span className="grad-text">early signs of dementia</span> in a brain MRI.
            </h1>
            <p className="mt-6 text-[1.08rem] leading-relaxed text-white/70 max-w-[36rem] rise" style={{ animationDelay: '120ms' }}>
              Upload a few slices of a scan. EDRAS's deep-learning model estimates the dementia stage in seconds, shows how sure it is,
              and gives you a report to take to a clinician.
            </p>
            <div className="mt-9 flex flex-wrap gap-3 rise" style={{ animationDelay: '180ms' }}>
              <Link to={go} state={{ from: '/app/scan-analysis' }} className="btn btn-light text-base !px-6 !min-h-12">Analyse a scan<ArrowRight className="w-4 h-4" /></Link>
              <a href="#demo" className="btn btn-outline-light text-base !px-6 !min-h-12"><Play className="w-4 h-4" />See it on real patients</a>
            </div>
            <dl className="mt-12 grid grid-cols-3 max-w-[34rem] rise" style={{ animationDelay: '240ms' }}>
              {[[`${MODEL_FACTS.scanAccuracy}%`, 'accuracy on unseen patients'], ['4', 'stages, CDR 0 to 2'], ['~3 s', 'to read a scan']].map(([v, l], i) => (
                <div key={l} className={`${i ? 'pl-5 border-l border-white/12' : ''} pr-3`}>
                  <dt className="sr-only">{l}</dt>
                  <dd className="font-display text-[1.7rem] sm:text-[2rem] font-bold text-white tnum">{v}</dd>
                  <dd className="text-[0.78rem] text-white/55 mt-1 leading-snug">{l}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="relative h-[22rem] sm:h-[30rem] lg:h-[36rem] -mx-5 sm:mx-0">
            <div className="absolute inset-[8%] rounded-full bg-[radial-gradient(circle,rgba(59,130,246,.35),transparent_65%)] blur-2xl" aria-hidden="true" />
            <Suspense fallback={null}><NeuroBrain risk={38} parallax className="absolute inset-0" label="Rotating 3D brain. Drag to turn it." /></Suspense>
            <div className="hidden sm:block absolute left-0 lg:-left-6 top-[14%] glass !bg-white/10 !border-white/15 !shadow-none px-4 py-3 text-white float" style={{ backdropFilter: 'blur(14px)' }}>
              <p className="text-[0.7rem] text-white/60">Hippocampus</p>
              <p className="text-sm font-semibold flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-amber-300" />Early volume loss</p>
            </div>
            <div className="hidden sm:block absolute right-0 bottom-[10%] w-64 glass !bg-white/10 !border-white/15 !shadow-none p-4 text-white float" style={{ animationDelay: '-3s', backdropFilter: 'blur(14px)' }}>
              <div className="flex items-center justify-between">
                <p className="text-[0.7rem] text-white/60">Model estimate</p>
                <span className="text-[0.7rem] text-emerald-300 font-semibold">86% sure</span>
              </div>
              <p className="font-display text-lg font-bold mt-0.5">Very mild dementia</p>
              <div className="mt-2.5 flex h-1.5 rounded-full overflow-hidden bg-white/10">
                <span className="bg-emerald-400" style={{ width: '9%' }} /><span className="bg-blue-400" style={{ width: '86%' }} /><span className="bg-amber-400" style={{ width: '2%' }} /><span className="bg-red-400" style={{ width: '3%' }} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Demo() {
  const mode = useBackendMode();
  const [sel, setSel] = useState(SAMPLE_SCANS[1]);
  const [live, setLive] = useState({});
  const [running, setRunning] = useState(false);
  const [err, setErr] = useState('');
  const res = live[sel.id] || sel.recorded;
  const isLive = !!live[sel.id];
  const right = res.predicted === sel.truth;
  const conf = res.probs ? Math.round(res.probs[res.predicted] * 100) : null;

  const runLive = async () => {
    setRunning(true); setErr('');
    try {
      const blob = await fetch(sel.file).then((r) => r.blob());
      const fd = new FormData();
      fd.append('files', blob, sel.file.split('/').pop());
      fd.append('patient_name', 'Website sample');
      const { data } = await http.post('/api/assessments/analyze-mri', fd, { timeout: 90000 });
      setLive((l) => ({ ...l, [sel.id]: { predicted: data.scan.predicted_stage, probs: data.class_probabilities } }));
    } catch (e) {
      setErr(e?.response ? 'The server could not analyse this scan just now.' : 'The server is asleep or offline, so the recorded result is shown.');
    } finally { setRunning(false); }
  };

  return (
    <section id="demo" className="max-w-7xl mx-auto px-5 sm:px-8 py-20 scroll-mt-6">
      <div className="max-w-2xl reveal">
        <span className="chip"><ShieldCheck className="w-3.5 h-3.5" />Patients the model never saw</span>
        <h2 className="mt-4 text-[2rem] sm:text-[2.5rem] font-bold leading-tight text-ink">Try it on real, held-out brain scans</h2>
        <p className="mt-3 text-muted text-[1.02rem]">Pick a patient. You'll see the doctor's rating next to the model's answer, including the ones it gets wrong.</p>
      </div>

      <div className="mt-10 glass p-3 sm:p-4 reveal">
        <div className="grid lg:grid-cols-[1.35fr_1fr] gap-3 sm:gap-4">
          <div className="holo holo-grid relative min-h-[16rem] sm:min-h-[22rem] grid place-items-center">
            <img key={sel.id} src={sel.file} alt={`Axial MRI slice from patient ${sel.patient}`} className="w-full h-full max-h-[22rem] object-contain p-4 rise" width="496" height="248" />
            {running && <div className="sweep" aria-hidden="true" />}
            <span className="hidden sm:block absolute left-4 top-3 text-xs text-white/65 tnum">{sel.patient} · axial T1</span>
            <span className="absolute right-4 top-3 chip chip-dark !py-1">Doctor's rating: {stageMeta(sel.truth).short}</span>
          </div>
          <div className="p-3 sm:p-4 flex flex-col">
            <p className="text-sm text-muted">Model's estimate</p>
            <div className="mt-1 flex items-center gap-3 flex-wrap">
              <p className="font-display text-[2rem] font-bold text-ink leading-tight">{stageMeta(res.predicted).short}</p>
              <span className={`inline-flex items-center gap-1 text-xs font-semibold rounded-full px-2.5 py-1 ${right ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300' : 'bg-red-500/10 text-red-700 dark:text-red-300'}`}>
                {right ? <Check className="w-3.5 h-3.5" /> : <Cross className="w-3.5 h-3.5" />}{right ? 'Matches the doctor' : 'Disagrees with the doctor'}
              </span>
            </div>
            <div className="mt-5"><ProbBars key={sel.id + isLive} probs={res.probs} predicted={res.predicted} /></div>
            <div className="mt-auto pt-5 flex flex-wrap items-center gap-3">
              <button onClick={runLive} disabled={running || isLive} className="btn btn-primary btn-sm">
                {running ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                {isLive ? 'Live result' : running ? (mode === 'live' ? 'Reading…' : 'Waking server…') : 'Run on the live model'}
              </button>
              <p className="text-xs text-muted">{isLive ? 'Computed just now on the EDRAS server.' : `Recorded output${conf !== null ? `, ${conf}% sure` : ''}.`}</p>
            </div>
            {err && <p className="mt-2 text-sm text-red-600 dark:text-red-300" role="status">{err}</p>}
          </div>
        </div>
        <div className="mt-3 sm:mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3" role="radiogroup" aria-label="Choose a patient">
          {SAMPLE_SCANS.map((s) => {
            const r = live[s.id] || s.recorded;
            const on = s.id === sel.id;
            return (
              <button key={s.id} role="radio" aria-checked={on} onClick={() => { setSel(s); setErr(''); }}
                className={`group flex items-center gap-3 p-2 rounded-2xl border text-left cursor-pointer transition-all ${on ? 'border-blue-500 bg-blue-500/8 shadow-[0_10px_24px_-14px_rgba(37,99,235,.8)]' : 'border-[var(--line)] hover:border-blue-400/60'}`}>
                <img src={s.file} alt="" className="w-16 sm:w-20 aspect-[2/1] object-cover rounded-lg bg-black" loading="lazy" width="496" height="248" />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-ink truncate">{stageMeta(s.truth).short}</span>
                  <span className={`text-xs font-semibold inline-flex items-center gap-1 ${r.predicted === s.truth ? 'text-emerald-700 dark:text-emerald-300' : 'text-red-700 dark:text-red-300'}`}>
                    {r.predicted === s.truth ? <Check className="w-3.5 h-3.5" /> : <Cross className="w-3.5 h-3.5" />}{r.predicted === s.truth ? 'Correct' : 'Missed'}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

const STEPS = [
  [Upload, 'Upload slices', 'Drop in one to eight axial T1 slices from the same MRI as JPG or PNG. Three to five give the steadiest answer.'],
  [Cpu, 'AI reads every slice', 'An EfficientNet-B0 network fine-tuned on the OASIS-1 study scores each slice for four stages, then averages them.'],
  [ClipboardCheck, 'Get a clear report', 'Stage, confidence, a warning when slices disagree, and a printable PDF to bring to a neurologist.'],
];

const FEATURES = [
  [Puzzle, 'Brain Gym', 'Four short memory and attention tests modelled on clinical screens. Track your own trend week to week.', ''],
  [Leaf, 'Risk Plan', 'The 14 risk factors you can change, from the 2024 Lancet Commission, turned into a personal checklist.', 'green'],
  [MessageCircle, 'AI Assistant', 'Ask about stages, scans or results in plain language, by typing or by voice.', 'violet'],
  [Video, 'Telehealth', 'Video visits between patients and clinicians, with consultation notes saved to the record.', 'rose'],
  [HeartHandshake, 'Patient Space', 'Patients keep their reports in one place and see what each result means.', 'amber'],
  [FileText, 'PDF reports', 'Every scan becomes a clean one-page report you can print or share with a doctor.', ''],
];

export default function Landing({ signedIn, appHome, theme, toggleTheme }) {
  useReveal();
  const go = signedIn ? '/app/scan-analysis' : '/signin';
  return (
    <div className="min-h-screen relative">
      <div className="aurora" aria-hidden="true" />
      <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 btn btn-primary">Skip to content</a>
      <Hero signedIn={signedIn} appHome={appHome} theme={theme} toggleTheme={toggleTheme} />

      <main id="content">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 -mt-px pt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm text-muted reveal">
          <span className="font-semibold text-ink-2">Built with</span>
          {['OASIS-1 MRI study', 'EfficientNet-B0', 'PyTorch', 'ONNX Runtime', 'Flask', 'React'].map((t) => <span key={t} className="font-display font-semibold">{t}</span>)}
        </div>

        <Demo />

        <section id="how" className="max-w-7xl mx-auto px-5 sm:px-8 py-16 scroll-mt-6">
          <div className="text-center max-w-2xl mx-auto reveal">
            <h2 className="text-[2rem] sm:text-[2.5rem] font-bold leading-tight text-ink">From scan to answer in three steps</h2>
            <p className="mt-3 text-muted text-[1.02rem]">No setup, no installs. It runs in your browser.</p>
          </div>
          <ol className="mt-12 grid md:grid-cols-3 gap-5 relative">
            <div className="hidden md:block absolute top-[3.1rem] left-[16%] right-[16%] h-px bg-gradient-to-r from-cyan-400/0 via-blue-500/50 to-violet-500/0" aria-hidden="true" />
            {STEPS.map(([Icon, t, d], i) => (
              <li key={t} className="glass p-6 text-center reveal" style={{ transitionDelay: `${i * 90}ms` }}>
                <span className="icon-tile mx-auto !w-14 !h-14 !rounded-2xl relative"><Icon className="w-6 h-6" aria-hidden="true" />
                  <span className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-white dark:bg-slate-900 text-[0.7rem] font-bold grid place-items-center text-primary shadow">{i + 1}</span>
                </span>
                <h3 className="mt-5 font-semibold text-lg text-ink">{t}</h3>
                <p className="mt-2 text-muted leading-relaxed text-[0.95rem]">{d}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="accuracy" className="max-w-7xl mx-auto px-5 sm:px-8 py-16 scroll-mt-6">
          <div className="holo holo-grid p-6 sm:p-10 lg:p-12 grid lg:grid-cols-[0.9fr_1.1fr] gap-10 items-center reveal">
            <div>
              <span className="chip chip-dark"><ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />Honest numbers</span>
              <h2 className="mt-4 text-[2rem] sm:text-[2.4rem] font-bold leading-tight text-white">Tested once, on {MODEL_FACTS.testPatients} patients it never trained on</h2>
              <p className="mt-4 text-white/65 leading-relaxed">No patient appears in both training and testing, so these numbers show how it does on someone new. It's strong at telling healthy from impaired, and still learning the later stages.</p>
              <div className="mt-8 flex items-center gap-6">
                <Ring value={MODEL_FACTS.scanAccuracy} size={132} stroke={11} dark label={`${MODEL_FACTS.scanAccuracy}%`} sub="per scan" />
                <div className="text-sm text-white/70 space-y-1.5">
                  <p><span className="text-white font-semibold">{MODEL_FACTS.sliceAccuracy}%</span> per single slice</p>
                  <p><span className="text-white font-semibold">{MODEL_FACTS.trainPatients}</span> patients used for training</p>
                  <p><span className="text-white font-semibold">EfficientNet-B0</span>, calibrated</p>
                </div>
              </div>
            </div>
            <div className="rounded-2xl bg-white/[.04] border border-white/10 p-5 sm:p-6">
              <p className="text-sm text-white/65 mb-5">How often each stage is recognised</p>
              <ul className="space-y-5">
                {MODEL_FACTS.recall.map(([s, r], i) => {
                  const m = stageMeta(s);
                  return (
                    <li key={s}>
                      <div className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-2 text-white font-semibold"><span className={`w-2 h-2 rounded-full ${m.fill}`} />{m.long}</span>
                        <span className="text-white/60 tnum"><span className="text-white font-semibold">{r}%</span> · {MODEL_FACTS.cohort[i]} training patients</span>
                      </div>
                      <div className="mt-2 h-2.5 rounded-full bg-white/10 overflow-hidden">
                        <div className={`h-full rounded-full bg-gradient-to-r ${m.grad}`} style={{ width: `${Math.max(r, 1.5)}%`, boxShadow: `0 0 16px ${m.hex}88` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-6 text-sm text-white/60 leading-relaxed">Moderate dementia isn't detected yet: the dataset has only two such patients. More data, not more training time, will fix that.</p>
            </div>
          </div>
        </section>

        <section id="features" className="max-w-7xl mx-auto px-5 sm:px-8 py-16 scroll-mt-6">
          <div className="max-w-2xl reveal">
            <h2 className="text-[2rem] sm:text-[2.5rem] font-bold leading-tight text-ink">More than a scan reader</h2>
            <p className="mt-3 text-muted text-[1.02rem]">A scan is one signal. EDRAS covers the rest of brain health too.</p>
          </div>
          <ul className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map(([Icon, t, d, tone], i) => (
              <li key={t} className="glass p-6 med-card reveal" style={{ transitionDelay: `${(i % 3) * 80}ms` }}>
                <span className={`icon-tile ${tone}`}><Icon className="w-5 h-5" aria-hidden="true" /></span>
                <h3 className="mt-5 font-semibold text-lg text-ink">{t}</h3>
                <p className="mt-2 text-muted leading-relaxed text-[0.95rem]">{d}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="max-w-7xl mx-auto px-5 sm:px-8 pt-6 pb-20">
          <div className="relative overflow-hidden rounded-[2rem] grad-bg p-8 sm:p-12 text-white reveal">
            <div className="absolute -right-24 -top-24 w-80 h-80 rounded-full bg-white/15 blur-3xl" aria-hidden="true" />
            <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-8">
              <div className="max-w-xl">
                <h2 className="text-[1.9rem] sm:text-[2.4rem] font-bold leading-tight">Analyse your first scan now</h2>
                <p className="mt-3 text-white/80 text-[1.02rem]">No MRI at hand? The scan page has real held-out slices for every stage. One-click demo accounts, nothing to sign up for.</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link to={go} state={{ from: '/app/scan-analysis' }} className="btn btn-light text-base !px-6 !min-h-12">Analyse a scan<ArrowRight className="w-4 h-4" /></Link>
                <a href="#demo" className="btn btn-outline-light text-base !px-6 !min-h-12">Try the demo</a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--line)]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10 grid md:grid-cols-[1fr_auto] gap-8 text-sm text-muted">
          <div className="space-y-3 max-w-2xl">
            <Logo />
            <p className="pt-1">A UROP research project at SRM Institute of Science and Technology by Akarsh Nehra and Abhay Goyal. MRI data from the OASIS-1 study.</p>
            <p>EDRAS is not a medical device and does not give a diagnosis. Talk to a doctor about any concern.</p>
          </div>
          <a href={REPO} target="_blank" rel="noreferrer" className="btn btn-quiet btn-sm self-start"><Code2 className="w-4 h-4" />Source on GitHub</a>
        </div>
      </footer>
    </div>
  );
}
