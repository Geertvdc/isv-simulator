import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseLevelMap } from '../../../sim/level';
import { ATRIUM_FLOOR_Y, CAMPUS_GROUND_Y, atriumSpan } from './levels';

const atrium = parseLevelMap(readFileSync('maps/level-13-the-atrium.txt', 'utf8'));

describe('atrium levels', () => {
  it('spans the gap columns of the atrium map', () => {
    expect(atriumSpan(atrium)).toEqual({ x0: 8.5, x1: 12.5 });
  });

  it('is null for a map without gaps', () => {
    expect(atriumSpan(parseLevelMap(readFileSync('maps/level-01-garage.txt', 'utf8')))).toBeNull();
  });

  it('never puts the lobby above the lawn', () => {
    expect(ATRIUM_FLOOR_Y).toBeLessThanOrEqual(CAMPUS_GROUND_Y);
  });
});
