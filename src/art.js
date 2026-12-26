// Draws land, eggs and nests from the sheets that tools/bake.py renders, and creatures live, so they can move.
import { amulet } from './gems.js';
import { rng } from './sim.js';
import { LAND } from './creatures.js';
import { beast, isBeast, beastMouth, colours } from './beasts.js';
const TAU = Math.PI * 2;
export const HW = 32, HH = 16;               // half a tile, wide and tall
export const RISE = 15;                      // how far high ground stands up
const FLAT = LAND.flat(), pics = {};
const fetchPic = name => new Promise(ok => { const i = new Image(); i.onload = () => { pics[name] = i; ok(); }; i.onerror = () => ok(); i.src = `art/${name}.webp`; });
export const ready = Promise.all(['land', 'eggs', 'rock', 'clouds'].map(fetchPic));
export const pic = name => pics[name];
export const HIGH = new Set(['snowpeak', 'crag', 'volcano']), WET = new Set(['ice', 'lake', 'hotspring']);
export const lift = land => HIGH.has(land) ? RISE : WET.has(land) ? -4 : 0;

const poly = (g, pts, fill) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } };
export const oval = (g, x, y, rx, ry, fill, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); if (fill) { g.fillStyle = fill; g.fill(); } };
export function leaf(g, x, y, len, w, a, fill) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * .45, -w, len, 0); g.quadraticCurveTo(len * .45, w, 0, 0); g.fillStyle = fill; g.fill(); g.restore(); }
// One tile, whose middle at ground level is at (OX, OY) of a TW by TH picture. flat is the cleared kind, for nests.
export const TW = 72, TH = 104, OX = 36, OY = 70;
export function tile(g, land, v, flat, x, y, w = TW, h = TH) {
  const i = FLAT.indexOf(land) * 5 + (flat ? 4 : v % 4); if (pics.land) return g.drawImage(pics.land, i % 10 * 216, Math.floor(i / 10) * 312, 216, 312, x, y, w, h);
  const k = w / TW, cy = y + (OY - lift(land)) * k; g.fillStyle = '#8a7fb0'; g.beginPath(); g.moveTo(x + 4 * k, cy); g.lineTo(x + 36 * k, cy - 16 * k); g.lineTo(x + 68 * k, cy); g.lineTo(x + 36 * k, cy + 16 * k); g.fill();
}
const sheetsOf = {}; const made = (key, w, h, draw) => { if (sheetsOf[key]) return sheetsOf[key]; const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return sheetsOf[key] = c; };
// Soft round light and shadow, made once
export const halo = color => made('halo' + color, 64, 64, g => { const l = g.createRadialGradient(32, 32, 0, 32, 32, 32); l.addColorStop(0, color); l.addColorStop(.35, color + '88'); l.addColorStop(1, color + '00'); g.fillStyle = l; g.fillRect(0, 0, 64, 64); });
// A plump, glossy heart: lit from the upper left, with a soft shade below, a pale rim and two highlights
export const heart = color => made('heart' + color, 96, 96, g => {
  const p = new Path2D('M48 85C15 61 8 46 11 31C15 14 38 10 48 28C58 10 81 14 85 31C88 46 81 61 48 85Z'), hot = g.createRadialGradient(33, 30, 3, 48, 48, 50);
  g.fillStyle = color; g.fill(p); hot.addColorStop(0, 'rgba(255,255,255,.75)'); hot.addColorStop(.35, 'rgba(255,255,255,.14)'); hot.addColorStop(.6, 'rgba(150,0,70,0)'); hot.addColorStop(1, 'rgba(140,0,84,.62)'); g.fillStyle = hot; g.fill(p);
  g.save(); g.clip(p); const up = g.createLinearGradient(0, 60, 0, 86); up.addColorStop(0, 'rgba(255,190,150,0)'); up.addColorStop(1, 'rgba(255,190,150,.5)'); g.fillStyle = up; g.fillRect(0, 0, 96, 96); g.restore();
  g.strokeStyle = 'rgba(255,240,246,.92)'; g.lineWidth = 3.5; g.lineJoin = 'round'; g.stroke(p);
  g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.ellipse(28, 32, 9, 5.5, -.75, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(20, 45, 2.8, 0, Math.PI * 2); g.fill();
});
// Light from the upper left, shade at the lower right, over whatever is already painted on a canvas
export function light(g, x, y, w, h) {
  g.save(); g.globalCompositeOperation = 'source-atop'; const l = g.createLinearGradient(x + w * .22, y + h * .08, x + w * .74, y + h * .98); l.addColorStop(0, 'rgba(255,244,205,.42)'); l.addColorStop(.38, 'rgba(255,236,200,.06)'); l.addColorStop(.6, 'rgba(70,30,110,.05)'); l.addColorStop(1, 'rgba(52,22,104,.46)'); g.fillStyle = l; g.fillRect(x, y, w, h); g.restore();
}

// ---- creatures ----
const SKIN = {
  fire: { hi: '#ff8a4c', mid: '#e8452f', lo: '#a3222c', belly: '#ffd48a', line: '#571322', wing: '#ffab3d', wing2: '#c92f2b', horn: '#fff0cf', eye: '#ffd23f', glow: '#ff8a2a' },
  frost: { hi: '#eaf6ff', mid: '#9cc4f4', lo: '#5f7fcb', belly: '#ffffff', line: '#26346f', wing: '#dff1ff', wing2: '#86a9ee', horn: '#7fe3f5', eye: '#5b6bff', glow: '#a6d8ff' },
  water: { hi: '#6fe6dc', mid: '#1fa6b8', lo: '#146a94', belly: '#e9fbe2', line: '#0b3557', wing: '#ffb199', wing2: '#f0698a', horn: '#ffd9c2', eye: '#ffe27a', glow: '#5fe0e6' },
  forest: { hi: '#a6da5b', mid: '#4f9f45', lo: '#2c6a41', belly: '#f1ecb0', line: '#173a2c', wing: '#d7e86a', wing2: '#6fb046', horn: '#8a5a3a', eye: '#ffb03a', glow: '#b6ec6a' },
  griffin: { hi: '#e9b765', mid: '#c98a3c', lo: '#8f5527', belly: '#fff3dc', line: '#43230f', wing: '#f7ead2', wing2: '#a8703a', horn: '#fff', eye: '#ffcf3a', glow: '#ffd98a' },
};
const GLOW = { phoenix: '#ffb03d', thunderbird: '#a9a6ff', caladrius: '#fff2c0', unicorn: '#ffb3e0', kelpie: '#7fe0b0', pegasus: '#bfe0ff', qilin: '#8ff0c4', kitsune: '#9fe0ff', fenrir: '#cfe0ff', jackalope: '#ffe0a0', baku: '#e0b8ff' };
export const glow = k => SKIN[k]?.glow || GLOW[k] || '#cbb7ff';
// Little ones can take their body colours from one parent and their wings or mane from the other. A few are born in rare colours.
const RARE = {
  gold: { hi: '#fff6bd', mid: '#f4c842', lo: '#b9801f', line: '#5a3510', belly: '#fffbe2', wing: '#ffe681', wing2: '#dd9f2c' },
  moon: { hi: '#ffffff', mid: '#cfd6ec', lo: '#8b91bd', line: '#363a63', belly: '#ffffff', wing: '#e9ecff', wing2: '#a9afe2' },
  night: { hi: '#7468b8', mid: '#3a3175', lo: '#1f1949', line: '#0c0926', belly: '#9a90e0', wing: '#8a7bea', wing2: '#433998' },
};
const own = k => RARE[k] || SKIN[k] || colours(k), mixes = {};
export function paint(kind, genes) {
  const c = own(kind); if (!genes || genes.coat === kind && genes.wing === kind) return c; const key = kind + genes.coat + genes.wing; if (mixes[key]) return mixes[key];
  const b = own(genes.coat), w = own(genes.wing), p = { ...c }; if (genes.coat !== kind) { for (const k of ['hi', 'mid', 'lo', 'line']) p[k] = b[k]; if (p.belly) p.belly = b.belly || b.nose; if (p.nose) p.nose = b.nose || b.belly; }
  if (genes.wing !== kind) { const one = w.wing || w.mane, two = w.wing2 || w.mane2; if (w.mane && !w.wing || p.mane) { p.mane &&= w.mane || one; p.mane2 &&= w.mane2 || two; } if (p.wing) { p.wing = one; p.wing2 = two; } if (p.trim && !w.trim) p.trim = one; else if (p.trim) p.trim = w.trim; }
  return mixes[key] = p;
}
// Markings across the body, drawn inside its outline
export function marks(g, c, genes, x, y, w, h) {
  const m = genes?.mark; if (!m || m === 'plain') return; const r = rng(11); g.save(); g.globalAlpha = m === 'stars' ? 1 : .8; g.fillStyle = m === 'stars' ? '#fff0a0' : c.lo; if (m === 'stars') { g.strokeStyle = c.line; g.lineWidth = .7; }
  if (m === 'spots') for (let i = 0; i < 13; i++) oval(g, x + r() * w, y + r() * h * .8, 1.6 + r() * 2.2, 1.4 + r() * 1.8, c.lo);
  if (m === 'patches') for (let i = 0; i < 4; i++) { const a = x + w * (.12 + i * .26), b = y + h * (.15 + r() * .45); oval(g, a, b, 6.5, 5, c.lo, r() * 3); oval(g, a + 4, b + 3, 4.500, 4, c.lo); }
  if (m === 'stripes') for (let i = 0; i < 6; i++) { const a = x + w * (.06 + i * .17); g.beginPath(); g.moveTo(a, y - 1); g.quadraticCurveTo(a + 5, y + h * .3, a + 1, y + h * .62); g.quadraticCurveTo(a - 1, y + h * .3, a - 3.500, y - 1); g.fill(); }
  if (m === 'stars') for (let i = 0; i < 9; i++) { const a = x + w * (.08 + r() * .84), b = y + h * (.08 + r() * .7), q = 2 + r() * 1.800; g.beginPath(); for (let j = 0; j < 8; j++) { const z = j % 2 ? q * .38 : q * 1.500, k = j * Math.PI / 4; g.lineTo(a + Math.cos(k) * z, b + Math.sin(k) * z); } g.closePath(); g.stroke(); g.fill(); }
  g.restore();
}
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
  g.beginPath(); [...L, ...R].forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); if (line) blob(g, fill, line); else { g.fillStyle = fill; g.fill(); } return tip;
}
export const fine = { on: true, body: false }; // on: turned off on slow phones. body: true while a creature is being painted
// Every part of a creature goes through here. It drops a soft shade on the parts behind it, gets a thin outline in its own
// dark colour, and darkens gently towards its edge, so it looks round instead of cut from paper.
export function blob(g, fill, line) {
  const w = g.lineWidth, a = g.globalAlpha, op = g.globalCompositeOperation; g.strokeStyle = line; g.lineJoin = 'round';
  if (fine.body) { g.globalCompositeOperation = 'source-atop'; for (const k of fine.on ? [3.4, 2.1] : [2.6]) { g.globalAlpha = a * .13; g.lineWidth = w * k; g.stroke(); } g.globalCompositeOperation = op; }
  g.globalAlpha = a * .86; g.lineWidth = w * .74; g.stroke(); g.globalAlpha = a; g.fillStyle = fill; g.fill();
  g.save(); g.clip(); for (const [k, q] of fine.on ? [[1.6, .085], [3.2, .05], [5.2, .04], [7.6, .028]] : [[2, .1], [5, .07]]) { g.globalAlpha = a * q; g.lineWidth = w * k; g.stroke(); } g.restore(); g.lineWidth = w; g.globalAlpha = a;
}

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
  const c = paint(kind, o.genes), A = AGE[stage], t = (o.t || 0) + (o.seed || 0) * 1.7, breath = Math.sin(t * 1.9), sad = o.sad ? 1 : 0, hop = o.hop || 0;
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
    g.beginPath(); g.ellipse(-1, -10, 20, 10.6, .04, 0, TAU); O(); blob(g, body, c.line); g.save(); g.clip(); marks(g, c, o.genes, -20, -20, 40, 18); g.restore();
    g.beginPath(); g.ellipse(-9, -6.4, 9.6, 6.8, -.1, 0, TAU); blob(g, leg, c.line); drawTail();
  } else if (walk) {
    const ph = (o.step || 0) * Math.PI * 2, paw = (x, y, k, fill, near) => { // a leg swings from the hip; in the air they tuck back
      const fx = fly ? -8 : Math.sin(ph + k) * 7, fy = fly ? 5 : Math.min(0, -Math.cos(ph + k) * 4.5); O();
      tube(g, [[x, y], [x + (fx > 0 ? 3 : -1), y + 7], [x + fx, -2 + fy]], near ? 5.6 : 5, 3.6, fill, c.line); g.beginPath(); g.ellipse(x + fx + 1.6, -1.6 + fy, 4.8, 2.9, 0, 0, TAU); O(); blob(g, near ? c.mid : c.lo, c.line);
    };
    paw(12, -15, 2.6, c.lo); paw(-9, -15, .4, c.lo);
    g.beginPath(); g.moveTo(17, -27); g.bezierCurveTo(24, -19, 17, -9, 5, -8.5); g.bezierCurveTo(-8, -7, -22, -8, -20, -18); g.bezierCurveTo(-18, -29, 6, -33, 17, -27); O(); blob(g, body, c.line);
    g.save(); g.clip(); marks(g, c, o.genes, -20, -31, 40, 25); oval(g, 8, -9, 17, 6, c.belly, -.12); g.restore();
    paw(8, -14, 0, leg, true); paw(-13, -14, 3, leg, true); oval(g, 8, -15.5, 5.8, 4.4, c.mid); oval(g, -13, -15.5, 5.8, 4.4, c.mid);
  } else {
    // far front leg, body, hind leg, near front leg
    O(); tube(g, [[7, -20], [13, -10], [12, -1]], 5, 3.6, c.lo, c.line);
    g.beginPath(); g.moveTo(8, -36); g.bezierCurveTo(19, -26, 17, -6, 5, -1); g.bezierCurveTo(-6, 2, -20, 1, -18, -12); g.bezierCurveTo(-16, -26, -8, -40, 8, -36); O(); blob(g, body, c.line);
    g.save(); g.clip(); marks(g, c, o.genes, -18, -37, 34, 38); oval(g, 13, -17, 9.5, 17, c.belly, -.12); g.strokeStyle = c.line + '33'; g.lineWidth = 1.4; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(5, -27 + i * 7); g.quadraticCurveTo(12, -24 + i * 7, 20, -28 + i * 7); g.stroke(); } g.restore();
    g.beginPath(); g.ellipse(-7, -8.5, 9.5, 8.6, -.3, 0, TAU); O(); blob(g, shade(g, -17, 0, c.hi, c.mid, c.mid), c.line); g.save(); g.clip(); marks(g, c, o.genes, -16, -18, 19, 24); g.restore(); O(); g.beginPath(); g.ellipse(0, -1.6, 7, 3.2, 0, 0, TAU); blob(g, c.mid, c.line);
    tube(g, [[4, -21], [5, -10], [8, -1.5]], 5.4, 4, leg, c.line); g.beginPath(); g.ellipse(9.5, -1.2, 5.2, 3, 0, 0, TAU); O(); blob(g, c.mid, c.line);
    oval(g, 3.4, -20, 5.6, 3.6, c.mid);
  }
  // neck
  const nl = (sleep ? 0 : walk ? 13 : 17) * A.neck, nod = o.mouth && !sleep ? o.mouth * 3 : 0, look = sleep ? 0 : Math.sin(t * .7) * 1.6, hx = P.head[0] + look + sad * 5 + nod, hy = P.head[1] - nl + breath * .7 + sad * 9 + nod;
  O(); tube(g, [P.neck, [P.bend[0], P.bend[1] - nl * .6], [hx, hy]], 8.4, 6, kind === 'griffin' ? c.belly : shade(g, hy, P.neck[1] + 1, c.hi, c.hi, c.mid), c.line); g.save(); g.clip(); marks(g, c, o.genes, Math.min(hx, P.neck[0]) - 9, hy + 2, 24, Math.max(14, P.neck[1] - hy) * 1.2); g.restore();
  if (walk) oval(g, 10.5, -21.5, 6.6, 4.6, shade(g, -32, 2, c.hi, c.mid, c.lo)); else if (!sleep) oval(g, 5, -30, 7.6, 4.6, body); // hide the join
  // spines down the neck and back
  if (kind === 'griffin') { // a ruff of feathers where the eagle meets the lion
    const q = sleep ? [10, -13] : walk ? [13, -23] : [5, -31]; O(); g.lineWidth *= .8; for (const [i, a] of [[0, 2.7], [1, 2.2], [2, 1.7], [3, 1.2], [4, .7]]) { g.save(); g.translate(q[0], q[1]); g.rotate(a); g.beginPath(); g.moveTo(-2, -5); g.quadraticCurveTo(9, -5, 13, 0); g.quadraticCurveTo(9, 5, -2, 5); g.closePath(); blob(g, i % 2 ? '#f3dfbd' : c.belly, c.line); g.restore(); } oval(g, q[0] + 1, q[1] - 3, 7.5, 6, c.belly);
  } else for (let i = 0; i < 5; i++) { const k = i / 4, x = sleep ? 8 - k * 24 : walk ? hx - 7 - k * (hx + 8) : -1.6 - k * 14.6 + (1 - k) * (hx - 9) * .4, y = sleep ? -20 + k * k * 8 : walk ? (k < .4 ? hy + 5 + k * 2.5 * (-29 - hy) : -26 + (k - .4) * 5) : hy + 5 + k * (-14 - hy), s = 5.6 - Math.abs(k - .4) * 3; g.save(); g.translate(x, y); g.rotate(sleep || walk && k > .3 ? -1.9 : -2.5 + k * -.25); g.beginPath(); if (kind === 'forest') { g.moveTo(0, -3); g.quadraticCurveTo(s, -4, s * 1.8, 0); g.quadraticCurveTo(s, 4, 0, 3); } else if (kind === 'water') { g.moveTo(0, -4); g.quadraticCurveTo(s * 1.5, -5, s * 1.4, 1); g.lineTo(0, 4); } else { g.moveTo(0, -3.4); g.lineTo(s * (kind === 'frost' ? 2 : 1.6), 0); g.lineTo(0, 3.4); } g.closePath(); g.lineWidth = 1.8; blob(g, kind === 'fire' ? c.wing : kind === 'frost' ? '#8fe6f7' : c.wing, c.line); g.restore(); }
  // head
  if (!sleep) amulet(g, o.gem, ...(walk ? [[7, -34], [20, -21], [24, -34]] : [[-4, -37], [10, -26], [13, -39]]), t);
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
  if (kind === 'truffle') { g.beginPath(); g.moveTo(-3, 2); g.quadraticCurveTo(-3.6, 9, -4.4, 10); g.lineTo(4.4, 10); g.quadraticCurveTo(3.4, 8, 3, 2); blob(g, '#fff4e2', '#4a2f5c'); g.beginPath(); g.moveTo(-9.5, 2); g.quadraticCurveTo(-9, -9, 0, -9.5); g.quadraticCurveTo(9, -9, 9.5, 2); g.quadraticCurveTo(0, 5.4, -9.5, 2); blob(g, '#a98bd0', '#4a2f5c'); for (const [x, z, q] of [[-4, -3, 1.9], [3, -5, 1.6], [4.6, 0, 1.3]]) oval(g, x, z, q, q, '#f4ecff'); }
  if (kind === 'bone') { g.rotate(-.6); g.beginPath(); g.moveTo(-6, -2.4); g.arc(-8, -4, 3.4, .6, 4.2, true); g.arc(-8, 4, 3.4, 2, 5.7, true); g.lineTo(6, 2.4); g.arc(8, 4, 3.4, 3.7, 1, true); g.arc(8, -4, 3.4, 5.3, 2.5, true); g.closePath(); blob(g, '#fff6e2', '#5a3d2c'); g.strokeStyle = '#d9bd94'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-4, 1); g.lineTo(5, 1); g.stroke(); }
  if (kind === 'carrot') { g.rotate(.45); g.beginPath(); g.moveTo(-5, -4); g.quadraticCurveTo(0, -7.5, 5, -4); g.quadraticCurveTo(4.4, 5, 0, 12); g.quadraticCurveTo(-4.4, 5, -5, -4); blob(g, '#ff9240', '#7a2f13'); g.strokeStyle = '#d9641f'; g.lineWidth = 1.3; for (const z of [-1, 3, 6.5]) { g.beginPath(); g.moveTo(-3 + z * .2, z); g.lineTo(.4, z + .8); g.stroke(); } for (const a of [-2.2, -1.57, -.95]) leaf(g, 0, -5, 9, 2.6, a, '#7fc04a'); }
  if (kind === 'blossom') { for (let i = 0; i < 6; i++) { const a = i * TAU / 6 - .5; g.beginPath(); g.ellipse(Math.cos(a) * 5, Math.sin(a) * 4 + 1, 5, 3.3, a, 0, TAU); blob(g, i % 2 ? '#ffc0ea' : '#e3a8ff', '#5a2f78'); } oval(g, 0, 1, 3.4, 3, '#fff0a8'); }
  if (kind === 'forest') { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * TAU / 10 - Math.PI / 2, q = i % 2 ? 5.4 : 10; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.lineWidth = 3; blob(g, '#ffd23f', '#7a4a12'); oval(g, -1.6, -2, 2, 1.7, '#fff3b8'); }
  g.restore();
}
export function shadow(g, stage, high) { const k = Math.max(.35, 1 - high / 110), w = 62 * AGE[stage].s * k; g.save(); g.globalAlpha *= .62 * k; g.drawImage(halo('#1c0a3a'), -w / 2 + 3, -w * .2, w, w * .4); g.restore(); }

export function nest(g) { g.drawImage(halo('#1c0a3a'), -27, -10, 58, 23); oval(g, 0, -2, 14.5, 7, '#4a2c1c'); if (pics.eggs) g.drawImage(pics.eggs, 0, 0, 392, 280, -28, -22, 56, 40); }
export function nestFront(g) { if (pics.eggs) g.drawImage(pics.eggs, 392, 0, 392, 280, -28, -22, 56, 40); }

const shell = (type, asleep) => made('egg' + type + !!asleep, 288, 352, (g, w, h) => {
  const love = type === 'love', x = 784 + 288 * ['dragon', 'feather', 'hoof', 'fur'].indexOf(love ? 'feather' : type); if (!pics.eggs) { oval(g, 144, 190, 96, 124, '#ffe6c8'); return; } g.drawImage(pics.eggs, x, 0, w, h, 0, 0, w, h);
  if (love) { // laid on the island: rosy, with little hearts
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,120,168,.5)'; g.fillRect(0, 0, w, h); const r = rng(4); for (const [a, b, q] of [[100, 120, 15], [178, 96, 12], [150, 176, 19], [82, 208, 14], [208, 214, 16], [142, 256, 13], [138, 62, 9]]) { g.save(); g.translate(a, b); g.rotate((r() - .5) * .6); g.fillStyle = 'rgba(255,246,250,.92)'; g.beginPath(); g.moveTo(0, q); g.bezierCurveTo(-q * 2, -q * .3, -q, -q * 1.5, 0, -q * .4); g.bezierCurveTo(q, -q * 1.5, q * 2, -q * .3, 0, q); g.fill(); g.restore(); }
  }
  if (asleep) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(112,104,150,.72)'; g.fillRect(0, 0, w, h); }
});
export function egg(g, o = {}) {
  const t = o.t || 0, p = Math.min(1, o.p || 0), near = Math.max(0, p - .55) / .45, w = (o.asleep ? 0 : Math.sin(t * (3 + near * 9)) * (.02 + near * .1) * (Math.sin(t * 1.1) > .1 - near ? 1 : .15)) + (o.nudge || 0) * Math.sin(t * 30) * .2;
  if (!o.asleep && o.glow) { const k = 74 + near * 26 + Math.sin(t * 2.2) * 5; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha *= .42 + near * .35; g.drawImage(halo(o.glow), -k / 2, -16 - k / 2, k, k); g.restore(); }
  g.save(); g.rotate(w); g.drawImage(shell(typeof o.type === 'object' && o.type ? 'love' : o.type || 'dragon', o.asleep), -18, -36, 36, 44);
  if (p > .6) { const n = Math.ceil((p - .6) / .4 * 7), line = (c, q) => { g.strokeStyle = c; g.lineWidth = q; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(-11.500, -16); for (let i = 1; i <= n; i++) g.lineTo(-11.500 + i * 3.300, -16 + (i % 2 ? -4 : 2.500)); g.stroke(); }; line((o.glow || '#fff3c0') + 'cc', 4); line('#3a1c40', 1.4); }
  g.restore();
}
// A creature with light on it, painted on a canvas of its own. face is 1 for right, -1 for left.
// A bright edge on the side of the sun and a cool one opposite, found by sliding the finished picture against itself
let spare; const slide = (c, x, y, color) => {
  spare ||= document.createElement('canvas'); if (spare.width < c.width || spare.height < c.height) { spare.width = Math.max(spare.width, c.width); spare.height = Math.max(spare.height, c.height); }
  const q = spare.getContext('2d'); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, spare.width, spare.height); q.drawImage(c, 0, 0); q.globalCompositeOperation = 'destination-out'; q.drawImage(c, x, y); q.globalCompositeOperation = 'source-in'; q.fillStyle = color; q.fillRect(0, 0, spare.width, spare.height); return spare;
};
function rim(c, g, k) {
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; const put = (x, y, color, a) => { g.globalAlpha = a; g.drawImage(slide(c, x * k, y * k, color), 0, 0, c.width, c.height, 0, 0, c.width, c.height); };
  put(-2.6, -3, '#43208a', .24); if (fine.on) put(2.8, 2.6, '#ffdf9a', .2); put(1, .95, '#fff3d0', .46); g.restore();
}
// The shadow a creature throws on the ground, taken from its own shape. Small, so it comes out soft.
export function cast(c, from) { const w = 40, h = 38; if (c.width !== w) { c.width = w; c.height = h; } const g = c.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); g.imageSmoothingQuality = 'medium'; g.drawImage(from, 1, 1, w - 2, h - 2); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#1c0a3a'; g.fillRect(0, 0, w, h); return c; }
export const BOX = { x: -78, y: -126, w: 156, h: 146 };
export function lit(c, kind, stage, o, face, k) {
  const W = Math.ceil(BOX.w * k), H = Math.ceil(BOX.h * k); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.setTransform(k * face, 0, 0, k, -BOX.x * k, -BOX.y * k); fine.body = true; creature(g, kind, stage, o); fine.body = false;
  const s = AGE[stage].s, w = 96 * s, h = 104 * s; g.setTransform(k, 0, 0, k, -BOX.x * k, -BOX.y * k); light(g, -w * .55, -h, w * 1.1, h * 1.08); rim(c, g, k); return c;
}
