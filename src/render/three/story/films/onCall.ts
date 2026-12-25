import type { GameState } from '../../../../sim/state';
import { createRev } from '../cast';
import { segfaultCat } from '../../setDressing/onCall';
import type { ActorPose, LevelFilm, Prop, Vec } from '../types';
import {
  BLANKETS,
  alarm,
  moppyAndCat,
  morning,
  rota,
  snowyWell,
  termSheet,
  trafficGraph,
  wellSnow,
} from './startupProps';

/** Morning in the light wells: over their four openings. */
const MORNING: Prop = { what: morning, at: [9.05, 2.24, -1.44] };

/** The boiler room's floor, outside the server room. */
const FLOOR = -0.44;

/** On the stairs from the lobby, at depth `z`. */
const stairs = (z: number): Vec => [-1.12, -0.46 + (3.5 - z) * 0.62, z];

/** Wet floor behind Moppy: the tiles of its lane, from `from` to `to`. */
function trail(x: number, from: number, to: number): (state: GameState) => void {
  return (state) => {
    for (let z = from; z <= to; z++) state.wet[z * state.level.width + x] = state.tick + 1_000_000;
  };
}

/** Blankets, the morning after. */
const [red, teal, gold, violet] = BLANKETS;
const wrapped = (holds: (typeof BLANKETS)[number] | undefined) => (holds ? { holds } : {});

/** Both hands on their head. */
const aghast: ActorPose = (pose, t) => {
  pose.leftHand = { x: -0.3, y: 1.04, z: 0.06 };
  pose.rightHand = { x: 0.3, y: 1.04, z: 0.06 };
  pose.nod = -0.2;
  pose.roll = Math.sin(t * 2) * 0.03;
};

/** On wet floor, not for long. */
const slipping: ActorPose = (pose, t) => {
  pose.roll = 0.28 + Math.sin(t * 6) * 0.08;
  pose.lean = -0.15;
  pose.leftHand = { x: -0.6, y: 0.95 + Math.sin(t * 9) * 0.07, z: 0.1 };
  pose.rightHand = { x: 0.6, y: 0.7 - Math.sin(t * 9) * 0.07, z: 0.1 };
};

/** Holding the blanket shut. */
const cosy: ActorPose = (pose, t) => {
  pose.leftHand = { x: -0.07, y: 0.55, z: 0.4 };
  pose.rightHand = { x: 0.07, y: 0.52, z: 0.41 };
  pose.nod = Math.sin(t * 1.2) * 0.04;
};

/** On Call: a cold basement at 3 AM. */
export const ON_CALL_FILM: LevelFilm = {
  location: {
    sky: ['#0a0c18', '#12162a', '#1a2038', '#242a40'],
    haze: { color: 0x1a1e2c, near: 7, far: 34 },
    key: 0xe4ecff,
    // Segfault moved to something warmer: see `moppyAndCat`.
    without: new Set([segfaultCat]),
  },
  page: [
    // Down into the cold.
    {
      eye: [-4.6, 1.2, 8.5],
      target: [-1.95, 0.88, 2.6],
      fov: 31,
      aspect: 2.34,
      key: 1.3,
      founders: [
        { at: [-1.0, FLOOR, 4.3], yaw: -0.6, pose: 'arms' },
        { at: stairs(2.7), yaw: -0.5, pose: 'think' },
        { at: [-3.72, FLOOR, 3.3], yaw: 0.1, pose: 'arms' },
        { at: stairs(1.2), yaw: -0.4, pose: 'arms' },
      ],
      props: [
        { what: snowyWell, at: [2.2, 2.2, -1.42] },
        { what: alarm, at: [0, 1.15, 4.6] },
      ],
    },
    // The graph.
    {
      eye: [4.85, 1.2, 12.6],
      target: [4.72, 0.98, 8],
      fov: 39,
      aspect: 1.59,
      key: 1.2,
      founders: [
        { at: [3.55, 0, 8.7], yaw: 0.45, pose: aghast },
        { at: [5.95, 0, 8.7], yaw: -0.45, pose: aghast },
        { at: [2.82, 0, 8.4], yaw: 0.5, pose: 'think' },
        { at: [6.7, 0, 8.4], yaw: -0.5, pose: aghast },
      ],
      props: [
        { what: trafficGraph, at: [4.75, 0, 8.2], size: 0.88 },
        { what: alarm, at: [4.15, 1.35, 8.2] },
      ],
    },
    // Moppy, from where Moppy sees it.
    {
      eye: [3.65, 0.6, 10.45],
      target: [3.6, 0.76, 5],
      fov: 38,
      aspect: 1.81,
      key: 1.3,
      round: trail(4, 2, 8),
      founders: [
        { at: [3.95, 0, 6.1], yaw: 0.1, pose: slipping },
        { at: [2.35, 0, 6.5], yaw: 0.5, pose: aghast },
        { at: [1.55, 0, 6.2], yaw: 0.5, pose: 'arms' },
        { at: [2.9, 0, 5.9], yaw: 0.4, pose: 'cheer' },
      ],
      props: [{ what: moppyAndCat, at: [3.9, 0, 7.6], yaw: -0.15, move: [0, 0, 0.5] }],
    },
    // Everybody points.
    {
      eye: [14.2, 1.25, 13.0],
      target: [14.2, 0.88, 7],
      fov: 32,
      aspect: 2.12,
      key: 1.3,
      founders: [
        {
          at: [14.55, 0, 8.5],
          yaw: 0.35,
          pose: (pose) => {
            pose.rightHand = { x: 0.56, y: 0.78, z: 0.22 };
          },
        },
        {
          at: [16.2, 0, 8.5],
          yaw: -0.35,
          pose: (pose) => {
            pose.leftHand = { x: -0.56, y: 0.78, z: 0.22 };
          },
        },
        { at: [15.28, 0, 7.6], yaw: 0, pose: 'think' },
        { at: [16.07, 0, 7.4], yaw: -0.2, pose: 'arms' },
      ],
      others: [{ who: createRev, at: [12.25, 0, 8.6], yaw: 0.35, pose: 'think' }],
      props: [
        { what: rota, at: [13.38, 0, 8.0], yaw: 0.05 },
        { what: moppyAndCat, at: [15.12, 0, 9.0], yaw: -0.5 },
        { what: wellSnow, at: [9.05, 1.5, -1.75] },
      ],
    },
  ],
  ending: [
    // The morning after.
    {
      eye: [9.0, 1.7, 13.0],
      target: [9.0, 0.97, 8],
      fov: 34,
      aspect: 1.9226,
      key: 1.6,
      round: (state) => {
        for (let x = 4; x <= 7; x++) state.wet[9 * state.level.width + x] = state.tick + 1_000_000;
      },
      founders: [
        { at: [7.45, 0, 8.3], yaw: 0.35, pose: cosy, ...wrapped(red) },
        { at: [10.55, 0, 8.3], yaw: -0.35, pose: cosy, ...wrapped(teal) },
        { at: [6.5, 0, 8.0], yaw: 0.4, pose: cosy, ...wrapped(gold) },
        { at: [11.5, 0, 8.0], yaw: -0.4, pose: cosy, ...wrapped(violet) },
      ],
      props: [
        MORNING,
        { what: termSheet, at: [9.0, 0, 7.9] },
        { what: moppyAndCat, at: [7.95, 0, 9.0], yaw: 1.1, move: [0.7, 0, 0] },
      ],
    },
  ],
};
