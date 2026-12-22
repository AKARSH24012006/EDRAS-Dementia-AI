// Shared pieces for the signed-in pages.
import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { STAGES, stageMeta } from '../lib/stages';
import { WORLDS } from '../lib/worlds';
import Reveal from './Reveal';
import BeadName from './BeadName';
import { Pop, Typed, useInView } from './Lively';

export const Page = ({ children, className = '' }) => <div className={`max-w-[90rem] mx-auto px-5 sm:px-10 ${className}`}>{children}</div>;

const H1 = 'display text-[2.9rem] sm:text-[4.2rem] lg:text-[5rem]';

// Page opening: headline on the left, the living brain on the right (above, on phones).
export function Hero({ title, children, actions, brain = true, calm = false, hello, name, className = '' }) {
  return (
    <Page className={`${brain ? 'pt-[17rem] lg:pt-[13vh] lg:min-h-[34rem]' : 'pt-10 lg:pt-16'} pb-14 ${className}`}>
      <div className={name ? 'max-w-[41rem] lg:max-w-[min(38rem,42vw)]' : 'max-w-[41rem]'}>
        {name ? <BeadName hello={hello} name={name} title={title} /> : calm ? <Reveal as="h1" className={H1} text={title} /> : <Typed className={H1} text={title} />}
        {Array.isArray(children) && typeof children[0] === 'string' && children.length === 2 ? (
          <div className="mt-5">
            <Reveal as="p" className="text-[1.45rem] sm:text-[1.75rem] leading-snug font-semibold tracking-tight" delay={700} text={children[0]} />
            <Reveal as="p" className="lede mt-3" delay={1100}>{children[1]}</Reveal>
          </div>
        ) : children && <Reveal className="lede mt-6" delay={220}>{children}</Reveal>}
        {actions && <Reveal className="mt-8 flex flex-wrap gap-3 no-print" delay={360}>{actions}</Reveal>}
      </div>
    </Page>
  );
}

export function H2({ children, calm = false, className = '' }) {
  const c = `display text-[1.9rem] sm:text-[2.5rem] ${className}`;
  return calm ? <Reveal as="h2" className={c} text={children} /> : <Pop className={c} text={children} />;
}

export function StageName({ stage, className = '' }) {
  const m = stageMeta(stage);
  return <span className={`inline-flex items-center gap-2 whitespace-nowrap ${className}`}><span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: m.color }} aria-hidden="true" />{m.short}</span>;
}

// Where a result sits on the road from healthy to moderate.
export function StageScale({ stage }) {
  const at = stageMeta(stage).i;
  const [ref, on] = useInView(0.3, '0px');
  return (
    <div ref={ref} role="img" aria-label={`${stageMeta(stage).short}, step ${at + 1} of 4 from healthy to moderate`}>
      <div className="relative h-2 rounded-full" style={{ background: 'linear-gradient(90deg, var(--st0), var(--st1) 36%, var(--st2) 68%, var(--st3))' }}>
        <span className="absolute top-1/2 w-7 h-7 -translate-x-1/2 -translate-y-1/2 rounded-full scale-dot" style={{ left: `${on ? 12.5 + at * 25 : 2}%`, background: 'var(--w-ink)', boxShadow: '0 0 0 7px color-mix(in srgb, var(--w-ink) 20%, transparent)' }} />
      </div>
      <div className="mt-5 grid grid-cols-4 text-center text-sm text-dim">{STAGES.map((s, i) => <span key={s} className={i === at ? 'text-ink font-semibold' : ''}>{stageMeta(s).short}</span>)}</div>
    </div>
  );
}

export function ProbBars({ probs, predicted }) {
  if (!probs) return null;
  return (
    <ul className="space-y-5" aria-label="Probability of each stage">
      {STAGES.map((s) => {
        const p = Number(probs[s] ?? 0), m = stageMeta(s), top = s === predicted;
        return (
          <li key={s}>
            <div className={`flex items-baseline justify-between ${top ? 'text-ink font-semibold' : 'text-dim'}`}><span>{m.short}</span><span className="tnum">{(p * 100).toFixed(1)}%</span></div>
            <div className="mt-2 h-2 rounded-full overflow-hidden bg-line"><div className="h-full rounded-full bar-fill" style={{ width: `${Math.max(p * 100, 0.8)}%`, background: m.color, opacity: top ? 1 : 0.5 }} /></div>
          </li>
        );
      })}
    </ul>
  );
}

export function Modal({ open, onClose, title, children, width = 'max-w-2xl' }) {
  const ref = useRef(null), close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.activeElement;
    const onKey = (e) => {
      if (e.key === 'Escape') { close.current(); return; }
      if (e.key !== 'Tab') return;
      const f = [...ref.current.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea')].filter((x) => x.offsetParent);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => ref.current?.querySelector('input:not([type=file]):not([type=range]),select,textarea,button')?.focus());
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = ''; prev?.focus?.(); };
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center sm:p-5" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-black/65" onClick={onClose} />
      <div ref={ref} className={`relative w-full ${width} bg-solid rounded-t-[2rem] sm:rounded-[2rem] p-6 sm:p-9 max-h-[92vh] overflow-y-auto rise`}>
        <div className="flex items-start justify-between gap-4 mb-7">
          <h2 className="display text-[2rem]">{title}</h2>
          <button onClick={onClose} className="s-btn s-btn-text !min-h-11 !w-11 !p-0 shrink-0" aria-label="Close"><X className="w-5 h-5" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Note({ tone = 'info', children, className = '' }) {
  const c = { info: 'var(--w-b)', warn: 'var(--st1)', error: 'var(--bad)', ok: 'var(--ok)' }[tone];
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`flex gap-3 rounded-2xl px-4 py-3.5 text-[0.95rem] leading-relaxed ${className}`} style={{ background: `color-mix(in srgb, ${c} 14%, var(--w-panel))` }}>
      <span className="w-2 h-2 rounded-full mt-2 shrink-0" style={{ background: c }} aria-hidden="true" /><div>{children}</div>
    </div>
  );
}

export function WorldPicker({ world, setWorld, names = false }) {
  return (
    <div role="radiogroup" aria-label="Colour world" className="flex items-center gap-1">
      {Object.entries(WORLDS).map(([id, w]) => {
        const on = world === id;
        return (
          <button key={id} type="button" role="radio" aria-checked={on} aria-label={w.name} title={w.name} onClick={() => setWorld(id)}
            className={`flex items-center gap-2 rounded-full min-h-9 text-sm transition-colors ${names ? 'pl-1.5 pr-3' : 'px-1.5'} ${on ? 'bg-ink text-[var(--w-btn-ink)] font-semibold' : 'text-dim hover:text-ink'}`}>
            <span className="w-6 h-6 rounded-full" style={{ background: `conic-gradient(${w.c1}, ${w.c2}, ${w.c3}, ${w.c1})` }} aria-hidden="true" />
            {names && <span className={on ? '' : 'hidden sm:inline'}>{w.name}</span>}
          </button>
        );
      })}
    </div>
  );
}
