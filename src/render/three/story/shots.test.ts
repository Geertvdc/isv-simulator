import { describe, expect, it } from 'vitest';
import { STORY_ENDINGS, STORY_PAGES } from '../../../sim/content';
import { MAX_PLAYERS } from '../../../sim/level';
import { LEVELS } from '../../../sim/levels';
import { ENDING_SHOTS, STORY_SHOTS, crewShot, crewSpotX } from './shots';

describe('story shots', () => {
  it.each([
    ['story page', STORY_PAGES, STORY_SHOTS],
    ['ending', STORY_ENDINGS, ENDING_SHOTS],
  ])('has a picture for every panel of every %s, of levels that exist', (_, pages, shots) => {
    expect(Object.keys(shots).sort()).toEqual(Object.keys(pages).sort());
    for (const [id, panels] of Object.entries(pages)) {
      expect(LEVELS.some((l) => l.id === id)).toBe(true);
      expect(shots[id]).toHaveLength(panels.length);
      for (const shot of shots[id] ?? []) expect(shot.founders).toHaveLength(MAX_PLAYERS);
    }
  });
});

describe('the crew line-up', () => {
  it('stands evenly across the picture, closer together in a wider one', () => {
    for (const aspect of [4 / 3, 16 / 9, 21 / 9]) {
      const xs = Array.from({ length: MAX_PLAYERS }, (_, i) => crewSpotX(i, aspect));
      expect(xs[0]).toBeGreaterThan(0.05);
      expect(xs.at(-1)).toBeLessThan(0.95);
      expect((xs[0] ?? 0) + (xs.at(-1) ?? 0)).toBeCloseTo(1);
    }
    expect(crewSpotX(0, 21 / 9)).toBeGreaterThan(crewSpotX(0, 16 / 9));
  });

  it('keeps a box on every empty spot', () => {
    expect(crewShot([]).props?.filter((p) => p.what === 'boxes')).toHaveLength(MAX_PLAYERS);
    expect(crewShot([true, false]).props?.filter((p) => p.what === 'boxes')).toHaveLength(2);
  });
});
