// EDRAS UI kit. Small, consistent pieces shared by every page.
import { useEffect, useRef } from 'react';
import { X, Loader2 } from 'lucide-react';
import { STAGES, stageMeta } from '../lib/stages';

export function Button({ variant = 'primary', size = 'md', className = '', loading, children, ...props }) {
  const v = { primary: 'btn-primary', soft: 'btn-quiet', outline: 'btn-quiet', quiet: 'btn-quiet', ghost: 'btn-ghost', danger: 'bg-st3 text-white hover:opacity-90' }[variant] || 'btn-primary';
  return (
    <button className={`btn ${v} ${size === 'sm' ? 'btn-sm' : ''} ${size === 'lg' ? 'text-base px-5' : ''} ${className}`} disabled={loading || props.disabled} {...props}>
      {loading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

// Page title block. `badge` is accepted for older pages but no longer shown.
export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
      <div className="max-w-2xl">
        <h1 className="display text-[2rem] sm:text-[2.4rem] leading-[1.1] text-ink">{title}</h1>
        {subtitle && <p className="text-[0.98rem] text-ink-soft mt-2">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2 no-print">{actions}</div>}
    </div>
  );
}

export function Section({ title, aside, children, className = '' }) {
  return (
    <section className={`sheet p-5 sm:p-6 ${className}`}>
      {(title || aside) && (
        <div className="flex items-baseline justify-between gap-3 mb-4">
          {title && <h2 className="font-semibold text-[1.02rem] text-ink">{title}</h2>}
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}

export function Empty({ icon: Icon, title, children, action }) {
  return (
    <div className="text-center py-10 px-6">
      {Icon && <Icon className="w-8 h-8 mx-auto text-muted mb-3" aria-hidden="true" />}
      <p className="font-semibold text-ink">{title}</p>
      {children && <p className="text-sm text-muted mt-1 max-w-sm mx-auto">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function StageTag({ stage, size = 'md' }) {
  const m = stageMeta(stage);
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full font-semibold whitespace-nowrap ${m.bg} ${m.fg} ${size === 'sm' ? 'text-xs px-2 py-0.5' : 'text-sm px-2.5 py-1'}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${m.fill}`} aria-hidden="true" />
      {m.short}
    </span>
  );
}

// Four stage probabilities as horizontal bars, in stage order.
export function ProbBars({ probs, predicted, dark = false, animate = true, compact = false }) {
  if (!probs) return null;
  return (
    <ul className={compact ? 'space-y-2' : 'space-y-3'} aria-label="Probability of each stage">
      {STAGES.map((s) => {
        const p = Number(probs[s] ?? 0);
        const m = stageMeta(s);
        const top = s === predicted;
        return (
          <li key={s}>
            <div className={`flex items-baseline justify-between text-sm ${dark ? (top ? 'text-white' : 'text-white/75') : top ? 'text-ink' : 'text-muted'}`}>
              <span className={top ? 'font-semibold' : ''}>{m.short} <span className={`text-xs ${dark ? "text-white/70" : "text-muted"}`}>{m.cdr}</span></span>
              <span className="tnum font-semibold">{(p * 100).toFixed(1)}%</span>
            </div>
            <div className={`mt-1 h-2 rounded-full overflow-hidden ${dark ? 'bg-white/12' : 'bg-surface-2 border border-line'}`}>
              <div className={`h-full rounded-full ${m.fill} ${animate ? 'bar-fill' : ''}`} style={{ width: `${Math.max(p * 100, 0.8)}%`, opacity: top ? 1 : 0.55 }} />
            </div>
          </li>
        );
      })}
    </ul>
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
      <div className="absolute inset-0 bg-[rgba(18,20,25,0.55)]" onClick={onClose} />
      <div ref={ref} className={`relative w-full ${width} bg-surface border border-line shadow-[var(--shadow-2)] rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 max-h-[92vh] overflow-y-auto rise safe-bottom`}>
        <div className="flex items-center justify-between gap-4 mb-4">
          <h2 className="display text-2xl text-ink">{title}</h2>
          <button onClick={onClose} className="btn btn-ghost !min-h-10 !px-2.5" aria-label="Close"><X className="w-5 h-5" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Notice({ tone = 'info', children, icon: Icon }) {
  const t = { info: 'bg-violet-soft text-ink', warn: 'bg-st1-soft text-ink', error: 'bg-st3-soft text-ink', ok: 'bg-st0-soft text-ink' }[tone];
  const ic = { info: 'text-violet', warn: 'text-st1', error: 'text-st3', ok: 'text-st0' }[tone];
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`flex gap-2.5 items-start rounded-lg px-3.5 py-3 text-sm ${t}`}>
      {Icon && <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${ic}`} aria-hidden="true" />}
      <div>{children}</div>
    </div>
  );
}
