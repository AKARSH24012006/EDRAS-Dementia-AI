// Text and numbers that arrive with some life. All of them replay when scrolled back into view,
// and all of them show their final state straight away when reduced motion is on.
import { useEffect, useRef, useState } from 'react';

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const think = () => window.dispatchEvent(new Event('edras-think')); // sends a ripple through the brain

export function useInView(amount = 0.3) {
  const ref = useRef(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver((es) => {
      const e = es[es.length - 1];
      if (!e.isIntersecting) setOn(false); else if (e.intersectionRatio >= amount) setOn(true);
    }, { threshold: [0, amount], rootMargin: '0px 0px -6% 0px' });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [amount]);
  return [ref, on];
}

// Typed like a person would: uneven keystrokes, a breath after commas. The untyped part keeps its space.
export function Typed({ as: Tag = 'h1', text, className = '' }) {
  const [n, setN] = useState(() => (still() ? text.length : 0));
  useEffect(() => {
    if (still()) { setN(text.length); return undefined; }
    let i = 0, t;
    setN(0);
    const step = () => {
      i += 1; setN(i);
      const c = text[i - 1];
      if (c === ' ' || i === text.length) think();
      if (i < text.length) t = setTimeout(step, c === ',' ? 300 : c === ' ' ? 95 : 42 + Math.random() * 58);
    };
    t = setTimeout(step, 420);
    return () => clearTimeout(t);
  }, [text]);
  return <Tag className={className}><span>{text.slice(0, n)}</span><span className={`caret ${n >= text.length ? 'is-done' : ''}`} aria-hidden="true" /><span className="opacity-0">{text.slice(n)}</span></Tag>;
}

// Letters spring up one by one, each from its own angle.
export function Pop({ as: Tag = 'h2', text, className = '' }) {
  const [ref, on] = useInView();
  let k = 0;
  return (
    <Tag ref={ref} className={`${className} pop ${on ? 'is-in' : ''}`}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{text.split(' ').map((w, i) => <span key={i}>{i > 0 && ' '}<span className="inline-block whitespace-nowrap">{[...w].map((c, j) => { k += 1; return <span key={j} className="pop-l" style={{ '--i': k, '--r': `${((k * 47) % 50) - 25}deg` }}>{c}</span>; })}</span></span>)}</span>
    </Tag>
  );
}

// A highlighter stroke drawn behind the words that matter.
export function Mark({ children, color = 'var(--mark, #ffd15c)' }) {
  const [ref, on] = useInView();
  return <mark ref={ref} className={`marker ${on ? 'is-in' : ''}`} style={{ '--c': color }}>{children}</mark>;
}

export function CountUp({ to, on }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!on) { setV(0); return undefined; }
    if (still()) { setV(to); return undefined; }
    let raf; const t0 = performance.now();
    const f = (t) => { const p = Math.min(1, (t - t0) / 1100); setV(Math.round(to * (1 - (1 - p) ** 3))); if (p < 1) raf = requestAnimationFrame(f); };
    raf = requestAnimationFrame(f);
    return () => cancelAnimationFrame(raf);
  }, [to, on]);
  return <><span aria-hidden="true">{v}</span><span className="sr-only">{to}</span></>;
}

/* ---- small loops that show what a next step feels like ---- */
export const CardsDemo = () => (
  <span className="flex gap-2.5" aria-hidden="true">
    {['●', '▲', '■', '▲'].map((s, i) => <span key={i} className={`flip-card ${i % 2 ? 'is-pair' : ''}`} style={{ animationDelay: `${i * 0.35}s` }}><span className="flip-back" /><span className="flip-face">{s}</span></span>)}
  </span>
);

export const DotsDemo = ({ marked = 0 }) => (
  <span className="grid grid-cols-7 gap-2 w-fit" aria-hidden="true">
    {[...Array(14)].map((_, i) => <span key={i} className={marked ? `w-6 h-6 rounded-full ${i < marked ? 'bg-ink' : 'bg-line'}` : 'dot-demo'} style={{ animationDelay: `${i * 0.13}s` }} />)}
  </span>
);

const TALK = [['What is MoCA?', 'A 10-minute memory check.'], ['Does sleep help?', 'Yes. Aim for 7 hours.'], ['Is this a diagnosis?', 'No, only a doctor can say.']];
export function ChatDemo() {
  const [s, setS] = useState(() => (still() ? { i: 0, n: 99, a: true } : { i: 0, n: 0, a: false }));
  useEffect(() => {
    if (still()) return undefined;
    const q = TALK[s.i][0];
    const t = setTimeout(() => setS(s.n < q.length ? { ...s, n: s.n + 1 } : !s.a ? { ...s, a: true } : { i: (s.i + 1) % TALK.length, n: 0, a: false }), s.n < q.length ? 65 : s.a ? 2600 : 650);
    return () => clearTimeout(t);
  }, [s]);
  return (
    <span className="flex flex-col gap-2 h-full text-[0.95rem]" aria-hidden="true">
      <span className="self-end rounded-2xl rounded-br-md bg-ink text-white px-3.5 py-1.5 min-h-9">{TALK[s.i][0].slice(0, s.n)}<span className="caret" /></span>
      {s.a && <span key={s.i} className="pop-in self-start rounded-2xl rounded-bl-md bg-white px-3.5 py-1.5">{TALK[s.i][1]}</span>}
    </span>
  );
}
