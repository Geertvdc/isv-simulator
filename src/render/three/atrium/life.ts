import * as THREE from 'three';
import { TICKS_PER_SECOND, TRAVELATOR_SPEED } from '../../../sim/balance';
import { travelatorDir } from '../../../sim/campus';
import { type GridPoint, type LevelMap, markAt } from '../../../sim/level';
import type { GameState } from '../../../sim/state';
import { gridToWorld } from '../../projection';
import { AMBIENT_KEY } from '../atmosphere';
import { type KitMaterials, type Model, ModelBuilder, kitMaterials } from '../kit';
import { facingYaw } from '../layout';
import type { CampusLook } from '../rooms/types';
import { segfaultCat } from '../setDressing/onCall';
import { disposeTree } from '../stage';
import { moppyLampModel, moppyModel, prodCrownModel, scaled, visitorModel } from './models';
import { type Lane, atriumPlan } from './plan';

/**
 * The atrium's live look (`RoomDressing.campus`), in place of `Mechanics`'
 * grey travelator strips: the travelator's grooved tread scrolling its way
 * with a chevron per tile and a lit arrow at its entry, and the life down
 * in the lobby: Prod's crown swaying, Moppy's cousins polishing the marble
 * in lanes (out, turn, back), the visitors' small idle motion, and Segfault
 * breathing on the skybridge's railing. Motion runs off the sim's tick, so
 * a still catches it mid-move; on `low` everything keeps still (the stage
 * hides the motion probe, as for the reorg's partitions).
 */
export function atriumCampus(root: THREE.Group, map: LevelMap): CampusLook {
  return new AtriumLife(root, map);
}

/** How much smaller than life the lobby's people and robots are, so they read a storey down. */
export const LOBBY_SCALE = 0.78;
/** Where Prod's crown sways from: the trunk's top, over the planter's foot. */
export const CROWN_PIVOT = 3.5;
/** Segfault's size on the railing (the server-top cat, smaller). */
const CAT_SCALE = 0.62;
/** The railing's top rail, where Segfault lies. */
const RAIL_TOP = 0.39;
/** The tread's width, inside the skirts. */
const TREAD_WIDTH = 0.86;
/** The lit arrow at a travelator's entry. */
const ARROW_COLOR = 0x5cf08a;

interface Robot {
  group: THREE.Group;
  lamp: THREE.Object3D;
  lane: Lane;
}

interface Visitor {
  group: THREE.Group;
  salt: number;
  baseYaw: number;
}

class AtriumLife implements CampusLook {
  private readonly group = new THREE.Group();
  private readonly probe = new THREE.Object3D();
  private readonly materials: KitMaterials = kitMaterials();
  private readonly robots: Robot[] = [];
  private readonly visitors: Visitor[] = [];
  private readonly crown: THREE.Group | null = null;
  private readonly cat: THREE.Group | null = null;
  private readonly treads: THREE.Texture[] = [];
  private readonly arrows: THREE.Object3D[] = [];
  private built = false;

  constructor(
    root: THREE.Group,
    private readonly map: LevelMap,
  ) {
    root.add(this.group);
    this.probe.userData[AMBIENT_KEY] = true;
    this.group.add(this.probe);
    const plan = atriumPlan(map);
    if (!plan) return;
    const s = plan.spots;
    const y = plan.floorY;

    const crown = this.mesh(prodCrownModel());
    crown.position.set(s.tree.x, y + CROWN_PIVOT, s.tree.z);
    this.group.add(crown);
    this.crown = crown;

    s.lanes.forEach((lane, k) => {
      const group = this.mesh(scaled(moppyModel(), LOBBY_SCALE));
      const lamp = this.mesh(scaled(moppyLampModel(), LOBBY_SCALE));
      group.add(lamp);
      group.position.set(lane.xa, y, lane.z);
      group.userData['k'] = k;
      this.group.add(group);
      this.robots.push({ group, lamp, lane });
    });

    s.visitors.forEach((v, k) => {
      const group = this.mesh(scaled(visitorModel(v.pose, k), LOBBY_SCALE * 1.05));
      group.position.set(v.x, y, v.z);
      group.rotation.y = v.yaw;
      this.group.add(group);
      this.visitors.push({ group, salt: k * 1.7 + 0.3, baseYaw: v.yaw });
    });

    if (s.cat) {
      const cat = this.mesh(scaled(segfaultCat.model(0), CAT_SCALE));
      cat.position.set(s.cat.x, RAIL_TOP, s.cat.z);
      cat.rotation.y = s.cat.yaw;
      this.group.add(cat);
      this.cat = cat;
    }
  }

  private mesh(model: Model): THREE.Group {
    const g = new THREE.Group();
    const layers: [THREE.BufferGeometry | null, THREE.Material, boolean][] = [
      [model.body, this.materials.body, true],
      [model.glow, this.materials.glow, false],
      [model.glass, this.materials.glass, false],
    ];
    for (const [geometry, material, lit] of layers) {
      if (!geometry?.getAttribute('position')) continue;
      const m = new THREE.Mesh(geometry, material);
      m.castShadow = lit;
      m.receiveShadow = lit;
      g.add(m);
    }
    return g;
  }

  /** The travelators' treads, once the level's settings say which way each runs. */
  private buildTreads(dirs: readonly GridPoint[] | undefined): void {
    const tiles = this.map.marks.filter((m) => m.kind === 'travelator');
    const seen = new Set<string>();
    const key = (x: number, y: number) => `${x},${y}`;
    for (const start of tiles) {
      if (seen.has(key(start.x, start.y))) continue;
      // The run through this tile, along whichever axis it continues.
      const isQ = (x: number, y: number) => markAt(this.map, x, y) === 'travelator';
      const alongX = isQ(start.x - 1, start.y) || isQ(start.x + 1, start.y);
      const [ax, ay] = alongX ? [1, 0] : [0, 1];
      let x0 = start.x;
      let y0 = start.y;
      while (isQ(x0 - ax, y0 - ay)) {
        x0 -= ax;
        y0 -= ay;
      }
      const run: GridPoint[] = [];
      for (let x = x0, y = y0; isQ(x, y); x += ax, y += ay) {
        run.push({ x, y });
        seen.add(key(x, y));
      }
      const first = run[0];
      const last = run[run.length - 1];
      if (!first || !last) continue;
      const dir = travelatorDir(this.map, dirs, first.x, first.y) ?? { x: ax, y: ay };
      const n = run.length;
      const texture = treadTexture();
      texture.repeat.set(1, n);
      this.treads.push(texture);
      const tread = new THREE.Mesh(
        new THREE.PlaneGeometry(TREAD_WIDTH, n).rotateX(-Math.PI / 2),
        new THREE.MeshStandardMaterial({ map: texture, roughness: 0.55, metalness: 0.15 }),
      );
      const mid = gridToWorld((first.x + last.x) / 2, (first.y + last.y) / 2, 0.016);
      tread.position.set(mid.x, mid.y, mid.z);
      tread.rotation.y = facingYaw(dir);
      tread.receiveShadow = true;
      this.group.add(tread);
      // The lit arrow at the entry: a glowing chevron on the comb plate and a lit sign on the newel.
      const entry = dir.x * ax + dir.y * ay >= 0 ? first : last;
      const arrow = this.mesh(entryArrowModel());
      const at = gridToWorld(entry.x, entry.y);
      arrow.position.set(at.x, 0, at.z);
      arrow.rotation.y = facingYaw(dir);
      this.group.add(arrow);
      this.arrows.push(arrow);
    }
  }

  sync(state: GameState): void {
    if (!this.built) {
      this.built = true;
      this.buildTreads(state.settings.travelators);
    }
    const animate = this.probe.visible;
    const t = animate ? state.tick / TICKS_PER_SECOND : 0;
    // The tread runs its way, a tile a repeat.
    for (const texture of this.treads) texture.offset.y = t * TRAVELATOR_SPEED;
    for (const arrow of this.arrows)
      arrow.scale.setScalar(1 + (animate ? 0.06 * Math.sin(t * 5) : 0));
    if (this.crown) {
      this.crown.rotation.x = 0.018 * Math.sin(t * 0.7);
      this.crown.rotation.z = 0.014 * Math.sin(t * 0.53 + 1.1);
    }
    for (const r of this.robots) {
      const pose = lanePose(r.lane, t);
      r.group.position.x = pose.x;
      r.group.position.z = r.lane.z + pose.dz;
      r.group.rotation.y = pose.yaw;
      r.lamp.visible = !animate || Math.floor(t * 2.2 + r.lane.phase * 7) % 2 === 0;
    }
    for (const v of this.visitors) {
      v.group.rotation.y = v.baseYaw + 0.12 * Math.sin(t * 0.45 + v.salt);
      v.group.rotation.z = 0.025 * Math.sin(t * 1.3 + v.salt * 2);
    }
    if (this.cat)
      this.cat.scale.set(1, 1 + 0.035 * Math.sin(t * 2.1), 1 + 0.02 * Math.sin(t * 2.1));
  }

  destroy(): void {
    this.group.removeFromParent();
    disposeTree(this.group);
    for (const texture of this.treads) texture.dispose();
    this.materials.body.dispose();
    this.materials.glow.dispose();
    this.materials.glass.dispose();
    this.materials.character.dispose();
  }
}

/**
 * Where a Moppy cousin is on its lane at time `t` (seconds): out along x,
 * a slow U-turn at the end, back; a little drift across the lane. Its yaw
 * faces the way it goes.
 */
export function lanePose(lane: Lane, t: number): { x: number; dz: number; yaw: number } {
  const u = (((t / lane.period + lane.phase) % 1) + 1) % 1;
  // A turn takes this much of each half.
  const turn = 0.12;
  const half = u < 0.5 ? u * 2 : (u - 0.5) * 2;
  const out = u < 0.5;
  const run = Math.min(1, half / (1 - turn));
  const f = out ? run : 1 - run;
  const x = lane.xa + (lane.xb - lane.xa) * f;
  // Turning: from facing the run's way round through the camera side to the other.
  const k = half < 1 - turn ? 0 : (half - (1 - turn)) / turn;
  const way = out ? Math.PI / 2 : -Math.PI / 2;
  const yaw = way - (out ? 1 : -1) * Math.PI * k * (out ? 1 : 1);
  const dz =
    0.18 * Math.sin(k * Math.PI) * (out ? 1 : -1) + 0.04 * Math.sin(t * 0.9 + lane.phase * 9);
  return { x, dz, yaw };
}

/** The tread: grooved steel along the way it runs, pallet joints across, a lime chevron a tile, pointing +z. */
function treadTexture(): THREE.Texture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#5d646d';
    ctx.fillRect(0, 0, size, size);
    // Grooves along the run.
    ctx.fillStyle = '#4a5058';
    for (let x = 2; x < size; x += 4) ctx.fillRect(x, 0, 2, size);
    // Pallet joints across.
    ctx.fillStyle = '#3a3f46';
    for (const y of [0, size / 2]) ctx.fillRect(0, y, size, 2);
    // The chevron; canvas y runs down and the plane's +v points along −z, so draw it pointing down.
    ctx.strokeStyle = '#7fe08a';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(size * 0.22, size * 0.32);
    ctx.lineTo(size * 0.5, size * 0.6);
    ctx.lineTo(size * 0.78, size * 0.32);
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

/**
 * The lit arrow at a travelator's entry, pointing its way (+z): a glowing
 * chevron set into the comb plate behind the tread, and a small lit sign
 * on the outer newel facing the camera.
 */
function entryArrowModel(): Model {
  const b = new ModelBuilder();
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.16);
  shape.lineTo(0.2, -0.04);
  shape.lineTo(0.11, -0.04);
  shape.lineTo(0, 0.07);
  shape.lineTo(-0.11, -0.04);
  shape.lineTo(-0.2, -0.04);
  shape.lineTo(0, 0.16);
  const g = new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2);
  b.add(g, ARROW_COLOR, { at: [0, 0.03, -0.3] }, 'glow');
  return b.build();
}
