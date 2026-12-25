/**
 * The join lobby: who plays with which device. Player `n` gets color `n` and
 * spawn `n`, in join order.
 */

import { MAX_PLAYERS } from '../sim/level';
import type { PlayerBinding } from './commands';
import type { DeviceId, DevicePress } from './controller';
import { isGamepadDevice } from './gamepad';
import type { Selection } from '../flow/roster';

export interface Lobby {
  /** In join order: `players[0]` is player 1. */
  players: PlayerBinding[];
  started: boolean;
  /** Ephemeral session choices, keyed by stable player identity, not controller. */
  selections?: Record<number, Selection>;
}

export function createLobby(): Lobby {
  return { players: [], started: false };
}

function isBound(players: readonly PlayerBinding[], deviceId: DeviceId): boolean {
  return players.some((p) => p.deviceId === deviceId);
}

/**
 * The presses that ask for a seat: a device without one presses its own
 * confirm button. Enter presses the join button of both keyboard schemes; it
 * only asks for the first, and only while neither plays, so pressing it
 * again never seats a second player by accident.
 */
export function joinRequests(
  players: readonly PlayerBinding[],
  presses: readonly DevicePress[],
): DevicePress[] {
  const groups = new Set(
    presses.filter((p) => isBound(players, p.deviceId)).map((p) => p.joinGroup),
  );
  const asking: DevicePress[] = [];
  for (const press of presses) {
    if (isBound(players, press.deviceId)) continue;
    const alias = press.join && !press.interact;
    if (!press.interact && (!alias || groups.has(press.joinGroup))) continue;
    groups.add(press.joinGroup);
    asking.push(press);
  }
  return asking;
}

/**
 * The devices of joined players that confirmed this frame. Enter counts for
 * the first player at the keyboard only.
 */
export function confirmingDevices(
  players: readonly PlayerBinding[],
  presses: readonly DevicePress[],
): Set<DeviceId> {
  const devices = new Set<DeviceId>();
  const groups = new Set<string>();
  for (const { deviceId } of players) {
    const press = presses.find((p) => p.deviceId === deviceId);
    if (!press) continue;
    if (press.interact) devices.add(deviceId);
    else if (press.join && !groups.has(press.joinGroup)) devices.add(deviceId);
    if (press.join) groups.add(press.joinGroup);
  }
  return devices;
}

/** Seats everyone who asks (`joinRequests`) while there is room. Returns whether anyone joined. */
export function updateLobby(lobby: Lobby, presses: readonly DevicePress[]): boolean {
  if (lobby.started) return false;
  let changed = false;
  for (const { deviceId } of joinRequests(lobby.players, presses)) {
    if (lobby.players.length >= MAX_PLAYERS) break;
    lobby.players.push({ playerId: lobby.players.length + 1, deviceId });
    changed = true;
  }
  return changed;
}

/** Keeps only the players `stays` says, numbered 1 to n again in join order with their choices. */
export function keepPlayers(lobby: Lobby, stays: (player: PlayerBinding) => boolean): void {
  const kept = lobby.players.filter(stays);
  if (kept.length === lobby.players.length) return;
  const { selections } = lobby;
  lobby.players = kept.map((p, i) => ({ ...p, playerId: i + 1 }));
  if (!selections) return;
  lobby.selections = {};
  kept.forEach((p, i) => {
    const choice = selections[p.playerId];
    if (choice && lobby.selections) lobby.selections[i + 1] = choice;
  });
}

/**
 * Mid-game, a gamepad that isn't playing yet takes over the first player
 * whose gamepad got disconnected, when its join button is pressed. Mutates
 * `players`; returns whether a player changed hands.
 */
export function claimOrphanedPlayer(
  players: PlayerBinding[],
  presses: readonly DevicePress[],
  connected: ReadonlySet<DeviceId>,
): boolean {
  let changed = false;
  for (const press of presses) {
    if (!press.join || !isGamepadDevice(press.deviceId) || isBound(players, press.deviceId)) {
      continue;
    }
    const orphan = players.find((p) => isGamepadDevice(p.deviceId) && !connected.has(p.deviceId));
    if (!orphan) break;
    orphan.deviceId = press.deviceId;
    changed = true;
  }
  return changed;
}
