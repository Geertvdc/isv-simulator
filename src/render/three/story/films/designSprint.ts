import type { Pose } from '../../pose';
import {
  createBackEnder,
  createDesigner,
  createFrontEnder,
  createPixelPusher,
  createSysadmin,
  crossed,
} from './bigTechCast';
import { brickWall, buttonDrawing, cardboardWall, giantPencil, tippingRack } from './bigTechProps';
import type { Holdable, LevelFilm } from '../types';

const PENCIL: Holdable = { make: giantPencil, reach: 0.4, lift: 0.62, size: 1 };

/** An elbow on something that turns out to be a drawing. */
const leanOn = (pose: Pose, seconds: number): void => {
  pose.roll = 0.16 + Math.sin(seconds * 5) * 0.015;
  pose.leftHand = { x: -0.5, y: 0.86, z: 0.12 };
  pose.rightHand = { x: 0.52, y: 0.8 + Math.sin(seconds * 9) * 0.05, z: 0.12 };
  pose.nod = -0.1;
};

/** Design Sprint: a cardboard office on a workshop's floor. */
export const DESIGN_SPRINT_FILM: LevelFilm = {
  location: {
    // Over the paper sky is the workshop's own dark.
    sky: ['#2e2c36', '#413e4a', '#57535f', '#6a6470'],
    haze: { color: 0x57535f, near: 24, far: 70 },
    key: 0xfff0dc,
    without: new Set(),
  },
  page: [
    // Walking into the set.
    {
      eye: [8.9, 2.3, 14.2],
      target: [9.25, 1.0, 4],
      fov: 22,
      aspect: 2.34,
      key: 1.4,
      founders: [
        { at: [7.2, 0, 6.5], yaw: 0.7, pose: 'cheer', move: [0.6, 0, 0] },
        { at: [8.7, 0, 6.6], yaw: 0.4, pose: 'arms', move: [0.6, 0, 0] },
        { at: [6.2, 0, 6.0], yaw: 0.6, pose: 'cheer' },
        { at: [10.2, 0, 6.6], yaw: 0, pose: 'think' },
      ],
    },
    // The server rack gives.
    {
      eye: [12.35, 1.15, 7.0],
      target: [13.0, 0.88, 1.5],
      fov: 32,
      aspect: 1.59,
      key: 1.4,
      founders: [
        { at: [13.0, 0, 3.0], yaw: 0.15, pose: leanOn },
        { at: [13.95, 0, 2.7], yaw: -0.4, pose: 'cheer' },
        { at: [11.3, 0, 2.2], yaw: 0.4, pose: 'think' },
        { at: [14.5, 0, 1.8], yaw: -0.4, pose: 'cheer' },
      ],
      props: [{ what: tippingRack, at: [12.3, 0, 2.9] }],
    },
    // A button, drawn first.
    {
      eye: [4.8, 1.25, 5.0],
      target: [2.6, 0.88, 1.0],
      fov: 42,
      aspect: 1.81,
      key: 1.4,
      founders: [
        { at: [3.85, 0, 2.15], yaw: -0.05, pose: 'carry', holds: PENCIL },
        { at: [4.75, 0, 1.75], yaw: -0.1, pose: 'think' },
        { at: [3.25, 0, 0.95], yaw: 0.1, pose: 'cheer' },
        { at: [4.15, 0, 1.0], yaw: 0.2, pose: 'cheer' },
      ],
      others: [{ who: createDesigner, at: [1.15, 0, 2.3], yaw: 0.8, pose: 'arms' }],
      props: [{ what: buttonDrawing, at: [2.35, 0, 1.6], yaw: 0.5, size: 1.08 }],
    },
    // The revolving door.
    {
      eye: [1.95, 1.25, 10.4],
      target: [1.95, 0.85, 5],
      fov: 33,
      aspect: 2.12,
      key: 1.4,
      founders: [
        { at: [2.0, 0, 5.28], yaw: 0.2, pose: 'arms' },
        { at: [0.55, 0, 6.2], yaw: 0.6, pose: 'think' },
        { at: [4.1, 0, 6.2], yaw: -0.6, pose: 'arms' },
        { at: [4.95, 0, 6.0], yaw: -0.6, pose: 'arms' },
      ],
      round: (state, shownMs) => {
        state.tick = Math.floor(shownMs * 0.06);
        const first = state.players[0];
        if (first) first.pos = { x: 2, y: 5 + Math.sin(shownMs / 700) * 0.05 };
      },
    },
  ],
  ending: [
    // Two camps, two walls, and the garage's own sign in its case between them.
    {
      eye: [7.1, 1.5, 12.2],
      target: [7.1, 0.98, 5],
      fov: 35,
      aspect: 1.9226,
      key: 1.4,
      founders: [
        { at: [6.65, 0, 6.35], yaw: 0.1, pose: 'arms' },
        { at: [7.55, 0, 6.3], yaw: -0.1, pose: 'think' },
        { at: [6.1, 0, 5.8], yaw: 0.1, pose: 'think' },
        { at: [8.15, 0, 5.8], yaw: -0.1, pose: 'arms' },
      ],
      others: [
        { who: createFrontEnder, at: [5.35, 0, 6.4], yaw: -0.45, pose: crossed },
        { who: createBackEnder, at: [8.85, 0, 6.4], yaw: 0.45, pose: crossed },
        { who: createPixelPusher, at: [4.7, 0, 5.85], yaw: -0.35, pose: crossed },
        { who: createSysadmin, at: [9.5, 0, 5.85], yaw: 0.35, pose: crossed },
      ],
      props: [
        { what: cardboardWall, at: [4.2, 0, 5.95], yaw: 0.25 },
        { what: brickWall, at: [10.05, 0, 5.95], yaw: -0.25 },
      ],
    },
  ],
};
