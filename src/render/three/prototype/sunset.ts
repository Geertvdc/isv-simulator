import * as THREE from 'three';
import { type Model, ModelBuilder } from '../kit';
import { GROUND } from '../scenes/types';
import type { PaperSize } from '../setDressing/designSprint';
import { CRAFT } from './levels';

/**
 * The sunset of 5-2 Design Sprint: a second roll of paper, painted in broad
 * bands, let down over the blue one in front of it. It hangs and curves the
 * way the blue sheet does (`skyPaper` in `setDressing/designSprint.ts`), a
 * hair closer, so nothing of the blue pokes through.
 */

/** The blue sheet's sweep from wall to floor, and how far in front of it this one hangs. */
const SWEEP = 1.1;
const CLEAR = 0.05;
/** The lower edge before it comes down: over the top of the picture. And how far round the sweep it ends. */
const HIDDEN_Y = 2.65;
const END_ANGLE = 1.1;

/**
 * The bands of poster paint from the lower edge up: where each one ends, and
 * its color. All the way down, the hills hide the paper under about 0.8 to
 * 1.2 and the picture ends at about 2.
 */
export const BANDS: readonly { to: number; color: number }[] = [
  { to: 0.8, color: 0xf0c468 },
  { to: 1.08, color: 0xe9a94e },
  { to: 1.5, color: CRAFT.sunset },
  { to: 1.8, color: 0xc0707f },
  { to: 5, color: 0x8a6699 },
];

/** Where the sheet's lower edge is at `amount` (0 to 1), as a length along the hanging path from its top. */
function edgeAt(paper: PaperSize, amount: number): number {
  const top = GROUND + paper.high;
  const straight = top - (GROUND + SWEEP);
  const from = top - HIDDEN_Y;
  return from + (straight + END_ANGLE * SWEEP - from) * amount;
}

/** The point `s` along the path the sheet hangs on: straight down, then round the sweep. */
function onPath(paper: PaperSize, s: number): { y: number; z: number } {
  const top = GROUND + paper.high;
  const straight = top - (GROUND + SWEEP);
  const z = paper.back + CLEAR;
  if (s <= straight) return { y: top - s, z };
  const r = SWEEP - CLEAR;
  const a = (s - straight) / SWEEP;
  return { y: GROUND + SWEEP - Math.sin(a) * r, z: z + (1 - Math.cos(a)) * r };
}

/** The lower edge of the sheet at `amount`. */
export function sunsetEdge(paper: PaperSize, amount: number): { y: number; z: number } {
  return onPath(paper, edgeAt(paper, amount));
}

const COLUMNS = 40;
/** How far a band's edge wanders: one stroke of a wide brush after another. */
const brush = (band: number, x: number) =>
  0.035 * Math.sin(x * 1.7 + band * 2.1) + 0.02 * Math.sin(x * 4.3 + band);

/** The painted sheet; `hang` lets it down to `amount`. */
export class SunsetSheet {
  readonly geometry = new THREE.BufferGeometry();
  /** Each vertex's height over the lower edge, on the paper. */
  private readonly up: number[] = [];
  private amount = -1;

  constructor(private readonly paper: PaperSize) {
    const x: number[] = [];
    const color: number[] = [];
    const index: number[] = [];
    const c = new THREE.Color();
    BANDS.forEach((band, i) => {
      const below = BANDS[i - 1];
      const rows = Math.max(2, Math.ceil((band.to - (below?.to ?? 0)) / 0.12));
      c.set(band.color);
      const first = this.up.length;
      for (let r = 0; r <= rows; r++)
        for (let k = 0; k <= COLUMNS; k++) {
          const px = paper.x0 + 0.05 + ((paper.x1 - paper.x0 - 0.1) * k) / COLUMNS;
          const lo = below ? below.to + brush(i - 1, px) : 0;
          const hi = i === BANDS.length - 1 ? band.to : band.to + brush(i, px);
          x.push(px);
          this.up.push(lo + ((hi - lo) * r) / rows);
          color.push(c.r, c.g, c.b);
          if (r === 0 || k === 0) continue;
          const at = first + r * (COLUMNS + 1) + k;
          const under = at - COLUMNS - 1;
          index.push(under - 1, under, at, under - 1, at, at - 1);
        }
    });
    const position = new Float32Array(x.length * 3);
    x.forEach((v, i) => (position[i * 3] = v));
    this.geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
    this.geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
    this.geometry.setIndex(index);
    this.hang(0);
  }

  hang(amount: number): void {
    if (amount === this.amount) return;
    this.amount = amount;
    const edge = edgeAt(this.paper, amount);
    const position = this.geometry.getAttribute('position');
    this.up.forEach((up, i) => {
      const { y, z } = onPath(this.paper, Math.max(0, edge - up));
      position.setY(i, y);
      position.setZ(i, z);
    });
    position.needsUpdate = true;
    this.geometry.computeBoundingSphere();
  }
}

/** The weighted bar in the sheet's lower hem, with the cords it is let down on; its middle at the origin. */
export function sunsetBarModel(paper: PaperSize): Model {
  const b = new ModelBuilder();
  const w = paper.x1 - paper.x0 + 0.16;
  const along: [number, number, number] = [0, 0, Math.PI / 2];
  b.cylinder(0.055, 0.055, w, CRAFT.kraftDark, { rot: along }, 10);
  for (const s of [-1, 1])
    b.cylinder(0.08, 0.08, 0.12, CRAFT.ink, { at: [(s * w) / 2, 0, 0], rot: along }, 12);
  // The cords go up in front of the paper, right of where the sun sets.
  for (const x of [paper.x1 - 0.75, paper.x1 - 11.6]) {
    const at = x - (paper.x0 + paper.x1) / 2;
    b.box(0.03, 3.2, 0.02, CRAFT.ink, { at: [at, 1.6, 0.04] }, 0);
    b.torus(0.085, 0.022, CRAFT.ink, { at: [at, -0.02, 0.08] });
  }
  return b.build();
}
