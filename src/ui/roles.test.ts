import { describe, expect, it } from 'vitest';
import { domainText, rolePills, roleText, workRateText } from './roles';
import { ROLE_IDS } from '../sim/roles';
import { commitHead } from '../sim/content';

describe('role and effective speed labels', () => {
  it('says in a few words what a role is good and bad at', () => {
    const texts = (role: (typeof ROLE_IDS)[number]) => rolePills(role).map((p) => p.text);
    expect(rolePills('generalist')).toEqual([{ text: 'Good at every job', kind: 'even' }]);
    expect(texts('frontend')).toEqual(['▲ frontend', '▼ the rest']);
    expect(texts('qa')).toEqual(['▲ testing', '▼ the rest']);
    expect(texts('platform')).toEqual(['▲ infra', '▲ repairs', '▼ the rest']);
    for (const role of ROLE_IDS) expect(rolePills(role).length).toBeLessThanOrEqual(3);
  });
  it('uses text alongside icons and distinguishes role, workflow and domain', () => {
    expect(roleText('generalist')).toContain('Full-stack developer');
    expect(domainText('mixed')).toContain('Cross-cutting');
    expect(domainText('frontend')).toContain('Frontend');
  });
  it('puts the ticket domain in the commit scope, keeping a hotfix breaking', () => {
    expect(commitHead('feature', 'general')).toEqual({ type: 'feat', breaking: false });
    expect(commitHead('frontend', 'general').scope).toBeUndefined();
    expect(commitHead('frontend', 'frontend').scope).toBe('ui');
    expect(commitHead('feature', 'backend')).toEqual({
      type: 'feat',
      scope: 'api',
      breaking: false,
    });
    expect(commitHead('bug', 'frontend')).toMatchObject({ type: 'fix', scope: 'ui' });
    expect(commitHead('incident', 'infra')).toEqual({
      type: 'fix',
      scope: 'infra',
      breaking: true,
    });
    expect(commitHead('incident', 'general')).toEqual({ type: 'fix', breaking: true });
    expect(commitHead('fullstack', 'mixed').scope).toBe('app');
    expect(commitHead('frontend', 'frontend').scope).toBe('ui');
  });
  it('formats work speed, pair contribution/total, and quorum without invented review speed', () => {
    expect(workRateText({ playerId: 1, task: 'test', rate: 0.9 })).toBe('Test 0.90x');
    expect(workRateText({ playerId: 1, task: 'code', rate: 3.04, teamRate: 6.08 })).toBe(
      'Code 3.04x · pair total 6.08x',
    );
    expect(workRateText({ playerId: 1, task: 'review', rate: 1 })).toBe('Review · quorum met');
  });
});
