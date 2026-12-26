// Can twelve different creatures, all grown, live content on the full island? A solver looks for layouts,
// trying different sets of wishes. Run with a number to try that many sets.
import assert from 'node:assert/strict';
import * as G from '../src/sim.js';
import { Life, doing } from '../src/life.js';
import { CREATURES, KINDS, LAND, EGGS, FAMILY } from '../src/creatures.js';
const SHAPES = LAND.flatMap((row, w) => [0, 1, 2].map(t => ({ high: w === 3 ? 1 : 0, wet: w === 3 ? 1 : w, temp: t - 1 })));
const put = (s, i, h) => { s.high[i] = h.high; s.wet[i] = h.wet; s.temp[i] = h.temp; };
const GIVES = { water: ['lake', 'ice', 'hotspring'], heights: ['crag', 'snowpeak', 'volcano'], woods: ['jungle', 'snowywood'], flowers: ['meadow'] }, ASK = { water: 2, heights: 2, woods: 3, flowers: 3 };

// Shape the whole island as well as possible for where the nests are, and say how far from perfect it is
export function furnish(s) {
  const wants = new Map(), cells = [];
  for (const n of s.nests) wants.set(n, G.room(s, n).need);
  for (let y = 0; y < s.size; y++) for (let x = 0; x < s.size; x++) {
    const i = y * G.MAX + x, can = {}; for (const h of SHAPES) { put(s, i, h); can[G.landAt(s, x, y)] ??= h; }
    cells.push({ i, x, y, can, near: s.nests.filter(n => can[CREATURES[n.kind].land] && Math.max(Math.abs(n.x - x), Math.abs(n.y - y)) <= G.REACH) });
  }
  cells.sort((a, b) => a.near.length - b.near.length); const spare = [];
  for (const c of cells) {
    const gain = {}; for (const n of c.near) if (wants.get(n) > 0) gain[CREATURES[n.kind].land] = (gain[CREATURES[n.kind].land] || 0) + 1 + wants.get(n) * .1;
    const land = Object.keys(gain).sort((a, b) => gain[b] - gain[a])[0]; if (!land) { spare.push(c); put(s, c.i, c.can.meadow || c.can.heath || c.can.dune || Object.values(c.can)[0]); continue; }
    put(s, c.i, c.can[land]); for (const n of c.near) if (CREATURES[n.kind].land === land) wants.set(n, wants.get(n) - 1);
  }
  for (const n of s.nests) if (GIVES[n.wish] && !G.home(s, n).granted) for (const c of spare) {
    if (Math.max(Math.abs(n.x - c.x), Math.abs(n.y - c.y)) > 3) continue; const l = GIVES[n.wish].find(l => c.can[l]); if (!l) continue; const was = { high: s.high[c.i], wet: s.wet[c.i], temp: s.temp[c.i] }, ok = s.nests.filter(m => G.home(s, m).ok).length;
    put(s, c.i, c.can[l]); if (s.nests.filter(m => G.home(s, m).ok).length < ok) put(s, c.i, was); if (G.home(s, n).granted) break;
  }
  return s.nests.reduce((a, n) => { const h = G.home(s, n); return a + Math.max(0, h.need - h.have) + (h.granted ? 0 : 2.5); }, 0);
}
export function solve(kinds, wishes, size, seed, tries = 2500) {
  const r = G.rng(seed), s = G.newGame(seed); s.size = size; s.eggs.dragon = 0; s.nests = [];
  kinds.forEach((k, i) => { let x, y; do { x = Math.floor(r() * size); y = Math.floor(r() * size); } while (!G.canNest(s, x, y)); s.nests.push({ id: i + 1, x, y, p: 0, kind: k, stage: 2, name: k, wish: wishes[k], trust: 0, petT: 0 }); });
  let cost = furnish(s), n = 0;
  for (; n < tries && cost > 0; n++) {
    const heat = 2.2 * (1 - n / tries) + .05, a = s.nests[Math.floor(r() * s.nests.length)], old = [a.x, a.y]; let b = null;
    if (r() < .3) { b = s.nests[Math.floor(r() * s.nests.length)]; [a.x, a.y, b.x, b.y] = [b.x, b.y, a.x, a.y]; } else { const far = r() < .4 ? size : 2, x = Math.max(0, Math.min(size - 1, a.x + Math.round((r() * 2 - 1) * far))), y = Math.max(0, Math.min(size - 1, a.y + Math.round((r() * 2 - 1) * far))); if (!G.move(s, a, x, y)) continue; }
    const c = furnish(s); if (c <= cost || r() < Math.exp((cost - c) / heat)) cost = c; else { if (b) [b.x, b.y] = [a.x, a.y]; [a.x, a.y] = old; }
  }
  if (cost) cost = furnish(s); return { s, cost, n };
}
export const picture = s => Array.from({ length: s.size }, (_, y) => Array.from({ length: s.size }, (_, x) => { const n = G.nestAt(s, x, y); return (n ? n.kind.slice(0, 4).toUpperCase() : G.landAt(s, x, y).slice(0, 4)).padEnd(5); }).join('')).join('\n');

if (process.argv[1]?.endsWith('family.mjs')) {
  const sets = +process.argv[2] || 6; let done = 0, steps = 0;
  for (let i = 0; i < sets; i++) {
    const r = G.rng(i * 71 + 5), fur = KINDS.filter(k => CREATURES[k].egg === 'fur'), rest = KINDS.filter(k => !fur.includes(k)), who = i % 2 ? [...fur, ...rest.sort(() => r() - .5).slice(0, FAMILY - fur.length)] : rest, wishes = Object.fromEntries(KINDS.filter(k => CREATURES[k].wishes).map(k => [k, CREATURES[k].wishes[Math.floor(r() * 2)]])); let best = null;
    for (let t = 0; t < 4 && !(best?.cost === 0); t++) { const q = solve(who, wishes, G.MAX, i * 10 + t + 1); steps += q.n; if (!best || q.cost < best.cost) best = q; }
    if (best.cost === 0) { done++; for (const n of best.s.nests) assert.ok(G.home(best.s, n).ok); const ev = G.tick(best.s, 1); assert.ok(ev.some(e => e.type === 'family')); if (!i) console.log(picture(best.s)); }
    else console.log('    set', i, 'best is', best.cost, 'short:', best.s.nests.filter(n => !G.home(best.s, n).ok).map(n => n.kind + ' ' + (n.wish || '')).join(', '), JSON.stringify(wishes));
  }
  // Every new creature hatches from its own egg on its own land, with a wish it only minds about once it is young
  for (const k of KINDS) {
    const c = CREATURES[k], s = G.newGame(9); s.nests = []; for (const h of SHAPES) { for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) put(s, y * G.MAX + x, h); if (G.landAt(s, 2, 2) === c.land) break; }
    s.eggs[c.egg] = 1; const n = G.place(s, 2, 2, c.egg); G.tick(s, 61); assert.equal(n.kind, k); assert.ok(G.home(s, n).ok, k + ' unhappy at birth'); if (c.wishes) assert.ok(c.wishes.includes(n.wish)); else assert.ok(!n.wish);
    for (const l of [...c.friends, ...c.rivals]) assert.ok(CREATURES[l], l); for (const l of c.rivals) assert.ok(CREATURES[l].rivals.includes(k), k + ' and ' + l + ' should both be rivals');
  }
  // Half an hour of twelve together, twice over so that everyone has a turn
  const did = new Set(); for (const who of [KINDS.slice(0, FAMILY), KINDS.slice(-FAMILY)]) { const { s } = solve(who, {}, G.MAX, 2), life = new Life(G.rng(8));
  for (let i = 0; i < 18000; i++) { for (const e of life.update(s, .1)) if (e.type === 'eat') G.eat(s, s.nests.find(n => n.id === e.a.id), e.id); if (i % 10 === 0) G.tick(s, 1); if (i % 900 === 0 && s.snacks[0]) life.call(s, s.snacks[0]); for (const a of life.all.values()) { did.add(a.kind + ' ' + doing(a)); assert.ok(Number.isFinite(a.x + a.y + a.z)); } } }
  for (const k of KINDS) for (const d of ['napping', 'out for a walk', 'showing off']) assert.ok(did.has(k + ' ' + d), k + ' never seen ' + d); for (const k of ['kelpie', 'water', 'baku']) assert.ok(did.has(k + ' swimming'));
  console.log('ok  all sixteen creatures hatch, and live a full day');
  console.log(`${done === sets ? 'ok ' : '!! '} twelve different creatures can live together for ${done} of ${sets} sets of wishes (${steps} layouts tried)`); assert.ok(done === sets);
  // What each furred creature does for its neighbours
  const mk = (...l) => { const s = G.newGame(3); s.size = 12; s.nests = l.map(([kind, x, y, more], i) => ({ id: i + 1, x, y, p: 0, kind, stage: 2, name: kind, trust: 0, petT: 0, temper: 'bold', ...more })); return s; };
  { const s = mk(['griffin', 2, 2, { wish: 'quiet' }], ['baku', 4, 2]); assert.ok(G.home(s, s.nests[0]).granted); s.nests[1].stage = 1; assert.ok(!G.home(s, s.nests[0]).granted); }
  { const s = mk(['fire', 2, 2], ['frost', 4, 2], ['fenrir', 3, 4]); assert.equal(G.room(s, s.nests[0]).need, 8); s.nests.pop(); assert.equal(G.room(s, s.nests[0]).need, 10); }
  { const s = mk(['fenrir', 2, 2], ['kitsune', 4, 2]); assert.equal(G.room(s, s.nests[1]).need, 10, 'a wolf cannot excuse itself'); }
  { const pair = [['fire', 2, 2], ['griffin', 5, 2]], a = mk(...pair), b = mk(...pair, ['kitsune', 3, 4]); for (const s of [a, b]) for (const n of s.nests) G.prepare(s, n.x, n.y, CREATURES[n.kind].land); for (const s of [a, b]) G.settle(s, s.nests[0], 2, 2); const d = [a, b].map(s => G.date(s, s.nests[0], s.nests[1])?.more); assert.equal(d[1], d[0] * 2); }
  // An island from before the furred eggs keeps everything, and gets its first one as a present
  { const s = mk(['fire', 2, 2]); delete s.eggs.fur; const few = G.load(G.save(s)); assert.equal(few.eggs.fur, 0); assert.ok(!few.news); for (const k of KINDS.slice(0, 8)) s.found[k] = 1; const t = G.load(G.save(s)); assert.equal(t.eggs.fur, 1); assert.equal(t.news, 'fur'); assert.equal(t.nests.length, 1); delete t.news; assert.equal(G.load(G.save(t)).eggs.fur, 1); assert.ok(!G.load(G.save(t)).news); }
  console.log('ok  furred creatures help their neighbours, and older islands get a furred egg');
}

// More of its own land than it needs never stops a creature growing, whatever it wishes for
{
  let n = 0; for (const kind of Object.keys(CREATURES)) for (const wish of CREATURES[kind].wishes || [undefined]) {
    const s = G.newGame(3), m = { id: 1, kind, name: 'A', stage: 0, p: 0, x: 5, y: 5, temper: 'bold', trust: 0, petT: 0, wish }; s.size = 12; s.nests = [m];
    for (let y = 3; y <= 7; y++) for (let x = 3; x <= 7; x++) G.prepare(s, x, y, CREATURES[kind].land);
    for (let t = 0; t < 800 && m.stage < 2; t++) G.tick(s, 1);
    assert.equal(m.stage, 2, kind + ' ' + wish); n++;
  }
  console.log(`ok  extra land never stops growing, for ${n} creatures and wishes`);
}
