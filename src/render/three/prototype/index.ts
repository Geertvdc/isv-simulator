import type * as THREE from 'three';
import type { LevelMap } from '../../../sim/level';
import type { CampusLook, ConveyorDressing } from '../rooms/types';

/**
 * The moving parts of 5-2 Design Sprint's cardboard office
 * (`docs/plan/design-sprint-environment.md`): the revolving door, the belt,
 * the nook with the original sign, and the set's machinery. Left out until
 * the Centrepiece track builds them, so the defaults show.
 */
export const PROTOTYPE_CONVEYOR: ConveyorDressing | undefined = undefined;
export const prototypeDoors: ((root: THREE.Group, map: LevelMap) => CampusLook) | undefined =
  undefined;
export const prototypeLife: ((root: THREE.Group, map: LevelMap) => CampusLook) | undefined =
  undefined;
