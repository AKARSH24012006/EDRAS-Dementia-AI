import { lessMotion } from '../lib/motion';
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';

/**
 * BrainStage: one living WebGL brain that a page can direct.
 *   form     0→1  particles gather from a cloud into a brain
 *   slice    0→1  a glowing MRI plane cuts through at sliceY; above it fades away (cut)
 *   atrophy  0→1  hippocampi shrink, ventricles swell, cortex thins (illustrative)
 *   alive    0→1  breathing, thought ripples, leaning towards the pointer
 *   play     0→1  a squishy toy instead of a spinning globe: sways, hops, and its named parts slide out in turn
 *   morph    0→1  shape-shifter: the beads rebuild themselves as an ear, a heart, a book, then a brain again
 *   x, y, scale, spin, tilt, opacity  where and how it sits on screen
 * All values ease toward their targets, so a page only says where to go.
 */

import { WORLDS } from '../lib/worlds';
import { PARTS } from '../lib/brainParts';
import { SHAPES, shapeBeads } from '../lib/beadShapes';
export { WORLDS };

function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

function build() {
  const R = rng(11);
  const pos = [], tz = [], size = [], phase = [], region = [], scatter = [], part = [];
  const push = (x, y, z, t, s, r, pt) => {
    part.push(pt);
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
      push(x, y + 0.08, z, front(z), 0.9 + R() * 0.9, 0, z > 0.22 && y > -0.26 ? 0 : z < -0.68 ? 3 : y < -0.2 ? 2 : 1); n++;
    }
    for (let i = 0; i < 700; i++) { const [dx, dy, dz] = dir(); const z = 0.12 + dz * 0.55; push(side * 0.68 + dx * 0.3, -0.36 + dy * 0.24, z, front(z), 0.8 + R() * 0.8, 0, 2); }
    for (let i = 0; i < 460; i++) {
      const t = R(), j = () => (R() - 0.5) * 0.09;
      push(side * (0.42 - t * 0.06) + j(), -0.3 + Math.sin(t * Math.PI) * 0.16 + t * 0.08 + j(), 0.32 - t * 0.78 + j(), 0.5, 1.2 + R() * 0.8, 1, 6);
    }
    for (let i = 0; i < 560; i++) {
      const a = THREE.MathUtils.lerp(0.35, 4.2, R()), j = () => (R() - 0.5) * 0.07;
      push(side * (0.15 + Math.max(0, Math.cos(a)) * 0.05) + j(), 0.12 + Math.sin(a) * 0.225 + j(), -0.05 + Math.cos(a) * 0.42 + j(), 0.5, 1.1 + R() * 0.7, 2, 7);
    }
  }
  for (let i = 0; i < 1600; i++) {
    const [dx, dy, dz] = dir(); const fol = 1 + 0.06 * Math.sin(dy * 40); const y = -0.58 + dy * 0.28 * fol;
    if (y > -0.36) continue;
    push(dx * 0.6 * fol, y, -0.76 + dz * 0.36 * fol, 0.05, 0.7 + R() * 0.6, 3, 4);
  }
  for (let i = 0; i < 400; i++) { const t = R(), a = R() * 6.2832, r = 0.13 * (1 - t * 0.25); push(Math.cos(a) * r, -0.42 - t * 0.72, -0.32 + Math.sin(a) * r + t * 0.05, 0.1, 0.7 + R() * 0.5, 3, 5); }

  const P = pos.length / 3, links = [];
  for (let k = 0; k < 1000; k++) {
    const a = Math.floor(R() * P); if (region[a] !== 0) continue;
    let best = -1, bd = 1e9;
    for (let c = 0; c < 18; c++) { const b = Math.floor(R() * P); if (b === a || region[b] !== 0) continue; const d = (pos[a * 3] - pos[b * 3]) ** 2 + (pos[a * 3 + 1] - pos[b * 3 + 1]) ** 2 + (pos[a * 3 + 2] - pos[b * 3 + 2]) ** 2; if (d < bd) { bd = d; best = b; } }
    if (best >= 0 && bd < 0.07) links.push(a, best);
  }
  return { pos, tz, size, phase, region, scatter, links, part };
}
let DATA = null;

const VERT = `
uniform float uTime, uPixel, uScale, uForm, uAtrophy, uSliceY, uSlice, uFocus, uFocusAmt, uLight, uDist, uLife, uAspect;
uniform vec4 uWave[3]; uniform vec3 uMouse; uniform float uPart[8]; uniform vec3 uDir[8]; uniform float uPlay, uTwist, uMorph, uWhirl, uDirn;
uniform vec3 uC1, uC2, uC3, uHotA, uHotB, uHotC;
attribute float size, phase, region, tz, part; attribute vec3 scatter; attribute vec4 shape;
varying vec3 vColor; varying float vAlpha;
varying float vLit;
float ease(float t){ return t < .5 ? 4.*t*t*t : 1. - pow(-2.*t + 2., 3.) / 2.; }
void main(){
  vec3 p = position; float a = uAtrophy;
  if (region > 1.5 && region < 2.5) { vec3 c = vec3(sign(p.x) * .16, .12, -.05); p = c + (p - c) * (1. + .9 * a); }
  else if (region > .5 && region < 1.5) { vec3 c = vec3(sign(p.x) * .39, -.24, -.05); p = c + (p - c) * (1. - .42 * a); }
  else if (region < .5) { p *= 1. - .05 * a * (.5 + .5 * sin(phase * 3.)); }
  // alive: it breathes, thoughts ripple outwards, and beads swell under the pointer
  float ring = 0.;
  if (uLife > .001) {
    p *= 1. + .016 * uLife * sin(uTime * 1.5);
    for (int i = 0; i < 3; i++) {
      float w = uWave[i].w, q = (distance(p, uWave[i].xyz) - w * 1.25) / .17;
      ring += exp(-q * q) * smoothstep(0., .12, w) * (1. - smoothstep(1.1, 2.1, w));
    }
    ring = min(ring, 1.) * uLife;
    p += normalize(p) * ring * .085;
  }
  // play: this bead's part slides out, and the whole thing twists like jelly
  float lift = 0.;
  if (uPlay > .001) {
    int pi = int(part + .5); lift = uPart[pi] * uPlay; vec3 dv = uDir[pi]; dv.x *= sign(position.x);
    p += dv * lift;
    float tw = uTwist * uPlay * (p.y + .3), cs = cos(tw), sn = sin(tw); p.xz = mat2(cs, -sn, sn, cs) * p.xz;
    ring = max(ring, clamp(lift - .2, 0., 1.) * .42);
  }
  // morph: every bead leaves at its own moment, swings outwards and lands in the new shape
  float mo = 0.;
  if (uMorph > .001) {
    mo = ease(clamp(uMorph * 1.7 - fract(phase * 1.31) * .7, 0., 1.));
    p = mix(p, shape.xyz, mo) + normalize(scatter) * sin(mo * 3.14159) * .42;
  }
  // whirl: on a page change the beads swirl once around, top first, and close up again
  if (uWhirl > 0. && uWhirl < 1.) {
    float lag = clamp(.5 - p.y * .38, 0., 1.) * .7 + fract(phase * 1.73) * .3, wt = ease(clamp(uWhirl * 1.55 - lag * .55, 0., 1.));
    float an = uDirn * wt * 6.28319, ca = cos(an), sa = sin(an); p.xz = mat2(ca, -sa, sa, ca) * p.xz;
    float open = sin(wt * 3.14159); p += normalize(scatter) * open * .3; p.xz *= 1. + open * .08; ring = max(ring, open * .35);
  }
  float f = clamp(uForm * 1.4 - fract(phase * .159) * .4, 0., 1.);
  p = mix(scatter, p, ease(f));
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  if (uLife > .001) {
    vec4 cp = projectionMatrix * mv; vec2 md = (cp.xy / cp.w - uMouse.xy) * vec2(uAspect, 1.);
    float near = exp(-dot(md, md) / .028) * uMouse.z * uLife;
    mv.xyz += normalize(normalMatrix * p + vec3(0., 0., .001)) * near * .11; ring = max(ring, near * .55);
  }
  bool hot = region > .5 && region < 2.5;
  vec3 cortex = tz < .5 ? mix(uC3, uC2, tz * 2.) : mix(uC2, uC1, (tz - .5) * 2.);
  vec3 hotc = a < .5 ? mix(uHotA, uHotB, a * 2.) : mix(uHotB, uHotC, (a - .5) * 2.);
  float gx = clamp(.5 - (shape.x * .4085 - shape.z * .9128) * .5, 0., 1.); // left to right on screen, same ramp as the brain
  vec3 ramp = gx < .5 ? mix(uC3, uC2, gx * 2.) : mix(uC2, uC1, (gx - .5) * 2.);
  vColor = mix(hot ? hotc : cortex, ramp, mo) * (1. + ring * 1.3) + ring * .1; // lights up in its own colour
  float tw = .8 + .2 * sin(uTime * 1.7 + phase);
  float pulse = hot ? .9 + .25 * sin(uTime * 3. + phase) : tw;
  float focus = abs(region - uFocus) < .5 ? 1. : mix(1., .14, uFocusAmt);
  float drop = (region < .5 && fract(phase * .37) < a * .3) ? .12 : 1.;
  float band = uSlice * smoothstep(.055, 0., abs(p.y - uSliceY));
  float cut = p.y > uSliceY ? mix(1., .06, uSlice) : 1.;
  vColor = mix(vColor, vec3(1.), band * .65);
  vAlpha = focus * drop * cut * (hot ? .44 : .55) * mix(.35, 1., f) + band * .55;
  float depth = clamp((-mv.z - (uDist - 1.0)) / 2.0, 0., 1.);
  float px = mix(size, .92, mo) * uScale * uPixel * (1. + band * 1.3 + ring * .28 * (1. - mo * .6)) / -mv.z;
  gl_Position = projectionMatrix * mv;
  vLit = 1.;
  if (uLight > .5) {
    // Light pages: every point is a solid, lit bead. Hidden parts shrink away instead of fading.
    vec3 c = region < .5 ? vec3(sign(position.x) * .47, .04, 0.) : region > 2.5 ? vec3(0., -.55, -.7) : position - vec3(0., .1, 0.);
    vec3 n = normalize(normalMatrix * (position - c));
    vLit = mix(.62, 1.12, clamp(dot(n, normalize(vec3(-.45, .75, .55))) * .5 + .5, 0., 1.)) * mix(1.04, .8, depth);
    vLit = mix(vLit, .98, mo * .8);
    gl_PointSize = px * mix(1., shape.w, mo * mo) * (hot ? 2.1 * (.94 + .06 * pulse) : 2.35) * sqrt(focus * drop * cut) * mix(.35, 1., f);
    vAlpha = 1.;
    if (hot && mo < .5) gl_Position.z -= .16 * gl_Position.w * (1. - depth * .2) * .1; // memory centre shows through the cortex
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

const DEFAULTS = { form: 1, slice: 0, sliceY: 0.9, atrophy: 0, x: 0, y: 0, scale: 1, spin: 0.0028, tilt: 0.12, opacity: 1, focus: -1, alive: 0, play: 0, morph: 0 };

export function webglOK() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } }

const BrainStage = forwardRef(function BrainStage({ world = 'bio', initial, className = '', interactive = true, label, parts = false }, ref) {
  const wrap = useRef(null);
  const target = useRef({ ...DEFAULTS, ...initial });
  const engine = useRef({});
  const layer = useRef(null), label2 = useRef(null);
  const [ok] = useState(webglOK);

  useImperativeHandle(ref, () => ({
    set: (v) => { Object.assign(target.current, v); },
    jump: (v) => { Object.assign(target.current, v); engine.current.snap?.(v); },
    get: () => ({ ...target.current }),
  }), []);

  useEffect(() => {
    if (!ok || !wrap.current) return undefined;
    const el = wrap.current;
    const reduced = lessMotion();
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
    geo.setAttribute('part', new THREE.Float32BufferAttribute(D.part, 1));
    const shapeAttr = new THREE.BufferAttribute(new Float32Array(D.size.length * 4), 4); geo.setAttribute('shape', shapeAttr);
    geo.setAttribute('region', new THREE.Float32BufferAttribute(D.region, 1));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 6);
    const cur = { ...DEFAULTS, ...target.current };
    if (!reduced && initial?.form !== undefined) cur.form = initial.form;
    const U = {
      uTime: { value: 0 }, uPixel: { value: dpr }, uScale: { value: 26 }, uForm: { value: cur.form }, uAtrophy: { value: cur.atrophy },
      uSliceY: { value: cur.sliceY }, uSlice: { value: cur.slice }, uFocus: { value: 0 }, uFocusAmt: { value: 0 }, uDist: { value: 4.6 }, uLife: { value: cur.alive }, uPlay: { value: 0 }, uTwist: { value: 0 }, uMorph: { value: 0 }, uWhirl: { value: 1 }, uDirn: { value: 1 }, uPart: { value: PARTS.map(() => 0) }, uDir: { value: PARTS.map((q) => new THREE.Vector3(...q.dir)) }, uAspect: { value: 1 }, uMouse: { value: new THREE.Vector3() }, uWave: { value: [0, 1, 2].map(() => new THREE.Vector4(0, 0, 0, 9)) }, uOpacity: { value: cur.opacity }, uLight: { value: 0 },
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

    // A thought starts at one bead and rolls through the rest.
    let slot = 0, idle = 1.2;
    const v3 = new THREE.Vector3();
    const wave = (i) => { if (reduced || cur.alive < 0.05) return; U.uWave.value[slot].set(D.pos[i * 3], D.pos[i * 3 + 1], D.pos[i * 3 + 2], 0); slot = (slot + 1) % 3; idle = 2.8; };
    const anyBead = () => Math.floor(Math.random() * D.size.length);
    const onThink = () => wave(anyBead());
    window.addEventListener('edras-think', onThink);
    const onTab = (e) => { if (reduced || cur.form < 0.8) return; U.uWhirl.value = 0; U.uDirn.value = e.detail; };
    window.addEventListener('edras-tab', onTab);
    const beadAt = (nx, ny) => {
      let best = -1, bd = 0.05;
      for (let k = 0; k < 500; k++) { const i = anyBead(); v3.set(D.pos[i * 3], D.pos[i * 3 + 1], D.pos[i * 3 + 2]).applyMatrix4(brain.matrixWorld).project(camera); const d = (v3.x - nx) ** 2 + (v3.y - ny) ** 2 + v3.z * 0.002; if (d < bd) { bd = d; best = i; } }
      return best;
    };
    // Toy state: every part, the squash and the twist hang on their own spring.
    const HOME = -1.15, spring = (o, to, stiff, damp, dt) => { o.v += ((to - o.x) * stiff - o.v * damp) * dt; o.x += o.v * dt; };
    const pop = PARTS.map(() => ({ x: 0, v: 0 })), squash = { x: 0, v: 0 }, twist = { x: 0, v: 0 }, hop = { x: 0, v: 0 };
    let active = -1, turn = 0, nextTurn = 1.6, hoverAt = 0, hover = -1, burst = 0, travel = 0, seen = [];
    const wake = (i) => { if (i === active) return; active = i; squash.v -= 0.9; hop.v += 0.55; };
    // Shape-shifter state: t runs 0 (brain) → 1 (shape); hold counts down between changes.
    const shift = { t: 0, to: 0, hold: 2.4, i: -1 }, cache = {};
    const nextShape = () => {
      shift.i = (shift.i + 1) % SHAPES.length; const { id, name } = SHAPES[shift.i];
      shapeAttr.array.set(cache[id] || (cache[id] = shapeBeads(id, D.pos, HOME))); shapeAttr.needsUpdate = true;
      if (label2.current) label2.current.textContent = name;
      shift.to = 1; shift.hold = 3; squash.v -= 1.4;
    };
    const toBrain = () => { shift.to = 0; shift.hold = 2.2; squash.v -= 1; };
    const mouse = { x: 0, y: 0, on: 0, ui: false };
    const ndc = (e) => { const r = el.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2]; };

    let drag = false, lx = 0, ly = 0, vy = 0, vx = 0;
    const down = (e) => {
      if (!interactive || e.button) return;
      const box = el.getBoundingClientRect();
      if (e.clientY > box.bottom || e.clientX > document.documentElement.clientWidth) return;
      if (e.target.closest?.('a,button,input,select,textarea,label,summary,h1,h2,h3,p,li,dl,img,table,header,nav,footer,[role=dialog],.surface,.s-panel')) return;
      if (cur.alive > 0.05) { const hit = beadAt(...ndc(e)); if (hit >= 0) wave(hit); }
      travel = 0; e.preventDefault(); drag = true; lx = e.clientX; ly = e.clientY; };
    const move = (e) => { if (e.pointerType !== 'touch') { [mouse.x, mouse.y] = ndc(e); mouse.on = 1; mouse.ui = !!e.target.closest?.('a,button,input,textarea,[role=dialog]'); } if (drag) { travel += Math.abs(e.clientX - lx) + Math.abs(e.clientY - ly); vy = (e.clientX - lx) * 0.006; vx = (e.clientY - ly) * 0.004; lx = e.clientX; ly = e.clientY; } };
    const up = () => { if (drag && travel < 5 && cur.morph > 0.5 && !reduced && (shift.t === 0 || shift.t === 1)) { if (shift.to) toBrain(); else nextShape(); }
      if (drag && travel < 5 && cur.play > 0.5 && !reduced) { burst = 1.5; squash.v -= 3; hop.v += 1.6; } drag = false; };
    window.addEventListener('pointerdown', down); window.addEventListener('pointercancel', up);
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);

    let aspect = 1;
    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
      renderer.setSize(w, h, false); aspect = w / h; camera.aspect = aspect; U.uAspect.value = aspect;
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

    // Labels sit in fixed places around the brain; their lines follow the moving parts.
    const hub = new THREE.Vector3();
    function place(alpha) {
      const L = layer.current, W = el.clientWidth, H = el.clientHeight;
      L.style.opacity = alpha; if (alpha < 0.01) { L.style.visibility = 'hidden'; return; } L.style.visibility = 'visible';
      const lines = L.firstChild.children, tags = L.lastChild.children, small = W < 1024;
      brain.updateMatrixWorld();
      const px = (v) => [(v.x + 1) * W / 2, (1 - v.y) * H / 2];
      const unit = H / 2 / Math.tan((camera.fov * Math.PI) / 360) / camera.position.z * holder.scale.x;
      const [cx, cy] = px(hub.set(holder.position.x, cur.y + 0.02 * holder.scale.x, 0).project(camera));
      PARTS.forEach((q, i) => {
        const on = i === active || burst > 0, d = pop[i].x * cur.play;
        const [ax, ay] = px(v3.set(q.at[0] + q.dir[0] * d, q.at[1] + q.dir[1] * d, q.at[2] + q.dir[2] * d).applyMatrix4(brain.matrixWorld).project(camera));
        const s = seen[i] || (seen[i] = { a: 0 }); s.a += ((small ? (i === active ? 1 : 0) : 1) - s.a) * k(8, dt0);
        const tag = tags[i], tw = tag.offsetWidth, m = small ? 12 : 20;
        let x = cx + q.slot[0] * unit * 1.13, y = small ? cy - unit * 1.5 : cy - q.slot[1] * unit * 0.92;
        if (small) x = W / 2;
        const left = Math.max(m, Math.min(W - tw - m, x - (small || q.align === 'mid' ? tw / 2 : q.align === 'end' ? tw : 0)));
        if (!Number.isFinite(left + y + ax + ay)) return; // the brain has no size yet; a bad value here would stick
        s.x = s.x === undefined ? left : s.x + (left - s.x) * k(14, dt0);
        tag.style.transform = `translate(${s.x.toFixed(1)}px, ${y.toFixed(1)}px) translateY(-50%)`; tag.style.opacity = s.a;
        if (tag.dataset.on !== String(on && !small || i === active)) tag.dataset.on = String(on && !small || i === active);
        const ln = lines[i], below = ay > y; const sx = Math.max(s.x + 12, Math.min(s.x + tw - 12, ax));
        ln.style.opacity = s.a;
        ln.firstChild.setAttribute('d', `M${sx.toFixed(1)} ${(y + (below ? 1 : -1) * (tag.offsetHeight / 2 + 3)).toFixed(1)} L${ax.toFixed(1)} ${ay.toFixed(1)}`);
        ln.lastChild.setAttribute('cx', ax.toFixed(1)); ln.lastChild.setAttribute('cy', ay.toFixed(1));
      });
    }
    let dt0 = 0.016;
    function tick(now) {
      raf = 0; if (!visible || document.hidden) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (document.hasFocus()) frames += 1; else { frames = 0; slow = 0; } // browsers throttle unfocused windows; that isn't a slow machine
      if (frames > 30) { slow += dt; if (frames === 90) { if (slow / 60 > 0.024 && ratio > 0.8) { ratio = Math.max(0.75, ratio * 0.75); renderer.setPixelRatio(ratio); U.uPixel.value = ratio; } frames = 0; slow = 0; } }
      dt0 = dt; const T = target.current, step = dt * 60;
      const s = reduced ? 1 : k(5.5, dt), sf = reduced ? 1 : k(1.6, dt);
      for (const key of ['atrophy', 'slice', 'sliceY', 'x', 'y', 'scale', 'tilt', 'opacity', 'spin', 'alive', 'play', 'morph']) cur[key] += (T[key] - cur[key]) * s;
      cur.form += (T.form - cur.form) * sf;
      if (T.focus >= 0) U.uFocus.value = T.focus;
      focusAmt += ((T.focus >= 0 ? 1 : 0) - focusAmt) * s; U.uFocusAmt.value = focusAmt;
      if (!reduced) U.uTime.value += dt;
      U.uForm.value = cur.form; U.uAtrophy.value = cur.atrophy; U.uSlice.value = cur.slice; U.uSliceY.value = cur.sliceY; U.uOpacity.value = cur.opacity;
      PU.uA.value = cur.slice * cur.opacity; plane.position.y = cur.sliceY;
      const linkA = Math.pow(Math.max(0, cur.form - 0.6) / 0.4, 2) * cur.opacity * (1 - cur.slice * 0.7);
      lmat.opacity = linkA * (U.uLight.value ? 0.3 : 0.22); smat.opacity = linkA * 0.95;

      if (U.uWhirl.value < 1) U.uWhirl.value = Math.min(1, U.uWhirl.value + dt / 1.25);
      const play = Math.max(cur.play, cur.morph); U.uPlay.value = play;
      if (cur.morph > 0.01 || shift.t > 0) {
        if (!reduced && cur.form > 0.9) {
          if (T.morph < 0.5) shift.to = 0;
          else if (shift.t === shift.to) { shift.hold -= dt; if (shift.hold < 0) { if (shift.to) toBrain(); else nextShape(); } }
          shift.t = shift.to ? Math.min(1, shift.t + dt / 1.7) : Math.max(0, shift.t - dt / 1.7);
        }
        U.uMorph.value = shift.t;
        const L2 = label2.current;
        if (L2) {
          const W = el.clientWidth, H = el.clientHeight, u = H / 2 / Math.tan((camera.fov * Math.PI) / 360) / camera.position.z * holder.scale.x, a = Math.max(0, (shift.t - 0.7) / 0.3) * cur.morph;
          L2.style.opacity = a; L2.style.visibility = a > 0.01 ? 'visible' : 'hidden';
          L2.style.transform = `translate(${(W / 2 + cur.x * W / 2 - L2.offsetWidth / 2).toFixed(1)}px, ${(H / 2 - cur.y / holder.scale.x * u + (W < 1024 ? -u * 1.16 - 12 : u * 1.16)).toFixed(1)}px) scale(${(0.7 + 0.3 * a).toFixed(3)})`;
        }
      }
      if (play > 0.01) {
        for (let left = dt; left > 0; left -= 0.016) { // small fixed steps keep the springs stable
          const h = Math.min(left, 0.016);
          pop.forEach((o, i) => spring(o, cur.morph > 0.5 ? 0 : reduced ? 0.1 : burst > 0 ? 1.15 : i === active ? 1 : 0.1, 70, 7.5, h));
          spring(squash, 0, 120, 7, h); spring(hop, 0, 60, 6, h); spring(twist, THREE.MathUtils.clamp(-vy * 9, -0.8, 0.8), 60, 5, h);
        }
        pop.forEach((o, i) => { U.uPart.value[i] = o.x; });
        burst -= dt; U.uTwist.value = twist.x;
        if (!reduced && cur.form > 0.9 && cur.play > 0.5) {
          hoverAt -= dt;
          if (hoverAt < 0) { hoverAt = 0.14; const i = mouse.on && !mouse.ui && !drag ? beadAt(mouse.x, mouse.y) : -1; hover = i >= 0 ? D.part[i] : -1; }
          if (hover >= 0) { wake(hover); nextTurn = 2.2; } else { nextTurn -= dt; if (nextTurn < 0) { nextTurn = 3.4; turn = (turn + 1) % PARTS.length; wake([6, 0, 3, 1, 4, 2, 5, 7][turn]); } }
        }
      }
      const sq = 1 + (reduced ? 0 : squash.x * 0.9 + Math.sin(U.uTime.value * 2.1) * 0.014) * play;
      brain.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
      if (!drag && play > 0.5) {
        const off = Math.atan2(Math.sin(HOME + (reduced ? 0 : Math.sin(U.uTime.value * 0.55) * 0.3) - brain.rotation.y), Math.cos(HOME + (reduced ? 0 : Math.sin(U.uTime.value * 0.55) * 0.3) - brain.rotation.y));
        vy += off * 0.012 * step; vy *= Math.pow(0.9, step); vx *= Math.pow(0.9, step);
        brain.rotation.z = Math.sin(U.uTime.value * 1.1) * 0.05 * play * (reduced ? 0 : 1);
      } else if (!drag) { const e = 1 - Math.pow(0.96, step); vy += ((reduced ? 0 : cur.spin) - vy) * e; vx *= Math.pow(0.9, step); }
      brain.rotation.y += vy * (drag ? 1 : step); if (drag) vy *= 0.6; brain.rotation.x = THREE.MathUtils.clamp(brain.rotation.x + vx + (cur.tilt - brain.rotation.x) * 0.02, -0.7, 0.9);
      const live = reduced ? 0 : cur.alive; U.uLife.value = live;
      if (live > 0.01) {
        U.uWave.value.forEach((w) => { w.w += dt; });
        idle -= dt; if (idle < 0) wave(anyBead());
        const m = U.uMouse.value, e = k(7, dt); m.x += (mouse.x - m.x) * e; m.y += (mouse.y - m.y) * e; m.z += (mouse.on - m.z) * e;
      }
      const lean = k(2.5, dt), my = Math.max(-1, Math.min(1, mouse.y));
      holder.rotation.y += (mouse.x * 0.3 * live - holder.rotation.y) * lean; holder.rotation.x += (-my * 0.2 * live - holder.rotation.x) * lean;
      const halfW = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z * aspect;
      holder.position.set(cur.x * halfW, cur.y + Math.sin(U.uTime.value * 0.9) * 0.022 * live + hop.x * 0.5 * play, 0); holder.scale.setScalar(cur.scale * (aspect >= 1 ? Math.min(1, Math.max(0.62, aspect / 1.7)) : 1));

      if (layer.current) place((U.uWhirl.value < 1 ? 0 : 1) * cur.play * Math.max(0, (cur.form - 0.85) / 0.15) * cur.opacity);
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
      window.removeEventListener('edras-think', onThink); window.removeEventListener('edras-tab', onTab); window.removeEventListener('pointerdown', down); window.removeEventListener('pointercancel', up); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
      [geo, lgeo, sgeo, plane.geometry].forEach((g) => g.dispose()); [mat, lmat, smat, plane.material].forEach((m) => m.dispose());
      renderer.dispose(); renderer.domElement.remove();
    };
  }, [ok, interactive]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { engine.current.applyWorld?.(world); }, [world]);

  return (
    <div ref={wrap} className={className} role="img" aria-label={label || 'A 3D brain made of light. Drag to turn it.'}>
      {ok && parts && (
        <div ref={layer} className="brain-tags" aria-hidden="true" style={{ opacity: 0 }}>
          <svg>{PARTS.map((q) => <g key={q.name}><path /><circle r="4.5" /></g>)}</svg>
          <div>{PARTS.map((q) => <p key={q.name} className="brain-tag"><b>{q.name}</b><span>{q.does}</span></p>)}</div>
        </div>
      )}
      {ok && parts && <p ref={label2} className="shape-tag" aria-hidden="true" />}
      {!ok && <div className="absolute inset-0 grid place-items-center text-sm opacity-70 px-6 text-center">The 3D brain needs WebGL, which is turned off in this browser.</div>}
    </div>
  );
});

export default BrainStage;
