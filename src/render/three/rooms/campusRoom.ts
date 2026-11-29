/**
 * Where the campus's story pieces go (the `campus` wall theme, 5-1 The
 * Atrium; see `docs/plan/the-atrium-environment.md`): MONOLITH's old
 * campus the week YOTTA moved in, two office wings across a glass atrium.
 * Everything is read from the map: the atrium's span (`atriumSpan`, the gap
 * tiles' columns) splits the floor into the west wing (YOTTA's, moved in)
 * and the east wing (still MONOLITH's); what stands in front of a wall
 * decides what hangs on it; the inbox, the ship and the bin are the mail
 * room's hatch, the release dock and the OLD BRAND chute.
 *
 * From that: board-formed concrete walls on a black steel kick under cool
 * precast coping, oak fins on every face that looks into the atrium, black
 * lacquer panels on the east wing's back faces; YOTTA's things on the west
 * wing's faces (the `yotta.` poster, the original roadmap, the sprint
 * board, the team's photos, the dock's RELEASES sign, the chute's OLD
 * BRAND sign, MONOLITH's own belt and wayfinding signs) and MONOLITH's on
 * the east's (the M logo under a `yotta.` sticker, gilt-framed values, the
 * pale squares where pictures hung, a break-glass box); the corner piers
 * dressed (MONOLITH's trophy cabinet along the east wing's, the garage
 * photo in a case and a plant on the west wing's); pale oak boards with
 * chair mats, castor marks, a rug and sticky notes in the west; grey M
 * carpet in a black-and-gilt border inlay along every wall and station,
 * a worn path from the bug queue to the tests, YOTTA's first new tiles by
 * the belt and the dents of MONOLITH's desks in the east; a steel deck on
 * the bridges; each wing's own kit in clusters on its wall tops, low
 * clusters and blown leaves on the low front walls; black steel
 * wall-washers on the back faces' tops. No
 * three.js here, so it can be tested.
 */

import { type GridPoint, type LevelMap, getTile } from '../../../sim/level';
import { type Vec3, fitCamera3d, projectPoint, roundInsets } from '../../projection';
import { type WallPiece, levelSalt, tileHash, wallPiece } from '../../mapShape';
import { atriumSpan } from '../atrium/levels';
import { FRONT_WALL_HEIGHT, WALL_HEIGHT, levelBox } from '../layout';
import { type Doorway, type Side, findDoorways } from './stageSetRoom';

export type { Doorway, Side };

/** Which part of the campus a tile is in: a wing, or the atrium's span between them. */
export type Wing = 'west' | 'east' | 'bridge';

// ---- The floor's wear ----

/** A floor tile's wear: `kind * CAMPUS_KIND + flags`. */
export const CAMPUS_KIND = 1 << 28;
export const CAMPUS_FLOOR = {
  /** YOTTA's wing: pale oak boards. */
  oak: 0,
  /** MONOLITH's wing: grey carpet tiles with a faint M. */
  carpet: CAMPUS_KIND,
  /** A bridge over the atrium: a steel deck. */
  deck: 2 * CAMPUS_KIND,
  /** Under a travelator: its pit's steel (the travelator itself is the Atrium track's). */
  travel: 3 * CAMPUS_KIND,
  /** A door in a wall line: a concrete threshold and a mat. */
  threshold: 4 * CAMPUS_KIND,
} as const;

/** Placed wear, as flags on a floor tile. */
export const FLOOR_WEAR = {
  /** A concrete nosing along the tile's edge to a drop: −x, +x, −z, +z. */
  noseW: 1,
  noseE: 2,
  noseN: 4,
  noseS: 8,
  /** YOTTA's rug on this tile, its border along the edges that end it. */
  rug: 16,
  rugN: 32,
  rugS: 64,
  rugW: 128,
  rugE: 256,
  /** The rug's corner turned up (at the tile's corner its two border edges meet). */
  rugFold: 512,
  /** A chair mat before a keyboard. */
  mat: 1024,
  /** Castor arcs. */
  castor: 2048,
  /** Sticky notes dropped by a wall. */
  notes: 4096,
  /** The worn path in the carpet: the sides of the tile it leaves by (−x, +x, −z, +z); one side only is its frayed end. */
  wornW: 1 << 13,
  wornE: 1 << 14,
  /** Dents in the carpet where MONOLITH's desks stood. */
  dents: 1 << 15,
  /** A lanyard dropped on the floor. */
  lanyard: 1 << 16,
  wornN: 1 << 17,
  wornS: 1 << 18,
  /** MONOLITH's black lacquer border inlay with its gilt line, along a wall or station edge: −z, +z, −x, +x. */
  borderN: 1 << 19,
  borderS: 1 << 20,
  borderW: 1 << 21,
  borderE: 1 << 22,
  /** The border turning round a wall's corner in this tile's corner: −x−z, +x−z, −x+z, +x+z. */
  cornerNW: 1 << 23,
  cornerNE: 1 << 24,
  cornerSW: 1 << 25,
  cornerSE: 1 << 26,
  /** YOTTA's first new carpet tiles, violet-grey, laid over MONOLITH's. */
  newTiles: 1 << 27,
} as const;

/** Every worn-path flag. */
export const WORN = FLOOR_WEAR.wornW | FLOOR_WEAR.wornE | FLOOR_WEAR.wornN | FLOOR_WEAR.wornS;
/** Every border-inlay flag. */
export const BORDER =
  FLOOR_WEAR.borderN |
  FLOOR_WEAR.borderS |
  FLOOR_WEAR.borderW |
  FLOOR_WEAR.borderE |
  FLOOR_WEAR.cornerNW |
  FLOOR_WEAR.cornerNE |
  FLOOR_WEAR.cornerSW |
  FLOOR_WEAR.cornerSE;

// ---- The faces ----

/** What hangs on a face the camera sees. */
export type CampusArt =
  // YOTTA's wing.
  | 'yottaPoster'
  | 'roadmap'
  | 'teamPhotos'
  | 'sprintBoard'
  | 'releasesSign'
  | 'oldBrandSign'
  | 'mailEast'
  | 'mailWest'
  | 'wayfinding'
  // MONOLITH's wing.
  | 'monolithLogo'
  | 'thinkMonolithic'
  | 'synergyVerb'
  | 'ghostFrames'
  | 'employeeMonth'
  | 'breakGlass';

/** Art on the +z face of wall (x, y). */
export interface CampusArtSpot {
  x: number;
  y: number;
  art: CampusArt;
}

/** The order each kind of face picks its art in (the first not used yet, else the first). */
const WEST_ART: Readonly<Record<string, readonly CampusArt[]>> = {
  ship: ['releasesSign'],
  bin: ['oldBrandSign'],
  conveyorE: ['mailEast'],
  conveyorW: ['mailWest'],
  back: ['yottaPoster', 'roadmap', 'sprintBoard', 'teamPhotos'],
  station: ['teamPhotos', 'roadmap', 'sprintBoard'],
  other: ['wayfinding', 'teamPhotos'],
};
const EAST_ART: Readonly<Record<string, readonly CampusArt[]>> = {
  counter: ['monolithLogo', 'ghostFrames'],
  pipeline: ['ghostFrames', 'employeeMonth'],
  testBench: ['employeeMonth', 'ghostFrames'],
  conveyorE: ['mailEast'],
  conveyorW: ['mailWest'],
  back: ['thinkMonolithic', 'synergyVerb', 'ghostFrames', 'employeeMonth'],
  station: ['ghostFrames', 'employeeMonth'],
  other: ['breakGlass', 'ghostFrames'],
};

/**
 * A corner pier's dressing: the trophy cabinet hung along the room face of
 * the east wing's frontmost tall side wall (`span` tiles long, centred on
 * (x, y), turned by `yaw` so its front looks into the room); the garage
 * photo in a display case on the outer face of the west wing's front
 * corner pier.
 */
export interface CampusPier {
  x: number;
  y: number;
  yaw: number;
  span: number;
  art: 'trophyWall' | 'garageCase';
}

// ---- The wall tops ----

/** YOTTA's kit, on the west wing's tops. */
export const YOTTA_TOPS = [
  'cableBox',
  'violetMug',
  'plantCutting',
  'labelPrinter',
  'stickerRolls',
  'hoodieStack',
  'succulent',
  'rubberDuck',
  'stickerLaptop',
  'headphones',
  'pothos',
  'deskFan',
  'pierPlant',
] as const;
/** MONOLITH's leftovers, on the east wing's tops. */
export const MONOLITH_TOPS = [
  'deskTidy',
  'crystalAward',
  'monolithBinder',
  'deskPhone',
  'newtonCradle',
  'blackMug',
  'nameplate',
  'annualReports',
  'fakeTopiary',
  'puttingCup',
  'deskGlobe',
  'lanyardStand',
] as const;
/** The story's own kit: mail by the hatch, the dock's kit, the chute's spill. */
export const STORY_TOPS = {
  mail: ['envelopeTray', 'parcelStack'],
  dock: ['shipLabels', 'parcelOut'],
  chute: ['merchSpill', 'monolithBinder'],
} as const;
/** The story's kit where the wall beside its door is a low one. */
export const STORY_LOW = {
  mail: ['envelopeTray'],
  dock: ['shipLabels', 'parcelOut'],
  chute: ['merchSpill', 'lanyardTangle'],
} as const;
/** Low kit for the low front walls: every piece at most `LOW_TOP_MAX` high. */
export const YOTTA_LOW = [
  'stickyPad',
  'notebook',
  'stickerSheet',
  'frontCables',
  'frontPrinter',
  'frontMug',
  'flyerStack',
  'cuttingJar',
] as const;
export const MONOLITH_LOW = [
  'cardTray',
  'coaster',
  'goldPen',
  'bindersFlat',
  'frontPhone',
  'awardWrapped',
  'frontTidy',
  'lanyardPile',
  'badgeTray',
] as const;
/** The low front walls' clusters, each wing's in turn (no two neighbours alike). */
export const YOTTA_FRONT: readonly (readonly (typeof YOTTA_LOW)[number][])[] = [
  ['frontCables', 'frontPrinter', 'frontMug'],
  ['flyerStack', 'cuttingJar'],
  ['notebook', 'stickyPad'],
];
export const MONOLITH_FRONT: readonly (readonly (typeof MONOLITH_LOW)[number][])[] = [
  ['bindersFlat', 'frontPhone'],
  ['awardWrapped', 'frontTidy'],
  ['lanyardPile', 'badgeTray'],
  ['cardTray', 'goldPen'],
];

export type CampusTopKind =
  | (typeof YOTTA_TOPS)[number]
  | (typeof MONOLITH_TOPS)[number]
  | (typeof STORY_TOPS)[keyof typeof STORY_TOPS][number]
  | (typeof STORY_LOW)[keyof typeof STORY_LOW][number]
  | (typeof YOTTA_LOW)[number]
  | (typeof MONOLITH_LOW)[number]
  | 'leafDrift';

/** How tall the low front walls' kit stands at most (the front strip stays low). */
export const LOW_TOP_MAX = 0.25;

/** A wall-top prop: its tile, its slide off the tile's middle (tiles), kind, turn, and what it stands on. */
export interface CampusTop {
  x: number;
  y: number;
  dx: number;
  dy: number;
  kind: CampusTopKind;
  yaw: number;
  h: number;
}

export interface CampusRoom {
  /** The atrium's span (tile edges), or null on a map with no drops. */
  span: { x0: number; x1: number } | null;
  /** The wing of every tile that isn't outside. */
  wings: Record<string, Wing>;
  decos: Record<string, string>;
  floorWear: Record<string, number>;
  capProps: [];
  frontProps: [];
  swaps: Record<string, string>;
  /** Walls with the outside beyond them, and the side it's on. */
  outer: Record<string, Side>;
  art: CampusArtSpot[];
  /** The corner piers' dressing. */
  piers: CampusPier[];
  tops: CampusTop[];
  /** Where the wall-washers stand: on the front edge of each dressed back face's top. */
  washers: Vec3[];
  /** The mail room's hatch behind the inbox, the release dock behind the ship, the chute behind the bin. */
  hatch: Doorway | null;
  dock: Doorway | null;
  chute: Doorway | null;
}

const STEPS = [
  [0, -1],
  [0, 1],
  [-1, 0],
  [1, 0],
] as const;
const SIDE_OF: Readonly<Record<string, Side>> = {
  '0,1': 'front',
  '0,-1': 'back',
  '-1,0': 'left',
  '1,0': 'right',
};

const key = (x: number, y: number) => `${x},${y}`;
const isWall = (map: LevelMap, x: number, y: number) => getTile(map, x, y) === 'wall';
function isOutside(map: LevelMap, x: number, y: number): boolean {
  const t = getTile(map, x, y);
  return t === null || t === 'void';
}
const isFloor = (map: LevelMap, x: number, y: number) => getTile(map, x, y) === 'floor';
const isGap = (map: LevelMap, x: number, y: number) => getTile(map, x, y) === 'gap';
/** A station, counter or belt: a block that isn't a wall. */
function isBlock(map: LevelMap, x: number, y: number): boolean {
  const t = getTile(map, x, y);
  return t !== null && t !== 'wall' && t !== 'void' && t !== 'floor' && t !== 'gap';
}

/** The wing of column x. */
export function wingOf(map: LevelMap, x: number, span = atriumSpan(map)): Wing {
  if (!span) return x < (map.width - 1) / 2 ? 'west' : 'east';
  return x < span.x0 ? 'west' : x > span.x1 ? 'east' : 'bridge';
}

/** Which side of wall x looks into the atrium: 1 its +x face, −1 its −x face, 0 neither. */
export function atriumEdge(x: number, span: { x0: number; x1: number } | null): -1 | 0 | 1 {
  if (!span) return 0;
  if (x + 0.5 === span.x0) return 1;
  if (x - 0.5 === span.x1) return -1;
  return 0;
}

/** The plan of the campus on `map`. */
export function campusRoom(map: LevelMap): CampusRoom {
  const salt = levelSalt(map);
  const span = atriumSpan(map);
  const wings: Record<string, Wing> = {};
  for (let y = 0; y < map.height; y++)
    for (let x = 0; x < map.width; x++)
      if (!isOutside(map, x, y)) wings[key(x, y)] = wingOf(map, x, span);
  const outer = outerWalls(map);
  const art = placeArt(map, outer, wings);
  const hatch = findDoorways(map, 'inbox')[0] ?? null;
  const dock = findDoorways(map, 'ship')[0] ?? null;
  const chute = binDoor(map);
  const washers = washerSpots(outer, art);
  const piers = pierSpots(map, wings, outer);
  const tops = topProps(map, wings, { hatch, dock, chute }, piers, salt);
  return {
    span,
    wings,
    decos: {},
    floorWear: floorWearOf(map, wings, salt),
    capProps: [],
    frontProps: [],
    swaps: wallSwaps(map, outer, wings, span, salt),
    outer,
    art,
    piers,
    tops,
    washers,
    hatch,
    dock,
    chute,
  };
}

// ---- The walls ----

/** Walls with the outside beyond them (front first: a corner shows its front), and the side it's on. */
function outerWalls(map: LevelMap): Record<string, Side> {
  const out: Record<string, Side> = {};
  for (let y = 0; y < map.height; y++)
    for (let x = 0; x < map.width; x++) {
      if (!isWall(map, x, y)) continue;
      for (const [dx, dy] of [
        [0, 1],
        [0, -1],
        [-1, 0],
        [1, 0],
      ] as const)
        if (isOutside(map, x + dx, y + dy)) {
          out[key(x, y)] = SIDE_OF[`${dx},${dy}`] ?? 'back';
          break;
        }
    }
  return out;
}

/**
 * How the campus builds the wall at (x, y): as `wallPiece` has it, except
 * a back wall with the outside behind it and the room before it (the east
 * wing's, a row down from the map's top) stands full height like the west
 * wing's, so it has a face to hang MONOLITH's lacquer on. Render only: the
 * sim and the camera fit don't change.
 */
export function campusPiece(map: LevelMap, x: number, y: number): WallPiece {
  const piece = wallPiece(map, x, y);
  if (piece !== 'wall-front' || y === map.height - 1) return piece;
  if (!isOutside(map, x, y - 1) || isOutside(map, x, y + 1)) return piece;
  return isWall(map, x, y + 1) ? 'wall-inner' : 'wall';
}

/** A face the camera sees with something before it: a full wall, the floor or a block below. */
export function isFace(map: LevelMap, x: number, y: number): boolean {
  if (!isWall(map, x, y) || campusPiece(map, x, y) !== 'wall') return false;
  const t = getTile(map, x, y + 1);
  return t !== null && t !== 'void' && t !== 'gap' && t !== 'wall';
}

/** How many looks each wall has (the boards' grain and the ties' places). */
export const WALL_LOOKS = 3;

/** A wall's build: its wing's finish, its piece, the side looking into the atrium, lacquer on its face. */
export interface CampusWall {
  wing: 'west' | 'east';
  piece: 'wall' | 'wall-front' | 'wall-inner';
  edge: -1 | 0 | 1;
  lacquer: boolean;
  look: number;
}

export const campusWallSwap = (w: CampusWall) =>
  `campus:${w.wing}:${w.piece}:${w.edge}:${w.lacquer ? 1 : 0}:${w.look}`;

/** Every wall build the swaps can name. */
export const CAMPUS_WALLS: readonly CampusWall[] = (['west', 'east'] as const).flatMap((wing) =>
  (['wall', 'wall-front', 'wall-inner'] as const).flatMap((piece) =>
    ([-1, 0, 1] as const).flatMap((edge) =>
      [false, true].flatMap((lacquer) =>
        Array.from({ length: WALL_LOOKS }, (_, look) => ({ wing, piece, edge, lacquer, look })),
      ),
    ),
  ),
);

/**
 * Every wall as the campus's own: board-formed concrete in its wing's
 * finish, oak fins on the face looking into the atrium, black lacquer on
 * the east wing's back faces (MONOLITH's executive wall).
 */
function wallSwaps(
  map: LevelMap,
  outer: Readonly<Record<string, Side>>,
  wings: Readonly<Record<string, Wing>>,
  span: { x0: number; x1: number } | null,
  salt: number,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (let y = 0; y < map.height; y++)
    for (let x = 0; x < map.width; x++) {
      if (!isWall(map, x, y)) continue;
      const wing = wings[key(x, y)] === 'east' ? 'east' : 'west';
      const piece = campusPiece(map, x, y);
      const lacquer = wing === 'east' && outer[key(x, y)] === 'back' && isFace(map, x, y);
      const look = ((tileHash(x + 17, y + 5) ^ salt) >>> 7) % WALL_LOOKS;
      out[key(x, y)] = campusWallSwap({ wing, piece, edge: atriumEdge(x, span), lacquer, look });
    }
  return out;
}

/**
 * Every face the camera sees, dressed by what stands before it: in the
 * west, the release dock's sign over the ship, the chute's over the bin,
 * MONOLITH's belt sign over a belt, YOTTA's things along the back; in the
 * east, MONOLITH's M over the belt's counter, its values and trophies
 * along the back, pale squares and an empty frame over its stations.
 */
function placeArt(
  map: LevelMap,
  outer: Readonly<Record<string, Side>>,
  wings: Readonly<Record<string, Wing>>,
): CampusArtSpot[] {
  const out: CampusArtSpot[] = [];
  const used = new Set<CampusArt>();
  for (let y = 0; y < map.height; y++)
    for (let x = 0; x < map.width; x++) {
      if (!isFace(map, x, y)) continue;
      const lists = wings[key(x, y)] === 'east' ? EAST_ART : WEST_ART;
      const before = getTile(map, x, y + 1);
      const belt = map.conveyors.find((c) => c.x === x && c.y === y + 1);
      const kind =
        before === 'conveyor'
          ? (belt?.dir.x ?? 1) < 0
            ? 'conveyorW'
            : 'conveyorE'
          : before === 'floor'
            ? outer[key(x, y)] === 'back'
              ? 'back'
              : 'other'
            : before && lists[before]
              ? before
              : 'station';
      const prefs = lists[kind] ?? lists.other ?? [];
      const art = prefs.find((a) => !used.has(a)) ?? prefs[0];
      if (!art) continue;
      used.add(art);
      out.push({ x, y, art });
    }
  return out;
}

/** The art that gets a wall-washer over it: everything on a back face, the signs at the doors apart. */
const WASHED: ReadonlySet<CampusArt> = new Set<CampusArt>([
  'yottaPoster',
  'roadmap',
  'sprintBoard',
  'teamPhotos',
  'monolithLogo',
  'thinkMonolithic',
  'synergyVerb',
]);

/**
 * A black steel wall-washer on the front edge of each back face's top that
 * has art (not over a station's face, where it would crowd the station):
 * nothing hangs over the floor, so nothing lands on a player's head.
 */
function washerSpots(outer: Readonly<Record<string, Side>>, art: readonly CampusArtSpot[]): Vec3[] {
  return art
    .filter((a) => WASHED.has(a.art) && outer[key(a.x, a.y)] === 'back')
    .map((a) => ({ x: a.x, y: WALL_HEIGHT, z: a.y + 0.5 }));
}

/**
 * The corner piers: in the east wing, the frontmost run of two or more
 * tall walls along an outer side wall with the room before every tile of
 * it (MONOLITH's trophy cabinet hangs along its room face); in the west
 * wing, a tall wall on a front corner of the outline, the outside in front
 * of it and beside it (the garage photo's display case on its outer face,
 * YOTTA's plant on its top).
 */
function pierSpots(
  map: LevelMap,
  wings: Readonly<Record<string, Wing>>,
  outer: Readonly<Record<string, Side>>,
): CampusPier[] {
  const out: CampusPier[] = [];
  const tall = (x: number, y: number) =>
    isWall(map, x, y) && campusPiece(map, x, y) !== 'wall-front';
  let cabinet: CampusPier | null = null;
  for (let x = 0; x < map.width; x++)
    for (const room of [-1, 1] as const) {
      const side: Side = room < 0 ? 'right' : 'left';
      const ok = (y: number) =>
        tall(x, y) &&
        outer[key(x, y)] === side &&
        isFloor(map, x + room, y) &&
        wings[key(x, y)] === 'east';
      for (let y1 = map.height - 1; y1 >= 0; y1--) {
        if (!ok(y1) || ok(y1 + 1)) continue;
        let y0 = y1;
        while (ok(y0 - 1)) y0--;
        if (y1 - y0 < 1 || (cabinet && cabinet.y >= (y0 + y1) / 2)) continue;
        cabinet = {
          x,
          y: (y0 + y1) / 2,
          yaw: (room * Math.PI) / 2,
          span: y1 - y0 + 1,
          art: 'trophyWall',
        };
      }
    }
  if (cabinet) out.push(cabinet);
  corner: for (let y = map.height - 1; y >= 0; y--)
    for (let x = 0; x < map.width; x++)
      if (
        tall(x, y) &&
        wings[key(x, y)] === 'west' &&
        isOutside(map, x, y + 1) &&
        (isOutside(map, x - 1, y) || isOutside(map, x + 1, y))
      ) {
        out.push({ x, y, yaw: 0, span: 1, art: 'garageCase' });
        break corner;
      }
  return out;
}

// ---- The floor ----

/** The tile a station at (x, y) is worked from: the open floor beside it. */
function frontOf(map: LevelMap, x: number, y: number): GridPoint | null {
  for (const [dx, dy] of [
    [0, 1],
    [1, 0],
    [-1, 0],
    [0, -1],
  ] as const)
    if (isFloor(map, x + dx, y + dy)) return { x: x + dx, y: y + dy };
  return null;
}

function tilesOf(map: LevelMap, tile: string): GridPoint[] {
  const out: GridPoint[] = [];
  for (let y = 0; y < map.height; y++)
    for (let x = 0; x < map.width; x++) if (getTile(map, x, y) === tile) out.push({ x, y });
  return out;
}

/** The shortest walk over floor tiles in one wing, from `a` to `b` round `avoid` (steps into the room first), or []. */
function walk(
  map: LevelMap,
  wings: Readonly<Record<string, Wing>>,
  a: GridPoint,
  b: GridPoint,
  avoid: ReadonlySet<string>,
): GridPoint[] {
  const wing = wings[key(a.x, a.y)];
  const prev = new Map<string, string | null>([[key(a.x, a.y), null]]);
  const queue: GridPoint[] = [a];
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i];
    if (!p) break;
    if (p.x === b.x && p.y === b.y) break;
    for (const [dx, dy] of [
      [0, Math.sign(b.y - p.y) || 1],
      [Math.sign(b.x - p.x) || 1, 0],
      [0, -(Math.sign(b.y - p.y) || 1)],
      [-(Math.sign(b.x - p.x) || 1), 0],
    ] as const) {
      const q = { x: p.x + dx, y: p.y + dy };
      const k = key(q.x, q.y);
      if (prev.has(k) || avoid.has(k) || !isFloor(map, q.x, q.y) || wings[k] !== wing) continue;
      prev.set(k, key(p.x, p.y));
      queue.push(q);
    }
  }
  if (!prev.has(key(b.x, b.y))) return [];
  const path: GridPoint[] = [];
  let k: string | null | undefined = key(b.x, b.y);
  while (k) {
    const [x, y] = k.split(',').map(Number) as [number, number];
    path.unshift({ x, y });
    k = prev.get(k);
  }
  return path;
}

/** The rug's size in tiles (across, deep). */
const RUG = { w: 3, h: 2 } as const;

/**
 * Wear on every open tile: the west wing's pale oak with a chair mat and
 * castor arcs before each keyboard, YOTTA's rug (its corner turned up)
 * against the outer wall at the front, sticky notes dropped by a few
 * walls; the east wing's M carpet with a worn path from the bug queue to
 * each test bench and the dents where MONOLITH's desks stood, a lanyard
 * dropped by a wall; a concrete nosing along every edge to the atrium; a
 * steel deck on the bridges, the travelators' pits, the doors' thresholds.
 * Stations stand on their wing's plain floor; nothing but the plain floor
 * on a spawn.
 */
function floorWearOf(
  map: LevelMap,
  wings: Readonly<Record<string, Wing>>,
  salt: number,
): Record<string, number> {
  const out: Record<string, number> = {};
  const spawns = new Set([...map.spawns, ...map.managerSpawns].map((p) => key(p.x, p.y)));
  const travel = new Set(
    map.marks.filter((m) => m.kind === 'travelator').map((m) => key(m.x, m.y)),
  );
  const kindOf = (x: number, y: number): number => {
    const k = key(x, y);
    if (travel.has(k)) return CAMPUS_FLOOR.travel;
    const wing = wings[k];
    if (wing === 'bridge') return CAMPUS_FLOOR.deck;
    if (
      isFloor(map, x, y) &&
      isWall(map, x - 1, y) &&
      isWall(map, x + 1, y) &&
      !isWall(map, x, y + 1) &&
      !isWall(map, x, y - 1)
    )
      return CAMPUS_FLOOR.threshold;
    return wing === 'east' ? CAMPUS_FLOOR.carpet : CAMPUS_FLOOR.oak;
  };
  for (let y = 0; y < map.height; y++)
    for (let x = 0; x < map.width; x++) {
      if (isOutside(map, x, y) || isGap(map, x, y) || isWall(map, x, y)) continue;
      const kind = kindOf(x, y);
      let noses = 0;
      if (isFloor(map, x, y) && kind !== CAMPUS_FLOOR.travel) {
        if (isGap(map, x - 1, y)) noses |= FLOOR_WEAR.noseW;
        if (isGap(map, x + 1, y)) noses |= FLOOR_WEAR.noseE;
        if (isGap(map, x, y - 1)) noses |= FLOOR_WEAR.noseN;
        if (isGap(map, x, y + 1)) noses |= FLOOR_WEAR.noseS;
      }
      out[key(x, y)] = kind + (spawns.has(key(x, y)) ? 0 : noses);
    }
  /** A plain wing floor tile wear may be added to: floor, no spawn, nothing on it yet but noses. */
  const plain = (x: number, y: number, kind: number) => {
    const k = key(x, y);
    const w = out[k];
    return (
      w !== undefined &&
      isFloor(map, x, y) &&
      !spawns.has(k) &&
      w - (w % CAMPUS_KIND) === kind &&
      w % CAMPUS_KIND === 0
    );
  };
  const add = (x: number, y: number, f: number) => {
    const k = key(x, y);
    if (out[k] !== undefined && isFloor(map, x, y) && !spawns.has(k)) out[k] = (out[k] ?? 0) | f;
  };
  // A chair mat and castor arcs before each of YOTTA's keyboards.
  for (const k of tilesOf(map, 'keyboard')) {
    const f = frontOf(map, k.x, k.y);
    if (f && plain(f.x, f.y, CAMPUS_FLOOR.oak)) add(f.x, f.y, FLOOR_WEAR.mat | FLOOR_WEAR.castor);
  }
  // YOTTA's rug: the frontmost, then leftmost, block of plain oak in the west wing.
  rug: for (let y = map.height - RUG.h; y >= 0; y--)
    for (let x = 0; x <= map.width - RUG.w; x++) {
      let ok = true;
      for (let v = 0; v < RUG.h && ok; v++)
        for (let u = 0; u < RUG.w && ok; u++) ok = plain(x + u, y + v, CAMPUS_FLOOR.oak);
      if (!ok) continue;
      for (let v = 0; v < RUG.h; v++)
        for (let u = 0; u < RUG.w; u++) {
          let f = FLOOR_WEAR.rug;
          if (v === 0) f |= FLOOR_WEAR.rugN;
          if (v === RUG.h - 1) f |= FLOOR_WEAR.rugS;
          if (u === 0) f |= FLOOR_WEAR.rugW;
          if (u === RUG.w - 1) f |= FLOOR_WEAR.rugE;
          // Its front corner away from the wall, turned up where people trip on it.
          if (v === RUG.h - 1 && u === RUG.w - 1) f |= FLOOR_WEAR.rugFold;
          add(x + u, y + v, f);
        }
      break rug;
    }
  // The worn path in MONOLITH's carpet: from the bug queue to every test bench in its wing.
  const benches = tilesOf(map, 'testBench');
  for (const q of tilesOf(map, 'bugQueue')) {
    const from = frontOf(map, q.x, q.y);
    if (!from || wings[key(from.x, from.y)] !== 'east') continue;
    if (tilesOf(map, 'bugQueue').some((o) => o.x === q.x - 1 && o.y === q.y)) continue;
    // One path per group of benches: to the nearest of each run.
    const fronts = benches
      .map((b) => frontOf(map, b.x, b.y))
      .filter((f): f is GridPoint => f !== null && wings[key(f.x, f.y)] === 'east');
    for (const to of fronts) {
      const path = walk(map, wings, from, to, spawns);
      path.forEach((p, i) => {
        let f = 0;
        for (const q of [path[i - 1], path[i + 1]]) {
          if (!q) continue;
          if (q.x < p.x) f |= FLOOR_WEAR.wornW;
          else if (q.x > p.x) f |= FLOOR_WEAR.wornE;
          else if (q.y < p.y) f |= FLOOR_WEAR.wornN;
          else if (q.y > p.y) f |= FLOOR_WEAR.wornS;
        }
        const w = out[key(p.x, p.y)] ?? 0;
        if (w - (w % CAMPUS_KIND) === CAMPUS_FLOOR.carpet) add(p.x, p.y, f);
      });
    }
  }
  // YOTTA's first new carpet tiles, by the belt's counter in MONOLITH's wing: the nearest open tile.
  const edge = (x: number, y: number) => isWall(map, x, y) || isBlock(map, x, y);
  const beltCounters = tilesOf(map, 'counter').filter(
    (c) =>
      wings[key(c.x, c.y)] === 'east' &&
      STEPS.some(([dx, dy]) => getTile(map, c.x + dx, c.y + dy) === 'conveyor'),
  );
  const fresh: { x: number; y: number; d: number }[] = [];
  for (let y = 0; y < map.height; y++)
    for (let x = 0; x < map.width; x++) {
      if (!plain(x, y, CAMPUS_FLOOR.carpet)) continue;
      if (STEPS.some(([dx, dy]) => edge(x + dx, y + dy) || isGap(map, x + dx, y + dy))) continue;
      const d = Math.min(...beltCounters.map((c) => Math.abs(c.x - x) + Math.abs(c.y - y)));
      if (Number.isFinite(d)) fresh.push({ x, y, d });
    }
  fresh.sort((p, q) => p.d - q.d || p.y - q.y || p.x - q.x);
  if (fresh[0]) add(fresh[0].x, fresh[0].y, FLOOR_WEAR.newTiles);
  // Sticky notes by the west's walls, the dents of MONOLITH's desks and a lanyard in the east.
  const byWall = (x: number, y: number) => STEPS.some(([dx, dy]) => isWall(map, x + dx, y + dy));
  const pick = (kind: number, wall: boolean, n: number, f: number, seed: number) => {
    const spots: { x: number; y: number; h: number }[] = [];
    for (let y = 0; y < map.height; y++)
      for (let x = 0; x < map.width; x++)
        if (plain(x, y, kind) && byWall(x, y) === wall)
          spots.push({ x, y, h: (tileHash(x + seed, y + 31) ^ salt) >>> 0 });
    spots.sort((p, q) => p.h - q.h || p.y - q.y || p.x - q.x);
    const chosen: GridPoint[] = [];
    for (const s of spots) {
      if (chosen.length >= n) break;
      if (chosen.some((c) => Math.abs(c.x - s.x) + Math.abs(c.y - s.y) < 3)) continue;
      chosen.push(s);
      add(s.x, s.y, f);
    }
  };
  pick(CAMPUS_FLOOR.oak, true, 3, FLOOR_WEAR.notes, 7);
  pick(CAMPUS_FLOOR.carpet, false, 3, FLOOR_WEAR.dents, 13);
  pick(CAMPUS_FLOOR.carpet, true, 1, FLOOR_WEAR.lanyard, 29);
  // MONOLITH's border inlay along every wall and station edge in its carpet, round the walls' corners.
  const F = FLOOR_WEAR;
  for (let y = 0; y < map.height; y++)
    for (let x = 0; x < map.width; x++) {
      const w = out[key(x, y)];
      if (w === undefined || w - (w % CAMPUS_KIND) !== CAMPUS_FLOOR.carpet) continue;
      let f = 0;
      if (edge(x, y - 1)) f |= F.borderN;
      if (edge(x, y + 1)) f |= F.borderS;
      if (edge(x - 1, y)) f |= F.borderW;
      if (edge(x + 1, y)) f |= F.borderE;
      for (const [dx, dy, c, along, across] of [
        [-1, -1, F.cornerNW, F.borderW, F.borderN],
        [1, -1, F.cornerNE, F.borderE, F.borderN],
        [-1, 1, F.cornerSW, F.borderW, F.borderS],
        [1, 1, F.cornerSE, F.borderE, F.borderS],
      ] as const)
        if (
          !(f & (along | across)) &&
          edge(x + dx, y + dy) &&
          isFloor(map, x + dx, y) &&
          isFloor(map, x, y + dy)
        )
          f |= c;
      if (f) add(x, y, f);
    }
  // Stations stand on their wing's plain floor.
  for (let y = 0; y < map.height; y++)
    for (let x = 0; x < map.width; x++) if (isBlock(map, x, y)) out[key(x, y)] = kindOf(x, y);
  return out;
}

// ---- The doors ----

/** The bin's tile as a one-tile door on the side the outside is on (the chute stands there). */
function binDoor(map: LevelMap): Doorway | null {
  for (const b of tilesOf(map, 'bin'))
    for (const [dx, dy] of STEPS)
      if (isOutside(map, b.x + dx, b.y + dy))
        return { side: SIDE_OF[`${dx},${dy}`] ?? 'left', tiles: [b], mid: b };
  return null;
}

// ---- The wall tops ----

const VIEW = { width: 1440, height: 810 };
/** Screen rectangles the HUD covers at 1440×810 (`HUD_TOP_3D` in `ThreeRoundRenderer.ts`), with a margin. */
export const HUD_RECTS: Readonly<Record<string, readonly [number, number, number, number]>> = {
  orders: [0, 0, 690, 140],
  legend: [0, 610, 220, 745],
  score: [0, 755, 135, 810],
  timer: [1320, 755, 1440, 810],
  mute: [1370, 0, 1440, 60],
};

/** Whether a wall top at (x, y) shows under the HUD (its middle, at its height plus a prop's). */
function underHud(map: LevelMap, x: number, y: number, h: number): boolean {
  const pose = fitCamera3d(levelBox(map), VIEW, roundInsets(VIEW));
  return [-0.45, 0.45].some((dx) =>
    [-0.4, 0.4].some((dz) =>
      [h, h + 0.35].some((hy) => {
        const s = projectPoint(pose, { x: x + dx, y: hy, z: y + dz });
        return Object.values(HUD_RECTS).some(
          ([x0, y0, x1, y1]) => s.x > x0 - 8 && s.x < x1 + 8 && s.y > y0 - 8 && s.y < y1 + 8,
        );
      }),
    ),
  );
}

/** How far apart a cluster's props stand along their wall, in tiles. */
const CLUSTER_STEP = 0.32;
/** How far back from a top's middle the kit stands (the washers keep its front edge). */
const TOP_BACK = -0.1;
/** About how many tiles of a low front run each cluster takes, and how far apart its props stand. */
const FRONT_EVERY = 3.2;
const FRONT_STEP = 0.42;

/**
 * Each wing's kit in clusters on its full walls' tops: the mail room's
 * envelopes and parcels beside the hatch, the dock's labels and an
 * outgoing parcel beside it, MONOLITH's merch spilling from the chute;
 * then a cluster on every other wall top round each wing (a breather
 * between), each through its wing's own kit in turn so no two neighbours
 * match; on the low front walls, a low piece on every second tile. None
 * under the HUD.
 */
function topProps(
  map: LevelMap,
  wings: Readonly<Record<string, Wing>>,
  doors: { hatch: Doorway | null; dock: Doorway | null; chute: Doorway | null },
  piers: readonly CampusPier[],
  salt: number,
): CampusTop[] {
  const out: CampusTop[] = [];
  const clustered = new Set<string>();
  const full = (x: number, y: number) =>
    isWall(map, x, y) && campusPiece(map, x, y) !== 'wall-front';
  /** The run direction of the wall at (x, y): along x unless walls stand above or below it only. */
  const alongX = (x: number, y: number) =>
    isWall(map, x - 1, y) ||
    isWall(map, x + 1, y) ||
    !(isWall(map, x, y - 1) || isWall(map, x, y + 1));
  const turn = (x: number, y: number, k: number) =>
    ((((tileHash(x + 3 + k, y + 11) ^ salt) >>> 3) % 5) - 2) * 0.1;
  const cluster = (x: number, y: number, kinds: readonly CampusTopKind[], h: number) => {
    if (clustered.has(key(x, y)) || underHud(map, x, y, h)) return false;
    clustered.add(key(x, y));
    const ax = alongX(x, y);
    kinds.forEach((kind, k) => {
      const u = (k - (kinds.length - 1) / 2) * CLUSTER_STEP;
      out.push({
        x,
        y,
        dx: ax ? u : 0,
        dy: ax ? TOP_BACK : u * 0.9,
        kind,
        yaw: turn(x, y, k),
        h,
      });
    });
    return true;
  };
  // The story's kit beside its doors, on the full walls along the door's wall line.
  const beside = (d: Doorway | null): GridPoint[] => {
    if (!d) return [];
    const [ax, ay] = d.side === 'back' || d.side === 'front' ? [1, 0] : [0, 1];
    const a = d.tiles[0];
    const b = d.tiles[d.tiles.length - 1];
    if (!a || !b) return [];
    return [
      { x: a.x - ax, y: a.y - ay },
      { x: b.x + ax, y: b.y + ay },
    ].filter((p) => isWall(map, p.x, p.y));
  };
  // A low wall beside a door (between stations on a side wall) gets the low kit only.
  const story = (
    d: Doorway | null,
    high: readonly CampusTopKind[],
    lowKit: readonly CampusTopKind[],
  ) => {
    for (const p of beside(d)) {
      const isLow = campusPiece(map, p.x, p.y) === 'wall-front';
      cluster(p.x, p.y, isLow ? lowKit : high, isLow ? FRONT_WALL_HEIGHT : WALL_HEIGHT);
    }
  };
  story(doors.chute, STORY_TOPS.chute, STORY_LOW.chute);
  story(doors.hatch, STORY_TOPS.mail, STORY_LOW.mail);
  story(doors.dock, STORY_TOPS.dock, STORY_LOW.dock);
  // YOTTA's plant in its violet pot on the west wing's front corner pier.
  for (const p of piers) if (p.art === 'garageCase') cluster(p.x, p.y, ['pierPlant'], WALL_HEIGHT);
  // Then every other full wall round each wing, in reading order.
  const next = { west: 0, east: 0 };
  for (let y = 0; y < map.height; y++)
    for (let x = 0; x < map.width; x++) {
      if (!full(x, y) || clustered.has(key(x, y))) continue;
      if (STEPS.some(([dx, dy]) => clustered.has(key(x + dx, y + dy)))) continue;
      const east = wings[key(x, y)] === 'east';
      const list = east ? MONOLITH_TOPS : YOTTA_TOPS;
      const wing = east ? 'east' : 'west';
      // A wall top inside the room (walls in front and behind) gets two; one that shows its face, three.
      const n = campusPiece(map, x, y) === 'wall' ? 3 : 2;
      const kinds = Array.from(
        { length: n },
        (_, k) => list[(next[wing] + k) % list.length] ?? list[0],
      );
      if (cluster(x, y, kinds, WALL_HEIGHT)) next[wing] += n;
    }
  // The low front walls: a cluster about every three tiles of each run (each wing's kits in
  // turn), and a few amber leaves blown against the outer lip between them.
  const low = (x: number, y: number) =>
    isWall(map, x, y) &&
    campusPiece(map, x, y) === 'wall-front' &&
    !STEPS.some(([dx, dy]) => isBlock(map, x + dx, y + dy));
  const lowNext = { west: 0, east: 0 };
  for (let y = 0; y < map.height; y++)
    for (let x = 0; x < map.width; x++) {
      if (!low(x, y) || low(x - 1, y)) continue;
      let len = 0;
      while (low(x + len, y)) len++;
      const n = Math.max(1, Math.round(len / FRONT_EVERY));
      const centres: number[] = [];
      for (let i = 0; i < n; i++) {
        const c = x + (len * (i + 0.5)) / n - 0.5;
        if (underHud(map, Math.round(c), y, FRONT_WALL_HEIGHT)) continue;
        centres.push(c);
        const east = wings[key(Math.round(c), y)] === 'east';
        const wing = east ? 'east' : 'west';
        const kits = east ? MONOLITH_FRONT : YOTTA_FRONT;
        const kit = kits[lowNext[wing]++ % kits.length] ?? [];
        kit.forEach((kind, k) => {
          const u = c + (k - (kit.length - 1) / 2) * FRONT_STEP;
          const tx = Math.min(x + len - 1, Math.max(x, Math.round(u)));
          out.push({
            x: tx,
            y,
            dx: u - tx,
            dy: k % 2 ? 0.1 : -0.08,
            kind,
            yaw: turn(tx, y, k) * 2,
            h: FRONT_WALL_HEIGHT,
          });
        });
      }
      for (let u = x; u < x + len; u++) {
        if (centres.some((c) => Math.abs(c - u) < 1)) continue;
        const h = (tileHash(u + 5, y + 9) ^ salt) >>> 0;
        if (h % 3 === 0 || underHud(map, u, y, FRONT_WALL_HEIGHT)) continue;
        out.push({
          x: u,
          y,
          dx: ((h >>> 4) % 5) * 0.08 - 0.16,
          dy: 0.36,
          kind: 'leafDrift',
          yaw: ((h >>> 8) % 7) * 0.4,
          h: FRONT_WALL_HEIGHT,
        });
      }
    }
  return out.sort((a, b) => a.y + a.dy - (b.y + b.dy) || a.x + a.dx - (b.x + b.dx));
}
