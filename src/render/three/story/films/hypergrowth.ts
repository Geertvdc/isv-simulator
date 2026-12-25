import { LIFT_CHIME_TICKS } from '../../../../sim/balance';
import { createDerek } from '../cast';
import type { Actor, ActorPose, Holdable, LevelFilm, OtherSpot, Shot } from '../types';
import { STARTERS, seatedStarter } from './scaleUpCast';
import {
  BALLOON,
  TICKET,
  TOTE,
  UMBRELLA,
  everybodysDesk,
  flatDesks,
  chuteMouth,
  fallingTicket,
  rain,
  segfault,
} from './scaleUpProps';

/** The pavement lies this far under the ground floor. */
const STREET = -0.46;

/** In the lift they stand on more flat desks. */
const LIFTED = 0.4;

const [curls, bun, quiff, bob, blond, bald, short] = STARTERS as readonly [
  (typeof STARTERS)[number],
  (typeof STARTERS)[number],
  (typeof STARTERS)[number],
  (typeof STARTERS)[number],
  (typeof STARTERS)[number],
  (typeof STARTERS)[number],
  (typeof STARTERS)[number],
];

/** Both hands round an umbrella's handle, or a balloon's ribbon. */
const upright: ActorPose = (pose, seconds) => {
  pose.leftHand = { x: -0.05, y: 0.52, z: 0.34 };
  pose.rightHand = { x: 0.05, y: 0.6, z: 0.34 };
  pose.nod = -0.06 + Math.sin(seconds * 1.4) * 0.03;
};

/** Arms in: there's no room for them. */
const squeezed: ActorPose = (pose, seconds) => {
  pose.leftHand = { x: -0.16, y: 0.46, z: 0.24 };
  pose.rightHand = { x: 0.16, y: 0.46, z: 0.24 };
  pose.nod = -0.12 + Math.sin(seconds * 2) * 0.03;
};

/** One hand out over the hatch beside them. */
const letGo: ActorPose = (pose, seconds) => {
  pose.rightHand = { x: 0.52, y: 0.8 + Math.sin(seconds * 3) * 0.03, z: 0.16 };
  pose.leftHand = { x: -0.32, y: 0.48, z: 0.12 };
  pose.roll = -0.05;
};

/** Hands on their knees. */
const sitting: ActorPose = (pose, seconds) => {
  pose.leftHand = { x: -0.14, y: 0.2, z: 0.36 };
  pose.rightHand = { x: 0.14, y: 0.2, z: 0.36 };
  pose.roll = Math.sin(seconds * 1.2) * 0.03;
};

/** The lift's doors try to shut, and bump, and try again. */
const doorsBump: Shot['round'] = (state, shownMs) => {
  const lift = state.lifts[0];
  if (!lift) return;
  const shut = Math.max(0, Math.sin(shownMs / 420)) * 0.3;
  lift.until = state.tick + LIFT_CHIME_TICKS * (1 - shut);
};

/** Someone on their way in, to the left. */
const queue = (
  who: Actor,
  x: number,
  z: number,
  pose: ActorPose,
  holds: Holdable,
): readonly OtherSpot[] => [
  { who, at: [x, STREET, z], yaw: -0.65, pose, holds, move: [-0.4, 0, 0] },
];

/** Hypergrowth: a rainy spring day, forty new people. */
export const HYPERGROWTH_FILM: LevelFilm = {
  location: {
    sky: ['#6f8094', '#8fa0b0', '#a9b7c2', '#b8c2c8'],
    haze: { color: 0x98a6b2, near: 20, far: 60 },
    key: 0xf6f0e4,
    without: new Set([]),
  },
  page: [
    // Here they come.
    {
      eye: [6.0, 0.75, 18.6],
      target: [6.0, 0.66, 10],
      fov: 30,
      aspect: 2.34,
      key: 1.7,
      founders: [
        { at: [3.75, STREET, 12.9], yaw: 0.6, pose: 'wave' },
        { at: [4.7, STREET, 12.6], yaw: 0.5, pose: 'cheer' },
        { at: [2.98, STREET, 12.35], yaw: 0.6, pose: 'cheer' },
        { at: [4.2, STREET, 12.05], yaw: 0.5, pose: 'wave' },
      ],
      others: [
        ...queue(curls, 6.45, 13.1, 'carry', TOTE),
        ...queue(bun, 7.45, 12.9, upright, UMBRELLA),
        ...queue(quiff, 8.4, 13.1, upright, BALLOON),
        ...queue(bob, 9.3, 12.9, 'carry', TOTE),
        ...queue(bald, 6.95, 12.1, 'carry', TOTE),
        ...queue(blond, 8.05, 12.1, upright, BALLOON),
        ...queue(short, 8.95, 12.1, 'carry', TOTE),
      ],
      props: [{ what: rain, at: [6.2, STREET, 13.5] }],
    },
    // Sitting on the answer.
    {
      eye: [2.95, 1.0, 9.6],
      target: [2.95, 0.88, 4],
      fov: 34,
      aspect: 1.59,
      key: 1.4,
      founders: [
        { at: [3.15, 0, 5.2], yaw: -0.6, pose: 'think' },
        { at: [4.05, 0, 5.4], yaw: -0.6, pose: 'arms' },
        { at: [2.55, 0, 4.3], yaw: -0.2, pose: 'arms' },
        { at: [3.7, 0, 4.4], yaw: -0.4, pose: 'think' },
      ],
      others: [{ who: seatedStarter, at: [1.6, 0.34, 5.65], yaw: 0.35, pose: sitting }],
      props: [{ what: flatDesks, at: [1.85, 0, 5.5], yaw: 0.05 }],
    },
    // Full.
    {
      eye: [5.15, 2.1, 10.1],
      target: [5.15, 1.2, 5],
      fov: 37,
      aspect: 1.81,
      key: 1.4,
      founders: [
        { at: [4.3, 0, 6.2], yaw: 0.5, pose: 'carry', holds: TICKET },
        { at: [3.35, 0, 5.9], yaw: 0.5, pose: 'think' },
        { at: [3.75, 0, 5.2], yaw: 0.5, pose: 'arms' },
        { at: [2.8, 0, 4.9], yaw: 0.6, pose: 'arms' },
      ],
      others: [
        { who: createDerek, at: [6.5, LIFTED, 4.75], yaw: -0.25, pose: 'wave' },
        { who: curls, at: [5.86, LIFTED, 4.7], yaw: -0.05, pose: squeezed },
        { who: bun, at: [7.14, LIFTED, 4.7], yaw: -0.1, pose: squeezed },
        { who: quiff, at: [6.17, LIFTED, 4.15], yaw: 0, pose: squeezed },
        { who: bob, at: [6.83, LIFTED, 4.1], yaw: 0, pose: squeezed },
        { who: bald, at: [5.8, LIFTED, 3.9], yaw: 0, pose: squeezed },
        { who: blond, at: [7.2, LIFTED, 3.9], yaw: 0, pose: squeezed },
      ],
      props: [
        { what: flatDesks, at: [6.5, 0, 4.85], size: 1.35 },
        { what: flatDesks, at: [6.5, 0, 4.0], size: 1.35 },
      ],
      round: doorsBump,
    },
    // Down the chute.
    {
      eye: [20.4, 1.5, 6.15],
      target: [16.3, 1.02, 6.0],
      fov: 34,
      aspect: 2.12,
      key: 1.5,
      founders: [
        { at: [16.2, 0, 6.98], yaw: 1.3, pose: letGo },
        { at: [16.4, 0, 5.0], yaw: 1.7, pose: 'cheer' },
        { at: [16.5, 0, 4.0], yaw: 1.7, pose: 'arms' },
        { at: [15.3, 0.92, 4.4], yaw: 1.5, pose: 'cheer' },
      ],
      props: [
        { what: chuteMouth, at: [16.2, 0, 6.0], yaw: 1.5 },
        { what: flatDesks, at: [15.3, 0, 4.7], yaw: 1.5, size: 1.4 },
        { what: flatDesks, at: [15.3, 0.47, 4.75], yaw: 1.6, size: 1.4 },
        { what: fallingTicket, at: [16.2, 1.12, 6.0], yaw: 1.5, move: [0, -0.4, 0], size: 1.4 },
      ],
    },
  ],
  ending: [
    // One desk, and an idea.
    {
      eye: [18.05, 1.25, 8.6],
      target: [18.05, 0.98, 2],
      fov: 35,
      aspect: 1.9226,
      key: 1.4,
      founders: [
        { at: [18.0, 0, 3.0], yaw: 0.05, pose: 'type' },
        { at: [18.65, 0, 3.0], yaw: -0.1, pose: 'type' },
        { at: [17.3, 0, 3.2], yaw: 0.3, pose: 'think' },
        { at: [19.35, 0, 3.2], yaw: -0.3, pose: 'think' },
      ],
      others: [
        { who: createDerek, at: [16.35, 0, 4.0], yaw: 0.35, pose: 'wave' },
        { who: quiff, at: [17.65, 0, 2.3], yaw: 0.1, pose: squeezed },
        { who: bun, at: [18.35, 0, 2.1], yaw: 0, pose: squeezed },
        { who: bob, at: [19.05, 0, 2.3], yaw: -0.2, pose: squeezed },
        { who: blond, at: [19.75, 0, 2.5], yaw: -0.4, pose: 'carry', holds: TOTE },
      ],
      props: [
        { what: everybodysDesk, at: [18.33, 0, 3.75] },
        { what: segfault, at: [19.35, 0, 3.75], yaw: -0.5, size: 1.1 },
      ],
    },
  ],
};
