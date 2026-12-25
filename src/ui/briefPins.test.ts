import { describe, expect, it } from 'vitest';
import { GARAGE } from '../sim/levels';
import { briefPins } from './briefPins';

describe('briefPins', () => {
  it('numbers the garage in the order a ticket goes, each pin beside its station', () => {
    const { pins, route } = briefPins(GARAGE.map, { width: 1440, height: 810 });
    expect(pins.map((p) => `${p.number} ${p.side}`)).toEqual([
      '1 above',
      '2 above',
      '3 right',
      '4 right',
      '5 left',
    ]);
    expect(route).toHaveLength(5);
  });

  it('keeps every pin on a narrow screen', () => {
    const { pins } = briefPins(GARAGE.map, { width: 1024, height: 768 });
    expect(pins.slice(2).every((p) => p.side === 'left')).toBe(true);
    for (const pin of pins) expect(pin.x).toBeLessThan(1024);
  });
});
