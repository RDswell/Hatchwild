// Scripted players finish whole games, so a change that breaks the game is caught.
import assert from 'node:assert/strict';
import * as G from '../src/sim.js';
import { Life, doing } from '../src/life.js';
import { LAND, CREATURES, KINDS as ALL, DRAGONS as KINDS, EGGS, EGG_TYPES } from '../src/creatures.js';
const DRAGON_EGG = EGGS.dragon.hatch;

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
    if (plan.length < 4) { if (!G.held(s)) G.buyEgg(s); if (G.held(s)) { const i = plan.length, [x, y] = places[i]; plan.push({ x, y, land: CREATURES[order[i]].land }); G.place(s, x, y); log.push(s.time); } }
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
    const s = G.newGame(1); s.eggs.dragon = 4; tend(s, spots.map(([x, y], i) => ({ x, y, land: CREATURES[o[i]].land })));
    spots.forEach(([x, y]) => G.place(s, x, y)); if (G.away(s, 7200).events.some(e => e.type === 'sulk')) upset++;
  }
  console.log(`    ${upset} of ${orders.length} set-and-forget islands end up with someone sulking`); assert.ok(upset > 8);
}

// 4. Nobody gets stuck, whatever they do; saves survive; numbers stay sane
for (let seed = 1; seed <= 150; seed++) {
  let s = G.newGame(seed); const r = G.rng(seed * 7), n = k => Math.floor(r() * k);
  for (let i = 0; i < 1500; i++) {
    const x = n(s.size), y = n(s.size);
    switch (n(8)) { case 0: case 1: case 2: G.brush(s, G.TOOLS[n(6)], x, y); break; case 3: G.place(s, x, y, EGG_TYPES[n(3)]); break; case 4: if (r() < .02) s.wonder += 200; G.buyEgg(s, EGG_TYPES[n(3)]); break; case 5: if (r() < .1) G.buyLand(s); break; case 6: if (s.nests.length) G.move(s, s.nests[n(s.nests.length)], x, y); break; default: G.tick(s, n(30)); }
    if (i % 300 === 0) { const t = G.load(G.save(s)); assert.deepEqual(t, JSON.parse(JSON.stringify(s))); s = t; }
    assert.ok(s.wonder >= 0 && G.held(s) >= 0 && s.size <= G.MAX);
  }
  for (const a of s.nests) for (const b of s.nests) assert.ok(a === b || Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) >= 2);
  // From any mess there is still a way on: an egg in hand, one in a nest, income, or a gift on its way
  G.away(s, 900 + G.FREE_EGG * 2); assert.ok(G.held(s) || s.wonder >= G.eggCost(s) || G.earning(s) || s.nests.some(k => !k.kind), 'stuck, seed ' + seed);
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

// 6. Saves from 0.1 still load, and trust and snacks behave
{
  const s = G.newGame(4); s.nests.push({ id: 1, x: 2, y: 1, p: 0, kind: 'fire', stage: 2, name: 'Ember' }); const old = JSON.parse(G.save(s)); for (const k of ['snacks', 'snackT', 'snackN', 'petted', 'ate', 'family']) delete old[k]; old.eggs = 2;
  const t = G.load(JSON.stringify(old)); assert.ok(t); assert.equal(t.eggs.dragon, 2); for (const [x, y] of [[1, 1], [2, 1], [3, 1], [1, 2], [2, 2], [3, 2], [1, 0], [2, 0], [3, 0]]) shapeTo(t, x, y, 'volcano');
  const n = t.nests[0]; assert.equal(G.earning(t), 15); assert.equal(G.pet(t, n), 1); assert.equal(G.pet(t, n), 0); G.away(t, 65); assert.equal(G.pet(t, n), 1); G.away(t, 65); assert.equal(G.pet(t, n), 2); assert.equal(G.earning(t), 16);
  G.away(t, 3600); assert.equal(t.snacks.length, G.SNACK_MAX); t.snacks[0].kind = 'fire'; const w = t.wonder, k = t.snacks[0], r = G.eat(t, n, k.id); assert.ok(r.fav && t.wonder === w + 6 && t.snacks.length === 2); assert.equal(G.eat(t, n, k.id), null);
}
console.log('ok  0.1 saves, trust, snacks');

// 7. An hour in the life of four dragons, with the land changing under them
{
  const did = {}, visited = new Set(); let ate = 0, called = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const r = G.rng(seed), s = tidy(orders[seed], spots, 1, seed % 3 ? 3600 : 900).s, life = new Life(G.rng(seed + 50)); if (seed > 6) s.size = 12; let mess = 0;
    for (let i = 0; i < 3600 * 10; i++) {
      for (const e of life.update(s, .1)) if (e.type === 'eat' && G.eat(s, s.nests.find(n => n.id === e.a.id), e.id)) ate++; if (i % 10 === 0) G.tick(s, 1);
      if (seed % 2 && i % 200 === 0 && r() < .5) { mess++; G.brush(s, G.TOOLS[Math.floor(r() * 6)], Math.floor(r() * s.size), Math.floor(r() * s.size)); } if (seed % 4 === 1 && i % 6000 === 0) G.move(s, s.nests[0], Math.floor(r() * s.size), Math.floor(r() * s.size));
      if (i % 700 === 0 && s.snacks.length && life.call(s, s.snacks[0])) called++;
      for (const a of life.all.values()) { did[doing(a)] = (did[doing(a)] || 0) + 1; assert.ok(a.x >= 0 && a.y >= 0 && a.x <= s.size - 1 && a.y <= s.size - 1 && Number.isFinite(a.z) && Math.abs(a.z) < 130, JSON.stringify(a)); if (a.act !== 'go') visited.add(seed + ':' + a.id + ':' + a.x + ',' + a.y); }
    }
    assert.equal(life.all.size, s.nests.filter(n => n.kind).length);
  }
  const all = Object.values(did).reduce((a, b) => a + b); console.log('    ' + Object.entries(did).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / all * 100).toFixed(1)}%`).join(', '));
  for (const k of ['napping', 'flying', 'swimming', 'playing chase', 'nuzzling a friend', 'play fighting', 'showing off', 'eating', 'sulking', 'out for a walk']) assert.ok(did[k], 'never seen ' + k); assert.ok(ate > called * .6, `${ate} of ${called} snacks`);
  console.log(`ok  12 hours of dragon life: ${ate} snacks eaten, ${visited.size} places sat in`);
}

// 8. The simple way: pick a creature, take the suggested spot, let the game shape the land. Nobody touches a brush.
{
  let four = 0, kept = 0, total = 0, born = 0;
  for (const [i, o] of orders.entries()) {
    const s = G.newGame(i + 1); if (i % 2) s.size = 8;
    for (const k of o) { const was = G.save(s), p = G.plan(s, k); assert.equal(G.save(s), was, 'planning must change nothing'); assert.ok(p, 'no spot for ' + k); s.eggs.dragon = 1; const n = G.place(s, p.x, p.y); G.prepare(s, p.x, p.y, CREATURES[k].land); assert.equal(G.preview(s, n.x, n.y).kind, k); for (let j = 0; j < 400 && !n.kind; j++) { G.warmEgg(s, n); G.tick(s, 1); } if (n.kind === k) born++; }
    G.away(s, 3600); const ok = s.nests.filter(n => n.kind && G.home(s, n).ok).length; kept += ok; total += 4; if (ok === 4) four++;
  }
  console.log(`ok  the simple way hatches ${born} of ${total} as chosen, and leaves ${kept} content once grown; all four on ${four} of ${orders.length} islands`); assert.equal(born, total); assert.ok(kept / total > .8);
}

// 9. No comment has swallowed code after it on the same line, which once stopped the game's clock
{
  const { readFileSync, readdirSync } = await import('node:fs'), dir = new URL('../src/', import.meta.url), bad = [];
  for (const f of readdirSync(dir)) readFileSync(new URL(f, dir), 'utf8').split('\n').forEach((l, i) => { const c = l.match(/(?:^|\s)\/\/ (.*)$/)?.[1]; if (c && /;\s*[}]*\s*$|=>|\w\(.*\);/.test(c)) bad.push(`${f}:${i + 1} ${c.slice(-60)}`); });
  assert.deepEqual(bad, []); console.log('ok  no code hidden in comments');
}
