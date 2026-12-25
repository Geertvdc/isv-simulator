# Design Sprint environment pass

**Status:** in progress (second pass, started over). Level 5-2 (`design-sprint`, "Design Sprint"), the second level of Big Tech, gets a hand-built world. A first pass (branch `design-sprint-pass-1`, never merged) put a tidy autumn studio with forty small props here; the user wasn't happy with it and nothing of it is used, apart from the revolving-door hook.

|                      | High                                                  | Low |
| -------------------- | ----------------------------------------------------- | --- |
| Before               | ![](images/design-sprint-environment/before.webp)     |     |
| First pass (dropped) | ![](images/design-sprint-environment/first-pass.webp) |     |
| After                |                                                       |     |

| Critic's score | Before | Round 1 | Final |
| -------------- | ------ | ------- | ----- |
| out of 10      |        |         |       |

**Goal:** a stranger looks at the shot for two seconds and says "somebody built a whole office out of cardboard, and they're really working in it". Squint and there are cardboard-brown walls round a violet cutting mat, a pale sheet of paper on the left, and a paper-blue sky with a cardboard sun behind it.

Render only (`src/render/`): the sim, the map and the balance don't change.

## The story in two sentences

The design team got two weeks to rethink everything, and on the last day they presented a prototype: the whole new office, life-size, in cardboard and marker pen, sky and sun included. Everybody loved it, so it went straight to production, and now the engineers have to ship from it.

**The joke every developer knows: the prototype is in production.** Only the stations are real. The windows, the clock, the server rack and the fire extinguisher are drawn on the walls. The new logo is the marker-pen cardboard sign from Mom's garage, copied fifteen times bigger, dents and tape included.

## Walk through it

- **Where are we?** In the campus's old workshop. The set stands on its floor, like a film set in a studio. The sky is a roll of blue photo paper on two stands, pulled down behind the set and out over the floor. At its edge the paper simply ends and you see the workshop.
- **What holds it up?** Every flat has a timber brace and a sandbag at its back. The inside is drawn and finished; the outside, seen left and right, is bare board, tape and braces.
- **The floors:** the studio is where the office was drawn: one big sheet of drawing paper with the office's own floor plan on it. The hall is where it was cut out: a giant violet cutting mat with a printed grid and numbers along its edges.
- **The revolving door** is a cardboard drum with four flaps on a broom handle. `MAX 1` is written on it, because it is cardboard. That is why only one person fits.
- **The belt** is the one way the designs leave the studio: a cardboard chute with the rollers of the campus's old mail belt in it.
- **Design first, then code:** drawn on the left, built on the right, shipped at the front.
- **Pairing** needs two people at an island: its two seats are drawn on the mat.

## What the other levels do, and what this one must not repeat

| Level            | Its one image                        | So 5-2 doesn't                                                                  |
| ---------------- | ------------------------------------ | ------------------------------------------------------------------------------- |
| 1-1 The Garage   | a garage office stuck to Mom's house | show a street or a lawn; the sign comes back as a giant copy                    |
| 2-2 Demo Day     | a black stage under one LED wall     | look like a show: daylight, no truss, no audience, no screens                   |
| 4-3 The Reorg    | white partitions, moving boxes       | use plain moving boxes as filler: here board is cut, folded and drawn on        |
| 5-1 The Atrium   | an oak and a charcoal wing           | use real trees, real leaves or a real campus                                    |
| 5-3 Monorepo     | a light-mode and a dark-mode tower   | draw user interfaces: this is paper, scissors and pens                          |
| 5-4 Hackathon    | tents round a fire in a dark hall    | show the hall: the workshop is only a rim round the paper                       |
| Before this pass | brown wooden walls on a green lawn   | end up brown and green again: board shows its waves, floors are violet and pale |
| The first pass   | (none)                               | scatter small props, leaves and notes; tell the joke in small print             |

## Read it from the fixed front camera

18×10. The nook is the empty space between the studio and the hall, in front of the belt.

```text
###W###
#.....#  #BB##TT##
W..2..>>>C.......P
W.....#  #.KK....P
#.....#  #.......#
##*#C##  #....KK.#
I.1.......3......#
I..............4.X
##########.......#
         ###SS####
```

On the 1440×810 shot (three order cards, so 0–690 × 0–140 is hidden):

| Area                 | Rectangle           | What goes there                                                     |
| -------------------- | ------------------- | ------------------------------------------------------------------- |
| Behind the hall      | 700–1370 × 0–240    | **in full view:** the paper sky, the sun, the hills, the giant sign |
| Behind the studio    | 0–600 × 140–165     | almost nothing shows: flats' tops only                              |
| Studio               | 205–535 × 255–430   | drawing paper; whiteboards at the back and left                     |
| Studio's back wall   | 230–535 × 205–255   | the best wall for a drawing                                         |
| The door             | 235–320 × 380–490   | the centrepiece. Player 1 stands in front of it in the level shot   |
| The nook             | 595–720 × 335–485   | the original sign                                                   |
| Hallway              | 180–790 × 485–585   | cutting mat                                                         |
| Hallway's front wall | 80–720 × 585–645    | a long cap facing the camera: the best place for lettering          |
| Hall                 | 790–1290 × 290–640  | cutting mat, two islands                                            |
| Hall's front wall    | 1090–1375 × 640–705 | the plan                                                            |
| Left, right          | 0–90, 1300–1440     | backstage: braces, the paper's edge, the workshop                   |
| Front                | 135–1320 × 670–810  | the slab's edge as giant corrugated board; the delivery van's slot  |

## Big pieces

1. **The board.** Walls are continuous flats of corrugated cardboard: faces in kraft, caps showing the cut edge (two liners and the wave), taped corners. Whatever an office needs is drawn on them in marker, big and confident: a window with a view, a clock that says ten to five for ever, a server rack, a door that doesn't open.
2. **The two floors.** Violet cutting mat; pale drawing paper.
3. **The paper world** behind the hall: sky, sun, two or three layers of cut-out hills and campus buildings in poster paint, and over them the giant sign.
4. **The giant sign:** Mom's garage sign, `YOTTA` in shaky marker on a torn box flap, about 5 tiles wide, hung between timber posts with designers still hoisting one corner.
5. **The giant edge.** The slab under the level is a stack of corrugated board seen from its cut side, the wave as big as a hand.

**The centrepiece that moves** is the revolving door, and behind it the set's machinery: the sun travels over the hills during the round, cranked by a designer, from high afternoon to setting at 0:00.

### Colours

In `CRAFT` (`src/render/three/prototype/levels.ts`):

| What                 | Hex                    |
| -------------------- | ---------------------- |
| Board: face, cap     | `0xb98a5c`, `0x936a45` |
| Cutting mat, lines   | `0x463a72`, `0x7a6cae` |
| Drawing paper        | `0xb4ae9f`             |
| Paper sky            | `0x8dbcc6`             |
| Marker, YOTTA violet | `0x241b3a`, `0x8e6cf0` |

Poster paint outside (green, rust, yellow) stays muted. The stations are the only finished, saturated things.

**One pen, one pair of scissors:** every drawing, letter, cut-out and corrugated edge is made with `prototype/craft.ts` (`ink`, `write`, `cutout`, `corrugated`, `tape`), so it all looks made by the same hands.

### Light

A bright workshop afternoon: one warm key from the upper left as if from a big film lamp, crisp shadows that show the board's thickness, a clean pale fill. The sky paper is evenly lit. No haze, no motes in play. Mean luminance 100 to 115.

## Running gags

| Gag      | Where                                                                                                                 | Track              |
| -------- | --------------------------------------------------------------------------------------------------------------------- | ------------------ |
| Logo     | the original garage sign under a glass dome in the nook, with a rope round it; the giant copy over the hills          | Centrepiece, World |
| Segfault | the only real animal in the set, asleep in the only real cardboard box, on the hall's back wall between BB and TT     | Room               |
| Prod     | a small real cutting in a mug, beside a cut-out of itself five times bigger                                           | Room               |
| The plan | on the hall's front wall, in marker: `1 BUILD IT  2 ???  3 PROFIT`, with `BUILD IT` crossed out and `DRAW IT` over it | Room               |
| Moppy    | a cardboard cousin: a round box with a drawn-on face, pulled along on a string                                        | Centrepiece        |
| MONOLITH | not here                                                                                                              | —                  |

## Small gimmicks that move

1. The sun goes along its arc with the round's clock; its crank turns.
2. Two clouds slide on strings.
3. The revolving door turns when somebody goes through; its flag flips from `IN` to `BUSY`.
4. **When a ticket ships,** a flat cardboard van runs along a slot in front of the hatch and off to the right.
5. A bird on a stick bobs along behind the hills: under it you see the designer who holds it.
6. A designer paints the last cut-out tree; the brush goes up and down.
7. Cardboard Moppy is pulled along behind the wall.
8. Segfault breathes.

## Rules

The [skill's rules](../../.agents/skills/level-environment/references/rules.md) hold, plus:

- **It must read as cardboard, not wood.** Waves on every cut edge, tape on corners, flaps and folds, marker lines. No planks, no grain, no brown boxes with nothing drawn on them.
- **Lettering is rare and large:** the giant sign, `PROTOTYPE` struck through with `PRODUCTION` over it on the hallway's front wall, the plan, `MAX 1` on the door, `IDEAS` at the inbox, `SHIP IT` at the hatch. No others.
- **The floor carries the mat's grid and the plan drawing, nothing else.** No scraps, no loose notes.
- The designers wear kraft aprons over muted mustard, sage and rust jumpers, never black.

## Work split (round 1)

| Track           | Owns                                                                                                                                                                              |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Room**        | `rooms/cardboard.ts`, `rooms/cardboardRoom.ts` (+test), `roomModels/cardboard.ts`, `setDressing/cardboardWallTops.ts`, the `cardboard` and `cardboardFloors` rows in `look.ts`    |
| **Centrepiece** | `prototype/` (+tests) except `levels.ts` and `craft.ts`: the revolving door, the belt, the nook, the sun and its crank, clouds, bird, van, cardboard Moppy                        |
| **World**       | `scenes/designSprint.ts` (+test), `setDressing/designSprint.ts`: the sky paper, hills, buildings, trees, the giant sign, designers, backstage left and right, the ground in front |
| **Light**       | `atmosphere.ts` (+test), `stage.ts`, `WorldFx.ts`, `createLights` in `look.ts`                                                                                                    |

`prototype/levels.ts` and `prototype/craft.ts` are shared and frozen.

## Done when

- [ ] Squinting at the shot shows brown walls round a violet floor, a pale sheet on the left and a blue sky.
- [ ] The beat reads with no explanation: an office made of cardboard, in use.
- [ ] It reads as cardboard, not wood, and looks like no other level.
- [ ] The door says "one at a time" at a glance, and shows when it is taken.
- [ ] The running gags and the moving gimmicks are in place, findable, not distracting.
- [ ] Stations are the brightest and most saturated things on screen.
- [ ] Other levels unchanged.
- [ ] `npm run check` passes.
