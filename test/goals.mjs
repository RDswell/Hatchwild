// The Book: every goal can be reached, pays once, and older islands get credit for what they have already done.
import assert from 'node:assert/strict';
import * as G from '../src/sim.js';
import { CHAPTERS, GOALS, GIFTS, check, next, progress, finished, family } from '../src/goals.js';
import { KINDS, CREATURES } from '../src/creatures.js';

assert.equal(GOALS.length, 28); assert.equal(new Set(GOALS.map(g => g.id)).size, 28);
{ // a new island: nothing yet, and always something to try next
  const s = G.newGame(4); assert.equal(check(s).goals.length, 0); assert.equal(next(s).g.id, 'hatch'); for (const g of GOALS) { const n = progress(s, g); assert.ok(n >= 0 && n < g.of, g.id); }
  const seen = []; const n = { id: 1, x: 2, y: 2, p: 0, kind: 'fire', stage: 2, name: 'Ember', trust: 0, petT: 0, temper: 'bold' }, m = { ...n, id: 2, x: 8, y: 8, kind: 'frost', name: 'Rime' }; s.nextId = 9;
  const step = f => { f(); const w = s.wonder, r = check(s); assert.equal(s.wonder - w, r.goals.reduce((a, g) => a + g.pay, 0)); seen.push(...r.goals.map(g => g.id)); assert.equal(check(s).goals.length, 0, 'a goal pays once'); return r; };
  step(() => { n.stage = 0; s.nests.push(n); s.found.fire = 1; }); step(() => s.ate = 3); step(() => n.trust = 3); let r = step(() => n.stage = 2); assert.equal(r.chapters.length, 0); assert.ok(finished(s, CHAPTERS[0])); assert.equal(next(s).g.id, 'four');
  step(() => s.won = true); step(() => KINDS.slice(0, 8).forEach(k => s.found[k] = 1)); step(() => s.size = 12); step(() => s.family = true); assert.ok(s.shows.rainbow);
  step(() => { s.nests.push(m); s.dates = 1; }); step(() => s.bonds.push({ a: 1, b: 2, level: 3, love: 120, wait: 0, strain: 0, egg: 0 })); step(() => s.nests.push({ ...n, id: 3, x: 5, y: 5, name: 'Kid', parents: [1, 2] })); step(() => s.nests.push({ ...n, id: 4, x: 10, y: 3, name: 'Grandkid', parents: [3, 7] })); assert.ok(s.shows.butterflies);
  step(() => G.matchDone(s, [1], 1, 2)); assert.ok(!s.goals.keen); step(() => G.matchDone(s, [1], 0, 1)); step(() => G.matchDone(s, [1], 0, 2)); step(() => n.ribbons = 5); assert.ok(s.shows.pennants);
  step(() => n.gem = { kind: 'sun', level: 1 }); step(() => n.gem.level = 2); step(() => { for (const [i, x, y] of [[5, 2, 10], [6, 5, 10], [7, 10, 10]]) s.nests.push({ ...n, id: i, x, y, name: 'F' + i }); for (const n of s.nests) { n.trust = 99; G.prepare(s, n.x, n.y, CREATURES[n.kind].land); n.gem = { kind: 'sun', level: 3 }; } }); step(() => n.gem.level = 3);
  step(() => KINDS.slice(0, 12).forEach(k => s.found[k] = 1)); step(() => s.ancient = { kind: 'roc', p: 0 }); step(() => { s.ancient = null; s.elders.roc = 1; }); step(() => s.elders = { roc: 1, turtle: 1, serpent: 1 }); assert.ok(s.shows.signs); step(() => s.paired = 1); step(() => s.visits = 1); step(() => s.swaps = 1); step(() => s.twins = 1); assert.equal(seen.length + GOALS.filter(g => !s.goals[g.id]).length, 28); assert.deepEqual(GOALS.filter(g => !s.goals[g.id]).map(g => g.id), [], 'every goal can be reached'); assert.equal(next(s), null); assert.ok(CHAPTERS.every(c => finished(s, c)) && GIFTS.every(k => s.shows[k]));
  // Putting a keepsake away is remembered, and goals stay reached when life moves on
  s.shows.rainbow = false; s.shows.lanterns = true; s.nests = [s.nests[0]]; const t = G.load(G.save(s)); assert.equal(check(t).goals.length, 0); assert.equal(t.shows.rainbow, false); assert.ok(!('lanterns' in t.shows));
  const f = family({ ...s, nests: [n, m, { ...n, id: 3, parents: [1, 2], name: 'Kid' }, { ...n, id: 4, parents: [3, 7], name: 'Grandkid' }], gone: { 7: { name: 'Far', kind: 'baku', parents: [] } }, bonds: [], pals: [] }, { id: 4, parents: [3, 7], kind: 'fire' }); assert.deepEqual([f.parents.map(p => p.name), f.grand.map(p => p.name), f.kids.length], [['Kid', 'Far'], ['Ember', 'Rime'], 0]);
}
{ // an island from 0.8: credit for everything already done, all at once
  const s = G.newGame(5); s.found = Object.fromEntries(KINDS.slice(0, 9).map(k => [k, 1])); s.nests.push({ id: 1, x: 2, y: 2, p: 0, kind: 'fire', stage: 2, name: 'Ember', trust: 9, petT: 0, temper: 'bold' }); s.ate = 20; s.matches = 2; for (const k of ['beat', 'paired', 'visits', 'swaps', 'twins', 'goals', 'shows', 'elders', 'ancient']) delete s[k];
  const t = G.load(G.save(s)), r = check(t); assert.deepEqual(r.goals.map(g => g.id).sort(), ['eight', 'grown', 'hatch', 'heart', 'play', 'snack']); assert.equal(r.chapters.length, 0);
}
console.log('ok  28 goals in seven chapters can all be reached and pay once; older islands get credit; family trees reach back to grandparents');
