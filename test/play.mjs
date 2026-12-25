// Scripted players finish whole games, so a change that breaks the game is caught.
import assert from 'node:assert/strict';
import * as G from '../src/sim.js';
import { LAND, CREATURES, KINDS, DRAGON_EGG } from '../src/creatures.js';

const where = land => { for (let w = 0; w < 4; w++) { const t = LAND[w].indexOf(land); if (t >= 0) return { w, t: t - 1 }; } };
// Nudge a tile until it feels like the wanted land, allowing for what creatures nearby do to it
function shapeTo(s, x, y, land) {
  const want = where(land);
  for (let i = 0; i < 8 && G.landAt(s, x, y) !== land; i++) {
    const f = G.feel(s, x, y);
    if (want.w === 3 && !f.high) G.brush(s, 'raise', x, y); else if (want.w < 3 && f.high) G.brush(s, 'lower', x, y);
    if (want.w < 3 && f.w !== want.w) G.brush(s, f.w < want.w ? 'wet' : 'dry', x, y);
    if (f.t !== want.t) G.brush(s, f.t < want.t ? 'warm' : 'cool', x, y);
  }
}
const mins = t => (t / 60).toFixed(0) + ' min';

// 1. Every kind of land can be made, and each egg land hatches its own dragon
for (const land of LAND.flat()) {
  const s = G.newGame(3); for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) shapeTo(s, x, y, land);
  assert.equal(G.landAt(s, 2, 2), land); G.place(s, 2, 2);
  const ev = G.away(s, 70).events; const k = DRAGON_EGG[land];
  if (k) assert.ok(ev.some(e => e.type === 'hatch' && e.n.kind === k), land); else assert.ok(!s.nests[0].kind && s.nests[0].asleep && s.nests[0].p === 0);
}
console.log('ok  12 kinds of land, 4 dragons, sleeping eggs');

// 2. All four dragons fit on the first island, but only if you think about who lives beside whom
const spots = [[1, 1], [5, 1], [1, 5], [5, 5]];
const orders = KINDS.flatMap(a => KINDS.flatMap(b => KINDS.flatMap(c => KINDS.flatMap(d => new Set([a, b, c, d]).size === 4 ? [[a, b, c, d]] : []))));
const FUSSY = ['jungle', 'snowpeak', 'lake', 'volcano'];
const tend = (s, plan) => {
  for (let y = 0; y < s.size; y++) for (let x = 0; x < s.size; x++) {
    // Shared tiles go to whoever is easiest to upset
    const p = plan.reduce((b, p) => { const d = Math.max(Math.abs(p.x - x), Math.abs(p.y - y)) + FUSSY.indexOf(p.land) / 10; return d < 3 && (!b || d < b.d) ? { d, land: p.land } : b; }, null);
    if (p) shapeTo(s, x, y, p.land);
  }
};
// places[i] is the corner for the i-th egg, order[i] the dragon wanted there
function tidy(order, places, seed, limit = 3 * 3600) {
  const s = G.newGame(seed), plan = [], log = [];
  while (!s.won && s.time < limit) {
    if (plan.length < 4) { if (!s.eggs) G.buyEgg(s); if (s.eggs) { const i = plan.length, [x, y] = places[i]; plan.push({ x, y, land: CREATURES[order[i]].land }); G.place(s, x, y); log.push(s.time); } }
    tend(s, plan); G.tick(s, 5);
  }
  return { s, log };
}
{
  const good = [], bad = [];
  for (const o of orders) (tidy(o, spots, 1).s.won ? good : bad).push(o);
  console.log(`    ${good.length} of ${orders.length} corner layouts work even when tended`);
  assert.ok(good.length >= 2, 'too hard'); assert.ok(bad.length >= 4, 'too easy');
  // Whatever hatches first, second and so on, there is a layout that wins
  let lo = 1e9, hi = 0, fewest = 24;
  for (const o of orders) {
    const wins = orders.map(g => tidy(o, o.map(k => spots[g.indexOf(k)]), 2, 3600)).filter(t => t.s.won); assert.ok(wins.length, 'could not finish ' + o);
    fewest = Math.min(fewest, wins.length); for (const t of wins) { lo = Math.min(lo, t.s.time); hi = Math.max(hi, t.s.time); }
    if (o === orders[0]) console.log('    eggs placed at', wins[0].log.map(mins).join(', '));
  }
  console.log(`ok  all ${orders.length} hatching orders can win on the first island (at least ${fewest} layouts each), in ${mins(lo)} to ${mins(hi)}`);
}
// 3. Shaping once and walking away is not enough
{
  let upset = 0;
  for (const o of orders) {
    const s = G.newGame(1); s.eggs = 4; tend(s, spots.map(([x, y], i) => ({ x, y, land: CREATURES[o[i]].land })));
    spots.forEach(([x, y]) => G.place(s, x, y)); if (G.away(s, 7200).events.some(e => e.type === 'sulk')) upset++;
  }
  console.log(`    ${upset} of ${orders.length} set-and-forget islands end up with someone sulking`); assert.ok(upset > 8);
}

// 4. Nobody gets stuck, whatever they do; saves survive; numbers stay sane
for (let seed = 1; seed <= 150; seed++) {
  let s = G.newGame(seed); const r = G.rng(seed * 7), n = k => Math.floor(r() * k);
  for (let i = 0; i < 1500; i++) {
    const x = n(s.size), y = n(s.size);
    switch (n(8)) { case 0: case 1: case 2: G.brush(s, G.TOOLS[n(6)], x, y); break; case 3: G.place(s, x, y); break; case 4: G.buyEgg(s); break; case 5: if (r() < .1) G.buyLand(s); break; case 6: if (s.nests.length) G.move(s, s.nests[n(s.nests.length)], x, y); break; default: G.tick(s, n(30)); }
    if (i % 300 === 0) { const t = G.load(G.save(s)); assert.deepEqual(t, JSON.parse(JSON.stringify(s))); s = t; }
    assert.ok(s.wonder >= 0 && s.eggs >= 0 && s.size <= G.MAX);
  }
  for (const a of s.nests) for (const b of s.nests) assert.ok(a === b || Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) >= 2);
  // From any mess there is still a way on: an egg in hand, one in a nest, income, or a gift on its way
  G.away(s, 900 + G.FREE_EGG * 2); assert.ok(s.eggs || s.wonder >= G.eggCost(s) || G.earning(s) || s.nests.some(k => !k.kind), 'stuck, seed ' + seed);
}
console.log('ok  150 careless players never get stuck; saves load');

// 5. Time away is capped and matches time spent watching
{
  const a = G.newGame(5); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) shapeTo(a, x, y, 'volcano'); G.place(a, 1, 1);
  const b = G.load(G.save(a)); for (let i = 0; i < 3600 * 4; i++) G.tick(a, .25); G.away(b, 3600);
  assert.equal(a.nests[0].stage, 2); assert.equal(b.nests[0].stage, 2); assert.ok(Math.abs(a.wonder - b.wonder) < 3);
  const c = G.newGame(5); G.away(c, 1e9); assert.equal(Math.round(c.time), G.AWAY_MAX);
  for (const bad of ['', '{}', 'null', '{"v":1}', G.save(a).replace('"fire"', '"cat"')]) assert.equal(G.load(bad), null);
}
console.log('ok  time away, broken saves');
