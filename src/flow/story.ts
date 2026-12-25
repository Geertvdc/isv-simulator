/**
 * The story page before a level and the ending after its first win: panels
 * that pop in by themselves, or sooner with a press.
 */

import type { DevicePress } from '../input/controller';
import {
  END_SCREEN_INPUT_DELAY_MS,
  STORY_ENDING_MS,
  STORY_LAST_PANEL_MS,
  STORY_PANEL_MS,
  STORY_PRESS_LOCK_MS,
  STORY_SKIP_MS,
} from '../sim/balance';
import type { PlayerId } from '../sim/state';
import { STORY_ENDINGS, STORY_PAGES, type StoryPanel } from '../sim/content';
import { type Flow, type FlowContext, type FlowUpdate, goTo, isBack, isConfirm } from './flow';

/** The panels of a level's story page; empty for a level without one. */
export function storyOf(levelId: string): readonly StoryPanel[] {
  return STORY_PAGES[levelId] ?? [];
}

/** The panels of the picture that closes a level's part of the story; empty for a level without one. */
export function endingOf(levelId: string): readonly StoryPanel[] {
  return STORY_ENDINGS[levelId] ?? [];
}

export function openStory(flow: Flow, ctx: FlowContext): void {
  goTo(flow, 'story');
  flow.story = { panel: 0, atMs: ctx.nowMs, skip: null };
}

/** The player whose next back skips the page (their first one was a moment ago), or `null`. */
export function storySkipper(flow: Flow, nowMs: number): PlayerId | null {
  const skip = flow.story?.skip;
  return skip && nowMs - skip.atMs < STORY_SKIP_MS ? skip.playerId : null;
}

/**
 * One frame of the story page, or of the ending. The next panel comes by itself or with
 * anyone's confirm, though never right after the last one; one player's back
 * twice skips to the briefing, or to the results. The page counts as seen
 * either way. Mashing at the buzzer doesn't close an ending.
 */
export function updateStory(
  flow: Flow,
  presses: readonly DevicePress[],
  ctx: FlowContext,
): FlowUpdate {
  const { story } = flow;
  const levelId = ctx.levelIds[flow.levelIndex] ?? '';
  const ending = flow.screen === 'ending';
  const panels = (ending ? endingOf(levelId) : storyOf(levelId)).length;
  if (!story) return closeStory(flow, levelId, ctx);
  const shownMs = ctx.nowMs - story.atMs;
  const lockMs = ending ? END_SCREEN_INPUT_DELAY_MS : STORY_PRESS_LOCK_MS;
  const locked = shownMs < lockMs;
  const backs = flow.lobby.players.filter((p) =>
    presses.some((press) => isBack(press) && press.deviceId === p.deviceId),
  );
  if (backs[0] && !(ending && locked)) {
    const skipper = storySkipper(flow, ctx.nowMs);
    if (backs.some((p) => p.playerId === skipper)) return closeStory(flow, levelId, ctx);
    story.skip = { playerId: backs[0].playerId, atMs: ctx.nowMs };
    return { changed: true, effects: [] };
  }
  const last = story.panel >= panels - 1;
  const lastMs = ending ? STORY_ENDING_MS : STORY_LAST_PANEL_MS;
  const due = shownMs >= (last ? lastMs : STORY_PANEL_MS);
  const pressed = presses.some(isConfirm) && !locked;
  if (!due && !pressed) return { changed: false, effects: [] };
  if (last) return closeStory(flow, levelId, ctx);
  story.panel++;
  story.atMs = ctx.nowMs;
  return { changed: true, effects: [] };
}

function closeStory(flow: Flow, levelId: string, ctx: FlowContext): FlowUpdate {
  if (flow.screen === 'ending') {
    goTo(flow, 'results');
    // The stars count up from here, and so does the wait before a press counts.
    if (flow.results) flow.results.endedAtMs = ctx.nowMs;
    return { changed: true, effects: [] };
  }
  goTo(flow, 'intro');
  if (ctx.save.storySeen.includes(levelId)) return { changed: true, effects: [] };
  ctx.save.storySeen.push(levelId);
  return { changed: true, effects: [{ type: 'saveChanged' }] };
}
