# Hatchwild: plan

*Working title.* You have a small floating island and one dragon egg. Shape the land, hatch the egg,
and make a home where very different creatures can live side by side, fall in love, and team up to face a friend's.

## The big idea

**The land decides what hatches.** The same dragon egg becomes a fire dragon beside a volcano and a frost
dragon among snow peaks. Once grown, **each creature changes the land around it**, so every new arrival
reshapes the puzzle for the ones already there.

## What should make it fun

1. **Every egg is a question.** What happens if I put it *here*?
2. **Space is the only limit.** Shaping land is free and can be undone. Fitting everyone in is the challenge.
3. **They feel alive.** Creatures play, nap, squabble and come when you tap. You name each one.
4. **Nothing dies.** An unhappy creature sulks until its home is fixed. A beaten one goes home for a nap.
5. **Works with one thumb,** in visits of 5 to 10 minutes, saved automatically.

## The loop

shape land → place an egg → hatch → care for it and suit its home → it grows and earns Wonder →
buy eggs and more island → fit in the next creature

Grown creatures open two more paths: **love**, which brings new eggs, and **combat**, which tests your team against
a friend's. Each feeds the other, and neither is needed to enjoy the island.

**Wonder** is the only currency. Content creatures make it; eggs and new land cost it. If you have no egg and
cannot afford one, a free one drifts in, so you can never get stuck.

## Land

The island starts at 7 × 7 tiles and can grow to 12 × 12. Brushes raise or lower, wet or dry, and warm or cool a tile. Together these
make 12 kinds of land:

| | Cold | Mild | Hot |
|---|---|---|---|
| **Low and dry** | Frostfield | Heath | Dune |
| **Low and damp** | Snowy wood | Meadow | Jungle |
| **Flooded** | Ice | Lake | Hot spring |
| **High** | Snow peak | Crag | Volcano |

The game stores what you shaped separately from what creatures add. Move a creature and its effect goes with it.

## Eggs and creatures

An egg looks at the 3 × 3 tiles around its nest. The most common land there decides what hatches; the nest's own
tile breaks a tie. A preview shows a silhouette first, and the full picture once you have hatched that creature.
Land with no match leaves the egg asleep, never wasted.

**The simple way (0.4):** pick a creature and tap once. The game finds a spot, looks ahead to when everyone is grown, and
shapes the 9 tiles for you. Tapping an egg warms it, so it hatches sooner. Shaping by hand is there for making room later.

**First playable: the dragon egg**

| Hatches in | Creature | What it does to land within 3 tiles, once grown |
|---|---|---|
| Volcano | Fire dragon | One step warmer |
| Snow peak | Frost dragon | One step colder |
| Lake | Water dragon | Pulls hot and cold back to mild |
| Jungle | Forest dragon | Turns dry land damp |

**Feathered eggs** (after meeting 3 creatures) and **hoofed eggs** (after 5)

| Hatches in | Creature | Once grown, within 3 tiles | Friends | Rivals |
|---|---|---|---|---|
| Dune | Phoenix | Dries low land | Qilin, fire dragon | Kelpie |
| Crag | Griffin | Guards land, so nobody else can change it | Fire dragon | Pegasus |
| Snow peak | Thunderbird | Rains on low land, one step wetter | Frost dragon, pegasus | Water dragon |
| Meadow | Caladrius | Neighbours need 2 fewer tiles | Unicorn | |
| Meadow | Unicorn | Neighbours make 3 more Wonder a minute | Forest dragon, caladrius | Kelpie |
| Lake | Kelpie | Turns dry land damp | Water dragon | Unicorn, phoenix |
| Crag | Pegasus | Neighbours grow twice as fast | Thunderbird | Griffin |
| Jungle | Qilin | Eggs hatch twice as fast | Phoenix | |

**Furred eggs** (after meeting 8) hatch on the lands nobody else calls home. Islands that had already met 8 get one free.

| Land | Creature | Once grown | Friends | Rivals |
|---|---|---|---|---|
| Snowy wood | Kitsune: 1 tail, then 3, then 9 | Neighbours grow fond of each other twice as fast | Baku, caladrius | Fenrir |
| Frostfield | Fenrir: wears a broken golden chain | Other rivals near it need no extra land | Frost dragon | Kitsune, jackalope |
| Heath | Jackalope: its antlers grow with age | Snacks appear twice as often | Unicorn | Fenrir |
| Hot spring | Baku: eats bad dreams | Neighbours stop minding their wishes | Kitsune, qilin | |

None of them change the land, so they suit a crowded island. Only ice still has nobody living on it.

Friends within 4 tiles make 2 more Wonder a minute each. Rivals within 3 tiles each need 2 more tiles of land.
Fire and frost dragons are rivals too.

**Wishes:** each new creature hatches with one of its kind's two wishes, such as a quiet corner, a friend nearby, shade
or a nest at the island's edge, and minds about it from the time it is young. So two islands with the same creatures
still need different layouts. A wish that isn't granted stops its Wonder, but never its growing: enough land is all that
takes, and having more than enough never hurts.

**A happy home** is enough of the right land within 2 tiles of the nest: 4 tiles for a hatchling, 6 when young and
8 when grown. A grown creature's effect reaches one tile further than its home, so neighbours always matter.

**Trust:** each dragon has five hearts, won by stroking it (counts once a minute) and sharing snacks. A heart adds
1 Wonder a minute. Snacks grow on the four dragon lands; tap one to call whoever likes it best. Neither is ever needed.

**Growing up:** egg → hatchling → young → grown. Only grown creatures change the land, so you can see trouble
coming. The first egg hatches in 1 minute, the next in 3, and later ones in up to 15. Up to 8 hours away counts.

## Love

Any two **grown** creatures can fall in love, unless they are close family. **You choose the couple:** tap one, then Date,
and it goes to court the other in its own way. Neighbours become friends by themselves, but never sweethearts.

**Strangers → friends → sweethearts → mates.** A date is worth more when the two suit each other, and living within 3
tiles helps all the time. Friends of a kind and creatures of the same nature are a great match. Rivals, and opposite
natures (bold and shy, playful and proud), take patience. No pair is impossible.

- **Natures:** bold, gentle, playful, shy or proud. A bold one flies over and shows off, a shy one walks up with flowers.
- **Together:** sweethearts want nests within 3 tiles. Living close, each needs 2 fewer tiles, and they stop being rivals.
  Move them closer finds a spot and shapes the land. Mates make 4 more Wonder a minute each.
- **Quarrels:** kept apart or unhappy for 2 or 3 minutes, a couple quarrels. Putting that right always mends it.
- **Eggs:** content mates lay an egg every few minutes. You choose which parent's kind hatches. The little one can take its
  body colours from one side and its wings or mane from the other, with markings, size and nature from both. About 1 in 14
  is born with rare gold, moon-silver or night-dark colouring.
- **Goodbye:** a creature can leave to live on another island, which makes room. Its family remembers it.
- **Across islands:** your creature can court one on a friend's island. When they become mates, both islands get an egg.

## Amulets

A grown creature has nothing left to grow into, and a full island has nothing left to buy. So each **grown** creature can
wear one magic amulet: choose a jewel, then raise it from bronze to silver to gold.

| Jewel | Bronze | Silver | Gold |
|---|---|---|---|
| Sunstone: more Wonder a minute | 4 | 8 | 14 |
| Homestone: fewer tiles of its own land needed | 1 | 2 | 3 |
| Rose quartz: love grows and eggs come faster | 50% | 100% | 150% |
| Dream pearl | Forgets its wish | And nearby rivals | And its love never quarrels |
| Springstone: eggs and young within 3 tiles grow faster | 50% | 100% | 150% |

- **Cost:** 120, 300 and 700 Wonder. Silver also needs 3 hearts of trust, and gold needs 5, so care counts as much as Wonder.
- **Changing** to another jewel costs 60 Wonder and keeps the level. If a creature leaves, all of its amulet's Wonder comes back.
- **Fair play:** amulets can be seen in matches and on visits, but give no strength there.

## The Book

Three pages: **Goals**, **Creatures** and **Lands**.

- **Goals:** 28, in seven chapters of four. Each pays 10 to 200 Wonder, once. They count by themselves, with nothing to
  collect. Islands from before the goals get credit for what they have done, as far as the game kept count.
- **Keepsakes:** finishing any chapter but the first puts something lasting on the island, seen by visitors too. Each can be put away.

| Chapter | Goals | Keepsake |
|---|---|---|
| First steps | Hatch, 3 snacks, a heart, one grown | None |
| A full island | Four dragons, meet 8, all the land, twelve content | Rainbow |
| Love | A date, mates, a love egg, a grandchild | Butterflies |
| Friendly matches | Play, win Keen, win Fierce, 5 ribbons on one creature | Pennants |
| Treasures | Bronze, silver and gold amulets, 120 Wonder a minute | Northern lights |
| The Ancients | Meet 12, call an ancient egg, hatch one, hatch all three | Constellations |
| Friends afar | A match with a friend, a visit, an egg swap, a couple from two islands | Shooting stars |

- **Creatures:** each has a page with its three ages, home, power, snack, wishes, friends and rivals. Until it is found, the
  page gives clues to its egg and land.
- **Family trees:** grandparents, parents, mate and little ones, including those who live far away.
- **Always something to try:** when nothing on the island needs you, the hint names the next goal.

## The screen

The island comes first. On an iPhone it should fill most of the screen, whatever is open.

- **One row of buttons:** Eggs, Land and Shape. Shape swaps them for the six brushes, Undo and Done.
- **Panels are slim** and take the place of the buttons. A creature shows its name, hearts and actions, and anything that
  is wrong; the arrow opens the rest, with its amulet.
- **Hints step aside** after a few seconds, once the first eggs are placed. Trouble stays until it is fixed.

## The Ancients

Three beings too big for any tile. They live **around** the island, and hatching the first one is the end of the story.

| Ancient | Where | Asks for | Gives, for ever |
|---|---|---|---|
| World Turtle | Beneath, carrying the island on its shell | 10 kinds of land | Every creature needs 1 tile less |
| Sky Serpent | Coiled around the rock | 24 tiles of joined water, ice or hot spring | A quarter more Wonder |
| Roc | Behind the mountains | 24 tiles of high ground, 4 grown creatures that fly | Eggs and young grow half as fast again |

- **All three also ask** for 8 grown creatures, and nobody unhappy.
- **Calling:** after meeting 12 creatures, for 600, then 1000, then 1500 Wonder. One egg at a time floats behind the island.
- **Warming:** it takes 10 minutes, and only counts while the whole island suits it. If something goes wrong it waits, and
  loses nothing. It also counts while you are away.
- **Shape the land for it** does the painting in one tap, without upsetting anyone, and can be undone.
- **Staying:** once hatched, an Ancient never leaves, whatever happens to the land. Visitors see it too.

## Combat

Friendly matches, **three against three**, tapped from the flag at the top. Against the computer or a
friend. The same idea rules here: **the land decides**. A match takes about 6 turns, or 3 to 5 minutes.

**The arena** is 7 × 7 tiles, the same from both sides, with patches of every player's own land. Your team starts in front.
There are 3 nests: one near each side and one in the middle.

**Turns are secret and simultaneous.** Both sides give orders, then everything happens at once. Slow connections won't
matter, and guessing the other side is the heart of it. Each turn a creature may move, then does one thing:

| Move | Beats | Because |
|---|---|---|
| **Pounce** (2 tiles) | Breath | It lands first and stops the breath |
| **Breath** (3 tiles) | Guard | It goes around, and turns the land there towards the attacker's kind |
| **Guard** | Pounce | It throws the attacker back, and tires it a little |

- **Winning:** each nest you hold gives a point every turn, even after you step off, until a rival takes it. First to 10
  wins. So does tiring out all three rivals.
- **Home ground:** a creature hits harder on its own land and softer on land of the opposite temperature.
- **Couples** side by side share every hit, and once a match can strike together. Nothing stops that.
- **Same tile:** the faster creature gets it. If they are equally fast, both stop short.
- **No luck:** the same orders always give the same result, so two phones always agree.
- **Fair teams:** strength, speed and energy are shared out differently, with the same total worth. Looks, ribbons and
  trust never add power. In 500 test matches every creature wins between 45% and 57%, and a couple wins 55%.
- **Afterwards:** nobody is hurt. The tired ones take a nap. Both sides earn Wonder, and winners wear a ribbon.
- **The computer** plays at three levels: Friendly, Keen and Fierce. With fewer than three grown creatures, a visitor
  joins your team. The island carries on during a match, and news from home waits until it ends.

## Playing together

Tap the flag, choose **A friend**, then send a link or a five-letter code. Whoever opens it can play at once: with no
grown creatures yet, three visitors make up their team. There is no chat and no matching with strangers.

- **Each phone plays the same match** by the same rules, with its own team in front. Only orders travel.
- **No peeking:** each phone first sends its orders sealed, and shows them only once it holds the other's.
- **No disagreeing:** after each turn the phones compare results. If they ever differ, the match doesn't count.
- **No cheating with strength:** each phone looks up strength, speed and energy itself.
- **Lost connection:** the phones keep trying, then carry on from the same turn.
- **Afterwards:** the same prizes as a Keen match, and either player can ask for another.

### Visits

Choose **Visit a friend** in the menu and send the link or code. Each phone then shows the other's island, alive, with one
of your grown creatures along as a guest. You can look around but change nothing.

- **Dates:** tap one of their creatures and ask. Your friend says yes or not now. A date is worth more when the two suit
  each other, and 2 to 5 dates make mates. There are 30 seconds between dates of the same two.
- **Eggs:** new mates lay one egg for each island, and more on later visits, at least 10 minutes apart. Each little one is
  different, and remembers both parents. This is also a way to meet creatures you have never hatched.
- **Faithful:** a creature with a sweetheart on either island dates nobody else. Family never dates, even across islands.
  A couple can go back to being friends under More.
- **Swapping eggs:** each side offers an egg or nothing. The swap happens only when both agree to exactly what is shown.
- **Safe:** each phone changes only its own island, and checks everything that arrives. If the connection drops, both
  carry on where they were, with no egg lost or doubled.

**Moving an island:** the menu makes a link that holds the whole island. Opening it on another phone, or at another
address, brings the island there. It never replaces an island without asking, and the replaced one is kept once as a spare.

## Roadmap

Each milestone ends in a playable build. It is finished when its "done when" is true.

| # | Milestone | Adds | Done when |
|---|---|---|---|
| 0.1 (done) | First hatch | Island, land brushes, dragon egg, 4 dragons, growth, homes, Wonder, touch controls, autosave | All 4 grown dragons can live happily on one island |
| 0.2 (done) | Alive | Walking, flying, swimming, naps, visits, chases, play fights, petting, trust, snacks, a watch mode, more sounds | You want to watch them with nothing left to do |
| 0.3 (done) | A bigger family | Feathered and hoofed eggs, eight new creatures, wishes, friendships and rivalries | Two islands with the same creatures look different |
| 0.4 (done) | Better looking, simpler hatching | Land, eggs, nests, clouds and rock rendered in 3D, light on creatures, waterfalls, a hatching burst, hatching in two taps | Anyone can hatch a dragon without being told how |
| 0.5 (done) | Love | Natures, dates, courtship, mates, eggs that mix both parents, quarrels | Players plan their island around a couple |
| 0.6 (done) | Combat | Arena, secret turns, the three moves, mates' joint attack, practice against the computer | Two very different teams both win about half the time |
| 0.7 (done) | Multiplayer combat | Room codes and links, matches between two phones, reconnecting, rematches, ribbons | Two phones finish a match, and ask for another |
| 0.7.5 (done) | More creatures | The furred egg, kitsune, Fenrir, jackalope and baku, four new snacks | Every new creature helps its neighbours in a way no other does |
| 0.7.6 (done) | Better looking, again | Rounded, lit creatures with real shadows, moving water with foam and reflections, lands that blend, drifting cloud shadows, stars | Creatures look as if they stand on the land, not in front of it |
| 0.8 (done) | Visits | Seeing a friend's island, love across islands, trading eggs | An egg hatches with parents from two islands |
| 0.8.5 (done) | Amulets | Five jewels in bronze, silver and gold for grown creatures | A full island still has something to save for |
| 0.9 (done) | The Book | A page per creature, family trees, clues to undiscovered ones, goals | A new player always knows something to try next |
| 1.0 (done) | Ancients | A few huge creatures, each needing the whole island to be right | Hatching one feels like finishing the game |

After each milestone: play it, write down the three most boring or confusing moments, and fix those first.

## How it will be built

The same way as [Keepstone](https://github.com/RDswell/Keepstone), reusing what already works there.

- Plain JavaScript modules and one canvas. No build step, no accounts, hosted on GitHub Pages.
- `src/sim.js`: all the rules. Never touches the page, so it runs in Node.
- `src/ground.js`: soft borders between lands, light on water, cloud shadows, stars. Slow phones get simpler shading first,
  then a lower resolution.
- `src/art.js`, `src/beasts.js`, `src/furry.js`: the creatures, drawn live in code.
- `test/love.mjs`: every pairing courts, finds a home together and raises a little one.
- `test/page.py` opens the real page and checks that time passes and an egg hatches.
- `src/creatures.js`: every creature as data. A new one should need a table row and art, not new rules.
- `src/life.js`: what dragons do all day. It never changes the rules, isn't saved, and also runs in Node.
- `src/draw.js`, `src/main.js`, `src/sound.js`: painting, input and saving, sound made in code.
- `src/battle.js`: the rules of a match and the computer player; never touches the page. `src/arena.js`: the match on screen.
- `src/net.js`: links two phones directly with PeerJS, adapted from Keepstone. `lib/` holds PeerJS, the one outside library,
  loaded only to play a friend. `src/versus.js`: what the phones tell each other; never touches the page.
- `src/afar.js`: visits: what a guest may see, love between islands, swapping eggs; never touches the page.
  `src/visit.js`: a visit on screen.
- `src/goals.js`: goals, chapters and families; never touches the page. `src/keepsakes.js`: draws the keepsakes.
- `src/ancients.js`: draws the Ancients and their eggs.
- `src/gems.js`: draws the amulets.
- `src/carry.js`: packs an island into a link.
- `tools/bake.c`: a small ray marcher that renders land, eggs, nests, clouds and rock; `tools/bake.py` packs them into
  `art/`. Players need neither.
- `test/play.mjs`: scripted players that check every creature can hatch, every set of creatures the game
  asks for can fit, nobody gets stuck without an egg, and old saves still load.
- `test/family.mjs`: a solver that finds homes for twelve different creatures at once, whatever wishes they hatch with.
- `test/ancients.mjs`: each Ancient is possible on many full islands.
- `test/goals.mjs`: every goal can be reached and pays once.
- `test/amulets.mjs`: every jewel at every level, and that none of them helps in a match.
- `test/afar.mjs`: 30 visits with dates and swaps while the link keeps dropping. `test/visit.py`: a whole visit between two
  real browsers.
- `test/versus.mjs`: two pretend phones play whole matches while the link keeps dropping. `test/friend.py`: two real
  browsers do the same, tapping the real buttons.
- `test/battle.mjs`: hundreds of matches between scripted teams, to catch any creature, couple or move that wins too
  often, and to check that both sides are treated alike.

## What 0.1 set out to do (done)

1. Rules: land table, brushes, creature effects, and tests for them
2. Eggs: preview, hatching, growth, happy homes
3. Wonder, buying eggs and land, the free egg
4. A scripted player that fits all 4 dragons on one island
5. Island drawing, brushes and nest placing by touch and mouse
6. Creature panel, saving, time away
7. A first five minutes that teaches by doing: warm a peak, hatch a dragon

## Risks

| Risk | Answer |
|---|---|
| Players shape, hatch, then flatten everything | Creatures only grow and earn while their home suits them |
| Creature effects feel unfair or confusing | Show the effect before placing, and tint affected tiles |
| Waiting is dull | Short timers, and always something to shape or someone to play with |
| One team or couple always wins | Equal stat totals, and automatic matches after every balance change |
| Some mobile networks block direct links | Try the same Wi-Fi; practice matches always work |
| A friend cheats by editing their save | Matches check that each creature's stats are legal; it is a game for friends |
| Love feels like a chore or a slot machine | Show what each couple wants, and preview what an egg could inherit |
| Art for many creatures takes over | Share a few body shapes; finish 4 dragons before adding more |

## Not planned

Real-money purchases, adverts, creatures dying, ranked play against strangers, or penalties for staying away.
