/** The couch's crew screen: everyone joins, picks a role and readies, once per session. */

import { CREW_GO_HINT, CREW_HINT, CREW_TITLE, crewGoText } from '../sim/content';
import { crewCards } from './crew';
import { type Mounted, el, mountScreen } from './dom';
import type { RosterDispatch } from './roles';
import type { ScreenView } from './screens';
import { statusBar } from './statusBar';

/** The heading over the line-up; it turns into the seconds left once everyone is ready. */
export function crewTitle(): { root: HTMLElement; render: (crewGo: number | null) => void } {
  const root = el('h1', 'crew-title', CREW_TITLE);
  return {
    root,
    render: (crewGo) => {
      root.classList.toggle('go', crewGo !== null);
      root.textContent = crewGo === null ? CREW_TITLE : crewGoText(crewGo);
    },
  };
}

export function mountLobby(root: HTMLElement, dispatch: RosterDispatch): ScreenView & Mounted {
  const screen = el('div', 'screen crew-screen');
  screen.hidden = true;
  const { scope, unmount } = mountScreen(root, screen);
  const title = crewTitle();
  const cards = crewCards(scope, dispatch);
  const hint = statusBar();
  screen.append(title.root, cards.root, hint);
  return {
    unmount,
    render: (view) => {
      screen.hidden = view === null;
      const lobby = view?.flow.lobby ?? null;
      cards.render(lobby, lobby?.players.map((p) => ({ ...p, mine: true })) ?? []);
      title.render(view?.crewGo ?? null);
      hint.textContent = view?.crewGo == null ? CREW_HINT : CREW_GO_HINT;
    },
  };
}
