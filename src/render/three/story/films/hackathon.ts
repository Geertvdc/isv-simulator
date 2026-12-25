import type { Pose } from '../../pose';
import {
  bigTechTent,
  enterpriseTent,
  garageTent,
  momJudge,
  scaleUpTent,
  startupTent,
} from '../../setDressing/hackathon';
import { catLoaf, familyCar, mower } from '../../setDressing/suburb';
import { createDerek, createMom, createRev } from '../cast';
import { dinnerClock } from '../props';
import {
  createBackEnder,
  createDesigner,
  createFrontEnder,
  createIntern,
  createOtherIntern,
} from './bigTechCast';
import {
  CAT_BOX,
  MARSHMALLOW,
  MARSHMALLOW_LEFT,
  RONNA_SIGN,
  TENTS,
  momsCar,
  risingSun,
} from './bigTechProps';
import type { LevelFilm, Prop } from '../types';

/** The street in front of the garage, as in `garage.ts`. */
const STREET = -0.46;

/** The tents where the hall's scene pitches them, two of them moved up to the fire. */
const HALL_TENTS: readonly Prop[] = (
  [
    [5.0, 5.9, 0.3],
    [-1.5, 6.1, 0.1],
    [21.42, 6.2, -0.06],
    [22.1, 1.5, -0.08],
    [19.45, 0.42, 0],
  ] as const
).flatMap(([x, z, yaw], i) => {
  const what = TENTS[i];
  return what ? [{ what, at: [x, 0, z] as const, yaw }] : [];
});

/** A stick held out over the fire. */
const toast = (pose: Pose, seconds: number): void => {
  pose.leftHand = { x: -0.07, y: 0.56, z: 0.36 };
  pose.rightHand = { x: 0.08, y: 0.5, z: 0.28 };
  pose.lean = 0.06;
  pose.nod = Math.sin(seconds * 1.5) * 0.03;
};

/** Hackathon: one night in the campus's great hall, and one morning in a street. */
export const HACKATHON_FILM: LevelFilm = {
  location: {
    sky: ['#0a1026', '#0e1630', '#141d38', '#1a2442'],
    haze: { color: 0x141d38, near: 26, far: 80 },
    // What lights a face is the fire.
    key: 0xffb070,
    // The real Mom plays the judge, and the tents are props: panel 3 wants them in a row.
    without: new Set([momJudge, garageTent, startupTent, scaleUpTent, enterpriseTent, bigTechTent]),
  },
  page: [
    // Everybody they met on the way, round the fire.
    {
      eye: [10.5, 2.0, 14.6],
      target: [10.5, 0.95, 4],
      fov: 35,
      aspect: 2.34,
      key: 1.7,
      founders: [
        { at: [8.55, 0, 9.4], yaw: 0.3, pose: 'cheer' },
        { at: [7.5, 0, 9.0], yaw: 0.4, pose: 'cheer' },
        { at: [13.35, 0, 9.3], yaw: -0.3, pose: 'cheer' },
        { at: [9.37, 0, 9.2], yaw: 0.2, pose: 'wave' },
      ],
      others: [
        { who: createMom, at: [12.4, 0, 9.5], yaw: -0.2, pose: 'wave' },
        { who: createRev, at: [14.25, 0, 8.9], yaw: -0.3, pose: 'think' },
        { who: createDerek, at: [15.1, 0, 7.6], yaw: -0.4, pose: 'idle' },
        { who: createDesigner, at: [6.0, 0, 7.4], yaw: 0.4, pose: 'cheer' },
        { who: createFrontEnder, at: [7.3, 0, 6.6], yaw: 0.4, pose: 'cheer' },
        { who: createBackEnder, at: [14.0, 0, 6.6], yaw: -0.4, pose: 'cheer' },
      ],
      props: HALL_TENTS,
    },
    // Marshmallows, over every screen they ever owned.
    {
      eye: [10.5, 2.5, 12.0],
      target: [10.5, 0.45, 5.6],
      fov: 30,
      aspect: 1.59,
      key: 1.9,
      founders: [
        { at: [9.42, 0, 8.3], yaw: 0.45, pose: toast, holds: MARSHMALLOW },
        { at: [11.58, 0, 8.3], yaw: -0.45, pose: toast, holds: MARSHMALLOW_LEFT },
        { at: [8.74, 0, 7.5], yaw: 0.5, pose: 'arms' },
        { at: [12.26, 0, 7.5], yaw: -0.5, pose: 'think' },
      ],
      props: HALL_TENTS,
    },
    // Five lanterns in a row, all reviewed.
    {
      eye: [10.2, 2.5, 21.4],
      target: [10.2, 0.95, 14],
      fov: 38,
      aspect: 1.81,
      key: 1.5,
      founders: [
        { at: [8.35, 0, 16.7], yaw: 0.3, pose: 'arms' },
        { at: [9.5, 0, 16.4], yaw: 0.3, pose: 'think' },
        { at: [10.65, 0, 16.4], yaw: 0.1, pose: 'think' },
        { at: [7.22, 0, 15.9], yaw: 0.4, pose: 'arms' },
      ],
      others: [{ who: createRev, at: [12.2, 0, 16.8], yaw: -0.25, pose: 'arms' }],
      props: TENTS.map((what, i) => ({ what, at: [6.1 + i * 2.05, 0, 13.4], size: 0.76 })),
    },
    // The judge has been waiting.
    {
      eye: [18.0, 1.25, 15.4],
      target: [18.0, 0.88, 11],
      fov: 36,
      aspect: 2.12,
      key: 1.7,
      founders: [
        { at: [16.7, 0, 12.0], yaw: 0.5, pose: 'arms' },
        { at: [19.35, 0, 12.0], yaw: -0.5, pose: 'think' },
        { at: [16.05, 0, 11.65], yaw: 0.6, pose: 'think' },
        { at: [20.05, 0, 11.7], yaw: -0.6, pose: 'arms' },
      ],
      others: [{ who: createMom, at: [17.92, 0, 11.85], yaw: 0, pose: 'arms' }],
      props: [{ what: dinnerClock, at: [17.2, 0.94, 11.05], size: 0.95 }, ...HALL_TENTS],
    },
  ],
  ending: [
    // The campaign's very first picture, two years on: other people, another sign, sunrise.
    {
      eye: [1.9, 1.35, 20.0],
      target: [1.9, 0.72, 7],
      fov: 24,
      aspect: 1.9226,
      key: 2.3,
      founders: [
        { at: [2.55, STREET, 12.7], yaw: -2.0, pose: 'wave' },
        { at: [4.35, STREET, 12.6], yaw: -2.1, pose: 'wave' },
        { at: [1.7, STREET, 12.0], yaw: -2.2, pose: 'wave' },
        { at: [4.45, STREET, 10.9], yaw: -2.0, pose: 'wave' },
      ],
      others: [
        {
          who: createIntern,
          at: [0.05, STREET, 8.7],
          yaw: 0.6,
          pose: 'carry',
          holds: RONNA_SIGN,
          move: [0.55, 0, 0.1],
        },
        {
          who: createOtherIntern,
          at: [-1.65, STREET, 8.4],
          yaw: 0.7,
          pose: 'carry',
          holds: CAT_BOX,
          move: [0.55, 0, 0.1],
        },
        { who: createMom, at: [3.45, STREET, 12.4], yaw: -2.1, pose: 'wave' },
      ],
      props: [
        { what: momsCar, at: [3.7, STREET, 7.6], yaw: -Math.PI / 2 },
        { what: risingSun, at: [-10.2, 2.2, -28] },
      ],
    },
  ],
  endingIn: {
    levelId: 'garage',
    location: {
      sky: ['#8aa6dc', '#dcb6d0', '#ffb894', '#ffe09c'],
      haze: { color: 0xf0b8a0, near: 24, far: 75 },
      key: 0xffcf9a,
      without: new Set([familyCar, catLoaf, mower]),
    },
  },
};
