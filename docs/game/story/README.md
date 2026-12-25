# The story, picture by picture

Every level with a story has a **story page** before its first round (four panels, filmed live in the level's own world with your own founders) and an **ending** after its first win (one big panel, which says where YOTTA goes next). This folder shows them, one file per chapter, in campaign order. What happens and why is in the [storyline](../storyline.md); how to make one is in the [level-story skill](../../../.agents/skills/level-story/SKILL.md).

- [Chapter 1: Garage](1-garage.md)
- [Chapter 2: Startup](2-startup.md)
- [Chapter 3: Scale-Up](3-scale-up.md)
- [Chapter 4: Enterprise](4-enterprise.md)
- [Chapter 5: Big Tech](5-big-tech.md)

|             | Words                              | Pictures                                            |
| ----------- | ---------------------------------- | --------------------------------------------------- |
| Per chapter | `src/sim/story/<chapter>.ts`       | `src/render/three/story/films/chapter<Chapter>.ts`  |
| Per level   | `page`, `ending`, sometimes `loss` | `films/<level>.ts`: `location`, `page`, `ending`    |
| Shared      | `src/sim/story/types.ts`           | `story/cast.ts` (Mom, Rev, Derek), `story/props.ts` |

`?scene=ending-<level id>` shows an ending. A page plays the first time a level is picked, and down on its briefing plays it again.
