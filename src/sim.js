// The rules of Hatchwild. This file never touches the page, so it also runs in Node.
import { LAND, CREATURES, KINDS, DRAGONS, FAMILY, EGGS, EGG_TYPES, SNACKS, SNACK_LAND, TEMPERS, OPPOSITE, MARKS, RARE, JEWELS, ELDERS } from './creatures.js';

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
export const LOVE = [0, 20, 60, 120];       // points to become friends, sweethearts and mates
export const NEAR = 3, LOVE_NEAR = 4, DATE = 8, DATE_WAIT = 45, PLAY_WAIT = 20; // points a minute for living close; points for a date
export const STRAIN = 150, LAY = 240, HEIRS = 3, HEIR_HATCH = 240, PAIR_PAY = 4, COSY = 2, GOODBYE = 40; // seconds apart before a quarrel; seconds between eggs
export const GEM_COST = [120, 300, 700], GEM_HEARTS = [0, 3, 5], RECUT = 60; // Wonder and hearts for each level of an amulet; Wonder to change its jewel
export const ELDER_FIND = 12, ELDER_COST = [600, 1000, 1500], ELDER_WARM = 600, FOLK = 8, WIDE = 24, KINDS_OF_LAND = 10, WINGS = 4; // the Ancients: when they come, what they cost, seconds to hatch, and what they ask
export const TOOLS = ['raise', 'lower', 'wet', 'dry', 'warm', 'cool'];

const at = (x, y) => y * MAX + x;
export const inside = (s, x, y) => x >= 0 && y >= 0 && x < s.size && y < s.size;
export function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export function newGame(seed = 1) {
  const s = { v: 1, seed, size: START, high: [], wet: [], temp: [], nests: [], eggs: { dragon: 1, feather: 0, hoof: 0, fur: 0 }, wonder: 10, laid: 0, nextId: 1, found: {}, free: 0, time: 0, won: false, family: false, snacks: [], snackT: 0, snackN: 0, petted: 0, ate: 0, bonds: [], pals: [], heir: [], gone: {}, dates: 0, matches: 0, wins: 0, beat: -1, paired: 0, visits: 0, swaps: 0, twins: 0, goals: {}, shows: {}, elders: {}, ancient: null };
  const r = rng(seed);
  for (let i = 0; i < MAX * MAX; i++) { s.high.push(0); s.wet.push(r() < .72 ? 1 : 0); s.temp.push(0); }
  // A little hill to warm and a pond to look at, so the first minute has something to touch
  for (const [x, y] of [[1, 1], [2, 1], [3, 1], [1, 2], [2, 2], [3, 2]]) s.high[at(x, y)] = 1;
  for (const [x, y] of [[4, 5], [5, 5], [5, 4]]) s.wet[at(x, y)] = 2;
  return s;
}

const reaches = (n, x, y) => Math.abs(n.x - x) <= SWAY && Math.abs(n.y - y) <= SWAY;
const grown = n => n.kind && n.stage === 2;
// What a creature's amulet gives, or 0 if it wears no such jewel
export const jewel = (n, kind) => grown(n) && n.gem?.kind === kind ? JEWELS[kind].gives[n.gem.level - 1] : 0;
export const nestAt = (s, x, y) => s.nests.find(n => n.x === x && n.y === y && !n.guest); // guests on a visit have no nest

// What the land is really like: how the player shaped it, plus what grown creatures do to it
export function feel(s, x, y) {
  const i = at(x, y), by = []; let t = s.temp[i], w = s.wet[i], calm = 0, rain = 0, damp = false, guard = false;
  for (const n of s.nests) if (grown(n) && !n.guest && reaches(n, x, y)) {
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
// Shape one tile into a kind of land, allowing for what neighbours do to it. Returns whether it worked.
function shapeTile(s, a, b, land) {
  const w = LAND.findIndex(r => r.includes(land)), t = LAND[w].indexOf(land) - 1;
  for (let i = 0; i < 6 && landAt(s, a, b) !== land; i++) {
    const f = feel(s, a, b); if (w === 3) brush(s, 'raise', a, b); else { if (f.high) brush(s, 'lower', a, b); if (f.w !== w) brush(s, f.w < w ? 'wet' : 'dry', a, b); }
    if (f.t !== t) brush(s, f.t < t ? 'warm' : 'cool', a, b);
  }
  return landAt(s, a, b) === land;
}
// The same for the 9 tiles around a spot. Returns how many worked.
export function prepare(s, x, y, land) { let done = 0; for (let b = y - 1; b <= y + 1; b++) for (let a = x - 1; a <= x + 1; a++) if (inside(s, a, b) && shapeTile(s, a, b, land)) done++; return done; }
// Make a creature's home right, land and wish both, without making anybody else unhappy. Returns whether it is content.
const MAKES = { heights: ['crag', 'snowpeak', 'volcano'], water: ['lake', 'ice', 'hotspring'], woods: ['jungle', 'snowywood'], flowers: ['meadow'] };
export function mend(s, n) {
  const want = CREATURES[n.kind].land, others = s.nests.filter(m => m !== n && fine(s, m)), near = d => { const l = []; for (let y = n.y - d; y <= n.y + d; y++) for (let x = n.x - d; x <= n.x + d; x++) if (inside(s, x, y)) l.push([x, y, s.nests.filter(m => m !== n && m.kind && apart(m, { x, y }) <= REACH && CREATURES[m.kind].land === landAt(s, x, y)).length + Math.max(Math.abs(x - n.x), Math.abs(y - n.y)) * .1]); return l.sort((a, b) => a[2] - b[2]); };
  const attempt = (x, y, land, keep) => { const i = at(x, y), was = [s.high[i], s.wet[i], s.temp[i]]; if (shapeTile(s, x, y, land) && keep() && others.every(m => fine(s, m))) return true; [s.high[i], s.wet[i], s.temp[i]] = was; return false; };
  const fill = () => { for (const [x, y] of near(REACH)) { if (room(s, n).land) return; if (landAt(s, x, y) !== want) attempt(x, y, want, () => true); } }; fill();
  const makes = MAKES[n.wish]; let h = home(s, n);
  if (!h.granted && makes) for (const [x, y] of near(3).reverse().sort((a, b) => (landAt(s, a[0], a[1]) === want) - (landAt(s, b[0], b[1]) === want) || a[2] - b[2])) { if (home(s, n).granted) break; const l = landAt(s, x, y); if (makes.includes(l) || nestAt(s, x, y)) continue; const had = room(s, n).land; makes.some(k => attempt(x, y, k, () => room(s, n).land || !had)); }
  if (!h.granted && n.wish === 'dry') for (const [x, y] of near(REACH)) if (WET.includes(landAt(s, x, y))) attempt(x, y, want, () => true) || attempt(x, y, 'meadow', () => true) || attempt(x, y, 'heath', () => true);
  return home(s, n).ok;
}
// What if the land around a spot were shaped for this creature? Looks at today, and at when everyone has grown up.
// works: it would hatch. upset: who would mind now. later: how many tiles short it would end up. spoilt: who would mind then.
export function trial(s, x, y, kind, moving = null, egg = null) {
  const was = shape(s), others = s.nests.filter(n => n !== moving), at = moving && [moving.x, moving.y], one = moving || { id: 0, x, y, kind: null, egg: egg || CREATURES[kind].egg, stage: 0 }, real = s.nests, stages = others.map(n => n.stage), kinds = others.map(n => n.kind);
  const grownUp = yes => { others.forEach((n, i) => { n.stage = yes ? 2 : stages[i]; n.kind = yes && !kinds[i] ? preview(s, n.x, n.y, n.egg).kind : kinds[i]; }); };
  const now = others.map(n => fine(s, n)); s.nests = others; grownUp(true); const then = others.map(n => fine(s, n)); grownUp(false);
  one.x = x; one.y = y; s.nests = [...others, one]; const works = make(s, one, kind, others.filter((n, i) => now[i])), upset = others.filter((n, i) => now[i] && !fine(s, n));
  const grown = { ...one, kind, stage: 2 }; grownUp(true); s.nests = [...others, grown]; const h = room(s, grown), later = Math.max(0, h.need - h.have), spoilt = others.filter((n, i) => then[i] && !fine(s, n)); grownUp(false);
  s.nests = real; if (moving) [moving.x, moving.y] = at; reshape(s, was); return { works, upset, later, spoilt };
}
const fine = (s, n) => n.kind ? home(s, n).ok : !!preview(s, n.x, n.y, n.egg).kind;
// Shape the land for a nest where it stands, then put right anyone it disturbed. Returns whether it suits the newcomer.
function make(s, one, kind, happy) {
  const done = prepare(s, one.x, one.y, CREATURES[kind].land); if (one.kind && !home(s, one).ok) mend(s, one);
  for (const m of happy) if (m.kind && !fine(s, m)) mend(s, m); const mate = one.kind && partner(s, one); if (mate && !home(s, mate).ok) mend(s, mate);
  return one.kind ? home(s, one).ok : done >= HOME[0] && preview(s, one.x, one.y, one.egg).kind === kind;
}
// Move a creature's nest, or make room for an egg already standing there, and shape the land to suit
export function settle(s, n, x, y, kind = n.kind) { if (!canNest(s, x, y, n)) return false; const happy = s.nests.filter(m => m !== n && fine(s, m)); n.x = x; n.y = y; return make(s, n, kind, happy); }
// The best place to make a home for a creature, looking ahead to when everyone is grown
export function plan(s, kind, moving = null, egg = null, near = null) {
  const land = CREATURES[kind].land, mid = (s.size - 1) / 2, list = [];
  for (let y = 0; y < s.size; y++) for (let x = 0; x < s.size; x++) if (canNest(s, x, y, moving) && (!near || apart(near, { x, y }) <= NEAR)) {
    let bad = 0; const far = Math.hypot(x - mid, y - mid);
    for (let b = y - 1; b <= y + 1; b++) for (let a = x - 1; a <= x + 1; a++) { if (!inside(s, a, b)) { bad += 1.5; continue; } const l = landAt(s, a, b); if (l === land) bad -= .5; for (const n of s.nests) if (n !== moving && Math.max(Math.abs(n.x - a), Math.abs(n.y - b)) <= (n.kind ? 2 : 1) && (!n.kind || CREATURES[n.kind].land === l)) bad += 1.5; }
    // Wishes about where the nest is, and not about the land, narrow down the choice
    if (moving?.kind && ['edge', 'company', 'quiet', 'peace'].includes(moving.wish)) { const o = [moving.x, moving.y]; moving.x = x; moving.y = y; if (!GRANT[moving.wish](s, moving)) bad += 100; [moving.x, moving.y] = o; }
    list.push({ x, y, bad: bad - far * .15 }); // towards the edge, which leaves room for the next one
  }
  let best = null; for (const t of list.sort((a, b) => a.bad - b.bad).slice(0, moving?.kind ? 30 : 60)) { const q = trial(s, t.x, t.y, kind, moving, egg); if (!q.works) continue; const score = t.bad + q.upset.length * 20 + q.spoilt.length * 12 + q.later * 3; if (!best || score < best.score) best = { x: t.x, y: t.y, kind, make: true, score, ...q }; if (t.bad > (best?.score ?? 1e9)) break; }
  return best;
}
// Tapping an egg warms it, so it hatches a little sooner
export function warmEgg(s, n) { if (n.kind || !preview(s, n.x, n.y, n.egg).kind) return false; n.p += Math.max(3, n.need * .02); return true; }
export const shape = s => ({ high: [...s.high], wet: [...s.wet], temp: [...s.temp] });
export const reshape = (s, o) => { s.high = [...o.high]; s.wet = [...o.wet]; s.temp = [...o.temp]; };

// An egg is either a type you can buy, or an object laid by a couple: { kinds, parents, genes, temper, want }
export const isHeir = e => !!e && typeof e === 'object';
export const hatches = e => isHeir(e) ? e.kinds : Object.values(EGGS[e].hatch);
const hatchOn = (e, land) => { if (!isHeir(e)) return EGGS[e].hatch[land] || null; const l = e.kinds.filter(k => CREATURES[k].land === land); return l.includes(e.want) ? e.want : l[0] || null; };
// What an egg on this tile would become: the most common land in the 3 by 3 around it
export function preview(s, x, y, type = 'dragon') {
  const count = {}; for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) if (inside(s, x + dx, y + dy)) { const l = landAt(s, x + dx, y + dy); count[l] = (count[l] || 0) + 1; }
  const own = landAt(s, x, y), most = Math.max(...Object.values(count));
  const land = count[own] === most ? own : Object.keys(count).find(l => count[l] === most);
  return { land, count: most, kind: hatchOn(type, land) };
}

export const apart = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const helped = (s, n, effect) => s.nests.filter(m => m !== n && grown(m) && CREATURES[m.kind].effect === effect && apart(m, n) <= SWAY).length;
function tiles(s, n, range, test) { let c = 0; for (let y = n.y - range; y <= n.y + range; y++) for (let x = n.x - range; x <= n.x + range; x++) if (inside(s, x, y) && test(landAt(s, x, y))) c++; return c; }
// Has it enough of its own land? Rivals nearby mean it needs more, a caladrius means it needs less.
export function room(s, n, stage = n.stage) {
  const c = CREATURES[n.kind], peace = helped(s, n, 'pack') > 0, rivals = stage === 2 && jewel(n, 'pearl') > 1 ? [] : s.nests.filter(m => m !== n && m.kind && !(peace && CREATURES[m.kind].effect !== 'pack') && c.rivals.includes(m.kind) && apart(m, n) <= SWAY && !couple(s, m, n)), soothed = helped(s, n, 'soothe') > 0, mate = partner(s, n), cosy = !!mate && apart(mate, n) <= NEAR;
  const have = tiles(s, n, REACH, l => l === c.land), need = Math.max(2, HOME[stage] + rivals.length * RIVAL_NEED - (soothed ? SOOTHE : 0) - (cosy ? COSY : 0) - (stage === 2 ? jewel(n, 'home') : 0) - (s.elders?.turtle ? 1 : 0)); return { want: c.land, have, need, rivals, soothed, cosy, land: have >= need };
}
const WET = ['lake', 'ice', 'hotspring'], TALL = ['crag', 'snowpeak', 'volcano'], WOOD = ['jungle', 'snowywood'];
const GRANT = {
  quiet: (s, n) => !s.nests.some(m => m !== n && apart(m, n) <= 3 && !couple(s, m, n)), company: (s, n) => s.nests.some(m => m !== n && m.kind && apart(m, n) <= 3),
  edge: (s, n) => n.x === 0 || n.y === 0 || n.x === s.size - 1 || n.y === s.size - 1, heights: (s, n) => tiles(s, n, 3, l => TALL.includes(l)) >= 2,
  water: (s, n) => tiles(s, n, 3, l => WET.includes(l)) >= 2, woods: (s, n) => tiles(s, n, 3, l => WOOD.includes(l)) >= 3,
  flowers: (s, n) => tiles(s, n, 3, l => l === 'meadow') >= 3, dry: (s, n) => tiles(s, n, 2, l => WET.includes(l)) === 0,
  peace: (s, n) => s.nests.every(m => m === n || !m.kind || apart(m, n) > 4 || room(s, m).land),
};
export const friends = (s, n) => s.nests.filter(m => m !== n && m.kind && CREATURES[n.kind].friends.includes(m.kind) && apart(m, n) <= 4);
// Everything that decides whether a creature is content
export function home(s, n, stage = n.stage) {
  const h = room(s, n, stage); h.wish = n.wish || null; h.dreamy = !!n.wish && helped(s, n, 'dream') > 0; h.pearl = stage === 2 && jewel(n, 'pearl') > 0; h.granted = !n.wish || h.dreamy || h.pearl || GRANT[n.wish](s, n); h.waits = !!n.wish && stage < 1; h.ok = h.land && (h.granted || h.waits); return h;
}

export function canNest(s, x, y, self) { return inside(s, x, y) && !s.nests.some(n => n !== self && Math.abs(n.x - x) < 2 && Math.abs(n.y - y) < 2); }
export const held = s => EGG_TYPES.reduce((a, t) => a + s.eggs[t], 0) + s.heir.length;
export const met = s => KINDS.filter(k => s.found[k]).length;
export const unlocked = (s, type) => met(s) >= EGGS[type].find || s.eggs[type] > 0;
export function place(s, x, y, type = 'dragon') {
  if (!(isHeir(type) ? s.heir.includes(type) : s.eggs[type] > 0) || !canNest(s, x, y)) return null;
  if (isHeir(type)) s.heir.splice(s.heir.indexOf(type), 1); else s.eggs[type]--; const n = { id: s.nextId++, x, y, p: 0, need: isHeir(type) ? HEIR_HATCH : HATCH[Math.min(s.laid, HATCH.length - 1)], egg: type, kind: null, stage: 0, name: '' };
  s.laid++; s.nests.push(n); return n;
}
export function move(s, n, x, y) { if (!canNest(s, x, y, n)) return false; n.x = x; n.y = y; return true; }

const owned = s => s.nests.length + held(s);
export const eggCost = (s, type = 'dragon') => EGGS[type].cost * Math.max(1, Math.min(10, owned(s)));
export function buyEgg(s, type = 'dragon') { const c = eggCost(s, type); if (s.wonder < c || !unlocked(s, type)) return false; s.wonder -= c; s.eggs[type]++; return true; }
export const landCost = s => s.size < MAX ? LAND_COST[s.size - START] : null;
export function buyLand(s) { const c = landCost(s); if (c == null || s.wonder < c) return false; s.wonder -= c; s.size++; return true; }

export const hearts = n => HEARTS.filter(h => (n.trust || 0) >= h).length;
const wage = (s, n) => EARN[n.stage] + hearts(n) + friends(s, n).length * FRIEND_PAY + (helped(s, n, 'bless') ? BLESS_PAY : 0) + jewel(n, 'sun') + (inLove(s, n) ? PAIR_PAY : 0);
export const pay = (s, n) => s.elders?.serpent ? Math.round(wage(s, n) * 1.25) : wage(s, n);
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
// ---- love: only between grown creatures, and never within the close family ----
export const bond = (s, a, b) => s.bonds.find(l => l.a === a.id && l.b === b.id || l.a === b.id && l.b === a.id) || null;
const bondFor = (s, a, b) => { let l = bond(s, a, b); if (!l) s.bonds.push(l = { a: a.id, b: b.id, love: 0, level: 0, wait: 0, strain: 0, quarrel: false, egg: 0 }); return l; };
export const romance = (s, n) => s.bonds.find(l => l.level >= 2 && (l.a === n.id || l.b === n.id)) || null;
export function partner(s, n) { const l = romance(s, n); return l && s.nests.find(m => m.id === (l.a === n.id ? l.b : l.a)) || null; }
function couple(s, a, b) { const l = s.bonds.length && bond(s, a, b); return !!l && l.level >= 2; }
// A sweetheart or mate who lives on another island
export const afar = (s, n) => s.pals?.find(p => p.id === n.id && p.level >= 2) || null;
const inLove = (s, n) => { const l = romance(s, n); return !!l && l.level === 3 && !l.quarrel || afar(s, n)?.level === 3; };
const elders = (s, n) => (n.parents || []).flatMap(id => [id, ...(s.nests.find(m => m.id === id)?.parents || s.gone[id]?.parents || [])]);
export function kin(s, a, b) { const p = a.parents || [], q = b.parents || []; return elders(s, a).includes(b.id) || elders(s, b).includes(a.id) || p.some(id => q.includes(id)); }
// How well two suit each other: some take longer, but no pair is impossible
export function match(a, b) {
  let m = 1; if (CREATURES[a.kind].friends.includes(b.kind) || CREATURES[b.kind].friends.includes(a.kind)) m *= 1.5; if (CREATURES[a.kind].rivals.includes(b.kind)) m *= .65;
  if (a.temper === b.temper) m *= 1.2; else if (OPPOSITE[a.temper] === b.temper) m *= .75; if (a.temper === 'gentle' || b.temper === 'gentle') m *= 1.1; return m;
}
const rosy = (a, b) => 1 + Math.max(jewel(a, 'rose'), jewel(b, 'rose'));
const charm = (s, a, b) => (helped(s, a, 'charm') || helped(s, b, 'charm') ? 2 : 1) * rosy(a, b);
const spring = (s, n) => (s.elders?.roc ? 1.5 : 1) * (1 + Math.max(0, ...s.nests.filter(m => m !== n && apart(m, n) <= SWAY).map(m => jewel(m, 'spring'))));
// Why these two can't go on a date just now, or '' if they can
export function noDate(s, a, b) {
  if (a === b || !a.kind || !b.kind) return 'nobody'; if (!grown(a) || !grown(b)) return 'young'; if (kin(s, a, b)) return 'kin'; const p = partner(s, a), q = partner(s, b); if (p && p !== b) return 'taken'; if (q && q !== a) return 'taken by another'; if (afar(s, a)) return 'taken'; if (afar(s, b)) return 'taken by another';
  if (!room(s, a).land || !room(s, b).land) return 'unhappy'; // a missing wish is no reason to stay in
  return (bond(s, a, b)?.wait || 0) > 0 ? 'soon' : '';
}
function warmUp(s, l, points, out, chosen) {
  const was = l.level; l.love = Math.min(l.level >= 2 || chosen ? 1e9 : LOVE[2] - .5, l.love + points); while (l.level < 3 && l.love >= LOVE[l.level + 1] && (l.level !== 1 || chosen)) { l.level++; if (chosen && l.level > was) break; }
  if (l.level === 3) l.love = Math.min(l.love, LOVE[3]); if (l.level > was) { if (l.level === 3) l.egg = LAY - 60; out.push({ type: 'bond', level: l.level, a: s.nests.find(n => n.id === l.a), b: s.nests.find(n => n.id === l.b) }); }
}
// A date that you arranged. This is the only way two friends become sweethearts, so couples are always your choice.
export function date(s, a, b) { if (noDate(s, a, b)) return null; const l = bondFor(s, a, b), out = [], more = DATE * match(a, b) * charm(s, a, b); l.wait = DATE_WAIT; l.strain = Math.max(0, l.strain - 40); s.dates++; warmUp(s, l, more, out, true); return { events: out, more, bond: l }; }
// Playing together on their own helps a little
export function played(s, a, b) { if (!grown(a) || !grown(b) || kin(s, a, b)) return []; const l = bondFor(s, a, b), out = []; if ((l.rest || 0) > s.time) return out; l.rest = s.time + PLAY_WAIT; warmUp(s, l, match(a, b), out); return out; }
export function part(s, a, b) { const l = bond(s, a, b); if (!l) return; Object.assign(l, { level: 1, love: LOVE[1], quarrel: false, strain: 0, egg: 0 }); }
// What a little one inherits
export function inherit(a, b, r) {
  const pick = (p, q) => r() < .5 ? p : q, A = looks(a), B = looks(b), g = { coat: pick(A.coat, B.coat), wing: pick(A.wing, B.wing), mark: pick(A.mark, B.mark), size: Math.max(.86, Math.min(1.16, (A.size + B.size) / 2 + (r() - .5) * .1)) };
  // Most take something you can see from each side
  if (g.coat === g.wing && r() < .75) { const other = [A.wing, B.wing, A.coat, B.coat].find(k => k !== g.coat); if (other) g.wing = other; }
  if (r() < .2) g.mark = MARKS[1 + Math.floor(r() * (MARKS.length - 1))]; if (r() < .06) g[r() < .5 ? 'coat' : 'wing'] = RARE[Math.floor(r() * RARE.length)]; g.size = Math.round(g.size * 100) / 100; return g;
}
export const looks = n => n.genes || { coat: n.kind, wing: n.kind, mark: 'plain', size: 1 };
const nature = r => Object.keys(TEMPERS)[Math.floor(r() * 5)];
function wild(kind, r) { return { coat: kind, wing: kind, mark: r() < .25 ? MARKS[1 + Math.floor(r() * (MARKS.length - 1))] : 'plain', size: Math.round((.94 + r() * .12) * 100) / 100 }; }
function hearths(s, dt, out) {
  const all = s.nests.filter(grown);
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const a = all[i], b = all[j]; if (a.ok && b.ok && apart(a, b) <= NEAR && !kin(s, a, b)) { const l = bondFor(s, a, b); if (!l.quarrel && l.love < LOVE[3]) warmUp(s, l, LOVE_NEAR * match(a, b) * charm(s, a, b) * dt / 60, out); } }
  for (const l of s.bonds) {
    if (l.wait > 0) l.wait -= dt; if (l.level < 2) continue; const a = s.nests.find(n => n.id === l.a), b = s.nests.find(n => n.id === l.b), well = a.ok && b.ok && apart(a, b) <= NEAR;
    // Kept apart or unhappy, a couple will quarrel. Putting that right always mends it.
    l.strain = Math.max(0, Math.min(STRAIN, l.strain + (well ? -dt * 2.5 : dt))); if (!l.quarrel && l.strain >= STRAIN && jewel(a, 'pearl') < 3 && jewel(b, 'pearl') < 3) { l.quarrel = true; out.push({ type: 'quarrel', a, b }); } else if (l.quarrel && l.strain <= 0) { l.quarrel = false; out.push({ type: 'mended', a, b }); }
    if (l.level < 3 || l.quarrel || !well || s.heir.length >= HEIRS || [...s.heir, ...s.nests.map(n => n.egg)].some(e => isHeir(e) && e.parents.includes(a.id) && e.parents.includes(b.id))) continue;
    if ((l.egg += dt * rosy(a, b)) >= LAY) { l.egg = 0; l.brood = (l.brood || 0) + 1; const r = rng(s.seed * 13 + a.id * 101 + b.id * 1009 + l.brood * 7), e = { kinds: [...new Set([a.kind, b.kind])], parents: [a.id, b.id], genes: inherit(a, b, r), temper: r() < .2 ? nature(r) : r() < .5 ? a.temper : b.temper, want: null }; s.heir.push(e); out.push({ type: 'laid', a, b, egg: e }); }
  }
}
// A creature leaves to live on another island. Its family remembers it.
export function goodbye(s, n) { if (!n.kind) return false; s.gone[n.id] = { name: n.name, kind: n.kind, parents: n.parents || [] }; s.nests = s.nests.filter(m => m !== n); s.bonds = s.bonds.filter(l => l.a !== n.id && l.b !== n.id); s.pals = s.pals.filter(p => p.id !== n.id); s.wonder += GOODBYE + gemWorth(n); return true; }
export const nameOf = (s, id) => s.nests.find(n => n.id === id)?.name || s.gone[id]?.name || 'someone';
export const children = (s, n) => s.nests.filter(m => m.kind && m.parents?.includes(n.id));

// ---- the Ancients ----
const lands = s => { const l = []; for (let y = 0; y < s.size; y++) for (let x = 0; x < s.size; x++) l.push([x, y, landAt(s, x, y)]); return l; };
// The largest stretch of joined water, as a list of tiles
function sea(s) {
  const wet = new Map(lands(s).filter(t => WET.includes(t[2])).map(t => [t[0] + ',' + t[1], t])); let best = [];
  while (wet.size) { const [k, t] = wet.entries().next().value, part = [t]; wet.delete(k); for (let i = 0; i < part.length; i++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = part[i][0] + a + ',' + (part[i][1] + b); if (wet.has(q)) { part.push(wet.get(q)); wet.delete(q); } } if (part.length > best.length) best = part; } return best;
}
// What an Ancient asks of the island, and how near it is: [{ text, now, of }]
export function asks(s, kind) {
  const all = s.nests.filter(n => n.kind), sad = all.filter(n => !home(s, n).ok).length, up = all.filter(grown), out = [{ id: 'calm', text: 'Nobody unhappy', now: sad ? 0 : 1, of: 1, sad }, { id: 'folk', text: `${FOLK} grown creatures`, now: up.length, of: FOLK }];
  if (kind === 'turtle') out.push({ id: 'kinds', text: `${KINDS_OF_LAND} kinds of land`, now: new Set(lands(s).map(t => t[2])).size, of: KINDS_OF_LAND });
  if (kind === 'serpent') out.push({ id: 'sea', text: `${WIDE} tiles of joined water, ice or hot spring`, now: sea(s).length, of: WIDE });
  if (kind === 'roc') out.push({ id: 'high', text: `${WIDE} tiles of high ground`, now: lands(s).filter(t => TALL.includes(t[2])).length, of: WIDE }, { id: 'wings', text: `${WINGS} grown creatures that fly`, now: up.filter(n => CREATURES[n.kind].flies).length, of: WINGS });
  return out;
}
export const suits = (s, kind) => asks(s, kind).every(a => a.now >= a.of);
export const elderCost = s => ELDER_COST[Math.min(2, Object.keys(s.elders).length)];
export function noElder(s, kind) { return s.elders[kind] ? 'here' : s.ancient ? 'busy' : met(s) < ELDER_FIND ? 'young' : s.wonder < elderCost(s) ? 'wonder' : ''; }
export function callElder(s, kind) { if (!Object.hasOwn(ELDERS, kind) || noElder(s, kind)) return false; s.wonder -= elderCost(s); s.ancient = { kind, p: 0, ok: suits(s, kind) }; return true; }
// Shape the land an Ancient asks for, without upsetting anyone who is content now. Returns whether the land is right.
export function ready(s, kind) {
  const happy = s.nests.filter(n => fine(s, n)), spare = (x, y) => s.nests.filter(n => apart(n, { x, y }) <= REACH && n.kind).length, free = () => lands(s).filter(([x, y]) => !nestAt(s, x, y)).sort((a, b) => spare(a[0], a[1]) - spare(b[0], b[1]) || a[0] + a[1] - b[0] - b[1]);
  const attempt = (x, y, land) => { const i = at(x, y), was = [s.high[i], s.wet[i], s.temp[i]]; if (shapeTile(s, x, y, land) && happy.every(n => fine(s, n))) return true; [s.high[i], s.wet[i], s.temp[i]] = was; return false; }, land = () => asks(s, kind)[2];
  if (kind === 'turtle') { for (const l of LAND.flat()) { const have = lands(s).map(t => t[2]); if (new Set(have).size >= KINDS_OF_LAND) break; if (have.includes(l)) continue; for (const [x, y, was] of free()) if (have.filter(h => h === was).length > 1 && attempt(x, y, l)) break; } }
  if (kind === 'roc') for (const [x, y, was] of free()) { if (land().now >= WIDE) break; if (!TALL.includes(was)) ['crag', 'snowpeak', 'volcano'].some(l => attempt(x, y, l)); }
  if (kind === 'serpent') { // grow the largest water outwards, and try again from elsewhere if it gets stuck
    const start = shape(s); let best = [land().now, start], tries = [null, ...free().filter((t, i) => i % 9 === 0)]; for (const from of tries) { if (best[0] >= WIDE) break; reshape(s, start); if (from && !WET.includes(from[2]) && !['lake', 'ice', 'hotspring'].some(l => attempt(from[0], from[1], l))) continue;
      const part = from ? [from] : sea(s), key = new Set(part.map(t => t[0] + ',' + t[1])); for (let i = 0; i < part.length && land().now < WIDE; i++) for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const x = part[i][0] + a, y = part[i][1] + b, k = x + ',' + y; if (!inside(s, x, y) || key.has(k) || land().now >= WIDE) continue; key.add(k); if (WET.includes(landAt(s, x, y)) || !nestAt(s, x, y) && ['lake', 'ice', 'hotspring'].some(l => attempt(x, y, l))) part.push([x, y]); }
      const now = land().now; if (now > best[0]) best = [now, shape(s)]; } reshape(s, best[1]); }
  return land().now >= land().of;
}

// ---- amulets: something for a creature that has nothing left to grow into ----
// Why the next level can't be bought yet, or ''. The first level sets the jewel.
export function noGem(s, n) { const l = n.gem?.level || 0; return !grown(n) ? 'young' : l >= 3 ? 'top' : hearts(n) < GEM_HEARTS[l] ? 'hearts' : s.wonder < GEM_COST[l] ? 'wonder' : ''; }
export function setGem(s, n, kind) {
  if (!Object.hasOwn(JEWELS, kind) || !grown(n)) return false; if (n.gem && n.gem.kind !== kind) { if (s.wonder < RECUT) return false; s.wonder -= RECUT; n.gem.kind = kind; return true; } // the same level, in another jewel
  if (noGem(s, n)) return false; const l = n.gem?.level || 0; s.wonder -= GEM_COST[l]; n.gem = { kind, level: l + 1 }; return true;
}
export const gemWorth = n => n.gem ? GEM_COST.slice(0, n.gem.level).reduce((a, c) => a + c, 0) : 0;
export const cleanGem = g => g && Object.hasOwn(JEWELS, g.kind) && [1, 2, 3].includes(g.level) ? { kind: g.kind, level: g.level } : undefined;

// After a friendly match everyone goes home tired and pleased. Winners get a ribbon each.
export const PRIZE = [[25, 10], [40, 15], [60, 20]];
export function matchDone(s, ids, result, level) {
  const won = result === 0, wonder = won ? PRIZE[level][0] : result === 1 ? PRIZE[level][1] : Math.round((PRIZE[level][0] + PRIZE[level][1]) / 2); s.wonder += wonder; s.matches++; if (won) { s.wins++; s.beat = Math.max(s.beat, level); }
  for (const n of s.nests) if (ids.includes(n.id)) { n.trust = (n.trust || 0) + 1; if (won) n.ribbons = (n.ribbons || 0) + 1; } return wonder;
}

// The two aims: one of each dragon, then twelve different creatures, all grown and content at the same time
export const settled = (s, kinds = KINDS) => kinds.filter(k => s.nests.some(n => n.kind === k && n.stage === 2 && home(s, n).ok));
const complete = (s, kinds) => kinds.every(k => s.nests.some(n => n.kind === k && n.stage === 2)) && settled(s, kinds).length === kinds.length;

// Move time on. Returns what happened, for the page to show.
export function tick(s, dt) {
  const out = []; s.time += dt;
  for (const n of s.nests) {
    if (!n.kind) {
      const k = preview(s, n.x, n.y, n.egg).kind; n.asleep = !k; if (!k) continue;
      if ((n.p += dt * (helped(s, n, 'herald') ? 2 : 1) * spring(s, n)) < n.need) continue;
      const names = CREATURES[k].names; let i = 0; while (i < names.length && (s.nests.some(m => m.name === names[i]) || Object.values(s.gone).some(m => m.name === names[i]))) i++;
      n.trust = 0; n.petT = 0; n.name = names[i] || names[n.id % names.length] + ' ' + n.id; n.kind = k; n.stage = 0; n.p = 0; delete n.need; delete n.asleep; 
      { const e = n.egg, r = rng(s.seed * 29 + n.id * 3 + 1); if (isHeir(e)) { n.parents = e.parents; n.genes = e.genes; n.temper = e.temper; } else { n.genes = wild(k, r); n.temper = nature(r); } delete n.egg; }
      const w = CREATURES[k].wishes; if (w) n.wish = w[Math.floor(rng(s.seed * 17 + n.id)() * w.length)];
      const first = !s.found[k]; s.found[k] = (s.found[k] || 0) + 1; if (first) s.wonder += FIND_BONUS;
      out.push({ type: 'hatch', n, first });
      if (first) for (const t of EGG_TYPES) if (EGGS[t].find && met(s) === EGGS[t].find) out.push({ type: 'egg', t });
    } else {
      if (n.petT > 0) n.petT -= dt;
      const h = home(s, n), ok = h.ok;
      // Enough land is all it takes to grow. A wish only decides whether it is content, and so makes Wonder
      if (h.land && n.stage < 2 && (n.p += dt * (helped(s, n, 'swift') ? 2 : 1) * spring(s, n)) >= GROW[n.stage]) { n.stage++; n.p = 0; out.push({ type: 'grow', n }); }
      if (n.ok !== undefined && n.ok !== ok) out.push({ type: ok ? 'content' : 'sulk', n });
      n.ok = ok; if (!ok) continue;
      s.wonder += pay(s, n) * dt / 60;
    }
  }
  hearths(s, dt, out);
  if (s.ancient) { const a = s.ancient; if ((a.wait = (a.wait || 0) - dt) <= 0) { a.ok = suits(s, a.kind); a.wait = dt > 1 ? 30 : 1; } if (a.ok && (a.p += dt) >= ELDER_WARM) { s.elders[a.kind] = 1; s.ancient = null; out.push({ type: 'ancient', kind: a.kind }); } }
  if (s.snacks.length < SNACK_MAX && s.nests.some(n => n.kind) && (s.snackT += dt * (s.nests.some(n => grown(n) && n.ok && CREATURES[n.kind].effect === 'forage') ? 2 : 1)) >= SNACK_EVERY) { s.snackT = 0; const k = growSnack(s); if (k) out.push({ type: 'snack', k }); }
  if (!held(s) && s.wonder < eggCost(s) && !s.nests.some(n => !n.kind)) { if ((s.free += dt) >= FREE_EGG && earning(s) === 0) { s.free = 0; s.eggs.dragon++; out.push({ type: 'gift' }); } } else s.free = 0;
  if (!s.won && complete(s, DRAGONS)) { s.won = true; out.push({ type: 'won' }); }
  if (!s.family && s.nests.length >= FAMILY && settled(s).length >= FAMILY) { s.family = true; out.push({ type: 'family' }); }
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
  if (Number.isFinite(s.eggs)) s.eggs = { dragon: s.eggs, feather: 0, hoof: 0 };
  // Saves from before 0.7.5 have no furred eggs. Islands that have met enough creatures get their first as a present.
  if (s.eggs && s.eggs.fur === undefined) { const ready = s.found && met(s) >= EGGS.fur.find; s.eggs.fur = ready ? 1 : 0; if (ready) s.news = 'fur'; }
  if (!s.eggs || !EGG_TYPES.every(t => s.eggs[t] >= 0)) return null; s.family = !!s.family;
  // Saves from before 0.5 know nothing of love
  const goodEgg = e => isHeir(e) ? Array.isArray(e.kinds) && e.kinds.length && e.kinds.every(k => CREATURES[k]) && Array.isArray(e.parents) && !!e.genes : !!EGGS[e], alive = id => s.nests.some(n => n.id === id && n.kind);
  s.heir = Array.isArray(s.heir) ? s.heir.filter(e => isHeir(e) && goodEgg(e)) : []; s.gone = s.gone && typeof s.gone === 'object' ? s.gone : {}; s.bonds = Array.isArray(s.bonds) ? s.bonds.filter(l => l && alive(l.a) && alive(l.b) && Number.isFinite(l.love)) : []; for (const k of ['dates', 'matches', 'wins']) if (!Number.isFinite(s[k])) s[k] = 0;
  for (const n of s.nests) { if (!n.kind && !goodEgg(n.egg)) n.egg = 'dragon'; if (n.kind && !TEMPERS[n.temper]) n.temper = nature(rng(s.seed * 29 + n.id * 3 + 1)); if (n.genes && !(CREATURES[n.genes.coat] || RARE.includes(n.genes.coat))) delete n.genes; if (n.wish && !GRANT[n.wish]) delete n.wish; if (n.gem && !(n.gem = cleanGem(n.gem))) delete n.gem; }
  // Since 1.0: the Ancients
  s.elders = Object.fromEntries(Object.keys(ELDERS).filter(k => s.elders?.[k]).map(k => [k, 1])); s.ancient = s.ancient && Object.hasOwn(ELDERS, s.ancient.kind) && !s.elders[s.ancient.kind] && s.ancient.p >= 0 ? { kind: s.ancient.kind, p: s.ancient.p, ok: false } : null;
  // Since 0.9: goals, keepsakes and what they count
  for (const k of ['paired', 'visits', 'swaps', 'twins']) if (!Number.isFinite(s[k])) s[k] = 0; if (!Number.isFinite(s.beat)) s.beat = -1; for (const k of ['goals', 'shows']) if (!s[k] || typeof s[k] !== 'object') s[k] = {}; delete s.shows.lanterns;
  s.pals = Array.isArray(s.pals) ? s.pals.filter(p => p && alive(p.id) && typeof p.uid === 'string' && CREATURES[p.kind] && Number.isFinite(p.love) && p.level >= 0 && p.level <= 3) : []; for (const p of s.pals) if (!Number.isFinite(p.laid)) p.laid = -1e9; // since 0.8
  s.snacks = Array.isArray(s.snacks) ? s.snacks.filter(k => k && SNACKS[k.kind] && inside(s, k.x, k.y)) : []; for (const k of ['snackT', 'snackN', 'petted', 'ate']) if (!Number.isFinite(s[k])) s[k] = 0;
  return s;
}
