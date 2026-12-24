import type { LevelMap } from '../../../sim/level';
import { getTile } from '../../../sim/level';
import { gridToWorld } from '../../projection';
import { HALL, HALL_FLOOR_Y, WINDOW_TOP } from '../bonfire/levels';
import { tint } from '../kit';
import { WALL_HEIGHT } from '../layout';
import { WALL_COLORS } from '../look';
import {
  bigTechTent,
  denSign,
  enterpriseTent,
  garageTent,
  internsDen,
  judgesTable,
  JUDGES,
  momJudge,
  MULLION,
  panelling,
  scaleUpTent,
  sleeper,
  startupTent,
  TROPHY,
  trophyCat,
  windowFrame,
} from '../setDressing/hackathon';
import type { SetPiece } from '../setDressing/shared';
import {
  type AliveKind,
  GROUND,
  type GroundPainter,
  type GroundPatch,
  type Scene,
  type ScenePiece,
} from './types';

/**
 * 5-4 Hackathon's world (`docs/plan/hackathon-environment.md`): the rest of
 * the great hall, its floor flush with the play floor, at night. The tall
 * windows run along the whole back, straight behind the back wall; five
 * lantern tents stand round the level, Big Tech's in the empty corner under
 * the windows; the interns' den and the judges' table share the corner at
 * the front. What is in the windows and whatever moves is
 * `bonfire/hallLife.ts`'s. Everything is placed from the map. Pure data.
 */

/** The windows' picture stands on this plane, the frame just in front of it. */
export const WINDOW_Z = -0.62;
/** How far the hall runs on past the level, left and right, out of the frame. */
const REACH = 9;
/** Under everything, so the pit can drop: far below the hall's floor. */
const UNDER = -2.4;

export interface Spot {
  x: number;
  z: number;
}

/** Where everything in the hall stands, read from the map. Shared with `hallLife` and the tests. */
export interface HackathonPlan {
  left: number;
  right: number;
  back: number;
  front: number;
  /** The empty corners outside the walls: their inner x edge and the z edge they run to (or from). */
  backCorner: { x: number; z: number };
  frontCorner: { x: number; z: number };
  tents: Record<
    'garage' | 'startup' | 'bigTech' | 'enterprise' | 'scaleUp',
    Spot & { yaw: number }
  >;
  den: Spot;
  judges: Spot;
  /** Sleepers who lie still, and those `hallLife` moves: the snorer Moppy goes round, the one with the alarm. */
  sleepers: (Spot & { yaw: number; look: number })[];
  snorer: Spot;
  alarm: Spot;
  /** Who is still up, in two pairs, turned to the fire; the first of each pair has a mug. */
  campers: (Spot & { yaw: number })[];
  /** The sleepwalker's beat, along x. */
  walk: { x0: number; x1: number; z: number };
}

export function hackathonPlan(map: LevelMap): HackathonPlan {
  const { width, height } = map;
  const outside = (x: number, y: number) => {
    const t = getTile(map, x, y);
    return t === null || t === 'void';
  };
  /** The corner at the right end of row `y`: the edge of its last tile, and how many rows it is deep. */
  const corner = (y: number, dir: 1 | -1) => {
    let x = width - 1;
    while (x > 0 && outside(x, y)) x--;
    let z = y;
    while (z >= 0 && z < height && outside(width - 1, z)) z += dir;
    return { x: x + 0.5, z: z - dir * 0.5 };
  };
  const left = -0.5;
  const right = width - 0.5;
  const front = height - 0.5;
  const backCorner = corner(0, 1);
  const frontCorner = corner(height - 1, -1);
  return {
    left,
    right,
    back: -0.5,
    front,
    backCorner,
    frontCorner,
    tents: {
      garage: { x: left - 1.35, z: 1.75, yaw: 0.08 },
      startup: { x: left - 1.0, z: 6.1, yaw: 0.1 },
      bigTech: { x: backCorner.x + 2.95, z: 0.42, yaw: 0 },
      enterprise: { x: right + 1.6, z: 1.5, yaw: -0.08 },
      scaleUp: { x: right + 0.92, z: 6.2, yaw: -0.06 },
    },
    den: { x: right - 1.0, z: frontCorner.z + 0.85 },
    judges: { x: frontCorner.x + 1.65, z: frontCorner.z + 1.75 },
    sleepers: [
      { x: right + 1.5, z: 3.15, yaw: 0.06, look: 1 },
      { x: right + 1.65, z: 3.85, yaw: -0.05, look: 3 },
      { x: 5.6, z: front + 0.62, yaw: 0.05, look: 1 },
    ],
    snorer: { x: 3.1, z: front + 1.02 },
    alarm: { x: 7.4, z: front + 0.68 },
    campers: [
      { x: left - 1.02, z: 8.95, yaw: 1.05 },
      { x: left - 0.66, z: 8.1, yaw: 1.2 },
      { x: right + 0.95, z: 8.95, yaw: -1.05 },
      { x: right + 0.85, z: 8.0, yaw: -1.2 },
    ],
    walk: { x0: left - 1.05, x1: left - 0.72, z: 3.85 },
  };
}

/** The scene round `map`: pure and deterministic. */
export function hackathonScene(map: LevelMap): Scene {
  const plan = hackathonPlan(map);
  const { left: L, right: R, front: F, backCorner, frontCorner, tents } = plan;
  const pieces: ScenePiece[] = [];
  const ground: GroundPatch[] = [];

  interface PutOptions {
    yaw?: number;
    variant?: number;
    y?: number;
    alive?: AliveKind;
    /** Multiplies its colors: over 1 undoes how dark the world outside is drawn. */
    shade?: number;
    row?: ScenePiece['row'];
  }
  const put = (piece: SetPiece, x: number, z: number, o: PutOptions = {}) => {
    const c = o.shade ?? 1;
    pieces.push({
      piece,
      variant: o.variant ?? 0,
      at: gridToWorld(x, z, o.y ?? HALL_FLOOR_Y),
      yaw: o.yaw ?? 0,
      scale: [1, 1, 1],
      tint: [c, c, c],
      row: o.row ?? 'near',
      ...(o.alive ? { alive: o.alive } : {}),
    });
  };

  // ---- The floor: all round the level and in its two empty corners, never under it ----
  const back = WINDOW_Z - 0.4;
  const far = F + 6;
  const floor = (x0: number, x1: number, z0: number, z1: number) =>
    ground.push({ kind: 'hall', x0, x1, z0, z1, y: HALL_FLOOR_Y - GROUND });
  floor(L - REACH, L, back, far);
  floor(R, R + REACH, back, far);
  floor(L, R, F, far);
  floor(L, R, back, plan.back);
  floor(backCorner.x, R, plan.back, backCorner.z);
  floor(frontCorner.x, R, frontCorner.z, F);

  // ---- The back: panelling where the level has no wall of its own, the windows' frame over it all ----
  const wall = WALL_COLORS.campout;
  const x0 = L - REACH;
  const x1 = R + REACH;
  // As bright as the room's own walls, which aren't drawn darker like the world outside.
  const own = 1 / 0.66;
  const panels = (a: number, b: number) => {
    put(panelling(b - a, WALL_HEIGHT, wall.face, wall.top), a, WINDOW_Z + 0.06, {
      shade: own,
    });
  };
  panels(x0, L);
  panels(backCorner.x, x1);
  const at: number[] = [];
  for (let x = 14.3 - MULLION.step * 14; x < x1; x += MULLION.step) if (x > x0) at.push(x - x0);
  put(windowFrame(x1 - x0, WINDOW_TOP - WALL_HEIGHT, at, 1.6), x0, WINDOW_Z + 0.06, {
    y: WALL_HEIGHT,
    shade: own,
    row: 'far',
  });

  // ---- The five tents ----
  put(garageTent, tents.garage.x, tents.garage.z, { yaw: tents.garage.yaw });
  put(startupTent, tents.startup.x, tents.startup.z, { yaw: tents.startup.yaw });
  put(bigTechTent, tents.bigTech.x, tents.bigTech.z);
  put(enterpriseTent, tents.enterprise.x, tents.enterprise.z, { yaw: tents.enterprise.yaw });
  put(scaleUpTent, tents.scaleUp.x, tents.scaleUp.z, { yaw: tents.scaleUp.yaw });

  // ---- The front corner: the judges and, right beside them, the den that is about to win ----
  const { judges, den } = plan;
  put(judgesTable, judges.x, judges.z);
  put(momJudge, judges.x - 0.2, judges.z - 0.62);
  put(trophyCat, judges.x + TROPHY.x, judges.z + TROPHY.z, {
    y: HALL_FLOOR_Y + JUDGES.h + TROPHY.rim,
    alive: 'purr',
  });
  put(internsDen, den.x, den.z);
  put(denSign, den.x - 0.1, den.z + 1.2, { yaw: 0.06 });

  // ---- The sleepers who lie still ----
  for (const s of plan.sleepers) put(sleeper, s.x, s.z, { yaw: s.yaw, variant: s.look });

  return {
    horizon: HALL.night,
    horizonY: UNDER - GROUND,
    ground,
    painters: PAINTERS,
    pieces,
    people: [],
    tufts: [],
  };
}

// ---- The scene's own ground ----

/** How deep a board of the hall's floor is, along z, and how long. */
const BOARD = { d: 0.94, l: 6.4 } as const;

/** Wide dark boards running left to right, close in tone, a hair of a seam between them. */
const hall: GroundPainter = (b, g) => {
  const quad = (x0: number, x1: number, z0: number, z1: number, color: number, y: number) =>
    b.box(x1 - x0, 0.004, z1 - z0, color, { at: [(x0 + x1) / 2, y - 0.002, (z0 + z1) / 2] }, 0);
  quad(g.x0, g.x1, g.z0, g.z1, tint(HALL.nightFloor, -0.28), -0.004);
  const gap = 0.018;
  for (let r = Math.floor(g.z0 / BOARD.d); r * BOARD.d < g.z1; r++) {
    const z0 = Math.max(g.z0, r * BOARD.d + gap);
    const z1 = Math.min(g.z1, (r + 1) * BOARD.d - gap);
    if (z1 <= z0) continue;
    const off = (((r * 2.37) % 1) + 1) % 1;
    for (let k = Math.floor(g.x0 / BOARD.l - off); (k + off) * BOARD.l < g.x1; k++) {
      const x0 = Math.max(g.x0, (k + off) * BOARD.l + gap);
      const x1 = Math.min(g.x1, (k + 1 + off) * BOARD.l - gap);
      if (x1 <= x0) continue;
      const shade = ((((r * 7 + k * 11) % 5) + 5) % 5) / 5;
      quad(x0, x1, z0, z1, tint(HALL.nightFloor, 0.034 + shade * 0.045), 0);
    }
  }
};

const PAINTERS: Readonly<Record<string, GroundPainter>> = { hall };
