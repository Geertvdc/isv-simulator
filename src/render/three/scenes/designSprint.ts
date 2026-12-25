import { CRAFT } from '../prototype/levels';
import type { Scene } from './types';

/**
 * 5-2 Design Sprint's world (`docs/plan/design-sprint-environment.md`): the
 * paper sky and the cardboard outdoors of the set, and the workshop it
 * stands in. Stub until the World track builds it.
 */
export function designSprintScene(): Scene {
  return { horizon: CRAFT.workshop, ground: [], pieces: [], people: [], tufts: [] };
}
