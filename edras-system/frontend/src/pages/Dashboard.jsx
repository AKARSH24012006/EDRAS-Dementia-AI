import { useEffect, useMemo, useState } from 'react';
import { http, useBackendMode } from '../lib/backend';
import { Hero, H2, Note, Page, StageName } from '../components/ui';
import Block from '../components/Block';
import { STAGES, stageMeta, normaliseStage, MODEL_FACTS } from '../lib/stages';
import { riskToAtrophy, useBrain } from '../lib/brain';
import { relTime } from '../lib/hooks';

const day = (n) => new Date(Date.now() - n * 864e5).toISOString();
const SAMPLE_STATS = { total_scans_analyzed: 148, high_risk_count: 32, avg_dementia_risk_index: 34.2, model_accuracy: null,
  stage_distribution: [{ name: 'Non Demented', count: 74 }, { name: 'Very Mild Dementia', count: 42 }, { name: 'Mild Dementia', count: 24 }, { name: 'Moderate Dementia', count: 8 }] };
const SAMPLE_SCANS = [
  { id: 101, patient_name: 'Eleanor Vance', patient_age: 74, gender: 'Female', predicted_stage: 'Mild Dementia', dementia_risk_score: 61.5, confidence_interval: 66.9, scan_date: day(0.2) },
  { id: 102, patient_name: 'Arthur Pendelton', patient_age: 68, gender: 'Male', predicted_stage: 'Non Demented', dementia_risk_score: 8.2, confidence_interval: 88.1, scan_date: day(1.1) },
  { id: 103, patient_name: 'Margaret Hale', patient_age: 81, gender: 'Female', predicted_stage: 'Very Mild Dementia', dementia_risk_score: 34.9, confidence_interval: 86.1, scan_date: day(2.4) },
  { id: 104, patient_name: 'Robert Thorne', patient_age: 79, gender: 'Male', predicted_stage: 'Mild Dementia', dementia_risk_score: 53.9, confidence_interval: 47.8, scan_date: day(4) },
  { id: 105, patient_name: 'Clara Oswald', patient_age: 71, gender: 'Female', predicted_stage: 'Non Demented', dementia_risk_score: 11.8, confidence_interval: 79.3, scan_date: day(6.5) },
];
const hello = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };

export default function Dashboard({ setActiveTab, user }) {
  const mode = useBackendMode();
  const [stats, setStats] = useState(null);
  const [scans, setScans] = useState(null);
  const [look, setLook] = useState(null); // the scan the brain is currently showing
  useEffect(() => {
    let alive = true;
    http.get('/api/assessments/dashboard-stats').then((r) => alive && setStats(r.data)).catch(() => alive && setStats(SAMPLE_STATS));
    http.get('/api/assessments/scans').then((r) => alive && setScans(r.data || [])).catch(() => alive && setScans(SAMPLE_SCANS));
    return () => { alive = false; };
  }, [mode]);

  const sample = stats === SAMPLE_STATS || scans === SAMPLE_SCANS;
  const recent = useMemo(() => (scans || []).slice().sort((a, b) => (b.scan_date || '').localeCompare(a.scan_date || '')).slice(0, 7), [scans]);
  const shown = look || recent[0];
  useBrain({ atrophy: shown ? riskToAtrophy(shown.dementia_risk_score) : 0, spin: look ? 0.0045 : 0.002 });

  const dist = useMemo(() => {
    const c = Object.fromEntries(STAGES.map((s) => [s, 0]));
    (stats?.stage_distribution || []).forEach((d) => { const s = normaliseStage(d.name); if (s) c[s] += d.count; });
    return { c, total: Object.values(c).reduce((a, b) => a + b, 0) };
  }, [stats]);
  const days = useMemo(() => [...Array(14)].map((_, i) => {
    const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (13 - i));
    return { d, n: (scans || []).filter((s) => new Date(s.scan_date).toDateString() === d.toDateString()).length };
  }), [scans]);
  const max = Math.max(1, ...days.map((x) => x.n)), fortnight = days.reduce((a, x) => a + x.n, 0);

  const full = user?.full_name || '', parts = full.replace(/^Dr\.?\s*/i, '').split(' ').filter(Boolean);
  const name = /^Dr\.?\s/i.test(full) ? `Dr. ${parts[parts.length - 1] || ''}` : parts[0] || '';
  const flagged = stats?.high_risk_count, total = stats?.total_scans_analyzed;
  const acc = stats?.model_accuracy ?? MODEL_FACTS.scanAccuracy;
  const acc60 = stats?.model_accuracy_60plus ?? MODEL_FACTS.scanAccuracy60;

  return (
    <>
      <Hero title={`${hello()}${name ? `, ${name}` : ''}.`} hello={`${hello()},`} name={name} actions={<>
        <button onClick={() => setActiveTab('scan-analysis')} className="s-btn s-btn-main">Read a new scan</button>
        <button onClick={() => setActiveTab('patients')} className="s-btn s-btn-line">See patients</button>
      </>}>
        {stats && !total ? 'No scans yet. Read the first one and it will show up here.' : stats ? <>EDRAS has read <b className="text-ink">{total} scan{total === 1 ? '' : 's'}</b>. {flagged ? <><b className="text-ink">{flagged}</b> look{flagged === 1 ? 's' : ''} mild or worse and need{flagged === 1 ? 's' : ''} a closer look.</> : 'None of them look mild or worse.'}</> : 'Getting today’s numbers…'}
      </Hero>
      {sample && <Page><Note>Showing sample data until the server responds.</Note></Page>}

      <Page className="py-12 grid lg:grid-cols-[1.5fr_1fr] gap-x-20 gap-y-14">
        <section>
          <H2>Latest scans</H2>
          <p className="mt-3 text-dim">Point at or tap a scan and the brain above changes to match it.</p>
          {!scans ? <div className="mt-8 h-72 rounded-3xl bg-line animate-pulse" /> : recent.length === 0 ? <p className="lede mt-8">No scans yet. The first one you read will show up here.</p> : (
            <ul className="mt-7 rows">
              {recent.map((s) => (
                <li key={s.id} tabIndex={0} onMouseEnter={() => setLook(s)} onMouseLeave={() => setLook(null)} onFocus={() => setLook(s)} onBlur={() => setLook(null)} className="py-5 grid grid-cols-[1fr_auto] sm:grid-cols-[1.3fr_1fr_auto] items-center gap-x-6 transition-[padding] hover:pl-3">
                  <span className="min-w-0"><span className="block text-xl font-semibold tracking-tight truncate">{s.patient_name}</span><span className="text-dim">{[s.patient_age && `${s.patient_age}`, s.gender?.toLowerCase(), s.scan_date && relTime(s.scan_date).toLowerCase()].filter(Boolean).join(', ')}</span></span>
                  <span className="hidden sm:block text-dim">{s.confidence_interval != null && `${Math.round(s.confidence_interval)}% sure`}</span>
                  <StageName stage={s.predicted_stage} className="font-semibold" />
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="space-y-10">
          <Block as="section" fill={false} tone="violet" aria-label="All scans by stage">
            <h2 className="text-xl font-semibold">All scans by stage</h2>
            <div className="mt-6 flex items-end gap-3 h-44">
              {STAGES.map((s) => {
                const n = dist.c[s], h = dist.total ? (n / Math.max(...Object.values(dist.c))) * 100 : 0;
                return <div key={s} className="flex-1 h-full flex flex-col justify-end text-center"><span className="font-semibold tnum mb-1.5">{n}</span><span className="rounded-t-xl transition-[height] duration-1000" style={{ height: `${Math.max(h * 0.78, 2)}%`, background: ['#0f9d6b', '#ffd24a', '#ff8a4c', '#e0123f'][stageMeta(s).i] }} /></div>;
              })}
            </div>
            <div className="mt-3 flex gap-3 text-sm text-center">{STAGES.map((s) => <span key={s} className="flex-1">{stageMeta(s).short}</span>)}</div>
          </Block>
          <Block as="section" fill={false} tone="mint" aria-label="Last fourteen days">
            <h2 className="text-xl font-semibold">{fortnight} scan{fortnight === 1 ? '' : 's'} in the last two weeks</h2>
            <div className="mt-6 flex items-end gap-1.5 h-24" role="img" aria-label={`Busiest day had ${max} scans`}>{days.map(({ d, n }) => <span key={+d} title={`${d.toLocaleDateString()}: ${n}`} className="flex-1 rounded-md bg-[#1b1238]" style={{ height: n ? `${(n / max) * 100}%` : '5px', opacity: n ? 1 : 0.25 }} />)}</div>
          </Block>
        </div>
      </Page>

      <Page className="py-12 grid lg:grid-cols-2 gap-x-20 gap-y-8 items-end">
        <div><p className="display text-[6rem] sm:text-[9rem] tnum"><span className="spectrum-text">{acc}%</span></p><p className="text-2xl font-semibold tracking-tight">of unseen patients placed in the right stage</p><p className="mt-3 text-xl"><b className="tnum">{acc60}%</b> for people over 60, the group it's meant for</p><p className="mt-2 text-dim">These are for a whole scan. From a single picture it's {MODEL_FACTS.sliceAccuracy}%, so add several slices.</p></div>
        <div>
          <ul className="space-y-4">{MODEL_FACTS.recall.map(([s, r]) => <li key={s}><div className="flex justify-between"><span>{stageMeta(s).short}</span><span className="font-semibold tnum">{r}%</span></div><div className="mt-1.5 h-2 rounded-full bg-line overflow-hidden"><div className="h-full rounded-full" style={{ width: `${Math.max(r, 1)}%`, background: stageMeta(s).color }} /></div></li>)}</ul>
          <p className="mt-5 text-dim leading-relaxed">Use it to decide who to look at first, not to decide what they have. It misses many mild cases and can't detect moderate dementia yet.</p>
        </div>
      </Page>
    </>
  );
}
