import * as THREE from 'three';
import { LEVELS } from '../../../sim/levels';
import type { RoleId } from '../../../sim/roles';
import type { PlayerId } from '../../../sim/state';
import { LEVEL_LOOKS, DEFAULT_LOOK } from '../../mapLook';
import { atmosphereFor } from '../atmosphere';
import { type Character, applyPose, createDeveloper, disposeCharacter } from '../Characters';
import { type KitMaterials, type Model, kitMaterials } from '../kit';
import { createLights, dressScene } from '../look';
import { buildMap } from '../MapView';
import { type Pose, playerPose, strideHz } from '../pose';
import { garageScene } from '../scenes/garage';
import { boxStack, catLoaf, familyCar, mower } from '../setDressing/suburb';
import { type Stage, disposeTree } from '../stage';
import { GROUND_Y, Surroundings } from '../surroundings';
import { ticketModel } from '../ticketModels';
import {
  bigCheque,
  createMom,
  dinnerClock,
  laptop,
  movingBox,
  planBoard,
  prodCutting,
  yottaSign,
} from './props';
import type { ActorPose, Prop, Shot, Spot, Vec } from './shots';

/** Who plays a founder: the player, dressed for their role. */
export interface CastMember {
  playerId: PlayerId;
  roleId: RoleId;
}

/** The level the story is filmed in: Mom's garage. */
const FILM_LEVEL = 'garage';
/** How long people walk and the car rolls (`move`) once a picture shows. */
const MOVE_MS = 3200;
/** How high the car's roof is, for the cat. */
const CAR_ROOF = 0.98;
/** Where the car stands when a shot doesn't say (as `scenes/garage.ts` parks it). */
const CAR_PARKED: NonNullable<Shot['car']> = { at: [-1.8, GROUND_Y, 3.1], yaw: Math.PI + 0.21 };
const SKY = ['#6f7cc4', '#d59ab0', '#ffbf86', '#ffd9a0'] as const;
const HAZE = { color: 0xd9a08a, near: 22, far: 70 };

/**
 * Mom's garage as a film set: the level's own world at golden hour, without
 * the round, with the players' characters, Mom and the props each `Shot`
 * asks for. One set films every picture; only what a shot shows is visible
 * while it is drawn. Drawn on the shared stage canvas, like the renderers.
 */
export class StorySet {
  private readonly world = new THREE.Scene();
  private readonly materials = kitMaterials();
  private readonly surroundings: Surroundings;
  private readonly key = new THREE.DirectionalLight(0xffe0c0, 1.6);
  private readonly car = new THREE.Group();
  private readonly cat: THREE.Object3D;
  private readonly mom: Character;
  private readonly people = new Map<string, Character>();
  /** Built on first use; `kind:n` for the nth of its kind in a shot. */
  private readonly props = new Map<string, THREE.Group>();
  private cast: readonly CastMember[] = [];

  constructor(private readonly stage: Stage) {
    const level = LEVELS.find((l) => l.id === FILM_LEVEL);
    if (!level) throw new Error(`No level ${FILM_LEVEL}`);
    const look = LEVEL_LOOKS[FILM_LEVEL] ?? DEFAULT_LOOK;
    const atmosphere = atmosphereFor(look.scene);
    dressScene(this.world, stage.renderer, atmosphere);
    this.world.background = eveningSky();
    this.world.fog = new THREE.Fog(HAZE.color, HAZE.near, HAZE.far);
    // The car and its cat move from shot to shot, and nobody mows through a close-up.
    const scene = garageScene(level.map);
    const loose = new Set([familyCar, catLoaf, mower]);
    this.surroundings = new Surroundings(level.map, undefined, {
      ...scene,
      pieces: scene.pieces.filter((p) => !loose.has(p.piece)),
      people: scene.people.filter((p) => p.pose !== 'mowing'),
    });
    this.cat = piece(catLoaf.model(0), this.materials);
    this.cat.position.set(0.05, CAR_ROOF, -0.1);
    this.cat.rotation.y = 0.5;
    this.car.add(piece(familyCar.model(0), this.materials), this.cat);
    this.mom = createMom(this.materials);
    this.world.add(
      ...createLights(level.map, atmosphere),
      buildMap(level.map, look).root,
      this.surroundings.root,
      this.key,
      this.key.target,
      this.car,
      this.mom.root,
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
    for (const prop of this.props.values()) prop.visible = false;
    const counts = new Map<string, number>();
    for (const prop of shot.props ?? []) {
      const n = counts.get(prop.what) ?? 0;
      counts.set(prop.what, n + 1);
      const group = this.prop(prop.what, n);
      group.position.set(...prop.at);
      group.rotation.set(0, prop.yaw ?? 0, 0);
      group.scale.setScalar(prop.size ?? 1);
    }
    this.cast.forEach((member, i) => {
      const person = this.people.get(castKey(member));
      const spot = shot.founders[i];
      if (!person) return;
      person.root.visible = spot !== undefined;
      if (spot) this.place(person, spot, i, moved, timeMs);
    });
    this.mom.root.visible = shot.mom !== undefined;
    if (shot.mom) this.place(this.mom, shot.mom, 5, moved, timeMs);
    const { at, yaw, move } = shot.car ?? CAR_PARKED;
    this.car.position.set(...along(at, move, moved));
    this.car.rotation.set(0, yaw, move && moved < 1 ? Math.sin(timeMs / 90) * 0.008 : 0);
    this.cat.scale.setScalar(1 + Math.sin(timeMs / 600) * 0.02);
    this.surroundings.update(timeMs, true);
    this.stage.render(this.world, view.deltaMs);
  }

  destroy(): void {
    for (const person of this.people.values()) disposeCharacter(person);
    this.people.clear();
    disposeCharacter(this.mom);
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
    if (!spot.holds) return;
    // In both hands, out in front.
    const held = this.prop(spot.holds === 'box' ? 'held-box' : 'held-sign', 0);
    const reach = spot.holds === 'box' ? 0.5 : 0.52;
    held.position.set(
      person.root.position.x + Math.sin(spot.yaw) * reach,
      person.root.position.y + (spot.holds === 'box' ? 0.62 : 0.22),
      person.root.position.z + Math.cos(spot.yaw) * reach,
    );
    held.rotation.set(0, spot.yaw, 0);
    held.scale.setScalar(spot.holds === 'box' ? 1.15 : 0.72);
  }

  private prop(kind: Prop['what'] | 'held-box' | 'held-sign', n: number): THREE.Group {
    const key = `${kind}:${n}`;
    let group = this.props.get(key);
    if (!group) {
      group = PROPS[kind](this.materials);
      this.props.set(key, group);
      this.world.add(group);
    }
    group.visible = true;
    return group;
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

const PROPS: Record<
  Prop['what'] | 'held-box' | 'held-sign',
  (materials: KitMaterials) => THREE.Group
> = {
  sign: yottaSign,
  'held-sign': yottaSign,
  'held-box': movingBox,
  plan: planBoard,
  prod: prodCutting,
  laptop,
  clock: dinnerClock,
  cheque: bigCheque,
  boxes: (m) => piece(boxStack.model(0), m),
  tickets: ticketPile,
};

function piece(model: Model, materials: KitMaterials): THREE.Group {
  const group = new THREE.Group();
  for (const [geometry, material] of [
    [model.body, materials.body],
    [model.glow, materials.glow],
    [model.glass, materials.glass],
  ] as const) {
    if (!geometry?.getAttribute('position')) continue;
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = material === materials.body;
    group.add(mesh);
  }
  return group;
}

/** Three requests, not quite straight. */
function ticketPile(materials: KitMaterials): THREE.Group {
  const group = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const mesh = new THREE.Mesh(ticketModel('feature').body, materials.body);
    mesh.position.set(Math.sin(i * 2.3) * 0.03, i * 0.075, Math.cos(i * 1.7) * 0.02);
    mesh.rotation.y = Math.sin(i * 3.1) * 0.22;
    mesh.castShadow = true;
    group.add(mesh);
  }
  return group;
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
    case 'arms':
      hands(0.46, 0.08, 0.36);
      break;
  }
  return pose;
}

/** Peach at the horizon up to lavender. */
function eveningSky(): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const sky = ctx.createLinearGradient(0, 0, 0, 256);
    [0, 0.45, 0.75, 1].forEach((stop, i) => {
      sky.addColorStop(stop, SKY[i] ?? SKY[0]);
    });
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 4, 256);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
