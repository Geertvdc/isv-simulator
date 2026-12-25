import * as THREE from 'three';
import { type LevelMap, conveyorAt } from '../../../sim/level';
import { type Model, ModelBuilder, tint } from '../kit';
import { STATION_HEIGHT, WALL_HEIGHT } from '../layout';
import type { ConveyorDressing } from '../rooms/types';
import { GROUND } from '../scenes/types';
import { type Pt, arc, corrugated, cutout, ink, tape, write } from './craft';
import { CRAFT, type SprintSpans } from './levels';
import { SUN, type VanPlan, cloudLine, crankSpot, moppyTrack, ring } from './plan';

/** Models of 5-2's moving parts, cut, folded and drawn with `craft.ts`. */

/** The one place with strong color: the door's flag. */
export const FLAG = { free: 0x2f9e58, taken: 0xd23c30, letters: 0xf4efe2 } as const;
/** Paper white, well under a whiteboard's. */
const WHITE = 0xd2cdbf;
const LATH = 0xa98a5e;
const STRING = 0x5b5468;
const BRASS = 0xb08d4a;

/** Lying flat, facing up. */
const FLAT: [number, number, number] = [-Math.PI / 2, 0, 0];

const box = (w: number, h: number): Pt[] => [
  [-w / 2, -h / 2],
  [w / 2, -h / 2],
  [w / 2, h / 2],
  [-w / 2, h / 2],
];

/** The flat outline of a piece of a round wall between radii `r0` and `r1`. */
const sector = (r0: number, r1: number, from: number, to: number): Pt[] => [
  ...ring(r1, from, to, 20),
  ...ring(r0, to, from, 20),
];

/** The wave of a cut edge that runs round: seen from above, between two liners. */
function roundEdge(
  b: ModelBuilder,
  r0: number,
  r1: number,
  from: number,
  to: number,
  at: [number, number, number],
): void {
  const place = { at, rot: FLAT };
  b.add(
    new THREE.ShapeGeometry(
      new THREE.Shape(sector(r0, r1, from, to).map(([x, y]) => new THREE.Vector2(x, y))),
    ),
    CRAFT.edge,
    place,
  );
  const o = { width: 0.022, color: CRAFT.kraftLight, shake: 0 };
  ink(b, ring(r0 + 0.008, from, to), place, o);
  ink(b, ring(r1 - 0.008, from, to), place, o);
  const mid = (r0 + r1) / 2;
  const waves = Math.round(((to - from) * mid) / 0.11);
  const n = waves * 6;
  const wave = Array.from({ length: n + 1 }, (_, i): Pt => {
    const a = from + ((to - from) * i) / n;
    const r = mid + Math.cos((i / 6) * Math.PI * 2) * (r1 - r0) * 0.36;
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
  ink(b, wave, place, { width: 0.018, color: CRAFT.kraftLight, shake: 0 });
}

// ---- The revolving door ----

const DEG = Math.PI / 180;
/** The drum: its walls stand left and right, the way through is open. */
export const DRUM = { inner: 0.44, outer: 0.51, height: 1.3 } as const;
const FLAP_TOP = 0.72;

/** What stands still: the round floor, the two side shells, the collar open to the front, and MAX 1. */
export function drumModel(): Model {
  const b = new ModelBuilder();
  // The dark round it turns on: the pale flaps stand out against it.
  b.add(new THREE.CircleGeometry(0.485, 32), CRAFT.edge, { at: [0, 0.012, 0], rot: FLAT });
  for (const s of [0, Math.PI] as const) {
    const from = s - 44 * DEG;
    const to = s + 44 * DEG;
    cutout(
      b,
      sector(DRUM.inner, DRUM.outer, from, to),
      { at: [0, DRUM.height / 2, 0], rot: FLAT },
      { thick: DRUM.height, edge: CRAFT.kraft, color: CRAFT.kraftLight },
    );
    // A marker line down both edges of the way in, so the drum stands off the walls.
    const a = s === 0 ? from : to;
    const mid = (DRUM.inner + DRUM.outer) / 2;
    b.box(DRUM.outer - DRUM.inner, DRUM.height - 0.06, 0.012, CRAFT.ink, {
      at: [Math.cos(a) * mid, DRUM.height / 2 - 0.02, -Math.sin(a) * mid],
      rot: [0, a, 0],
    });
  }
  // A collar round the top, wide enough to read as a drum from across the room.
  const from = -40 * DEG;
  const to = 220 * DEG;
  cutout(
    b,
    sector(DRUM.inner, 0.62, from, to),
    { at: [0, DRUM.height, 0], rot: FLAT },
    { thick: 0.09, edge: CRAFT.edge, color: CRAFT.kraftLight },
  );
  roundEdge(b, DRUM.inner, 0.62, from, to, [0, DRUM.height + 0.05, 0]);
  return b.build();
}

/** The board beside the door on the wall's face: MAX, and a 1 as tall as a door sign gets. */
export function maxOneModel(): Model {
  const b = new ModelBuilder();
  cutout(b, box(0.9, 1.02), {}, { thick: 0.05, color: CRAFT.kraftLight, outline: 0.035 });
  write(b, 'MAX', { at: [0, 0.17, 0.028] }, { size: 0.27, weight: 0.055 });
  write(b, '1', { at: [0, -0.43, 0.028] }, { size: 0.5, weight: 0.1, stretch: 1.1 });
  tape(b, 0.26, 0.09, { at: [-0.4, 0.46, 0.03], rot: [0, 0, 0.7] });
  tape(b, 0.26, 0.09, { at: [0.4, 0.46, 0.03], rot: [0, 0, -0.7] });
  return b.build();
}

/** The four flaps on their broom handle, all alike. */
export function flapsModel(): Model {
  const b = new ModelBuilder();
  b.cylinder(0.035, 0.035, 0.96, 0x8f6a3f, { at: [0, 0.48, 0] }, 10);
  b.sphere(0.055, CRAFT.violet, { at: [0, 0.98, 0] });
  const w = 0.39;
  const h = FLAP_TOP - 0.06;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const r = 0.04 + w / 2;
    const at: [number, number, number] = [Math.cos(a) * r, 0.06 + h / 2, -Math.sin(a) * r];
    cutout(
      b,
      box(w, h),
      { at, rot: [0, a, 0] },
      { thick: 0.045, color: WHITE, back: WHITE, outline: 0.045 },
    );
    corrugated(
      b,
      w,
      0.05,
      { at: [at[0], FLAP_TOP + 0.004, at[2]], rot: [-Math.PI / 2, 0, a] },
      { wave: 0.08 },
    );
  }
  return b.build();
}

/** The flag's size, and the height of its axle over the wall it stands on. */
export const FLAG_BOARD = { w: 0.86, h: 0.6, axle: 0.33, tilt: -0.86 } as const;

/** The flag: IN on green, turned over BUSY on red (upside down here, so it is upright once flipped). */
export function flagModel(): Model {
  const b = new ModelBuilder();
  const { w, h } = FLAG_BOARD;
  const outline = { width: 0.035, color: FLAG.letters };
  cutout(b, box(w, h), {}, { thick: 0.05, color: FLAG.free, back: FLAG.taken });
  const inner = box(w - 0.09, h - 0.09);
  ink(b, inner, { at: [0, 0, 0.028] }, { ...outline, closed: true });
  ink(b, inner, { at: [0, 0, -0.028], rot: [Math.PI, 0, 0] }, { ...outline, closed: true });
  write(
    b,
    'IN',
    { at: [0, -0.19, 0.03] },
    { size: 0.38, weight: 0.085, color: FLAG.letters, stretch: 1.25 },
  );
  write(
    b,
    'BUSY',
    { at: [0, 0.13, -0.03], rot: [Math.PI, 0, 0] },
    { size: 0.26, weight: 0.052, color: FLAG.letters, stretch: 0.8 },
  );
  return b.build();
}

/** The two uprights the flag turns between, standing on the wall. */
export function flagStandModel(): Model {
  const b = new ModelBuilder();
  const { w, axle } = FLAG_BOARD;
  b.cylinder(0.018, 0.018, w + 0.1, CRAFT.edge, { at: [0, axle, 0], rot: [0, 0, Math.PI / 2] }, 8);
  for (const s of [-1, 1])
    cutout(
      b,
      [
        [-0.13, 0],
        [0.13, 0],
        [0.03, axle + 0.05],
        [-0.03, axle + 0.05],
      ],
      { at: [s * (w / 2 + 0.035), 0, 0], rot: [0, Math.PI / 2, 0] },
      { thick: 0.04 },
    );
  return b.build();
}

// ---- The sun and what turns it ----

/** The sun's rays, cut out in one piece with a face glued on; its middle at the origin. */
export function sunModel(): Model {
  const b = new ModelBuilder();
  const n = 13;
  const star = Array.from({ length: n * 2 }, (_, i): Pt => {
    const a = (i / (n * 2)) * Math.PI * 2 + 0.05;
    const r = i % 2 === 0 ? SUN.rays * (i % 4 === 0 ? 1 : 0.9) : SUN.face * 0.98;
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
  cutout(b, star, {}, { thick: 0.07, color: 0xd98b35, outline: 0.03 });
  const face = { at: [0, 0, 0.07] as [number, number, number] };
  cutout(b, arc(0, 0, SUN.face).slice(0, -1), face, { color: CRAFT.sun, outline: 0.045 });
  // The arm: a lath from its back down to the slot behind the hills.
  b.box(0.09, 1.5, 0.03, LATH, { at: [0, -0.75, -0.06] }, 0);
  return b.build();
}

/** The sun's face, wide awake or dozing off. */
export function sunFaceModel(sleepy: boolean): Model {
  const b = new ModelBuilder();
  const place = { at: [0, 0, 0.105] as [number, number, number] };
  const pen = { width: 0.05, shake: 0 };
  for (const s of [-1, 1]) {
    if (sleepy) ink(b, arc(s * 0.2, 0.12, 0.1, 0.07, Math.PI, Math.PI * 2), place, pen);
    else ink(b, arc(s * 0.19, 0.06, 0.012, 0.05), place, { ...pen, width: 0.075 });
    ink(b, arc(s * 0.36, -0.1, 0.03), place, { width: 0.07, color: 0xd98b35, shake: 0 });
  }
  if (sleepy) ink(b, arc(0, -0.2, 0.06, 0.07), place, pen);
  else ink(b, arc(0, -0.06, 0.25, 0.22, Math.PI * 1.08, Math.PI * 1.92), place, pen);
  return b.build();
}

/** The post at the end of the arc that the crank is on, with its drum of rope. */
export function crankPostModel(spans: SprintSpans): Model {
  const b = new ModelBuilder();
  const { y } = crankSpot(spans);
  const h = y - GROUND + 0.12;
  b.box(0.14, h, 0.12, LATH, { at: [0, 0.12 - h / 2, 0] }, 0);
  b.cylinder(0.13, 0.13, 0.14, CRAFT.tape, { at: [0, 0, 0.12], rot: [Math.PI / 2, 0, 0] }, 14);
  return b.build();
}

/** The crank's wheel, turning round z: a cardboard disc with a handle. */
export function crankModel(): Model {
  const b = new ModelBuilder();
  cutout(b, arc(0, 0, 0.27).slice(0, -1), {}, { color: CRAFT.kraftLight, outline: 0.035 });
  ink(
    b,
    [
      [-0.18, 0],
      [0.18, 0],
    ],
    { at: [0, 0, 0.032] },
    { width: 0.035 },
  );
  ink(
    b,
    [
      [0, -0.18],
      [0, 0.18],
    ],
    { at: [0, 0, 0.032] },
    { width: 0.035 },
  );
  b.cylinder(0.035, 0.035, 0.2, CRAFT.violet, { at: [0.18, 0, 0.12], rot: [Math.PI / 2, 0, 0] }, 8);
  return b.build();
}

/** A string or rope one unit long along +x, to be stretched between two points. */
export function ropeModel(width: number, color = STRING): Model {
  return new ModelBuilder().box(1, width, width, color, { at: [0.5, 0, 0] }, 0).build();
}

/** The two ends of the clouds' string, tied to laths that stand outside the picture. */
export function cloudStringModel(spans: SprintSpans): Model {
  const line = cloudLine(spans);
  const b = new ModelBuilder();
  const mid = (line.x0 + line.x1) / 2;
  return b.box(line.x1 - line.x0, 0.022, 0.022, STRING, { at: [mid, line.y, line.z] }, 0).build();
}

/** A cloud hung on two strings; its string at y = 0, the cloud under it. */
export function cloudModel(look: 0 | 1): Model {
  const b = new ModelBuilder();
  const puffs: readonly (readonly [number, number, number])[] =
    look === 0
      ? [
          [-0.42, 0, 0.2],
          [-0.12, 0.14, 0.27],
          [0.24, 0.08, 0.24],
          [0.5, -0.02, 0.17],
        ]
      : [
          [-0.36, -0.02, 0.17],
          [-0.08, 0.09, 0.24],
          [0.28, 0, 0.21],
        ];
  // The outline over the puffs from right to left, and a flat bottom.
  const x0 = Math.min(...puffs.map(([x, , r]) => x - r));
  const x1 = Math.max(...puffs.map(([x, , r]) => x + r));
  const n = 44;
  const top = Array.from({ length: n + 1 }, (_, i): Pt => {
    const x = x1 + ((x0 - x1) * i) / n;
    let y = -0.12;
    for (const [cx, cy, r] of puffs) {
      const d = r * r - (x - cx) * (x - cx);
      if (d > 0) y = Math.max(y, cy + Math.sqrt(d));
    }
    return [x, y];
  });
  const at: [number, number, number] = [0, -0.55, 0];
  cutout(b, [[x0, -0.17], [x1, -0.17], ...top], { at }, { color: WHITE, outline: 0.03 });
  for (const x of [-0.25, 0.3]) b.box(0.016, 0.4, 0.016, STRING, { at: [x, -0.2, 0] }, 0);
  return b.build();
}

// ---- The nook ----

/** The glass over the original sign. */
export const DOME = { r: 0.74, h: 1.02, deep: 0.54 } as const;
const PLINTH_TOP = 0.2;
const PLINTH = 0xaaa59b;

/** The original garage sign on its plinth under glass, with a rope round it, in world coordinates. */
export function nookModel(spans: SprintSpans): Model {
  const { x0, x1, y0, y1 } = spans.nook;
  const x = (x0 + x1) / 2;
  const z = (y0 + y1) / 2 - 0.05;
  const b = new ModelBuilder();
  // One round of violet carpet on the workshop floor.
  const r = (x1 - x0) / 2 - 0.03;
  b.cylinder(r, r, 0.03, 0x6d4fc4, { at: [x, GROUND + 0.02, z] }, 40);
  b.cylinder(r - 0.07, r - 0.07, 0.032, 0x5b40aa, { at: [x, GROUND + 0.021, z] }, 40);
  // The plinth, painted white like in a museum, and its plaque.
  const h = PLINTH_TOP - GROUND;
  b.box(1.36, h, 0.74, PLINTH, { at: [x, GROUND + h / 2, z] }, 0.02);
  b.box(1.46, 0.07, 0.84, tint(PLINTH, 0.12), { at: [x, PLINTH_TOP - 0.035, z] }, 0.02);
  b.box(0.36, 0.14, 0.02, BRASS, { at: [x, PLINTH_TOP - 0.24, z + 0.38] }, 0);
  // The sign from Mom's garage: a flap torn off a moving box.
  const at: [number, number, number] = [x, PLINTH_TOP + 0.44, z - 0.02];
  const rot: [number, number, number] = [-0.42, 0, 0.03];
  cutout(
    b,
    [
      [-0.62, -0.26],
      [-0.3, -0.29],
      [0.1, -0.25],
      [0.6, -0.28],
      [0.64, -0.05],
      [0.59, 0.02],
      [0.62, 0.27],
      [0.24, 0.25],
      [0.15, 0.29],
      [-0.25, 0.26],
      [-0.6, 0.28],
      [-0.58, 0.06],
      [-0.65, -0.02],
    ],
    { at, rot },
    { thick: 0.05, color: CRAFT.kraftLight },
  );
  const lift = new THREE.Vector3(0, -0.12, 0.03).applyEuler(new THREE.Euler(...rot));
  write(
    b,
    'YOTTA',
    { at: [at[0] + lift.x, at[1] + lift.y, at[2] + lift.z], rot },
    { size: 0.26, weight: 0.056, stretch: 0.94 },
  );
  b.box(0.7, 0.24, 0.05, BRASS, { at: [x, PLINTH_TOP + 0.1, z - 0.12], rot: [-0.42, 0, 0] }, 0);
  // Brass posts and a slack violet rope across the front.
  const posts: Pt[] = [
    [x - r + 0.08, z - 0.35],
    [x - r * 0.72, z + r * 0.68],
    [x + r * 0.72, z + r * 0.68],
    [x + r - 0.08, z - 0.35],
  ];
  const TOP = GROUND + 0.62;
  posts.forEach(([px, pz], i) => {
    b.cylinder(0.09, 0.1, 0.04, BRASS, { at: [px, GROUND + 0.05, pz] }, 14);
    b.cylinder(0.026, 0.026, 0.6, BRASS, { at: [px, GROUND + 0.32, pz] }, 10);
    b.sphere(0.05, BRASS, { at: [px, TOP + 0.02, pz] });
    const next = posts[i + 1];
    if (!next) return;
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(px, TOP - 0.05, pz),
      new THREE.Vector3((px + next[0]) / 2, TOP - 0.36, (pz + next[1]) / 2),
      new THREE.Vector3(next[0], TOP - 0.05, next[1]),
    );
    b.add(new THREE.TubeGeometry(curve, 14, 0.032, 6), CRAFT.violet, {});
  });
  // The dome's rim and outline; the glass itself is `domeGeometry`.
  const edge = ring(1, 0, Math.PI, 24).map(
    ([cx, sy]) => new THREE.Vector3(x + cx * DOME.r, PLINTH_TOP + sy * DOME.h, z),
  );
  b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge), 28, 0.013, 5), 0xbfd6dc, {});
  const foot = new THREE.TorusGeometry(DOME.r, 0.022, 6, 32).rotateX(Math.PI / 2);
  b.add(foot.scale(1, 1, DOME.deep), BRASS, { at: [x, PLINTH_TOP + 0.015, z] });
  for (const [from, to, w] of [
    [2.2, 2.75, 0.035],
    [2.86, 2.98, 0.03],
  ] as const) {
    const shine = ring(1, from, to, 10).map(
      ([cx, sy]) =>
        new THREE.Vector3(
          x + cx * (DOME.r - 0.09),
          PLINTH_TOP + sy * (DOME.h - 0.09),
          z + 0.2 * (1 - sy) + 0.12,
        ),
    );
    b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(shine), 12, w / 2, 5), 0xeaf4f6, {});
  }
  return b.build();
}

/** The glass over the sign, in world coordinates: clearer than the kit's glass, so the letters stay black. */
export function domeGeometry(spans: SprintSpans): THREE.BufferGeometry {
  const { x0, x1, y0, y1 } = spans.nook;
  return new THREE.SphereGeometry(DOME.r, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2)
    .scale(1, DOME.h / DOME.r, DOME.deep)
    .translate((x0 + x1) / 2, PLINTH_TOP, (y0 + y1) / 2 - 0.05);
}

// ---- The belt ----

/** The chute round the running belt: folded board, its cut edges up, an arrow on the side you see. */
export const PROTOTYPE_CONVEYOR: ConveyorDressing = {
  kind(map: LevelMap, x: number, y: number): string {
    const belt = conveyorAt(map, x, y);
    if (!belt) return 'mid';
    if (!conveyorAt(map, x - belt.dir.x, y - belt.dir.y)) return 'start';
    return conveyorAt(map, x + belt.dir.x, y + belt.dir.y) ? 'mid' : 'end';
  },
  model: chuteModel,
};

/** One tile of the chute, running toward +z; the camera sees its -x side. */
function chuteModel(kind: string): Model {
  const b = new ModelBuilder();
  const top = STATION_HEIGHT + 0.1;
  b.box(
    0.76,
    STATION_HEIGHT - 0.04,
    1,
    CRAFT.kraftDark,
    {
      at: [0, (STATION_HEIGHT - 0.04) / 2, 0],
    },
    0,
  );
  for (const s of [-1, 1]) {
    b.box(0.13, top, 1, CRAFT.kraft, { at: [s * 0.405, top / 2, 0] }, 0);
    corrugated(
      b,
      1,
      0.13,
      { at: [s * 0.405, top + 0.003, 0], rot: [-Math.PI / 2, 0, Math.PI / 2] },
      { wave: 0.125 },
    );
  }
  const side = { at: [-0.473, 0, 0] as [number, number, number], rot: FACE_LEFT };
  ink(
    b,
    [
      [-0.3, 0.31],
      [0.26, 0.31],
    ],
    side,
    { width: 0.06 },
  );
  ink(
    b,
    [
      [0.08, 0.46],
      [0.29, 0.31],
      [0.08, 0.16],
    ],
    side,
    { width: 0.06 },
  );
  if (kind !== 'end') tape(b, 0.12, 0.5, { at: [-0.475, 0.3, 0.5], rot: FACE_LEFT });
  // The old mail belt's rollers under the running top, showing where the chute begins and ends.
  if (kind !== 'mid') {
    const z = kind === 'start' ? -0.46 : 0.46;
    b.cylinder(
      0.05,
      0.05,
      0.64,
      0x8d949c,
      { at: [0, STATION_HEIGHT - 0.04, z], rot: [0, 0, Math.PI / 2] },
      12,
    );
  }
  return b.build();
}
const FACE_LEFT: [number, number, number] = [0, -Math.PI / 2, 0];

// ---- The van ----

/** The slot it runs in: a strip of board on the ground with a slit in it, from where it folds up to out of the picture. */
export function slotModel(plan: VanPlan): Model {
  const b = new ModelBuilder();
  const x0 = plan.start - 0.85;
  const mid = (x0 + plan.right) / 2;
  const w = plan.right - x0;
  b.box(w, 0.02, 0.17, CRAFT.kraft, { at: [mid, GROUND + 0.02, plan.z] }, 0);
  b.box(w - 0.1, 0.024, 0.05, CRAFT.ink, { at: [mid, GROUND + 0.021, plan.z] }, 0);
  return b.build();
}

/** The flat van on its stick, 1.35 long, driving to the right; its foot at y = 0. */
export function vanModel(): Model {
  const b = new ModelBuilder();
  const at: [number, number, number] = [0, 0.08, 0];
  cutout(
    b,
    [
      [-0.68, 0.03],
      [0.66, 0.03],
      [0.68, 0.2],
      [0.5, 0.25],
      [0.36, 0.44],
      [0.1, 0.46],
      [-0.68, 0.46],
    ],
    { at },
    { color: WHITE, outline: 0.035 },
  );
  const pen = { at: [0, 0.08, 0.034] as [number, number, number] };
  ink(
    b,
    [
      [0.15, 0.25],
      [0.15, 0.4],
      [0.33, 0.39],
      [0.43, 0.25],
    ],
    pen,
    {
      closed: true,
      width: 0.03,
    },
  );
  ink(
    b,
    [
      [0.03, 0.05],
      [0.03, 0.44],
    ],
    pen,
    { width: 0.025 },
  );
  // The parcel drawn on its side.
  ink(
    b,
    box(0.34, 0.24).map(([x, y]): Pt => [x - 0.32, y + 0.27]),
    pen,
    {
      closed: true,
      width: 0.03,
    },
  );
  ink(
    b,
    [
      [-0.32, 0.38],
      [-0.32, 0.27],
      [-0.49, 0.27],
    ],
    pen,
    { width: 0.03 },
  );
  ink(
    b,
    [
      [-0.32, 0.27],
      [-0.15, 0.27],
    ],
    pen,
    { width: 0.03 },
  );
  for (const x of [-0.4, 0.38]) {
    const wheel: [number, number, number] = [x, 0.11, 0.05];
    cutout(b, arc(0, 0, 0.115).slice(0, -1), { at: wheel }, { thick: 0.04, color: CRAFT.ink });
    ink(b, arc(0, 0, 0.03), { at: [x, 0.11, 0.072] }, { width: 0.04, color: CRAFT.kraftLight });
  }
  b.box(0.06, 0.2, 0.03, LATH, { at: [0, 0.06, -0.05] }, 0);
  return b.build();
}

// ---- Cardboard Moppy ----

/** Moppy's cardboard cousin: a round box with a face in marker and a paper mop, looking to +z. */
export function moppyModel(): Model {
  const b = new ModelBuilder();
  const r = 0.36;
  const h = 0.3;
  b.cylinder(r, r, h, CRAFT.kraft, { at: [0, h / 2 + 0.04, 0] }, 28);
  b.cylinder(r + 0.025, r + 0.025, 0.09, CRAFT.kraftLight, { at: [0, h + 0.03, 0] }, 28);
  const lid = { at: [0, h + 0.078, 0] as [number, number, number], rot: FLAT };
  ink(b, ring(r - 0.03, 0, Math.PI * 2, 28), lid, { width: 0.03 });
  // The face is on the lid's front half, where the camera looks.
  for (const s of [-1, 1]) ink(b, arc(s * 0.13, 0.02, 0.012), lid, { width: 0.085, shake: 0 });
  ink(b, arc(0, -0.07, 0.13, 0.1, Math.PI * 1.1, Math.PI * 1.9), lid, { width: 0.04, shake: 0 });
  for (let i = 0; i < 7; i++)
    b.box(0.07, 0.03, 0.2, WHITE, { at: [-0.27 + i * 0.09, 0.02, r + 0.03] }, 0);
  return b.build();
}

/** The string it is pulled on, round a peg at each end. */
export function moppyStringModel(spans: SprintSpans): Model {
  const { x0, x1, z } = moppyTrack(spans);
  const b = new ModelBuilder();
  const y = GROUND + 0.3;
  for (const x of [x0 - 0.52, x1 + 0.52]) {
    b.cylinder(0.05, 0.06, 0.42, LATH, { at: [x, GROUND + 0.21, z] }, 8);
    b.cylinder(0.1, 0.1, 0.05, CRAFT.kraftLight, { at: [x, y, z] }, 14);
  }
  b.box(x1 - x0 + 1.04, 0.022, 0.022, STRING, { at: [(x0 + x1) / 2, y, z] }, 0);
  return b.build();
}

/** Where the flag stands: on the wall right of the door; and MAX 1 on that wall's face to the hallway. */
export function flagSpot(spans: SprintSpans): { x: number; y: number; z: number } {
  return { x: spans.door.x + 1.2, y: WALL_HEIGHT, z: spans.door.y };
}
export function maxOneSpot(spans: SprintSpans): { x: number; y: number; z: number } {
  return { x: spans.door.x + 1.02, y: 0.58, z: spans.door.y + 0.535 };
}
