import { describe, expect, it } from 'vitest';
import { DESIGN_SPRINT, GARAGE } from '../../../sim/levels';
import { ModelBuilder } from '../kit';
import { corrugated, cutout, ink, tape, write, writtenWidth } from './craft';
import { onPaper, sprintSpans } from './levels';

describe('sprintSpans', () => {
  it('finds the studio, the nook, the door and the hall', () => {
    const spans = sprintSpans(DESIGN_SPRINT.map);
    expect(spans).toEqual({
      studio: { x0: 0.5, x1: 5.5, y0: 0.5, y1: 4.5 },
      nook: { x0: 6.5, x1: 8.5, y0: 2.5, y1: 5.5 },
      door: { x: 2, y: 5 },
      hall: { back: 1, left: 9, right: 17 },
    });
    if (!spans) return;
    expect(onPaper(spans, 3, 2)).toBe(true);
    expect(onPaper(spans, 3, 6)).toBe(false);
  });

  it('is null for a map without a revolving door', () => {
    expect(sprintSpans(GARAGE.map)).toBeNull();
  });
});

describe('the craft kit', () => {
  const build = () => {
    const b = new ModelBuilder();
    ink(b, [
      [0, 0],
      [1, 1],
    ]);
    write(b, "It's 1. build? 100%");
    cutout(
      b,
      [
        [0, 0],
        [0, 1],
        [1, 0],
      ],
      {},
      { outline: 0.03 },
    );
    corrugated(b, 2, 0.2);
    tape(b, 0.5, 0.1);
    return b.build().body.getAttribute('position').array;
  };

  it('draws the same thing every time', () => {
    const a = build();
    expect(a.length).toBeGreaterThan(0);
    expect(a.some(Number.isNaN)).toBe(false);
    expect(build()).toEqual(a);
  });

  it('knows how wide its lettering is', () => {
    expect(writtenWidth('YOTTA', 0.6)).toBeGreaterThan(writtenWidth('YO', 0.6));
  });
});
