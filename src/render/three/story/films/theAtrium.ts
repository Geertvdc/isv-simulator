import { createMom, createRev } from '../cast';
import { BOX, oneTicket } from '../props';
import type { Pose } from '../../pose';
import { createArtDirector, createDesigner } from './bigTechCast';
import { ROLLS, carExhibit, markerBin, rethinkSheet } from './bigTechProps';
import type { Holdable, LevelFilm } from '../types';

/** The campus lawn and the atrium's lobby lie this far under the wings' floor. */
const LAWN = -1.6;
const LOBBY = -2.4;
/** The top of the mail belts. */
const BELT = 0.5;

const TICKET: Holdable = { make: oneTicket, reach: 0.4, lift: 0.56, size: 1 };

/** Walking against a belt that never stops: they get nowhere. */
const treadmill = (pose: Pose, seconds: number): void => {
  pose.walk = 1;
  pose.stride = (seconds * 11) % (Math.PI * 2);
  pose.bob = Math.abs(Math.sin(pose.stride)) * 0.05;
  pose.lean = 0.16;
  const swing = Math.sin(pose.stride) * 0.2;
  pose.leftHand = { x: -0.34, y: 0.62, z: 0.14 + swing };
  pose.rightHand = { x: 0.34, y: 0.62, z: 0.14 - swing };
};

/** Over a railing, looking down. */
const lookDown = (pose: Pose): void => {
  pose.lean = 0.2;
  pose.nod = 0.3;
  pose.leftHand = { x: -0.24, y: 0.5, z: 0.36 };
  pose.rightHand = { x: 0.24, y: 0.5, z: 0.36 };
};

/** The Atrium: an autumn morning on MONOLITH's old campus. */
export const THE_ATRIUM_FILM: LevelFilm = {
  location: {
    sky: ['#7ea6d8', '#b9cde0', '#eadfca', '#f4dfb8'],
    haze: { color: 0xd8d0bc, near: 26, far: 80 },
    key: 0xfff0d8,
    without: new Set(),
  },
  page: [
    // On the lawn with the first box, and the logo they beat half gone from the roof.
    {
      eye: [16.4, -1.0, 1.4],
      target: [15.7, 0.66, -4],
      fov: 60,
      aspect: 2.34,
      key: 1.5,
      founders: [
        { at: [15.0, LAWN, -1.4], yaw: 0.5, pose: 'carry', holds: BOX, move: [0.5, 0, 0] },
        { at: [16.6, LAWN, -1.3], yaw: 0.3, pose: 'cheer' },
        { at: [18.0, LAWN, -1.5], yaw: -0.3, pose: 'cheer' },
        { at: [14.2, LAWN, -1.9], yaw: 0.4, pose: 'wave' },
      ],
    },
    // Mom finds her car, on a plinth.
    {
      eye: [10.6, -0.95, 10.6],
      target: [10.6, -1.59, 7.4],
      fov: 53,
      aspect: 1.59,
      key: 1.5,
      founders: [
        { at: [11.9, LOBBY, 8.3], yaw: -0.45, pose: 'arms' },
        { at: [9.75, LOBBY, 5.6], yaw: 0.1, pose: 'cheer' },
        { at: [11.4, LOBBY, 5.5], yaw: -0.1, pose: 'wave' },
        { at: [10.55, LOBBY, 5.3], yaw: 0, pose: 'cheer' },
      ],
      others: [{ who: createMom, at: [9.33, LOBBY, 8.3], yaw: 0.4, pose: 'cheer' }],
      props: [{ what: carExhibit, at: [10.7, LOBBY, 7.55], yaw: 0.08, size: 0.85 }],
    },
    // One on each belt, going nowhere.
    {
      eye: [10.5, 1.9, 11.4],
      target: [10.6, 0.8, 4],
      fov: 30,
      aspect: 1.81,
      key: 1.4,
      founders: [
        { at: [9.9, BELT, 7], yaw: 0.95, pose: treadmill, holds: TICKET },
        { at: [11.6, BELT, 3], yaw: -0.9, pose: treadmill },
        { at: [12.0, BELT, 7], yaw: 0.5, pose: treadmill },
        { at: [10.6, BELT, 3], yaw: -0.9, pose: treadmill },
      ],
    },
    // The skybridge.
    {
      eye: [8.4, 3.7, 9.2],
      target: [10.7, -0.3, 4],
      fov: 33,
      aspect: 2.12,
      key: 1.4,
      founders: [
        { at: [10.0, 0, 5], yaw: 0.2, pose: 'carry', holds: TICKET, move: [0.35, 0, 0] },
        { at: [11.5, 0, 5.05], yaw: -0.2, pose: lookDown },
        { at: [12.9, 0, 4.9], yaw: -0.5, pose: 'think' },
        { at: [13.05, 0, 5.95], yaw: -0.6, pose: 'arms' },
      ],
      others: [{ who: createRev, at: [8.5, 0, 5.2], yaw: 0.05, pose: 'arms' }],
    },
  ],
  ending: [
    {
      eye: [4.4, 1.2, 9.3],
      target: [4.4, 0.98, 3],
      fov: 36,
      aspect: 1.9226,
      key: 1.4,
      founders: [
        { at: [6.1, 0, 4.4], yaw: -0.5, pose: 'think' },
        { at: [7.05, 0, 4.3], yaw: -0.5, pose: 'arms' },
        { at: [5.7, 0, 3.0], yaw: -0.3, pose: 'think' },
        { at: [7.16, 0, 3.1], yaw: -0.3, pose: 'think' },
      ],
      others: [
        { who: createDesigner, at: [2.0, 0, 4.6], yaw: 0.25, pose: 'present' },
        { who: createArtDirector, at: [4.75, 0, 4.4], yaw: 0, pose: 'carry', holds: ROLLS },
      ],
      props: [
        { what: rethinkSheet, at: [3.2, 0, 4.4], yaw: 0.05 },
        { what: markerBin, at: [5.42, 0, 4.9] },
      ],
    },
  ],
};
