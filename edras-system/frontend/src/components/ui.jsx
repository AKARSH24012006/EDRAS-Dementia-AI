// EDRAS v3 UI kit: glass panels, gradient actions, stage tags and probability bars.
import { useEffect, useRef } from 'react';
import { X, Loader2 } from 'lucide-react';
import { STAGES, stageMeta } from '../lib/stages';

export function Button({ variant = 'primary', size = 'md', className = '', loading, children, ...props }) {
  const v = { primary: 'btn-primary', soft: 'btn-quiet', outline: 'btn-quiet', quiet: 'btn-quiet', ghost: 'btn-ghost', danger: 'bg-red-600 text-white hover:bg-red-700' }[variant] || 'btn-primary';
  return (
    <button className={`btn ${v} ${size === 'sm' ? 'btn-sm' : ''} ${className}`} disabled={loading || props.disabled} {...props}>
      {loading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function PageHeader({ badge, badgeIcon: Icon, title, subtitle, actions }) {
  return (
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
      <div className="max-w-2xl">
        {badge && <span className="chip mb-3">{Icon && <Icon className="w-3.5 h-3.5" aria-hidden="true" />}{badge}</span>}
        <h1 className="text-[1.9rem] sm:text-[2.3rem] font-bold leading-[1.12] text-ink">{title}</h1>
        {subtitle && <p className="text-[0.98rem] text-muted mt-2">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2 no-print">{actions}</div>}
    </div>
  );
}

export function Card({ title, icon: Icon, tone, aside, children, className = '' }) {
  return (
    <section className={`glass p-5 sm:p-6 ${className}`}>
      {(title || aside) && (
        <div className="flex items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-3">
            {Icon && <span className={`icon-tile !w-9 !h-9 !rounded-xl ${tone || ''}`}><Icon className="w-[1.05rem] h-[1.05rem]" aria-hidden="true" /></span>}
            {title && <h2 className="font-semibold text-[1.02rem] text-ink">{title}</h2>}
          </div>
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}

export function Empty({ icon: Icon, title, children, action }) {
  return (
    <div className="text-center py-12 px-6">
      {Icon && <span className="icon-tile mx-auto mb-4"><Icon className="w-5 h-5" aria-hidden="true" /></span>}
      <p className="font-semibold text-ink">{title}</p>
      {children && <p className="text-sm text-muted mt-1 max-w-sm mx-auto">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function StageTag({ stage, size = 'md', long = false }) {
  const m = stageMeta(stage);
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border font-semibold whitespace-nowrap ${m.bg} ${m.bd} ${m.fg} ${size === 'sm' ? 'text-xs px-2.5 py-0.5' : 'text-sm px-3 py-1'}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${m.fill}`} aria-hidden="true" />
      {long ? m.long : m.short}
    </span>
  );
}

export function ProbBars({ probs, predicted, dark = false, animate = true, compact = false }) {
  if (!probs) return null;
  return (
    <ul className={compact ? 'space-y-2.5' : 'space-y-3.5'} aria-label="Probability of each stage">
      {STAGES.map((s, i) => {
        const p = Number(probs[s] ?? 0);
        const m = stageMeta(s);
        const top = s === predicted;
        return (
          <li key={s}>
            <div className={`flex items-baseline justify-between text-sm ${dark ? (top ? 'text-white' : 'text-white/75') : top ? 'text-ink' : 'text-muted'}`}>
              <span className={top ? 'font-semibold' : ''}>{m.short} <span className={`text-xs ${dark ? 'text-white/60' : 'text-muted'}`}>{m.cdr}</span></span>
              <span className="tnum font-semibold">{(p * 100).toFixed(1)}%</span>
            </div>
            <div className={`mt-1.5 h-2.5 rounded-full overflow-hidden ${dark ? 'bg-white/10' : 'bg-slate-500/10'}`}>
              <div className={`h-full rounded-full bg-gradient-to-r ${m.grad} ${animate ? 'bar-fill' : ''}`}
                style={{ width: `${Math.max(p * 100, 1)}%`, opacity: top ? 1 : 0.55, animationDelay: `${i * 70}ms`, boxShadow: top ? `0 0 14px ${m.hex}99` : 'none' }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

// Circular gauge for confidence or accuracy.
export function Ring({ value, size = 120, stroke = 10, label, sub, dark = false }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, v = Math.max(0, Math.min(100, value));
  return (
    <div className="relative inline-grid place-items-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <defs>
          <linearGradient id={`ring-${size}`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#22d3ee" /><stop offset=".5" stopColor="#3b82f6" /><stop offset="1" stopColor="#8b5cf6" /></linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={dark ? 'rgba(255,255,255,.1)' : 'rgba(100,116,139,.15)'} strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={`url(#ring-${size})`} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - v / 100)} style={{ transition: 'stroke-dashoffset 1s cubic-bezier(.2,.7,.2,1)' }} />
      </svg>
      <div className="absolute text-center">
        <div className={`font-display font-bold tnum leading-none ${dark ? 'text-white' : 'text-ink'}`} style={{ fontSize: size * 0.22 }}>{label ?? `${Math.round(v)}%`}</div>
        {sub && <div className={`text-[0.7rem] mt-1 ${dark ? 'text-white/65' : 'text-muted'}`}>{sub}</div>}
      </div>
    </div>
  );
}

export function Modal({ open, onClose, title, children, width = 'max-w-2xl' }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => ref.current?.querySelector('input,select,textarea,button:not([aria-label="Close"])')?.focus());
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = ''; prev?.focus?.(); };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-slate-950/55 backdrop-blur-sm" onClick={onClose} />
      <div ref={ref} className={`relative w-full ${width} glass !bg-[var(--glass-strong)] !rounded-b-none sm:!rounded-[1.4rem] p-5 sm:p-7 max-h-[92vh] overflow-y-auto rise safe-bottom`}>
        <div className="flex items-center justify-between gap-4 mb-5">
          <h2 className="text-xl font-bold text-ink">{title}</h2>
          <button onClick={onClose} className="btn btn-ghost !min-h-10 !px-2.5" aria-label="Close"><X className="w-5 h-5" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Notice({ tone = 'info', children, icon: Icon }) {
  const t = {
    info: 'bg-blue-500/10 border-blue-500/25 text-ink',
    warn: 'bg-amber-500/12 border-amber-500/30 text-ink',
    error: 'bg-red-500/10 border-red-500/30 text-ink',
    ok: 'bg-emerald-500/10 border-emerald-500/30 text-ink',
  }[tone];
  const ic = { info: 'text-blue-600 dark:text-blue-300', warn: 'text-amber-600 dark:text-amber-300', error: 'text-red-600 dark:text-red-300', ok: 'text-emerald-600 dark:text-emerald-300' }[tone];
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`flex gap-2.5 items-start rounded-xl border px-3.5 py-3 text-sm ${t}`}>
      {Icon && <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${ic}`} aria-hidden="true" />}
      <div>{children}</div>
    </div>
  );
}

// Fade-and-rise as sections scroll into view (skipped for reduced motion via CSS).
export function useReveal(dep) {
  useEffect(() => {
    const els = document.querySelectorAll('.reveal:not(.in)');
    if (!('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('in')); return undefined; }
    const io = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.08 });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [dep]);
}
