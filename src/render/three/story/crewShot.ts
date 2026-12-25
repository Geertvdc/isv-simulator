import { MAX_PLAYERS } from '../../../sim/level';
import { movingBoxes, yottaSign } from './props';
import type { Shot } from './types';

/** The crew's line-up in front of Mom's garage, where every game starts. */

/** The street lies this far under the garage's floor. */
const STREET = -0.46;

/** Where the crew lines up, left to right by join order; an empty spot is still boxes. */
export const CREW_X = [1.12, 2.78, 4.44, 6.1] as const;
const CREW_Z = 7.9;
const BOX_YAW = [0.2, 0, 0.4, -0.3] as const;

const CREW_CAMERA = {
  eye: [3.61, 0.45, 15.6],
  target: [3.61, 0.25, 7],
  fov: 28,
  aspect: 16 / 9,
  key: 2,
} as const satisfies Partial<Shot>;

/**
 * Where line-up spot `i` is across a picture of `aspect`, 0 (left) to 1, for
 * the card under it. A wider picture than the shot's own shows more at the sides.
 */
export function crewSpotX(i: number, aspect: number): number {
  const { eye, fov } = CREW_CAMERA;
  const shown = Math.max(aspect, CREW_CAMERA.aspect);
  const half = Math.tan((fov * Math.PI) / 360) * shown * (eye[2] - CREW_Z);
  return 0.5 + ((CREW_X[i] ?? eye[0]) - eye[0]) / (2 * half);
}

/** The founders in front of Mom's garage: `ready` ones cheer, empty spots are moving boxes. */
export function crewShot(ready: readonly boolean[]): Shot {
  return {
    ...CREW_CAMERA,
    founders: CREW_X.map((x, i) => ({
      at: [x, STREET, CREW_Z],
      yaw: (CREW_CAMERA.eye[0] - x) * 0.06,
      pose: ready[i] ? 'cheer' : i % 2 === 0 ? 'wave' : 'arms',
    })),
    props: [
      { what: yottaSign, at: [3.61, 1.05, 6.4], size: 1.5 },
      ...CREW_X.slice(ready.length, MAX_PLAYERS).map((x, i) => ({
        what: movingBoxes,
        at: [x, STREET, CREW_Z] as const,
        yaw: BOX_YAW[i + ready.length] ?? 0,
        size: 1.1,
      })),
    ],
  };
}
