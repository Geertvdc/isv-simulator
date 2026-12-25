import * as THREE from 'three';
import { createDerek, createRev } from '../cast';
import { BOX, piece } from '../props';
import {
  BROKEN,
  DOLLY_TOP,
  brokenLetterX,
  brokenLogo,
  carpetRolls,
  danglingO,
  forLease,
  fullStop,
  monoWindows,
  moveStickers,
  partitionTrolley,
  prodDolly,
} from '../../setDressing/theReorg';
import { monolithHQ, prodTree } from '../../setDressing/backToBack';
import { segfaultCat } from '../../setDressing/onCall';
import { satelliteDish, skylight } from '../../setDressing/synergy';
import { LEASE_PX, MONO, MONO_PX } from '../../scenes/theReorg';
import type { GameState } from '../../../../sim/state';
import type { ActorPose, Holdable, LevelFilm, PropMaker, Vec } from '../types';
import { createConsultant, createRemover } from './enterpriseCast';
import { derekBox, planV3, segfault } from './enterpriseProps';

const DEREK_BOX: Holdable = { make: derekBox, reach: 0.52, lift: 0.46, size: 1.05 };

const partitions: PropMaker = (materials) => piece(partitionTrolley.model(0), materials);
/** The full stop on its own. */
const theFullStop: PropMaker = (materials) => piece(fullStop.model(0), materials);
/** Prod, on the move for the third time this year. */
const prodOnWheels: PropMaker = (materials) => {
  const group = piece(prodDolly.model(0), materials);
  for (const part of [prodTree, moveStickers]) {
    const p = piece(part.model(0), materials);
    p.position.y = DOLLY_TOP;
    group.add(p);
  }
  return group;
};

const showing: ActorPose = (pose, t) => {
  pose.leftHand = { x: -0.3, y: 0.42, z: 0.18 };
  pose.rightHand = { x: 0.5, y: 0.78 + Math.sin(t * 2) * 0.02, z: 0.16 };
  pose.roll = 0.04;
};

/** The box marked MATRIX on the back wall's top, where Segfault moved in. */
const MATRIX_BOX: Vec = [19, 1.35, 0];

/** Hands on the load, head up to see where it's going. */
const shoving: ActorPose = (pose, t) => {
  pose.leftHand = { x: -0.2, y: 0.62 + Math.sin(t * 9) * 0.01, z: 0.46 };
  pose.rightHand = { x: 0.2, y: 0.62 - Math.sin(t * 9) * 0.01, z: 0.46 };
  pose.lean = 0.16;
  pose.nod = -0.16;
};

/** A box in both hands and his chin on it. */
const nowhereToGo: ActorPose = (pose, t) => {
  pose.leftHand = { x: -0.3, y: 0.5, z: 0.42 };
  pose.rightHand = { x: 0.3, y: 0.5, z: 0.42 };
  pose.nod = 0.12 + Math.sin(t * 1.3) * 0.03;
};

/** A thumb over the shoulder, at what's behind them. */
const overThere: ActorPose = (pose, t) => {
  pose.rightHand = { x: 0.5, y: 0.72 + Math.sin(t * 2.4) * 0.03, z: -0.04 };
  pose.roll = 0.03;
};

/** The scene's MONOLITH across the river (`scenes/theReorg.ts`), which stands too far off for a picture. */
const HIGH = MONO.top + 9.6;
const GOLIATH = {
  tower: monolithHQ(MONO.w, MONO.d, HIGH),
  windows: monoWindows(MONO.w, MONO.d, HIGH),
  lease: forLease(LEASE_PX),
  logo: brokenLogo(MONO_PX),
  o: danglingO(MONO_PX),
};
/** The same tower as a prop, to stand it nearer. */
const goliath: PropMaker = (materials) => {
  const group = new THREE.Group();
  const front = 0.04;
  const letters = -MONO_PX;
  for (const [part, x, y, z] of [
    [GOLIATH.tower, 0, 0, 0],
    [GOLIATH.windows, 0, 0, 0],
    [GOLIATH.lease, 0.25, HIGH - 0.62, front],
    [GOLIATH.logo, letters, HIGH - 0.25, front],
    [
      GOLIATH.o,
      letters + brokenLetterX(MONO_PX, BROKEN[0]) + 1.5 * MONO_PX,
      HIGH - 0.25 + 2.5 * MONO_PX,
      front + 0.02,
    ],
  ] as const) {
    const p = piece(part.model(0), materials);
    p.position.set(x, y, z);
    group.add(p);
  }
  return group;
};

/** `ticks` after the silos' walls were told to go. */
function silosLeave(state: GameState, ticks: number): void {
  const [step] = state.settings.reorgs ?? [];
  if (!step) return;
  state.nextReorg = 1;
  state.reorgPhase = step.phase;
  state.tick = step.atTick + ticks;
}

/** The Reorg: a summer morning, moving day. */
export const THE_REORG_FILM: LevelFilm = {
  location: {
    sky: ['#5fa2e0', '#a8d0ee', '#dfeaec', '#f2ead8'],
    haze: { color: 0xd0d6d4, near: 28, far: 90 },
    key: 0xfff4e0,
    without: new Set([
      ...Object.values(GOLIATH),
      carpetRolls,
      segfaultCat,
      skylight,
      satelliteDish,
    ]),
  },
  page: [
    // Everything on wheels, going both ways.
    {
      eye: [10.5, 1.4, 10.6],
      target: [10.5, 1.0, 6.5],
      fov: 40,
      aspect: 2.34,
      key: 1.5,
      founders: [
        { at: [7.95, 0, 6.8], yaw: 1.35, pose: 'push', move: [0.2, 0, 0] },
        { at: [10.3, 0, 6.6], yaw: 0.45, pose: 'carry', holds: BOX },
        { at: [9.5, 0, 5.6], yaw: 0.3, pose: 'arms' },
        { at: [11.2, 0, 5.4], yaw: 0.2, pose: 'think' },
      ],
      others: [
        { who: createRemover, at: [13.22, 0, 6.9], yaw: -1.2, pose: shoving, move: [-0.2, 0, 0] },
      ],
      props: [
        { what: prodOnWheels, at: [8.83, 0, 6.8], move: [0.2, 0, 0] },
        { what: partitions, at: [12.0, 0, 6.9], yaw: Math.PI, move: [-0.2, 0, 0] },
        { what: segfault, at: [11.95, 1.08, 6.9], yaw: 0.1, move: [-0.2, 0, 0] },
      ],
      round: (state) => {
        silosLeave(state, 600);
      },
    },
    // The plan for today.
    {
      eye: [17.35, 1.2, 9],
      target: [17.35, 1.0, 4],
      fov: 37,
      aspect: 1.59,
      key: 1.4,
      founders: [
        { at: [19.1, 0, 4.4], yaw: -0.5, pose: 'think' },
        { at: [15.5, 0, 4.1], yaw: 0.5, pose: 'arms' },
        { at: [19.75, 0, 3.9], yaw: -0.5, pose: 'arms' },
        { at: [14.95, 0, 3.6], yaw: 0.5, pose: 'think' },
      ],
      others: [{ who: createConsultant, at: [16.4, 0, 4.4], yaw: 0.2, pose: showing }],
      props: [{ what: planV3, at: [17.95, 0, 3.6] }],
      round: (state) => {
        silosLeave(state, 600);
      },
    },
    // The new sign goes up without its full stop.
    {
      eye: [13.4, 2.0, 5.1],
      target: [17.2, 0.95, -0.4],
      fov: 40,
      aspect: 1.81,
      key: 1.4,
      founders: [
        { at: [17.5, 0, 2.75], yaw: -0.9, pose: 'think' },
        { at: [14.05, 0, 0.85], yaw: 0.1, pose: 'arms' },
        { at: [18.6, 0, 2.6], yaw: -0.9, pose: 'arms' },
        { at: [18.4, 0, 1.45], yaw: -0.9, pose: 'think' },
      ],
      others: [
        { who: createRemover, at: [15.0, 0, 0.95], yaw: 0.75, pose: 'carry' },
        { who: createRemover, at: [16.6, 0, 2.15], yaw: -2.0, pose: 'carry' },
      ],
      props: [
        { what: theFullStop, at: [15.8, -0.1, 1.55], yaw: -0.62, size: 1.35 },
        { what: segfault, at: MATRIX_BOX, yaw: -0.3, size: 0.85 },
      ],
      round: (state) => {
        silosLeave(state, 600);
      },
    },
    // Derek, between two floor plans.
    {
      eye: [12.5, 1.35, 10.5],
      target: [12.25, 0.95, 6.5],
      fov: 35,
      aspect: 2.12,
      key: 1.5,
      founders: [
        { at: [12.85, 0, 7.0], yaw: -0.6, pose: 'arms' },
        { at: [13.75, 0, 6.8], yaw: -0.7, pose: 'think' },
        { at: [14.6, 0, 6.1], yaw: -0.7, pose: 'think' },
        { at: [12.3, 0, 6.1], yaw: -0.4, pose: 'arms' },
      ],
      others: [
        { who: createDerek, at: [11.4, 0, 7.0], yaw: 0.05, pose: nowhereToGo, holds: DEREK_BOX },
      ],
      round: (state, shownMs) => {
        silosLeave(state, 9 + 9 * Math.min(1, shownMs / 3200));
      },
    },
  ],
  ending: [
    // The view from the setback roof.
    {
      eye: [22.2, 0.35, 16.6],
      target: [21.25, -0.25, 7],
      fov: 30,
      aspect: 1.9226,
      key: 1.5,
      founders: [
        { at: [21.0, -0.95, 10.6], yaw: -0.4, pose: 'think' },
        { at: [18.9, -0.95, 10.5], yaw: 0.6, pose: 'cheer' },
        { at: [18.85, -0.95, 9.4], yaw: 0.5, pose: 'cheer' },
        { at: [20.4, -0.95, 9.7], yaw: 0.3, pose: 'cheer' },
      ],
      others: [{ who: createRev, at: [19.95, -0.95, 10.8], yaw: 0.1, pose: overThere }],
      props: [
        { what: goliath, at: [26, -14.2, -4], size: 1.9 },
        { what: segfault, at: [20.5, -0.84, 11.3], yaw: 0.15 },
      ],
    },
  ],
};
