# Hatchwild

A game about hatching mythical creatures and shaping a floating island for them to live on.
For phone and desktop browsers.

**Version 1.0, the Ancients:** twelve kinds of land and sixteen creatures, from dragons to the phoenix, unicorn and
nine-tailed kitsune. They walk, fly, swim, nap and play, fall in love and raise little ones that look like both parents,
and meet other teams for three-a-side matches, against the computer or a friend on their own phone. You can visit a friend's island
and raise young together. See [PLAN.md](PLAN.md) for what comes next.

## Play

    python3 -m http.server 8000

Then open http://localhost:8000. There is nothing to install or build. To play it on the web, open Settings, then
Pages, on GitHub and deploy from `main`.

## How it works

- **Hatching is simple.** Tap Place egg, pick who should hatch, and tap Place egg here. The game shapes the land for you.
  Tap the egg to warm it and hatch it sooner.
- **The land decides what hatches,** if you would rather do it by hand. Shape the 9 tiles around an egg; the most common land there picks the creature. There are
  dragon, feathered, hoofed and furred eggs, with four creatures in each.
- **Shaping is free** and can be undone. Raise, lower, wet, dry, warm or cool a tile. The Book shows all twelve kinds.
- **Homes grow.** A creature needs 4 tiles of its own land within 2 tiles of its nest, then 6, then 8.
- **Grown dragons change the land** within 3 tiles. Fire warms, frost cools, water calms, forest dampens.
  Move a nest and its effect goes with it.
- **Friends, rivals and wishes.** Friends nearby make more Wonder. Rivals nearby need more land. Feathered, hoofed and furred
  creatures each have a wish of their own; until it is granted they make no Wonder, but still grow. The Book lists what you have learned.
- **Love.** Tap a grown creature, then Date, and pick who it should meet. Sweethearts want their nests within 3 tiles.
  Content mates lay eggs, and the little ones mix both parents' colours, markings, size and nature.
- **Friendly matches.** Tap the flag, pick three grown creatures, and give orders in secret: move, then pounce, breathe or
  guard. Each beats one of the others. Hold nests for points. First to 10 wins, and nobody gets hurt.
- **Goals.** Open the Book at the top. There are 28 goals in seven chapters, and most finished chapters put a keepsake on your
  island. The Book also has a page for every creature, and family trees.
- **The Ancients.** Meet 12 creatures, then look under Eggs. Make the whole island right for the World Turtle, the Sky
  Serpent or the Roc, and keep it so for 10 minutes.
- **Magic amulets.** Tap a grown creature, then **Give it a magic amulet**. Choose one of five jewels and raise it from
  bronze to silver to gold with Wonder and trust.
- **Play a friend.** In the match card choose **A friend** and send the link. PeerJS, a free public service, introduces the
  two phones; the match then runs directly between them. Some mobile networks block this; the same Wi-Fi works best. It
  needs the game's own address, not a page inside another page.
- **Visit a friend.** Choose it in the menu and send the link. See each other's islands, let your creatures fall in love, and
  swap eggs. Nothing on your island changes unless you say yes.
- **Move your island** to another phone with the link in the menu.
- **Fix its home** appears when someone is unhappy, and does what the land allows without upsetting others.
- **Content creatures make Wonder,** which buys eggs and more land. Unhappy ones sulk until you fix their home.
- **Dragons like company.** Stroke one with a finger, or tap a snack to call one over. Both win hearts, and each
  heart adds 1 Wonder a minute. A dragon's favourite snack grows on its own land and helps it grow faster.
- **Just watch,** in the menu, hides the buttons.
- **Goal:** one of each dragon, all grown and content at the same time, which takes about half an hour. Then twelve different
  creatures at once.
  The island carries on while you are away.

## Controls

| | Touch | Mouse and keyboard |
|---|---|---|
| Shape land | Tap Shape, choose a brush, then stroke | The same; keys 1 to 7 choose |
| Place an egg | It starts at a good spot; drag anywhere, or tap a bright tile | The same |
| Pet a dragon | Look, then stroke it | Look, then drag over it |
| Feed a dragon | Tap a snack | Click a snack |
| Look around | Look, then drag; two fingers at any time | Look, then drag; arrows or WASD |
| Zoom | Pinch | Wheel |
| Undo | Undo button | Z |

## Test

    node test/play.mjs
    node test/family.mjs
    node test/love.mjs
    node test/battle.mjs
    node test/versus.mjs
    node test/afar.mjs
    node test/amulets.mjs
    node test/goals.mjs
    node test/ancients.mjs
    python3 test/friend.py
    python3 test/visit.py
    python3 test/page.py

Scripted players try every corner layout and hatching order, checking that the four dragons can always share the first
island but that not every layout works. Careless players check that nobody gets stuck and that saves still load. Twelve simulated
hours of dragon life check that every activity happens and that nobody wanders off the island.
`family.mjs` finds islands where twelve different creatures are content, for different sets of wishes.

## Art

The land, eggs, nests, clouds and island rock are described as maths in `tools/bake.c`. After changing it, run
`python3 tools/bake.py`, which rewrites `art/`. It needs gcc and Pillow and takes about three minutes.

Fonts: Grenze Gotisch and Alegreya Sans, under the Open Font License in `fonts/`.
