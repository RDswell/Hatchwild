// Paints the island, its creatures and the sky. Reads the game but never changes it.
import * as A from './art.js';
import * as G from './sim.js';
import { CREATURES } from './creatures.js';
const { HW, HH } = A, TAU = Math.PI * 2;
// What comes out when each creature shows off: colours, how it rises or falls, and whether it is bubbles
const SHOW = {
  fire: [['#ffe07a', '#ff9a3a', '#ff5a2a'], -50], frost: [['#fff', '#cfeaff', '#8fd8f7'], 26], water: [['#dffcff', '#8fe9f0', '#fff'], -34, 1], forest: [['#ffb0d0', '#d7f07a', '#fff'], 20],
  phoenix: [['#fff0a0', '#ffb63d', '#ff5f3f'], -70], griffin: [['#fff3dc', '#e9b765', '#fff'], 34], thunderbird: [['#fff7a8', '#ffdf4a', '#a9a6ff'], 0], caladrius: [['#fff', '#fff2c0', '#ffd76a'], -26],
  unicorn: [['#ff9fd0', '#ffe08a', '#a7d8ff'], -10], kelpie: [['#c9fbe6', '#7fe0b0', '#fff'], -34, 1], pegasus: [['#fff', '#cfe3fa', '#ffe08a'], -14], qilin: [['#ffd98a', '#ff9f6a', '#9ff0c8'], 16],
};
export const iso = (x, y) => [(x - y) * HW, (x + y) * HH];

export class View {
  constructor(canvas) { this.c = canvas; this.g = canvas.getContext('2d'); this.cam = { x: 0, y: 0, z: 1 }; this.bits = []; this.was = []; this.pop = []; this.shift = 0; this.calm = matchMedia('(prefers-reduced-motion:reduce)').matches; this.clouds = Array.from({ length: 9 }, (_, i) => ({ x: (i * .37) % 1, y: .08 + (i * .61) % .9, s: .5 + (i * .43) % .9, v: .6 + (i * .29) % .7 })); this.resize(); }
  resize(most = this.d || 2.5) { this.d = Math.min(most, devicePixelRatio || 1); this.w = innerWidth; this.h = innerHeight; this.c.width = this.w * this.d; this.c.height = this.h * this.d; this.sky = null; }
  // Fit the whole island in the space the panels leave free
  fit(s, top = 120, bottom = 170) {
    const w = s.size * HW * 2 + 24, h = s.size * HH * 2 + 120, room = Math.max(200, this.h - top - bottom);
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
    if (e.type === 'zzz') this.bit({ x: x + a.face * 14, y: y - tall * .36, vy: -13, vx: 5, color: '#fff', text: 'z', life: 2.2, a: .9 });
    if (e.type === 'breath') { const [mx, my] = A.mouth(a.kind, a.stage, 'sit'), [C, pull, ring] = SHOW[a.kind]; for (let i = 0; i < 26; i++) { const v = 48 + Math.random() * 40; this.bit({ x: x + mx * a.face, y: y + my + 4, vx: a.face * v, vy: R(30) + 6, g: pull, color: C[i % 3], life: .7 + Math.random() * .6, r: 2 + Math.random() * 3, ring, age: -(e.wait || 0) - .25 - i * .035 }); } }
    if (e.type === 'eat') for (let i = 0; i < 12; i++) this.bit({ x: x + a.face * 12, y: y - 12, vx: R(60), vy: -30 - Math.random() * 20, g: 130, color: { fire: '#ff6a4a', frost: '#a9c4ff', water: '#dff1f8', forest: '#ffd84d', dune: '#ffb05a', crag: '#f2c14a', meadow: '#9fe070' }[e.kind] || '#fff', r: 1.8, life: .6, age: -i * .1 });
    if (e.type === 'flap' && !CREATURES[a.kind].flies) for (let i = 0; i < 16; i++) this.bit({ x: x + R(40), y: y - 6 + R(16), vx: R(30), vy: -12, g: 20, color: SHOW[a.kind][0][i % 3], r: 2, life: 1.1, age: -i * .05 });
    else if (e.type === 'flap') for (let i = 0; i < 7; i++) this.bit({ x: x + R(30), y: y0 - a.z + R(6), vx: R(60), vy: -6, color: '#fff', a: .4, r: 3, grow: 1, life: .6 });
    if (e.type === 'step' && CREATURES[a.kind].walks === 'water' && ['lake', 'hotspring'].includes(G.landAt(s, Math.round(a.x), Math.round(a.y)))) for (let i = 0; i < 4; i++) this.bit({ x: x + R(34), y: y + R(8), vy: -20, g: 70, color: '#e4fbff', r: 1.7, life: .5 });
  }
  float(x, y, text, color = '#ffe07a') { this.bit({ x, y, vy: -20, text, color, life: 1.6, big: 1 }); }

  drawSky(t) {
    const { g, w, h } = this;
    if (!this.sky) { const l = this.sky = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#5a4fa3'); l.addColorStop(.42, '#a072bd'); l.addColorStop(.75, '#f0a0a4'); l.addColorStop(1, '#ffd3a1'); }
    g.fillStyle = this.sky; g.fillRect(0, 0, w, h);
    const sun = g.createRadialGradient(w * .78, h * .8, 10, w * .78, h * .8, h * .5); sun.addColorStop(0, '#fff3cbcc'); sun.addColorStop(.2, '#ffe0a566'); sun.addColorStop(1, '#ffe0a500'); g.fillStyle = sun; g.fillRect(0, 0, w, h);
    for (const [i, c] of this.clouds.entries()) {
      const span = w + 360, x = ((c.x * span + (this.calm ? 0 : t * 5 * c.v) - this.cam.x * .12 * c.v) % span + span) % span - 180, y = c.y * h - this.cam.y * .1 * c.v, r = 34 * c.s;
      g.fillStyle = c.y > .6 ? '#fff2e455' : '#ffe6f536'; g.beginPath(); for (const [dx, dy, k] of [[0, 0, 1], [-1.2, .3, .7], [1.15, .25, .8], [2.1, .45, .5], [-2.1, .5, .45]]) { g.moveTo(x + dx * r + r * k, y + dy * r); g.arc(x + dx * r, y + dy * r, r * k, 0, TAU); } g.rect(x - r * 2.2, y + r * .4, r * 4.4, r * .55); g.fill();
    }
  }
  drawUnder(s) { // the rock the island floats on
    const g = this.g, n = s.size, r = G.rng(s.seed + n), L = [-n * HW, (n - 1) * HH + 13], R = [n * HW, L[1]], B = [0, (2 * n - 1) * HH + 13], tip = [8, B[1] + n * 15];
    const side = (P, base, dark) => {
      const N = 6, edge = Array.from({ length: N + 1 }, (_, i) => { const k = i / N, bx = P[0] * (1 - k), by = P[1] + (B[1] - P[1]) * k, d = Math.sin(Math.min(1, k * .62 + .06) * Math.PI / 2) * n * 15 * (.75 + (i % 2) * .3 + r() * .15); return [[bx, by], [bx * .86 + 8 * k, by + d]]; }); edge[N][1] = tip;
      for (let i = 0; i < N; i++) { const [a, c] = edge[i], [b, d] = edge[i + 1]; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineTo(b[0], b[1]); g.lineTo(...d); g.lineTo(...c); g.closePath(); g.fillStyle = i % 2 ? base : dark; g.fill(); g.strokeStyle = g.fillStyle; g.lineWidth = 1; g.stroke(); }
    };
    side(L, '#8c5f63', '#7d5259'); side(R, '#643f51', '#573546');
  }
  ring(x, y, up, color, fill, k = .94) { const g = this.g; g.beginPath(); g.moveTo(x, y - up - HH * k); g.lineTo(x + HW * k, y - up); g.lineTo(x, y - up + HH * k); g.lineTo(x - HW * k, y - up); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (color) { g.strokeStyle = color; g.lineWidth = 2; g.stroke(); } }

  // ui: { sel: nest or null, tile, place: {x,y,ok,kind,moving}, hover }
  draw(s, ui, t, dt) {
    const { g, cam, d } = this; g.setTransform(d, 0, 0, d, 0, 0); this.drawSky(t);
    g.save(); g.translate(this.w / 2, this.h / 2 - this.shift); g.scale(cam.z, cam.z); g.translate(-cam.x, -cam.y);
    this.drawUnder(s);
    const who = s.nests.filter(n => n.kind && n !== ui.place?.moving && ui.life?.of(n)).map(n => ({ n, a: ui.life.of(n) })).sort((p, q) => p.a.x + p.a.y - q.a.x - q.a.y), high = who.filter(m => m.a.fly && m.a.leg), low = who.filter(m => !high.includes(m)), all = [...who]; if (ui.place) { high.length = 0; low.length = 0; }
    const sel = ui.sel, want = sel?.kind && CREATURES[sel.kind].land, near = (a, x, y, k) => a && Math.abs(a.x - x) <= k && Math.abs(a.y - y) <= k, hide = ui.place?.moving;
    for (let k = 0; k <= s.size * 2 - 2; k++) for (let x = Math.max(0, k - s.size + 1); x <= Math.min(k, s.size - 1); x++) {
      const y = k - x, i = y * G.MAX + x, land = G.landAt(s, x, y), [px, py] = iso(x, y), n = G.nestAt(s, x, y), ghost = ui.place && ui.place.x === x && ui.place.y === y, flat = (n && n !== hide) || ghost, up = A.lift(land);
      if (this.was[i] !== land) { if (this.was[i]) { this.pop[i] = t; const c = land === 'volcano' ? '#ffb14d' : '#e4dcd4'; for (let q = 0; q < 5; q++) this.bit({ x: px + (Math.random() - .5) * 40, y: py - up + (Math.random() - .5) * 14, vy: -14 - Math.random() * 18, vx: (Math.random() - .5) * 24, color: c, life: .5, r: 2.5 }); } this.was[i] = land; }
      const a = t - (this.pop[i] ?? -9), sq = a < .4 && !this.calm ? 1 + Math.sin(a / .4 * Math.PI) * .22 * (1 - a) : 1, v = (x * 7 + y * 13 + s.seed) % 6;
      g.drawImage(A.tile(land, v, flat), px - A.OX, py - A.OY * sq + (sq - 1) * 30, A.TW, A.TH * sq);
      if (!this.calm) this.ambient(land, px, py - up, dt, flat);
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
    for (const m of high) this.dragon(s, m.n, m.a, t, ui.life);
    if (ui.place) { // everyone turns see-through while a nest is being placed, and the egg goes on top
      const c = this.veil ||= document.createElement('canvas'); if (c.width !== this.c.width || c.height !== this.c.height) { c.width = this.c.width; c.height = this.c.height; }
      const real = this.g, v = c.getContext('2d'); v.setTransform(1, 0, 0, 1, 0, 0); v.clearRect(0, 0, c.width, c.height); v.setTransform(real.getTransform()); this.g = v; for (const m of all) this.dragon(s, m.n, m.a, t, ui.life); this.g = real;
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = .3; g.drawImage(c, 0, 0); g.restore();
      if (ui.place.x != null) { const p = ui.place, [a, b] = iso(p.x, p.y), top = b - A.lift(G.landAt(s, p.x, p.y)), hop = this.calm ? 0 : Math.abs(Math.sin(t * 3)) * 5; g.save(); g.translate(a, top); A.nest(g); g.save(); if (hide?.kind) A.creature(g, hide.kind, hide.stage, { t, seed: hide.id }); else A.egg(g, { t, seed: 3, type: p.egg, asleep: !p.kind, glow: A.glow(p.kind) }); g.restore(); A.nestFront(g); g.translate(0, -(hide?.kind ? [54, 72, 102][hide.stage] : 42) - hop); g.beginPath(); g.moveTo(-8, -9); g.lineTo(8, -9); g.lineTo(0, 1); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.restore(); }
    }
    for (const b of this.bits) { b.age += dt; if (b.age < 0) continue; b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; const k = 1 - b.age / b.life; if (k <= 0) continue; g.globalAlpha = Math.min(1, k * 1.6) * (b.a || 1); g.fillStyle = b.color; if (b.heart) { const q = b.r; g.beginPath(); g.moveTo(b.x, b.y + q); g.bezierCurveTo(b.x - q * 2, b.y - q * .3, b.x - q, b.y - q * 1.5, b.x, b.y - q * .4); g.bezierCurveTo(b.x + q, b.y - q * 1.5, b.x + q * 2, b.y - q * .3, b.x, b.y + q); g.fill(); } else if (b.ring) { g.strokeStyle = b.color; g.lineWidth = 1.3; g.beginPath(); g.arc(b.x, b.y, b.r + 1, 0, TAU); g.stroke(); } else if (b.text) { g.font = `800 ${b.big ? 17 : 14}px "Alegreya Sans",sans-serif`; g.textAlign = 'center'; g.fillText(b.text, b.x, b.y); } else { g.beginPath(); g.arc(b.x, b.y, b.r * (b.grow ? 2 - k : k), 0, TAU); g.fill(); } }
    g.globalAlpha = 1; this.bits = this.bits.filter(b => b.age < b.life); g.restore();
  }
  ambient(land, x, y, dt, flat) {
    const go = rate => Math.random() < rate * dt;
    if (land === 'volcano' && !flat) { if (go(.35)) this.bit({ x, y: y - 26, vy: -26, vx: (Math.random() - .5) * 18, g: 14, color: '#ffc45c', life: 1.4, r: 1.6 }); if (go(.25)) this.bit({ x, y: y - 27, vy: -11, vx: 3, color: '#5b4657', a: .45, grow: 1, life: 2.6, r: 3.4 }); }
    if (land === 'hotspring' && go(.4)) this.bit({ x: x + (Math.random() - .5) * 26, y, vy: -10, color: '#fff', a: .35, grow: 1, life: 2, r: 3 });
    if ((land === 'snowywood' || land === 'snowpeak') && go(.3)) this.bit({ x: x + (Math.random() - .5) * 50, y: y - 45, vy: 17, vx: 5, color: '#fff', life: 2.4, r: 1.5 });
    if ((land === 'lake' || land === 'ice') && go(.22)) this.bit({ x: x + (Math.random() - .5) * 36, y: y + (Math.random() - .5) * 12, color: '#fff', life: .8, r: 1.6 });
    if (land === 'jungle' && go(.12)) this.bit({ x: x + (Math.random() - .5) * 40, y: y - 12, vy: -5, vx: 6, color: '#ddff8a', life: 2.2, r: 1.3 });
  }
  nest(s, n, t) {
    const g = this.g; A.nest(g); if (n.kind) return A.nestFront(g);
    const k = G.preview(s, n.x, n.y, n.egg).kind; A.egg(g, { type: n.egg, t: this.calm ? 0 : t, seed: n.id * 11, p: n.p / n.need, asleep: !k, glow: A.glow(k) }); A.nestFront(g); this.bar(-46, n.p / n.need, k ? '#ffe07a' : '#b3aac6');
  }
  dragon(s, n, a, t, life) {
    const g = this.g, [x, y] = iso(a.x, a.y), ok = !a.sad, tall = [46, 64, 94][n.stage] * (a.pose === 'sleep' ? .62 : a.pose === 'swim' ? .8 : 1), floor = life.ground(s, Math.round(a.x), Math.round(a.y)), wet = CREATURES[a.kind].walks === 'water' && ['lake', 'hotspring'].includes(G.landAt(s, Math.round(a.x), Math.round(a.y)));
    const home = !a.leg && a.x === n.x && a.y === n.y, pose = wet && !home && a.pose === 'sit' ? 'swim' : a.pose;
    if (pose !== 'swim') { g.save(); g.translate(x, y - (a.leg ? Math.min(floor, a.z) : a.z)); A.shadow(g, n.stage, Math.max(0, a.z - floor)); g.restore(); }
    g.save(); g.translate(x, y - a.z + (pose === 'swim' ? 7 : 0));
    if (pose === 'swim') { g.strokeStyle = '#ffffff99'; g.lineWidth = 1.5; const q = (t * .8 + n.id * .3) % 1; g.globalAlpha = 1 - q; g.beginPath(); g.ellipse(0, -7, (16 + q * 16) * [.6, .85, 1.1][n.stage], (6 + q * 6) * [.6, .85, 1.1][n.stage], 0, 0, TAU); g.stroke(); g.globalAlpha = 1; }
    g.save(); g.scale(a.face, 1); A.creature(g, n.kind, n.stage, { t: this.calm ? 0 : t, seed: n.id, pose, step: a.leg ? a.leg.k * Math.max(1, Math.round(a.leg.d * [2, 1.4, 1][n.stage])) : 0, sad: a.sad, hop: a.hop, mouth: a.mouth, shut: a.shut, flap: a.flap }); g.restore();
    if (home) A.nestFront(g);
    if (!ok) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, -tall - 9, 10, 9, 0, 0, TAU); g.moveTo(-4, -tall - 2); g.lineTo(0, -tall + 5); g.lineTo(4, -tall - 2); g.fill(); g.fillStyle = '#c4304e'; g.font = '800 14px "Alegreya Sans",sans-serif'; g.textAlign = 'center'; g.fillText('!', 0, -tall - 4.4); }
    else if (n.stage < 2) this.bar(-tall, n.p / G.GROW[n.stage], A.glow(n.kind));
    g.restore();
  }
  bar(y, k, color) { const g = this.g; g.fillStyle = '#2b1c4acc'; g.beginPath(); g.roundRect(-15, y, 30, 5.4, 2.7); g.fill(); g.fillStyle = color; g.beginPath(); g.roundRect(-13.8, y + 1.2, Math.max(3, 27.6 * Math.min(1, k)), 3, 1.5); g.fill(); }
}
