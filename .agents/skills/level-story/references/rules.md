# Rules

## The panels

| Panel  | Frame (width : height) | Good for                                      |
| ------ | ---------------------- | --------------------------------------------- |
| 0      | 2.34, very wide        | where are we: the place and the whole crew    |
| 1      | 1.59                   | two or three people, close                    |
| 2      | 1.81                   | the joke, with its prop                       |
| 3      | 2.12, wide             | what the level asks of you: show the mechanic |
| ending | 1.9226                 | one big prop or face, and where they go next  |

Set `aspect` to exactly that. Panels move only a little: a walk (`move`), a toss, a cheer.

## A picture

- **One thing per picture**, and you see it before you read anything. Cover the words: still clear?
- **People fill it.** Heads between a third and two thirds of the height. A camera at 0.8 to 1.3 high and 3 to 9 away, `fov` 24 to 37, looking slightly down or level. Low and close beats high and far: from the round's own camera it's just a screenshot.
- **The founders carry it with two players.** `founders` has four spots; spots 3 and 4 fill in at the sides. With one player the picture must still work: nothing hangs on spot 2 alone (a cheque held by two is held by a founder and Mom).
- **Faces to the camera**, turned to each other by 0.2 to 0.9 rad at most. A back is fine only when it is the joke.
- **Nobody stands in anything.** Check feet, walls, tables and each other. Floors have different heights: outside is often below 0.
- **Room for the words.** Bubbles sit in the corners (`spot`). Keep the corner you use empty of faces and lettering.
- **The level's world is the set.** Look for its best corner before you build a prop. Take away what blocks the view with `without`, or walk round it. Only build what the joke needs, with real lettering in marker pen or on a screen (`board`, `writing`, `shine`): big, few words.
- **Machines are real.** Lifts, belts, folding walls and wet floor come from the round: pose them with `Shot.round` (it changes a `GameState` that never ticks).
- **Light:** `key` 1.2 to 2. Night levels stay night: a face must read, the dark round it stays dark. `location.sky` and `haze` match the level.
- **A mechanic is caught in the act.** Walls half folded, a ticket falling into the chute: a still of a wall that is simply open teaches nothing.
- **People of the scene can't be removed** (`without` only takes named set pieces). Put the camera or the founders where nobody merges with them.
- **A sign or a lamp in front of lettering** reads as part of it. Move the camera until every word is whole.
- Segfault is in at least one picture per level, asleep.

## The words

- A caption states, a bubble answers. At most two per panel, about 30 characters a row, 56 at the very most, two rows.
- `tail` points at who speaks: `left` or `right` is where the speaker is below the bubble. Look at it.
- No line explains the picture. If it does, cut the line.
- The last panel teaches the level's new thing. The ending ends on where they go next.
- Names in the story: YOTTA, MONOLITH, Mom, Rev, Derek, Prod, Segfault, Moppy. Founders have no names.

## The code

- A film is data. A chapter's own cast and props live in `films/<chapter>Cast.ts` and `films/<chapter>Props.ts`. Reuse `cast.ts` and `props.ts`; build people with `person(...)`, or `withSleeves(createExtra(seed, materials), color, materials)` so hands aren't loose.
- A pose nobody else needs is a function: `pose: (pose, seconds) => { pose.leftHand = … }`.
- Don't touch another chapter's files, `StorySet`, `types.ts`, `cast.ts`, `props.ts` or the tests. Something shared missing or broken? Say so in your report and work round it.
- `docs/` and comments: plain words, short.

## Filming

```bash
npx vite-node scripts/filmStory.ts -- <level> <outdir> --port=<yours>               # five shots, 2 players
npx vite-node scripts/filmStory.ts -- <level> <outdir> --port=<yours> --shots=2,3   # only these
npx vite-node scripts/filmStory.ts -- <level> <outdir> --port=<yours> --page        # in the game, with words
python3 scripts/sheet.py <outdir>/sheet.png <outdir>/*.png                     # one sheet
```

It starts and stops its own dev server; Vite allows one per folder. In `/models.html?film&level=…&shot=…` (dev server) you can try a shot by hand.

## Checklist, per picture

1. Is it clear with the words covered?
2. Two founders in it, faces lit, nobody cut off at the edge or standing in something?
3. Do bubbles and captions miss every face and all lettering, and does the tail point at the speaker?
4. Is it this level and no other: its place, light and season?
5. Different from its neighbours in distance, height and side?
6. With 4 players and with 1: still good?
