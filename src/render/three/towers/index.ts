import type * as THREE from 'three';
import type { LevelMap } from '../../../sim/level';
import type { CampusLook, ConveyorDressing, RoomDressing } from '../rooms/types';

/**
 * The courtyard between 5-3's towers and everything that crosses it
 * (`docs/plan/monorepo-environment.md`): the drop, the belts' bodies, the
 * shuttle. Left out until the Courtyard track builds them, so the defaults
 * show.
 */
export const towersDrops: RoomDressing['drops'] = undefined;
export const TOWERS_CONVEYOR: ConveyorDressing | undefined = undefined;
export const towersShuttle: ((root: THREE.Group, map: LevelMap) => CampusLook) | undefined =
  undefined;
export const towersLife: ((root: THREE.Group, map: LevelMap) => CampusLook) | undefined = undefined;
