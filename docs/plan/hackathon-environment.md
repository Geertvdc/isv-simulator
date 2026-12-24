# Hackathon environment pass

**Status:** done: three building rounds, 8.0/10 from the closing critic. Level 5-4 (`hackathon`, "Hackathon"), the last level of Big Tech and of the campaign, gets a hand-built world.

|        | Evening, high                                 | Evening, low                                      | Sunrise, high                                        |
| ------ | --------------------------------------------- | ------------------------------------------------- | ---------------------------------------------------- |
| Before | ![](images/hackathon-environment/before.webp) | ![](images/hackathon-environment/before-low.webp) |                                                      |
| After  | ![](images/hackathon-environment/after.webp)  | ![](images/hackathon-environment/after-low.webp)  | ![](images/hackathon-environment/after-sunrise.webp) |

| Critic's score | Before | Round 1 | Round 2 | Round 3 | With the last touch-ups |
| -------------- | ------ | ------- | ------- | ------- | ----------------------- |
| out of 10      | 3      | 7.2     | 7.5     | 7.9     | 8.0                     |

**Goal:** a stranger looks at the shot for two seconds and says "they're all camping indoors, round a bonfire made of computer screens". Squint and there is an orange heart, a ring of small coloured lanterns, and dark blue all round.

The map changed first, in its own commit: both lift cabins now open only to the front. The rest is render only (`src/render/`).

## The story in two sentences

To make the front end and the back end friends again, YOTTA throws a hackathon: everyone brings a tent into MONOLITH's old great hall, and every monitor the company ever owned goes on a pile in the sunken "collaboration pit", all playing the same video of a fire. The round starts in the evening and ends at sunrise, when the best hack turns out to be by two interns who quit to start a company.

## What the other levels do, and what this one must not repeat

| Level             | Its one image                        | So 5-4 doesn't                                                   |
| ----------------- | ------------------------------------ | ---------------------------------------------------------------- |
| 2-1 Seed Round    | a white loft at night, one lit logo  | put a big lit logo at the top; its night has no fire             |
| 2-2 Demo Day      | a black stage under one LED wall     | go black or show a stage: this dark is blue, its heart is orange |
| 2-3 On Call       | a grey basement with black racks     | fill the server room with rows of black racks                    |
| 5-1 The Atrium    | oak and charcoal round a deep atrium | show marble, or people down in the drop                          |
| 5-2 Design Sprint | open                                 | use a lawn, autumn leaves or sticky notes everywhere             |
| 5-3 Monorepo      | a light tower against a dark tower   | split the picture down the middle                                |

## Read it from the fixed front camera

22×12. Design room (the fort): columns 0–5, rows 0–6. The hall: columns 5–16. Server room: columns 16–21, rows 2–9. Empty corners outside the walls: back right (columns 17–21, rows 0–1) and front right (columns 17–21, rows 10–11).

```text
##W####II#BBKK###
#....#.1......#L#
W....#..........###TT#
W.......>>>>>v..#L#..#
#.3..#..^~~~~v==#....P     phase 2: == at columns 6 and 7 instead
#....C..^~~~~v..#..4.P
##.###..^~~~~v..#....#
#............v..C....X
G........____C.......#
#..KK.....CC....######
#......2........#
######TT##SS#####
```

On the 1440×810 shot, floor level: pit 610–830 × 350–473, belt 552–888 × 314–516, back wall's foot y 208 and its cap y ~170, back right corner 1060–1270 × 208–278, front right corner 1126–1385 × 608–707. A tile is 48 px wide at the back and 60 at the front; one unit of height is about 38 px.

- **The back:** four order cards hide 0–920 × 0–140. Left of 920 only a strip of about 30 px shows between the cards and the wall caps. **920–1370 × 0–170 is in full view:** the windows.
- **The camera looks down at 50°, so through a real window it would only see the ground outside.** The view is therefore a lit picture standing straight behind the mullions.
- **Left and right of the level** the hall's floor shows: about 4 tiles wide at the back and 1.5 at the front. Two tents fit on each side.
- **Front:** 1.2 tiles of floor (y 710–810), low things only.

## The big pieces

1. **The bonfire** (centrepiece). A cone of old monitors, CRTs at the bottom and flat screens on top, rises out of the pit: foot 1.1 under the floor, top at most `FIRE_TOP` (1.9) over it. Every screen plays flames. The pile stands toward the back of the pit; it may cover the pit's own back edge but **not the belt behind it**: project it. The glow falls on the dark timber round it, brightest at the pit's edge and gone about 4 tiles out.
2. **The hall:** night blue, and one floor. The hall's floor runs on, flush with the play floor, past the walls and under the tents (`HALL_FLOOR_Y`), so the level is a part of the hall and not a slab in it.
3. **The tall windows** along the whole back, from the back wall's cap to 4.4 high, with slim dark mullions about every 1.6 tiles. In them, one continuous painted view: the sky, the Atrium lit like a lantern with Prod's tree in it, 5-3's two towers, one light and one dark. Evening is deep blue with small warm lights; first light has a rose band low down; at sunrise the sky is peach and gold with the towers dark against it.
4. **Five tents**, each one clear silhouette about 2 tiles wide and 1.4 to 1.9 high, lit from inside in one colour (`TENT`).
5. **The two side rooms:** left a **blanket fort** (blankets hung over a frame, string lights along its back wall, a quilt for a floor), right the **server room** (white steel panels, a pale floor, cold light, one bank of the event's servers).

| Tent             | Shape                                                                                 | Colour          | Where                                                                 |
| ---------------- | ------------------------------------------------------------------------------------- | --------------- | --------------------------------------------------------------------- |
| Garage           | canvas ridge tent with a little roll-up door                                          | warm yellow     | left, back                                                            |
| Startup          | black dome with a strip of LED wall across it                                         | violet          | left, front                                                           |
| Big Tech         | one dome, left half white, right half charcoal, a fat zip down the middle             | blue and green  | back right corner, in front of the windows: the largest, in full view |
| Enterprise       | a glass meeting room, a sleeping bag in it, the light over its door says "in session" | red             | right, back                                                           |
| Scale-Up         | a fort of flat brown desk boxes, light through the cracks and the hand holes          | amber           | right, front                                                          |
| The interns' den | a bedsheet over two office chairs, one lamp, a cardboard `YOTTA` in marker pen        | small warm bulb | front right corner                                                    |

**Colours** (`bonfire/levels.ts`): night 0x141d38, hall floor 0x232b45, timber 0x5b4436, fort plum 0x4a4272, server 0x9fb2c4, fire 0xff8a2b. The tents' colours are light, not paint: a tent is mostly dark with a glowing inside.

### Inside

- **Hall floor:** wide dark timber boards, warmer toward the fire. **Fort:** a quilt of large patches in plum, navy and dusty blue, one graphic, low contrast. **Server room:** pale cool tiles, the coldest and lightest floor.
- **Walls:** the hall's back wall is one run of dark panelling, the windows' own sill. The fort's walls are one line of draped blankets with soft folds and a pole at each corner. The server room's are smooth white panels with a cold light line. Three wall kinds, three caps, none brighter than a station.
- **Inbox:** the idea wall: a big glowing light bulb beside the inbox tiles (ticket cards cover what is right behind them) and a few large cards. The plan hangs there in the interns' handwriting.
- **Ship:** the demo desk: two big red buttons' worth of desk and a presenter's screen facing the judges.
- **Counters:** the pair at (10–11,9) is a **paddling pool**: an inflatable ring with an overclocked computer cooling in it and a board across it to put tickets on; its water is what leaks onto (9–12,8). The other counters are flight cases.
- **The belt** is MONOLITH's: black steel, bronze edges, amber chevrons, its worn logo once.
- **The lift** is `ELEVATOR PITCH`: a cardboard sign over each cabin.
- **The folding walls:** walnut leaves on castors, one half hinged to the fort's wall at (5,4), one to the server room's wall at (16,4). Folded in, a half is a slim stack against its wall. During the warning a lamp on the leaf blinks and the wall starts to unfold, driven by the tick. Shut, it is wall height, unmistakably solid.

### Light

Night. The key is a dim blue moon, the heart is the fire, warm on everything that faces it. Tents and the server room are pools of their own. Stations and tickets read as well as in any other level. `day.byStep` has three stages: evening, first light, sunrise with a low gold sun from behind the windows, long soft bars on the floor. Frame mean about 75–90 in the evening and 95–110 at sunrise. On `low`, which hides point lights, the glow on the floor and a flood must still show the orange heart.

## Running gags

| Gag      | Where                                                                                                                                                             | Track |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| Logo     | on the Garage, Startup and Scale-Up tents in their era's style; marker pen on cardboard on the interns' den. Enterprise has IN SESSION and Big Tech its two icons | World |
| Prod     | the tree in the Atrium lantern, in the windows                                                                                                                    | World |
| Segfault | asleep in the big trophy cup on the judges' table, front right                                                                                                    | World |
| Mom      | at the judges' table, holding up a score card with a 10                                                                                                           | World |
| The plan | on the hall's front wall, `1 BUILD IT 2 ??? 3 PROFIT`                                                                                                             | Room  |
| MONOLITH | the worn letters on the belt                                                                                                                                      | Fire  |

## Small things that move

The flames, screen by screen, and now and then one screen that shows a cursor or a cat video for a second; sparks (square pixels) rising from the pile; **the outage: every monitor goes blue at once** and the glow with it; the walls folding; a sleeping bag that snores; Moppy's cousin bumping round a sleeper; a hand out of a tent with an empty mug; a phone alarm that lights up and is hit; one sleepwalker with a mug; the sky.

## Rules

[The skill's rules](../../.agents/skills/level-environment/references/rules.md) hold, plus:

- **Orange belongs to the fire.** No other large orange area; tents glow, they don't compete.
- **It reads as screens, not as wood.** Bezels, stands and cables; flat pixels for flames, no realistic fire. And never as a barbecue: no logs, no pot, no marshmallows.
- **Dark is not empty and not black.** No area of the hall under luminance 22.
- **No confetti:** two clusters of sleeping bags, not twelve.
- Players cross in front of the fire all the time: sparks and glow never cover them.

## Work split (round 1)

| Track     | Owns                                                                                                                                                                                  |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Room**  | `rooms/campout.ts`, `rooms/campoutRoom.ts` (+test), `roomModels/campout.ts`, `setDressing/campoutWallTops.ts`, the `campout`/`campoutFloors` rows in `look.ts`                        |
| **Fire**  | `bonfire/` (+tests) except `levels.ts`, `hallLife.ts` and `hallLife.test.ts`: the pit, the pile, the flames and the outage, the glow on the floor, the belt's body, the folding walls |
| **World** | `scenes/hackathon.ts` (+test), `setDressing/hackathon.ts`, `bonfire/hallLife.ts` (+test): hall floor, windows and sky, tents, den, judges, sleepers and what moves among them         |
| **Light** | `atmosphere.ts` (+test), `stage.ts`, `WorldFx.ts`, `createLights` in `look.ts`                                                                                                        |

`bonfire/levels.ts` is shared and frozen.

## Done when

- [x] Squinting shows an orange heart, small coloured lanterns round it and dark blue.
- [x] The storyline beat reads with no explanation: a company camping indoors round its old screens.
- [x] It doesn't look like any other level, and not like a set of tiles.
- [x] Both lift cabins are walled in and open only to the front, in both phases.
- [x] An outage turns the whole fire blue, and the partition's change of lane reads before it happens.
- [x] The night goes from evening to sunrise and never back.
- [x] The running gags and the moving things are in place, findable, not distracting.
- [x] Stations are the brightest, most saturated things in the play area, in all three stages of the night.
- [x] Other levels unchanged (5-3 and 2-1 checked, and Demo Day's spills).
- [x] The closing critic has given a final rating.
- [x] `npm run check` passes.

## How it went

**Round 1** (four tracks in parallel: Room, Fire, World, Light). **Critic: 7.2/10.** The picture passed all four first-look questions. Against it: the floor outshone the fire, sunrise was one orange sheet, the tents were painted instead of lit, the front of the fort and the folding walls didn't look solid, the server room was too pale.

**Round 2** (the same agents, Fire took over the light). **7.5/10.** It fixed most of the list: solid bolsters, readable folding walls, a paddling pool that isn't a life ring, a sunrise told by the windows. But the score hardly moved. The numbers asked for were area means, and they were met by making the floor darker, which cost the hall its warmth, while the pit had turned as orange as the fire in it.

![Round 2](images/hackathon-environment/round-2.webp)

**Round 3** (an extra round, at the user's request; six issues chosen for what would move the score). **7.9/10.** Screens in dark frames in a dark pit, unlit lantern cloth with someone's shadow in it, the warm pool of light back, four campers awake round the fire, a real puddle that leaks from the pool, a cloud diagram on the server room's floor. The critic: this round "finally delivered the brief's one image, because its list was short and aimed at the picture instead of at defects"; a fourth would bring 0.1 to 0.2, no more than its own margin.

**Touch-ups** after that rating, by the lead: the fire lights its own pit, a thinner edge on the puddle, Enterprise a little calmer.

**Reusable:** `day.byStep` (light that goes one way, a step per phase), `floods` parts `fire`, `fort` and `server`, `mullions`, `RoomDressing.wet` and `wetJoined` (a spill as one puddle), belt chevrons that stand still in an outage, a painted view standing right behind the windows, a hall floor flush with the play floor.

**Measured** (1440×810, SwiftShader, evening): frame mean 75 high; fire's middle screen 175 to 183, the floor in front of the pit 128 to 135, the pit's walls 42 to 48; hall floor 96, server floor 94; light-topped stations 143 to 191 against counters 78 to 125. 5-3 and 2-1 differ from their shots before this pass by 1.75 and 1.55, which is animation noise.

## Leftovers

- The frame's mean is 75 in the evening and 87 at sunrise, the lower end of the target and under it. Lifting it takes the dark from between the lanterns.
- On low at sunrise the light bars on the floor hardly show; the windows tell the morning.
- The campers are small and at the very edge of the frame.
- The spill has no dry state on this level: the sim keeps it slippery all the time, so it always shows its wet look.
- Started and watched in a real round without errors, but in a hidden browser pane at about 2 frames a second: how smooth it runs is not measured, and nobody has played it yet.
