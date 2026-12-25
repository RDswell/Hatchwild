// Paints the island, its creatures and the sky. Reads the game but never changes it.
import * as A from './art.js';
import * as G from './sim.js';
import { CREATURES } from './creatures.js';
const { HW, HH } = A, TAU = Math.PI * 2;
export const iso = (x, y) => [(x - y) * HW, (x + y) * HH];

export class View {
  constructor(canvas) { this.c = canvas; this.g = canvas.getContext('2d'); this.cam = { x: 0, y: 0, z: 1 }; this.bits = []; this.was = []; this.pop = []; this.hops = {}; this.shift = 0; this.calm = matchMedia('(prefers-reduced-motion:reduce)').matches; this.clouds = Array.from({ length: 9 }, (_, i) => ({ x: (i * .37) % 1, y: .08 + (i * .61) % .9, s: .5 + (i * .43) % .9, v: .6 + (i * .29) % .7 })); this.resize(); }
  resize() { this.d = Math.min(2.5, devicePixelRatio || 1); this.w = innerWidth; this.h = innerHeight; this.c.width = this.w * this.d; this.c.height = this.h * this.d; this.sky = null; }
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
  nestAtPoint(s, px, py) {
    const [wx, wy] = this.toWorld(px, py);
    return [...s.nests].sort((a, b) => b.x + b.y - a.x - a.y).find(n => { const [ix, iy] = iso(n.x, n.y), y = iy - A.lift(G.landAt(s, n.x, n.y)), h = n.kind ? [44, 60, 86][n.stage] : 34, w = n.kind ? [17, 24, 34][n.stage] : 17; return Math.abs(wx - ix) < w && wy < y + 9 && wy > y - h; });
  }
  bit(o) { if (this.bits.length < 260 && !this.calm) this.bits.push({ vx: 0, vy: 0, g: 0, life: 1, age: 0, r: 2, ...o }); }
  burst(x, y, color, n = 14, up = 0) { const [a, b] = iso(x, y); for (let i = 0; i < n; i++) { const t = Math.random() * TAU, v = 20 + Math.random() * 50; this.bit({ x: a, y: b - up, vx: Math.cos(t) * v, vy: Math.sin(t) * v * .5 - 40, g: 90, color, life: .5 + Math.random() * .6, r: 1.5 + Math.random() * 2 }); } }
  hop(n) { this.hops[n.id] = 0; }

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
      if (ui.place && near(ui.place, x, y, 1)) this.ring(px, py, up, ui.place.ok ? '#fffc' : '#ff6f7dcc', ui.place.ok ? '#ffffff22' : '#ff6f7d33');
      if (ui.tile && ui.tile.x === x && ui.tile.y === y || ui.hover && ui.hover.x === x && ui.hover.y === y) this.ring(px, py, up, '#fff', '#ffffff2e');
      if (n && n !== hide) { g.save(); g.translate(px, py - up); this.nest(s, n, t, dt, sel === n); g.restore(); }
      if (ghost) { g.save(); g.translate(px, py - up); g.globalAlpha = ui.place.ok ? 1 : .5; A.nest(g); if (hide?.kind) A.creature(g, hide.kind, hide.stage, { t, seed: hide.id }); else A.egg(g, { t, seed: 3, asleep: !ui.place.kind, glow: A.glow(ui.place.kind) }); A.nestFront(g); g.restore(); }
    }
    for (const b of this.bits) { b.age += dt; b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; const k = 1 - b.age / b.life; if (k <= 0) continue; g.globalAlpha = Math.min(1, k * 1.6) * (b.a || 1); g.fillStyle = b.color; if (b.text) { g.font = '800 13px "Alegreya Sans",sans-serif'; g.textAlign = 'center'; g.fillText(b.text, b.x, b.y); } else { g.beginPath(); g.arc(b.x, b.y, b.r * (b.grow ? 2 - k : k), 0, TAU); g.fill(); } }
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
  nest(s, n, t, dt, sel) {
    const g = this.g; A.nest(g);
    if (!n.kind) { const k = G.preview(s, n.x, n.y).kind; A.egg(g, { t: this.calm ? 0 : t, seed: n.id * 11, p: n.p / n.need, asleep: !k, glow: A.glow(k) }); A.nestFront(g); this.bar(-46, n.p / n.need, k ? '#ffe07a' : '#b3aac6'); return; }
    let hop = 0; if (n.id in this.hops) { hop = this.hops[n.id] += dt * 1.7; if (hop >= 1) { delete this.hops[n.id]; hop = 0; } }
    const h = G.home(s, n), tall = [46, 64, 94][n.stage];
    g.save(); if ((n.id + n.x) % 2 && n.x > 0) g.scale(-1, 1); A.creature(g, n.kind, n.stage, { t: this.calm ? 0 : t, seed: n.id, sad: !h.ok, hop }); g.restore(); A.nestFront(g);
    if (!h.ok) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, -tall - 9, 10, 9, 0, 0, TAU); g.moveTo(-4, -tall - 2); g.lineTo(0, -tall + 5); g.lineTo(4, -tall - 2); g.fill(); g.fillStyle = '#c4304e'; g.font = '800 14px "Alegreya Sans",sans-serif'; g.textAlign = 'center'; g.fillText('!', 0, -tall - 4.4); }
    else if (n.stage < 2) this.bar(-tall, n.p / G.GROW[n.stage], A.glow(n.kind));
  }
  bar(y, k, color) { const g = this.g; g.fillStyle = '#2b1c4acc'; g.beginPath(); g.roundRect(-15, y, 30, 5.4, 2.7); g.fill(); g.fillStyle = color; g.beginPath(); g.roundRect(-13.8, y + 1.2, Math.max(3, 27.6 * Math.min(1, k)), 3, 1.5); g.fill(); }
}
