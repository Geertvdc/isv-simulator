import * as THREE from 'three';
import { type Model, ModelBuilder, tint } from '../kit';
import { type Pt, arc, cutout, ink, tape } from '../prototype/craft';
import { CRAFT } from '../prototype/levels';

/**
 * What stands on the cardboard office's walls, 5-2 Design Sprint: four large
 * silhouettes. Segfault in the only real box, Prod beside a cut-out of
 * itself, the scissors and the tape that made it all. Each stands on its
 * wall's cap, its middle at the origin.
 */

const FUR = 0x8b8f98;
const STRIPE = 0x5c606a;
const PALE = 0xc9c8c6;

const tube = (pts: readonly [number, number, number][], r: number) =>
  new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))),
    24,
    r,
    8,
    false,
  );

/** Segfault asleep in the only real cardboard box: head on the rim, tail over it. Its back is `catBack`. */
export function catBox(): Model {
  const b = new ModelBuilder();
  const [w, h, d, t] = [1.2, 0.36, 0.72, 0.04];
  const inside = tint(CRAFT.edge, -0.25);
  b.box(w - 0.02, 0.02, d - 0.02, inside, { at: [0, 0.012, 0] }, 0);
  for (const s of [-1, 1]) {
    b.box(w, h, t, CRAFT.kraftLight, { at: [0, h / 2, (s * (d - t)) / 2] }, 0);
    b.box(t, h, d, CRAFT.kraftLight, { at: [(s * (w - t)) / 2, h / 2, 0] }, 0);
    // The side flaps, open.
    b.box(
      0.34,
      0.03,
      d - 0.04,
      CRAFT.kraft,
      { at: [s * (w / 2 + 0.15), h - 0.07, 0], rot: [0, 0, -s * 0.45] },
      0,
    );
  }
  // The back flap, folded out; tape on the front.
  b.box(
    w - 0.04,
    0.3,
    0.03,
    CRAFT.kraft,
    { at: [0, h - 0.05, -d / 2 - 0.13], rot: [-1.2, 0, 0] },
    0,
  );
  tape(b, 0.16, h - 0.04, { at: [-0.02, h / 2, d / 2 + 0.002] });
  // Its head, on the front rim.
  const [hx, hy, hz] = [-0.3, h + 0.12, d / 2 - 0.1];
  b.sphere(0.19, FUR, { at: [hx, hy, hz] }, [1.12, 0.92, 0.95]);
  for (const s of [-1, 1]) {
    b.cone(
      0.085,
      0.18,
      FUR,
      { at: [hx + s * 0.13, hy + 0.19, hz - 0.03], rot: [0, 0, -s * 0.3] },
      4,
    );
    b.cone(
      0.045,
      0.11,
      0xc08d92,
      { at: [hx + s * 0.127, hy + 0.185, hz + 0.02], rot: [0, 0, -s * 0.3] },
      4,
    );
    // Closed eyes.
    ink(
      b,
      arc(hx + s * 0.085, hy + 0.05, 0.045, 0.035, Math.PI, Math.PI * 2),
      { at: [0, 0, hz + 0.175], rot: [0, 0, 0] },
      {
        width: 0.024,
        shake: 0,
      },
    );
    b.sphere(0.075, FUR, { at: [hx + s * 0.13, h + 0.01, d / 2 + 0.01] }, [1, 0.7, 1.1]);
  }
  b.sphere(0.075, PALE, { at: [hx, hy - 0.045, hz + 0.14] }, [1.2, 0.8, 0.8]);
  b.sphere(0.022, 0xb0757c, { at: [hx, hy - 0.01, hz + 0.2] });
  for (const x of [-0.07, 0, 0.07])
    b.box(0.024, 0.07, 0.02, STRIPE, { at: [hx + x, hy + 0.145, hz + 0.09], rot: [-0.7, 0, 0] }, 0);
  // The tail, over the rim and down the front, its tip curled.
  const z = d / 2;
  b.add(
    tube(
      [
        [0.42, h - 0.04, 0.1],
        [0.44, h + 0.07, z - 0.05],
        [0.44, h - 0.02, z + 0.06],
        [0.42, 0.16, z + 0.07],
        [0.32, 0.07, z + 0.08],
        [0.23, 0.12, z + 0.08],
      ],
      0.05,
    ),
    FUR,
    {},
  );
  b.sphere(0.056, STRIPE, { at: [0.23, 0.12, z + 0.08] });
  return b.build();
}

/** Where the cat's back is in its box: it swells from here as it breathes. */
export const CAT_BACK = { x: 0.12, y: 0.33, z: -0.02 };

/** Segfault's back, tabby stripes across it, its middle at the origin. */
export function catBack(): Model {
  const b = new ModelBuilder();
  b.sphere(0.3, FUR, {}, [1.35, 0.85, 0.9]);
  for (const x of [-0.18, -0.03, 0.12, 0.25]) {
    const r = 0.262 * Math.sqrt(Math.max(0.1, 1 - (x / 0.42) ** 2));
    b.torus(r, 0.022, STRIPE, { at: [x, 0, 0], rot: [0, Math.PI / 2, 0] }, Math.PI);
  }
  return b.build();
}

/** A leaf from (x, y), `l` long, leaning `a` from upright. */
function leaf(x: number, y: number, l: number, a: number, w = 0.42): Pt[] {
  const side = (s: number): Pt[] =>
    [0.15, 0.4, 0.65, 0.88].map((t): Pt => [s * Math.sin(t * Math.PI) * l * w * 0.5, t * l]);
  const own: Pt[] = [[0, 0], ...side(1), [0, l], ...side(-1).reverse()];
  return own.map(([px, py]): Pt => [
    x + px * Math.cos(a) + py * Math.sin(a),
    y - px * Math.sin(a) + py * Math.cos(a),
  ]);
}

/** Prod: a small real cutting in a mug, in front of a cut-out of itself five times bigger. */
export function prodPair(): Model {
  const b = new ModelBuilder();
  const green = 0x6f9458;
  // The cut-out: pot, stem and leaves, on a stand behind.
  const back = -0.18;
  b.box(0.6, 0.05, 0.3, CRAFT.kraftDark, { at: [-0.04, 0.025, back] }, 0);
  const pot: Pt[] = [
    [-0.2, 0.04],
    [0.2, 0.04],
    [0.27, 0.42],
    [-0.27, 0.42],
  ];
  const at = (z: number) => ({ at: [-0.04, 0, back + z] as [number, number, number] });
  for (const [i, [y, l, a]] of (
    [
      [0.55, 0.52, -1.0],
      [0.55, 0.52, 1.0],
      [0.68, 0.5, -0.45],
      [0.7, 0.5, 0.5],
      [0.8, 0.46, 0],
    ] as const
  ).entries())
    cutout(b, leaf(0, y - 0.08, l, a), at(i * 0.012), {
      thick: 0.03,
      color: i % 2 === 0 ? green : tint(green, -0.14),
      outline: 0.03,
    });
  ink(
    b,
    [
      [0, 0.4],
      [0, 0.8],
    ],
    at(0.09),
    { width: 0.045 },
  );
  cutout(b, pot, at(0.09), { thick: 0.04, color: 0x7a62bd, outline: 0.035 });
  // The real one.
  const [mx, mz] = [0.25, 0.27];
  b.cylinder(0.1, 0.09, 0.2, PALE, { at: [mx, 0.1, mz] });
  b.cylinder(0.085, 0.085, 0.01, 0x4a3628, { at: [mx, 0.2, mz] });
  b.torus(0.055, 0.018, PALE, { at: [mx + 0.12, 0.1, mz] });
  for (const [a, l] of [
    [-0.6, 0.2],
    [0.55, 0.22],
    [0, 0.26],
  ] as const)
    cutout(
      b,
      leaf(0, 0, l, a, 0.5),
      { at: [mx, 0.19, mz + a * 0.02], rot: [-0.25, 0, 0] },
      {
        thick: 0.015,
        color: 0x5fae4c,
        back: 0x5fae4c,
        edge: 0x3f7a35,
      },
    );
  return b.build();
}

/** The giant scissors that cut the office out, lying open along a wall two tiles long. */
export function giantScissors(): Model {
  const b = new ModelBuilder();
  const steel = 0xa3a8b0;
  for (const s of [-1, 1]) {
    // Points up is to the back; each half turned a little round the rivet.
    const turn = s * 0.17;
    const y = 0.05 + (s > 0 ? 0.05 : 0);
    const place = {
      at: [0, y, 0.12] as [number, number, number],
      rot: [-Math.PI / 2, 0, turn] as [number, number, number],
    };
    cutout(
      b,
      [
        [-0.07 * s, -0.2],
        [0.07 * s, -0.2],
        [0.1 * s, 0.1],
        [0.05 * s, 0.75],
        [-0.05 * s, 1.0],
        [-0.06 * s, 0.1],
      ],
      place,
      {
        thick: 0.045,
        color: s > 0 ? steel : tint(steel, -0.16),
        edge: 0x565b64,
        outline: 0.022,
      },
    );
    const ring = new THREE.TorusGeometry(0.2, 0.062, 8, 24);
    ring.scale(0.85, 1.25, 1);
    const [cx, cy] = [-s * 0.16, -0.42];
    ring.translate(cx, cy, 0);
    b.add(ring, 0x7a5fd0, place);
  }
  b.cylinder(0.055, 0.055, 0.05, 0x565b64, { at: [0, 0.135, 0.12] });
  return b.build();
}

/** A giant roll of packing tape lying on its side, its loose end just over the wall's edge. */
export function tapeRoll(): Model {
  const b = new ModelBuilder();
  const h = 0.36;
  const ring = (r0: number, r1: number, y0: number, y1: number, color: number) => {
    const g = new THREE.LatheGeometry(
      (
        [
          [r0, y0],
          [r1, y0],
          [r1, y1],
          [r0, y1],
          [r0, y0],
        ] as const
      ).map(([r, y]) => new THREE.Vector2(r, y)),
      36,
    );
    const facets = g.toNonIndexed();
    facets.computeVertexNormals();
    b.add(facets, color, {});
  };
  const amber = 0xb08a4e;
  ring(0.31, 0.45, 0, h, amber);
  ring(0.27, 0.31, 0, h + 0.012, CRAFT.kraftLight);
  // The layers of tape, as rings on its side.
  for (const r of [0.35, 0.4])
    b.add(new THREE.RingGeometry(r, r + 0.014, 36), tint(amber, -0.3), {
      at: [0, h + 0.003, 0],
      rot: [-Math.PI / 2, 0, 0],
    });
  // The loose end, run off the front of the roll and down the wall's face.
  b.box(0.3, 0.02, 0.62, amber, { at: [0.3, 0.012, 0.66] }, 0);
  b.box(0.3, 0.13, 0.02, amber, { at: [0.3, -0.055, 1.02], rot: [-0.25, 0, 0] }, 0);
  return b.build();
}
