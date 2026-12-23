import { useEffect, useLayoutEffect, useRef } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { think } from './Lively';

const RAMP = [[8, 116, 156], [91, 63, 224], [196, 40, 150]];
const ramp = (t) => { const i = t < 0.5 ? 0 : 1, u = (Math.min(1, Math.max(0, t)) - i * 0.5) * 2; return RAMP[i].map((c, k) => Math.round(c + (RAMP[i + 1][k] - c) * u)); };
const STEP = 1 / 120, GAP = 8, REST = 53, R = 7.5, H = 72; // string node spacing, resting height, bead radius, canvas height

// The menu floats at the bottom. Under the words runs an elastic string carrying one bead from the brain.
// The bead leaps to the page you pick; letters and string react to it and to the pointer.
export default function Dock({ items }) {
  const wrap = useRef(null), list = useRef(null), cv = useRef(null), api = useRef(null);
  const { pathname } = useLocation();

  useLayoutEffect(() => {
    const ul = list.current, c = cv.current, ctx = c.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = 0, nodes = [], letters = [], raf = 0, last = 0, acc = 0, quiet = 0, first = true;
    const bead = { x: 0, from: 0, to: 0, t: 1, up: 0, squash: 0, sv: 0 }, mouse = { x: 0, on: 0, want: 0 };

    const measure = () => {
      W = ul.offsetWidth; if (!W) return;
      c.width = W * dpr; c.height = H * dpr; c.style.width = `${W}px`;
      nodes = [...Array(Math.ceil(W / GAP) + 1)].map(() => ({ y: 0, v: 0 }));
      letters = [...ul.querySelectorAll('.dock-l')].map((el) => ({ el, x: el.offsetLeft + el.offsetWidth / 2, y: 0, s: 1 }));
      go(true);
    };
    const go = (now) => {
      const a = ul.querySelector('[aria-current="page"]'); if (!a || !W) return;
      const x = a.offsetLeft + a.offsetWidth / 2, box = wrap.current;
      box.scrollTo({ left: x - box.clientWidth / 2, behavior: now || reduced ? 'auto' : 'smooth' });
      if (now || first || reduced) { Object.assign(bead, { x, from: x, to: x, t: 1, up: 0 }); first = false; } else if (Math.abs(x - bead.to) > 1) { Object.assign(bead, { from: bead.x, to: x, t: 0 }); kick(bead.x, -120); }
      if (reduced) { nodes.forEach((n, i) => { n.y = dip(i * GAP); }); draw(); } else wake();
    };
    const dip = (x) => 5.5 * Math.exp(-(((x - bead.x) / 24) ** 2)) * (bead.up < 1 ? 1 : 0) - 7 * mouse.on * Math.exp(-(((x - mouse.x) / 34) ** 2));
    const kick = (x, v) => nodes.forEach((n, i) => { n.v += v * Math.exp(-(((i * GAP - x) / 18) ** 2)); });
    const at = (x) => { const f = Math.max(0, Math.min(nodes.length - 1.001, x / GAP)), i = Math.floor(f); return nodes[i].y + (nodes[i + 1].y - nodes[i].y) * (f - i); };

    const step = () => {
      mouse.on += (mouse.want - mouse.on) * 0.09;
      if (bead.t < 1) {
        const span = Math.abs(bead.to - bead.from); bead.t = Math.min(1, bead.t + STEP / (0.42 + Math.min(0.3, span / 1600)));
        const t = bead.t, e = t * t * (3 - 2 * t); bead.x = bead.from + (bead.to - bead.from) * e; bead.up = 4 * t * (1 - t) * (26 + Math.min(12, span / 18));
        if (bead.t === 1) { bead.up = 0; kick(bead.x, 330); bead.sv = -9; think(); }
      }
      bead.sv += (-bead.squash * 420 - bead.sv * 13) * STEP; bead.squash += bead.sv * STEP;
      for (let i = 1; i < nodes.length - 1; i++) { const n = nodes[i]; n.v += ((nodes[i - 1].y + nodes[i + 1].y - 2 * n.y) * 2600 + (dip(i * GAP) - n.y) * 260 - n.v * 5.5) * STEP; }
      for (let i = 1; i < nodes.length - 1; i++) nodes[i].y += nodes[i].v * STEP;
    };
    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      const g = ctx.createLinearGradient(0, 0, W, 0); [0, 0.5, 1].forEach((t) => g.addColorStop(t, `rgb(${ramp(t).join(',')})`));
      ctx.strokeStyle = g; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
      const pt = (i) => [Math.max(4, Math.min(W - 4, i * GAP)), REST + 4 + nodes[i].y];
      ctx.moveTo(...pt(0)); for (let i = 1; i < nodes.length - 1; i++) { const [x, y] = pt(i), [u, v] = pt(i + 1); ctx.quadraticCurveTo(x, y, (x + u) / 2, (y + v) / 2); } ctx.stroke();
      const [r, gg, b] = ramp(bead.x / W), y = REST + 4 + at(bead.x) - R - 1 - bead.up, sq = 1 + bead.squash;
      ctx.save(); ctx.translate(bead.x, y + R * (1 - sq)); ctx.scale(1 / Math.sqrt(sq), sq);
      const b2 = ctx.createRadialGradient(-R * 0.35, -R * 0.45, 0, 0, 0, R); b2.addColorStop(0, '#fff'); b2.addColorStop(0.28, `rgb(${[r, gg, b].map((v) => Math.min(255, v + 70)).join(',')})`); b2.addColorStop(1, `rgb(${[r, gg, b].map((v) => Math.round(v * 0.72)).join(',')})`);
      ctx.fillStyle = b2; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill(); ctx.restore();
    };
    const tick = (now) => {
      raf = 0; acc = Math.min(0.05, acc + (now - last) / 1000); last = now;
      while (acc >= STEP) { step(); acc -= STEP; }
      draw();
      const fly = bead.t < 1;
      for (const l of letters) {
        const m = mouse.on * Math.exp(-(((l.x - mouse.x) / 30) ** 2)), q = fly ? Math.exp(-(((l.x - bead.x) / 20) ** 2)) : 0;
        const wob = nodes.length ? at(l.x) * 0.35 : 0; // the words ride the string a little
        const y = -6 * m + 7 * q + (Math.abs(wob) > 0.05 ? wob : 0), s = 1 + 0.24 * m - 0.14 * q;
        if (Math.abs(y - l.y) + Math.abs(s - l.s) * 20 > 0.02) { l.y = y; l.s = s; l.el.style.transform = `translateY(${y.toFixed(2)}px) scale(${s.toFixed(3)})`; }
      }
      const e = nodes.reduce((a, n) => a + Math.abs(n.v), 0) / nodes.length + Math.abs(bead.sv) * 4 + Math.abs(mouse.want - mouse.on) * 50;
      quiet = !fly && e < 0.6 ? quiet + 1 : 0; if (quiet < 20) raf = requestAnimationFrame(tick);
    };
    const wake = () => { quiet = 0; if (!raf && !reduced) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    const move = (e) => { if (e.pointerType === 'touch') return; mouse.x = e.clientX - ul.getBoundingClientRect().left; mouse.want = 1; wake(); };
    const out = () => { mouse.want = 0; wake(); };
    const down = (e) => { kick(e.clientX - ul.getBoundingClientRect().left, 160); wake(); };
    api.current = go;
    const ro = new ResizeObserver(measure); ro.observe(ul); ro.observe(wrap.current); document.fonts.ready.then(() => { if (api.current === go) measure(); });
    ul.addEventListener('pointermove', move); ul.addEventListener('pointerleave', out); ul.addEventListener('pointerdown', down);
    return () => { api.current = null; cancelAnimationFrame(raf); ro.disconnect(); ul.removeEventListener('pointermove', move); ul.removeEventListener('pointerleave', out); ul.removeEventListener('pointerdown', down); };
  }, [items]);
  useEffect(() => { api.current?.(false); }, [pathname]);

  return (
    <nav aria-label="Main" className="dock no-print">
      <div ref={wrap} className="dock-scroll">
        <ul ref={list}>
          {items.map(({ id, label }) => (
            <li key={id}><NavLink to={`/app/${id}`} className="dock-link"><span className="sr-only">{label}</span><span aria-hidden="true">{[...label].map((ch, i) => <span key={i} className="dock-l">{ch}</span>)}</span></NavLink></li>
          ))}
          <canvas ref={cv} aria-hidden="true" />
        </ul>
      </div>
    </nav>
  );
}
