import { TOWERS_CONVEYOR, towersDrops, towersLife, towersShuttle } from '../towers';
import type { RoomDressing } from './types';

/**
 * The campus's twin towers, 5-3 Monorepo (wall theme `twinTowers`, floor
 * theme `monorepoFloors`; see `docs/plan/monorepo-environment.md`): the
 * front end in light mode, the back end in dark mode, the integration room
 * between them. Stub until the Room track builds it; the courtyard, the
 * belts and the shuttle are `../towers/`'s.
 */
export const TWIN_TOWERS_ROOM: RoomDressing = {
  plan: () => ({}),
  drops: towersDrops,
  conveyor: TOWERS_CONVEYOR,
  shuttle: towersShuttle,
  campus: towersLife,
};
