import { describe, expect, it } from 'vitest';
import { BEFORE_MAPS } from './fixtures/beforeMaps';
import { getTile, isSolid } from '../../sim/level';
import { parseLevelMap as parseDraftMap } from '../../sim/level';
import {
  BACK_TO_BACK,
  DEMO_DAY,
  DESIGN_SPRINT,
  DOWN_THE_HALL,
  GARAGE,
  HACKATHON,
  HOT_DESKING,
  HYPERGROWTH,
  LEVELS,
  MIDDLE_MANAGEMENT,
  ON_CALL,
  OPEN_PLAN,
  SEED_ROUND,
  MONOREPO,
  SYNERGY,
  THE_ATRIUM,
  THE_REORG,
} from '../../sim/levels';
import draftText from '../../../maps/level-01-garage.txt?raw';
import openPlanDraft from '../../../maps/level-02-open-plan.txt?raw';
import scaleUpDraft from '../../../maps/level-03-scale-up.txt?raw';
import seedRoundDraft from '../../../maps/level-04-seed-round.txt?raw';
import demoDayDraft from '../../../maps/level-05-demo-day.txt?raw';
import onCallDraft from '../../../maps/level-06-on-call.txt?raw';
import middleManagementDraft from '../../../maps/level-07-middle-management.txt?raw';
import { createGame } from '../../sim/state';
import { LEVEL_LOOKS } from '../mapLook';
import { atriumPlan } from './atrium/plan';
import { HALL, hallSpans } from './bonfire/levels';
import { sprintSpans } from './prototype/levels';
import { TOWERS_GROUND_Y, towerSpans, tribeAt } from './towers/levels';
import { WALL_HEIGHT } from './layout';
import { type Vec3, fitCamera3d, gridToWorld, projectPoint } from '../projection';
import {
  ATMOSPHERES,
  DEFAULT_ATMOSPHERE,
  LIGHT_WELL,
  accentSpots,
  beamMoteSeeds,
  beamSpots,
  dropSheets,
  gapBounds,
  pagerTile,
  atmosphereFor,
  blinkOn,
  cssRgba,
  dayClock,
  dayLight,
  dayMoment,
  floodPlacements,
  fogRange,
  glintSpots,
  lampColor,
  lampSpots,
  meetingRooms,
  mixColor,
  moteSeeds,
  lightWellSpots,
  mullionShade,
  petalSeeds,
  poolPlacements,
  rainSeeds,
  rugColors,
  roomRows,
  sideLightSpots,
  snowSeeds,
  stationFillSpots,
  stutterIndex,
  stutterLevel,
  sunPlacement,
  sunShaftSpots,
  washPlacement,
} from './atmosphere';

const SHIPPED = { width: 14, height: 10 };
const DRAFT = { width: 10, height: 7 };

describe('atmosphereFor', () => {
  it('gives the garage its golden hour', () => {
    expect(atmosphereFor('garage')).toBe(ATMOSPHERES.garage);
    expect(atmosphereFor('garage')).not.toBe(DEFAULT_ATMOSPHERE);
  });

  it('falls back to the default for no scene or an unknown one', () => {
    expect(atmosphereFor(undefined)).toBe(DEFAULT_ATMOSPHERE);
    expect(atmosphereFor('nope')).toBe(DEFAULT_ATMOSPHERE);
    // Not a prototype key either.
    expect(atmosphereFor('toString')).toBe(DEFAULT_ATMOSPHERE);
  });

  it('gives open-plan and scale-up their own light', () => {
    expect(atmosphereFor('open-plan')).toBe(ATMOSPHERES['open-plan']);
    expect(atmosphereFor('scale-up')).toBe(ATMOSPHERES['scale-up']);
    expect(atmosphereFor('open-plan')).not.toBe(DEFAULT_ATMOSPHERE);
    expect(atmosphereFor('scale-up')).not.toBe(DEFAULT_ATMOSPHERE);
  });

  it('gives seed-round its blue hour', () => {
    expect(atmosphereFor(LEVEL_LOOKS[SEED_ROUND.id]?.scene)).toBe(ATMOSPHERES['seed-round']);
    expect(atmosphereFor('seed-round')).not.toBe(DEFAULT_ATMOSPHERE);
  });

  it('gives demo-day its stage lighting', () => {
    expect(atmosphereFor(LEVEL_LOOKS[DEMO_DAY.id]?.scene)).toBe(ATMOSPHERES['demo-day']);
    expect(atmosphereFor('demo-day')).not.toBe(DEFAULT_ATMOSPHERE);
  });

  it('leaves every other level on the default', () => {
    const lit = new Set([
      GARAGE.id,
      'open-plan',
      'scale-up',
      SEED_ROUND.id,
      DEMO_DAY.id,
      ON_CALL.id,
      MIDDLE_MANAGEMENT.id,
      HYPERGROWTH.id,
      HOT_DESKING.id,
      BACK_TO_BACK.id,
      SYNERGY.id,
      THE_REORG.id,
      THE_ATRIUM.id,
      DESIGN_SPRINT.id,
      MONOREPO.id,
      HACKATHON.id,
    ]);
    for (const level of LEVELS) {
      if (lit.has(level.id)) continue;
      expect(atmosphereFor(LEVEL_LOOKS[level.id]?.scene)).toBe(DEFAULT_ATMOSPHERE);
    }
  });

  it('keeps the default free of fog, vignette and lamps', () => {
    expect(DEFAULT_ATMOSPHERE.fog).toBeUndefined();
    expect(DEFAULT_ATMOSPHERE.vignette).toBeUndefined();
    expect(DEFAULT_ATMOSPHERE.lamps).toBeUndefined();
    expect(DEFAULT_ATMOSPHERE.backdrop).toBeUndefined();
  });
});

describe('sunPlacement', () => {
  it('puts the default sun where it always was', () => {
    const p = sunPlacement(DEFAULT_ATMOSPHERE, SHIPPED);
    expect(p.position).toEqual(gridToWorld(6.5 - 14 * 0.3, 4.5 - 10 * 0.45, 12));
    expect(p.target).toEqual(gridToWorld(6.5, 4.5));
    expect(p.reach).toBeCloseTo(14 * 0.72);
  });

  it('keeps the golden-hour sun low and behind-left on both garage maps', () => {
    for (const map of [SHIPPED, DRAFT]) {
      const { position: s, target: t } = sunPlacement(atmosphereFor('garage'), map);
      expect(s.x).toBeLessThan(t.x);
      expect(s.z).toBeLessThan(t.z);
      const elevation = Math.atan2(s.y, Math.hypot(s.x - t.x, s.z - t.z)) * (180 / Math.PI);
      // Low enough for long shadows, high enough not to swallow the floor by the back wall.
      expect(elevation).toBeGreaterThan(30);
      expect(elevation).toBeLessThan(50);
    }
  });
});

describe('morning and evening suns', () => {
  const maps = [SHIPPED, DRAFT, { width: 16, height: 11 }, { width: 18, height: 12 }];
  const elevationOf = (scene: string, map: { width: number; height: number }) => {
    const { position: s, target: t } = sunPlacement(atmosphereFor(scene), map);
    return {
      s,
      t,
      elevation: Math.atan2(s.y, Math.hypot(s.x - t.x, s.z - t.z)) * (180 / Math.PI),
    };
  };

  it('puts the Monday-morning sun high in the front right', () => {
    for (const map of maps) {
      const { s, t, elevation } = elevationOf('open-plan', map);
      expect(s.x).toBeGreaterThan(t.x);
      expect(s.z).toBeGreaterThan(t.z);
      expect(elevation).toBeGreaterThan(50);
      expect(elevation).toBeLessThan(70);
    }
  });

  it('puts the evening sun low-ish in the west, still high enough for the back row', () => {
    for (const map of maps) {
      const { s, t, elevation } = elevationOf('scale-up', map);
      expect(s.x).toBeLessThan(t.x);
      expect(Math.abs(s.x - t.x)).toBeGreaterThan(Math.abs(s.z - t.z));
      expect(elevation).toBeGreaterThan(35);
      expect(elevation).toBeLessThan(50);
    }
  });

  it('puts the blue-hour sun low in the west and a little behind, high enough for the back row', () => {
    for (const map of maps) {
      const { s, t, elevation } = elevationOf('seed-round', map);
      expect(s.x).toBeLessThan(t.x);
      expect(s.z).toBeLessThan(t.z);
      expect(Math.abs(s.x - t.x)).toBeGreaterThan(Math.abs(s.z - t.z) * 2);
      expect(elevation).toBeGreaterThan(38);
      expect(elevation).toBeLessThan(50);
    }
  });

  it('keeps the blue hour cool: a blue-violet sky edge and a near-white fill', () => {
    const a = atmosphereFor('seed-round');
    const rgb = (c: number) => [(c >> 16) & 255, (c >> 8) & 255, c & 255] as const;
    for (const c of [a.fog?.color ?? 0, a.backdrop?.inner ?? 0, a.vignette?.color ?? 0]) {
      const [r, g, b] = rgb(c);
      expect(b).toBeGreaterThan(r + 40);
      expect(b).toBeGreaterThan(g + 40);
    }
    // Only slightly blue, so yellow stations don't go olive in the shade.
    for (const c of [a.sky.sky, a.fill.color]) {
      const [r, , b] = rgb(c);
      expect(b - r).toBeLessThanOrEqual(50);
      expect(r).toBeGreaterThan(190);
    }
    // The last warm light glows from the left edge, not over the play area...
    expect(a.vignette?.glow?.x).toBeLessThanOrEqual(0.05);
    expect(a.vignette?.glow?.opacity).toBeLessThanOrEqual(0.36);
    // ...and lands on the terrace, well below the order cards (0–140 of 810 px).
    expect(a.vignette?.glow?.y).toBeGreaterThanOrEqual(0.3);
  });

  it('switches the incident beacon on for the blue hour only, the floor glints for polished floors', () => {
    for (const [id, a] of Object.entries(ATMOSPHERES)) {
      expect(a.beacon !== undefined, id).toBe(id === 'seed-round');
      expect(a.glints !== undefined, id).toBe(id === 'seed-round' || id === 'demo-day');
    }
    expect(DEFAULT_ATMOSPHERE.beacon).toBeUndefined();
    const a = atmosphereFor('seed-round');
    // One turn a second, and a short beam: it sweeps the wall, never the room.
    expect(a.beacon?.turns).toBe(1);
    expect(a.beacon?.reach).toBeLessThanOrEqual(0.8);
    // A glint, not a light: faint, and under the bloom.
    expect(a.glints?.opacity).toBeLessThanOrEqual(0.35);
  });

  it('keeps vignettes gentle and lamps along the back wall only', () => {
    for (const scene of ['open-plan', 'scale-up', 'seed-round', 'demo-day']) {
      const a = atmosphereFor(scene);
      expect(a.vignette?.opacity).toBeLessThanOrEqual(0.4);
      expect(a.vignette?.inner).toBeCloseTo(0.7);
      expect(a.lamps?.frontFrom).toBeGreaterThanOrEqual(12);
    }
  });
});

describe('stage lighting', () => {
  const a = atmosphereFor('demo-day');
  const rgb = (c: number) => [(c >> 16) & 255, (c >> 8) & 255, c & 255] as const;
  const maps = [DEMO_DAY.map, parseDraftMap(demoDayDraft)];

  it('lights the stage from the front of house, high enough for the back row', () => {
    for (const map of [...maps, SHIPPED, { width: 19, height: 11 }]) {
      const { position: s, target: t } = sunPlacement(a, map);
      // From the audience's side, mostly head on.
      expect(s.z).toBeGreaterThan(t.z);
      expect(s.z - t.z).toBeGreaterThan(Math.abs(s.x - t.x) * 2);
      const elevation = Math.atan2(s.y, Math.hypot(s.x - t.x, s.z - t.z)) * (180 / Math.PI);
      expect(elevation).toBeGreaterThan(40);
      expect(elevation).toBeLessThan(55);
    }
  });

  it('keeps the wash warm white and the fill only slightly blue', () => {
    const [r, g, b] = rgb(a.sun.color);
    expect(r).toBeGreaterThanOrEqual(b);
    expect(Math.min(r, g, b)).toBeGreaterThan(210);
    for (const c of [a.sky.sky, a.fill.color]) {
      const [cr, , cb] = rgb(c);
      expect(cb - cr).toBeLessThanOrEqual(50);
      expect(cr).toBeGreaterThan(190);
    }
  });

  it('keeps the hall dark and cool round the stage, with glows at the edges and the top', () => {
    for (const c of [a.backdrop?.outer ?? 0, a.fog?.color ?? 0, a.vignette?.color ?? 0]) {
      const [r, g, b] = rgb(c);
      expect(b).toBeGreaterThan(r);
      expect(b).toBeGreaterThan(g);
      expect(Math.max(r, g, b)).toBeLessThan(0x70);
    }
    const glows = [a.vignette?.glow, ...(a.vignette?.glows ?? [])].filter((g) => g !== undefined);
    expect(glows.length).toBeGreaterThanOrEqual(3);
    for (const g of glows) {
      // Faint, and only at an edge: never over the middle of the stage.
      expect(g.opacity).toBeLessThanOrEqual(0.35);
      expect(Math.min(g.x, 1 - g.x, g.y, 1 - g.y)).toBeLessThanOrEqual(0.05);
    }
  });

  it('hangs gelled par cans along the back wall on both demo-day maps, chasing gently', () => {
    const lamps = a.lamps;
    expect(lamps?.frontFrom).toBeGreaterThanOrEqual(12);
    expect(lamps?.chase?.depth).toBeLessThanOrEqual(0.25);
    expect(lamps?.chase?.seconds).toBeGreaterThanOrEqual(4);
    expect(lamps?.halo?.opacity).toBeLessThanOrEqual(0.6);
    for (const map of maps) {
      const spots = lampSpots(a, map);
      expect(spots.length).toBeGreaterThanOrEqual(3);
      for (const p of spots) {
        const tile = getTile(map, Math.round(p.x), Math.round(p.z));
        expect(tile).not.toBeNull();
        expect(tile).not.toBe('wall');
        expect(tile).not.toBe('void');
        expect(Math.round(p.z)).toBeLessThan(map.height * 0.35);
      }
      // Neighbours differ in color, like a row of gelled cans.
      const colors = spots.map((_, i) => lampColor(a, i));
      expect(new Set(colors).size).toBeGreaterThan(1);
    }
  });
});

describe('the stage wash and the side lights', () => {
  const a = atmosphereFor('demo-day');

  it('leaves every other level without a wash (but the basement work light and the rainy day office lights), side lights or an occlusion override', () => {
    for (const [id, other] of Object.entries(ATMOSPHERES)) {
      if (id === 'demo-day') continue;
      if (!['on-call', 'hypergrowth', 'hackathon'].includes(id))
        expect(washPlacement(other, SHIPPED), id).toBeNull();
      expect(sideLightSpots(other, SHIPPED), id).toEqual([]);
      // The hackathon's dark hall softens its corners.
      if (id !== 'hackathon' && id !== 'design-sprint') expect(other.occlusion, id).toBeUndefined();
    }
    expect(washPlacement(DEFAULT_ATMOSPHERE, SHIPPED)).toBeNull();
    expect(DEFAULT_ATMOSPHERE.occlusion).toBeUndefined();
  });

  it('gives only the stage (and the few sets lit by lamps) a brighter sky on low, where its working lights are off', () => {
    const lit = [
      'demo-day',
      'on-call',
      'hot-desking',
      'back-to-back',
      'synergy',
      'the-reorg',
      'the-atrium',
      'monorepo',
    ];
    for (const [id, other] of Object.entries(ATMOSPHERES))
      expect(other.lowSky !== undefined, id).toBe(lit.includes(id));
    expect(DEFAULT_ATMOSPHERE.lowSky).toBeUndefined();
    expect(a.lowSky).toBeGreaterThan(a.sky.intensity);
  });

  it('keeps the key and the wash near-neutral, so dark caps stay grey and stations true', () => {
    for (const c of [a.sun.color, a.wash?.color ?? 0]) {
      const r = (c >> 16) & 255;
      const b = c & 255;
      expect(r - b).toBeLessThanOrEqual(48);
    }
    // The wings' working light is soft blue and violet, never saturated.
    for (const c of [a.sides?.left ?? 0, a.sides?.right ?? 0]) {
      const ch = [(c >> 16) & 255, (c >> 8) & 255, c & 255];
      expect((Math.max(...ch) - Math.min(...ch)) / Math.max(...ch)).toBeLessThan(0.25);
    }
  });

  it('washes the stage from the front, its cone about as wide as the map', () => {
    for (const map of [DEMO_DAY.map, parseDraftMap(demoDayDraft)]) {
      const w = washPlacement(a, map);
      expect(w).not.toBeNull();
      if (!w) continue;
      expect(w.position.z).toBeGreaterThan(w.target.z);
      expect(w.target).toEqual(gridToWorld((map.width - 1) / 2, (map.height - 1) / 2));
      const distance = Math.hypot(
        w.position.x - w.target.x,
        w.position.y - w.target.y,
        w.position.z - w.target.z,
      );
      const across = 2 * distance * Math.tan(w.angle);
      expect(across).toBeGreaterThan(Math.max(map.width, map.height) * 0.8);
      expect(across).toBeLessThan(Math.max(map.width, map.height) * 1.3);
    }
  });

  it('puts the blue and violet working lights in the world beside the room, never over it', () => {
    for (const map of [DEMO_DAY.map, parseDraftMap(demoDayDraft)]) {
      const spots = sideLightSpots(a, map);
      expect(spots.length).toBeGreaterThanOrEqual(2);
      for (const { at, color } of spots) {
        const left = at.x < 0;
        // At least two tiles outside the outline, so their light barely reaches the stations.
        expect(left ? -0.5 - at.x : at.x - (map.width - 0.5)).toBeGreaterThanOrEqual(2);
        expect(at.z).toBeGreaterThan(-0.5);
        expect(at.z).toBeLessThan(map.height - 0.5);
        const b = color & 255;
        expect(b).toBeGreaterThan((color >> 16) & 255);
        expect(color).toBe(left ? a.sides?.left : a.sides?.right);
      }
    }
  });
});

describe('the night shift (on-call)', () => {
  const a = atmosphereFor('on-call');
  const maps = { shipped: BEFORE_MAPS['on-call'], draft: parseDraftMap(onCallDraft) };
  const rgb = (c: number) => [(c >> 16) & 255, (c >> 8) & 255, c & 255] as const;

  it('gives on-call its own light', () => {
    expect(atmosphereFor(LEVEL_LOOKS[ON_CALL.id]?.scene)).toBe(ATMOSPHERES['on-call']);
    expect(a).not.toBe(DEFAULT_ATMOSPHERE);
  });

  it('keys the room from the front and high, at least 45° up, so the back row stays lit', () => {
    for (const [name, map] of Object.entries(maps)) {
      const { position, target } = sunPlacement(a, map);
      const flat = Math.hypot(position.x - target.x, position.z - target.z);
      expect(position.z, name).toBeGreaterThan(target.z);
      expect(Math.atan2(position.y - target.y, flat), name).toBeGreaterThan(Math.PI / 4);
    }
  });

  it('keeps the key near-white and the fill only slightly cool, so yellow benches stay yellow', () => {
    for (const c of [a.sun.color, a.fill.color]) {
      const [r, g, b] = rgb(c);
      expect(b - r).toBeGreaterThanOrEqual(0);
      expect(b - r).toBeLessThan(24);
      expect(Math.min(r, g, b)).toBeGreaterThan(220);
    }
  });

  it('keeps the basement round the room a dark grey-blue, not menu navy', () => {
    for (const c of [a.backdrop?.inner ?? 0, a.backdrop?.outer ?? 0, a.fog?.color ?? 0]) {
      const [r, , b] = rgb(c);
      expect(b).toBeGreaterThanOrEqual(r);
      // Grey-blue: blue only a little over red, never a saturated navy.
      expect(b - r).toBeLessThan(24);
    }
    expect(a.vignette?.opacity).toBeCloseTo(0.35);
    expect(a.vignette?.inner).toBeCloseTo(0.7);
  });

  it('hangs the fluorescent tubes along the back wall only, on both maps', () => {
    for (const [name, map] of Object.entries(maps)) {
      const spots = lampSpots(a, map);
      expect(spots.length, name).toBeGreaterThanOrEqual(3);
      for (const s of spots) {
        expect(s.z, name).toBeLessThan(1.5);
        expect(s.y, name).toBeGreaterThan(1.9);
        expect(s.x, name).toBeGreaterThan(0);
        expect(s.x, name).toBeLessThan(map.width - 1);
      }
    }
  });

  it('has one tired tube, the last, that stutters briefly and is steady in between', () => {
    expect(stutterIndex(a, 4)).toBe(3);
    expect(stutterIndex(DEFAULT_ATMOSPHERE, 4)).toBeNull();
    const seconds = a.lamps?.stutter?.seconds ?? 0;
    const depth = a.lamps?.stutter?.depth ?? 0;
    const levels = Array.from({ length: seconds * 100 }, (_, i) =>
      stutterLevel(i * 10, seconds, depth),
    );
    const out = levels.filter((l) => l < 1).length / levels.length;
    expect(out).toBeGreaterThan(0);
    expect(out).toBeLessThan(0.05);
    expect(Math.min(...levels)).toBeCloseTo(1 - depth);
    expect(stutterLevel(1234, seconds, depth)).toBe(
      stutterLevel(1234 + seconds * 1000, seconds, depth),
    );
  });

  it('blinks the pager beacon over the pager board, on the wall tile past the inbox, on both maps', () => {
    // Shipped: inbox on the back wall at x 2-3, the board on (4, 0); draft: inbox on the left wall at y 2-3, the board on (0, 4).
    const expected = { shipped: { x: 4, y: 0 }, draft: { x: 0, y: 4 } };
    for (const [name, map] of Object.entries(maps)) {
      const tile = pagerTile(map);
      expect(tile && { x: tile.x, y: tile.y }, name).toEqual(
        expected[name as keyof typeof expected],
      );
      const beacons = accentSpots(a, map).filter((s) => s.accent.anchor === 'pager');
      expect(beacons, name).toHaveLength(1);
      const at = beacons[0]?.at ?? { x: -9, y: 0, z: -9 };
      // Over the tile's middle, just behind the wall line, on top of the board.
      expect(Math.hypot(at.x - (tile?.x ?? 0), at.z - (tile?.y ?? 0)), name).toBeLessThan(0.2);
      if (name === 'shipped') expect(at.z, name).toBeLessThan(0);
      else expect(at.x, name).toBeLessThan(0);
      expect(at.y, name).toBeCloseTo(WALL_HEIGHT + 0.36, 1);
      expect(beacons[0]?.accent.blink, name).toBeGreaterThan(0);
      // Never over an inbox tile, where the ticket billboard hides it.
      expect(getTile(map, Math.round(at.x), Math.round(at.z)), name).not.toBe('inbox');
    }
    expect(blinkOn(100, 1)).toBe(true);
    expect(blinkOn(600, 1)).toBe(false);
    expect(blinkOn(600, 0)).toBe(true);
  });

  it('puts the boiler off the left edge, the racks among the inner walls, street light in the wells', () => {
    for (const [name, map] of Object.entries(maps)) {
      const spots = accentSpots(a, map);
      const boiler = spots.find((s) => s.accent.anchor === 'left');
      expect(boiler?.at.x, name).toBeLessThan(-1);
      const racks = spots.find((s) => s.accent.anchor === 'core');
      expect(racks, name).toBeDefined();
      const r = racks?.at ?? { x: 0, z: 0 };
      expect(r.x, name).toBeGreaterThan(map.width * 0.25);
      expect(r.x, name).toBeLessThan(map.width * 0.75);
      expect(r.z, name).toBeGreaterThan(map.height * 0.2);
      expect(r.z, name).toBeLessThan(map.height * 0.8);
      const wells = spots.filter((s) => s.accent.anchor === 'wells');
      expect(wells.length, name).toBe(lightWellSpots(map).length);
      for (const s of spots) expect(s.accent.color, name).toBeGreaterThan(0);
    }
  });

  it('opens two or three light wells behind the back wall, over the wall tops', () => {
    for (const [name, map] of Object.entries(maps)) {
      const wells = lightWellSpots(map);
      expect(wells.length, name).toBeGreaterThanOrEqual(2);
      expect(wells.length, name).toBeLessThanOrEqual(3);
      for (const w of wells) {
        expect(w.at.z, name).toBeLessThan(-0.5);
        expect(w.at.y - LIGHT_WELL.tall / 2, name).toBeGreaterThan(1.15);
        expect(w.at.x, name).toBeGreaterThan(-0.5);
        expect(w.at.x, name).toBeLessThan(map.width - 0.5);
      }
    }
  });

  it('pools the work light on the room: a wash from the front, as wide as the map', () => {
    const wash = washPlacement(a, SHIPPED);
    expect(wash).not.toBeNull();
    expect(wash?.position.z).toBeGreaterThan(wash?.target.z ?? 0);
    expect(a.wash?.intensity).toBeLessThan(a.sun.intensity);
  });

  it('lets the same snow fall in the light wells every time, never over the room', () => {
    for (const [name, map] of Object.entries(maps)) {
      const seeds = snowSeeds(a, map);
      expect(seeds, name).toEqual(snowSeeds(a, map));
      expect(seeds.length, name).toBe((a.snow?.perWell ?? 0) * lightWellSpots(map).length);
      for (const s of seeds) {
        expect(s.at.z, name).toBeLessThan(-0.5);
        expect(s.at.y - s.drop, name).toBeGreaterThan(1.15);
        expect(s.phase).toBeGreaterThanOrEqual(0);
        expect(s.phase).toBeLessThan(1);
      }
      const phases = new Set(seeds.map((s) => s.phase.toFixed(3)));
      expect(phases.size, name).toBeGreaterThan(seeds.length * 0.8);
    }
    expect(snowSeeds(DEFAULT_ATMOSPHERE, SHIPPED)).toEqual([]);
    expect(accentSpots(DEFAULT_ATMOSPHERE, SHIPPED)).toEqual([]);
  });
});

describe('the spring morning (middle-management)', () => {
  const a = atmosphereFor('middle-management');
  const maps = {
    shipped: BEFORE_MAPS['middle-management'],
    draft: parseDraftMap(middleManagementDraft),
  };
  const rgb = (c: number) => [(c >> 16) & 255, (c >> 8) & 255, c & 255] as const;

  it('gives middle-management its own light', () => {
    expect(atmosphereFor(LEVEL_LOOKS[MIDDLE_MANAGEMENT.id]?.scene)).toBe(
      ATMOSPHERES['middle-management'],
    );
    expect(a).not.toBe(DEFAULT_ATMOSPHERE);
  });

  it('brings the sun in from the left, 46–52° up, so the back wall shadow spares the back row', () => {
    for (const [name, map] of Object.entries(maps)) {
      const { position: s, target: t } = sunPlacement(a, map);
      const elevation = Math.atan2(s.y - t.y, Math.hypot(s.x - t.x, s.z - t.z)) * (180 / Math.PI);
      expect(s.x, name).toBeLessThan(t.x);
      expect(Math.abs(s.x - t.x), name).toBeGreaterThan(Math.abs(s.z - t.z));
      expect(elevation, name).toBeGreaterThan(46);
      expect(elevation, name).toBeLessThan(52);
    }
  });

  it('keeps the sun near-white and the sky and fill only slightly cool', () => {
    for (const c of [a.sun.color, a.sky.sky, a.fill.color]) {
      const [r, g, b] = rgb(c);
      expect(Math.abs(b - r)).toBeLessThan(40);
      expect(Math.min(r, g, b)).toBeGreaterThan(200);
    }
  });

  it('warms the sun against a cooler fill, and grades the frame a little richer', () => {
    const [sr, , sb] = rgb(a.sun.color);
    const [fr, , fb] = rgb(a.fill.color);
    expect(sr - sb).toBeGreaterThan(30);
    expect(fb).toBeGreaterThan(fr);
    expect(a.fill.intensity).toBeLessThan(a.sky.intensity);
    expect(a.vignette?.saturate).toBeGreaterThan(1);
    expect(a.vignette?.saturate).toBeLessThan(1.6);
    // No other preset is graded but 3-2's rain: their pictures stay exactly as they were.
    for (const [id, other] of Object.entries(ATMOSPHERES))
      if (
        other !== a &&
        ![
          'hypergrowth',
          'hot-desking',
          'back-to-back',
          'synergy',
          'the-reorg',
          'the-atrium',
          'monorepo',
          'hackathon',
        ].includes(id)
      )
        expect(other.vignette?.saturate, id).toBeUndefined();
  });

  it('slants faint sunbeams in on the floor beside the room, never over it', () => {
    const shipped = sunShaftSpots(a, maps.shipped);
    expect(shipped.length).toBe(a.shafts?.side?.count);
    expect(a.shafts?.opacity).toBeLessThan(0.1);
    const { position: s, target: t } = sunPlacement(a, maps.shipped);
    for (const { foot, dir } of shipped) {
      expect(foot.x).toBeLessThan(-0.5);
      expect(foot.z).toBeGreaterThan(-0.5);
      expect(foot.z).toBeLessThan(maps.shipped.height - 0.5);
      // Each beam runs from its foot up toward the sun, away from the room.
      expect(Math.hypot(dir.x, dir.y, dir.z)).toBeCloseTo(1);
      expect(dir.y).toBeGreaterThan(0);
      expect(dir.x).toBeLessThan(0);
      expect(Math.sign(dir.z)).toBe(Math.sign(s.z - t.z));
    }
    expect(sunShaftSpots(a, maps.shipped)).toEqual(shipped);
    // The draft's building hugs the room on the left: no floor there to light.
    expect(sunShaftSpots(a, maps.draft)).toEqual([]);
    expect(sunShaftSpots(DEFAULT_ATMOSPHERE, SHIPPED)).toEqual([]);
    expect(sunShaftSpots(atmosphereFor('on-call'), SHIPPED)).toEqual([]);
  });

  it('hangs the pendants along the back wall only', () => {
    for (const [name, map] of Object.entries(maps)) {
      const spots = lampSpots(a, map);
      expect(spots.length, name).toBeGreaterThan(0);
      for (const p of spots) expect(p.z, name).toBeLessThan(map.height * 0.35);
    }
  });

  it('lets the same petals fall outside the building every time, never over the room', () => {
    for (const [name, map] of Object.entries(maps)) {
      const seeds = petalSeeds(a, map);
      expect(seeds.length, name).toBeGreaterThan(40);
      expect(petalSeeds(a, map), name).toEqual(seeds);
      for (const { at, phase } of seeds) {
        const outside = at.x < -0.5 || at.x > map.width - 0.5;
        const tile = getTile(map, Math.round(at.x), Math.round(at.z));
        // Off the sides, or over the map's own voids (the air outside the building).
        expect(outside || tile === 'void', name).toBe(true);
        expect(phase).toBeGreaterThanOrEqual(0);
        expect(phase).toBeLessThan(1);
      }
    }
    expect(petalSeeds(DEFAULT_ATMOSPHERE, SHIPPED)).toEqual([]);
  });

  it('stripes the floor with the mullions: soft bars, stronger on the sun side, none over void', () => {
    const map = maps.shipped;
    const opacity = a.mullions?.opacity ?? 0;
    const row = (z: number, x0: number, x1: number) =>
      Array.from({ length: 200 }, (_, i) => mullionShade(a, map, x0 + ((x1 - x0) * i) / 199, z));
    const across = row(4.5, 0.5, 12.5);
    // Bars and gaps in turn.
    expect(Math.max(...across)).toBeGreaterThan(0);
    expect(across.filter((v) => v === 0).length).toBeGreaterThan(100);
    for (const v of across) expect(v).toBeLessThanOrEqual(opacity);
    // The sun's side (back left) carries the strongest bars.
    const near = Math.max(...row(1.5, 0.5, 4));
    const far = Math.max(...row(8, 9, 12.5));
    expect(near).toBeGreaterThan(far);
    expect(far).toBeGreaterThan(0);
    const draft = maps.draft;
    for (let y = 0; y < draft.height; y++)
      for (let x = 0; x < draft.width; x++)
        if (getTile(draft, x, y) === 'void') expect(mullionShade(a, draft, x, y)).toBe(0);
    expect(mullionShade(DEFAULT_ATMOSPHERE, map, 3, 3)).toBe(0);
  });
});

describe('the spring rain (hypergrowth)', () => {
  const a = atmosphereFor('hypergrowth');
  const map = HYPERGROWTH.map;
  const rgb = (c: number) => [(c >> 16) & 255, (c >> 8) & 255, c & 255] as const;

  it("gives hypergrowth its own light, not 3-1's sunny morning", () => {
    expect(atmosphereFor(LEVEL_LOOKS[HYPERGROWTH.id]?.scene)).toBe(ATMOSPHERES.hypergrowth);
    expect(a).not.toBe(DEFAULT_ATMOSPHERE);
    expect(a).not.toBe(ATMOSPHERES['middle-management']);
  });

  it('keys it high and soft: about 50° up, dimmer than the sky, with blurred shadows', () => {
    const { position: s, target: t } = sunPlacement(a, map);
    const elevation = Math.atan2(s.y - t.y, Math.hypot(s.x - t.x, s.z - t.z)) * (180 / Math.PI);
    expect(elevation).toBeGreaterThan(47);
    expect(elevation).toBeLessThan(53);
    expect(a.sun.softness).toBeGreaterThan(4);
    expect(a.sun.intensity).toBeLessThan(ATMOSPHERES['middle-management']?.sun.intensity ?? 0);
    expect(a.sky.intensity).toBeGreaterThan(1);
  });

  it('greys the outside cool and lights the rooms warm', () => {
    for (const c of [a.sky.sky, a.fill.color, a.fog?.color ?? 0, a.backdrop?.inner ?? 0]) {
      const [r, , b] = rgb(c);
      expect(b).toBeGreaterThan(r);
    }
    for (const c of [a.lamps?.color ?? 0, a.wash?.color ?? 0]) {
      const [r, , b] = rgb(c);
      expect(r - b).toBeGreaterThan(15);
    }
    expect(a.vignette?.saturate).toBeGreaterThan(1);
    expect(a.vignette?.saturate).toBeLessThan(1.75);
  });

  it('lights each floor with its own warm pool, a touch brighter upstairs', () => {
    const pools = poolPlacements(a, map);
    expect(pools).toHaveLength(2);
    const [ground, first] = pools;
    if (!ground || !first) return;
    // Left to right: the ground floor (x 1-7, from row 4) and the first floor (x 13-20, from row 1).
    expect(ground.target.x).toBeGreaterThan(1);
    expect(ground.target.x).toBeLessThan(7);
    expect(ground.target.z).toBeGreaterThan(5);
    expect(first.target.x).toBeGreaterThan(13);
    expect(first.target.x).toBeLessThan(20);
    expect(first.target.z).toBeLessThan(ground.target.z);
    expect(first.intensity).toBeGreaterThan(ground.intensity);
    for (const p of pools) {
      expect(p.position.y).toBeGreaterThan(WALL_HEIGHT * 2);
      // Never wider than the floor round it: a cone under 45°.
      expect(p.angle).toBeGreaterThan(0);
      expect(p.angle).toBeLessThan(Math.PI / 4);
    }
    const [r, , b] = rgb(a.pools?.color ?? 0);
    expect(r - b).toBeGreaterThan(15);
    // The other presets get none.
    for (const [id, other] of Object.entries(ATMOSPHERES))
      if (other !== a && id !== 'hot-desking') expect(poolPlacements(other, map), id).toEqual([]);
    expect(poolPlacements(DEFAULT_ATMOSPHERE, SHIPPED)).toEqual([]);
  });

  it('hangs a row of pendants along the back of each floor, and only there', () => {
    const spots = lampSpots(a, map);
    // The ground floor's back (row 4, under the post room) and the first floor's (row 1).
    const ground = spots.filter((p) => p.x < 9);
    const first = spots.filter((p) => p.x > 11);
    expect(ground.length).toBeGreaterThan(0);
    expect(first.length).toBeGreaterThan(0);
    expect(ground.length + first.length).toBe(spots.length);
    for (const p of ground) {
      expect(p.z).toBeGreaterThan(3.5);
      expect(p.z).toBeLessThan(4.5);
    }
    for (const p of first) expect(p.z).toBeLessThan(1.5);
    for (const p of spots) {
      // Over a floor tile of the room, never over the shaft or a station.
      expect(getTile(map, Math.round(p.x), Math.round(p.z))).toBe('floor');
      expect(p.y).toBe(a.lamps?.height);
    }
    // The other presets keep their usual back-wall rows.
    for (const [id, other] of Object.entries(ATMOSPHERES))
      if (other !== a) expect(other.lamps?.everyFloor, id).toBeUndefined();
  });

  it('lets the same rain fall outside the building every time, never over the room or in front', () => {
    const seeds = rainSeeds(a, map);
    const rain = a.rain;
    expect(rain).toBeDefined();
    if (!rain) return;
    expect(seeds.length).toBeGreaterThan(100);
    expect(rainSeeds(a, map)).toEqual(seeds);
    for (const { at, drop, phase } of seeds) {
      // Wherever it falls to, with the wind's drift.
      for (const x of [at.x, at.x + drop * rain.slant]) {
        const beside = x < -0.5 || x > map.width - 0.5;
        // Behind the back only where the first row is room: behind void is the post room and the shaft.
        const behind = at.z < -0.5 && getTile(map, Math.round(at.x), 0) !== 'void';
        expect(beside || behind).toBe(true);
      }
      expect(at.z).toBeLessThan(map.height - 0.5);
      expect(phase).toBeGreaterThanOrEqual(0);
      expect(phase).toBeLessThan(1);
    }
    expect(rainSeeds(DEFAULT_ATMOSPHERE, SHIPPED)).toEqual([]);
    for (const [id, other] of Object.entries(ATMOSPHERES))
      if (other !== a) expect(rainSeeds(other, map), id).toEqual([]);
  });
});

describe('the Friday afternoon (hot-desking)', () => {
  const a = atmosphereFor('hot-desking');
  const map = HOT_DESKING.map;
  const rgb = (c: number) => [(c >> 16) & 255, (c >> 8) & 255, c & 255] as const;
  const rooms = roomRows(map);

  it('gives hot-desking its own light', () => {
    expect(atmosphereFor(LEVEL_LOOKS[HOT_DESKING.id]?.scene)).toBe(ATMOSPHERES['hot-desking']);
    for (const id of ['middle-management', 'hypergrowth']) expect(a).not.toBe(ATMOSPHERES[id]);
  });

  it('keys it low and warm from the right (west), about 40° up, so shadows run long to the left', () => {
    const { position: s, target: t } = sunPlacement(a, map);
    const elevation = Math.atan2(s.y - t.y, Math.hypot(s.x - t.x, s.z - t.z)) * (180 / Math.PI);
    expect(elevation).toBeGreaterThan(37);
    expect(elevation).toBeLessThan(43);
    // About 40° round from the right toward the camera: the cut faces facing
    // the camera and the right catch it, and the shadows still fall to the left.
    const round = Math.atan2(s.z - t.z, s.x - t.x) * (180 / Math.PI);
    expect(round).toBeGreaterThan(32);
    expect(round).toBeLessThan(48);
    const [sr, , sb] = rgb(a.sun.color);
    expect(sr - sb).toBeGreaterThan(50);
  });

  it('keeps the fill and sky only a touch blue, so yellow stations stay yellow', () => {
    for (const c of [a.fill.color, a.sky.sky]) {
      const [r, g, b] = rgb(c);
      expect(b).toBeGreaterThanOrEqual(r);
      expect(b - r).toBeLessThan(25);
      expect(Math.min(r, g, b)).toBeGreaterThan(200);
    }
    // The haze outside a little cooler than the room's warm light.
    for (const c of [a.fog?.color ?? 0, a.backdrop?.inner ?? 0]) {
      const [r, , b] = rgb(c);
      expect(b).toBeGreaterThan(r);
    }
    expect(a.vignette?.opacity).toBeCloseTo(0.35);
    expect(a.vignette?.inner).toBeCloseTo(0.7);
    expect(a.vignette?.saturate).toBeGreaterThan(1.4);
    expect(a.vignette?.saturate).toBeLessThanOrEqual(1.6);
    // Lifted a touch over the stage's 0.95, and the sky makes up for the hidden lamps on low.
    expect(a.vignette?.exposure).toBeGreaterThan(0.95);
    expect(a.vignette?.exposure).toBeLessThan(1.05);
    expect(a.lowSky).toBeGreaterThan(a.sky.intensity);
  });

  it('puts a warm fill in front of the bug queue and over the pipelines, from the map', () => {
    const spots = stationFillSpots(a, map);
    const kinds = a.stationFill?.kinds ?? [];
    expect(kinds).toEqual(expect.arrayContaining(['bugQueue', 'pipeline']));
    // One per run of station tiles: the bug queue's pair, the pipelines' pair.
    const runs = (kind: string) => {
      const xs: { x: number; y: number }[] = [];
      for (let y = 0; y < map.height; y++)
        for (let x = 0; x < map.width; x++) if (getTile(map, x, y) === kind) xs.push({ x, y });
      return xs;
    };
    expect(spots).toHaveLength(2);
    for (const kind of ['bugQueue', 'pipeline']) {
      const tiles = runs(kind);
      expect(tiles.length).toBeGreaterThan(0);
      const near = spots.filter((p) =>
        tiles.some((t) => Math.hypot(p.x - t.x, p.z - t.y) <= (a.stationFill?.forward ?? 0) + 0.6),
      );
      expect(near, kind).toHaveLength(1);
      const [p] = near;
      if (!p) continue;
      // Over open floor in front of the station, not inside it or its wall.
      expect(getTile(map, Math.round(p.x), Math.round(p.z)), kind).toBe('floor');
      expect(p.y).toBe(a.stationFill?.height);
    }
    const [r, , b] = rgb(a.stationFill?.color ?? 0);
    expect(r - b).toBeGreaterThan(40);
    // Without tiles, or for the other presets, none.
    expect(stationFillSpots(a, SHIPPED)).toEqual([]);
    for (const [id, other] of Object.entries(ATMOSPHERES))
      if (other !== a && !['back-to-back', 'synergy', 'the-reorg', 'the-atrium'].includes(id))
        expect(stationFillSpots(other, map), id).toEqual([]);
  });

  it('finds the three rooms: top floor, test lab, hot-desk floor', () => {
    expect(rooms).toHaveLength(3);
    const [meeting, lab, hotDesk] = rooms;
    if (!meeting || !lab || !hotDesk) return;
    // The lift cabins in the upper rooms' back walls don't pull their back row up.
    expect(meeting.inside).toBe(1);
    expect(lab.inside).toBe(1);
    expect(meeting.x1).toBeLessThan(lab.x0);
    expect(hotDesk.inside).toBeGreaterThan(map.height / 2);
    expect(hotDesk.x1 - hotDesk.x0).toBeGreaterThan(lab.x1 - lab.x0);
    expect(roomRows(SHIPPED)).toEqual([{ inside: 1, x0: 1, x1: 12 }]);
  });

  it('lights each room with its own warm pools, the top floor brightest, never the voids between', () => {
    const pools = poolPlacements(a, map);
    const [meeting, lab, hotDesk] = rooms;
    if (!meeting || !lab || !hotDesk) return;
    const inRoom = (p: (typeof pools)[number], r: typeof meeting) =>
      p.target.x > r.x0 - 0.5 && p.target.x < r.x1 + 0.5 && Math.abs(p.target.z - r.inside) < 3;
    const top = pools.filter((p) => inRoom(p, meeting));
    const middle = pools.filter((p) => inRoom(p, lab));
    const street = pools.filter((p) => inRoom(p, hotDesk));
    expect(top.length).toBeGreaterThan(0);
    expect(middle.length).toBeGreaterThan(0);
    // The wide hot-desk floor gets a row of pools, so none spills over the floors above.
    expect(street.length).toBeGreaterThan(1);
    expect(top.length + middle.length + street.length).toBe(pools.length);
    const level = (ps: typeof pools) => Math.max(...ps.map((p) => p.intensity));
    expect(level(top)).toBeGreaterThan(level(middle));
    expect(level(top)).toBeGreaterThan(level(street));
    for (const p of pools) {
      expect(getTile(map, Math.round(p.target.x), Math.round(p.target.z))).toBe('floor');
      expect(p.position.y).toBeGreaterThan(WALL_HEIGHT * 2);
      expect(p.angle).toBeLessThan(Math.PI / 4);
    }
    const [r, , b] = rgb(a.pools?.color ?? 0);
    expect(r - b).toBeGreaterThan(15);
  });

  it('hangs a row of pendants along the back of each room, and only there', () => {
    const spots = lampSpots(a, map);
    for (const room of rooms) {
      const row = spots.filter(
        (p) => p.x > room.x0 - 0.5 && p.x < room.x1 + 0.5 && Math.abs(p.z - room.inside) < 0.5,
      );
      expect(row.length).toBeGreaterThan(0);
    }
    for (const p of spots) {
      expect(getTile(map, Math.round(p.x), Math.round(p.z))).toBe('floor');
      expect(p.y).toBe(a.lamps?.height);
    }
    // The other presets keep their own rows.
    for (const [id, other] of Object.entries(ATMOSPHERES))
      if (other !== a) expect(other.lamps?.perRoom, id).toBeUndefined();
  });

  it('hangs the same dust in the sun outside every time, never over the room', () => {
    const seeds = moteSeeds(a, map);
    expect(seeds.length).toBeGreaterThan(20);
    expect(moteSeeds(a, map)).toEqual(seeds);
    for (const { at, phase } of seeds) {
      const beside = at.x > map.width - 0.5;
      // Behind the back only where the first row is room: behind void is the lift shaft.
      const behind = at.z < -0.5 && getTile(map, Math.round(at.x), 0) !== 'void';
      expect(beside || behind).toBe(true);
      expect(at.z).toBeLessThan(map.height - 0.5);
      expect(phase).toBeGreaterThanOrEqual(0);
      expect(phase).toBeLessThan(1);
    }
    // The other presets' motes (if any) stay in their rooms.
    for (const [id, other] of Object.entries(ATMOSPHERES))
      if (other !== a && id !== 'back-to-back') expect(other.motes?.outside, id).toBeUndefined();
  });
});

describe('the heatwave morning (back-to-back)', () => {
  const a = atmosphereFor('back-to-back');
  const map = BACK_TO_BACK.map;
  const rgb = (c: number) => [(c >> 16) & 255, (c >> 8) & 255, c & 255] as const;
  const rooms = meetingRooms(map);

  it('gives back-to-back its own light', () => {
    expect(atmosphereFor(LEVEL_LOOKS[BACK_TO_BACK.id]?.scene)).toBe(ATMOSPHERES['back-to-back']);
    for (const [id, other] of Object.entries(ATMOSPHERES))
      if (id !== 'back-to-back') expect(other, id).not.toBe(a);
  });

  it('keys it high, hard and bleached from the front left, about 55° up', () => {
    const { position: s, target: t } = sunPlacement(a, map);
    const elevation = Math.atan2(s.y - t.y, Math.hypot(s.x - t.x, s.z - t.z)) * (180 / Math.PI);
    expect(elevation).toBeGreaterThan(52);
    expect(elevation).toBeLessThan(58);
    // From the left and toward the camera: walls throw their shadows back into
    // the rooms, and the back row's faces are in the sun.
    expect(s.x).toBeLessThan(t.x);
    expect(s.z).toBeGreaterThan(t.z);
    // Crisp shadows, and a hot pale-straw sun: warm, but never orange.
    expect(a.sun.softness ?? 4).toBeLessThan(4);
    const [r, g, b] = rgb(a.sun.color);
    expect(Math.min(r, g, b)).toBeGreaterThan(185);
    expect(r - b).toBeGreaterThan(30);
    expect(r - b).toBeLessThan(70);
  });

  it('keeps the fill and sky a touch blue against the hot key, the haze warm but pale, the horizon near white', () => {
    for (const c of [a.fill.color, a.sky.sky]) {
      const [r, g, b] = rgb(c);
      expect(b).toBeGreaterThan(r);
      expect(b - r).toBeLessThan(35);
      expect(Math.min(r, g, b)).toBeGreaterThan(210);
    }
    // Warm heat haze, never brown: warmer than blue, but pale.
    const [fr, fg, fb] = rgb(a.fog?.color ?? 0);
    expect(fr).toBeGreaterThan(fb);
    expect(Math.min(fr, fg, fb)).toBeGreaterThanOrEqual(190);
    expect(Math.min(...rgb(a.backdrop?.inner ?? 0))).toBeGreaterThan(225);
    expect(a.vignette?.opacity).toBeCloseTo(0.35);
    expect(a.vignette?.inner).toBeCloseTo(0.7);
    expect(a.vignette?.saturate).toBeGreaterThan(1.3);
    expect(a.vignette?.saturate).toBeLessThanOrEqual(1.6);
    // A hard midday sun: a touch more contrast, nowhere near a crushed look.
    expect(a.vignette?.contrast).toBeGreaterThan(1);
    expect(a.vignette?.contrast).toBeLessThanOrEqual(1.15);
    expect(a.lowSky).toBeGreaterThan(a.sky.intensity);
    for (const [id, other] of Object.entries(ATMOSPHERES))
      if (
        other !== a &&
        !['synergy', 'the-reorg', 'the-atrium', 'design-sprint', 'monorepo'].includes(id)
      )
        expect(other.vignette?.contrast, id).toBeUndefined();
  });

  it('tints each meeting rug for its own carpet, so both show the same violet', () => {
    const colors = rugColors(a, map, 0);
    expect(colors).toHaveLength(map.meetingTiles.length);
    const perRoom = a.rug?.perRoom ?? [];
    expect(perRoom).toHaveLength(rooms.length);
    map.meetingTiles.forEach((t, i) => {
      const room = rooms.findIndex(
        (r) => t.x >= r.x0 && t.x <= r.x1 && t.y >= r.inside && t.y <= r.y1,
      );
      expect(colors[i]).toBe(perRoom[room]);
    });
    // Blue-violet tints, Mom's the bluer (her carpet is the warmer): never pink on screen.
    for (const c of perRoom) {
      const [r, g, b] = rgb(c);
      expect(b).toBeGreaterThan(Math.max(r, g) + 50);
    }
    const [garage, mom] = perRoom.map(rgb);
    if (garage && mom) expect(mom[0] - mom[2]).toBeLessThan(garage[0] - garage[2]);
    // Every other level keeps its one rug colour.
    for (const [id, other] of Object.entries(ATMOSPHERES))
      if (other !== a) expect(other.rug?.perRoom, id).toBeUndefined();
    expect(new Set(rugColors(DEFAULT_ATMOSPHERE, map, 0x123456))).toEqual(new Set([0x123456]));
  });

  it('finds the two meeting rooms: The Garage between the offices, Mom off the corridor', () => {
    expect(rooms).toHaveLength(2);
    const [garage, mom] = rooms;
    if (!garage || !mom) return;
    expect(garage.inside).toBeLessThan(map.height / 2);
    expect(mom.inside).toBeGreaterThan(map.height / 2);
    for (const r of rooms) expect(r.x1 - r.x0).toBeGreaterThanOrEqual(2);
    expect(meetingRooms(SHIPPED)).toEqual([]);
  });

  it('hangs pendants along the back of each office and one at the back of each meeting room, only there', () => {
    const spots = lampSpots(a, map);
    const meeting = new Set(map.meetingTiles.map((t) => `${t.x},${t.y}`));
    const back = (p: Vec3) => Math.round(p.z - (a.lamps?.inset ?? 0) + 0.5);
    for (const p of spots) {
      const x = Math.round(p.x);
      const z = Math.round(p.z);
      expect(getTile(map, x, z), `${p.x},${p.z}`).toBe('floor');
      expect(p.y).toBe(a.lamps?.height);
      // Right inside a back wall: the tile behind the lamp's row is solid.
      expect(isSolid(getTile(map, x, back(p) - 1) ?? 'void'), `${p.x},${p.z}`).toBe(true);
    }
    // One pendant per meeting room, over its back row.
    for (const r of rooms) {
      const inRoom = spots.filter(
        (p) =>
          meeting.has(`${Math.round(p.x)},${Math.round(p.z)}`) &&
          p.x >= r.x0 &&
          p.x <= r.x1 &&
          p.z > r.inside - 0.5 &&
          p.z <= r.y1 + 0.5,
      );
      expect(inRoom).toHaveLength(1);
      expect(back(inRoom[0] as Vec3)).toBe(r.inside);
    }
    // Two offices along the map's first row, none along the corridor behind The Garage.
    const offices = spots.filter((p) => !meeting.has(`${Math.round(p.x)},${Math.round(p.z)}`));
    expect(offices.length).toBeGreaterThanOrEqual(2);
    for (const p of offices) expect(back(p)).toBe(1);
    expect(offices.some((p) => p.x < map.width / 2)).toBe(true);
    expect(offices.some((p) => p.x > map.width / 2)).toBe(true);
    // The other presets keep their own rows.
    for (const [id, other] of Object.entries(ATMOSPHERES))
      if (other !== a && id !== 'synergy') expect(other.lamps?.meetingRooms, id).toBeUndefined();
  });

  it('lays a soft pool on each meeting room, and none elsewhere', () => {
    const pools = poolPlacements(a, map);
    expect(pools).toHaveLength(rooms.length);
    pools.forEach((p, i) => {
      const r = rooms[i];
      if (!r) return;
      // Over the middle of its room (the table).
      expect(p.target.x).toBeCloseTo((r.x0 + r.x1) / 2);
      expect(p.target.z).toBeCloseTo((r.inside + r.y1) / 2);
      expect(p.position.y).toBeGreaterThan(WALL_HEIGHT * 2);
      expect(p.angle).toBeLessThan(Math.PI / 4);
    });
    for (const [id, other] of Object.entries(ATMOSPHERES))
      if (other !== a && id !== 'synergy' && id !== 'the-reorg')
        expect(other.pools?.meetings, id).toBeUndefined();
  });

  it('hangs faint heat shimmer in the air over the city below only: never over the room or the terrace', () => {
    const seeds = moteSeeds(a, map);
    expect(seeds.length).toBeGreaterThan(40);
    expect(moteSeeds(a, map)).toEqual(seeds);
    // A mote drifts at most MOTE_DRIFT (0.18) from its seed.
    const drift = 0.2;
    let below = 0;
    for (const { at, phase } of seeds) {
      expect(phase).toBeGreaterThanOrEqual(0);
      expect(phase).toBeLessThan(1);
      const inMap =
        at.x > -0.5 - drift &&
        at.x < map.width - 0.5 + drift &&
        at.z > -0.5 - drift &&
        at.z < map.height - 0.5 + drift;
      // Out beside or behind the building, in the air over the city, below this floor:
      // a still frame shows no pale specks on the terrace (they read as snow).
      expect(inMap, `${at.x},${at.z}`).toBe(false);
      expect(at.y).toBeLessThan(0);
      below++;
    }
    expect(below).toBeGreaterThan(10);
    // Faint and small.
    expect(a.motes?.opacity).toBeLessThanOrEqual(0.15);
    expect(a.motes?.outside?.size).toBeLessThanOrEqual(0.06);
  });
});

describe('lampColor', () => {
  it('uses the one lamp color without a cycle', () => {
    const garage = atmosphereFor('garage');
    expect(lampColor(garage, 0)).toBe(garage.lamps?.color);
    expect(lampColor(garage, 3)).toBe(garage.lamps?.color);
  });

  it('cycles the colors along the lamps', () => {
    const a = atmosphereFor('demo-day');
    const colors = a.lamps?.colors ?? [];
    expect(colors.length).toBeGreaterThan(1);
    expect(lampColor(a, 0)).toBe(colors[0]);
    expect(lampColor(a, 1)).toBe(colors[1]);
    expect(lampColor(a, colors.length)).toBe(colors[0]);
  });
});

describe('glintSpots', () => {
  it('has none without glints', () => {
    expect(glintSpots(DEFAULT_ATMOSPHERE, GARAGE.map)).toEqual([]);
  });

  it("lays the loft pendants' glints on open floor, in front of the lamps, on both seed-round maps", () => {
    const a = atmosphereFor('seed-round');
    for (const map of [SEED_ROUND.map, parseDraftMap(seedRoundDraft)]) {
      const glints = glintSpots(a, map);
      const lamps = lampSpots(a, map);
      expect(glints.length).toBeGreaterThan(0);
      for (const g of glints) {
        expect(getTile(map, Math.round(g.x), Math.round(g.z))).toBe('floor');
        expect(g.y).toBe(0);
        expect(lamps.some((l) => l.x === g.x && g.z > l.z)).toBe(true);
      }
    }
  });
});

describe('lampSpots', () => {
  it('has none without lamps', () => {
    expect(lampSpots(DEFAULT_ATMOSPHERE, SHIPPED)).toEqual([]);
  });

  const garage = atmosphereFor('garage');
  const maps = { shipped: BEFORE_MAPS['garage'], draft: parseDraftMap(draftText) };

  it('hangs a row just inside the back wall, about 1.7 up, on both garage maps', () => {
    for (const map of Object.values(maps)) {
      const back = lampSpots(garage, map).filter((p) => p.z < map.height / 2);
      expect(back.length).toBeGreaterThanOrEqual(2);
      for (const p of back) {
        expect(p.z).toBeCloseTo(0.5 + 0.55);
        expect(p.y).toBeCloseTo(1.7);
      }
    }
  });

  it('hangs the office strip lights high and close to the back wall, clear of the back row', () => {
    for (const map of [OPEN_PLAN.map, parseDraftMap(openPlanDraft)]) {
      const back = lampSpots(atmosphereFor('open-plan'), map).filter((p) => p.z < map.height / 2);
      expect(back.length).toBeGreaterThanOrEqual(2);
      for (const p of back) {
        expect(p.y).toBeCloseTo(2.05);
        expect(p.z % 1).toBeCloseTo(0.75);
      }
    }
  });

  it('adds a front row only in a deep room', () => {
    const front = (map: { width: number; height: number }) =>
      lampSpots(garage, map).filter((p) => p.z > map.height / 2);
    // Both garage maps are shallow enough to light from the back alone.
    expect(front(maps.shipped)).toEqual([]);
    expect(front(maps.draft)).toEqual([]);
    const deep = { width: 14, height: 13 };
    const spots = front(deep);
    expect(spots.length).toBeGreaterThan(0);
    for (const p of spots) {
      expect(p.z).toBeCloseTo(deep.height - 1.5 - 0.55);
      expect(p.y).toBeCloseTo(1.7);
    }
  });

  it('never hangs a lamp over the open middle of the floor', () => {
    for (const map of Object.values(maps)) {
      for (const p of lampSpots(garage, map)) {
        const x = Math.round(p.x);
        const y = Math.round(p.z);
        // Over a tile inside the room...
        const tile = getTile(map, x, y);
        expect(tile).not.toBeNull();
        expect(tile).not.toBe('wall');
        expect(tile).not.toBe('void');
        // ...in the row next to the back or front wall.
        const byWall = [y - 1, y + 1].some((ny) => {
          const next = getTile(map, x, ny);
          return next !== null && isSolid(next) && (ny === 0 || ny === map.height - 1);
        });
        expect(byWall).toBe(true);
      }
    }
  });

  it('spreads the lamps along the wall without bunching', () => {
    for (const map of Object.values(maps)) {
      const back = lampSpots(garage, map)
        .filter((p) => p.z < map.height / 2)
        .map((p) => p.x);
      for (let i = 1; i < back.length; i++) {
        expect((back[i] ?? 0) - (back[i - 1] ?? 0)).toBeGreaterThan(2.5);
      }
    }
  });

  it('hangs the open-plan and scale-up lamps along a back wall, on both maps each', () => {
    const levels = {
      'open-plan': [OPEN_PLAN.map, parseDraftMap(openPlanDraft)],
      'scale-up': [DOWN_THE_HALL.map, parseDraftMap(scaleUpDraft)],
    };
    for (const [scene, pair] of Object.entries(levels)) {
      for (const map of pair) {
        const spots = lampSpots(atmosphereFor(scene), map);
        expect(spots.length).toBeGreaterThanOrEqual(2);
        for (const p of spots) {
          const x = Math.round(p.x);
          const y = Math.round(p.z);
          const tile = getTile(map, x, y);
          expect(tile).not.toBeNull();
          expect(tile).not.toBe('wall');
          expect(tile).not.toBe('void');
          // A wall (or a station on the wall line) right behind it, in the top third.
          const behind = getTile(map, x, y - 1);
          expect(behind === null || isSolid(behind)).toBe(true);
          expect(y).toBeLessThan(map.height * 0.35);
        }
      }
    }
  });

  it('hangs the loft pendants along the back wall on both seed-round maps', () => {
    for (const map of [SEED_ROUND.map, parseDraftMap(seedRoundDraft)]) {
      const spots = lampSpots(atmosphereFor('seed-round'), map);
      expect(spots.length).toBeGreaterThanOrEqual(3);
      for (const p of spots) {
        const x = Math.round(p.x);
        const y = Math.round(p.z);
        expect(y).toBe(1);
        const tile = getTile(map, x, y);
        expect(tile).not.toBeNull();
        expect(tile).not.toBe('wall');
        expect(tile).not.toBe('void');
        expect(p.y).toBeCloseTo(2);
      }
    }
  });

  it('gives the second unit off the hallway its own row', () => {
    const map = parseDraftMap(scaleUpDraft);
    const spots = lampSpots(atmosphereFor('scale-up'), map);
    // The right unit's back wall is a row lower than the left one's.
    const right = spots.filter((p) => p.x > map.width / 2);
    const left = spots.filter((p) => p.x < map.width / 2);
    expect(right.length).toBeGreaterThan(0);
    expect(left.length).toBeGreaterThan(0);
    for (const p of right) expect(p.z).toBeCloseTo(1.5 + 0.55);
    for (const p of left) expect(p.z).toBeCloseTo(0.5 + 0.55);
  });

  it('still places lamps from a size alone', () => {
    const spots = lampSpots(garage, DRAFT);
    expect(spots.length).toBeGreaterThan(0);
    for (const p of spots) {
      expect(p.x).toBeGreaterThan(0.5);
      expect(p.x).toBeLessThan(DRAFT.width - 1.5);
    }
  });
});

describe('fogRange', () => {
  const viewport = { width: 1440, height: 810 };
  const insets = { top: 100, right: 20, bottom: 80, left: 20 };

  it('has no fog without one', () => {
    const map = SHIPPED;
    const box = { min: { x: -0.5, y: -0.45, z: -0.5 }, max: { x: 13.5, y: 1.4, z: 9.5 } };
    expect(fogRange(DEFAULT_ATMOSPHERE, map, fitCamera3d(box, viewport, insets))).toBeNull();
  });

  it('starts behind the whole floor on both garage maps', () => {
    for (const map of [SHIPPED, DRAFT]) {
      const box = {
        min: { x: -0.5, y: -0.45, z: -0.5 },
        max: { x: map.width - 0.5, y: 1.4, z: map.height - 0.5 },
      };
      const pose = fitCamera3d(box, viewport, insets);
      const range = fogRange(atmosphereFor('garage'), map, pose);
      expect(range).not.toBeNull();
      if (!range) continue;
      const backCorner = projectPoint(pose, gridToWorld(-0.5, -0.5)).depth;
      expect(range.near).toBeGreaterThan(backCorner);
      expect(range.far).toBeGreaterThan(range.near);
    }
  });
});

describe('moteSeeds', () => {
  it('has none without motes', () => {
    expect(moteSeeds(DEFAULT_ATMOSPHERE, SHIPPED)).toEqual([]);
  });

  it('hangs the same motes inside the room every time', () => {
    for (const map of [SHIPPED, DRAFT]) {
      const seeds = moteSeeds(atmosphereFor('garage'), map);
      expect(seeds.length).toBeGreaterThan(10);
      expect(moteSeeds(atmosphereFor('garage'), map)).toEqual(seeds);
      for (const { at, phase } of seeds) {
        expect(at.x).toBeGreaterThanOrEqual(0.5);
        expect(at.x).toBeLessThanOrEqual(map.width - 1.5);
        expect(at.z).toBeGreaterThanOrEqual(0.5);
        expect(at.z).toBeLessThanOrEqual(map.height - 1.5);
        expect(phase).toBeGreaterThanOrEqual(0);
        expect(phase).toBeLessThan(1);
      }
    }
  });
});

describe('cssRgba', () => {
  it('splits a hex color', () => {
    expect(cssRgba(0x102030, 0.5)).toBe('rgba(16, 32, 48, 0.5)');
  });
});

describe('the summer afternoon (synergy)', () => {
  const a = atmosphereFor('synergy');
  const morning = atmosphereFor('back-to-back');
  const map = SYNERGY.map;
  const rgb = (c: number) => [(c >> 16) & 255, (c >> 8) & 255, c & 255] as const;
  const warmth = (c: number) => rgb(c)[0] - rgb(c)[2];

  it('gives synergy its own light, not 4-1s', () => {
    expect(atmosphereFor(LEVEL_LOOKS[SYNERGY.id]?.scene)).toBe(ATMOSPHERES.synergy);
    for (const [id, other] of Object.entries(ATMOSPHERES))
      if (id !== 'synergy') expect(other, id).not.toBe(a);
  });

  it('keys it lower and warmer than the morning, from the front right, about 40° up', () => {
    const { position: s, target: t } = sunPlacement(a, map);
    const flat = Math.hypot(s.x - t.x, s.z - t.z);
    const elevation = Math.atan2(s.y - t.y, flat) * (180 / Math.PI);
    expect(elevation).toBeGreaterThan(38);
    expect(elevation).toBeLessThan(42);
    expect(elevation).toBeLessThan(
      (Math.atan2(
        sunPlacement(morning, map).position.y - t.y,
        Math.hypot(
          sunPlacement(morning, map).position.x - t.x,
          sunPlacement(morning, map).position.z - t.z,
        ),
      ) *
        180) /
        Math.PI,
    );
    // From the west (right) and toward the camera: shadows fall back and left,
    // so the hall's back wall line throws its shadow onto the corridor, not the back row.
    expect(s.x).toBeGreaterThan(t.x);
    expect(s.z).toBeGreaterThan(t.z);
    // A full-height wall's shadow reaches at most a tile and a half sideways.
    const sideways = (WALL_HEIGHT / Math.tan((elevation * Math.PI) / 180)) * ((s.x - t.x) / flat);
    expect(sideways).toBeLessThan(1.5);
    // Late gold: warmer than the morning's pale straw, never orange.
    expect(warmth(a.sun.color)).toBeGreaterThan(warmth(morning.sun.color));
    const [r, g, b] = rgb(a.sun.color);
    expect(b).toBeGreaterThan(140);
    expect(g).toBeGreaterThan(200);
    expect(r - b).toBeLessThan(110);
  });

  it('keeps the shadows cool, the sky warmer than the bleached morning, the city haze pushed back', () => {
    const [fr, , fb] = rgb(a.fill.color);
    expect(fb).toBeGreaterThan(fr);
    expect(a.fill.intensity).toBeLessThan(a.sky.intensity);
    // A near-neutral bounce: shaded walnut and grey faces stay out of the warm cast.
    expect(Math.max(...rgb(a.sky.ground)) - Math.min(...rgb(a.sky.ground))).toBeLessThanOrEqual(16);
    expect(warmth(a.backdrop?.inner ?? 0)).toBeGreaterThan(warmth(morning.backdrop?.inner ?? 0));
    expect(Math.min(...rgb(a.backdrop?.inner ?? 0))).toBeGreaterThan(200);
    // Golden haze, never brown, and later than the morning's.
    expect(warmth(a.fog?.color ?? 0)).toBeGreaterThan(warmth(morning.fog?.color ?? 0));
    expect(Math.min(...rgb(a.fog?.color ?? 0))).toBeGreaterThanOrEqual(180);
    expect(a.fog?.start).toBeGreaterThan(morning.fog?.start ?? 0);
    expect(a.vignette?.opacity).toBeCloseTo(0.35);
    expect(a.vignette?.inner).toBeCloseTo(0.7);
    // A gentler grade than the morning's: richer, nowhere near crushed.
    expect(a.vignette?.saturate).toBeGreaterThan(1);
    expect(a.vignette?.saturate).toBeLessThanOrEqual(morning.vignette?.saturate ?? 0);
    expect(a.vignette?.contrast).toBeLessThanOrEqual(morning.vignette?.contrast ?? 0);
    expect(a.lowSky).toBeGreaterThan(a.sky.intensity);
  });

  it('hangs pendants along the back of the dev and ops sides and one at the back of the boardroom, none in the corridor', () => {
    const spots = lampSpots(a, map);
    const meeting = new Set(map.meetingTiles.map((t) => `${t.x},${t.y}`));
    const rooms = meetingRooms(map);
    expect(rooms).toHaveLength(1);
    const room = rooms[0];
    if (!room) return;
    const inRoom = spots.filter((p) => meeting.has(`${Math.round(p.x)},${Math.round(p.z)}`));
    expect(inRoom).toHaveLength(1);
    expect(inRoom[0]?.x).toBeCloseTo((room.x0 + room.x1) / 2);
    const sides = spots.filter((p) => !meeting.has(`${Math.round(p.x)},${Math.round(p.z)}`));
    expect(sides.filter((p) => p.x < room.x0)).toHaveLength(2);
    expect(sides.filter((p) => p.x > room.x1)).toHaveLength(2);
    for (const p of spots) {
      const x = Math.round(p.x);
      const z = Math.round(p.z);
      expect(getTile(map, x, z), `${p.x},${p.z}`).toBe('floor');
      // Under the hall's back wall line (row 3), never in the corridor behind it or toward the front.
      expect(z).toBe(a.lamps?.fromRow);
    }
    // The sides' right under the wall (the boardroom's back has a doorway).
    for (const p of sides)
      expect(isSolid(getTile(map, Math.round(p.x), Math.round(p.z) - 1) ?? 'void')).toBe(true);
    // Without `fromRow`, the same rows run along the corridor instead.
    if (!a.lamps) return;
    const corridor = lampSpots({ ...a, lamps: { ...a.lamps, fromRow: undefined } }, map);
    expect(corridor.some((p) => Math.round(p.z) === 1)).toBe(true);
  });

  it('lights the ops stations turned away from the sun, and nothing floats in the air', () => {
    const spots = stationFillSpots(a, map);
    expect(spots.length).toBeGreaterThanOrEqual(2);
    for (const p of spots) {
      expect(p.x).toBeGreaterThan(map.width / 2);
      expect(getTile(map, Math.round(p.x), Math.round(p.z))).toBe('floor');
    }
    expect(a.motes).toBeUndefined();
    expect(a.snow).toBeUndefined();
    expect(a.petals).toBeUndefined();
  });

  it('lays a soft grey lavender rug on the boardroom, weaker than the morning’s, brighter when invited', () => {
    // The good carpet is deep charcoal under a warm sun: a greyer, lighter violet still reads
    // there, but keeps the carpet less saturated than the keyboards and test benches.
    const [r, g, b] = rgb(a.rug?.color ?? 0);
    expect(b).toBeGreaterThan(Math.max(r, g) + 25);
    expect(Math.min(r, g, b)).toBeGreaterThan(140);
    // HSV saturation of the tint itself: well under the morning's violet.
    const sat = (c: number) => 1 - Math.min(...rgb(c)) / Math.max(...rgb(c));
    expect(sat(a.rug?.color ?? 0)).toBeLessThan(0.25);
    expect(sat(a.rug?.color ?? 0)).toBeLessThan(sat(morning.rug?.color ?? 0));
    expect(a.rug?.opacity).toBeGreaterThanOrEqual(0.25);
    expect(a.rug?.opacity).toBeLessThan(morning.rug?.opacity ?? 0);
    expect(a.rug?.invited).toBeGreaterThan((a.rug?.opacity ?? 1) + 0.15);
    expect(a.rug?.perRoom).toBeUndefined();
    expect(poolPlacements(a, map)).toHaveLength(1);
  });

  it('lights the executive reception behind the back glass cool, never over the room', () => {
    const spots = accentSpots(a, map, []);
    expect(spots.length).toBeGreaterThanOrEqual(1);
    for (const { at, accent } of spots) {
      expect(accent.anchor).toBe('back');
      // Behind the back wall's outer face, across the middle of the floor.
      expect(at.z).toBeLessThan(-0.5);
      expect(at.x).toBeGreaterThan(2);
      expect(at.x).toBeLessThan(map.width - 3);
      const [cr, , cb] = rgb(accent.color);
      expect(cb).toBeGreaterThan(cr + 40);
    }
  });

  it('lifts the reception with three downlights and a cool glow under the order cards, stronger on low', () => {
    const spots = accentSpots(a, map, []);
    // Over each end of the desk and over the suits by the gates, left to right.
    expect(spots).toHaveLength(3);
    const xs = spots.map((s) => s.at.x);
    expect([...xs].sort((p, q) => p - q)).toEqual(xs);
    const cool = (c: number) => rgb(c)[2] > rgb(c)[0] && Math.min(...rgb(c)) > 200;
    const top = a.vignette?.glows?.at(-1);
    expect(top && cool(top.color)).toBe(true);
    expect(top?.y).toBeLessThan(0.15);
    expect(top?.opacity).toBeLessThanOrEqual(0.25);
    // On low the downlights are off: the glow alone, a little stronger, stands in for them.
    const low = a.vignette?.lowGlows ?? [];
    expect(low).toHaveLength(1);
    for (const g of low) {
      expect(cool(g.color)).toBe(true);
      expect(g.y).toBeLessThan(0.15);
      expect(g.opacity + (top?.opacity ?? 0)).toBeLessThanOrEqual(0.55);
    }
    for (const [id, other] of Object.entries(ATMOSPHERES))
      if (id !== 'synergy' && id !== 'the-reorg')
        expect(other.vignette?.lowGlows, id).toBeUndefined();
  });
});

describe('summer, all day (the-reorg)', () => {
  const a = atmosphereFor('the-reorg');
  const afternoon = atmosphereFor('synergy');
  const map = THE_REORG.map;
  const reorgs = THE_REORG.reorgs ?? [];
  const rgb = (c: number) => [(c >> 16) & 255, (c >> 8) & 255, c & 255] as const;
  const warmth = (c: number) => rgb(c)[0] - rgb(c)[2];
  /** Every layout of the map: Silos, Open Plan, Matrix. */
  const layouts = (map.phases ?? []).map((p) => ({ ...map, tiles: p.tiles }));
  const sunAt = (light: ReturnType<typeof dayLight>) => {
    const { position: s, target: t } = sunPlacement(
      { ...a, sun: { ...a.sun, from: light.sun.from } },
      map,
    );
    const flat = Math.hypot(s.x - t.x, s.z - t.z);
    return { s, t, elevation: Math.atan2(s.y - t.y, flat) * (180 / Math.PI) };
  };
  const still = (phase: number) => dayLight(a, { from: phase, to: phase, t: 0 });
  const round = (tick: number, reorgPhase: number, nextReorg: number) => ({
    tick,
    reorgPhase,
    nextReorg,
    settings: { reorgs },
  });

  it('gives the-reorg its own light, not 4-2s', () => {
    expect(atmosphereFor(LEVEL_LOOKS[THE_REORG.id]?.scene)).toBe(ATMOSPHERES['the-reorg']);
    for (const [id, other] of Object.entries(ATMOSPHERES))
      if (id !== 'the-reorg') expect(other, id).not.toBe(a);
    // Only this level's day passes, 5-4's night and 5-2's sunset: every other preset keeps its own sun.
    for (const [id, other] of Object.entries(ATMOSPHERES)) {
      if (['the-reorg', 'hackathon', 'design-sprint'].includes(id)) continue;
      expect(other.day, id).toBeUndefined();
      const light = dayLight(other, { from: 1, to: 2, t: 0.5 });
      expect(light.sun.color, id).toBe(other.sun.color);
      expect(light.sun.from, id).toEqual(other.sun.from);
      expect(light.fill, id).toEqual(other.fill);
      expect(light.sky, id).toBe(other.sky.intensity);
    }
    expect(layouts).toHaveLength(3);
  });

  it('starts the day on the preset’s own sun and fill', () => {
    const morning = still(1);
    expect(morning.sun.color).toBe(a.sun.color);
    expect(morning.sun.intensity).toBe(a.sun.intensity);
    expect(morning.sun.from).toEqual(a.sun.from);
    expect(morning.fill).toEqual(a.fill);
  });

  it('passes the day: morning from the front left, noon high, after lunch from the front right and warmer', () => {
    const [m, n, l] = [1, 2, 3].map((p) => sunAt(still(p)));
    if (!m || !n || !l) return;
    // Silos, morning: about 40° up, from the left and in front.
    expect(m.elevation).toBeGreaterThan(38);
    expect(m.elevation).toBeLessThan(42);
    expect(m.s.x).toBeLessThan(m.t.x);
    expect(m.s.z).toBeGreaterThan(m.t.z);
    // Open Plan, noon: about 60° up, short shadows.
    expect(n.elevation).toBeGreaterThan(58);
    expect(n.elevation).toBeLessThan(62);
    expect(n.s.z).toBeGreaterThan(n.t.z);
    // Matrix, after lunch: about 40° up from the right and in front.
    expect(l.elevation).toBeGreaterThan(38);
    expect(l.elevation).toBeLessThan(42);
    expect(l.s.x).toBeGreaterThan(l.t.x);
    expect(l.s.z).toBeGreaterThan(l.t.z);
    // A full-height wall's shadow reaches at most a tile and a half sideways at any time.
    for (const { s, t, elevation } of [m, n, l]) {
      const flat = Math.hypot(s.x - t.x, s.z - t.z);
      const sideways = Math.abs(
        (WALL_HEIGHT / Math.tan((elevation * Math.PI) / 180)) * ((s.x - t.x) / flat),
      );
      expect(sideways).toBeLessThan(1.5);
    }
    // Warm white, white, then warmer; never orange. Noon is high, not hot: no stronger than the morning.
    const [cm, cn, cl] = [1, 2, 3].map((p) => still(p).sun.color) as [number, number, number];
    expect(warmth(cn)).toBeLessThan(warmth(cm));
    expect(warmth(cl)).toBeGreaterThan(warmth(cm));
    expect(Math.min(...rgb(cn))).toBeGreaterThan(235);
    // After lunch a touch warmer than 4-2's late gold (so it reads on the floor), never orange.
    expect(warmth(cl)).toBeLessThanOrEqual(warmth(afternoon.sun.color) + 12);
    expect(Math.min(...rgb(cl))).toBeGreaterThan(140);
    expect(still(2).sun.intensity).toBeLessThan(still(1).sun.intensity);
    expect(still(2).fill.intensity).toBeLessThan(still(1).fill.intensity);
    // And a shade less sky at noon; the morning and after lunch keep the preset's.
    expect(still(1).sky).toBe(a.sky.intensity);
    expect(still(2).sky).toBeLessThan(a.sky.intensity);
    expect(still(3).sky).toBe(a.sky.intensity);
    expect(dayLight(a, { from: 1, to: 2, t: 0.5 }).sky).toBeCloseTo(
      (a.sky.intensity + still(2).sky) / 2,
    );
  });

  it('keeps the fill only slightly cool all day, so shaded yellow fronts never go olive', () => {
    for (const phase of [1, 2, 3]) {
      const [r, g, b] = rgb(still(phase).fill.color);
      expect(b, `${phase}`).toBeGreaterThan(r);
      expect(b - r, `${phase}`).toBeLessThan(60);
      expect(g, `${phase}`).toBeGreaterThan(r);
      expect(still(phase).fill.intensity).toBeLessThan(a.sky.intensity);
    }
  });

  it('turns the day over each reorg’s warning, from the tick, and is there on the switch', () => {
    const [first, second] = reorgs;
    if (!first || !second) throw new Error('the reorg has two reorgs');
    // Well before the warning: the layout's own light.
    expect(dayClock(round(first.atTick - 10 * 60, 1, 0))).toEqual({ from: 1, to: 1, t: 0 });
    // The warning's first tick: not moved yet.
    expect(dayClock(round(first.atTick - 3 * 60, 1, 0)).t).toBe(0);
    // Halfway through the warning (the shifting shot): halfway there, toward Open Plan.
    const mid = dayClock(round(first.atTick - 90, 1, 0));
    expect(mid).toEqual({ from: 1, to: 2, t: 0.5 });
    // The tick before the switch: nearly there; on the switch the layout is Open Plan.
    expect(dayClock(round(first.atTick - 1, 1, 0)).t).toBeGreaterThan(0.99);
    expect(dayClock(round(first.atTick, 2, 1))).toEqual({ from: 2, to: 2, t: 0 });
    // The same at every later moment too, and never backwards in between.
    let last = 0;
    for (let tick = second.atTick - 3 * 60 + 1; tick < second.atTick; tick++) {
      const { from, to, t } = dayClock(round(tick, 2, 1));
      expect([from, to]).toEqual([2, 3]);
      expect(t).toBeGreaterThanOrEqual(last);
      last = t;
    }
    // After the last reorg the afternoon stays.
    expect(dayClock(round(170 * 60, 3, 2))).toEqual({ from: 3, to: 3, t: 0 });
    // No reorgs at all: the map's own.
    expect(dayClock({ tick: 100, reorgPhase: 1, nextReorg: 0, settings: {} }).t).toBe(0);
  });

  it('blends the sun and fill smoothly between two phases, back to the morning too', () => {
    const half = dayLight(a, { from: 1, to: 2, t: 0.5 });
    const m = still(1);
    const n = still(2);
    expect(half.sun.intensity).toBeCloseTo((m.sun.intensity + n.sun.intensity) / 2);
    expect(half.sun.from.x).toBeCloseTo((m.sun.from.x + n.sun.from.x) / 2);
    expect(half.sun.color).toBe(mixColor(m.sun.color, n.sun.color, 0.5));
    expect(dayLight(a, { from: 3, to: 1, t: 1 })).toEqual(m);
    // A phase past the end keeps the last.
    expect(dayLight(a, { from: 4, to: 4, t: 0 })).toEqual(still(3));
    expect(mixColor(0x000000, 0xff8040, 0.5)).toBe(0x804020);
    expect(mixColor(0x123456, 0xabcdef, 0)).toBe(0x123456);
    expect(mixColor(0x123456, 0xabcdef, 1)).toBe(0xabcdef);
  });

  it('hangs the pendants along the back of the floor, the same in every layout, never near the boardroom', () => {
    const spots = lampSpots(a, map);
    expect(spots.length).toBeGreaterThanOrEqual(4);
    const rooms = meetingRooms(map);
    expect(rooms).toHaveLength(1);
    const room = rooms[0];
    if (!room) return;
    for (const layout of layouts) expect(lampSpots(a, layout)).toEqual(spots);
    for (const p of spots) {
      const x = Math.round(p.x);
      const z = Math.round(p.z);
      // Under the back wall, on the work floor's first row (moving tiles as floor).
      expect(isSolid(getTile(map, x, z - 1) ?? 'void'), `${p.x},${p.z}`).toBe(true);
      expect(z).toBeLessThan(map.height / 2);
      // Clear of the boardroom's columns by a tile either side.
      expect(p.x < room.x0 - 1.5 || p.x > room.x1 + 1.5, `${p.x}`).toBe(true);
    }
    expect(spots.filter((p) => p.x < room.x0)).toHaveLength(
      spots.filter((p) => p.x > room.x1).length,
    );
  });

  it('lights the shipping lobby cool and clean from brackets either side of the goods lift', () => {
    const spots = accentSpots(a, map, []);
    expect(spots).toHaveLength(2);
    const ship = map.tiles.flatMap((t, i) => (t === 'ship' ? [i % map.width] : []));
    const mid = ship.reduce((p, q) => p + q, 0) / ship.length;
    for (const { at, accent } of spots) {
      expect(accent.anchor).toBe('ship');
      expect(getTile(map, Math.round(at.x), Math.round(at.z))).toBe('floor');
      // In the lobby, in front of the floor's front wall.
      expect(at.z).toBeGreaterThan(map.height - 4);
      const [r, , b] = rgb(accent.color);
      expect(b).toBeGreaterThan(r + 20);
    }
    const offsets = spots.map((s) => s.at.x - mid).sort((p, q) => p - q);
    expect(offsets[0]).toBeCloseTo(-4.7);
    expect(offsets[1]).toBeCloseTo(4.7);
    // On low the brackets are off: a little cool light over the lobby instead.
    expect(a.vignette?.lowGlows?.length).toBe(1);
  });

  it('keeps the grade gentle, the haze late and the boardroom rug calm', () => {
    expect(a.vignette?.opacity).toBeCloseTo(0.35);
    expect(a.vignette?.inner).toBeCloseTo(0.7);
    expect(a.vignette?.saturate).toBeLessThanOrEqual(afternoon.vignette?.saturate ?? 0);
    expect(a.vignette?.contrast).toBeLessThanOrEqual(afternoon.vignette?.contrast ?? 0);
    expect(a.fog?.start).toBeGreaterThanOrEqual(afternoon.fog?.start ?? 0);
    expect(Math.min(...rgb(a.fog?.color ?? 0))).toBeGreaterThanOrEqual(190);
    expect(a.rug).toEqual(afternoon.rug);
    expect(poolPlacements(a, map)).toHaveLength(1);
    expect(a.motes).toBeUndefined();
    expect(a.lowSky).toBeGreaterThan(a.sky.intensity);
    // The test benches on the side walls get a little light, one or the other always turned from the sun.
    const fills = stationFillSpots(a, map);
    expect(fills).toHaveLength(2);
    for (const p of fills) expect(getTile(map, Math.round(p.x), Math.round(p.z))).toBe('floor');
  });
});

describe('the autumn morning (the-atrium)', () => {
  const a = atmosphereFor('the-atrium');
  const map = THE_ATRIUM.map;
  const rgb = (c: number) => [(c >> 16) & 255, (c >> 8) & 255, c & 255] as const;
  /** Whether a tile is one anyone stands on: inside the map, not a drop or the outside. */
  const walked = (x: number, z: number) => {
    const tile = getTile(map, Math.round(x), Math.round(z));
    return tile !== null && tile !== 'gap' && tile !== 'void';
  };

  it('gives the-atrium its own light', () => {
    expect(atmosphereFor(LEVEL_LOOKS[THE_ATRIUM.id]?.scene)).toBe(ATMOSPHERES['the-atrium']);
    for (const [id, other] of Object.entries(ATMOSPHERES))
      if (id !== 'the-atrium') expect(other, id).not.toBe(a);
  });

  it('keys it warm white-gold from the front right (the east), about 43° up, so shadows run long to the back left', () => {
    const { position: s, target: t } = sunPlacement(a, map);
    const elevation = Math.atan2(s.y - t.y, Math.hypot(s.x - t.x, s.z - t.z)) * (180 / Math.PI);
    expect(elevation).toBeGreaterThan(40);
    expect(elevation).toBeLessThan(45);
    // Right of the map and in front of it.
    expect(s.x - t.x).toBeGreaterThan(0);
    expect(s.z - t.z).toBeGreaterThan(0);
    const [r, g, b] = rgb(a.sun.color);
    expect(r).toBe(255);
    expect(r - b).toBeGreaterThan(40);
    expect(r - b).toBeLessThan(90);
    expect(g).toBeGreaterThan(210);
  });

  it('keeps the fill and sky only a touch blue, the haze and backdrop a clear pale blue', () => {
    for (const c of [a.fill.color, a.sky.sky]) {
      const [r, g, b] = rgb(c);
      expect(b).toBeGreaterThan(r);
      expect(b - r).toBeLessThan(40);
      expect(Math.min(r, g, b)).toBeGreaterThan(190);
    }
    for (const c of [a.fog?.color ?? 0, a.backdrop?.inner ?? 0]) {
      const [r, g, b] = rgb(c);
      expect(b).toBeGreaterThan(r);
      expect(Math.min(r, g, b)).toBeGreaterThan(200);
    }
    expect(a.vignette?.opacity).toBeCloseTo(0.35);
    expect(a.vignette?.inner).toBeCloseTo(0.7);
    expect(a.lowSky).toBeGreaterThan(a.sky.intensity);
  });

  it('lights the east wing’s test benches and pipelines, turned away from the sun, from the floor in front', () => {
    const fills = stationFillSpots(a, map);
    expect(fills.length).toBeGreaterThan(0);
    for (const p of fills) expect(getTile(map, Math.round(p.x), Math.round(p.z))).toBe('floor');
  });

  it('finds the atrium from the gaps', () => {
    expect(gapBounds(map)).toEqual({ x0: 8.5, x1: 12.5, z0: 0.5, z1: 9.5 });
    expect(gapBounds(GARAGE.map)).toBeNull();
  });

  it('slants the sunbeams down into the atrium from the back right, landing on the lobby floor in it', () => {
    const beams = beamSpots(a, map);
    const bounds = gapBounds(map);
    expect(beams.length).toBeGreaterThanOrEqual(3);
    expect(beamSpots(a, map)).toEqual(beams);
    for (const { foot, top } of beams) {
      expect(foot.y).toBe(a.beams?.bottom);
      expect(foot.x).toBeGreaterThan(bounds?.x0 ?? 0);
      expect(foot.x).toBeLessThan(bounds?.x1 ?? 0);
      // Under the gaps, or in the atrium's open back end behind them.
      expect(foot.z).toBeGreaterThan((bounds?.z0 ?? 0) - 3);
      expect(foot.z).toBeLessThan(bounds?.z1 ?? 0);
      // Up toward the light: right and back.
      expect(top.y).toBeGreaterThan(foot.y + 1);
      expect(top.x).toBeGreaterThan(foot.x);
      expect(top.z).toBeLessThan(foot.z);
    }
    // The ones at the back rise out of the open end of the atrium, but no higher than a little over
    // the floor, so their tops stay in the atrium on screen and never wash the lawn behind it.
    expect(beams.some((b) => b.top.y > 0)).toBe(true);
    const back = atriumPlan(map)?.back ?? 0;
    for (const { top, width } of beams) {
      expect(top.y).toBeLessThan(1.001);
      // The top stays inside the atrium: in its span, in front of its back end.
      expect(top.x + width / 2).toBeLessThanOrEqual((bounds?.x1 ?? 0) + 1e-6);
      expect(top.z).toBeGreaterThanOrEqual(back - 1e-6);
    }
    // None lands in the gaps between the bridges: the lobby there stays in the shade.
    for (const { foot } of beams) expect(foot.z).toBeLessThan((bounds?.z0 ?? 0) + 0.5);
  });

  it('sinks the lobby a storey down into a cool shade deepening toward its floor, deepest in the open back end', () => {
    const plan = atriumPlan(map);
    const sheets = dropSheets(a, map);
    const whole = sheets.filter((s) => s.z1 === plan?.front);
    const end = sheets.filter((s) => s.z1 !== plan?.front);
    expect(whole.length).toBe(a.drop?.layers);
    expect(end.length).toBeGreaterThan(0);
    const [r, g, b] = rgb(a.drop?.color ?? 0);
    expect(b).toBeGreaterThan(r);
    expect(Math.max(r, g, b)).toBeLessThan(100);
    // Under the floor the sheets take the lobby down by about a third; the sunlit back end further.
    const through = (n: number) => (1 - (a.drop?.opacity ?? 0)) ** n;
    expect(through(whole.length)).toBeLessThan(0.7);
    expect(through(sheets.length)).toBeLessThan(0.6);
    for (const s of sheets) {
      expect(s.y).toBeLessThan(0);
      expect(s.y).toBeGreaterThan(plan?.floorY ?? 0);
      expect(s.z0).toBe(plan?.back);
    }
    // The back end's sheets stop at the map's back edge, behind every gap.
    for (const s of end) expect(s.z1).toBe(-0.5);
    for (let k = 1; k < whole.length; k++)
      expect(whole[k]?.y ?? 0).toBeLessThan(whole[k - 1]?.y ?? 0);
    // Without an atrium, none.
    expect(dropSheets(a, GARAGE.map)).toEqual([]);
  });

  it('never runs a beam over, or in front of, anyone on the play floor', () => {
    const behind = 1 / Math.tan((50 * Math.PI) / 180);
    for (const { foot, top, width } of beamSpots(a, map))
      for (let k = 0; k <= 200; k++) {
        const t = k / 200;
        const y = foot.y + (top.y - foot.y) * t;
        if (y <= 0.0201) continue;
        const x = foot.x + (top.x - foot.x) * t;
        const z = foot.z + (top.z - foot.z) * t;
        // The point and everything it hides on screen, out to a body's reach and the beam's half-width.
        for (let zz = z - y * behind - 0.3; zz <= z + 0.3; zz += 0.05)
          for (const xx of [x - width / 2 - 0.3, x, x + width / 2 + 0.3])
            expect(walked(xx, zz), `${xx.toFixed(2)}, ${zz.toFixed(2)} at ${y.toFixed(2)}`).toBe(
              false,
            );
      }
  });

  it('hangs the same dust in the beams every time, under the floor unless over the open end', () => {
    const motes = beamMoteSeeds(a, map);
    expect(motes.length).toBe((a.beams?.motes?.perShaft ?? 0) * beamSpots(a, map).length);
    expect(beamMoteSeeds(a, map)).toEqual(motes);
    for (const { at } of motes) {
      expect(at.y).toBeGreaterThan(a.beams?.bottom ?? 0);
      if (walked(at.x, at.z)) expect(at.y).toBeLessThan(-0.1);
    }
  });

  it('gives no other level beams, not even the one with an atrium of its own', () => {
    for (const [id, other] of Object.entries(ATMOSPHERES))
      if (id !== 'the-atrium') expect(other.beams, id).toBeUndefined();
    expect(beamSpots(DEFAULT_ATMOSPHERE, MONOREPO.map)).toEqual([]);
    expect(beamMoteSeeds(DEFAULT_ATMOSPHERE, MONOREPO.map)).toEqual([]);
    // Beams for a map without gaps: none.
    expect(beamSpots(a, GARAGE.map)).toEqual([]);
  });

  it('hangs warm museum spots over Mom’s wagon and the plan, down in the lobby, from the atrium’s plan', () => {
    const plan = atriumPlan(map);
    const spots = accentSpots(a, map, []);
    expect(spots.map((s) => s.accent.piece)).toEqual(['wagon', 'plan']);
    for (const { at, accent } of spots) {
      const piece = plan?.spots[accent.piece ?? 'wagon'];
      expect(accent.anchor).toBe('lobby');
      // Over its piece, under the play floor, near enough to pool on it.
      expect(Math.hypot(at.x - (piece?.x ?? 0), at.z - (piece?.z ?? 0))).toBeLessThan(0.6);
      expect(at.y).toBeLessThan(0);
      expect(at.y).toBeGreaterThan(plan?.floorY ?? 0);
      expect(accent.distance).toBeLessThan(3);
      const [r, , b] = rgb(accent.color);
      expect(r - b).toBeGreaterThan(80);
    }
    // Without an atrium, nowhere.
    expect(accentSpots(a, GARAGE.map, [])).toEqual([]);
  });

  it('drifts autumn leaves down beside the building in a few colors, never over it', () => {
    const seeds = petalSeeds(a, map);
    expect(seeds.length).toBeGreaterThan(20);
    for (const { at } of seeds) expect(at.x < -0.5 || at.x > map.width - 0.5).toBe(true);
    expect(a.petals?.colors?.length).toBeGreaterThanOrEqual(3);
    for (const c of a.petals?.colors ?? []) {
      const [r, , b] = rgb(c);
      expect(r - b).toBeGreaterThan(100);
    }
    for (const [id, other] of Object.entries(ATMOSPHERES))
      if (id !== 'the-atrium') expect(other.petals?.colors, id).toBeUndefined();
  });
});

describe('the film set (design-sprint)', () => {
  const a = atmosphereFor('design-sprint');
  const map = DESIGN_SPRINT.map;
  const rgb = (c: number) => [(c >> 16) & 255, (c >> 8) & 255, c & 255] as const;

  it('gives design-sprint its own light', () => {
    expect(atmosphereFor(LEVEL_LOOKS[DESIGN_SPRINT.id]?.scene)).toBe(ATMOSPHERES['design-sprint']);
    expect(a).not.toBe(DEFAULT_ATMOSPHERE);
  });

  it('keys it warm from the upper left, 40 to 44° up, with crisp shadows', () => {
    const { position: s, target: t } = sunPlacement(a, map);
    const elevation = Math.atan2(s.y - t.y, Math.hypot(s.x - t.x, s.z - t.z)) * (180 / Math.PI);
    expect(elevation).toBeGreaterThan(40);
    expect(elevation).toBeLessThan(44);
    expect(s.x).toBeLessThan(t.x);
    expect(s.z).toBeLessThan(t.z);
    const [r, , b] = rgb(a.sun.color);
    expect(r - b).toBeGreaterThan(30);
    expect(a.sun.softness).toBeLessThan(4);
  });

  it('keeps every wall inside the shadow camera', () => {
    const { position: s, target: t, reach } = sunPlacement(a, map);
    const d = Math.hypot(s.x - t.x, s.y - t.y, s.z - t.z);
    const n = { x: (s.x - t.x) / d, y: (s.y - t.y) / d, z: (s.z - t.z) / d };
    for (const x of [-0.5, map.width - 0.5])
      for (const z of [-0.5, map.height - 0.5])
        for (const y of [0, WALL_HEIGHT]) {
          const p = gridToWorld(x, z, y);
          const q = { x: p.x - t.x, y: p.y - t.y, z: p.z - t.z };
          const along = q.x * n.x + q.y * n.y + q.z * n.z;
          // In front of the camera's near plane (1), and within its half-size sideways.
          expect(d - along).toBeGreaterThan(1);
          expect(Math.hypot(q.x - along * n.x, q.y - along * n.y, q.z - along * n.z)).toBeLessThan(
            reach,
          );
        }
  });

  it('fills nearly neutral, with nothing in the air and no haze over the paper sky', () => {
    for (const c of [a.fill.color, a.sky.sky]) {
      const [r, , b] = rgb(c);
      expect(b).toBeGreaterThanOrEqual(r);
      expect(b - r).toBeLessThan(20);
    }
    for (const key of ['fog', 'motes', 'petals', 'beams', 'shafts'] as const)
      expect(a[key], key).toBeUndefined();
    expect(a.vignette?.opacity).toBeCloseTo(0.35);
    expect(a.vignette?.inner).toBeCloseTo(0.7);
  });

  it('lights it only with what low keeps too', () => {
    for (const key of ['lamps', 'accents', 'sides', 'stationFill'] as const)
      expect(a[key], key).toBeUndefined();
  });

  it('holds the afternoon past halfway, then sets by the round’s clock, with no reorg', () => {
    const state = createGame(DESIGN_SPRINT, 1, [1]);
    const at = (share: number) =>
      dayMoment(a.day, { ...state, tick: DESIGN_SPRINT.durationTicks * share });
    expect(at(0).t).toBe(0);
    expect(at(0.54).t).toBe(0);
    expect(at(0.7).t).toBeGreaterThan(0);
    expect(at(0.7).t).toBeLessThan(1);
    expect(at(0.91).t).toBe(1);
    expect(at(1).t).toBe(1);
    // The afternoon is the preset's own light.
    const noon = dayLight(a, at(0));
    expect(noon.sun).toEqual({
      color: a.sun.color,
      intensity: a.sun.intensity,
      from: a.sun.from,
    });
    expect(noon.fill).toEqual(a.fill);
    expect(noon.sky).toBe(a.sky.intensity);
    expect(noon.dusk).toBe(0);
    expect(dayLight(a, at(1)).dusk).toBe(1);
    // The sunset: orange, about 8° lower, a more violet fill.
    const dusk = dayLight(a, at(1));
    const up = (from: { x: number; y: number; height: number }) =>
      Math.atan2(from.height, Math.hypot(from.x, from.y)) * (180 / Math.PI);
    expect(up(noon.sun.from) - up(dusk.sun.from)).toBeCloseTo(8, 0);
    expect(dusk.sun.color).toBe(0xffa75e);
    const [r, g, b] = rgb(dusk.fill.color);
    expect(b).toBeGreaterThan(r);
    expect(r).toBeGreaterThan(g);
  });

  it('leaves the other levels’ days to their reorgs', () => {
    for (const [id, other] of Object.entries(ATMOSPHERES))
      if (other !== a) {
        expect(other.day?.byClock, id).toBeUndefined();
        expect(other.dusk, id).toBeUndefined();
      }
  });

  it('lays a warm pool on the nook and a clean one over the keyboard islands', () => {
    const pools = floodPlacements(a, map);
    const at = (part: string) => pools.find((p) => p.flood.part === part);
    expect(pools).toHaveLength(4);
    // The film lamp's own pool: warm, from the upper left, gone before the hall.
    const lamp = at('studio');
    expect(lamp?.position.x).toBeLessThan(lamp?.target.x ?? -99);
    expect(lamp?.position.z).toBeLessThan(lamp?.target.z ?? -99);
    expect((lamp?.target.x ?? 99) + (lamp?.flood.radius ?? 99)).toBeLessThan(
      sprintSpans(map)?.hall.left ?? 0,
    );
    // And one on the inbox, on every quality, over both its tiles.
    const inbox = at('inbox');
    for (let y = 0; y < map.height; y++)
      for (let x = 0; x < map.width; x++)
        if (getTile(map, x, y) === 'inbox')
          expect(Math.hypot(x - (inbox?.target.x ?? 99), y - (inbox?.target.z ?? 99))).toBeLessThan(
            inbox?.flood.radius ?? 0,
          );
    const nook = sprintSpans(map)?.nook;
    const sign = at('nook');
    expect(sign?.target.x).toBeCloseTo(((nook?.x0 ?? 0) + (nook?.x1 ?? 0)) / 2);
    expect(sign?.target.z).toBeCloseTo(((nook?.y0 ?? 0) + (nook?.y1 ?? 0)) / 2);
    const [r, , b] = rgb(sign?.flood.color ?? 0);
    expect(r - b).toBeGreaterThan(60);
    // Every keyboard stands in the islands' pool.
    const islands = at('islands');
    for (let y = 0; y < map.height; y++)
      for (let x = 0; x < map.width; x++)
        if (getTile(map, x, y) === 'keyboard')
          expect(
            Math.hypot(x - (islands?.target.x ?? 99), y - (islands?.target.z ?? 99)),
          ).toBeLessThan(islands?.flood.radius ?? 0);
    expect(floodPlacements(a, GARAGE.map)).toEqual([]);
  });
});

describe('the autumn dusk (monorepo)', () => {
  const a = atmosphereFor('monorepo');
  const map = MONOREPO.map;
  const rgb = (c: number) => [(c >> 16) & 255, (c >> 8) & 255, c & 255] as const;
  const spans = towerSpans(map);
  if (!spans) throw new Error('no towers');

  it('gives monorepo its own light', () => {
    expect(atmosphereFor(LEVEL_LOOKS[MONOREPO.id]?.scene)).toBe(ATMOSPHERES.monorepo);
    for (const [id, other] of Object.entries(ATMOSPHERES))
      if (id !== 'monorepo') expect(other, id).not.toBe(a);
  });

  it('keys it peach from the left, behind the front end, 38 to 44° up', () => {
    const { position: s, target: t } = sunPlacement(a, map);
    const elevation = Math.atan2(s.y - t.y, Math.hypot(s.x - t.x, s.z - t.z)) * (180 / Math.PI);
    expect(elevation).toBeGreaterThan(38);
    expect(elevation).toBeLessThan(44);
    expect(s.x - t.x).toBeLessThan(0);
    // More from the side than from the front, and never from behind the back row.
    expect(s.z - t.z).toBeGreaterThanOrEqual(0);
    expect(Math.abs(s.x - t.x)).toBeGreaterThan(2 * Math.abs(s.z - t.z));
    const [r, , b] = rgb(a.sun.color);
    expect(r - b).toBeGreaterThan(50);
  });

  it('sinks the campus into blue-violet haze, with the usual vignette and no leaves', () => {
    for (const c of [a.fog?.color ?? 0, a.backdrop?.outer ?? 0, a.fill.color, a.sky.sky]) {
      const [r, g, b] = rgb(c);
      expect(b).toBeGreaterThan(r);
      expect(b).toBeGreaterThan(g);
    }
    expect(a.vignette?.opacity).toBeCloseTo(0.35);
    expect(a.vignette?.inner).toBeCloseTo(0.7);
    expect(petalSeeds(a, map)).toEqual([]);
  });

  it('floods the front end warm and the back end cool, each from over its own tower', () => {
    const floods = floodPlacements(a, map);
    for (const { target, flood } of floods) {
      if (flood.part !== 'fe' && flood.part !== 'be') continue;
      expect(target.y).toBe(0);
      expect(tribeAt(spans, target.x)).toBe(flood.part);
      const [r, , b] = rgb(flood.color);
      if (flood.part === 'fe') expect(r).toBeGreaterThan(b);
      else expect(b).toBeGreaterThan(r);
    }
    for (const part of ['fe', 'be', 'yard', 'west', 'east', 'facade'])
      expect(
        floods.some((f) => f.flood.part === part),
        part,
      ).toBe(true);
  });

  it('hangs the yard’s, the campus’s and the facade’s floods under the play floor, so they never light the room', () => {
    const { yard } = spans;
    for (const { position: p, target: t, angle, flood } of floodPlacements(a, map)) {
      if (flood.part === 'fe' || flood.part === 'be') continue;
      expect(p.y).toBeLessThan(0);
      expect(p.y).toBeGreaterThan(TOWERS_GROUND_Y);
      expect(t.y).toBe(TOWERS_GROUND_Y);
      if (flood.part === 'west') expect(Math.max(p.x, t.x)).toBeLessThan(-0.5);
      if (flood.part === 'east') expect(Math.min(p.x, t.x)).toBeGreaterThan(map.width - 0.5);
      if (flood.part === 'facade') {
        // From in front of the facade, its highest ray still running down.
        expect(p.z).toBeGreaterThan(map.height);
        expect(angle).toBeLessThan(Math.atan2(p.y - t.y, p.z - t.z));
      }
      if (flood.part !== 'yard') continue;
      for (const x of [p.x, t.x]) {
        expect(x).toBeGreaterThan(yard.x0);
        expect(x).toBeLessThan(yard.x1);
      }
    }
  });

  it('pools violet in front of the merge station and just outside the gate', () => {
    const spots = accentSpots(a, map, []).filter(
      ({ accent }) => accent.anchor === 'merge' || accent.anchor === 'ship',
    );
    expect(spots.map((s) => s.accent.anchor)).toEqual(['merge', 'ship']);
    for (const { at, accent } of spots) {
      // The merge pool lies on the tile it is worked from; the gate's stays off the floor.
      const tile = getTile(map, Math.round(at.x), Math.round(at.z));
      if (accent.anchor === 'merge') expect(tile).toBe('floor');
      else expect(tile).not.toBe('floor');
      const [r, g, b] = rgb(accent.color);
      expect(b).toBeGreaterThan(r);
      expect(r).toBeGreaterThan(g);
    }
    expect(lampSpots(a, map)).toEqual([]);
    // No merge station, no light for one.
    expect(accentSpots(a, GARAGE.map, []).some((s) => s.accent.anchor === 'merge')).toBe(false);
  });

  it('floods no other level but the hackathon’s hall and the film set, and no map without a courtyard', () => {
    for (const [id, other] of Object.entries(ATMOSPHERES))
      if (!['monorepo', 'hackathon', 'design-sprint'].includes(id))
        expect(other.floods, id).toBeUndefined();
    expect(floodPlacements(DEFAULT_ATMOSPHERE, map)).toEqual([]);
    expect(floodPlacements(a, GARAGE.map)).toEqual([]);
  });
});

describe('a night round the fire (hackathon)', () => {
  const a = atmosphereFor('hackathon');
  const map = HACKATHON.map;
  const rgb = (c: number) => [(c >> 16) & 255, (c >> 8) & 255, c & 255] as const;
  const spans = hallSpans(map);
  if (!spans) throw new Error('no fire pit');
  const { pit } = spans;
  const still = (step: number) => dayLight(a, { from: step, to: step, t: 0 });

  it('gives hackathon its own light, and no other level a fire', () => {
    expect(atmosphereFor(LEVEL_LOOKS[HACKATHON.id]?.scene)).toBe(ATMOSPHERES.hackathon);
    for (const [id, other] of Object.entries(ATMOSPHERES)) {
      if (id === 'hackathon') continue;
      expect(other, id).not.toBe(a);
      expect(other.floods?.some((f) => f.fire ?? f.omni) ?? false, id).toBe(false);
      expect(other.day?.byStep, id).toBeUndefined();
    }
    expect(floodPlacements(a, MONOREPO.map).some((f) => f.flood.part === 'fort')).toBe(
      hallSpans(MONOREPO.map) !== null,
    );
    expect(floodPlacements(a, GARAGE.map)).toEqual([]);
  });

  it('burns in the middle of the pit, orange, low enough to light fronts and gone within eight tiles', () => {
    const fire = floodPlacements(a, map).find((f) => f.flood.part === 'fire');
    if (!fire?.flood.omni) throw new Error('no fire');
    expect(fire.position.x).toBeCloseTo((pit.x0 + pit.x1) / 2);
    expect(fire.position.z).toBeCloseTo((pit.y0 + pit.y1) / 2);
    expect(fire.position.y).toBeGreaterThan(WALL_HEIGHT);
    expect(fire.position.y).toBeLessThan(2.5);
    // Yellower than the fire's own orange, so brown boards under it read as that orange.
    const [r, g, b] = rgb(fire.flood.color);
    expect(r).toBe(255);
    expect(g).toBeGreaterThan(rgb(HALL.fire)[1]);
    expect(b).toBeLessThan(g / 2);
    expect(fire.flood.omni.reach).toBeGreaterThan(5);
    expect(fire.flood.omni.reach).toBeLessThanOrEqual(8);
    expect(fire.flood.fire?.outage).toBe(HALL.bluescreen);
    expect(fire.flood.fire?.flicker).toBeLessThanOrEqual(0.08);
  });

  it('lights the server room cold and bright, the fort dim and warm', () => {
    const at = (part: string) => {
      const found = floodPlacements(a, map).find((f) => f.flood.part === part);
      if (!found) throw new Error(`no ${part}`);
      return found;
    };
    const fort = at('fort');
    const server = at('server');
    expect(fort.target.x).toBeLessThan(spans.fortEdge);
    expect(fort.target.z).toBeLessThan(spans.fortFront);
    expect(server.target.x).toBeGreaterThan(spans.serverEdge);
    expect(server.target.z).toBeLessThan(spans.serverFront);
    for (const { target } of [fort, server])
      expect(getTile(map, Math.round(target.x), Math.round(target.z))).toBe('floor');
    expect(rgb(fort.flood.color)[0]).toBeGreaterThan(rgb(fort.flood.color)[2]);
    expect(rgb(server.flood.color)[2]).toBeGreaterThan(rgb(server.flood.color)[0]);
    expect(server.flood.intensity).toBeGreaterThan(fort.flood.intensity);
  });

  it('starts on the preset’s own moon, then only gets brighter and warmer, the fire paler', () => {
    const [evening, first, sunrise] = [still(1), still(2), still(3)];
    expect(a.day?.phases).toHaveLength(3);
    expect(evening.sun.color).toBe(a.sun.color);
    expect(evening.sun.intensity).toBe(a.sun.intensity);
    expect(evening.sun.from).toEqual(a.sun.from);
    expect(evening.fill).toEqual(a.fill);
    expect(evening.sky).toBe(a.sky.intensity);
    expect(evening.fire).toBe(1);
    const warmth = (c: number) => rgb(c)[0] - rgb(c)[2];
    for (const [p, q] of [
      [evening, first],
      [first, sunrise],
    ] as const) {
      expect(q.sun.intensity).toBeGreaterThan(p.sun.intensity);
      expect(q.fill.intensity).toBeGreaterThan(p.fill.intensity);
      expect(q.sky).toBeGreaterThan(p.sky);
      expect(q.fire).toBeLessThan(p.fire);
      expect(warmth(q.sun.color)).toBeGreaterThan(warmth(p.sun.color));
    }
    expect(warmth(evening.sun.color)).toBeLessThan(0);
    expect(sunrise.fire).toBeGreaterThan(0.3);
    // The play area lifts, the server room's own light fades into the day.
    expect(sunrise.wash).toBeGreaterThan(evening.wash);
    expect(sunrise.server).toBeLessThan(evening.server);
  });

  it('keeps the light 37 to 44° up from the right all night, where the moon and sun stand in the windows, so no wall’s shadow swallows the back row', () => {
    for (const step of [1, 2, 3]) {
      const { position: s, target: t } = sunPlacement(
        { ...a, sun: { ...a.sun, from: still(step).sun.from } },
        map,
      );
      const flat = Math.hypot(s.x - t.x, s.z - t.z);
      const elevation = Math.atan2(s.y - t.y, flat) * (180 / Math.PI);
      expect(elevation, `${step}`).toBeGreaterThan(37);
      expect(elevation, `${step}`).toBeLessThan(44);
      expect(s.x, `${step}`).toBeGreaterThan(t.x);
      // How far a wall's shadow runs toward the camera: well under a tile.
      const down = (WALL_HEIGHT / Math.tan((elevation * Math.PI) / 180)) * ((t.z - s.z) / flat);
      expect(down, `${step}`).toBeLessThan(0.65);
    }
  });

  it('goes forward only, though the layout goes back to an earlier one', () => {
    const reorgs = HACKATHON.reorgs ?? [];
    expect(reorgs).toHaveLength(2);
    let last = 0;
    let next = 0;
    let phase = 1;
    for (let tick = 0; tick < 180 * 60; tick += 7) {
      const due = reorgs[next];
      if (due && tick >= due.atTick) {
        phase = due.phase;
        next++;
      }
      const clock = dayClock(
        { tick, reorgPhase: phase, nextReorg: next, settings: { reorgs } },
        a.day?.byStep,
      );
      const now = dayLight(a, clock).sun.intensity;
      expect(now).toBeGreaterThanOrEqual(last);
      last = now;
    }
    expect(last).toBe(still(3).sun.intensity);
  });

  it('stands in dark night blue, never black', () => {
    for (const c of [a.fog?.color, a.backdrop?.inner, a.backdrop?.outer, a.vignette?.color]) {
      const [r, g, b] = rgb(c ?? 0);
      expect(b).toBeGreaterThan(g);
      expect(g).toBeGreaterThan(r);
      expect(b).toBeGreaterThanOrEqual(0x28);
      expect(b).toBeLessThanOrEqual(0x38);
    }
    expect(a.vignette?.opacity).toBeCloseTo(0.35);
    expect(a.vignette?.inner).toBeCloseTo(0.7);
    expect(lampSpots(a, map)).toEqual([]);
  });

  it('lays the sunrise in soft bars across the hall only: not in the side rooms, not over the pit', () => {
    expect([1, 2, 3].map((step) => still(step).bars)).toEqual([0, 0, 1]);
    let lit = 0;
    for (let x = -0.4; x < map.width; x += 0.2)
      for (let z = -0.4; z < map.height; z += 0.2) {
        const bar = mullionShade(a, map, x, z);
        expect(bar).toBeLessThanOrEqual(a.mullions?.opacity ?? 0);
        if (bar === 0) continue;
        lit++;
        expect(x).toBeGreaterThanOrEqual(spans.fortEdge);
        expect(x).toBeLessThanOrEqual(spans.serverEdge);
        expect(getTile(map, Math.round(x), Math.round(z))).not.toBe('gap');
      }
    expect(lit).toBeGreaterThan(100);
    expect(mullionShade(a, GARAGE.map, 4, 4)).toBe(0);
    for (const [id, other] of Object.entries(ATMOSPHERES))
      if (id !== 'hackathon') expect(other.mullions?.sunrise, id).toBeUndefined();
  });

  it('lifts the merge station with a light of its own, straight on its tile', () => {
    const merge = floodPlacements(a, map).find((f) => f.flood.part === 'merge');
    if (!merge) throw new Error('no merge light');
    expect(getTile(map, Math.round(merge.target.x), Math.round(merge.target.z))).toBe('merge');
    expect(merge.flood.radius).toBeLessThanOrEqual(1);
  });
});
