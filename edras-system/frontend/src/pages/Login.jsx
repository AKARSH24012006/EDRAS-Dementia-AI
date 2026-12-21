import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, Sun, Moon, AlertTriangle, CheckCircle2, ArrowLeft, ArrowRight, Stethoscope, HeartPulse, UserRound, Lock, Sparkles } from 'lucide-react';
import Logo from '../components/Logo';
import { Notice } from '../components/ui';
import { BackendStatus } from '../components/Shell';
import { http, isNetworkError, serverMessage } from '../lib/backend';
import { SAMPLE_SCANS, MODEL_FACTS } from '../lib/stages';

const NeuroBrain = lazy(() => import('../components/NeuroBrain'));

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

  const isDoc = loginType === 'doctor';
  return (
    <div className="min-h-screen relative lg:grid lg:grid-cols-[1.05fr_1fr]">
      <div className="aurora" aria-hidden="true" />

      {/* left: holo panel with the 3D brain */}
      <div className="hidden lg:flex holo holo-grid !rounded-none !rounded-r-[2.25rem] flex-col px-12 py-10 min-h-screen">
        <Link to="/" aria-label="EDRAS home"><Logo light /></Link>
        <div className="relative flex-1 min-h-[22rem] my-4">
          <div className="absolute inset-[12%] rounded-full bg-[radial-gradient(circle,rgba(59,130,246,.35),transparent_65%)] blur-2xl" aria-hidden="true" />
          <Suspense fallback={null}><NeuroBrain risk={20} controls className="absolute inset-0" /></Suspense>
        </div>
        <div className="max-w-md">
          <h2 className="text-[2rem] font-bold leading-tight text-white">Brain MRI analysis, <span className="grad-text">in seconds.</span></h2>
          <p className="mt-3 text-white/65 leading-relaxed">Score scans with a model tested on {MODEL_FACTS.testPatients} unseen patients, follow patients over time, and print reports for clinicians.</p>
          <div className="mt-6 flex gap-2">
            {SAMPLE_SCANS.map((s) => <img key={s.id} src={s.file} alt="" className="w-1/4 aspect-[2/1] object-cover rounded-lg border border-white/10" width="496" height="248" />)}
          </div>
        </div>
      </div>

      {/* right: form */}
      <div className="flex flex-col px-5 sm:px-10 py-6 min-h-screen">
        <div className="flex items-center justify-between">
          <Link to="/" className="lg:hidden" aria-label="EDRAS home"><Logo /></Link>
          <Link to="/" className="hidden lg:inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft className="w-4 h-4" />Back to home</Link>
          <div className="flex items-center gap-2">
            <BackendStatus />
            <button onClick={toggleTheme} className="btn btn-quiet !min-h-11 !w-11 !px-0" aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}>
              {theme === 'dark' ? <Sun className="w-[1.1rem] h-[1.1rem]" /> : <Moon className="w-[1.1rem] h-[1.1rem]" />}
            </button>
          </div>
        </div>

        <div className="flex-1 flex items-center py-8">
          <div className="w-full max-w-[27rem] mx-auto glass !bg-[var(--glass-strong)] p-6 sm:p-8 rise">
            <div className="grid grid-cols-2 p-1 rounded-2xl bg-blue-500/8 border border-blue-500/15" role="tablist" aria-label="Account type">
              {[['doctor', 'Clinician', Stethoscope], ['patient', 'Patient', HeartPulse]].map(([t, l, Icon]) => (
                <button key={t} role="tab" aria-selected={loginType === t} onClick={() => switchType(t)}
                  className={`flex items-center justify-center gap-2 min-h-11 rounded-xl text-sm font-semibold cursor-pointer transition-all ${loginType === t ? 'text-white bg-gradient-to-r from-cyan-600 via-blue-600 to-violet-600 shadow-[0_8px_20px_-10px_rgba(37,99,235,.9)]' : 'text-ink-2 hover:text-ink'}`}>
                  <Icon className="w-4 h-4" />{l}
                </button>
              ))}
            </div>

            <h1 className="mt-7 text-[1.9rem] font-bold leading-tight text-ink">{isRegister ? 'Create your account' : isDoc ? 'Welcome back, doctor' : 'Welcome back'}</h1>
            <p className="mt-1.5 text-muted">{isDoc ? 'Sign in to the clinical workspace.' : 'Sign in to your personal care space.'}</p>

            <form onSubmit={submit} className="mt-6 space-y-4">
              {isRegister && (
                <div>
                  <label htmlFor="full_name" className="label">Full name</label>
                  <input id="full_name" name="full_name" required value={form.full_name} onChange={change} className="field" autoComplete="name" />
                </div>
              )}
              <div>
                <label htmlFor="username" className="label">Username</label>
                <div className="relative">
                  <UserRound className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" aria-hidden="true" />
                  <input id="username" name="username" required value={form.username} onChange={change} className="field !pl-10" autoComplete="username" autoCapitalize="none" spellCheck="false" placeholder={isDoc ? 'dr_jenkins' : 'your username'} />
                </div>
              </div>
              {isRegister && (
                <div>
                  <label htmlFor="email" className="label">Email</label>
                  <input id="email" name="email" type="email" required value={form.email} onChange={change} className="field" autoComplete="email" />
                </div>
              )}
              {isRegister && isDoc && (
                <div>
                  <label htmlFor="role" className="label">Role</label>
                  <select id="role" name="role" value={form.role} onChange={change} className="field">
                    <option>Senior Neurologist</option><option>Neuro-Radiologist</option><option>Clinical Neuropsychologist</option><option>Memory Clinic Director</option>
                  </select>
                </div>
              )}
              <div>
                <label htmlFor="password" className="label">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" aria-hidden="true" />
                  <input id="password" name="password" type={showPassword ? 'text' : 'password'} required minLength={isRegister ? 6 : undefined} value={form.password} onChange={change} className="field !pl-10 pr-12" autoComplete={isRegister ? 'new-password' : 'current-password'} />
                  <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-1 top-1/2 -translate-y-1/2 btn btn-ghost !min-h-9 !px-2.5" aria-label={showPassword ? 'Hide password' : 'Show password'}>
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {error && <Notice tone="error" icon={AlertTriangle}>{error}</Notice>}
              {successMsg && <Notice tone="ok" icon={CheckCircle2}>{successMsg}</Notice>}

              <button type="submit" disabled={loading} className="btn btn-primary w-full !min-h-12 text-base">{loading ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'}{!loading && <ArrowRight className="w-4 h-4" />}</button>
            </form>

            <p className="mt-4 text-sm text-muted text-center">
              {isRegister ? 'Already have an account?' : 'New to EDRAS?'}{' '}
              <button onClick={() => { setIsRegister((r) => !r); setError(''); setSuccessMsg(''); }} className="font-semibold text-primary hover:underline underline-offset-4 cursor-pointer">{isRegister ? 'Sign in' : 'Create an account'}</button>
            </p>

            <div className="mt-6 pt-6 border-t border-[var(--line)]">
              <p className="text-sm text-muted text-center flex items-center justify-center gap-1.5"><Sparkles className="w-3.5 h-3.5 text-violet-500" />Just exploring? Use a demo account.</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button onClick={() => quickDemo('doctor')} className="btn btn-quiet">Demo clinician</button>
                <button onClick={() => quickDemo('patient')} className="btn btn-quiet">Demo patient</button>
              </div>
            </div>
          </div>
        </div>
        <p className="text-xs text-muted text-center">A student research project. Results are AI estimates, not a medical diagnosis.</p>
      </div>
    </div>
  );
}
