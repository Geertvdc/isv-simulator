import { TICKS_PER_SECOND } from '../../../sim/balance';
import type { LevelMap } from '../../../sim/level';
import type { GameState } from '../../../sim/state';
import { tilesOf } from '../layout';
import type { Pt } from './craft';
import { type SprintSpans, sprintSpans } from './levels';

/**
 * Where the moving parts of 5-2 Design Sprint are, worked out from the map
 * and the sim's state alone (no three.js), so a still catches them mid-move
 * and a test can check them.
 */

/** A point in the world. */
export interface At {
  x: number;
  y: number;
  z: number;
}

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => t * t * (3 - 2 * t);
/** To and fro between 0 and 1, resting a moment at each end; `t` in periods. */
const toAndFro = (t: number) => (1 - Math.cos(t * Math.PI * 2)) / 2;

// ---- The revolving door ----

/** Turns per second of an empty door. */
const IDLE_TURN = 0.05;
/** How far before and past the door's middle somebody pushes the flaps. */
const PUSH_REACH = 0.75;

/** Whether somebody is in the door (the sim's own rule, `revolvingBlocks`). */
export function doorTaken(state: Pick<GameState, 'players'>, door: { x: number; y: number }) {
  return state.players.some(
    (p) => Math.round(p.pos.x) === door.x && Math.round(p.pos.y) === door.y,
  );
}

/**
 * The flaps' angle: a slow turn, plus half a turn pushed by whoever walks
 * through. The four flaps are alike, so after the half turn the door looks as
 * it did and nothing jumps when they have gone.
 */
export function doorAngle(
  state: Pick<GameState, 'players' | 'tick'>,
  door: { x: number; y: number },
  idle: boolean,
): number {
  // At rest the flaps stand in a cross, a way in between two of them.
  let a = Math.PI / 4;
  a += idle ? (state.tick / TICKS_PER_SECOND) * IDLE_TURN * Math.PI * 2 : 0;
  for (const { pos } of state.players) {
    if (Math.abs(pos.x - door.x) > 0.6) continue;
    a += Math.PI * smooth(clamp01((door.y + PUSH_REACH - pos.y) / (2 * PUSH_REACH)));
  }
  return a;
}

/** Ticks the flag takes to flip. */
export const FLIP_TICKS = 12;

// ---- The sun ----

/** The sun's size: the face, and the tips of the rays. */
export const SUN = { face: 0.56, rays: 0.88, tilt: -0.5 } as const;

export interface SunPlan {
  from: At;
  to: At;
  /** The middle of the circle it goes along, far under the floor. */
  pivot: { x: number; y: number };
  radius: number;
}

export function sunPlan(spans: SprintSpans): SunPlan {
  const z = spans.hall.back - 4.95;
  const from = { x: spans.hall.left + 5.7, y: 0.76, z };
  const to = { x: spans.hall.right - 0.1, y: 0.33, z };
  // Highest at the start, so the circle's middle is straight under it.
  const dx = to.x - from.x;
  const drop = from.y - to.y;
  const radius = (dx * dx + drop * drop) / (2 * drop);
  return { from, to, pivot: { x: from.x, y: from.y - radius }, radius };
}

/** How far the round is, 0 to 1. */
export function roundProgress(state: Pick<GameState, 'tick' | 'settings'>): number {
  return clamp01(state.tick / Math.max(1, state.settings.durationTicks));
}

/** The sun's middle at `progress` (0 the start of the round, 1 its end), and its arm's lean. */
export function sunAt(plan: SunPlan, progress: number): At & { lean: number } {
  const end = Math.asin((plan.to.x - plan.pivot.x) / plan.radius);
  const a = end * clamp01(progress);
  return {
    x: plan.pivot.x + Math.sin(a) * plan.radius,
    y: plan.pivot.y + Math.cos(a) * plan.radius,
    z: plan.from.z,
    lean: -a,
  };
}

/** When the evening's roll of paper starts to come down, and when it hangs all the way (parts of the round). */
export const SUNSET = { from: 0.55, to: 0.9 } as const;

/** How far the sunset is at `progress` (`roundProgress`): 0 by day, 1 when the second roll is all the way down; eased. */
export function sunsetAt(progress: number): number {
  return smooth(clamp01((progress - SUNSET.from) / (SUNSET.to - SUNSET.from)));
}

/** The sun gets sleepy for the last stretch. */
export const SLEEPY = 0.5;

/** The crank that lets it down, at the end of the arc, at the hands of the designer who turns it. */
export function crankSpot(spans: SprintSpans): At {
  return { x: spans.hall.right + 0.2, y: 0.42, z: spans.hall.back - 4.3 };
}
export const CRANK_TURNS = 24;

// ---- Clouds ----

/** The string the clouds hang on, high across the sky. */
export function cloudLine(spans: SprintSpans): { y: number; z: number; x0: number; x1: number } {
  const { left, right, back } = spans.hall;
  return { y: 1.72, z: back - 4.7, x0: left - 3, x1: right + 4.5 };
}

/** The middles of the two clouds along the string at `t` seconds. */
export function cloudsAt(spans: SprintSpans, t: number): [number, number] {
  const { left, right } = spans.hall;
  return [left - 0.7 + toAndFro(t / 47) * 0.9, right + 0.7 + toAndFro(t / 60) * 1.2];
}

// ---- The van ----

/** Seconds the van takes to drive into its garage, and the next one to fold up out of the slot and roll in. */
const VAN_OFF = 1;
const VAN_UP = 0.4;
const VAN_IN = 0.9;
const VAN_SECONDS = VAN_OFF + VAN_UP + VAN_IN;
export const VAN_TICKS = Math.round(VAN_SECONDS * TICKS_PER_SECOND);
/** Half the van's length. */
export const VAN_HALF = 0.69;

export interface VanPlan {
  /** Where it waits at the hatch, where the next one folds up. */
  rest: number;
  start: number;
  /** The garage at the end of its slot, clear of the timer: its left and right side. */
  garage: { x0: number; x1: number };
  z: number;
}

export function vanPlan(map: LevelMap, spans: SprintSpans): VanPlan {
  const ships = tilesOf(map, 'ship');
  const mean = ships.reduce((s, p) => s + p.x, 0) / Math.max(1, ships.length);
  return {
    rest: mean,
    start: spans.hall.left + 0.7,
    garage: { x0: spans.hall.right - 1.55, x1: spans.hall.right - 0.6 },
    z: map.height - 0.5 + 0.55,
  };
}

export interface VanPose {
  x: number;
  /** How much of its length shows, 1 all of it: the garage's far wall eats the rest. */
  long: number;
  /** Rocking, and a little hop, as it runs. */
  lean: number;
  hop: number;
  /** 0 flat on the ground, 1 standing up. */
  up: number;
}

/** The van `ticks` after a ticket shipped: into the garage, then a new one folds up on the left and rolls in. */
export function vanAt(plan: VanPlan, ticks: number): VanPose {
  const t = ticks / TICKS_PER_SECOND;
  const still = { long: 1, lean: 0, hop: 0, up: 1 };
  if (!(t >= 0 && t < VAN_SECONDS)) return { x: plan.rest, ...still };
  const wobble = Math.sin(t * 26);
  const rock = (much: number) => ({
    lean: wobble * 0.05 * much,
    hop: Math.abs(wobble) * 0.03 * much,
  });
  if (t < VAN_OFF) {
    const f = t / VAN_OFF;
    const wall = plan.garage.x1 - 0.04;
    const x = plan.rest + (wall + VAN_HALF - plan.rest) * f * f;
    const tail = x - VAN_HALF;
    const nose = Math.min(wall, x + VAN_HALF);
    return {
      ...still,
      // It stops rocking under the roof.
      ...rock(Math.min(1, f * 5) * clamp01(plan.garage.x0 - x - 0.3)),
      x: (tail + nose) / 2,
      long: (nose - tail) / (2 * VAN_HALF),
    };
  }
  if (t < VAN_OFF + VAN_UP) return { ...still, x: plan.start, up: smooth((t - VAN_OFF) / VAN_UP) };
  const f = (t - VAN_OFF - VAN_UP) / VAN_IN;
  return {
    ...still,
    x: plan.start + (plan.rest - plan.start) * smooth(f),
    ...rock(Math.min(1, f * 5, (1 - f) * 4)),
  };
}

// ---- Cardboard Moppy ----

/** Moppy's lane, on the paper in front of the hallway. */
export function moppyTrack(spans: SprintSpans): { x0: number; x1: number; z: number } {
  const { x, y } = spans.door;
  return { x0: x + 3.4, x1: x + 4.75, z: y + 5.0 };
}

/** Cardboard Moppy at `t` seconds, pulled to and fro: `way` is -1 to 1 (left, right), 0 as it turns round. */
export function moppyAt(spans: SprintSpans, t: number): { x: number; way: number } {
  const { x0, x1 } = moppyTrack(spans);
  const p = t / 14 + 0.3;
  return { x: x0 + (x1 - x0) * toAndFro(p), way: Math.sin(p * Math.PI * 2) };
}

// ---- Everything together ----

export interface PrototypePlan {
  spans: SprintSpans;
  sun: SunPlan;
  van: VanPlan;
}

export function prototypePlan(map: LevelMap): PrototypePlan | null {
  const spans = sprintSpans(map);
  return spans ? { spans, sun: sunPlan(spans), van: vanPlan(map, spans) } : null;
}

/** Points on a circle of radius `r` from angle `from` to `to`, `n` steps. */
export function ring(r: number, from: number, to: number, n = 24): Pt[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / n;
    return [Math.cos(a) * r, Math.sin(a) * r] as const;
  });
}
