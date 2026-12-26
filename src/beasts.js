// Draws the birds and the hoofed creatures. The furred ones are in furry.js. Dragons, and the griffin that is built like one, are in art.js.
import { AGE, paint, marks, tube, blob, oval, leaf, shade, feathers } from './art.js';
import { fur, FUR } from './furry.js';
import { amulet } from './gems.js';
const TAU = Math.PI * 2;

const LOOK = {
  ...FUR,
  phoenix: { shape: 'bird', hi: '#ffd35a', mid: '#ff8a2e', lo: '#d6432b', belly: '#ffe9a6', line: '#6b1420', wing: '#ff6a2b', wing2: '#ffb63d', trim: '#ff3f3f', beak: '#7a2a1c', leg: '#8a3a1e', eye: '#ff4f3a' },
  thunderbird: { shape: 'bird', hi: '#7f7fe0', mid: '#4b4bb8', lo: '#2f2c80', belly: '#d9dcff', line: '#1a1850', wing: '#5f62d0', wing2: '#393a9c', trim: '#ffdf4a', beak: '#ffc93c', leg: '#e0a02c', eye: '#ffe44d', big: 1.12 },
  caladrius: { shape: 'bird', hi: '#ffffff', mid: '#f1f4fb', lo: '#c3cde6', belly: '#ffffff', line: '#3d4a78', wing: '#ffffff', wing2: '#d6e0f5', trim: '#ffd76a', beak: '#ffb52e', leg: '#e79a3a', eye: '#4aa8ff', plump: 1 },
  unicorn: { shape: 'horse', hi: '#ffffff', mid: '#f6eefb', lo: '#cdbbe3', line: '#54386f', mane: '#ff9fd0', mane2: '#b98cf2', hoof: '#e8b84a', eye: '#a25bff', nose: '#f7cfe3' },
  kelpie: { shape: 'horse', hi: '#4fb0a5', mid: '#2b7d85', lo: '#17505f', line: '#0a2a3a', mane: '#8fd65a', mane2: '#3f9a4f', hoof: '#123b48', eye: '#f2ff7a', nose: '#6fc6b8' },
  pegasus: { shape: 'horse', hi: '#f3f9ff', mid: '#cfe3fa', lo: '#93b4e0', line: '#2c4377', mane: '#ffe08a', mane2: '#ffb870', hoof: '#6a86bd', eye: '#3f7dff', nose: '#e9d5e4', wing: '#ffffff', wing2: '#b9d2f3' },
  qilin: { shape: 'horse', hi: '#9fe6c0', mid: '#46b392', lo: '#23786f', line: '#123f44', mane: '#ffb33a', mane2: '#ff6a3d', hoof: '#f0c04a', eye: '#ff9a2e', nose: '#f6e7a8' },
};
export const colours = k => LOOK[k];
export const isBeast = k => k in LOOK;
export const beastMouth = (k, stage) => { const A = AGE[stage]; return LOOK[k].shape === 'fur' ? (k === 'baku' ? [36 * A.s, -36 * A.s] : [30 * A.s, -47 * A.s]) : LOOK[k].shape === 'bird' ? [26 * A.s, -44 * A.s] : [35 * A.s, -48 * A.s]; };

export function eye(g, c, x, y, r, t, o, lid) {
  const shut = o.pose === 'sleep' || o.shut || (t * .31 % 1) < .035 || (o.hop > .15 && o.hop < .85);
  g.strokeStyle = c.line; g.lineCap = 'round';
  if (shut) { const up = o.shut || o.hop ? -1.4 : .9; g.lineWidth = r * .45; g.beginPath(); g.moveTo(x - r, y); g.quadraticCurveTo(x, y + up * r, x + r, y); g.stroke(); return; }
  oval(g, x, y, r, r * 1.16, c.line); oval(g, x + r * .07, y + r * .05, r * .8, r * .95, c.eye); oval(g, x + r * .22, y + r * .1, r * .48, r * .72, '#1a1024'); oval(g, x - r * .03, y - r * .34, r * .3, r * .35, '#fff');
  if (o.sad) { g.beginPath(); g.moveTo(x - r * 1.3, y - r * .45); g.lineTo(x + r * 1.2, y - r * 1.15); g.lineTo(x + r * 1.2, y - r * 1.9); g.lineTo(x - r * 1.3, y - r * 1.6); g.closePath(); g.fillStyle = lid; g.fill(); g.lineWidth = r * .4; g.beginPath(); g.moveTo(x - r * 1.1, y - r * .4); g.lineTo(x + r, y - r); g.stroke(); }
}
// A pointed, curving lock for manes, crests and tail plumes
export function lock(g, x, y, a, len, w, curl, fill, line) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, -w); g.bezierCurveTo(len * .4, -w * 1.3 - curl, len * .8, -w * .4 + curl, len, curl); g.bezierCurveTo(len * .7, w * .7 + curl * .4, len * .4, w * 1.3, 0, w); g.closePath(); blob(g, fill, line); g.restore(); }

function bird(g, kind, c, A, t, o) {
  const O = k => { g.lineWidth = 2.6 * (k || 1) / Math.sqrt(A.s); }, breath = Math.sin(t * 1.9), sad = o.sad ? 1 : 0, fly = o.pose === 'fly', walk = o.pose === 'walk', sleep = o.pose === 'sleep', hop = o.hop || 0, ph = (o.step || 0) * TAU, grown = A.wing;
  const y0 = sleep ? 10 : fly ? 2 : Math.abs(Math.sin(ph)) * (walk ? -2 : 0), fat = c.plump ? 1.12 : 1, spread = fly || o.flap || hop > 0;
  const beat = fly ? Math.sin(t * 13) * .8 : o.flap ? Math.sin(t * 12) * .55 : hop ? Math.sin(hop * TAU * 2) * .5 : 0;
  g.save(); g.translate(0, y0);
  // tail
  const sway = Math.sin(t * 1.5) * .07 * (1 - sad), T = .5 + grown * .5;
  O(.85); if (kind === 'phoenix') for (const [i, a] of [[0, 2.62], [2, 3.3], [1, 2.95]]) { const l = (28 + i * 5) * T * (grown < .6 ? .55 : 1), b = a + sway * (1 + i * .4) - (fly ? -.2 : 0); lock(g, -12, -20, b, l, 3.6, -5, i === 1 ? c.trim : i ? c.wing : c.wing2, c.line); const x = -12 + Math.cos(b) * l + Math.sin(b) * 4, y = -20 + Math.sin(b) * l - Math.cos(b) * 4 - 1; g.beginPath(); g.ellipse(x, y, 4.6 * T, 5.4 * T, b, 0, TAU); blob(g, '#ffe27a', c.line); oval(g, x, y, 2 * T, 2.6 * T, c.trim, b); }
  else for (const [i, a] of [[0, 2.55], [1, 2.78], [2, 3.02], [3, 3.26]]) { const l = (kind === 'thunderbird' ? 25 : 19) * T; g.save(); g.translate(-11, -20); g.rotate(a + sway); g.beginPath(); g.moveTo(0, -4); g.lineTo(l, -4.6); g.quadraticCurveTo(l + 5, 0, l, 4.6); g.lineTo(0, 4); g.closePath(); blob(g, i % 2 ? c.wing2 : c.wing, c.line); if (kind === 'thunderbird') { g.fillStyle = c.trim; g.fillRect(l - 6, -3.4, 3.4, 6.8); } g.restore(); }
  // far wing shows only when spread
  if (spread) { g.save(); g.translate(5, -29); g.scale(grown * .95, grown * .95); g.rotate(.75 + beat); O(); feathers(g, c.wing2, c.lo, c.line, c.lo); g.restore(); }
  // legs
  if (!sleep) for (const [x, k, far] of [[5, Math.PI, 1], [-1, 0, 0]]) {
    const fx = fly ? -9 : walk ? Math.sin(ph + k) * 6 : 0, fy = fly ? -4 : walk ? Math.min(0, -Math.cos(ph + k) * 4) : 0; O(); g.lineCap = 'round'; for (const [w, col] of [[5.6, c.line], [3, far ? c.lo : c.leg]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x, -13); g.lineTo(x + fx * .3 - 1, -6 + fy * .6 - (fly ? 3 : 0)); g.lineTo(x + fx, -1.6 + fy - y0); if (!fly) { g.moveTo(x + fx - 2.5, -1.3 + fy - y0); g.lineTo(x + fx + 6, -1.3 + fy - y0); } g.stroke(); }
  }
  // body
  g.beginPath(); g.ellipse(0, -23, 17 * fat, 13.4 * fat, fly ? -.1 : -.42, 0, TAU); O(); blob(g, shade(g, -40, -8, c.hi, c.mid, c.lo), c.line);
  g.save(); g.clip(); marks(g, c, o.genes, -19, -38, 38, 32); oval(g, 10, -20, 11, 13, c.belly, -.4); if (kind === 'thunderbird') { g.fillStyle = c.trim; g.beginPath(); g.moveTo(12, -31); g.lineTo(6, -21); g.lineTo(10, -21); g.lineTo(6, -12); g.lineTo(16, -24); g.lineTo(11.500, -24); g.closePath(); g.fill(); } g.restore();
  // neck and head
  const hx = 12 + sad * 3 + (walk ? Math.cos(ph * 2) * 1.6 : 0) + (sleep ? 2 : 0), hy = -45 + breath * .6 + sad * 7 + (sleep ? 13 : 0) - (kind === 'phoenix' && !sleep ? 5 * A.neck : 0) + (fly ? 5 : 0) + (c.plump ? 2 : 0) + (1 - A.neck) * 5;
  O(); tube(g, [[7, -27], [6, (hy - 27) / 2], [hx, hy]], 9.6 * fat, 6.4, shade(g, hy, -24, c.hi, c.hi, c.mid), c.line); g.save(); g.clip(); marks(g, c, o.genes, -2, hy + 5, 22, -22 - hy); g.restore(); oval(g, 4.500, -25.500, 9 * fat, 6 * fat, shade(g, -40, -8, c.hi, c.mid, c.lo), -.4);
  if (!sleep) amulet(g, o.gem, [-3, -33], [12, -23], [15, -35], t);
  g.save(); g.translate(hx, hy); g.scale(A.head, A.head); g.rotate(sad * .25 + (sleep ? .2 : Math.sin(t * .9) * .05)); g.lineWidth = 2.3 / Math.sqrt(A.s * A.head);
  const w = Math.sin(t * 2.2) * .08;
  if (kind === 'phoenix') for (const [a, l, f] of [[-2.55, 17, c.trim], [-2.15, 20, c.wing], [-1.75, 16, c.wing2]]) lock(g, -1, -5, a + w, l, 3, -3, f, c.line);
  if (kind === 'thunderbird') for (const [a, l, f] of [[-2.85, 17, c.wing2], [-2.45, 20, c.trim], [-2.05, 15, c.wing]]) { g.save(); g.translate(-2, -4); g.rotate(a + w * .5); g.beginPath(); g.moveTo(0, -3.6); g.lineTo(l * .55, -3); g.lineTo(l * .5, 0); g.lineTo(l, 1); g.lineTo(0, 3.6); g.closePath(); blob(g, f, c.line); g.restore(); }
  if (kind === 'caladrius') { for (const [a, l] of [[-2.4, 12], [-1.95, 15], [-1.5, 12]]) { const b = a + w; g.strokeStyle = c.line; g.lineCap = 'round'; const x = Math.cos(b) * l, y = -5 + Math.sin(b) * l; g.lineWidth = 3.4; g.beginPath(); g.moveTo(-1, -6); g.lineTo(x, y); g.stroke(); g.lineWidth = 1.5; g.strokeStyle = c.trim; g.stroke(); oval(g, x, y, 3, 3, c.line); oval(g, x, y, 1.9, 1.9, c.trim); } }
  g.beginPath(); g.ellipse(0, 0, 9.4, 8.8, 0, 0, TAU); blob(g, shade(g, -9, 9, c.hi, c.hi, c.mid), c.line);
  const m = o.mouth || 0; if (m > .15) { g.beginPath(); g.moveTo(7, 2); g.lineTo(16, 5 + m * 5); g.lineTo(5, 7); g.closePath(); blob(g, c.beak, c.line); }
  g.beginPath(); g.moveTo(6.5, -3.4); g.quadraticCurveTo(15, -4, 19, 3 - m * 2); g.quadraticCurveTo(14, 3.4, 11.5, 5 - m * 3); g.quadraticCurveTo(8, 6, 5.6, 5); g.quadraticCurveTo(7.5, 1, 6.5, -3.4); blob(g, c.beak, c.line);
  eye(g, c, 1.8, -1.4, 4, t, o, c.hi); if (!sad) { g.globalAlpha = .5; oval(g, -2, 4.6, 2.5, 1.4, '#ff8f9f'); g.globalAlpha = 1; } g.restore();
  // near wing: folded along the side, or spread
  g.save(); if (spread) { g.translate(-2, -29); g.scale(grown, grown); g.rotate(.05 + beat); O(); feathers(g, c.wing, c.wing2, c.line, c.mid); }
  else { g.translate(4, -30); const k = .62 + grown * .38; g.scale(k * fat, k * fat); g.rotate(sad * .12 + breath * .015); O(.9); for (const [l, a, f] of [[29, 2.62, c.wing2], [27, 2.4, c.wing], [23, 2.12, c.wing2]]) { g.save(); g.rotate(a); g.beginPath(); g.moveTo(0, -5); g.quadraticCurveTo(l * .7, -6, l, 0); g.quadraticCurveTo(l * .7, 6, 0, 5); g.closePath(); blob(g, f, c.line); g.restore(); } g.beginPath(); g.ellipse(-5, 4.5, 9.500, 7, -.7, 0, TAU); blob(g, c.wing, c.line); g.save(); g.clip(); marks(g, { ...c, lo: c.wing2 }, o.genes, -16, -5, 21, 24); g.restore(); O(.9); g.strokeStyle = c.wing2; g.lineWidth = 1.6; for (const q of [0, 5]) { g.beginPath(); g.arc(-7 + q, 6 - q * .8, 3.4, .3, 2.6); g.stroke(); } }
  g.restore(); g.restore();
}

function horse(g, kind, c, A, t, o) {
  const O = k => { g.lineWidth = 2.6 * (k || 1) / Math.sqrt(A.s); }, breath = Math.sin(t * 1.9), sad = o.sad ? 1 : 0, leap = o.pose === 'fly', walk = o.pose === 'walk' || o.pose === 'swim', sleep = o.pose === 'sleep', hop = o.hop || 0, ph = (o.step || 0) * TAU, wind = leap ? 1 : 0;
  if (o.pose === 'swim') { g.beginPath(); g.rect(-90, -140, 180, 122 + Math.sin(t * 2.4) * 1.2); g.clip(); g.translate(0, 0); }
  const by = sleep ? 17 : 0, body = shade(g, -40 + by, -14 + by, c.hi, c.mid, c.lo), sway = Math.sin(t * 1.6) * .1;
  // tail
  O(.85); const tail = (a, l, w, f) => lock(g, -17, -31 + by, a + sway - wind * .45 * -1, l, w, 6, f, c.line);
  if (kind === 'qilin') { g.lineCap = 'round'; const x = -36 - wind * 4, y = -26 + by + Math.sin(t * 1.6) * 3; for (const [w, f] of [[6.4, c.line], [3.4, c.mid]]) { g.strokeStyle = f; g.lineWidth = w; g.beginPath(); g.moveTo(-17, -31 + by); g.quadraticCurveTo(-27, -38 + by, x, y); g.stroke(); } O(.85); for (const [a, l, f] of [[2.7, 13, c.mane2], [1.9, 13, c.mane2], [2.3, 16, c.mane]]) lock(g, x, y, a, l, 3.4, 2, f, c.line); }
  else { tail(2.15, 27, 4.4, c.mane2); tail(2.45, 30, 4.6, c.mane); if (kind === 'kelpie') tail(1.9, 22, 3.6, c.mane); }
  // legs: a hoof on each, swinging in turn; stretched out in a leap; folded in sleep
  const leg = (x, k, near, front) => {
    const f = near ? c.mid : c.lo; O();
    if (sleep) return;
    const fx = leap ? (front ? 15 : -16) : walk ? Math.sin(ph + k) * 7.5 : 0, fy = leap ? -9 : walk ? Math.min(0, -Math.cos(ph + k) * 5) : 0, bend = front ? (leap ? 6 : Math.max(0, -fy) * .8) : -2.500 - Math.max(0, -fy) * .5;
    tube(g, [[x, -24], [x + bend + fx * .4, -13 + fy * .5], [x + fx, -4 + fy]], near ? 5.2 : 4.6, 2.9, near ? shade(g, -24, -4, c.mid, c.mid, c.lo) : f, c.line);
    g.beginPath(); g.moveTo(x + fx - 3.4, -5 + fy); g.lineTo(x + fx + 3.2, -5 + fy); g.lineTo(x + fx + 5, fy); g.lineTo(x + fx - 4, fy); g.closePath(); blob(g, c.hoof, c.line);
  };
  leg(13, 2.6, false, true); leg(-9, .5, false, false);
  if (kind === 'pegasus') { g.save(); g.translate(5, -35 + by); g.scale(A.wing * .85, A.wing * .85); g.rotate((sleep ? -.9 : .55) + (leap ? Math.sin(t * 13) * .7 : o.flap || hop ? Math.sin(t * 12) * .4 : sad * -.7)); O(); feathers(g, c.wing2, c.lo, c.line, c.lo); g.restore(); }
  g.beginPath(); g.moveTo(14, -37 + by); g.bezierCurveTo(22, -30 + by, 18, -18 + by, 7, -18 + by); g.bezierCurveTo(-2, -16 + by, -10, -17 + by, -14, -18 + by); g.bezierCurveTo(-24, -20 + by, -22, -38 + by, -11, -37.5 + by); g.bezierCurveTo(-3, -35 + by, 6, -38 + by, 14, -37 + by); O(); blob(g, body, c.line);
  g.save(); g.clip(); marks(g, c, o.genes, -24, -39 + by, 46, 24); if (kind === 'qilin') { g.strokeStyle = '#f3dc86'; g.lineWidth = 1.3; for (let r = 0; r < 4; r++) for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(-18 + i * 6 + (r % 2) * 3, -35 + by + r * 4.4, 2.900, .2, Math.PI - .2); g.stroke(); } } g.globalAlpha = .35; oval(g, 0, -17 + by, 17, 4.500, c.nose); g.globalAlpha = 1; g.restore();
  leg(9, 0, true, true); leg(-13, 3.1, true, false); if (!sleep) { oval(g, 9, -25, 5, 4, c.mid); oval(g, -13, -25, 5.4, 4.6, c.mid); }
  else for (const [x, w] of [[9, 10], [-11, 10]]) { g.beginPath(); g.ellipse(x, -3.6, w, 3.7, 0, 0, TAU); O(); blob(g, c.mid, c.line); }
  // neck, mane, head
  const nl = 15 * A.neck, hx = 21 + sad * 4 + (walk ? Math.sin(ph * 2) * 1.2 : 0) + wind * 4, hy = (sleep ? -21 : -37 - nl) + breath * .7 + sad * 11 + wind * 4 + (o.mouth ? 1.5 : 0);
  O(); tube(g, [[9, -31 + by], [12, (hy - 34 + by) / 2 - 3], [hx - 2, hy]], 9, 6, shade(g, hy, -28 + by, c.hi, c.hi, c.mid), c.line); g.save(); g.clip(); marks(g, c, o.genes, 1, hy, 26, -26 + by - hy); g.restore(); oval(g, 7, -30 + by, 8.600, 5.600, body);
  O(.8); for (let i = 0; i < 5; i++) { const k = i / 4, x = 3.500 + (hx - 9) * k - Math.sin(k * 3) * 2, y = -35 + by + (hy - 3 + 35 - by) * k; lock(g, x, y, 2.65 - k * .15 + sway * .8 + wind * .5, (kind === 'kelpie' ? 17 : 14) * (.75 + A.neck * .25), 4, kind === 'qilin' ? -5 : 5, i % 2 ? c.mane2 : c.mane, c.line); }
  if (!sleep) amulet(g, o.gem, [5, -39], [16, -28], [20, -40], t);
  g.save(); g.translate(hx, hy); const H = .72 + A.head * .28 + (A.head - 1) * .55; g.scale(H, H); g.rotate(sad * .22 + (sleep ? .1 : Math.sin(t * .9) * .04) + (o.mouth || 0) * .06 - wind * .1); g.lineWidth = 2.3 / Math.sqrt(A.s * H);
  const antler = f => { const p = () => { g.beginPath(); g.moveTo(1, -8); g.quadraticCurveTo(-4, -14, -3, -22); g.moveTo(-2.400, -14); g.lineTo(-10, -17); g.moveTo(-3, -17.500); g.lineTo(2.500, -21); g.lineCap = 'round'; g.stroke(); }; const w = g.lineWidth; g.lineWidth = 5; g.strokeStyle = c.line; p(); g.lineWidth = 2.500; g.strokeStyle = f; p(); g.lineWidth = w; };
  if (kind === 'qilin') { g.save(); g.translate(4, 0); antler('#c9932e'); g.restore(); }
  if (kind === 'unicorn') { const l = 12 + 10 * A.wing; g.save(); g.translate(6, -8); g.rotate(-1.02); g.beginPath(); g.moveTo(0, -3.2); g.lineTo(l, 0); g.lineTo(0, 3.2); g.closePath(); blob(g, '#ffd86b', c.line); g.strokeStyle = '#d9962e'; g.lineWidth = 1.3; for (const k of [.2, .42, .64]) { g.beginPath(); g.moveTo(l * k, -2.6 * (1 - k)); g.lineTo(l * k + 2, 2.6 * (1 - k)); g.stroke(); } g.restore(); g.lineWidth = 2.3 / Math.sqrt(A.s * H); }
  const ear = (x, f) => { g.beginPath(); g.moveTo(x - 3, -6); g.quadraticCurveTo(x - 6, -14, x - 2, -18); g.quadraticCurveTo(x + 3, -13, x + 2.500, -7); g.closePath(); blob(g, f, c.line); };
  ear(3, c.lo); const m = o.mouth || 0; if (m > .15) { g.beginPath(); g.moveTo(9, 6); g.lineTo(18, 9 + m * 2); g.lineTo(15, 11 + m * 3); g.lineTo(7, 9); g.closePath(); blob(g, '#8a2c4a', c.line); }
  g.beginPath(); g.moveTo(-8, 1); g.bezierCurveTo(-9, -10, 3, -13, 8, -7); g.bezierCurveTo(12, -3, 17, 0, 20.500, 3); g.bezierCurveTo(23, 7, 19, 11 - m, 14, 9.500 - m); g.bezierCurveTo(9, 8, 4, 10, -1, 9.500); g.bezierCurveTo(-6, 9, -8, 6, -8, 1); blob(g, shade(g, -11, 10, c.hi, c.hi, c.mid), c.line);
  g.save(); g.clip(); oval(g, 19, 7, 6, 6, c.nose); g.restore(); oval(g, 18.600, 4.600, 1, 1.100, c.line); g.strokeStyle = c.line; g.lineCap = 'round'; g.lineWidth = 1.2; g.beginPath(); if (sad) { g.moveTo(13, 8); g.quadraticCurveTo(15.500, 6.600, 18, 8.200); } else { g.moveTo(12.500, 6.400); g.quadraticCurveTo(15, 8.800, 18.500, 8); } g.stroke();
  ear(-1, c.hi); if (kind === 'qilin') { antler(c.hoof); g.strokeStyle = c.mane; g.lineWidth = 1.8; g.beginPath(); g.moveTo(19, 7); g.quadraticCurveTo(26, 6, 27, 13 + Math.sin(t * 2) * 1.500); g.stroke(); }
  g.lineWidth = 1.900; lock(g, 1, -9, .55 + sway * .4, 11, 3.200, 3, c.mane, c.line); eye(g, c, 5, -.6, 3.900, t, o, c.hi); if (!sad) { g.globalAlpha = .5; oval(g, 6.500, 5.400, 2.500, 1.300, '#ff8fa8'); g.globalAlpha = 1; } g.restore();
  if (kind === 'pegasus') { g.save(); g.translate(-1, -34 + by); g.scale(A.wing * .95, A.wing * .95); g.rotate((sleep ? -.98 : leap ? 0 : -.35) + (leap ? Math.sin(t * 13) * .8 : o.flap || hop ? Math.sin(t * 12) * .45 : breath * .03 - sad * .5)); O(); feathers(g, c.wing, c.wing2, c.line, c.mid); g.restore(); }
}

export function beast(g, kind, stage, o = {}) {
  const c = paint(kind, o.genes), A = AGE[stage], t = (o.t || 0) + (o.seed || 0) * 1.7, k = A.s * (c.big || 1);
  g.save(); g.lineJoin = 'round'; g.scale(k, k); g.translate(0, -Math.sin((o.hop || 0) * Math.PI) * 13); g.scale(1, 1 + Math.sin(t * 1.9) * .01);
  ({ bird, horse, fur })[c.shape](g, kind, c, A, t, o); g.restore();
}
