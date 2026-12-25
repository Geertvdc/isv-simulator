import { createDerek } from '../cast';
import type { ActorPose, LevelFilm, Shot } from '../types';
import { FLOOR_STARTERS, STARTERS, createSecondManager, seatedStarter } from './scaleUpCast';
import {
  LAP_LAPTOP,
  TICKET,
  bookingKiosk,
  coneDesk,
  lowLocker,
  plantDesk,
  segfault,
  stairsClosed,
  towerToLet,
} from './scaleUpProps';

type Starter = (typeof STARTERS)[number];
const [, floorBun, floorQuiff, , floorBlond] = FLOOR_STARTERS as readonly Starter[] &
  readonly [Starter, Starter, Starter, Starter, Starter];
const [, , , bob] = STARTERS as readonly Starter[] & readonly [Starter, Starter, Starter, Starter];

/** Typing on their own lap. */
const lapTyping: ActorPose = (pose, seconds) => {
  const tap = Math.sin(seconds * 14) * 0.015;
  pose.leftHand = { x: -0.13, y: 0.26 + tap, z: 0.36 };
  pose.rightHand = { x: 0.13, y: 0.26 - tap, z: 0.36 };
  pose.nod = 0.1;
};

/** One arm out over what's behind them. */
const lookAtThat: ActorPose = (pose, seconds) => {
  pose.rightHand = { x: 0.52, y: 1.06 + Math.sin(seconds * 2.4) * 0.03, z: -0.05 };
  pose.leftHand = { x: -0.34, y: 0.48, z: 0.1 };
  pose.nod = -0.1;
};

/**
 * The lift stands open on the ground floor. In every picture: the doors of
 * the one film set take a moment to open, and the page draws all four at once.
 */
const liftIsHere: Shot['round'] = (state) => {
  const lift = state.lifts[0];
  if (!lift) return;
  lift.at = lift.stops.length - 1;
  lift.dir = -1;
  lift.phase = 'open';
  lift.until = state.tick + 600;
};

/** Hot Desking: a spring Friday afternoon, three floors and no desks. */
export const HOT_DESKING_FILM: LevelFilm = {
  location: {
    sky: ['#7f9cc8', '#b4bcd0', '#e4ccb8', '#f0d2a8'],
    haze: { color: 0xbfb8b4, near: 22, far: 70 },
    key: 0xffe6c8,
    without: new Set([]),
  },
  page: [
    // Wherever it's flat.
    {
      eye: [9.9, 1.6, 14.6],
      target: [9.9, 0.8, 8.5],
      fov: 28,
      aspect: 2.34,
      key: 1.5,
      founders: [
        { at: [9.0, 0, 8.6], yaw: 0.1, pose: 'type' },
        { at: [10.7, 0, 8.6], yaw: -0.1, pose: 'type' },
        { at: [8.1, 0, 8.0], yaw: 0.3, pose: 'think' },
        { at: [11.6, 0, 8.0], yaw: -0.3, pose: 'arms' },
      ],
      others: [
        { who: seatedStarter, at: [7.1, 0.5, 8.75], yaw: 0.3, pose: lapTyping, holds: LAP_LAPTOP },
        { who: floorBun, at: [9.9, 0, 9.0], yaw: 0, pose: lapTyping, holds: LAP_LAPTOP },
        { who: floorQuiff, at: [11.75, 0, 9.2], yaw: -0.3, pose: lapTyping, holds: LAP_LAPTOP },
        { who: floorBlond, at: [12.65, 0, 8.9], yaw: -0.4, pose: lapTyping, holds: LAP_LAPTOP },
      ],
      props: [
        { what: lowLocker, at: [7.2, 0, 8.6], yaw: 0.2 },
        { what: segfault, at: [7.65, 0.5, 8.5], yaw: 0.4, size: 0.9 },
        { what: plantDesk, at: [9.05, 0, 9.35] },
        { what: coneDesk, at: [10.65, 0, 9.35] },
      ],
      round: liftIsHere,
    },
    // The app.
    {
      eye: [3.4, 1.25, 13.3],
      target: [3.4, 1.1, 7],
      fov: 35,
      aspect: 1.59,
      key: 1.4,
      founders: [
        { at: [4.62, 0, 8.9], yaw: -0.6, pose: 'think' },
        { at: [4.15, 0, 7.4], yaw: -0.3, pose: 'arms' },
        { at: [0.75, 0, 7.2], yaw: 0.4, pose: 'arms' },
        { at: [2.4, 0, 6.95], yaw: 0.1, pose: 'think' },
      ],
      others: [{ who: createDerek, at: [1.6, 0, 7.9], yaw: 0.35, pose: 'wave' }],
      round: liftIsHere,
      props: [{ what: bookingKiosk, at: [3.2, 0, 7.3] }],
    },
    // One way up.
    {
      eye: [10.0, 1.15, 12.4],
      target: [10.0, 1.08, 6],
      fov: 34,
      aspect: 1.81,
      key: 1.4,
      founders: [
        { at: [8.7, 0, 6.35], yaw: 0.2, pose: 'wave' },
        { at: [10.45, 0, 7.6], yaw: -0.85, pose: 'carry', holds: TICKET, move: [-0.4, 0, -0.1] },
        { at: [9.6, 0, 6.15], yaw: 0.1, pose: 'cheer' },
        { at: [7.85, 0, 6.95], yaw: 0.4, pose: 'arms' },
      ],
      props: [{ what: stairsClosed, at: [11.95, 0, 7.1], yaw: -0.1 }],
      round: liftIsHere,
    },
    // From both sides.
    {
      eye: [11.9, 1.6, 15.4],
      target: [11.9, 0.78, 9.4],
      fov: 27,
      aspect: 2.12,
      key: 1.5,
      founders: [
        { at: [11.45, 0, 9.5], yaw: 0, pose: 'carry', holds: TICKET },
        { at: [12.35, 0, 9.3], yaw: -0.1, pose: 'arms' },
        { at: [10.75, 0, 9.1], yaw: 0.2, pose: 'think' },
        { at: [13.05, 0, 9.0], yaw: -0.2, pose: 'think' },
      ],
      others: [
        { who: createDerek, at: [9.7, 0, 9.6], yaw: 0.8, pose: 'offer', move: [0.4, 0, 0] },
        {
          who: createSecondManager,
          at: [14.1, 0, 9.6],
          yaw: -0.8,
          pose: 'offer',
          move: [-0.4, 0, 0],
        },
      ],
      round: liftIsHere,
    },
  ],
  ending: [
    // Up there.
    {
      eye: [18.7, 1.0, 5.5],
      target: [18.7, 1.68, 1],
      fov: 45,
      aspect: 1.9226,
      key: 1.5,
      founders: [
        { at: [17.35, 0, 1.9], yaw: 0.3, pose: lookAtThat },
        { at: [18.35, 0, 1.6], yaw: 0.1, pose: 'cheer' },
        { at: [16.5, 0, 1.5], yaw: 0.4, pose: 'cheer' },
        { at: [19.1, 0, 1.1], yaw: -0.1, pose: 'cheer' },
      ],
      others: [
        { who: createDerek, at: [19.75, 0, 1.9], yaw: -0.35, pose: 'think' },
        { who: bob, at: [20.5, 0, 1.2], yaw: -0.4, pose: 'arms' },
      ],
      round: liftIsHere,
      props: [{ what: towerToLet, at: [19.4, -3, -4.1], size: 1.5 }],
    },
  ],
};
