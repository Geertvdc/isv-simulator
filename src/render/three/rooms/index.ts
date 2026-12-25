import type { FloorTheme, WallTheme } from '../../mapLook';
import { BASEMENT_ROOM } from './basement';
import { BOARDROOM_ROOM } from './boardroom';
import { CAMPOUT_ROOM } from './campout';
import { CAMPUS_ROOM } from './campus';
import { CARDBOARD_ROOM } from './cardboard';
import { GARAGE_ROOM } from './garage';
import { LOFT_ROOM } from './loft';
import { LOWER_FLOORS_ROOM } from './lowerFloors';
import { MID_RISE_ROOM } from './midRise';
import { OFFICE_PARK_ROOM } from './officePark';
import { REORG_ROOM } from './reorg';
import { STAGE_SET_ROOM } from './stageSet';
import { TOWER_ROOM } from './tower';
import { UPPER_FLOORS_ROOM } from './upperFloors';
import { TWIN_TOWERS_ROOM } from './twinTowers';
import type { FloorDressing, RoomDressing } from './types';
import { WAREHOUSE_ROOM } from './warehouse';

/**
 * How each wall theme dresses its room, for `MapView`; themes not listed
 * are built the default way. A new theme adds its file and one line.
 */
export const ROOMS: Partial<Record<WallTheme, RoomDressing>> = {
  garage: GARAGE_ROOM,
  officePark: OFFICE_PARK_ROOM,
  warehouse: WAREHOUSE_ROOM,
  loft: LOFT_ROOM,
  stageSet: STAGE_SET_ROOM,
  basement: BASEMENT_ROOM,
  midRise: MID_RISE_ROOM,
  lowerFloors: LOWER_FLOORS_ROOM,
  upperFloors: UPPER_FLOORS_ROOM,
  tower: TOWER_ROOM,
  boardroom: BOARDROOM_ROOM,
  reorg: REORG_ROOM,
  campus: CAMPUS_ROOM,
  twinTowers: TWIN_TOWERS_ROOM,
  campout: CAMPOUT_ROOM,
  cardboard: CARDBOARD_ROOM,
};

/**
 * The floor for `theme` in a room dressed by `own`: its own floor if it is
 * for this theme, else the first room's that is (so a floor looks the same
 * whatever walls it has), else none (the theme's plain floor).
 */
export function floorDressing(
  theme: FloorTheme,
  own: RoomDressing | undefined,
): FloorDressing | undefined {
  if (own?.floor?.theme === theme) return own.floor;
  return Object.values(ROOMS).find((r) => r.floor?.theme === theme)?.floor;
}
