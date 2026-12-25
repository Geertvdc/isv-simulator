/** The briefing over the level before a round, and the countdown after it. */

import { isOnlineHost, localBindings, membersWithPlayers } from '../flow/online';
import { selection } from '../flow/roster';
import { storyOf } from '../flow/story';
import { type Workload, coverageHint, roleFit, workloadForecast } from '../flow/workload';
import type { FlowView } from '../render/GameScene';
import { playerCssColor } from '../render/playerColors';
import { SHIP_IT_BANNER_MS, TICKS_PER_SECOND } from '../sim/balance';
import {
  BRIEF_GUEST_HINT,
  BRIEF_GUIDE_TITLE,
  BRIEF_HINT,
  BRIEF_KEYS,
  BRIEF_STORY_HINT,
  COUNTDOWN_GO_TEXT,
  INTRO_CONTROLS,
  INTRO_ORDERS_TITLE,
  LEVEL_BLURBS,
  LEVEL_INTRO_TIPS,
  LEVEL_NOTES,
  ROLE_FIT_TEXT,
  ROLE_SHORT_LABELS,
  goalPointsText,
  goalTimeText,
  levelLabel,
} from '../sim/content';
import { CHAPTERS, type Level, levelById, settingsForPlayers } from '../sim/levels';
import { briefPins } from './briefPins';
import { type Seat, readyButton, roleArrows } from './crew';
import { deviceKeys, keyLine } from './deviceKeys';
import { type Mounted, button, el, keepActivationKeys, mountScreen } from './dom';
import { introPicture } from './introPicture';
import { levelRecipes } from './recipes';
import type { RosterDispatch } from './roles';
import type { ScreenView } from './screens';
import { statusBar } from './statusBar';
import { stepChips } from './stepTiles';

/** Where level `levelId` sits: its chapter and level number, counted from 1. */
function placeOf(levelId: string): { chapter: number; level: number } | null {
  for (const [c, chapter] of CHAPTERS.entries()) {
    const l = chapter.levels.findIndex((level) => level.id === levelId);
    if (l >= 0) return { chapter: c + 1, level: l + 1 };
  }
  return null;
}

function levelOf(view: FlowView): Level | undefined {
  return levelById(view.levelIds[view.flow.levelIndex] ?? '');
}

/** The first star's points, which is what the note asks for. */
function goalOf(level: Level, players: number): string {
  return goalPointsText(settingsForPlayers(level, players).starThresholds[0]);
}

function recipesOf(level: Level, players: number): HTMLElement {
  const recipes = el('div', 'intro-recipes');
  for (const recipe of levelRecipes(level, players)) {
    const row = el('div', 'intro-recipe');
    row.append(el('span', 'intro-recipe-name', recipe.name), stepChips(recipe.steps, recipe.kind));
    recipes.append(row);
  }
  return recipes;
}

/** The note on the left: who wants what, and the one goal. */
function noteOf(level: Level, players: number): HTMLElement {
  const note = el('div', 'brief-note');
  const words = LEVEL_NOTES[level.id];
  const place = placeOf(level.id);
  const goal = el('div', 'brief-goal', goalOf(level, players));
  goal.append(el('small', '', goalTimeText(level.durationTicks / TICKS_PER_SECOND)));
  if (words) {
    note.append(
      el('h1', 'brief-title', words.title),
      el('p', '', words.text),
      goal,
      el('p', 'brief-from', words.from),
    );
    return note;
  }
  note.append(
    el('div', 'brief-place', place ? levelLabel(place.chapter, place.level) : ''),
    el('h1', 'brief-title', level.name),
    el('p', '', LEVEL_INTRO_TIPS[level.id]?.text ?? LEVEL_BLURBS[level.id] ?? ''),
    recipesOf(level, players),
    goal,
  );
  return note;
}

/** Everything there is to know about the level, for whoever asks. */
function guideOf(level: Level, players: number, workload: Workload): HTMLElement[] {
  const parts: HTMLElement[] = [];
  const tip = LEVEL_INTRO_TIPS[level.id];
  if (tip) {
    const box = el('div', 'intro-tip');
    box.append(introPicture(tip.picture), el('div', 'intro-tip-text', tip.text));
    parts.push(box);
  }
  const orders = el('div', '');
  orders.append(el('h2', 'intro-section', INTRO_ORDERS_TITLE), recipesOf(level, players));
  const detail = el('div', 'intro-workload-detail');
  detail.append(el('h2', 'intro-section', 'Workload'));
  for (const line of workload.lines) detail.append(el('p', '', line));
  const controls = el('div', 'intro-controls');
  for (const { action, keys } of INTRO_CONTROLS) {
    const row = el('div', 'intro-control');
    row.append(el('span', 'intro-control-action', action), el('span', 'intro-control-keys', keys));
    controls.append(row);
  }
  parts.push(orders, detail, controls);
  return parts;
}

const SVG_NS = 'http://www.w3.org/2000/svg';

/** The pins and the route between them, for the window's size. */
function pinsOf(level: Level): Element[] {
  const { innerWidth: width, innerHeight: height } = window;
  const { pins, route } = briefPins(level.map, { width, height });
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'brief-route');
  const path = document.createElementNS(SVG_NS, 'polyline');
  path.setAttribute('points', route.map((p) => `${p.x.toFixed(0)},${p.y.toFixed(0)}`).join(' '));
  svg.append(path);
  return [
    svg,
    ...pins.map((pin) => {
      const node = el('div', `brief-pin ${pin.side}`, pin.text);
      node.prepend(el('b', '', String(pin.number)));
      node.style.left = `${pin.x.toFixed(0)}px`;
      node.style.top = `${pin.y.toFixed(0)}px`;
      return node;
    }),
  ];
}

/** Everyone in the round, with the device as it is on their own machine. */
export function seatsOf(view: FlowView): Seat[] {
  const { online } = view;
  if (!online) return view.flow.lobby.players.map((p) => ({ ...p, mine: true }));
  const mine = new Set(localBindings(online).map((p) => p.playerId));
  return membersWithPlayers(online)
    .flatMap(({ member, players }) =>
      players.map((p) => ({
        ...p,
        mine: mine.has(p.playerId) && member.connected,
        owner: member.displayName,
        away: !member.connected,
      })),
    )
    .sort((a, b) => a.playerId - b.playerId);
}

export function mountIntro(
  root: HTMLElement,
  dispatch: RosterDispatch,
): ScreenView & Mounted & { toggleGuide: () => void } {
  const screen = el('div', 'screen brief-screen');
  screen.hidden = true;
  const { scope, unmount } = mountScreen(root, screen);
  const pins = el('div', 'brief-pins');
  const left = el('div', 'brief-left');
  const chips = el('div', 'brief-chips');
  const setupError = el('div', 'setup-error');
  setupError.setAttribute('role', 'alert');
  const guide = el('div', 'intro-guide');
  guide.id = 'level-guide';
  guide.hidden = true;
  const toggleGuide = (): void => {
    if (screen.hidden) return;
    guide.hidden = !guide.hidden;
    guideButton.setAttribute('aria-expanded', String(!guide.hidden));
  };
  const guideButton = button(scope, `▲ ${BRIEF_GUIDE_TITLE}`, toggleGuide, 'brief-guide-button');
  guideButton.setAttribute('aria-controls', guide.id);
  guideButton.setAttribute('aria-expanded', 'false');
  keepActivationKeys(scope, guideButton);
  const hint = statusBar();
  screen.append(pins, left, guide, setupError, chips, guideButton, hint);

  /** The level on screen, and the player count its goal is for; built once per briefing. */
  let shown = '';
  let level: Level | undefined;
  let drawnChips = '';
  const place = (): void => {
    // Only the campaign's first level walks you past every station.
    const first = level && level.id === CHAPTERS[0]?.levels[0]?.id;
    pins.replaceChildren(...(level && first ? pinsOf(level) : []));
  };
  scope.listen(window, 'resize', () => {
    if (!screen.hidden) place();
  });

  function chip(view: FlowView, seat: Seat, workload: Workload): HTMLElement {
    const { lobby } = view.flow;
    const { roleId, ready } = selection(lobby, seat.playerId);
    const node = el('div', 'brief-chip');
    node.classList.toggle('ready', ready);
    node.style.setProperty('--player-color', playerCssColor(seat.playerId));
    node.setAttribute('role', 'group');
    node.setAttribute('aria-label', `Player ${seat.playerId}`);
    const top = el('div', 'brief-chip-line');
    const role = el('span', 'brief-role', ROLE_SHORT_LABELS[roleId]);
    top.append(el('b', '', `P${seat.playerId}`));
    if (seat.mine) {
      const [previous, next] = roleArrows(scope, dispatch, lobby, seat.playerId);
      top.append(previous, role, next);
    } else top.append(role);
    const fit = roleFit(workload, roleId);
    top.append(el('span', `role-pill fit-${fit}`, ROLE_FIT_TEXT[fit]));
    const bottom = el('div', 'brief-chip-line');
    const keys = deviceKeys(seat.deviceId);
    bottom.append(
      seat.mine
        ? keyLine(
            'brief-keys',
            { key: keys.interact },
            BRIEF_KEYS.interact,
            { key: keys.work },
            BRIEF_KEYS.work,
          )
        : el('span', 'brief-keys', seat.owner ?? ''),
      readyButton(scope, dispatch, lobby, seat),
    );
    node.append(top, bottom);
    return node;
  }

  return {
    unmount,
    toggleGuide,
    render: (view) => {
      const on = view?.flow.screen;
      // The note and pins fly off as the countdown starts, but only after a briefing.
      const leaving = on === 'countdown' && !screen.hidden;
      screen.classList.toggle('leaving', leaving);
      if (leaving) return;
      screen.hidden = on !== 'intro';
      if (!view || screen.hidden) {
        shown = drawnChips = '';
        guide.hidden = true;
        guideButton.setAttribute('aria-expanded', 'false');
        return;
      }
      const { lobby, levelIndex } = view.flow;
      const players = Math.max(lobby.players.length, 1);
      level = levelOf(view);
      if (!level) return;
      const workload = workloadForecast(level, players);
      const key = `${levelIndex}:${players}`;
      if (key !== shown) {
        left.replaceChildren(noteOf(level, players));
        guide.replaceChildren(...guideOf(level, players, workload), el('p', 'intro-coverage'));
        place();
        shown = key;
      }
      const seats = seatsOf(view);
      const chipKey = JSON.stringify([key, seats, lobby.selections]);
      if (chipKey !== drawnChips) {
        drawnChips = chipKey;
        chips.replaceChildren(...seats.map((seat) => chip(view, seat, workload)));
        const coverage = guide.querySelector('.intro-coverage');
        const roles = lobby.players.map((p) => selection(lobby, p.playerId).roleId);
        if (coverage) coverage.textContent = coverageHint(workload, roles);
      }
      const guest = view.online !== null && !isOnlineHost(view.online);
      const own = storyOf(level.id).length > 0 ? BRIEF_STORY_HINT : BRIEF_HINT;
      hint.textContent = guest ? BRIEF_GUEST_HINT : own;
      setupError.textContent = view.commandError ?? '';
    },
  };
}

/** "3, 2, 1" over the map during the countdown, then "SHIP IT!" as the round starts. */
export function mountCountdown(root: HTMLElement): ScreenView & Mounted {
  const overlay = el('div', 'countdown');
  overlay.hidden = true;
  const { scope, unmount } = mountScreen(root, overlay);
  let last: string | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  scope.add(() => {
    clearTimeout(timer);
  });

  function show(text: string, className: string, goal = ''): void {
    clearTimeout(timer);
    overlay.hidden = false;
    overlay.textContent = text;
    if (goal) overlay.append(el('small', '', goal));
    // Restart the pop animation for every new number.
    overlay.className = 'countdown';
    overlay.getBoundingClientRect();
    overlay.className = `countdown ${className}`;
  }

  return {
    unmount,
    render: (view) => {
      const screen = view?.flow.screen;
      const number = view?.countdown ?? null;
      if (view && screen === 'countdown' && number !== null) {
        const level = levelOf(view);
        const goal = level
          ? `${goalOf(level, view.flow.lobby.players.length)} ${LEVEL_NOTES[level.id]?.until ?? goalTimeText(level.durationTicks / TICKS_PER_SECOND)}`
          : '';
        if (last !== String(number)) show(String(number), 'count', goal);
        last = String(number);
        return;
      }
      if (screen === 'playing' && last !== null && last !== COUNTDOWN_GO_TEXT) {
        show(COUNTDOWN_GO_TEXT, 'go');
        last = COUNTDOWN_GO_TEXT;
        timer = setTimeout(() => {
          overlay.hidden = true;
        }, SHIP_IT_BANNER_MS);
        return;
      }
      if (screen !== 'playing') {
        clearTimeout(timer);
        overlay.hidden = true;
        last = null;
      }
    },
  };
}
