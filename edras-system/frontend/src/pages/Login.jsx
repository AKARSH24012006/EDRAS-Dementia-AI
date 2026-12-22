import { lazy, Suspense, useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { LogoMark } from '../components/Logo';
import { Note } from '../components/ui';
import { Typed } from '../components/Lively';
import Block from '../components/Block';
import { http, isNetworkError, serverMessage } from '../lib/backend';

const BrainStage = lazy(() => import('../components/BrainStage'));

const DEMO = {
  doctor: { username: 'dr_jenkins', full_name: 'Dr. Sarah Jenkins', role: 'doctor', email: 's.jenkins@edras-clinical.org', department: 'Department of Neurology & Cognitive Sciences' },
  patient: { username: 'eleanor_vance', full_name: 'Eleanor Vance', role: 'patient', email: 'eleanor.vance@care-portal.org', patient_uuid: 'EDRAS-PT-2026-4921' },
};

export default function Login({ onLoginSuccess, world }) {
  const [loginType, setLoginType] = useState('doctor');
  const [isRegister, setIsRegister] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [form, setForm] = useState({ username: '', email: '', password: '', full_name: '', role: 'Senior Neurologist' });

  const change = (e) => { setForm({ ...form, [e.target.name]: e.target.value }); setError(''); };
  const switchType = (t) => { setLoginType(t); setError(''); setSuccessMsg(''); setForm((f) => ({ ...f, role: t === 'patient' ? 'patient' : 'Senior Neurologist' })); };

  const finish = (user, token, msg) => {
    localStorage.setItem('edras_token', token);
    localStorage.setItem('edras_user', JSON.stringify(user));
    setSuccessMsg(msg);
    setTimeout(() => onLoginSuccess(user, token), 450);
  };

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true); setError(''); setSuccessMsg('');
    try {
      const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login';
      const payload = isRegister
        ? { ...form, role: loginType === 'patient' ? 'patient' : form.role || 'doctor' }
        : { username: form.username, password: form.password };
      const { data } = await http.post(endpoint, payload);
      if (data.token) {
        const user = { ...data.user, role: loginType === 'patient' ? 'patient' : data.user.role || 'doctor' };
        finish(user, data.token, isRegister ? 'Account created. Opening EDRAS…' : 'Signed in. Opening EDRAS…');
      }
    } catch (err) {
      // A wrong password or taken username must never sign anyone in.
      if (!isNetworkError(err)) { setError(serverMessage(err, 'Sign-in failed. Check your username and password.')); return; }
      // Server unreachable: a local demo session, clearly labelled in the app.
      const base = DEMO[loginType];
      const user = { ...base, username: form.username || base.username, full_name: form.full_name || base.full_name, email: form.email || base.email };
      finish(user, `demo_jwt_${loginType}_token_2026`, 'The server is offline, so you are in demo mode.');
    } finally { setLoading(false); }
  };

  const quickDemo = (t) => {
    const token = t === 'patient' ? 'demo_patient_token_2026' : 'demo_doctor_token_2026';
    localStorage.setItem('edras_token', token);
    localStorage.setItem('edras_user', JSON.stringify(DEMO[t]));
    onLoginSuccess(DEMO[t], token);
  };

  const gather = useCallback((b) => b?.set({ form: 1 }), []); // beads fly in and settle into a brain
  const isDoc = loginType === 'doctor';
  const flip = () => { setIsRegister((r) => !r); setError(''); setSuccessMsg(''); };
  return (
    <div className="story relative min-h-screen overflow-x-clip" data-page="signin">
      <Suspense fallback={null}><BrainStage ref={gather} world={world} parts initial={{ form: 0.62, alive: 1, play: 1, x: -0.5, y: 0.1, scale: 0.6, spin: 0.0022 }} className="hidden lg:block absolute inset-x-0 top-0 h-screen z-0" label="A 3D brain. Drag to turn it." /></Suspense>
      <header className="relative z-10 max-w-[90rem] mx-auto px-5 sm:px-10 h-20 flex items-center"><Link to="/" className="flex items-center gap-3" aria-label="EDRAS home"><LogoMark className="w-9 h-9" /><span className="font-semibold text-lg tracking-tight">EDRAS</span></Link></header>
      <main className="relative z-10 max-w-[90rem] mx-auto px-5 sm:px-10 pb-16 grid lg:grid-cols-2 lg:min-h-[calc(100vh-5rem)] lg:items-center">
        <div className="lg:col-start-2 max-w-[29rem] w-full lg:ml-auto">
          <Typed className="display text-[2.9rem] sm:text-[4rem]" text={isRegister ? 'Join EDRAS.' : 'Welcome back.'} />
          <div className="mt-7 flex gap-2" role="tablist" aria-label="Account type">{[['doctor', 'I’m a clinician'], ['patient', 'I’m a patient']].map(([t, l]) => <button key={t} type="button" role="tab" aria-selected={loginType === t} onClick={() => switchType(t)} className="s-chip !min-h-12">{l}</button>)}</div>
          <form onSubmit={submit} className="mt-7 space-y-5">
            {isRegister && <div><label htmlFor="full_name" className="label">Full name</label><input id="full_name" name="full_name" required value={form.full_name} onChange={change} className="field" autoComplete="name" /></div>}
            <div><label htmlFor="username" className="label">Username</label><input id="username" name="username" required value={form.username} onChange={change} className="field" autoComplete="username" autoCapitalize="none" spellCheck="false" /></div>
            {isRegister && <div><label htmlFor="email" className="label">Email</label><input id="email" name="email" type="email" required value={form.email} onChange={change} className="field" autoComplete="email" /></div>}
            {isRegister && isDoc && <div><label htmlFor="role" className="label">Role</label><select id="role" name="role" value={form.role} onChange={change} className="field"><option>Senior Neurologist</option><option>Neuro-Radiologist</option><option>Clinical Neuropsychologist</option><option>Memory Clinic Director</option></select></div>}
            <div><label htmlFor="password" className="label">Password</label><div className="relative">
              <input id="password" name="password" type={showPassword ? 'text' : 'password'} required minLength={isRegister ? 6 : undefined} value={form.password} onChange={change} className="field !pr-14" autoComplete={isRegister ? 'new-password' : 'current-password'} />
              <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-1.5 top-1/2 -translate-y-1/2 w-11 h-11 grid place-items-center text-dim hover:text-ink" aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}</button>
            </div></div>
            {error && <Note tone="error">{error}</Note>}{successMsg && <Note tone="ok">{successMsg}</Note>}
            <button type="submit" disabled={loading} className="s-btn s-btn-main w-full">{loading ? 'One moment…' : isRegister ? 'Create account' : 'Sign in'}</button>
          </form>
          <p className="mt-5 text-dim">{isRegister ? 'Already have an account?' : 'New here?'} <button type="button" onClick={flip} className="font-semibold text-ink underline underline-offset-4">{isRegister ? 'Sign in' : 'Create an account'}</button></p>
          <h2 className="mt-10 font-semibold">Just looking? Step inside.</h2>
          <div className="mt-4 grid grid-cols-2 gap-4">
            <Block tone="violet" onClick={() => quickDemo('doctor')} className="!p-5 !rounded-3xl"><span className="font-semibold text-lg">Demo clinician</span><span className="text-dim text-sm mt-1">Read scans, see patients</span></Block>
            <Block tone="coral" onClick={() => quickDemo('patient')} className="!p-5 !rounded-3xl"><span className="font-semibold text-lg">Demo patient</span><span className="text-dim text-sm mt-1">See results, train memory</span></Block>
          </div>
        </div>
      </main>
    </div>
  );
}
