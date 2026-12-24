import type { LevelMap } from '../../../sim/level';
import { tileHash } from '../../mapShape';
import type { Vec3 } from '../../projection';
import { PIT_FLOOR_Y, type Rect, hallSpans } from './levels';

/**
 * Where everything of 5-4's bonfire goes and how it moves (pure, so the tests
 * can check what the camera sees): the pile of monitors, the sparks and the
 * reach of the glow. The camera looks down 50° from the front, so the pit's
 * front edge hides the pile's lowest half metre and what reads is a cone from
 * there up to `FIRE_TOP`.
 */

/** One monitor: the middle of its screen, its size and how it lies. */
export interface Monitor {
  kind: 'crt' | 'flat';
  at: Vec3;
  /** The whole front, bezel and all. */
  w: number;
  h: number;
  /** How deep the case runs back. */
  d: number;
  /** Turned round the pile (0 faces the camera), leaning back, and rolled: radians. */
  yaw: number;
  lean: number;
  roll: number;
  /** Which plastic: 0 light grey, 1 slate, 2 near-black, 3 the odd beige one. */
  shell: 0 | 1 | 2 | 3;
  /** How hot its flames burn: 1 in the heart of the fire, 0 at its tips. */
  heat: number;
}

type Row = [
  Monitor['kind'],
  number, // x from the pit's middle
  number, // height
  number, // z from the pit's middle
  number, // w
  number, // h
  number, // d
  number, // yaw
  number, // lean
  number, // roll
  Monitor['shell'],
  number, // heat
];

/** The biggest one, dead centre: it has the sad face in an outage. */
export const HERO = 0;

// prettier-ignore
const PILE: readonly Row[] = [
  ['crt', 0.02, 0.14, 0.58, 1.04, 0.88, 0.7, 0.03, 0.44, 0.04, 0, 1.5],
  // The foot: big CRTs, shoulder to shoulder.
  ['crt', -1.26, -0.44, 0.55, 0.96, 0.84, 0.7, -0.36, 0.5, 0.12, 1, 0.75],
  ['crt', -0.43, -0.5, 0.86, 0.88, 0.78, 0.7, -0.08, 0.46, -0.06, 0, 1],
  ['crt', 0.48, -0.5, 0.86, 0.94, 0.78, 0.7, 0.1, 0.48, 0.07, 1, 1],
  ['crt', 1.28, -0.44, 0.5, 0.92, 0.84, 0.7, 0.4, 0.5, -0.13, 3, 0.75],
  ['crt', -1.42, -0.52, -0.12, 0.8, 0.7, 0.6, -0.85, 0.45, 0.2, 0, 0.5],
  ['crt', 1.42, -0.52, -0.12, 0.8, 0.7, 0.6, 0.85, 0.45, -0.2, 1, 0.5],
  // The shoulders: smaller ones either side of the big one.
  ['crt', -0.72, 0.18, 0.26, 0.76, 0.66, 0.55, -0.32, 0.5, -0.16, 1, 0.75],
  ['crt', 0.74, 0.15, 0.26, 0.74, 0.66, 0.55, 0.36, 0.5, 0.18, 0, 0.75],
  ['crt', -0.3, 0.72, 0.14, 0.62, 0.56, 0.45, -0.18, 0.5, 0.12, 3, 0.7],
  ['crt', 0.31, 0.69, 0.14, 0.62, 0.56, 0.45, 0.2, 0.5, -0.1, 1, 0.7],
  // The tip: two flat screens, the small one leaning on the other.
  ['flat', 0.01, 1.1, 0.02, 0.6, 0.42, 0.06, -0.05, 0.46, 0.09, 2, 0.6],
  ['flat', -0.01, 1.4, -0.12, 0.4, 0.32, 0.05, 0.08, 0.44, -0.12, 2, 0.5],
  // The back of the pile, which holds the rest up.
  ['crt', -0.72, 0.0, -0.62, 0.74, 0.64, 0.5, -2.4, 0.4, 0.05, 1, 0.5],
  ['crt', 0.74, 0.0, -0.62, 0.74, 0.64, 0.5, 2.4, 0.4, -0.05, 0, 0.5],
  ['crt', 0.0, -0.6, -0.95, 0.9, 0.78, 0.6, Math.PI, 0.35, 0, 1, 0.5],
];

export interface FirePlan {
  pit: Rect;
  /** The middle of the pit. */
  middle: { x: number; z: number };
  monitors: Monitor[];
  /** Where the glow on the floor stops at walls: the hall between the two side rooms. */
  hall: { x0: number; x1: number; z0: number; z1: number };
}

export function firePlan(map: LevelMap): FirePlan | null {
  const spans = hallSpans(map);
  if (!spans) return null;
  const { pit } = spans;
  const middle = { x: (pit.x0 + pit.x1) / 2, z: (pit.y0 + pit.y1) / 2 };
  return {
    pit,
    middle,
    monitors: PILE.map(([kind, x, y, z, w, h, d, yaw, lean, roll, shell, heat]) => ({
      kind,
      at: { x: middle.x + x, y, z: middle.z + z },
      w,
      h,
      d,
      yaw,
      lean,
      roll,
      shell,
      heat,
    })),
    hall: {
      x0: spans.fortEdge + 0.5,
      x1: spans.serverEdge - 0.5,
      z0: 0.5,
      z1: map.height - 1.5,
    },
  };
}

// ---- The pit ----

/** The carpeted steps, from the floor down: how far each tread's inner edge stands in from the pit's edge, and its height. */
export const PIT_STEPS = [
  { inset: 0.19, y: PIT_FLOOR_Y / 3 },
  { inset: 0.36, y: (PIT_FLOOR_Y * 2) / 3 },
] as const;

// ---- The glow on the floor ----

/** How far the glow reaches from the pit's edge, tiles; toward the camera it runs on further. */
export const GLOW_REACH = 4;
const GLOW_FRONT = 1.2;

/** How strong the glow is at (x, z) on the floor: 1 at the pit's edge, 0 out of reach. */
export function glowAt(pit: Rect, x: number, z: number): number {
  const dx = Math.max(pit.x0 - x, 0, x - pit.x1);
  const dz = Math.max(pit.y0 - z, 0, (z - pit.y1) / GLOW_FRONT);
  const u = Math.max(0, 1 - Math.hypot(dx, dz) / GLOW_REACH);
  return u * u * (1.6 - 0.6 * u);
}

/** What the fire still gives against the daylight `night` (`nightAt`): all of it until first light, 0.72 at sunrise, as the light itself (`DayLight.fire`). */
export function shareAt(night: number): number {
  return 1 - 0.28 * Math.min(1, Math.max(0, night - 1));
}

// ---- Sparks ----

export const SPARKS = 14;
/** How high over the pile's tip a spark goes before it's out. */
const SPARK_RISE = 1.15;

/** Spark `i` at `tick`: where it is from the pit's middle (y over the floor) and how big. */
export function sparkAt(i: number, tick: number): { x: number; y: number; z: number; s: number } {
  const h = tileHash(i + 3, i * 7 + 11);
  const life = 100 + (h % 70);
  const at = tick + (h % 997);
  const u = (at % life) / life;
  const turn = tileHash(Math.floor(at / life) + 5, i + 17);
  const side = ((turn % 100) / 100 - 0.5) * 2;
  return {
    // To the right of the tip, clear of MONOLITH's name on the left.
    x: 0.36 + side * 0.18 + u * 0.12 + 0.05 * Math.sin(u * 7 + i),
    y: 1.15 + 0.2 * (1 - Math.abs(side)) + u * SPARK_RISE,
    z: -0.05,
    s: 0.062 * (1 - u * u),
  };
}
