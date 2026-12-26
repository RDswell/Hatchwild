// What dragons do all day: walk, fly, swim, nap, visit, chase and show off. None of it changes the rules in sim.js,
// and none of it is saved. It never touches the page, so it runs in Node too.
import * as G from './sim.js';
import { CREATURES } from './creatures.js';
const HIGH = new Set(['snowpeak', 'crag', 'volcano']), DEEP = new Set(['lake', 'hotspring']);
const SPEED = [1.1, 1, .95], RANGE = [2, 3, 4];

export class Life {
  constructor(rand = Math.random) { this.r = rand; this.all = new Map(); this.out = []; this.still = false; }
  of(n) { return this.all.get(n.id); }
  tell(type, a, more) { this.out.push({ type, a, ...more }); }
  // Height of the ground underfoot. Dragons perch on top of mountains, except where a nest has flattened one.
  ground(s, x, y) { const l = G.landAt(s, x, y); return HIGH.has(l) ? 15 + (G.nestAt(s, x, y) ? 0 : 23) : l === 'ice' || DEEP.has(l) ? -4 : 0; }
  cost(s, a, x, y) {
    const n = G.nestAt(s, x, y); if (n) return n.id === a.id ? 1 : 0; const l = G.landAt(s, x, y);
    if (DEEP.has(l)) return CREATURES[a.kind].walks === 'water' ? 1 : 0; if (l === 'volcano') return CREATURES[a.kind].walks === 'fire' ? 1.5 : 0; return HIGH.has(l) ? (CREATURES[a.kind].land === l ? 1.5 : 3) : 1;
  }
  path(s, a, tx, ty) {
    const M = G.MAX, sx = Math.round(a.x), sy = Math.round(a.y), best = { [sy * M + sx]: 0 }, from = {}, open = [[0, sx, sy]];
    while (open.length) {
      let i = 0; for (let j = 1; j < open.length; j++) if (open[j][0] < open[i][0]) i = j; const [d, x, y] = open.splice(i, 1)[0];
      if (x === tx && y === ty) { const p = []; for (let k = ty * M + tx; k !== sy * M + sx; k = from[k]) p.unshift([k % M, Math.floor(k / M)]); return p; }
      if (d > best[y * M + x]) continue;
      for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) if ((dx || dy) && G.inside(s, x + dx, y + dy)) {
        const c = this.cost(s, a, x + dx, y + dy); if (!c || dx && dy && (!this.cost(s, a, x + dx, y) || !this.cost(s, a, x, y + dy))) continue;
        const e = d + c * (dx && dy ? 1.4 : 1), k = (y + dy) * M + x + dx; if (e < (best[k] ?? 1e9)) { best[k] = e; from[k] = y * M + x; open.push([e, x + dx, y + dy]); }
      }
    }
    return null;
  }
  // Set off for a tile, then do something there. Flies when there is no way on foot, or just for the joy of it.
  go(s, a, x, y, then, { fast = 1, fly = false } = {}) {
    const p = fly ? null : this.path(s, a, x, y); a.path = p ? p.length ? p : [[x, y]] : [[x, y]]; a.fly = !p; a.fast = fast; a.then = then; a.leg = null; a.act = 'go'; a.t = 0; if (a.fly) this.tell('flap', a);
  }
  set(a, act, dur, more) { a.act = act; a.t = 0; a.dur = dur; a.path = []; a.leg = null; a.then = null; a.fly = false; a.pal = null; a.next = null; Object.assign(a, more); }
  home(s, a, n, then, o) { if (Math.abs(a.x - n.x) + Math.abs(a.y - n.y) < .01) then(); else this.go(s, a, n.x, n.y, then, o); }
  // Room for one more here? Big dragons keep further apart.
  free(s, x, y, a, gap = 1) { const near = (p, q) => Math.max(Math.abs(p - x), Math.abs(q - y)) < gap; return G.inside(s, x, y) && ![...this.all.values()].some(b => b !== a && b.id !== a.id && (near(Math.round(b.x), Math.round(b.y)) || b.path.length && near(...b.path.at(-1)))); }
  spot(s, a, n, range) {
    const ok = []; for (let y = n.y - range; y <= n.y + range; y++) for (let x = n.x - range; x <= n.x + range; x++) if (this.free(s, x, y, a, a.stage ? 2 : 1) && this.cost(s, a, x, y) && !(x === Math.round(a.x) && y === Math.round(a.y))) ok.push([x, y]);
    return ok.length ? ok[Math.floor(this.r() * ok.length)] : null;
  }
  beside(s, a, b) {
    const x = Math.round(b.x), y = Math.round(b.y), big = a.stage + b.stage > 2, fits = l => l.map(([i, j]) => [x + i, y + j]).filter(([i, j]) => this.free(s, i, j, a) && this.cost(s, a, i, j));
    // Side by side on screen, so they end up nose to nose and not on top of each other
    let ok = fits(big ? [[2, -2], [-2, 2]] : [[1, -1], [-1, 1]]); if (!ok.length) ok = fits(big ? [[2, -1], [-1, 2], [1, -2], [-2, 1], [1, -1], [-1, 1]] : [[1, 0], [0, 1], [-1, 0], [0, -1]]);
    return ok.sort((p, q) => Math.hypot(p[0] - a.x, p[1] - a.y) - Math.hypot(q[0] - a.x, q[1] - a.y))[0] || null;
  }
  look(a, b) { const d = (b.x - b.y) - (a.x - a.y); if (d) a.face = d > 0 ? 1 : -1; }

  choose(s, a, n) {
    const r = this.r, rest = () => this.set(a, 'rest', 3 + r() * 5);
    if (this.still) return a.tired > .8 ? this.set(a, 'nap', 30) : rest();
    if (a.tired > 1) return this.home(s, a, n, () => this.set(a, 'nap', 18 + r() * 16));
    const like = CREATURES[a.kind].friends, k = r(), idle = [...this.all.values()].filter(b => b !== a && b.act === 'rest' && !b.sad && b.tired < 1 && Math.hypot(b.x - a.x, b.y - a.y) < 9);
    const beau = G.partner(s, n), love = beau && this.of(beau); if (love && love.act === 'rest' && !love.sad && r() < .35) return this.visit(s, a, love);
    // Each nature has its favourite way to spend the day
    if (n.temper === 'playful' && idle.length && r() < .16 && this.chase(s, a, idle[Math.floor(r() * idle.length)])) return;
    if ((n.temper === 'bold' || n.temper === 'proud') && r() < .1) return this.trick(a);
    if (n.temper === 'shy' && r() < .16) return this.home(s, a, n, rest);
    if (k < (n.temper === 'gentle' ? .32 : .24) && idle.length) { const pals = idle.filter(b => like.includes(b.kind)); const l = pals.length && r() < .7 ? pals : idle; return this.visit(s, a, l[Math.floor(r() * l.length)]); }
    if (k < .36 && idle.length && this.chase(s, a, idle[Math.floor(r() * idle.length)])) return;
    if (k < .46) return this.trick(a);
    if (k < .52) { this.tell('flap', a); return this.set(a, 'stretch', 1.4); }
    if (k < .84) { const fly = CREATURES[a.kind].flies && n.stage === 2 && r() < .3, p = this.spot(s, a, n, fly ? 6 : RANGE[n.stage]); if (p) return this.go(s, a, ...p, rest, { fly }); }
    if (k < .92) return this.home(s, a, n, rest);
    rest();
  }
  trick(a) { this.set(a, 'trick', 1.5); this.tell('breath', a); }
  visit(s, a, b) {
    const p = this.beside(s, a, b); if (!p) return this.set(a, 'rest', 2);
    this.set(b, 'wait', 14, { pal: a.id }); this.look(b, a);
    this.go(s, a, ...p, () => {
      if (b.pal !== a.id || b.act !== 'wait') return this.set(a, 'rest', 3);
      this.look(a, b); this.look(b, a); const spar = CREATURES[a.kind].rivals.includes(b.kind) && this.r() < .7;
      this.set(a, spar ? 'spar' : 'nuzzle', 3.2, { pal: b.id }); this.set(b, spar ? 'spar' : 'nuzzle', 3.2, { pal: a.id, late: .8 }); if (spar) { this.tell('breath', a); this.tell('breath', b, { wait: .9 }); } else { this.tell('heart', a); this.tell('played', a, { b }); }
    });
    a.pal = b.id;
  }
  chase(s, a, b) {
    const first = this.beside(s, a, b); if (!first) return false; const n = { x: Math.round(b.x), y: Math.round(b.y) }, ghost = { ...b, x: n.x, y: n.y }, way = [];
    for (let i = 0; i < 4; i++) { const p = this.spot(s, ghost, n, 3), q = p && this.path(s, ghost, ...p); if (q?.length) { way.push(...q); [ghost.x, ghost.y] = p; } }
    // The one behind must be able to follow every step
    if (way.length < 5 || way.some(([x, y]) => !this.cost(s, a, x, y))) return false;
    this.set(b, 'wait', 14, { pal: a.id });
    this.go(s, a, ...first, () => {
      if (b.pal !== a.id || b.act !== 'wait') return this.set(a, 'rest', 2); this.tell('squeak', a);
      const end = x => () => { this.set(x, 'cheer', 1.6); this.tell('squeak', x); if (x === a) this.tell('played', a, { b }); };
      Object.assign(b, { act: 'go', path: way, leg: null, fly: false, fast: 2.3, then: end(b), pal: null }); Object.assign(a, { act: 'go', path: [[n.x, n.y], ...way.slice(0, -1)], leg: null, fly: false, fast: 2.2, then: end(a) });
    }, { fast: 1.5 }); return true;
  }

  // ---- things the player does ----
  // Lets someone finish the step they are on, and then stops them
  halt(a, then) { if (a.act === 'go' && a.leg) { if (!a.fly) a.path = [a.leg.to]; a.then = then; } else then(); }
  // One goes to meet the other and courts them in its own way. Tells 'date' once they are together.
  court(s, a, b, temper) {
    a.snack = b.snack = null;
    this.halt(b, () => this.halt(a, () => {
      const p = this.beside(s, a, b) || [Math.round(b.x), Math.round(b.y)]; this.set(b, 'wait', 25); b.pal = a.id; this.look(b, a);
      this.go(s, a, ...p, () => {
        this.look(a, b); this.look(b, a); const end = () => { this.look(a, b); this.set(a, 'nuzzle', 3); this.set(b, 'nuzzle', 3, { late: .6 }); this.look(b, a); this.tell('adore', a, { b }); this.tell('date', a, { b }); };
        this.set(b, 'wait', 9, { pal: a.id });
        if (temper === 'playful') { this.set(a, 'cheer', 2.4, { next: end }); this.tell('squeak', a); } else { this.set(a, 'woo', 2.1, { next: end }); if (temper === 'bold' || temper === 'proud') this.tell('breath', a); if (temper === 'bold') this.tell('flap', a); if (temper !== 'bold') this.tell('gift', a, { b }); }
      }, { fast: temper === 'shy' ? 1.1 : 1.8, fly: temper === 'bold' && CREATURES[a.kind].flies });
      a.pal = b.id;
    }));
  }
  greet(a) { if (a.act === 'nap' || a.act === 'go' || a.sad) return; this.set(a, 'cheer', .8); }
  stroke(a) {
    if (a.act === 'nap' || a.snack || a.fly) return; // sleeps on, or has its mind on other things
    if (a.act === 'go') { if (a.leg) a.path = [a.leg.to]; a.then = () => this.set(a, 'petted', 1.4); return; }
    if (a.act === 'petted') a.t = Math.min(a.t, .3); else this.set(a, 'petted', 1.4);
  }
  // Calls the best dragon for a snack: one that loves it if it can, else whoever is nearest. Returns it, or null.
  call(s, k) {
    const near = s.nests.filter(n => n.kind && this.of(n) && !this.of(n).sad && !this.of(n).snack).map(n => this.of(n)).sort((a, b) => (CREATURES[a.kind].snack !== k.kind) - (CREATURES[b.kind].snack !== k.kind) || Math.hypot(a.x - k.x, a.y - k.y) - Math.hypot(b.x - k.x, b.y - k.y));
    const a = near[0]; if (!a) return null; a.snack = k.id; a.pal = null; a.x = Math.round(a.x * 100) / 100;
    this.go(s, a, k.x, k.y, () => { a.snack = null; this.set(a, 'eat', 1.8); this.tell('eat', a, { id: k.id }); }, { fast: 1.9 }); return a;
  }

  update(s, dt) {
    const seen = new Set();
    for (const n of s.nests) if (n.kind) {
      seen.add(n.id); let a = this.all.get(n.id);
      if (!a) this.all.set(n.id, a = { id: n.id, kind: n.kind, x: n.x, y: n.y, z: 0, face: this.r() < .5 ? 1 : -1, act: 'rest', t: 0, dur: 2 + this.r() * 3, path: [], tired: this.r() * .5, late: 0, hop: 0, nx: n.x, ny: n.y });
      a.stage = n.stage; a.t += dt; const sad = s.abroad ? n.ok === false : !G.home(s, n).ok; if (a.act !== 'nap') a.tired += dt / 110;
      if (a.nx !== n.x || a.ny !== n.y) { a.nx = n.x; a.ny = n.y; a.snack = null; this.home(s, a, n, () => this.set(a, 'rest', 3), { fly: true }); }
      if (sad !== !!a.sad) { a.sad = sad; a.snack = null; if (sad) this.home(s, a, n, () => this.set(a, 'sulk', 4)); else if (a.act !== 'go') this.set(a, 'cheer', 1.4); }
      if (a.act === 'go') this.walk(s, a, dt);
      else {
        if (a.act === 'nap') { if ((a.zz = (a.zz || 0) - dt) <= 0) { a.zz = 2.2; this.tell('zzz', a); } if (a.t >= a.dur) { a.tired = 0; this.set(a, 'stretch', 1.4); this.tell('flap', a); } }
        else if (a.t >= a.dur && a.next) { const f = a.next; a.next = null; f(); }
        else if (a.t >= a.dur) { if (sad) this.home(s, a, n, () => this.set(a, 'sulk', 4)); else this.choose(s, a, n); }
        a.x = Math.round(a.x); a.y = Math.round(a.y); a.z = this.ground(s, a.x, a.y);
      }
      const b = a.act === 'cheer' || a.act === 'nuzzle' ? a.t - (a.late || 0) : -1; if (a.act !== 'nuzzle') a.late = 0;
      a.hop = b < 0 ? 0 : a.act === 'cheer' ? (b / .8) % 1 : b < .7 ? b / .7 : 0;
      a.pose = a.act === 'nap' ? 'sleep' : a.act === 'go' && a.leg ? a.fly ? 'fly' : CREATURES[a.kind].walks === 'water' && DEEP.has(G.landAt(s, Math.round(a.x), Math.round(a.y))) ? 'swim' : 'walk' : 'sit';
      a.mouth = a.act === 'eat' ? Math.max(0, Math.sin(a.t * 14)) : a.act === 'trick' || a.act === 'spar' || a.act === 'woo' ? (a.t > .25 && a.t < 1.2 ? 1 : 0) : 0;
      a.shut = a.act === 'petted' || a.act === 'nuzzle' && a.t > .8; a.flap = a.act === 'stretch' || a.act === 'woo';
    }
    for (const id of this.all.keys()) if (!seen.has(id)) this.all.delete(id);
    const out = this.out; this.out = []; return out;
  }
  walk(s, a, dt) {
    while (dt > 0) {
      if (!a.leg) {
        const to = a.path[0]; if (!to) { const f = a.then; a.then = null; this.set(a, 'rest', 1); f?.(); return; }
        // The land may have changed since setting off
        if (!a.fly && !this.cost(s, a, ...to)) { const goal = a.path.at(-1), q = this.path(s, a, ...goal); if (q) a.path = q; else { a.path = [goal]; a.fly = true; this.tell('flap', a); } continue; }
        const d = Math.hypot(to[0] - a.x, to[1] - a.y); if (d < .01) { a.path.shift(); continue; }
        const turn = (to[0] - a.x) - (to[1] - a.y); if (turn) a.face = turn > 0 ? 1 : -1;
        a.leg = { x: a.x, y: a.y, z: a.z, to, k: 0, d, time: d / (a.fly ? 2.6 : SPEED[a.stage] * a.fast) }; if (!a.fly) this.tell('step', a);
      }
      const l = a.leg, use = Math.min(dt, l.time * (1 - l.k)); l.k += use / l.time; dt -= use + 1e-9; const k = Math.min(1, l.k), e = a.fly ? k * k * (3 - 2 * k) : k, end = this.ground(s, ...l.to), rise = Math.abs(end - l.z);
      a.x = l.x + (l.to[0] - l.x) * e; a.y = l.y + (l.to[1] - l.y) * e;
      a.z = l.z + (end - l.z) * e + Math.sin(k * Math.PI) * (a.fly ? Math.min(64, 26 + l.d * 9) : rise > 6 ? 7 + rise * .35 : a.stage === 0 ? 5 : 0); a.up = a.fly ? Math.sin(k * Math.PI) : 0;
      if (k >= 1 - 1e-6) { a.x = l.to[0]; a.y = l.to[1]; a.z = end; a.leg = null; a.path.shift(); }
    }
  }
}
const WORDS = { rest: 'resting', nap: 'napping', wait: 'waiting for a friend', nuzzle: 'nuzzling a friend', spar: 'play fighting', trick: 'showing off', woo: 'courting', stretch: 'stretching', cheer: 'happy', petted: 'purring', eat: 'eating', sulk: 'sulking' };
export const doing = a => !a ? '' : a.sad ? 'sulking' : a.snack ? 'off to a snack' : a.act === 'go' ? a.fly ? 'flying' : a.fast > 2 ? 'playing chase' : a.pose === 'swim' ? 'swimming' : a.pal ? 'visiting a friend' : 'out for a walk' : WORDS[a.act] || 'resting';
