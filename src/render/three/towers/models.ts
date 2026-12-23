import * as THREE from 'three';
import { tileHash } from '../../mapShape';
import { type Model, ModelBuilder, tint } from '../kit';
import { STATION_HEIGHT } from '../layout';
import { pixelText } from '../reorg/models';
import { TOWERS_GROUND_Y, TRIBE } from './levels';
import { HANDS, TUG_GOAL, type YardPlan } from './plan';

/** The models of 5-3's courtyard, its belts and its shuttle, all built in code. */

type V3 = [number, number, number];

/** Light mode's and dark mode's materials out here. */
const PALE = 0xaeb8c2;
const PALE_JOINT = 0x8f9aa6;
const DARK = 0x3a414b;
const DARK_JOINT = 0x2a3038;
const WHITE = 0xe9eef2;
const BLACK = 0x23282f;
const STEEL = 0x6b7580;
const PAPER = 0xf4f6f8;

const flat = (b: ModelBuilder, w: number, h: number, d: number, color: number, at: V3, rot?: V3) =>
  b.box(w, h, d, color, rot ? { at, rot } : { at }, 0);

/** A box of the glow layer (a light line, an LED bar). */
function lit(b: ModelBuilder, w: number, h: number, d: number, color: number, at: V3): void {
  b.add(new THREE.BoxGeometry(w, h, d), color, { at }, 'glow');
}

/** A number from 0 to 1 for slab (i, j). */
const shade = (i: number, j: number) => (tileHash(i + 40, j + 40) % 100) / 100;

// ---- The courtyard ----

/** The yard's floor, half light mode and half dark mode, the line between them and the tug's tape marks. World space. */
export function yardFloorModel(plan: YardPlan): Model {
  const b = new ModelBuilder();
  const y = TOWERS_GROUND_Y;
  const depth = plan.front - plan.back;
  const mid = (plan.back + plan.front) / 2;
  for (const side of [-1, 1] as const) {
    const fe = side < 0;
    const edge = fe ? plan.x0 : plan.x1;
    const w = Math.abs(edge - plan.seam);
    const cx = (edge + plan.seam) / 2;
    flat(b, w, 0.1, depth, fe ? PALE_JOINT : DARK_JOINT, [cx, y - 0.07, mid]);
    // Light mode in big square tiles, dark mode in long planks.
    const [sx, sz] = fe ? [1, 1] : [2, 0.5];
    for (let i = 0; i * sx < w - 0.01; i++)
      for (let j = 0; j * sz < depth - 0.01; j++) {
        const pw = Math.min(sx, w - i * sx);
        const pd = Math.min(sz, depth - j * sz);
        const color = tint(fe ? PALE : DARK, (shade(i, j + (fe ? 0 : 50)) - 0.5) * 0.07);
        flat(b, pw - 0.03, 0.03, pd - 0.03, color, [
          plan.seam + side * (i * sx + pw / 2),
          y - 0.015,
          plan.back + j * sz + pd / 2,
        ]);
      }
  }
  // The line, and the tape each side has to pull the knot over.
  flat(b, 0.14, 0.012, depth, WHITE, [plan.seam, y + 0.006, mid]);
  for (const side of [-1, 1] as const)
    flat(b, 0.07, 0.012, 1.3, side < 0 ? 0x2f6fc4 : TRIBE.be, [
      plan.seam + side * TUG_GOAL,
      y + 0.007,
      plan.tug.z,
    ]);
  return b.build();
}

/** The towers' inner façades down to the yard: white with big lit windows, black with rows of green LEDs. World space. */
export function yardWallsModel(plan: YardPlan): Model {
  const b = new ModelBuilder();
  const z0 = plan.spans.yard.y0 - 1;
  const z1 = plan.front;
  const d = z1 - z0;
  const mid = (z0 + z1) / 2;
  const h = -TOWERS_GROUND_Y;
  for (const side of [-1, 1] as const) {
    const fe = side < 0;
    // Just inside the yard, clear of whatever the towers build on the edge itself.
    const x = (fe ? plan.x0 : plan.x1) - side * 0.05;
    const face = x - side * 0.04;
    flat(b, 0.06, h, d, fe ? 0xc6ced6 : BLACK, [x, -h / 2, mid]);
    // The floor's edge: a lip with the tribe's light line under it.
    flat(b, 0.12, 0.1, d, fe ? 0x9aa6b2 : 0x3c444e, [x, -0.07, mid]);
    lit(b, 0.02, 0.03, d - 0.1, fe ? 0x3d74a8 : 0x2f7a42, [x - side * 0.065, -0.16, mid]);
    // Seen almost edge-on, so long bands: warm windows, or a row of green LEDs.
    for (const y of [-0.95, -2.1])
      lit(b, 0.02, fe ? 0.6 : 0.07, d - 0.3, fe ? 0x9a845e : 0x2f7a42, [face, y, mid]);
  }
  // The integration room's back, under the belts.
  const w = plan.x1 - plan.x0;
  flat(b, w, h, 0.06, 0x4c5560, [(plan.x0 + plan.x1) / 2, -h / 2 - 0.02, plan.front]);
  return b.build();
}

/** The conflict board without its number: a leaning LED panel on struts. Its foot's middle at the origin, facing +z. */
export function boardModel(plan: YardPlan): Model {
  const b = new ModelBuilder();
  const { width: w, height: h, lean } = plan.board;
  const lay = (x: number, y: number, z: number): V3 => [
    x,
    y * Math.cos(lean) + z * Math.sin(lean),
    -y * Math.sin(lean) + z * Math.cos(lean),
  ];
  const rot: V3 = [-lean, 0, 0];
  b.box(w, h, 0.14, 0x59636e, { at: lay(0, h / 2, -0.07), rot }, 0.04);
  flat(b, w - 0.12, h - 0.12, 0.02, 0x11151a, lay(0, h / 2, 0.005), rot);
  for (const x of [-w / 2 + 0.35, w / 2 - 0.35])
    flat(b, 0.09, h * Math.cos(lean), 0.09, STEEL, [
      x,
      (h * Math.cos(lean)) / 2 - 0.1,
      -h * Math.sin(lean) - 0.05,
    ]);
  // The words, three lines on the left.
  ['DAYS SINCE', 'LAST MERGE', 'CONFLICT'].forEach((line, k) => {
    for (const [col, row] of boardText(line))
      b.screen(BOARD_PX * 1.02, BOARD_PX * 1.02, 0xb4b8bc, {
        at: lay(
          -w / 2 + 0.2 + (col + 0.5) * BOARD_PX,
          h / 2 + ((1 - k) * 6.9 + 2 - row) * BOARD_PX,
          0.02,
        ),
        rot,
      });
  });
  return b.build();
}

const BOARD_PX = 0.069;

/** The board's own letters: a wide M and N (three columns are too few to tell them from an H) and a Y. */
const WIDE: Readonly<Record<string, string>> = {
  M: '1000111011101011000110001',
  N: '10011101101110011001',
  Y: '101101010010010',
};

/** The lit cells of `line` as [column, row], reading from the left. */
function boardText(line: string): [number, number][] {
  const out: [number, number][] = [];
  let left = 0;
  for (const ch of line) {
    const wide = WIDE[ch];
    const cols = wide ? wide.length / 5 : 3;
    if (wide)
      for (let i = 0; i < wide.length; i++) {
        if (wide[i] === '1') out.push([left + (i % cols), Math.floor(i / cols)]);
      }
    else for (const [x, y] of pixelText(ch, 1)) out.push([left + x + 1, 2 - y]);
    left += cols + 1;
  }
  return out;
}

const DIGITS: Readonly<Record<string, string>> = {
  '0': '111101101101111',
  '1': '010110010010111',
  '2': '111001111100111',
  '3': '111001111001111',
};

/** Digit `ch` in lit pixels of `px`, centred on the origin, facing +z. */
export function digitModel(ch: string, px: number, color: number): Model {
  const b = new ModelBuilder();
  const glyph = DIGITS[ch] ?? '';
  for (let r = 0; r < 5; r++)
    for (let c = 0; c < 3; c++)
      if (glyph[r * 3 + c] === '1')
        b.screen(px * 1.01, px * 1.01, color, { at: [(c - 1) * px, (2 - r) * px, 0] });
  return b.build();
}

/** The board's big number, on the panel's right half in the board's own space. */
export function boardDigitModel(plan: YardPlan, days: 0 | 1): Model {
  const { width: w, height: h, lean } = plan.board;
  const model = digitModel(String(days), 0.25, days === 0 ? 0xd8402c : 0x3fa858);
  for (const g of [model.body, model.glow]) {
    if (!g?.getAttribute('position')) continue;
    g.translate(w / 2 - 0.62, h / 2, 0.02);
    g.rotateX(-lean);
  }
  return model;
}

// ---- The tug of war ----

const SKINS = [0xf0c39c, 0x9a6240, 0xd9a273];
const HAIRS = [0x3a2a22, 0x1d1a1c, 0xb8683a];

/**
 * Someone pulling, feet at the origin, facing +x (toward the line) and
 * upright; they lean back about their feet. Hands at `HANDS`.
 */
export function pullerModel(tribe: 'fe' | 'be', look: number): Model {
  const b = new ModelBuilder();
  const hoodie = tribe === 'fe' ? 0x2566c8 : 0x2f9d4e;
  const legs = tribe === 'fe' ? 0x2c3a55 : 0x4a5563;
  const skin = SKINS[(look + (tribe === 'be' ? 1 : 0)) % SKINS.length] ?? 0xf0c39c;
  const hair = HAIRS[(look * 2 + (tribe === 'be' ? 1 : 0)) % HAIRS.length] ?? 0x3a2a22;
  // One leg braced forward, one under them.
  for (const [z, turn, x] of [
    [-0.1, 0.42, 0.11],
    [0.1, 0.1, 0.02],
  ] as const) {
    b.capsule(0.075, 0.3, legs, { at: [x, 0.23, z], rot: [0, 0, turn] });
    b.box(0.24, 0.1, 0.14, WHITE, { at: [x * 2 + 0.07, 0.05, z] }, 0.03);
  }
  b.box(0.3, 0.44, 0.38, hoodie, { at: [0, 0.66, 0] }, 0.09);
  // The hood down on the back, the pocket.
  b.sphere(0.15, tint(hoodie, -0.2), { at: [-0.1, 0.88, 0] }, [0.9, 0.6, 1.15]);
  const head = 0.2;
  b.sphere(head, skin, { at: [0.03, 1.08, 0] });
  b.sphere(head * 1.06, hair, { at: [-0.02, 1.14, 0] }, [1, 0.86, 1.02]);
  if (look % 3 === 1) b.sphere(0.09, hair, { at: [-0.2, 1.2, 0] });
  for (const z of [-0.07, 0.07]) b.sphere(0.026, 0x20242a, { at: [0.215, 1.07, z] });
  // Both arms out to the cable, which runs past their front.
  const reach = HANDS.reach;
  for (const [z, x] of [
    [0.2, reach + 0.13],
    [-0.2, reach - 0.1],
  ] as const) {
    const from = new THREE.Vector3(0.04, 0.82, z);
    const to = new THREE.Vector3(x, HANDS.height, (tribe === 'fe' ? 1 : -1) * (GRIP_Z + 0.03));
    const at = from.clone().lerp(to, 0.5);
    const turn = new THREE.Euler().setFromQuaternion(
      new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        to.clone().sub(from).normalize(),
      ),
    );
    b.capsule(0.06, from.distanceTo(to) - 0.05, hoodie, {
      at: [at.x, at.y, at.z],
      rot: [turn.x, turn.y, turn.z],
    });
    b.sphere(0.09, skin, { at: [to.x, to.y, to.z] });
  }
  return b.build();
}

/** The cable runs this far in front (+z) of the pullers' middles. */
export const GRIP_Z = 0.26;

/** The fat network cable, blue to the left and green to the right, a plug-like knot in the middle; the knot at the origin. */
export function cableModel(plan: YardPlan): Model {
  const b = new ModelBuilder();
  const grip = plan.tug.grip;
  const last = Math.max(...plan.tug.people.map((p) => Math.abs(p.x - plan.seam)));
  for (const side of [-1, 1] as const) {
    const color = side < 0 ? 0x6db4f7 : 0x86e89a;
    // Taut to the last pair of hands, then down behind them and round on the ground.
    const end = last + 0.3;
    const ground = -grip + 0.08;
    const curve = new THREE.CatmullRomCurve3(
      (
        [
          [0.2, 0, 0],
          [end * 0.5, -0.01, 0],
          [end, 0, 0],
          [end + 0.22, -0.2, 0],
          [end + 0.34, ground, 0.02],
          [end + 0.16, ground, 0.12],
          [end - 0.3, ground, 0.1],
        ] as const
      ).map(([x, y, z]) => new THREE.Vector3(side * x, y, z)),
      false,
      'catmullrom',
      0.35,
    );
    b.add(new THREE.TubeGeometry(curve, 60, 0.07, 10), color, {});
    // A pale strand winding round it.
    const strand = Array.from({ length: 120 }, (_, k) => {
      const u = (k / 119) * 0.62;
      const p = curve.getPoint(u);
      const a = u * 60;
      return new THREE.Vector3(p.x, p.y + Math.sin(a) * 0.062, Math.cos(a) * 0.062);
    });
    b.add(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(strand), 160, 0.022, 5),
      tint(color, -0.35),
      {},
    );
    // The knot's lump of strands on each side of the plug.
    b.torus(0.15, 0.075, color, { at: [side * 0.24, 0, 0], rot: [0, Math.PI / 2, side * 0.3] });
  }
  // The plug: a clear-white block with gold contacts and its latch.
  b.box(0.34, 0.36, 0.36, 0xeef1f4, { at: [0, 0, 0] }, 0.05);
  for (let k = 0; k < 5; k++) flat(b, 0.03, 0.02, 0.2, 0xe0a92c, [-0.11 + k * 0.055, 0.185, 0.04]);
  flat(b, 0.12, 0.04, 0.3, TRIBE.merged, [0, 0.05, 0.19], [0.3, 0, 0]);
  return b.build();
}

// ---- The gags ----

/** The tin-can telephone in world space: a can on a bracket at each tower, the string, the API tag. */
export function telephoneModel(plan: YardPlan): Model {
  const b = new ModelBuilder();
  const { from, to, sag } = plan.phone;
  const point = (f: number) =>
    new THREE.Vector3(
      from.x + (to.x - from.x) * f,
      from.y + (to.y - from.y) * f - sag * 4 * f * (1 - f),
      from.z,
    );
  const curve = new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, k) => point(k / 12)));
  b.add(new THREE.TubeGeometry(curve, 36, 0.018, 5), 0xe8dfc8, {});
  for (const [end, dir] of [
    [from, 1],
    [to, -1],
  ] as const) {
    // The mouth points out at its tower, turned up and round to the camera so the opening shows.
    const mouth = new THREE.Vector3(-dir * 0.62, 0.35, 0.7).normalize();
    const turn = new THREE.Euler().setFromQuaternion(
      new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), mouth),
    );
    const rot: V3 = [turn.x, turn.y, turn.z];
    const along = (d: number): V3 => [
      end.x + dir * CAN.inset + mouth.x * d,
      end.y + mouth.y * d,
      end.z + mouth.z * d,
    ];
    b.cylinder(CAN.r, CAN.r, CAN.length, 0xb9c2ca, { at: along(0), rot }, 18);
    b.cylinder(
      CAN.r + 0.008,
      CAN.r + 0.008,
      CAN.length * 0.5,
      dir > 0 ? 0x2f7fe0 : 0x4cc468,
      { at: along(-0.02), rot },
      18,
    );
    b.cylinder(CAN.r + 0.02, CAN.r + 0.02, 0.03, 0xe4e9ee, { at: along(CAN.length / 2), rot }, 18);
    b.cylinder(
      CAN.r - 0.025,
      CAN.r - 0.025,
      0.012,
      0x15191f,
      { at: along(CAN.length / 2 + 0.014), rot },
      18,
    );
    flat(b, 0.05, end.y + 0.1, 0.05, STEEL, [
      end.x + dir * CAN.inset,
      (end.y - 0.1) / 2,
      end.z - 0.1,
    ]);
  }
  // The tag, over light mode, clear of the board.
  const at = point(API_TAG);
  flat(b, 0.8, 0.44, 0.03, PAPER, [at.x, at.y - 0.3, at.z + 0.02]);
  for (const [dx, dy] of apiPixels(0.06))
    flat(b, 0.06, 0.06, 0.01, 0x2a2f38, [at.x + dx, at.y - 0.3 + dy, at.z + 0.04]);
  return b.build();
}

const API_TAG = 0.29;
/** The tin cans: their radius, length, and how far their middle hangs inside the yard. */
const CAN = { r: 0.2, length: 0.42, inset: 0.2 };
const apiPixels = (px: number) => pixelText('API', px);

/** The paper plane, nose along +x. */
export function paperPlaneModel(): Model {
  const b = new ModelBuilder();
  const wing = (s: 1 | -1) => {
    const g = new THREE.BufferGeometry();
    const tri =
      s > 0
        ? [0.36, 0, 0, -0.26, 0.05, 0.02, -0.26, 0.07, 0.27]
        : [0.36, 0, 0, -0.26, 0.07, -0.27, -0.26, 0.05, -0.02];
    // Both faces, so it shows from below as well.
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = tri as [
      number,
      number,
      number,
      number,
      number,
      number,
      number,
      number,
      number,
    ];
    const v = [ax, ay, az, bx, by, bz, cx, cy, cz, ax, ay, az, cx, cy, cz, bx, by, bz];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3));
    g.computeVertexNormals();
    b.add(g, s > 0 ? PAPER : 0xd3dde8, {});
  };
  wing(1);
  wing(-1);
  flat(b, 0.4, 0.09, 0.012, 0xaebccb, [-0.06, 0, 0]);
  return b.build();
}

/** The same note, crumpled. */
export function paperBallModel(): Model {
  const b = new ModelBuilder();
  b.add(new THREE.IcosahedronGeometry(0.13, 0), PAPER, {});
  b.add(new THREE.DodecahedronGeometry(0.125, 0), 0xdde3e9, { rot: [0.5, 0.4, 0] });
  return b.build();
}

// ---- The belts ----

const BELT_TOP = STATION_HEIGHT;

/** Belt body `kind` (see `beltKind`), its way along +z, one tile. */
export function beltBody(kind: string): Model {
  const b = new ModelBuilder();
  if (kind === 'merge') return mergeEnd(b);
  const [tribe, end] = kind.split(':');
  const fe = tribe !== 'be';
  const shell = fe ? 0xc3ccd5 : 0x3b434d;
  const line = fe ? 0x3f7fc0 : 0x3a9550;
  // A slim bridge: the deck, a bed for the belt, a lipped rail on each side with the tribe's light line.
  flat(b, 1, 0.1, 1, fe ? 0x8b97a3 : 0x272c33, [0, 0.0, 0]);
  flat(b, 0.62, BELT_TOP - 0.09, 1, 0x20242b, [0, (BELT_TOP - 0.02) / 2 + 0.02, 0]);
  for (const side of [-1, 1] as const) {
    b.box(0.17, 0.42, 1, shell, { at: [side * 0.4, 0.35, 0] }, 0);
    flat(b, 0.17, 0.03, 1, tint(shell, fe ? 0.12 : 0.1), [side * 0.4, BELT_TOP + 0.02, 0]);
    lit(b, 0.035, 0.012, 1, line, [side * 0.4, BELT_TOP + 0.037, 0]);
  }
  if (end === 'tail') {
    b.box(0.97, 0.12, 0.1, shell, { at: [0, BELT_TOP - 0.02, -0.44] }, 0.02);
  }
  return b.build();
}

/** Where both belts end over the merge station: open to both sides, a violet stop with a big arrow at the back, a chute lip at the front. */
function mergeEnd(b: ModelBuilder): Model {
  flat(b, 1, 0.1, 1, 0x3b3f4c, [0, 0, 0]);
  flat(b, 1, BELT_TOP - 0.09, 1, 0x20242b, [0, (BELT_TOP - 0.02) / 2 + 0.02, 0]);
  // Rollers where each belt hands over.
  for (const side of [-1, 1] as const)
    b.cylinder(
      0.05,
      0.05,
      0.62,
      0x8a94a0,
      { at: [side * 0.42, BELT_TOP - 0.035, 0], rot: [Math.PI / 2, 0, 0] },
      12,
    );
  b.box(1, 0.5, 0.17, 0x5a5570, { at: [0, 0.33, -0.4] }, 0);
  lit(b, 1, 0.012, 0.04, 0x6f50cc, [0, BELT_TOP + 0.037, -0.4]);
  // One big arrow standing behind the belts' end, down into the merge station.
  const arrow = new THREE.Shape()
    .moveTo(0, -0.24)
    .lineTo(0.25, 0.03)
    .lineTo(0.1, 0.03)
    .lineTo(0.1, 0.24)
    .lineTo(-0.1, 0.24)
    .lineTo(-0.1, 0.03)
    .lineTo(-0.25, 0.03)
    .lineTo(0, -0.24);
  b.add(
    new THREE.ShapeGeometry(arrow),
    0x5f2fd0,
    { at: [0, BELT_TOP + 0.27, -0.5], rot: [-0.7, 0, 0] },
    'glow',
  );
  for (const side of [-1, 1] as const)
    flat(b, 0.17, 0.05, 0.17, side < 0 ? 0xc3ccd5 : 0x3b434d, [side * 0.4, BELT_TOP + 0.01, 0.4]);
  return b.build();
}

// ---- The shuttle ----

/** The cart's track across the yard at row `z`: two rails on slim ties. World space. */
export function trackModel(plan: YardPlan, z: number): Model {
  const b = new ModelBuilder();
  const w = plan.x1 - plan.x0;
  const cx = (plan.x0 + plan.x1) / 2;
  for (const dz of [-0.3, 0.3]) {
    flat(b, w, 0.05, 0.05, 0xb4bec8, [cx, -0.05, z + dz]);
    flat(b, w, 0.07, 0.025, 0x59636e, [cx, -0.11, z + dz]);
  }
  for (let x = plan.x0 + 0.5; x < plan.x1; x++)
    flat(b, 0.07, 0.04, 0.6, x < plan.seam ? 0x9aa6b2 : 0x4a535e, [x, -0.12, z]);
  return b.build();
}

/** The cart's deck lies this high: riders stand on it with their feet at 0. */
export const DECK_TOP = 0.03;

/** How high the cart's sides and its grab hoops are. */
const CART_SIDE = 0.34;
export const HOOP = 0.55;

/** The shuttle: an open cart, its left half light mode and its right half dark mode, open at both ends. */
export function cartModel(): Model {
  const b = new ModelBuilder();
  for (const side of [-1, 1] as const) {
    const fe = side < 0;
    const x = side * 0.215;
    const shell = fe ? 0xdde4ea : 0x333a43;
    const line = fe ? 0x2f7fe0 : 0x4cc468;
    flat(b, 0.43, 0.05, 0.84, fe ? 0xb9c4ce : 0x454e59, [x, DECK_TOP - 0.025, 0]);
    // The tribe's stripe across the deck's outer end.
    flat(b, 0.06, 0.006, 0.7, line, [side * 0.36, DECK_TOP + 0.003, 0]);
    for (const z of [-0.41, 0.41]) {
      b.box(0.43, CART_SIDE, 0.07, shell, { at: [x, CART_SIDE / 2 + 0.02, z] }, 0);
      flat(b, 0.43, 0.04, 0.09, line, [x, CART_SIDE + 0.03, z]);
      // The hoop, along the side so nobody walks through it.
      for (const post of [0.05, 0.38])
        flat(b, 0.05, HOOP - CART_SIDE, 0.05, line, [side * post, (HOOP + CART_SIDE) / 2, z]);
      flat(b, 0.38, 0.05, 0.05, line, [x, HOOP - 0.025, z]);
    }
    // Under the deck: the running gear on the rails.
    flat(b, 0.12, 0.1, 0.7, 0x20242b, [side * 0.26, -0.05, 0]);
  }
  return b.build();
}

/** A stop's signal: a slim post with a dark head for its lamp and countdown. Its foot at the origin. */
export function signalModel(): Model {
  const b = new ModelBuilder();
  flat(b, 0.07, 1.3, 0.07, 0x59636e, [0, 0.55, 0]);
  b.box(0.46, 0.84, 0.1, 0x14181d, { at: [0, SIGNAL_Y, 0], rot: [SIGNAL_TILT, 0, 0] }, 0.02);
  return b.build();
}

/** The signal head's middle, and its lean toward the camera. */
export const SIGNAL_Y = 1.45;
export const SIGNAL_TILT = -0.6;

/** The thin light frame in the floor round a stop's tile. White: its color says the stop's state. */
export function stopFrameGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const square = (path: THREE.Path, r: number) =>
    path.moveTo(-r, -r).lineTo(r, -r).lineTo(r, r).lineTo(-r, r).lineTo(-r, -r);
  square(shape, 0.48);
  const hole = new THREE.Path();
  square(hole, 0.435);
  shape.holes.push(hole);
  return new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2);
}
