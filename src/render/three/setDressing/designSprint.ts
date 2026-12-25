import * as THREE from 'three';
import { type ModelBuilder, type Place, tint } from '../kit';
import { type Pt, arc, cutout, ink, tape, write } from '../prototype/craft';
import { CRAFT } from '../prototype/levels';
import { looks, type SetPiece } from './shared';

/**
 * The set round 5-2 Design Sprint (`docs/plan/design-sprint-environment.md`):
 * the roll of sky paper, the painted board outdoors, the giant garage sign,
 * the workshop's own kit and the designers who still work on it all.
 * Every piece stands on the ground at y 0, facing +z.
 */

type V3 = [number, number, number];

const TIMBER = 0xa98a5e;
const TIMBER_DARK = 0x84694a;
const ROPE = 0xd8c9a4;
const SANDBAG = 0x8d8064;
const IRON = 0x45434f;
const HILL = { far: 0xa9bd8c, mid: CRAFT.grass, near: 0x628558 } as const;

/** A round bar from `a` to `c`, `t` thick. */
function bar(b: ModelBuilder, a: V3, c: V3, t: number, color: number, sides = 7): void {
  const d = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
  const g = new THREE.CylinderGeometry(t / 2, t / 2, d.length(), sides);
  g.applyQuaternion(
    new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()),
  );
  b.add(g, color, { at: [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2] });
}

/** A board at `at`, leaning back and rolled: gives the place of a point (u, v) on it, `w` in front. */
function board(at: V3, lean: number, roll = 0) {
  const turn = new THREE.Euler(-lean, 0, roll);
  return (u = 0, v = 0, w = 0, spin = 0): { at: V3; rot: V3 } => {
    const p = new THREE.Vector3(u, v, w).applyEuler(turn);
    return { at: [at[0] + p.x, at[1] + p.y, at[2] + p.z], rot: [-lean, 0, roll + spin] };
  };
}

function sandbag(b: ModelBuilder, x: number, y: number, z: number, yaw = 0): void {
  for (const s of [-1, 1]) {
    const g = new THREE.SphereGeometry(0.17, 12, 8).scale(1, 0.55, 1.35);
    b.add(g, s < 0 ? SANDBAG : tint(SANDBAG, -0.1), {
      at: [x + Math.cos(yaw) * s * 0.13, y + 0.09, z - Math.sin(yaw) * s * 0.13],
      rot: [0, yaw, 0],
    });
  }
}

const made = new Map<string, SetPiece>();
/** The piece `make` builds, once per `key`, so the same scene comes out equal every time. */
function once(key: string, make: () => SetPiece): SetPiece {
  let piece = made.get(key);
  if (!piece) made.set(key, (piece = make()));
  return piece;
}

// ---- The sky paper ----

export interface PaperSize {
  /** Its left and right edge. */
  x0: number;
  x1: number;
  /** Where it hangs, and how high the crossbar is. */
  back: number;
  high: number;
  /** Where it's cut off in front; right of `cut.x` it stops at `cut.z` already. */
  front: number;
  cut: { x: number; z: number };
}
/** The radius of the sweep from wall to floor. */
const SWEEP = 1.1;

/** The lamp hits the floor full on and the hanging part askance: these even it out into one calm blue. */
const PAPER_LIGHT = { wall: 1.15, floor: 0.54 } as const;

/** A roll of studio paper: down from its crossbar, round in one sweep and out over the floor. */
export const skyPaper = (s: PaperSize): SetPiece =>
  once(`paper ${JSON.stringify(s)}`, () => {
    const sheet = looks([1, 1], 1, (b) => {
      const strip = (x0: number, x1: number, path: readonly Pt[]) => {
        const pos: number[] = [];
        const index: number[] = [];
        path.forEach(([z, y], i) => {
          pos.push(x0, y, z, x1, y, z);
          const k = i * 2;
          if (i > 0) index.push(k - 2, k, k - 1, k - 1, k, k + 1);
        });
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setIndex(index);
        g.computeVertexNormals();
        b.add(g, CRAFT.sky, {});
      };
      const lie = 0.022;
      const path: Pt[] = [[s.back, s.high]];
      for (let i = 0; i <= 14; i++) {
        const a = (i / 14) * (Math.PI / 2);
        path.push([s.back + SWEEP * (1 - Math.cos(a)), lie + SWEEP * (1 - Math.sin(a))]);
      }
      path.push([s.cut.z, lie]);
      strip(s.x0, s.x1, path);
      strip(s.x0, s.cut.x, [
        [s.cut.z, lie],
        [s.front, lie],
      ]);
    });
    return {
      ...sheet,
      model: (v) => {
        const m = sheet.model(v);
        const normal = m.body.getAttribute('normal');
        const color = m.body.getAttribute('color');
        for (let i = 0; i < color.count; i++) {
          const up = Math.max(0, normal.getY(i));
          const k = PAPER_LIGHT.wall + (PAPER_LIGHT.floor - PAPER_LIGHT.wall) * up;
          color.setXYZ(i, color.getX(i) * k, color.getY(i) * k, color.getZ(i) * k);
        }
        return m;
      },
    };
  });

/** What the paper hangs from: two stands and the crossbar with the rest of the roll. */
export const paperStands = (s: PaperSize): SetPiece =>
  once(`stands ${JSON.stringify(s)}`, () =>
    looks([1, 1], 1, (b) => {
      const y = s.high + 0.1;
      const z = s.back - 0.1;
      bar(b, [s.x0 - 0.5, y, z], [s.x1 + 0.5, y, z], 0.3, CRAFT.sky, 12);
      for (const x of [s.x0 - 0.3, s.x1 + 0.3]) {
        bar(b, [x, 0, z], [x, y, z], 0.1, IRON);
        for (const [dx, dz] of [
          [-0.45, 0.3],
          [0.45, 0.3],
          [0, -0.5],
        ] as const)
          bar(b, [x, 0.75, z], [x + dx, 0.03, z + dz], 0.07, IRON);
        sandbag(b, x, 0.02, s.back + 0.1, 0.3);
      }
    }),
  );

// ---- The painted outdoors ----

const LEAN = 0.16;

/** A foot across the board's own slot, so you see what it stands in. */
function foot(b: ModelBuilder, x: number, h = 0.3): void {
  const shape: Pt[] = [
    [-0.3, 0],
    [0.2, 0],
    [0.06, h],
    [-0.1, h],
  ];
  cutout(
    b,
    shape,
    { at: [x, 0, 0], rot: [0, -Math.PI / 2, 0] },
    { thick: 0.09, color: CRAFT.kraftLight },
  );
}

/** One hill of a range: its middle, half its width and its height. */
export type Hill = readonly [x: number, half: number, h: number];

/** A range of rolling hills cut out of one board, from `x0` to `x1`. */
export const hillRange = (
  tone: keyof typeof HILL,
  x0: number,
  x1: number,
  hills: readonly Hill[],
  feet: readonly number[] = [],
): SetPiece =>
  once(`hills ${tone} ${x0} ${x1} ${JSON.stringify(hills)}`, () =>
    looks([1, 1], 1, (b) => {
      const n = Math.ceil((x1 - x0) / 0.16);
      const points: Pt[] = [
        [x1, 0],
        [x0, 0],
      ];
      for (let i = 0; i <= n; i++) {
        const x = x0 + ((x1 - x0) * i) / n;
        let y = 0.16;
        for (const [m, half, h] of hills) {
          const t = (x - m) / half;
          if (Math.abs(t) < 1) y = Math.max(y, h * Math.cos((t * Math.PI) / 2) ** 0.8);
        }
        points.push([x, y]);
      }
      cutout(
        b,
        points,
        { rot: [-LEAN, 0, 0] },
        {
          thick: 0.13,
          color: HILL[tone],
          edge: CRAFT.kraftLight,
          outline: 0.05,
        },
      );
      for (const x of feet) foot(b, x);
    }),
  );

const SKY_PANE = tint(CRAFT.sky, 0.25);

/** Three campus buildings on one plinth: the sawtooth hall, the office block and the clock tower. */
export const campusFlats: SetPiece = looks([3.4, 1], 1, (b) => {
  const at = board([0, 0, 0], LEAN);
  const front = 0.06;
  const put = (points: readonly Pt[], color: number, z = 0) =>
    cutout(b, points, at(0, 0, z), {
      thick: 0.12,
      color,
      edge: CRAFT.kraftLight,
      outline: 0.045,
    });
  const line = (points: readonly Pt[], z = 0, closed = false) =>
    ink(b, points, at(0, 0, z + front), { width: 0.035, closed });
  const pane = (x: number, y: number, w: number, h: number, z = 0) => {
    const r: Pt[] = [
      [x, y],
      [x + w, y],
      [x + w, y + h],
      [x, y + h],
    ];
    b.box(w, h, 0.01, SKY_PANE, at(x + w / 2, y + h / 2, z + front + 0.003), 0);
    ink(b, r, at(0, 0, z + front + 0.008), { width: 0.03, closed: true });
  };
  // The office block, behind the other two.
  put([[-0.45, 0], [0.55, 0], [0.55, 1.22], [-0.45, 1.22]], 0xcf9f6c, -0.2); // prettier-ignore
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++) pane(-0.33 + c * 0.28, 0.42 + r * 0.25, 0.18, 0.14, -0.2);
  // The sawtooth hall.
  put(
    [[-1.7, 0], [-0.3, 0], [-0.3, 0.62], [-0.75, 0.95], [-0.75, 0.62], [-1.22, 0.95], [-1.22, 0.62], [-1.7, 0.95]], // prettier-ignore
    0xb77a55,
  );
  pane(-1.55, 0.3, 0.5, 0.2);
  pane(-0.95, 0.3, 0.5, 0.2);
  line([[-1.62, 0.6], [-0.38, 0.6]]); // prettier-ignore
  // The tower: its clock says ten to five, like every clock here.
  put([[0.68, 0], [1.36, 0], [1.36, 1.0], [1.02, 1.3], [0.68, 1.0]], 0xd2b183, 0.02); // prettier-ignore
  b.cylinder(0.17, 0.17, 0.012, 0xe6dcc4, {
    at: at(1.02, 0.84, 0.09).at,
    rot: [Math.PI / 2 - LEAN, 0, 0],
  });
  ink(b, arc(1.02, 0.84, 0.17), at(0, 0, 0.1), { width: 0.03 });
  ink(b, [[1.02, 0.84], [0.91, 0.87]], at(0, 0, 0.1), { width: 0.03 }); // prettier-ignore
  ink(b, [[1.02, 0.84], [1.06, 0.74]], at(0, 0, 0.1), { width: 0.03 }); // prettier-ignore
  pane(0.9, 0.34, 0.24, 0.22, 0.02);
  for (const x of [-1.3, 0.05, 1.0]) foot(b, x);
});

/** Autumn trees as flat shapes on a trunk; look 1 is only half painted: its top is still bare board. */
export const flatTree: SetPiece = looks([1, 1], 3, (b, v) => {
  const at = board([0, 0, 0], LEAN);
  const k = v === 2 ? 0.8 : 1;
  const crown: Pt[] = [];
  const n = 40;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r = 0.44 + Math.abs(Math.sin(a * 3.5 + v)) * 0.1;
    crown.push([Math.cos(a) * r * k, 0.98 * k + Math.sin(a) * r * 1.08 * k]);
  }
  const trunk: Pt[] = [
    [-0.12, 0],
    [0.12, 0],
    [0.07, 0.62],
    [-0.07, 0.62],
  ];
  cutout(b, trunk, at(), { thick: 0.1, color: 0x7c5638, outline: 0.03 });
  const bare = v === 1;
  cutout(b, crown, at(0, 0, 0.06), {
    thick: 0.12,
    color: bare ? CRAFT.kraftLight : v === 2 ? 0xd49a4a : CRAFT.leaf,
    edge: CRAFT.kraftLight,
    outline: 0.05,
  });
  if (bare) {
    // The paint has got as far as the painter: the lower left, in broad strokes.
    const strokes: readonly (readonly Pt[])[] = [
      [[-0.3, 0.72], [0.28, 0.7]], // prettier-ignore
      [[-0.38, 0.88], [0.34, 0.86]], // prettier-ignore
      [[-0.4, 1.04], [0.12, 1.02]], // prettier-ignore
      [[-0.36, 1.2], [-0.08, 1.18]], // prettier-ignore
    ];
    for (const s of strokes)
      ink(b, s, at(0, 0, 0.124), { width: 0.19, color: CRAFT.leaf, shake: 0.02 });
  } else
    for (const [x, y] of [
      [-0.2, 0.86],
      [0.1, 1.12],
      [0.18, 0.78],
    ] as const)
      ink(b, arc(x * k, y * k, 0.09 * k, 0.07 * k, 0.4, 3), at(0, 0, 0.124), { width: 0.035 });
  foot(b, 0, 0.24);
});

/** A cut-out hedge, low enough for the front, `w` long, in its slots. */
export const lowHedge = (w: number): SetPiece =>
  once(`hedge ${w}`, () =>
    looks([1, 1], 1, (b) => {
      const n = Math.round(w / 0.05);
      const bumps = Math.round(w / 0.42);
      const points: Pt[] = [
        [w / 2, 0],
        [-w / 2, 0],
      ];
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const swell = 0.17 + 0.13 * Math.sin(t * Math.PI);
        points.push([-w / 2 + w * t, swell + 0.12 * Math.abs(Math.sin(t * bumps * Math.PI))]);
      }
      cutout(
        b,
        points,
        { rot: [-0.25, 0, 0] },
        {
          thick: 0.1,
          color: HILL.far,
          edge: CRAFT.kraftLight,
          outline: 0.04,
        },
      );
      b.box(w * 0.92, 0.06, 0.2, CRAFT.kraftLight, { at: [0, 0.03, 0.02] }, 0);
    }),
  );

// ---- The giant sign ----

/** Half the giant sign's width and height, and its letters: `x` of the middle, width, size, baseline. */
export const SIGN = { half: 2.46, up: 0.98, lean: 0.32, roll: -0.045 } as const;
export const SIGN_LETTERS = [
  { ch: 'Y', x: -1.84, stretch: 1.02, size: 1.2, y: -0.76, spin: 0.05 },
  { ch: 'O', x: -0.82, stretch: 1.0, size: 1.12, y: -0.73, spin: -0.04 },
  { ch: 'T', x: 0.18, stretch: 1.02, size: 1.16, y: -0.77, spin: 0.03 },
  { ch: 'T', x: 1.12, stretch: 0.9, size: 1.18, y: -0.74, spin: -0.05 },
  // No room left: the last one is squeezed in.
  { ch: 'A', x: 1.92, stretch: 0.68, size: 0.98, y: -0.7, spin: -0.06 },
] as const;
/** Where its middle hangs, and its posts, in the piece's own space. */
const SIGN_AT: V3 = [0, 1.96, 0];
const POST = { x: 2.78, h: 2.98, z: -0.32 } as const;
/** The rope in the hoisters' hands, in the sign's space. */
export const ROPE_GRIPS: readonly V3[] = [
  [3.33, 1.3, 0.2],
  [3.95, 0.98, 0.24],
];

/** A point on the sign's board, in the piece's own space. */
export const onSign = board(SIGN_AT, SIGN.lean, SIGN.roll);

/** Mom's garage sign, fifteen times bigger: a torn box flap with YOTTA in fat marker, half hoisted. */
export const giantSign: SetPiece = looks([5.6, 1], 1, (b) => {
  const { half: w, up: h } = SIGN;
  const flap: Pt[] = [
    [-w + 0.05, -h + 0.05], [-1.3, -h], [0.2, -h + 0.03], [1.5, -h - 0.01], [w - 0.34, -h + 0.02],
    [w - 0.27, -h + 0.16], [w - 0.12, -h + 0.14], [w, -h + 0.34], [w - 0.03, 0.2], [w, h - 0.05],
    [1.1, h], [0.95, h - 0.07], [0.8, h - 0.01], [-1.2, h], [-w + 0.42, h - 0.02],
    [-w + 0.3, h - 0.2], [-w + 0.14, h - 0.17], [-w, h - 0.42], [-w + 0.03, -0.2],
  ]; // prettier-ignore
  const face = 0xe3b98a;
  cutout(b, flap, onSign(), { thick: 0.12, color: face, edge: CRAFT.kraft });
  const f = 0.065;
  // The fold of the old box, and a dent.
  ink(b, [[-w + 0.08, 0.66], [w - 0.06, 0.63]], onSign(0, 0, f), { width: 0.05, color: CRAFT.kraft, shake: 0 }); // prettier-ignore
  ink(b, [[-w + 0.08, 0.61], [w - 0.06, 0.58]], onSign(0, 0, f), { width: 0.03, color: CRAFT.kraftDark, shake: 0 }); // prettier-ignore
  for (const l of SIGN_LETTERS)
    write(b, l.ch, onSign(l.x, l.y, f + 0.004, l.spin), {
      size: l.size,
      weight: 0.25,
      stretch: l.stretch,
    });
  const brown = 0xa67c48;
  tape(b, 1.25, 0.3, onSign(-w + 0.32, h - 0.3, f + 0.01, 0.75), brown);
  tape(b, 1.1, 0.3, onSign(w - 0.22, h - 0.24, f + 0.01, -0.7), brown);
  tape(b, 1.0, 0.28, onSign(-w + 0.24, -h + 0.18, f - 0.002, -0.7), brown);
  // Two timber posts with a pulley each.
  for (const s of [-1, 1]) {
    const x = s * POST.x;
    b.box(0.17, POST.h, 0.17, TIMBER, { at: [x, POST.h / 2, POST.z] }, 0);
    bar(b, [x, 1.5, POST.z], [x, 0.04, POST.z - 0.9], 0.1, TIMBER_DARK);
    b.box(0.7, 0.09, 0.3, TIMBER_DARK, { at: [x, 0.045, POST.z] }, 0);
    sandbag(b, x - s * 0.12, 0.09, POST.z + 0.05, 0);
    b.cylinder(0.13, 0.13, 0.1, IRON, {
      at: [x, POST.h - 0.16, POST.z + 0.16],
      rot: [Math.PI / 2, 0, 0],
    });
    const pulley: V3 = [x, POST.h - 0.04, POST.z + 0.17];
    const hole = onSign(s * (w - 0.28), h - 0.2, f + 0.03).at;
    b.sphere(0.07, IRON, { at: hole });
    bar(b, pulley, hole, 0.05, ROPE);
  }
  // The left rope is tied off on its post; the right one is in four hands.
  bar(b, [-POST.x - 0.13, POST.h - 0.1, POST.z + 0.17], [-POST.x - 0.1, 1.0, POST.z + 0.12], 0.05, ROPE); // prettier-ignore
  b.torus(0.12, 0.035, ROPE, { at: [-POST.x - 0.08, 0.95, POST.z + 0.13] });
  const [g0, g1] = ROPE_GRIPS;
  if (g0 && g1) {
    bar(b, [POST.x + 0.13, POST.h - 0.1, POST.z + 0.17], g0, 0.05, ROPE);
    bar(b, g0, g1, 0.05, ROPE);
    bar(b, g1, [g1[0] + 0.32, 0.05, g1[2] + 0.1], 0.05, ROPE);
  }
});

// ---- Backstage ----

/** A timber brace that holds a flat from behind: the flat at x 0, its foot at `REACH`, under a sandbag. */
export const BRACE = { reach: 0.95, h: 1.5 } as const;
export const brace: SetPiece = looks([1, 1], 1, (b) => {
  const { reach, h } = BRACE;
  bar(b, [0.06, h, 0], [reach, 0.08, 0], 0.12, TIMBER, 4);
  bar(b, [0.06, 0.08, 0], [reach + 0.1, 0.08, 0], 0.12, TIMBER_DARK, 4);
  bar(b, [0.06, 0.72, 0], [0.55, 0.7, 0], 0.09, TIMBER_DARK, 4);
  b.box(0.08, h + 0.06, 0.16, TIMBER, { at: [0.06, h / 2 + 0.03, 0] }, 0);
  sandbag(b, reach - 0.2, 0.12, 0, 0);
});

/** The big film lamp on its tripod: the light of the whole set. It looks along +z. */
export const filmLamp: SetPiece = looks([1.4, 1.4], 1, (b) => {
  const y = 2.35;
  for (const a of [0.3, 2.4, 4.5])
    bar(b, [0, 1.35, 0], [Math.sin(a) * 0.7, 0.03, Math.cos(a) * 0.7], 0.08, IRON);
  bar(b, [0, 0.9, 0], [0, y - 0.3, 0], 0.1, 0x8f8d98);
  sandbag(b, 0.1, 0.02, 0.1, 0.5);
  const at = board([0, y, 0], -0.42);
  const drum = (r0: number, r1: number, len: number, z: number, c: number) => {
    const p = at(0, 0, z);
    b.cylinder(r1, r0, len, c, { at: p.at, rot: [Math.PI / 2 + 0.42, 0, 0] }, 24);
  };
  drum(0.3, 0.46, 0.55, 0, 0x5b5866);
  drum(0.24, 0.3, 0.16, -0.34, IRON);
  drum(0.5, 0.5, 0.08, 0.29, IRON);
  const lens = at(0, 0, 0.34);
  b.add(new THREE.CircleGeometry(0.44, 28), 0xfff0cc, lens, 'glow');
  // The barn doors.
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const p = at(Math.cos(a) * 0.61, Math.sin(a) * 0.61, 0.43);
    const g = new THREE.BoxGeometry(0.7, 0.34, 0.03);
    g.rotateX(0.7).rotateZ(a - Math.PI / 2);
    b.add(g, IRON, p);
  }
  for (const s of [-1, 1]) bar(b, [s * 0.52, y, 0], [s * 0.3, y - 0.5, 0], 0.06, 0x8f8d98);
  bar(b, [-0.3, y - 0.5, 0], [0.3, y - 0.5, 0], 0.07, 0x8f8d98);
});

/** Two giant rolls of corrugated board on end in a timber rack, along z from the origin. */
export const boardRolls: SetPiece = looks([1.1, 2], 1, (b) => {
  const rolls = [
    { z: 0.5, r: 0.44, h: 1.5, c: CRAFT.kraft },
    { z: 1.48, r: 0.47, h: 1.15, c: CRAFT.kraftLight },
  ];
  for (const { z, r, h, c } of rolls) {
    const hole = r * 0.42;
    const tube = new THREE.Shape(arc(0, 0, r).map(([x, y]) => new THREE.Vector2(x, y)));
    tube.holes.push(new THREE.Path(arc(0, 0, hole).map(([x, y]) => new THREE.Vector2(x, y))));
    const g = new THREE.ExtrudeGeometry(tube, { depth: h, bevelEnabled: false, curveSegments: 24 });
    b.add(g, c, { at: [0, 0.1, z], rot: [-Math.PI / 2, 0, 0] });
    b.cylinder(hole, hole, 0.02, CRAFT.edge, { at: [0, h - 0.3, z] }, 20);
    // The end shows how it's wound: a dark gap with the board's wave in it, between pale liners.
    const top: Place = { at: [0, h + 0.103, z], rot: [-Math.PI / 2, 0, 0] };
    const ring = new THREE.RingGeometry(hole + 0.03, r - 0.03, 36);
    b.add(ring, CRAFT.edge, top);
    const mid = (r + hole) / 2;
    const amp = (r - hole) / 2 - 0.045;
    const k = 15;
    const wave: Pt[] = Array.from({ length: k * 8 + 1 }, (_, i) => {
      const a = (i / (k * 8)) * Math.PI * 2;
      const rr = mid + Math.sin(a * k) * amp;
      return [Math.cos(a) * rr, Math.sin(a) * rr];
    });
    ink(b, wave, top, { width: 0.035, shake: 0, color: tint(CRAFT.kraftLight, 0.15) });
    // A band of tape round it, and its loose end sticking out.
    b.cylinder(r + 0.008, r + 0.008, 0.16, CRAFT.tape, { at: [0, 0.1 + h * 0.6, z] }, 28);
    b.box(0.34, h * 0.96, 0.03, c, { at: [r * 0.72, 0.1 + h / 2, z + r * 0.86], rot: [0, 0.35, 0] }, 0); // prettier-ignore
  }
  b.box(1.1, 0.1, 2, TIMBER_DARK, { at: [0, 0.05, 1] }, 0);
  for (const x of [-0.55, 0.55])
    for (const z of [0, 1.98]) b.box(0.1, 0.95, 0.1, TIMBER, { at: [x, 0.47, z] }, 0);
  for (const x of [-0.55, 0.55]) b.box(0.08, 0.1, 2, TIMBER, { at: [x, 0.82, 1] }, 0);
});

/** The flatbed cutter, 1.4 wide and 2.5 deep, its middle at the origin; the next cloud is half cut. */
export const cutterTable: SetPiece = looks([1.4, 2.5], 1, (b) => {
  const w = 1.4;
  const d = 2.5;
  const h = 0.74;
  b.box(w, 0.16, d, 0x6a6678, { at: [0, h - 0.08, 0] }, 0.03);
  b.box(w - 0.14, 0.02, d - 0.14, CRAFT.mat, { at: [0, h + 0.005, 0] }, 0);
  for (const x of [-0.56, 0.56])
    for (const z of [-1.05, 1.05])
      b.box(0.13, h - 0.16, 0.13, IRON, { at: [x, (h - 0.16) / 2, z] }, 0);
  b.box(w - 0.2, 0.05, d - 0.4, IRON, { at: [0, 0.18, 0] }, 0);
  const on: Place = { at: [0, h + 0.05, 0], rot: [-Math.PI / 2, 0, 0] };
  cutout(b, [[-0.6, -1.12], [0.58, -1.12], [0.6, 1.1], [-0.58, 1.12]], on, { color: CRAFT.kraftLight, thick: 0.06 }); // prettier-ignore
  // What is already cut lies in paint; the rest is still a line.
  const up: Place = { at: [0, h + 0.086, 0], rot: [-Math.PI / 2, 0, 0] };
  const cloud: Pt[] = [
    [-0.42, -0.86], [0.4, -0.86], [0.47, -0.66], [0.36, -0.46], [0.24, -0.42],
    [0.12, -0.2], [-0.14, -0.2], [-0.26, -0.42], [-0.44, -0.5], [-0.5, -0.7],
  ]; // prettier-ignore
  cutout(b, cloud, { at: [0, h + 0.1, 0], rot: [-Math.PI / 2, 0, 0] }, { color: 0xe2ddcf, thick: 0.05, outline: 0.05 }); // prettier-ignore
  ink(b, cloud.map(([x, y]): Pt => [x, y + 1.2]).slice(1, 7), up, { width: 0.05 });
  // The gantry across it, its knife on the line.
  const gz = -0.62;
  for (const s of [-1, 1]) b.box(0.13, 0.42, 0.28, IRON, { at: [s * 0.68, h + 0.13, gz] }, 0.02);
  b.box(1.5, 0.16, 0.2, 0xc9c4d2, { at: [0, h + 0.34, gz] }, 0.02);
  b.box(0.28, 0.3, 0.2, CRAFT.violet, { at: [0.12, h + 0.28, gz + 0.16] }, 0.03);
  b.cone(0.05, 0.14, IRON, { at: [0.12, h + 0.13, gz + 0.18], rot: [Math.PI, 0, 0] }, 8);
});

// ---- The designers ----

interface Designer {
  top: number;
  hair: number;
  skin: number;
  legs?: number;
  apron?: boolean;
  bun?: boolean;
  /** Leans forward (back when negative), from the hips. */
  lean?: number;
  /** Left out when the arm is a piece of its own. */
  left?: V3;
  right: V3;
  /** Elbows, for folded arms. */
  elbows?: readonly [V3, V3];
  /** Looks up by this much. */
  up?: number;
}

const MUSTARD = 0xb8904a;
const SAGE = 0x7f9678;
const RUST = 0xa9633f;
const OAT = 0xb9ab92;

/** Someone of the design team, about 1.2 tall, on their own feet, facing +z; `left` is at −x. */
function designer(b: ModelBuilder, d: Designer): void {
  const lean = d.lean ?? 0;
  const hip = 0.4;
  const tip = (x: number, y: number, z: number): V3 => [
    x,
    hip + (y - hip) * Math.cos(lean) - z * Math.sin(lean),
    z * Math.cos(lean) + (y - hip) * Math.sin(lean),
  ];
  const legs = d.legs ?? 0x5d5a68;
  for (const s of [-1, 1]) {
    // A step apart when they lean into it.
    const z = lean === 0 ? 0 : s * 0.14;
    bar(b, [s * 0.1, 0.05, z], [s * 0.08, 0.42, 0], 0.15, legs, 10);
    b.box(0.13, 0.08, 0.22, 0x8a7460, { at: [s * 0.1, 0.04, z + 0.03] }, 0.03);
  }
  b.capsule(0.185, 0.24, d.top, { at: tip(0, 0.6, 0), rot: [lean, 0, 0] });
  if (d.apron) {
    const g = new THREE.CylinderGeometry(0.2, 0.215, 0.42, 16, 1, true, -1.15, 2.3);
    b.add(g, CRAFT.kraftLight, { at: tip(0, 0.52, 0.005), rot: [lean, 0, 0] });
    b.box(0.17, 0.09, 0.02, CRAFT.kraft, { at: tip(0, 0.48, 0.215), rot: [lean, 0, 0] }, 0);
  }
  ([d.left, d.right] as const).forEach((hand, i) => {
    if (!hand) return;
    const s = i === 0 ? -1 : 1;
    const shoulder = tip(s * 0.17, 0.76, 0);
    const elbow = d.elbows?.[i];
    if (elbow) {
      bar(b, shoulder, elbow, 0.12, d.top, 9);
      b.sphere(0.06, d.top, { at: elbow });
      bar(b, elbow, hand, 0.11, d.top, 9);
    } else bar(b, shoulder, hand, 0.115, d.top, 9);
    b.sphere(0.072, d.skin, { at: hand });
  });
  const up = d.up ?? 0;
  const head = tip(0, 1.0, 0.02);
  const on = (x: number, y: number, z: number): V3 => {
    const c = Math.cos(up);
    const n = Math.sin(up);
    return [head[0] + x, head[1] + y * c + z * n, head[2] + z * c - y * n];
  };
  b.sphere(0.205, d.skin, { at: head }, [1, 0.97, 1]);
  b.sphere(0.216, d.hair, { at: on(0, 0.045, -0.045) }, [1, 0.88, 0.96]);
  if (d.bun) b.sphere(0.1, d.hair, { at: on(0, 0.21, -0.12) });
  for (const s of [-1, 1]) {
    b.sphere(0.03, CRAFT.ink, { at: on(s * 0.075, 0.01, 0.188) }, [0.85, 1.25, 0.6]);
    b.sphere(0.04, tint(d.skin, -0.1), { at: on(s * 0.2, -0.02, 0) }, [0.5, 1, 0.8]);
  }
}

const SKIN = { light: 0xd9a988, tan: 0xb98660, deep: 0x7a5038 } as const;
const HAIR = { brown: 0x5a3c28, ginger: 0xa85c30, grey: 0x9a938c, dark: 0x3a2c28 } as const;
const person = (d: Designer, more?: (b: ModelBuilder) => void): SetPiece =>
  looks([0.8, 0.8], 1, (b) => {
    designer(b, d);
    more?.(b);
  });

/** The two on the rope, hanging back on it; they face the post. */
export const hoister1 = person({ top: MUSTARD, hair: HAIR.brown, skin: SKIN.light, apron: true, lean: -0.32, left: [-0.06, 1.3, 0.3], right: [0.06, 1.16, 0.24], up: 0.35 }); // prettier-ignore
export const hoister2 = person({ top: SAGE, hair: HAIR.dark, skin: SKIN.deep, bun: true, lean: -0.42, left: [-0.05, 1.04, 0.3], right: [0.06, 0.92, 0.22], up: 0.3 }); // prettier-ignore
/** At the sun's crank: bent over it, both hands on the handle in front. */
export const cranker = person({ top: RUST, hair: HAIR.grey, skin: SKIN.light, apron: true, lean: 0.24, left: [-0.1, 0.74, 0.5], right: [0.1, 0.8, 0.5] }); // prettier-ignore
/** Holds the bird's stick up high, looking up at it. */
export const birdHolder = person({ top: MUSTARD, hair: HAIR.ginger, skin: SKIN.light, bun: true, left: [-0.03, 1.02, 0.3], right: [0.04, 1.26, 0.26], up: 0.5 }); // prettier-ignore
/** Paints a tree: a pot of paint in the right hand; the arm with the brush is `paintArm`. */
export const painter = person(
  { top: OAT, hair: HAIR.dark, skin: SKIN.tan, apron: true, right: [0.3, 0.52, 0.16] }, // prettier-ignore
  (b) => {
    b.cylinder(0.1, 0.085, 0.16, 0xb8b2a8, { at: [0.32, 0.38, 0.2] }, 14);
    b.cylinder(0.085, 0.085, 0.01, CRAFT.leaf, { at: [0.32, 0.465, 0.2] }, 14);
  },
);
/** The painter's arm and brush, from the shoulder at the origin along +z, so a `peck` paints up and down. */
export const paintArm: SetPiece = looks([0.3, 0.8], 1, (b) => {
  bar(b, [0, 0, 0], [0, 0.12, 0.34], 0.115, OAT, 9);
  b.sphere(0.072, SKIN.tan, { at: [0, 0.13, 0.36] });
  bar(b, [0, 0.1, 0.3], [0, 0.26, 0.62], 0.045, TIMBER);
  b.box(0.13, 0.13, 0.05, CRAFT.leaf, { at: [0, 0.3, 0.68], rot: [-0.5, 0, 0] }, 0);
});
/** Holds the brace still with both hands. */
export const braceHolder = person({ top: SAGE, hair: HAIR.ginger, skin: SKIN.light, apron: true, lean: 0.2, left: [-0.16, 0.78, 0.44], right: [0.16, 0.82, 0.44] }); // prettier-ignore
/** Pulls a length of tape off the roll. */
export const taper = person(
  { top: RUST, hair: HAIR.brown, skin: SKIN.deep, bun: true, left: [-0.26, 0.72, 0.36], right: [0.34, 0.9, 0.26] }, // prettier-ignore
  (b) => {
    b.torus(0.1, 0.045, 0xa67c48, { at: [0.36, 0.98, 0.3] });
    bar(b, [-0.24, 0.76, 0.4], [0.32, 1.06, 0.32], 0.06, CRAFT.tape, 4);
  },
);
/** Steps back, arms folded, to judge it all. */
export const judge = person({
  top: MUSTARD,
  hair: HAIR.grey,
  skin: SKIN.tan,
  legs: 0x7a6a58,
  left: [0.1, 0.62, 0.25],
  right: [-0.1, 0.67, 0.27],
  elbows: [
    [-0.27, 0.58, 0.12],
    [0.27, 0.58, 0.12],
  ],
  up: 0.15,
});

/** A bird cut out of board on its long stick, held at 1.1 up; its foot at the origin. */
export const stickBird: SetPiece = looks([0.8, 0.3], 1, (b) => {
  bar(b, [0, 0.95, 0], [0, 1.95, 0], 0.05, TIMBER);
  const at = board([0, 2.0, 0], 0.3);
  const bird: Pt[] = [
    [-0.5, 0.26], [-0.3, 0.32], [-0.1, 0.12], [0.02, 0.1], [0.2, 0.34], [0.46, 0.34],
    [0.28, 0.18], [0.2, 0.02], [0.32, -0.04], [0.18, -0.08], [0.04, -0.14], [-0.16, -0.1], [-0.28, 0.1],
  ]; // prettier-ignore
  cutout(b, bird, at(), { thick: 0.06, color: 0xe6e0d2, outline: 0.045 });
  ink(b, arc(0.17, 0.0, 0.012), at(0, 0, 0.034), { width: 0.03 });
});
