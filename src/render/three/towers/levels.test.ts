import { describe, expect, it } from 'vitest';
import { GARAGE, MONOREPO } from '../../../sim/levels';
import { towerSpans, tribeAt } from './levels';

describe('towerSpans', () => {
  it('finds the courtyard and puts the seam between the ship hatches', () => {
    const spans = towerSpans(MONOREPO.map);
    expect(spans).toEqual({ yard: { x0: 6.5, x1: 14.5, y0: 0.5, y1: 3.5 }, seam: 10.5 });
    if (!spans) return;
    expect(tribeAt(spans, 10)).toBe('fe');
    expect(tribeAt(spans, 11)).toBe('be');
  });

  it('is null for a map without gaps', () => {
    expect(towerSpans(GARAGE.map)).toBeNull();
  });
});
