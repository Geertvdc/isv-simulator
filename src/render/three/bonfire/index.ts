import type * as THREE from 'three';
import type { LevelMap } from '../../../sim/level';
import type { CampusLook, ConveyorDressing, MovingTilesLook, RoomDressing } from '../rooms/types';
import { hallLife } from './hallLife';

/**
 * 5-4 Hackathon's centrepiece (`docs/plan/hackathon-environment.md`): the
 * bonfire of old monitors in the pit, MONOLITH's mail belt round it and the
 * two folding walls. Left out until the Fire track builds them, so the
 * defaults show. `hallLife.ts` (the windows' night and dawn, what moves in
 * the camp) is the World track's.
 */
export const bonfireDrops: RoomDressing['drops'] = undefined;
export const BONFIRE_CONVEYOR: ConveyorDressing | undefined = undefined;
export const bonfireWalls: ((root: THREE.Group, map: LevelMap) => MovingTilesLook) | undefined =
  undefined;
/** The fire itself: flames screen by screen, and the blue screens of a belt outage. */
const bonfireLife: ((root: THREE.Group, map: LevelMap) => CampusLook) | undefined = undefined;

/** Everything in the hall that moves or changes: the fire, and the camp round it. */
export function hallLives(root: THREE.Group, map: LevelMap): CampusLook {
  const lives = [bonfireLife, hallLife].flatMap(
    (build: ((root: THREE.Group, map: LevelMap) => CampusLook) | undefined) =>
      build ? [build(root, map)] : [],
  );
  return {
    sync(state, timeMs) {
      for (const l of lives) l.sync(state, timeMs);
    },
    destroy() {
      for (const l of lives) l.destroy();
    },
  };
}
