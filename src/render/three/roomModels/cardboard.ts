import * as THREE from 'three';
import { type Model, ModelBuilder, type Place, tint } from '../kit';
import { FRONT_WALL_HEIGHT, SLAB_DEPTH, STATION_HEIGHT, WALL_HEIGHT } from '../layout';
import {
  type Pt as InkPt,
  arc,
  corrugated,
  cutout,
  ink,
  tape,
  write,
  writtenWidth,
} from '../prototype/craft';
import { CRAFT } from '../prototype/levels';
import type { CounterRun } from '../rooms/counterRun';
import type {
  BoardRun,
  CapSpan,
  CardboardRoom,
  Corner,
  Pt,
  Rect,
  WallDrawing,
} from '../rooms/cardboardRoom';
import type { StationModel } from '../stationModels';
import { contour } from './twinTowers';

/**
 * The models of the cardboard office, 5-2 Design Sprint
 * (`docs/plan/design-sprint-environment.md`): flats of corrugated board, a
 * cutting mat, a sheet of drawing paper, and the marker drawings on them.
 * The large pieces are built in world coordinates, tile (x, y) at x and z.
 */

// ---- Laying things flat ----

const LYING: [number, number, number] = [-Math.PI / 2, 0, 0];
/** Flat on the floor in map coordinates: draw with `m(x, y)`. */
const floorAt = (h: number): Place => ({ at: [0, h, 0], rot: LYING });
const m = (x: number, y: number): InkPt => [x, -y];

const shapeOf = (pts: readonly InkPt[]) =>
  new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));

/** A flat of poster paint: a filled shape facing +z, just under the ink. */
function fill(
  b: ModelBuilder,
  pts: readonly InkPt[],
  color: number,
  place: Place,
  lift = 0.002,
): void {
  b.add(new THREE.ShapeGeometry(shapeOf(pts)).translate(0, 0, lift), color, place);
}

const box4 = (x0: number, y0: number, x1: number, y1: number): InkPt[] => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];

/** A ribbon along `pts`, `w` wide, facing +z: much lighter than pen strokes, for long smooth lines. */
function ribbon(
  b: ModelBuilder,
  pts: readonly InkPt[],
  w: number,
  color: number,
  place: Place,
): void {
  const left: InkPt[] = [];
  const right: InkPt[] = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)] ?? p;
    const c = pts[Math.min(pts.length - 1, i + 1)] ?? p;
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
    const [nx, ny] = [(-(c[1] - a[1]) / l) * (w / 2), ((c[0] - a[0]) / l) * (w / 2)];
    left.push([p[0] + nx, p[1] + ny]);
    right.push([p[0] - nx, p[1] - ny]);
  });
  const pos: number[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [l0, l1, r0, r1] = [left[i], left[i + 1], right[i], right[i + 1]];
    if (!l0 || !l1 || !r0 || !r1) continue;
    pos.push(...r0, 0, ...r1, 0, ...l1, 0, ...r0, 0, ...l1, 0, ...l0, 0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute(
    'normal',
    new THREE.Float32BufferAttribute(
      pos.map((_, i) => (i % 3 === 2 ? 1 : 0)),
      3,
    ),
  );
  b.add(g, color, place);
}

// ---- Floors ----

/** The mat's plain color under everything; what is printed on it is one piece on top. */
export function matTileModel(): Model {
  return new ModelBuilder().box(1, 0.012, 1, CRAFT.mat, { at: [0, -0.006, 0] }, 0).build();
}

const GRID = tint(CRAFT.matLine, -0.34);
const TILE_LINE = tint(CRAFT.matLine, -0.12);
/** How many fine squares go in a tile. */
const FINE = 4;
/** How far inside the mat's edge its two border lines run. */
const BORDER = [0.09, 0.17] as const;

/** Whether (x, y) lies on one of `tiles`. */
const over = (tiles: ReadonlySet<string>, x: number, y: number) =>
  tiles.has(`${Math.round(x)},${Math.round(y)}`);

/** The longest stretches of tiles in one direction, as [line, from, to] in tile edges. */
function lines(
  room: CardboardRoom,
  across: boolean,
  at: readonly number[],
): [number, number, number][] {
  const set = new Set(room.matTiles.map((t) => `${t.x},${t.y}`));
  const out: [number, number, number][] = [];
  let far = 0;
  for (const t of room.matTiles) far = Math.max(far, t.x, t.y);
  for (const p of at) {
    let from: number | null = null;
    for (let k = 0; k <= far + 1; k++) {
      const inside = [-0.01, 0.01].every((e) =>
        across ? over(set, k, p + e) : over(set, p + e, k),
      );
      if (inside && from === null) from = k - 0.5;
      if (!inside && from !== null) {
        out.push([p, from, k - 0.5]);
        from = null;
      }
    }
  }
  return out;
}

/** The cutting mat's print: a fine grid, a line every tile, a double border, numbers and guide lines. */
export function matPrintModel(room: CardboardRoom): Model {
  const b = new ModelBuilder();
  let [x1, y1] = [0, 0];
  for (const t of room.matTiles) [x1, y1] = [Math.max(x1, t.x + 1), Math.max(y1, t.y + 1)];
  const steps = (n: number, strong: boolean) =>
    Array.from({ length: n * FINE + 1 }, (_, i) => i)
      .filter((i) => (i % FINE === 0) === strong)
      .map((i) => i / FINE - 0.5);
  const edge = BORDER[1];
  for (const strong of [false, true]) {
    const [w, color, h] = strong ? [0.03, TILE_LINE, 0.0035] : [0.014, GRID, 0.002];
    for (const [y, a, c] of lines(room, true, steps(y1, strong)))
      ribbon(b, [m(a + edge, y), m(c - edge, y)], w, color, floorAt(h));
    for (const [x, a, c] of lines(room, false, steps(x1, strong)))
      ribbon(b, [m(x, a + edge), m(x, c - edge)], w, color, floorAt(h));
  }
  const bright = tint(CRAFT.matLine, 0.12);
  BORDER.forEach((inset, i) => {
    for (const loop of room.mat) {
      const pts = contour(loop, -inset, 0).map(([x, y]) => m(x, y));
      ink(b, pts, floorAt(0.001), {
        width: i === 0 ? 0.045 : 0.022,
        color: bright,
        shake: 0,
        closed: true,
      });
    }
  });
  const hall = room.spans?.hall;
  if (!hall) return b.build();
  const set = new Set(room.matTiles.map((t) => `${t.x},${t.y}`));
  for (const { n, x, y } of room.numbers) {
    // On a plate of plain mat, so the grid doesn't run through it.
    const text = `${n}`;
    const w = writtenWidth(text, 0.24) + 0.12;
    fill(b, box4(x - w / 2, -y - 0.16, x + w / 2, -y + 0.16), CRAFT.mat, floorAt(0.0032));
    write(b, text, { at: [x, 0.003, y + 0.12], rot: LYING }, { size: 0.24, color: bright });
  }
  // The guide lines and their arc, from the hall's near left corner.
  const [cx, cy] = [hall.left + 0.5 + edge, y1 - 0.5 - edge];
  const reach = (deg: number, r0: number) => {
    const a = (deg / 180) * Math.PI;
    let r = r0;
    while (over(set, cx + Math.cos(a) * (r + 0.2), cy - Math.sin(a) * (r + 0.2))) r += 0.05;
    ribbon(
      b,
      [m(cx, cy), m(cx + Math.cos(a) * r, cy - Math.sin(a) * r)],
      0.03,
      TILE_LINE,
      floorAt(0.004),
    );
  };
  reach(45, 1);
  reach(60, 1);
  for (const [r, w] of [
    [1.5, 0.03],
    [1.62, 0.016],
  ] as const)
    ribbon(
      b,
      arc(0, 0, r, r, 0, Math.PI / 2).map(([x, y]) => m(cx + x, cy - y)),
      w,
      TILE_LINE,
      floorAt(0.004),
    );
  return b.build();
}

/** How far the drawing paper stays inside the studio's walls, so the mat shows round it. */
const MARGIN = { side: 0.13, back: 0.1, front: 0.27 };
/** The curled corner's size. */
const CURL = 0.55;
/** The sheet lies in full light, so its paint is well under `CRAFT.paper`: pale, but the whiteboards win. */
const SHEET_PAPER = 0x93928d;
const PLAN_INK = 0x4a4266;
const PLAN_VIOLET = 0x6a48c8;

/** The sheet's rectangle in the studio. */
export function sheetRect(studio: Rect): Rect {
  return {
    x0: studio.x0 + MARGIN.side,
    x1: studio.x1 - MARGIN.side,
    y0: studio.y0 + MARGIN.back,
    y1: studio.y1 - MARGIN.front,
  };
}

/** The studio's floor: one sheet of drawing paper with this very office drawn on it, taped down, one corner curling up. */
export function paperModel(room: CardboardRoom, map: { width: number; height: number }): Model {
  const b = new ModelBuilder();
  const { spans } = room;
  if (!spans) return b.build();
  const s = sheetRect(spans.studio);
  const under = (g: number, h: number, color: number) => {
    fill(
      b,
      [
        m(s.x0 - g, s.y0 - g),
        m(s.x1 + g, s.y0 - g),
        m(s.x1 + g, s.y1 - CURL + g),
        m(s.x1 - CURL + g, s.y1 + g),
        m(s.x0 - g, s.y1 + g),
      ],
      color,
      floorAt(h),
      0,
    );
  };
  under(0.035, 0.0045, tint(CRAFT.mat, -0.45));
  under(0, 0.006, SHEET_PAPER);
  // The curl: the corner rolled back over the sheet, its pale back showing.
  const roll: THREE.BufferGeometry = new THREE.CylinderGeometry(
    0.03,
    0.085,
    CURL * 1.42,
    12,
    1,
    true,
  );
  const mid: Pt = [s.x1 - CURL / 2 - 0.05, s.y1 - CURL / 2 - 0.05];
  roll.rotateZ(Math.PI / 2).rotateY(Math.PI / 4);
  b.add(roll, tint(SHEET_PAPER, 0.18), { at: [mid[0], 0.07, mid[1]] });
  // Tape over the other corners.
  for (const [x, y, turn] of [
    [s.x0 + 0.1, s.y0 + 0.1, 1],
    [s.x1 - 0.1, s.y0 + 0.1, -1],
    [s.x0 + 0.1, s.y1 - 0.1, -1],
  ] as const)
    tape(
      b,
      0.46,
      0.17,
      { at: [x, 0.004, y], rot: [-Math.PI / 2, 0, (turn * Math.PI) / 4] },
      tint(CRAFT.tape, -0.12),
    );

  // The plan: this very office to scale. Its outline, the studio's front wall and its door.
  const [w, h] = [s.x1 - s.x0, s.y1 - s.y0];
  const k = Math.min((w - 0.5) / map.width, (h - 1.2) / map.height);
  const [ox, oy] = [(s.x0 + s.x1) / 2 - ((map.width - 1) / 2) * k, s.y0 + 0.72 + 0.5 * k];
  const at = (x: number, y: number): InkPt => m(ox + x * k, oy + y * k);
  const pen = (pts: readonly InkPt[], closed = false, color = PLAN_INK, width = 0.07) =>
    ink(b, pts, floorAt(0.004), { width, closed, color, shake: 0.006 });
  for (const loop of room.office)
    pen(
      loop.map((c) => at(...c.at)),
      true,
    );
  const { door, studio, nook, hall } = spans;
  const front = door.y + 0.5;
  // The doorway drawn a little wide, its leaf open into the studio and the arc it swings.
  const [d0, d1] = [door.x - 0.6, door.x + 0.9];
  pen([at(-0.5, front), at(d0, front)]);
  pen([at(d1, front), at(nook.x0, front)]);
  const r = (d1 - d0) * k;
  const hinge = at(d0, front);
  pen([hinge, [hinge[0], hinge[1] + r]], false, PLAN_VIOLET, 0.06);
  pen(arc(hinge[0], hinge[1], r, r, 0, Math.PI / 2), false, PLAN_VIOLET, 0.045);
  // The belt: an arrow from the studio into the hall.
  const beltY = nook.y0 - 0.5;
  const [b0, b1] = [at(studio.x1 - 1.2, beltY), at(hall.left + 1.6, beltY)];
  pen([b0, b1], false, PLAN_VIOLET, 0.06);
  pen([[b1[0] - 0.15, b1[1] + 0.13], b1, [b1[0] - 0.15, b1[1] - 0.13]], false, PLAN_VIOLET, 0.06);
  // One dimension, along the back.
  const [left, right] = [at(-0.5, -0.5), at(map.width - 0.5, -0.5)];
  const up = left[1] + 0.33;
  pen(
    [
      [left[0], up],
      [right[0], up],
    ],
    false,
    PLAN_INK,
    0.045,
  );
  for (const [x, dir] of [
    [left[0], 1],
    [right[0], -1],
  ] as const) {
    pen(
      [
        [x + 0.17 * dir, up + 0.1],
        [x, up],
        [x + 0.17 * dir, up - 0.1],
      ],
      false,
      PLAN_INK,
      0.05,
    );
    pen(
      [
        [x, up + 0.16],
        [x, up - 0.16],
      ],
      false,
      PLAN_INK,
      0.045,
    );
  }
  return b.build();
}

// ---- Walls ----

/** A layer of a flat: its outline pushed out by `out`, from `y0` to `y1`. */
function layer(
  b: ModelBuilder,
  loops: readonly (readonly Corner[])[],
  out: number,
  y0: number,
  y1: number,
  color: number,
): void {
  for (const loop of loops) {
    const pts = contour(loop, out, 0.07).map(([x, y]) => m(x, y));
    const g = new THREE.ExtrudeGeometry(shapeOf(pts), { depth: y1 - y0, bevelEnabled: false });
    b.add(g, color, { at: [0, y0, 0], rot: LYING });
  }
}

/** The caps: the board's two liners, the dark between them and the flute. A step darker than the faces. */
const CAP = 0x967453;
const CAP_GAP = 0x4b3321;
const FLUTE = 0xa3815f;
/** A closed sheet on the front walls, to write on. */
const SHEET = 0x85684d;
/** The faces: `CRAFT.kraft`, a little greyer beside the orange pipelines and red bug stations. */
const BOARD = 0xb38d67;
/** How deep the liners are on a cap, and about how long one wave is. */
const LINER = 0.12;
const WAVE = 0.52;

/** The path with its corners rounded, in small even steps, each with its direction. */
function smooth(path: readonly Pt[], r = 0.4): { p: Pt; d: Pt }[] {
  const pts: Pt[] = [];
  path.forEach((p, i) => {
    const [a, c] = [path[i - 1], path[i + 1]];
    if (!a || !c) {
      pts.push(p);
      return;
    }
    const u: Pt = [Math.sign(p[0] - a[0]), Math.sign(p[1] - a[1])];
    const v: Pt = [Math.sign(c[0] - p[0]), Math.sign(c[1] - p[1])];
    if (u[0] === v[0] && u[1] === v[1]) return;
    for (let k = 0; k <= 8; k++) {
      const t = (k / 8) * (Math.PI / 2);
      const [s, q] = [r * (1 - Math.sin(t)), r * (1 - Math.cos(t))];
      pts.push([p[0] - u[0] * s + v[0] * q, p[1] - u[1] * s + v[1] * q]);
    }
  });
  const out: { p: Pt; d: Pt }[] = [];
  const step = 0.04;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, c] = [pts[i], pts[i + 1]];
    if (!a || !c) continue;
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (l < 1e-6) continue;
    const d: Pt = [(c[0] - a[0]) / l, (c[1] - a[1]) / l];
    const n = Math.max(1, Math.round(l / step));
    for (let k = 0; k < n; k++)
      out.push({ p: [a[0] + (c[0] - a[0]) * (k / n), a[1] + (c[1] - a[1]) * (k / n)], d });
    if (i + 2 === pts.length) out.push({ p: c, d });
  }
  return out;
}

/** The board's cut edge as a cap: the dark gap, and the wave running round the corners between the liners. */
function cutEdge(b: ModelBuilder, path: readonly Pt[], h: number): void {
  const way = smooth(path);
  const along = [0];
  way.forEach(({ p }, i) => {
    const q = way[i + 1]?.p;
    if (q) along.push((along[i] ?? 0) + Math.hypot(q[0] - p[0], q[1] - p[1]));
  });
  const total = along[along.length - 1] ?? 1;
  const waves = Math.max(1, Math.round(total / WAVE));
  const half = 0.5 - LINER;
  ribbon(
    b,
    way.map(({ p }) => m(...p)),
    half * 2,
    CAP_GAP,
    floorAt(h + 0.003),
  );
  const flute = 0.085;
  const amp = half - flute * 0.35;
  ribbon(
    b,
    way.map(({ p, d }, i) => {
      const off = Math.cos(((along[i] ?? 0) / total) * waves * Math.PI * 2) * amp;
      return m(p[0] - d[1] * off, p[1] + d[0] * off);
    }),
    flute,
    FLUTE,
    floorAt(h + 0.006),
  );
}

const TAPE = tint(CRAFT.tape, -0.22);

/** How far apart the flutes show through a closed sheet. */
const BAND = 0.125;

/** The flutes pressing through a closed sheet: broad bands across it, only just there. */
function fluted(b: ModelBuilder, run: BoardRun, h: number): void {
  const color = tint(SHEET, -0.08);
  for (const t of run.tiles)
    for (let k = 0; k < 1 / BAND; k++) {
      const x = t.x - 0.5 + (k + 0.5) * BAND;
      ribbon(b, [m(x, t.y - 0.5), m(x, t.y + 0.5)], BAND / 2, color, floorAt(h + 0.001));
    }
}

/** Where the flat turns to its last tile a crease runs across it, and its far corner is torn: the wave shows. */
function worn(b: ModelBuilder, run: BoardRun, h: number): void {
  const upright = (path: readonly Pt[]) => path.length > 3 && path[1]?.[0] === path[2]?.[0];
  const path = upright(run.path) ? run.path : [...run.path].reverse();
  const [end, last, before] = path;
  if (!end || !last || !before || last[0] !== before[0]) return;
  const back = Math.sign(end[1] - last[1]);
  const fold = last[1] - back * 0.5;
  const side = Math.sign(last[0] - (path[path.length - 1]?.[0] ?? 0)) || 1;
  ink(b, [m(last[0] - 0.49, fold), m(last[0] + 0.49, fold)], floorAt(h), {
    width: 0.035,
    color: tint(SHEET, -0.4),
  });
  const c: Pt = [last[0] + side * 0.49, end[1] - back * 0.01];
  const leg = 0.72;
  const [p, q]: [Pt, Pt] = [
    [c[0] - side * leg, c[1]],
    [c[0], c[1] - back * leg],
  ];
  // Along the tear, `out` toward the corner.
  const l = leg * Math.SQRT2;
  const across = (t: number, out: number): InkPt =>
    m(
      p[0] + (q[0] - p[0]) * t + side * out * Math.SQRT1_2,
      p[1] + (q[1] - p[1]) * t + back * out * Math.SQRT1_2,
    );
  const jag = [0, -0.05, 0.03, -0.06, 0.01, -0.05, 0.02, -0.03, 0];
  const tear = (by: number) => jag.map((j, i) => across(i / (jag.length - 1), j - by));
  const patch = (by: number, color: number, lift: number) => {
    const pts = [...tear(by), m(...c)];
    fill(b, side * back < 0 ? pts : pts.reverse(), color, floorAt(h), lift);
  };
  // The torn liner's pale rim, then the dark inside.
  patch(0.05, tint(CRAFT.kraftLight, -0.1), 0.003);
  patch(0, CAP_GAP, 0.005);
  const steps = 60;
  ribbon(
    b,
    Array.from({ length: steps + 1 }, (_, i) => {
      const t = 0.12 + (i / steps) * 0.76;
      const deep = Math.min(t, 1 - t) * l;
      return across(t, deep * (0.5 - Math.cos((i / steps) * 4 * Math.PI * 2) * 0.4));
    }),
    0.06,
    FLUTE,
    floorAt(h + 0.007),
  );
}

/** One flat of board. */
export function boardRunModel(run: BoardRun): Model {
  const b = new ModelBuilder();
  const h = run.low ? FRONT_WALL_HEIGHT : WALL_HEIGHT;
  // A dark line where it stands on the floor, kraft up to the cap.
  layer(b, run.loops, 0.003, 0, 0.03, CRAFT.kraftDark);
  layer(b, run.loops, 0, 0.03, h - 0.03, BOARD);
  layer(b, run.loops, 0.006, h - 0.03, h, run.front ? SHEET : CAP);
  if (run.front) {
    fluted(b, run, h);
    worn(b, run, h);
  } else cutEdge(b, run.path, h);
  // Tape where two boards meet: over the corners' mitres.
  const p = run.path;
  const front = Math.max(...p.map(([, y]) => y));
  p.forEach((c, i) => {
    const [a, d] = [p[i - 1], p[i + 1]];
    if (!a || !d || a[0] === d[0] || a[1] === d[1]) return;
    // The front row's caps are written on.
    if (run.front && c[1] === front) return;
    const turn = Math.sign((c[0] - a[0] + d[0] - c[0]) * (c[1] - a[1] + d[1] - c[1])) || 1;
    // Across the corner, along the mitre's joint.
    const [ix, iy] = [a[0] + d[0] - 2 * c[0], a[1] + d[1] - 2 * c[1]];
    const l = Math.hypot(ix, iy) || 1;
    if (run.front)
      tape(
        b,
        1.12,
        0.2,
        { at: [c[0], h + 0.002, c[1]], rot: [-Math.PI / 2, 0, Math.atan2(-iy / l, ix / l)] },
        TAPE,
      );
    else
      tape(
        b,
        0.5,
        0.2,
        {
          at: [c[0] - (ix / l) * 0.5, h + 0.003, c[1] - (iy / l) * 0.5],
          rot: [-Math.PI / 2, 0, (turn * Math.PI) / 4],
        },
        TAPE,
      );
  });
  return b.build();
}

/** The layers of giant board the slab is a stack of, and how long a wave is. */
const PLY = 0.325;
const PLY_WAVE = 1 / 3;

/** The slab's front faces: giant corrugated board seen from its cut side, up to the low walls' tops. */
export function slabEdgeModel(edges: CardboardRoom['edges']): Model {
  const b = new ModelBuilder();
  for (const e of edges) {
    const top = e.low ? FRONT_WALL_HEIGHT - 0.004 : -0.014;
    const plies = Math.round((top + SLAB_DEPTH) / PLY);
    const h = (top + SLAB_DEPTH) / plies;
    for (let i = 0; i < plies; i++)
      corrugated(
        b,
        e.x1 - e.x0,
        h,
        { at: [(e.x0 + e.x1) / 2, top - h * (i + 0.5), e.y + 0.006] },
        { wave: PLY_WAVE, gap: 0x4b3321, flute: 0xc09566, liner: 0xc99f6f },
      );
  }
  return b.build();
}

/** The slab under a tile: plain board, its front the big cut edge above. */
export function slabTileModel(): Model {
  return new ModelBuilder()
    .box(1.002, SLAB_DEPTH, 1.002, CRAFT.kraftDark, { at: [0, -SLAB_DEPTH / 2 - 0.013, 0] }, 0)
    .build();
}

// ---- Drawn on the walls ----

const PEN = 0.05;

/** A drawing on a wall's face: the middle of its foot at the origin, facing +z. */
export function drawingModel(d: WallDrawing): Model {
  const b = new ModelBuilder();
  const on: Place = {};
  const up: Place = { at: [0, 0, 0.003] };
  const line = (pts: readonly InkPt[], width = PEN, closed = false, color: number = CRAFT.ink) =>
    ink(b, pts, up, { width, closed, color });
  const block = (r: readonly [number, number, number, number], color: number, width = PEN) => {
    fill(b, box4(...r), color, on);
    line(box4(...r), width, true);
  };
  switch (d.kind) {
    case 'window': {
      const [w, y0, y1] = [0.78, 0.2, 1.02];
      fill(b, box4(-w, y0, w, y1), CRAFT.sky, on);
      fill(
        b,
        [
          [-w, y0],
          [w, y0],
          [w, 0.5],
          [0.5, 0.62],
          [0.15, 0.5],
          [-0.3, 0.42],
          [-w, 0.56],
        ],
        CRAFT.grass,
        on,
        0.003,
      );
      fill(b, arc(-0.42, 0.8, 0.12).slice(0, -1), CRAFT.sun, on, 0.003);
      line(
        [
          [-w, 0.56],
          [-0.3, 0.42],
          [0.15, 0.5],
          [0.5, 0.62],
          [w, 0.5],
        ],
        0.03,
      );
      line(box4(-w, y0, w, y1), 0.06, true);
      line(
        [
          [0, y0],
          [0, y1],
        ],
        PEN,
      );
      line(
        [
          [-w, 0.66],
          [w, 0.66],
        ],
        0.04,
      );
      line(
        [
          [-w - 0.1, y0 - 0.06],
          [w + 0.1, y0 - 0.06],
        ],
        0.07,
      );
      break;
    }
    case 'shelf': {
      const [w, y1] = [0.66, 1.02];
      block([-w, 0.06, w, y1], CRAFT.kraftLight, 0.055);
      const paints = [CRAFT.leaf, 0x5f8d92, CRAFT.sun, CRAFT.grass, 0x7a62bd];
      for (const [row, y] of [0.56, 0.1].entries()) {
        let x = -w + 0.08;
        for (let i = 0; x < w - 0.2; i++) {
          const bw = 0.13 + ((i * 7 + row * 3) % 4) * 0.022;
          if ((i + row * 2) % 5 !== 3)
            block(
              [x, y, x + bw, y + 0.27 + ((i * 5 + row) % 3) * 0.045],
              paints[(i + row * 2) % 5] ?? CRAFT.sun,
              0.028,
            );
          x += bw;
        }
      }
      line(
        [
          [-w, 0.54],
          [w, 0.54],
        ],
        PEN,
      );
      break;
    }
    case 'rack': {
      for (const cx of [-0.42, 0.42]) {
        block([cx - 0.36, 0.05, cx + 0.36, 1.03], 0x6d6690, 0.055);
        for (let i = 0; i < 4; i++) {
          const y = 0.14 + i * 0.22;
          line(
            [
              [cx - 0.27, y],
              [cx + 0.27, y],
              [cx + 0.27, y + 0.13],
              [cx - 0.27, y + 0.13],
            ],
            0.03,
            true,
          );
          fill(
            b,
            arc(cx + 0.17, y + 0.065, 0.034).slice(0, -1),
            (i + (cx > 0 ? 1 : 0)) % 3 === 0 ? CRAFT.sun : 0x9cc47e,
            up,
            0.004,
          );
          line(
            [
              [cx - 0.19, y + 0.065],
              [cx + 0.05, y + 0.065],
            ],
            0.03,
          );
        }
      }
      break;
    }
    case 'clock': {
      const [y, r] = [0.6, 0.4];
      fill(b, arc(0, y, r).slice(0, -1), 0xc9c1ae, on);
      line(arc(0, y, r), 0.065);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const q = i % 3 === 0 ? 0.26 : 0.3;
        line(
          [
            [Math.sin(a) * q, y + Math.cos(a) * q],
            [Math.sin(a) * 0.33, y + Math.cos(a) * 0.33],
          ],
          0.03,
        );
      }
      // Ten to five, for ever.
      const hand = (turn: number, l: number, width: number) => {
        const a = turn * Math.PI * 2;
        line(
          [
            [0, y],
            [Math.sin(a) * l, y + Math.cos(a) * l],
          ],
          width,
        );
      };
      hand((4 + 50 / 60) / 12, 0.18, 0.06);
      hand(50 / 60, 0.27, 0.045);
      break;
    }
    case 'door': {
      block([-0.31, 0.02, 0.31, 1.05], 0x7fa09a, 0.06);
      line(box4(-0.2, 0.62, 0.2, 0.93), 0.032, true);
      line(box4(-0.2, 0.12, 0.12, 0.42), 0.032, true);
      fill(b, arc(0.2, 0.52, 0.055).slice(0, -1), CRAFT.sun, on, 0.005);
      line(arc(0.2, 0.52, 0.055), 0.03);
      fill(b, arc(0.21, 0.36, 0.035).slice(0, -1), CRAFT.ink, up, 0.004);
      line(
        [
          [0.21, 0.35],
          [0.21, 0.26],
        ],
        0.04,
      );
      break;
    }
    case 'extinguisher': {
      const red = 0xa4473a;
      fill(
        b,
        [
          [-0.17, 0.1],
          [0.17, 0.1],
          [0.17, 0.66],
          [0.1, 0.76],
          [-0.1, 0.76],
          [-0.17, 0.66],
        ],
        red,
        on,
      );
      line(
        [
          [-0.17, 0.1],
          [0.17, 0.1],
          [0.17, 0.66],
          [0.1, 0.76],
          [-0.1, 0.76],
          [-0.17, 0.66],
        ],
        PEN,
        true,
      );
      block([-0.17, 0.34, 0.17, 0.5], CRAFT.kraftLight, 0.03);
      line(
        [
          [0, 0.76],
          [0, 0.88],
          [0.18, 0.95],
        ],
        PEN,
      );
      line(
        [
          [0, 0.88],
          [0.18, 0.84],
        ],
        PEN,
      );
      line(
        [
          [-0.02, 0.86],
          [-0.2, 0.86],
          [-0.3, 0.7],
          [-0.3, 0.36],
          [-0.34, 0.26],
        ],
        PEN,
      );
      break;
    }
    case 'hoop': {
      block([-0.38, 0.42, 0.38, 1.02], CRAFT.kraftLight, 0.05);
      line(box4(-0.15, 0.58, 0.15, 0.84), 0.035, true);
      line(arc(0, 0.48, 0.21, 0.06), PEN, false, 0xa4473a);
      for (const x of [-0.19, -0.06, 0.06, 0.19])
        line(
          [
            [x, 0.44],
            [x * 0.55, 0.2],
          ],
          0.026,
        );
      line(
        [
          [-0.15, 0.32],
          [0.15, 0.32],
        ],
        0.026,
      );
      break;
    }
  }
  return b.build();
}

/** "This side up": two fat arrows on a line, as printed on every box. The middle of its foot at the origin. */
export function thisWayUpModel(): Model {
  const b = new ModelBuilder();
  const c = tint(CRAFT.ink, 0.12);
  for (const x of [-0.24, 0.24]) {
    fill(
      b,
      [
        [x - 0.07, 0.3],
        [x + 0.07, 0.3],
        [x + 0.07, 0.66],
        [x + 0.18, 0.66],
        [x, 0.92],
        [x - 0.18, 0.66],
        [x - 0.07, 0.66],
      ],
      c,
      {},
      0.004,
    );
  }
  fill(b, box4(-0.45, 0.17, 0.45, 0.23), c, {}, 0.004);
  const { body } = b.build();
  // Drawn wide: the camera only sees these faces at a slant.
  body.scale(1.7, 1, 1);
  return { body, glow: null, glass: null };
}

// ---- Lettering on the front caps ----

const onCap = (x: number, z: number): Place => ({
  at: [x, FRONT_WALL_HEIGHT + 0.003, z],
  rot: LYING,
});

/** The hallway's front wall: PROTOTYPE struck through in violet, PRODUCTION after it. */
export function prototypeCapModel(s: CapSpan): Model {
  const b = new ModelBuilder();
  const [size, stretch, gap] = [0.54, 0.9, 0.42];
  const [w0, w1] = [
    writtenWidth('PROTOTYPE', size, stretch),
    writtenWidth('PRODUCTION', size, stretch),
  ];
  const scale = Math.min(1, (s.x1 - s.x0 - 0.45) / (w0 + gap + w1));
  const x0 = (s.x0 + s.x1) / 2 - ((w0 + gap + w1) * scale) / 2;
  const base = s.y + 0.25;
  const opts = { size, stretch: stretch * scale, align: 'left' as const, weight: 0.1 };
  write(b, 'PROTOTYPE', onCap(x0, base), { ...opts, color: tint(CRAFT.ink, 0.008) });
  write(b, 'PRODUCTION', onCap(x0 + (w0 + gap) * scale, base), {
    ...opts,
    color: CRAFT.ink,
    weight: 0.115,
  });
  ink(
    b,
    [
      [-0.12, 0.2],
      [w0 * scale * 0.5, 0.33],
      [w0 * scale + 0.12, 0.27],
    ],
    { at: [x0, FRONT_WALL_HEIGHT + 0.008, base], rot: LYING },
    { width: 0.1, color: CRAFT.violet, shake: 0.02 },
  );
  return b.build();
}

/** The plan on the hall's front wall: BUILD IT crossed out, DRAW IT written over it. */
export function planCapModel(s: CapSpan): Model {
  const b = new ModelBuilder();
  const [size, gap] = [0.31, 0.24];
  const [w0, w1] = [writtenWidth('1 BUILD IT', size), writtenWidth('3 PROFIT', size)];
  const scale = Math.min(1, (s.x1 - s.x0 - 0.52) / (w0 + gap + w1));
  // Clear of the hatch's flap on its left.
  const x0 = s.x0 + 0.32;
  const [back, front] = [s.y - 0.06, s.y + 0.37];
  const opts = { size, stretch: scale, align: 'left' as const, weight: 0.062 };
  const lead = writtenWidth('1 ', size, scale) + (1.6 / 6) * size * scale;
  const right = x0 + (w0 + gap) * scale;
  write(b, '1 BUILD IT', onCap(x0, back), opts);
  write(b, '2 ???', onCap(right, back), opts);
  write(b, '3 PROFIT', onCap(right, front), opts);
  const strike: Place = { at: [x0, FRONT_WALL_HEIGHT + 0.008, back], rot: LYING };
  ink(
    b,
    [
      [lead - 0.06, 0.12],
      [w0 * scale + 0.05, 0.19],
    ],
    strike,
    { width: 0.085, color: CRAFT.violet },
  );
  write(b, 'DRAW IT', onCap(x0 + lead, front), { ...opts, color: 0x5a36c4, weight: 0.075 });
  return b.build();
}

/** SHIP IT and a fat arrow to the hatch, on the cap beside it. */
export function shipCapModel(s: CapSpan): Model {
  const b = new ModelBuilder();
  const size = 0.46;
  const room = s.x1 - s.x0 - 0.35;
  const w = writtenWidth('SHIP IT', size);
  const arrow = 0.62;
  const scale = Math.min(1, (room - arrow) / w);
  const x0 = s.x1 - 0.12 - arrow - w * scale;
  const base = s.y + 0.22;
  write(b, 'SHIP IT', onCap(x0, base), { size, stretch: scale, align: 'left', weight: 0.095 });
  const [a0, a1, y] = [s.x1 - arrow + 0.02, s.x1 - 0.12, size / 2];
  const at = onCap(0, base);
  ink(
    b,
    [
      [a0, y],
      [a1, y],
    ],
    at,
    { width: 0.1 },
  );
  ink(
    b,
    [
      [a1 - 0.2, y + 0.19],
      [a1, y],
      [a1 - 0.2, y - 0.19],
    ],
    at,
    { width: 0.1 },
  );
  return b.build();
}

/** The hatch as an opened box: a cheek at each side, its flap folded out, an arrow on it. */
export function hatchModel(w: number): Model {
  const b = new ModelBuilder();
  const h = STATION_HEIGHT + 0.03;
  for (const s of [-1, 1]) {
    const x = s * (w / 2 + 0.035);
    cutout(
      b,
      [
        [-0.5, 0.18],
        [0.56, 0.18],
        [0.56, 0.32],
        [0.44, h],
        [-0.5, h],
      ],
      { at: [x, 0, 0], rot: [0, -Math.PI / 2, 0] },
      { thick: 0.055, color: CRAFT.kraftLight, back: CRAFT.kraftLight },
    );
    // The front flap, folded out to its side.
    cutout(
      b,
      [
        [0, 0.02],
        [0.34, 0.06],
        [0.34, 0.44],
        [0, h - 0.06],
      ].map(([px, py]): InkPt => [(px ?? 0) * s, py ?? 0]),
      { at: [x, 0, 0.53], rot: [0, -s * 0.35, 0] },
      { thick: 0.05, color: CRAFT.kraft, outline: 0.03 },
    );
  }
  return b.build();
}

/** The ideas box: a cardboard pillar box beside the inbox, its big slot and IDEAS on the lid that leans to the camera. */
export function ideasBoxModel(): Model {
  const b = new ModelBuilder();
  const [w, d, foot, h] = [0.9, 0.7, -SLAB_DEPTH, 1.0];
  b.box(w, h - foot, d, tint(CRAFT.kraft, -0.38), { at: [0, (h + foot) / 2, 0] }, 0);
  b.box(w + 0.06, 0.3, d + 0.06, 0x7159ba, { at: [0, foot + 0.15, 0] }, 0);
  corrugated(
    b,
    w,
    0.12,
    { at: [0, foot + 0.36, d / 2 + 0.004] },
    { wave: 0.13, liner: CRAFT.kraft, flute: CRAFT.kraftDark },
  );
  // The slot, with a sheet halfway in.
  fill(b, box4(-0.38, 0.34, 0.38, 0.5), CRAFT.ink, { at: [0, 0, d / 2] }, 0.004);
  ink(b, box4(-0.43, 0.29, 0.43, 0.55), { at: [0, 0, d / 2] }, { closed: true, width: 0.04 });
  b.box(0.42, 0.012, 0.34, 0xa8a294, { at: [0.05, 0.4, d / 2 + 0.1], rot: [0.35, 0.1, 0] }, 0);
  // The lid.
  const lid: Place = { at: [0, h - 0.06, d / 2 + 0.02], rot: [-0.72, 0, 0] };
  cutout(
    b,
    [
      [-0.49, -0.24],
      [0.49, -0.24],
      [0.49, 0.24],
      [0.42, 0.4],
      [-0.42, 0.4],
      [-0.49, 0.24],
    ],
    lid,
    {
      thick: 0.07,
      color: tint(CRAFT.kraftLight, -0.42),
      outline: 0.03,
    },
  );
  const sin = Math.sin(0.72);
  const cos = Math.cos(0.72);
  const up = -0.13;
  // The I stands a little apart: the pen is as fat as the gap `write` leaves after it.
  const size = 0.225;
  const gap = 0.045;
  const wide = writtenWidth('IDEAS', size) + gap;
  for (const [text, x] of [
    ['I', 0],
    ['DEAS', (1.6 / 6) * size + gap],
  ] as const)
    write(
      b,
      text,
      {
        at: [
          x - wide / 2 + 0.01,
          h - 0.06 + up * cos + 0.04 * sin,
          d / 2 + 0.02 - up * sin + 0.04 * cos,
        ],
        rot: [-0.72, 0, 0],
      },
      { size, weight: 0.05, align: 'left' },
    );
  return b.build();
}

/** A crumpled sheet: a ball of flat facets, the same dents every time. */
function crumple(
  b: ModelBuilder,
  r: number,
  color: number,
  at: [number, number, number],
  salt: number,
): void {
  const g = new THREE.IcosahedronGeometry(r, 1);
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    // From the direction only, so corners shared by facets stay together.
    const dent =
      1 + 0.2 * Math.sin((x / r) * 5 + salt) * Math.cos((y / r) * 6 - salt + (z / r) * 4);
    pos.setXYZ(i, x * dent, y * dent * 0.85, z * dent);
  }
  g.computeVertexNormals();
  b.add(g, color, { at });
}

/** Crumpled drawing paper heaped over the bin's rim. */
export function binPaperModel(): Model {
  const b = new ModelBuilder();
  const h = STATION_HEIGHT;
  const paper = SHEET_PAPER;
  crumple(b, 0.18, paper, [-0.1, h - 0.01, 0.1], 1);
  crumple(b, 0.17, tint(paper, -0.12), [0.11, h - 0.02, 0.1], 4);
  crumple(b, 0.16, tint(paper, -0.06), [-0.09, h - 0.02, -0.12], 7);
  crumple(b, 0.15, 0x9d94bd, [0.1, h, -0.1], 2);
  crumple(b, 0.15, tint(paper, 0.08), [0, h + 0.13, 0.01], 9);
  return b.build();
}

/** A brace behind a flat, leaning out along +x from its top to the ground, a sandbag on its foot. */
export function braceModel(): Model {
  const b = new ModelBuilder();
  const [top, foot, out] = [WALL_HEIGHT - 0.12, -SLAB_DEPTH, 0.95];
  const l = Math.hypot(top - foot, out);
  b.box(
    0.09,
    l,
    0.09,
    0x8f7a5e,
    { at: [out / 2, (top + foot) / 2, 0], rot: [0, 0, Math.atan2(out, top - foot)] },
    0,
  );
  b.box(out, 0.08, 0.09, 0x8f7a5e, { at: [out / 2, foot + 0.05, 0] }, 0);
  b.box(0.42, 0.2, 0.5, 0x6f6a5a, { at: [out - 0.12, foot + 0.16, 0] }, 0.08);
  return b.build();
}

// ---- Counters ----

const TABLE_TOP = 0x7e5d3f;

/** A counter: a big box turned upside down, a drawer drawn on its front, and where to put a ticket marked on top. */
export function boxTable(run: CounterRun): StationModel {
  const b = new ModelBuilder();
  const h = STATION_HEIGHT;
  const front = 0.44;
  b.box(0.9, h - 0.06, 0.88, CRAFT.kraft, { at: [0, (h - 0.06) / 2, 0] }, 0);
  // The top: two sheets with the wave between them round the edge.
  b.box(0.98, 0.09, 0.96, TABLE_TOP, { at: [0, h - 0.045, 0] }, 0);
  for (const s of [1, -1])
    corrugated(
      b,
      0.98,
      0.09,
      { at: [0, h - 0.045, s * 0.483], rot: [0, s > 0 ? 0 : Math.PI, 0] },
      { wave: 0.14 },
    );
  ink(
    b,
    box4(-0.31, -0.24, 0.31, 0.24),
    { at: [0, h + 0.001, 0], rot: LYING },
    {
      closed: true,
      width: 0.035,
      color: tint(TABLE_TOP, -0.45),
    },
  );
  tape(b, 0.94, 0.13, { at: [0, h - 0.004, 0], rot: LYING }, tint(TABLE_TOP, 0.14));
  if (run.plusEnd || run.minusEnd)
    for (const s of [1, -1]) {
      const at: Place = { at: [0, 0, s * (front + 0.001)], rot: [0, s > 0 ? 0 : Math.PI, 0] };
      ink(b, box4(-0.34, 0.1, 0.34, 0.38), at, { closed: true, width: 0.045 });
      ink(b, arc(0, 0.24, 0.07), at, { width: 0.04 });
    }
  return { base: b.build(), hero: null, heroAt: [0, 0] };
}
