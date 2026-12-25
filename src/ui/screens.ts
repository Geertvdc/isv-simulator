/** The menu screens around a round: title, pause, results, settings and credits. */

import creditsMarkdown from '../../CREDITS.md?raw';
import { type MenuItem, menuItems } from '../flow/flow';
import type { Settings } from '../flow/save';
import type { FlowView } from '../render/GameScene';
import {
  MAX_STARS,
  RESULTS_STAR_DELAY_MS,
  RESULTS_STAR_INTERVAL_MS,
  SFX_VOLUME_MAX,
} from '../sim/balance';
import { CHAPTERS } from '../sim/levels';
import {
  CHAPTER_UNLOCKED_TEXT,
  CREDITS_TITLE,
  GAME_TAGLINE,
  GAME_TITLE,
  GRAPHICS_TEXTS,
  LEVEL_NAMES,
  LEVEL_UNLOCKED_TEXT,
  MENU_HINT,
  MENU_LABELS,
  NEW_BEST_TEXT,
  PAUSED_TITLE,
  PRESS_ANY_BUTTON_TEXT,
  SETTINGS_TITLE,
  WINDOW_FILES,
} from '../sim/content';
import { lossNote } from '../sim/story';
import { parseCredits } from './credits';
import { el } from './dom';
import { createLogo } from './logo';
import { type MenuLine, createMenu } from './menu';
import { statusBar } from './statusBar';

export interface ScreenView {
  /** Shows the screen for this flow, or hides it for `null`. */
  render: (view: FlowView | null) => void;
}

/** How slowly credits that don't fit roll by. */
const CREDITS_ROLL_MS_PER_PX = 60;

function volumeText(volume: number): string {
  return `${'■'.repeat(volume)}${'□'.repeat(SFX_VOLUME_MAX - volume)}`;
}

function menuLine(item: MenuItem, settings: Settings): MenuLine {
  const label = MENU_LABELS[item];
  if (item === 'volume') return { label, value: `◀ ${volumeText(settings.sfxVolume)} ▶` };
  if (item === 'music') return { label, value: `◀ ${volumeText(settings.musicVolume)} ▶` };
  if (item === 'shake') return { label, value: settings.screenShake ? 'On' : 'Off' };
  if (item === 'playerList') return { label, value: settings.playerList ? 'On' : 'Off' };
  if (item === 'graphics') return { label, value: `◀ ${GRAPHICS_TEXTS[settings.graphics]} ▶` };
  return { label };
}

function menuLines(view: FlowView): MenuLine[] {
  return menuItems(view.flow).map((item) => menuLine(item, view.save.settings));
}

function panel(root: HTMLElement, className: string): HTMLElement {
  const node = el('div', `screen ${className}`);
  node.hidden = true;
  root.append(node);
  return node;
}

export function mountTitle(root: HTMLElement): ScreenView {
  const screen = panel(root, 'title-screen');
  const menu = createMenu(WINDOW_FILES.title);
  const press = el('div', 'title-press', PRESS_ANY_BUTTON_TEXT);
  const hint = statusBar(MENU_HINT);
  const head = el('div', 'title-head');
  head.append(createLogo(GAME_TITLE), el('div', 'title-tagline', GAME_TAGLINE));
  screen.append(head, press, menu.root, hint);
  return {
    render: (view) => {
      screen.hidden = view === null;
      if (!view) return;
      const awake = view.flow.awake;
      press.hidden = awake;
      screen.classList.toggle('awake', awake);
      menu.root.hidden = !awake;
      hint.style.visibility = awake ? 'visible' : 'hidden';
      menu.render(menuLines(view), view.flow.menuIndex);
    },
  };
}

/** A title, a menu and the button hint: the pause and settings screens. */
function mountMenuScreen(
  root: HTMLElement,
  className: string,
  title: string,
  file: string,
): ScreenView {
  const screen = panel(root, className);
  const menu = createMenu(file);
  screen.append(el('h1', 'screen-title', title), menu.root, statusBar(MENU_HINT));
  return {
    render: (view) => {
      screen.hidden = view === null;
      if (view) menu.render(menuLines(view), view.flow.menuIndex);
    },
  };
}

export function mountPause(root: HTMLElement): ScreenView {
  return mountMenuScreen(root, 'pause-screen', PAUSED_TITLE, WINDOW_FILES.pause);
}

export function mountSettings(root: HTMLElement): ScreenView {
  return mountMenuScreen(root, 'settings-screen', SETTINGS_TITLE, WINDOW_FILES.settings);
}

export function mountResults(root: HTMLElement): ScreenView {
  const screen = panel(root, 'results-screen');
  const title = el('h1', 'screen-title');
  const stars = el('div', 'results-stars');
  const starEls = Array.from({ length: MAX_STARS }, () => el('span', 'results-star', '★'));
  stars.append(...starEls);
  /** The round the stars last counted up for, so re-renders don't restart them. */
  let counted: object | null = null;
  const score = el('div', 'results-score');
  const best = el('div', 'results-badge', NEW_BEST_TEXT);
  const unlocked = el('div', 'results-badge');
  const chapter = el('div', 'results-badge');
  const noteText = el('p', '');
  const noteFrom = el('p', 'results-note-from');
  const note = el('div', 'results-note');
  note.append(noteText, noteFrom);
  const menu = createMenu(WINDOW_FILES.resultsMenu);
  const hint = statusBar(MENU_HINT);
  const card = el('div', 'results-card');
  card.dataset.file = WINDOW_FILES.results;
  card.append(stars, score, best, unlocked, chapter);
  screen.append(title, card, note, menu.root, hint);
  return {
    render: (view) => {
      const results = view?.flow.screen === 'results' ? view.flow.results : null;
      screen.hidden = !view || !results;
      if (!view || !results) return;
      const levelId = view.levelIds[view.flow.levelIndex] ?? '';
      title.textContent = LEVEL_NAMES[levelId] ?? levelId;
      if (counted !== results) {
        counted = results;
        // Earned stars fill in one by one; the scene plays a sound for each.
        starEls.forEach((star, i) => {
          star.className = 'results-star';
          star.getBoundingClientRect();
          if (i >= results.stars) return;
          star.classList.add('earned');
          star.style.animationDelay = `${RESULTS_STAR_DELAY_MS + i * RESULTS_STAR_INTERVAL_MS}ms`;
        });
      }
      score.textContent = `Score: ${results.score}`;
      best.hidden = !results.newBest;
      const unlockedId =
        results.unlockedIndex === null ? undefined : view.levelIds[results.unlockedIndex];
      unlocked.hidden = unlockedId === undefined;
      unlocked.textContent = `${LEVEL_UNLOCKED_TEXT} ${LEVEL_NAMES[unlockedId ?? ''] ?? ''}`.trim();
      const opened =
        results.unlockedChapter === null ? undefined : CHAPTERS[results.unlockedChapter];
      chapter.hidden = opened === undefined;
      chapter.textContent = `${CHAPTER_UNLOCKED_TEXT} ${opened?.name ?? ''}`.trim();
      const loss = lossNote(levelId, results.stars);
      note.hidden = loss === null;
      noteText.textContent = loss?.text ?? '';
      noteFrom.textContent = loss?.from ?? '';
      hint.style.visibility = view.resultsReady ? 'visible' : 'hidden';
      menu.render(menuLines(view), view.flow.menuIndex, view.resultsReady);
    },
  };
}

export function mountCredits(root: HTMLElement): ScreenView {
  const screen = panel(root, 'credits-screen');
  const list = el('div', 'credits-list');
  const roll = el('div', 'credits-roll');
  list.append(roll);
  for (const line of parseCredits(creditsMarkdown)) {
    roll.append(el(line.kind === 'heading' ? 'h2' : 'p', `credits-${line.kind}`, line.text));
  }
  const menu = createMenu();
  // Back sits in the card's foot.
  const card = el('div', 'credits-card');
  card.dataset.file = WINDOW_FILES.credits;
  card.append(list, menu.root);
  screen.append(el('h1', 'screen-title', CREDITS_TITLE), card, statusBar(MENU_HINT));
  return {
    render: (view) => {
      const wasHidden = screen.hidden;
      screen.hidden = view === null;
      if (!view) return;
      menu.render(menuLines(view), view.flow.menuIndex);
      if (wasHidden) {
        // Too long for the screen: roll slowly up and down, nobody scrolls with a gamepad.
        const overflow = Math.max(0, roll.scrollHeight - list.clientHeight);
        roll.style.setProperty('--overflow', `${-overflow}px`);
        roll.style.setProperty('--roll-time', `${CREDITS_ROLL_MS_PER_PX * overflow}ms`);
        roll.classList.toggle('rolling', overflow > 0);
      }
    },
  };
}
