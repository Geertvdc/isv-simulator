import * as THREE from 'three';
import { WALL_HEIGHT, SLAB_DEPTH, STATION_HEIGHT } from '../layout';
import { type Model, ModelBuilder, tint } from '../kit';
import { FLOOR_COLORS, WALL_COLORS } from '../look';
import type { CounterRun } from '../rooms/counterRun';
import {
  BRANCH_WIDTH,
  type Branch,
  type Corner,
  DITHER_PER_TILE,
  type DitherPixel,
  MERGED_WIDTH,
  type Pt,
  type Rect,
  type Tribe,
  type TwinArt,
  type TwinDoor,
  WALL_KIND_HEIGHT,
  type WallRun,
} from '../rooms/twinTowersRoom';
import type { StationModel } from '../stationModels';
import { TRIBE } from '../towers/levels';
import { framed } from './basement';

/**
 * The models of 5-3 Monorepo's room (`rooms/twinTowers.ts`): light mode and
 * dark mode. Most of it is built as one large piece in world coordinates
 * (continuous walls, the floor's graphics), from the outlines and lines in
 * `rooms/twinTowersRoom.ts`; what hangs on a wall face is built like the
 * other rooms' art, facing +z on the tile it's placed on.
 */

// ---- Colors ----

export const LIGHT_FLOOR = FLOOR_COLORS.monorepoFloors[0];
export const DARK_FLOOR = FLOOR_COLORS.monorepoFloors[1];
/** Light mode's glossy panels and their mid blue-grey caps (darker than every station top). */
export const LIGHT_WALL = WALL_COLORS.twinTowers.face;
export const LIGHT_CAP = WALL_COLORS.twinTowers.top;
/** Dark mode's charcoal steel, its cap and the lip round it. */
export const DARK_WALL = 0x444d58;
export const DARK_CAP = 0x474f5a;
const DARK_LIP = 0x7d8894;
const SLOT = 0x23282f;
/** The light lines: dimmed, since the glow material draws them 2.5 times as bright. */
export const LINE_GLOW = { fe: tint(TRIBE.fe, -0.62), be: tint(TRIBE.be, -0.68) } as const;
const VIOLET_GLOW = tint(TRIBE.merged, -0.45);
/** The branches in the floor: deep enough to read on the pale tiles, the same paint on both sides. */
export const BRANCH_COLOR: Readonly<Record<Branch['id'], number>> = {
  fe: 0x3f8fe0,
  be: 0x3f8f58,
  merged: TRIBE.merged,
};
/** The peace table's tops, one per tribe: darker than every station top. */
export const TABLE_TOP = { fe: 0x8b9cab, be: 0x5a6571 } as const;
const INK = 0x27303c;
const WHITE = 0xe9eff4;
const BLUE = 0x3f8fe0;
const SCREEN_DARK = 0x10161c;

// ---- Drawing on the flat ----

const FLAT = new THREE.Matrix4().makeRotationX(-Math.PI / 2);

/** A shape drawn in grid coordinates (x right, y down the map) lying at height `y`, facing up. */
function lay(b: ModelBuilder, shape: THREE.Shape, y: number, color: number, h = 0): void {
  const g =
    h > 0
      ? new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false })
      : new THREE.ShapeGeometry(shape);
  g.applyMatrix4(FLAT);
  b.add(g, color, { at: [0, y, 0] });
}

const shapeOf = (pts: readonly Pt[]) =>
  new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, -y)));

function rectShape(r: Rect, radius = 0): THREE.Shape {
  if (radius <= 0)
    return shapeOf([
      [r.x0, r.y0],
      [r.x1, r.y0],
      [r.x1, r.y1],
      [r.x0, r.y1],
    ]);
  const corner = (cx: number, cy: number, from: number): Pt[] =>
    Array.from({ length: 7 }, (_, i): Pt => {
      const a = from + (i / 6) * (Math.PI / 2);
      return [cx + Math.cos(a) * radius, cy + Math.sin(a) * radius];
    });
  return shapeOf([
    ...corner(r.x1 - radius, r.y0 + radius, -Math.PI / 2),
    ...corner(r.x1 - radius, r.y1 - radius, 0),
    ...corner(r.x0 + radius, r.y1 - radius, Math.PI / 2),
    ...corner(r.x0 + radius, r.y0 + radius, Math.PI),
  ]);
}

/** A flat rectangle on the floor. */
function patch(b: ModelBuilder, r: Rect, y: number, color: number, radius = 0): void {
  lay(b, rectShape(r, radius), y, color);
}

function disc(b: ModelBuilder, x: number, z: number, r: number, y: number, color: number): void {
  b.add(new THREE.CircleGeometry(r, 24).applyMatrix4(FLAT), color, { at: [x, y, z] });
}

/** A line `w` wide through `points` lying at height `y`, its joints round. */
function stroke(
  b: ModelBuilder,
  points: readonly Pt[],
  w: number,
  y: number,
  color: number,
  caps = false,
): void {
  points.forEach((p, i) => {
    const next = points[i + 1];
    if (next) {
      const [dx, dy] = [next[0] - p[0], next[1] - p[1]];
      const len = Math.hypot(dx, dy) || 1;
      const [nx, ny] = [((-dy / len) * w) / 2, ((dx / len) * w) / 2];
      lay(
        b,
        shapeOf([
          [p[0] + nx, p[1] + ny],
          [p[0] - nx, p[1] - ny],
          [next[0] - nx, next[1] - ny],
          [next[0] + nx, next[1] + ny],
        ]),
        y,
        color,
      );
    }
    if (caps || (i > 0 && i < points.length - 1)) disc(b, p[0], p[1], w / 2, y, color);
  });
}

// ---- Lettering ----

/** A 3 × 5 pixel alphabet, row by row. */
const FONT: Readonly<Record<string, string>> = {
  A: '111101111101101',
  B: '110101110101110',
  C: '111100100100111',
  D: '110101101101110',
  E: '111100110100111',
  F: '111100110100100',
  G: '111100101101111',
  H: '101101111101101',
  I: '111010010010111',
  K: '101101110101101',
  L: '100100100100111',
  M: '101111111101101',
  N: '110101101101101',
  O: '111101101101111',
  P: '111101111100100',
  R: '110101110101101',
  S: '111100111001111',
  T: '111010010010010',
  U: '101101101101111',
  W: '101101111111101',
  X: '101101010101101',
  a: '000011101101011',
  d: '001011101101011',
  e: '010101111100011',
  i: '010000010010010',
  l: '010010010010011',
  n: '000110101101101',
  u: '000101101101011',
  v: '000101101101010',
  '/': '001001010100100',
  '1': '010110010010111',
  '2': '110001010100111',
  '3': '110001010001110',
  '?': '110001010000010',
  '>': '100010001010100',
  _: '000000000000111',
  ' ': '000000000000000',
};

/** Whether every glyph of `text` is in the alphabet. */
export const spellable = (text: string) => Array.from(text).every((ch) => ch in FONT);
/** How wide `text` runs, in pixels. */
export const textWidth = (text: string) => text.length * 4 - 1;

/** `text` on a face at depth `z` facing +z, centred on (x, y), a pixel `px` wide and `py` high; `glow` lights it. */
function letters(
  b: ModelBuilder,
  text: string,
  x: number,
  y: number,
  z: number,
  px: number,
  color: number,
  glow = false,
  py = px,
): void {
  const cols = textWidth(text);
  Array.from(text).forEach((ch, k) => {
    const glyph = FONT[ch] ?? '';
    for (let r = 0; r < 5; r++)
      for (let c = 0; c < 3; c++) {
        if (glyph[r * 3 + c] !== '1') continue;
        let e = c;
        while (e < 2 && glyph[r * 3 + e + 1] === '1') e++;
        const at: [number, number, number] = [
          x + (k * 4 + (c + e + 1) / 2 - cols / 2) * px,
          y + (2 - r) * py,
          z,
        ];
        const w = (e - c + 1) * px;
        if (glow) b.screen(w, py, color, { at });
        else b.box(w, py, 0.012, color, { at }, 0);
        c = e;
      }
  });
}

// ---- Walls ----

/** An outline pushed out by `out`, its free outer corners rounded to `radius`, as a closed polygon. */
export function contour(loop: readonly Corner[], out: number, radius: number): Pt[] {
  const pts: Pt[] = [];
  const n = loop.length;
  loop.forEach((c, i) => {
    const a = loop[(i + n - 1) % n] ?? c;
    const d = loop[(i + 1) % n] ?? c;
    const u: Pt = [Math.sign(c.at[0] - a.at[0]), Math.sign(c.at[1] - a.at[1])];
    const v: Pt = [Math.sign(d.at[0] - c.at[0]), Math.sign(d.at[1] - c.at[1])];
    // The inside is on the right hand (y down), so out is to the left of the way along.
    const p: Pt = [c.at[0] + (u[1] + v[1]) * out, c.at[1] - (u[0] + v[0]) * out];
    const r = c.convex && c.free ? Math.max(0, radius + out) : 0;
    if (r < 0.005) {
      pts.push(p);
      return;
    }
    // A quarter circle from r before the corner to r after it.
    const center: Pt = [p[0] - u[0] * r + v[0] * r, p[1] - u[1] * r + v[1] * r];
    for (let k = 0; k <= 6; k++) {
      const t = (k / 6) * (Math.PI / 2);
      pts.push([
        center[0] - v[0] * r * Math.cos(t) + u[0] * r * Math.sin(t),
        center[1] - v[1] * r * Math.cos(t) + u[1] * r * Math.sin(t),
      ]);
    }
  });
  return pts;
}

/** A layer of a wall run: its outline pushed out by `out`, from `y0` to `y1`. */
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
    g.applyMatrix4(FLAT);
    b.add(g, color, { at: [0, y0, 0] }, glow ? 'glow' : 'body');
  }
}

/** How round the towers' wall corners are: light mode's like a button's, dark mode's a chamfer. */
export const WALL_RADIUS = { fe: 0.24, be: 0.05 } as const;

/**
 * A run of walls in one piece, in world coordinates. Light mode: glossy
 * white panels with rounded corners on a grey kick, one thin blue light
 * line round it under a mid blue-grey cap. Dark mode: charcoal steel with
 * long slots, the light line green, the dark cap in a steel lip.
 */
export function wallRunModel(run: WallRun): Model {
  const b = new ModelBuilder();
  const h = WALL_KIND_HEIGHT[run.kind];
  const r = WALL_RADIUS[run.tribe];
  const L = (out: number, y0: number, y1: number, color: number, glow = false) => {
    layer(b, run.loops, out, r, y0, y1, color, glow);
  };
  const cap = 0.05;
  const line = 0.022;
  const body = h - cap - line;
  if (run.tribe === 'fe') {
    L(-0.012, 0, 0.05, 0x6f7f8e);
    L(0, 0.05, body, LIGHT_WALL);
    if (run.kind === 'high') {
      // One long shadow gap: the panels' only joint, so the wall reads as a sheet.
      L(0.002, 0.3, 0.31, tint(LIGHT_WALL, -0.25));
    }
    L(0.03, body, body + line, LINE_GLOW.fe, true);
    L(0.014, h - cap, h, tint(LIGHT_CAP, 0.12));
    L(-0.06, h, h + 0.003, LIGHT_CAP);
  } else {
    L(-0.012, 0, 0.05, SLOT);
    L(0, 0.05, body, DARK_WALL);
    if (run.kind !== 'low')
      for (let y = 0.13; y < body - 0.06; y += 0.12) L(0.003, y, y + 0.035, SLOT);
    L(0.03, body, body + line, LINE_GLOW.be, true);
    L(0.014, h - cap, h, DARK_LIP);
    L(-0.05, h, h + 0.003, DARK_CAP);
  }
  return b.build();
}

/** The slab's edge under a tribe's side: a white fascia with a grey foot, or charcoal steel. */
export function slabEdgeModel(tribe: Tribe, loops: readonly (readonly Corner[])[]): Model {
  const b = new ModelBuilder();
  const top = -0.014;
  const foot = -SLAB_DEPTH;
  const [main, low] = tribe === 'fe' ? [0xb9c6d1, 0x7d8c9a] : [0x333a43, 0x20252b];
  layer(b, loops, 0.008, 0, foot + 0.1, top, main);
  layer(b, loops, 0.004, 0, foot, foot + 0.1, low);
  return b.build();
}

/** Nothing: the walls are built as runs, so a wall tile brings only its floor. */
export const noModel = (): Model => new ModelBuilder().build();

// ---- The floor ----

/** Floor looks: light mode, dark mode. */
export const FLOOR_LOOKS = 2;

/**
 * One tile of floor. Light mode (look 0): a pale tile with thin joints and
 * a design canvas's grid of dots. Dark mode (look 1): near-black rubber
 * with the same grid as raised studs.
 */
export function twinFloorModel(look: number): Model {
  const b = new ModelBuilder();
  const light = look === 0;
  const base = light ? LIGHT_FLOOR : DARK_FLOOR;
  b.box(1, 0.012, 1, base, { at: [0, -0.006, 0] }, 0);
  const joint = tint(base, light ? -0.1 : -0.28);
  b.box(1, 0.002, 0.012, joint, { at: [0, 0.0005, -0.494] }, 0);
  b.box(0.012, 0.002, 1, joint, { at: [-0.494, 0.0005, 0] }, 0);
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 4; i++) {
      const [x, z] = [(i - 1.5) / 4, (j - 1.5) / 4];
      if (light) {
        const g = new THREE.CircleGeometry(0.014, 6).applyMatrix4(FLAT);
        b.add(g, tint(base, -0.16), { at: [x, 0.0015, z] });
      } else b.cylinder(0.04, 0.05, 0.006, tint(base, 0.05), { at: [x, 0.003, z] }, 10);
    }
  return b.build();
}

/** How far a pixel of the dissolve leans toward the other side's tone, so the middle doesn't flicker. */
const DITHER_SOFTEN = 0.16;

/** The dissolve: every pixel that shows the other side's mode, in one piece in world coordinates. */
export function ditherModel(pixels: readonly DitherPixel[]): Model {
  const b = new ModelBuilder();
  const s = 1 / DITHER_PER_TILE;
  const mix = (a: number, c: number, t: number) =>
    new THREE.Color(a).lerp(new THREE.Color(c), t).getHex();
  for (const p of pixels) {
    const color =
      p.mode === 'fe'
        ? mix(LIGHT_FLOOR, DARK_FLOOR, DITHER_SOFTEN + (p.t - 0.5) * 0.5)
        : mix(DARK_FLOOR, LIGHT_FLOOR, DITHER_SOFTEN + (0.5 - p.t) * 0.3);
    const g = new THREE.PlaneGeometry(s, s).applyMatrix4(FLAT);
    b.add(g, color, { at: [p.x, 0.007, p.y] });
  }
  return b.build();
}

const SUN_COLOR = 0xffd2a0;

/** The dusk sun through the windows: each patch in two panes, laid see-through over floor and rug alike. */
export function sunModel(patches: readonly (readonly Pt[])[]): Model {
  const b = new ModelBuilder();
  for (const [a, c, d, e] of patches) {
    if (!a || !c || !d || !e) continue;
    const at = (p: Pt, q: Pt, t: number): Pt => [
      p[0] + (q[0] - p[0]) * t,
      p[1] + (q[1] - p[1]) * t,
    ];
    // The mullion runs with the light, between two panes.
    for (const [t0, t1] of [
      [0, 0.46],
      [0.54, 1],
    ] as const) {
      const pane = shapeOf([at(a, e, t0), at(c, d, t0), at(c, d, t1), at(a, e, t1)]);
      b.add(
        new THREE.ShapeGeometry(pane).applyMatrix4(FLAT),
        SUN_COLOR,
        { at: [0, 0.009, 0] },
        'glass',
      );
    }
  }
  return b.build();
}

/** The front end's card: a big rounded UI component as a rug, drawn as its own skeleton. */
export function cardRugModel(r: Rect): Model {
  const b = new ModelBuilder();
  const paper = tint(LIGHT_FLOOR, 0.24);
  const line = tint(LIGHT_FLOOR, -0.16);
  const grow = (k: number): Rect => ({ x0: r.x0 - k, x1: r.x1 + k, y0: r.y0 - k, y1: r.y1 + k });
  patch(b, grow(0.05), 0.0025, line, 0.36);
  patch(b, r, 0.004, paper, 0.32);
  const [w, h] = [r.x1 - r.x0, r.y1 - r.y0];
  const X = (u: number) => r.x0 + u * w;
  const Y = (v: number) => r.y0 + v * h;
  const soft = tint(LIGHT_FLOOR, 0.02);
  // Avatar and title, a picture, a line of text and the button.
  disc(b, X(0.15), Y(0.17), 0.24, 0.0055, tint(TRIBE.fe, -0.12));
  const bar = (u0: number, u1: number, v: number, t: number, c: number) => {
    patch(
      b,
      { x0: X(u0), x1: X(u1), y0: Y(v) - t / 2, y1: Y(v) + t / 2 },
      0.0055,
      c,
      t / 2 - 0.001,
    );
  };
  bar(0.27, 0.72, 0.125, 0.15, line);
  bar(0.27, 0.55, 0.215, 0.1, soft);
  patch(b, { x0: X(0.08), x1: X(0.92), y0: Y(0.33), y1: Y(0.7) }, 0.0055, soft, 0.14);
  // The picture placeholder's mountains and sun.
  lay(
    b,
    shapeOf([
      [X(0.16), Y(0.66)],
      [X(0.38), Y(0.42)],
      [X(0.52), Y(0.57)],
      [X(0.62), Y(0.49)],
      [X(0.82), Y(0.66)],
    ]),
    0.007,
    line,
  );
  disc(b, X(0.76), Y(0.42), 0.12, 0.007, paper);
  bar(0.08, 0.5, 0.84, 0.12, line);
  bar(0.62, 0.92, 0.84, 0.34, BLUE);
  bar(0.69, 0.85, 0.84, 0.08, paper);
  return b.build();
}

/** The back end's answer: a terminal window set in the rubber, with a prompt nobody has answered. */
export function terminalFloorModel(r: Rect): Model {
  const b = new ModelBuilder();
  const edge = tint(DARK_FLOOR, 0.16);
  const pane = tint(DARK_FLOOR, -0.3);
  const grow = (k: number): Rect => ({ x0: r.x0 - k, x1: r.x1 + k, y0: r.y0 - k, y1: r.y1 + k });
  patch(b, grow(0.05), 0.0075, edge);
  patch(b, r, 0.009, pane);
  patch(b, { ...r, y1: r.y0 + 0.36 }, 0.0105, tint(DARK_FLOOR, 0.1));
  for (const k of [0, 1, 2])
    patch(
      b,
      { x0: r.x1 - 0.3 - k * 0.24, x1: r.x1 - 0.16 - k * 0.24, y0: r.y0 + 0.11, y1: r.y0 + 0.25 },
      0.012,
      tint(DARK_FLOOR, 0.3),
    );
  const green = tint(TRIBE.be, -0.28);
  const y = 0.0105;
  const [x0, y0] = [r.x0 + 0.45, r.y0 + 0.85];
  // > _
  stroke(
    b,
    [
      [x0, y0],
      [x0 + 0.42, y0 + 0.42],
      [x0, y0 + 0.84],
    ],
    0.15,
    y,
    green,
    true,
  );
  patch(b, { x0: x0 + 0.72, x1: x0 + 1.42, y0: y0 + 0.8, y1: y0 + 0.95 }, y, green);
  return b.build();
}

/** Faint circuit traces along the back end's walls: three tracks round the back corner, a pad at each end. */
export function tracesModel(room: Rect): Model {
  const b = new ModelBuilder();
  const c = new THREE.Color(DARK_FLOOR).lerp(new THREE.Color(TRIBE.be), 0.34).getHex();
  const [l, r, t] = [room.x0 - 0.5, room.x1 + 0.5, room.y0 - 0.5];
  for (let k = 0; k < 3; k++) {
    const d = 0.14 + k * 0.13;
    const cut = 0.55;
    const y1 = t + 3.4 - k * 0.45;
    const track: Pt[] = [
      [l + 0.3 + k * 0.5, t + d],
      [r - d - cut, t + d],
      [r - d, t + d + cut],
      [r - d, y1],
    ];
    stroke(b, track, 0.032, 0.0075, c);
    const first = track[0];
    if (first) disc(b, first[0], first[1], 0.055, 0.0075, c);
    disc(b, r - d, y1, 0.055, 0.0075, c);
    // Down the wall line by the door, and off at 45°.
    const left: Pt[] = [
      [l + d, t + 3.6 + k * 0.2],
      [l + d, t + 4.6],
      [l + d + 0.3, t + 4.9],
    ];
    stroke(b, left, 0.032, 0.0075, c);
    for (const p of [left[0], left[2]]) if (p) disc(b, p[0], p[1], 0.055, 0.0075, c);
  }
  return b.build();
}

/** The cable trench along the back end's outer wall: a sunk channel, its cables, a steel grate over it. */
export function trenchModel(r: Rect): Model {
  const b = new ModelBuilder();
  const steel = 0x59636e;
  patch(b, { x0: r.x0 - 0.04, x1: r.x1 + 0.04, y0: r.y0 - 0.04, y1: r.y1 + 0.04 }, 0.0075, steel);
  patch(b, r, 0.009, 0x1d2228);
  const w = r.x1 - r.x0;
  [0x3f7f4d, 0x4f6f8c, 0x3f7f4d].forEach((c, k) => {
    const x = r.x0 + w * (0.25 + k * 0.25);
    patch(b, { x0: x - 0.022, x1: x + 0.022, y0: r.y0, y1: r.y1 }, 0.0105, c);
  });
  for (let y = r.y0 + 0.1; y < r.y1 - 0.04; y += 0.16)
    patch(b, { x0: r.x0, x1: r.x1, y0: y - 0.025, y1: y + 0.025 }, 0.012, steel);
  return b.build();
}

/** How high the graph's paint lies: over the rugs and the dissolve. */
export const GRAPH_Y = 0.0145;

/** The git graph inlaid in the floor: a dark bed, the branch in its color, a ring per commit. */
export function gitGraphModel(graph: readonly Branch[]): Model {
  const b = new ModelBuilder();
  graph.forEach((branch, k) => {
    const w = branch.id === 'merged' ? MERGED_WIDTH : BRANCH_WIDTH;
    const c = BRANCH_COLOR[branch.id];
    const bed = branch.id === 'be' ? 0x222930 : 0x4a5a6c;
    const y = GRAPH_Y + k * 0.004;
    stroke(b, branch.points, w + 0.05, y, bed);
    stroke(b, branch.points, w, y + 0.0015, c);
    for (const [x, z] of branch.dots) {
      const r = w * 1.05;
      disc(b, x, z, r + 0.03, y + 0.0025, bed);
      disc(b, x, z, r, y + 0.0035, c);
      disc(b, x, z, r * 0.5, y + 0.0045, WHITE);
    }
  });
  return b.build();
}

// ---- The doors ----

/**
 * The way from a tower into the integration room, in world coordinates: a
 * plate across the opening in the tribe's own metal with its light line
 * along both edges, and a lit frame on the wall ends either side
 * (`hNorth`, `hSouth` high).
 */
export function doorModel(d: TwinDoor, hNorth: number, hSouth: number): Model {
  const b = new ModelBuilder();
  const fe = d.tribe === 'fe';
  const [z0, z1] = [d.y0 - 0.5, d.y1 + 0.5];
  const plate = fe ? 0x8a9baa : 0x454e58;
  patch(b, { x0: d.x - 0.46, x1: d.x + 0.46, y0: z0, y1: z1 }, 0.008, plate);
  for (let k = 0; k < 4; k++) {
    // Grip strips across the way through.
    const x = d.x - 0.24 + k * 0.16;
    patch(
      b,
      { x0: x - 0.02, x1: x + 0.02, y0: z0 + 0.12, y1: z1 - 0.12 },
      0.0095,
      tint(plate, -0.2),
    );
  }
  for (const s of [-1, 1])
    b.box(0.045, 0.006, z1 - z0, tint(TRIBE[d.tribe], -0.12), {
      at: [d.x + s * 0.44, 0.008, (z0 + z1) / 2],
    });
  // The jambs: a sleeve over each wall end, a light line up its middle.
  for (const [z, h, out] of [
    [z0, hNorth, 1],
    [z1, hSouth, -1],
  ] as const) {
    const sleeve = fe ? 0xf0f4f7 : DARK_LIP;
    b.box(
      1.08,
      h + 0.03,
      0.12,
      sleeve,
      { at: [d.x, (h + 0.03) / 2, z - out * 0.03] },
      fe ? 0.05 : 0.01,
    );
    b.box(1.0, 0.02, 0.05, LINE_GLOW[d.tribe], { at: [d.x, h + 0.035, z - out * 0.03] }, 0);
  }
  return b.build();
}

// ---- The peace table ----

/**
 * The table in the integration room: both tribes' halves pushed together
 * on the seam. The left end light mode's (white, rounded, a blue edge), the
 * right end dark mode's (black steel, a green edge).
 */
export function twinCounter(run: CounterRun): StationModel {
  const b = new ModelBuilder();
  const tribe: Tribe = run.plusEnd && !run.minusEnd ? 'be' : 'fe';
  const fe = tribe === 'fe';
  const h = STATION_HEIGHT;
  const x0 = run.minusEnd ? -0.47 : -0.5;
  const x1 = run.plusEnd ? 0.47 : 0.5;
  const w = x1 - x0;
  const cx = (x0 + x1) / 2;
  const body = fe ? 0xd3dce4 : 0x2c3239;
  b.box(w - 0.08, 0.06, 0.74, fe ? 0x6f7f8e : 0x1b1f24, { at: [cx, 0.03, 0] }, 0);
  b.box(w - 0.02, h - 0.13, 0.84, body, { at: [cx, 0.06 + (h - 0.13) / 2, 0] }, fe ? 0.05 : 0.008);
  b.box(w, 0.02, 0.9, TRIBE[tribe], { at: [cx, h - 0.065, 0] }, 0);
  b.box(w, 0.055, 0.92, TABLE_TOP[tribe], { at: [cx, h - 0.0275, 0] }, fe ? 0.025 : 0.006);
  if (fe) {
    // One wide drawer with a pill handle.
    b.box(w - 0.16, 0.012, 0.01, tint(body, -0.2), { at: [cx, 0.3, 0.422] }, 0);
    b.box(0.26, 0.035, 0.02, BLUE, { at: [cx, 0.37, 0.428] }, 0);
  } else
    for (const y of [0.14, 0.22, 0.3, 0.38])
      b.box(w - 0.2, 0.03, 0.008, 0x171b20, { at: [cx, y, 0.422] }, 0);
  return { base: b.build(), hero: null, heroAt: [0, 0] };
}

// ---- The front walls' tops ----

/** How high the inlays on the front walls stand over their caps. */
export const INLAY_H = 0.06;

/**
 * One long graphic along a front wall's cap, `l` long, centred at the
 * origin. Light mode: a slider, four fifths of the way up. Dark mode: a
 * row of vent slots.
 */
export function frontInlayModel(tribe: Tribe, l: number): Model {
  const b = new ModelBuilder();
  if (tribe === 'fe') {
    const track = (x0: number, x1: number, y: number, c: number) => {
      lay(b, rectShape({ x0, x1, y0: -0.09, y1: 0.09 }, 0.089), y, c, 0.015);
    };
    track(-l / 2, l / 2, 0, tint(LIGHT_CAP, -0.35));
    track(-l / 2, l * 0.28, 0.008, tint(BLUE, -0.1));
    b.cylinder(0.2, 0.21, INLAY_H, 0xb9c7d4, { at: [l * 0.28, INLAY_H / 2, 0] }, 32);
    return b.build();
  }
  const step = 0.3;
  const n = Math.floor(l / step);
  for (let k = 0; k < n; k++)
    b.box(0.13, 0.008, 0.46, SLOT, {
      at: [(k - (n - 1) / 2) * step, 0.004, 0],
      rot: [0, -0.35, 0],
    });
  return b.build();
}

/** The width of a word gap in the plan, in pixels. */
const PLAN_GAP = 2.5;

/**
 * The plan inlaid in a cap `l` long, its left end at the origin, read from
 * above: 1 BUILD IT > 2 ??? > 3 PROFIT in white, and the red arrow that
 * takes 3 straight back to 1.
 */
export function planCapModel(l: number): Model {
  const b = new ModelBuilder();
  const flat = framed(b, [0, 0.002, 0], [-Math.PI / 2, 0, 0]);
  const rows = [
    ['1', 'BUILD', 'IT', '>', '2', '???'],
    ['>', '3', 'PROFIT'],
  ];
  const width = (row: readonly string[]) =>
    row.reduce((n, word) => n + textWidth(word), 0) + (row.length - 1) * PLAN_GAP;
  const left = 0.42;
  const px = (l - left - 0.06) / Math.max(...rows.map(width));
  const py = 0.064;
  const rowY = [0.24, -0.15] as const;
  let end = left;
  rows.forEach((row, k) => {
    let x = left;
    for (const word of row) {
      const w = textWidth(word) * px;
      letters(flat, word, x + w / 2, rowY[k] ?? 0, 0, px, 0xf4f8fb, false, py);
      x += w + PLAN_GAP * px;
    }
    end = x;
  });
  // A darker bed under the words, so they read off the pale cap.
  patch(b, { x0: 0.04, x1: l, y0: -0.46, y1: 0.47 }, 0.0012, 0x465c73, 0.12);
  // Out behind PROFIT, back under it and up to the 1.
  const red = 0xe0503f;
  const back: Pt[] = [
    [end, 0.15],
    [end + 0.12, 0.15],
    [end + 0.12, 0.4],
    [0.17, 0.4],
    [0.17, -0.24],
    [0.26, -0.24],
  ];
  stroke(b, back, 0.055, 0.008, red);
  lay(
    b,
    shapeOf([
      [0.25, -0.36],
      [0.39, -0.24],
      [0.25, -0.12],
    ]),
    0.009,
    red,
  );
  return b.build();
}

// ---- The doors of the story ----

/**
 * The product team's request kiosk behind an inbox, outside the wall line:
 * a ticket machine with a lit slot facing the room (+z; turned by the
 * dressing), its back out over the campus.
 */
export function kioskModel(tribe: Tribe): Model {
  const b = new ModelBuilder();
  const fe = tribe === 'fe';
  const body = fe ? 0xdce4eb : 0x343b44;
  const round = fe ? 0.09 : 0.012;
  b.box(0.98, 0.98, 0.34, body, { at: [0, 0.49, -0.7] }, round);
  b.box(1.04, 0.06, 0.42, fe ? BLUE : DARK_LIP, { at: [0, 1.0, -0.68] }, fe ? 0.028 : 0.008);
  b.box(0.8, 0.3, 0.02, SCREEN_DARK, { at: [0, 0.77, -0.525] }, 0);
  const glow = LINE_GLOW[tribe];
  b.screen(0.7, 0.035, glow, { at: [0, 0.86, -0.512] });
  b.screen(0.46, 0.035, glow, { at: [-0.12, 0.78, -0.512] });
  b.screen(0.58, 0.035, glow, { at: [-0.06, 0.7, -0.512] });
  return b.build();
}

/** The kiosk signs' size, and how far out from the inbox's middle they hang. */
export const KIOSK_SIGN = { w: 1.2, h: 0.74, x: 1.48, y: 0.6, z: 0.56 } as const;

/**
 * The kiosk's sign, facing the camera: a deep light box on the kiosk's
 * outer side, below where the queue's ticket card floats, on an
 * arm. The same request in two languages, the same size.
 */
export function kioskSignModel(tribe: Tribe): Model {
  const b = new ModelBuilder();
  const fe = tribe === 'fe';
  const { w, h } = KIOSK_SIGN;
  b.box(w, h, 0.16, fe ? WHITE : DARK_LIP, { at: [0, 0, -0.08] }, fe ? 0.07 : 0.01);
  b.box(w - 0.07, h - 0.07, 0.02, fe ? BLUE : SCREEN_DARK, { at: [0, 0, 0.004] }, 0);
  b.box(w * 0.7, 0.07, 0.08, fe ? 0x6f7f8e : SLOT, { at: [0, -h / 2 - 0.035, -0.08] }, 0);
  // The arm that holds it, back to the kiosk.
  b.box(0.7, 0.08, 0.06, fe ? 0x6f7f8e : DARK_LIP, {
    at: [(fe ? 1 : -1) * (w / 2 + 0.2), -0.1, -0.12],
  });
  const color = fe ? 0xf4f8fb : tint(TRIBE.be, -0.3);
  const word = fe ? 'POP' : 'SCALE';
  letters(b, 'MAKE IT', 0, 0.19, 0.022, 0.037, color, !fe);
  letters(b, word, 0, -0.13, 0.022, 0.056, color, !fe, 0.066);
  return b.build();
}

/** How high the release gate's posts stand: under the 0.6 anything on the front may reach. */
export const GATE_H = 0.56;

/**
 * The release gate to `main`, on the front wall round `span` ship hatches
 * (its middle at the origin, the way out +z): a violet-lit post either
 * side and a violet sill across the way out (the gangway to `main` beyond is
 * the World track's).
 */
export function gateModel(span: number): Model {
  const b = new ModelBuilder();
  const half = span / 2;
  const steel = 0x3b3551;
  for (const s of [-1, 1]) {
    const x = s * (half + 0.17);
    b.box(0.3, GATE_H, 0.98, steel, { at: [x, GATE_H / 2, 0] }, 0.03);
    b.box(0.34, 0.05, 1.02, TRIBE.merged, { at: [x, GATE_H - 0.045, 0] }, 0.015);
    b.box(0.12, 0.012, 0.8, VIOLET_GLOW, { at: [x, GATE_H - 0.018, 0] }, 0);
    b.screen(0.05, GATE_H - 0.18, VIOLET_GLOW, { at: [x, (GATE_H - 0.1) / 2, 0.492] });
  }
  b.box(span + 0.7, 0.05, 0.1, TRIBE.merged, { at: [0, -0.01, 0.54] }, 0.012);
  return b.build();
}

// ---- What hangs on the faces ----

const FACE = 0.5;
const H = WALL_HEIGHT;

/** The framed pieces' own plates; `half` is how far each may reach either side. */
export const TWIN_ART_MODELS: Readonly<Record<TwinArt, (half: number) => Model>> = {
  pixels: (half) => {
    const b = new ModelBuilder();
    letters(b, 'PIXELS', 0, 0.66, FACE + 0.012, (half * 2 - 0.1) / textWidth('PIXELS'), BLUE);
    return b.build();
  },
  // Hung a touch crooked, the spirit level on top still trying.
  matter: (half) => {
    const b = new ModelBuilder();
    const f = framed(b, [0, 0.62, FACE + 0.012], [0, 0, -0.045]);
    const px = (half * 2 - 0.14) / textWidth('MATTER');
    letters(f, 'MATTER', 0, 0, 0, px, BLUE);
    f.box(0.7, 0.07, 0.03, 0xd9a92c, { at: [0.1, px * 2.5 + 0.075, 0.01] }, 0.01);
    f.box(0.16, 0.045, 0.01, 0xcff0a0, { at: [0.1, px * 2.5 + 0.075, 0.03] }, 0);
    f.box(0.03, 0.03, 0.006, 0x4f7a2a, { at: [0.06, px * 2.5 + 0.075, 0.036] }, 0);
    return b.build();
  },
  worksOn: (half) => darkSlogan('WORKS ON', half),
  theApi: (half) => darkSlogan('THE API', half),
  trash: (half) => {
    const b = new ModelBuilder();
    b.box(half * 1.7, 0.26, 0.03, WHITE, { at: [0, 0.86, FACE + 0.02] }, 0);
    letters(b, 'TRASH', 0, 0.86, FACE + 0.04, 0.032, INK);
    return b.build();
  },
  devNull: (half) => {
    const b = new ModelBuilder();
    b.box(half * 2, 0.24, 0.03, SCREEN_DARK, { at: [0, 0.86, FACE + 0.02] }, 0);
    letters(b, '/dev/null', 0, 0.86, FACE + 0.038, 0.0245, tint(TRIBE.be, -0.5), true);
    return b.build();
  },
  rack: rackFace,
};

function darkSlogan(text: string, half: number): Model {
  const b = new ModelBuilder();
  const px = Math.min(0.075, (half * 2 - 0.1) / textWidth(text));
  // A blank steel plate, so the slots don't run through the letters.
  b.box(half * 2, px * 5 + 0.16, 0.02, 0x262b32, { at: [0, 0.64, FACE + 0.01] }, 0);
  letters(b, text, 0, 0.64, FACE + 0.024, px, tint(TRIBE.be, -0.45), true);
  return b.build();
}

/** The LEDs on the rack in the wall: rows of units, the lights in a steady pattern. */
function rackFace(half: number): Model {
  const b = new ModelBuilder();
  const w = half * 2 - 0.12;
  b.box(w, H - 0.3, 0.05, 0x181c21, { at: [0, 0.13 + (H - 0.3) / 2, FACE + 0.02] }, 0);
  for (let r = 0; r < 6; r++) {
    const y = 0.21 + r * 0.135;
    b.box(w - 0.08, 0.1, 0.03, 0x363e48, { at: [0, y, FACE + 0.04] }, 0);
    for (let k = 0; k < 5; k++) {
      if ((r * 3 + k * 2) % 5 === 0) continue;
      const c = (r + k) % 6 === 0 ? 0x8a5a10 : LINE_GLOW.be;
      b.screen(0.045, 0.03, c, { at: [-w / 2 + 0.12 + k * 0.075, y, FACE + 0.057] });
    }
    b.box(0.26, 0.03, 0.01, 0x181c21, { at: [w / 2 - 0.2, y, FACE + 0.056] }, 0);
  }
  return b.build();
}

/** How many triangles a model has, for the tests. */
export const triangles = (m: Model): number =>
  [m.body, m.glow, m.glass].reduce(
    (n, g) => n + (g?.hasAttribute('position') ? g.getAttribute('position').count / 3 : 0),
    0,
  );
