// Finishing touches for the land and sky, made once and reused: soft borders, moving water light, cloud shadows and stars.
import { rng } from './sim.js';
import { HW, HH, TW, TH, OX, OY, tile, pic, lift } from './art.js';
const TAU = Math.PI * 2, kept = {};
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const keep = (key, make) => kept[key] ||= make();
// Smooth noise that repeats every n steps
const soft = (seed, n) => { const r = rng(seed), v = Array.from({ length: n * n }, r), at = (x, y) => v[((y % n + n) % n) * n + (x % n + n) % n], e = k => k * k * (3 - 2 * k); return (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = e(x - i), b = e(y - j); return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b; }; };

// ---- where one kind of land meets another ----
// The lusher land creeps over the edge of the barer one, in an uneven fringe
const LUSH = ['dune', 'frostfield', 'heath', 'meadow', 'snowywood', 'jungle'];
export const SIDES = [[-1, 0], [1, 0], [0, -1], [0, 1]];
export const creeps = (over, onto) => LUSH.indexOf(onto) >= 0 && LUSH.indexOf(over) > LUSH.indexOf(onto);
function fringe(land, side, v) {
  return keep(['fringe', land, side, v].join(), () => {
    const K = 3, c = canvas(TW * K, TH * K), g = c.getContext('2d', { willReadFrequently: true }); tile(g, land, 0, true, 0, 0, TW * K, TH * K); const d = g.getImageData(0, 0, c.width, c.height), n = soft(v * 17 + side + 3, 9), fine = soft(v * 5 + side + 40, 23), [dx, dy] = SIDES[side];
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
      const i = (y * c.width + x) * 4 + 3; if (!d.data[i]) continue; const a = ((x + .5) / K - OX) / HW, b = ((y + .5) / K - OY + lift(land)) / HH, u = (a + b) / 2, w = (b - a) / 2; if (Math.abs(u) > .515 || Math.abs(w) > .515) { d.data[i] = 0; continue; }
      const far = .5 - (dx ? u * dx : w * dy), along = dx ? w : u, reach = .035 + .17 * n(along * 5 + 9, far * 4) * Math.min(1, (.56 - Math.abs(along)) * 5) + .05 * fine(along * 15 + 9, far * 15), k = Math.max(0, Math.min(1, (reach - far) / .05)); d.data[i] *= k;
    }
    g.putImageData(d, 0, 0); return c;
  });
}
export function border(g, over, side, v, px, py) { if (pic('land')) g.drawImage(fringe(over, side, v % 3), px - OX, py - OY, TW, TH); }

// ---- water ----
const net = () => keep('net', () => { // the bright, wandering lines that sunlight makes in shallow water; repeats without a seam
  const N = 192, c = canvas(N, N), g = c.getContext('2d'), d = g.createImageData(N, N), r = rng(9), P = Array.from({ length: 26 }, () => [r() * N, r() * N]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let a = 1e9, b = 1e9; for (const [p, q] of P) { let u = Math.abs(x - p), w = Math.abs(y - q); u = Math.min(u, N - u); w = Math.min(w, N - w); const e = Math.hypot(u, w); if (e < a) { b = a; a = e; } else if (e < b) b = e; } const k = Math.max(0, 1 - (b - a) / 7), i = (y * N + x) * 4; d.data[i] = 235; d.data[i + 1] = 253; d.data[i + 2] = d.data[i + 3] = 255; d.data[i + 3] = 255 * k * k * .9; }
  g.putImageData(d, 0, 0); return c;
});
const diamond = (g, px, cy, k = 1) => { g.beginPath(); g.moveTo(px, cy - HH * k); g.lineTo(px + HW * k, cy); g.lineTo(px, cy + HH * k); g.lineTo(px - HW * k, cy); g.closePath(); };
// Sunlight moving over one water tile
export function ripple(g, px, cy, t, pale) {
  g.save(); diamond(g, px, cy); if (!pale) { g.fillStyle = '#3fa9e6'; g.fill(); } diamond(g, px, cy, 1.012);
  const p = kept.shine ||= g.createPattern(net(), 'repeat'); if (p.setTransform) for (const [k, sx, sy, a] of [[.36, 5, 2.4, .5], [.55, -3.6, 3, .32]]) { p.setTransform(new DOMMatrix([k, k * .5, -k, k * .5, sx * t + Math.sin(t * .5) * 3, sy * t])); g.globalAlpha = a * (pale ? .5 : 1); g.fillStyle = p; g.fill(); }
  g.restore();
}
// Shallows and foam along the edge towards (dx, dy), where the land behind stands above the water
export function shore(g, px, cy, sx, t, seed) {
  const ax = px, ay = cy - HH, bx = px + sx * HW, by = cy, l = g.createLinearGradient(px + sx * HW / 2, cy - HH / 2, px + sx * (HW / 2 - 7), cy - HH / 2 + 14); l.addColorStop(0, 'rgba(190,255,240,.75)'); l.addColorStop(1, 'rgba(150,240,235,0)');
  g.save(); diamond(g, px, cy); g.clip(); g.fillStyle = l; g.fillRect(px - HW, cy - HH, HW * 2, HH * 2); g.lineCap = 'butt';
  for (const [off, w, a] of [[1.6, 2.6, .85], [6 + Math.sin(t * .9 + seed) * 1.6, 1.1, .4]]) { g.strokeStyle = '#fff'; g.globalAlpha = a; g.lineWidth = w; g.beginPath(); for (let i = -1; i <= 9; i++) { const k = i / 8, q = off + Math.sin((ax + (bx - ax) * k) * .42 + t * 1.5) * .8 * (off > 3 ? 1.3 : 1), x = ax + (bx - ax) * k, y = ay + (by - ay) * k + q; i < 0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); }
  g.restore();
}

// ---- light over the whole island ----
export function daylight(g, size, t) { // warm from the sun's side, cool on the other, with cloud shadows drifting across
  const R = size * HW, cy = (size - 1) * HH; g.save(); g.beginPath(); g.moveTo(0, -HH); g.lineTo(R, cy); g.lineTo(0, cy + size * HH); g.lineTo(-R, cy); g.closePath(); g.clip();
  const l = g.createLinearGradient(-R, cy + 40, R, cy - 40); l.addColorStop(0, 'rgba(255,200,120,.26)'); l.addColorStop(.45, 'rgba(255,214,170,.08)'); l.addColorStop(1, 'rgba(92,60,170,.10)'); g.globalCompositeOperation = 'soft-light'; g.fillStyle = l; g.fillRect(-R, -HH, R * 2, size * HH * 2);
  g.globalCompositeOperation = 'source-over'; const c = shade(), W = 300, span = R * 2 + W * 2; for (const [i, k] of [[0, .9], [1, 1.25], [2, .7]]) { const x = (t * 7 + i * span / 3 + i * i * 60) % span - R - W, y = cy + (i - 1) * size * 7; g.globalAlpha = .13; g.drawImage(c, x, y - W * k / 4, W * k, W * k / 2); } g.restore();
}
const shade = () => keep('shade', () => { const c = canvas(160, 80), g = c.getContext('2d'), d = g.createImageData(160, 80), n = soft(4, 6), m = soft(8, 14); for (let y = 0; y < 80; y++) for (let x = 0; x < 160; x++) { const e = 1 - Math.hypot((x - 80) / 80, (y - 40) / 40), k = Math.max(0, Math.min(1, (e * 1.5 + n(x / 30, y / 16) * .8 + m(x / 12, y / 7) * .3 - .75) * 1.8)) * Math.min(1, Math.max(0, e * 4)), i = (y * 160 + x) * 4; d.data[i] = 34; d.data[i + 1] = 16; d.data[i + 2] = 84; d.data[i + 3] = 255 * k; } g.putImageData(d, 0, 0); return c; });
export function stars(g, w, h, t) { const l = kept.stars ||= (() => { const r = rng(21); return Array.from({ length: 46 }, () => [r(), r() ** 1.6 * .4, .5 + r() * 1.1, r() * TAU]); })(); g.fillStyle = '#fff'; for (const [x, y, q, f] of l) { g.globalAlpha = (.75 - y * 1.7) * (.6 + .4 * Math.sin(t * 1.3 + f)); if (g.globalAlpha <= 0) continue; g.beginPath(); g.arc(x * w, y * h, q, 0, TAU); g.fill(); } g.globalAlpha = 1; }
