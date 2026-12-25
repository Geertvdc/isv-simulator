/** One frame of the screens around a round: presses in, a new screen and effects out. */

import type { DevicePress } from '../input/controller';
import { confirmingDevices, createLobby, keepPlayers, updateLobby } from '../input/lobby';
import {
  CREW_GO_LOCK_MS,
  CREW_GO_STEPS,
  CREW_GO_STEP_MS,
  DEMO_IDLE_MS,
  DEMO_KIOSK_IDLE_MS,
  DEMO_RESULTS_MS,
} from '../sim/balance';
import { configureRoster, resetReadiness, rosterPresses, selection } from './roster';
import {
  type Flow,
  type FlowContext,
  type FlowUpdate,
  type Screen,
  COUNTDOWN_MS,
  changePlayers,
  goTo,
  hasAnything,
  isBack,
  isConfirm,
  quitToTitle,
  resultsReady,
} from './flow';
import { updateJoinCodeScreen } from './joinFlow';
import { back, confirm, navigate, startCountdown, startLevel } from './menuActions';
import { openStory, storyOf, updateStory } from './story';

/** How long a ready crew waits before it sets off. */
const CREW_GO_MS = CREW_GO_STEPS * CREW_GO_STEP_MS;

/** Screens a kiosk leaves for the demo when nobody presses anything for a while. */
const KIOSK_IDLE_SCREENS: readonly Screen[] = [
  'lobby',
  'levelSelect',
  'intro',
  'results',
  'paused',
  'credits',
];

/**
 * Applies this frame's presses. On the title and in the lobby any device
 * counts; after the lobby only devices that joined. One confirm or back
 * counts per frame, so Enter (which presses on both keyboard schemes) acts
 * once.
 */
export function updateFlow(
  flow: Flow,
  presses: readonly DevicePress[],
  ctx: FlowContext,
): FlowUpdate {
  const update: FlowUpdate = { changed: false, effects: [] };
  if (presses.some(hasAnything)) flow.lastPressMs = ctx.nowMs;
  if (flow.screen === 'demo') return updateDemo(flow, presses, ctx);
  if (isIdle(flow, ctx)) return startDemo(flow, ctx);
  if (flow.screen === 'lobby') return updateLobbyScreen(flow, presses, ctx);
  if (flow.screen === 'joinCode') return updateJoinCodeScreen(flow, presses);
  // Online, the server's flow drives the screens; this one waits for the room to end.
  if (flow.screen === 'online') return update;
  if (ctx.practice && flow.screen === 'levelSelect') {
    changePlayers(flow);
    return { changed: true, effects: [{ type: 'stopRound' }] };
  }
  // Nobody can do anything during the countdown, not even pause: it only waits.
  if (flow.screen === 'countdown') {
    if (ctx.nowMs - flow.countdownStartMs < COUNTDOWN_MS) return update;
    goTo(flow, 'playing');
    return { changed: true, effects: [] };
  }
  const joined = new Set(flow.lobby.players.map((p) => p.deviceId));
  const own = flow.lobby.started ? presses.filter((p) => joined.has(p.deviceId)) : presses;
  if (flow.screen === 'story' || flow.screen === 'ending') return updateStory(flow, own, ctx);
  if (flow.screen === 'intro') {
    if (own.some(isBack)) {
      back(flow, update);
      return { ...update, changed: true };
    }
    // Down: the story once more.
    if (own.some((p) => p.nav.y > 0) && storyOf(ctx.levelIds[flow.levelIndex] ?? '').length > 0) {
      resetReadiness(flow.lobby);
      openStory(flow, ctx);
      return { changed: true, effects: [] };
    }
    const changed = rosterPresses(flow.lobby, 'intro', own);
    if (crewReady(flow, ctx)) {
      startCountdown(flow, ctx);
      return { changed: true, effects: [{ type: 'lockRoster' }] };
    }
    return { changed, effects: [] };
  }
  if (own.length === 0) return update;

  if (flow.screen === 'title' && !flow.awake) {
    if (!own.some(hasAnything)) return update;
    flow.awake = true;
    flow.menuIndex = 0;
    return { changed: true, effects: [] };
  }
  if (flow.screen === 'playing') {
    if (!own.some((p) => p.menu)) return update;
    goTo(flow, 'paused');
    return { changed: true, effects: [] };
  }
  if (flow.screen === 'results' && !resultsReady(flow, ctx.nowMs)) return update;

  for (const press of own) {
    if (navigate(flow, press, ctx, update)) update.changed = true;
  }
  const action = own.find((p) => isConfirm(p) || isBack(p));
  if (action) {
    const screen = flow.screen;
    if (isBack(action)) back(flow, update);
    else confirm(flow, ctx, update);
    if (flow.screen !== screen) update.changed = true;
  }
  return update;
}

/** Whether nobody pressed anything for long enough that the demo should start. */
function isIdle(flow: Flow, ctx: FlowContext): boolean {
  if (!ctx.demo || ctx.demo.levels.length === 0) return false;
  const idleMs = ctx.nowMs - flow.lastPressMs;
  if (flow.screen === 'title') return idleMs >= DEMO_IDLE_MS;
  return ctx.demo.kiosk && KIOSK_IDLE_SCREENS.includes(flow.screen) && idleMs >= DEMO_KIOSK_IDLE_MS;
}

/** Bots start a round of the next demo level; whoever had joined is let go. */
function startDemo(flow: Flow, ctx: FlowContext): FlowUpdate {
  const levels = ctx.demo?.levels ?? [];
  const levelIndex = levels[flow.demoRounds % levels.length];
  if (levelIndex === undefined) return { changed: false, effects: [] };
  flow.demoRounds++;
  flow.levelIndex = levelIndex;
  flow.lobby = createLobby();
  flow.demoEnd = null;
  goTo(flow, 'demo');
  return { changed: true, effects: [{ type: 'startLevel', levelIndex }] };
}

/** Any button ends the demo on the title, menu up; a finished demo round moves on to the next. */
function updateDemo(flow: Flow, presses: readonly DevicePress[], ctx: FlowContext): FlowUpdate {
  if (presses.some(hasAnything)) {
    flow.awake = true;
    quitToTitle(flow);
    return { changed: true, effects: [{ type: 'stopRound' }] };
  }
  if (flow.demoEnd && ctx.nowMs - flow.demoEnd.atMs >= DEMO_RESULTS_MS) {
    return startDemo(flow, ctx);
  }
  return { changed: false, effects: [] };
}

/**
 * The crew screen: everyone joins, picks a role and readies with their own
 * confirm button. Once all are ready it moves on after a moment, or right
 * away when a ready player confirms again; someone joining, changing role or
 * backing out stops it. Back undoes ready first, then gives up the seat, and
 * goes to the title once nobody is left.
 */
function updateLobbyScreen(
  flow: Flow,
  presses: readonly DevicePress[],
  ctx: FlowContext,
): FlowUpdate {
  const { lobby } = flow;
  const backs = undoingDevices(lobby, presses);
  if (presses.some(isBack) && lobby.players.length === 0 && !flow.online) {
    quitToTitle(flow);
    return { changed: true, effects: [] };
  }
  let changed = false;
  const leaving = new Set<string>();
  for (const { playerId, deviceId } of lobby.players) {
    if (!backs.has(deviceId)) continue;
    if (selection(lobby, playerId).ready) {
      configureRoster(lobby, 'lobby', { type: 'ready', playerId, ready: false });
      changed = true;
      // Online, back belongs to each browser: it leaves the room (`onlineMenuPresses`).
    } else if (!flow.online) leaving.add(deviceId);
  }
  if (leaving.size > 0) {
    keepPlayers(lobby, (p) => !leaving.has(p.deviceId));
    changed = true;
  }
  const rest = presses.filter((p) => !isBack(p));
  // Decided before anyone joins, so the press that takes a seat doesn't also ready it.
  const confirming = confirmingDevices(lobby.players, rest);
  const wasReady = crewReady(flow, ctx);
  if (rosterPresses(lobby, 'lobby', rest)) changed = true;
  if (updateLobby(lobby, rest)) changed = true;
  for (const { playerId, deviceId } of lobby.players) {
    if (!confirming.has(deviceId) || selection(lobby, playerId).ready) continue;
    configureRoster(lobby, 'lobby', { type: 'ready', playerId, ready: true });
    changed = true;
  }

  if (!crewReady(flow, ctx)) {
    if (flow.crewReadyAtMs !== null) changed = true;
    flow.crewReadyAtMs = null;
    return { changed, effects: [] };
  }
  if (flow.crewReadyAtMs === null) {
    flow.crewReadyAtMs = ctx.nowMs;
    return { changed: true, effects: [] };
  }
  const waitedMs = ctx.nowMs - flow.crewReadyAtMs;
  const goNow = wasReady && confirming.size > 0 && waitedMs >= CREW_GO_LOCK_MS;
  if (!goNow && waitedMs < CREW_GO_MS) return { changed, effects: [] };
  lobby.started = true;
  const update: FlowUpdate = { changed: true, effects: [] };
  if (ctx.practice) startLevel(flow, 0, ctx, update);
  else goTo(flow, 'levelSelect');
  return update;
}

/**
 * The seated devices that take a step back. Esc is one key for both halves of
 * the keyboard, so it undoes one step: the last ready there, or else the last seat.
 */
function undoingDevices(lobby: Flow['lobby'], presses: readonly DevicePress[]): Set<string> {
  const devices = new Set<string>();
  const shared = new Set<string>();
  const lastFirst = [...lobby.players].reverse();
  const isReady = (playerId: number): boolean => selection(lobby, playerId).ready;
  const order = [
    ...lastFirst.filter((p) => isReady(p.playerId)),
    ...lastFirst.filter((p) => !isReady(p.playerId)),
  ];
  for (const { deviceId } of order) {
    const press = presses.find((p) => p.deviceId === deviceId && isBack(p));
    if (!press) continue;
    if (!press.dash) {
      if (shared.has(press.joinGroup)) continue;
      shared.add(press.joinGroup);
    }
    devices.add(deviceId);
  }
  return devices;
}

/** Whether everyone who takes part (someone whose connection dropped doesn't) is ready. */
function crewReady(flow: Flow, ctx: FlowContext): boolean {
  const crew = flow.lobby.players.filter((p) => ctx.participates?.(p.deviceId) ?? true);
  return crew.length > 0 && crew.every((p) => selection(flow.lobby, p.playerId).ready);
}
