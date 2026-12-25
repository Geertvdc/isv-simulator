import { flipChart, loafCat, suitFigure, suitHead } from '../../setDressing/synergy';
import type { GameState } from '../../../../sim/state';
import { oneTicket } from '../props';
import type { ActorPose, Holdable, LevelFilm, OtherSpot } from '../types';
import { createConsultant, createFacilitator, createSuit } from './enterpriseCast';
import { reorgSlide, segfault, stickyNote, synergyChart } from './enterpriseProps';

const TICKET: Holdable = { make: oneTicket, reach: 0.4, lift: 0.5, size: 1 };
const ON_FOREHEAD = stickyNote('yes!', '#7ae0e8');

/** Hands folded in front, not a muscle. */
const waiting: ActorPose = (pose) => {
  pose.leftHand = { x: -0.05, y: 0.34, z: 0.27 };
  pose.rightHand = { x: 0.05, y: 0.32, z: 0.29 };
  pose.bob = 0;
};

/** An open hand at what stands on their left, and a grin. */
const showing: ActorPose = (pose, t) => {
  pose.leftHand = { x: -0.3, y: 0.42, z: 0.18 };
  pose.rightHand = { x: 0.5, y: 0.78 + Math.sin(t * 2) * 0.02, z: 0.16 };
  pose.roll = 0.04;
};

/** Everybody steps out of the way of the boardroom: the walls are in their closets. */
function wallsGone(state: GameState): void {
  const [step] = state.settings.reorgs ?? [];
  if (!step) return;
  state.nextReorg = 1;
  state.reorgPhase = step.phase;
  state.tick = step.atTick + 600;
}

const suits = (n: number, x: number, z: number): OtherSpot[] =>
  Array.from({ length: n }, (_, i) => ({
    who: createSuit,
    at: [x + i * 0.68, 0, z],
    yaw: -0.12,
    pose: waiting,
  }));

/** Synergy: a hot summer afternoon on the boardroom floor. */
export const SYNERGY_FILM: LevelFilm = {
  location: {
    sky: ['#5b93d2', '#9fc3e6', '#e6e0d0', '#f6dcb0'],
    haze: { color: 0xd8ccb4, near: 28, far: 90 },
    key: 0xffeccc,
    without: new Set([flipChart, loafCat, suitFigure, suitHead]),
  },
  page: [
    // The visitors, all alike, under both logos.
    {
      eye: [9.35, 1.15, 13.6],
      target: [9.35, 0.98, 6],
      fov: 34,
      aspect: 2.34,
      key: 1.4,
      founders: [
        { at: [7.4, 0, 8.1], yaw: 0.6, pose: 'think' },
        { at: [6.85, 0, 8.0], yaw: 0.6, pose: 'arms' },
        { at: [6.3, 0, 8.1], yaw: 0.5, pose: 'think' },
        { at: [8.27, 0, 7.8], yaw: 0.5, pose: 'arms' },
      ],
      others: suits(6, 9.25, 7.9),
    },
    // The workshop.
    {
      eye: [9.85, 1.25, 8.7],
      target: [9.85, 1.0, 3],
      fov: 40,
      aspect: 1.59,
      key: 1.4,
      founders: [
        { at: [10.75, 0, 4.6], yaw: -0.35, pose: 'think' },
        { at: [11.35, 0, 4.3], yaw: -0.45, pose: 'arms' },
        { at: [7.95, 0, 3.9], yaw: 0.6, pose: 'arms' },
        { at: [11.95, 0, 4.0], yaw: -0.5, pose: 'think' },
      ],
      others: [{ who: createFacilitator, at: [8.95, 0, 4.1], yaw: 0.1, pose: showing }],
      props: [
        { what: synergyChart, at: [9.9, 0, 3.3], yaw: -0.05 },
        { what: ON_FOREHEAD, at: [10.64, 1.27, 4.91], yaw: -0.35, size: 0.9 },
        { what: segfault, at: [10.05, 1.6, 3.28], yaw: 0, size: 0.8 },
      ],
      round: wallsGone,
    },
    // The walls on their way into the closets.
    {
      eye: [9.5, 2.3, 12.4],
      target: [9.5, 0.8, 7],
      fov: 32,
      aspect: 1.81,
      key: 1.4,
      founders: [
        { at: [9.05, 0, 6.5], yaw: -0.8, pose: 'think' },
        { at: [9.95, 0, 6.5], yaw: 0.8, pose: 'arms' },
        { at: [8.4, 0, 6.0], yaw: -0.5, pose: 'arms' },
        { at: [10.6, 0, 6.0], yaw: 0.5, pose: 'think' },
      ],
      round: (state, shownMs) => {
        wallsGone(state);
        state.tick += -600 + 1 + 3.5 * Math.min(1, shownMs / 3200);
      },
    },
    // And back again, just when you come through with a ticket.
    {
      eye: [6.1, 1.2, 12.3],
      target: [6.75, 0.9, 6],
      fov: 27,
      aspect: 2.12,
      key: 1.4,
      founders: [
        { at: [5.95, 0, 6.6], yaw: 1.2, pose: 'carry', holds: TICKET },
        { at: [7.75, 0, 8.1], yaw: -0.5, pose: 'wave', move: [0.2, 0, 0] },
        { at: [4.95, 0, 6.2], yaw: 0.9, pose: 'think' },
        { at: [4.55, 0, 7.0], yaw: 0.7, pose: 'arms' },
      ],
    },
  ],
  ending: [
    // A box, an arrow, a box.
    {
      eye: [9.5, 1.25, 12.4],
      target: [9.5, 1.0, 6],
      fov: 36,
      aspect: 1.9226,
      key: 1.4,
      founders: [
        { at: [11.2, 0, 7.3], yaw: -0.5, pose: 'think' },
        { at: [11.9, 0, 7.0], yaw: -0.5, pose: 'arms' },
        { at: [12.4, 0, 7.0], yaw: -0.5, pose: 'arms' },
        { at: [6.45, 0, 7.0], yaw: 0.5, pose: 'think' },
      ],
      others: [
        { who: createConsultant, at: [7.92, 0, 7.2], yaw: 0.25, pose: showing },
        { who: createConsultant, at: [7.1, 0, 6.7], yaw: 0.3, pose: 'arms' },
      ],
      props: [{ what: reorgSlide, at: [9.72, 0, 6.4] }],
      round: wallsGone,
    },
  ],
};
