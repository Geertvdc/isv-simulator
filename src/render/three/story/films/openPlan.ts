import { createMom, createRev } from '../cast';
import {
  BOX,
  SIGN,
  movingBoxes,
  oneTicket,
  prodCutting,
  reviewScroll,
  sleepingCat,
  wallQuote,
} from '../props';
import { courierVan, hazardLamp, parcelCage } from '../../setDressing/businessPark';
import type { LevelFilm } from '../types';

/** The car park lies this far under the unit's floor. */
const STREET = -0.46;

/** Open Plan Office: a crisp Monday morning at Unit 4. */
export const OPEN_PLAN_FILM: LevelFilm = {
  location: {
    sky: ['#7fb2e4', '#b4d4ee', '#dce9f2', '#eef0ea'],
    haze: { color: 0xc4d4e0, near: 26, far: 80 },
    key: 0xfff4e4,
    without: new Set([courierVan, hazardLamp, parcelCage]),
  },
  page: [
    // Mom drops them off with the last boxes, in front of the block.
    {
      eye: [3.0, 0.9, 17.2],
      target: [2.8, 0.75, 8],
      fov: 26,
      aspect: 2.34,
      key: 1.6,
      founders: [
        { at: [3.3, STREET, 10.2], yaw: 0.7, pose: 'carry', holds: SIGN, move: [0.5, 0, 0] },
        { at: [4.7, STREET, 10.0], yaw: 0.6, pose: 'carry', holds: BOX, move: [0.5, 0, 0] },
        { at: [6.3, STREET, 9.8], yaw: -0.3, pose: 'cheer' },
        { at: [-1.9, STREET, 9.6], yaw: 0.4, pose: 'wave' },
      ],
      others: [{ who: createMom, at: [2.2, STREET, 10.4], yaw: 0.4, pose: 'wave' }],
      car: { at: [0.1, STREET, 10.2], yaw: -Math.PI / 2 },
    },
    // The carpet.
    {
      eye: [3.2, 1.7, 8.4],
      target: [3.2, 0.5, 3.6],
      fov: 34,
      aspect: 1.59,
      key: 1.2,
      founders: [
        { at: [3.2, 0, 4.4], yaw: 0, pose: 'cheer' },
        { at: [4.4, 0, 3.9], yaw: -0.2, pose: 'arms' },
        { at: [2.3, 0, 3.2], yaw: 0.2, pose: 'cheer' },
        { at: [5.3, 0, 3.2], yaw: -0.3, pose: 'cheer' },
      ],
      props: [
        { what: movingBoxes, at: [1.95, 0, 4.4], yaw: 0.3 },
        { what: sleepingCat, at: [1.85, 0.62, 4.4], yaw: 0.6, size: 0.9 },
      ],
    },
    // What the walls would have cost.
    {
      eye: [11.2, 1.3, 8.2],
      target: [11.2, 0.98, 3],
      fov: 35,
      aspect: 1.81,
      key: 1.2,
      founders: [
        { at: [11.55, 0, 3.7], yaw: -0.3, pose: 'arms' },
        { at: [12.6, 0, 3.6], yaw: -0.5, pose: 'think' },
        { at: [8.95, 0, 3.5], yaw: 0.4, pose: 'think' },
        { at: [13.55, 0, 3.5], yaw: -0.5, pose: 'arms' },
      ],
      props: [
        { what: wallQuote, at: [10.3, 0, 3.3], yaw: 0.12 },
        { what: prodCutting, at: [12.1, 0, 4.7], size: 1.4 },
      ],
    },
    // Over the desks.
    {
      eye: [7.1, 1.7, 9.6],
      target: [7.1, 0.85, 4],
      fov: 33,
      aspect: 2.12,
      key: 1.2,
      founders: [
        { at: [5.4, 0, 4.9], yaw: 1.2, pose: 'throw' },
        { at: [9.0, 0, 4.7], yaw: -1.2, pose: 'catch' },
        { at: [4.55, 0, 3.7], yaw: 1.2, pose: 'cheer' },
        { at: [9.75, 0, 3.6], yaw: -1.2, pose: 'cheer' },
      ],
      props: [
        {
          what: oneTicket,
          at: [5.8, 1.1, 5.0],
          toss: { to: [8.6, 0.95, 4.8], high: 0.7 },
        },
      ],
    },
  ],
  ending: [
    {
      eye: [3.9, 1.2, 7.4],
      target: [3.9, 0.9, 2],
      fov: 37,
      aspect: 1.9226,
      key: 1.3,
      founders: [
        { at: [4.65, 0, 3.0], yaw: -0.5, pose: 'think' },
        { at: [5.6, 0, 2.9], yaw: -0.5, pose: 'arms' },
        { at: [1.45, 0, 2.6], yaw: 0.5, pose: 'think' },
        { at: [6.35, 0, 2.4], yaw: -0.5, pose: 'think' },
      ],
      others: [{ who: createRev, at: [2.35, 0, 3.0], yaw: 0.2, pose: 'present' }],
      props: [{ what: reviewScroll, at: [3.35, 0, 3.2], yaw: 0.05 }],
    },
  ],
};
