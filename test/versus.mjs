// Two pretend phones play whole matches over a bad connection: messages arrive late, and the link drops again and again.
import assert from 'node:assert/strict';
import * as B from '../src/battle.js';
import { rng } from '../src/sim.js';
import { KINDS } from '../src/creatures.js';
import { Friend, Duel, cleanTeam, turned, sum } from '../src/versus.js';

const wait = ms => new Promise(ok => setTimeout(ok, ms));
function wire(r, faults) { // a pair of links; everything still on its way is lost whenever the connection drops
  const ends = [], net = { up: true, life: 0, drops: 0, log: [] };
  const Link = class { constructor(on) { this.on = on; this.i = ends.push(this) - 1; } host() { this.on.code('BCDFG'); } join() { setTimeout(() => ends.forEach(e => e.on.open()), 1); }
    send(m) { if (!net.up || this.shut) return; const to = ends[1 - this.i], life = net.life, text = JSON.stringify(m);
      net.log.push([this.i, m]); (this.way ||= []).push([life, text]); setTimeout(() => { const [l, t] = this.way.shift(); if (net.life === l && !to.shut) to.on.message(JSON.parse(t)); }, r() * 3); // late, but in order
      if (faults && r() < .05) { net.up = false; net.life++; net.drops++; setTimeout(() => ends.forEach(e => e.on.lost()), 0); setTimeout(() => { net.up = true; ends.forEach(e => e.on.back()); }, 4); } }
    close() { this.shut = true; } };
  return { Link, net };
}
const some = r => { const l = [...KINDS]; return [0, 1, 2].map(i => ({ kind: l.splice(Math.floor(r() * l.length), 1)[0], name: 'N' + i, temper: 'bold', mate: r() < .5 ? [1, 0, null][i] : null })).map((u, i, t) => ({ ...u, mate: u.mate != null && t[u.mate].mate === i ? u.mate : null })); };
let drops = 0, turns = 0, matches = 0;
for (let seed = 1; seed <= 40; seed++) {
  const r = rng(seed), { Link, net } = wire(r, seed > 5), ends = [[], []], phones = [0, 1].map(i => {
    const p = { m: null }, act = () => { const o = B.think(B.copy(p.m), 0, 0, r); setTimeout(() => p.f.duel.lock(p.m.turn, o), r() * 4); }, team = some(r);
    p.f = new Friend(Link, team, { code() {}, ready() {}, wants() {}, lost() {}, back() {}, left() { p.left = true; }, fail(w) { assert.fail(w); }, odd() { assert.fail('the phones disagree, seed ' + seed); },
      start(theirs, s) { p.m = B.newMatch([cleanTeam(team), theirs], s); act(); },
      turn(t, theirs) { assert.equal(t, p.m.turn); const mine = JSON.parse(p.f.duel.mine[t].text); B.resolve(p.m, { ...mine, ...theirs }); p.f.duel.check(t, sum(p.m, p.f.seat)); turns++; if (!p.m.over) return act(); ends[i].push(sum(p.m, p.f.seat)); if (ends[i].length < 2) setTimeout(() => p.f.again(), r() * 4); } }); return p;
  });
  phones[0].f.host(); phones[1].f.join('BCDFG'); for (let i = 0; i < 4000 && (ends[0].length < 2 || ends[1].length < 2); i++) await wait(2);
  assert.equal(ends[0].length, 2, 'a match got stuck, seed ' + seed); assert.deepEqual(ends[0], ends[1]); matches += 2; drops += net.drops;
  // Nobody shows their orders before holding the other side's sealed ones
  const seal = {}; for (const [i, m] of net.log) { const k = m.r + '/' + m.t; if (m.h) seal[i + k] = 1; if (m.o) assert.ok(seal[1 - i + k], 'orders shown too early'); }
}
console.log(`ok  two phones agree on all ${matches} matches (${turns / 2} turns), though the link dropped ${drops} times`);

// A changed message is caught, and nonsense is harmless
{
  let odd = 0, got = 0; const sent = [], d = new Duel(0, m => sent.push(m), { ready() {}, turn() { got++; }, odd() { odd++; } }), e = new Duel(1, m => sent.push(m), { ready() {}, turn() {}, odd() {} });
  await e.lock(1, { 0: { x: 1, y: 1, act: 'guard', aim: null } }); const lock = sent.pop(); await d.lock(1, {}); await d.hear(lock); await d.hear({ t: 1, o: '{"0":{"x":2,"y":2,"act":"pounce"}}', k: e.mine[1].salt }); assert.deepEqual([odd, got], [1, 0]);
  for (const bad of [null, 5, [], [{}, {}, {}], [{ kind: 'fire' }, { kind: '__proto__' }, { kind: 'fire' }]]) assert.equal(cleanTeam(bad), null);
  const t = cleanTeam([{ kind: 'fire', name: 'x'.repeat(99), hp: 999, str: 99, mate: 1 }, { kind: 'frost', mate: 2, genes: { coat: 'evil' } }, { kind: 'water', mate: 1 }]); assert.deepEqual(t.map(u => u.mate), [null, 2, 1]); assert.equal(t[0].name.length, 14); assert.equal(t[0].str, undefined); assert.equal(t[1].genes, undefined);
  assert.deepEqual(turned({ 0: { x: 0, y: 6, act: 'pounce', aim: 4 }, 1: { x: 9, y: 0, act: 'guard' }, 2: { x: 1, y: 1, act: 'win' }, 5: { x: 1, y: 1, act: 'guard' } }), { 3: { x: 6, y: 0, act: 'pounce', aim: 1 } });
  const m = B.newMatch([t, t], 3); B.resolve(m, { ...turned({ 0: { x: 0, y: 0, act: 'pounce', aim: 3 } }) }); assert.equal(m.turn, 2);
  console.log('ok  changed orders are caught, and a strange message cannot make a team stronger');
}
