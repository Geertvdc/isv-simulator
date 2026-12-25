import * as THREE from 'three';
import { type KitMaterials, type Model, ModelBuilder, tint } from '../kit';
import { COLOR } from '../palette';
import { boxStack, catLoaf } from '../setDressing/suburb';
import { CARDBOARD, DARK, LEAF, LEAF_LIGHT, STEEL, WHITE, WOOD } from '../setDressing/shared';
import { ticketModel } from '../ticketModels';
import type { Holdable } from './types';

/**
 * What the story shots bring to a level's own world: the cardboard YOTTA
 * sign, the plan, Prod the plant. A chapter's own props stand with its films. Only the comic page and the crew's
 * line-up show them, never a round, so they can carry real lettering (a
 * canvas texture), which would be too small to read from the round's camera.
 */

export const YOTTA_VIOLET = '#7a3cf0';
export const MARKER = '"Marker Felt", "Comic Sans MS", "Chalkboard SE", cursive';

/** A kit model as meshes in a group, casting shadows. */
export function modelGroup(b: ModelBuilder, materials: KitMaterials): THREE.Group {
  const { body, glow, glass } = b.build();
  const group = new THREE.Group();
  for (const [geometry, material] of [
    [body, materials.body],
    [glow, materials.glow],
    [glass, materials.glass],
  ] as const) {
    if (!geometry) continue;
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}

/** A flat board `w` × `h` facing +z whose front `paint` draws at `px` pixels a unit. */
export function board(
  w: number,
  h: number,
  paint: (ctx: CanvasRenderingContext2D, width: number, height: number) => void,
  px = 512,
): THREE.Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * px);
  canvas.height = Math.round(h * px);
  const ctx = canvas.getContext('2d');
  if (ctx) paint(ctx, canvas.width, canvas.height);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({ map, roughness: 0.9 }),
  );
  mesh.receiveShadow = true;
  return mesh;
}

/** The first YOTTA sign: marker pen on the side of a moving box. */
export function yottaSign(materials: KitMaterials): THREE.Group {
  const [w, h] = [1.5, 0.62];
  const group = modelGroup(
    new ModelBuilder()
      .box(w, h, 0.05, CARDBOARD, { at: [0, h / 2, 0] }, 0.01)
      .box(0.05, h + 0.55, 0.04, WOOD, { at: [-0.5, 0.05, -0.05] }, 0)
      .box(0.05, h + 0.55, 0.04, WOOD, { at: [0.5, 0.05, -0.05] }, 0),
    materials,
  );
  const face = board(w * 0.98, h * 0.96, (ctx, cw, ch) => {
    ctx.fillStyle = '#c89a62';
    ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = 'rgba(255,240,210,0.5)';
    ctx.fillRect(0, ch * 0.02, cw, ch * 0.09);
    ctx.fillStyle = YOTTA_VIOLET;
    ctx.font = `bold ${ch * 0.74}px ${MARKER}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Each letter a little crooked, as you'd write it yourself.
    ['Y', 'O', 'T', 'T', 'A'].forEach((c, i) => {
      ctx.save();
      ctx.translate(cw * (0.15 + i * 0.175), ch * (0.55 + (i % 2 ? 0.04 : -0.02)));
      ctx.rotate((i % 2 ? 1 : -1) * 0.06);
      ctx.fillText(c, 0, 0);
      ctx.restore();
    });
  });
  face.position.set(0, h / 2, 0.028);
  group.add(face);
  return group;
}

/** The plan: a whiteboard with the whole strategy on it. */
export function planBoard(materials: KitMaterials): THREE.Group {
  const [w, h] = [1.15, 0.8];
  const y = 0.98;
  const group = modelGroup(
    new ModelBuilder()
      .box(w + 0.08, h + 0.08, 0.05, STEEL, { at: [0, y, 0] }, 0.01)
      .box(0.05, 1.5, 0.05, DARK, { at: [-0.45, 0.72, -0.12], rot: [0.14, 0, 0] }, 0)
      .box(0.05, 1.5, 0.05, DARK, { at: [0.45, 0.72, -0.12], rot: [0.14, 0, 0] }, 0),
    materials,
  );
  const face = board(w, h, (ctx, cw, ch) => {
    ctx.fillStyle = '#f7f8f4';
    ctx.fillRect(0, 0, cw, ch);
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#d0342c';
    ctx.font = `bold ${ch * 0.17}px ${MARKER}`;
    ctx.fillText('THE PLAN', cw * 0.08, ch * 0.14);
    ctx.fillRect(cw * 0.08, ch * 0.24, cw * 0.5, ch * 0.015);
    ctx.fillStyle = '#20304a';
    ctx.font = `bold ${ch * 0.19}px ${MARKER}`;
    ['1. Build it', '2. ???', '3. Profit'].forEach((line, i) => {
      ctx.fillText(line, cw * 0.08, ch * (0.4 + i * 0.23));
    });
  });
  face.position.set(0, y, 0.028);
  group.add(face);
  return group;
}

/** Prod, the office plant: a cutting in a coffee mug. */
export function prodCutting(materials: KitMaterials): THREE.Group {
  return modelGroup(
    new ModelBuilder()
      .cylinder(0.075, 0.065, 0.14, WHITE, { at: [0, 0.07, 0] })
      .torus(0.045, 0.014, WHITE, { at: [0.085, 0.07, 0], rot: [0, 0, Math.PI / 2] })
      .cylinder(0.068, 0.068, 0.01, 0x4a3424, { at: [0, 0.137, 0] })
      .cylinder(0.008, 0.01, 0.16, LEAF, { at: [0, 0.21, 0] }, 6)
      .sphere(0.06, LEAF, { at: [-0.05, 0.27, 0], rot: [0, 0, 0.7] }, [1, 0.35, 0.6])
      .sphere(0.06, LEAF_LIGHT, { at: [0.05, 0.3, 0.01], rot: [0, 0, -0.6] }, [1, 0.35, 0.6]),
    materials,
  );
}

/** A laptop, open, its screen toward -z (whoever types on it stands at -z). */
export function laptop(materials: KitMaterials, glow: number = COLOR.codeGreen): THREE.Group {
  return modelGroup(
    new ModelBuilder()
      .box(0.4, 0.02, 0.27, STEEL, { at: [0, 0.01, 0] }, 0)
      .box(0.34, 0.006, 0.14, DARK, { at: [0, 0.022, -0.03] }, 0)
      .box(0.4, 0.27, 0.016, STEEL, { at: [0, 0.14, 0.17], rot: [0.3, 0, 0] }, 0)
      .screen(0.35, 0.22, glow, { at: [0, 0.145, 0.155], rot: [0.3, Math.PI, 0] }),
    materials,
  );
}

/** The kitchen clock: twenty to six, and six is dinner. */
export function dinnerClock(materials: KitMaterials): THREE.Group {
  const group = modelGroup(
    new ModelBuilder().cylinder(0.3, 0.3, 0.06, 0xc0392b, { rot: [Math.PI / 2, 0, 0] }, 32),
    materials,
  );
  const face = board(0.52, 0.52, (ctx, cw) => {
    const c = cw / 2;
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(0, 0, cw, cw);
    ctx.fillStyle = '#fffbe9';
    ctx.beginPath();
    ctx.arc(c, c, c, 0, Math.PI * 2);
    ctx.fill();
    // What's left until dinner, from twenty to the hour.
    ctx.fillStyle = '#ffb0a0';
    ctx.beginPath();
    ctx.moveTo(c, c);
    ctx.arc(c, c, c * 0.92, Math.PI * 0.8333, Math.PI * 1.5);
    ctx.fill();
    ctx.fillStyle = '#2a2436';
    for (let i = 0; i < 12; i++) {
      ctx.save();
      ctx.translate(c, c);
      ctx.rotate((i * Math.PI) / 6);
      ctx.fillRect(-cw * 0.012, -c * 0.92, cw * 0.024, cw * (i % 3 === 0 ? 0.09 : 0.05));
      ctx.restore();
    }
    ctx.strokeStyle = '#2a2436';
    ctx.lineCap = 'round';
    for (const [turn, length, width] of [
      [5.667 / 12, 0.5, 0.05],
      [40 / 60, 0.78, 0.034],
    ] as const) {
      const a = turn * Math.PI * 2 - Math.PI / 2;
      ctx.lineWidth = cw * width;
      ctx.beginPath();
      ctx.moveTo(c, c);
      ctx.lineTo(c + Math.cos(a) * c * length, c + Math.sin(a) * c * length);
      ctx.stroke();
    }
  });
  face.geometry.dispose();
  face.geometry = new THREE.CircleGeometry(0.26, 40);
  face.position.z = 0.032;
  // What the red part is about, on a note under it.
  const note = board(0.62, 0.2, (ctx, cw, ch) => {
    ctx.fillStyle = '#ffe58a';
    ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = '#c0392b';
    ctx.font = `bold ${ch * 0.7}px ${MARKER}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('DINNER!', cw / 2, ch * 0.54);
  });
  note.position.set(0, -0.36, 0.05);
  note.rotation.z = 0.05;
  group.add(face, note);
  return group;
}

/** Mom's angel cheque, the size they hand out on TV. The memo is the deal. */
export function bigCheque(materials: KitMaterials): THREE.Group {
  const [w, h] = [1.75, 0.8];
  const group = modelGroup(
    new ModelBuilder().box(w + 0.04, h + 0.04, 0.03, WHITE, { at: [0, h / 2, 0] }, 0.01),
    materials,
  );
  const face = board(w, h, (ctx, cw, ch) => {
    const text = (words: string, x: number, y: number, size: number, font = MARKER): void => {
      ctx.font = `bold ${ch * size}px ${font}`;
      ctx.fillText(words, cw * x, ch * y);
    };
    const rule = (x: number, y: number, width: number): void => {
      ctx.fillRect(cw * x, ch * y, cw * width, ch * 0.01);
    };
    ctx.fillStyle = '#dff3e4';
    ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = '#4f9a6c';
    ctx.lineWidth = ch * 0.025;
    ctx.strokeRect(ch * 0.04, ch * 0.04, cw - ch * 0.08, ch * 0.92);
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#2f6b48';
    text('BANK OF MOM', 0.05, 0.16, 0.12, 'sans-serif');
    text('PAY', 0.05, 0.45, 0.08, 'sans-serif');
    text('FOR', 0.05, 0.8, 0.08, 'sans-serif');
    rule(0.13, 0.55, 0.42);
    rule(0.13, 0.87, 0.5);
    rule(0.7, 0.87, 0.25);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cw * 0.6, ch * 0.3, cw * 0.35, ch * 0.28);
    ctx.fillStyle = YOTTA_VIOLET;
    text('YOTTA', 0.15, 0.43, 0.2);
    ctx.fillStyle = '#20304a';
    text('$500', 0.63, 0.45, 0.24);
    text('my garage back', 0.14, 0.78, 0.13);
    text('Mom', 0.74, 0.77, 0.16);
  });
  face.position.set(0, h / 2, 0.018);
  group.add(face);
  return group;
}

/** One closed moving box, held at the origin. */
export function movingBox(materials: KitMaterials): THREE.Group {
  return modelGroup(
    new ModelBuilder()
      .box(0.5, 0.36, 0.38, CARDBOARD, {}, 0.01)
      .box(0.52, 0.02, 0.08, tint(CARDBOARD, 0.25), { at: [0, 0.18, 0] }, 0)
      .box(0.08, 0.14, 0.01, tint(CARDBOARD, 0.25), { at: [0, 0.11, 0.193] }, 0),
    materials,
  );
}

/** A sheet of `lines` in marker pen, black unless a color is given. */
export function writing(
  ctx: CanvasRenderingContext2D,
  lines: readonly { text: string; x: number; y: number; size: number; color?: string }[],
): void {
  const { width, height } = ctx.canvas;
  ctx.textBaseline = 'middle';
  for (const { text, x, y, size, color } of lines) {
    ctx.fillStyle = color ?? '#20304a';
    ctx.font = `bold ${height * size}px ${MARKER}`;
    ctx.fillText(text, width * x, height * y);
  }
}

/** The builder's quote for walls, next to what's left of Mom's cheque. */
export function wallQuote(materials: KitMaterials): THREE.Group {
  const [w, h] = [1.3, 0.95];
  const y = 0.98;
  const group = modelGroup(
    new ModelBuilder()
      .box(w + 0.08, h + 0.08, 0.05, WOOD, { at: [0, y, 0] }, 0.01)
      .box(0.05, 1.5, 0.05, WOOD, { at: [-0.5, 0.72, -0.12], rot: [0.14, 0, 0] }, 0)
      .box(0.05, 1.5, 0.05, WOOD, { at: [0.5, 0.72, -0.12], rot: [0.14, 0, 0] }, 0),
    materials,
  );
  const face = board(w, h, (ctx, cw, ch) => {
    ctx.fillStyle = '#f7f8f4';
    ctx.fillRect(0, 0, cw, ch);
    writing(ctx, [
      { text: 'WALLS', x: 0.07, y: 0.17, size: 0.17 },
      { text: '$4,800', x: 0.56, y: 0.17, size: 0.17 },
      { text: 'WE HAVE', x: 0.07, y: 0.44, size: 0.15 },
      { text: '$212', x: 0.6, y: 0.44, size: 0.2, color: '#d0342c' },
      { text: 'NO WALLS!', x: 0.14, y: 0.8, size: 0.24, color: YOTTA_VIOLET },
    ]);
    ctx.fillStyle = '#20304a';
    ctx.fillRect(cw * 0.08, ch * 0.6, cw * 0.84, ch * 0.015);
    // The walls, struck through.
    ctx.strokeStyle = '#d0342c';
    ctx.lineWidth = ch * 0.03;
    ctx.beginPath();
    ctx.moveTo(cw * 0.05, ch * 0.2);
    ctx.lineTo(cw * 0.93, ch * 0.13);
    ctx.stroke();
  });
  face.position.set(0, y, 0.028);
  group.add(face);
  return group;
}

/** A code review on one long sheet, held up at the top and still unrolling over the floor. */
export function reviewScroll(materials: KitMaterials): THREE.Group {
  const [w, h] = [0.95, 1.12];
  const paper = 0xf6f4ea;
  const group = modelGroup(
    new ModelBuilder()
      .cylinder(0.035, 0.035, w + 0.12, WOOD, { at: [0, h + 0.03, 0], rot: [0, 0, Math.PI / 2] })
      .box(w, h, 0.012, paper, { at: [0, h / 2 + 0.02, 0] }, 0)
      .box(w, 0.012, 0.6, paper, { at: [0, 0.012, 0.3] }, 0)
      .cylinder(0.075, 0.075, w, paper, { at: [0, 0.08, 0.62], rot: [0, 0, Math.PI / 2] }, 20),
    materials,
  );
  const face = board(w, h, (ctx, cw, ch) => {
    ctx.fillStyle = '#f6f4ea';
    ctx.fillRect(0, 0, cw, ch);
    writing(ctx, [{ text: 'REVIEW', x: 0.08, y: 0.1, size: 0.13, color: '#d0342c' }]);
    ctx.fillStyle = '#d0342c';
    ctx.fillRect(cw * 0.08, ch * 0.175, cw * 0.84, ch * 0.012);
    // Code in grey, and what Rev thinks of it in red.
    ['Why?', 'No.', 'Rename!', 'Tests??', 'Typo'].forEach((note, i) => {
      const y = 0.26 + i * 0.155;
      ctx.fillStyle = '#a8b0bc';
      ctx.fillRect(cw * 0.08, ch * (y - 0.025), cw * (0.3 + (i % 3) * 0.06), ch * 0.03);
      ctx.fillRect(cw * 0.14, ch * (y + 0.035), cw * (0.22 + (i % 2) * 0.1), ch * 0.03);
      writing(ctx, [{ text: note, x: 0.54, y: y + 0.01, size: 0.1, color: '#d0342c' }]);
    });
  });
  face.position.set(0, h / 2 + 0.02, 0.008);
  group.add(face);
  return group;
}

/** The big screen with the mail on it that starts the next chapter. */
export function investorEmail(materials: KitMaterials): THREE.Group {
  const [w, h] = [2.3, 1.2];
  const y = 1.08;
  const group = modelGroup(
    new ModelBuilder()
      .box(w + 0.1, h + 0.1, 0.07, DARK, { at: [0, y, 0] }, 0.02)
      .box(0.08, 0.6, 0.06, STEEL, { at: [-0.7, 0.28, -0.03] }, 0)
      .box(0.08, 0.6, 0.06, STEEL, { at: [0.7, 0.28, -0.03] }, 0)
      .box(1.7, 0.05, 0.4, STEEL, { at: [0, 0.025, -0.02] }, 0.01),
    materials,
  );
  const face = board(w, h, (ctx, cw, ch) => {
    const text = (words: string, x: number, at: number, size: number, color: string): void => {
      ctx.fillStyle = color;
      ctx.font = `bold ${ch * size}px system-ui, sans-serif`;
      ctx.fillText(words, cw * x, ch * at);
    };
    ctx.fillStyle = '#f4f6fb';
    ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = YOTTA_VIOLET;
    ctx.fillRect(0, 0, cw, ch * 0.17);
    ctx.textBaseline = 'middle';
    text('Inbox (1)', 0.04, 0.09, 0.1, '#ffffff');
    text('From: an actual investor', 0.05, 0.28, 0.09, '#5a6478');
    text('Loved the', 0.05, 0.49, 0.18, '#20304a');
    text('demo video.', 0.05, 0.68, 0.18, '#20304a');
    text("Let's talk!", 0.05, 0.88, 0.18, YOTTA_VIOLET);
    ctx.font = `${ch * 0.42}px sans-serif`;
    ctx.fillText('💸', cw * 0.7, ch * 0.66);
  });
  shine(face);
  face.position.set(0, y, 0.04);
  group.add(face);
  return group;
}

/** The company sign, third edition: an A4 on the door, taped up in a hurry. */
export function yottaPrintout(): THREE.Group {
  const group = new THREE.Group();
  const sheet = board(0.5, 0.35, (ctx, cw, ch) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cw, ch);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = YOTTA_VIOLET;
    ctx.font = `bold ${ch * 0.46}px system-ui, sans-serif`;
    ctx.fillText('YOTTA', cw / 2, ch * 0.42);
    ctx.fillStyle = '#5a6478';
    ctx.font = `bold ${ch * 0.17}px system-ui, sans-serif`;
    ctx.fillText('reviews this way  →', cw / 2, ch * 0.8);
    ctx.fillStyle = 'rgba(230, 205, 130, 0.9)';
    ctx.fillRect(0, 0, cw * 0.12, ch * 0.1);
    ctx.fillRect(cw * 0.88, 0, cw * 0.12, ch * 0.1);
  });
  sheet.rotation.z = -0.07;
  group.add(sheet);
  return group;
}

/** A yoga mat, rolled up under someone's arms. */
export function yogaMat(materials: KitMaterials): THREE.Group {
  return modelGroup(
    new ModelBuilder()
      .cylinder(0.1, 0.1, 0.66, 0xe08aa8, { rot: [0, 0, Math.PI / 2] }, 20)
      .cylinder(0.05, 0.05, 0.665, 0xb05a80, { rot: [0, 0, Math.PI / 2] }, 14),
    materials,
  );
}

/** Makes a `board` a screen: it shines by itself. */
export function shine(face: THREE.Mesh): void {
  if (!(face.material instanceof THREE.MeshStandardMaterial) || !face.material.map) return;
  const lit = new THREE.MeshBasicMaterial({ map: face.material.map, toneMapped: false });
  face.material.dispose();
  face.material = lit;
}

/** A set piece from a level's surroundings, as a prop. */
export function piece(model: Model, materials: KitMaterials): THREE.Group {
  const group = new THREE.Group();
  for (const [geometry, material] of [
    [model.body, materials.body],
    [model.glow, materials.glow],
    [model.glass, materials.glass],
  ] as const) {
    if (!geometry?.getAttribute('position')) continue;
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = material === materials.body;
    group.add(mesh);
  }
  return group;
}

/** A pile of `count` requests, not quite straight. */
function tickets(materials: KitMaterials, count: number): THREE.Group {
  const group = new THREE.Group();
  for (let i = 0; i < count; i++) {
    const mesh = new THREE.Mesh(ticketModel('feature').body, materials.body);
    mesh.position.set(Math.sin(i * 2.3) * 0.03, i * 0.075, Math.cos(i * 1.7) * 0.02);
    mesh.rotation.y = Math.sin(i * 3.1) * 0.22;
    mesh.castShadow = true;
    group.add(mesh);
  }
  return group;
}

/** One request. */
export const oneTicket = (materials: KitMaterials): THREE.Group => tickets(materials, 1);
/** A pile of requests. */
export const ticketPile = (materials: KitMaterials): THREE.Group => tickets(materials, 3);
export const movingBoxes = (materials: KitMaterials): THREE.Group =>
  piece(boxStack.model(0), materials);
/** Segfault, asleep. */
export const sleepingCat = (materials: KitMaterials): THREE.Group =>
  piece(catLoaf.model(0), materials);

export const BOX: Holdable = { make: movingBox, reach: 0.5, lift: 0.62, size: 1.15 };
export const SIGN: Holdable = { make: yottaSign, reach: 0.52, lift: 0.22, size: 0.72 };
export const YOGA_MAT: Holdable = { make: yogaMat, reach: 0.42, lift: 0.6, size: 1 };
