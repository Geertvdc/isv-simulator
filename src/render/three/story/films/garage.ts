import { createMom } from '../cast';
import {
  BOX,
  SIGN,
  bigCheque,
  dinnerClock,
  laptop,
  movingBoxes,
  planBoard,
  prodCutting,
  ticketPile,
  yottaSign,
} from '../props';
import { catLoaf, familyCar, mower } from '../../setDressing/suburb';
import { GROUND_Y } from '../../surroundings';
import type { LevelFilm } from '../types';

/** The driveway and the street lie this far under the garage's floor. */
const STREET = -0.46;

/** The Garage: late summer, golden hour. */
export const GARAGE_FILM: LevelFilm = {
  location: {
    sky: ['#6f7cc4', '#d59ab0', '#ffbf86', '#ffd9a0'],
    haze: { color: 0xd9a08a, near: 22, far: 70 },
    key: 0xffe0c0,
    without: new Set([familyCar, catLoaf, mower]),
    // As `scenes/garage.ts` parks it.
    car: { at: [-1.8, GROUND_Y, 3.1], yaw: Math.PI + 0.21 },
  },
  page: [
    // Moving in with a box and the company sign, and Mom's car right in the way.
    {
      eye: [2.0, 0.75, 14.4],
      target: [1.4, 0.62, 7],
      fov: 25,
      aspect: 2.34,
      key: 1.8,
      founders: [
        { at: [0.35, STREET, 8.7], yaw: 0.75, pose: 'carry', holds: SIGN, move: [0.55, 0, 0.1] },
        { at: [-1.25, STREET, 8.4], yaw: 0.85, pose: 'carry', holds: BOX, move: [0.55, 0, 0.1] },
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
        { what: laptop, at: [4.0, 0.55, 3.75] },
        { what: laptop, at: [4.75, 0.55, 3.75] },
        { what: prodCutting, at: [2.95, 0.55, 3.8] },
        { what: yottaSign, at: [4.75, 1.55, 0.1], size: 1.25 },
        { what: planBoard, at: [6.4, 0, 2.6], yaw: -0.4, size: 1.05 },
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
      others: [{ who: createMom, at: [3.35, 0, 1.45], yaw: 0.4, pose: 'offer' }],
      props: [
        { what: ticketPile, at: [3.49, 0.53, 1.81], yaw: 0.4 },
        { what: dinnerClock, at: [4.25, 1.72, 0.05], size: 1.25 },
      ],
    },
  ],
  ending: [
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
      others: [{ who: createMom, at: [2.42, STREET, 8.0], yaw: 0.25, pose: 'present' }],
      props: [
        { what: bigCheque, at: [3.57, STREET + 0.3, 8.35] },
        { what: movingBoxes, at: [0.45, STREET, 7.35], yaw: 0.35, size: 1.1 },
      ],
    },
  ],
};
