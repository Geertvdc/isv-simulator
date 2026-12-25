import * as THREE from 'three';
import type { Character } from '../Characters';
import { type KitMaterials, ModelBuilder, tint } from '../kit';
import { COLOR } from '../palette';
import { CARDBOARD, DARK, INK, LEAF, LEAF_LIGHT, STEEL, WHITE, WOOD } from '../setDressing/shared';

/**
 * What the story shots bring to a level's own world: Mom, the cardboard
 * YOTTA sign, the plan, Prod the plant. Only the comic page and the crew's
 * line-up show them, never a round, so they can carry real lettering (a
 * canvas texture), which would be too small to read from the round's camera.
 */

const YOTTA_VIOLET = '#7a3cf0';
const MARKER = '"Marker Felt", "Comic Sans MS", "Chalkboard SE", cursive';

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
function board(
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

/**
 * Mom: the first customer. Silver bun, round glasses, a flowery apron over
 * a teal cardigan and slippers, so nobody takes her for a developer. The same few
 * meshes as the office people, so `applyPose` moves her.
 */
export function createMom(materials: KitMaterials): StoryPerson {
  const skin = COLOR.skinLight;
  const cardigan = 0x2f8f8a;
  const apron = 0xfff0dc;
  const hair = 0xc9c4cc;
  const torso = new ModelBuilder()
    // Skirt, legs and slippers.
    .cylinder(0.2, 0.29, 0.26, 0x5a4a78, { at: [0, 0.2, 0] }, 20)
    .cylinder(0.05, 0.05, 0.12, skin, { at: [-0.09, 0.06, 0] })
    .cylinder(0.05, 0.05, 0.12, skin, { at: [0.09, 0.06, 0] })
    .sphere(0.075, 0xe88aa8, { at: [-0.09, 0.03, 0.04] }, [0.9, 0.6, 1.5])
    .sphere(0.075, 0xe88aa8, { at: [0.09, 0.03, 0.04] }, [0.9, 0.6, 1.5])
    .capsule(0.215, 0.13, cardigan, { at: [0, 0.41, 0] })
    // The apron: bib, skirt and a pocket, its strings round the waist.
    .box(0.25, 0.2, 0.04, apron, { at: [0, 0.45, 0.2] }, 0.015)
    .box(0.36, 0.24, 0.05, apron, { at: [0, 0.24, 0.235], rot: [-0.12, 0, 0] }, 0.02)
    .torus(0.215, 0.018, apron, { at: [0, 0.36, 0], rot: [Math.PI / 2, 0, 0] })
    .box(0.16, 0.08, 0.02, 0xf4b8c4, { at: [0, 0.25, 0.268], rot: [-0.12, 0, 0] }, 0);
  for (const [x, y, z, c] of [
    [-0.13, 0.33, 0.255, 0xe8607a],
    [0.13, 0.31, 0.258, 0xf0b840],
    [-0.13, 0.17, 0.272, 0xf0b840],
    [0.13, 0.17, 0.272, 0xe8607a],
    [-0.07, 0.49, 0.222, 0xf0b840],
    [0.07, 0.43, 0.222, 0xe8607a],
  ] as const)
    torso.sphere(0.02, c, { at: [x, y, z] }, [1, 1, 0.4]);
  const r = 0.25;
  const head = new ModelBuilder()
    .sphere(r, skin, { at: [0, r * 0.9, 0] }, [1, 0.95, 1])
    .sphere(r * 1.07, hair, { at: [0, r * 1.14, -0.055] }, [1, 0.85, 0.95])
    .sphere(0.11, hair, { at: [0, r * 2.08, -0.1] })
    .sphere(0.085, hair, { at: [-0.13, r * 1.66, 0.13] }, [1.5, 0.6, 0.8])
    .sphere(0.085, hair, { at: [0.1, r * 1.7, 0.13] }, [1.7, 0.6, 0.8])
    // Round red glasses on big eyes, a smile, rosy cheeks, pearl earrings.
    .sphere(0.034, INK, { at: [-0.09, r * 1.0, r * 0.9] }, [0.85, 1.2, 0.6])
    .sphere(0.034, INK, { at: [0.09, r * 1.0, r * 0.9] }, [0.85, 1.2, 0.6])
    .sphere(0.011, WHITE, { at: [-0.08, r * 1.08, r * 1.0] })
    .sphere(0.011, WHITE, { at: [0.1, r * 1.08, r * 1.0] })
    .torus(0.066, 0.011, 0xc0392b, { at: [-0.09, r * 1.0, r * 0.97] })
    .torus(0.066, 0.011, 0xc0392b, { at: [0.09, r * 1.0, r * 0.97] })
    .box(0.05, 0.011, 0.011, 0xc0392b, { at: [0, r * 1.0, r * 1.0] }, 0)
    .sphere(0.03, tint(skin, -0.12), { at: [0, r * 0.8, r * 1.0] })
    .torus(0.06, 0.012, 0xa84848, { at: [0, r * 0.66, r * 0.93], rot: [0.2, 0, Math.PI] }, Math.PI)
    .sphere(0.04, 0xf0908a, { at: [-0.15, r * 0.7, r * 0.78] }, [1, 0.6, 0.5])
    .sphere(0.04, 0xf0908a, { at: [0.15, r * 0.7, r * 0.78] }, [1, 0.6, 0.5])
    .sphere(0.05, tint(skin, -0.1), { at: [-r, r * 0.85, 0] }, [0.5, 1, 0.8])
    .sphere(0.05, tint(skin, -0.1), { at: [r, r * 0.85, 0] }, [0.5, 1, 0.8])
    .sphere(0.02, WHITE, { at: [-r * 1.04, r * 0.62, 0.02] })
    .sphere(0.02, WHITE, { at: [r * 1.04, r * 0.62, 0.02] })
    .build().body;
  return person(torso, head, skin, cardigan, materials);
}

/** Someone built for close-ups: sleeves join their hands to their shoulders. */
export interface StoryPerson extends Character {
  sleeves: readonly [THREE.Mesh, THREE.Mesh];
}

const SHOULDER = { x: 0.18, y: 0.5, z: 0.01 } as const;
const UP = new THREE.Vector3(0, 1, 0);

/** Stretches the sleeves from the shoulders to wherever the pose put the hands. */
export function reachSleeves({ sleeves, leftHand, rightHand }: StoryPerson): void {
  for (const [sleeve, hand, side] of [
    [sleeves[0], leftHand, -1],
    [sleeves[1], rightHand, 1],
  ] as const) {
    const shoulder = new THREE.Vector3(side * SHOULDER.x, SHOULDER.y, SHOULDER.z);
    const reach = hand.position.clone().sub(shoulder);
    sleeve.position.copy(shoulder).addScaledVector(reach, 0.5);
    sleeve.scale.set(1, reach.length(), 1);
    sleeve.quaternion.setFromUnitVectors(UP, reach.normalize());
  }
}

/** Torso, head and hands as the few meshes `applyPose` moves. */
function person(
  torso: ModelBuilder,
  head: THREE.BufferGeometry,
  skin: number,
  sleeve: number,
  materials: KitMaterials,
): StoryPerson {
  const hand = new ModelBuilder().sphere(0.085, skin, {}, [1, 0.9, 1.1]).build().body;
  const body = torso.build().body;

  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.58;
  const mesh = (g: THREE.BufferGeometry): THREE.Mesh => {
    const m = new THREE.Mesh(g, materials.body);
    m.castShadow = m.receiveShadow = true;
    return m;
  };
  headGroup.add(mesh(head));
  bodyGroup.add(mesh(body), headGroup);
  const leftHand = mesh(hand);
  const rightHand = mesh(hand);
  const arm = new ModelBuilder().cylinder(0.055, 0.075, 1, sleeve, {}, 12).build().body;
  const sleeves = [mesh(arm), mesh(arm)] as const;
  root.add(bodyGroup, leftHand, rightHand, ...sleeves);
  return {
    root,
    sleeves,
    body: bodyGroup,
    head: headGroup,
    leftHand,
    rightHand,
    scale: 1.22,
    geometries: [body, head, hand, arm],
  };
}

/**
 * Rev, YOTTA's first hire, who reviews everything: a charcoal turtleneck,
 * thick square yellow glasses, a silver-blue bob and a red pen behind the ear.
 */
export function createRev(materials: KitMaterials): StoryPerson {
  const skin = COLOR.skinLight;
  const knit = 0x3c4252;
  const hair = 0x8fb0c8;
  const frame = 0xf2c230;
  const pen = 0xe0342c;
  const torso = new ModelBuilder()
    .capsule(0.075, 0.12, 0x8a7a62, { at: [-0.09, 0.14, 0] })
    .capsule(0.075, 0.12, 0x8a7a62, { at: [0.09, 0.14, 0] })
    .sphere(0.08, 0x2a2430, { at: [-0.09, 0.03, 0.04] }, [0.9, 0.6, 1.5])
    .sphere(0.08, 0x2a2430, { at: [0.09, 0.03, 0.04] }, [0.9, 0.6, 1.5])
    .capsule(0.2, 0.17, knit, { at: [0, 0.4, 0] })
    .torus(0.12, 0.045, tint(knit, 0.12), { at: [0, 0.6, 0.01], rot: [Math.PI / 2, 0, 0] })
    // Three more pens in a breast pocket.
    .box(0.12, 0.1, 0.02, tint(knit, 0.18), { at: [0.09, 0.42, 0.195] }, 0.005)
    .box(0.018, 0.07, 0.02, pen, { at: [0.055, 0.49, 0.195] }, 0)
    .box(0.018, 0.07, 0.02, frame, { at: [0.09, 0.485, 0.195] }, 0)
    .box(0.018, 0.07, 0.02, pen, { at: [0.125, 0.49, 0.195] }, 0);
  const r = 0.25;
  const eye = r * 1.0;
  const head = new ModelBuilder()
    .sphere(r, skin, { at: [0, r * 0.9, 0] }, [1, 0.95, 1])
    // A bob down to the jaw, its fringe just over the glasses.
    .sphere(r * 1.1, hair, { at: [0, r * 1.05, -0.08] }, [1.06, 1, 0.9])
    .sphere(r * 1.03, hair, { at: [0, r * 1.3, -0.025] }, [1.06, 0.82, 1])
    .capsule(0.06, 0.16, hair, { at: [-r * 0.96, r * 0.78, -0.02] })
    .capsule(0.06, 0.16, hair, { at: [r * 0.96, r * 0.78, -0.02] })
    .sphere(0.034, INK, { at: [-0.095, eye, r * 0.9] }, [0.85, 1.1, 0.6])
    .sphere(0.034, INK, { at: [0.095, eye, r * 0.9] }, [0.85, 1.1, 0.6])
    .sphere(0.011, WHITE, { at: [-0.085, eye + 0.02, r * 1.0] })
    .sphere(0.011, WHITE, { at: [0.105, eye + 0.02, r * 1.0] });
  // Square glasses: four bars round each eye, and one eyebrow that has doubts.
  for (const side of [-1, 1]) {
    const x = side * 0.095;
    for (const [dx, dy, w, h] of [
      [0, 0.062, 0.15, 0.02],
      [0, -0.062, 0.15, 0.02],
      [-0.065, 0, 0.02, 0.13],
      [0.065, 0, 0.02, 0.13],
    ] as const)
      head.box(w, h, 0.02, frame, { at: [x + dx, eye + dy, r * 1.0] }, 0);
    head.box(
      0.1,
      0.02,
      0.02,
      tint(hair, -0.45),
      { at: [x, eye + (side > 0 ? 0.125 : 0.1), r * 1.0], rot: [0, 0, side > 0 ? 0.25 : 0] },
      0,
    );
  }
  head
    .sphere(0.03, tint(skin, -0.12), { at: [0, r * 0.78, r * 1.0] })
    .box(0.1, 0.014, 0.014, 0xa84848, { at: [0.01, r * 0.55, r * 0.9], rot: [0, 0, 0.1] }, 0)
    .cylinder(0.014, 0.014, 0.26, pen, { at: [r * 1.32, r * 1.2, 0.06], rot: [1.25, 0, 0] }, 8);
  return person(torso, head.build().body, skin, knit, materials);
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
function writing(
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
  // A screen shines by itself.
  if (face.material instanceof THREE.MeshStandardMaterial && face.material.map) {
    const lit = new THREE.MeshBasicMaterial({ map: face.material.map, toneMapped: false });
    face.material.dispose();
    face.material = lit;
  }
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
