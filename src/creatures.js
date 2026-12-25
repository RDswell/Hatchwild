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

export const CREATURES = {
  fire: { name: 'Fire dragon', land: 'volcano', effect: 'warm', does: 'warms land within 3 tiles by one step', did: 'warmed',
    clue: 'It sleeps where mountains burn.', names: ['Ember', 'Cinder', 'Sizzle', 'Brand', 'Saffron', 'Tinder'] },
  frost: { name: 'Frost dragon', land: 'snowpeak', effect: 'cool', does: 'cools land within 3 tiles by one step', did: 'cooled',
    clue: 'It waits on the coldest heights.', names: ['Rime', 'Flurry', 'Icicle', 'Tundra', 'Pearl', 'Sleet'] },
  water: { name: 'Water dragon', land: 'lake', effect: 'calm', does: 'pulls hot and cold land within 3 tiles back towards mild', did: 'calmed',
    clue: 'Something ripples in still, deep water.', names: ['Ripple', 'Brook', 'Pebble', 'Marlin', 'Lagoon', 'Drizzle'] },
  forest: { name: 'Forest dragon', land: 'jungle', effect: 'damp', does: 'turns dry land within 3 tiles damp', did: 'watered',
    clue: 'Listen where it is hot, damp and green.', names: ['Fern', 'Moss', 'Bramble', 'Clover', 'Juniper', 'Thicket'] },
};
// Snacks grow on each dragon's own land. Anyone will eat one, but its own dragon likes it best.
export const SNACKS = { fire: 'ember pepper', frost: 'frostberry', water: 'silver fish', forest: 'star fruit' };
export const KINDS = Object.keys(CREATURES);
// What a dragon egg becomes on each kind of land
export const DRAGON_EGG = Object.fromEntries(KINDS.map(k => [CREATURES[k].land, k]));
export const STAGES = ['Hatchling', 'Young', 'Grown'];
