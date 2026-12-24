import * as THREE from 'three';
import { TENT } from '../bonfire/levels';
import { type Model, ModelBuilder, tint } from '../kit';
import { pixelText } from '../reorg/models';
import { type SetPiece, looks } from './shared';

/**
 * The camp round 5-4's fire (`docs/plan/hackathon-environment.md`): five
 * tents, one per chapter, lit from inside like lanterns, the interns' den,
 * the judges' table, the sleepers, and the hall's own panelling and window
 * frames. Every tent stands on the origin and faces the camera (+z).
 */

type V3 = [number, number, number];

function flat(b: ModelBuilder, w: number, h: number, d: number, color: number, at: V3, rot?: V3) {
  b.box(w, h, d, color, rot ? { at, rot } : { at }, 0);
}

/** A flat glowing box. */
function lit(b: ModelBuilder, w: number, h: number, d: number, color: number, at: V3, rot?: V3) {
  b.add(new THREE.BoxGeometry(w, h, d), color, rot ? { at, rot } : { at }, 'glow');
}

/** A round bar from `a` to `c`, `t` thick. */
function bar(
  b: ModelBuilder,
  a: V3,
  c: V3,
  t: number,
  color: number,
  layer: 'body' | 'glow' = 'body',
): void {
  const d = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
  const g = new THREE.CylinderGeometry(t / 2, t / 2, d.length(), 7);
  g.applyQuaternion(
    new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()),
  );
  b.add(g, color, { at: [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2] }, layer);
}

/** `a` mixed `t` of the way to `c`. */
export function mix(a: number, c: number, t: number): number {
  return new THREE.Color(a).lerp(new THREE.Color(c), Math.min(1, Math.max(0, t))).getHex();
}

/** The glow layer of the world outside is drawn at 0.55 (`Surroundings`): light that must come out as given is divided by it. */
const FULL = 1 / 0.55;

/** Adds `geometry` with a color of its own per vertex: `color(x, y, z, normal)` in the piece's space, `gain` times as bright. */
function shaded(
  b: ModelBuilder,
  geometry: THREE.BufferGeometry,
  color: (x: number, y: number, z: number, n: V3) => number | THREE.Color,
  layer: 'body' | 'glow' = 'glow',
  gain = 1,
): void {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  if (g !== geometry) geometry.dispose();
  // `add` keeps `g` itself (it isn't indexed), so its flat color can be painted over.
  b.add(g, 0, {}, layer);
  const pos = g.getAttribute('position');
  const nor = g.getAttribute('normal');
  const colors = g.getAttribute('color');
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    c.set(
      color(pos.getX(i), pos.getY(i), pos.getZ(i), [nor.getX(i), nor.getY(i), nor.getZ(i)]),
    ).multiplyScalar(gain);
    colors.setXYZ(i, c.r, c.g, c.b);
  }
}

/** Fabric lit from inside: `light` near the lamp at `at`, `cloth` from `reach` away. */
function lampLight(cloth: number, light: number, at: V3, reach: number, peak = 0.8) {
  return (x: number, y: number, z: number) => {
    const d = Math.hypot(x - at[0], y - at[1], z - at[2]);
    return mix(cloth, light, peak * Math.max(0, 1 - d / reach) ** 1.4);
  };
}

/** A lantern's light: its hot spot, its own color, and how much of each shows (linear), down to the top. */
interface Lamp {
  hot: number;
  own: number;
  k: readonly [hot: number, own: number, top: number];
}

/**
 * Cloth with a lamp behind it, as light and not as paint: the hot spot low in
 * the middle, the tent's own color round it, dim at the top. `up` runs from 0
 * at the foot to 1 at the ridge, `out` from 0 in the middle to 1 at the side.
 */
function lantern({ hot, own, k }: Lamp, up: number, out: number): THREE.Color {
  const t = Math.min(1, Math.hypot(Math.max(0, up - 0.16) * 1.15, out * 0.55));
  const c = new THREE.Color(hot).multiplyScalar(k[0]);
  const mid = new THREE.Color(own).multiplyScalar(k[1]);
  const ease = (u: number) => u * u * (3 - 2 * u);
  if (t < 0.5) return c.lerp(mid, ease(t / 0.5));
  return mid.lerp(new THREE.Color(own).multiplyScalar(k[2]), ease((t - 0.5) / 0.5));
}

const LAMP = {
  garage: { hot: 0xffe08a, own: TENT.garage, k: [0.78, 0.56, 0.14] },
  /** Its slopes face the camera wide open: less there, or they outshine the fire. */
  garageSlope: { hot: 0xffe08a, own: TENT.garage, k: [0.42, 0.44, 0.14] },
  startup: { hot: 0xb79bff, own: TENT.startup, k: [1, 0.95, 0.28] },
  bigLight: { hot: 0xbfe0ff, own: TENT.bigTechLight, k: [0.44, 0.42, 0.15] },
  bigDark: { hot: 0x8ff0a4, own: TENT.bigTechDark, k: [0.66, 0.6, 0.16] },
  enterprise: { hot: 0xff6455, own: 0xff4a40, k: [0.88, 0.75, 0.3] },
} as const satisfies Record<string, Lamp>;

/** Poles and seams: dark against the lit cloth. */
const POLE = 0x1a1524;

/** A four-cornered sheet (corners counter-clockwise seen from outside), split fine enough to shade. */
function sheet(a: V3, c: V3, d: V3, e: V3, n = 8): THREE.BufferGeometry {
  const at = (u: number, v: number): V3 => {
    const p = (k: 0 | 1 | 2) =>
      (a[k] * (1 - u) + c[k] * u) * (1 - v) + (e[k] * (1 - u) + d[k] * u) * v;
    return [p(0), p(1), p(2)];
  };
  const pos: number[] = [];
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const q = [
        at(i / n, j / n),
        at((i + 1) / n, j / n),
        at((i + 1) / n, (j + 1) / n),
        at(i / n, (j + 1) / n),
      ] as const;
      for (const k of [0, 1, 2, 0, 2, 3] as const) pos.push(...q[k]);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** Pixel art (`#`) as [x, y] cells, centred, y up. */
function cells(art: readonly string[], w: number, h: number): [number, number][] {
  const cols = art[0]?.length ?? 0;
  const out: [number, number][] = [];
  art.forEach((row, r) => {
    for (let c = 0; c < cols; c++)
      if (row[c] === '#') out.push([(c + 0.5 - cols / 2) * w, (art.length / 2 - r - 0.5) * h]);
  });
  return out;
}

/** YOTTA in chunky pixels, as `cells` takes it (the shared pixel font has no capital Y). */
const LOGO = [
  '#.#.###.###.###.###',
  '#.#.#.#..#...#..#.#',
  '###.#.#..#...#..###',
  '.#..#.#..#...#..#.#',
  '.#..###..#...#..#.#',
];

/** `pixelText`, its pixels `w` wide and `h` high. */
function word(text: string, w: number, h: number): [number, number][] {
  if (text === 'YOTTA') return cells(LOGO, w, h);
  return pixelText(text, 1).map(([x, y]) => [x * w, y * h]);
}

/** Lettering on a board leaning back by `tilt`, its middle at `at`. */
function letters(
  b: ModelBuilder,
  px: readonly (readonly [number, number])[],
  w: number,
  h: number,
  color: number,
  at: V3,
  tilt = 0,
  layer: 'body' | 'glow' = 'body',
): void {
  for (const [x, y] of px)
    b.add(
      new THREE.BoxGeometry(w * 1.02, h * 1.02, 0.02),
      color,
      {
        at: [at[0] + x, at[1] + y * Math.cos(tilt), at[2] - y * Math.sin(tilt)],
        rot: [-tilt, 0, 0],
      },
      layer,
    );
}

// ---- Domes ----

/** Half an ellipsoid standing on the ground: half its width, its height, half its depth. */
interface Dome {
  a: number;
  h: number;
  d: number;
}

/** A point on the dome's front at (x, y), `out` off its skin, and the way it faces. */
function onDome(s: Dome, x: number, y: number, out = 0): { at: V3; rot: V3 } {
  const k = Math.max(0.0004, 1 - (x / s.a) ** 2 - (y / s.h) ** 2);
  const z = s.d * Math.sqrt(k);
  const n = new THREE.Vector3(x / s.a ** 2, y / s.h ** 2, z / s.d ** 2).normalize();
  const e = new THREE.Euler(-Math.asin(n.y), Math.atan2(n.x, n.z), 0, 'YXZ');
  const r = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromEuler(e));
  return { at: [x + n.x * out, y + n.y * out, z + n.z * out], rot: [r.x, r.y, r.z] };
}

function domeSkin(s: Dome, from = 0, sweep = Math.PI * 2): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(
    1,
    Math.round((sweep / Math.PI) * 24),
    14,
    from,
    sweep,
    0,
    Math.PI / 2,
  );
  return g.scale(s.a, s.h, s.d);
}

/** A seam over the dome, from its foot at `turn` (0 is the front) up to the top. */
function rib(
  b: ModelBuilder,
  s: Dome,
  turn: number,
  t: number,
  color: number,
  layer: 'body' | 'glow',
) {
  const pts = Array.from({ length: 15 }, (_, k) => {
    const v = (k / 14) * (Math.PI / 2);
    const r = Math.cos(v);
    return new THREE.Vector3(
      Math.sin(turn) * r * s.a * 1.008,
      Math.sin(v) * s.h * 1.008,
      Math.cos(turn) * r * s.d * 1.008,
    );
  });
  b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, t, 5, false), color, {}, layer);
}

/** A patch of a dome's front from (x0, y0) to (x1, y1), lying on its skin `out` off it. */
function onSkin(s: Dome, x0: number, x1: number, y0: number, y1: number, out: number, n = 1) {
  const pos: number[] = [];
  const p = (u: number, v: number) => onDome(s, x0 + (x1 - x0) * u, y0 + (y1 - y0) * v, out).at;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const q = [
        p(i / n, j / n),
        p((i + 1) / n, j / n),
        p((i + 1) / n, (j + 1) / n),
        p(i / n, (j + 1) / n),
      ] as const;
      for (const k of [0, 1, 2, 0, 2, 3] as const) pos.push(...q[k]);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** Pixels `w` by `h` printed on a dome's front, their middle at (cx, cy). */
function stamp(
  b: ModelBuilder,
  s: Dome,
  px: readonly (readonly [number, number])[],
  w: number,
  h: number,
  cx: number,
  cy: number,
  color: number,
  layer: 'body' | 'glow' = 'body',
  out = 0.03,
): void {
  for (const [x, y] of px) {
    const [mx, my] = [cx + x, cy + y];
    b.add(onSkin(s, mx - w / 2, mx + w / 2, my - h / 2, my + h / 2, out), color, {}, layer);
  }
}

// ---- The five tents ----

/** The shadows people throw on the cloth. */
const SHADOW = { garage: 0x3a200a, startup: 0x2a1c58, bigTech: 0x0c3020 } as const;

/** Somebody sitting up with a laptop, as the lamp throws them on the cloth: head, shoulders, the screen. */
const inSitter = (x: number, y: number) =>
  Math.hypot(x + 0.1, (y - 0.12) * 0.95) < 0.2 ||
  (y < -0.02 && y > -0.75 && Math.abs(x + 0.1) < 0.4 - 0.32 * Math.max(0, y + 0.3) ** 0.6) ||
  (y < -0.22 && y > -0.62 && Math.abs(x - 0.5 - (y + 0.42) * 0.3) < 0.045);

/** The same person without the laptop. */
const inBust = (x: number, y: number) => x < 0.38 && inSitter(x, y);

export const GARAGE_TENT = { w: 2, h: 1.55, d: 1.8 } as const;

/** Where the garage tent's door is, from its foot: the hand with the empty mug comes out here. */
export const GARAGE_DOOR = { x: 0.34, z: 0.9 } as const;

/**
 * The garage's: a canvas ridge tent lit warm yellow, a small roll-up door
 * half open in its gable, `YOTTA` painted by hand on a plank over it.
 */
export const garageTent: SetPiece = looks([2, 1.8], 1, (b) => {
  const { w, h, d } = GARAGE_TENT;
  const X = w / 2;
  const Z = d / 2;
  const slope = (_x: number, y: number, z: number) =>
    lantern(LAMP.garageSlope, y / h, Math.abs(z) / Z);
  const gable = (x: number, y: number) => lantern(LAMP.garage, y / h, Math.abs(x) / X);
  const eave = 0.22;
  for (const s of [-1, 1]) {
    const a: V3 = [s * X, eave, s * Z];
    const c: V3 = [s * X, eave, -s * Z];
    shaded(b, sheet(a, c, [0, h, -s * Z], [0, h, s * Z], 16), slope, 'glow', FULL);
    shaded(b, sheet([s * X, 0, s * Z], [s * X, 0, -s * Z], c, a), slope, 'glow', FULL);
    // Rafters under the canvas; the middle one on the right is left out for whoever sits there.
    for (const z of s > 0 ? [-Z, Z] : [-Z, 0, Z])
      bar(b, [s * X, eave, z], [0, h, z], 0.06, 0x2a1c10);
  }
  bar(b, [0, h, -Z - 0.05], [0, h, Z + 0.08], 0.09, 0x2a1c10);
  // The gable, with the open door in it.
  shaded(b, sheet([-X, 0, Z], [X, 0, Z], [X, eave, Z], [-X, eave, Z]), gable, 'glow', FULL);
  shaded(b, sheet([-X, eave, Z], [X, eave, Z], [0, h, Z], [0, h, Z], 10), gable, 'glow', FULL);
  // Somebody sits inside: their shadow on the right slope, upright on screen.
  const n = new THREE.Vector3(h - eave, X, 0).normalize();
  const ridge = new THREE.Vector3(0, h, 0);
  const seat = new THREE.Vector3(0.5, eave + ((h - eave) * (X - 0.5)) / X, -0.1);
  print(b, castOnPlane(seat, ridge, n), inBust, 0.5, SHADOW.garage, 'glow', 0.02);
  // The roll-up door: its frame, the light under it, five slats and a handle.
  const dw = 0.96;
  const dh = 0.78;
  flat(b, dw + 0.14, dh + 0.1, 0.05, 0x5a452c, [0, (dh + 0.1) / 2, Z + 0.02]);
  lit(b, dw, 0.5, 0.02, tint(TENT.garage, 0.45), [0, 0.25, Z + 0.05]);
  for (let k = 0; k < 3; k++)
    flat(b, dw, 0.085, 0.05, k % 2 ? 0xb9b2a2 : 0xcfc8b8, [0, 0.55 + k * 0.09, Z + 0.06]);
  flat(b, 0.2, 0.035, 0.05, 0x3a3026, [0, 0.53, Z + 0.1]);
  // The plank.
  const tilt = 0.55;
  const at: V3 = [0, 1.2, Z + 0.12];
  b.box(1.52, 0.46, 0.05, 0x5f4226, { at, rot: [-tilt, 0, 0.03] }, 0.01);
  letters(
    b,
    word('YOTTA', 0.07, 0.07),
    0.07,
    0.07,
    0xfff0cc,
    [0, at[1] + 0.02, at[2] + 0.035],
    tilt,
    'glow',
  );
});

export const STARTUP_TENT = { w: 1.76, h: 1.28, d: 1.58 } as const;

/** The startup's: a dome lit violet, dark poles, a strip of LED wall with `YOTTA` across it, somebody still at it inside. */
export const startupTent: SetPiece = looks([1.76, 1.58], 1, (b) => {
  const s: Dome = { a: STARTUP_TENT.w / 2, h: STARTUP_TENT.h, d: STARTUP_TENT.d / 2 };
  shaded(b, domeSkin(s), (x, y) => lantern(LAMP.startup, y / s.h, Math.abs(x) / s.a), 'glow', FULL);
  for (const t of [Math.PI / 3.4, -Math.PI / 3.4]) rib(b, s, t, 0.024, POLE, 'body');
  print(b, castOnDome(s, 0.02, 0.27), inSitter, 0.42, SHADOW.startup, 'glow');
  // The strip of LED wall: a dark band round the front, its pixels lit.
  b.add(onSkin(s, -0.66, 0.66, 0.5, 0.84, 0.035, 14), 0x0d0a18, {});
  stamp(b, s, word('YOTTA', 0.063, 0.052), 0.061, 0.049, 0, 0.67, 0xe6dcff, 'glow', 0.05);
});

export const BIG_TENT = { w: 3.3, h: 2.35, d: 1.84 } as const;

/** The front end's logo, a speech bubble with three dots in it, in units of its own height; and its dots. */
const inBubble = (x: number, y: number) =>
  Math.hypot(Math.max(0, Math.abs(x) - 0.3), Math.max(0, Math.abs(y - 0.08) - 0.08)) < 0.3 ||
  (x < 0.02 &&
    x > -0.42 &&
    y > -0.56 &&
    y < -0.1 &&
    x + 0.42 > (-0.1 - y) * 0.15 &&
    x < y + 0.62 - 0.22);
const inDots = (x: number, y: number) =>
  [-0.28, 0, 0.28].some((d) => Math.hypot(x - d, y - 0.08) < 0.085);
/** The back end's: a prompt and a cursor. */
const inPrompt = (x: number, y: number) =>
  (y > -0.42 && y < 0.42 && Math.abs(x + 0.12 + Math.abs(y) * 0.85) < 0.13) ||
  (x > 0.1 && x < 0.62 && y > -0.44 && y < -0.26);

/** The way the fixed camera looks, 50 degrees down, and what is up on screen. */
const LOOK = new THREE.Vector3(0, -Math.sin(0.8727), -Math.cos(0.8727));
const UP = new THREE.Vector3(0, Math.cos(0.8727), -Math.sin(0.8727));

/** Where (x, y) on screen, from a middle, lands on a cloth, `out` off it. */
type Cast = (x: number, y: number, out: number) => V3;

/** Casts from the screen onto a dome's front, round (cx, cy) on it: prints stay undistorted. */
function castOnDome(s: Dome, cx: number, cy: number): Cast {
  const c = new THREE.Vector3(...onDome(s, cx, cy).at);
  const size = new THREE.Vector3(s.a, s.h, s.d);
  return (x, y, out) => {
    const from = c
      .clone()
      .addScaledVector(UP, y)
      .setX(c.x + x);
    const o = from.clone().divide(size);
    const v = LOOK.clone().divide(size);
    const a = v.dot(v);
    const h = o.dot(v);
    const t = (-h - Math.sqrt(Math.max(0, h * h - a * (o.dot(o) - 1)))) / a;
    const p = from.addScaledVector(LOOK, t);
    const n = p.clone().divide(size).divide(size).normalize();
    p.addScaledVector(n, out);
    return [p.x, p.y, p.z];
  };
}

/** The same onto a flat cloth through `on` with normal `n`, round the point `c`. */
function castOnPlane(c: THREE.Vector3, on: THREE.Vector3, n: THREE.Vector3): Cast {
  return (x, y, out) => {
    const p = c
      .clone()
      .addScaledVector(UP, y)
      .setX(c.x + x);
    p.addScaledVector(LOOK, on.clone().sub(p).dot(n) / LOOK.dot(n)).addScaledVector(n, out);
    return [p.x, p.y, p.z];
  };
}

/** Prints a shape on a cloth, `size` high, in cells too small to see. */
function print(
  b: ModelBuilder,
  cast: Cast,
  inside: (x: number, y: number) => boolean,
  size: number,
  color: number,
  layer: 'body' | 'glow',
  out = 0.03,
): void {
  const n = 40;
  const step = 1.5 / n;
  const at = (x: number, y: number) => cast(x * size, y * size, out);
  for (let j = 0; j < n; j++) {
    const y0 = -0.75 + j * step;
    for (let i = 0; i < n; i++) {
      let e = i;
      while (e < n && e - i < 5 && inside(-0.75 + (e + 0.5) * step, y0 + step / 2)) e++;
      if (e === i) continue;
      const x0 = -0.75 + i * step;
      const x1 = -0.75 + e * step;
      const y1 = y0 + step;
      b.add(sheet(at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1), 1), color, {}, layer);
      i = e - 1;
    }
  }
}

/**
 * Big Tech's: one big dome, its left half white and lit blue, its right
 * half charcoal and lit green, a fat zip holding the two together.
 */
export const bigTechTent: SetPiece = looks([3.3, 1.84], 1, (b) => {
  const s: Dome = { a: BIG_TENT.w / 2, h: BIG_TENT.h, d: BIG_TENT.d / 2 };
  // SphereGeometry turns from −x round by +z: the halves meet in the plane x = 0.
  const half = (lamp: Lamp) => (x: number, y: number) =>
    lantern(lamp, y / s.h, Math.abs(Math.abs(x) - 0.6) / (s.a - 0.6));
  shaded(b, domeSkin(s, -Math.PI / 2, Math.PI), half(LAMP.bigLight), 'glow', FULL);
  shaded(b, domeSkin(s, Math.PI / 2, Math.PI), half(LAMP.bigDark), 'glow', FULL);
  for (const t of [-1, 1]) rib(b, s, (t * Math.PI) / 3.2, 0.026, POLE, 'body');
  // The zip: a dark tape over the top, big teeth in turns, the slider with its tag near the foot.
  const teeth = 21;
  for (let k = 0; k <= teeth; k++) {
    const v = 0.16 + (k / teeth) * 1.75;
    const y = Math.sin(v) * s.h;
    const z = Math.cos(v) * s.d;
    const ny = y / s.h ** 2;
    const nz = z / s.d ** 2;
    const tilt = Math.atan2(ny, nz);
    const l = Math.hypot(ny, nz);
    const at = (x: number, o: number): V3 => [x, y + (ny / l) * o, z + (nz / l) * o];
    flat(b, 0.38, 0.15, 0.03, 0x2c3140, at(0, 0.01), [-tilt, 0, 0]);
    flat(b, 0.21, 0.06, 0.05, 0xf0c860, at(k % 2 ? 0.055 : -0.055, 0.045), [-tilt, 0, 0]);
  }
  const pull = onDome(s, 0, 1.18, 0.09);
  b.box(0.26, 0.22, 0.09, 0xf0c860, pull, 0.03);
  const tag = onDome(s, 0, 0.94, 0.13);
  b.box(0.14, 0.3, 0.05, 0xf0c860, tag, 0.02);
  // The logos, one a half.
  print(b, castOnDome(s, -0.7, 1.42), inBubble, 0.72, 0x174cb4, 'glow');
  print(b, castOnDome(s, -0.7, 1.42), inDots, 0.72, 0xf2f6ff, 'glow', 0.045);
  print(b, castOnDome(s, 0.66, 1.66), inPrompt, 0.62, 0xe2ffe6, 'glow');
  // Somebody up late in the dark half.
  print(b, castOnDome(s, 0.5, 0.82), inSitter, 0.62, SHADOW.bigTech, 'glow');
});

export const ENTERPRISE_TENT = { w: 1.9, h: 1.45, d: 1.7 } as const;

/** Enterprise's: a glass meeting room with a sleeping bag in it; the red sign over its door says it is taken. */
export const enterpriseTent: SetPiece = looks([1.9, 1.7], 1, (b) => {
  const { w, h, d } = ENTERPRISE_TENT;
  const FRAME = 0x2c3044;
  const X = w / 2;
  const Z = d / 2;
  // The carpet, lit red from the sign's side.
  shaded(
    b,
    sheet([-X, 0.03, Z], [X, 0.03, Z], [X, 0.03, -Z], [-X, 0.03, -Z]),
    lampLight(0x7a2438, 0xff7a80, [0.1, 0, 0.3], 1.4, 0.95),
  );
  for (const x of [-X, X]) for (const z of [-Z, Z]) flat(b, 0.09, h, 0.09, FRAME, [x, h / 2, z]);
  for (const y of [0.04, h]) {
    for (const z of [-Z, Z]) flat(b, w + 0.09, 0.08, 0.09, FRAME, [0, y, z]);
    for (const x of [-X, X]) flat(b, 0.09, 0.08, d, FRAME, [x, y, 0]);
  }
  // Panes with a frosted band, the back one a dim red.
  shaded(
    b,
    sheet([-X, 0, -Z + 0.02], [X, 0, -Z + 0.02], [X, h, -Z + 0.02], [-X, h, -Z + 0.02]),
    (x, y) => lantern(LAMP.enterprise, y / h, Math.abs(x) / X),
    'glow',
    FULL,
  );
  for (const s of [-1, 1]) {
    b.pane(0.02, h, d, 0xffb0a8, { at: [s * X, h / 2, 0] });
    b.pane(0.025, 0.24, d, 0xffe0dc, { at: [s * X, 0.62, 0] });
  }
  b.pane(w * 0.58, 0.24, 0.03, 0xffe0dc, { at: [-X + w * 0.29, 0.62, Z] });
  flat(b, 0.05, h, 0.05, FRAME, [-X + w * 0.58, h / 2, Z]);
  sleepingBag(b, 0.17, 0.05, 0.05, 0, 0x5a74d0, 1);
  // The sign over the box, at its back so the sleeper shows.
  const tilt = 0.75;
  const at: V3 = [0, h + 0.3, -Z + 0.05];
  b.box(w + 0.04, 0.68, 0.08, 0x3a1218, { at, rot: [-tilt, 0, 0] }, 0.02);
  const n = 0.05;
  const face: V3 = [at[0], at[1] + Math.sin(tilt) * n, at[2] + Math.cos(tilt) * n];
  const line = (text: string, w1: number, dy: number) => {
    letters(
      b,
      word(text, w1, 0.052),
      w1,
      0.052,
      0xffb4a8,
      [face[0], face[1] + dy * Math.cos(tilt), face[2] - dy * Math.sin(tilt)],
      tilt,
      'glow',
    );
  };
  line('IN', 0.064, 0.16);
  line('SESSION', 0.064, -0.16);
});

export const SCALE_UP_TENT = { w: 1.46, h: 1.34, d: 1.1 } as const;

/**
 * Scale-Up's: five flat-packed desks, never opened, piled up askew round a
 * lamp: amber light in every gap and through the one hand hole each box
 * has, a strip of tape on each, `YOTTA` stencilled on the top one.
 */
export const scaleUpTent: SetPiece = looks([1.46, 1.1], 1, (b) => {
  const BOX = [0x96745a, 0xa8866a, 0x8c6a50, 0xa07e60, 0xb0906e] as const;
  const TAPE = 0xd8c49c;
  const AMBER = 0xffbe62;
  const INK = 0x2e2018;
  const high = 0.16;
  const gap = 0.12;
  // Width, depth, how far off the middle in x and z, the turn: lower boxes stick out further.
  const pile = [
    [1.4, 1.04, 0.0, 0.05, 0.03],
    [1.3, 0.98, -0.07, 0.03, -0.1],
    [1.36, 0.9, 0.05, 0.01, 0.08],
    [1.3, 0.84, -0.06, -0.03, 0.13],
    [1.28, 0.84, 0.03, -0.07, -0.07],
  ] as const;
  pile.forEach(([w, d, x, z, turn], k) => {
    const y = gap + k * (high + gap);
    const cos = Math.cos(turn);
    const sin = Math.sin(turn);
    /** A point on box `k`, from its bottom middle. */
    const on = (u: number, v: number, n: number): V3 => [
      x + u * cos + n * sin,
      y + v,
      z - u * sin + n * cos,
    ];
    const rot: V3 = [0, turn, 0];
    // Cardboard that catches the light: bright along the gaps, brown between them; the top box dark on top.
    const box = new THREE.BoxGeometry(w, high, d, 10, 6, 8).rotateY(turn);
    const [bx, by, bz] = on(0, high / 2, 0);
    const card = new THREE.Color(BOX[k] ?? BOX[0]).multiplyScalar(0.5);
    const glow = new THREE.Color(AMBER).multiplyScalar(0.64);
    const last = k === pile.length - 1;
    shaded(
      b,
      box.translate(bx, by, bz),
      (_x, py, _z, face) => {
        const v = (py - y) / high;
        const near = last ? 1 - v : Math.max(1 - v, v);
        const spill = face[1] > 0.5 ? (last ? 0 : 0.5) : Math.max(0, near * 2 - 1) ** 2.5;
        return card.clone().lerp(glow, spill * 0.85);
      },
      'glow',
      FULL,
    );
    // The lamp's light in the gap under it.
    lit(b, w - 0.05, gap, d - 0.03, 0xffd08a, on(0, -gap / 2, 0), rot);
    const side = k % 2 ? -1 : 1;
    lit(b, 0.24, 0.075, 0.012, AMBER, on(side * 0.3, high / 2, d / 2 + 0.004), rot);
    if (k < pile.length - 1) {
      // Its tape shows where the box above leaves an edge free, and down its front.
      flat(b, 0.13, high + 0.006, 0.012, TAPE, on(-side * 0.22, high / 2, d / 2 + 0.003), rot);
      return;
    }
    flat(b, w + 0.012, 0.01, 0.1, TAPE, on(0, high + 0.002, -0.27), rot);
    const { x0, z0 } = { x0: 0, z0: 0.1 };
    for (const [px, py] of word('YOTTA', 0.062, 0.086))
      flat(b, 0.064, 0.012, 0.088, INK, on(x0 + px, high + 0.002, z0 - py), rot);
  });
});

// ---- Sleepers ----

export const BAG = { l: 1.35, w: 0.52, h: 0.3 } as const;
export const BAG_COLORS = [0x6a5796, 0x3f7480, 0x56699f, 0x8a5570] as const;
const SKIN = [0xb89a84, 0x8a6a56, 0xcbb09c] as const;
const HAIR = [0x3a2c28, 0x5e4636, 0x8c7050] as const;

/** Someone asleep in a quilted bag along x, the head at −x on a pillow; the bag's foot at (x, y, z). */
function sleepingBag(
  b: ModelBuilder,
  x: number,
  y: number,
  z: number,
  look: number,
  color: number,
  size = 1,
): void {
  const s = size;
  const n = 6;
  for (let k = 0; k < n; k++) {
    const u = k / (n - 1);
    const w = (0.27 - 0.07 * u) * s;
    b.sphere(
      w,
      k % 2 ? tint(color, 0.1) : color,
      { at: [x + (-0.3 + u * 0.82) * s, y + 0.11 * s, z] },
      [0.62, 0.72 - u * 0.12, 1],
    );
  }
  b.box(0.34 * s, 0.1 * s, 0.46 * s, 0xa8adc0, { at: [x - 0.56 * s, y + 0.05 * s, z] }, 0.04);
  b.sphere(0.135 * s, SKIN[look % 3] ?? SKIN[0], { at: [x - 0.52 * s, y + 0.18 * s, z] });
  b.sphere(
    0.145 * s,
    HAIR[look % 3] ?? HAIR[0],
    { at: [x - 0.57 * s, y + 0.19 * s, z - 0.02 * s] },
    [0.95, 1, 1.05],
  );
}

/** A sleeper in their bag, four looks. */
export const sleeper: SetPiece = looks([1.35, 0.52], 4, (b, v) => {
  sleepingBag(b, 0, 0, 0, v, BAG_COLORS[v] ?? BAG_COLORS[0]);
});

/** The Z over a snorer, tipped to the camera, its middle at the origin. */
export function snoreModel(): Model {
  const b = new ModelBuilder();
  const rot = (a: number): V3 => [0, 0, a];
  lit(b, 0.24, 0.055, 0.03, 0xc8d4f4, [0, 0.12, 0]);
  lit(b, 0.24, 0.055, 0.03, 0xc8d4f4, [0, -0.12, 0]);
  lit(b, 0.3, 0.055, 0.03, 0xc8d4f4, [0, 0, 0], rot(0.86));
  return b.build();
}

/** An arm in a pyjama sleeve reaching out along +z from the origin; `mug` puts an empty mug in its hand. */
export function armModel(mug: boolean, sleeve: number): Model {
  const b = new ModelBuilder();
  b.capsule(0.07, 0.4, sleeve, { at: [0, 0, -0.18], rot: [Math.PI / 2, 0, 0] });
  b.sphere(0.085, SKIN[0], { at: [0, 0, 0.14] });
  if (mug) {
    // Held upside down: there is nothing left in it.
    b.cylinder(0.1, 0.12, 0.2, 0xe4e0d6, { at: [0, 0.04, 0.27] }, 14);
    b.torus(0.06, 0.02, 0xe4e0d6, { at: [0.13, 0.04, 0.27] });
  }
  return b.build();
}

/** A phone lying on the floor; `ringing` lights its screen. */
export function phoneModel(ringing: boolean): Model {
  const b = new ModelBuilder();
  b.box(0.2, 0.035, 0.36, 0x1c2030, { at: [0, 0.02, 0] }, 0.01);
  if (ringing) lit(b, 0.17, 0.01, 0.32, 0x9fd8ff, [0, 0.042, 0]);
  else flat(b, 0.17, 0.01, 0.32, 0x3a4258, [0, 0.04, 0]);
  return b.build();
}

/** The sleepwalker without legs, facing +z: striped pyjamas, bed hair, a sleeping mask, both arms out, a mug in one hand. */
export function walkerModel(): Model {
  const b = new ModelBuilder();
  const PJ = 0x8ea2d0;
  b.capsule(0.14, 0.22, PJ, { at: [0, 0.46, 0] });
  for (const y of [0.34, 0.44, 0.54])
    b.cylinder(0.147, 0.147, 0.03, 0xd8e0f2, { at: [0, y, 0] }, 16);
  for (const s of [-1, 1]) {
    bar(b, [s * 0.15, 0.58, 0], [s * 0.11, 0.56, 0.27], 0.09, PJ);
    b.sphere(0.052, SKIN[2], { at: [s * 0.11, 0.56, 0.31] });
  }
  // A big mug in both hands' reach.
  b.cylinder(0.092, 0.08, 0.17, 0xf4f0e6, { at: [0.11, 0.65, 0.37] }, 14);
  b.torus(0.05, 0.018, 0xf4f0e6, { at: [0.21, 0.65, 0.37] });
  // Bed hair standing on end, and a sleeping mask over the eyes.
  b.sphere(0.155, SKIN[2], { at: [0, 0.78, 0] });
  b.sphere(0.162, HAIR[1], { at: [0, 0.83, -0.035] }, [1.03, 0.85, 1]);
  for (const [x, z, a] of [
    [-0.08, -0.02, 0.5],
    [0.02, 0.0, -0.1],
    [0.1, -0.04, -0.6],
  ] as const)
    b.cone(0.05, 0.15, HAIR[1], { at: [x, 0.98, z], rot: [-0.2, 0, a] }, 6);
  b.cylinder(0.163, 0.163, 0.075, 0x4c3f86, { at: [0, 0.775, 0.006] }, 18);
  return b.build();
}

/** One of the sleepwalker's legs, its hip at the origin. */
export function walkerLegModel(): Model {
  const b = new ModelBuilder();
  bar(b, [0, 0, 0], [0, -0.26, 0], 0.11, 0x7f92bd);
  b.sphere(0.07, 0xb98aa0, { at: [0, -0.28, 0.03] }, [0.9, 0.6, 1.4]);
  return b.build();
}

// ---- Two who are still up ----

/** The fire's light on whoever faces it. */
const RIM = 0xff9a4a;

/** Their look: a blanket each, greyed like everyone outside. */
const CAMPERS = [
  { blanket: 0x7d6a9c, hair: 0x4a352c, skin: 0xb99c88, roll: 0x4c7078 },
  { blanket: 0x5f8088, hair: 0x7a6248, skin: 0x8a6c5a, roll: 0x7a5468 },
] as const;

/**
 * Someone awake at the fire, sitting on a rolled-up sleeping bag in a
 * blanket, facing +z where the fire is: its light on their front is painted
 * on, so it shows without a lamp. About 0.95 high, the foot at the origin.
 * Their mug arm is `camperMugModel`.
 */
export function camperModel(look: 0 | 1): Model {
  const { blanket, hair, skin, roll } = CAMPERS[look];
  const b = new ModelBuilder();
  const part = (g: THREE.BufferGeometry, color: number, at: V3, edge = 0.75) => {
    const base = new THREE.Color(color);
    const rim = new THREE.Color(RIM);
    shaded(b, g.translate(...at), (_x, _y, _z, n) => {
      const k = 0.3 + 0.24 * Math.max(0, n[1]);
      return base
        .clone()
        .multiplyScalar(k)
        .lerp(rim, edge * Math.max(0, (n[2] - 0.3) / 0.7) ** 2);
    });
  };
  part(
    new THREE.CylinderGeometry(0.17, 0.17, 0.74, 16).rotateZ(Math.PI / 2),
    roll,
    [0, 0.17, -0.1],
  );
  for (const x of [-0.24, 0.24])
    part(new THREE.CylinderGeometry(0.18, 0.18, 0.05, 16).rotateZ(Math.PI / 2), 0xc8c4d4, [
      x,
      0.17,
      -0.1,
    ]);
  // The blanket: round shoulders, falling over the knees to the floor.
  const shape = [
    [0.36, 0.0],
    [0.35, 0.18],
    [0.31, 0.36],
    [0.26, 0.52],
    [0.17, 0.62],
    [0.05, 0.66],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  part(new THREE.LatheGeometry(shape, 24).scale(0.92, 1, 1), blanket, [0, 0.03, 0.06]);
  part(new THREE.SphereGeometry(0.18, 16, 12).scale(1.35, 0.8, 1), blanket, [0, 0.25, 0.26]);
  for (const s of [-1, 1])
    part(new THREE.SphereGeometry(0.075, 12, 8).scale(1, 0.8, 1.5), 0xb4b0c4, [
      s * 0.12,
      0.06,
      0.46,
    ]);
  part(new THREE.SphereGeometry(0.175, 18, 14), skin, [0, 0.82, 0.08], 0.5);
  part(new THREE.SphereGeometry(0.186, 18, 14).scale(1.04, 0.95, 1), hair, [0, 0.88, 0.02], 0.3);
  if (look === 0) part(new THREE.SphereGeometry(0.085, 12, 10), hair, [0, 1.05, -0.03], 0.3);
  return b.build();
}

/** A forearm with a mug, its elbow at the origin, reaching along +z. */
export function camperMugModel(): Model {
  const b = new ModelBuilder();
  const arm = new THREE.CapsuleGeometry(0.06, 0.2, 4, 10).rotateX(Math.PI / 2);
  shaded(b, arm.translate(0, 0, 0.12), (_x, _y, _z, n) =>
    mix(0x3e3552, RIM, 0.6 * Math.max(0, n[2])),
  );
  shaded(
    b,
    new THREE.CylinderGeometry(0.085, 0.075, 0.16, 14).translate(0, 0.04, 0.3),
    (_x, _y, _z, n) => mix(0x9a98a8, 0xffc890, Math.max(0, n[2])),
  );
  return b.build();
}

// ---- The corner: the interns' den and the judges' table ----

export const DEN = { w: 1.7, d: 1.2, h: 1.0 } as const;

/** The interns' den: a bedsheet over two office chairs, a warm lamp under it, two pairs of feet out. */
export const internsDen: SetPiece = looks([1.7, 1.4], 1, (b) => {
  const X = DEN.w / 2;
  const seat = 0.55;
  const glow = lampLight(0x57557c, 0xffb45c, [0, 0.62, 0.3], 0.85, 0.95);
  // The bulb itself against the sheet: a round bright shape.
  const cloth = (x: number, y: number, z: number) =>
    mix(glow(x, y, z), 0xfff6d8, Math.min(1, Math.max(0, (0.2 - Math.hypot(x, z - 0.24)) / 0.05)));
  // The sheet: hung over the two backs, sagging between them, its hem lifted at the front.
  const nx = 60;
  const nz = 44;
  const at = (i: number, j: number): V3 => {
    const x = (i / nx) * 2 - 1;
    const t = (j / nz) * 2 - 1;
    const ax = Math.abs(x) * X;
    let ridge = DEN.h - 0.2 * Math.max(0, 1 - (ax / seat) ** 2);
    const over = Math.max(0, (ax - seat) / (X - seat));
    ridge -= over ** 1.6 * 0.72;
    const hem = t > 0 ? 0.5 : 0.1;
    const fall = Math.max(0, Math.abs(t) - 0.18) / 0.82;
    const y = ridge - fall ** 1.5 * (ridge - Math.min(ridge, hem));
    const fold = Math.sin(x * 17 + t * 2) * 0.025 * fall;
    return [x * X, Math.max(0.03, y), t * 0.6 + fold];
  };
  const pos: number[] = [];
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const q = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)] as const;
      for (const k of [0, 1, 2, 0, 2, 3] as const) pos.push(...q[k]);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  shaded(b, g, cloth);
  // The chairs: their stars and castors stick out under the hem.
  for (const s of [-1, 1]) {
    const x = s * 0.6;
    b.cylinder(0.03, 0.03, 0.4, 0x4a5068, { at: [x, 0.22, 0.1] }, 8);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 + 0.5;
      bar(
        b,
        [x, 0.1, 0.25],
        [x + Math.cos(a) * 0.24, 0.07, 0.25 + Math.sin(a) * 0.24],
        0.05,
        0x4a5068,
      );
      b.sphere(0.05, 0x2a2e3c, { at: [x + Math.cos(a) * 0.24, 0.05, 0.25 + Math.sin(a) * 0.24] });
    }
  }
  // Their backs stand up behind the sheet, which hangs over their front.
  for (const s of [-1, 1]) {
    const x = s * 0.55;
    b.box(0.46, 0.5, 0.09, 0x2b3350, { at: [x, 0.9, -0.42], rot: [-0.12, 0, 0] }, 0.04);
    b.box(0.34, 0.36, 0.02, 0x46517c, { at: [x, 0.92, -0.365], rot: [-0.12, 0, 0] }, 0);
    b.box(0.07, 0.5, 0.05, 0x2b3350, { at: [x, 0.6, -0.48] }, 0);
  }
  // Inside: the lamp's light.
  lit(b, 1.0, 0.48, 0.02, 0xffb050, [0, 0.26, 0.12]);
  // Two pairs of feet in socks.
  for (const [x, c] of [
    [-0.22, 0xd6dae6],
    [0.2, 0x5c9a94],
  ] as const)
    for (const s of [-1, 1]) {
      bar(b, [x + s * 0.075, 0.09, 0.2], [x + s * 0.075, 0.08, 0.68], 0.11, 0x4b5a86);
      b.capsule(0.062, 0.12, c, { at: [x + s * 0.085, 0.14, 0.76], rot: [-0.25, 0, -s * 0.15] });
    }
});

export const DEN_SIGN = { w: 1.25, h: 0.56 } as const;

/** The interns' cardboard sign: `YOTTA` in marker pen, propped up at a slant, its foot at the origin. */
export const denSign: SetPiece = looks([1.25, 0.4], 1, (b) => {
  const { w, h } = DEN_SIGN;
  const tilt = 0.75;
  const at: V3 = [0, (h / 2) * Math.cos(tilt), 0];
  b.box(w, h, 0.035, 0xc49a68, { at, rot: [-tilt, 0, 0.04] }, 0.008);
  const n = 0.03;
  // Marker strokes, a little unsteady, all of one hand.
  const strokes: [number, number, number, number][] = [
    [-0.5, 0.17, -0.41, 0.0],
    [-0.31, 0.18, -0.43, -0.17],
    [-0.08, 0.16, 0.13, 0.15],
    [0.03, 0.16, 0.02, -0.17],
    [0.17, 0.18, 0.36, 0.15],
    [0.27, 0.16, 0.25, -0.16],
    [0.36, -0.17, 0.46, 0.17],
    [0.46, 0.17, 0.56, -0.16],
    [0.4, -0.05, 0.52, -0.04],
  ];
  const on = (x: number, y: number): V3 => [
    x,
    at[1] + y * Math.cos(tilt) + Math.sin(tilt) * n,
    at[2] - y * Math.sin(tilt) + Math.cos(tilt) * n,
  ];
  for (const [x0, y0, x1, y1] of strokes) bar(b, on(x0, y0), on(x1, y1), 0.055, 0x231c30);
  const o = Array.from({ length: 13 }, (_, k) => {
    const a = (k / 12) * Math.PI * 2;
    return [-0.2 + Math.cos(a) * 0.085, Math.sin(a) * 0.165] as const;
  });
  for (let k = 1; k < o.length; k++) {
    const p = o[k - 1];
    const q = o[k];
    if (p && q) bar(b, on(p[0], p[1]), on(q[0], q[1]), 0.055, 0x231c30);
  }
});

export const JUDGES = { w: 2.3, d: 0.72, h: 0.5 } as const;
/** Where on the judges' table the trophy stands, and how high the cat lies in it. */
export const TROPHY = { x: 0.6, z: 0.02, rim: 0.56 } as const;

/** The judges' table: a long table in a violet cloth, a bell, and the big gold cup. */
export const judgesTable: SetPiece = looks([2.3, 0.72], 1, (b) => {
  const { w, d, h } = JUDGES;
  const GOLD = 0xf2bc3c;
  b.box(w, 0.07, d, 0x8f82c0, { at: [0, h - 0.035, 0] }, 0.02);
  b.box(w - 0.04, h - 0.09, d - 0.05, 0x5b4d92, { at: [0, (h - 0.07) / 2, 0] }, 0.02);
  // The cup: a foot, a stem, a wide bowl, two big ears.
  const { x, z } = TROPHY;
  b.box(0.44, 0.12, 0.4, 0x3a2f4a, { at: [x, h + 0.06, z] }, 0.02);
  b.cylinder(0.07, 0.15, 0.14, GOLD, { at: [x, h + 0.19, z] }, 16);
  const profile = [
    [0.05, 0],
    [0.24, 0.06],
    [0.35, 0.18],
    [0.39, 0.32],
    [0.42, 0.33],
    [0.4, 0.35],
    [0.34, 0.31],
    [0.28, 0.2],
    [0.01, 0.16],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  b.add(new THREE.LatheGeometry(profile, 26), GOLD, { at: [x, h + 0.24, z] });
  for (const s of [-1, 1]) b.torus(0.14, 0.035, GOLD, { at: [x + s * 0.46, h + 0.42, z] });
  // A lit cloth logo is too much here: just the score sheets, squared up.
  b.box(0.34, 0.03, 0.26, 0xb8bccb, { at: [-0.75, h + 0.015, 0.08], rot: [0, 0.12, 0] }, 0.005);
});

/**
 * Segfault asleep in the trophy: the grey tabby of every level, curled up
 * over the rim, chin on the edge, two tall ears, the striped tail hanging
 * down outside. Its origin is the middle of the rim.
 */
export const trophyCat: SetPiece = looks([0.8, 0.7], 1, (b) => {
  const FUR = 0x8d8986;
  const HEAD = 0xb0aca8;
  const STRIPE = 0x55514f;
  const PINK = 0xe0a0a0;
  b.sphere(0.31, FUR, { at: [0.03, 0.02, -0.05] }, [1.1, 0.62, 0.95]);
  // Three bands across its back.
  for (const x of [-0.04, 0.12, 0.27])
    b.torus(0.2, 0.022, STRIPE, { at: [x, 0.005, -0.06], rot: [0, Math.PI / 2, 0] }, Math.PI);
  // The head on the rim, tipped up a little to the camera.
  const [hx, hy, hz] = [-0.15, 0.15, 0.24];
  b.sphere(0.175, HEAD, { at: [hx, hy, hz] }, [1.12, 0.92, 0.95]);
  b.sphere(0.085, 0xf0ece4, { at: [hx, hy - 0.03, hz + 0.12] }, [1.25, 0.8, 0.8]);
  b.sphere(0.028, PINK, { at: [hx, hy + 0.02, hz + 0.185] });
  for (const s of [-1, 1]) {
    const rot: V3 = [-0.1, 0, -s * 0.28];
    b.cone(0.1, 0.24, HEAD, { at: [hx + s * 0.115, hy + 0.2, hz - 0.04], rot }, 4);
    b.cone(0.062, 0.16, PINK, { at: [hx + s * 0.115, hy + 0.19, hz + 0.01], rot }, 4);
    // Shut eyes.
    flat(
      b,
      0.08,
      0.02,
      0.012,
      0x2a2628,
      [hx + s * 0.075, hy + 0.06, hz + 0.152],
      [-0.4, 0, s * 0.3],
    );
    b.sphere(0.055, 0xf0ece4, { at: [hx + s * 0.09, hy - 0.12, hz + 0.13] }, [1, 0.8, 1.3]);
  }
  const tail: V3[] = [
    [0.28, 0.06, 0.02],
    [0.38, 0.09, 0.2],
    [0.36, -0.02, 0.36],
    [0.3, -0.2, 0.42],
    [0.22, -0.32, 0.46],
    [0.12, -0.33, 0.5],
  ];
  const curve = new THREE.CatmullRomCurve3(tail.map((p) => new THREE.Vector3(...p)));
  b.add(new THREE.TubeGeometry(curve, 20, 0.05, 8, false), FUR, {});
  for (const u of [0.45, 0.65, 0.85, 1]) {
    const p = curve.getPoint(u);
    b.sphere(0.056, STRIPE, { at: [p.x, p.y, p.z] }, [1, 0.75, 1]);
  }
});

/** Mom behind the table, beaming, a card with a 10 held up beside her. */
export const momJudge: SetPiece = looks([0.5, 0.4], 1, (b) => {
  const KNIT = 0x9a6076;
  const HAIR_GREY = 0xa59a94;
  const FACE = 0xc9a890;
  b.capsule(0.19, 0.26, KNIT, { at: [0, 0.55, 0] });
  for (const s of [-1, 1]) {
    bar(b, [s * 0.09, 0.02, 0], [s * 0.08, 0.35, 0], 0.13, 0x46506e);
    // One arm up with the card, the other on her hip.
    const hand: V3 = s < 0 ? [-0.4, 0.92, 0.12] : [0.3, 0.46, 0.1];
    bar(b, [s * 0.18, 0.72, 0], hand, 0.1, KNIT);
    b.sphere(0.06, FACE, { at: hand });
    // Glasses.
    b.torus(0.052, 0.012, 0x3a2f4a, { at: [s * 0.065, 0.95, 0.185] });
  }
  b.sphere(0.195, FACE, { at: [0, 0.94, 0] });
  b.sphere(0.205, HAIR_GREY, { at: [0, 1.0, -0.05] }, [1.05, 0.95, 1]);
  b.sphere(0.1, HAIR_GREY, { at: [0, 1.2, -0.08] });
  b.box(0.1, 0.02, 0.01, 0x8a4038, { at: [0, 0.86, 0.185] }, 0);
  // The card.
  const tilt = 0.6;
  const at: V3 = [-0.55, 1.14, 0.12];
  b.box(0.66, 0.5, 0.03, 0xe8e4d8, { at, rot: [-tilt, 0, 0] }, 0.01);
  letters(
    b,
    cells(['.#..###', '##..#.#', '.#..#.#', '.#..#.#', '###.###'], 0.066, 0.072),
    0.066,
    0.072,
    0xb03040,
    [at[0], at[1] + Math.sin(tilt) * 0.025, at[2] + Math.cos(tilt) * 0.025],
    tilt,
  );
});

// ---- The hall's own wall ----

const made = new Map<string, SetPiece>();
/** The piece `make` builds, built once per `key`, so the same scene comes out equal every time. */
function once(key: string, make: () => SetPiece): SetPiece {
  let piece = made.get(key);
  if (!piece) made.set(key, (piece = make()));
  return piece;
}

/** The dark panelling under the windows, `len` along x from the origin, `h` high, its face at z 0. */
export function panelling(len: number, h: number, face: number, cap: number): SetPiece {
  return once(`panels ${len} ${h} ${face} ${cap}`, () =>
    looks([len, 0.1], 1, (b) => {
      flat(b, len, h, 0.08, face, [len / 2, h / 2, -0.04]);
      const n = Math.max(1, Math.round(len / 1.0));
      const w = len / n;
      for (let k = 0; k < n; k++)
        flat(b, w - 0.14, h - 0.42, 0.03, tint(face, -0.16), [(k + 0.5) * w, h / 2 + 0.03, 0.005]);
      flat(b, len, 0.14, 0.06, tint(face, -0.3), [len / 2, 0.07, 0.02]);
      flat(b, len, 0.08, 0.14, cap, [len / 2, h - 0.02, 0.0]);
    }),
  );
}

export const MULLION = { step: 1.7, w: 0.085 } as const;

/**
 * The windows' frame, `len` along x from the origin and `h` high: a slim
 * dark mullion at each of `at` (x from the origin), one cross bar, and the
 * dark lintel over it all.
 */
export function windowFrame(
  len: number,
  h: number,
  at: readonly number[],
  lintel: number,
): SetPiece {
  return once(`frame ${len} ${h} ${at.join()} ${lintel}`, () =>
    looks([len, 0.1], 1, (b) => {
      const DARK = 0x2a3048;
      for (const x of at) flat(b, MULLION.w, h, 0.07, DARK, [x, h / 2, 0]);
      flat(b, len, 0.06, 0.06, DARK, [len / 2, h * 0.48, 0]);
      flat(b, len, lintel, 0.12, 0x343c57, [len / 2, h + lintel / 2, 0]);
      flat(b, len, 0.1, 0.18, 0x454e6d, [len / 2, h + 0.05, 0.02]);
    }),
  );
}
