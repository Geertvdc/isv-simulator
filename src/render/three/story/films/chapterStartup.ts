import type { ChapterFilms } from '../types';
import { DEMO_DAY_FILM } from './demoDay';
import { ON_CALL_FILM } from './onCall';
import { SEED_ROUND_FILM } from './seedRound';

/** Chapter 2, by level id. */
export const STARTUP_FILMS: ChapterFilms = {
  'seed-round': SEED_ROUND_FILM,
  'demo-day': DEMO_DAY_FILM,
  'on-call': ON_CALL_FILM,
};
