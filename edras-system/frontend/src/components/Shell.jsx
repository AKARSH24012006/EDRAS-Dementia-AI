import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LogOut, UserRound } from 'lucide-react';
import { LogoMark } from './Logo';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import Backdrop from './Backdrop';
import Dock from './Dock';
import { lessMotion, setMotion } from '../lib/motion';
import { WorldPicker } from './ui';
import { BrainContext } from '../lib/brain';
import { useBackendMode } from '../lib/backend';
import { initials } from '../lib/hooks';

const BrainStage = lazy(() => import('./BrainStage'));

const DOCTOR = [
  { id: 'dashboard', label: 'Today' },
  { id: 'scan-analysis', label: 'Scan' },
  { id: 'patients', label: 'Patients' },
  { id: 'ai-chatbot', label: 'Assistant' },
  { id: 'brain-gym', label: 'Brain Gym' },
  { id: 'risk-plan', label: 'Risk Plan' },
  { id: 'telehealth', label: 'Telehealth' },
  { id: 'subscriptions', label: 'Plans' },
];
const PATIENT = [
  { id: 'patient-space', label: 'My Space' },
  { id: 'brain-gym', label: 'Brain Gym' },
  { id: 'risk-plan', label: 'Risk Plan' },
  { id: 'ai-chatbot', label: 'Assistant' },
  { id: 'telehealth', label: 'Telehealth' },
  { id: 'subscriptions', label: 'Plans' },
];
export const allItems = (isPatient) => (isPatient ? PATIENT : DOCTOR);

const STATUS = {
  live: ['var(--ok)', 'Model online', 'Results come from the trained model on the EDRAS server.'],
  waking: ['var(--st1)', 'Server waking up', 'The free server sleeps when idle and takes about a minute to start.'],
  checking: ['var(--st1)', 'Connecting', 'Looking for the EDRAS server.'],
  demo: ['var(--w-dim)', 'Demo mode', 'The server is unreachable. Data stays in this browser and scan results are rough estimates.'],
};
export function BackendStatus() {
  const [c, label, tip] = STATUS[useBackendMode()];
  return <span role="status" title={tip} className="inline-flex items-center gap-2 text-sm text-dim"><span className="w-2 h-2 rounded-full" style={{ background: c }} aria-hidden="true" />{label}</span>;
}

function AccountMenu({ user, world, setWorld, onOpenProfile, onLogout }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', away); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc); };
  }, [open]);
  const row = 'w-full flex items-center gap-3 px-3 min-h-12 rounded-2xl text-left hover:bg-line';
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={`${initials(user?.full_name)}, account menu`} className="block rounded-full">
        {user?.profile_pic ? <img src={user.profile_pic} alt="" className="w-11 h-11 rounded-full object-cover" />
          : <span className="w-11 h-11 rounded-full bg-ink text-[var(--w-btn-ink)] grid place-items-center text-sm font-bold">{initials(user?.full_name)}</span>}
      </button>
      {open && (
        <div className="absolute right-0 mt-3 w-72 bg-solid border border-[var(--w-panel-bd)] rounded-[1.75rem] p-2.5 z-50 rise shadow-2xl">
          <div className="px-3 pt-2 pb-3"><p className="font-semibold truncate">{user?.full_name}</p><p className="text-sm text-dim truncate">{user?.role === 'patient' ? 'Patient account' : 'Clinician account'}</p></div>
          <button onClick={() => { setOpen(false); onOpenProfile(); }} className={row}><UserRound className="w-4 h-4" />Edit profile</button>
          <button onClick={onLogout} className={row}><LogOut className="w-4 h-4" />Sign out</button>
          <button role="switch" aria-checked={!lessMotion()} onClick={() => setMotion(lessMotion())} className={`${row} justify-between`}><span>Animations</span><span className="toggle" aria-hidden="true" /></button>
          <div className="mt-2 px-3 pt-3 pb-1 border-t border-line flex items-center justify-between"><span className="text-sm text-dim">Colours</span><WorldPicker world={world} setWorld={setWorld} /></div>
          <div className="px-3 pb-2 pt-1"><BackendStatus /></div>
        </div>
      )}
    </div>
  );
}

export default function Shell({ user, world, setWorld, onLogout, onOpenProfile, children }) {
  const isPatient = user?.role === 'patient';
  const items = allItems(isPatient);
  const home = isPatient ? '/app/patient-space' : '/app/dashboard';
  const { pathname } = useLocation();
  // Glide instead of stepping with the wheel, and always open a new page at its top.
  const glide = useRef(null);
  useEffect(() => { if (lessMotion()) return undefined; const l = new Lenis({ autoRaf: true, lerp: 0.1, respectReducedMotion: false, prevent: (n) => !!n.closest?.('[role=dialog]') }); glide.current = l; return () => { l.destroy(); glide.current = null; }; }, []);
  useEffect(() => { glide.current?.scrollTo(0, { immediate: true, force: true }); }, [pathname]);

  const stage = useRef(null), pending = useRef({ opacity: 0 });
  const setPose = useCallback((p) => { pending.current = { form: 1, ...p }; stage.current?.set(pending.current); }, []);
  const attach = useCallback((h) => { stage.current = h; h?.set(pending.current); }, []);


  return (
    <BrainContext.Provider value={setPose}>
      <div className="story has-backdrop relative min-h-screen flex flex-col overflow-x-clip" data-page={pathname.split('/')[2]}>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[80] s-btn s-btn-main">Skip to content</a>
        <Backdrop page={pathname.split('/')[2]} />
        <Suspense fallback={null}><BrainStage ref={attach} world={world} parts initial={{ form: 0.62 }} className="app-stage" label="A 3D brain that reacts to what you do on this page. Drag to turn it." /></Suspense>

        <header className="relative z-40 no-print">
          <div className="max-w-[90rem] mx-auto px-5 sm:px-10 flex items-center h-20">
            <Link to={home} className="flex items-center gap-3 shrink-0" aria-label="EDRAS home"><LogoMark className="w-9 h-9" /><span className="font-semibold text-lg tracking-tight">EDRAS</span></Link>
            <div className="ml-auto"><AccountMenu user={user} world={world} setWorld={setWorld} onOpenProfile={onOpenProfile} onLogout={onLogout} /></div>
          </div>
        </header>

        <main id="main" className="relative z-10 flex-1 pb-16">{children}</main>

        <footer className="relative z-10 no-print"><p className="max-w-[90rem] mx-auto px-5 sm:px-10 pb-44 text-sm text-dim">EDRAS is a student research project at SRM Institute of Science and Technology. It estimates; it does not diagnose.</p></footer>

        <Dock items={items} />
      </div>
    </BrainContext.Provider>
  );
}
