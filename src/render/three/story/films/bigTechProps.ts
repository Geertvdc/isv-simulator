import * as THREE from 'three';
import { type KitMaterials, ModelBuilder, tint } from '../../kit';
import {
  bigTechTent,
  enterpriseTent,
  garageTent,
  scaleUpTent,
  startupTent,
} from '../../setDressing/hackathon';
import { segfaultCat } from '../../setDressing/onCall';
import { CARDBOARD, STEEL, WHITE, WOOD } from '../../setDressing/shared';
import { familyCar } from '../../setDressing/suburb';
import {
  MARKER,
  YOTTA_VIOLET,
  board,
  modelGroup,
  movingBox,
  piece,
  shine,
  writing,
} from '../props';
import type { Holdable, PropMaker } from '../types';

/** What chapter 5's pictures bring to the campus. */

const PAPER = 0xf8f6ee;
const MARKERS = [0x7a3cf0, 0xe0342c, 0x2fa8a0, 0xffb02e, 0x3a8ee6, 0x35b060] as const;

/** One fat marker pen, standing on its foot. */
function marker(b: ModelBuilder, at: [number, number, number], lean: number, color: number): void {
  const up = (h: number): [number, number, number] => [
    at[0] - Math.sin(lean) * h,
    at[1] + Math.cos(lean) * h,
    at[2],
  ];
  b.cylinder(0.026, 0.026, 0.2, PAPER, { at: up(0.1), rot: [0, 0, lean] }, 12)
    .cylinder(0.031, 0.031, 0.1, color, { at: up(0.24), rot: [0, 0, lean] }, 12)
    .cylinder(0.031, 0.031, 0.02, color, { at: up(0.01), rot: [0, 0, lean] }, 12);
}

/** Everything they want to rethink, on one sheet off the roll. */
export function rethinkSheet(materials: KitMaterials): THREE.Group {
  const [w, h] = [1.7, 1.2];
  const group = modelGroup(
    new ModelBuilder()
      .box(w, h, 0.012, PAPER, { at: [0, h / 2 + 0.1, 0] }, 0)
      .cylinder(
        0.075,
        0.075,
        w + 0.06,
        PAPER,
        { at: [0, h + 0.14, 0], rot: [0, 0, Math.PI / 2] },
        20,
      )
      .cylinder(0.035, 0.035, w + 0.12, 0xb08850, {
        at: [0, h + 0.14, 0],
        rot: [0, 0, Math.PI / 2],
      })
      .box(w, 0.012, 0.3, PAPER, { at: [0, 0.03, 0.14], rot: [0.1, 0, 0] }, 0)
      .cylinder(0.05, 0.05, w, PAPER, { at: [0, 0.055, 0.32], rot: [0, 0, Math.PI / 2] }, 16),
    materials,
  );
  const face = board(w, h, (ctx, cw, ch) => {
    ctx.fillStyle = '#f8f6ee';
    ctx.fillRect(0, 0, cw, ch);
    const lines = ['desks?', 'walls??', 'doors???', 'floors????'];
    writing(
      ctx,
      lines.map((text, i) => ({
        text,
        x: 0.06,
        y: 0.17 + i * 0.22,
        size: 0.185,
        color: [YOTTA_VIOLET, '#e0342c', '#2a9088', '#e07a1c'][i] ?? YOTTA_VIOLET,
      })),
    );
    // An office like a child draws it, and a big arrow to it.
    ctx.strokeStyle = '#20304a';
    ctx.lineWidth = ch * 0.018;
    ctx.lineJoin = ctx.lineCap = 'round';
    const line = (points: readonly [number, number][]): void => {
      ctx.beginPath();
      points.forEach(([x, y], i) => {
        if (i) ctx.lineTo(cw * x, ch * y);
        else ctx.moveTo(cw * x, ch * y);
      });
      ctx.stroke();
    };
    line([[0.66, 0.5], [0.66, 0.2], [0.8, 0.07], [0.94, 0.2], [0.94, 0.5], [0.65, 0.5]]); // prettier-ignore
    line([[0.77, 0.5], [0.77, 0.32], [0.84, 0.32], [0.84, 0.5]]); // prettier-ignore
    ctx.strokeStyle = '#e0342c';
    ctx.lineWidth = ch * 0.03;
    line([[0.63, 0.08], [0.97, 0.52]]); // prettier-ignore
    line([[0.97, 0.08], [0.63, 0.52]]); // prettier-ignore
  });
  face.position.set(0, h / 2 + 0.1, 0.008);
  group.add(face);
  return group;
}

/** Far too many markers, in a bin. */
export function markerBin(materials: KitMaterials): THREE.Group {
  const b = new ModelBuilder()
    .cylinder(0.26, 0.2, 0.44, STEEL, { at: [0, 0.22, 0] }, 24)
    .torus(0.26, 0.018, tint(STEEL, 0.15), { at: [0, 0.44, 0], rot: [Math.PI / 2, 0, 0] })
    .cylinder(0.24, 0.24, 0.02, 0x4a4e58, { at: [0, 0.4, 0] }, 24);
  for (let i = 0; i < 26; i++) {
    const turn = i * 2.4;
    const out = 0.045 * Math.sqrt(i);
    const x = Math.cos(turn) * out;
    marker(b, [x, 0.36 + (i % 3) * 0.03, Math.sin(turn) * out], -x * 1.7, pick(i));
  }
  // And those that didn't fit.
  for (const [i, [x, z]] of (
    [
      [0.42, 0.12],
      [0.36, 0.34],
      [-0.4, 0.26],
      [-0.52, 0.02],
    ] as const
  ).entries())
    b.cylinder(
      0.026,
      0.026,
      0.2,
      PAPER,
      { at: [x, 0.03, z], rot: [0, i * 0.9, Math.PI / 2] },
      12,
    ).cylinder(
      0.031,
      0.031,
      0.1,
      pick(i),
      {
        at: [x + Math.cos(i * 0.9) * 0.14, 0.03, z - Math.sin(i * 0.9) * 0.14],
        rot: [0, i * 0.9, Math.PI / 2],
      },
      12,
    );
  return modelGroup(b, materials);
}

function pick(i: number): number {
  return MARKERS[i % MARKERS.length] ?? MARKERS[0];
}

/** An armful of paper rolls. */
export function paperRolls(materials: KitMaterials): THREE.Group {
  const b = new ModelBuilder();
  for (const [x, y, z, lean, color] of [
    [0, -0.07, 0, 1.15, 0xffffff],
    [0, 0.05, 0.03, 1.02, 0xf2ead6],
    [0, -0.03, 0.11, 1.25, 0x9ac4e8],
    [0.02, 0.12, -0.05, 1.12, 0xffffff],
  ] as const)
    b.cylinder(0.06, 0.06, 0.8, color, { at: [x, y, z], rot: [0, 0, lean] }, 18).cylinder(
      0.035,
      0.035,
      0.805,
      0xb08850,
      { at: [x, y, z], rot: [0, 0, lean] },
      14,
    );
  return modelGroup(b, materials);
}

export const ROLLS: Holdable = { make: paperRolls, reach: 0.42, lift: 0.5, size: 1 };

const KRAFT = 0xc99a66;
const KRAFT_PAINT = '#d3a672';
const KRAFT_EDGE = 0x8a6440;
const PEN = '#2a2040';

/** A sheet of cardboard `w` × `h`, cut edges and all, with marker pen on its front. */
function cardboardFlat(
  materials: KitMaterials,
  w: number,
  h: number,
  paint: (ctx: CanvasRenderingContext2D, cw: number, ch: number) => void,
): THREE.Group {
  const group = modelGroup(
    new ModelBuilder()
      .box(w, h, 0.05, KRAFT_EDGE, { at: [0, h / 2, 0] }, 0)
      .box(w - 0.02, h - 0.02, 0.054, KRAFT, { at: [0, h / 2, 0] }, 0),
    materials,
  );
  const face = board(w - 0.02, h - 0.02, (ctx, cw, ch) => {
    ctx.fillStyle = KRAFT_PAINT;
    ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = PEN;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.lineWidth = cw * 0.03;
    paint(ctx, cw, ch);
  });
  face.position.set(0, h / 2, 0.029);
  group.add(face);
  return group;
}

/** The server rack: a drawing of one, on its way over. */
export function tippingRack(materials: KitMaterials): THREE.Group {
  const rack = cardboardFlat(materials, 0.86, 1.4, (ctx, cw, ch) => {
    ctx.fillStyle = '#6a5a9a';
    ctx.fillRect(cw * 0.08, ch * 0.05, cw * 0.84, ch * 0.9);
    ctx.strokeRect(cw * 0.08, ch * 0.05, cw * 0.84, ch * 0.9);
    for (let i = 0; i < 5; i++) {
      const y = ch * (0.1 + i * 0.168);
      ctx.fillStyle = '#8878bc';
      ctx.fillRect(cw * 0.16, y, cw * 0.68, ch * 0.12);
      ctx.strokeRect(cw * 0.16, y, cw * 0.68, ch * 0.12);
      ctx.beginPath();
      ctx.moveTo(cw * 0.25, y + ch * 0.06);
      ctx.lineTo(cw * 0.55, y + ch * 0.06);
      ctx.stroke();
      ctx.fillStyle = i === 2 ? '#ff8a5a' : '#8fe08a';
      ctx.beginPath();
      ctx.arc(cw * 0.72, y + ch * 0.06, cw * 0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  });
  rack.rotation.z = -0.24;
  rack.position.y = 0.1;
  const group = new THREE.Group();
  group.add(rack);
  return group;
}

/** The first feature, drawn first: one button, at the size it deserves. */
export function buttonDrawing(materials: KitMaterials): THREE.Group {
  const [w, h] = [1.55, 1.25];
  const y = 0.92;
  const group = modelGroup(
    new ModelBuilder()
      .box(w + 0.06, h + 0.06, 0.04, KRAFT, { at: [0, y, 0] }, 0)
      .box(0.06, 1.6, 0.05, KRAFT_EDGE, { at: [-0.6, 0.78, -0.13], rot: [0.14, 0, 0] }, 0)
      .box(0.06, 1.6, 0.05, KRAFT_EDGE, { at: [0.6, 0.78, -0.13], rot: [0.14, 0, 0] }, 0),
    materials,
  );
  const face = board(w, h, (ctx, cw, ch) => {
    ctx.fillStyle = '#f6f3e8';
    ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = '#c8d4e4';
    ctx.lineWidth = 2;
    for (let i = 1; i < 16; i++)
      for (const [x0, y0, x1, y1] of [
        [i / 16, 0, i / 16, 1],
        [0, i / 13, 1, i / 13],
      ] as const) {
        ctx.beginPath();
        ctx.moveTo(cw * x0, ch * y0);
        ctx.lineTo(cw * x1, ch * y1);
        ctx.stroke();
      }
    // The button.
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.strokeStyle = PEN;
    ctx.fillStyle = '#b49af4';
    ctx.lineWidth = ch * 0.022;
    ctx.beginPath();
    ctx.roundRect(cw * 0.17, ch * 0.36, cw * 0.66, ch * 0.36, ch * 0.12);
    ctx.fill();
    ctx.stroke();
    writing(ctx, [
      { text: 'A BUTTON', x: 0.17, y: 0.16, size: 0.15, color: PEN },
      { text: 'OK', x: 0.38, y: 0.55, size: 0.28, color: '#ffffff' },
      { text: 'actual size', x: 0.29, y: 0.9, size: 0.1, color: '#e0342c' },
    ]);
    // How wide it is.
    ctx.strokeStyle = '#e0342c';
    ctx.lineWidth = ch * 0.014;
    ctx.beginPath();
    for (const [x0, y0, x1, y1] of [
      [0.17, 0.8, 0.83, 0.8],
      [0.17, 0.8, 0.2, 0.77],
      [0.17, 0.8, 0.2, 0.83],
      [0.83, 0.8, 0.8, 0.77],
      [0.83, 0.8, 0.8, 0.83],
    ] as const) {
      ctx.moveTo(cw * x0, ch * y0);
      ctx.lineTo(cw * x1, ch * y1);
    }
    ctx.stroke();
  });
  face.position.set(0, y, 0.024);
  group.add(face);
  return group;
}

/** A pencil for drawings that size. */
export function giantPencil(materials: KitMaterials): THREE.Group {
  const lean = -0.9;
  const at = (d: number): [number, number, number] => [-Math.sin(lean) * d, Math.cos(lean) * d, 0];
  return modelGroup(
    new ModelBuilder()
      .cylinder(0.05, 0.05, 0.8, 0xffc53d, { at: at(0), rot: [0, 0, lean] }, 6)
      .cylinder(0.05, 0.012, 0.14, 0xe8c8a0, { at: at(-0.47), rot: [0, 0, lean] }, 6)
      .cylinder(0.014, 0.003, 0.04, 0x2a2430, { at: at(-0.555), rot: [0, 0, lean] }, 6)
      .cylinder(0.053, 0.053, 0.07, STEEL, { at: at(0.43), rot: [0, 0, lean] }, 12)
      .cylinder(0.05, 0.05, 0.08, 0xf08aa8, { at: at(0.5), rot: [0, 0, lean] }, 12),
    materials,
  );
}

/** What the front end wants: a wall you can move with one finger. */
export function cardboardWall(materials: KitMaterials): THREE.Group {
  return cardboardFlat(materials, 1.0, 1.35, (ctx, cw, ch) => {
    // A window with a sun in it, and a heart.
    ctx.fillStyle = '#8fd0e8';
    ctx.fillRect(cw * 0.16, ch * 0.12, cw * 0.68, ch * 0.44);
    ctx.fillStyle = '#ffc53d';
    ctx.beginPath();
    ctx.arc(cw * 0.66, ch * 0.24, cw * 0.09, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#86b06a';
    ctx.beginPath();
    ctx.ellipse(cw * 0.36, ch * 0.56, cw * 0.2, ch * 0.13, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeRect(cw * 0.16, ch * 0.12, cw * 0.68, ch * 0.44);
    ctx.beginPath();
    ctx.moveTo(cw * 0.5, ch * 0.12);
    ctx.lineTo(cw * 0.5, ch * 0.56);
    ctx.moveTo(cw * 0.16, ch * 0.34);
    ctx.lineTo(cw * 0.84, ch * 0.34);
    ctx.stroke();
    ctx.fillStyle = '#e8607a';
    ctx.beginPath();
    ctx.moveTo(cw * 0.5, ch * 0.88);
    ctx.bezierCurveTo(cw * 0.22, ch * 0.76, cw * 0.36, ch * 0.62, cw * 0.5, ch * 0.72);
    ctx.bezierCurveTo(cw * 0.64, ch * 0.62, cw * 0.78, ch * 0.76, cw * 0.5, ch * 0.88);
    ctx.fill();
    ctx.stroke();
  });
}

/** What the back end wants. */
export function brickWall(materials: KitMaterials): THREE.Group {
  const b = new ModelBuilder().box(0.98, 1.2, 0.17, 0xb8b0a4, { at: [0, 0.6, 0] }, 0);
  const [bw, bh] = [0.32, 0.135];
  for (let row = 0; row < 9; row++)
    for (let i = 0; i < 4; i++) {
      const shift = row % 2 ? 0.17 : 0;
      const x0 = Math.max(-0.51, -0.51 + i * 0.34 - shift);
      const x1 = Math.min(0.51, -0.51 + i * 0.34 - shift + bw);
      // The top row isn't finished.
      if (x1 - x0 < 0.05 || (row === 8 && i > 1)) continue;
      const shade = (((row * 7 + i * 5) % 6) - 3) * 0.03;
      b.box(
        x1 - x0,
        bh,
        0.22,
        tint(0xb0503c, shade),
        {
          at: [(x0 + x1) / 2, row * 0.15 + 0.07, 0],
        },
        0.012,
      );
    }
  return modelGroup(b, materials);
}

/** Half a feature: `side` -1 is the front end's, blue; 1 the back end's, green, with the hole it needs. */
function half(materials: KitMaterials, side: -1 | 1): THREE.Group {
  const color = side < 0 ? 0x4a9cf0 : 0x3cc070;
  const light = tint(color, 0.25);
  const b = new ModelBuilder();
  if (side < 0)
    b.box(0.42, 0.5, 0.12, color, {}, 0.03)
      .cylinder(0.095, 0.095, 0.12, color, { at: [0.29, 0, 0], rot: [Math.PI / 2, 0, 0] }, 24)
      .box(0.1, 0.1, 0.12, color, { at: [0.21, 0, 0] }, 0)
      .box(0.26, 0.05, 0.02, light, { at: [-0.04, 0.12, 0.06] }, 0)
      .box(0.16, 0.05, 0.02, light, { at: [-0.09, 0.02, 0.06] }, 0);
  else
    b.box(0.42, 0.19, 0.12, color, { at: [0, 0.155, 0] }, 0.03)
      .box(0.42, 0.19, 0.12, color, { at: [0, -0.155, 0] }, 0.03)
      .box(0.24, 0.2, 0.118, color, { at: [0.09, 0, 0] }, 0)
      .box(0.05, 0.02, 0.02, WHITE, { at: [-0.02, 0.155, 0.06], rot: [0, 0, -0.7] }, 0)
      .box(0.05, 0.02, 0.02, WHITE, { at: [-0.02, 0.125, 0.06], rot: [0, 0, 0.7] }, 0)
      .box(0.09, 0.02, 0.02, WHITE, { at: [0.07, 0.115, 0.06] }, 0);
  return modelGroup(b, materials);
}

/** Holds a half with its joint toward the other one: they face each other, so it hangs turned. */
function heldHalf(materials: KitMaterials, side: -1 | 1): THREE.Group {
  const piece = half(materials, side);
  piece.rotation.y = side < 0 ? -0.9 : 0.9;
  const group = new THREE.Group();
  group.add(piece);
  return group;
}

const frontHalf = (materials: KitMaterials): THREE.Group => heldHalf(materials, -1);
const backHalf = (materials: KitMaterials): THREE.Group => heldHalf(materials, 1);
export const FRONT_HALF: Holdable = { make: frontHalf, reach: 0.44, lift: 0.52, size: 1 };
export const BACK_HALF: Holdable = { make: backHalf, reach: 0.44, lift: 0.52, size: 1 };

/** The board from the courtyard, on the day it finally counts. */
export function mergeBoard(materials: KitMaterials): THREE.Group {
  const [w, h] = [2.5, 0.92];
  const y = 2.02;
  const group = modelGroup(
    new ModelBuilder()
      .box(w + 0.1, h + 0.1, 0.08, 0x3a3e48, { at: [0, y, 0] }, 0.02)
      .box(0.08, 1.7, 0.06, 0x3a3e48, { at: [-0.95, 0.8, -0.03] }, 0)
      .box(0.08, 1.7, 0.06, 0x3a3e48, { at: [0.95, 0.8, -0.03] }, 0),
    materials,
  );
  const face = board(w, h, (ctx, cw, ch) => {
    ctx.fillStyle = '#15171d';
    ctx.fillRect(0, 0, cw, ch);
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f2f5fa';
    ctx.font = `bold ${ch * 0.21}px ui-monospace, Menlo, Consolas, monospace`;
    ['DAYS SINCE', 'LAST MERGE', 'CONFLICT'].forEach((line, i) => {
      ctx.fillText(line, cw * 0.06, ch * (0.24 + i * 0.27));
    });
    ctx.fillStyle = '#35d07a';
    ctx.fillRect(cw * 0.7, ch * 0.12, cw * 0.24, ch * 0.76);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = `bold ${ch * 0.74}px ui-monospace, Menlo, Consolas, monospace`;
    ctx.fillText('1', cw * 0.82, ch * 0.53);
  });
  shine(face);
  face.position.set(0, y, 0.045);
  group.add(face);
  return group;
}

/** A marshmallow on a long stick, held out sideways over a fire that isn't one. */
export function marshmallow(materials: KitMaterials): THREE.Group {
  const stick = modelGroup(
    new ModelBuilder()
      .cylinder(0.014, 0.018, 0.9, 0xa87a50, { at: [0, 0.12, 0.3], rot: [1.25, 0, 0] }, 8)
      .cylinder(0.065, 0.065, 0.11, 0xfff4e6, { at: [0, 0.27, 0.75], rot: [1.25, 0, 0] }, 16)
      .cylinder(0.067, 0.067, 0.03, 0xe0b070, { at: [0, 0.285, 0.8], rot: [1.25, 0, 0] }, 16),
    materials,
  );
  stick.rotation.y = 1.9;
  const group = new THREE.Group();
  group.add(stick);
  return group;
}

/** The same, held out to the other side. */
export function marshmallowLeft(materials: KitMaterials): THREE.Group {
  const group = marshmallow(materials);
  group.children[0]?.rotation.set(0, -1.9, 0);
  return group;
}

export const MARSHMALLOW: Holdable = { make: marshmallow, reach: 0.34, lift: 0.56, size: 1 };
export const MARSHMALLOW_LEFT: Holdable = { ...MARSHMALLOW, make: marshmallowLeft };

/** The five tents, in the order they came, on one line. */
export const TENTS: readonly PropMaker[] = [
  garageTent,
  startupTent,
  scaleUpTent,
  enterpriseTent,
  bigTechTent,
].map(
  (tent): PropMaker =>
    (materials) =>
      piece(tent.model(0), materials),
);

/**
 * The next one: marker pen on the side of a moving box, as the first YOTTA
 * sign was. A ronna is a thousand yottas.
 */
export function ronnaSign(materials: KitMaterials): THREE.Group {
  const [w, h] = [1.5, 0.62];
  const group = modelGroup(
    new ModelBuilder()
      .box(w, h, 0.05, CARDBOARD, { at: [0, h / 2, 0] }, 0.01)
      .box(0.05, h + 0.55, 0.04, WOOD, { at: [-0.5, 0.05, -0.05] }, 0)
      .box(0.05, h + 0.55, 0.04, WOOD, { at: [0.5, 0.05, -0.05] }, 0),
    materials,
  );
  const face = board(w * 0.98, h * 0.96, (ctx, cw, ch) => {
    ctx.fillStyle = '#d8ab72';
    ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = 'rgba(255,240,210,0.5)';
    ctx.fillRect(0, ch * 0.02, cw, ch * 0.09);
    ctx.fillStyle = '#0f7f78';
    ctx.font = `bold ${ch * 0.7}px ${MARKER}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ['R', 'O', 'N', 'N', 'A'].forEach((c, i) => {
      ctx.save();
      ctx.translate(cw * (0.14 + i * 0.18), ch * (0.55 + (i % 2 ? -0.03 : 0.03)));
      ctx.rotate((i % 2 ? -1 : 1) * 0.07);
      ctx.fillText(c, 0, 0);
      ctx.restore();
    });
  });
  face.position.set(0, h / 2, 0.028);
  group.add(face);
  return group;
}

/** A moving box, and Segfault, who has moved in already. */
export function boxWithCat(materials: KitMaterials): THREE.Group {
  const group = movingBox(materials);
  const cat = piece(segfaultCat.model(0), materials);
  cat.position.set(0, 0.19, 0);
  cat.rotation.y = 0.3;
  cat.scale.setScalar(0.85);
  group.add(cat);
  return group;
}

export const RONNA_SIGN: Holdable = { make: ronnaSign, reach: 0.52, lift: 0.22, size: 0.72 };
export const CAT_BOX: Holdable = { make: boxWithCat, reach: 0.5, lift: 0.42, size: 1.15 };

/**
 * Mom's car from The Garage, red as it was, on a museum plinth: it hides the
 * beige wagon the level has far down in its lobby. The nose is -x, the plaque
 * faces +z.
 */
export function carExhibit(materials: KitMaterials): THREE.Group {
  const [w, h, d] = [3.0, 0.2, 1.7];
  const group = modelGroup(
    new ModelBuilder()
      .box(w, h, d, 0x2c2f36, { at: [0, h / 2, 0] }, 0.02)
      .box(w + 0.02, 0.025, d + 0.02, 0xc8a04a, { at: [0, h - 0.03, 0] }, 0),
    materials,
  );
  const car = piece(familyCar.model(0), materials);
  car.position.y = h;
  car.rotation.y = -Math.PI / 2;
  const plaque = board(1.5, 0.15, (ctx, cw, ch) => {
    ctx.fillStyle = '#c8a04a';
    ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = '#3a2a10';
    ctx.font = `bold ${ch * 0.62}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('WHERE IT ALL BEGAN', cw / 2, ch * 0.54);
  });
  plaque.position.set(0, h / 2 - 0.01, d / 2 + 0.012);
  group.add(car, plaque);
  return group;
}

/** Somebody's mom's car, without a cat on it. */
export const momsCar: PropMaker = (materials) => piece(familyCar.model(0), materials);

/** The sun, just up. Too far off for the haze to have a say. */
export function risingSun(): THREE.Group {
  const group = new THREE.Group();
  for (const [r, color, opacity] of [
    [4.6, 0xffd9a0, 0.28],
    [3.2, 0xffe2a8, 0.45],
    [2.1, 0xfff3c8, 1],
  ] as const) {
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(r, 48),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        fog: false,
        toneMapped: false,
        depthWrite: false,
      }),
    );
    disc.renderOrder = -group.children.length;
    disc.position.z = group.children.length * 0.05;
    group.add(disc);
  }
  return group;
}
