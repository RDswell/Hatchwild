// The rules of Hatchwild. This file never touches the page, so it also runs in Node.
import { LAND, CREATURES, KINDS, DRAGON_EGG, SNACKS } from './creatures.js';

export const MAX = 12, START = 7, REACH = 2, SWAY = 3; // home is within 2 tiles of the nest; a grown creature sways land within 3
export const HOME = [4, 6, 8];              // tiles of its own land a hatchling, young and grown creature needs
export const GROW = [240, 480];             // seconds of contentment to become young, then grown
export const EARN = [6, 10, 15];            // Wonder a minute, while content
export const HATCH = [60, 180, 300, 480, 600, 900]; // seconds for the first egg, the second, and so on
export const LAND_COST = [40, 80, 140, 220, 320];
export const FIND_BONUS = 15, FREE_EGG = 180, AWAY_MAX = 8 * 3600;
export const HEARTS = [3, 8, 15, 24, 35];    // trust needed for each heart; a heart adds 1 Wonder a minute
export const PET_WAIT = 60, SNACK_EVERY = 50, SNACK_MAX = 3;
export const TOOLS = ['raise', 'lower', 'wet', 'dry', 'warm', 'cool'];

const at = (x, y) => y * MAX + x;
export const inside = (s, x, y) => x >= 0 && y >= 0 && x < s.size && y < s.size;
export function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export function newGame(seed = 1) {
  const s = { v: 1, seed, size: START, high: [], wet: [], temp: [], nests: [], eggs: 1, wonder: 10, laid: 0, nextId: 1, found: {}, free: 0, time: 0, won: false, snacks: [], snackT: 0, snackN: 0, petted: 0, ate: 0 };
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
  const i = at(x, y); let t = s.temp[i], w = s.wet[i], calm = 0; const by = [];
  for (const n of s.nests) if (grown(n) && reaches(n, x, y)) {
    const e = CREATURES[n.kind].effect; by.push(n);
    if (e === 'warm') t++; else if (e === 'cool') t--; else if (e === 'calm') calm++; else if (e === 'damp' && w === 0) w = 1;
  }
  t = t > 0 ? Math.max(0, t - calm) : Math.min(0, t + calm);
  return { t: Math.max(-1, Math.min(1, t)), w, high: s.high[i], by };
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
export const shape = s => ({ high: [...s.high], wet: [...s.wet], temp: [...s.temp] });
export const reshape = (s, o) => { s.high = [...o.high]; s.wet = [...o.wet]; s.temp = [...o.temp]; };

// What an egg on this tile would become: the most common land in the 3 by 3 around it
export function preview(s, x, y) {
  const count = {}; for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) if (inside(s, x + dx, y + dy)) { const l = landAt(s, x + dx, y + dy); count[l] = (count[l] || 0) + 1; }
  const own = landAt(s, x, y), most = Math.max(...Object.values(count));
  const land = count[own] === most ? own : Object.keys(count).find(l => count[l] === most);
  return { land, count: most, kind: DRAGON_EGG[land] || null };
}

export function home(s, n, stage = n.stage) {
  const want = CREATURES[n.kind].land; let have = 0;
  for (let y = n.y - REACH; y <= n.y + REACH; y++) for (let x = n.x - REACH; x <= n.x + REACH; x++) if (inside(s, x, y) && landAt(s, x, y) === want) have++;
  return { want, have, need: HOME[stage], ok: have >= HOME[stage] };
}

export function canNest(s, x, y, self) { return inside(s, x, y) && !s.nests.some(n => n !== self && Math.abs(n.x - x) < 2 && Math.abs(n.y - y) < 2); }
export function place(s, x, y) {
  if (s.eggs < 1 || !canNest(s, x, y)) return null;
  s.eggs--; const n = { id: s.nextId++, x, y, p: 0, need: HATCH[Math.min(s.laid, HATCH.length - 1)], kind: null, stage: 0, name: '' };
  s.laid++; s.nests.push(n); return n;
}
export function move(s, n, x, y) { if (!canNest(s, x, y, n)) return false; n.x = x; n.y = y; return true; }

const owned = s => s.nests.length + s.eggs;
export const eggCost = s => 20 * Math.max(1, owned(s));
export function buyEgg(s) { const c = eggCost(s); if (s.wonder < c) return false; s.wonder -= c; s.eggs++; return true; }
export const landCost = s => s.size < MAX ? LAND_COST[s.size - START] : null;
export function buyLand(s) { const c = landCost(s); if (c == null || s.wonder < c) return false; s.wonder -= c; s.size++; return true; }

export const hearts = n => HEARTS.filter(h => (n.trust || 0) >= h).length;
const pay = n => EARN[n.stage] + hearts(n);
export const earning = s => s.nests.reduce((a, n) => a + (n.kind && home(s, n).ok ? pay(n) : 0), 0);

// Stroking always feels nice, but only counts towards trust once a minute
export function pet(s, n) { s.petted++; if (n.petT > 0) return 0; const h = hearts(n); n.petT = PET_WAIT; n.trust = (n.trust || 0) + 1; return hearts(n) > h ? 2 : 1; }
// Returns what the snack did, or null if it has gone. A favourite is worth twice as much.
export function eat(s, n, id) {
  const i = s.snacks.findIndex(k => k.id === id); if (i < 0) return null; const [k] = s.snacks.splice(i, 1), fav = k.kind === n.kind, h = hearts(n); s.ate++;
  n.trust = (n.trust || 0) + (fav ? 2 : 1); const out = { fav, heart: hearts(n) > h, wonder: 0, grew: 0 };
  if (n.stage < 2) n.p += out.grew = fav ? 30 : 15; else s.wonder += out.wonder = fav ? 6 : 3;
  return out;
}
function growSnack(s) {
  const r = rng(s.seed * 31 + ++s.snackN), spots = [];
  for (let y = 0; y < s.size; y++) for (let x = 0; x < s.size; x++) { const k = DRAGON_EGG[landAt(s, x, y)]; if (k && !nestAt(s, x, y) && !s.snacks.some(o => o.x === x && o.y === y)) spots.push({ x, y, kind: k }); }
  if (!spots.length) return null; const p = spots[Math.floor(r() * spots.length)]; const k = { id: s.snackN, ...p }; s.snacks.push(k); return k;
}
// The aim of 0.1: one of each dragon, all grown, all content at once
export const complete = s => KINDS.every(k => s.nests.some(n => n.kind === k && n.stage === 2 && home(s, n).ok));

// Move time on. Returns what happened, for the page to show.
export function tick(s, dt) {
  const out = []; s.time += dt;
  for (const n of s.nests) {
    if (!n.kind) {
      const k = preview(s, n.x, n.y).kind; n.asleep = !k; if (!k) continue;
      if ((n.p += dt) < n.need) continue;
      const names = CREATURES[k].names; let i = 0; while (i < names.length && s.nests.some(m => m.name === names[i])) i++;
      n.trust = 0; n.petT = 0; n.name = names[i] || names[n.id % names.length] + ' ' + n.id; n.kind = k; n.stage = 0; n.p = 0; delete n.need; delete n.asleep;
      const first = !s.found[k]; s.found[k] = (s.found[k] || 0) + 1; if (first) s.wonder += FIND_BONUS;
      out.push({ type: 'hatch', n, first });
    } else {
      if (n.petT > 0) n.petT -= dt;
      const ok = home(s, n).ok;
      if (n.ok !== undefined && n.ok !== ok) out.push({ type: ok ? 'content' : 'sulk', n });
      n.ok = ok; if (!ok) continue;
      s.wonder += pay(n) * dt / 60;
      if (n.stage < 2 && (n.p += dt) >= GROW[n.stage]) { n.stage++; n.p = 0; out.push({ type: 'grow', n }); }
    }
  }
  if (s.snacks.length < SNACK_MAX && s.nests.some(n => n.kind) && (s.snackT += dt) >= SNACK_EVERY) { s.snackT = 0; const k = growSnack(s); if (k) out.push({ type: 'snack', k }); }
  if (!s.eggs && s.wonder < eggCost(s) && !s.nests.some(n => !n.kind)) { if ((s.free += dt) >= FREE_EGG && earning(s) === 0) { s.free = 0; s.eggs++; out.push({ type: 'gift' }); } } else s.free = 0;
  if (!s.won && complete(s)) { s.won = true; out.push({ type: 'won' }); }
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
  // Saves from 0.1 have no snacks or trust
  s.snacks = Array.isArray(s.snacks) ? s.snacks.filter(k => k && SNACKS[k.kind] && inside(s, k.x, k.y)) : []; for (const k of ['snackT', 'snackN', 'petted', 'ate']) if (!Number.isFinite(s[k])) s[k] = 0;
  return s;
}
