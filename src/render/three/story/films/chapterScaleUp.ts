import type { ChapterFilms } from '../types';
import { HOT_DESKING_FILM } from './hotDesking';
import { HYPERGROWTH_FILM } from './hypergrowth';
import { MIDDLE_MANAGEMENT_FILM } from './middleManagement';

/** Chapter 3, by level id. */
export const SCALE_UP_FILMS: ChapterFilms = {
  'middle-management': MIDDLE_MANAGEMENT_FILM,
  hypergrowth: HYPERGROWTH_FILM,
  'hot-desking': HOT_DESKING_FILM,
};
