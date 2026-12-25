import { describe, expect, it } from 'vitest';
import { LAB_LEVELS, LEVELS } from '../sim/levels';
import { SCENES } from '../sim/sceneCatalog';
import { LEVEL_LOOKS, sceneOverride } from './mapLook';

describe('LEVEL_LOOKS', () => {
  it('gives every level a look of its own', () => {
    for (const level of [...LEVELS, ...LAB_LEVELS]) {
      expect(LEVEL_LOOKS[level.id], level.id).toBeDefined();
    }
  });
});

describe('sceneOverride', () => {
  it("keeps the level's own world without `?scene=`, and for names it doesn't know", () => {
    expect(sceneOverride('design-sprint', null)).toBe('design-sprint');
    expect(sceneOverride('design-sprint', 'no-such-scene')).toBe('design-sprint');
    expect(sceneOverride('design-sprint', '')).toBe('design-sprint');
    expect(sceneOverride(undefined, null)).toBeUndefined();
  });

  it("previews another level's world, or none", () => {
    expect(sceneOverride('design-sprint', 'garage')).toBe('garage');
    expect(sceneOverride('design-sprint', 'none')).toBeUndefined();
  });

  it("keeps the level's own world in every screenshot scene", () => {
    for (const { id } of SCENES)
      expect(sceneOverride('design-sprint', id), id).toBe('design-sprint');
  });
});
