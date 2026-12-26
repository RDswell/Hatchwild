// Two pretend phones visit each other, date and swap eggs while the link keeps dropping. Then: nonsense from outside is harmless.
import assert from 'node:assert/strict';
import * as G from '../src/sim.js';
import * as F from '../src/afar.js';
import { Friend } from '../src/versus.js';
import { Life } from '../src/life.js';
import { KINDS, EGG_TYPES } from '../src/creatures.js';

const wait = ms => new Promise(ok => setTimeout(ok, ms));
function island(seed, kinds) { const s = G.newGame(seed); s.size = 12; kinds.forEach((kind, i) => { const p = G.plan(s, kind); s.nests.push({ id: s.nextId++, x: p.x, y: p.y, p: 0, kind, stage: 2, name: kind + seed, trust: 0, petT: 0, temper: 'bold', genes: { coat: kind, wing: kind, mark: 'plain', size: 1 } }); G.prepare(s, p.x, p.y, 'meadow'); }); return s; }
const eggs = s => EGG_TYPES.reduce((a, t) => a + s.eggs[t], 0) + s.heir.length;
function wire(r, faults) {
  const ends = [], net = { up: true, life: 0, drops: 0 };
  const Link = class { constructor(on) { this.on = on; this.i = ends.push(this) - 1; this.way = []; } host() { this.on.code('BCDFG'); } join() { setTimeout(() => ends.forEach(e => e.on.open()), 1); }
    send(m) { if (!net.up || this.shut) return; this.way.push([net.life, JSON.stringify(m)]); const to = ends[1 - this.i]; setTimeout(() => { const [l, t] = this.way.shift(); if (net.life === l && !to.shut) to.on.message(JSON.parse(t)); }, r() * 3);
      if (faults && r() < .06) { net.up = false; net.life++; net.drops++; setTimeout(() => ends.forEach(e => e.on.lost()), 0); setTimeout(() => { net.up = true; ends.forEach(e => e.on.back()); }, 4); } }
    close() { this.shut = true; } };
  return { Link, net };
}
const team = [0, 1, 2].map(i => ({ kind: KINDS[i], name: 'N' }));
let drops = 0, dates = 0, swaps = 0;
for (let seed = 1; seed <= 30; seed++) {
  const r = G.rng(seed), { Link, net } = wire(r, seed > 5), isles = [island(seed, ['fire', 'griffin', 'kitsune']), island(seed + 100, ['frost', 'unicorn', 'baku'])]; isles[0].eggs.hoof = 2; isles[1].eggs.fur = 1; isles[1].eggs.dragon = 0;
  const all = () => eggs(isles[0]) + eggs(isles[1]), P = isles.map((s, i) => { const p = { s, got: 0, sw: 0 }; const go = () => p.t = new F.Trip(s, i, v => p.f.link.send({ v }), { isle() {}, asked() { setTimeout(() => p.t.answer(true), 1); }, answered(x) { p.said = x; }, courted(x) { p.court = x; }, swap() {}, swapped() { p.sw++; } });
    p.f = new Friend(Link, team, { code() {}, start: () => assert.fail('a match began'), visit() { go(); p.t.begin(); }, trip: m => p.t.hear(m), ready() {}, turn() {}, wants() {}, lost() {}, back() { p.t?.again(); }, left() {}, odd: () => assert.fail('odd'), fail: w => assert.fail(w) }, i ? 'match' : 'visit'); return p; });
  P[0].f.host(); P[1].f.join('BCDFG'); const until = async (f, what) => { for (let i = 0; i < 3000 && !f(); i++) await wait(2); assert.ok(f(), what + ' got stuck, seed ' + seed); };
  await until(() => P.every(p => p.t?.them), 'arriving');
  // Date, by turns, until they are mates and each island has an egg
  const a = isles[0].nests[0], b = isles[1].nests[0]; let k = 0; const before = all();
  while (!isles[0].heir.length || !isles[1].heir.length) { const i = k++ % 2, p = P[i], n = [a, b][i]; assert.ok(k < 12); p.said = undefined; await until(() => p.t.other(F.uid(isles[1 - i], [b, a][i].id)), 'seeing'); assert.ok(p.t.invite(n, p.t.other(F.uid(isles[1 - i], [b, a][i].id)))); await until(() => p.said !== undefined, 'a date'); assert.ok(p.said); dates++; }
  assert.deepEqual([isles[0].pals[0].level, isles[1].pals[0].level, isles[0].heir.length, isles[1].heir.length], [3, 3, 1, 1]); assert.equal(all(), before + 2); assert.equal(isles[0].pals[0].love, isles[1].pals[0].love);
  assert.deepEqual([...isles[0].heir[0].kinds].sort(), [...isles[1].heir[0].kinds].sort()); assert.equal(G.nameOf(isles[0], isles[0].heir[0].parents[1]), b.name);
  // Taken now, both here and there
  assert.equal(G.noDate(isles[0], a, isles[0].nests[1]), 'taken'); assert.equal(F.why(isles[0], a, P[0].t.other(F.uid(isles[1], isles[1].nests[1].id))), 'taken');
  await until(() => P[0].t.other(F.uid(isles[1], b.id)).mate, 'news'); assert.equal(F.why(isles[0], isles[0].nests[1], P[0].t.other(F.uid(isles[1], b.id))), 'taken by another');
  // Swap a love egg for a furred one: both must agree, nothing is lost or doubled
  const total = all(); P[0].t.put(isles[0].heir[0]); P[1].t.put('fur'); await until(() => P[0].t.theirs.egg === 'fur' && P[1].t.theirs.egg?.kinds, 'offering'); P[seed % 2].t.agree(); await wait(8); assert.equal(P[0].sw + P[1].sw, 0, 'one side alone cannot swap'); P[1 - seed % 2].t.agree();
  await until(() => P.every(p => p.sw === 1), 'swapping'); await wait(20); assert.equal(all(), total); assert.deepEqual([isles[0].eggs.fur, isles[1].eggs.fur, isles[0].heir.length, isles[1].heir.length], [1, 0, 0, 2]); swaps++;
  // The swapped egg still knows its parents: one of them lives on its new island
  const e = isles[1].heir[1]; assert.ok(e.parents.includes(b.id)); assert.ok(e.parents.some(id => G.nameOf(isles[1], id) === a.name));
  // Changing an offer cancels an agreement; a present needs a yes too
  P[0].t.put('hoof'); await until(() => P[1].t.theirs.egg === 'hoof', 'offering'); P[1].t.agree(); await until(() => P[0].t.theirOk, 'agreeing'); P[0].t.put(null); await until(() => P[1].t.theirs.egg === null, 'changing'); assert.equal(P[1].t.ok, null); await wait(15); assert.equal(all(), total);
  P[0].t.put('hoof'); await until(() => P[1].t.theirs.egg === 'hoof', 'offering'); P[1].t.agree(); await until(() => P[0].t.theirOk === P[0].t.key(), 'agreeing'); P[0].t.agree(); await until(() => P.every(p => p.sw === 2), 'giving'); await wait(20); assert.deepEqual([isles[0].eggs.hoof, isles[1].eggs.hoof, all()], [1, 1, total]);
  // Everything survives a save, and the love eggs hatch
  for (const s of isles) { const t = G.load(G.save(s)); assert.equal(t.pals.length, s.pals.length); assert.equal(eggs(t), eggs(s)); }
  { const s = isles[1], h = s.heir[0], p = G.plan(s, h.kinds[0], null, h); if (p) { const n = G.place(s, p.x, p.y, h); G.settle(s, n, p.x, p.y, h.kinds[0]); for (let i = 0; i < 400 && !n.kind; i++) G.tick(s, 1); assert.ok(n.kind); const other = P[0].t; other.them = F.cleanIsle(F.snapshot(s)); const kid = other.other(F.uid(s, n.id)); kid.stage = 2; assert.equal(F.why(isles[0], a, kid), 'kin', 'a parent on another island is family'); } }
  P.forEach(p => p.f.leave()); drops += net.drops;
}
console.log(`ok  visits: ${dates} dates led 30 couples to an egg on each island, and ${swaps * 2} eggs changed hands safely, though the link dropped ${drops} times`);

{ // Copies of islands: true to life, and nonsense is refused or cleaned
  const s = island(7, ['fire', 'kelpie', 'baku', 'jackalope']); G.place(s, G.plan(s, 'frost').x, G.plan(s, 'frost').y); s.nests[0].name = '<img src=x onerror=alert(1)>'; const wire = () => JSON.parse(JSON.stringify(F.snapshot(s))), t = F.cleanIsle(wire()); assert.ok(t); assert.equal(t.nests[0].name.length, 14);
  for (let y = 0; y < s.size; y++) for (let x = 0; x < s.size; x++) assert.equal(G.landAt(t, x, y), G.landAt(s, x, y));
  for (const bad of [null, 3, {}, [], { ...wire(), size: 99 }, { ...wire(), high: [1] }, { ...wire(), wet: wire().wet.map(() => 'x') }, { ...wire(), nests: [{ ...wire().nests[0], kind: 'constructor' }] }, { ...wire(), nests: [{ ...wire().nests[0], x: 1.5 }] }, { ...wire(), nests: [{ ...wire().nests[0], uid: 'a b' }] }, { ...wire(), nests: [wire().nests[0], wire().nests[0]] }]) assert.equal(F.cleanIsle(bad), null);
  for (const bad of [null, 'gold', 4, {}, { kinds: ['fire'] }, { kinds: ['fire'], genes: { coat: 'x' }, parents: [{}, {}] }]) assert.equal(F.cleanEgg(bad), null);
  // Half an hour with a guest on the island: nobody gets lost, and the guest changes nothing
  const g = { ...t.nests[1], id: 900001, guest: true, x: 5, y: 5, kind: 'fire', effect: 0 }, u = { ...t, nests: [...t.nests, g] }; for (let y = 0; y < s.size; y++) for (let x = 0; x < s.size; x++) assert.equal(G.landAt(u, x, y), G.landAt(s, x, y)); const life = new Life(G.rng(3)); for (let i = 0; i < 18000; i++) { life.update(u, .1); for (const a of life.all.values()) assert.ok(Number.isFinite(a.x + a.y + a.z) && a.x > -1 && a.y > -1 && a.x < 12 && a.y < 12); }
  const old = G.newGame(1); delete old.pals; assert.deepEqual(G.load(G.save(old)).pals, []);
  console.log('ok  a visitor sees the island as it is, and strange messages cannot harm it');
}
