/**
 * Where 5-2 Design Sprint's room pieces go (the `cardboard` wall theme; see
 * `docs/plan/design-sprint-environment.md`): the walls as continuous flats of
 * corrugated board, the cutting mat and the sheet of drawing paper, what is
 * drawn on the walls and what stands on them. Everything is worked out from
 * the map's own tiles. No three.js here, so it can be tested.
 */

import { type GridPoint, type LevelMap, getTile, isBlock } from '../../../sim/level';
import { tilesOf } from '../layout';
import {
  type Rect,
  type SprintSpans,
  isSprintDoor,
  onPaper,
  sprintSpans,
} from '../prototype/levels';
import { type Corner, type Pt, outline } from './twinTowersRoom';
import type { RoomPlan } from './types';

export type { Corner, Pt, Rect };

/** One continuous flat of board: connected walls of one height. */
export interface BoardRun {
  low: boolean;
  /** At the very front, its cap facing the camera: a closed sheet to write on. */
  front: boolean;
  tiles: GridPoint[];
  loops: Corner[][];
  /** The way along the middle of the flat, from one end to the other: the wave on its cap follows it. */
  path: Pt[];
}

/** What is drawn on the walls, by the stretch of wall it is on. */
export type Drawing = 'shelf' | 'window' | 'rack' | 'clock' | 'door' | 'extinguisher' | 'hoop';
export interface WallDrawing {
  kind: Drawing;
  /** The middle of the stretch, and its wall row: it faces the camera. */
  x: number;
  y: number;
  /** How wide the stretch is. */
  w: number;
}

/** A stretch of front cap to write on, tile edges. */
export interface CapSpan {
  x0: number;
  x1: number;
  y: number;
}

export interface CardboardRoom extends RoomPlan {
  spans: SprintSpans | null;
  runs: BoardRun[];
  /** The cutting mat's outlines, and the tiles it covers. */
  mat: Corner[][];
  matTiles: GridPoint[];
  /** The mat's printed numbers, along its long edges where nothing covers them. */
  numbers: { n: number; x: number; y: number }[];
  /** Where the bin stands: it gets a heap of crumpled paper. */
  bin: Pt | null;
  /** The outline of the whole office, for the plan drawn on the paper. */
  office: Corner[][];
  drawings: WallDrawing[];
  /** The slab's front faces: tile edges along x, the row's front edge, and how high the board reaches. */
  edges: { x0: number; x1: number; y: number; low: boolean }[];
  prototype: CapSpan | null;
  shipIt: CapSpan | null;
  thePlan: CapSpan | null;
  hatch: CapSpan | null;
  /** The inbox's outer edge (x) and the rows it takes. */
  inbox: { x: number; y0: number; y1: number } | null;
  /** Wall tops, by what stands there. */
  cat: Pt | null;
  prod: Pt | null;
  scissors: Pt | null;
  /** "This side up" on a side face that shows: which way it faces. */
  arrows: { x: number; y: number; faces: 1 | -1 }[];
  /** Braces on the outside of the left and right walls: where they lean, and which way they stick out. */
  braces: { x: number; y: number; out: 1 | -1 }[];
}

const EMPTY: CardboardRoom = {
  decos: {},
  capProps: [],
  frontProps: [],
  spans: null,
  runs: [],
  mat: [],
  matTiles: [],
  numbers: [],
  bin: null,
  office: [],
  drawings: [],
  edges: [],
  prototype: null,
  shipIt: null,
  thePlan: null,
  hatch: null,
  inbox: null,
  cat: null,
  prod: null,
  scissors: null,
  arrows: [],
  braces: [],
};

const STEPS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;
const HALF = 0.5;

const isWall = (map: LevelMap, x: number, y: number) => getTile(map, x, y) === 'wall';
const isOut = (map: LevelMap, x: number, y: number) => {
  const t = getTile(map, x, y);
  return t === null || t === 'void';
};

/**
 * Whether the wall at (x, y) is cut down: at the map's front, or with the
 * room right behind it. A back wall with only the outside behind it stays at
 * full height, so there is something to draw on.
 */
export function lowWall(map: LevelMap, x: number, y: number): boolean {
  return (
    isWall(map, x, y) && (y === map.height - 1 || !(isOut(map, x, y - 1) || isWall(map, x, y - 1)))
  );
}

function connected(tiles: readonly GridPoint[]): GridPoint[][] {
  const left = new Map(tiles.map((t) => [`${t.x},${t.y}`, t]));
  const out: GridPoint[][] = [];
  for (const start of tiles) {
    if (!left.delete(`${start.x},${start.y}`)) continue;
    const group = [start];
    for (const t of group)
      for (const [dx, dy] of STEPS) {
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

/** The way from one end of a run to the other through its tiles' middles, out to the ends' edges. */
function pathOf(map: LevelMap, tiles: readonly GridPoint[]): Pt[] {
  const has = (x: number, y: number) => tiles.some((t) => t.x === x && t.y === y);
  const next = (t: GridPoint) => STEPS.filter(([dx, dy]) => has(t.x + dx, t.y + dy));
  const start = tiles.find((t) => next(t).length <= 1) ?? tiles[0];
  if (!start) return [];
  const walk = [start];
  const seen = new Set([`${start.x},${start.y}`]);
  for (const t of walk) {
    // `walk` grows while it is walked.
    const step = next(t).find(([dx, dy]) => !seen.has(`${t.x + dx},${t.y + dy}`));
    if (!step) break;
    const to = { x: t.x + step[0], y: t.y + step[1] };
    seen.add(`${to.x},${to.y}`);
    walk.push(to);
  }
  const last = walk[walk.length - 1] ?? start;
  const second = walk[1];
  const before = walk[walk.length - 2];
  // A single tile goes on the way its neighbours do.
  const upright = isWall(map, start.x, start.y - 1) || isWall(map, start.x, start.y + 1);
  const lone: Pt = upright ? [0, 1] : [1, 0];
  const d0: Pt = second ? [second.x - start.x, second.y - start.y] : lone;
  const d1: Pt = before ? [last.x - before.x, last.y - before.y] : lone;
  return [
    [start.x - d0[0] * HALF, start.y - d0[1] * HALF],
    ...walk.map((t): Pt => [t.x, t.y]),
    [last.x + d1[0] * HALF, last.y + d1[1] * HALF],
  ];
}

/** The stretches of `ok` tiles in row y from x0 to x1 (both included). */
function stretches(x0: number, x1: number, ok: (x: number) => boolean): Pt[] {
  const out: Pt[] = [];
  for (let x = x0; x <= x1; x++) {
    if (!ok(x)) continue;
    const from = x;
    while (x < x1 && ok(x + 1)) x++;
    out.push([from, x]);
  }
  return out;
}

/** The plan of 5-2's room; a bare one for a map without a revolving door. */
export function cardboardRoom(map: LevelMap): CardboardRoom {
  const spans = sprintSpans(map);
  if (!spans) return EMPTY;
  const { studio, hall } = spans;
  const walls = tilesOf(map, 'wall');
  const low = (x: number, y: number) => lowWall(map, x, y);
  const tall = (x: number, y: number) => isWall(map, x, y) && !low(x, y);
  const blocked = (x: number, y: number) => isBlock(getTile(map, x, y));

  // A flat at the front has only the outside in front of it somewhere along it.
  const runs = [true, false].flatMap((l) =>
    connected(walls.filter((w) => low(w.x, w.y) === l)).map((tiles): BoardRun => ({
      low: l,
      front: l && tiles.some((t) => isOut(map, t.x, t.y + 1) && t.y > spans.door.y),
      tiles,
      loops: outline(tiles, blocked),
      path: pathOf(map, tiles),
    })),
  );

  // The mat lies under every floor tile off the paper, and under what stands in the middle of it.
  const isMat = (x: number, y: number) => {
    if (onPaper(spans, x, y) || isSprintDoor(map, x, y)) return false;
    const t = getTile(map, x, y);
    if (t === 'floor') return true;
    if (t === null || !blocked(x, y) || t === 'wall' || t === 'conveyor') return false;
    return (
      getTile(map, x, y - 1) === 'floor' &&
      getTile(map, x, y + 1) === 'floor' &&
      !onPaper(spans, x, y - 1)
    );
  };
  const matTiles: GridPoint[] = [];
  const all: GridPoint[] = [];
  for (let y = 0; y < map.height; y++)
    for (let x = 0; x < map.width; x++) {
      if (isMat(x, y)) matTiles.push({ x, y });
      if (!isOut(map, x, y)) all.push({ x, y });
    }

  // Numbers where two mat tiles meet along the front, and along the back of the hall;
  // none behind a station, half hidden.
  const numbers: CardboardRoom['numbers'] = [];
  for (const { x, y } of matTiles) {
    if (!isMat(x + 1, y)) continue;
    const pair = [x, x + 1];
    const station = (row: number) =>
      pair.some((tx) => blocked(tx, row) && getTile(map, tx, row) !== 'wall');
    if (station(y + 1)) continue;
    if (pair.every((tx) => !isMat(tx, y + 1))) numbers.push({ n: x, x: x + HALF, y: y + 0.08 });
    if (y === hall.back + 1 && x >= hall.left && pair.every((tx) => !isMat(tx, y - 1)))
      numbers.push({ n: x, x: x + HALF, y: y - 0.12 });
  }

  const drawings: WallDrawing[] = [];
  const backs = (row: number, x0: number, x1: number, kinds: readonly Drawing[]) => {
    stretches(x0, x1, (x) => tall(x, row) && getTile(map, x, row + 1) === 'floor').forEach(
      ([a, b], i) => {
        const kind = kinds[i];
        if (kind) drawings.push({ kind, x: (a + b) / 2, y: row, w: b - a + 1 });
      },
    );
  };
  const studioBack = studio.y0 - HALF;
  backs(studioBack, studio.x0 + HALF, studio.x1 - HALF, ['shelf', 'window']);
  backs(hall.back, hall.left + 1, hall.right - 1, ['rack', 'clock']);
  // The walls between the rooms end in a face toward the camera.
  const endOf = (x: number) =>
    walls.filter((w) => w.x === x && tall(w.x, w.y) && w.y > hall.back + 1).at(-1);
  const studioEnd = endOf(studio.x1 + HALF);
  const hallEnd = endOf(hall.left);
  const rightEnd = endOf(hall.right);
  if (studioEnd) drawings.push({ kind: 'extinguisher', x: studioEnd.x, y: studioEnd.y, w: 1 });
  if (hallEnd) drawings.push({ kind: 'door', x: hallEnd.x, y: hallEnd.y, w: 1 });
  if (rightEnd && getTile(map, rightEnd.x, rightEnd.y + 1) === 'bin')
    drawings.push({ kind: 'hoop', x: rightEnd.x, y: rightEnd.y, w: 1 });

  const edges: CardboardRoom['edges'] = [];
  for (let y = 0; y < map.height; y++)
    for (const l of [true, false])
      for (const [a, b] of stretches(
        0,
        map.width - 1,
        (x) => !isOut(map, x, y) && isOut(map, x, y + 1) && low(x, y) === l,
      ))
        edges.push({ x0: a - HALF, x1: b + HALF, y: y + HALF, low: l });

  const ships = tilesOf(map, 'ship').map((t) => t.x);
  const shipY = tilesOf(map, 'ship')[0]?.y ?? map.height - 1;
  const [s0, s1] = [Math.min(...ships), Math.max(...ships)];
  const capAlong = (x: number, y: number, dx: 1 | -1): CapSpan | null => {
    if (!isWall(map, x, y)) return null;
    let end = x;
    while (isWall(map, end + dx, y)) end += dx;
    return { x0: Math.min(x, end) - HALF, x1: Math.max(x, end) + HALF, y };
  };
  const has = ships.length > 0;
  const shipIt = has ? capAlong(s0 - 1, shipY, -1) : null;
  const thePlan = has ? capAlong(s1 + 1, shipY, 1) : null;
  // The hallway's front wall: up to where the hall's wall steps forward.
  const along = edges.find((e) => e.low && e.x0 < 0 && e.y > spans.door.y);
  const prototype = along ? { x0: along.x0, x1: along.x1, y: along.y - HALF } : null;

  const bin = tilesOf(map, 'bin')[0];
  const inboxes = tilesOf(map, 'inbox');
  const inX = Math.min(...inboxes.map((t) => t.x));
  const rows = inboxes.map((t) => t.y);
  const rack = drawings.find((d) => d.kind === 'rack');
  const column = (x: number, end: GridPoint | undefined): Pt | null => {
    if (!end) return null;
    let y = end.y;
    while (tall(x, y - 1)) y--;
    return [x, (y + end.y) / 2];
  };
  const prodX = studio.x1 + HALF;
  const swaps: Record<string, string> = {};
  for (const w of walls) swaps[`${w.x},${w.y}`] = 'none';
  const rightMid = column(hall.right, rightEnd);
  const nookMid = column(studio.x1 + HALF, studioEnd);
  const outerLeft = walls.filter((w) => w.x === 0 && tall(0, w.y) && w.y > 0 && w.y < spans.door.y);
  return {
    ...EMPTY,
    swaps,
    spans,
    runs,
    mat: outline(matTiles, () => true),
    matTiles,
    numbers,
    bin: bin ? [bin.x, bin.y] : null,
    office: outline(all, () => true),
    drawings,
    edges,
    prototype,
    shipIt,
    thePlan,
    hatch: has ? { x0: s0 - HALF, x1: s1 + HALF, y: shipY } : null,
    inbox:
      inboxes.length > 0 ? { x: inX - HALF, y0: Math.min(...rows), y1: Math.max(...rows) } : null,
    cat: rack ? [rack.x, rack.y] : null,
    prod: tall(prodX, studioBack + 1) ? [prodX, studioBack + HALF] : null,
    scissors: rightMid,
    arrows: [
      ...(nookMid ? [{ x: nookMid[0], y: nookMid[1], faces: 1 as const }] : []),
      ...(rightMid ? [{ x: rightMid[0], y: rightMid[1], faces: -1 as const }] : []),
    ],
    braces: [
      ...outerLeft.map((w) => ({ x: w.x - HALF, y: w.y, out: -1 as const })),
      ...(rightMid ? [{ x: rightMid[0] + HALF, y: rightMid[1], out: 1 as const }] : []),
    ],
  };
}
