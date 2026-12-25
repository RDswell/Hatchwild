// Every picture is drawn here in code. Land is drawn once per kind and kept; creatures are drawn live so they can move.
import { rng } from './sim.js';
import { beast, isBeast, beastMouth } from './beasts.js';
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
export const oval = (g, x, y, rx, ry, fill, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); if (fill) { g.fillStyle = fill; g.fill(); } };
const diamond = (g, y, fill, k = 1) => poly(g, [[0, y - HH * k], [HW * k, y], [0, y + HH * k], [-HW * k, y]], fill);

export function leaf(g, x, y, len, w, a, fill) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * .45, -w, len, 0); g.quadraticCurveTo(len * .45, w, 0, 0); g.fillStyle = fill; g.fill(); g.restore(); }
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
  griffin: { hi: '#e9b765', mid: '#c98a3c', lo: '#8f5527', belly: '#fff3dc', line: '#43230f', wing: '#f7ead2', wing2: '#a8703a', horn: '#fff', eye: '#ffcf3a', glow: '#ffd98a' },
};
const GLOW = { phoenix: '#ffb03d', thunderbird: '#a9a6ff', caladrius: '#fff2c0', unicorn: '#ffb3e0', kelpie: '#7fe0b0', pegasus: '#bfe0ff', qilin: '#8ff0c4' };
export const glow = k => SKIN[k]?.glow || GLOW[k] || '#cbb7ff';
export const AGE = [{ s: .52, head: 1.62, wing: .5, neck: .45 }, { s: .76, head: 1.24, wing: .82, neck: .8 }, { s: 1.12, head: 1, wing: 1.12, neck: 1 }];

export const shade = (g, y0, y1, a, b, c) => { const l = g.createLinearGradient(0, y0, 0, y1); l.addColorStop(0, a); l.addColorStop(.45, b); l.addColorStop(1, c); return l; };
// A tapering tube along a curve, for tails, necks and legs
export function tube(g, p, r0, r1, fill, line) {
  const L = [], R = [], N = 14; let tip;
  for (let i = 0; i <= N; i++) {
    const t = i / N, u = 1 - t, q = p.length === 4 ? [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t] : [u * u, 2 * u * t, t * t], d = p.length === 4 ? [-3 * u * u, 3 * u * u - 6 * u * t, 6 * u * t - 3 * t * t, 3 * t * t] : [-2 * u, 2 * u - 2 * t, 2 * t];
    let x = 0, y = 0, dx = 0, dy = 0; p.forEach((c, j) => { x += c[0] * q[j]; y += c[1] * q[j]; dx += c[0] * d[j]; dy += c[1] * d[j]; });
    const m = Math.hypot(dx, dy) || 1, r = r0 + (r1 - r0) * t; L.push([x - dy / m * r, y + dx / m * r]); R.unshift([x + dy / m * r, y - dx / m * r]); tip = [x, y, Math.atan2(dy, dx)];
  }
  g.beginPath(); [...L, ...R].forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); if (line) { g.strokeStyle = line; g.stroke(); } g.fillStyle = fill; g.fill(); return tip;
}
export const blob = (g, fill, line) => { g.strokeStyle = line; g.stroke(); g.fillStyle = fill; g.fill(); };

// A spread wing of rounded feathers, raised up and back from the shoulder at (0, 0)
export function feathers(g, main, alt, line, bone) {
  for (let i = 6; i >= 0; i--) { const n = i / 6, l = 20 + n * 17; g.save(); g.translate(-2 - n * 9, -2 - n * 19); g.rotate(-2.85 + n * .85); g.beginPath(); g.moveTo(0, -4.6); g.lineTo(l, -4.4); g.quadraticCurveTo(l + 7, 0, l, 4.4); g.lineTo(0, 5); g.closePath(); blob(g, i % 2 ? main : alt, line); g.restore(); }
  for (let i = 3; i >= 0; i--) { const n = i / 3; g.save(); g.translate(-1 - n * 9, -3 - n * 17); g.rotate(-2.8 + n * .8); g.beginPath(); g.ellipse(8, 0, 10, 5, 0, 0, TAU); blob(g, main, line); g.restore(); }
  g.strokeStyle = line; g.lineCap = 'round'; const w = g.lineWidth; g.lineWidth = 8.5; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-3, -13, -11, -23); g.stroke(); g.strokeStyle = bone; g.lineWidth = 8.5 - w * 1.7; g.stroke(); g.lineWidth = w;
}
function wing(g, kind, c, a, far) {
  g.save(); g.rotate(a); const main = far ? c.wing2 : c.wing, bone = far ? c.lo : c.mid;
  if (kind === 'griffin') feathers(g, main, far ? c.lo : '#e2c79c', c.line, bone);
  if (kind === 'fire') { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-6, -20, -14, -34); g.lineTo(-42, -40); g.quadraticCurveTo(-35, -30, -40, -20); g.quadraticCurveTo(-29, -19, -28, -8); g.quadraticCurveTo(-18, -9, -10, 3); g.closePath(); blob(g, main, c.line); g.strokeStyle = bone; g.lineWidth = 2; for (const [x, y] of [[-42, -40], [-40, -20], [-28, -8]]) { g.beginPath(); g.moveTo(-14, -34); g.quadraticCurveTo(-22, -30, x, y); g.stroke(); } g.lineWidth = 3.4; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-6, -20, -14, -34); g.stroke(); }
  if (kind === 'frost') { for (let i = 5; i >= 0; i--) { const n = i / 5; g.save(); g.translate(-3 - n * 9, -4 - n * 22); g.rotate(-2.75 + n * .75); g.beginPath(); g.moveTo(0, -4); g.lineTo(18 + n * 14, -4); g.lineTo(25 + n * 16, 0); g.lineTo(16 + n * 12, 5); g.lineTo(0, 5); g.closePath(); blob(g, i % 2 ? main : c.wing2, c.line); g.restore(); } g.strokeStyle = c.line; g.lineCap = 'round'; g.lineWidth = 6.5; g.beginPath(); g.moveTo(0, 0); g.lineTo(-12, -27); g.stroke(); g.strokeStyle = bone; g.lineWidth = 3.8; g.stroke(); }
  if (kind === 'water') { g.beginPath(); g.moveTo(0, 2); g.quadraticCurveTo(-6, -22, -20, -36); g.quadraticCurveTo(-23, -28, -30, -28); g.quadraticCurveTo(-29, -20, -36, -16); g.quadraticCurveTo(-30, -10, -33, -3); g.quadraticCurveTo(-18, -2, 0, 6); g.closePath(); blob(g, main, c.line); g.strokeStyle = far ? '#c94a70' : '#f0698a'; g.lineWidth = 1.8; for (const [x, y] of [[-19, -32], [-29, -25], [-33, -15], [-30, -4]]) { g.beginPath(); g.moveTo(-2, 0); g.lineTo(x, y); g.stroke(); } }
  if (kind === 'forest') { for (const [b, l, w] of [[-2.95, 28, 10], [-2.5, 36, 12], [-2.02, 36, 12]]) { g.save(); g.rotate(b); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * .2, -w, l * .7, -w, l + 5, 0); g.bezierCurveTo(l * .7, w, l * .2, w, 0, 0); blob(g, main, c.line); g.strokeStyle = far ? '#4c8a3b' : '#8fc04e'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(3, 0); g.lineTo(l, 0); for (const k of [.35, .58, .78]) { g.moveTo(l * k, 0); g.lineTo(l * k + 6, -5); g.moveTo(l * k, 0); g.lineTo(l * k + 6, 5); } g.stroke(); g.restore(); g.lineWidth = 2.4; } }
  g.restore();
}

// Where everything goes in each pose: tail curve, neck base, how far the head is from it, and where the wings join
const POSE = {
  sit: { tail: [[-9, -9], [-36, 4], [-38, -14], [-30, -21]], neck: [4, -31], bend: [1, -36], head: [9, -36], far: [4, -31], near: [-3, -29] },
  walk: { tail: [[-15, -18], [-32, -12], [-40, -19], [-39, -31]], neck: [12, -23], bend: [13, -30], head: [21, -27], far: [8, -27], near: [1, -26] },
  sleep: { tail: [[-14, -9], [-34, 2], [-14, 6], [9, 1]], neck: [9, -13], bend: [15, -19], head: [19, -10], far: [4, -17], near: [-1, -17] },
};
// Draws a creature with its feet at (0, 0), facing right.
// o: { t, seed, pose: sit walk swim fly sleep, step, sad, hop 0..1, mouth 0..1, shut, flap }
export function creature(g, kind, stage, o = {}) {
  if (isBeast(kind)) return beast(g, kind, stage, o);
  const c = SKIN[kind], A = AGE[stage], t = (o.t || 0) + (o.seed || 0) * 1.7, breath = Math.sin(t * 1.9), sad = o.sad ? 1 : 0, hop = o.hop || 0;
  g.save(); g.lineJoin = 'round'; g.scale(A.s, A.s); 
  g.translate(0, -Math.sin(hop * Math.PI) * 13); g.scale(1, 1 + breath * .012);
  const O = () => { g.lineWidth = 2.6 / Math.sqrt(A.s); };
  const fly = o.pose === 'fly', sleep = o.pose === 'sleep', walk = fly || o.pose === 'walk' || o.pose === 'swim', P = POSE[sleep ? 'sleep' : walk ? 'walk' : 'sit'];
  const flap = fly ? Math.sin(t * 13) * .75 - .1 : o.flap ? Math.sin(t * 12) * .5 : hop ? Math.sin(hop * TAU * 2) * .55 : Math.max(0, Math.sin(t * .55) - .86) * 5 * Math.sin(t * 11) * .5;
  const wa = sleep ? -.98 + breath * .03 : .12 + breath * .035 + flap - sad * .75 - (walk && !fly ? .32 : 0);
  const body = shade(g, sleep ? -22 : walk ? -32 : -40, 2, c.hi, c.mid, c.lo), leg = shade(g, -21, 0, c.hi, c.mid, c.mid);
  if (o.pose === 'swim') { g.beginPath(); g.rect(-90, -140, 180, 131 + Math.sin(t * 2.4) * 1.2); g.clip(); }
  // far wing
  g.save(); g.translate(...P.far); g.scale(A.wing * .92, A.wing * .92); O(); wing(g, kind, c, wa + (sleep ? .1 : .62), true); g.restore();
  // tail, with something different at the end for each kind
  const drawTail = () => {
    const sw = sleep ? 0 : Math.sin(t * (walk ? 5 : 1.3)) * 4 * (1 - sad * .7), T = P.tail.map((q, i) => i > 1 ? [q[0] + sw, q[1]] : q); O(); const tip = tube(g, T, kind === 'griffin' ? 4.6 : 7.5, kind === 'griffin' ? 2 : 1.6, shade(g, -22, 2, c.mid, c.mid, c.lo), c.line);
    g.save(); g.translate(tip[0], tip[1]); if (sleep) { g.rotate(1.2); g.scale(.7, .7); } O();
    if (kind === 'fire') { const f = 1 + Math.sin(t * 9) * .14; g.beginPath(); g.moveTo(-6, 0); g.quadraticCurveTo(-8, -9, 1, -19 * f); g.quadraticCurveTo(2, -11, 7, -9); g.quadraticCurveTo(8, 3, 0, 4); g.quadraticCurveTo(-5, 4, -6, 0); blob(g, '#ff7a1f', c.line); oval(g, 1, -2, 3.4, 5, '#ffe07a'); }
    if (kind === 'frost') { for (const a of [-2.2, -1.5, -.8]) { g.save(); g.rotate(a); g.beginPath(); g.moveTo(-2, -3); g.lineTo(15, 0); g.lineTo(-2, 3); g.closePath(); blob(g, '#8fe6f7', c.line); g.restore(); } }
    if (kind === 'water') { g.beginPath(); g.moveTo(0, 3); g.quadraticCurveTo(-13, -3, -13, -14); g.quadraticCurveTo(-5, -11, 1, -7); g.quadraticCurveTo(5, -13, 13, -13); g.quadraticCurveTo(12, -2, 0, 3); blob(g, c.wing, c.line); }
    if (kind === 'griffin') for (const [a, f] of [[-2.2, c.lo], [-.9, c.lo], [-1.55, '#6b3d1c']]) { g.save(); g.rotate(a); g.beginPath(); g.moveTo(-3, 0); g.quadraticCurveTo(5, -8, 14, 0); g.quadraticCurveTo(5, 7, -3, 0); blob(g, f, c.line); g.restore(); }
    if (kind === 'forest') for (const a of [-2.3, -.7, -1.5]) { g.save(); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(7, -6, 15, 0); g.quadraticCurveTo(7, 6, 0, 0); blob(g, c.wing, c.line); g.restore(); }
    g.restore();
  };
  if (!sleep) drawTail();
  if (sleep) {
    g.beginPath(); g.ellipse(-1, -10, 20, 10.6, .04, 0, TAU); O(); blob(g, body, c.line);
    g.beginPath(); g.ellipse(-9, -6.4, 9.6, 6.8, -.1, 0, TAU); blob(g, leg, c.line); drawTail();
  } else if (walk) {
    const ph = (o.step || 0) * Math.PI * 2, paw = (x, y, k, fill, near) => { // a leg swings from the hip; in the air they tuck back
      const fx = fly ? -8 : Math.sin(ph + k) * 7, fy = fly ? 5 : Math.min(0, -Math.cos(ph + k) * 4.5); O();
      tube(g, [[x, y], [x + (fx > 0 ? 3 : -1), y + 7], [x + fx, -2 + fy]], near ? 5.6 : 5, 3.6, fill, c.line); g.beginPath(); g.ellipse(x + fx + 1.6, -1.6 + fy, 4.8, 2.9, 0, 0, TAU); O(); blob(g, near ? c.mid : c.lo, c.line);
    };
    paw(12, -15, 2.6, c.lo); paw(-9, -15, .4, c.lo);
    g.beginPath(); g.moveTo(17, -27); g.bezierCurveTo(24, -19, 17, -9, 5, -8.5); g.bezierCurveTo(-8, -7, -22, -8, -20, -18); g.bezierCurveTo(-18, -29, 6, -33, 17, -27); O(); blob(g, body, c.line);
    g.save(); g.clip(); oval(g, 8, -9, 17, 6, c.belly, -.12); g.restore();
    paw(8, -14, 0, leg, true); paw(-13, -14, 3, leg, true); oval(g, 8, -15.5, 5.8, 4.4, c.mid); oval(g, -13, -15.5, 5.8, 4.4, c.mid);
  } else {
    // far front leg, body, hind leg, near front leg
    O(); tube(g, [[7, -20], [13, -10], [12, -1]], 5, 3.6, c.lo, c.line);
    g.beginPath(); g.moveTo(8, -36); g.bezierCurveTo(19, -26, 17, -6, 5, -1); g.bezierCurveTo(-6, 2, -20, 1, -18, -12); g.bezierCurveTo(-16, -26, -8, -40, 8, -36); O(); blob(g, body, c.line);
    g.save(); g.clip(); oval(g, 13, -17, 9.5, 17, c.belly, -.12); g.strokeStyle = c.line + '33'; g.lineWidth = 1.4; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(5, -27 + i * 7); g.quadraticCurveTo(12, -24 + i * 7, 20, -28 + i * 7); g.stroke(); } g.restore();
    g.beginPath(); g.ellipse(-7, -8.5, 9.5, 8.6, -.3, 0, TAU); O(); blob(g, shade(g, -17, 0, c.hi, c.mid, c.mid), c.line); g.beginPath(); g.ellipse(0, -1.6, 7, 3.2, 0, 0, TAU); blob(g, c.mid, c.line);
    tube(g, [[4, -21], [5, -10], [8, -1.5]], 5.4, 4, leg, c.line); g.beginPath(); g.ellipse(9.5, -1.2, 5.2, 3, 0, 0, TAU); O(); blob(g, c.mid, c.line);
    oval(g, 3.4, -20, 5.6, 3.6, c.mid);
  }
  // neck
  const nl = (sleep ? 0 : walk ? 13 : 17) * A.neck, nod = o.mouth && !sleep ? o.mouth * 3 : 0, look = sleep ? 0 : Math.sin(t * .7) * 1.6, hx = P.head[0] + look + sad * 5 + nod, hy = P.head[1] - nl + breath * .7 + sad * 9 + nod;
  O(); tube(g, [P.neck, [P.bend[0], P.bend[1] - nl * .6], [hx, hy]], 8.4, 6, kind === 'griffin' ? c.belly : shade(g, hy, P.neck[1] + 1, c.hi, c.hi, c.mid), c.line);
  if (walk) oval(g, 10.5, -21.5, 6.6, 4.6, shade(g, -32, 2, c.hi, c.mid, c.lo)); else if (!sleep) oval(g, 5, -30, 7.6, 4.6, body); // hide the join
  // spines down the neck and back
  if (kind === 'griffin') { // a ruff of feathers where the eagle meets the lion
    const q = sleep ? [10, -13] : walk ? [13, -23] : [5, -31]; O(); g.lineWidth *= .8; for (const [i, a] of [[0, 2.7], [1, 2.2], [2, 1.7], [3, 1.2], [4, .7]]) { g.save(); g.translate(q[0], q[1]); g.rotate(a); g.beginPath(); g.moveTo(-2, -5); g.quadraticCurveTo(9, -5, 13, 0); g.quadraticCurveTo(9, 5, -2, 5); g.closePath(); blob(g, i % 2 ? '#f3dfbd' : c.belly, c.line); g.restore(); } oval(g, q[0] + 1, q[1] - 3, 7.5, 6, c.belly);
  } else for (let i = 0; i < 5; i++) { const k = i / 4, x = sleep ? 8 - k * 24 : walk ? hx - 7 - k * (hx + 8) : -1.6 - k * 14.6 + (1 - k) * (hx - 9) * .4, y = sleep ? -20 + k * k * 8 : walk ? (k < .4 ? hy + 5 + k * 2.5 * (-29 - hy) : -26 + (k - .4) * 5) : hy + 5 + k * (-14 - hy), s = 5.6 - Math.abs(k - .4) * 3; g.save(); g.translate(x, y); g.rotate(sleep || walk && k > .3 ? -1.9 : -2.5 + k * -.25); g.beginPath(); if (kind === 'forest') { g.moveTo(0, -3); g.quadraticCurveTo(s, -4, s * 1.8, 0); g.quadraticCurveTo(s, 4, 0, 3); } else if (kind === 'water') { g.moveTo(0, -4); g.quadraticCurveTo(s * 1.5, -5, s * 1.4, 1); g.lineTo(0, 4); } else { g.moveTo(0, -3.4); g.lineTo(s * (kind === 'frost' ? 2 : 1.6), 0); g.lineTo(0, 3.4); } g.closePath(); g.lineWidth = 1.8; blob(g, kind === 'fire' ? c.wing : kind === 'frost' ? '#8fe6f7' : c.wing, c.line); g.restore(); }
  // head
  g.save(); g.translate(hx + 2, hy - 2); g.scale(A.head, A.head); g.rotate(sleep ? .12 : sad * .28 + Math.sin(t * .9) * .035 - (o.mouth || 0) * .12); g.lineWidth = 2.3 / Math.sqrt(A.s * A.head);
  const horn = far => {
    const f = far ? 3.5 : 0, col = far ? c.lo : c.horn; g.save(); g.translate(f, far ? -1 : 0);
    if (kind === 'fire') { g.beginPath(); g.moveTo(-5, -5); g.quadraticCurveTo(-14, -9, -16, -20); g.quadraticCurveTo(-7, -17, 0, -8); g.closePath(); blob(g, far ? '#d9bb8e' : col, c.line); }
    if (kind === 'frost') for (const [a, l] of [[-2.65, 17], [-2.1, 13]]) { g.save(); g.translate(-3, -6); g.rotate(a); g.beginPath(); g.moveTo(0, -3); g.lineTo(l, -1); g.lineTo(0, 3); g.closePath(); blob(g, far ? '#5cb9d8' : col, c.line); g.restore(); }
    if (kind === 'water') { g.beginPath(); g.moveTo(-6, -4); g.quadraticCurveTo(-11, -15, -20, -15); g.quadraticCurveTo(-17, -9, -20, -5); g.quadraticCurveTo(-16, -2, -17, 4); g.quadraticCurveTo(-11, 4, -6, 2); g.closePath(); blob(g, far ? c.wing2 : c.wing, c.line); }
    if (kind === 'griffin') { g.beginPath(); g.moveTo(-6, -5); g.quadraticCurveTo(-13, -11, -12, -19); g.quadraticCurveTo(-4, -16, 0, -8); g.closePath(); blob(g, far ? '#d9c39b' : '#f3dfbd', c.line); }
    if (kind === 'forest') { const p = () => { g.beginPath(); g.moveTo(-3, -7); g.quadraticCurveTo(-8, -13, -7, -21); g.moveTo(-6.4, -13); g.lineTo(-14, -17); g.moveTo(-7.4, -16.5); g.lineTo(-1.5, -20); g.lineCap = 'round'; g.stroke(); }; const w = g.lineWidth; g.lineWidth = 5; g.strokeStyle = c.line; p(); g.lineWidth = 2.5; g.strokeStyle = far ? '#6c4530' : c.horn; p(); g.lineWidth = w; if (!far) leaf(g, -13, -17, 6, 2.6, -2.2, c.wing); }
    g.restore();
  };
  horn(true);
  if (kind === 'griffin') {
    const m = o.mouth || 0; if (m > .15) { g.beginPath(); g.moveTo(8, 3); g.lineTo(17, 6 + m * 5); g.lineTo(6, 8); g.closePath(); blob(g, '#d98a1f', c.line); }
    g.beginPath(); g.ellipse(0, -1, 10, 9.4, 0, 0, TAU); blob(g, shade(g, -11, 9, '#fff', c.belly, '#e6cda2'), c.line); g.beginPath(); g.moveTo(7, -5); g.quadraticCurveTo(17, -6, 20, 4 - m * 2); g.quadraticCurveTo(15, 3.6, 12, 5.6 - m * 3); g.quadraticCurveTo(8, 7, 6, 5.6); g.quadraticCurveTo(8, 1, 7, -5); blob(g, '#ffb52e', c.line);
  } else {
  g.beginPath(); g.moveTo(-8, 0); g.bezierCurveTo(-9, -11, 5, -13, 9, -6); g.bezierCurveTo(12, -4, 19, -4, 19, 1); g.bezierCurveTo(19, 6, 11, 7, 6, 7); g.bezierCurveTo(0, 9, -8, 8, -8, 0); blob(g, shade(g, -11, 8, c.hi, c.hi, c.mid), c.line);
  g.save(); g.clip(); oval(g, 13, 7, 10, 4.6, c.belly); g.restore();
  }
  horn(false);
  if (kind !== 'griffin') {
  if (o.mouth > .15) { g.beginPath(); g.moveTo(7, 2.4); g.quadraticCurveTo(13, 4, 18.6, 1.8); g.quadraticCurveTo(17, 5 + 6 * o.mouth, 11, 5.4 + 5 * o.mouth); g.quadraticCurveTo(8, 5, 7, 2.4); blob(g, '#7a1f3a', c.line); oval(g, 12, 5 + 3 * o.mouth, 3, 1.5, '#ff8fa0'); }
  g.strokeStyle = c.line; g.lineCap = 'round'; g.lineWidth = 1.3; g.beginPath(); if (sad) { g.moveTo(9, 4.6); g.quadraticCurveTo(13, 2.2, 17, 4.4); } else { g.moveTo(8, 2.6); g.quadraticCurveTo(12, 5.4, 17.4, 2.6); } g.stroke(); oval(g, 16.4, -1.2, 1, .8, c.line); }
  // eye
  const blink = sleep || o.shut || (t * .31 % 1) < .035 || (o.hop > .15 && o.hop < .85);
  if (blink) { const up = o.shut || hop ? -5.8 : .8; g.lineWidth = 1.7; g.beginPath(); g.moveTo(.6, -2.4); g.quadraticCurveTo(4, up, 7.4, -2.4); g.stroke(); }
  else { oval(g, 4, -2.6, 4, 4.6, c.line); oval(g, 4.3, -2.4, 3.2, 3.8, c.eye); oval(g, 4.9, -2.2, 1.9, 2.9, '#1a1024'); oval(g, 3.9, -4, 1.2, 1.4, '#fff'); if (sad) { g.beginPath(); g.moveTo(-1, -4.4); g.lineTo(8.6, -7.2); g.lineTo(8.6, -10); g.lineTo(-1, -9); g.closePath(); g.fillStyle = c.hi; g.fill(); g.lineWidth = 1.6; g.beginPath(); g.moveTo(-.4, -4.2); g.lineTo(8, -6.4); g.stroke(); } }
  if (!sad) { g.globalAlpha = .45; oval(g, 5.6, 3.4, 2.6, 1.3, '#ff7f8f'); g.globalAlpha = 1; }
  g.restore();
  // near wing last, in front of the back
  g.save(); g.translate(...P.near); g.scale(A.wing * (sleep ? .86 : 1), A.wing * (sleep ? .86 : 1)); O(); wing(g, kind, c, wa, false); g.restore();
  g.restore();
}

// Where the mouth is, for breath and crumbs. Matches the head in creature().
export function mouth(kind, stage, pose) { if (isBeast(kind)) return beastMouth(kind, stage); const A = AGE[stage], w = pose === 'walk' || pose === 'fly', nl = (w ? 13 : 17) * A.neck; return [((w ? 21 : 9) + 2 + 19 * A.head) * A.s, ((w ? -27 : -36) - nl + 1 * A.head) * A.s]; }

export function snack(g, kind, t = 0) {
  const y = Math.sin(t * 2.6) * 1.6 - 3; oval(g, 0, 1, 8 + y * .3, 3, '#00000038'); g.save(); g.translate(0, y - 7); g.lineJoin = 'round'; g.lineWidth = 2;
  const l = g.createRadialGradient(0, 0, 2, 0, 0, 19); l.addColorStop(0, '#fff6c4cc'); l.addColorStop(1, '#fff6c400'); g.fillStyle = l; g.fillRect(-20, -20, 40, 40);
  if (kind === 'fire') { g.beginPath(); g.moveTo(-5, -6); g.bezierCurveTo(7, -9, 9, 4, -4, 10); g.bezierCurveTo(1, 3, -9, 3, -5, -6); blob(g, '#ff4a2b', '#6d1420'); oval(g, 0, -2, 1.4, 3, '#ffb08a', -.4); g.strokeStyle = '#2f7a3d'; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-2, -7); g.quadraticCurveTo(-1, -11, 3, -12); g.stroke(); }
  if (kind === 'frost') { for (const [x, z] of [[-4, 1], [4, 1], [0, -4], [0, 5]]) { g.beginPath(); g.arc(x, z, 4.6, 0, TAU); blob(g, '#8fb4ff', '#26346f'); oval(g, x - 1.4, z - 1.6, 1.3, 1.1, '#fff'); } leaf(g, 0, -7, 9, 3, -.6, '#dff1ff'); leaf(g, 0, -7, 9, 3, -2.5, '#dff1ff'); }
  if (kind === 'water') { g.rotate(-.25); g.beginPath(); g.moveTo(10, 0); g.quadraticCurveTo(2, -9, -6, -1); g.lineTo(-12, -6); g.lineTo(-11, 6); g.lineTo(-6, 1); g.quadraticCurveTo(2, 9, 10, 0); blob(g, '#cfe6f2', '#0b3557'); oval(g, 5.4, -1.4, 1.3, 1.4, '#0b3557'); g.strokeStyle = '#7fb0cc'; g.lineWidth = 1.4; g.beginPath(); g.arc(0, 0, 3.4, -1, 1); g.stroke(); }
  if (kind === 'dune') { g.beginPath(); g.moveTo(0, -9); g.bezierCurveTo(4, -5, 10, 0, 7, 6); g.bezierCurveTo(4, 11, -4, 11, -7, 6); g.bezierCurveTo(-10, 0, -4, -5, 0, -9); blob(g, '#ff9d3c', '#7a3413'); g.strokeStyle = '#ffd28a'; g.lineWidth = 1.5; for (const q of [-3.5, 0, 3.5]) { g.beginPath(); g.moveTo(q * .3, -4); g.quadraticCurveTo(q * 1.3, 2, q, 7); g.stroke(); } leaf(g, 0, -8, 8, 2.6, -.5, '#7fae4a'); }
  if (kind === 'crag') { g.beginPath(); g.ellipse(0, 2, 7.4, 8, 0, 0, TAU); blob(g, '#f2c14a', '#5e3a10'); g.beginPath(); g.moveTo(-8.6, -1); g.quadraticCurveTo(-7, -9, 0, -9); g.quadraticCurveTo(7, -9, 8.6, -1); g.quadraticCurveTo(0, 2.4, -8.6, -1); blob(g, '#a8703a', '#5e3a10'); g.beginPath(); g.moveTo(0, -9); g.lineTo(1, -12.500); g.stroke(); oval(g, -2.600, 4, 1.500, 2.800, '#fff0b5'); }
  if (kind === 'meadow') { g.strokeStyle = '#3f8a3a'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(1, 6, -2, 10); g.stroke(); g.lineWidth = 1.800; for (const a of [-1.57, .15, 2.99]) { const x = Math.cos(a) * 5.200, z = Math.sin(a) * 5.200 - 1; g.beginPath(); g.ellipse(x, z, 4.900, 4.600, a, 0, TAU); blob(g, '#8fdc62', '#2c6330'); } oval(g, 0, -1, 2.800, 2.600, '#ffcf45'); }
  if (kind === 'forest') { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * TAU / 10 - Math.PI / 2, q = i % 2 ? 5.4 : 10; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.lineWidth = 3; blob(g, '#ffd23f', '#7a4a12'); oval(g, -1.6, -2, 2, 1.7, '#fff3b8'); }
  g.restore();
}
export function shadow(g, stage, high) { const k = Math.max(.35, 1 - high / 110); oval(g, 0, 0, 21 * AGE[stage].s * k, 8 * AGE[stage].s * k, `rgba(20,10,40,${.26 * k})`); }

export function nest(g) {
  oval(g, 0, 1, 19, 8.5, '#00000030'); const r = rng(5); g.lineCap = 'round';
  oval(g, 0, -1, 15, 6.5, '#5d3b2a');
  for (let i = 0; i < 34; i++) { const a = i / 34 * TAU + r() * .2, x = Math.cos(a) * 15, y = Math.sin(a) * 6.6 - 2; if (y > -2.4) continue; twig(g, r, a, x, y); }
}
export function nestFront(g) { const r = rng(9); g.lineCap = 'round'; for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI + (r() - .5) * .2; twig(g, r, a, Math.cos(a) * 15.5, Math.sin(a) * 7 - 2); } }
function twig(g, r, a, x, y) { const d = a + Math.PI / 2 + (r() - .5) * .9, l = 4 + r() * 3; g.strokeStyle = ['#a9764a', '#8a5a37', '#c99a62', '#6f4630'][Math.floor(r() * 4)]; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x - Math.cos(d) * l, y - Math.sin(d) * l * .5 - r() * 3); g.lineTo(x + Math.cos(d) * l, y + Math.sin(d) * l * .5 - r() * 3); g.stroke(); }

const SHELL = { dragon: ['#fff4dc', '#f0c6a8', '#b9789a', '#b06a86'], feather: ['#ffffff', '#cfe6fb', '#86a9dc', '#6f8fc9'], hoof: ['#f4ffe6', '#bfe3b0', '#6aa88a', '#5b9478'] };
export function egg(g, o = {}) {
  const S = SHELL[o.type || 'dragon'];
  const t = o.t || 0, p = o.p || 0, near = Math.max(0, p - .55) / .45, w = o.asleep ? 0 : Math.sin(t * (3 + near * 9)) * (.02 + near * .1) * (Math.sin(t * 1.1) > .1 - near ? 1 : .15);
  g.save(); g.rotate(w);
  if (!o.asleep && o.glow) { const l = g.createRadialGradient(0, -14, 3, 0, -14, 30); l.addColorStop(0, o.glow + 'bb'); l.addColorStop(1, o.glow + '00'); g.globalAlpha = .45 + .3 * Math.sin(t * 2.2); g.fillStyle = l; g.fillRect(-32, -46, 64, 64); g.globalAlpha = 1; }
  const path = () => { g.beginPath(); g.moveTo(0, -31); g.bezierCurveTo(9, -31, 13.5, -17, 12.5, -10); g.bezierCurveTo(11, 1, -11, 1, -12.5, -10); g.bezierCurveTo(-13.5, -17, -9, -31, 0, -31); };
  path(); g.strokeStyle = '#4a2c5e'; g.lineWidth = 2.4; g.stroke(); const s = g.createLinearGradient(-10, -30, 10, 0); s.addColorStop(0, o.asleep ? '#d9d3e4' : S[0]); s.addColorStop(.6, o.asleep ? '#b3aac6' : S[1]); s.addColorStop(1, o.asleep ? '#857b9d' : S[2]); g.fillStyle = s; g.fill();
  g.save(); g.clip(); g.globalAlpha = .55; const r = rng(o.seed || 3); const mark = () => o.asleep ? '#7b7193' : r() < .3 && o.glow ? o.glow : S[3];
  if (o.type === 'feather') for (let i = 0; i < 9; i++) leaf(g, -9 + (i % 3) * 8 + (i > 2 && i < 6 ? 3 : 0), -6 - Math.floor(i / 3) * 8, 8, 2.400, -.9, mark());
  else if (o.type === 'hoof') { g.lineWidth = 2; for (const [x, y, q] of [[-5, -8, 4], [5, -14, 4.500], [-4, -20, 3.500], [6, -4, 2.500], [2, -26, 2.500]]) { g.strokeStyle = mark(); g.beginPath(); for (let a = 0; a < 9; a += .4) { const d = q * (1 - a / 10); g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.stroke(); } }
  else for (let row = 0; row < 5; row++) for (let i = -2; i < 3; i++) { const x = i * 7 + (row % 2) * 3.5, y = -5 - row * 5.6; g.beginPath(); g.arc(x, y, 3.8, Math.PI * .1, Math.PI * .9); g.strokeStyle = o.asleep ? '#7b7193' : r() < .3 && o.glow ? o.glow : S[3]; g.lineWidth = 1.5; g.stroke(); } g.globalAlpha = .7; oval(g, -5, -22, 2.4, 4.6, '#fff', .3); g.restore();
  if (p > .6) { g.strokeStyle = '#4a2c5e'; g.lineWidth = 1.5; g.lineJoin = 'miter'; g.beginPath(); const n = Math.ceil((p - .6) / .4 * 6); g.moveTo(-11, -15); for (let i = 1; i <= n; i++) g.lineTo(-11 + i * 3.7, -15 + (i % 2 ? -4 : 2)); g.stroke(); }
  g.restore();
}
