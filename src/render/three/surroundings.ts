import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { LevelMap } from '../../sim/level';
import { levelSalt, tileHash } from '../mapShape';
import { type Vec3, gridToWorld } from '../projection';
import { type Character, applyPose, createExtra } from './Characters';
import { type KitMaterials, type Model, kitMaterials } from './kit';
import { SLAB_DEPTH } from './layout';
import { matte } from './look';
import { type Pose, type PoseInput, playerPose, strideHz } from './pose';
import { SCENES } from './scenes';
import { groundModel } from './scenes/ground';
import { type AliveKind, SCENE_PERSON_SCALE, type Scene, type ScenePose } from './scenes/types';
import { SETTINGS, type SeatPose, type SetPiece } from './setDressing';

/**
 * The world around a level (phase 15): the ground, rows of the chapter's
 * props down the sides and along the back, people at desks and chatting,
 * and a few walking past. Pure decoration: nothing here is in the sim, and
 * nothing stands on the level's floor.
 */

/** The ground outside sits at the foot of the level's slab. */
export const GROUND_Y = -SLAB_DEPTH - 0.013;
const GROUND_SIZE = 90;
/** Space between the slab and the near row, and between the slab and the far row. */
const NEAR_GAP = 0.9;
/** Far enough out for the deepest near-row prop (2 tiles) and a 1-tile lane for walkers. */
const FAR_GAP = NEAR_GAP + 2 + 1;
/** Space between props in a row: varies from prop to prop, so rows don't read as a grid. */
const ROW_GAP_MIN = 0.35;
const ROW_GAP_MAX = 1.2;
/** Loose props turn up to this much either way from facing the office. */
const YAW_JITTER = 0.2;
/** Small loose props (one tile, nobody at them) turn further: a bin, a plant, a bike. */
const SMALL_YAW_JITTER = 0.6;
/**
 * Per-prop variation (phase 20), so two of the same prop rarely look alike:
 * brightness, a warm or cool cast, height and (never past its footprint)
 * width. Props people use keep their size, so the people still fit.
 */
export const PROP_VARIATION = {
  brightness: [0.86, 1.04],
  warmth: 0.07,
  height: [0.88, 1.12],
  width: [0.9, 1],
} as const;
/** A row never repeats any of its last this many pieces (fewer when it has fewer pieces). */
const AVOID_RECENT = 2;
/** How far the rows run past the level, in tiles. */
const RUN_OVER = 3;
const WALK_SPEED = 0.9;
/** Most background people in a level: enough for life, few enough to never crowd the players. */
const MAX_EXTRAS = 14;

export type Row = 'near' | 'far';

/** One prop placed in the world: where its center goes, how it's turned, and in which row. */
export interface Placement {
  piece: SetPiece;
  /** Which of the piece's looks (0 to its `variants` − 1). */
  variant: number;
  at: Vec3;
  yaw: number;
  /** Size along the prop's own x, y and z. */
  scale: [number, number, number];
  /** Multiplies its colors: red, green, blue. */
  tint: [number, number, number];
  row: Row;
  side: 'left' | 'right' | 'back' | 'front';
}

/** A background person and what they do. */
interface Extra {
  character: Character;
  pose: SeatPose | ScenePose | 'walking';
  phase: number;
  /** Walkers pace back and forth along x between these, at `z`. */
  walk?: { from: number; to: number; z: number };
  /** A scene person who shuffles back and forth round here (`paceOffset`). */
  pace?: Vec3;
}

/** `tileHash` stirred, so its low bits don't cycle (a plain `% 4` of it does). */
function mixed(i: number, salt: number): number {
  let h = tileHash(i, salt);
  h ^= h >>> 16;
  h = Math.imul(h, 0x45d9f3b);
  h ^= h >>> 16;
  return h >>> 0;
}

/** A number from 0 to 1 for slot `i` of row `salt`. */
function unit(i: number, salt: number): number {
  return (mixed(i * 31 + 7, salt) % 1000) / 1000;
}

/** Nobody stands at it: it may turn and resize freely. */
function loose(piece: SetPiece): boolean {
  return !piece.seats || piece.seats.length === 0;
}

function small(piece: SetPiece): boolean {
  return piece.size[0] === 1 && piece.size[1] === 1;
}

/**
 * Where a chapter's props go around a `width` × `height` level: a near and
 * a far row down each side (facing the office, from the back edge forward)
 * and along the back (running out past both sides, so the corners are
 * covered without the rows crossing). Spacing and turn vary per prop, the
 * same piece never stands twice in a row, and each rare piece (the car, the
 * cat) shows once, at the start of a far row. Pure and deterministic; no
 * two props overlap and nothing lands on the slab.
 */
export function placeSetPieces(
  setting: string,
  width: number,
  height: number,
  level = 0,
): Placement[] {
  const s = SETTINGS[setting];
  if (!s) return [];
  const out: Placement[] = [];
  const left = -0.5;
  const right = width - 0.5;
  const back = -0.5;
  // Each level its own outside: the rare pieces in another order, every row from its own seed.
  const turn = s.rare.length > 0 ? level % s.rare.length : 0;
  const rare = [...s.rare.slice(turn), ...s.rare.slice(0, turn)];
  /** A row's seed: apart from every other row's (and their jitter's +1 to +5) and from other levels'. */
  const seed = (row: number) => (Math.imul(level % 100003, 1024) + row * 8) >>> 0;
  /**
   * The pieces of a row in order, dealt from a shuffled bag: every piece
   * once (in an order hashed from the row's seed) before any comes again,
   * never one of the last two again (at the bag's edge the next bag's first
   * steps in), and a piece that comes back comes in its next look. Side far
   * rows (in view from the back edge forward) take the rare pieces at slots
   * 0 and 2.
   */
  const pick = (row: readonly SetPiece[], takesRare: boolean, salt: number) => {
    const recent: SetPiece[] = [];
    const uses = new Map<SetPiece, number>();
    const avoid = Math.min(AVOID_RECENT, row.length - 1);
    const bag: SetPiece[] = [];
    let deals = 0;
    /** Adds the row's pieces to the bag in a freshly hashed order (Fisher-Yates). */
    const refill = () => {
      const fresh = [...row];
      for (let k = fresh.length - 1; k > 0; k--) {
        const j = mixed(deals * 97 + k, salt) % (k + 1);
        [fresh[k], fresh[j]] = [fresh[j] as SetPiece, fresh[k] as SetPiece];
      }
      deals++;
      bag.push(...fresh);
    };
    let i = 0;
    return (): { piece: SetPiece; variant: number } | null => {
      const slot = i++;
      let piece: SetPiece | undefined;
      if (takesRare && (slot === 0 || slot === 2) && rare.length > 0) piece = rare.shift();
      else {
        const blocked = recent.slice(recent.length - avoid);
        let at = bag.findIndex((p) => !blocked.includes(p));
        if (at < 0) {
          refill();
          at = bag.findIndex((p) => !blocked.includes(p));
        }
        piece = bag.splice(Math.max(0, at), 1)[0];
      }
      if (!piece) return null;
      if (avoid > 0) recent.push(piece);
      const n = uses.get(piece) ?? 0;
      uses.set(piece, n + 1);
      const variants = piece.variants ?? 1;
      const start = mixed(row.indexOf(piece) + 101, salt);
      return { piece, variant: (start + n) % variants };
    };
  };
  const jitter = (i: number, salt: number, piece: SetPiece) =>
    (unit(i, salt + 1) * 2 - 1) * (loose(piece) && small(piece) ? SMALL_YAW_JITTER : YAW_JITTER);
  const vary = (i: number, salt: number, piece: SetPiece) => {
    const v = PROP_VARIATION;
    const lerp = ([a, b]: readonly [number, number], t: number) => a + (b - a) * t;
    const bright = lerp(v.brightness, unit(i, salt + 2));
    const warm = (unit(i, salt + 3) * 2 - 1) * v.warmth;
    const tint: [number, number, number] = [bright * (1 + warm), bright, bright * (1 - warm)];
    if (!loose(piece)) return { tint, scale: [1, 1, 1] as [number, number, number] };
    const width = lerp(v.width, unit(i, salt + 4));
    const height = lerp(v.height, unit(i, salt + 5));
    return { tint, scale: [width, height, width] as [number, number, number] };
  };
  // Down the sides, from the back edge forward: the prop's front (+z) turns toward the office.
  const side = (row: readonly SetPiece[], kind: Row, dir: -1 | 1, salt: number) => {
    if (row.length === 0) return;
    const next = pick(row, kind === 'far', salt);
    const gap = kind === 'near' ? NEAR_GAP : FAR_GAP;
    let z = back;
    for (let i = 0; z < height + RUN_OVER; i++) {
      const picked = next();
      if (!picked) break;
      const { piece, variant } = picked;
      const [sx, sz] = piece.size;
      // Turned a quarter, the prop's depth (sz) runs across x and its width along z.
      const x = dir < 0 ? left - gap - sz / 2 : right + gap + sz / 2;
      const yaw = (dir * -Math.PI) / 2 + jitter(i, salt, piece);
      const at = gridToWorld(x, z + sx / 2, GROUND_Y);
      out.push({
        piece,
        variant,
        at,
        yaw,
        ...vary(i, salt, piece),
        row: kind,
        side: dir < 0 ? 'left' : 'right',
      });
      z += sx + ROW_GAP_MIN + unit(i, salt) * (ROW_GAP_MAX - ROW_GAP_MIN);
    }
  };
  // Along the back, out past the sides' rows of the same kind (and no further: off screen).
  const along = (row: readonly SetPiece[], kind: Row, salt: number) => {
    if (row.length === 0) return;
    const next = pick(row, false, salt);
    const gap = kind === 'near' ? NEAR_GAP : FAR_GAP;
    const reach = gap + 2 + 1;
    let x = left - reach;
    for (let i = 0; x < right + reach; i++) {
      const picked = next();
      if (!picked) break;
      const { piece, variant } = picked;
      const [sx, sz] = piece.size;
      const at = gridToWorld(x + sx / 2, back - gap - sz / 2, GROUND_Y);
      out.push({
        piece,
        variant,
        at,
        yaw: jitter(i, salt, piece),
        ...vary(i, salt, piece),
        row: kind,
        side: 'back',
      });
      x += sx + ROW_GAP_MIN + unit(i, salt) * (ROW_GAP_MAX - ROW_GAP_MIN);
    }
  };
  side(s.far, 'far', -1, seed(37));
  side(s.far, 'far', 1, seed(41));
  along(s.far, 'far', seed(67));
  along(s.near, 'near', seed(53));
  side(s.near, 'near', -1, seed(11));
  side(s.near, 'near', 1, seed(23));
  return out;
}

/**
 * The surroundings for a level, as one group, and `update` to move the
 * people in them. The props merge into a few meshes.
 */
export class Surroundings {
  readonly root = new THREE.Group();
  private readonly extras: Extra[] = [];
  /** The scene's few living props (a dog, a cat, a hose's spray), moved in `update`. */
  private readonly alive: Alive[] = [];
  private readonly geometries: THREE.BufferGeometry[] = [];
  /** The level's own number, so its people and props differ from the next level's. */
  private level = 0;

  /**
   * The surroundings' own materials: the kit's, a third darker, and screens
   * that glow softly instead of blooming, so nothing out here outshines the office.
   */
  private readonly materials: KitMaterials = dimmedMaterials();
  /**
   * The glow of `hot` pieces (a lit sign's letters, an aviation light): the
   * kit's own glow, full color and boosted by the stage so it blooms on
   * medium and high (plain on low). Made on first use.
   */
  private hotGlow: THREE.MeshBasicMaterial | null = null;
  /** A hand-built scene's ground: vertex colors, rougher than the props. */
  private groundMaterial: THREE.Material | null = null;

  /** `scene` is a hand-built world's name in `SCENES`, or the world itself (the story's film set). */
  constructor(map: LevelMap, setting: string | undefined, scene?: string | Scene) {
    const built = typeof scene === 'string' ? SCENES[scene]?.(map) : scene;
    if (built) {
      this.buildScene(map, built);
      return;
    }
    const s = setting === undefined ? undefined : SETTINGS[setting];
    if (!s) return;
    const { width, height } = map;
    const cx = (width - 1) / 2;
    const cz = (height - 1) / 2;

    // The ground all round the level, and in its void tiles (outside spots within its outline).
    // Never under the level itself: gaps drop deeper than the ground.
    const groundMaterial = matte(s.ground, 0.95);
    const strip = (x0: number, x1: number, z0: number, z1: number) => {
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2),
        groundMaterial,
      );
      put(mesh, gridToWorld((x0 + x1) / 2, (z0 + z1) / 2, GROUND_Y));
      mesh.receiveShadow = true;
      this.root.add(mesh);
    };
    const far = GROUND_SIZE / 2;
    const [l, r, b, f] = [-0.5, width - 0.5, -0.5, height - 0.5];
    strip(cx - far, l, cz - far, cz + far);
    strip(r, cx + far, cz - far, cz + far);
    strip(l, r, cz - far, b);
    strip(l, r, f, cz + far);
    const voids = map.tiles.flatMap((t, i) => (t === 'void' ? [i] : []));
    if (voids.length > 0) {
      const tiles = new THREE.InstancedMesh(
        new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
        groundMaterial,
        voids.length,
      );
      const m = new THREE.Matrix4();
      voids.forEach((i, k) => {
        const at = gridToWorld(i % width, Math.floor(i / width), GROUND_Y);
        tiles.setMatrixAt(k, m.makeTranslation(at.x, at.y, at.z));
      });
      tiles.receiveShadow = true;
      this.root.add(tiles);
    }
    if (s.path !== null) {
      // A driveway or aisle down the left, under the far row.
      const path = new THREE.Mesh(
        new THREE.PlaneGeometry(2.6, height + 2 * RUN_OVER + 6).rotateX(-Math.PI / 2),
        matte(s.path, 0.9),
      );
      put(path, gridToWorld(-0.5 - FAR_GAP - 2 - 1.3, cz, GROUND_Y + 0.004));
      path.receiveShadow = true;
      this.root.add(path);
    }

    this.level = levelSalt(map);
    const placements = placeSetPieces(setting ?? '', width, height, this.level);
    this.addProps(placements);
    let n = 0;
    // People only in the near rows (further out they'd only be clutter), and not too many.
    for (const p of placements) {
      // Not along the back either: heads would bob over the back wall, by the stations.
      if (p.row !== 'near' || p.side === 'back') continue;
      for (const seat of p.piece.seats ?? []) {
        if (n >= MAX_EXTRAS - s.walkers) break;
        const cos = Math.cos(p.yaw);
        const sin = Math.sin(p.yaw);
        const [sx, sz] = seat.at;
        const at = {
          x: p.at.x + sx * cos + sz * sin,
          y: GROUND_Y,
          z: p.at.z - sx * sin + sz * cos,
        };
        this.addExtra(n++, at, p.yaw + seat.yaw, seat.pose);
      }
    }
    // Walkers pace the lane between the back rows, out past the sides.
    for (let i = 0; i < s.walkers; i++) {
      const z = -0.5 - NEAR_GAP - 2 - 0.5 - (i % 2) * 0.3;
      const lane = { from: -0.5 - FAR_GAP, to: width - 0.5 + FAR_GAP, z };
      this.addExtra(n++, gridToWorld(lane.from, z, GROUND_Y), Math.PI / 2, 'walking', lane);
    }
  }

  /** Moves the background people; `animate` false (low quality) leaves them still. */
  update(timeMs: number, animate: boolean): void {
    if (!animate) return;
    for (const extra of this.extras) {
      const { character } = extra;
      const t = timeMs / 1000 + extra.phase * 10;
      if (extra.pace) {
        const at = extra.pace;
        put(character.root, { x: at.x + paceOffset(at.z, timeMs / 1000), y: at.y, z: at.z });
      } else if (extra.pose === 'walking' && extra.walk) {
        const { from, to, z } = extra.walk;
        const span = to - from;
        const cycle = (t * WALK_SPEED) % (span * 2);
        const forward = cycle < span;
        const x = forward ? from + cycle : to - (cycle - span);
        put(character.root, gridToWorld(x, z, GROUND_Y));
        character.root.rotation.y = forward ? Math.PI / 2 : -Math.PI / 2;
      }
      applyPose(character, poseFor(extra, timeMs));
    }
    const t = timeMs / 1000;
    const watering = this.extras.find((e) => e.pose === 'watering');
    for (const a of this.alive) moveAlive(a, t, watering?.phase ?? 0);
  }

  destroy(): void {
    for (const g of this.geometries) g.dispose();
    this.groundMaterial?.dispose();
    const { body, glow, glass, character } = this.materials;
    for (const m of [body, glow, glass, character]) m.dispose();
    this.hotGlow?.dispose();
    for (const extra of this.extras) for (const g of extra.character.geometries) g.dispose();
  }

  /**
   * A level's hand-built world (`scenes/`, looked up in `SCENES`) in place
   * of the chapter's rows: its horizon color out to the horizon, its ground
   * surfaces merged into one mesh, its props merged like the rows' (living
   * ones each their own mesh), and its people.
   */
  private buildScene(map: LevelMap, scene: Scene): void {
    this.level = levelSalt(map);
    const material = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.95,
      metalness: 0,
    });
    material.color.setScalar(GROUND_DIM);
    this.groundMaterial = material;
    // The horizon, one big plane under it all; the level's slab stands on it.
    const horizon = new THREE.PlaneGeometry(GROUND_SIZE, GROUND_SIZE).rotateX(-Math.PI / 2);
    horizon.setAttribute(
      'color',
      new THREE.Float32BufferAttribute(
        Array.from({ length: horizon.getAttribute('position').count }, () =>
          new THREE.Color(scene.horizon).toArray(),
        ).flat(),
        3,
      ),
    );
    this.geometries.push(horizon);
    const plane = new THREE.Mesh(horizon, material);
    put(
      plane,
      gridToWorld(
        (map.width - 1) / 2,
        (map.height - 1) / 2,
        GROUND_Y + (scene.horizonY ?? 0) - 0.002,
      ),
    );
    plane.receiveShadow = true;
    this.root.add(plane);
    const { body } = groundModel(scene);
    body.translate(0, GROUND_Y, 0);
    this.geometries.push(body);
    const surfaces = new THREE.Mesh(body, material);
    surfaces.receiveShadow = true;
    this.root.add(surfaces);
    this.addProps(
      scene.pieces
        .filter((p) => p.alive === undefined)
        .map((p) => ({ ...p, side: 'front' as const })),
    );
    for (const p of scene.pieces) if (p.alive) this.addAlive(p, p.alive, p.hot === true);
    scene.people.forEach((p, i) => {
      // Smaller and greyer than the players, so they read as the neighbourhood, not a fifth player.
      const extra = this.addExtra(i, p.at, p.yaw, p.pose);
      if (p.pace) extra.pace = { ...p.at };
      const { character } = extra;
      character.root.scale.setScalar(SCENE_PERSON_SCALE);
      for (const g of character.geometries) desaturate(g, p.grey ?? SCENE_PERSON_GREY);
    });
  }

  /** The hot glow material, made on first use. */
  private hot(): THREE.MeshBasicMaterial {
    this.hotGlow ??= kitMaterials().glow;
    return this.hotGlow;
  }

  /**
   * A living prop as its own mesh, so `update` can move it as `kind` says.
   * A `hot` one keeps its glow parts, as a child that moves (and blinks) with it.
   */
  private addAlive(p: Omit<Placement, 'side'>, kind: AliveKind, hot = false): void {
    const model = p.piece.model(p.variant);
    model.glass?.dispose();
    const body = model.body;
    tintColors(body, p.tint);
    this.geometries.push(body);
    const mesh = new THREE.Mesh(body, this.materials.body);
    const glow = model.glow;
    if (hot && glow?.getAttribute('position')) {
      tintColors(glow, p.tint);
      this.geometries.push(glow);
      mesh.add(new THREE.Mesh(glow, this.hot()));
    } else glow?.dispose();
    put(mesh, p.at);
    mesh.rotation.y = p.yaw;
    mesh.scale.set(...p.scale);
    mesh.castShadow = p.row === 'near';
    mesh.receiveShadow = true;
    this.root.add(mesh);
    // Tilts (a sway, a peck) turn about the prop's own axes, after its yaw.
    if (!OLD_KINDS.has(kind)) mesh.rotation.order = 'YXZ';
    this.alive.push({ mesh, kind, yaw: p.yaw, scale: p.scale, x: p.at.x, y: p.at.y });
  }

  private addProps(placements: readonly (Placement & { hot?: boolean })[]): void {
    // Every prop is static: all of them merge into one mesh per layer (and per
    // row for the matte layer, as far props cast no shadow: they're outside
    // the sun's shadow map anyway, and it'd cut off with a hard line). Each
    // copy is turned, sized and tinted on its own, for a handful of draw calls.
    const models = new Map<string, Model>();
    const lists = { near: [], far: [], glow: [], hot: [], glass: [] } as Record<
      'near' | 'far' | 'glow' | 'hot' | 'glass',
      THREE.BufferGeometry[]
    >;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const ids = new Map<SetPiece, number>();
    for (const p of placements) {
      const id = ids.get(p.piece) ?? ids.size;
      ids.set(p.piece, id);
      const key = `${id}:${p.variant}`;
      let model = models.get(key);
      if (!model) {
        model = p.piece.model(p.variant);
        models.set(key, model);
      }
      q.setFromAxisAngle(up, p.yaw);
      m.compose(new THREE.Vector3(p.at.x, p.at.y, p.at.z), q, new THREE.Vector3(...p.scale));
      const layers: [THREE.BufferGeometry | null, THREE.BufferGeometry[]][] = [
        [model.body, lists[p.row]],
        [model.glow, p.hot === true ? lists.hot : lists.glow],
        [model.glass, lists.glass],
      ];
      for (const [geometry, list] of layers) {
        if (!geometry?.getAttribute('position')) continue;
        const copy = geometry.clone().applyMatrix4(m);
        tintColors(copy, p.tint);
        list.push(copy);
      }
    }
    for (const model of models.values())
      for (const g of [model.body, model.glow, model.glass]) g?.dispose();
    const add = (
      list: THREE.BufferGeometry[],
      material: THREE.Material,
      cast: boolean,
      lit: boolean,
    ) => {
      if (list.length === 0) return;
      const merged = mergeGeometries(list, false) as THREE.BufferGeometry | null;
      for (const g of list) g.dispose();
      // Null when the pieces' attributes don't match: leave the layer out rather than crash.
      if (!merged) return;
      this.geometries.push(merged);
      const mesh = new THREE.Mesh(merged, material);
      mesh.castShadow = cast;
      mesh.receiveShadow = lit;
      this.root.add(mesh);
    };
    add(lists.near, this.materials.body, true, true);
    add(lists.far, this.materials.body, false, true);
    add(lists.glow, this.materials.glow, false, false);
    if (lists.hot.length > 0) add(lists.hot, this.hot(), false, false);
    add(lists.glass, this.materials.glass, false, false);
  }

  private addExtra(
    n: number,
    at: Vec3,
    yaw: number,
    pose: Extra['pose'],
    walk?: Extra['walk'],
  ): Extra {
    const character = createExtra(n * 7 + 3 + (this.level % 61), this.materials);
    put(character.root, at);
    character.root.rotation.y = yaw;
    // Hands are too small to matter in a shadow out here.
    character.leftHand.castShadow = false;
    character.rightHand.castShadow = false;
    this.root.add(character.root);
    const extra: Extra = { character, pose, phase: (n * 0.61) % 1, ...(walk ? { walk } : {}) };
    this.extras.push(extra);
    applyPose(character, poseFor(extra, 0));
    return extra;
  }
}

const STILL: PoseInput = {
  speed: 0,
  fullSpeed: 1,
  carrying: false,
  working: false,
  dashing: false,
  windUp: 0,
  shovedMs: null,
  phase: 0,
  stride: 0,
};

interface Alive {
  mesh: THREE.Mesh;
  kind: AliveKind;
  yaw: number;
  scale: [number, number, number];
  /** Where it stands, so a `bob` floats round it and a `pace` shuffles round it. */
  x: number;
  y: number;
}

/** How far a `pace` goes each way, and how long one there-and-back takes (seconds). */
export const PACE = { reach: 0.12, period: 6.5 } as const;

/**
 * How far along x a pacing prop or person at world `z` is from where it
 * stands at time `t` (seconds): a slow back and forth with a pause at each
 * end, the same for everything on that z, so a man and the trolley he
 * pushes (or two men and what they carry between them) move together.
 */
export function paceOffset(z: number, t: number): number {
  const k = Math.sin(((t / PACE.period) * 2 + ((z * 0.37) % 1)) * Math.PI);
  // Eased toward the ends, so it lingers there like someone shuffling a load.
  return PACE.reach * Math.sign(k) * Math.abs(k) ** 0.6;
}

/** The garage's kinds, which only ever turn about y (kept exactly as they were). */
const OLD_KINDS: ReadonlySet<AliveKind> = new Set(['breathe', 'purr', 'spray']);

/** Moves living prop `a` to time `t` (seconds); `phase` is the waterer's, so the spray follows their hand. */
function moveAlive(a: Alive, t: number, phase: number): void {
  const [sx, sy, sz] = a.scale;
  if (!OLD_KINDS.has(a.kind)) {
    moveLiving(a, t);
    return;
  }
  if (a.kind === 'spray') {
    // The watering pose sways the nozzle at this rate (see `poseFor`); the arc flickers a little.
    const sway = Math.sin((t + phase * 5) * 0.8);
    a.mesh.rotation.y = a.yaw + sway * 0.2;
    a.mesh.scale.set(sx, sy * (1 + Math.sin(t * 9) * 0.03), sz * (1 + Math.sin(t * 6.3) * 0.06));
    return;
  }
  // Asleep in the sun: a slow breath, and now and then a twitch.
  const rate = a.kind === 'purr' ? 1.6 : 2.2;
  const breath = Math.sin(t * rate) * (a.kind === 'purr' ? 0.04 : 0.05);
  const twitch = Math.max(0, Math.sin(t * 0.7) - 0.96) * 2;
  a.mesh.scale.set(sx * (1 + breath * 0.4), sy * (1 + breath), sz);
  a.mesh.rotation.y = a.yaw + Math.sin(t * 20) * twitch * 0.15;
}

/**
 * The generic living kinds (see `AliveKind`): each prop gets its own phase
 * from where it stands, so two of a kind never move in step.
 */
function moveLiving(a: Alive, t: number): void {
  const [sx, sy, sz] = a.scale;
  const p = a.mesh.position;
  const own = (p.x * 1.7 + p.z * 2.3) % 7;
  const m = a.mesh;
  switch (a.kind) {
    case 'sway': {
      // About 2° each way, slow, with a second gust over it.
      const k = t + own;
      m.rotation.set(
        Math.sin(k * 1.1) * 0.02 + Math.sin(k * 2.9) * 0.008,
        a.yaw,
        Math.sin(k * 0.8 + 1) * 0.035,
      );
      return;
    }
    case 'blink':
      // 1 Hz, half on.
      m.visible = (t + own) % 1 < 0.5;
      return;
    case 'peck': {
      // Head down twice in quick succession every couple of seconds, a small turn between.
      const k = (t + own) % 2.4;
      const dip = k < 0.5 ? Math.sin((k / 0.5) * Math.PI * 2) ** 2 : 0;
      m.rotation.set(dip * 0.55, a.yaw + Math.sin(Math.floor((t + own) / 2.4) * 2.1) * 0.5, 0);
      return;
    }
    case 'wisp': {
      // A slow rise and swell, twisting, leaning with the breeze.
      const k = (t * 0.5 + own) % 1;
      m.scale.set(sx * (0.8 + k * 0.5), sy * (0.75 + k * 0.45), sz * (0.8 + k * 0.5));
      m.rotation.set(Math.sin(t * 0.7 + own) * 0.12, a.yaw + t * 0.6, Math.sin(t * 0.9) * 0.1);
      return;
    }
    case 'bob':
      m.position.y = a.y + Math.sin((t + own) * 1.6) * 0.012;
      m.rotation.y = a.yaw + Math.sin((t + own) * 0.3) * 0.15;
      return;
    case 'spin':
      // About two turns a second, each fan from its own angle.
      m.rotation.y = a.yaw + (t * 2 + own) * Math.PI * 2;
      return;
    case 'pace':
      m.position.x = a.x + paceOffset(p.z, t);
      return;
  }
}

/** What a background person is doing now. */
function poseFor(extra: Extra, timeMs: number): Pose {
  const speed = extra.pose === 'walking' ? WALK_SPEED : 0;
  const input: PoseInput = {
    ...STILL,
    phase: extra.phase,
    working: extra.pose === 'typing',
    carrying: extra.pose === 'carrying',
    speed,
    // They never change speed, so time times the step rate is the walk cycle.
    stride: (timeMs / 1000 + extra.phase) * Math.PI * 2 * strideHz(speed, STILL.fullSpeed),
  };
  const pose = playerPose(input, timeMs);
  if (extra.pose === 'chatting') {
    // Talking with their hands, nodding along.
    const t = timeMs / 1000 + extra.phase * 7;
    pose.nod = Math.sin(t * 2.3) * 0.12;
    pose.rightHand = { x: 0.36, y: 0.6 + Math.max(0, Math.sin(t * 3.1)) * 0.15, z: 0.25 };
  }
  if (extra.pose === 'watering') {
    // The hose nozzle held out in front, swaying slowly over the flowers.
    const t = timeMs / 1000 + extra.phase * 5;
    pose.rightHand = { x: 0.12 + Math.sin(t * 0.8) * 0.08, y: 0.62, z: 0.36 };
    pose.leftHand = { x: -0.1, y: 0.5, z: 0.28 };
  }
  if (extra.pose === 'mowing') {
    // Leaning into the mower's handle, both hands on the bar, plodding along.
    const t = timeMs / 1000 + extra.phase * 3;
    pose.lean = 0.16;
    pose.bob = Math.abs(Math.sin(t * 3)) * 0.02;
    pose.leftHand = { ...MOWER_GRIP, x: -MOWER_GRIP.x };
    pose.rightHand = { ...MOWER_GRIP };
  }
  if (extra.pose === 'phoning') {
    // Phone to the ear, the other hand on the hip, shifting from foot to foot.
    const t = timeMs / 1000 + extra.phase * 9;
    pose.roll = Math.sin(t * 1.3) * 0.06;
    pose.nod = Math.sin(t * 0.9) * 0.08;
    pose.rightHand = { x: 0.24, y: 0.8, z: 0.06 };
    pose.leftHand = { x: -0.36, y: 0.42, z: -0.02 };
  }
  if (extra.pose === 'carrying') {
    // Something held in both hands at chest height (the scene puts the prop there), a slow bob.
    const t = timeMs / 1000 + extra.phase * 4;
    pose.bob = Math.abs(Math.sin(t * 2.2)) * 0.012;
    // Hands stay on the (still) prop while the body bobs.
    pose.leftHand = { ...pose.leftHand, y: pose.leftHand.y - pose.bob };
    pose.rightHand = { ...pose.rightHand, y: pose.rightHand.y - pose.bob };
  }
  if (extra.pose === 'sipping') {
    // A cup held in front, raised to the mouth for a sip now and then.
    const t = timeMs / 1000 + extra.phase * 11;
    const sip = Math.max(0, Math.sin(t * 0.9) - 0.75) * 4;
    pose.rightHand = { x: 0.3 - sip * 0.2, y: 0.55 + sip * 0.22, z: 0.22 + sip * 0.04 };
    pose.lean = -sip * 0.06;
  }
  if (extra.pose === 'smoking') {
    // The cigarette held low, raised to the mouth every four seconds; the other hand in a pocket.
    const t = timeMs / 1000 + extra.phase * 13;
    const drag = Math.max(0, Math.sin(t * Math.PI * 0.5) - 0.6) * 2.5;
    pose.rightHand = { x: 0.3 - drag * 0.16, y: 0.48 + drag * 0.3, z: 0.14 + drag * 0.08 };
    pose.leftHand = { x: -0.3, y: 0.4, z: 0.02 };
    pose.nod = -drag * 0.08;
  }
  return pose;
}

/**
 * Where hands hold the mower's handle bar, in the (scaled) person's space: the
 * bar's height and reach over the person's scale (`MOWER_HANDLE`, `MOWER_REACH`).
 */
const MOWER_GRIP = { x: 0.19, y: 0.6 / SCENE_PERSON_SCALE, z: 0.27 / SCENE_PERSON_SCALE } as const;
/** How far scene people's colors fade toward grey. */
const SCENE_PERSON_GREY = 0.3;

/** Fades `g`'s vertex colors `amount` of the way to their grey. */
function desaturate(g: THREE.BufferGeometry, amount: number): void {
  const colors = g.getAttribute('color');
  for (let i = 0; i < colors.count; i++) {
    const r = colors.getX(i);
    const gr = colors.getY(i);
    const b = colors.getZ(i);
    const l = r * 0.3 + gr * 0.59 + b * 0.11;
    colors.setXYZ(i, r + (l - r) * amount, gr + (l - gr) * amount, b + (l - b) * amount);
  }
}

/** Multiplies `g`'s vertex colors by `tint`. */
function tintColors(g: THREE.BufferGeometry, [r, gr, b]: [number, number, number]): void {
  // Every kit piece is painted, so every model has colors.
  const colors = g.getAttribute('color');
  for (let i = 0; i < colors.count; i++) {
    colors.setXYZ(i, colors.getX(i) * r, colors.getY(i) * gr, colors.getZ(i) * b);
  }
}

function put(obj: THREE.Object3D, p: Vec3): void {
  obj.position.set(p.x, p.y, p.z);
}

/** A hand-built scene's ground, a little darker than its colors, so the office floor stays brightest. */
const GROUND_DIM = 0.82;
/** How much darker the world outside is than the office. */
const DIM = 0.66;
/** Screens outside glow at this, well under the bloom threshold. */
const OUTSIDE_GLOW = 0.55;

function dimmedMaterials(): KitMaterials {
  const m = kitMaterials();
  m.body.color.setScalar(DIM);
  m.glass.color.setScalar(DIM);
  // Not boosted by the stage: these never bloom.
  m.glow.userData = {};
  m.glow.color.setScalar(OUTSIDE_GLOW);
  return m;
}
