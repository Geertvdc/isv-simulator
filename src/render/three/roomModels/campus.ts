import * as THREE from 'three';
import { tileHash } from '../../mapShape';
import { type Model, ModelBuilder, tint } from '../kit';
import { FRONT_WALL_HEIGHT, STATION_HEIGHT, WALL_HEIGHT } from '../layout';
import { FLOOR_COLORS, WALL_COLORS } from '../look';
import type { CounterRun } from '../rooms/counterRun';
import {
  BORDER,
  CAMPUS_FLOOR,
  CAMPUS_KIND,
  CAMPUS_WALLS,
  type CampusArt,
  type CampusPier,
  type CampusWall,
  FLOOR_WEAR,
  WORN,
  campusWallSwap,
} from '../rooms/campusRoom';
import { MOM_RED } from '../setDressing/suburb';
import type { StationModel } from '../stationModels';
import { framed, text } from './basement';
import { lower } from './reorg';
import { YOTTA_VIOLET } from './tower';

/**
 * MONOLITH's old campus, now YOTTA's (wall theme `campus`, floor theme
 * `campusFloors`; see `rooms/campusRoom.ts` for where things go and
 * `docs/plan/the-atrium-environment.md` for the brief): board-formed
 * concrete walls (a fine plank grain, staggered board ends, form-tie holes)
 * on a black steel kick and a darker plinth, under cool precast coping with
 * a drip lip; pale oak fins on every face that looks into the atrium, an
 * oak picture rail along YOTTA's faces, black lacquer panels with a gilt
 * line on MONOLITH's; the west wing's pale oak boards with YOTTA's rug,
 * chair mats, castor arcs and sticky notes, the east wing's grey carpet
 * tiles with their faint M, the worn path to the tests, the desks' dents
 * and a lanyard; concrete nosings at the atrium's edges, the bridges'
 * steel deck; the floor slab's board-formed edge; the belts' end counters;
 * every face's art; the mail room's hatch with its strip curtain, the
 * release dock's roller shutter and dock light, the OLD BRAND chute; the
 * black steel wall-washers on the back faces' tops.
 */

const H = WALL_HEIGHT;
const FACE = 0.506;
const INK = 0x24272c;
const WHITE = 0xeeeeea;
const PAPER = 0xeeede6;
/** Board-formed concrete (the theme's face) and its darker grooves (about 18%). */
export const CONCRETE = WALL_COLORS.campus.face;
const GROOVE = tint(CONCRETE, -0.18);
const TIE = tint(CONCRETE, -0.26);
const PLINTH = tint(CONCRETE, -0.2);
/** The cool precast coping (the theme's top) and its drip lip. */
export const COPING = WALL_COLORS.campus.top;
const COPING_LIP = tint(COPING, -0.35);
/** MONOLITH's black steel. */
export const BLACK_STEEL = 0x2b2d31;
/** Pale oak battens and rails (darker than every station top). */
export const OAK = 0xb08e64;
const OAK_DARK = tint(OAK, -0.3);
/** MONOLITH's black lacquer and its gilt line. */
export const LACQUER = 0x26272c;
export const GILT = 0xb8954a;
const STEEL = 0x9aa1a8;
const RED = 0xb23a32;
/** A deterministic 0..1 from two counters. */
const rnd = (a: number, b: number) => (tileHash(a * 7 + 3, b * 13 + 5) % 997) / 997;

// ---- The walls ----

/** Where the board grooves run (heights of the joints between boards). */
const BOARD = 0.125;
const PLINTH_TOP = 0.13;

/**
 * Board-formed concrete on one face (the face at `out` from the middle
 * along `axis`, `w` wide, from `y0` to `y1`): the boards a shade apart in
 * turn, the grooves between them, each board's end joint staggered, a
 * form-tie hole pair every second joint.
 */
function boards(
  b: ModelBuilder,
  axis: 'x' | 'z',
  out: number,
  w: number,
  y0: number,
  y1: number,
  look: number,
): void {
  const place = (u: number, y: number): [number, number, number] =>
    axis === 'z' ? [u, y, out] : [out, y, u];
  const size = (sw: number, sh: number, sd: number): [number, number, number] =>
    axis === 'z' ? [sw, sh, sd] : [sd, sh, sw];
  let k = 0;
  for (let y = y0; y < y1 - 0.02; y += BOARD, k++) {
    const top = Math.min(y1, y + BOARD);
    const mid = (y + top) / 2;
    if ((k + look) % 2 === 1) {
      const [sw, sh, sd] = size(w, top - y - 0.01, 0.002);
      b.box(sw, sh, sd, tint(CONCRETE, 0.035), { at: place(0, mid) }, 0);
    }
    if (top < y1 - 0.01) {
      const [gw, gh, gd] = size(w, 0.008, 0.003);
      b.box(gw, gh, gd, GROOVE, { at: place(0, top) }, 0);
    }
    // The board's end, staggered board to board.
    const end = (((k * 3 + look * 5) % 7) / 7 - 0.5) * w * 0.9;
    const [ew, eh, ed] = size(0.006, top - y - 0.012, 0.003);
    b.box(ew, eh, ed, tint(GROOVE, 0.08), { at: place(end, mid) }, 0);
    if (k % 2 === 1 && top < y1 - 0.01)
      for (const u of [-0.25, 0.25]) {
        const [tw, th, td] = size(0.02, 0.02, 0.004);
        b.box(tw, th, td, TIE, { at: place(u + (look - 1) * 0.06, mid) }, 0);
      }
  }
}

/** The four faces' outward offsets: +z, −z, +x, −x. */
const FACES: readonly ['x' | 'z', number][] = [
  ['z', 0.501],
  ['z', -0.501],
  ['x', 0.501],
  ['x', -0.501],
];

/**
 * A wall of the campus (see `CampusWall`): board-formed concrete on a black
 * steel kick and a darker plinth, the boards on every face; cool precast
 * coping with a drip lip; oak fins on the face looking into the atrium; an
 * oak picture rail along YOTTA's faces; black lacquer with a gilt line on
 * MONOLITH's back faces. A low front wall is the same at 0.2.
 */
export function campusWallModel(w: CampusWall): Model {
  const b = new ModelBuilder();
  const low = w.piece === 'wall-front';
  const h = low ? FRONT_WALL_HEIGHT : H;
  const cope = low ? 0.04 : 0.05;
  const body = h - cope;
  b.box(1.0, body, 1.0, CONCRETE, { at: [0, body / 2, 0] }, 0);
  // The black steel kick and the plinth above it.
  b.box(1.006, 0.04, 1.006, BLACK_STEEL, { at: [0, 0.02, 0] }, 0);
  if (!low) {
    b.box(1.004, PLINTH_TOP - 0.04, 1.004, PLINTH, { at: [0, (PLINTH_TOP + 0.04) / 2, 0] }, 0);
    for (const [axis, out] of FACES) boards(b, axis, out, 1.0, PLINTH_TOP, body, w.look);
  } else
    for (const [axis, out] of FACES) {
      const s: [number, number, number] = axis === 'z' ? [1.0, 0.007, 0.003] : [0.003, 0.007, 1.0];
      b.box(...s, GROOVE, { at: axis === 'z' ? [0, 0.1, out] : [out, 0.1, 0] }, 0);
    }
  // The coping: cool precast units, a little proud, each a shade its own, a pale arris round
  // the top, the drip lip under it, and the joints between units.
  b.box(1.04, cope, 1.04, COPING, { at: [0, h - cope / 2, 0] }, 0.006);
  b.box(1.046, 0.008, 1.046, COPING_LIP, { at: [0, h - cope - 0.002, 0] }, 0);
  for (const [k, z] of [
    [0, -0.25],
    [1, 0.25],
  ] as const)
    b.box(
      0.94,
      0.002,
      0.44,
      tint(COPING, ((k + w.look) % 3) * 0.035 - 0.03),
      { at: [0, h + 0.0006, z] },
      0,
    );
  for (const [x, z, ww, dd] of [
    [0, 0.512, 1.03, 0.012],
    [0, -0.512, 1.03, 0.012],
    [0.512, 0, 0.012, 1.03],
    [-0.512, 0, 0.012, 1.03],
  ] as const)
    b.box(ww, 0.004, dd, tint(COPING, 0.16), { at: [x, h - 0.002, z] }, 0);
  for (const [ww, dd, x, z] of [
    [1.04, 0.008, 0, 0],
    [0.008, 1.04, -0.5, 0],
    [1.04, 0.008, 0, -0.5],
  ] as const)
    b.box(ww, 0.002, dd, tint(COPING, -0.22), { at: [x, h + 0.001, z] }, 0);
  if (w.edge !== 0) {
    // Oak fins on the face that looks into the atrium (the atrium's own fins carry on below).
    const x = w.edge * 0.5;
    const top = h - cope - 0.01;
    const y0 = low ? 0.03 : PLINTH_TOP;
    b.box(0.012, top - y0, 1.0, OAK_DARK, { at: [x + w.edge * 0.006, (top + y0) / 2, 0] }, 0);
    for (let k = 0; k < 7; k++)
      b.box(
        0.04,
        top - y0,
        0.05,
        tint(OAK, (k % 3) * 0.03 - 0.03),
        { at: [x + w.edge * 0.03, (top + y0) / 2, -0.43 + k * 0.143] },
        0.006,
      );
  }
  if (!low && w.wing === 'west' && w.piece === 'wall') {
    // YOTTA's oak picture rail along the face, just under the coping.
    b.box(1.0, 0.035, 0.03, OAK, { at: [0, H - 0.1, 0.515] }, 0.006);
  }
  if (w.lacquer && !low) {
    // MONOLITH's black lacquer on the face, a gilt line round it, its sheen along the top.
    const y0 = PLINTH_TOP + 0.02;
    const y1 = H - cope - 0.03;
    b.box(0.96, y1 - y0, 0.014, LACQUER, { at: [0, (y0 + y1) / 2, 0.508] }, 0.004);
    b.box(0.96, 0.012, 0.004, tint(LACQUER, 0.22), { at: [0, y1 - 0.014, 0.516] }, 0);
    for (const y of [y0 + 0.03, y1 - 0.035])
      b.box(0.88, 0.006, 0.004, GILT, { at: [0, y, 0.516] }, 0);
    for (const x of [-0.44, 0.44])
      b.box(0.006, y1 - y0 - 0.06, 0.004, GILT, { at: [x, (y0 + y1) / 2, 0.516] }, 0);
  }
  return b.build();
}

/** Every wall build, by its swap name. */
export const CAMPUS_SWAP_MODELS: Readonly<Record<string, () => Model>> = Object.fromEntries(
  CAMPUS_WALLS.map((w) => [campusWallSwap(w), () => campusWallModel(w)]),
);

/** The wall where the plan gives no swap (it always does): a plain west wall. */
export function campusDefaultWall(piece: CampusWall['piece'], look: number): Model {
  return campusWallModel({ wing: 'west', piece, edge: 0, lacquer: false, look });
}

// ---- The floor slab ----

export const CAMPUS_FOUNDATION_LOOKS = 2;
/** How deep the floor slab's edge shows (the wings' ground floors stand under it: the World track's). */
export const CAMPUS_SLAB = 0.24;

/**
 * Under each tile, the first floor's slab edge seen from outside: board-
 * formed concrete a shade under the walls, a black steel nosing along its
 * top, a groove along its middle and a joint (by `look`). Slim, so the
 * bridges over the atrium read thin.
 */
export function campusFoundationModel(look: number): Model {
  const b = new ModelBuilder();
  const top = -0.013;
  const c = tint(CONCRETE, -0.1);
  b.box(1.002, CAMPUS_SLAB, 1.002, c, { at: [0, top - CAMPUS_SLAB / 2, 0] }, 0);
  b.box(1.006, 0.03, 1.006, BLACK_STEEL, { at: [0, top - 0.015, 0] }, 0);
  for (const [axis, out] of FACES) {
    const s: [number, number, number] = axis === 'z' ? [1.0, 0.008, 0.004] : [0.004, 0.008, 1.0];
    b.box(
      ...s,
      tint(c, -0.18),
      { at: axis === 'z' ? [0, top - 0.13, out] : [out, top - 0.13, 0] },
      0,
    );
    const j: [number, number, number] =
      axis === 'z' ? [0.006, CAMPUS_SLAB - 0.04, 0.004] : [0.004, CAMPUS_SLAB - 0.04, 0.006];
    const u = look === 0 ? -0.25 : 0.25;
    b.box(
      ...j,
      tint(c, -0.16),
      {
        at:
          axis === 'z'
            ? [u, top - 0.03 - (CAMPUS_SLAB - 0.04) / 2, out]
            : [out, top - 0.03 - (CAMPUS_SLAB - 0.04) / 2, u],
      },
      0,
    );
  }
  return b.build();
}

// ---- The floors ----

const VARIANTS = 3;

/** A floor look: its wear and its variant. */
export function campusLook(x: number, y: number, wear: number): number {
  return wear * VARIANTS + ((tileHash(x + 41, y + 19) >>> 5) % VARIANTS);
}

/** A tile's brightness: ±4% per tile, by the tile and the level. */
export function campusTone(x: number, y: number, salt: number): number {
  const own = ((Math.imul(x + 37, 73856093) ^ Math.imul(y + 71, 19349663) ^ salt) >>> 0) % 1001;
  return 1 + (own / 1000 - 0.5) * 0.06;
}

/** YOTTA's pale oak and MONOLITH's grey carpet (the theme's two colors). */
export const FLOOR_OAK = FLOOR_COLORS.campusFloors[0];
export const FLOOR_CARPET = FLOOR_COLORS.campusFloors[1];
/** The bridges' steel deck, the travelators' pits, the nosings and thresholds' concrete. */
export const DECK = 0x7b8188;
const PIT = 0x4c5157;
export const NOSING = 0x9c9a93;
/** YOTTA's rug: dusky violet wool, its oatmeal border and pinstripe, the latex back of its turned-up corner. */
export const RUG = 0x6c6482;
const RUG_BORDER = 0xa29784;
const RUG_STRIPE = 0x8a7cb4;
const RUG_BACK = 0xbdb39e;

function mark(
  b: ModelBuilder,
  w: number,
  d: number,
  color: number,
  x: number,
  z: number,
  y = 0.0012,
  turn = 0,
) {
  b.box(w, 0.002, d, color, { at: [x, y, z], rot: [0, turn, 0] }, 0);
}

/** How wide the oak boards are, and their seams' width and shade. */
const OAK_BOARD = 0.2;
const OAK_SEAM = 0.016;

/** Pale oak boards along x, five a tile, each a shade its own (±5%), the ends staggered, a faint grain. */
function oak(b: ModelBuilder, variant: number): void {
  b.box(1, 0.012, 1, tint(FLOOR_OAK, -0.12), { at: [0, -0.006, 0] }, 0);
  for (let k = 0; k < 5; k++) {
    const z = -0.5 + OAK_BOARD / 2 + k * OAK_BOARD;
    const d = OAK_BOARD - OAK_SEAM;
    const tone = (rnd(variant * 5 + k, 2) - 0.5) * 0.1;
    const next = (rnd(variant * 5 + k, 7) - 0.5) * 0.1;
    // Two boards in the row, their butt joint staggered, a seam between them.
    const cut = -0.4 + rnd(variant * 3 + k, 11) * 0.8;
    const left = cut + 0.5 - OAK_SEAM / 2;
    const right = 0.5 - cut - OAK_SEAM / 2;
    mark(b, left, d, tint(FLOOR_OAK, tone), -0.5 + left / 2, z, 0.0005);
    mark(b, right, d, tint(FLOOR_OAK, next), 0.5 - right / 2, z, 0.0005);
    // A faint grain line or two, a shade under the board.
    mark(
      b,
      0.3,
      0.006,
      tint(FLOOR_OAK, tone - 0.05),
      -0.2 + rnd(k, variant) * 0.4,
      z + 0.04,
      0.0011,
    );
    mark(
      b,
      0.22,
      0.006,
      tint(FLOOR_OAK, next - 0.04),
      0.12 + rnd(variant, k) * 0.2,
      z - 0.05,
      0.0011,
    );
  }
}

/** How much the M carpet's tiles step in shade, turned against not. */
const CARPET_STEP = 0.05;

/** Grey carpet tiles, four a tile, laid quarter-turned (±5%), each with MONOLITH's M. */
function carpet(b: ModelBuilder, variant: number, fresh = -1): void {
  b.box(1, 0.012, 1, tint(FLOOR_CARPET, -0.1), { at: [0, -0.006, 0] }, 0);
  for (const [qx, qz, q] of [
    [-0.25, -0.25, 0],
    [0.25, -0.25, 1],
    [-0.25, 0.25, 2],
    [0.25, 0.25, 3],
  ] as const) {
    const turned = q === 1 || q === 2;
    if (q !== fresh && fresh >= 0) {
      // One of YOTTA's first new tiles: violet-grey, no M, its pile still crisp.
      mark(b, 0.49, 0.49, NEW_TILE, qx, qz, 0.0005);
      for (let k = -0.18; k < 0.2; k += 0.09)
        mark(b, 0.46, 0.008, tint(NEW_TILE, -0.06), qx, qz + k, 0.0008);
      continue;
    }
    const shade = tint(FLOOR_CARPET, turned ? -CARPET_STEP : CARPET_STEP);
    mark(b, 0.49, 0.49, shade, qx, qz, 0.0005);
    for (let k = -0.18; k < 0.2; k += 0.12)
      if (turned) mark(b, 0.01, 0.46, tint(shade, -0.04), qx + k, qz, 0.0008);
      else mark(b, 0.46, 0.01, tint(shade, -0.04), qx, qz + k, 0.0008);
    // The M: two legs, and a V hung between their tops.
    const m = tint(shade, turned ? 0.09 : -0.09);
    for (const s of [-1, 1]) mark(b, 0.03, 0.16, m, qx + s * 0.075, qz, 0.0011);
    for (const s of [-1, 1]) mark(b, 0.028, 0.11, m, qx + s * 0.037, qz - 0.04, 0.0012, -s * 0.75);
  }
  if (variant === 2) mark(b, 0.012, 0.012, tint(FLOOR_CARPET, 0.1), 0.31, -0.12, 0.0016);
}

/** YOTTA's first new carpet tiles over MONOLITH's: violet-grey. */
const NEW_TILE = 0x6a6478;
/** MONOLITH's border inlay: black lacquer, a gilt line along its inner edge. */
const INLAY = 0x30333a;
const INLAY_GILT = 0x9c8350;
const INLAY_W = 0.28;
const INLAY_LINE = 0.03;
/** Where the gilt line runs, from the tile's edge. */
const INLAY_AT = INLAY_W - 0.06;

/**
 * MONOLITH's border inlay on this tile: a black lacquer band along every
 * edge to a wall or a station, a gilt line along its inner edge, mitred
 * where two meet; the band's corner turning round a wall's corner.
 */
function inlay(b: ModelBuilder, flags: number): void {
  const F = FLOOR_WEAR;
  const y = 0.0021;
  const n = (flags & F.borderN) !== 0;
  const s = (flags & F.borderS) !== 0;
  const w = (flags & F.borderW) !== 0;
  const e = (flags & F.borderE) !== 0;
  const line = 0.5 - INLAY_AT;
  // Along z (north, south): the band the tile's width, the gilt line stopping at a crossing band's line.
  for (const [on, sz] of [
    [n, -1],
    [s, 1],
  ] as const) {
    if (!on) continue;
    mark(b, 1, INLAY_W, INLAY, 0, sz * (0.5 - INLAY_W / 2), y);
    const x0 = w ? -line : -0.5;
    const x1 = e ? line : 0.5;
    mark(b, x1 - x0 + INLAY_LINE, INLAY_LINE, INLAY_GILT, (x0 + x1) / 2, sz * line, y + 0.0003);
  }
  for (const [on, sx] of [
    [w, -1],
    [e, 1],
  ] as const) {
    if (!on) continue;
    mark(b, INLAY_W, 1, INLAY, sx * (0.5 - INLAY_W / 2), 0, y + 0.0001);
    const z0 = n ? -line : -0.5;
    const z1 = s ? line : 0.5;
    mark(b, INLAY_LINE, z1 - z0 + INLAY_LINE, INLAY_GILT, sx * line, (z0 + z1) / 2, y + 0.0004);
  }
  // Round a wall's corner: the band's square in the tile's corner, its gilt line turning.
  for (const [c, sx, sz] of [
    [F.cornerNW, -1, -1],
    [F.cornerNE, 1, -1],
    [F.cornerSW, -1, 1],
    [F.cornerSE, 1, 1],
  ] as const) {
    if (!(flags & c)) continue;
    mark(b, INLAY_W, INLAY_W, INLAY, sx * (0.5 - INLAY_W / 2), sz * (0.5 - INLAY_W / 2), y);
    const len = 0.5 - line + INLAY_LINE / 2;
    mark(b, len, INLAY_LINE, INLAY_GILT, sx * (0.5 - len / 2), sz * line, y + 0.0003);
    mark(b, INLAY_LINE, len, INLAY_GILT, sx * line, sz * (0.5 - len / 2), y + 0.0004);
  }
}

/** The bridges' steel deck: chequer plate in panels, its ribs across the way you walk. */
function deck(b: ModelBuilder, variant: number): void {
  b.box(1, 0.012, 1, DECK, { at: [0, -0.006, 0] }, 0);
  mark(b, 0.006, 1, tint(DECK, -0.25), 0, 0, 0.0008);
  for (let z = -0.42; z < 0.45; z += 0.12)
    for (const x of [-0.25, 0.25])
      mark(b, 0.16, 0.014, tint(DECK, (variant - 1) * 0.02 + 0.08), x, z, 0.0012, 0.5);
}

/** The concrete nosing along an edge to the atrium (`dir` its outward step), a steel line on its lip. */
function nose(b: ModelBuilder, dx: number, dz: number): void {
  const along = dz !== 0;
  const w = 0.09;
  const at = 0.5 - w / 2;
  b.box(along ? 1 : w, 0.012, along ? w : 1, NOSING, { at: [dx * at, 0.002, dz * at] }, 0);
  b.box(
    along ? 1 : 0.012,
    0.006,
    along ? 0.012 : 1,
    STEEL,
    {
      at: [dx * 0.494, 0.008, dz * 0.494],
    },
    0,
  );
}

/**
 * YOTTA's rug on this tile: dusky violet wool, a wide oatmeal border along
 * its ends with a violet pinstripe in it, a pale diamond in each tile's
 * middle, a fringe at its short ends; its corner turned up where people
 * trip on it, the latex back showing.
 */
function rug(b: ModelBuilder, flags: number): void {
  const F = FLOOR_WEAR;
  const x0 = flags & F.rugW ? -0.4 : -0.5;
  const x1 = flags & F.rugE ? 0.4 : 0.5;
  const z0 = flags & F.rugN ? -0.36 : -0.5;
  const z1 = flags & F.rugS ? 0.36 : 0.5;
  const fold = (flags & F.rugFold) !== 0;
  const cx = flags & F.rugE ? x1 : x0;
  const cz = flags & F.rugS ? z1 : z0;
  b.box(x1 - x0, 0.01, z1 - z0, RUG, { at: [(x0 + x1) / 2, 0.004, (z0 + z1) / 2] }, 0);
  const band = 0.1;
  const y = 0.0095;
  const edges: [boolean, number, number, number, number][] = [
    [(flags & F.rugW) !== 0, band, z1 - z0, x0 + band / 2, (z0 + z1) / 2],
    [(flags & F.rugE) !== 0, band, z1 - z0, x1 - band / 2, (z0 + z1) / 2],
    [(flags & F.rugN) !== 0, x1 - x0, band, (x0 + x1) / 2, z0 + band / 2],
    [(flags & F.rugS) !== 0, x1 - x0, band, (x0 + x1) / 2, z1 - band / 2],
  ];
  for (const [on, w, d, x, z] of edges) {
    if (!on) continue;
    mark(b, w, d, RUG_BORDER, x, z, y);
    mark(b, w === band ? 0.014 : w, d === band ? 0.014 : d, RUG_STRIPE, x, z, y + 0.0004);
  }
  // A pale diamond in the middle, a darker one inside it.
  mark(b, 0.26, 0.26, tint(RUG, 0.18), (x0 + x1) / 2, (z0 + z1) / 2, y, Math.PI / 4);
  mark(b, 0.14, 0.14, tint(RUG, -0.12), (x0 + x1) / 2, (z0 + z1) / 2, y + 0.0004, Math.PI / 4);
  // The fringe at its short ends (west and east).
  for (const [on, x, s] of [
    [(flags & F.rugW) !== 0, x0, -1],
    [(flags & F.rugE) !== 0, x1, 1],
  ] as const) {
    if (!on) continue;
    for (let z = z0 + 0.04; z < z1 - 0.02; z += 0.05) {
      if (fold && Math.abs(z - cz) < 0.3 && x === cx) continue;
      mark(b, 0.05, 0.012, RUG_BORDER, x + s * 0.025, z, 0.004);
    }
  }
  if (fold) {
    // The floor where the corner lifted off it, and the corner itself folded back, its back up.
    const sx = Math.sign(cx);
    const sz = Math.sign(cz);
    mark(b, 0.34, 0.34, FLOOR_OAK, cx - sx * 0.1, cz - sz * 0.1, 0.0104, Math.PI / 4);
    mark(
      b,
      0.36,
      0.03,
      tint(FLOOR_OAK, -0.25),
      cx - sx * 0.2,
      cz - sz * 0.2,
      0.0106,
      (-sx * sz * Math.PI) / 4,
    );
    const f = framed(b, [cx - sx * 0.2, 0.012, cz - sz * 0.2], [0, Math.atan2(sx, sz), 0]);
    f.box(0.3, 0.012, 0.2, RUG_BACK, { at: [0, 0.05, 0.08], rot: [-0.7, Math.PI / 4, 0] }, 0.004);
  }
}

/** A clear chair mat before a keyboard, its castors' arcs scuffed into it. */
function chairMat(b: ModelBuilder, castor: boolean): void {
  b.box(0.82, 0.008, 0.66, tint(FLOOR_OAK, 0.12), { at: [0, 0.004, 0.02] }, 0.004);
  b.box(0.8, 0.002, 0.64, tint(FLOOR_OAK, 0.06), { at: [0, 0.0085, 0.02] }, 0);
  if (castor)
    for (const [r, a] of [
      [0.18, 0.3],
      [0.24, -0.4],
      [0.3, 0.9],
    ] as const)
      b.torus(
        r,
        0.005,
        tint(FLOOR_OAK, -0.14),
        { at: [0, 0.01, 0.06], rot: [Math.PI / 2, 0, a] },
        1.3,
      );
}

/** Sticky notes dropped by a wall, in a corner by variant. */
function notes(b: ModelBuilder, variant: number): void {
  const sx = variant === 1 ? 1 : -1;
  [0xd6c060, 0xd890a8, 0x84b4d0].forEach((c, k) => {
    mark(
      b,
      0.12,
      0.12,
      c,
      sx * (0.26 + k * 0.06),
      0.26 - k * 0.08,
      0.004 + k * 0.0004,
      k * 0.5 + variant,
    );
  });
}

/** The worn path in the carpet: lighter and warmer, flattened by years of feet. */
const WORN_PATH = 0x716f69;
const WORN_W = 0.6;

/**
 * The worn path on this tile: a band from the middle out of every side it
 * leaves by (`sides`: −x, +x, −z, +z), a softer margin and ragged scraps
 * along its edges, the carpet's tiles and Ms still faintly there under
 * it; where it ends (one side only), it frays out past the middle in tufts.
 */
function worn(
  b: ModelBuilder,
  sides: readonly [boolean, boolean, boolean, boolean],
  variant: number,
): void {
  const edge = tint(WORN_PATH, -0.1);
  const y = 0.0017;
  const h = WORN_W / 2;
  const dirs: [number, number][] = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];
  const arms = dirs.filter((_, k) => sides[k]);
  // The band as rectangles (x0, x1, z0, z1): the middle, then an arm to each side it leaves by.
  const rects: [number, number, number, number][] = [[-h, h, -h, h]];
  for (const [dx, dz] of arms)
    rects.push(
      dx !== 0
        ? [Math.min(0, dx * 0.5), Math.max(0, dx * 0.5), -h, h]
        : [-h, h, Math.min(0, dz * 0.5), Math.max(0, dz * 0.5)],
    );
  const rect = (r: readonly number[], grow: number, color: number, at: number) => {
    const [x0 = 0, x1 = 0, z0 = 0, z1 = 0] = r;
    const gx0 = x0 <= -0.5 ? x0 : x0 - grow;
    const gx1 = x1 >= 0.5 ? x1 : x1 + grow;
    const gz0 = z0 <= -0.5 ? z0 : z0 - grow;
    const gz1 = z1 >= 0.5 ? z1 : z1 + grow;
    mark(b, gx1 - gx0, gz1 - gz0, color, (gx0 + gx1) / 2, (gz0 + gz1) / 2, at);
  };
  for (const r of rects) rect(r, 0.04, edge, y);
  for (const r of rects) rect(r, 0, WORN_PATH, y + 0.0001);
  // The carpet's tiles and Ms, faint under the wear.
  for (const [qx, qz, q] of [
    [-0.25, -0.25, 0],
    [0.25, -0.25, 1],
    [-0.25, 0.25, 2],
    [0.25, 0.25, 3],
  ] as const) {
    const turned = q === 1 || q === 2;
    const tone = tint(WORN_PATH, turned ? -0.035 : 0.025);
    let covered = false;
    for (const [x0, x1, z0, z1] of rects) {
      const ix0 = Math.max(x0, qx - 0.245);
      const ix1 = Math.min(x1, qx + 0.245);
      const iz0 = Math.max(z0, qz - 0.245);
      const iz1 = Math.min(z1, qz + 0.245);
      if (ix1 > ix0 && iz1 > iz0) rect([ix0, ix1, iz0, iz1], 0, tone, y + 0.0002);
      if (qx - 0.1 >= x0 && qx + 0.1 <= x1 && qz - 0.1 >= z0 && qz + 0.1 <= z1) covered = true;
    }
    if (!covered) continue;
    const m = tint(tone, -0.07);
    for (const sx of [-1, 1]) mark(b, 0.03, 0.16, m, qx + sx * 0.075, qz, y + 0.0003);
    for (const sx of [-1, 1])
      mark(b, 0.028, 0.11, m, qx + sx * 0.037, qz - 0.04, y + 0.0003, -sx * 0.75);
  }
  // Ragged scraps along both edges of each arm.
  for (const [dx, dz] of arms) {
    const along = dx !== 0;
    for (let k = 0; k < 3; k++) {
      const u = (dx || dz) * (0.08 + k * 0.14 + rnd(variant + k, 3) * 0.04);
      const w = 0.05 + rnd(k, variant + 9) * 0.06;
      for (const side of [-1, 1]) {
        const off = side * (h + 0.05 + rnd(k + side, variant) * 0.04);
        if (along) mark(b, w, 0.035, edge, u, off, y + 0.0003);
        else mark(b, 0.035, w, edge, off, u, y + 0.0003);
      }
    }
  }
  if (arms.length === 1 && arms[0]) {
    // The end: tufts fraying out past the middle, the way the path came from.
    const [dx, dz] = arms[0];
    for (let k = 0; k < 5; k++) {
      const across = (k - 2) * 0.12 + (rnd(k, variant + 4) - 0.5) * 0.04;
      const reach = 0.06 + rnd(variant, k + 7) * 0.14;
      const at = -(h + reach / 2) + 0.02;
      const w = 0.07 + rnd(k + 3, variant) * 0.04;
      if (dx !== 0) mark(b, reach, w, k % 2 ? edge : WORN_PATH, dx * at, across, y + 0.0004);
      else mark(b, w, reach, k % 2 ? edge : WORN_PATH, across, dz * at, y + 0.0004);
    }
  }
}

/** The dents where one of MONOLITH's desks stood, and the carpet a shade darker where it shaded it. */
function dents(b: ModelBuilder, variant: number): void {
  const ox = (variant - 1) * 0.06;
  mark(b, 0.62, 0.42, tint(FLOOR_CARPET, -0.04), ox, 0, 0.0017);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      mark(b, 0.05, 0.05, tint(FLOOR_CARPET, -0.22), ox + sx * 0.28, sz * 0.18, 0.0019);
}

/** A MONOLITH lanyard dropped on the carpet: the black strap, the gilt clip, the badge. */
function lanyard(b: ModelBuilder, variant: number): void {
  const sx = variant === 2 ? 1 : -1;
  b.torus(
    0.12,
    0.008,
    BLACK_STEEL,
    { at: [sx * 0.22, 0.004, 0.18], rot: [Math.PI / 2, 0, 0.6] },
    Math.PI * 1.5,
  );
  mark(b, 0.03, 0.03, GILT, sx * 0.12, 0.27, 0.006);
  mark(b, 0.09, 0.12, 0x34363c, sx * 0.1, 0.36, 0.007, 0.3);
  mark(b, 0.06, 0.03, WHITE, sx * 0.1, 0.33, 0.0085, 0.3);
}

/** The west wing's front door: a concrete threshold, a steel strip, a dark mat with `yotta.` on it. */
function threshold(b: ModelBuilder): void {
  b.box(1, 0.012, 1, NOSING, { at: [0, -0.006, 0] }, 0);
  for (const z of [-0.47, 0.47]) b.box(1, 0.006, 0.04, STEEL, { at: [0, 0.003, z] }, 0);
  b.box(0.72, 0.01, 0.56, 0x55575e, { at: [0, 0.005, 0] }, 0.004);
  const t = framed(b, [0, 0.0105, 0], [-Math.PI / 2, 0, 0]);
  lower(t, 0, 0, 0, 0.022, 0x9f8ad0);
}

/**
 * A floor tile (`look` from `campusLook`): the wing's oak or carpet with
 * its placed wear, the bridges' deck, a travelator's pit, a threshold;
 * the nosings along any edge to the atrium.
 */
export function campusFloorModel(look: number): Model {
  const variant = look % VARIANTS;
  const wear = Math.floor(look / VARIANTS);
  const kind = wear - (wear % CAMPUS_KIND);
  const flags = wear % CAMPUS_KIND;
  const F = FLOOR_WEAR;
  const b = new ModelBuilder();
  if (kind === CAMPUS_FLOOR.travel) {
    b.box(1, 0.012, 1, PIT, { at: [0, -0.006, 0] }, 0);
    return b.build();
  }
  if (kind === CAMPUS_FLOOR.threshold) {
    threshold(b);
    return b.build();
  }
  if (kind === CAMPUS_FLOOR.deck) deck(b, variant);
  else if (kind === CAMPUS_FLOOR.carpet) {
    // YOTTA's new tiles leave one of MONOLITH's showing: one by a corner of the inlay, else by variant.
    const keep =
      flags & F.cornerNW
        ? 0
        : flags & F.cornerNE
          ? 1
          : flags & F.cornerSW
            ? 2
            : flags & F.cornerSE
              ? 3
              : variant;
    carpet(b, variant, flags & F.newTiles ? keep : -1);
    if (flags & WORN)
      worn(
        b,
        [
          (flags & F.wornW) !== 0,
          (flags & F.wornE) !== 0,
          (flags & F.wornN) !== 0,
          (flags & F.wornS) !== 0,
        ],
        variant,
      );
    if (flags & F.dents) dents(b, variant);
    if (flags & F.lanyard) lanyard(b, variant);
    if (flags & BORDER) inlay(b, flags);
  } else {
    oak(b, variant);
    if (flags & F.mat) chairMat(b, (flags & F.castor) !== 0);
    if (flags & F.rug) rug(b, flags);
    if (flags & F.notes) notes(b, variant);
  }
  if (flags & F.noseW) nose(b, -1, 0);
  if (flags & F.noseE) nose(b, 1, 0);
  if (flags & F.noseN) nose(b, 0, -1);
  if (flags & F.noseS) nose(b, 0, 1);
  return b.build();
}

// ---- The belts' end counters ----

/** The counter's smoked oak top: darker than every station top. */
export const COUNTER_TOP = 0x5e554b;

/**
 * Where a mail belt ends: MONOLITH's sorting table, black steel legs and
 * apron under a smoked oak top, a steel shelf under it with a grey tray of
 * envelopes, a small brass plate on the apron: MAIL.
 */
export function campusCounter(run: CounterRun): StationModel {
  const h = STATION_HEIGHT;
  const b = new ModelBuilder();
  const t = 0.05;
  const half = 0.43;
  const minus = run.minusEnd ? -half : -0.5;
  const plus = run.plusEnd ? half : 0.5;
  const w = plus - minus;
  const cx = (minus + plus) / 2;
  b.box(
    w + (run.minusEnd ? 0.04 : 0) + (run.plusEnd ? 0.04 : 0),
    t,
    0.9,
    COUNTER_TOP,
    { at: [cx, h - t / 2, 0] },
    0.014,
  );
  b.box(w + 0.04, 0.004, 0.84, tint(COUNTER_TOP, -0.12), { at: [cx, h - 0.004, 0] }, 0);
  b.box(w, 0.07, 0.82, BLACK_STEEL, { at: [cx, h - t - 0.035, 0] }, 0.008);
  const legs = [run.minusEnd ? minus + 0.03 : null, run.plusEnd ? plus - 0.03 : null].filter(
    (x): x is number => x !== null,
  );
  for (const x of legs)
    for (const z of [-0.38, 0.38])
      b.box(0.05, h - t - 0.07, 0.05, BLACK_STEEL, { at: [x, (h - t - 0.07) / 2, z] }, 0.006);
  b.box(w - 0.04, 0.02, 0.74, 0x3a3d42, { at: [cx, 0.12, 0] }, 0.004);
  // A grey tray of envelopes on the shelf.
  b.box(0.42, 0.08, 0.3, 0x6c7178, { at: [cx - 0.08, 0.17, 0.12] }, 0.01);
  for (let k = 0; k < 4; k++)
    b.box(
      0.36,
      0.012,
      0.24,
      k % 2 ? PAPER : 0xe2d6b6,
      { at: [cx - 0.08, 0.2 + k * 0.012, 0.12], rot: [0, (k - 1.5) * 0.06, 0] },
      0,
    );
  b.box(0.18, 0.06, 0.004, GILT, { at: [cx, h - t - 0.035, 0.412] }, 0);
  text(b, 'MAIL', cx, h - t - 0.035, 0.415, 0.0085, INK);
  return { base: b.build(), hero: null, heroAt: [0, 0] };
}

// ---- What hangs on the faces ----

/** A paper sheet on the face, its two top corners taped or pinned in `pin`. */
function sheet(
  b: ModelBuilder,
  x: number,
  y: number,
  w: number,
  h: number,
  color = PAPER,
  turn = 0,
  pin = 0xd8d6c8,
): void {
  b.box(w, h, 0.004, color, { at: [x, y, FACE + 0.002], rot: [0, 0, turn] }, 0);
  for (const sx of [-1, 1])
    b.box(
      0.03,
      0.03,
      0.004,
      pin,
      { at: [x + sx * (w / 2 - 0.03), y + h / 2 - 0.03, FACE + 0.006] },
      0,
    );
}

/** A frame (`frame` color, `w` × `h`, at `cy`) with its ground; returns the ground's face depth. */
function frame(
  b: ModelBuilder,
  w: number,
  h: number,
  cy: number,
  color: number,
  ground: number,
  depth = 0.03,
): number {
  b.box(w, h, depth, color, { at: [0, cy, FACE + depth / 2] }, 0.006);
  b.box(w - 0.07, h - 0.07, 0.004, ground, { at: [0, cy, FACE + depth + 0.001] }, 0);
  return FACE + depth + 0.003;
}

/** MONOLITH's M logo, from four bars, `s` wide, centred on (x, y) at depth z. */
function monolithM(
  b: ModelBuilder,
  x: number,
  y: number,
  z: number,
  s: number,
  color: number,
): void {
  const bar = s * 0.2;
  const h = s * 0.8;
  for (const sx of [-1, 1]) {
    b.box(bar, h, 0.01, color, { at: [x + sx * (s / 2 - bar / 2), y, z] }, 0);
    b.box(
      bar,
      h * 0.62,
      0.01,
      color,
      { at: [x + sx * s * 0.17, y + h * 0.12, z], rot: [0, 0, sx * 0.55] },
      0,
    );
  }
}

/** A violet `yotta.` sticker slapped on (a disc, white letters), turned a little. */
function sticker(b: ModelBuilder, x: number, y: number, z: number, r: number, turn = 0.2): void {
  b.cylinder(r, r, 0.006, YOTTA_VIOLET, { at: [x, y, z + 0.003], rot: [Math.PI / 2, turn, 0] }, 20);
  const t = framed(b, [x, y, z + 0.007], [0, 0, turn]);
  lower(t, 0, 0, 0, (r * 1.6) / 23, WHITE);
}

/** A bold arrow (`dir` −1 left, 1 right) from boxes, its middle at (x, y), `s` long. */
function arrow(
  b: ModelBuilder,
  x: number,
  y: number,
  z: number,
  s: number,
  dir: number,
  color: number,
  glow = false,
): void {
  const add = (
    w: number,
    h: number,
    at: [number, number, number],
    rot: [number, number, number],
  ) => {
    if (glow) b.add(new THREE.BoxGeometry(w, h, 0.004), color, { at, rot }, 'glow');
    else b.box(w, h, 0.004, color, { at, rot }, 0);
  };
  add(s * 0.7, s * 0.16, [x - dir * s * 0.12, y, z], [0, 0, 0]);
  for (const sy of [-1, 1])
    add(s * 0.42, s * 0.16, [x + dir * s * 0.18, y + sy * s * 0.12, z], [0, 0, dir * sy * -0.75]);
}

function yottaPoster(): Model {
  const b = new ModelBuilder();
  const cy = 0.6;
  b.box(0.8, 0.8, 0.012, YOTTA_VIOLET, { at: [0, cy, FACE + 0.006] }, 0.004);
  const f = FACE + 0.013;
  lower(b, 0, cy + 0.07, f, 0.031, WHITE);
  b.box(0.56, 0.018, 0.002, 0xd8c8f4, { at: [0, cy - 0.14, f] }, 0);
  text(b, 'NOW HOME', 0, cy - 0.24, f, 0.016, 0xd8c8f4);
  // Pinned at its corners with oak clips.
  for (const sx of [-1, 1])
    b.box(0.06, 0.04, 0.02, OAK, { at: [sx * 0.34, cy + 0.38, FACE + 0.02] }, 0.006);
  return b.build();
}

/** The garage photo's picture on a face at depth `p`, centred at height `cy`: the house, the door, Mom's wagon, the founders. */
function garagePicture(b: ModelBuilder, cy: number, p: number): void {
  // The sky, the house's beige wall, the roll-up door, Mom's wagon on the drive, the bush.
  b.box(0.58, 0.4, 0.002, 0x9cc4e0, { at: [0, cy + 0.02, p] }, 0);
  b.box(0.58, 0.2, 0.002, 0xd8c8a4, { at: [0, cy - 0.02, p + 0.001] }, 0);
  b.box(0.62, 0.06, 0.002, 0x7a5a48, { at: [0, cy + 0.1, p + 0.002], rot: [0, 0, 0] }, 0);
  b.box(0.26, 0.17, 0.002, 0xb8bcc0, { at: [-0.1, cy - 0.035, p + 0.002] }, 0);
  for (let k = 0; k < 5; k++)
    b.box(0.26, 0.006, 0.002, 0x8a9096, { at: [-0.1, cy - 0.1 + k * 0.034, p + 0.003] }, 0);
  b.box(0.58, 0.06, 0.002, 0x8a8a84, { at: [0, cy - 0.15, p + 0.001] }, 0);
  b.box(0.2, 0.08, 0.002, MOM_RED, { at: [0.15, cy - 0.12, p + 0.003] }, 0);
  b.box(0.12, 0.04, 0.002, 0x6a7a88, { at: [0.15, cy - 0.07, p + 0.003] }, 0);
  for (const wx of [0.09, 0.21])
    b.box(0.04, 0.04, 0.002, INK, { at: [wx, cy - 0.165, p + 0.004] }, 0);
  b.box(0.1, 0.08, 0.002, 0x5a8a4a, { at: [0.25, cy - 0.05, p + 0.002] }, 0);
  // The two founders, tiny.
  for (const [x, c] of [
    [0.02, YOTTA_VIOLET],
    [0.06, 0xc06a3a],
  ] as const) {
    b.box(0.025, 0.06, 0.002, c, { at: [x, cy - 0.1, p + 0.004] }, 0);
    b.box(0.02, 0.02, 0.002, 0xd8a888, { at: [x, cy - 0.06, p + 0.004] }, 0);
  }
}

/**
 * YOTTA's sprint board, the first on the campus: a whiteboard in an
 * aluminium frame, SPRINT 1 across its top, sticky notes in three columns
 * (most already done), the marker tray under it.
 */
function sprintBoard(): Model {
  const b = new ModelBuilder();
  const cy = 0.66;
  b.box(0.86, 0.58, 0.03, 0xb4b8bc, { at: [0, cy, FACE + 0.015] }, 0.006);
  const f = FACE + 0.031;
  b.box(0.8, 0.52, 0.004, 0xf2f2ee, { at: [0, cy, f] }, 0);
  text(b, 'SPRINT 1', -0.16, cy + 0.2, f + 0.003, 0.011, INK);
  b.box(0.16, 0.05, 0.003, YOTTA_VIOLET, { at: [0.26, cy + 0.2, f + 0.003], rot: [0, 0, 0.06] }, 0);
  for (const x of [-0.13, 0.13])
    b.box(0.006, 0.38, 0.002, 0x7a7e86, { at: [x, cy - 0.05, f + 0.003] }, 0);
  const colors = [0xd6c060, 0xd890a8, 0x84b4d0, 0xa8d08a];
  // Two to do, two doing, five done.
  for (const [col, n] of [
    [-1, 2],
    [0, 2],
    [1, 5],
  ] as const)
    for (let k = 0; k < n; k++) {
      const x = col * 0.26 + ((k % 2) - 0.5) * 0.11;
      const y = cy + 0.08 - Math.floor(k / 2) * 0.12;
      const c = colors[(k + col + 3) % colors.length] ?? PAPER;
      b.box(
        0.09,
        0.09,
        0.003,
        c,
        { at: [x, y, f + 0.004], rot: [0, 0, (rnd(k, col + 5) - 0.5) * 0.3] },
        0,
      );
    }
  b.box(0.5, 0.03, 0.05, 0xb4b8bc, { at: [0, cy - 0.3, FACE + 0.025] }, 0.006);
  for (const [x, c] of [
    [-0.12, INK],
    [0.0, 0x3a6ac0],
    [0.1, YOTTA_VIOLET],
  ] as const)
    b.box(0.12, 0.022, 0.022, c, { at: [x, cy - 0.27, FACE + 0.035] }, 0.006);
  return b.build();
}

function roadmap(): Model {
  const b = new ModelBuilder();
  const cy = 0.62;
  sheet(b, 0, cy, 0.86, 0.66, 0xc9b48a, 0.015, YOTTA_VIOLET);
  const f = FACE + 0.005;
  text(b, 'ROADMAP', -0.18, cy + 0.24, f, 0.016, INK);
  text(b, 'V0.1', 0.3, cy + 0.24, f, 0.01, 0x8a3a30);
  // A marker line rising left to right through the milestones; every one ticked, the last a star.
  const pts: [number, number][] = [
    [-0.32, -0.2],
    [-0.16, -0.12],
    [0, -0.06],
    [0.14, 0.04],
    [0.3, 0.12],
  ];
  pts.forEach(([x, y], k) => {
    const next = pts[k + 1];
    if (next) {
      const [nx, ny] = next;
      b.box(
        Math.hypot(nx - x, ny - y),
        0.014,
        0.002,
        INK,
        { at: [(x + nx) / 2, cy + (y + ny) / 2, f], rot: [0, 0, Math.atan2(ny - y, nx - x)] },
        0,
      );
    }
    if (k < pts.length - 1) {
      b.cylinder(
        0.035,
        0.035,
        0.004,
        0xe8e2d0,
        { at: [x, cy + y, f + 0.002], rot: [Math.PI / 2, 0, 0] },
        14,
      );
      // The tick, in green marker.
      b.box(
        0.03,
        0.01,
        0.002,
        0x3a8a4a,
        { at: [x - 0.01, cy + y - 0.008, f + 0.005], rot: [0, 0, -0.8] },
        0,
      );
      b.box(
        0.05,
        0.01,
        0.002,
        0x3a8a4a,
        { at: [x + 0.012, cy + y + 0.004, f + 0.005], rot: [0, 0, 0.9] },
        0,
      );
    } else {
      for (let r = 0; r < 5; r++)
        b.box(
          0.035,
          0.1,
          0.002,
          YOTTA_VIOLET,
          { at: [x, cy + y, f + 0.003], rot: [0, 0, (r * Math.PI * 2) / 5] },
          0,
        );
    }
  });
  // Sticky notes on the way, one on the last stop.
  b.box(0.12, 0.1, 0.003, 0xd6c060, { at: [-0.28, cy + 0.02, f + 0.003], rot: [0, 0, -0.1] }, 0);
  b.box(0.12, 0.1, 0.003, 0xd890a8, { at: [0.3, cy - 0.06, f + 0.003], rot: [0, 0, 0.12] }, 0);
  return b.build();
}

function teamPhotos(): Model {
  const b = new ModelBuilder();
  const cy = 0.86;
  b.box(0.86, 0.32, 0.02, 0xb08a5a, { at: [0, cy, FACE + 0.01] }, 0.006);
  const f = FACE + 0.021;
  const photos = [0x6a9ac8, 0xc88a6a, YOTTA_VIOLET, 0x6aa87a, 0xc8b05a, 0x8a7ac0];
  photos.forEach((c, k) => {
    const x = -0.33 + k * 0.13;
    const y = cy + (k % 2 ? -0.03 : 0.03);
    const t = (rnd(k, 4) - 0.5) * 0.35;
    b.box(0.11, 0.13, 0.003, WHITE, { at: [x, y, f], rot: [0, 0, t] }, 0);
    b.box(0.09, 0.08, 0.002, c, { at: [x, y + 0.015, f + 0.002], rot: [0, 0, t] }, 0);
  });
  b.box(0.3, 0.06, 0.004, YOTTA_VIOLET, { at: [0, cy + 0.13, f + 0.004], rot: [0, 0, -0.04] }, 0);
  text(b, 'TEAM', 0, cy + 0.13, f + 0.007, 0.009, WHITE);
  return b.build();
}

function releasesSign(): Model {
  const b = new ModelBuilder();
  const cy = 0.88;
  b.box(0.86, 0.3, 0.03, BLACK_STEEL, { at: [0, cy, FACE + 0.015] }, 0.006);
  const f = FACE + 0.031;
  arrow(b, -0.3, cy, f, 0.18, -1, 0x6ef08a, true);
  text(b, 'RELEASES', 0.08, cy + 0.02, f, 0.018, WHITE);
  b.box(0.5, 0.012, 0.002, 0x6ef08a, { at: [0.08, cy - 0.08, f] }, 0);
  return b.build();
}

function oldBrandSign(): Model {
  const b = new ModelBuilder();
  const cy = 0.86;
  b.box(0.8, 0.32, 0.02, 0x47705a, { at: [0, cy, FACE + 0.01] }, 0.006);
  const f = FACE + 0.021;
  text(b, 'OLD BRAND', 0, cy + 0.05, f, 0.018, WHITE);
  // A down arrow: into the chute.
  b.box(0.05, 0.08, 0.004, WHITE, { at: [0, cy - 0.06, f] }, 0);
  for (const s of [-1, 1])
    b.box(0.08, 0.035, 0.004, WHITE, { at: [s * 0.025, cy - 0.1, f], rot: [0, 0, s * 0.7] }, 0);
  for (const sx of [-1, 1])
    b.cylinder(
      0.012,
      0.012,
      0.01,
      STEEL,
      { at: [sx * 0.35, cy + 0.12, f], rot: [Math.PI / 2, 0, 0] },
      8,
    );
  return b.build();
}

/** MONOLITH's black belt sign: its M (under a `yotta.` sticker), INTERNAL MAIL and the belt's way. */
function mailSign(dir: number): Model {
  const b = new ModelBuilder();
  const cy = 0.88;
  b.box(0.9, 0.3, 0.03, LACQUER, { at: [0, cy, FACE + 0.015] }, 0.006);
  const f = FACE + 0.031;
  b.box(0.2, 0.2, 0.003, 0x3a3c42, { at: [-0.32, cy, f] }, 0);
  monolithM(b, -0.32, cy, f + 0.002, 0.14, 0xd6d6d6);
  sticker(b, -0.3, cy - 0.02, f + 0.008, 0.09, 0.3);
  text(b, 'INTERNAL', 0.08, cy + 0.06, f, 0.014, WHITE);
  text(b, 'MAIL', 0.0, cy - 0.05, f, 0.014, WHITE);
  arrow(b, 0.27, cy - 0.05, f, 0.16, dir, GILT);
  return b.build();
}

function wayfinding(): Model {
  const b = new ModelBuilder();
  const cy = 0.72;
  b.box(0.76, 0.42, 0.03, LACQUER, { at: [0, cy, FACE + 0.015] }, 0.006);
  const f = FACE + 0.031;
  text(b, 'BLDG E', -0.08, cy + 0.08, f, 0.022, WHITE);
  arrow(b, 0.24, cy + 0.08, f, 0.16, 1, WHITE);
  text(b, 'TESTS & DEPLOY', 0, cy - 0.07, f, 0.0095, 0xc8c8c4);
  b.box(0.66, 0.01, 0.002, GILT, { at: [0, cy - 0.15, f] }, 0);
  sticker(b, 0.27, cy - 0.12, f + 0.002, 0.075, -0.25);
  return b.build();
}

function monolithLogo(): Model {
  const b = new ModelBuilder();
  const cy = 0.86;
  monolithM(b, 0, cy, FACE + 0.03, 0.44, 0xb4b8bc);
  // The stand-offs it hangs on.
  for (const sx of [-0.19, 0.19])
    b.cylinder(
      0.015,
      0.015,
      0.03,
      STEEL,
      { at: [sx, cy, FACE + 0.015], rot: [Math.PI / 2, 0, 0] },
      8,
    );
  // A violet `yotta.` sticker slapped over it, askew.
  sticker(b, 0.04, cy - 0.02, FACE + 0.04, 0.2, -0.18);
  return b.build();
}

/** A gilt-framed MONOLITH value: `lines` in gold on black. */
function value(lines: readonly [string, number][], cy = 0.66): Model {
  const b = new ModelBuilder();
  const f = frame(b, 0.7, 0.56, cy, GILT, 0x1c1d21, 0.034);
  b.box(0.58, 0.44, 0.004, 0x2a2b30, { at: [0, cy, f - 0.001] }, 0);
  let y = cy + 0.08;
  for (const [t, px] of lines) {
    text(b, t, 0, y, f + 0.002, px, 0xd8bc78);
    y -= px * 7;
  }
  b.box(0.3, 0.008, 0.002, GILT, { at: [0, cy - 0.17, f + 0.002] }, 0);
  monolithM(b, 0, cy - 0.21, f + 0.002, 0.05, GILT);
  return b.build();
}

function ghostFrames(): Model {
  const b = new ModelBuilder();
  // Paler squares on the lacquer where MONOLITH's pictures hung, their nails left in.
  for (const [x, y, w, h] of [
    [-0.2, 0.74, 0.34, 0.44],
    [0.22, 0.82, 0.24, 0.28],
    [0.2, 0.46, 0.24, 0.18],
  ] as const) {
    b.box(w, h, 0.002, tint(LACQUER, 0.2), { at: [x, y, FACE + 0.018] }, 0);
    b.cylinder(
      0.008,
      0.008,
      0.02,
      STEEL,
      { at: [x, y + h / 2 + 0.03, FACE + 0.026], rot: [Math.PI / 2, 0, 0] },
      6,
    );
  }
  return b.build();
}

function employeeMonth(): Model {
  const b = new ModelBuilder();
  const cy = 0.84;
  // An empty gilt frame, a paler square where the photo was, the plate under it.
  b.box(0.5, 0.36, 0.03, GILT, { at: [0, cy, FACE + 0.015] }, 0.006);
  b.box(0.42, 0.28, 0.004, 0x8e8c86, { at: [0, cy, FACE + 0.031] }, 0);
  b.box(0.32, 0.2, 0.002, 0xa8a69e, { at: [0, cy, FACE + 0.034] }, 0);
  b.box(0.44, 0.07, 0.008, GILT, { at: [0, cy - 0.25, FACE + 0.004] }, 0);
  text(b, 'EMPLOYEE OF', 0, cy - 0.235, FACE + 0.009, 0.006, INK);
  text(b, 'THE MONTH', 0, cy - 0.265, FACE + 0.009, 0.006, INK);
  // A sticky note on the glass: GONE.
  b.box(0.12, 0.1, 0.003, 0xd6c060, { at: [0.1, cy + 0.04, FACE + 0.036], rot: [0, 0, 0.15] }, 0);
  text(b, 'GONE', 0.1, cy + 0.04, FACE + 0.039, 0.006, INK);
  return b.build();
}

function breakGlass(): Model {
  const b = new ModelBuilder();
  const cy = 0.7;
  b.box(0.42, 0.5, 0.06, RED, { at: [0, cy, FACE + 0.03] }, 0.01);
  const f = FACE + 0.061;
  b.box(0.34, 0.12, 0.003, WHITE, { at: [0, cy + 0.16, f] }, 0);
  text(b, 'IN CASE OF', 0, cy + 0.185, f + 0.002, 0.0065, INK);
  text(b, 'SYNERGY', 0, cy + 0.14, f + 0.002, 0.0075, RED);
  // Behind the glass: a MONOLITH lanyard and badge.
  b.box(0.34, 0.26, 0.003, 0x3a3c42, { at: [0, cy - 0.06, f] }, 0);
  b.torus(0.08, 0.008, BLACK_STEEL, { at: [0, cy - 0.01, f + 0.004] }, Math.PI);
  b.box(0.1, 0.12, 0.004, WHITE, { at: [0, cy - 0.12, f + 0.004] }, 0);
  monolithM(b, 0, cy - 0.11, f + 0.008, 0.05, BLACK_STEEL);
  b.pane(0.34, 0.26, 0.004, 0xd6f0fa, { at: [0, cy - 0.06, f + 0.012] });
  text(b, 'BREAK GLASS', 0, cy - 0.215, f + 0.004, 0.0075, WHITE);
  return b.build();
}

/** Every face model, by its name in the plan. */
export const CAMPUS_ART_MODELS: Readonly<Record<CampusArt, () => Model>> = {
  yottaPoster,
  roadmap,
  sprintBoard,
  teamPhotos,
  releasesSign,
  oldBrandSign,
  mailEast: () => mailSign(1),
  mailWest: () => mailSign(-1),
  wayfinding,
  monolithLogo,
  thinkMonolithic: () =>
    value([
      ['THINK', 0.02],
      ['MONOLITHIC', 0.0115],
    ]),
  synergyVerb: () =>
    value([
      ['SYNERGY', 0.016],
      ['IS A VERB', 0.0125],
    ]),
  ghostFrames,
  employeeMonth,
  breakGlass,
};

// ---- The corner piers ----

/** MONOLITH's trophy cabinet's lacquer (a shade off the panels'), its gold. */
const CABINET = 0x26292f;
const GOLD = 0xc8a45a;

/** A gilt cup on a dark plinth, `s` its size, standing at (x, y) a depth z out. */
function cup(b: ModelBuilder, x: number, y: number, z: number, s: number): void {
  b.cylinder(0.04 * s, 0.05 * s, 0.03 * s, 0x3a3226, { at: [x, y + 0.015 * s, z] }, 12);
  b.cylinder(0.012 * s, 0.012 * s, 0.06 * s, GILT, { at: [x, y + 0.06 * s, z] }, 8);
  b.cylinder(0.06 * s, 0.03 * s, 0.08 * s, GOLD, { at: [x, y + 0.13 * s, z] }, 14);
  for (const sx of [-1, 1])
    b.torus(0.025 * s, 0.006 * s, GOLD, { at: [x + sx * 0.065 * s, y + 0.14 * s, z] });
}

/**
 * MONOLITH's trophy cabinet along a corner pier's room face, `span` tiles
 * long (built facing +z, its back on the face): black lacquer with a gilt
 * line round its front, a glass front, three gilt-lipped shelves of cups,
 * crystal obelisks and plaques, one spot empty (a paler square where it
 * stood), MONOLITH across the top rail, a `yotta.` sticker on the glass.
 */
function trophyWall(span: number): Model {
  const b = new ModelBuilder();
  const w = span - 0.34;
  const y0 = 0.16;
  const y1 = 1.0;
  const d = 0.13;
  const t = 0.04;
  const z = FACE + d / 2;
  const front = FACE + d;
  b.box(w, y1 - y0 - 2 * t, 0.02, 0x3a3c44, { at: [0, (y0 + y1) / 2, FACE + 0.01] }, 0);
  for (const y of [y0 + t / 2, y1 - t / 2]) b.box(w, t, d, CABINET, { at: [0, y, z] }, 0.006);
  for (const sx of [-1, 1])
    b.box(t, y1 - y0, d, CABINET, { at: [sx * (w / 2 - t / 2), (y0 + y1) / 2, z] }, 0.006);
  // The gilt line round its front, MONOLITH on the top rail.
  for (const y of [y0 + t - 0.006, y1 - t + 0.006])
    b.box(w - 2 * t + 0.012, 0.01, 0.006, GILT, { at: [0, y, front] }, 0);
  for (const sx of [-1, 1])
    b.box(
      0.01,
      y1 - y0 - 2 * t + 0.012,
      0.006,
      GILT,
      { at: [sx * (w / 2 - t), (y0 + y1) / 2, front] },
      0,
    );
  monolithM(b, -w / 2 + 0.1, y1 - t / 2, front + 0.003, 0.05, GILT);
  // Three gilt shelves, their cups and awards.
  const inner = y1 - y0 - 2 * t;
  const shelves = [0.04, 0.37, 0.7].map((f) => y0 + t + f * inner);
  const zs = FACE + 0.06;
  shelves.forEach((y, k) => {
    // A smoked-glass shelf, its gilt lip to the front.
    b.box(w - 2 * t, 0.012, d - 0.03, 0x3e4048, { at: [0, y, zs] }, 0.002);
    b.box(w - 2 * t, 0.016, 0.012, GILT, { at: [0, y, FACE + d - 0.022] }, 0);
    const n = Math.max(3, Math.floor((w - 0.1) / 0.22));
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + t + 0.1 + (i * (w - 2 * t - 0.2)) / (n - 1);
      const pick = (i + k * 2) % 5;
      if (k === 1 && i === n - 2) {
        // The empty spot: a paler square on the back where it stood.
        b.box(0.12, 0.16, 0.002, 0x5a5c64, { at: [x, y + 0.1, FACE + 0.021] }, 0);
        continue;
      }
      if (pick === 3) {
        b.box(0.07, 0.17, 0.04, 0xb8d4e0, { at: [x, y + 0.09, zs], rot: [0, 0.3, 0] }, 0.01);
        b.box(0.09, 0.025, 0.05, CABINET, { at: [x, y + 0.012, zs] }, 0.004);
      } else if (pick === 1) {
        b.box(
          0.14,
          0.12,
          0.018,
          0x4a3a2a,
          { at: [x, y + 0.07, FACE + 0.035], rot: [0.12, 0, 0] },
          0.006,
        );
        b.box(0.1, 0.07, 0.004, GILT, { at: [x, y + 0.07, FACE + 0.046], rot: [0.12, 0, 0] }, 0);
      } else cup(b, x, y + 0.007, zs, pick === 0 ? 1.25 : 0.95);
    }
  });
  b.pane(w - 2 * t, inner, 0.006, 0xd6f0fa, { at: [0, (y0 + y1) / 2, front - 0.004] });
  sticker(b, w / 2 - t - 0.1, y1 - t - 0.1, front, 0.06, 0.3);
  return b.build();
}

/**
 * The garage photo in YOTTA's steel display case on a front corner pier's
 * outer face: a violet header with `yotta.`, the photo, a gilt plate
 * (WHERE IT STARTED), a glass front.
 */
function garageCase(): Model {
  const b = new ModelBuilder();
  const cy = 0.64;
  b.box(0.84, 0.8, 0.05, BLACK_STEEL, { at: [0, cy, FACE + 0.025] }, 0.008);
  const f = FACE + 0.051;
  b.box(0.76, 0.72, 0.004, 0xe8e4da, { at: [0, cy, f] }, 0);
  b.box(0.76, 0.12, 0.003, YOTTA_VIOLET, { at: [0, cy + 0.3, f + 0.002] }, 0);
  lower(b, 0, cy + 0.3, f + 0.005, 0.012, WHITE);
  garagePicture(b, cy + 0.02, f + 0.003);
  b.box(0.36, 0.06, 0.006, GILT, { at: [0, cy - 0.29, f + 0.003] }, 0);
  text(b, 'WHERE IT STARTED', 0, cy - 0.29, f + 0.007, 0.0055, INK);
  b.pane(0.78, 0.74, 0.006, 0xd6f0fa, { at: [0, cy, f + 0.012] });
  return b.build();
}

/** The corner piers' pieces, by their name in the plan (`span` the pier's length in tiles). */
export const CAMPUS_PIER_MODELS: Readonly<Record<CampusPier['art'], (span: number) => Model>> = {
  trophyWall,
  garageCase: () => garageCase(),
};

// ---- The story at the doors ----

/** How deep behind the wall line the doors' pieces reach (the World track keeps clear). */
export const DOOR_DEPTH = 0.3;

/**
 * The mail room's hatch behind the inbox (its origin at the inbox run's
 * middle, built facing the room, behind the stations: z ≤ −0.5): the back
 * wall's concrete carried across behind the inbox, a hatch in it framed in
 * black steel, a rubber strip curtain (one strip pushed aside by a parcel
 * coming through on MONOLITH's old belt), MONOLITH's MAIL ROOM sign over
 * it with a `yotta.` sticker on the M.
 */
export function hatchModel(span: number): Model {
  const b = new ModelBuilder();
  const w = span;
  const z0 = -0.5;
  const d = DOOR_DEPTH;
  const zc = z0 - d / 2;
  const sill = 0.42;
  const head = 0.86;
  const cope = 0.05;
  // The sill and the lintel, concrete, and the hatch's back (dark: the mail room inside).
  b.box(w, sill, d, CONCRETE, { at: [0, sill / 2, zc] }, 0);
  b.box(w, H - cope - head, d, CONCRETE, { at: [0, (head + H - cope) / 2, zc] }, 0);
  b.box(w, head - sill, 0.04, 0x1d1f23, { at: [0, (sill + head) / 2, z0 - d + 0.02] }, 0);
  b.box(w + 0.04, cope, d + 0.04, COPING, { at: [0, H - cope / 2, zc] }, 0.006);
  b.box(w + 0.046, 0.008, d + 0.046, COPING_LIP, { at: [0, H - cope - 0.002, zc] }, 0);
  boards(b, 'z', z0 + 0.001, w, head, H - cope, 1);
  boards(b, 'z', z0 + 0.001, w, 0.04, sill, 0);
  b.box(w + 0.006, 0.04, d, BLACK_STEEL, { at: [0, 0.02, zc] }, 0);
  // The black steel frame round the hatch.
  for (const s of [-1, 1])
    b.box(
      0.05,
      head - sill + 0.05,
      0.05,
      BLACK_STEEL,
      { at: [s * (w / 2 - 0.025), (sill + head) / 2, z0 - 0.02] },
      0.006,
    );
  b.box(w, 0.05, 0.05, BLACK_STEEL, { at: [0, head, z0 - 0.02] }, 0.006);
  // MONOLITH's old belt coming out: side rails, the dark belt, rollers showing at its end.
  const by = 0.5;
  for (const s of [-1, 1]) b.box(0.04, 0.08, d, 0x55595f, { at: [s * (w * 0.4), by, zc] }, 0.006);
  b.box(w * 0.8 - 0.04, 0.03, d, 0x2e3034, { at: [0, by + 0.02, zc] }, 0);
  b.cylinder(
    0.03,
    0.03,
    w * 0.8 - 0.05,
    STEEL,
    { at: [0, by + 0.01, z0 - 0.02], rot: [0, 0, Math.PI / 2] },
    12,
  );
  // The strip curtain: rubber strips hanging from the head, one pushed aside.
  const strips = Math.round((w - 0.12) / 0.09);
  for (let k = 0; k < strips; k++) {
    const x = -w / 2 + 0.1 + k * ((w - 0.2) / (strips - 1));
    const pushed = k === Math.floor(strips * 0.6) || k === Math.floor(strips * 0.6) + 1;
    const len = head - sill - 0.07 - (pushed ? 0.06 : (rnd(k, 3) - 0.5) * 0.03);
    b.box(
      0.075,
      len,
      0.008,
      tint(0x4a4f56, (k % 2) * 0.06),
      {
        at: [x + (pushed ? 0.03 : 0), head - 0.025 - len / 2, z0 - 0.06 - (pushed ? 0.05 : 0)],
        rot: [pushed ? -0.35 : 0, 0, pushed ? 0.12 : 0],
      },
      0,
    );
  }
  // A parcel nosing through the curtain on the belt.
  const px = w * 0.1;
  b.box(0.22, 0.14, 0.2, 0xa9865a, { at: [px, by + 0.105, z0 - 0.12] }, 0.012);
  b.box(0.226, 0.004, 0.05, 0xb89a68, { at: [px, by + 0.176, z0 - 0.12] }, 0);
  b.box(0.1, 0.06, 0.003, PAPER, { at: [px + 0.03, by + 0.11, z0 - 0.018] }, 0);
  // MAIL ROOM on the lintel: MONOLITH's black sign, its M under a violet sticker.
  const sy = 1.0;
  const sw = Math.min(w * 0.6, 1.1);
  b.box(sw, 0.16, 0.025, LACQUER, { at: [0, sy, z0 + 0.0125] }, 0.006);
  const f = z0 + 0.026;
  text(b, 'MAIL ROOM', 0.06, sy, f, 0.016, WHITE);
  b.box(0.12, 0.12, 0.003, 0x3a3c42, { at: [-sw / 2 + 0.1, sy, f] }, 0);
  monolithM(b, -sw / 2 + 0.1, sy, f + 0.002, 0.09, 0xd6d6d6);
  sticker(b, -sw / 2 + 0.11, sy - 0.01, f + 0.008, 0.06, 0.35);
  return b.build();
}

/** How high the dock's portal stands: under the side wall's full height, the side there being low. */
export const DOCK_H = 0.98;

/**
 * A frame whose +z faces the camera, for a piece built facing the room and
 * turned to its wall by `yaw`; at `at` in the piece's own space.
 */
function toCamera(b: ModelBuilder, at: [number, number, number], yaw: number): ModelBuilder {
  return framed(b, at, [0, -yaw, 0]);
}

/** The piece's own direction that ends up toward the camera (world +z) once turned by `yaw`. */
function cameraward(yaw: number): [number, number] {
  return [-Math.sin(yaw), Math.cos(yaw)];
}

/**
 * The release dock behind the ship (its origin at the ship run's middle,
 * built facing the room with the outside at −z, turned to its wall by
 * `yaw`): a concrete portal in the wall's line under its coping, the
 * roller shutter's drum along its head and the galvanised shutter half up,
 * black rubber bumpers at its feet, muted hazard chevrons on the piers, a
 * steel dock plate across the threshold, an amber beacon on the head, a
 * swing-arm dock lamp, and RELEASES with a lit arrow on a sign at its
 * front end, outside, facing the camera.
 */
export function dockModel(span: number, yaw = Math.PI / 2): Model {
  const b = new ModelBuilder();
  const w = span;
  const z0 = -0.5;
  const d = DOOR_DEPTH;
  const zc = z0 - d / 2;
  const top = DOCK_H;
  const pw = 0.12;
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - pw / 2);
    b.box(pw, top - 0.04, d, CONCRETE, { at: [x, (top - 0.04) / 2, zc] }, 0);
    b.box(pw + 0.006, 0.04, d + 0.006, BLACK_STEEL, { at: [x, 0.02, zc] }, 0);
    b.box(
      0.012,
      top - 0.2,
      d,
      BLACK_STEEL,
      { at: [x - s * (pw / 2 + 0.006), (top - 0.12) / 2, zc] },
      0,
    );
    for (let k = 0; k < 5; k++)
      b.box(
        pw - 0.02,
        0.04,
        0.004,
        k % 2 ? 0x2e2e2e : 0xb89a44,
        { at: [x, 0.1 + k * 0.05, z0 + 0.003], rot: [0, 0, 0.6] },
        0,
      );
    b.box(0.08, 0.16, 0.1, 0x1e1f22, { at: [x - s * 0.08, 0.2, z0 - 0.07] }, 0.02);
  }
  // The head under its coping, the drum, the shutter half up with its ribs and bottom bar.
  b.box(w, 0.14, d, CONCRETE, { at: [0, top - 0.07 - 0.04, zc] }, 0);
  b.box(w + 0.04, 0.04, d + 0.04, COPING, { at: [0, top - 0.02, zc] }, 0.006);
  b.box(w + 0.046, 0.008, d + 0.046, COPING_LIP, { at: [0, top - 0.042, zc] }, 0);
  b.box(w - 2 * pw, 0.13, 0.17, 0x6f767d, { at: [0, top - 0.25, zc + 0.01] }, 0.03);
  const st = top - 0.3;
  const sb = 0.66;
  b.box(w - 2 * pw - 0.01, st - sb, 0.02, 0xaab0b5, { at: [0, (st + sb) / 2, zc + 0.03] }, 0);
  for (let y = sb + 0.025; y < st; y += 0.035)
    b.box(w - 2 * pw - 0.01, 0.009, 0.006, 0x80868c, { at: [0, y, zc + 0.043] }, 0);
  b.box(w - 2 * pw, 0.035, 0.04, 0x2a2c30, { at: [0, sb, zc + 0.03] }, 0.006);
  b.box(0.16, 0.012, 0.012, 0x2a2c30, { at: [0.1, sb - 0.03, zc + 0.05] }, 0);
  // The dock plate across the threshold.
  b.box(w - 2 * pw, 0.012, d, 0x8a9096, { at: [0, 0.006, zc] }, 0);
  b.box(w - 2 * pw, 0.004, 0.03, 0xb89a44, { at: [0, 0.014, z0 - d + 0.02] }, 0);
  // The amber beacon on the head at its back end; the dock lamp on its swing arm at the front.
  const [fx] = cameraward(yaw);
  const front = (along: number): number => fx * along;
  b.cylinder(0.07, 0.08, 0.04, BLACK_STEEL, { at: [front(w / 2 - 0.2), top + 0.02, zc] }, 12);
  b.add(
    new THREE.CylinderGeometry(0.055, 0.06, 0.1, 12),
    0xffa830,
    { at: [front(w / 2 - 0.2), top + 0.09, zc] },
    'glow',
  );
  const ax = front(w / 2 - pw);
  b.box(0.04, 0.04, 0.04, BLACK_STEEL, { at: [ax, 0.82, z0 - 0.05] }, 0.006);
  b.box(
    0.04,
    0.025,
    0.24,
    BLACK_STEEL,
    { at: [ax - fx * 0.08, 0.82, z0 - 0.15], rot: [0, fx * 0.5, 0] },
    0.004,
  );
  b.cylinder(
    0.05,
    0.07,
    0.1,
    0x3a3d42,
    { at: [ax - fx * 0.16, 0.8, z0 - 0.26], rot: [0.5, 0, 0] },
    12,
  );
  b.add(
    new THREE.CylinderGeometry(0.06, 0.06, 0.006, 12),
    0xfff0c8,
    { at: [ax - fx * 0.16, 0.76, z0 - 0.25], rot: [0.5, 0, 0] },
    'glow',
  );
  // Hazard stripes along the head's top, seen from above.
  for (let k = 0; k < Math.floor(w / 0.12); k++)
    b.box(
      0.06,
      0.003,
      d * 0.7,
      k % 2 ? 0x2e2e2e : 0xb89a44,
      { at: [-w / 2 + 0.06 + k * 0.12, top + 0.002, zc], rot: [0, 0.5, 0] },
      0,
    );
  // RELEASES on a big sign at its front end, outside, facing the camera, on two posts.
  const sx = front(w / 2 + 0.04);
  const sign = toCamera(b, [sx, 0.88, z0 - 0.4], yaw);
  sign.box(0.74, 0.3, 0.035, BLACK_STEEL, {}, 0.008);
  sign.box(0.7, 0.26, 0.004, 0x1e2024, { at: [0, 0, 0.018] }, 0);
  arrow(sign, -0.24, 0.0, 0.022, 0.17, -1, 0x6ef08a, true);
  text(sign, 'RELEASES', 0.09, 0.02, 0.021, 0.016, WHITE);
  sign.box(0.44, 0.012, 0.002, 0x6ef08a, { at: [0.09, -0.08, 0.021] }, 0);
  for (const px of [-0.3, 0.3])
    sign.box(0.03, 0.74, 0.03, BLACK_STEEL, { at: [px, -0.52, -0.03] }, 0);
  return b.build();
}

/** How tall the chute's hopper stands (its mouth's lip). */
export const CHUTE_H = 0.7;

/**
 * The OLD BRAND recycling chute behind the bin (origin at the bin, built
 * facing the room with the outside at −z, turned to its wall by `yaw`): a
 * steel hopper in the wall's line, its mouth tipped open to the room,
 * MONOLITH's merch spilling over its lip (a black mug on its side, a black
 * lanyard hanging out, a binder sticking up), and OLD BRAND on its face
 * toward the camera with an arrow into it.
 */
export function chuteModel(yaw = Math.PI / 2): Model {
  const b = new ModelBuilder();
  const z0 = -0.5;
  const zc = z0 - DOOR_DEPTH / 2;
  const hw = 0.62;
  b.box(hw, CHUTE_H - 0.1, DOOR_DEPTH, 0x7d848b, { at: [0, (CHUTE_H - 0.1) / 2, zc] }, 0.02);
  b.box(hw + 0.01, 0.04, DOOR_DEPTH + 0.01, BLACK_STEEL, { at: [0, 0.02, zc] }, 0);
  for (let k = 0; k < 3; k++)
    b.box(hw + 0.004, 0.008, DOOR_DEPTH + 0.004, 0x6a7178, { at: [0, 0.16 + k * 0.14, zc] }, 0);
  const m = framed(b, [0, CHUTE_H - 0.06, zc + 0.03], [-0.45, 0, 0]);
  m.box(hw + 0.06, 0.06, 0.38, 0x8e959c, {}, 0.02);
  m.box(hw - 0.1, 0.02, 0.26, 0x1d1f23, { at: [0, 0.03, 0] }, 0);
  // The merch spilling over the lip.
  b.cylinder(
    0.05,
    0.05,
    0.11,
    0x1e1f22,
    { at: [0.14, CHUTE_H + 0.04, zc + 0.1], rot: [0, 0.3, Math.PI / 2] },
    12,
  );
  b.box(
    0.05,
    0.24,
    0.18,
    0x26272c,
    { at: [-0.14, CHUTE_H + 0.08, zc - 0.02], rot: [0.2, 0, 0.3] },
    0.008,
  );
  b.box(
    0.012,
    0.07,
    0.12,
    WHITE,
    { at: [-0.115, CHUTE_H + 0.1, zc - 0.02], rot: [0.2, 0, 0.3] },
    0,
  );
  b.box(
    0.014,
    0.3,
    0.014,
    BLACK_STEEL,
    { at: [0.02, CHUTE_H - 0.12, z0 + 0.012], rot: [0, 0, 0.1] },
    0,
  );
  b.box(0.08, 0.1, 0.01, 0x34363c, { at: [0.04, CHUTE_H - 0.3, z0 + 0.016] }, 0);
  b.box(0.05, 0.025, 0.004, WHITE, { at: [0.04, CHUTE_H - 0.28, z0 + 0.022] }, 0);
  // OLD BRAND on the face toward the camera.
  const [fx] = cameraward(yaw);
  const sign = toCamera(b, [fx * (hw / 2 + 0.012), CHUTE_H * 0.55, zc], yaw);
  sign.box(0.3, 0.3, 0.012, 0x47705a, {}, 0.006);
  text(sign, 'OLD', 0, 0.08, 0.007, 0.012, WHITE);
  text(sign, 'BRAND', 0, 0.02, 0.007, 0.012, WHITE);
  sign.box(0.035, 0.06, 0.004, WHITE, { at: [0, -0.06, 0.007] }, 0);
  for (const s of [-1, 1])
    sign.box(
      0.06,
      0.025,
      0.004,
      WHITE,
      { at: [s * 0.018, -0.095, 0.007], rot: [0, 0, s * 0.7] },
      0,
    );
  return b.build();
}

// ---- The wall-washers ----

/** How far a washer's trough stands out from the face, at most. */
export const WASHER_OUT = 0.2;

/**
 * A black steel wall-washer on a back face's top (its origin on the
 * coping's front edge, the room on +z): a clamp over the coping, a short
 * arm, a slim trough in front of the face's top with its warm diffuser lit
 * along the open top (the camera looks down into it). Nothing hangs over
 * the floor.
 */
export function washerModel(): Model {
  const b = new ModelBuilder();
  b.box(0.1, 0.02, 0.09, BLACK_STEEL, { at: [0, 0.012, -0.03] }, 0.004);
  b.box(0.1, 0.07, 0.016, BLACK_STEEL, { at: [0, -0.025, 0.028] }, 0.004);
  b.box(0.03, 0.024, 0.08, BLACK_STEEL, { at: [0, -0.05, 0.07] }, 0.004);
  b.box(0.46, 0.05, 0.09, BLACK_STEEL, { at: [0, -0.06, 0.14] }, 0.012);
  b.box(0.47, 0.008, 0.1, tint(BLACK_STEEL, 0.25), { at: [0, -0.033, 0.14] }, 0.003);
  b.add(new THREE.BoxGeometry(0.42, 0.006, 0.06), 0xfff0d8, { at: [0, -0.03, 0.14] }, 'glow');
  return b.build();
}

/** The theme's static colors, for the tests. */
export const CAMPUS_STATIC_COLORS = [
  COPING,
  COUNTER_TOP,
  FLOOR_OAK,
  FLOOR_CARPET,
  DECK,
  NOSING,
  RUG,
  WORN_PATH,
  NEW_TILE,
  INLAY,
  INLAY_GILT,
] as const;
