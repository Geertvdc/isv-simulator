import { ModelBuilder, tint } from '../../kit';
import { COLOR } from '../../palette';
import { INK, WHITE } from '../../setDressing/shared';
import { person } from '../cast';
import type { Actor } from '../types';

/** Who only Startup's pictures need: Demo Day's front row. */

interface InvestorLook {
  suit: number;
  tie: number;
  skin: number;
  hair: number;
  bun?: boolean;
}

/** An investor in a seat of the front row: a suit, a tie, knees forward. Origin: the floor under the seat. */
function investor({ suit, tie, skin, hair, bun }: InvestorLook): Actor {
  return (materials) => {
    const torso = new ModelBuilder()
      .capsule(0.2, 0.17, suit, { at: [0, 0.4, 0] })
      // Shirt, tie and lapels.
      .box(0.11, 0.2, 0.03, WHITE, { at: [0, 0.48, 0.185] }, 0.01)
      .box(0.04, 0.19, 0.03, tie, { at: [0, 0.46, 0.2] }, 0.01)
      .box(0.05, 0.2, 0.03, tint(suit, 0.14), { at: [-0.075, 0.48, 0.19], rot: [0, 0, 0.2] }, 0)
      .box(0.05, 0.2, 0.03, tint(suit, 0.14), { at: [0.075, 0.48, 0.19], rot: [0, 0, -0.2] }, 0);
    // Thighs along the seat, shins down.
    for (const x of [-0.1, 0.1])
      torso
        .capsule(0.075, 0.16, tint(suit, -0.2), { at: [x, 0.28, 0.14], rot: [Math.PI / 2, 0, 0] })
        .capsule(0.06, 0.12, tint(suit, -0.2), { at: [x, 0.14, 0.26] })
        .sphere(0.075, INK, { at: [x, 0.03, 0.3] }, [0.9, 0.6, 1.5]);
    const r = 0.25;
    const head = new ModelBuilder()
      .sphere(r, skin, { at: [0, r * 0.9, 0] }, [1, 0.95, 1])
      .sphere(r * 1.05, hair, { at: [0, r * 1.14, -0.05] }, [1.02, 0.82, 0.95])
      .sphere(0.034, INK, { at: [-0.09, r, r * 0.9] }, [0.85, 1.15, 0.6])
      .sphere(0.034, INK, { at: [0.09, r, r * 0.9] }, [0.85, 1.15, 0.6])
      .sphere(0.011, WHITE, { at: [-0.08, r + 0.02, r * 1.0] })
      .sphere(0.011, WHITE, { at: [0.1, r + 0.02, r * 1.0] })
      .sphere(0.032, tint(skin, -0.12), { at: [0, r * 0.76, r] })
      .box(0.09, 0.014, 0.014, 0xa84848, { at: [0, r * 0.52, r * 0.9] }, 0)
      .sphere(0.045, tint(skin, -0.1), { at: [-r, r * 0.85, 0] }, [0.5, 1, 0.8])
      .sphere(0.045, tint(skin, -0.1), { at: [r, r * 0.85, 0] }, [0.5, 1, 0.8]);
    if (bun) head.sphere(0.11, hair, { at: [0, r * 1.75, -0.16] });
    return person(torso, head.build().body, skin, suit, materials);
  };
}

export const INVESTORS: readonly Actor[] = [
  investor({ suit: 0x3a4a6c, tie: 0xd0342c, skin: COLOR.skinLight, hair: 0x8a8c94 }),
  investor({ suit: 0x5c4a66, tie: 0xf0b840, skin: 0x8a5a3c, hair: 0x241c1c, bun: true }),
  investor({ suit: 0x3e5a52, tie: 0x7a3cf0, skin: 0xd8a47c, hair: 0x5a3a24 }),
  investor({ suit: 0x55585f, tie: 0x2f8f8a, skin: COLOR.skinLight, hair: 0xc8873c, bun: true }),
];
