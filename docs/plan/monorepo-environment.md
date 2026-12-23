# Monorepo environment pass

**Status:** two rounds done (build, critic review at 7.3/10, fixes); round 2 not re-scored. Level 5-3 (`monorepo`, "Monorepo"), the third level of Big Tech, gets a hand-built world. **The bar:** the campaign's own best shots: 2-1 Seed Round (the lit logo, the glowing glass roof, blue hour), 2-2 Demo Day (one giant LED wall, stage black and violet), 4-1 Back to Back and 4-2 Synergy (a tower you know you're in). **Not** the model: 5-2 Design Sprint, which the user called the worst in a while.

|        | High                                         | Low                                             |
| ------ | -------------------------------------------- | ----------------------------------------------- |
| Before | ![](images/monorepo-environment/before.webp) |                                                 |
| After  | ![](images/monorepo-environment/after.webp)  | ![](images/monorepo-environment/after-low.webp) |

**Goal:** someone who has never seen the game looks at the shot for two seconds and says "two rival teams, a light one and a dark one, forced to merge in the middle". Render-only (`src/render/`); the sim, the map and balance don't change.

## The story in two sentences

At autumn dusk the campus's two tribes sit in two towers: the front end in **light mode**, the back end in **dark mode**, and after the design sprint they no longer speak. There is still only one repo, so between the towers hangs the integration room, where the blue branch and the green branch in the floor run into the merge station and leave through the release gate as one violet line.

## What the other levels do, and what this one must not repeat

Every strong level has **one image** you remember. 5-3 needs its own.

| Level             | Its one image                         | So 5-3 doesn't                                 |
| ----------------- | ------------------------------------- | ---------------------------------------------- |
| 1-1 to 1-3        | green suburb, blue carpet, red brick  | use grass-and-props or a brick backdrop        |
| 2-1 Seed Round    | the lit YOTTA over a rooftop at night | put one big logo at the top as its only idea   |
| 2-2 Demo Day      | the LED wall and stage black          | be dark all over: only half of it is dark      |
| 2-3 On Call       | grey-green basement, racks            | build a server room: the BE tower is an office |
| 3-1 to 3-3        | cutaway mid-rise, lift shafts         | show shafts and stairwells                     |
| 4-1 to 4-3        | glass HQ high over a city, MONOLITH   | show a city or MONOLITH's tower                |
| 5-1 The Atrium    | two wings over a marble atrium        | use oak, marble or a lobby in the drop         |
| 5-2 Design Sprint | (none: that is what went wrong)       | see below                                      |

**Why 5-2 fell flat, as rules for this pass:**

1. **It is one grey-brown.** Floor, walls, caps and lawn share a value and a hue. → Here the floor itself is split: pale on the left, near-black on the right. Squint and the picture must still be two halves.
2. **It has forty small props and no big one.** → Big shapes first. A prop smaller than 0.35 tile needs a reason; at most 3 clusters per long wall, each with one large silhouette.
3. **Confetti:** leaves, notes and string everywhere. → No loose paper, no leaf litter in the play area, no string round the walls. The floor carries one graphic: the git graph.
4. **The joke needed reading.** → Colour, light and shape tell it; text is the second layer.
5. **Background people were near player size and in black.** → Ours are two storeys down, small, in blue or green hoodies, and doing one readable thing.

## Where this sits on the road

[5-2](../game/storyline.md) ends with the front end and the back end not speaking; this level is the consequence, and [5-4](../game/storyline.md)'s hackathon is the company's cure. It is more "tech" than the levels before by being drawn like the tools themselves: a UI theme per building and a git graph for a floor. It is the campus's dusk between 5-2's afternoon and 5-4's night.

## Read it from the fixed front camera

The map is an H, 22×12. FE tower: columns 0–6. BE tower: columns 15–21. Integration room: columns 6–15, rows 5–10. Courtyard: the gaps, columns 7–14, rows 1–3, open to the back; the belts (row 4) run along its front. **The seam** is the tile edge at x = 10.5: merge station G just left of it, one ship hatch on each side.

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

On the 1440×810 shot: FE room about x 60–520, BE room 920–1385, courtyard opening 520–915 × 180–335, integration room 440–1010 × 335–650, the notch in front of it 480–960 × 670–760.

- **Back left** (behind the FE room): mostly under the order cards. Only y 140–185 shows. A bright glazed tower core, nothing that needs reading.
- **Back right** (behind the BE room, 920–1370 × 0–180): **in full view.** The BE tower's core rises here: black cladding, a wall of tiny status LEDs in a slow pattern, cooling fans that turn, steam, a mast with a blinking light.
- **Back centre** (690–920 × 0–180): the campus at dusk: the Atrium's glass hall glowing like a lantern with Prod's fig tree inside. Nearer, over the back edge of the courtyard, the LED board `DAYS SINCE LAST MERGE CONFLICT` with a big `0`.
- **The courtyard** (520–915 × 180–335), centre stage: paved half pale, half dark, two storeys down. Six to eight people in blue and green hoodies in a **tug of war** with a fat network cable; the knot sways over the line and never gets there. The tin-can telephone (`API`) spans it. The shuttle crosses above.
- **Left, right:** the campus far below, dark lawns, paths with lamp posts, a few golden trees. The towers' outer faces with lit window bands. Rivalry props on the outer sills: a flag per tribe.
- **Front:** the towers' façades under the front walls, two storeys down: the FE's white and glass with window blocks lit like big pixels, its `yotta.` in round glossy letters (about x 170–470); the BE's black with a green LED grid and `> yotta._` in monospace (about x 970–1300). In the notch the release gate and its violet line run out over a gangway to `main`.

### Inside

|             | Front end: light mode                                                                                                    | Back end: dark mode                                                                                                 |
| ----------- | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| Floor       | pale cool tiles with a faint layout grid; a big rounded "card" rug in the middle, like a UI component                    | near-black studded rubber with faint green circuit traces along the walls; a cable trench with a grate              |
| Walls       | glossy white panels, rounded corners, a blue light line; caps a mid blue-grey                                            | charcoal steel, slotted, a green light line; caps dark with a steel lip                                             |
| Kit, big    | a giant mouse pointer sculpture, a wall-size light/dark toggle, phone + tablet + desktop frames in a row, a colour wheel | three database drums with pipes, a half-height rack with moving LEDs, a cable waterfall, a huge fan, a CRT terminal |
| Counters    | white with a blue edge, darker top                                                                                       | black steel                                                                                                         |
| Slogan      | `PIXELS MATTER`, one pixel off, a spirit level on top                                                                    | `WORKS ON THE API`                                                                                                  |
| Inbox kiosk | `MAKE IT POP`                                                                                                            | `MAKE IT SCALE`                                                                                                     |
| Bin         | `TRASH`                                                                                                                  | `/dev/null`                                                                                                         |

- **The integration room:** light mode dissolves into dark mode in **pixel dither** over the columns round the seam: big square pixels (4 per tile side), left to right, the walls and caps switching hard at the seam. Above the back wall, both halves' kit push right up to the line and stop.
- **The git graph:** a blue line from the FE inbox past its keyboards, through the FE door, and a green one from the BE inbox through the BE door, about 0.14 wide, with commit dots; they run into the front of G and leave as one violet line to the ship hatch. One bend style (45°, like a git client). Medium contrast: it guides, it doesn't shout; no dot under a spawn.

### Light

Dusk. A low warm sun from the left, behind the front end: peach light over light mode. The back end is on the shadow side: cool blue-violet, with its own green line lights. Lit windows everywhere outside. It must stay readable: mean luminance about 100+ in the play area of the FE half, the BE half darker on purpose but every station and ticket there as clear as on the left.

## Running gags

| Gag           | Where                                                                                                          | Track     |
| ------------- | -------------------------------------------------------------------------------------------------------------- | --------- |
| Logo          | `yotta.` twice, on the façades under the front walls, two fonts                                                | World     |
| Segfault      | on the back wall's cap just on the dark side of the seam, head at the line                                     | Room      |
| Prod          | the lit fig tree inside the Atrium's glass, back centre                                                        | World     |
| The plan      | `1 BUILD IT > 2 ??? > 3 PROFIT` inlaid in the integration room's front wall top, a red arrow looping back to 1 | Room      |
| Moppy         | a cousin in the courtyard, crossing the line between the tribes                                                | Courtyard |
| Mom, MONOLITH | not here (as the storyline's table says)                                                                       | —         |

## Small gimmicks that move

In the background, a tile from play, still on `low`: the tug of war's sway; the shuttle; the fans; the LED wall's pattern; the blinking cursor in the BE's logo; someone on the FE's façade cradle nudging the `yotta.` a pixel to the left; **a paper plane** that glides from the front end to the back end now and then, and comes back crumpled as a ball (`400`); the conflict board that flickers to `1` and falls back to `0`.

## The six Overcooked lessons, for this level

| Lesson                                 | Here                                                                                           |
| -------------------------------------- | ---------------------------------------------------------------------------------------------- |
| The frame is full, at several heights  | BE core and conflict board at the top, the courtyard two storeys down, façades below the front |
| The room's edge is made of the setting | the towers' own walls and façades; the kiosks and the release gate as doors                    |
| Surfaces carry material and wear       | gloss, rubber, steel, dither; scuffs where people cross at the two doors                       |
| One place, one story                   | two themes, one line between them. Nothing that isn't FE, BE or the truce                      |
| Light does the composition             | warm left, cool right, the violet gate in the middle                                           |
| The outside connects to the play       | the branches run from the kiosks to the gate; the belts and the shuttle cross the tug of war   |

## Rules

The rules in the [level-environment skill](../../.agents/skills/level-environment/SKILL.md) hold, plus the five above, plus:

- **Colours:** `TRIBE` in `src/render/three/towers/levels.ts` (the ticket halves' own blue and green, and the merged violet). Tribe colours are accents on white or charcoal, never big saturated areas that compete with the stations. Keyboards are green too: keep the BE's green thin (lines, LEDs, text).
- **Light mode is not white paper.** Its floor and caps stay darker than every station top.
- **Dark mode is not a hole.** Its floor stays at about 0x353c45 or lighter on screen, so players, their shadows and dropped tickets read.
- **Belts and the shuttle are gameplay:** direction, which stop the shuttle is at and "about to leave" read at a glance, over anything decorative. Nothing covers a ticket on a belt.
- **No food, no city, no lift shafts.** Coffee mugs are fine.
- Other levels keep their look: check 5-1 The Atrium.

## Work split (round 1)

| Track         | Owns                                                                                                                                                                           |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Room**      | `rooms/twinTowers.ts`, `rooms/twinTowersRoom.ts` (+test), `roomModels/twinTowers.ts`, `setDressing/twinTowersWallTops.ts`, the `twinTowers`/`monorepoFloors` rows in `look.ts` |
| **Courtyard** | `towers/` (+tests) except `levels.ts`: the drop, the tug of war, the telephone, the conflict board, the belts' bodies and chevrons, the shuttle, the paper plane               |
| **World**     | `scenes/monorepo.ts` (+test), `setDressing/monorepo.ts`: façades and logos, tower cores, the campus at dusk, the Atrium lantern, the gangway beyond the gate                   |
| **Light**     | `atmosphere.ts` (+test), `stage.ts`, `WorldFx.ts`, `createLights` in `look.ts`                                                                                                 |

The Courtyard track owns everything over and under the yard (`towerSpans().yard` in x, from z = −5 to its front edge) at any height; World owns the rest of the outside. `towers/levels.ts` is shared and frozen.

## Done when

- [x] Squinting at the shot shows two halves, light and dark, and a line that joins them.
- [x] The storyline beat reads with no explanation: two tribes, one repo, merge in the middle.
- [x] It doesn't look like any other level, and not like a set of tiles.
- [x] The kiosks, the branches, the belts, the shuttle and the gate connect the outside to the play.
- [x] The running gags and the moving gimmicks are in place, findable, not distracting.
- [x] Stations are the most saturated things; dark mode is as playable as light mode.
- [x] Other levels unchanged (5-1 checked).
- [x] `npm run check` passes.

## How it went

**Round 1** (four tracks in parallel: Room, Courtyard, World, Light). **Critic: 7.3/10** (before 3; earlier levels got 6 to 6.5 after their round 1). It passed the squint test at 72×40 pixels. Against it: light mode was mid-grey, the merge was a knot, the violet line ended in the back end's tower, the campus was murk, the tug of war seemed to swim, `MAKE IT POP` hid behind a ticket, the plan was only numbers.

**Round 2** fixed those. **Room:** lighter caps, evening sun through the window, blue and green mirrored into the merge station, violet down the seam, kiosk signs outside the ticket cards, the plan in words. **Courtyard:** people on their feet, a taller shuttle cart with a bar-and-digit signal, both tin cans in view, a violet arrow into the merge station. **World:** one straight deck out past `main`, calm link windows, the Atrium's pitched glass roof with Prod as a silhouette, a lit campus building, lamp-lit paths, clumps of trees. **Light:** brighter outside, a violet pool at the merge station.

**Reusable:** `RoomDressing.shuttle` (a room draws its own shuttle), `ConveyorDressing.chevron` (belt arrow colours), `floods` in `atmosphere.ts` (soft area light that stays on low).

**Also fixed:** a queue with tiles at both ends of the map stacked its tickets halfway between them, in mid-air (this level's inboxes and 4-1's bug queues); it now stacks on the first one.

**Measured** (1440×810, SwiftShader): mean luminance 85 high and low (before 102; the critic asked for 90 to 96); light floor 149, dark floor 63; station saturation 0.35 to 0.66 in round 1. The Atrium's shot differs from its docs shot by no more than two fresh shots differ from each other.

## Leftovers

- The whole frame stays under the critic's 90: half the level is dark on purpose, and lifting it cost dark mode its character.
- The light floor's lit part (149) is slightly brighter than the keyboard tops (138 to 141); they win on colour, not on value.
- Riders jump to the far stop when the shuttle leaves (the sim does that), so a loaded cart dashes across to stay under them. A ride that really glides needs `People.ts` and `placeTicket` to follow the cart.
- Queued tickets show only at the front end's inbox, though both inboxes work.
- Checked on a real GPU only for the picture, two moments apart and without console errors. The frame rate is not measured, and nobody has played it yet.
