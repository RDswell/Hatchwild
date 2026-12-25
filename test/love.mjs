// Couples: every pair can live close and content, courting works, families are respected, and little ones take after both.
import assert from 'node:assert/strict';
import * as G from '../src/sim.js';
import { CREATURES, KINDS, TEMPERS, RARE } from '../src/creatures.js';

const adult = (s, id, kind, x, y, more) => { const n = { id, x, y, p: 0, kind, stage: 2, name: kind + id, trust: 0, petT: 0, temper: 'bold', ...more }; s.nests.push(n); return n; };
const island = (size = 9) => { const s = G.newGame(4); s.size = size; s.eggs.dragon = 0; s.nextId = 50; return s; };
const settle = (s, n, near) => { const p = G.plan(s, n.kind, n, null, near); return !!p && G.settle(s, n, p.x, p.y); };
const court = (s, a, b) => { const seen = []; for (let i = 0; i < 400; i++) { const d = G.date(s, a, b); if (d) seen.push(...d.events); seen.push(...G.away(s, 10).events); if (G.bond(s, a, b)?.level === 3) break; } return seen; };

// 1. Each of the 78 pairings, rivals included, finds a home together by letting the game suggest it
let pairs = 0, times = []; const bad = [];
for (const [i, k] of KINDS.entries()) for (const q of KINDS.slice(i)) for (const wish of [0, 1]) {
  const s = island(12), a = adult(s, 1, k, 1, 1, { wish: CREATURES[k].wishes?.[wish] }), b = adult(s, 2, q, 10, 10, { wish: CREATURES[q].wishes?.[1 - wish], temper: 'shy' });
  // They start far apart, so a wish for company can wait until they have moved in together
  const wishes = [a.wish, b.wish]; for (const n of [a, b]) if (n.wish === 'company') delete n.wish;
  assert.ok(settle(s, a), k); assert.ok(settle(s, b), q); G.tick(s, 1); if (G.noDate(s, a, b)) { bad.push('apart: ' + k + ' (' + a.wish + ') and ' + q + ' (' + b.wish + ')'); continue; }
  // Sweethearts first, then move in together
  for (let j = 0; j < 60 && !G.partner(s, a); j++) { G.date(s, a, b); G.away(s, 46); } assert.equal(G.partner(s, a), b, `${k} and ${q} never became sweethearts`);
  [a.wish, b.wish] = wishes;
  let ok = settle(s, b, a) && G.home(s, a).ok && G.home(s, b).ok; if (!ok) ok = settle(s, a, b) && G.home(s, a).ok && G.home(s, b).ok; if (!ok) for (let j = 0; j < 4 && !ok; j++) { settle(s, j % 2 ? a : b, j % 2 ? b : a); ok = G.home(s, a).ok && G.home(s, b).ok; }
  if (!(ok && G.apart(a, b) <= G.NEAR)) { bad.push(`${k} (${a.wish}) and ${q} (${b.wish})`); continue; }
  const t = s.time; court(s, a, b); assert.equal(G.bond(s, a, b).level, 3); times.push(s.time / 60); G.away(s, 300); assert.equal(s.heir.length, 1); assert.deepEqual(s.heir[0].parents, [1, 2]);
  const e = s.heir[0]; for (const want of e.kinds) { const t = G.load(G.save(s)), f = t.heir[0], p = (f.want = want, G.plan(t, want, null, f)); assert.ok(p, 'no spot for the egg'); const n = G.place(t, p.x, p.y, f); G.prepare(t, p.x, p.y, CREATURES[want].land); assert.equal(t.heir.length, 0); G.away(t, 1000); assert.equal(n.kind, want, `${k} and ${q}`); assert.deepEqual(n.genes, e.genes); assert.ok(TEMPERS[n.temper]); assert.ok(G.kin(t, n, t.nests[0]) && G.kin(t, t.nests[1], n)); }
  pairs++;
}
assert.deepEqual(bad, []);
console.log(`ok  all ${pairs / 2} pairings can court, live together and raise either parent's kind; mates after ${Math.min(...times).toFixed(0)} to ${Math.max(...times).toFixed(0)} minutes`);

// 2. Couples form only when you choose them; the young and the family are left out
{
  const s = island(), a = adult(s, 1, 'fire', 1, 1), b = adult(s, 2, 'griffin', 4, 1); settle(s, a); settle(s, b, a); G.away(s, 3600 * 3); assert.equal(G.bond(s, a, b).level, 1, 'friends at most, without a date'); assert.equal(G.partner(s, a), null);
  G.away(s, 60); const d = G.date(s, a, b); assert.ok(d.events.some(e => e.type === 'bond' && e.level === 2)); assert.equal(G.noDate(s, a, b), 'soon');
  const kid = adult(s, 3, 'fire', 7, 7, { parents: [1, 2] }), sib = adult(s, 4, 'griffin', 7, 4, { parents: [1, 9] }), grand = adult(s, 5, 'fire', 4, 7, { parents: [3, 8] }), young = adult(s, 6, 'water', 1, 7, { stage: 1 });
  for (const [p, q] of [[a, kid], [kid, sib], [a, grand]]) { assert.ok(G.kin(s, p, q)); assert.equal(G.noDate(s, p, q), 'kin'); assert.equal(G.date(s, p, q), null); } assert.equal(G.noDate(s, young, b), 'young'); assert.deepEqual(G.played(s, young, b), []);
  G.goodbye(s, kid); assert.ok(G.kin(s, a, grand), 'family is remembered after a goodbye'); assert.equal(G.nameOf(s, 3), 'fire3');
}
// 3. Quarrels come from being kept apart, and always mend
{
  const s = island(12), a = adult(s, 1, 'frost', 1, 1), b = adult(s, 2, 'thunderbird', 4, 1); settle(s, a); settle(s, b, a); court(s, a, b); const pay = G.pay(s, a); const home = [b.x, b.y]; s.heir = [];
  assert.ok(G.move(s, b, 11, 11)); G.prepare(s, 11, 11, 'snowpeak'); let ev = G.away(s, 400).events; assert.ok(ev.some(e => e.type === 'quarrel')); assert.equal(G.pay(s, a), pay - G.PAIR_PAY - G.FRIEND_PAY); assert.equal(G.bond(s, a, b).level, 3);
  G.move(s, b, ...home); ev = G.away(s, 120).events; assert.ok(ev.some(e => e.type === 'mended')); G.part(s, a, b); assert.equal(G.partner(s, a), null);
}
// 4. Looks really do come from both sides
{
  const a = { kind: 'fire', genes: { coat: 'fire', wing: 'fire', mark: 'stripes', size: 1.1 } }, b = { kind: 'frost', genes: { coat: 'frost', wing: 'frost', mark: 'plain', size: .9 } }, r = G.rng(3), c = {}; for (let i = 0; i < 4000; i++) { const g = G.inherit(a, b, r); assert.ok(g.size >= .86 && g.size <= 1.16); const k = RARE.includes(g.coat) || RARE.includes(g.wing) ? 'rare' : g.coat === g.wing ? 'one parent' : 'mixed'; c[k] = (c[k] || 0) + 1; }
  assert.ok(c.mixed > 2800 && c['one parent'] > 300 && c.rare > 100); console.log(`ok  choice, family, quarrels; little ones: ${Object.entries(c).map(([k, v]) => `${k} ${(v / 40).toFixed(0)}%`).join(', ')}`);
}
