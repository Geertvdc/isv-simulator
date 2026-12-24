import { tileHash } from '../../mapShape';

/**
 * What the monitors play (pure): a video of a fire in fat pixels, now and
 * then a cursor or a cat for a second, and a blue screen in an outage. Each
 * screen is a cell of one small texture, `CELL_W` × `CELL_H` pixels, bottom
 * row first. Everything follows from the tick.
 */

export const CELL_W = 12;
export const CELL_H = 10;
/** Ticks a frame of the video stands still: choppy, like the file it is. */
export const FRAME_TICKS = 6;

type Rgb = readonly [number, number, number];
/** From the dark behind the flames to their core. */
const HEAT: readonly Rgb[] = [
  [0x20, 0x08, 0x08],
  [0xd8, 0x34, 0x1a],
  [0xf2, 0x62, 0x1a],
  [0xff, 0x9a, 0x1f],
  [0xff, 0xb8, 0x3a],
  [0xff, 0xf2, 0xb0],
];
const BLUE: Rgb = [0x2f, 0x6b, 0xff];
const WHITE: Rgb = [0xf2, 0xf7, 0xff];
const BLACK: Rgb = [0x0a, 0x0e, 0x1c];

const rand = (x: number, y: number) => (tileHash(x + 101, y + 57) % 1009) / 1008;
const smooth = (u: number) => u * u * (3 - 2 * u);
/** Smooth noise, 0 to 1. */
function noise(x: number, y: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const u = smooth(x - x0);
  const v = smooth(y - y0);
  const a = rand(x0, y0) + (rand(x0 + 1, y0) - rand(x0, y0)) * u;
  const b = rand(x0, y0 + 1) + (rand(x0 + 1, y0 + 1) - rand(x0, y0 + 1)) * u;
  return a + (b - a) * v;
}

/** The step of the heat ramp at pixel (x, y) of screen `cell`. */
function flame(cell: number, heat: number, frame: number, x: number, y: number): number {
  const at = cell * 31;
  // Tongues: two or three to a screen, each as high as it likes, leaping.
  const u = (x + 0.5) / CELL_W;
  const leap =
    0.6 * noise(x * 0.55 + at, frame * 0.16 + cell * 7) + 0.4 * noise(x * 1.25 + at, frame * 0.34);
  const top =
    CELL_H * (0.94 + 0.12 * (heat - 0.5) + 1.15 * (leap - 0.5)) * (1.06 - 0.8 * (u - 0.5) ** 2);
  // Three clear bands with a leaping edge: white-hot at the foot, orange, then red tips on near-black.
  const lick = noise(x * 0.7 + at, y * 0.5 - frame * 0.55) - 0.5;
  const foot = CELL_H * (0.08 + 0.08 * heat + 0.33 * leap) + lick;
  if (y < Math.min(foot, CELL_H / 2)) return 5;
  if (y < foot + 1.8) return 4;
  const deep = top - y + 1.1 * lick;
  if (deep > 2.6) return 3;
  if (deep > 1.6) return 2;
  return deep > 0 ? 1 : 0;
}

/** Twelve by ten, top row first: `#` is drawn. */
const CAT = [
  '............',
  '.##......##.',
  '.###....###.',
  '.##########.',
  '.##..##..##.',
  '.##..##..##.',
  '.##########.',
  '.####..####.',
  '..########..',
  '............',
];
const CURSOR = [
  '............',
  '............',
  '..##........',
  '...##.......',
  '....##......',
  '...##.......',
  '..##..####..',
  '............',
  '............',
  '............',
];
const SAD = [
  '............',
  '............',
  '...##..##...',
  '...##..##...',
  '............',
  '............',
  '....####....',
  '...#....#...',
  '..#......#..',
  '............',
];
const drawn = (art: readonly string[], x: number, y: number) =>
  art[CELL_H - 1 - y]?.charAt(x) === '#';

/** How often some screen shows something else, and for how long. */
const ASIDE_EVERY = 420;
const ASIDE_TICKS = 70;
/** The screen that shows something else at `tick`, and what; else null. */
export function asideAt(
  tick: number,
  screens: number,
): { cell: number; art: 'cat' | 'cursor' } | null {
  const k = Math.floor(tick / ASIDE_EVERY);
  const u = tick % ASIDE_EVERY;
  if (u < ASIDE_EVERY - ASIDE_TICKS) return null;
  // Never the biggest: it's the heart of the fire.
  return {
    cell: 1 + ((k * 5 + 1) % Math.max(1, screens - 1)),
    art: k % 2 === 0 ? 'cat' : 'cursor',
  };
}

export type Playing = 'fire' | 'blue' | 'black';

/** The colour of pixel (x, y) (y up) of screen `cell`. */
export function pixelAt(
  cell: number,
  heat: number,
  tick: number,
  playing: Playing,
  aside: 'cat' | 'cursor' | 'sad' | null,
  x: number,
  y: number,
): Rgb {
  if (playing === 'black') return BLACK;
  if (playing === 'blue') {
    if (aside === 'sad') return drawn(SAD, x, y) ? WHITE : BLUE;
    // A few lines of text nobody reads: the first long, then ragged.
    const line = (CELL_H - 2 - y) / 2;
    if (!Number.isInteger(line) || line < 0 || line > 2 || x < 1) return BLUE;
    const long = line === 0 ? 8 : 3 + (tileHash(cell + 2, line + 9) % 6);
    return x <= long ? WHITE : BLUE;
  }
  if (aside === 'cat') return drawn(CAT, x, y) ? [0x2b, 0x1a, 0x14] : [0xff, 0xb4, 0x4a];
  if (aside === 'cursor') {
    const blink = Math.floor(tick / 12) % 2 === 0 || x < 6;
    return drawn(CURSOR, x, y) && blink ? [0xff, 0xd8, 0x6a] : [0x3a, 0x16, 0x0c];
  }
  return HEAT[flame(cell, heat, Math.floor(tick / FRAME_TICKS), x, y)] ?? BLACK;
}

/** How many ticks the screens flicker when the fire goes out or comes back. */
export const SWITCH_TICKS = 14;

/** What screen `cell` plays `since` ticks after the outage began or ended: a stutter, then the new picture. */
export function playingAt(cell: number, blue: boolean, since: number): Playing {
  const now = blue ? 'blue' : 'fire';
  if (since >= SWITCH_TICKS) return now;
  return Math.floor((since + (cell % 3)) / 3) % 2 === 0 ? 'black' : now;
}
