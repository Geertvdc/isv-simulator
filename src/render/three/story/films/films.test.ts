import { describe, expect, it } from 'vitest';
import { MAX_PLAYERS } from '../../../../sim/level';
import { STORIES } from '../../../../sim/story';
import { crewShot, crewSpotX } from '../crewShot';
import { movingBoxes } from '../props';
import { FILMS } from '.';

describe('the films', () => {
  it('are of the levels with a story', () => {
    expect(Object.keys(FILMS)).toEqual(Object.keys(STORIES));
  });

  it.each(Object.keys(FILMS))('%s has a picture for every panel, with room for everyone', (id) => {
    const film = FILMS[id];
    const story = STORIES[id];
    expect(film?.page).toHaveLength(story?.page.length ?? 0);
    expect(film?.ending).toHaveLength(story?.ending.length ?? 0);
    for (const shot of [...(film?.page ?? []), ...(film?.ending ?? [])])
      expect(shot.founders).toHaveLength(MAX_PLAYERS);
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
    expect(crewShot([]).props?.filter((p) => p.what === movingBoxes)).toHaveLength(MAX_PLAYERS);
    expect(crewShot([true, false]).props?.filter((p) => p.what === movingBoxes)).toHaveLength(2);
  });
});
