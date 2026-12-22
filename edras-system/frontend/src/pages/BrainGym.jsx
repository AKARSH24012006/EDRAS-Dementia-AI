import { useEffect, useMemo, useRef, useState } from 'react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip } from 'recharts';
import { Hero, H2, Page } from '../components/ui';
import Block from '../components/Block';
import { useBrain } from '../lib/brain';
import { useLocalState, fmtDate } from '../lib/hooks';

const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
const shuffle = (a) => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };

/* Each test shows itself instead of an icon. */
const Words = () => <span className="relative block h-full w-full" aria-hidden="true">{['Mango', 'River', 'Lantern'].map((w, i) => <span key={w} className="gym-word display text-[2.2rem]" style={{ animationDelay: `${i * 2}s`, bottom: 0 }}>{w}</span>)}</span>;
const Clash = () => <span className="display text-[2.2rem] flex gap-4 items-end h-full" aria-hidden="true"><span style={{ color: '#2349c9' }}>Red</span><span style={{ color: '#c4143c' }}>Blue</span></span>;
const Trail = () => (
  <svg viewBox="0 0 160 64" className="h-full w-40" aria-hidden="true">
    <path d="M12 50 L52 16 L96 46 L146 12" fill="none" stroke="var(--w-a)" strokeWidth="2.5" pathLength="1" className="gym-draw" />
    {[[12, 50, '1'], [52, 16, 'A'], [96, 46, '2'], [146, 12, 'B']].map(([x, y, l]) => <g key={l}><circle cx={x} cy={y} r="11.5" fill="#fff" stroke="var(--w-ink)" strokeWidth="1.6" /><text x={x} y={y + 4.2} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--w-ink)">{l}</text></g>)}
  </svg>
);
const Pulse = () => <span className="flex items-end h-full" aria-hidden="true"><span className="gym-pulse w-14 h-14 rounded-full" /></span>;

const TESTS = [
  { id: 'recall', tone: 'violet', name: 'Word recall', Show: Words, skill: 'Memory', time: '1 minute', focus: 1, how: 'Memorise five words, then type as many as you remember.', where: 'Leans on the hippocampus, the part lit up now.' },
  { id: 'stroop', tone: 'sun', name: 'Colour clash', Show: Clash, skill: 'Attention', time: '1 minute', focus: 0, how: 'Pick the ink colour of each word, not what the word says.', where: 'Works the cortex, which holds back the obvious answer.' },
  { id: 'trails', tone: 'mint', name: 'Trail link', Show: Trail, skill: 'Planning', time: '1 minute', focus: 0, how: 'Tap 1, A, 2, B and so on, switching between numbers and letters.', where: 'Works the cortex, which keeps two lists going at once.' },
  { id: 'reaction', tone: 'sky', name: 'Quick tap', Show: Pulse, skill: 'Speed', time: '30 seconds', focus: -1, how: 'Tap as soon as the panel turns green. Five rounds.', where: 'Uses the whole network, from eye to fingertip.' },
];

/* ---------- Word recall ---------- */
const WORD_BANK = ['Mango', 'Temple', 'River', 'Violin', 'Pepper', 'Candle', 'Monsoon', 'Lantern', 'Saffron', 'Harbour', 'Tiger', 'Blanket', 'Kettle', 'Garden', 'Mirror', 'Rocket'];
function Recall({ onFinish }) {
  const words = useMemo(() => shuffle(WORD_BANK).slice(0, 5), []);
  const [phase, setPhase] = useState('learn');
  const [left, setLeft] = useState(12);
  const [count, setCount] = useState(100);
  const [answer, setAnswer] = useState('');
  useEffect(() => {
    if (phase !== 'learn') return;
    if (left <= 0) { setPhase('distract'); return; }
    const t = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(t);
  }, [left, phase]);
  if (phase === 'learn') return (
    <div className="text-center">
      <p className="text-dim text-lg mb-10">Remember these words. <span className="tnum text-ink font-semibold">{left}s</span> left.</p>
      <div className="flex flex-wrap justify-center gap-x-10 gap-y-4 display text-[2.6rem] sm:text-[4rem]">{words.map((w) => <span key={w}>{w}</span>)}</div>
      <button className="s-btn s-btn-line mt-12" onClick={() => setLeft(0)}>I’ve got them</button>
    </div>
  );
  if (phase === 'distract') return (
    <div className="text-center max-w-md mx-auto">
      <p className="text-dim text-lg">Clear your head first: keep taking away 7.</p>
      <p className="display text-[7rem] tnum my-8">{count}</p>
      <div className="flex justify-center gap-2">
        <button className="s-btn s-btn-main" onClick={() => (count - 7 < 65 ? setPhase('recall') : setCount(count - 7))}>Subtract 7</button>
        <button className="s-btn s-btn-text" onClick={() => setPhase('recall')}>Skip</button>
      </div>
    </div>
  );
  const submit = () => {
    const typed = answer.toLowerCase().split(/[\s,]+/).filter(Boolean);
    const hits = words.filter((w) => typed.includes(w.toLowerCase()));
    onFinish(hits.length * 20, `${hits.length} of 5 words`, { missed: words.filter((w) => !hits.includes(w)) });
  };
  return (
    <div className="max-w-md mx-auto">
      <label htmlFor="recall" className="block text-xl font-semibold mb-4">Type every word you remember</label>
      <textarea id="recall" autoFocus rows={3} className="field text-lg" value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Separate with spaces or commas" />
      <button className="s-btn s-btn-main mt-5 w-full" onClick={submit}>Check my answers</button>
    </div>
  );
}

/* ---------- Stroop ---------- */
const COLOURS = [['Red', '#ff5470'], ['Blue', '#5b8cff'], ['Green', '#23b981'], ['Yellow', '#e6ac14']];
function Stroop({ onFinish }) {
  const N = 12;
  const trials = useMemo(() => Array.from({ length: N }, () => {
    const w = Math.floor(Math.random() * 4); let ink = Math.floor(Math.random() * 4);
    if (Math.random() < 0.75) while (ink === w) ink = Math.floor(Math.random() * 4);
    return { word: COLOURS[w][0], ink };
  }), []);
  const [i, setI] = useState(0);
  const [log, setLog] = useState([]);
  const start = useRef(performance.now());
  useEffect(() => { start.current = performance.now(); }, [i]);
  const pick = (c) => {
    const entry = { ok: c === trials[i].ink, rt: performance.now() - start.current };
    const next = [...log, entry];
    if (i + 1 >= N) {
      const acc = next.filter((e) => e.ok).length / N;
      const rt = next.reduce((a, e) => a + e.rt, 0) / N;
      onFinish(Math.round(acc * 70 + clamp((1600 - rt) / 1000, 0, 1) * 30), `${Math.round(acc * 100)}% correct, ${Math.round(rt)} ms on average`);
    } else { setLog(next); setI(i + 1); }
  };
  const t = trials[i];
  return (
    <div className="text-center">
      <p className="text-dim text-lg"><span className="tnum">{i + 1} of {N}</span>. What colour is the ink?</p>
      <p className="display text-[5rem] sm:text-[8rem] my-12 select-none" style={{ color: COLOURS[t.ink][1] }}>{t.word}</p>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-xl mx-auto">
        {COLOURS.map(([n, hex], c) => (
          <button key={n} onClick={() => pick(c)} className="s-btn s-btn-line">
            <span className="w-4 h-4 rounded-full" style={{ background: hex }} />{n}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------- Trail making B ---------- */
function Trails({ onFinish }) {
  const seq = ['1', 'A', '2', 'B', '3', 'C', '4', 'D', '5', 'E'];
  const nodes = useMemo(() => {
    const placed = [];
    for (const label of seq) {
      let p, tries = 0;
      do { p = { x: 8 + Math.random() * 84, y: 10 + Math.random() * 80 }; tries++; }
      while (tries < 200 && placed.some((q) => Math.hypot(q.x - p.x, (q.y - p.y) * 0.6) < 14));
      placed.push({ ...p, label });
    }
    return placed;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [next, setNext] = useState(0);
  const [errors, setErrors] = useState(0);
  const [wrong, setWrong] = useState(null);
  const t0 = useRef(null);
  const tap = (idx) => {
    if (t0.current === null) t0.current = performance.now();
    if (idx === next) {
      if (next + 1 === seq.length) {
        const s = (performance.now() - t0.current) / 1000;
        onFinish(Math.round(clamp(((70 - s) / 55) * 100 - errors * 6)), `${s.toFixed(1)} seconds, ${errors} wrong taps`);
      } else setNext(next + 1);
    } else { setErrors(errors + 1); setWrong(idx); setTimeout(() => setWrong(null), 350); }
  };
  return (
    <div>
      <p className="text-center text-dim text-lg mb-5">Next is <b className="text-ink">{seq[next]}</b>. {errors ? `${errors} wrong tap${errors > 1 ? 's' : ''} so far.` : ''}</p>
      <div className="relative h-[24rem] overflow-hidden">
        <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 100">
          {nodes.slice(0, Math.max(0, next - 1)).map((n, i) => (
            <line key={i} x1={n.x} y1={n.y} x2={nodes[i + 1].x} y2={nodes[i + 1].y} stroke="var(--w-a)" strokeWidth={3} vectorEffect="non-scaling-stroke" />
          ))}
        </svg>
        {nodes.map((n, i) => (
          <button key={n.label} onClick={() => tap(i)} aria-label={`Node ${n.label}`}
            className={`absolute -translate-x-1/2 -translate-y-1/2 w-13 h-13 rounded-full font-bold text-lg grid place-items-center border-2 transition-colors
              ${i < next ? 'bg-ink text-[var(--w-btn-ink)] border-ink' : wrong === i ? 'bg-solid border-bad text-bad' : 'bg-solid border-line hover:border-ink'}`}
            style={{ left: `${n.x}%`, top: `${n.y}%` }}>{n.label}</button>
        ))}
      </div>
    </div>
  );
}

/* ---------- Reaction ---------- */
function Reaction({ onFinish }) {
  const [state, setState] = useState('wait');
  const [times, setTimes] = useState([]);
  const [msg, setMsg] = useState('');
  const timer = useRef(); const go = useRef(0);
  const arm = () => {
    setState('wait'); setMsg('');
    timer.current = setTimeout(() => { go.current = performance.now(); setState('go'); }, 1200 + Math.random() * 2200);
  };
  useEffect(() => { arm(); return () => clearTimeout(timer.current); }, []);
  const tap = () => {
    if (state === 'wait') { clearTimeout(timer.current); setMsg('Too early. Wait for green.'); setTimeout(arm, 900); return; }
    if (state !== 'go') return;
    const rt = performance.now() - go.current;
    const next = [...times, rt];
    setTimes(next); setState('done');
    if (next.length >= 5) {
      const avg = next.reduce((a, b) => a + b, 0) / next.length;
      setTimeout(() => onFinish(Math.round(clamp(((560 - avg) / 300) * 100)), `${Math.round(avg)} ms average`), 400);
    } else setTimeout(arm, 700);
  };
  return (
    <button onClick={tap} className="w-full h-[24rem] rounded-[2rem] grid place-items-center text-center" style={state === 'go' ? { background: '#3dffb5', color: '#06281b' } : { background: 'var(--w-faint)' }}>
      <span>
        <span className="block display text-[3rem] sm:text-[4.5rem]">{state === 'go' ? 'Tap!' : msg || (state === 'done' ? `${Math.round(times[times.length - 1])} ms` : 'Wait for green…')}</span>
        <span className="block text-lg mt-4">Round {Math.min(times.length + 1, 5)} of 5</span>
      </span>
    </button>
  );
}

const RUNNERS = { recall: Recall, stroop: Stroop, trails: Trails, reaction: Reaction };

export default function BrainGym() {
  const [history, setHistory] = useLocalState('edras_gym', []);
  const [active, setActive] = useState(null);
  const [hover, setHover] = useState(null);
  const [runKey, setRunKey] = useState(0);
  const [done, setDone] = useState(null);
  const top = useRef(null);

  const latest = Object.fromEntries(TESTS.map((t) => [t.id, [...history].reverse().find((h) => h.test === t.id)]));
  const scored = Object.values(latest).filter(Boolean);
  const composite = scored.length ? Math.round(scored.reduce((a, h) => a + h.score, 0) / scored.length) : null;
  const daily = useMemo(() => {
    const byDay = {};
    history.forEach((h) => { const d = h.date.slice(0, 10); (byDay[d] ||= []).push(h.score); });
    return Object.entries(byDay).sort().map(([d, arr]) => ({ day: fmtDate(d, { day: 'numeric', month: 'short' }), score: Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) }));
  }, [history]);

  const test = TESTS.find((t) => t.id === active);
  const lit = test || TESTS.find((t) => t.id === hover);
  // While a test runs, the brain steps back so nothing competes with it.
  useBrain(active && !done ? { opacity: 0 } : { alive: 0, focus: lit ? lit.focus : -1, spin: lit ? 0.004 : 0.002 }, active && !done ? { opacity: 0 } : { alive: 0 });

  const start = (id) => { setActive(id); setDone(null); setRunKey((k) => k + 1); window.scrollTo({ top: 0 }); requestAnimationFrame(() => top.current?.focus({ preventScroll: true })); };
  const leave = () => { setActive(null); setDone(null); };
  const finish = (score, detail, extra) => {
    const entry = { test: active, score: clamp(score), detail, date: new Date().toISOString() };
    setHistory((h) => [...h, entry].slice(-200)); setDone({ ...entry, extra });
  };
  const prev = done && [...history].slice(0, -1).reverse().find((h) => h.test === done.test);
  const Runner = active && RUNNERS[active];

  if (active) return (
    <Page className="pt-10 lg:pt-16 min-h-[75vh]">
      <div ref={top} tabIndex={-1} className="outline-none flex items-start justify-between gap-6">
        <div><h1 className="display text-[2.4rem] sm:text-[3.4rem]">{test.name}</h1><p className="mt-3 text-dim text-lg max-w-[34rem]">{done ? test.where : test.how}</p></div>
        <button onClick={leave} className="s-btn s-btn-line s-btn-sm shrink-0">All tests</button>
      </div>
      {!done ? <div key={runKey} className="mt-14 max-w-4xl mx-auto"><Runner onFinish={finish} /></div> : (
        <div className="mt-16 rise" aria-live="polite">
          <p className="display text-[9rem] sm:text-[13rem] tnum"><span className="spectrum-text">{done.score}</span></p>
          <p className="text-2xl font-semibold mt-2">{prev ? (done.score > prev.score ? `Up ${done.score - prev.score} from last time.` : done.score < prev.score ? `Down ${prev.score - done.score} from last time. One result means little; the trend matters.` : 'Same as last time.') : 'That is your baseline.'}</p>
          <p className="mt-2 text-dim text-lg">{done.detail}{done.extra?.missed?.length ? `. You missed ${done.extra.missed.join(', ')}.` : ''}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <button className="s-btn s-btn-main" onClick={() => start(TESTS[(TESTS.findIndex((t) => t.id === active) + 1) % TESTS.length].id)}>Next test</button>
            <button className="s-btn s-btn-line" onClick={() => start(active)}>Try again</button>
          </div>
        </div>
      )}
    </Page>
  );

  return (
    <>
      <Hero calm title="Four minutes for your mind." actions={<button className="s-btn s-btn-main" onClick={() => start(TESTS.find((t) => !latest[t.id])?.id || 'recall')}>{composite === null ? 'Start with word recall' : 'Take the next test'}</button>}>
        Four short tests, modelled on the ones clinics use. Take them each week. How your score moves matters more than any single result.
      </Hero>

      <Page className="py-8">
        <ul className="grid sm:grid-cols-2 xl:grid-cols-4 gap-x-6 gap-y-10">
          {TESTS.map((t) => (
            <li key={t.id}>
              <Block tone={t.tone} onClick={() => start(t.id)} onMouseEnter={() => setHover(t.id)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(t.id)} onBlur={() => setHover(null)} className="min-h-[21rem]">
                <span className="block h-16"><t.Show /></span>
                <span className="mt-9 flex items-baseline justify-between"><span className="text-2xl font-semibold tracking-tight">{t.name}</span>{latest[t.id] && <span className="tnum text-2xl font-semibold" aria-label={`Last score ${latest[t.id].score}`}>{latest[t.id].score}</span>}</span>
                <span className="block mt-2 text-dim">{t.how}</span>
                <span className="block mt-auto pt-6 font-semibold">{t.skill}, {t.time}</span>
              </Block>
            </li>
          ))}
        </ul>
      </Page>

      <Page className="py-14 grid lg:grid-cols-[1fr_1.6fr] gap-x-20 gap-y-10">
        <div>
          <H2 calm>Your trend</H2>
          {composite !== null ? <><p className="display text-[7rem] tnum mt-6"><span className="spectrum-text">{composite}</span></p><p className="text-dim mt-1">Average of your latest {scored.length === 1 ? 'test' : `${scored.length} tests`}, out of 100.</p></>
            : <p className="lede mt-5">Finish a test and your score appears here. After two different days you'll see a line.</p>}
          {history.length > 0 && <button className="s-btn s-btn-text s-btn-sm mt-4 !px-0" onClick={() => window.confirm('Clear all Brain Gym results from this browser?') && setHistory([])}>Clear results</button>}
        </div>
        {daily.length > 1 ? (
          <div className="h-72" role="img" aria-label={`Daily average from ${daily[0].score} to ${daily[daily.length - 1].score}`}>
            <ResponsiveContainer>
              <LineChart data={daily} margin={{ left: -20, right: 12, top: 12 }}>
                <XAxis dataKey="day" tick={{ fill: 'var(--w-dim)', fontSize: 13 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} ticks={[0, 50, 100]} tick={{ fill: 'var(--w-dim)', fontSize: 13 }} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ stroke: 'var(--w-faint)' }} contentStyle={{ background: 'var(--w-solid)', border: '1px solid var(--w-faint)', borderRadius: 16, color: 'var(--w-ink)' }} />
                <Line type="monotone" dataKey="score" name="Score" stroke="var(--w-a)" strokeWidth={3} dot={{ r: 5, fill: 'var(--w-bg)', strokeWidth: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : history.length > 0 && (
          <ul className="rows self-start">{[...history].reverse().slice(0, 6).map((h, i) => <li key={i} className="py-4 grid grid-cols-[1fr_auto] sm:grid-cols-[1fr_1.4fr_auto] gap-x-6"><span className="font-semibold">{TESTS.find((t) => t.id === h.test)?.name}</span><span className="text-dim max-sm:row-start-2">{h.detail}</span><b className="tnum">{h.score}</b></li>)}</ul>
        )}
      </Page>
    </>
  );
}
