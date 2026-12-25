/**
 * This browser's side of an online room, as plain data: the connection's
 * status, who is in the room, the room's unlocks, and the room's screen flow
 * as the server last sent it. The client doesn't run a flow of its own while
 * online: it shows this one and sends its presses to the server.
 *
 * Pure like the rest of `src/flow`: the scene feeds in what the network
 * wrapper (`src/net/client.ts`) reports.
 */

import { selection } from './roster';
import type { DevicePress } from '../input/controller';
import type { LobbyMember, ServerMessage } from '../net/protocol';
import { NET_LEAVE_CONFIRM_MS, TICKS_PER_SECOND } from '../sim/balance';
import type { PlayerId } from '../sim/state';
import {
  type Flow,
  type MenuItem,
  type OnlineError,
  type Screen,
  isConfirm,
  menuItems,
} from './flow';
import type { LevelRecord } from './save';

/** How this browser got into the room. */
export type OnlineRole = 'host' | 'join';

export type OnlineStatus =
  /** Creating or joining the room. */
  | 'connecting'
  /** A reloaded page getting back into its room with the stored ticket. */
  | 'rejoining'
  | 'connected'
  /** The connection dropped; the network library is trying to get it back. */
  | 'reconnecting'
  /** Over: left, refused or lost (see `error`). */
  | 'closed';

export interface OnlineState {
  role: OnlineRole;
  status: OnlineStatus;
  /** Why it closed or never opened; `null` while all is well or after leaving on purpose. */
  error: OnlineError | null;
  /** This browser's session in the room, once connected. */
  sessionId: string | null;
  joinCode: string | null;
  /** In join order; the host has `isHost`. */
  members: LobbyMember[];
  /** The room's progress (the host's levels): what the level select shows. */
  levels: Record<string, LevelRecord>;
  /** The room's flow from the last snapshot; `null` until the first one. */
  flow: Flow | null;
  /** The newest server tick heard of. */
  serverTick: number;
  /** The level of the round loaded on the server, if any. */
  levelId: string | null;
  /** When back was pressed once in the lobby (a second press soon after leaves); `null`: not armed. */
  leaveArmedAtMs: number | null;
  /** Why the server said it is closing the room, if it did. */
  closing: 'idle' | 'shutdown' | null;
  /**
   * This browser's own room menu (`ROOM_MENU_ITEMS`), open on its highlighted
   * line, or `null` when closed. For a guest: the room's pause menu is the
   * host's, so Esc or Start opens this one to leave from.
   */
  roomMenu: number | null;
  setupError?: string | null;
}

export function createOnline(role: OnlineRole): OnlineState {
  return {
    role,
    status: 'connecting',
    error: null,
    sessionId: null,
    joinCode: null,
    members: [],
    levels: {},
    flow: null,
    serverTick: 0,
    levelId: null,
    leaveArmedAtMs: null,
    closing: null,
    roomMenu: null,
  };
}

/** The lines of a guest's own room menu. */
export const ROOM_MENU_ITEMS: readonly MenuItem[] = ['keepPlaying', 'leaveRoom'];

/** A reloaded page on its way back into room `joinCode`. */
export function createRejoin(role: OnlineRole, joinCode: string): OnlineState {
  return { ...createOnline(role), status: 'rejoining', joinCode };
}

/** The room was created or joined. */
export function onlineConnected(state: OnlineState, sessionId: string, joinCode: string): void {
  state.status = 'connected';
  state.error = null;
  state.sessionId = sessionId;
  state.joinCode = joinCode;
}

/** The connection changed; an error says why it closed. */
export function setOnlineStatus(
  state: OnlineState,
  status: OnlineStatus,
  error: OnlineError | null = null,
): void {
  state.status = status;
  if (status === 'closed') state.error = closeError(state, error);
}

/** Why the room closed, as the player should read it: the server's own reason first. */
function closeError(state: OnlineState, error: OnlineError | null): OnlineError | null {
  if (state.closing === 'shutdown') return 'serverShutdown';
  if (state.closing === 'idle') return 'roomClosed';
  return error;
}

/**
 * What a refused join's code (an `ErrorCode`, or any other text) means
 * for the player. Our own codes come through; anything else (the library's
 * own errors) means the server couldn't be reached or answered something we
 * don't understand.
 */
export function onlineErrorFromCode(code: string): OnlineError {
  switch (code) {
    case 'wrongCode':
    case 'roomFull':
    case 'serverFull':
    case 'protocolMismatch':
      return code;
    default:
      return 'unreachable';
  }
}

/**
 * Applies a message from the server. Returns whether anything shown
 * changed (a snapshot whose flow is the same as before changes nothing).
 */
export function applyServerMessage(state: OnlineState, message: ServerMessage): boolean {
  switch (message.type) {
    case 'welcome':
      state.sessionId = message.sessionId;
      state.joinCode = message.joinCode;
      state.serverTick = Math.max(state.serverTick, message.serverTick);
      return true;
    case 'lobby':
      state.joinCode = message.joinCode;
      state.members = message.members;
      state.levels = message.levels;
      return true;
    case 'snapshot': {
      state.serverTick = Math.max(state.serverTick, message.serverTick);
      const same =
        state.flow !== null && JSON.stringify(state.flow) === JSON.stringify(message.flow);
      state.flow = message.flow;
      if (!message.game) state.levelId = null;
      return !same;
    }
    case 'roundStart':
      state.levelId = message.levelId;
      state.serverTick = Math.max(state.serverTick, message.snapshot.serverTick);
      return true;
    case 'closing':
      state.closing = message.reason;
      return true;
    case 'pong':
      return false;
    case 'error':
      state.setupError = message.message;
      return true;
  }
}

/** The room's clock in ms, for the countdown and the results delay (the flow's `nowMs`). */
export function onlineNowMs(state: OnlineState): number {
  return (state.serverTick * 1000) / TICKS_PER_SECOND;
}

export function onlineHost(state: OnlineState): LobbyMember | undefined {
  return state.members.find((m) => m.isHost);
}

export function isOnlineHost(state: OnlineState): boolean {
  return state.sessionId !== null && onlineHost(state)?.sessionId === state.sessionId;
}

/** Others in the room whose connection dropped (the room waits for them), in join order. */
export function reconnectingMembers(state: OnlineState): LobbyMember[] {
  return state.members.filter((m) => !m.connected && m.sessionId !== state.sessionId);
}

const ROUND_SCREENS: readonly Screen[] = ['story', 'intro', 'countdown', 'playing', 'paused'];

/** A round is on and none of its players are on this machine: this browser watches. */
export function isSpectating(state: OnlineState): boolean {
  const screen = state.flow?.screen;
  return (
    state.status === 'connected' &&
    screen !== undefined &&
    ROUND_SCREENS.includes(screen) &&
    localBindings(state).length === 0
  );
}

/** Between rounds with no player of our own: a join press gets one for the next round. */
export function canJoinNextRound(state: OnlineState): boolean {
  const screen = state.flow?.screen;
  return (
    state.status === 'connected' &&
    (screen === 'levelSelect' || screen === 'results') &&
    localBindings(state).length === 0
  );
}

/** Whether a second back in the online lobby leaves now (the first one was a moment ago). */
export function leaveArmed(state: OnlineState, nowMs: number): boolean {
  return state.leaveArmedAtMs !== null && nowMs - state.leaveArmedAtMs < NET_LEAVE_CONFIRM_MS;
}

/** Screens only the host's devices drive online (the server ignores everyone else's presses). */
export const HOST_SCREENS: readonly Screen[] = ['levelSelect', 'paused', 'results'];

/** This browser waits for the host: the room is on a screen only the host drives. */
export function hostIsChoosing(state: OnlineState): boolean {
  const screen = state.flow?.screen;
  return screen !== undefined && HOST_SCREENS.includes(screen) && !isOnlineHost(state);
}

/** A couch player of a member, with the device id as it is on that member's machine. */
export interface OnlinePlayer {
  playerId: PlayerId;
  deviceId: string;
}

export interface OnlineMemberView {
  member: LobbyMember;
  /** This browser. */
  isYou: boolean;
  /** The member's joined couch players, in player order. */
  players: OnlinePlayer[];
}

/**
 * Everyone in the room with their joined players. Device ids in the room are
 * `<sessionId>:<deviceId>`; the part after the colon is the member's own.
 */
export function membersWithPlayers(state: OnlineState): OnlineMemberView[] {
  const players = state.flow?.lobby.players ?? [];
  return state.members.map((member) => {
    const prefix = `${member.sessionId}:`;
    return {
      member,
      isYou: member.sessionId === state.sessionId,
      players: players
        .filter((p) => p.deviceId.startsWith(prefix))
        .map((p) => ({ playerId: p.playerId, deviceId: p.deviceId.slice(prefix.length) })),
    };
  });
}

/**
 * The players bound to this browser's devices, with the local device ids:
 * whose inputs this machine sends during a round. Empty for a spectator.
 */
export function localBindings(state: OnlineState): OnlinePlayer[] {
  return membersWithPlayers(state).find((m) => m.isYou)?.players ?? [];
}

function isBack(press: DevicePress): boolean {
  return press.dash || press.menu;
}

/**
 * What this frame's presses mean online: `send` goes to the server as a
 * `menu` message, `leave` leaves the room, `changed` says the screen should
 * redraw (the lobby's leave hint).
 *
 * - Back on the room's lobby first undoes ready, then asks: the first back arms it ("press Esc
 *   again"), a second within `NET_LEAVE_CONFIRM_MS` leaves.
 * - While reconnecting nothing is sent and nothing leaves (Esc to pause in a
 *   wifi blip must not walk out of the room); the Leave button still works.
 * - While connecting, rejoining or after the room closed, back leaves.
 * - Everything else is the server's to judge, so it all goes there.
 */
export function onlineMenuPresses(
  state: OnlineState,
  presses: readonly DevicePress[],
  nowMs: number,
): { send: DevicePress[]; leave: boolean; changed: boolean } {
  const back = presses.some(isBack);
  if (state.status === 'reconnecting') return { send: [], leave: false, changed: false };
  if (state.status !== 'connected' || state.flow === null) {
    return { send: [], leave: back, changed: false };
  }
  if (state.flow.screen === 'lobby') {
    state.roomMenu = null;
    const send = presses.filter((p) => !isBack(p));
    let changed = false;
    if (state.leaveArmedAtMs !== null && !leaveArmed(state, nowMs)) {
      state.leaveArmedAtMs = null;
      changed = true;
    }
    if (!back) return { send, leave: false, changed };
    // A ready player's back only takes their ready back.
    const { lobby } = state.flow;
    if (localBindings(state).some((p) => selection(lobby, p.playerId).ready)) {
      return { send: [...presses], leave: false, changed };
    }
    if (leaveArmed(state, nowMs)) return { send, leave: true, changed };
    state.leaveArmedAtMs = nowMs;
    return { send, leave: false, changed: true };
  }
  if (state.leaveArmedAtMs !== null) state.leaveArmedAtMs = null;
  if (state.roomMenu !== null) return roomMenuPresses(state, presses);
  // The host picked Leave room in the room's pause or results menu: only this browser goes.
  const item = menuItems(state.flow)[state.flow.menuIndex];
  if (item === 'leaveRoom' && isOnlineHost(state) && presses.some(isConfirm)) {
    return { send: [], leave: true, changed: false };
  }
  // A guest's Esc or Start opens their own room menu; the server would ignore it anyway.
  if (!isOnlineHost(state) && presses.some((p) => p.menu)) {
    state.roomMenu = 0;
    return { send: [], leave: false, changed: true };
  }
  return { send: [...presses], leave: false, changed: false };
}

/** Moving through and picking from the open room menu; nothing goes to the server. */
function roomMenuPresses(
  state: OnlineState,
  presses: readonly DevicePress[],
): { send: DevicePress[]; leave: boolean; changed: boolean } {
  const at = state.roomMenu ?? 0;
  if (presses.some(isBack)) {
    state.roomMenu = null;
    return { send: [], leave: false, changed: true };
  }
  if (presses.some(isConfirm)) {
    if (ROOM_MENU_ITEMS[at] === 'leaveRoom') return { send: [], leave: true, changed: false };
    state.roomMenu = null;
    return { send: [], leave: false, changed: true };
  }
  const step = presses.reduce((sum, p) => sum + p.nav.y, 0);
  const next = Math.min(Math.max(at + Math.sign(step), 0), ROOM_MENU_ITEMS.length - 1);
  if (next === at) return { send: [], leave: false, changed: false };
  state.roomMenu = next;
  return { send: [], leave: false, changed: true };
}

/** Whether this browser's room menu is open: its players stand still meanwhile. */
export function roomMenuOpen(state: OnlineState): boolean {
  return state.roomMenu !== null;
}
