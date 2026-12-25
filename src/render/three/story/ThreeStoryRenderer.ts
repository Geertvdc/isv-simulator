import type Phaser from 'phaser';
import { storyCanvases } from '../../storyCanvases';
import type { StoryRenderer } from '../../StoryRenderer';
import type { StoryView } from '../../storyView';
import { type Stage, getStage } from '../stage';
import { StorySet } from './StorySet';
import { crewShot } from './crewShot';
import { FILMS, filmedIn } from './films';
import type { Shot } from './types';

/** Pictures on the page are drawn at most this sharp. */
const MAX_PIXEL_RATIO = 2;

/**
 * Films the crew straight onto the stage canvas, and a story page one panel
 * a frame: each is drawn over the whole stage canvas (hidden behind the
 * page) and copied into the panel. With four panels they move at a quarter
 * of the frame rate, which suits a comic.
 */
export class ThreeStoryRenderer implements StoryRenderer {
  private readonly stage: Stage;
  /** The level being filmed in; one at a time. */
  private set: StorySet | null = null;
  /** The page on screen, and since when each of its panels shows. */
  private page: { shots: readonly Shot[]; since: number[] } | null = null;
  private turn = 0;

  constructor(private readonly scene: Phaser.Scene) {
    const parent = scene.game.canvas.parentElement;
    if (!parent) throw new Error('The game canvas has no parent');
    this.stage = getStage(parent);
  }

  render(view: StoryView, timeMs: number, deltaMs: number): void {
    const shots =
      view.kind === 'page' ? FILMS[view.levelId]?.[view.ending ? 'ending' : 'page'] : null;
    if (shots === undefined) return;
    // The crew lines up in front of Mom's garage, whatever they go on to play.
    const set =
      view.kind === 'crew' ? this.setOf('garage', false) : this.setOf(view.levelId, view.ending);
    if (!set) return;
    set.setCast(view.cast);
    if (view.kind === 'crew' || !shots) {
      this.page = null;
      this.draw(set, crewShot(view.cast.map((c) => c.ready)), 0, timeMs, deltaMs);
      return;
    }
    if (this.page?.shots !== shots || this.page.since.length > view.panel + 1)
      this.page = { shots, since: [] };
    const { since } = this.page;
    const count = Math.min(view.panel + 1, shots.length);
    // A new panel is drawn at once; otherwise they take turns.
    const panel = since.length < count ? since.length : (this.turn = (this.turn + 1) % count);
    since[panel] ??= timeMs;
    const shot = shots[panel];
    const canvas = storyCanvases.get(panel);
    if (!shot || !canvas) return;
    this.draw(set, shot, timeMs - (since[panel] ?? timeMs), timeMs, deltaMs);
    this.copy(shot, canvas);
  }

  destroy(): void {
    this.set?.destroy();
    this.set = null;
  }

  private setOf(levelId: string, ending: boolean): StorySet | null {
    const at = filmedIn(levelId, ending);
    if (!at) return null;
    if (this.set?.location !== at.location) {
      this.set?.destroy();
      this.set = new StorySet(this.stage, at.levelId, at.location);
    }
    return this.set;
  }

  private draw(set: StorySet, shot: Shot, shownMs: number, timeMs: number, deltaMs: number): void {
    const { width, height } = this.scene.scale;
    set.draw(shot, { width, height, shownMs, timeMs, deltaMs });
  }

  /** The shot's own frame out of the middle of the stage canvas, into a panel. */
  private copy(shot: Shot, canvas: HTMLCanvasElement): void {
    const from = this.stage.renderer.domElement;
    const ratio = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);
    const width = Math.round(canvas.clientWidth * ratio);
    const height = Math.round(canvas.clientHeight * ratio);
    if (width === 0 || height === 0) return;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const w = Math.min(from.width, from.height * shot.aspect);
    const h = w / shot.aspect;
    canvas
      .getContext('2d')
      ?.drawImage(from, (from.width - w) / 2, (from.height - h) / 2, w, h, 0, 0, width, height);
  }
}

export function createThreeStoryRenderer(scene: Phaser.Scene): StoryRenderer {
  return new ThreeStoryRenderer(scene);
}
