import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Routes, Route, Navigate, useNavigate, useParams, useLocation } from 'react-router-dom';
import Shell, { allItems } from './components/Shell';
import Landing from './pages/Landing';
import Login from './pages/Login';
import { detectBackend } from './lib/backend';

// Each app page loads on demand, so the landing page stays small and fast.
const PAGES = {
  dashboard: lazy(() => import('./pages/Dashboard')),
  'scan-analysis': lazy(() => import('./pages/ScanAnalysis')),
  patients: lazy(() => import('./pages/Patients')),
  'patient-space': lazy(() => import('./pages/PatientPortal')),
  'ai-chatbot': lazy(() => import('./pages/AIChatbot')),
  telehealth: lazy(() => import('./pages/TelehealthRoom')),
  subscriptions: lazy(() => import('./pages/SubscriptionPlans')),
  'brain-gym': lazy(() => import('./pages/BrainGym')),
  'risk-plan': lazy(() => import('./pages/RiskPlan')),
};
const ProfileModal = lazy(() => import('./components/ProfileModal'));
const AccessDenied = lazy(() => import('./components/AccessDenied'));
const DOCTOR_ONLY = ['dashboard', 'scan-analysis', 'patients'];

function readSession() {
  try {
    const token = localStorage.getItem('edras_token');
    const user = JSON.parse(localStorage.getItem('edras_user') || 'null');
    return token && user ? { token, user } : { token: null, user: null };
  } catch { return { token: null, user: null }; }
}

function PageFallback() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8" role="status" aria-busy="true" aria-label="Loading">
      <div className="h-9 w-64 rounded-md bg-slate-400/20 animate-pulse" />
      <div className="mt-3 h-4 w-96 max-w-full rounded bg-slate-400/15 animate-pulse" />
      <div className="mt-8 grid gap-4 md:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="h-32 rounded-xl bg-slate-400/15 animate-pulse" />)}</div>
    </div>
  );
}

function AppPage({ session, theme, toggleTheme, onLogout, onUpdateUser }) {
  const { tab } = useParams();
  const navigate = useNavigate();
  const [profileOpen, setProfileOpen] = useState(false);
  const { user } = session;
  const isPatient = user?.role === 'patient';
  const items = allItems(isPatient);
  const item = items.find((i) => i.id === tab);
  const setActiveTab = useCallback((t) => navigate(`/app/${t}`), [navigate]);

  useEffect(() => { document.title = `${item?.label || 'EDRAS'} · EDRAS`; window.scrollTo(0, 0); }, [item]);

  const Page = PAGES[tab];
  if (!Page) return <Navigate to={isPatient ? '/app/patient-space' : '/app/dashboard'} replace />;
  const blocked = isPatient && DOCTOR_ONLY.includes(tab);

  return (
    <Shell user={user} theme={theme} toggleTheme={toggleTheme} onLogout={onLogout} onOpenProfile={() => setProfileOpen(true)} title={item?.label}>
      <Suspense fallback={<PageFallback />}>
        {blocked
          ? <AccessDenied onReturnToPatientSpace={() => setActiveTab('patient-space')} onSwitchToDoctorLogin={onLogout} />
          : <Page setActiveTab={setActiveTab} theme={theme} user={user} />}
        {profileOpen && <ProfileModal isOpen={profileOpen} onClose={() => setProfileOpen(false)} user={user} onUpdateUser={onUpdateUser} theme={theme} />}
      </Suspense>
    </Shell>
  );
}

export default function App() {
  const [session, setSession] = useState(readSession);
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem('edras_theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); } catch { return 'light'; }
  });
  const navigate = useNavigate();
  const location = useLocation();
  const signedOut = useRef(false);

  useEffect(() => { detectBackend(); }, []);
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#121419' : '#eef0f3');
    try { localStorage.setItem('edras_theme', theme); } catch { /* private mode */ }
  }, [theme]);
  useEffect(() => { if (location.pathname === '/') document.title = 'EDRAS · Dementia stage from brain MRI'; }, [location.pathname]);

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));

  // The /signin route redirects once a session exists, to the page that asked for sign-in if any.
  const handleLoginSuccess = (user, token) => { signedOut.current = false; setSession({ user, token }); };
  const handleLogout = () => {
    localStorage.removeItem('edras_token');
    localStorage.removeItem('edras_user');
    // Router navigation is a transition, so the guard below may render first: tell it this was a sign-out.
    signedOut.current = true;
    setSession({ user: null, token: null });
    navigate('/', { replace: true });
  };
  const handleUpdateUser = (data) => {
    setSession((s) => {
      const user = { ...s.user, ...data };
      localStorage.setItem('edras_user', JSON.stringify(user));
      return { ...s, user };
    });
  };

  const signedIn = !!session.token;
  const home = session.user?.role === 'patient' ? '/app/patient-space' : '/app/dashboard';
  const back = location.state?.from;
  const afterSignIn = back && back.startsWith('/app/') && !(session.user?.role === 'patient' && /\/app\/(dashboard|scan-analysis|patients)$/.test(back)) ? back : home;

  return (
    <Routes>
      <Route path="/" element={<Landing signedIn={signedIn} appHome={home} theme={theme} toggleTheme={toggleTheme} />} />
      <Route path="/signin" element={signedIn ? <Navigate to={afterSignIn} replace /> : <Login onLoginSuccess={handleLoginSuccess} theme={theme} toggleTheme={toggleTheme} />} />
      <Route path="/app" element={<Navigate to={signedIn ? home : '/signin'} replace />} />
      <Route path="/app/:tab" element={signedIn
        ? <AppPage session={session} theme={theme} toggleTheme={toggleTheme} onLogout={handleLogout} onUpdateUser={handleUpdateUser} />
        : signedOut.current ? <Navigate to="/" replace /> : <Navigate to="/signin" replace state={{ from: location.pathname }} />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
