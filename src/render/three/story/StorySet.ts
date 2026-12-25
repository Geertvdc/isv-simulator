import * as THREE from 'three';
import { LEVELS, type Level } from '../../../sim/levels';
import type { RoleId } from '../../../sim/roles';
import { withoutReorgTiles } from '../../../sim/reorgs';
import { type GameState, type PlayerId, createGame } from '../../../sim/state';
import { beltsStopped } from '../../../sim/campus';
import { LEVEL_LOOKS, DEFAULT_LOOK } from '../../mapLook';
import { atmosphereFor } from '../atmosphere';
import { type Character, applyPose, createDeveloper, disposeCharacter } from '../Characters';
import { kitMaterials } from '../kit';
import { createLights, dressScene } from '../look';
import { type MapView, buildMap } from '../MapView';
import { Mechanics } from '../Mechanics';
import { type Pose, playerPose, strideHz } from '../pose';
import { ROOMS } from '../rooms';
import { SCENES } from '../scenes';
import { catLoaf, familyCar } from '../setDressing/suburb';
import { type Stage, disposeTree } from '../stage';
import { Surroundings } from '../surroundings';
import { reachSleeves } from './cast';
import { piece } from './props';
import type { Actor, ActorPose, Location, Prop, PropMaker, Shot, Spot, Vec } from './types';

/** Who plays a founder: the player, dressed for their role. */
export interface CastMember {
  playerId: PlayerId;
  roleId: RoleId;
}

/** How long people walk and the car rolls (`move`) once a picture shows. */
const MOVE_MS = 3200;
/** How high the car's roof is, for the cat. */
const CAR_ROOF = 0.98;
/** How long a thrown thing flies, and how long until the next one. */
const TOSS_MS = 900;
const TOSS_EVERY_MS = 1900;

/**
 * A level as a film set: its own world without the round, with the players'
 * characters, the rest of the story's cast and the props each `Shot` asks
 * for. One set films every picture; only what a shot shows is visible while
 * it is drawn. The level's machines stand as a quiet round has them. Drawn on the shared stage canvas, like the renderers.
 */
export class StorySet {
  private readonly world = new THREE.Scene();
  private readonly materials = kitMaterials();
  private readonly surroundings: Surroundings;
  private readonly key: THREE.DirectionalLight;
  private readonly car = new THREE.Group();
  private readonly cat: THREE.Object3D;
  private readonly level: Level;
  private readonly mapView: MapView;
  private readonly mechanics: Mechanics;
  /** Each shot's own round, which its `round` poses. */
  private readonly rounds = new Map<Shot, GameState>();
  private readonly people = new Map<string, Character>();
  /** Built on first use; the nth is for the nth of its kind in a shot. */
  private readonly others = new Map<Actor, Character[]>();
  private readonly props = new Map<PropMaker, THREE.Group[]>();
  private cast: readonly CastMember[] = [];

  constructor(
    private readonly stage: Stage,
    levelId: string,
    readonly location: Location,
  ) {
    const level = LEVELS.find((l) => l.id === levelId);
    if (!level) throw new Error(`Nowhere to film ${levelId}`);
    this.level = level;
    this.key = new THREE.DirectionalLight(location.key, 1.6);
    const look = LEVEL_LOOKS[levelId] ?? DEFAULT_LOOK;
    const atmosphere = atmosphereFor(look.scene);
    dressScene(this.world, stage.renderer, atmosphere);
    this.world.background = skyTexture(location.sky);
    const { haze } = location;
    this.world.fog = new THREE.Fog(haze.color, haze.near, haze.far);
    const scene = SCENES[look.scene ?? '']?.(level.map);
    this.surroundings = new Surroundings(
      level.map,
      undefined,
      scene && {
        ...scene,
        pieces: scene.pieces.filter((p) => !location.without.has(p.piece)),
        people: scene.people.filter((p) => p.pose !== 'mowing'),
      },
    );
    this.cat = piece(catLoaf.model(0), this.materials);
    this.cat.position.set(0.05, CAR_ROOF, -0.1);
    this.cat.rotation.y = 0.5;
    this.car.add(piece(familyCar.model(0), this.materials), this.cat);
    this.mapView = buildMap(withoutReorgTiles(level.map), look);
    this.mechanics = new Mechanics(this.world, level.map, ROOMS[look.walls]);
    this.world.add(
      ...createLights(level.map, atmosphere),
      this.mapView.root,
      this.surroundings.root,
      this.key,
      this.key.target,
      this.car,
    );
  }

  /** Who plays the founders, by join order. */
  setCast(cast: readonly CastMember[]): void {
    this.cast = cast;
    const keep = new Set(cast.map(castKey));
    for (const [key, person] of this.people) {
      if (keep.has(key)) continue;
      this.world.remove(person.root);
      disposeCharacter(person);
      this.people.delete(key);
    }
    for (const member of cast) {
      const key = castKey(member);
      if (this.people.has(key)) continue;
      const person = createDeveloper(member.playerId, this.materials, member.roleId);
      this.people.set(key, person);
      this.world.add(person.root);
    }
  }

  /**
   * Draws `shot` over the whole stage canvas, of `width` by `height` CSS
   * pixels, so that its composed frame just fits. `shownMs` is how long the
   * picture has been on screen: people walk in during its first moments.
   */
  draw(
    shot: Shot,
    view: { width: number; height: number; shownMs: number; timeMs: number; deltaMs: number },
  ): void {
    const { timeMs, shownMs } = view;
    this.stage.resize(view.width, view.height);
    this.aim(shot, view.width / view.height);
    const moved = Math.min(1, Math.max(0, shownMs / MOVE_MS));
    for (const pool of this.props.values()) for (const prop of pool) prop.visible = false;
    for (const pool of this.others.values()) for (const person of pool) person.root.visible = false;
    for (const prop of shot.props ?? []) {
      const group = this.prop(prop.what);
      group.position.set(
        ...(prop.toss ? tossed(prop.at, prop.toss, shownMs) : along(prop.at, prop.move, moved)),
      );
      group.rotation.set(prop.toss ? 0.5 + Math.sin(timeMs / 160) * 0.35 : 0, prop.yaw ?? 0, 0);
      group.scale.setScalar(prop.size ?? 1);
    }
    this.cast.forEach((member, i) => {
      const person = this.people.get(castKey(member));
      const spot = shot.founders[i];
      if (!person) return;
      person.root.visible = spot !== undefined;
      if (spot) this.place(person, spot, i, moved, timeMs);
    });
    shot.others?.forEach((spot, i) => {
      this.place(this.other(spot.who), spot, i + 5, moved, timeMs);
    });
    const car = shot.car ?? this.location.car;
    this.car.visible = car !== undefined;
    if (car) {
      const { at, yaw, move } = car;
      this.car.position.set(...along(at, move, moved));
      this.car.rotation.set(0, yaw, move && moved < 1 ? Math.sin(timeMs / 90) * 0.008 : 0);
    }
    this.cat.scale.setScalar(1 + Math.sin(timeMs / 600) * 0.02);
    const state = this.roundOf(shot);
    shot.round?.(state, shownMs);
    this.mechanics.sync(
      { state, renderPos: () => undefined, renderManagerPos: () => undefined },
      timeMs,
    );
    this.mapView.update(timeMs, beltsStopped(state));
    this.surroundings.update(timeMs, true);
    this.stage.render(this.world, view.deltaMs);
  }

  destroy(): void {
    for (const person of this.people.values()) disposeCharacter(person);
    this.people.clear();
    for (const pool of this.others.values()) pool.forEach(disposeCharacter);
    this.others.clear();
    this.mechanics.destroy();
    this.surroundings.destroy();
    this.stage.forget(this.world);
    if (this.world.background instanceof THREE.Texture) this.world.background.dispose();
    disposeTree(this.world);
    this.world.clear();
  }

  private aim(shot: Shot, aspect: number): void {
    this.key.intensity = shot.key;
    this.key.position.set(shot.eye[0] + 3, shot.eye[1] + 3, shot.eye[2]);
    this.key.target.position.set(...shot.target);
    const cam = this.stage.camera;
    cam.clearViewOffset();
    cam.up.set(0, 1, 0);
    cam.position.set(...shot.eye);
    cam.lookAt(...shot.target);
    cam.fov = fitFov(shot.fov, shot.aspect, aspect);
    cam.aspect = aspect;
    cam.near = 0.1;
    cam.far = 200;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }

  private place(person: Character, spot: Spot, i: number, moved: number, timeMs: number): void {
    const walking = spot.move !== undefined && moved < 1;
    person.root.position.set(...along(spot.at, spot.move, moved));
    person.root.rotation.y = spot.yaw;
    applyPose(person, actorPose(spot.pose, (i * 0.37) % 1, timeMs, walking));
    reachSleeves(person);
    if (!spot.holds) return;
    // In both hands, out in front.
    const held = this.prop(spot.holds.make);
    const { reach, lift, size } = spot.holds;
    held.position.set(
      person.root.position.x + Math.sin(spot.yaw) * reach,
      person.root.position.y + lift,
      person.root.position.z + Math.cos(spot.yaw) * reach,
    );
    held.rotation.set(0, spot.yaw, 0);
    held.scale.setScalar(size);
  }

  private roundOf(shot: Shot): GameState {
    let state = this.rounds.get(shot);
    if (!state) {
      state = createGame(this.level, 1, [1]);
      this.rounds.set(shot, state);
    }
    return state;
  }

  /** The next one of its kind that this shot doesn't show yet. */
  private prop(make: PropMaker): THREE.Group {
    const pool = this.props.get(make) ?? [];
    this.props.set(make, pool);
    let group = pool.find((g) => !g.visible);
    if (!group) {
      group = make(this.materials);
      pool.push(group);
      this.world.add(group);
    }
    group.visible = true;
    return group;
  }

  private other(who: Actor): Character {
    const pool = this.others.get(who) ?? [];
    this.others.set(who, pool);
    let person = pool.find((p) => !p.root.visible);
    if (!person) {
      person = who(this.materials);
      pool.push(person);
      this.world.add(person.root);
    }
    person.root.visible = true;
    return person;
  }
}

/**
 * The vertical field of view (degrees) at which a frame of `aspect` shows all
 * of a shot composed with `fov` for `composed`: a taller frame widens it.
 */
export function fitFov(fov: number, composed: number, aspect: number): number {
  if (aspect >= composed) return fov;
  const half = Math.tan((fov * Math.PI) / 360) * (composed / aspect);
  return (Math.atan(half) * 360) / Math.PI;
}

function castKey(member: CastMember): string {
  return `${member.playerId}:${member.roleId}`;
}

function along(at: Vec, move: Vec | undefined, share: number): Vec {
  if (!move) return at;
  return [at[0] + move[0] * share, at[1] + move[1] * share, at[2] + move[2] * share];
}

/** Where something flying from `at` is: off, there, and a moment later the next one. */
function tossed(at: Vec, { to, high }: NonNullable<Prop['toss']>, shownMs: number): Vec {
  const share = Math.min(1, (shownMs % TOSS_EVERY_MS) / TOSS_MS);
  const [x, y, z] = along(at, [to[0] - at[0], to[1] - at[1], to[2] - at[2]], share);
  return [x, y + Math.sin(share * Math.PI) * high, z];
}

/** Bigger gestures than a round ever needs: the camera is close. */
function actorPose(kind: ActorPose, phase: number, timeMs: number, walking: boolean): Pose {
  const t = timeMs / 1000 + phase * 5;
  const pose = playerPose(
    {
      speed: walking ? 0.45 : 0,
      fullSpeed: 1,
      carrying: kind === 'carry',
      working: kind === 'type',
      dashing: false,
      windUp: 0,
      shovedMs: null,
      phase,
      stride: walking ? (t * strideHz(0.45, 1) * Math.PI * 2) % (Math.PI * 2) : 0,
    },
    timeMs,
  );
  if (kind === 'idle' || kind === 'type' || kind === 'carry') return pose;
  pose.gesture = true;
  if (typeof kind === 'function') {
    kind(pose, t);
    return pose;
  }
  const hands = (y: number, z: number, x: number): void => {
    pose.leftHand = { x: -x, y, z };
    pose.rightHand = { x, y, z };
  };
  switch (kind) {
    case 'push':
      hands(0.66 + Math.sin(t * 9) * 0.01, 0.46, 0.2);
      pose.lean = 0.38;
      pose.nod = 0.12;
      break;
    case 'cheer': {
      const hop = Math.abs(Math.sin(t * 4));
      hands(1.12 + hop * 0.06, 0.08, 0.4);
      pose.bob = hop * 0.09;
      pose.nod = -0.18;
      break;
    }
    case 'wave':
      pose.rightHand = { x: 0.46 + Math.sin(t * 7) * 0.07, y: 1.08, z: 0.1 };
      pose.roll = 0.04;
      break;
    case 'offer':
      hands(0.52, 0.42, 0.2);
      pose.lean = 0.06;
      pose.nod = Math.sin(t * 1.7) * 0.04;
      break;
    case 'think':
      pose.rightHand = { x: 0.14, y: 0.66, z: 0.3 };
      pose.nod = -0.1 + Math.sin(t * 1.3) * 0.03;
      pose.roll = -0.05;
      break;
    case 'present':
      // Both hands on something wide beside them, held up for the picture.
      hands(0.5, 0.34, 0.26);
      pose.nod = -0.06 + Math.sin(t * 1.7) * 0.03;
      pose.bob = Math.abs(Math.sin(t * 2)) * 0.02;
      break;
    case 'throw':
      // One arm up after it.
      pose.rightHand = { x: 0.24, y: 1.02 + Math.sin(t * 3) * 0.03, z: 0.3 };
      pose.lean = 0.14;
      break;
    case 'catch':
      hands(0.86 + Math.sin(t * 5) * 0.04, 0.36, 0.26);
      pose.nod = -0.2;
      pose.bob = Math.abs(Math.sin(t * 5)) * 0.03;
      break;
    case 'arms':
      hands(0.46, 0.08, 0.36);
      break;
  }
  return pose;
}

/** `colors` from the top of the sky to the horizon. */
function skyTexture(colors: readonly string[]): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const sky = ctx.createLinearGradient(0, 0, 0, 256);
    [0, 0.45, 0.75, 1].forEach((stop, i) => {
      sky.addColorStop(stop, colors[i] ?? '#ffffff');
    });
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 4, 256);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
