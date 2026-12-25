import { describe, expect, it } from 'vitest';
import {
  END_SCREEN_INPUT_DELAY_MS,
  STORY_ENDING_MS,
  STORY_LAST_PANEL_MS,
  STORY_PANEL_MS,
  STORY_PRESS_LOCK_MS,
  STORY_SKIP_MS,
} from '../sim/balance';
import { type Flow, type FlowContext, finishRound, resultsReady } from './flow';
import { atLevelSelect, back, confirm, ctx, down, playing, press } from './flowTesting';
import { createSave } from './save';
import { storyOf, storySkipper } from './story';
import { updateFlow } from './updateFlow';

const at = (c: FlowContext, nowMs: number): FlowContext => ({ ...c, nowMs });

/** The garage picked for the first time: its story page just opened, at 0 ms. */
function atStory(c: FlowContext): Flow {
  const flow = atLevelSelect(c);
  updateFlow(flow, confirm(), c);
  expect(flow).toMatchObject({ screen: 'story', story: { panel: 0 } });
  return flow;
}

describe('the story page', () => {
  const fresh = (): FlowContext => ctx({ save: createSave() });
  const panels = storyOf('garage').length;

  it('plays by itself and ends on the briefing, once', () => {
    const c = fresh();
    const flow = atStory(c);
    let now = 0;
    for (let i = 1; i < panels; i++) {
      expect(updateFlow(flow, [], at(c, now + STORY_PANEL_MS - 1)).changed).toBe(false);
      now += STORY_PANEL_MS;
      updateFlow(flow, [], at(c, now));
      expect(flow.story?.panel).toBe(i);
    }
    updateFlow(flow, [], at(c, now + STORY_LAST_PANEL_MS - 1));
    expect(flow.screen).toBe('story');
    const update = updateFlow(flow, [], at(c, now + STORY_LAST_PANEL_MS));
    expect(update.effects).toEqual([{ type: 'saveChanged' }]);
    expect(flow).toMatchObject({ screen: 'intro', story: null });
    expect(c.save.storySeen).toEqual(['garage']);
    updateFlow(flow, back(), c);
    updateFlow(flow, confirm(), c);
    expect(flow.screen).toBe('intro');
  });

  it("moves on with anyone's confirm, but not in the same breath", () => {
    const c = fresh();
    const flow = atStory(c);
    updateFlow(flow, confirm(), at(c, STORY_PRESS_LOCK_MS - 1));
    expect(flow.story?.panel).toBe(0);
    updateFlow(flow, confirm('kb-left'), at(c, STORY_PRESS_LOCK_MS));
    expect(flow.story?.panel).toBe(1);
  });

  it("skips on one player's second back, not on two players' first", () => {
    const c = fresh();
    const flow = atStory(c);
    updateFlow(flow, back('pad-0'), at(c, 100));
    expect(storySkipper(flow, 100)).toBe(1);
    updateFlow(flow, back('kb-left'), at(c, 200));
    expect(flow.screen).toBe('story');
    expect(storySkipper(flow, 200)).toBe(2);
    expect(storySkipper(flow, 200 + STORY_SKIP_MS)).toBeNull();
    updateFlow(flow, back('kb-left'), at(c, 200 + STORY_SKIP_MS));
    expect(flow.screen).toBe('story');
    updateFlow(flow, back('kb-left'), at(c, 300 + STORY_SKIP_MS));
    expect(flow.screen).toBe('intro');
    expect(c.save.storySeen).toEqual(['garage']);
  });

  it('plays again with down on the briefing, which takes ready back', () => {
    const c = ctx();
    const flow = atLevelSelect(c);
    updateFlow(flow, confirm(), c);
    expect(flow.screen).toBe('intro');
    updateFlow(flow, confirm(), c);
    updateFlow(flow, down('kb-left'), c);
    expect(flow.screen).toBe('story');
    expect(flow.lobby.selections?.[1]?.ready).toBe(false);
  });

  it('skips levels without a page, and has nothing to replay there', () => {
    const c = ctx({ unlockAll: true, save: createSave() });
    const flow = atLevelSelect(c);
    updateFlow(flow, [press('pad-0', { nav: { x: 1, y: 0 } })], c);
    updateFlow(flow, confirm(), c);
    expect(flow.screen).toBe('intro');
    updateFlow(flow, down(), c);
    expect(flow.screen).toBe('intro');
  });
});

describe('the ending', () => {
  const START = 5000;
  const finished = (stars: number, c = ctx(), levelIndex = 0): [Flow, FlowContext] => {
    const flow = playing(c);
    flow.levelIndex = levelIndex;
    const end = at(c, START);
    expect(finishRound(flow, { score: stars * 60, stars }, end).effects).toEqual([
      { type: 'saveChanged' },
    ]);
    return [flow, end];
  };

  it("shows after a level's first win, and only then", () => {
    const c = ctx();
    expect(finished(0, c)[0].screen).toBe('results');
    const [won] = finished(1, c);
    expect(won).toMatchObject({ screen: 'ending', story: { panel: 0 }, results: { stars: 1 } });
    expect(finished(3, c)[0].screen).toBe('results');
  });

  it('is skipped for levels without one, and for pictures of the results', () => {
    expect(finished(3, ctx({ unlockAll: true }), 1)[0].screen).toBe('results');
    expect(finished(3, ctx({ skipEndings: true }))[0].screen).toBe('results');
  });

  it('gives way to the results by itself, which then wait for a press as always', () => {
    const [flow, c] = finished(2);
    updateFlow(flow, [], at(c, START + STORY_ENDING_MS - 1));
    expect(flow.screen).toBe('ending');
    const now = START + STORY_ENDING_MS;
    updateFlow(flow, [], at(c, now));
    expect(flow).toMatchObject({
      screen: 'results',
      story: null,
      results: { stars: 2, unlockedIndex: 1, endedAtMs: now },
    });
    expect(resultsReady(flow, now)).toBe(false);
    updateFlow(flow, confirm(), at(c, now + END_SCREEN_INPUT_DELAY_MS));
    expect(flow).toMatchObject({ screen: 'intro', levelIndex: 1 });
  });

  it('moves on with a press, but not from mashing at the buzzer', () => {
    const [flow, c] = finished(1);
    const early = at(c, START + END_SCREEN_INPUT_DELAY_MS - 1);
    updateFlow(flow, confirm(), early);
    updateFlow(flow, back(), early);
    updateFlow(flow, back(), early);
    expect(flow.screen).toBe('ending');
    updateFlow(flow, confirm('kb-left'), at(c, START + END_SCREEN_INPUT_DELAY_MS));
    expect(flow.screen).toBe('results');
  });
});
