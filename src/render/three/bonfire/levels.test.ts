import { describe, expect, it } from 'vitest';
import { GARAGE, HACKATHON } from '../../../sim/levels';
import { dayClock } from '../atmosphere';
import { hallSpans, nightAt } from './levels';

describe('hallSpans', () => {
  it('finds the pit, the belt, the side rooms and the two lanes', () => {
    expect(hallSpans(HACKATHON.map)).toEqual({
      pit: { x0: 8.5, x1: 12.5, y0: 3.5, y1: 6.5 },
      belt: { x0: 7.5, x1: 13.5, y0: 2.5, y1: 7.5 },
      fortEdge: 5,
      fortFront: 6,
      serverEdge: 16,
      serverFront: 9,
      lanes: [
        [
          { x: 6, y: 4 },
          { x: 7, y: 4 },
        ],
        [
          { x: 14, y: 4 },
          { x: 15, y: 4 },
        ],
      ],
    });
  });

  it('is null for a map without a pit', () => {
    expect(hallSpans(GARAGE.map)).toBeNull();
  });
});

describe('the night', () => {
  const reorgs = HACKATHON.reorgs;
  const at = (seconds: number, reorgPhase: number, nextReorg: number) =>
    nightAt(dayClock({ tick: seconds * 60, reorgPhase, nextReorg, settings: { reorgs } }, true));

  it('goes from evening to sunrise and never back, though the layout does', () => {
    expect(at(0, 1, 0)).toBe(0);
    expect(at(58.5, 1, 0)).toBeCloseTo(0.5);
    expect(at(60, 2, 1)).toBe(1);
    expect(at(118.5, 2, 1)).toBeCloseTo(1.5);
    expect(at(120, 1, 2)).toBe(2);
    expect(at(179, 1, 2)).toBe(2);
  });
});
