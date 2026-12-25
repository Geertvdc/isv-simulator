import type { GameState } from '../../../../sim/state';
import { createMom, createRev } from '../cast';
import { laptop } from '../props';
import type { ActorPose, LevelFilm } from '../types';
import { INVESTORS } from './startupCast';
import {
  PHONE,
  SWEAT,
  confetti,
  crowd,
  demoDesk,
  haze,
  reservedForMom,
  spotlight,
  tabbyCat,
  viewsWall,
} from './startupProps';

/** The hall's floor lies this far under the stage. */
const HALL = -0.44;

const [first, second, third, fourth] = INVESTORS as [
  (typeof INVESTORS)[number],
  (typeof INVESTORS)[number],
  (typeof INVESTORS)[number],
  (typeof INVESTORS)[number],
];

/** The haze machine's leak, with the dry way round it on the right. */
function leak(state: GameState): void {
  for (const tap of state.taps)
    for (const { index } of tap.zone)
      if (index % state.level.width < 9) state.wet[index] = state.tick + 1_000_000;
}

/** One hand straight up: a question. */
const ask: ActorPose = (pose, t) => {
  pose.rightHand = { x: 0.26, y: 1.2 + Math.sin(t * 5) * 0.03, z: 0.05 };
  pose.leftHand = { x: -0.3, y: 0.36, z: 0.14 };
  pose.roll = -0.04;
};

/** On wet floor, not for long; `side` is the way they're falling. */
const slipping =
  (side: 1 | -1): ActorPose =>
  (pose, t) => {
    const flap = Math.sin(t * 9) * 0.07;
    pose.roll = side * (0.22 + Math.sin(t * 6) * 0.08);
    pose.lean = -0.15;
    pose.leftHand = { x: -0.62, y: 0.82 + side * 0.12 + flap, z: 0.1 };
    pose.rightHand = { x: 0.62, y: 0.82 - side * 0.12 - flap, z: 0.1 };
  };

/** Demo Day: a dark hall and one very bright stage. */
export const DEMO_DAY_FILM: LevelFilm = {
  location: {
    sky: ['#08080f', '#0e0c1c', '#161228', '#1c1630'],
    haze: { color: 0x141024, near: 18, far: 55 },
    key: 0xfff0dc,
    without: new Set(),
  },
  page: [
    // The wall, and them.
    {
      eye: [14.4, 2.3, 15.6],
      target: [14.4, 1.93, 6],
      fov: 26,
      aspect: 2.34,
      key: 1.4,
      founders: [
        { at: [14.35, 0, 6.8], yaw: 0.2, pose: 'arms' },
        { at: [15.55, 0, 6.8], yaw: -0.2, pose: 'think' },
        { at: [13.4, 0, 6.6], yaw: 0.3, pose: 'arms' },
        { at: [16.7, 0, 6.6], yaw: -0.3, pose: 'arms' },
      ],
    },
    // The hall behind them, the bug in front of them.
    {
      eye: [15.6, 1.65, 3.5],
      target: [15.6, 0.7, 8],
      fov: 36,
      aspect: 1.59,
      key: 1.1,
      founders: [
        { at: [16.15, 0, 7.35], yaw: Math.PI, pose: 'type', holds: SWEAT },
        { at: [15.0, 0, 7.35], yaw: Math.PI + 0.35, pose: 'think', holds: SWEAT },
        { at: [16.95, 0, 7.9], yaw: Math.PI - 0.3, pose: 'arms' },
        { at: [14.2, 0, 7.9], yaw: Math.PI + 0.3, pose: 'arms' },
      ],
      props: [
        { what: demoDesk, at: [15.8, 0, 6.5], yaw: Math.PI },
        { what: laptop, at: [15.95, 0.65, 6.6], yaw: Math.PI - 0.2 },
        { what: spotlight, at: [15.6, 0, 7.3], yaw: Math.PI },
        { what: crowd, at: [15.6, HALL, 11.9] },
      ],
    },
    // Hands up in the front row.
    {
      eye: [14.0, 1.6, 16.6],
      target: [14.0, 0.96, 9.6],
      fov: 29.5,
      aspect: 1.81,
      key: 1.2,
      founders: [
        { at: [14.15, 0, 8.6], yaw: 0, pose: 'arms' },
        { at: [15.3, 0, 8.4], yaw: -0.1, pose: 'think' },
        { at: [12.45, 0, 8.0], yaw: 0.2, pose: 'arms' },
        { at: [16.5, 0, 8.2], yaw: -0.2, pose: 'think' },
      ],
      others: [
        { who: createMom, at: [12.42, HALL + 0.24, 11.02], yaw: 0.45, pose: 'wave' },
        { who: first, at: [13.55, HALL, 11.15], yaw: Math.PI, pose: ask },
        { who: second, at: [14.7, HALL, 11.15], yaw: Math.PI, pose: 'cheer' },
        { who: third, at: [15.8, HALL, 11.15], yaw: Math.PI, pose: ask },
        { who: fourth, at: [11.3, HALL, 11.15], yaw: Math.PI, pose: ask },
      ],
      props: [
        { what: reservedForMom, at: [12.42, -0.06, 11.49] },
        { what: tabbyCat, at: [13.02, -0.02, 11.15], yaw: 0.3 },
      ],
    },
    // The puddle.
    {
      eye: [8.55, 1.5, 13.4],
      target: [7.8, 0.76, 6],
      fov: 25,
      aspect: 2.12,
      key: 1.4,
      round: leak,
      founders: [
        {
          at: [7.35, 0, 7.6],
          yaw: 0.5,
          pose: slipping(1),
          move: [0.4, 0, 0],
        },
        { at: [8.2, 0, 6.0], yaw: -0.3, pose: slipping(-1) },
        { at: [7.35, 0, 4.9], yaw: 0.4, pose: 'cheer' },
        { at: [8.75, 0, 4.9], yaw: -0.5, pose: 'cheer' },
      ],
      others: [{ who: createRev, at: [9.12, 0, 8.3], yaw: -0.45, pose: 'think' }],
      props: [{ what: haze, at: [8, 0.7, 4] }],
    },
  ],
  ending: [
    // The wall can't keep up.
    {
      eye: [14.6, 1.75, 12.2],
      target: [14.6, 1.17, 5],
      fov: 28,
      aspect: 1.9226,
      key: 1.5,
      founders: [
        { at: [15.45, 0, 6.9], yaw: -0.3, pose: 'cheer' },
        { at: [16.45, 0, 6.8], yaw: -0.4, pose: 'cheer' },
        { at: [12.6, 0, 6.6], yaw: 0.4, pose: 'cheer' },
        { at: [14.9, 0, 5.9], yaw: 0, pose: 'cheer' },
      ],
      others: [{ who: createMom, at: [14.0, 0, 7.2], yaw: 0.25, pose: 'offer', holds: PHONE }],
      props: [
        { what: viewsWall, at: [14.4, 2.11, -0.5] },
        { what: confetti, at: [14.4, 0, 6] },
      ],
    },
  ],
};
