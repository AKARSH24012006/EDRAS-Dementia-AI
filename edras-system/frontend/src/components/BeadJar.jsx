import { lessMotion } from '../lib/motion';
import { useEffect, useRef } from 'react';
import { FACTORS, TOTAL } from '../lib/riskFactors';

const COL = { rest: [158, 156, 170], idle: [110, 84, 230], yes: [240, 92, 60], managed: [22, 160, 104], no: [226, 220, 244] };

// 100 beads for 100 dementia cases. Each factor owns as many beads as its share.
// "Applies to me" floats to the top, and the pointer can stir the jar.
export default function BeadJar({ answers, current, className = '' }) {
  const box = useRef(null), cv = useRef(null), api = useRef({});
  useEffect(() => {
    const el = box.current, c = cv.current, ctx = c.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1);
    const reduced = lessMotion();
    const beads = [];
    FACTORS.forEach((f) => { for (let i = 0; i < f.paf; i++) beads.push({ f: f.id }); });
    while (beads.length < 100) beads.push({ f: null });
    for (let i = beads.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [beads[i], beads[j]] = [beads[j], beads[i]]; }
    let W = 0, H = 0, R = 16, raf = 0, last = 0, calm = 0, ready = false, seen = false, hot = null, state = {};
    const mouse = { x: -999, y: -999, vx: 0, vy: 0 };
    const sprites = {};
    const paint = () => {
      Object.entries(COL).forEach(([k, [r, g, b]]) => {
        const d = Math.ceil(R * 2 * dpr), S = document.createElement('canvas'); S.width = d; S.height = d;
        const q = S.getContext('2d'), grd = q.createRadialGradient(d * 0.35, d * 0.28, 0, d / 2, d / 2, d / 2);
        const m = (f, a = 0) => `rgb(${[r, g, b].map((v) => Math.min(255, Math.round(v * f + a))).join(',')})`;
        grd.addColorStop(0, '#fff'); grd.addColorStop(0.18, m(1.2, 50)); grd.addColorStop(0.6, m(1)); grd.addColorStop(1, m(0.66));
        q.fillStyle = grd; q.beginPath(); q.arc(d / 2, d / 2, d / 2, 0, 7); q.fill(); sprites[k] = S;
      });
    };
    const kind = (b) => (!b.f ? 'rest' : state[b.f] || 'idle');
    const size = () => {
      const w = el.clientWidth, h = el.clientHeight; if (!w || !h || (w === W && h === H)) return;
      W = w; H = h; c.width = w * dpr; c.height = h * dpr; R = Math.sqrt((w * h * 0.6) / (100 * Math.PI)); paint();
      beads.forEach((b, i) => { if (!ready || b.x > w || b.y > h) { b.x = R + Math.random() * (w - R * 2); b.y = reduced ? h - R - Math.random() * h * 0.7 : -R - i * R * 0.75; b.vx = 0; b.vy = 0; } b.r = R * (0.86 + ((i * 37) % 20) / 100); });
      ready = true; if (reduced) { for (let i = 0; i < 700; i++) step(0.016); draw(); } else wake();
    };
    const step = (h) => {
      for (const b of beads) {
        const k = kind(b), g = k === 'yes' ? -620 : 900;
        b.vy += g * h; const dx = b.x - mouse.x, dy = b.y - mouse.y, q = dx * dx + dy * dy;
        if (q < 4900) { const m = Math.sqrt(q) + 0.1; b.vx += (dx / m) * 2600 * h + mouse.vx * 5 * h; b.vy += (dy / m) * 2600 * h + mouse.vy * 5 * h; }
        b.vx *= 0.985; b.vy *= 0.985; b.x += b.vx * h; b.y += b.vy * h;
      }
      for (let n = 0; n < 3; n++) {
        for (let i = 0; i < 100; i++) for (let j = i + 1; j < 100; j++) {
          const a = beads[i], b = beads[j], dx = b.x - a.x, dy = b.y - a.y, s = a.r + b.r, q = dx * dx + dy * dy;
          if (q >= s * s || q === 0) continue;
          if ((kind(a) === 'yes') !== (kind(b) === 'yes')) continue; // risers pass straight through the pile
          const d = Math.sqrt(q), nx = dx / d, ny = dy / d, p = (s - d) * 0.5; a.x -= nx * p; a.y -= ny * p; b.x += nx * p; b.y += ny * p;
          const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (v < 0) { const t = v * 0.6; a.vx += nx * t; a.vy += ny * t; b.vx -= nx * t; b.vy -= ny * t; }
        }
        for (const b of beads) {
          if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * 0.35; } if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx) * 0.35; }
          if (b.y > H - b.r) { b.y = H - b.r; b.vy = -Math.abs(b.vy) * 0.3; } if (b.y < b.r + 16 && kind(b) === 'yes') { b.y = b.r + 16; b.vy = Math.abs(b.vy) * 0.3; }
          // rounded corners of the glass
          const C = 54, cx = b.x < C ? C : b.x > W - C ? W - C : null, cy = b.y > H - C ? H - C : b.y < C && kind(b) === 'yes' ? C : null;
          if (cx !== null && cy !== null) { const ex = b.x - cx, ey = b.y - cy, e = Math.sqrt(ex * ex + ey * ey), lim = C - b.r; if (e > lim) { b.x = cx + (ex / e) * lim; b.y = cy + (ey / e) * lim; b.vx *= 0.8; b.vy *= 0.8; } }
        }
      }
    };
    const draw = (t = 0) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      for (const b of beads) {
        const on = b.f && b.f === hot, r = b.r * (on ? 1.05 + 0.05 * Math.sin(t / 190) : 1);
        ctx.globalAlpha = kind(b) === 'rest' ? 0.55 : 1; ctx.drawImage(sprites[kind(b)], b.x - r, b.y - r, r * 2, r * 2); ctx.globalAlpha = 1;
        if (on) { ctx.lineWidth = 3; ctx.strokeStyle = '#1b1238'; ctx.beginPath(); ctx.arc(b.x, b.y, r - 1.5, 0, 7); ctx.stroke(); }
      }
    };
    const tick = (now) => {
      raf = 0; if (!seen) return;
      let left = Math.min(0.033, (now - last) / 1000); last = now;
      for (; left > 0; left -= 0.0085) step(Math.min(left, 0.0085));
      mouse.vx *= 0.8; mouse.vy *= 0.8; draw(now);
      const e = beads.reduce((a, b) => a + Math.abs(b.vx) + Math.abs(b.vy), 0) / 100; calm = e < 14 ? calm + 1 : 0;
      if (calm < 90 || hot) raf = requestAnimationFrame(tick);
    };
    const wake = () => { calm = 0; if (!raf && seen && !reduced) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    api.current.set = (a, id) => {
      const changed = Object.keys({ ...a, ...state }).filter((k) => a[k] !== state[k]);
      state = { ...a }; if (id !== hot) { hot = id; beads.forEach((b) => { if (b.f === id && ready && !reduced) { b.vy -= 260 + Math.random() * 160; b.vx += (Math.random() - 0.5) * 160; } }); }
      beads.forEach((b) => { if (changed.includes(b.f)) { b.vy -= 180; b.vx += (Math.random() - 0.5) * 220; } });
      if (reduced && ready) { for (let i = 0; i < 400; i++) step(0.016); draw(); } else wake();
    };
    const move = (e) => { const q = c.getBoundingClientRect(), x = e.clientX - q.left, y = e.clientY - q.top; mouse.vx = (x - mouse.x) * 20; mouse.vy = (y - mouse.y) * 20; if (mouse.x < -900) { mouse.vx = 0; mouse.vy = 0; } mouse.x = x; mouse.y = y; wake(); };
    const out = () => { mouse.x = -999; mouse.y = -999; };
    el.addEventListener('pointermove', move); el.addEventListener('pointerleave', out);
    const ro = new ResizeObserver(size); ro.observe(el);
    const io = new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; if (seen) wake(); }); io.observe(el);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', out); };
  }, []);
  useEffect(() => { api.current.set?.(answers, current); }, [answers, current]);

  const sum = (v) => FACTORS.filter((f) => answers[f.id] === v).reduce((a, f) => a + f.paf, 0);
  return (
    <div className={`jar ${className}`} role="img" aria-label={`A jar of 100 beads for 100 dementia cases. ${TOTAL} belong to the 14 factors. ${sum('yes')} belong to factors that apply to you and ${sum('managed')} to factors you are handling.`}>
      <span className="jar-lid" /><div ref={box} className="jar-glass"><canvas ref={cv} /></div>
    </div>
  );
}
