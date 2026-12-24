import { BONFIRE_CONVEYOR, bonfireDrops, bonfireWalls, hallLives } from '../bonfire';
import type { RoomDressing } from './types';

/**
 * The great hall on hackathon night, 5-4 (wall theme `campout`, floor theme
 * `campoutFloors`; see `docs/plan/hackathon-environment.md`): a dark timber
 * floor round the fire, the design room as a blanket fort, the server room
 * as the one cold, bright place. Stub until the Room track builds it; the
 * fire, the belt and the folding walls are `../bonfire/`'s.
 */
export const CAMPOUT_ROOM: RoomDressing = {
  plan: () => ({}),
  drops: bonfireDrops,
  conveyor: BONFIRE_CONVEYOR,
  movingTiles: bonfireWalls,
  campus: hallLives,
};
