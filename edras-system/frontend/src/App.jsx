import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Routes, Route, Navigate, useNavigate, useParams, useLocation } from 'react-router-dom';
import Shell, { allItems } from './components/Shell';
import Landing from './pages/Landing';
import Login from './pages/Login';
import { detectBackend } from './lib/backend';
import { WORLDS } from './lib/worlds';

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
  return <div className="min-h-[60vh]" role="status" aria-busy="true"><span className="sr-only">Loading</span></div>;
}

function AppPage({ session, world, setWorld, onLogout, onUpdateUser }) {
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
    <Shell user={user} world={world} setWorld={setWorld} onLogout={onLogout} onOpenProfile={() => setProfileOpen(true)}>
      <Suspense fallback={<PageFallback />}>
        {blocked
          ? <AccessDenied onReturnToPatientSpace={() => setActiveTab('patient-space')} onSwitchToDoctorLogin={onLogout} />
          : <Page key={tab} setActiveTab={setActiveTab} user={user} />}
        {profileOpen && <ProfileModal isOpen={profileOpen} onClose={() => setProfileOpen(false)} user={user} onUpdateUser={onUpdateUser} />}
      </Suspense>
    </Shell>
  );
}

function useStoredWorld(key, fallback) {
  const [w, setW] = useState(() => { try { const v = localStorage.getItem(key); return WORLDS[v] ? v : fallback; } catch { return fallback; } });
  useEffect(() => { try { localStorage.setItem(key, w); } catch { /* private mode */ } }, [key, w]);
  return [w, setW];
}

export default function App() {
  const [session, setSession] = useState(readSession);
  // The landing page is dark by default, everything from sign-in onwards is light. Each remembers its own choice.
  const [landingWorld, setLandingWorld] = useStoredWorld('edras_world', 'bio');
  const [appWorld, setAppWorld] = useStoredWorld('edras_app_world', 'pearl');
  const navigate = useNavigate();
  const location = useLocation();
  const signedOut = useRef(false);
  const onLanding = location.pathname === '/';
  const world = onLanding ? landingWorld : appWorld;

  useEffect(() => { detectBackend(); }, []);
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.world = world; root.classList.toggle('dark', !WORLDS[world].light);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', getComputedStyle(root).getPropertyValue('--w-bg').trim());
  }, [world]);
  useEffect(() => { if (location.pathname === '/') document.title = 'EDRAS · Dementia stage from brain MRI'; }, [location.pathname]);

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
      <Route path="/" element={<Landing signedIn={signedIn} appHome={home} world={landingWorld} setWorld={setLandingWorld} />} />
      <Route path="/signin" element={signedIn ? <Navigate to={afterSignIn} replace /> : <Login onLoginSuccess={handleLoginSuccess} world={appWorld} setWorld={setAppWorld} />} />
      <Route path="/app" element={<Navigate to={signedIn ? home : '/signin'} replace />} />
      <Route path="/app/:tab" element={signedIn
        ? <AppPage session={session} world={appWorld} setWorld={setAppWorld} onLogout={handleLogout} onUpdateUser={handleUpdateUser} />
        : signedOut.current ? <Navigate to="/" replace /> : <Navigate to="/signin" replace state={{ from: location.pathname }} />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
