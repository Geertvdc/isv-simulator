/** What the film set shows, read from the flow: plain data, so it is testable without a renderer. */

import type { Flow } from '../flow/flow';
import { selection } from '../flow/roster';
import type { RoleId } from '../sim/roles';
import type { PlayerId } from '../sim/state';

export interface CastMember {
  playerId: PlayerId;
  roleId: RoleId;
  ready: boolean;
}

export type StoryView =
  /** The crew lining up in front of the garage. */
  | { kind: 'crew'; cast: readonly CastMember[] }
  /** A level's story page (or its `ending`): its panels up to and with `panel` show. */
  | {
      kind: 'page';
      cast: readonly CastMember[];
      levelId: string;
      ending: boolean;
      panel: number;
    };

/** The crew screen and the story pages are filmed; every other screen isn't (`null`). */
export function storyViewOf(flow: Flow | null, levelIds: readonly string[]): StoryView | null {
  if (!flow) return null;
  const cast = flow.lobby.players.map(({ playerId }) => ({
    playerId,
    ...selection(flow.lobby, playerId),
  }));
  if (flow.screen === 'lobby') return { kind: 'crew', cast };
  const ending = flow.screen === 'ending';
  if ((flow.screen !== 'story' && !ending) || !flow.story) return null;
  return {
    kind: 'page',
    cast,
    levelId: levelIds[flow.levelIndex] ?? '',
    ending,
    panel: flow.story.panel,
  };
}
