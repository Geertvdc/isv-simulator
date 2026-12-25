import type { Shot } from './shots';

/** The camera work of Down the Hall's part of the story (the words are in `content.ts`). */

/** The quay lies this far under the works' floor. */
const QUAY = -0.46;

export const DOWN_THE_HALL_PAGE: readonly Shot[] = [
  // Along the canal, with everything they own.
  {
    eye: [12, 0.9, 16],
    target: [12, 1.05, 5],
    fov: 24,
    aspect: 2.34,
    key: 1.5,
    founders: [
      { at: [11.4, QUAY, 7.6], yaw: 0.9, pose: 'carry', holds: 'sign', move: [0.5, 0, 0] },
      { at: [10.0, QUAY, 7.4], yaw: 0.9, pose: 'carry', holds: 'box', move: [0.5, 0, 0] },
      { at: [13.2, QUAY, 7.4], yaw: 0.3, pose: 'cheer' },
      { at: [9.0, QUAY, 7.2], yaw: 0.8, pose: 'wave' },
    ],
    rev: { at: [14.6, QUAY, 7.5], yaw: -0.4, pose: 'think' },
  },
  // The first hire has one rule.
  {
    eye: [5.75, 1.2, 7.4],
    target: [5.75, 0.88, 2],
    fov: 30,
    aspect: 1.59,
    key: 1.4,
    founders: [
      { at: [6.3, 0, 3.2], yaw: -0.7, pose: 'think' },
      { at: [7.15, 0, 2.7], yaw: -0.7, pose: 'arms' },
      { at: [4.35, 0, 2.6], yaw: 0.8, pose: 'think' },
      { at: [5.75, 0, 1.9], yaw: 0, pose: 'arms' },
    ],
    rev: { at: [5.15, 0, 3.4], yaw: 0.3, pose: 'arms' },
  },
  // All the way down the hall.
  {
    eye: [5.0, 2.2, 4.5],
    target: [12, 0.35, 3.7],
    fov: 30,
    aspect: 1.81,
    key: 1.4,
    founders: [
      { at: [9.2, 0, 4.55], yaw: 1.5, pose: 'carry', holds: 'box', move: [0.7, 0, 0] },
      { at: [10.7, 0, 4.5], yaw: 1.5, pose: 'arms', move: [0.7, 0, 0] },
      { at: [12.1, 0, 4.5], yaw: 1.5, pose: 'arms', move: [0.7, 0, 0] },
      { at: [13.2, 0, 4.0], yaw: 1.5, pose: 'arms' },
    ],
    tenant: { at: [11.6, 0, 3.4], yaw: -1.35, pose: 'carry', holds: 'mat', move: [-1.3, 0, 0] },
    props: [{ what: 'printout', at: [8.68, 0.74, 2.56], size: 1.1 }],
  },
  // Two at the review desk.
  {
    eye: [16.4, 1.45, 8.6],
    target: [16.4, 0.85, 3.5],
    fov: 32,
    aspect: 2.12,
    key: 1.4,
    founders: [
      { at: [15.55, 0, 3.9], yaw: 0, pose: 'type' },
      { at: [16.62, 0, 3.9], yaw: 0, pose: 'type' },
      { at: [18.0, 0, 3.2], yaw: -0.5, pose: 'think' },
      { at: [18.3, 0, 4.6], yaw: -0.8, pose: 'arms' },
    ],
    rev: { at: [14.7, 0, 4.0], yaw: 0.5, pose: 'arms' },
  },
];

/** The mail that starts the next chapter. */
export const DOWN_THE_HALL_ENDING: readonly Shot[] = [
  {
    eye: [4.15, 1.3, 8.35],
    target: [4.15, 1.0, 3],
    fov: 39,
    aspect: 1.9226,
    key: 1.5,
    founders: [
      { at: [5.5, 0, 4.0], yaw: -0.3, pose: 'cheer' },
      { at: [6.5, 0, 3.7], yaw: -0.4, pose: 'cheer' },
      { at: [5.95, 0, 2.6], yaw: -0.3, pose: 'cheer' },
      { at: [6.95, 0, 2.7], yaw: -0.4, pose: 'cheer' },
    ],
    rev: { at: [2.0, 0, 4.1], yaw: 0.3, pose: 'think' },
    props: [
      { what: 'email', at: [3.8, 0, 2.9] },
      { what: 'cat', at: [3.1, 0.56, 5], yaw: 0.6, size: 0.9 },
    ],
  },
];
