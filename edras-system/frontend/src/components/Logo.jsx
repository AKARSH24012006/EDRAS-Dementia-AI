// EDRAS mark: an axial brain slice seen from above, with the two lateral
// ventricles (the fluid spaces that widen as tissue is lost).
export function LogoMark({ className = 'w-7 h-7' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="8" fill="var(--violet)" />
      <path d="M16 5.5c-5.6 0-9.5 4.3-9.5 10.5S10.4 26.5 16 26.5 25.5 22.2 25.5 16 21.6 5.5 16 5.5Z" fill="none" stroke="var(--on-violet)" strokeWidth="2" />
      <path d="M16 6.5v19" stroke="var(--on-violet)" strokeWidth="1.4" strokeLinecap="round" opacity=".7" />
      <path d="M13.6 11.8c-1.3 1.2-1.6 3.6-.6 5.5.5 1 1.6 1.2 1.7.1.2-1.6-.3-3.6-1.1-5.6Z" fill="var(--on-violet)" />
      <path d="M18.4 11.8c1.3 1.2 1.6 3.6.6 5.5-.5 1-1.6 1.2-1.7.1-.2-1.6.3-3.6 1.1-5.6Z" fill="var(--on-violet)" />
    </svg>
  );
}

export default function Logo({ sub = true }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark />
      <span className="leading-none">
        <span className="block font-bold text-[1.05rem] tracking-tight text-ink">EDRAS</span>
        {sub && <span className="block text-[0.72rem] text-muted mt-0.5">Dementia risk from MRI</span>}
      </span>
    </span>
  );
}
