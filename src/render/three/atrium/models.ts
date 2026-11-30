import * as THREE from 'three';
import { type Model, ModelBuilder, tint } from '../kit';
import { CARD_SIZE, WALL_HEIGHT } from '../layout';
import { COLOR } from '../palette';
import { framed, text } from '../roomModels/basement';
import { lower } from '../roomModels/reorg';
import { YOTTA_VIOLET } from '../roomModels/tower';
import { hash01 } from '../setDressing/midRise';
import { ticketModel } from '../ticketModels';
import { CAMPUS_GROUND_Y } from './levels';
import { type AtriumPlan, type AtriumSide, BRIDGE_DEPTH } from './plan';

/**
 * The atrium's models (5-1 The Atrium): MONOLITH's marble lobby a storey
 * down, the wings' glass-and-oak façades going down to it, the glass end
 * walls, the bridges' undersides, the railings, and the story pieces on the
 * lobby floor. Built from the kit, most of them in world space from the
 * atrium's plan (placed once at the origin), so the static atrium is a few
 * draw calls.
 */

type V3 = [number, number, number];

// ---- Colours ----

/** MONOLITH's lobby marble: cool, well darker than the play floor (it lies a storey down in its shade), lighter joints, grey veins. */
export const MARBLE = 0x5a626c;
const MARBLE_ALT = 0x545b65;
const MARBLE_JOINT = 0x6c757f;
const MARBLE_VEIN = 0x484f58;
/** MONOLITH's black: granite, lacquer, the old belts' frames. */
export const MONO_BLACK = 0x26292f;
const BASALT = 0x3c4148;
const BASALT_DARK = 0x31353b;
const BRASS = 0xb89448;
const OAK = 0xb39570;
const OAK_DARK = 0x8a7052;
const CONCRETE = 0xa9a59c;
const GLASS = COLOR.glassClear;
/** The railings' glass, smoked so the drop behind it stays dark instead of reading as a display case. */
const RAIL_GLASS = 0x56666f;
const OFFICE_DARK = 0x2a3038;
const STEEL_DARK = 0x4b525b;
const STEEL_MID = 0x6b737c;
const STEEL_LIGHT = 0x8f98a2;
/** The old mail belts' frame: MONOLITH grey-blue, worn. */
const BELT_FRAME = 0x434b57;
const BELT_LIP = 0x56606c;
const RUBBER = 0x22252b;
const CREAM = 0xe8e2d0;
const VELVET = 0x8a2430;
/** Mom's wagon: a muted beige, so the exhibit far below never outshines the stations. */
const BEIGE = 0xa89878;
const LEAF_DEEP = 0x24532e;
const LEAF_MID = 0x2f6a38;
const LEAF_TOP = 0x41813f;
const BARK = 0x8a7d6e;
const PAVING = 0xa8a49a;
const PAVING_JOINT = 0x969287;

// ---- Helpers ----

/** A box from `a` to `c` (a beam, a strut), `t` thick. */
function bar(b: ModelBuilder, a: V3, c: V3, t: number, color: number): void {
  const d = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
  const len = d.length();
  const g = new THREE.BoxGeometry(t, len, t);
  g.applyQuaternion(
    new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()),
  );
  b.add(g, color, { at: [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2] });
}

/** A flat box with square edges (a panel, a stripe). */
function flat(b: ModelBuilder, w: number, h: number, d: number, color: number, at: V3, rot?: V3) {
  b.box(w, h, d, color, rot ? { at, rot } : { at }, 0);
}

/** A glowing box (a lit sign, an LED strip). */
function glowBox(b: ModelBuilder, w: number, h: number, d: number, color: number, at: V3) {
  b.add(new THREE.BoxGeometry(w, h, d), color, { at }, 'glow');
}

/** Scales a built model about its origin. */
export function scaled(model: Model, s: number): Model {
  for (const g of [model.body, model.glow, model.glass]) g?.scale(s, s, s);
  return model;
}

// ---- The lobby floor ----

/**
 * The lobby floor under the whole atrium: big marble slabs (per-slab tone,
 * light joints, a grey vein now and then), cooler and darker than the play
 * floor; a darker border along the walls so the floor reads as a room far
 * below. World space; its top at the plan's floor.
 */
export function lobbyFloorModel(plan: AtriumPlan): Model {
  const b = new ModelBuilder();
  const y = plan.floorY;
  const slab = 0.8;
  const w = plan.x1 - plan.x0;
  const d = plan.front - plan.back;
  // The ground under it all (so no seam ever shows through).
  flat(b, w, 0.06, d, MARBLE_JOINT, [
    (plan.x0 + plan.x1) / 2,
    y - 0.04,
    (plan.back + plan.front) / 2,
  ]);
  for (let z = plan.back; z < plan.front - 0.01; z += slab)
    for (let x = plan.x0; x < plan.x1 - 0.01; x += slab) {
      const sw = Math.min(slab, plan.x1 - x);
      const sd = Math.min(slab, plan.front - z);
      const h = hash01(x * 3, z * 3, 5);
      const edge = x < plan.x0 + 0.1 || x + sw > plan.x1 - 0.1;
      const base = edge ? tint(BASALT, 0.12) : h > 0.5 ? MARBLE : MARBLE_ALT;
      const c = tint(base, (hash01(x * 3, z * 3, 9) - 0.5) * 0.08);
      flat(b, sw - 0.025, 0.02, sd - 0.025, c, [x + sw / 2, y - 0.01, z + sd / 2]);
      // A grey vein across one slab in three.
      if (!edge && h < 0.33)
        flat(
          b,
          sw * 0.8,
          0.002,
          0.018,
          MARBLE_VEIN,
          [x + sw / 2, y + 0.001, z + sd * (0.3 + h)],
          [0, (h - 0.16) * 3, 0],
        );
    }
  return b.build();
}

/**
 * MONOLITH's compass rose, inlaid in the marble: a brass ring, an
 * eight-pointed star in black and white stone, an M at its heart. Flat, its
 * middle at the origin, radius about `r`.
 */
export function compassRoseModel(r = 0.82): Model {
  const b = new ModelBuilder();
  b.add(new THREE.RingGeometry(r * 0.92, r, 48).rotateX(-Math.PI / 2), BRASS, {
    at: [0, 0.004, 0],
  });
  b.add(new THREE.RingGeometry(r * 0.6, r * 0.63, 40).rotateX(-Math.PI / 2), BRASS, {
    at: [0, 0.005, 0],
  });
  b.add(new THREE.CircleGeometry(r * 0.92, 48).rotateX(-Math.PI / 2), 0x8f959b, {
    at: [0, 0.002, 0],
  });
  // The star: long points north, south, east and west, short ones between.
  for (let k = 0; k < 8; k++) {
    const long = k % 2 === 0;
    const len = long ? r * 0.9 : r * 0.55;
    const a = (k * Math.PI) / 4;
    for (const side of [-1, 1]) {
      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      shape.lineTo(side * (long ? 0.13 : 0.09) * r, 0);
      shape.lineTo(0, len);
      shape.lineTo(0, 0);
      const g = new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2).rotateY(-a);
      b.add(g, side < 0 ? MONO_BLACK : 0xb4b6b4, { at: [0, 0.006, 0] });
    }
  }
  b.add(new THREE.CircleGeometry(r * 0.16, 24).rotateX(-Math.PI / 2), MONO_BLACK, {
    at: [0, 0.008, 0],
  });
  // The M, MONOLITH's own mark, in brass.
  const fb = framed(b, [0, 0.009, 0], [-Math.PI / 2, 0, 0]);
  text(fb, 'M', 0, 0, 0, r * 0.05, BRASS, 0.002);
  return b.build();
}

/** YOTTA's violet rug thrown over half the rose: `yotta.` in white, a fringe at the ends. */
export function yottaRugModel(): Model {
  const b = new ModelBuilder();
  flat(b, 1.5, 0.018, 0.95, YOTTA_VIOLET, [0, 0.012, 0]);
  flat(b, 1.38, 0.004, 0.83, tint(YOTTA_VIOLET, 0.1), [0, 0.022, 0]);
  const fb = framed(b, [0, 0.026, 0.05], [-Math.PI / 2, 0, 0]);
  lower(fb, 0, 0, 0, 0.055, 0xf4f2fa);
  for (const x of [-0.76, 0.76])
    for (let k = 0; k < 9; k++) flat(b, 0.05, 0.006, 0.02, CREAM, [x, 0.008, -0.4 + k * 0.1]);
  // One corner kicked up.
  flat(b, 0.26, 0.016, 0.22, tint(YOTTA_VIOLET, -0.2), [0.66, 0.05, 0.4], [0.5, 0.6, 0.2]);
  return b.build();
}

// ---- Walls ----

/**
 * The atrium's back end, facing the camera at `plan.back`: the lobby storey
 * in dark basalt panels with brass reveals and a slab edge at the floor's
 * level, then glass and oak fins up to the wings' wall height.
 */
export function backWallModel(plan: AtriumPlan): Model {
  const b = new ModelBuilder();
  const z = plan.back;
  const y0 = plan.floorY;
  const w = plan.x1 - plan.x0;
  const cx = (plan.x0 + plan.x1) / 2;
  const h = -y0;
  // The lobby storey: basalt panels, darker near the floor.
  flat(b, w, h, 0.12, BASALT_DARK, [cx, y0 + h / 2, z - 0.06]);
  const panels = Math.round(w / 0.8);
  for (let k = 0; k < panels; k++) {
    const x = plan.x0 + (k + 0.5) * (w / panels);
    const shade = (hash01(k, 3, 7) - 0.5) * 0.06;
    flat(b, w / panels - 0.03, h * 0.62, 0.02, tint(BASALT, shade), [x, y0 + h * 0.62, z + 0.01]);
    flat(b, w / panels - 0.03, h * 0.28, 0.02, tint(BASALT_DARK, shade), [
      x,
      y0 + h * 0.15,
      z + 0.01,
    ]);
    flat(b, 0.02, h * 0.92, 0.01, BRASS, [x - w / panels / 2, y0 + h * 0.48, z + 0.02]);
  }
  // A skirting of black granite, and the floor slab's edge in concrete.
  flat(b, w, 0.08, 0.05, MONO_BLACK, [cx, y0 + 0.04, z + 0.03]);
  flat(b, w, 0.2, 0.16, CONCRETE, [cx, -0.1, z]);
  // Up top: glass between oak fins, a concrete coping.
  const top = WALL_HEIGHT;
  // Smoked glass, so Prod's crown and the sunbeams in front of it read against it.
  b.pane(w, top, 0.03, 0x4f5f6b, { at: [cx, top / 2, z] });
  for (let x = plan.x0; x <= plan.x1 + 0.01; x += 0.5)
    b.box(0.06, top, 0.14, OAK_DARK, { at: [x, top / 2, z + 0.02] }, 0.01);
  flat(b, w + 0.1, 0.08, 0.24, CONCRETE, [cx, top + 0.04, z]);
  return b.build();
}

/**
 * The long sides, facing into the atrium: under a wing, its inner façade a
 * storey down (glass between oak fins, the lit offices behind, the slab's
 * edge on top); where the atrium meets the outside, tall glass from the
 * lobby up to the wings' wall height.
 */
export function sidesModel(plan: AtriumPlan): Model {
  const b = new ModelBuilder();
  for (const s of plan.sides) side(b, plan, s);
  return b.build();
}

function side(b: ModelBuilder, plan: AtriumPlan, s: AtriumSide): void {
  const y0 = plan.floorY;
  const len = s.z1 - s.z0;
  const cz = (s.z0 + s.z1) / 2;
  const x = s.x;
  const inward = s.facing * 0.04;
  const top = s.kind === 'glass' ? WALL_HEIGHT : -0.45;
  const h = top - y0;
  // Dark offices behind the glass, the glass itself, oak fins every half tile.
  if (s.kind === 'wing') {
    flat(b, 0.1, h, len, OFFICE_DARK, [x - s.facing * 0.08, y0 + h / 2, cz]);
    // Lit desks and a lamp now and then in the offices behind.
    for (let z = s.z0 + 0.25; z < s.z1; z += 0.5)
      if (hash01(x, z * 2, 11) > 0.45)
        glowBox(b, 0.01, 0.12, 0.3, 0xf1dcae, [x - s.facing * 0.025, y0 + 1.05, z]);
    flat(b, 0.08, 0.22, len, CONCRETE, [x + inward, -0.45 - 0.11, cz]);
    flat(b, 0.06, 0.1, len, MONO_BLACK, [x + inward, y0 + 0.05, cz]);
  }
  b.pane(0.03, h, len, GLASS, { at: [x, y0 + h / 2, cz] });
  // The oak fins sink darker toward the lobby floor, so the drop reads as deep.
  for (let z = s.z0; z <= s.z1 + 0.01; z += 1) fin(b, x + inward, y0, h, z, 0.1, 0.05);
  if (s.kind === 'glass') flat(b, 0.24, 0.08, len + 0.1, CONCRETE, [x, top + 0.04, cz]);
}

/**
 * A fin up a façade of the drop, `h` high from `y0`: dark oak in the bottom
 * storey's shade, lighter oak up toward the play floor.
 */
function fin(b: ModelBuilder, x: number, y0: number, h: number, z: number, w: number, d: number) {
  const steps = [
    { to: 0.4, color: tint(OAK_DARK, -0.35) },
    { to: 0.7, color: tint(OAK_DARK, -0.12) },
    { to: 1, color: OAK },
  ];
  let from = 0;
  for (const { to, color } of steps) {
    const lo = y0 + h * from;
    const hi = Math.min(y0 + h * to, y0 + h);
    b.box(w, hi - lo, d, color, { at: [x, (lo + hi) / 2, z] }, 0.01);
    from = to;
  }
}

/**
 * The atrium's front end at the map's front edge, facing the camera: tall
 * glass between oak fins from the lobby up to the floor's level, a concrete
 * coping, a `yotta.` vinyl on the glass by the doors.
 */
export function frontWallModel(plan: AtriumPlan): Model {
  const b = new ModelBuilder();
  const z = plan.front;
  const y0 = plan.floorY;
  const w = plan.x1 - plan.x0;
  const cx = (plan.x0 + plan.x1) / 2;
  const top = 0.02;
  const h = top - y0;
  b.pane(w, h, 0.03, GLASS, { at: [cx, y0 + h / 2, z] });
  for (let x = plan.x0; x <= plan.x1 + 0.01; x += 0.5)
    b.box(0.07, h, 0.1, tint(OAK_DARK, -0.2), { at: [x, y0 + h / 2, z + 0.03] }, 0.01);
  // A transom at the lawn's height, the coping on top.
  flat(b, w, 0.06, 0.08, STEEL_DARK, [cx, CAMPUS_GROUND_Y + 1.0, z + 0.04]);
  flat(b, w + 0.08, 0.1, 0.22, CONCRETE, [cx, top + 0.05, z]);
  // YOTTA's vinyl on the glass, and the doors' brushed handles.
  flat(b, 0.42, 0.16, 0.006, YOTTA_VIOLET, [cx - 0.55, CAMPUS_GROUND_Y + 0.62, z + 0.03]);
  lower(b, cx - 0.55, CAMPUS_GROUND_Y + 0.62, z + 0.034, 0.018, 0xf4f2fa);
  for (const dx of [-0.08, 0.08])
    flat(b, 0.02, 0.36, 0.03, STEEL_LIGHT, [cx + dx, CAMPUS_GROUND_Y + 0.5, z + 0.05]);
  return b.build();
}

/**
 * The strip of campus in front of and behind the atrium, at the lawn's level
 * (the World keeps out of the atrium's strip): pale paving with joints, a
 * granite kerb along the glass. No doormat: the front doors sit under the
 * pause hint.
 */
export function pavingModel(plan: AtriumPlan, z0: number, z1: number): Model {
  const b = new ModelBuilder();
  const y = CAMPUS_GROUND_Y;
  const w = plan.x1 - plan.x0;
  const cx = (plan.x0 + plan.x1) / 2;
  flat(b, w + 0.02, 0.05, z1 - z0, PAVING_JOINT, [cx, y - 0.025, (z0 + z1) / 2]);
  const step = 0.5;
  for (let z = z0; z < z1 - 0.01; z += step)
    for (let x = plan.x0; x < plan.x1 - 0.01; x += step) {
      const sw = Math.min(step, plan.x1 - x);
      const sd = Math.min(step, z1 - z);
      const c = tint(PAVING, (hash01(x * 4, z * 4, 13) - 0.5) * 0.08);
      flat(b, sw - 0.02, 0.02, sd - 0.02, c, [x + sw / 2, y + 0.005, z + sd / 2]);
    }
  return b.build();
}

/** The World's autumn lawn, so the strip behind the atrium meets it without a seam. */
const LAWN_GREEN = 0x7e8762;
const LEAVES = [0xc8742e, 0xd89a3a, 0xa8552a, 0xe0b04a];

/**
 * The strip of campus behind the atrium's back end, at the lawn's level: the
 * World's autumn lawn in mowing stripes with fallen leaves, a paved path up
 * the middle to the atrium's back doors.
 */
export function backLawnModel(plan: AtriumPlan, z0: number, z1: number): Model {
  const b = new ModelBuilder();
  const y = CAMPUS_GROUND_Y;
  const w = plan.x1 - plan.x0;
  const cx = (plan.x0 + plan.x1) / 2;
  flat(b, w + 0.02, 0.004, z1 - z0, LAWN_GREEN, [cx, y + 0.0, (z0 + z1) / 2]);
  for (let x = Math.ceil(plan.x0 / 1.2) * 1.2; x < plan.x1; x += 1.2)
    flat(b, Math.min(0.6, plan.x1 - x), 0.003, z1 - z0, tint(LAWN_GREEN, 0.025), [
      x + 0.3,
      y + 0.003,
      (z0 + z1) / 2,
    ]);
  for (let k = 0; k < Math.floor(w * (z1 - z0) * 2.2); k++) {
    const x = plan.x0 + hash01(k, 3, 51) * w;
    const z = z0 + hash01(k, 5, 51) * (z1 - z0);
    const c = LEAVES[k % LEAVES.length] ?? LAWN_GREEN;
    flat(b, 0.07, 0.003, 0.05, tint(c, -0.08), [x, y + 0.006, z], [0, hash01(k, 9, 51) * 3, 0]);
  }
  // The path: pale pavers with darker kerbs.
  const pw = 1.1;
  flat(b, pw + 0.08, 0.012, z1 - z0, 0x8f897d, [cx, y + 0.006, (z0 + z1) / 2]);
  for (let z = z0; z < z1 - 0.01; z += 0.5)
    flat(b, pw - 0.03, 0.014, 0.47, tint(0xb4ada0, (hash01(z * 4, 1, 53) - 0.5) * 0.08), [
      cx,
      y + 0.008,
      z + 0.25,
    ]);
  return b.build();
}

// ---- Bridges: their faces over the drop ----

/**
 * The front face of a belt's bridge over the drop, `w` long (centred on x):
 * a steel Warren truss as deep as the floor slab, its top and bottom chords
 * lighter, a cable tray slung under it; with `sign`, MONOLITH's enamel
 * plate on it (`MONOLITH INTERNAL MAIL`, a violet `yotta.` sticker slapped
 * over the M). Faces +z, its back at z = 0, the floor's level at y = 0.
 */
export function beltTrussModel(w: number, sign: boolean): Model {
  const b = new ModelBuilder();
  const d = BRIDGE_DEPTH.belt;
  const z = 0.012;
  flat(b, w, d, 0.02, 0x2e333a, [0, -d / 2, z - 0.01]);
  flat(b, w, 0.06, 0.07, STEEL_MID, [0, -0.03, z + 0.03]);
  flat(b, w, 0.06, 0.07, STEEL_MID, [0, -d + 0.03, z + 0.03]);
  const bays = Math.max(2, Math.round(w / 0.5));
  for (let k = 0; k < bays; k++) {
    const xa = -w / 2 + (k * w) / bays;
    const xb = xa + w / bays;
    const up = k % 2 === 0;
    bar(
      b,
      [xa, up ? -d + 0.05 : -0.05, z + 0.03],
      [xb, up ? -0.05 : -d + 0.05, z + 0.03],
      0.04,
      STEEL_DARK,
    );
    flat(b, 0.045, d - 0.12, 0.05, STEEL_DARK, [xa, -d / 2, z + 0.03]);
    // Rivets along the chords.
    for (const y of [-0.03, -d + 0.03])
      flat(b, 0.025, 0.025, 0.01, STEEL_LIGHT, [xa + 0.06, y, z + 0.07]);
  }
  if (sign) {
    const sx = -0.1;
    const sy = -d / 2;
    const px = 0.05;
    flat(b, 3.1, d - 0.02, 0.03, 0x1f2a3a, [sx, sy, z + 0.08]);
    flat(b, 3.14, 0.018, 0.035, BRASS, [sx, sy + d / 2 - 0.01, z + 0.08]);
    flat(b, 3.14, 0.018, 0.035, BRASS, [sx, sy - d / 2 + 0.01, z + 0.08]);
    const mx = sx - 0.5;
    text(b, 'MONOLITH', mx, sy, z + 0.096, px, CREAM);
    text(b, 'INTERNAL MAIL', sx + 0.95, sy, z + 0.096, 0.024, CREAM);
    // The sticker over the M, a little crooked.
    const m = mx - (31 / 2) * px + 1.5 * px;
    const fb = framed(b, [m + 0.03, sy + 0.01, z + 0.104], [0, 0, 0.12]);
    flat(fb, 0.34, 0.22, 0.004, YOTTA_VIOLET, [0, 0, 0]);
    lower(fb, 0, 0, 0.002, 0.022, 0xf6f4fb);
  } else {
    // A stencilled number plate and a sticker, small.
    flat(b, 0.5, 0.16, 0.02, 0x1f2a3a, [-w / 2 + 0.5, -d / 2, z + 0.075]);
    text(b, 'M-02', -w / 2 + 0.5, -d / 2, z + 0.086, 0.022, CREAM);
    flat(b, 0.2, 0.12, 0.004, YOTTA_VIOLET, [w / 2 - 0.6, -d / 2, z + 0.08], [0, 0, -0.2]);
  }
  return b.build();
}

/**
 * The skybridge's front face, `w` long: a slim brushed-steel edge beam, a
 * row of oak fins hanging under it, a light line. Faces +z.
 */
export function skybridgeEdgeModel(w: number): Model {
  const b = new ModelBuilder();
  const z = 0.012;
  const d = BRIDGE_DEPTH.skybridge;
  flat(b, w, d, 0.02, 0x30353c, [0, -d / 2, z - 0.01]);
  flat(b, w, 0.13, 0.05, STEEL_LIGHT, [0, -0.065, z + 0.02]);
  glowBox(b, w * 0.96, 0.016, 0.012, 0xfff0d0, [0, -0.14, z + 0.05]);
  for (let x = -w / 2 + 0.125; x < w / 2; x += 0.25)
    b.box(0.045, d - 0.15, 0.06, OAK, { at: [x, -0.15 - (d - 0.15) / 2, z + 0.03] }, 0.01);
  return b.build();
}

/**
 * The travelator's front face, `w` long: brushed cladding over the slab's
 * edge with a thin light line along its foot. Faces +z.
 */
export function travelatorEdgeModel(w: number): Model {
  const b = new ModelBuilder();
  const z = 0.012;
  const d = BRIDGE_DEPTH.travelator;
  flat(b, w, d, 0.02, 0x4a515a, [0, -d / 2, z - 0.01]);
  flat(b, w, d - 0.08, 0.03, STEEL_MID, [0, -(d - 0.08) / 2, z + 0.01]);
  for (let x = -w / 2 + 0.5; x < w / 2; x += 1)
    flat(b, 0.012, d - 0.08, 0.035, STEEL_DARK, [x, -(d - 0.08) / 2, z + 0.012]);
  glowBox(b, w * 0.98, 0.02, 0.012, 0xd8f0ff, [0, -d + 0.06, z + 0.03]);
  flat(b, w, 0.04, 0.05, STEEL_DARK, [0, -d + 0.02, z + 0.02]);
  return b.build();
}

/** A slim steel column from the lawn up under the travelator's edge, at the origin (its top at the floor's level). */
export function travelatorColumnModel(): Model {
  const h = -CAMPUS_GROUND_Y - 0.45;
  return new ModelBuilder()
    .cylinder(0.06, 0.06, h, STEEL_MID, { at: [0, -0.45 - h / 2, 0] }, 12)
    .box(0.24, 0.04, 0.24, STEEL_DARK, { at: [0, CAMPUS_GROUND_Y + 0.02, 0] }, 0)
    .build();
}

/**
 * The glass railing along a gap's edge where it meets floor (no higher
 * than 0.4), on the floor side, facing the gap (+z), as `MapView`'s: a
 * clear pane, a brushed top rail, steel posts.
 */
export function railingModel(): Model {
  const b = new ModelBuilder();
  b.pane(1, 0.3, 0.025, RAIL_GLASS, { at: [0, 0.2, 0.47] });
  b.box(1.0, 0.035, 0.05, 0xc2cad2, { at: [0, 0.375, 0.47] }, 0);
  for (const x of [-0.48, 0.48]) b.box(0.04, 0.39, 0.04, STEEL_MID, { at: [x, 0.195, 0.47] }, 0);
  return b.build();
}

/** How far the balustrade's glass and handrail stand out past its skirt. */
const BALUSTRADE_OUT = 0.08;
/** The balustrade's handrail: dark grey rubber, not black, so it doesn't cut a line across the frame. */
const HANDRAIL = 0x3a3d44;

/** The travelator's low glass balustrade on its outer side, one tile (no higher than 0.6), facing +z. */
export function balustradeModel(): Model {
  const b = new ModelBuilder();
  const z = 0.46;
  // The steel skirt, the glass, the dark rubber handrail on its brushed carrier, set out past the
  // skirt and low, so on screen it runs below the tread's chevrons instead of across their tips.
  const rail = z + BALUSTRADE_OUT;
  b.box(1.0, 0.07, 0.08, STEEL_MID, { at: [0, 0.035, z] }, 0.01);
  b.pane(1.0, 0.19, 0.025, RAIL_GLASS, { at: [0, 0.165, rail - 0.02] });
  flat(b, 1.0, 0.015, 0.04, STEEL_LIGHT, [0, 0.265, rail]);
  b.box(1.0, 0.04, 0.06, HANDRAIL, { at: [0, 0.29, rail] }, 0.015);
  return b.build();
}

/** A newel at a balustrade's end: the handrail turning down round a brushed post, facing +z. */
export function newelModel(): Model {
  const b = new ModelBuilder();
  const z = 0.46 + BALUSTRADE_OUT;
  b.box(0.1, 0.29, 0.1, STEEL_LIGHT, { at: [0, 0.145, z] }, 0.02);
  b.add(new THREE.TorusGeometry(0.07, 0.02, 8, 16, Math.PI), HANDRAIL, {
    at: [0, 0.24, z],
    rot: [0, Math.PI / 2, 0],
  });
  return b.build();
}

/** A comb plate where a travelator meets still floor: brushed steel, its yellow comb, facing +z (the tread behind it, −z). */
export function combPlateModel(): Model {
  const b = new ModelBuilder();
  flat(b, 0.9, 0.02, 0.16, STEEL_LIGHT, [0, 0.012, 0.42]);
  flat(b, 0.9, 0.022, 0.035, 0xe0b83a, [0, 0.013, 0.33]);
  for (let x = -0.42; x <= 0.42; x += 0.06) flat(b, 0.02, 0.016, 0.05, 0xe0b83a, [x, 0.012, 0.29]);
  // The side skirts' brushed ends.
  for (const x of [-0.46, 0.46]) flat(b, 0.06, 0.05, 0.2, STEEL_MID, [x, 0.025, 0.4]);
  return b.build();
}

/** A travelator tile's side skirts, along z (the way it runs): brushed, a yellow safety line. */
export function treadSkirtModel(): Model {
  const b = new ModelBuilder();
  for (const x of [-0.465, 0.465]) {
    flat(b, 0.06, 0.045, 1.0, STEEL_MID, [x, 0.022, 0]);
    flat(b, 0.012, 0.004, 1.0, 0xe0b83a, [x - Math.sign(x) * 0.036, 0.008, 0]);
  }
  return b.build();
}

// ---- MONOLITH's old mail belts ----

/**
 * A mail belt's body, facing its way (+z), its running top at 0.55
 * (`MapView`'s chevrons lie on it): a steel grating deck over the tile,
 * short legs, MONOLITH grey-blue side channels with a lighter lip and
 * bolts, low guard strips, the dark rubber bed. `end` adds the drum and
 * yellow bearing housings at that end (−1 the tail, +1 the head).
 * `face` is the side the camera sees (−1 local −x, +1 local +x), which gets
 * the stencil stripes.
 */
export function beltBodyModel(end: -1 | 0 | 1, face: -1 | 1): Model {
  const b = new ModelBuilder();
  // The grating deck, covering the floor tile: dark, with slots.
  flat(b, 1.0, 0.03, 1.0, 0x30353c, [0, 0.015, 0]);
  for (let z = -0.42; z <= 0.42; z += 0.12) flat(b, 0.92, 0.004, 0.03, 0x24282e, [0, 0.032, z]);
  for (const sx of [-1, 1]) {
    const x = sx * 0.355;
    // Legs and a cross brace.
    for (const z of [-0.36, 0.36]) flat(b, 0.06, 0.22, 0.06, 0x353a42, [x, 0.14, z]);
    flat(b, 0.04, 0.04, 0.78, 0x353a42, [x, 0.1, 0]);
    // The channel, its lip, bolts along it.
    b.box(0.08, 0.27, 1.0, BELT_FRAME, { at: [x, 0.385, 0] }, 0.01);
    flat(b, 0.09, 0.02, 1.0, BELT_LIP, [x, 0.528, 0]);
    for (const z of [-0.3, 0.1, 0.4])
      flat(b, 0.012, 0.024, 0.024, 0x8a929b, [x + sx * 0.045, 0.45, z]);
    // A low guard strip, no higher than a ticket's edge.
    flat(b, 0.02, 0.05, 1.0, 0x2a2e35, [sx * 0.33, 0.56, 0]);
  }
  // The camera side's stencil: two worn cream stripes and a tile code block.
  const cx = face * 0.399;
  flat(b, 0.004, 0.03, 0.62, tint(CREAM, -0.18), [cx, 0.43, 0]);
  flat(b, 0.004, 0.012, 0.62, tint(CREAM, -0.18), [cx, 0.39, 0]);
  // The bed under the chevrons.
  flat(b, 0.64, 0.07, 1.0, RUBBER, [0, 0.513, 0]);
  if (end !== 0) {
    const z = end * 0.44;
    b.cylinder(0.05, 0.05, 0.7, STEEL_LIGHT, { at: [0, 0.5, z], rot: [0, 0, Math.PI / 2] }, 14);
    for (const sx of [-1, 1]) flat(b, 0.1, 0.12, 0.14, 0xd0a632, [sx * 0.375, 0.47, z]);
  }
  return b.build();
}

// ---- The lobby's story pieces ----

/**
 * Prod's planter and trunk: a big round board-formed concrete planter, a
 * brass plaque (`PROD – EST. GARAGE`), dark soil and moss, three braided grey
 * stems rising into the crown's height. Its foot at the origin.
 */
export function prodTrunkModel(): Model {
  const b = new ModelBuilder();
  const r = 0.6;
  const pot = 0x8c8880;
  b.cylinder(r, r * 0.94, 0.55, pot, { at: [0, 0.275, 0] }, 32);
  b.cylinder(r * 1.04, r * 1.04, 0.06, tint(pot, 0.08), { at: [0, 0.56, 0] }, 32);
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    flat(
      b,
      0.012,
      0.5,
      0.02,
      tint(pot, -0.1),
      [Math.sin(a) * r * 0.97, 0.27, Math.cos(a) * r * 0.97],
      [0, a, 0],
    );
  }
  b.cylinder(r * 0.94, r * 0.94, 0.04, 0x3a2e24, { at: [0, 0.56, 0] }, 28);
  for (const [x, z] of [
    [0.35, 0.3],
    [-0.4, 0.2],
    [0.1, -0.45],
  ] as const)
    b.sphere(0.12, 0x4a6a3a, { at: [x, 0.58, z] }, [1.4, 0.3, 1.1]);
  // The plaque on the front.
  flat(b, 0.34, 0.14, 0.02, BRASS, [0, 0.32, r * 0.97]);
  text(b, 'PROD', 0, 0.345, r * 0.97 + 0.011, 0.012, 0x4a3a1a);
  text(b, 'EST. GARAGE', 0, 0.3, r * 0.97 + 0.011, 0.007, 0x4a3a1a);
  // Three braided stems, leaning apart as they rise.
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2 + 0.4;
    const top: V3 = [Math.sin(a) * 0.32, 3.55, Math.cos(a) * 0.22];
    bar(
      b,
      [Math.sin(a) * 0.08, 0.5, Math.cos(a) * 0.08],
      [Math.sin(a + 0.8) * 0.12, 1.6, Math.cos(a + 0.8) * 0.1],
      0.13,
      BARK,
    );
    bar(b, [Math.sin(a + 0.8) * 0.12, 1.6, Math.cos(a + 0.8) * 0.1], top, 0.1, tint(BARK, 0.06));
    // A side branch each.
    bar(
      b,
      [Math.sin(a + 0.8) * 0.12, 2.3, Math.cos(a + 0.8) * 0.1],
      [Math.sin(a) * 0.75, 3.25, Math.cos(a) * 0.4],
      0.06,
      BARK,
    );
  }
  return b.build();
}

/**
 * Prod's crown: a big evergreen fig, lush and deep green, clumps over a
 * broad dome with sunlit tops; its pivot (where it sways about) at the
 * origin, the trunk's top. `rx`/`rz` its reach.
 */
export function prodCrownModel(rx = 1.1, rz = 1.0): Model {
  const b = new ModelBuilder();
  // Leaf masses round a dome, one on top; each a dark core with glossy clusters over its top.
  const masses: [number, number, number, number][] = [[0.05, 1.0, -0.05, 0.5]];
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + 0.3;
    const out = 0.68 + hash01(k, 4, 21) * 0.18;
    masses.push([
      Math.cos(a) * rx * out,
      0.35 + hash01(k, 5, 21) * 0.35,
      Math.sin(a) * rz * out,
      0.4 + hash01(k, 6, 21) * 0.12,
    ]);
  }
  masses.push([0.0, 0.62, 0.0, 0.62]);
  masses.forEach(([x, y, z, r], m) => {
    b.sphere(r, LEAF_DEEP, { at: [x, y, z] }, [1.15, 0.72, 1.05]);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + m;
      const rr = r * (0.45 + hash01(m, k, 23) * 0.3);
      const c = hash01(m, k, 29);
      b.sphere(
        r * (0.36 + hash01(k, m, 31) * 0.16),
        c > 0.66 ? LEAF_TOP : c > 0.25 ? LEAF_MID : LEAF_DEEP,
        {
          at: [x + Math.cos(a) * rr, y + r * 0.32 + hash01(m, k, 37) * 0.12, z + Math.sin(a) * rr],
        },
        [1.2, 0.6, 1.0],
      );
    }
    // A glossy highlight on top.
    b.sphere(r * 0.24, 0x5f9e55, { at: [x + 0.05, y + r * 0.6, z + 0.06] }, [1.3, 0.45, 1]);
  });
  // Big single leaves round the rim, drooping, to break the outline.
  for (let k = 0; k < 22; k++) {
    const a = (k / 22) * Math.PI * 2 + hash01(k, 7, 41) * 0.2;
    const out = 1.04 + hash01(k, 8, 41) * 0.12;
    const y = 0.28 + hash01(k, 9, 41) * 0.4;
    b.sphere(
      0.12,
      k % 3 === 0 ? LEAF_TOP : LEAF_MID,
      {
        at: [Math.cos(a) * rx * out, y, Math.sin(a) * rz * out],
      },
      [1.5, 0.22, 0.85],
    );
  }
  // Under-shade, so the crown reads round from below.
  b.sphere(rx * 0.85, 0x1e4428, { at: [0, 0.25, 0] }, [1, 0.3, rz / rx]);
  return b.build();
}

/**
 * MONOLITH's reception desk, `w` long, facing the camera: black granite
 * with `MONOLITH` carved in brass along its front, YOTTA's violet `yotta.`
 * vinyl slapped over half of it, a white marble top with a monitor, a
 * bell and a visitor book. Its foot at the origin.
 */
export function receptionDeskModel(w = 2.1): Model {
  const b = new ModelBuilder();
  const h = 0.48;
  const d = 0.5;
  b.box(w, h, d, MONO_BLACK, { at: [0, h / 2, 0] }, 0.03);
  b.box(w + 0.06, 0.05, d + 0.08, 0xdedcd6, { at: [0, h + 0.025, 0.02] }, 0.015);
  // The raised transaction ledge at the back.
  b.box(w, 0.12, 0.12, 0x34373d, { at: [0, h + 0.1, -0.2] }, 0.02);
  text(b, 'MONOLITH', -0.18, h * 0.55, d / 2 + 0.001, 0.045, BRASS, 0.006);
  // The vinyl over the right half, a corner peeling.
  const fb = framed(b, [0.38, h * 0.52, d / 2 + 0.012], [0, 0, -0.04]);
  flat(fb, 0.66, 0.3, 0.004, YOTTA_VIOLET, [0, 0, 0]);
  lower(fb, 0, -0.01, 0.002, 0.03, 0xf6f4fb);
  flat(fb, 0.08, 0.06, 0.004, tint(YOTTA_VIOLET, 0.3), [0.31, 0.13, 0.008], [0, 0, 0.6]);
  // Monitor, bell, book, a mug.
  b.box(0.36, 0.22, 0.03, 0x1c1f24, { at: [-0.5, h + 0.2, -0.12] }, 0.01);
  b.screen(0.32, 0.18, 0x6a8ab0, { at: [-0.5, h + 0.2, -0.104] });
  b.cylinder(0.05, 0.06, 0.05, BRASS, { at: [0.3, h + 0.075, 0.12] }, 12);
  flat(b, 0.24, 0.03, 0.17, 0x6a2a2a, [0.62, h + 0.065, 0.08], [0, 0.2, 0]);
  b.cylinder(0.035, 0.03, 0.08, YOTTA_VIOLET, { at: [-0.85, h + 0.09, 0.1] }, 10);
  return b.build();
}

/**
 * The plan in MONOLITH's lobby as a big framed print: a gilt frame, a cream
 * mount, `1. BUILD IT  2. ???  3. PROFIT` set like a corporate value, a
 * brass picture light over it. Its middle at the origin, facing +z.
 */
export function planPrintModel(): Model {
  const b = new ModelBuilder();
  const w = 1.25;
  const h = 0.92;
  b.box(w + 0.14, h + 0.14, 0.05, 0xc8a04a, { at: [0, 0, 0.03] }, 0.02);
  flat(b, w + 0.03, h + 0.03, 0.02, 0x9a7a32, [0, 0, 0.058]);
  flat(b, w, h, 0.02, 0xf1ead8, [0, 0, 0.062]);
  flat(b, w * 0.78, h * 0.78, 0.004, 0xfbf8ef, [0, 0, 0.073]);
  text(b, 'THE PLAN', 0, 0.3, 0.076, 0.024, 0x7a6232);
  text(b, '1. BUILD IT', -0.06, 0.12, 0.076, 0.028, 0x2a2d33);
  text(b, '2. ???', -0.2, -0.04, 0.076, 0.028, 0x2a2d33);
  text(b, '3. PROFIT', -0.1, -0.2, 0.076, 0.028, 0x2a2d33);
  // The picture light: a brass hood on an arm, its warm glow on the top edge.
  flat(b, 0.04, 0.16, 0.04, BRASS, [0, h / 2 + 0.14, 0.05]);
  b.cylinder(0.05, 0.06, 0.6, BRASS, { at: [0, h / 2 + 0.2, 0.16], rot: [0, 0, Math.PI / 2] }, 12);
  glowBox(b, 0.52, 0.015, 0.03, 0xffe2a0, [0, h / 2 + 0.16, 0.18]);
  return b.build();
}

/**
 * Mom's beige station wagon, kept for the museum: a long roof with rails,
 * the fake-wood side panels, chrome bumpers, dark glass with a glint, its
 * nose +z, on its plinth (dark stone, a brass edge, the `WHERE IT ALL
 * BEGAN` plaque on its −x long side: the side the camera sees once the
 * exhibit is turned nose east). Velvet ropes on short brass stanchions
 * along the plinth's front only: ropes running toward the camera would
 * stand up on screen as red strokes beside the car.
 */
export function wagonExhibitModel(grow = 0.72): Model {
  const b = new ModelBuilder();
  const s = 0.74;
  const pw = 1.42;
  const pl = 2.5;
  const ph = 0.2;
  // The plinth: dark stone, a brass edge, the plaque on the side the camera sees (−x, which faces +z once turned).
  b.box(pw, ph, pl, BASALT_DARK, { at: [0, ph / 2, 0] }, 0.02);
  flat(b, pw + 0.02, 0.02, pl + 0.02, BRASS, [0, ph - 0.01, 0]);
  const plaque = framed(b, [-pw / 2 - 0.006, ph * 0.5, 0], [0, -Math.PI / 2, 0]);
  flat(plaque, 0.86, 0.12, 0.01, BRASS, [0, 0, 0]);
  text(plaque, 'WHERE IT ALL BEGAN', 0, 0, 0.006, 0.0115, 0x3a2a10);
  // The wagon, a bit under life size so it reads far below.
  const car = framed(b, [0, ph, 0], [0, 0, 0], s);
  wagon(car);
  // Stanchions and velvet ropes along its front (−x, which faces the camera once turned).
  const posts: [number, number][] = [
    [-0.95, -1.5],
    [-0.95, 0],
    [-0.95, 1.5],
  ];
  // Short posts and thin ropes: from the camera, tall ones stand up as red strokes beside the car.
  const post = 0.3;
  for (const [x, z] of posts) {
    b.cylinder(0.1, 0.1, 0.02, BRASS, { at: [x, 0.01, z] }, 14);
    b.cylinder(0.02, 0.02, post, BRASS, { at: [x, post / 2, z] }, 8);
    b.sphere(0.035, BRASS, { at: [x, post + 0.02, z] });
  }
  for (let k = 0; k + 1 < posts.length; k++) {
    const a = posts[k];
    const c = posts[k + 1];
    if (!a || !c) continue;
    const mid: V3 = [(a[0] + c[0]) / 2, post - 0.1, (a[1] + c[1]) / 2];
    bar(b, [a[0], post - 0.02, a[1]], mid, 0.02, VELVET);
    bar(b, mid, [c[0], post - 0.02, c[1]], 0.02, VELVET);
  }
  return scaled(b.build(), grow);
}

/** The wagon itself along z (nose +z), life size, its wheels on y = 0. */
function wagon(b: ModelBuilder): void {
  const paint = BEIGE;
  const glass = 0x2e3a48;
  const glint = 0xa8bccf;
  const chrome = 0xc8ccd0;
  b.box(1.36, 0.4, 2.9, paint, { at: [0, 0.44, 0] }, 0.12);
  // The long cabin, flat to the tailgate: the station wagon's roof.
  b.box(1.22, 0.4, 1.9, paint, { at: [0, 0.8, -0.38] }, 0.08);
  b.box(1.18, 0.05, 1.86, tint(paint, 0.04), { at: [0, 1.0, -0.38] }, 0.02);
  for (const x of [-0.42, 0.42]) flat(b, 0.04, 0.04, 1.7, chrome, [x, 1.05, -0.38]);
  for (const z of [-1.0, 0.25]) flat(b, 0.9, 0.03, 0.04, chrome, [0, 1.06, z]);
  // The windscreen raked to the bonnet, windows down both sides, the tailgate glass.
  b.box(1.1, 0.03, 0.46, glass, { at: [0, 0.82, 0.68], rot: [0.85, 0, 0] }, 0);
  b.box(0.18, 0.03, 0.4, glint, { at: [0.3, 0.83, 0.68], rot: [0.85, 0, 0] }, 0);
  for (const x of [-0.615, 0.615]) {
    flat(b, 0.02, 0.24, 1.66, glass, [x, 0.84, -0.36]);
    for (const z of [0.2, -0.45, -1.0]) flat(b, 0.024, 0.26, 0.05, paint, [x, 0.84, z]);
    // The fake-wood panel along the side.
    flat(b, 0.02, 0.2, 2.5, 0x7a5a3a, [Math.sign(x) * 0.69, 0.44, -0.05]);
    flat(b, 0.022, 0.02, 2.5, tint(0x7a5a3a, 0.25), [Math.sign(x) * 0.69, 0.55, -0.05]);
  }
  flat(b, 1.0, 0.26, 0.02, glass, [0, 0.84, -1.34]);
  // Bumpers, the plate, lights.
  b.box(1.4, 0.1, 0.1, chrome, { at: [0, 0.3, 1.46] }, 0.04);
  b.box(1.4, 0.1, 0.1, chrome, { at: [0, 0.3, -1.46] }, 0.04);
  flat(b, 0.34, 0.09, 0.02, COLOR.white, [0, 0.42, -1.46]);
  for (const sx of [-1, 1]) {
    b.box(0.26, 0.08, 0.05, 0xece4c8, { at: [sx * 0.46, 0.5, 1.45] }, 0.01);
    b.box(0.22, 0.14, 0.05, 0xb8382e, { at: [sx * 0.5, 0.5, -1.45] }, 0.01);
  }
  for (const [x, z] of [
    [-0.66, 0.95],
    [0.66, 0.95],
    [-0.66, -0.95],
    [0.66, -0.95],
  ] as const) {
    b.cylinder(0.23, 0.23, 0.2, COLOR.charcoal, { at: [x, 0.23, z], rot: [0, 0, Math.PI / 2] }, 16);
    b.cylinder(0.12, 0.12, 0.21, 0xd8d4cc, { at: [x, 0.23, z], rot: [0, 0, Math.PI / 2] }, 12);
  }
}

/**
 * Derek's "Employee of the Quarter" cut-out: a life-size cardboard Derek
 * (suit, red tie, grey hair, glasses, laptop under one arm, thumb up) on a
 * kickstand, a gold rosette and the banner over his head. Faces +z, its
 * foot at the origin.
 */
export function derekCutoutModel(): Model {
  const b = new ModelBuilder();
  const suit = 0x4a5266;
  const z = 0.02;
  const t = 0.02;
  // The board's white edge behind the print.
  const edge = 0xe8e4da;
  // Legs, shoes.
  for (const x of [-0.07, 0.07]) {
    flat(b, 0.1, 0.42, t, tint(suit, -0.2), [x, 0.23, z]);
    flat(b, 0.12, 0.05, t + 0.004, 0x1c1c1e, [x + 0.01, 0.03, z]);
  }
  // Jacket, shirt, tie, lapel badge, lanyard.
  flat(b, 0.38, 0.4, t, suit, [0, 0.62, z]);
  flat(b, 0.1, 0.3, t + 0.004, 0xf4f2ee, [0, 0.67, z]);
  flat(b, 0.04, 0.26, t + 0.008, 0xd2322d, [0, 0.66, z]);
  flat(b, 0.012, 0.22, t + 0.01, 0x2a2a6a, [0.08, 0.7, z]);
  flat(b, 0.06, 0.08, t + 0.012, 0xf4f2ee, [0.09, 0.57, z]);
  // The arm with the laptop, the thumb up.
  flat(b, 0.08, 0.3, t, suit, [-0.23, 0.6, z], [0, 0, -0.15]);
  flat(b, 0.24, 0.03, t + 0.01, 0x9aa0a8, [-0.2, 0.47, z]);
  flat(b, 0.08, 0.26, t, suit, [0.24, 0.72, z], [0, 0, 0.9]);
  b.sphere(0.04, COLOR.skinLight, { at: [0.36, 0.84, z] }, [1, 1, 0.4]);
  flat(b, 0.02, 0.06, t, COLOR.skinLight, [0.37, 0.89, z]);
  // The head: grey slicked hair, glasses, a smile.
  b.sphere(0.11, COLOR.skinLight, { at: [0, 0.95, z] }, [1, 1.08, 0.25]);
  b.sphere(0.115, 0x9aa0aa, { at: [0, 1.02, z - 0.004] }, [1, 0.6, 0.25]);
  for (const x of [-0.04, 0.04]) b.torus(0.024, 0.007, 0x1c1c1e, { at: [x, 0.95, z + 0.03] });
  flat(b, 0.06, 0.008, 0.006, 0x8a3a3a, [0, 0.9, z + 0.03]);
  // The white cut line round him, the kickstand behind.
  flat(b, 0.44, 1.02, 0.008, edge, [0, 0.55, z - 0.016]);
  bar(b, [0, 0.6, z - 0.03], [0, 0.0, z - 0.32], 0.03, CREAM);
  // The banner over his head and the gold rosette.
  flat(b, 0.7, 0.14, 0.02, 0x23284a, [0, 1.2, z]);
  text(b, 'EMPLOYEE OF', 0, 1.225, z + 0.012, 0.01, COLOR.gold);
  text(b, 'THE QUARTER', 0, 1.18, z + 0.012, 0.01, COLOR.gold);
  b.cylinder(
    0.08,
    0.08,
    0.02,
    COLOR.gold,
    { at: [0.3, 1.0, z + 0.02], rot: [Math.PI / 2, 0, 0] },
    16,
  );
  flat(b, 0.04, 0.12, 0.01, 0x2a5aa8, [0.28, 0.9, z + 0.02], [0, 0, 0.2]);
  flat(b, 0.04, 0.12, 0.01, 0x2a5aa8, [0.33, 0.9, z + 0.02], [0, 0, -0.2]);
  return b.build();
}

/** A lobby bench: oak slats on black steel legs. Its foot at the origin, along x. */
export function benchModel(): Model {
  const b = new ModelBuilder();
  for (const x of [-0.55, 0.55]) flat(b, 0.06, 0.26, 0.34, MONO_BLACK, [x, 0.13, 0]);
  for (let k = 0; k < 4; k++)
    b.box(1.3, 0.035, 0.07, OAK, { at: [0, 0.28, -0.12 + k * 0.08] }, 0.01);
  return b.build();
}

/** A tall potted palm by the lobby's walls (MONOLITH's, sad): its foot at the origin. */
export function lobbyPlantModel(): Model {
  const b = new ModelBuilder();
  b.cylinder(0.2, 0.16, 0.36, MONO_BLACK, { at: [0, 0.18, 0] }, 16);
  b.cylinder(0.02, 0.03, 0.7, BARK, { at: [0, 0.6, 0] }, 6);
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2;
    b.sphere(
      0.2,
      0x5a7a4a,
      { at: [Math.sin(a) * 0.2, 0.92 - (k % 2) * 0.08, Math.cos(a) * 0.2] },
      [1.3, 0.28, 0.5],
    );
  }
  return b.build();
}

/**
 * A ticket someone dropped over the rail a storey up: a feature folder
 * landed askew, propped on one edge, and dimmed 30% so from above it never
 * passes for a live ticket on the play floor.
 */
export function droppedTicketModel(): Model {
  const model = ticketModel('feature');
  const tilt = 0.32;
  const lift = Math.sin(tilt) * (CARD_SIZE.width / 2);
  const turn = new THREE.Matrix4()
    .makeRotationFromEuler(new THREE.Euler(0.14, 0, tilt))
    .setPosition(0, lift, 0);
  for (const g of [model.body, model.glow, model.glass]) {
    if (!g) continue;
    g.applyMatrix4(turn);
    if (!g.hasAttribute('color')) continue;
    const color = g.getAttribute('color');
    for (let i = 0; i < color.count; i++)
      color.setXYZ(i, color.getX(i) * 0.7, color.getY(i) * 0.7, color.getZ(i) * 0.7);
  }
  return model;
}

/** Papers spilled from a dropped ticket, lying flat round its origin. */
export function spilledPapersModel(): Model {
  const b = new ModelBuilder();
  for (const [x, z, r] of [
    [0.3, 0.1, 0.5],
    [0.42, -0.12, -0.3],
    [-0.28, 0.18, 1.1],
  ] as const)
    flat(b, 0.2, 0.006, 0.27, tint(COLOR.paper, -0.3), [x, 0.004, z], [0, r, 0]);
  return b.build();
}

// ---- Living things (built once; the campus look moves them) ----

/** A visitor's colours: muted, greyed so nobody takes them for a player. */
const COATS = [0x5c6470, 0x7a6e60, 0x56606a, 0x6e6458, 0x60686e, 0x6a6070];
const TROUSERS = [0x34383e, 0x46423c, 0x3a3e44];
const SKINS = [0xc8aa92, 0xa88872, 0x8a6e5c, 0xd0b8a4];
const HAIRS = [0x3a3432, 0x6a5a4a, 0x8a8a88, 0x2e2a28];

/**
 * A tiny visitor in MONOLITH's lobby, smaller and greyer than the scene's
 * people, in `pose`: craning up at the bridges, photographing, pointing, or
 * chatting. Faces +z, feet at the origin. `look` picks the colours.
 */
export function visitorModel(pose: string, look: number): Model {
  const b = new ModelBuilder();
  const coat = COATS[look % COATS.length] ?? COATS[0];
  const legs = TROUSERS[look % TROUSERS.length] ?? TROUSERS[0];
  const skin = SKINS[(look * 3 + 1) % SKINS.length] ?? SKINS[0];
  const hair = HAIRS[(look * 5 + 2) % HAIRS.length] ?? HAIRS[0];
  if (coat === undefined || legs === undefined || skin === undefined || hair === undefined)
    return b.build();
  for (const x of [-0.06, 0.06]) b.capsule(0.045, 0.22, legs, { at: [x, 0.16, 0] });
  b.box(0.24, 0.3, 0.15, coat, { at: [0, 0.44, 0] }, 0.05);
  flat(b, 0.008, 0.16, 0.008, 0xc8c0e8, [0.05, 0.47, 0.078]);
  flat(b, 0.04, 0.05, 0.006, COLOR.paper, [0.05, 0.38, 0.08]);
  const up = pose === 'lookUp';
  b.sphere(0.085, skin, { at: [0, up ? 0.68 : 0.7, up ? -0.02 : 0] }, [1, 1.05, 1]);
  b.sphere(0.088, hair, { at: [0, up ? 0.7 : 0.735, up ? -0.06 : -0.02] }, [
    1.02,
    up ? 0.85 : 0.7,
    1,
  ]);
  const arm = (rot: V3, at: V3) => b.capsule(0.033, 0.2, coat, { at, rot });
  if (pose === 'photo') {
    arm([-1.2, 0, 0.2], [-0.1, 0.6, 0.12]);
    arm([-1.2, 0, -0.2], [0.1, 0.6, 0.12]);
    flat(b, 0.1, 0.06, 0.012, 0x1c1f24, [0, 0.64, 0.24]);
  } else if (pose === 'point') {
    arm([0, 0, 0.12], [-0.15, 0.4, 0]);
    arm([-0.4, 0, -2.6], [0.17, 0.66, 0.06]);
  } else if (pose === 'chat') {
    arm([0, 0, 0.12], [-0.15, 0.4, 0]);
    arm([-1.0, 0, -0.3], [0.15, 0.48, 0.1]);
    b.cylinder(0.03, 0.025, 0.07, 0xe8e4da, { at: [0.17, 0.52, 0.2] }, 8);
  } else {
    arm([0, 0, 0.12], [-0.15, 0.4, 0]);
    arm([0, 0, -0.12], [0.15, 0.4, 0]);
  }
  return b.build();
}

/** One of Moppy's cousins: a white disc robot, its mop pad behind, facing +z; the lamp is separate. */
export function moppyModel(): Model {
  const b = new ModelBuilder();
  b.cylinder(0.36, 0.38, 0.22, 0xe8e8e8, { at: [0, 0.13, 0] }, 24);
  b.cylinder(0.3, 0.32, 0.03, 0xd0d4d8, { at: [0, 0.255, 0] }, 24);
  flat(b, 0.12, 0.012, 0.05, YOTTA_VIOLET, [0, 0.272, -0.12]);
  b.box(0.6, 0.05, 0.12, 0x3d8bff, { at: [0, 0.03, -0.32] }, 0.02);
  flat(b, 0.5, 0.004, 0.3, 0x6a8ab0, [0, 0.003, -0.5]);
  return b.build();
}

/** A Moppy cousin's lamp: a small amber dome on its front. */
export function moppyLampModel(): Model {
  return new ModelBuilder().led(0.07, 0xff8a00, { at: [0, 0.28, 0.2] }).build();
}
