import { BIG_TECH_STORY } from './bigTech';
import { ENTERPRISE_STORY } from './enterprise';
import { GARAGE_STORY } from './garage';
import { SCALE_UP_STORY } from './scaleUp';
import { STARTUP_STORY } from './startup';
import type { ChapterStory, LossNote } from './types';

export type { ChapterStory, LevelStory, LossNote, StoryLine, StoryPanel } from './types';

/**
 * The campaign's story by level id, in order: a comic page before a level's
 * first round and a picture after its first win. The pictures are the films
 * in `src/render/three/story/films/`. See `docs/game/storyline.md`.
 */
export const STORIES: ChapterStory = {
  ...GARAGE_STORY,
  ...STARTUP_STORY,
  ...SCALE_UP_STORY,
  ...ENTERPRISE_STORY,
  ...BIG_TECH_STORY,
};

/** The note on a round's results: only without a star, and only where the story has one. */
export function lossNote(levelId: string, stars: number): LossNote | null {
  return stars > 0 ? null : (STORIES[levelId]?.loss ?? null);
}
