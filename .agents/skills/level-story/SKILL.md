---
name: level-story
description: Give levels their story, a four-panel opening comic and a one-panel ending, filmed live in the level's own 3D world, a chapter at a time, with one builder agent per chapter, a review of every picture and stacked pull requests. Use when the user asks for openings, endings, story pages, comic pages or "the story" of a level or chapter, or wants to change a line or a picture in one.
---

# Level story

A level's story is **words** (`src/sim/story/<chapter>.ts`) and **pictures** (`src/render/three/story/films/<level>.ts`), one picture per panel. `StorySet` films them live: the level's own world, no round, the players' own founders. The model is chapter 1: read `films/garage.ts`, `films/openPlan.ts` and `films/downTheHall.ts` and look at the pictures in `docs/game/story/1-garage.md`.

- [references/rules.md](references/rules.md): framing, text and code rules. Everyone reads it.
- [references/prompt.md](references/prompt.md): the prompt for a chapter's builder agent.
- `scripts/filmStory.ts` (repo root) films a level into PNGs, `scripts/sheet.py` puts them on one sheet.

## One chapter (a builder)

1. Read the rules, the chapter in `docs/plan/story-script.md`, its levels in `docs/game/storyline.md`, and the level's scene file (`src/render/three/scenes/`) and map for what stands where.
2. For each level: rough in all five shots, film them, look, move the camera. Then props and cast. Then words. Then `--page` for the words on the pictures. Then 4 players and 1 player.
3. Look at every picture yourself at full size against the checklist in the rules, and fix what fails. Expect three to five rounds a level; the first framing is never the one.
4. Docs: `docs/game/story/<n>-<chapter>.md` (copy chapter 1's), the pictures (`npm run screenshots -- --only=story-<id>`, then `--only=ending-<id>`), opened one by one because a busy machine can save the wrong page, and the level's "How it ends" in the storyline if the ending changed it.
5. `npm run check`, commit per level.

## Several chapters (the lead)

1. **Write the whole script first, yourself** (`docs/plan/story-script.md`). Agents that each invent their own chapter give four stories.
2. Do shared code yourself, before anyone starts, in its own commit: recurring cast (`cast.ts`), new poses, anything in `StorySet`. Agents only add files of their own chapter, which is what keeps the branches free of conflicts.
3. One worktree and branch per chapter from that commit, `node_modules` copied in. One agent per chapter, all at once, each with its own port.
4. Review each chapter yourself: **look at every picture**, don't trust a report. Send the list back to the same agent. Expect one such round per chapter. Judge the 4-player sheet as hard as the page: that is where people overlap and get cut off.
5. Stack: rebase chapter n+1 onto chapter n, run `npm run check` on every branch, push, and open each pull request with the previous chapter's branch as its base. Merge bottom up, by rebase.
6. One page with all pictures in order for the user, so that a full review takes minutes.
