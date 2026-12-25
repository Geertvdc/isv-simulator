/** Text content. Add jokes freely. */

import type { StepKind, TicketKind } from './tickets';
import type { RoleId, TicketDomain } from './roles';

export const ROLE_LABELS: Readonly<Record<RoleId, string>> = {
  generalist: 'Full-stack developer',
  frontend: 'Frontend specialist',
  backend: 'Backend specialist',
  qa: 'QA engineer',
  platform: 'Platform engineer',
};

export const TICKET_DOMAIN_LABELS: Readonly<Record<TicketDomain, string>> = {
  general: 'General',
  frontend: 'Frontend',
  backend: 'Backend',
  infra: 'Infrastructure',
  mixed: 'Cross-cutting',
};

export const ROLE_ICONS: Readonly<Record<RoleId, string>> = {
  generalist: '✳',
  frontend: '▣',
  backend: '▤',
  qa: '✓',
  platform: '⚙',
};
export const DOMAIN_ICONS: Readonly<Record<TicketDomain, string>> = {
  general: '◇',
  frontend: '▣',
  backend: '▤',
  infra: '⚙',
  mixed: '◆',
};
export const WORK_TASK_LABELS = {
  code: 'Code',
  test: 'Test',
  design: 'Design',
  repair: 'Repair',
  review: 'Review',
  pipeline: 'Build',
  merge: 'Merge',
} as const;

/** Flavour titles for tickets; they don't change how a ticket plays. */
export const TICKET_TITLES: readonly string[] = [
  'Fix login button',
  'Upgrade to YAML 2',
  'Make the logo bigger',
  'Add dark mode',
  'Center a div',
  'Remove console.log',
  'Fix flaky test',
  'Rename variable x',
  'Support Internet Explorer',
  'Add AI to it',
  'Update copyright year',
  'Make it pop',
  'Fix typo in README',
  'Bump dependencies',
  'Undo the last fix',
  'Migrate to the cloud',
];

/** Titles for production incidents; one is picked per incident. */
export const INCIDENT_TITLES: readonly string[] = [
  'Prod is down',
  'Database on fire',
  'Certificate expired',
  "It's DNS",
  'Disk full',
  'Login loop',
  'Memory leak',
  'Pager going off',
  'Checkout broken',
  'Leaked API key',
];

/** Over the order bar while an incident is open. */
export const INCIDENT_BANNER_TEXT = 'INCIDENT! Nothing ships until the hotfix does';

/** Pops up over a player trying to ship anything but the hotfix during an incident. */
export const SHIP_BLOCKED_TEXT = 'Hotfix first!';

/** Shown next to the points when a ticket ships with tests skipped. */
export const UNTESTED_SHIP_TEXT = 'YOLO!';

/** Shown when a finished build was left too long and the pipeline broke. */
export const PIPELINE_BROKE_TEXT = 'Build server down!';

/** Pops up over the pipeline once it's repaired. */
export const PIPELINE_FIXED_TEXT = 'Fixed!';
/** Over a ticket that fell into a gap or off the edge: all its work is gone. */
export const TICKET_LOST_TEXT = 'git reset --hard';
/** Over the queue a lost ticket went back to. */
export const BACKLOG_TEXT = 'Back in the backlog';
/** Over a ticket two players are coding together. */
/** Over a keyboard two players code at; `speedup` is the pair's rate over one coder's. */
export function pairingText(speedup: number): string {
  return `Pairing ×${Math.round(speedup * 10) / 10}`;
}

/**
 * An order card's title reads as a conventional commit, `feat: Make it pop`:
 * the type says the kind of ticket, the scope its domain. A hotfix is breaking news.
 */
export const COMMIT_TYPES: Readonly<Record<TicketKind, { type: string }>> = {
  feature: { type: 'feat' },
  bug: { type: 'fix' },
  incident: { type: 'fix!' },
  frontend: { type: 'feat' },
  backend: { type: 'feat' },
  fullstack: { type: 'feat' },
};

/**
 * A ticket's domain as its commit scope, `feat(api): …`, on HUD order cards
 * and in world card title bars. General work has none.
 */
export const DOMAIN_SCOPES: Readonly<Record<TicketDomain, string | undefined>> = {
  general: undefined,
  frontend: 'ui',
  backend: 'api',
  infra: 'infra',
  mixed: 'app',
};

/** The commit head for an order or ticket: `feat(ui)`, a hotfix `fix(infra)!`. */
export function commitHead(
  kind: TicketKind,
  domain: TicketDomain,
): { type: string; scope?: string; breaking: boolean } {
  const base = COMMIT_TYPES[kind];
  const breaking = base.type.endsWith('!');
  const scope = DOMAIN_SCOPES[domain];
  return { type: breaking ? base.type.slice(0, -1) : base.type, scope, breaking };
}

/** The commit subject after the type: a bug's title without its `Bug: `, which `fix` already says. */
export function commitSubject(title: string): string {
  return title.replace(/^Bug: /, '');
}

/** An order's number on its cards, in the HUD and on its tickets. */
export function orderNumber(orderId: number): string {
  return `#${orderId}`;
}

/** Stamped on an order card whose time ran out, before it drops off. */
export const ORDER_EXPIRED_STAMP = 'closed: wontfix';
/** Stamped on a ticket card in the office whose order ran out. */
export const TICKET_EXPIRED_STAMP = 'wontfix';

/** What each step tile is, for screen readers and hover. */
export const STEP_NAMES: Readonly<Record<StepKind, string>> = {
  design: 'Design at the whiteboard',
  code: 'Code at a keyboard',
  review: 'Review, two at the review desk',
  test: 'Test at the test bench',
  merge: 'Merge front end and back end',
  pipeline: 'Build in the pipeline',
};

/** How each step's state reads, like a CI check. */
export const STEP_STATE_NAMES = {
  todo: 'queued',
  current: 'next up',
  done: 'passed',
  skipped: 'skipped: bugs ahead',
  expired: 'cancelled',
} as const;

/** Over a merge station when a front end and a back end come together. */
export const MERGED_TEXT = 'Merged!';

/** Pops up over a player who got shoved by a dash; one is picked per shove. */
export const SHOVE_TEXTS: readonly string[] = ['Oof!', 'Hey!', 'Rude!', 'Watch it!', 'Not cool'];

/** Pops up over a player the manager walks into; one is picked per bump. */
export const MANAGER_BUMP_TEXTS: readonly string[] = [
  'Got a minute?',
  'Quick sync?',
  "Let's circle back!",
  'Per my last email...',
  'Is it done yet?',
  'Small favour...',
  'Synergy!',
];

/** Calendar invite subjects; one is picked per invite. */
export const MEETING_TITLES: readonly string[] = [
  'Sync about the sync',
  'Quarterly alignment',
  'Mandatory fun',
  'Retro of the retro',
  'All hands',
  'Quick 1:1',
  'Roadmap brainstorm',
  'Process improvement',
  'Synergy workshop',
  'Kick-off kick-off',
];

/** The Graphics setting's values in the Settings menu. */
export const GRAPHICS_TEXTS = {
  auto: 'Auto',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
} as const;

/** Instead of the game, in a browser that can't draw it. */
export const NO_WEBGL_TEXT =
  'This game needs WebGL 2 to draw the office. Try an up-to-date Chrome, Edge, Firefox or Safari, or turn on hardware acceleration.';

/** Over a meeting room. */
export const MEETING_ROOM_TEXT = 'Meeting room';

/**
 * Meeting room names per level, rooms in reading order (`meetingRooms`). At
 * HQ the rooms are named after where YOTTA came from: the glass room between
 * the offices is "The Garage", the bay off the corridor is "Mom".
 */
const MEETING_ROOM_NAMES: Readonly<Record<string, readonly string[]>> = {
  'back-to-back': ['The Garage', 'Mom'],
  synergy: ['Boardroom'],
  'the-reorg': ['Boardroom'],
  'middle-management': ['Huddle room'],
  'hot-desking': ['Quiet room'],
};

/** The name of meeting room `room` on `levelId`: its own, or "Meeting room". */
export function meetingRoomName(levelId: string, room: number): string {
  return MEETING_ROOM_NAMES[levelId]?.[room] ?? MEETING_ROOM_TEXT;
}

/** Room names that read as proper names on an invite: no "the" in front ("to Mom!"). */
const PROPER_ROOM_NAMES: ReadonlySet<string> = new Set(['Mom']);

/** How the invite card names the room: "the Boardroom", "The Garage", "Mom", or "the meeting room". */
export function inviteRoomText(levelId: string, room: number): string {
  const name = MEETING_ROOM_NAMES[levelId]?.[room];
  if (!name) return 'the meeting room';
  return name.startsWith('The ') || PROPER_ROOM_NAMES.has(name) ? name : `the ${name}`;
}
/** On a player's invite card in the HUD. */
export function inviteText(playerNumber: number, room = 'the meeting room'): string {
  return `P${playerNumber}: to ${room}!`;
}
/** Pops up when a meeting was sat out in time. */
export const MEETING_DONE_TEXT = 'Meeting over!';
/** Pops up when an invite ran out. */
export const MEETING_MISSED_TEXT = 'Missed the meeting';

/** Level names, by level id. */
export const LEVEL_NAMES: Readonly<Record<string, string>> = {
  garage: 'The Garage',
  // Lab levels: outside the campaign, for scenes and tests.
  'lab-shapes': 'Lab: shapes',
  'lab-dev': 'Lab: dev mechanics',
  'lab-spills': 'Lab: spills',
  'lab-lifts': 'Lab: lifts',
  'lab-reorg': 'Lab: reorgs',
  'open-plan': 'Open Plan Office',
  // Id from before the Scale-Up chapter; kept so saves still count.
  'scale-up': 'Down the Hall',
  'seed-round': 'Seed Round',
  'demo-day': 'Demo Day',
  'on-call': 'On Call',
  'middle-management': 'Middle Management',
  hypergrowth: 'Hypergrowth',
  'hot-desking': 'Hot Desking',
  'back-to-back': 'Back to Back',
  synergy: 'Synergy',
  'the-reorg': 'The Reorg',
  'the-atrium': 'The Atrium',
  'design-sprint': 'Design Sprint',
  monorepo: 'Monorepo',
  hackathon: 'Hackathon',
};

/** Words on a story panel, at a place in it (`STORY_SPOTS` in the page's CSS). */
export interface StoryLine {
  text: string;
  /** A caption is the narrator's; `tail` is where the speaker is, below the bubble. */
  kind: 'caption' | 'bubble';
  spot: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  tail?: 'left' | 'right';
  /** Pops in after the first line. */
  late?: boolean;
}

export type StoryPanel = readonly StoryLine[];

/**
 * The story pages by level id, panel by panel; the pictures are `STORY_SHOTS`
 * in `src/render/three/story/shots.ts`. See `docs/game/storyline.md`.
 */
export const STORY_PAGES: Readonly<Record<string, readonly StoryPanel[]>> = {
  garage: [
    [{ kind: 'caption', spot: 'top-left', text: "Late summer. Mom's garage." }],
    [
      { kind: 'caption', spot: 'top-left', text: 'First, the car had to go.' },
      { kind: 'caption', spot: 'bottom-right', text: 'The cat stayed.', late: true },
    ],
    [
      {
        kind: 'bubble',
        spot: 'top-left',
        tail: 'right',
        text: "We're going to\nchange the world!",
      },
    ],
    [
      {
        kind: 'bubble',
        spot: 'top-left',
        tail: 'right',
        text: "That's lovely.\nCan it do recipes?",
      },
      {
        kind: 'bubble',
        spot: 'bottom-right',
        tail: 'left',
        text: 'You have until dinner.\nThen I want my garage back.',
        late: true,
      },
    ],
  ],
  'open-plan': [
    [{ kind: 'caption', spot: 'top-left', text: 'Monday. Unit 4, on the ring road.' }],
    [{ kind: 'bubble', spot: 'top-left', tail: 'right', text: 'It has carpet!' }],
    [
      { kind: 'caption', spot: 'top-left', text: "It didn't have walls." },
      {
        kind: 'bubble',
        spot: 'top-right',
        tail: 'left',
        text: 'Let\'s call it\n"open plan".',
        late: true,
      },
    ],
    [
      { kind: 'caption', spot: 'top-left', text: 'So the desks went in the middle.' },
      {
        kind: 'bubble',
        spot: 'top-right',
        tail: 'right',
        text: "Don't walk.\nThrow it!",
        late: true,
      },
    ],
  ],
  'scale-up': [
    [{ kind: 'caption', spot: 'top-left', text: 'Late autumn. The old biscuit works.' }],
    [
      {
        kind: 'bubble',
        spot: 'top-left',
        tail: 'right',
        text: 'Nothing ships\nwithout a review.',
      },
    ],
    [
      { kind: 'caption', spot: 'top-left', text: 'The review desk is down the hall.' },
      { kind: 'caption', spot: 'bottom-right', text: 'So is yoga.', late: true },
    ],
    [
      {
        kind: 'bubble',
        spot: 'top-left',
        tail: 'left',
        text: 'It takes two of you.\nEvery time.',
      },
      { kind: 'caption', spot: 'bottom-right', text: 'And then all the way back.', late: true },
    ],
  ],
};

/** The picture after a level's first win, by level id, like `STORY_PAGES`; it ends on where YOTTA goes next. */
export const STORY_ENDINGS: Readonly<Record<string, readonly StoryPanel[]>> = {
  garage: [
    [
      {
        kind: 'bubble',
        spot: 'top-left',
        tail: 'right',
        text: "Here's your first investment.\nNow get out of my garage.",
      },
      {
        kind: 'caption',
        spot: 'bottom-right',
        text: 'Monday: Unit 4. It has carpet.',
        late: true,
      },
    ],
  ],
  'open-plan': [
    [
      {
        kind: 'bubble',
        spot: 'top-left',
        tail: 'right',
        text: 'I like it here.\nI left 47 comments.',
      },
      {
        kind: 'caption',
        spot: 'bottom-right',
        text: 'The first hire. Next: a place with a review room.',
        late: true,
      },
    ],
  ],
  'scale-up': [
    [
      {
        kind: 'bubble',
        spot: 'top-left',
        tail: 'left',
        text: "It's from an investor!\nI have two comments.",
      },
      {
        kind: 'caption',
        spot: 'bottom-right',
        text: 'Next: a rooftop loft. With real customers.',
        late: true,
      },
    ],
  ],
};

/** What someone in the story says on the results of a round without a star, by level id. */
const STORY_LOSSES: Readonly<Record<string, { text: string; from: string }>> = {
  garage: { text: "Dinner's ready.\nTry again tomorrow, dear.", from: 'Love, Mom ♥' },
};

/** The note on a round's results: only without a star, and only where the story has one. */
export function lossNote(levelId: string, stars: number): { text: string; from: string } | null {
  return stars > 0 ? null : (STORY_LOSSES[levelId] ?? null);
}

export const STORY_HINT = 'E / right Shift / A: next · Esc or B twice: skip the story';
export const ENDING_HINT = 'E / right Shift / A: to the stars';
/** Online, for guests: only the host goes back or skips. */
export const STORY_GUEST_HINT = 'E / right Shift / A: next';
export const BRIEF_GUEST_HINT = '◀ ▶: role · ▲: level guide';
/** After the first back on a story page, by who pressed it. */
export function storySkipText(playerId: number): string {
  return `P${playerId} wants to skip: press again`;
}

export const CREW_TITLE = "Who's founding YOTTA?";
export const CREW_HINT = '◀ ▶: role · E / right Shift / A: join, then ready · Esc / B: undo';
export const CREW_GO_HINT = 'Confirm again: go now · Join or Esc / B: not yet';
export function crewGoText(seconds: number): string {
  return `Off we go in ${seconds}…`;
}
/** A role in one line, for its card on the crew screen. */
export const ROLE_TAGLINES: Readonly<Record<RoleId, string>> = {
  generalist: 'Does everything. Sleeps never.',
  frontend: 'Has opinions about your padding.',
  backend: 'Speaks fluent YAML.',
  qa: 'Orders minus one beers.',
  platform: 'It works on their cluster.',
};
export const ROLE_SHORT_LABELS: Readonly<Record<RoleId, string>> = {
  generalist: 'Full-stack',
  frontend: 'Frontend',
  backend: 'Backend',
  qa: 'QA',
  platform: 'Platform',
};

/** The jobs a role can be good at, on its card. */
export const ROLE_JOB_LABELS = {
  frontend: 'frontend',
  backend: 'backend',
  infra: 'infra',
  test: 'testing',
  repair: 'repairs',
} as const;
export const ROLE_ALL_ROUND = 'Good at every job';
export const ROLE_THE_REST = 'the rest';
/** On an empty seat, before and after the key that takes it. */
export const CREW_JOIN_TEXT = 'Join';
export const CREW_GAMEPAD_TEXT = 'on a gamepad';
export const CREW_READY_TEXT = 'READY!';
export const CREW_READY_ASK = 'ready?';
export const CREW_AWAY_TEXT = 'reconnecting…';
/** What the two action buttons do, next to their keys on a briefing chip. */
export const BRIEF_KEYS = { interact: 'grab', work: 'work' } as const;
export const BRIEF_GUIDE_TITLE = 'Level guide';

/** The note a level's briefing is written on: who wants what, and until when. */
export const LEVEL_NOTES: Readonly<
  Record<string, { title: string; text: string; from: string; until: string }>
> = {
  garage: {
    title: 'Kids! A few small requests.',
    text: 'Everything out the garage door before dinner!',
    from: 'Love, Mom ♥',
    until: 'before dinner',
  },
};
/** The route through a first level, pinned to its stations in this order. */
export const BRIEF_PINS = {
  inbox: 'Grab a ticket',
  keyboard: 'Code it',
  testBench: 'Test it',
  pipeline: 'Build it',
  ship: 'Ship it!',
} as const;
/** The goal on the note and under the countdown: the first star. */
export function goalPointsText(points: number): string {
  return `★ ${points} points`;
}
export function goalTimeText(seconds: number): string {
  const minutes = Math.round((seconds / 60) * 10) / 10;
  return `in ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`;
}
export const BRIEF_HINT = '◀ ▶: role · ▲: level guide · Esc / B: map';
export const BRIEF_STORY_HINT = '◀ ▶: role · ▲: level guide · ▼: story again · Esc / B: map';
export const ROLE_FIT_TEXT = { good: '▲ good fit', fine: '✓ fits', slow: '▼ slow' } as const;

/** One line under each level's name on the level select, by level id. */
export const LEVEL_BLURBS: Readonly<Record<string, string>> = {
  garage: 'Where every unicorn starts: one tiny garage.',
  'open-plan': 'Our first office, split by a desk row. Throw it over!',
  'scale-up': 'Two rooms and a long hallway. Code reviews are down the hall.',
  'seed-round': 'Real customers! Production breaks. Hotfixes jump the bug queue.',
  'demo-day': 'A leaky tap floods the floor. Fix it or slide.',
  'on-call': 'Night shift. The mop robot never stops, and it leaves the floor wet.',
  'middle-management': 'Meet your new manager. Mind the walking status update.',
  hypergrowth: 'Two floors, one lift and a mail chute. The stairs are a long way round.',
  'hot-desking': 'Three floors, one lift, no stairs and two managers.',
  'back-to-back': 'Calendar invites, two meeting rooms, doors that shut while you meet.',
  synergy: 'The boardroom walls fold away on a schedule. Reorg!',
  'the-reorg': 'Three floor plans in one round, and turnstiles that flip.',
  'the-atrium': 'Two buildings, an atrium, belts, a skybridge and a travelator.',
  'design-sprint': 'Whiteboards behind a revolving door. Pair up to code faster.',
  monorepo: 'Front end and back end in two towers. Merge in the middle, or take the shuttle.',
  hackathon: 'Everything at once: belts, spills, a lift, a partition and belt outages.',
};

/** Chapter names, by chapter id. */
export const CHAPTER_NAMES: Readonly<Record<string, string>> = {
  garage: 'Garage',
  startup: 'Startup',
  'scale-up': 'Scale-Up',
  enterprise: 'Enterprise',
  'big-tech': 'Big Tech',
};

/** One line under each chapter's name: its new mechanic. */
export const CHAPTER_BLURBS: Readonly<Record<string, string>> = {
  garage: 'Two founders and a dream.',
  startup: 'New: production incidents and spills',
  'scale-up': 'New: the wandering manager and lifts',
  enterprise: 'New: meetings and reorgs',
  'big-tech': 'New: belts, design, merges, the campus',
};

/** Shown on the results when the score beats the best so far. */
export const NEW_BEST_TEXT = 'New best!';

/** Shown on the results when the round opened the next level. */
export const LEVEL_UNLOCKED_TEXT = 'Level unlocked!';

/** The speaker button in the corner: what clicking it (or pressing M) does. */
export const SOUND_TOGGLE_TITLE = { mute: 'Sound off (M)', unmute: 'Sound on (M)' } as const;

/** The big name on the title screen. */
export const GAME_TITLE = 'OverEngineered';
export const GAME_TAGLINE = 'Ship it before the customer notices.';
/** On the title screen until someone presses a button. */
export const PRESS_ANY_BUTTON_TEXT = 'Press any button';
/** Demo mode: the tag in the corner while bots play. */
export const DEMO_TAG = 'Demo';
export const DEMO_PRESS_TEXT = 'Press any button to play';
/** Demo mode: when the bots' round is over. */
export function demoScoreText(score: number): string {
  return `The bots scored ${score}. Think you can beat them?`;
}

/** Menu lines, by the flow's menu item. */
export const MENU_LABELS = {
  play: 'Play',
  hostOnline: 'Host online',
  joinOnline: 'Join online',
  settings: 'Settings',
  credits: 'Credits',
  resume: 'Resume',
  restart: 'Restart',
  levelSelect: 'Level select',
  changePlayers: 'Change players',
  quit: 'Quit to title',
  leaveRoom: 'Leave room',
  keepPlaying: 'Keep playing',
  next: 'Next level',
  retry: 'Retry',
  volume: 'Sound volume',
  music: 'Music volume',
  shake: 'Screen shake',
  playerList: 'Player list',
  graphics: 'Graphics',
  profile: 'Online profile',
  copyId: 'Copy ID',
  changeName: 'Change name',
  changeId: 'Use another ID',
  back: 'Back',
} as const;

export const PAUSED_TITLE = 'Paused';
export const SETTINGS_TITLE = 'Settings';
export const CREDITS_TITLE = 'Credits';

/**
 * The file names in the menu windows' title bars: the menus look like a
 * code editor, each window showing a file.
 */
export const WINDOW_FILES = {
  title: 'main.ts',
  pause: 'pause.ts',
  settings: 'settings.json',
  results: 'results.log',
  resultsMenu: 'next.ts',
  credits: 'CREDITS.md',
  profile: 'profile.json',
  profileMenu: 'profile.ts',
  roomCode: 'room.code',
  roomMenu: 'room.ts',
  profileDialog: 'prompt.txt',
} as const;

/** The branch on the left of the menus' status bar. */
export const STATUS_BRANCH = '⎇ main';
/** Over the chapter's name on the level select: the folder the chapters sit in. */
export const CHAPTER_FOLDER = '~/campaign/';
/** The label on the left half of the level select's star badge. */
export const STAR_BADGE_LABEL = 'stars';

/** A level's file in its window's title bar, e.g. "level-2-1.ts". */
export function levelFile(chapter: number, level: number): string {
  return `level-${chapter}-${level}.ts`;
}

/** On a level's card: its chapter and place in it, e.g. "Level 2-1". */
export function levelLabel(chapter: number, level: number): string {
  return `Level ${chapter}-${level}`;
}

/** On a locked chapter: how many stars it takes, and how many you have. */
export function chapterGateHint(needed: number, have: number): string {
  return `Needs ${needed} ★ · you have ${have}`;
}

/** On the card of a level in a locked chapter (the chapter banner says how many you have). */
export function chapterGateShort(needed: number): string {
  return `Chapter needs ${needed} ★`;
}

/** The sign on a locked chapter's road barrier, on the world map: the stars it takes. */
export function gateSign(needed: number): string {
  return `★ ${needed}`;
}

/** Shown on the results when the round opened a new chapter. */
export const CHAPTER_UNLOCKED_TEXT = 'Chapter unlocked!';

/** On a locked level's card: what it takes to open it. */
export function unlockHint(stars: number, previousLevel: string): string {
  return `Get ${stars} ★ on ${previousLevel}`;
}

/** Title of the bug that comes back after shipping a ticket called `title`. */
export function bugTitle(title: string): string {
  return `Bug: ${title.replace(/^Bug: /, '')}`;
}

/** Under every menu: which buttons do what. */
export const MENU_HINT = 'Enter, E or gamepad A: choose · Esc or gamepad B: back';
/** Under the level select. */
export const LEVEL_SELECT_HINT =
  'Arrows, WASD or stick: drive · Enter, E or gamepad A: play · Esc or gamepad B: change players';
/** Under the level select for an online guest: the host picks. */
export const LEVEL_SELECT_GUEST_HINT =
  'The host picks the level · Enter or gamepad A: join the next round if you have no player yet';
/** In the round, bottom center for a moment: how to pause. */
export const PAUSE_HINT = 'Esc or Start: pause';

/** The picture on a level's intro card that shows its new mechanic. */
export type IntroPicture =
  | 'basics'
  | 'throw'
  | 'review'
  | 'incident'
  | 'manager'
  | 'meeting'
  | 'atrium'
  | 'design'
  | 'merge'
  | 'carousel'
  | 'spill'
  | 'mop'
  | 'lift'
  | 'reorg';

/** On the intro card of a level that teaches something new: one line and a picture. */
export const LEVEL_INTRO_TIPS: Readonly<Record<string, { text: string; picture: IntroPicture }>> = {
  garage: {
    picture: 'basics',
    text: 'Grab a ticket from the inbox, work it at each station in order, then ship it before the customer gives up.',
  },
  'open-plan': {
    picture: 'throw',
    text: 'Nowhere to put it down? Hold pick-up to throw the ticket. A teammate facing it catches it.',
  },
  'scale-up': {
    picture: 'review',
    text: 'With two or more of you, some features need a code review: two players work the review station together.',
  },
  'seed-round': {
    picture: 'incident',
    text: 'Production incident! The red hotfix jumps the bug queue: code it, build it, ship it. Nothing else ships and no new features come in until it does.',
  },
  'middle-management': {
    picture: 'manager',
    text: 'The manager wanders the office and walks right into you. Go around.',
  },
  'the-atrium': {
    picture: 'atrium',
    text: 'Throw tickets across the atrium, put them on a belt or walk round the bottom. Drop one in and its work is gone: git reset --hard.',
  },
  'design-sprint': {
    picture: 'design',
    text: 'Some features start at the whiteboard: design them first and they code faster. Two at one keyboard code faster too.',
  },
  monorepo: {
    picture: 'merge',
    text: 'Full-stack features come as a front end and a back end. Code both, then put them together on the merge station.',
  },
  hackathon: {
    picture: 'carousel',
    text: 'A long belt runs round the middle and drops tickets on the counter at the bottom: put one on anywhere and it comes round.',
  },
  'back-to-back': {
    picture: 'meeting',
    text: 'Calendar invites: the invited player sits in the meeting room for a few seconds, or you lose points.',
  },
  'demo-day': {
    picture: 'spill',
    text: 'Wet floor: you slide! The leaky tap floods the floor round it. Hold work at the tap to fix it, or go round.',
  },
  hypergrowth: {
    picture: 'lift',
    text: 'Two floors! Stand in the lift and it takes you up or down, ticket and all. Drop finished work down the mail chute. The stairs always work.',
  },
  'hot-desking': {
    picture: 'lift',
    text: 'Three floors, one lift, and the stairwell is closed for the refit. The lift stops at every floor in turn: from the middle floor, check which way it goes before you get in.',
  },
  synergy: {
    picture: 'reorg',
    text: 'Reorg! Walls and desks move on a schedule. Stripes and a countdown warn you; a ticket on a rolling desk rolls with it.',
  },
  'the-reorg': {
    picture: 'reorg',
    text: 'Three floor plans in one round. Badge turnstiles only let you through one way (follow the arrow) and flip in a reorg; the staff door always works.',
  },
  'on-call': {
    picture: 'mop',
    text: 'The mop robot never stops: it shoves you aside and leaves a wet trail. Pick the dry way round.',
  },
};

/** On the first level's intro card: every button. */
export const INTRO_CONTROLS: readonly { action: string; keys: string }[] = [
  { action: 'Move', keys: 'WASD · arrows · stick' },
  { action: 'Pick up / put down', keys: 'E · right Shift · A' },
  { action: 'Work (hold)', keys: 'Q · / · X' },
  { action: 'Dash', keys: 'left Shift · right Alt · B' },
];

/** Over the recipes on the intro card. */
export const INTRO_ORDERS_TITLE = 'Orders';
/** Names of the recipes on the intro card, by ticket kind. */
export const INTRO_RECIPE_NAMES = {
  designed: 'Feature with design',
  fullstack: 'Full-stack (two parts)',
  feature: 'Feature',
  reviewed: 'Feature with review',
  bug: 'Bug fix',
  incident: 'Hotfix',
} as const;
/** The last word of the countdown, as the round starts. */
export const COUNTDOWN_GO_TEXT = 'SHIP IT!';

/** First-level hints over the map, by hint id. */
export const HINT_TEXTS = {
  inbox: 'Grab a ticket here',
  keyboard: 'Hold work here to code',
  ship: 'Ship it here!',
} as const;

/** A new player's display name is this plus four digits from their user id, e.g. "Dev 1234". */
export const DEFAULT_DISPLAY_NAME_PREFIX = 'Dev';

/** The online profile screen, under Settings. */
export const PROFILE_TEXT = {
  title: 'Online profile',
  idLabel: 'Your ID',
  nameLabel: 'Name',
  about: 'Copy your ID to another browser (Use another ID) to take your progress along.',
  copied: 'ID copied!',
  copyFailed: "Couldn't copy: select the ID above and copy it by hand.",
  idChanged: 'Now playing as this ID.',
  nameChanged: 'Name changed.',
  serverOnline: 'Progress synced with the server.',
  serverOffline: 'Server not reachable: progress stays on this device for now.',
  serverSyncing: 'Syncing with the server…',
  nameDialog: 'Your name, as others see it online',
  idDialog: 'Paste the ID from your other browser',
  idConfirm:
    "Switch to this ID? This browser's progress is added to it; the old ID is forgotten here unless you copied it.",
  dialogHint: 'Enter: OK · Esc: cancel',
  confirmHint: 'Enter: switch · Esc: cancel',
  ok: 'OK',
  cancel: 'Cancel',
  badId: 'That is not a user ID (it looks like 8-4-4-4-12 hex digits).',
  badName: 'A name needs 1 to 24 characters.',
} as const;

/** Why a flow command (`applyCommand` in `src/flow/commands.ts`) was refused. */
export const COMMAND_FAILURE_TEXT = {
  rosterLocked: 'Roles and readiness are locked until the next team confirmation.',
  unknownPlayer: 'That player is not in the roster.',
  unknownRole: 'Unknown role.',
} as const;

/** Hosting, joining and the online lobby. */
export const ONLINE_TEXT = {
  joinTitle: 'Join online',
  joinPrompt: "Type the room's code",
  joinCodeHint:
    'Type the code · Enter: join · Esc: back · Gamepad: up/down letter, left/right move, A join, B back',
  joining: 'Joining…',
  codeLabel: 'Room code',
  copy: 'Copy',
  copied: 'Copied!',
  copyFailed: 'Copy failed: tell them the code',
  leave: 'Leave room',
  back: 'Back to the title',
  host: 'Host',
  you: '(you)',
  nameLabel: 'Your name',
  changeName: 'Change name',
  saveName: 'Save',
  cancelName: 'Cancel',
  noPlayers: 'No players joined yet',
  joinPlayerHint: 'Press Enter or gamepad A to join',
  readyHint: '◀ ▶: role · E, right Shift or gamepad A on your own device: ready',
  waitReadyHint: 'Waiting for the others to get ready',
  leaveHint: 'Esc or gamepad B: leave the room',
  roomMenuTitle: 'Room',
  roomMenuHint: 'The room plays on while this is open',
  closedHint: 'Esc or gamepad B: back to the title',
  roomLabel: 'Room',
  /** The ping corner (dev, `N` toggles it). */
  ping: 'Ping',
  waitingForSnapshots: 'waiting for the server',
  lagSimulated: 'simulated lag',
  noPrediction: 'no prediction',
  status: {
    connecting: 'Connecting to the server…',
    rejoining: 'Getting back into the room…',
    connected: 'Connected',
    reconnecting: 'Reconnecting…',
    closed: 'Disconnected',
  },
  /** Over the screen while this browser reconnects. */
  reconnectingBanner: 'Connection lost. Reconnecting…',
  /** On the bar and in the lobby for others whose connection dropped. */
  memberReconnecting: 'reconnecting…',
  /** On the bar for someone who joined while a round ran (or has no player). */
  spectating: "Round in progress: you're watching, you'll join after it",
  /** On the level select and results for someone without a player. */
  joinNextRound: 'Press Enter or gamepad A to join the next round',
  /** Under the online lobby after one Esc. */
  leaveConfirmHint: 'Press Esc or gamepad B again to leave the room',
  /** What a guest sees on the screens only the host drives. */
  waiting: {
    levelSelect: 'Host is choosing a level',
    intro: 'Host starts the round',
    paused: 'Paused by the host',
    results: 'Host is choosing what is next',
  },
  errors: {
    badCode: 'A code is 4 letters, like ABCD.',
    wrongCode: 'No room with that code. Check it with the host.',
    roomFull: 'That room is full (4 players at most).',
    serverFull: 'All servers are full. Try again in a minute.',
    protocolMismatch: 'That room runs another version of the game. Reload the page and try again.',
    unreachable: 'The server is not reachable. Is it running?',
    disconnected: 'The connection to the room was lost.',
    reconnectFailed: "Couldn't get back into the room in time. It may have closed.",
    serverShutdown: 'The server is restarting. Host a new room in a minute.',
    roomClosed: 'The room closed after a long time without anyone playing.',
  },
} as const;
