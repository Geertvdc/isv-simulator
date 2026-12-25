import * as THREE from 'three';
import { LEVELS } from '../../../sim/levels';
import type { RoleId } from '../../../sim/roles';
import type { PlayerId } from '../../../sim/state';
import { LEVEL_LOOKS, DEFAULT_LOOK } from '../../mapLook';
import { atmosphereFor } from '../atmosphere';
import {
  type Character,
  applyPose,
  createDeveloper,
  createExtra,
  disposeCharacter,
} from '../Characters';
import { type KitMaterials, type Model, kitMaterials } from '../kit';
import { createLights, dressScene } from '../look';
import { buildMap } from '../MapView';
import { type Pose, playerPose, strideHz } from '../pose';
import { SCENES } from '../scenes';
import { courierVan, hazardLamp, parcelCage } from '../setDressing/businessPark';
import type { SetPiece } from '../setDressing/shared';
import { boxStack, catLoaf, familyCar, mower } from '../setDressing/suburb';
import { type Stage, disposeTree } from '../stage';
import { GROUND_Y, Surroundings } from '../surroundings';
import { ticketModel } from '../ticketModels';
import {
  type StoryPerson,
  bigCheque,
  createMom,
  createRev,
  dinnerClock,
  investorEmail,
  laptop,
  movingBox,
  planBoard,
  prodCutting,
  reachSleeves,
  reviewScroll,
  wallQuote,
  yogaMat,
  yottaPrintout,
  yottaSign,
} from './props';
import type { ActorPose, Prop, Shot, Spot, Vec } from './shots';

/** Who plays a founder: the player, dressed for their role. */
export interface CastMember {
  playerId: PlayerId;
  roleId: RoleId;
}

/** What filming in a level changes about its world. */
interface Location {
  /** The sky, from the top down to the horizon. */
  sky: readonly string[];
  haze: { color: number; near: number; far: number };
  /** The camera-side key light's color. */
  key: number;
  /** Pieces of the level's world that stay away: they'd stand in a picture, or a shot moves them. */
  without: ReadonlySet<SetPiece>;
  /** Where the family car stands when a shot doesn't say; none leaves it out. */
  car?: NonNullable<Shot['car']>;
}

/** The levels the story is filmed in, by id. */
const LOCATIONS: Readonly<Record<string, Location>> = {
  // Golden hour. The car and its cat move from shot to shot, and nobody mows through a close-up.
  garage: {
    sky: ['#6f7cc4', '#d59ab0', '#ffbf86', '#ffd9a0'],
    haze: { color: 0xd9a08a, near: 22, far: 70 },
    key: 0xffe0c0,
    without: new Set([familyCar, catLoaf, mower]),
    // As `scenes/garage.ts` parks it.
    car: { at: [-1.8, GROUND_Y, 3.1], yaw: Math.PI + 0.21 },
  },
  // A crisp Monday morning. The courier isn't here yet.
  'open-plan': {
    sky: ['#7fb2e4', '#b4d4ee', '#dce9f2', '#eef0ea'],
    haze: { color: 0xc4d4e0, near: 26, far: 80 },
    key: 0xfff4e4,
    without: new Set([courierVan, hazardLamp, parcelCage]),
  },
  // The evening sets in over the canal.
  'scale-up': {
    sky: ['#5a5a9c', '#c98a94', '#f0a878', '#f4b878'],
    haze: { color: 0x8a6f92, near: 24, far: 75 },
    key: 0xffdcb4,
    without: new Set([catLoaf]),
  },
};
/** The crew lines up in front of Mom's garage, whatever they go on to play. */
export const CREW_LOCATION = 'garage';
/** How long people walk and the car rolls (`move`) once a picture shows. */
const MOVE_MS = 3200;
/** How high the car's roof is, for the cat. */
const CAR_ROOF = 0.98;
/** How long a thrown thing flies, and how long until the next one. */
const TOSS_MS = 900;
const TOSS_EVERY_MS = 1900;

/**
 * A level as a film set: its own world without the round, with the players'
 * characters, the rest of the story's cast and the props each `Shot` asks for. One set films every picture; only what a shot shows is visible
 * while it is drawn. Drawn on the shared stage canvas, like the renderers.
 */
export class StorySet {
  private readonly world = new THREE.Scene();
  private readonly materials = kitMaterials();
  private readonly surroundings: Surroundings;
  private readonly key: THREE.DirectionalLight;
  private readonly location: Location;
  private readonly car = new THREE.Group();
  private readonly cat: THREE.Object3D;
  private readonly mom: StoryPerson;
  private readonly rev: StoryPerson;
  private readonly tenant: Character;
  private readonly people = new Map<string, Character>();
  /** Built on first use; `kind:n` for the nth of its kind in a shot. */
  private readonly props = new Map<string, THREE.Group>();
  private cast: readonly CastMember[] = [];

  constructor(
    private readonly stage: Stage,
    readonly levelId: string,
  ) {
    const level = LEVELS.find((l) => l.id === levelId);
    const location = LOCATIONS[levelId];
    if (!level || !location) throw new Error(`Nowhere to film ${levelId}`);
    this.location = location;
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
    this.mom = createMom(this.materials);
    this.rev = createRev(this.materials);
    this.tenant = createExtra(3, this.materials);
    this.world.add(
      ...createLights(level.map, atmosphere),
      buildMap(level.map, look).root,
      this.surroundings.root,
      this.key,
      this.key.target,
      this.car,
      this.mom.root,
      this.rev.root,
      this.tenant.root,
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
      group.position.set(...(prop.toss ? tossed(prop.at, prop.toss, shownMs) : prop.at));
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
    for (const [person, spot, i] of [
      [this.mom, shot.mom, 5],
      [this.rev, shot.rev, 6],
      [this.tenant, shot.tenant, 7],
    ] as const) {
      person.root.visible = spot !== undefined;
      if (spot) this.place(person, spot, i, moved, timeMs);
    }
    reachSleeves(this.mom);
    reachSleeves(this.rev);
    const car = shot.car ?? this.location.car;
    this.car.visible = car !== undefined;
    if (car) {
      const { at, yaw, move } = car;
      this.car.position.set(...along(at, move, moved));
      this.car.rotation.set(0, yaw, move && moved < 1 ? Math.sin(timeMs / 90) * 0.008 : 0);
    }
    this.cat.scale.setScalar(1 + Math.sin(timeMs / 600) * 0.02);
    this.surroundings.update(timeMs, true);
    this.stage.render(this.world, view.deltaMs);
  }

  destroy(): void {
    for (const person of this.people.values()) disposeCharacter(person);
    this.people.clear();
    for (const person of [this.mom, this.rev, this.tenant]) disposeCharacter(person);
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
    const held = this.prop(`held-${spot.holds}`, i);
    const { reach, lift, size } = HELD[spot.holds];
    held.position.set(
      person.root.position.x + Math.sin(spot.yaw) * reach,
      person.root.position.y + lift,
      person.root.position.z + Math.cos(spot.yaw) * reach,
    );
    held.rotation.set(0, spot.yaw, 0);
    held.scale.setScalar(size);
  }

  private prop(kind: PropName, n: number): THREE.Group {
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

/** Where something flying from `at` is: off, there, and a moment later the next one. */
function tossed(at: Vec, { to, high }: NonNullable<Prop['toss']>, shownMs: number): Vec {
  const share = Math.min(1, (shownMs % TOSS_EVERY_MS) / TOSS_MS);
  const [x, y, z] = along(at, [to[0] - at[0], to[1] - at[1], to[2] - at[2]], share);
  return [x, y + Math.sin(share * Math.PI) * high, z];
}

type Held = NonNullable<Spot['holds']>;
type PropName = Prop['what'] | `held-${Held}`;

/** How far in front of whoever holds it, how high, and how big. */
const HELD: Record<Held, { reach: number; lift: number; size: number }> = {
  box: { reach: 0.5, lift: 0.62, size: 1.15 },
  sign: { reach: 0.52, lift: 0.22, size: 0.72 },
  mat: { reach: 0.42, lift: 0.6, size: 1 },
};

const PROPS: Record<PropName, (materials: KitMaterials) => THREE.Group> = {
  sign: yottaSign,
  'held-sign': yottaSign,
  'held-box': movingBox,
  'held-mat': yogaMat,
  quote: wallQuote,
  review: reviewScroll,
  email: investorEmail,
  printout: yottaPrintout,
  cat: (m) => piece(catLoaf.model(0), m),
  ticket: (m) => tickets(m, 1),
  plan: planBoard,
  prod: prodCutting,
  laptop,
  clock: dinnerClock,
  cheque: bigCheque,
  boxes: (m) => piece(boxStack.model(0), m),
  tickets: (m) => tickets(m, 3),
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

/** A pile of `count` requests, not quite straight. */
function tickets(materials: KitMaterials, count: number): THREE.Group {
  const group = new THREE.Group();
  for (let i = 0; i < count; i++) {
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
