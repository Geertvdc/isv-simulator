import { type KitMaterials, ModelBuilder, tint } from '../../kit';
import { COLOR } from '../../palette';
import { INK, WHITE } from '../../setDressing/shared';
import { type StoryPerson, createDerek, person } from '../cast';
import type { Actor } from '../types';

/** Chapter 3's own cast: everyone who started this morning. */

interface StarterLook {
  jumper: number;
  skin: number;
  hair: number;
  style: 'short' | 'bun' | 'bob' | 'curls' | 'bald' | 'quiff';
}

const LANYARD = 0x8a64d8;

/**
 * A new starter: a muted jumper, so nobody takes them for a founder, the
 * violet lanyard of day one. Seated, their seat is at their feet's height:
 * on a `box` their legs hang down, on the `floor` they lie out in front.
 */
function createStarter(
  look: StarterLook,
  materials: KitMaterials,
  seated?: 'box' | 'floor',
): StoryPerson {
  const { jumper, skin, hair, style } = look;
  const torso = new ModelBuilder();
  const drop = seated ? -0.18 : 0;
  for (const x of [-0.09, 0.09]) {
    if (seated === 'floor')
      torso
        .capsule(0.075, 0.3, 0x3c4a62, { at: [x * 1.3, 0.08, 0.22], rot: [Math.PI / 2, 0, 0] })
        .sphere(0.08, 0xe8e4dc, { at: [x * 1.3, 0.1, 0.46] }, [0.9, 1.4, 0.7]);
    else if (seated)
      torso
        .capsule(0.075, 0.2, 0x3c4a62, { at: [x, 0.08, 0.16], rot: [Math.PI / 2, 0, 0] })
        .capsule(0.07, 0.12, 0x3c4a62, { at: [x, -0.03, 0.3] })
        .sphere(0.08, 0xe8e4dc, { at: [x, -0.15, 0.34] }, [0.9, 0.6, 1.5]);
    else
      torso
        .capsule(0.075, 0.12, 0x3c4a62, { at: [x, 0.14, 0] })
        .sphere(0.08, 0xe8e4dc, { at: [x, 0.03, 0.04] }, [0.9, 0.6, 1.5]);
  }
  const y = (at: number): number => at + drop;
  torso
    .capsule(0.205, 0.15, jumper, { at: [0, y(0.39), 0] })
    .torus(0.13, 0.04, tint(jumper, -0.12), { at: [0, y(0.58), 0], rot: [Math.PI / 2, 0, 0] })
    // The lanyard, its badge, and the sticker with their name.
    .box(0.018, 0.2, 0.02, LANYARD, { at: [-0.05, y(0.49), 0.192], rot: [0.06, 0, 0.3] }, 0)
    .box(0.018, 0.2, 0.02, LANYARD, { at: [0.05, y(0.49), 0.192], rot: [0.06, 0, -0.3] }, 0)
    .box(0.09, 0.11, 0.02, WHITE, { at: [0, y(0.36), 0.212] }, 0)
    .box(0.09, 0.03, 0.022, LANYARD, { at: [0, y(0.4), 0.212] }, 0);
  const r = 0.24;
  const eye = r * 1.0;
  const head = new ModelBuilder()
    .sphere(r, skin, { at: [0, r * 0.9, 0] }, [1, 0.95, 1])
    .sphere(0.05, tint(skin, -0.1), { at: [-r, r * 0.85, 0] }, [0.5, 1, 0.8])
    .sphere(0.05, tint(skin, -0.1), { at: [r, r * 0.85, 0] }, [0.5, 1, 0.8])
    .sphere(0.028, tint(skin, -0.12), { at: [0, r * 0.78, r * 1.0] })
    .torus(
      0.055,
      0.011,
      0x8a4040,
      { at: [0, r * 0.64, r * 0.92], rot: [0.2, 0, Math.PI] },
      Math.PI,
    );
  for (const side of [-1, 1])
    head
      .sphere(0.036, INK, { at: [side * 0.088, eye, r * 0.9] }, [0.85, 1.2, 0.6])
      .sphere(0.012, WHITE, { at: [side * 0.088 + 0.01, eye + 0.02, r * 1.0] })
      .box(0.075, 0.018, 0.02, tint(hair, -0.3), {
        at: [side * 0.09, eye + 0.088, r * 0.91],
        rot: [0, 0, side * -0.12],
      })
      .sphere(0.036, 0xf0908a, { at: [side * 0.15, r * 0.68, r * 0.74] }, [1, 0.6, 0.4]);
  if (style !== 'bald') head.sphere(r * 1.06, hair, { at: [0, r * 1.16, -0.05] }, [1, 0.84, 0.95]);
  if (style === 'bun') head.sphere(0.1, hair, { at: [0, r * 2.05, -0.1] });
  if (style === 'bob')
    head
      .sphere(r * 1.08, hair, { at: [0, r * 1.0, -0.09] }, [1.06, 1, 0.9])
      .capsule(0.055, 0.15, hair, { at: [-r * 0.97, r * 0.78, 0] })
      .capsule(0.055, 0.15, hair, { at: [r * 0.97, r * 0.78, 0] });
  if (style === 'curls')
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      head.sphere(0.085, hair, {
        at: [Math.sin(a) * 0.17, r * 1.62 + Math.cos(i * 2.4) * 0.02, Math.cos(a) * 0.15 - 0.03],
      });
    }
  if (style === 'curls') head.sphere(0.13, hair, { at: [0, r * 1.85, -0.03] });
  if (style === 'quiff')
    head.sphere(0.09, hair, { at: [0.03, r * 1.78, 0.12], rot: [0, 0, -0.2] }, [1.7, 0.8, 1]);
  if (style === 'short')
    head.box(0.3, 0.06, 0.1, hair, { at: [0, r * 1.6, 0.13], rot: [0.6, 0, 0] }, 0.03);
  const starter = person(torso, head.build().body, skin, jumper, materials);
  // The head sits as much lower as the rest of them.
  starter.head.position.y += drop;
  return seated
    ? { ...starter, shoulder: { ...starter.shoulder, y: starter.shoulder.y + drop } }
    : starter;
}

const { skinLight } = COLOR;
const BROWN = 0x8a5a3c;
const DARK_SKIN = 0x5e3a28;
const LOOKS: readonly StarterLook[] = [
  { jumper: 0x7f735c, skin: skinLight, hair: 0x4a3020, style: 'curls' },
  { jumper: 0x56685e, skin: DARK_SKIN, hair: 0x1c1618, style: 'bun' },
  { jumper: 0x5f6a74, skin: skinLight, hair: 0xd8762c, style: 'quiff' },
  { jumper: 0x6e6072, skin: BROWN, hair: 0x241a18, style: 'bob' },
  { jumper: 0x7a6e60, skin: skinLight, hair: 0xe0c070, style: 'bob' },
  { jumper: 0x545f70, skin: DARK_SKIN, hair: 0x2a2224, style: 'bald' },
  { jumper: 0x6a6258, skin: BROWN, hair: 0x30221c, style: 'short' },
];

/** Everyone from today's first bus. */
export const STARTERS: readonly Actor[] = LOOKS.map(
  (look) => (materials) => createStarter(look, materials),
);
/** The first of them again, sitting on something. */
export const seatedStarter: Actor = (materials) =>
  createStarter(LOOKS[0] as StarterLook, materials, 'box');
/** And everyone on the floor. */
export const FLOOR_STARTERS: readonly Actor[] = LOOKS.map(
  (look) => (materials) => createStarter(look, materials, 'floor'),
);

/** The second manager: Derek's suit, Derek's glasses, Derek's clipboard. Not Derek. */
export const createSecondManager: Actor = (materials) =>
  createDerek(materials, { skin: DARK_SKIN, suit: 0x6e5a48, tie: 0x2f7fd0, hair: 0x1c1618 });
