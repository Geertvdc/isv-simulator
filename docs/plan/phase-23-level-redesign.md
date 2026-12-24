# Phase 23: Level redesign

**Status:** rolled out (2026-11-15). The 16 redrawn maps are the shipped maps in `maps/` (reorg levels with a `.phaseN.txt` per later layout), with every mechanic below built (layers A–F) and stars recalibrated with the bots. The draft folder, the `?draft=` loader and the draft tools (`sketch`, `level-report`, `draft-shots`, `sim --drafts`) are gone; the sections below keep the design record, and their tool commands and image links describe how the maps were made. Each level's entry links its shipped map and shows the shipped level in the game (**Shipped**, the same shots as [Levels](../game/levels.md), retaken 2026-11-16); the sketch and the draft render are the gate-1 record and can show an older layout (3-2's lift cars, for one, were walled in after it). Still open: the couch test with the real mechanics and the art pass for the new maps.

**Goal:** levels that differ in size and shape (small rooms, big halls, two rooms joined by a hallway where people bump into each other) and a layout play element per chapter, not only furniture placement. Today all 16 campaign maps are the same 14×10 rectangle (Big Tech 16×10) with furniture moved around. Every level must work from 1 to 4 players on one map.

## Confirmed decisions

- Redraw all 16 maps **in place**: same level ids, names, chapter order and what each chapter teaches. Saves keep their stars; star thresholds are retuned.
- **One signature layout gimmick per chapter**, Overcooked style. Per chapter: x-1 teaches the chapter's existing mechanic on a plain layout, x-2 introduces the layout gimmick, x-3 combines.
  - Garage: no new code; the founder's house (tiny garage, kitchen with serving hatch, hallway).
  - Startup: **Spills** (slippery wet-floor / cold-brew zones).
  - Scale-Up: **Lifts** (floors side by side linked by a lift on a cycle; stairwell as slow alternative).
  - Enterprise: **Reorgs** (partition walls and rolling desks shift on a telegraphed schedule).
  - Big Tech: no new code; gaps and belts on a campus with buildings, skybridges and an atrium.
- **One map per level for all player counts**; balance with spawns, station counts, alternative routes and the existing order-rate scaling.
- **Two human gates** before anything ships: (1) this design doc with ASCII maps and rendered images, (2) playable greybox maps in the real game.

## Design rules

Checked per map, partly by `npm run level-report`.

- **Variety:** sizes from ~10×7 to ~22×12; each chapter has a small, a medium and a large map; no two levels share an outline. The fixed auto-fit camera stays; the size cap is checked for readability at 1280×720 in gate 2.
- **Solo:** the full feature loop (inbox → keyboard → test → pipeline → ship) is walkable; P1 spawns near inbox and keyboards; no gimmick ever needs two players.
- **Four players:** at least 2 keyboards everywhere (3–4 on pairing and big levels), 2+ test benches and pipelines from chapter 2; teams split naturally because spawns 3 and 4 sit in the second room.
- **Bumping by design:** every map has one intentional chokepoint (1-wide door or short hallway) where flows cross, plus a second route (longer walk, throw, belt or lift) so 4 players never deadlock. Long 1-wide corridors only with a bypass.
- **Camera:** no tall wall hides a station or a player (interior walls with room behind are already cut down).
- **Bots** can play every level (bot star test, `npm run sim`), so new mechanics need bot support.

## Level concepts

The sketches below turn these into ASCII maps; the concepts may still change in review.

| #   | Level (id)                              | Size (approx) | Shape and rooms                                                                                                                                     | Gimmick in play                | 1p / 4p notes                             |
| --- | --------------------------------------- | ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ | ----------------------------------------- |
| 1-1 | The Garage (`garage`)                   | 10×7 small    | One single-car garage, roll-up door is the ship hatch, workbench counters                                                                           | none (tutorial)                | Short solo loop; 4p crowding is the joke  |
| 1-2 | Open Plan Office (`open-plan`)          | 16×9 medium   | First rented office: open room split by a desk-row divider with one gap and a review island; throw over it                                          | rooms, throwing                | Walk-around exists for solo               |
| 1-3 | Down the Hall (`scale-up`)              | 20×9 large    | Two rooms joined by a long hallway (2 wide, 1-wide doors at both ends); review room at the far end                                                  | hallway bumping                | Spawns 3/4 in far room                    |
| 2-1 | Seed Round (`seed-round`)               | 15×10 medium  | Coworking loft, L-shaped, desk island in the middle, incidents                                                                                      | none new                       | Two pipelines                             |
| 2-2 | Demo Day (`demo-day`)                   | 18×10 large   | Coworking floor + stage hall; a spilled-kombucha lane between them; counter wall with a gap                                                         | **Spills intro**               | Dry detour exists                         |
| 2-3 | On Call (`on-call`)                     | 18×11 large   | Night shift: ring corridor round a server room, freshly mopped (wet) corridor sections; two ways round                                              | Spills + long walks            | Ring gives 4p two directions              |
| 3-1 | Middle Management (`middle-management`) | 18×11 large   | Biggest single open floor so far, wide aisles, one manager                                                                                          | none new                       | Room for 4                                |
| 3-2 | Hypergrowth (`hypergrowth`)             | 21×10 large   | Two floors side by side (islands): ground (inbox, ship, pipelines) and first (keyboards, tests), one lift + a long 1-wide stairwell; manager rides  | **Lifts intro**                | Solo waits for the lift or takes stairs   |
| 3-3 | Hot Desking (`hot-desking`)             | 22×12 large   | Three floors (meeting room, test lab, hot desks), one lift with three stops and no stairs, two managers, reviews                                    | Lifts + managers               | Lift holds 3; test lab stop in the middle |
| 4-1 | Back to Back (`back-to-back`)           | 21×12 large   | HQ: a corridor with two offices and two glass meeting rooms off it (walls and doors); back-to-back meetings alternate rooms                         | meeting doors, named rooms     | Corridor 2 wide, every door has a twin    |
| 4-2 | Synergy (`synergy`)                     | 20×10 large   | Boardroom between dev and ops, up a back corridor; its walls fold away on a schedule into one big hall, then close again                            | **Reorg intro** (folding room) | Always one open route                     |
| 4-3 | The Reorg (`the-reorg`)                 | 22×12 large   | Three floor plans round a fixed boardroom (Silos, Open Plan, Matrix): walls, doors and desks move; a turnstile lobby flips direction; everything on | Reorgs, turnstiles, finale     | Telegraphed 3 s ahead                     |
| 5-1 | The Atrium (`the-atrium`)               | 20×11 large   | Two buildings across an atrium, a 1-wide skybridge, belt bridges                                                                                    | gaps, belts                    | Skybridge + walk-round for solo           |
| 5-2 | Design Sprint (`design-sprint`)         | 18×10 medium  | Small cosy design studio (whiteboards) joined by a hallway to a big engineering hall built for pairing                                              | design, pairing                | Studio fits 2                             |
| 5-3 | Monorepo (`monorepo`)                   | 22×10 large   | FE building and BE building with the merge "integration room" between them, reached by two corridors; belt across                                   | merge, gaps, belts             | Teams split FE/BE                         |
| 5-4 | Hackathon (`hackathon`)                 | 22×12 large   | Big hall with a belt loop + side rooms; everything at once (optionally one partition shift as a callback)                                           | everything                     | Many routes                               |

## Gimmick specs

Each is built later with a lab level, tests, 3D, bots and an intro card.

- **Spills** (`_` wet floor): per-tile traction multiplier on accel/decel in `movement.ts` (tunables in `balance.ts`); players slide and overshoot; prediction uses the same rule. 3D: glossy puddle and a wet-floor sign. Bots: path cost, no special logic.
- **Lifts** (`L` cabin tiles, paired by id/order): plain-data lift state in `GameState` (which floor, doors open/closed, timer); players (and what they carry) standing in the cabin when it departs arrive on the paired cabin; capacity by cabin size; the manager can ride. 3D: glass cabin, doors, floor indicator. Bots: the path graph gets lift edges with an expected wait. Tests: cycle timing, carry, capacity, push-out, determinism.
- **Reorgs** (`=` partition, rolling counter marks and a phase schedule in the level settings): `GameState` holds the current layout phase; `getTile` reads the live tile; a shift is telegraphed (stripes and a countdown) then applied; players inside a closing tile are pushed out; tickets on rolling desks move with them; stations never move. 3D: sliding partitions, rolling desks. Bots: replan on a shift. Tests: schedule, push-out, ticket carry, determinism, reachability in every phase.
- Online: protocol version bump (new tiles and state); `verify:prediction` covers spills and lifts.

## Tools

Draft maps live in [`maps/drafts/`](../../maps/drafts/README.md), one `<level-id>.txt` per level, in the normal map format plus the future chars `_` (wet floor), `L` (lift cabin) and `=` (partition). Until those mechanics exist the tools read `_` and `L` as floor and `=` as wall. Only dev builds load drafts, with `?draft=` (below); production builds leave them out.

```sh
npm run sketch -- <level-id>         # current and draft side by side -> docs/plan/images/level-redesign/<level-id>.svg
npm run sketch -- --drafts           # every level with a draft
npm run sketch -- --all              # every campaign level
npm run level-report -- <level-id>   # numbers for the current map and its draft
npm run level-report -- --all --table  # the markdown table below
npm run level-report -- --drafts --table
npm run draft-shots -- <level-id>... # draft in the real 3D game -> docs/plan/images/level-redesign/<level-id>-3d.webp
npm run draft-shots -- --drafts      # every level with a draft
npm run sim -- --drafts [runs=5] [firstSeed=1] [--level=<id>] [--bots=1,2,3,4]  # bots on every draft vs its current map
npm run dev                          # then open /?draft=<level-id>[&phase=N] to play a draft
```

The sketch draws every tile type in its own color with a legend, spawns 1–4 numbered in the player colors, belts with arrows, gaps hatched and the void left empty; future chars get their own look (wet floor glossy blue, lift a boxed `L`, partition a dashed wall). Both maps are drawn at the same scale, so sizes compare at a glance.

**Greybox loader (gate 2a).** In a dev build (`npm run dev`), `/?draft=<level-id>` plays `maps/drafts/<level-id>.txt` in the real 3D game with that level's current settings (duration, order schedule, stars, reviews, incidents, meetings, managers, look) and the stand-ins above for future chars; `&phase=N` plays reorg phase N (`<level-id>.phaseN.txt`) for the whole round. It opens straight in the lobby: join, start, play; nothing is saved and there's no online play. A bad id or a missing phase warns in the console and boots the normal game. `src/render/scene/draftLevel.ts` loads the draft (`main.ts` imports it behind `import.meta.env.DEV`, so production builds have neither the loader nor the drafts); the pure parts (`draftRequest`, `draftLevel`, the future chars) are in `src/sim/draftMap.ts`. With `?scene=level-<id>&draft=<id>` the level's screenshot scene shows the draft instead.

`draft-shots` renders a draft in the actual game: it starts vite in this checkout on a free port and runs `scripts/screenshots.ts` for the level's scene with `--query=draft=<id>[&phase=N]`, so uncommitted draft edits render too. Runs share Chrome's debug port, so parallel runs wait on a lock (`/tmp/isv-draft-shots.lock`).

`npm run sim -- --drafts` plays every draft (each reorg phase for the whole round) and its current map with the same seeds and settings, for 1 to 4 bots, and prints a markdown table: average score, the change against the current map, stars, tickets shipped and a verdict: `ok`, `low` (under half the current map's average), `stuck n/N` (runs that shipped nothing) or `error` (the sim threw). Bots don't know the future mechanics, so the numbers are for stand-in maps; the stars are still the current thresholds.

Reorg levels have one draft per layout phase: `<level-id>.txt` is phase 1 and `<level-id>.phase2.txt`, `<level-id>.phase3.txt` are the later layouts, with `D` for a rolling desk (read as a counter). The sketch draws a panel per phase, the report prints a row per phase and checks that phases only differ in `=`, `D`, `d` and floor (same size, same stations, same number of desks), and `draft-shots` renders each later phase to `<level-id>-phaseN-3d.webp`. Enterprise also drafts with `d` (meeting door) and `+` (badge turnstile), both read as floor; the sketch footnote lists the stand-in of every future char a map uses.

The report, per map (pure logic in `scripts/mapTools/`, tested):

- **Size** and **floor** (walkable tiles; spawns, manager starts and meeting tiles count as floor).
- **Stations:** tiles per type by map char (`I2` is a 2-tile inbox or two inboxes: two players can use it at once).
- **Solo run:** steps from spawn 1 to the inbox, a keyboard, a test bench, a pipeline and the ship, on the shortest route.
- **Loop:** steps of the shortest round trip inbox → keyboard → test bench → pipeline → ship → back to the same inbox tile: what a solo player walks per feature.
- **Chokepoints** (grid `x,y` from the top-left, 0-based): `cut` is a 1-wide floor tile (or a run of them) whose blocking splits spawns and stations apart; `detour +N` is a 1-wide spot whose blocking makes the loop N steps longer (at least 4 steps and 25%). A standing player is a blocker, so these are where players bump.
- **Reachable:** whether every station can be walked up to from every spawn (throws and belts don't count); otherwise `not <char> x,y` per station.

## Current state (baseline)

`npm run level-report -- --all --table` on the current maps:

| Level                 | Size  | Floor | Stations                   | Solo run | Loop | Chokepoints                                                      | Reachable |
| --------------------- | ----- | ----- | -------------------------- | -------- | ---- | ---------------------------------------------------------------- | --------- |
| 1-1 The Garage        | 14×10 | 85    | I1 B1 K2 T2 P1 S1 X1       | 24       | 32   | none                                                             | all       |
| 1-2 Open Plan Office  | 14×10 | 89    | I2 B1 K2 T2 R1 P2 S2 X1    | 37       | 50   | cut 6,8                                                          | all       |
| 1-3 Down the Hall     | 14×10 | 81    | I2 B1 K2 T2 R1 P2 S2 X1    | 16       | 28   | none                                                             | all       |
| 2-1 Seed Round        | 14×10 | 76    | I2 B2 K4 T2 P2 S4 X1       | 23       | 30   | none                                                             | all       |
| 2-2 Demo Day          | 14×10 | 85    | I2 B2 K4 T2 R1 P2 S4 X1    | 37       | 52   | none                                                             | all       |
| 2-3 On Call           | 14×10 | 71    | I2 B1 K2 T2 R1 P2 S2 X1    | 28       | 42   | detour 2,1 +38; detour 1,2–1,3 (2) +38; detour 12,2–12,6 (5) +22 | all       |
| 3-1 Middle Management | 14×10 | 74    | I2 B2 K2 T2 P2 S4 X1       | 26       | 32   | none                                                             | all       |
| 3-2 Hypergrowth       | 14×10 | 72    | I2 B2 K2 T2 P2 S4 X1       | 26       | 38   | none                                                             | all       |
| 3-3 Hot Desking       | 14×10 | 76    | I2 B2 K4 T2 R2 P2 S2 X1    | 23       | 34   | none                                                             | all       |
| 4-1 Back to Back      | 14×10 | 74    | I2 B2 K2 T2 P2 S2 X1       | 32       | 38   | none                                                             | all       |
| 4-2 Synergy           | 14×10 | 82    | I2 B2 K2 T2 P2 S4 X1       | 23       | 36   | none                                                             | all       |
| 4-3 The Reorg         | 14×10 | 82    | I2 B2 K4 T2 R2 P2 S2 X1    | 22       | 32   | none                                                             | all       |
| 5-1 The Atrium        | 16×10 | 85    | I2 B2 K2 T3 P2 S2 X1       | 44       | 52   | cut 6,8–8,8 (3)                                                  | all       |
| 5-2 Design Sprint     | 16×10 | 80    | I2 B1 K4 T2 P2 S2 X1 W4    | 28       | 38   | none                                                             | all       |
| 5-3 Monorepo          | 16×10 | 92    | I2 B1 K6 T3 P2 S2 X1 G1    | 28       | 36   | none                                                             | all       |
| 5-4 Hackathon         | 16×10 | 69    | I2 B2 K4 T4 P2 S2 X1 W2 G1 | 27       | 36   | detour 6,8 +16; detour 9,8–10,8 (2) +16                          | all       |

What it shows: every level is the same 14×10 (Big Tech 16×10) box with 69–92 floor tiles, and a solo loop of 28–52 steps. Twelve of sixteen levels have no chokepoint at all; the four that do have them by accident of furniture (the one gap in Open Plan's divider, On Call's 1-wide side corridors, the walkway under the Atrium, the strip under Hackathon's belt loop). The redesign aims for clearly different sizes and one intended chokepoint with a bypass per map.

## Levels

Each level gets: the draft map, the sketch (current left, draft right), its report row, the intent, and solo and 4-player notes. Gate 1 review comments go under each level.

### Chapter 1: Garage

Layout gimmick: no new code: the founder's house (rooms, serving hatch, hallway). Sketches: [garage](images/level-redesign/garage.svg), [open-plan](images/level-redesign/open-plan.svg), [scale-up](images/level-redesign/scale-up.svg). Draft renders (greybox): [garage](images/level-redesign/garage-3d.webp), [open-plan](images/level-redesign/open-plan-3d.webp), [scale-up](images/level-redesign/scale-up-3d.webp).

#### 1-1 The Garage (`garage`)

**Concept:** 10×7 small. One single-car garage, roll-up door is the ship hatch, workbench counters. Gimmick: none (tutorial). 1p / 4p: Short solo loop; 4p crowding is the joke.

- **Map** (drafted here, now shipped): [`maps/level-01-garage.txt`](../../maps/level-01-garage.txt)

  ```text
  ##BI#KK#
  #......#
  #..1...###
  X......2T#
  #..CCC...T
  #.3...4..P
  ###SS#####
  ```

- **Shipped:** ![1-1 The Garage as shipped, in the game](../game/images/levels/garage.webp)
- **Sketch:** ![1-1 The Garage, current left, draft right](images/level-redesign/garage.svg)
- **Draft render** (greybox at gate 1, before the mechanics and art were built): ![1-1 The Garage draft in the game](images/level-redesign/garage-3d.webp)
- **Report:**

  | Level                    | Size  | Floor | Stations             | Solo run | Loop | Chokepoints           | Reachable |
  | ------------------------ | ----- | ----- | -------------------- | -------- | ---- | --------------------- | --------- |
  | 1-1 The Garage (current) | 14×10 | 85    | I1 B1 K2 T2 P1 S1 X1 | 24       | 32   | none                  | all       |
  | 1-1 The Garage (draft)   | 10×7  | 32    | I1 B1 K2 T2 P1 S2 X1 | 14       | 20   | detour 4,5–5,5 (2) +6 | all       |

- **Intent:** the smallest map in the game: a single-car garage, L-shaped because the house's utility room takes the back-right corner. The tutorial stations sit in a row on the back wall (bug queue, inbox, two keyboards), tests and the one pipeline step down the right side, and the roll-up door at the front is a 2-wide ship hatch, right in front of the camera. A workbench (3 counters) stands in the middle where the car would be. Players bump in the 1-wide strip between the workbench and the roll-up door (4,5–5,5): everyone who ships squeezes through there.
- **Solo:** spawn 1 stands under the inbox and keyboards: 14 steps to grab, code, test, deploy and ship the first ticket; a loop is 20 steps (current 32). Inbox → keyboard → test bench → pipeline → ship is one lap round the workbench, so the tutorial hints (inbox, keyboard, ship) are all on screen edges the player faces.
- **4 players:** 32 floor tiles for four people (current 85): crowding is the joke. Spawns: 1 under the inbox, 2 at the test benches, 3 and 4 either side of the roll-up door. The only chokepoint is the strip in front of the roll-up door; the bypass is the 2-wide lane behind the workbench, and the workbench takes tickets for hand-offs. One pipeline for everyone stays (as today), so the queue there is the other bump.
- **Review:** approved at gate 1 (2026-10-31)

#### 1-2 Open Plan Office (`open-plan`)

**Concept:** 16×9 medium. First rented office: open room split by a desk-row divider with one gap and a review island; throw over it. Gimmick: rooms, throwing. 1p / 4p: Walk-around exists for solo.

- **Map** (drafted here, now shipped): [`maps/level-02-open-plan.txt`](../../maps/level-02-open-plan.txt)

  ```text
  ##KK##B##TT#
  #..........#
  #..........#####
  X......R.......#
  #.1....R...2...P
  #......C.......P
  #...3..C...4...#
  #..............#
  ####II###SS#####
  ```

- **Shipped:** ![1-2 Open Plan Office as shipped, in the game](../game/images/levels/open-plan.webp)
- **Sketch:** ![1-2 Open Plan Office, current left, draft right](images/level-redesign/open-plan.svg)
- **Draft render** (greybox at gate 1, before the mechanics and art were built): ![1-2 Open Plan Office draft in the game](images/level-redesign/open-plan-3d.webp)
- **Report:**

  | Level                          | Size  | Floor | Stations                | Solo run | Loop | Chokepoints    | Reachable |
  | ------------------------------ | ----- | ----- | ----------------------- | -------- | ---- | -------------- | --------- |
  | 1-2 Open Plan Office (current) | 14×10 | 89    | I2 B1 K2 T2 R1 P2 S2 X1 | 37       | 50   | cut 6,8        | all       |
  | 1-2 Open Plan Office (draft)   | 16×9  | 86    | I2 B1 K2 T2 R2 P2 S2 X1 | 33       | 34   | detour 7,7 +10 | all       |

- **Intent:** the first rented office: one open floor with a stepped outline (the landlord's storage takes the top-right corner). A desk-row divider (column 7) splits it into a code side (left: keyboards, inbox, bug queue, bin) and a ship side (right: test benches, pipelines, ship). The divider is two review desks (7,3–7,4) and two counters (7,5–7,6): a review is done across the desk, one player on each side, and coded tickets are thrown or put over the counters. The divider leaves a 2-wide aisle along the back wall (the walk-around) and one 1-wide gap at the front (7,7), between inbox and ship. The work goes round clockwise: inbox (front left) → keyboards (back left) → over the back aisle → test benches (back right) → pipelines (right wall) → ship (front right) → back through the gap. Players bump in the gap.
- **Solo:** spawn 1 between the keyboards and the inbox; the full lap is 34 steps (current 50), the first ticket 33. Solo uses the gap on the way back; with it blocked the lap goes round the back aisle (+10). No order needs a review solo, so the review desks are only a counter.
- **4 players:** spawns 1 and 3 on the code side, 2 and 4 on the ship side, so the team splits along the divider: the left pair takes tickets and codes, then puts them on the divider counters; the right pair tests, deploys and ships. Reviews pull one player from each side to the review desks. Players walking back to the inbox meet the ones going to the ship in the gap; the back aisle is the 2-wide bypass and the counters are the throw-over.
- **Review:** approved at gate 1 (2026-10-31)

#### 1-3 Down the Hall (`scale-up`)

**Concept:** 20×9 large. Two rooms joined by a long hallway (2 wide, 1-wide doors at both ends); review room at the far end. Gimmick: hallway bumping. 1p / 4p: Spawns 3/4 in far room.

- **Map** (drafted here, now shipped): [`maps/level-03-scale-up.txt`](../../maps/level-03-scale-up.txt)

  ```text
  ##II#KK##
  #.......#     ######
  B.1.....#######..3.K
  #.............C....K
  T.......C.......RR.#
  T..CC.2.#######..4.#
  X.......P     #....#
  #.......P     ######
  ###SS####
  ```

- **Shipped:** ![1-3 Down the Hall as shipped, in the game](../game/images/levels/scale-up.webp)
- **Sketch:** ![1-3 Down the Hall, current left, draft right](images/level-redesign/scale-up.svg)
- **Draft render** (greybox at gate 1, before the mechanics and art were built): ![1-3 Down the Hall draft in the game](images/level-redesign/scale-up-3d.webp)
- **Report:**

  | Level                       | Size  | Floor | Stations                | Solo run | Loop | Chokepoints       | Reachable |
  | --------------------------- | ----- | ----- | ----------------------- | -------- | ---- | ----------------- | --------- |
  | 1-3 Down the Hall (current) | 14×10 | 81    | I2 B1 K2 T2 R1 P2 S2 X1 | 16       | 28   | none              | all       |
  | 1-3 Down the Hall (draft)   | 20×9  | 77    | I2 B1 K4 T2 R2 P2 S2 X1 | 23       | 30   | cut 8,3; cut 14,4 | all       |

- **Intent:** the founder's house: a big main room (left, 9×9) and a small review room (right, 6×7) joined by a 5-long, 2-wide hallway. Each end has a 1-wide door (8,3 and 14,4), set diagonally so people going opposite ways cross in the hall, and a serving-hatch counter next to it (8,4 and 14,3) to pass tickets through the wall when the door is jammed. The main room has the whole feature line (inbox, keyboards, bug queue, test benches, pipelines, ship); the review room has a 2-tile review table in the middle (16–17,4, room on all sides for a pair) and two more keyboards on its back wall. Half the features need a review, so with two or more players tickets go down the hall and come back to be tested and shipped. Players bump in the doors and the hallway.
- **Solo:** never needs the hallway: solo has no reviews, and the main room holds the full lap of 30 steps (current 28; first ticket 23). The far keyboards are optional.
- **4 players:** spawns 1 and 2 in the main room, 3 and 4 in the review room. The main-room pair takes tickets and runs test, deploy and ship; the review-room pair codes and reviews. Tickets go down the hall fresh and come back reviewed, so the hall has traffic both ways. The two doors are the only cuts in the map (the report's `cut 8,3; cut 14,4`), which the concept asks for; none is on the solo lap. The bypass is for tickets, not people: the hatch next to each door. Two players need the review room at once, so with 2 players both walk the hall for every review; the main room keeps its own keyboards so the hall is never needed just to code. For review: if the doors jam too much in greybox, the far door can become 2-wide.
- **Review:** approved at gate 1 (2026-10-31)

### Chapter 2: Startup

Layout gimmick: **Spills** (`_` wet floor: players slide and overshoot). From 2-2 on, the spills move: a **leaky tap** (`o`) floods a **spill zone** (`%`) during the round, and in 2-3 a **mop robot** drives a loop (`r`) and leaves a wet trail. 2-1 has no spills: it teaches incidents in a new building shape. Sketches: [seed-round](images/level-redesign/seed-round.svg), [demo-day](images/level-redesign/demo-day.svg), [on-call](images/level-redesign/on-call.svg). Draft renders (greybox): [seed-round](images/level-redesign/seed-round-3d.webp), [demo-day](images/level-redesign/demo-day-3d.webp), [on-call](images/level-redesign/on-call-3d.webp).

The sketches draw wet tiles glossy blue, the spill zone as light blue with a dashed ring, the tap as a brown `o` block and the robot route as a ringed dot. The 3D renders use stand-ins until these are built: wet floor, spill zone and robot route show as plain floor, and the tap shows as a counter. Each level below says where they are. The report reads `_`, `%` and `r` as floor, so its numbers are for walking dry. Each level that has a spill zone also gets a "flooded" report row, with `%` read as wall: the routes if nobody wants to cross the wet floor.

#### New mechanics (Startup)

- **Leaky tap + spill zone** (`o` + `%`, first in 2-2). The tap is a solid tile, like a station. The `%` tiles round it are dry floor that the tap can flood.
  - **Behaviour:** on a timer (level setting, about every 40 s), the tap starts leaking. The zone floods ring by ring outward from the tap (about one ring every 2 s, by path distance through `%` tiles) until every `%` tile is wet, and stays wet while the tap leaks. Any player can fix it: hold work at the tap for about 2 s, like a station. The flood stops, and the tiles dry back ring by ring from the outside (about 8 s for the zone). Then the timer starts again. Wet tiles behave exactly like `_`.
  - **Telegraphing:** the tap drips and wobbles about 5 s before a leak, with a small "drip" sound. While it leaks, it shows a jet and a progress ring for the fix, like a station. Wet tiles get the same glossy puddle look as `_`; drying tiles fade.
  - **Reuses:** station hold-work (the fix), incident-style timers in the level settings, spill traction (`_`). New: per-tile wet state in `GameState` (a plain list of tile indexes with a timer), and `getTraction` reads it.
  - **Solo:** never forced through the zone: every level with a zone has a dry route round it (longer), and the tap is reachable from dry floor, so one player can fix it on the way past.
  - **4 players:** someone has to decide: babysit the tap, re-route the team, or slide through and accept the bumps. "Who's on the tap?!" is the shout.
  - **Bots:** wet tiles get a path cost (as `_`). Bots fix the tap only when idle or when it blocks their path.
  - **Stand-in:** `o` = counter `C` (the 3D render shows a counter), `%` = floor.
- **Mop robot** (`r` route, first in 2-3). An office cleaning robot drives a fixed loop in the night shift.
  - **Behaviour:** the `r` tiles form one closed loop, each with exactly two `r` neighbours. The robot starts at a set tile and drives the loop in one direction (level setting), a bit slower than a player walks. Every tile it passes stays wet for about 6 s, so a wet trail follows it round. It shoves players in its way (the manager shove: `MANAGER_SHOVE_SPEED` and the bump cooldown in `balance.ts`), and a dash into it stops dead, as with the manager. It never stops for anyone.
  - **Telegraphing:** a blinking orange light, a beam on the floor 2 tiles ahead and a shiny trail that fades.
  - **Reuses:** manager movement on fixed tiles (no pathfinding) and its shove, spill traction for the trail.
  - **Solo:** the robot is an obstacle with a timetable: wait a second or go the other way round. It never blocks a station: every station on the route also has an access tile off it.
  - **4 players:** the trail moves, so "which way round is dry" keeps changing and the team has to call it.
  - **Bots:** treat the robot like a manager (moving obstacle) and its trail like `_`.
  - **Stand-in:** `r` = floor.

#### 2-1 Seed Round (`seed-round`)

**Concept:** 15×11 medium. Coworking loft in a U round the building's stairwell, with the founders' office and the server closet as real rooms in the two arms. Gimmick: none new (incidents). 1p / 4p: Two pipelines, two ways round the pod.

- **Map** (drafted here, now shipped): [`maps/level-04-seed-round.txt`](../../maps/level-04-seed-round.txt)

  ```text
  ###############
  #.............#
  #..2..KK......S
  X.....KK...3..S
  #.............#
  #.##.##TT#....#
  #..1.#   #.##.#
  I....#   #....#
  I....#   #....P
  #..C.#   #..4.P
  ######   ##BB##
  ```

- **Shipped:** ![2-1 Seed Round as shipped, in the game](../game/images/levels/seed-round.webp)
- **Sketch:** ![2-1 Seed Round, current left, draft right](images/level-redesign/seed-round.svg)
- **Draft render** (greybox at gate 1, before the mechanics and art were built): ![2-1 Seed Round draft in the game](images/level-redesign/seed-round-3d.webp)
- **Report:**

  | Level                    | Size  | Floor | Stations             | Solo run | Loop | Chokepoints            | Reachable |
  | ------------------------ | ----- | ----- | -------------------- | -------- | ---- | ---------------------- | --------- |
  | 2-1 Seed Round (current) | 14×10 | 76    | I2 B2 K4 T2 P2 S4 X1 | 23       | 30   | none                   | all       |
  | 2-1 Seed Round (draft)   | 15×11 | 83    | I2 B2 K4 T2 P2 S2 X1 | 27       | 40   | detour 6,4–7,4 (2) +10 | all       |

- **Intent:** a loft in a U. The stairwell (cols 6–8, rows 6–10) is a hole in the middle of the front; its balustrade carries the two test benches (7–8,5), facing the back. The back of the U is the open loft (rows 1–4): a desk pod of four keyboards in a 2×2 block (6–7,2–3) in the middle, the ship on the right wall (14,2–3), the bin on the left (0,3). The two arms are **real rooms** with walls and two 1-wide doors each:
  - **Founders' office** (left arm, cols 1–4, rows 6–9): the inbox (0,7–8) is on its wall and the founders' desk (counter, 3,9) stands in it. Doors at (1,5) and (4,5). Every ticket starts here.
  - **Server closet** (right arm, cols 10–13, rows 7–9): both pipelines (14,8–9) and the bug queue (11–12,10) are in here, so every deploy and every incident starts in the closet. Doors at (10,6) and (13,6).

  The work goes round the pod: office → pod → tests at the balustrade → closet → ship → office. Incidents skip the tests: closet (bug) → pod → closet (deploy) → ship. The strip between the pod and the tests (6–7,4) is where code goes down and players come back: flows cross there. The bypass is round the back of the pod (+10, the report's `detour 6,4–7,4`).

- **Solo:** spawn 1 in the office next to the inbox. First ship 27 steps, a loop is 40 (current 30). The loop is longer because the office and the closet are rooms with doors, not open corners. Every room has two doors, so solo never queues on a door.
- **4 players:** spawn 1 in the office, 2 and 3 in the loft (left and right of the pod), 4 in the closet. A natural split: one on the inbox and the founders' desk, two at the pod, one in the closet on tests, deploys and bugs. The pod has room for four on all sides. Players bump in the strip in front of the tests and in the room doors. Two pipelines, so the closet never queues on one.
- **Review:** approved at gate 1 (2026-11-01, iteration 2)

#### 2-2 Demo Day (`demo-day`)

**Concept:** 19×11 large. Coworking room, a foyer with a leaking kombucha tap, and a hall with the stage behind it; the ship is the demo screen on the stage. Gimmick: **Spills intro + leaky tap** (new). 1p / 4p: Dry route over the stage always exists.

- **Map** (drafted here, now shipped): [`maps/level-05-demo-day.txt`](../../maps/level-05-demo-day.txt)

  ```text
        #######SS####
        #...........#
  ##BBKK#...#.......#
  #.1.......####..###
  #.....#_o_#.......#
  I.....#%_%#..RR...#
  I.KK..#%%%#.......P
  #.....%%%%.....3..P
  #.2...#%%%#....4..#
  ###X###%%%#....CC.#
        ######TT#####
  ```

- **Shipped:** ![2-2 Demo Day as shipped, in the game](../game/images/levels/demo-day.webp)
- **Sketch:** ![2-2 Demo Day, current left, draft right](images/level-redesign/demo-day.svg)
- **Draft render** (greybox at gate 1, before the mechanics and art were built): ![2-2 Demo Day draft in the game](images/level-redesign/demo-day-3d.webp)
- **Report:**

  | Level                            | Size  | Floor | Stations                | Solo run | Loop | Chokepoints       | Reachable |
  | -------------------------------- | ----- | ----- | ----------------------- | -------- | ---- | ----------------- | --------- |
  | 2-2 Demo Day (current)           | 14×10 | 85    | I2 B2 K4 T2 R1 P2 S4 X1 | 37       | 52   | none              | all       |
  | 2-2 Demo Day (draft)             | 19×11 | 112   | I2 B2 K4 T2 R2 P2 S2 X1 | 34       | 48   | detour 10,7 +12   | all       |
  | 2-2 Demo Day (draft, zone flood) | 19×11 | 97    | I2 B2 K4 T2 R2 P2 S2 X1 | 46       | 60   | cut 10,1; cut 6,3 | all       |

- **Intent:** three rooms in a row, all with walls and doors:
  - **Coworking** (left, cols 1–5, rows 3–8): inbox (0,5–6), bug queue and two keyboards on the back wall (2–5,2), two more keyboards as an island (2–3,6), bin (3,9). Two doors to the foyer: the back door (6,3), dry, and the front door (6,7), in the spill zone.
  - **Foyer** (cols 7–9, rows 1–9) with the kombucha bar: the **leaky tap** (8,4), three puddles that are always wet (`_` at 7,4, 9,4 and 8,5) and the **spill zone** (`%`) over the whole front of the foyer (rows 5–9 plus the coworking front door at 6,7: 15 tiles). The top of the foyer (rows 1–3) stays dry, and the tap can be fixed from there (8,3).
  - **Hall** (cols 11–17, rows 4–9): one 1-wide main door from the foyer (10,7), review table (13–14,5), pipelines (18,6–7), test benches on the front wall (12–13,10), a demo table to park tickets (15–16,9).
  - **Stage** (cols 11–17, rows 1–2), behind the hall: the ship is the demo screen on its back wall (13–14,0). Way in from the hall: steps (14–15,3). Way in from the foyer: a narrow **backstage door** (10,1).

  The short lap goes coworking → front door → foyer → main door → tests → pipelines → steps → ship → backstage door → foyer top → back door → inbox. When the tap is dry, the front of the foyer is the fast way to the hall (and the puddles by the tap already make it slippery). When it leaks, the front floods: the front door and the main door are only reachable over wet floor. The team then either slides through (fast, bumpy), fixes the tap (someone runs to 8,3) or goes the dry way: back door → backstage door → stage → steps → hall. That dry way is the "zone flood" row: loop 60 instead of 48, and both the backstage door and the back door become cuts, with outbound tickets and returning players squeezing through the same 1-wide backstage door. The chokepoint when dry is the main door (detour +12 over the stage).

- **Solo:** spawn 1 next to the back keyboards. First ship 34 steps, loop 48 (current 52), 60 on the dry way when the foyer floods. Solo is never forced onto wet floor, and the tap is on the dry return route (backstage → foyer top), so fixing it costs one stop.
- **4 players:** spawns 1 and 2 in coworking, 3 and 4 in the hall. The coworking pair codes; the hall pair reviews, tests, deploys and ships. When the tap leaks, someone has to call it: one runs to the tap while the others re-route over the stage, or everyone slides. The backstage door is where the outbound and return flows meet when the foyer is wet.
- **Review:** approved at gate 1 (2026-11-01, iteration 2)

#### 2-3 On Call (`on-call`)

**Concept:** 18×12 large. Night shift: an H of two rooms joined by two corridors round an enclosed server room, and a mop robot driving the ring. Gimmick: **Mop robot** (new). 1p / 4p: Ring gives two ways round; the robot decides which is dry.

- **Map** (drafted here, now shipped): [`maps/level-06-on-call.txt`](../../maps/level-06-on-call.txt)

  ```text
  #BBKK#      ##TT##
  #....########....#
  I.1.rrrrrrrrrr...#
  I...r.......#r...#
  #...r###.####r...#
  #.KKr#P....##r...#
  #.2.r##....P#rRR.#
  #...r####.###r...#
  X...r........r.3.#
  #...rrrrrrrrrr.4.#
  #....########....#
  ##SS##      ######
  ```

- **Shipped:** ![2-3 On Call as shipped, in the game](../game/images/levels/on-call.webp)
- **Sketch:** ![2-3 On Call, current left, draft right](images/level-redesign/on-call.svg)
- **Draft render** (greybox at gate 1, before the mechanics and art were built): ![2-3 On Call draft in the game](images/level-redesign/on-call-3d.webp)
- **Report:**

  | Level                 | Size  | Floor | Stations                | Solo run | Loop | Chokepoints                                                      | Reachable |
  | --------------------- | ----- | ----- | ----------------------- | -------- | ---- | ---------------------------------------------------------------- | --------- |
  | 2-3 On Call (current) | 14×10 | 71    | I2 B1 K2 T2 R1 P2 S2 X1 | 28       | 42   | detour 2,1 +38; detour 1,2–1,3 (2) +38; detour 12,2–12,6 (5) +22 | all       |
  | 2-3 On Call (draft)   | 18×12 | 117   | I2 B2 K4 T2 R2 P2 S2 X1 | 41       | 50   | none                                                             | all       |

- **Intent:** an H of three rooms, all with walls and doors:
  - **Desks room** (left, cols 1–4, rows 1–10): bug queue (1–2,0) and keyboards (3–4,0) on the back wall, a keyboard island (2–3,5), inbox (0,2–3), bin (0,8), ship (2–3,11) on the front wall. It opens onto both corridors with 2-wide openings.
  - **Ops room** (right, cols 13–16, rows 1–10): test benches (14–15,0), review table (14–15,6). Doors: a 1-wide fire door at the top (12,2) and a 2-wide door at the bottom (12,8–9).
  - **Server room** (middle, cols 6–11, rows 5–6): the two pipeline racks (6,5 and 11,6), free-standing so both can be used. Doors: top (8,4) and bottom (9,7), offset so the room is a shortcut between the corridors. Every deploy happens in here.

  The corridors (top rows 2–3, bottom rows 8–9, both 2-wide) and the two room edges make a ring. The **mop robot** drives that ring: route `r` is the rectangle with corners (4,2), (13,2), (13,9) and (4,9), through the desks room (col 4, right past the island keyboards), both corridors, both ops doors and the ops room (col 13, past the review table). Its wet trail follows it, so one half of the ring is always wet and the dry half moves. All wetness here is dynamic (no fixed `_` tiles). Players choose: top or bottom, or cut through the server room, and the robot keeps changing the answer. The report shows no chokepoint because the ring is its own bypass.

- **Solo:** spawn 1 by the inbox. First ship 41 steps, loop 50 (current 42; long walks are the theme). Every station on the robot's route also has an access tile off it (island keyboards from 3,4 or 3,6; review from 14,5, 14,7 or 16,6), so solo never has to stand in its way, only cross it.
- **4 players:** spawns 1 and 2 in the desks room, 3 and 4 in the ops room. The desks pair takes, codes and ships; the ops pair tests and reviews; everyone deploys in the server room. Coded tickets go right, reviewed and tested ones come back left, and the robot sends both flows round whichever side is dry. The narrow spots are the fire door (12,2), the server room doors and wherever the robot is right now.
- **Review:** approved at gate 1 (2026-11-01, iteration 2)

### Chapter 3: Scale-Up

Layout gimmick: **Lifts** (`L` lift cabin, `l` express lift cabin), plus a **mail chute** (`H`). Sketches: [middle-management](images/level-redesign/middle-management.svg), [hypergrowth](images/level-redesign/hypergrowth.svg), [hot-desking](images/level-redesign/hot-desking.svg). Draft renders (greybox): [middle-management](images/level-redesign/middle-management-3d.webp), [hypergrowth](images/level-redesign/hypergrowth-3d.webp), [hot-desking](images/level-redesign/hot-desking-3d.webp).

The company outgrows one room: 3-1 is one big corporate floor with a real corner office and a meeting room, 3-2 splits the company over two floors, 3-3 over three. The floors are drawn side by side as separate islands with an empty shaft between them. None of the new parts are built yet, so the tools read `L` and `l` as floor and `H` as a counter: the floors are only joined by their stairwells, and the report's `cut` rows on 3-2 and 3-3 are those stairwells, as intended (with lifts built they become detours). The 3D renders show cabins as plain floor and hatches as counters. Throws stop at walls, so a ticket only changes floor by lift, by stairs or down the chute. The chapter's existing mechanic is the wandering manager (`M`). The meeting rooms (`m` floor, walls, doors, a table) are real rooms, but they stay quiet in this chapter: calendar invites only start in Enterprise.

#### Scale-Up mechanics (spec for the build phase)

- **Lift (`L`):** a cabin of 1 to 4 tiles on each floor it stops at; the level lists which cabins pair up. On a fixed cycle (doors open about 3 s, ride about 2 s) everyone standing in the cabin, with what they carry, moves to the paired cabin on the next floor, keeping their place in the cabin. The cabin is a car with doors: they shut in the last second before it leaves and stay shut while it is elsewhere, riders wait in the shut car and step out when it opens on the next floor, and paths never walk through a car. Build cars with walls round them and one door side. Telegraph: a light above the doors and a door chime 1 s before departure; floor numbers over the doors. Managers ride too and take a place. Solo: never needs a second player; the stairs are always there. 4 players: the cabin is the queue. Bots: a path edge between paired cabins weighted by the expected wait. Stand-in: floor.
- **Express lift (`l`):** like `L`, but it skips the middle floor and has a bigger cabin (2×2) with a longer cycle. Telegraph: amber cabin floor and an "E" over the doors. Solo: worth it only when it is about to leave. 4 players: takes the whole team in one go. Bots: same as `L`. Stand-in: floor.
- **Lift breakdown:** a level setting, not a tile (for example `liftBreakdowns: [{ lift: 'express', at: 60, seconds: 20 }]`). The express goes out of order once or twice a round for about 20 s, telegraphed 5 s ahead (cabin lights flicker, an "Out of order" sign drops over the doors, a sad chime). People inside get out on the floor they are on. Everyone uses the local lift or the stairs meanwhile, so the local lift crowds and the stairwell fills. Never blocks solo: the local lift and the stairs keep working. Bots: drop the edge while it is broken. Stand-in: none (the setting is ignored).
- **Mail chute (`H`):** a one-way pair of hatches, upstairs to downstairs. Put or throw a ticket on the top hatch; after about 2 s it slides out of the bottom hatch, where anyone picks it up. Only tickets fit, people take the lift. Telegraph: a down arrow on both hatches and a rattle while a ticket travels. Reuses counters and throwing. Solo: saves carrying the ticket down, but you still walk down to deploy or ship. 4 players: the floor above sends work down without anyone leaving. Bots: a ticket-only edge from top to bottom hatch. Stand-in: counter.
- New chars: `l` and `H` are registered in `scripts/mapTools/mapChars.ts`; `!` stays reserved for Scale-Up but is unused (the breakdown is a setting).

#### 3-1 Middle Management (`middle-management`)

**Concept:** 22×12 large. Biggest single floor so far, a corner office that sticks out of the building and a meeting room, one manager. Gimmick: none new (manager in real rooms). 1p / 4p: Wide side aisle for 4, one narrow aisle past the office door.

- **Map** (drafted here, now shipped): [`maps/level-07-middle-management.txt`](../../maps/level-07-middle-management.txt)

  ```text
    ##II####KKK###TT####
    #..................#
    B..1...............#
    B..................#
  #########.######.....#
  #.C.....#.#mmmm#.....#
  #....M....#mCCm#.....P
  #########.#.##.#.....P
    #..................#
    X..2.........4.....#
    ##.......3........##
     ##SS##############
  ```

- **Rooms:** the manager's corner office (1–7,5–6) with a desk (2,5) and one door (8,6) onto the middle aisle; the meeting room (11–14,5–6) with a table (12–13,6) and two doors on the front side (11,7) and (14,7).
- **Shipped:** ![3-1 Middle Management as shipped, in the game](../game/images/levels/middle-management.webp)
- **Sketch:** ![3-1 Middle Management, current left, draft right](images/level-redesign/middle-management.svg)
- **Draft render** (greybox at gate 1, before the mechanics and art were built): ![3-1 Middle Management draft in the game](images/level-redesign/middle-management-3d.webp)
- **Report:**

  | Level                           | Size  | Floor | Stations             | Solo run | Loop | Chokepoints                            | Reachable |
  | ------------------------------- | ----- | ----- | -------------------- | -------- | ---- | -------------------------------------- | --------- |
  | 3-1 Middle Management (current) | 14×10 | 74    | I2 B2 K2 T2 P2 S4 X1 | 26       | 32   | none                                   | all       |
  | 3-1 Middle Management (draft)   | 22×12 | 152   | I2 B2 K3 T2 P2 S2 X1 | 39       | 54   | detour 9,4–9,5 (2) +14; detour 9,7 +14 | all       |

- **Intent:** a corporate open floor, the biggest yet (152 tiles), split into a back half (inbox, bug queue, three keyboards, test benches) and a front half (pipelines on the right wall, ship and bin on the left) by a spine of rooms across the middle. The spine is the manager's corner office, which sticks out of the left side of the building, and the meeting room. Between them runs a 1-wide aisle (9,4–9,7), and the office door opens right onto it. On the right a 5-wide aisle (16–20,4–7) is the open way round. The work goes in a lap: inbox → keyboards → tests along the back, down the wide aisle to the pipelines, ship at the front-left, and back up to the inbox. The narrow aisle is the short way back. The one manager starts at his desk. He wanders out through his door into the narrow aisle and across the floor, and players can't push him.
- **Solo:** spawn 1 under the inbox, by the keyboards: 39 steps to the first ship, a loop is 54 (current 32). The floor is big, but the loop is one lap. With the manager in the narrow aisle the way back goes round by the wide aisle (+14, the report's detours).
- **4 players:** spawns 1 at the back; 2, 3 and 4 in the front half. The back pair (1 and one who goes up) takes and codes; the front pair tests from the back half and deploys and ships. The chokepoint is the narrow aisle by the office door, where empty hands going back meet coded tickets and the manager coming out of his office. The bypass is the 5-wide right aisle. The meeting-room table (reached from the front doors) is a parking spot.
- **Review:** approved at gate 1 (2026-11-01, iteration 2)

#### 3-2 Hypergrowth (`hypergrowth`)

**Concept:** 22×12 large. Two floors as separate islands: ground (inbox, bugs, pipelines, ship) and first floor (keyboards, tests). One lift, a long 1-wide stairwell, and a mail chute down; the manager rides. Gimmick: **Lifts intro + mail chute**. 1p / 4p: Solo waits for the lift or takes the stairs; the chute sends work down.

- **Map** (drafted here, now shipped): [`maps/level-08-hypergrowth.txt`](../../maps/level-08-hypergrowth.txt)

  ```text
              ##KK#KK###
              #........#
              #.....3..T
  #IIBB####   ###......T
  #.1..#LL#   #LL#.....#
  #....#LL#   #LL#.M...#
  X.......#   H.....4..#
  #.......H   #........#
  S.......#   ######.###
  S.2.....##########.#
  #..................#
  ####PP##############
  ```

- **Lift pairing:** one lift: the ground car (6–7,4–5) ↔ the first-floor car (13–14,4–5), either side of the shaft. Each car has walls on three sides and its doors at the front, toward the camera. Holds 4 (or 3 and the manager).
- **Mail chute:** the first-floor hatch (12,6, in the shaft wall beside the upstairs lift lobby, used from 13,6) → the ground hatch (8,7, in the right wall, used from 7,7).
- **Lift redesign (2026-11-16):** the cars were walled in so the lift is a place you walk into, not a patch of floor: the inbox and bug queue moved one tile left (1–2 and 3–4, row 3) to make room for the ground car's left wall, and the chute's top hatch moved from (12,3) to (12,6) because the upstairs car's back wall took its only access tile. Recalibrated: bots [15, 120, 165, 235].
- **Shipped:** ![3-2 Hypergrowth as shipped, in the game](../game/images/levels/hypergrowth.webp)
- **Sketch:** ![3-2 Hypergrowth, current left, draft right](images/level-redesign/hypergrowth.svg)
- **Draft render** (greybox at gate 1, before the mechanics and art were built): ![3-2 Hypergrowth draft in the game](images/level-redesign/hypergrowth-3d.webp)
- **Report:** (stand-in: no lift, so the stairwell is the only way up)

  | Level                     | Size  | Floor | Stations             | Solo run | Loop | Chokepoints                            | Reachable |
  | ------------------------- | ----- | ----- | -------------------- | -------- | ---- | -------------------------------------- | --------- |
  | 3-2 Hypergrowth (current) | 14×10 | 72    | I2 B2 K2 T2 P2 S4 X1 | 26       | 38   | none                                   | all       |
  | 3-2 Hypergrowth (draft)   | 22×12 | 118   | I2 B2 K4 T2 P2 S2 X1 | 62       | 68   | cut 18,8–18,9 (2); cut 8,10–17,10 (10) | all       |

- **Intent:** the company has rented the floor above. The ground floor (left, 7×7) is front of house: inbox and bug queue on the back wall, ship and bin on the left wall, pipelines on the front wall. The first floor (right, 8×7, higher up the screen) is engineering: four keyboards on the back wall and the test benches on the right. Between them is the empty shaft. The work goes up by the lift, gets coded and tested, then goes down the mail chute: the tester drops it on the hatch and it slides out by the ground floor's lift. The ground pair deploys and ships it. People still need the lift or the stairs: the stairwell is 1 wide and 13 steps long. It leaves the ground floor at the front-right, runs along the front of the building and turns up into the first floor's front door (18,8). The manager starts upstairs, wanders both floors and takes a place in the cabin.
- **Solo:** spawn 1 under the inbox, 4 steps from the cabin. With the cabins bridged (a stand-in for the lift) the loop is 56 plus two rides; by the stairs it is the report's 68. The chute saves the solo player carrying the ticket down, but they walk down anyway to deploy. Nothing needs a second player.
- **4 players:** spawns 1 and 2 on the ground floor, 3 and 4 upstairs, so the team splits by floor. Tickets go up in the lift, the chute brings them down, and nobody has to ride with a finished ticket. The chokepoint is the cabin (everyone going up queues, and the manager takes a place); the bypasses are the stairwell for people and the chute for tickets. Incidents still need a keyboard, so hotfixes go upstairs too.
- **Review:** approved at gate 1 (2026-11-01, iteration 2)

#### 3-3 Hot Desking (`hot-desking`)

> **Lift cars walled in (done).** The redesign below walls in every car the way 3-2 Hypergrowth was done: three 3×1 cars set into the back walls, one door side each, facing the camera; the one-door-side test in `src/sim/lifts.test.ts` (`lift cars on Hypergrowth and Hot Desking`) covers both levels. The render side (cars, steel shell) comes with the level's environment pass.

**Concept:** 22×12 large. Three floors and one local lift, no stairs: the stairwell is closed for the hot-desk refit. The lift stops at every floor in turn, meeting room → test lab → hot desks → test lab → meeting room, so the test lab in the middle sees it twice a loop and everyone else has to time it. Two managers, reviews in the meeting room. Gimmick: **three floors, one lift, time it**. 1p / 4p: the lift holds three and stands open at each end every 20 s, in the test lab every 10 s.

- **Map** (redesigned after gate 2b, shipped): [`maps/level-09-hot-desking.txt`](../../maps/level-09-hot-desking.txt)

  ```text
  ####LLL#   #LLL##TT###
  #mmmmmm#   #.........B
  #mRRmmm#   #....M....B
  #mmmmmm#   #.........#
  ########   ####CC#####

  #II#####LLL#######PP##
  #.1................3.#
  #....KK......KK......#
  X..2.............4...#
  #.........M..........#
  ######CC########SS####
  ```

- **Floors:** meeting room (top left, 1–6,1–3), test lab (top right, 12–20,1–3), hot-desk floor (the ground, front, 1–20,7–10). The floors are islands drawn side by side; the empty row 5 is the gap between the upper floors and the ground.
- **Lift pairing:** one **local** lift (`L`), three 3×1 cars in the back walls, doors facing the camera, holding three: meeting room (4–6,0) ↔ test lab (12–14,0) ↔ hot desks (8–10,6), one floor per ride. Its floors are the cars in reading order, so it runs up and down meeting room → test lab → hot desks and back. No express, no breakdown, no mail chute.
- **Shipped (before this redesign):** ![3-3 Hot Desking as shipped, in the game](../game/images/levels/hot-desking.webp)
- **Sketch:** ![3-3 Hot Desking, current left, draft right](images/level-redesign/hot-desking.svg)
- **Draft render** (greybox at gate 1, before the mechanics and art were built): ![3-3 Hot Desking draft in the game](images/level-redesign/hot-desking-3d.webp)
- **Report** (gate-1 draft, before this redesign; stand-in: no lifts, so the stairs are the only way up)

  | Level                     | Size  | Floor | Stations                | Solo run | Loop | Chokepoints                           | Reachable |
  | ------------------------- | ----- | ----- | ----------------------- | -------- | ---- | ------------------------------------- | --------- |
  | 3-3 Hot Desking (current) | 14×10 | 76    | I2 B2 K4 T2 R2 P2 S2 X1 | 23       | 34   | none                                  | all       |
  | 3-3 Hot Desking (draft)   | 22×12 | 121   | I2 B2 K4 T2 R2 P2 S2 X1 | 67       | 70   | cut 19,4–19,6 (3); cut 7,10–11,10 (5) | all       |

- **Intent:** the company fills three floors and nobody has a desk.
  - **Hot-desk floor (ground):** the inbox, four keyboards on two islands, both pipelines, the ship, the bin, two counters in the front wall and the first manager. Everything but testing and reviews happens here.
  - **Test lab (middle):** the bug queue, the test benches, two counters in the front wall and the second manager.
  - **Meeting room (top):** the review table (reviews 15%: two floors up at the end of the line, so fewer of them), a long way up.
  - **The route:** a feature goes inbox → code → lift up one floor → test → lift down → deploy → ship. A bug starts in the test lab: take it down to code, back up to test, down again to deploy. A review takes two players all the way up to the meeting room.
  - **The lift:** a full loop is 20 s (3 s open, 2 s ride per stop). From the test lab the next car may go up to the meeting room first; waiting for the one going down is no slower, so stand clear and let it go.
  - **Incidents:** off on this level. A hotfix in the test lab with a 30 s timer behind a 20 s lift loop blocked shipping for most of the round.
- **Solo:** spawn 1 on the hot-desk floor: take a ticket, code it, ride up, test, ride down, deploy and ship. Solo gets no reviews (they need two players), so the meeting room stays empty; the bug queue is the only reason to stay upstairs.
- **4 players:** all four spawn on the hot-desk floor. One or two move up to the test lab and stay there to test and take bugs; the others code, deploy and ship, and hand tickets over in the lift. Reviews pull two players up to the meeting room. Chokepoint: the lift itself (three places, a manager can take one).
- **Review:** approved at gate 1 (2026-11-01, iteration 2); redesigned with one lift and three stops after gate 2b (2026-11-19)

### Chapter 4: Enterprise

Layout gimmick: **Reorgs** (`=` partitions, `D` rolling desks), with two Enterprise extras: **meeting doors** (`d`) and **badge turnstiles** (`+`). Sketches: [back-to-back](images/level-redesign/back-to-back.svg), [synergy](images/level-redesign/synergy.svg), [the-reorg](images/level-redesign/the-reorg.svg). Draft renders (greybox): [back-to-back](images/level-redesign/back-to-back-3d.webp), [synergy](images/level-redesign/synergy-3d.webp) ([phase 2](images/level-redesign/synergy-phase2-3d.webp)), [the-reorg](images/level-redesign/the-reorg-3d.webp) ([phase 2](images/level-redesign/the-reorg-phase2-3d.webp), [phase 3](images/level-redesign/the-reorg-phase3-3d.webp)).

Every meeting room in this chapter is a real room: `#` (or partition) walls on all sides, doors 1–2 tiles wide, a table in the middle and the `m` floor inside. The 3D renders cut the front walls down as usual, so the side walls and the door gaps show. The future chars are stand-ins in the tools: `=` is a wall, `D` a counter, `d` and `+` are floor (an open door, an open gate). Each level is also checked with `d` and `+` as walls (a meeting in session, a turnstile going the wrong way): every station stays reachable from every spawn in every phase.

**Enterprise mechanics** (built with the reorg phase; each gets a lab level, tests, 3D, bots and an intro card):

- **Reorgs** (`=`, `D`; see [Gimmick specs](#gimmick-specs)). A reorg level has one draft per phase: `<id>.txt` is phase 1 (the layout at the start), `<id>.phase2.txt` and so on the later layouts (see [Tools](#tools)). Only partitions (`=`), rolling desks (`D`), meeting doors (`d`) and floor differ between phases: stations, walls, spawns, the manager, turnstiles and the meeting floor never move. Rolling desks pair up in reading order (the first `D` of phase 1 rolls to the first `D` of phase 2), and a ticket on a desk rolls with it. Each shift is telegraphed 3 s ahead: stripes on the tiles that will change, a countdown over the floor, and desks show a ghost where they will stop. A player standing on a tile that closes is pushed to the nearest open tile.
- **Meeting door** (`d`, "do not disturb"): a door in a meeting room wall. While a meeting is in session in that room (the invited player is inside), the door lets anyone out but only the invited player in. Telegraph: a light over the door, green (free), amber (an invite for this room is open), red (in session). It never traps anyone: leaving is always allowed, the invited player can always enter, and a solo player is always the invited one, so solo never meets a shut door. Rooms with two doors are walk-through shortcuts that close for everyone else while a meeting runs; the bypass is always the corridor. 4 players: the shortcut shuts right when someone is carrying a ticket through, so they shout. Bots: a red door is a wall unless the bot holds the invite. Stand-in: floor.
- **Named rooms**: `m` tiles that touch form one room, named in `content.ts` ("Fishbowl", "Aquarium", "Boardroom"). The invite card names the room, and only that room counts. A level with two rooms alternates them ("back to back"), so the next meeting is often across the corridor. One room per level behaves as today. No new char; the "Meeting room" label in 3D becomes one label per room.
- **Badge turnstile** (`+`): a one-way gate in a wall (1 wide). Players walk through it in one direction only; tickets can be thrown over it both ways. The direction is level data per reorg phase (in the level settings, not in the map), so a reorg can flip it. Telegraph: a green arrow on the way-in side, a red cross on the other; during the 3 s reorg warning the arrows blink and swap. Every turnstile has a two-way door (a 1-wide staff door) next to it, so nothing ever needs the "right" direction: solo just takes the staff door or walks round. 4 players: the turnstiles turn the lobby into a one-way loop and the staff door becomes the spot where people going the "wrong" way meet. Bots: the path graph gets one-way edges. Stand-in: floor (one-way isn't visible to the tools; the report is also run with `+` as wall).

#### 4-1 Back to Back (`back-to-back`)

**Concept:** 21×12 large. HQ: a corridor with two offices and two glass meeting rooms off it; back-to-back meetings alternate rooms. Gimmick: meeting doors, named rooms. 1p / 4p: Corridor 2 wide, every door has a twin.

- **Map** (drafted here, now shipped): [`maps/level-10-back-to-back.txt`](../../maps/level-10-back-to-back.txt)

  ```text
  #B#KKII#     ##KK#B##
  #......#######......#
  X..1...#mmmmm#...3..#
  #......dmmCmmd......#
  #...2..#mmmmm#..4...#
  #.#C##.#######.##C#.#
  #...................#
  #...................#
  ###T##PSSP#T###d#d###
               #mmmmm#
               #mmCmm#
               #######
  ```

- **Shipped:** ![4-1 Back to Back as shipped, in the game](../game/images/levels/back-to-back.webp)
- **Sketch:** ![4-1 Back to Back, current left, draft right](images/level-redesign/back-to-back.svg)
- **Draft render** (greybox at gate 1, before the mechanics and art were built): ![4-1 Back to Back draft in the game](images/level-redesign/back-to-back-3d.webp)
- **Report:**

  | Level                      | Size  | Floor | Stations             | Solo run | Loop | Chokepoints   | Reachable |
  | -------------------------- | ----- | ----- | -------------------- | -------- | ---- | ------------- | --------- |
  | 4-1 Back to Back (current) | 14×10 | 74    | I2 B2 K2 T2 P2 S2 X1 | 32       | 38   | none          | all       |
  | 4-1 Back to Back (draft)   | 21×12 | 117   | I2 B2 K4 T2 P2 S2 X1 | 19       | 24   | detour 6,5 +8 | all       |

- **Intent:** the first floor at HQ. Two offices sit back to back with a glass meeting room between them, the **Fishbowl** (8–12,2–4, table at 10,3); above it is the lift lobby we don't see (the void notch at the top). A 2-wide corridor runs along the front of the offices, and a second meeting room, the **Aquarium** (14–18,9–10, table at 16,10), sticks out of the front right as a bay off the corridor. That gives an outline with a notch at the top and a bay at the bottom right. Office A (left) has the inbox, two keyboards, the bug queue and the bin; office C (right) has two more keyboards and its own bug queue. The test benches, pipelines and ship are in the corridor's front wall (T 3 and 11, P 6 and 9, S 7–8), so whoever works there stands in one of the two lanes. Each office has a near door, a far door and a hatch counter in between (A: 6,5 / 1,5 / 3,5; C: 14,5 / 19,5 / 17,5). The Fishbowl has a meeting door on each side (7,3 and 13,3), so it's a shortcut from office to office; the Aquarium has two doors from the corridor (15,8 and 17,8). Meetings are calm (one invite every ~45 s, 25 s to get there), and back-to-back invites alternate rooms: Fishbowl, then Aquarium, then Fishbowl. While a meeting runs in the Fishbowl, its doors shut for everyone else and the A↔C shortcut is gone: the corridor is the way round.
- **Renamed:** the [environment pass](back-to-back-environment.md) renamed the Fishbowl **The Garage** and the Aquarium **Mom** (rooms named after where YOTTA came from, as the storyline has it); the names below are the draft's.
- **Solo:** spawn 1 stands under the keyboards and the inbox. Inbox → keyboard → near door → test bench (3,8) → pipeline (6,8) → ship (7,8) → back: a 24-step lap (current 38; first ticket 19). Office C, its keyboards and both rooms' shortcuts are optional. An invite to the Fishbowl is 4 steps from office A, one to the Aquarium is 8 steps from the ship. The doors never shut on the solo player (they hold the invite).
- **4 players:** spawns 1 and 2 in office A, 3 and 4 in office C. Office C has no inbox, so the C pair walks through the Fishbowl (or the corridor) to fetch features: two flows cross in the Fishbowl and in the corridor. The chokepoint is A's near door (6,5): every A feature goes out through it and every returning player comes in (`detour 6,5 +8`); the bypass is the far door and the hatch. Meetings are what makes it fun: an invite to the Aquarium sends someone from office A down the whole corridor against the traffic, and the next one goes to the Fishbowl, which then shuts its doors in the face of whoever was using it as a shortcut.
- **Review:** approved at gate 1 (2026-11-01, iteration 2)

#### 4-2 Synergy (`synergy`)

**Concept:** 20×10 large. The boardroom sits between dev and ops, up a back corridor; its walls fold away on a schedule and the whole floor becomes one hall, then the room closes again. Gimmick: **Reorg intro** (a folding room). 1p / 4p: The front passage and the corridor are always open.

- **Map** (drafted here, now shipped): phase 1 [`maps/level-11-synergy.txt`](../../maps/level-11-synergy.txt) (boardroom closed), phase 2 [`maps/level-11-synergy.phase2.txt`](../../maps/level-11-synergy.phase2.txt) (walls folded away)

  ```text
  Phase 1: closed             Phase 2: open hall
    ################            ################
    #......M.......#            #......M.......#
    #..............#            #..............#
  #B#.##.##..##.##.###        #B#.##.##..##.##.###
  X......=mmmm=......T        X.......mmmm.......T
  #...2..=mDDm=..3...T        #...2..Dm..mD..3...T
  I......=mmmm=......#        I.......mmmm.......#
  I.1....======....4.P        I.1..............4.P
  #..................P        #..................P
  ##KK#########KK#SS##        ##KK#########KK#SS##
  ```

- **Shipped:** ![4-2 Synergy as shipped, in the game](../game/images/levels/synergy.webp)
- **Sketch:** ![4-2 Synergy, current left, draft phases right](images/level-redesign/synergy.svg)
- **Draft render** (greybox at gate 1, before the mechanics and art were built): ![4-2 Synergy draft phase 1 in the game](images/level-redesign/synergy-3d.webp) ![4-2 Synergy draft phase 2 in the game](images/level-redesign/synergy-phase2-3d.webp)
- **Report:**

  | Level                        | Size  | Floor | Stations             | Solo run | Loop | Chokepoints             | Reachable |
  | ---------------------------- | ----- | ----- | -------------------- | -------- | ---- | ----------------------- | --------- |
  | 4-2 Synergy (current)        | 14×10 | 82    | I2 B2 K2 T2 P2 S4 X1 | 23       | 36   | none                    | all       |
  | 4-2 Synergy (draft, phase 1) | 20×10 | 110   | I2 B1 K4 T2 P2 S2 X1 | 26       | 42   | detour 7,8–12,8 (6) +16 | all       |
  | 4-2 Synergy (draft, phase 2) | 20×10 | 122   | I2 B1 K4 T2 P2 S2 X1 | 26       | 42   | none                    | all       |

- **Intent:** a work floor with a corridor along the back (3–16,1–2) that is narrower than the floor, so the top corners are cut off. The dev room (left) has the bug queue, two inboxes on the left wall, two keyboards in the front wall and the bin. The ops room (right) has the test benches and pipelines on the right wall, two more keyboards and the ship in the front wall. Each room has two 1-wide doors up to the corridor (dev 3,3 and 6,3; ops 13,3 and 16,3). Between the rooms is the **Boardroom**: a real room (8–11,4–6) with a table made of two rolling desks (9–10,5) and a 2-wide door up to the corridor (9–10,3), where the manager walks. All its other walls are partitions. Under it a 1-wide front passage (7–12,8) is the only direct way between dev and ops. Reorg schedule (3:00 round), telegraphed 3 s ahead:

  | Time      | Phase | Boardroom                                                      |
  | --------- | ----- | -------------------------------------------------------------- |
  | 0:00–0:45 | 1     | closed: walls up, table in the middle                          |
  | 0:45–1:30 | 2     | open: the walls fold away, the table splits to 7,5 and 12,5    |
  | 1:30–2:15 | 1     | closed: the walls come back, the desks roll back into the room |
  | 2:15–3:00 | 2     | open                                                           |

  Closed, the floor is two rooms, a corridor and a 1-wide passage under the boardroom: every coded ticket goes right through the passage and every empty-handed player comes back through it. That is the chokepoint (`detour 7,8–12,8 (6) +16`), and the corridor round the back is the bypass. A meeting invite means the long way: up through a room door, along the corridor, in through the boardroom door. Open, the partitions fold away and dev, boardroom and ops are one hall 18 wide: the passage jam is gone and the meeting is a few steps away in the middle of the floor. The two table desks roll out to the edges of the old room as hand-off counters (7,5 by dev, 12,5 by ops). A ticket left on one rolls back into the closed boardroom when the walls come back: fetch it through the boardroom door. Incidents come in at the dev room's bug queue, meetings every ~35 s.

- **Solo:** spawn 1 stands between the inboxes and the keyboards. The lap is 42 steps in both phases (current 36; first ticket 26): solo uses the front passage and never needs the hall. What the fold changes for solo is the meeting: about 14 steps up and round when closed, about 7 straight across when open.
- **4 players:** spawns 1 and 2 in dev, 3 and 4 in ops. Dev takes and codes, ops tests, deploys and ships (and codes too, with its own keyboards). Closed, the passage carries both directions and jams; the corridor relieves it but is long, and invited players cut through it to the boardroom past the manager. Open, the hall gives five lanes and the desks become the hand-off. The team learns to time things: get the ticket over before the walls come back, and don't leave one on the table.
- **Review:** approved at gate 1 (2026-11-01, iteration 2)

#### 4-3 The Reorg (`the-reorg`)

**Concept:** 22×12 large. The whole floor reorganises twice per round, three really different floor plans round a fixed boardroom: Silos, Open Plan, Matrix. Walls, doors and desks all move; badge turnstiles into the shipping lobby flip direction each phase. Gimmick: Reorgs, meeting doors, turnstiles (finale). 1p / 4p: Telegraphed 3 s ahead, the staff door is always two-way.

- **Map** (drafted here, now shipped): phase 1 "Silos" [`maps/level-12-the-reorg.txt`](../../maps/level-12-the-reorg.txt), phase 2 "Open Plan" [`maps/level-12-the-reorg.phase2.txt`](../../maps/level-12-the-reorg.phase2.txt), phase 3 "Matrix" [`maps/level-12-the-reorg.phase3.txt`](../../maps/level-12-the-reorg.phase3.txt)

  ```text
  Phase 1: Silos              Phase 2: Open Plan          Phase 3: Matrix
  ##IIB#KK######RR######      ##IIB#KK######RR######      ##IIB#KK######RR######
  #.......======...M...K      #................M...K      #........=DD=....M...K
  #.1.....======.......K      #.1......DDDD........K      #.1.....======.......K
  X...2...=mmmm=...3...#      X...2....mmmm....3...#      X...2...dmmmmd...3...#
  #.......dmCCmd.......#      #........mCCm........#      #.==D====mCCm====D==.#
  #..DD...=mmmm=...DD..#      #........mmmm........#      #.......=mmmm=.......#
  T.......======....4..T      T.................4..T      T.......======....4..T
  #....................#      #....................#      #....................#
  #######+##.###+#######      #######+##.###+#######      #######+##.###+#######
       #..........#                #..........#                #..........#
       P..........P                P..........P                P..........P
       #####SS#####                #####SS#####                #####SS#####
  ```

- **Shipped:** ![4-3 The Reorg as shipped, in the game](../game/images/levels/the-reorg.webp)
- **Sketch:** ![4-3 The Reorg, current left, draft phases right](images/level-redesign/the-reorg.svg)
- **Draft render** (greybox at gate 1, before the mechanics and art were built): ![4-3 The Reorg draft phase 1 in the game](images/level-redesign/the-reorg-3d.webp) ![4-3 The Reorg draft phase 2 in the game](images/level-redesign/the-reorg-phase2-3d.webp) ![4-3 The Reorg draft phase 3 in the game](images/level-redesign/the-reorg-phase3-3d.webp)
- **Report:**

  | Level                          | Size  | Floor | Stations                | Solo run | Loop | Chokepoints    | Reachable |
  | ------------------------------ | ----- | ----- | ----------------------- | -------- | ---- | -------------- | --------- |
  | 4-3 The Reorg (current)        | 14×10 | 82    | I2 B2 K4 T2 R2 P2 S2 X1 | 22       | 32   | none           | all       |
  | 4-3 The Reorg (draft, phase 1) | 22×12 | 135   | I2 B1 K4 T2 R2 P2 S2 X1 | 30       | 44   | none           | all       |
  | 4-3 The Reorg (draft, phase 2) | 22×12 | 157   | I2 B1 K4 T2 R2 P2 S2 X1 | 30       | 44   | none           | all       |
  | 4-3 The Reorg (draft, phase 3) | 22×12 | 129   | I2 B1 K4 T2 R2 P2 S2 X1 | 30       | 48   | detour 1,4 +24 | all       |

  With meeting doors and turnstiles as walls (meeting in session, turnstiles the wrong way) every station stays reachable in every phase, and the staff door (10,8) shows up as the `cut` into the lobby: it is the one two-way door.

- **Intent:** the finale, on the biggest floor of the campaign: a 20×7 HQ floor with a shipping lobby (6–15,9–10) at the front centre, so the outline is a wide floor on a stem. Everything you need is fixed on the outer walls, so nothing you need ever moves:
  - top wall: inbox, bug queue, two keyboards (dev, left) and the review desk (right)
  - right wall: two more keyboards and a test bench
  - left wall: the bin and the other test bench
  - in the lobby: the pipelines on its side walls and the ship at its front

  The **Boardroom** (9–12,3–5, table 10–11,4) stays put in the middle, and the manager starts top right. The lobby is reached through two badge turnstiles (7,8 and 14,8) and one 1-wide staff door (10,8). Between the walls the floor is partitions, meeting doors and four rolling desks, reorganised twice per round, telegraphed 3 s ahead:

  | Time      | Phase        | Layout                                                                                                                                                                                                                                                                                                                                                       | Turnstiles                  |
  | --------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------- |
  | 0:00–1:00 | 1: Silos     | two full-depth partitions (columns 8 and 13) wall off a dev silo (left) and an ops silo (right), with the boardroom between them. Its meeting doors (8,4 and 13,4) are the back shortcut between the silos; otherwise both open only at the front (8,7 and 13,7), onto the strip by the staff door. Each silo has a 2-desk bench.                            | in left (7,8), out right    |
  | 1:00–2:00 | 2: Open Plan | every partition and door folds away: one 20×7 hall with the meeting table standing in the open; the four desks roll together into one long bench behind it (9–12,2)                                                                                                                                                                                          | flipped: in right, out left |
  | 2:00–3:00 | 3: Matrix    | a horizontal partition (row 4) splits the back (take, code, review) from the front (test, lobby). Its ends are open (1,4 and 20,4), and two desks sit in it as hatches (4,4 and 17,4). The boardroom closes again with its doors now facing back (8,3 and 13,3), the back-left ↔ back-right shortcut, and the last two desks are a hatch above it (10–11,1). | in left, out right          |

  The lobby is the busy end of every feature: deploy and ship. With the turnstiles one-way it becomes a loop: in on one side, out on the other, and the staff door is the only way to go against it. When the turnstiles flip, the loop turns the other way and everyone who learned it has to re-learn.

  Each phase has its own chokepoint:
  - **Silos:** the two silo openings by the staff door (dev and ops both funnel to the lobby there); the bypass is the boardroom shortcut, unless a meeting is on.
  - **Open Plan:** the staff door, when the turnstiles run against you.
  - **Matrix:** the end openings (`detour 1,4 +24`); the bypasses are the far opening, a throw over a desk hatch, or through the boardroom at the back.

  Tickets ride the desks: one left on a Silos bench ends up in the Open Plan bench, then in a Matrix hatch. Everything else is on too: reviews (30% of features, two players), incidents through the bug queue, meetings in the boardroom and the manager.

- **Solo:** spawn 1 stands under the inbox and the keyboards. The solo lap stays on the left: inbox → keyboard → test bench (0,6) → into the lobby → pipeline (5,10) → ship → back. It is 44 steps in Silos and Open Plan and 48 in Matrix (current 32; first ticket 30). That is long, but in the range of today's longest levels, and solo has no reviews. Whatever way the turnstiles turn, the staff door gets solo in and out. A meeting in the boardroom is ~10 steps from the dev side, and its doors never shut on the solo player.
- **4 players:** spawns 1 and 2 on the dev side, 3 and 4 on the ops side (keyboards, reviews, test bench).
  - **Silos:** the team splits dev/ops, meets at the front strip by the staff door, and uses the boardroom as a back shortcut until a meeting shuts it.
  - **Open Plan:** everyone runs straight across, and the flipped turnstiles send the dev side the long way into the lobby or through the staff door, head on with whoever is coming out.
  - **Matrix:** the team splits back/front and hands tickets over through the desk hatches, and the end openings jam.

  Three plans in one round means re-planning twice, out loud. For review: a turnstile flip on top of a full reorg may be one change too many. If greybox says so, keep the turnstiles fixed (in left, out right) and let the walls do the work.

- **Review:** approved at gate 1 (2026-11-01, iteration 2)

### Chapter 5: Big Tech

Layout gimmick: **Campus** (`Q` travelators, `Y` shuttle, `*` revolving doors) on top of gaps and belts: separate buildings, an atrium, skybridges. The finale calls back every earlier chapter. Sketches: [the-atrium](images/level-redesign/the-atrium.svg), [design-sprint](images/level-redesign/design-sprint.svg), [monorepo](images/level-redesign/monorepo.svg), [hackathon](images/level-redesign/hackathon.svg). Draft renders (greybox): [the-atrium](images/level-redesign/the-atrium-3d.webp), [design-sprint](images/level-redesign/design-sprint-3d.webp), [monorepo](images/level-redesign/monorepo-3d.webp), [hackathon](images/level-redesign/hackathon-3d.webp) ([phase 2](images/level-redesign/hackathon-phase2-3d.webp)).

Each level from 5-2 on adds one element no earlier level has. None of them is built yet: the tools read `Q`, `Y` and `*` as floor (stand-in `.`), so the 3D renders show plain floor there, and the reachability check never counts on a shuttle ride.

- **Travelator `Q`** (5-1): a straight run of floor tiles that moves players along it. Behaviour: about +3 tiles/s in its direction (one direction per run, set in the level settings next to the map); walking with it is fast, walking against it slow but possible, standing still carries you to the end. Tickets ride along in hands; a dropped ticket rides to the end and stays there on the floor. Telegraph: a grey ribbed strip with arrows that scroll, handrails on both sides. Solo: a free fast lane one way, so a lap becomes a one-way loop. 4 players: the lane splits traffic by direction, so fewer head-on bumps. Bots: path cost depends on direction (cheap with it, expensive against it). Stand-in: floor.
- **Revolving door `*`** (5-2): a walkable door tile that holds one player at a time. Behaviour: crossing takes about 0.75 s; a second player waits until it's free (no shove through). Carried tickets go through; thrown tickets bounce off the glass like a wall. Telegraph: a glass drum with four turning wings and a green/red light above it. Solo: a short wait at worst. 4 players: a queue at the door, so the hatch next to it becomes the fast way for tickets. Bots: floor with extra cost; they wait when it's taken. Stand-in: floor.
- **Campus shuttle `Y`** (5-3): two stops joined by a straight track over a gap. Behaviour: a cart waits about 3 s at one stop, crosses at about 4 tiles/s, waits 3 s at the other, and comes back. Players standing on the stop when it leaves ride along with whatever they hold; nobody can walk onto the track. Telegraph: a yellow cart, a light at each stop (green: boarding, amber: leaving in 1 s) and a small countdown. Solo: never needed, the walk route always exists; a shortcut when the timing works out. 4 players: a way round a crowded room. Bots: walk, or ride when their path graph has a timed edge (as with lifts). Stand-in: floor for the stops; the track is gap.
- **Belt outage** (5-4, no map char): a kind of production incident. While it is open every belt on the map stops and lights red (siren lamp on each belt start, an incident card on the HUD); tickets on a stopped belt stay where they are and can be picked up. Shipping the incident restarts the belts. Solo: the loop is walkable, so it costs steps, never blocks. 4 players: the hand-off over the belt breaks and players carry by hand through the lanes, right when an incident needs fixing too. Bots: no change (they don't use belts). Stand-in: none needed.

#### 5-1 The Atrium (`the-atrium`)

**Concept:** 22×12 large. Two buildings across a real atrium (gaps), a 1-wide skybridge, belt bridges and a travelator along the front. Gimmick: gaps, belts, **travelator**. 1p / 4p: Skybridge + travelator round for solo.

- **Map** (drafted here, now shipped): [`maps/level-13-the-atrium.txt`](../../maps/level-13-the-atrium.txt)

  ```text
  ##II#KK##
  K.......#~~~~
  K..1....#~~~~##BB#TT##
  #.......>>>>>C.......P
  S........~~~~........P
  S..2.................#
  #........~~~~....3...T
  X.......C<<<<<.....4.T
  #.......#~~~~#.......#
  ####.####~~~~#.......#
      QQQQQQQQQ........#
               #########
  ```

- **Shipped:** ![5-1 The Atrium as shipped, in the game](../game/images/levels/the-atrium.webp)
- **Sketch:** ![5-1 The Atrium, current left, draft right](images/level-redesign/the-atrium.svg)
- **Draft render** (greybox at gate 1, before the mechanics and art were built): ![5-1 The Atrium draft in the game](images/level-redesign/the-atrium-3d.webp)
- **Report:**

  | Level                    | Size  | Floor | Stations             | Solo run | Loop | Chokepoints             | Reachable |
  | ------------------------ | ----- | ----- | -------------------- | -------- | ---- | ----------------------- | --------- |
  | 5-1 The Atrium (current) | 16×10 | 85    | I2 B2 K2 T3 P2 S2 X1 | 44       | 52   | cut 6,8–8,8 (3)         | all       |
  | 5-1 The Atrium (draft)   | 22×12 | 133   | I2 B2 K4 T4 P2 S2 X1 | 45       | 50   | detour 9,5–12,5 (4) +20 | all       |

- **Intent:** the first campus map: two offset buildings face each other across a 4-wide atrium void (gaps, x9–12) that runs from the back of the map to the front. The west building is where work starts and ends: inbox and two keyboards on the back wall, two more keyboards, the ship and the bin on the left wall. The east building, shifted two rows down, is where work gets checked: bug queue and two test benches on the back wall, pipelines and two more test benches on the right wall. Ways across: the 1-wide skybridge (r5) between two open balconies (x8 and x13, r4–6, where you can stand at the edge and throw over), the belt bridges (r3 eastbound into a counter at 13,3, r7 westbound into a counter at 8,7), and the travelator (r10, x4–12): out of the west building's front door (4,9), along the front of the atrium and into the east building (13,10). The travelator runs east only. Anything dropped into the atrium is gone.
- **Solo:** spawn 1 stands under the inbox and keyboards: 45 steps to the first ship, a loop is 50 (current 52). Grab, code in the west building, then either walk over the skybridge or take the front door onto the travelator (the report counts it as plain floor: 20 steps longer, but riding it is about as quick as the skybridge), test and deploy in the east building, walk back over the skybridge to ship. The belts save carrying: put a coded ticket on the r3 belt and pick it up at the far counter; the r7 belt brings a deployed ticket home. Nothing needs a second player.
- **4 players:** spawns 1 and 2 in the west building (inbox, keyboards, ship), 3 and 4 in the east (bugs, tests, pipelines): a code team and a QA/ops team, with the belts as the hand-off both ways. The chokepoint is the skybridge (9,5–12,5), used both ways; the bypass is the travelator, which turns the trip into a one-way loop (east along the front, back west over the bridge) and cuts head-on bumps. Open question for review: should the travelator flip direction at half time?
- **Review:** approved at gate 1 (2026-11-01, iteration 2)

#### 5-2 Design Sprint (`design-sprint`)

**Concept:** 18×10 medium. Cosy design studio (whiteboards) behind a revolving door, a hallway, a big engineering hall built for pairing. Gimmick: design, pairing, **revolving door**. 1p / 4p: Studio fits 2.

- **Map** (drafted here, now shipped): [`maps/level-14-design-sprint.txt`](../../maps/level-14-design-sprint.txt)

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

- **Shipped:** ![5-2 Design Sprint as shipped, in the game](../game/images/levels/design-sprint.webp)
- **Sketch:** ![5-2 Design Sprint, current left, draft right](images/level-redesign/design-sprint.svg)
- **Draft render** (greybox at gate 1, before the mechanics and art were built): ![5-2 Design Sprint draft in the game](images/level-redesign/design-sprint-3d.webp)
- **Report:**

  | Level                       | Size  | Floor | Stations                | Solo run | Loop | Chokepoints | Reachable |
  | --------------------------- | ----- | ----- | ----------------------- | -------- | ---- | ----------- | --------- |
  | 5-2 Design Sprint (current) | 16×10 | 80    | I2 B1 K4 T2 P2 S2 X1 W4 | 28       | 38   | none        | all       |
  | 5-2 Design Sprint (draft)   | 18×10 | 84    | I2 B2 K4 T2 P2 S2 X1 W3 | 29       | 42   | cut 2,5     | all       |

- **Intent:** a real studio, a hallway and a big hall. The studio (5×4 inside, walls all round) has three whiteboards (back wall and left wall) and two ways in or out: a revolving door (2,5) for people and a hatch counter (4,5) for tickets, both onto the hallway. Designed tickets leave the studio over a belt through its right wall into a hall counter (9,2). The 2-wide hallway (r6–7) has the inbox on its left wall and leads into the hall, which is built for pairing: two free-standing keyboard islands (KK at 11–12,3 and 14–15,5), bug queue and test benches on the back wall, pipelines on the right wall, the bin and the ship at the front. Players queue at the revolving door: one at a time, while the next designer waits outside.
- **Solo:** spawn 1 stands by the inbox in the hallway, right under the revolving door: 29 steps to the first ship, a loop is 42 (current 38). Grab a ticket; if it needs design, go through the revolving door, design, drop it on the belt and walk out again; then pick it up at the hall counter, code at an island, test, deploy, ship and walk back. A plain ticket never enters the studio. Pairing is a speed-up, never needed.
- **4 players:** spawns 1 and 3 in the hallway and hall, 2 in the studio (the designer), 4 in the hall. The studio fits two; a third person in there is in the way. The chokepoint is the revolving door (2,5), a cut for people and one player at a time; the bypass for tickets is the hatch (hallway to studio) and the belt (studio to hall). This answers the iteration-1 question: one door plus a hatch.
- **Review:** approved at gate 1 (2026-11-01, iteration 2)

#### 5-3 Monorepo (`monorepo`)

**Concept:** 22×12 large. FE tower and BE tower with the integration (merge) room as a real room between them; 2-wide doors, belts across, a shuttle over the courtyard. Gimmick: merge, belts, **campus shuttle**. 1p / 4p: Teams split FE/BE.

- **Map** (drafted here, now shipped): [`maps/level-15-monorepo.txt`](../../maps/level-15-monorepo.txt)

  ```text
  ###K###        ###K###
  #.....#~~~~~~~~#.....#
  I..1..Y~~~~~~~~Y..2..I
  #.....#~~~~~~~~#.....B
  #.....>>>>v<<<<<.....B
  #..KK.#TT#G#PP##.KK..#
  #.....#...3.......4..#
  #.....#...CC.........#
  #..............#.....#
  #..............#.....#
  X.....####SS####.....X
  #######        #######
  ```

- **Shipped:** ![5-3 Monorepo as shipped, in the game](../game/images/levels/monorepo.webp)
- **Sketch:** ![5-3 Monorepo, current left, draft right](images/level-redesign/monorepo.svg)
- **Draft render** (greybox at gate 1, before the mechanics and art were built): ![5-3 Monorepo draft in the game](images/level-redesign/monorepo-3d.webp)
- **Report:**

  | Level                  | Size  | Floor | Stations                | Solo run | Loop | Chokepoints | Reachable |
  | ---------------------- | ----- | ----- | ----------------------- | -------- | ---- | ----------- | --------- |
  | 5-3 Monorepo (current) | 16×10 | 92    | I2 B1 K6 T3 P2 S2 X1 G1 | 28       | 36   | none        | all       |
  | 5-3 Monorepo (draft)   | 22×12 | 132   | I2 B2 K6 T2 P2 S2 X2 G1 | 25       | 40   | none        | all       |

- **Intent:** an H: two towers joined by the integration room. The FE tower (left) and BE tower (right) each have their own inbox, a wall keyboard, a free-standing keyboard island for pairing and a bin; bugs come in at the BE tower. Between the towers at the back is an open courtyard (gaps), crossed by the shuttle (stops 6,2 and 15,2) and, in front of it, by two belts that run from each tower into the merge station (G, 10,5). The integration room (x6–15, r5–10) is a walled room: tests, G and pipelines on its back wall, the ship in its front wall, a table in the middle, and two 2-wide doors at opposite corners (FE at 6,8–9, BE at 15,6–7), so the FE and BE flows cross the room diagonally. Full-stack orders give one FE and one BE ticket; each team codes its half at home, puts it on its belt and both halves meet at G. Players bump in the room and around the merge station.
- **Solo:** spawn 1 stands in the FE tower by the inbox: 25 steps to the first ship, a loop is 40 (current 36). A full-stack order means coding the FE half and putting it on the FE belt, crossing to the BE tower (through the room, or on the shuttle when it's waiting), coding the BE half and putting it on the BE belt, then merging, testing, deploying and shipping in the room. Both belts deliver to G on their own, so a solo player never carries both halves.
- **4 players:** spawn 1 in the FE tower, 2 and 4 in the BE tower, 3 in the integration room: the team splits FE / BE / integration by itself. No 1-wide spot left (`none`): the doors are 2 wide, as asked; the crowd is the integration room, where both teams cross the merge and ship traffic. The bypass is the shuttle over the courtyard (tower to tower without entering the room) and the belts for tickets. Open question for review: should the shuttle also carry a ticket put down on it (like a moving counter)?
- **Review:** approved at gate 1 (2026-11-01, iteration 2)

#### 5-4 Hackathon (`hackathon`)

> **Lift cars still to wall in.** This level's lift cabins are open on several sides. When this level is redesigned or gets its environment pass, wall in every car the way 3-2 Hypergrowth was done ([the brief's lift redesign](hypergrowth-environment.md#lift-redesign)) and reuse what was built there rather than starting over: one door side per car, facing the camera where possible (move the cabin, stations, hatches or passages to make room; keep every station reachable and the chute's top hatch first in reading order); the one-door-side test in `src/sim/lifts.test.ts` (`lift cars on Hypergrowth and Hot Desking`); the cars themselves (`src/render/three/liftCars.ts`, any level); the steel shell for the walls round a car (`carShell` in `rooms/lowerFloorsRoom.ts`, `liftFrameModel` in `roomModels/lowerFloors.ts`); then recalibrate with `npm run sim -- --calibrate --level=<id>`.

> **How to wall them in here.** Both cabins are open on two sides, and simply closing one takes away a station: a wall at (14,1) cuts off the keyboard at (14,0), a wall at (18,3) cuts off the test bench at (18,2). Moving those pairs one tile solves it: keyboards to (12–13,0), test benches to (19–20,2). Then both cabins open only to the front, and every station stays reachable in both phases (checked with a path search and with bots: over six seeds they shipped 33 tickets instead of 31 with one player and 104 instead of 89 with four; stars not recalibrated, not yet played by people):
>
> ```text
> ##W####II#BBKK###
> #....#.1......#L#
> W....#..........###TT#
> W.......>>>>>v..#L#..#
> ```
>
> Change both phase files, add Hackathon to that one-door-side test, and expect `liftCars.test.ts` to fail: it pins this level's old cars by fingerprint. The two cabins are on the same floor, so the story makes it a lift that goes sideways, and the "snack table" below is now a counter by a leaking paddling pool: see [the storyline](../game/storyline.md#5-4-hackathon-hackathon).

**Concept:** 22×12 large. Big hall with a U belt round a pit (with an exit), a design room and a server room; one callback per earlier chapter. Gimmick: everything, **belt outage**. 1p / 4p: Many routes.

- **Map** (drafted here, now shipped): phase 1 [`maps/level-16-hackathon.txt`](../../maps/level-16-hackathon.txt) (east lane closed), phase 2 [`maps/level-16-hackathon.phase2.txt`](../../maps/level-16-hackathon.phase2.txt) (west lane closed)

  ```text
  ##W####II#BB#KK##         ##W####II#BB#KK##
  #....#.1.......L#         #....#.1.......L#
  W....#..........##TT##    W....#..........##TT##
  W.......>>>>>v..#L...#    W.......>>>>>v..#L...#
  #.3..#..^~~~~v==#....P    #.3..#==^~~~~v..#....P
  #....C..^~~~~v..#..4.P    #....C..^~~~~v..#..4.P
  ##.###..^~~~~v..#....#    ##.###..^~~~~v..#....#
  #............v..C....X    #............v..C....X
  G........____C.......#    G........____C.......#
  #..KK.....CC....######    #..KK.....CC....######
  #......2........#         #......2........#
  ######TT##SS#####         ######TT##SS#####
  ```

- **Shipped:** ![5-4 Hackathon as shipped, in the game](../game/images/levels/hackathon.webp)
- **Sketch:** ![5-4 Hackathon, current left, draft phases right](images/level-redesign/hackathon.svg)
- **Draft render** (greybox at gate 1, before the mechanics and art were built): ![5-4 Hackathon draft phase 1 in the game](images/level-redesign/hackathon-3d.webp) ![5-4 Hackathon draft phase 2 in the game](images/level-redesign/hackathon-phase2-3d.webp)
- **Report:**

  | Level                          | Size  | Floor | Stations                   | Solo run | Loop | Chokepoints                             | Reachable |
  | ------------------------------ | ----- | ----- | -------------------------- | -------- | ---- | --------------------------------------- | --------- |
  | 5-4 Hackathon (current)        | 16×10 | 69    | I2 B2 K4 T4 P2 S2 X1 W2 G1 | 27       | 36   | detour 6,8 +16; detour 9,8–10,8 (2) +16 | all       |
  | 5-4 Hackathon (draft, phase 1) | 22×12 | 135   | I2 B2 K4 T4 P2 S2 X1 W3 G1 | 45       | 58   | cut 16,8                                | all       |
  | 5-4 Hackathon (draft, phase 2) | 22×12 | 135   | I2 B2 K4 T4 P2 S2 X1 W3 G1 | 41       | 58   | cut 16,8                                | all       |

- **Intent:** the finale: a big hall with a design room on the left and a server room on the right. In the hall a U belt runs up the west side of a pit, along the back and down the east side, and leaves the loop into a pickup counter (13,8): put a ticket on anywhere and it comes out at the front. The hall has the inbox, bug queue and two keyboards on the back wall, a free-standing keyboard island for pairing, the merge station (0,8) on the left wall, a snack table, two test benches and the ship on the front wall. Two lanes run past the pit (west 6–7, east 14–15). Callbacks, one per chapter: **Garage** hatches (the design room's hatch at 5,5 and the server room's at 16,7); **Startup** a spill (wet floor `_`, 9–12,8) in front of the snack table, right where the belt delivers; **Scale-Up** a lift (cabins 15,1 in the hall and 17,3 in the server room, a shortcut past its door); **Enterprise** a pivot partition (`==`) that closes one lane and then the other. The design room (three whiteboards) has two doors (5,3 and 2,6), so when the west lane is closed it becomes the way round. The server room has two test benches, both pipelines and the bin, one door (16,8), the hatch and the lift. Reorg schedule (3:00 round), telegraphed 3 s ahead:

  | Time      | Phase | Partition                  |
  | --------- | ----- | -------------------------- |
  | 0:00–1:00 | 1     | east lane closed (14–15,4) |
  | 1:00–2:00 | 2     | west lane closed (6–7,4)   |
  | 2:00–3:00 | 1     | east lane closed (14–15,4) |

  Incidents come in at the bug queue, and some are belt outages: the U belt stops until the incident is shipped.

- **Solo:** spawn 1 stands under the inbox: 45 steps to the first ship, a loop is 58 in both phases (current 36): the longest in the game, as the finale, because every ticket visits the server room for the pipelines. The belt carries for you (drop a ticket at the west side, pick it up at the front), the server hatch saves walking in with every ticket, and the lift is the short way into the server room from the back. During a belt outage solo carries by hand. Nothing needs a second player.
- **4 players:** spawns 1 and 2 in the hall (inbox, keyboards, merge, ship), 3 in the design room (whiteboards), 4 in the server room (tests, pipelines, incidents): four jobs, four rooms. The chokepoint is the server-room door (16,8), a cut for people; the bypass is the lift for people and the hatch for tickets. The partition moves the crowd from one lane to the other halfway through, and the spill sends anyone grabbing a ticket from the pickup counter sliding. Open questions for review: is a 58-step solo loop too long for the finale? How often should a belt outage come up (proposal: every other incident)?
- **Review:** approved at gate 1 (2026-11-01, iteration 2)

## Greybox bot report

`npm run sim -- --drafts 5` (seeds 1–5) at gate 2a. Bots don't know the future mechanics, so these are stand-in maps (spills, lifts, doors, travelators and turnstiles play as plain floor or wall) under the current star thresholds. The drafts stay as they are; this is input for the couch test and for retuning in gate 2b.

| Level                           | Draft vs current map (1 / 2 / 3 / 4 bots)               | Verdict                     |
| ------------------------------- | ------------------------------------------------------- | --------------------------- |
| 1-1 The Garage                  | +16% / +3% / +33% / +26%                                | ok                          |
| 1-2 Open Plan Office            | +39% / +29% / +26% / +18%                               | ok                          |
| 1-3 Down the Hall               | +2% / −16% / −26% / −43%                                | stuck 1/5 with 3 and 4 bots |
| 2-1 Seed Round                  | −22% / −17% / −17% / −34%                               | ok                          |
| 2-2 Demo Day                    | −40% / −5% / −5% / +10%                                 | ok                          |
| 2-3 On Call                     | −50% / −55% / −22% / −14%                               | low with 2 bots             |
| 3-1 Middle Management           | −14% / −15% / −12% / −14%                               | ok                          |
| 3-2 Hypergrowth                 | −82% / −89% / −85% / −73%                               | low with every team size    |
| 3-3 Hot Desking                 | −86% / −84% / −72% / −62%                               | low with every team size    |
| 4-1 Back to Back                | +23% / +12% / +5% / +5%                                 | ok                          |
| 4-2 Synergy (phase 1 / 2)       | −45% / −31% / −7% / −19% and −29% / +23% / +24% / −11%  | ok                          |
| 4-3 The Reorg (phase 1 / 2 / 3) | −27% to −91%                                            | low in nearly every row     |
| 5-1 The Atrium                  | +1% / −5% / +5% / 0%                                    | ok                          |
| 5-2 Design Sprint               | +6% / 0% / −1% / −3%                                    | ok                          |
| 5-3 Monorepo                    | +3% / −14% / −6% / −2%                                  | ok                          |
| 5-4 Hackathon (phase 1 / 2)     | −52% / −35% / −25% / −22% and −42% / −35% / −25% / −18% | low solo in phase 1         |

## Delivery

Stacked PRs on `main`, one layer per child session, each opening its own PR.

| Layer | Contents                                                                                                                               |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | This file, `maps/drafts/`, `scripts/mapSketch.ts` and `scripts/levelReport.ts` (npm `sketch`, `level-report`), tests, baseline numbers |
| 2     | Garage sketches: drafts for 1-1, 1-2, 1-3, their images and report rows, intent and 1p/4p notes                                        |
| 3–6   | Startup, Scale-Up, Enterprise and Big Tech sketches, one layer each, after the Garage review                                           |

After gate 1: the greybox loader, the three mechanics (one layer each) and the per-chapter rollout, planned in detail once the sketches are approved.

## Workflow and gates

1. **Design doc (gate 1):** this file with rules, gimmick specs and, per level, an ASCII draft, intent, solo/4p notes and the old-vs-new image. The human reviews and iterates the maps on paper.
2. **Greybox (gate 2a):** DEV-only `?draft=<level-id>` loads a draft map in the real 3D game with the current settings; not-yet-built tiles fall back to stand-ins (wet → floor). `npm run sim` report for 1–4 bots per draft. Couch-test Garage, Startup x-1, Scale-Up x-1, Enterprise x-1 and Big Tech drafts.
3. **Mechanics, one PR each, each gated in its lab level:** spills → lifts → reorgs.
4. **Greybox (gate 2b):** play the gimmick levels (2-2, 2-3, 3-2, 3-3, 4-2, 4-3) with the real mechanics; iterate the drafts.
5. **Rollout per chapter (one PR per chapter):** replace `maps/level-XX`, retune star thresholds for 1–4 players with `npm run sim`, update blurbs, intro cards and hints in `content.ts`, map looks, scenes with hardcoded coordinates (`sceneCatalog.ts`; move mechanic scenes to lab levels), the demo list, `docs/game/levels.md` and `mechanics.md`, the screenshots skill, protocol bump.
6. **Final couch balance pass** with 1, 2, 3 and 4 players.

## Gate 2b and rollout plan

Decision (2026-11-14): build the mechanics first, then switch all 16 levels to the drafts in one rollout and delete the old maps. The shipped game keeps the old maps until the rollout layer. Stacked PRs on `main`, one layer each, in this order (later layers build on the live-tile layer and touch the same files: `movement.ts`, `botNav.ts`, `balance.ts`, the protocol).

| Layer            | Contents                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Draft levels it unlocks                     |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| A. Live tiles    | Every future char parses in `level.ts` as a real tile (`wetFloor`, `tap`, `spillZone`, `liftCabin`, `partition`, `rollingDesk`, `meetingDoor`, `turnstile`, `travelator`, `shuttleStop`, `revolvingDoor`, `chute`, mop route as marked floor). Plain-JSON dynamic tile state in `GameState` and one live accessor (`liveTile(state, x, y)`) that movement, collision, interact, throw, conveyor, bot paths and render read. Level settings get the fields the mechanics need (tap timers, lift pairs and cycles, reorg schedule and turnstile directions, travelator directions, shuttle timing, robot start). No behaviour change yet: every new tile still acts as its stand-in. Protocol bump. | none (plumbing)                             |
| B. Spills        | `_` traction in `movement.ts` (prediction uses it too); leaky tap `o` + spill zone `%` (timer, ring flood, hold-work fix, dry back); mop robot on `r` (manager-style shove, wet trail). 3D puddles, wet sign, tap, robot. Bots: path cost, tap fix when idle. Lab level, intro cards.                                                                                                                                                                                                                                                                                                                                                                                                             | 2-2, 2-3                                    |
| C. Lifts         | `L` and express `l` cabins (cycle, carry, capacity, keep place, managers ride, chime telegraph), `liftBreakdowns` setting, mail chute `H` (one-way ticket hatch). 3D cabins, doors, floor numbers, hatches. Bots: timed lift edges, ticket-only chute edge. Lab level, intro cards.                                                                                                                                                                                                                                                                                                                                                                                                               | 3-2, 3-3                                    |
| D. Reorgs        | Phase layouts (`<id>.phaseN.txt` become part of the level), schedule in settings, 3 s telegraph (stripes, countdown, desk ghosts), push-out, tickets ride rolling desks `D`; partitions `=`; badge turnstiles `+` (one way per phase, throws pass). 3D sliding partitions, rolling desks, turnstile arrows. Bots replan on a shift, one-way edges. Lab level, intro cards.                                                                                                                                                                                                                                                                                                                        | 4-2, 4-3                                    |
| E. Meeting rooms | Meeting doors `d` (shut to others while in session, never trap anyone), named rooms from touching `m` tiles with names in `content.ts`, invites alternate rooms. Door lights in 3D, one label per room. Bots: red door is a wall unless invited.                                                                                                                                                                                                                                                                                                                                                                                                                                                  | 4-1 (and 4-3)                               |
| F. Campus        | Travelator `Q` (direction per run in settings), revolving door `*` (one at a time, thrown tickets bounce), shuttle `Y` (timed cart over a gap), belt outage incident. 3D for each. Bots: directional cost, wait at door, timed shuttle edge. Lab level, intro cards.                                                                                                                                                                                                                                                                                                                                                                                                                              | 5-1, 5-2, 5-3, 5-4 (5-4 also needs B, C, D) |
| G. Rollout       | Drafts replace `maps/level-XX-*.txt` (reorg phases move with them); delete the old maps, `maps/drafts/`, the draft loader (`?draft=`, `draftLevel.ts`, `draftMap.ts` stand-ins) and the current-vs-draft parts of `sketch`, `level-report`, `draft-shots` and `sim --drafts`; environment scenes and their tests drop the old-map branches. Retune star thresholds for 1–4 players with `npm run sim`; update blurbs, intro cards and hints in `content.ts`, map looks, `sceneCatalog.ts` scenes (mechanic scenes move to lab levels), the demo list, `docs/game/levels.md`, `mechanics.md`, the screenshots skill and all screenshots; protocol bump.                                            | all 16                                      |

**Gameplay first, visuals later** (2026-11-14): these layers add the gameplay pieces only. Each new tile gets a plain, readable 3D stand-in built from the existing kit (a block, a coloured floor tile, an arrow or a light), enough to see what it is and what state it's in, and no more. Existing environment scenes and set dressing stay as they are where they still fit the new maps; they're only touched when something is broken (a prop on a walkable tile, a scene that throws). The look of the new levels is a later pass.

Gate 2b (couch play of the gimmick levels with real mechanics) sits between F and G: each mechanic layer can be played with `?draft=` as soon as it lands, so the couch test can run alongside. G waits for that go-ahead.

## Notes and risks

- Bigger maps shrink characters with the fixed fit camera; 22×12 is a soft cap until gate 2 says otherwise.
- 1-wide hallways can jam with soft player push; keep them short and always with a bypass; check in greybox.
- Lifts and reorgs add dynamic state to an otherwise static `LevelMap`; keep it plain JSON and deterministic; movement, interact, throw, conveyor, path and render go through one live-tile accessor.
- Existing `sceneCatalog.ts` scenes and screenshots assume current garage coordinates; they move to lab levels or get recomputed.
- Out of scope: new ticket mechanics, the role/domain rollout (phase 22), world map changes.

## Done when

Gate 1 (design):

- [x] Design doc, `maps/drafts/`, sketch and report tools with tests; baseline numbers for the current maps
- [ ] Garage drafts, images, report rows and notes; reviewed
- [ ] Startup drafts; reviewed
- [ ] Scale-Up drafts; reviewed
- [ ] Enterprise drafts; reviewed
- [ ] Big Tech drafts; reviewed

Gate 2a (greybox):

- [x] Dev-only `?draft=<level-id>[&phase=N]` plays a draft in the real game with the level's settings; `draft-shots` uses it
- [x] `npm run sim -- --drafts` report for 1–4 bots per draft
- [ ] Couch test: Garage, Startup x-1, Scale-Up x-1, Enterprise x-1 and Big Tech drafts

Gate 2b (mechanics, see [the plan](#gate-2b-and-rollout-plan)):

- [x] A. Live tiles: every future char is a real tile with a live accessor; no behaviour change
- [x] B. Spills: wet floor, leaky tap, mop robot
- [x] C. Lifts: local and express lifts, breakdowns, mail chute
- [x] D. Reorgs: phase layouts, partitions, rolling desks, turnstiles
- [x] E. Meeting rooms: meeting doors, named rooms
- [x] F. Campus: travelators, revolving doors, shuttle, belt outage
- [ ] Couch test of the gimmick levels with the real mechanics (bots play every level; humans still to do)

Rollout:

- [x] G. All 16 drafts are the shipped maps, old maps and draft tooling removed, stars retuned, content, scenes and docs updated (screenshots: see the PR)
