import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, Sun, Moon, AlertTriangle, CheckCircle2, ArrowLeft } from 'lucide-react';
import Logo from '../components/Logo';
import { Notice } from '../components/ui';
import { BackendStatus } from '../components/Shell';
import { http, isNetworkError, serverMessage } from '../lib/backend';
import { SAMPLE_SCANS } from '../lib/stages';

const DEMO = {
  doctor: { username: 'dr_jenkins', full_name: 'Dr. Sarah Jenkins', role: 'doctor', email: 's.jenkins@edras-clinical.org', department: 'Department of Neurology & Cognitive Sciences' },
  patient: { username: 'eleanor_vance', full_name: 'Eleanor Vance', role: 'patient', email: 'eleanor.vance@care-portal.org', patient_uuid: 'EDRAS-PT-2026-4921' },
};

export default function Login({ onLoginSuccess, theme, toggleTheme }) {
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

  return (
    <div className="min-h-screen bg-paper lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="flex flex-col px-5 sm:px-10 py-6 min-h-screen">
        <div className="flex items-center justify-between">
          <Link to="/" aria-label="EDRAS home"><Logo /></Link>
          <button onClick={toggleTheme} className="btn btn-ghost !px-2.5" aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}>
            {theme === 'dark' ? <Sun className="w-[1.15rem] h-[1.15rem]" /> : <Moon className="w-[1.15rem] h-[1.15rem]" />}
          </button>
        </div>

        <div className="flex-1 flex items-center py-10">
          <div className="w-full max-w-[25rem] mx-auto">
            <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink mb-6"><ArrowLeft className="w-4 h-4" />Back to home</Link>
            <h1 className="display text-[2.3rem] leading-tight text-ink">{isRegister ? 'Create an account' : 'Sign in to EDRAS'}</h1>
            <p className="mt-2 text-ink-soft">{loginType === 'doctor' ? 'For clinicians and researchers.' : 'For patients and their families.'}</p>

            <div className="mt-6 grid grid-cols-2 p-1 rounded-lg bg-surface-2 border border-line" role="tablist" aria-label="Account type">
              {[['doctor', 'Clinician'], ['patient', 'Patient']].map(([t, l]) => (
                <button key={t} role="tab" aria-selected={loginType === t} onClick={() => switchType(t)}
                  className={`min-h-10 rounded-md text-sm font-semibold cursor-pointer transition-colors ${loginType === t ? 'bg-surface text-ink shadow-[var(--shadow-1)]' : 'text-muted hover:text-ink'}`}>{l}</button>
              ))}
            </div>

            <form onSubmit={submit} className="mt-6 space-y-4" noValidate={false}>
              {isRegister && (
                <div>
                  <label htmlFor="full_name" className="label">Full name</label>
                  <input id="full_name" name="full_name" required value={form.full_name} onChange={change} className="field" autoComplete="name" />
                </div>
              )}
              <div>
                <label htmlFor="username" className="label">Username</label>
                <input id="username" name="username" required value={form.username} onChange={change} className="field" autoComplete="username" autoCapitalize="none" spellCheck="false" />
              </div>
              {isRegister && (
                <div>
                  <label htmlFor="email" className="label">Email</label>
                  <input id="email" name="email" type="email" required value={form.email} onChange={change} className="field" autoComplete="email" />
                </div>
              )}
              {isRegister && loginType === 'doctor' && (
                <div>
                  <label htmlFor="role" className="label">Role</label>
                  <select id="role" name="role" value={form.role} onChange={change} className="field">
                    <option>Senior Neurologist</option>
                    <option>Neuro-Radiologist</option>
                    <option>Clinical Neuropsychologist</option>
                    <option>Memory Clinic Director</option>
                  </select>
                </div>
              )}
              <div>
                <label htmlFor="password" className="label">Password</label>
                <div className="relative">
                  <input id="password" name="password" type={showPassword ? 'text' : 'password'} required minLength={isRegister ? 6 : undefined} value={form.password} onChange={change} className="field pr-12" autoComplete={isRegister ? 'new-password' : 'current-password'} />
                  <button type="button" onClick={() => setShowPassword((s) => !s)} className="absolute right-1 top-1/2 -translate-y-1/2 btn btn-ghost !min-h-9 !px-2.5" aria-label={showPassword ? 'Hide password' : 'Show password'}>
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {error && <Notice tone="error" icon={AlertTriangle}>{error}</Notice>}
              {successMsg && <Notice tone="ok" icon={CheckCircle2}>{successMsg}</Notice>}

              <button type="submit" disabled={loading} className="btn btn-primary w-full">{loading ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'}</button>
            </form>

            <p className="mt-4 text-sm text-ink-soft">
              {isRegister ? 'Already have an account?' : 'New to EDRAS?'}{' '}
              <button onClick={() => { setIsRegister((r) => !r); setError(''); setSuccessMsg(''); }} className="font-semibold text-violet hover:underline underline-offset-4 cursor-pointer">{isRegister ? 'Sign in' : 'Create an account'}</button>
            </p>

            <div className="mt-8 pt-6 border-t border-line">
              <p className="text-sm text-ink-soft">Just looking around? Use a demo account. Nothing you do there is shared.</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button onClick={() => quickDemo('doctor')} className="btn btn-quiet">Demo clinician</button>
                <button onClick={() => quickDemo('patient')} className="btn btn-quiet">Demo patient</button>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 text-xs text-muted">
          <BackendStatus />
          <span>Not a medical diagnosis.</span>
        </div>
      </div>

      {/* right: quiet lightbox panel */}
      <div className="hidden lg:flex flex-col justify-center bg-black text-white px-12 py-10">
        <div className="max-w-[34rem] mx-auto w-full">
          <div className="grid grid-cols-2 gap-2">
            {SAMPLE_SCANS.map((s) => <img key={s.id} src={s.file} alt="" className="w-full aspect-[2/1] object-cover rounded" width="496" height="248" />)}
          </div>
          <p className="mt-6 display text-[1.65rem] leading-snug text-white">Four held-out patients, one for each stage. The model has never seen any of them.</p>
          <p className="mt-3 text-white/60 text-[0.95rem] leading-relaxed">Inside, you can score scans like these, track patients over time and print a report for a clinician.</p>
        </div>
      </div>
    </div>
  );
}
