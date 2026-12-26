// Input, panels, hints and saving. The rules are in sim.js and the pictures in art.js and draw.js.
import * as G from './sim.js';
import * as A from './art.js';
import { View, iso } from './draw.js';
import { Life, doing } from './life.js';
import { Fight } from './arena.js';
import { rivals, LEVELS as SKILL } from './battle.js';
import { Friend, sum } from './versus.js';
import { Trip, isle } from './afar.js';
import { Visit } from './visit.js';
import { Link, cleanCode, goodCode } from './net.js';
import { pack, unpack } from './carry.js';
import { gem } from './gems.js';
import * as Goals from './goals.js';
import * as Keep from './keepsakes.js';
import * as Old from './ancients.js';
import { Sound } from './sound.js';
import { LAND, LAND_NAME, LAND_PLURAL, LAND_HOW, CREATURES, JEWELS, ELDERS, KINDS, DRAGONS, FAMILY, EGGS, EGG_TYPES, WISHES, SNACKS, STAGES, LEVELS, RARE, OPPOSITE } from './creatures.js';

const $ = id => document.getElementById(id), KEY = 'hatchwild-1';
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; };
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* private window: play on without saving */ } } };
const ICON = {
  look: '<path d="M8 12V5.500a1.700 1.700 0 013.400 0V11M11.400 10V4a1.700 1.700 0 013.400 0v7M14.800 6a1.700 1.700 0 013.400 0v8.500c0 4-2.700 6.500-6 6.500-3.500 0-4.700-1.600-6-4l-2.400-4.300c-.9-1.700 1.400-2.900 2.500-1.300L8 13.500"/>',
  raise: '<path d="M2 20l7-11 4 6 2.500-3.500L22 20zM16 7V2M13.500 4L16 1.500 18.500 4"/>', lower: '<path d="M2 20h20M4 15c4 0 4 0 8 0s4 0 8 0M12 3v8M8.500 7.500L12 11l3.500-3.500"/>',
  wet: '<path d="M12 2.500c4 5 6.500 8 6.500 11.500a6.500 6.500 0 01-13 0C5.500 10.500 8 7.500 12 2.500z"/>', dry: '<path d="M3 9c3-3 6 3 9 0s6-2 9 0M3 15c3-3 6 3 9 0s6-2 9 0"/>',
  warm: '<path d="M12 2c1 4 6 6.500 6 12a6 6 0 01-12 0c0-3 1.500-4 2.500-6 1 1.500 1.500 2 2 3 1.500-2.500 2-5 1.500-9z"/>', cool: '<path d="M12 2v20M3.300 7l17.400 10M20.700 7L3.300 17M9 3.500l3 2.500 3-2.500M9 20.500l3-2.500 3 2.500"/>',
};
const svg = k => `<svg viewBox="0 0 24 24">${ICON[k]}</svg>`, STAR = '<svg viewBox="0 0 24 24"><path d="M12 1l2.800 8.200L23 12l-8.200 2.800L12 23l-2.800-8.200L1 12l8.200-2.800z"/></svg>';
const LABEL = { look: 'Look', raise: 'Raise', lower: 'Lower', wet: 'Wet', dry: 'Dry', warm: 'Warm', cool: 'Cool' };

const view = new View($('map'));
let life = new Life(), watch = false, fight = null, missed = null, friend = null;
let s, tool = 'look', sel = null, tile = null, place = null, hover = null, undo = [], clock = 0, last = Date.now(), saved = 0, sound = null, quiet = store.get('hatchwild-quiet') === '1', queue = [], naming = false, matching = false;
const sfx = (n, a) => sound?.play(n, a);
function wake() { if (!sound) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { sound = new Sound(new C()); sound.mute(quiet); } catch { return; } } if (sound.ctx.state !== 'running') sound.ctx.resume?.().catch(() => {}); }
const keep = () => { store.set(KEY, JSON.stringify({ at: Date.now(), s })); saved = clock; };
const landOf = n => LAND_PLURAL[CREATURES[n.kind].land];
const plural = t => t.endsWith('fish') || t.endsWith('fruit') ? t : t.endsWith('berry') ? t.slice(0, -1) + 'ies' : t + 's';
const title = n => `${STAGES[n.stage]} ${n.temper} ${CREATURES[n.kind].name.toLowerCase()}`;
const eggName = e => G.isHeir(e) ? 'Love egg' : EGGS[e].name, heldKinds = () => [...EGG_TYPES.filter(t => s.eggs[t]), ...s.heir], parentsOf = e => e.parents.map(id => G.nameOf(s, id)).join(' and ');
// How a creature differs from others of its kind, in words
function features(n) {
  const g = G.looks(n), out = [], col = k => RARE.includes(k) ? { gold: 'golden', moon: 'moon-silver', night: 'night-dark' }[k] : CREATURES[k].name.toLowerCase(); if (g.coat !== n.kind) out.push(`${col(g.coat)} colours`);
  if (g.wing !== n.kind) out.push(`${col(g.wing)} ${CREATURES[n.kind].egg === 'fur' ? 'markings' : CREATURES[n.kind].egg === 'hoof' && n.kind !== 'pegasus' ? 'mane' : 'wings'}`); if (g.mark !== 'plain') out.push(g.mark); if (g.size > 1.06) out.push('a big build'); if (g.size < .94) out.push('a small build'); return out;
}

// ---- portraits ----
function portrait(kind, stage, w, h, o = {}) {
  const c = el('canvas', { width: w * 2, height: h * 2 }), g = c.getContext('2d'), k = Math.min(w / 100, h / 128) * [1.9, 1.45, 1][stage] * 2; g.translate(w + 6 * k / 2, h * 2 - 7 * k); g.scale(k, k);
  if (o.dark) { g.globalAlpha = .75; g.shadowColor = '#1c1036'; const t = el('canvas', { width: c.width, height: c.height }), q = t.getContext('2d'); q.setTransform(g.getTransform()); A.creature(q, kind, stage, { t: 1 }); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#1c1036'; q.fillRect(0, 0, t.width, t.height); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(t, 0, 0); }
  else { A.creature(g, kind, stage, { t: 1, ...o }); g.setTransform(1, 0, 0, 1, 0, 0); A.light(g, 0, 0, c.width, c.height); } return c;
}
function eggPic(w, h, kind, asleep, type) { const c = el('canvas', { width: w * 2, height: h * 2 }), g = c.getContext('2d'), k = h / 60 * 2; g.translate(w, h * 2 - 18 * k); g.scale(k, k); A.nest(g); A.egg(g, { asleep, type, glow: A.glow(kind), t: 1, seed: 3 }); A.nestFront(g); return c; }
function landPic(land, w = 72, h = 66) { const c = el('canvas', { width: w * 2, height: h * 2 }), g = c.getContext('2d'); A.tile(g, land, 0, false, 0, h * 2 - w * 2 * A.TH / A.TW, w * 2, w * 2 * A.TH / A.TW); return c; }

// ---- dialogs ----
function show(...kids) { $('card').replaceChildren(...kids.filter(Boolean)); $('veil').hidden = false; $('card').scrollTop = 0; $('card').focus({ preventScroll: true }); }
function hide() { part(); $('veil').hidden = true; if (queue.length) queue.shift()(); }
const later = f => $('veil').hidden && !fight ? f() : queue.push(f);
const btn = (text, on, cls = '') => { const b = el('button', { textContent: text, className: cls }); b.onclick = () => { wake(); on(b); }; return b; };
// ---- the Ancients ----
function elderPic(kind, w, h, how = 'whole') { // the egg, the creature around an island, or only its shadow
  const c = el('canvas', { width: w * 2, height: h * 2 }), g = c.getContext('2d'); g.scale(2, 2);
  if (how === 'egg') { const k = h / 200; g.translate(w / 2, h / 2); g.scale(k, k); g.translate(0, 268); Old.greatEgg(g, kind, .7, 1, true, 0, 0); return c; }
  const [k, x, y] = { turtle: how === 'dark' ? [Math.min(w / 850, h / 440), 0, -262] : [Math.min(w / 850, h / 760), 0, -150], serpent: [Math.min(w / 880, h / 660), -18, -20], roc: [Math.min(w / 740, h / 400), 0, 318] }[kind]; g.translate(w / 2, h / 2); g.scale(k, k); g.translate(x, y);
  const rock = A.pic('rock'), stone = () => { if (rock && kind !== 'roc' && how !== 'dark') { g.drawImage(rock, -325, 6, 650, 360); const z = s.size, q = 10 / z; g.save(); g.scale(q, q); g.translate(0, (1 - z) * 16); for (let d = 0; d <= 2 * z - 2; d++) for (let x = Math.max(0, d - z + 1); x <= Math.min(d, z - 1); x++) { const y = d - x, [u, v] = iso(x, y); A.tile(g, G.landAt(s, x, y), (x * 7 + y * 13) % 4, false, u - A.OX, v - A.OY); } g.restore(); } }; if (kind === 'turtle') { Old.turtleBack(g, 1); stone(); Old.turtleFront(g, 1); } else if (kind === 'serpent') { Old.serpentBack(g, 1); stone(); Old.serpentFront(g, 1); } else Old.roc(g, .4);
  if (how === 'dark') { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#1c1036'; g.fillRect(0, 0, c.width, c.height); } return c;
}
function elderRow() {
  const n = Object.keys(s.elders).length, open = G.met(s) >= G.ELDER_FIND, b = btn(open ? s.ancient ? 'See it' : n === 3 ? 'See them' : 'Choose' : '', elderCard, open && !s.ancient && n < 3 ? 'go' : ''); if (!open) { b.innerHTML = `${STAR}${G.ELDER_COST[0]}`; b.disabled = true; }
  return el('div', {}, elderPic(s.ancient?.kind || 'serpent', 64, 64, 'egg'), el('span', {}, el('b', { textContent: 'Ancient eggs' }), el('p', { textContent: !open ? `Meet ${G.ELDER_FIND - G.met(s)} more creatures first` : s.ancient ? `${ELDERS[s.ancient.kind].name}: ${Math.floor(s.ancient.p / G.ELDER_WARM * 100)}% warm` : n === 3 ? 'All three live here' : `${n} of 3 found` })), b);
}
const askList = kind => el('div', { className: 'asks' }, ...G.asks(s, kind).map(a => { const ok = a.now >= a.of; return el('p', { className: ok ? 'ok' : '' }, el('b', { textContent: ok ? '✓' : '•' }), `${a.text}${ok ? '' : a.id === 'calm' ? `: ${a.sad} ${a.sad === 1 ? 'is' : 'are'} unhappy` : `: ${a.now} so far`}`); }));
function elderHelp(kind) { // shape what is missing, with one tap and one undo
  undo.push(G.shape(s)); const sad = s.nests.filter(n => n.kind && !G.home(s, n).ok); for (const n of sad) G.mend(s, n); const ok = G.ready(s, kind); if (s.ancient) s.ancient.wait = 0; keep(); bars(); sfx(ok ? 'content' : 'undo'); hide(); const left = G.asks(s, kind).filter(a => a.now < a.of);
  say(!left.length ? 'The whole island suits it now. Keep it so.' : !ok ? 'That is all the land can do without upsetting anyone. Try more land, or move a nest.' : `The land is right. Still missing: ${say3(left.map(a => a.id === 'calm' ? `${a.sad} ${a.sad === 1 ? 'is' : 'are'} unhappy` : a.id === 'folk' ? `${a.of - a.now} more grown creatures` : a.id === 'wings' ? `${a.of - a.now} more grown creatures that fly` : a.text))}.`, 9);
}
function elderCard() {
  if (s.ancient) {
    const { kind, p } = s.ancient, e = ELDERS[kind], left = Math.ceil((G.ELDER_WARM - p) / 60), ok = G.suits(s, kind), bar = el('i'), pic = elderPic(kind, 170, 170, 'egg'); pic.className = 'mid'; bar.style.width = p / G.ELDER_WARM * 100 + '%';
    return show(pic, el('h1', { textContent: 'An ancient egg' }), el('p', { textContent: ok ? `Everything is as it should be. ${left === 1 ? 'One more minute' : `${left} more minutes`} like this, and it will hatch.` : `It is waiting for the island to be right. After that it needs ${left} ${left === 1 ? 'minute' : 'minutes'}.` }), el('div', { className: 'warmth' }, bar), askList(kind), G.asks(s, kind).some(a => a.now < a.of && !['folk', 'wings'].includes(a.id)) ? btn('Shape the land for it', () => elderHelp(kind), 'go') : null, btn('Close', hide));
  }
  const rows = Object.entries(ELDERS).map(([kind, e]) => { const here = s.elders[kind], no = G.noElder(s, kind), pic = elderPic(kind, 260, 150, here ? 'whole' : 'dark'), b = here ? null : btn('', () => { if (!G.callElder(s, kind)) return sfx('no'); keep(); bars(); sfx('ancient'); fit(); elderCard(); }, 'go'); if (b) { b.innerHTML = `Call its egg <b>${STAR}${G.elderCost(s)}</b>`; b.disabled = !!no; } return el('section', { className: 'elder' }, pic, el('h2', { textContent: e.name }), el('p', { textContent: here ? e.where : e.voice }), el('p', {}, el('b', { textContent: here ? 'Gives: ' : 'Would give: ' }), e.gives), here ? null : askList(kind), b); });
  show(el('h1', { textContent: 'The Ancients' }), el('p', { textContent: 'They are too big for any tile, and live around the island. Their eggs only warm while the whole island is right for them. Once hatched, they stay for ever.' }), ...rows, el('p', { textContent: `You have ${Math.floor(s.wonder)} Wonder.` }), btn('Close', hide));
}
function elderHatched(kind) {
  const e = ELDERS[kind], n = Object.keys(s.elders).length, h = Math.max(1, Math.round(s.time / 3600)), kids = s.nests.filter(m => m.parents).length, line = t => el('p', { textContent: t }), pic = elderPic(kind, 320, 230); pic.className = 'giftbig wide';
  show(pic, el('h1', { textContent: `The ${e.name}` }), line(e.where), el('p', {}, el('b', { textContent: 'From now on: ' }), e.gives[0].toLowerCase() + e.gives.slice(1)),
    n === 1 ? line(`It began with one dragon egg on a small bare island. ${h === 1 ? 'An hour' : `${h} hours`} of your care later, ${G.met(s)} kinds of creature have called it home${kids ? `, ${kids === 1 ? 'one little one was' : `${kids} little ones were`} born here` : ''}${s.wins ? `, and you have won ${s.wins === 1 ? 'a match' : `${s.wins} matches`}` : ''}. Now one of the oldest beings in the sky has chosen to stay.`) : n === 3 ? line('All three Ancients live here now. No other island in the sky can say that.') : null, n === 1 ? el('p', { className: 'thanks', textContent: 'Thank you for playing Hatchwild.' }) : null, btn(n === 1 ? 'Keep playing' : 'Lovely', hide, 'go'));
}
// ---- amulets ----
function gemPic(kind, level, w = 56) { const c = el('canvas', { width: w * 2, height: w * 2 }), g = c.getContext('2d'); g.translate(w, w); gem(g, { kind, level }, w * .56, .45); return c; }
const gemName = n => `${JEWELS[n.gem.kind].name.toLowerCase()} amulet`, METAL = ['bronze', 'silver', 'gold'];
function gemRow(n) { const b = btn('', () => gemCard(n)), ready = !G.noGem(s, n); b.className = 'gemrow'; b.append(gemPic(n.gem?.kind || 'sun', n.gem?.level || 3, 26), el('span', { textContent: n.gem ? `${JEWELS[n.gem.kind].name} in ${METAL[n.gem.level - 1]}${ready ? ': upgrade' : ''}` : 'Give it a magic amulet' })); return b; }
function gemCard(n) {
  const l = n.gem?.level || 0, got = G.hearts(n), why = G.noGem(s, n), next = l < 3 ? G.GEM_COST[l] : 0;
  const put = kind => { const up = !n.gem || n.gem.kind === kind; if (!G.setGem(s, n, kind)) return sfx('no'); keep(); bars(); sfx(up ? 'won' : 'buy'); const a = life.of(n); if (a) view.fx({ type: 'trust', a }, s); gemCard(n); };
  const rows = Object.entries(JEWELS).map(([kind, j]) => {
    const on = n.gem?.kind === kind, level = on ? Math.min(3, l + 1) : l || 1, price = c => `<b>${STAR}${c}</b>`, b = btn('', () => put(kind), 'go');
    if (on && why === 'top') { b.textContent = 'Finest'; b.disabled = true; } else if (on || !l) { if (why === 'hearts') { b.textContent = `Needs ${G.GEM_HEARTS[l]} hearts`; b.disabled = true; } else { b.innerHTML = `${l ? 'Upgrade' : 'Give'} ${price(next)}`; b.disabled = why === 'wonder'; } } else { b.innerHTML = `Change ${price(G.RECUT)}`; b.className = ''; b.disabled = s.wonder < G.RECUT; }
    const now = on ? el('p', { textContent: `Now: ${j.text(j.gives[l - 1])}` }) : null; return el('div', { className: on ? 'on' : '' }, gemPic(kind, on ? l : level), el('span', {}, el('b', { textContent: j.name }), now, on && l === 3 ? null : el('p', { textContent: `${on ? `In ${METAL[l]}: ` : ''}${j.text(j.gives[level - 1])}` })), b);
  }).sort((a, b) => (b.className === 'on') - (a.className === 'on'));
  const pic = portrait(n.kind, 2, 150, 150, { genes: n.genes, gem: n.gem }); pic.className = 'mid';
  show(pic, el('h1', { textContent: n.gem ? `${n.name}’s amulet` : 'Magic amulets' }), el('p', { textContent: !n.gem ? `${n.name} is fully grown, so it can wear one. Choose a jewel. You can change it later.` : l === 3 ? 'Gold, the finest there is.' : why === 'hearts' ? `${METAL[l - 1][0].toUpperCase() + METAL[l - 1].slice(1)}. ${n.name} has ${got} of the ${G.GEM_HEARTS[l]} hearts that ${METAL[l]} needs. Stroke it and feed it to win its trust.` : `${METAL[l - 1][0].toUpperCase() + METAL[l - 1].slice(1)}, ready to become ${METAL[l]}.` }), el('div', { className: 'nursery gems' }, ...rows), el('p', { textContent: `You have ${Math.floor(s.wonder)} Wonder. Amulets give no strength in matches.` }), btn('Close', hide));
}
const gallery = kinds => el('div', { className: 'set' }, ...kinds.map(k => portrait(k, 2, 90, 90)));
const low = k => CREATURES[k].name.toLowerCase(), say3 = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l.at(-1) : l[0] || '';
// Why a creature is unhappy, in a few words
function trouble(n, h = G.home(s, n)) {
  if (!h.land) return `it has ${h.have} of the ${h.need} ${landOf(n)} tiles it needs${h.rivals.length ? `, with ${say3(h.rivals.map(m => m.name))} so close` : ''}`;
  return h.granted ? '' : `it wishes for ${WISHES[n.wish]}`;
}

function hatched(n, first) {
  const c = CREATURES[n.kind], big = portrait(n.kind, 0, 230, 200); big.className = 'big'; sfx('love');
  show(big, el('h1', { textContent: n.name }), el('p', { textContent: `Your first ${low(n.kind)}! It loves ${LAND_PLURAL[c.land]}.` }), el('p', { textContent: `+${G.FIND_BONUS} Wonder` }), btn('Welcome, ' + n.name, () => { hide(); pick(n); }, 'go'));
}
const pair = (a, b, w = 130, h = 130) => el('div', { className: 'pair' }, portrait(a.kind, a.stage, w, h, { genes: a.genes, gem: a.gem, shut: true }), portrait(b.kind, b.stage, w, h, { genes: b.genes, gem: b.gem, shut: true }));
function hatchedHeir(n) {
  const big = portrait(n.kind, 0, 230, 200, { genes: n.genes, gem: n.gem }), f = features(n); big.className = 'big'; sfx('love');
  show(big, el('h1', { textContent: n.name }), el('p', { textContent: `A ${n.temper} ${low(n.kind)}, child of ${n.parents.map(id => G.nameOf(s, id)).join(' and ')}.` }), f.length ? el('p', { textContent: `Born with ${say3(f)}.` }) : null, btn('Welcome, ' + n.name, () => { hide(); pick(n); }, 'go'));
}
function bondNews(e) {
  const { a, b, level } = e, near = G.apart(a, b) <= G.NEAR; if (level === 1) return say(`${a.name} and ${b.name} are friends now.`, 6); sfx('love');
  const closer = near ? null : btn('Move them closer', () => { hide(); startPlace(b, null, a); }, 'go');
  later(() => show(pair(a, b), el('h1', { textContent: level === 2 ? 'Sweethearts' : 'Mates' }), el('p', { textContent: level === 2 ? `${a.name} and ${b.name} have fallen in love. They would like their nests within ${G.NEAR} tiles of each other.` : `${a.name} and ${b.name} are mates. If they are content and close, they will soon lay an egg.` }), near ? el('p', { textContent: level === 2 ? 'They already live close, and need less land that way.' : 'Their little one will take after them both.' }) : closer, btn('Lovely', hide, near ? 'go' : '')));
}
function more(n) {
  const c = CREATURES[n.kind], f = features(n), kids = G.children(s, n), mate = G.partner(s, n) || G.afar(s, n); let sure = false, sure2 = false;
  show(portrait(n.kind, n.stage, 130, 130, { genes: n.genes, gem: n.gem }), el('h1', { textContent: n.name }), el('p', { textContent: `${n.stage === 2 ? 'It' : 'Once grown, it'} ${c.does}. Loves ${plural(SNACKS[c.snack])}.` }), f.length ? el('p', { textContent: `Has ${say3(f)}.` }) : null, n.ribbons ? el('p', { textContent: `Has won ${n.ribbons} ${n.ribbons === 1 ? 'ribbon' : 'ribbons'} in friendly matches.` }) : null, n.gem ? el('p', { textContent: `Wears a ${gemName(n)} in ${METAL[n.gem.level - 1]}.` }) : null,
    n.parents ? el('p', { textContent: `Child of ${n.parents.map(id => G.nameOf(s, id)).join(' and ')}.` }) : null, kids.length ? el('p', { textContent: `Parent of ${say3(kids.map(k => k.name))}.` }) : null,
    btn('Family', () => treeCard(n, () => more(n))), btn('Rename', () => { hide(); sel = n; naming = true; sheet(true); }), mate ? btn(`Stay friends with ${mate.name}`, b => { if (!sure) { sure = true; b.textContent = 'Tap again: they will no longer be a couple'; return; } if (mate.uid) { mate.level = 1; mate.love = 1; } else G.part(s, n, mate); keep(); hide(); pick(n); }) : null,
    btn('Say goodbye', b => { if (!sure2) { sure2 = true; b.textContent = `Tap again: ${n.name} leaves for good, with ${G.GOODBYE} Wonder as thanks${n.gem ? `, and ${G.gemWorth(n)} for its amulet` : ''}`; return; } const a = life.of(n); if (a) view.burst(a.x, a.y, A.glow(n.kind), 30, 40); G.goodbye(s, n); sfx('flap'); clearSel(); keep(); hide(); say(`${n.name} has set off to live on another island.`, 6); }), btn('Close', hide, 'go'));
  $('card').querySelector('canvas').className = 'mid';
}
function won() { sfx('won'); show(gallery(DRAGONS), el('h1', { textContent: 'One island, four dragons' }), el('p', { textContent: 'Fire, frost, water and forest are all grown and content, side by side. Well done!' }), el('p', { textContent: 'Other creatures have heard about your island. Look under Eggs, and see if you can give twelve different ones a home.' }), btn('Keep playing', hide, 'go')); }
function family() { sfx('won'); show(gallery(G.settled(s)), el('h1', { textContent: 'A home for everyone' }), el('p', { textContent: 'Twelve different creatures, friends and rivals alike, all grown and content on one small island. Very few keepers manage that.' }), btn('Keep playing', hide, 'go')); }
function newEggs(t, present) { sfx('love'); show(eggPic(230, 190, null, false, t), el('h1', { textContent: `${EGGS[t].name}s` }), el('p', { textContent: { feather: 'Word of your island has reached the sky. Feathered eggs hatch into four new creatures.', hoof: 'Something is trotting towards your island. Hoofed eggs hatch into four new creatures.', fur: 'Soft paws have been heard at night. Furred eggs hatch into four new creatures, and they live on lands nobody else calls home.' }[t] }), el('p', { textContent: 'These creatures have wishes, and like some neighbours better than others.' + (present ? ' Your first one is a present.' : '') }), btn('Lovely', hide, 'go')); }
function nursery() {
  const love = s.heir.map(e => el('div', {}, eggPic(64, 64, null, false, e), el('span', {}, el('b', { textContent: 'Love egg' }), el('p', { textContent: `From ${parentsOf(e)}` })), btn('Place', () => { hide(); startPlace(null, e); }, 'go')));
  const cards = EGG_TYPES.map(t => {
    const open = G.unlocked(s, t), have = s.eggs[t], cost = G.eggCost(s, t), more = EGGS[t].find - G.met(s), kinds = Object.values(EGGS[t].hatch), f = kinds.filter(k => s.found[k]).length;
    const b = btn(have ? `Place${have > 1 ? ` (${have})` : ''}` : '', () => { if (!s.eggs[t]) { if (!G.buyEgg(s, t)) { sfx('no'); return; } sfx('buy'); keep(); } hide(); startPlace(null, t); }, have || s.wonder >= cost ? 'go' : ''); if (!have) b.innerHTML = `Buy <b>${STAR}${cost}</b>`; b.disabled = !open || !have && s.wonder < cost;
    return el('div', {}, eggPic(64, 64, null, !open, t), el('span', {}, el('b', { textContent: EGGS[t].name }), el('p', { textContent: open ? `${f} of ${kinds.length} found` : `Meet ${more} more ${more === 1 ? 'creature' : 'creatures'} first` })), b);
  });
  show(el('h1', { textContent: 'Eggs' }), el('div', { className: 'nursery' }, ...love, ...cards, elderRow()), el('p', { textContent: `You have ${Math.floor(s.wonder)} Wonder. Eggs cost more as your island fills up.` }), btn('Close', hide));
}
function returned(r, head = 'Welcome back') {
  const lines = [], by = t => r.events.filter(e => e.type === t).map(e => e.n);
  for (const n of new Set(by('hatch'))) lines.push(`${n.name}, a ${CREATURES[n.kind].name.toLowerCase()}, hatched.`);
  for (const n of new Set(by('grow'))) lines.push(`${n.name} is ${n.stage === 2 ? 'grown' : 'no longer a hatchling'}.`);
  for (const n of s.nests) if (n.kind && !G.home(s, n).ok) lines.push(`${n.name} is unhappy: ${trouble(n)}.`);
  for (const e of r.events) { if (e.type === 'bond') lines.push(`${e.a.name} and ${e.b.name} are ${e.level === 3 ? 'mates' : 'friends'} now.`); if (e.type === 'laid') lines.push(`${e.a.name} and ${e.b.name} have laid an egg!`); }
  for (const l of s.bonds) if (l.quarrel) lines.push(`${G.nameOf(s, l.a)} and ${G.nameOf(s, l.b)} have quarrelled.`);
  if (r.wonder > 0) lines.push(`Your creatures made ${r.wonder} Wonder.`);
  if (lines.length) later(() => show(el('h1', { textContent: head }), ...lines.map(t => el('p', { textContent: t })), btn('See the island', hide, 'go')));
  for (const e of r.events) { if (e.type === 'egg') later(() => newEggs(e.t)); if (e.type === 'ancient' && head === 'Welcome back') later(() => { fit(); elderHatched(e.kind); }); } if (r.events.some(e => e.type === 'won')) later(won); if (r.events.some(e => e.type === 'family')) later(family);
}
// ---- the Book ----
let page = 'goals';
const tabs = () => el('div', { className: 'tabs', role: 'tablist' }, ...[['goals', 'Goals'], ['kinds', 'Creatures'], ['lands', 'Lands']].map(([k, t]) => { const b = btn(t, () => { sfx('tap'); book(k); }); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', k === page); return b; }));
function giftPic(kind, on = true) { // a small view of a keepsake
  const c = el('canvas', { width: 160, height: 120 }), g = c.getContext('2d'), l = g.createLinearGradient(0, 0, 0, 120), one = { [kind]: true }; l.addColorStop(0, '#4a4aa8'); l.addColorStop(1, '#c983bd'); g.fillStyle = l; g.fillRect(0, 0, 160, 120); g.save();
  if (kind === 'rainbow') { g.translate(-10, 8); Keep.sky(g, 160, 150, 0, one); } else if (kind === 'aurora') Keep.sky(g, 160, 230, 3, one); else if (kind === 'comets') { g.translate(10, 14); Keep.sky(g, 160, 190, .55, one); } else { g.translate(80, 62); g.scale(1.5, 1.5); if (kind === 'pennants') { g.translate(0, 26); Keep.behind(g, 3, 0, one); } else { g.translate(0, 6); Keep.above(g, 2, 2, one); } } g.restore();
  if (!on) { g.globalCompositeOperation = 'saturation'; g.fillStyle = '#888'; g.fillRect(0, 0, 160, 120); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#38275fb0'; g.fillRect(0, 0, 160, 120); } return c;
}
function book(which = page) {
  page = ['goals', 'kinds', 'lands'].includes(which) ? which : 'goals'; const kids = page === 'goals' ? goalPage() : page === 'kinds' ? kindPage() : landPage();
  show(el('h1', { textContent: 'The Book' }), tabs(), ...kids, btn('Close', hide, 'go'));
}
function goalPage() {
  const now = Goals.next(s), done = Goals.GOALS.filter(g => Goals.reached(s, g)).length;
  return [el('p', { textContent: now ? `${done} of ${Goals.GOALS.length} goals reached. Most chapters earn a keepsake for your island.` : 'Every goal reached. What a keeper you are!' }), ...Goals.CHAPTERS.map(c => {
    const all = Goals.finished(s, c), shown = s.shows[c.gift], pic = c.gift && giftPic(c.gift, all), flip = c.gift && all ? btn(shown ? 'Put away' : 'Show it', () => { s.shows[c.gift] = !s.shows[c.gift]; sfx('tap'); keep(); const y = $('card').scrollTop; book('goals'); $('card').scrollTop = y; }) : null;
    return el('section', { className: 'chapter' }, !c.gift ? el('h2', { textContent: c.name }) : el('div', { className: 'gift' }, pic, el('span', {}, el('h2', { textContent: c.name }), el('p', { textContent: all ? `Keepsake: ${c.giftName.toLowerCase()}.` : `Earns ${c.giftName.toLowerCase()}.` })), flip), ...c.goals.map(g => {
      const ok = Goals.reached(s, g), n = Goals.progress(s, g), bar = el('i'); bar.style.width = n / g.of * 100 + '%'; const star = el('b', { innerHTML: ok ? '<svg viewBox="0 0 24 24" class="tick"><path d="M5 13l5 5L20 7"/></svg>' : `${STAR}${g.pay}` }); star.setAttribute('aria-label', ok ? 'Reached' : `Pays ${g.pay} Wonder`);
      return el('div', { className: 'goal' + (ok ? ' done' : now?.g === g ? ' now' : '') }, el('span', {}, el('b', { textContent: g.text }), ok ? null : el('p', { textContent: g.how }), !ok && g.of > 1 ? el('em', {}, bar) : null, !ok && g.of > 1 ? el('small', { textContent: `${n} of ${g.of}` }) : null), star); }));
  })];
}
const STAGE_WORD = ['Hatchling', 'Young', 'Grown'];
function kindPage() {
  const cards = t => KINDS.filter(k => CREATURES[k].egg === t).map(k => { const f = s.found[k], here = s.nests.filter(n => n.kind === k).length, b = btn('', () => { sfx('tap'); kindCard(k); }); b.className = 'card'; b.append(portrait(k, 2, 150, 110, { dark: !f }), el('b', { textContent: f ? CREATURES[k].name : 'Not found yet' }), el('p', { textContent: f ? here ? `${here === 1 ? 'One lives' : here + ' live'} here` : 'None here now' : CREATURES[k].clue })); return b; });
  return [el('p', { textContent: `You have met ${G.met(s)} of ${KINDS.length}. Tap one to read about it.` }), ...EGG_TYPES.flatMap(t => [el('h2', { textContent: `${EGGS[t].name}s` }), G.unlocked(s, t) || KINDS.some(k => CREATURES[k].egg === t && s.found[k]) ? null : el('p', { textContent: `Meet ${EGGS[t].find - G.met(s)} more to unlock these.` }), el('div', { className: 'book' }, ...cards(t))])].filter(Boolean);
}
// A page for one kind of creature. Before it is found, only clues.
const metOf = l => { const m = l.filter(x => s.found[x]).map(low), n = l.length - m.length; return say3([...m, ...n ? [n === 1 ? `${m.length ? 'one' : 'someone'} you have not met` : `${['', '', 'two', 'three'][n] || n} you have not met`] : []]); };
function kindCard(k) {
  const c = CREATURES[k], f = s.found[k], back = () => book('kinds'), list = KINDS.filter(x => s.found[x]), i = list.indexOf(k), turn = d => btn(d < 0 ? 'Previous' : 'Next', () => { sfx('tap'); kindCard(list[(i + d + list.length) % list.length]); });
  const say1 = (b, t) => el('p', {}, el('b', { textContent: b + ' ' }), t), look = [0, 1, 2].map(st => el('div', {}, portrait(k, st, 84, 84, { dark: !f }), el('small', { textContent: STAGE_WORD[st] })));
  if (!f) { const land = c.land, w = LAND.findIndex(r => r.includes(land)), t = LAND[w].indexOf(land); return show(el('h1', { textContent: 'Not found yet' }), el('div', { className: 'ages' }, ...look), el('p', { textContent: c.clue }), say1('Its egg:', `${EGGS[c.egg].name}${G.unlocked(s, c.egg) ? '.' : `, once you have met ${EGGS[c.egg].find} creatures.`}`), say1('Another clue:', `the land is ${['cold', 'mild', 'hot'][t]} and ${['low and dry', 'low and damp', 'flooded', 'high'][w]}.`), btn('Back to the Book', back, 'go')); }
  const here = s.nests.filter(n => n.kind === k);
  show(el('h1', { textContent: c.name }), el('div', { className: 'ages' }, ...look), say1('Home:', `hatches from a ${EGGS[c.egg].name.toLowerCase()} on ${LAND_PLURAL[c.land]}. It needs ${G.HOME.join(', then ')} tiles of it nearby as it grows.`), say1('Once grown:', `it ${c.does}.`), say1('Favourite snack:', `${plural(SNACKS[c.snack])}.`), c.wishes ? say1('May wish for:', `${c.wishes.map(w => WISHES[w]).join(', or ')}.`) : null, c.friends.length ? say1('Friends:', `${metOf(c.friends)}.`) : null, c.rivals.length ? say1('Rivals:', `${metOf(c.rivals)}.`) : null,
    here.length ? el('h2', { textContent: 'On your island' }) : null, here.length ? el('div', { className: 'crew' }, ...here.map(n => { const b = btn('', () => { sfx('tap'); treeCard(n, () => kindCard(k)); }); b.append(portrait(k, n.stage, 62, 62, { genes: n.genes, gem: n.gem }), el('b', { textContent: n.name })); return b; })) : null,
    list.length > 1 ? el('div', { className: 'two' }, turn(-1), turn(1)) : null, btn('Back to the Book', back, 'go'));
}
// The family of one creature: grandparents, parents, its mate, and its little ones
function treeCard(n, back = hide) {
  const f = Goals.family(s, n), me = { id: n.id, name: n.name, kind: n.kind, stage: n.stage, genes: n.genes, gem: n.gem, here: true }, row = (t, l) => l.length ? el('div', { className: 'gen' }, el('small', { textContent: t }), el('div', {}, ...l.map(m => { const go = m.here && m.id !== n.id && s.nests.find(x => x.id === m.id), b = btn('', () => { if (go) { sfx('tap'); treeCard(go, back); } }); b.append(portrait(m.kind, m.stage, 64, 64, { genes: m.genes, gem: m.gem }), el('b', { textContent: m.name }), ...m.here ? [] : [el('small', { textContent: 'far away' })]); b.disabled = !go; if (m.id === n.id) b.className = 'me'; return b; }))) : null;
  const alone = !f.parents.length && !f.kids.length && !f.mate; show(el('h1', { textContent: `${n.name}’s family` }), row('Grandparents', f.grand), row('Parents', f.parents), row(f.mate ? 'Together' : ' ', f.mate ? [me, f.mate] : [me]), row(f.kids.length === 1 ? 'Little one' : 'Little ones', f.kids), alone ? el('p', { textContent: `${n.name} came from a wild egg. ${n.stage === 2 ? 'A few dates could be the start of a family.' : 'Once grown, it can start a family of its own.'}` }) : null, btn('Back', back, 'go'));
}
function landPage() {
  const grid = el('div', { className: 'lands' }, el('em'), ...['Cold', 'Mild', 'Hot'].map(t => el('b', { textContent: t }))); [3, 0, 1, 2].forEach(w => grid.append(el('em', { textContent: ['Low, dry', 'Low, damp', 'Flooded', 'High'][w] }), ...LAND[w].map(l => el('span', {}, landPic(l), LAND_NAME[l]))));
  return [el('p', { textContent: 'Raise, wet and warm the ground to make each kind of land. Friends within 4 tiles of each other make more Wonder. Rivals within 3 tiles need 2 more tiles of land.' }), grid];
}
// Goals that have just been reached: a small notice, and a card for a finished chapter
let noticeT = 0;
function notice(title, text) { const b = $('notice'); b.replaceChildren(el('b', { textContent: title }), el('span', { textContent: text })); b.hidden = false; b.classList.remove('in'); void b.offsetWidth; b.classList.add('in'); clearTimeout(noticeT); noticeT = setTimeout(() => { b.hidden = true; }, 6500); }
function goalsNow() {
  const r = Goals.check(s); if (!r.goals.length) return; keep(); bars(); const [g] = r.goals, many = r.goals.length;
  setTimeout(() => { sfx('content'); if (many > 1) notice(`${many} goals reached!`, `+${r.wonder} Wonder. See them in the Book.`); else notice('Goal reached!', `${g.text}. +${g.pay} Wonder`); }, r.goals.some(g => g.id === 'hatch') ? 2600 : 500);
  if (r.chapters.length === 1) setTimeout(() => later(() => { const [c] = r.chapters, p = giftPic(c.gift); p.className = 'giftbig'; sfx('won'); show(p, el('h1', { textContent: c.giftName }), el('p', { textContent: `You finished the chapter “${c.name}”. ${c.giftName} ${c.gift === 'rainbow' ? 'is' : 'are'} your keepsake, and ${c.gift === 'rainbow' ? 'shines' : 'can be seen'} over your island from now on.` }), btn('Lovely', hide, 'go'), btn('See the goals', () => { queue.unshift(() => book('goals')); hide(); })); }), 3200);
  else if (r.chapters.length) setTimeout(() => later(() => { sfx('won'); show(el('h1', { textContent: 'Keepsakes' }), el('div', { className: 'book' }, ...r.chapters.map(c => el('div', {}, giftPic(c.gift), el('b', { textContent: c.giftName })))), el('p', { textContent: `The Book now has goals, and you have already reached ${Goals.GOALS.filter(g => Goals.reached(s, g)).length} of them. These keepsakes for finished chapters are on your island now.` }), btn('Lovely', hide, 'go')); }), 1500);
}
// ---- friendly matches ----
const kit = { el, btn, portrait, sfx: (...a) => sfx(...a), eggPic, eggName, title, features, say3, svg: p => `<svg viewBox="0 0 24 24">${p}</svg>`, get seen() { return s.matches > 0 || this.done; }, set seen(v) { this.done = v; } };
// Phones can only reach each other from the game's own address, not from inside another page
const HOME = 'https://rdswell.github.io/Hatchwild/', framed = window.top !== window, base = framed ? HOME : location.origin + location.pathname;
const PALS = SKILL.length; // the choice after the three computer levels: a friend
let crew = null, skill = 0;
const grownUps = () => s.nests.filter(n => n.kind && n.stage === 2);
const muster = () => { const l = grownUps(); crew = (crew || []).filter(id => l.some(n => n.id === id)); if (!crew.length) crew = l.slice(0, 3).map(n => n.id); };
function crewPicker(draw) {
  const l = grownUps(), guests = 3 - crew.length, line = guests ? `${guests === 1 ? 'A visitor' : guests === 2 ? 'Two visitors' : 'Three visitors'} will ${guests === 3 ? 'play for you' : 'join your team'}.` : crew.some(id => { const p = G.partner(s, l.find(n => n.id === id)); return p && crew.includes(p.id); }) ? 'A couple plays side by side, and can strike together once.' : 'Your team is ready.';
  return [l.length ? el('h2', { textContent: 'Pick up to three' }) : null, l.length ? el('div', { className: 'crew' }, ...l.map(n => { const b = btn('', () => { if (crew.includes(n.id)) crew = crew.filter(i => i !== n.id); else { if (crew.length === 3) crew.shift(); crew.push(n.id); } sfx('tap'); draw(); }); b.append(portrait(n.kind, 2, 62, 62, { genes: n.genes, gem: n.gem }), el('b', { textContent: n.name })); b.setAttribute('aria-pressed', crew.includes(n.id)); return b; })) : null, el('p', { textContent: line })];
}
function matchCard() {
  purpose = 'match'; const foe = rivals(s.seed * 97 + s.matches * 13 + 5); if (!grownUps().length) return say('Once a creature is grown, you can play friendly matches.'); muster();
  const draw = () => {
    const pal = skill === PALS, seg = el('div', { className: 'seg' }, ...[...SKILL.map(l => l.name), 'A friend'].map((name, i) => { const b = btn(name, () => { skill = i; draw(); }); b.setAttribute('aria-pressed', i === skill); return b; }));
    const top = [el('h1', { textContent: 'Friendly match' }), pal ? null : el('div', { className: 'foe' }, ...foe.team.map(u => portrait(u.kind, 2, 86, 86))), el('p', { textContent: pal ? 'Play against a friend, each on your own phone. Nobody gets hurt, and the tired ones take a nap.' : `${foe.keeper} has come to play. Nobody gets hurt, and the tired ones take a nap.` }), seg];
    if (pal && framed) return show(...top, el('p', { textContent: 'This page can’t connect two phones. The game’s own address can, and you can take your island there.' }), btn('Take my island there', carryCard, 'go'), btn('Not now', hide));
    if (pal) return show(...top, ...crewPicker(draw), btn('Invite a friend', invite, 'go'), btn('I have a code', () => joinCard('')), btn('Not now', hide));
    const go = btn('Start', () => startMatch(foe), 'go'); go.disabled = !crew.length;
    show(...top, el('p', { textContent: `Win ${G.PRIZE[skill][0]} Wonder and a ribbon each. Even if you lose, you get ${G.PRIZE[skill][1]}.` }), ...crewPicker(draw), go, btn('Not now', hide));
  }; draw();
}
function lineup() { // your chosen three, with visitors in any empty places
  const mine = crew.map(id => s.nests.find(n => n.id === id)).filter(Boolean), team = mine.map(n => { const l = G.romance(s, n), p = l && !l.quarrel ? mine.indexOf(G.partner(s, n)) : -1; return { kind: n.kind, name: n.name, genes: n.genes, gem: n.gem, temper: n.temper, ribbons: n.ribbons, mate: p >= 0 ? p : null }; });
  if (team.length < 3) { const extra = rivals(s.seed + s.matches * 7 + 3).team; while (team.length < 3) team.push({ ...extra[team.length], mate: null }); } return team;
}
// ---- playing a friend ----
function part() { if (!friend) return; const f = friend; friend = null; f.leave(); }
let purpose = 'match'; // what we meet a friend for: a match or a visit
const WHY = { code: 'No friend is waiting with that code. Check it, or ask for a new one.', full: 'Someone else has already joined with that code.', version: 'One of you has an older version of the game. Reload the page on both phones, then try again.', reach: 'The two phones couldn’t reach each other. Try with both on the same Wi-Fi.', service: 'The service that introduces the phones can’t be reached. Check your connection and try again.' };
function snag(why) { friend = null; if (fight) { fight.close(); queue.push(endFight()); } show(el('h1', { textContent: 'Not connected' }), el('p', { textContent: WHY[why] || WHY.reach }), btn('Try again', () => { if (purpose === 'visit') return visitCard(); skill = PALS; if (grownUps().length) matchCard(); else joinCard(''); }, 'go'), btn('Back to the island', hide)); }
function meet(waiting) {
  part(); muster(); const ids = [...crew], team = lineup(); let me, trip; const now = f => (...a) => { if (friend === me) f(...a); };
  me = friend = new Friend(Link, team, { code: now(waiting), start: now((theirs, seed) => { sfx('won'); startMatch({ keeper: 'Friend', team: theirs }, { team, ids, seed }); }), fail: now(snag),
    visit: now(() => { sfx('won'); trip = new Trip(s, me.seat, v => me.link.send({ v }), { isle: () => fight?.arrive?.(), asked: () => fight?.asked?.(), answered: x => { keep(); fight?.answered?.(x); }, courted: x => { keep(); fight?.play?.(x); }, swap: () => fight?.panel(), swapped: (a, b) => { keep(); fight?.swapped?.(a, b); } }); startVisit(trip); trip.begin(); }), trip: now(m => trip?.hear(m)),
    ready: now(t => fight?.ready(t)), turn: now((t, o) => fight?.theirs(t, o)), lost: now(() => fight?.tell('Connection lost. Trying again…')), back: now(() => { trip?.again(); fight?.tell(null); }),
    wants: now(() => { me.keen = true; me.note?.('Your friend wants to play again.'); }),
    left: now(() => { friend = null; if (fight?.visiting) endVisit('Your friend has gone home.'); else if (fight && !fight.m.over) stopMatch('Your friend has left the match.'); else me.note?.('Your friend has gone home.', true); }),
    odd: now(() => { part(); if (fight?.visiting) endVisit('Something went wrong with the visit. Reload the page on both phones, then try again.'); else if (fight) stopMatch('The two phones no longer agree, so this match doesn’t count. Reload the page on both, then try again.'); else snag('version'); }) }, purpose);
  return me;
}
function invite() {
  const visit = purpose === 'visit';
  sfx('buy'); show(el('h1', { textContent: 'Invite a friend' }), el('p', { textContent: 'Getting a code…' }), btn('Cancel', hide));
  meet(code => {
    const link = base + (visit ? '#visit=' : '#play=') + code, note = el('p', { textContent: 'Waiting for your friend. Keep this page open.', role: 'status' });
    show(el('h1', { textContent: 'Invite a friend' }), el('p', { textContent: 'Send the link, or have them type this code:' }), el('div', { className: 'code', textContent: code }),
      btn('Send the link', async b => { try { if (navigator.share) return await navigator.share({ title: 'Hatchwild', text: visit ? 'Come and see my island!' : 'Come and play a friendly match!', url: link }); } catch (e) { if (e.name === 'AbortError') return; } b.textContent = await copyText(link) ? 'Link copied' : link; }, 'go'), note, btn('Cancel', hide));
  }).host();
}
function joinCard(code) {
  const visit = purpose === 'visit'; muster(); const draw = () => {
    const f = code ? null : el('input', { id: 'code', maxLength: 5, autocomplete: 'off', spellcheck: false, placeholder: 'ABCDE' }); f?.setAttribute('aria-label', 'Code'); f?.setAttribute('autocapitalize', 'characters');
    const go = () => { const c = code || cleanCode(f.value); if (!goodCode(c)) { sfx('no'); return f?.focus(); } sfx('buy'); show(el('h1', { textContent: 'Joining' }), el('p', { textContent: 'Looking for your friend…', role: 'status' }), btn('Cancel', hide)); meet(() => {}).join(c); };
    if (f) f.onkeydown = e => { if (e.key === 'Enter') go(); };
    show(el('h1', { textContent: visit ? 'Visit a friend' : 'Friendly match' }), el('p', { textContent: !code ? 'Type the five letters your friend sees.' : visit ? 'A friend would like to visit you, and show you their island.' : 'A friend is waiting to play three against three. Nobody gets hurt.' }), f, ...visit ? [] : crewPicker(() => { const v = f?.value; draw(); if (v) $('code').value = v; }), btn(visit ? 'Let’s go' : 'Join', go, 'go'), btn('Not now', hide));
  }; draw();
}
// ---- visits ----
function visitCard() {
  purpose = 'visit'; const top = [el('h1', { textContent: 'Visit a friend' }), el('p', { textContent: 'See each other’s islands, each on your own phone. Your creatures can fall in love across islands, and you can swap eggs. Nothing changes on your island unless you say yes.' })];
  if (framed) return show(...top, el('p', { textContent: 'This page can’t connect two phones. The game’s own address can, and you can take your island there.' }), btn('Take my island there', carryCard, 'go'), btn('Not now', hide));
  show(...top, btn('Invite a friend', invite, 'go'), btn('I have a code', () => joinCard('')), btn('Not now', hide));
}
function startVisit(trip) { $('veil').hidden = true; clearSel(); setTool('look', true); keep(); homeNews = s.wonder; missed = []; fight = new Visit(kit, $('map'), view.d, s, trip, () => { part(); endVisit(); }); }
function endVisit(text) {
  const { log } = fight, lines = [...log.dates].map(([two, level]) => `${two} ${level ? `are ${['', 'friends', 'sweethearts', 'mates'][level]} now` : 'had a shy first date'}.`); if (log.eggs) lines.push(log.eggs === 1 ? 'You brought home a love egg.' : `You brought home ${log.eggs} love eggs.`); lines.push(...log.swaps); s.visits = (s.visits || 0) + 1; friend = null;
  fight.close(); const rest = endFight(); keep(); if (!text && !lines.length) return rest(); show(el('h1', { textContent: 'Home again' }), text ? el('p', { textContent: text }) : null, ...lines.map(t => el('p', { textContent: t })), btn('Back to the island', hide, 'go')); queue.push(rest);
}
// ---- a match ----
let homeNews = null;
function endFight() { fight = null; view.resize(); view.bits = []; view.was = []; view.pop = []; const news = { events: missed, wonder: Math.floor(s.wonder - homeNews) }; missed = null; bars(); hint(); return () => { if (news.events.some(e => ['hatch', 'grow', 'laid', 'bond', 'quarrel'].includes(e.type))) returned(news, 'Meanwhile, at home'); }; }
function stopMatch(text) { fight.close(); const rest = endFight(); friend = null; show(el('h1', { textContent: 'Match over' }), el('p', { textContent: text }), btn('Back to the island', hide, 'go')); queue.push(rest); }
function startMatch(foe, pal) {
  const team = pal ? pal.team : lineup(), ids = pal ? pal.ids : [...crew], me = pal && friend; if (me) me.note = null, me.keen = false;
  $('veil').hidden = true; clearSel(); setTool('look', true); keep(); homeNews = s.wonder; missed = [];
  fight = new Fight(kit, $('map'), view.d, [team, foe.team], foe.keeper, skill, pal ? pal.seed : s.seed * 5 + s.matches * 31 + 1, (over, m) => {
    fight.close(); const rest = endFight(); if (!over) { part(); return rest(); }
    if (pal) s.paired++; const w = over.win, prize = G.matchDone(s, ids, w, pal ? 1 : skill), names = ids.filter(id => s.nests.some(n => n.id === id)).map(id => G.nameOf(s, id)); keep(); sfx(w === 0 ? 'won' : 'lose');
    const note = el('p', { role: 'status' }), more = btn('Play again', () => { if (!pal) { hide(); return matchCard(); } if (friend !== me) return; more.disabled = true; note.textContent = 'Waiting for your friend…'; me.again(); });
    if (pal) { me.note = (t, gone) => { note.textContent = t; if (gone) more.disabled = true; }; if (friend !== me) me.note('Your friend has gone home.', true); else if (me.keen) me.note('Your friend wants to play again.'); }
    show(el('div', { className: 'foe' + (w === 1 ? '' : ' ours') }, ...(w === 1 ? foe.team : team).map(u => portrait(u.kind, 2, 86, 86, { genes: u.genes, gem: u.gem }))), el('h1', { textContent: w === 0 ? 'You won!' : w === 1 ? `${pal ? 'Your friend' : foe.keeper.split(' of ')[0]} won` : 'A draw!' }), el('p', { textContent: `${m.points[0]} points to ${m.points[1]}${over.why === 'tired' ? ', with one side all worn out' : w >= 0 && m.points[0] === m.points[1] ? ', and the winners had more energy left' : ''}. ${w === 0 && names.length ? `A ribbon for ${say3(names)}.` : 'Everyone shook paws, hooves and claws.'}` }), el('p', { textContent: `+${prize} Wonder` }), pal ? note : null, more, btn('Back to the island', hide, 'go')); queue.push(rest);
  }, pal ? { lock: (t, o) => me.duel.lock(t, o), check: m => me.duel.check(m.over ? m.turn : m.turn - 1, sum(m, me.seat)) } : null);
}
// ---- taking an island to another phone or address ----
async function copyText(t) { try { await navigator.clipboard.writeText(t); return true; } catch { const f = el('textarea', { value: t }); $('card').append(f); f.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* the person can still copy by hand */ } f.remove(); return ok; } }
async function carryCard() {
  keep(); const link = base + '#island=' + await pack({ at: Date.now(), s }), box = el('textarea', { value: link, readOnly: true }); box.setAttribute('aria-label', 'Your island as a link'); box.onfocus = () => box.select();
  show(el('h1', { textContent: 'Take your island along' }), el('p', { textContent: 'This link holds your whole island. Open it in the browser where you want to play. The island here stays as it is.' }), box, btn('Copy the link', async b => { b.textContent = await copyText(link) ? 'Copied' : 'Hold the box above to copy'; }, 'go'), navigator.share && !framed ? btn('Send the link', () => navigator.share({ title: 'My Hatchwild island', url: link }).catch(() => {})) : null, btn('Back to the island', hide));
}
async function arriving(text) {
  const got = await unpack(text), fresh = got && G.load(JSON.stringify(got.s)); if (!fresh) return show(el('h1', { textContent: 'That link is damaged' }), el('p', { textContent: 'Part of it is missing. Copy the whole link again and open it once more. Nothing here has changed.' }), btn('Back to the island', hide, 'go'));
  const n = fresh.nests.filter(n => n.kind).length, mine = s.nests.filter(n => n.kind).length;
  show(el('h1', { textContent: 'An island arrives' }), el('p', { textContent: `It has ${n === 1 ? '1 creature' : n + ' creatures'} and ${Math.floor(fresh.wonder)} Wonder.${mine ? ` It would replace the island here, which has ${mine === 1 ? '1 creature' : mine + ' creatures'}.` : ''}` }), btn('Bring it here', () => { if (mine) store.set(KEY + '-before', JSON.stringify({ at: Date.now(), s })); queue = []; settleIn(fresh, Math.min(Date.now(), +got.at || Date.now())); keep(); hide(); say('Your island is here.'); }, 'go'), btn(mine ? 'Keep the island here' : 'Not now', hide));
}
$('match').onclick = () => { wake(); sfx('tap'); matchCard(); };
function menu() {
  let sure = false;
  show(el('h1', { textContent: 'Hatchwild' }), el('p', { textContent: 'Shape the land, then place an egg. The land around it decides what hatches. Grown creatures affect whatever is near them, so choose neighbours with care. Stroke one to win its trust, and tap a snack to call one over. Send two grown creatures on dates, and they may fall in love. Grown creatures can also wear magic amulets. The flag starts a friendly match, and Visit a friend lets two islands meet.' }),
    el('p', { textContent: 'One finger shapes or looks around. Two fingers move and zoom. Your island saves itself in this browser and carries on while you are away, for up to 8 hours.' }),
    btn('Just watch', () => { hide(); setTool('look'); clearSel(); watch = true; document.body.classList.add('watch'); say('Tap the sky when you want the buttons back.', 4); }),
    btn(quiet ? 'Turn sound on' : 'Turn sound off', b => { quiet = !quiet; sound?.mute(quiet); store.set('hatchwild-quiet', quiet ? '1' : '0'); b.textContent = quiet ? 'Turn sound on' : 'Turn sound off'; }),
    btn('Visit a friend', visitCard),
    btn('Take this island elsewhere', carryCard),
    btn('Start a new island', b => { if (!sure) { sure = true; b.textContent = 'Tap again to lose this island for good'; return; } begin(G.newGame(Date.now() % 1e6)); queue = []; hide(); }), btn('Back to the island', hide, 'go'));
}

// ---- the panel above the buttons ----
function clearSel() { sel = tile = place = null; naming = matching = false; sheet(); }
let wide = false; // whether a creature's panel shows everything
function pick(n) { if (n !== sel) wide = false; sel = n; tile = place = null; naming = matching = false; sheet(); }
function goDate(a, b) { // sends one to meet the other; it counts once they are together
  const no = G.noDate(s, a, b), x = life.of(a), y = life.of(b); if (no || !x || !y) { sfx('no'); return say(no === 'soon' ? 'They have only just met. Give them a moment.' : no === 'unhappy' ? 'They both need enough land before they can think of love.' : 'They can\'t meet just now.'); }
  sfx('voice', a.kind); life.court(s, x, y, a.temper); clearSel(); say(`${a.name} is off to meet ${b.name}.`, 5);
}
let sheetKey = '';
function sheet(force) {
  document.body.classList.toggle('placing', !!place); document.body.classList.toggle('busy', !!(place || sel || tile));
  const box = $('sheet'); if (naming && !force && !box.hidden) return;
  let key = '', build = null; const x = () => { const b = btn('', clearSel, 'x'); b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>'; b.setAttribute('aria-label', 'Close'); return b; };
  const head = (pic, name, sub, more) => el('div', { className: pic ? 'head' : 'head bare' }, pic || '', el('div', {}, el('h2', { textContent: name }), typeof sub === 'string' ? el('p', { textContent: sub }) : sub), more || '', x());
  if (place) {
    const p = place.x == null ? null : place, m = place.moving, type = place.egg, kind = place.kind, q = place.test, know = kind && s.found[kind];
    key = ['place', p?.x, p?.y, place.ok, kind, place.natural, q?.works, q?.upset.map(n => n.id), m?.id, place.options.map(o => o.kind)].join();
    build = () => {
      let line, pic, name, can = !!p && place.ok, word = m ? 'Move here' : 'Place here'; const beau = m?.kind && G.partner(s, m), far = beau && p && G.apart(p, beau) > G.NEAR;
      if (m?.kind) {
        pic = portrait(m.kind, m.stage, 64, 64, { genes: m.genes, gem: m.gem }); name = `Move ${m.name}`; const land = landOf(m);
        line = !p ? 'There is no free spot. Make more land first.' : !place.ok ? 'Too close to another nest.' : place.natural ? `${m.name} would be content here.` : !q.works ? `${m.name} would not be content here, even with the land shaped.` : q.upset.length ? `Making ${land} here would upset ${say3(q.upset.map(n => n.name || 'an egg'))}.` : `The land here will turn into ${land}.`;
        if (p && place.ok && (q && (!q.works || q.upset.length))) word = 'Move anyway'; if (far && place.ok) line += ` That is too far from ${beau.name}.`;
      }
      else {
        pic = kind ? portrait(kind, 0, 64, 64, { dark: !know }) : eggPic(64, 64, null, true, type); name = G.isHeir(type) ? `${know ? CREATURES[kind].name : 'Something new'}, from ${parentsOf(type)}` : know ? CREATURES[kind].name : EGGS[type].name; const land = kind && LAND_PLURAL[CREATURES[kind].land];
        if (!p || !kind) { line = 'There is no free spot for a nest. Make more land first.'; can = false; } else if (!place.ok) line = 'Too close to another nest.';
        else if (place.natural) line = know ? 'A perfect spot.' : 'A perfect spot for something new.'; else if (!q.works) { line = `The neighbours change the land here too much. Try another spot.`; can = false; }
        else if (q.upset.length) { line = `Making ${land} here would upset ${say3(q.upset.map(n => n.name || 'another egg'))}.`; word = 'Place anyway'; } else line = `The land here will turn into ${land} for it.`;
      }
      const go = btn(word, confirmPlace, 'go'); go.disabled = !can;
      const picks = place.options.length > 1 && !m?.kind ? el('div', { className: 'picks' }, ...place.options.map(o => { const b = btn('', () => { place.want = o.kind; if (G.isHeir(place.egg)) place.egg.want = o.kind; putAt(o); }); b.append(portrait(o.kind, 0, 56, 56, { dark: !s.found[o.kind] })); b.setAttribute('aria-label', s.found[o.kind] ? CREATURES[o.kind].name : 'Something new'); b.setAttribute('aria-pressed', o.kind === kind); return b; })) : null;
      const other = (choice() || heldKinds().length > 1) && !m ? btn('Other eggs', nursery, 'small') : null; return [head(picks ? null : pic, name, line, other), el('div', { className: 'btns one' }, picks, go)];
    };
  } else if (sel && !sel.kind) {
    const pv = G.preview(s, sel.x, sel.y, sel.egg), left = Math.ceil(sel.need - sel.p); key = ['egg', sel.id, pv.land, pv.count, left].join();
    build = () => [head(eggPic(64, 64, pv.kind, !pv.kind, sel.egg), pv.kind ? eggName(sel.egg) : 'Sleeping egg', pv.kind ? `Hatches in ${left >= 60 ? Math.ceil(left / 60) + ' min' : left + ' s'}. ${pv.count} ${LAND_PLURAL[pv.land]} around it, so ${s.found[pv.kind] ? `it will be a ${low(pv.kind)}` : 'it will be something new'}.` : `A ${eggName(sel.egg).toLowerCase()} won't hatch on ${LAND_PLURAL[pv.land]}. Tap Move to make it a home.`), pv.kind && s.laid < 4 ? el('p', { textContent: 'Tap the egg to warm it and hatch it sooner.' }) : null, el('div', { className: 'btns' }, btn('Move', () => startPlace(sel)))];
  } else if (sel && matching) {
    const n = sel, others = s.nests.filter(m => m !== n && m.kind).map(m => ({ m, no: G.noDate(s, n, m), fit: G.match(n, m), l: G.bond(s, n, m) })).filter(o => !['young', 'kin', 'nobody'].includes(o.no)).sort((a, b) => !!a.no - !!b.no || b.fit - a.fit);
    key = ['match', n.id, ...others.map(o => o.m.id + o.no + (o.l?.level || 0))].join();
    build = () => {
      const row = el('div', { className: 'dates' }, ...others.map(o => { const b = btn('', () => goDate(n, o.m)); b.append(portrait(o.m.kind, 2, 72, 72, { genes: o.m.genes, gem: o.m.gem }), el('b', { textContent: o.m.name }), el('span', { textContent: o.no === 'taken by another' ? 'In love already' : o.no === 'unhappy' ? 'Needs land first' : o.no === 'soon' ? 'Just met, wait a bit' : o.fit >= 1.3 ? 'Great match' : o.fit >= .85 ? 'Good match' : 'Takes patience' })); b.disabled = !!o.no; return b; }));
      return [head(portrait(n.kind, n.stage, 64, 64, { genes: n.genes, gem: n.gem }), `Who should ${n.name} meet?`, others.length ? 'A few dates turn friends into sweethearts.' : 'There is no other grown creature here outside the family yet.'), others.length ? row : null];
    };
  } else if (sel) {
    const n = sel, h = G.home(s, n), lv = G.romance(s, n), beau = G.partner(s, n), pct = n.stage < 2 ? Math.floor(n.p / G.GROW[n.stage] * 100) : 100; key = ['dragon', n.id, n.stage, h.have, pct, n.name, naming, doing(life.of(n)), n.trust, n.petT > 0, wide, h.need, h.ok, h.granted, G.pay(s, n), n.gem?.kind, n.gem?.level, G.noGem(s, n), ...(lv ? [lv.level, lv.quarrel, Math.floor(lv.love / 4), G.apart(n, beau) <= G.NEAR, lv.wait > 0] : [])].join();
    build = () => {
      const pips = el('div', { className: 'pips' }, ...Array.from({ length: h.need }, (_, i) => el('i', { className: i < h.have ? 'on' : '' }))); pips.style.setProperty('--c', A.glow(n.kind));
      const got = G.hearts(n), from = G.HEARTS[got - 1] || 0, part = got < G.HEARTS.length ? ((n.trust || 0) - from) / (G.HEARTS[got] - from) : 0, love = el('p', { innerHTML: `<span class="love">${G.HEARTS.map((_, i) => `<svg viewBox="0 0 24 24" class="${i < got ? 'on' : ''}">${i === got && part ? `<path class="part" style="clip-path:inset(${Math.round(100 - part * 100)}% 0 0)" d="${HEART}"/>` : ''}<path d="M12 20.500C4 15 2.500 11 3.500 8a4.700 4.700 0 018.500-1.200A4.700 4.700 0 0120.500 8c1 3-.5 7-8.500 12.500z"/></svg>`).join('')}</span> ` }), trust = el('p', { textContent: `${got ? `${got} more Wonder a minute. ` : ''}${got === G.HEARTS.length ? '' : n.petT > 0 ? 'Loved it! More trust in a minute.' : 'Pet it to win its trust.'}` }); love.append(doing(life.of(n)));
      const homeLine = el('p', {}, el('b', { textContent: h.ok ? 'Content. ' : h.land ? 'Enough land. ' : 'Too little land. ' }), `${h.have} ${landOf(n)} ${h.have === 1 ? 'tile' : 'tiles'} near its nest, needs ${h.need}.${n.stage < 2 ? h.land ? ` ${pct}% of the way to ${STAGES[n.stage + 1].toLowerCase()}, needing ${G.room(s, n, n.stage + 1).need}.` : ' Not growing until then.' : ''}`);
      const wish = n.wish ? el('p', {}, el('b', { textContent: h.granted ? 'Wish granted: ' : h.waits ? 'Will wish for ' : 'Wishes for ' }), `${WISHES[n.wish]}.${h.granted || h.waits ? '' : ` It makes no Wonder until then${n.stage < 2 && h.land ? ', but it still grows' : ''}.`}`) : null;
      const pals = G.friends(s, n), bits = []; if (pals.length) bits.push(`Glad to have ${say3(pals.map(m => m.name))} nearby.`); if (h.rivals.length) bits.push(`Needs more room with ${say3(h.rivals.map(m => m.name))} so close.`); if (h.soothed) bits.push('Soothed, so it needs less land.'); if (h.pearl && !h.dreamy) bits.push('Its dream pearl makes it forget its wish.'); if (h.dreamy) bits.push('Sleeps so well that it doesn’t mind its wish.'); if (n.wish && !h.granted && !h.waits) bits.length = 0;
      const near = bits.length ? el('p', { textContent: bits.join(' ') }) : null, close = beau && G.apart(n, beau) <= G.NEAR;
      const heart = beau ? el('p', { className: 'beau' }, el('b', { textContent: lv.quarrel ? `Quarrelled with ${beau.name}. ` : `${lv.level === 3 ? 'Mate' : 'Sweetheart'}: ${beau.name}. ` }), lv.quarrel ? close ? 'They are making up.' : 'Living close again will mend it.' : !close ? 'They want to live closer.' : lv.level === 2 ? `${Math.floor(lv.love / G.LOVE[3] * 100)}% of the way to being mates.` : 'Happy together.') : null;
      const fix = h.land && !h.granted && ['edge', 'company', 'quiet'].includes(n.wish) ? btn('Find it a better spot', () => startPlace(n), 'go') : !h.ok ? btn(h.land ? 'Grant its wish' : 'Fix its home', () => { undo.push(G.shape(s)); const ok = G.mend(s, n); sfx(ok ? 'content' : 'undo'); keep(); sheet(true); say(ok ? `${n.name} is content again.` : `That is all the land can do here. Try Move, to find ${n.name} a better spot.`, 6); }, 'go') : beau && !close ? btn('Move them closer', () => startPlace(n, null, beau), 'go') : null;
      if (naming) { const f = el('input', { value: n.name, maxLength: 14, id: 'name' }); f.setAttribute('aria-label', 'Name'); const done = () => { const v = f.value.trim(); if (v) n.name = v; naming = false; sheet(true); keep(); }; f.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') done(); }; setTimeout(() => { f.focus(); f.select(); }); return [head(portrait(n.kind, n.stage, 64, 64, { genes: n.genes, gem: n.gem }), n.name, title(n)), f, btn('Save name', done, 'go')]; }
      const far = G.afar(s, n), go = n.stage === 2 && !far ? btn('Date', () => { if (!beau) { matching = true; return sheet(true); } goDate(n, beau); }) : null; if (go && beau && lv.wait > 0) { go.disabled = true; }
      const flip = btn('', () => { wide = !wide; sfx('tap'); sheet(true); }, 'flip'); flip.innerHTML = `<svg viewBox="0 0 24 24"><path d="${wide ? 'M5 9l7 7 7-7' : 'M5 15l7-7 7 7'}"/></svg>`; flip.setAttribute('aria-label', wide ? 'Less' : 'Details'); flip.setAttribute('aria-expanded', wide);
      return [head(portrait(n.kind, n.stage, 64, 64, { sad: !h.ok, genes: n.genes, gem: n.gem }), n.name, love, flip), wide ? el('p', { textContent: `${title(n)}. ${trust.textContent}` }) : null, wide || lv?.quarrel || beau && !close ? heart : null, !wide ? null : far ? el('p', { className: 'beau' }, el('b', { textContent: `${far.level === 3 ? 'Mate' : 'Sweetheart'}: ${far.name}. ` }), 'Lives on a friend’s island. Visit to see each other.') : null, wide || !h.land ? pips : null, wide || !h.land ? homeLine : null, wide || n.wish && !h.granted && !h.waits ? wish : null, wide ? near : null, fix ? el('div', { className: 'btns' }, fix) : null, el('div', { className: 'btns' }, btn('Pet', () => petIt(n)), go, btn('Move', () => startPlace(n)), btn('More', () => more(n))), wide && n.stage === 2 ? gemRow(n) : null, wide ? btn('Shape the land here', () => { wide = false; setTool('raise'); }, 'alt') : null];
    };
  } else if (tile) {
    const l = G.landAt(s, tile.x, tile.y), living = KINDS.filter(k => CREATURES[k].land === l && G.unlocked(s, CREATURES[k].egg)), known = living.filter(k => s.found[k]), was = G.shapedAt(s, tile.x, tile.y), by = G.feel(s, tile.x, tile.y).by; key = ['tile', tile.x, tile.y, l, was, by.map(n => n.id)].join();
    build = () => [head(landPic(l, 64, 64), LAND_NAME[l], `${LAND_HOW[l][0].toUpperCase()}${LAND_HOW[l].slice(1)}. ${known.length ? `Good for a ${say3(known.map(low))}. ` : ''}${living.length > known.length ? `Something${known.length ? ' else' : ''} you have not met lives on this.` : ''}`), was !== l ? el('p', { textContent: `You shaped ${LAND_PLURAL[was]}, but ${by.map(n => n.name).join(' and ')} changed it.` }) : by.length ? el('p', { textContent: `Within reach of ${by.map(n => n.name).join(' and ')}.` }) : null].filter(Boolean);
  }
  if (!build) { box.hidden = true; sheetKey = ''; return; }
  if (key === sheetKey && !force && !box.hidden) return;
  // Don't rebuild a button from under a finger
  if (pressing && sheetKey.split(',').slice(0, 2).join() === key.split(',').slice(0, 2).join() && !force) return;
  sheetKey = key; box.replaceChildren(...build().filter(Boolean)); box.hidden = false;
}
let pressing = false; $('sheet').addEventListener('pointerdown', () => pressing = true); for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => setTimeout(() => pressing = false));
// What a home would be like after moving, counting the change in its own effect
function homeIf(n, x, y) { const [a, b] = [n.x, n.y]; n.x = x; n.y = y; const h = G.home(s, n); n.x = a; n.y = b; return h; }
// Work out every spot a nest could go, which are good already, and the best one for each creature the egg could be
function survey() {
  const p = place, m = p.moving, good = [], best = {}; p.free = [];
  const quiet = s.nests.filter(n => n !== m && n.wish === 'quiet');
  for (let y = 0; y < s.size; y++) for (let x = 0; x < s.size; x++) {
    if (!G.canNest(s, x, y, m)) continue; p.free.push({ x, y });
    if (m?.kind) { if (homeIf(m, x, y).ok) good.push([x + ',' + y, m.kind]); continue; }
    const v = G.preview(s, x, y, p.egg); if (!v.kind) continue; const have = G.room(s, { x, y, kind: v.kind, stage: 0 }).have; if (have < G.HOME[0]) continue; good.push([x + ',' + y, v.kind]);
    // Prefer room to grow, and leave those who like quiet alone
    const score = have + v.count * .5 - (quiet.some(n => Math.max(Math.abs(n.x - x), Math.abs(n.y - y)) <= 3) ? 9 : 0) - Math.hypot(x - s.size / 2, y - s.size / 2) * .1;
    if (!best[v.kind] || score > best[v.kind].score) best[v.kind] = { x, y, score, kind: v.kind };
  }
  const now = JSON.stringify([s.high, s.wet, s.temp, s.size, s.nests.map(n => [n.x, n.y, n.kind, n.stage])]);
  if (now !== p.seen && !m?.kind) { p.seen = now; p.options = G.hatches(p.egg).map(k => best[k] || G.plan(s, k, m, p.egg)).filter(Boolean).sort((a, b) => !!s.found[a.kind] - !!s.found[b.kind] || !!a.make - !!b.make); }
  if (!m?.kind && !p.options.some(o => o.kind === p.want)) p.want = p.options[0]?.kind; if (G.isHeir(p.egg) && p.want) p.egg.want = p.want;
  p.spots = new Map(good.filter(g => m?.kind || g[1] === p.want));
  if (p.x != null) { p.ok = G.canNest(s, p.x, p.y, m); p.kind = m?.kind || p.want; p.natural = p.spots.has(p.x + ',' + p.y); p.test = p.kind && p.ok && !p.natural ? G.trial(s, p.x, p.y, p.kind, m, p.egg) : null; }
}
function putAt(t) { if (!t) return; const moved = place.x !== t.x || place.y !== t.y; place.x = t.x; place.y = t.y; survey(); if (moved) sfx('tap'); sheet(); }
// The allowed spot closest to a point on the island, so a finger never has to be exact
function nearest(wx, wy, reach = 1e9) {
  let hit = null, far = reach; for (const t of place.free) { const [a, b] = iso(t.x, t.y), d = Math.hypot(a - wx, (b - A.lift(G.landAt(s, t.x, t.y)) - wy) * 1.6); if (d < far) { far = d; hit = t; } } return hit;
}
function settle() { // start at the best spot
  survey(); const m = place.moving, mid = t => Math.hypot(t.x - s.size / 2, t.y - s.size / 2); if (m && !m.kind) { place.want = G.preview(s, m.x, m.y, m.egg).kind || place.want; }
  const by = m?.kind && (place.near || !G.home(s, m).ok) && G.plan(s, m.kind, m, null, place.near); putAt(by || m || place.options[0] || [...place.free].sort((a, b) => mid(a) - mid(b))[0]);
}
// While placing, the view moves in close and follows the egg, then goes back to where it was
let before = null, resume = null;
function follow(dt) {
  const c = view.cam, k = view.calm ? 1 : Math.min(1, dt * 5), to = (x, y, z) => { c.z += (z - c.z) * k; c.x += (x - c.x) * k; c.y += (y - c.y) * k; };
  if (place) {
    before ||= { ...c }; resume = null; if (place.loose || pinch || place.x == null || $('sheet').hidden) return;
    const [x, y] = iso(place.x, place.y), z = Math.max(before.z, .95), low = $('sheet').getBoundingClientRect().top; to(x, y - 12 - (((s.laid > 2 ? 60 : 112) + low) / 2 - view.h / 2) / z, z);
  } else { if (before) { resume = before; before = null; } if (resume) { to(resume.x, resume.y, resume.z); if (Math.abs(resume.x - c.x) + Math.abs(resume.y - c.y) < .5) resume = null; } }
}
function startPlace(m, egg = 'dragon', near = null) { matching = false; place = { near, moving: m || null, egg: m ? m.egg : egg, free: [], options: [], spots: new Map() }; sel = tile = null; naming = false; setTool('look', true); settle(); sheet(true); }
function confirmPlace() {
  if (!place?.ok) return; const { x, y, moving: m, want } = place, shapeIt = !m?.kind && want && !place.natural;
  if (m?.kind) { undo.push(G.shape(s)); if (place.natural ? !G.move(s, m, x, y) : !G.canNest(s, x, y, m)) return sfx('no'); if (!place.natural) G.settle(s, m, x, y); sfx('nest'); place = null; pick(m); keep(); return bars(); }
  if (shapeIt && !place.test?.works) return sfx('no');
  const ready = () => { if (!shapeIt) return; undo.push(G.shape(s)); G.prepare(s, x, y, CREATURES[want].land); sfx(['volcano', 'snowpeak', 'crag'].includes(CREATURES[want].land) ? 'raise' : 'wet'); };
  if (m) { if (!G.move(s, m, x, y)) return sfx('no'); ready(); sfx('nest'); place = null; pick(m); } else { const n = G.place(s, x, y, place.egg); if (!n) return sfx('no'); ready(); sfx('nest'); view.burst(x, y, '#ffe9b0', 16, 10); place = null; clearSel(); say(s.laid === 1 ? 'Now tap the egg to keep it warm.' : 'Tap the egg to warm it and hatch it sooner.', 6); }
  keep(); bars();
}

// ---- buttons ----
function setTool(t, quietly) { tool = t; matching = false; document.body.classList.toggle('shaping', t !== 'look'); for (const b of $('tools').children) if (b.dataset.t) b.setAttribute('aria-pressed', b.dataset.t === t); if (t !== 'look') { tile = null; if (place) return; if (!quietly) { sel = sel?.kind ? sel : null; sheet(); } } }
for (const t of G.TOOLS) { const b = el('button', { innerHTML: svg(t) + LABEL[t] }); b.dataset.t = t; b.onclick = () => { wake(); sfx('tap'); setTool(t); }; $('tools').insertBefore(b, $('undo')); }
$('done').onclick = () => { wake(); sfx('tap'); setTool('look'); sheet(true); }; $('shape').onclick = () => { wake(); sfx('tap'); clearSel(); setTool('raise'); };
const choice = () => EGG_TYPES.some(t => t !== 'dragon' && G.unlocked(s, t));
$('egg').onclick = () => { wake(); const have = heldKinds(); if (place && !place.moving) { sfx('tap'); clearSel(); } else if (have.length === 1) { sfx('tap'); startPlace(null, have[0]); } else if (choice() || have.length) { sfx('tap'); nursery(); } else if (G.buyEgg(s)) { sfx('buy'); keep(); startPlace(); } else { sfx('no'); say(`A new egg costs ${G.eggCost(s)} Wonder. Content creatures make it.`); } bars(); };
$('land').onclick = () => { wake(); if (G.buyLand(s)) { sfx('buy'); fit(); keep(); } else { sfx('no'); say(`More land costs ${G.landCost(s)} Wonder. Content creatures make it.`); } bars(); };
$('undo').onclick = () => { wake(); const o = undo.pop(); if (o) { G.reshape(s, o); sfx('undo'); keep(); } else sfx('no'); bars(); };
$('book').onclick = () => { wake(); sfx('tap'); book(); }; $('notice').onclick = () => { $('notice').hidden = true; if (!fight && $('veil').hidden) book('goals'); }; $('menu').onclick = () => { wake(); sfx('tap'); menu(); };
$('veil').onclick = e => { if (e.target === $('veil') && !friend) hide(); };
let barKey = '';
function bars() {
  const w = Math.floor(s.wonder), rate = G.earning(s), ec = G.eggCost(s), lc = G.landCost(s), f = G.met(s), eggs = G.held(s), many = choice(), key = [w, rate, ec, lc, f, eggs, many, undo.length, !!place, s.nests.some(n => n.kind && n.stage === 2)].join(); if (key === barKey) return; barKey = key;
  $('w').textContent = w; $('rate').textContent = rate ? `+${rate} a min` : ''; $('found').textContent = `${f}/${KINDS.length}`;
  $('egg').className = eggs && !place ? 'go' : w < ec && !eggs && !many ? 'short' : ''; $('egg').innerHTML = (many || eggs || G.met(s) >= G.ELDER_FIND) && heldKinds().length !== 1 ? `Eggs${eggs ? ` (${eggs})` : ''}` : eggs ? `Place egg${eggs > 1 ? ` (${eggs})` : ''}` : `New egg <b>${STAR}${ec}</b>`;
  $('match').hidden = !s.nests.some(n => n.kind && n.stage === 2); $('land').hidden = lc == null; $('land').setAttribute('aria-label', `More land, ${lc} Wonder`); $('land').className = w < lc ? 'short' : ''; $('land').innerHTML = `Land <b>${STAR}${lc}</b>`; $('undo').disabled = !undo.length;
}

// ---- hints ----
let said = null, saidTill = 0, hintGo = null, hintWas = '', hintT = 0; const say = (t, secs = 5) => { said = t; saidTill = clock + secs; hint(); };
const clue = type => { const k = KINDS.find(k => !s.found[k] && (type ? CREATURES[k].egg === type : G.unlocked(s, CREATURES[k].egg))); return k ? CREATURES[k].clue : ''; };
function findSpot() { let best = null; for (let y = 0; y < s.size; y++) for (let x = 0; x < s.size; x++) { const p = G.preview(s, x, y); if (p.kind && G.canNest(s, x, y) && (!best || p.count > best.count)) best = { x, y, ...p }; } return best; }
function hint() {
  let t = '', go = null;
  if (said && clock < saidTill) t = said;
  else if (tool !== 'look') t = 'Drag over the island to shape it.';
  else if (place) t = s.laid > 2 ? '' : place.free.length ? place.moving?.kind ? 'Drag to move it. Bright tiles suit it.' : 'Pick who should hatch. Drag to choose where.' : ''; else if (watch) t = '';
  else {
    const sad = s.nests.find(n => n.kind && !G.home(s, n).ok), dozing = s.nests.find(n => !n.kind && !G.preview(s, n.x, n.y, n.egg).kind), young = s.nests.find(n => !n.kind), row = s.bonds.find(l => l.quarrel && s.nests.every(n => n.id !== l.a || !s.nests.some(m => m.id === l.b && G.apart(n, m) <= G.NEAR))), left = KINDS.filter(k => !s.found[k] && G.unlocked(s, CREATURES[k].egg));
    const next = left[0] && CREATURES[left[0]].egg, egg = next && `${/^[aeiou]/i.test(EGGS[next].name) ? 'an' : 'a'} ${EGGS[next].name.toLowerCase()}`;
    const ripe = s.nests.filter(n => n.kind && n.stage === 2), lonely = ripe.find(n => ripe.some(m => !G.noDate(s, n, m)));
    if (!s.laid) t = 'Tap Place egg to begin.';
    else if (sad) { t = `${sad.name} is unhappy: ${trouble(sad)}.`; go = () => pick(sad); }
    else if (s.ancient && !s.ancient.ok) { const a = G.asks(s, s.ancient.kind).find(a => a.now < a.of); if (a) t = `The ancient egg is waiting. It asks for ${a.id === 'calm' ? 'a happy island' : a.text.toLowerCase()}. Tap to see.`; go = elderCard; }
    else if (row) { t = `${G.nameOf(s, row.a)} and ${G.nameOf(s, row.b)} have quarrelled. They want to live closer.`; go = () => pick(s.nests.find(n => n.id === row.b)); }
    else if (!s.petted && s.nests.some(n => n.kind)) { const n = s.nests.find(n => n.kind); t = `Stroke ${n.name} with your finger to say hello.`; }
    else if (!s.ate && s.snacks.length) { const k = s.snacks[0]; t = `${/^[aeiou]/.test(SNACKS[k.kind]) ? 'An' : 'A'} ${SNACKS[k.kind]} has appeared. Tap it to call someone over.`; }
    else if (dozing) { t = 'An egg is asleep. Tap here to make it a home.'; go = () => startPlace(dozing); }
    else if (young && s.laid === 1) t = 'Tap the egg to keep it warm. It hatches sooner that way.';
    else if (s.heir.length) t = `${parentsOf(s.heir[0])} have laid an egg. Tap ${heldKinds().length === 1 ? 'Place egg' : 'Eggs'} to give it a home.`;
    else if (G.held(s)) { const c = clue(EGG_TYPES.find(t => s.eggs[t])); t = c ? `Different land hatches a different creature. ${c}` : 'You have an egg to place.'; }
    else if (!s.dates && lonely) { t = `${lonely.name} is grown, and might like to meet someone. Tap it, then Date.`; go = () => pick(lonely); }
    else if (s.wonder >= G.GEM_COST[0] && ripe.length && !s.nests.some(n => n.gem)) { const n = ripe[0]; t = `${n.name} is fully grown. Tap here to give it a magic amulet.`; go = () => { pick(n); gemCard(n); }; }
    else if (!s.ancient && G.met(s) >= G.ELDER_FIND && s.wonder >= G.elderCost(s) && Object.keys(s.elders).length < 3) { t = Object.keys(s.elders).length ? 'You could call another ancient egg. Tap to see.' : 'The Ancients have heard about your island. Tap here to call one.'; go = elderCard; }
    else if (left.length && s.wonder >= G.eggCost(s, next) && !young) t = `You can afford ${egg}. ${clue()}`;
    else if (left.length && !young) t = `${G.eggCost(s, next) - Math.floor(s.wonder)} more Wonder for ${egg}. Meanwhile, make room for whoever comes next.`;
    else if (!left.length && !(s.won && s.family)) { const kinds = s.won ? KINDS : DRAGONS, well = G.settled(s).length, k = kinds.find(k => !s.nests.some(n => n.kind === k && n.stage === 2)), n = s.nests.find(n => n.kind === k); if (n) { t = s.won ? `Everyone is found! ${well} of ${FAMILY} different creatures are grown and content. ${n.name} is still growing.` : `All four found! Keep them content until everyone is grown. ${n.name} is still growing.`; go = () => pick(n); } }
  }
  if (!t && !place && !watch) { const now = Goals.next(s); if (now) { t = `Next goal: ${now.g.text[0].toLowerCase()}${now.g.text.slice(1)}. Tap for more.`; go = () => book('goals'); } } // there is always something to try next
  // A hint steps aside once it has been up a while, or when a panel is open. Trouble stays
  const same = t.replace(/\d+/g, ''); if (same !== hintWas) { hintWas = same; hintT = clock; } if (s.laid > 2 && !(said && clock < saidTill) && (sel || tile || clock - hintT > 9 && !s.nests.some(n => n.kind && !G.home(s, n).ok))) t = '';
  hintGo = go; if ($('hint').textContent !== t) $('hint').textContent = t; $('hint').hidden = !t;
}
$('hint').onclick = () => { wake(); hintGo?.(); };

// ---- touch and mouse ----
const fingers = new Map(); let stroke = null, drag = null, pinch = null; const map = $('map');
function paint(px, py) {
  // Fill in between two points so a quick stroke leaves no gaps
  const a = stroke.at || [px, py], n = Math.max(1, Math.ceil(Math.hypot(px - a[0], py - a[1]) / 8)); stroke.at = [px, py];
  for (let i = 1; i <= n; i++) {
    const t = view.tileAt(s, a[0] + (px - a[0]) * i / n, a[1] + (py - a[1]) * i / n); if (!t) continue; const k = t.x + ',' + t.y; if (stroke.done.has(k)) continue; stroke.done.add(k); hover = t;
    if (G.brush(s, tool, t.x, t.y)) { stroke.changed = true; sfx(tool); } else if ((tool === 'wet' || tool === 'dry') && G.feel(s, t.x, t.y).high) say('Water runs off high ground. Lower it first.');
  }
}
map.addEventListener('pointerdown', e => {
  wake(); if (e.button > 0) return; e.preventDefault(); if (fight) return fight.down ? fight.down(e) : fight.tap(e.clientX, e.clientY); document.activeElement?.blur?.(); try { map.setPointerCapture(e.pointerId); } catch { /* already gone */ } fingers.set(e.pointerId, [e.clientX, e.clientY]);
  resume = null; if (fingers.size === 2) { if (place) place.loose = true; if (stroke) { if (clock - stroke.t < .3) G.reshape(s, stroke.before); else endStroke(); stroke = null; } drag = null; hover = null; const [a, b] = [...fingers.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; return; }
  if (fingers.size > 2) return;
  if (tool !== 'look') { stroke = { before: G.shape(s), done: new Set(), changed: false, t: clock }; paint(e.clientX, e.clientY); } else drag = { x: e.clientX, y: e.clientY, far: 0, x0: e.clientX, y0: e.clientY, from: place && place.x != null ? iso(place.x, place.y) : null, rub: 40, pet: place ? null : view.nestAtPoint(s, life, e.clientX, e.clientY, true) };
});
map.addEventListener('pointermove', e => {
  if (!fingers.has(e.pointerId)) { hover = e.pointerType === 'mouse' && (tool !== 'look' || place) ? view.tileAt(s, e.clientX, e.clientY) : null; return; }
  fingers.set(e.pointerId, [e.clientX, e.clientY]);
  if (pinch && fingers.size === 2) { const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; view.cam.x -= (x - pinch.x) / view.cam.z; view.cam.y -= (y - pinch.y) / view.cam.z; view.zoomAt(x, y, d / (pinch.d || 1)); view.bound(s); pinch = { d, x, y }; }
  else if (stroke) { for (const c of e.getCoalescedEvents?.() || []) paint(c.clientX, c.clientY); paint(e.clientX, e.clientY); }
  else if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.far += Math.hypot(dx, dy); if (drag.pet) { if ((drag.rub += Math.hypot(dx, dy)) > 80) { drag.rub = 0; petIt(drag.pet); } } else if (place) { if (drag.far > 8 && drag.from) { const t = nearest(drag.from[0] + (e.clientX - drag.x0) / view.cam.z, drag.from[1] + (e.clientY - drag.y0) / view.cam.z); if (t && (t.x !== place.x || t.y !== place.y)) putAt(t); } } else if (drag.far > 8) { view.cam.x -= dx / view.cam.z; view.cam.y -= dy / view.cam.z; view.bound(s); } drag.x = e.clientX; drag.y = e.clientY; }
});
function endStroke() { if (stroke?.changed) { undo.push(stroke.before); if (undo.length > 40) undo.shift(); keep(); } stroke = null; bars(); sheet(); hint(); }
function up(e) {
  if (!fingers.delete(e.pointerId)) return; if (pinch) { if (fingers.size < 2) pinch = null; if (fingers.size) drag = null; return; }
  if (stroke) { if (e.pointerType !== 'mouse') hover = null; endStroke(); }
  else if (drag) { const tapped = drag.far <= 8 && e.type === 'pointerup'; drag = null; if (tapped) tap(e.clientX, e.clientY); }
}
map.addEventListener('pointerup', up); map.addEventListener('pointercancel', up); map.addEventListener('contextmenu', e => e.preventDefault());
map.addEventListener('wheel', e => { e.preventDefault(); if (fight) { if (fight.isle) { fight.view.zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * .0015)); fight.view.bound(fight.isle); } return; } view.zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * .0015)); view.bound(s); }, { passive: false });
function tap(px, py) {
  const t = view.tileAt(s, px, py);
  if (place) return putAt(nearest(...view.toWorld(px, py), 60));
  const k = view.snackAt(s, px, py), over = view.nestAtPoint(s, life, px, py, true);
  if (k && !over) { const a = life.call(s, k); if (a) { sfx('voice', a.kind); view.fx({ type: 'heart', a }, s); say(`${s.nests.find(n => n.id === a.id).name} is coming for the ${SNACKS[k.kind]}.`, 3); } else { sfx('no'); say('Nobody is in the mood for a snack just now.'); } return; }
  if (watch && !over) { watch = false; document.body.classList.remove('watch'); said = null; hint(); return; }
  const n = over || view.nestAtPoint(s, life, px, py) || (t && G.nestAt(s, t.x, t.y));
  if (n) { if (n.kind) { const a = life.of(n); if (a) { life.greet(a); if (a.act !== 'nap') sfx('voice', n.kind); } } else if (G.warmEgg(s, n)) { view.nudge(n); sfx('warm'); const [x, y] = iso(n.x, n.y); view.float(x + (Math.random() - .5) * 20, y - 52, 'Hatching!'); if (sel === n || s.laid === 1) return sheet(); } else sfx('tap'); if (watch) return; return pick(n); }
  const old = !t && !n && view.elderAt(s, px, py); if (old) { if (old === 'egg') { sfx('tap'); return elderCard(); } sfx('ancient'); const e = ELDERS[old]; return say(`The ${e.name}. ${e.voice}`, 7); }
  if (t && !(tile && tile.x === t.x && tile.y === t.y)) { sel = null; tile = t; sfx('tap'); sheet(); } else clearSel();
}
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || e.ctrlKey && e.key !== 'z' || e.metaKey && e.key !== 'z') return; if (fight) { if (e.key === 'Enter' && $('veil').hidden) fight.go(); return; } const k = e.key.toLowerCase(), pan = { arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0], arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1] }[k];
  if (k === 'escape') return $('veil').hidden ? (setTool('look'), clearSel()) : hide(); if (!$('veil').hidden) return;
  if (pan) { view.cam.x += pan[0] * 40 / view.cam.z; view.cam.y += pan[1] * 40 / view.cam.z; view.bound(s); e.preventDefault(); } else if (k === 'z') $('undo').click(); else if (k >= '1' && k <= '7') $('tools').children[k - 1].click();
});

// ---- running ----
const fit = () => view.fit(s, s.laid > 2 ? 60 : 112, 64);
function happen(e) {
  const n = e.n; if (fight) { missed.push(e); if (e.type === 'won') queue.push(won); if (e.type === 'family') queue.push(family); if (e.type === 'egg') queue.push(() => newEggs(e.t)); if (e.type === 'ancient') queue.push(() => { fit(); elderHatched(e.kind); }); return; }
  if (e.type === 'hatch') { said = null; view.hatch(n, A.glow(n.kind)); sfx('hatch'); if (sel === n) sheet(); if (n.parents) setTimeout(() => later(() => hatchedHeir(n)), view.calm ? 300 : 1700); else if (e.first) setTimeout(() => later(() => hatched(n, true)), view.calm ? 300 : 1700); else say(`${n.name}, a ${low(n.kind)}, has hatched!`, 7); }
  if (e.type === 'grow') { sfx('grow'); if (life.of(n)) life.greet(life.of(n)); view.burst(n.x, n.y, A.glow(n.kind), 26, 30); say(n.stage === 2 ? `${n.name} is grown! It ${CREATURES[n.kind].does}.` : `${n.name} is growing up. It now needs ${G.room(s, n).need} ${landOf(n)} tiles${n.wish ? `, and wishes for ${WISHES[n.wish]}` : ''}.`, 9); }
  if (e.type === 'sulk') sfx('sulk'); if (e.type === 'content') { sfx('content'); }
  if (e.type === 'snack') sfx('snack');
  if (e.type === 'bond') { bondNews(e); keep(); }
  if (e.type === 'quarrel') { sfx('sulk'); say(`${e.a.name} and ${e.b.name} have quarrelled. They miss living close.`, 8); }
  if (e.type === 'mended') { sfx('love'); const a = life.of(e.a), b = life.of(e.b); if (a && b) view.fx({ type: 'adore', a, b }, s); say(`${e.a.name} and ${e.b.name} have made up.`, 7); }
  if (e.type === 'laid') { sfx('won'); view.burst(e.a.x, e.a.y, '#ff9fc0', 30, 20); say(`${e.a.name} and ${e.b.name} have laid an egg!`, 9); keep(); }
  if (e.type === 'ancient') { if (!friend) hide(); clearSel(); setTool('look', true); view.elderBorn = { kind: e.kind, t: clock }; fit(); sfx('ancient'); keep(); setTimeout(() => later(() => elderHatched(e.kind)), view.calm ? 600 : 4300); }
  if (e.type === 'gift') { sfx('buy'); say('A lost egg has drifted down to your island.', 8); } if (e.type === 'won') later(won); if (e.type === 'family') later(family); if (e.type === 'egg') setTimeout(() => later(() => newEggs(e.t)), 1800);
}
const HEART = 'M12 20.500C4 15 2.500 11 3.500 8a4.700 4.700 0 018.500-1.200A4.700 4.700 0 0120.500 8c1 3-.5 7-8.500 12.500z';
function petIt(n) {
  const a = life.of(n); if (!a) return; life.stroke(a); sfx('purr', null); const got = G.pet(s, n), h = G.hearts(n); view.fx({ type: got === 2 ? 'trust' : 'pet', a }, s);
  if (got === 2) { sfx('love'); say(`${n.name} trusts you more. That is ${h} ${h === 1 ? 'heart' : 'hearts'}, so it makes more Wonder.`, 7); } if (got === 1 && h < G.HEARTS.length) { const [x, y] = iso(a.x, a.y); view.float(x, y - a.z - [62, 82, 114][n.stage], '+1 trust'); } if (!got && h < G.HEARTS.length && !(said && clock < saidTill)) say(`${n.name} loves it. It can win more trust in a minute.`, 3); if (got) keep(); sheet();
}
function lively(e) { // sights and sounds of what dragons are up to
  const a = e.a, n = s.nests.find(n => n.id === a.id); if (!n) return;
  if (e.type === 'eat') {
    const k = s.snacks.find(k => k.id === e.id), r = G.eat(s, n, e.id); if (!r) return; e.kind = k.kind; sfx('chomp'); const [x, y] = iso(a.x, a.y);
    view.float(x, y - a.z - [50, 68, 98][n.stage], r.wonder ? `+${r.wonder} Wonder` : r.fav ? 'Yum! Growing faster' : 'Tasty!'); if (r.fav) view.fx({ type: 'heart', a }, s); if (r.heart) { sfx('love'); say(`${n.name} trusts you more, so it makes more Wonder.`, 6); } keep();
  }
  if (e.type === 'date') { // together at last
    const m = s.nests.find(m => m.id === e.b.id), r = m && G.date(s, n, m); if (!r) return; sfx('love'); const [x, y] = iso((a.x + e.b.x) / 2, (a.y + e.b.y) / 2); view.float(x, y - a.z - 104, r.more >= 10 ? 'A wonderful date!' : r.more >= 7 ? 'A lovely date!' : 'A shy start'); keep(); setTimeout(() => r.events.forEach(happen), view.calm ? 0 : 2200); return;
  }
  if (e.type === 'played') { const m = s.nests.find(m => m.id === e.b.id); if (m) G.played(s, n, m).forEach(happen); return; }
  view.fx(e, s); if (e.type === 'zzz') sound?.play('snore', null, 7); else if (e.type === 'flap') sound?.play('flap', null, .6); else if (e.type === 'breath') sound?.play('breath', a.kind, 1); else if (e.type === 'squeak') sound?.play('voice', a.kind, .4); else if (e.type === 'step' && a.pose === 'swim') sound?.play('splash', null, .8);
}
let slow = 0;
function pass() { // move the game on by however long it has really been
  const now = Date.now(), dt = (now - last) / 1000; last = now; if (!(dt > 0)) return;
  if (dt > 20) { const r = G.away(s, dt); if (fight || friend) r.events.forEach(happen); else returned(r); keep(); } else for (const e of G.tick(s, dt)) happen(e);
}
let prev = 0, lag = 16;
function frame(ms) {
  const dt = Math.min(.1, (ms - prev) / 1000 || 0); prev = ms; clock += dt; if (!document.hidden && dt < .1) lag += (dt * 1000 - lag) * .02; if (lag > 26 && A.fine.on) { A.fine.on = false; lag = 16; } else if (lag > 30 && view.d > 1.25) { view.d = Math.max(1.25, view.d - .4); if (fight) { fight.view.d = view.d; fight.size(); } else view.resize(view.d); lag = 16; } // ease off on slow phones
  pass(); if (fight) { fight.frame(clock, dt); if (clock - saved > 10) keep(); requestAnimationFrame(frame); return; }
  for (const e of life.update(s, dt)) lively(e);
  follow(dt);
  // Slide the island up when a panel would cover what you are looking at
  const o = sel && (life.of(sel) || sel) || tile; let up = 0;
  if (o && !$('sheet').hidden) { const [a, b] = iso(o.x, o.y); up = Math.max(0, view.toScreen(a, b)[1] + view.shift + 40 * view.cam.z - $('sheet').getBoundingClientRect().top); }
  if (!stroke && !drag && !pinch) view.shift += (up - view.shift) * (view.calm ? 1 : Math.min(1, dt * 9));
  view.draw(s, { life, sel, tile, place, hover: $('veil').hidden ? hover : null }, clock, dt);
  if ((slow += dt) > .25) { slow = 0; goalsNow(); if (place) survey(); bars(); sheet(); hint(); if (clock - saved > 10) keep(); } requestAnimationFrame(frame);
}
function begin(game) { s = game; isle(s); place = before = resume = null; life = new Life(); life.still = view.calm; undo = []; view.was = []; view.pop = []; view.bits = []; barKey = ''; said = null; setTool('look', true); clearSel(); fit(); bars(); hint(); last = Date.now(); }
addEventListener('resize', () => { if (fight) { view.w = innerWidth; view.h = innerHeight; fit(); return fight.size(); } view.resize(); before = resume = null; fit(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { pass(); keep(); sound?.ctx.suspend?.(); } else { pass(); if (sound && !quiet) sound.ctx.resume(); } }); addEventListener('pagehide', keep);

await Promise.race([A.ready, new Promise(ok => setTimeout(ok, 9000))]); // the pictures
let old = null; try { old = JSON.parse(store.get(KEY)); } catch { /* start fresh */ } const back = old && G.load(JSON.stringify(old.s));
// Open an island as it is now, with whatever happened since it was last seen
function settleIn(game, at) { begin(game); const news = s.news; delete s.news; if (news) queue.push(() => newEggs(news, true)); const gone = (Date.now() - at) / 1000; if (gone > 1) { const r = G.away(s, gone); if (gone > 60) return () => { returned(r); if ($('veil').hidden) queue.shift()?.(); }; r.events.forEach(happen); } if (news) return () => { if ($('veil').hidden) queue.shift()?.(); }; }
// A link can bring an invitation or a whole island
function fromLink() {
  const [, what, text] = location.hash.match(/^#(play|visit|island)=(.+)$/) || []; if (!what || fight) return false; history.replaceState(null, '', location.pathname + location.search);
  if (what === 'island') { arriving(text); return true; } const code = cleanCode(text); if (!goodCode(code)) return false; part(); purpose = what === 'visit' ? 'visit' : 'match'; if (what === 'play') skill = PALS; joinCard(code); return true;
}
const hello = back ? settleIn(back, old.at) : (begin(G.newGame(Date.now() % 1e6)), () => show(eggPic(230, 190, 'fire'), el('h1', { textContent: 'Hatchwild' }), el('p', { textContent: 'You have a small floating island and one dragon egg. Choose who should hatch, and give them a home.' }), btn('Begin', hide, 'go')));
if (fromLink()) { if (hello) queue.push(hello); } else hello?.();
addEventListener('hashchange', fromLink); addEventListener('pagehide', part);
window.hatchwild = { pick, get s() { return s; }, get life() { return life; }, get fight() { return fight; }, get friend() { return friend; }, G, view, iso, skip(sec) { for (let i = 0; i < sec; i++) G.tick(s, 1).forEach(happen); } }; // for testing in the console
requestAnimationFrame(frame);
