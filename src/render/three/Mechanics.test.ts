import { describe, expect, it } from 'vitest';
import { joinedPuddle } from './Mechanics';

describe('joinedPuddle', () => {
  const box = (wet: Parameters<typeof joinedPuddle>[0]) => {
    const g = joinedPuddle(wet);
    g.computeBoundingBox();
    const b = g.boundingBox;
    if (!b) throw new Error('empty puddle');
    return b;
  };
  const dry = { up: false, right: false, down: false, left: false };

  it('meets the next wet tile at the edge and stops short of a dry one', () => {
    const b = box({ ...dry, right: true });
    expect(b.max.x).toBeCloseTo(0.5);
    expect(b.min.x).toBeCloseTo(-0.42);
    expect(b.max.z).toBeCloseTo(0.42);
    expect(b.min.z).toBeCloseTo(-0.42);
  });

  it("runs toward the grid's down (+z) when the tile below is wet", () => {
    expect(box({ ...dry, down: true }).max.z).toBeCloseTo(0.5);
    expect(box({ ...dry, up: true }).min.z).toBeCloseTo(-0.5);
  });

  it('lies flat, facing up', () => {
    const n = joinedPuddle(dry).getAttribute('normal');
    for (let i = 0; i < n.count; i++) expect(n.getY(i)).toBeCloseTo(1);
  });
});
