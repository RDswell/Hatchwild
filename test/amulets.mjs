// Amulets: what each jewel does, what it costs, and that it never helps in a match.
import assert from 'node:assert/strict';
import * as G from '../src/sim.js';
import * as F from '../src/afar.js';
import { newMatch } from '../src/battle.js';
import { cleanTeam } from '../src/versus.js';
import { JEWELS, KINDS, CREATURES } from '../src/creatures.js';

const mk = (...l) => { const s = G.newGame(3); s.size = 12; s.wonder = 5000; s.nextId = 99; s.nests = l.map(([kind, x, y, more], i) => ({ id: i + 1, x, y, p: 0, kind, stage: 2, name: kind, trust: 0, petT: 0, temper: 'bold', ...more })); for (const n of s.nests) if (n.kind) G.prepare(s, n.x, n.y, CREATURES[n.kind].land); return s; }, wear = (kind, level) => ({ gem: { kind, level } });
{ // buying, hearts, changing, and the money back
  const s = mk(['fire', 3, 3, { stage: 1 }]), n = s.nests[0]; assert.equal(G.noGem(s, n), 'young'); assert.ok(!G.setGem(s, n, 'sun')); n.stage = 2; assert.ok(!G.setGem(s, n, 'constructor'));
  assert.ok(G.setGem(s, n, 'sun')); assert.equal(s.wonder, 5000 - 120); assert.equal(G.noGem(s, n), 'hearts'); assert.ok(!G.setGem(s, n, 'sun')); n.trust = G.HEARTS[2]; assert.ok(G.setGem(s, n, 'sun')); assert.equal(G.noGem(s, n), 'hearts'); n.trust = G.HEARTS[4]; assert.ok(G.setGem(s, n, 'sun')); assert.equal(G.noGem(s, n), 'top');
  assert.equal(s.wonder, 5000 - 1120); assert.ok(G.setGem(s, n, 'home')); assert.deepEqual(n.gem, { kind: 'home', level: 3 }); assert.equal(s.wonder, 5000 - 1120 - G.RECUT); const t = G.load(G.save(s)); assert.deepEqual(t.nests[0].gem, n.gem); s.wonder = 0; assert.ok(!G.setGem(s, n, 'sun')); G.goodbye(s, n); assert.equal(s.wonder, G.GOODBYE + 1120);
  t.nests[0].gem = { kind: 'home', level: 9 }; assert.equal(G.load(G.save(t)).nests[0].gem, undefined);
}
for (const level of [1, 2, 3]) {
  { const a = mk(['fire', 3, 3]), b = mk(['fire', 3, 3, wear('sun', level)]); assert.equal(G.pay(b, b.nests[0]) - G.pay(a, a.nests[0]), [4, 8, 14][level - 1]); }
  { const b = mk(['fire', 3, 3, wear('home', level)]); assert.equal(G.room(b, b.nests[0]).need, 8 - level); }
  { const b = mk(['griffin', 3, 3, { wish: 'quiet', ...wear('pearl', level) }], ['phoenix', 5, 3]); assert.ok(G.home(b, b.nests[0]).granted); const c = mk(['fire', 3, 3, wear('pearl', level)], ['frost', 5, 3]); assert.equal(G.room(c, c.nests[0]).need, level > 1 ? 8 : 10); assert.equal(G.room(c, c.nests[1]).need, 10); }
  { const run = g => { const s = mk(['griffin', 6, 6, g], [null, 8, 6, { egg: 'dragon', need: 1e6, stage: 0 }]); G.prepare(s, 9, 6, 'lake'); const e = s.nests[1]; G.prepare(s, 8, 6, 'lake'); assert.ok(G.preview(s, e.x, e.y, 'dragon').kind); e.p = 0; G.tick(s, 1); return e.p; }; assert.ok(Math.abs(run(wear('spring', level)) / run({}) - 1 - level * .5) < 1e-9); }
  { const run = g => { const s = mk(['fire', 3, 3, g], ['griffin', 8, 8]); return G.date(s, s.nests[0], s.nests[1])?.more; }; assert.ok(Math.abs(run(wear('rose', level)) / run({}) - 1 - level * .5) < 1e-9); }
}
{ // a couple kept apart quarrels, unless one wears the finest dream pearl
  for (const [g, sad] of [[{}, true], [wear('pearl', 2), true], [wear('pearl', 3), false]]) { const s = mk(['fire', 2, 2, g], ['griffin', 9, 9]); s.bonds.push({ a: 1, b: 2, love: 70, level: 2, wait: 0, strain: 0, quarrel: false, egg: 0 }); for (let i = 0; i < 200; i++) G.tick(s, 1); assert.equal(s.bonds[0].quarrel, sad); }
}
{ // seen on visits and in matches, but no stronger there
  const s = mk(['fire', 3, 3, wear('rose', 3)]), t = F.cleanIsle(JSON.parse(JSON.stringify(F.snapshot(s)))); assert.deepEqual(t.nests[0].gem, { kind: 'rose', level: 3 });
  for (const kind of KINDS.slice(0, 4)) for (const gem of Object.keys(JEWELS)) { const plain = [0, 1, 2].map(() => ({ kind, name: 'A', mate: null })), team = cleanTeam(plain.map(u => ({ ...u, gem: { kind: gem, level: 3 } }))); assert.equal(team[0].gem.kind, gem); const strip = m => JSON.stringify(m.units.map(u => ({ ...u, gem: 0, genes: 0, temper: 0, ribbons: 0 }))); assert.equal(strip(newMatch([team, team], 5)), strip(newMatch([cleanTeam(plain), cleanTeam(plain)], 5))); }
  assert.equal(cleanTeam([0, 1, 2].map(() => ({ kind: 'fire', gem: { kind: '__proto__', level: 1 } })))[0].gem, undefined);
}
console.log('ok  five jewels at three levels each do what they say, old and odd saves load, and none of them helps in a match');
