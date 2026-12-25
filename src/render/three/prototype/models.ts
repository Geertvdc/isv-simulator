import * as THREE from 'three';
import { type LevelMap, conveyorAt } from '../../../sim/level';
import { type Model, ModelBuilder } from '../kit';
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
/** The drum: its walls stand left and right, the way through is open. Its rim stands over a player's head. */
export const DRUM = { inner: 0.44, outer: 0.51, height: 1.6, rim: 0.18, rimOuter: 0.65 } as const;
const FLAP_TOP = 0.72;
const FLAP = 0xe6d3ae;
/** The door's floor: violet when free, red when somebody is in; it reaches past the drum, so it shows under any card. */
export const DISC = { r: DRUM.outer + 0.15, free: CRAFT.violet, taken: 0xd8483e } as const;

/** The round floor the door turns on, with two white arrows chasing each other round, the way the flaps turn. */
export function discModel(taken: boolean): Model {
  const b = new ModelBuilder();
  const color = taken ? DISC.taken : DISC.free;
  b.add(new THREE.CircleGeometry(DISC.r, 40), color, { at: [0, 0.012, 0], rot: FLAT });
  const floor = { at: [0, 0.014, 0] as [number, number, number], rot: FLAT };
  const pen = { width: 0.065, color: FLAG.letters, shake: 0 };
  for (const from of [-150 * DEG, 30 * DEG]) {
    const tip = from + 125 * DEG;
    const point = (r: number, a: number): Pt => [Math.cos(a) * r, Math.sin(a) * r];
    ink(b, ring(0.34, from, tip, 12), floor, pen);
    ink(b, [point(0.22, tip - 0.22), point(0.34, tip + 0.1), point(0.45, tip - 0.25)], floor, pen);
  }
  return b.build();
}

/** The drum's red while somebody is in it: its rim shows over anyone who waits in front. */
const TAKEN_RED = 0xd8483e;

/** What stands still: the two side shells and the rim, open to the front; violet when free, red when taken. */
export function drumModel(taken: boolean): Model {
  const paint = taken ? TAKEN_RED : CRAFT.violet;
  const b = new ModelBuilder();
  for (const s of [0, Math.PI] as const) {
    const from = s - 44 * DEG;
    const to = s + 44 * DEG;
    cutout(
      b,
      sector(DRUM.inner, DRUM.outer, from, to),
      { at: [0, DRUM.height / 2, 0], rot: FLAT },
      { thick: DRUM.height, edge: paint, color: paint },
    );
    // A marker line down both edges of the way in, so the drum stands off the walls.
    const a = s === 0 ? from : to;
    const mid = (DRUM.inner + DRUM.outer) / 2;
    b.box(DRUM.outer - DRUM.inner, DRUM.height - 0.06, 0.012, CRAFT.ink, {
      at: [Math.cos(a) * mid, DRUM.height / 2 - 0.02, -Math.sin(a) * mid],
      rot: [0, a, 0],
    });
  }
  // The rim: a thick violet collar, its cut edge on top.
  const from = -44 * DEG;
  const to = 224 * DEG;
  const { inner, rimOuter, rim, height } = DRUM;
  cutout(
    b,
    sector(inner, rimOuter, from, to),
    { at: [0, height + rim / 2, 0], rot: FLAT },
    { thick: rim, edge: paint, color: paint },
  );
  roundEdge(b, inner + 0.045, rimOuter - 0.045, from, to, [0, height + rim + 0.004, 0]);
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
      { thick: 0.045, color: FLAP, back: FLAP, outline: 0.055 },
    );
    // A big arrow on both faces, pointing out.
    for (const side of [1, -1]) {
      const face = {
        at: [at[0] + Math.sin(a) * 0.026 * side, at[1], at[2] + Math.cos(a) * 0.026 * side] as [
          number,
          number,
          number,
        ],
        rot: [0, side > 0 ? a : a + Math.PI, 0] as [number, number, number],
      };
      const pen = { width: 0.085, shake: 0 };
      ink(
        b,
        [
          [-0.13 * side, 0],
          [0.13 * side, 0],
        ],
        face,
        pen,
      );
      ink(
        b,
        [
          [-0.05 * side, 0.21],
          [0.14 * side, 0],
          [-0.05 * side, -0.21],
        ],
        face,
        pen,
      );
    }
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
export const FLAG_BOARD = { w: 0.86, h: 0.6, axle: 0.5, tilt: -0.86 } as const;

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

const PLINTH = 0x6a4cc0;

/** The museum case over the original sign: `y` is its floor. */
export const CASE = { w: 1.44, d: 0.66, h: 0.96, y: 0.1 } as const;
const caseAt = ({ nook }: SprintSpans) => ({
  x: (nook.x0 + nook.x1) / 2,
  z: (nook.y0 + nook.y1) / 2 - 0.1,
});

/** The original garage sign in its case on a violet plinth, a rope in front, in world coordinates. */
export function nookModel(spans: SprintSpans): Model {
  const { x, z } = caseAt(spans);
  const { w, d, h, y } = CASE;
  const b = new ModelBuilder();
  // The plinth, square, with a small brass plaque.
  const tall = y - GROUND;
  b.box(w + 0.14, tall - 0.02, d + 0.14, PLINTH, { at: [x, GROUND + tall / 2 - 0.01, z] }, 0);
  b.box(w + 0.06, 0.02, d + 0.06, CRAFT.ink, { at: [x, y - 0.01, z] }, 0);
  b.box(0.4, 0.13, 0.02, BRASS, { at: [x, y - 0.26, z + d / 2 + 0.08] }, 0);
  // The sign from Mom's garage: a flap torn off a moving box, standing up.
  const rot: [number, number, number] = [-0.24, 0, 0.02];
  const at: [number, number, number] = [x, y + 0.35, z + 0.2];
  cutout(
    b,
    [
      [-0.57, -0.32],
      [-0.3, -0.35],
      [0.1, -0.31],
      [0.55, -0.34],
      [0.59, -0.08],
      [0.54, 0.02],
      [0.57, 0.31],
      [0.24, 0.29],
      [0.15, 0.34],
      [-0.25, 0.3],
      [-0.55, 0.33],
      [-0.53, 0.06],
      [-0.6, -0.04],
    ],
    { at, rot },
    { thick: 0.05, color: CRAFT.kraftLight },
  );
  const lift = new THREE.Vector3(0, -0.17, 0.03).applyEuler(new THREE.Euler(...rot));
  write(
    b,
    'YOTTA',
    { at: [at[0] + lift.x, at[1] + lift.y, at[2] + lift.z], rot },
    { size: 0.35, weight: 0.06, stretch: 0.66 },
  );
  // The case's thin dark edges, and a glint on its front.
  const EDGE = 0.026;
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      b.box(EDGE, h, EDGE, CRAFT.ink, { at: [x + (sx * w) / 2, y + h / 2, z + (sz * d) / 2] }, 0);
  for (const s of [-1, 1]) {
    b.box(w + EDGE, EDGE, EDGE, CRAFT.ink, { at: [x, y + h, z + (s * d) / 2] }, 0);
    b.box(EDGE, EDGE, d, CRAFT.ink, { at: [x + (s * w) / 2, y + h, z] }, 0);
  }
  for (const [gx, len] of [
    [-0.5, 0.3],
    [-0.42, 0.16],
  ] as const)
    b.box(
      0.02,
      len,
      0.004,
      0xeaf4f6,
      {
        at: [x + gx, y + h - 0.2, z + d / 2 + 0.016],
        rot: [0, 0, -0.6],
      },
      0,
    );
  // Two brass posts and a slack rope across the front.
  const TOP = GROUND + 0.5;
  const pz = z + d / 2 + 0.42;
  for (const s of [-1, 1]) {
    const px = x + s * 0.72;
    b.cylinder(0.08, 0.09, 0.04, BRASS, { at: [px, GROUND + 0.05, pz] }, 14);
    b.cylinder(0.024, 0.024, 0.48, BRASS, { at: [px, GROUND + 0.26, pz] }, 10);
    b.sphere(0.045, BRASS, { at: [px, TOP + 0.02, pz] });
  }
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(x - 0.72, TOP - 0.05, pz),
    new THREE.Vector3(x, TOP - 0.42, pz),
    new THREE.Vector3(x + 0.72, TOP - 0.05, pz),
  );
  b.add(new THREE.TubeGeometry(curve, 14, 0.03, 6), CRAFT.violet, {});
  return b.build();
}

/** The case's glass, in world coordinates: clearer than the kit's glass, so the letters stay black. */
export function caseGeometry(spans: SprintSpans): THREE.BufferGeometry {
  const { x, z } = caseAt(spans);
  const { w, d, h, y } = CASE;
  return new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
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

/** The van leans back a little, toward the camera. */
export const VAN_TILT = -0.3;

/** The slot it runs in: a strip of board on the ground with a slit in it, from where it folds up to its garage. */
export function slotModel(plan: VanPlan): Model {
  const b = new ModelBuilder();
  const x0 = plan.start - 0.85;
  const x1 = plan.garage.x1;
  const mid = (x0 + x1) / 2;
  const w = x1 - x0;
  b.box(w, 0.02, 0.17, CRAFT.kraft, { at: [mid, GROUND + 0.02, plan.z] }, 0);
  b.box(w - 0.1, 0.024, 0.05, CRAFT.ink, { at: [mid, GROUND + 0.021, plan.z] }, 0);
  return b.build();
}

/** The van's garage: a folded box with an open arch in front, dark inside, its cut edge along the roof. */
export function garageModel(plan: VanPlan): Model {
  const b = new ModelBuilder();
  const { x0, x1 } = plan.garage;
  const w = x1 - x0;
  const x = (x0 + x1) / 2;
  const h = 0.6;
  // Everything leans back like the van does, toward the camera, so its front shows and not its roof.
  const lean = (up: number, z: number): [number, number, number] => [
    x,
    GROUND + up * Math.cos(VAN_TILT),
    z + up * Math.sin(VAN_TILT),
  ];
  const rot: [number, number, number] = [VAN_TILT, 0, 0];
  const front = plan.z + 0.16;
  // Dim behind the van and under it, open on the side it comes in.
  b.box(w, h, 0.02, CRAFT.kraftDark, { at: lean(h / 2, plan.z - 0.14), rot }, 0);
  b.box(w - 0.02, 0.03, 0.46, CRAFT.kraftDark, { at: [x, GROUND + 0.03, plan.z - 0.07] }, 0);
  // The front, one piece with a square doorway cut out of it: an arch reads as an oven's mouth.
  const side = w / 2;
  const half = side - 0.1;
  const top = 0.45;
  const outline: Pt[] = [
    ...([
      [-side, 0],
      [-half, 0],
      [-half, top],
      [half, top],
    ] as const),
    ...([
      [half, 0],
      [side, 0],
      [side, h],
      [-side, h],
    ] as const),
  ];
  cutout(b, outline, { at: lean(0, front), rot }, { thick: 0.05, outline: 0.035 });
  // The roller door, half up: pale slats with a marker line between them.
  const slats = 3;
  const slat = 0.075;
  for (let i = 0; i < slats; i++) {
    const at = lean(top - slat * (i + 0.5), front - 0.02);
    b.box(half * 2, slat - 0.018, 0.02, 0xe4dccb, { at, rot }, 0);
  }
  b.box(
    half * 2,
    slat * slats,
    0.01,
    CRAFT.ink,
    { at: lean(top - (slat * slats) / 2, front - 0.03), rot },
    0,
  );
  // The roof, and its cut edge over the door.
  const [, y, z] = lean(h, plan.z);
  b.box(w + 0.06, 0.03, 0.36, CRAFT.kraft, { at: [x, y, z] }, 0);
  corrugated(b, w + 0.06, 0.1, { at: lean(h - 0.03, front + 0.035), rot }, { wave: 0.12 });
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

/** Moppy's cardboard cousin: a flat disc with a bumper, a drawn screen face and paper brushes, looking to +z. */
export function moppyModel(): Model {
  const b = new ModelBuilder();
  const r = 0.425;
  b.cylinder(r, r, 0.19, CRAFT.kraft, { at: [0, 0.125, 0] }, 32);
  b.cylinder(r + 0.015, r + 0.015, 0.1, CRAFT.ink, { at: [0, 0.11, 0] }, 32);
  const lid = { at: [0, 0.221, 0] as [number, number, number], rot: FLAT };
  b.add(new THREE.CircleGeometry(r - 0.012, 32), CRAFT.kraftLight, lid);
  // A button at the back of the lid, and its screen face across the front half, leaning to the camera.
  ink(b, arc(0, 0.27, 0.03), lid, { width: 0.07, color: CRAFT.violet, shake: 0 });
  const rot: [number, number, number] = [-1.05, 0, 0];
  const at: [number, number, number] = [0, 0.27, 0.13];
  cutout(b, box(0.6, 0.36), { at, rot }, { thick: 0.05, color: CRAFT.ink, edge: CRAFT.kraftDark });
  const n = new THREE.Vector3(0, 0, 0.029).applyEuler(new THREE.Euler(...rot));
  const on = { at: [n.x, at[1] + n.y, at[2] + n.z] as [number, number, number], rot };
  const light = { color: FLAG.letters, shake: 0 };
  for (const s of [-1, 1])
    ink(
      b,
      [
        [s * 0.14, 0.02],
        [s * 0.14, 0.08],
      ],
      on,
      { width: 0.085, ...light },
    );
  ink(b, arc(0, -0.03, 0.09, 0.07, Math.PI * 1.05, Math.PI * 1.95), on, { width: 0.04, ...light });
  // A paper brush at each front corner.
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.2;
      ink(
        b,
        [
          [0, 0],
          [Math.cos(a) * 0.15, Math.sin(a) * 0.15],
        ],
        { at: [s * 0.37, 0.03, 0.3], rot: FLAT },
        { width: 0.035, color: WHITE, shake: 0 },
      );
    }
  return b.build();
}

/** The string it is pulled on, round a peg at each end of its lane. */
export function moppyStringModel(spans: SprintSpans): Model {
  const { x0, x1, z } = moppyTrack(spans);
  const b = new ModelBuilder();
  const y = GROUND + 0.12;
  const out = 0.52;
  for (const x of [x0 - out, x1 + out]) {
    b.cylinder(0.035, 0.045, 0.24, LATH, { at: [x, GROUND + 0.12, z] }, 8);
    b.cylinder(0.07, 0.07, 0.04, CRAFT.kraftLight, { at: [x, y, z] }, 14);
  }
  b.box(x1 - x0 + out * 2, 0.022, 0.022, STRING, { at: [(x0 + x1) / 2, y, z] }, 0);
  return b.build();
}

/** Where the flag stands: on the wall right of the door; and MAX 1 on that wall's face to the hallway. */
export function flagSpot(spans: SprintSpans): { x: number; y: number; z: number } {
  return { x: spans.door.x + 1.23, y: WALL_HEIGHT, z: spans.door.y };
}
export function maxOneSpot(spans: SprintSpans): { x: number; y: number; z: number } {
  return { x: spans.door.x + 1.02, y: 0.58, z: spans.door.y + 0.535 };
}
