import type { ChapterFilms } from '../types';
import { DESIGN_SPRINT_FILM } from './designSprint';
import { HACKATHON_FILM } from './hackathon';
import { MONOREPO_FILM } from './monorepo';
import { THE_ATRIUM_FILM } from './theAtrium';

/** Chapter 5, by level id. */
export const BIG_TECH_FILMS: ChapterFilms = {
  'the-atrium': THE_ATRIUM_FILM,
  'design-sprint': DESIGN_SPRINT_FILM,
  monorepo: MONOREPO_FILM,
  hackathon: HACKATHON_FILM,
};
