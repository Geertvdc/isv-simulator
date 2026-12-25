import { PROTOTYPE_CONVEYOR, prototypeDoors, prototypeLife } from '../prototype';
import type { RoomDressing } from './types';

/**
 * The cardboard office, 5-2 Design Sprint (wall theme `cardboard`, floor
 * theme `cardboardFloors`; see `docs/plan/design-sprint-environment.md`):
 * the design team's life-size prototype of an office, in cardboard and
 * marker pen. Stub until the Room track builds it; the revolving door, the
 * belt and everything that moves are `../prototype/`'s.
 */
export const CARDBOARD_ROOM: RoomDressing = {
  plan: () => ({}),
  conveyor: PROTOTYPE_CONVEYOR,
  revolvingDoors: prototypeDoors,
  campus: prototypeLife,
};
