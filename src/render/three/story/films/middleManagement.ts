import { createDerek, createRev } from '../cast';
import { BOX, SIGN } from '../props';
import type { ActorPose, LevelFilm } from '../types';
import { TICKET, blossom, derekPlate, founderDesk, hiringPlan } from './scaleUpProps';

/** Rev has a question. */
const question: ActorPose = (pose, seconds) => {
  pose.leftHand = { x: -0.4, y: 1.12 + Math.sin(seconds * 3) * 0.02, z: 0.08 };
  pose.rightHand = { x: 0.3, y: 0.42, z: 0.14 };
};

/** Middle Management: a spring morning, a whole floor up in a mid-rise. */
export const MIDDLE_MANAGEMENT_FILM: LevelFilm = {
  location: {
    sky: ['#7fb8e8', '#b4d8f0', '#dcebf0', '#f2e4e6'],
    haze: { color: 0xc8d8dc, near: 26, far: 80 },
    key: 0xfff4e4,
    without: new Set([]),
  },
  page: [
    // In with the boxes once more, the blossom outside.
    {
      eye: [10.2, 1.5, 3.0],
      target: [4, 0.66, 1.7],
      fov: 25,
      aspect: 2.34,
      key: 1.5,
      founders: [
        { at: [5.2, 0, 2.5], yaw: 1.3, pose: 'carry', holds: SIGN, move: [0.6, 0, 0] },
        { at: [4.6, 0, 1.2], yaw: 1.3, pose: 'carry', holds: BOX, move: [0.6, 0, 0] },
        { at: [3.2, 0, 1.25], yaw: 1.3, pose: 'cheer' },
        { at: [3.6, 0, 3.15], yaw: 1.2, pose: 'wave' },
      ],
      props: [
        { what: blossom, at: [-2.6, -0.75, 0.2], size: 4 },
        { what: blossom, at: [-3.2, -0.6, 2.2], yaw: 1, size: 4.2 },
        { what: blossom, at: [-2.8, -0.8, 5.0], yaw: 2, size: 4 },
      ],
    },
    // The condition has a face.
    {
      eye: [6.5, 1.3, 6.3],
      target: [6.5, 1.16, 0],
      fov: 35,
      aspect: 1.59,
      key: 1.3,
      founders: [
        { at: [7.15, 0, 1.9], yaw: -0.6, pose: 'carry', holds: BOX },
        { at: [8.15, 0, 1.7], yaw: -0.6, pose: 'arms' },
        { at: [6.12, 0, 0.95], yaw: -0.2, pose: 'think' },
        { at: [7.75, 0, 0.95], yaw: -0.5, pose: 'arms' },
      ],
      others: [{ who: createDerek, at: [5.25, 0, 2.2], yaw: 0.3, pose: 'wave' }],
    },
    // His office, and theirs.
    {
      eye: [6.3, 2.5, 14.6],
      target: [6.3, 0.84, 7],
      fov: 32,
      aspect: 1.81,
      key: 1.4,
      founders: [
        { at: [8.7, 0, 7.7], yaw: 0, pose: 'type' },
        { at: [9.4, 0, 7.7], yaw: -0.1, pose: 'type' },
        { at: [7.7, 0, 8.2], yaw: 0.4, pose: 'think' },
        { at: [6.85, 0, 8.2], yaw: 0.4, pose: 'arms' },
      ],
      others: [{ who: createDerek, at: [5.2, 0, 6.2], yaw: 0.1, pose: 'arms' }],
      props: [
        { what: founderDesk, at: [9.05, 0, 8.4] },
        { what: derekPlate, at: [3.6, 0.28, 7.56] },
      ],
    },
    // A jam behind Derek.
    {
      eye: [13.0, 1.4, 13.9],
      target: [13.0, 0.66, 8],
      fov: 30,
      aspect: 2.12,
      key: 1.3,
      founders: [
        { at: [12.45, 0, 8.8], yaw: 0.95, pose: 'carry', holds: TICKET, move: [0.4, 0, 0] },
        { at: [11.35, 0, 8.7], yaw: 0.95, pose: 'carry', holds: TICKET, move: [0.4, 0, 0] },
        { at: [10.3, 0, 8.6], yaw: 0.95, pose: 'think', move: [0.4, 0, 0] },
        { at: [15.5, 0, 8.4], yaw: -0.6, pose: 'arms' },
      ],
      others: [
        { who: createDerek, at: [13.75, 0, 8.9], yaw: 0.65, pose: 'arms', move: [0.4, 0, 0] },
      ],
    },
  ],
  ending: [
    // Up and to the right.
    {
      eye: [17.75, 1.3, 9.0],
      target: [17.75, 1.05, 2.5],
      fov: 33,
      aspect: 1.9226,
      key: 1.4,
      founders: [
        { at: [18.9, 0, 3.4], yaw: -0.4, pose: 'cheer' },
        { at: [20.1, 0, 2.9], yaw: -0.5, pose: 'think' },
        { at: [20.25, 0, 3.8], yaw: -0.6, pose: 'arms' },
        { at: [19.8, 0, 2.0], yaw: -0.4, pose: 'arms' },
      ],
      others: [
        { who: createDerek, at: [16.4, 0, 3.7], yaw: 0.35, pose: 'offer' },
        { who: createRev, at: [15.42, 0, 2.8], yaw: 0.3, pose: question },
      ],
      props: [{ what: hiringPlan, at: [17.65, 0, 3.0], yaw: 0.02 }],
    },
  ],
};
