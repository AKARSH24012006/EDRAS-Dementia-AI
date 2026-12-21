import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, X as Cross, Puzzle, Leaf, MessageCircle, HeartHandshake, Sun, Moon, Code2, Loader2, Play } from 'lucide-react';
import Logo from '../components/Logo';
import { ProbBars, StageTag } from '../components/ui';
import { SAMPLE_SCANS, MODEL_FACTS, stageMeta } from '../lib/stages';
import { http, useBackendMode } from '../lib/backend';

const REPO = 'https://github.com/AKARSH24012006/EDRAS-Dementia-AI';

function Hero({ signedIn, appHome }) {
  const mode = useBackendMode();
  const [sel, setSel] = useState(SAMPLE_SCANS[1]);
  const [live, setLive] = useState({}); // id -> { predicted, probs }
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
      setErr(e?.response ? 'The server could not analyse this scan just now.' : 'The server is asleep or offline. The recorded result is shown instead.');
    } finally { setRunning(false); }
  };

  return (
    <section className="px-5 sm:px-8 pt-10 sm:pt-16 pb-16 max-w-[76rem] mx-auto grid lg:grid-cols-[1fr_1.15fr] gap-10 lg:gap-14 items-center">
      <div>
        <h1 className="display text-[2.6rem] sm:text-[3.4rem] lg:text-[3.9rem] leading-[1.02] text-ink">
          Dementia stage from a brain MRI, with the uncertainty left in.
        </h1>
        <p className="mt-6 text-[1.08rem] leading-relaxed text-ink-soft max-w-[34rem]">
          Upload one or more axial slices. EDRAS estimates where the scan sits on the clinical dementia rating scale and shows how sure it is.
          It was tested on {MODEL_FACTS.testPatients} patients it never saw during training.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to={signedIn ? '/app/scan-analysis' : '/signin'} state={{ from: '/app/scan-analysis' }} className="btn btn-primary text-base px-5">Analyse a scan</Link>
          <a href="#accuracy" className="btn btn-quiet text-base px-5">How accurate is it?</a>
        </div>
        {signedIn && <p className="mt-4 text-sm text-muted">You're signed in. <Link className="text-violet font-semibold underline-offset-4 hover:underline" to={appHome}>Open your workspace</Link></p>}
      </div>

      {/* Figure 1: the lightbox */}
      <figure className="m-0">
        <div className="lightbox p-3 sm:p-4 shadow-[var(--shadow-2)]">
          <div className="grid sm:grid-cols-[1.35fr_1fr] gap-4">
            <div className="relative rounded-lg overflow-hidden bg-black aspect-[2/1] sm:aspect-auto sm:min-h-[15rem] grid place-items-center">
              <img key={sel.id} src={sel.file} alt={`Axial MRI slice from patient ${sel.patient}`} className="w-full h-full object-contain scale-[1.35] sm:scale-[1.3] rise" width="496" height="248" />
              {running && <div className="sweep" aria-hidden="true" />}
              <span className="absolute left-2.5 top-2 text-[0.72rem] text-white/60 tnum">{sel.patient} · axial T1</span>
            </div>
            <div className="px-1 sm:pr-2 py-1 flex flex-col">
              <p className="text-white/60 text-sm">Model's estimate</p>
              <p className="display text-[1.9rem] leading-tight text-white mt-0.5">{stageMeta(res.predicted).short}</p>
              <div className="mt-4"><ProbBars key={sel.id + isLive} probs={res.probs} predicted={res.predicted} dark compact /></div>
              <button onClick={runLive} disabled={running || isLive} className="mt-4 self-start inline-flex items-center gap-2 text-sm font-semibold text-[#cdbdf7] hover:text-white disabled:opacity-60 disabled:cursor-default cursor-pointer min-h-10">
                {running ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                {isLive ? 'Live result from the server' : running ? (mode === 'live' ? 'Reading the scan…' : 'Waking the server (up to a minute)…') : 'Run it on the live model'}
              </button>
            </div>
          </div>
          {/* film strip */}
          <div className="mt-4 grid grid-cols-4 gap-2" role="radiogroup" aria-label="Choose a sample scan">
            {SAMPLE_SCANS.map((s) => {
              const r = live[s.id] || s.recorded;
              const on = s.id === sel.id;
              return (
                <button key={s.id} role="radio" aria-checked={on} onClick={() => { setSel(s); setErr(''); }}
                  className={`group text-left rounded-md overflow-hidden border cursor-pointer transition-colors ${on ? 'border-[#b39cf0]' : 'border-white/15 hover:border-white/40'}`}>
                  <img src={s.file} alt="" className="w-full aspect-[2/1] object-cover bg-black" loading="lazy" width="496" height="248" />
                  <span className={`flex items-center justify-between gap-1 px-1.5 py-1 text-[0.7rem] ${on ? 'text-white' : 'text-white/60'}`}>
                    <span className="truncate"><span className="sm:hidden">{stageMeta(s.truth).cdr}</span><span className="hidden sm:inline">{stageMeta(s.truth).short}</span></span>
                    {r.predicted === s.truth ? <Check className="w-3.5 h-3.5 text-[#6cc4a1] shrink-0" aria-label="model agreed" /> : <Cross className="w-3.5 h-3.5 text-[#f0767d] shrink-0" aria-label="model disagreed" />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        <figcaption className="mt-3 text-sm text-ink-soft leading-relaxed max-w-[40rem]">
          <span className="font-semibold text-ink">Figure 1.</span>{' '}
          Patient {sel.patient}, held out from training. Clinical label: <span className="font-semibold">{stageMeta(sel.truth).short}</span> ({stageMeta(sel.truth).cdr}).
          The model says <span className="font-semibold">{stageMeta(res.predicted).short}</span>{conf !== null && <> at {conf}%</>}, {right ? 'which matches.' : 'which is wrong.'}{' '}
          {isLive ? 'Computed just now on the live server.' : 'Recorded output of the trained model.'}
          {err && <span className="block text-st3 mt-1" role="status">{err}</span>}
        </figcaption>
      </figure>
    </section>
  );
}

const STEPS = [
  ['Upload slices', 'Add one to eight axial T1 slices from the same scan as JPG or PNG. More slices give a steadier answer.'],
  ['The model reads each slice', 'A convolutional network fine-tuned on the OASIS-1 study scores every slice for four stages, then averages them.'],
  ['You get a report', 'Stage probabilities, a confidence warning when the slices disagree, and a printable summary to take to a clinician.'],
];

const TOOLS = [
  [Puzzle, 'Brain Gym', 'Four short memory and attention tests, modelled on clinical screens. Repeat them to see your own trend.'],
  [Leaf, 'Risk plan', 'The 14 modifiable risk factors from the 2024 Lancet Commission, turned into a personal checklist.'],
  [MessageCircle, 'Assistant', 'Ask about stages, scans or results in plain language, by typing or by voice.'],
  [HeartHandshake, 'Patient space', 'Patients keep their reports in one place and join video visits with their clinician.'],
];

export default function Landing({ signedIn, appHome, theme, toggleTheme }) {
  return (
    <div className="min-h-screen bg-paper">
      <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 btn btn-primary">Skip to content</a>
      <header className="sticky top-0 z-40 bg-paper/90 backdrop-blur border-b border-line">
        <div className="max-w-[76rem] mx-auto px-5 sm:px-8 h-16 flex items-center gap-6">
          <Link to="/" aria-label="EDRAS home"><Logo /></Link>
          <nav aria-label="Page sections" className="hidden md:flex items-center gap-6 text-[0.95rem] text-ink-soft">
            <a href="#how" className="hover:text-ink">How it works</a>
            <a href="#accuracy" className="hover:text-ink">Accuracy</a>
            <a href="#tools" className="hover:text-ink">Tools</a>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <button onClick={toggleTheme} className="btn btn-ghost !px-2.5" aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}>
              {theme === 'dark' ? <Sun className="w-[1.15rem] h-[1.15rem]" /> : <Moon className="w-[1.15rem] h-[1.15rem]" />}
            </button>
            {signedIn
              ? <Link to={appHome} className="btn btn-primary btn-sm sm:!min-h-11 sm:!px-4">Open app</Link>
              : <Link to="/signin" className="btn btn-quiet btn-sm sm:!min-h-11 sm:!px-4">Sign in</Link>}
          </div>
        </div>
      </header>

      <main id="content">
        <Hero signedIn={signedIn} appHome={appHome} />

        <section id="how" className="border-t border-line bg-surface scroll-mt-16">
          <div className="max-w-[76rem] mx-auto px-5 sm:px-8 py-16 grid lg:grid-cols-[0.8fr_2fr] gap-10">
            <h2 className="display text-[2rem] leading-tight text-ink">How it works</h2>
            <ol className="grid md:grid-cols-3 gap-8">
              {STEPS.map(([t, d], i) => (
                <li key={t} className="border-t-2 border-ink pt-4">
                  <span className="display text-[2rem] leading-none text-violet tnum">{i + 1}</span>
                  <h3 className="mt-3 font-semibold text-ink text-[1.05rem]">{t}</h3>
                  <p className="mt-2 text-ink-soft text-[0.97rem] leading-relaxed">{d}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="accuracy" className="border-t border-line scroll-mt-16">
          <div className="max-w-[76rem] mx-auto px-5 sm:px-8 py-16 grid lg:grid-cols-[0.8fr_2fr] gap-10">
            <div>
              <h2 className="display text-[2rem] leading-tight text-ink">How accurate it is</h2>
              <p className="mt-4 text-ink-soft leading-relaxed">
                Scored once on {MODEL_FACTS.testPatients} patients kept apart from training, so no patient appears in both sets.
              </p>
            </div>
            <div className="grid md:grid-cols-[1fr_1.1fr] gap-8 items-start">
              <div className="sheet p-6">
                <p className="display text-[3.6rem] leading-none text-ink tnum">{MODEL_FACTS.scanAccuracy}%</p>
                <p className="mt-2 text-ink-soft">of scans placed in the right stage, averaging all slices of each scan. Single slices: {MODEL_FACTS.sliceAccuracy}%.</p>
                <p className="mt-5 text-sm text-muted leading-relaxed">
                  Model: {MODEL_FACTS.name}. Trained on {MODEL_FACTS.trainPatients} patients from the public OASIS-1 study.
                </p>
              </div>
              <figure className="m-0">
                <table className="w-full text-[0.95rem]">
                  <caption className="text-left text-sm text-ink-soft mb-3"><span className="font-semibold text-ink">Table 1.</span> How often each stage is recognised, and how many patients of that stage the model learned from.</caption>
                  <thead>
                    <tr className="text-left text-muted text-sm border-b border-line">
                      <th scope="col" className="font-medium py-2">Stage</th>
                      <th scope="col" className="font-medium py-2 w-[42%]">Recognised</th>
                      <th scope="col" className="font-medium py-2 text-right">Patients</th>
                    </tr>
                  </thead>
                  <tbody>
                    {MODEL_FACTS.recall.map(([s, r], i) => (
                      <tr key={s} className="border-b border-line">
                        <th scope="row" className="py-3 text-left font-normal"><StageTag stage={s} size="sm" /></th>
                        <td className="py-3">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-2 rounded-full bg-surface-2 border border-line overflow-hidden"><div className={`h-full ${stageMeta(s).fill}`} style={{ width: `${Math.max(r, 1)}%` }} /></div>
                            <span className="tnum w-10 text-right font-semibold text-ink">{r}%</span>
                          </div>
                        </td>
                        <td className="py-3 text-right tnum text-ink-soft">{MODEL_FACTS.cohort[i]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="mt-4 text-sm text-ink-soft leading-relaxed">
                  It is reliable at telling healthy scans from impaired ones, weaker at separating very mild from mild, and cannot yet detect moderate dementia: only two such patients exist in the data. More data, not more training time, is what will fix that.
                </p>
              </figure>
            </div>
          </div>
        </section>

        <section id="tools" className="border-t border-line bg-surface scroll-mt-16">
          <div className="max-w-[76rem] mx-auto px-5 sm:px-8 py-16 grid lg:grid-cols-[0.8fr_2fr] gap-10">
            <div>
              <h2 className="display text-[2rem] leading-tight text-ink">Beyond the scan</h2>
              <p className="mt-4 text-ink-soft leading-relaxed">A scan is one signal. These tools cover the rest of the picture.</p>
            </div>
            <ul className="grid sm:grid-cols-2 gap-x-10 gap-y-8">
              {TOOLS.map(([Icon, t, d]) => (
                <li key={t} className="flex gap-4">
                  <Icon className="w-6 h-6 text-violet shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <h3 className="font-semibold text-ink">{t}</h3>
                    <p className="mt-1 text-ink-soft leading-relaxed text-[0.97rem]">{d}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="border-t border-line">
          <div className="max-w-[76rem] mx-auto px-5 sm:px-8 py-16 flex flex-col md:flex-row md:items-end justify-between gap-8">
            <div className="max-w-xl">
              <h2 className="display text-[2rem] leading-tight text-ink">Try it with a sample scan</h2>
              <p className="mt-3 text-ink-soft leading-relaxed">No MRI at hand? The scan page includes held-out OASIS slices for every stage. Sign in with a demo account in one click.</p>
            </div>
            <Link to={signedIn ? '/app/scan-analysis' : '/signin'} state={{ from: '/app/scan-analysis' }} className="btn btn-primary text-base px-5 self-start md:self-auto">Analyse a scan</Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-surface">
        <div className="max-w-[76rem] mx-auto px-5 sm:px-8 py-10 grid md:grid-cols-[1fr_auto] gap-6 text-sm text-ink-soft">
          <div className="space-y-2 max-w-2xl">
            <Logo />
            <p className="pt-2">A UROP research project at SRM Institute of Science and Technology by Akarsh Nehra and Abhay Goyal. MRI data from the OASIS-1 study.</p>
            <p>EDRAS is not a medical device and does not give a diagnosis. Talk to a doctor about any concern.</p>
          </div>
          <a href={REPO} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 self-start font-semibold text-ink hover:text-violet min-h-10"><Code2 className="w-4 h-4" />Source on GitHub</a>
        </div>
      </footer>
    </div>
  );
}

