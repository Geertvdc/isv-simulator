import * as THREE from 'three';
import type { ModelBuilder, Place } from '../kit';
import { CRAFT } from './levels';

/**
 * The hands that made 5-2 Design Sprint's cardboard office
 * (`docs/plan/design-sprint-environment.md`): marker-pen strokes, hand
 * lettering, cut-out shapes and the wavy edge of corrugated board. Every
 * track draws with these, so the whole level looks made by the same people.
 *
 * Everything is built flat in the x–y plane facing +z, then placed; lay it
 * on a floor or a cap with `rot: [-Math.PI / 2, 0, 0]` (its up then points
 * to the back of the level). Deterministic: the wobble comes from the points.
 */

export type Pt = readonly [number, number];

/** How far strokes lie on top of what they are drawn on. */
export const INK_LIFT = 0.004;

/** A steady value in -1..1 from two numbers. */
function wobble(a: number, b: number): number {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return (s - Math.floor(s)) * 2 - 1;
}

/** Flat triangles (x, y pairs, counter-clockwise) at z = `lift` as a geometry facing +z. */
function flat(xy: number[], lift: number): THREE.BufferGeometry {
  const n = xy.length / 2;
  const position = new Float32Array(n * 3);
  const normal = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    position[i * 3] = xy[i * 2] ?? 0;
    position[i * 3 + 1] = xy[i * 2 + 1] ?? 0;
    position[i * 3 + 2] = lift;
    normal[i * 3 + 2] = 1;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  return g;
}

/** Adds the triangles of one stroke through `points`, round at its ends and corners. */
function strokeInto(xy: number[], points: readonly Pt[], width: number): void {
  const r = width / 2;
  const SIDES = 8;
  points.forEach(([x, y], i) => {
    for (let k = 0; k < SIDES; k++) {
      const a = (k / SIDES) * Math.PI * 2;
      const c = ((k + 1) / SIDES) * Math.PI * 2;
      xy.push(x, y, x + Math.cos(a) * r, y + Math.sin(a) * r);
      xy.push(x + Math.cos(c) * r, y + Math.sin(c) * r);
    }
    const next = points[i + 1];
    if (!next) return;
    const dx = next[0] - x;
    const dy = next[1] - y;
    const len = Math.hypot(dx, dy);
    if (len < 1e-6) return;
    const nx = (-dy / len) * r;
    const ny = (dx / len) * r;
    xy.push(x - nx, y - ny, next[0] - nx, next[1] - ny, next[0] + nx, next[1] + ny);
    xy.push(x - nx, y - ny, next[0] + nx, next[1] + ny, x + nx, y + ny);
  });
}

/** `points` cut into short steps that waver a little, like a hand drew them. */
function handDrawn(points: readonly Pt[], shake: number, closed: boolean): Pt[] {
  const all = closed && points[0] ? [...points, points[0]] : points;
  const out: Pt[] = [];
  all.forEach((p, i) => {
    const next = all[i + 1];
    if (!next) {
      out.push(p);
      return;
    }
    const len = Math.hypot(next[0] - p[0], next[1] - p[1]);
    const steps = shake > 0 ? Math.max(1, Math.min(6, Math.round(len / 0.25))) : 1;
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      const s = k === 0 ? 0 : shake;
      out.push([
        p[0] + (next[0] - p[0]) * t + wobble(p[0] + k, p[1] + i) * s,
        p[1] + (next[1] - p[1]) * t + wobble(p[1] - k, p[0] + i) * s,
      ]);
    }
  });
  return out;
}

export interface InkOptions {
  /** The pen's width; default 0.035 (under about 0.025 it vanishes at 1440×810). */
  width?: number;
  color?: number;
  /** How far the line wavers; default 0.008, 0 for a ruler. */
  shake?: number;
  closed?: boolean;
}

/** One marker-pen line through `points`. */
export function ink(
  b: ModelBuilder,
  points: readonly Pt[],
  place: Place = {},
  o: InkOptions = {},
): ModelBuilder {
  const xy: number[] = [];
  strokeInto(xy, handDrawn(points, o.shake ?? 0.008, o.closed ?? false), o.width ?? 0.035);
  return b.add(flat(xy, INK_LIFT), o.color ?? CRAFT.ink, place);
}

/** Points round an ellipse (or part of one), for `ink` and `cutout`. */
export function arc(cx: number, cy: number, rx: number, ry = rx, from = 0, to = Math.PI * 2): Pt[] {
  const n = Math.max(6, Math.ceil((Math.abs(to - from) / (Math.PI * 2)) * 24));
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / n;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry] as const;
  });
}

/** Each letter as pen strokes on a grid 4 wide and 6 high, `x y` pairs, strokes split by `/`. */
const LETTERS: Readonly<Record<string, string>> = {
  A: '0 0 2 6 4 0/0.8 2 3.2 2',
  B: '0 0 0 6 2.6 6 3.4 5 2.6 3.2 0 3.2/2.6 3.2 4 1.8 3 0 0 0',
  C: '4 5 2.6 6 1 5.6 0 4 0 2 1 0.4 2.6 0 4 1',
  D: '0 0 0 6 2 6 4 4.2 4 1.8 2 0 0 0',
  E: '4 6 0 6 0 0 4 0/0 3.1 3 3.1',
  F: '4 6 0 6 0 0/0 3.1 3 3.1',
  G: '4 5 2.6 6 1 5.6 0 4 0 2 1 0.4 2.6 0 4 1 4 2.8 2.4 2.8',
  H: '0 0 0 6/4 0 4 6/0 3 4 3',
  I: '2 0 2 6',
  J: '3.4 6 3.4 1.4 2.4 0 1 0 0 1.4',
  K: '0 0 0 6/4 6 0 2.6/1.4 3.8 4 0',
  L: '0 6 0 0 3.8 0',
  M: '0 0 0.3 6 2 2.4 3.7 6 4 0',
  N: '0 0 0 6 4 0 4 6',
  O: '2 6 0.6 5.2 0 3 0.6 0.8 2 0 3.4 0.8 4 3 3.4 5.2 2 6',
  P: '0 0 0 6 2.8 6 4 4.6 2.8 3 0 3',
  Q: '2 6 0.6 5.2 0 3 0.6 0.8 2 0 3.4 0.8 4 3 3.4 5.2 2 6/2.6 1.6 4.2 -0.4',
  R: '0 0 0 6 2.8 6 4 4.6 2.8 3 0 3/2 3 4 0',
  S: '3.8 5.2 2.4 6 0.8 5.6 0.2 4.4 1 3.4 3 2.8 3.8 1.6 3 0.4 1.4 0 0 0.9',
  T: '0 6 4 6/2 6 2 0',
  U: '0 6 0 1.6 1 0.2 2.2 0 3.4 0.4 4 1.6 4 6',
  V: '0 6 2 0 4 6',
  W: '0 6 1 0 2 4 3 0 4 6',
  X: '0 0 4 6/0 6 4 0',
  Y: '0 6 2 3 4 6/2 3 2 0',
  Z: '0 6 4 6 0 0 4 0',
  '0': '2 6 0.6 5.2 0.2 3 0.6 0.8 2 0 3.4 0.8 3.8 3 3.4 5.2 2 6',
  '1': '1 4.8 2.2 6 2.2 0',
  '2': '0.2 4.8 1.4 6 3 5.8 3.6 4.4 2.6 2.6 0 0 4 0',
  '3': '0.2 5.4 2 6 3.6 5 3 3.6 1.6 3.2 3.4 2.6 3.8 1.2 2.4 0 0.2 0.5',
  '4': '3 0 3 6 0 1.8 4 1.8',
  '5': '3.8 6 0.6 6 0.4 3.4 2.4 3.6 3.8 2.2 3 0.4 1.4 0 0 0.7',
  '6': '3.4 5.8 1.4 4.8 0.2 2.2 1 0.3 2.6 0 3.8 1.4 3 3 1.2 2.9 0.3 1.8',
  '7': '0 6 4 6 1.4 0',
  '8': '2 3.2 0.5 4.6 2 6 3.5 4.6 2 3.2 0.2 1.6 2 0 3.8 1.6 2 3.2',
  '9': '3.7 4.2 2.8 3 1 3.2 0.3 4.6 1.4 6 3 5.8 3.7 4.2 3.2 0',
  '.': '1.8 0 2.1 0.1',
  ',': '2.1 0.4 1.5 -0.9',
  '!': '2 6 2 2/2 0 2.1 0.1',
  '?': '0.4 4.8 1.6 6 3.2 5.6 3.4 4.2 2 3 2 2/2 0 2.1 0.1',
  "'": '2 6 1.8 4.8',
  '-': '0.6 3 3.4 3',
  '+': '0.4 3 3.6 3/2 4.6 2 1.4',
  '=': '0.4 3.8 3.6 3.8/0.4 2.2 3.6 2.2',
  ':': '2 4 2.1 4.1/2 1 2.1 1.1',
  '/': '0.4 -0.4 3.6 6.4',
  '>': '0.8 5 3.6 3 0.8 1',
  '<': '3.2 5 0.4 3 3.2 1',
  '#': '1.2 0 1.8 6/2.8 0 3.4 6/0.2 2 4.2 2/0.4 4 4.4 4',
  '%': '0.4 0 3.6 6/0.8 5.6 1 5/3 1 3.2 0.5',
};
/** Narrow letters take less room. */
const ADVANCE: Readonly<Record<string, number>> = {
  I: 2.4,
  '1': 3,
  '.': 1.4,
  ',': 1.4,
  '!': 1.6,
  "'": 1.4,
  ':': 1.6,
};
const WIDE = 5.6;

export interface WriteOptions {
  /** Capital height. Under about 0.22 (upright) or 0.28 (lying flat) nobody can read it in the shot. */
  size?: number;
  /** Pen width; default 0.17 of the size. */
  weight?: number;
  color?: number;
  align?: 'left' | 'center';
  /** Letters wider or narrower; default 1. */
  stretch?: number;
}

/** How wide `text` comes out, for fitting it. */
export function writtenWidth(text: string, size: number, stretch = 1): number {
  let w = 0;
  for (const ch of text.toUpperCase()) w += ch === ' ' ? 3.2 : (ADVANCE[ch] ?? WIDE);
  return ((w - 1.6) / 6) * size * stretch;
}

/** `text` in marker pen capitals, a little uneven; `place.at` is on its baseline, at its middle (or left end). */
export function write(
  b: ModelBuilder,
  text: string,
  place: Place = {},
  o: WriteOptions = {},
): ModelBuilder {
  const size = o.size ?? 0.3;
  const u = size / 6;
  const stretch = o.stretch ?? 1;
  const xy: number[] = [];
  let x = o.align === 'left' ? 0 : -writtenWidth(text, size, stretch) / 2;
  Array.from(text.toUpperCase()).forEach((ch, i) => {
    if (ch === ' ') {
      x += 3.2 * u * stretch;
      return;
    }
    const advance = ADVANCE[ch] ?? WIDE;
    const strokes = LETTERS[ch];
    if (!strokes) throw new Error(`write: no letter for "${ch}"`);
    const lean = wobble(i, text.length) * 0.06;
    const rise = wobble(text.length, i) * 0.35 * u;
    const inset = (advance - 1.6 - 4) / 2;
    for (const s of strokes.split('/')) {
      const n = s.split(' ').map(Number);
      const points: Pt[] = [];
      for (let k = 0; k + 1 < n.length; k += 2) {
        const gx = (n[k] ?? 0) + inset;
        const gy = n[k + 1] ?? 0;
        points.push([x + (gx * u + gy * u * lean) * stretch, gy * u + rise]);
      }
      strokeInto(xy, points, o.weight ?? size * 0.17);
    }
    x += advance * u * stretch;
  });
  return b.add(flat(xy, INK_LIFT), o.color ?? CRAFT.ink, place);
}

export interface CutoutOptions {
  /** The board's thickness; default 0.06. */
  thick?: number;
  /** Poster paint on the front; left out, bare board. */
  color?: number;
  /** The back's color; default bare board. */
  back?: number;
  /** The cut edge's color. */
  edge?: number;
  /** A marker outline this wide, just inside the edge; 0 or left out for none. */
  outline?: number;
  outlineColor?: number;
}

/** A shape cut out of board: painted front, bare back, a dark cut edge. `points` go round it once. */
export function cutout(
  b: ModelBuilder,
  points: readonly Pt[],
  place: Place = {},
  o: CutoutOptions = {},
): ModelBuilder {
  const thick = o.thick ?? 0.06;
  const outline = points.map(([x, y]) => new THREE.Vector2(x, y));
  if (THREE.ShapeUtils.isClockWise(outline)) outline.reverse();
  const shape = new THREE.Shape(outline);
  const core = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false });
  b.add(core.translate(0, 0, -thick / 2), o.edge ?? CRAFT.edge, place);
  const front = new THREE.ShapeGeometry(shape).translate(0, 0, thick / 2 + 0.002);
  b.add(front, o.color ?? CRAFT.kraft, place);
  const back = new THREE.ShapeGeometry(shape).rotateY(Math.PI);
  // Turned round the y axis the outline is mirrored; mirror it back.
  back.scale(-1, 1, 1);
  const index = back.getIndex();
  if (index) {
    const a = index.array;
    for (let i = 0; i + 2 < a.length; i += 3) {
      const t = a[i] ?? 0;
      a[i] = a[i + 2] ?? 0;
      a[i + 2] = t;
    }
  }
  b.add(back.translate(0, 0, -thick / 2 - 0.002), o.back ?? CRAFT.kraft, place);
  if (o.outline) {
    const xy: number[] = [];
    const loop = outline.map((p): Pt => [p.x, p.y]);
    strokeInto(xy, handDrawn(loop, 0.006, true), o.outline);
    b.add(flat(xy, thick / 2 + INK_LIFT), o.outlineColor ?? CRAFT.ink, place);
  }
  return b;
}

/**
 * The cut edge of corrugated board, `w` × `h` facing +z: a dark gap between
 * two liners with the wave running between them. The level's signature; use
 * it big (`h` 0.1 or more, `wave` about as long as `h`) or not at all.
 */
export function corrugated(
  b: ModelBuilder,
  w: number,
  h: number,
  place: Place = {},
  o: { wave?: number; liner?: number; flute?: number; gap?: number } = {},
): ModelBuilder {
  const liner = Math.min(0.03, h * 0.16);
  const x0 = -w / 2;
  const y1 = h / 2;
  const quad = (ax: number, ay: number, bx: number, by: number) => [
    ...[ax, ay, bx, ay, bx, by],
    ...[ax, ay, bx, by, ax, by],
  ];
  b.add(flat(quad(x0, -y1, -x0, y1), 0), o.gap ?? CRAFT.edge, place);
  const board = o.liner ?? CRAFT.kraftLight;
  b.add(flat(quad(x0, y1 - liner, -x0, y1), INK_LIFT), board, place);
  b.add(flat(quad(x0, -y1, -x0, -y1 + liner), INK_LIFT), board, place);
  // Whole waves, so two pieces end to end run on.
  const waves = Math.max(1, Math.round(w / (o.wave ?? h)));
  const steps = waves * 8;
  const amp = y1 - liner;
  const points: Pt[] = Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    return [x0 + w * t, Math.cos(t * waves * Math.PI * 2) * amp * 0.86] as const;
  });
  const xy: number[] = [];
  strokeInto(xy, points, liner * 1.1);
  return b.add(flat(xy, INK_LIFT / 2), o.flute ?? CRAFT.kraft, place);
}

/** A strip of packing tape `w` × `h`, flat and facing +z, torn a little at both ends. */
export function tape(
  b: ModelBuilder,
  w: number,
  h: number,
  place: Place = {},
  color: number = CRAFT.tape,
): ModelBuilder {
  const x = w / 2;
  const y = h / 2;
  const n = h * 0.18;
  const xy: number[] = [];
  const ring: Pt[] = [
    [-x, -y],
    [x, -y],
    [x - n, -y * 0.3],
    [x + n, y * 0.4],
    [x, y],
    [-x, y],
    [-x + n, y * 0.3],
    [-x - n, -y * 0.4],
  ];
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length] ?? p;
    xy.push(0, 0, p[0], p[1], q[0], q[1]);
  });
  return b.add(flat(xy, INK_LIFT * 2), color, place);
}
