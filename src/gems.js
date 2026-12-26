// Draws amulets: a chain, a setting and one of five jewels. Higher levels are larger, and finer.
import { JEWELS } from './creatures.js';
const TAU = Math.PI * 2, METAL = [['#d98b52', '#7a3f22'], ['#dfe6f2', '#6d7690'], ['#ffd45c', '#8a5a14']]; // bronze, silver, gold
const SHAPE = {
  sun: g => { for (let i = 0; i < 16; i++) { const a = i * TAU / 16 - TAU / 4, r = i % 2 ? .74 : 1.06; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } },
  home: g => { for (let i = 0; i < 6; i++) { const a = i * TAU / 6; g.lineTo(Math.cos(a), Math.sin(a)); } },
  rose: g => { g.moveTo(0, 1.05); g.bezierCurveTo(-1.5, .1, -1.15, -1, -.5, -.95); g.quadraticCurveTo(-.1, -.92, 0, -.5); g.quadraticCurveTo(.1, -.92, .5, -.95); g.bezierCurveTo(1.15, -1, 1.5, .1, 0, 1.05); },
  pearl: g => g.arc(0, 0, .95, 0, TAU),
  spring: g => { g.moveTo(0, -1.2); g.bezierCurveTo(.5, -.45, .95, 0, .85, .45); g.bezierCurveTo(.7, 1.15, -.7, 1.15, -.85, .45); g.bezierCurveTo(-.95, 0, -.5, -.45, 0, -1.2); },
};
export function gem(g, { kind, level }, r, t = 0) { // centred on (0, 0)
  const [metal, dark] = METAL[level - 1], color = JEWELS[kind].color, path = k => { g.save(); g.scale(r * k, r * k); g.beginPath(); SHAPE[kind](g); g.closePath(); g.restore(); };
  g.save(); g.lineJoin = 'round'; path(1.36); g.fillStyle = metal; g.strokeStyle = dark; g.lineWidth = r * .28; g.stroke(); g.fill(); path(1);
  const f = g.createRadialGradient(-r * .4, -r * .5, r * .1, 0, 0, r * 1.3); f.addColorStop(0, '#fff'); f.addColorStop(.3, color); f.addColorStop(1, dark); g.fillStyle = color; g.fill(); g.globalAlpha = .75; g.fillStyle = f; g.fill(); g.globalAlpha = 1;
  g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(-r * .32, -r * .36, r * .28, r * .16, -.7, 0, TAU); g.fill();
  if (level > 1) { const q = Math.max(0, Math.sin(t * 1.7)) ** 6 * r * (level > 2 ? 1.7 : 1.1); if (q > .3) { g.translate(r * .45, -r * .5); g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8, w = i % 2 ? q * .2 : q; g.lineTo(Math.cos(a) * w, Math.sin(a) * w); } g.fill(); } } g.restore();
}
// Around a neck: the chain runs from a, down to the jewel at p, and up to b
export function amulet(g, worn, a, p, b, t) {
  if (!worn) return; const [metal, dark] = METAL[worn.level - 1], r = [3.7, 4.4, 5.2][worn.level - 1], [x, y] = [p[0] + Math.sin(t * 1.3) * .5, p[1]]; g.save(); g.lineCap = 'round';
  for (const [w, c] of [[3.2, dark], [1.6, metal]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(a[0] + (x - a[0]) * .35, y - 1, x, y - r * .8); g.quadraticCurveTo(b[0] - (b[0] - x) * .25, y - 2, ...b); g.stroke(); }
  g.translate(x, y + r * .3); gem(g, worn, r, t); g.restore();
}
