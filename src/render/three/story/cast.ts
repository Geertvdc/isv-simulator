import * as THREE from 'three';
import { type Character, createManager } from '../Characters';
import { type KitMaterials, ModelBuilder, tint } from '../kit';
import { COLOR } from '../palette';
import { INK, WHITE } from '../setDressing/shared';

/**
 * The story's own cast, besides the players' founders. Those of one chapter
 * only stand with its films (`films/`); these come back.
 */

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

/** Derek, YOTTA's first manager: as he wanders the office in Scale-Up, with sleeves. */
export function createDerek(materials: KitMaterials): StoryPerson {
  return withSleeves(createManager(materials), 0x4a5266, materials, { x: 0.27, y: 0.54, z: 0 });
}

/** Someone built for close-ups: sleeves join their hands to their shoulders. */
export interface StoryPerson extends Character {
  sleeves: readonly [THREE.Mesh, THREE.Mesh];
  /** The right shoulder; the left one mirrors it. */
  shoulder: { x: number; y: number; z: number };
}

const SHOULDER = { x: 0.18, y: 0.5, z: 0.01 } as const;
const UP = new THREE.Vector3(0, 1, 0);

/** Stretches the sleeves, if they have any, from the shoulders to wherever the pose put the hands. */
export function reachSleeves(person: Character | StoryPerson): void {
  if (!('sleeves' in person)) return;
  const { sleeves, shoulder: at, leftHand, rightHand } = person;
  for (const [sleeve, hand, side] of [
    [sleeves[0], leftHand, -1],
    [sleeves[1], rightHand, 1],
  ] as const) {
    const shoulder = new THREE.Vector3(side * at.x, at.y, at.z);
    const reach = hand.position.clone().sub(shoulder);
    sleeve.position.copy(shoulder).addScaledVector(reach, 0.5);
    sleeve.scale.set(1, reach.length(), 1);
    sleeve.quaternion.setFromUnitVectors(UP, reach.normalize());
  }
}

/** Gives anyone from a round (`createManager`, `createExtra`) sleeves for a close-up. */
export function withSleeves(
  person: Character,
  color: number,
  materials: KitMaterials,
  shoulder: StoryPerson['shoulder'] = SHOULDER,
): StoryPerson {
  const arm = new ModelBuilder().cylinder(0.055, 0.075, 1, color, {}, 12).build().body;
  const mesh = (): THREE.Mesh => {
    const m = new THREE.Mesh(arm, materials.body);
    m.castShadow = m.receiveShadow = true;
    return m;
  };
  const sleeves = [mesh(), mesh()] as const;
  person.root.add(...sleeves);
  return { ...person, sleeves, shoulder, geometries: [...person.geometries, arm] };
}

/** Torso, head and hands as the few meshes `applyPose` moves. */
export function person(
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
  root.add(bodyGroup, leftHand, rightHand);
  return withSleeves(
    {
      root,
      body: bodyGroup,
      head: headGroup,
      leftHand,
      rightHand,
      scale: 1.22,
      geometries: [body, head, hand],
    },
    sleeve,
    materials,
  );
}
