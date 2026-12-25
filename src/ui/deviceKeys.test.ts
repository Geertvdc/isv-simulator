import { describe, expect, it } from 'vitest';
import { deviceKeys, seatKeys } from './deviceKeys';

describe('device keys', () => {
  it("shows each device's own buttons", () => {
    expect(deviceKeys('kb-left')).toEqual({ interact: 'E', work: 'Q' });
    expect(deviceKeys('kb-right')).toEqual({ interact: 'R⇧', work: '/' });
    expect(deviceKeys('pad-2')).toEqual({ interact: 'A', work: 'X' });
  });

  it('offers the free halves of the keyboard first, then gamepads', () => {
    expect(seatKeys([], 4)).toEqual(['E', 'R⇧', null, null]);
    expect(seatKeys(['kb-left', 'pad-0'], 2)).toEqual(['R⇧', null]);
  });
});
