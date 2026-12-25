import { createRev } from '../cast';
import { beanBag } from '../../setDressing/rooftop';
import type { ActorPose, LevelFilm } from '../types';
import {
  BILL,
  customerCounter,
  featurePile,
  hotfix,
  invitation,
  prodPlanter,
  raisedBalloon,
  skyline,
  snow,
  tabbyCat,
} from './startupProps';

/** The terrace's decking lies this far under the loft's floor. */
const DECK = -0.41;
/** Both hands on the edges of a sheet. */
const holdSheet: ActorPose = (pose) => {
  pose.leftHand = { x: -0.32, y: 0.34, z: 0.41 };
  pose.rightHand = { x: 0.32, y: 0.34, z: 0.41 };
  pose.nod = 0.1;
};
/** One arm still up, after something to their right. */
const tossing: ActorPose = (pose, t) => {
  pose.leftHand = { x: -0.42, y: 1.02 + Math.sin(t * 3) * 0.03, z: 0.18 };
  pose.lean = 0.06;
  pose.roll = 0.06;
};

/** The top of the lift core, where the company's name stands. */
const ROOF = 1.44;

/** Seed Round: blue hour in the winter, launch night. */
export const SEED_ROUND_FILM: LevelFilm = {
  location: {
    sky: ['#18205a', '#3a4a98', '#8a78bc', '#e0a0a8'],
    haze: { color: 0x2c3568, near: 22, far: 70 },
    key: 0xffe2c4,
    without: new Set([beanBag]),
  },
  page: [
    // Up on the roof with their own name.
    {
      eye: [9.75, 3.0, 7.4],
      target: [9.75, 2.56, -1],
      fov: 25,
      aspect: 2.34,
      key: 1.6,
      founders: [
        { at: [6.75, ROOF, -0.95], yaw: 0.35, pose: 'cheer' },
        { at: [12.75, ROOF, -0.95], yaw: -0.35, pose: 'wave' },
        { at: [6.0, ROOF, -1.2], yaw: 0.4, pose: 'arms' },
        { at: [13.45, ROOF, -1.4], yaw: -0.4, pose: 'cheer' },
      ],
      props: [
        { what: skyline, at: [9.7, -0.6, -11] },
        { what: snow, at: [9.7, 0, 0] },
      ],
    },
    // The closing party on the terrace, and what it's costing them.
    {
      eye: [-3.0, 0.95, 10.2],
      target: [-3.1, 0.6, 3],
      fov: 31,
      aspect: 1.59,
      key: 1.6,
      founders: [
        { at: [-2.2, DECK, 5.2], yaw: -0.15, pose: 'cheer' },
        { at: [-3.15, DECK, 4.8], yaw: 0, pose: 'cheer' },
        { at: [-1.5, DECK, 4.5], yaw: -0.3, pose: 'cheer' },
        // Up on the ping-pong table.
        { at: [-2.55, DECK + 0.5, 3.1], yaw: -0.05, pose: 'cheer' },
      ],
      others: [{ who: createRev, at: [-4.05, DECK, 5.5], yaw: 0.25, pose: holdSheet, holds: BILL }],
      props: [
        { what: skyline, at: [-2, -0.6, -11] },
        { what: raisedBalloon, at: [-4.15, DECK + 0.35, 4.0], yaw: 0.15, size: 0.95 },
        { what: snow, at: [-2.5, DECK, 3] },
      ],
    },
    // The counter that never stood still again.
    {
      eye: [2.75, 1.45, 7.4],
      target: [2.75, 1.05, 1.5],
      fov: 37,
      aspect: 1.81,
      key: 1.3,
      founders: [
        { at: [4.6, 0, 2.7], yaw: -0.5, pose: 'cheer' },
        { at: [1.55, 0, 2.7], yaw: 0.6, pose: 'think' },
        { at: [0.75, 0, 2.3], yaw: 0.6, pose: 'cheer' },
        { at: [5.2, 0, 2.4], yaw: -0.6, pose: 'arms' },
      ],
      props: [
        { what: skyline, at: [9.7, -0.6, -11] },
        { what: customerCounter, at: [3.0, 0, 2.0] },
      ],
    },
    // The red one jumps the queue.
    {
      eye: [4.1, 1.5, 12.4],
      target: [2.75, 0.84, 7],
      fov: 27,
      aspect: 2.12,
      key: 1.5,
      founders: [
        { at: [4.2, 0, 7.3], yaw: -0.45, pose: 'offer' },
        { at: [2.05, 0, 7.4], yaw: -0.1, pose: tossing },
        { at: [2.6, 0, 6.0], yaw: 0, pose: 'think' },
        { at: [0.75, 0, 6.3], yaw: 0.4, pose: 'cheer' },
      ],
      props: [
        { what: skyline, at: [2.6, -0.6, -11] },
        { what: featurePile, at: [0.95, 0, 7.7], size: 1.3 },
        {
          what: hotfix,
          at: [1.75, 1.15, 7.7],
          toss: { to: [0.95, 0.72, 7.7], high: 0.5 },
          size: 1.25,
        },
        { what: prodPlanter, at: [3.42, 0, 7.6], yaw: 0.2, size: 1.05 },
        { what: tabbyCat, at: [2.95, 0.56, 9.0], yaw: 0.2 },
      ],
    },
  ],
  ending: [
    // The next stop, in gold.
    {
      eye: [11.4, 2.15, 7.6],
      target: [11.25, 1.08, 2],
      fov: 36,
      aspect: 1.9226,
      key: 1.5,
      founders: [
        { at: [12.27, 0, 3.12], yaw: -0.3, pose: 'present' },
        { at: [13.1, 0, 3.0], yaw: -0.4, pose: 'cheer' },
        { at: [9.05, 0, 3.1], yaw: 0.3, pose: 'cheer' },
        { at: [12.95, 0, 1.6], yaw: -0.2, pose: 'cheer' },
      ],
      others: [{ who: createRev, at: [9.85, 0, 3.0], yaw: 0.25, pose: 'present' }],
      props: [
        { what: skyline, at: [17, -0.6, -11] },
        { what: snow, at: [9.7, 0.6, -5] },
        { what: invitation, at: [11.1, 0.42, 3.3], size: 0.95 },
      ],
    },
  ],
};
