---
name: level-environment
description: Give one level a hand-built, story-telling world (Overcooked-style environment art pass) built round one unmistakable image, with parallel builder agents, a critic review, a second round by the same agents and a closing critic that gives the new rating. Use when the user asks to improve a level's theme, environment, surroundings, set dressing or "make level X look like Overcooked", or to do the next level.
---

# Level environment pass

You lead: you pick the idea, write the brief, do the shared plumbing, commit and judge. Builder agents build. One level per pass.

- [references/rules.md](references/rules.md): what every builder and the critic must know (camera, values, code hooks). You read it too.
- [references/prompts.md](references/prompts.md): templates for the shared instructions, the tracks, the critic, round 2 and the final rating.
- `scripts/shoot.sh` takes shots and cleans up its own server; `scripts/look.py` makes contact sheets, squint tests, crops and measurements.

**The best models are 5-2 Design Sprint's second pass** (`docs/plan/design-sprint-environment.md`: 2.5 → 7.5 → 8.5 → 9) for how far one image and one material can carry a level, **and 5-3 Monorepo** (`docs/plan/monorepo-environment.md`): 7.3/10 after round 1 where every other level got 5 to 6.5, with 5 agents and about 190 model turns where 5-2 took 9 agents and about 870. **The anti-model is 5-2 Design Sprint's first pass**, which the user called the worst in a while: its critic gave it 6/10, no worse than levels the user liked, so a critic's score alone doesn't tell you the level works. The second pass threw it all away and started from one sentence ("an office made of cardboard, in production"), with one shared kit of marks (`prototype/craft.ts`) so that four builders worked in one hand. **When the user dislikes a pass, start over from a new image; don't polish.**

## What the user wants

Their words over fourteen passes, as standing orders:

- **A real place, one whole, one theme.** Not "randomly placed 3D objects", "a bunch of tiles put together" or "planting separate items in the level". The theme must be visible without explanation.
- **Unique.** No level may look like another. One-off props are fine; reuse is not a goal.
- **It fits the level's description and the story**, checked against all the other levels.
- **Small gimmicks in the background** and generous detail round the level. The user notices when that drops off.
- **The mechanic is a real thing.** 3-2's lift as blue squares "feels like teleporting"; as a car with doors it worked.
- **It makes sense physically.** They spotted bicycles parked on a high floor, roads that stop in nowhere and lift doors too low to walk through.
- **No cooking look.** Software and office, garage to enterprise.
- **Work on your own.** Don't stop for references, plan approval or choices you can make. Come back when the critic's points are fixed.

When the user reacts to a level, add the lesson here or in `rules.md` in the same branch.

## 1. Find the one image (you, before anything else)

1. `git fetch origin && git rebase origin/main`: the previous level may just have landed. Look at `git branch -a` for unmerged passes that touch the same files.
2. Read the level's entry in `docs/game/storyline.md`, the entries on both sides of it, and the table "One image per level". Read the level's entry in `docs/plan/phase-23-level-redesign.md` for notes left for this pass.
3. Take the before shot, plus one of each of two other levels to compare with at the end, and make one contact sheet of all levels from `docs/game/images/levels/`. Look at both. These shipped shots are your references, plus any images the user attached (`sips -s format png` converts `.avif`). Don't ask for more.
4. Write down **one sentence that is a picture**, not a topic. "A light tower and a dark tower forced to merge in the middle" is a picture. "A design studio in autumn" is a topic.

The image must pass all of these, or find another:

- **Two seconds:** someone who has never played says what is going on.
- **Squint:** at 72×40 pixels two or three big shapes of clearly different value or colour remain. You can say which.
- **Unique:** it is not in the table for any other level.
- **It is the play area,** not a backdrop: floor, walls, the level's gimmick and the light carry it. A picture that only exists behind the back wall is hidden by order cards.
- **It explains the mechanic:** the floor, the doors or the centrepiece show why the level plays as it does.
- **The joke works without reading.** Text is the second layer.

Then name **three to five big pieces** that build it, and one centrepiece gimmick that moves. Everything else is support.

## 2. Walk through it (you, on paper)

Imagine walking in from the street and out again. For each piece in the plan: how did it get here, who uses it, what floor are we on, where does this road or door go, would a person fit through it, what holds it up? Fix or drop what has no answer. Do the same for the mechanic: what real object is it, and what does it look like while it moves, warns and is out of order?

**Map changes.** A pass is render-only by default. But when the real object needs it (a lift car needs walls, a door needs a way in), you may change the map: the user has agreed to that twice. Do it yourself, first, in its own commit: every phase's map file, the tests, `npm run sim -- --calibrate --level=<id>`, `docs/game/levels.md` and the phase-23 entry. Never change rules or balance for looks.

## 3. Write the brief (`docs/plan/<level>-environment.md`)

Copy the structure of `docs/plan/monorepo-environment.md` and stay **under about 2,500 words**. 4-3 and 5-1 took nearly 5,000 and scored lower. In order:

1. Status and an empty before/after table, with a row for the critic's scores: before, round 1, final.
2. **Goal:** the one image, as what a stranger says after two seconds, and the story in two sentences.
3. **What this level must not repeat,** from the neighbours and the image table.
4. The map read from the camera, with the screen rectangles of each area: back left, back right, back centre, centrepiece, sides, front, inside. Say what the order cards hide on this level.
5. Big pieces, materials and three to five colours with hex values. Then the light.
6. Running gags with positions: the logo, Segfault and one more at least.
7. Moving gimmicks, five to eight.
8. Work split with exact files, and "Done when" boxes that start with the squint test and the storyline beat.

**Never set prop quotas** ("at least 24 wall-top props", "14 face pieces"). 5-2's brief did, and got forty small props and confetti. Ask for detail as clusters with one large silhouette each, and as gimmicks that move.

If you sharpen the story, change `docs/game/storyline.md` in the same commit.

## 4. Plumbing (you)

So that agents never touch the same file:

- Themes in `src/render/mapLook.ts` (`LEVEL_LOOKS`, with `scene: '<id>'`), rows in `look.ts`, an entry in `WALL_DECOS` in `mapShape.ts`.
- A stub scene and a stub room, each with its registry line (`scenes/index.ts`, `rooms/index.ts`).
- A folder for the centrepiece (`towers/`, `atrium/`, `reorg/`, `boardroom/` are the examples) with a small frozen `levels.ts`: shared heights, spans, colours, all worked out from the map.
- Missing hooks in `rooms/types.ts`. Check the list in `rules.md` first: most mechanics already have one.
- Screenshot scenes for every reorg phase and for the centrepiece mid-move, in `src/sim/sceneCatalog.ts` (`reorgScene` is the pattern). Agents can't judge motion without them. `shoot.sh` matches names by substring, so `levels/<id>` also takes `levels/<id>-sunrise`.

`git show 453d687` is a complete example. Typecheck, lint, test, then commit brief and plumbing together.

## 5. Round 1: three or four builders in parallel

| Track           | Owns                                                                                               | Builds                                                                                          |
| --------------- | -------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| **Room**        | `rooms/<theme>*.ts`, `roomModels/<theme>.ts`, `setDressing/<theme>WallTops.ts`, its `look.ts` rows | Floor first, then walls as continuous architecture, big kit, inbox, ship and bin as story doors |
| **Centrepiece** | the level's own folder, except the frozen `levels.ts`                                              | The level's gimmick and everything over and under it. Skip this track if the level has none     |
| **World**       | `scenes/<id>.ts`, `setDressing/<id>.ts`                                                            | Big backdrop shapes, façades or ground, sides, front strip, background people                   |
| **Light**       | `atmosphere.ts`, `stage.ts`, `WorldFx.ts`, `createLights` in `look.ts`                             | One preset, then a tuning pass on the finished picture                                          |

- Fill in the shared instructions from `prompts.md` once, as a file in your scratchpad. Each track prompt then holds only its files, ports and its work **in order of importance**, big shapes first. Spawn all in one message, in the background, in this worktree.
- **Light builds its preset, reports and stops.** Resume it when Room, Centrepiece and World are committed. In 5-3 it sat polling for ten minutes, and in 5-2 it chased half-built colours from message to message.
- Builders never commit. When one reports: look at its shot yourself, lint and test its files, commit exactly its paths. A commit that takes a shared file (`look.ts`) must still build.
- Pass a request from one track to another with one message. If it is an old bug outside every track, fix it yourself.
- **Commit every track the moment it lands.** Nearly every pass before 5-3 hit the 5-hour usage limit at least once. After a limit: check `git status`, resume each stopped agent with `SendMessage` and where it stopped. Don't start new ones, their context is saved.

Before you call the critic, look at the combined shot and its squint version yourself. If the one image isn't there, send that back first: a critic polishes what exists.

## 6. One critic

Use the template in `prompts.md`: one agent, no edits, at most **12 issues**, few big fixes over many small ones, and removing things counts as a fix. It answers the user's questions (real place, unique, theme in two seconds, makes sense physically) before it scores.

## 7. Round 2: the same agents

Resume the round 1 builders with `SendMessage` and give each its share of the critic's issues: keep-list, regions, numbers. They know their files already; fresh agents spent 20 to 40 tool calls finding out. Watch the critic's numbers: a mean over an area gets met the cheap way (5-4 darkened the floor instead of brightening the fire, and lost its warmth), so pass on a relation between two things and the look it must keep. Give Light's fixes to the Centrepiece track, so three agents are enough, and let it tune the light last, when the other two are committed. Start a fresh agent only if the old one can't be resumed.

Fix every issue the critic raised, or list it under leftovers with the reason. Compare the new shot with the critic's list yourself before you go on.

## 8. The final rating (always)

The user wants to know what the level scores now. When round 2 is committed, light included, resume the round 1 critic with `SendMessage` and the final template in `prompts.md`. The same critic keeps the same yardstick, and already knows the level. If it can't be resumed, start a fresh one with the first critic's report and the round 1 shots.

- It takes its own fresh shots and scores before it checks its old list, so that a list of ticked fixes doesn't set the score. A score may stay the same or go down.
- It returns the new score next to the old ones, which issues are really fixed, what got worse, and at most **5** remaining issues.
- **Under 7, something got worse, or the critic says the one image itself is still weak:** one more round, then the critic scores again. Never more than one extra round: after that, report the score as it is.
- **Make the extra round short and aimed.** Ask the critic for at most 6 issues "chosen for what would move the score most, not for tidiness". In 5-4 round 2 worked through 12 defects and gained 0.3; round 3 did 6 things for the picture and gained 0.4 (3 → 7.2 → 7.5 → 7.9, and 8.0 after three small touch-ups). It put a fourth round at 0.1 to 0.2, within its own margin.
- **7 or higher:** fix what is quick, list the rest under leftovers. If a late fix visibly changes the picture, have the critic score again, so the rating is of what ships.
- Report the critic's number as given. Never estimate or round it up yourself.

## 9. Finish

- `npm run check` with everything in.
- Final shots: every phase on high, the level on low, and at 1440×900 (the user plays on a MacBook too). Two other levels against shots you took of them before you started, with `look.py diff`: 1.5 to 3 is animation noise, more needs a look. Don't compare with the docs images, they are 3 to 4 off by themselves.
- Watch it live once in the browser for motion and console errors: menus need keys held for half a second, and the browser pane may draw almost nothing. To judge motion, film it: a temporary scene with a few hundred `ticks` and scripted `input`, shot in a row with `launchChrome` from `scripts/cdp.ts`. Film on high, `low` stops the decoration. Then stop every server you started.
- Images: `docs/game/images/levels/<id>.webp` (and one per phase), before and after in `docs/plan/images/<level>-environment/`.
- Docs: the brief (table, status, rounds, numbers, leftovers, ticked boxes); the storyline entry, its gags row, its row in "One image per level" and the list of briefs; `docs/game/levels.md` if the map or its text changed.
- Send before and after. Say the critic's scores as "before → round 1 → final" with its one-paragraph reason, what was not checked (a real GPU, playing it), and what is left over. Then offer to ship.
- **On "ship it", follow `.agents/skills/ship/SKILL.md` by reading it.** Don't rely on `/ship`: Claude Code has a built-in of that name. 5-2's "Ship it" ended in that clash, and its work never reached main.
