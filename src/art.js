// Every picture is drawn here in code. Land is drawn once per kind and kept; creatures are drawn live so they can move.
import { rng } from './sim.js';
const TAU = Math.PI * 2;
export const HW = 32, HH = 16;               // half a tile, wide and tall
export const RISE = 15;                      // how far high ground stands up
const DEEP = 15;                             // how much of a tile's side shows

const TOP = {
  frostfield: ['#e6ecfb', '#b9c6e8'], heath: ['#c7a857', '#93773a'], dune: ['#f4cf85', '#d19c50'],
  snowywood: ['#dbe7f2', '#93a7c4'], meadow: ['#8ccb5a', '#558f3c'], jungle: ['#3fa05a', '#22683f'],
  ice: ['#b8ecf6', '#7cc3dd'], lake: ['#3f9fd8', '#2a6fae'], hotspring: ['#4fd6c4', '#c97f45'],
  snowpeak: ['#cfd8ea', '#75819f'], crag: ['#a39a92', '#6d645f'], volcano: ['#5a4149', '#33232c'],
};
const SOIL = { cold: ['#8d97b8', '#6a7398'], mild: ['#a06f4d', '#7a4f38'], hot: ['#b0633c', '#82412c'] };
const CLIMATE = l => ['frostfield', 'snowywood', 'ice', 'snowpeak'].includes(l) ? 'cold' : ['dune', 'jungle', 'hotspring', 'volcano'].includes(l) ? 'hot' : 'mild';
export const HIGH = new Set(['snowpeak', 'crag', 'volcano']), WET = new Set(['ice', 'lake', 'hotspring']);
export const lift = land => HIGH.has(land) ? RISE : WET.has(land) ? -4 : 0;

const poly = (g, pts, fill) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } };
const oval = (g, x, y, rx, ry, fill, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); if (fill) { g.fillStyle = fill; g.fill(); } };
const diamond = (g, y, fill, k = 1) => poly(g, [[0, y - HH * k], [HW * k, y], [0, y + HH * k], [-HW * k, y]], fill);

function leaf(g, x, y, len, w, a, fill) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * .45, -w, len, 0); g.quadraticCurveTo(len * .45, w, 0, 0); g.fillStyle = fill; g.fill(); g.restore(); }
function pine(g, x, y, h) {
  poly(g, [[x - 1.4, y], [x + 1.4, y], [x + 1, y - 5], [x - 1, y - 5]], '#6b4a45');
  for (let i = 0; i < 3; i++) { const b = y - 3 - i * h * .25, w = h * (.32 - i * .07); poly(g, [[x - w, b], [x + w, b], [x, b - h * .45]], '#3f6d72'); poly(g, [[x, b], [x + w, b], [x, b - h * .45]], '#2f5661'); poly(g, [[x - w * .5, b - h * .2], [x + w * .5, b - h * .2], [x, b - h * .45]], '#f4f8ff'); }
}
function palm(g, x, y, h, lean) {
  g.strokeStyle = '#7b5636'; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x, y - h * .6, x + lean, y - h); g.stroke();
  for (const [a, c] of [[-2.9, '#1f6f45'], [-.2, '#1f6f45'], [-2.2, '#38a35b'], [-.9, '#38a35b'], [2.7, '#2c8a4e'], [.45, '#2c8a4e'], [-1.55, '#59c26c']]) leaf(g, x + lean, y - h, 12, 3.4, a, c);
}
function peak(g, r, y, h, lit, dark, cap) {
  const tx = (r() - .5) * 6, ty = y - h, L = [-HW * .74, y + 1], R = [HW * .74, y + 1], F = [(r() - .5) * 8, y + HH * .72], B = [0, y - HH * .6];
  poly(g, [L, B, R, [tx, ty]], dark); poly(g, [L, F, [tx, ty]], lit); poly(g, [F, R, [tx, ty]], dark);
  g.globalAlpha = .25; poly(g, [[L[0] * .5, y - h * .28], [F[0] * .6 - 5, y + 4], [tx, ty]], '#fff'); g.globalAlpha = 1;
  if (cap) { const m = (p, k) => [tx + (p[0] - tx) * k, ty + (p[1] - ty) * k]; poly(g, [[tx, ty], m(L, .52), m([-9, y + 4], .42), m(F, .56)], '#fff'); poly(g, [[tx, ty], m(F, .56), m([9, y + 4], .4), m(R, .5)], '#d5e2f7'); }
  return [tx, ty];
}

function paintTile(g, land, v, flat) {
  const r = rng(v * 977 + land.length * 31 + land.charCodeAt(1)), [top, rim] = TOP[land], soil = SOIL[CLIMATE(land)], y = -lift(land), foot = DEEP;
  const spot = k => { const a = r() * TAU, d = Math.sqrt(r()) * k; return [Math.cos(a) * d * HW * .8, y + Math.sin(a) * d * HH * .8]; };
  const base = HIGH.has(land) ? [top, rim] : soil;
  poly(g, [[-HW, y], [0, y + HH], [0, HH + foot], [-HW, foot]], base[0]); poly(g, [[HW, y], [0, y + HH], [0, HH + foot], [HW, foot]], base[1]);
  if (!HIGH.has(land)) { const t = 4; poly(g, [[-HW, y], [0, y + HH], [0, y + HH + t], [-HW * .66, y + HH * .34 + t + 2], [-HW * .33, y + HH * .66 + t - 1], [-HW, y + t]], rim); g.globalAlpha = .75; poly(g, [[HW, y], [0, y + HH], [0, y + HH + t], [HW * .4, y + HH * .6 + t + 2], [HW, y + t]], rim); g.globalAlpha = 1; }
  diamond(g, y, top, 1.012);
  g.save(); diamond(g, y); g.clip();
  g.globalAlpha = .5; for (let i = 0; i < 4; i++) { const [a, b] = spot(1); oval(g, a, b, 6 + r() * 8, 2.5 + r() * 3, i % 2 ? rim : '#fff'); g.globalAlpha = .13; } g.globalAlpha = 1;
  if (land === 'lake' || land === 'hotspring') {
    if (land === 'hotspring') { diamond(g, y, '#ee9f52'); diamond(g, y, '#f7d77c', .9); diamond(g, y, '#4fd6c4', .78); diamond(g, y + 1, '#2bb3ba', .5); }
    else { diamond(g, y + 2, '#3590cb', .8); }
    g.strokeStyle = '#ffffff88'; g.lineWidth = 1.2; g.lineCap = 'round'; for (let i = 0; i < 3; i++) { const [a, b] = spot(.7); g.beginPath(); g.moveTo(a - 5, b); g.quadraticCurveTo(a, b - 2, a + 5, b); g.stroke(); }
  }
  if (land === 'ice') { g.strokeStyle = '#fff'; g.lineWidth = 1; for (let i = 0; i < 3; i++) { const [a, b] = spot(.6); g.beginPath(); g.moveTo(a - 9, b - 2); g.lineTo(a, b); g.lineTo(a + 5, b - 4); g.moveTo(a, b); g.lineTo(a + 4, b + 4); g.stroke(); } g.globalAlpha = .5; poly(g, [[-16, y - 2], [-4, y - 9], [2, y - 9], [-12, y + 2]], '#fff'); g.globalAlpha = 1; }
  if (land === 'dune') { g.strokeStyle = '#d8a45a'; g.lineWidth = 1.4; for (let i = -1; i < 3; i++) { g.beginPath(); g.moveTo(-26, y + i * 6 - 2); g.quadraticCurveTo(-8, y + i * 6 - 7, 4, y + i * 6 - 1); g.quadraticCurveTo(14, y + i * 6 + 4, 28, y + i * 6 - 3); g.stroke(); } }
  g.restore();
  if (flat) return;
  const spots = n => Array.from({ length: n }, () => spot(.8)).sort((a, b) => a[1] - b[1]);
  if (land === 'meadow') { const hue = ['#fff', '#ffd84d', '#ff9ecb'][v % 3]; for (const [a, b] of spots(6)) { g.strokeStyle = '#4c8f38'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(a - 2, b); g.lineTo(a - 3, b - 4); g.moveTo(a, b); g.lineTo(a, b - 5); g.moveTo(a + 2, b); g.lineTo(a + 3.4, b - 4); g.stroke(); if (r() < .55) oval(g, a, b - 5.6, 1.7, 1.5, hue); } }
  if (land === 'heath') for (const [a, b] of spots(5)) { if (r() < .3) { oval(g, a, b - 2, 4, 3, '#8b7f78'); oval(g, a - 1, b - 3, 2.4, 1.5, '#b0a49b'); } else for (let i = -2; i < 3; i++) { g.strokeStyle = '#7d7a3c'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(a, b); g.lineTo(a + i * 1.7, b - 5); g.stroke(); oval(g, a + i * 1.7, b - 5.6, 1.1, 1.5, '#b46bb4'); } }
  if (land === 'dune' && v % 3 === 0) { const [a, b] = spot(.4); g.strokeStyle = '#5c9a62'; g.lineCap = 'round'; g.lineWidth = 4.4; g.beginPath(); g.moveTo(a, b); g.lineTo(a, b - 13); g.stroke(); g.lineWidth = 3; g.beginPath(); g.moveTo(a, b - 6); g.lineTo(a + 5, b - 6); g.lineTo(a + 5, b - 10); g.moveTo(a, b - 4); g.lineTo(a - 5, b - 5); g.lineTo(a - 5, b - 8); g.stroke(); oval(g, a, b - 15.5, 2, 1.6, '#ff7fa5'); }
  if (land === 'frostfield') for (const [a, b] of spots(3)) { poly(g, [[a - 2.4, b], [a + 2.4, b], [a + .6, b - 7 - r() * 4]], '#a9c4f1'); poly(g, [[a, b], [a + 2.4, b], [a + .6, b - 7]], '#7f9fd8'); }
  if (land === 'snowywood') for (const [a, b] of spots(3)) pine(g, a, b + 1, 19 + r() * 7);
  if (land === 'jungle') { for (const [a, b] of spots(5)) for (let i = 0; i < 4; i++) leaf(g, a, b, 8, 2.4, -2.7 + i * .75, i % 2 ? '#2c8a4e' : '#4db565'); const [a, b] = spot(.45); palm(g, a, b, 19 + r() * 6, (r() - .5) * 8); if (v % 2) { const [c, d] = spot(.8); oval(g, c, d - 3, 2.2, 2, '#ff6f61'); } }
  if (land === 'crag') peak(g, r, y, 25 + r() * 7, '#b9afa5', '#7b716b');
  if (land === 'snowpeak') peak(g, r, y, 30 + r() * 7, '#a3aeca', '#6f7b9c', true);
  if (land === 'volcano') {
    const h = 23 + r() * 4, ty = y - h, k = 9; poly(g, [[-HW * .78, y + 1], [-k, ty], [k, ty], [HW * .78, y + 1], [2, y + HH * .76]], '#3b2831'); poly(g, [[-HW * .78, y + 1], [-k, ty], [1, ty + 4], [2, y + HH * .76]], '#6b4a50');
    oval(g, 0, ty, k, 4, '#7b2320'); oval(g, 0, ty + .6, k - 1.8, 2.9, '#ff8a2a'); oval(g, -1, ty + .8, 4, 1.6, '#ffe07a');
    g.strokeStyle = '#ff6a22'; g.lineCap = 'round'; g.lineWidth = 3; g.beginPath(); g.moveTo(-2, ty + 3); g.quadraticCurveTo(-7, ty + 11, -4, ty + 16); g.quadraticCurveTo(-3, ty + 22, -10, y + 5); g.stroke(); g.strokeStyle = '#ffc04d'; g.lineWidth = 1.2; g.stroke();
  }
}
const sheets = new Map(); export const SS = 3;
// One picture per land and variant. The tile's middle, at ground level, is at (OX, OY).
export const TW = 72, TH = 104, OX = 36, OY = 70;
export function tile(land, v, flat) {
  const key = land + v + (flat ? 'f' : ''); let c = sheets.get(key); if (c) return c;
  c = document.createElement('canvas'); c.width = TW * SS; c.height = TH * SS; const g = c.getContext('2d'); g.scale(SS, SS); g.translate(OX, OY); g.lineJoin = 'round'; paintTile(g, land, v, flat); sheets.set(key, c); return c;
}

// ---- creatures ----
const SKIN = {
  fire: { hi: '#ff8a4c', mid: '#e8452f', lo: '#a3222c', belly: '#ffd48a', line: '#571322', wing: '#ffab3d', wing2: '#c92f2b', horn: '#fff0cf', eye: '#ffd23f', glow: '#ff8a2a' },
  frost: { hi: '#eaf6ff', mid: '#9cc4f4', lo: '#5f7fcb', belly: '#ffffff', line: '#26346f', wing: '#dff1ff', wing2: '#86a9ee', horn: '#7fe3f5', eye: '#5b6bff', glow: '#a6d8ff' },
  water: { hi: '#6fe6dc', mid: '#1fa6b8', lo: '#146a94', belly: '#e9fbe2', line: '#0b3557', wing: '#ffb199', wing2: '#f0698a', horn: '#ffd9c2', eye: '#ffe27a', glow: '#5fe0e6' },
  forest: { hi: '#a6da5b', mid: '#4f9f45', lo: '#2c6a41', belly: '#f1ecb0', line: '#173a2c', wing: '#d7e86a', wing2: '#6fb046', horn: '#8a5a3a', eye: '#ffb03a', glow: '#b6ec6a' },
};
export const glow = k => SKIN[k]?.glow || '#cbb7ff';
const AGE = [{ s: .52, head: 1.62, wing: .5, neck: .45 }, { s: .76, head: 1.24, wing: .82, neck: .8 }, { s: 1.12, head: 1, wing: 1.12, neck: 1 }];

const shade = (g, y0, y1, a, b, c) => { const l = g.createLinearGradient(0, y0, 0, y1); l.addColorStop(0, a); l.addColorStop(.45, b); l.addColorStop(1, c); return l; };
// A tapering tube along a curve, for tails, necks and legs
function tube(g, p, r0, r1, fill, line) {
  const L = [], R = [], N = 14; let tip;
  for (let i = 0; i <= N; i++) {
    const t = i / N, u = 1 - t, q = p.length === 4 ? [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t] : [u * u, 2 * u * t, t * t], d = p.length === 4 ? [-3 * u * u, 3 * u * u - 6 * u * t, 6 * u * t - 3 * t * t, 3 * t * t] : [-2 * u, 2 * u - 2 * t, 2 * t];
    let x = 0, y = 0, dx = 0, dy = 0; p.forEach((c, j) => { x += c[0] * q[j]; y += c[1] * q[j]; dx += c[0] * d[j]; dy += c[1] * d[j]; });
    const m = Math.hypot(dx, dy) || 1, r = r0 + (r1 - r0) * t; L.push([x - dy / m * r, y + dx / m * r]); R.unshift([x + dy / m * r, y - dx / m * r]); tip = [x, y, Math.atan2(dy, dx)];
  }
  g.beginPath(); [...L, ...R].forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); if (line) { g.strokeStyle = line; g.stroke(); } g.fillStyle = fill; g.fill(); return tip;
}
const blob = (g, fill, line) => { g.strokeStyle = line; g.stroke(); g.fillStyle = fill; g.fill(); };

function wing(g, kind, c, a, far) {
  g.save(); g.rotate(a); const main = far ? c.wing2 : c.wing, bone = far ? c.lo : c.mid;
  if (kind === 'fire') { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-6, -20, -14, -34); g.lineTo(-42, -40); g.quadraticCurveTo(-35, -30, -40, -20); g.quadraticCurveTo(-29, -19, -28, -8); g.quadraticCurveTo(-18, -9, -10, 3); g.closePath(); blob(g, main, c.line); g.strokeStyle = bone; g.lineWidth = 2; for (const [x, y] of [[-42, -40], [-40, -20], [-28, -8]]) { g.beginPath(); g.moveTo(-14, -34); g.quadraticCurveTo(-22, -30, x, y); g.stroke(); } g.lineWidth = 3.4; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-6, -20, -14, -34); g.stroke(); }
  if (kind === 'frost') { for (let i = 5; i >= 0; i--) { const n = i / 5; g.save(); g.translate(-3 - n * 9, -4 - n * 22); g.rotate(-2.75 + n * .75); g.beginPath(); g.moveTo(0, -4); g.lineTo(18 + n * 14, -4); g.lineTo(25 + n * 16, 0); g.lineTo(16 + n * 12, 5); g.lineTo(0, 5); g.closePath(); blob(g, i % 2 ? main : c.wing2, c.line); g.restore(); } g.strokeStyle = c.line; g.lineCap = 'round'; g.lineWidth = 6.5; g.beginPath(); g.moveTo(0, 0); g.lineTo(-12, -27); g.stroke(); g.strokeStyle = bone; g.lineWidth = 3.8; g.stroke(); }
  if (kind === 'water') { g.beginPath(); g.moveTo(0, 2); g.quadraticCurveTo(-6, -22, -20, -36); g.quadraticCurveTo(-23, -28, -30, -28); g.quadraticCurveTo(-29, -20, -36, -16); g.quadraticCurveTo(-30, -10, -33, -3); g.quadraticCurveTo(-18, -2, 0, 6); g.closePath(); blob(g, main, c.line); g.strokeStyle = far ? '#c94a70' : '#f0698a'; g.lineWidth = 1.8; for (const [x, y] of [[-19, -32], [-29, -25], [-33, -15], [-30, -4]]) { g.beginPath(); g.moveTo(-2, 0); g.lineTo(x, y); g.stroke(); } }
  if (kind === 'forest') { for (const [b, l, w] of [[-2.95, 28, 10], [-2.5, 36, 12], [-2.02, 36, 12]]) { g.save(); g.rotate(b); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * .2, -w, l * .7, -w, l + 5, 0); g.bezierCurveTo(l * .7, w, l * .2, w, 0, 0); blob(g, main, c.line); g.strokeStyle = far ? '#4c8a3b' : '#8fc04e'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(3, 0); g.lineTo(l, 0); for (const k of [.35, .58, .78]) { g.moveTo(l * k, 0); g.lineTo(l * k + 6, -5); g.moveTo(l * k, 0); g.lineTo(l * k + 6, 5); } g.stroke(); g.restore(); g.lineWidth = 2.4; } }
  g.restore();
}

// Draws a creature sitting with its feet at (0, 0), facing right. o: { t, seed, sad, hop 0..1, dark }
export function creature(g, kind, stage, o = {}) {
  const c = SKIN[kind], A = AGE[stage], t = (o.t || 0) + (o.seed || 0) * 1.7, breath = Math.sin(t * 1.9), sad = o.sad ? 1 : 0, hop = o.hop || 0;
  g.save(); g.lineJoin = 'round'; g.scale(A.s, A.s); if (o.dark) g.filter = 'brightness(0)';
  g.translate(0, -Math.sin(hop * Math.PI) * 13); g.scale(1, 1 + breath * .012);
  const O = () => { g.lineWidth = 2.6 / Math.sqrt(A.s); };
  const flap = hop ? Math.sin(hop * TAU * 2) * .55 : Math.max(0, Math.sin(t * .55) - .86) * 5 * Math.sin(t * 11) * .5, wa = .12 + breath * .035 + flap - sad * .75;
  const body = shade(g, -40, 2, c.hi, c.mid, c.lo);
  // far wing
  g.save(); g.translate(4, -31); g.scale(A.wing * .92, A.wing * .92); O(); wing(g, kind, c, wa + .62, true); g.restore();
  // tail, with something different at the end for each kind
  const sw = Math.sin(t * 1.3) * 4 * (1 - sad * .7); O(); const tip = tube(g, [[-9, -9], [-36, 4], [-38 + sw, -14], [-30 + sw, -21]], 7.5, 1.6, shade(g, -22, 2, c.mid, c.mid, c.lo), c.line);
  g.save(); g.translate(tip[0], tip[1]); O();
  if (kind === 'fire') { const f = 1 + Math.sin(t * 9) * .14; g.beginPath(); g.moveTo(-6, 0); g.quadraticCurveTo(-8, -9, 1, -19 * f); g.quadraticCurveTo(2, -11, 7, -9); g.quadraticCurveTo(8, 3, 0, 4); g.quadraticCurveTo(-5, 4, -6, 0); blob(g, '#ff7a1f', c.line); oval(g, 1, -2, 3.4, 5, '#ffe07a'); }
  if (kind === 'frost') { for (const a of [-2.2, -1.5, -.8]) { g.save(); g.rotate(a); g.beginPath(); g.moveTo(-2, -3); g.lineTo(15, 0); g.lineTo(-2, 3); g.closePath(); blob(g, '#8fe6f7', c.line); g.restore(); } }
  if (kind === 'water') { g.beginPath(); g.moveTo(0, 3); g.quadraticCurveTo(-13, -3, -13, -14); g.quadraticCurveTo(-5, -11, 1, -7); g.quadraticCurveTo(5, -13, 13, -13); g.quadraticCurveTo(12, -2, 0, 3); blob(g, c.wing, c.line); }
  if (kind === 'forest') for (const a of [-2.3, -.7, -1.5]) { g.save(); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(7, -6, 15, 0); g.quadraticCurveTo(7, 6, 0, 0); blob(g, c.wing, c.line); g.restore(); }
  g.restore();
  // far front leg, then body
  O(); tube(g, [[7, -20], [13, -10], [12, -1]], 5, 3.6, c.lo, c.line);
  g.beginPath(); g.moveTo(8, -36); g.bezierCurveTo(19, -26, 17, -6, 5, -1); g.bezierCurveTo(-6, 2, -20, 1, -18, -12); g.bezierCurveTo(-16, -26, -8, -40, 8, -36); O(); blob(g, body, c.line);
  g.save(); g.clip(); oval(g, 13, -17, 9.5, 17, c.belly, -.12); g.strokeStyle = c.line + '33'; g.lineWidth = 1.4; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(5, -27 + i * 7); g.quadraticCurveTo(12, -24 + i * 7, 20, -28 + i * 7); g.stroke(); } g.restore();
  // hind leg and near front leg
  g.beginPath(); g.ellipse(-7, -8.5, 9.5, 8.6, -.3, 0, TAU); O(); blob(g, shade(g, -17, 0, c.hi, c.mid, c.mid), c.line); g.beginPath(); g.ellipse(0, -1.6, 7, 3.2, 0, 0, TAU); blob(g, c.mid, c.line);
  tube(g, [[4, -21], [5, -10], [8, -1.5]], 5.4, 4, shade(g, -21, 0, c.hi, c.mid, c.mid), c.line); g.beginPath(); g.ellipse(9.5, -1.2, 5.2, 3, 0, 0, TAU); O(); blob(g, c.mid, c.line);
  oval(g, 3.4, -20, 5.6, 3.6, c.mid);
  // neck
  const nl = 17 * A.neck, look = Math.sin(t * .7) * 1.6, hx = 9 + look + sad * 5, hy = -36 - nl + breath * .7 + sad * 9;
  O(); tube(g, [[4, -31], [1, -36 - nl * .6], [hx, hy]], 8.4, 6, shade(g, hy, -30, c.hi, c.hi, c.mid), c.line);
  oval(g, 5, -30, 7.6, 4.6, shade(g, -40, 2, c.hi, c.mid, c.lo)); // hide the join
  // spines down the neck and back
  for (let i = 0; i < 5; i++) { const k = i / 4, x = -1.6 - k * 14.6 + (1 - k) * (hx - 9) * .4, y = hy + 5 + k * (-14 - hy), s = 5.6 - Math.abs(k - .4) * 3; g.save(); g.translate(x, y); g.rotate(-2.5 + k * -.25); g.beginPath(); if (kind === 'forest') { g.moveTo(0, -3); g.quadraticCurveTo(s, -4, s * 1.8, 0); g.quadraticCurveTo(s, 4, 0, 3); } else if (kind === 'water') { g.moveTo(0, -4); g.quadraticCurveTo(s * 1.5, -5, s * 1.4, 1); g.lineTo(0, 4); } else { g.moveTo(0, -3.4); g.lineTo(s * (kind === 'frost' ? 2 : 1.6), 0); g.lineTo(0, 3.4); } g.closePath(); g.lineWidth = 1.8; blob(g, kind === 'fire' ? c.wing : kind === 'frost' ? '#8fe6f7' : c.wing, c.line); g.restore(); }
  // head
  g.save(); g.translate(hx + 2, hy - 2); g.scale(A.head, A.head); g.rotate(sad * .28 + Math.sin(t * .9) * .035); g.lineWidth = 2.3 / Math.sqrt(A.s * A.head);
  const horn = far => {
    const f = far ? 3.5 : 0, col = far ? c.lo : c.horn; g.save(); g.translate(f, far ? -1 : 0);
    if (kind === 'fire') { g.beginPath(); g.moveTo(-5, -5); g.quadraticCurveTo(-14, -9, -16, -20); g.quadraticCurveTo(-7, -17, 0, -8); g.closePath(); blob(g, far ? '#d9bb8e' : col, c.line); }
    if (kind === 'frost') for (const [a, l] of [[-2.65, 17], [-2.1, 13]]) { g.save(); g.translate(-3, -6); g.rotate(a); g.beginPath(); g.moveTo(0, -3); g.lineTo(l, -1); g.lineTo(0, 3); g.closePath(); blob(g, far ? '#5cb9d8' : col, c.line); g.restore(); }
    if (kind === 'water') { g.beginPath(); g.moveTo(-6, -4); g.quadraticCurveTo(-11, -15, -20, -15); g.quadraticCurveTo(-17, -9, -20, -5); g.quadraticCurveTo(-16, -2, -17, 4); g.quadraticCurveTo(-11, 4, -6, 2); g.closePath(); blob(g, far ? c.wing2 : c.wing, c.line); }
    if (kind === 'forest') { const p = () => { g.beginPath(); g.moveTo(-3, -7); g.quadraticCurveTo(-8, -13, -7, -21); g.moveTo(-6.4, -13); g.lineTo(-14, -17); g.moveTo(-7.4, -16.5); g.lineTo(-1.5, -20); g.lineCap = 'round'; g.stroke(); }; const w = g.lineWidth; g.lineWidth = 5; g.strokeStyle = c.line; p(); g.lineWidth = 2.5; g.strokeStyle = far ? '#6c4530' : c.horn; p(); g.lineWidth = w; if (!far) leaf(g, -13, -17, 6, 2.6, -2.2, c.wing); }
    g.restore();
  };
  horn(true);
  g.beginPath(); g.moveTo(-8, 0); g.bezierCurveTo(-9, -11, 5, -13, 9, -6); g.bezierCurveTo(12, -4, 19, -4, 19, 1); g.bezierCurveTo(19, 6, 11, 7, 6, 7); g.bezierCurveTo(0, 9, -8, 8, -8, 0); blob(g, shade(g, -11, 8, c.hi, c.hi, c.mid), c.line);
  g.save(); g.clip(); oval(g, 13, 7, 10, 4.6, c.belly); g.restore();
  horn(false);
  g.strokeStyle = c.line; g.lineCap = 'round'; g.lineWidth = 1.3; g.beginPath(); if (sad) { g.moveTo(9, 4.6); g.quadraticCurveTo(13, 2.2, 17, 4.4); } else { g.moveTo(8, 2.6); g.quadraticCurveTo(12, 5.4, 17.4, 2.6); } g.stroke(); oval(g, 16.4, -1.2, 1, .8, c.line);
  // eye
  const blink = (t * .31 % 1) < .035 || (o.hop > .15 && o.hop < .85);
  if (blink) { g.lineWidth = 1.7; g.beginPath(); g.moveTo(.6, -2.4); g.quadraticCurveTo(4, -5.4, 7.4, -2.4); g.stroke(); }
  else { oval(g, 4, -2.6, 4, 4.6, c.line); oval(g, 4.3, -2.4, 3.2, 3.8, c.eye); oval(g, 4.9, -2.2, 1.9, 2.9, '#1a1024'); oval(g, 3.9, -4, 1.2, 1.4, '#fff'); if (sad) { g.beginPath(); g.moveTo(-1, -4.4); g.lineTo(8.6, -7.2); g.lineTo(8.6, -10); g.lineTo(-1, -9); g.closePath(); g.fillStyle = c.hi; g.fill(); g.lineWidth = 1.6; g.beginPath(); g.moveTo(-.4, -4.2); g.lineTo(8, -6.4); g.stroke(); } }
  if (!sad) { g.globalAlpha = .45; oval(g, 5.6, 3.4, 2.6, 1.3, '#ff7f8f'); g.globalAlpha = 1; }
  g.restore();
  // near wing last, in front of the back
  g.save(); g.translate(-3, -29); g.scale(A.wing, A.wing); O(); wing(g, kind, c, wa, false); g.restore();
  g.restore();
}

export function nest(g) {
  oval(g, 0, 1, 19, 8.5, '#00000030'); const r = rng(5); g.lineCap = 'round';
  oval(g, 0, -1, 15, 6.5, '#5d3b2a');
  for (let i = 0; i < 34; i++) { const a = i / 34 * TAU + r() * .2, x = Math.cos(a) * 15, y = Math.sin(a) * 6.6 - 2; if (y > -2.4) continue; twig(g, r, a, x, y); }
}
export function nestFront(g) { const r = rng(9); g.lineCap = 'round'; for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI + (r() - .5) * .2; twig(g, r, a, Math.cos(a) * 15.5, Math.sin(a) * 7 - 2); } }
function twig(g, r, a, x, y) { const d = a + Math.PI / 2 + (r() - .5) * .9, l = 4 + r() * 3; g.strokeStyle = ['#a9764a', '#8a5a37', '#c99a62', '#6f4630'][Math.floor(r() * 4)]; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x - Math.cos(d) * l, y - Math.sin(d) * l * .5 - r() * 3); g.lineTo(x + Math.cos(d) * l, y + Math.sin(d) * l * .5 - r() * 3); g.stroke(); }

export function egg(g, o = {}) {
  const t = o.t || 0, p = o.p || 0, near = Math.max(0, p - .55) / .45, w = o.asleep ? 0 : Math.sin(t * (3 + near * 9)) * (.02 + near * .1) * (Math.sin(t * 1.1) > .1 - near ? 1 : .15);
  g.save(); g.rotate(w);
  if (!o.asleep && o.glow) { const l = g.createRadialGradient(0, -14, 3, 0, -14, 30); l.addColorStop(0, o.glow + 'bb'); l.addColorStop(1, o.glow + '00'); g.globalAlpha = .45 + .3 * Math.sin(t * 2.2); g.fillStyle = l; g.fillRect(-32, -46, 64, 64); g.globalAlpha = 1; }
  const path = () => { g.beginPath(); g.moveTo(0, -31); g.bezierCurveTo(9, -31, 13.5, -17, 12.5, -10); g.bezierCurveTo(11, 1, -11, 1, -12.5, -10); g.bezierCurveTo(-13.5, -17, -9, -31, 0, -31); };
  path(); g.strokeStyle = '#4a2c5e'; g.lineWidth = 2.4; g.stroke(); const s = g.createLinearGradient(-10, -30, 10, 0); s.addColorStop(0, o.asleep ? '#d9d3e4' : '#fff4dc'); s.addColorStop(.6, o.asleep ? '#b3aac6' : '#f0c6a8'); s.addColorStop(1, o.asleep ? '#857b9d' : '#b9789a'); g.fillStyle = s; g.fill();
  g.save(); g.clip(); g.globalAlpha = .55; const r = rng(o.seed || 3); for (let row = 0; row < 5; row++) for (let i = -2; i < 3; i++) { const x = i * 7 + (row % 2) * 3.5, y = -5 - row * 5.6; g.beginPath(); g.arc(x, y, 3.8, Math.PI * .1, Math.PI * .9); g.strokeStyle = o.asleep ? '#7b7193' : r() < .3 && o.glow ? o.glow : '#b06a86'; g.lineWidth = 1.5; g.stroke(); } g.globalAlpha = .7; oval(g, -5, -22, 2.4, 4.6, '#fff', .3); g.restore();
  if (p > .6) { g.strokeStyle = '#4a2c5e'; g.lineWidth = 1.5; g.lineJoin = 'miter'; g.beginPath(); const n = Math.ceil((p - .6) / .4 * 6); g.moveTo(-11, -15); for (let i = 1; i <= n; i++) g.lineTo(-11 + i * 3.7, -15 + (i % 2 ? -4 : 2)); g.stroke(); }
  g.restore();
}
