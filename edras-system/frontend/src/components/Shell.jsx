import { useEffect, useRef, useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  LayoutGrid, ScanLine, Users, Puzzle, Leaf, MessageCircle, Video, CreditCard, HeartHandshake,
  Sun, Moon, LogOut, UserRound, MoreHorizontal, X,
} from 'lucide-react';
import Logo from './Logo';
import { useBackendMode } from '../lib/backend';
import { initials } from '../lib/hooks';

const DOCTOR_NAV = [
  { group: 'Clinic', items: [
    { id: 'dashboard', label: 'Overview', icon: LayoutGrid },
    { id: 'scan-analysis', label: 'Scan analysis', icon: ScanLine },
    { id: 'patients', label: 'Patients', icon: Users },
  ] },
  { group: 'Wellness', items: [
    { id: 'brain-gym', label: 'Brain Gym', icon: Puzzle },
    { id: 'risk-plan', label: 'Risk plan', icon: Leaf },
    { id: 'ai-chatbot', label: 'Assistant', icon: MessageCircle },
  ] },
  { group: 'Care', items: [
    { id: 'telehealth', label: 'Telehealth', icon: Video },
    { id: 'subscriptions', label: 'Plans', icon: CreditCard },
  ] },
];
const PATIENT_NAV = [
  { group: 'You', items: [
    { id: 'patient-space', label: 'My space', icon: HeartHandshake },
    { id: 'telehealth', label: 'Telehealth', icon: Video },
  ] },
  { group: 'Wellness', items: [
    { id: 'brain-gym', label: 'Brain Gym', icon: Puzzle },
    { id: 'risk-plan', label: 'Risk plan', icon: Leaf },
    { id: 'ai-chatbot', label: 'Assistant', icon: MessageCircle },
  ] },
  { group: 'Account', items: [{ id: 'subscriptions', label: 'Plans', icon: CreditCard }] },
];
const MOBILE_MAIN = { doctor: ['dashboard', 'scan-analysis', 'patients', 'ai-chatbot'], patient: ['patient-space', 'brain-gym', 'ai-chatbot', 'telehealth'] };

export const navFor = (isPatient) => (isPatient ? PATIENT_NAV : DOCTOR_NAV);
export const allItems = (isPatient) => navFor(isPatient).flatMap((g) => g.items);

export function BackendStatus({ compact = false }) {
  const mode = useBackendMode();
  const map = {
    live: ['bg-st0', 'Model online', 'Results come from the trained model on the EDRAS server.'],
    waking: ['bg-st1', 'Starting server', 'The free server sleeps when idle and takes about a minute to start.'],
    checking: ['bg-st1', 'Connecting', 'Looking for the EDRAS server.'],
    demo: ['bg-muted', 'Demo mode', 'The server is unreachable. Data stays in this browser and scan results are rough estimates.'],
  }[mode];
  return (
    <span title={map[2]} className="inline-flex items-center gap-2 text-sm text-ink-soft" role="status">
      <span className={`w-2 h-2 rounded-full ${map[0]} ${mode === 'live' || mode === 'demo' ? '' : 'animate-pulse'}`} aria-hidden="true" />
      <span className={compact ? 'sr-only' : ''}>{map[1]}</span>
    </span>
  );
}

const linkCls = ({ isActive }) =>
  `flex items-center gap-3 rounded-lg px-3 min-h-10 text-[0.94rem] transition-colors ${isActive ? 'bg-violet-soft text-violet-ink font-semibold' : 'text-ink-soft hover:bg-surface-2 hover:text-ink'}`;

function ProfileMenu({ user, onOpenProfile, onLogout }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', close); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc); };
  }, [open]);
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu" aria-label="Account menu"
        className="flex items-center gap-2 rounded-full pl-1 pr-1 sm:pr-3 min-h-10 hover:bg-surface-2 cursor-pointer">
        {user?.profile_pic
          ? <img src={user.profile_pic} alt="" className="w-8 h-8 rounded-full object-cover" />
          : <span className="w-8 h-8 rounded-full bg-ink text-paper grid place-items-center text-xs font-bold">{initials(user?.full_name)}</span>}
        <span className="hidden sm:block text-sm font-semibold text-ink max-w-[10rem] truncate">{user?.full_name}</span>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 mt-2 w-60 bg-surface border border-line rounded-xl shadow-[var(--shadow-2)] p-1.5 z-50 rise">
          <div className="px-3 py-2 border-b border-line mb-1">
            <p className="text-sm font-semibold text-ink truncate">{user?.full_name}</p>
            <p className="text-xs text-muted truncate">{user?.role === 'patient' ? 'Patient account' : user?.department || 'Clinician account'}</p>
          </div>
          <button role="menuitem" onClick={() => { setOpen(false); onOpenProfile(); }} className="w-full flex items-center gap-2.5 px-3 min-h-10 rounded-lg text-sm text-ink hover:bg-surface-2 cursor-pointer"><UserRound className="w-4 h-4" />Edit profile</button>
          <button role="menuitem" onClick={onLogout} className="w-full flex items-center gap-2.5 px-3 min-h-10 rounded-lg text-sm text-ink hover:bg-surface-2 cursor-pointer"><LogOut className="w-4 h-4" />Sign out</button>
        </div>
      )}
    </div>
  );
}

export default function Shell({ user, theme, toggleTheme, onLogout, onOpenProfile, title, children }) {
  const isPatient = user?.role === 'patient';
  const groups = navFor(isPatient);
  const items = allItems(isPatient);
  const [moreOpen, setMoreOpen] = useState(false);
  const mobileMain = MOBILE_MAIN[isPatient ? 'patient' : 'doctor'].map((id) => items.find((i) => i.id === id));
  const home = isPatient ? '/app/patient-space' : '/app/dashboard';

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[15.5rem_1fr]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[80] btn btn-primary">Skip to content</a>

      {/* desktop sidebar */}
      <div className="hidden lg:block border-r border-line bg-surface no-print">
      <aside className="flex flex-col sticky top-0 h-screen px-4 py-5">
        <Link to={home} className="px-2 mb-7" aria-label="EDRAS home"><Logo /></Link>
        <nav aria-label="Main" className="flex-1 space-y-6 overflow-y-auto">
          {groups.map((g) => (
            <div key={g.group}>
              <p className="px-3 mb-1.5 text-xs font-semibold text-muted">{g.group}</p>
              <ul className="space-y-0.5">
                {g.items.map(({ id, label, icon: Icon }) => (
                  <li key={id}><NavLink to={`/app/${id}`} className={linkCls}><Icon className="w-[1.1rem] h-[1.1rem]" aria-hidden="true" />{label}</NavLink></li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="pt-4 border-t border-line px-2 space-y-3">
          <BackendStatus />
          <p className="text-xs text-muted leading-relaxed">A student research project. Results are estimates, not a diagnosis.</p>
        </div>
      </aside>
      </div>

      <div className="min-w-0 flex flex-col">
        {/* top bar */}
        <header className="sticky top-0 z-40 bg-paper/90 backdrop-blur border-b border-line no-print">
          <div className="flex items-center gap-3 px-4 sm:px-6 lg:px-8 h-14">
            <Link to={home} className="lg:hidden" aria-label="EDRAS home"><Logo sub={false} /></Link>
            <p className="hidden lg:block text-sm text-muted truncate">{title}</p>
            <div className="ml-auto flex items-center gap-1 sm:gap-2">
              <span className="lg:hidden"><BackendStatus compact /></span>
              <button onClick={toggleTheme} className="btn btn-ghost !px-2.5" aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}>
                {theme === 'dark' ? <Sun className="w-[1.15rem] h-[1.15rem]" /> : <Moon className="w-[1.15rem] h-[1.15rem]" />}
              </button>
              <ProfileMenu user={user} onOpenProfile={onOpenProfile} onLogout={onLogout} />
            </div>
          </div>
        </header>

        <main id="main" className="flex-1 pb-28 lg:pb-12">{children}</main>
      </div>

      {/* phone bottom bar */}
      <nav aria-label="Main" className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-surface border-t border-line safe-bottom no-print">
        <ul className="grid grid-cols-5">
          {mobileMain.map(({ id, label, icon: Icon }) => (
            <li key={id}>
              <NavLink to={`/app/${id}`} className={({ isActive }) => `flex flex-col items-center justify-center gap-1 h-16 text-[0.7rem] ${isActive ? 'text-violet font-semibold' : 'text-muted'}`}>
                <Icon className="w-5 h-5" aria-hidden="true" /><span className="truncate max-w-full px-1">{label}</span>
              </NavLink>
            </li>
          ))}
          <li>
            <button onClick={() => setMoreOpen(true)} className="w-full flex flex-col items-center justify-center gap-1 h-16 text-[0.7rem] text-muted cursor-pointer" aria-haspopup="dialog">
              <MoreHorizontal className="w-5 h-5" aria-hidden="true" />More
            </button>
          </li>
        </ul>
      </nav>

      {moreOpen && (
        <div className="lg:hidden fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label="All sections">
          <div className="absolute inset-0 bg-[rgba(18,20,25,0.5)]" onClick={() => setMoreOpen(false)} />
          <div className="absolute bottom-0 inset-x-0 bg-surface rounded-t-2xl p-4 pb-6 safe-bottom rise">
            <div className="flex items-center justify-between mb-3 px-1">
              <p className="font-semibold text-ink">All sections</p>
              <button onClick={() => setMoreOpen(false)} className="btn btn-ghost !px-2.5" aria-label="Close"><X className="w-5 h-5" /></button>
            </div>
            <ul className="grid grid-cols-2 gap-1">
              {items.map(({ id, label, icon: Icon }) => (
                <li key={id}><NavLink to={`/app/${id}`} onClick={() => setMoreOpen(false)} className={linkCls}><Icon className="w-[1.1rem] h-[1.1rem]" aria-hidden="true" />{label}</NavLink></li>
              ))}
            </ul>
            <div className="mt-4 px-3"><BackendStatus /></div>
          </div>
        </div>
      )}
    </div>
  );
}
