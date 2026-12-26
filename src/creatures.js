// Everything the game knows about land and creatures, as plain data.
// A new creature should need a row here and a picture in art.js, not new rules.

// LAND[wetness][temperature + 1]; wetness 3 means high ground
export const LAND = [
  ['frostfield', 'heath', 'dune'],
  ['snowywood', 'meadow', 'jungle'],
  ['ice', 'lake', 'hotspring'],
  ['snowpeak', 'crag', 'volcano'],
];
export const LAND_NAME = {
  frostfield: 'Frostfield', heath: 'Heath', dune: 'Dune', snowywood: 'Snowy wood', meadow: 'Meadow', jungle: 'Jungle',
  ice: 'Ice', lake: 'Lake', hotspring: 'Hot spring', snowpeak: 'Snow peak', crag: 'Crag', volcano: 'Volcano',
};
export const LAND_PLURAL = {
  frostfield: 'frostfield', heath: 'heath', dune: 'dune', snowywood: 'snowy wood', meadow: 'meadow', jungle: 'jungle',
  ice: 'ice', lake: 'lake', hotspring: 'hot spring', snowpeak: 'snow peak', crag: 'crag', volcano: 'volcano',
};
export const LAND_HOW = {
  frostfield: 'low, dry and cold', heath: 'low, dry and mild', dune: 'low, dry and hot',
  snowywood: 'low, damp and cold', meadow: 'low, damp and mild', jungle: 'low, damp and hot',
  ice: 'flooded and cold', lake: 'flooded and mild', hotspring: 'flooded and hot',
  snowpeak: 'high and cold', crag: 'high and mild', volcano: 'high and hot',
};

// egg: which egg it comes from. land: what it lives on. snack: its favourite. walks: 'water' or 'fire' if it can cross that.
// effect and does: what it does once grown. Wishes, friends and rivals are explained further down.
export const CREATURES = {
  fire: { name: 'Fire dragon', egg: 'dragon', land: 'volcano', snack: 'fire', walks: 'fire', flies: true, effect: 'warm', does: 'warms land within 3 tiles by one step',
    friends: ['griffin', 'phoenix'], rivals: ['frost'], clue: 'It sleeps where mountains burn.', names: ['Ember', 'Cinder', 'Sizzle', 'Brand', 'Saffron', 'Tinder'] },
  frost: { name: 'Frost dragon', egg: 'dragon', land: 'snowpeak', snack: 'frost', flies: true, effect: 'cool', does: 'cools land within 3 tiles by one step',
    friends: ['thunderbird'], rivals: ['fire'], clue: 'It waits on the coldest heights.', names: ['Rime', 'Flurry', 'Icicle', 'Tundra', 'Pearl', 'Sleet'] },
  water: { name: 'Water dragon', egg: 'dragon', land: 'lake', snack: 'water', walks: 'water', flies: true, effect: 'calm', does: 'pulls hot and cold land within 3 tiles back towards mild',
    friends: ['kelpie'], rivals: ['thunderbird'], clue: 'Something ripples in still, deep water.', names: ['Ripple', 'Brook', 'Pebble', 'Marlin', 'Lagoon', 'Drizzle'] },
  forest: { name: 'Forest dragon', egg: 'dragon', land: 'jungle', snack: 'forest', flies: true, effect: 'damp', does: 'turns dry land within 3 tiles damp',
    friends: ['unicorn'], rivals: [], clue: 'Listen where it is hot, damp and green.', names: ['Fern', 'Moss', 'Bramble', 'Clover', 'Juniper', 'Thicket'] },
  phoenix: { name: 'Phoenix', egg: 'feather', land: 'dune', snack: 'dune', walks: 'fire', flies: true, effect: 'dry', does: 'dries low land within 3 tiles by one step', wishes: ['quiet', 'heights'],
    friends: ['qilin', 'fire'], rivals: ['kelpie'], clue: 'It rises where the sand is hot.', names: ['Solara', 'Flicker', 'Marigold', 'Blaze', 'Amber', 'Kindle'] },
  griffin: { name: 'Griffin', egg: 'feather', land: 'crag', snack: 'crag', flies: true, effect: 'guard', does: 'guards land within 3 tiles, so no other creature can change it', wishes: ['flowers', 'quiet'],
    friends: ['fire'], rivals: ['pegasus'], clue: 'It keeps watch from bare rock.', names: ['Talon', 'Aurel', 'Barley', 'Sentry', 'Tawny', 'Regal'] },
  thunderbird: { name: 'Thunderbird', egg: 'feather', land: 'snowpeak', snack: 'frost', flies: true, effect: 'rain', does: 'rains on low land within 3 tiles, one step wetter', wishes: ['edge', 'water'],
    friends: ['frost', 'pegasus'], rivals: ['water'], clue: 'Thunder rolls between the snow peaks.', names: ['Tempest', 'Rumble', 'Volt', 'Nimbus', 'Squall', 'Zephyr'] },
  caladrius: { name: 'Caladrius', egg: 'feather', land: 'meadow', snack: 'meadow', flies: true, effect: 'soothe', does: 'soothes neighbours within 3 tiles, so each needs 2 fewer tiles', wishes: ['company', 'water'],
    friends: ['unicorn'], rivals: [], clue: 'A white feather lies among the flowers.', names: ['Snowdrop', 'Halo', 'Linen', 'Dove', 'Lily', 'Balm'] },
  unicorn: { name: 'Unicorn', egg: 'hoof', land: 'meadow', snack: 'meadow', effect: 'bless', does: 'blesses neighbours within 3 tiles, who each make 3 more Wonder a minute', wishes: ['woods', 'peace'],
    friends: ['forest', 'caladrius'], rivals: ['kelpie'], clue: 'Hoofprints in the grass, and no other trace.', names: ['Sorrel', 'Lustre', 'Primrose', 'Gleam', 'Willow', 'Opal'] },
  kelpie: { name: 'Kelpie', egg: 'hoof', land: 'lake', snack: 'water', walks: 'water', effect: 'damp', does: 'turns dry land within 3 tiles damp', wishes: ['flowers', 'company'],
    friends: ['water'], rivals: ['unicorn', 'phoenix'], clue: 'A wet mane sinks below the lake.', names: ['Eddy', 'Murk', 'Reed', 'Fathom', 'Tarn', 'Selkie'] },
  pegasus: { name: 'Pegasus', egg: 'hoof', land: 'crag', snack: 'crag', flies: true, effect: 'swift', does: 'cheers on neighbours within 3 tiles, who grow twice as fast', wishes: ['dry', 'edge'],
    friends: ['thunderbird'], rivals: ['griffin'], clue: 'It gallops off the bare cliffs, into the sky.', names: ['Gale', 'Skylark', 'Breeze', 'Comet', 'Cirrus', 'Swift'] },
  qilin: { name: 'Qilin', egg: 'hoof', land: 'jungle', snack: 'forest', effect: 'herald', does: 'brings luck to eggs within 3 tiles, which hatch twice as fast', wishes: ['peace', 'flowers'],
    friends: ['phoenix'], rivals: [], clue: 'It steps so lightly that the hot, damp grass never bends.', names: ['Jade', 'Lotus', 'Lantern', 'Peony', 'Bamboo', 'Harmony'] },
  kitsune: { name: 'Kitsune', egg: 'fur', land: 'snowywood', snack: 'truffle', effect: 'charm', does: 'charms neighbours within 3 tiles, who grow fond of each other twice as fast', wishes: ['company', 'quiet'],
    friends: ['baku', 'caladrius'], rivals: ['fenrir'], clue: 'Small blue flames drift between the snowy trees.', names: ['Inari', 'Maple', 'Yuzu', 'Whisper', 'Kohaku', 'Saki'] },
  fenrir: { name: 'Fenrir', egg: 'fur', land: 'frostfield', snack: 'bone', effect: 'pack', does: 'keeps the peace within 3 tiles, where other rivals need no extra land', wishes: ['edge', 'dry'],
    friends: ['frost'], rivals: ['kitsune', 'jackalope'], clue: 'Something howls across the cold, dry plain.', names: ['Garm', 'Skoll', 'Hati', 'Grimm', 'Ulf', 'Sable'] },
  jackalope: { name: 'Jackalope', egg: 'fur', land: 'heath', snack: 'carrot', effect: 'forage', does: 'digs up snacks, so they appear twice as often', wishes: ['flowers', 'dry'],
    friends: ['unicorn'], rivals: ['fenrir'], clue: 'Antlers, or are they twigs? They hop away over the heath.', names: ['Thistle', 'Bracken', 'Hopper', 'Nettle', 'Tumble', 'Heather'] },
  baku: { name: 'Baku', egg: 'fur', land: 'hotspring', snack: 'blossom', walks: 'water', effect: 'dream', does: 'eats bad dreams, so neighbours within 3 tiles stop minding their wishes', wishes: ['peace', 'woods'],
    friends: ['kitsune', 'qilin'], rivals: [], clue: 'Good dreams rise with the steam of a hot spring.', names: ['Dozy', 'Mochi', 'Lull', 'Nod', 'Plum', 'Reverie'] },
};
// Jewels for the amulets of grown creatures. text says what each level gives, given its number.
export const JEWELS = {
  sun: { name: 'Sunstone', color: '#ffc02e', gives: [4, 8, 14], text: n => `Makes ${n} more Wonder a minute while content.` },
  home: { name: 'Homestone', color: '#35c987', gives: [1, 2, 3], text: n => `Needs ${n} fewer ${n === 1 ? 'tile' : 'tiles'} of its own land.` },
  rose: { name: 'Rose quartz', color: '#ff6fa8', gives: [.5, 1, 1.5], text: n => `Dates and living close count ${n * 100}% more, and eggs come that much sooner.` },
  pearl: { name: 'Dream pearl', color: '#cfc4ff', gives: [1, 2, 3], text: n => ['Stops minding its wish.', 'Stops minding its wish, and rivals nearby.', 'Stops minding its wish and rivals nearby, and its love never quarrels.'][n - 1] },
  spring: { name: 'Springstone', color: '#3fbcff', gives: [.5, 1, 1.5], text: n => `Eggs and young within 3 tiles hatch and grow ${n * 100}% faster.` },
};
export const KINDS = Object.keys(CREATURES);
// The Ancients: too big for any tile. They live around the island, and each asks something of all of it.
export const ELDERS = {
  turtle: { name: 'World Turtle', where: 'It swims through the sky beneath you, and carries the island on its shell.', gives: 'Every creature needs 1 tile less of its own land.', voice: 'Older than the oldest mountain, and very patient.' },
  serpent: { name: 'Sky Serpent', where: 'It lies coiled around the rock, and watches over everyone.', gives: 'Every creature makes a quarter more Wonder.', voice: 'It remembers when all of this was sea.' },
  roc: { name: 'Roc', where: 'It glides behind the mountains on wings as wide as the island.', gives: 'Eggs hatch and young grow half as fast again.', voice: 'Its shadow used to be mistaken for the night.' },
};
export const FAMILY = 12; // how many different creatures, all content at once, make a full home
export const DRAGONS = KINDS.filter(k => CREATURES[k].egg === 'dragon');
// find: how many different creatures you must have met before this egg can be bought. cost: multiplies the price.
export const EGGS = {
  dragon: { name: 'Dragon egg', find: 0, cost: 20 },
  feather: { name: 'Feathered egg', find: 3, cost: 25 },
  hoof: { name: 'Hoofed egg', find: 5, cost: 30 },
  fur: { name: 'Furred egg', find: 8, cost: 35 },
};
export const EGG_TYPES = Object.keys(EGGS);
for (const t of EGG_TYPES) EGGS[t].hatch = Object.fromEntries(KINDS.filter(k => CREATURES[k].egg === t).map(k => [CREATURES[k].land, k]));

// Everyone but the dragons hatches with one of its kind's two wishes, and wants it from the time it is young.
export const WISHES = {
  quiet: 'a quiet corner, with no other nest within 3 tiles', company: 'company, with another creature within 3 tiles',
  edge: 'a nest at the very edge of the island', heights: 'a view, with 2 mountains within 3 tiles',
  water: 'a drink, with 2 lake, ice or hot spring tiles within 3', woods: 'shade, from 3 jungle or snowy wood tiles within 3',
  flowers: 'room to roam, with 3 meadow tiles within 3', dry: 'dry feet, with no water within 2 tiles', peace: 'peace, with enough land for everyone within 4 tiles',
};
// Snacks grow on land. Anyone will eat one, but those who love it get twice as much from it.
export const SNACKS = { fire: 'ember pepper', frost: 'frostberry', water: 'silver fish', forest: 'star fruit', dune: 'sun fig', crag: 'golden nut', meadow: 'honey clover', truffle: 'moon truffle', bone: 'marrow bone', carrot: 'moor carrot', blossom: 'dream blossom' };
export const SNACK_LAND = { volcano: 'fire', snowpeak: 'frost', lake: 'water', jungle: 'forest', dune: 'dune', crag: 'crag', meadow: 'meadow', snowywood: 'truffle', frostfield: 'bone', heath: 'carrot', hotspring: 'blossom' };
// Every creature has a nature of its own. It decides how it spends its day and how it courts.
export const TEMPERS = { bold: 'bold', gentle: 'gentle', playful: 'playful', shy: 'shy', proud: 'proud' };
export const OPPOSITE = { bold: 'shy', shy: 'bold', playful: 'proud', proud: 'playful', gentle: null };
// Looks are inherited: whose colours the body and the wings or mane take, the markings, and the size
export const MARKS = ['plain', 'spots', 'stripes', 'patches', 'stars'];
export const RARE = ['gold', 'moon', 'night'];
export const LEVELS = ['Strangers', 'Friends', 'Sweethearts', 'Mates'];
export const STAGES = ['Hatchling', 'Young', 'Grown'];
