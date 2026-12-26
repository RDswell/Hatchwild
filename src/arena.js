// A match on screen: the arena, giving orders, and showing what happened. The rules are in battle.js.
import * as B from './battle.js';
import * as A from './art.js';
import { landAt } from './sim.js';
import { CREATURES, LAND_PLURAL } from './creatures.js';
import { View, iso } from './draw.js';
const TINT = ['#7fd4ff', '#ff9a8a'], TAU = Math.PI * 2;
export const ACT = {
  pounce: { name: 'Pounce', icon: '<path d="M4 20c2-7 6-11 13-12M12 5l6 3-3 6M5 9l2 2M9 5l1 3"/>', text: 'Leaps on a rival within 2 tiles, and stops its breath.' },
  breath: { name: 'Breath', icon: '<path d="M3 12h9M3 8c4 0 6-1 8-3M3 16c4 0 6 1 8 3M15 6c4 2 6 4 6 6s-2 4-6 6c1-4 1-8 0-12z"/>', text: 'Reaches 3 tiles, goes around a guard, and turns the land there to suit it.' },
  guard: { name: 'Guard', icon: '<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/>', text: 'Throws back anyone who pounces.' },
  duet: { name: 'Together', icon: '<path d="M12 20.500C4 15 2.500 11 3.500 8a4.700 4.700 0 018.500-1.200A4.700 4.700 0 0120.500 8c1 3-.5 7-8.500 12.500z"/>', text: 'Both strike as one, up to 3 tiles away. Nothing stops it, but only once a match.' },
};
const paths = {}, icon = k => paths[k] ||= [...ACT[k].icon.matchAll(/d="([^"]+)"/g)].map(m => new Path2D(m[1]));

export class Fight {
  // kit: { el, btn, portrait, sfx, svg }  end: called with the result and the match
  constructor(kit, canvas, d, teams, keeper, level, seed, end, friend = null) { // friend: { lock(turn, orders), check(match) } when another phone gives the rival's orders
    Object.assign(this, { kit, keeper, level, end, friend, news: null, keen: 0, phase: 'orders', t: 0, steps: [], fast: false, tips: !kit.seen });
    this.m = B.newMatch(teams, seed); this.shown = B.copy(this.m); this.view = new View(canvas); this.view.resize(d); this.actors = new Map();
    for (const u of this.m.units) this.actors.set(u.id, { id: u.id, kind: u.kind, stage: 2, x: u.x, y: u.y, z: this.ground(u.x, u.y), face: u.side ? -1 : 1, act: 'rest', pose: 'sit', path: [], leg: null, hop: 0, shake: 0, fade: 1 });
    this.box = document.getElementById('arena'); this.box.hidden = false; document.body.classList.add('fighting'); this.fresh(); this.size(); this.panel(); kit.sfx('whistle');
  }
  close() { this.box.hidden = true; this.box.replaceChildren(); document.body.classList.remove('fighting'); }
  size() { this.view.resize(); const b = this.box.querySelector('.abot')?.offsetHeight || 260; this.view.fit(this.m, 96, b + 6); }
  ground(x, y) { return A.lift(landAt(this.shown || this.m, Math.round(x), Math.round(y))); }
  mine() { return B.alive(this.m, 0); }
  fresh() { this.orders = {}; for (const u of this.mine()) this.orders[u.id] = { x: u.x, y: u.y, act: 'guard', aim: null, done: false }; this.sel = this.mine()[0]?.id ?? null; this.ways = Object.fromEntries(this.mine().map(u => [u.id, B.reach(this.m, u)])); }
  unit(id) { return this.m.units[id]; }
  canDuet(u) { const v = u.mate == null ? null : this.unit(u.mate); if (!v || v.hp <= 0 || !this.m.duet[0]) return false; const a = this.orders[u.id], b = this.orders[v.id]; return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) === 1; }
  inReach(u) { const o = this.orders[u.id], k = { pounce: B.LEAP, breath: B.REACH, duet: B.REACH }[o.act] || 0; return B.alive(this.m, 1).filter(v => Math.max(Math.abs(v.x - o.x), Math.abs(v.y - o.y)) <= k); }

  // ---- the panel ----
  panel() {
    const { el, btn, portrait, svg } = this.kit, m = this.shown, busy = this.phase !== 'orders';
    const bar = (n, side) => { const b = el('i'); b.style.width = Math.min(100, n / B.GOAL * 100) + '%'; b.style.background = TINT[side]; return el('div', { className: 'pbar' + (side ? ' flip' : '') }, b); };
    const top = el('div', { className: 'atop' }, el('div', { className: 'pt' }, el('b', { textContent: `You ${m.points[0]}` }), bar(m.points[0], 0)), el('span', { textContent: `Turn ${m.turn}` }), el('div', { className: 'pt r' }, el('b', { textContent: `${m.points[1]} ${this.keeper.split(' of ')[0]}` }), bar(m.points[1], 1)), btn('Leave', b => { if (!this.sure) { this.sure = true; b.textContent = 'Sure?'; setTimeout(() => { this.sure = false; if (b.isConnected) b.textContent = 'Leave'; }, 2500); } else this.end(null, this.m); }));
    const u = this.sel == null ? null : this.unit(this.sel), kids = [];
    if (!busy && u) {
      const o = this.orders[u.id], foes = this.inReach(u), foot = B.footing({ ...this.m }, { ...u, x: o.x, y: o.y }), aim = foes.find(v => v.id === o.aim);
      let line = ACT[o.act].text; if (o.act !== 'guard') line += foes.length ? ` It can reach ${aim ? aim.name : foes.map(v => v.name).join(' and ')} from here.` : ' Nobody is in reach yet, but rivals move too.'; if (foot) line += foot > 0 ? ' Home ground: hits harder.' : ` The ${LAND_PLURAL[landAt(this.m, o.x, o.y)]} weakens it.`;
      if (this.tips && this.m.turn === 1 && !o.done) line = 'Your team is in front. Tap a bright tile to move, then choose what to do. Each nest you hold gives a point a turn. First to 10 wins.';
      const acts = ['pounce', 'breath', 'guard', ...(this.canDuet(u) ? ['duet'] : [])].map(k => { const b = btn('', () => this.choose(k)); b.innerHTML = svg(ACT[k].icon) + ACT[k].name; b.setAttribute('aria-pressed', o.act === k); return b; });
      kids.push(el('p', { textContent: line }), el('div', { className: 'acts3' }, ...acts));
    } else kids.push(el('p', { textContent: this.phase === 'over' ? '' : this.phase === 'wait' ? 'Your orders are locked in. Waiting for your friend…' : 'Everyone moves at once…' }));
    if (this.news || !busy && this.keen === m.turn) kids.unshift(el('p', { className: 'news', role: 'status', textContent: this.news || 'Your friend is ready.' }));
    const trio = el('div', { className: 'trio' }, ...m.units.filter(u => u.side === 0).map(u => {
      const o = this.orders[u.id], b = btn('', () => { if (this.phase === 'orders' && u.hp > 0) { this.sel = u.id; this.kit.sfx('tap'); this.panel(); } }), hp = el('i'); hp.style.width = u.hp / u.max * 100 + '%'; b.append(this.face(u, portrait), el('span', {}, el('b', { textContent: u.name }), el('em', {}, hp)));
      if (u.hp > 0 && o?.done && !busy) { const k = el('u'); k.innerHTML = svg(ACT[o.act].icon); b.append(k); } b.disabled = u.hp <= 0 || busy; b.setAttribute('aria-pressed', !busy && u.id === this.sel); return b;
    }));
    const all = this.mine().every(u => this.orders[u.id]?.done), go = this.phase === 'wait' ? Object.assign(btn('Ready'), { disabled: true }) : busy ? btn(this.fast ? 'Fast' : 'Speed up', () => { this.fast = !this.fast; this.panel(); }) : btn('Go!', () => this.go(), all ? 'go' : 'half');
    kids.push(el('div', { className: 'last' }, trio, go)); this.box.replaceChildren(top, el('div', { className: 'abot' }, ...kids));
  }
  face(u, portrait) { const all = this.faces ||= {}; return all[u.id] ||= portrait(u.kind, 2, 44, 44, { genes: u.genes, gem: u.gem }); }
  choose(k) {
    const u = this.unit(this.sel), o = this.orders[u.id]; o.act = k; o.done = true; this.kit.sfx('tap'); if (k === 'duet') { const p = this.orders[u.mate]; p.done = true; if (p.act === 'duet') p.act = 'guard'; }
    const next = this.mine().find(v => !this.orders[v.id].done); if (next) this.sel = next.id; this.panel();
  }
  tap(px, py) {
    if (this.phase !== 'orders') return; const t = this.view.tileAt(this.m, px, py), all = B.alive(this.m), hitUnit = () => { const [wx, wy] = this.view.toWorld(px, py); return all.filter(u => { const [x, y] = iso(u.x, u.y), top = y - this.ground(u.x, u.y); return Math.abs(wx - x) < 24 && wy < top + 8 && wy > top - 62; }).sort((a, b) => b.x + b.y - a.x - a.y)[0]; };
    const u = this.sel == null ? null : this.unit(this.sel), way = t && u && this.ways[u.id].find(p => p.x === t.x && p.y === t.y), on = t && all.find(v => v.x === t.x && v.y === t.y) || (!way && hitUnit());
    if (on && on.side === 0 && on !== u) { this.sel = on.id; this.kit.sfx('voice', on.kind); return this.panel(); }
    if (on && on.side === 1 && u) { const o = this.orders[u.id]; o.aim = o.aim === on.id ? null : on.id; if (o.act === 'guard') o.act = 'breath'; o.done = true; this.kit.sfx('tap'); return this.panel(); }
    if (way) { const o = this.orders[u.id]; if (this.mine().some(v => v !== u && this.orders[v.id].x === t.x && this.orders[v.id].y === t.y)) return this.kit.sfx('no'); o.x = t.x; o.y = t.y; for (const v of this.mine()) if (this.orders[v.id].act === 'duet' && !this.canDuet(v)) this.orders[v.id].act = 'breath'; this.kit.sfx('nest'); return this.panel(); }
    this.kit.sfx('no');
  }

  // ---- a turn ----
  go() {
    if (this.phase !== 'orders') return; this.kit.seen = true; this.kit.sfx('buy'); const mine = Object.fromEntries(Object.entries(this.orders).map(([k, o]) => [k, { x: o.x, y: o.y, act: o.act, aim: o.aim }])), turn = this.m.turn;
    if (this.friend) { this.phase = 'wait'; this.mineNow = mine; this.panel(); this.friend.lock(turn, mine); } else this.run(mine, B.think(B.copy(this.m), 1, this.level));
  }
  run(mine, theirs) { this.phase = 'play'; this.keen = 0; this.play(B.resolve(this.m, { ...mine, ...theirs })); this.friend?.check(this.m); }
  // ---- news from the other phone ----
  theirs(turn, orders) { if (this.phase === 'wait' && turn === this.m.turn) this.run(this.mineNow, orders); }
  ready(turn) { this.keen = turn; if (this.phase === 'orders') this.panel(); }
  tell(text) { this.news = text; this.panel(); }
  play(ev) { // turn what happened into a line of little scenes
    const say = (u, text, color) => { const a = this.actors.get(u), [x, y] = iso(a.x, a.y); this.view.float(x, y - a.z - 66, text, color); }, S = this.steps = [], sfx = this.kit.sfx, moves = ev.filter(e => e.t === 'move'), thrown = ev.filter(e => e.t === 'thrown'), step = (time, run, start, end) => S.push({ time, run, start, end });
    const slide = (list, time, fly) => step(time, k => { for (const e of list) { const a = this.actors.get(e.id), n = e.path.length, f = Math.min(n - 1e-6, k * n), i = Math.floor(f), p = i ? e.path[i - 1] : e.from, q = e.path[i], r = f - i, z0 = this.ground(...p), z1 = this.ground(...q), up = a.up; a.x = p[0] + (q[0] - p[0]) * r; a.y = p[1] + (q[1] - p[1]) * r; a.z = z0 + (z1 - z0) * r + (up ? Math.sin(k * Math.PI) * (18 + n * 6) : Math.abs(z1 - z0) > 6 ? Math.sin(r * Math.PI) * 9 : 0); a.leg = { k: r, d: 1 }; a.fly = up; a.pose = fly ? 'sit' : up ? 'fly' : 'walk'; if (!fly) { const t = q[0] - p[0] - q[1] + p[1]; if (t) a.face = t > 0 ? 1 : -1; } } },
      () => { for (const e of list) { const a = this.actors.get(e.id); e.from = [a.x, a.y]; a.up = !fly && CREATURES[a.kind].flies && e.path.length > 1; if (a.up) sfx('flap'); } }, () => { for (const e of list) { const a = this.actors.get(e.id); [a.x, a.y] = e.path.at(-1); a.z = this.ground(a.x, a.y); a.leg = null; a.fly = false; a.pose = 'sit'; } });
    if (moves.length) slide(moves, .24 * Math.max(...moves.map(e => e.path.length)) + .12);
    step(.25, () => {}, () => { this.guards = new Set(ev.filter(e => e.t === 'guard').map(e => e.id)); for (const [id, a] of this.actors) if (this.shown.units[id].hp > 0) { const foes = this.shown.units.filter(v => v.hp > 0 && v.side !== this.shown.units[id].side).map(v => this.actors.get(v.id)); if (foes.length) this.turn(a, foes.sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y))[0]); } });
    const wound = e => { for (const [id, n] of [[e.to, e.n], [e.mate, e.share]]) if (id != null && n) { const u = this.shown.units[id], a = this.actors.get(id); u.hp = Math.max(0, u.hp - n); a.shake = 1; say(id, `−${n}`, e.how === 'wins' ? '#ffe07a' : '#fff'); } if (e.how === 'wins') say(e.id, e.t === 'pounce' ? 'Caught it!' : 'Around the guard!', '#ffe07a'); if (e.share) say(e.mate, 'Shared', '#ffb3c7'); sfx('hit', e.how); };
    for (const e of ev) {
      if (!['pounce', 'breath', 'duet'].includes(e.t)) continue; const a = this.actors.get(e.id), b = e.to == null ? null : this.actors.get(e.to); let done = false;
      if (!b) { step(e.how === 'stopped' ? .3 : .45, () => {}, () => { say(e.id, e.how === 'stopped' ? 'Interrupted!' : e.t === 'pounce' ? 'Nobody there' : 'Out of reach', '#d5c8f0'); if (e.how !== 'stopped') a.hop = .5; }, () => a.hop = 0); continue; }
      if (e.t === 'pounce') { let from; step(.8, k => { const f = k < .5 ? Math.min(1, k * 2.4) : 1 - Math.min(1, (k - .5) * 2.2), q = f * .74; a.x = from[0] + (b.x - from[0]) * q; a.y = from[1] + (b.y - from[1]) * q; a.z = from[2] + (b.z - from[2]) * q + Math.sin(Math.min(1, k < .5 ? k * 2.4 : 1 - (k - .5) * 2.2) * Math.PI) * 24; a.pose = k < .5 ? 'walk' : 'sit'; if (k > .42 && !done) { done = true; if (e.how === 'thrown') { const u = this.shown.units[e.id]; u.hp = Math.max(0, u.hp - B.THROW); a.shake = 1; say(e.to, 'Blocked!', '#bfe9ff'); say(e.id, `−${B.THROW}`, '#fff'); sfx('block'); } else wound(e); this.view.burst(b.x, b.y, A.glow(a.kind), 16, 30 + b.z); } }, () => { from = [a.x, a.y, a.z]; this.turn(a, b); sfx('voice', a.kind); }, () => { [a.x, a.y, a.z] = from; a.pose = 'sit'; }); }
      else { const v = e.t === 'duet' ? this.actors.get(this.shown.units[e.id].mate) : null; step(e.t === 'duet' ? 1.5 : .95, k => { for (const q of [a, v]) if (q) { q.mouth = k > .1 && k < .75 ? 1 : 0; q.flap = !!v; } if (k > .5 && !done) { done = true; wound(e); this.view.burst(b.x, b.y, v ? '#ff7fa0' : A.glow(a.kind), v ? 40 : 18, 30 + b.z); } }, () => { for (const q of [a, v]) if (q) { this.turn(q, b); this.stream(q, b, !!v); } sfx('breath', a.kind); if (v) { sfx('love'); say(e.id, 'Together!', '#ffb3c7'); } }, () => { for (const q of [a, v]) if (q) { q.mouth = 0; q.flap = false; } }); }
    }
    if (thrown.length) slide(thrown, .3, true);
    step(.1, () => {}, () => { this.guards = null; for (const e of ev) if (e.t === 'land') { const i = e.y * 12 + e.x; for (const k of ['high', 'wet', 'temp']) this.shown[k][i] = this.m[k][i]; } for (const a of this.actors.values()) a.z = this.ground(a.x, a.y); });
    for (const e of ev.filter(e => e.t === 'out')) { const a = this.actors.get(e.id); step(.95, k => { a.fade = 1 - Math.max(0, k - .45) / .55; a.z = this.ground(a.x, a.y) + Math.max(0, k - .45) * 60; }, () => { a.pose = 'sleep'; say(e.id, 'Nap time!', '#d5c8f0'); sfx('snore'); }, () => a.fade = 0); }
    const holds = ev.filter(e => e.t === 'hold'); if (holds.length) step(.55, () => {}, () => { for (const e of holds) { this.shown.nests[e.nest].side = e.side; const n = this.shown.nests[e.nest]; this.view.burst(n.x, n.y, TINT[e.side], 22, 10); } sfx('flag', holds.some(e => e.side === 0)); });
    step(.5, () => {}, () => { for (const n of this.shown.nests) if (n.side !== null) { const [x, y] = iso(n.x, n.y); this.view.float(x, y - 26 - this.ground(n.x, n.y), '+1', TINT[n.side]); } this.shown.points = [...this.m.points]; this.panel(); });
    this.panel();
  }
  turn(a, b) { const d = (b.x - b.y) - (a.x - a.y); if (d) a.face = d > 0 ? 1 : -1; }
  stream(a, b, love) { // breath that travels from one to the other
    const C = love ? ['#ff7fa0', '#ffd1de', '#fff'] : [A.glow(a.kind), '#fff', A.glow(a.kind)], [mx, my] = A.mouth(a.kind, 2, 'sit'), [ax, ay] = iso(a.x, a.y), [bx, by] = iso(b.x, b.y), x = ax + mx * .8 * a.face, y = ay - a.z + my * .8, X = bx, Y = by - b.z - 26;
    for (let i = 0; i < 34; i++) { const life = .42 + Math.random() * .12; this.view.bit({ x, y, vx: (X - x) / life * (.9 + Math.random() * .2), vy: (Y - y) / life + (Math.random() - .5) * 46, color: C[i % 3], heart: love && i % 2, r: 2.5 + Math.random() * 4, life, age: -.12 - i * .014 }); }
  }
  frame(t, dt) {
    const V = this.view, rate = this.fast ? 2.4 : 1; this.t = t;
    if (this.phase === 'play') { let left = dt * rate; while (left > 0 && this.steps.length) { const s = this.steps[0]; if (s.at === undefined) { s.at = 0; s.start?.(); } const use = Math.min(left, s.time - s.at); s.at += use; left -= use + 1e-6; s.run(Math.min(1, s.at / s.time)); if (s.at >= s.time - 1e-6) { s.end?.(); this.steps.shift(); } }
      if (!this.steps.length) { this.shown = B.copy(this.m); if (this.m.over) { this.phase = 'over'; this.panel(); setTimeout(() => this.end(this.m.over, this.m), 700); } else { this.phase = 'orders'; this.fresh(); this.panel(); } } }
    for (const a of this.actors.values()) a.shake = Math.max(0, a.shake - dt * 2.6); this.draw(t, dt);
  }

  // ---- the arena ----
  draw(t, dt) {
    const V = this.view, g = V.g, m = this.shown, cam = V.cam, d = V.d, plan = this.phase === 'orders', u = plan && this.sel != null ? this.unit(this.sel) : null; V.tickN = (V.tickN || 0) + 1; V.now = t; g.setTransform(d, 0, 0, d, 0, 0); V.drawSky(t); g.save(); g.translate(V.w / 2, V.h / 2); g.scale(cam.z, cam.z); g.translate(-cam.x, -cam.y); V.drawUnder(m);
    const way = u ? new Set(this.ways[u.id].map(p => p.x + ',' + p.y)) : null, o = u && this.orders[u.id], foes = u ? new Set(this.inReach(u).map(v => v.x + ',' + v.y)) : null, who = m.units.map(u => ({ u, a: this.actors.get(u.id) })).filter(q => q.a.fade > 0).sort((p, q) => p.a.x + p.a.y - q.a.x - q.a.y);
    for (let k = 0; k <= 12; k++) {
      for (let x = Math.max(0, k - 6); x <= Math.min(k, 6); x++) {
        const y = k - x, i = y * 12 + x, land = landAt(m, x, y), [px, py] = iso(x, y), up = A.lift(land), key = x + ',' + y, n = m.nests.find(n => n.x === x && n.y === y); if (V.was[i] !== land) { if (V.was[i]) V.pop[i] = t; V.was[i] = land; }
        const age = t - (V.pop[i] ?? -9), sq = age < .4 && !V.calm ? 1 + Math.sin(age / .4 * Math.PI) * .22 : 1; A.tile(g, land, (x * 7 + y * 13 + m.seed) % 4, A.HIGH.has(land) || !!n, px - A.OX, py - A.OY * sq + (sq - 1) * 30, A.TW, A.TH * sq); if (sq === 1) V.edges(m, x, y, land, (x * 7 + y * 13 + m.seed) % 4, px, py); if (land === 'lake') V.water(m, x, y, px, py, up, t); if (!V.calm) V.ambient(land, px, py - up, dt, true);
        if (way?.has(key)) V.ring(px, py, up, '#ffffffb0', '#ffffff2c', .88); if (o && o.x === x && o.y === y) V.ring(px, py, up, TINT[0], TINT[0] + '66', .9); if (foes?.has(key)) V.ring(px, py, up, '#ff5a6a', '#ff5a6a40', .92);
        if (n) { g.save(); g.translate(px, py - up); A.nest(g); A.nestFront(g); this.flag(g, n.side, t + x); g.restore(); }
      }
      for (const q of who) if (Math.ceil(q.a.x + q.a.y - .02) === k && !q.a.fly) this.creature(g, q, t);
    }
    for (const q of who) if (q.a.fly) this.creature(g, q, t);
    if (plan) for (const v of this.mine()) this.arrow(g, v, this.orders[v.id], t);
    for (const q of who) this.meter(g, q, t, plan);
    V.paintBits(dt); g.restore(); V.frame();
  }
  flag(g, side, t) { const c = side === null ? '#cfc6e6' : TINT[side], w = this.view.calm ? 0 : Math.sin(t * 3) * 2; g.save(); g.translate(17, -2); g.strokeStyle = '#4a2f22'; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -40); g.stroke(); g.fillStyle = c; g.strokeStyle = '#2b1c4a'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, -40); g.quadraticCurveTo(9, -42 + w, 19, -35 + w); g.quadraticCurveTo(10, -31 + w, 0, -26); g.closePath(); g.fill(); g.stroke(); g.restore(); }
  creature(g, { u, a }, t) {
    const [x, y] = iso(a.x, a.y), j = a.shake ? Math.sin(t * 60) * 5 * a.shake : 0; g.save(); g.globalAlpha = a.fade; g.save(); g.translate(x, y - this.ground(a.x, a.y)); g.strokeStyle = TINT[u.side]; g.fillStyle = TINT[u.side] + '55'; g.lineWidth = this.sel === u.id && this.phase === 'orders' ? 3.4 : 2; g.beginPath(); g.ellipse(0, 0, 20, 9.500, 0, 0, TAU); g.fill(); g.stroke(); g.restore();
    g.translate(j, 0); this.view.dragon(this.shown, { ...u, x: -9, y: -9, genes: { ...(u.genes || { coat: u.kind, wing: u.kind, mark: 'plain' }), size: .74 * (u.genes?.size || 1) } }, a, t, { ground: (s, x, y) => this.ground(x, y) });
    if (this.guards?.has(u.id)) { const q = 1 + (this.view.calm ? 0 : Math.sin(t * 5) * .04); g.translate(x, y - a.z - 28); g.scale(q, q); const l = g.createRadialGradient(0, 0, 12, 0, 0, 40); l.addColorStop(0, 'rgba(190,233,255,0)'); l.addColorStop(.8, 'rgba(190,233,255,.32)'); l.addColorStop(1, 'rgba(235,250,255,.85)'); g.fillStyle = l; g.beginPath(); g.ellipse(0, 0, 37, 40, 0, 0, TAU); g.fill(); }
    g.restore();
  }
  meter(g, { u, a }, t, plan) { // energy, and what it has been told to do
    if (a.fade < 1) return; const [x, y] = iso(a.x, a.y), top = y - a.z - 73; g.save(); g.translate(x, top); g.fillStyle = '#2b1c4ae0'; g.beginPath(); g.roundRect(-19, 0, 38, 8, 4); g.fill(); g.fillStyle = TINT[u.side]; const w = 35 * u.hp / u.max; if (w > 0) { g.beginPath(); g.roundRect(-17.500, 1.500, Math.max(4, w), 5, 2.500); g.fill(); }
    if (u.mate != null && this.shown.units[u.mate].hp > 0) { g.fillStyle = '#ff7fa0'; g.beginPath(); g.moveTo(24, 8); g.bezierCurveTo(16, 3, 20, -2, 24, 2); g.bezierCurveTo(28, -2, 32, 3, 24, 8); g.fill(); }
    const o = plan && u.side === 0 && this.orders[u.id]; if (o?.done) { g.translate(0, -15); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 12, 0, TAU); g.fill(); g.scale(.72, .72); g.translate(-12, -12); g.strokeStyle = '#38275f'; g.lineWidth = 2.6; g.lineCap = g.lineJoin = 'round'; for (const p of icon(o.act)) g.stroke(p); } g.restore();
  }
  arrow(g, u, o, t) { // where it will go, and whom it is aiming at
    const p = this.ways[u.id].find(p => p.x === o.x && p.y === o.y), at = (x, y) => { const [a, b] = iso(x, y); return [a, b - this.ground(x, y)]; }, dash = (pts, c) => { g.strokeStyle = '#2b1c4a99'; g.lineCap = g.lineJoin = 'round'; for (const [w, s] of [[6, '#2b1c4a88'], [3, c]]) { g.lineWidth = w; g.strokeStyle = s; g.setLineDash([7, 7]); g.lineDashOffset = this.view.calm ? 0 : -t * 22; g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.stroke(); } g.setLineDash([]); };
    if (p?.path.length) { const pts = [at(u.x, u.y), ...p.path.map(q => at(...q))]; dash(pts, TINT[0]); const [x, y] = pts.at(-1); g.fillStyle = TINT[0]; g.beginPath(); g.ellipse(x, y, 7, 3.600, 0, 0, TAU); g.fill(); }
    const v = o.aim != null && o.act !== 'guard' && this.unit(o.aim); if (v && v.hp > 0) dash([at(o.x, o.y), at(v.x, v.y)], '#ff5a6a');
  }
}
