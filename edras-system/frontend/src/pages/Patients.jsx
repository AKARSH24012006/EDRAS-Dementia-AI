import { useEffect, useMemo, useState } from 'react';
import { Search, UserPlus, ChevronRight, Users, AlertTriangle, CheckCircle2, ShieldCheck, Check } from 'lucide-react';
import { http, isNetworkError, serverMessage } from '../lib/backend';
import { PageHeader, Modal, StageTag, Empty, Notice } from '../components/ui';
import { STAGES, stageMeta, normaliseStage } from '../lib/stages';
import PatientHistory from '../components/PatientHistory';
import { initials } from '../lib/hooks';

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

  const chips = [['all', 'All'], ...STAGES.map((s) => [s, stageMeta(s).short]), ['none', 'No scan yet']];

  const tones = ['', 'violet', 'green', 'amber', 'rose'];
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <PageHeader
        badge="Encrypted patient registry" badgeIcon={ShieldCheck}
        title="Patients"
        subtitle={patients ? `${patients.length} people on record. Names and dates of birth are stored encrypted.` : 'Loading records…'}
        actions={<button onClick={() => setOpen(true)} className="btn btn-primary"><UserPlus className="w-4 h-4" />Add patient</button>}
      />

      {offline && <Notice tone="warn" icon={AlertTriangle}>The server is unreachable. You're seeing sample patients, and new ones are kept in this browser only.</Notice>}

      <section className="flex lg:grid lg:grid-cols-5 gap-3 overflow-x-auto -mx-4 px-4 pb-1 lg:mx-0 lg:px-0 lg:overflow-visible" aria-label="Filter by latest stage">
        {chips.map(([k, l], i) => {
          const on = filter === k;
          const hex = k === 'all' ? '#3b82f6' : k === 'none' ? '#94a3b8' : stageMeta(k).hex;
          return (
            <button key={k} onClick={() => setFilter(k)} aria-pressed={on}
              className={`glass !rounded-2xl p-4 text-left cursor-pointer transition-all shrink-0 min-w-[8.5rem] lg:min-w-0 ${on ? '!border-blue-500 shadow-[0_14px_30px_-16px_rgba(37,99,235,.9)]' : 'hover:-translate-y-0.5'}`}>
              <span className="flex items-center justify-between">
                <span className="text-sm font-medium text-muted flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full" style={{ background: hex }} />{l}</span>
                {on && <Check className="w-4 h-4 text-primary" />}
              </span>
              <span className="block mt-2 font-display text-[1.8rem] font-bold leading-none text-ink tnum">{counts[k] ?? 0}</span>
            </button>
          );
        })}
      </section>

      <section className="glass overflow-hidden" aria-label="Patient list">
        <div className="p-4 sm:p-5 border-b border-[var(--line)] flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
          <div className="relative sm:w-80">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" aria-hidden="true" />
            <label htmlFor="psearch" className="sr-only">Search patients</label>
            <input id="psearch" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name or ID" className="field !pl-10" />
          </div>
          <p className="text-sm text-muted">{shown.length} shown</p>
        </div>
        {!patients ? (
          <div className="p-5 space-y-3">{[0, 1, 2, 3, 4].map((i) => <div key={i} className="h-14 rounded-xl bg-slate-400/15 animate-pulse" />)}</div>
        ) : shown.length === 0 ? (
          rows.length === 0
            ? <Empty icon={Users} title="No patients yet" action={<button onClick={() => setOpen(true)} className="btn btn-primary">Add the first patient</button>}>Add a patient to keep their scans and memory tests together.</Empty>
            : <Empty icon={Search} title="No matches">Try another name, or clear the filter.</Empty>
        ) : (
          <>
            <table className="w-full text-[0.94rem] hidden md:table">
              <thead>
                <tr className="text-left text-xs font-semibold text-muted bg-blue-500/5">
                  <th scope="col" className="px-6 py-3">Patient</th>
                  <th scope="col" className="px-3 py-3 text-right">Age</th>
                  <th scope="col" className="px-3 py-3">Sex</th>
                  <th scope="col" className="px-3 py-3 text-right">Education</th>
                  <th scope="col" className="px-3 py-3">Latest estimate</th>
                  <th scope="col" className="px-6 py-3"><span className="sr-only">Open</span></th>
                </tr>
              </thead>
              <tbody>
                {shown.map((p, i) => (
                  <tr key={p.id || p.patient_uuid} onClick={() => setHistoryFor(p)} className="border-t border-[var(--line)] hover:bg-blue-500/5 cursor-pointer">
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-3">
                        <span className={`icon-tile !w-10 !h-10 !rounded-xl text-xs font-bold ${tones[i % tones.length]}`}>{initials(p.name)}</span>
                        <div className="min-w-0"><p className="font-semibold text-ink truncate">{p.name}</p><p className="text-xs text-muted tnum">{p.patient_uuid?.slice(0, 13)}</p></div>
                      </div>
                    </td>
                    <td className="px-3 py-3.5 text-right tnum text-ink-2">{p.age ?? '–'}</td>
                    <td className="px-3 py-3.5 text-ink-2">{p.gender || '–'}</td>
                    <td className="px-3 py-3.5 text-right tnum text-ink-2">{p.education_years != null ? `${p.education_years} yrs` : '–'}</td>
                    <td className="px-3 py-3.5">{p.stage ? <StageTag stage={p.stage} size="sm" /> : <span className="text-sm text-muted">{p.assessment_count ? `${p.assessment_count} assessment${p.assessment_count > 1 ? 's' : ''}` : 'No scan yet'}</span>}</td>
                    <td className="px-6 py-3.5 text-right">
                      <button onClick={(e) => { e.stopPropagation(); setHistoryFor(p); }} className="btn btn-quiet btn-sm" aria-label={`Open records for ${p.name}`}>Records<ChevronRight className="w-4 h-4" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <ul className="md:hidden p-2">
              {shown.map((p, i) => (
                <li key={p.id || p.patient_uuid}>
                  <button onClick={() => setHistoryFor(p)} className="w-full text-left px-3 py-3 flex items-center gap-3 rounded-xl cursor-pointer hover:bg-blue-500/5">
                    <span className={`icon-tile !w-10 !h-10 !rounded-xl text-xs font-bold ${tones[i % tones.length]}`}>{initials(p.name)}</span>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-ink truncate">{p.name}</p>
                      <p className="text-xs text-muted">{[p.age != null && `${p.age} yrs`, p.gender].filter(Boolean).join(' · ')}</p>
                    </div>
                    {p.stage ? <StageTag stage={p.stage} size="sm" /> : <span className="text-xs text-muted">No scan</span>}
                    <ChevronRight className="w-4 h-4 text-muted shrink-0" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {historyFor && <PatientHistory patient={historyFor} scans={scans} onClose={() => setHistoryFor(null)} />}

      <Modal open={open} onClose={closeForm} title="Add a patient" width="max-w-md">
        <form onSubmit={enrol} className="space-y-4">
          <div>
            <label htmlFor="np-name" className="label">Full name</label>
            <input id="np-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="field" autoComplete="off" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="np-dob" className="label">Date of birth</label>
              <input id="np-dob" type="date" required max={new Date().toISOString().slice(0, 10)} value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} className="field" />
            </div>
            <div>
              <label htmlFor="np-sex" className="label">Sex</label>
              <select id="np-sex" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} className="field">
                <option>Female</option><option>Male</option><option>Other</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="np-edu" className="label">Years of education</label>
            <input id="np-edu" type="number" inputMode="numeric" min="0" max="30" required value={form.education_years} onChange={(e) => setForm({ ...form, education_years: e.target.value })} className="field tnum" />
            <p className="text-xs text-muted mt-1.5">Used to interpret memory test scores.</p>
          </div>
          {err && <Notice tone="error" icon={AlertTriangle}>{err}</Notice>}
          {ok && <Notice tone="ok" icon={CheckCircle2}>{ok}</Notice>}
          <div className="flex gap-2 pt-1">
            <button type="button" onClick={closeForm} className="btn btn-quiet flex-1">Cancel</button>
            <button type="submit" disabled={saving} className="btn btn-primary flex-1">{saving ? 'Adding…' : 'Add patient'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
