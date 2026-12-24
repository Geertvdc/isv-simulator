import * as THREE from 'three';
import { type LevelMap, conveyorAt, getTile } from '../../../sim/level';
import { tileHash } from '../../mapShape';
import { type Model, ModelBuilder, tint } from '../kit';
import { STATION_HEIGHT, WALL_HEIGHT } from '../layout';
import { PIT_FLOOR_Y } from './levels';
import { LEAF } from './motion';
import { type FirePlan, GLOW_REACH, type Monitor, PIT_STEPS, glowAt } from './plan';

/** The models of 5-4's fire: the pile, the pit, the mail belt round it and the folding walls. */

type V3 = [number, number, number];
type Quad = readonly [V3, V3, V3, V3];

/** Cool and dark, so each screen is a bright rectangle in a dark frame. */
const SHELL = [0x565860, 0x3e424e, 0x202329, 0x7c6844] as const;
const BRONZE = 0xa8743c;
const CARPET = 0x2a1a22;
const BLACK = 0x14161b;
const CABLE = 0x1c1d22;

// ---- The pile ----

/** Where a monitor stands: local +z out of its screen, the screen's middle at the origin. */
export function monitorMatrix(m: Monitor): THREE.Matrix4 {
  return new THREE.Matrix4()
    .makeRotationFromEuler(new THREE.Euler(-m.lean, m.yaw, m.roll, 'YXZ'))
    .setPosition(m.at.x, m.at.y, m.at.z);
}

/** The picture itself inside the bezel: size, and how far up its middle is. */
function pictureOf(m: Monitor): { w: number; h: number; y: number } {
  return m.kind === 'crt'
    ? { w: m.w - 0.15, h: m.h - 0.2, y: 0.03 }
    : { w: m.w - 0.05, h: m.h - 0.05, y: 0 };
}

/** The cases, stands and cables, all lying where they lie. World space. */
export function pileModel(plan: FirePlan): Model {
  const b = new ModelBuilder();
  const e = new THREE.Euler();
  const p = new THREE.Vector3();
  for (const m of plan.monitors) {
    const at = monitorMatrix(m);
    e.setFromRotationMatrix(at);
    const rot: V3 = [e.x, e.y, e.z];
    const put = (size: V3, color: number, where: V3, bevel = 0) => {
      p.set(...where).applyMatrix4(at);
      b.box(...size, color, { at: [p.x, p.y, p.z], rot }, bevel);
    };
    const shell = SHELL[m.shell];
    const pic = pictureOf(m);
    if (m.kind === 'crt') {
      // The bezel in four bars, proud of the glass, then the case and the tube's hump.
      const side = (m.w - pic.w) / 2;
      const up = m.h / 2 - (pic.y + pic.h / 2);
      const down = m.h / 2 + (pic.y - pic.h / 2);
      for (const s of [-1, 1]) put([side, m.h, 0.12], shell, [s * (m.w / 2 - side / 2), 0, 0]);
      put([pic.w, up, 0.12], shell, [0, m.h / 2 - up / 2, 0]);
      put([pic.w, down, 0.12], shell, [0, -m.h / 2 + down / 2, 0]);
      put(
        [m.w * 0.97, m.h * 0.97, m.d * 0.45],
        tint(shell, -0.12),
        [0, 0, -0.05 - m.d * 0.225],
        0.03,
      );
      put([m.w * 0.66, m.h * 0.66, m.d * 0.55], tint(shell, -0.3), [0, 0, -0.05 - m.d * 0.7], 0.03);
      // Two buttons on the chin.
      for (const x of [0.2, 0.28])
        put([0.045, 0.035, 0.02], tint(shell, -0.45), [m.w * x, -m.h / 2 + down / 2, 0.065]);
    } else {
      put([m.w, m.h, 0.03], shell, [0, 0, -0.03]);
      put([m.w * 0.7, m.h * 0.7, 0.05], BLACK, [0, 0, -0.06]);
      // Its stand.
      put([0.07, 0.16, 0.04], shell, [0, -m.h / 2 - 0.06, -0.06]);
      put([m.w * 0.42, 0.035, 0.14], shell, [0, -m.h / 2 - 0.14, -0.05]);
    }
  }
  // Cables, slung from screen to screen.
  const { x, z } = plan.middle;
  const sling = (points: V3[]) => {
    const curve = new THREE.CatmullRomCurve3(
      points.map(([a, h, c]) => new THREE.Vector3(x + a, h, z + c)),
    );
    b.add(new THREE.TubeGeometry(curve, 18, 0.022, 5), CABLE, {});
  };
  sling([
    [-0.62, 0.95, 0.3],
    [-0.66, 0.5, 0.62],
    [-0.5, -0.02, 0.86],
    [-0.82, -0.2, 1.0],
    [-0.86, -0.75, 1.1],
  ]);
  sling([
    [0.62, 0.9, 0.3],
    [0.56, 0.52, 0.66],
    [0.62, 0.1, 0.8],
    [0.93, -0.1, 0.98],
    [0.9, -0.75, 1.15],
  ]);
  return b.build();
}

/** Every picture in one geometry, each on its own cell of the flames' texture (one row of cells). */
export function screensGeometry(plan: FirePlan): THREE.BufferGeometry {
  const n = plan.monitors.length;
  const pos: number[] = [];
  const uv: number[] = [];
  const v = new THREE.Vector3();
  plan.monitors.forEach((m, k) => {
    const at = monitorMatrix(m);
    const pic = pictureOf(m);
    const z = m.kind === 'crt' ? 0.012 : 0.001;
    for (const [cx, cy] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 0],
      [1, 1],
      [0, 1],
    ] as const) {
      v.set((cx - 0.5) * pic.w, pic.y + (cy - 0.5) * pic.h, z).applyMatrix4(at);
      pos.push(v.x, v.y, v.z);
      uv.push((k + cx) / n, cy);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

/** The light inside the pile, seen through the cracks between the monitors. */
export function coreGeometry(plan: FirePlan): THREE.BufferGeometry {
  return new THREE.CylinderGeometry(0.12, 1.2, 2.2, 14)
    .scale(1.05, 1, 0.72)
    .translate(plan.middle.x, 0, plan.middle.z - 0.12);
}

// ---- The pit ----

/** MONOLITH's sunken collaboration pit: carpeted steps down all round (their faces are `pitFaceGeometry`'s), a low bronze rail in front. */
export function pitModel(plan: FirePlan): Model {
  const b = new ModelBuilder();
  const { x0, x1, y0, y1 } = plan.pit;
  const { x, z } = plan.middle;
  const box = (w: number, h: number, d: number, c: number, at: V3) => b.box(w, h, d, c, { at }, 0);
  /** A ring of treads from `out` to `inn` in from the edge with its top at `top`, down to the floor. */
  const ring = (out: number, inn: number, top: number, color: number) => {
    const h = top - PIT_FLOOR_Y + 0.05;
    const y = top - h / 2;
    const t = inn - out;
    const w = x1 - x0 - out * 2;
    const d = y1 - y0 - inn * 2;
    for (const s of [-1, 1]) {
      box(w, h, t, color, [x, y, z + s * ((y1 - y0) / 2 - out - t / 2)]);
      box(t, h, d, color, [x + s * ((x1 - x0) / 2 - out - t / 2), y, z]);
    }
  };
  box(x1 - x0, 0.06, y1 - y0, tint(CARPET, -0.25), [x, PIT_FLOOR_Y - 0.03, z]);
  ring(0, 0.03, 0, tint(CARPET, -0.1));
  let from = 0.03;
  PIT_STEPS.forEach(({ inset, y }, k) => {
    ring(from, inset, y, tint(CARPET, k * 0.04));
    from = inset;
  });
  // The front edge: a slim bronze rail on short posts, low enough to see the whole fire over it.
  const rail = y1 - 0.045;
  box(x1 - x0, 0.035, 0.05, BRONZE, [x, 0.21, rail]);
  for (let i = 0; i <= 4; i++)
    box(0.045, 0.2, 0.045, tint(BRONZE, -0.2), [x0 + 0.03 + (i * (x1 - x0 - 0.06)) / 4, 0.1, rail]);
  return b.build();
}

// ---- The light the fire throws ----

/** The floor round the pit with the glow's strength as vertex colour; world space, at height 0. */
export function floorGlowGeometry(plan: FirePlan): THREE.BufferGeometry {
  const { pit, hall } = plan;
  const step = 0.25;
  const pos: number[] = [];
  const col: number[] = [];
  const x0 = Math.max(hall.x0, pit.x0 - GLOW_REACH);
  const x1 = Math.min(hall.x1, pit.x1 + GLOW_REACH);
  const z0 = Math.max(hall.z0, pit.y0 - GLOW_REACH);
  const z1 = Math.min(hall.z1, pit.y1 + GLOW_REACH * 1.25);
  for (let x = x0; x < x1 - 1e-6; x += step)
    for (let z = z0; z < z1 - 1e-6; z += step) {
      const mx = x + step / 2;
      const mz = z + step / 2;
      if (mx > pit.x0 && mx < pit.x1 && mz > pit.y0 && mz < pit.y1) continue;
      for (const [a, c] of [
        [0, 0],
        [0, 1],
        [1, 1],
        [0, 0],
        [1, 1],
        [1, 0],
      ] as const) {
        const px = x + a * step;
        const pz = z + c * step;
        pos.push(px, 0, pz);
        const g = glowAt(pit, px, pz);
        col.push(g, g, g);
      }
    }
  return painted(pos, col);
}

/** The pit's dark, the ember the screens give it close by, and the name on it. */
const PIT_DARK = 0x2c1a2a;
const PIT_EMBER = 0x7a3220;
const LETTER = 0xffd9a0;

/** Adds one quad, a colour to each corner. */
function push(
  pos: number[],
  col: number[],
  q: Quad,
  c: readonly [THREE.Color, THREE.Color, THREE.Color, THREE.Color],
): void {
  for (const i of [0, 1, 2, 0, 2, 3] as const) {
    pos.push(...q[i]);
    col.push(c[i].r, c[i].g, c[i].b);
  }
}

/** The faces that look into the fire: a little glow on them, most of it low down. */
export function wallGlowGeometry(plan: FirePlan): THREE.BufferGeometry {
  const pos: number[] = [];
  const col: number[] = [];
  pitFaces(plan, (q, g) => {
    const c = g.map((v) => new THREE.Color(v, v, v));
    push(pos, col, q, c as [THREE.Color, THREE.Color, THREE.Color, THREE.Color]);
  });
  return painted(pos, col);
}

/** Each face with the glow at its corners and its own shade: the belts' inner sides, then down the steps to the floor. */
function pitFaces(
  plan: FirePlan,
  quad: (q: Quad, glow: readonly [number, number, number, number], shade: number) => void,
): void {
  const { x0, x1, y0, y1 } = plan.pit;
  const e = 0.012;
  const top = STATION_HEIGHT - 0.01;
  const mid = (x0 + x1) / 2;
  /** An upright face along x at depth z, and one along z at x. */
  const alongX = (a: number, b: number, z: number, low: number, high: number): Quad => [
    [a, low, z],
    [b, low, z],
    [b, high, z],
    [a, high, z],
  ];
  const alongZ = (x: number, a: number, b: number, low: number, high: number): Quad => [
    [x, low, a],
    [x, low, b],
    [x, high, b],
    [x, high, a],
  ];
  const tread = (xa: number, xb: number, za: number, zb: number, y: number): Quad => [
    [xa, y, za],
    [xb, y, za],
    [xb, y, zb],
    [xa, y, zb],
  ];
  // The back run, brightest in the middle, and the side runs.
  quad(alongX(x0, mid, y0 + e, 0, top), [0.15, 0.3, 0.1, 0.05], 1);
  quad(alongX(mid, x1, y0 + e, 0, top), [0.3, 0.15, 0.05, 0.1], 1);
  for (const x of [x0 + e, x1 - e]) quad(alongZ(x, y0, y1, 0, top), [0.25, 0.25, 0.1, 0.1], 0.9);
  // Down the steps: each riser and tread round the back and the sides.
  let edge = 0.03;
  let high = 0;
  [...PIT_STEPS, { inset: 0.36, y: PIT_FLOOR_Y }].forEach(({ inset, y }, k) => {
    const g = 0.3 + k * 0.3;
    // Treads catch a little more than risers, so the steps read.
    const all = [g, g, g, g] as const;
    const i = edge + e;
    quad(alongX(x0 + i, x1 - i, y0 + i, y, high), all, 0.8);
    for (const x of [x0 + i, x1 - i]) quad(alongZ(x, y0 + i, y1 - i, y, high), all, 0.8);
    if (inset > edge) {
      quad(tread(x0 + i, x1 - i, y0 + i, y0 + inset, y + e), all, 1.35);
      quad(tread(x0 + i, x0 + inset, y0 + inset, y1 - i, y + e), all, 1.35);
      quad(tread(x1 - inset, x1 - i, y0 + inset, y1 - i, y + e), all, 1.35);
    }
    edge = inset;
    high = y;
  });
  // The floor under the pile.
  quad(tread(x0 + edge, x1 - edge, y0 + edge, y1 - edge, PIT_FLOOR_Y + e), [1, 1, 1, 1], 0.9);
}

function painted(pos: number[], col: number[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

// ---- MONOLITH's mail belt ----

const STEEL = 0x2c313b;
const RUBBER = 0x24272f;

/**
 * Which body belt (x, y) gets: per side in its own space (front, back, right,
 * left; it carries toward +z) `o` where the next belt or the counter it feeds
 * joins, `r` a rail to the outside.
 */
export function beltKind(map: LevelMap, x: number, y: number): string {
  const belt = conveyorAt(map, x, y);
  if (!belt) return 'oorr';
  const { x: dx, y: dy } = belt.dir;
  const joins = (sx: number, sy: number) => getTile(map, x + sx, y + sy) === 'conveyor';
  return [true, joins(-dx, -dy), joins(dy, -dx), joins(-dy, dx)]
    .map((open) => (open ? 'o' : 'r'))
    .join('');
}

/** Black steel down to the floor, a slim bronze edge along each rail, corners closed. */
export function beltBody(kind: string): Model {
  const b = new ModelBuilder();
  const [, back, right, left] = Array.from(kind, (c) => c === 'o');
  const box = (w: number, h: number, d: number, c: number, at: V3) => b.box(w, h, d, c, { at }, 0);
  const T = 0.18;
  // Under the outage's plates, which lie 0.03 over the belt.
  const lip = STATION_HEIGHT + 0.015;
  const at = 0.5 - T / 2;
  box(0.92, 0.12, 0.92, tint(STEEL, -0.55), [0, 0.06, 0]);
  box(1, STATION_HEIGHT - 0.12, 1, RUBBER, [0, 0.1 + (STATION_HEIGHT - 0.12) / 2, 0]);
  /** A rail `w` × `d`, its bronze edge `ex`, `ez` off its middle. */
  const rail = (w: number, d: number, x: number, z: number, ex: number, ez: number) => {
    box(w + 0.004, lip - 0.1, d + 0.004, STEEL, [x, 0.1 + (lip - 0.1) / 2, z]);
    const long = d > w;
    box(long ? 0.045 : w, 0.01, long ? d : 0.045, BRONZE, [x + ex, lip + 0.001, z + ez]);
  };
  if (!right) rail(T, 1, at, 0, 0.055, 0);
  if (!left) rail(T, 1, -at, 0, -0.055, 0);
  if (!back) rail(1, T, 0, -at, 0, -0.055);
  // A post on the inside of a corner, where two belts meet.
  for (const [side, sx] of [
    [right, 1],
    [left, -1],
  ] as const) {
    if (!side) continue;
    for (const sz of back ? [1, -1] : [1]) rail(T, T, sx * at, sz * at, 0, 0);
  }
  return b.build();
}

/** The old name's letters, five pixels high; M and N need the room. */
const LETTERS: Readonly<Record<string, readonly string[]>> = {
  M: ['1...1', '11.11', '1.1.1', '1...1', '1...1'],
  O: ['111', '1.1', '1.1', '1.1', '111'],
  N: ['1..1', '11.1', '1.11', '1..1', '1..1'],
  L: ['1..', '1..', '1..', '1..', '111'],
  I: ['1', '1', '1', '1', '1'],
  T: ['111', '.1.', '.1.', '.1.', '.1.'],
  H: ['1.1', '1.1', '111', '1.1', '1.1'],
};

/** MONOLITH, worn, on the belt's side that looks into the fire: each pixel's middle, and how bright it still is. */
function lettersAt(plan: FirePlan): { x: number; y: number; tone: number }[] {
  const out: { x: number; y: number; tone: number }[] = [];
  // From the left end, over the pile's tip.
  let x = plan.pit.x0 + 0.1;
  Array.from('MONOLITH', (c) => LETTERS[c] ?? []).forEach((glyph, k) => {
    glyph.forEach((row, r) => {
      for (let c = 0; c < row.length; c++) {
        if (row.charAt(c) !== '1') continue;
        const wear = tileHash(k * 9 + c, r + 3) % 9;
        out.push({
          x: x + (c + 0.5) * LETTER_PX,
          y: 0.35 + (2 - r) * LETTER_PX,
          tone: wear === 0 ? 0.6 : 1,
        });
      }
    });
    x += ((glyph[0]?.length ?? 0) + 1) * LETTER_PX;
  });
  return out;
}
const LETTER_PX = 0.062;

/**
 * The pit's inside as it looks: the belts' faces, the steps and MONOLITH's
 * name, drawn unlit. The fire's light stands right in the pit and would wash
 * them out, and the screens need the dark behind them.
 */
export function pitFaceGeometry(plan: FirePlan): THREE.BufferGeometry {
  const pos: number[] = [];
  const col: number[] = [];
  const c = new THREE.Color();
  const dark = new THREE.Color(PIT_DARK);
  const ember = new THREE.Color(PIT_EMBER);
  pitFaces(plan, (q, glow, shade) => {
    const lit = (g: number) =>
      dark
        .clone()
        .lerp(ember, Math.min(1, 0.15 + g * 1.4))
        .multiplyScalar(shade);
    push(pos, col, q, [lit(glow[0]), lit(glow[1]), lit(glow[2]), lit(glow[3])]);
  });
  const h = LETTER_PX / 2;
  const z = plan.pit.y0 + 0.02;
  for (const { x, y, tone } of lettersAt(plan)) {
    c.setHex(LETTER).multiplyScalar(tone);
    const q: Quad = [
      [x - h, y - h, z],
      [x + h, y - h, z],
      [x + h, y + h, z],
      [x - h, y + h, z],
    ];
    push(pos, col, q, [c, c, c, c]);
  }
  return painted(pos, col);
}

/** Where the name stands, for the tests. */
export const lettersBox = (plan: FirePlan): { x1: number; y0: number; z: number } => {
  let [x1, y0] = [-Infinity, Infinity];
  for (const { x, y } of lettersAt(plan)) {
    x1 = Math.max(x1, x + LETTER_PX / 2);
    y0 = Math.min(y0, y - LETTER_PX / 2);
  }
  return { x1, y0, z: plan.pit.y0 + 0.02 };
};

// ---- The folding walls ----

const WALNUT = 0x8a5a38;
/** A night-blue cap with a pale edge: a wall's top, and nothing like the boards. */
const CAP = 0x2c2740;
const CAP_EDGE = 0xb9b2dc;
const WALL_FABRIC = 0x8d84c4;
const TRACK = 0x4a4d55;
const TAPE = 0xb08a3e;
/** The warning's yellow, 0xffe45c once the glow's boost is on it. */
const SIGNAL = 0xcdb74a;
const SIGNAL_BLACK = 0x15161a;

/**
 * One leaf of 4-2's old wall, 1 thick (the life scales it): a wide band of its
 * violet fabric over walnut, a dark cap with a pale edge, castors under it. Its
 * middle at the origin.
 */
export function leafModel(): Model {
  const b = new ModelBuilder();
  const w = LEAF - 0.004;
  const box = (bw: number, h: number, d: number, c: number, x: number, y: number) =>
    b.box(bw, h, d, c, { at: [x, y, 0] }, 0);
  const foot = 0.05;
  const cap = 0.1;
  const edge = 0.04;
  const h = WALL_HEIGHT - foot - cap;
  box(w, h, 0.94, WALNUT, 0, foot + h / 2);
  box(w, 0.09, 0.97, tint(WALNUT, -0.45), 0, foot + 0.045);
  box(w, 0.5, 0.98, WALL_FABRIC, 0, 0.74);
  // The joint's dark edge at one end.
  box(0.014, h, 0.99, tint(WALNUT, -0.55), w / 2 - 0.007, foot + h / 2);
  box(w + 0.004, cap - edge, 1.04, CAP, 0, WALL_HEIGHT - edge - (cap - edge) / 2);
  box(w + 0.004, edge, 1.1, CAP_EDGE, 0, WALL_HEIGHT - edge / 2);
  box(w + 0.004, 0.006, 0.62, CAP, 0, WALL_HEIGHT + 0.002);
  for (const x of [-0.17, 0.17]) box(0.07, foot + 0.01, 0.5, 0x17181b, x, foot / 2);
  return b.build();
}

/** The lamp on the leading leaf's cap: its black housing, or its light. Its foot at the origin. */
export function lampModel(lit: boolean): Model {
  const b = new ModelBuilder();
  if (lit) b.add(new THREE.BoxGeometry(0.3, 0.13, 0.3), SIGNAL, { at: [0, 0.12, 0] }, 'glow');
  else {
    b.box(0.36, 0.05, 0.36, SIGNAL_BLACK, { at: [0, 0.025, 0] }, 0);
    b.box(0.28, 0.12, 0.28, 0x5a4a1c, { at: [0, 0.11, 0] }, 0);
  }
  return b.build();
}

/** The track in the floor along a lane of `length` tiles, taped either side. Runs from the origin to +x. */
export function laneModel(length: number): Model {
  const b = new ModelBuilder();
  b.box(length, 0.008, 0.05, TRACK, { at: [length / 2, 0.006, 0] }, 0);
  for (const z of [-0.2, 0.2])
    b.box(length - 0.04, 0.006, 0.035, TAPE, { at: [length / 2, 0.006, z] }, 0);
  return b.build();
}

/** Black and yellow bars across the lane: the wall is coming here. */
export function laneWarningModel(length: number): Model {
  const b = new ModelBuilder();
  b.box(length, 0.003, 0.56, SIGNAL_BLACK, { at: [length / 2, 0.0125, 0] }, 0);
  const bars = Math.round(length * 3.5);
  for (let i = 0; i < bars; i++)
    b.add(
      new THREE.BoxGeometry(0.14, 0.003, 0.54),
      SIGNAL,
      { at: [((i + 0.5) * length) / bars, 0.0155, 0], rot: [0, 0.35, 0] },
      'glow',
    );
  return b.build();
}
