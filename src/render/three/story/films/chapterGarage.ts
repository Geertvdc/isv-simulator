import type { ChapterFilms } from '../types';
import { DOWN_THE_HALL_FILM } from './downTheHall';
import { GARAGE_FILM } from './garage';
import { OPEN_PLAN_FILM } from './openPlan';

/** Chapter 1, by level id. */
export const GARAGE_FILMS: ChapterFilms = {
  garage: GARAGE_FILM,
  'open-plan': OPEN_PLAN_FILM,
  'scale-up': DOWN_THE_HALL_FILM,
};
