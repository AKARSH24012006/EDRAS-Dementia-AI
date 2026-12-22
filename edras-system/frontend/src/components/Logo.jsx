// EDRAS mark: a brain outline whose right half becomes a neural network,
// on a cyan → blue → violet tile.
export function LogoMark({ className = 'w-10 h-10' }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="edras-g" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop stopColor="#22d3ee" /><stop offset=".5" stopColor="#3b82f6" /><stop offset="1" stopColor="#8b5cf6" />
        </linearGradient>
        <linearGradient id="edras-s" x1="0" y1="0" x2="0" y2="48" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fff" stopOpacity=".35" /><stop offset=".5" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="13" fill="url(#edras-g)" />
      <rect width="48" height="48" rx="13" fill="url(#edras-s)" />
      {/* left hemisphere: folded outline */}
      <path d="M23 11.5c-2.2-1.8-6-1.6-7.6.9-2.6-.3-4.8 1.8-4.6 4.4-2 1.1-2.8 3.7-1.7 5.7-1.3 1.6-1.2 4.1.4 5.5-.4 2.5 1.4 4.8 4 5 .9 2.3 3.6 3.4 5.8 2.4 1.2 1 2.6 1.3 3.7 1"
        fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M17 17.5c1.6.2 2.8 1.4 3 3M14.5 24.5c1.8-.6 3.8 0 4.8 1.6M18 31c.6-1.6 2.2-2.6 3.9-2.5" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" opacity=".85" />
      {/* right hemisphere: neural network */}
      <path d="M25 12v25M25 16l7-2.5M25 23l9.5-2M25 30l8 2.5M32 13.5l2.5 7M34.5 21l-1.5 11.5M33 32.5l-4 3.5" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity=".75" />
      <g fill="#fff">
        <circle cx="32" cy="13.5" r="2.1" /><circle cx="34.5" cy="21" r="2.4" /><circle cx="33" cy="32.5" r="2.1" />
        <circle cx="29" cy="36" r="1.6" /><circle cx="25" cy="23" r="1.6" />
      </g>
    </svg>
  );
}

export default function Logo({ sub = true, light = false, size = 'w-10 h-10' }) {
  return (
    <span className="inline-flex items-center gap-3">
      <LogoMark className={`${size} drop-shadow-[0_8px_16px_rgba(59,130,246,0.35)]`} />
      <span className="leading-none">
        <span className={`flex items-center gap-1.5 font-display font-bold text-[1.15rem] tracking-tight ${light ? 'text-white' : 'text-ink'}`}>
          EDRAS
          <span className={`text-[0.66rem] font-bold px-1.5 py-0.5 rounded-md ${light ? 'bg-white/12 text-cyan-100' : 'bg-blue-600 text-white'}`}>AI</span>
        </span>
        {sub && <span className={`block text-[0.72rem] mt-1 ${light ? 'text-white/60' : 'text-muted'}`}>Early dementia risk analysis</span>}
      </span>
    </span>
  );
}
