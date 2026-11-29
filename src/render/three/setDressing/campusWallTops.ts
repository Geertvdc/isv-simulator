import * as THREE from 'three';
import { type Model, ModelBuilder, tint } from '../kit';
import { framed, text } from '../roomModels/basement';
import { lower } from '../roomModels/reorg';
import { YOTTA_VIOLET } from '../roomModels/tower';
import type { CampusTopKind } from '../rooms/campusRoom';

/**
 * What stands on the campus's wall tops (see `rooms/campusRoom.ts` for
 * where it goes), chunky and a little over life size, each wing its own.
 * YOTTA's, moved in: a box of the garage's old cables, a violet `yotta.`
 * mug, a cutting of Prod in a jar, a label printer, rolls of `yotta.`
 * stickers (for MONOLITH's Ms), folded violet hoodies, a succulent in a
 * violet pot, a rubber duck on notebooks, a laptop covered in stickers,
 * headphones on a stand, a trailing pothos, a desk fan. MONOLITH's, left
 * behind: a black desk tidy, a crystal award, THE MONOLITH WAY in a binder,
 * a desk phone on its stand, a Newton's cradle, a black mug, a gilt VP
 * SYNERGY nameplate, glossy annual reports, a fake topiary ball, a putting
 * cup, a desk globe, a stand of black lanyards. By the doors: the mail
 * room's envelope tray and parcels, the dock's shipping labels and an
 * outgoing parcel, MONOLITH's merch spilling from the chute. On the west
 * wing's front corner pier, YOTTA's snake plant in a violet pot. Low on
 * the front walls, in clusters (each under 0.25): the garage's cables in a
 * tray, the label printer, the violet mug, a stack of `yotta.` flyers, a
 * cutting in a jar, sticky notes, a notebook, a sheet of stickers; THE
 * MONOLITH WAY lying flat, the desk phone, a crystal award in bubble wrap,
 * a letter tray, a heap of lanyards, a tray of VISITOR badges, business
 * cards, a coaster, a gilt pen; amber leaves blown against the lip. Each
 * built facing the room (+z), standing on the top at the origin. Nothing
 * to eat.
 */

const VIOLET = YOTTA_VIOLET;
const VIOLET_SOFT = 0x8a74c8;
const CARDBOARD = 0xa9865a;
const BROWN_TAPE = 0xb89a68;
const PAPER = 0xeeede6;
const INK = 0x24272c;
const WHITE = 0xe8e9e6;
const BLACK = 0x26282c;
const BLACK_SOFT = 0x34363c;
const CHROME = 0xc8ced4;
const GILT = 0xb8954a;
const OAK = 0xb08e64;
const LEAF = 0x4f8a4a;
const LEAF_LIGHT = 0x6aa45a;
const LEAF_DARK = 0x3a6e3c;
const GLASS = 0xcfe6f0;

/** A violet `yotta.` sticker disc on a face at depth z (facing +z). */
function sticker(b: ModelBuilder, x: number, y: number, z: number, r: number, turn = 0.2): void {
  b.cylinder(r, r, 0.004, VIOLET, { at: [x, y, z + 0.002], rot: [Math.PI / 2, turn, 0] }, 16);
  const t = framed(b, [x, y, z + 0.005], [0, 0, turn]);
  lower(t, 0, 0, 0, (r * 1.6) / 23, WHITE);
}

/** MONOLITH's M from four bars, `s` wide, on a face at depth z. */
function monoM(b: ModelBuilder, x: number, y: number, z: number, s: number, color: number): void {
  const bar = s * 0.2;
  const h = s * 0.8;
  for (const sx of [-1, 1]) {
    b.box(bar, h, 0.004, color, { at: [x + sx * (s / 2 - bar / 2), y, z] }, 0);
    b.box(
      bar,
      h * 0.62,
      0.004,
      color,
      { at: [x + sx * s * 0.17, y + h * 0.12, z], rot: [0, 0, sx * 0.55] },
      0,
    );
  }
}

// ---- YOTTA's ----

const cableBox = (): Model => {
  const b = new ModelBuilder();
  const w = 0.34;
  const h = 0.18;
  const d = 0.26;
  b.box(w, h, d, CARDBOARD, { at: [0, h / 2, 0] }, 0.012);
  // Flaps open, cables spilling over the edge.
  for (const s of [-1, 1])
    b.box(
      w,
      0.012,
      0.12,
      tint(CARDBOARD, -0.06),
      { at: [0, h + 0.03, s * (d / 2 + 0.04)], rot: [s * 0.9, 0, 0] },
      0.004,
    );
  [0x3a3c42, 0xc0a040, 0x4a6a9a, 0xb84a3a, 0x3a3c42].forEach((c, k) =>
    b.torus(0.07 + (k % 2) * 0.02, 0.012, c, {
      at: [-0.09 + k * 0.045, h + 0.01, k % 2 ? 0.03 : -0.03],
      rot: [Math.PI / 2 - 0.3 + k * 0.15, 0, k * 0.4],
    }),
  );
  b.box(0.014, 0.014, 0.22, 0x3a3c42, { at: [0.12, h - 0.03, d / 2 + 0.06], rot: [0.9, 0, 0] }, 0);
  b.box(0.16, 0.07, 0.003, PAPER, { at: [-0.04, h * 0.5, d / 2 + 0.002] }, 0);
  text(b, 'GARAGE', -0.04, h * 0.5 + 0.012, d / 2 + 0.004, 0.0075, INK);
  text(b, 'CABLES', -0.04, h * 0.5 - 0.018, d / 2 + 0.004, 0.0075, INK);
  return b.build();
};

const violetMug = (): Model => {
  const b = new ModelBuilder();
  b.cylinder(0.065, 0.058, 0.15, VIOLET, { at: [0, 0.075, 0] }, 16);
  b.cylinder(0.056, 0.056, 0.005, 0x3a2a20, { at: [0, 0.145, 0] }, 16);
  b.torus(0.038, 0.012, VIOLET, { at: [0.072, 0.08, 0], rot: [0, 0, 0] });
  const t = framed(b, [0, 0.08, 0.064], [0, 0, 0]);
  lower(t, 0, 0, 0, 0.0055, WHITE);
  // Two pens standing in a second, smaller mug beside it.
  b.cylinder(0.045, 0.04, 0.1, WHITE, { at: [-0.12, 0.05, 0.02] }, 14);
  b.box(0.012, 0.14, 0.012, 0x3a5a9a, { at: [-0.13, 0.13, 0.02], rot: [0, 0, 0.15] }, 0);
  b.box(0.012, 0.13, 0.012, 0xb84a3a, { at: [-0.11, 0.12, 0.03], rot: [0.12, 0, -0.1] }, 0);
  return b.build();
};

const plantCutting = (): Model => {
  const b = new ModelBuilder();
  // A cutting of Prod in a water jar, roots showing, a little tag: PROD JR.
  b.pane(0.11, 0.18, 0.11, GLASS, { at: [0, 0.09, 0] });
  b.box(0.1, 0.11, 0.1, 0x9cc8d4, { at: [0, 0.055, 0] }, 0.004);
  for (let k = 0; k < 4; k++)
    b.box(
      0.006,
      0.08,
      0.006,
      0xd8c8a0,
      { at: [-0.02 + k * 0.013, 0.07, 0], rot: [0, 0, (k - 1.5) * 0.2] },
      0,
    );
  b.box(0.014, 0.16, 0.014, 0x5a7a3a, { at: [0, 0.24, 0] }, 0);
  for (const [x, y, r] of [
    [-0.06, 0.3, 0.6],
    [0.06, 0.34, -0.6],
    [-0.03, 0.4, 0.3],
    [0.04, 0.26, -0.9],
  ] as const)
    b.sphere(0.055, LEAF_DARK, { at: [x, y, 0], rot: [0, 0, r] }, [1.3, 0.45, 0.9]);
  b.box(0.08, 0.04, 0.004, PAPER, { at: [0.07, 0.06, 0.058], rot: [0, 0, -0.15] }, 0);
  text(b, 'PROD', 0.07, 0.06, 0.061, 0.004, INK);
  return b.build();
};

const labelPrinter = (): Model => {
  const b = new ModelBuilder();
  b.box(0.22, 0.09, 0.18, WHITE, { at: [0, 0.045, 0] }, 0.02);
  b.box(0.2, 0.02, 0.1, VIOLET_SOFT, { at: [0, 0.092, -0.02] }, 0.008);
  b.box(0.06, 0.03, 0.003, 0x1a2a20, { at: [0.05, 0.06, 0.091] }, 0);
  // A strip of labels curling out of its front.
  for (let k = 0; k < 4; k++)
    b.box(
      0.08,
      0.004,
      0.06,
      PAPER,
      { at: [-0.04, 0.03 - k * 0.006, 0.12 + k * 0.05], rot: [-0.25 * k, 0, 0] },
      0,
    );
  b.box(0.05, 0.002, 0.03, INK, { at: [-0.04, 0.034, 0.125] }, 0);
  return b.build();
};

const stickerRolls = (): Model => {
  const b = new ModelBuilder();
  // Rolls of `yotta.` stickers, for every M on campus, one unrolling.
  const roll = (x: number, y: number, z: number, lying: boolean) => {
    b.cylinder(
      0.07,
      0.07,
      0.07,
      WHITE,
      { at: [x, y, z], rot: lying ? [0, 0, Math.PI / 2] : [0, 0, 0] },
      18,
    );
    b.cylinder(
      0.072,
      0.072,
      0.03,
      VIOLET,
      { at: [x, y, z], rot: lying ? [0, 0, Math.PI / 2] : [0, 0, 0] },
      18,
    );
    b.cylinder(
      0.025,
      0.025,
      0.074,
      CARDBOARD,
      { at: [x, y, z], rot: lying ? [0, 0, Math.PI / 2] : [0, 0, 0] },
      12,
    );
  };
  roll(-0.07, 0.035, 0, false);
  roll(-0.07, 0.105, 0, false);
  roll(0.08, 0.07, 0.02, true);
  b.box(0.07, 0.004, 0.2, WHITE, { at: [0.08, 0.002, 0.14] }, 0);
  for (let k = 0; k < 3; k++)
    b.cylinder(0.022, 0.022, 0.004, VIOLET, { at: [0.08, 0.006, 0.08 + k * 0.05] }, 12);
  return b.build();
};

const hoodieStack = (): Model => {
  const b = new ModelBuilder();
  // Folded YOTTA hoodies, violet and grey, the top one's `yotta.` showing.
  [VIOLET, 0x6a6e76, VIOLET_SOFT].forEach((c, k) => {
    b.box(0.3, 0.055, 0.22, c, { at: [0, 0.03 + k * 0.055, 0], rot: [0, (k - 1) * 0.06, 0] }, 0.02);
    b.box(
      0.08,
      0.02,
      0.06,
      tint(c, -0.12),
      { at: [0, 0.055 + k * 0.055, -0.08], rot: [0, (k - 1) * 0.06, 0] },
      0.008,
    );
  });
  const t = framed(b, [0, 0.168, 0.01], [-Math.PI / 2, 0.06, 0]);
  lower(t, 0, 0, 0, 0.009, WHITE);
  return b.build();
};

const succulent = (): Model => {
  const b = new ModelBuilder();
  b.cylinder(0.1, 0.08, 0.12, VIOLET, { at: [0, 0.06, 0] }, 16);
  b.cylinder(0.092, 0.092, 0.01, 0x5a4030, { at: [0, 0.118, 0] }, 16);
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2;
    b.sphere(
      0.04,
      k % 2 ? 0x7aa88a : 0x8ab89a,
      { at: [Math.cos(a) * 0.045, 0.14, Math.sin(a) * 0.045], rot: [0, -a, 0.5] },
      [1.4, 0.6, 0.8],
    );
  }
  b.sphere(0.035, 0x9ac8a8, { at: [0, 0.16, 0] }, [1, 0.8, 1]);
  return b.build();
};

const rubberDuck = (): Model => {
  const b = new ModelBuilder();
  // The rubber duck that debugs everything, on a stack of notebooks.
  [0x3a5a8a, 0x8a3a3a, 0x2e3a2e].forEach((c, k) =>
    b.box(0.22, 0.03, 0.16, c, { at: [0, 0.015 + k * 0.03, 0], rot: [0, (k - 1) * 0.1, 0] }, 0.006),
  );
  const y = 0.09;
  b.sphere(0.07, 0xd8b840, { at: [0, y + 0.05, 0] }, [1.2, 0.85, 1]);
  b.sphere(0.045, 0xd8b840, { at: [0.03, y + 0.12, 0.02] });
  b.box(0.04, 0.015, 0.03, 0xd07a30, { at: [0.03, y + 0.115, 0.07] }, 0.006);
  for (const s of [-1, 1]) b.sphere(0.008, INK, { at: [0.03 + s * 0.02, y + 0.135, 0.058] });
  return b.build();
};

const stickerLaptop = (): Model => {
  const b = new ModelBuilder();
  // A closed laptop, its lid covered in stickers.
  b.box(0.32, 0.03, 0.22, 0x9aa0a8, { at: [0, 0.015, 0], rot: [0, 0.1, 0] }, 0.01);
  const lid = framed(b, [0, 0.031, 0], [-Math.PI / 2, 0, -0.1]);
  [
    [VIOLET, -0.08, 0.04, 0.035],
    [0xd8b840, 0.07, 0.05, 0.03],
    [0x4a8a7a, 0.02, -0.05, 0.03],
    [0xb84a3a, -0.1, -0.05, 0.025],
    [WHITE, 0.1, -0.03, 0.025],
  ].forEach(([c, x, y, r], k) =>
    lid.cylinder(
      r ?? 0.03,
      r ?? 0.03,
      0.003,
      c ?? VIOLET,
      { at: [x ?? 0, y ?? 0, 0.002], rot: [Math.PI / 2, 0, 0] },
      k % 2 ? 6 : 14,
    ),
  );
  lower(lid, -0.08, 0.04, 0.004, 0.003, WHITE);
  return b.build();
};

const headphones = (): Model => {
  const b = new ModelBuilder();
  b.box(0.12, 0.015, 0.1, OAK, { at: [0, 0.008, 0] }, 0.006);
  b.box(0.02, 0.22, 0.02, OAK, { at: [0, 0.12, 0] }, 0.006);
  b.torus(0.1, 0.014, BLACK_SOFT, { at: [0, 0.2, 0] }, Math.PI);
  for (const s of [-1, 1])
    b.cylinder(
      0.045,
      0.045,
      0.04,
      s < 0 ? VIOLET : BLACK_SOFT,
      { at: [s * 0.1, 0.17, 0], rot: [0, 0, Math.PI / 2] },
      16,
    );
  return b.build();
};

const pothos = (): Model => {
  const b = new ModelBuilder();
  // A trailing pothos in YOTTA's oak planter, its vines over the edge toward the room.
  b.box(0.24, 0.12, 0.16, OAK, { at: [0, 0.06, -0.02] }, 0.012);
  b.box(0.22, 0.01, 0.14, 0x5a4030, { at: [0, 0.118, -0.02] }, 0);
  b.sphere(0.12, LEAF, { at: [0, 0.17, -0.02] }, [1.1, 0.6, 0.9]);
  b.sphere(0.08, LEAF_LIGHT, { at: [0.06, 0.2, 0.0] });
  for (const [x, len] of [
    [-0.08, 0.22],
    [0.04, 0.3],
    [0.1, 0.18],
  ] as const) {
    b.capsule(0.022, len, LEAF, { at: [x, 0.12 - len * 0.25, 0.1], rot: [0.9, 0, 0] });
    b.sphere(0.03, LEAF_LIGHT, { at: [x, 0.12 - len * 0.55, 0.1 + len * 0.38] }, [1.2, 0.6, 1]);
  }
  return b.build();
};

const deskFan = (): Model => {
  const b = new ModelBuilder();
  b.cylinder(0.07, 0.08, 0.025, WHITE, { at: [0, 0.012, 0] }, 16);
  b.box(0.025, 0.16, 0.025, WHITE, { at: [0, 0.1, -0.01] }, 0.008);
  const head = framed(b, [0, 0.22, 0], [0.15, 0.3, 0]);
  head.torus(0.1, 0.012, WHITE, {});
  head.cylinder(0.03, 0.03, 0.04, WHITE, { rot: [Math.PI / 2, 0, 0] }, 12);
  for (let k = 0; k < 3; k++)
    head.box(
      0.08,
      0.035,
      0.006,
      VIOLET_SOFT,
      {
        at: [
          Math.cos((k * 2 * Math.PI) / 3) * 0.045,
          Math.sin((k * 2 * Math.PI) / 3) * 0.045,
          0.01,
        ],
        rot: [0, 0, (k * 2 * Math.PI) / 3],
      },
      0,
    );
  return b.build();
};

// ---- MONOLITH's ----

const deskTidy = (): Model => {
  const b = new ModelBuilder();
  b.box(0.24, 0.1, 0.12, BLACK, { at: [0, 0.05, 0] }, 0.01);
  b.box(0.1, 0.16, 0.1, BLACK, { at: [-0.07, 0.08, -0.01] }, 0.01);
  for (let k = 0; k < 4; k++)
    b.box(
      0.012,
      0.13,
      0.012,
      k % 2 ? GILT : BLACK_SOFT,
      { at: [-0.09 + k * 0.014, 0.2, -0.01], rot: [0, 0, (k - 1.5) * 0.12] },
      0,
    );
  b.box(0.1, 0.012, 0.08, PAPER, { at: [0.06, 0.106, 0] }, 0);
  b.box(0.06, 0.004, 0.003, GILT, { at: [0.04, 0.05, 0.062] }, 0);
  return b.build();
};

const crystalAward = (): Model => {
  const b = new ModelBuilder();
  // A crystal monolith on a black base, a gilt plate: SYNERGY 2022.
  b.box(0.16, 0.06, 0.12, BLACK, { at: [0, 0.03, 0] }, 0.008);
  b.box(0.1, 0.03, 0.003, GILT, { at: [0, 0.03, 0.061] }, 0);
  b.box(0.09, 0.34, 0.05, 0xc8e0ea, { at: [0, 0.23, 0], rot: [0, 0.3, 0] }, 0.012);
  b.pane(0.11, 0.36, 0.07, GLASS, { at: [0, 0.24, 0], rot: [0, 0.3, 0] });
  b.box(0.06, 0.006, 0.04, WHITE, { at: [0, 0.41, 0], rot: [0, 0.3, 0] }, 0);
  return b.build();
};

const monolithBinder = (): Model => {
  const b = new ModelBuilder();
  // THE MONOLITH WAY, three volumes, the middle one with a `yotta.` sticker slapped on its spine.
  for (let k = 0; k < 3; k++) {
    const x = -0.08 + k * 0.08;
    b.box(0.07, 0.26, 0.2, BLACK, { at: [x, 0.13, 0], rot: [0, 0, k === 2 ? -0.18 : 0] }, 0.008);
    b.box(0.04, 0.08, 0.003, WHITE, { at: [x, 0.17, 0.101], rot: [0, 0, k === 2 ? -0.18 : 0] }, 0);
    text(b, String(k + 1), x, 0.17, 0.104, 0.008, INK);
    b.box(0.07, 0.008, 0.003, GILT, { at: [x, 0.07, 0.101], rot: [0, 0, k === 2 ? -0.18 : 0] }, 0);
  }
  sticker(b, 0, 0.1, 0.102, 0.03, 0.4);
  return b.build();
};

const deskPhone = (): Model => {
  const b = new ModelBuilder();
  const base = framed(b, [0, 0, 0], [0, 0.15, 0]);
  base.box(0.24, 0.05, 0.18, BLACK, { at: [0, 0.03, 0], rot: [-0.25, 0, 0] }, 0.012);
  base.box(0.07, 0.03, 0.06, 0x1a2a2a, { at: [0.05, 0.065, 0.02], rot: [-0.25, 0, 0] }, 0.004);
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++)
      base.box(
        0.018,
        0.008,
        0.018,
        0x5a5e66,
        { at: [-0.06 + c * 0.024, 0.062 - r * 0.008, -0.01 + r * 0.03], rot: [-0.25, 0, 0] },
        0,
      );
  base.capsule(0.022, 0.18, BLACK, { at: [0, 0.075, -0.06], rot: [0, 0, Math.PI / 2] });
  base.led(0.008, 0xff6a40, { at: [0.1, 0.06, 0.06] });
  return b.build();
};

const newtonCradle = (): Model => {
  const b = new ModelBuilder();
  // The executive desk toy: chrome balls hanging in a black frame, one swung out.
  b.box(0.3, 0.02, 0.14, BLACK, { at: [0, 0.01, 0] }, 0.006);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      b.box(0.012, 0.2, 0.012, CHROME, { at: [sx * 0.13, 0.11, sz * 0.055] }, 0);
  for (const sz of [-1, 1]) b.box(0.27, 0.012, 0.012, CHROME, { at: [0, 0.21, sz * 0.055] }, 0);
  for (let k = 0; k < 5; k++) {
    const swung = k === 0;
    const x = -0.08 + k * 0.04 - (swung ? 0.05 : 0);
    b.sphere(0.02, CHROME, { at: [x, swung ? 0.1 : 0.08, 0] });
    for (const sz of [-1, 1])
      b.box(
        0.003,
        0.12,
        0.003,
        0xa0a6ac,
        {
          at: [(x + (-0.08 + k * 0.04)) / 2, 0.15, sz * 0.03],
          rot: [sz * 0.4, 0, swung ? -0.4 : 0],
        },
        0,
      );
  }
  return b.build();
};

const blackMug = (): Model => {
  const b = new ModelBuilder();
  b.cylinder(0.065, 0.06, 0.15, BLACK, { at: [0, 0.075, 0] }, 16);
  b.cylinder(0.057, 0.057, 0.005, 0x3a2a20, { at: [0, 0.145, 0] }, 16);
  b.torus(0.038, 0.012, BLACK, { at: [0.072, 0.08, 0] });
  monoM(b, 0, 0.085, 0.066, 0.05, GILT);
  // A coaster under it, and a used teabag-free spoon.
  b.cylinder(0.09, 0.09, 0.008, BLACK_SOFT, { at: [0, 0.004, 0] }, 18);
  return b.build();
};

const nameplate = (): Model => {
  const b = new ModelBuilder();
  // A gilt desk nameplate, VP SYNERGY, its name scratched off.
  b.box(0.34, 0.03, 0.1, BLACK, { at: [0, 0.015, 0] }, 0.008);
  b.box(0.32, 0.1, 0.02, GILT, { at: [0, 0.08, 0.01], rot: [-0.3, 0, 0] }, 0.006);
  const t = framed(b, [0, 0.08, 0.022], [-0.3, 0, 0]);
  text(t, 'VP SYNERGY', 0, 0.015, 0, 0.0075, INK);
  t.box(0.2, 0.012, 0.003, 0x8a7a5a, { at: [0, -0.02, 0], rot: [0, 0, 0.05] }, 0);
  return b.build();
};

const annualReports = (): Model => {
  const b = new ModelBuilder();
  // Glossy black annual reports, FY RECORD, fanned in a pile.
  for (let k = 0; k < 5; k++)
    b.box(
      0.26,
      0.02,
      0.2,
      k % 2 ? BLACK : BLACK_SOFT,
      { at: [0, 0.01 + k * 0.02, 0], rot: [0, (k - 2) * 0.14, 0] },
      0.004,
    );
  b.box(0.18, 0.004, 0.04, GILT, { at: [0, 0.1, 0.04], rot: [0, 0.28, 0] }, 0);
  const t = framed(b, [0, 0.102, -0.02], [-Math.PI / 2, 0, 0.28]);
  text(t, 'FY', 0, 0, 0, 0.012, GILT);
  return b.build();
};

const fakeTopiary = (): Model => {
  const b = new ModelBuilder();
  // A plastic boxwood ball in a square black pot, a bit dusty.
  b.box(0.18, 0.16, 0.18, BLACK, { at: [0, 0.08, 0] }, 0.01);
  b.box(0.16, 0.01, 0.16, 0x4a4036, { at: [0, 0.158, 0] }, 0);
  b.box(0.014, 0.08, 0.014, 0x5a4a3a, { at: [0, 0.2, 0] }, 0);
  b.sphere(0.13, 0x5a7a5a, { at: [0, 0.32, 0] });
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    b.sphere(0.04, 0x6a8a66, {
      at: [Math.cos(a) * 0.1, 0.33 + Math.sin(a * 2) * 0.04, Math.sin(a) * 0.1],
    });
  }
  return b.build();
};

const puttingCup = (): Model => {
  const b = new ModelBuilder();
  // The putting cup that came with the corner office: green mat, cup, a ball short of it, the putter.
  b.box(0.34, 0.01, 0.12, 0x4a7a52, { at: [0, 0.005, 0.02] }, 0.004);
  b.cylinder(0.035, 0.035, 0.012, BLACK, { at: [0.12, 0.008, 0.02] }, 14);
  b.box(0.004, 0.1, 0.004, WHITE, { at: [0.12, 0.06, 0.02] }, 0);
  b.box(0.04, 0.025, 0.003, 0xb8342c, { at: [0.14, 0.095, 0.02] }, 0);
  b.sphere(0.018, WHITE, { at: [0.04, 0.028, 0.03] });
  b.box(0.016, 0.38, 0.016, CHROME, { at: [-0.12, 0.19, -0.06], rot: [0.2, 0, 0.25] }, 0);
  b.box(0.08, 0.025, 0.02, BLACK, { at: [-0.08, 0.015, -0.03] }, 0.006);
  b.box(0.026, 0.09, 0.026, BLACK, { at: [-0.16, 0.36, -0.1], rot: [0.2, 0, 0.25] }, 0.008);
  return b.build();
};

const deskGlobe = (): Model => {
  const b = new ModelBuilder();
  b.cylinder(0.07, 0.09, 0.03, BLACK, { at: [0, 0.015, 0] }, 16);
  b.box(0.016, 0.12, 0.016, GILT, { at: [0, 0.09, 0] }, 0);
  b.torus(0.12, 0.008, GILT, { at: [0, 0.25, 0], rot: [0, Math.PI / 2, 0.4] }, Math.PI * 1.2);
  b.sphere(0.11, 0x4a6a8a, { at: [0, 0.25, 0] });
  for (const [x, y, z, s] of [
    [0.05, 0.3, 0.07, 0.05],
    [-0.06, 0.22, 0.07, 0.045],
    [0.02, 0.2, 0.09, 0.03],
  ] as const)
    b.sphere(s, 0x8a9a6a, { at: [x, y, z] }, [1.2, 0.8, 0.5]);
  return b.build();
};

const lanyardStand = (): Model => {
  const b = new ModelBuilder();
  // A stand of MONOLITH lanyards nobody will wear again.
  b.box(0.18, 0.02, 0.12, BLACK, { at: [0, 0.01, 0] }, 0.006);
  b.box(0.018, 0.3, 0.018, CHROME, { at: [0, 0.15, 0] }, 0);
  b.box(0.2, 0.014, 0.014, CHROME, { at: [0, 0.29, 0] }, 0);
  for (let k = 0; k < 4; k++) {
    const x = -0.08 + k * 0.053;
    b.box(0.012, 0.18, 0.006, BLACK, { at: [x, 0.2, 0.012], rot: [0, 0, (k - 1.5) * 0.06] }, 0);
    b.box(0.05, 0.065, 0.006, k === 2 ? VIOLET : WHITE, { at: [x, 0.09, 0.016] }, 0);
    if (k !== 2) monoM(b, x, 0.1, 0.02, 0.02, BLACK);
  }
  return b.build();
};

// ---- By the doors ----

const envelopeTray = (): Model => {
  const b = new ModelBuilder();
  // A two-tier wire tray of internal mail envelopes, IN and OUT.
  for (let t = 0; t < 2; t++) {
    const y = t * 0.08;
    b.box(0.3, 0.012, 0.22, 0x5a5e66, { at: [0, y + 0.006, 0] }, 0.004);
    for (const sx of [-1, 1])
      b.box(0.008, 0.06, 0.22, 0x5a5e66, { at: [sx * 0.15, y + 0.04, 0] }, 0);
    for (let k = 0; k < 3; k++)
      b.box(
        0.26,
        0.012,
        0.18,
        k % 2 ? 0xe2d4ae : PAPER,
        { at: [0.01 * k, y + 0.02 + k * 0.012, 0], rot: [0, (k - 1) * 0.08 + t * 0.1, 0] },
        0,
      );
  }
  b.box(0.008, 0.08, 0.008, 0x5a5e66, { at: [-0.14, 0.12, -0.1] }, 0);
  b.box(0.008, 0.08, 0.008, 0x5a5e66, { at: [0.14, 0.12, -0.1] }, 0);
  return b.build();
};

const parcelStack = (): Model => {
  const b = new ModelBuilder();
  const box = (x: number, y: number, w: number, h: number, d: number, turn: number) => {
    const c = framed(b, [x, y, 0], [0, turn, 0]);
    c.box(w, h, d, CARDBOARD, { at: [0, h / 2, 0] }, 0.012);
    c.box(w + 0.004, 0.004, 0.05, BROWN_TAPE, { at: [0, h + 0.001, 0] }, 0);
    c.box(0.1, 0.07, 0.003, PAPER, { at: [0.02, h * 0.55, d / 2 + 0.002] }, 0);
    c.box(0.06, 0.008, 0.002, INK, { at: [0.02, h * 0.55 + 0.012, d / 2 + 0.004] }, 0);
  };
  box(0, 0, 0.3, 0.14, 0.22, 0.06);
  box(0.02, 0.14, 0.2, 0.1, 0.16, -0.15);
  b.box(0.18, 0.012, 0.12, PAPER, { at: [-0.04, 0.246, 0.0], rot: [0, 0.3, 0] }, 0);
  return b.build();
};

const shipLabels = (): Model => {
  const b = new ModelBuilder();
  // A roll of SHIP IT labels and a tape gun, the dock's own.
  b.cylinder(0.08, 0.08, 0.08, WHITE, { at: [-0.07, 0.04, 0], rot: [0, 0, Math.PI / 2] }, 18);
  b.cylinder(0.03, 0.03, 0.082, CARDBOARD, { at: [-0.07, 0.04, 0], rot: [0, 0, Math.PI / 2] }, 12);
  b.box(0.08, 0.004, 0.16, WHITE, { at: [-0.07, 0.003, 0.12] }, 0);
  for (let k = 0; k < 2; k++)
    b.box(0.06, 0.003, 0.05, 0x3fa886, { at: [-0.07, 0.006, 0.09 + k * 0.07] }, 0);
  b.box(0.16, 0.04, 0.05, 0x3a3c42, { at: [0.1, 0.022, 0.02], rot: [0, 0.4, 0] }, 0.01);
  b.cylinder(
    0.05,
    0.05,
    0.05,
    BROWN_TAPE,
    { at: [0.12, 0.08, 0.0], rot: [Math.PI / 2, 0.4, 0] },
    16,
  );
  return b.build();
};

const parcelOut = (): Model => {
  const b = new ModelBuilder();
  // An outgoing release, boxed flat, with a SHIP IT label and a violet strap.
  b.box(0.3, 0.13, 0.22, CARDBOARD, { at: [0, 0.065, 0] }, 0.012);
  b.box(0.304, 0.03, 0.224, VIOLET, { at: [0, 0.065, 0] }, 0.004);
  b.box(0.03, 0.134, 0.224, VIOLET, { at: [0.06, 0.065, 0] }, 0.004);
  const t = framed(b, [-0.06, 0.131, 0.02], [-Math.PI / 2, 0, 0]);
  t.box(0.13, 0.09, 0.003, WHITE, {}, 0);
  text(t, 'SHIP', 0, 0.015, 0.002, 0.0065, 0x2a8a6a);
  text(t, 'IT', 0, -0.018, 0.002, 0.0065, 0x2a8a6a);
  return b.build();
};

const merchSpill = (): Model => {
  const b = new ModelBuilder();
  // MONOLITH merch on its way out: a black mug on its side, lanyards in a tangle, a foam M.
  b.cylinder(0.06, 0.055, 0.14, BLACK, { at: [-0.06, 0.06, 0.02], rot: [0, 0.5, Math.PI / 2] }, 14);
  b.torus(0.07, 0.01, BLACK, { at: [0.08, 0.01, 0.04], rot: [Math.PI / 2, 0, 0] }, Math.PI * 1.7);
  b.torus(
    0.05,
    0.01,
    BLACK_SOFT,
    { at: [0.1, 0.02, 0.0], rot: [Math.PI / 2 - 0.3, 0, 1] },
    Math.PI * 1.5,
  );
  b.box(0.05, 0.065, 0.008, WHITE, { at: [0.14, 0.012, 0.09], rot: [-Math.PI / 2, 0, 0.4] }, 0);
  // A foam M, the old logo's merch, lying where it fell.
  const m = framed(b, [0.0, 0.03, -0.06], [-Math.PI / 2 + 0.25, 0, -0.2]);
  for (const sx of [-1, 1]) {
    m.box(0.04, 0.18, 0.06, BLACK_SOFT, { at: [sx * 0.07, 0, 0] }, 0.01);
    m.box(0.04, 0.12, 0.06, BLACK_SOFT, { at: [sx * 0.03, 0.03, 0], rot: [0, 0, sx * 0.55] }, 0.01);
  }
  return b.build();
};

const lanyardTangle = (): Model => {
  const b = new ModelBuilder();
  // MONOLITH lanyards in a tangle, their badges face up, one with a `yotta.` sticker over the M.
  for (const [x, z, r, a] of [
    [-0.06, 0.0, 0.09, 0.2],
    [0.05, 0.03, 0.08, 1.3],
    [0.0, -0.05, 0.07, 2.4],
  ] as const)
    b.torus(r, 0.01, BLACK, { at: [x, 0.012 + r * 0.05, z], rot: [Math.PI / 2 - 0.15, 0, a] });
  for (const [x, z, t, c] of [
    [-0.12, 0.1, 0.3, WHITE],
    [0.1, 0.12, -0.4, WHITE],
    [0.02, 0.16, 0.1, VIOLET],
  ] as const) {
    b.box(0.07, 0.012, 0.09, c, { at: [x, 0.01, z], rot: [0, t, 0] }, 0.003);
    if (c === WHITE) {
      const f = framed(b, [x, 0.0165, z], [-Math.PI / 2, 0, t]);
      monoM(f, 0, 0.01, 0, 0.035, BLACK);
    }
  }
  return b.build();
};

// ---- Low, for the front walls ----

const stickyPad = (): Model => {
  const b = new ModelBuilder();
  b.box(0.14, 0.04, 0.14, 0xd6c060, { at: [-0.04, 0.02, 0], rot: [0, 0.2, 0] }, 0.004);
  b.box(0.12, 0.003, 0.12, 0xd890a8, { at: [0.1, 0.002, 0.04], rot: [0, -0.3, 0] }, 0);
  b.box(0.012, 0.012, 0.16, VIOLET, { at: [0.04, 0.008, -0.03], rot: [0, 0.8, 0] }, 0);
  return b.build();
};

const notebook = (): Model => {
  const b = new ModelBuilder();
  b.box(0.22, 0.025, 0.16, 0x3a5a8a, { at: [0, 0.013, 0], rot: [0, -0.15, 0] }, 0.006);
  b.box(0.2, 0.002, 0.004, WHITE, { at: [0, 0.026, -0.04], rot: [0, -0.15, 0] }, 0);
  sticker(b, 0.03, 0.027, 0.02, 0.03, 0);
  b.box(0.012, 0.012, 0.18, INK, { at: [0.1, 0.03, 0.02], rot: [0, 0.4, 0] }, 0);
  return b.build();
};

const stickerSheet = (): Model => {
  const b = new ModelBuilder();
  b.box(0.2, 0.004, 0.26, WHITE, { at: [0, 0.002, 0], rot: [0, 0.2, 0] }, 0);
  const t = framed(b, [0, 0.005, 0], [0, 0.2, 0]);
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 2; c++)
      t.cylinder(
        0.035,
        0.035,
        0.003,
        r === 1 && c === 0 ? WHITE : VIOLET,
        { at: [-0.045 + c * 0.09, 0, -0.08 + r * 0.08] },
        14,
      );
  return b.build();
};

const cardTray = (): Model => {
  const b = new ModelBuilder();
  b.box(0.16, 0.03, 0.1, BLACK, { at: [0, 0.015, 0] }, 0.006);
  for (let k = 0; k < 3; k++)
    b.box(
      0.13,
      0.006,
      0.08,
      WHITE,
      { at: [0, 0.033 + k * 0.006, 0], rot: [0, (k - 1) * 0.08, 0] },
      0,
    );
  const t = framed(b, [0, 0.05, 0], [-Math.PI / 2, 0, 0]);
  monoM(t, 0, 0, 0, 0.04, BLACK);
  return b.build();
};

const coaster = (): Model => {
  const b = new ModelBuilder();
  b.cylinder(0.08, 0.08, 0.012, BLACK, { at: [0, 0.006, 0] }, 18);
  b.torus(0.065, 0.004, GILT, { at: [0, 0.013, 0], rot: [Math.PI / 2, 0, 0] });
  b.cylinder(0.05, 0.05, 0.004, BLACK_SOFT, { at: [0.12, 0.002, 0.04] }, 16);
  return b.build();
};

const goldPen = (): Model => {
  const b = new ModelBuilder();
  b.box(0.18, 0.03, 0.06, BLACK, { at: [0, 0.015, 0], rot: [0, 0.3, 0] }, 0.008);
  b.add(new THREE.CylinderGeometry(0.01, 0.01, 0.2, 10), GILT, {
    at: [0.02, 0.04, 0],
    rot: [0, 0.3, Math.PI / 2],
  });
  return b.build();
};

// ---- The front walls' clusters ----

const frontCables = (): Model => {
  const b = new ModelBuilder();
  // The box of the garage's cables, cut down to a tray: coils heaped in it, one trailing over the lip.
  const w = 0.26;
  const h = 0.09;
  const d = 0.2;
  b.box(w, h, d, CARDBOARD, { at: [0, h / 2, 0] }, 0.01);
  b.box(
    w + 0.01,
    0.01,
    0.04,
    tint(CARDBOARD, -0.08),
    { at: [0, h + 0.004, d / 2 + 0.01], rot: [0.5, 0, 0] },
    0.003,
  );
  [0x3a3c42, 0xc0a040, 0x4a6a9a, 0xb84a3a].forEach((c, k) =>
    b.torus(0.055 + (k % 2) * 0.015, 0.011, c, {
      at: [-0.07 + k * 0.045, h + 0.012, k % 2 ? 0.025 : -0.025],
      rot: [Math.PI / 2 - 0.25 + k * 0.12, 0, k * 0.5],
    }),
  );
  b.box(0.012, 0.012, 0.16, 0x3a3c42, { at: [0.1, h - 0.02, d / 2 + 0.05], rot: [0.7, 0.3, 0] }, 0);
  b.box(0.15, 0.05, 0.003, PAPER, { at: [-0.03, h * 0.5, d / 2 + 0.002] }, 0);
  text(b, 'GARAGE', -0.03, h * 0.5 + 0.008, d / 2 + 0.004, 0.0055, INK);
  text(b, 'CABLES', -0.03, h * 0.5 - 0.012, d / 2 + 0.004, 0.0055, INK);
  return b.build();
};

const flyerStack = (): Model => {
  const b = new ModelBuilder();
  // A stack of `yotta.` flyers for the campus, a few fanned off the top.
  for (let k = 0; k < 6; k++)
    b.box(
      0.2,
      0.008,
      0.14,
      k % 2 ? PAPER : 0xe4e0f0,
      { at: [0, 0.004 + k * 0.008, 0], rot: [0, (k - 2.5) * 0.03, 0] },
      0,
    );
  for (const [x, z, t] of [
    [0.08, 0.06, 0.5],
    [-0.09, 0.07, -0.35],
  ] as const) {
    b.box(0.2, 0.004, 0.14, VIOLET, { at: [x, 0.05, z], rot: [0, t, 0] }, 0);
    const f = framed(b, [x, 0.0525, z], [-Math.PI / 2, 0, t]);
    lower(f, 0, 0, 0, 0.0055, WHITE);
  }
  b.box(0.2, 0.004, 0.14, VIOLET, { at: [0, 0.05, 0] }, 0);
  const f = framed(b, [0, 0.0525, 0], [-Math.PI / 2, 0, 0]);
  lower(f, 0, 0.01, 0, 0.0065, WHITE);
  return b.build();
};

const cuttingJar = (): Model => {
  const b = new ModelBuilder();
  // A cutting of Prod in a short jam jar of water, roots showing, two leaves up.
  b.pane(0.11, 0.11, 0.11, GLASS, { at: [0, 0.055, 0] });
  b.box(0.1, 0.07, 0.1, 0x9cc8d4, { at: [0, 0.035, 0] }, 0.004);
  b.cylinder(0.06, 0.06, 0.02, 0xb8a888, { at: [0, 0.115, 0] }, 12);
  for (let k = 0; k < 3; k++)
    b.box(
      0.005,
      0.05,
      0.005,
      0xd8c8a0,
      { at: [-0.015 + k * 0.015, 0.04, 0], rot: [0, 0, (k - 1) * 0.3] },
      0,
    );
  b.box(0.012, 0.06, 0.012, 0x5a7a3a, { at: [0, 0.14, 0] }, 0);
  for (const [x, y, r] of [
    [-0.05, 0.15, 0.6],
    [0.05, 0.16, -0.6],
    [0.0, 0.165, 0.1],
  ] as const)
    b.sphere(0.05, LEAF_DARK, { at: [x, y, 0], rot: [0, 0, r] }, [1.3, 0.4, 0.9]);
  return b.build();
};

const bindersFlat = (): Model => {
  const b = new ModelBuilder();
  // THE MONOLITH WAY, three volumes lying flat, spines to the room, the top one stickered.
  for (let k = 0; k < 3; k++) {
    const y = 0.024 + k * 0.046;
    const t = (k - 1) * 0.12;
    b.box(0.24, 0.044, 0.18, BLACK, { at: [0, y, 0], rot: [0, t, 0] }, 0.006);
    const s = framed(b, [0, y, 0], [0, t, 0]);
    s.box(0.1, 0.022, 0.003, WHITE, { at: [-0.04, 0, 0.091] }, 0);
    text(s, String(k + 1), -0.04, 0, 0.094, 0.005, INK);
    s.box(0.24, 0.006, 0.003, GILT, { at: [0, -0.014, 0.091] }, 0);
  }
  const top = framed(b, [0, 0.141, 0], [-Math.PI / 2, 0.12, 0]);
  monoM(top, 0, 0.02, 0, 0.08, GILT);
  sticker(top, 0.01, 0.015, 0.001, 0.035, 0.4);
  return b.build();
};

const awardWrapped = (): Model => {
  const b = new ModelBuilder();
  // The crystal award on its side in bubble wrap, taped shut, a tag: FRAGILE.
  b.box(0.22, 0.1, 0.13, 0xd8e2e6, { at: [0, 0.05, 0], rot: [0, 0.2, 0] }, 0.03);
  const w = framed(b, [0, 0, 0], [0, 0.2, 0]);
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 3; j++)
      w.sphere(0.012, 0xeef4f6, { at: [-0.08 + i * 0.04, 0.1, -0.04 + j * 0.04] }, [1, 0.5, 1]);
  w.box(0.03, 0.104, 0.134, BROWN_TAPE, { at: [0.04, 0.05, 0] }, 0);
  w.box(0.09, 0.06, 0.12, 0xb8d4e0, { at: [-0.03, 0.05, 0] }, 0.01);
  w.box(0.07, 0.004, 0.05, 0xd06a3a, { at: [-0.05, 0.103, 0.03], rot: [0, 0.3, 0] }, 0);
  return b.build();
};

const frontTidy = (): Model => {
  const b = new ModelBuilder();
  // A black letter tray and a squat pen cup, gilt pens in it, a stack of MONOLITH memos.
  b.box(0.22, 0.05, 0.16, BLACK, { at: [0.02, 0.025, 0] }, 0.008);
  b.box(0.18, 0.012, 0.13, PAPER, { at: [0.02, 0.05, 0] }, 0);
  b.box(0.1, 0.004, 0.003, INK, { at: [0.02, 0.057, 0.03] }, 0);
  b.cylinder(0.04, 0.04, 0.1, BLACK_SOFT, { at: [-0.12, 0.05, 0.03] }, 14);
  for (let k = 0; k < 3; k++)
    b.box(
      0.01,
      0.1,
      0.01,
      k === 1 ? BLACK : GILT,
      { at: [-0.13 + k * 0.012, 0.12, 0.03], rot: [0, 0, (k - 1) * 0.18] },
      0,
    );
  return b.build();
};

const lanyardPile = (): Model => {
  const b = new ModelBuilder();
  // A heap of black MONOLITH lanyards, their badges face up; one swapped for a violet YOTTA one.
  for (const [x, z, r, a, c] of [
    [-0.06, 0.0, 0.09, 0.2, BLACK],
    [0.05, 0.03, 0.08, 1.3, BLACK_SOFT],
    [0.0, -0.05, 0.07, 2.4, BLACK],
    [0.03, 0.0, 0.06, 0.8, VIOLET],
  ] as const)
    b.torus(r, 0.011, c, { at: [x, 0.016 + r * 0.06, z], rot: [Math.PI / 2 - 0.18, 0, a] });
  for (const [x, z, t, c] of [
    [-0.12, 0.09, 0.3, WHITE],
    [0.11, 0.1, -0.4, WHITE],
    [-0.02, 0.13, 0.1, WHITE],
  ] as const) {
    b.box(0.07, 0.012, 0.09, c, { at: [x, 0.012, z], rot: [0, t, 0] }, 0.003);
    const f = framed(b, [x, 0.0185, z], [-Math.PI / 2, 0, t]);
    monoM(f, 0, 0.01, 0, 0.035, BLACK);
  }
  return b.build();
};

const badgeTray = (): Model => {
  const b = new ModelBuilder();
  // A black tray of VISITOR badges in rows, red strips across their tops, one missing.
  b.box(0.24, 0.03, 0.16, BLACK, { at: [0, 0.015, 0] }, 0.006);
  for (let r = 0; r < 2; r++)
    for (let c = 0; c < 3; c++) {
      if (r === 1 && c === 2) continue;
      const x = -0.07 + c * 0.07;
      const z = -0.035 + r * 0.07;
      b.box(0.06, 0.01, 0.06, WHITE, { at: [x, 0.034, z], rot: [-0.25, 0, 0] }, 0);
      b.box(0.06, 0.004, 0.015, 0xb23a32, { at: [x, 0.042, z - 0.02], rot: [-0.25, 0, 0] }, 0);
    }
  return b.build();
};

const leafDrift = (): Model => {
  const b = new ModelBuilder();
  // A few amber leaves blown against the lip, one curled.
  for (const [x, z, a, c, curl] of [
    [-0.08, 0.02, 0.4, 0xc0802e, 0],
    [0.0, 0.05, 1.6, 0xae6a2e, 0.3],
    [0.08, 0.0, 2.6, 0xc89a44, 0],
    [0.04, 0.09, 0.9, 0x9a5c2c, 0],
    [-0.03, -0.04, 2.0, 0xb8862e, 0.4],
  ] as const)
    b.sphere(0.04, c, { at: [x, 0.006 + curl * 0.02, z], rot: [curl, a, 0] }, [1.4, 0.14, 0.8]);
  return b.build();
};

/** YOTTA's plant on its corner pier: a snake plant in a big violet pot, `yotta.` on the pot. */
const pierPlant = (): Model => {
  const b = new ModelBuilder();
  b.cylinder(0.12, 0.095, 0.15, VIOLET, { at: [0, 0.075, 0] }, 18);
  b.cylinder(0.11, 0.11, 0.012, 0x5a4030, { at: [0, 0.146, 0] }, 18);
  const t = framed(b, [0, 0.08, 0.112], [-0.16, 0, 0]);
  lower(t, 0, 0, 0, 0.006, WHITE);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + 0.3;
    const h = 0.16 + ((k * 5) % 3) * 0.035;
    const lean = 0.12 + (k % 3) * 0.06;
    b.box(
      0.04,
      h,
      0.012,
      k % 2 ? LEAF : LEAF_DARK,
      {
        at: [Math.cos(a) * 0.04, 0.15 + h / 2, Math.sin(a) * 0.04],
        rot: [Math.sin(a) * lean, -a, -Math.cos(a) * lean],
      },
      0.004,
    );
  }
  return b.build();
};

/** How much over life size the full walls' kit stands (the low kit stays as built, under its cap). */
export const TOP_GROW = 1.3;
const LOW_KINDS: ReadonlySet<string> = new Set([
  'stickyPad',
  'notebook',
  'stickerSheet',
  'cardTray',
  'coaster',
  'goldPen',
  'lanyardTangle',
  'merchSpill',
  'shipLabels',
  'parcelOut',
  'envelopeTray',
  'frontCables',
  'frontPrinter',
  'frontMug',
  'flyerStack',
  'cuttingJar',
  'bindersFlat',
  'frontPhone',
  'awardWrapped',
  'frontTidy',
  'lanyardPile',
  'badgeTray',
  'leafDrift',
]);

/** The low kit spreads wider, never taller (it stays under the front strip's cap). */
const LOW_SPREAD = 1.35;

/** The front walls' clusters: the nearest, biggest tops in frame, so their kit stands chunkier (still under 0.25). */
const FRONT_KINDS: ReadonlySet<string> = new Set([
  'frontCables',
  'frontPrinter',
  'frontMug',
  'flyerStack',
  'cuttingJar',
  'bindersFlat',
  'frontPhone',
  'awardWrapped',
  'frontTidy',
  'lanyardPile',
  'badgeTray',
]);
const FRONT_GROW = [1.5, 1.2, 1.5] as const;

function grown(model: Model, kind: string): Model {
  const m = FRONT_KINDS.has(kind)
    ? new THREE.Matrix4().makeScale(...FRONT_GROW)
    : LOW_KINDS.has(kind)
      ? new THREE.Matrix4().makeScale(LOW_SPREAD, 1, LOW_SPREAD)
      : new THREE.Matrix4().makeScale(TOP_GROW, TOP_GROW, TOP_GROW);
  for (const g of [model.body, model.glow, model.glass]) g?.applyMatrix4(m);
  return model;
}

const BUILT: Readonly<Record<CampusTopKind, () => Model>> = {
  cableBox,
  violetMug,
  plantCutting,
  labelPrinter,
  stickerRolls,
  hoodieStack,
  succulent,
  rubberDuck,
  stickerLaptop,
  headphones,
  pothos,
  deskFan,
  deskTidy,
  crystalAward,
  monolithBinder,
  deskPhone,
  newtonCradle,
  blackMug,
  nameplate,
  annualReports,
  fakeTopiary,
  puttingCup,
  deskGlobe,
  lanyardStand,
  envelopeTray,
  parcelStack,
  shipLabels,
  parcelOut,
  merchSpill,
  lanyardTangle,
  stickyPad,
  notebook,
  stickerSheet,
  cardTray,
  coaster,
  goldPen,
  frontCables,
  frontPrinter: labelPrinter,
  frontMug: violetMug,
  flyerStack,
  cuttingJar,
  bindersFlat,
  frontPhone: deskPhone,
  awardWrapped,
  frontTidy,
  lanyardPile,
  badgeTray,
  leafDrift,
  pierPlant,
};

/** Every wall-top prop, by its name in the plan: the high kit grown over life size, the low kit spread wider. */
export const CAMPUS_TOPS: Readonly<Record<CampusTopKind, () => Model>> = Object.fromEntries(
  Object.entries(BUILT).map(([k, build]) => [k, () => grown(build(), k)]),
) as Record<CampusTopKind, () => Model>;
