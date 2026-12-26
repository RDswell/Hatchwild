// The goals in the Book: seven chapters of four. Finishing a chapter earns a keepsake that shows on the island.
// Never touches the page.
import * as G from './sim.js';
import { FAMILY, KINDS } from './creatures.js';

const kinds = s => s.nests.filter(n => n.kind), best = (l, f) => l.reduce((a, n) => Math.max(a, f(n)), 0), gem = (s, l) => +kinds(s).some(n => n.gem?.level >= l);
const born = s => kinds(s).filter(n => n.parents), young = (s, n) => (n.parents || []).some(id => (s.nests.find(m => m.id === id)?.parents || s.gone[id]?.parents || []).length);
// Each goal: [id, what to do, how, Wonder it pays, how far along, out of]
const list = (...l) => l.map(([id, text, how, pay, now, of = 1]) => ({ id, text, how, pay, now, of }));
export const CHAPTERS = [
  { id: 'steps', name: 'First steps', gift: 'lanterns', giftName: 'Paper lanterns', goals: list(
    ['hatch', 'Hatch a creature', 'Place an egg on land that suits it.', 10, s => G.met(s)],
    ['snack', 'Give out 3 snacks', 'Tap a snack on the island, and someone comes for it.', 15, s => s.ate, 3],
    ['heart', 'Win a heart', 'Stroke a creature with your finger. It counts once a minute.', 15, s => best(kinds(s), G.hearts)],
    ['grown', 'Raise a creature until it is grown', 'Creatures grow while they are content.', 25, s => +kinds(s).some(n => n.stage === 2)]) },
  { id: 'island', name: 'A full island', gift: 'rainbow', giftName: 'A rainbow', goals: list(
    ['four', 'Four dragons, grown and content', 'Fire, frost, water and forest, all at the same time.', 60, s => s.won ? 4 : Math.min(3, G.settled(s, ['fire', 'frost', 'water', 'forest']).length), 4],
    ['eight', 'Meet 8 different creatures', 'Different land hatches different creatures.', 60, s => G.met(s), 8],
    ['land', 'Own all the land there is', 'Buy more land until the island is 12 tiles wide.', 80, s => s.size, G.MAX],
    ['family', `${FAMILY} different creatures, grown and content`, 'All on your island at the same time.', 200, s => s.family ? FAMILY : Math.min(FAMILY - 1, G.settled(s).length), FAMILY]) },
  { id: 'love', name: 'Love', gift: 'butterflies', giftName: 'Butterflies', goals: list(
    ['date', 'Go on a date', 'Tap a grown creature, then Date.', 20, s => s.dates],
    ['mates', 'Bring two mates together', 'Keep dating, and let them live close.', 50, s => +(s.bonds.some(l => l.level === 3) || s.pals.some(p => p.level === 3))],
    ['little', 'Hatch a love egg', 'Content mates lay one every few minutes.', 60, s => +(born(s).length > 0)],
    ['third', 'Welcome a grandchild', 'Let one of your little ones grow up, and raise young too.', 120, s => +kinds(s).some(n => young(s, n))]) },
  { id: 'match', name: 'Friendly matches', gift: 'pennants', giftName: 'Pennants', goals: list(
    ['play', 'Play a match', 'Tap the flag at the top.', 20, s => s.matches],
    ['keen', 'Win a Keen match', 'Guess what they will do, and pick the move that beats it.', 40, s => +(s.beat >= 1)],
    ['fierce', 'Win a Fierce match', 'Hold the nests, and fight on your own land.', 80, s => +(s.beat >= 2)],
    ['ribbons', 'Win 5 ribbons with one creature', 'Everyone on the winning team gets one.', 80, s => best(kinds(s), n => n.ribbons || 0), 5]) },
  { id: 'gems', name: 'Treasures', gift: 'aurora', giftName: 'Northern lights', goals: list(
    ['bronze', 'Give someone an amulet', 'Tap a grown creature, then the amulet button.', 40, s => gem(s, 1)],
    ['silver', 'Raise an amulet to silver', 'Its wearer needs 3 hearts.', 80, s => gem(s, 2)],
    ['rate', 'Make 120 Wonder a minute', 'Friends side by side, mates and sunstones all help.', 100, s => Math.floor(G.earning(s)), 120],
    ['gold', 'Raise an amulet to gold', 'Its wearer needs all 5 hearts.', 150, s => gem(s, 3)]) },
  { id: 'old', name: 'The Ancients', gift: 'signs', giftName: 'Constellations', goals: list(
    ['twelve', 'Meet 12 different creatures', 'Then even the Ancients hear about your island.', 100, s => G.met(s), G.ELDER_FIND],
    ['call', 'Call an ancient egg', 'Look under Eggs, below all the others.', 50, s => +!!(s.ancient || Object.keys(s.elders).length)],
    ['elder', 'Hatch an Ancient', 'Make the whole island suit it, and keep it so for 10 minutes.', 300, s => Object.keys(s.elders).length],
    ['elders', 'Give all three Ancients a home', 'The World Turtle, the Sky Serpent and the Roc.', 500, s => Object.keys(s.elders).length, 3]) },
  { id: 'afar', name: 'Friends afar', gift: 'comets', giftName: 'Shooting stars', goals: list(
    ['pair', 'Play a match against a friend', 'Tap the flag, then A friend.', 50, s => s.paired],
    ['visit', 'Visit a friend’s island', 'Menu, then Visit a friend.', 50, s => s.visits],
    ['swap', 'Swap or give an egg', 'On a visit, tap Swap eggs.', 50, s => s.swaps],
    ['twins', 'Raise a couple from two islands', 'On a visit, date until they lay an egg for each island.', 120, s => s.twins]) },
];
export const GOALS = CHAPTERS.flatMap(c => c.goals), GIFTS = CHAPTERS.map(c => c.gift);
export const reached = (s, g) => !!s.goals[g.id];
export const progress = (s, g) => reached(s, g) ? g.of : Math.max(0, Math.min(g.of, Math.floor(g.now(s) || 0)));
export const finished = (s, c) => c.goals.every(g => reached(s, g));
// Look for goals that have just been reached, and pay for them
export function check(s) {
  const out = { goals: [], chapters: [], wonder: 0 }; for (const g of GOALS) if (!reached(s, g) && g.now(s) >= g.of) { s.goals[g.id] = 1; s.wonder += g.pay; out.wonder += g.pay; out.goals.push(g); }
  if (out.goals.length) for (const c of CHAPTERS) if (finished(s, c) && s.shows[c.gift] === undefined) { s.shows[c.gift] = true; out.chapters.push(c); } return out;
}
// What to try next: the first open goal of the first open chapter. Goals that need a friend come last.
export function next(s) { for (const c of CHAPTERS) for (const g of c.goals) if (!reached(s, g)) return { c, g }; return null; }

// Everyone in the family of a creature that is still remembered: { id, name, kind, genes, here }
export function family(s, n) {
  const who = id => { const m = s.nests.find(m => m.id === id && m.kind), g = s.gone[id]; return m ? { id, name: m.name, kind: m.kind, stage: m.stage, genes: m.genes, gem: m.gem, here: true, parents: m.parents || [] } : g && KINDS.includes(g.kind) ? { id, name: g.name, kind: g.kind, stage: 2, here: false, parents: g.parents || [] } : null; }, all = ids => [...new Set(ids)].map(who).filter(Boolean);
  const parents = all(n.parents || []), mate = G.partner(s, n), far = G.afar(s, n); return { grand: all(parents.flatMap(p => p.parents)), parents, mate: mate ? who(mate.id) : far ? { name: far.name, kind: far.kind, stage: 2, here: false, parents: [] } : null, kids: all([...s.nests.filter(m => m.parents?.includes(n.id)).map(m => m.id), ...Object.keys(s.gone).filter(id => s.gone[id].parents?.includes(n.id)).map(Number)]) };
}
