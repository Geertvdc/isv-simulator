import * as THREE from 'three';
import { type ModelBuilder, tint } from '../kit';
import { looks, nth, type SetPiece } from './shared';

/**
 * The Atrium's world pieces (level 5-1, scene `the-atrium`; see
 * `docs/plan/the-atrium-environment.md`): MONOLITH's old campus on an
 * autumn morning, the week YOTTA moved in. Later Big Tech levels reuse the
 * campus pieces (the façades, the autumn trees, the lawns' leaf piles, the
 * leaf robots, the lake, the shuttles).
 *
 * - The campus: the wings' ground-floor façades (board-formed concrete,
 *   oak fins, glass), autumn trees (amber, rust, gold, turning, bare), leaf
 *   piles and a swirl of leaves, Moppy's cousins collecting leaves, a bike
 *   rack, benches, lamps, a low glass pavilion, a wayfinding post.
 * - The release dock: a roller chute from the ship's door down to the
 *   lawn, YOTTA's little electric delivery van with its door open, a dock
 *   light. Under the bin, a debris chute into a skip full of MONOLITH merch.
 * - The mail room: MONOLITH's annexe and its mail belt up into the inbox.
 * - The logo swap: MONOLITH's black-glass main block, its crown rack with
 *   `ITH` still up, `yott` lit violet in place, `a.` going up in a cherry
 *   picker's basket, an O swinging on a strap, an L on the grass, M and N in
 *   a crate, the other O on a pallet, a site fence, cones, a foreman with a
 *   clipboard, the pickers' trailer.
 * - The lake: water, reeds, a timber jetty, a rowing boat, the far shore's
 *   glass boathouse, the campus shuttle.
 *
 * Chunky shapes and few bold colours: campus oak, concrete, MONOLITH black,
 * YOTTA violet, autumn amber, hi-vis yellow; everything a touch greyed so
 * the stations stay the brightest things on screen.
 */

type V3 = [number, number, number];

/** Built-to-measure pieces are cached, so the same scene gives the same pieces (and tests compare). */
const made = new Map<string, SetPiece>();
function once(key: string, make: () => SetPiece): SetPiece {
  let piece = made.get(key);
  if (!piece) {
    piece = make();
    made.set(key, piece);
  }
  return piece;
}

/** A flat box (no bevel). */
function flat(b: ModelBuilder, w: number, h: number, d: number, color: number, at: V3, rot?: V3) {
  b.box(w, h, d, color, rot ? { at, rot } : { at }, 0);
}

/** A flat glowing box (a lit letter's face, a lamp's lens). */
function glowBox(b: ModelBuilder, w: number, h: number, d: number, color: number, at: V3) {
  b.add(new THREE.BoxGeometry(w, h, d), color, { at }, 'glow');
}

/** A bar from `a` to `c`, `t` thick: a rope, a rail, a strut, a boom; `glow` for a neon tube. */
function bar(
  b: ModelBuilder,
  a: V3,
  c: V3,
  t: number,
  color: number,
  layer: 'body' | 'glow' = 'body',
  sides = 8,
): void {
  const d = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
  const len = d.length();
  if (len < 1e-4) return;
  const g = new THREE.CylinderGeometry(t / 2, t / 2, len, sides);
  g.applyQuaternion(
    new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()),
  );
  b.add(g, color, { at: [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2] }, layer);
}

/** A square beam from `a` to `c`, `w` wide: a boom section, a truss chord. */
function beam(b: ModelBuilder, a: V3, c: V3, w: number, h: number, color: number): void {
  const d = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
  const len = d.length();
  if (len < 1e-4) return;
  const g = new THREE.BoxGeometry(w, len, h);
  g.applyQuaternion(
    new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()),
  );
  b.add(g, color, { at: [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2] });
}

/** A number from 0 to 1 for (i, j) with `salt`: deterministic noise for scattering. */
function noise(i: number, j: number, salt: number): number {
  let h = Math.imul(i * 374761393 + j * 668265263 + salt * 2246822519, 1);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return ((h >>> 0) % 10000) / 10000;
}

// ---- Lettering (the same blocky alphabet as 4-1..4-3's signs) ----

const FONT: Readonly<Record<string, string>> = {
  A: '111101111101101',
  B: '110101110101110',
  C: '111100100100111',
  E: '111100110100111',
  H: '101101111101101',
  I: '111010010010111',
  K: '101101110101101',
  L: '100100100100111',
  M: '101111111101101',
  N: '110101101101101',
  O: '111101101101111',
  P: '110101110100100',
  R: '110101110101101',
  S: '011100010001110',
  T: '111010010010010',
  U: '101101101101111',
  W: '101101111111101',
  Y: '101101010010010',
  G: '111100101101111',
  V: '101101101101010',
  '.': '000000000000010',
  '>': '100010001010100',
  ' ': '000000000000000',
};

/** Whether every glyph of `text` is in the alphabet. */
export function spellable(text: string): boolean {
  return Array.from(text).every((ch) => ch in FONT);
}

/** How wide `text` runs in pixels: 3 a glyph and 1 between. */
export function textWidth(text: string): number {
  return Array.from(text).length * 4 - 1;
}

/** Calls `cell(u, row, w)` for each run of lit pixels of `text`, centred on 0; row 0 is the top. */
function glyphs(text: string, cell: (u: number, row: number, w: number) => void): void {
  const cols = textWidth(text);
  Array.from(text).forEach((ch, k) => {
    const glyph = FONT[ch] ?? '';
    for (let r = 0; r < 5; r++) {
      let c = 0;
      while (c < 3) {
        if (glyph[r * 3 + c] !== '1') {
          c++;
          continue;
        }
        let e = c;
        while (e < 3 && glyph[r * 3 + e] === '1') e++;
        cell(k * 4 + c + (e - c) / 2 - cols / 2, r, e - c);
        c = e;
      }
    }
  });
}

/** Letters on a face at depth z facing +z, centred on (x, y), `px` a pixel. */
function letters(
  b: ModelBuilder,
  text: string,
  x: number,
  y: number,
  z: number,
  px: number,
  color: number,
): void {
  glyphs(text, (u, r, w) => {
    flat(b, w * px, px, 0.006, color, [x + u * px, y + (2 - r) * px, z + 0.003]);
  });
}

/** Letters lying on a roof at height y facing up, reading along +x from the camera, centred on (x, z). */
function roofLetters(
  b: ModelBuilder,
  text: string,
  x: number,
  y: number,
  z: number,
  px: number,
  color: number,
): void {
  glyphs(text, (u, r, w) => {
    flat(b, w * px, 0.006, px, color, [x + u * px, y + 0.003, z + (r - 2) * px]);
  });
}

// ---- Colours ----

/** YOTTA violet, and the new sign's lit tubes (a pale violet that blooms). */
export const VIOLET = 0x8a64d8;
const NEON = 0xe2d2ff;
const NEON_CORE = 0xfaf4ff;
/** Campus materials: board-formed concrete, pale oak, black steel, glass. */
const CONCRETE = 0xbab5aa;
const CONCRETE_DARK = 0x938e84;
const OAK = 0xc49a64;
const OAK_DARK = 0x9a7448;
const BLACK_STEEL = 0x2c2e33;
const GLASS = 0x3e5560;
const GLASS_SKY = 0x7393a2;
const LIT = 0xe8d6a8;
/** MONOLITH's black glass and its sky sheen; its old letters' brushed silver. */
const MONO_BLACK = 0x1c2027;
/** The sky caught in the black glass: two slanted bands across the block's face. */
const REFLECT = 0x5a6a80;
const MONO_LIT = 0x66768c;
const SILVER = 0xd8dee6;
const SILVER_SIDE = 0x6a727c;
/** Autumn: amber, rust, gold, brown, and a turning green. */
export const AUTUMN = [0xbf8a55, 0xa0624a, 0xc4a660, 0x86634a, 0x8f9058] as const;
const BARK = 0x5a4b40;
/** Work kit: hi-vis yellow, the pickers' orange, steel, rubber, timber. */
const HIVIS = 0xd8de44;
const PICKER = 0xa88a72;
const STEEL = 0x8c9298;
const STEEL_DARK = 0x4c5258;
const RUBBER = 0x24262a;
const TIMBER = 0xa98a5e;
const CARDBOARD = 0xb08c5e;
const SKINS = [0xc8a890, 0xa07a62, 0x8a6a5a, 0xd8b8a0] as const;
/** The lake. */
export const WATER = 0x4e7a86;

// ---- Little people, built in (far off, at the logo site's scale) ----

/**
 * A tiny worker standing at (x, y, z) facing +z, about 0.55 tall: hi-vis
 * vest over a dark top, a hard hat (`hat`), one arm raised (`reach`, up to
 * a letter or pointing) or both down; `look` picks the skin.
 */
function tinyWorker(
  b: ModelBuilder,
  x: number,
  y: number,
  z: number,
  look: number,
  opts: { hat?: number; reach?: V3; clipboard?: boolean; yaw?: number } = {},
): void {
  const skin = nth(SKINS, look);
  const yaw = opts.yaw ?? 0;
  const rx = (dx: number, dz: number): [number, number] => [
    x + dx * Math.cos(yaw) + dz * Math.sin(yaw),
    z - dx * Math.sin(yaw) + dz * Math.cos(yaw),
  ];
  for (const s of [-1, 1]) {
    const [lx, lz] = rx(s * 0.045, 0);
    flat(b, 0.05, 0.2, 0.06, 0x2e3440, [lx, y + 0.1, lz]);
    flat(b, 0.06, 0.03, 0.08, RUBBER, [lx, y + 0.015, lz + 0.01]);
  }
  b.capsule(0.075, 0.12, 0x3a4050, { at: [x, y + 0.31, z] });
  // The vest, with its silver stripe.
  b.capsule(0.08, 0.08, HIVIS, { at: [x, y + 0.32, z] });
  const [sx, sz] = rx(0, 0.075);
  flat(b, 0.15, 0.02, 0.02, 0xe8ecf0, [sx, y + 0.3, sz], [0, yaw, 0]);
  b.sphere(0.065, skin, { at: [x, y + 0.48, z] });
  b.sphere(0.072, opts.hat ?? 0xf2f2ec, { at: [x, y + 0.51, z] }, [1, 0.62, 1]);
  flat(b, 0.16, 0.012, 0.16, opts.hat ?? 0xf2f2ec, [x, y + 0.5, z], [0, yaw, 0]);
  // Arms: one reaching (to a letter, a control box), the other down; or a clipboard held up.
  const [ax, az] = rx(0.1, 0);
  const [bx, bz] = rx(-0.1, 0);
  if (opts.reach) bar(b, [ax, y + 0.38, az], opts.reach, 0.04, HIVIS);
  else bar(b, [ax, y + 0.38, az], [ax, y + 0.2, az + 0.02], 0.04, HIVIS);
  if (opts.clipboard) {
    const [cx, cz] = rx(-0.02, 0.12);
    bar(b, [bx, y + 0.38, bz], [cx, y + 0.32, cz], 0.04, HIVIS);
    flat(b, 0.11, 0.14, 0.012, 0x6a5a48, [cx, y + 0.34, cz], [-0.6, yaw, 0]);
    flat(b, 0.09, 0.1, 0.004, 0xf0ece0, [cx, y + 0.345, cz + 0.008], [-0.6, yaw, 0]);
  } else bar(b, [bx, y + 0.38, bz], [bx, y + 0.2, bz - 0.02], 0.04, HIVIS);
}

// ---- Kit for the campus people (pieces worn over a scene person, so they read as campus, not a player) ----

/**
 * How high a scene person's head sits (its middle, and its hair's top)
 * over their feet, at `SCENE_PERSON_SCALE`: where `hardHat`, `hiVis` and
 * `beanie` go. Kept in step with `Characters.ts` (neck 0.58, head radius
 * 0.25, drawn 1.2 times, then 0.88 for the scene's people).
 */
export const PERSON_HEAD = { mid: 0.86, top: 1.13 } as const;

/** A yellow hard hat with its brim and ridge, sitting over a scene person's hair; origin at their feet, peak toward +z. */
export const hardHat = looks([0.4, 0.4], 1, (b) => {
  const y = PERSON_HEAD.mid + 0.12;
  const dome = new THREE.SphereGeometry(0.26, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2);
  dome.scale(1, 0.85, 1.05);
  b.add(dome, 0xd4be4c, { at: [0, y, 0.0] });
  b.cylinder(0.29, 0.29, 0.02, 0xc8b246, { at: [0, y + 0.01, 0.03] }, 16);
  flat(b, 0.045, 0.035, 0.44, 0xe0cc5c, [0, y + 0.21, 0.0]);
});

/** A hi-vis vest with its silver band, round a scene person's chest; origin at their feet. */
export const hiVis = looks([0.5, 0.5], 1, (b) => {
  b.add(new THREE.CylinderGeometry(0.248, 0.255, 0.26, 16, 1, true), 0xc8c84c, {
    at: [0, 0.44, 0],
  });
  b.torus(0.252, 0.012, 0xdfe4e8, { at: [0, 0.37, 0], rot: [Math.PI / 2, 0, 0] });
  b.torus(0.25, 0.012, 0xdfe4e8, { at: [0, 0.5, 0], rot: [Math.PI / 2, 0, 0] });
});

/** A knitted beanie with a turned-up cuff and a bobble, over a scene person's hair; origin at their feet. */
export const beanie = looks([0.4, 0.4], 2, (b, v) => {
  const wool = v ? 0x6a7486 : 0xd6cfc0;
  const y = PERSON_HEAD.mid + 0.13;
  const dome = new THREE.SphereGeometry(0.255, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2);
  dome.scale(1, 0.95, 1.02);
  b.add(dome, wool, { at: [0, y, -0.03] });
  b.cylinder(0.262, 0.262, 0.06, tint(wool, -0.12), { at: [0, y + 0.02, -0.03] }, 16);
  b.sphere(0.06, 0xe4e0d8, { at: [0, y + 0.26, -0.03] });
});

// ---- The wings' ground floor ----

/** The ground floor's storey under the play floor's slab: lawn to the slab's foot. */
export interface FacadeOpening {
  /** Where along the run its middle is (from the run's left end). */
  at: number;
  kind: 'entrance' | 'dock';
}

/**
 * A wing's ground-floor façade, `len` along x from its left end (the
 * origin) and `h` high, its face at z = 0 facing +z (the camera), standing
 * on the lawn: a board-formed concrete plinth and pilasters, glass bays
 * behind pale oak fins, a black transom, a concrete band under the slab, a
 * warm lit office behind the glass. `openings` swap a bay for the campus
 * entrance (glass doors under a steel canopy) or a loading dock (a roller
 * shutter half up, black-and-yellow bumpers). Kept within 0.12 of its face.
 */
export function campusFacade(len: number, h: number, openings: readonly FacadeOpening[] = []) {
  const key = `facade:${len.toFixed(2)}:${h.toFixed(2)}:${openings.map((o) => `${o.kind}@${o.at.toFixed(2)}`).join(',')}`;
  return once(key, () =>
    looks([len, 0.2], 1, (b) => {
      const band = 0.16;
      const plinth = 0.1;
      // The plinth and the band under the slab, with a shadow groove under the band.
      flat(b, len, plinth, 0.12, CONCRETE_DARK, [len / 2, plinth / 2, 0.0]);
      flat(b, len, band, 0.1, CONCRETE, [len / 2, h - band / 2, -0.01]);
      flat(b, len, 0.02, 0.1, tint(CONCRETE, -0.25), [len / 2, h - band - 0.01, -0.02]);
      // Board marks on the band: fine horizontal grooves.
      for (let y = h - band + 0.04; y < h - 0.01; y += 0.045)
        flat(b, len, 0.006, 0.004, tint(CONCRETE, -0.12), [len / 2, y, 0.042]);
      const top = h - band - 0.02;
      // Pilasters about every 1.1, bays between.
      const bays = Math.max(1, Math.round(len / 1.1));
      const step = len / bays;
      for (let i = 0; i <= bays; i++) {
        const x = Math.min(len - 0.07, Math.max(0.07, i * step));
        flat(b, 0.14, top - plinth, 0.12, CONCRETE, [x, plinth + (top - plinth) / 2, -0.0]);
        for (let y = plinth + 0.05; y < top; y += 0.05)
          flat(b, 0.142, 0.005, 0.122, tint(CONCRETE, -0.1), [x, y, -0.0]);
      }
      for (let i = 0; i < bays; i++) {
        const x0 = i * step + 0.07;
        const x1 = (i + 1) * step - 0.07;
        const cx = (x0 + x1) / 2;
        const w = x1 - x0;
        const opening = openings.find((o) => o.at > i * step && o.at < (i + 1) * step);
        const gh = top - plinth;
        if (opening?.kind === 'dock') {
          // A roller shutter half up over a dark bay, bumpers and a yellow-and-black kerb.
          flat(b, w, gh, 0.04, 0x30343a, [cx, plinth + gh / 2, -0.08]);
          const up = gh * 0.45;
          flat(b, w, up, 0.05, 0x9aa0a6, [cx, top - up / 2, -0.04]);
          for (let y = top - up + 0.03; y < top; y += 0.04)
            flat(b, w, 0.006, 0.054, 0x7a8086, [cx, y, -0.04]);
          flat(b, w + 0.04, 0.05, 0.08, 0x5a5e64, [cx, top - up - 0.025, -0.03]);
          for (const s of [-1, 1])
            flat(b, 0.07, 0.12, 0.06, RUBBER, [cx + s * w * 0.35, 0.22, 0.05]);
          for (let k = 0; k < Math.floor(w / 0.12); k++)
            flat(b, 0.06, 0.03, 0.12, k % 2 ? 0x2a2a2a : 0xd0b040, [
              x0 + 0.06 + k * 0.12,
              0.115,
              0.02,
            ]);
          continue;
        }
        if (opening?.kind === 'entrance') {
          // A lit lobby behind glass doors, a steel canopy on two rods, a mat.
          flat(b, w, gh, 0.03, LIT, [cx, plinth + gh / 2, -0.1]);
          b.pane(w, gh, 0.02, 0xc8dce6, { at: [cx, plinth + gh / 2, -0.04] });
          for (const s of [-1, 0, 1])
            flat(b, 0.025, gh * 0.72, 0.03, BLACK_STEEL, [
              cx + s * w * 0.22,
              plinth + gh * 0.36,
              -0.03,
            ]);
          flat(b, w * 0.9, 0.025, 0.03, BLACK_STEEL, [cx, plinth + gh * 0.72, -0.03]);
          flat(b, w + 0.2, 0.04, 0.32, BLACK_STEEL, [cx, top - 0.04, 0.16]);
          for (const s of [-1, 1])
            bar(
              b,
              [cx + s * w * 0.45, top - 0.02, 0.3],
              [cx + s * w * 0.45, h - 0.05, 0.0],
              0.015,
              STEEL,
            );
          flat(b, w * 0.6, 0.012, 0.22, VIOLET, [cx, 0.006, 0.18]);
          continue;
        }
        // Glass: darker low, sky reflected high, a warm office glimpsed behind; oak fins in front.
        flat(b, w, gh * 0.55, 0.02, GLASS, [cx, plinth + gh * 0.275, -0.06]);
        flat(b, w, gh * 0.45, 0.02, GLASS_SKY, [cx, plinth + gh * 0.775, -0.06]);
        if (noise(i, Math.round(len * 10), 3) > 0.45)
          flat(b, w * 0.8, gh * 0.18, 0.01, tint(LIT, -0.12), [cx, plinth + gh * 0.36, -0.045]);
        flat(b, w, 0.03, 0.05, BLACK_STEEL, [cx, plinth + gh * 0.55, -0.03]);
        const fins = Math.max(2, Math.round(w / 0.2));
        for (let k = 1; k < fins; k++)
          flat(b, 0.035, gh, 0.07, k % 2 ? OAK : OAK_DARK, [
            x0 + (k * w) / fins,
            plinth + gh / 2,
            0.0,
          ]);
      }
    }),
  );
}

// ---- Autumn ----

/** A faceted clump (a low-poly crown, a leaf heap): an icosahedron `r` round, squashed by `sq`. */
function clump(b: ModelBuilder, r: number, color: number, at: V3, sq: V3 = [1, 0.85, 1], spin = 0) {
  const g = new THREE.IcosahedronGeometry(r, 0);
  g.scale(...sq);
  g.rotateY(spin);
  b.add(g, color, { at });
}

/**
 * An autumn tree, its foot at the origin: a trunk and branches, a chunky
 * faceted crown of clumps about 1.9 high. Five looks: amber, rust, gold,
 * still turning (green going yellow), and bare (branches, a few last
 * leaves). A scatter of fallen leaves round its foot.
 */
export const autumnTree = looks([1.1, 1.1], 5, (b, v) => {
  const s = 1 + (v % 3) * 0.06;
  b.cylinder(0.06 * s, 0.1 * s, 1.0 * s, BARK, { at: [0, 0.5 * s, 0] }, 8);
  const tones: Readonly<Record<number, readonly number[]>> = {
    0: [0xba8b5d, 0xc39b6b, 0xa37952],
    1: [0x9a644f, 0xa8725f, 0x855848],
    2: [0xc1a669, 0xc9b27c, 0xa9925f],
    3: [0x8a8f65, 0xb9a26a, 0x758161],
    4: [0x9b6a4f, 0xba8b5d, 0x83644e],
  };
  const tone = tones[v] ?? [0xba8b5d];
  // Fallen leaves round the foot.
  for (let k = 0; k < 22; k++) {
    const a = noise(k, v, 7) * Math.PI * 2;
    const r = 0.12 + noise(k, v, 9) * 0.55;
    flat(
      b,
      0.07,
      0.01,
      0.05,
      tint(nth(tone, k), -0.08),
      [Math.cos(a) * r, 0.008, Math.sin(a) * r],
      [0, a, 0],
    );
  }
  const branches: V3[] = [
    [0.36, 1.35, 0.1],
    [-0.32, 1.42, -0.12],
    [0.08, 1.6, -0.3],
    [-0.1, 1.55, 0.3],
    [0.26, 1.7, -0.06],
  ];
  for (const c of branches)
    bar(b, [0, 0.85 * s, 0], [c[0] * s, c[1] * s, c[2] * s], 0.05 * s, BARK, 'body', 6);
  if (v === 4) {
    // Bare: twigs off each branch, a few last leaves hanging on.
    for (const [k, c] of branches.entries()) {
      bar(
        b,
        [c[0] * s, c[1] * s, c[2] * s],
        [c[0] * 1.4 * s, (c[1] + 0.25) * s, c[2] * 1.3 * s],
        0.025,
        BARK,
        'body',
        5,
      );
      clump(b, 0.08, nth(tone, k), [c[0] * 1.2 * s, (c[1] + 0.12) * s, c[2] * 1.2 * s]);
    }
    return;
  }
  const clumps: [number, number, number, number][] = [
    [0, 1.55, 0, 0.52],
    [0.34, 1.36, 0.12, 0.38],
    [-0.32, 1.42, -0.08, 0.4],
    [0.08, 1.84, -0.1, 0.36],
    [-0.12, 1.3, 0.32, 0.34],
    [0.2, 1.4, -0.34, 0.32],
  ];
  clumps.forEach(([x, y, z, r], k) => {
    clump(b, r * s, nth(tone, k), [x * s, y * s, z * s], [1, 0.85, 1], k * 0.9 + v);
  });
});

/** A pile of raked leaves, low, broad and faceted: three looks, muted. */
export const leafPile = looks([0.8, 0.5], 3, (b, v) => {
  const tone = [nth(AUTUMN, v), nth(AUTUMN, v + 3), nth(AUTUMN, v + 1)].map((c) => tint(c, -0.18));
  clump(b, 0.3, nth(tone, 0), [0, -0.01, 0], [1.5, 0.24, 1.1], v);
  clump(b, 0.2, nth(tone, 1), [0.22, 0.0, 0.06], [1.4, 0.28, 1.0], v + 1);
  clump(b, 0.18, nth(tone, 2), [-0.26, 0.0, -0.04], [1.4, 0.26, 1.0], v + 2);
  for (let k = 0; k < 12; k++) {
    const a = noise(k, v, 11) * Math.PI * 2;
    const r = 0.36 + noise(k, v, 13) * 0.24;
    flat(
      b,
      0.06,
      0.01,
      0.045,
      nth(tone, k),
      [Math.cos(a) * r, 0.006, Math.sin(a) * r * 0.7],
      [0, a, 0],
    );
  }
  // A rake left in it, on look 0.
  if (v === 0) {
    bar(b, [-0.1, 0.1, 0.05], [0.55, 0.03, 0.28], 0.025, OAK);
    flat(b, 0.04, 0.02, 0.22, STEEL_DARK, [0.56, 0.02, 0.28], [0, 0.35, 0]);
  }
});

/** A swirl of leaves lifting off a pile (alive `wisp`): a little column of tumbling leaves. */
export const leafSwirl = looks([0.3, 0.3], 1, (b) => {
  for (let k = 0; k < 9; k++) {
    const a = k * 1.3;
    const y = 0.06 + k * 0.05;
    const r = 0.05 + k * 0.012;
    flat(
      b,
      0.05,
      0.008,
      0.035,
      nth(AUTUMN, k),
      [Math.cos(a) * r, y, Math.sin(a) * r],
      [k * 0.7, a, k * 0.4],
    );
  }
});

/**
 * One of Moppy's cousins, the campus fleet's leaf collectors: Moppy's white
 * disc body (smaller), its orange lamp, a rotary brush sweeping in front
 * (+z), and a mesh hopper on top heaped with leaves. Hot: the lamp glows.
 */
export const leafBot = looks([0.45, 0.45], 1, (b) => {
  b.cylinder(0.2, 0.21, 0.12, 0xe8e8e8, { at: [0, 0.08, 0] }, 20);
  b.cylinder(0.205, 0.205, 0.02, 0x9aa0a6, { at: [0, 0.03, 0] }, 20);
  // The hopper: a dark mesh box, heaped.
  b.box(0.24, 0.12, 0.2, 0x4a5058, { at: [0, 0.2, -0.03] }, 0.02);
  for (let k = 0; k < 5; k++)
    b.sphere(
      0.06,
      nth(AUTUMN, k),
      { at: [-0.08 + k * 0.04, 0.27, -0.03 + (k % 2) * 0.04] },
      [1, 0.6, 1],
    );
  // The brush and its bristles.
  b.cylinder(0.04, 0.04, 0.34, 0x3a3e44, { at: [0, 0.04, 0.2], rot: [0, 0, Math.PI / 2] }, 8);
  for (let k = 0; k < 6; k++) flat(b, 0.02, 0.05, 0.03, 0xb89a5a, [-0.14 + k * 0.056, 0.02, 0.24]);
  b.led(0.035, 0xff8a00, { at: [0.1, 0.17, 0.14] });
  // Eyes, Moppy-style.
  for (const s of [-1, 1]) flat(b, 0.03, 0.03, 0.01, 0x24262a, [s * 0.05, 0.11, 0.2]);
});

/** The groundskeeper's leaf vacuum: a wheeled orange cart with a bag and a nozzle; handle at −x. */
export const LEAF_VAC_HANDLE_X = -0.34;
export const leafVac = looks([0.7, 0.4], 1, (b) => {
  for (const z of [-0.14, 0.14])
    b.cylinder(0.08, 0.08, 0.04, RUBBER, { at: [0.06, 0.08, z], rot: [Math.PI / 2, 0, 0] }, 12);
  b.box(0.3, 0.16, 0.24, 0xc86a32, { at: [0.08, 0.2, 0] }, 0.03);
  b.sphere(0.13, 0x6a6a50, { at: [0.08, 0.4, 0] }, [1.1, 0.9, 1]);
  bar(b, [0.18, 0.18, 0.1], [0.36, 0.04, 0.14], 0.06, 0x3a3e44);
  bar(b, [-0.04, 0.26, 0], [LEAF_VAC_HANDLE_X, 0.58, 0], 0.025, STEEL_DARK);
  flat(b, 0.03, 0.03, 0.26, RUBBER, [LEAF_VAC_HANDLE_X, 0.58, 0]);
});

// ---- Campus furniture ----

/** A campus bench: oak slats on two concrete blocks, along x. */
export const campusBench = looks([1.0, 0.4], 1, (b) => {
  for (const s of [-1, 1]) flat(b, 0.12, 0.2, 0.34, CONCRETE, [s * 0.38, 0.1, 0]);
  for (let k = 0; k < 4; k++)
    flat(b, 1.0, 0.03, 0.07, k % 2 ? OAK : OAK_DARK, [0, 0.215, -0.12 + k * 0.08]);
});

/** A campus lamp post: a slim black pole, a flat disc head, a warm lens under it. */
export const campusLamp = looks([0.3, 0.3], 1, (b) => {
  b.cylinder(0.06, 0.07, 0.06, CONCRETE_DARK, { at: [0, 0.03, 0] }, 10);
  b.cylinder(0.018, 0.022, 1.1, BLACK_STEEL, { at: [0, 0.6, 0] }, 8);
  b.cylinder(0.11, 0.09, 0.04, BLACK_STEEL, { at: [0, 1.16, 0] }, 14);
  b.add(new THREE.CylinderGeometry(0.08, 0.08, 0.01, 14), 0xfff0c8, { at: [0, 1.135, 0] }, 'glow');
});

/** A bike rack with three bikes, along x: black Sheffield hoops, muted frames. */
export const campusBikes = looks([1.4, 0.6], 1, (b) => {
  const frames = [0x5a7a7a, 0x8a5a4a, 0x6a6a8a];
  for (let k = 0; k < 4; k++) {
    const x = -0.6 + k * 0.4;
    b.torus(0.16, 0.014, BLACK_STEEL, { at: [x, 0.16, 0], rot: [0, Math.PI / 2, 0] }, Math.PI);
  }
  for (let k = 0; k < 3; k++) {
    const x = -0.4 + k * 0.4;
    const c = nth(frames, k);
    for (const z of [-0.22, 0.22])
      b.torus(0.13, 0.012, RUBBER, { at: [x, 0.14, z], rot: [0, Math.PI / 2, 0] });
    bar(b, [x, 0.14, -0.22], [x, 0.3, 0.0], 0.02, c);
    bar(b, [x, 0.3, 0.0], [x, 0.14, 0.22], 0.02, c);
    bar(b, [x, 0.3, -0.08], [x, 0.3, 0.12], 0.02, c);
    flat(b, 0.05, 0.02, 0.09, RUBBER, [x, 0.34, -0.06]);
    flat(b, 0.16, 0.015, 0.015, STEEL_DARK, [x, 0.36, 0.16]);
  }
});

/**
 * The wayfinding post on the lawn in front: two slim posts and a white
 * board tilted back toward the camera, `YOTTA CAMPUS >` in violet over
 * MONOLITH's old grey plate, about 0.8 high.
 */
export const campusSign = looks([1.4, 0.2], 1, (b) => {
  for (const s of [-1, 1]) flat(b, 0.035, 0.66, 0.035, BLACK_STEEL, [s * 0.6, 0.33, 0]);
  const tilt: V3 = [-0.5, 0, 0];
  flat(b, 1.36, 0.28, 0.03, 0x6a6e74, [0, 0.62, 0], tilt);
  flat(b, 1.32, 0.22, 0.012, 0xf0eef0, [0, 0.64, 0.02], tilt);
  const px = 0.03;
  glyphs('YOTTA CAMPUS >', (u, r, w) => {
    const up = (2 - r) * px;
    const y = 0.64 + up * Math.cos(0.5) + 0.012 * Math.sin(0.5);
    const z = 0.02 - up * Math.sin(0.5) + 0.012 * Math.cos(0.5);
    flat(b, w * px * 0.75, px, 0.006, VIOLET, [u * px * 0.75, y, z], tilt);
  });
});

/** A low glass pavilion on the far lawn: oak frame, glass, a white roof slab, lit warm inside. */
export const glassPavilion = looks([2.4, 1.3], 1, (b) => {
  flat(b, 2.4, 0.08, 1.3, CONCRETE_DARK, [0, 0.04, 0]);
  flat(b, 2.1, 0.6, 1.0, LIT, [0, 0.38, 0]);
  b.pane(2.2, 0.62, 1.1, 0xc8dce6, { at: [0, 0.39, 0] });
  for (let k = 0; k <= 6; k++) {
    const x = -1.1 + (k * 2.2) / 6;
    for (const z of [-0.55, 0.55]) flat(b, 0.04, 0.62, 0.04, OAK, [x, 0.39, z]);
  }
  flat(b, 2.6, 0.08, 1.5, 0xe6e4de, [0, 0.74, 0]);
  flat(b, 2.62, 0.02, 1.52, tint(0xe6e4de, -0.2), [0, 0.7, 0]);
  // A sedum roof and a couple of seats inside.
  flat(b, 2.3, 0.02, 1.2, 0x8a8a50, [0, 0.79, 0]);
  for (const x of [-0.6, 0.2, 0.7]) flat(b, 0.2, 0.18, 0.2, 0x6a6e74, [x, 0.17, 0.1]);
});

// ---- The release dock and the bin, on the west wing's left ----

/**
 * The release chute: a gravity roller conveyor from the ship's door
 * (top end at +x, `rise` over the lawn) down to a table at the lawn's
 * reach (the origin, the low end `low` up), `run` along x, 0.42 wide. Steel
 * side rails, rollers, legs, a parcel sliding down with violet tape and a
 * `RELEASES` stencil on the side rail.
 */
export function releaseChute(run: number, rise: number, low = 0.42) {
  return once(`chute:${run.toFixed(2)}:${rise.toFixed(2)}`, () =>
    looks([run + 0.4, 0.5], 1, (b) => {
      const a: V3 = [0, low, 0];
      const c: V3 = [run, rise, 0];
      const len = Math.hypot(run, rise - low);
      const ang = Math.atan2(rise - low, run);
      for (const s of [-1, 1])
        beam(
          b,
          [a[0], a[1] + 0.04, s * 0.21],
          [c[0], c[1] + 0.04, s * 0.21],
          0.035,
          0.05,
          0x5a6068,
        );
      const n = Math.floor(len / 0.09);
      for (let k = 0; k <= n; k++) {
        const t = k / n;
        b.cylinder(
          0.022,
          0.022,
          0.38,
          0xa8aeb4,
          {
            at: [a[0] + run * t, a[1] + (rise - low) * t, 0],
            rot: [Math.PI / 2, 0, 0],
          },
          8,
        );
      }
      // Legs every 0.5 down to the lawn, cross braced.
      for (let x = 0.1; x < run - 0.05; x += 0.5) {
        const y = low + ((rise - low) * x) / run;
        for (const s of [-1, 1]) flat(b, 0.03, y, 0.03, STEEL_DARK, [x, y / 2, s * 0.19]);
        bar(b, [x, 0.05, -0.19], [x, y - 0.05, 0.19], 0.015, STEEL_DARK);
      }
      // The table at the low end, and its stop bar.
      flat(b, 0.4, 0.04, 0.46, 0x6a7076, [-0.18, low, 0]);
      for (const sx of [-0.34, -0.02])
        for (const s of [-1, 1]) flat(b, 0.03, low, 0.03, STEEL_DARK, [sx, low / 2, s * 0.2]);
      flat(b, 0.03, 0.08, 0.46, 0xd0b040, [-0.37, low + 0.06, 0]);
      // A parcel sliding down, one waiting on the table.
      const t = 0.42;
      const px = a[0] + run * t;
      const py = a[1] + (rise - low) * t + 0.1;
      b.box(0.26, 0.15, 0.22, CARDBOARD, { at: [px, py, 0], rot: [0, 0, ang] }, 0.012);
      flat(b, 0.27, 0.152, 0.05, VIOLET, [px, py, 0], [0, 0, ang]);
      b.box(
        0.24,
        0.14,
        0.2,
        tint(CARDBOARD, 0.08),
        { at: [-0.16, low + 0.09, 0.02], rot: [0, 0.2, 0] },
        0.012,
      );
      flat(b, 0.06, 0.142, 0.21, VIOLET, [-0.16, low + 0.09, 0.02], [0, 0.2, 0]);
      // RELEASES on the near rail.
      const mid: V3 = [run * 0.62, low + (rise - low) * 0.62 + 0.04, 0.24];
      const px2 = 0.018;
      glyphs('RELEASES', (u, r, w) => {
        const lx = mid[0] + Math.cos(ang) * u * px2 - Math.sin(ang) * (2 - r) * px2;
        const ly = mid[1] + Math.sin(ang) * u * px2 + Math.cos(ang) * (2 - r) * px2;
        flat(b, w * px2, px2, 0.006, 0xf0ece0, [lx, ly, mid[2]], [0, 0, ang]);
      });
    }),
  );
}

/** The dock light by the chute: a post with an amber lamp that blinks while it's loading (`blink`, hot). */
export const dockBeacon = looks([0.2, 0.2], 1, (b) => {
  flat(b, 0.04, 0.75, 0.04, BLACK_STEEL, [0, 0.375, 0]);
  b.box(0.1, 0.08, 0.08, 0x3a3e44, { at: [0, 0.78, 0] }, 0.01);
  b.led(0.05, 0xffb040, { at: [0, 0.86, 0] });
});

/**
 * YOTTA's electric delivery van, along x (its cab at +x): white, a violet
 * band, `YOTTA` on its roof, its side door open on +z with parcels inside,
 * a charging lead to a post. About 1.3 long and 0.62 high.
 */
export const yottaVan = looks([1.4, 0.7], 1, (b) => {
  const body = 0xe6e4ea;
  for (const x of [-0.4, 0.38])
    for (const z of [-0.26, 0.26])
      b.cylinder(0.1, 0.1, 0.07, RUBBER, { at: [x, 0.1, z], rot: [Math.PI / 2, 0, 0] }, 12);
  b.box(1.0, 0.5, 0.56, body, { at: [-0.12, 0.38, 0] }, 0.06);
  b.box(0.32, 0.34, 0.54, body, { at: [0.5, 0.3, 0] }, 0.07);
  flat(b, 0.2, 0.17, 0.5, 0x2a3440, [0.5, 0.44, 0], [0, 0, -0.5]);
  flat(b, 1.3, 0.06, 0.565, VIOLET, [0.02, 0.24, 0]);
  // Roof: YOTTA and a dot.
  roofLetters(b, 'YOTTA.', -0.12, 0.63, 0, 0.042, VIOLET);
  // The open side door: a dark bay with parcels, the door slid back along the side.
  flat(b, 0.42, 0.36, 0.01, 0x26282c, [-0.08, 0.38, 0.282]);
  b.box(0.18, 0.14, 0.16, CARDBOARD, { at: [-0.18, 0.28, 0.2] }, 0.01);
  b.box(0.16, 0.12, 0.14, tint(CARDBOARD, 0.1), { at: [0.02, 0.27, 0.2] }, 0.01);
  b.box(0.14, 0.1, 0.12, tint(CARDBOARD, -0.06), { at: [-0.1, 0.4, 0.18] }, 0.01);
  flat(b, 0.42, 0.37, 0.02, tint(body, -0.06), [-0.42, 0.38, 0.29]);
  // Lights, the charging lead.
  for (const z of [-0.2, 0.2]) b.led(0.03, 0xfff4d8, { at: [0.665, 0.3, z] });
  for (const z of [-0.2, 0.2]) flat(b, 0.02, 0.05, 0.06, 0xa83a32, [-0.62, 0.42, z]);
  bar(b, [-0.62, 0.4, -0.16], [-0.72, 0.1, -0.3], 0.02, RUBBER);
  bar(b, [-0.72, 0.1, -0.3], [-0.85, 0.02, -0.34], 0.02, RUBBER);
  b.box(0.1, 0.42, 0.08, 0x3a3e44, { at: [-0.9, 0.21, -0.34] }, 0.02);
  b.led(0.02, 0x7ae08a, { at: [-0.9, 0.36, -0.29] });
});

/**
 * MONOLITH merch in a skip under the bin: a yellow skip along x, a big
 * black foam M sticking out, a `THINK` / `MONOLITHIC` banner draped over
 * its front rim, black binders, black mugs, lanyards.
 */
export const merchSkip = looks([1.4, 0.9], 1, (b) => {
  const paint = 0xbca04a;
  b.box(1.0, 0.48, 0.74, paint, { at: [0, 0.26, 0] }, 0.03);
  for (const s of [-1, 1])
    b.box(0.26, 0.48, 0.74, paint, { at: [s * 0.56, 0.28, 0], rot: [0, 0, s * -0.45] }, 0.03);
  flat(b, 1.36, 0.05, 0.78, tint(paint, -0.2), [0, 0.52, 0]);
  flat(b, 1.24, 0.06, 0.66, 0x4a4844, [0, 0.5, 0]);
  // Binders, mugs, lanyards.
  for (let k = 0; k < 6; k++)
    b.box(
      0.08,
      0.26,
      0.2,
      k % 3 ? 0x1e2026 : 0x3a3e48,
      {
        at: [-0.45 + k * 0.12, 0.58, -0.12 + (k % 2) * 0.1],
        rot: [0.4 * (k % 2 ? 1 : -1), 0.3 * k, 0.5],
      },
      0.01,
    );
  for (const [x, z] of [
    [0.32, -0.18],
    [0.4, 0.05],
    [-0.1, 0.2],
  ] as const) {
    b.cylinder(0.04, 0.035, 0.08, 0x1e2026, { at: [x, 0.58, z], rot: [0.6, 0, 0.3] }, 10);
    flat(b, 0.045, 0.006, 0.045, 0xe8eef8, [x, 0.625, z + 0.02], [0.6, 0, 0.3]);
  }
  for (let k = 0; k < 3; k++)
    b.torus(0.08, 0.008, k % 2 ? 0xe8eef8 : 0x1e2026, {
      at: [0.1 + k * 0.1, 0.57, -0.2],
      rot: [1.2, k, 0],
    });
  // The foam M, tipped in.
  const px = 0.085;
  const mM = new THREE.Matrix4().compose(
    new THREE.Vector3(0.2, 0.52, -0.05),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.35, 0.25, -0.3)),
    new THREE.Vector3(1, 1, 1),
  );
  glyphs('M', (u, r, w) => {
    const p = new THREE.Vector3(u * px, (4 - r) * px + px / 2, 0).applyMatrix4(mM);
    b.box(w * px, px, 0.1, 0x16181c, { at: [p.x, p.y, p.z], rot: [-0.35, 0.25, -0.3] }, 0.01);
  });
  // The banner draped over the front rim: black cloth lying over the lip and hanging down the
  // front, white words the right way up on the hanging part, toward the camera.
  const bw = 0.96;
  const bx = -0.1;
  flat(b, bw, 0.02, 0.16, 0x1a1c22, [bx, 0.56, 0.33]);
  flat(b, bw, 0.4, 0.014, 0x1a1c22, [bx, 0.36, 0.41]);
  for (const s of [-1, 1]) flat(b, 0.03, 0.4, 0.016, 0x2e3038, [bx + (s * bw) / 2, 0.36, 0.412]);
  letters(b, 'THINK', bx, 0.46, 0.416, 0.022, 0xe8eef8);
  letters(b, 'MONOLITHIC', bx, 0.29, 0.416, 0.022, 0xe8eef8);
});

/**
 * The debris chute from the bin's wall down into the skip: yellow plastic
 * cones nested in a line from its top (at +x, `rise` up) to its mouth (the
 * origin), held to the wall by a bracket at the top.
 */
export function debrisChute(run: number, rise: number) {
  return once(`debris:${run.toFixed(2)}:${rise.toFixed(2)}`, () =>
    looks([run + 0.3, 0.4], 1, (b) => {
      const len = Math.hypot(run, rise);
      const n = Math.max(2, Math.round(len / 0.24));
      const dir = new THREE.Vector3(run, rise, 0).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, -1, 0),
        dir.clone().negate(),
      );
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n;
        const g = new THREE.CylinderGeometry(0.13, 0.1, 0.24, 12, 1, true);
        g.applyQuaternion(q);
        b.add(g, k % 2 ? 0xd0a838 : 0xc09830, { at: [run * t, rise * t, 0] });
        b.torus(0.13, 0.012, 0x8a7020, {
          at: [run * (k / n), rise * (k / n), 0],
          rot: [0, Math.PI / 2, 0],
        });
      }
      flat(b, 0.06, 0.06, 0.3, BLACK_STEEL, [run + 0.04, rise, 0]);
    }),
  );
}

// ---- The mail room, behind the west wing ----

/**
 * MONOLITH's mail room annexe, a low concrete box with an oak-slatted
 * front (facing +z, toward the wing), a roller door, a flat roof with a
 * plant hood, `MAIL ROOM` over the door; `w` wide, `d` deep, `h` high.
 */
export function mailRoom(w: number, d: number, h: number) {
  return once(`mailRoom:${w}:${d}:${h}`, () =>
    looks([w, d], 1, (b) => {
      b.box(w, h, d, CONCRETE, { at: [0, h / 2, 0] }, 0.02);
      for (let y = 0.1; y < h; y += 0.06)
        flat(b, w + 0.004, 0.005, d + 0.004, tint(CONCRETE, -0.1), [0, y, 0]);
      flat(b, w + 0.08, 0.08, d + 0.08, CONCRETE_DARK, [0, h + 0.04, 0]);
      flat(b, w - 0.2, 0.02, d - 0.2, 0x7a7a6a, [0, h + 0.09, 0]);
      b.box(0.5, 0.2, 0.4, 0x8a9096, { at: [w * 0.25, h + 0.2, -0.1] }, 0.03);
      for (let x = -w / 2 + 0.1; x < w / 2 - 0.05; x += 0.09)
        flat(b, 0.04, h * 0.7, 0.04, OAK, [x, h * 0.45, d / 2 + 0.02]);
      flat(b, 0.8, h * 0.6, 0.05, 0x9aa0a6, [-w * 0.2, h * 0.3, d / 2 + 0.03]);
      flat(b, 1.0, 0.18, 0.04, BLACK_STEEL, [-w * 0.2, h * 0.75, d / 2 + 0.05]);
      letters(b, 'MAIL ROOM', -w * 0.2, h * 0.75, d / 2 + 0.07, 0.022, 0xe8eef8);
      flat(b, 0.2, 0.08, 0.01, VIOLET, [-w * 0.2 + 0.36, h * 0.75 + 0.02, d / 2 + 0.075]);
    }),
  );
}

/**
 * MONOLITH's internal mail belt from the mail room up to the inbox: a belt
 * on a steel truss, `len` along +z from its foot (the origin, at the mail
 * room's front wall, `y0` up) to the wing's back wall (`y1` up), envelopes
 * riding it.
 */
export function mailBelt(len: number, y0: number, y1: number) {
  return once(`mailBelt:${len.toFixed(2)}:${y0.toFixed(2)}:${y1.toFixed(2)}`, () =>
    looks([0.6, len], 1, (b) => {
      const a: V3 = [0, y0, 0];
      const c: V3 = [0, y1, len];
      for (const s of [-1, 1])
        beam(b, [s * 0.22, a[1], a[2]], [s * 0.22, c[1], c[2]], 0.04, 0.12, 0x4a5058);
      beam(b, [0, a[1] + 0.02, a[2]], [0, c[1] + 0.02, c[2]], 0.4, 0.03, 0x2a2c30);
      for (let k = 0; k <= Math.floor(len / 0.4); k++) {
        const t = (k * 0.4) / len;
        const y = y0 + (y1 - y0) * t;
        for (const s of [-1, 1]) flat(b, 0.04, y, 0.04, STEEL_DARK, [s * 0.2, y / 2, len * t]);
      }
      for (let k = 0; k < 4; k++) {
        const t = 0.15 + k * 0.22;
        flat(b, 0.2, 0.02, 0.14, k % 2 ? 0xf0ece0 : 0xd8c8a8, [
          -0.03 + (k % 2) * 0.06,
          y0 + (y1 - y0) * t + 0.05,
          len * t,
        ]);
      }
    }),
  );
}

// ---- The logo swap on MONOLITH's main block ----

/** The main block: width, depth, height (lawn to roof), and the crown rack's slot pitch. */
export const BLOCK = { w: 5.6, d: 2.6, h: 3.3, slot: 0.66, px: 0.15 } as const;
/** The crown rack's height over the roof, and where its letters' bases stand. */
export const RACK = { h: 1.0, oldBase: 0.14, newBase: 0.36 } as const;
/** MONOLITH, slot by slot; which are gone (in the crate, on the pallet, on the strap, on the grass). */
export const OLD_WORD = 'MONOLITH';
/** The slots `yott` stands in, and the one the `a.` is going up to. */
export const NEW_SLOTS = [0, 1, 2, 3] as const;
export const A_SLOT = 4;
/** The old letters still up: I, T, H. */
export const OLD_SLOTS = [5, 6, 7] as const;

/** Slot `k`'s middle, along x from the block's middle. */
export function slotX(k: number): number {
  return (k - 3.5) * BLOCK.slot;
}

/**
 * MONOLITH's main block, the monolith itself: a black-glass slab `w` wide,
 * `d` deep and `h` high on the lawn (its origin at the middle of its front
 * face's foot), its glass ruled in floors and mullions, some panes catching
 * the sky, a cool floor or two still lit, a double-height lobby at its
 * foot, a black steel crown band and parapet.
 */
export function monolithBlock(w: number, d: number, h: number) {
  return once(`monoBlock:${w}:${d}:${h}`, () =>
    looks([w, d], 1, (b) => {
      b.box(w, h, d, MONO_BLACK, { at: [0, h / 2, -d / 2] }, 0.02);
      // The lobby at its foot: dim warm glass behind black fins.
      const lobby = 0.7;
      flat(b, w - 0.3, lobby, 0.02, 0x6a604c, [0, lobby / 2 + 0.05, 0.004]);
      // Floors on the front face (the one we see): thin spandrels over the glass, and two
      // continuous slanted bands of sky caught in it (with a thin streak beside each), running
      // up behind the mullions so they read as one reflection, not a staircase of panes.
      const floors = Math.floor((h - lobby - 0.3) / 0.36);
      const cols = Math.round(w / 0.28);
      const cw = w / cols;
      const g0 = lobby + 0.12;
      const g1 = h - 0.16;
      const lean = Math.tan(0.52);
      for (const [x0, wide, tone] of [
        [-w * 0.3, 0.6, REFLECT],
        [-w * 0.3 + 0.42, 0.1, tint(REFLECT, -0.12)],
        [w * 0.1, 0.6, REFLECT],
        [w * 0.1 + 0.42, 0.1, tint(REFLECT, -0.12)],
      ] as const) {
        const band = new THREE.Shape();
        band.moveTo(x0 - wide / 2, g0);
        band.lineTo(x0 + wide / 2, g0);
        band.lineTo(x0 + wide / 2 + (g1 - g0) * lean, g1);
        band.lineTo(x0 - wide / 2 + (g1 - g0) * lean, g1);
        band.closePath();
        b.add(new THREE.ShapeGeometry(band), tone, { at: [0, 0, 0.008] });
      }
      for (let j = 0; j < floors; j++)
        flat(b, w, 0.03, 0.03, 0x2a2f37, [0, lobby + 0.12 + j * 0.36, 0.01]);
      // One floor still lit, a cool band near the top: somebody hasn't moved out yet.
      flat(b, w * 0.3, 0.2, 0.01, MONO_LIT, [
        w * 0.22,
        lobby + 0.12 + (floors - 2) * 0.36 + 0.18,
        0.013,
      ]);
      for (let i = 0; i <= cols; i += 2)
        flat(b, 0.02, h - lobby - 0.1, 0.03, 0x2a2f37, [
          -w / 2 + i * cw,
          lobby + (h - lobby) / 2,
          0.014,
        ]);
      for (let i = 0; i <= 10; i++)
        flat(b, 0.04, lobby, 0.05, 0x0e1014, [
          -w / 2 + 0.15 + (i * (w - 0.3)) / 10,
          lobby / 2 + 0.05,
          0.02,
        ]);
      // The crown band and the parapet.
      flat(b, w + 0.06, 0.14, d + 0.06, 0x0e1014, [0, h - 0.07, -d / 2]);
      flat(b, w - 0.1, 0.02, d - 0.1, 0x3a3e44, [0, h + 0.005, -d / 2]);
      // Roof plant at the back.
      b.box(1.0, 0.3, 0.6, 0x5a5e64, { at: [w * 0.25, h + 0.15, -d * 0.7] }, 0.03);
      b.box(0.6, 0.22, 0.5, 0x5a5e64, { at: [-w * 0.3, h + 0.11, -d * 0.75] }, 0.03);
    }),
  );
}

/**
 * The crown rack on the block's front roof edge (its origin at the middle
 * of the roof's front edge): black steel posts and two rails for eight
 * letters, the old `I T H` still up in brushed silver in slots 6 to 8,
 * the L's slot empty with its bolts and a paler ghost of the L on the rail
 * plate, the M O N O slots' plates holding the new letters (built apart).
 */
export const crownRack = looks([BLOCK.slot * 8 + 0.3, 0.3], 1, (b) => {
  const w = BLOCK.slot * 8 + 0.2;
  for (let k = 0; k <= 8; k++) {
    const x = -w / 2 + 0.1 + k * BLOCK.slot;
    flat(b, 0.05, RACK.h, 0.05, BLACK_STEEL, [x, RACK.h / 2, -0.12]);
    bar(b, [x, 0.02, -0.4], [x, RACK.h * 0.8, -0.13], 0.03, BLACK_STEEL);
  }
  for (const y of [0.08, RACK.h - 0.05]) flat(b, w, 0.05, 0.05, BLACK_STEEL, [0, y, -0.12]);
  // The old letters still up.
  for (const k of OLD_SLOTS) {
    const ch = OLD_WORD[k] ?? 'I';
    oldLetter(b, ch, slotX(k), RACK.oldBase, -0.04);
  }
  // The L's ghost: a paler outline on a backing plate, four bolts.
  const lx = slotX(A_SLOT);
  flat(b, BLOCK.slot - 0.08, 0.8, 0.02, 0x2a2e36, [lx, RACK.oldBase + 0.4, -0.1]);
  glyphs('L', (u, r, w2) => {
    flat(b, w2 * BLOCK.px, BLOCK.px, 0.006, 0x4a525e, [
      lx + u * BLOCK.px,
      RACK.oldBase + (4 - r) * BLOCK.px + BLOCK.px / 2,
      -0.087,
    ]);
  });
  for (const [dx, dy] of [
    [-0.18, 0.2],
    [0.18, 0.2],
    [-0.18, 0.62],
    [0.18, 0.62],
  ] as const)
    b.cylinder(
      0.015,
      0.015,
      0.04,
      STEEL,
      { at: [lx + dx, RACK.oldBase + dy, -0.08], rot: [Math.PI / 2, 0, 0] },
      6,
    );
});

/**
 * One old crown letter in brushed silver over a dark return, standing on
 * y (its foot) centred on x, its face at z facing +z.
 */
function oldLetter(b: ModelBuilder, ch: string, x: number, y: number, z: number): void {
  const px = BLOCK.px;
  glyphs(ch, (u, r, w) => {
    const at: V3 = [x + u * px, y + (4 - r) * px + px / 2, z - 0.04];
    flat(b, w * px, px, 0.08, SILVER_SIDE, at);
    flat(b, w * px - 0.012, px - 0.012, 0.01, SILVER, [at[0], at[1], z + 0.002]);
  });
}

/** The new lowercase letters' tubes: x-height, tube thickness. */
const XH = 0.54;
const TUBE = 0.1;

/** Lit tube letter `ch` (y, o, t, a or .) with its middle at x, baseline at y, facing +z. */
function tubeLetter(b: ModelBuilder, ch: string, x: number, base: number, z: number): void {
  const t = TUBE;
  const r = XH / 2 - t / 2;
  const backing = tint(VIOLET, -0.25);
  const tube = (a: V3, c: V3) => {
    bar(b, a, c, t, NEON, 'glow');
    bar(b, [a[0], a[1], a[2] - 0.05], [c[0], c[1], c[2] - 0.05], t + 0.05, backing);
  };
  const ring = (cx: number, cy: number) => {
    b.add(new THREE.TorusGeometry(r, t / 2, 8, 28), NEON, { at: [cx, cy, z] }, 'glow');
    b.add(new THREE.TorusGeometry(r, t / 2 + 0.03, 8, 28), backing, { at: [cx, cy, z - 0.05] });
  };
  const mid = base + XH / 2;
  if (ch === 'y') {
    tube([x - r, base + XH, z], [x, base + 0.05, z]);
    tube([x + r, base + XH, z], [x - r * 0.7, base - 0.26, z]);
  } else if (ch === 'o') ring(x, mid);
  else if (ch === 't') {
    tube([x - 0.04, base + XH + 0.22, z], [x - 0.04, base + 0.08, z]);
    tube([x - r * 0.9, base + XH - 0.03, z], [x + r * 0.8, base + XH - 0.03, z]);
    b.add(
      new THREE.TorusGeometry(0.1, t / 2, 6, 12, Math.PI / 2),
      NEON,
      {
        at: [x + 0.06, base + 0.1, z],
        rot: [0, 0, Math.PI],
      },
      'glow',
    );
  } else if (ch === 'a') {
    ring(x - 0.04, mid);
    tube([x + r - 0.02, base + XH, z], [x + r - 0.02, base, z]);
  } else if (ch === '.') {
    b.add(
      new THREE.CylinderGeometry(0.07, 0.07, 0.04, 14),
      NEON,
      { at: [x, base + 0.07, z], rot: [Math.PI / 2, 0, 0] },
      'glow',
    );
    b.add(new THREE.CylinderGeometry(0.1, 0.1, 0.04, 14), backing, {
      at: [x, base + 0.07, z - 0.04],
      rot: [Math.PI / 2, 0, 0],
    });
  }
  glowBox(b, 0.025, 0.025, 0.025, NEON_CORE, [x, mid, z + t / 2 + 0.01]);
}

/**
 * The new `yott` on the crown rack, lit violet (hot): slots 1 to 4, each
 * letter on its hanger off the rack's rails; origin as the rack's.
 */
export const yottSign = looks([BLOCK.slot * 4, 0.3], 1, (b) => {
  'yott'.split('').forEach((ch, k) => {
    const x = slotX(k);
    tubeLetter(b, ch, x, RACK.newBase, 0.0);
    flat(b, 0.03, 0.2, 0.03, STEEL, [x, RACK.h - 0.12, -0.06]);
    flat(b, 0.03, 0.18, 0.03, STEEL, [x, RACK.newBase - 0.1, -0.06]);
  });
});

/**
 * A cherry picker's chassis on the lawn (its origin at the turntable's
 * foot) with its boom reaching to a basket at (`bx`, `by`, `bz`): a
 * four-wheeled base (a dark chassis, a faded orange deck) with a
 * counterweight, a turntable, a two-part telescopic boom with a knuckle,
 * the basket's rotator at its tip. The basket itself is `pickerBasket`,
 * built apart so it can sway. The orange is sun-faded, so the bases stay
 * quieter than the stations in front of them.
 */
export function pickerBoom(bx: number, by: number, bz: number) {
  return once(`boom:${bx.toFixed(2)}:${by.toFixed(2)}:${bz.toFixed(2)}`, () =>
    looks([1.2, 0.8], 1, (b) => {
      // The base: chassis, counterweight, wheels, a control box, hazard stripes.
      b.box(1.0, 0.22, 0.62, STEEL_DARK, { at: [0, 0.22, 0] }, 0.04);
      flat(b, 0.94, 0.02, 0.56, PICKER, [0, 0.34, 0]);
      b.box(0.34, 0.28, 0.56, tint(PICKER, -0.25), { at: [-0.34, 0.45, 0] }, 0.04);
      for (const x of [-0.36, 0.36])
        for (const z of [-0.32, 0.32])
          b.cylinder(0.13, 0.13, 0.1, RUBBER, { at: [x, 0.13, z], rot: [Math.PI / 2, 0, 0] }, 12);
      for (let k = 0; k < 5; k++)
        flat(b, 0.06, 0.06, 0.005, k % 2 ? 0x2a2a2a : 0xd0b040, [0.18 + k * 0.06, 0.24, 0.313]);
      b.cylinder(0.2, 0.22, 0.12, tint(PICKER, -0.15), { at: [0.05, 0.39, 0] }, 16);
      // The boom: a lower section to the knuckle, then the long fly out to the basket's rotator.
      const t: V3 = [0.05, 0.45, 0];
      const tip: V3 = [bx, by - 0.12, bz];
      const knee: V3 = [
        t[0] + (tip[0] - t[0]) * 0.18,
        t[1] + (tip[1] - t[1]) * 0.32,
        t[2] + (tip[2] - t[2]) * 0.2,
      ];
      beam(b, t, knee, 0.14, 0.12, PICKER);
      beam(b, knee, tip, 0.11, 0.1, 0xd8dcd8);
      beam(
        b,
        [knee[0], knee[1] + 0.06, knee[2]],
        [
          tip[0] - (tip[0] - knee[0]) * 0.4,
          tip[1] - (tip[1] - knee[1]) * 0.4 + 0.06,
          tip[2] - (tip[2] - knee[2]) * 0.4,
        ],
        0.07,
        0.07,
        0xbcc2c6,
      );
      b.box(0.16, 0.16, 0.16, 0x3a3e44, { at: knee }, 0.02);
      // A hose run along the boom.
      bar(
        b,
        [knee[0], knee[1] - 0.06, knee[2] + 0.06],
        [tip[0], tip[1] - 0.05, tip[2] + 0.06],
        0.02,
        RUBBER,
      );
      b.box(0.1, 0.12, 0.1, 0x3a3e44, { at: [tip[0], tip[1] + 0.02, tip[2]] }, 0.02);
    }),
  );
}

/**
 * A cherry picker's basket, its origin at the middle of its floor (alive
 * `sway`): rails round a small deck, a hi-vis worker in it. Look 0 carries
 * the lit `a.` up to its slot (the worker steadying it); look 1 has a
 * small jib and the strap the O hangs from (`dangleO`), its worker working
 * the controls.
 */
export const pickerBasket = looks([0.9, 0.5], 2, (b, v) => {
  const w = v === 0 ? 0.8 : 0.5;
  flat(b, w, 0.05, 0.42, 0x5a5e64, [0, 0.025, 0]);
  for (const x of [-w / 2, w / 2])
    for (const z of [-0.2, 0.2]) flat(b, 0.03, 0.34, 0.03, PICKER, [x, 0.19, z]);
  flat(b, w + 0.02, 0.03, 0.03, PICKER, [0, 0.35, 0.2]);
  flat(b, w + 0.02, 0.03, 0.03, PICKER, [0, 0.35, -0.2]);
  for (const x of [-w / 2, w / 2]) flat(b, 0.03, 0.03, 0.42, PICKER, [x, 0.35, 0]);
  flat(b, w, 0.12, 0.012, 0xd8dcd8, [0, 0.12, 0.206]);
  if (v === 0) {
    // The a and its dot, lit, held upright at the basket's right, the worker at its left.
    tubeLetter(b, 'a', 0.1, 0.14, 0.1);
    tubeLetter(b, '.', 0.48, 0.14, 0.1);
    flat(b, 0.03, 0.3, 0.03, STEEL, [0.1, 0.2, 0.0]);
    tinyWorker(b, -0.28, 0.05, -0.04, 1, { reach: [-0.12, 0.52, 0.06] });
  } else {
    tinyWorker(b, -0.06, 0.05, -0.04, 2, { hat: 0xe8c840, reach: [0.12, 0.38, 0.16] });
    b.box(0.1, 0.1, 0.06, 0x3a3e44, { at: [0.12, 0.38, 0.17] }, 0.01);
    // The jib out to +x and its hook.
    flat(b, 0.04, 0.5, 0.04, STEEL_DARK, [w / 2, 0.45, 0]);
    beam(b, [w / 2, 0.68, 0], [w / 2 + 0.42, 0.62, 0.06], 0.04, 0.04, STEEL_DARK);
    b.torus(0.03, 0.008, STEEL, { at: [w / 2 + 0.42, 0.58, 0.06] });
  }
});

/** Where `pickerBasket` look 1's hook is, from the basket's origin. */
export const JIB_HOOK: V3 = [0.25 + 0.42, 0.56, 0.06];

/**
 * An old O, swinging on a strap (alive `sway`): its origin at the hook,
 * the yellow strap down to the letter's top, the silver O below.
 */
export const dangleO = looks([0.5, 0.15], 1, (b) => {
  const drop = 0.55;
  bar(b, [0, 0, 0], [-0.08, -drop, 0], 0.025, 0xd8b030);
  bar(b, [0, 0, 0], [0.08, -drop, 0], 0.025, 0xd8b030);
  oldLetter(b, 'O', 0, -drop - 5 * BLOCK.px - 0.02, 0.04);
});

/** The L that came down too fast: lying face up on the grass, a corner dug in, cones round it. */
export const fallenL = looks([0.6, 0.9], 1, (b) => {
  const px = BLOCK.px;
  glyphs('L', (u, r, w) => {
    const z = (r - 2) * px;
    flat(b, w * px, 0.08, px, SILVER_SIDE, [u * px, 0.04, z], [0, 0, 0.05]);
    flat(b, w * px - 0.012, 0.01, px - 0.012, SILVER, [u * px, 0.085, z], [0, 0, 0.05]);
  });
  // Turf thrown up round its dug-in corner.
  b.sphere(0.08, 0x5a4a34, { at: [0.2, 0.02, 0.36] }, [1.3, 0.5, 1]);
  b.sphere(0.06, 0x6a7a44, { at: [0.28, 0.03, 0.3] }, [1.2, 0.5, 1]);
});

/** A timber crate on the grass, open and full of straw, its stencilled lid leaning on it: the letters' packing. */
export const letterCrate = looks([0.9, 0.6], 1, (b) => {
  b.box(0.8, 0.32, 0.5, TIMBER, { at: [0, 0.16, 0] }, 0.02);
  for (const y of [0.08, 0.24]) flat(b, 0.82, 0.03, 0.52, tint(TIMBER, -0.2), [0, y, 0]);
  flat(b, 0.74, 0.04, 0.44, 0xc8b070, [0, 0.31, 0]);
  for (let k = 0; k < 5; k++)
    flat(b, 0.16, 0.02, 0.03, 0xd0b878, [-0.28 + k * 0.14, 0.34, -0.12 + (k % 2) * 0.2], [0, k, 0]);
  flat(b, 0.8, 0.5, 0.04, tint(TIMBER, 0.06), [0.0, 0.26, 0.3], [-0.5, 0, 0]);
  letters(b, 'MONO', 0.0, 0.22, 0.33, 0.024, 0x3a3028);
});

/**
 * The old M and N, unbolted and laid face up on the grass beside their
 * crate: black faces with white edges, so they read against the lawn from
 * above; the M at the origin, the N to its right, a little askew.
 */
export const laidLetters = looks([1.1, 0.8], 1, (b) => {
  const px = 0.13;
  const lay = (ch: string, x: number, z: number, yaw: number) => {
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    const at = (u: number, v: number, y: number): V3 => [x + u * c + v * s, y, z - u * s + v * c];
    glyphs(ch, (u, r, w) => {
      flat(b, w * px + 0.035, 0.05, px + 0.035, 0xe8eaec, at(u * px, (r - 2) * px, 0.025), [
        0,
        yaw,
        0,
      ]);
    });
    glyphs(ch, (u, r, w) => {
      flat(b, w * px - 0.005, 0.012, px - 0.005, 0x16181c, at(u * px, (r - 2) * px, 0.055), [
        0,
        yaw,
        0,
      ]);
    });
  };
  lay('M', -0.26, 0, 0.12);
  lay('N', 0.28, 0.06, -0.18);
});

/** The other O on a pallet, wrapped in film and strapped, ready to go. */
export const palletO = looks([0.8, 0.6], 1, (b) => {
  for (let k = 0; k < 3; k++) flat(b, 0.74, 0.04, 0.12, TIMBER, [0, 0.11, -0.22 + k * 0.22]);
  for (const x of [-0.3, 0, 0.3]) flat(b, 0.1, 0.08, 0.56, tint(TIMBER, -0.15), [x, 0.04, 0]);
  oldLetter(b, 'O', 0, 0.13, 0.0);
  b.pane(0.6, 0.86, 0.24, 0xe8f0f4, { at: [0, 0.56, -0.04] });
  for (const y of [0.35, 0.75]) flat(b, 0.62, 0.025, 0.26, 0x3a7ac8, [0, y, -0.04]);
});

/**
 * The site fence round the work zone, `len` along x: low mesh panels on
 * concrete feet, a violet `yotta.` scrim at each end, a hard-hat safety
 * sign and a `MOVING IN` board next to the left one, bare mesh between.
 */
export function siteFence(len: number) {
  return once(`fence:${len.toFixed(2)}`, () =>
    looks([len, 0.2], 1, (b) => {
      const n = Math.max(1, Math.round(len / 0.7));
      const pw = len / n;
      for (let k = 0; k < n; k++) {
        const x = -len / 2 + (k + 0.5) * pw;
        flat(b, 0.14, 0.06, 0.12, 0x9a9690, [x - pw / 2, 0.03, 0]);
        for (const s of [-1, 1])
          flat(b, 0.02, 0.42, 0.02, 0xb8bcc0, [x + (s * pw) / 2 - s * 0.02, 0.27, 0]);
        flat(b, pw - 0.04, 0.02, 0.02, 0xb8bcc0, [x, 0.47, 0]);
        flat(b, pw - 0.04, 0.02, 0.02, 0xb8bcc0, [x, 0.08, 0]);
        // From the left (clear of the pickers' booms): yotta., the safety sign, MOVING IN; yotta. at the right end.
        const sign = k === 0 || k === n - 1 ? 'yotta' : (['', 'hat', 'moving'][k] ?? '');
        if (sign === 'yotta') {
          flat(b, pw - 0.06, 0.3, 0.01, VIOLET, [x, 0.28, 0.012]);
          letters(b, 'YOTTA.', x, 0.28, 0.02, 0.026, 0xf0eaff);
        } else if (sign === 'hat') {
          // A safety sign: black-bordered hi-vis yellow, a black hard hat on it.
          flat(b, pw - 0.06, 0.3, 0.01, 0x1e2024, [x, 0.28, 0.012]);
          flat(b, pw - 0.1, 0.26, 0.01, 0xc8b440, [x, 0.28, 0.016]);
          b.add(new THREE.CircleGeometry(0.085, 12, 0, Math.PI), 0x1e2024, {
            at: [x, 0.25, 0.022],
          });
          flat(b, 0.24, 0.025, 0.004, 0x1e2024, [x, 0.245, 0.022]);
          flat(b, 0.02, 0.07, 0.004, 0xc8b440, [x, 0.29, 0.025]);
        } else if (sign === 'moving') {
          flat(b, pw - 0.06, 0.3, 0.01, 0xe6e2da, [x, 0.28, 0.012]);
          flat(b, pw - 0.06, 0.04, 0.012, VIOLET, [x, 0.41, 0.013]);
          letters(b, 'MOVING IN', x, 0.27, 0.02, 0.016, tint(VIOLET, -0.2));
        } else
          for (let i = 1; i < 5; i++)
            flat(b, 0.006, 0.38, 0.006, 0x8a8e92, [x - pw / 2 + (i * pw) / 5, 0.27, 0]);
      }
    }),
  );
}

/** A huddle of traffic cones: three, one knocked over. */
export const siteCones = looks([0.6, 0.4], 1, (b) => {
  const cone = (x: number, z: number, rot: V3 = [0, 0, 0], y = 0.13) => {
    b.cone(0.07, 0.24, 0xd86a2a, { at: [x, y, z], rot }, 10);
    b.cylinder(0.052, 0.062, 0.04, 0xf0f0ec, { at: [x, y + 0.01, z], rot }, 10);
    if (rot[2] === 0) flat(b, 0.16, 0.02, 0.16, 0xd86a2a, [x, 0.01, z]);
  };
  cone(-0.2, 0);
  cone(0.05, -0.1);
  cone(0.22, 0.12, [0, 0, Math.PI / 2], 0.07);
});

/** The foreman: a tiny figure in a white hat with his clipboard, looking up at the crown. */
export const foreman = looks([0.3, 0.3], 1, (b) => {
  tinyWorker(b, 0, 0, 0, 0, { clipboard: true, reach: [0.18, 0.62, -0.08] });
});

/** Two tiny workers on the grass guiding the strap: one pointing up, one with a tag line. */
export const groundCrew = looks([0.6, 0.3], 1, (b) => {
  tinyWorker(b, -0.15, 0, 0, 3, { reach: [-0.1, 0.66, -0.1], yaw: 0.3 });
  tinyWorker(b, 0.18, 0, 0.05, 1, { hat: 0xe8c840, reach: [0.3, 0.5, -0.2], yaw: -0.4 });
});

/** The pickers' transport trailer: a low-loader along x with its ramps down at −x, chocks, a strap. */
export const pickerTrailer = looks([1.8, 0.7], 1, (b) => {
  flat(b, 1.4, 0.08, 0.62, 0x4a4e54, [0.1, 0.2, 0]);
  for (let k = 0; k < 7; k++) flat(b, 0.18, 0.012, 0.6, TIMBER, [-0.45 + k * 0.2, 0.245, 0]);
  for (const x of [0.25, 0.5])
    for (const z of [-0.3, 0.3])
      b.cylinder(0.1, 0.1, 0.07, RUBBER, { at: [x, 0.1, z], rot: [Math.PI / 2, 0, 0] }, 12);
  for (const z of [-0.2, 0.2]) beam(b, [-0.6, 0.24, z], [-0.95, 0.02, z], 0.16, 0.03, 0x6a6e74);
  bar(b, [0.8, 0.2, 0], [1.0, 0.18, 0], 0.05, 0x4a4e54);
  flat(b, 0.08, 0.1, 0.08, 0xd0b040, [0.62, 0.3, 0.2]);
  b.torus(0.05, 0.012, 0xd8b030, { at: [0.4, 0.27, -0.2] });
});

// ---- The lake ----

/**
 * A timber jetty `len` along x from the shore (the origin) over the water:
 * decking on posts, a mooring cleat, a lifebuoy on a post at its end.
 */
export function jetty(len: number) {
  return once(`jetty:${len.toFixed(2)}`, () =>
    looks([len, 0.6], 1, (b) => {
      const n = Math.round(len / 0.12);
      for (let k = 0; k < n; k++)
        flat(b, 0.1, 0.04, 0.5, k % 3 ? TIMBER : tint(TIMBER, -0.1), [
          0.06 + k * (len / n),
          0.12,
          0,
        ]);
      for (let x = 0.15; x < len; x += 0.6)
        for (const z of [-0.24, 0.24])
          b.cylinder(0.035, 0.035, 0.3, tint(TIMBER, -0.35), { at: [x, 0.02, z] }, 8);
      flat(b, len, 0.05, 0.03, tint(TIMBER, -0.2), [len / 2, 0.09, 0.25]);
      flat(b, len, 0.05, 0.03, tint(TIMBER, -0.2), [len / 2, 0.09, -0.25]);
      flat(b, 0.03, 0.45, 0.03, tint(TIMBER, -0.3), [len - 0.1, 0.36, -0.2]);
      b.torus(0.08, 0.025, 0xd84a32, { at: [len - 0.1, 0.42, -0.17] });
      flat(b, 0.1, 0.04, 0.04, STEEL_DARK, [len - 0.4, 0.16, 0.22]);
    }),
  );
}

/** A clump of reeds and bulrushes standing in the shallows: three looks. */
export const reeds = looks([0.5, 0.4], 3, (b, v) => {
  for (let k = 0; k < 9; k++) {
    const x = (noise(k, v, 31) - 0.5) * 0.4;
    const z = (noise(k, v, 33) - 0.5) * 0.3;
    const h = 0.3 + noise(k, v, 35) * 0.25;
    const lean = (noise(k, v, 37) - 0.5) * 0.4;
    bar(b, [x, 0, z], [x + lean * h, h, z], 0.018, k % 3 ? 0x9a9a58 : 0xb8a868, 'body', 4);
    if (k % 3 === 0) b.capsule(0.022, 0.06, 0x6a4a30, { at: [x + lean * h, h + 0.02, z] });
  }
});

/** A rowing boat tied to the jetty (alive `bob`): white hull, oak thwarts, the oars shipped. */
export const rowBoat = looks([0.9, 0.4], 1, (b) => {
  b.sphere(0.4, 0xe8e6e0, { at: [0, 0.02, 0] }, [1.1, 0.25, 0.42]);
  b.sphere(0.36, 0x6a5a48, { at: [0, 0.05, 0] }, [1.05, 0.15, 0.36]);
  for (const x of [-0.12, 0.16]) flat(b, 0.06, 0.02, 0.28, OAK, [x, 0.09, 0]);
  bar(b, [-0.3, 0.1, -0.06], [0.3, 0.11, 0.06], 0.02, OAK_DARK);
  flat(b, 0.86, 0.025, 0.02, 0x3a6a8a, [0, 0.07, 0.15]);
});

/** The far shore's boathouse: a glass box on an oak deck with a pitched zinc roof, lit inside. */
export const boathouse = looks([1.8, 1.0], 1, (b) => {
  flat(b, 1.9, 0.08, 1.1, TIMBER, [0, 0.04, 0]);
  flat(b, 1.4, 0.5, 0.7, LIT, [0, 0.33, -0.05]);
  b.pane(1.5, 0.52, 0.8, 0xc8dce6, { at: [0, 0.34, -0.05] });
  for (let k = 0; k <= 5; k++) flat(b, 0.04, 0.52, 0.04, OAK, [-0.75 + k * 0.3, 0.34, 0.35]);
  for (const s of [-1, 1]) flat(b, 1.7, 0.04, 0.6, 0x8a9096, [0, 0.74, s * 0.24], [s * -0.5, 0, 0]);
  flat(b, 1.72, 0.05, 0.05, 0x6a7076, [0, 0.89, 0]);
});

/**
 * The campus shuttle, along z (its nose at +z): a small white electric
 * bus with a violet band, a glass band of windows, `YOTTA` on its roof,
 * solar panels, about 1.3 long. Its hazard lights are `shuttleBlink`.
 */
export const campusShuttle = looks([0.7, 1.4], 1, (b) => {
  for (const z of [-0.4, 0.42])
    for (const x of [-0.27, 0.27])
      b.cylinder(0.1, 0.1, 0.07, RUBBER, { at: [x, 0.1, z], rot: [0, 0, Math.PI / 2] }, 12);
  b.box(0.58, 0.52, 1.3, 0xeceaee, { at: [0, 0.4, 0] }, 0.08);
  flat(b, 0.6, 0.2, 1.22, 0x2e3a46, [0, 0.5, 0]);
  for (let k = 0; k < 5; k++) flat(b, 0.605, 0.2, 0.02, 0xdcdade, [0, 0.5, -0.5 + k * 0.25]);
  flat(b, 0.6, 0.07, 1.31, VIOLET, [0, 0.26, 0]);
  flat(b, 0.46, 0.02, 1.0, 0x2a3a5a, [0, 0.67, -0.05]);
  for (let k = 0; k < 4; k++) flat(b, 0.46, 0.005, 0.01, 0x8a9ab0, [0, 0.681, -0.5 + k * 0.25]);
  for (const x of [-0.18, 0.18]) b.led(0.025, 0xfff4d8, { at: [x, 0.3, 0.655] });
  // The nose's windscreen and a destination board.
  flat(b, 0.5, 0.2, 0.02, 0x2e3a46, [0, 0.5, 0.648]);
  flat(b, 0.3, 0.05, 0.01, 0x101418, [0, 0.62, 0.652]);
  glowBox(b, 0.26, 0.03, 0.006, 0xffb060, [0, 0.62, 0.658]);
});

/** The shuttle's hazard lights (alive `blink`, hot): four amber corners in their housings. */
export const shuttleBlink = looks([0.7, 1.4], 1, (b) => {
  for (const x of [-0.3, 0.3])
    for (const z of [-0.64, 0.64]) {
      flat(b, 0.05, 0.05, 0.03, 0x3a3e44, [x, 0.3, z * 0.985]);
      b.led(0.03, 0xffa020, { at: [x, 0.3, z] });
    }
});

/** A campus shuttle stop: a slim oak-and-glass shelter along z, a violet route sign. */
export const shuttleStop = looks([0.5, 1.0], 1, (b) => {
  flat(b, 0.4, 0.04, 0.9, CONCRETE_DARK, [0, 0.02, 0]);
  for (const z of [-0.4, 0.4]) flat(b, 0.04, 0.7, 0.04, BLACK_STEEL, [0.15, 0.37, z]);
  b.pane(0.02, 0.6, 0.8, 0xc8dce6, { at: [0.15, 0.36, 0] });
  flat(b, 0.46, 0.04, 0.96, OAK, [0.04, 0.74, 0]);
  flat(b, 0.1, 0.24, 0.8, OAK_DARK, [0.1, 0.2, 0]);
  flat(b, 0.02, 0.18, 0.18, VIOLET, [-0.15, 0.62, 0.38]);
  flat(b, 0.02, 0.62, 0.02, BLACK_STEEL, [-0.15, 0.31, 0.38]);
});
