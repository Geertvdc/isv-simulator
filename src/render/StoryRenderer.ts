import type Phaser from 'phaser';
import type { StoryView } from './storyView';

/**
 * What `GameScene` asks of the thing that films the crew and the story
 * pages (`src/render/three/story/`). One is made per scene start and
 * destroyed with it; it builds its set the first time it draws. On those
 * screens it draws instead of the map and the round.
 */
export interface StoryRenderer {
  /** Draws `view`; runs every frame one of its screens shows. */
  render(view: StoryView, timeMs: number, deltaMs: number): void;
  destroy(): void;
}

export type StoryRendererFactory = (scene: Phaser.Scene) => StoryRenderer;
