// One patient's record: memory scores over time, linked MRI scans, and a form for a new assessment.
import { useEffect, useState } from 'react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, ReferenceArea } from 'recharts';
import { Modal, Note, StageName } from './ui';
import { http, isNetworkError, serverMessage } from '../lib/backend';
import { fmtDate, useLocalState } from '../lib/hooks';

const short = { day: 'numeric', month: 'short' };
const plain = (l = '') => (l.includes('Healthy') ? 'Healthy range' : l.includes('MCI') ? 'Mild impairment' : 'Likely dementia');
const tone = (l = '') => (l.includes('Healthy') ? 'var(--st0)' : l.includes('MCI') ? 'var(--st1)' : 'var(--st3)');

function localAssessment(patient_id, mmse, moca, notes) {
  const risk = Math.min(1, Math.max(0, ((30 - mmse) / 30) * 0.55 + ((30 - moca) / 30) * 0.55));
  return { id: Date.now(), patient_id, assessment_date: new Date().toISOString(), mmse_score: mmse, moca_score: moca, transcript_text: notes, dementia_risk_score: +risk.toFixed(4), confidence_interval: 0.85,
    classification_label: risk < 0.33 ? 'Healthy Control (HC)' : risk < 0.6 ? 'Mild Cognitive Impairment (MCI)' : "Alzheimer's Disease (AD)" };
}

export default function PatientHistory({ patient, scans, onClose }) {
  const [detail, setDetail] = useState(null);
  const [offline, setOffline] = useState(false);
  const [localLog, setLocalLog] = useLocalState('edras_local_assessments', {});
  const [mmse, setMmse] = useState(26);
  const [moca, setMoca] = useState(24);
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [last, setLast] = useState(null);

  const load = () => http.get(`/api/patients/${patient.id}`).then((r) => { setDetail(r.data); setOffline(false); }).catch((e) => { setOffline(isNetworkError(e)); setDetail({ ...patient, assessments: [] }); });
  useEffect(() => { load(); }, [patient.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const key = patient.patient_uuid || patient.id;
  const list = [...(detail?.assessments || []), ...(offline ? localLog[key] || [] : [])].sort((a, b) => (a.assessment_date || '').localeCompare(b.assessment_date || ''));
  const series = list.map((a) => ({ date: fmtDate(a.assessment_date, short), MMSE: a.mmse_score, MoCA: a.moca_score }));
  const pScans = (scans || []).filter((s) => s.patient_name === patient.name);

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    try {
      const fd = new FormData(); fd.append('patient_id', patient.id); fd.append('mmse_score', mmse); fd.append('moca_score', moca); fd.append('transcript_text', notes);
      const { data } = await http.post('/api/assessments/run', fd); setLast(data); load();
    } catch (x) {
      if (!isNetworkError(x)) { setErr(serverMessage(x, 'The assessment could not be saved. Try again.')); return; }
      const a = localAssessment(patient.id, mmse, moca, notes);
      setLocalLog({ ...localLog, [key]: [...(localLog[key] || []), a] }); setLast(a); setOffline(true);
    } finally { setBusy(false); }
  };

  return (
    <Modal open onClose={onClose} title={patient.name} width="max-w-5xl">
      <p className="text-dim -mt-4">{[patient.age != null && `${patient.age} years old`, patient.gender, patient.education_years != null && `${patient.education_years} years of education`].filter(Boolean).join(', ')}</p>
      <div className="mt-8 grid lg:grid-cols-[1.4fr_1fr] gap-x-14 gap-y-10">
        <div>
          <h3 className="text-xl font-semibold">Memory scores</h3>
          {series.length ? (<>
            <p className="text-dim mt-1">Below the shaded line, at 24, suggests impairment.</p>
            <div className="h-56 mt-4"><ResponsiveContainer><LineChart data={series} margin={{ left: -24, right: 10, top: 8 }}>
              <ReferenceArea y1={10} y2={24} fill="var(--st2)" fillOpacity={0.1} />
              <XAxis dataKey="date" tick={{ fontSize: 13, fill: 'var(--w-dim)' }} axisLine={false} tickLine={false} /><YAxis domain={[10, 30]} ticks={[10, 20, 30]} tick={{ fontSize: 13, fill: 'var(--w-dim)' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: 16, background: 'var(--w-solid)', border: '1px solid var(--w-faint)' }} />
              <Line dataKey="MMSE" stroke="var(--w-a)" strokeWidth={3} dot={{ r: 4 }} /><Line dataKey="MoCA" stroke="var(--w-c)" strokeWidth={3} dot={{ r: 4 }} />
            </LineChart></ResponsiveContainer></div>
            <ul className="mt-5 rows">{[...list].reverse().slice(0, 5).map((a) => <li key={a.id} className="py-3 flex flex-wrap items-center gap-x-6 gap-y-1"><span className="text-dim w-16">{fmtDate(a.assessment_date, short)}</span><span className="tnum flex-1 whitespace-nowrap">MMSE {a.mmse_score}, MoCA {a.moca_score}</span><span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full" style={{ background: tone(a.classification_label) }} aria-hidden="true" />{plain(a.classification_label)}</span></li>)}</ul>
          </>) : <p className="text-dim mt-2">No assessments yet. Record the first one to start a trend.</p>}
          <h3 className="text-xl font-semibold mt-10">MRI scans</h3>
          {pScans.length ? <ul className="mt-3 rows">{pScans.map((s) => <li key={s.id} className="py-3 flex justify-between gap-4"><span className="text-dim">{fmtDate(s.scan_date)}</span><StageName stage={s.predicted_stage} /></li>)}</ul> : <p className="text-dim mt-2">No scans under this name. Use the same name on the Scan page to link one.</p>}
        </div>
        <form onSubmit={submit} className="space-y-5">
          <h3 className="text-xl font-semibold">New assessment</h3>
          {[['MMSE', mmse, setMmse, 24], ['MoCA', moca, setMoca, 26]].map(([n, v, set, cut]) => (
            <div key={n}>
              <div className="flex justify-between items-baseline"><label htmlFor={`r-${n}`} className="text-dim">{n}, normal from {cut}</label><span className="display text-[2rem] tnum">{v}</span></div>
              <input id={`r-${n}`} type="range" min={0} max={30} value={v} onChange={(e) => set(+e.target.value)} className="flip" />
            </div>
          ))}
          <div><label htmlFor="r-notes" className="label">Notes or a speech sample</label><textarea id="r-notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className="field" placeholder="Optional" /></div>
          {err && <Note tone="error">{err}</Note>}
          <button type="submit" disabled={busy} className="s-btn s-btn-main w-full">{busy ? 'Saving…' : 'Save assessment'}</button>
          {last && <Note tone="ok"><strong>{plain(last.classification_label)}.</strong> Estimated risk {Math.round(last.dementia_risk_score * 100)} out of 100.{offline ? ' Saved in this browser only.' : ''}</Note>}
        </form>
      </div>
    </Modal>
  );
}
