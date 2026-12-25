# Rules for every track

What fourteen passes and their critics taught. Issue numbers don't matter; these came back again and again.

## The picture

- **Big shapes first, then silhouettes, then detail.** Do the squint test before adding anything small. If you have ten small props, replace them with two large ones.
- **A prop under 0.35 tile needs a reason.** On a long wall at most three clusters, each with one large silhouette. No sprinkling: not on wall tops, not on lawns.
- **No confetti.** No loose paper, leaves or notes scattered over the floor. The floor carries one graphic at most.
- **Two or three values that differ.** 5-2's floor, walls, caps and lawn shared one grey-brown, and nothing stood out. Rooms with different roles get different floors **and** different wall caps.
- **Walls are architecture, not blocks.** Continuous runs with one cap, one plinth and rounded or mitred corners. A row of separate blocks with gaps is the "bunch of tiles" look. Low front walls easily read as counters or railings.
- **The edge of the room is the setting.** The back wall is the backdrop's own wall: no strip of lawn between them.
- **Everything belongs to this place and moment.** Nothing from an earlier or later level unless the storyline calls it a callback.
- **Nothing that reads as cooking.** No food, catering, bars, crates or kegs. Check the misreads too: a boiler looked like a cooking pot, a sleeping cat like a roast chicken, a glass dome like a cake, a small garage with an arch like an oven. Mugs are fine.
- **Signs:** few, large, legible at 1:1 on the 1440×810 shot, or a symbol instead. Critics found unreadable or hidden signs in almost every round 1.

## It must make sense

- High up means high up: things below are far smaller, hazier and lower (a street on the 38th floor needed 0.6 scale and a deeper drop). Nothing from the street on a roof.
- Roads, paths, pipes and wires go somewhere, out of the frame or to a door.
- Doors are taller than a developer. Signs, lamps and wires hang from something you can see: there is no ceiling, so string a wire from wall to wall or use a bracket.
- People stand on their feet with a contact shadow, and do one readable thing.

## Camera and HUD (1440×810)

- **The camera looks down at 50°, so no window ever shows the sky.** Through a real window you would see the ground outside. For a view, stand a lit picture straight up behind the mullions (`scenes/hackathon.ts`), and use the part right of the order cards.
- **A level inside a bigger room needs one floor.** Let the surrounding floor run on flush with the play floor (`HALL_FLOOR_Y`, `horizonY`), or the level looks like a slab lying in it.
- The front strip shows about 1.2 tiles of ground. Where the ground is a storey down, use the façade below the slab: it is the best place for a big logo.
- Nothing taller than 0.6 in front of the level, and no people there.
- Keep anything that must be read out of:

| What        | x         | y       |
| ----------- | --------- | ------- |
| Order cards | 0–690     | 0–140   |
| SCORE       | 0–135     | 755–810 |
| Timer       | 1320–1440 | 755–810 |
| Mute button | 1370–1440 | 0–60    |
| Pause hint  | 640–800   | 770–800 |

- Two order cards reach 460, three 690, **four 920** (levels with design and full-stack orders). Look at the before shot.
- The player list (14–218 × 619–734) is hidden by default, but the scene tests still keep story props out of it.
- **Ticket cards float over stations and players.** A sign right behind the inbox is always covered: put it beside.
- Work out what the camera sees by projecting points, as the scene tests do. Don't guess.

## The mechanic's state

- **Colour the whole object, not a sign or the floor beside it.** 5-2's door had a `BUSY` board and a red floor disc, and a ticket card or a waiting player hid them exactly when somebody needed them. Turning the whole door red fixed it.
- **Shoot the mechanic in use,** with a player and a ticket card in front of it, and once free.

## Stations win

- Stations are the most saturated things on screen, and **every station top is brighter than every counter, cap and floor**. This failed in most round 1s. Measure it.
- Medium-grey caps; dark counters. White boxes, pale floors, tape and warm wood outshine stations quickly.
- No dark, sharp decal on the play floor: it reads as a hole. Floor graphics are medium contrast, never under a spawn.
- **Nothing hangs over players or the back row.** Pendants, wires and light strips crossed players' heads or back stations in five passes. Use wall washers or lamps behind the back wall's line.
- The level's mechanic reads at a glance: which way, open or shut, about to change. It beats every decoration. A tile that is solid must look solid.
- Background people: `SCENE_PERSON_SCALE`, about 30% greyer, a clear pose, a tile from the room. Black clothes at player size looked like extra players.

## Light

- **A light source is brighter than what it lights, and stands against something dark.** 5-4's bonfire first lost to its own glow on the floor, then sank into a pit wall of the same orange. Set targets as a relation ("the screen at least 50 over the floor in front, the pit wall under 55"), not as one mean per area: an area mean gets met by bleaching the fire or darkening everything else.
- **Lit from inside means unlit material** (`glow`) with a hot spot, not lighter paint on lit cloth.
- **A round may end in another picture than it starts.** `Atmosphere.day.byClock` turns the light with the round's clock (`dusk` colours the ground round the set). In 5-2 a painted sunset that comes down like a blind was worth a whole point; it only worked once the floor turned with the sky.
- Light is part of the one image: warm against cool, dark against lit. An even grade made 3-2 look flat.
- Aim for a mean luminance of 95 to 115. A level that is dark on purpose may sit near 85 if every station and ticket reads.
- The sun stands 38 to 44° high, so wall shadows don't swallow the back row. Keep the fill only slightly blue, or yellow stations go olive.
- Vignette about 0.35 with inner 0.7. Point lights cast no shadows and are hidden on `low`; `low` must still show the one image.
- Fog and motes stay outside the play area. White specks read as snow.

## Code

Deterministic: no `Math.random`, use `tileHash` with salts. Merge static geometry, instance repeats, no new shadow-casting lights. Work out positions from the map, never fixed coordinates. Purely decorative motion stops on `low`. Don't change another level's defaults.

**Build with** `ModelBuilder` in `kit.ts` (body, glow, glass). Read one neighbour, not all of them:

| You build           | Read                                                                                                              |
| ------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Room                | `rooms/types.ts`, then `rooms/twinTowers.ts`, `twinTowersRoom.ts` and `roomModels/twinTowers.ts`                  |
| World               | `scenes/types.ts`, then `scenes/monorepo.ts` (dropped ground, façades) and `setDressing/monorepo.ts`              |
| Moving walls, desks | `boardroom/` (folding walls) or `reorg/` (rolling partitions)                                                     |
| A drop or pit       | `atrium/` (a lobby at the bottom) or `towers/` (a yard)                                                           |
| Lifts               | `liftCars.ts`, `carShell` in `rooms/lowerFloorsRoom.ts`, `docs/plan/hypergrowth-environment.md` "Lift redesign"   |
| Light               | the `Atmosphere` interface in `atmosphere.ts` (comments explain each feature), then one preset near yours         |
| Pixel lettering     | `pixelText` in `reorg/models.ts`, `pixels` in `boardroom/models.ts`, `lettering` in `setDressing/businessPark.ts` |

**Hooks a room can fill in** (`RoomDressing`): `wall`, `floor`, `foundation`, `counter`, `wallTops`, `frontWallProps`, `swapModels`, `lamp`, `placeStory`, `movingTiles` (partitions, rolling desks), `gates` (turnstiles, meeting doors), `drops` (gaps), `conveyor` (belt bodies and chevron colours), `campus` (travelators and life in a drop), `shuttle`, `wet` (its own colours for a spill), `wetJoined` (neighbouring wet tiles become one puddle). `revolvingDoors` (5-2's cardboard drum).

**Scene props move by `alive`:** `breathe`, `purr`, `spray`, `sway`, `blink`, `peck`, `wisp`, `bob`, `spin`, `pace`. `hot` keeps small lights glowing. **Poses:** `idle`, `chatting`, `watering`, `mowing`, `phoning`, `carrying`, `sipping`, `smoking`.

**Atmosphere has** `day` (light that changes with reorg phases, or with `byStep` one step per phase that never goes back, such as a night), `wash`, `pools`, `sides`, `floods`, `accents`, `lamps`, `stationFill`, `rug`, `beams`, `shafts`, `beacon`, `sweep`, `snow`, `rain`, `petals`, `motes`, `glints`, `drop`. Reuse before you add.

**Tests:** copy the pattern of `scenes/monorepo.test.ts` and `rooms/twinTowersRoom.test.ts`: same scene every time, nothing on the slab, low in front, people a tile away, story props clear of the HUD, no sign or wire across a station on screen.

## Work economically

- **Read in one go, then write in one go.** Put the files you need in one or two commands; write a whole file per step, not twenty small edits.
- A shot costs about ten seconds; looking at one costs context. Shoot after a meaningful batch, look at the full frame first, then crop.
- `npx tsc --noEmit` and your own tests before a shot; prettier and eslint on your own files **by name**, at the end. Never the full `npm run check`: the lead runs it.
- In zsh, quote globs (`--include='*.ts'`) and write flags out in full: unquoted globs failed 140 times over these passes.
- Never sleep or poll to wait for another track. Report and stop; the lead resumes you.
- Never spread a big array into `Math.max` or `push`: it overflows the stack in tests. Use a loop.
