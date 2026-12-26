// A visit on screen: your friend's island, alive, with one of your creatures along. The rules are in afar.js.
import * as G from './sim.js';
import { EGG_TYPES, JEWELS } from './creatures.js';
import { Life } from './life.js';
import { View, iso } from './draw.js';
import { why, fondness, uid, REST, ROOM } from './afar.js';
const GUEST = 1e8; // added to your creature's number while it is a guest, so it can't be mistaken for one of theirs

export class Visit {
  // kit: { el, btn, portrait, sfx, eggPic, eggName, title, features, say3 }  end: called when you go home
  constructor(kit, canvas, d, s, trip, end) {
    Object.assign(this, { kit, s, trip, end, visiting: true, m: { over: null }, news: null, note: null, mode: 'look', sel: null, scene: null, plays: [], t: 0, next: 0, waits: {}, log: { dates: new Map(), eggs: 0, swaps: [] } });
    this.view = new View(canvas); this.view.resize(d); this.life = new Life(); this.life.still = this.view.calm; this.me = s.nests.filter(n => n.kind && n.stage === 2).sort((a, b) => !!G.partner(s, a) - !!G.partner(s, b) || G.hearts(b) - G.hearts(a))[0] || null;
    this.box = document.getElementById('arena'); this.box.hidden = false; document.body.classList.add('fighting'); this.hands = new Map(); this.canvas = canvas; this.on = { pointermove: e => this.move(e), pointerup: e => this.up(e), pointercancel: e => this.up(e) }; for (const k in this.on) canvas.addEventListener(k, this.on[k]); this.panel(); kit.sfx('flap');
  }
  close() { this.box.hidden = true; this.box.replaceChildren(); document.body.classList.remove('fighting'); for (const k in this.on) this.canvas.removeEventListener(k, this.on[k]); }
  size() { this.view.resize(); if (this.isle) this.view.fit(this.isle, 90, (this.box.querySelector('.abot')?.offsetHeight || 200) + 6); }
  go() {} ready() {} theirs() {} // only matches need these
  tell(text) { this.news = text; this.panel(); }
  say(text) { this.note = { text, till: this.t + 9 }; this.panel(); }

  // ---- the island, and who is on it ----
  arrive() { // a fresh copy of the island came in
    const first = !this.isle, sel = this.sel, them = this.trip.them; this.isle = { ...them, nests: [...them.nests] }; if (this.guest) this.isle.nests.push(this.guest); if (this.sel) this.sel = this.trip.other(this.sel.uid) || null;
    if (first) { this.size(); if (this.me) this.bring(this.me); } if (first || sel && (!this.sel || sel.mate !== this.sel.mate || sel.stage !== this.sel.stage)) this.panel(); // redrawing less often means no tap gets lost
  }
  bring(n) { // one of yours flies in
    const s = this.isle, mid = (s.size - 1) / 2, body = { id: GUEST + n.id, kind: n.kind }, all = []; for (let y = 0; y < s.size; y++) for (let x = 0; x < s.size; x++) if (this.life.cost(s, body, x, y) && !G.nestAt(s, x, y)) all.push([Math.hypot(x - mid, y - mid), x, y]); const [, x, y] = all.sort((a, b) => a[0] - b[0])[0] || [0, 0, 0];
    if (this.guest) { this.life.all.delete(this.guest.id); s.nests = s.nests.filter(m => !m.guest); }
    this.guest = { id: body.id, guest: true, ok: true, x, y, p: 0, kind: n.kind, stage: 2, name: n.name, temper: n.temper, genes: n.genes, gem: n.gem, ribbons: n.ribbons, trust: 0 }; s.nests.push(this.guest); this.life.update(s, 0); const a = this.life.of(this.guest); if (!a) return; a.x = 0; a.y = s.size - 1; a.z = 60; a.tired = 0; this.life.go(s, a, x, y, () => this.life.set(a, 'cheer', 1.6), { fly: true }); this.kit.sfx('voice', n.kind);
  }

  // ---- fingers ----
  down(e) { try { this.canvas.setPointerCapture(e.pointerId); } catch { /* already gone */ } this.hands.set(e.pointerId, [e.clientX, e.clientY]); this.far = this.hands.size > 1 ? 99 : 0; }
  move(e) {
    const was = this.hands.get(e.pointerId); if (!was || !this.isle) return; const V = this.view, c = V.cam, other = [...this.hands.entries()].find(([id]) => id !== e.pointerId)?.[1], now = [e.clientX, e.clientY]; this.far += Math.hypot(now[0] - was[0], now[1] - was[1]);
    if (other) { const mid = p => [(p[0] + other[0]) / 2, (p[1] + other[1]) / 2], gap = p => Math.hypot(p[0] - other[0], p[1] - other[1]) || 1, a = mid(was), b = mid(now); c.x -= (b[0] - a[0]) / c.z; c.y -= (b[1] - a[1]) / c.z; V.zoomAt(...b, gap(now) / gap(was)); }
    else if (this.far > 8) { c.x -= (now[0] - was[0]) / c.z; c.y -= (now[1] - was[1]) / c.z; } V.bound(this.isle); this.hands.set(e.pointerId, now);
  }
  up(e) { if (!this.hands.delete(e.pointerId) || this.far > 8 || e.type !== 'pointerup' || !this.isle || this.scene) return; this.tap(e.clientX, e.clientY); }
  tap(px, py) {
    const n = this.view.nestAtPoint(this.isle, this.life, px, py, true), a = n && this.life.of(n); if (a) { this.life.greet(a); if (a.act !== 'nap') this.kit.sfx('voice', n.kind); this.view.fx({ type: 'heart', a }, this.isle); }
    if (this.mode === 'swap' || n?.guest) return; this.mode = 'look'; this.sel = n || null; this.panel();
  }

  // ---- dates ----
  asked() { this.kit.sfx('love'); this.panel(); }
  answered(res) { if (!res) { this.say('Not just now, says your friend.'); return this.kit.sfx('no'); } this.play(res); }
  play(res) { this.waits[res.n.id + res.them.uid] = this.t + REST; const k = `${res.n.name} and ${res.them.name}`; this.log.dates.set(k, res.level); if (res.egg) this.log.eggs++; this.plays.push(res); this.panel(); }
  start(res) {
    const a = this.trip.other(res.them.uid) && this.life.of(this.trip.other(res.them.uid)); this.scene = { res, till: this.t + 24 }; this.mode = 'look'; if (!a) return this.finish(); if (this.guest?.id !== GUEST + res.n.id) { this.me = res.n; this.bring(res.n); } const b = this.life.of(this.guest); if (!b) return this.finish();
    this.life.court(this.isle, b, a, res.n.temper); this.panel();
  }
  finish() {
    const { res } = this.scene, a = this.life.of(this.guest || {}); this.scene = null; this.sel = null; this.kit.sfx(res.egg ? 'won' : 'love'); if (a) { const [x, y] = iso(a.x, a.y); this.view.float(x, y - a.z - (res.rose || res.egg ? 132 : 104), res.egg ? 'An egg!' : ['A shy start', 'Friends!', 'Sweethearts!', 'Mates!'][res.level]); if (res.rose || res.egg) this.view.fx({ type: 'trust', a }, this.isle); }
    const two = `${res.n.name} and ${res.them.name}`; this.say(res.egg ? res.kept ? `${res.rose ? `${two} are mates, and have` : `${two} have`} laid two eggs: one for each island!` : `${two} laid an egg, but you already hold ${ROOM}. Place some first.` : res.rose ? `${two} are ${['', 'friends', 'sweethearts', 'mates'][res.level]} now.${res.level === 1 ? ' Another date or two could make them sweethearts.' : ''}` : `${two} had a lovely time.`);
  }

  // ---- the panel ----
  panel() {
    const { el, btn, portrait, eggPic, eggName, title, features, say3 } = this.kit, T = this.trip, kids = [], pic = (n, w = 60) => portrait(n.kind, n.stage, w, w, { genes: n.genes, gem: n.gem }), row = (...b) => el('div', { className: 'btns' }, ...b.filter(Boolean)), line = t => el('p', { textContent: t }), head = (p, b, t) => el('div', { className: 'who' }, p, el('span', {}, el('b', { textContent: b }), el('p', { textContent: t })));
    if (this.news) kids.push(el('p', { className: 'news', role: 'status', textContent: this.news })); else if (this.note) kids.push(el('p', { className: 'news', role: 'status', textContent: this.note.text }));
    if (!this.isle) kids.push(line('Flying over to your friend’s island…'));
    else if (this.scene || this.plays.length) { const r = (this.scene?.res || this.plays[0]); if (!this.note) kids.push(line(`${r.n.name} is meeting ${r.them.name}…`)); }
    else if (T.ask) { const { n, them } = T.ask; kids.push(el('div', { className: 'pair small' }, pic(them, 84), pic(n, 84)), el('p', { role: 'status', textContent: `Your friend’s ${them.name} would love a date with your ${n.name}.` }), row(btn('Not now', () => { T.answer(false); this.panel(); }), btn('Yes, please', () => { T.answer(true); this.panel(); }, 'go'))); }
    else if (this.mode === 'swap') kids.push(...this.swapping(el, btn, eggPic, eggName, row, line));
    else if (this.mode === 'bring') { const l = this.s.nests.filter(n => n.kind && n.stage === 2); kids.push(line('Who should come along?'), el('div', { className: 'crew' }, ...l.map(n => { const b = btn('', () => { this.mode = 'look'; if (n !== this.me) { this.me = n; this.bring(n); } this.panel(); }); b.append(pic(n, 62), el('b', { textContent: n.name })); b.setAttribute('aria-pressed', n === this.me); return b; })), row(btn('Back', () => { this.mode = 'look'; this.panel(); }))); }
    else if (this.sel) {
      const m = this.sel, f = features(m), me = this.me, no = me ? why(this.s, me, m) : 'nobody', rest = me && (this.waits[me.id + m.uid] || 0) > this.t, love = me ? fondness(this.s, me, m) : 0, fit = me && G.match(me, m);
      const text = { nobody: 'Once one of yours is grown, it can come along and ask for a date.', young: `${m.name} is still growing up.`, kin: `${me?.name} and ${m.name} are close family.`, taken: `${me?.name} is in love already.`, 'taken by another': `${m.name} is in love already.` }[no] || (rest ? 'They have just met. Give them half a minute.' : love >= 3 ? 'Mates. Given time, they can lay eggs again.' : love >= 1 ? `${love >= 2 ? 'Sweethearts' : 'Friends'} so far.` : fit >= 1.3 ? 'They look like a great match.' : fit >= .85 ? 'They look like a good match.' : 'This one may take patience.');
      const ask = btn(T.out ? 'Asking your friend…' : `Date with ${me?.name || 'yours'}`, () => { if (T.invite(this.me, m)) { this.kit.sfx('tap'); this.note = null; } this.panel(); }, 'go'); ask.disabled = !!no || rest || !!T.out;
      kids.push(head(pic(m), m.name, `${title(m)}${f.length ? `, with ${say3(f)}` : ''}${m.gem ? `. Wears a ${JEWELS[m.gem.kind].name.toLowerCase()} amulet` : ''}`), line(text), row(btn('Back', () => { this.sel = null; this.panel(); }), ask));
    } else {
      const eggs = !!T.theirs.egg; if (!this.note) kids.push(line(T.out ? 'Asking your friend…' : this.me ? `${this.me.name} came along. Tap one of their creatures to say hello.` : 'Tap their creatures to say hello. Once one of yours is grown, it can come along.'));
      kids.push(row(this.me && btn('Bring another', () => { this.mode = 'bring'; this.panel(); }), btn(eggs ? 'Your friend offers an egg' : 'Swap eggs', () => { this.mode = 'swap'; this.note = null; this.panel(); }, eggs ? 'go' : '')));
    }
    const top = el('div', { className: 'atop visit' }, el('span', { textContent: 'Your friend’s island' }), btn('Go home', () => this.end())); this.box.replaceChildren(top, el('div', { className: 'abot' }, ...kids));
  }
  swapping(el, btn, eggPic, eggName, row, line) {
    const T = this.trip, s = this.s, mine = T.offer.src, got = T.theirs.egg, held = [...EGG_TYPES.filter(t => s.eggs[t]), ...s.heir], name = e => e ? typeof e === 'object' ? 'Love egg' : eggName(e) : 'Nothing', side = (t, e) => el('div', {}, el('em', { textContent: t }), e ? eggPic(64, 64, null, false, e) : el('i'), el('b', { textContent: name(e) }), e && typeof e === 'object' ? el('small', { textContent: `From ${e.parents.map(p => p.name || G.nameOf(s, p)).join(' and ')}` }) : null);
    const same = T.ok === T.key(), theirs = T.theirOk === T.key(), full = T.full(), nothing = !mine && !got, text = nothing ? 'Choose an egg to offer. Your friend can offer one back, or take it as a present.' : full ? `You already hold ${ROOM} love eggs. Place some first.` : same ? 'Waiting for your friend to agree…' : theirs ? 'Your friend agrees. Do you?' : got && !mine ? 'A present for you! Agree to take it.' : mine && !got ? 'A present for your friend, unless they offer one back.' : 'Happy with this swap?';
    const yes = btn(same ? 'Agreed' : 'Agree', () => { if (T.agree()) this.kit.sfx('tap'); this.panel(); }, 'go'); yes.disabled = same || nothing || full;
    const picks = el('div', { className: 'eggs' }, ...[null, ...held].map(e => { const b = btn('', () => { if (e !== mine) { T.put(e); this.kit.sfx('tap'); } this.panel(); }); b.append(e ? eggPic(44, 44, null, false, e) : el('b', { textContent: 'None' })); b.setAttribute('aria-label', name(e)); b.setAttribute('aria-pressed', e === mine); return b; }));
    return [el('div', { className: 'swap' }, side('You give', mine), side('You get', got)), held.length ? picks : line('You have no eggs to offer just now.'), el('p', { role: 'status', textContent: text }), row(btn('Back', () => { if (mine) T.put(null); this.mode = 'look'; this.panel(); }), yes)];
  }
  swapped(gave, got) { const e = this.kit.eggName; this.kit.sfx('won'); this.log.swaps.push(gave && got ? `You swapped your ${e(gave).toLowerCase()} for your friend’s ${e(got).toLowerCase()}.` : gave ? `You gave your friend your ${e(gave).toLowerCase()}.` : `Your friend gave you ${/^[aeiou]/i.test(e(got)) ? 'an' : 'a'} ${e(got).toLowerCase()}.`); this.mode = 'look'; this.say(this.log.swaps.at(-1)); }

  frame(t, dt) {
    this.t = t; if (this.note && t > this.note.till) { this.note = null; this.panel(); } if (t > this.next) { this.next = t + 4; this.trip.show(); }
    if (this.sel && this.waits[this.me?.id + this.sel.uid] <= t) { delete this.waits[this.me.id + this.sel.uid]; this.panel(); }
    if (!this.isle) { this.view.drawSky(t); return; }
    if (!this.scene && this.plays.length) this.start(this.plays.shift()); if (this.scene && t > this.scene.till) this.finish();
    for (const e of this.life.update(this.isle, dt)) { if (e.type === 'date') { if (this.scene) this.finish(); continue; } if (e.type === 'played' || e.type === 'eat') continue; this.view.fx(e, this.isle); if (e.type === 'flap') this.kit.sfx('flap', null, .6); }
    const a = this.sel && this.life.of(this.sel); this.view.draw(this.isle, { life: this.life, sel: null, tile: a ? { x: Math.round(a.x), y: Math.round(a.y) } : null }, t, dt);
  }
}
