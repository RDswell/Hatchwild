// Thousands of scripted matches, to catch anything that wins too often, and to check that both sides are treated alike.
import assert from 'node:assert/strict';
import * as B from '../src/battle.js';
import { rng } from '../src/sim.js';
import { sum } from '../src/versus.js';
import { KINDS, CREATURES } from '../src/creatures.js';

const flip = u => ({ ...u, x: 6 - u.x, y: 6 - u.y }), pick = (r, n = 3) => { const l = [...KINDS]; return Array.from({ length: n }, () => l.splice(Math.floor(r() * l.length), 1)[0]).map(kind => ({ kind, name: kind, mate: null })); };
const play = (teams, seed, lv = [1, 1], watch) => { const m = B.newMatch(teams, seed), r = rng(seed * 7 + 1); while (!m.over) { const o = { ...B.think(m, 0, lv[0], r), ...B.think(m, 1, lv[1], r) }, ev = B.resolve(m, o); watch?.(m, o, ev); const l = B.alive(m).map(u => u.x + ',' + u.y); assert.equal(new Set(l).size, l.length, 'two on one tile, seed ' + seed); assert.ok(m.turn <= B.TURNS); } return m; };

// 1. Mirror image: swap the sides and everything comes out the same, mirrored. So neither side, nor either phone, has an edge.
for (let seed = 1; seed <= 400; seed++) {
  const r = rng(seed), a = pick(r), b = pick(r); if (seed % 3 === 0) { a[0].mate = 1; a[1].mate = 0; } if (seed % 4 === 0) { b[1].mate = 2; b[2].mate = 1; }
  const m = B.newMatch([a, b], seed), w = B.newMatch([b, a], seed);
  assert.equal(sum(w, 1), sum(m, 0), 'the arena depends on who is playing, not on who sits where');
  while (!m.over) {
    const o = { ...B.think(m, 0, 0, r), ...B.think(m, 1, 0, r) }, p = {}; for (const [id, q] of Object.entries(o)) p[(+id + 3) % 6] = { ...flip(q), aim: q.aim == null ? null : (q.aim + 3) % 6 };
    const again = B.copy(m); B.resolve(again, o); B.resolve(m, o); assert.deepEqual(again, m, 'the same orders must always give the same result'); B.resolve(w, p); assert.equal(sum(w, 1), sum(m, 0), 'both phones must see the same match');
    assert.deepEqual(w.points, [m.points[1], m.points[0]], 'seed ' + seed); for (const u of m.units) { const v = w.units[(u.id + 3) % 6], f = flip(u); assert.deepEqual([v.kind, v.hp, u.hp > 0 ? v.x : 0, u.hp > 0 ? v.y : 0], [u.kind, u.hp, u.hp > 0 ? f.x : 0, u.hp > 0 ? f.y : 0], `seed ${seed} turn ${m.turn}`); }
    const spots = B.alive(m).map(u => u.x + ',' + u.y); assert.equal(new Set(spots).size, spots.length, 'two on one tile'); for (const u of B.alive(m)) assert.ok(u.x >= 0 && u.y >= 0 && u.x < 7 && u.y < 7);
  }
}
console.log('ok  both sides are treated alike, and results never depend on luck');

// 2. Each move beats one and loses to one
{
  const duel = (p, q) => { const m = B.newMatch([[{ kind: 'frost', name: 'a', mate: null }], [{ kind: 'frost', name: 'b', mate: null }]], 1); m.wet.fill(1); m.temp.fill(0); m.high.fill(0); const [a, b] = m.units; Object.assign(a, { x: 2, y: 3, id: 0 }); Object.assign(b, { x: 4, y: 3, id: 1 }); m.units = [a, b]; const ha = a.hp, hb = b.hp; B.resolve(m, { 0: { act: p }, 1: { act: q } }); return (hb - b.hp) - (ha - a.hp); };
  assert.ok(duel('pounce', 'breath') > 3 && duel('breath', 'guard') > 3 && duel('guard', 'pounce') > 0); for (const a of B.ACTS) assert.equal(duel(a, a), 0); console.log('ok  pounce beats breath, breath beats guard, guard beats pounce');
}
// 3. Balance: many matches between random teams
const N = +process.argv[2] || 500, win = {}, games = {}, used = {}, why = {}; let turns = 0, first = 0, draws = 0, went = {};
for (let i = 1; i <= N; i++) {
  const r = rng(i * 31), a = pick(r), b = pick(r), m = play([a, b], i, [1, 1], (m, o) => { for (const q of Object.values(o)) used[q.act] = (used[q.act] || 0) + 1; }); turns += m.turn; why[m.over.why] = (why[m.over.why] || 0) + 1; if (m.over.win === -1) draws++; else if (m.over.win === 0) first++;
  for (const u of m.units) { games[u.kind] = (games[u.kind] || 0) + 1; win[u.kind] = (win[u.kind] || 0) + (m.over.win === -1 ? .5 : m.over.win === u.side ? 1 : 0); went[u.kind] = (went[u.kind] || 0) + (u.hp > 0 ? 0 : 1); }
}
const rate = KINDS.map(k => [k, win[k] / games[k]]).sort((a, b) => b[1] - a[1]), all = Object.values(used).reduce((a, b) => a + b);
console.log(`    ${N} matches, ${(turns / N).toFixed(1)} turns each, ended by ${Object.entries(why).map(([k, v]) => `${k} ${(v / N * 100).toFixed(0)}%`).join(', ')}, draws ${draws}; first side wins ${(first / (N - draws) * 100).toFixed(0)}%`);
console.log('    wins: ' + rate.map(([k, v]) => `${k} ${(v * 100).toFixed(0)}%`).join(', ')); console.log('    moves: ' + Object.entries(used).map(([k, v]) => `${k} ${(v / all * 100).toFixed(0)}%`).join(', '));
// 4. Couples help, but are not a must; and trying harder pays
const duelTeams = (n, make, lv) => { let w = 0; for (let i = 1; i <= n; i++) { const r = rng(i * 53), k = pick(r), [a, b] = make(k), s = i % 2, m = play(s ? [b, a] : [a, b], i + 9000, s ? [lv[1], lv[0]] : lv); w += m.over.win === -1 ? .5 : m.over.win === s ? 1 : 0; } return w / n; };
const pair = k => [[{ ...k[0], mate: 1 }, { ...k[1], mate: 0 }, k[2]], k.map(u => ({ ...u }))], M = Math.max(120, N / 3 | 0), love = duelTeams(M, pair, [1, 1]), skill = [duelTeams(M / 2 | 0, k => [k, k], [1, 0]), duelTeams(M / 4 | 0, k => [k, k], [2, 1])];
console.log(`    a couple against the same three as friends wins ${(love * 100).toFixed(0)}%; Keen beats Friendly ${(skill[0] * 100).toFixed(0)}%, Fierce beats Keen ${(skill[1] * 100).toFixed(0)}%`);
if (N >= 400) { for (const [k, v] of rate) assert.ok(v > .38 && v < .62, `${k} wins ${(v * 100).toFixed(0)}%`); for (const a of B.ACTS) assert.ok(used[a] / all > .15, a + ' is hardly used'); assert.ok(love > .47 && love < .66, 'couples ' + love); assert.ok(skill[0] > .62 && skill[1] > .53); assert.ok(turns / N > 4 && turns / N < 11); console.log('ok  no creature, move or couple wins too often'); }
