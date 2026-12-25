import { createDerek, createMom } from '../cast';
import { sprawledCat } from '../../setDressing/backToBack';
import type { ActorPose, Holdable, LevelFilm } from '../types';
import {
  agendaBoard,
  calendarWall,
  handset,
  invite,
  momPortrait,
  momRoomSign,
  monolithCall,
  segfault,
} from './enterpriseProps';

const HANDSET: Holdable = { make: handset, reach: 0.36, lift: 0.62, size: 1.1 };
const INVITE: Holdable = { make: invite, reach: 0.56, lift: 0.66, size: 1.1 };

/** One hand holds the phone to their chest, the other covers the mouthpiece. */
const onThePhone: ActorPose = (pose, t) => {
  pose.leftHand = { x: 0.02, y: 0.62, z: 0.33 };
  pose.rightHand = { x: 0.03, y: 0.47, z: 0.36 };
  pose.nod = Math.sin(t * 1.7) * 0.04;
};

/** Back to Back: a heatwave morning on floor 38. */
export const BACK_TO_BACK_FILM: LevelFilm = {
  location: {
    sky: ['#5f9fdc', '#9cc8ea', '#dbe6e4', '#f0e4cc'],
    haze: { color: 0xd8d4c4, near: 28, far: 90 },
    key: 0xfff0d8,
    without: new Set([sprawledCat]),
  },
  page: [
    // Out of the lift, and there's their name on the wall, in steel.
    {
      eye: [10.7, 1.25, 1.9],
      target: [10.7, 0.96, -2.7],
      fov: 37,
      aspect: 2.34,
      key: 1.3,
      founders: [
        { at: [9.55, 0, -0.85], yaw: 0.35, pose: 'cheer' },
        { at: [12.5, 0, -1.3], yaw: -0.35, pose: 'arms' },
        { at: [8.6, 0, -1.3], yaw: 0.4, pose: 'arms' },
        { at: [13.2, 0, -2.0], yaw: -0.4, pose: 'arms' },
      ],
      props: [{ what: segfault, at: [11.15, 0.03, -1.55], yaw: 0.1 }],
    },
    // The meeting room called Mom.
    {
      eye: [15.7, 1.35, 14.0],
      target: [15.7, 1.08, 8.5],
      fov: 34,
      aspect: 1.59,
      key: 1.3,
      founders: [
        { at: [17.4, 0, 9.0], yaw: -0.4, pose: 'cheer' },
        { at: [14.25, 0, 9.0], yaw: 0.5, pose: 'arms' },
        { at: [17.95, 0, 8.5], yaw: -0.5, pose: 'arms' },
        { at: [13.7, 0, 9.0], yaw: 0.5, pose: 'arms' },
      ],
      others: [{ who: createMom, at: [15.25, 0, 9.3], yaw: 0.25, pose: 'think' }],
      props: [
        { what: momRoomSign, at: [16.5, 0, 8.6] },
        { what: momPortrait, at: [16.5, 1.05, 8.66] },
      ],
    },
    // Derek's week.
    {
      eye: [16.3, 1.35, 6.7],
      target: [16.3, 0.98, 1.8],
      fov: 37,
      aspect: 1.81,
      key: 1.3,
      founders: [
        { at: [15.2, 0, 2.4], yaw: 0.5, pose: 'think' },
        { at: [14.2, 0, 2.1], yaw: 0.5, pose: 'arms' },
        { at: [13.6, 0, 1.7], yaw: 0.6, pose: 'arms' },
        { at: [14.5, 0, 1.5], yaw: 0.5, pose: 'cheer' },
      ],
      others: [{ who: createDerek, at: [18.25, 0, 2.3], yaw: -0.4, pose: 'offer', holds: INVITE }],
      props: [{ what: calendarWall, at: [16.7, 0, 1.4] }],
    },
    // In session: the red lamps are on and nobody knows why.
    {
      eye: [12.3, 1.35, 7.4],
      target: [9.55, 0.92, 3],
      fov: 29,
      aspect: 2.12,
      key: 1.3,
      founders: [
        { at: [8.9, 0, 3.2], yaw: 1.2, pose: 'arms' },
        { at: [11.0, 0, 2.7], yaw: -0.6, pose: 'think' },
        { at: [8.3, 0, 4.0], yaw: 1.2, pose: 'think' },
        { at: [11.6, 0, 2.55], yaw: -0.5, pose: 'arms' },
      ],
      props: [
        { what: agendaBoard, at: [9.6, 0, 1.9], yaw: 0.4 },
        { what: segfault, at: [10.0, 0.56, 3.0], yaw: 0.5, size: 0.9 },
      ],
      round: (state) => {
        const [player] = state.players;
        if (!player || state.invites.length > 0) return;
        player.pos = { x: 9, y: 3 };
        state.invites.push({
          id: 1,
          playerId: player.id,
          title: '',
          createdTick: 0,
          expiresTick: 9999,
          attendedTicks: 0,
          attendTicks: 999,
          room: 0,
        });
      },
    },
  ],
  ending: [
    // The neighbours across the river are on the line.
    {
      eye: [3.6, 1.35, 7.1],
      target: [3.6, 0.93, 1.8],
      fov: 34,
      aspect: 1.9226,
      key: 1.3,
      founders: [
        { at: [5.2, 0, 2.3], yaw: -0.35, pose: onThePhone, holds: HANDSET },
        { at: [1.65, 0, 2.3], yaw: 0.5, pose: 'think' },
        { at: [6.1, 0, 1.9], yaw: -0.5, pose: 'think' },
        { at: [1.0, 0, 1.9], yaw: 0.5, pose: 'arms' },
      ],
      props: [
        { what: monolithCall, at: [3.3, 0, 1.4] },
        { what: segfault, at: [3.0, 0.56, 4.85], yaw: 0.2 },
      ],
    },
  ],
};
