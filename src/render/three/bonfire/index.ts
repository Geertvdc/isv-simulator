import type * as THREE from 'three';
import type { LevelMap } from '../../../sim/level';
import type { CampusLook } from '../rooms/types';
import { hallLife } from './hallLife';
import { bonfireLife } from './life';

/**
 * 5-4 Hackathon's centrepiece (`docs/plan/hackathon-environment.md`): the
 * bonfire of old monitors in the pit, MONOLITH's mail belt round it and the
 * two folding walls. `hallLife.ts` (the windows' night and dawn, what moves
 * in the camp) is the hall's.
 */
export { BONFIRE_CONVEYOR, bonfireDrops } from './drops';
export { bonfireWalls } from './walls';

/** Everything in the hall that moves or changes: the fire, and the camp round it. */
export function hallLives(root: THREE.Group, map: LevelMap): CampusLook {
  const builders: ((root: THREE.Group, map: LevelMap) => CampusLook)[] = [bonfireLife, hallLife];
  const lives = builders.map((build) => build(root, map));
  return {
    sync(state, timeMs) {
      for (const l of lives) l.sync(state, timeMs);
    },
    destroy() {
      for (const l of lives) l.destroy();
    },
  };
}
