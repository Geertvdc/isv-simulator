import * as THREE from 'three';
import { type ModelBuilder, tint } from '../kit';
import { TRIBE } from '../towers/levels';
import { looks, nth, type SetPiece } from './shared';

/**
 * Monorepo's world pieces (level 5-3, scene `monorepo`; see
 * `docs/plan/monorepo-environment.md`): the campus's two rival towers at
 * autumn dusk, from outside.
 *
 * - Light mode, the front end's tower: a white façade with windows lit like
 *   big square pixels, `yotta.` in round glossy letters, a window cleaner's
 *   cradle with someone nudging the logo a pixel to the left, a glazed core.
 * - Dark mode, the back end's tower: black cladding with a fine grid of
 *   green LEDs, `> yotta._` in blocky monospace with a blinking cursor; a
 *   core with a wall of LEDs (code, and a crescent moon), a plant deck with
 *   big fans, steam and a mast.
 * - Between them: the glass link under the integration room, half and half,
 *   and the release gangway with its violet line to `main`.
 * - The campus: 5-1's Atrium as a lantern with Prod inside, dark trees,
 *   lamps, the tribes' flags, a few people in blue and green hoodies.
 *
 * Few shapes, two values: the left is light, the right is dark.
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

/** A flat box (no bevel), centred on `at`. */
function flat(b: ModelBuilder, w: number, h: number, d: number, color: number, at: V3, rot?: V3) {
  b.box(w, h, d, color, rot ? { at, rot } : { at }, 0);
}

/** A flat glowing box, centred on `at`. */
function glowBox(b: ModelBuilder, w: number, h: number, d: number, color: number, at: V3) {
  b.add(new THREE.BoxGeometry(w, h, d), color, { at }, 'glow');
}

/**
 * `piece` leaning by `k` tiles along x per tile of height, so lettering
 * hung on a façade far from the middle of the frame stands upright on
 * screen instead of slanting with the perspective.
 */
export function leaning(piece: SetPiece, k: number): SetPiece {
  let byLean = leaned.get(piece);
  if (!byLean) leaned.set(piece, (byLean = new Map<number, SetPiece>()));
  let out = byLean.get(k);
  if (!out) {
    const shear = new THREE.Matrix4().makeShear(0, 0, k, 0, 0, 0);
    out = {
      ...piece,
      model: (v) => {
        const m = piece.model(v);
        for (const g of [m.body, m.glow, m.glass])
          if (g?.getAttribute('position')) g.applyMatrix4(shear);
        return m;
      },
    };
    byLean.set(k, out);
  }
  return out;
}
const leaned = new WeakMap<SetPiece, Map<number, SetPiece>>();

/** A bar from `a` to `c`, `t` thick. */
function bar(b: ModelBuilder, a: V3, c: V3, t: number, color: number, sides = 6): void {
  const d = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
  const len = d.length();
  const g = new THREE.CylinderGeometry(t / 2, t / 2, len, sides);
  g.applyQuaternion(
    new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()),
  );
  b.add(g, color, { at: [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2] });
}

/** A number from 0 to 1 for (i, j) with `salt`: deterministic noise. */
function noise(i: number, j: number, salt: number): number {
  let h = Math.imul(i * 374761393 + j * 668265263 + salt * 2246822519, 1);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return ((h >>> 0) % 10000) / 10000;
}

// ---- Colours ----

const PANEL = 0xe9eef4;
const PANEL_SEAM = 0xb9c5d2;
/** Light mode's windows: soft white, blue and peach, like a palette of UI swatches. */
export const PIXELS = [0xfff1d6, 0xb4d6fa, 0xffcda6, 0xf4f7ff, 0x8fc0f4] as const;
/** The front end's logo: an app icon's blue. */
const LOGO_BLUE = 0x4a6cff;
/** The gloss along the top of its strokes. */
const LOGO_GLOSS = 0x9fb8ff;
const LOGO_DOT = 0xff7a6a;

const BLACK = 0x171b22;
const BLACK_PANEL = 0x222831;
const BLACK_EDGE = 0x3a434f;
const LED_DIM = 0x1f6a3c;
const LED = 0x58d884;
const COLD = 0x6f93c4;
const STEEL = 0x7a8794;
/** The merged line: a light violet that glows without blowing out. */
const MERGED = TRIBE.merged;

// ---- Monospace pixel letters (5 wide, 9 high with the descenders) ----

const MONO: Readonly<Record<string, readonly string[]>> = {
  '>': ['.....', '#....', '.#...', '..#..', '.#...', '#....', '.....', '.....', '.....'],
  y: ['.....', '.....', '#...#', '#...#', '#...#', '.####', '....#', '....#', '.###.'],
  o: ['.....', '.....', '.###.', '#...#', '#...#', '#...#', '.###.', '.....', '.....'],
  t: ['.#...', '.#...', '####.', '.#...', '.#...', '.#..#', '..##.', '.....', '.....'],
  a: ['.....', '.....', '.###.', '....#', '.####', '#...#', '.####', '.....', '.....'],
  m: ['.....', '.....', '##.#.', '#.#.#', '#.#.#', '#.#.#', '#.#.#', '.....', '.....'],
  i: ['..#..', '.....', '.##..', '..#..', '..#..', '..#..', '.###.', '.....', '.....'],
  n: ['.....', '.....', '####.', '#...#', '#...#', '#...#', '#...#', '.....', '.....'],
  '.': ['.....', '.....', '.....', '.....', '.....', '.##..', '.##..', '.....', '.....'],
  ' ': [],
};

/** Whether every glyph of `text` is in the monospace alphabet. */
export function monoSpellable(text: string): boolean {
  return Array.from(text).every((ch) => ch in MONO);
}

/** How wide `text` runs in pixels (6 a glyph). */
export function monoWidth(text: string): number {
  return Array.from(text).length * 6 - 1;
}

/** Calls `cell(u, v, w)` for each run of lit pixels: `u` from the left, `v` up from the baseline. */
function mono(text: string, cell: (u: number, v: number, w: number) => void): void {
  Array.from(text).forEach((ch, k) => {
    (MONO[ch] ?? []).forEach((row, r) => {
      for (let c = 0; c < 5; c++) {
        if (row[c] !== '#') continue;
        let e = c;
        while (e < 5 && row[e] === '#') e++;
        cell(k * 6 + (c + e) / 2, 6.5 - r, e - c);
        c = e;
      }
    });
  });
}

/**
 * `color` for a big lit surface on a `hot` piece: dark enough that the
 * boosted glow (`GLOW_BOOST`) brings it back to just under white, bright
 * but below the bloom threshold.
 */
function lit(color: number, k = 0.33): number {
  return new THREE.Color(color).multiplyScalar(k).getHex();
}

// ---- The front end's façade and logo ----

/**
 * Light mode's façade, `len` along x from the origin and `h` down from it,
 * facing +z: white panels and windows lit like big square pixels. `quiet`
 * (from, to) is where the logo hangs: only a few pale windows there.
 */
export function lightFacade(len: number, h: number, quiet: readonly [number, number]): SetPiece {
  return once(`light ${len} ${h} ${quiet.join()}`, () =>
    looks([len, 0.2], 1, (b) => {
      flat(b, len, h, 0.1, PANEL, [len / 2, -h / 2, -0.03]);
      const cols = Math.round(len / 0.5);
      const rows = 4;
      const cw = len / cols;
      const ch = (h - 0.3) / rows;
      for (let r = 0; r <= rows; r++)
        flat(b, len, 0.03, 0.02, PANEL_SEAM, [len / 2, -0.14 - r * ch, 0.025]);
      for (let i = 0; i < cols; i++)
        for (let r = 0; r < rows; r++) {
          const x = (i + 0.5) * cw;
          const inQuiet = x > quiet[0] && x < quiet[1];
          const n = noise(i, r, 11);
          if (n < (inQuiet ? 0.1 : 0.06)) continue;
          const color = inQuiet
            ? nth([0xf2f6ff, 0xdce9fb, 0xe6effc, 0xf2f6ff], Math.floor(noise(i, r, 23) * 4))
            : nth(PIXELS, Math.floor(noise(i, r, 23) * 5));
          glowBox(b, cw - 0.06, ch - 0.09, 0.02, lit(color), [x, -0.14 - (r + 0.5) * ch, 0.03]);
        }
      // The blue light line along the top edge, the tribe's colour.
      glowBox(b, len, 0.05, 0.05, lit(TRIBE.fe), [len / 2, -0.05, 0.04]);
    }),
  );
}

/** How much taller than wide the letters are built, so they look round from the high camera. */
const STRETCH = 1.5;

/** One round letter stroke: a tube along `pts` (x, y in letter units), squashed on z. */
function tube(b: ModelBuilder, pts: readonly (readonly [number, number])[], r: number, c: number) {
  const curve = new THREE.CatmullRomCurve3(
    pts.map(([x, y]) => new THREE.Vector3(x, y, 0)),
    false,
    'centripetal',
  );
  const g = new THREE.TubeGeometry(curve, pts.length * 5, r, 10, false);
  g.scale(1, STRETCH, 1.1);
  b.add(g, c, {});
  // The gloss: a thin light stroke along the face, a little up and to the left (the sun's side).
  const gloss = new THREE.TubeGeometry(curve, pts.length * 5, r * 0.2, 6, false);
  gloss.scale(1, STRETCH, 1);
  b.add(gloss, LOGO_GLOSS, { at: [-r * 0.3, r * 0.45, r * 0.92] }, 'glow');
  for (const p of [pts[0], pts[pts.length - 1]]) {
    if (!p) continue;
    const s = new THREE.SphereGeometry(r, 12, 8);
    s.scale(1, STRETCH, 1.1);
    b.add(s, c, { at: [p[0], p[1] * STRETCH, 0] });
  }
}

/** Points round an ellipse arc (turns, 0 = +x, counter-clockwise). */
function arc(cx: number, cy: number, r: number, from: number, to: number): [number, number][] {
  const n = Math.max(3, Math.ceil(Math.abs(to - from) * 14));
  return Array.from({ length: n + 1 }, (_, i): [number, number] => {
    const a = (from + ((to - from) * i) / n) * Math.PI * 2;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  });
}

/** The bubble logo's width, in tiles, at size 1. */
export const BUBBLE_W = 5.1;

/**
 * `yotta.` in round, glossy, bubbly letters, its left foot at the origin,
 * on the baseline, facing +z: fat blue tubes with a white shine and a coral
 * full stop.
 */
export const bubbleLogo = looks([BUBBLE_W, 0.3], 1, (b) => {
  const T = 0.128;
  const c = LOGO_BLUE;
  const shine = (x: number, y: number, w: number, tilt = 0) => {
    const g = new THREE.CapsuleGeometry(0.026, w, 3, 6);
    g.rotateZ(Math.PI / 2 + tilt);
    b.add(g, 0xffffff, { at: [x, y * STRETCH, T * 1.1] }, 'glow');
  };
  const R = 0.32;
  // y: a cup and a tail that curls under.
  const yx = 0.14;
  tube(b, [[yx, 0.76], [yx, 0.42], ...arc(yx + 0.3, 0.4, 0.3, 0.5, 1), [yx + 0.6, 0.76]], T, c);
  tube(
    b,
    [
      [yx + 0.6, 0.5],
      [yx + 0.6, 0],
      [yx + 0.48, -0.22],
      [yx + 0.26, -0.27],
      [yx + 0.08, -0.2],
    ],
    T,
    c,
  );
  shine(yx + 0.01, 0.77, 0.06);
  shine(yx + 0.61, 0.77, 0.06);
  // o
  const ox = 1.46;
  tube(b, arc(ox, 0.45, R, 0, 1), T, c);
  shine(ox - 0.12, 0.8, 0.14, 0.35);
  // t t
  for (const tx of [2.2, 2.96]) {
    tube(
      b,
      [
        [tx, 1.06],
        [tx, 0.35],
        [tx + 0.1, 0.16],
        [tx + 0.28, 0.13],
      ],
      T,
      c,
    );
    tube(
      b,
      [
        [tx - 0.17, 0.74],
        [tx + 0.28, 0.74],
      ],
      T * 0.92,
      c,
    );
    shine(tx, 1.08, 0.06);
  }
  // a
  const ax = 3.98;
  tube(b, arc(ax, 0.45, R, 0, 1), T, c);
  tube(
    b,
    [
      [ax + R + 0.02, 0.78],
      [ax + R + 0.02, 0.13],
    ],
    T,
    c,
  );
  shine(ax - 0.12, 0.8, 0.14, 0.35);
  // The full stop.
  const dot = new THREE.SphereGeometry(0.19, 16, 12);
  dot.scale(1, STRETCH, 1);
  b.add(dot, LOGO_DOT, { at: [4.88, 0.17 * STRETCH, 0] });
  b.add(new THREE.SphereGeometry(0.04, 8, 6), 0xffffff, { at: [4.83, 0.42, 0.15] }, 'glow');
});

/**
 * A window cleaner's cradle on two ropes, `rope` above its floor, with one
 * small person in a blue hoodie leaning to the left, both hands out: they're
 * nudging the logo one pixel. A spirit level lies on the rail.
 */
export function cradle(rope: number): SetPiece {
  return once(`cradle ${rope}`, () =>
    looks([0.9, 0.4], 1, (b) => {
      for (const x of [-0.42, 0.42]) {
        flat(b, 0.02, rope, 0.02, 0x4a5560, [x, rope / 2, 0]);
        flat(b, 0.05, 0.34, 0.32, 0x5c6a78, [x, 0.17, 0]);
      }
      flat(b, 0.9, 0.05, 0.34, 0x5c6a78, [0, 0.025, 0]);
      flat(b, 0.9, 0.2, 0.03, 0xe8b04a, [0, 0.12, 0.17]);
      flat(b, 0.9, 0.04, 0.04, 0x5c6a78, [0, 0.34, 0.17]);
      flat(b, 0.34, 0.06, 0.05, 0xd8e24a, [0.18, 0.39, 0.17]);
      hoodie(b, 0.08, 0.05, 0, TRIBE.fe, 1, { yaw: -Math.PI / 2, push: true });
    }),
  );
}

// ---- The back end's façade and logo ----

/** Dark mode's façade, `len` along x and `h` down: black cassettes, a fine LED grid, a few cold windows. */
export function darkFacade(len: number, h: number, quiet: readonly [number, number]): SetPiece {
  return once(`dark ${len} ${h} ${quiet.join()}`, () =>
    looks([len, 0.2], 1, (b) => {
      flat(b, len, h, 0.1, BLACK, [len / 2, -h / 2, -0.03]);
      const cols = Math.round(len);
      const cw = len / cols;
      for (let i = 0; i < cols; i++)
        flat(b, cw - 0.05, h - 0.2, 0.02, BLACK_PANEL, [(i + 0.5) * cw, -h / 2 - 0.05, 0.025]);
      const px = 0.25;
      const n = Math.floor(len / px);
      const rows = Math.floor((h - 0.3) / 0.36);
      for (let i = 0; i < n; i++)
        for (let r = 0; r < rows; r++) {
          const x = (i + 0.5) * (len / n);
          const y = -0.34 - r * 0.36;
          if (x > quiet[0] && x < quiet[1] && r > 0 && r < rows - 1) continue;
          const k = noise(i, r, 5);
          glowBox(b, 0.055, 0.08, 0.01, k > 0.8 ? LED : LED_DIM, [x, y, 0.04]);
        }
      for (const [i, r] of [[cols - 1, 0]] as const)
        glowBox(b, 0.42, 0.42, 0.01, COLD, [(i + 0.5) * cw, -0.7 - r * 0.72, 0.05]);
      glowBox(b, len, 0.04, 0.05, TRIBE.be, [len / 2, -0.05, 0.04]);
    }),
  );
}

/** One pixel of the back end's logo, in tiles: taller than wide, so it looks square from the camera. */
export const MONO_PX = { w: 0.108, h: 0.168 } as const;
export const PROMPT = '> yotta.';

/** `> yotta.` in blocky monospace, its left foot on the baseline at the origin; green on black, lit. */
export const promptLogo = looks([monoWidth(PROMPT) * MONO_PX.w, 0.1], 1, (b) => {
  mono(PROMPT, (u, v, w) => {
    const at: V3 = [u * MONO_PX.w, v * MONO_PX.h, 0];
    flat(b, w * MONO_PX.w, MONO_PX.h, 0.08, 0x1f5a38, at);
    glowBox(b, w * MONO_PX.w - 0.012, MONO_PX.h - 0.012, 0.01, 0x4fb878, [at[0], at[1], 0.046]);
  });
});

/** The prompt's cursor: a fat underscore, blinking. */
export const cursor = looks([0.55, 0.1], 1, (b) => {
  flat(b, 5 * MONO_PX.w, MONO_PX.h * 1.1, 0.06, 0x2a7a4c, [2.5 * MONO_PX.w, MONO_PX.h / 2, 0]);
  glowBox(b, 5 * MONO_PX.w, MONO_PX.h * 1.1, 0.01, 0x6fd898, [
    2.5 * MONO_PX.w,
    MONO_PX.h / 2,
    0.036,
  ]);
});

// ---- The cores behind the back walls ----

/** The front end's glazed core, `w` along x (centred), `h` high from the origin, facing +z: big bright panes. */
export function lightCore(w: number, h: number, d: number): SetPiece {
  return once(`lightCore ${w} ${h} ${d}`, () =>
    looks([w, d], 1, (b) => {
      flat(b, w, h, d, PANEL, [0, h / 2, -d / 2]);
      const cols = Math.round(w / 0.7);
      const cw = w / cols;
      const rows = Math.round(h / 0.8);
      const ch = h / rows;
      for (let i = 0; i < cols; i++)
        for (let r = 0; r < rows; r++)
          glowBox(b, cw - 0.1, ch - 0.12, 0.02, nth(PIXELS, Math.floor(noise(i, r, 41) * 5)), [
            (i + 0.5) * cw - w / 2,
            (r + 0.5) * ch,
            0.012,
          ]);
      // The side to the courtyard.
      for (let r = 0; r < rows; r++)
        glowBox(b, 0.02, ch - 0.12, d - 0.4, nth(PIXELS, r), [
          w / 2 + 0.01,
          (r + 0.5) * ch,
          -d / 2,
        ]);
    }),
  );
}

/** The LED wall's grid: its cells along x and up, and their size. */
export const LED_CELL = { w: 0.2, h: 0.2 } as const;

/**
 * Whether cell (i, r) is in the crescent, dark mode's icon. `lean` is how
 * far the wall's verticals lean on screen (cells along x per cell up), which
 * the cells are skewed against; rows look flatter than columns from up here.
 */
function moon(i: number, r: number, lean: number): boolean {
  const y = r * 0.8 - 4.4;
  const x = i - 5 + (r - 5.5) * lean;
  return Math.hypot(x, y) < 4.6 && Math.hypot(x - 2.3, y - 0.3) > 3.7;
}

/** The lit cells of the LED wall `cols` × `rows`: indented lines of code, right of the moon. */
function codeCells(cols: number, rows: number): { i: number; r: number; k: number }[] {
  const out: { i: number; r: number; k: number }[] = [];
  const x0 = 15;
  for (let line = 0; line * 2 + 1 < rows; line++) {
    const r = rows - 2 - line * 2;
    let i = x0 + nth([0, 1, 2, 2, 1, 2, 1, 0], line) * 2;
    for (let word = 0; word < 4; word++) {
      const len = 2 + Math.floor(noise(line, word, 77) * 5);
      for (let k = 0; k < len && i < cols - 1; k++, i++) out.push({ i, r, k: line * 4 + word });
      i++;
      if (noise(line, word, 91) > 0.78) break;
    }
  }
  return out;
}

/** The back end's LED wall, `w` × `h`, its foot's middle at the origin, facing +z: black, code in green, a crescent moon. */
export function ledWall(w: number, h: number, d: number, lean = 0): SetPiece {
  return once(`ledWall ${w} ${h} ${d} ${lean}`, () =>
    looks([w, d], 1, (b) => {
      flat(b, w, h, d, BLACK, [0, h / 2, -d / 2]);
      flat(b, w + 0.08, 0.1, d + 0.08, BLACK_EDGE, [0, h + 0.05, -d / 2]);
      glowBox(b, w + 0.02, 0.05, 0.02, TRIBE.be, [0, h - 0.04, 0.02]);
      const cols = Math.floor(w / LED_CELL.w);
      const rows = Math.floor((h - 0.2) / LED_CELL.h);
      const code = new Map(codeCells(cols, rows).map((c) => [`${c.i} ${c.r}`, c.k]));
      const my = Math.floor((rows - 11) / 2);
      for (let i = 0; i < cols; i++)
        for (let r = 0; r < rows; r++) {
          const k = code.get(`${i} ${r}`);
          const lune = moon(i - 1, r - my, lean);
          const color = lune
            ? 0xe4ecff
            : k === undefined
              ? 0x16331f
              : nth([0x3fae68, 0x3fae68, 0x4f86c8, 0x9a7ae0, 0x3fae68], k);
          glowBox(b, lune ? 0.17 : 0.13, lune ? 0.17 : 0.13, 0.012, color, [
            (i + 0.5) * LED_CELL.w - w / 2,
            0.12 + (r + 0.5) * LED_CELL.h,
            0.008,
          ]);
        }
    }),
  );
}

/** How many groups of the LED wall's words take turns to light up. */
export const LED_GROUPS = 4;

/** Group `v` of the LED wall's words, brighter: they take turns over the wall (a `blink`, hot). */
export function ledGroup(w: number, h: number): SetPiece {
  return once(`ledGroup ${w} ${h}`, () =>
    looks([w, 0.1], LED_GROUPS, (b, v) => {
      const cols = Math.floor(w / LED_CELL.w);
      const rows = Math.floor((h - 0.2) / LED_CELL.h);
      flat(b, 0.05, 0.05, 0.004, BLACK, [0, 0.05, 0.004]);
      for (const c of codeCells(cols, rows)) {
        if (Math.floor(noise(c.k, 3, 19) * LED_GROUPS * 2) !== v) continue;
        glowBox(b, 0.15, 0.15, 0.012, 0x3f9a60, [
          (c.i + 0.5) * LED_CELL.w - w / 2,
          0.12 + (c.r + 0.5) * LED_CELL.h,
          0.018,
        ]);
      }
    }),
  );
}

/** The plant deck on the back end's core, `w` × `d`, its back edge's middle at the origin, its top at `h`. */
export function plantDeck(w: number, d: number, h: number): SetPiece {
  return once(`plantDeck ${w} ${d} ${h}`, () =>
    looks([w, d], 1, (b) => {
      flat(b, w, h, d, BLACK, [0, h / 2, d / 2]);
      flat(b, w, 0.02, d, 0x2a313b, [0, h + 0.005, d / 2]);
      // Green light lines down the courtyard side.
      for (let k = 0; k < 4; k++)
        glowBox(b, 0.02, 0.05, d, k % 2 ? LED_DIM : TRIBE.be, [
          -w / 2 - 0.01,
          h - 0.2 - k * 0.7,
          d / 2,
        ]);
    }),
  );
}

export const FAN_R = 0.66;

/** A big cooling fan's housing, lying flat: a square curb, a round shroud with a green ring. */
export const fanCase = looks([1.6, 1.6], 1, (b) => {
  b.box(1.56, 0.2, 1.56, 0x343d49, { at: [0, 0.1, 0] }, 0.05);
  b.cylinder(FAN_R + 0.07, FAN_R + 0.07, 0.03, 0x0c0f13, { at: [0, 0.21, 0] }, 32);
  b.torus(FAN_R + 0.06, 0.05, 0x5d6976, { at: [0, 0.24, 0], rot: [Math.PI / 2, 0, 0] });
  const ring = new THREE.TorusGeometry(FAN_R - 0.03, 0.014, 6, 36);
  b.add(ring, LED, { at: [0, 0.235, 0], rot: [Math.PI / 2, 0, 0] }, 'glow');
});

/** The fan's blades, turning: five broad blades round a hub, one with a pale tip so the turn shows. */
export const fanBlades = looks([1.3, 1.3], 1, (b) => {
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2;
    const g = new THREE.BoxGeometry(0.5, 0.02, 0.24);
    g.rotateX(0.35);
    g.translate(0.36, 0, 0);
    g.rotateY(a);
    b.add(g, k === 0 ? 0xc4ced8 : 0x8b98a6, {});
  }
  b.cylinder(0.13, 0.15, 0.08, 0x4b5663, { at: [0, 0.02, 0] }, 16);
});

export const MAST_H = 2.1;

/** A lattice mast with two dishes. */
export const mast = looks([0.5, 0.5], 1, (b) => {
  const foot = 0.17;
  const top = 0.04;
  const legs = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ] as const;
  legs.forEach(([sx, sz], k) => {
    bar(b, [sx * foot, 0, sz * foot], [sx * top, MAST_H, sz * top], 0.035, STEEL);
    const [nx, nz] = nth(legs, k + 1);
    for (let i = 0; i < 5; i++) {
      const at = (t: number) => foot + (top - foot) * t;
      const a = at(i / 5);
      const c = at((i + 1) / 5);
      bar(
        b,
        [sx * a, (i / 5) * MAST_H, sz * a],
        [nx * c, ((i + 1) / 5) * MAST_H, nz * c],
        0.02,
        0x5d6976,
        4,
      );
    }
  });
  for (const [y, s] of [
    [1.1, 1],
    [1.5, -1],
  ] as const)
    b.cylinder(0.17, 0.06, 0.08, 0xa8b4c0, { at: [s * 0.16, y, 0.1], rot: [1.1, 0, -s * 0.5] }, 16);
});

/** A red mast light. */
export const mastLight = looks([0.1, 0.1], 1, (b) => {
  b.cylinder(0.03, 0.03, 0.06, 0x8a2a2a, { at: [0, 0, 0] }, 8);
  b.led(0.075, 0xe03a30, { at: [0, 0.07, 0] });
});

// ---- The link under the integration room, and the release gangway ----

/** How far the link's panes are lit: dimmer than the façades, so the hatches above stand out. */
const LINK_LIT = 0.36;

/**
 * The glass link under the integration room, `len` along x and `h` down,
 * facing +z: light mode left of `seam`, dark mode right of it, dissolving
 * into each other pixel by pixel.
 */
export function glassLink(len: number, h: number, seam: number): SetPiece {
  return once(`link ${len} ${h} ${seam}`, () =>
    looks([len, 0.2], 1, (b) => {
      flat(b, seam, h, 0.1, PANEL_SEAM, [seam / 2, -h / 2, -0.03]);
      flat(b, len - seam, h, 0.1, BLACK, [(seam + len) / 2, -h / 2, -0.03]);
      const cols = Math.round(len / 0.4);
      const cw = len / cols;
      const rows = 4;
      const ch = (h - 0.2) / rows;
      for (let i = 0; i < cols; i++)
        for (let r = 0; r < rows; r++) {
          const x = (i + 0.5) * cw;
          // How far into dark mode, over the four tiles round the seam.
          const dark = noise(i, r, 63) < (x - seam + 1.8) / 3.6;
          const y = -0.15 - (r + 0.5) * ch;
          if (!dark) {
            // Quieter than the gate above it: two pale tones, a third of the panes dark.
            if (noise(i, r, 65) < 0.35) flat(b, cw - 0.05, ch - 0.07, 0.02, 0x434e5c, [x, y, 0.03]);
            else
              glowBox(
                b,
                cw - 0.05,
                ch - 0.07,
                0.02,
                lit((i + r) % 2 ? 0xf2f6ff : 0xdce9fb, LINK_LIT),
                [x, y, 0.03],
              );
          } else {
            flat(b, cw - 0.05, ch - 0.07, 0.02, BLACK_PANEL, [x, y, 0.03]);
            if (noise(i, r, 67) > 0.55) glowBox(b, 0.07, 0.1, 0.01, LED, [x, y, 0.045]);
          }
        }
    }),
  );
}

/** The gangway's deck height under the origin: its top, just under the slab's face. */
export const DECK_TOP = -0.03;

/** The gangway's width. */
export const DECK_W = 2.3;

/**
 * The release gangway: a dark deck straight out of the gate, `out` long,
 * the violet line down its middle with one commit on it and a chevron
 * pointing out. The origin is on the slab's edge in front of the gate.
 */
export function gangway(out: number): SetPiece {
  return once(`gangway ${out}`, () =>
    looks([DECK_W, out], 1, (b) => {
      flat(b, DECK_W, 0.12, out, 0x2f3543, [0, DECK_TOP - 0.06, out / 2]);
      for (const s of [-1, 1]) {
        flat(b, 0.06, 0.06, out, 0x8791a3, [s * (DECK_W / 2 - 0.03), DECK_TOP + 0.01, out / 2]);
        for (const z of [0.9, 2.4])
          flat(b, 0.09, 2.4, 0.09, 0x2a303b, [s * (DECK_W / 2 - 0.12), DECK_TOP - 1.25, z]);
      }
      // The arm that holds the `main` board, off to the right.
      flat(b, MAIN_SIGN.w + 0.5, 0.07, 0.07, 0x8791a3, [
        DECK_W / 2 + (MAIN_SIGN.w + 0.5) / 2,
        DECK_TOP - 0.02,
        SIGN_AT.z - 0.09,
      ]);
      const y = DECK_TOP + 0.012;
      glowBox(b, 0.2, 0.012, out, MERGED, [0, y, out / 2]);
      const disc = (rad: number, color: number, lift: number) =>
        b.add(
          new THREE.CylinderGeometry(rad, rad, 0.014, 24),
          color,
          { at: [0, y + lift, 0.62] },
          'glow',
        );
      disc(0.27, MERGED, 0.004);
      disc(0.15, 0xffffff, 0.008);
      for (const s of [-1, 1]) {
        const g = new THREE.BoxGeometry(0.52, 0.014, 0.15);
        g.rotateY(s * (Math.PI / 4));
        b.add(g, MERGED, { at: [s * 0.16, y + 0.006, 1.32] }, 'glow');
      }
    }),
  );
}

/** Where the `main` board hangs: its middle, from the gangway's origin. */
export const SIGN_AT = { x: 2.6, z: 1.25 } as const;

export const MAIN_PX = { w: 0.066, h: 0.115 } as const;
/** The `main` sign's size. */
export const MAIN_SIGN = { w: 2.2, h: 1.12 } as const;

/** The board that says where the violet line goes: `main`, hanging beside the gangway, its top edge at the origin. */
export const mainSign = looks([MAIN_SIGN.w, 0.12], 1, (b) => {
  const { w, h } = MAIN_SIGN;
  b.box(w, h, 0.1, 0x2b2350, { at: [0, -h / 2, 0] }, 0.03);
  glowBox(b, w, 0.05, 0.02, MERGED, [0, -0.03, 0.055]);
  glowBox(b, w, 0.05, 0.02, MERGED, [0, -h + 0.03, 0.055]);
  // A branch running into a line: git's own icon.
  const x = -0.92;
  const dots: [number, number][] = [
    [x, -0.26],
    [x, -0.86],
    [x + 0.28, -0.42],
  ];
  flat(b, 0.05, 0.6, 0.02, 0xd8ccff, [x, -0.56, 0.055]);
  bar(b, [x + 0.28, -0.42, 0.055], [x, -0.7, 0.055], 0.05, 0xd8ccff);
  for (const [dx, dy] of dots) {
    const g = new THREE.CylinderGeometry(0.075, 0.075, 0.03, 14);
    g.rotateX(Math.PI / 2);
    g.scale(1, 1.4, 1);
    b.add(g, 0xe8e0ff, { at: [dx, dy, 0.06] }, 'glow');
  }
});

/** The word on the `main` sign, its letters lit (hot), its left foot at the origin. */
export const mainWord = looks([1.8, 0.05], 1, (b) => {
  mono('main', (u, v, w) => {
    glowBox(b, w * MAIN_PX.w, MAIN_PX.h, 0.02, 0xa896e0, [u * MAIN_PX.w, v * MAIN_PX.h, 0]);
  });
});

// ---- The campus ----

export const LANTERN = { w: 3.15, h: 1.4, d: 1.2, ridge: 0.55 } as const;

/** The lantern's light, from the lobby floor up to the eaves. */
const LANTERN_LIGHT = [0xffe9b8, 0xffd896, 0xf6bd6c, 0xe39a4a, 0xc9782f] as const;

/**
 * 5-1's Atrium from far off, a lantern in the dusk: a glass hall with a
 * pitched glass roof on thin fins, its gable to us, Prod's crown a dark
 * silhouette in the warm light, a low dark wing on each side. Its foot's
 * middle at the origin, facing +z. A `hot` piece: it blooms on medium and
 * high, and still glows on low.
 */
export const atriumLantern = looks([5, 2], 1, (b) => {
  const { w, h, d, ridge } = LANTERN;
  const FIN = 0x3a2a20;
  const warm = (c: number) => lit(c, 0.6);
  const roofAt = (x: number) => h + ridge * (1 - Math.abs(x) / (w / 2));
  glowBox(b, w, 0.04, d, lit(LANTERN_LIGHT[0], 0.56), [0, 0.03, 0]);
  const bands = LANTERN_LIGHT.length;
  LANTERN_LIGHT.forEach((c, k) => {
    const at = ((k + 0.5) * h) / bands;
    glowBox(b, w, h / bands, 0.04, warm(c), [0, at, -d / 2]);
    for (const s of [-1, 1]) glowBox(b, 0.04, h / bands, d, warm(c), [(s * w) / 2, at, 0]);
  });
  // The back gable, under the roof.
  const gable = new THREE.Shape();
  gable.moveTo(-w / 2, h);
  gable.lineTo(w / 2, h);
  gable.lineTo(0, h + ridge);
  gable.closePath();
  b.add(new THREE.ShapeGeometry(gable), warm(0xc9782f), { at: [0, 0, -d / 2] }, 'glow');
  // Prod, all grown up: a silhouette, warm where the lobby lights it from below.
  b.cylinder(0.06, 0.1, 0.8, 0x2c2018, { at: [0, 0.4, 0] }, 8);
  for (const [x, y, z, r] of [
    [0, 1.05, 0, 0.5],
    [0.44, 0.88, 0.05, 0.35],
    [-0.44, 0.9, 0, 0.37],
    [0.06, 1.38, -0.04, 0.34],
  ] as const) {
    b.sphere(r, 0x2f5a34, { at: [x, y, z] }, [1, 0.8, 1]);
    b.sphere(r * 0.9, 0x9a6a34, { at: [x, y - r * 0.18, z + r * 0.06] }, [1, 0.72, 1]);
  }
  // Thin fins up the front, rafters over the roof, the ridge and the eaves.
  const n = Math.round(w / 0.45);
  for (let k = 0; k <= n; k++) {
    const x = (k / n - 0.5) * w;
    const top = roofAt(x);
    flat(b, 0.03, top, 0.05, FIN, [x, top / 2, d / 2]);
    flat(b, 0.025, 0.04, d, FIN, [x, top, 0]);
  }
  for (const z of [-d / 2, d / 2])
    for (const s of [-1, 1]) bar(b, [(s * w) / 2, h, z], [0, h + ridge, z], 0.075, 0x2a2024, 5);
  flat(b, 0.07, 0.07, d + 0.1, 0x2a2024, [0, h + ridge, 0]);
  for (const s of [-1, 1]) flat(b, 0.07, 0.07, d + 0.1, 0x2a2024, [(s * w) / 2, h, 0]);
  // The sky on the roof's left slope.
  b.pane(Math.hypot(w / 2, ridge), 0.01, d, 0xcfe0ff, {
    at: [-w / 4, h + ridge / 2, 0],
    rot: [0, 0, Math.atan2(ridge, w / 2)],
  });
  // The old wings, dark, with a few windows still lit.
  for (const s of [-1, 1]) {
    const x = s * (w / 2 + 0.72);
    flat(b, 1.35, 0.9, d * 0.8, 0x3a3f4c, [x, 0.45, -0.1]);
    flat(b, 1.4, 0.06, d * 0.84, 0x2b303b, [x, 0.92, -0.1]);
    for (let k = 0; k < 4; k++)
      if (k !== (s > 0 ? 2 : 1))
        glowBox(b, 0.2, 0.3, 0.01, lit(0xd8935a), [x - 0.51 + k * 0.34, 0.5, d * 0.4 - 0.095]);
  }
});

/** The campus building behind the back end's tower: long and low, two rows of warm windows, some gone home. */
export const HALL = { w: 4, h: 1.4, d: 1.5 } as const;
export const campusHall = looks([HALL.w, HALL.d], 1, (b) => {
  const { w, h, d } = HALL;
  flat(b, w, h, d, 0x596070, [0, h / 2, -d / 2]);
  flat(b, w + 0.12, 0.09, d + 0.12, 0x787f90, [0, h + 0.04, -d / 2]);
  flat(b, w - 0.12, 0.02, d - 0.12, 0x474e5d, [0, h + 0.09, -d / 2]);
  flat(b, 0.8, 0.22, 0.5, 0x596070, [0.9, h + 0.2, -d * 0.6]);
  const cols = 8;
  const cw = (w - 0.2) / cols;
  for (let i = 0; i < cols; i++)
    for (let r = 0; r < 2; r++) {
      const at: V3 = [(i + 0.5) * cw - (w - 0.2) / 2, 0.38 + r * 0.62, 0.012];
      if (noise(i, r, 29) < 0.2) flat(b, cw - 0.12, 0.42, 0.02, 0x343b49, at);
      else glowBox(b, cw - 0.12, 0.42, 0.02, 0xffc98a, at);
    }
});

/** A bank of dark trees along x, `len` long: big soft crowns, a silhouette. */
export function treeLine(len: number, look: number): SetPiece {
  return once(`trees ${len} ${look}`, () =>
    looks([len, 1.4], 1, (b) => {
      const n = Math.max(2, Math.round(len / 0.75));
      for (let k = 0; k < n; k++) {
        const x = (k + 0.5) * (len / n) - len / 2;
        const r = 0.55 + noise(k, look, 3) * 0.35;
        const g = new THREE.IcosahedronGeometry(r, 1);
        g.scale(1, 1.15, 1);
        b.add(g, nth([0x26343a, 0x2d3d3e, 0x223036, 0x3c3f38], k + look), {
          at: [x, 0.6 + r * 0.7, (noise(k, look, 7) - 0.5) * 0.7],
        });
      }
    }),
  );
}

/** A golden evening tree: a trunk and three big faceted crowns, about 1.8 high; three looks. */
export const goldTree = looks([1.2, 1.2], 3, (b, v) => {
  const tones = nth(
    [
      [0xc98f3a, 0xdaa44a, 0xb07830],
      [0xb8703a, 0xc98648, 0x9a5c32],
      [0xd0a848, 0xddb95e, 0xb48c3a],
    ],
    v,
  );
  b.cylinder(0.05, 0.09, 1.0, 0x3c3230, { at: [0, 0.5, 0] }, 7);
  for (const [k, [x, y, z, r]] of (
    [
      [0, 1.25, 0, 0.58],
      [0.36, 1.05, 0.16, 0.38],
      [-0.34, 1.02, 0.1, 0.4],
      [0.06, 1.62, -0.06, 0.36],
    ] as const
  ).entries()) {
    const g = new THREE.IcosahedronGeometry(r, 0);
    g.scale(1, 0.9, 1);
    g.rotateY(k + v);
    b.add(g, nth(tones, k), { at: [x, y, z] });
  }
});

/** How high the path lamps' heads are. */
export const LAMP_H = 1.05;

/** A path lamp: a slim dark post and a round warm globe. */
export const pathLamp = looks([0.3, 0.3], 1, (b) => {
  b.cylinder(0.025, 0.035, LAMP_H, 0x2a2f3a, { at: [0, LAMP_H / 2, 0] }, 8);
  b.cylinder(0.1, 0.1, 0.03, 0x2a2f3a, { at: [0, LAMP_H + 0.13, 0] }, 12);
  b.led(0.1, 0xd8a060, { at: [0, LAMP_H + 0.05, 0] });
});

/** A tribe's flagpole on a bracket, `h` high. */
export function flagPole(h: number): SetPiece {
  return once(`pole ${h}`, () =>
    looks([0.2, 0.2], 1, (b) => {
      b.cylinder(0.028, 0.035, h, 0xaab4c0, { at: [0, h / 2, 0] }, 8);
      b.sphere(0.055, 0xe0b860, { at: [0, h + 0.03, 0] });
    }),
  );
}

export const FLAG = { w: 1.25, h: 0.95 } as const;

/** A tribe's flag, flying to +x from its pole at the origin, its top at 0: a white pointer on blue, `{}` on green. */
export function tribeFlag(tribe: 'fe' | 'be', dir: 1 | -1): SetPiece {
  return once(`flag ${tribe} ${dir}`, () =>
    looks([FLAG.w, 0.1], 1, (b) => {
      const color = tribe === 'fe' ? 0x4a90e0 : 0x3f9a58;
      const n = 8;
      const wave = (u: number) => Math.sin(u * Math.PI * 1.7) * 0.09;
      const sag = (u: number) => -u * u * 0.1;
      const cw = FLAG.w / n;
      for (let k = 0; k < n; k++) {
        const u = (k + 0.5) / n;
        flat(
          b,
          cw + 0.015,
          FLAG.h,
          0.025,
          tint(color, Math.cos(u * Math.PI * 1.7) * 0.12),
          [dir * u * FLAG.w, -FLAG.h / 2 + sag(u), wave(u)],
          [0, -dir * Math.cos(u * Math.PI * 1.7) * 0.35, 0],
        );
      }
      const art =
        tribe === 'fe'
          ? ['#....', '##...', '###..', '####.', '#####', '###..', '#.#..', '..##.']
          : ['.##.##.', '.#...#.', '.#...#.', '#.....#', '.#...#.', '.#...#.', '.##.##.'];
      const cols = art[0]?.length ?? 0;
      const px = tribe === 'fe' ? 0.085 : 0.092;
      art.forEach((row, r) => {
        for (let c = 0; c < cols; c++) {
          if (row[c] !== '#') continue;
          const x = FLAG.w / 2 + (c + 0.5 - cols / 2) * px;
          const u = x / FLAG.w;
          flat(b, px, px * 1.12, 0.02, 0xf4f7fa, [
            dir > 0 ? x : x - FLAG.w,
            -FLAG.h / 2 + sag(u) - (r + 0.5 - art.length / 2) * px * 1.12,
            wave(dir > 0 ? u : 1 - u) + 0.045,
          ]);
        }
      });
    }),
  );
}

// ---- Little people in hoodies ----

const SKIN = [0xc8a084, 0x8a6048, 0xe0bca0, 0x6a4a3a] as const;
const HAIR = [0x3a2c28, 0x5a4030, 0x8a6a48, 0x24242a] as const;

/**
 * A small person in a hoodie, feet at (x, y, z), about 0.72 high: hood down
 * their back, jeans. `push` puts both arms out in front; `yaw` turns them.
 */
function hoodie(
  b: ModelBuilder,
  x: number,
  y: number,
  z: number,
  color: number,
  look: number,
  opts: { yaw?: number; push?: boolean } = {},
): void {
  const yaw = opts.yaw ?? 0;
  const at = (dx: number, dy: number, dz: number): V3 => [
    x + dx * Math.cos(yaw) + dz * Math.sin(yaw),
    y + dy,
    z - dx * Math.sin(yaw) + dz * Math.cos(yaw),
  ];
  const lean = opts.push ? 0.07 : 0;
  for (const s of [-1, 1]) {
    bar(
      b,
      at(s * 0.055, 0.02, opts.push ? -0.05 : s * 0.04),
      at(s * 0.05, 0.27, 0),
      0.085,
      0x2f3848,
    );
    if (opts.push) bar(b, at(s * 0.12, 0.46, lean), at(s * 0.1, 0.46, 0.3), 0.07, color);
    else bar(b, at(s * 0.14, 0.46, 0), at(s * 0.16, 0.26, 0.06), 0.07, color);
  }
  b.capsule(0.115, 0.14, color, { at: at(0, 0.4, lean / 2) });
  b.sphere(0.1, tint(color, -0.15), { at: at(0, 0.53, -0.06 + lean) }, [1.1, 0.7, 1]);
  b.sphere(0.115, nth(SKIN, look), { at: at(0, 0.65, lean) });
  b.sphere(0.122, nth(HAIR, look), { at: at(0, 0.685, lean - 0.02) }, [1, 0.85, 1]);
}

/** Someone from the front end (0–3, blue) or the back end (4–7, green) on their way home. */
export const tribePerson = looks([0.3, 0.3], 8, (b, v) => {
  hoodie(b, 0, 0, 0, v < 4 ? TRIBE.fe : TRIBE.be, v);
});
