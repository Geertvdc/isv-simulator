# Prompt templates

Fill in `<…>`. `S` is the lead's scratchpad, `SK` is `.agents/skills/level-environment`.

## Shared instructions (`S/COMMON.md`, written once)

```text
# <level> environment: instructions for every agent

Repo (a git worktree, work ONLY here): <absolute path>
Read first, in one command: AGENTS.md; the brief docs/plan/<level>-environment.md (the contract); SK/references/rules.md; the level's entry in docs/game/storyline.md; <folder>/levels.ts (shared, frozen).
Look at: <before.png>; S/sheet.png (all shipped levels); <user's images>.

THE ONE IMAGE: <the sentence>. Big pieces: <three to five>. Bold beats detailed.
THE USER ASKED: "<their words, verbatim>"
ANTI-REFERENCE: docs/plan/monorepo-environment.md, "Why 5-2 fell flat".

- Do NOT commit, stash, switch branch or touch git state. The lead commits.
- <n> tracks work here at once: <track: files, …>. Edit ONLY your own files. Ignore errors in theirs. What you need from them goes in your report.
- Render only: nothing in src/sim, maps or balance.
- Shots (starts and stops its own server): SK/scripts/shoot.sh <port> <cdp> S/<track> levels/<id> [--low]
- Shots take turns (Vite allows one dev server per checkout). shoot.sh waits for you: don't start your own server, and don't kill another track's.
- Check with SK/scripts/look.py: squint, crop, stats, sheet, diff.
- Order of work: big shapes, shot, squint test, silhouettes, shot, detail. Judge like an art director.

Report, short: what you built per area, files, final shots (high and low), honest weaknesses, needs from other tracks, test and lint results.
```

## A track prompt (spawn as `general-purpose`, in the background)

```text
You are the <ROOM> track for <level>. Read S/COMMON.md first and follow it. Ports: vite <51N1>, cdp <93N1>. Out: S/<track>.
You own: <exact files>.
In this order of importance:
1. <the part of the one image this track carries: what, where on screen, size, colours, what it must beat>
2. <next biggest piece>
…
Known traps here: <from the before shot and the map: what order cards hide, which stations are at the back, where the drop is seen>.
```

Give measures, not adjectives: screen rectangles, tile sizes, hex colours, luminance. For Light add: "Build the preset and its tests, report, and stop. You will be resumed for the final tuning."

## The critic (one `general-purpose` agent)

```text
You are an exacting game art director reviewing <level>. You may NOT edit the repo or touch git. Write only in S/critic.
Read S/COMMON.md, the brief, SK/references/rules.md, and this level's and its neighbours' entries in docs/game/storyline.md.
Take fresh shots: high, low, each phase and the mid-move scene. Compare with the before shot and S/sheet.png.

First answer, in one line each, looking only at the picture:
- What is this place, and what is going on? (as a stranger, after two seconds)
- What is left in the squint version?
- Which other level does it look most like?
- Does it feel like a real place or like items planted on tiles? What makes no sense physically?
- Which small thing in the background makes you smile?

Then return:
1. A score out of 10, before and after, with one paragraph. A level that fails one of the first four answers can't score above 6.
2. What is good and must stay.
3. At most 12 issues in priority order: shot and region (x0,y0,x1,y1), why it matters, a concrete fix with numbers and colours. Prefer few, big fixes. Removing things is a valid fix.
4. Measurements: whole frame, floors, caps, counters and every station top (look.py stats). Are stations the brightest and most saturated?
5. The fixes in <three> chunks that share no files: <track: files>, each with "done when".
Weak spots the builders reported: <list>.
```

## Round 2 (`SendMessage` to the round 1 agent)

```text
Round 2 for the <ROOM> track. The critic scored <n>/10. Same rules, ports and files (COMMON.md); <who else works on what>. Do not commit. Critic's crops: S/critic/<…>.
KEEP: <list>
FIX: <this track's issues, verbatim: region, why, numbers>
```

## The final rating (`SendMessage` to the critic, after round 2 is committed)

```text
Round 2 is committed. Give <level> its final rating. Same rules as before: no edits, no git, write only in S/critic/final.
Take fresh shots: high, low, each phase and the mid-move scene. Put before, round 1 and now side by side with look.py sheet.

In this order:
1. Answer the five stranger questions again from the new picture alone, before you open your old list.
2. Score before, round 1 and now out of 10 on one scale, side by side. The same cap holds: failing one of the first four answers means no more than 6. Don't reward effort: the same or a lower score is a valid answer. One paragraph on why, and what would earn the next point.
3. Your round 1 issues, one line each: fixed, partly or not, as seen in the shots, not as reported.
4. What got worse since round 1, including anything on your keep-list.
5. At most 5 remaining issues in priority order, with region, fix and the track that owns it.
Leftovers the lead already knows: <list with reasons>.
```
