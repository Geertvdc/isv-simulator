import type { Character } from '../../Characters';
import { type KitMaterials, ModelBuilder, tint } from '../../kit';
import { COLOR } from '../../palette';
import type { Pose } from '../../pose';
import { INK, WHITE } from '../../setDressing/shared';
import { person } from '../cast';

/** Who works on the campus: the designers, the two camps, and the interns who start it all again. */

const R = 0.25;
const BLACK = 0x2a2a32;
const FRONT_BLUE = 0x3a8ee6;
const BACK_GREEN = 0x35d07a;

/** Legs, shoes and a round top: what everybody here has under what makes them somebody. */
function body(top: number, trousers: number, shoes: number): ModelBuilder {
  return new ModelBuilder()
    .capsule(0.078, 0.12, trousers, { at: [-0.09, 0.14, 0] })
    .capsule(0.078, 0.12, trousers, { at: [0.09, 0.14, 0] })
    .sphere(0.08, shoes, { at: [-0.09, 0.03, 0.04] }, [0.9, 0.6, 1.5])
    .sphere(0.08, shoes, { at: [0.09, 0.03, 0.04] }, [0.9, 0.6, 1.5])
    .capsule(0.205, 0.16, top, { at: [0, 0.4, 0] });
}

/** A bare head with ears, nose, cheeks and a smile. */
function face(skin: number, eyes = true, smile = true): ModelBuilder {
  const b = new ModelBuilder()
    .sphere(R, skin, { at: [0, R * 0.9, 0] }, [1, 0.95, 1])
    .sphere(0.05, tint(skin, -0.1), { at: [-R, R * 0.85, 0] }, [0.5, 1, 0.8])
    .sphere(0.05, tint(skin, -0.1), { at: [R, R * 0.85, 0] }, [0.5, 1, 0.8])
    .sphere(0.03, tint(skin, -0.12), { at: [0, R * 0.78, R * 1.0] })
    .sphere(0.038, 0xf0908a, { at: [-0.15, R * 0.68, R * 0.78] }, [1, 0.6, 0.5])
    .sphere(0.038, 0xf0908a, { at: [0.15, R * 0.68, R * 0.78] }, [1, 0.6, 0.5]);

  if (smile)
    b.torus(
      0.055,
      0.011,
      0xa84848,
      { at: [0, R * 0.62, R * 0.92], rot: [0.2, 0, Math.PI] },
      Math.PI,
    );
  if (eyes)
    for (const x of [-0.09, 0.09])
      b.sphere(0.036, INK, { at: [x, R, R * 0.9] }, [0.85, 1.15, 0.6]).sphere(0.011, WHITE, {
        at: [x + 0.01, R * 1.08, R * 1.0],
      });
  return b;
}

/** A designer: black turtleneck, a tiny orange beanie, round glasses, a marker behind the ear. */
export function createDesigner(materials: KitMaterials): Character {
  const torso = body(BLACK, 0xd8d2c4, WHITE)
    .torus(0.12, 0.05, tint(BLACK, 0.12), { at: [0, 0.6, 0.01], rot: [Math.PI / 2, 0, 0] })
    .box(0.1, 0.1, 0.012, 0xffe15a, { at: [0.09, 0.44, 0.2], rot: [-0.1, 0, 0.08] }, 0);
  const head = face(COLOR.skinLight)
    .sphere(R * 1.02, 0x6a4a34, { at: [0, R * 1.02, -0.05] }, [1.02, 0.86, 0.95])
    .sphere(R * 0.86, 0xf07a2c, { at: [0, R * 1.62, -0.05] }, [1, 0.72, 1])
    .torus(R * 0.8, 0.035, tint(0xf07a2c, -0.12), {
      at: [0, R * 1.5, -0.04],
      rot: [Math.PI / 2, 0, 0],
    })
    .torus(0.07, 0.011, INK, { at: [-0.09, R, R * 0.97] })
    .torus(0.07, 0.011, INK, { at: [0.09, R, R * 0.97] })
    .box(0.04, 0.011, 0.011, INK, { at: [0, R, R] }, 0)
    .cylinder(
      0.02,
      0.02,
      0.24,
      0x7a3cf0,
      { at: [R * 1.12, R * 1.15, 0.05], rot: [1.25, 0, 0] },
      10,
    );
  return person(torso, head.build().body, COLOR.skinLight, BLACK, materials);
}

/** The other designer: a mustard smock over black, a high bun with a pencil in it. */
export function createArtDirector(materials: KitMaterials): Character {
  const skin = 0x9a6242;
  const smock = 0xe8b43a;
  const torso = body(smock, BLACK, 0xe0503c)
    .torus(0.12, 0.05, BLACK, { at: [0, 0.6, 0.01], rot: [Math.PI / 2, 0, 0] })
    .box(0.2, 0.1, 0.02, tint(smock, -0.12), { at: [0, 0.32, 0.205] }, 0.005)
    .box(0.02, 0.1, 0.02, 0x7a3cf0, { at: [-0.05, 0.39, 0.205] }, 0)
    .box(0.02, 0.1, 0.02, 0xe0342c, { at: [0, 0.4, 0.205] }, 0)
    .box(0.02, 0.1, 0.02, 0x2fa8a0, { at: [0.05, 0.385, 0.205] }, 0);
  const hair = 0x2c2026;
  const head = face(skin)
    .sphere(R * 1.04, hair, { at: [0, R * 1.14, -0.05] }, [1.02, 0.86, 0.95])
    .sphere(0.12, hair, { at: [0, R * 2.05, -0.06] })
    .cylinder(0.014, 0.014, 0.42, 0xffd23f, { at: [0, R * 2.05, -0.03], rot: [0, 0, 1.15] }, 8)
    .sphere(0.028, 0xffd23f, { at: [-R * 1.03, R * 0.6, 0.02] })
    .sphere(0.028, 0xffd23f, { at: [R * 1.03, R * 0.6, 0.02] });
  return person(torso, head.build().body, skin, smock, materials);
}

/** The front end: a spotless white hoodie, a blond quiff and sunglasses, because of the light mode. */
export function createFrontEnder(materials: KitMaterials): Character {
  const knit = 0xf2f5fa;
  const torso = body(knit, 0xc8d6ea, FRONT_BLUE)
    .torus(0.15, 0.05, 0xdce6f4, { at: [0, 0.57, -0.02], rot: [Math.PI / 2, 0, 0] })
    // An app icon, pixel perfect.
    .box(0.13, 0.13, 0.02, FRONT_BLUE, { at: [0, 0.42, 0.2] }, 0.03)
    .box(0.07, 0.016, 0.012, WHITE, { at: [0, 0.445, 0.212] }, 0)
    .box(0.045, 0.016, 0.012, WHITE, { at: [-0.012, 0.405, 0.212] }, 0);
  const hair = 0xf0c860;
  const head = face(COLOR.skinLight, false)
    .sphere(R * 1.04, hair, { at: [0, R * 1.14, -0.05] }, [1, 0.84, 0.95])
    .sphere(0.13, hair, { at: [0.03, R * 1.78, 0.08], rot: [0, 0, 0.3] }, [1.35, 0.8, 1]);
  shades(head, FRONT_BLUE);
  return person(torso, head.build().body, COLOR.skinLight, knit, materials);
}

/** The front end's other half of the team, so that nobody has a twin. */
export function createPixelPusher(materials: KitMaterials): Character {
  const knit = 0xbfe0ff;
  const skin = 0x8a5638;
  const torso = body(knit, 0xf2f5fa, WHITE)
    .torus(0.15, 0.05, 0xf2f5fa, { at: [0, 0.57, -0.02], rot: [Math.PI / 2, 0, 0] })
    .box(0.26, 0.05, 0.02, WHITE, { at: [0, 0.42, 0.2] }, 0.005);
  const hair = 0x3a2a30;
  const head = face(skin, false)
    .sphere(R * 1.1, hair, { at: [0, R * 1.3, -0.05] }, [1.08, 0.86, 1])
    .sphere(0.1, hair, { at: [-R * 0.9, R * 1.75, -0.03] })
    .sphere(0.1, hair, { at: [R * 0.9, R * 1.75, -0.03] });
  shades(head, WHITE);
  return person(torso, head.build().body, skin, knit, materials);
}

/** Sunglasses, wrapped round. */
function shades(head: ModelBuilder, frame: number): void {
  for (const x of [-0.092, 0.092])
    head
      .box(0.165, 0.115, 0.03, frame, { at: [x, R * 1.02, R * 0.93], rot: [0, x * 2, 0] }, 0.03)
      .box(0.135, 0.085, 0.03, INK, { at: [x, R * 1.02, R * 0.96], rot: [0, x * 2, 0] }, 0.025)
      .box(
        0.05,
        0.012,
        0.006,
        0x8aa0c0,
        { at: [x - 0.025, R * 1.12, R * 1.025], rot: [0, x * 2, 0.5] },
        0,
      );
  head
    .box(0.05, 0.02, 0.02, frame, { at: [0, R * 1.08, R * 0.99] }, 0)
    .box(0.02, 0.02, 0.24, frame, { at: [-R * 0.93, R * 1.04, 0.1] }, 0)
    .box(0.02, 0.02, 0.24, frame, { at: [R * 0.93, R * 1.04, 0.1] }, 0);
}

/** The back end: a charcoal hoodie with the hood up, green headphones and a beard. */
export function createBackEnder(materials: KitMaterials): Character {
  const knit = 0x4a505c;
  const skin = 0xe0a882;
  const torso = body(knit, 0x343842, 0x22252c)
    .torus(0.15, 0.055, tint(knit, 0.1), { at: [0, 0.57, -0.02], rot: [Math.PI / 2, 0, 0] })
    .cylinder(0.009, 0.009, 0.12, BACK_GREEN, { at: [-0.05, 0.5, 0.2] }, 6)
    .cylinder(0.009, 0.009, 0.12, BACK_GREEN, { at: [0.05, 0.5, 0.2] }, 6);
  prompt(torso);
  const beard = 0x5a3a28;
  const head = face(skin, true, false)
    .sphere(R * 1.13, knit, { at: [0, R * 1.02, -0.075] }, [1.02, 1.02, 0.95])
    .sphere(0.12, beard, { at: [0, R * 0.32, R * 0.62] }, [1.35, 0.72, 0.75])
    .sphere(0.08, beard, { at: [0, R * 1.68, R * 0.5] }, [1.7, 0.6, 0.8]);
  headphones(head);
  return person(torso, head.build().body, skin, knit, materials);
}

/** The back end's night shift. */
export function createSysadmin(materials: KitMaterials): Character {
  const knit = 0x2f5a48;
  const skin = 0xf0c4a0;
  const torso = body(knit, 0x3a3e48, 0x22252c)
    .torus(0.15, 0.05, tint(knit, 0.12), { at: [0, 0.57, -0.02], rot: [Math.PI / 2, 0, 0] })
    .box(0.12, 0.16, 0.015, 0x22252c, { at: [0, 0.4, 0.205] }, 0.005);
  prompt(torso);
  const hair = 0x7a3c2c;
  const head = face(skin)
    .sphere(R * 1.08, hair, { at: [0, R * 1.06, -0.07] }, [1.05, 1, 0.92])
    .sphere(R * 1.02, hair, { at: [0, R * 1.32, -0.02] }, [1.04, 0.78, 1])
    .capsule(0.055, 0.3, hair, { at: [-R * 0.98, R * 0.5, -0.02] })
    .capsule(0.055, 0.3, hair, { at: [R * 0.98, R * 0.5, -0.02] });
  headphones(head);
  return person(torso, head.build().body, skin, knit, materials);
}

/** A `>_` across the chest. */
function prompt(torso: ModelBuilder): void {
  torso
    .box(0.18, 0.1, 0.02, 0x14181c, { at: [0, 0.4, 0.2] }, 0.01)
    .box(0.045, 0.014, 0.01, BACK_GREEN, { at: [-0.045, 0.413, 0.213], rot: [0, 0, -0.7] }, 0)
    .box(0.045, 0.014, 0.01, BACK_GREEN, { at: [-0.045, 0.387, 0.213], rot: [0, 0, 0.7] }, 0)
    .box(0.05, 0.012, 0.01, BACK_GREEN, { at: [0.03, 0.375, 0.213] }, 0);
}

function headphones(head: ModelBuilder): void {
  head
    .torus(R * 1.17, 0.022, 0x22252c, { at: [0, R * 0.98, -0.02] }, Math.PI)
    .cylinder(0.085, 0.085, 0.07, BACK_GREEN, {
      at: [-R * 1.14, R * 0.95, -0.01],
      rot: [0, 0, Math.PI / 2],
    })
    .cylinder(0.085, 0.085, 0.07, BACK_GREEN, {
      at: [R * 1.14, R * 0.95, -0.01],
      rot: [0, 0, Math.PI / 2],
    });
}

/** An intern: a tangerine shirt, a visitor's badge nobody ever swapped, ginger curls. */
export function createIntern(materials: KitMaterials): Character {
  const shirt = 0xff9a3c;
  const torso = intern(shirt, 0x4a6a9a);
  const hair = 0xc85a28;
  const head = face(COLOR.skinLight);
  for (const [x, y, z, r] of [
    [0, 1.72, -0.02, 0.15],
    [-0.13, 1.6, 0.03, 0.12],
    [0.13, 1.6, 0.03, 0.12],
    [-0.21, 1.25, -0.06, 0.11],
    [0.21, 1.25, -0.06, 0.11],
    [0.05, 1.7, 0.12, 0.09],
    [0, 1.25, -0.16, 0.2],
  ] as const)
    head.sphere(r, hair, { at: [x, R * y, z] });
  return person(torso, head.build().body, COLOR.skinLight, shirt, materials);
}

/** The other intern: a teal shirt, a black ponytail with a pencil through it. */
export function createOtherIntern(materials: KitMaterials): Character {
  const shirt = 0x35b8b0;
  const skin = 0xb87a50;
  const hair = 0x2a2230;
  const head = face(skin)
    .sphere(R * 1.04, hair, { at: [0, R * 1.14, -0.05] }, [1.02, 0.86, 0.95])
    .box(0.34, 0.07, 0.1, hair, { at: [0, R * 1.6, 0.13], rot: [0.6, 0, 0] }, 0.03)
    .sphere(0.1, hair, { at: [0.12, R * 1.95, -0.16] })
    .capsule(0.07, 0.18, hair, { at: [0.2, R * 1.6, -0.2], rot: [0, 0, 0.5] })
    .cylinder(0.05, 0.05, 0.04, 0xff9a3c, { at: [0.08, R * 1.85, -0.14], rot: [0, 0, -0.8] });
  return person(intern(shirt, 0x3a3e58), head.build().body, skin, shirt, materials);
}

function intern(shirt: number, jeans: number): ModelBuilder {
  return (
    body(shirt, jeans, WHITE)
      .torus(0.13, 0.03, tint(shirt, -0.12), { at: [0, 0.58, 0.01], rot: [Math.PI / 2, 0, 0] })
      // The badge, on a lanyard.
      .box(0.014, 0.16, 0.01, WHITE, { at: [-0.04, 0.5, 0.2], rot: [-0.05, 0, 0.3] }, 0)
      .box(0.014, 0.16, 0.01, WHITE, { at: [0.04, 0.5, 0.2], rot: [-0.05, 0, -0.3] }, 0)
      .box(0.1, 0.12, 0.015, WHITE, { at: [0, 0.36, 0.212] }, 0.005)
      .box(0.1, 0.035, 0.018, 0xe0342c, { at: [0, 0.405, 0.212] }, 0)
  );
}

/** Arms crossed, not looking at anybody. */
export function crossed(pose: Pose, seconds: number): void {
  pose.leftHand = { x: 0.13, y: 0.45, z: 0.27 };
  pose.rightHand = { x: -0.13, y: 0.5, z: 0.29 };
  pose.nod = -0.12 + Math.sin(seconds * 1.3) * 0.02;
}

/** Arms round whoever stands right in front. */
export function hug(pose: Pose, seconds: number): void {
  pose.leftHand = { x: -0.2, y: 0.56, z: 0.44 };
  pose.rightHand = { x: 0.2, y: 0.48, z: 0.44 };
  pose.lean = 0.1;
  pose.roll = Math.sin(seconds * 2.2) * 0.05;
}
