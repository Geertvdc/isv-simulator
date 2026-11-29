import type { LevelMap } from '../../../sim/level';
import { getTile } from '../../../sim/level';
import { gridToWorld, projectPoint } from '../../projection';
import { tileHash } from '../../mapShape';
import { tint } from '../kit';
import { atriumSpan, CAMPUS_GROUND_Y } from '../atrium/levels';
import { carriedBox, mailTrolley } from '../setDressing/hypergrowth';
import { duck } from '../setDressing/canal';
import type { SetPiece } from '../setDressing/shared';
import {
  A_SLOT,
  AUTUMN,
  autumnTree,
  beanie,
  BLOCK,
  boathouse,
  campusBench,
  campusBikes,
  campusFacade,
  campusLamp,
  campusShuttle,
  campusSign,
  crownRack,
  dangleO,
  debrisChute,
  dockBeacon,
  type FacadeOpening,
  fallenL,
  foreman,
  glassPavilion,
  groundCrew,
  hardHat,
  hiVis,
  JIB_HOOK,
  jetty,
  laidLetters,
  LEAF_VAC_HANDLE_X,
  leafBot,
  leafPile,
  leafSwirl,
  leafVac,
  letterCrate,
  mailBelt,
  mailRoom,
  merchSkip,
  monolithBlock,
  palletO,
  pickerBasket,
  pickerBoom,
  pickerTrailer,
  reeds,
  releaseChute,
  rowBoat,
  shuttleBlink,
  shuttleStop,
  siteCones,
  siteFence,
  slotX,
  WATER,
  yottaVan,
  yottSign,
} from '../setDressing/theAtrium';
import { scenePose } from './downTheHall';
import { shade } from './ground';
import {
  type AliveKind,
  GROUND,
  type GroundPainter,
  type GroundPatch,
  type Scene,
  type ScenePerson,
  type ScenePiece,
} from './types';

/**
 * 5-1 The Atrium's world (`docs/plan/the-atrium-environment.md`): MONOLITH's
 * old campus on an autumn morning, the week YOTTA moved in, seen from the
 * campus's first floor. The lawn lies a storey down (`CAMPUS_GROUND_Y`), so
 * the wings' ground floors show under the slab's front edges: board-formed
 * concrete, oak fins and glass, a campus entrance, a loading dock.
 *
 * Behind the east wing (top right) the big idea: MONOLITH's black-glass
 * main block having its crown letters swapped. `yott` lit violet in place,
 * the `a.` on its way up in a cherry picker's basket, the old `ITH` still
 * up, an O swinging on a strap from the second picker, the L dug into the
 * grass, M and N in a crate, the other O on a pallet; a site fence with
 * `yotta.` scrims, cones, a foreman with a clipboard, the ground crew, the
 * pickers' trailer. Behind the west wing (under the order cards) the mail
 * room annexe, its belt running up into the inbox, mail trolleys.
 *
 * On the left, the release side: a roller chute from the ship's door down
 * to YOTTA's electric van, a parcel being carried across; a debris chute
 * from the bin into a skip of MONOLITH merch; then the lawn with bikes,
 * autumn trees, leaf piles, Moppy's cousins collecting leaves, campus
 * people, and far off a glass pavilion. On the right, the lake side: the
 * lakeside path with the campus shuttle at its stop, the lake with reeds,
 * a jetty, a rowing boat and ducks, the far shore's boathouse and trees.
 * In front, a strip of lawn a storey down: a path, leaf piles, the
 * `YOTTA CAMPUS >` post, a leaf robot.
 *
 * The atrium's strip (`atriumSpan`, the whole depth of the frame) belongs
 * to the atrium: nothing here stands in it, not even the lawn.
 *
 * Everything is placed from the map (its outline, the atrium's span, the
 * ship, the bin and the inbox) and from where the frame's edges and the
 * HUD fall at 1440×810. Pure data.
 */

/** The lawn, a storey down: its height over the slab's foot (where the props' lifts count from). */
export const LAWN = CAMPUS_GROUND_Y - GROUND;
/**
 * The horizon plane sits well under the lawn, so it never covers the
 * atrium's lobby (which may sink under the lawn); the lawn's patches cover
 * every bit of ground the camera sees outside the atrium's strip.
 */
export const HORIZON_Y = LAWN - 1.6;
const HORIZON = 0x6f7756;
const VIEW = { width: 1440, height: 810 };
/** Screen rectangles the HUD covers at 1440×810: story props stay out of them. */
export const HUD: readonly (readonly [number, number, number, number])[] = [
  [0, 0, 690, 140],
  [14, 619, 218, 734],
  [0, 755, 135, 810],
  [1320, 755, 1440, 810],
  [1370, 0, 1440, 60],
  [600, 765, 840, 810],
];
/** How far the campus people fade toward grey; the ones nearest the room fade further. */
const PERSON_GREY = 0.35;
const NEAR_GREY = 0.5;
/** Someone carrying something holds it this far out and this high. */
const CARRY = { reach: 0.34, lift: 0.53 } as const;
/** How far a pushing groundskeeper stands behind the handle he holds (the `mowing` pose's grip). */
const PUSH_REACH = 0.27;
/** The lake's near shore (its left edge, on the right of the east wing), its back and front. */
export const LAKE = { gap: 2.35, back: -7.2, front: 8.6 } as const;
/** How far behind the east wing's back the cherry pickers' bases stand. */
const PICKER_BACK = 3.6;
/** The main block: how far behind the east wing's back it stands, and the gap from the atrium (clear of the sunbeams). */
export const BLOCK_AT = { back: 4.6, gap: 1.75 } as const;
/**
 * The Light track's sunbeams rise out of the atrium's open back end toward
 * the back right, over about this patch of lawn: nothing tall stands in it.
 */
export const SUNBEAMS = { x1: 14, z0: -6, z1: 0, high: 0.6 } as const;

/** The living props, by piece. */
const ALIVE: ReadonlyMap<SetPiece, AliveKind> = new Map<SetPiece, AliveKind>([
  [pickerBasket, 'sway'],
  [dangleO, 'sway'],
  [foreman, 'pace'],
  [leafBot, 'pace'],
  [leafSwirl, 'wisp'],
  [duck, 'bob'],
  [rowBoat, 'bob'],
  [shuttleBlink, 'blink'],
  [dockBeacon, 'blink'],
  [leafVac, 'pace'],
]);

interface Tile {
  x: number;
  z: number;
}

/** A number from 0 to 1 for point (a, b) with `salt`, stirred so nearby points differ. */
function unit(a: number, b: number, salt: number): number {
  let h = tileHash(Math.round(a * 97) + salt * 7919, Math.round(b * 89) - salt * 31);
  h ^= h >>> 16;
  h = Math.imul(h, 0x45d9f3b);
  h ^= h >>> 16;
  return ((h >>> 0) % 1000) / 1000;
}

/**
 * What The Atrium's world is built round, read from the map: the atrium's
 * strip, the two wings (their x extent and the back row's edge), each
 * column's front edge (runs of them, a façade each), the ship's, bin's and
 * inbox's tiles. Shared with the tests. Pure.
 */
export interface AtriumPlan {
  /** The atrium's strip in x (tile edges); nothing of the scene's stands in it. */
  strip: { x0: number; x1: number };
  west: { x0: number; x1: number; back: number };
  east: { x0: number; x1: number; back: number };
  /** Runs of columns with the same front edge (`z`, a tile edge), outside the strip. */
  fronts: { x0: number; x1: number; z: number }[];
  ship: Tile[];
  bin: Tile[];
  inbox: Tile[];
}

export function atriumPlan(map: LevelMap): AtriumPlan {
  const { width, height } = map;
  const span = atriumSpan(map) ?? { x0: width / 2, x1: width / 2 };
  const solid = (x: number, z: number) => {
    const t = getTile(map, x, z);
    return t !== null && t !== 'void';
  };
  const inStrip = (x: number) => x > span.x0 && x < span.x1;
  const wing = (keep: (x: number) => boolean) => {
    let x0 = Infinity;
    let x1 = -Infinity;
    let back = Infinity;
    for (let x = 0; x < width; x++) {
      if (!keep(x) || inStrip(x)) continue;
      for (let z = 0; z < height; z++)
        if (solid(x, z)) {
          x0 = Math.min(x0, x - 0.5);
          x1 = Math.max(x1, x + 0.5);
          back = Math.min(back, z - 0.5);
        }
    }
    return { x0, x1, back };
  };
  const west = wing((x) => x < span.x0);
  const east = wing((x) => x > span.x1);
  const fronts: AtriumPlan['fronts'] = [];
  for (let x = 0; x < width; x++) {
    if (inStrip(x)) continue;
    let row = -1;
    for (let z = 0; z < height; z++) if (solid(x, z)) row = z;
    if (row < 0) continue;
    const z = row + 0.5;
    const last = fronts[fronts.length - 1];
    if (last && last.z === z && Math.abs(last.x1 - (x - 0.5)) < 1e-6) last.x1 = x + 0.5;
    else fronts.push({ x0: x - 0.5, x1: x + 0.5, z });
  }
  const find = (kind: string) => {
    const out: Tile[] = [];
    for (let z = 0; z < height; z++)
      for (let x = 0; x < width; x++) if (getTile(map, x, z) === kind) out.push({ x, z });
    return out;
  };
  return {
    strip: span,
    west,
    east,
    fronts,
    ship: find('ship'),
    bin: find('bin'),
    inbox: find('inbox'),
  };
}

/** The middle of a group of tiles (or `fallback` if there are none). */
function middle(tiles: readonly Tile[], fallback: Tile): Tile {
  if (tiles.length === 0) return fallback;
  return {
    x: tiles.reduce((s, t) => s + t.x, 0) / tiles.length,
    z: tiles.reduce((s, t) => s + t.z, 0) / tiles.length,
  };
}

/** The scene round `map`: pure and deterministic. */
export function theAtriumScene(map: LevelMap): Scene {
  const { height } = map;
  const pose = scenePose(map);
  const plan = atriumPlan(map);
  const { strip, west, east } = plan;
  const L = west.x0;
  const R = east.x1;
  const xAt = (sx: number, z: number, lift = 0): number => {
    const a = projectPoint(pose, { x: 0, y: GROUND + lift, z });
    const b = projectPoint(pose, { x: 1, y: GROUND + lift, z });
    return (sx - a.x) / (b.x - a.x);
  };
  const isSlab = (x: number, z: number) => {
    const t = getTile(map, Math.round(x), Math.round(z));
    return t !== null && t !== 'void';
  };
  const clearOfRoom = (x: number, z: number) => {
    for (let dx = -1; dx <= 1; dx++)
      for (let dz = -1; dz <= 1; dz++)
        if (isSlab(Math.round(x) + dx, Math.round(z) + dz)) return false;
    return true;
  };
  const screenBox = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => {
    const pts = [];
    for (const x of [x0, x1])
      for (const y of [y0, y1])
        for (const z of [z0, z1]) pts.push(projectPoint(pose, { x, y: GROUND + y, z }));
    return [
      Math.min(...pts.map((p) => p.x)),
      Math.min(...pts.map((p) => p.y)),
      Math.max(...pts.map((p) => p.x)),
      Math.max(...pts.map((p) => p.y)),
    ] as const;
  };
  type Box = readonly [number, number, number, number];
  const hits = (r: Box, q: Box) => !(r[2] <= q[0] || r[0] >= q[2] || r[3] <= q[1] || r[1] >= q[3]);
  /** Whether a box `r` round (x, z) (`rz` along z), from `low` up to `high` (lifts), keeps clear of the HUD. */
  const clear = (x: number, z: number, r: number, high: number, rz = r, low = 0) => {
    const s = screenBox(x - r, x + r, low, high, z - rz, z + rz);
    const pad: Box = [s[0] - 3, s[1] - 3, s[2] + 3, s[3] + 3];
    return HUD.every((q) => !hits(pad, q));
  };

  const pieces: ScenePiece[] = [];
  const ground: GroundPatch[] = [];
  const people: ScenePerson[] = [];
  let n = 0;
  const put = (
    piece: SetPiece,
    x: number,
    z: number,
    yaw = 0,
    variant = 0,
    row: ScenePiece['row'] = 'near',
    lift = LAWN,
    size = 1,
  ) => {
    const i = n++;
    const bright = 0.95 + unit(i, 1, 3) * 0.07;
    const cool = (unit(i, 2, 5) * 2 - 1) * 0.02;
    const alive = clearOfRoom(x, z) ? ALIVE.get(piece) : undefined;
    pieces.push({
      piece,
      variant: variant % (piece.variants ?? 1),
      at: gridToWorld(x, z, GROUND + lift),
      yaw,
      scale: [size, size, size],
      tint: [bright * (1 - cool), bright, bright * (1 + cool)],
      row,
      ...(alive ? { alive } : {}),
    });
  };
  const last = () => pieces[pieces.length - 1];
  const hot = () => {
    const p = last();
    if (p) p.hot = true;
  };
  const live = (kind: AliveKind) => {
    const p = last();
    if (p && clearOfRoom(p.at.x, p.at.z)) p.alive = kind;
  };
  /** A near piece only where it keeps clear of the HUD; true when placed. */
  const putClear = (
    piece: SetPiece,
    x: number,
    z: number,
    r: number,
    high: number,
    yaw = 0,
    variant = 0,
    lift = LAWN,
    size = 1,
    rz = r,
  ): boolean => {
    if (!clear(x, z, r, lift + high, rz, lift)) return false;
    put(piece, x, z, yaw, variant, 'near', lift, size);
    return true;
  };
  const patch = (kind: string, x0: number, x1: number, z0: number, z1: number) => {
    if (x1 - x0 > 0.01 && z1 - z0 > 0.01) ground.push({ kind, x0, x1, z0, z1, y: LAWN });
  };
  const person = (
    x: number,
    z: number,
    yaw: number,
    p: ScenePerson['pose'],
    lift = LAWN,
    grey = PERSON_GREY,
  ) => people.push({ at: gridToWorld(x, z, GROUND + lift), yaw, pose: p, grey });
  /** Headgear over a person at (x, z): a hard hat or a beanie, so nobody's hair reads as a player's from above. */
  const wear = (piece: SetPiece, x: number, z: number, yaw: number, lift = LAWN, variant = 0) => {
    const k = 0.04;
    put(piece, x + Math.sin(yaw) * k, z + Math.cos(yaw) * k, yaw, variant, 'near', lift);
  };
  /** A thing carried in front of someone at (x, z) facing `yaw`. */
  const held = (piece: SetPiece, x: number, z: number, yaw: number, lift = LAWN) => {
    put(
      piece,
      x + Math.sin(yaw) * CARRY.reach,
      z + Math.cos(yaw) * CARRY.reach,
      yaw,
      0,
      'near',
      lift + CARRY.lift,
    );
  };

  const topZ = -14;
  const frontZ = height + 4;
  const edgeL = Math.min(xAt(0, topZ, LAWN), xAt(0, frontZ, LAWN)) - 2;
  const edgeR = Math.max(xAt(VIEW.width, topZ, LAWN), xAt(VIEW.width, frontZ, LAWN)) + 2;
  const far = 40;

  // ---- The ground: lawns either side of the atrium's strip, the lake, paths ----
  const lakeX = R + LAKE.gap;
  const pathX = R + 1.35;
  patch('lawn', -far, strip.x0, -far, far);
  patch('lawn', strip.x1, far, -far, LAKE.back);
  patch('lawn', strip.x1, lakeX, LAKE.back, LAKE.front);
  patch('lawn', strip.x1, far, LAKE.front, far);
  patch('lake', lakeX, far, LAKE.back, LAKE.front);
  // The release side's path and the dock's pad.
  const ship = middle(plan.ship, { x: 0, z: height / 2 });
  const dock = { z0: ship.z - 1.2, z1: ship.z + 1.35 };
  patch('path', L - 2.55, L - 1.95, -far, dock.z0);
  patch('pad', L - 3.4, L - 0.02, dock.z0, dock.z1);
  patch('path', L - 2.55, L - 1.95, dock.z1, far);
  // In front: a path along the foot of the wings.
  const frontEdge = Math.max(...plan.fronts.map((f) => f.z));
  const westFront = Math.max(...plan.fronts.filter((f) => f.x1 <= strip.x0 + 0.01).map((f) => f.z));
  patch('path', -far, strip.x0, westFront + 0.85, westFront + 1.4);
  patch('path', strip.x1, far, frontEdge + 0.75, frontEdge + 1.3);
  // The lakeside path, on the right of the east wing.
  patch('path', pathX - 0.32, pathX + 0.32, -far, far);
  // The logo site: the pickers' ruts across the lawn behind the east wing.
  const zb = east.back - BLOCK_AT.back;
  patch('ruts', strip.x1 + 0.6, R - 0.3, zb + 0.4, east.back - 0.2);
  // Behind the west wing: the mail room's yard.
  const inbox = middle(plan.inbox, { x: (west.x0 + west.x1) / 2, z: 0 });
  patch('pad', inbox.x - 2.2, inbox.x + 2.4, west.back - 3.4, west.back - 0.02);

  // ---- The wings' ground floor, under each front edge (the faces the camera sees) ----
  {
    const h = -LAWN + 0.005;
    for (const f of plan.fronts) {
      const len = f.x1 - f.x0;
      const openings: FacadeOpening[] = [];
      if (f.x0 >= strip.x1) {
        // The east wing: its campus entrance in the middle, the loading dock toward the right.
        openings.push({ at: len * 0.42, kind: 'entrance' }, { at: len * 0.86, kind: 'dock' });
      } else if (f.z > westFront - 0.01 && f.z < frontEdge - 0.01 && len < 7)
        openings.push({ at: len / 2, kind: 'entrance' });
      put(campusFacade(len, h, openings), f.x0, f.z + 0.02, 0, 0, 'far');
    }
  }

  // ---- Behind the east wing: MONOLITH's main block and the logo swap ----
  const cx = strip.x1 + BLOCK_AT.gap + BLOCK.w / 2;
  const roof = LAWN + BLOCK.h;
  put(monolithBlock(BLOCK.w, BLOCK.d, BLOCK.h), cx, zb, 0, 0, 'far');
  put(crownRack, cx, zb, 0, 0, 'near', roof);
  put(yottSign, cx, zb + 0.02, 0, 0, 'near', roof);
  hot();
  // Picker 1: the a. on its way up to its slot, a little under and in front of it. The pickers'
  // bases stand well back from the wing, so on screen they clear its back wall's caps.
  const b1 = { x: cx + slotX(A_SLOT) - 0.2, y: roof - 0.18, z: zb + 0.55 };
  const p1 = { x: b1.x + 0.35, z: east.back - PICKER_BACK };
  put(pickerBoom(b1.x - p1.x, b1.y - LAWN, b1.z - p1.z), p1.x, p1.z, 0, 0, 'near');
  put(pickerBasket, b1.x, b1.z, 0, 0, 'near', b1.y);
  hot();
  // Picker 2 at the right end, its jib holding an old O on a strap over the lawn.
  const b2 = { x: cx + slotX(6) - 0.15, y: roof - 0.72, z: zb + 0.6 };
  const p2 = { x: b2.x + 0.9, z: east.back - PICKER_BACK - 0.15 };
  put(pickerBoom(b2.x - p2.x, b2.y - LAWN, b2.z - p2.z), p2.x, p2.z, 0, 0, 'near');
  put(pickerBasket, b2.x, b2.z, 0, 1, 'near', b2.y);
  put(dangleO, b2.x + JIB_HOOK[0], b2.z + JIB_HOOK[2], 0, 0, 'near', b2.y + JIB_HOOK[1]);
  // The work zone on the lawn: the fence along the block's foot, the L in the grass with cones
  // round it, the crate and the M and N laid out beside it, the other O on a pallet, the
  // foreman, the ground crew under the O.
  put(siteFence(BLOCK.w - 0.4), cx, zb + 0.25, 0, 0, 'near');
  const siteZ = east.back - 3.3;
  put(fallenL, strip.x1 + 1.5, siteZ - 0.15, 0.35, 0, 'near', LAWN, 1.45);
  put(siteCones, strip.x1 + 2.25, siteZ + 0.3, -0.2, 0, 'near');
  put(siteCones, strip.x1 + 0.85, siteZ - 0.55, 2.4, 0, 'near');
  put(letterCrate, cx - 0.75, siteZ + 0.1, -0.15, 0, 'near');
  put(laidLetters, cx - 0.95, siteZ - 0.62, 0.05, 0, 'near');
  put(palletO, p2.x + 0.75, siteZ + 0.5, 0.2, 0, 'near');
  put(foreman, cx - 0.25, siteZ + 0.5, 0.15, 0, 'near');
  put(groundCrew, b2.x + 0.05, siteZ - 0.75, -0.1, 0, 'near');
  put(pickerTrailer, R - 0.4, east.back - 3.55, 0.05, 0, 'near');
  // Leaves blown against the fence (nothing tall here: the sunbeams rise out of the atrium).
  put(leafPile, cx + 1.2, siteZ + 0.4, 0.3, 1, 'near');
  put(leafPile, strip.x1 + 0.9, siteZ + 0.9, -0.5, 2, 'near');
  // Campus trees round the block's right flank, between it and the lake.
  put(autumnTree, cx + BLOCK.w / 2 + 0.7, zb - 0.9, 0.3, 0, 'far', LAWN, 1.15);
  put(autumnTree, cx + BLOCK.w / 2 + 1.5, zb - 2.2, 1.1, 1, 'far', LAWN, 1.1);
  put(autumnTree, cx + BLOCK.w / 2 + 0.4, zb - 3.4, 2.0, 4, 'far', LAWN, 1.2);
  put(campusBench, pathX - 0.55, zb + 0.8, Math.PI / 2, 0, 'near');
  put(campusLamp, pathX - 0.5, zb + 1.45, 0, 0, 'near');

  // ---- Behind the west wing: the mail room and its belt up into the inbox ----
  {
    const w = 3.0;
    const d = 1.4;
    const h = 1.5;
    const front = west.back - 1.25;
    put(mailRoom(w, d, h), inbox.x, front - d / 2, 0, 0, 'far');
    const y1 = 0.45 - CAMPUS_GROUND_Y;
    put(mailBelt(west.back - 0.1 - front, 0.95, y1), inbox.x + 0.5, front + 0.01, 0, 0, 'far');
    put(mailTrolley, inbox.x - 1.75, front + 0.55, 0.3, 0, 'far');
    put(mailTrolley, inbox.x + 1.75, front + 0.4, -0.4, 0, 'far');
    // Trees behind it, their crowns over the wall.
    for (const [k, [x, z]] of (
      [
        [inbox.x - 3.4, west.back - 2.6],
        [inbox.x + 3.1, west.back - 3.4],
        [west.x1 - 1.2, west.back - 2.0],
        [inbox.x - 0.6, west.back - 4.6],
        [west.x1 - 2.8, west.back - 4.3],
        [inbox.x - 5.5, west.back - 4.0],
      ] as const
    ).entries())
      put(autumnTree, x, z, k * 0.7, k + 1, 'far', LAWN, 1.05 + unit(k, 3, 7) * 0.2);
  }

  // ---- The left: the release dock, the skip, the lawn, the far campus ----
  {
    // The release chute from the ship's door down to the dock's table; the van at its foot.
    const run = 1.2;
    const rise = 0.28 - CAMPUS_GROUND_Y;
    put(releaseChute(run, rise), L - 0.06 - run, ship.z + 0.12, 0, 0, 'near');
    put(yottaVan, L - 2.05, ship.z - 0.3, Math.PI / 2, 0, 'near');
    // Someone carrying a parcel from the chute's table to the van's open door.
    // A dock hand: hard hat and hi-vis, so nobody takes him for a player.
    const cy = -2.3;
    person(L - 1.45, ship.z + 0.8, cy, 'carrying', LAWN, NEAR_GREY);
    held(carriedBox, L - 1.45, ship.z + 0.8, cy);
    wear(hardHat, L - 1.45, ship.z + 0.8, cy);
    put(hiVis, L - 1.45, ship.z + 0.8, cy);
    put(dockBeacon, L - 1.2, dock.z0 + 0.25, 0, 0, 'near');
    hot();
    // The skip under the bin, the debris chute from the bin's wall into it.
    const bin = middle(plan.bin, { x: 0, z: ship.z + 2.5 });
    put(merchSkip, L - 1.3, bin.z + 0.15, 0, 0, 'near');
    put(debrisChute(0.86, 1.25), L - 1.02, bin.z + 0.05, 0, 0, 'near', LAWN + 0.5);
    // The lawn behind: bikes by the wall, two people talking over coffee, a tree, leaf piles,
    // Moppy's cousins, someone on the phone on the path.
    put(campusBikes, L - 1.3, ship.z - 2.8, Math.PI / 2, 0, 'near');
    person(L - 2.25, ship.z - 3.0, 2.2, 'chatting');
    person(L - 2.75, ship.z - 2.5, -0.9, 'sipping');
    put(autumnTree, L - 2.0, ship.z - 5.4, 0.4, 0, 'near');
    live('sway');
    put(leafPile, L - 1.2, ship.z - 4.0, 0.4, 0, 'near');
    put(leafBot, L - 1.75, ship.z - 1.45, 0.6, 0, 'near');
    hot();
    put(leafPile, L - 2.9, ship.z - 1.25, -0.2, 1, 'near');
    put(leafSwirl, L - 2.9, ship.z - 1.25, 0, 0, 'near');
    person(L - 2.25, ship.z - 6.4, 0.2, 'phoning');
    put(leafBot, L - 1.45, ship.z - 6.6, -1.2, 0, 'near');
    hot();
    put(campusLamp, L - 2.95, ship.z - 3.8, 0, 0, 'near');
    put(campusBench, L - 3.1, ship.z - 2.4, Math.PI / 2, 0, 'near');
    // Past the skip: the groundskeeper pushing the leaf vacuum along the wall, more piles.
    const gz = ship.z + 3.75;
    const gx = L - 1.65;
    put(leafVac, gx + PUSH_REACH - LEAF_VAC_HANDLE_X, gz, 0, 0, 'near');
    person(gx, gz, Math.PI / 2, 'mowing');
    people[people.length - 1] = { ...(people[people.length - 1] as ScenePerson), pace: true };
    putClear(leafPile, L - 1.3, ship.z + 2.6, 0.35, 0.15, 0.2, 2);
    putClear(autumnTree, L - 2.6, ship.z + 2.4, 0.5, 1.9, 0, 4);
    // The far campus: a glass pavilion, trees along the edge of the frame.
    put(glassPavilion, L - 3.6, ship.z - 7.1, Math.PI / 2, 0, 'far');
    for (let k = 0; k < 9; k++) {
      const z = ship.z - 9 + k * 1.6;
      const x = Math.max(edgeL + 1.5, xAt(-15, z, LAWN)) + unit(k, 1, 41) * 0.6;
      if (x > L - 2.9) continue;
      put(autumnTree, x, z, k, k + 2, 'far', LAWN, 1 + unit(k, 2, 43) * 0.25);
    }
  }

  // ---- The right: the lakeside path, the shuttle, the lake, the far shore ----
  {
    // The shuttle at its stop on the lakeside path, someone waiting.
    const sz = east.back + 2.4;
    put(campusShuttle, pathX, sz, 0, 0, 'near');
    put(shuttleBlink, pathX, sz, 0, 0, 'near');
    hot();
    put(shuttleStop, lakeX - 0.25, sz - 1.4, 0, 0, 'near');
    person(lakeX - 0.2, sz - 0.55, -1.4, 'phoning', LAWN, NEAR_GREY);
    wear(beanie, lakeX - 0.2, sz - 0.55, -1.4, LAWN, 1);
    // The jetty out over the water, a rowing boat tied to it, someone with a coffee at its end.
    const jz = east.back - 0.6;
    put(jetty(1.9), lakeX, jz, 0, 0, 'near', LAWN - 0.1);
    put(rowBoat, lakeX + 1.2, jz + 0.55, 0.15, 0, 'near', LAWN - 0.08);
    person(lakeX + 1.25, jz - 0.05, -0.6, 'sipping', LAWN + 0.04, NEAR_GREY);
    wear(beanie, lakeX + 1.25, jz - 0.05, -0.6, LAWN + 0.04, 0);
    // Ducks, reeds along the shore.
    const ducks: [number, number, number][] = [
      [lakeX + 0.9, east.back + 1.4, 0.6],
      [lakeX + 1.5, east.back + 1.0, 2.2],
      [lakeX + 0.7, east.back + 4.3, -0.8],
      [lakeX + 1.8, east.back - 3.0, 1.2],
    ];
    for (const [k, [x, z, yaw]] of ducks.entries()) put(duck, x, z, yaw, k, 'near', LAWN - 0.06);
    for (const [k, z] of [
      east.back + 3.3,
      east.back + 5.2,
      east.back + 6.4,
      east.back - 2.0,
      east.back - 4.6,
    ].entries())
      put(reeds, lakeX + 0.18, z, k, k, 'near', LAWN - 0.06);
    // Between the wing and the path: a lamp, a bench, a tree and leaves at the corner.
    put(campusLamp, R + 0.42, east.back + 6.2, 0, 0, 'near');
    putClear(autumnTree, pathX + 0.75, LAKE.front + 0.9, 0.5, 1.9, 0, 1);
    live('sway');
    putClear(leafPile, pathX + 0.4, LAKE.front + 2.0, 0.35, 0.15, 0, 0);
    // The tree at the wing's back-right corner stands well back from the pipeline, turning green.
    put(autumnTree, R + 0.25, east.back - 2.3, 0, 3, 'near');
    put(leafPile, R + 0.9, east.back - 1.75, 1.1, 2, 'near');
    // The far shore at the top right: the boathouse and trees along the water.
    put(boathouse, lakeX + 0.4, LAKE.back - 0.75, 0, 0, 'far');
    for (let k = 0; k < 8; k++) {
      const x = lakeX - 2.2 + k * 1.15 + unit(k, 5, 51) * 0.4;
      if (Math.abs(x - lakeX - 0.4) < 1.1) continue;
      put(autumnTree, x, LAKE.back - 0.8 - unit(k, 6, 53) * 1.4, k, k, 'far', LAWN, 1.1);
    }
    for (let k = 0; k < 6; k++)
      put(reeds, lakeX + 1.5 + k * 0.8, LAKE.back + 0.15, k, k, 'far', LAWN - 0.06);
    // Down the right edge of the frame, trees on the far bank of the lake's arm.
    for (let k = 0; k < 6; k++) {
      const z = LAKE.back + 2 + k * 1.9;
      const x = Math.max(lakeX + 2.6, xAt(VIEW.width + 30, z, LAWN));
      if (x > edgeR) continue;
      put(autumnTree, x, z, k, k + 3, 'far', LAWN, 1.1);
    }
  }

  // ---- In front: a strip of lawn a storey down, low and thin ----
  {
    const fz = westFront + 1.12;
    // The wayfinding post by the travelator's entrance, right of the player legend.
    const sx = Math.max(xAt(300, fz, LAWN), L + 4.2);
    putClear(campusSign, sx, fz - 0.25, 0.45, 0.85, -0.1);
    // Leaf piles, a leaf robot, along the front.
    for (const [k, x] of [sx + 1.6, sx + 3.1].entries())
      putClear(leafPile, x, fz + 0.45, 0.35, 0.15, k, k);
    if (putClear(leafBot, sx + 2.4, fz + 0.55, 0.25, 0.3, 1.4)) hot();
    for (const [k, x] of [strip.x1 + 1.5, strip.x1 + 4.2, strip.x1 + 6.8].entries())
      putClear(leafPile, x, frontEdge + 0.55, 0.35, 0.12, k * 0.8, k + 1);
  }

  return {
    horizon: HORIZON,
    horizonY: HORIZON_Y,
    ground,
    painters: PAINTERS,
    pieces,
    people,
    tufts: [],
  };
}

// ---- The scene's own ground, a storey down, on an autumn morning ----

type Builder = Parameters<GroundPainter>[0];

function fill(b: Builder, g: GroundPatch, top: number, color: number) {
  b.box(
    g.x1 - g.x0,
    0.004,
    g.z1 - g.z0,
    color,
    { at: [(g.x0 + g.x1) / 2, top, (g.z0 + g.z1) / 2] },
    0,
  );
}

/** Where the lawn's fallen leaves are scattered: round the level, where the camera looks. */
const LEAF_WINDOW = { x0: -8, x1: 31, z0: -11, z1: 14 } as const;
/** The autumn lawn: a greyed green, so the stations stay the most saturated things on screen. */
const LAWN_GREEN = 0x7e8762;

/** The autumn lawn: mown stripes and fallen leaves scattered thickest near the trees' side. */
const lawn: GroundPainter = (b, g, salt) => {
  fill(b, g, 0.002, LAWN_GREEN);
  const x0 = Math.max(g.x0, LEAF_WINDOW.x0);
  const x1 = Math.min(g.x1, LEAF_WINDOW.x1);
  const z0 = Math.max(g.z0, LEAF_WINDOW.z0);
  const z1 = Math.min(g.z1, LEAF_WINDOW.z1);
  if (x1 <= x0 || z1 <= z0) return;
  // Mowing stripes along z, every 0.6.
  for (let x = Math.ceil(x0 / 1.2) * 1.2; x < x1; x += 1.2)
    b.box(
      Math.min(0.6, x1 - x),
      0.003,
      z1 - z0,
      tint(LAWN_GREEN, 0.025),
      { at: [x + 0.3, 0.005, (z0 + z1) / 2] },
      0,
    );
  const count = Math.min(1600, Math.floor((x1 - x0) * (z1 - z0) * 2.2));
  for (let k = 0; k < count; k++) {
    const x = x0 + shade(k, 3, salt) * (x1 - x0);
    const z = z0 + shade(k, 5, salt) * (z1 - z0);
    const c = AUTUMN[Math.floor(shade(k, 7, salt) * AUTUMN.length) % AUTUMN.length] ?? AUTUMN[0];
    b.box(
      0.07,
      0.003,
      0.05,
      tint(c, -0.08),
      { at: [x, 0.008, z], rot: [0, shade(k, 9, salt) * 3, 0] },
      0,
    );
  }
};

/** A campus path: pale concrete pavers with a darker kerb along its long sides. */
const path: GroundPainter = (b, g, salt) => {
  fill(b, g, 0.012, 0xb4ada0);
  const alongX = g.x1 - g.x0 > g.z1 - g.z0;
  const w = alongX ? g.z1 - g.z0 : g.x1 - g.x0;
  const lo = Math.max(alongX ? g.x0 : g.z0, alongX ? LEAF_WINDOW.x0 : LEAF_WINDOW.z0);
  const hi = Math.min(alongX ? g.x1 : g.z1, alongX ? LEAF_WINDOW.x1 : LEAF_WINDOW.z1);
  for (let u = lo, k = 0; u < hi; u += 0.3, k++) {
    const c = tint(0xbcb5a8, (shade(k, 1, salt) - 0.5) * 0.08);
    const at: [number, number, number] = alongX
      ? [u + 0.15, 0.016, (g.z0 + g.z1) / 2]
      : [(g.x0 + g.x1) / 2, 0.016, u + 0.15];
    b.box(alongX ? 0.28 : w - 0.08, 0.004, alongX ? w - 0.08 : 0.28, c, { at }, 0);
  }
  for (const s of [0, 1]) {
    const at: [number, number, number] = alongX
      ? [(lo + hi) / 2, 0.018, s ? g.z1 - 0.02 : g.z0 + 0.02]
      : [s ? g.x1 - 0.02 : g.x0 + 0.02, 0.018, (lo + hi) / 2];
    if (hi > lo)
      b.box(alongX ? hi - lo : 0.04, 0.006, alongX ? 0.04 : hi - lo, 0x8a857a, { at }, 0);
  }
  // A few leaves blown across it.
  for (let k = 0; k < Math.floor(Math.max(0, hi - lo) * 1.5); k++) {
    const u = lo + shade(k, 3, salt + 1) * (hi - lo);
    const v = (shade(k, 5, salt + 1) - 0.5) * (w - 0.1);
    const at: [number, number, number] = alongX
      ? [u, 0.02, (g.z0 + g.z1) / 2 + v]
      : [(g.x0 + g.x1) / 2 + v, 0.02, u];
    b.box(0.06, 0.003, 0.045, AUTUMN[k % AUTUMN.length] ?? AUTUMN[0], { at, rot: [0, k, 0] }, 0);
  }
};

/** A concrete yard or dock pad: big slabs with joints, yellow lines at its edges. */
const pad: GroundPainter = (b, g, salt) => {
  fill(b, g, 0.014, 0xa8a49a);
  for (let x = g.x0, i = 0; x < g.x1 - 0.01; x += 0.8, i++)
    for (let z = g.z0, j = 0; z < g.z1 - 0.01; z += 0.8, j++) {
      const xb = Math.min(g.x1, x + 0.8);
      const zb = Math.min(g.z1, z + 0.8);
      b.box(
        xb - x - 0.03,
        0.003,
        zb - z - 0.03,
        tint(0xaca89e, (shade(i, j, salt) - 0.5) * 0.08),
        {
          at: [(x + xb) / 2, 0.018, (z + zb) / 2],
        },
        0,
      );
    }
  for (const z of [g.z0 + 0.06, g.z1 - 0.06])
    b.box(g.x1 - g.x0 - 0.1, 0.003, 0.05, 0xc8b048, { at: [(g.x0 + g.x1) / 2, 0.021, z] }, 0);
};

/** The pickers' ruts across the lawn: two flattened, darker tracks and a churned patch by the bases. */
const ruts: GroundPainter = (b, g) => {
  for (const dz of [0.3, 0.62])
    b.box(
      g.x1 - g.x0,
      0.003,
      0.13,
      tint(LAWN_GREEN, -0.14),
      { at: [(g.x0 + g.x1) / 2, 0.007, g.z0 + dz] },
      0,
    );
  b.box(1.4, 0.003, 0.5, 0x7a7048, { at: [g.x1 - 1.6, 0.008, g.z1 - 0.4] }, 0);
};

/** The lake: dark water a hand under the lawn, ripples and glints, a stone edge where it meets the lawn. */
const lake: GroundPainter = (b, g, salt) => {
  const w = g.x1 - g.x0;
  const d = g.z1 - g.z0;
  b.box(w, 0.004, d, WATER, { at: [(g.x0 + g.x1) / 2, -0.07, (g.z0 + g.z1) / 2] }, 0);
  // The stone edge on its near sides (left and front), up to the lawn.
  b.box(0.1, 0.08, d, 0xa8a090, { at: [g.x0 + 0.05, -0.035, (g.z0 + g.z1) / 2] }, 0);
  b.box(w, 0.08, 0.1, 0xa8a090, { at: [(g.x0 + g.x1) / 2, -0.035, g.z1 - 0.05] }, 0);
  b.box(w, 0.08, 0.1, 0xa8a090, { at: [(g.x0 + g.x1) / 2, -0.035, g.z0 + 0.05] }, 0);
  const x1 = Math.min(g.x1, LEAF_WINDOW.x1);
  const count = Math.min(260, Math.floor((x1 - g.x0) * d * 2.4));
  for (let k = 0; k < count; k++) {
    const x = g.x0 + 0.2 + shade(k, 3, salt) * (x1 - g.x0 - 0.2);
    const z = g.z0 + 0.2 + shade(k, 5, salt) * (d - 0.4);
    const glint = shade(k, 9, salt) > 0.8;
    b.box(
      glint ? 0.18 : 0.3 + shade(k, 7, salt) * 0.3,
      0.002,
      0.02,
      glint ? 0xe8e4d0 : tint(WATER, 0.18),
      {
        at: [x, -0.064, z],
      },
      0,
    );
  }
  // Leaves floating near the shore.
  for (let k = 0; k < 30; k++)
    b.box(
      0.06,
      0.002,
      0.045,
      AUTUMN[k % AUTUMN.length] ?? AUTUMN[0],
      {
        at: [g.x0 + 0.2 + shade(k, 11, salt) * 1.2, -0.063, g.z0 + shade(k, 13, salt) * d],
        rot: [0, k, 0],
      },
      0,
    );
};

const PAINTERS: Readonly<Record<string, GroundPainter>> = { lawn, path, pad, ruts, lake };
