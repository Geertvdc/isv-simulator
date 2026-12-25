import { describe, expect, it } from 'vitest';
import { CHAPTERS, LEVELS } from '../levels';
import { STORIES, lossNote } from '.';

const LINES = Object.values(STORIES).flatMap(({ page, ending }) => [...page, ...ending].flat());

describe('the story', () => {
  it('tells levels that exist, in campaign order', () => {
    const told = Object.keys(STORIES);
    expect(told).toEqual(LEVELS.map((l) => l.id).filter((id) => told.includes(id)));
  });

  it('tells whole chapters', () => {
    for (const { levels } of CHAPTERS) {
      const told = levels.filter((l) => STORIES[l.id]).length;
      expect([0, levels.length]).toContain(told);
    }
  });

  it('has four panels before a round and one after, all with words', () => {
    for (const { page, ending } of Object.values(STORIES)) {
      expect(page).toHaveLength(4);
      expect(ending).toHaveLength(1);
      for (const panel of [...page, ...ending]) expect(panel.length).toBeGreaterThan(0);
    }
  });

  it('keeps lines short enough to read off a couch', () => {
    for (const { text } of LINES)
      for (const row of text.split('\n')) expect(row.length, row).toBeLessThanOrEqual(56);
  });
});

describe('lossNote', () => {
  it("is Mom's, for a round in her garage without a star", () => {
    expect(lossNote('garage', 0)?.text).toContain("Dinner's ready.");
    expect(lossNote('garage', 1)).toBeNull();
    expect(lossNote('open-plan', 0)).toBeNull();
  });
});
