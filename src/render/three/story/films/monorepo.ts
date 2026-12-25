import type { Pose } from '../../pose';
import {
  createBackEnder,
  createFrontEnder,
  createPixelPusher,
  createSysadmin,
  crossed,
  hug,
} from './bigTechCast';
import { BACK_HALF, FRONT_HALF, mergeBoard } from './bigTechProps';
import type { LevelFilm } from '../types';

/** The campus ground lies two storeys under the towers' floor. */
const GROUND = -3;

/** A hand over the eyes: too bright. */
const shield = (pose: Pose, seconds: number): void => {
  pose.rightHand = { x: 0.03, y: 1.17, z: 0.34 };
  pose.leftHand = { x: -0.42, y: 0.62, z: 0.22 };
  pose.lean = -0.06;
  pose.nod = 0.06 + Math.sin(seconds * 1.4) * 0.02;
};

/** Both hands out in front: too dark. */
const grope = (pose: Pose, seconds: number): void => {
  pose.leftHand = { x: -0.24, y: 0.64 + Math.sin(seconds * 1.7) * 0.04, z: 0.46 };
  pose.rightHand = { x: 0.24, y: 0.7 - Math.sin(seconds * 1.7) * 0.04, z: 0.46 };
  pose.nod = -0.08;
};

/** Monorepo: dusk between a white tower and a black one. */
export const MONOREPO_FILM: LevelFilm = {
  location: {
    sky: ['#2e3466', '#6f5f98', '#d08f86', '#f2b67a'],
    haze: { color: 0x7a6690, near: 28, far: 85 },
    key: 0xffe6d0,
    without: new Set(),
  },
  page: [
    // Two towers, two of them.
    {
      eye: [10.5, -1.9, 27],
      target: [10.5, -1.35, 11],
      fov: 29,
      aspect: 2.34,
      key: 1.6,
      founders: [
        { at: [8.75, GROUND, 20.0], yaw: -0.3, pose: 'cheer' },
        { at: [12.25, GROUND, 20.0], yaw: 0.3, pose: 'think' },
        { at: [9.9, GROUND, 19.2], yaw: -0.2, pose: 'wave' },
        { at: [11.3, GROUND, 19.2], yaw: 0.2, pose: 'arms' },
      ],
    },
    // Light mode.
    {
      eye: [3.4, 1.12, 4.45],
      target: [3.4, 0.93, 1],
      fov: 48,
      aspect: 1.59,
      key: 2.2,
      founders: [
        { at: [4.1, 0, 1.95], yaw: -0.25, pose: shield },
        { at: [4.95, 0, 1.5], yaw: -0.35, pose: shield },
        { at: [3.3, 0, 1.2], yaw: 0, pose: shield },
        { at: [1.6, 0, 1.3], yaw: 0.3, pose: shield },
      ],
      others: [{ who: createFrontEnder, at: [2.5, 0, 2.05], yaw: 0.2, pose: crossed }],
    },
    // Dark mode: the same picture the other way round.
    {
      eye: [17.6, 1.12, 4.45],
      target: [17.6, 0.93, 1],
      fov: 48,
      aspect: 1.81,
      key: 0.75,
      founders: [
        { at: [16.9, 0, 1.95], yaw: 0.25, pose: grope },
        { at: [16.05, 0, 1.5], yaw: 0.35, pose: grope },
        { at: [17.7, 0, 1.2], yaw: 0, pose: grope },
        { at: [19.4, 0, 1.3], yaw: -0.3, pose: grope },
      ],
      others: [{ who: createBackEnder, at: [18.5, 0, 2.05], yaw: -0.2, pose: crossed }],
    },
    // Both halves in one room.
    {
      eye: [10.5, 1.5, 10.7],
      target: [10.5, 0.92, 5],
      fov: 36,
      aspect: 2.12,
      key: 1.3,
      founders: [
        { at: [10.1, 0, 6.05], yaw: 0, pose: 'arms' },
        { at: [11.3, 0, 6.05], yaw: -0.2, pose: 'think' },
        { at: [9.2, 0, 5.95], yaw: 0.3, pose: 'arms' },
        { at: [12.15, 0, 5.95], yaw: -0.3, pose: 'think' },
      ],
      others: [
        { who: createFrontEnder, at: [8.75, 0, 7.3], yaw: 0.85, pose: 'carry', holds: FRONT_HALF },
        { who: createBackEnder, at: [12.25, 0, 7.3], yaw: -0.85, pose: 'carry', holds: BACK_HALF },
      ],
    },
  ],
  ending: [
    // One whole day.
    {
      eye: [12.6, 1.2, 11.2],
      target: [12.6, 1.22, 4],
      fov: 36,
      aspect: 1.9226,
      key: 1.4,
      founders: [
        { at: [11.1, 0, 7.4], yaw: 0.3, pose: 'cheer' },
        { at: [14.2, 0, 7.3], yaw: -0.3, pose: 'cheer' },
        { at: [10.2, 0, 6.05], yaw: 0.4, pose: 'cheer' },
        { at: [14.85, 0, 6.2], yaw: -0.4, pose: 'cheer' },
      ],
      others: [
        { who: createFrontEnder, at: [12.3, 0, 7.45], yaw: 0.72, pose: hug },
        { who: createBackEnder, at: [12.93, 0, 7.45], yaw: -0.72, pose: hug },
        { who: createPixelPusher, at: [11.75, 0, 6.7], yaw: 0.2, pose: 'cheer' },
        { who: createSysadmin, at: [13.55, 0, 6.7], yaw: -0.2, pose: 'cheer' },
      ],
      props: [{ what: mergeBoard, at: [12.9, 0, 5.9] }],
    },
  ],
};
