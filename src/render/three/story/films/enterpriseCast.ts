import { type StoryPerson, person } from '../cast';
import { type KitMaterials, ModelBuilder, tint } from '../../kit';
import { COLOR } from '../../palette';
import { DARK, INK, WHITE } from '../../setDressing/shared';

/** Chapter 4's own cast: MONOLITH's suits, the facilitator, the consultants and the removal men. */

const BLACK = 0x1b1d24;
const SHADES = 0x08090c;
const TEAL = 0x2fa598;

/** Legs in `color` and shoes, under every torso here. */
function legs(color: number, shoes: number): ModelBuilder {
  const b = new ModelBuilder();
  for (const s of [-1, 1])
    b.capsule(0.08, 0.12, color, { at: [s * 0.09, 0.14, 0] }).sphere(
      0.08,
      shoes,
      { at: [s * 0.09, 0.03, 0.04] },
      [0.9, 0.6, 1.5],
    );
  return b;
}

const R = 0.25;

/** Two eyes on a head of radius `R`. */
function eyes(b: ModelBuilder): ModelBuilder {
  for (const s of [-1, 1])
    b.sphere(0.036, INK, { at: [s * 0.09, R, R * 0.9] }, [0.85, 1.2, 0.6]).sphere(0.011, WHITE, {
      at: [s * 0.09 + 0.01, R * 1.08, R],
    });
  return b;
}

/**
 * One of MONOLITH's executives: black suit, black tie, black glasses, no
 * expression. Always the same one, however many a picture shows.
 */
export function createSuit(materials: KitMaterials): StoryPerson {
  const skin = COLOR.skinLight;
  const torso = legs(tint(BLACK, -0.1), SHADES)
    .box(0.46, 0.38, 0.34, BLACK, { at: [0, 0.4, 0] }, 0.08)
    .box(0.5, 0.1, 0.32, BLACK, { at: [0, 0.55, 0] }, 0.05)
    .cone(0.1, 0.26, WHITE, { at: [0, 0.47, 0.16], rot: [Math.PI, 0, 0] }, 3)
    .box(0.045, 0.24, 0.02, SHADES, { at: [0, 0.45, 0.185] }, 0)
    .box(0.04, 0.26, 0.02, 0x383c48, { at: [-0.085, 0.46, 0.175], rot: [0, 0, -0.3] }, 0)
    .box(0.04, 0.26, 0.02, 0x383c48, { at: [0.085, 0.46, 0.175], rot: [0, 0, 0.3] }, 0)
    // The pocket square is MONOLITH's logo: a white slab.
    .box(0.03, 0.06, 0.02, WHITE, { at: [0.16, 0.5, 0.175] }, 0);
  const head = new ModelBuilder()
    .sphere(R, skin, { at: [0, R * 0.9, 0] }, [1, 0.95, 1])
    // Black hair in a hard side parting.
    .sphere(R * 1.05, 0x17181c, { at: [0, R * 1.14, -0.05] }, [1, 0.8, 0.95])
    .box(0.36, 0.07, 0.1, 0x17181c, { at: [0.02, R * 1.66, 0.13], rot: [0.5, 0, -0.08] }, 0.03)
    .box(0.17, 0.085, 0.03, SHADES, { at: [-0.095, R * 1.02, R * 0.95] }, 0.01)
    .box(0.17, 0.085, 0.03, SHADES, { at: [0.095, R * 1.02, R * 0.95] }, 0.01)
    .box(0.44, 0.02, 0.03, SHADES, { at: [0, R * 1.14, R * 0.93] }, 0)
    .box(0.05, 0.014, 0.006, 0x5a6478, { at: [-0.12, R * 1.08, R * 1.015], rot: [0, 0, 0.5] }, 0)
    .box(0.05, 0.014, 0.006, 0x5a6478, { at: [0.07, R * 1.08, R * 1.015], rot: [0, 0, 0.5] }, 0)
    .sphere(0.03, tint(skin, -0.12), { at: [0, R * 0.78, R] })
    .box(0.11, 0.014, 0.014, 0x8a4a44, { at: [0, R * 0.52, R * 0.89] }, 0)
    .sphere(0.05, tint(skin, -0.1), { at: [-R, R * 0.85, 0] }, [0.5, 1, 0.8])
    .sphere(0.05, tint(skin, -0.1), { at: [R, R * 0.85, 0] }, [0.5, 1, 0.8])
    .build().body;
  return person(torso, head, skin, BLACK, materials);
}

/**
 * The facilitator: a mustard jacket, a pink headset, a cloud of red curls
 * and a sticky note she hasn't noticed on her sleeve side.
 */
export function createFacilitator(materials: KitMaterials): StoryPerson {
  const skin = 0xd9a070;
  const jacket = 0xf0a81e;
  const hair = 0xb8452a;
  const torso = legs(0x3c4a7a, 0xe0508a)
    .capsule(0.21, 0.15, jacket, { at: [0, 0.4, 0] })
    .box(0.13, 0.3, 0.03, WHITE, { at: [0, 0.42, 0.195] }, 0.01)
    // Beads, big ones.
    .sphere(0.04, 0xe0508a, { at: [-0.09, 0.51, 0.19] })
    .sphere(0.045, 0x3aa8c8, { at: [-0.045, 0.465, 0.215] })
    .sphere(0.05, 0x8ac83a, { at: [0, 0.445, 0.225] })
    .sphere(0.045, 0x3aa8c8, { at: [0.045, 0.465, 0.215] })
    .sphere(0.04, 0xe0508a, { at: [0.09, 0.51, 0.19] })
    .box(0.09, 0.09, 0.01, 0x7ae0e8, { at: [0.15, 0.36, 0.17], rot: [0, 0.6, 0.15] }, 0)
    .box(0.09, 0.09, 0.01, 0xff9ac0, { at: [-0.14, 0.3, 0.175], rot: [0, -0.6, -0.2] }, 0);
  const b = new ModelBuilder().sphere(R, skin, { at: [0, R * 0.9, 0] }, [1, 0.95, 1]);
  // Curls round the back and over the top.
  for (const [x, y, z, r] of [
    [0, 2.0, -0.05, 0.14],
    [-0.13, 1.85, 0.02, 0.12],
    [0.13, 1.85, 0.02, 0.12],
    [-0.23, 1.45, -0.03, 0.12],
    [0.23, 1.45, -0.03, 0.12],
    [-0.27, 0.95, -0.07, 0.11],
    [0.27, 0.95, -0.07, 0.11],
    [-0.12, 1.4, -0.16, 0.17],
    [0.12, 1.4, -0.16, 0.17],
    [0, 0.9, -0.17, 0.18],
    [-0.07, 1.75, 0.13, 0.08],
    [0.06, 1.77, 0.13, 0.085],
  ] as const)
    b.sphere(r, hair, { at: [x, R * y, z] });
  eyes(b)
    .sphere(0.03, tint(skin, -0.12), { at: [0, R * 0.8, R] })
    // A smile that has done this workshop two hundred times.
    .torus(0.07, 0.013, 0xa03a3c, { at: [0, R * 0.68, R * 0.92], rot: [0.2, 0, Math.PI] }, Math.PI)
    .sphere(0.04, 0xe8806a, { at: [-0.155, R * 0.72, R * 0.77] }, [1, 0.6, 0.5])
    .sphere(0.04, 0xe8806a, { at: [0.155, R * 0.72, R * 0.77] }, [1, 0.6, 0.5])
    // The headset's microphone.
    .sphere(0.06, 0x3a3f52, { at: [0.25, R * 0.95, 0.03] }, [0.6, 1, 1]);
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * 1.15;
    b.sphere(i === 8 ? 0.03 : 0.013, 0x3a3f52, {
      at: [Math.cos(a) * 0.27, R * (0.85 - i * 0.055), 0.03 + Math.sin(a) * 0.25],
    });
  }
  return person(torso, b.build().body, skin, jacket, materials);
}

/**
 * A consultant: a grey suit without a tie, a teal polo neck, teal glasses,
 * a silver quiff and a badge that says so.
 */
export function createConsultant(materials: KitMaterials): StoryPerson {
  const skin = 0xe8b48c;
  const suit = 0x8c97a6;
  const hair = 0x4a3426;
  const torso = legs(tint(suit, -0.2), 0x6a4028)
    .box(0.44, 0.38, 0.33, suit, { at: [0, 0.4, 0] }, 0.09)
    .box(0.47, 0.09, 0.3, suit, { at: [0, 0.55, 0] }, 0.04)
    .box(0.17, 0.32, 0.03, TEAL, { at: [0, 0.43, 0.16] }, 0.01)
    .torus(0.12, 0.045, TEAL, { at: [0, 0.6, 0.01], rot: [Math.PI / 2, 0, 0] })
    .box(0.05, 0.3, 0.02, tint(suit, 0.2), { at: [-0.1, 0.43, 0.175], rot: [0, 0, -0.16] }, 0)
    .box(0.05, 0.3, 0.02, tint(suit, 0.2), { at: [0.1, 0.43, 0.175], rot: [0, 0, 0.16] }, 0)
    .box(0.1, 0.07, 0.02, WHITE, { at: [0.17, 0.46, 0.175] }, 0)
    .box(0.08, 0.02, 0.022, TEAL, { at: [0.17, 0.47, 0.177] }, 0);
  const b = new ModelBuilder()
    .sphere(R, skin, { at: [0, R * 0.9, 0] }, [1, 0.95, 1])
    .sphere(R * 1.04, hair, { at: [0, R * 1.14, -0.055] }, [1, 0.8, 0.93])
    // The quiff.
    .capsule(0.07, 0.2, hair, { at: [0.02, R * 1.88, 0.1], rot: [0.2, 0, Math.PI / 2 + 0.15] })
    .sphere(0.07, hair, { at: [0.13, R * 1.98, 0.1] });
  eyes(b)
    .torus(0.068, 0.014, TEAL, { at: [-0.09, R, R * 0.96] })
    .torus(0.068, 0.014, TEAL, { at: [0.09, R, R * 0.96] })
    .box(0.05, 0.014, 0.014, TEAL, { at: [0, R, R] }, 0)
    .sphere(0.03, tint(skin, -0.12), { at: [0, R * 0.78, R] })
    // Very white teeth.
    .sphere(0.075, 0x9a4a40, { at: [0, R * 0.54, R * 0.8] }, [1, 0.42, 0.5])
    .sphere(0.066, WHITE, { at: [0, R * 0.55, R * 0.83] }, [1, 0.36, 0.5])
    .sphere(0.05, tint(skin, -0.1), { at: [-R, R * 0.85, 0] }, [0.5, 1, 0.8])
    .sphere(0.05, tint(skin, -0.1), { at: [R, R * 0.85, 0] }, [0.5, 1, 0.8]);
  return person(torso, b.build().body, skin, suit, materials);
}

/** A removal man from Swift Moves: blue dungarees, a yellow shirt, a cap and a moustache. */
export function createRemover(materials: KitMaterials): StoryPerson {
  const skin = 0xe0a47c;
  const blue = 0x2f5f9e;
  const shirt = 0xf2c94c;
  const torso = legs(blue, 0x5a4030)
    .capsule(0.23, 0.13, shirt, { at: [0, 0.4, 0] })
    .cylinder(0.24, 0.22, 0.16, blue, { at: [0, 0.27, 0] }, 20)
    .box(0.27, 0.2, 0.05, blue, { at: [0, 0.42, 0.2] }, 0.015)
    .box(0.05, 0.22, 0.03, blue, { at: [-0.1, 0.54, 0.165], rot: [-0.4, 0, 0] }, 0)
    .box(0.05, 0.22, 0.03, blue, { at: [0.1, 0.54, 0.165], rot: [-0.4, 0, 0] }, 0)
    .box(0.13, 0.08, 0.02, tint(blue, 0.2), { at: [0, 0.41, 0.228] }, 0);
  const b = new ModelBuilder()
    .sphere(R, skin, { at: [0, R * 0.9, 0] }, [1, 0.95, 1])
    .sphere(R * 1.03, 0x4a3224, { at: [0, R * 1.05, -0.06] }, [1, 0.8, 0.92])
    .sphere(R * 1.07, blue, { at: [0, R * 1.42, -0.02] }, [1, 0.62, 1])
    .cylinder(0.17, 0.17, 0.025, DARK, { at: [0, R * 1.42, 0.2], rot: [0.12, 0, 0] }, 20);
  eyes(b)
    .sphere(0.04, tint(skin, -0.14), { at: [0, R * 0.78, R] })
    .capsule(0.028, 0.09, 0x4a3224, {
      at: [-0.045, R * 0.58, R * 0.93],
      rot: [0, 0, Math.PI / 2 + 0.3],
    })
    .capsule(0.028, 0.09, 0x4a3224, {
      at: [0.045, R * 0.58, R * 0.93],
      rot: [0, 0, Math.PI / 2 - 0.3],
    })
    .sphere(0.05, tint(skin, -0.1), { at: [-R, R * 0.85, 0] }, [0.5, 1, 0.8])
    .sphere(0.05, tint(skin, -0.1), { at: [R, R * 0.85, 0] }, [0.5, 1, 0.8]);
  return person(torso, b.build().body, skin, shirt, materials);
}
