import { type LevelMap, getTile } from '../../../sim/level';

/**
 * What the tracks of 5-3 Monorepo share (`docs/plan/monorepo-environment.md`):
 * the heights, where one tower ends and the other starts, and the tribes'
 * colors. Everything is worked out from the map's gaps (the courtyard).
 */

/** The campus ground, two storeys below the play floor (y 0). */
export const TOWERS_GROUND_Y = -3;

/** The tribes' accents: the same blue and green as the halves of a full-stack ticket (`PART_COLOR`). */
export const TRIBE = { fe: 0x7ab8f0, be: 0x6cbf7a, merged: 0x8e6cf0 } as const;

export interface TowerSpans {
  /** The courtyard between the towers, in tile edges (`.5`): grid x and y. */
  yard: { x0: number; x1: number; y0: number; y1: number };
  /** The line where light mode meets dark mode, a tile edge in grid x. */
  seam: number;
}

/** The towers' layout, or null for a map without a courtyard. */
export function towerSpans(map: LevelMap): TowerSpans | null {
  const yard = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
  for (let y = 0; y < map.height; y++)
    for (let x = 0; x < map.width; x++) {
      if (getTile(map, x, y) !== 'gap') continue;
      yard.x0 = Math.min(yard.x0, x - 0.5);
      yard.x1 = Math.max(yard.x1, x + 0.5);
      yard.y0 = Math.min(yard.y0, y - 0.5);
      yard.y1 = Math.max(yard.y1, y + 0.5);
    }
  if (yard.x0 > yard.x1) return null;
  return { yard, seam: Math.round((yard.x0 + yard.x1) / 2 - 0.5) + 0.5 };
}

/** Which tribe's side a tile is on: front end (light mode) left of the seam, back end (dark mode) right of it. */
export function tribeAt(spans: TowerSpans, x: number): 'fe' | 'be' {
  return x < spans.seam ? 'fe' : 'be';
}
