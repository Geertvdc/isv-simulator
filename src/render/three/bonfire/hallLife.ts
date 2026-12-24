import * as THREE from 'three';
import { TICKS_PER_SECOND } from '../../../sim/balance';
import type { LevelMap } from '../../../sim/level';
import type { GameState } from '../../../sim/state';
import { AMBIENT_KEY, dayClock } from '../atmosphere';
import { moppyLampModel, moppyModel } from '../atrium/models';
import { type KitMaterials, type Model, kitMaterials } from '../kit';
import { WALL_HEIGHT } from '../layout';
import type { CampusLook } from '../rooms/types';
import { type HackathonPlan, hackathonPlan, WINDOW_Z } from '../scenes/hackathon';
import {
  armModel,
  BAG_COLORS,
  camperModel,
  camperMugModel,
  GARAGE_DOOR,
  phoneModel,
  sleeper,
  snoreModel,
  walkerLegModel,
  walkerModel,
} from '../setDressing/hackathon';
import { disposeTree } from '../stage';
import { disposeKit, meshOf } from '../towers/mesh';
import { HALL_FLOOR_Y, nightAt, TENT, WINDOW_TOP } from './levels';

/**
 * What changes in the great hall round 5-4 (`docs/plan/hackathon-environment.md`):
 * the picture in the tall windows, from evening over first light to sunrise,
 * the tents' light on the floor, and what moves in the camp. All of it runs
 * off the sim's tick; the camp keeps still on `low`, the sky doesn't.
 */
export function hallLife(root: THREE.Group, map: LevelMap): CampusLook {
  return new HallLife(root, map);
}

/** The world outside is drawn this much darker than the office (`Surroundings`' own dimming). */
const DIM = 0.66;

class HallLife implements CampusLook {
  private readonly group = new THREE.Group();
  private readonly probe = new THREE.Object3D();
  private readonly materials: KitMaterials = kitMaterials();
  private readonly plan: HackathonPlan;
  private readonly sky: THREE.ShaderMaterial;
  private readonly snorer: THREE.Group;
  private readonly snores: THREE.Group[];
  private readonly mop: THREE.Group;
  private readonly mopLamp: THREE.Group;
  private readonly mug: THREE.Group;
  private readonly phones: { off: THREE.Group; on: THREE.Group };
  private readonly slap: THREE.Group;
  private readonly campers: { body: THREE.Group; mug: THREE.Group | null }[];
  private readonly walker: THREE.Group;
  private readonly legs: THREE.Group[];

  constructor(root: THREE.Group, map: LevelMap) {
    root.add(this.group);
    this.probe.userData[AMBIENT_KEY] = true;
    this.group.add(this.probe);
    this.materials.body.color.setScalar(DIM);
    const plan = hackathonPlan(map);
    this.plan = plan;

    this.sky = skyMaterial();
    const view = new THREE.Mesh(skyGeometry(plan.left - 9, plan.right + 9), this.sky);
    view.position.z = WINDOW_Z;
    // Before the other see-through things (glass panes), which stand in front of it.
    view.renderOrder = -2;
    this.group.add(view);

    const pools = new THREE.Mesh(
      poolGeometry(plan),
      new THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    pools.position.y = HALL_FLOOR_Y + 0.012;
    pools.renderOrder = -1;
    this.group.add(pools);

    const { snorer, alarm, tents } = plan;
    this.snorer = this.add(sleeper.model(0), snorer.x, snorer.z);
    this.snores = [0, 1].map(() => this.add(snoreModel(), snorer.x, snorer.z));
    // The camera looks down at 50 degrees: tipped back, the Zs face it.
    for (const z of this.snores) z.rotation.x = -0.87;

    this.mop = this.add(moppyModel(), snorer.x, snorer.z);
    this.mop.scale.setScalar(MOP.size);
    this.mopLamp = meshOf(moppyLampModel(), this.materials);
    this.mop.add(this.mopLamp);

    const cos = Math.cos(tents.garage.yaw);
    const sin = Math.sin(tents.garage.yaw);
    this.mug = this.add(
      armModel(true, 0x9a8a5c),
      tents.garage.x + GARAGE_DOOR.x * cos + GARAGE_DOOR.z * sin,
      tents.garage.z - GARAGE_DOOR.x * sin + GARAGE_DOOR.z * cos,
      0.16,
    );

    this.add(sleeper.model(2), alarm.x, alarm.z);
    const px = alarm.x - 0.98;
    const pz = alarm.z + 0.3;
    this.phones = {
      off: this.add(phoneModel(false), px, pz),
      on: this.add(phoneModel(true), px, pz),
    };
    // The arm swings from the shoulder, out of the bag's top.
    this.slap = this.add(armModel(false, BAG_COLORS[2]), alarm.x - 0.55, alarm.z + 0.2, 0.14);
    this.slap.rotation.order = 'YXZ';

    // Painted by the fire already: drawn as they are, at any quality.
    const painted = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    const own = { ...this.materials, glow: painted };
    const shade = new THREE.Mesh(
      new THREE.CircleGeometry(0.5, 24).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        color: 0x05070c,
        transparent: true,
        opacity: 0.4,
        depthWrite: false,
      }),
    );
    this.campers = plan.campers.map((c, k) => {
      const seat = new THREE.Group();
      seat.position.set(c.x, HALL_FLOOR_Y, c.z);
      seat.rotation.y = c.yaw;
      const dark = shade.clone();
      dark.position.y = 0.014;
      const body = meshOf(camperModel(k % 2 ? 1 : 0), own);
      seat.add(dark, body);
      seat.scale.setScalar(CAMPER_SIZE);
      this.group.add(seat);
      let mug: THREE.Group | null = null;
      if (k % 2 === 0) {
        mug = meshOf(camperMugModel(), own);
        mug.position.set(0.17, 0.46, 0.2);
        body.add(mug);
      }
      return { body, mug };
    });

    this.walker = this.add(walkerModel(), plan.walk.x0, plan.walk.z);
    this.walker.scale.setScalar(WALK.size);
    this.legs = [-1, 1].map((s) => {
      const leg = meshOf(walkerLegModel(), this.materials);
      leg.position.set(s * 0.07, 0.32, 0);
      this.walker.add(leg);
      return leg;
    });
  }

  private add(model: Model, x: number, z: number, y = 0): THREE.Group {
    const g = meshOf(model, this.materials);
    g.position.set(x, HALL_FLOOR_Y + y, z);
    this.group.add(g);
    return g;
  }

  sync(state: GameState): void {
    (this.sky.uniforms.night as THREE.IUniform<number>).value = nightAt(dayClock(state, true));

    const t = this.probe.visible ? state.tick / TICKS_PER_SECOND : STILL_AT;
    const { snorer } = this.plan;

    const breath = Math.sin(t * SNORE) * 0.5 + 0.5;
    this.snorer.scale.set(1, 1 + breath * 0.16, 1 + breath * 0.05);
    this.snores.forEach((z, k) => {
      const u = (t / 3.2 + k / 2) % 1;
      z.position.set(
        snorer.x - 0.42 + u * 0.22,
        HALL_FLOOR_Y + 0.42 + u * 0.4,
        snorer.z - 0.12 - u * 0.1,
      );
      z.scale.setScalar(Math.max(0.001, Math.sin(Math.min(1, u * 1.15) * Math.PI)) * 0.85);
    });

    const mop = mopAt(t);
    this.mop.position.set(snorer.x + mop.x, HALL_FLOOR_Y, snorer.z + mop.z);
    this.mop.rotation.y = mop.yaw;
    this.mopLamp.visible = Math.floor(t * 2.2) % 2 === 0;

    const { garage } = this.plan.tents;
    const out = mugOut(t);
    this.mug.visible = out > 0.01;
    const reach = GARAGE_DOOR.z - 0.4 + out * 0.85;
    this.mug.position.x =
      garage.x + GARAGE_DOOR.x * Math.cos(garage.yaw) + reach * Math.sin(garage.yaw);
    this.mug.position.z =
      garage.z - GARAGE_DOOR.x * Math.sin(garage.yaw) + reach * Math.cos(garage.yaw);
    this.mug.rotation.set(0, garage.yaw, out > 0.98 ? Math.sin(t * 9) * 0.3 : 0);

    const alarm = alarmAt(t);
    this.phones.on.visible = alarm.lit;
    this.phones.off.visible = !alarm.lit;
    this.phones.on.rotation.y = this.phones.off.rotation.y = alarm.lit
      ? Math.sin(t * 40) * 0.08
      : 0;
    this.slap.rotation.y = -1.25;
    this.slap.rotation.x = -alarm.arm * 1.1;
    this.slap.position.x = this.plan.alarm.x - 0.45 - alarm.reach * 0.32;

    this.campers.forEach(({ body, mug }, k) => {
      const sip = sipAt(t + k * 3.7);
      // One lifts the mug and leans back a little; the other nods along.
      body.rotation.x = mug ? -sip * 0.09 : nodAt(t + k * 1.9) * 0.13;
      mug?.rotation.set(-sip * 0.95, -0.35, 0);
    });

    const walk = walkAt(this.plan.walk, t);
    this.walker.position.x = walk.x;
    this.walker.position.y = HALL_FLOOR_Y + Math.abs(Math.sin(walk.step)) * 0.015;
    this.walker.rotation.y = walk.yaw;
    this.walker.rotation.z = Math.sin(walk.step) * 0.04;
    this.legs.forEach((leg, k) => (leg.rotation.x = Math.sin(walk.step + k * Math.PI) * 0.45));
  }

  destroy(): void {
    this.group.removeFromParent();
    disposeTree(this.group);
    disposeKit(this.materials);
  }
}

// ---- What moves, and when. Pure; `t` in seconds ----

/** The moment of the camp's clock `low` stands still at: a Z in the air, the phone dark. */
export const STILL_AT = 5.5;
const SNORE = 1.9;
/** Moppy's cousin's round: how far out from the sleeper, its size, seconds a lap. */
const MOP = { rx: 1.22, rz: 0.66, size: 0.62, lap: 15 } as const;

/** Where Moppy's cousin is on its round, from the sleeper: an oval, with a bump against the bag's foot each lap. */
export function mopAt(t: number): { x: number; z: number; yaw: number } {
  const u = ((t % MOP.lap) + MOP.lap) % MOP.lap;
  // The last second and a half it nudges the bag and backs off; the round fills the rest.
  const nudge = 1.5;
  const round = MOP.lap - nudge;
  const a = (Math.min(u, round) / round) * Math.PI * 2;
  const x = Math.cos(a) * MOP.rx;
  const z = Math.sin(a) * MOP.rz;
  if (u <= round) return { x, z, yaw: Math.atan2(-Math.sin(a) * MOP.rx, Math.cos(a) * MOP.rz) };
  const k = Math.sin(((u - round) / nudge) * Math.PI);
  return { x: MOP.rx - k * 0.16, z: 0, yaw: -k * 0.9 };
}

/** How far the hand with the empty mug is out of the tent (0 to 1): four seconds in every seventeen. */
export function mugOut(t: number): number {
  const u = (((t + 10) % 17) + 17) % 17;
  if (u > 4.4) return 0;
  const k = Math.min(1, u / 0.5, (4.4 - u) / 0.5);
  return k * k * (3 - 2 * k);
}

/**
 * The alarm: it rings for 2.6 seconds in every fourteen, then the arm comes
 * down on it. `reach` is how far the arm is out of the bag, `arm` 1 raised
 * and 0 down.
 */
export function alarmAt(t: number): { lit: boolean; arm: number; reach: number } {
  const u = (((t + 4) % 14) + 14) % 14;
  const reach = Math.min(1, Math.max(0, Math.min((u - 1.5) / 0.4, (3.8 - u) / 0.6)));
  if (u < 1.9) return { lit: u % 0.5 < 0.32, arm: 0, reach };
  // The arm goes up while it still rings, and down on it.
  if (u < 2.45) return { lit: true, arm: (u - 1.9) / 0.55, reach };
  if (u < 2.6) return { lit: true, arm: 1 - (u - 2.45) / 0.15, reach };
  return { lit: false, arm: 0, reach };
}

const CAMPER_SIZE = 0.88;

/** How high the mug is (0 in the lap, 1 at the mouth): a sip every nine seconds. */
export function sipAt(t: number): number {
  const u = ((t % 9) + 9) % 9;
  const k = Math.min(1, Math.max(0, Math.min(u / 0.9, (2.6 - u) / 0.9)));
  return k * k * (3 - 2 * k);
}

/** Two slow nods every seven seconds. */
export function nodAt(t: number): number {
  const u = ((t % 7) + 7) % 7;
  return u < 2.4 ? Math.sin((u / 2.4) * Math.PI * 2) ** 2 : 0;
}

const WALK = { speed: 0.12, turn: 1.8, size: 1.15 } as const;

/** The sleepwalker, up and down their beat with a slow turn at each end. */
export function walkAt(
  { x0, x1 }: { x0: number; x1: number },
  t: number,
): { x: number; yaw: number; step: number } {
  const leg = (x1 - x0) / WALK.speed;
  const half = leg + WALK.turn;
  const u = ((t % (half * 2)) + half * 2) % (half * 2);
  const back = u >= half;
  const v = back ? u - half : u;
  const k = Math.min(1, v / leg);
  const turn = v > leg ? (v - leg) / WALK.turn : 0;
  // Turned by way of the camera, so the mask and the mug show.
  // Never quite side-on.
  const yaw = 1.05 * (1 - 2 * turn) * (back ? -1 : 1);
  return { x: back ? x1 + (x0 - x1) * k : x0 + (x1 - x0) * k, yaw, step: t * 4 };
}

// ---- The tents' light on the floor ----

/** How far a tent's halo reaches past its foot. */
const HALO = 1.2;

/** A soft round pool per lantern, fading to nothing: added to the floor, so it works without lamps (on `low`). */
function poolGeometry(plan: HackathonPlan): THREE.BufferGeometry {
  const { tents, den, left, right } = plan;
  const pos: number[] = [];
  const col: number[] = [];
  /** `inner` is the share of it that is the tent's own foot: from there it fades out. */
  const pool = (
    x: number,
    z: number,
    rx: number,
    rz: number,
    color: number,
    k: number,
    inner = 0,
  ) => {
    const c = new THREE.Color(color).multiplyScalar(k);
    const rings = 12;
    const sides = 32;
    const at = (r: number, a: number) => {
      const u = r / rings;
      const v = Math.max(0, (u - inner) / (1 - inner));
      const fade = (1 - v) ** 2 * (1 + 2 * v);
      const th = (a / sides) * Math.PI * 2;
      return [x + Math.cos(th) * u * rx, z + Math.sin(th) * u * rz, fade] as const;
    };
    for (let r = 0; r < rings; r++)
      for (let a = 0; a < sides; a++) {
        const q = [at(r, a), at(r, a + 1), at(r + 1, a + 1), at(r + 1, a)] as const;
        for (const i of [0, 1, 2, 0, 2, 3] as const) {
          const [px, pz, f] = q[i];
          pos.push(px, 0, pz);
          col.push(c.r * f, c.g * f, c.b * f);
        }
      }
  };
  /** A soft halo round a foot `w` by `d`. */
  const halo = (at: { x: number; z: number }, w: number, d: number, color: number, k: number) => {
    const [rx, rz] = [w / 2 + HALO, d / 2 + HALO];
    pool(at.x, at.z, rx, rz, color, k, (w / 2 / rx) * 0.9);
  };
  halo(tents.garage, 2, 1.8, TENT.garage, 0.2);
  halo(tents.startup, 1.76, 1.58, TENT.startup, 0.22);
  const { x, z } = tents.bigTech;
  halo({ x: x - 0.85, z }, 1.6, 1.8, TENT.bigTechLight, 0.17);
  halo({ x: x + 0.85, z }, 1.6, 1.8, TENT.bigTechDark, 0.17);
  halo(tents.enterprise, 1.9, 1.7, TENT.enterprise, 0.21);
  halo(tents.scaleUp, 1.4, 1.05, TENT.scaleUp, 0.2);
  pool(den.x, den.z + 0.75, 1.0, 0.75, 0xffb866, 0.24);
  // The windows' own light on the floor at each end of the hall.
  pool(left - 3, 0.3, 4, 1.6, 0x5a78c8, 0.12);
  pool(right + 1.5, 0.3, 5, 1.6, 0x5a78c8, 0.12);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

// ---- The picture in the windows ----

/** A color at each stage of the night: evening, first light, sunrise. */
type Stages = readonly [number, number, number];
const SHOW: Stages = [1, 1, 1];

/** What lies where in the picture: x in tiles from the empty back corner's place in the frame, y in world height. */
export const VIEW = {
  horizon: 1.62,
  atrium: { x: 16.25, w: 2.5, h: 0.95, ridge: 0.62 },
  light: { x: 18.6, w: 1.2, top: 3.85 },
  dark: { x: 21.95, w: 1.2, top: 4.1 },
  moon: { x: 20.35, y: 3.6 },
  sun: { x: 20.35, y: 1.95 },
} as const;

/** The sky over the horizon, bottom to top, as [share of the height, color] per stage. */
const SKY: readonly (readonly (readonly [number, number])[])[] = [
  [
    [0, 0x33467e],
    [0.45, 0x24325f],
    [1, 0x141d38],
  ],
  [
    [0, 0xe09a8c],
    [0.2, 0xc27f92],
    [0.48, 0x75608f],
    [1, 0x2c3a6c],
  ],
  [
    [0, 0xffdc94],
    [0.25, 0xffbe80],
    [0.6, 0xee9f8a],
    [1, 0xa88aa8],
  ],
];

function skyAt(stage: number, u: number): THREE.Color {
  const stops = SKY[stage] ?? [];
  const k = Math.min(1, Math.max(0, u));
  for (let i = 1; i < stops.length; i++) {
    const a = stops[i - 1];
    const b = stops[i];
    if (a && b && k <= b[0])
      return new THREE.Color(a[1]).lerp(new THREE.Color(b[1]), (k - a[0]) / (b[0] - a[0]));
  }
  return new THREE.Color(stops[stops.length - 1]?.[1] ?? 0);
}

/** The panes stand up straight, so off to the right they lean on screen: round things lean back this much. */
const LEAN = 0.2;

/**
 * Collects the picture's flat shapes, painted over each other in order, each
 * vertex with a color and an opacity per stage. One mesh, one draw call.
 */
class Painting {
  private readonly pos: number[] = [];
  private readonly stages: [number[], number[], number[]] = [[], [], []];

  vertex(x: number, y: number, colors: readonly THREE.Color[], alpha: Stages, fade = 1): void {
    this.pos.push(x, y, 0);
    this.stages.forEach((s, k) => {
      const c = colors[k];
      s.push(c?.r ?? 0, c?.g ?? 0, c?.b ?? 0, (alpha[k] ?? 1) * fade);
    });
  }

  poly(points: readonly (readonly [number, number])[], color: Stages, alpha: Stages = SHOW): this {
    const c = color.map((hex) => new THREE.Color(hex));
    const [a] = points;
    for (let i = 2; i < points.length; i++) {
      const p = points[i - 1];
      const q = points[i];
      if (!a || !p || !q) continue;
      for (const [x, y] of [a, p, q]) this.vertex(x, y, c, alpha);
    }
    return this;
  }

  rect(x0: number, x1: number, y0: number, y1: number, color: Stages, alpha: Stages = SHOW): this {
    return this.poly(
      [
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1],
      ],
      color,
      alpha,
    );
  }

  /** An ellipse; `soft` fades it out from the middle to nothing (a glow). */
  disc(
    x: number,
    y: number,
    rx: number,
    ry: number,
    color: Stages,
    alpha: Stages = SHOW,
    soft = false,
    low = -Infinity,
  ): this {
    const c = color.map((hex) => new THREE.Color(hex));
    const rings = soft ? 6 : 1;
    const sides = 28;
    const put = (r: number, a: number) => {
      const u = r / rings;
      const th = (a / sides) * Math.PI * 2;
      this.vertex(
        x + Math.cos(th) * rx * u - Math.sin(th) * ry * u * LEAN,
        Math.max(low, y + Math.sin(th) * ry * u),
        c,
        alpha,
        soft ? (1 - u) ** 2 : 1,
      );
    };
    for (let r = 0; r < rings; r++)
      for (let a = 0; a < sides; a++) {
        put(r, a);
        put(r + 1, a);
        put(r + 1, a + 1);
        put(r, a);
        put(r + 1, a + 1);
        put(r, a + 1);
      }
    return this;
  }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    this.stages.forEach((s, k) => g.setAttribute(`c${k}`, new THREE.Float32BufferAttribute(s, 4)));
    return g;
  }
}

/** A number from 0 to 1 for item `i` of kind `salt`. */
function unit(i: number, salt: number): number {
  let h = Math.imul(i * 374761393 + salt * 668265263, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** The campus by night in the windows from `x0` to `x1`: sky, moon and sun, the skyline, the two towers, the Atrium. */
export function skyGeometry(x0: number, x1: number): THREE.BufferGeometry {
  const p = new Painting();
  const bottom = WALL_HEIGHT - 0.12;
  const top = WINDOW_TOP + 0.1;
  const { horizon, atrium, light, dark, moon, sun } = VIEW;

  // The sky, in bands fine enough for a smooth gradient.
  const bands = 24;
  for (let k = 0; k < bands; k++) {
    const y = (u: number) => bottom + (top - bottom) * u;
    const at = (v: number) => {
      const u = Math.max(0, (y(v) - horizon) / (top - horizon));
      return [0, 1, 2].map((s) => skyAt(s, u));
    };
    const a = k / bands;
    const b = (k + 1) / bands;
    for (const [x, v] of [
      [x0, a],
      [x1, a],
      [x1, b],
      [x0, a],
      [x1, b],
      [x0, b],
    ] as const)
      p.vertex(x, y(v), at(v), SHOW);
  }

  // The moon goes down where the sun comes up. The camera looks down on the
  // panes, so what should look round is half as high again.
  const tall = 1.3;
  p.disc(moon.x, moon.y, 0.95, 0.95 * tall, [0x8ea6e0, 0x8ea6e0, 0x8ea6e0], [0.4, 0.08, 0], true);
  p.disc(moon.x, moon.y, 0.24, 0.24 * tall, [0xdfe6f6, 0xd8cfe0, 0xf0c0a0], [1, 0.4, 0]);
  p.disc(
    sun.x,
    sun.y,
    3.6,
    1.9 * tall,
    [0xffb27a, 0xffb27a, 0xffe6a0],
    [0, 0.3, 0.75],
    true,
    bottom,
  );
  p.disc(sun.x, sun.y, 0.46, 0.46 * tall, [0xfff0c0, 0xffc890, 0xfff4cc], [0, 0, 1], false, bottom);

  // Far off: a low skyline all along, a few windows still lit.
  const FAR: Stages = [0x1d2850, 0x6d5077, 0xb9787a];
  for (let i = 0, x = x0; x < x1; i++) {
    const w = 0.7 + unit(i, 1) * 0.9;
    const h = horizon + 0.06 + unit(i, 2) * 0.34;
    p.rect(x, x + w, bottom, h, FAR);
    if (unit(i, 3) < 0.6)
      p.rect(x + w * 0.4, x + w * 0.4 + 0.1, h - 0.2, h - 0.08, [0xe8b070, 0xf0b880, 0xb9787a]);
    x += w;
  }

  /** A tower: its body, a lit left edge, a grid of windows of which few are on. */
  const tower = (
    at: { x: number; w: number; top: number },
    body: Stages,
    edge: Stages,
    pane: Stages,
    on: Stages,
    salt: number,
  ) => {
    const l = at.x - at.w / 2;
    p.rect(l, l + at.w, bottom, at.top, body);
    p.rect(l, l + 0.09, bottom, at.top, edge);
    const cols = 4;
    const rows = 8;
    const cw = (at.w - 0.24) / cols;
    const ch = (at.top - 0.95 - horizon) / rows;
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const x = l + 0.15 + c * cw;
        const y = horizon + 0.12 + r * ch;
        const awake = unit(r * cols + c, salt) < 0.24;
        p.rect(x + 0.03, x + cw - 0.03, y, y + ch * 0.62, awake ? on : pane);
      }
  };
  tower(
    light,
    [0x93a6cc, 0xb59db4, 0x9c6f7c],
    [0xb4c4e2, 0xe8b8b0, 0x8a5f70],
    [0x7086b4, 0x937f9f, 0x835c6e],
    [0xf4f0dc, 0xf6e6cc, 0xd8a08a],
    11,
  );
  tower(
    dark,
    [0x10162a, 0x2f2946, 0x4c3348],
    [0x26304e, 0x54406a, 0xd98a68],
    [0x1a2440, 0x3a3252, 0x573b50],
    [0x74e096, 0x84d8a0, 0x9a7468],
    12,
  );
  // Their logos up top: a blue bubble on the light one, a green prompt on the dark one.
  const ly = light.top - 0.45;
  const BLUE: Stages = [0x2f6fd8, 0x3a66c0, 0x5a4a80];
  p.disc(light.x, ly, 0.33, 0.25 * tall * 0.72, BLUE);
  p.poly(
    [
      [light.x - 0.24, ly - 0.12],
      [light.x - 0.02, ly - 0.22],
      [light.x - 0.3, ly - 0.42],
    ],
    BLUE,
  );
  const dy = dark.top - 0.45;
  const GREEN: Stages = [0x86f0a0, 0x90dca4, 0xc09078];
  p.poly(
    [
      [dark.x - 0.34, dy + 0.24],
      [dark.x - 0.21, dy + 0.24],
      [dark.x - 0.01, dy],
      [dark.x - 0.14, dy],
    ],
    GREEN,
  );
  p.poly(
    [
      [dark.x - 0.34, dy - 0.24],
      [dark.x - 0.14, dy],
      [dark.x - 0.01, dy],
      [dark.x - 0.21, dy - 0.24],
    ],
    GREEN,
  );
  p.rect(dark.x + 0.06, dark.x + 0.36, dy - 0.24, dy - 0.13, GREEN);

  // Dark trees along the campus paths, in front of the towers' feet.
  const TREES: Stages = [0x10182c, 0x33294a, 0x5a3a48];
  for (let i = 0, x = x0; x < x1; i++) {
    const r = 0.3 + unit(i, 5) * 0.22;
    p.disc(x, bottom + 0.16, r, r * 1.15, TREES, SHOW, false, bottom);
    x += r * 1.35;
  }

  // The Atrium, a lantern: a glow round it, warm glass brighter to its foot, Prod's tree, the frame.
  const a = atrium;
  const foot = 1.2;
  const eave = foot + a.h * 1.15;
  const ridge = eave + a.ridge * 1.15;
  const [al, ar] = [a.x - a.w / 2, a.x + a.w / 2];
  p.disc(a.x, foot + 0.7, 2.5, 1.9, [0xffb45c, 0xffb45c, 0xffc070], [0.42, 0.3, 0.1], true, bottom);
  const glass = [
    [0xffdc98, 0xffd898, 0xf4c088],
    [0xf8c474, 0xf6c080, 0xe8ac7c],
    [0xdc9a4c, 0xe0a068, 0xd89a78],
  ] as const;
  glass.forEach((g, k) => {
    const h = (eave - foot) / 3;
    p.rect(al, ar, foot + k * h, foot + (k + 1) * h, [g[0], g[1], g[2]]);
  });
  p.poly(
    [
      [al, eave],
      [ar, eave],
      [a.x, ridge],
    ],
    [0xbe7c38, 0xc48458, 0xc08a74],
  );
  const PROD: Stages = [0x23402c, 0x33443a, 0x4a4038];
  p.rect(a.x - 0.06, a.x + 0.06, foot, foot + 0.8, [0x3a2618, 0x3a2a26, 0x4a3430]);
  for (const [dx, dyy, r] of [
    [-0.36, 0.72, 0.32],
    [0.38, 0.76, 0.31],
    [0, 1.02, 0.42],
    [0.04, 1.32, 0.26],
  ] as const)
    p.disc(a.x + dx, foot + dyy, r, r * 1.05, PROD);
  const FRAME: Stages = [0x38281f, 0x43303a, 0x553a40];
  for (let k = 0; k <= 6; k++) {
    const x = al + (k / 6) * a.w;
    const y = eave + (ridge - eave) * (1 - Math.abs(x - a.x) / (a.w / 2));
    p.rect(x - 0.025, x + 0.025, foot, y, FRAME);
  }
  p.rect(al, ar, eave - 0.03, eave + 0.03, FRAME);
  for (const s of [-1, 1] as const) {
    const e = a.x + (s * a.w) / 2;
    p.poly(
      s < 0
        ? [
            [e - 0.08, eave - 0.03],
            [a.x, ridge],
            [a.x, ridge + 0.13],
            [e - 0.08, eave + 0.1],
          ]
        : [
            [a.x, ridge],
            [e + 0.08, eave - 0.03],
            [e + 0.08, eave + 0.1],
            [a.x, ridge + 0.13],
          ],
      FRAME,
    );
  }
  // The bank in front of it all, down behind the sill.
  p.rect(x0, x1, bottom, foot + 0.02, [0x0f1628, 0x2c2440, 0x4c3240]);
  return p.build();
}

function skyMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { night: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute vec4 c0;
      attribute vec4 c1;
      attribute vec4 c2;
      uniform float night;
      varying vec4 vColor;
      void main() {
        vColor = night < 1.0 ? mix(c0, c1, night) : mix(c1, c2, night - 1.0);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec4 vColor;
      void main() {
        gl_FragColor = vColor;
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}
