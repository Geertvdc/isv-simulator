import { type LevelMap, getTile } from '../../../sim/level';
import { reorgTiles } from '../../../sim/reorgs';
import type { DayState } from '../atmosphere';

/**
 * What the tracks of 5-4 Hackathon share (`docs/plan/hackathon-environment.md`):
 * the heights, where the fire pit and the rooms are, the colors and the
 * night's clock. Everything is worked out from the map. Frozen.
 */

/** The great hall's floor all round the level: flush with the play floor (y 0), a hair under it. */
export const HALL_FLOOR_Y = -0.02;
/** The pit's floor, under the pile of monitors. */
export const PIT_FLOOR_Y = -1.1;
/** How high the fire may reach over the play floor, so it never covers the belt behind the pit. */
export const FIRE_TOP = 1.9;
/** The tall windows stand straight behind the back wall; their glass runs from its cap to this height. */
export const WINDOW_TOP = 4.4;

/** Night, fire and the three floors. */
export const HALL = {
  night: 0x141d38,
  nightFloor: 0x232b45,
  timber: 0x5b4436,
  fort: 0x4a4272,
  server: 0x9fb2c4,
  fire: 0xff8a2b,
  ember: 0xd8431f,
  /** A belt outage: every monitor at once. */
  bluescreen: 0x2f6bff,
} as const;

/** One lantern color per tent. Big Tech's tent has two halves. */
export const TENT = {
  garage: 0xffc857,
  startup: 0x8e6cf0,
  scaleUp: 0xff9a3c,
  enterprise: 0xff5a4f,
  bigTechLight: 0x7ab8f0,
  bigTechDark: 0x6cbf7a,
} as const;

/** A rectangle in tile edges (`.5`): grid x and y. */
export interface Rect {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

export interface HallSpans {
  /** The pit (the gap tiles). */
  pit: Rect;
  /** The belt's outer edge round it. */
  belt: Rect;
  /** Where the design room's floor ends and the hall's begins (the middle of its right wall), in grid x. */
  fortEdge: number;
  /** The row of the wall under the design room. */
  fortFront: number;
  /** Where the hall's floor ends and the server room's begins (the middle of its left wall), in grid x. */
  serverEdge: number;
  /** The row of the wall under the server room. */
  serverFront: number;
  /** The partition's tiles per lane, left (west) lane first. */
  lanes: { x: number; y: number }[][];
}

function around(points: readonly { x: number; y: number }[]): Rect {
  const r = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
  for (const { x, y } of points) {
    r.x0 = Math.min(r.x0, x - 0.5);
    r.x1 = Math.max(r.x1, x + 0.5);
    r.y0 = Math.min(r.y0, y - 0.5);
    r.y1 = Math.max(r.y1, y + 0.5);
  }
  return r;
}

/** The hall's layout, or null for a map without a pit with a belt round it. */
export function hallSpans(map: LevelMap): HallSpans | null {
  const gaps: { x: number; y: number }[] = [];
  for (let y = 0; y < map.height; y++)
    for (let x = 0; x < map.width; x++) if (getTile(map, x, y) === 'gap') gaps.push({ x, y });
  if (gaps.length === 0 || map.conveyors.length === 0) return null;
  const pit = around(gaps);
  const belt = around(map.conveyors);
  const middle = Math.round((pit.y0 + pit.y1) / 2);
  // Out from the belt along the pit's middle row to the first thing in the way on each side.
  let left = Math.floor(belt.x0 - 0.1);
  while (left > 0 && getTile(map, left, middle) === 'floor') left--;
  let right = Math.ceil(belt.x1 + 0.1);
  while (right < map.width - 1 && getTile(map, right, middle) === 'floor') right++;
  // Down from the middle row to the wall that closes each side room.
  const closes = (x: number) => {
    let y = middle;
    while (y < map.height - 1 && getTile(map, x, y) !== 'wall') y++;
    return y;
  };
  const lanes: { x: number; y: number }[][] = [[], []];
  for (const i of [...reorgTiles(map)].sort((a, b) => a - b)) {
    const x = i % map.width;
    lanes[x < pit.x0 ? 0 : 1]?.push({ x, y: Math.floor(i / map.width) });
  }
  return {
    pit,
    belt,
    fortEdge: left,
    fortFront: closes(1),
    serverEdge: right,
    serverFront: closes(right + 2),
    lanes,
  };
}

/** The night's stages, one per layout the round has been through: the evening, first light, sunrise. */
export const NIGHT_STAGES = 3;

/**
 * How far the night has gone at `state`: 0 the evening, 1 first light, 2
 * sunrise, moving over each partition's warning (see `dayClock` with `byStep`).
 */
export function nightAt(clock: { from: number; to: number; t: number }): number {
  return Math.min(NIGHT_STAGES - 1, clock.from - 1 + (clock.to - clock.from) * clock.t);
}

export type { DayState };
