import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { http, isNetworkError, serverMessage } from '../lib/backend';
import { Hero, Modal, Note, Page, StageName } from '../components/ui';
import { STAGES, stageMeta, normaliseStage } from '../lib/stages';
import PatientHistory from '../components/PatientHistory';
import { useBrain } from '../lib/brain';

const SAMPLE = [
  { id: 1, patient_uuid: 'P-98421', name: 'Eleanor Vance', dob: '1952-04-12', gender: 'Female', education_years: 16, status: 'Mild Dementia' },
  { id: 2, patient_uuid: 'P-98422', name: 'Arthur Pendelton', dob: '1958-09-24', gender: 'Male', education_years: 14, status: 'Non Demented' },
  { id: 3, patient_uuid: 'P-98423', name: 'Margaret Hale', dob: '1945-02-18', gender: 'Female', education_years: 12, status: 'Very Mild Dementia' },
  { id: 4, patient_uuid: 'P-98424', name: 'Robert Thorne', dob: '1947-11-05', gender: 'Male', education_years: 18, status: 'Moderate Dementia' },
  { id: 5, patient_uuid: 'P-98425', name: 'Clara Oswald', dob: '1955-07-30', gender: 'Female', education_years: 15, status: 'Non Demented' },
];
const BLANK = { name: '', dob: '', gender: 'Female', education_years: 14 };

const ageFrom = (dob) => {
  const d = new Date(dob); if (Number.isNaN(d.getTime())) return null;
  const n = new Date(); let a = n.getFullYear() - d.getFullYear();
  if (n < new Date(n.getFullYear(), d.getMonth(), d.getDate())) a -= 1;
  return a;
};

export default function Patients() {
  const [patients, setPatients] = useState(null);
  const [scans, setScans] = useState([]);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [historyFor, setHistoryFor] = useState(null);
  const [offline, setOffline] = useState(false);

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(BLANK);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');

  useEffect(() => {
    // Trailing slash matters: '/api/patients' redirects, which breaks the CORS preflight.
    http.get('/api/patients/').then((r) => setPatients(Array.isArray(r.data) && r.data.length ? r.data : (r.data || [])))
      .catch(() => { setOffline(true); setPatients(SAMPLE); });
    http.get('/api/assessments/scans').then((r) => setScans(r.data || [])).catch(() => {});
  }, []);

  const latestStage = (p) => {
    if (p.status) return normaliseStage(p.status) || null;
    const s = scans.filter((x) => x.patient_name === p.name).sort((a, b) => (b.scan_date || '').localeCompare(a.scan_date || ''))[0];
    return s ? normaliseStage(s.predicted_stage) : null;
  };

  const rows = useMemo(() => (patients || []).map((p) => ({ ...p, stage: latestStage(p), age: ageFrom(p.dob) })), [patients, scans]); // eslint-disable-line react-hooks/exhaustive-deps
  const counts = useMemo(() => Object.fromEntries(['all', ...STAGES, 'none'].map((k) => [k, rows.filter((r) => k === 'all' || (k === 'none' ? !r.stage : r.stage === k)).length])), [rows]);
  const q = query.trim().toLowerCase();
  const shown = rows.filter((r) => (filter === 'all' || (filter === 'none' ? !r.stage : r.stage === filter))
    && (!q || r.name?.toLowerCase().includes(q) || r.patient_uuid?.toLowerCase().includes(q)));

  const closeForm = () => { setOpen(false); setErr(''); setOk(''); setForm(BLANK); };

  const enrol = async (e) => {
    e.preventDefault();
    setSaving(true); setErr(''); setOk('');
    try {
      const { data } = await http.post('/api/patients/', { ...form, education_years: Number(form.education_years) });
      setPatients((p) => [data, ...(p || [])]);
      setOk(`${form.name} was added.`);
      setTimeout(closeForm, 900);
    } catch (e2) {
      if (!isNetworkError(e2)) { setErr(serverMessage(e2, 'The patient could not be added. Check the details and try again.')); return; }
      const local = { id: Date.now(), patient_uuid: `P-${Math.floor(10000 + Math.random() * 90000)}`, ...form, status: null };
      setPatients((p) => [local, ...(p || [])]);
      setOk(`${form.name} was added in this browser (demo mode).`);
      setTimeout(closeForm, 900);
    } finally { setSaving(false); }
  };

  const [look, setLook] = useState(null);
  useBrain({ atrophy: look?.stage ? [0, 0.33, 0.66, 1][stageMeta(look.stage).i] : 0, spin: look ? 0.0045 : 0.002 });
  const chips = [['all', 'All'], ...STAGES.map((s) => [s, stageMeta(s).short]), ['none', 'No scan yet']];

  return (
    <>
      <Hero title={patients ? `${patients.length} ${patients.length === 1 ? 'person' : 'people'} in your care.` : 'Your patients.'} actions={<button onClick={() => setOpen(true)} className="s-btn s-btn-main">Add a patient</button>}>
        Open anyone to see their memory scores and scans over time.
      </Hero>
      <Page className="py-8">
        {offline && <Note tone="warn" className="mb-8">The server is unreachable. You're seeing sample patients, and new ones stay in this browser.</Note>}
        <div className="flex flex-col xl:flex-row xl:items-center gap-5 justify-between">
          <div className="relative xl:w-96"><Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-dim pointer-events-none" aria-hidden="true" /><label htmlFor="psearch" className="sr-only">Search patients</label><input id="psearch" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find someone by name or ID" className="field !pl-12 !rounded-full" /></div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by latest stage">{chips.map(([k, l]) => <button key={k} onClick={() => setFilter(k)} aria-pressed={filter === k} className="s-chip">{l}<span className="tnum opacity-75">{counts[k] ?? 0}</span></button>)}</div>
        </div>
        <section className="mt-8" aria-label="Patient list">
          {!patients ? <div className="h-80 rounded-3xl bg-line animate-pulse" /> : shown.length === 0 ? (
            <p className="lede py-10">{rows.length ? 'Nobody matches. Try another name or clear the filter.' : 'Nobody here yet. Add a patient to keep their scans and memory tests together.'}</p>
          ) : (
            <ul className="rows">
              {shown.map((p) => (
                <li key={p.id || p.patient_uuid}>
                  <button onClick={() => setHistoryFor(p)} onMouseEnter={() => setLook(p)} onMouseLeave={() => setLook(null)} onFocus={() => setLook(p)} onBlur={() => setLook(null)}
                    className="group w-full text-left py-6 grid grid-cols-[1fr_auto] md:grid-cols-[1.5fr_1fr_1fr_auto] items-center gap-x-8 transition-[padding] hover:pl-3">
                    <span className="min-w-0"><span className="block text-xl sm:text-2xl font-semibold tracking-tight truncate">{p.name}</span><span className="text-dim md:hidden">{[p.age, p.gender?.toLowerCase()].filter(Boolean).join(', ')}</span></span>
                    <span className="hidden md:block text-dim">{[p.age != null && `${p.age} years`, p.gender?.toLowerCase()].filter(Boolean).join(', ')}</span>
                    <span>{p.stage ? <StageName stage={p.stage} className="font-semibold" /> : <span className="text-dim">{p.assessment_count ? `${p.assessment_count} assessment${p.assessment_count > 1 ? 's' : ''}` : 'No scan yet'}</span>}</span>
                    <ArrowRight className="hidden md:block w-6 h-6 text-dim transition-transform group-hover:translate-x-2" aria-hidden="true" /><span className="sr-only">Open records</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </Page>

      {historyFor && <PatientHistory patient={historyFor} scans={scans} onClose={() => setHistoryFor(null)} />}
      <Modal open={open} onClose={closeForm} title="Add a patient" width="max-w-md">
        <form onSubmit={enrol} className="space-y-5">
          <div><label htmlFor="np-name" className="label">Full name</label><input id="np-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="field" autoComplete="off" /></div>
          <div className="grid grid-cols-2 gap-4">
            <div><label htmlFor="np-dob" className="label">Date of birth</label><input id="np-dob" type="date" required max={new Date().toISOString().slice(0, 10)} value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} className="field" /></div>
            <div><label htmlFor="np-sex" className="label">Sex</label><select id="np-sex" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} className="field"><option>Female</option><option>Male</option><option>Other</option></select></div>
          </div>
          <div><label htmlFor="np-edu" className="label">Years of education, used to read memory scores</label><input id="np-edu" type="number" inputMode="numeric" min="0" max="30" required value={form.education_years} onChange={(e) => setForm({ ...form, education_years: e.target.value })} className="field tnum" /></div>
          {err && <Note tone="error">{err}</Note>}{ok && <Note tone="ok">{ok}</Note>}
          <button type="submit" disabled={saving} className="s-btn s-btn-main w-full">{saving ? 'Adding…' : 'Add patient'}</button>
        </form>
      </Modal>
    </>
  );
}
