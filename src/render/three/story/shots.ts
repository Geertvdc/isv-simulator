import { MAX_PLAYERS } from '../../../sim/level';
import { DOWN_THE_HALL_ENDING, DOWN_THE_HALL_PAGE } from './downTheHallShots';
import { OPEN_PLAN_ENDING, OPEN_PLAN_PAGE } from './openPlanShots';

/**
 * The camera work of the story: where the camera stands, who is in the
 * picture and what they're doing. Plain data in the level's own grid
 * coordinates (x right, y up, z to the front; a tile is 1), so a picture can
 * be reframed without touching the set (`StorySet`).
 *
 * The founders are whoever joined: the first one or two spots tell the
 * story, the rest find room for players 3 and 4, so every picture has to
 * read with a single founder in it.
 */

export type Vec = readonly [number, number, number];

export type ActorPose =
  | 'idle'
  | 'type'
  | 'carry'
  | 'push'
  | 'cheer'
  | 'wave'
  | 'offer'
  | 'think'
  | 'arms'
  | 'present'
  | 'throw'
  | 'catch';

export interface Spot {
  at: Vec;
  /** Which way they face: 0 is toward +z (the street), radians. */
  yaw: number;
  pose: ActorPose;
  /** Walks this far while the picture is new. */
  move?: Vec;
  holds?: 'box' | 'sign' | 'mat';
}

export type PropKind =
  | 'sign'
  | 'plan'
  | 'prod'
  | 'laptop'
  | 'tickets'
  | 'ticket'
  | 'boxes'
  | 'clock'
  | 'cheque'
  | 'quote'
  | 'review'
  | 'email'
  | 'printout'
  | 'cat';

export interface Prop {
  what: PropKind;
  at: Vec;
  yaw?: number;
  size?: number;
  /** Flies here over and over, in an arc this high. */
  toss?: { to: Vec; high: number };
}

export interface Shot {
  eye: Vec;
  target: Vec;
  /** Vertical field of view in degrees for a frame of `aspect`. */
  fov: number;
  /** Width over height of the frame the shot is composed for; wider or taller frames show more. */
  aspect: number;
  /** The camera-side key light, so faces read against the evening. */
  key: number;
  /** Where the founders stand, by join order. */
  founders: readonly Spot[];
  mom?: Spot;
  /** YOTTA's first hire, who reviews everything. */
  rev?: Spot;
  /** Another tenant, on their way somewhere. */
  tenant?: Spot;
  props?: readonly Prop[];
  /** The family car, off its usual pad, and how far it rolls while the picture is new. */
  car?: { at: Vec; yaw: number; move?: Vec };
}

/** The driveway and the street lie this far under the garage's floor. */
const STREET = -0.46;

/** Where the crew lines up, left to right by join order; an empty spot is still boxes. */
export const CREW_X = [1.12, 2.78, 4.44, 6.1] as const;
const CREW_Z = 7.9;
const BOX_YAW = [0.2, 0, 0.4, -0.3] as const;

const CREW_CAMERA = {
  eye: [3.61, 0.45, 15.6],
  target: [3.61, 0.25, 7],
  fov: 28,
  aspect: 16 / 9,
  key: 2,
} as const satisfies Partial<Shot>;

/**
 * Where line-up spot `i` is across a picture of `aspect`, 0 (left) to 1, for
 * the card under it. A wider picture than the shot's own shows more at the sides.
 */
export function crewSpotX(i: number, aspect: number): number {
  const { eye, fov } = CREW_CAMERA;
  const shown = Math.max(aspect, CREW_CAMERA.aspect);
  const half = Math.tan((fov * Math.PI) / 360) * shown * (eye[2] - CREW_Z);
  return 0.5 + ((CREW_X[i] ?? eye[0]) - eye[0]) / (2 * half);
}

/** The founders in front of Mom's garage: `ready` ones cheer, empty spots are moving boxes. */
export function crewShot(ready: readonly boolean[]): Shot {
  return {
    ...CREW_CAMERA,
    founders: CREW_X.map((x, i) => ({
      at: [x, STREET, CREW_Z],
      yaw: (CREW_CAMERA.eye[0] - x) * 0.06,
      pose: ready[i] ? 'cheer' : i % 2 === 0 ? 'wave' : 'arms',
    })),
    props: [
      { what: 'sign', at: [3.61, 1.05, 6.4], size: 1.5 },
      ...CREW_X.slice(ready.length, MAX_PLAYERS).map((x, i) => ({
        what: 'boxes' as const,
        at: [x, STREET, CREW_Z] as const,
        yaw: BOX_YAW[i + ready.length] ?? 0,
        size: 1.1,
      })),
    ],
  };
}

/** The garage's story page, panel by panel (the words are in `STORY_PAGES`, `content.ts`). */
const GARAGE_PAGE: readonly Shot[] = [
  // Moving in with a box and the company sign, and Mom's car right in the way.
  {
    eye: [2.0, 0.75, 14.4],
    target: [1.4, 0.62, 7],
    fov: 25,
    aspect: 2.34,
    key: 1.8,
    founders: [
      { at: [0.35, STREET, 8.7], yaw: 0.75, pose: 'carry', holds: 'sign', move: [0.55, 0, 0.1] },
      { at: [-1.25, STREET, 8.4], yaw: 0.85, pose: 'carry', holds: 'box', move: [0.55, 0, 0.1] },
      { at: [-2.4, STREET, 8.1], yaw: 0.7, pose: 'wave' },
      { at: [5.6, STREET, 8.2], yaw: -0.4, pose: 'think' },
    ],
    car: { at: [3.7, STREET, 7.6], yaw: -Math.PI / 2 },
  },
  // Evicting the car, cat and all: everyone behind the boot.
  {
    eye: [-4.6, 1.15, 12.4],
    target: [-1.75, 0.45, 7.4],
    fov: 30,
    aspect: 1.59,
    key: 2,
    founders: [
      { at: [-0.1, STREET, 8.05], yaw: -Math.PI / 2, pose: 'push', move: [-0.5, 0, 0] },
      { at: [-0.1, STREET, 7.2], yaw: -Math.PI / 2, pose: 'push', move: [-0.5, 0, 0] },
      { at: [0.7, STREET, 8.05], yaw: -Math.PI / 2, pose: 'push', move: [-0.5, 0, 0] },
      { at: [-2.6, STREET, 6.35], yaw: -0.3, pose: 'cheer' },
    ],
    car: { at: [-1.95, STREET, 7.6], yaw: -Math.PI / 2, move: [-0.5, 0, 0] },
  },
  // The company, its product and its plan.
  {
    eye: [4.35, 1.35, 7.4],
    target: [4.3, 1.02, 2.6],
    fov: 37,
    aspect: 1.81,
    key: 1.4,
    founders: [
      { at: [3.35, 0, 3.0], yaw: 0.25, pose: 'cheer' },
      { at: [4.75, 0, 3.0], yaw: -0.1, pose: 'type' },
      { at: [2.2, 0, 2.7], yaw: 0.45, pose: 'cheer' },
      { at: [5.75, 0, 2.3], yaw: -0.3, pose: 'arms' },
    ],
    props: [
      { what: 'laptop', at: [4.0, 0.55, 3.75] },
      { what: 'laptop', at: [4.75, 0.55, 3.75] },
      { what: 'prod', at: [2.95, 0.55, 3.8] },
      { what: 'sign', at: [4.75, 1.55, 0.1], size: 1.25 },
      { what: 'plan', at: [6.4, 0, 2.6], yaw: -0.4, size: 1.05 },
    ],
  },
  // The first customer, and the deadline.
  {
    eye: [4.75, 1.2, 5.3],
    target: [3.35, 0.98, 1.1],
    fov: 32,
    aspect: 2.12,
    key: 1.8,
    founders: [
      { at: [5.05, 0, 1.35], yaw: -1.35, pose: 'arms' },
      { at: [1.75, 0, 1.85], yaw: 1.5, pose: 'think' },
      { at: [5.85, 0, 1.0], yaw: -1.2, pose: 'think' },
      { at: [1.0, 0, 1.4], yaw: 1.3, pose: 'arms' },
    ],
    mom: { at: [3.35, 0, 1.45], yaw: 0.4, pose: 'offer' },
    props: [
      { what: 'tickets', at: [3.49, 0.53, 1.81], yaw: 0.4 },
      { what: 'clock', at: [4.25, 1.72, 0.05], size: 1.25 },
    ],
  },
];

/** Moving out: the cheque, as big as Mom, and the first boxes on the street. */
const GARAGE_ENDING: readonly Shot[] = [
  {
    eye: [3.7, 0.8, 14.2],
    target: [3.7, 0.72, 7],
    fov: 31,
    aspect: 1.9226,
    key: 1.9,
    founders: [
      { at: [4.72, STREET, 8.0], yaw: -0.25, pose: 'present' },
      { at: [5.72, STREET, 7.9], yaw: -0.3, pose: 'cheer' },
      { at: [1.2, STREET, 7.6], yaw: 0.3, pose: 'cheer' },
      { at: [6.72, STREET, 7.5], yaw: -0.4, pose: 'cheer' },
    ],
    mom: { at: [2.42, STREET, 8.0], yaw: 0.25, pose: 'present' },
    props: [
      { what: 'cheque', at: [3.57, STREET + 0.3, 8.35] },
      { what: 'boxes', at: [0.45, STREET, 7.35], yaw: 0.35, size: 1.1 },
    ],
  },
];

/** The pictures after a first win, by level id (the words are in `STORY_ENDINGS`). */
export const ENDING_SHOTS: Readonly<Record<string, readonly Shot[]>> = {
  garage: GARAGE_ENDING,
  'open-plan': OPEN_PLAN_ENDING,
  'scale-up': DOWN_THE_HALL_ENDING,
};

/** The story pages by level id; a level without one goes straight to its briefing. */
export const STORY_SHOTS: Readonly<Record<string, readonly Shot[]>> = {
  garage: GARAGE_PAGE,
  'open-plan': OPEN_PLAN_PAGE,
  'scale-up': DOWN_THE_HALL_PAGE,
};
