import type { ChapterFilms } from '../types';
import { BACK_TO_BACK_FILM } from './backToBack';
import { SYNERGY_FILM } from './synergy';
import { THE_REORG_FILM } from './theReorg';

/** Chapter 4, by level id. */
export const ENTERPRISE_FILMS: ChapterFilms = {
  'back-to-back': BACK_TO_BACK_FILM,
  synergy: SYNERGY_FILM,
  'the-reorg': THE_REORG_FILM,
};
