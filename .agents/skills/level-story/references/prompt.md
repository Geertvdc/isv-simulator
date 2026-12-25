# Prompt for a chapter's builder

> You build the story pages and endings for **chapter N: <name>** (levels `<ids>`) of a couch co-op game. Work only in the worktree `<absolute path>` on branch `<branch>`; use absolute paths, never touch another checkout. Your port is `<port>`.
>
> Read `.agents/skills/level-story/SKILL.md` ("One chapter") and its `references/rules.md`, then your chapter in `docs/plan/story-script.md`, and follow them. Look at chapter 1's pictures first: that is the quality bar, and the reader should think one hand made both.
>
> Words may get shorter or funnier; keep each beat, what the last panel teaches and what the ending hands over. Improve a picture idea when the level's world offers a better one, and say so.
>
> Files: `src/sim/story/<chapter>.ts`, `films/chapter<Chapter>.ts`, one film file per level, `films/<chapter>Cast.ts`, `films/<chapter>Props.ts`, `docs/game/story/<n>-<chapter>.md`, your levels in `docs/game/storyline.md`, your images. Nothing else.
>
> Several agents share this machine: one browser at a time, stop what you start and nothing else, no other dev servers. Run only affected tests while you work (`npx vitest run src/render/three/story src/sim/story src/flow src/sim/scene`), and typecheck and lint at the end; the lead runs the full suite. Commit per level, don't push.
>
> Done when every picture passes the checklist with 1, 2 and 4 players. Report: the final words per panel, where you left the script, anything shared that was missing, and what you are least happy with. Leave the final sheets (one per level, with words, and with 4 players) in `<outdir>`.
