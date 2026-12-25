/** What a story is made of: plain words, no pictures (those are in `src/render/three/story/films/`). */

/** Words on a story panel, at a place in it (`STORY_SPOTS` in the page's CSS). */
export interface StoryLine {
  text: string;
  /** A caption is the narrator's; `tail` is where the speaker is, below the bubble. */
  kind: 'caption' | 'bubble';
  spot: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  tail?: 'left' | 'right';
  /** Pops in after the first line. */
  late?: boolean;
}

export type StoryPanel = readonly StoryLine[];

/** A note on the results of a round without a star. */
export interface LossNote {
  text: string;
  from: string;
}

/** One level's words. */
export interface LevelStory {
  /** The comic page before its first round: four panels. */
  page: readonly StoryPanel[];
  /** The one big panel after its first win; it ends on where YOTTA goes next. */
  ending: readonly StoryPanel[];
  loss?: LossNote;
}

/** A chapter's stories by level id. */
export type ChapterStory = Readonly<Record<string, LevelStory>>;
