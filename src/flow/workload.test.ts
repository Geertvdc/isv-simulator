import { describe, expect, it } from 'vitest';
import { levelById } from '../sim/levels';
import { coverageHint, roleFit, workloadForecast } from './workload';
import type { TicketDomain } from '../sim/roles';

describe('authored workload, not adapted to the roster', () => {
  it('uses the actual classic and lab settings, counts both full-stack parts and incidents', () => {
    const garage = levelById('garage');
    const roles = levelById('lab-roles');
    if (!garage || !roles) throw new Error('Missing forecast levels');
    const classic = workloadForecast(garage, 1);
    expect(classic.codingDomains).toEqual(['general']);
    const lab = workloadForecast(roles, 4);
    const text = lab.lines.join(' ');
    expect(text).toContain('Frontend 2');
    expect(text).toContain('25%');
    expect(text).toContain('two coding parts');
    expect(text).toContain('Incidents: Infrastructure');
    expect(text).toContain('30s');
    expect(lab.summary.join(' ')).toContain('two coding parts (FE + BE)');
    expect(lab.summary.join(' ')).toContain('Infrastructure from 30s');
    expect(classic.summary.join(' ')).toContain('General-domain');
    expect(coverageHint(lab, ['qa'])).toContain('slower coding');
    expect(coverageHint(lab, ['generalist'])).toContain('specialisation is optional');
  });
});

describe('roleFit', () => {
  const workload = (codingDomains: TicketDomain[]) => ({ lines: [], summary: [], codingDomains });

  it('is good at a job the level has, fine at standard speed, slow below it', () => {
    expect(roleFit(workload(['general']), 'generalist')).toBe('fine');
    expect(roleFit(workload(['general']), 'frontend')).toBe('slow');
    expect(roleFit(workload(['general', 'frontend']), 'frontend')).toBe('good');
    expect(roleFit(workload(['general']), 'qa')).toBe('good');
  });
});
