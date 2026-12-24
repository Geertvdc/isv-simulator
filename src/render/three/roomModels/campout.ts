import * as THREE from 'three';
import { FRONT_WALL_HEIGHT, STATION_HEIGHT, WALL_HEIGHT } from '../layout';
import { type Model, ModelBuilder, tint } from '../kit';
import { FLOOR_COLORS, WALL_COLORS } from '../look';
import type { CampRun, Corner, Piece, Pt } from '../rooms/campoutRoom';
import type { CounterRun } from '../rooms/counterRun';
import type { StationModel } from '../stationModels';
import { contour, noModel } from './twinTowers';

/**
 * The models of 5-4 Hackathon's room (`rooms/campout.ts`): the great hall by
 * night, the blanket fort, the server room and the lift's shell. Walls and
 * floors are large pieces in world coordinates, from the runs and areas in
 * `rooms/campoutRoom.ts`; the signs are written with a marker pen.
 */

// ---- Colors ----

export const HALL_WALL = WALL_COLORS.campout.face;
export const HALL_CAP = WALL_COLORS.campout.top;
export const BOARD = FLOOR_COLORS.campoutFloors[0];
export const SERVER_FLOOR = FLOOR_COLORS.campoutFloors[1];
export const BRONZE = 0x9c7443;
/** The blankets, and the patches of the quilt: plum, navy, dusty blue. */
export const BLANKETS = [0x5d4a80, 0x35477c, 0x5b76a0] as const;
export const QUILT = [0x40375c, 0x2e395b, 0x3f5070] as const;
export const SERVER_WALL = 0xc6d2dc;
export const SERVER_CAP = 0x586b7d;
export const SHELL_WALL = 0x8b959f;
export const SHELL_CAP = 0x4d5763;
const SHELL_EDGE = 0x6d7884;
/** Dimmed: the glow material draws them 2.5 times as bright. */
const COLD_LINE = 0x2f6c8c;
const WARM_BULB = 0xc4924a;
const CARDBOARD = 0x98795a;
const MARKER = 0x1f2230;
const WOOD = 0x8a6a48;
/** The flight cases' tops and the pool's board: darker than every station top. */
export const CASE_TOP = 0x626b76;
export const BOARD_TOP = 0x727c88;

// ---- Drawing ----

const FLAT = new THREE.Matrix4().makeRotationX(-Math.PI / 2);

const shapeOf = (pts: readonly Pt[]) =>
  new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, -y)));

/** A flat rectangle in grid coordinates at height `y`. */
function patch(
  b: ModelBuilder,
  [x0, x1, y0, y1]: readonly [number, number, number, number],
  y: number,
  color: number,
): void {
  const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0).applyMatrix4(FLAT);
  b.add(g, color, { at: [(x0 + x1) / 2, y, (y0 + y1) / 2] });
}

const mix = (a: number, c: number, t: number) =>
  new THREE.Color(a).lerp(new THREE.Color(c), t).getHex();

/** A marker pen's alphabet: strokes on a unit square, y up. */
const PEN: Readonly<Record<string, readonly (readonly Pt[])[]>> = {
  A: [
    [
      [0, 0],
      [0.48, 1],
      [1, 0],
    ],
    [
      [0.2, 0.36],
      [0.82, 0.38],
    ],
  ],
  B: [
    [
      [0, 0],
      [0.02, 1],
      [0.7, 0.95],
      [0.8, 0.72],
      [0.1, 0.53],
      [0.9, 0.36],
      [0.8, 0.06],
      [0, 0],
    ],
  ],
  C: [
    [
      [0.95, 0.84],
      [0.5, 1],
      [0.05, 0.62],
      [0.1, 0.2],
      [0.5, 0],
      [0.95, 0.16],
    ],
  ],
  D: [
    [
      [0, 0],
      [0.02, 1],
      [0.62, 0.9],
      [0.97, 0.5],
      [0.62, 0.08],
      [0, 0],
    ],
  ],
  E: [
    [
      [0.92, 1],
      [0, 0.98],
      [0.02, 0],
      [0.95, 0.03],
    ],
    [
      [0.02, 0.52],
      [0.74, 0.54],
    ],
  ],
  F: [
    [
      [0.95, 1],
      [0, 0.97],
      [0.02, 0],
    ],
    [
      [0.02, 0.52],
      [0.74, 0.55],
    ],
  ],
  H: [
    [
      [0, 0],
      [0.03, 1],
    ],
    [
      [1, 0],
      [0.97, 1],
    ],
    [
      [0, 0.5],
      [1, 0.53],
    ],
  ],
  I: [
    [
      [0.5, 0],
      [0.52, 1],
    ],
  ],
  L: [
    [
      [0.05, 1],
      [0.03, 0],
      [0.92, 0.03],
    ],
  ],
  M: [
    [
      [0, 0],
      [0.1, 1],
      [0.5, 0.34],
      [0.92, 1],
      [1, 0],
    ],
  ],
  O: [
    [
      [0.5, 1],
      [0.08, 0.72],
      [0.06, 0.26],
      [0.5, 0],
      [0.94, 0.28],
      [0.92, 0.74],
      [0.5, 1],
    ],
  ],
  P: [
    [
      [0.03, 0],
      [0.03, 1],
      [0.8, 0.92],
      [0.92, 0.66],
      [0.7, 0.47],
      [0.03, 0.42],
    ],
  ],
  R: [
    [
      [0.03, 0],
      [0.03, 1],
      [0.8, 0.92],
      [0.88, 0.68],
      [0.66, 0.5],
      [0.03, 0.46],
      [0.95, 0],
    ],
  ],
  T: [
    [
      [0, 0.97],
      [1, 1],
    ],
    [
      [0.5, 0.98],
      [0.48, 0],
    ],
  ],
  U: [
    [
      [0.03, 1],
      [0.05, 0.25],
      [0.45, 0],
      [0.92, 0.22],
      [0.97, 1],
    ],
  ],
  V: [
    [
      [0, 1],
      [0.48, 0],
      [1, 1],
    ],
  ],
  '1': [
    [
      [0.2, 0.74],
      [0.58, 1],
      [0.56, 0],
    ],
  ],
  '2': [
    [
      [0.08, 0.76],
      [0.48, 1],
      [0.88, 0.74],
      [0.05, 0.02],
      [0.96, 0.03],
    ],
  ],
  '3': [
    [
      [0.08, 0.92],
      [0.55, 1],
      [0.86, 0.76],
      [0.4, 0.54],
      [0.92, 0.28],
      [0.5, 0],
      [0.05, 0.12],
    ],
  ],
  '?': [
    [
      [0.1, 0.78],
      [0.48, 1],
      [0.88, 0.74],
      [0.5, 0.45],
      [0.48, 0.28],
    ],
    [
      [0.48, 0.05],
      [0.49, 0],
    ],
  ],
};
/** The letters drawn in one swing: their strokes are smoothed. */
const ROUND: ReadonlySet<string> = new Set(['C', 'O', 'U']);
const rounded = (line: readonly Pt[]): Pt[] => {
  const pts = line.map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.SplineCurve(pts).getPoints(line.length * 3).map((p): Pt => [p.x, p.y]);
};
/** Whether the pen can write every sign of `text`. */
export const writable = (text: string) => Array.from(text).every((ch) => ch === ' ' || ch in PEN);
const advance = (ch: string) => (ch === 'I' ? 0.75 : ch === ' ' ? 0.85 : 1.38);
/** How wide `text` runs, in letter widths. */
export const penWidth = (text: string) =>
  Array.from(text).reduce((n, ch) => n + advance(ch), 0) - 0.38;

/**
 * `text` in marker pen, centred on the origin of a sheet facing +z that `m`
 * places: letters `w` wide and `h` high, the pen `pen` thick.
 */
function write(
  b: ModelBuilder,
  text: string,
  m: THREE.Matrix4,
  [cx, cy]: Pt,
  w: number,
  h: number,
  pen: number,
  color: number,
): void {
  let x = cx - (penWidth(text) * w) / 2;
  Array.from(text).forEach((ch, i) => {
    const hop = ((i * 7) % 3) - 1;
    const at = ([px, py]: Pt): Pt => [
      x + (ch === 'I' ? px - 0.32 : px) * w,
      cy - h / 2 + py * h + hop * h * 0.035,
    ];
    for (const strokes of PEN[ch] ?? []) {
      const line = ROUND.has(ch) ? rounded(strokes) : strokes;
      line.forEach((p, k) => {
        const [ax, ay] = at(p);
        const dot = new THREE.CircleGeometry(pen / 2, 8).translate(ax, ay, 0);
        b.add(dot.applyMatrix4(m), color, {});
        const next = line[k + 1];
        if (!next) return;
        const [bx, by] = at(next);
        const g = new THREE.PlaneGeometry(Math.hypot(bx - ax, by - ay), pen)
          .rotateZ(Math.atan2(by - ay, bx - ax))
          .translate((ax + bx) / 2, (ay + by) / 2, 0);
        b.add(g.applyMatrix4(m), color, {});
      });
    }
    x += advance(ch) * w;
  });
}

/** A sheet lying or leaning: its middle, tipped back by `tilt` (0 upright, π/2 flat on its back), turned by `roll`. */
const sheet = (at: readonly [number, number, number], tilt: number, roll = 0) =>
  new THREE.Matrix4().compose(
    new THREE.Vector3(...at),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(-tilt, 0, roll)),
    new THREE.Vector3(1, 1, 1),
  );

// ---- Floors ----

export const FLOOR_Y = 0.004;

/** What shows between the boards, the patches and the tiles; the areas lie on it in one piece. */
export function campFloorModel(look: number): Model {
  const color =
    [tint(BOARD, -0.42), tint(QUILT[1], -0.25), tint(SERVER_FLOOR, -0.28)][look] ?? BOARD;
  return new ModelBuilder().box(1, 0.012, 1, color, { at: [0, -0.006, 0] }, 0).build();
}

/** The hall's boards: long and wide, their tones close, a little warmer toward the fire. */
export function boardsModel(boards: readonly Piece[]): Model {
  const b = new ModelBuilder();
  for (const p of boards) {
    const tone = tint(BOARD, [0, -0.07, 0.035, -0.035][p.k] ?? 0);
    patch(
      b,
      [p.x0 + 0.008, p.x1 - 0.008, p.y0 + 0.011, p.y1 - 0.011],
      FLOOR_Y,
      mix(tone, 0x7d5536, p.warm * 0.4),
    );
  }
  return b.build();
}

/** The fort's quilt: puffed patches with one line of stitches inside each. */
export function quiltModel(patches: readonly Piece[]): Model {
  const b = new ModelBuilder();
  for (const p of patches) {
    const color = QUILT[p.k] ?? QUILT[0];
    patch(
      b,
      [p.x0 + 0.012, p.x1 - 0.012, p.y0 + 0.012, p.y1 - 0.012],
      FLOOR_Y - 0.002,
      tint(color, -0.12),
    );
    patch(b, [p.x0 + 0.07, p.x1 - 0.07, p.y0 + 0.07, p.y1 - 0.07], FLOOR_Y, color);
    const thread = tint(color, 0.16);
    const [x0, x1, y0, y1] = [p.x0 + 0.13, p.x1 - 0.13, p.y0 + 0.13, p.y1 - 0.13];
    const dash = (len: number, put: (t: number, l: number) => void) => {
      const n = Math.max(2, Math.round(len / 0.16));
      for (let i = 0; i < n; i++) put(((i + 0.5) / n) * len, (len / n) * 0.55);
    };
    dash(x1 - x0, (t, l) => {
      for (const y of [y0, y1])
        patch(b, [x0 + t - l / 2, x0 + t + l / 2, y - 0.009, y + 0.009], FLOOR_Y + 0.002, thread);
    });
    dash(y1 - y0, (t, l) => {
      for (const x of [x0, x1])
        patch(b, [x - 0.009, x + 0.009, y0 + t - l / 2, y0 + t + l / 2], FLOOR_Y + 0.002, thread);
    });
  }
  return b.build();
}

/** The server room's big raised tiles. */
export function serverFloorModel(tiles: readonly Piece[]): Model {
  const b = new ModelBuilder();
  for (const p of tiles)
    patch(
      b,
      [p.x0 + 0.008, p.x1 - 0.008, p.y0 + 0.008, p.y1 - 0.008],
      FLOOR_Y,
      tint(SERVER_FLOOR, [0, -0.04, 0.03][p.k] ?? 0),
    );
  return b.build();
}

// ---- Walls ----

/** A layer of a run: its outline pushed out by `out`, from `y0` to `y1`. */
function layer(
  b: ModelBuilder,
  loops: readonly (readonly Corner[])[],
  out: number,
  radius: number,
  y0: number,
  y1: number,
  color: number,
  glow = false,
): void {
  for (const loop of loops) {
    const g: THREE.BufferGeometry = new THREE.ExtrudeGeometry(shapeOf(contour(loop, out, radius)), {
      depth: y1 - y0,
      bevelEnabled: false,
    });
    b.add(g.applyMatrix4(FLAT), color, { at: [0, y0, 0] }, glow ? 'glow' : 'body');
  }
}

/** Upright strips on a run's faces, about every `step`, kept off its corners. */
function strips(
  b: ModelBuilder,
  loops: readonly (readonly Corner[])[],
  step: number,
  [w, y0, y1, t]: readonly [number, number, number, number],
  color: number,
): void {
  for (const loop of loops)
    loop.forEach((c, i) => {
      const d = loop[(i + 1) % loop.length] ?? c;
      const [dx, dy] = [d.at[0] - c.at[0], d.at[1] - c.at[1]];
      const len = Math.hypot(dx, dy);
      const n = Math.round(len / step);
      for (let k = 1; k < n; k++) {
        const u = k / n;
        const along = Math.abs(dx) > 0;
        b.box(
          along ? w : t * 2,
          y1 - y0,
          along ? t * 2 : w,
          color,
          { at: [c.at[0] + dx * u, (y0 + y1) / 2, c.at[1] + dy * u] },
          0,
        );
      }
    });
}

/** The hall's dark panelling: tall panels, a slim bronze line under one night-blue cap. */
function hallWall(run: CampRun): Model {
  const b = new ModelBuilder();
  const h = run.low ? FRONT_WALL_HEIGHT : WALL_HEIGHT;
  const L = (out: number, y0: number, y1: number, color: number) => {
    layer(b, run.loops, out, 0.06, y0, y1, color);
  };
  L(0.004, 0, 0.07, tint(HALL_WALL, -0.45));
  L(-0.012, 0.07, h - 0.05, HALL_WALL);
  if (!run.low) strips(b, run.loops, 0.5, [0.05, 0.07, h - 0.09, 0.004], tint(HALL_WALL, 0.09));
  L(0.012, h - 0.085, h - 0.05, BRONZE);
  L(0.02, h - 0.05, h, tint(HALL_CAP, 0.1));
  L(-0.05, h, h + 0.003, HALL_CAP);
  return b.build();
}

/** The server room's smooth white steel, one cold line of light under a grey-blue cap; `dark` panels face the hall. */
function serverWall(run: CampRun, hallX: number): Model {
  const b = new ModelBuilder();
  const h = run.low ? FRONT_WALL_HEIGHT : WALL_HEIGHT;
  const L = (out: number, y0: number, y1: number, color: number, glow = false) => {
    layer(b, run.loops, out, 0.12, y0, y1, color, glow);
  };
  L(-0.02, 0, 0.06, 0x53636f);
  L(-0.004, 0.06, h - 0.075, SERVER_WALL);
  if (!run.low) strips(b, run.loops, 1, [0.012, 0.06, h - 0.08, 0], tint(SERVER_WALL, -0.25));
  L(0.006, h - 0.075, h - 0.05, COLD_LINE, true);
  L(0.014, h - 0.05, h, tint(SERVER_CAP, 0.1));
  L(-0.05, h, h + 0.003, SERVER_CAP);
  // Toward the hall it is the hall's own panelling.
  const shared = run.tiles.filter((t) => t.x === hallX);
  if (shared.length > 0 && !run.low) {
    const y0 = Math.min(...shared.map((t) => t.y)) - 0.5;
    const y1 = Math.max(...shared.map((t) => t.y)) + 0.5;
    const x = hallX - 0.5;
    const [cy, l] = [(y0 + y1) / 2, y1 - y0 + 0.01];
    b.box(0.06, h - 0.05, l, HALL_WALL, { at: [x, (h - 0.05) / 2, cy] }, 0);
    b.box(0.09, 0.035, l, BRONZE, { at: [x, h - 0.0675, cy] }, 0);
    const n = Math.round((y1 - y0) / 0.5);
    for (let k = 1; k < n; k++)
      b.box(
        0.075,
        h - 0.16,
        0.05,
        tint(HALL_WALL, 0.09),
        { at: [x, h / 2 - 0.01, y0 + (k / n) * (y1 - y0)] },
        0,
      );
  }
  return b.build();
}

/** The lift's shell: both cabins' walls in one piece of brushed steel, with a kick strip and a dark head plate. */
function liftShell(run: CampRun): Model {
  const b = new ModelBuilder();
  const h = WALL_HEIGHT;
  const L = (out: number, y0: number, y1: number, color: number) => {
    layer(b, run.loops, out, 0.03, y0, y1, color);
  };
  L(0.006, 0, 0.1, SHELL_EDGE);
  L(-0.006, 0.1, h - 0.07, SHELL_WALL);
  for (const y of [0.4, 0.7]) L(-0.003, y, y + 0.008, tint(SHELL_WALL, -0.22));
  strips(b, run.loops, 1, [0.014, 0.1, h - 0.07, 0], tint(SHELL_WALL, -0.4));
  L(0.018, h - 0.07, h, SHELL_EDGE);
  L(-0.045, h, h + 0.003, SHELL_CAP);
  return b.build();
}

/** How far the blankets sag between their poles, and how deep their folds are at the hem. */
const SAG = 0.17;
const FOLD = 0.06;

/** The blankets' height over (x, y): tent peaks at the poles, slack in between. */
export function blanketTop(poles: readonly Pt[], x: number, y: number): number {
  let near = Infinity;
  for (const p of poles) near = Math.min(near, Math.hypot(p[0] - x, p[1] - y));
  return WALL_HEIGHT - SAG * (1 - Math.exp(-near / 0.32));
}

/** Which blanket hangs at (x, y) of a run: one per arm, the back wall's split where a pole stands. */
function blanketAt(run: CampRun, x: number): number {
  const ys = run.tiles.map((t) => t.y);
  const xs = run.tiles.map((t) => t.x);
  const [top, left, right] = [Math.min(...ys), Math.min(...xs), Math.max(...xs)];
  if (top > 0) return 2;
  if (left === 0) return x < 0.5 ? 0 : 1;
  return x > right - 0.5 ? 0 : 2;
}

/** A surface of quads from a grid of points, painted per column. */
function cloth(
  b: ModelBuilder,
  rows: readonly THREE.Vector3[][],
  color: (i: number, j: number) => number,
): void {
  const byColor = new Map<number, number[]>();
  for (let j = 0; j + 1 < rows.length; j++) {
    const [r0, r1] = [rows[j] ?? [], rows[j + 1] ?? []];
    for (let i = 0; i + 1 < r0.length; i++) {
      const [p, q, r, s] = [r0[i], r0[i + 1], r1[i + 1], r1[i]];
      if (!p || !q || !r || !s) continue;
      const c = color(i, j);
      let out = byColor.get(c);
      if (!out) byColor.set(c, (out = []));
      for (const v of [p, q, r, p, r, s]) out.push(v.x, v.y, v.z);
    }
  }
  for (const [c, pos] of byColor) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    b.add(g, c, {});
  }
}

/**
 * The fort's walls: blankets thrown over a frame of poles. The top hangs
 * slack between the pole ends, the sides fall in soft folds that widen to
 * the hem, with one woven band.
 */
export function blanketModel(run: CampRun, poles: readonly Pt[]): Model {
  const b = new ModelBuilder();
  // Nothing shows through: a dark core under the cloth.
  layer(b, run.loops, -0.08, 0, 0, WALL_HEIGHT - SAG - 0.05, tint(BLANKETS[1], -0.6));
  const N = 8;
  for (const t of run.tiles) {
    const rows = Array.from({ length: N + 1 }, (_, j) =>
      Array.from({ length: N + 1 }, (_, i) => {
        const [x, y] = [t.x - 0.5 + i / N, t.y - 0.5 + j / N];
        return new THREE.Vector3(x, blanketTop(poles, x, y), y);
      }),
    ).reverse();
    cloth(b, rows, (i) => {
      const c = BLANKETS[blanketAt(run, t.x - 0.5 + (i + 0.5) / N)] ?? BLANKETS[0];
      return tint(c, -0.1);
    });
  }
  for (const loop of run.loops)
    loop.forEach((c, i) => {
      const d = loop[(i + 1) % loop.length] ?? c;
      const [dx, dy] = [d.at[0] - c.at[0], d.at[1] - c.at[1]];
      const len = Math.hypot(dx, dy);
      const [ux, uy] = [dx / len, dy / len];
      const n = Math.round(len * 24);
      const down = [0, 0.05, 0.3, 0.55, 0.76, 0.88, 1];
      const rows = down.map((v) =>
        Array.from({ length: n + 1 }, (_, k) => {
          const s = (k / n) * len;
          const [x, y] = [c.at[0] + ux * s, c.at[1] + uy * s];
          const top = blanketTop(poles, x, y);
          // Flat at the corners so two sides meet, folds in between.
          const ease = Math.min(1, Math.min(s, len - s) / 0.15);
          const wave = Math.sin(s * 11 + Math.sin(s * 3.1 + c.at[0]) * 1.4);
          const out = ease * (FOLD * v * (1 + wave) + 0.012 * Math.sqrt(v));
          return new THREE.Vector3(x + uy * out, top * (1 - v) + 0.015 * v, y - ux * out);
        }),
      );
      cloth(b, rows, (k, j) => {
        const x = c.at[0] + ux * ((k + 0.5) / n) * len - (dx === 0 ? uy * 0.02 : 0);
        const color = BLANKETS[blanketAt(run, x)] ?? BLANKETS[0];
        // One lighter woven band over the hem.
        return j === 4 ? tint(color, 0.3) : color;
      });
    });
  return b.build();
}

/** The fort's low walls: a row of big sofa cushions. */
export function cushionWallModel(run: CampRun): Model {
  const b = new ModelBuilder();
  const xs = run.tiles.map((t) => t.x);
  const ys = run.tiles.map((t) => t.y);
  const [x0, x1] = [Math.min(...xs) - 0.5, Math.max(...xs) + 0.5];
  const [y0, y1] = [Math.min(...ys) - 0.5, Math.max(...ys) + 0.5];
  const across = x1 - x0 >= y1 - y0;
  const len = across ? x1 - x0 : y1 - y0;
  const n = Math.max(1, Math.round(len / 1.5));
  const h = FRONT_WALL_HEIGHT;
  for (let k = 0; k < n; k++) {
    const l = len / n - 0.03;
    const at = (k + 0.5) * (len / n);
    const color = BLANKETS[(k + x0 + 0.5 + y0 + 0.5) % 3] ?? BLANKETS[0];
    const place = (dy: number): [number, number, number] =>
      across ? [x0 + at, dy, (y0 + y1) / 2] : [(x0 + x1) / 2, dy, y0 + at];
    b.box(across ? l : 0.94, h, across ? 0.94 : l, tint(color, -0.06), { at: place(h / 2) }, 0.085);
    // The piping round its middle.
    b.box(
      across ? l + 0.012 : 0.952,
      0.018,
      across ? 0.952 : l + 0.012,
      tint(color, 0.2),
      { at: place(h / 2) },
      0,
    );
  }
  return b.build();
}

export function campWallModel(run: CampRun, poles: readonly Pt[], hallX: number): Model {
  if (run.zone === 'hall') return hallWall(run);
  if (run.zone === 'server') return serverWall(run, hallX);
  if (run.zone === 'lift') return liftShell(run);
  return run.low ? cushionWallModel(run) : blanketModel(run, poles);
}

/** The frame's knobs over the blankets, and the doorways' own poles. */
export function polesModel(knobs: readonly Pt[], doors: readonly Pt[]): Model {
  const b = new ModelBuilder();
  for (const [x, z] of knobs) b.sphere(0.055, WOOD, { at: [x, WALL_HEIGHT + 0.03, z] });
  for (const [x, z] of doors) {
    b.cylinder(0.035, 0.04, WALL_HEIGHT, WOOD, { at: [x, WALL_HEIGHT / 2, z] }, 10);
    b.sphere(0.065, tint(WOOD, 0.1), { at: [x, WALL_HEIGHT + 0.03, z] });
  }
  return b.build();
}

/** The string lights: one line from pole to pole, sagging, a warm bulb every so often. */
export function stringLightsModel(l: {
  x0: number;
  x1: number;
  y: number;
  poles: number[];
}): Model {
  const b = new ModelBuilder();
  const y = WALL_HEIGHT + 0.26;
  const n = Math.max(2, Math.round((l.x1 - l.x0) / 1.9));
  const at = (t: number): Pt => {
    const u = (t * n) % 1;
    return [l.x0 + (l.x1 - l.x0) * t, y - 0.17 * 4 * u * (1 - u)];
  };
  for (let k = 0; k <= n; k++) {
    const x = l.x0 + ((l.x1 - l.x0) * k) / n;
    b.cylinder(0.022, 0.022, y, WOOD, { at: [x, y / 2, l.y] }, 8);
  }
  const steps = n * 5;
  for (let k = 0; k < steps; k++) {
    const [ax, ay] = at(k / steps);
    const [bx, by] = at((k + 1) / steps - 1e-6);
    b.box(
      Math.hypot(bx - ax, by - ay),
      0.012,
      0.012,
      0x20242e,
      { at: [(ax + bx) / 2, (ay + by) / 2, l.y], rot: [0, 0, Math.atan2(by - ay, bx - ax)] },
      0,
    );
    const [mx, my] = at((k + 0.5) / steps);
    b.led(0.06, WARM_BULB, { at: [mx, my - 0.05, l.y + 0.01] });
  }
  return b.build();
}

// ---- Inbox, ship and lift ----

/** A big card of the idea wall on the wall's face, facing +z on its tile: a question mark, or a heart. */
export function ideaCardModel(kind: number): Model {
  const b = new ModelBuilder();
  const love = kind % 2 === 1;
  const roll = love ? -0.05 : 0.05;
  b.box(
    0.76,
    0.64,
    0.02,
    love ? 0x9a7f8e : 0x7f97b0,
    { at: [0, 0.6, 0.512], rot: [0, 0, roll] },
    0,
  );
  const m = sheet([0, 0.6, 0.525], 0, roll);
  if (!love) write(b, '?', m, [0, 0], 0.28, 0.44, 0.065, MARKER);
  else {
    // A heart: the front end and the back end, friends again.
    const heart = new THREE.Shape();
    heart.moveTo(0, -0.2);
    heart.bezierCurveTo(-0.34, 0.02, -0.22, 0.3, 0, 0.12);
    heart.bezierCurveTo(0.22, 0.3, 0.34, 0.02, 0, -0.2);
    b.add(new THREE.ShapeGeometry(heart).applyMatrix4(m), 0xa8323f, {});
  }
  return b.build();
}

/** How long the light bulb is, from its base to its crown. */
export const BULB_L = 0.98;

/**
 * The idea: a big light bulb leaning on the back wall's cap, square on to
 * the camera, so its outline shows whole. Its foot is at the origin.
 */
export function bulbModel(): Model {
  const b = new ModelBuilder();
  const lean = 0.8;
  const profile = (pts: readonly Pt[]) =>
    new THREE.LatheGeometry(
      pts.map(([r, y]) => new THREE.Vector2(r, y)),
      28,
    ).rotateX(-lean);
  // A bracket under it, then the screw base, then the glass.
  b.box(0.3, 0.05, 0.3, SHELL_EDGE, { at: [0, 0.025, -0.02] }, 0.01);
  b.add(
    profile([
      [0, 0],
      [0.09, 0],
      [0.13, 0.04],
      [0.13, 0.24],
      [0, 0.24],
    ]),
    0x98a2ab,
    { at: [0, 0.06, 0] },
  );
  for (const y of [0.08, 0.14, 0.2])
    b.add(
      profile([
        [0.13, y - 0.018],
        [0.152, y],
        [0.13, y + 0.018],
      ]),
      0x5f6a74,
      { at: [0, 0.06, 0] },
    );
  b.add(
    profile([
      [0.12, 0.24],
      [0.15, 0.32],
      [0.27, 0.45],
      [0.345, 0.6],
      [0.345, 0.7],
      [0.29, 0.83],
      [0.17, 0.92],
      [0, 0.95],
    ]),
    0xc8a052,
    { at: [0, 0.06, 0] },
    'glow',
  );
  return b.build();
}

/** The plan in the interns' handwriting on a long piece of cardboard on the front wall's cap, its left end at the origin. */
export const PLAN = '1 BUILD IT  2 ???  3 PROFIT';
export function campPlanModel(l: number): Model {
  const b = new ModelBuilder();
  b.box(l, 0.02, 0.8, CARDBOARD, { at: [l / 2, 0.012, 0] }, 0);
  b.box(l, 0.004, 0.03, tint(CARDBOARD, -0.18), { at: [l / 2, 0.022, 0.31] }, 0);
  const w = (l - 0.3) / penWidth(PLAN);
  write(b, PLAN, sheet([l / 2, 0.025, 0], Math.PI / 2), [0, 0.04], w, 0.46, 0.055, MARKER);
  return b.build();
}

/** `ELEVATOR PITCH` on a cardboard box flap leaning on the lift's back wall, the middle of its foot at the origin. */
export const SIGN = { w: 1.72, h: 0.72, tilt: 0.7 } as const;
export function elevatorSignModel(): Model {
  const b = new ModelBuilder();
  const { w, h, tilt } = SIGN;
  const mid: [number, number, number] = [
    0,
    (h / 2) * Math.cos(tilt) + 0.02,
    (-h / 2) * Math.sin(tilt),
  ];
  b.box(w, h, 0.03, CARDBOARD, { at: mid, rot: [-tilt, 0, 0] }, 0);
  // Two bits of batten hold it up from behind.
  for (const x of [-0.6, 0.6])
    b.box(
      0.06,
      h * Math.cos(tilt),
      0.06,
      WOOD,
      { at: [x, (h / 2) * Math.cos(tilt), -h * Math.sin(tilt) + 0.02] },
      0,
    );
  const m = sheet([0, mid[1] + 0.017 * Math.sin(tilt), mid[2] + 0.017 * Math.cos(tilt)], tilt);
  write(b, 'ELEVATOR', m, [0, 0.165], 0.142, 0.25, 0.045, MARKER);
  write(b, 'PITCH', m, [0, -0.165], 0.2, 0.25, 0.05, 0x9c2f2a);
  return b.build();
}

/** The demo desk's stage: how far it stands out in front of the wall, and how high. */
export const DEMO = { out: 0.78, h: 0.26 } as const;

/**
 * The demo desk round the ship hatches, `w` tiles wide, the middle of the
 * wall's front at the origin: a low plinth in front with DEMO across it and
 * a step down to the hall, and a slim bronze frame.
 */
export function demoStageModel(w: number): Model {
  const b = new ModelBuilder();
  const W = w + 0.7;
  const { out, h } = DEMO;
  b.box(
    W + 0.3,
    h * 0.45,
    out + 0.2,
    tint(HALL_CAP, -0.2),
    { at: [0, h * 0.225, (out + 0.2) / 2] },
    0.02,
  );
  b.box(W, h, out, 0x2f3b63, { at: [0, h / 2, out / 2] }, 0.02);
  b.box(W + 0.015, 0.03, out + 0.015, BRONZE, { at: [0, h - 0.04, out / 2] }, 0);
  write(
    b,
    'DEMO',
    sheet([0, h + 0.003, out / 2 + 0.03], Math.PI / 2),
    [0, 0],
    0.4,
    0.48,
    0.095,
    0xd8dfe8,
  );
  for (const s of [-1, 1]) b.led(0.045, 0x2f9c78, { at: [s * (W / 2 - 0.16), h + 0.01, out / 2] });
  return b.build();
}

/** The presenter's spot on the floor behind the ship hatches: a low mat `w` tiles wide, centred at the origin. */
export function demoMatModel(w: number): Model {
  const b = new ModelBuilder();
  const [hw, hd] = [w / 2 - 0.04, 0.4];
  patch(b, [-hw - 0.05, hw + 0.05, -hd - 0.05, hd + 0.05], 0.0055, BRONZE);
  patch(b, [-hw, hw, -hd, hd], 0.007, 0x46507a);
  return b.build();
}

/** What a call plate beside the lift's doors looks like: on the wall's face, facing +z on its tile. */
export function callPlateModel(): Model {
  const b = new ModelBuilder();
  b.box(0.2, 0.34, 0.02, 0x3a434d, { at: [0, 0.62, 0.506] }, 0);
  b.led(0.045, 0x2f7f96, { at: [0, 0.69, 0.52] });
  b.led(0.045, 0x4a4f56, { at: [0, 0.56, 0.52] });
  return b.build();
}

// ---- Counters ----

/** A lone counter: a flight case on castors, steel edges, ball corners, a mid-grey top. A longer run is a pool. */
export function campCounter(run: CounterRun): StationModel {
  if (!run.minusEnd || !run.plusEnd) return { base: noModel(), hero: null, heroAt: [0, 0] };
  const b = new ModelBuilder();
  const h = STATION_HEIGHT;
  const [w, d, foot] = [0.94, 0.88, 0.08];
  const steel = 0x8d97a1;
  const black = 0x272b33;
  for (const x of [-0.34, 0.34])
    for (const z of [-0.3, 0.3])
      b.cylinder(0.045, 0.045, 0.05, 0x15181d, { at: [x, 0.045, z], rot: [0, 0, Math.PI / 2] }, 10);
  b.box(
    w - 0.02,
    h - foot - 0.02,
    d - 0.02,
    black,
    { at: [0, foot + (h - foot - 0.02) / 2, 0] },
    0,
  );
  b.box(w - 0.09, 0.02, d - 0.09, CASE_TOP, { at: [0, h - 0.01, 0] }, 0);
  for (const s of [-1, 1]) {
    for (const y of [foot + 0.02, h - 0.02]) {
      b.box(w, 0.045, 0.045, steel, { at: [0, y, s * (d / 2 - 0.02)] }, 0);
      b.box(0.045, 0.045, d, steel, { at: [s * (w / 2 - 0.02), y, 0] }, 0);
    }
    for (const t of [-1, 1]) {
      b.box(
        0.045,
        h - foot,
        0.045,
        steel,
        { at: [s * (w / 2 - 0.02), (h + foot) / 2, t * (d / 2 - 0.02)] },
        0,
      );
      b.sphere(0.045, tint(steel, 0.15), {
        at: [s * (w / 2 - 0.025), h - 0.035, t * (d / 2 - 0.025)],
      });
    }
    // The lid's seam, two latches on the front and the back.
    b.box(w - 0.04, 0.03, 0.02, steel, { at: [0, 0.37, s * (d / 2 - 0.01)] }, 0);
    for (const x of [-0.24, 0.24])
      b.box(0.1, 0.12, 0.03, tint(steel, 0.2), { at: [x, 0.35, s * (d / 2 + 0.002)] }, 0.008);
  }
  return { base: b.build(), hero: null, heroAt: [0, 0] };
}

/** A closed rounded rectangle in the floor's plane: half sizes and corner radius. */
class Ring extends THREE.Curve<THREE.Vector3> {
  constructor(
    private readonly hx: number,
    private readonly hz: number,
    private readonly r: number,
  ) {
    super();
  }
  override getPoint(t: number, target = new THREE.Vector3()): THREE.Vector3 {
    const [sx, sz] = [this.hx - this.r, this.hz - this.r];
    const arc = (Math.PI / 2) * this.r;
    const legs: [number, (u: number) => Pt][] = [];
    const turn =
      (cx: number, cz: number, from: number) =>
      (u: number): Pt => [
        cx + Math.cos(from + u * (Math.PI / 2)) * this.r,
        cz + Math.sin(from + u * (Math.PI / 2)) * this.r,
      ];
    legs.push([2 * sz, (u) => [this.hx, -sz + 2 * sz * u]], [arc, turn(sx, sz, 0)]);
    legs.push([2 * sx, (u) => [sx - 2 * sx * u, this.hz]], [arc, turn(-sx, sz, Math.PI / 2)]);
    legs.push([2 * sz, (u) => [-this.hx, sz - 2 * sz * u]], [arc, turn(-sx, -sz, Math.PI)]);
    legs.push([2 * sx, (u) => [-sx + 2 * sx * u, -this.hz]], [arc, turn(sx, -sz, Math.PI * 1.5)]);
    let left = (t % 1) * legs.reduce((n, [l]) => n + l, 0);
    for (const [l, at] of legs) {
      if (left <= l) {
        const [x, z] = at(l > 0 ? left / l : 0);
        return target.set(x, 0, z);
      }
      left -= l;
    }
    return target.set(this.hx, 0, -sz);
  }
}

export const POOL_BLUE = 0x36a3dc;

/**
 * The paddling pool, `w` tiles wide, its middle at the origin: two fat
 * inflated rings, water, an open computer with a lit fan cooling at the
 * back, and a board across it per tile with its top at station height.
 */
export function poolModel(w: number): Model {
  const b = new ModelBuilder();
  const [hx, hz] = [w / 2 - 0.15, 0.35];
  const ring = (y: number, r: number, color: number) => {
    b.add(new THREE.TubeGeometry(new Ring(hx, hz, 0.3), 72, r, 12, true), color, {
      at: [0, y, 0],
    });
  };
  ring(0.13, 0.13, 0x2c65a8);
  // The upper ring is blown up in panels of two colors.
  const upper = new Ring(hx, hz, 0.3);
  const n = 12;
  for (let k = 0; k < n; k++) {
    const pts = Array.from({ length: 9 }, (_, i) => upper.getPoint(((k + i / 8) / n) % 1));
    const part = new THREE.CatmullRomCurve3(pts);
    b.add(new THREE.TubeGeometry(part, 10, 0.125, 12), k % 2 === 0 ? 0xa2505a : 0x9aa4b4, {
      at: [0, 0.35, 0],
    });
  }
  const water = new THREE.ShapeGeometry(
    new THREE.Shape(new Ring(hx, hz, 0.3).getPoints(48).map((p) => new THREE.Vector2(p.x, -p.z))),
  ).applyMatrix4(FLAT);
  b.add(water, POOL_BLUE, { at: [0, 0.36, 0] });
  // Two boards for the tickets, one on each tile, laid across from ring to ring.
  for (let k = 0; k < w; k++) {
    const x = k - (w - 1) / 2;
    b.box(0.44, 0.055, 0.86, BOARD_TOP, { at: [x, STATION_HEIGHT - 0.0275, 0.03] }, 0.012);
    for (const z of [-0.3, 0.36])
      b.box(0.38, 0.04, 0.06, tint(BOARD_TOP, -0.4), { at: [x, STATION_HEIGHT - 0.07, z] }, 0);
  }
  // The overclocked computer: an open frame, its board, one big fan.
  const [cz, cw, ch] = [-0.2, 0.52, 0.58];
  const y0 = 0.3;
  const frame = 0x2a2f38;
  for (const s of [-1, 1])
    b.box(0.035, ch, 0.24, frame, { at: [(s * cw) / 2, y0 + ch / 2, cz] }, 0);
  b.box(cw, 0.035, 0.24, frame, { at: [0, y0 + ch, cz] }, 0);
  b.box(cw, ch, 0.03, 0x1d4a42, { at: [0, y0 + ch / 2, cz - 0.1] }, 0);
  const fan: [number, number, number] = [0, y0 + ch / 2 + 0.04, cz + 0.1];
  b.torus(0.2, 0.035, 0x1f5fa0, { at: fan });
  b.add(
    new THREE.TorusGeometry(0.2, 0.018, 6, 28),
    0x2a78b8,
    { at: [fan[0], fan[1], fan[2] + 0.034] },
    'glow',
  );
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2;
    b.screen(0.09, 0.14, 0x1f5f9c, {
      at: [Math.cos(a) * 0.1, fan[1] + Math.sin(a) * 0.1, fan[2] + 0.01],
      rot: [0, 0, a - Math.PI / 2 + 0.4],
    });
  }
  return b.build();
}
