import { HALL, HALL_FLOOR_Y } from '../bonfire/levels';
import { GROUND, type Scene } from './types';

/**
 * 5-4 Hackathon's world (`docs/plan/hackathon-environment.md`): the rest of
 * the great hall, its floor flush with the play floor, at night. Stub until
 * the World track builds it.
 */
export function hackathonScene(): Scene {
  return {
    horizon: HALL.nightFloor,
    horizonY: HALL_FLOOR_Y - GROUND,
    ground: [],
    pieces: [],
    people: [],
    tufts: [],
  };
}
