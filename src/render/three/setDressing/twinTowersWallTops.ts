import * as THREE from 'three';
import { type Model, ModelBuilder, tint } from '../kit';
import { WALL_HEIGHT } from '../layout';
import type { TwinTopKind } from '../rooms/twinTowersRoom';
import { LINE_GLOW } from '../roomModels/twinTowers';
import { TRIBE } from '../towers/levels';
import { segfaultCat } from './onCall';

/**
 * The big kit on the walls of 5-3 Monorepo's towers: a few large shapes per
 * tribe, not a shelf of small ones. The front end's giant mouse pointer,
 * its three screen sizes in a row, the light/dark switch and the color
 * wheel; the back end's three databases, its terminal and rack, a fan and
 * the cables pouring down the wall. Each stands on the cap at its origin,
 * the ones on the long side walls lying along z to be read from above.
 */

const WHITE = 0xe6edf3;
const INK = 0x2a3440;
const BLUE = 0x3f8fe0;
const STEEL = 0x525d69;
const STEEL_LIGHT = 0x6d7986;
const BLACK = 0x1d2228;

type V3 = [number, number, number];

/** A round bar from `a` to `c`. */
function rod(b: ModelBuilder, a: V3, c: V3, t: number, color: number): void {
  const d = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
  const g = new THREE.CylinderGeometry(t / 2, t / 2, d.length(), 10);
  g.applyQuaternion(
    new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()),
  );
  b.add(g, color, { at: [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2] });
}

/** The arrow every front end is made with, its tip at the top left, `s` tall. */
function pointerShape(s: number, grow: number): THREE.Shape {
  const outline: [number, number][] = [
    [0, 1],
    [0, 0.12],
    [0.2, 0.3],
    [0.34, 0],
    [0.49, 0.07],
    [0.36, 0.36],
    [0.63, 0.38],
  ];
  const cx = 0.24;
  const cy = 0.48;
  return new THREE.Shape(
    outline.map(
      ([x, y]) => new THREE.Vector2(((x - cx) * grow + cx - 0.3) * s, ((y - cy) * grow + cy) * s),
    ),
  );
}

/** The giant mouse pointer: a white slab of an arrow in a dark outline, on a round blue foot. */
function pointer(): Model {
  const b = new ModelBuilder();
  b.cylinder(0.4, 0.42, 0.06, BLUE, { at: [0, 0.03, 0] }, 32);
  b.cylinder(0.05, 0.05, 0.2, INK, { at: [0, 0.14, -0.02] }, 12);
  const s = 0.7;
  const slab = (grow: number, depth: number, color: number, z: number) => {
    const g = new THREE.ExtrudeGeometry(pointerShape(s, grow), { depth, bevelEnabled: false });
    b.add(g, color, { at: [0.02, 0.14, z], rot: [-0.18, 0, 0] });
  };
  slab(1.24, 0.12, INK, -0.08);
  slab(1, 0.02, WHITE, 0.045);
  return b.build();
}

/** The same page on one screen: a header, a picture, two cards, all in the front end's blues. */
function page(b: ModelBuilder, x: number, y: number, z: number, w: number, h: number): void {
  const wide = w > h;
  b.screen(w, h, 0x55616b, { at: [x, y, z] });
  b.screen(w, h * 0.14, LINE_GLOW.fe, { at: [x, y + h * 0.43, z + 0.002] });
  b.screen(w * 0.84, h * 0.32, 0x2d4c68, { at: [x, y + h * 0.13, z + 0.002] });
  const cards = wide ? 3 : 1;
  for (let k = 0; k < cards; k++) {
    const cw = (w * 0.84) / cards - (cards > 1 ? 0.03 : 0);
    const cx = x + (k - (cards - 1) / 2) * ((w * 0.84) / cards + 0.01);
    b.screen(cw, h * 0.22, 0x39424a, { at: [cx, y - h * 0.26, z + 0.002] });
  }
}

/** Desktop, tablet, phone: the same page three times, breaking in none of them. */
function devices(): Model {
  const b = new ModelBuilder();
  const device = (x: number, z: number, w: number, h: number, stand: boolean) => {
    const y0 = stand ? 0.17 : 0.03;
    if (stand) {
      b.box(0.36, 0.03, 0.24, STEEL_LIGHT, { at: [x, 0.015, z - 0.03] }, 0.01);
      b.box(0.09, 0.2, 0.05, STEEL_LIGHT, { at: [x, 0.1, z - 0.05] }, 0);
    } else b.box(w * 0.7, 0.03, 0.2, STEEL_LIGHT, { at: [x, 0.015, z] }, 0);
    b.box(w + 0.07, h + 0.07, 0.06, WHITE, { at: [x, y0 + h / 2 + 0.035, z] }, 0.028);
    page(b, x, y0 + h / 2 + 0.035, z + 0.032, w, h);
  };
  device(-0.68, -0.08, 1.02, 0.56, true);
  device(0.35, 0.02, 0.44, 0.58, false);
  device(0.95, 0.1, 0.24, 0.44, false);
  return b.build();
}

/** A stadium lying flat along z, `l` long and `w` wide, `h` high. */
function pill(b: ModelBuilder, l: number, w: number, y: number, h: number, color: number): void {
  const r = w / 2;
  const s = new THREE.Shape();
  s.absarc(0, l / 2 - r, r, 0, Math.PI, false);
  s.absarc(0, -(l / 2 - r), r, Math.PI, Math.PI * 2, false);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 20 });
  g.rotateX(-Math.PI / 2);
  b.add(g, color, { at: [0, y, 0] });
}

/** The wall-size switch: set to light, the sun on its knob, the moon left in the dark end. */
function toggle(): Model {
  const b = new ModelBuilder();
  const [l, w] = [2.5, 0.8];
  pill(b, l, w, 0, 0.1, WHITE);
  pill(b, l - 0.1, w - 0.1, 0.1, 0.012, BLUE);
  const end = l / 2 - w / 2;
  // The moon at the far end: a disc with a bite of the track's blue out of it.
  b.cylinder(0.17, 0.17, 0.012, 0xd5e4f2, { at: [0.02, 0.118, -end] }, 28);
  b.cylinder(0.15, 0.15, 0.014, BLUE, { at: [0.1, 0.12, -end - 0.05] }, 28);
  // The knob at the near end, the sun on it.
  b.cylinder(0.32, 0.33, 0.12, WHITE, { at: [0, 0.17, end] }, 36);
  b.cylinder(0.12, 0.12, 0.016, 0xe0a52e, { at: [0, 0.236, end] }, 24);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    b.box(0.075, 0.012, 0.04, 0xe0a52e, {
      at: [Math.cos(a) * 0.205, 0.236, end + Math.sin(a) * 0.205],
      rot: [0, -a, 0],
    });
  }
  return b.build();
}

/** The color wheel, propped toward the camera: twelve wedges, greyed so the stations stay brighter. */
function colorWheel(): Model {
  const b = new ModelBuilder();
  const tilt = 0.35;
  b.box(0.5, 0.2, 0.08, STEEL_LIGHT, { at: [0, 0.1, -0.25] }, 0);
  const at: V3 = [0, 0.2, 0];
  b.cylinder(0.47, 0.47, 0.05, WHITE, { at, rot: [tilt, 0, 0] }, 40);
  for (let k = 0; k < 12; k++) {
    const g = new THREE.RingGeometry(0.15, 0.43, 6, 1, (k / 12) * Math.PI * 2, Math.PI / 6);
    g.rotateX(-Math.PI / 2 + tilt);
    const c = new THREE.Color().setHSL(k / 12, 0.42, 0.52).getHex();
    b.add(g, c, { at: [0, 0.2 + 0.027 * Math.cos(tilt), 0.027 * Math.sin(tilt)] });
  }
  return b.build();
}

/** Three databases in a row, piped together: replica, primary, and the one nobody dares restart. */
function databases(): Model {
  const b = new ModelBuilder();
  for (const [k, x] of [-0.92, 0, 0.92].entries()) {
    const [r, h] = [0.36, 0.2];
    for (let d = 0; d < 3; d++) {
      const y = 0.03 + d * (h + 0.025);
      b.cylinder(r, r, h, STEEL, { at: [x, y + h / 2, 0] }, 32);
      b.cylinder(r - 0.03, r - 0.03, 0.03, BLACK, { at: [x, y - 0.012, 0] }, 28);
      const lit = k === 2 && d === 1 ? 0x7a4a10 : LINE_GLOW.be;
      b.screen(0.24, 0.045, lit, { at: [x - 0.04, y + h / 2, r + 0.004] });
    }
    b.cylinder(r - 0.06, r - 0.06, 0.01, STEEL, { at: [x, 0.7, 0] }, 32);
  }
  for (const x of [-0.46, 0.46])
    for (const y of [0.18, 0.5])
      rod(b, [x - 0.16, y, 0], [x + 0.16, y, 0], 0.09, tint(TRIBE.be, -0.35));
  return b.build();
}

/** The terminal they actually use, a deep old tube, and the half rack it runs on. */
function terminal(): Model {
  const b = new ModelBuilder();
  const x = -0.72;
  b.box(0.7, 0.08, 0.6, STEEL, { at: [x, 0.04, 0] }, 0.015);
  b.box(0.96, 0.72, 0.4, STEEL_LIGHT, { at: [x, 0.45, 0.12] }, 0.05);
  b.box(0.66, 0.5, 0.36, STEEL, { at: [x, 0.43, -0.22] }, 0.05);
  b.box(0.8, 0.56, 0.02, BLACK, { at: [x, 0.47, 0.322] }, 0);
  const c = LINE_GLOW.be;
  [0.5, 0.34, 0.58, 0.26].forEach((w, k) => {
    b.screen(w, 0.045, c, { at: [x - 0.33 + w / 2, 0.68 - k * 0.1, 0.334] });
  });
  // The rack: four units, a row of lights each.
  const rx = 0.62;
  b.box(1.16, 0.74, 0.6, BLACK, { at: [rx, 0.37, 0] }, 0.015);
  b.box(1.2, 0.03, 0.64, STEEL_LIGHT, { at: [rx, 0.75, 0] }, 0);
  for (let r = 0; r < 4; r++) {
    const y = 0.12 + r * 0.165;
    b.box(1.06, 0.13, 0.02, 0x3a434d, { at: [rx, y, 0.31] }, 0);
    for (let k = 0; k < 6; k++)
      if ((r * 2 + k) % 4 !== 3)
        b.screen(0.055, 0.04, (r + k) % 7 === 2 ? 0x7a4a10 : c, {
          at: [rx - 0.44 + k * 0.09, y, 0.322],
        });
    b.box(0.34, 0.03, 0.01, BLACK, { at: [rx + 0.3, y, 0.322] }, 0);
  }
  return b.build();
}

/** The fan's housing lying on the cap; its blades are `fanBladesModel`, so they can turn. */
function fan(): Model {
  const b = new ModelBuilder();
  b.box(1.0, 0.16, 1.5, STEEL, { at: [0, 0.08, 0] }, 0.02);
  b.cylinder(0.47, 0.47, 0.02, BLACK, { at: [0, 0.166, 0] }, 40);
  b.torus(0.47, 0.035, STEEL_LIGHT, { at: [0, 0.18, 0], rot: [Math.PI / 2, 0, 0] });
  for (const z of [-0.64, 0.64]) b.box(0.7, 0.02, 0.06, LINE_GLOW.be, { at: [0, 0.165, z] }, 0);
  return b.build();
}

/** How high the blades turn over the cap. */
export const FAN_BLADE_Y = 0.2;

/** Five broad blades round a hub, flat in the fan's housing. */
export function fanBladesModel(): Model {
  const b = new ModelBuilder();
  for (let k = 0; k < 5; k++) {
    const g = new THREE.RingGeometry(0.1, 0.42, 6, 1, 0, 0.8);
    g.rotateX(-Math.PI / 2);
    g.rotateY((k / 5) * Math.PI * 2);
    b.add(g, 0x9aa6b2, {});
  }
  b.cylinder(0.12, 0.12, 0.04, STEEL_LIGHT, { at: [0, 0.015, 0] }, 20);
  b.cylinder(0.05, 0.05, 0.01, tint(TRIBE.be, -0.2), { at: [0, 0.04, 0] }, 16);
  return b.build();
}

/** The cable waterfall: a tray of cables on the cap that tips over the wall's inner edge (−x) to the floor. */
function cableFall(): Model {
  const b = new ModelBuilder();
  b.box(0.62, 0.12, 1.5, STEEL, { at: [0.12, 0.06, 0] }, 0.015);
  b.box(0.5, 0.02, 1.4, BLACK, { at: [0.12, 0.125, 0] }, 0);
  const colors = [0x4d9a5f, 0x3b6e8f, 0x4d9a5f, 0x7d8995, 0x3f7f4d, 0x4d9a5f, 0x3b6e8f, 0x7d8995];
  colors.forEach((c, k) => {
    const z = -0.6 + k * 0.17;
    const out = 0.6 + (k % 3) * 0.03;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.32, 0.12, z * 0.9),
      new THREE.Vector3(-0.1, 0.2, z * 0.95),
      new THREE.Vector3(-0.44, 0.14, z),
      new THREE.Vector3(-out, -0.12, z),
      new THREE.Vector3(-out - 0.02, -0.7, z * 0.92),
      new THREE.Vector3(-0.72, -WALL_HEIGHT + 0.02, z * 0.8),
    ]);
    b.add(new THREE.TubeGeometry(curve, 24, 0.05, 7, false), c, {});
  });
  return b.build();
}

export const TWIN_TOPS: Readonly<Record<TwinTopKind, () => Model>> = {
  pointer,
  devices,
  toggle,
  colorWheel,
  databases,
  terminal,
  fan,
  cableFall,
};

/** How tall the kit may stand on its wall: the order cards start just over the front end's back wall. */
export const TWIN_TOP_MAX = 1.05;

/** The On Call cat's grey fur, and the lighter grey it needs over dark mode's cap. */
const FUR = 0x8a8580;
const FUR_LIGHT = 0xb5afa6;

/** Segfault, head toward light mode, tail over dark mode, its fur light enough to find on the dark cap. */
export function seamCat(): Model {
  const m = segfaultCat.model(0);
  const from = new THREE.Color(FUR);
  const to = new THREE.Color(FUR_LIGHT);
  const colors = m.body.getAttribute('color');
  for (let i = 0; i < colors.count; i++)
    if (
      Math.abs(colors.getX(i) - from.r) < 1e-3 &&
      Math.abs(colors.getY(i) - from.g) < 1e-3 &&
      Math.abs(colors.getZ(i) - from.b) < 1e-3
    )
      colors.setXYZ(i, to.r, to.g, to.b);
  return m;
}
