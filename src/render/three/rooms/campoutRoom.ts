/**
 * Where 5-4 Hackathon's room pieces go (the `campout` wall theme; see
 * `docs/plan/hackathon-environment.md`): the great hall's dark panelling,
 * the design room as a blanket fort, the server room in white steel and the
 * lift's two cabins in one steel shell. The walls are planned as continuous
 * runs, the floors as large areas in grid coordinates (boards, a quilt, big
 * tiles). Placed from the map's own tiles, never at fixed coordinates. No
 * three.js here, so it can be tested.
 */

import { type GridPoint, type LevelMap, getTile, isBlock } from '../../../sim/level';
import { createLifts } from '../../../sim/lifts';
import { type HallSpans, type Rect, hallSpans } from '../bonfire/levels';
import { tileHash } from '../../mapShape';
import { tilesOf } from '../layout';
import { type Corner, type Pt, outline } from './twinTowersRoom';
import type { RoomPlan } from './types';

export type { Corner, Pt, Rect };

export type Zone = 'hall' | 'fort' | 'server' | 'lift';

/** One continuous run of walls: a zone's connected walls of one height. */
export interface CampRun {
  zone: Zone;
  low: boolean;
  tiles: GridPoint[];
  loops: Corner[][];
}

/** A flat piece of floor in one color step: `k` picks its shade (a board's tone, a patch's color). */
export interface Piece extends Rect {
  k: number;
  /** How near the fire it is, 0 (far) to 1 (at the pit's edge). */
  warm: number;
}

export interface CampoutRoom extends RoomPlan {
  spans: HallSpans | null;
  runs: CampRun[];
  boards: Piece[];
  quilt: Piece[];
  serverTiles: Piece[];
  /** Frame poles under the fort's blankets (hidden but for their knobs), and the free ones at its doorways. */
  poles: Pt[];
  doorPoles: Pt[];
  /** The string lights along the fort's back wall: from x0 to x1 at row y. */
  lights: { x0: number; x1: number; y: number; poles: number[] } | null;
  /** Where the big cushions are piled up on the fort's front wall, and the floor lamp on its outer wall. */
  heap: Pt | null;
  lamp: Pt | null;
  /** The light bulb beside the inbox, on the back wall's cap. */
  bulb: Pt | null;
  /** The idea wall's cards, on the back wall's face. */
  cards: Pt[];
  /** The plan on the front wall's cap: the stretch it has. */
  planCap: { x0: number; x1: number; y: number } | null;
  /** The demo desk: the ship tiles' first and last. */
  demo: { x0: number; x1: number; y: number } | null;
  /** The paddling pools: counters two or more tiles wide. */
  pools: { x0: number; x1: number; y: number }[];
  /** The lift's signs, over the back wall of each cabin. */
  signs: Pt[];
  /** The servers' bank, on the outer wall. */
  servers: Pt | null;
}

const EMPTY: CampoutRoom = {
  decos: {},
  capProps: [],
  frontProps: [],
  spans: null,
  runs: [],
  boards: [],
  quilt: [],
  serverTiles: [],
  poles: [],
  doorPoles: [],
  lights: null,
  heap: null,
  lamp: null,
  bulb: null,
  cards: [],
  planCap: null,
  demo: null,
  pools: [],
  signs: [],
  servers: null,
};

const HALF = 0.5;
const isWall = (map: LevelMap, x: number, y: number) => getTile(map, x, y) === 'wall';
const isOpen = (map: LevelMap, x: number, y: number) => {
  const t = getTile(map, x, y);
  return t !== null && t !== 'void' && t !== 'wall';
};

/** On the camera side of a room, so cut down: at the map's front, or with the room right behind it. */
const cutDown = (map: LevelMap, x: number, y: number) =>
  isWall(map, x, y) && (y === map.height - 1 || isOpen(map, x, y - 1));

/**
 * Whether the wall at (x, y) is low. A lone tile between cut-down walls (a
 * corner of the front wall) is cut down with them, so no block sticks out of
 * the line; a wall with only the outside behind it stays full height.
 */
export function lowWall(map: LevelMap, x: number, y: number): boolean {
  if (cutDown(map, x, y)) return true;
  if (!isWall(map, x, y)) return false;
  const below = getTile(map, x, y + 1);
  return cutDown(map, x, y - 1) && (below === null || below === 'void' || cutDown(map, x, y + 1));
}

function connected(tiles: readonly GridPoint[]): GridPoint[][] {
  const left = new Map(tiles.map((t) => [`${t.x},${t.y}`, t]));
  const out: GridPoint[][] = [];
  for (const start of tiles) {
    if (!left.delete(`${start.x},${start.y}`)) continue;
    const group = [start];
    for (const t of group)
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        const k = `${t.x + dx},${t.y + dy}`;
        const next = left.get(k);
        if (!next) continue;
        left.delete(k);
        group.push(next);
      }
    out.push(group);
  }
  return out;
}

/** How wide the hall's boards are, and about how long. */
export const BOARD_W = 0.5;
const BOARD_L = 5;

/** What's left of the stretch [a, b] with the stretch [c, d] taken out. */
const minus = ([a, b]: Pt, [c, d]: Pt): Pt[] =>
  d <= a || c >= b
    ? [[a, b]]
    : (
        [
          [a, c],
          [d, b],
        ] as Pt[]
      ).filter(([p, q]) => q - p > 0.02);

/** The hall's boards: long ones left to right, their joints staggered, round the pit and the side rooms. */
function hallBoards(map: LevelMap, s: HallSpans): Piece[] {
  const out: Piece[] = [];
  const rows = Math.round(map.height / BOARD_W);
  const fortY = s.fortFront + QUILT_OVER;
  for (let j = 0; j < rows; j++) {
    const y0 = -HALF + j * BOARD_W;
    const y1 = y0 + BOARD_W;
    const mid = (y0 + y1) / 2;
    let spans: Pt[] = [[mid < fortY ? s.fortEdge : -HALF, s.serverEdge]];
    if (mid > s.pit.y0 && mid < s.pit.y1)
      spans = spans.flatMap((p) => minus(p, [s.pit.x0, s.pit.x1]));
    // Joints: one every board's length, each row shifted by its own bit.
    const shift = ((tileHash(j, 17) >>> 4) % 100) / 100;
    for (const [a, b] of spans) {
      let x = a;
      for (let k = Math.ceil((a + HALF) / BOARD_L - shift); x < b; k++) {
        const end = Math.min(b, (k + shift) * BOARD_L - HALF);
        if (end - x < 0.02) continue;
        // Long boards are cut where the glow changes, without a joint: `warm` follows the middle.
        const cx = (x + end) / 2;
        const dx = Math.max(s.pit.x0 - cx, 0, cx - s.pit.x1);
        const dy = Math.max(s.pit.y0 - mid, 0, mid - s.pit.y1);
        out.push({
          x0: x,
          x1: end,
          y0,
          y1,
          k: (tileHash(k + 3, j + 5) >>> 5) % 4,
          warm: Math.max(0, 1 - Math.hypot(dx, dy) / 4),
        });
        x = end;
      }
    }
  }
  return out;
}

/** How far the quilt reaches into the fort's front doorway, past the wall row's middle. */
const QUILT_OVER = 0.25;

/** Splits [a, b] in uneven steps of about `size`. */
function uneven(a: number, b: number, size: number, salt: number): Pt[] {
  const n = Math.max(1, Math.round((b - a) / size));
  const at = Array.from({ length: n + 1 }, (_, i) => {
    const wobble = i === 0 || i === n ? 0 : (((tileHash(i, salt) >>> 6) % 100) / 100 - 0.5) * 0.4;
    return a + ((b - a) / n) * i + wobble;
  });
  return at.slice(1).map((p, i): Pt => [at[i] ?? a, p]);
}

/** The fort's quilt: large patches, no two neighbours alike. */
function fortQuilt(s: HallSpans): Piece[] {
  return uneven(-HALF, s.fortFront + QUILT_OVER, 1.6, 7).flatMap(([y0, y1], j) =>
    uneven(-HALF, s.fortEdge, 1.75, 11 + j).map(([x0, x1], i): Piece => ({
      x0,
      x1,
      y0,
      y1,
      k: (i + j * 2) % 3,
      warm: 0,
    })),
  );
}

/** The server room's raised floor: big tiles, two wide and one deep, each row shifted by one. */
function serverFloor(map: LevelMap, s: HallSpans): Piece[] {
  const out: Piece[] = [];
  const right = map.width - HALF;
  let top = s.serverFront;
  const inside = (y: number) => {
    const t = getTile(map, map.width - 1, y);
    return t !== null && t !== 'void';
  };
  while (inside(top - 1)) top--;
  for (let y = top; y <= s.serverFront; y++) {
    let x = s.serverEdge;
    let next = s.serverEdge + (y % 2 === 0 ? 1.5 : 2.5);
    while (x < right) {
      const x1 = Math.min(right, next);
      out.push({
        x0: x,
        x1,
        y0: y - HALF,
        y1: y + HALF,
        k: (tileHash(next * 2, y) >>> 4) % 3,
        warm: 0,
      });
      x = x1;
      next += 2;
    }
  }
  return out;
}

/** The plan of 5-4's room; a bare one for a map without a fire pit. */
export function campoutRoom(map: LevelMap): CampoutRoom {
  const spans = hallSpans(map);
  if (!spans) return EMPTY;
  const walls = tilesOf(map, 'wall');
  const blocked = (x: number, y: number) => isBlock(getTile(map, x, y));
  const cabins = createLifts(map).flatMap((l) => l.stops.flat());
  const zoneOf = ({ x, y }: GridPoint): Zone => {
    if (cabins.some((c) => Math.abs(c.x - x) <= 1 && y <= c.y && c.y - y <= 1)) return 'lift';
    // The fort's frame takes the hall's corner with it, so its back and its side are one blanket line.
    if (x <= spans.fortEdge && y <= spans.fortFront) return 'fort';
    if (x > spans.serverEdge || (x === spans.serverEdge && !lowWall(map, x, y))) return 'server';
    return 'hall';
  };
  const runs: CampRun[] = [];
  for (const zone of ['hall', 'fort', 'server', 'lift'] as const)
    for (const low of [true, false]) {
      const own = walls.filter((w) => zoneOf(w) === zone && lowWall(map, w.x, w.y) === low);
      for (const tiles of connected(own))
        runs.push({ zone, low, tiles, loops: outline(tiles, blocked) });
    }

  // Poles under the blankets: at every corner, and in between on a long stretch.
  const poles: Pt[] = [];
  const addPole = (p: Pt) => {
    if (!poles.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.3)) poles.push(p);
  };
  for (const run of runs) {
    if (run.zone !== 'fort' || run.low) continue;
    for (const loop of run.loops)
      loop.forEach((c, i) => {
        const d = loop[(i + 1) % loop.length] ?? c;
        const len = Math.hypot(d.at[0] - c.at[0], d.at[1] - c.at[1]);
        const n = Math.max(1, Math.round(len / 1.6));
        for (let k = 0; k < n; k++)
          addPole([
            c.at[0] + ((d.at[0] - c.at[0]) * k) / n,
            c.at[1] + ((d.at[1] - c.at[1]) * k) / n,
          ]);
      });
  }
  // Both sides of the fort's doorways get a pole of their own where the wall there is low.
  const doorPoles: Pt[] = [];
  const doorSide = (x: number, y: number, at: Pt) => {
    if (lowWall(map, x, y)) doorPoles.push(at);
  };
  for (let y = 1; y < spans.fortFront; y++)
    if (getTile(map, spans.fortEdge, y) === 'floor') {
      doorSide(spans.fortEdge, y - 1, [spans.fortEdge, y - 0.6]);
      doorSide(spans.fortEdge, y + 1, [spans.fortEdge, y + 0.6]);
    }
  for (let x = 1; x < spans.fortEdge; x++)
    if (getTile(map, x, spans.fortFront) === 'floor') {
      doorSide(x - 1, spans.fortFront, [x - 0.6, spans.fortFront]);
      doorSide(x + 1, spans.fortFront, [x + 0.6, spans.fortFront]);
    }

  const lowFort = runs
    .filter((r) => r.zone === 'fort' && r.low)
    .sort((a, b) => b.tiles.length - a.tiles.length)[0];
  const heapTile = lowFort && lowFort.tiles.length >= 3 ? lowFort.tiles[1] : undefined;
  const outer = walls.filter((w) => w.x === 0 && zoneOf(w) === 'fort' && !lowWall(map, 0, w.y));
  const lampTile = outer[outer.length - 1];

  // The back wall between the inbox and the next station.
  const inbox = tilesOf(map, 'inbox').filter((t) => t.y === 0);
  const inLeft = Math.min(...inbox.map((t) => t.x));
  const inRight = Math.max(...inbox.map((t) => t.x));
  const bulb: Pt | null = inbox.length > 0 && isWall(map, inRight + 1, 0) ? [inRight + 1, 0] : null;
  const cards = [inLeft - 1, inRight + 1]
    .filter((x) => inbox.length > 0 && isWall(map, x, 0) && getTile(map, x, 1) === 'floor')
    .map((x): Pt => [x, 0]);

  const ships = tilesOf(map, 'ship');
  const demo =
    ships.length > 0
      ? {
          x0: Math.min(...ships.map((t) => t.x)),
          x1: Math.max(...ships.map((t) => t.x)),
          y: Math.max(...ships.map((t) => t.y)),
        }
      : null;
  let planCap: CampoutRoom['planCap'] = null;
  if (demo) {
    let x = demo.x1;
    while (isWall(map, x + 1, demo.y)) x++;
    if (x - demo.x1 >= 3) planCap = { x0: demo.x1 + HALF + 0.12, x1: x + HALF - 0.12, y: demo.y };
  }

  const pools: CampoutRoom['pools'] = [];
  for (const c of tilesOf(map, 'counter')) {
    const is = (x: number) => getTile(map, x, c.y) === 'counter';
    if (is(c.x - 1) || !is(c.x + 1)) continue;
    let x1 = c.x + 1;
    while (is(x1 + 1)) x1++;
    pools.push({ x0: c.x, x1, y: c.y });
  }

  const backs = walls.filter((w) => w.y === 0 && zoneOf(w) === 'fort').map((w) => w.x);
  const lights =
    backs.length > 1
      ? {
          x0: Math.min(...backs) - 0.4,
          x1: Math.max(...backs) + 0.4,
          y: -0.4,
          poles: poles.filter((p) => p[1] === -HALF).map((p) => p[0]),
        }
      : null;

  // The outer wall's full-height end in the server room.
  const ends = walls.filter(
    (w) => w.x === map.width - 1 && zoneOf(w) === 'server' && !lowWall(map, w.x, w.y),
  );
  const serverEnd = ends[ends.length - 1];

  const floorWear: Record<string, number> = {};
  for (let y = 0; y < map.height; y++)
    for (let x = 0; x < map.width; x++) {
      const t = getTile(map, x, y);
      if (t === null || t === 'void' || t === 'gap') continue;
      if (x < spans.fortEdge && y <= spans.fortFront) floorWear[`${x},${y}`] = 1;
      else if (x > spans.serverEdge && y <= spans.serverFront) floorWear[`${x},${y}`] = 2;
    }
  const swaps: Record<string, string> = {};
  for (const w of walls) swaps[`${w.x},${w.y}`] = 'none';
  return {
    ...EMPTY,
    swaps,
    floorWear,
    spans,
    runs,
    boards: hallBoards(map, spans),
    quilt: fortQuilt(spans),
    serverTiles: serverFloor(map, spans),
    poles,
    doorPoles,
    lights,
    heap: heapTile ? [heapTile.x, heapTile.y] : null,
    lamp: lampTile ? [lampTile.x, lampTile.y] : null,
    bulb,
    cards,
    planCap,
    demo,
    pools,
    signs: cabins.map((c): Pt => [c.x, c.y - 1]),
    servers: serverEnd ? [serverEnd.x, serverEnd.y] : null,
  };
}
