import type { LevelMap } from '../../../sim/level';
import type { ConveyorDressing, Place } from '../rooms/types';
import { beltBody, beltKind, lettersModel, pileModel, pitModel } from './models';
import { firePlan } from './plan';

/** The pit with the pile of monitors in it (`RoomDressing.drops`): all that never moves. */
export function bonfireDrops(map: LevelMap, place: Place): void {
  const plan = firePlan(map);
  if (!plan) return;
  const world = { at: { x: 0, y: 0, z: 0 }, yaw: 0 };
  place('bonfire:pit', () => pitModel(plan), world);
  place('bonfire:pile', () => pileModel(plan), world);
  place('bonfire:letters', () => lettersModel(plan), world);
}

/** MONOLITH's old mail belt round the fire: black steel, a slim bronze edge, amber chevrons. */
export const BONFIRE_CONVEYOR: ConveyorDressing = {
  kind: beltKind,
  model: beltBody,
  chevron: () => 0xffb52e,
};
