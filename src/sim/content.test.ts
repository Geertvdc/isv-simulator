import { describe, expect, it } from 'vitest';
import { lossNote } from './content';

describe('lossNote', () => {
  it("is Mom's, for a round in her garage without a star", () => {
    expect(lossNote('garage', 0)?.text).toContain("Dinner's ready.");
    expect(lossNote('garage', 1)).toBeNull();
    expect(lossNote('open-plan', 0)).toBeNull();
  });
});
