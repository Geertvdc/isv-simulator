# The Atrium environment pass

**Status:** two rounds done (build, critic review at 6.5/10, fixes); round 2 not re-scored. Level 5-1 (`the-atrium`, "The Atrium"), the first level of Big Tech, gets a hand-built world after [The Reorg](the-reorg-environment.md) (4-3). **The bar:** 4-3 The Reorg as shipped (6.5/10 before its round 2), plus the user's Overcooked 2 references for **style and creativity**: the mine over water with rope bridges (closest to this level: two halves over a drop, joined by bridges), two ships with a steak flying between them, the snowy castle under siege, the Negi Sushi neon street. The user asked for **extra effort on the decor around the level**: this is the chapter opener, and later Big Tech levels reuse its campus.

|        | High                                           | Low                                                |
| ------ | ---------------------------------------------- | -------------------------------------------------- |
| Before | ![](images/the-atrium-environment/before.webp) | ![](images/the-atrium-environment/before-low.webp) |
| After  | ![](images/the-atrium-environment/after.webp)  | ![](images/the-atrium-environment/after-low.webp)  |

**Goal:** the world around the level tells one story, the way Overcooked 2 levels do. Render-only (`src/render/`); the sim, the map and balance don't change.

## The story in two sentences

> It's an autumn morning two years after the garage, and YOTTA has moved into the house of the giant it used to mock: MONOLITH's old campus, two concrete-and-oak office wings facing each other across a glass atrium, joined by one skybridge and MONOLITH's old internal mail belts, which still run. Outside, workers on cherry pickers are swapping the giant MONOLITH letters on the main block for a violet `yotta.`; down in the atrium's marble lobby, Prod has grown into a full tree, Mom's station wagon stands on a plinth ("WHERE IT ALL BEGAN"), and a fleet of Moppy's cousins polishes Goliath's floor for its new owners.

That is the level: tickets come in on the mail room's belt in the west wing (YOTTA's, already moved in), get coded there, cross the atrium (over the skybridge, on the old mail belts, round the front on the travelator, or thrown) to the east wing (still full of MONOLITH's leftovers) to be tested and deployed, and come back over the atrium to the release dock. Anything dropped into the atrium falls a storey into the lobby: its work is gone (`git reset --hard`).

## Where this sits on the road

See [the storyline](../game/storyline.md#5-1-the-atrium-the-atrium). Chapter 4 ended on one floor of YOTTA Tower, the Reorg's moving day, with MONOLITH falling apart across the river and FOR LEASE on its front. **5-1 is the payoff: YOTTA bought it.** It is the first level with no city and no single floor: a whole campus with lawns, a lake and autumn trees, seen from its first floor. 5-2 Design Sprint is the design studio on the same campus that afternoon (autumn leaves, a sculpture garden): so 5-1 sets up the campus (its materials, its lawns, its trees, its shuttles) without the design studio or its cardboard logo, and 5-3 shows Prod's tree "through the atrium glass", so the tree must be the same one.

- **Material:** bigger and more "tech" than the tower: **campus concrete and timber** (board-formed concrete with a fine plank grain, pale oak battens, black steel, glass balustrades, terrazzo and marble in the lobby). MONOLITH built it to impress, so it's grand, cold and a bit too big; YOTTA's things in it look small and cheerful.
- **Light:** **autumn morning**, low warm sun, crisp blue sky, long soft shadows, sunbeams falling into the atrium. Bright and airy (the first daylight outdoors since the summer heatwave): mean luminance **105+**.
- **Outside:** the campus from one storey up: lawns with autumn trees (amber, rust, a few bare), leaf piles, paths, the lake with a jetty, electric shuttles, a fleet of leaf-collecting robots (Moppy's cousins), and the MONOLITH main block with the logo swap.

**Not food, not a kitchen.** No canteen, food trucks, picnic lunches, coffee carts with pastries or pizza boxes (the current Big Tech rows have food trucks: they go). Coffee mugs and a coffee machine are fine.

## The big idea (creativity)

Each reference has one thing in its surroundings that tells the joke from a thumbnail and moves. Here there are **two, stacked**, one up and one down:

1. **Up: the logo swap.** Behind the east wing, MONOLITH's main block (a tall black-glass slab, the "monolith" itself) has its crown letters coming down and YOTTA's going up: two cherry pickers on the lawn, workers in hi-vis in the baskets; `M O N O L I T H` half gone (an O swinging on a strap, an L on the grass), `yott` lit violet in place and `a.` on its way up in a basket. The brightest, most readable thing outside the room, top right of the frame.
2. **Down: Goliath's lobby, seen through the gaps.** The atrium is a real storey-deep drop with MONOLITH's marble lobby at the bottom, one continuous space under the bridges (today each gap tile is its own black box). Through the gaps you look down on the story: **Prod as a full tree** growing out of the lobby, **Mom's station wagon on a plinth** under a spotlight with a velvet rope, **the plan as a framed print** in the lobby, **Derek's "Employee of the Quarter" cut-out**, and **Moppy's cousins** (a small fleet of mop robots) polishing the marble in lanes. Tiny visitors look up. The depth makes the gap read as a drop at a glance (the mine reference's water does the same job), and every look down is a reward.

And the bridges are the level's set pieces, like the mine's rope bridges: the **skybridge** (a slim steel-and-glass footbridge), MONOLITH's **old mail belts** (industrial conveyors on steel trusses, stencilled `MONOLITH INTERNAL MAIL`, a `yotta.` sticker slapped over the M), and the **travelator** (a real moving walkway with balustrades and comb plates) along the front.

**Chunky Overcooked shapes:** props a bit oversized and bevelled, clear silhouettes from above, few but bold colours (campus oak, concrete, MONOLITH black, YOTTA violet, autumn amber, hi-vis yellow). No fussy small clutter that turns into noise.

## Read it from the fixed front camera

The map (`maps/level-13-the-atrium.txt`, 22×12). Top of screen = back.

```text
##II#KK##               row 0: west wing's back wall; I (2-3,0) inbox, K (5-6,0) keyboards
K.......#~~~~           rows 1-9: the west wing (x 0-8); K (0,1-2) keyboards on its left wall
K..1....#~~~~##BB#TT##  row 2: the east wing's back wall; B (15-16,2) bug queue, T (18-19,2) test benches
#.......>>>>>C.......P  row 3: the eastbound mail belt (x 8-12) into its counter C (13,3); P (21,3-4) pipelines
S........~~~~........P  S (0,4-5) the ship, on the west wing's left wall
S..2.................#  row 5: the skybridge (x 9-12), 1 wide; balconies at x 8 and x 13 (rows 4-6)
#........~~~~....3...T  T (21,6-7) test benches on the east wing's right wall
X.......C<<<<<.....4.T  row 7: the westbound mail belt (x 9-13) from its counter C (8,7); X (0,7) the bin
#.......#~~~~#.......#
####.####~~~~#.......#  row 9: the west wing's front wall, its front door (4,9)
    QQQQQQQQQ........#  row 10: the travelator (x 4-12), eastbound, into the east wing (13,10)
             #########  row 11: the east wing's front wall
```

The atrium: gap tiles `~` at x 9-12 (rows 1-2, 4, 6, 8-9), bridged by the belts (rows 3 and 7), the skybridge (row 5) and the travelator (row 10). It runs on past the map at both ends (row 0 and row 11 are void at x 9-12). The east wing is shifted two rows down: the top-right corner (x 13-21, rows 0-1) is outside, and so is the bottom-left (x 0-3 rows 10-11, x 4-12 row 11). Place everything from the map (outline, voids, gaps, belts, marks, ship and inbox tiles), never these numbers. `atrium/levels.ts` has the shared heights and `atriumSpan(map)`.

**Heights (shared, in `atrium/levels.ts`):** the play floor (y 0) is the campus's first floor. The lawn outside is one tall storey down (`CAMPUS_GROUND_Y` −1.6) and so is the atrium's lobby (`ATRIUM_FLOOR_Y`, −1.6; the Atrium track may sink it to about −2.4 if the drop reads better, never above the lawn). So both wings stand on a ground floor the camera sees from outside: glass and oak fins along the sides and fronts, campus entrances, a loading dock.

- **Back (above row 0 and row 2): the campus beyond and the logo swap.** Behind the west wing (top left, mostly under the order cards 0–690 × 0–140): low things only: the **mail room** (a low annexe with MONOLITH's mail belt coming out of it and into the wall at the inbox), mail carts, autumn trees, a path. Behind the east wing and the top-right outside corner (x 13-21, rows 0-1, right of 700 px, clear of the mute button 1370–1440 × 0–60): the **MONOLITH main block and the logo swap** (see "The big idea"). It must not hide the east wing's back-wall stations (rows 2), and its foot sits on the lawn a storey down. **Prod's tree** crowns at the atrium's back end (see the Atrium track): it and the logo swap are the two tall things at the top; keep the tree's bulk right of 690 px or below 140 px.
- **The inbox (2-3,0) is the mail room's belt:** MONOLITH's old mail belt comes through the back wall in a hatch with a rubber strip curtain, a `MAIL ROOM` sign over it (MONOLITH's sign, `yotta.` sticker), envelopes and parcels on the wall top beside it.
- **The ship (0,4-5) is the release dock:** the west wing's loading door on its left face, a roller shutter half up with a `RELEASES →` sign and a dock light; below it on the lawn level, a delivery bay with a small electric YOTTA delivery shuttle being loaded (people carrying a box in). (The storyline said "under the skybridge"; the map puts the ship on the west wing's outer wall, so the storyline changes to match.)
- **The bin (0,7)** is a recycling chute marked `OLD BRAND` with MONOLITH merch spilling out (a black mug, lanyards, a binder); below it outside, a skip full of MONOLITH-branded stuff (foam M, a "THINK MONOLITHIC" banner, binders).
- **Left (x < 0): the release side.** The west wing's ground floor façade (glass and oak fins), the delivery bay and shuttle under the ship, the skip under the bin, then lawn with autumn trees, a path, a bike rack, one or two of Moppy's cousins collecting leaves, campus people (smaller, greyed, action poses). Three layers of depth: the façade, the near lawn, the far campus (a low glass pavilion, trees).
- **Right (x > 21): the lake side.** The east wing's façade, then lawn sloping to **the lake**: a timber jetty, reeds, a duck or two (`bob`), the far shore with autumn trees and a glass building, an electric shuttle on the lakeside path, a cherry picker's transport trailer. Three layers of depth.
- **Front (rows 9-11):** the camera sees only about 1.2 tiles in front of the slab. The west wing's front wall (row 9) has the front door (4,9) onto the travelator; the travelator (row 10) is an elevated walkway along the front with a low glass balustrade (≤0.6) on its outer side; the east wing's front wall (row 11). In front, the lawn a storey down: a campus path, leaf piles, a sign post (`yotta. campus →`), all low and thin.
- **The bottom-left outside corner (x 0-3, rows 10-11)** is mostly under the player legend (0–220 × 610–745) and the score (0–135 × 755–810): only low, flat things there (lawn, a path, leaves); story props right of about 230 px.
- **Inside: two wings, one story.**
  - **The west wing is YOTTA's, moved in.** Pale oak floor with rugs where people sit, the concrete walls hung with YOTTA's own things (a violet `yotta.` poster, a framed photo of the garage, the original roadmap), plants in YOTTA's pots, beanbag-free (no clutter on the floor).
  - **The east wing is still MONOLITH's.** Grey carpet tiles with a faint MONOLITH M pattern, black lacquer panels on the back wall with gilt-framed MONOLITH values ("THINK MONOLITHIC", "SYNERGY IS A VERB"), a trophy cabinet, the M logos covered with violet `yotta.` stickers. Not moving boxes: 4-3 already did moving day.
  - **Placed wear:** in the west wing, castor marks by the keyboards, a rug corner turned up, sticky notes; in the east wing, lighter squares where MONOLITH's pictures hung (on walls), a worn path in the carpet from the bug queue to the tests. **No dark decal in the middle,** nothing under a spawn.
  - **Lights:** no ceiling: the atrium is the light. Wall-washers on the back faces (as 4-3 did), and the atrium's sunbeams.

## The atrium (the level's star)

Today each gap tile is a black box 1.6 deep with its own shaft walls and a railing, so the skybridge and the belts read as solid ridges and the drop reads as "dark hole". The Atrium track replaces it for this level with **one continuous atrium** (through the hooks `drops`, `conveyor` and `campus` in `rooms/types.ts`, registered in `rooms/campus.ts`):

- **The volume:** one space under the whole atrium span (`atriumSpan`), from behind the map's back to past its front, down to the lobby at `ATRIUM_FLOOR_Y`. Its long walls (the wings' inner façades, x edges of the span) are glass and oak fins going down a storey, with the lobby's ground floor behind them (lit offices, a reception desk). Where the atrium meets the outside (row 0-1 east of the span, row 11), a tall glass end wall.
- **The lobby floor:** MONOLITH's marble or terrazzo, lighter than the drop's walls but clearly darker and cooler than the play floor (it's a storey down and in shade), with a big inlaid MONOLITH compass rose (half covered by a `yotta.` rug) visible through one gap.
- **What's down there** (placed where the camera actually sees the floor through the gaps; at 50° pitch a point on the lobby floor shows about 0.84 × depth further back than the opening above it): Prod's tree, Mom's wagon on its plinth with a spotlight and a velvet rope, the plan in a big gilt frame, Derek's cut-out, a reception desk with MONOLITH's carved name and a `yotta.` vinyl over it, Moppy's cousins on lanes, a few tiny visitors (smaller and greyer than scene people, looking up), a dropped ticket or two lying on the marble (the gag: what fell is gone).
- **Prod's tree:** a big evergreen fig (lush, deep green: **the only tree on campus that isn't losing its leaves**: Prod never goes down) in a round concrete planter with a small brass plaque (`PROD – EST. GARAGE`). It stands at the atrium's back end so its crown rises past the play floor behind the map (top centre-right), never over a play tile; what of it shows through the gaps in the play area stays well below the floor (≥0.7 down) and darker, so the gap still reads as a drop. Gently swaying on medium and high.
- **The bridges:** the **skybridge** (row 5) a slim deck with a steel truss or fins under it and glass balustrades no higher than about 0.4 on both sides (the default railings stay a good height); the **mail belts** (rows 3 and 7) MONOLITH's old industrial conveyors: a steel box frame with rollers showing at the ends, side guards, hung from or carried on a truss over the span, stencils `MONOLITH INTERNAL MAIL` and a `yotta.` sticker; the belt's scrolling chevron top stays (it's the gameplay read) and the belt bodies' tops stay darker than every station top; the **travelator** (row 10) a moving walkway: a grooved steel tread that moves the way it runs (scrolling, from `travelatorDir`), comb plates at both ends, a low glass balustrade with a black rubber handrail on its outer (front) side no higher than 0.6, a lit direction arrow at its entry. Its way must read at least as well as today's arrows.
- **Life down there (in `campus`, live):** Moppy's cousins gliding along lanes and turning, the tree's sway, visitors' tiny idle motion; all still on `low` (see `reorg/partitions.ts`' `AMBIENT_KEY` probe for how the stage hides motion on low).
- **Segfault** sits on the skybridge's handrail at one end post, curled up and breathing (small, out of the walkway); if it reads as clutter on the bridge or as a player, it moves to the mail belt's sign.

## Running gags

| Gag          | Where                                                                                                                           | Track         |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| YOTTA's logo | the cherry-picker logo swap on MONOLITH's main block (top right): MONOLITH coming down, `yotta.` going up, the `a.` in a basket | World         |
| `yotta.`     | violet stickers over MONOLITH's M on the belts, the mail room sign, the east wing's posters, the lobby's reception desk         | all           |
| Prod         | a full tree growing out of the atrium lobby, crowning behind the map's back at the atrium's end, evergreen among autumn trees   | Atrium        |
| Segfault     | on the skybridge's handrail end post, curled up, breathing                                                                      | Atrium        |
| Mom's wagon  | on a plinth in the lobby, spotlit, velvet rope, plaque `WHERE IT ALL BEGAN`, seen through a front gap                           | Atrium        |
| The plan     | a large framed print in the lobby: `1. Build it  2. ???  3. Profit`, with a picture light                                       | Atrium        |
| MONOLITH     | its old mail belts still running, its logo coming down, its leftovers in the east wing, its merch in the bin and the skip       | all           |
| Derek        | "Employee of the Quarter" cut-out in the lobby                                                                                  | Atrium        |
| Moppy        | a fleet of cousins: polishing the lobby (Atrium), collecting leaves on the lawns (World)                                        | Atrium, World |

All cameos out of the play area, out from under the HUD, small enough to find and never readable as a player.

## Detail budget

The user asked for extra effort on the decor. Minimums for round 1:

- **The atrium:** at least 10 distinct story props in the lobby and on the bridges, at least 4 living things down there.
- **Back:** the mail room annexe and the logo swap with at least 8 distinct story props between them (cherry pickers, letters on the grass, a pallet, cones, a crate of letters, hi-vis workers, a foreman with a clipboard, a site fence).
- **Each side outside:** at least 3 layers of depth and at least 5 story props or living things each.
- **Wall tops:** every run of 3+ wall tiles has a cluster, at least 20 distinct wall-top props over both wings, different per wing (YOTTA's: a cardboard box of the garage's old cables, a violet mug, a plant cutting, a label printer; MONOLITH's: a black desk tidy, a crystal award, a binder of "MONOLITH WAY", a phone on a stand), no two neighbours alike.
- **Wall faces the camera sees:** every back face dressed, at least 10 distinct face pieces.
- **Life:** at least 10 living things over the whole frame (cherry picker baskets nudging, the swinging O, workers, robots, ducks, shuttle, visitors, Prod's sway, Segfault breathing, leaves), skipped on `low`, a tile from the play area.
- **Floor:** placed wear in both wings, not just tone noise.

## Light

**Autumn morning:** sun about 40–45° high from the front-right (morning, east), warm white-gold, crisp; a cool, slightly blue fill (not so blue that the yellow test benches go olive); a clear pale-blue sky colour for the horizon haze; long soft shadows. In the atrium, **sunbeams**: a few soft, slanted light shafts from the back-right through the atrium volume (fake volumetric planes or sprites, additive, low opacity, no shadows), and dust motes in them. The lobby down there is cooler and dimmer than the play floor, with warm spotlights on the wagon and the plan (point lights, no shadows, hidden on `low`). Outside, a few falling leaves drifting (motes in amber) away from the play area. Measure: mean luminance **105+**, stations the most saturated things on screen, vignette about 0.35 with inner 0.7.

## The six Overcooked lessons, for this level

| Lesson                                 | Here                                                                                                                                            |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| The frame is full, at several heights  | The logo swap and Prod's crown at the top; the lobby a storey down through the gaps; lawns, lake and the wings' ground floors on the sides      |
| The room's edge is made of the setting | Campus concrete and oak; glass balustrades along the atrium; the mail room's hatch, the release dock, the travelator's balustrade               |
| Surfaces carry material and wear       | Oak and rugs in YOTTA's wing, MONOLITH's patterned carpet and lighter picture squares in the other, the lobby's marble, the belts' old stencils |
| One place, one story                   | MONOLITH's campus the week YOTTA moved in. No city skyline, no tower, no consultants' kit, no 5-2 design studio or cardboard logo               |
| Light does the composition             | Morning sunbeams into the atrium lead the eye down; the lit `yotta.` is the brightest thing outside; the lobby cooler, the play floor warm      |
| The outside connects to the play       | Mail comes in on MONOLITH's own belt, releases leave from the dock to a shuttle; the belts cross the same atrium the story is built round       |

## Rules

The rules in the [level-environment skill](../../.agents/skills/level-environment/SKILL.md) hold, plus:

- **The gap must read as a drop** at a glance, on high and low: deep, darker toward the bottom, with things far below; nothing in a gap tile within about 0.7 of the floor's level. The skybridge, belts and travelator must read as bridges (thin, with air under them).
- **Belts and the travelator are gameplay.** Their chevrons and direction read at a glance; nothing hides a ticket on a belt; belt bodies darker than every station top.
- **Players walk at the atrium's edges.** Balustrades along gap edges no higher than about 0.4 (as today), glass, so a player standing behind one stays visible.
- **The top of the frame:** the logo swap and the tree are the only tall things; neither hides a back-wall station.
- **New files only for this level** (`rooms/campus.ts`, `rooms/campusRoom.ts`, `roomModels/campus.ts`, `setDressing/campusWallTops.ts`, `scenes/theAtrium.ts`, `setDressing/theAtrium.ts`, `atrium/`). Importing 1-1..4-3's pieces is welcome, changing their defaults is not. Big Tech's shared rows (`setDressing/bigTech.ts`, `glass` walls, `parquet`) stay as they are: 5-2..5-4 still use them. Monorepo also has gaps and belts: it keeps the default look (the hooks are on the `campus` dressing only).
- Other levels keep their look: check 5-3 Monorepo and one more.

## Work split (round 1)

Four agents in one worktree at once, with strict file ownership. The shared plumbing is done first (this commit): the `campus` and `campusFloors` themes, `LEVEL_LOOKS['the-atrium']`, the stub scene and dressing and their registry lines, the `drops`, `conveyor` and `campus` hooks in `rooms/types.ts` (used by `MapView` and `Mechanics`), and `atrium/levels.ts`.

| Track      | Owns                                                                                                                                                                                                  |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Atrium** | `atrium/` (the volume, the lobby and its gags, the bridges' undersides, belt bodies, travelator, life down there; +tests), and the `drops`, `conveyor` and `campus` lines in `rooms/campus.ts`        |
| **Room**   | `rooms/campus.ts` (except those three lines), `rooms/campusRoom.ts` (+test), `roomModels/campus.ts`, `setDressing/campusWallTops.ts`, the `campus`/`campusFloors` rows in `look.ts` and `mapShape.ts` |
| **World**  | `scenes/theAtrium.ts` (+test), `setDressing/theAtrium.ts`                                                                                                                                             |
| **Light**  | `atmosphere.ts` (+test), `stage.ts`, `WorldFx.ts`, `createLights` in `look.ts`                                                                                                                        |

The World track keeps the atrium strip (`atriumSpan`, the whole depth of the frame) clear of its pieces and ground; the Atrium track builds nothing outside that strip except the bridges' ends.

## Done when

- [x] The shot reads as "a startup moving into a tech giant's campus" without explanation, and nothing in it reads as food or a kitchen.
- [x] The storyline beat reads with no explanation: the logo swap, MONOLITH's leftovers and old belts, YOTTA's wing moved in, the atrium a storey deep with the lobby below.
- [x] The gap reads as a drop at a glance, on high and low; the skybridge, belts and travelator read as bridges and their direction reads.
- [x] The outside connects to the play: the mail room's belt (inbox), the release dock and its shuttle (ship).
- [x] The running gags are in place: the logo swap, Prod's tree, Segfault on the skybridge rail, Mom's wagon on its plinth, the plan in the lobby, Derek's cut-out, Moppy's cousins.
- [x] The detail budget is met and the critic scores density.
- [x] Mean luminance about 105+; stations the most saturated things on screen.
- [x] Other levels unchanged (5-3 Monorepo and one more checked).
- [x] `npm run check` passes.

## How it went

**Round 1** (four tracks in parallel, one commit each, plus the plumbing: the `drops`, `conveyor` and `campus` hooks in `rooms/types.ts` so a room builds its own drops, belt bodies and travelators). **Atrium** built `atrium/`: one continuous drop a storey deep (`ATRIUM_FLOOR_Y` −2.4) over the whole `atriumSpan`, MONOLITH's marble lobby with Prod's fig crowning past the back, Mom's wagon on its plinth, the plan in a gilt frame, Derek's cut-out, the reception desk with `yotta.` over MONOLITH, the compass rose under a `yotta.` rug, dropped tickets; slim trusses under the skybridge and the old mail belts, the MONOLITH INTERNAL MAIL plate, a real travelator, Moppy's cousins, tiny visitors and Segfault on the skybridge rail. **Room** built the two wings: board-formed concrete with oak fins, YOTTA's oak wing and MONOLITH's lacquer-and-carpet one, the mail room hatch, the release dock, the OLD BRAND chute, mail sorting tables for counters, wall-top kit per wing; the east back wall is full height in render only (`campusPiece`). **World** built the campus a storey down: the logo swap on MONOLITH's black block (`yott` lit, the `a.` in a cherry picker's basket, the O on a strap, the L in the grass), the mail room, the release chute to YOTTA's van, the merch skip, the wings' ground floors, the lake, the shuttle, leaf robots and people. **Light** made `AUTUMN_MORNING`: sun from the front right, sunbeams (`Atmosphere.beams`, reusable, never over a walkable tile), a cool drop shade, museum spots on the wagon and the plan, falling leaves.

**Critic:** 6.5/10 (before 3/10; the Reorg's bar 6.5). The story read more clearly than the Reorg's (the logo swap was the best read in the frame); against it: the drop as bright as the floor (display cases, not a storey), the wagon as bright as the test benches, the west oak brighter than the stations, the outside more saturated than every station, the east wing one grey slab, bare front caps and piers, sunbeams washing the lawn, a glitchy glass staircase on MONOLITH, near people reading as players, the frame too hot (122.5).

**Round 2** (three chunks, no shared files): **the drop:** darker marble, smoked railing glass, fins darkening toward the bottom, extra shade over the sunlit back end, the wagon's spot and paint calmer with low ropes on its front only, beams kept inside the atrium, the doormat out from under the pause hint, the travelator rail below its chevrons, dropped tickets darker and tipped. **The wings:** oak 0x94866f in visible boards, MONOLITH's carpet 0x565c67 with a lacquer-and-gilt inlay, a worn path through the middle to the tests, YOTTA's first violet tiles, two clusters on each front wall, MONOLITH's trophy cabinet on the east pier and the garage photo in a case on the west pier (the freed back face got a SPRINT 1 board). **The outside:** a greyer lawn (0x7e8762), a calmer autumn palette, faded cherry pickers set back clear of the back row, two slanted sky reflections on the glass, a varied hoarding, a hard hat and hi-vis on the dock worker and beanies on the near people, the skip's banner the right way up, the M and N laid by the crate.

**Measured** (1440×810, SwiftShader, not checked on a real GPU): mean luminance 114.7 high, 117.4 low (before 93). Lobby floor through the gaps 62–85 against the east carpet's 103; west oak 152; wagon roof 134; outside saturation ≤130 (HSV 0–255). 5-3 Monorepo and 4-3 The Reorg differ from their docs shots by a mean of about 1 grey level (render noise).

## Leftovers

- The one-row gaps either side of the skybridge (rows 4 and 6) show only thin slits of the lobby; the bridges and railings fill most of them.
- The wagon gap's floor is at about 62, a little under the 70 the critic asked for (the east façade's shadow).
- The east carpet's tile checker reads a bit strong at this size.
- The trophy cabinet sits on the pier's side face, a narrow strip from the camera; small back-face text only reads on low.
- The shuttle and one leaf pile still overlap a test bench or pipeline tile on screen; the mail room is mostly under the order cards.
- Prod's fig is chunky spheres (a lush tree, not obviously a fig); the robots in the lobby are small.
- The campus foundation (0.24) runs under the bridges too: the `foundation` hook has no tile position (`isBridgeTile` in `atrium/plan.ts` is ready if it gets one).
