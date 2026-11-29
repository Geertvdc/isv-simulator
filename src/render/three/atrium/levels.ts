import { type LevelMap, getTile } from '../../../sim/level';

/**
 * The heights and the footprint the Atrium's tracks share
 * (`docs/plan/the-atrium-environment.md`): the play floor is the campus's
 * first floor (y 0); the campus lawn outside and the atrium's lobby are one
 * tall storey down. The scene stands the outside on `CAMPUS_GROUND_Y`; the
 * atrium builds its lobby at `ATRIUM_FLOOR_Y` (it may sink lower than the
 * lawn, never higher).
 */
export const CAMPUS_GROUND_Y = -1.6;
/** The atrium lobby's floor, seen through the gaps. */
export const ATRIUM_FLOOR_Y = -1.6;

/**
 * The atrium's footprint in grid x: from the west edge of the westmost gap
 * tile to the east edge of the eastmost (so `x0` and `x1` are tile edges,
 * `.5`), or null if the map has no gaps. The atrium runs the whole depth of
 * the frame, from behind the map's back to past its front: the scene keeps
 * this strip clear, the atrium owns everything in it.
 */
export function atriumSpan(map: LevelMap): { x0: number; x1: number } | null {
  let x0 = Infinity;
  let x1 = -Infinity;
  for (let y = 0; y < map.height; y++)
    for (let x = 0; x < map.width; x++) {
      if (getTile(map, x, y) !== 'gap') continue;
      x0 = Math.min(x0, x - 0.5);
      x1 = Math.max(x1, x + 0.5);
    }
  return x0 <= x1 ? { x0, x1 } : null;
}
