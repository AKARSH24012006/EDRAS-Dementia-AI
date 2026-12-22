import { useRef, useState } from 'react';
import { http, isNetworkError, serverMessage } from '../lib/backend';
import { Modal, Note } from './ui';
import { initials } from '../lib/hooks';

const ROLES = ['Senior Neurologist', 'Neuro-Radiologist', 'Clinical Neuropsychologist', 'Memory Clinic Director', 'Cognitive Scientist', 'Chief Neurologist', 'General Practitioner'];

export default function ProfileModal({ onClose, user, onUpdateUser }) {
  const isPatient = user?.role === 'patient';
  const [f, setF] = useState({ full_name: user?.full_name || '', email: user?.email || '', phone: user?.phone || '', department: user?.department || '', role: user?.role || 'doctor', profile_pic: user?.profile_pic || '' });
  const [state, setState] = useState('idle');
  const [err, setErr] = useState('');
  const file = useRef(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const pick = (e) => { const x = e.target.files[0]; if (!x) return; const r = new FileReader(); r.onloadend = () => setF((p) => ({ ...p, profile_pic: r.result })); r.readAsDataURL(x); };

  const save = async (e) => {
    e.preventDefault(); setState('saving'); setErr('');
    // Patients can never change their own role: it would unlock clinician pages.
    const { role, ...rest } = f;
    const data = { username: user?.username || 'user', ...rest, ...(isPatient ? {} : { role }) };
    const keep = (u) => ({ ...u, role: isPatient ? 'patient' : u.role || role });
    try { const res = await http.put('/api/auth/profile', data); onUpdateUser(keep(res.data?.user || data)); }
    catch (x) { if (!isNetworkError(x)) { setState('idle'); setErr(serverMessage(x, 'Your profile could not be saved. Try again.')); return; } onUpdateUser(keep(data)); }
    setState('saved'); setTimeout(onClose, 700);
  };

  return (
    <Modal open onClose={onClose} title="Edit profile" width="max-w-lg">
      <form onSubmit={save} className="space-y-5">
        <div className="flex items-center gap-5">
          {f.profile_pic ? <img src={f.profile_pic} alt="" className="w-20 h-20 rounded-full object-cover" /> : <span className="w-20 h-20 rounded-full spectrum-deep text-white grid place-items-center text-2xl font-bold">{initials(f.full_name)}</span>}
          <button type="button" onClick={() => file.current.click()} className="s-btn s-btn-line s-btn-sm">Change photo</button>
          <input ref={file} type="file" accept="image/*" onChange={pick} className="sr-only" tabIndex={-1} aria-label="Profile photo" />
        </div>
        <div><label htmlFor="pf-name" className="label">Full name</label><input id="pf-name" required className="field" value={f.full_name} onChange={set('full_name')} autoComplete="name" /></div>
        <div><label htmlFor="pf-mail" className="label">Email</label><input id="pf-mail" type="email" required className="field" value={f.email} onChange={set('email')} autoComplete="email" /></div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div><label htmlFor="pf-phone" className="label">Phone</label><input id="pf-phone" type="tel" className="field" value={f.phone} onChange={set('phone')} autoComplete="tel" /></div>
          {!isPatient && <div><label htmlFor="pf-role" className="label">Role</label><select id="pf-role" className="field" value={f.role} onChange={set('role')}>{!ROLES.includes(f.role) && <option value={f.role}>{f.role === 'doctor' ? 'Clinician' : f.role}</option>}{ROLES.map((r) => <option key={r}>{r}</option>)}</select></div>}
        </div>
        {!isPatient && <div><label htmlFor="pf-dep" className="label">Department</label><input id="pf-dep" className="field" value={f.department} onChange={set('department')} /></div>}
        {err && <Note tone="error">{err}</Note>}
        <button type="submit" disabled={state !== 'idle'} className="s-btn s-btn-main w-full">{{ idle: 'Save profile', saving: 'Saving…', saved: 'Saved' }[state]}</button>
      </form>
    </Modal>
  );
}
