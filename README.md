# Hatchwild

A game about hatching mythical creatures and shaping a floating island for them to live on.
For phone and desktop browsers.

**Version 0.1, first hatch:** one egg, twelve kinds of land, four dragons. Love, combat and playing with a friend
come later: see [PLAN.md](PLAN.md).

## Play

    python3 -m http.server 8000

Then open http://localhost:8000. There is nothing to install or build. To play it on the web, open Settings, then
Pages, on GitHub and deploy from `main`.

## How it works

- **The land decides what hatches.** Shape the 9 tiles around an egg; the most common land there picks the dragon.
- **Shaping is free** and can be undone. Raise, lower, wet, dry, warm or cool a tile. The Book shows all twelve kinds.
- **Homes grow.** A dragon needs 4 tiles of its own land within 2 tiles of its nest, then 6, then 8.
- **Grown dragons change the land** within 3 tiles. Fire warms, frost cools, water calms, forest dampens.
  Move a nest and its effect goes with it.
- **Content dragons make Wonder,** which buys eggs and more land. Unhappy ones sulk until you fix their home.
- **Goal:** one of each dragon, all grown and content at the same time. It takes about half an hour, and the island
  carries on while you are away.

## Controls

| | Touch | Mouse and keyboard |
|---|---|---|
| Shape land | Choose a brush, then stroke | The same; keys 1 to 7 choose |
| Look around | Look, then drag; two fingers at any time | Look, then drag; arrows or WASD |
| Zoom | Pinch | Wheel |
| Undo | Undo button | Z |

## Test

    node test/play.mjs

Scripted players try every corner layout and hatching order, checking that the four dragons can always share the first
island but that not every layout works. Careless players check that nobody gets stuck and that saves still load.

Fonts: Grenze Gotisch and Alegreya Sans, under the Open Font License in `fonts/`.
