import type { ChapterFilms, Location } from '../types';
import { BIG_TECH_FILMS } from './chapterBigTech';
import { ENTERPRISE_FILMS } from './chapterEnterprise';
import { GARAGE_FILMS } from './chapterGarage';
import { SCALE_UP_FILMS } from './chapterScaleUp';
import { STARTUP_FILMS } from './chapterStartup';

/** The story's pictures by level id; their words are `STORIES` (`src/sim/story/`). */
export const FILMS: ChapterFilms = {
  ...GARAGE_FILMS,
  ...STARTUP_FILMS,
  ...SCALE_UP_FILMS,
  ...ENTERPRISE_FILMS,
  ...BIG_TECH_FILMS,
};

/** Where a level's page or ending is filmed; the crew lines up in front of Mom's garage. */
export function filmedIn(
  levelId: string,
  ending: boolean,
): { levelId: string; location: Location } | null {
  const film = FILMS[levelId];
  if (!film) return null;
  return (ending && film.endingIn) || { levelId, location: film.location };
}
