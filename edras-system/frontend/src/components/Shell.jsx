import { useEffect, useRef, useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  LayoutDashboard, ScanLine, Users, Puzzle, Leaf, MessageCircle, Video, CreditCard, HeartHandshake,
  Sun, Moon, LogOut, UserRound, MoreHorizontal, X, ChevronDown,
} from 'lucide-react';
import Logo from './Logo';
import { useBackendMode } from '../lib/backend';
import { initials } from '../lib/hooks';

const DOCTOR = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, main: true },
  { id: 'scan-analysis', label: 'MRI Scans', icon: ScanLine, main: true },
  { id: 'patients', label: 'Patients', icon: Users, main: true },
  { id: 'brain-gym', label: 'Brain Gym', icon: Puzzle, main: true },
  { id: 'risk-plan', label: 'Risk Plan', icon: Leaf, main: true },
  { id: 'ai-chatbot', label: 'Assistant', icon: MessageCircle },
  { id: 'telehealth', label: 'Telehealth', icon: Video },
  { id: 'subscriptions', label: 'Plans', icon: CreditCard },
];
const PATIENT = [
  { id: 'patient-space', label: 'My Space', icon: HeartHandshake, main: true },
  { id: 'brain-gym', label: 'Brain Gym', icon: Puzzle, main: true },
  { id: 'risk-plan', label: 'Risk Plan', icon: Leaf, main: true },
  { id: 'ai-chatbot', label: 'Assistant', icon: MessageCircle, main: true },
  { id: 'telehealth', label: 'Telehealth', icon: Video, main: true },
  { id: 'subscriptions', label: 'Plans', icon: CreditCard },
];
const MOBILE = { doctor: ['dashboard', 'scan-analysis', 'patients', 'ai-chatbot'], patient: ['patient-space', 'brain-gym', 'ai-chatbot', 'telehealth'] };

export const allItems = (isPatient) => (isPatient ? PATIENT : DOCTOR);

export function BackendStatus({ compact = false, light = false }) {
  const mode = useBackendMode();
  const map = {
    live: ['bg-emerald-400', 'AI live', 'Results come from the trained model on the EDRAS server.'],
    waking: ['bg-amber-400', 'Waking AI', 'The free server sleeps when idle and takes about a minute to start.'],
    checking: ['bg-amber-400', 'Connecting', 'Looking for the EDRAS server.'],
    demo: ['bg-slate-400', 'Demo mode', 'The server is unreachable. Data stays in this browser and scan results are rough estimates.'],
  }[mode];
  return (
    <span title={map[2]} role="status"
      className={`inline-flex items-center gap-2 rounded-full text-xs font-semibold ${compact ? 'p-1.5' : 'px-3 py-1.5'} ${light ? 'bg-white/8 text-white/85 border border-white/12' : 'bg-[var(--glass-strong)] text-ink-2 border border-[var(--line)]'}`}>
      <span className={`w-2 h-2 rounded-full ${map[0]} ${mode === 'live' ? 'live-dot' : mode === 'demo' ? '' : 'animate-pulse'}`} aria-hidden="true" />
      <span className={compact ? 'sr-only' : ''}>{map[1]}</span>
    </span>
  );
}

const pill = ({ isActive }) =>
  `relative flex items-center gap-2 px-3.5 min-h-10 rounded-xl text-[0.86rem] font-semibold whitespace-nowrap transition-all ${isActive
    ? 'text-white bg-gradient-to-r from-cyan-600 via-blue-600 to-violet-600 shadow-[0_8px_20px_-10px_rgba(37,99,235,.9)]'
    : 'text-ink-2 hover:text-ink hover:bg-blue-500/8'}`;

function useDismiss(open, setOpen) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', close); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc); };
  }, [open, setOpen]);
  return ref;
}

function MoreMenu({ items }) {
  const [open, setOpen] = useState(false);
  const ref = useDismiss(open, setOpen);
  if (!items.length) return null;
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu" className="flex items-center gap-1.5 px-3.5 min-h-10 rounded-xl text-[0.86rem] font-semibold text-ink-2 hover:text-ink hover:bg-blue-500/8 cursor-pointer">
        More<ChevronDown className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div role="menu" className="absolute left-0 mt-2 w-52 glass !bg-[var(--glass-strong)] p-1.5 z-50 rise">
          {items.map(({ id, label, icon: Icon }) => (
            <NavLink key={id} role="menuitem" to={`/app/${id}`} onClick={() => setOpen(false)}
              className={({ isActive }) => `flex items-center gap-2.5 px-3 min-h-10 rounded-lg text-sm ${isActive ? 'bg-blue-500/10 text-primary font-semibold' : 'text-ink hover:bg-blue-500/8'}`}>
              <Icon className="w-4 h-4" />{label}
            </NavLink>
          ))}
        </div>
      )}
    </div>
  );
}

function ProfileMenu({ user, onOpenProfile, onLogout }) {
  const [open, setOpen] = useState(false);
  const ref = useDismiss(open, setOpen);
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu" aria-label="Account menu"
        className="flex items-center gap-2.5 rounded-xl pl-1 pr-1 sm:pr-3 min-h-11 bg-[var(--glass-strong)] border border-[var(--line)] hover:border-blue-400/60 cursor-pointer transition-colors">
        {user?.profile_pic
          ? <img src={user.profile_pic} alt="" className="w-9 h-9 rounded-lg object-cover" />
          : <span className="w-9 h-9 rounded-lg grad-bg text-white grid place-items-center text-xs font-bold">{initials(user?.full_name)}</span>}
        <span className="hidden sm:block text-left leading-tight">
          <span className="block text-sm font-semibold text-ink max-w-[9rem] truncate">{user?.full_name}</span>
          <span className="block text-[0.7rem] text-muted">{user?.role === 'patient' ? 'Patient' : 'Clinician'}</span>
        </span>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 mt-2 w-60 glass !bg-[var(--glass-strong)] p-1.5 z-50 rise">
          <div className="px-3 py-2.5 border-b border-[var(--line)] mb-1">
            <p className="text-sm font-semibold text-ink truncate">{user?.full_name}</p>
            <p className="text-xs text-muted truncate">{user?.email || user?.username}</p>
          </div>
          <button role="menuitem" onClick={() => { setOpen(false); onOpenProfile(); }} className="w-full flex items-center gap-2.5 px-3 min-h-10 rounded-lg text-sm text-ink hover:bg-blue-500/8 cursor-pointer"><UserRound className="w-4 h-4" />Edit profile</button>
          <button role="menuitem" onClick={onLogout} className="w-full flex items-center gap-2.5 px-3 min-h-10 rounded-lg text-sm text-ink hover:bg-blue-500/8 cursor-pointer"><LogOut className="w-4 h-4" />Sign out</button>
        </div>
      )}
    </div>
  );
}

export default function Shell({ user, theme, toggleTheme, onLogout, onOpenProfile, children }) {
  const isPatient = user?.role === 'patient';
  const items = allItems(isPatient);
  const main = items.filter((i) => i.main);
  const more = items.filter((i) => !i.main);
  const mobile = MOBILE[isPatient ? 'patient' : 'doctor'].map((id) => items.find((i) => i.id === id));
  const [sheet, setSheet] = useState(false);
  const home = isPatient ? '/app/patient-space' : '/app/dashboard';

  return (
    <div className="min-h-screen flex flex-col">
      <div className="aurora" aria-hidden="true" />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[80] btn btn-primary">Skip to content</a>

      <header className="sticky top-0 z-40 no-print border-b border-[var(--line)] bg-[color-mix(in_srgb,var(--bg)_78%,transparent)] backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-[4.25rem] flex items-center gap-4">
          <Link to={home} aria-label="EDRAS home" className="shrink-0"><Logo sub={false} /></Link>
          <nav aria-label="Main" className="hidden lg:flex items-center gap-1 p-1 rounded-2xl bg-[var(--glass)] border border-[var(--glass-border)] shadow-[var(--shadow)] ml-2">
            {main.map(({ id, label, icon: Icon }) => (
              <NavLink key={id} to={`/app/${id}`} className={pill}><Icon className="w-4 h-4" aria-hidden="true" />{label}</NavLink>
            ))}
            <MoreMenu items={more} />
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden sm:inline-flex"><BackendStatus /></span>
            <span className="sm:hidden"><BackendStatus compact /></span>
            <button onClick={toggleTheme} className="btn btn-quiet !min-h-11 !w-11 !px-0" aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}>
              {theme === 'dark' ? <Sun className="w-[1.1rem] h-[1.1rem]" /> : <Moon className="w-[1.1rem] h-[1.1rem]" />}
            </button>
            <ProfileMenu user={user} onOpenProfile={onOpenProfile} onLogout={onLogout} />
          </div>
        </div>
      </header>

      <main id="main" className="flex-1 pb-28 lg:pb-14">{children}</main>

      <footer className="hidden lg:block no-print border-t border-[var(--line)] py-6 text-center text-xs text-muted">
        EDRAS · a UROP research project at SRM Institute of Science and Technology · Results are AI estimates, not a medical diagnosis.
      </footer>

      <nav aria-label="Main" className="lg:hidden fixed bottom-3 inset-x-3 z-40 no-print glass !bg-[var(--glass-strong)] !rounded-2xl safe-bottom">
        <ul className="grid grid-cols-5">
          {mobile.map(({ id, label, icon: Icon }) => (
            <li key={id}>
              <NavLink to={`/app/${id}`} className={({ isActive }) => `flex flex-col items-center justify-center gap-1 h-16 text-[0.68rem] font-semibold ${isActive ? 'text-primary' : 'text-muted'}`}>
                {({ isActive }) => (<>
                  <span className={`grid place-items-center w-10 h-7 rounded-full transition-colors ${isActive ? 'bg-blue-500/12' : ''}`}><Icon className="w-5 h-5" aria-hidden="true" /></span>
                  <span className="truncate max-w-full px-1">{label}</span>
                </>)}
              </NavLink>
            </li>
          ))}
          <li>
            <button onClick={() => setSheet(true)} className="w-full flex flex-col items-center justify-center gap-1 h-16 text-[0.68rem] font-semibold text-muted cursor-pointer" aria-haspopup="dialog">
              <span className="grid place-items-center w-10 h-7"><MoreHorizontal className="w-5 h-5" aria-hidden="true" /></span>More
            </button>
          </li>
        </ul>
      </nav>

      {sheet && (
        <div className="lg:hidden fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label="All sections">
          <div className="absolute inset-0 bg-slate-950/55 backdrop-blur-sm" onClick={() => setSheet(false)} />
          <div className="absolute bottom-0 inset-x-0 glass !bg-[var(--glass-strong)] !rounded-b-none p-4 pb-6 safe-bottom rise">
            <div className="flex items-center justify-between mb-3 px-1">
              <p className="font-semibold text-ink">All sections</p>
              <button onClick={() => setSheet(false)} className="btn btn-ghost !px-2.5" aria-label="Close"><X className="w-5 h-5" /></button>
            </div>
            <ul className="grid grid-cols-2 gap-2">
              {items.map(({ id, label, icon: Icon }) => (
                <li key={id}>
                  <NavLink to={`/app/${id}`} onClick={() => setSheet(false)} className={({ isActive }) => `flex items-center gap-3 px-3 min-h-12 rounded-xl text-sm font-semibold ${isActive ? 'bg-blue-500/12 text-primary' : 'text-ink bg-blue-500/5'}`}>
                    <Icon className="w-[1.1rem] h-[1.1rem]" aria-hidden="true" />{label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
