import { type LevelMap, type Tile, getTile, markAt } from '../../../sim/level';
import {
  type CameraPose,
  fitCamera3d,
  projectPoint,
  roundInsets,
  screenToGround,
} from '../../projection';
import { levelBox } from '../layout';
import { ATRIUM_FLOOR_Y, atriumSpan } from './levels';

/**
 * The atrium's plan (5-1 The Atrium, `docs/plan/the-atrium-environment.md`),
 * worked out from the map alone: one continuous space a storey deep under
 * every gap column, from behind the map's back to its front edge, the rows
 * that bridge it (belts, the skybridge, the travelator), the edges that get
 * a railing, and where each story piece down in the lobby stands so the
 * camera sees it through the gaps. Pure: no three.js.
 */

/** How far the atrium runs on behind the map's back edge, in tiles (Prod's tree stands there). */
export const ATRIUM_BACK_REACH = 2.5;

/** How deep each kind of bridge's face hangs under the floor's level (its front face over the drop). */
export const BRIDGE_DEPTH: Readonly<Record<BridgeKind, number>> = {
  belt: 0.3,
  skybridge: 0.3,
  travelator: 0.3,
};
/** How high what stands on each kind of bridge's back edge rises (a belt's body, a railing). */
export const BRIDGE_RISE: Readonly<Record<BridgeKind, number>> = {
  belt: 0.58,
  skybridge: 0.4,
  travelator: 0.4,
};
/** The front glass wall's coping over the floor's level. */
export const FRONT_COPING = 0.1;

/** A row of the span the camera looks down through: its floor-level z range and the lobby z it shows. */
export interface AtriumWindow {
  /** Floor-level opening, world z (tile edges). */
  z0: number;
  z1: number;
  /** The lobby floor seen through it, world z (from the fixed camera). */
  see0: number;
  see1: number;
}

/** What crosses the atrium in one row. */
export type BridgeKind = 'belt' | 'skybridge' | 'travelator';

export interface AtriumBridge {
  row: number;
  kind: BridgeKind;
  /** Whether the row in front of it (+z) is open: its front face shows over the drop. */
  openFront: boolean;
}

/** A railing along a gap's edge where it meets floor, on the floor side, facing the gap. */
export interface AtriumRailing {
  /** The gap tile. */
  x: number;
  y: number;
  /** The step from the gap to the floor it meets. */
  dx: number;
  dy: number;
}

/** A side of the atrium, below the floor (a wing's inner façade) or a glass end wall (outside). */
export interface AtriumSide {
  /** World x of the face. */
  x: number;
  /** Which way it faces into the atrium (+1 east, −1 west). */
  facing: 1 | -1;
  z0: number;
  z1: number;
  kind: 'wing' | 'glass';
}

export interface AtriumPlan {
  x0: number;
  x1: number;
  /** The back end (world z), behind the map's back edge. */
  back: number;
  /** The front end (world z): the map's front edge. */
  front: number;
  floorY: number;
  windows: AtriumWindow[];
  bridges: AtriumBridge[];
  railings: AtriumRailing[];
  sides: AtriumSide[];
  /** Where the story pieces stand, world x/z on the lobby floor. */
  spots: LobbySpots;
}

/** A spot on the lobby floor (world x, z) with a turn (0 faces the camera, +z). */
export interface Spot {
  x: number;
  z: number;
  yaw: number;
}

/** A Moppy cousin's lane: along x from `xa` to `xb` at `z`, out and back. */
export interface Lane {
  z: number;
  xa: number;
  xb: number;
  /** Seconds a round trip takes, and where in it the robot starts (0..1). */
  period: number;
  phase: number;
}

export interface LobbySpots {
  tree: Spot;
  desk: Spot;
  /** The plan's frame on the back wall: its middle. */
  plan: Spot & { y: number };
  rose: Spot;
  rug: Spot;
  derek: Spot;
  wagon: Spot;
  bench: Spot;
  tickets: Spot[];
  visitors: (Spot & { pose: VisitorPose })[];
  lanes: Lane[];
  /** Segfault's post on the skybridge's railing (world x, z; on the post's top). */
  cat: { x: number; z: number; yaw: number } | null;
}

export type VisitorPose = 'lookUp' | 'photo' | 'point' | 'chat';

const isOpen = (t: Tile | null): boolean => t === null || t === 'void' || t === 'gap';
/** Tiles the atrium's rows are made of: every column of the span in row `y`. */
function rowTiles(map: LevelMap, cols: readonly number[], y: number): (Tile | null)[] {
  return cols.map((x) => getTile(map, x, y));
}

/** The camera framing the round uses at 16:9, for working out what shows through the gaps. */
export function atriumCamera(map: LevelMap): CameraPose {
  const view = { width: 1440, height: 810 };
  return fitCamera3d(levelBox(map), view, roundInsets(view));
}

/** The lobby z (at `floorY`) the camera sees past point (x, y, z) (y 0 by default: the floor's level). */
export function seenThrough(pose: CameraPose, x: number, z: number, floorY: number, y = 0): number {
  const s = projectPoint(pose, { x, y, z });
  return screenToGround(pose, s.x, s.y, floorY)?.y ?? z;
}

/**
 * The atrium on `map`, or null if it has no gaps. Everything is placed from
 * the map's own tiles: the span, its open rows, its bridges and railings.
 */
export function atriumPlan(map: LevelMap, floorY = ATRIUM_FLOOR_Y): AtriumPlan | null {
  const span = atriumSpan(map);
  if (!span) return null;
  const { x0, x1 } = span;
  const cols: number[] = [];
  for (let x = x0 + 0.5; x < x1; x++) cols.push(x);
  const back = -0.5 - ATRIUM_BACK_REACH;
  const front = map.height - 0.5;
  const pose = atriumCamera(map);
  const mid = (x0 + x1) / 2;

  // Open rows (every column a gap, void or off the map) run together into windows.
  const windows: AtriumWindow[] = [];
  let start: number | null = back;
  for (let y = 0; y <= map.height; y++) {
    const open = y === map.height || rowTiles(map, cols, y).every(isOpen);
    if (open && start === null) start = y - 0.5;
    if (!open && start !== null) {
      windows.push({ z0: start, z1: y - 0.5, see0: 0, see1: 0 });
      start = null;
    }
  }
  if (start !== null) windows.push({ z0: start, z1: front, see0: 0, see1: 0 });
  // Bridges: rows across the span with no gap in them.
  const bridges: AtriumBridge[] = [];
  for (let y = 0; y < map.height; y++) {
    const row = rowTiles(map, cols, y);
    if (row.some(isOpen)) continue;
    const kind: BridgeKind = row.every((t) => t === 'conveyor')
      ? 'belt'
      : cols.every((x) => markAt(map, x, y) === 'travelator')
        ? 'travelator'
        : 'skybridge';
    bridges.push({ row: y, kind, openFront: rowTiles(map, cols, y + 1).every(isOpen) });
  }

  // What each window shows of the lobby, past what hangs under the bridge behind it and what stands at its front edge.
  for (const w of windows) {
    const behind = bridges.find((b) => b.row + 0.5 === w.z0);
    const before = bridges.find((b) => b.row - 0.5 === w.z1);
    const hang = behind ? BRIDGE_DEPTH[behind.kind] : 0;
    const stand = before ? BRIDGE_RISE[before.kind] : w.z1 >= front ? FRONT_COPING : 0;
    w.see0 = Math.max(back, seenThrough(pose, mid, w.z0, floorY, -hang));
    w.see1 = seenThrough(pose, mid, w.z1, floorY, stand);
  }

  // Railings: where a gap meets floor (as `MapView`'s plain drops do).
  const railings: AtriumRailing[] = [];
  for (let y = 0; y < map.height; y++)
    for (let x = 0; x < map.width; x++) {
      if (getTile(map, x, y) !== 'gap') continue;
      for (const [dx, dy] of [
        [0, -1],
        [1, 0],
        [0, 1],
        [-1, 0],
      ] as const)
        if (getTile(map, x + dx, y + dy) === 'floor') railings.push({ x, y, dx, dy });
    }

  // Sides: a wing's façade under each row that has a building beside the span, glass where it meets outside.
  const sides: AtriumSide[] = [];
  for (const [x, facing, nx] of [
    [x0, 1, x0 - 0.5],
    [x1, -1, x1 + 0.5],
  ] as const) {
    let run: AtriumSide = { x, facing, z0: back, z1: -0.5, kind: 'glass' };
    sides.push(run);
    for (let y = 0; y < map.height; y++) {
      const t = getTile(map, nx, y);
      const kind: AtriumSide['kind'] = t === null || t === 'void' ? 'glass' : 'wing';
      if (run.kind === kind) run.z1 = y + 0.5;
      else {
        run = { x, facing, z0: y - 0.5, z1: y + 0.5, kind };
        sides.push(run);
      }
    }
  }

  return { x0, x1, back, front, floorY, windows, bridges, railings, sides, spots: lobbySpots() };

  function lobbySpots(): LobbySpots {
    const w = x1 - x0;
    const at = (f: number) => x0 + w * f;
    const fallback: AtriumWindow = { z0: 0, z1: 1, see0: 0, see1: 1 };
    const backWin = windows[0] ?? fallback;
    const last = windows[windows.length - 1];
    const frontWin = last && last !== backWin ? last : backWin;
    const middle = windows.slice(1, frontWin === backWin ? windows.length : windows.length - 1);
    // The deepest view between the bridges gets Mom's wagon; the slits either side of the skybridge the rose and the crowd.
    const byDepth = [...middle].sort((a, b) => b.see1 - b.see0 - (a.see1 - a.see0) || a.z0 - b.z0);
    const wagonWin = byDepth[0] ?? frontWin;
    const slits = middle.filter((m) => m !== wagonWin);
    const roseWin = slits[0] ?? wagonWin;
    const crowdWin = slits[1] ?? roseWin;
    const mid = (win: AtriumWindow, f = 0.5) => win.see0 + (win.see1 - win.see0) * f;
    const toward = (from: Spot, to: { x: number; z: number }) =>
      Math.atan2(to.x - from.x, to.z - from.z);

    // At the back: Prod's tree, the reception desk, Derek's cut-out, the plan on the back wall.
    const tree: Spot = { x: at(0.73), z: back + 1.15, yaw: 0 };
    const desk: Spot = { x: at(0.3), z: backWin.see1 - 0.45, yaw: 0 };
    const derek: Spot = { x: at(0.92), z: backWin.see1 - 0.5, yaw: -0.35 };
    const plan = { x: at(0.2), z: back + 0.04, yaw: 0, y: floorY + 1.05 };
    const rose: Spot = { x: at(0.38), z: mid(roseWin), yaw: 0 };
    const rug: Spot = { x: at(0.68), z: mid(roseWin, 0.4), yaw: 0.1 };
    const wagon: Spot = { x: at(0.52), z: wagonWin.see1 - 0.55, yaw: Math.PI / 2 };
    const bench: Spot = { x: at(0.72), z: mid(frontWin, 0.55), yaw: 0 };
    const tickets: Spot[] = [
      { x: at(0.88), z: mid(roseWin, 0.6), yaw: 0.7 },
      { x: at(0.3), z: mid(frontWin, 0.6), yaw: -0.4 },
      { x: at(0.16), z: mid(crowdWin, 0.6), yaw: 1.2 },
    ];
    const photographer: Spot = { x: at(0.78), z: backWin.see1 - 0.2, yaw: 0 };
    photographer.yaw = toward(photographer, derek);
    const visitors: (Spot & { pose: VisitorPose })[] = [
      { ...photographer, pose: 'photo' },
      { x: at(0.08), z: backWin.see1 - 0.25, yaw: 0.5, pose: 'lookUp' },
      { x: at(0.3), z: desk.z - 0.42, yaw: 0, pose: 'chat' },
      { x: at(0.6), z: crowdWin.see1 + 0.45, yaw: 0.2, pose: 'lookUp' },
      { x: at(0.08), z: wagonWin.see1 - 0.3, yaw: 1.1, pose: 'point' },
      { x: at(0.93), z: wagonWin.see1 - 0.4, yaw: -1.4, pose: 'photo' },
      { x: at(0.46), z: mid(frontWin, 0.75), yaw: 0.3, pose: 'lookUp' },
      { x: at(0.95), z: mid(frontWin, 0.4), yaw: -2.4, pose: 'chat' },
    ];
    const lanes: Lane[] = [
      { z: backWin.see1 - 0.05, xa: at(0.1), xb: at(0.9), period: 17, phase: 0.18 },
      { z: mid(roseWin, 0.3), xa: at(0.1), xb: at(0.9), period: 13, phase: 0.55 },
      { z: mid(crowdWin, 0.5), xa: at(0.2), xb: at(0.9), period: 11, phase: 0.3 },
      { z: mid(frontWin, 0.15), xa: at(0.08), xb: at(0.62), period: 9, phase: 0.75 },
    ];
    // Segfault on the skybridge's front railing, at its end by the east balcony.
    const sky = bridges.find((b) => b.kind === 'skybridge');
    const cat = sky ? { x: x1 - 0.2, z: sky.row + 0.53, yaw: 0 } : null;
    return { tree, desk, plan, rose, rug, derek, wagon, bench, tickets, visitors, lanes, cat };
  }
}

/** Whether (x, z) is over one of the map's own gap tiles (the play area's drop). */
export function overPlayGap(map: LevelMap, x: number, z: number): boolean {
  return getTile(map, Math.round(x), Math.round(z)) === 'gap';
}

/** Whether tile (x, y) is part of a bridge over the atrium (any non-gap tile in a bridge row inside the span). */
export function isBridgeTile(map: LevelMap, x: number, y: number): boolean {
  const plan = atriumPlan(map);
  if (!plan || x < plan.x0 || x > plan.x1) return false;
  return plan.bridges.some((b) => b.row === y);
}
