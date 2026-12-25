import type { RosterCommand } from '../flow/roster';
import { ROLE_STRONG_RATE } from '../sim/balance';
import {
  DOMAIN_ICONS,
  ROLE_ALL_ROUND,
  ROLE_ICONS,
  ROLE_JOB_LABELS,
  ROLE_LABELS,
  ROLE_THE_REST,
  TICKET_DOMAIN_LABELS,
  WORK_TASK_LABELS,
} from '../sim/content';
import { type RoleId, type TicketDomain, type WorkTask, roleWorkRate } from '../sim/roles';
import type { WorkFeedback } from '../sim/state';

export function domainText(domain: TicketDomain): string {
  return `${DOMAIN_ICONS[domain]} ${TICKET_DOMAIN_LABELS[domain]}`;
}

export function roleText(roleId: RoleId): string {
  return `${ROLE_ICONS[roleId]} ${ROLE_LABELS[roleId]}`;
}

export function workRateText(work: WorkFeedback): string {
  if (work.task === 'review') return 'Review · quorum met';
  const solo = `${WORK_TASK_LABELS[work.task]} ${work.rate.toFixed(2)}x`;
  return work.teamRate === undefined ? solo : `${solo} · pair total ${work.teamRate.toFixed(2)}x`;
}

export type RosterDispatch = (command: RosterCommand) => void;

/** What a role is good and bad at, in a few words for its card. */
export interface RolePill {
  text: string;
  kind: 'up' | 'down' | 'even';
}

/**
 * A role's work speeds in at most three pills: the jobs it is clearly faster
 * at, and one for the rest when that is slower than standard.
 */
export function rolePills(role: RoleId): RolePill[] {
  const jobs: { label: string; task: WorkTask; domain: TicketDomain }[] = [
    ...(['frontend', 'backend', 'infra'] as const).map((domain) => ({
      label: ROLE_JOB_LABELS[domain],
      task: 'code' as const,
      domain,
    })),
    { label: ROLE_JOB_LABELS.test, task: 'test', domain: 'general' },
    { label: ROLE_JOB_LABELS.repair, task: 'repair', domain: 'general' },
  ];
  const rated = jobs.map((job) => ({ ...job, rate: roleWorkRate(role, job.task, job.domain) }));
  const pills: RolePill[] = rated
    .filter((job) => job.rate >= ROLE_STRONG_RATE)
    .sort((a, b) => b.rate - a.rate)
    .map((job) => ({ text: `▲ ${job.label}`, kind: 'up' }));
  if (pills.length === 0) return [{ text: ROLE_ALL_ROUND, kind: 'even' }];
  if (rated.some((job) => job.rate < 1)) pills.push({ text: `▼ ${ROLE_THE_REST}`, kind: 'down' });
  return pills;
}
