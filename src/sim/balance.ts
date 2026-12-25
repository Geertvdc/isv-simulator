/** Every tunable number in the game lives here. */

import type { RoleId, TicketDomain } from './roles';

/** Fixed simulation timestep: how many times `tick` runs per real second. High so movement feels responsive. */
export const TICKS_PER_SECOND = 60;

/** Screen pixels kept free around the level when the camera auto-fits it. */
export const CAMERA_FIT_PADDING = 32;
/** Share of the screen height kept free below the level for score and timer. */
export const CAMERA_HUD_BOTTOM = 0.06;
/**
 * The band kept free above the level for the order cards, in the HUD's rem
 * (see `hudRemPx`): a card reaches 7.9rem down, plus a little air, so the back
 * row of stations is never under a card.
 */
export const CAMERA_HUD_TOP_REM = 8.3;

/** Player movement, in tiles and seconds. */
export const PLAYER_MAX_SPEED = 5;
/** Speed gained per second while there is input. Reaches max speed in ~0.12 s. */
export const PLAYER_ACCEL = 40;
/** Speed lost per second without input: higher than accel so stopping feels snappy. */
export const PLAYER_DECEL = 70;
/** Players collide with solid tiles as a circle of this radius. */
export const PLAYER_RADIUS = 0.35;
/**
 * A player blocked head-on but overlapping the blocking corner by at most this
 * much (in tiles) gets nudged sideways around it instead of stopping dead.
 */
export const CORNER_NUDGE = 0.25;
/** Corner nudging only kicks in while sideways input is below this, so it never fights the player. */
export const CORNER_NUDGE_MAX_SIDE_INPUT = 0.3;
/**
 * How far (tiles) steering feels ahead along each axis for a wall. Input
 * into a wall it touches isn't accelerated toward, so a diagonal that grazes
 * a corner keeps its speed along the wall instead of spending it on the wall.
 */
export const WALL_PROBE = 0.002;
/**
 * Share of the overlap between two players removed per tick. Below 1 so
 * bumping into someone is a soft, squishy shove instead of a hard wall.
 */
export const PLAYER_PUSH_STRENGTH = 0.5;
/** Dash: a short burst at this speed (tiles per second) along the facing direction. */
export const DASH_SPEED = 14;
/** How long a dash lasts: ~2 tiles at `DASH_SPEED`. */
export const DASH_TICKS = Math.round(0.15 * TICKS_PER_SECOND);
/** Ticks from the start of one dash until the next may start. */
export const DASH_COOLDOWN_TICKS = Math.round(0.8 * TICKS_PER_SECOND);
/** Speed a dashing player knocks someone else away with. */
export const DASH_SHOVE_SPEED = 15;
/** Ticks interact must stay held after a press that did nothing before a carried ticket is thrown. */
export const THROW_HOLD_TICKS = Math.round(0.25 * TICKS_PER_SECOND);
/** How fast a thrown ticket flies, in tiles per second. */
export const THROW_SPEED = 12;
/** A thrown ticket that found nothing to land on drops on the floor after this many tiles. */
export const THROW_RANGE = 5;
/** An empty-handed player catches a ticket flying within this many tiles in front of them. */
export const CATCH_RADIUS = 0.7;
/** How far in front of the player's center the target tile is picked. */
export const INTERACT_REACH = 0.8;

/** Wandering manager: walking speed in tiles per second, slower than a player. */
export const MANAGER_SPEED = 2.2;
/** Managers collide with players as a circle of this radius. Players can't push them. */
export const MANAGER_RADIUS = 0.4;
/** After reaching a spot a manager stands there for between these many ticks. */
export const MANAGER_PAUSE_MIN_TICKS = 1 * TICKS_PER_SECOND;
export const MANAGER_PAUSE_MAX_TICKS = 3 * TICKS_PER_SECOND;
/** Speed a walking manager knocks a player away with. */
export const MANAGER_SHOVE_SPEED = 9;
/** A manager shoves someone at most once per this many ticks. */
export const MANAGER_BUMP_COOLDOWN_TICKS = 1 * TICKS_PER_SECOND;
/** A manager blocked (a player pinned against a wall) this long gives up and walks somewhere else. */
export const MANAGER_STUCK_TICKS = Math.round(1.5 * TICKS_PER_SECOND);

// ---- Spills (Startup): wet floor, the leaky tap, the mop robot ----

/** Share of the normal acceleration and braking a player has on a wet tile: they slide and overshoot. */
export const WET_TRACTION = 0.2;
/** Ticks a tap drips and wobbles before it starts to leak. */
export const TAP_WARNING_TICKS = 5 * TICKS_PER_SECOND;
/** Ticks between two rings of the spill zone getting wet while the tap leaks. */
export const TAP_FLOOD_RING_TICKS = 2 * TICKS_PER_SECOND;
/** Ticks of work it takes to fix a leaking tap. */
export const TAP_FIX_TICKS = 2 * TICKS_PER_SECOND;
/** Ticks the whole spill zone takes to dry after a fix, outer ring first. */
export const TAP_DRY_TICKS = 8 * TICKS_PER_SECOND;
/** Mop robot speed in tiles per second: a bit slower than a walking player. */
export const MOP_ROBOT_SPEED = 2;
/** Ticks a tile stays wet after the mop robot passed over it. */
export const MOP_TRAIL_TICKS = 6 * TICKS_PER_SECOND;

// ---- Lifts (Scale-Up): local and express lifts, breakdowns, the mail chute ----

/** Ticks a lift stands with its doors open at a floor before it leaves. */
export const LIFT_OPEN_TICKS = 3 * TICKS_PER_SECOND;
/** Ticks a local lift rides from one floor to the next. */
export const LIFT_RIDE_TICKS = 2 * TICKS_PER_SECOND;
/** Ticks the express stands open (it takes a whole team). */
export const EXPRESS_OPEN_TICKS = 4 * TICKS_PER_SECOND;
/** Ticks the express rides, skipping floors. */
export const EXPRESS_RIDE_TICKS = 3 * TICKS_PER_SECOND;
/** Ticks before leaving that the chime sounds and the light over the doors turns amber. */
export const LIFT_CHIME_TICKS = 1 * TICKS_PER_SECOND;
/** Ticks a breakdown is telegraphed before the lift stops (lights flicker, a sign drops). */
export const LIFT_BREAKDOWN_WARNING_TICKS = 5 * TICKS_PER_SECOND;
/** What a lift ride to the next floor counts as on a bot's or manager's route, in steps: the wait and the ride. */
export const LIFT_PATH_STEPS = 20;
/** Ticks a ticket takes down the mail chute. */
export const CHUTE_TICKS = 2 * TICKS_PER_SECOND;

/** Points lost when a calendar invite runs out before its player sat the meeting. */
export const MEETING_MISSED_PENALTY = 15;

/** Most sim ticks run in one frame; after a long stall the game slows down instead of spiralling. */
export const MAX_TICKS_PER_FRAME = 5;

/** In menus, a stick pushed this far along an axis counts as one step that way. */
export const MENU_STICK_THRESHOLD = 0.5;

/** Stick deflection below this counts as centered; above it the stick is rescaled to 0 to 1. */
export const GAMEPAD_DEAD_ZONE = 0.2;

/** Step progress gained per tick of holding work at a station: a step takes ~2.5 s. */
export const WORK_RATE = 1 / (2.5 * TICKS_PER_SECOND);
/** Role work-speed multipliers for coding; these replace one another, never stack. */
export const ROLE_CODE_RATES: Readonly<Record<RoleId, Readonly<Record<TicketDomain, number>>>> = {
  generalist: { general: 1, frontend: 1, backend: 1, infra: 1, mixed: 1 },
  frontend: { general: 0.85, frontend: 2, backend: 0.85, infra: 0.85, mixed: 1 },
  backend: { general: 0.85, frontend: 0.85, backend: 2, infra: 0.85, mixed: 1 },
  qa: { general: 0.8, frontend: 0.8, backend: 0.8, infra: 0.8, mixed: 0.8 },
  platform: { general: 0.85, frontend: 0.85, backend: 0.85, infra: 2, mixed: 1 },
};
/** Role work-speed multipliers for tests, regardless of the ticket domain. */
export const ROLE_TEST_RATES: Readonly<Record<RoleId, number>> = {
  generalist: 1,
  frontend: 0.9,
  backend: 0.9,
  qa: 2,
  platform: 0.9,
};
/** Role work-speed multipliers for actively repairing an empty broken pipeline. */
export const ROLE_REPAIR_RATES: Readonly<Record<RoleId, number>> = {
  generalist: 1,
  frontend: 1,
  backend: 1,
  qa: 1,
  platform: 1.5,
};
/** A job a role does at least this fast shows on its card, and makes it a good fit for a level. */
export const ROLE_STRONG_RATE = 1.5;
/** Players who must hold work at one review station at once for the review to move. */
export const REVIEWERS_NEEDED = 2;
/** Review progress per tick while enough players work it: a review takes ~3 s. */
export const REVIEW_RATE = 1 / (3 * TICKS_PER_SECOND);
/**
 * Two players coding at one keyboard (on levels with pairing): faster than
 * one, not twice as fast, so splitting up still makes sense sometimes.
 */
export const PAIR_RATE = WORK_RATE * 1.9;
/** Each coder contributes 0.95 of their individual rate while pairing. */
export const PAIR_WORKER_FACTOR = 0.95;
/** Designing at the whiteboard takes about as long as coding... */
export const DESIGN_RATE = 1 / (2.5 * TICKS_PER_SECOND);
/** ...and pays off: a designed feature codes this much faster. */
export const DESIGNED_CODE_FACTOR = 1.6;
/** Ticks a ticket builds in the pipeline before its pipeline step is done. */
export const PIPELINE_BUILD_TICKS = 4 * TICKS_PER_SECOND;

/** Points for shipping an order, before the speed bonus. */
export const ORDER_POINTS = 20;
/** A full-stack feature is two tickets' work: it pays more and lasts longer. */
export const FULLSTACK_ORDER_POINTS = 30;
export const FULLSTACK_TIME_FACTOR = 1.5;
/** A feature that starts at the whiteboard has an extra step: it pays a bit more and lasts longer. */
export const DESIGNED_ORDER_POINTS = 25;
export const DESIGNED_TIME_FACTOR = 1.3;
/** Extra points for shipping with the whole timer left; scales down linearly to 0. */
export const ORDER_SPEED_BONUS_MAX = 10;
/** Points lost when an order runs out. */
export const EXPIRED_PENALTY = 10;
/**
 * Points for shipping a bug fix, speed bonus included: none, so skipping tests
 * and fixing the fallout never beats testing in the first place. Bugs only
 * cost points when they expire.
 */
export const BUG_ORDER_POINTS = 0;
/** Points lost when a bug order runs out: customers hate bugs more than late features. */
export const BUG_EXPIRED_PENALTY = 20;

/** Points for shipping an incident hotfix, before the usual speed bonus. */
export const INCIDENT_POINTS = 20;
/** Points lost when an incident runs out: production was down the whole time. */
export const INCIDENT_EXPIRED_PENALTY = 30;

/**
 * How many times more often feature orders arrive, by number of players
 * (index 0 = solo). The level's schedule is for one player; the open-order
 * cap scales by the same factor. Less than one more player's worth each:
 * people bump into each other, bots don't.
 */
export const ORDER_RATE_BY_PLAYERS: readonly number[] = [1, 1.6, 2.1, 2.5];
/** Never more feature orders open than this, whatever the player count: the order bar stays readable. */
export const MAX_OPEN_ORDERS = 6;
/**
 * Share of the perfect bots' average score (a level's `botScores`) each star
 * asks for: 3 stars at 90% of what tireless bots manage, so a good human team
 * gets there without a perfect run.
 */
export const STAR_SHARES: readonly [number, number, number] = [0.35, 0.65, 0.9];
/** Star thresholds are rounded to this many points. */
export const STAR_ROUNDING = 5;

/** Chance that a fully tested ticket comes back as a bug after shipping. */
export const BUG_CHANCE = 0.25;
/** Chance for a ticket shipped with every test skipped; partly tested tickets sit in between. */
export const BUG_CHANCE_UNTESTED = 0.75;
/** Ticks between shipping a buggy ticket and its bug arriving in the bug queue. */
export const BUG_DELAY_TICKS = 6 * TICKS_PER_SECOND;
/** Conveyor belts carry a ticket one tile this often: 2 tiles a second, far slower than walking (5) or throwing (12). */
export const CONVEYOR_TICKS = Math.round(0.5 * TICKS_PER_SECOND);

/** Order cards flash once this few ticks are left. */
export const ORDER_URGENT_TICKS = 10 * TICKS_PER_SECOND;
/** The end screen ignores presses this long, so mashing at the buzzer doesn't restart. */
export const END_SCREEN_INPUT_DELAY_MS = 1500;

/** Demo mode: the title starts a round of bots after this long without a button press. */
export const DEMO_IDLE_MS = 30 * 1000;
/** Kiosk (`?demo`): the other menus (lobby, level select, results, pause) go to the demo after this long. */
export const DEMO_KIOSK_IDLE_MS = 60 * 1000;
/** Bots playing a demo round. */
export const DEMO_BOTS = 4;
/** How long a demo round's score stays up before the next demo round starts. */
export const DEMO_RESULTS_MS = 8 * 1000;

/** Ticks a finished build may sit in the pipeline before the pipeline breaks. */
export const PIPELINE_FAIL_TICKS = 10 * TICKS_PER_SECOND;
/** The pipeline flashes a warning for this many ticks before it breaks. */
export const PIPELINE_WARN_TICKS = 4 * TICKS_PER_SECOND;
/** Ticks of holding work at an empty broken pipeline to repair it. */
export const REPAIR_TICKS = 3 * TICKS_PER_SECOND;

/** Stars needed on a level to unlock the next one. The first level is always open. */
export const STARS_TO_UNLOCK = 1;
/**
 * Best stars over all levels needed to open each chapter (Garage, Startup,
 * Scale-Up, Enterprise, Big Tech), on top of the previous level's star. Reachable
 * with 1 to 2 stars per level.
 */
export const CHAPTER_STAR_GATES: readonly number[] = [0, 4, 9, 13, 18];
/** Sound volume setting runs from 0 (off) to this, in whole steps. */
export const SFX_VOLUME_MAX = 10;
/** Sound volume on a fresh save. */
export const DEFAULT_SFX_VOLUME = 10;
/** Music volume for a new save, on the same scale as sound; a bit under the effects. */
export const DEFAULT_MUSIC_VOLUME = 6;
/** The countdown before a round: "3, 2, 1", each number this long. */
export const COUNTDOWN_STEPS = 3;
export const COUNTDOWN_STEP_MS = 700;
/** The crew screen, once everyone is ready: this long to join or change your mind before it moves on. */
export const CREW_GO_STEPS = 3;
export const CREW_GO_STEP_MS = 1000;
/** A ready player's second confirm sets off at once, but not before the others could protest. */
export const CREW_GO_LOCK_MS = 1000;
/** A story panel shows this long before the next one pops in by itself; the last one longer. */
export const STORY_PANEL_MS = 3400;
export const STORY_LAST_PANEL_MS = 6500;
/** The picture after a level's first win shows this long before the stars. */
export const STORY_ENDING_MS = 9000;
/** Presses don't move the story on this soon after a panel popped in, so four eager players can't skip it. */
export const STORY_PRESS_LOCK_MS = 400;
/** A second back by the same player within this long skips the story. */
export const STORY_SKIP_MS = 2500;
/** How long "Ship it!" stays up once the round starts. */
export const SHIP_IT_BANNER_MS = 900;
/** In the last this many ticks of a round the level music speeds up. */
export const MUSIC_HURRY_TICKS = 30 * TICKS_PER_SECOND;
/** Playback rate of the level music in the last seconds. */
export const MUSIC_HURRY_RATE = 1.15;
/** Music volume share while the game is paused. */
export const MUSIC_PAUSE_DUCK = 0.3;
/** How long one track fades into the next, and volume changes glide. */
export const MUSIC_FADE_MS = 600;
/** The results screen: the first star fills in after this, then one star per interval. */
export const RESULTS_STAR_DELAY_MS = 450;
export const RESULTS_STAR_INTERVAL_MS = 400;
/** Screens and the map fade in this long. */
export const SCREEN_FADE_MS = 250;
/** Most stars a round can give. */
export const MAX_STARS = 3;

/** Online play (`src/net/`). */
/** The server sends a snapshot every this many ticks: 20 per second. */
export const NET_SNAPSHOT_EVERY_TICKS = 3;
/** Clients render this far behind the newest snapshot, so there's always a pair to lerp between. */
export const NET_INTERP_DELAY_MS = 100;
/** Snapshots a client keeps for interpolation: over a second's worth. */
export const NET_SNAPSHOT_BUFFER_SIZE = 32;
/** An entity that moved further than this many tiles between two snapshots jumps instead of gliding. */
export const NET_INTERP_SNAP_DISTANCE = 3;
/** An input arriving after its tick ran is applied at the next tick, unless it is more than this many ticks late. */
export const NET_MAX_INPUT_LATE_TICKS = 6;
/** Inputs stamped further ahead of the server than this are dropped (a broken or lying client clock). */
export const NET_MAX_INPUT_AHEAD_TICKS = 30;
/** A player whose inputs stop keeps doing what they last did for this many ticks, then stands still. */
export const NET_INPUT_REPEAT_TICKS = 15;
/** Clients stamp inputs this many ticks later than they expect them to arrive, as a safety margin. */
export const NET_INPUT_LEAD_TICKS = 1;
/** Ping samples the clock sync keeps; it trusts the half with the shortest round trips. */
export const NET_CLOCK_SAMPLES = 16;
/** Weight of each new round trip in the smoothed round trip time (like TCP's 1/8). */
export const NET_CLOCK_RTT_SMOOTHING = 0.125;
/** A ping that disagrees with the estimate by more than this many ticks restarts the clock sync. */
export const NET_CLOCK_RESYNC_TICKS = 30;
/** Most input commands in one message: 4 local players times 16 frames. */
export const NET_MAX_INPUTS_PER_MESSAGE = 64;
/** Most button presses in one menu message. */
export const NET_MAX_PRESSES_PER_MESSAGE = 16;
/** Longest display name, in characters. */
export const NET_MAX_NAME_LENGTH = 24;
/** Longest user id or device id, in characters. */
export const NET_MAX_ID_LENGTH = 64;
/** Letters in a room's join code. */
export const NET_JOIN_CODE_LENGTH = 4;
/** The game server's port when `VITE_SERVER_URL` doesn't say otherwise (and the server's default `PORT`). */
export const NET_SERVER_DEFAULT_PORT = 2567;
/** How long a profile request may take before the game gives up and plays on offline. */
export const NET_PROFILE_TIMEOUT_MS = 4000;
/** Most ticks the server runs in one go after a stall; the rest of the backlog is dropped. */
export const NET_SERVER_MAX_CATCHUP_TICKS = 10;
/** Clients ping the server this often to keep the clock synced. */
export const NET_PING_INTERVAL_MS = 500;
/** The first few pings go out faster, so the clock is synced before the round starts. */
export const NET_PING_FAST_COUNT = 8;
export const NET_PING_FAST_INTERVAL_MS = 100;
/** The dev lag simulator (`?lag=`, `NET_LAG_MS`) never delays a message more than this. */
export const MAX_SIMULATED_LAG_MS = 2000;
/** A member whose connection dropped keeps their place (and players) this long, to reconnect. */
export const NET_RECONNECT_GRACE_MS = 20_000;
/** A client that hears nothing from the server for this long closes the socket and reconnects. */
export const NET_SILENCE_TIMEOUT_MS = 4000;
/** Messages a client may send per second on average; more are dropped. */
export const NET_MAX_MESSAGES_PER_SECOND = 120;
/** ...with bursts of up to this many at once. */
export const NET_MESSAGE_BURST = 60;
/** Clients far past the budget (this many times it) are disconnected by Colyseus. */
export const NET_FLOOD_KICK_FACTOR = 5;
/** A room where nobody pressed or moved anything for this long closes. */
export const NET_ROOM_IDLE_MS = 30 * 60 * 1000;
/**
 * Server abuse limits, per client IP (`server/httpGuard.ts`). Each is a token
 * bucket: up to `BURST` at once, then one more every `REFILL_MS`.
 */
/** Rooms one IP may create. */
export const NET_ROOM_CREATE_BURST = 10;
export const NET_ROOM_CREATE_REFILL_MS = 6000;
/** Failed joins (wrong code) and failed `/rooms/:code` lookups one IP may make, against brute-forcing codes. */
export const NET_FAILED_JOIN_BURST = 10;
export const NET_FAILED_JOIN_REFILL_MS = 6000;
/** `PUT /profiles/:userId` calls one IP may make. */
export const NET_PROFILE_WRITE_BURST = 30;
export const NET_PROFILE_WRITE_REFILL_MS = 1000;
/** Largest request body the server reads (a full profile update is about 20 KB); bigger gets a 413. */
export const NET_MAX_BODY_BYTES = 64 * 1024;
/** A refused body up to this size is drained (so the client sees the 413); a bigger one cuts the connection. */
export const NET_MAX_DRAIN_BYTES = 1024 * 1024;
/** Most profiles the server stores; new ones past this are refused, existing ones still update. */
export const NET_MAX_PROFILES = 10_000;
/**
 * The shared (Table Storage) profile store: tries at one profile change when
 * another server keeps changing the same profile in between (ETag conflicts).
 */
export const NET_PROFILE_WRITE_TRIES = 5;
/** Up to this long (random) before the first retry after such a conflict; doubles each retry. */
export const NET_PROFILE_RETRY_DELAY_MS = 50;
/**
 * The shard pool (`src/net/pool.ts`, `server/shardPool.ts`): a fixed set of
 * game servers; shard 0 is always on, the others sleep (scale to zero) when
 * they get no HTTP traffic and are woken by a request.
 *
 * Rooms one shard holds at most (`SHARD_MAX_ROOMS`); creating another is
 * refused with `serverFull`. About 15 rooms fit in 0.5 vCPU (`npm run bench:rooms`).
 */
export const NET_SHARD_MAX_ROOMS = 15;
/**
 * Each shard writes its pool entry (one Table write) when its rooms or
 * players change, at most once per `NET_SHARD_HEARTBEAT_MIN_MS`, plus once
 * per `NET_SHARD_HEARTBEAT_MS` even without changes (and once at start-up).
 */
export const NET_SHARD_HEARTBEAT_MIN_MS = 1000;
export const NET_SHARD_HEARTBEAT_MS = 30_000;
/** A shard counts as awake when its pool entry was written at most this long ago (three refreshes). */
export const NET_SHARD_AWAKE_MS = 90_000;
/** A shard reads the pool (for `/pool` and shard 0's manager) at most once per this long, sharing the answer. */
export const NET_POOL_CACHE_MS = 2000;
/**
 * A shard holding rooms requests its own public `/health` this often, so a
 * scaler that only sees HTTP requests never puts it to sleep under a game.
 */
export const NET_SHARD_KEEPALIVE_MS = 60_000;
/** Shard 0 looks at the pool (and wakes a spare shard if needed) this often. */
export const NET_POOL_MANAGE_MS = 10_000;
/** Free room slots shard 0 keeps ready across awake shards, waking a spare when there are fewer. */
export const NET_POOL_HEADROOM_ROOMS = 5;
/** A wake-up or keepalive request gives up after this long (a cold start can take a while). */
export const NET_SHARD_WAKE_TIMEOUT_MS = 30_000;
/** How long the game waits for the pool (`GET /pool`) before calling the server unreachable. */
export const NET_POOL_TIMEOUT_MS = 4000;
/**
 * The ops dashboard (`server/admin.ts`, open, on shard 0): each
 * shard measures its CPU, event loop and memory this often (the heartbeat
 * carries the latest sample; the loop delay histogram restarts per sample).
 */
export const NET_SHARD_METRICS_MS = 5000;
/** Rooms listed in a shard's heartbeat at most (each one's code, players, screen, ...). */
export const NET_SHARD_ROOM_LIST_MAX = 40;
/** Shard 0 looks at the pool for history events (woke, slept, restarted, ...) this often. */
export const NET_HISTORY_OBSERVE_MS = 10_000;
/** Shard 0 writes one snapshot of the pool to the history this often. */
export const NET_HISTORY_SNAPSHOT_MS = 60_000;
/** History older than this many days is deleted (checked once a day by shard 0). */
export const NET_HISTORY_RETENTION_DAYS = 14;
/** How often shard 0 deletes old history, and how long after starting it first does. */
export const NET_HISTORY_PURGE_EVERY_MS = 24 * 60 * 60 * 1000;
export const NET_HISTORY_PURGE_FIRST_MS = 5 * 60 * 1000;
/** Old history rows deleted per run at most (the rest go the next day). */
export const NET_HISTORY_PURGE_BATCH = 5000;
/** A history read (one range) is reused for this long. */
export const NET_HISTORY_CACHE_MS = 10_000;
/** Events a history answer lists at most (the newest). */
export const NET_HISTORY_MAX_EVENTS = 300;
/** The dashboard page reloads the pool's state this often. */
export const NET_ADMIN_REFRESH_MS = 5000;
/** In the online lobby, a second Esc within this long leaves the room. */
export const NET_LEAVE_CONFIRM_MS = 3000;
/**
 * Client-side prediction of this machine's players: a correction from the
 * server longer than this many tiles jumps at once instead of gliding.
 */
export const NET_PREDICT_SNAP_DISTANCE = 1.5;
/** A smaller correction glides away with this time constant (about two thirds gone after it). */
export const NET_PREDICT_SMOOTH_MS = 100;
/** Prediction never runs more than this many ticks ahead in one go (a stalled tab, a clock jump). */
export const NET_PREDICT_MAX_TICKS = 60;

// ---- Reorgs (Enterprise): layouts that change during the round ----

/** Ticks a reorg is telegraphed before the walls and desks move (stripes and a countdown). */
export const REORG_WARNING_TICKS = 3 * TICKS_PER_SECOND;

// ---- Campus (Big Tech): travelators, revolving doors, the shuttle ----

/** Tiles per second a travelator carries whoever stands on it. */
export const TRAVELATOR_SPEED = 3;
/** Ticks a ticket lying on a travelator takes to ride one tile. */
export const TRAVELATOR_TICKET_TICKS = Math.round(TICKS_PER_SECOND / TRAVELATOR_SPEED);
/** Ticks the shuttle waits at a stop. */
export const SHUTTLE_WAIT_TICKS = 3 * TICKS_PER_SECOND;
/** Tiles per second the shuttle crosses at. */
export const SHUTTLE_SPEED = 4;
