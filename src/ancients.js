// Draws the three Ancients, who are too big for any tile and live around the island: beneath it, about it, and behind it.
// Everything here is in units where the island is 720 wide, with (0, 0) at its middle. Scaled to the real island by the caller.
import { blob, tube, shade, oval, halo, fine } from './art.js';
const TAU = Math.PI * 2, mixAt = (a, b, k) => a + (b - a) * k;
// Each is painted on its own canvas now and then, not every frame, because they are large
const sheets = {};
function sheet(g, name, [x, y, w, h], beat, draw) {
  const s = sheets[name] ||= { c: document.createElement('canvas'), n: 0, late: Object.keys(sheets).length }, k = 1.35; if (s.c.width !== Math.ceil(w * k)) { s.c.width = Math.ceil(w * k); s.c.height = Math.ceil(h * k); s.n = 0; }
  if (!fine.on) beat *= 2; if (!s.n || (s.n + s.late) % beat === 0) { const q = s.c.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, s.c.width, s.c.height); q.setTransform(k, 0, 0, k, -x * k, -y * k); q.lineJoin = q.lineCap = 'round'; draw(q); } s.n++; g.drawImage(s.c, x, y, w, h);
}
const eye = (g, x, y, r, color, line, lid) => { // lid: 0 open, 1 shut
  if (lid > .8) { g.strokeStyle = line; g.lineWidth = r * .3; g.beginPath(); g.arc(x, y - r * .2, r * .8, .25, Math.PI - .25); g.stroke(); return; }
  oval(g, x, y, r * 1.12, r * 1.2, line); oval(g, x, y, r * .92, r, color); oval(g, x - r * .08, y + r * .05, r * .5, r * .66, '#1a1030'); oval(g, x - r * .34, y - r * .38, r * .27, r * .3, '#fff'); oval(g, x + r * .28, y + r * .4, r * .13, r * .15, '#ffffffb0');
};
const blink = (t, n) => (t + n) % 5.3 < .16 ? 1 : 0;

// ---- the World Turtle ----
const T = { hi: '#8fd3b0', mid: '#4a9d86', lo: '#2a6a68', line: '#123a40', shell: '#a8854e', shellHi: '#dcbf7c', shellLo: '#5e4630', shellLine: '#2e2018', moss: '#7fb84e' };
function flipper(g, x, y, a, l, w, near) {
  g.save(); g.translate(x, y); g.rotate(a); g.lineWidth = 6; g.beginPath(); g.moveTo(-6, -w * .5); g.bezierCurveTo(l * .35, -w * .9, l * .85, -w * .5, l, w * .25); g.bezierCurveTo(l * .7, w * .62, l * .3, w * .8, -6, w * .55); g.closePath(); const f = g.createLinearGradient(0, -w, 0, w); f.addColorStop(0, near ? T.hi : T.mid); f.addColorStop(1, near ? T.mid : T.lo); blob(g, f, T.line); g.save(); g.clip();
  g.strokeStyle = T.line + '55'; g.lineWidth = 2.5; g.fillStyle = near ? '#b6ecd055' : '#8fd3b033'; for (let i = 0; i < 9; i++) { const u = .12 + i * .1, v = (i % 3 - 1) * .3; g.beginPath(); for (let j = 0; j < 6; j++) { const q = j * TAU / 6, r = w * (.2 - i * .008); g.lineTo(l * u + Math.cos(q) * r, w * v + Math.sin(q) * r * .85); } g.closePath(); g.fill(); g.stroke(); } g.restore(); g.restore();
}
const TB = [-420, 120, 840, 350];
export function turtleBack(g, t) {
  sheet(g, 'turtleB', TB, 3, g => {
    const swim = Math.sin(t * .8), nod = Math.sin(t * .5) * 5; flipper(g, 215, 250, -.28 + swim * .14, 165, 62); flipper(g, -205, 255, Math.PI + .5 - swim * .14, 130, 56);
    g.lineWidth = 6; tube(g, [[245, 262], [320, 276], [352, 262 + swim * 5]], 20, 4, T.mid, T.line);
    // neck and head, turned to look up at the island
    const hx = -318, hy = 238 + nod; tube(g, [[-190, 270], [-262, 288], [hx + 14, hy + 10]], 46, 36, shade(g, 210, 320, T.hi, T.mid, T.lo), T.line); g.save(); g.translate(hx, hy); g.rotate(.05 + swim * .02); g.lineWidth = 6;
    g.beginPath(); g.moveTo(44, 12); g.bezierCurveTo(46, -36, 4, -54, -32, -42); g.bezierCurveTo(-58, -33, -76, -8, -74, 10); g.bezierCurveTo(-73, 24, -58, 28, -46, 28); g.bezierCurveTo(-22, 44, 38, 46, 44, 12); g.closePath(); blob(g, shade(g, -50, 44, T.hi, T.mid, T.lo), T.line);
    g.save(); g.clip(); oval(g, -40, 32, 52, 15, '#e9f7d6', .1); g.fillStyle = '#b6ecd066'; g.strokeStyle = T.line + '44'; g.lineWidth = 2; for (const [x, y, r] of [[14, -28, 13], [32, -10, 11], [-6, -38, 9], [20, 4, 9]]) { g.beginPath(); for (let j = 0; j < 6; j++) { const q = j * TAU / 6 + .3; g.lineTo(x + Math.cos(q) * r, y + Math.sin(q) * r * .85); } g.closePath(); g.fill(); g.stroke(); } g.restore();
    g.strokeStyle = T.line; g.lineWidth = 4; g.beginPath(); g.moveTo(-72, 13); g.quadraticCurveTo(-44, 24, -10, 11); g.stroke(); oval(g, -67, -4, 2.6, 2, T.line); eye(g, -30, -12, 11.5, '#ffd76a', T.line, blink(t, 1)); g.strokeStyle = T.line; g.lineWidth = 4.5; g.beginPath(); g.moveTo(-45, -30); g.quadraticCurveTo(-30, -36, -15, -27); g.stroke();
    g.strokeStyle = '#e9f7d6'; g.lineWidth = 3.4; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-44 + i * 11, 34); g.quadraticCurveTo(-48 + i * 11, 46, -42 + i * 11 + Math.sin(t + i) * 4, 56 + (i % 2) * 9); g.stroke(); } g.restore(); // an old one's beard
    g.lineWidth = 7; g.beginPath(); g.ellipse(0, 222, 284, 74, 0, 0, TAU); blob(g, shade(g, 150, 296, T.shell, T.shellLo, '#3a2a20'), T.shellLine); oval(g, 0, 224, 256, 58, '#27402f'); oval(g, 0, 232, 236, 46, '#3f6a3c');
  });
}
export function turtleFront(g, t) {
  sheet(g, 'turtleF', TB, 3, g => {
    const swim = Math.sin(t * .8 + .6); g.lineWidth = 7; const rim = () => { g.beginPath(); g.moveTo(-286, 216); g.bezierCurveTo(-170, 296, 170, 296, 286, 216); g.bezierCurveTo(296, 262, 190, 384, 0, 388); g.bezierCurveTo(-190, 384, -296, 262, -286, 216); g.closePath(); };
    rim(); blob(g, shade(g, 220, 390, T.shellHi, T.shell, T.shellLo), T.shellLine); g.save(); rim(); g.clip(); g.lineWidth = 5;
    for (let r = 0; r < 2; r++) for (let i = -3; i <= 3; i++) { const u = (i + (r ? .5 : 0)) * 84, bend = 1 - (u / 330) ** 2, y = (r ? 342 : 298) - (1 - bend) * (r ? 62 : 46), w = 38 * (.55 + bend * .45), h = r ? 24 : 27; g.beginPath(); for (let j = 0; j < 6; j++) { const q = j * TAU / 6; g.lineTo(u + Math.cos(q) * w, y + Math.sin(q) * h); } g.closePath(); blob(g, shade(g, y - h, y + h, T.shellHi, T.shell, '#7a5c38'), T.shellLine + ''); const q = .35 + .3 * Math.sin(t * 1.1 + i + r * 2); g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = q; g.drawImage(halo('#7fffd0'), u - 26, y - 22, 52, 44); g.restore(); g.strokeStyle = '#a5ffe0'; g.globalAlpha = .4 + q * .7; g.lineWidth = 2.6; g.beginPath(); for (let k = 0; k <= 16; k++) { const a = k * .55, z = 1.2 + k * .62; g.lineTo(u + Math.cos(a) * z, y + Math.sin(a) * z * .8); } g.stroke(); g.globalAlpha = 1; g.lineWidth = 5; } g.restore();
    g.fillStyle = T.moss; g.strokeStyle = '#3c6a2c'; g.lineWidth = 3; for (let i = 0; i < 15; i++) { const k = i / 14, x = mixAt(-276, 276, k), y = 219 + Math.sin(k * Math.PI) * 58, r = 9 + (i * 7 % 5) * 1.6; g.beginPath(); g.ellipse(x, y, r * 1.5, r * .8, 0, 0, TAU); g.fill(); if (i % 2) { g.beginPath(); g.moveTo(x, y + 4); g.quadraticCurveTo(x + 3, y + 18, x + Math.sin(t + i) * 3, y + 20 + r); g.stroke(); } }
    flipper(g, 172, 322, .52 + swim * .2, 190, 78, true); g.save(); g.scale(-1, 1); flipper(g, 172, 322, .52 + swim * .2, 190, 78, true); g.restore();
  });
}

// ---- the Sky Serpent ----
const S = { hi: '#d5e6ff', mid: '#7fa2ec', lo: '#4a58b8', belly: '#fff0cf', line: '#20204f', fin: '#ffc45c', fin2: '#ff8f7a', mane: '#fff2d0', horn: '#ffdf8a' };
// Along its body from the tip of the tail (0) to behind the head (1): where it is, and how thick
function coil(k, t) {
  const wave = Math.sin(k * 15 - t * 1.3) * 6 * Math.min(1, k * 4), r = 7 + 23 * Math.min(1, k * 2.3) - Math.max(0, k - .86) * 28;
  if (k < .74) { const a = .5 + k / .74 * (TAU - 1.05); return [Math.cos(a) * 366, 100 + Math.sin(a) * 140 + wave, r, a]; }
  const q = (k - .74) / .26, p = [[312, 27], [402, 70], [430, -196], [268, -186]], u = 1 - q, b = i => u ** 3 * p[0][i] + 3 * u * u * q * p[1][i] + 3 * u * q * q * p[2][i] + q ** 3 * p[3][i]; return [b(0) + Math.sin(t * .7) * 5 * q, b(1) + Math.sin(t * .9) * 4 * q, r, 9];
}
function body(g, t, from, to) {
  const n = Math.round((to - from) * 190), P = Array.from({ length: n + 1 }, (_, i) => { const k = from + (to - from) * i / n; return [...coil(k, t), k]; });
  P.forEach(([x, y, r, , k], i) => { if (i % 5 || r < 13 || i > n - 2) return; const [a, b] = P[i + 1], d = Math.atan2(b - y, a - x), up = Math.cos(d) > 0 ? -1 : 1, s = Math.sin(t * 2 + k * 40) * .16; g.save(); g.translate(x, y); g.rotate(d + up * Math.PI / 2 + s); g.lineWidth = 3.4; g.beginPath(); g.moveTo(r * .7, -r * .55); g.quadraticCurveTo(r * 1.7, -r * .5, r * 1.95, r * .1); g.quadraticCurveTo(r * 1.4, r * .3, r * .7, r * .55); g.closePath(); g.strokeStyle = S.line; g.stroke(); g.fillStyle = i % 10 ? S.fin2 : S.fin; g.fill(); g.restore(); });
  g.fillStyle = S.line; P.forEach(([x, y, r], i) => { if (!from && i > n - 5) return; g.beginPath(); g.arc(x, y, r + 3, 0, TAU); g.fill(); });
  for (const [x, y, r] of P) { const f = g.createLinearGradient(x, y - r, x, y + r); f.addColorStop(0, S.hi); f.addColorStop(.45, S.mid); f.addColorStop(1, S.lo); g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  P.forEach(([x, y, r], i) => { if (i % 4 || i > n - 2) return; const [a, b] = P[i + 1], d = Math.atan2(b - y, a - x); g.save(); g.translate(x, y); g.rotate(d); g.strokeStyle = S.line + '50'; g.lineWidth = 2; g.beginPath(); g.arc(-r * .35, 0, r * .84, -1.05, 1.05); g.stroke(); if (i % 8 === 0) { g.fillStyle = '#ffffff66'; g.beginPath(); g.ellipse(0, (Math.cos(d) > 0 ? -1 : 1) * r * .45, r * .34, r * .15, 0, 0, TAU); g.fill(); } g.restore(); });
}
const SB = [-424, -300, 848, 580];
export function serpentBack(g, t) {
  sheet(g, 'serpentB', SB, 3, g => {
    body(g, t, .355, 1); const [x, y] = coil(1, t), sway = Math.sin(t * .8) * .04; g.save(); g.translate(x - 4, y + 2); g.rotate(sway);
    g.lineWidth = 4.5; for (let i = 0; i < 9; i++) { const a = -2.0 + i * .33 + Math.sin(t * 1.5 + i) * .07, l = 74 - Math.abs(i - 3) * 6; g.save(); g.translate(22, -2); g.rotate(a + .5); g.beginPath(); g.moveTo(0, -10); g.bezierCurveTo(l * .4, -20, l * .8, -9, l, 4); g.bezierCurveTo(l * .7, 5, l * .4, 14, 0, 10); g.closePath(); blob(g, i % 2 ? S.fin : S.mane, S.line); g.restore(); }
    for (const [dx, f] of [[12, S.fin], [-4, S.horn]]) { g.save(); g.translate(dx, -28); g.strokeStyle = S.line; const h = () => { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(12, -34, 44, -52); g.moveTo(12, -24); g.quadraticCurveTo(10, -44, 22, -58); g.stroke(); }; g.lineWidth = 15; h(); g.lineWidth = 8; g.strokeStyle = f; h(); g.restore(); }
    g.lineWidth = 5.5; g.beginPath(); g.moveTo(36, 8); g.bezierCurveTo(40, -34, 4, -44, -26, -34); g.bezierCurveTo(-54, -26, -88, -16, -92, 4); g.bezierCurveTo(-93, 18, -74, 22, -56, 20); g.bezierCurveTo(-30, 36, 30, 40, 36, 8); g.closePath(); blob(g, shade(g, -42, 36, S.hi, S.mid, S.lo), S.line);
    g.save(); g.clip(); oval(g, -40, 29, 62, 15, S.belly, -.06); g.restore(); g.strokeStyle = S.line; g.lineWidth = 3.6; g.beginPath(); g.moveTo(-90, 8); g.quadraticCurveTo(-56, 19, -18, 8); g.quadraticCurveTo(-10, 5, -6, -1); g.stroke(); oval(g, -80, -5, 4.4, 3, S.line, -.4); eye(g, -26, -12, 10.5, '#6fffe0', S.line, blink(t, 3)); g.lineWidth = 4.5; g.beginPath(); g.moveTo(-42, -27); g.quadraticCurveTo(-26, -33, -10, -23); g.stroke();
    for (const [a, w] of [[S.line, 6.5], [S.fin, 3]]) { g.strokeStyle = a; g.lineWidth = w; for (const u of [0, 1]) { g.beginPath(); g.moveTo(-82 + u * 12, 8); g.bezierCurveTo(-116, 22 + Math.sin(t * 1.4 + u) * 9, -100 + u * 20, 58, -128 + u * 34 + Math.sin(t + u) * 8, 76); g.stroke(); } } g.restore();
  });
}
export function serpentFront(g, t) { sheet(g, 'serpentF', SB, 3, g => body(g, t, 0, .37)); }

// ---- the Roc ----
const R = { hi: '#ffd98a', mid: '#d98f3e', lo: '#8a4a2c', dark: '#4a2434', line: '#331628', tip: '#5a4a9c', tip2: '#3a2f74', belly: '#fff0cc', beak: '#ffc23d' };
const plume = (g, a, l, w, f, tip) => { g.save(); g.rotate(a); g.beginPath(); g.moveTo(0, -w * .4); g.bezierCurveTo(l * .4, -w * .75, l * .85, -w * .6, l, 0); g.bezierCurveTo(l * .85, w * .55, l * .4, w * .6, 0, w * .4); g.closePath(); const c = g.createLinearGradient(0, 0, l, 0); c.addColorStop(0, f); c.addColorStop(.5, f); c.addColorStop(1, tip); blob(g, c, R.line); g.strokeStyle = R.line + '60'; g.lineWidth = 2; g.beginPath(); g.moveTo(l * .12, 0); g.lineTo(l * .88, 0); g.stroke(); g.restore(); };
const RB = [-420, -560, 840, 480];
export function roc(g, t) {
  sheet(g, 'roc', RB, 3, g => {
    const beat = Math.sin(t * 1.15), y0 = -318 - beat * 7; g.save(); g.translate(0, y0); g.lineWidth = 4;
    for (let i = -3; i <= 3; i++) { g.save(); g.translate(i * 9, 58); plume(g, Math.PI / 2 - i * .17, 132 - Math.abs(i) * 11, 28, i % 2 ? R.mid : R.lo, R.tip); g.restore(); }
    for (const s of [-1, 1]) { // wings: long outer feathers, then two rows of covers, then the arm
      g.save(); g.scale(s, 1); g.translate(38, -8); g.rotate(-beat * .13); const arm = k => [k * 236, -Math.sin(k * 2.5) * 74 * (1 + beat * .12)];
      for (let i = 12; i >= 0; i--) { const k = i / 12, [x, y] = arm(k); g.save(); g.translate(x, y); plume(g, 1.42 - k * 1.5 - beat * .06 * k, 106 + 34 * Math.sin(k * 2.9), 30, i % 2 ? R.mid : R.lo, k > .3 ? R.tip2 : R.dark); g.restore(); }
      for (const [n, l, w, f, q] of [[11, 66, 27, R.mid, R.lo], [10, 38, 24, R.hi, R.mid]]) for (let i = n; i >= 0; i--) { const [x, y] = arm(i / n * .97); g.save(); g.translate(x, y); plume(g, 1.42 - i / n * 1.35, l, w, f, q); g.restore(); }
      g.lineWidth = 5; const [ax, ay] = arm(.45), [bx, by] = arm(1); tube(g, [[-8, 6], [ax, ay - 30], [bx, by]], 22, 8, shade(g, -90, 20, R.hi, R.hi, R.mid), R.line); g.lineWidth = 4; g.restore();
    }
    g.lineWidth = 5; g.beginPath(); g.moveTo(0, -56); g.bezierCurveTo(52, -50, 60, 22, 34, 66); g.bezierCurveTo(18, 92, -18, 92, -34, 66); g.bezierCurveTo(-60, 22, -52, -50, 0, -56); g.closePath(); blob(g, shade(g, -56, 90, R.hi, R.mid, R.lo), R.line); g.save(); g.clip(); oval(g, 0, 34, 31, 54, R.belly); g.strokeStyle = R.lo + '88'; g.lineWidth = 3; for (let r = 0; r < 5; r++) for (let i = -2; i <= 2; i++) { g.beginPath(); g.arc(i * 14 + (r % 2) * 7, -4 + r * 17, 7.5, .25, Math.PI - .25); g.stroke(); } g.restore();
    for (const s of [-1, 1]) for (const i of [0, 1, 2]) { g.save(); g.translate(s * 20 + (i - 1) * 8, 84); g.beginPath(); g.moveTo(-4.5, 0); g.quadraticCurveTo(-2, 15, (i - 1) * 3, 19); g.quadraticCurveTo(5, 10, 4.500, 0); g.closePath(); g.lineWidth = 3.4; blob(g, R.beak, R.line); g.restore(); }
    g.translate(0, -70 + beat * 2); g.rotate(Math.sin(t * .45) * .09); g.lineWidth = 4; for (const [a, l] of [[-2.35, 44], [-1.95, 56], [-1.57, 62], [-1.2, 56], [-.8, 44]]) { g.save(); g.translate(0, -14); plume(g, a + Math.sin(t * 1.6 + a) * .05, l, 17, a === -1.57 ? R.beak : R.mid, R.tip); g.restore(); }
    for (const s of [-1, 1]) for (const a of [.5, .85, 1.2]) { g.save(); g.translate(s * 14, 12); g.scale(s, 1); plume(g, a, 40, 15, R.belly, R.hi); g.restore(); }
    g.lineWidth = 5; g.beginPath(); g.ellipse(0, 0, 37, 35, 0, 0, TAU); blob(g, shade(g, -36, 34, R.hi, R.hi, R.mid), R.line); oval(g, 0, 14, 25, 17, R.belly); for (const s of [-1, 1]) { eye(g, s * 15.5, -4, 9, '#ff9d3c', R.line, blink(t, 2)); g.strokeStyle = R.line; g.lineWidth = 5; g.beginPath(); g.moveTo(s * 6, -17); g.quadraticCurveTo(s * 16, -23, s * 27, -17); g.stroke(); }
    g.lineWidth = 4; g.beginPath(); g.moveTo(-11, 5); g.quadraticCurveTo(0, -4, 11, 5); g.quadraticCurveTo(10, 21, 0, 33); g.quadraticCurveTo(-10, 21, -11, 5); g.closePath(); blob(g, shade(g, 0, 33, '#ffe08a', R.beak, '#c9761f'), R.line); g.restore();
  });
}
export const LOOKS = { turtle: { color: '#7fffd0', deep: '#2a6a68', pale: '#bdf0d6' }, serpent: { color: '#9fc0ff', deep: '#4a58b8', pale: '#eaf2ff' }, roc: { color: '#ffc45c', deep: '#8a4a2c', pale: '#fff0cc' } };
// The egg of an Ancient, floating behind the island. p: how far along, from 0 to 1; warm: whether the island suits it now
export function greatEgg(g, kind, t, p, warm, x = 0, glow = 1) {
  const c = LOOKS[kind], y = -268 + Math.sin(t * .8) * 7, q = warm ? .75 + .25 * Math.sin(t * 2.2) : .25; g.save(); g.translate(x, y); g.globalCompositeOperation = 'lighter'; g.globalAlpha = q * .5 * glow; const w = 330 + p * 120; g.drawImage(halo(c.color), -w / 2, -w / 2, w, w); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; if (warm && p > .7) g.rotate(Math.sin(t * 11) * .035 * (p - .7) * 3);
  const path = () => { g.beginPath(); g.moveTo(0, -84); g.bezierCurveTo(44, -84, 66, -8, 64, 24); g.bezierCurveTo(62, 62, 32, 80, 0, 80); g.bezierCurveTo(-32, 80, -62, 62, -64, 24); g.bezierCurveTo(-66, -8, -44, -84, 0, -84); g.closePath(); }, f = g.createRadialGradient(-24, -34, 6, 0, 8, 104); f.addColorStop(0, '#fff'); f.addColorStop(.3, c.pale); f.addColorStop(1, c.deep); path(); g.lineWidth = 5; g.strokeStyle = '#1c1036'; g.stroke(); g.fillStyle = f; g.fill(); g.save(); g.clip();
  g.strokeStyle = c.color; g.lineCap = 'round'; for (const [W, a] of [[9, .3], [3.6, 1]]) { g.lineWidth = W; g.globalAlpha = a * (.35 + q * .65); // old signs that light up from the bottom as it warms
    for (let r = 0; r < 4; r++) for (let i = -2; i <= 2; i++) { const x = i * 29 + (r % 2) * 14, z = 58 - r * 36; if ((80 - z) / 160 > p + .12) continue; g.beginPath(); if ((i + r) % 3 === 0) { for (let k = 0; k <= 14; k++) { const u = k * .6, m = 1 + k * .75; g.lineTo(x + Math.cos(u) * m, z + Math.sin(u) * m); } } else if ((i + r) % 3 === 1 || (i + r) % 3 === -2) { g.moveTo(x - 8, z + 7); g.lineTo(x, z - 8); g.lineTo(x + 8, z + 7); } else { g.arc(x, z, 7, 0, TAU); } g.stroke(); } } g.restore(); g.globalAlpha = .8; oval(g, -25, -42, 11, 19, '#ffffffc0', .5); g.globalAlpha = 1; g.restore();
}
