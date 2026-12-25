import { describe, expect, it } from 'vitest';
import { createFlow } from '../flow/flow';
import { storyViewOf } from './storyView';

describe('storyViewOf', () => {
  it('films the crew with their roles, and the story up to its panel', () => {
    const flow = createFlow();
    expect(storyViewOf(flow, ['garage'])).toBeNull();
    expect(storyViewOf(null, ['garage'])).toBeNull();
    flow.lobby.players.push({ playerId: 1, deviceId: 'pad-0' });
    flow.lobby.selections = { 1: { roleId: 'qa', ready: true } };
    const cast = [{ playerId: 1, roleId: 'qa', ready: true }];
    flow.screen = 'lobby';
    expect(storyViewOf(flow, ['garage'])).toEqual({ kind: 'crew', cast });
    flow.screen = 'story';
    flow.story = { panel: 2, atMs: 0, skip: null };
    expect(storyViewOf(flow, ['garage'])).toEqual({
      kind: 'page',
      cast,
      levelId: 'garage',
      ending: false,
      panel: 2,
    });
    flow.screen = 'ending';
    expect(storyViewOf(flow, ['garage'])).toMatchObject({ kind: 'page', ending: true });
  });
});
