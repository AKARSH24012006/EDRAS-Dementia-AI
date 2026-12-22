// Things the brain can turn into on the Risk Plan page. Each one is drawn flat on a 240 × 200
// canvas, puffed up into a solid, and handed out bead by bead so left stays left.
import { FACTORS } from './riskFactors';

const DRAW = {
  hearing: (g) => {
    g.beginPath(); g.moveTo(84, 176); g.bezierCurveTo(64, 156, 70, 130, 58, 104); g.bezierCurveTo(38, 48, 78, 14, 122, 16); g.bezierCurveTo(170, 18, 190, 60, 176, 98); g.bezierCurveTo(168, 124, 144, 126, 140, 154); g.bezierCurveTo(134, 186, 104, 196, 84, 176); g.fill();
    g.globalCompositeOperation = 'destination-out'; g.lineWidth = 15; g.lineCap = 'round'; g.beginPath(); g.arc(120, 74, 33, Math.PI * 0.95, Math.PI * 2.12); g.stroke(); g.beginPath(); g.moveTo(152, 82); g.quadraticCurveTo(142, 104, 116, 112); g.stroke();
    g.globalCompositeOperation = 'source-over'; g.lineWidth = 14; g.beginPath(); g.arc(150, 80, 66, -0.42, 0.42); g.stroke();
  },
  edu: (g) => {
    g.beginPath(); g.moveTo(113, 176); g.quadraticCurveTo(68, 138, 16, 154); g.lineTo(16, 38); g.quadraticCurveTo(70, 20, 113, 54); g.fill();
    g.beginPath(); g.moveTo(127, 176); g.quadraticCurveTo(172, 138, 224, 154); g.lineTo(224, 38); g.quadraticCurveTo(170, 20, 127, 54); g.fill();
    g.globalCompositeOperation = 'destination-out'; g.lineWidth = 9; g.lineCap = 'round';
    [0, 1, 2].forEach((i) => { g.beginPath(); g.moveTo(38, 64 + i * 27); g.quadraticCurveTo(70, 56 + i * 27, 92, 74 + i * 27); g.stroke(); g.beginPath(); g.moveTo(202, 64 + i * 27); g.quadraticCurveTo(170, 56 + i * 27, 148, 74 + i * 27); g.stroke(); });
  },
  isolation: (g) => {
    [[70, 1], [170, 1]].forEach(([x]) => { g.beginPath(); g.arc(x, 56, 34, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - 47, 184); g.quadraticCurveTo(x - 47, 100, x, 100); g.quadraticCurveTo(x + 47, 100, x + 47, 184); g.fill(); });
  },
  inactive: (g) => { [[14, 66, 24, 68], [42, 40, 34, 120], [164, 40, 34, 120], [202, 66, 24, 68], [70, 86, 100, 28]].forEach(([x, y, w, h]) => { g.beginPath(); g.roundRect(x, y, w, h, 10); g.fill(); }); },
  bp: (g) => { g.beginPath(); g.moveTo(120, 188); g.bezierCurveTo(20, 118, 14, 66, 38, 36); g.bezierCurveTo(62, 8, 104, 16, 120, 52); g.bezierCurveTo(136, 16, 178, 8, 202, 36); g.bezierCurveTo(226, 66, 220, 118, 120, 188); g.fill(); },
  vision: (g) => {
    g.beginPath(); g.moveTo(8, 100); g.quadraticCurveTo(120, -36, 232, 100); g.quadraticCurveTo(120, 236, 8, 100); g.fill();
    g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(38, 100); g.quadraticCurveTo(120, 4, 202, 100); g.quadraticCurveTo(120, 196, 38, 100); g.fill();
    g.globalCompositeOperation = 'source-over'; g.beginPath(); g.arc(120, 100, 35, 0, 7); g.fill();
  },
  diabetes: (g) => {
    g.beginPath(); g.moveTo(120, 8); g.bezierCurveTo(150, 60, 186, 92, 186, 130); g.bezierCurveTo(186, 210, 54, 210, 54, 130); g.bezierCurveTo(54, 92, 90, 60, 120, 8); g.fill();
    g.globalCompositeOperation = 'destination-out'; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.arc(120, 132, 42, Math.PI * 0.62, Math.PI * 1.02); g.stroke();
  },
  alcohol: (g) => {
    g.beginPath(); g.moveTo(66, 10); g.lineTo(174, 10); g.lineTo(166, 70); g.bezierCurveTo(158, 122, 82, 122, 74, 70); g.fill();
    g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(84, 24); g.lineTo(156, 24); g.lineTo(153, 46); g.lineTo(87, 46); g.fill(); g.globalCompositeOperation = 'source-over';
    g.beginPath(); g.roundRect(111, 104, 18, 72, 4); g.fill(); g.beginPath(); g.roundRect(74, 170, 92, 18, 8); g.fill();
  },
};
export const SHAPES = Object.keys(DRAW).map((id) => ({ id, name: FACTORS.find((f) => f.id === id).name }));

const W = 240, H = 200;
// `pos` is the brain's own bead list; `yaw` is the angle the brain rests at, so shapes face the viewer.
export function shapeBeads(id, pos, yaw) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.strokeStyle = '#fff'; DRAW[id](g);
  const px = g.getImageData(0, 0, W, H).data, d = new Float32Array(W * H), at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : d[y * W + x]);
  for (let i = 0; i < W * H; i++) d[i] = px[i * 4 + 3] > 127 ? 99 : 0;
  // distance to the nearest edge, so middles are thick and rims are round
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[y * W + x]) d[y * W + x] = Math.min(d[y * W + x], at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + 1.41, at(x + 1, y - 1) + 1.41);
  for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) if (d[y * W + x]) d[y * W + x] = Math.min(d[y * W + x], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + 1.41, at(x - 1, y + 1) + 1.41);
  // Visible beads sit in neat rows on the front and back. The brain has far more beads than a
  // shape needs, so the rest travel along and shrink away (w = 0).
  const pts = [], G = 4.1, put = (x, y, side) => { const t = Math.min(1, at(Math.round(x), Math.round(y)) / 17); pts.push([(x - W / 2) / 104, (H / 2 - y) / 104 - 0.02, Math.sqrt(1 - (1 - t) * (1 - t)) * 0.26 * side]); };
  for (const side of [1, -1]) for (let y = 1, row = 0; y < H; y += G * 0.87, row++) for (let x = (row % 2) * G * 0.5; x < W; x += G) {
    const jx = x + (Math.random() - 0.5) * 1.2, jy = y + (Math.random() - 0.5) * 1.2;
    if (at(Math.round(jx), Math.round(jy)) > 1.2) put(jx, jy, side);
  }
  const n = pos.length / 3, all = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  const vis = all.slice(0, pts.length), rest = all.slice(pts.length);
  // match beads by where they already are on screen: sort into columns, then by height
  const s = Math.sin(yaw), co = Math.cos(yaw), COL = 60;
  const rank = (list, x, y) => { const byX = list.sort((a, b) => x(a) - x(b)), out = []; for (let i = 0; i < byX.length; i += COL) out.push(...byX.slice(i, i + COL).sort((a, b) => y(a) - y(b))); return out; };
  const from = rank(vis, (i) => pos[i * 3] * co + pos[i * 3 + 2] * s, (i) => pos[i * 3 + 1]), to = rank(pts, (p) => p[0], (p) => p[1]);
  const out = new Float32Array(n * 4);
  const set = (b, [x, y, z], w) => { out[b * 4] = x * co - z * s; out[b * 4 + 1] = y; out[b * 4 + 2] = x * s + z * co; out[b * 4 + 3] = w; };
  from.forEach((b, i) => set(b, to[i], 1)); rest.forEach((b) => set(b, to[Math.floor(Math.random() * to.length)], 0));
  return out;
}
