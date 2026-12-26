// The rules of a friendly match: three against three, both sides giving orders in secret, then everything at once.
// Nothing here is random once the arena is made, so two phones with the same orders always agree. Never touches the page.
import { LAND, CREATURES, KINDS } from './creatures.js';
import { MAX, rng, landAt } from './sim.js';

export const SIZE = 7, GOAL = 10, TURNS = 14, LEAP = 2, REACH = 3, THROW = 3;
// On screen the first side starts at the front and the other at the back, each spread out in a row
export const NESTS = [[5, 5], [3, 3], [1, 1]];
const STARTS = [[[4, 6], [5, 5], [6, 4]], [[2, 0], [1, 1], [0, 2]]];
// strength, speed, energy. Two strength, two speed or eight energy are worth about the same, so nobody is simply better.
export const STATS = {
  fire: [5, 3, 18], frost: [4, 3, 22], water: [4, 2, 26], forest: [3, 3, 26],
  phoenix: [5, 4, 14], griffin: [5, 2, 22], thunderbird: [4, 4, 18], caladrius: [3, 4, 22],
  unicorn: [4, 4, 20], kelpie: [5, 3, 20], pegasus: [4, 4, 18], qilin: [3, 3, 28],
  kitsune: [4, 4, 18], fenrir: [5, 3, 20], jackalope: [3, 4, 23], baku: [4, 2, 27],
};
export const ACTS = ['pounce', 'breath', 'guard'];
const at = (x, y) => y * MAX + x, far = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const inside = (x, y) => x >= 0 && y >= 0 && x < SIZE && y < SIZE;
const where = land => { const w = LAND.findIndex(r => r.includes(land)); return [w, LAND[w].indexOf(land) - 1]; };

// team: a list of { kind, name, genes, temper, mate } where mate is the index of a partner on the same team
export function newMatch(teams, seed = 1) {
  const r = rng(seed), m = { seed, turn: 1, size: SIZE, high: Array(MAX * MAX).fill(0), wet: Array(MAX * MAX).fill(1), temp: Array(MAX * MAX).fill(0), units: [], nests: NESTS.map(([x, y]) => ({ x, y, kind: null, stage: 0, side: null })), points: [0, 0], duet: [true, true], over: null };
  const paint = (x, y, land) => { const [w, t] = where(land); for (const [a, b] of [[x, y], [SIZE - 1 - x, SIZE - 1 - y]]) { const i = at(a, b); m.high[i] = w === 3 ? 1 : 0; m.wet[i] = w === 3 ? 1 : w; m.temp[i] = t; } };
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) if (r() < .1) m.wet[at(x, y)] = m.wet[at(SIZE - 1 - x, SIZE - 1 - y)] = 0;
  // A patch of everyone's own land, the same from both sides
  const mix = l => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } }, lands = [...new Set(teams.flat().map(u => CREATURES[u.kind].land))].sort(), spots = []; for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) if (y > x || y === x && y < 3) spots.push([x, y]); mix(spots); mix(lands);
  const free = new Set(spots.map(p => p.join())), take = l => { const p = spots.find(p => free.has(p.join())); if (!p) return; const near = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([a, b]) => [p[0] + a, p[1] + b]).filter(q => free.has(q.join())); free.delete(p.join()); paint(...p, l); const q = near[Math.floor(r() * near.length)]; if (q) { free.delete(q.join()); paint(...q, l); } };
  for (let i = 0; i < (lands.length < 4 ? 2 : 1); i++) lands.forEach(take);
  teams.forEach((team, side) => team.forEach((u, i) => { const [str, spd, hp] = STATS[u.kind], [x, y] = STARTS[side][i]; m.units.push({ ...u, id: side * 3 + i, side, x, y, str, spd, hp, max: hp, stage: 2, mate: Number.isInteger(u.mate) ? side * 3 + u.mate : null }); }));
  hold(m, []); return m;
}
export const alive = (m, side) => m.units.filter(u => u.hp > 0 && (side === undefined || u.side === side));
const unitAt = (m, x, y) => m.units.find(u => u.hp > 0 && u.x === x && u.y === y);
const barred = (u, land) => { const c = CREATURES[u.kind]; if (c.flies) return false; return (land === 'lake' || land === 'hotspring') && c.walks !== 'water' || land === 'volcano' && c.walks !== 'fire'; };

// Every tile a creature can get to this turn, with the way there. Those who can't fly go round deep water and lava.
// Each side looks in mirrored order, so a choice between equal paths favours nobody.
export function reach(m, u) {
  const f = u.side ? -1 : 1, seen = { [at(u.x, u.y)]: [] }, out = [{ x: u.x, y: u.y, path: [] }]; let edge = [[u.x, u.y]];
  for (let s = 0; s < u.spd; s++) { const next = []; for (const [x, y] of edge) for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { const a = x + dx * f, b = y + dy * f, k = at(a, b); if (!inside(a, b) || seen[k] || barred(u, landAt(m, a, b))) continue; seen[k] = [...seen[at(x, y)], [a, b]]; next.push([a, b]); if (!unitAt(m, a, b)) out.push({ x: a, y: b, path: seen[k] }); } edge = next; }
  return out;
}
// On its own land a creature hits harder; on land of the opposite temperature, softer
export function footing(m, u) { const l = landAt(m, u.x, u.y), own = CREATURES[u.kind].land, [, a] = where(own), [, b] = where(l); return l === own ? 1 : a * b === -1 ? -1 : 0; }
const mateOf = (m, u) => u.mate == null ? null : m.units[u.mate];
export const beside = (m, u) => { const v = mateOf(m, u); return !!v && v.hp > 0 && far(u, v) === 1; };
const RANGE = { pounce: LEAP, breath: REACH, duet: REACH };
function target(m, u, act, aim) { // the rival you aimed at if it is still in range, or else the nearest, weakest first
  const l = alive(m, 1 - u.side).filter(v => far(u, v) <= RANGE[act]); return l.find(v => v.id === aim) || l.sort((a, b) => far(u, a) - far(u, b) || a.hp - b.hp || a.id % 3 - b.id % 3)[0] || null;
}
function hold(m, ev) { m.nests.forEach((n, i) => { const u = unitAt(m, n.x, n.y); if (u && n.side !== u.side) { n.side = u.side; ev.push({ t: 'hold', nest: i, side: u.side }); } }); }
function shift(m, x, y, land) { // breath turns the ground one step towards the attacker's kind
  const [w, t] = where(land), i = at(x, y); if (m.temp[i] !== t) { m.temp[i] += Math.sign(t - m.temp[i]); return true; } if (w === 3) { if (m.high[i]) return false; m.high[i] = 1; return true; } if (m.high[i]) { m.high[i] = 0; return true; } if (m.wet[i] !== w) { m.wet[i] += Math.sign(w - m.wet[i]); return true; } return false;
}

// orders: a list by unit id of { x, y, act, aim }. Missing ones stay put and guard. Changes m, and returns what happened in order.
export function resolve(m, orders) {
  const ev = [], up = alive(m), act = {}, go = {};
  for (const u of up) { const o = orders[u.id] || {}, way = o.x == null || o.x === u.x && o.y === u.y ? null : reach(m, u).find(p => p.x === o.x && p.y === o.y); go[u.id] = { path: way ? way.path : [], k: way ? way.path.length : 0, x0: u.x, y0: u.y }; act[u.id] = o.act === 'duet' || ACTS.includes(o.act) ? o.act : 'guard'; }
  // Two who want the same tile: the faster gets it. If they are equally fast, both stop short.
  const spot = u => { const g = go[u.id]; return g.k ? g.path[g.k - 1] : [g.x0, g.y0]; };
  for (let again = true; again;) { again = false; const by = {}; for (const u of up) { const [x, y] = spot(u); (by[at(x, y)] ||= []).push(u); } for (const l of Object.values(by)) if (l.length > 1) { again = true; const still = l.find(u => !go[u.id].k), top = Math.max(...l.map(u => u.spd)), best = still ? [still] : l.filter(u => u.spd === top); for (const u of l) if (best.length > 1 || u !== best[0]) go[u.id].k = Math.max(0, go[u.id].k - 1); } }
  for (const u of up) { const g = go[u.id]; [u.x, u.y] = spot(u); if (g.k) ev.push({ t: 'move', id: u.id, path: g.path.slice(0, g.k) }); }

  const hurt = {}, hits = [], fizz = new Set(), joined = new Set(), throws = [];
  const blow = (u, v, act, n, how) => { let share = 0; if (beside(m, v)) { share = Math.floor(n / 2); hurt[v.mate] = (hurt[v.mate] || 0) + share; } hurt[v.id] = (hurt[v.id] || 0) + n - share; hits.push({ t: act, id: u.id, to: v.id, n: n - share, share, mate: share ? v.mate : null, how }); };
  // A couple's joint attack, once a match: nothing stops it
  for (const u of up) if (act[u.id] === 'duet') { const v = target(m, u, 'duet', orders[u.id]?.aim); if (!m.duet[u.side] || !beside(m, u) || !v || joined.has(u.id)) act[u.id] = 'breath'; else { joined.add(u.id); joined.add(u.mate); } }
  for (const u of up) if (joined.has(u.id) && act[u.id] !== 'duet') act[u.id] = 'join';
  for (const u of up) if (act[u.id] === 'duet') { const v = target(m, u, 'duet', orders[u.id]?.aim), w = mateOf(m, u); m.duet[u.side] = false; blow(u, v, 'duet', u.str + w.str + 1, ''); }
  // Pounces land first, and stop a rival's breath. A guard throws them back.
  const pounced = []; for (const u of up) if (act[u.id] === 'pounce') { const v = target(m, u, 'pounce', orders[u.id]?.aim); if (!v) { hits.push({ t: 'pounce', id: u.id, to: null, n: 0, how: 'miss' }); continue; } pounced.push([u, v]); if (act[v.id] === 'breath') fizz.add(v.id); }
  for (const [u, v] of pounced) { const n = u.str + 1 + footing(m, u); if (act[v.id] === 'guard') { hits.push({ t: 'pounce', id: u.id, to: v.id, n: 0, how: 'thrown' }); hurt[u.id] = (hurt[u.id] || 0) + THROW; throws.push([u, v]); } else blow(u, v, 'pounce', act[v.id] === 'breath' ? Math.ceil(n * 1.4) : n, act[v.id] === 'breath' ? 'wins' : ''); }
  // Then breath, which goes around a guard and changes the ground
  const turned = []; for (const u of up) if (act[u.id] === 'breath') { if (fizz.has(u.id)) { hits.push({ t: 'breath', id: u.id, to: null, n: 0, how: 'stopped' }); continue; } const v = target(m, u, 'breath', orders[u.id]?.aim); if (!v) { hits.push({ t: 'breath', id: u.id, to: null, n: 0, how: 'miss' }); continue; } const n = u.str + footing(m, u), g = act[v.id] === 'guard'; blow(u, v, 'breath', g ? Math.ceil(n * 1.5) : n, g ? 'wins' : ''); turned.push([v.x, v.y, CREATURES[u.kind].land]); }
  ev.push(...hits); for (const u of up) if (act[u.id] === 'guard') ev.push({ t: 'guard', id: u.id });
  const land = throws.map(([u, v]) => [u, u.x + Math.sign(u.x - v.x), u.y + Math.sign(u.y - v.y)]); for (const [u, x, y] of land) if (inside(x, y) && !unitAt(m, x, y) && !land.some(([q, a, b]) => q !== u && a === x && b === y)) ev.push({ t: 'thrown', id: u.id, path: [[x, y]] });
  for (const e of ev) if (e.t === 'thrown') [m.units[e.id].x, m.units[e.id].y] = e.path[0];
  const count = {}; for (const [x, y, l] of turned) (count[at(x, y)] ||= []).push([x, y, l]); for (const l of Object.values(count)) { const [x, y, land] = l[0]; if (l.every(q => q[2] === land) && shift(m, x, y, land)) ev.push({ t: 'land', x, y }); } // two different breaths on one tile cancel out
  for (const u of up) if (hurt[u.id]) { u.hp = Math.max(0, u.hp - hurt[u.id]); if (!u.hp) ev.push({ t: 'out', id: u.id }); }
  hold(m, ev); for (const n of m.nests) if (n.side !== null) m.points[n.side]++;
  ev.push({ t: 'score', points: [...m.points] });
  const left = [0, 1].map(s => alive(m, s).length), [p, q] = m.points, energy = [0, 1].map(s => alive(m, s).reduce((a, u) => a + u.hp, 0));
  const lead = p !== q ? +(q > p) : energy[0] !== energy[1] ? +(energy[1] > energy[0]) : -1;
  if (!left[0] || !left[1]) m.over = { win: left[0] ? 0 : left[1] ? 1 : lead, why: 'tired' }; else if (Math.max(p, q) >= GOAL && p !== q) m.over = { win: lead, why: 'points' }; else if (m.turn >= TURNS) m.over = { win: lead, why: 'time' };
  if (m.over) ev.push({ t: 'over', ...m.over }); else m.turn++; return ev;
}

// ---- the computer: tries out many plans against what the other side might do ----
export const copy = m => ({ ...m, high: [...m.high], wet: [...m.wet], temp: [...m.temp], units: m.units.map(u => ({ ...u })), nests: m.nests.map(n => ({ ...n })), points: [...m.points], duet: [...m.duet] });
function idea(m, u, r, ways) { // a sensible guess at an order for one creature
  let best = null; for (let i = 0; i < 3; i++) { const p = ways[Math.floor(r() * ways.length)], foes = alive(m, 1 - u.side), near = Math.min(...foes.map(v => far(p, v))); let v = r() * 2.5; const n = m.nests.find(n => n.x === p.x && n.y === p.y); if (n) v += n.side === u.side ? 1.2 : 3; v -= Math.min(...m.nests.filter(n => n.side !== u.side).map(n => far(p, n)), 6) * .35; if (near <= 3) v += .5; if (landAt(m, p.x, p.y) === CREATURES[u.kind].land) v += .5; if (!best || v > best.v) best = { v, p, near }; }
  const q = r(), { p, near } = best; let act = near <= 2 ? q < .4 ? 'pounce' : q < .72 ? 'breath' : 'guard' : near <= 4 ? q < .25 ? 'pounce' : q < .72 ? 'breath' : 'guard' : q < .5 ? 'guard' : q < .8 ? 'breath' : 'pounce'; if (m.duet[u.side] && u.mate != null && m.units[u.mate].hp > 0 && r() < .15) act = 'duet'; return { x: p.x, y: p.y, act, aim: null };
}
const value = (m, side) => { const s = side, e = 1 - side; if (m.over) return m.over.win === s ? 100 : m.over.win === e ? -100 : 0; let v = (m.points[s] - m.points[e]) * 2.6; for (const n of m.nests) if (n.side !== null) v += n.side === s ? 2.4 : -2.4; for (const u of m.units) { const k = u.side === s ? 1 : -1; v += k * (u.hp > 0 ? 5 + u.hp * .75 : 0); if (u.hp > 0) v -= k * Math.min(...m.nests.map(n => far(u, n))) * .25; } return v; };
export const LEVELS = [{ name: 'Friendly', tries: 5, replies: 2, loose: .35 }, { name: 'Keen', tries: 34, replies: 5, loose: .05 }, { name: 'Fierce', tries: 120, replies: 10, loose: 0 }];
export function think(m, side, level = 1, r = Math.random) {
  const L = LEVELS[level], mine = alive(m, side), theirs = alive(m, 1 - side), ways = {}; for (const u of alive(m)) ways[u.id] = reach(m, u);
  const guess = () => { const o = {}; for (const u of theirs) o[u.id] = idea(m, u, r, ways[u.id]); return o; }, replies = Array.from({ length: L.replies }, guess); let best = null;
  const score = o => { let t = 0; for (const q of replies) { const c = copy(m); resolve(c, { ...o, ...q }); t += value(c, side); } return t / replies.length; };
  for (let i = 0; i < L.tries; i++) { let o; if (best && i > L.tries * .4) { o = { ...best.o }; const u = mine[Math.floor(r() * mine.length)]; o[u.id] = r() < .4 ? { ...o[u.id], act: ACTS[Math.floor(r() * 3)] } : idea(m, u, r, ways[u.id]); } else { o = {}; for (const u of mine) o[u.id] = idea(m, u, r, ways[u.id]); } const v = score(o); if (!best || v > best.v) best = { o, v }; }
  if (L.loose) for (const u of mine) if (r() < L.loose) best.o[u.id] = idea(m, u, r, ways[u.id]); return best.o;
}
// Someone to play against: a made-up keeper from another island and their team
const KEEPERS = ['Marrow of Fogfall', 'Tilda of Saltspire', 'Old Bram of Mossholm', 'Wren of Lanternrest', 'Isolde of Highreef', 'Pim of Thistlecay', 'Odo of Glimmerdeep', 'Sabine of Farwinter'];
export function rivals(seed) { const r = rng(seed), kinds = [...KINDS].sort(() => r() - .5).slice(0, 3), team = kinds.map(kind => ({ kind, name: CREATURES[kind].names[Math.floor(r() * 6)], temper: 'bold', mate: null })); if (r() < .35) { team[0].mate = 1; team[1].mate = 0; } return { keeper: KEEPERS[Math.floor(r() * KEEPERS.length)], team }; }
