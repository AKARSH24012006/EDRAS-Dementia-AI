import { useEffect, useMemo, useState } from 'react';
import { ScanLine, Users, ArrowRight, Info } from 'lucide-react';
import { http, useBackendMode } from '../lib/backend';
import { PageHeader, StageTag, Empty } from '../components/ui';
import { STAGES, stageMeta, normaliseStage, MODEL_FACTS } from '../lib/stages';
import { relTime } from '../lib/hooks';

const SAMPLE_STATS = {
  total_scans_analyzed: 148, high_risk_count: 32, avg_dementia_risk_index: 34.2, model_accuracy: null, model_name: '',
  stage_distribution: [
    { name: 'Non Demented', count: 74 }, { name: 'Very Mild Dementia', count: 42 }, { name: 'Mild Dementia', count: 24 }, { name: 'Moderate Dementia', count: 8 },
  ],
};
const day = (n) => new Date(Date.now() - n * 864e5).toISOString();
const SAMPLE_SCANS = [
  { id: 101, patient_name: 'Eleanor Vance', patient_age: 74, gender: 'Female', predicted_stage: 'Mild Dementia', dementia_risk_score: 61.5, confidence_interval: 66.9, scan_date: day(0.2) },
  { id: 102, patient_name: 'Arthur Pendelton', patient_age: 68, gender: 'Male', predicted_stage: 'Non Demented', dementia_risk_score: 8.2, confidence_interval: 88.1, scan_date: day(1.1) },
  { id: 103, patient_name: 'Margaret Hale', patient_age: 81, gender: 'Female', predicted_stage: 'Very Mild Dementia', dementia_risk_score: 34.9, confidence_interval: 86.1, scan_date: day(2.4) },
  { id: 104, patient_name: 'Robert Thorne', patient_age: 79, gender: 'Male', predicted_stage: 'Mild Dementia', dementia_risk_score: 53.9, confidence_interval: 47.8, scan_date: day(4) },
  { id: 105, patient_name: 'Clara Oswald', patient_age: 71, gender: 'Female', predicted_stage: 'Non Demented', dementia_risk_score: 11.8, confidence_interval: 79.3, scan_date: day(6.5) },
];

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

export default function Dashboard({ setActiveTab, user }) {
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
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    return { counts, total };
  }, [stats]);

  const week = useMemo(() => {
    const days = [...Array(14)].map((_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (13 - i)); return { d, n: 0 }; });
    (scans || []).forEach((s) => {
      const t = new Date(s.scan_date); t.setHours(0, 0, 0, 0);
      const hit = days.find((x) => x.d.getTime() === t.getTime()); if (hit) hit.n += 1;
    });
    return days;
  }, [scans]);
  const weekMax = Math.max(1, ...week.map((w) => w.n));
  const weekTotal = week.reduce((a, w) => a + w.n, 0);

  const recent = (scans || []).slice().sort((a, b) => (b.scan_date || '').localeCompare(a.scan_date || '')).slice(0, 8);
  const fullName = user?.full_name || '';
  const isDr = /^Dr\.?\s/i.test(fullName);
  const parts = fullName.replace(/^Dr\.?\s*/i, '').split(' ').filter(Boolean);
  const callName = isDr ? `Dr. ${parts[parts.length - 1] || ''}` : parts[0] || '';
  const acc = stats?.model_accuracy ?? MODEL_FACTS.scanAccuracy;

  const figures = [
    ['Scans analysed', stats?.total_scans_analyzed ?? '–', 'all time'],
    ['Mild or worse', stats?.high_risk_count ?? '–', 'scans flagged for review'],
    ['Average risk index', stats ? `${stats.avg_dementia_risk_index}` : '–', 'out of 100'],
    ['Model accuracy', `${acc}%`, `on ${MODEL_FACTS.testPatients} unseen patients`],
  ];

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-8 max-w-[78rem] space-y-6">
      <PageHeader
        title={`${greeting()}${callName ? `, ${callName}` : ''}`}
        subtitle={new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
        actions={<>
          <button onClick={() => setActiveTab('patients')} className="btn btn-quiet"><Users className="w-4 h-4" />Patients</button>
          <button onClick={() => setActiveTab('scan-analysis')} className="btn btn-primary"><ScanLine className="w-4 h-4" />New scan</button>
        </>}
      />

      {usingSample && (
        <p className="flex items-center gap-2 text-sm text-ink-soft"><Info className="w-4 h-4 text-violet" />Showing sample data until the server responds.</p>
      )}

      {/* key figures: one sheet, four columns */}
      <section className="sheet grid grid-cols-2 lg:grid-cols-4" aria-label="Key figures">
        {figures.map(([label, value, note], i) => (
          <div key={label} className={`p-5 ${i % 2 ? 'border-l border-line' : ''} ${i >= 2 ? 'border-t lg:border-t-0 border-line' : ''} ${i === 2 ? 'lg:border-l' : ''}`}>
            <p className="text-sm text-muted">{label}</p>
            <p className={`display text-[2.3rem] leading-none mt-2 tnum ${stats ? 'text-ink' : 'text-line-strong'}`}>{value}</p>
            <p className="text-xs text-muted mt-2">{note}</p>
          </div>
        ))}
      </section>

      <div className="grid lg:grid-cols-[1.6fr_1fr] gap-6 items-start">
        <section className="sheet" aria-labelledby="recent-h">
          <div className="flex items-baseline justify-between gap-3 px-5 pt-5 pb-3">
            <h2 id="recent-h" className="font-semibold text-ink">Recent scans</h2>
            <button onClick={() => setActiveTab('scan-analysis')} className="text-sm font-semibold text-violet inline-flex items-center gap-1 min-h-9 cursor-pointer hover:underline underline-offset-4">New scan<ArrowRight className="w-3.5 h-3.5" /></button>
          </div>
          {!scans ? (
            <div className="px-5 pb-5 space-y-3">{[0, 1, 2, 3].map((i) => <div key={i} className="h-11 rounded-md bg-line/50 animate-pulse" />)}</div>
          ) : recent.length === 0 ? (
            <Empty icon={ScanLine} title="No scans yet" action={<button onClick={() => setActiveTab('scan-analysis')} className="btn btn-primary">Analyse the first scan</button>}>Scans you analyse appear here with their estimated stage.</Empty>
          ) : (
            <>
              <table className="w-full text-[0.94rem] hidden sm:table">
                <thead>
                  <tr className="text-left text-sm text-muted border-y border-line bg-surface-2">
                    <th scope="col" className="font-medium px-5 py-2">Patient</th>
                    <th scope="col" className="font-medium px-3 py-2">Estimate</th>
                    <th scope="col" className="font-medium px-3 py-2 text-right">Confidence</th>
                    <th scope="col" className="font-medium px-5 py-2 text-right">When</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((s) => (
                    <tr key={s.id} className="border-b border-line last:border-0">
                      <td className="px-5 py-3">
                        <p className="font-semibold text-ink">{s.patient_name}</p>
                        <p className="text-xs text-muted">{[s.patient_age && `${s.patient_age} yrs`, s.gender].filter(Boolean).join(', ')}</p>
                      </td>
                      <td className="px-3 py-3"><StageTag stage={s.predicted_stage} size="sm" /></td>
                      <td className="px-3 py-3 text-right tnum text-ink-soft">{s.confidence_interval != null ? `${Math.round(s.confidence_interval)}%` : '–'}</td>
                      <td className="px-5 py-3 text-right text-sm text-muted whitespace-nowrap">{s.scan_date ? relTime(s.scan_date) : '–'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <ul className="sm:hidden border-t border-line">
                {recent.map((s) => (
                  <li key={s.id} className="px-5 py-3 border-b border-line last:border-0 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-ink truncate">{s.patient_name}</p>
                      <p className="text-xs text-muted">{s.scan_date ? relTime(s.scan_date) : ''}{s.confidence_interval != null ? ` · ${Math.round(s.confidence_interval)}% sure` : ''}</p>
                    </div>
                    <StageTag stage={s.predicted_stage} size="sm" />
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <div className="space-y-6">
          <section className="sheet p-5" aria-labelledby="dist-h">
            <div className="flex items-baseline justify-between">
              <h2 id="dist-h" className="font-semibold text-ink">Stage mix</h2>
              <span className="text-sm text-muted tnum">{dist.total} scans</span>
            </div>
            <div className="mt-4 flex h-3 rounded-full overflow-hidden bg-surface-2" role="img" aria-label={STAGES.map((s) => `${stageMeta(s).short} ${dist.counts[s]}`).join(', ')}>
              {STAGES.map((s) => dist.total > 0 && dist.counts[s] > 0 && (
                <div key={s} className={`${stageMeta(s).fill} bar-fill`} style={{ width: `${(dist.counts[s] / dist.total) * 100}%` }} />
              ))}
            </div>
            <ul className="mt-4 space-y-2">
              {STAGES.map((s) => (
                <li key={s} className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 text-ink-soft"><span className={`w-2.5 h-2.5 rounded-sm ${stageMeta(s).fill}`} />{stageMeta(s).short}</span>
                  <span className="tnum text-ink font-semibold">{dist.counts[s]}<span className="text-muted font-normal ml-2 inline-block w-10 text-right">{dist.total ? Math.round((dist.counts[s] / dist.total) * 100) : 0}%</span></span>
                </li>
              ))}
            </ul>
          </section>

          <section className="sheet p-5" aria-labelledby="week-h">
            <div className="flex items-baseline justify-between">
              <h2 id="week-h" className="font-semibold text-ink">Last 14 days</h2>
              <span className="text-sm text-muted tnum">{weekTotal} scans</span>
            </div>
            <div className="mt-4 flex items-end gap-1.5 h-20" role="img" aria-label={`${weekTotal} scans in the last 14 days`}>
              {week.map((w, i) => (
                <div key={i} className="flex-1 flex flex-col justify-end h-full" title={`${w.d.toLocaleDateString()}: ${w.n}`}>
                  <div className={`rounded-sm ${w.n ? 'bg-violet' : 'bg-line'}`} style={{ height: w.n ? `${(w.n / weekMax) * 100}%` : '3px' }} />
                </div>
              ))}
            </div>
            <div className="mt-2 flex justify-between text-xs text-muted"><span>{week[0].d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</span><span>Today</span></div>
          </section>

          <section className="sheet p-5">
            <h2 className="font-semibold text-ink">About the model</h2>
            <p className="mt-2 text-sm text-ink-soft leading-relaxed">
              {stats?.model_name || MODEL_FACTS.name}. It recognises healthy scans well but misses many mild cases and cannot detect moderate dementia yet. Use it to prioritise review, not to decide.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
