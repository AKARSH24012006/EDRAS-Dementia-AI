import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';

/**
 * BrainStage: one living WebGL brain that a page can direct.
 *   form     0→1  particles gather from a cloud into a brain
 *   slice    0→1  a glowing MRI plane cuts through at sliceY; above it fades away (cut)
 *   atrophy  0→1  hippocampi shrink, ventricles swell, cortex thins (illustrative)
 *   x, y, scale, spin, tilt, opacity  where and how it sits on screen
 * All values ease toward their targets, so a page only says where to go.
 */

import { WORLDS } from '../lib/worlds';
export { WORLDS };

function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

function build() {
  const R = rng(11);
  const pos = [], tz = [], size = [], phase = [], region = [], scatter = [];
  const push = (x, y, z, t, s, r) => {
    pos.push(x, y, z); tz.push(t); size.push(s); phase.push(R() * 6.2832); region.push(r);
    const u = R() * 2 - 1, a = R() * 6.2832, q = Math.sqrt(1 - u * u), rad = 2.6 + R() * 2.4;
    scatter.push(q * Math.cos(a) * rad, u * rad * 0.7, q * Math.sin(a) * rad);
  };
  const dir = () => { const u = R() * 2 - 1, t = R() * 6.2832, q = Math.sqrt(1 - u * u); return [q * Math.cos(t), u, q * Math.sin(t)]; };
  const front = (z) => THREE.MathUtils.clamp((z + 1.15) / 2.3, 0, 1);

  for (const side of [-1, 1]) {
    let n = 0;
    while (n < 3800) {
      const [dx, dy, dz] = dir();
      const fold = 1 + 0.05 * Math.sin(dx * 11 + dz * 9) * Math.sin(dy * 13 - dz * 6) + 0.025 * Math.sin(dz * 23 + dy * 17);
      let x = side * 0.47 + dx * 0.6 * fold, y = dy * 0.76 * fold, z = dz * 1.1 * fold;
      if (side * x < 0.035) continue;
      if (y < -0.32) y = -0.32 + (y + 0.32) * 0.35;
      const inner = R() < 0.16 ? 0.85 + R() * 0.1 : 1;
      x = side * 0.47 + (x - side * 0.47) * inner; y *= inner; z *= inner;
      push(x, y + 0.08, z, front(z), 0.9 + R() * 0.9, 0); n++;
    }
    for (let i = 0; i < 700; i++) { const [dx, dy, dz] = dir(); const z = 0.12 + dz * 0.55; push(side * 0.68 + dx * 0.3, -0.36 + dy * 0.24, z, front(z), 0.8 + R() * 0.8, 0); }
    for (let i = 0; i < 460; i++) {
      const t = R(), j = () => (R() - 0.5) * 0.09;
      push(side * (0.42 - t * 0.06) + j(), -0.3 + Math.sin(t * Math.PI) * 0.16 + t * 0.08 + j(), 0.32 - t * 0.78 + j(), 0.5, 1.2 + R() * 0.8, 1);
    }
    for (let i = 0; i < 560; i++) {
      const a = THREE.MathUtils.lerp(0.35, 4.2, R()), j = () => (R() - 0.5) * 0.07;
      push(side * (0.15 + Math.max(0, Math.cos(a)) * 0.05) + j(), 0.12 + Math.sin(a) * 0.225 + j(), -0.05 + Math.cos(a) * 0.42 + j(), 0.5, 1.1 + R() * 0.7, 2);
    }
  }
  for (let i = 0; i < 1600; i++) {
    const [dx, dy, dz] = dir(); const fol = 1 + 0.06 * Math.sin(dy * 40); const y = -0.58 + dy * 0.28 * fol;
    if (y > -0.36) continue;
    push(dx * 0.6 * fol, y, -0.76 + dz * 0.36 * fol, 0.05, 0.7 + R() * 0.6, 3);
  }
  for (let i = 0; i < 400; i++) { const t = R(), a = R() * 6.2832, r = 0.13 * (1 - t * 0.25); push(Math.cos(a) * r, -0.42 - t * 0.72, -0.32 + Math.sin(a) * r + t * 0.05, 0.1, 0.7 + R() * 0.5, 3); }

  const P = pos.length / 3, links = [];
  for (let k = 0; k < 1000; k++) {
    const a = Math.floor(R() * P); if (region[a] !== 0) continue;
    let best = -1, bd = 1e9;
    for (let c = 0; c < 18; c++) { const b = Math.floor(R() * P); if (b === a || region[b] !== 0) continue; const d = (pos[a * 3] - pos[b * 3]) ** 2 + (pos[a * 3 + 1] - pos[b * 3 + 1]) ** 2 + (pos[a * 3 + 2] - pos[b * 3 + 2]) ** 2; if (d < bd) { bd = d; best = b; } }
    if (best >= 0 && bd < 0.07) links.push(a, best);
  }
  return { pos, tz, size, phase, region, scatter, links };
}
let DATA = null;

const VERT = `
uniform float uTime, uPixel, uScale, uForm, uAtrophy, uSliceY, uSlice, uFocus, uFocusAmt, uLight, uDist;
uniform vec3 uC1, uC2, uC3, uHotA, uHotB, uHotC;
attribute float size, phase, region, tz; attribute vec3 scatter;
varying vec3 vColor; varying float vAlpha;
varying float vLit;
float ease(float t){ return t < .5 ? 4.*t*t*t : 1. - pow(-2.*t + 2., 3.) / 2.; }
void main(){
  vec3 p = position; float a = uAtrophy;
  if (region > 1.5 && region < 2.5) { vec3 c = vec3(sign(p.x) * .16, .12, -.05); p = c + (p - c) * (1. + .9 * a); }
  else if (region > .5 && region < 1.5) { vec3 c = vec3(sign(p.x) * .39, -.24, -.05); p = c + (p - c) * (1. - .42 * a); }
  else if (region < .5) { p *= 1. - .05 * a * (.5 + .5 * sin(phase * 3.)); }
  float f = clamp(uForm * 1.4 - fract(phase * .159) * .4, 0., 1.);
  p = mix(scatter, p, ease(f));
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  bool hot = region > .5 && region < 2.5;
  vec3 cortex = tz < .5 ? mix(uC3, uC2, tz * 2.) : mix(uC2, uC1, (tz - .5) * 2.);
  vec3 hotc = a < .5 ? mix(uHotA, uHotB, a * 2.) : mix(uHotB, uHotC, (a - .5) * 2.);
  vColor = hot ? hotc : cortex;
  float tw = .8 + .2 * sin(uTime * 1.7 + phase);
  float pulse = hot ? .9 + .25 * sin(uTime * 3. + phase) : tw;
  float focus = abs(region - uFocus) < .5 ? 1. : mix(1., .14, uFocusAmt);
  float drop = (region < .5 && fract(phase * .37) < a * .3) ? .12 : 1.;
  float band = uSlice * smoothstep(.055, 0., abs(p.y - uSliceY));
  float cut = p.y > uSliceY ? mix(1., .06, uSlice) : 1.;
  vColor = mix(vColor, vec3(1.), band * .65);
  vAlpha = focus * drop * cut * (hot ? .44 : .55) * mix(.35, 1., f) + band * .55;
  float depth = clamp((-mv.z - (uDist - 1.0)) / 2.0, 0., 1.);
  float px = size * uScale * uPixel * (1. + band * 1.3) / -mv.z;
  gl_Position = projectionMatrix * mv;
  vLit = 1.;
  if (uLight > .5) {
    // Light pages: every point is a solid, lit bead. Hidden parts shrink away instead of fading.
    vec3 c = region < .5 ? vec3(sign(position.x) * .47, .04, 0.) : region > 2.5 ? vec3(0., -.55, -.7) : position - vec3(0., .1, 0.);
    vec3 n = normalize(normalMatrix * (position - c));
    vLit = mix(.62, 1.12, clamp(dot(n, normalize(vec3(-.45, .75, .55))) * .5 + .5, 0., 1.)) * mix(1.04, .8, depth);
    gl_PointSize = px * (hot ? 2.1 * (.94 + .06 * pulse) : 2.35) * sqrt(focus * drop * cut) * mix(.35, 1., f);
    vAlpha = 1.;
    if (hot) gl_Position.z -= .16 * gl_Position.w * (1. - depth * .2) * .1; // memory centre shows through the cortex
  } else gl_PointSize = px * pulse;
}`;
const FRAG = `
uniform float uOpacity, uLight; varying vec3 vColor; varying float vAlpha, vLit;
void main(){
  float d = length(gl_PointCoord - .5); if (d > .5) discard;
  float a = pow(smoothstep(.5, 0., d), 1.7);
  if (uLight > .5) {
    vec2 q = (gl_PointCoord - .5) * 2.; vec3 n = vec3(q.x, -q.y, sqrt(max(0., 1. - dot(q, q))));
    float dif = max(0., dot(n, normalize(vec3(-.45, .75, .6)))), spec = pow(max(0., dot(n, normalize(vec3(-.3, .5, .85)))), 26.);
    vec3 col = pow(vColor, vec3(1. / 2.2)) * (.6 + .52 * dif) * vLit + spec * .5;
    gl_FragColor = vec4(col, uOpacity * smoothstep(.5, .47, d));
  }
  else gl_FragColor = vec4(vColor * (.85 + (.5 - d) * .8), a * vAlpha * uOpacity);
}`;
const PLANE_FRAG = `
uniform float uA, uLight; uniform vec3 uCol; varying vec2 vUv;
void main(){
  vec2 g = abs(fract(vUv * 18.) - .5); float line = smoothstep(.47, .5, max(g.x, g.y));
  float edge = smoothstep(.42, .5, max(abs(vUv.x - .5), abs(vUv.y - .5)));
  float fade = 1. - smoothstep(.25, .5, length(vUv - .5));
  float a = (line * .35 + edge * .6 + .06) * fade * uA;
  gl_FragColor = vec4(uCol, a * (uLight > .5 ? .9 : 1.));
}`;
const PLANE_VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';

const DEFAULTS = { form: 1, slice: 0, sliceY: 0.9, atrophy: 0, x: 0, y: 0, scale: 1, spin: 0.0028, tilt: 0.12, opacity: 1, focus: -1 };

export function webglOK() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } }

const BrainStage = forwardRef(function BrainStage({ world = 'bio', initial, className = '', interactive = true, label }, ref) {
  const wrap = useRef(null);
  const target = useRef({ ...DEFAULTS, ...initial });
  const engine = useRef({});
  const [ok] = useState(webglOK);

  useImperativeHandle(ref, () => ({
    set: (v) => { Object.assign(target.current, v); },
    jump: (v) => { Object.assign(target.current, v); engine.current.snap?.(v); },
    get: () => ({ ...target.current }),
  }), []);

  useEffect(() => {
    if (!ok || !wrap.current) return undefined;
    const el = wrap.current;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'high-performance' });
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr); renderer.setClearColor(0, 0);
    el.appendChild(renderer.domElement);
    renderer.domElement.style.cssText = `width:100%;height:100%;display:block;touch-action:pan-y;`;
    renderer.domElement.setAttribute('aria-hidden', 'true');

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
    camera.position.set(0, 0.1, 4.6);
    if (!DATA) DATA = build();
    const D = DATA;

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(D.pos, 3));
    geo.setAttribute('scatter', new THREE.Float32BufferAttribute(D.scatter, 3));
    geo.setAttribute('tz', new THREE.Float32BufferAttribute(D.tz, 1));
    geo.setAttribute('size', new THREE.Float32BufferAttribute(D.size, 1));
    geo.setAttribute('phase', new THREE.Float32BufferAttribute(D.phase, 1));
    geo.setAttribute('region', new THREE.Float32BufferAttribute(D.region, 1));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 6);
    const cur = { ...DEFAULTS, ...target.current };
    if (!reduced && initial?.form !== undefined) cur.form = initial.form;
    const U = {
      uTime: { value: 0 }, uPixel: { value: dpr }, uScale: { value: 26 }, uForm: { value: cur.form }, uAtrophy: { value: cur.atrophy },
      uSliceY: { value: cur.sliceY }, uSlice: { value: cur.slice }, uFocus: { value: 0 }, uFocusAmt: { value: 0 }, uDist: { value: 4.6 }, uOpacity: { value: cur.opacity }, uLight: { value: 0 },
      uC1: { value: new THREE.Color() }, uC2: { value: new THREE.Color() }, uC3: { value: new THREE.Color() },
      uHotA: { value: new THREE.Color() }, uHotB: { value: new THREE.Color() }, uHotC: { value: new THREE.Color() },
    };
    const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const points = new THREE.Points(geo, mat);

    const lp = new Float32Array(D.links.length * 3);
    D.links.forEach((i, k) => { lp[k * 3] = D.pos[i * 3]; lp[k * 3 + 1] = D.pos[i * 3 + 1]; lp[k * 3 + 2] = D.pos[i * 3 + 2]; });
    const lgeo = new THREE.BufferGeometry(); lgeo.setAttribute('position', new THREE.BufferAttribute(lp, 3));
    const lmat = new THREE.LineBasicMaterial({ transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const lines = new THREE.LineSegments(lgeo, lmat);

    const NS = 80, sp = new Float32Array(NS * 3);
    const sig = Array.from({ length: NS }, () => ({ l: Math.floor(Math.random() * (D.links.length / 2)), t: Math.random(), v: 0.4 + Math.random() * 0.9 }));
    const sgeo = new THREE.BufferGeometry(); sgeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    const smat = new THREE.PointsMaterial({ size: 0.045, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const signals = new THREE.Points(sgeo, smat);

    const PU = { uA: { value: 0 }, uLight: { value: 0 }, uCol: { value: new THREE.Color('#ffffff') } };
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 3.0), new THREE.ShaderMaterial({ uniforms: PU, vertexShader: PLANE_VERT, fragmentShader: PLANE_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    plane.rotation.x = -Math.PI / 2;

    const brain = new THREE.Group(); brain.add(points, lines, signals, plane);
    const holder = new THREE.Group(); holder.add(brain); scene.add(holder);
    brain.rotation.set(cur.tilt, -1.15, 0);

    const applyWorld = (w) => {
      const W = WORLDS[w] || WORLDS.bio;
      U.uC1.value.set(W.c1); U.uC2.value.set(W.c2); U.uC3.value.set(W.c3);
      U.uHotA.value.set(W.hotA); U.uHotB.value.set(W.hotB); U.uHotC.value.set(W.hotC);
      U.uLight.value = W.light ? 1 : 0; PU.uLight.value = U.uLight.value;
      PU.uCol.value.set(W.light ? '#1c1640' : '#ffffff');
      lmat.color.set(W.line); smat.color.set(W.light ? '#2b2470' : '#f0f6ff');
      const blend = W.light ? THREE.NormalBlending : THREE.AdditiveBlending;
      mat.depthWrite = !!W.light; lines.visible = signals.visible = !W.light;
      [mat, lmat, smat].forEach((m) => { m.blending = blend; m.needsUpdate = true; });
    };
    engine.current.applyWorld = applyWorld;
    applyWorld(world);

    let drag = false, lx = 0, ly = 0, vy = 0, vx = 0;
    const down = (e) => {
      if (!interactive || e.button) return;
      const box = el.getBoundingClientRect();
      if (e.clientY > box.bottom || e.clientX > document.documentElement.clientWidth) return;
      if (e.target.closest?.('a,button,input,select,textarea,label,summary,h1,h2,h3,p,li,dl,img,table,header,nav,footer,[role=dialog],.surface,.s-panel')) return;
      e.preventDefault(); drag = true; lx = e.clientX; ly = e.clientY; };
    const move = (e) => { if (drag) { vy = (e.clientX - lx) * 0.006; vx = (e.clientY - ly) * 0.004; lx = e.clientX; ly = e.clientY; } };
    const up = () => { drag = false; };
    window.addEventListener('pointerdown', down); window.addEventListener('pointercancel', up);
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);

    let aspect = 1;
    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
      renderer.setSize(w, h, false); aspect = w / h; camera.aspect = aspect;
      camera.position.z = aspect < 1 ? 4.6 / Math.pow(aspect, 0.75) : 4.6;
      camera.updateProjectionMatrix(); U.uDist.value = camera.position.z;
      U.uScale.value = 26 * Math.min(1.3, Math.max(0.7, h / 760)) * (aspect < 1 ? 1.15 : 1);
    };
    const ro = new ResizeObserver(resize); ro.observe(el); resize();

    engine.current.snap = (v) => { Object.assign(cur, v); };
    let raf = 0, last = performance.now(), visible = true, focusAmt = 0;
    let ratio = dpr, slow = 0, frames = 0; // drops resolution on slower machines to keep motion fluid
    const io = new IntersectionObserver((es) => { const e = es[es.length - 1]; visible = e.isIntersecting; if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }, { threshold: 0 });
    io.observe(el);
    const k = (rate, dt) => 1 - Math.exp(-rate * dt);

    function tick(now) {
      raf = 0; if (!visible || document.hidden) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (document.hasFocus()) frames += 1; else { frames = 0; slow = 0; } // browsers throttle unfocused windows; that isn't a slow machine
      if (frames > 30) { slow += dt; if (frames === 90) { if (slow / 60 > 0.024 && ratio > 0.8) { ratio = Math.max(0.75, ratio * 0.75); renderer.setPixelRatio(ratio); U.uPixel.value = ratio; } frames = 0; slow = 0; } }
      const T = target.current, step = dt * 60;
      const s = reduced ? 1 : k(5.5, dt), sf = reduced ? 1 : k(1.6, dt);
      for (const key of ['atrophy', 'slice', 'sliceY', 'x', 'y', 'scale', 'tilt', 'opacity', 'spin']) cur[key] += (T[key] - cur[key]) * s;
      cur.form += (T.form - cur.form) * sf;
      if (T.focus >= 0) U.uFocus.value = T.focus;
      focusAmt += ((T.focus >= 0 ? 1 : 0) - focusAmt) * s; U.uFocusAmt.value = focusAmt;
      if (!reduced) U.uTime.value += dt;
      U.uForm.value = cur.form; U.uAtrophy.value = cur.atrophy; U.uSlice.value = cur.slice; U.uSliceY.value = cur.sliceY; U.uOpacity.value = cur.opacity;
      PU.uA.value = cur.slice * cur.opacity; plane.position.y = cur.sliceY;
      const linkA = Math.pow(Math.max(0, cur.form - 0.6) / 0.4, 2) * cur.opacity * (1 - cur.slice * 0.7);
      lmat.opacity = linkA * (U.uLight.value ? 0.3 : 0.22); smat.opacity = linkA * 0.95;

      if (!drag) { const e = 1 - Math.pow(0.96, step); vy += ((reduced ? 0 : cur.spin) - vy) * e; vx *= Math.pow(0.9, step); }
      brain.rotation.y += vy * (drag ? 1 : step); if (drag) vy *= 0.6; brain.rotation.x = THREE.MathUtils.clamp(brain.rotation.x + vx + (cur.tilt - brain.rotation.x) * 0.02, -0.7, 0.9);
      const halfW = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z * aspect;
      holder.position.set(cur.x * halfW, cur.y, 0); holder.scale.setScalar(cur.scale * (aspect >= 1 ? Math.min(1, Math.max(0.62, aspect / 1.7)) : 1));

      if (!reduced && smat.opacity > 0.01) {
        for (let i = 0; i < NS; i++) {
          const g = sig[i]; g.t += dt * g.v; if (g.t > 1) { g.t = 0; g.l = Math.floor(Math.random() * (D.links.length / 2)); }
          const a = D.links[g.l * 2], b = D.links[g.l * 2 + 1];
          for (let j = 0; j < 3; j++) sp[i * 3 + j] = D.pos[a * 3 + j] + (D.pos[b * 3 + j] - D.pos[a * 3 + j]) * g.t;
        }
        sgeo.attributes.position.needsUpdate = true;
      }
      renderer.render(scene, camera);
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    const vis = () => { if (!document.hidden && visible && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    document.addEventListener('visibilitychange', vis);

    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', vis);
      window.removeEventListener('pointerdown', down); window.removeEventListener('pointercancel', up); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
      [geo, lgeo, sgeo, plane.geometry].forEach((g) => g.dispose()); [mat, lmat, smat, plane.material].forEach((m) => m.dispose());
      renderer.dispose(); renderer.domElement.remove();
    };
  }, [ok, interactive]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { engine.current.applyWorld?.(world); }, [world]);

  return (
    <div ref={wrap} className={className} role="img" aria-label={label || 'A 3D brain made of light. Drag to turn it.'}>
      {!ok && <div className="absolute inset-0 grid place-items-center text-sm opacity-70 px-6 text-center">The 3D brain needs WebGL, which is turned off in this browser.</div>}
    </div>
  );
});

export default BrainStage;
