// What two phones say to each other during a match. Each runs the same rules with its own team as the first side, so
// only orders travel. Both lock in their orders before either can see the other's. Never touches the page.
import { KINDS, TEMPERS } from './creatures.js';
import { cleanGenes, cleanName } from './afar.js';
import { landAt, cleanGem } from './sim.js';
import { SIZE, TURNS, ACTS } from './battle.js';

const LAST = SIZE - 1, whole = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
// The other phone's team, checked: strength comes from this phone's own tables, never from the message
export function cleanTeam(t) {
  if (!Array.isArray(t) || t.length !== 3 || !t.every(u => u && KINDS.includes(u.kind))) return null;
  return t.map((u, i) => {
    const j = u.mate;
    return { kind: u.kind, name: cleanName(u.name, u.kind), temper: TEMPERS[u.temper] ? u.temper : 'bold', ribbons: whole(u.ribbons, 1, 1e6) ? u.ribbons : 0,
      genes: cleanGenes(u.genes), gem: cleanGem(u.gem), mate: whole(j, 0, 2) && j !== i && t[j].mate === i ? j : null };
  });
}
// Orders as the other phone sees them, turned half round to fit this one
export function turned(list) {
  const out = {}; if (!list || typeof list !== 'object') return out;
  for (let i = 0; i < 3; i++) { const o = list[i]; if (!o || !whole(o.x, 0, LAST) || !whole(o.y, 0, LAST) || !(ACTS.includes(o.act) || o.act === 'duet')) continue; out[i + 3] = { x: LAST - o.x, y: LAST - o.y, act: o.act, aim: whole(o.aim, 3, 5) ? o.aim - 3 : null }; }
  return out;
}
// The state of a match in one line, the same on both phones
export function sum(m, seat) {
  const f = (x, y) => seat ? [LAST - x, LAST - y] : [x, y], out = [m.turn, m.over?.win === -1 ? 'draw' : m.over ? m.over.win ^ seat : '-'];
  for (const s of [seat, 1 - seat]) { out.push(m.points[s], +m.duet[s]); for (const u of m.units.filter(u => u.side === s)) out.push(u.kind, u.hp, ...(u.hp > 0 ? f(u.x, u.y) : [])); }
  const nests = m.nests.map(n => n.side === null ? '-' : n.side ^ seat); out.push(...(seat ? nests.reverse() : nests));
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) out.push(landAt(m, ...f(x, y))[0] + landAt(m, ...f(x, y)).length); return out.join(' ');
}
const hash = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join('');
const sealed = (seat, turn, salt, text) => hash([seat, turn, salt, text].join('|'));

// One match. Every message can be sent twice without harm, so after a lost connection both simply say it all again.
export class Duel { // on: { ready(turn), turn(turn, orders), odd() }
  constructor(seat, send, on) { Object.assign(this, { seat, send, on, mine: {}, theirs: {}, sums: {}, last: 0 }); }
  async lock(turn, orders) {
    const text = JSON.stringify(orders), salt = [...crypto.getRandomValues(new Uint32Array(4))].join('-');
    this.mine[turn] = { text, salt, h: await sealed(this.seat, turn, salt, text) }; this.last = Math.max(this.last, turn); this.tell(turn);
  }
  tell(turn) { const a = this.mine[turn]; if (!a) return; this.send({ t: turn, h: a.h }); if (this.theirs[turn]?.h) this.open(turn); }
  open(turn) { const a = this.mine[turn]; if (a) this.send({ t: turn, o: a.text, k: a.salt }); }
  check(turn, text) { const q = this.sums[turn] ||= {}; q.mine = text; this.send({ t: turn, s: text }); this.compare(q); }
  compare(q) { if (q.mine && q.theirs && q.mine !== q.theirs && !this.off) { this.off = true; this.on.odd(); } }
  again() { for (let t = Math.max(1, this.last - 1); t <= this.last; t++) { this.tell(t); if (this.sums[t]?.mine) this.send({ t, s: this.sums[t].mine }); } }
  async hear(m) {
    const t = m.t; if (this.off || !whole(t, 1, TURNS)) return; const b = this.theirs[t] ||= {};
    if (typeof m.s === 'string') { const q = this.sums[t] ||= {}; q.theirs = m.s; this.compare(q); }
    if (typeof m.h === 'string') { if (!b.h) { b.h = m.h; this.on.ready(t); } if (b.h === m.h) this.open(t); }
    if (typeof m.o === 'string' && b.h && this.mine[t] && !b.done) {
      if (await sealed(1 - this.seat, t, m.k, m.o) !== b.h) { if (!this.off) { this.off = true; this.on.odd(); } return; } if (b.done) return; b.done = true;
      let list = null; try { list = JSON.parse(m.o); } catch { /* treated as no orders */ } this.on.turn(t, turned(list));
    }
  }
}

// An evening with a friend: the link, both teams, and as many matches as you both like
export class Friend { // mode: 'match' or 'visit', chosen by the host. on: { code, start(team, seed), visit, trip(message), wants, ready, turn, lost, back, left, odd, fail }
  constructor(Link, team, on, mode = 'match') {
    this.on = on; this.mode = mode; this.team = team; this.round = 0; this.hello = {}; this.duels = {}; this.begun = -1;
    this.link = new Link({ code: c => on.code(c), open: () => { this.met = true; this.greet(); }, message: m => this.hear(m), lost: () => on.lost(), back: () => { this.greet(); this.duels[this.round - 1]?.again(); this.duels[this.round]?.again(); on.back(); }, fail: w => on.fail(w) });
  }
  host() { this.seat = 0; this.link.host(); } join(code) { this.seat = 1; this.link.join(code); }
  greet() { this.seed ??= Math.floor(Math.random() * 1e9); this.link.send({ r: this.round, team: this.team, seed: this.seed, mode: this.mode }); this.start(); }
  again() { this.round++; this.seed = null; this.greet(); }
  start() {
    const h = this.hello[this.round]; if (!h || !this.met || this.begun === this.round) return; this.begun = this.round; const r = this.round; if (this.mode === 'visit') return this.on.visit();
    this.duel = this.duels[r] = new Duel(this.seat, m => this.link.send({ r, ...m }), { ready: t => this.on.ready(t), turn: (t, o) => r === this.round && this.on.turn(t, o), odd: () => r === this.round && this.on.odd() });
    this.on.start(h.team, this.seat ? h.seed : this.seed);
  }
  hear(m) {
    if (m.bye) { this.link.close(); return this.on.left(); }
    if (m.v) return this.mode === 'visit' && this.begun >= 0 ? this.on.trip(m.v) : undefined;
    if (!whole(m.r, 0, 1e6)) return;
    if (m.team) { const team = cleanTeam(m.team); if (!team || !whole(m.seed, 0, 1e9)) return this.on.odd(); if (this.hello[m.r]) return; if (this.seat) this.mode = m.mode === 'visit' ? 'visit' : 'match'; this.hello[m.r] = { team, seed: m.seed }; if (m.r > this.round) this.on.wants(); return this.start(); }
    this.duels[m.r]?.hear(m);
  }
  leave() { this.link.send({ bye: 1 }); this.link.close(); }
}
