// The Ancients: each is possible on real islands with the game's own helper, warms only while all is well, and helps for ever.
import assert from 'node:assert/strict';
import * as G from '../src/sim.js';
import * as F from '../src/afar.js';
import { CREATURES, KINDS, ELDERS } from '../src/creatures.js';

const flies = KINDS.filter(k => CREATURES[k].flies), walk = KINDS.filter(k => !CREATURES[k].flies);
function island(seed, count, wishes) { // a full island, made the way the game does it
  const r = G.rng(seed), mix = l => l.map(k => [r(), k]).sort((a, b) => a[0] - b[0]).map(a => a[1]), s = G.newGame(seed); s.size = G.MAX; s.wonder = 9000; s.nextId = 50; let id = 1;
  for (const kind of [...mix(flies).slice(0, 5), ...mix(walk)].slice(0, count)) { const w = CREATURES[kind].wishes, n = { id: id++, x: -9, y: -9, p: 0, kind, stage: 2, name: kind, trust: 0, petT: 0, temper: 'bold', ...(wishes && w ? { wish: w[Math.floor(r() * w.length)] } : {}) }; s.nests.push(n); const p = G.plan(s, kind, n); if (!p) { s.nests.pop(); continue; } G.settle(s, n, p.x, p.y); }
  KINDS.slice(0, 12).forEach(k => s.found[k] = 1); return s;
}
const tally = {}; let slow = 0;
for (const [count, wishes] of [[8, true], [10, true]]) for (let seed = 1; seed <= 12; seed++) for (const kind of Object.keys(ELDERS)) {
  const s = island(seed, count, wishes), ok = s.nests.filter(n => G.home(s, n).ok), key = `${kind} ${count}`, t = performance.now(), land = G.ready(s, kind); slow = Math.max(slow, performance.now() - t); assert.ok(ok.every(n => G.home(s, n).ok), 'the helper upset someone');
  tally[key] ||= [0, 0, 0]; tally[key][0]++; if (land) tally[key][1]++; if (G.suits(s, kind)) tally[key][2]++;
}
console.log('    ', Object.entries(tally).map(([k, [n, l, a]]) => `${k}: land right ${l} of ${n}, all right ${a}`).join('; '), `(slowest ${Math.round(slow)} ms)`);
for (const [k, [n, l]] of Object.entries(tally)) assert.ok(l >= n * .75, k + ' is too hard');

{ // calling, waiting, warming, hatching
  let s; for (let seed = 1; ; seed++) { s = island(seed, 8, false); if (G.ready(s, 'roc') && G.suits(s, 'roc')) break; assert.ok(seed < 60); } const found = s.found; s.found = {}; assert.equal(G.noElder(s, 'roc'), 'young'); s.found = found; assert.ok(!G.callElder(s, 'toString')); assert.ok(G.callElder(s, 'roc')); assert.equal(s.wonder, 8400); assert.equal(G.noElder(s, 'turtle'), 'busy');
  const run = n => { const out = []; for (let i = 0; i < n; i++) out.push(...G.tick(s, 1)); return out; }; run(100); assert.ok(s.ancient.p >= 95); const shape = G.shape(s); s.high = s.high.map(() => 0); run(5); const p = s.ancient.p; run(60); assert.equal(s.ancient.p, p, 'it waits while the island is wrong'); assert.ok(!s.ancient.ok);
  G.reshape(s, shape); const t = G.load(G.save(s)); assert.ok(Math.abs(t.ancient.p - p) < 1e-9); const r = G.away(t, 3600); assert.ok(r.events.some(e => e.type === 'ancient' && e.kind === 'roc')); assert.deepEqual(t.elders, { roc: 1 }); assert.equal(t.ancient, null); assert.equal(G.elderCost(t), 1000); assert.equal(G.noElder(t, 'roc'), 'here');
  t.high = t.high.map(() => 0); G.tick(t, 1); assert.deepEqual(G.load(G.save(t)).elders, { roc: 1 }, 'an Ancient never leaves');
}
{ // what they give
  const s = island(3, 6, false), n = s.nests[0], need = G.room(s, n).need, pay = G.pay(s, n); s.elders = { turtle: 1 }; assert.equal(G.room(s, n).need, Math.max(2, need - 1)); s.elders = { serpent: 1 }; assert.equal(G.pay(s, n), Math.round(pay * 1.25));
  const grow = e => { const s = G.newGame(3), n = { id: 1, x: 3, y: 3, p: 0, kind: 'fire', stage: 0, name: 'a', trust: 0, petT: 0, temper: 'bold' }; s.nests.push(n); G.prepare(s, 3, 3, 'volcano'); s.elders = e; G.tick(s, 1); return n.p; }; assert.ok(Math.abs(grow({ roc: 1 }) / grow({}) - 1.5) < 1e-9);
  s.elders = { turtle: 1 }; s.ancient = { kind: 'roc', p: 300, ok: true }; const v = F.cleanIsle(JSON.parse(JSON.stringify(F.snapshot(s)))); assert.deepEqual([v.elders, v.ancient.kind, v.ancient.p], [{ turtle: 1 }, 'roc', 300]); const odd = JSON.parse(JSON.stringify(F.snapshot(s))); odd.elders = { __proto__x: 1, dragon: 1 }; odd.ancient = { kind: 'constructor' }; const w = F.cleanIsle(odd); assert.deepEqual([w.elders, w.ancient], [{}, null]);
  const old = JSON.parse(G.save(G.newGame(1))); delete old.elders; delete old.ancient; const u = G.load(JSON.stringify(old)); assert.deepEqual([u.elders, u.ancient], [{}, null]);
}
console.log('ok  every Ancient is possible, warms only while the whole island suits it, never leaves, and helps as promised');
