import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { ScanLine, Users, ArrowRight, Info, Activity, AlertTriangle, Gauge, ShieldCheck, TrendingUp, Brain } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { http, useBackendMode } from '../lib/backend';
import { StageTag, Empty, Ring } from '../components/ui';
import { STAGES, stageMeta, normaliseStage, MODEL_FACTS } from '../lib/stages';
import { relTime, initials } from '../lib/hooks';

const NeuroBrain = lazy(() => import('../components/NeuroBrain'));

const SAMPLE_STATS = {
  total_scans_analyzed: 148, high_risk_count: 32, avg_dementia_risk_index: 34.2, model_accuracy: null, model_name: '',
  stage_distribution: [{ name: 'Non Demented', count: 74 }, { name: 'Very Mild Dementia', count: 42 }, { name: 'Mild Dementia', count: 24 }, { name: 'Moderate Dementia', count: 8 }],
};
const day = (n) => new Date(Date.now() - n * 864e5).toISOString();
const SAMPLE_SCANS = [
  { id: 101, patient_name: 'Eleanor Vance', patient_age: 74, gender: 'Female', predicted_stage: 'Mild Dementia', dementia_risk_score: 61.5, confidence_interval: 66.9, scan_date: day(0.2) },
  { id: 102, patient_name: 'Arthur Pendelton', patient_age: 68, gender: 'Male', predicted_stage: 'Non Demented', dementia_risk_score: 8.2, confidence_interval: 88.1, scan_date: day(1.1) },
  { id: 103, patient_name: 'Margaret Hale', patient_age: 81, gender: 'Female', predicted_stage: 'Very Mild Dementia', dementia_risk_score: 34.9, confidence_interval: 86.1, scan_date: day(2.4) },
  { id: 104, patient_name: 'Robert Thorne', patient_age: 79, gender: 'Male', predicted_stage: 'Mild Dementia', dementia_risk_score: 53.9, confidence_interval: 47.8, scan_date: day(4) },
  { id: 105, patient_name: 'Clara Oswald', patient_age: 71, gender: 'Female', predicted_stage: 'Non Demented', dementia_risk_score: 11.8, confidence_interval: 79.3, scan_date: day(6.5) },
  { id: 106, patient_name: 'Henry Walsh', patient_age: 77, gender: 'Male', predicted_stage: 'Very Mild Dementia', dementia_risk_score: 38.0, confidence_interval: 71.0, scan_date: day(6.9) },
];

const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };

function Donut({ counts, total }) {
  const R = 54, C = 2 * Math.PI * R;
  let acc = 0;
  return (
    <div className="relative w-[9.5rem] h-[9.5rem] shrink-0">
      <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90" role="img" aria-label={STAGES.map((s) => `${stageMeta(s).short} ${counts[s]}`).join(', ')}>
        <circle cx="70" cy="70" r={R} fill="none" stroke="rgba(100,116,139,.14)" strokeWidth="16" />
        {total > 0 && STAGES.map((s) => {
          const frac = counts[s] / total; const len = Math.max(0, frac * C - 3);
          const el = counts[s] > 0 ? <circle key={s} cx="70" cy="70" r={R} fill="none" stroke={stageMeta(s).hex} strokeWidth="16" strokeLinecap="round" strokeDasharray={`${len} ${C}`} strokeDashoffset={-acc * C} /> : null;
          acc += frac; return el;
        })}
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div><p className="font-display text-2xl font-bold text-ink tnum">{total}</p><p className="text-[0.7rem] text-muted">scans</p></div>
      </div>
    </div>
  );
}

export default function Dashboard({ setActiveTab, user, theme }) {
  const mode = useBackendMode();
  const [stats, setStats] = useState(null);
  const [scans, setScans] = useState(null);

  useEffect(() => {
    let alive = true;
    http.get('/api/assessments/dashboard-stats').then((r) => alive && setStats(r.data)).catch(() => alive && setStats(SAMPLE_STATS));
    http.get('/api/assessments/scans').then((r) => alive && setScans(r.data || [])).catch(() => alive && setScans(SAMPLE_SCANS));
    return () => { alive = false; };
  }, [mode]);

  const usingSample = stats === SAMPLE_STATS || scans === SAMPLE_SCANS;
  const dist = useMemo(() => {
    const counts = Object.fromEntries(STAGES.map((s) => [s, 0]));
    (stats?.stage_distribution || []).forEach((d) => { const s = normaliseStage(d.name); if (s) counts[s] += d.count; });
    return { counts, total: Object.values(counts).reduce((a, b) => a + b, 0) };
  }, [stats]);

  const activity = useMemo(() => [...Array(14)].map((_, i) => {
    const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (13 - i));
    const list = (scans || []).filter((s) => { const t = new Date(s.scan_date); t.setHours(0, 0, 0, 0); return t.getTime() === d.getTime(); });
    return { day: d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }), scans: list.length, flagged: list.filter((s) => stageMeta(s.predicted_stage).i >= 2).length };
  }), [scans]);
  const weekTotal = activity.reduce((a, w) => a + w.scans, 0);

  const recent = (scans || []).slice().sort((a, b) => (b.scan_date || '').localeCompare(a.scan_date || '')).slice(0, 7);
  const full = user?.full_name || '';
  const parts = full.replace(/^Dr\.?\s*/i, '').split(' ').filter(Boolean);
  const callName = /^Dr\.?\s/i.test(full) ? `Dr. ${parts[parts.length - 1] || ''}` : parts[0] || '';
  const acc = stats?.model_accuracy ?? MODEL_FACTS.scanAccuracy;
  const avg = stats?.avg_dementia_risk_index ?? 0;
  const dark = theme === 'dark';

  const tiles = [
    [ScanLine, '', 'Scans analysed', stats?.total_scans_analyzed ?? '–', 'all time'],
    [AlertTriangle, 'amber', 'Flagged for review', stats?.high_risk_count ?? '–', 'mild or worse'],
    [Gauge, 'violet', 'Average risk index', stats ? avg : '–', 'out of 100'],
    [ShieldCheck, 'green', 'Model accuracy', `${acc}%`, `${MODEL_FACTS.testPatients} unseen patients`],
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* welcome banner */}
      <section className="holo holo-grid overflow-hidden rise">
        <div className="grid lg:grid-cols-[1.4fr_1fr] items-center">
          <div className="p-6 sm:p-9">
            <span className="chip chip-dark"><Brain className="w-3.5 h-3.5 text-cyan-300" />Clinical workspace</span>
            <h1 className="mt-4 text-[2rem] sm:text-[2.5rem] font-bold leading-tight text-white">{greeting()}{callName ? `, ${callName}` : ''}</h1>
            <p className="mt-2 text-white/65">{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })} · {weekTotal} scan{weekTotal === 1 ? '' : 's'} in the last two weeks</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button onClick={() => setActiveTab('scan-analysis')} className="btn btn-light"><ScanLine className="w-4 h-4" />Analyse a new scan</button>
              <button onClick={() => setActiveTab('patients')} className="btn btn-outline-light"><Users className="w-4 h-4" />Patients</button>
            </div>
          </div>
          <div className="relative h-56 lg:h-64 hidden sm:block [&_canvas]:translate-y-3">
            <Suspense fallback={null}><NeuroBrain risk={avg} className="absolute inset-0" zoom={1.15} /></Suspense>
            <div className="absolute right-6 top-5 text-right">
              <p className="text-[0.7rem] text-white/60">Average risk shown on the model</p>
              <p className="font-display text-xl font-bold text-white tnum">{stats ? avg : '–'} / 100</p>
            </div>
          </div>
        </div>
      </section>

      {usingSample && <p className="flex items-center gap-2 text-sm text-muted"><Info className="w-4 h-4 text-primary" />Showing sample data until the server responds.</p>}

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Key figures">
        {tiles.map(([Icon, tone, label, value, note], i) => (
          <div key={label} className="glass med-card p-5 rise" style={{ animationDelay: `${60 + i * 50}ms` }}>
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-medium text-muted">{label}</p>
              <span className={`icon-tile !w-10 !h-10 !rounded-xl ${tone}`}><Icon className="w-[1.1rem] h-[1.1rem]" aria-hidden="true" /></span>
            </div>
            <p className="mt-3 font-display text-[2.1rem] font-bold leading-none text-ink tnum">{value}</p>
            <p className="mt-2 text-xs text-muted">{note}</p>
          </div>
        ))}
      </section>

      <div className="grid lg:grid-cols-3 gap-6">
        <section className="glass p-5 sm:p-6 lg:col-span-2" aria-labelledby="act-h">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3"><span className="icon-tile !w-9 !h-9 !rounded-xl"><Activity className="w-4 h-4" /></span><h2 id="act-h" className="font-semibold text-ink">Scan activity</h2></div>
            <span className="text-sm text-muted">Last 14 days</span>
          </div>
          <div className="h-56 mt-4 -ml-3" role="img" aria-label={`${weekTotal} scans in the last 14 days`}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={activity} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="gScans" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#3b82f6" stopOpacity={0.45} /><stop offset="100%" stopColor="#3b82f6" stopOpacity={0} /></linearGradient>
                  <linearGradient id="gFlag" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#f59e0b" stopOpacity={0.4} /><stop offset="100%" stopColor="#f59e0b" stopOpacity={0} /></linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke={dark ? 'rgba(148,163,184,.12)' : 'rgba(148,163,184,.25)'} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: dark ? '#94a3b8' : '#5b6b82' }} tickLine={false} axisLine={false} interval={2} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: dark ? '#94a3b8' : '#5b6b82' }} tickLine={false} axisLine={false} width={32} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid rgba(148,163,184,.3)', background: dark ? '#0f172a' : '#fff', fontSize: 12 }} />
                <Area type="monotone" dataKey="scans" name="Scans" stroke="#3b82f6" strokeWidth={2.5} fill="url(#gScans)" />
                <Area type="monotone" dataKey="flagged" name="Mild or worse" stroke="#f59e0b" strokeWidth={2} fill="url(#gFlag)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="flex gap-5 text-xs text-muted mt-1"><span className="flex items-center gap-1.5"><span className="w-3 h-1 rounded bg-blue-500" />All scans</span><span className="flex items-center gap-1.5"><span className="w-3 h-1 rounded bg-amber-500" />Mild or worse</span></div>
        </section>

        <section className="glass p-5 sm:p-6" aria-labelledby="mix-h">
          <div className="flex items-center gap-3"><span className="icon-tile violet !w-9 !h-9 !rounded-xl"><TrendingUp className="w-4 h-4" /></span><h2 id="mix-h" className="font-semibold text-ink">Stage mix</h2></div>
          <div className="mt-5 flex items-center gap-5">
            <Donut counts={dist.counts} total={dist.total} />
            <ul className="space-y-2.5 flex-1 min-w-0">
              {STAGES.map((s) => (
                <li key={s} className="flex items-center justify-between gap-2 text-sm">
                  <span className="flex items-center gap-2 text-ink-2 truncate"><span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: stageMeta(s).hex }} />{stageMeta(s).short}</span>
                  <span className="tnum font-semibold text-ink">{dist.total ? Math.round((dist.counts[s] / dist.total) * 100) : 0}%</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      <div className="grid lg:grid-cols-3 gap-6 items-start">
        <section className="glass overflow-hidden lg:col-span-2" aria-labelledby="recent-h">
          <div className="flex items-center justify-between gap-3 px-5 sm:px-6 pt-5 pb-4">
            <div className="flex items-center gap-3"><span className="icon-tile !w-9 !h-9 !rounded-xl"><ScanLine className="w-4 h-4" /></span><h2 id="recent-h" className="font-semibold text-ink">Recent scans</h2></div>
            <button onClick={() => setActiveTab('scan-analysis')} className="text-sm font-semibold text-primary inline-flex items-center gap-1 min-h-9 cursor-pointer hover:underline underline-offset-4">New scan<ArrowRight className="w-3.5 h-3.5" /></button>
          </div>
          {!scans ? (
            <div className="px-6 pb-6 space-y-3">{[0, 1, 2, 3].map((i) => <div key={i} className="h-12 rounded-xl bg-slate-400/15 animate-pulse" />)}</div>
          ) : recent.length === 0 ? (
            <Empty icon={ScanLine} title="No scans yet" action={<button onClick={() => setActiveTab('scan-analysis')} className="btn btn-primary">Analyse the first scan</button>}>Scans you analyse appear here with their estimated stage.</Empty>
          ) : (
            <ul className="px-3 pb-3">
              {recent.map((s) => (
                <li key={s.id} className="flex items-center gap-3 sm:gap-4 px-3 py-3 rounded-xl hover:bg-blue-500/5">
                  <span className="w-10 h-10 rounded-xl grad-bg text-white grid place-items-center text-xs font-bold shrink-0">{initials(s.patient_name)}</span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-ink truncate">{s.patient_name}</p>
                    <p className="text-xs text-muted">{[s.patient_age && `${s.patient_age} yrs`, s.gender, s.scan_date && relTime(s.scan_date)].filter(Boolean).join(' · ')}</p>
                  </div>
                  <div className="hidden sm:block w-28">
                    <div className="flex justify-between text-[0.7rem] text-muted"><span>Confidence</span><span className="tnum font-semibold text-ink-2">{s.confidence_interval != null ? `${Math.round(s.confidence_interval)}%` : '–'}</span></div>
                    <div className="mt-1 h-1.5 rounded-full bg-slate-500/12 overflow-hidden"><div className="h-full rounded-full grad-bg" style={{ width: `${s.confidence_interval || 0}%` }} /></div>
                  </div>
                  <StageTag stage={s.predicted_stage} size="sm" />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="glass p-5 sm:p-6" aria-labelledby="model-h">
          <div className="flex items-center gap-3"><span className="icon-tile green !w-9 !h-9 !rounded-xl"><ShieldCheck className="w-4 h-4" /></span><h2 id="model-h" className="font-semibold text-ink">The AI model</h2></div>
          <div className="mt-5 flex items-center gap-4">
            <Ring value={acc} size={104} stroke={9} label={`${acc}%`} sub="accuracy" />
            <p className="text-sm text-muted leading-relaxed">{stats?.model_name || 'EfficientNet-B0'}, scored on {MODEL_FACTS.testPatients} patients it never saw.</p>
          </div>
          <ul className="mt-5 space-y-3">
            {MODEL_FACTS.recall.map(([s, r]) => (
              <li key={s}>
                <div className="flex justify-between text-xs"><span className="text-ink-2">{stageMeta(s).short}</span><span className="tnum font-semibold text-ink">{r}%</span></div>
                <div className="mt-1 h-1.5 rounded-full bg-slate-500/12 overflow-hidden"><div className={`h-full rounded-full bg-gradient-to-r ${stageMeta(s).grad}`} style={{ width: `${Math.max(r, 1.5)}%` }} /></div>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-muted leading-relaxed">Use it to prioritise review, not to decide. It misses many mild cases and can't detect moderate dementia yet.</p>
        </section>
      </div>
    </div>
  );
}
