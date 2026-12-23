import { type LevelMap, conveyorAt, marksOf } from '../../../sim/level';
import type { Vec3 } from '../../projection';
import { TOWERS_GROUND_Y, type TowerSpans, towerSpans } from './levels';

/**
 * Where everything in 5-3's courtyard goes, worked out from the map's gaps
 * and the shuttle's stops (pure, so the tests can check what the camera
 * sees). The rows are picked for the fixed camera: at the courtyard's floor
 * it sees from the back edge up to about z 0, with the shuttle's track in
 * front of z -1.3 to -0.6.
 */
export interface YardPlan {
  spans: TowerSpans;
  x0: number;
  x1: number;
  /** The yard's back and front edge in z. */
  back: number;
  front: number;
  seam: number;
  /** The tug of war: the cable's row and how high it hangs over the ground. */
  tug: { z: number; grip: number; people: TugPerson[] };
  /** The conflict board: the middle of its foot, how wide it is and how far it leans back. */
  board: { at: Vec3; width: number; height: number; lean: number };
  /** The tin-can telephone's two ends. */
  phone: { from: Vec3; to: Vec3; sag: number };
  /** The paper plane's window to window line. */
  plane: { from: Vec3; to: Vec3 };
  /** The mop robot's way across the line. */
  mop: { xa: number; xb: number; z: number; period: number; phase: number };
  /** The shuttle's row and the x of its two stops, or null without a shuttle. */
  track: { z: number; stops: [number, number] } | null;
}

export interface TugPerson {
  tribe: 'fe' | 'be';
  /** Where their feet are planted. */
  x: number;
  /** Which way is out, away from the line: -1 for the front end, 1 for the back end. */
  out: -1 | 1;
  look: number;
}

/** How far behind the map the yard runs. */
export const YARD_BACK = -5;
/** How many pull on each side. */
export const TUG_TEAM = 3;
/** From the line to each side's first pair of feet, and from one to the next. */
const TUG_FIRST = 1.02;
const TUG_STEP = 0.92;
/** The tape marks either side of the line that the knot would have to reach. */
export const TUG_GOAL = 0.72;

export function yardPlan(map: LevelMap): YardPlan | null {
  const spans = towerSpans(map);
  if (!spans) return null;
  const { x0, x1, y0, y1 } = spans.yard;
  const { seam } = spans;
  const people: TugPerson[] = [];
  for (const out of [-1, 1] as const)
    for (let i = 0; i < TUG_TEAM; i++)
      people.push({
        tribe: out < 0 ? 'fe' : 'be',
        x: seam + out * (TUG_FIRST + i * TUG_STEP),
        out,
        look: i,
      });
  const width = x1 - seam + 0.3;
  const stops = marksOf(map, 'shuttleStop');
  const [a, b] = stops;
  return {
    spans,
    x0,
    x1,
    back: YARD_BACK,
    front: y1,
    seam,
    tug: { z: y0 - 2.25, grip: 0.68, people },
    board: {
      at: { x: x1 - 0.15 - width / 2, y: TOWERS_GROUND_Y + 0.12, z: YARD_BACK + 1.45 },
      width,
      height: 1.62,
      lean: 0.6,
    },
    phone: {
      from: { x: x0 + 0.08, y: 1.16, z: y0 - 0.95 },
      to: { x: x1 - 0.08, y: 3.0, z: y0 - 0.95 },
      sag: 0.05,
    },
    plane: {
      from: { x: x0 + 0.2, y: -0.7, z: y0 - 2.6 },
      to: { x: x1 - 0.2, y: -0.9, z: y0 - 2.6 },
    },
    mop: { xa: x0 + 0.8, xb: x1 - 0.8, z: y0 - 0.62, period: 26, phase: 0.14 },
    track: a && b ? { z: a.y, stops: [a.x, b.x] } : null,
  };
}

/** How far (in x) the knot is from the line at `t` seconds: to and fro, heaving, never as far as the tape. */
export function tugSway(t: number): number {
  return (
    0.24 * Math.sin(t * 0.75 + 0.5) + 0.07 * Math.sin(t * 2.1 + 1) + 0.03 * Math.sin(t * 5.3 + 2)
  );
}

/** Where a puller's hands are in their own space: this far in front of the feet, this high. */
export const HANDS = { reach: 0.18, height: 0.66 } as const;
const ARM = Math.hypot(HANDS.reach, HANDS.height);

/** The least and the most anyone leans back, radians: more reads as lying down from the high camera. */
export const TUG_LEAN = { min: (8 * Math.PI) / 180, max: (26 * Math.PI) / 180 } as const;
/** The pull at which they lean the most (a bit over the most the cable sways). */
const FULL_PULL = 0.34;

/**
 * How someone stands with the cable `pulled` toward their own side: how far
 * they lean back, and how far their feet are dragged along (toward their own
 * side) so that their hands stay on the cable.
 */
export function tugStance(pulled: number): { lean: number; step: number } {
  const f = Math.max(-1, Math.min(1, pulled / FULL_PULL));
  const lean = (TUG_LEAN.min + TUG_LEAN.max) / 2 + (f * (TUG_LEAN.max - TUG_LEAN.min)) / 2;
  const hands = ARM * Math.sin(lean - Math.atan2(HANDS.reach, HANDS.height));
  return { lean, step: pulled - hands };
}

/** The days on the board at `t` seconds: a 1 for a moment now and then, then back to 0. */
export function conflictDays(t: number): 0 | 1 | null {
  const u = ((t + 4) % 17) - 14;
  if (u < 0) return 0;
  // Flickers in, stands for a second, flickers out.
  if (u < 0.5 || (u > 1.7 && u < 2.2)) return Math.floor(u * 10) % 2 === 0 ? 1 : null;
  return u < 1.7 ? 1 : 0;
}

/** The note between the towers: a plane on its way over, a ball on its way back, or neither. */
export type Mail = {
  kind: 'plane' | 'ball';
  at: Vec3;
  pitch: number;
  roll: number;
  spin: number;
} | null;

const MAIL_PERIOD = 15;
const PLANE_SECONDS = 4.2;
const BALL_AT = 7;
const BALL_SECONDS = 1.8;

export function mailAt(plan: YardPlan, t: number): Mail {
  const u = (t + 1.1) % MAIL_PERIOD;
  const { from, to } = plan.plane;
  const mix = (a: number, b: number, f: number) => a + (b - a) * f;
  if (u < PLANE_SECONDS) {
    const f = u / PLANE_SECONDS;
    return {
      kind: 'plane',
      at: {
        x: mix(from.x, to.x, f),
        y: mix(from.y, to.y, f) + 0.22 * Math.sin(f * Math.PI * 2.5),
        z: from.z + 0.2 * Math.sin(f * Math.PI),
      },
      pitch: 0.2 * Math.cos(f * Math.PI * 2.5),
      roll: 0.35 * Math.sin(f * Math.PI * 3),
      spin: 0,
    };
  }
  const f = (u - BALL_AT) / BALL_SECONDS;
  if (f < 0 || f > 1) return null;
  return {
    kind: 'ball',
    at: { x: mix(to.x, from.x, f), y: mix(to.y, from.y, f) + Math.sin(f * Math.PI), z: from.z },
    pitch: 0,
    roll: 0,
    spin: f * 14,
  };
}

/** Which piece of the two bridges belt (x, y) is: the tribe's, first of its run or not, or the end that feeds the merge station. */
export function beltKind(map: LevelMap, x: number, y: number): string {
  const belt = conveyorAt(map, x, y);
  const spans = towerSpans(map);
  if (!belt || !spans) return 'fe:mid';
  if (belt.dir.y !== 0) return 'merge';
  const tail = !conveyorAt(map, x - belt.dir.x, y - belt.dir.y);
  return `${belt.dir.x > 0 ? 'fe' : 'be'}:${tail ? 'tail' : 'mid'}`;
}
