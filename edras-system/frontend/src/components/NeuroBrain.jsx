import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

/**
 * NeuroBrain: a WebGL point-cloud brain.
 * Cortex (two hemispheres with folds), temporal lobes, cerebellum and brainstem,
 * plus the two structures that change first in dementia: the hippocampi and the
 * lateral ventricles. Those glow green → amber → red with `risk` (0–100).
 * Drag to rotate. Pauses off-screen. Respects reduced motion.
 */

const REGIONS = [
  { id: -1, label: 'Full brain' },
  { id: 0, label: 'Cortex' },
  { id: 1, label: 'Hippocampus' },
  { id: 2, label: 'Ventricles' },
];

function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function buildBrain() {
  const R = rng(7);
  const pos = [], col = [], size = [], phase = [], region = [];
  const cFront = new THREE.Color('#22d3ee'), cTop = new THREE.Color('#3b82f6'), cBack = new THREE.Color('#a78bfa');
  const tmp = new THREE.Color();
  const push = (x, y, z, c, s, r) => { pos.push(x, y, z); col.push(c.r, c.g, c.b); size.push(s); phase.push(R() * 6.283); region.push(r); };
  const dir = () => { const u = R() * 2 - 1, t = R() * 6.283, q = Math.sqrt(1 - u * u); return [q * Math.cos(t), u, q * Math.sin(t)]; };
  const cortexColor = (y, z) => {
    const f = THREE.MathUtils.clamp((z + 1.1) / 2.2, 0, 1); // back→front
    tmp.copy(cBack).lerp(cTop, Math.min(1, f * 1.6)).lerp(cFront, Math.max(0, f - 0.55) * 2.2);
    return tmp.clone().offsetHSL(0, 0, (y + 0.8) * 0.04);
  };

  // cerebral hemispheres with gyri folds
  for (const side of [-1, 1]) {
    let n = 0;
    while (n < 3600) {
      const [dx, dy, dz] = dir();
      const fold = 1 + 0.05 * Math.sin(dx * 11 + dz * 9) * Math.sin(dy * 13 - dz * 6) + 0.025 * Math.sin(dz * 23 + dy * 17);
      let x = side * 0.47 + dx * 0.6 * fold, y = dy * 0.76 * fold, z = dz * 1.1 * fold;
      if (side * x < 0.035) continue;            // medial gap between hemispheres
      if (y < -0.32) y = -0.32 + (y + 0.32) * 0.35; // flatter base
      const inner = R() < 0.18 ? 0.86 + R() * 0.1 : 1;
      x = side * 0.47 + (x - side * 0.47) * inner; y *= inner; z *= inner;
      push(x, y + 0.08, z, cortexColor(y, z), 0.9 + R() * 0.9, 0); n++;
    }
    // temporal lobe
    for (let i = 0; i < 650; i++) {
      const [dx, dy, dz] = dir();
      push(side * 0.68 + dx * 0.3, -0.36 + dy * 0.24, 0.12 + dz * 0.55, cortexColor(-0.4, dz * 0.5), 0.8 + R() * 0.8, 0);
    }
    // hippocampus: curved tube in the medial temporal lobe
    for (let i = 0; i < 420; i++) {
      const t = R();
      const z = 0.32 - t * 0.78, y = -0.3 + Math.sin(t * Math.PI) * 0.16 + t * 0.08;
      const j = () => (R() - 0.5) * 0.09;
      push(side * (0.42 - t * 0.06) + j(), y + j(), z + j(), cFront, 1.3 + R() * 0.8, 1);
    }
    // lateral ventricle: C shape
    for (let i = 0; i < 520; i++) {
      const a = THREE.MathUtils.lerp(0.35, 4.2, R());
      const j = () => (R() - 0.5) * 0.07;
      push(side * (0.15 + Math.max(0, Math.cos(a)) * 0.05) + j(), 0.12 + Math.sin(a) * 0.3 * 0.75 + j(), -0.05 + Math.cos(a) * 0.42 + j(), cFront, 1.2 + R() * 0.7, 2);
    }
  }
  // cerebellum with folia
  for (let i = 0; i < 1500; i++) {
    const [dx, dy, dz] = dir();
    const fol = 1 + 0.06 * Math.sin(dy * 40);
    const y = -0.58 + dy * 0.28 * fol;
    if (y > -0.36) continue;
    push(dx * 0.6 * fol, y, -0.76 + dz * 0.36 * fol, tmp.set('#818cf8').clone(), 0.7 + R() * 0.6, 3);
  }
  // brainstem
  for (let i = 0; i < 380; i++) {
    const t = R(), a = R() * 6.283, r = 0.13 * (1 - t * 0.25);
    push(Math.cos(a) * r, -0.42 - t * 0.72, -0.32 + Math.sin(a) * r + t * 0.05, tmp.set('#6366f1').clone(), 0.7 + R() * 0.5, 3);
  }

  // neural links between nearby cortex points
  const P = pos.length / 3;
  const links = [];
  for (let k = 0; k < 900; k++) {
    const a = Math.floor(R() * P);
    if (region[a] !== 0) continue;
    let best = -1, bd = 1e9;
    for (let c = 0; c < 18; c++) {
      const b = Math.floor(R() * P);
      if (b === a || region[b] !== 0) continue;
      const d = (pos[a * 3] - pos[b * 3]) ** 2 + (pos[a * 3 + 1] - pos[b * 3 + 1]) ** 2 + (pos[a * 3 + 2] - pos[b * 3 + 2]) ** 2;
      if (d < bd) { bd = d; best = b; }
    }
    if (best >= 0 && bd < 0.07) links.push(a, best);
  }
  return { pos, col, size, phase, region, links };
}

let CACHE = null;

const VERT = `
uniform float uTime; uniform float uPixel; uniform float uScale; uniform float uFocus; uniform vec3 uHot;
attribute float size; attribute float phase; attribute float region; attribute vec3 color;
varying vec3 vColor; varying float vAlpha;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  bool hot = region > 0.5 && region < 2.5;
  float tw = 0.78 + 0.22 * sin(uTime * 1.7 + phase);
  float pulse = hot ? 0.9 + 0.25 * sin(uTime * 3.2 + phase) : tw;
  float focus = (uFocus < -0.5 || abs(region - uFocus) < 0.5) ? 1.0 : 0.12;
  vColor = hot ? uHot : color;
  vAlpha = focus * (hot ? 0.38 : 0.55);
  gl_PointSize = size * uScale * uPixel * pulse * (hot ? 1.05 : 1.0) / -mv.z;
  gl_Position = projectionMatrix * mv;
}`;
const FRAG = `
uniform float uOpacity; varying vec3 vColor; varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  float a = pow(smoothstep(0.5, 0.0, d), 1.7);
  gl_FragColor = vec4(vColor * (0.85 + (0.5 - d) * 0.8), a * vAlpha * uOpacity);
}`;

function hotColor(risk) {
  const g = new THREE.Color('#34d399'), y = new THREE.Color('#fbbf24'), r = new THREE.Color('#f87171');
  const t = THREE.MathUtils.clamp(risk / 100, 0, 1);
  return t < 0.5 ? g.lerp(y, t / 0.5) : y.lerp(r, (t - 0.5) / 0.5);
}

export function webglAvailable() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

export default function NeuroBrain({ risk = 15, className = '', controls = false, parallax = false, label, autoRotate = true, zoom = 1 }) {
  const wrap = useRef(null);
  const api = useRef({});
  const [focus, setFocus] = useState(-1);
  const [ok] = useState(webglAvailable);

  useEffect(() => {
    if (!ok || !wrap.current) return;
    const el = wrap.current;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'low-power' });
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 0);
    el.appendChild(renderer.domElement);
    renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;touch-action:pan-y;cursor:grab';
    renderer.domElement.setAttribute('aria-hidden', 'true');

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 50);
    camera.position.set(0, 0.15, 4.4 / zoom);

    if (!CACHE) CACHE = buildBrain();
    const B = CACHE;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(B.pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(B.col, 3));
    geo.setAttribute('size', new THREE.Float32BufferAttribute(B.size, 1));
    geo.setAttribute('phase', new THREE.Float32BufferAttribute(B.phase, 1));
    geo.setAttribute('region', new THREE.Float32BufferAttribute(B.region, 1));
    const uniforms = {
      uTime: { value: 0 }, uPixel: { value: dpr }, uScale: { value: 26 }, uFocus: { value: -1 },
      uHot: { value: hotColor(risk) }, uOpacity: { value: 1 },
    };
    const mat = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const points = new THREE.Points(geo, mat);

    const lpos = new Float32Array(B.links.length * 3);
    B.links.forEach((idx, i) => { lpos[i * 3] = B.pos[idx * 3]; lpos[i * 3 + 1] = B.pos[idx * 3 + 1] + 0; lpos[i * 3 + 2] = B.pos[idx * 3 + 2]; });
    const lgeo = new THREE.BufferGeometry(); lgeo.setAttribute('position', new THREE.BufferAttribute(lpos, 3));
    const lmat = new THREE.LineBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false });
    const lines = new THREE.LineSegments(lgeo, lmat);

    // travelling signals along links
    const NS = 70;
    const sigPos = new Float32Array(NS * 3);
    const sig = Array.from({ length: NS }, () => ({ l: Math.floor(Math.random() * (B.links.length / 2)), t: Math.random(), v: 0.4 + Math.random() * 0.8 }));
    const sgeo = new THREE.BufferGeometry(); sgeo.setAttribute('position', new THREE.BufferAttribute(sigPos, 3));
    const smat = new THREE.PointsMaterial({ color: 0xe0f2fe, size: 0.05, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true });
    const signals = new THREE.Points(sgeo, smat);

    const group = new THREE.Group();
    group.add(points, lines, signals);
    group.rotation.set(0.12, -1.2, 0);
    scene.add(group);

    // interaction
    let dragging = false, lx = 0, ly = 0, vy = autoRotate && !reduced ? 0.0035 : 0, vx = 0, tiltX = 0, tiltY = 0;
    const down = (e) => { dragging = true; lx = e.clientX; ly = e.clientY; renderer.domElement.style.cursor = 'grabbing'; renderer.domElement.setPointerCapture?.(e.pointerId); };
    const move = (e) => {
      if (dragging) { vy = (e.clientX - lx) * 0.006; vx = (e.clientY - ly) * 0.004; lx = e.clientX; ly = e.clientY; }
    };
    const up = () => { dragging = false; renderer.domElement.style.cursor = 'grab'; };
    const hover = (e) => {
      if (!parallax) return;
      tiltY = (e.clientX / window.innerWidth - 0.5) * 0.5; tiltX = (e.clientY / window.innerHeight - 0.5) * 0.3;
    };
    renderer.domElement.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointermove', hover);

    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.position.z = (w / h < 1 ? 4.4 / (w / h) ** 0.6 : 4.4) / zoom;
      camera.updateProjectionMatrix();
      uniforms.uScale.value = 26 * Math.min(1.25, Math.max(0.75, h / 420));
    };
    const ro = new ResizeObserver(resize); ro.observe(el); resize();

    let visible = true, raf = 0, last = performance.now();
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(tick); }, { threshold: 0.01 });
    io.observe(el);

    const spin = autoRotate && !reduced ? 0.0035 : 0;
    function tick(now) {
      raf = 0;
      if (!visible || document.hidden) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!reduced) uniforms.uTime.value += dt;
      if (!dragging) { vy += (spin - vy) * 0.03; vx *= 0.92; }
      group.rotation.y += vy;
      group.rotation.x = THREE.MathUtils.clamp(group.rotation.x + vx, -0.6, 0.8);
      if (parallax) { group.position.x += (tiltY * 0.25 - group.position.x) * 0.05; scene.rotation.x += (tiltX * 0.4 - scene.rotation.x) * 0.05; }
      if (!reduced) {
        for (let i = 0; i < NS; i++) {
          const s = sig[i]; s.t += dt * s.v;
          if (s.t > 1) { s.t = 0; s.l = Math.floor(Math.random() * (B.links.length / 2)); }
          const a = B.links[s.l * 2], b = B.links[s.l * 2 + 1];
          for (let k = 0; k < 3; k++) sigPos[i * 3 + k] = B.pos[a * 3 + k] + (B.pos[b * 3 + k] - B.pos[a * 3 + k]) * s.t;
        }
        sgeo.attributes.position.needsUpdate = true;
      }
      renderer.render(scene, camera);
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    const onVis = () => { if (!document.hidden && visible && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    document.addEventListener('visibilitychange', onVis);

    api.current = {
      setRisk: (r) => { uniforms.uHot.value = hotColor(r); },
      setFocus: (f) => { uniforms.uFocus.value = f; },
      render: () => renderer.render(scene, camera),
    };

    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      renderer.domElement.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointermove', hover);
      geo.dispose(); mat.dispose(); lgeo.dispose(); lmat.dispose(); sgeo.dispose(); smat.dispose();
      renderer.dispose(); renderer.domElement.remove();
    };
  }, [ok, parallax, autoRotate, zoom]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { api.current.setRisk?.(risk); }, [risk]);
  useEffect(() => { api.current.setFocus?.(focus); }, [focus]);

  return (
    <div className={`${/\b(absolute|fixed)\b/.test(className) ? '' : 'relative'} ${className}`}>
      <div ref={wrap} className="absolute inset-0" role="img" aria-label={label || '3D model of a brain. The hippocampus and ventricles are coloured by the estimated risk.'}>
        {!ok && (
          <div className="absolute inset-0 grid place-items-center text-center text-sm text-white/70 px-6">
            3D view needs WebGL, which this browser has turned off.
          </div>
        )}
      </div>
      {controls && ok && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1 p-1 rounded-full bg-black/40 backdrop-blur border border-white/10" role="group" aria-label="Highlight a brain region">
          {REGIONS.map((r) => (
            <button key={r.id} type="button" onClick={() => setFocus(r.id)} aria-pressed={focus === r.id}
              className={`px-3 min-h-8 whitespace-nowrap rounded-full text-xs font-semibold cursor-pointer transition-colors ${focus === r.id ? 'bg-white text-slate-900' : 'text-white/75 hover:text-white'}`}>
              {r.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
