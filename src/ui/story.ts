/**
 * A level's story page, a comic whose panels pop in one by one, and the one
 * big panel of its ending. The pictures
 * are live; the story renderer films them into the panels' canvases.
 */

import type { Screen } from '../flow/flow';
import { isOnlineHost } from '../flow/online';
import { endingOf, storyOf } from '../flow/story';
import { storyCanvases } from '../render/storyCanvases';
import { ENDING_HINT, STORY_GUEST_HINT, STORY_HINT, storySkipText } from '../sim/content';
import type { StoryLine, StoryPanel } from '../sim/story';
import { type Mounted, el, mountScreen } from './dom';
import type { ScreenView } from './screens';
import { statusBar } from './statusBar';

/** The screens this one shows. */
const SCREENS: ReadonlySet<string> = new Set<Screen>(['story', 'ending']);

function line({ text, kind, spot, tail, late }: StoryLine): HTMLElement {
  const node = el('div', `story-${kind} at-${spot}`, text);
  if (tail) node.classList.add(`tail-${tail}`);
  node.classList.toggle('late', late ?? false);
  return node;
}

export function mountStory(root: HTMLElement): ScreenView & Mounted {
  const screen = el('div', 'screen story-screen');
  screen.hidden = true;
  const { scope, unmount } = mountScreen(root, screen);
  scope.add(() => {
    storyCanvases.clear();
  });
  const page = el('div', 'story-page');
  const hint = statusBar(STORY_HINT);
  screen.append(page, hint);
  /** The panels of the page on screen, and how many of them are on it. */
  let panels: readonly StoryPanel[] | null = null;
  let shown = 0;

  const clear = (): void => {
    page.replaceChildren();
    storyCanvases.clear();
    panels = null;
    shown = 0;
  };

  return {
    unmount,
    render: (view) => {
      const story = SCREENS.has(view?.flow.screen ?? '') ? view?.flow.story : null;
      screen.hidden = !story;
      if (!view || !story) {
        if (panels !== null) clear();
        return;
      }
      const id = view.levelIds[view.flow.levelIndex] ?? '';
      const ending = view.flow.screen === 'ending';
      const wanted = ending ? endingOf(id) : storyOf(id);
      if (wanted !== panels || story.panel + 1 < shown) clear();
      panels = wanted;
      for (const lines of wanted.slice(shown, story.panel + 1)) {
        const panel = el('div', ending ? 'story-panel panel-full' : `story-panel panel-${shown}`);
        const canvas = document.createElement('canvas');
        canvas.setAttribute('aria-hidden', 'true');
        panel.append(canvas, ...lines.map(line));
        page.append(panel);
        storyCanvases.set(shown, canvas);
        shown++;
      }
      const skipper = view.storySkipper;
      const guest = view.online !== null && !isOnlineHost(view.online);
      const opening = guest ? STORY_GUEST_HINT : STORY_HINT;
      const idle = ending ? ENDING_HINT : opening;
      hint.textContent = skipper === null ? idle : storySkipText(skipper);
      hint.classList.toggle('armed', skipper !== null);
    },
  };
}
