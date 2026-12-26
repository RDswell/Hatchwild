// Draws the keepsakes earned in the Book. Some hang in the sky, some live on the island. t stands still for calm.
import { HW, HH, halo } from './art.js';
const TAU = Math.PI * 2, kept = {}, keep = (k, f) => kept[k] ||= f();
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return c; };

const rainbow = () => keep('rainbow', () => canvas(600, 310, g => { const c = ['#ff6f7d', '#ffb14d', '#ffe07a', '#8fe08a', '#6fc8ff', '#9a8cff', '#d98cff']; c.forEach((f, i) => { g.strokeStyle = f; g.globalAlpha = .55; g.lineWidth = 8.5; g.beginPath(); g.arc(300, 300, 285 - i * 7.5, Math.PI, TAU); g.stroke(); }); g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; const l = g.createLinearGradient(0, 0, 0, 310); l.addColorStop(0, '#000'); l.addColorStop(.55, 'rgba(0,0,0,.8)'); l.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = l; g.fillRect(0, 0, 600, 310); }));
const curtain = () => keep('curtain', () => canvas(64, 200, g => { const l = g.createLinearGradient(0, 0, 0, 200); for (const [k, c] of [[0, 'rgba(150,120,255,0)'], [.3, 'rgba(120,90,255,.6)'], [.68, 'rgba(30,255,150,1)'], [.9, 'rgba(120,255,190,.7)'], [1, 'rgba(150,255,215,0)']]) l.addColorStop(k, c); g.fillStyle = l; g.fillRect(0, 0, 64, 200); g.globalCompositeOperation = 'destination-in'; const m = g.createLinearGradient(0, 0, 64, 0); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(.5, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = m; g.fillRect(0, 0, 64, 200); }));

// Behind everything, in screen coordinates
export function sky(g, w, h, t, on) {
  g.save();
  if (on.aurora) { g.globalCompositeOperation = 'screen'; for (let b = 0; b < 2; b++) for (let i = 0; i < 16; i++) { const k = i / 15, x = k * (w + 80) - 40, y = h * (.13 + b * .08) + Math.sin(k * 5 + t * .25 + b * 2) * h * .045, H = h * (.2 + .05 * Math.sin(k * 9 - t * .4 + b)); g.globalAlpha = (.42 + .2 * Math.sin(k * 13 + t * .7 + b * 3)) * (b ? .7 : 1); g.drawImage(curtain(), x - w * .09, y - H * .4, w * .18, H); } g.globalCompositeOperation = 'source-over'; }
  if (on.rainbow) { const W = Math.min(w * 1.5, h * 1.05); g.globalAlpha = .95; g.drawImage(rainbow(), w * .56 - W / 2, h * .16, W, W * .52); }
  if (on.signs) { // three pictures in the stars: the turtle, the serpent and the bird
    const draw = (x, y, k, P, L) => { g.save(); g.translate(x, y); g.scale(k, k); g.strokeStyle = '#cfe0ff'; g.globalAlpha = .5; g.lineWidth = 1 / k; g.beginPath(); for (const [a, b] of L) { g.moveTo(...P[a]); g.lineTo(...P[b]); } g.stroke(); P.forEach(([a, b], i) => { const q = 1 + .35 * Math.sin(t * 1.6 + i * 2 + x); g.globalAlpha = .6; g.drawImage(halo('#cfe0ff'), a - 7 / k, b - 7 / k, 14 / k, 14 / k); g.globalAlpha = 1; g.fillStyle = '#fff'; g.beginPath(); g.arc(a, b, 1.7 * q / k, 0, TAU); g.fill(); }); g.restore(); }, k = Math.min(w, h * .6) / 390;
    draw(w * .2, h * .27, k, [[-44, 6], [-24, 0], [-8, -20], [18, -20], [34, 0], [16, 16], [-10, 16], [-22, 32], [28, 30], [46, 4]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 1], [6, 7], [5, 8], [4, 9], [2, 5], [3, 6]]); draw(w * .52, h * .2, k, [[-60, 14], [-40, -4], [-18, 10], [4, -8], [26, 8], [44, -12], [60, -26], [48, -36]], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7]]); draw(w * .8, h * .3, k, [[-56, -20], [-28, -26], [0, -4], [28, -26], [56, -20], [0, 18], [-10, 36], [10, 36], [0, -20]], [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [5, 6], [5, 7], [6, 7], [2, 8]]);
  }
  if (on.comets && t) for (let i = 0; i < 2; i++) { const span = 5.5 + i * 2.7, n = Math.floor(t / span + i * .5), k = (t / span + i * .5) % 1 * span / 1.1; if (k > 1) continue; const r = q => { const v = Math.sin(n * 91.7 + i * 47 + q * 13.1) * 9973; return v - Math.floor(v); }, x = w * (.15 + r(1) * .8) - k * w * .5, y = h * r(2) * .22 + k * h * .16, a = Math.sin(k * Math.PI), l = g.createLinearGradient(x, y, x + 84, y - 48); l.addColorStop(0, '#fff'); l.addColorStop(1, 'rgba(255,240,200,0)'); g.globalAlpha = a; g.strokeStyle = l; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 84, y - 48); g.stroke(); g.drawImage(halo('#fff2c0'), x - 13, y - 13, 26, 26); }
  g.restore();
}
// Strings of little flags along the two far edges, behind everyone. Island coordinates.
export function behind(g, size, t, on) {
  if (!on.pennants) return; const R = size * HW, top = [0, -HH], C = ['#ff6f7d', '#ffd25c', '#6fc8ff', '#8fe08a', '#d98cff'], H = 46; g.save(); g.lineJoin = 'round';
  for (const s of [-1, 1]) {
    const end = [s * R, (size - 1) * HH], at = k => [top[0] + (end[0] - top[0]) * k, top[1] + (end[1] - top[1]) * k], n = Math.max(2, Math.round(size / 3)); let q = 0;
    for (let j = 0; j < n; j++) { const [ax, ay] = at(j / n), [bx, by] = at((j + 1) / n), sag = k => Math.sin(k * Math.PI) * 13, on = k => [ax + (bx - ax) * k, ay + (by - ay) * k - H + sag(k)]; g.strokeStyle = '#fff3dc'; g.lineWidth = 1.2; g.beginPath(); for (let i = 0; i <= 12; i++) g.lineTo(...on(i / 12)); g.stroke();
      const flags = Math.round(Math.hypot(bx - ax, by - ay) / 14); for (let i = 0; i < flags; i++) { const [x, y] = on((i + .5) / flags), wave = Math.sin(t * 3 + q) * 2.2; g.fillStyle = C[q++ % 5]; g.beginPath(); g.moveTo(x - 4.6, y - 1); g.lineTo(x + 4.6, y + 1); g.lineTo(x + wave, y + 11); g.fill(); } }
    for (let j = s < 0 ? 0 : 1; j <= n; j++) { const [x, y] = at(j / n); g.strokeStyle = '#4a2f3c'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - H - 4); g.stroke(); g.strokeStyle = '#c98f5e'; g.lineWidth = 2.2; g.stroke(); g.fillStyle = '#ffd45c'; g.beginPath(); g.arc(x, y - H - 6, 3, 0, TAU); g.fill(); }
  } g.restore();
}
// In the air over the island
export function above(g, size, t, on) {
  const R = size * HW, mid = (size - 1) * HH; g.save();
  if (on.butterflies) for (let i = 0; i < 9; i++) { const u = Math.sin(t * (.11 + i * .013) + i * 2.4), v = Math.sin(t * (.09 + i * .011) + i * 4.1), x = (u - v) * R * .4, y = mid + (u + v) * size * HH * .4 - 24 - Math.sin(t * 1.7 + i) * 7, f = .25 + .75 * Math.abs(Math.sin(t * 9 + i * 1.7)), c = ['#ff9ac2', '#7fd0ff', '#ffd25c', '#c9a0ff'][i % 4]; g.save(); g.globalAlpha = .22; g.fillStyle = '#1c0a3a'; g.beginPath(); g.ellipse(x + 8, y + 24, 4, 1.6, 0, 0, TAU); g.fill(); g.globalAlpha = 1; g.translate(x, y); g.rotate(Math.sin(t * .6 + i * 3) * .5); g.strokeStyle = '#43204f'; g.lineWidth = .9; g.fillStyle = c; for (const s of [-1, 1]) { g.save(); g.scale(s * f, 1); g.beginPath(); g.ellipse(4.2, -2.6, 4.4, 3.7, -.6, 0, TAU); g.fill(); g.stroke(); g.beginPath(); g.ellipse(3.2, 2.8, 3, 2.6, .5, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#ffffffb0'; g.beginPath(); g.arc(4.8, -3, 1.2, 0, TAU); g.fill(); g.fillStyle = c; g.restore(); } g.strokeStyle = '#43204f'; g.lineWidth = 1.7; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -3.6); g.lineTo(0, 4); g.stroke(); g.restore(); }
  g.restore();
}
