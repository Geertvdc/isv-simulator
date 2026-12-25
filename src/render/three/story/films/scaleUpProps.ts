import * as THREE from 'three';
import { type KitMaterials, ModelBuilder, tint } from '../../kit';
import { cherryTree } from '../../setDressing/midRise';
import { deskBoxStack, heldBalloon, toteBag } from '../../setDressing/hypergrowth';
import { segfaultCat } from '../../setDressing/onCall';
import { finishedTower } from '../../setDressing/hotDesking';
import { CARDBOARD, DARK, LEAF, LEAF_LIGHT, STEEL, WHITE, WOOD } from '../../setDressing/shared';
import {
  MARKER,
  YOTTA_VIOLET,
  board,
  laptop,
  modelGroup,
  oneTicket,
  piece,
  shine,
  writing,
} from '../props';
import type { Holdable } from '../types';

/** What chapter 3's pictures bring along. */

/** One request, in both hands. */
export const TICKET: Holdable = { make: oneTicket, reach: 0.5, lift: 0.6, size: 1.15 };

/** A cherry tree's crown outside the glass, from a floor up. */
export const blossom = (materials: KitMaterials): THREE.Group =>
  piece(cherryTree.model(1), materials);

/** A moving box with laptops on it for a desk, `paint`ed with whose it is. */
function boxDesk(
  materials: KitMaterials,
  laptops: readonly { x: number; z: number; size: number }[],
  paint: (ctx: CanvasRenderingContext2D) => void,
): THREE.Group {
  const group = modelGroup(
    new ModelBuilder()
      .box(0.78, 0.5, 0.46, CARDBOARD, { at: [0, 0.25, 0] }, 0.01)
      .box(0.79, 0.012, 0.09, 0xe6c48c, { at: [0, 0.505, 0] }, 0),
    materials,
  );
  for (const { x, z, size } of laptops) {
    const top = laptop(materials);
    top.position.set(x, 0.51, z);
    top.scale.setScalar(size);
    group.add(top);
  }
  const label = board(0.64, 0.32, (ctx, cw, ch) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cw, ch);
    ctx.textAlign = 'center';
    paint(ctx);
  });
  label.position.set(0, 0.25, 0.235);
  label.rotation.z = -0.04;
  group.add(label);
  return group;
}

/** The founders' desk. */
export const founderDesk = (materials: KitMaterials): THREE.Group =>
  boxDesk(materials, [{ x: 0, z: 0, size: 1 }], (ctx) => {
    writing(ctx, [{ text: 'FOUNDERS', x: 0.5, y: 0.53, size: 0.4, color: YOTTA_VIOLET }]);
  });

/** The same desk, forty people later. */
export const everybodysDesk = (materials: KitMaterials): THREE.Group =>
  boxDesk(
    materials,
    [
      { x: -0.2, z: -0.02, size: 0.85 },
      { x: 0.2, z: -0.02, size: 0.85 },
    ],
    (ctx) => {
      const { width, height } = ctx.canvas;
      writing(ctx, [
        { text: 'FOUNDERS', x: 0.5, y: 0.28, size: 0.28, color: YOTTA_VIOLET },
        { text: 'EVERYONE', x: 0.5, y: 0.71, size: 0.36, color: '#d0342c' },
      ]);
      ctx.fillStyle = '#d0342c';
      ctx.fillRect(width * 0.1, height * 0.26, width * 0.8, height * 0.05);
    },
  );

/** The plate on Derek's glass. */
export function derekPlate(materials: KitMaterials): THREE.Group {
  const [w, h] = [1.5, 0.42];
  const group = modelGroup(
    new ModelBuilder().box(w + 0.06, h + 0.06, 0.04, 0xc8a24a, { at: [0, 0, 0] }, 0.01),
    materials,
  );
  const face = board(w, h, (ctx, cw, ch) => {
    ctx.fillStyle = '#1f2a3c';
    ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = '#f0d48a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold ${ch * 0.7}px Georgia, serif`;
    ctx.fillText('DEREK', cw / 2, ch * 0.55);
  });
  face.position.z = 0.024;
  group.add(face);
  return group;
}

/** Derek's hiring plan on an easel: how many people there are, and how many there will be. */
export function hiringPlan(materials: KitMaterials): THREE.Group {
  const [w, h] = [1.7, 1.2];
  const y = 1.06;
  const group = modelGroup(
    new ModelBuilder()
      .box(w + 0.08, h + 0.08, 0.05, STEEL, { at: [0, y, 0] }, 0.01)
      .box(0.05, 1.7, 0.05, DARK, { at: [-0.6, 0.82, -0.14], rot: [0.14, 0, 0] }, 0)
      .box(0.05, 1.7, 0.05, DARK, { at: [0.6, 0.82, -0.14], rot: [0.14, 0, 0] }, 0)
      .box(w * 0.9, 0.05, 0.1, WOOD, { at: [0, y - h / 2 - 0.05, 0.04] }, 0),
    materials,
  );
  const face = board(w, h, (ctx, cw, ch) => {
    ctx.fillStyle = '#f7f8f4';
    ctx.fillRect(0, 0, cw, ch);
    writing(ctx, [
      { text: 'HIRING PLAN', x: 0.07, y: 0.12, size: 0.15, color: '#d0342c' },
      { text: 'now', x: 0.14, y: 0.92, size: 0.1 },
      { text: 'Monday', x: 0.58, y: 0.92, size: 0.1 },
    ]);
    ctx.strokeStyle = '#20304a';
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.lineWidth = ch * 0.018;
    ctx.beginPath();
    ctx.moveTo(cw * 0.09, ch * 0.26);
    ctx.lineTo(cw * 0.09, ch * 0.84);
    ctx.lineTo(cw * 0.94, ch * 0.84);
    ctx.stroke();
    // Flat until today, and then straight up.
    ctx.strokeStyle = YOTTA_VIOLET;
    ctx.fillStyle = YOTTA_VIOLET;
    ctx.lineWidth = ch * 0.05;
    ctx.beginPath();
    ctx.moveTo(cw * 0.13, ch * 0.76);
    ctx.lineTo(cw * 0.55, ch * 0.72);
    ctx.quadraticCurveTo(cw * 0.7, ch * 0.7, cw * 0.74, ch * 0.36);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cw * 0.755, ch * 0.22);
    ctx.lineTo(cw * 0.69, ch * 0.39);
    ctx.lineTo(cw * 0.8, ch * 0.4);
    ctx.fill();
    ctx.font = `bold ${ch * 0.17}px ${MARKER}`;
    ctx.fillText('x2', cw * 0.81, ch * 0.31);
  });
  face.position.set(0, y, 0.028);
  group.add(face);
  return group;
}

/** The welcome pack, in both hands. */
export const TOTE: Holdable = {
  make: (materials) => {
    const bag = piece(toteBag.model(0), materials);
    const logo = board(0.17, 0.15, (ctx, cw, ch) => {
      ctx.fillStyle = YOTTA_VIOLET;
      ctx.fillRect(0, 0, cw, ch);
      ctx.textAlign = 'center';
      writing(ctx, [{ text: 'HI!', x: 0.5, y: 0.52, size: 0.62, color: '#ffffff' }]);
    });
    logo.position.set(0, -0.19, 0.046);
    bag.add(logo);
    return bag;
  },
  reach: 0.4,
  lift: 0.66,
  size: 1.35,
};

/** Their welcome balloon, by its ribbon. */
export const BALLOON: Holdable = {
  make: (materials) => piece(heldBalloon.model(0), materials),
  reach: 0.34,
  lift: 0.58,
  size: 1.3,
};

/** A violet umbrella over whoever holds its handle in front of them. */
export const UMBRELLA: Holdable = {
  make: (materials) => {
    const color = 0x8a64d8;
    const b = new ModelBuilder()
      .cylinder(0.012, 0.012, 1.15, STEEL, { at: [0, 0.5, -0.14], rot: [-0.2, 0, 0] }, 8)
      .cylinder(0.022, 0.022, 0.16, DARK, { at: [0, 0, -0.03], rot: [-0.2, 0, 0] }, 8)
      .cone(0.62, 0.26, color, { at: [0, 1.06, -0.25], rot: [-0.1, 0, 0] }, 8)
      .cone(0.63, 0.05, tint(color, -0.2), { at: [0, 0.95, -0.24], rot: [-0.1, 0, 0] }, 8);
    return modelGroup(b, materials);
  },
  reach: 0.34,
  lift: 0.58,
  size: 1.1,
};

/** Three desks, still flat. */
export const flatDesks = (materials: KitMaterials): THREE.Group =>
  piece(deskBoxStack.model(2), materials);

/** How far the rain falls before it starts again, and how fast, a second. */
const RAIN = { high: 4, fall: 9, drops: 420 } as const;

/** Rain over eight by five tiles round the origin: the level's own falls only in a round. */
export function rain(): THREE.Group {
  const points: number[] = [];
  for (let i = 0; i < RAIN.drops; i++) {
    const at = (k: number): number => {
      const n = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
      return n - Math.floor(n);
    };
    const [x, y, z] = [(at(1) - 0.5) * 11, at(2) * RAIN.high, (at(3) - 0.5) * 6];
    // Twice, one above the other, so that a jump back up doesn't show.
    for (const up of [0, RAIN.high]) points.push(x, y + up, z, x + 0.035, y + up + 0.22, z);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  const lines = new THREE.LineSegments(
    geometry,
    new THREE.LineBasicMaterial({ color: 0xdce8f2, transparent: true, opacity: 0.42 }),
  );
  lines.frustumCulled = false;
  const group = new THREE.Group();
  group.add(lines);
  lines.onBeforeRender = () => {
    lines.position.y = -(((performance.now() / 1000) * RAIN.fall) % RAIN.high);
  };
  return group;
}

/**
 * The mail chute's mouth, dressed up for a close-up: a hopper with a hazard
 * rim, wide open, and a board over it that says which way it goes.
 */
export function chuteMouth(materials: KitMaterials): THREE.Group {
  const b = new ModelBuilder()
    .box(1.0, 0.5, 0.62, 0x8e7dbe, { at: [0, 0.25, 0] }, 0.02)
    .box(1.02, 0.06, 0.64, DARK, { at: [0, 0.03, 0] }, 0)
    // The hole, and its sides, higher at the back.
    .box(0.86, 0.02, 0.5, 0x121318, { at: [0, 0.505, 0] }, 0)
    .box(1.04, 0.2, 0.08, DARK, { at: [0, 0.6, -0.29] }, 0.01);
  // The rim in yellow and black, along the front and down both sides.
  for (let k = 0; k < 8; k++)
    b.box(0.13, 0.09, 0.09, k % 2 ? DARK : 0xf2b521, { at: [-0.455 + k * 0.13, 0.53, 0.29] }, 0);
  for (const x of [-0.475, 0.475])
    for (let k = 0; k < 4; k++)
      b.box(0.09, 0.09, 0.13, k % 2 ? 0xf2b521 : DARK, { at: [x, 0.53, 0.18 - k * 0.13] }, 0);
  for (const x of [-0.5, 0.5]) b.box(0.05, 1.5, 0.05, STEEL, { at: [x, 0.75, -0.33] }, 0);
  const [w, h] = [1.3, 0.72];
  b.box(w + 0.07, h + 0.07, 0.04, CARDBOARD, { at: [0, 1.76, -0.31] }, 0.01);
  const group = modelGroup(b, materials);
  const face = board(w, h, (ctx, cw, ch) => {
    ctx.fillStyle = '#f7f8f4';
    ctx.fillRect(0, 0, cw, ch);
    ctx.textAlign = 'center';
    writing(ctx, [{ text: 'DOWN', x: 0.5, y: 0.28, size: 0.42, color: YOTTA_VIOLET }]);
    ctx.fillStyle = '#d0342c';
    ctx.fillRect(cw * 0.45, ch * 0.52, cw * 0.1, ch * 0.2);
    ctx.beginPath();
    ctx.moveTo(cw * 0.37, ch * 0.7);
    ctx.lineTo(cw * 0.63, ch * 0.7);
    ctx.lineTo(cw * 0.5, ch * 0.95);
    ctx.fill();
  });
  face.position.set(0, 1.76, -0.285);
  group.add(face);
  return group;
}

/** A ticket on its way down, nose first, and the air it leaves behind. */
export function fallingTicket(materials: KitMaterials): THREE.Group {
  const lines = new ModelBuilder();
  for (const [x, y, l] of [
    [-0.16, 0.35, 0.12],
    [0.01, 0.35, 0.1],
    [0.17, 0.34, 0.12],
  ] as const)
    lines.box(0.022, l, 0.012, WHITE, { at: [x, y, 0] }, 0);
  const group = modelGroup(lines, materials);
  const ticket = oneTicket(materials);
  ticket.rotation.set(1.15, 0, 0.12);
  group.add(ticket);
  return group;
}

/** Segfault as the chapter's levels have the cat: a grey tabby, asleep. */
export const segfault = (materials: KitMaterials): THREE.Group =>
  piece(segfaultCat.model(0), materials);

/** A laptop on the edge of a big plant's pot. */
export function plantDesk(materials: KitMaterials): THREE.Group {
  const b = new ModelBuilder()
    .cylinder(0.3, 0.22, 0.5, 0xb8623c, { at: [0, 0.25, 0] }, 24)
    .torus(0.3, 0.03, 0xa05030, { at: [0, 0.49, 0], rot: [Math.PI / 2, 0, 0] })
    .cylinder(0.28, 0.28, 0.02, 0x4a3424, { at: [0, 0.485, 0] }, 24)
    .cylinder(0.02, 0.025, 0.5, WOOD, { at: [-0.27, 0.72, 0.06], rot: [0, 0, 0.25] }, 8);
  for (const [x, y, r] of [
    [-0.44, 0.86, 0.13],
    [-0.32, 1.04, 0.15],
    [-0.5, 1.12, 0.12],
  ] as const)
    b.sphere(r, r === 0.15 ? LEAF_LIGHT : LEAF, { at: [x, y, 0.06] }, [1, 0.8, 1]);
  const group = modelGroup(b, materials);
  const top = laptop(materials);
  top.position.set(0.08, 0.53, -0.02);
  top.rotation.z = -0.05;
  group.add(top);
  return group;
}

/** A laptop balanced on a traffic cone from the stairs. */
export function coneDesk(materials: KitMaterials): THREE.Group {
  const group = modelGroup(
    new ModelBuilder()
      .box(0.42, 0.04, 0.42, 0xe8641e, { at: [0, 0.02, 0] }, 0.01)
      .cylinder(0.035, 0.17, 0.5, 0xf0742a, { at: [0, 0.28, 0] }, 24)
      .cylinder(0.082, 0.113, 0.11, 0xf4f2ec, { at: [0, 0.3, 0] }, 24),
    materials,
  );
  const top = laptop(materials);
  top.position.y = 0.53;
  top.rotation.z = 0.07;
  group.add(top);
  return group;
}

/** A laptop, small enough for a lap. */
export const LAP_LAPTOP: Holdable = { make: laptop, reach: 0.4, lift: 0.18, size: 0.8 };

/** A block of lockers on its side: somewhere to sit. */
export function lowLocker(materials: KitMaterials): THREE.Group {
  const b = new ModelBuilder().box(1.3, 0.5, 0.5, 0x8a8f96, { at: [0, 0.25, 0] }, 0.015);
  for (const [x, color] of [
    [-0.43, 0x8a64d8],
    [0, 0x9aa0a8],
    [0.43, 0x8a64d8],
  ] as const)
    b.box(0.39, 0.42, 0.02, color, { at: [x, 0.25, 0.255] }, 0).box(
      0.1,
      0.05,
      0.02,
      WHITE,
      { at: [x, 0.36, 0.268] },
      0,
    );
  return modelGroup(b, materials);
}

/** The desk-booking kiosk, which has had enough. */
export function bookingKiosk(materials: KitMaterials): THREE.Group {
  const [w, h] = [1.0, 1.1];
  const y = 1.05;
  const group = modelGroup(
    new ModelBuilder()
      .box(w + 0.1, h + 0.1, 0.09, DARK, { at: [0, y, 0] }, 0.02)
      .box(0.14, 0.6, 0.08, STEEL, { at: [0, 0.25, -0.02] }, 0)
      .box(0.7, 0.05, 0.45, STEEL, { at: [0, 0.025, 0] }, 0.01),
    materials,
  );
  const face = board(w, h, (ctx, cw, ch) => {
    const text = (words: string, at: number, size: number, color = '#ffffff'): void => {
      ctx.fillStyle = color;
      ctx.font = `bold ${ch * size}px system-ui, sans-serif`;
      ctx.fillText(words, cw / 2, ch * at);
    };
    ctx.fillStyle = '#d0342c';
    ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = '#8e1f1a';
    ctx.fillRect(0, 0, cw, ch * 0.18);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    text('DESK BOOKING', 0.095, 0.1);
    text('!', 0.46, 0.5);
    text('Desks free: 0', 0.78, 0.1);
    text('Booked by: Prod', 0.91, 0.08, '#ffd0c8');
  });
  shine(face);
  face.position.set(0, y, 0.05);
  group.add(face);
  return group;
}

/** The end of the stairs, for now. */
export function stairsClosed(materials: KitMaterials): THREE.Group {
  const b = new ModelBuilder();
  for (const x of [-0.55, 0.55])
    b.box(0.06, 0.95, 0.06, STEEL, { at: [x, 0.475, 0] }, 0).box(0.1, 0.04, 0.5, STEEL, {
      at: [x, 0.02, 0],
    });
  const group = modelGroup(b, materials);
  const face = board(1.3, 0.56, (ctx, cw, ch) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cw, ch);
    // Red and white along the bottom, as on the tape.
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, ch * 0.76, cw, ch * 0.24);
    ctx.clip();
    ctx.fillStyle = '#d0342c';
    for (let x = -ch; x < cw + ch; x += ch * 0.36) {
      ctx.beginPath();
      ctx.moveTo(x, ch);
      ctx.lineTo(x + ch * 0.18, ch);
      ctx.lineTo(x + ch * 0.42, ch * 0.76);
      ctx.lineTo(x + ch * 0.24, ch * 0.76);
      ctx.fill();
    }
    ctx.restore();
    ctx.textAlign = 'center';
    writing(ctx, [
      { text: 'STAIRS', x: 0.5, y: 0.2, size: 0.32 },
      { text: 'CLOSED', x: 0.5, y: 0.54, size: 0.36, color: '#d0342c' },
    ]);
  });
  face.position.set(0, 0.72, 0.035);
  group.add(face);
  return group;
}

/** The finished tower across the street, near enough to want it. */
export function towerToLet(materials: KitMaterials): THREE.Group {
  const group = piece(finishedTower(3.4, 1.6, 25, 0.24).model(0), materials);
  const banner = board(
    2.9,
    0.95,
    (ctx, cw, ch) => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, cw, ch);
      ctx.strokeStyle = '#d0342c';
      ctx.lineWidth = ch * 0.07;
      ctx.strokeRect(ch * 0.06, ch * 0.06, cw - ch * 0.12, ch * 0.88);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#d0342c';
      ctx.font = `bold ${ch * 0.68}px system-ui, sans-serif`;
      ctx.fillText('TO LET', cw / 2, ch * 0.54);
    },
    256,
  );
  banner.position.set(0, 4.75, 0.12);
  group.add(banner);
  return group;
}
