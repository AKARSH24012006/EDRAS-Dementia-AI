import { lessMotion } from '../lib/motion';
import { useEffect, useRef } from 'react';

const RAMP = [[8, 116, 156], [75, 47, 214], [176, 32, 140]]; // teal → violet → magenta, front to back of the brain
const mix = (t) => { const i = t < 0.5 ? 0 : 1, u = (t - i * 0.5) * 2; return RAMP[i].map((c, k) => Math.round(c + (RAMP[i + 1][k] - c) * u)); };

// The person's name, built from the same lit beads as the brain. Beads drop in and bounce;
// the pointer pushes them aside and they spring home. It sleeps when nothing is moving.
export default function BeadName({ hello, name, title }) {
  const box = useRef(null), cv = useRef(null);
  useEffect(() => {
    const el = box.current, c = cv.current, ctx = c.getContext('2d'), PAD = 48;
    const reduced = lessMotion();
    let beads = [], raf = 0, r = 4, W = 0, H = 0, dead = false, last = 0, born = 0, width = 0, first = true;
    const sprites = [], mouse = { x: -1e4, y: -1e4, v: 0 };
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    const build = () => {
      const w = el.clientWidth; if (!w || w === width) return; width = w;
      const font = (s) => `800 ${s}px "Inter Variable", Inter, system-ui, sans-serif`;
      const t = document.createElement('canvas'), g = t.getContext('2d', { willReadFrequently: true });
      const track = (s) => { if ('letterSpacing' in g) g.letterSpacing = `${0.012 * s}px`; };
      g.font = font(100); track(100);
      const fs = Math.min(w < 500 ? 104 : 176, (w / g.measureText(name).width) * 97);
      const h = Math.ceil(fs * 1.02); W = w; H = h;
      t.width = w; t.height = h; g.font = font(fs); track(fs); g.textBaseline = 'alphabetic'; g.fillText(name, 0, fs * 0.8);
      const px = g.getImageData(0, 0, w, h).data, end = g.measureText(name).width;
      const gap = Math.max(2.9, fs / 29); r = gap * 0.78;
      beads = [];
      for (let y = 0, row = 0; y < h; y += gap * 0.87, row += 1) for (let x = (row % 2) * gap * 0.5; x < w; x += gap) {
        if (px[(Math.floor(y) * w + Math.floor(x)) * 4 + 3] < 120) continue;
        const u = Math.min(1, x / end), still = reduced || !first;
        const jx = x + (Math.random() - 0.5) * gap * 0.42, jy = y + (Math.random() - 0.5) * gap * 0.42;
        beads.push({ hx: jx, hy: jy, x: still ? x : x + (Math.random() - 0.5) * 60, y: still ? y : y - 70 - Math.random() * 90, vx: 0, vy: 0, wait: still ? 0 : u * 0.75 + Math.random() * 0.22, s: still ? 1 : 0, c: Math.min(23, Math.floor(u * 24)), k: 0.8 + Math.random() * 0.45 });
      }
      first = false;
      for (let i = 0; i < 24; i++) {
        const S = sprites[i] || (sprites[i] = document.createElement('canvas')), d = Math.ceil(r * 2 * dpr * 1.3); S.width = d; S.height = d;
        const q = S.getContext('2d'), [R, G, B] = mix(i / 23), grd = q.createRadialGradient(d * 0.36, d * 0.3, 0, d / 2, d / 2, d / 2);
        const lit = (f) => `rgb(${[R, G, B].map((v) => Math.min(255, Math.round(v * f + (f > 1 ? 34 : 0)))).join(',')})`;
        grd.addColorStop(0, '#fff'); grd.addColorStop(0.16, lit(1.5)); grd.addColorStop(0.55, lit(1.02)); grd.addColorStop(1, lit(0.62));
        q.fillStyle = grd; q.beginPath(); q.arc(d / 2, d / 2, d / 2, 0, 7); q.fill();
      }
      c.width = (w + PAD * 2) * dpr; c.height = (h + PAD * 2) * dpr;
      c.style.cssText = `position:absolute;left:${-PAD}px;top:${-PAD}px;width:${w + PAD * 2}px;height:${h + PAD * 2}px;pointer-events:none`;
      el.style.height = `${h}px`; born = performance.now(); wake();
    };
    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, PAD * dpr, PAD * dpr); ctx.clearRect(-PAD, -PAD, W + PAD * 2, H + PAD * 2);
      for (const b of beads) if (b.s > 0.02) { const d = r * 2 * b.k * b.s; ctx.drawImage(sprites[b.c], b.x - d / 2, b.y - d / 2, d, d); }
    };
    const tick = (now) => {
      raf = 0; if (dead) return;
      const age = (now - born) / 1000; let left = Math.min(0.05, (now - last) / 1000), moving = age < 1.6; last = now;
      for (; left > 0; left -= 0.012) {
        const h = Math.min(left, 0.012);
        for (const b of beads) {
          if (age < b.wait) continue;
          b.s += (1 - b.s) * Math.min(1, h * 9);
          let fx = (b.hx - b.x) * 130 - b.vx * 11, fy = (b.hy - b.y) * 130 - b.vy * 11;
          const dx = b.x - mouse.x, dy = b.y - mouse.y, q = dx * dx + dy * dy;
          if (q < 2900) { const m = Math.sqrt(q) + 0.01, f = (1 - m / 54) * 5200; fx += (dx / m) * f; fy += (dy / m) * f; }
          b.vx += fx * h; b.vy += fy * h; b.x += b.vx * h; b.y += b.vy * h;
          if (Math.abs(b.vx) + Math.abs(b.vy) > 1.5) moving = true;
        }
      }
      draw(); if (moving) raf = requestAnimationFrame(tick);
    };
    const wake = () => { if (reduced) { draw(); return; } if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    const move = (e) => {
      if (e.pointerType === 'touch') return;
      const b = el.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, near = x > -60 && x < W + 60 && y > -60 && y < H + 60;
      if (near || mouse.x > -1e3) { mouse.x = near ? x : -1e4; mouse.y = near ? y : -1e4; wake(); }
    };
    const ro = new ResizeObserver(build);
    document.fonts.load('800 100px "Inter Variable"').catch(() => {}).then(() => { if (!dead) ro.observe(el); });
    window.addEventListener('pointermove', move);
    return () => { dead = true; cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener('pointermove', move); };
  }, [name]);
  return (
    <h1>
      <span className="sr-only">{title}</span>
      <span aria-hidden="true" className="block text-[1.75rem] sm:text-[2.4rem] font-semibold tracking-tight leading-none rise">{hello}</span>
      <span ref={box} aria-hidden="true" className="relative block mt-3 h-[5rem] sm:h-[9rem]"><canvas ref={cv} /></span>
    </h1>
  );
}
