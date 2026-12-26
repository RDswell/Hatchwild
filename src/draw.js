// Paints the island, its creatures and the sky. Reads the game but never changes it.
import * as A from './art.js';
import * as G from './sim.js';
import * as E from './ground.js';
import * as Keep from './keepsakes.js';
import * as Old from './ancients.js';
import { CREATURES, JEWELS } from './creatures.js';
const { HW, HH } = A, TAU = Math.PI * 2;
// What comes out when each creature shows off: colours, how it rises or falls, and whether it is bubbles
const SHOW = {
  fire: [['#ffe07a', '#ff9a3a', '#ff5a2a'], -50], frost: [['#fff', '#cfeaff', '#8fd8f7'], 26], water: [['#dffcff', '#8fe9f0', '#fff'], -34, 1], forest: [['#ffb0d0', '#d7f07a', '#fff'], 20],
  phoenix: [['#fff0a0', '#ffb63d', '#ff5f3f'], -70], griffin: [['#fff3dc', '#e9b765', '#fff'], 34], thunderbird: [['#fff7a8', '#ffdf4a', '#a9a6ff'], 0], caladrius: [['#fff', '#fff2c0', '#ffd76a'], -26],
  unicorn: [['#ff9fd0', '#ffe08a', '#a7d8ff'], -10], kelpie: [['#c9fbe6', '#7fe0b0', '#fff'], -34, 1], pegasus: [['#fff', '#cfe3fa', '#ffe08a'], -14], qilin: [['#ffd98a', '#ff9f6a', '#9ff0c8'], 16],
  kitsune: [['#bff4ff', '#6fc8ff', '#fff'], -46], fenrir: [['#fff', '#cfe6ff', '#9fc0ea'], 10], jackalope: [['#ffd98a', '#c9a2e8', '#fff3c4'], 30], baku: [['#e3c9ff', '#ffc4ec', '#fff'], -30, 1],
};
export const iso = (x, y) => [(x - y) * HW, (x + y) * HH];

export class View {
  constructor(canvas) { this.c = canvas; this.g = canvas.getContext('2d'); this.cam = { x: 0, y: 0, z: 1 }; this.bits = []; this.was = []; this.pop = []; this.shift = 0; this.calm = matchMedia('(prefers-reduced-motion:reduce)').matches; this.clouds = Array.from({ length: 8 }, (_, i) => ({ x: (i * .37) % 1, y: .08 + (i * .61) % .9, s: .5 + (i * .43) % .9, v: .6 + (i * .29) % .7 })); this.resize(); }
  resize(most = this.d || 2) { this.d = Math.min(most, devicePixelRatio || 1); this.w = innerWidth; this.h = innerHeight; this.c.width = this.w * this.d; this.c.height = this.h * this.d; this.sky = this.vig = null; }
  // Fit the whole island in the space the panels leave free
  fit(s, top = 120, bottom = 170) {
    const w = s.size * HW * 2 + (Object.keys(s.elders || {}).length ? s.size * 15 + 24 : 24), h = s.size * HH * 2 + 120, room = Math.max(200, this.h - top - bottom);
    this.cam.z = Math.max(.35, Math.min(2.2, this.w / w, room / h)); this.cam.x = 0; this.cam.y = (s.size - 1) * HH - 14 + ((bottom - top) / 2) / this.cam.z;
  }
  toScreen(x, y) { const { cam: c } = this; return [(x - c.x) * c.z + this.w / 2, (y - c.y) * c.z + this.h / 2 - this.shift]; }
  toWorld(px, py) { const { cam: c } = this; return [(px - this.w / 2) / c.z + c.x, (py + this.shift - this.h / 2) / c.z + c.y]; }
  zoomAt(px, py, k) { const [a, b] = this.toWorld(px, py), c = this.cam; c.z = Math.max(.35, Math.min(4, c.z * k)); const [d, e] = this.toWorld(px, py); c.x += a - d; c.y += b - e; }
  bound(s) { const c = this.cam, m = s.size * HW; c.x = Math.max(-m, Math.min(m, c.x)); c.y = Math.max(-80, Math.min(s.size * HH * 2 + 160, c.y)); }
  // Which tile is under a point, allowing for high and low ground
  tileAt(s, px, py) {
    const [wx, wy] = this.toWorld(px, py);
    for (let k = s.size * 2 - 2; k >= 0; k--) for (let x = Math.min(k, s.size - 1); x >= 0 && k - x < s.size; x--) {
      const y = k - x, [ix, iy] = iso(x, y), dx = Math.abs(wx - ix), up = A.lift(G.landAt(s, x, y)), dy = wy - iy + up; if (dx > HW) continue;
      if (dx / HW + Math.abs(dy) / HH <= 1) return { x, y };
      if (up > 0 && dy > 0 && dy <= HH - dx / 2 + up) return { x, y };
    }
    return null;
  }
  at(s, life, n) { const a = life?.of(n); if (a) { const [x, y] = iso(a.x, a.y); return [x, y - a.z, a]; } const [x, y] = iso(n.x, n.y); return [x, y - A.lift(G.landAt(s, n.x, n.y))]; }
  // The dragon under a point, or failing that the nest
  nestAtPoint(s, life, px, py, only) {
    const [wx, wy] = this.toWorld(px, py), hit = (x, y, w, h) => Math.abs(wx - x) < w && wy < y + 9 && wy > y - h, list = [...s.nests].sort((p, q) => this.at(s, life, q)[1] - this.at(s, life, p)[1]);
    return list.find(n => { if (!n.kind) return false; const [x, y, a] = this.at(s, life, n), low = a?.pose === 'sleep' ? .5 : a?.pose === 'swim' ? .7 : 1; return hit(x, y, [18, 27, 38][n.stage], [46, 62, 84][n.stage] * low); })
      || (only ? null : list.find(n => { const [x, y] = iso(n.x, n.y); return hit(x, y - A.lift(G.landAt(s, n.x, n.y)), 17, n.kind ? 6 : 34); })) || null;
  }
  snackAt(s, px, py) { const [wx, wy] = this.toWorld(px, py); return s.snacks.find(k => { const [x, y] = iso(k.x, k.y), up = A.lift(G.landAt(s, k.x, k.y)); return Math.hypot(wx - x, wy - (y - up - 3)) < Math.max(17, 24 / this.cam.z); }); }
  bit(o) { if (this.bits.length < 260 && !this.calm) this.bits.push({ vx: 0, vy: 0, g: 0, life: 1, age: 0, r: 2, ...o }); }
  burst(x, y, color, n = 14, up = 0) { const [a, b] = iso(x, y); for (let i = 0; i < n; i++) { const t = Math.random() * TAU, v = 20 + Math.random() * 50; this.bit({ x: a, y: b - up, vx: Math.cos(t) * v, vy: Math.sin(t) * v * .5 - 40, g: 90, color, life: .5 + Math.random() * .6, r: 1.5 + Math.random() * 2 }); } }
  // Little effects for things dragons do
  fx(e, s) {
    const a = e.a, [x, y0] = iso(a.x, a.y), y = y0 - a.z, tall = [44, 62, 92][a.stage], R = k => (Math.random() - .5) * k;
    if (e.type === 'heart') for (let i = 0; i < 3; i++) this.bit({ x: x + R(26), y: y - tall * .8, vy: -22 - Math.random() * 12, vx: R(16), color: '#ff7fa0', heart: 1, r: 4 + Math.random() * 2, life: 1.5, age: -i * .16 });
    if (e.type === 'pet') { // one big heart over the head, small ones fanning out around it, and a warm glow
      const top = y - tall * .95, tint = ['#ff5f8c', '#ff8fb3', '#ff7a6b', '#ffa3d1', '#d98cff'], big = [5.5, 6.5, 8][a.stage]; this.bit({ x, y: y - tall * .45, glow: 1, color: '#ff9fc0', r: tall * .7, a: .26, life: 1 });
      this.bit({ x: x + R(8), y: top, vy: -24, g: 5, color: '#ff4f7f', heart: 1, r: big + Math.random(), life: 1.9, sway: R(6) });
      for (let i = 0; i < 5; i++) { const c = -Math.PI / 2 + (i - 2) * .5 + R(.25), v = 34 + Math.random() * 14; this.bit({ x: x + Math.cos(c) * tall * .45, y: top + tall * .2, vx: Math.cos(c) * v, vy: Math.sin(c) * v * .8, g: 9, color: tint[i], heart: 1, r: big * (.58 + Math.random() * .28), life: 1.3 + Math.random() * .4, age: -.08 - i * .06, sway: R(6) }); }
      for (let i = 0; i < 6; i++) this.bit({ x: x + R(tall * 1.1), y: y - tall * (.4 + Math.random() * .8), vy: -9, color: i % 2 ? '#fff6d8' : '#ffd1e2', star: 1, r: 3 + Math.random() * 3, life: .8, age: -Math.random() * .6 });
    }
    if (e.type === 'trust') { // a new heart earned: a ring of hearts bursts out behind a large one
      const mid = y - tall * .7; this.bit({ x, y: mid, glow: 1, color: '#ffc0d6', r: tall * 1.1, a: .34, life: 1.1 }); for (let i = 0; i < 14; i++) { const c = i * TAU / 14; this.bit({ x: x + Math.cos(c) * tall * .4, y: mid + Math.sin(c) * tall * .34, vx: Math.cos(c) * 52, vy: Math.sin(c) * 44 - 8, g: 12, color: i % 2 ? '#ff8fb3' : '#ffd1e2', heart: 1, r: i % 2 ? 5 : 3.6, life: 1.4, sway: i }); }
      this.bit({ x, y: y - tall * 1.05, vy: -13, color: '#ff3f74', heart: 1, r: 13, life: 2.4, age: -.12 }); for (let i = 0; i < 12; i++) this.bit({ x: x + R(110), y: mid + R(80), vy: -10, color: '#fff6d8', star: 1, r: 3 + Math.random() * 4, life: .9, age: -Math.random() * .9 });
    }
    if (e.type === 'gift') { const [bx, by] = iso(e.b.x, e.b.y), dx = bx - x; for (let i = 0; i < 7; i++) { const c = ['#ff7fa0', '#ffd24d', '#fff', '#c39bff'][i % 4]; this.bit({ x: x + a.face * 16, y: y - tall * .5, vx: dx * .62 + R(14), vy: -58 + R(16), g: 74, color: c, flower: 1, r: 3 + (i % 3), life: 1.6, age: -i * .12 }); } }
    if (e.type === 'adore') { const [bx] = iso(e.b.x, e.b.y); for (let i = 0; i < 16; i++) this.bit({ x: (x + bx) / 2 + R(50), y: y - tall * .7 + R(24), vy: -26 - Math.random() * 26, vx: R(24), color: ['#ff7fa0', '#ffb3c7', '#ff5a86'][i % 3], heart: 1, r: 4 + Math.random() * 4, life: 1.9, age: -i * .07 }); }
    if (e.type === 'zzz') this.bit({ x: x + a.face * 14, y: y - tall * .36, vy: -13, vx: 5, color: '#fff', text: 'z', life: 2.2, a: .9 });
    if (e.type === 'breath') { const [mx, my] = A.mouth(a.kind, a.stage, 'sit'), [C, pull, ring] = SHOW[a.kind]; for (let i = 0; i < 26; i++) { const v = 48 + Math.random() * 40; this.bit({ x: x + mx * a.face, y: y + my + 4, vx: a.face * v, vy: R(30) + 6, g: pull, color: C[i % 3], life: .7 + Math.random() * .6, r: 2 + Math.random() * 3, ring, age: -(e.wait || 0) - .25 - i * .035 }); } }
    if (e.type === 'eat') for (let i = 0; i < 12; i++) this.bit({ x: x + a.face * 12, y: y - 12, vx: R(60), vy: -30 - Math.random() * 20, g: 130, color: { fire: '#ff6a4a', frost: '#a9c4ff', water: '#dff1f8', forest: '#ffd84d', dune: '#ffb05a', crag: '#f2c14a', meadow: '#9fe070', truffle: '#d9c6ea', bone: '#fff3dc', carrot: '#ff9a4a', blossom: '#f0b5ff' }[e.kind] || '#fff', r: 1.8, life: .6, age: -i * .1 });
    if (e.type === 'flap' && !CREATURES[a.kind].flies) for (let i = 0; i < 16; i++) this.bit({ x: x + R(40), y: y - 6 + R(16), vx: R(30), vy: -12, g: 20, color: SHOW[a.kind][0][i % 3], r: 2, life: 1.1, age: -i * .05 });
    else if (e.type === 'flap') for (let i = 0; i < 7; i++) this.bit({ x: x + R(30), y: y0 - a.z + R(6), vx: R(60), vy: -6, color: '#fff', a: .4, r: 3, grow: 1, life: .6 });
    if (e.type === 'step' && CREATURES[a.kind].walks === 'water' && ['lake', 'hotspring'].includes(G.landAt(s, Math.round(a.x), Math.round(a.y)))) for (let i = 0; i < 4; i++) this.bit({ x: x + R(34), y: y + R(8), vy: -20, g: 70, color: '#e4fbff', r: 1.7, life: .5 });
  }
  float(x, y, text, color = '#ffe07a') { this.bit({ x, y, vy: -20, text, color, life: 1.6, big: 1 }); }

  drawSky(t, shows) {
    const { g, w, h } = this, drift = this.calm ? 0 : t, big = Math.max(w, h);
    if (!this.sky) { const l = this.sky = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#4a4aa8'); l.addColorStop(.35, '#8a6cc4'); l.addColorStop(.62, '#e08fb4'); l.addColorStop(.82, '#ffbf9a'); l.addColorStop(1, '#ffe2b0'); }
    g.fillStyle = this.sky; g.fillRect(0, 0, w, h); E.stars(g, w, h, drift); if (shows) Keep.sky(g, w, h, drift, shows);
    g.save(); g.globalAlpha = .75; g.drawImage(A.halo('#ffc98a'), w * .1 - big * .5, h * .74 - big * .5, big, big); g.globalAlpha = .95; g.drawImage(A.halo('#fff1cc'), w * .1 - big * .13, h * .74 - big * .13, big * .26, big * .26); g.restore();
    const cl = A.pic('clouds'); if (cl) for (const [i, c] of this.clouds.entries()) {
      const W = 150 + 190 * c.s, H = W / 2, span = w + W * 2, x = ((c.x * span + drift * 5 * c.v - this.cam.x * .12 * c.v) % span + span) % span - W, y = c.y * h - this.cam.y * .1 * c.v - H * .5; g.globalAlpha = .3 + .55 * c.y; g.drawImage(cl, 0, (i % 3) * 320, 640, 320, x, y, W, H);
      if (i === 2 || i === 5) this.farIsle(i, w * (i === 2 ? .86 : .1) - this.cam.x * .05, h * (i === 2 ? .2 : .36) - this.cam.y * .05 + Math.sin(drift * .4 + i) * 5, i === 2 ? .32 : .2);
    }
    g.globalAlpha = 1;
  }
  farIsle(i, x, y, k) { // little islands in the distance, pale with haze
    this.isles ||= {}; let c = this.isles[i]; if (!c) {
      c = this.isles[i] = document.createElement('canvas'); c.width = 520; c.height = 520; const q = c.getContext('2d'); q.scale(2, 2); q.translate(130, 70); const rock = A.pic('rock'); if (rock) q.drawImage(rock, -98, 43, 195, 108);
      const lands = i === 2 ? ['meadow', 'crag', 'jungle', 'meadow', 'lake', 'jungle', 'meadow', 'meadow', 'lake'] : ['snowpeak', 'snowywood', 'snowpeak', 'snowywood', 'frostfield', 'ice', 'snowpeak', 'ice', 'ice']; for (let d = 0; d < 5; d++) for (let a = 0; a < 3; a++) { const b = d - a; if (b < 0 || b > 2) continue; const [u, v] = iso(a, b); A.tile(q, lands[b * 3 + a], a + b, false, u - A.OX, v - A.OY); }
      q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = 'rgba(176,140,206,.52)'; q.fillRect(0, 0, 520, 520);
    }
    const g = this.g; g.globalAlpha = .9; g.drawImage(c, x - 260 * k, y - 140 * k, 520 * k, 520 * k);
  }
  // The Ancients, behind the rock or in front of it, and the egg of the next one
  elders(s, t, front) {
    const E = s.elders; if (!E || !s.ancient && !Object.keys(E).length) return; const g = this.g, T = this.calm ? 1 : t; g.save(); g.translate(0, (s.size - 1) * HH); g.scale(s.size / 10, s.size / 10);
    const come = (k, f) => { if (!E[k]) return; const b = this.elderBorn?.kind === k ? (t - this.elderBorn.t - 1.1) / 1.8 : 1; if (b <= 0) return; if (b < 1) { g.save(); g.globalAlpha = b; const q = .8 + .2 * (1 - (1 - b) ** 3); g.translate(0, -60 * (1 - q)); g.scale(q, q); f(g, T); g.restore(); } else f(g, T); };
    if (front) { come('turtle', Old.turtleFront); come('serpent', Old.serpentFront); }
    else { come('roc', Old.roc); if (s.ancient) Old.greatEgg(g, s.ancient.kind, T, s.ancient.p / G.ELDER_WARM, s.ancient.ok, E.roc ? -215 : 0); come('turtle', Old.turtleBack); come('serpent', Old.serpentBack); } g.restore();
  }
  // Which Ancient, or its egg, is under a point beside the island
  elderAt(s, px, py) { const [wx, wy] = this.toWorld(px, py), k = s.size / 10, x = wx / k, y = (wy - (s.size - 1) * HH) / k, near = (a, b, r) => Math.hypot(x - a, y - b) < r, E = s.elders; return s.ancient && near(E.roc ? -215 : 0, -268, 92) ? 'egg' : E.serpent && (near(262, -186, 78) || near(395, -90, 60)) ? 'serpent' : E.turtle && (near(-330, 240, 80) || y > 215 && y < 390 && Math.abs(x) < 280) ? 'turtle' : E.roc && Math.abs(x) < 300 && Math.abs(y + 318) < 100 ? 'roc' : null; }
  drawUnder(s) { // the rock the island floats on, rendered for ten tiles and scaled to fit
    const g = this.g, k = s.size / 10, rock = A.pic('rock'); if (rock) g.drawImage(rock, -325 * k, (s.size - 1) * HH + 12 - 6 * k, 650 * k, 360 * k);
  }
  // Softer borders where this tile's ground meets a lusher kind
  edges(s, x, y, land, v, px, py) { for (const [i, [dx, dy]] of E.SIDES.entries()) if (G.inside(s, x + dx, y + dy)) { const over = G.landAt(s, x + dx, y + dy); if (E.creeps(over, land)) E.border(this.g, over, i, v + i, px, py); } }
  // Water running over the island's edge, foam where water meets land
  water(s, x, y, px, py, up, t) {
    const g = this.g, wet = (a, b) => G.inside(s, a, b) && ['lake', 'hotspring', 'ice'].includes(G.landAt(s, a, b)), T = this.calm ? 0 : t, cy = py - up;
    E.ripple(g, px, cy, T); for (const [dx, dy, sx] of [[-1, 0, -1], [0, -1, 1]]) if (G.inside(s, x + dx, y + dy) && !wet(x + dx, y + dy)) E.shore(g, px, cy, sx, T, x * 2 + y);
    g.lineCap = 'round';
    for (const [out, sx] of [[x === s.size - 1, 1], [y === s.size - 1, -1]]) if (out) {
      const at = k => [px + sx * HW * (1 - k), cy + HH * k], [ax, ay] = at(.01), [bx, by] = at(.99), fall = 92, l = g.createLinearGradient(0, ay, 0, by + fall); l.addColorStop(0, '#5cc0ee'); l.addColorStop(.35, '#a5e2fbdd'); l.addColorStop(1, '#ffffff00');
      g.fillStyle = l; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.quadraticCurveTo(bx + sx * 3, by + 8, bx + sx * 4, by + fall); g.lineTo(ax + sx * 2, ay + fall * .9); g.quadraticCurveTo(ax + sx * 5, ay + 10, ax, ay); g.fill();
      for (let i = 0; i < 6; i++) { const [u, v] = at(.2 + i * .12), f = (T * 1.5 + i * .37) % 1; g.strokeStyle = '#ffffff'; g.globalAlpha = .75 * Math.sin(f * Math.PI); g.lineWidth = 1.6; g.beginPath(); g.moveTo(u + sx * 3, v + 6 + f * 58); g.lineTo(u + sx * 3.500, v + 18 + f * 62); g.stroke(); } g.globalAlpha = 1;
      g.strokeStyle = '#ffffffcc'; g.lineWidth = 2; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke();
      if (!this.calm && Math.random() < .12) this.bit({ x: (ax + bx) / 2 + (Math.random() - .5) * 26, y: by + 72, vy: -5, vx: (Math.random() - .5) * 14, color: '#fff', a: .4, grow: 1, r: 4, life: 1.6 });
    }
  }
  ring(x, y, up, color, fill, k = .94) { const g = this.g; g.beginPath(); g.moveTo(x, y - up - HH * k); g.lineTo(x + HW * k, y - up); g.lineTo(x, y - up + HH * k); g.lineTo(x - HW * k, y - up); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (color) { g.strokeStyle = color; g.lineWidth = 2; g.stroke(); } }

  // ui: { sel: nest or null, tile, place: {x,y,ok,kind,moving}, hover }
  draw(s, ui, t, dt) {
    const { g, cam, d } = this; this.tickN = (this.tickN || 0) + 1; this.now = t; g.setTransform(d, 0, 0, d, 0, 0); this.drawSky(t, s.shows);
    g.save(); g.translate(this.w / 2, this.h / 2 - this.shift); g.scale(cam.z, cam.z); g.translate(-cam.x, -cam.y);
    this.elders(s, t, false); this.drawUnder(s); this.elders(s, t, true); if (s.shows) Keep.behind(g, s.size, this.calm ? 0 : t, s.shows);
    const who = s.nests.filter(n => n.kind && n !== ui.place?.moving && ui.life?.of(n)).map(n => ({ n, a: ui.life.of(n) })).sort((p, q) => p.a.x + p.a.y - q.a.x - q.a.y), high = who.filter(m => m.a.fly && m.a.leg), low = who.filter(m => !high.includes(m)), all = [...who]; if (ui.place) { high.length = 0; low.length = 0; }
    const sel = ui.sel, want = sel?.kind && CREATURES[sel.kind].land, near = (a, x, y, k) => a && Math.abs(a.x - x) <= k && Math.abs(a.y - y) <= k, hide = ui.place?.moving;
    for (let k = 0; k <= s.size * 2 - 2; k++) for (let x = Math.max(0, k - s.size + 1); x <= Math.min(k, s.size - 1); x++) {
      const y = k - x, i = y * G.MAX + x, land = G.landAt(s, x, y), [px, py] = iso(x, y), n = G.nestAt(s, x, y), ghost = ui.place && ui.place.x === x && ui.place.y === y, flat = (n && n !== hide) || ghost, up = A.lift(land);
      if (this.was[i] !== land) { if (this.was[i]) { this.pop[i] = t; const c = land === 'volcano' ? '#ffb14d' : '#e4dcd4'; for (let q = 0; q < 5; q++) this.bit({ x: px + (Math.random() - .5) * 40, y: py - up + (Math.random() - .5) * 14, vy: -14 - Math.random() * 18, vx: (Math.random() - .5) * 24, color: c, life: .5, r: 2.5 }); } this.was[i] = land; }
      const a = t - (this.pop[i] ?? -9), sq = a < .4 && !this.calm ? 1 + Math.sin(a / .4 * Math.PI) * .22 * (1 - a) : 1, v = (x * 7 + y * 13 + s.seed) % 4;
      const [vx, vy] = this.toScreen(px, py), seen = vx > -40 * cam.z && vx < this.w + 40 * cam.z && vy > -90 * cam.z && vy < this.h + 75 * cam.z; // nothing out of view is painted
      if (seen) { A.tile(g, land, v, flat, px - A.OX, py - A.OY * sq + (sq - 1) * 30, A.TW, A.TH * sq); if (sq === 1) this.edges(s, x, y, land, v, px, py); if (land === 'lake') this.water(s, x, y, px, py, up, t); }
      if (seen && land === 'volcano') { const q = 58 + (this.calm ? 0 : Math.sin(t * 2.3 + x * 3 + y) * 7); g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = flat ? .16 : .34; g.drawImage(A.halo('#ff7a2a'), px - q / 2, py - up - (flat ? 4 : 27) - q / 2, q, q); g.restore(); }
      if (seen && !this.calm) this.ambient(land, px, py - up, dt, flat);
      if (sel?.kind && near(sel, x, y, G.REACH)) this.ring(px, py, up, land === want ? '#fff' : '#ffffff40', land === want ? '#ffffff30' : null);
      else if (sel?.kind && near(sel, x, y, G.SWAY)) this.ring(px, py, up, A.glow(sel.kind) + (sel.stage === 2 ? 'cc' : '55'), null, .9);
      if (sel && !sel.kind && near(sel, x, y, 1)) this.ring(px, py, up, '#fff8');
      const suits = ui.place?.spots?.get(x + ',' + y); if (suits) { const q = this.calm ? .5 : .5 + Math.sin(t * 3 - (x + y) * .5) * .2; g.globalAlpha = q; this.ring(px, py, up, '#fff', A.glow(suits), .84); g.globalAlpha = 1; }
      if (ui.place && near(ui.place, x, y, 1)) this.ring(px, py, up, ui.place.ok ? '#fffc' : '#ff6f7dcc', ui.place.ok ? '#ffffff22' : '#ff6f7d33');
      if (ui.tile && ui.tile.x === x && ui.tile.y === y || ui.hover && ui.hover.x === x && ui.hover.y === y) this.ring(px, py, up, '#fff', '#ffffff2e');
      if (n && n !== hide) { g.save(); g.translate(px, py - up); this.nest(s, n, t, ui.life); g.restore(); }
      if (y === Math.max(0, k - s.size + 1)) { // the last tile of this row: now whoever stands on the row
        if (!ui.place) for (const o of s.snacks) if (o.x + o.y === k) { const [a, b] = iso(o.x, o.y); g.save(); g.translate(a, b + 4 - A.lift(G.landAt(s, o.x, o.y))); A.snack(g, o.kind, this.calm ? 0 : t + o.id); g.restore(); }
        for (const m of low) if (Math.ceil(m.a.x + m.a.y - .02) === k) this.dragon(s, m.n, m.a, t, ui.life);
      }
    }
    E.daylight(g, s.size, this.calm ? 0 : t);
    for (const m of high) this.dragon(s, m.n, m.a, t, ui.life); if (s.shows) Keep.above(g, s.size, this.calm ? 0 : t, s.shows);
    const beau = !ui.place && sel?.kind && G.partner(s, sel), pal = ui.place?.moving?.kind && G.partner(s, ui.place.moving);
    if (beau || pal) { // a line of hearts from nest to nest
      const from = beau ? sel : ui.place, to = beau || pal, [ax, ay] = iso(from.x, from.y), [bx, by] = iso(to.x, to.y), n = Math.max(2, Math.round(Math.hypot(ax - bx, ay - by) / 17)), close = G.apart(from, to) <= G.NEAR; g.fillStyle = close ? '#ff7fa0' : '#ffffffb0';
      for (let i = 1; i < n; i++) { const k = i / n, q = 2.6 + (this.calm ? 0 : Math.sin(t * 4 - i) * .7), x = ax + (bx - ax) * k, y = ay + (by - ay) * k - Math.sin(k * Math.PI) * 16 - 6; g.beginPath(); g.moveTo(x, y + q); g.bezierCurveTo(x - q * 2, y - q * .3, x - q, y - q * 1.5, x, y - q * .4); g.bezierCurveTo(x + q, y - q * 1.5, x + q * 2, y - q * .3, x, y + q); g.fill(); }
    }
    if (ui.place) { // everyone turns see-through while a nest is being placed, and the egg goes on top
      const c = this.veil ||= document.createElement('canvas'); if (c.width !== this.c.width || c.height !== this.c.height) { c.width = this.c.width; c.height = this.c.height; }
      const real = this.g, v = c.getContext('2d'); v.setTransform(1, 0, 0, 1, 0, 0); v.clearRect(0, 0, c.width, c.height); v.setTransform(real.getTransform()); this.g = v; for (const m of all) this.dragon(s, m.n, m.a, t, ui.life); this.g = real;
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = .3; g.drawImage(c, 0, 0); g.restore();
      if (ui.place.x != null) { const p = ui.place, [a, b] = iso(p.x, p.y), top = b - A.lift(G.landAt(s, p.x, p.y)), hop = this.calm ? 0 : Math.abs(Math.sin(t * 3)) * 5; g.save(); g.translate(a, top); A.nest(g); g.save(); if (hide?.kind) A.creature(g, hide.kind, hide.stage, { t, seed: hide.id }); else A.egg(g, { t, seed: 3, type: p.egg, asleep: !p.kind, glow: A.glow(p.kind) }); g.restore(); A.nestFront(g); g.translate(0, -(hide?.kind ? [54, 72, 102][hide.stage] : 42) - hop); g.beginPath(); g.moveTo(-8, -9); g.lineTo(8, -9); g.lineTo(0, 1); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.restore(); }
    }
    this.paintBits(dt);
    for (const n of s.nests) { const b = this.births?.[n.id]; if (b === undefined) continue; const q = (t - b) / 1.8; if (q > 1) { delete this.births[n.id]; continue; } const [x, y] = iso(n.x, n.y), Y = y - A.lift(G.landAt(s, n.x, n.y)) - 16, k = Math.sin(Math.min(1, q * 1.3) * Math.PI); // light bursting from a hatching egg
      g.save(); g.translate(x, Y); g.globalCompositeOperation = 'lighter'; g.globalAlpha = k * .9; const w = 170 + q * 90; g.drawImage(A.halo('#fff2c0'), -w / 2, -w / 2, w, w); g.rotate(t * .5); const ray = g.createRadialGradient(0, 0, 8, 0, 0, 125); ray.addColorStop(0, 'rgba(255,246,207,.75)'); ray.addColorStop(1, 'rgba(255,246,207,0)'); g.fillStyle = ray; g.globalAlpha = k * .7; for (let i = 0; i < 9; i++) { g.rotate(TAU / 9); g.beginPath(); g.moveTo(0, 0); g.lineTo(120, -11 - (i % 3) * 4); g.lineTo(120, 11 + (i % 2) * 6); g.fill(); } g.restore(); }
    g.restore();
    if (this.elderBorn) { const q = (t - this.elderBorn.t) / 3.4; if (q >= 1) this.elderBorn = null; else { const [x, y] = this.toScreen(0, (s.size - 1) * HH - 268 * s.size / 10), k = Math.sin(Math.min(1, q * 1.25) * Math.PI), R = Math.max(this.w, this.h) * (.5 + q); g.save(); g.setTransform(d, 0, 0, d, 0, 0); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.max(0, k) * .28; for (const c of [Old.LOOKS[this.elderBorn.kind].color, '#fff2c0']) g.drawImage(A.halo(c), x - R, y - R, R * 2, R * 2); g.globalAlpha = Math.max(0, k) * .14; g.translate(x, y); g.rotate(t * .25); g.fillStyle = '#fff6d8'; for (let i = 0; i < 12; i++) { g.rotate(TAU / 12); g.beginPath(); g.moveTo(0, 0); g.lineTo(R, -R * .05); g.lineTo(R, R * .05); g.fill(); } g.restore(); } }
    this.frame();
  }
  paintBits(dt) {
    const g = this.g;
    for (const b of this.bits) { b.age += dt; if (b.age < 0) continue; b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; const k = 1 - b.age / b.life; if (k <= 0) continue; g.globalAlpha = Math.min(1, k * 1.6) * (b.a || 1); g.fillStyle = b.color; if (b.flower) { for (let i = 0; i < 5; i++) { const k = i * 1.2566 + b.age * 3; g.beginPath(); g.arc(b.x + Math.cos(k) * b.r * .8, b.y + Math.sin(k) * b.r * .8, b.r * .62, 0, TAU); g.fill(); } g.fillStyle = '#ffb52e'; g.beginPath(); g.arc(b.x, b.y, b.r * .5, 0, TAU); g.fill(); } else if (b.heart) this.love(b, k);
      else if (b.star) { const q = b.r * Math.sin(Math.min(1, b.age / b.life) * Math.PI); g.save(); g.translate(b.x, b.y); g.rotate(b.age); g.beginPath(); for (let i = 0; i < 8; i++) { const c = i * TAU / 8, w = i % 2 ? q * .24 : q; g.lineTo(Math.cos(c) * w, Math.sin(c) * w); } g.fill(); g.restore(); }
      else if (b.glow) { const w = b.r * (2 + (1 - k) * .5); g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.sin(k * Math.PI) * (b.a || 1); g.drawImage(A.halo(b.color), b.x - w / 2, b.y - w / 2, w, w); g.restore(); } else if (b.chip) { g.save(); g.translate(b.x, b.y); g.rotate(b.spin * b.age); g.beginPath(); g.moveTo(-b.r, -b.r * .6); g.lineTo(b.r * .3, -b.r); g.lineTo(b.r, b.r * .4); g.lineTo(-b.r * .4, b.r); g.fill(); g.restore(); } else if (b.ring) { g.strokeStyle = b.color; g.lineWidth = 1.3; g.beginPath(); g.arc(b.x, b.y, b.r + 1, 0, TAU); g.stroke(); } else if (b.text) { g.font = `800 ${b.big ? 17 : 14}px "Alegreya Sans",sans-serif`; g.textAlign = 'center'; if (b.big) { g.strokeStyle = '#2b1c4ae0'; g.lineWidth = 4; g.lineJoin = 'round'; g.strokeText(b.text, b.x, b.y); } g.fillText(b.text, b.x, b.y); } else if (b.grow) { const w = b.r * (2 - k) * 3.4; g.drawImage(A.halo(b.color === '#fff' ? '#ffffff' : b.color), b.x - w / 2, b.y - w / 2, w, w); } else { g.beginPath(); g.arc(b.x, b.y, b.r * k, 0, TAU); g.fill(); } }
    g.globalAlpha = 1; this.bits = this.bits.filter(b => b.age < b.life);
  }
  love(b, k) { // a heart pops up, sways as it rises, then swells a little and melts away
    const g = this.g, q = Math.min(1, b.age / Math.min(.34, b.life * .4)) - 1, pop = 1 + 2.7 * q ** 3 + 1.7 * q ** 2, sway = Math.sin(b.age * 3.4 + (b.sway || 0)), out = Math.max(0, .3 - k) / .3, w = b.r * 3 * pop * (1 + out * .25), a = 1 - out ** 2;
    g.save(); g.translate(b.x + sway * b.r * .55, b.y); g.rotate(sway * .2); g.globalAlpha = a * .38; g.drawImage(A.halo(b.color), -w * 1.05, -w * 1.05, w * 2.1, w * 2.1); g.globalAlpha = a; g.drawImage(A.heart(b.color), -w / 2, -w / 2, w, w); g.restore();
  }
  frame() { // darken the corners a touch, to draw the eye in
    const { g, w, h } = this; if (!this.vig) { const l = this.vig = g.createRadialGradient(w / 2, h * .48, Math.min(w, h) * .45, w / 2, h * .48, Math.max(w, h) * .75); l.addColorStop(0, 'rgba(40,14,80,0)'); l.addColorStop(1, 'rgba(40,14,80,.34)'); } g.fillStyle = this.vig; g.fillRect(0, 0, w, h);
  }
  hatch(n, color) { (this.births ||= {})[n.id] = this.now; const [x, y] = iso(n.x, n.y); for (let i = 0; i < 26; i++) { const a = Math.random() * TAU, v = 40 + Math.random() * 90; this.bit({ x, y: y - 24, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .6 - 80, g: 210, color: i % 3 ? '#fff4dc' : color, chip: 1, r: 3 + Math.random() * 3, life: .9 + Math.random() * .5, spin: Math.random() * 9 }); } for (let i = 0; i < 18; i++) this.bit({ x: x + (Math.random() - .5) * 50, y: y - 10, vy: -26 - Math.random() * 40, color, r: 2 + Math.random() * 2, life: 1.8, age: -.3 - Math.random() * .6 }); }
  nudge(n) { (this.nudges ||= {})[n.id] = this.now; }
  ambient(land, x, y, dt, flat) {
    const go = rate => Math.random() < rate * dt;
    if (land === 'volcano' && !flat) { if (go(.35)) this.bit({ x, y: y - 28, vy: -26, vx: (Math.random() - .5) * 18, g: 14, color: '#ffc45c', life: 1.4, r: 1.6 }); if (go(.25)) this.bit({ x, y: y - 27, vy: -11, vx: 3, color: '#5b4657', a: .45, grow: 1, life: 2.6, r: 3.4 }); }
    if (land === 'hotspring' && go(.4)) this.bit({ x: x + (Math.random() - .5) * 26, y, vy: -10, color: '#fff', a: .35, grow: 1, life: 2, r: 3 });
    if ((land === 'snowywood' || land === 'snowpeak') && go(.3)) this.bit({ x: x + (Math.random() - .5) * 50, y: y - 45, vy: 17, vx: 5, color: '#fff', life: 2.4, r: 1.5 });
    if ((land === 'lake' || land === 'ice') && go(.22)) this.bit({ x: x + (Math.random() - .5) * 36, y: y + (Math.random() - .5) * 12, color: '#fff', life: .8, r: 1.6 });
    if (land === 'jungle' && go(.12)) this.bit({ x: x + (Math.random() - .5) * 40, y: y - 12, vy: -5, vx: 6, color: '#ddff8a', life: 2.2, r: 1.3 });
  }
  nest(s, n, t) {
    const g = this.g; A.nest(g); if (n.kind) return A.nestFront(g);
    const k = G.preview(s, n.x, n.y, n.egg).kind; A.egg(g, { type: n.egg, t: this.calm ? 0 : t, seed: n.id * 11, p: n.p / n.need, asleep: !k, glow: A.glow(k), nudge: Math.max(0, 1 - (t - (this.nudges?.[n.id] ?? -9)) * 2.500) }); A.nestFront(g); this.bar(-46, n.p / n.need, k ? '#ffe07a' : '#b3aac6');
  }
  dragon(s, n, a, t, life) {
    const g = this.g, [x, y] = iso(a.x, a.y), ok = !a.sad, tall = [46, 64, 94][n.stage] * (a.pose === 'sleep' ? .62 : a.pose === 'swim' ? .8 : 1), floor = life.ground(s, Math.round(a.x), Math.round(a.y)), wet = CREATURES[a.kind].walks === 'water' && ['lake', 'hotspring'].includes(G.landAt(s, Math.round(a.x), Math.round(a.y)));
    const [vx, vy] = this.toScreen(x, y - a.z), cz = this.cam.z; if (vx < -95 * cz || vx > this.w + 95 * cz || vy < -25 * cz || vy > this.h + 135 * cz) return;
    const home = !n.guest && !a.leg && a.x === n.x && a.y === n.y, pose = wet && !home && a.pose === 'sit' ? 'swim' : a.pose;

    const res = Math.min(A.fine.on ? 2.6 : 2, Math.max(.6, this.cam.z * this.d)), slot = (this.cells ||= new Map()).get(n.id) || { c: document.createElement('canvas'), n: 0 }; this.cells.set(n.id, slot);
    // Repainted every other frame while busy and every fourth while resting, taking turns, which keeps the work down
    if (!slot.key || slot.key !== n.kind + n.stage + pose + a.face + res.toFixed(2) + (n.genes ? n.genes.coat + n.genes.wing + n.genes.mark : '') + (n.gem ? n.gem.kind + n.gem.level : '') || (this.tickN + n.id) % (a.leg || a.hop || a.mouth || a.flap ? 2 : 4) === 0) { slot.key = n.kind + n.stage + pose + a.face + res.toFixed(2) + (n.genes ? n.genes.coat + n.genes.wing + n.genes.mark : '') + (n.gem ? n.gem.kind + n.gem.level : ''); A.lit(slot.c, n.kind, n.stage, { genes: n.genes, gem: n.gem, t: this.calm ? 0 : t, seed: n.id, pose, step: a.leg ? a.leg.k * Math.max(1, Math.round(a.leg.d * [2, 1.4, 1][n.stage])) : 0, sad: a.sad, hop: a.hop, mouth: a.mouth, shut: a.shut, flap: a.flap }, a.face, res); A.cast(slot.dark ||= document.createElement('canvas'), slot.c); }
    const size = n.genes?.size || 1, up = Math.max(0, a.z - floor);
    if (pose !== 'swim') { // a soft pool of shade underneath, and a long shadow away from the sun
      const base = y - (a.leg ? Math.min(floor, a.z) : a.z); g.save(); g.translate(x, base); A.shadow(g, n.stage, up);
      if (this.births?.[n.id] === undefined) { const R = s.size * HW, top = -floor - HH - base, mid = top + s.size * HH; g.beginPath(); g.moveTo(-x, top); g.lineTo(R - x, mid); g.lineTo(-x, mid + s.size * HH); g.lineTo(-R - x, mid); g.closePath(); g.clip(); g.transform(1, 0, -.62, .24, up * .5, -up * .16); g.globalAlpha *= .34 * Math.max(.35, 1 - up / 130); g.drawImage(slot.dark, A.BOX.x * size, A.BOX.y * size, A.BOX.w * size, A.BOX.h * size); } g.restore();
    } else { g.save(); g.translate(x, y - a.z - 5); g.beginPath(); g.rect(-90, 0, 180, 46); g.clip(); g.scale(1, -.5); g.globalAlpha *= .19; g.drawImage(slot.c, A.BOX.x * size, (A.BOX.y + 12) * size, A.BOX.w * size, A.BOX.h * size); g.restore(); }
    if (n.gem?.level === 3 && a.pose !== 'sleep' && this.births?.[n.id] === undefined) { // the finest amulets glow, and now and then let go of a spark
      const w = tall * (1.75 + (this.calm ? 0 : Math.sin(t * 1.6 + n.id) * .08)) * size, c = JEWELS[n.gem.kind].color; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha *= .3; g.drawImage(A.halo(c), x - w / 2, y - a.z - tall * .5 * size - w / 2, w, w); g.restore(); if (Math.random() < .018) this.bit({ x: x + (Math.random() - .5) * tall * .8, y: y - a.z - tall * Math.random(), vy: -9, color: c, star: 1, r: 3 + Math.random() * 2.5, life: 1.1 });
    }
    g.save(); g.translate(x, y - a.z + (pose === 'swim' ? 7 : 0));
    if (pose === 'swim') { g.strokeStyle = '#ffffff99'; g.lineWidth = 1.5; const q = (t * .8 + n.id * .3) % 1; g.globalAlpha = 1 - q; g.beginPath(); g.ellipse(0, -7, (16 + q * 16) * [.6, .85, 1.1][n.stage], (6 + q * 6) * [.6, .85, 1.1][n.stage], 0, 0, TAU); g.stroke(); g.globalAlpha = 1; }
    const born = this.births?.[n.id], q = born === undefined ? 1 : Math.min(1, (t - born) / .7), grow = (q < 1 ? q < .35 ? 0 : 1 - Math.pow(1 - (q - .35) / .65, 3) * Math.cos((q - .35) * 9) : 1) * (n.genes?.size || 1); if (grow > 0) g.drawImage(slot.c, A.BOX.x * grow, A.BOX.y * grow, A.BOX.w * grow, A.BOX.h * grow);
    if (n.ribbons && a.pose !== 'sleep' && grow > .9) { // a rosette on the chest for winning matches
      const q = a.pose === 'sit' ? [9, -21] : [15, -20]; g.save(); g.translate(q[0] * a.face, q[1] * (n.genes?.size || 1)); g.fillStyle = '#c4304e'; g.strokeStyle = '#4a1030'; g.lineWidth = 1; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(0, 0); g.lineTo(k * 4.500, 10); g.lineTo(k * 1, 8); g.closePath(); g.fill(); g.stroke(); } g.beginPath(); for (let i = 0; i < 16; i++) { const z = i % 2 ? 4 : 5.600, k = i * TAU / 16; g.lineTo(Math.cos(k) * z, Math.sin(k) * z); } g.closePath(); g.fillStyle = '#ff5a7a'; g.fill(); g.stroke(); g.fillStyle = '#ffe07a'; g.beginPath(); g.arc(0, 0, 2.500, 0, TAU); g.fill(); g.restore();
    }
    if (home) A.nestFront(g);
    if (!ok) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, -tall - 9, 10, 9, 0, 0, TAU); g.moveTo(-4, -tall - 2); g.lineTo(0, -tall + 5); g.lineTo(4, -tall - 2); g.fill(); g.fillStyle = '#c4304e'; g.font = '800 14px "Alegreya Sans",sans-serif'; g.textAlign = 'center'; g.fillText('!', 0, -tall - 4.4); }
    else if (n.stage < 2) this.bar(-tall, n.p / G.GROW[n.stage], A.glow(n.kind));
    g.restore();
  }
  bar(y, k, color) { const g = this.g; g.fillStyle = '#2b1c4acc'; g.beginPath(); g.roundRect(-15, y, 30, 5.4, 2.7); g.fill(); g.fillStyle = color; g.beginPath(); g.roundRect(-13.8, y + 1.2, Math.max(3, 27.6 * Math.min(1, k)), 3, 1.5); g.fill(); }
}
