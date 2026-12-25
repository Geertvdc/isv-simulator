/** The numbered pins beside a first level's stations, and the dotted route past them. */

import { gridToWorld, hudRemPx, projectPoint } from '../render/projection';
import { blockHeight, roundPose, tilesOf } from '../render/three/layout';
import { BRIEF_PINS } from '../sim/content';
import { type LevelMap, type Tile, getTile } from '../sim/level';

/** How far over a station a pin's tip hangs, clear of what stands on it (tiles). */
const PIN_RISE = 0.8;
/** The room a pin takes beside its station (rem). */
const PIN_ROOM_REM = 11;
/** How far in front of a station the route stops (tiles). */
const STOP_GAP = 0.9;

export interface Pin {
  number: number;
  text: string;
  /** Where the pin's tip is on screen, and on which side of the station the pin sits. */
  x: number;
  y: number;
  side: 'above' | 'left' | 'right';
}

export interface Pins {
  pins: Pin[];
  /** The route on screen: a stop in front of every station. */
  route: { x: number; y: number }[];
}

/** Where the pins go for a round on `map` seen in `viewport`: the briefing has the round's own camera. */
export function briefPins(map: LevelMap, viewport: { width: number; height: number }): Pins {
  const pose = roundPose(map, viewport);
  const pins: Pin[] = [];
  const route: Pins['route'] = [];
  for (const [tile, text] of Object.entries(BRIEF_PINS) as [Tile, string][]) {
    // Beside a group of stations: over its middle, or next to its outermost tile.
    const tiles = tilesOf(map, tile).sort((a, b) => a.x - b.x);
    const first = tiles[0];
    const last = tiles.at(-1);
    if (!first || !last) continue;
    const isFloor = (x: number, y: number): boolean => getTile(map, x, y) === 'floor';
    const natural = isFloor(last.x - 1, last.y)
      ? 'right'
      : isFloor(last.x, last.y + 1)
        ? 'above'
        : 'left';
    const edge = projectPoint(pose, gridToWorld(last.x + 0.5, last.y, 1)).x;
    // No room on the right on a narrow screen: the pin moves to the floor's side.
    const flip =
      natural === 'right' && edge + hudRemPx(viewport.height) * PIN_ROOM_REM > viewport.width;
    const side = flip ? 'left' : natural;
    const mean = (first.x + last.x) / 2;
    const at = {
      right: { x: last.x + 0.5, y: last.y, rise: 0 },
      above: { x: mean, y: last.y - 0.5, rise: PIN_RISE },
      left: flip
        ? { x: last.x - 0.5, y: last.y, rise: 0 }
        : { x: first.x - 0.5, y: first.y, rise: 0 },
    }[side];
    const height = blockHeight(map, last.x, last.y) + at.rise;
    const tip = projectPoint(pose, gridToWorld(at.x, at.y, height));
    pins.push({ number: pins.length + 1, text, x: tip.x, y: tip.y, side });
    const front = {
      right: { x: last.x - STOP_GAP, y: last.y },
      above: { x: mean, y: last.y + STOP_GAP },
      left: { x: mean, y: last.y - STOP_GAP },
    }[natural];
    const stop = projectPoint(pose, gridToWorld(front.x, front.y));
    route.push({ x: stop.x, y: stop.y });
  }
  return { pins, route };
}
