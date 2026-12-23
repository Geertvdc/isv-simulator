import type { LevelMap } from '../../../sim/level';
import type { ConveyorDressing, Place } from '../rooms/types';
import { TRIBE } from './levels';
import {
  beltBody,
  boardModel,
  signalModel,
  telephoneModel,
  trackModel,
  yardFloorModel,
  yardWallsModel,
} from './models';
import { type YardPlan, beltKind, yardPlan } from './plan';

const ORIGIN = { x: 0, y: 0, z: 0 };

/** Where a stop's signal stands: just over the yard's edge, at the far corner of the track. */
export function signalAt(plan: YardPlan, stop: number, z: number): { x: number; z: number } {
  return { x: stop < plan.seam ? plan.x0 + 0.22 : plan.x1 - 0.22, z: z - 0.52 };
}

/**
 * The courtyard's static build (`RoomDressing.drops`): one open yard two
 * storeys down in place of a pit per tile, half light mode and half dark
 * mode, with the conflict board, the tin-can telephone and the shuttle's
 * track over it.
 */
export function towersDrops(map: LevelMap, place: Place): void {
  const plan = yardPlan(map);
  if (!plan) return;
  const world = { at: ORIGIN, yaw: 0 };
  place('towers:floor', () => yardFloorModel(plan), world);
  place('towers:walls', () => yardWallsModel(plan), world);
  place('towers:board', () => boardModel(plan), { at: plan.board.at, yaw: 0 });
  place('towers:phone', () => telephoneModel(plan), world);
  const track = plan.track;
  if (!track) return;
  place('towers:track', () => trackModel(plan, track.z), world);
  for (const stop of track.stops) {
    const { x, z } = signalAt(plan, stop, track.z);
    place('towers:signal', signalModel, { at: { x, y: 0, z }, yaw: 0 });
  }
}

/** The two belts as slim bridges, blue and green, ending over the merge station in violet. */
export const TOWERS_CONVEYOR: ConveyorDressing = {
  kind: beltKind,
  model: beltBody,
  chevron(map, x, y) {
    const kind = beltKind(map, x, y);
    if (kind === 'merge') return 0xa88cff;
    return kind.startsWith('be') ? TRIBE.be : TRIBE.fe;
  },
};
