import { type LevelMap, getTile, markAt } from '../../../sim/level';

/**
 * What the tracks of 5-2 Design Sprint share
 * (`docs/plan/design-sprint-environment.md`): the colors, and where the
 * studio, the hall, the nook between them and the paper sky are. Everything
 * is worked out from the map. Frozen: only the lead changes it.
 */

/** Cardboard, marker, the two floors and the poster paint of the set. */
export const CRAFT = {
  /** Board: a wall's face, its light liner, its cap, and the dark of a cut edge. */
  kraft: 0xb98a5c,
  kraftLight: 0xcfa677,
  kraftDark: 0x936a45,
  edge: 0x5e4129,
  /** The marker pen, nearly black, and YOTTA's violet for the few things that matter. */
  ink: 0x241b3a,
  violet: 0x8e6cf0,
  tape: 0xcdb98a,
  /** The hall and hallway: a violet cutting mat with its printed grid. */
  mat: 0x463a72,
  matLine: 0x7a6cae,
  /** The studio: a sheet of drawing paper, well under a whiteboard's white. */
  paper: 0xc4c0b4,
  /** The second roll of sky, let down for the sunset: dusty violet at the top, peach at the horizon. */
  dusk: 0x7d86b0,
  sunset: 0xe0a07c,
  /** The set outside: a roll of sky-colored paper, painted trees, hills and sun. */
  sky: 0x86c3dc,
  grass: 0x7f9c68,
  leaf: 0xc8743c,
  sun: 0xe9b44c,
  /** The workshop's own floor, where the paper stops. */
  workshop: 0x55525a,
} as const;

/** A rectangle in tile edges (`.5`): grid x and y (world x and z). */
export interface Rect {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

export interface SprintSpans {
  /** The studio's floor inside its walls (drawing paper); every other floor tile is cutting mat. */
  studio: Rect;
  /** The empty nook between the studio and the hall, in front of the belt. */
  nook: Rect;
  /** The revolving door's tile. */
  door: { x: number; y: number };
  /** The hall's back wall row, and its left and right wall columns. */
  hall: { back: number; left: number; right: number };
}

/** The set's layout, or null for a map without a revolving door. */
export function sprintSpans(map: LevelMap): SprintSpans | null {
  const door = map.marks.find((m) => m.kind === 'revolvingDoor');
  const belts = map.conveyors;
  const first = belts[0];
  if (!door || !first) return null;
  // The belt starts in the studio's right wall and ends against the hall's left wall.
  const beltLeft = belts.reduce((x, c) => Math.min(x, c.x), first.x);
  const beltRight = belts.reduce((x, c) => Math.max(x, c.x), first.x);
  const beltY = first.y;
  const isVoid = (x: number, y: number) => {
    const t = getTile(map, x, y);
    return t === null || t === 'void';
  };
  let y1 = beltY + 1;
  while (y1 < map.height && isVoid(beltRight, y1)) y1++;
  let back = 0;
  while (back < map.height && isVoid(beltRight + 1, back)) back++;
  // The studio's floor runs from its left wall (as deep as the door is to its right) to the belt's start.
  let x0 = door.x;
  while (x0 > 0 && getTile(map, x0 - 1, beltY) === 'floor') x0--;
  let y0 = beltY;
  while (y0 > 0 && getTile(map, door.x, y0 - 1) === 'floor') y0--;
  return {
    studio: { x0: x0 - 0.5, x1: beltLeft - 0.5, y0: y0 - 0.5, y1: door.y - 0.5 },
    nook: { x0: beltLeft + 0.5, x1: beltRight + 0.5, y0: beltY + 0.5, y1: y1 - 0.5 },
    door: { x: door.x, y: door.y },
    hall: { back, left: beltRight + 1, right: map.width - 1 },
  };
}

/** Whether tile (x, y) has the studio's drawing paper on its floor. */
export function onPaper(spans: SprintSpans, x: number, y: number): boolean {
  const s = spans.studio;
  return x > s.x0 && x < s.x1 && y > s.y0 && y < s.y1;
}

/** Whether tile (x, y) is the revolving door. */
export function isSprintDoor(map: LevelMap, x: number, y: number): boolean {
  return markAt(map, x, y) === 'revolvingDoor';
}
