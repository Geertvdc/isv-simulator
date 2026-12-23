/**
 * Where 5-3 Monorepo's room pieces go (the `twinTowers` wall theme; see
 * `docs/plan/monorepo-environment.md`): the front-end tower in light mode
 * left of the seam, the back-end tower in dark mode right of it, the
 * integration room across it. The walls are planned as continuous runs (an
 * outline per run, not a block per tile), the floor's dissolve as an ordered
 * dither, and the git graph as polylines over open floor: a blue branch from
 * the front end's inbox and a green one from the back end's, both into the
 * front of the merge station, and the violet line from there under the peace
 * table and down the seam to the ship hatches. Placed from the map's own tiles, never at fixed
 * coordinates. No three.js here, so it can be tested.
 */

import { type GridPoint, type LevelMap, getTile, isBlock } from '../../../sim/level';
import { wallPiece } from '../../mapShape';
import { FRONT_WALL_HEIGHT, WALL_HEIGHT, tilesOf } from '../layout';
import { type TowerSpans, towerSpans, tribeAt } from '../towers/levels';
import type { RoomPlan } from './types';

export type Tribe = 'fe' | 'be';
/** A point in grid coordinates (tile middles on whole numbers). */
export type Pt = readonly [number, number];

/** How tall a wall stands: full, cut down on the camera side, or level with the stations it links. */
export type WallKind = 'high' | 'low' | 'bench';
/** The walls between the stations along the belts: a touch under the station tops. */
export const BENCH_HEIGHT = 0.5;
export const WALL_KIND_HEIGHT: Readonly<Record<WallKind, number>> = {
  high: WALL_HEIGHT,
  low: FRONT_WALL_HEIGHT,
  bench: BENCH_HEIGHT,
};

/** A corner of an outline: where it is, whether it points out, and whether open space is round it. */
export interface Corner {
  at: Pt;
  convex: boolean;
  /** No block touches it from outside, so it may be rounded off. */
  free: boolean;
}

/** One continuous run of walls: a tribe's connected walls of one height. */
export interface WallRun {
  tribe: Tribe;
  kind: WallKind;
  tiles: GridPoint[];
  /** Its outlines, outer ones clockwise on the map (y down), tile edges at `.5`. */
  loops: Corner[][];
}

/** One branch of the git graph. */
export interface Branch {
  id: 'fe' | 'be' | 'merged';
  points: Pt[];
  /** The commits on it. */
  dots: Pt[];
}

/** A square of the dissolve that shows the other side's floor: its middle, and which mode it shows. */
export interface DitherPixel {
  x: number;
  y: number;
  mode: Tribe;
  /** How far through the dissolve it is, 0 (light) to 1 (dark). */
  t: number;
}

export interface Rect {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

export type TwinTopKind =
  'pointer' | 'devices' | 'toggle' | 'colorWheel' | 'databases' | 'terminal' | 'fan' | 'cableFall';

/** Something big on a wall top. */
export interface TwinTop {
  kind: TwinTopKind;
  tribe: Tribe;
  x: number;
  y: number;
}

/** Something on the camera side (+z face) of the wall on tile (x, y), centred at x. */
export type TwinArt = 'pixels' | 'matter' | 'worksOn' | 'theApi' | 'trash' | 'devNull' | 'rack';

export interface TwinArtSpot {
  art: TwinArt;
  x: number;
  y: number;
  /** How far it may reach either side of x. */
  half: number;
}

/** A doorway between a tower and the integration room, passed along x. */
export interface TwinDoor {
  tribe: Tribe;
  x: number;
  /** Its first and last floor tile. */
  y0: number;
  y1: number;
}

export interface TwinRoom extends RoomPlan {
  spans: TowerSpans | null;
  runs: WallRun[];
  /** The slab's outline per tribe, for its edge. */
  slabs: { tribe: Tribe; loops: Corner[][] }[];
  dither: DitherPixel[];
  graph: Branch[];
  /** The towers' own rooms (floor tiles, inclusive). */
  rooms: Record<Tribe, Rect> | null;
  /** The front end's card rug and the back end's terminal window on the floor, in tile coordinates. */
  card: Rect | null;
  terminal: Rect | null;
  trench: Rect | null;
  doors: TwinDoor[];
  /** The kiosks: the inbox each stands behind, and the way out (-1 left, 1 right). */
  kiosks: { tribe: Tribe; x: number; y: number; out: -1 | 1 }[];
  /** The release gate round the ship hatches: their first and last tile. */
  gate: { x0: number; x1: number; y: number } | null;
  tops: TwinTop[];
  art: TwinArtSpot[];
  /** The plan, inlaid in the integration room's front wall on the light side: the stretch of cap it has. */
  planCap: { x0: number; x1: number; y: number } | null;
  /** The dusk sun through the front end's windows: a parallelogram each, from the outer wall in. */
  sun: Pt[][];
  /** The long graphics on the towers' front walls: their middle and length. */
  inlays: { tribe: Tribe; x: number; y: number; length: number }[];
  cat: { x: number; y: number } | null;
}

/** Pixels of the dissolve per tile side. */
export const DITHER_PER_TILE = 4;
/** The dissolve reaches this far either side of the seam, in tiles. */
export const DITHER_REACH = 2.5;
/** How wide the branches are, and the line they merge into. */
export const BRANCH_WIDTH = 0.14;
export const MERGED_WIDTH = BRANCH_WIDTH * 1.3;

/** The classic 4 × 4 ordered-dither thresholds. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5] as const;

const EMPTY: TwinRoom = {
  decos: {},
  capProps: [],
  frontProps: [],
  spans: null,
  runs: [],
  slabs: [],
  dither: [],
  graph: [],
  rooms: null,
  card: null,
  terminal: null,
  trench: null,
  doors: [],
  kiosks: [],
  gate: null,
  tops: [],
  art: [],
  planCap: null,
  sun: [],
  inlays: [],
  cat: null,
};

const isWall = (map: LevelMap, x: number, y: number) => getTile(map, x, y) === 'wall';
const isFloor = (map: LevelMap, x: number, y: number) => getTile(map, x, y) === 'floor';

export function wallKind(map: LevelMap, x: number, y: number): WallKind {
  if (wallPiece(map, x, y) !== 'wall-front') return 'high';
  const belt = getTile(map, x, y - 1) === 'conveyor' || getTile(map, x, y + 1) === 'conveyor';
  return belt ? 'bench' : 'low';
}

/** Groups `tiles` into runs joined edge to edge. */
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

/**
 * The outlines of a set of tiles: outer ones clockwise as seen on the map
 * (y down), holes the other way. `blocked` says whether something solid
 * stands on a tile outside the set (its corners there stay square).
 */
export function outline(
  tiles: readonly GridPoint[],
  blocked: (x: number, y: number) => boolean,
): Corner[][] {
  const inside = new Set(tiles.map((t) => `${t.x},${t.y}`));
  const has = (x: number, y: number) => inside.has(`${x},${y}`);
  // Directed edges with the inside on their right hand (y down), by where they start.
  const edges = new Map<string, { from: Pt; to: Pt }[]>();
  const add = (from: Pt, to: Pt) => {
    const k = `${from[0]},${from[1]}`;
    edges.set(k, [...(edges.get(k) ?? []), { from, to }]);
  };
  for (const { x, y } of tiles) {
    const [l, r, t, b] = [x - 0.5, x + 0.5, y - 0.5, y + 0.5];
    if (!has(x, y - 1)) add([l, t], [r, t]);
    if (!has(x + 1, y)) add([r, t], [r, b]);
    if (!has(x, y + 1)) add([r, b], [l, b]);
    if (!has(x - 1, y)) add([l, b], [l, t]);
  }
  const loops: Corner[][] = [];
  for (;;) {
    const first = [...edges.values()].find((e) => e.length > 0)?.[0];
    if (!first) break;
    const path: Pt[] = [];
    let edge: { from: Pt; to: Pt } | undefined = first;
    while (edge) {
      const e: { from: Pt; to: Pt } = edge;
      const at = edges.get(`${e.from[0]},${e.from[1]}`) ?? [];
      at.splice(at.indexOf(e), 1);
      path.push(e.from);
      const next = edges.get(`${e.to[0]},${e.to[1]}`) ?? [];
      // Where two tiles touch only at a corner, turn right: stay on this tile.
      const dx = e.to[0] - e.from[0];
      const dy = e.to[1] - e.from[1];
      edge = next.find((n) => n.to[0] - n.from[0] === -dy && n.to[1] - n.from[1] === dx) ?? next[0];
    }
    const loop: Corner[] = [];
    path.forEach((p, i) => {
      const a = path[(i + path.length - 1) % path.length] ?? p;
      const c = path[(i + 1) % path.length] ?? p;
      const cross = (p[0] - a[0]) * (c[1] - p[1]) - (p[1] - a[1]) * (c[0] - p[0]);
      if (cross === 0) return;
      const free = ([-0.5, 0.5] as const).every((dx) =>
        ([-0.5, 0.5] as const).every((dy) => {
          const [tx, ty] = [p[0] + dx, p[1] + dy];
          return has(tx, ty) || !blocked(tx, ty);
        }),
      );
      loop.push({ at: p, convex: cross > 0, free });
    });
    loops.push(loop);
  }
  return loops;
}

/** Whether a stretch of the dissolve's pixel (px, py), counted in pixels, shows dark at `t` (0 to 1). */
export function isDark(px: number, py: number, t: number): boolean {
  const i = (((py % 4) + 4) % 4) * 4 + (((px % 4) + 4) % 4);
  return t > ((BAYER[i] ?? 0) + 0.5) / 16;
}

/** The pixels round the seam that show the other side's floor, over every open or station tile between the doors. */
function ditherPixels(map: LevelMap, spans: TowerSpans): DitherPixel[] {
  const out: DitherPixel[] = [];
  const n = DITHER_PER_TILE;
  for (let y = 0; y < map.height; y++)
    for (let x = 0; x < map.width; x++) {
      const tile = getTile(map, x, y);
      if (tile === null || tile === 'void' || tile === 'gap' || tile === 'wall') continue;
      if (Math.abs(x - spans.seam) > DITHER_REACH + 0.5) continue;
      const own = tribeAt(spans, x);
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const wx = x - 0.5 + (i + 0.5) / n;
          const wy = y - 0.5 + (j + 0.5) / n;
          const t = (wx - spans.seam + DITHER_REACH) / (2 * DITHER_REACH);
          const mode: Tribe = isDark(x * n + i, y * n + j, t) ? 'be' : 'fe';
          if (mode !== own) out.push({ x: wx, y: wy, mode, t });
        }
    }
  return out;
}

const HALF = 0.5;

/** Points along `points`, one every `step` or so, starting `first` in. */
export function along(points: readonly Pt[], first: number, step: number): Pt[] {
  const out: Pt[] = [];
  let next = first;
  let done = 0;
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]];
    if (!a || !b) continue;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    while (next <= done + len) {
      const u = (next - done) / len;
      out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]);
      next += step;
    }
    done += len;
  }
  return out;
}

/**
 * The git graph: worked out from the inboxes, the keyboards in each tower,
 * the doors, the merge station, the table in front of it and the ship
 * hatches. Bends are 45° like a git client's. Null when a piece is missing.
 */
function gitGraph(
  map: LevelMap,
  spans: TowerSpans,
  rooms: Record<Tribe, Rect>,
  doors: readonly TwinDoor[],
): Branch[] {
  const merge = tilesOf(map, 'merge')[0];
  const table = tilesOf(map, 'counter');
  const inboxes = tilesOf(map, 'inbox');
  const fe = inboxes.find((t) => tribeAt(spans, t.x) === 'fe');
  const be = inboxes.find((t) => tribeAt(spans, t.x) === 'be');
  const feDoor = doors.find((d) => d.tribe === 'fe');
  const beDoor = doors.find((d) => d.tribe === 'be');
  const ship = tilesOf(map, 'ship')[0];
  if (!merge || !ship || !fe || !be || !feDoor || !beDoor) return [];
  const front = merge.y + HALF;

  // The keyboards on the tower's own floor (not in its back wall).
  const desks = (t: Tribe) =>
    tilesOf(map, 'keyboard').filter((k) => tribeAt(spans, k.x) === t && k.y > rooms[t].y0);

  // Front end: out of the inbox, down beside the desks, along their front, through the door.
  const feDesks = desks('fe');
  const feCol = Math.min(...feDesks.map((k) => k.x)) - 1;
  const feRow = Math.max(...feDesks.map((k) => k.y)) + 1.2;
  const feLane = (feDoor.y0 + feDoor.y1) / 2 - 0.1;
  const feTurn = feDoor.x + 0.2 - (feLane - feRow);
  const blueIn = merge.x - 0.3;
  const blue: Pt[] = [
    [fe.x + HALF, fe.y],
    [feCol - 0.6, fe.y],
    [feCol, fe.y + 0.6],
    [feCol, feRow - 0.6],
    [feCol + 0.6, feRow],
    [feTurn, feRow],
    [feDoor.x + 0.2, feLane],
    [blueIn - (feLane - front - 0.15), feLane],
    [blueIn, front + 0.15],
    [blueIn, front],
  ];
  // Back end: the mirror of it, straight through its door along the pipelines' front.
  const beDesks = desks('be');
  const beCol = Math.max(...beDesks.map((k) => k.x)) + 1;
  const beLane = beDoor.y0 + 0.35;
  const greenIn = merge.x + 0.3;
  const green: Pt[] = [
    [be.x - HALF, be.y],
    [beCol + 0.6, be.y],
    [beCol, be.y + 0.6],
    [beCol, beLane - 0.6],
    [beCol - 0.6, beLane],
    [greenIn + (beLane - front - 0.15), beLane],
    [greenIn, front + 0.15],
    [greenIn, front],
  ];
  // The merge: out of the merge station, over to the seam under the peace table (the bend is hidden
  // there), and down the line between light and dark into the middle of the gate.
  const seam = spans.seam;
  const tableFront = Math.max(merge.y + 1, ...table.map((t) => t.y)) + HALF - 0.1;
  const violet: Pt[] = [
    [merge.x, front],
    [merge.x, tableFront - (seam - merge.x)],
    [seam, tableFront],
    [seam, ship.y - HALF],
  ];
  const spawns = map.spawns;
  const clear = (p: Pt) =>
    // Never under a spawn, a player's width from the merge's front, and on open floor.
    spawns.every((s) => Math.hypot(p[0] - s.x, p[1] - s.y) > 0.75);
  const branch = (id: Branch['id'], points: Pt[], first: number, step: number): Branch => ({
    id,
    points,
    dots: along(points, first, step).filter(clear),
  });
  return [
    branch('fe', blue, 0.55, 1.55),
    branch('be', green, 0.55, 1.55),
    branch('merged', violet, 2.9, 2),
  ];
}

/** Consecutive wall tiles along the top row of a tower, left to right. */
function backRuns(map: LevelMap, x0: number, x1: number): [number, number][] {
  const out: [number, number][] = [];
  for (let x = x0; x <= x1; x++) {
    if (!isWall(map, x, 0)) continue;
    const last = out[out.length - 1];
    if (last && last[1] === x - 1) last[1] = x;
    else out.push([x, x]);
  }
  return out;
}

/** How much of a back wall's face the wall line beside it hides from the camera. */
const HIDDEN = 0.16;

/**
 * The middle and half width of the part of a back wall that has open floor
 * in front, less the strip hidden behind the wall line toward the courtyard.
 */
function face(
  map: LevelMap,
  [a, b]: readonly [number, number],
  middle: number,
): { x: number; half: number } {
  const open = Array.from({ length: b - a + 1 }, (_, i) => a + i).filter((x) => isFloor(map, x, 1));
  const lo = Math.min(...open);
  const hi = Math.max(...open);
  const inner = a < middle ? isWall(map, hi + 1, 1) : isWall(map, lo - 1, 1);
  const cut = inner ? HIDDEN : 0;
  return {
    x: (lo + hi) / 2 + (a < middle ? -cut / 2 : cut / 2),
    half: (hi - lo + 1 - cut) / 2 - 0.04,
  };
}

/** A window's light on the floor: how wide along the wall, and how far it rakes in and down the map. */
export const SUN = { width: 0.9, dx: 2.1, dy: 1.5 } as const;

/**
 * Three windows' light across the front end's floor, spread down the room
 * from its outer wall; each slides along the wall until it is clear of the
 * commits, the desks and the spawns.
 */
function sunPatches(map: LevelMap, room: Rect, graph: readonly Branch[]): Pt[][] {
  const x0 = room.x0 - HALF;
  const dots = graph.flatMap((b) => b.dots);
  /** How far p is outside the patch starting at y, along the map's y (0 or less: inside). */
  const outside = ([x, y]: Pt, top: number) => {
    const lean = ((x - x0) / SUN.dx) * SUN.dy;
    return Math.max(top + lean - y, y - (top + lean + SUN.width), x - (x0 + SUN.dx));
  };
  const solids = tilesOf(map, 'keyboard').flatMap(({ x, y }) =>
    [-HALF, 0, HALF].flatMap((dx) => [-HALF, 0, HALF].map((dy): Pt => [x + dx, y + dy])),
  );
  const clear = (top: number) =>
    dots.every((d) => outside(d, top) > 0.19) &&
    solids.every((d) => outside(d, top) > 0) &&
    map.spawns.every((s) => outside([s.x, s.y], top) > 0.4);
  const span = room.y1 - room.y0 + 1 - SUN.width - SUN.dy;
  return [0.21, 0.58, 0.92].flatMap((share) => {
    const want = room.y0 - HALF + share * span;
    const top = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7]
      .map((k) => want + k * 0.1)
      .find(clear);
    if (top === undefined) return [];
    const patch: Pt[] = [
      [x0, top],
      [x0 + SUN.dx, top + SUN.dy],
      [x0 + SUN.dx, top + SUN.dy + SUN.width],
      [x0, top + SUN.width],
    ];
    return [patch];
  });
}

/** The plan of 5-3's room; a bare one for a map without a courtyard. */
export function twinTowersRoom(map: LevelMap): TwinRoom {
  const spans = towerSpans(map);
  if (!spans) return EMPTY;
  const walls = tilesOf(map, 'wall');
  const blocked = (x: number, y: number) => isBlock(getTile(map, x, y));
  const runs: WallRun[] = [];
  for (const tribe of ['fe', 'be'] as const)
    for (const kind of ['low', 'bench', 'high'] as const) {
      const own = walls.filter(
        (w) => tribeAt(spans, w.x) === tribe && wallKind(map, w.x, w.y) === kind,
      );
      for (const tiles of connected(own))
        runs.push({ tribe, kind, tiles, loops: outline(tiles, blocked) });
    }

  const solid: GridPoint[] = [];
  for (let y = 0; y < map.height; y++)
    for (let x = 0; x < map.width; x++) {
      const t = getTile(map, x, y);
      if (t !== null && t !== 'void' && t !== 'gap') solid.push({ x, y });
    }
  // Light mode's floor (0) left of the seam, dark mode's (1) right of it.
  const floorWear: Record<string, number> = {};
  for (const t of solid) if (tribeAt(spans, t.x) === 'be') floorWear[`${t.x},${t.y}`] = 1;
  const slabs = (['fe', 'be'] as const).map((tribe) => ({
    tribe,
    loops: outline(
      solid.filter((t) => tribeAt(spans, t.x) === tribe),
      () => true,
    ),
  }));

  // Each tower's own room: from its outer wall to the wall line with the door in it.
  const doorCol = { fe: spans.yard.x0 - HALF, be: spans.yard.x1 + HALF };
  const rooms: Record<Tribe, Rect> = {
    fe: { x0: 1, x1: doorCol.fe - 1, y0: 1, y1: map.height - 2 },
    be: { x0: doorCol.be + 1, x1: map.width - 2, y0: 1, y1: map.height - 2 },
  };
  // The way through is the widest opening in that wall line (the shuttle's stop is one tile of it too).
  const doors = (['fe', 'be'] as const).flatMap((tribe): TwinDoor[] => {
    const x = doorCol[tribe];
    let best: TwinDoor | null = null;
    for (let y = 0; y < map.height; y++) {
      if (!isFloor(map, x, y)) continue;
      const y0 = y;
      while (isFloor(map, x, y + 1)) y++;
      if (!best || y - y0 > best.y1 - best.y0) best = { tribe, x, y0, y1: y };
    }
    return best ? [best] : [];
  });

  const art: TwinArtSpot[] = [];
  const tops: TwinTop[] = [];
  const [feBack, beBack] = [backRuns(map, 0, doorCol.fe), backRuns(map, doorCol.be, map.width - 1)];
  const slogans = [
    [feBack[0], 'pixels'],
    [feBack[1], 'matter'],
    [beBack[0], 'worksOn'],
    [beBack[1], 'theApi'],
  ] as const;
  for (const [run, name] of slogans)
    if (run) art.push({ art: name, y: 0, ...face(map, run, spans.seam) });
  const kit = [
    [feBack[0], 'pointer', 'fe'],
    [feBack[1], 'devices', 'fe'],
    [beBack[0], 'databases', 'be'],
    [beBack[1], 'terminal', 'be'],
  ] as const;
  for (const [run, kind, tribe] of kit)
    if (run) tops.push({ kind, tribe, x: (run[0] + run[1]) / 2, y: 0 });
  // The long outer walls: the kit lies on them, read from above.
  for (const tribe of ['fe', 'be'] as const) {
    const x = tribe === 'fe' ? 0 : map.width - 1;
    const ys = walls.filter((w) => w.x === x && w.y > 1 && wallKind(map, w.x, w.y) === 'high');
    if (ys.length < 3) continue;
    const y0 = Math.min(...ys.map((w) => w.y)) - HALF;
    const y1 = Math.max(...ys.map((w) => w.y)) + HALF;
    if (tribe === 'fe')
      tops.push(
        { kind: 'toggle', tribe, x, y: y0 + 1.7 },
        { kind: 'colorWheel', tribe, x, y: y1 - 1.3 },
      );
    else
      tops.push(
        { kind: 'fan', tribe, x, y: y0 + 0.95 },
        { kind: 'cableFall', tribe, x, y: y1 - 1 },
      );
  }

  const kiosks = tilesOf(map, 'inbox').map(({ x, y }): TwinRoom['kiosks'][number] => ({
    tribe: tribeAt(spans, x),
    x,
    y,
    out: x === 0 ? -1 : 1,
  }));
  // The bins' labels.
  for (const b of tilesOf(map, 'bin'))
    if (isWall(map, b.x, b.y - 1))
      art.push({
        art: tribeAt(spans, b.x) === 'fe' ? 'trash' : 'devNull',
        x: b.x,
        y: b.y - 1,
        half: 0.48,
      });
  // A rack in the full wall end at the back end's door.
  for (const d of doors) {
    if (d.tribe === 'fe') continue;
    const ends = walls
      .filter((w) => w.x === d.x && w.y > 1 && wallKind(map, w.x, w.y) === 'high')
      .filter((w) => !isWall(map, w.x, w.y + 1) || wallKind(map, w.x, w.y + 1) !== 'high');
    const end = ends[ends.length - 1];
    if (end) art.push({ art: 'rack', x: end.x, y: end.y, half: 0.48 });
  }

  const ships = tilesOf(map, 'ship');
  const gate =
    ships[0] && ships.length > 0
      ? {
          x0: Math.min(...ships.map((s) => s.x)),
          x1: Math.max(...ships.map((s) => s.x)),
          y: ships[0].y,
        }
      : null;

  // The low wall left of the gate, less the gate's own post.
  let planCap: TwinRoom['planCap'] = null;
  if (gate) {
    let x = gate.x0;
    while (isWall(map, x - 1, gate.y)) x--;
    if (gate.x0 - x >= 3) planCap = { x0: x - HALF, x1: gate.x0 - HALF - 0.34, y: gate.y };
  }

  const graph = gitGraph(map, spans, rooms, doors);
  const merge = tilesOf(map, 'merge')[0];
  const deskRow = (t: Tribe) =>
    Math.max(
      rooms[t].y0,
      ...tilesOf(map, 'keyboard')
        .filter((k) => tribeAt(spans, k.x) === t)
        .map((k) => k.y),
    );
  const swaps: Record<string, string> = {};
  for (const w of walls) swaps[`${w.x},${w.y}`] = 'none';
  return {
    ...EMPTY,
    swaps,
    floorWear,
    spans,
    runs,
    slabs,
    rooms,
    doors,
    dither: ditherPixels(map, spans),
    graph,
    sun: sunPatches(map, rooms.fe, graph),
    planCap,
    card: {
      x0: rooms.fe.x0 - 0.15,
      x1: rooms.fe.x0 + 3.25,
      y0: deskRow('fe') + 2.2,
      y1: rooms.fe.y1 + 0.3,
    },
    terminal: {
      x0: rooms.be.x1 - 3.4,
      x1: rooms.be.x1,
      y0: deskRow('be') + 2.2,
      y1: rooms.be.y1 + 0.3,
    },
    trench: {
      x0: rooms.be.x1 + 0.12,
      x1: rooms.be.x1 + 0.42,
      y0: deskRow('be') + 0.6,
      y1: rooms.be.y1 - 0.45,
    },
    kiosks,
    gate,
    tops,
    art,
    inlays: (['fe', 'be'] as const).flatMap((tribe) => {
      const xs = walls
        .filter((w) => w.y === map.height - 1 && tribeAt(spans, w.x) === tribe)
        .map((w) => w.x);
      if (xs.length < 3) return [];
      const [a, b] = [Math.min(...xs), Math.max(...xs)];
      return [{ tribe, x: (a + b) / 2, y: map.height - 1, length: b - a - 1 }];
    }),
    // Asleep on the dark side of the line, its nose on it.
    cat:
      merge && isWall(map, spans.seam + HALF, merge.y)
        ? { x: spans.seam + 0.36, y: merge.y - 0.05 }
        : null,
  };
}
