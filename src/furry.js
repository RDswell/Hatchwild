// Draws the furred creatures: kitsune, Fenrir, jackalope and baku. They share a body, and differ in head, tail and fur.
import { AGE, marks, tube, blob, oval, shade } from './art.js';
import { eye, lock } from './beasts.js';
import { amulet } from './gems.js';
const TAU = Math.PI * 2;

export const FUR = {
  kitsune: { shape: 'fur', hi: '#ffc078', mid: '#f08a3c', lo: '#c2552a', belly: '#fff6ea', line: '#5a2018', mane: '#fff6ea', mane2: '#ffd9b0', sock: '#6b2a20', eye: '#6fd0ff', nose: '#3a1418' },
  fenrir: { shape: 'fur', hi: '#b9c6de', mid: '#7687ad', lo: '#465478', belly: '#eef3fc', line: '#1d2440', mane: '#e4ebf8', mane2: '#9fb0d0', sock: '#dfe7f5', eye: '#ffd84a', nose: '#1d2440', big: 1.12 },
  jackalope: { shape: 'fur', hi: '#eccfa0', mid: '#c99a68', lo: '#96683f', belly: '#fff8ea', line: '#4a2c1a', mane: '#fff8ea', mane2: '#f3b7a6', sock: '#f2dcb8', eye: '#a25bd8', nose: '#e88a8a', big: .9 },
  baku: { shape: 'fur', hi: '#d9c4f5', mid: '#a98ad9', lo: '#7458ab', belly: '#fff0f8', line: '#37225f', mane: '#ffb9dc', mane2: '#ff94c4', sock: '#ffe0ef', eye: '#7fe0ff', nose: '#c9a4e8' },
};
const tuft = (g, x, y, a, l, w, f, line) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, -w); g.quadraticCurveTo(l * .6, -w * .9, l, 0); g.quadraticCurveTo(l * .6, w * .9, 0, w); g.closePath(); blob(g, f, line); g.restore(); };
// A bushy tail with a pale tip, from its root at (0, 0)
function brush(g, a, l, w, curl, c, tip) {
  g.save(); g.rotate(a); const path = () => { g.beginPath(); g.moveTo(0, -2.4); g.bezierCurveTo(l * .3, -w * 1.1 + curl * .2, l * .75, -w + curl, l, curl); g.bezierCurveTo(l * .82, w * .9 + curl, l * .35, w * 1.15 + curl * .2, 0, 2.4); g.closePath(); };
  path(); blob(g, c.mid, c.line); g.save(); path(); g.clip(); g.fillStyle = tip; g.beginPath(); g.moveTo(l * 1.2, curl - w * 2); g.lineTo(l * .66, curl - w * 2); g.lineTo(l * .76, curl - w * .5); g.lineTo(l * .62, curl); g.lineTo(l * .76, curl + w * .5); g.lineTo(l * .66, curl + w * 2); g.lineTo(l * 1.2, curl + w * 2); g.fill(); g.restore(); g.restore();
}

export function fur(g, kind, c, A, t, o) {
  const O = k => { g.lineWidth = 2.6 * (k || 1) / Math.sqrt(A.s); }, breath = Math.sin(t * 1.9), sad = o.sad ? 1 : 0, sleep = o.pose === 'sleep', walk = o.pose === 'walk' || o.pose === 'swim' || o.pose === 'fly', hop = o.hop || 0, ph = (o.step || 0) * TAU, show = o.flap ? 1 : 0;
  const fox = kind === 'kitsune', wolf = kind === 'fenrir', hare = kind === 'jackalope', baku = kind === 'baku', age = A.wing < .6 ? 0 : A.wing < 1 ? 1 : 2, bound = hare && walk ? Math.abs(Math.sin(ph)) : 0;
  if (o.pose === 'swim') { g.beginPath(); g.rect(-90, -140, 180, 129 + Math.sin(t * 2.4) * 1.2); g.clip(); }
  g.translate(0, -bound * 9); if (hare && walk) g.rotate(-Math.cos(ph) * .1 * Math.sign(Math.sin(ph) || 1));
  const sway = Math.sin(t * (walk ? 5 : 1.4)) * .08 * (1 - sad) + (show ? Math.sin(t * 9) * .12 : 0), wide = baku ? 1.1 : 1;
  const body = shade(g, sleep ? -22 : walk ? -32 : -40, 2, c.hi, c.mid, c.lo), leg = shade(g, -21, 0, c.hi, c.mid, c.mid);

  // foxfire: small blue flames that keep a grown kitsune company
  if (fox && age && !sad) for (let i = 0; i < age + 1; i++) { const a = t * .7 + i * TAU / (age + 1), x = Math.cos(a) * 24 - (walk ? 20 : 25), y = (sleep ? -34 : walk ? -46 : -54) + Math.sin(a * 2) * 6, q = 1 + Math.sin(t * 8 + i * 2) * .14; g.save(); g.translate(x, y); g.globalAlpha = .4; oval(g, 0, 0, 7, 7.6, '#7fdcff'); g.globalAlpha = 1; g.beginPath(); g.moveTo(-3.4, 1); g.quadraticCurveTo(-3.6, -4, .6, -8.4 * q); g.quadraticCurveTo(1, -4, 3.4, -1); g.quadraticCurveTo(4, 4, 0, 4.4); g.quadraticCurveTo(-3.4, 4, -3.4, 1); g.fillStyle = '#58b8ff'; g.fill(); oval(g, .2, .8, 1.7, 2.6, '#eafcff'); g.restore(); }
  // ---- tail ----
  const tail = () => {
    O(.9);
    if (fox) { // one tail at first, then three, then all nine
      const n = [1, 3, 9][age], l = [30, 33, 37][age]; g.save(); g.translate(sleep ? -21 : walk ? -17 : -12, sleep ? -7 : walk ? -20 : -11);
      const mid = sleep ? .02 : walk ? 3.5 : n === 9 ? 4 : 3.6, fan = n === 1 ? 0 : (sleep ? .62 : walk ? 1.25 : 1.75 + show * .3) * (1 - sad * .4) * (n === 3 ? .5 : 1);
      const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2)); for (const i of order) { const k = n === 1 ? 0 : i / (n - 1) - .5; brush(g, mid + k * fan + sway * (1 + Math.abs(k)) - sad * .5, l * (1 - Math.abs(k) * .14), n === 9 ? 5.4 : 7, -5 + Math.sin(t * 1.4 + i) * 1.5, c, i % 2 ? c.mane2 : c.mane); }
      g.restore();
    }
    if (wolf) { g.save(); g.translate(walk ? -17 : sleep ? -21 : -13, walk ? -21 : sleep ? -5 : -8); brush(g, (sleep ? .06 : walk ? 3.05 : 3.5) + sway * (sleep ? .3 : 1) - sad * .3, sleep ? 37 : 34, 8, sleep ? 1 : -7, c, c.mane); g.restore(); }
    if (hare) { const x = walk ? -20 : -19, y = walk ? -22 : -9; for (const [a, b, r] of [[-3, -1, 5], [-1, -4, 4.6], [-1, 3, 4.6]]) { g.beginPath(); g.arc(x + a, y + b, r, 0, TAU); blob(g, c.mane, c.line); } oval(g, x - 1, y, 5.4, 5, c.mane); }
    if (baku) { g.lineCap = 'round'; const X = walk ? -19 : -16, Y = walk ? -24 : -10, x = X - 13, y = Y + (walk ? 4 : -8) + sway * 26; for (const [w, f] of [[6, c.line], [3, c.mid]]) { g.strokeStyle = f; g.lineWidth = w; g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X - 8, Y + 2, x, y); g.stroke(); } O(.85); for (const [a, l] of [[2.5, 10], [3.6, 10], [3.05, 13]]) lock(g, x + 1, y, a, l, 3, 1, a > 3.5 ? c.mane2 : c.mane, c.line); }
  };
  if (!sleep) tail(); else if (hare || baku) tail();

  // ---- body and legs ----
  const sock = (x, y, w, h) => { g.beginPath(); g.ellipse(x, y, w, h, 0, 0, TAU); O(); blob(g, c.sock, c.line); if (w > 4.6) { g.strokeStyle = c.line; g.lineWidth = 1; g.beginPath(); g.moveTo(x + w * .3, y - h * .1); g.lineTo(x + w * .3, y + h * .7); g.moveTo(x + w * .65, y - h * .1); g.lineTo(x + w * .65, y + h * .6); g.stroke(); } };
  const bands = (x, y, w, h) => { if (!baku) return; g.strokeStyle = c.mane; g.lineWidth = 2; g.lineCap = 'round'; for (const [a, b, r] of [[.25, .32, 4.4], [.62, .24, 3.4], [.44, .62, 3]]) { g.beginPath(); for (let i = 0; i <= 16; i++) { const k = i / 16 * 9, q = r * (1 - i / 20); g.lineTo(x + w * a + Math.cos(k) * q, y + h * b + Math.sin(k) * q); } g.stroke(); } };
  if (sleep) {
    g.beginPath(); g.ellipse(-1, -10, 20 * wide, 10.8 * wide, .04, 0, TAU); O(); blob(g, body, c.line); g.save(); g.clip(); marks(g, c, o.genes, -20, -20, 40, 18); bands(-20, -21, 34, 18); g.restore();
    g.beginPath(); g.ellipse(-9, -6.6, 10, 7, -.1, 0, TAU); blob(g, leg, c.line); sock(4, -2.6, 6, 2.8);
  } else if (walk) {
    const paw = (x, y, k, fill, near, back) => {
      const lift = hare ? (back ? 10 : 7) * Math.cos(ph) * Math.sign(Math.sin(ph) || 1) * (back ? -1 : 1) : Math.sin(ph + k) * 7, fx = lift, fy = hare ? 0 : Math.min(0, -Math.cos(ph + k) * 4.5); O();
      tube(g, [[x, y], [x + (fx > 0 ? 3 : -1), y + 7], [x + fx, -3 + fy]], (near ? 5.8 : 5) * wide, 3.7 * wide, fill, c.line); sock(x + fx + (hare && back ? 3 : 1.8), -2 + fy, hare && back ? 7.4 : 4.6 * wide, 2.9);
    };
    paw(12, -15, 2.6, c.lo); paw(-9, -15, .4, c.lo, false, true);
    g.beginPath(); g.moveTo(17, -28); g.bezierCurveTo(24, -19, 17, -8.5, 5, -8.5 + (baku ? 2 : 0)); g.bezierCurveTo(-8, -7, -22, -8, -20, -19); g.bezierCurveTo(-18, -30 - (baku || hare ? 3 : 0), 4, -33 - (baku ? 2 : 0), 17, -28); O(); blob(g, body, c.line);
    g.save(); g.clip(); marks(g, c, o.genes, -20, -31, 40, 25); bands(-20, -33, 36, 20); oval(g, 8, -8, 18, 5.6, c.belly, -.12); g.restore();
    paw(8, -14, 0, leg, true); paw(-13, -14, 3, leg, true, true); oval(g, 8, -16, 5.8 * wide, 4.6, c.mid); oval(g, -13, -16, 6 * wide, 4.8, c.mid);
  } else {
    O(); tube(g, [[7, -20], [13, -10], [12, -2]], 5 * wide, 3.6 * wide, c.lo, c.line); sock(13.5, -1.8, 4.4 * wide, 2.7);
    g.beginPath(); g.moveTo(8, -36); g.bezierCurveTo(19, -26, 17 + (baku ? 2 : 0), -6, 5, -1); g.bezierCurveTo(-6, 2, -20 - (baku ? 3 : 0), 1, -18 - (baku ? 2 : 0), -12); g.bezierCurveTo(-16, -26, -8, -40, 8, -36); O(); blob(g, body, c.line);
    g.save(); g.clip(); marks(g, c, o.genes, -18, -37, 34, 38); oval(g, 13, -17, 9.5, 18, c.belly, -.12); bands(-17, -34, 24, 22); g.restore();
    const big = hare ? 1.16 : 1; g.beginPath(); g.ellipse(-7, -8.8 * big, 9.8 * big, 8.8 * big, -.3, 0, TAU); O(); blob(g, shade(g, -18, 0, c.hi, c.mid, c.mid), c.line); g.save(); g.clip(); marks(g, c, o.genes, -16, -18, 19, 24); g.restore(); sock(hare ? 1.5 : 0, -2, hare ? 9.6 : 7, 3);
    tube(g, [[4, -21], [5, -10], [8, -2.4]], 5.4 * wide, 4 * wide, leg, c.line); sock(9.6, -1.8, 5 * wide, 3); oval(g, 3.4, -20, 5.6, 3.6, c.mid);
  }

  // ---- neck ----
  const nl = (sleep ? 0 : walk ? (wolf ? 7 : 6) : (wolf ? 11 : fox ? 10 : 8)) * A.neck, look = sleep ? 0 : Math.sin(t * .7) * 1.4, nod = o.mouth && !sleep ? o.mouth * 3 : 0;
  const N = sleep ? [9, -13] : walk ? [13, -23] : [4, -31], hx = (sleep ? 19 : walk ? 21 : 9) + look + sad * 4 + nod, hy = (sleep ? -11 : walk ? -31 : -38) - nl + breath * .7 + sad * 7 + nod;
  O(); tube(g, [N, [(N[0] + hx) / 2 + 1, (N[1] + hy) / 2 - 2], [hx, hy]], (wolf ? 10 : 8.6) * wide, 7 * wide, shade(g, hy, N[1] + 1, c.hi, c.hi, c.mid), c.line); if (!sleep) oval(g, N[0] - (walk ? 2 : -1), N[1] + 2, 8 * wide, 5.4, walk ? c.hi : body);
  // a ruff: thick on the wolf, a neat bib on the fox and the hare
  if (!baku && !sleep) { const q = walk ? [14, -25] : [7, -30]; O(.8); for (const [i, [a, l]] of (wolf ? [[2.75, 16], [.5, 14], [2.25, 17], [.95, 16], [1.8, 18], [1.35, 18]] : [[2, 10], [.95, 11], [1.45, 13]]).entries()) tuft(g, q[0], q[1] - (wolf ? 2 : 0), a, l, wolf ? 5 : 4, wolf && i % 2 ? c.mane2 : c.mane, c.line); oval(g, q[0], q[1] - 2, wolf ? 8 : 5.4, wolf ? 6.4 : 5, c.mane); }
  if (wolf && age === 2 && !sleep) { // the broken chain it wears, as in the old tale
    const q = walk ? [13, -27] : [7, -35]; g.lineWidth = 1.7; for (let i = 0; i < 6; i++) { const k = i / 5, x = q[0] - 9 + k * 19, y = q[1] + Math.sin(k * Math.PI) * 6; g.beginPath(); g.ellipse(x, y, 2.9, 2, .5 - k, 0, TAU); g.strokeStyle = c.line; g.lineWidth = 3.6; g.stroke(); g.strokeStyle = '#ffd257'; g.lineWidth = 1.7; g.stroke(); }
    for (const j of [0, 1]) { g.beginPath(); g.ellipse(q[0] + 2 + Math.sin(t * 1.7) * j, q[1] + 10 + j * 5, 1.9, 2.7, 0, 0, TAU); g.strokeStyle = c.line; g.lineWidth = 3.6; g.stroke(); g.strokeStyle = '#ffd257'; g.lineWidth = 1.7; g.stroke(); }
  }

  if (!sleep) amulet(g, o.gem, ...(walk ? [[6, -33], [19, -20], [24, -32]] : [[-3, -37], [10, -24], [15, -37]]), t);

  // ---- head ----
  g.save(); g.translate(hx + 1, hy - 2); g.scale(A.head, A.head); g.rotate(sleep ? .14 : sad * .24 + Math.sin(t * .9) * .035 - (o.mouth || 0) * .1); g.lineWidth = 2.3 / Math.sqrt(A.s * A.head); const W = g.lineWidth, flick = Math.sin(t * .8) > .93 ? Math.sin(t * 22) * .12 : 0, droop = sad * .7 + (sleep ? .5 : 0), m = o.mouth || 0;
  const ear = (x, far) => {
    g.save(); g.translate(x, hare || baku ? -7 : -6);
    if (hare) { g.rotate(-.32 - (far ? -.3 : 0) - droop * 1.3 + flick - bound * .5); const l = 24 + age * 2; g.beginPath(); g.moveTo(-3, 1); g.bezierCurveTo(-7.5, -l * .5, -5, -l, 0, -l - 1); g.bezierCurveTo(5, -l, 6.5, -l * .5, 3, 1); g.closePath(); blob(g, far ? c.lo : c.mid, c.line); if (!far) { g.beginPath(); g.ellipse(0, -l * .52, 2.4, l * .36, 0, 0, TAU); g.fillStyle = c.mane2; g.fill(); } }
    else if (baku) { g.rotate(-.3 - droop * .5 + flick); g.beginPath(); g.ellipse(-2, -4, 5.6, 6.4, -.2, 0, TAU); blob(g, far ? c.lo : c.mid, c.line); if (!far) oval(g, -1.6, -3.6, 3, 3.8, c.mane, -.2); }
    else { const l = fox ? 19 : 15, w = fox ? 7 : 6; g.rotate((far ? .22 : -.2) - droop + flick); g.beginPath(); g.moveTo(-w, 2); g.quadraticCurveTo(-w * .8, -l * .6, -1, -l); g.quadraticCurveTo(w * .8, -l * .5, w, 2); g.closePath(); blob(g, far ? c.lo : c.mid, c.line); if (!far) { g.beginPath(); g.moveTo(-w * .5, 1); g.quadraticCurveTo(-w * .4, -l * .4, -.8, -l * .7); g.quadraticCurveTo(w * .45, -l * .3, w * .55, 1); g.closePath(); g.fillStyle = c.mane2; g.fill(); } if (fox) { g.save(); g.beginPath(); g.moveTo(-w, 2); g.quadraticCurveTo(-w * .8, -l * .6, -1, -l); g.quadraticCurveTo(w * .8, -l * .5, w, 2); g.clip(); g.fillStyle = c.sock; g.fillRect(-9, -l - 1, 18, 6.5); g.restore(); } }
    g.restore();
  };
  const antler = far => { if (!hare || !age && far) return; const k = [.42, .72, 1][age], p = () => { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(7, -7, 5, -20); g.moveTo(4.4, -7); g.quadraticCurveTo(11, -8, 12.5, -14); g.moveTo(6, -13); g.quadraticCurveTo(1, -15, 0, -20); g.stroke(); }; g.save(); g.translate(far ? 6 : 2, -8); g.scale(k, k); g.lineCap = 'round'; g.lineWidth = 5.4; g.strokeStyle = c.line; p(); g.lineWidth = 2.8; g.strokeStyle = far ? '#a77b4c' : '#e6c088'; p(); g.restore(); g.lineWidth = W; };
  ear(fox || wolf ? 5 : 2.5, true); antler(true); if (!baku) ear(hare ? -3 : -4.5, false);
  if (wolf || fox) for (const [a, l] of [[2.6, 11], [2.1, 11]]) tuft(g, -4, 2, a, l + (wolf ? 2 : 0), 4, c.mane, c.line); // cheeks
  if (m > .15 && !baku) { g.beginPath(); g.moveTo(5, 4); g.lineTo(16, 5 + m * 3); g.quadraticCurveTo(13, 8 + m * 4, 5, 8); g.closePath(); blob(g, '#7a1f3a', c.line); oval(g, 10, 7 + m * 2, 3, 1.4, '#ff8fa0'); }
  g.beginPath();
  if (fox) { g.moveTo(-10, -1); g.bezierCurveTo(-10, -12, 5, -13, 9, -6); g.bezierCurveTo(13, -2, 18, 0, 21, 2.6); g.bezierCurveTo(20, 6 - m, 12, 7 - m, 7, 7.4); g.bezierCurveTo(-1, 10, -10, 8, -10, -1); }
  else if (wolf) { g.moveTo(-10, -1); g.bezierCurveTo(-10, -12, 5, -13, 9, -6.5); g.bezierCurveTo(13, -5, 20, -4, 21, 0); g.bezierCurveTo(21.5, 5 - m, 14, 7 - m, 8, 8); g.bezierCurveTo(-1, 10, -10, 8, -10, -1); }
  else if (hare) { g.moveTo(-9, 0); g.bezierCurveTo(-9, -11, 5, -12, 10, -5); g.bezierCurveTo(15, -3, 17, 2, 14, 5 - m); g.bezierCurveTo(10, 9, 5, 8, 0, 8.5); g.bezierCurveTo(-7, 8.5, -9, 6, -9, 0); }
  else { g.moveTo(-11, 0); g.bezierCurveTo(-11, -13, 9, -14, 12, -4); g.bezierCurveTo(14, 2, 13, 9, 5, 10); g.bezierCurveTo(-5, 11, -11, 8, -11, 0); }
  g.closePath(); blob(g, shade(g, -12, 9, c.hi, c.hi, c.mid), c.line);
  if (!baku) { g.save(); g.clip(); marks(g, c, o.genes, -9, -11, 14, 10); g.fillStyle = c.belly; g.beginPath(); if (hare) g.ellipse(12, 5, 6.5, 5.4, 0, 0, TAU); else { g.moveTo(24, 1); g.quadraticCurveTo(12, 1, 6, 4); g.quadraticCurveTo(0, 3, -4, 6); g.lineTo(-6, 14); g.lineTo(24, 14); } g.fill(); if (fox) { oval(g, 5, -7.4, 1.6, 1, c.belly, -.4); g.fillStyle = '#d63a3a'; for (const a of [0, 3]) { g.beginPath(); g.ellipse(-5 + a * .6, 1 + a, 3, .9, .3, 0, TAU); g.fill(); } } g.restore(); }
  if (baku) { // a soft trunk that curls up when it eats, and little tusks
    const w = Math.sin(t * 1.6) * 1.6, up = m * 11 + show * 8 + (sleep ? 7 : 0); tuft(g, 8, 7, 1.15, 6, 1.9, '#fffaf0', c.line); g.lineWidth = W; tube(g, [[8, 1], [19, 1], [18 + w, 14 - up], [25 + w, 15 - up * 1.4]], 6, 3.2, shade(g, -4, 14, c.hi, c.hi, c.mid), c.line); oval(g, 25 + w, 15 - up * 1.4, 2, 2.4, c.nose, .2); oval(g, 6, 0, 5, 5.4, c.hi);
    g.strokeStyle = c.lo; g.lineWidth = 1; for (const [x, y] of [[14, 3], [16.6, 6], [17.4, 9.4]]) { g.beginPath(); g.moveTo(x - 2.6, y + 1.6 - up * (y / 14) * .8); g.lineTo(x + 2.4, y - 1 - up * (y / 14) * .8); g.stroke(); } g.save(); g.translate(-2, -9); for (const a of [-2.5, -1.9, -1.3]) tuft(g, 0, 0, a, 9, 2.8, a === -1.9 ? c.mane2 : c.mane, c.line); g.restore();
  } else {
    const n = hare ? [14.6, 0] : fox ? [20, 2] : [20, -1.4]; oval(g, n[0], n[1], hare ? 1.9 : 2.7, hare ? 1.5 : 2.1, c.nose); oval(g, n[0] - .7, n[1] - .7, .8, .5, '#ffffffaa');
    g.strokeStyle = c.line; g.lineCap = 'round'; g.lineWidth = 1.2; g.beginPath(); if (sad) { g.moveTo(n[0] - 7, 6); g.quadraticCurveTo(n[0] - 4, 3.6, n[0] - 1.4, 4.6); } else { g.moveTo(n[0] - 8.5, 4.2); g.quadraticCurveTo(n[0] - 4.6, 7, n[0] - .6, n[1] + 2.2); } g.stroke(); if (hare) { g.fillStyle = '#fff'; g.fillRect(n[0] - 2.4, 4.6, 2.2, 2.6); g.strokeStyle = c.line; g.lineWidth = .7; g.strokeRect(n[0] - 2.4, 4.6, 2.2, 2.6); }
  }
  g.lineWidth = W; antler(false); if (baku) ear(-5, false);
  eye(g, c, baku ? 3.4 : 4, baku ? -2.4 : -2, wolf ? 3.5 : 4, t, o, c.hi); if (!sad) { g.globalAlpha = .5; oval(g, baku ? 1 : 5, 4, 2.5, 1.3, '#ff7f8f'); g.globalAlpha = 1; } g.restore();
  if (sleep && !hare && !baku) tail();
}
