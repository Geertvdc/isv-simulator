import type { LevelMap } from '../../../sim/level';
import { getTile } from '../../../sim/level';
import { gridToWorld, projectPoint } from '../../projection';
import { tint } from '../kit';
import { WALL_HEIGHT } from '../layout';
import { towerSpans, TOWERS_GROUND_Y } from '../towers/levels';
import type { SetPiece } from '../setDressing/shared';
import {
  atriumLantern,
  bubbleLogo,
  BUBBLE_W,
  campusHall,
  cradle,
  cursor,
  darkFacade,
  fanBlades,
  fanCase,
  flagPole,
  gangway,
  glassLink,
  goldTree,
  leaning,
  LANTERN,
  LED_GROUPS,
  ledGroup,
  ledWall,
  lightCore,
  lightFacade,
  mainSign,
  mainWord,
  mast,
  MAST_H,
  mastLight,
  MONO_PX,
  monoWidth,
  pathLamp,
  plantDeck,
  PROMPT,
  promptLogo,
  SIGN_AT,
  treeLine,
  tribeFlag,
  tribePerson,
} from '../setDressing/monorepo';
import { scenePose } from './downTheHall';
import {
  type AliveKind,
  GROUND,
  type GroundPainter,
  type GroundPatch,
  type Scene,
  type ScenePiece,
} from './types';

/**
 * 5-3 Monorepo's world (`docs/plan/monorepo-environment.md`): the campus at
 * autumn dusk, two storeys below the towers (`TOWERS_GROUND_Y`). Left the
 * front end's tower in light mode, right the back end's in dark mode: their
 * façades with a logo each under the front walls, their cores behind the
 * back walls. Between them the glass link under the integration room, and
 * the gangway that takes the violet release line straight out to `main`. Behind the
 * courtyard 5-1's Atrium glows with Prod inside; down the sides dark lawns,
 * lamps, golden trees and a few people of each tribe who keep to their own
 * side of the path.
 *
 * The courtyard (`towerSpans().yard`, from `YARD_BACK` to its front edge)
 * belongs to `towers/`: nothing here stands in it. Everything is placed
 * from the map. Pure data.
 */

/** The campus ground: its height over the slab's foot (where the props' lifts count from). */
export const LAWN = TOWERS_GROUND_Y - GROUND;
/** The horizon plane, well under the campus so it never covers the courtyard's paving. */
export const HORIZON_Y = LAWN - 1.6;
const HORIZON = 0x20282c;
/** How far back the courtyard's own ground reaches; behind it the campus goes on. */
export const YARD_BACK = -5;
/** Screen rectangles the HUD covers at 1440×810. */
export const HUD: readonly (readonly [number, number, number, number])[] = [
  [0, 0, 690, 140],
  [14, 619, 218, 734],
  [0, 755, 135, 810],
  [1320, 755, 1440, 810],
  [1370, 0, 1440, 60],
  [640, 770, 800, 800],
];

/** The back end's core: the plant deck's depth behind the back wall, the LED wall's width and height over it. */
export const CORE = { deck: 1.85, led: 5.4, high: 2.6, gap: 0.04 } as const;
/** How far the gangway comes forward: past the bottom of the frame. */
const GANGWAY = 3.6;

/** What the scene is built round, read from the map. Shared with the tests. Pure. */
export interface MonorepoPlan {
  yard: { x0: number; x1: number; z0: number; z1: number };
  seam: number;
  /** The towers' outer x edges and the map's back edge. */
  left: number;
  right: number;
  back: number;
  /** The front edges: the towers' (z), and the integration room's between them. */
  towers: number;
  link: { x0: number; x1: number; z: number };
  /** The release gate's middle, in x. */
  gate: number;
}

export function monorepoPlan(map: LevelMap): MonorepoPlan {
  const { width, height } = map;
  const spans = towerSpans(map) ?? {
    yard: { x0: width / 3, x1: (width * 2) / 3, y0: 0, y1: height / 3 },
    seam: width / 2,
  };
  const frontOf = (x: number) => {
    let z = -1;
    for (let y = 0; y < height; y++) {
      const t = getTile(map, x, y);
      if (t !== null && t !== 'void') z = y;
    }
    return z + 0.5;
  };
  const towers = frontOf(0);
  let x0 = Infinity;
  let x1 = -Infinity;
  let z = towers;
  const ship: number[] = [];
  for (let x = 0; x < width; x++) {
    const f = frontOf(x);
    if (f < towers) {
      x0 = Math.min(x0, x - 0.5);
      x1 = Math.max(x1, x + 0.5);
      z = f;
    }
    for (let y = 0; y < height; y++) if (getTile(map, x, y) === 'ship') ship.push(x);
  }
  const { yard, seam } = spans;
  return {
    yard: { x0: yard.x0, x1: yard.x1, z0: yard.y0, z1: yard.y1 },
    seam,
    left: -0.5,
    right: width - 0.5,
    back: -0.5,
    towers,
    link: { x0, x1, z },
    gate: ship.length > 0 ? ship.reduce((s, x) => s + x, 0) / ship.length : seam,
  };
}

/** The scene round `map`: pure and deterministic. */
export function monorepoScene(map: LevelMap): Scene {
  const plan = monorepoPlan(map);
  const { yard, seam, left: L, right: R, back, towers, link } = plan;
  const pieces: ScenePiece[] = [];
  const ground: GroundPatch[] = [];

  interface PutOptions {
    yaw?: number;
    variant?: number;
    /** Height in the world (0 is the play floor); the campus ground when left out. */
    y?: number;
    size?: number;
    row?: ScenePiece['row'];
    alive?: AliveKind;
    hot?: boolean;
    shade?: number;
  }
  const put = (piece: SetPiece, x: number, z: number, o: PutOptions = {}) => {
    const s = o.size ?? 1;
    const c = o.shade ?? 1;
    pieces.push({
      piece,
      variant: (o.variant ?? 0) % (piece.variants ?? 1),
      at: gridToWorld(x, z, o.y ?? TOWERS_GROUND_Y),
      yaw: o.yaw ?? 0,
      scale: [s, s, s],
      tint: [c, c, c],
      row: o.row ?? 'near',
      ...(o.alive ? { alive: o.alive } : {}),
      ...(o.hot ? { hot: true } : {}),
    });
  };
  /** How far lettering at (x, z) must lean, along x per tile of height, to stand upright on screen. */
  const pose = scenePose(map);
  const lean = (x: number, y: number, z: number) => {
    const at = (dx: number, dy: number) => projectPoint(pose, { x: x + dx, y: y + dy, z }).x;
    return Math.round(((at(0, 0) - at(0, 1)) / (at(1, 0) - at(0, 0))) * 1000) / 1000;
  };
  const patch = (kind: string, x0: number, x1: number, z0: number, z1: number) =>
    ground.push({ kind, x0, x1, z0, z1, y: LAWN });

  // ---- The ground: dark lawns round the courtyard's strip ----
  const far = 40;
  patch('lawn', -far, yard.x0, -far, far);
  patch('lawn', yard.x1, far, -far, far);
  patch('lawn', yard.x0, yard.x1, -far, YARD_BACK);
  patch('lawn', yard.x0, yard.x1, link.z, far);
  // The paths: one down each side, one across behind the towers, one to the Atrium.
  const pathL = L - 2.35;
  const pathR = R + 2.35;
  const pathW = 0.45;
  const crossZ = YARD_BACK - 0.55;
  const atrium = { x: seam + 1.75, z: YARD_BACK - 2.9 };
  patch('path', pathL - pathW, pathL + pathW, crossZ, far);
  patch('path', pathR - pathW, pathR + pathW, crossZ, far);
  patch('path', -far, far, crossZ - pathW, crossZ + pathW);
  const hallFront = atrium.z + LANTERN.d / 2;
  patch('path', atrium.x - 0.5, atrium.x + 0.5, hallFront, crossZ - pathW);
  patch('spill', atrium.x - 1.5, atrium.x + 1.5, hallFront, hallFront + 1);
  // The forecourt under the link: light paving, dark paving, the line between them.
  patch('paleCourt', link.x0, seam, link.z, towers + 2);
  patch('darkCourt', seam, link.x1, link.z, towers + 2);

  // ---- The towers' façades under the front walls ----
  const drop = GROUND - TOWERS_GROUND_Y;
  const face = towers + 0.04;
  const feLen = yard.x0 - L;
  const beLen = R - yard.x1;
  const word = { x: L + 1.85, y: -2.2 };
  put(lightFacade(feLen, drop, [word.x - L - 0.2, word.x - L + BUBBLE_W * 0.84 + 0.1]), L, face, {
    y: GROUND,
    hot: true,
  });
  put(leaning(bubbleLogo, lean(word.x + 2, word.y, face)), word.x, face + 0.17, {
    y: word.y,
    size: 0.84,
  });
  put(cradle(0.95), word.x + BUBBLE_W * 0.84 + 0.42, face + 0.3, {
    y: GROUND - 1.05,
    alive: 'pace',
  });
  const prompt = { x: yard.x1 + 0.35, y: -2.25 };
  const promptW = (monoWidth(PROMPT) + 1) * MONO_PX.w;
  put(darkFacade(beLen, drop, [0.2, promptW + 1.1]), yard.x1, face, { y: GROUND });
  const promptLean = lean(prompt.x + promptW / 2, prompt.y, face);
  put(leaning(promptLogo, promptLean), prompt.x, face + 0.08, { y: prompt.y, hot: true });
  put(leaning(cursor, promptLean), prompt.x + promptW, face + 0.08, {
    y: prompt.y,
    alive: 'blink',
    hot: true,
  });

  // ---- The link between them, and the violet line out to `main` ----
  put(glassLink(link.x1 - link.x0, drop, seam - link.x0), link.x0, link.z + 0.04, {
    y: GROUND,
  });
  put(gangway(GANGWAY), seam, link.z + 0.02, { y: GROUND });
  const sign = { x: seam + SIGN_AT.x, z: link.z + 0.02 + SIGN_AT.z };
  put(mainSign, sign.x, sign.z, { y: GROUND + 0.02 });
  put(leaning(mainWord, lean(sign.x, GROUND, sign.z)), sign.x - 0.5, sign.z + 0.06, {
    y: GROUND - 0.84,
    hot: true,
  });

  // ---- The front end's core, behind the back wall ----
  put(lightCore(feLen, 5, 4), (L + yard.x0) / 2, back - CORE.gap, { y: 0, row: 'far' });

  // ---- The back end's core: the plant deck with its fans, the LED wall, the mast ----
  const deckTop = WALL_HEIGHT - 0.05;
  const cx = (yard.x1 + R) / 2;
  const ledZ = back - CORE.gap - CORE.deck;
  put(plantDeck(beLen, CORE.deck, deckTop - TOWERS_GROUND_Y), cx, ledZ, { row: 'far' });
  const ledX = yard.x1 + CORE.led / 2 + 0.05;
  const wallLean = -lean(yard.x1 + 1.3, deckTop + CORE.high / 2, ledZ);
  put(ledWall(CORE.led, CORE.high, 3, wallLean), ledX, ledZ, { y: deckTop, row: 'far' });
  for (let v = 0; v < LED_GROUPS; v++)
    put(ledGroup(CORE.led, CORE.high), ledX, ledZ + v * 0.001, {
      y: deckTop,
      variant: v,
      row: 'far',
      alive: 'blink',
      hot: true,
    });
  put(
    plantDeck(beLen - CORE.led, 1.2, deckTop - TOWERS_GROUND_Y),
    yard.x1 + (CORE.led + beLen) / 2,
    ledZ - 1.2,
    {
      row: 'far',
    },
  );
  const fans = 3;
  const fanZ = ledZ + CORE.deck / 2;
  for (let k = 0; k < fans; k++) {
    const x = yard.x1 + 0.95 + k * 1.72;
    put(fanCase, x, fanZ, { y: deckTop, row: 'far' });
    put(fanBlades, x, fanZ, { y: deckTop + 0.27, row: 'far', alive: 'spin' });
  }
  const mastAt = { x: R - 1.15, z: ledZ - 0.7 };
  put(mast, mastAt.x, mastAt.z, { y: deckTop, row: 'far' });
  put(mastLight, mastAt.x, mastAt.z, {
    y: deckTop + MAST_H,
    row: 'far',
    alive: 'blink',
    hot: true,
  });

  // ---- A flag for each tribe, on the towers' outer back corners ----
  for (const [x, tribe, dir] of [
    [L - 0.28, 'fe', -1],
    [R + 0.28, 'be', 1],
  ] as const) {
    const h = 2.0;
    put(flagPole(h + 0.4), x, back + 0.9, { y: -0.4 });
    put(tribeFlag(tribe, dir), x, back + 0.9, { y: h - 0.05, alive: 'sway' });
  }

  // ---- The campus behind: the Atrium as a lantern, dark trees, the path to it ----
  put(atriumLantern, atrium.x, atrium.z, { row: 'far', hot: true });
  put(treeLine(14, 1), atrium.x, atrium.z - 2.1, { row: 'far' });
  put(treeLine(18, 2), atrium.x, atrium.z - 3.6, { row: 'far', size: 1.2, shade: 0.8 });

  // ---- The sides: lamps, golden trees in groups, people on their own side of the path ----
  const lamp = (x: number, z: number) => {
    put(pathLamp, x, z, { hot: true });
    patch('pool', x - LAMP_POOL, x + LAMP_POOL, z - LAMP_POOL, z + LAMP_POOL);
  };
  for (const s of [-1, 1] as const) {
    const px = s < 0 ? pathL : pathR;
    for (const z of [-3.4, 0.6, 4.6]) {
      lamp(px + s * 0.66, z);
      // The pool goes on over the path beside the lamp.
      patch(s < 0 ? 'litPathL' : 'litPathR', px - pathW, px + pathW, z - LAMP_POOL, z + LAMP_POOL);
    }
    // One clump of golden trees, a tall one and two smaller.
    const trees: [number, number, number, number][] = [
      [1.75, -1.7, 1.3, 0],
      [2.5, -0.85, 1.0, 1],
      [1.55, -0.65, 0.8, 2],
    ];
    for (const [dx, z, size, v] of trees)
      put(goldTree, px + s * dx, z, { size, variant: v + (s > 0 ? 1 : 0), yaw: z, shade: 0.85 });
    put(treeLine(9, 3 + s), px + s * 3, YARD_BACK - 5.2, { row: 'far' });
  }
  // A campus building behind the back end's tower, people still at work.
  put(campusHall, R + 2.2, YARD_BACK - 1.95, { row: 'far' });
  // Blue keeps left, green keeps right.
  for (const [px, z, v, side, yaw] of [
    [pathL, 1.9, 0, -1, 0],
    [pathL, 2.4, 5, 1, Math.PI],
    [pathL, 5.6, 1, -1, 0.3],
    [pathR, 1.6, 6, 1, 0],
    [pathR, 2.2, 2, -1, Math.PI],
    [pathR, 5.4, 7, 1, -0.3],
  ] as const)
    put(tribePerson, px + side * 0.26, z, { variant: v, yaw, alive: 'pace', size: 0.95 });

  return {
    horizon: HORIZON,
    horizonY: HORIZON_Y,
    ground,
    painters: PAINTERS,
    pieces,
    people: [],
    tufts: [],
  };
}

// ---- The scene's own ground: dark and calm, so the towers glow ----

type Builder = Parameters<GroundPainter>[0];

export const LAWN_DUSK = 0x445554;
const PATH = 0x8d8ba0;
/** A lamp's light on the ground: its colour and how far it reaches. */
const LAMP_LIGHT = 0xffb870;
const LAMP_POOL = 1.2;

function fill(b: Builder, g: GroundPatch, top: number, color: number) {
  b.box(
    g.x1 - g.x0,
    0.004,
    g.z1 - g.z0,
    color,
    { at: [(g.x0 + g.x1) / 2, top, (g.z0 + g.z1) / 2] },
    0,
  );
}

/** The lawn at dusk: one calm dark tone. */
const lawn: GroundPainter = (b, g) => {
  fill(b, g, 0.002, LAWN_DUSK);
};

const path: GroundPainter = (b, g) => {
  fill(b, g, 0.02 + (g.x1 - g.x0 > 5 ? 0 : 0.002), PATH);
};

/** `a` mixed `t` of the way to `c`. */
function mix(a: number, c: number, t: number): number {
  const ch = (k: number) => Math.round(((a >> k) & 255) * (1 - t) + ((c >> k) & 255) * t) << k;
  return ch(16) | ch(8) | ch(0);
}

/** A lamp's warm pool on the grass: soft rings, brighter to the middle. */
const pool: GroundPainter = (b, g) => {
  const cx = (g.x0 + g.x1) / 2;
  const cz = (g.z0 + g.z1) / 2;
  const r = (g.x1 - g.x0) / 2;
  const steps = 9;
  for (let k = 0; k < steps; k++) {
    const u = k / (steps - 1);
    b.cylinder(
      r * (1 - u * 0.8),
      r * (1 - u * 0.8),
      0.002,
      mix(LAWN_DUSK, LAMP_LIGHT, 0.04 + u * u * 0.6),
      { at: [cx, 0.008 + k * 0.0012, cz] },
      28,
    );
  }
};

/** The part of a lamp's pool that falls on the path, the lamp just off its `side` edge: tiles fading with distance. */
const litPath =
  (side: 1 | -1): GroundPainter =>
  (b, g) => {
    const n = 4;
    const m = 14;
    const w = (g.x1 - g.x0) / n;
    const d = (g.z1 - g.z0) / m;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const x = g.x0 + (i + 0.5) * w;
        const z = g.z0 + (j + 0.5) * d;
        const lampX = side < 0 ? g.x0 - 0.21 : g.x1 + 0.21;
        const u = 1 - Math.hypot(x - lampX, z - (g.z0 + g.z1) / 2) / LAMP_POOL;
        if (u <= 0) continue;
        b.box(w, 0.003, d, mix(PATH, LAMP_LIGHT, u * 0.75), { at: [x, 0.026, z] }, 0);
      }
  };

/** The Atrium's light on the ground in front of it, fading out. */
const spill: GroundPainter = (b, g) => {
  const m = 8;
  const d = (g.z1 - g.z0) / m;
  for (let j = 0; j < m; j++) {
    const u = 1 - (j + 0.5) / m;
    b.box(
      g.x1 - g.x0 - (1 - u) * 0.3,
      0.003,
      d,
      mix(LAWN_DUSK, 0xffc878, 0.1 + u * 0.75),
      { at: [(g.x0 + g.x1) / 2, 0.03, g.z0 + (j + 0.5) * d] },
      0,
    );
  }
};

/** Forecourt paving: big square flags, `color`, with faint joints. */
const court =
  (color: number): GroundPainter =>
  (b, g, salt) => {
    fill(b, g, 0.01, tint(color, -0.25));
    const n = Math.round((g.x1 - g.x0) / 0.5);
    const m = Math.round((g.z1 - g.z0) / 0.5);
    const w = (g.x1 - g.x0) / n;
    const d = (g.z1 - g.z0) / m;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++)
        b.box(
          w - 0.03,
          0.006,
          d - 0.03,
          tint(color, ((i * 7 + j * 5 + salt) % 4) * 0.015),
          { at: [g.x0 + (i + 0.5) * w, 0.014, g.z0 + (j + 0.5) * d] },
          0,
        );
  };

const PAINTERS: Readonly<Record<string, GroundPainter>> = {
  lawn,
  path,
  pool,
  litPathL: litPath(-1),
  litPathR: litPath(1),
  spill,
  paleCourt: court(0x9aa6b6),
  darkCourt: court(0x2c333e),
};
