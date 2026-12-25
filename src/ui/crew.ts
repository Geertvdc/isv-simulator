/**
 * The crew's cards, each under its founder in the 3D line-up behind them
 * (`crewShot`): who plays, their role and what it's good at, and whether
 * they're ready. Empty seats say which key takes them. Shared by the couch's
 * crew screen and the online lobby.
 */

import { selection } from '../flow/roster';
import type { Lobby } from '../input/lobby';
import { playerCssColor } from '../render/playerColors';
import { crewSpotX } from '../render/three/story/crewShot';
import {
  CREW_AWAY_TEXT,
  CREW_GAMEPAD_TEXT,
  CREW_JOIN_TEXT,
  CREW_READY_ASK,
  CREW_READY_TEXT,
  ROLE_ICONS,
  ROLE_SHORT_LABELS,
  ROLE_TAGLINES,
} from '../sim/content';
import { MAX_PLAYERS } from '../sim/level';
import { ROLE_IDS } from '../sim/roles';
import type { PlayerId } from '../sim/state';
import { deviceKeys, keyLine, seatKeys } from './deviceKeys';
import { type Scope, el, keepActivationKeys } from './dom';
import { type RosterDispatch, rolePills } from './roles';

/** A player on a card, with the device id as it is on their own machine. */
export interface Seat {
  playerId: PlayerId;
  deviceId: string;
  /** This browser may choose for them. */
  mine: boolean;
  /** Online: whose player this is. */
  owner?: string;
  /** Online: their connection dropped. */
  away?: boolean;
}

/** The ◀ and ▶ beside a role, for the mouse; keys and sticks go through the flow. */
export function roleArrows(
  scope: Scope,
  dispatch: RosterDispatch,
  lobby: Lobby,
  playerId: PlayerId,
): [HTMLElement, HTMLElement] {
  const arrow = (text: string, label: string, step: number): HTMLElement => {
    const node = document.createElement('button');
    node.type = 'button';
    node.className = 'role-arrow';
    node.textContent = text;
    node.setAttribute('aria-label', label);
    node.onclick = () => {
      const at = ROLE_IDS.indexOf(selection(lobby, playerId).roleId) + step;
      const roleId = ROLE_IDS[(at + ROLE_IDS.length) % ROLE_IDS.length];
      if (roleId) dispatch({ type: 'role', playerId, roleId });
    };
    keepActivationKeys(scope, node);
    return node;
  };
  return [arrow('◀', 'Previous role', -1), arrow('▶', 'Next role', 1)];
}

/** "E ready?" in the player's own key, or READY!; a click does the same. */
export function readyButton(
  scope: Scope,
  dispatch: RosterDispatch,
  lobby: Lobby,
  seat: Seat,
): HTMLElement {
  const { playerId } = seat;
  const { ready } = selection(lobby, playerId);
  const node = document.createElement('button');
  node.type = 'button';
  node.className = 'ready-button';
  node.disabled = !seat.mine;
  node.setAttribute('aria-pressed', String(ready));
  if (seat.away) node.textContent = CREW_AWAY_TEXT;
  else if (ready) node.textContent = CREW_READY_TEXT;
  else if (seat.mine)
    node.append(keyLine('', { key: deviceKeys(seat.deviceId).interact }, CREW_READY_ASK));
  else node.textContent = '…';
  node.onclick = () => {
    dispatch({ type: 'ready', playerId, ready: !ready });
  };
  keepActivationKeys(scope, node);
  return node;
}

export interface CrewCards {
  root: HTMLElement;
  /** `null` for no lobby: nothing shows. */
  render: (lobby: Lobby | null, seats: readonly Seat[]) => void;
}

export function crewCards(scope: Scope, dispatch: RosterDispatch): CrewCards {
  const root = el('div', 'crew-cards');
  const place = (): void => {
    const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
    for (let i = 0; i < MAX_PLAYERS; i++)
      root.style.setProperty(`--x${i}`, `${(crewSpotX(i, aspect) * 100).toFixed(2)}%`);
    root.style.setProperty(
      '--gap',
      `${((crewSpotX(1, aspect) - crewSpotX(0, aspect)) * 100).toFixed(2)}vw`,
    );
  };
  scope.listen(window, 'resize', place);
  place();

  const card = (lobby: Lobby, seat: Seat): HTMLElement => {
    const { roleId, ready } = selection(lobby, seat.playerId);
    const node = el('div', 'crew-card');
    node.classList.toggle('ready', ready);
    node.classList.toggle('away', seat.away ?? false);
    node.style.setProperty('--player-color', playerCssColor(seat.playerId));
    node.setAttribute('role', 'group');
    node.setAttribute('aria-label', `Player ${seat.playerId}`);
    const tag = `P${seat.playerId}${seat.owner ? ` · ${seat.owner}` : ''}`;
    const role = el('div', 'crew-role');
    const name = el('span', '', `${ROLE_ICONS[roleId]} ${ROLE_SHORT_LABELS[roleId]}`);
    if (seat.mine) {
      const [previous, next] = roleArrows(scope, dispatch, lobby, seat.playerId);
      role.append(previous, name, next);
    } else role.append(name);
    const pills = el('div', 'crew-pills');
    pills.append(...rolePills(roleId).map((p) => el('span', `role-pill ${p.kind}`, p.text)));
    node.append(
      el('span', 'crew-tag', tag),
      role,
      el('div', 'crew-tagline', ROLE_TAGLINES[roleId]),
      pills,
      readyButton(scope, dispatch, lobby, seat),
    );
    return node;
  };

  /** Rebuilt only when something on the cards changed. */
  let drawn = '';
  return {
    root,
    render: (lobby, seats) => {
      const key = JSON.stringify([lobby !== null, lobby?.selections, seats]);
      if (key === drawn) return;
      drawn = key;
      root.replaceChildren();
      if (!lobby) return;
      const mine = seats.filter((s) => s.mine).map((s) => s.deviceId);
      const asks = seatKeys(mine, MAX_PLAYERS - seats.length);
      const nodes = [
        ...seats.map((seat) => card(lobby, seat)),
        ...asks.map((key) => {
          const empty = el('div', 'crew-empty');
          empty.append(
            key === null
              ? keyLine('', { key: 'A' }, CREW_GAMEPAD_TEXT)
              : keyLine('', { key }, 'or', { key: 'A' }),
            el('span', 'crew-join', CREW_JOIN_TEXT),
          );
          return empty;
        }),
      ];
      nodes.forEach((node, i) => {
        node.style.left = `var(--x${i})`;
      });
      root.append(...nodes);
    },
  };
}
