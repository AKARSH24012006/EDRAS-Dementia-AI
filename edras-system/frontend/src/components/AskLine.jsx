import { useEffect, useLayoutEffect, useRef } from 'react';
import { ArrowUp, Mic } from 'lucide-react';
import { lessMotion } from '../lib/motion';

const RAMP = [[8, 116, 156], [91, 63, 224], [196, 40, 150]];
const ramp = (t) => { const i = t < 0.5 ? 0 : 1, u = (Math.min(1, Math.max(0, t)) - i * 0.5) * 2; return RAMP[i].map((c, k) => Math.round(c + (RAMP[i + 1][k] - c) * u)); };
const STEP = 1 / 120, GAP = 9, R = 11, H = 64, REST = 36;

// You write on the page itself. The line under your words is an elastic string and a bead follows the last letter.
// Sending flicks the bead into the brain; it bounces on the string while the answer is on its way.
export default function AskLine({ value, onChange, onSend, busy, listening, onMic, boxRef }) {
  const cv = useRef(null), mirror = useRef(null), api = useRef(null), busyRef = useRef(busy);
  busyRef.current = busy;

  useLayoutEffect(() => {
    const c = cv.current, host = c.parentElement, ctx = c.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1), reduced = lessMotion();
    let W = 0, nodes = [], raf = 0, last = 0, acc = 0, quiet = 0, time = 0;
    const b = { x: R + 4, to: R + 4, v: 0, spin: 0, up: 0, uv: 0, away: 0 }, mouse = { x: 0, on: 0, want: 0 };
    const size = () => { const w = host.clientWidth; if (!w || w === W) return; W = w; c.width = w * dpr; c.height = H * dpr; nodes = [...Array(Math.ceil(w / GAP) + 1)].map(() => ({ y: 0, v: 0 })); if (reduced) still(); else wake(); };
    const dip = (x) => (b.away > 0 || b.up > 2 ? 0 : 7 * Math.exp(-(((x - b.x) / 30) ** 2))) - 9 * mouse.on * Math.exp(-(((x - mouse.x) / 60) ** 2));
    const kick = (x, v) => nodes.forEach((n, i) => { n.v += v * Math.exp(-(((i * GAP - x) / 24) ** 2)); });
    const at = (x) => { const f = Math.max(0, Math.min(nodes.length - 1.001, x / GAP)), i = Math.floor(f); return nodes[i].y + (nodes[i + 1].y - nodes[i].y) * (f - i); };
    const step = () => {
      time += STEP; mouse.on += (mouse.want - mouse.on) * 0.08;
      b.v += ((b.to - b.x) * 60 - b.v * 13) * STEP; b.x += b.v * STEP; b.spin += (b.v * STEP) / R;
      if (b.away > 0) { b.away -= STEP; if (b.away <= 0) { b.up = 34; b.uv = 0; } }
      else if (b.up > 0 || b.uv > 0) { b.uv -= 900 * STEP; b.up += b.uv * STEP; if (b.up <= 0) { b.up = 0; kick(b.x, 60 + Math.abs(b.uv) * 0.9); b.uv = busyRef.current ? 215 : Math.abs(b.uv) > 70 ? Math.abs(b.uv) * 0.42 : 0; } }
      else if (busyRef.current) b.uv = 215;
      for (let i = 1; i < nodes.length - 1; i++) { const n = nodes[i]; n.v += ((nodes[i - 1].y + nodes[i + 1].y - 2 * n.y) * 2600 + (dip(i * GAP) - n.y) * 600 - n.v * 7) * STEP; }
      for (let i = 1; i < nodes.length - 1; i++) nodes[i].y += nodes[i].v * STEP;
    };
    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      const g = ctx.createLinearGradient(0, 0, W, 0); [0, 0.5, 1].forEach((t) => g.addColorStop(t, `rgb(${ramp(t).join(',')})`));
      ctx.strokeStyle = g; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath();
      const pt = (i) => [Math.max(3, Math.min(W - 3, i * GAP)), REST + nodes[i].y]; ctx.moveTo(...pt(0));
      for (let i = 1; i < nodes.length - 1; i++) { const [x, y] = pt(i), [u, v] = pt(i + 1); ctx.quadraticCurveTo(x, y, (x + u) / 2, (y + v) / 2); } ctx.stroke();
      if (b.away > 0) return;
      const [r, gg, bl] = ramp(b.x / W); ctx.save(); ctx.translate(b.x, REST + at(b.x) - R - 1.5 - b.up);
      ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fillStyle = `rgb(${r},${gg},${bl})`; ctx.fill(); ctx.clip();
      ctx.rotate(b.spin); ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 3.8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-R, -R * 0.15); ctx.bezierCurveTo(-R * 0.3, -R * 0.95, R * 0.3, R * 0.95, R, R * 0.15); ctx.stroke(); ctx.rotate(-b.spin);
      const s = ctx.createRadialGradient(-R * 0.35, -R * 0.45, 0, 0, 0, R); s.addColorStop(0, 'rgba(255,255,255,.95)'); s.addColorStop(0.3, 'rgba(255,255,255,.18)'); s.addColorStop(0.65, 'rgba(20,8,60,.06)'); s.addColorStop(1, 'rgba(20,8,60,.5)');
      ctx.fillStyle = s; ctx.fillRect(-R, -R, R * 2, R * 2); ctx.restore();
    };
    const still = () => { b.x = b.to; nodes.forEach((n, i) => { n.y = dip(i * GAP); }); draw(); };
    const tick = (now) => {
      raf = 0; acc = Math.min(0.05, acc + (now - last) / 1000); last = now; while (acc >= STEP) { step(); acc -= STEP; } draw();
      const e = nodes.reduce((a, n) => a + Math.abs(n.v), 0) / nodes.length + Math.abs(b.v) + Math.abs(mouse.want - mouse.on) * 50;
      quiet = !busyRef.current && b.away <= 0 && b.up <= 0 && e < 0.6 ? quiet + 1 : 0; if (quiet < 20) raf = requestAnimationFrame(tick);
    };
    const wake = () => { if (!W) return; quiet = 0; if (reduced) { if (W) still(); return; } if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    api.current = {
      wake,
      follow: (x) => { const t = Math.max(R + 4, Math.min(W - R - 4, x)); if (Math.abs(t - b.to) > 0.5) { b.to = t; if (W && !reduced) kick(b.x, 26); } wake(); },
      launch: () => {
        if (reduced) return; const r = c.getBoundingClientRect(), wide = window.innerWidth >= 1024;
        const x0 = r.left + b.x, y0 = r.top + REST - R, x1 = window.innerWidth * (wide ? 0.76 : 0.5), y1 = wide ? Math.max(120, 330 - window.scrollY) : Math.max(60, 200 - window.scrollY);
        const el = document.createElement('span'), [q, w, z] = ramp(b.x / W); el.className = 'ask-shot'; el.style.setProperty('--c', `rgb(${q},${w},${z})`); el.setAttribute('aria-hidden', 'true'); document.body.append(el);
        const frames = [...Array(25)].map((_, i) => { const t = i / 24, e = t * t * (3 - 2 * t); return { transform: `translate(${x0 + (x1 - x0) * e}px, ${y0 + (y1 - y0) * e - Math.sin(Math.PI * t) * 130}px) scale(${1 + Math.sin(Math.PI * t) * 0.9 - t * 0.5})`, opacity: t > 0.9 ? (1 - t) * 10 : 1 }; });
        el.animate(frames, { duration: 720, easing: 'linear', fill: 'both' }).finished.catch(() => {}).then(() => { el.remove(); window.dispatchEvent(new CustomEvent('edras-tab', { detail: 1 })); window.dispatchEvent(new Event('edras-think')); });
        kick(b.x, 420); b.away = 0.85; b.x = b.to = R + 4; b.v = 0; wake();
      },
    };
    const move = (e) => { if (e.pointerType === 'touch') return; mouse.x = e.clientX - c.getBoundingClientRect().left; mouse.want = 1; wake(); }, out = () => { mouse.want = 0; wake(); };
    host.addEventListener('pointermove', move); host.addEventListener('pointerleave', out);
    const ro = new ResizeObserver(size); ro.observe(host);
    return () => { api.current = null; cancelAnimationFrame(raf); ro.disconnect(); host.removeEventListener('pointermove', move); host.removeEventListener('pointerleave', out); };
  }, []);

  // The mirror holds the same text in the same type, so its marker shows where the last letter sits.
  useLayoutEffect(() => {
    const box = boxRef.current, m = mirror.current; box.style.height = 'auto'; box.style.height = `${box.scrollHeight}px`;
    api.current?.follow(value ? m.lastChild.offsetLeft : 0);
    if (value) box.form.scrollIntoView({ block: 'nearest' }); // never write underneath the menu
  }, [value, boxRef]);
  useEffect(() => { api.current?.wake(); }, [busy]);

  const submit = (e) => { e?.preventDefault(); if (!value.trim() || busy) return; api.current?.launch(); onSend(); };
  return (
    <form onSubmit={submit} className="ask">
      <div className="flex items-end gap-2">
        <div className="relative flex-1 min-w-0">
          <textarea ref={boxRef} rows={1} aria-label="Your question" value={value} placeholder={listening ? 'Listening…' : 'Write it here'} enterKeyHint="send"
            onChange={(e) => onChange(e.target.value.replace(/\n/g, ' '))} onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) submit(e); }} className="ask-text" />
          <div ref={mirror} className="ask-text ask-mirror" aria-hidden="true">{value}<span>{'\u200b'}</span></div>
        </div>
        {onMic && <button type="button" onClick={onMic} aria-pressed={listening} aria-label={listening ? 'Stop voice input' : 'Ask by voice'} className={`ask-btn ${listening ? 'spectrum-deep text-white' : 'text-dim hover:text-ink'}`}><Mic className="w-6 h-6" /></button>}
        <button type="submit" disabled={!value.trim() || busy} aria-label="Send question" className="ask-btn ask-send"><ArrowUp className="w-6 h-6" /></button>
      </div>
      <div className="ask-string"><canvas ref={cv} aria-hidden="true" /></div>
    </form>
  );
}
