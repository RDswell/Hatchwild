// The rules of Hatchwild. This file never touches the page, so it also runs in Node.
import { LAND, CREATURES, KINDS, DRAGONS, EGGS, EGG_TYPES, SNACKS, SNACK_LAND } from './creatures.js';

export const MAX = 12, START = 7, REACH = 2, SWAY = 3; // home is within 2 tiles of the nest; a grown creature sways land within 3
export const HOME = [4, 6, 8];              // tiles of its own land a hatchling, young and grown creature needs
export const GROW = [240, 480];             // seconds of contentment to become young, then grown
export const EARN = [6, 10, 15];            // Wonder a minute, while content
export const HATCH = [60, 180, 300, 480, 600, 900]; // seconds for the first egg, the second, and so on
export const LAND_COST = [40, 80, 140, 220, 320];
export const FIND_BONUS = 15, FREE_EGG = 180, AWAY_MAX = 8 * 3600;
export const HEARTS = [3, 8, 15, 24, 35];    // trust needed for each heart; a heart adds 1 Wonder a minute
export const PET_WAIT = 60, SNACK_EVERY = 50, SNACK_MAX = 3;
export const FRIEND_PAY = 2, BLESS_PAY = 3, RIVAL_NEED = 2, SOOTHE = 2; // friends within 4 tiles pay; rivals within 3 crowd each other
export const TOOLS = ['raise', 'lower', 'wet', 'dry', 'warm', 'cool'];

const at = (x, y) => y * MAX + x;
export const inside = (s, x, y) => x >= 0 && y >= 0 && x < s.size && y < s.size;
export function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export function newGame(seed = 1) {
  const s = { v: 1, seed, size: START, high: [], wet: [], temp: [], nests: [], eggs: { dragon: 1, feather: 0, hoof: 0 }, wonder: 10, laid: 0, nextId: 1, found: {}, free: 0, time: 0, won: false, family: false, snacks: [], snackT: 0, snackN: 0, petted: 0, ate: 0 };
  const r = rng(seed);
  for (let i = 0; i < MAX * MAX; i++) { s.high.push(0); s.wet.push(r() < .72 ? 1 : 0); s.temp.push(0); }
  // A little hill to warm and a pond to look at, so the first minute has something to touch
  for (const [x, y] of [[1, 1], [2, 1], [3, 1], [1, 2], [2, 2], [3, 2]]) s.high[at(x, y)] = 1;
  for (const [x, y] of [[4, 5], [5, 5], [5, 4]]) s.wet[at(x, y)] = 2;
  return s;
}

const reaches = (n, x, y) => Math.abs(n.x - x) <= SWAY && Math.abs(n.y - y) <= SWAY;
const grown = n => n.kind && n.stage === 2;
export const nestAt = (s, x, y) => s.nests.find(n => n.x === x && n.y === y);

// What the land is really like: how the player shaped it, plus what grown creatures do to it
export function feel(s, x, y) {
  const i = at(x, y), by = []; let t = s.temp[i], w = s.wet[i], calm = 0, rain = 0, damp = false, guard = false;
  for (const n of s.nests) if (grown(n) && reaches(n, x, y)) {
    const e = CREATURES[n.kind].effect;
    if (e === 'warm') t++; else if (e === 'cool') t--; else if (e === 'calm') calm++; else if (e === 'damp') damp = true; else if (e === 'rain') rain++; else if (e === 'dry') rain--; else if (e === 'guard') guard = true; else continue;
    by.push(n);
  }
  if (guard) return { t: s.temp[i], w: s.wet[i], high: s.high[i], by, guard }; // under a griffin's eye, land stays as shaped
  t = t > 0 ? Math.max(0, t - calm) : Math.min(0, t + calm); w = Math.max(0, Math.min(2, w + rain)); if (damp && !w) w = 1;
  return { t: Math.max(-1, Math.min(1, t)), w, high: s.high[i], by, guard };
}
export function landAt(s, x, y) { const f = feel(s, x, y); return LAND[f.high ? 3 : f.w][f.t + 1]; }
export function shapedAt(s, x, y) { const i = at(x, y); return LAND[s.high[i] ? 3 : s.wet[i]][s.temp[i] + 1]; }

// One brush stroke on one tile. Returns false when it would change nothing.
export function brush(s, tool, x, y) {
  if (!inside(s, x, y)) return false; const i = at(x, y);
  const set = (a, v) => a[i] === v ? false : (a[i] = v, true);
  if (tool === 'raise') return set(s.high, 1);
  if (tool === 'lower') return set(s.high, 0);
  if (tool === 'warm') return set(s.temp, Math.min(1, s.temp[i] + 1));
  if (tool === 'cool') return set(s.temp, Math.max(-1, s.temp[i] - 1));
  if (s.high[i]) return false; // water runs off high ground
  if (tool === 'wet') return set(s.wet, Math.min(2, s.wet[i] + 1));
  if (tool === 'dry') return set(s.wet, Math.max(0, s.wet[i] - 1));
  return false;
}
// Shape the 9 tiles around a spot into one kind of land, allowing for what neighbours do to it. Returns how many worked.
export function prepare(s, x, y, land) {
  const w = LAND.findIndex(r => r.includes(land)), t = LAND[w].indexOf(land) - 1; let done = 0;
  for (let b = y - 1; b <= y + 1; b++) for (let a = x - 1; a <= x + 1; a++) if (inside(s, a, b)) {
    for (let i = 0; i < 6 && landAt(s, a, b) !== land; i++) {
      const f = feel(s, a, b); if (w === 3) brush(s, 'raise', a, b); else { if (f.high) brush(s, 'lower', a, b); if (f.w !== w) brush(s, f.w < w ? 'wet' : 'dry', a, b); }
      if (f.t !== t) brush(s, f.t < t ? 'warm' : 'cool', a, b);
    }
    if (landAt(s, a, b) === land) done++;
  }
  return done;
}
// What if the land around a spot were shaped for this creature? Looks at today, and at when everyone has grown up.
// works: it would hatch. upset: who would mind now. later: how many tiles short it would end up. spoilt: who would mind then.
export function trial(s, x, y, kind, moving = null) {
  const was = shape(s), others = s.nests.filter(n => n !== moving), at = moving && [moving.x, moving.y], one = moving || { id: 0, x, y, kind: null, egg: CREATURES[kind].egg, stage: 0 }, real = s.nests, stages = others.map(n => n.stage), kinds = others.map(n => n.kind);
  const fine = n => n.kind ? home(s, n).ok : !!preview(s, n.x, n.y, n.egg).kind, grownUp = yes => { others.forEach((n, i) => { n.stage = yes ? 2 : stages[i]; n.kind = yes && !kinds[i] ? preview(s, n.x, n.y, n.egg).kind : kinds[i]; }); };
  s.nests = others; const now = others.map(fine); grownUp(true); const then = others.map(fine); grownUp(false);
  one.x = x; one.y = y; s.nests = [...others, one]; const done = prepare(s, x, y, CREATURES[kind].land), works = done >= HOME[0] && preview(s, x, y, one.egg).kind === kind, upset = others.filter((n, i) => now[i] && !fine(n));
  const grown = { ...one, kind, stage: 2 }; grownUp(true); s.nests = [...others, grown]; const later = Math.max(0, room(s, grown).need - room(s, grown).have), spoilt = others.filter((n, i) => then[i] && !fine(n)); grownUp(false);
  s.nests = real; if (moving) [moving.x, moving.y] = at; reshape(s, was); return { works, upset, later, spoilt };
}
// The best place to make a home for a creature, looking ahead to when everyone is grown
export function plan(s, kind, moving = null) {
  const land = CREATURES[kind].land, mid = (s.size - 1) / 2, list = [];
  for (let y = 0; y < s.size; y++) for (let x = 0; x < s.size; x++) if (canNest(s, x, y, moving)) {
    let bad = 0; const far = Math.hypot(x - mid, y - mid);
    for (let b = y - 1; b <= y + 1; b++) for (let a = x - 1; a <= x + 1; a++) { if (!inside(s, a, b)) { bad += 1.5; continue; } const l = landAt(s, a, b); if (l === land) bad -= .5; for (const n of s.nests) if (n !== moving && Math.max(Math.abs(n.x - a), Math.abs(n.y - b)) <= (n.kind ? 2 : 1) && (!n.kind || CREATURES[n.kind].land === l)) bad += 1.5; }
    list.push({ x, y, bad: bad - far * .15 }); // towards the edge, which leaves room for the next one
  }
  let best = null; for (const t of list.sort((a, b) => a.bad - b.bad).slice(0, 60)) { const q = trial(s, t.x, t.y, kind, moving); if (!q.works) continue; const score = t.bad + q.upset.length * 20 + q.spoilt.length * 12 + q.later * 3; if (!best || score < best.score) best = { x: t.x, y: t.y, kind, make: true, score, ...q }; if (t.bad > (best?.score ?? 1e9)) break; }
  return best;
}
// Tapping an egg warms it, so it hatches a little sooner
export function warmEgg(s, n) { if (n.kind || !preview(s, n.x, n.y, n.egg).kind) return false; n.p += Math.max(3, n.need * .02); return true; }
export const shape = s => ({ high: [...s.high], wet: [...s.wet], temp: [...s.temp] });
export const reshape = (s, o) => { s.high = [...o.high]; s.wet = [...o.wet]; s.temp = [...o.temp]; };

// What an egg on this tile would become: the most common land in the 3 by 3 around it
export function preview(s, x, y, type = 'dragon') {
  const count = {}; for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) if (inside(s, x + dx, y + dy)) { const l = landAt(s, x + dx, y + dy); count[l] = (count[l] || 0) + 1; }
  const own = landAt(s, x, y), most = Math.max(...Object.values(count));
  const land = count[own] === most ? own : Object.keys(count).find(l => count[l] === most);
  return { land, count: most, kind: EGGS[type].hatch[land] || null };
}

const apart = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const helped = (s, n, effect) => s.nests.filter(m => m !== n && grown(m) && CREATURES[m.kind].effect === effect && apart(m, n) <= SWAY).length;
function tiles(s, n, range, test) { let c = 0; for (let y = n.y - range; y <= n.y + range; y++) for (let x = n.x - range; x <= n.x + range; x++) if (inside(s, x, y) && test(landAt(s, x, y))) c++; return c; }
// Has it enough of its own land? Rivals nearby mean it needs more, a caladrius means it needs less.
export function room(s, n, stage = n.stage) {
  const c = CREATURES[n.kind], rivals = s.nests.filter(m => m !== n && m.kind && c.rivals.includes(m.kind) && apart(m, n) <= SWAY), soothed = helped(s, n, 'soothe') > 0;
  const have = tiles(s, n, REACH, l => l === c.land), need = Math.max(2, HOME[stage] + rivals.length * RIVAL_NEED - (soothed ? SOOTHE : 0)); return { want: c.land, have, need, rivals, soothed, land: have >= need };
}
const WET = ['lake', 'ice', 'hotspring'], TALL = ['crag', 'snowpeak', 'volcano'], WOOD = ['jungle', 'snowywood'];
const GRANT = {
  quiet: (s, n) => !s.nests.some(m => m !== n && apart(m, n) <= 3), company: (s, n) => s.nests.some(m => m !== n && m.kind && apart(m, n) <= 3),
  edge: (s, n) => n.x === 0 || n.y === 0 || n.x === s.size - 1 || n.y === s.size - 1, heights: (s, n) => tiles(s, n, 3, l => TALL.includes(l)) >= 2,
  water: (s, n) => tiles(s, n, 3, l => WET.includes(l)) >= 2, woods: (s, n) => tiles(s, n, 3, l => WOOD.includes(l)) >= 3,
  flowers: (s, n) => tiles(s, n, 3, l => l === 'meadow') >= 3, dry: (s, n) => tiles(s, n, 2, l => WET.includes(l)) === 0,
  peace: (s, n) => s.nests.every(m => m === n || !m.kind || apart(m, n) > 4 || room(s, m).land),
};
export const friends = (s, n) => s.nests.filter(m => m !== n && m.kind && CREATURES[n.kind].friends.includes(m.kind) && apart(m, n) <= 4);
// Everything that decides whether a creature is content
export function home(s, n, stage = n.stage) {
  const h = room(s, n, stage); h.wish = n.wish || null; h.granted = !n.wish || GRANT[n.wish](s, n); h.waits = !!n.wish && stage < 1; h.ok = h.land && (h.granted || h.waits); return h;
}

export function canNest(s, x, y, self) { return inside(s, x, y) && !s.nests.some(n => n !== self && Math.abs(n.x - x) < 2 && Math.abs(n.y - y) < 2); }
export const held = s => EGG_TYPES.reduce((a, t) => a + s.eggs[t], 0);
export const met = s => KINDS.filter(k => s.found[k]).length;
export const unlocked = (s, type) => met(s) >= EGGS[type].find || s.eggs[type] > 0;
export function place(s, x, y, type = 'dragon') {
  if (!(s.eggs[type] > 0) || !canNest(s, x, y)) return null;
  s.eggs[type]--; const n = { id: s.nextId++, x, y, p: 0, need: HATCH[Math.min(s.laid, HATCH.length - 1)], egg: type, kind: null, stage: 0, name: '' };
  s.laid++; s.nests.push(n); return n;
}
export function move(s, n, x, y) { if (!canNest(s, x, y, n)) return false; n.x = x; n.y = y; return true; }

const owned = s => s.nests.length + held(s);
export const eggCost = (s, type = 'dragon') => EGGS[type].cost * Math.max(1, Math.min(10, owned(s)));
export function buyEgg(s, type = 'dragon') { const c = eggCost(s, type); if (s.wonder < c || !unlocked(s, type)) return false; s.wonder -= c; s.eggs[type]++; return true; }
export const landCost = s => s.size < MAX ? LAND_COST[s.size - START] : null;
export function buyLand(s) { const c = landCost(s); if (c == null || s.wonder < c) return false; s.wonder -= c; s.size++; return true; }

export const hearts = n => HEARTS.filter(h => (n.trust || 0) >= h).length;
export const pay = (s, n) => EARN[n.stage] + hearts(n) + friends(s, n).length * FRIEND_PAY + (helped(s, n, 'bless') ? BLESS_PAY : 0);
export const earning = s => s.nests.reduce((a, n) => a + (n.kind && home(s, n).ok ? pay(s, n) : 0), 0);

// Stroking always feels nice, but only counts towards trust once a minute
export function pet(s, n) { s.petted++; if (n.petT > 0) return 0; const h = hearts(n); n.petT = PET_WAIT; n.trust = (n.trust || 0) + 1; return hearts(n) > h ? 2 : 1; }
// Returns what the snack did, or null if it has gone. A favourite is worth twice as much.
export function eat(s, n, id) {
  const i = s.snacks.findIndex(k => k.id === id); if (i < 0) return null; const [k] = s.snacks.splice(i, 1), fav = k.kind === CREATURES[n.kind].snack, h = hearts(n); s.ate++;
  n.trust = (n.trust || 0) + (fav ? 2 : 1); const out = { fav, heart: hearts(n) > h, wonder: 0, grew: 0 };
  if (n.stage < 2) n.p += out.grew = fav ? 30 : 15; else s.wonder += out.wonder = fav ? 6 : 3;
  return out;
}
function growSnack(s) {
  const r = rng(s.seed * 31 + ++s.snackN), spots = [], loved = new Set(s.nests.filter(n => n.kind).map(n => CREATURES[n.kind].snack));
  for (let y = 0; y < s.size; y++) for (let x = 0; x < s.size; x++) { const k = SNACK_LAND[landAt(s, x, y)]; if (loved.has(k) && !nestAt(s, x, y) && !s.snacks.some(o => o.x === x && o.y === y)) spots.push({ x, y, kind: k }); }
  if (!spots.length) return null; const p = spots[Math.floor(r() * spots.length)]; const k = { id: s.snackN, ...p }; s.snacks.push(k); return k;
}
// The two aims: one of each dragon, then one of everything, all grown and content at the same time
export const settled = (s, kinds = KINDS) => kinds.filter(k => s.nests.some(n => n.kind === k && n.stage === 2 && home(s, n).ok));
const complete = (s, kinds) => kinds.every(k => s.nests.some(n => n.kind === k && n.stage === 2)) && settled(s, kinds).length === kinds.length;

// Move time on. Returns what happened, for the page to show.
export function tick(s, dt) {
  const out = []; s.time += dt;
  for (const n of s.nests) {
    if (!n.kind) {
      const k = preview(s, n.x, n.y, n.egg).kind; n.asleep = !k; if (!k) continue;
      if ((n.p += dt * (helped(s, n, 'herald') ? 2 : 1)) < n.need) continue;
      const names = CREATURES[k].names; let i = 0; while (i < names.length && s.nests.some(m => m.name === names[i])) i++;
      n.trust = 0; n.petT = 0; n.name = names[i] || names[n.id % names.length] + ' ' + n.id; n.kind = k; n.stage = 0; n.p = 0; delete n.need; delete n.asleep; delete n.egg;
      const w = CREATURES[k].wishes; if (w) n.wish = w[Math.floor(rng(s.seed * 17 + n.id)() * w.length)];
      const first = !s.found[k]; s.found[k] = (s.found[k] || 0) + 1; if (first) s.wonder += FIND_BONUS;
      out.push({ type: 'hatch', n, first });
      if (first) for (const t of EGG_TYPES) if (EGGS[t].find && met(s) === EGGS[t].find) out.push({ type: 'egg', t });
    } else {
      if (n.petT > 0) n.petT -= dt;
      const ok = home(s, n).ok;
      if (n.ok !== undefined && n.ok !== ok) out.push({ type: ok ? 'content' : 'sulk', n });
      n.ok = ok; if (!ok) continue;
      s.wonder += pay(s, n) * dt / 60;
      if (n.stage < 2 && (n.p += dt * (helped(s, n, 'swift') ? 2 : 1)) >= GROW[n.stage]) { n.stage++; n.p = 0; out.push({ type: 'grow', n }); }
    }
  }
  if (s.snacks.length < SNACK_MAX && s.nests.some(n => n.kind) && (s.snackT += dt) >= SNACK_EVERY) { s.snackT = 0; const k = growSnack(s); if (k) out.push({ type: 'snack', k }); }
  if (!held(s) && s.wonder < eggCost(s) && !s.nests.some(n => !n.kind)) { if ((s.free += dt) >= FREE_EGG && earning(s) === 0) { s.free = 0; s.eggs.dragon++; out.push({ type: 'gift' }); } } else s.free = 0;
  if (!s.won && complete(s, DRAGONS)) { s.won = true; out.push({ type: 'won' }); }
  if (!s.family && complete(s, KINDS)) { s.family = true; out.push({ type: 'family' }); }
  return out;
}
// Time that passed while the game was closed, up to 8 hours
export function away(s, seconds) {
  let left = Math.max(0, Math.min(AWAY_MAX, seconds)); const out = [], before = s.wonder;
  while (left > 0) { const d = Math.min(5, left); out.push(...tick(s, d)); left -= d; }
  return { events: out, wonder: Math.floor(s.wonder) - Math.floor(before) };
}

export const save = s => JSON.stringify(s);
export function load(text) {
  let s; try { s = JSON.parse(text); } catch { return null; }
  const list = a => Array.isArray(a) && a.length === MAX * MAX && a.every(Number.isFinite);
  if (!s || s.v !== 1 || !list(s.high) || !list(s.wet) || !list(s.temp) || !Array.isArray(s.nests) || !(s.size >= START && s.size <= MAX) || !Number.isFinite(s.wonder)) return null;
  if (!s.nests.every(n => inside(s, n.x, n.y) && (n.kind === null || CREATURES[n.kind]))) return null;
  // Saves from before 0.3 count only dragon eggs, and those from 0.1 have no snacks or trust
  if (Number.isFinite(s.eggs)) s.eggs = { dragon: s.eggs, feather: 0, hoof: 0 }; if (!s.eggs || !EGG_TYPES.every(t => s.eggs[t] >= 0)) return null; s.family = !!s.family;
  for (const n of s.nests) { if (!n.kind && !EGGS[n.egg]) n.egg = 'dragon'; if (n.wish && !GRANT[n.wish]) delete n.wish; }
  s.snacks = Array.isArray(s.snacks) ? s.snacks.filter(k => k && SNACKS[k.kind] && inside(s, k.x, k.y)) : []; for (const k of ['snackT', 'snackN', 'petted', 'ate']) if (!Number.isFinite(s[k])) s[k] = 0;
  return s;
}
