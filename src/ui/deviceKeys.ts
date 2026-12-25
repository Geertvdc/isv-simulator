/** Which keys a device's own buttons are, as they are printed on keycaps. */

import type { DeviceId } from '../input/controller';
import { LEFT_KEYS, RIGHT_KEYS } from '../input/keyboard';
import { el } from './dom';

export interface DeviceKeys {
  /** Joins, readies and picks up. */
  interact: string;
  work: string;
}

const GAMEPAD: DeviceKeys = { interact: 'A', work: 'X' };
const KEYBOARD: Readonly<Record<DeviceId, DeviceKeys>> = {
  [LEFT_KEYS.deviceId]: { interact: 'E', work: 'Q' },
  [RIGHT_KEYS.deviceId]: { interact: 'R⇧', work: '/' },
};

/** The buttons of `deviceId`; anything that isn't a keyboard scheme is a gamepad. */
export function deviceKeys(deviceId: DeviceId): DeviceKeys {
  return KEYBOARD[deviceId] ?? GAMEPAD;
}

export function keycap(key: string): HTMLElement {
  const cap = document.createElement('kbd');
  cap.className = 'keycap';
  cap.textContent = key;
  if (key === 'R⇧') cap.title = 'Right Shift';
  return cap;
}

/**
 * What each empty seat asks for, in seat order: the keyboard's free halves
 * first, then gamepads. `null` is a gamepad only.
 */
export function seatKeys(taken: readonly DeviceId[], empty: number): (string | null)[] {
  const free = [LEFT_KEYS, RIGHT_KEYS]
    .filter((scheme) => !taken.includes(scheme.deviceId))
    .map((scheme) => deviceKeys(scheme.deviceId).interact);
  return Array.from({ length: empty }, (_, i) => free[i] ?? null);
}

/** Keycaps and words in a row: strings are words, `{ key }` a keycap. */
export function keyLine(
  className: string,
  ...parts: readonly (string | { key: string })[]
): HTMLElement {
  const line = el('span', className);
  line.append(...parts.map((p) => (typeof p === 'string' ? el('span', '', p) : keycap(p.key))));
  return line;
}
