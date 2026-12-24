# Tickets and events

Everything that can happen in a round: the kinds of orders, what goes wrong, and how it's scored. For the stations themselves see [Stations](stations.md).

## Orders and tickets

Every order on the bar at the top has a ticket waiting in a queue. The card shows the order's kind, the stations its ticket needs in order, and the time left.

![The order bar: features, a feature with review, bugs and an incident](images/mechanics/orders-bar.webp)

| Kind                    | Card                    | Steps         | Waits in                 | Time       | Shipped                   | Runs out |
| ----------------------- | ----------------------- | ------------- | ------------------------ | ---------- | ------------------------- | -------- |
| **Feature**             | White, "FEATURE"        | K → T → P     | Inbox                    | 75 s       | 20 + up to 10 speed bonus | −10      |
| **Feature with review** | White, purple R         | K → R → T → P | Inbox                    | 75 s       | 20 + up to 10 speed bonus | −10      |
| **Bug**                 | Red, "BUG"              | T → K → T → P | Bug queue                | 45 s       | 0                         | −20      |
| **Incident (hotfix)**   | Bright red, "INCIDENT!" | K → P         | Bug queue, first in line | 30 to 35 s | 20 + up to 10 speed bonus | −30      |

- The **speed bonus** is 10 points when shipped right away, going down to 0 as the timer runs out.
- When an order runs out its penalty is taken and its tickets still waiting in a queue leave it. Its tickets already out in the office turn **expired** (greyed out): they can't be worked, built, merged or shipped any more, only carried, thrown and binned.
- More players means features come faster (1.7× for two, 2.3× for three, 2.8× for four), more can be open at once, and the star targets go up by the same factor.
- Ticket titles ("Center a div", "Add AI to it", "Upgrade to YAML 2") are flavour only. Add your own in `src/sim/content.ts`.

## Features

The basic job: grab a ticket from the inbox, code it at a keyboard, test it at a test bench, build it in the pipeline, ship it.

| Code                                       | Test                                        |
| ------------------------------------------ | ------------------------------------------- |
| ![Coding](images/mechanics/work-code.webp) | ![Testing](images/mechanics/work-test.webp) |

| Build                                             | Ship                                    |
| ------------------------------------------------- | --------------------------------------- |
| ![Building](images/mechanics/pipeline-build.webp) | ![Shipping](images/mechanics/ship.webp) |

## Code reviews

From Open Plan Office on (with two or more players), some features need a code review between coding and testing. Two players have to hold work at the review station together. Solo, no order ever needs a review.

![Two players reviewing](images/mechanics/review.webp)

## Skipping tests: YOLO

Testing is the one step you may skip: take a coded ticket straight to the pipeline. It ships for the same points, with "YOLO!" next to them. The catch is bugs.

![Shipping untested: +28 YOLO!](images/mechanics/yolo.webp)

## Bugs

Every shipped ticket may come back as a bug 6 seconds later:

| Shipped       | Chance it comes back as a bug |
| ------------- | ----------------------------- |
| Fully tested  | 25%                           |
| Partly tested | In between                    |
| Untested      | 75%                           |

A bug shows up as a red order and a ticket in the bug queue, titled "Bug: \<the original ticket\>". Fixing it takes test (reproduce), code, test, pipeline. A fixed bug earns **nothing**, and a bug that runs out costs 20, so skipping tests never pays off in the end.

| Bugs waiting                                                                        | Reproducing a bug at the test bench                       |
| ----------------------------------------------------------------------------------- | --------------------------------------------------------- |
| ![Bugs in the bug queue and their red order cards](images/mechanics/bug-queue.webp) | ![Reproducing a bug](images/mechanics/bug-reproduce.webp) |

## Production incidents (from chapter 2, Startup)

Every 45 seconds or so, production breaks: "Prod is down", "It's DNS", "Certificate expired". An **INCIDENT!** order appears and a red hotfix ticket jumps to the front of the bug queue. While it's open, **no new feature orders arrive**. The hotfix needs only code and pipeline: no time to test. Ship it in time for 20 points plus speed bonus, or lose 30. Only one incident is open at a time.

| Incident open                                                | Coding the hotfix                                  |
| ------------------------------------------------------------ | -------------------------------------------------- |
| ![Incident banner and order](images/mechanics/incident.webp) | ![Coding the hotfix](images/mechanics/hotfix.webp) |

## The pipeline breaks

Leave a finished build in the pipeline for more than 10 seconds and the build server goes down: "Build server down!". Take the ticket out and hold work at the empty pipeline for 3 seconds to repair it. See [Stations: Pipeline](stations.md#pipeline).

| Warning                                                     | Broken                                                    |
| ----------------------------------------------------------- | --------------------------------------------------------- |
| ![Pipeline warning](images/mechanics/pipeline-warning.webp) | ![Pipeline broken](images/mechanics/pipeline-broken.webp) |

## Throwing (from Open Plan Office)

Hold pick-up while carrying a ticket to throw it. It flies along your facing, over floor and furniture, and lands on the first counter or station that can take it. A counter that already holds a ticket can't, so the ticket sails over it. A teammate with empty hands who faces the incoming ticket catches it. With nothing to land on it drops on the floor after about 5 tiles (or in front of a wall), where anyone can pick it up again.

Across a counter wall that means: throw it onto the empty counter in the wall for someone on the other side to pick up, or, if that counter is full, straight over it to a teammate.

![The counter in the wall is full, so the ticket sails over it to player 2](images/mechanics/throw.webp)

## Dash

Dash is a short burst of speed in the direction you face, about 2 tiles, with a short cooldown. Dash into a teammate and they get shoved out of the way ("Oof!", "Rude!", "Watch it!").

## Spills (from Demo Day)

Wet floor (`_`) is slippery: you speed up and stop much more slowly, so you slide and overshoot. On Demo Day a **leaky tap** (`o`) floods the floor round it (`%`) ring by ring every so often; it drips and wobbles 5 s before. Hold work at the tap for 2 s to fix it, and the floor dries from the outside in. There is always a dry way round. On On Call the **mop robot** drives its loop (`r`) all round the night: it shoves you out of the way like the manager and leaves a trail that stays wet for 6 s.

![A leaky tap floods its zone while the mop robot drives its loop](images/mechanics/spills.webp)

## The wandering manager (from chapter 3, Scale-Up)

A manager walks from spot to spot, stops for a chat and walks on. Players can't push a manager, and a walking manager shoves anyone in the way: "Got a minute?", "Quick sync?", "Per my last email...". Walk around. Hot Desking has two of them.

![The manager bumps into a player](images/mechanics/manager.webp)

## Lifts and the mail chute (from Hypergrowth)

Floors are drawn side by side. A **lift** has a car (`L`) on each floor it stops at. The car stands open for 3 s; a chime and an amber light over the doors say it leaves in a second, and the doors slide shut (nobody gets in then). Everyone inside rides in the shut car for 2 s, keeping their place and what they carry, and steps out when the doors open on the next floor. While the lift is on another floor its doors there stay shut. A car is a dead end, not a corridor: build it with walls round it and one door side. Managers ride too. A lift with three floors or more stops at each in turn, up and down, so from a middle floor the next car may go the wrong way first (Hot Desking: one lift, three floors, no stairs). The **express** (`l`) is bigger and skips a floor, and a level can make a lift break down for a while (its cabin lights flicker 5 s before); the lifts lab has both. Where there are stairs, they always work. A **mail chute** (`H`) sends a ticket from the top hatch down to the bottom one in 2 s: people take the lift.

![Three floors with a local lift, an express and a mail chute](images/mechanics/lifts.webp)

## Meetings (from chapter 4, Enterprise)

A calendar invite pops up for one of the players (each has at most one open): "Sync about the sync", "Mandatory fun", "Retro of the retro". The invited player has to stand in the meeting room for 4 seconds before the invite runs out (20 to 25 seconds). Time in the room counts even if you step out and back in, and you may keep carrying a ticket. A missed meeting costs 15 points. With more players, invites come more often.

| Invite                                                                  | In the meeting room                                            |
| ----------------------------------------------------------------------- | -------------------------------------------------------------- |
| ![A calendar invite for player 2](images/mechanics/meeting-invite.webp) | ![Sitting out the meeting](images/mechanics/meeting-room.webp) |

## Meeting rooms and doors (from Back to Back)

Meeting rooms have names (The Garage and Mom at HQ, the Boardroom) and the invite says which one: only that room counts, and on Back to Back the invites take turns between the two rooms. A **meeting door** (`d`) has a light: green when the room is free, amber when an invite for it is open, red while the meeting is on. While it's red the door is shut to everyone but the invited player; anyone inside can always walk out.

## Reorgs and turnstiles (from Synergy)

On a reorg level the floor plan changes during the round: partitions (`=`) fold away or come back and rolling desks (`D`) roll to their new spot, with whatever ticket sits on them. Tiles that are about to change blink for 3 s first; anyone standing where a wall comes back is moved to the nearest open floor. Synergy's boardroom folds open and closed; The Reorg goes through three floor plans. **Badge turnstiles** (`+`) let people through one way only (follow the green arrow) and flip in a reorg; tickets can be thrown over them, and the staff door next to them is always two-way.

![The Reorg's Silos layout a moment before the walls move](images/mechanics/reorg.webp)

![Synergy's folding walls coming back out of their closets half a second before the boardroom closes](images/mechanics/synergy-folding.webp)

![Hackathon's folding walls changing lanes, their lamps blinking](images/mechanics/hackathon-folding.webp)

![The Reorg's partitions rolling in on their castors for Matrix, the turnstiles about to flip](images/mechanics/the-reorg-closing.webp)

## Gaps and odd shapes (from chapter 5, Big Tech)

Levels don't have to be a rectangle any more. Blank tiles in a map are **void**: nothing there, not even floor. `~` is a **gap** (an atrium, a stairwell): you can't walk over it, but a thrown ticket flies right over it. A ticket that comes down in a gap or the void is gone: it goes back to its queue with all its work lost ("git reset --hard"), and the order keeps running.

![The test benches are across the atrium: player 1 throws the coded ticket over the gap](images/mechanics/gap-throw.webp)

## Conveyor belts (from chapter 5, Big Tech)

`>` `<` `^` `v` are belts: the message queue. Put a ticket on one and it moves one tile every half second along the arrows, onto the next belt and then onto the counter or station the belt points at. A belt waits when what's ahead is full. You can also pick a ticket off a belt as it passes.

![The conveyor bridge carries tickets across the atrium to the test side](images/mechanics/conveyor.webp)

## The campus (from chapter 5, Big Tech)

A **travelator** (`Q`) carries you along at 3 tiles per second: walking with it is quick, against it slow, and a ticket left on it rides to the end. A **revolving door** (`*`) takes one person at a time, and a thrown ticket bounces off its glass. The **campus shuttle** (`Y`) waits 3 s at one stop, crosses the courtyard and comes back: stand on the stop to ride along. On Hackathon every other incident is a **belt outage**: every belt stops (and blinks red) until the hotfix ships.

![Hackathon's belt outage: the belt stops and the bonfire of monitors shows a blue screen](images/mechanics/hackathon-outage.webp)

## Design at the whiteboard (from Design Sprint)

Some feature orders start at the whiteboard (`W`): design → code → test → pipeline. Hold work at a whiteboard to design, like coding. A designed feature then codes 1.6× faster, and these orders pay 25 instead of 20 and last 1.3× as long.

![Designing at the whiteboard](images/mechanics/design.webp)

## Front end + back end: merging (from Monorepo)

A **full-stack** order arrives as two tickets in the inbox: a front end and a back end (the order card shows two K chips, marked FE and BE). Code both, then put them on the **merge station** (`G`, git merge) one after the other: they become one full-stack ticket that still needs testing and the pipeline. Halves can't ship on their own. Full-stack orders pay 30 and last 1.5× as long. Throwing a coded half onto the station works too, and so would a belt that ends at it.

![The back end lands on the merge station next to its front end](images/mechanics/merge.webp)

## Pair programming (from Design Sprint)

On levels with pairing, two players working at one keyboard code 1.9× as fast as one ("Pairing ×1.9" shows over the ticket). Not twice as fast: splitting up is still sometimes better.

![Two players pairing at one keyboard](images/mechanics/pairing.webp)

## Scoring at a glance

| Event                           | Points                        |
| ------------------------------- | ----------------------------- |
| Feature shipped                 | +20, plus up to +10 for speed |
| Designed feature shipped        | +25, plus up to +10 for speed |
| Full-stack feature shipped      | +30, plus up to +10 for speed |
| Hotfix shipped                  | +20, plus up to +10 for speed |
| Bug fix shipped                 | 0                             |
| Shipped after its order ran out | 0                             |
| Feature order runs out          | −10                           |
| Bug order runs out              | −20                           |
| Incident runs out               | −30                           |
| Meeting missed                  | −15                           |

Each level has three score targets for 1, 2 and 3 stars, scaled for the number of players. See [Levels](levels.md). Every number here lives in `src/sim/balance.ts`.
