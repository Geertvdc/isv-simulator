import { TICKS_PER_SECOND } from '../../../sim/balance';
import type { LevelMap } from '../../../sim/level';
import type { ReorgClock } from '../boardroom/motion';

/**
 * How the two folding walls move (pure): each half is four leaves in a
 * zigzag on a track along its lane, worked out from the reorg schedule alone.
 * Shut a hair before the tiles turn solid; out of the way at once when they open.
 */

export const LEAVES = 4;
/** A leaf's length: four to a lane of two tiles. */
export const LEAF = 0.5;
/** A leaf's thickness flat in the shut wall, and pressed in the stack. */
export const LEAF_T = { shut: 0.18, folded: 0.052 } as const;
/** How far the stack stands into its lane. */
export const STACK = LEAVES * LEAF_T.folded;

/** Closing, in ticks before the switch: a first shiver when it's called, then the swing. */
const STIR = { from: 180, to: 150, by: 0.07 } as const;
export const SWING = { from: 66, to: 4 } as const;
/** Opening, ticks after the switch. */
export const FOLD_TICKS = 13;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => {
  const u = clamp(v);
  return u * u * (3 - 2 * u);
};

/** Whether lane `tiles` is shut in the map's layout `phase` (1-based). */
export function laneShut(
  map: LevelMap,
  tiles: readonly { x: number; y: number }[],
  phase: number,
): boolean {
  const layout = map.phases?.[phase - 1] ?? map;
  return tiles.some((t) => layout.tiles[t.y * map.width + t.x] === 'wall');
}

/** How far a half is out over its lane, `t` ticks from the switch: 0 stacked, 1 shut. */
export function shutBy(from: boolean, to: boolean, t: number): number {
  if (from === to) return to ? 1 : 0;
  if (to) {
    if (t >= 0) return 1;
    const stir = STIR.by * smooth((t + STIR.from) / (STIR.from - STIR.to));
    return stir + (1 - stir) * smooth((t + SWING.from) / (SWING.from - SWING.to));
  }
  if (t < 0) return 1;
  const u = clamp(t / FOLD_TICKS);
  return (1 - u) * (1 - u);
}

export const halfAt = (
  map: LevelMap,
  tiles: readonly { x: number; y: number }[],
  clock: ReorgClock,
): number => shutBy(laneShut(map, tiles, clock.from), laneShut(map, tiles, clock.to), clock.t);

export interface LeafPose {
  /** The leaf's middle, out from the hinge wall along the lane. */
  s: number;
  /** Its turn off the lane's line, radians: 0 flat in the wall. */
  turn: number;
  thickness: number;
}

/** The leaves of a half that is `shut` (0 to 1), the hinged one first. */
export function leavesAt(shut: number): LeafPose[] {
  const angle = (1 - clamp(shut)) * (Math.PI / 2);
  const c = Math.cos(angle);
  const thickness = LEAF_T.folded + (LEAF_T.shut - LEAF_T.folded) * c * c;
  // What each leaf takes up along the track: its length seen from the front, or its thickness.
  const pitch = Math.max(LEAF * c, LEAF_T.folded);
  return Array.from({ length: LEAVES }, (_, k) => ({
    s: (k + 0.5) * pitch,
    turn: (k % 2 === 0 ? 1 : -1) * angle,
    thickness,
  }));
}

/** Whether the warning's lamps are lit `inTicks` before the switch: twice as fast in the last second. */
export function lampOn(inTicks: number): boolean {
  const period = inTicks > TICKS_PER_SECOND ? 30 : 15;
  return inTicks % period >= period * 0.4;
}
