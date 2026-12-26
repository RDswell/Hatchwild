// Two islands: what a visitor may see, love between them, and swapping eggs. Never touches the page.
// Each phone only ever changes its own island. Everything that arrives from the other phone is checked first.
import * as G from './sim.js';
import { CREATURES, KINDS, EGG_TYPES, MARKS, RARE, TEMPERS, SNACKS, ELDERS } from './creatures.js';

export const REST = 30, AGAIN = 600, ROOM = 6; // seconds between dates and between eggs of one couple; love eggs you can hold
const whole = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
const word = (t, most) => String(t ?? '').replace(/\s+/g, ' ').trim().slice(0, most);
const goodId = t => typeof t === 'string' && /^[\w-]{1,24}:\d{1,12}$/.test(t);
export const cleanName = (t, kind) => word(t, 14) || CREATURES[kind].names[0];
export function cleanGenes(g) {
  const skin = c => KINDS.includes(c) || RARE.includes(c); if (!g || !skin(g.coat) || !skin(g.wing) || !MARKS.includes(g.mark)) return undefined;
  return { coat: g.coat, wing: g.wing, mark: g.mark, size: Math.min(1.2, Math.max(.8, +g.size || 1)) };
}

// Every creature has one name tag that means the same on every island: where it hatched, and its number there
export const isle = s => s.isle ||= Math.random().toString(36).slice(2, 12) || 'isle';
export const uid = (s, id) => s.gone[id]?.uid || isle(s) + ':' + id;
const mateOf = (s, n) => { const m = G.partner(s, n); return m ? uid(s, m.id) : G.afar(s, n)?.uid || null; };

// ---- what a visitor sees ----
export function snapshot(s) {
  return { size: s.size, seed: s.seed, isle: isle(s), shows: s.shows, elders: s.elders, ancient: s.ancient && { kind: s.ancient.kind, p: Math.round(s.ancient.p / G.ELDER_WARM * 20) / 20, ok: !!s.ancient.ok }, high: s.high, wet: s.wet, temp: s.temp, bonds: s.bonds.filter(l => l.level >= 2).map(l => ({ a: l.a, b: l.b, level: l.level, quarrel: l.quarrel })), snacks: s.snacks.map(k => ({ id: k.id, x: k.x, y: k.y, kind: k.kind })),
    nests: s.nests.map(n => ({ id: n.id, x: n.x, y: n.y, kind: n.kind, stage: n.stage, name: n.name, p: Math.round(n.p / (n.need || G.GROW[n.stage] || 1) * 10) / 10, temper: n.temper, genes: n.genes, gem: n.gem, ribbons: n.ribbons, ok: n.kind ? G.home(s, n).ok : undefined, egg: n.kind ? undefined : G.isHeir(n.egg) ? { kinds: n.egg.kinds, want: n.egg.want } : n.egg, uid: uid(s, n.id), kin: (n.parents || []).map(id => uid(s, id)), mate: n.kind ? mateOf(s, n) : null })) };
}
export function cleanIsle(o) {
  const N = G.MAX * G.MAX, list = (a, lo, hi) => Array.isArray(a) && a.length === N && a.every(n => whole(n, lo, hi)); if (!o || !whole(o.size, G.START, G.MAX) || !list(o.high, 0, 1) || !list(o.wet, 0, 2) || !list(o.temp, -1, 1) || !Array.isArray(o.nests) || o.nests.length > 60) return null;
  const s = { ...G.newGame(1), size: o.size, seed: whole(o.seed, 0, 1e9) ? o.seed : 1, isle: word(o.isle, 24), high: o.high, wet: o.wet, temp: o.temp, shows: Object.fromEntries(['lanterns', 'rainbow', 'butterflies', 'pennants', 'aurora', 'comets', 'signs'].map(k => [k, o.shows?.[k] === true])), elders: Object.fromEntries(Object.keys(ELDERS).filter(k => o.elders?.[k]).map(k => [k, 1])), ancient: o.ancient && Object.hasOwn(ELDERS, o.ancient.kind) ? { kind: o.ancient.kind, p: Math.min(1, Math.max(0, +o.ancient.p || 0)) * G.ELDER_WARM, ok: o.ancient.ok === true } : null, abroad: true }, ids = new Set(), take = new Set();
  for (const n of o.nests) {
    if (!n || !whole(n.id, 1, 1e8) || ids.has(n.id) || !G.inside(s, n.x, n.y) || !whole(n.x, 0, 99) || !whole(n.y, 0, 99) || take.has(n.x + ',' + n.y) || !goodId(n.uid)) return null; ids.add(n.id); take.add(n.x + ',' + n.y); const part = Math.min(1, Math.max(0, +n.p || 0));
    if (n.kind == null) { const e = n.egg, love = e && typeof e === 'object' && Array.isArray(e.kinds) && e.kinds.length < 3 && e.kinds.length && e.kinds.every(k => KINDS.includes(k)); if (!love && !EGG_TYPES.includes(e)) return null; s.nests.push({ id: n.id, x: n.x, y: n.y, kind: null, stage: 0, name: '', p: part, need: 1, uid: n.uid, egg: love ? { kinds: e.kinds, want: e.want, parents: [], genes: {} } : e }); continue; }
    if (!KINDS.includes(n.kind) || !whole(n.stage, 0, 2)) return null;
    s.nests.push({ id: n.id, x: n.x, y: n.y, kind: n.kind, stage: n.stage, name: cleanName(n.name, n.kind), p: part * (G.GROW[n.stage] || 0), temper: Object.hasOwn(TEMPERS, n.temper) ? n.temper : 'bold', genes: cleanGenes(n.genes), gem: G.cleanGem(n.gem), ribbons: whole(n.ribbons, 1, 1e6) ? n.ribbons : 0, ok: n.ok !== false, trust: 0, petT: 0, uid: n.uid, kin: (Array.isArray(n.kin) ? n.kin : []).filter(goodId).slice(0, 2), mate: goodId(n.mate) ? n.mate : null });
  }
  const live = id => s.nests.some(n => n.id === id && n.kind); s.bonds = (Array.isArray(o.bonds) ? o.bonds : []).slice(0, 60).filter(l => l && live(l.a) && live(l.b) && l.a !== l.b && whole(l.level, 2, 3)).map(l => ({ a: l.a, b: l.b, level: l.level, quarrel: !!l.quarrel, love: 60, wait: 0 }));
  s.snacks = (Array.isArray(o.snacks) ? o.snacks : []).slice(0, 5).filter(k => k && whole(k.x, 0, s.size - 1) && whole(k.y, 0, s.size - 1) && whole(k.id, 0, 1e9) && Object.hasOwn(SNACKS, k.kind)).map(k => ({ id: k.id, x: k.x, y: k.y, kind: k.kind }));
  return s;
}

// ---- love between islands ----
const known = (s, n, them) => s.pals.find(p => p.id === n.id && p.uid === them.uid) || null;
export const fondness = (s, n, them) => known(s, n, them)?.love || 0;
// Why these two can't go on a date, or '' if they can. n lives here, them on the other island.
export function why(s, n, them) {
  if (!n?.kind || !them?.kind) return 'nobody'; if (n.stage < 2 || them.stage < 2) return 'young'; const me = uid(s, n.id), up = (n.parents || []).map(id => uid(s, id)), kin = them.kin || [];
  if (them.uid === me || up.includes(them.uid) || kin.includes(me) || up.some(u => kin.includes(u))) return 'kin';
  const mine = mateOf(s, n); return mine && mine !== them.uid ? 'taken' : them.mate && them.mate !== me ? 'taken by another' : '';
}
// Remember someone from another island, so family trees keep their names
function remember(s, who) { if (who.uid.startsWith(isle(s) + ':')) { const id = +who.uid.split(':')[1]; if (s.nests.some(n => n.id === id && n.kind) || s.gone[id]) return id; } const old = Object.keys(s.gone).find(id => s.gone[id].uid === who.uid); if (old) return +old; const id = s.nextId++; s.gone[id] = { name: who.name, kind: who.kind, parents: [], uid: who.uid }; return id; }
// One date. The phone that said yes works out how it went and tells the other, which passes that in as told.
export function dated(s, n, them, told = null, before = 0) {
  let p = known(s, n, them); if (!p) s.pals.push(p = { id: n.id, uid: them.uid, name: them.name, kind: them.kind, love: 0, level: 0, laid: -1e9 }); p.name = them.name;
  const was = p.level; p.love = Math.max(p.love, told ? Math.min(3, Math.max(0, +told.love || 0)) : Math.min(3, Math.max(p.love, before) + Math.min(1.5, Math.max(.6, G.match(n, them))) * (1 + Math.max(G.jewel(n, 'rose'), G.jewel(them, 'rose')) / 2))); p.level = Math.floor(p.love + 1e-6); s.dates++;
  const lay = p.level === 3 && (told ? !!told.egg && s.time - p.laid >= 60 : s.time - p.laid >= AGAIN), out = { love: p.love, level: p.level, rose: p.level > was, egg: lay, kept: null };
  if (lay) { p.laid = s.time; s.twins++; if (s.heir.length < ROOM) { const mate = remember(s, them), r = G.rng(s.seed * 19 + n.id * 211 + mate * 37 + s.dates); s.heir.push(out.kept = { kinds: [...new Set([n.kind, them.kind])], parents: [n.id, mate], genes: G.inherit(n, them, r), temper: r() < .5 ? n.temper : them.temper, want: null }); } }
  return out;
}

// ---- eggs that change hands ----
export const packEgg = (s, e) => G.isHeir(e) ? { kinds: e.kinds, genes: e.genes, temper: e.temper, parents: e.parents.map(id => { const n = s.nests.find(m => m.id === id) || s.gone[id]; return { uid: uid(s, id), name: n?.name || 'someone', kind: n?.kind || e.kinds[0] }; }) } : e;
export function cleanEgg(e) {
  if (EGG_TYPES.includes(e)) return e; if (!e || typeof e !== 'object' || !Array.isArray(e.kinds) || !whole(e.kinds.length, 1, 2) || !e.kinds.every(k => KINDS.includes(k)) || !Array.isArray(e.parents) || e.parents.length !== 2 || !e.parents.every(p => p && goodId(p.uid) && KINDS.includes(p.kind))) return null; const genes = cleanGenes(e.genes); if (!genes) return null;
  return { kinds: [...new Set(e.kinds)], genes, temper: Object.hasOwn(TEMPERS, e.temper) ? e.temper : 'bold', parents: e.parents.map(p => ({ uid: p.uid, name: cleanName(p.name, p.kind), kind: p.kind })) };
}
const holds = (s, e) => G.isHeir(e) ? s.heir.includes(e) : s.eggs[e] > 0;
function drop(s, e) { if (!holds(s, e)) return; if (G.isHeir(e)) s.heir.splice(s.heir.indexOf(e), 1); else s.eggs[e]--; }
function gain(s, e) { if (typeof e === 'string') { s.eggs[e]++; return e; } const h = { kinds: e.kinds, genes: e.genes, temper: e.temper, parents: e.parents.map(p => remember(s, p)), want: null }; s.heir.push(h); return h; }

// ---- a visit ----
// Messages may be repeated without harm, so after a lost connection both sides simply say again what still matters.
export class Trip { // on: { isle, asked, answered(res), courted(res), swap, swapped(gave, got) }
  constructor(s, seat, send, on) { Object.assign(this, { s, seat, send, on, them: null, count: 0, out: null, ask: null, heard: 0, reply: null, offer: { v: 0, src: null }, theirs: { v: 0, egg: null }, ok: null, theirOk: null, deals: {}, done: {}, last: null }); }
  begin() { this.show(true); this.tell(); }
  again() { this.show(true); if (this.out) this.send(this.out.m); if (this.reply) this.send(this.reply); this.tell(); if (this.last) this.send({ d: this.last }); }
  show(force) { const t = JSON.stringify(snapshot(this.s)); if (!force && t === this.sent) return; this.sent = t; this.send({ i: JSON.parse(t) }); }
  mine(u) { return this.s.nests.find(n => n.kind && uid(this.s, n.id) === u); }
  other(u) { return this.them?.nests.find(n => n.kind && n.uid === u); }

  // Ask the other player whether your creature may take theirs out
  invite(n, them) { if (this.out || why(this.s, n, them)) return false; this.out = { n, them, m: { q: ++this.count, a: uid(this.s, n.id), b: them.uid, love: fondness(this.s, n, them) } }; this.send(this.out.m); return true; }
  answer(yes) {
    const k = this.ask; if (!k) return; this.ask = null; this.heard = k.q; if (!yes || why(this.s, k.n, k.them)) { this.reply = { r: k.q, no: 1 }; this.send(this.reply); return; }
    const res = dated(this.s, k.n, k.them, null, k.love); this.reply = { r: k.q, love: res.love, egg: res.egg }; this.send(this.reply); this.on.courted({ ...res, n: k.n, them: k.them }); this.show();
  }
  // ---- swapping ----
  key() { return this.seat ? `${this.theirs.v}/${this.offer.v}` : `${this.offer.v}/${this.theirs.v}`; }
  put(src) { this.offer = { v: this.offer.v + 1, src: src && holds(this.s, src) ? src : null }; this.ok = null; this.tell(); this.on.swap(); }
  full() { return typeof this.theirs.egg === 'object' && !!this.theirs.egg && this.s.heir.length - (G.isHeir(this.offer.src) ? 1 : 0) >= ROOM; }
  agree() { if (!this.offer.src && !this.theirs.egg || this.full()) return false; const k = this.ok = this.key(); this.deals[k] = { src: this.offer.src, egg: this.theirs.egg }; this.tell(); this.settle(); this.on.swap(); return true; }
  tell() { this.send({ o: this.offer.v, egg: this.offer.src ? packEgg(this.s, this.offer.src) : null, ok: this.ok }); }
  settle() { const k = this.key(); if (!this.seat && this.ok === k && this.theirOk === k && !this.done[k]) { this.last = k; this.send({ d: k }); this.commit(k); } } // the host has the last word, so both sides swap or neither does
  commit(k) { const { src, egg } = this.deals[k]; this.done[k] = true; this.s.swaps++; if (src) drop(this.s, src); const got = egg ? gain(this.s, egg) : null; this.offer = { v: this.offer.v + 1, src: null }; this.theirs = { v: this.theirs.v, egg: null }; this.ok = null; this.tell(); this.on.swapped(src, got); }

  hear(m) {
    if (!m || typeof m !== 'object') return;
    if (m.i) { const t = cleanIsle(m.i); if (t) { this.them = t; this.on.isle(); } }
    if (whole(m.q, 1, 1e6)) {
      if (m.q <= this.heard) { if (this.reply?.r === m.q) this.send(this.reply); return; } if (this.ask?.q === m.q) return; const n = this.mine(m.b), them = this.other(m.a);
      if (!n || !them || why(this.s, n, them)) { this.heard = m.q; this.reply = { r: m.q, no: 1 }; return this.send(this.reply); } this.ask = { q: m.q, n, them, love: Math.min(3, Math.max(0, +m.love || 0)) }; this.on.asked();
    }
    if (whole(m.r, 1, 1e6) && this.out?.m.q === m.r) { const { n, them } = this.out; this.out = null; if (m.no || !this.s.nests.includes(n)) return this.on.answered(null); const res = dated(this.s, n, them, m); this.on.answered({ ...res, n, them }); this.show(); }
    if (whole(m.o, 0, 1e6)) { if (m.o > this.theirs.v || m.o === this.theirs.v && !this.theirs.set) { this.theirs = { v: m.o, egg: m.egg ? cleanEgg(m.egg) : null, set: true }; if (this.ok !== this.key()) this.ok = null; } if (m.o === this.theirs.v) this.theirOk = typeof m.ok === 'string' ? m.ok : null; this.settle(); this.on.swap(); }
    if (typeof m.d === 'string' && this.seat && this.deals[m.d] && !this.done[m.d]) this.commit(m.d);
  }
}
