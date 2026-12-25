import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { BEFORE_MAPS } from './fixtures/beforeMaps';
import { describe, expect, it } from 'vitest';
import { parseLevelMap as parseDraftMap } from '../../sim/level';
import { type LevelMap, type Tile, getTile, parseLevelMap } from '../../sim/level';
import {
  AMBIENT_KEY,
  ATMOSPHERES,
  DEFAULT_ATMOSPHERE,
  atmosphereFor,
  beamMoteSeeds,
  beamSpots,
  dayLight,
  sceneOf,
} from './atmosphere';
import {
  DESIGN_SPRINT,
  HACKATHON,
  MONOREPO,
  SYNERGY,
  THE_ATRIUM,
  THE_REORG,
} from '../../sim/levels';
import { createGame } from '../../sim/state';
import { HALL } from './bonfire/levels';
import { designSprintPlan } from './scenes/designSprint';
import {
  DAY_SHARE_KEY,
  type DayShare,
  FIRE_KEY,
  LAMP_KEY,
  LOW_SKY_KEY,
  STEADY_KEY,
  createLights,
} from './look';
import {
  SWEEP_FLOOR,
  WorldFx,
  duskPaper,
  ambientAnchors,
  beaconAngle,
  beaconFlare,
  beaconSpot,
  beamFalloff,
  chaseLevel,
  movingHeadLenses,
  sweepAngle,
  sweepEnd,
} from './WorldFx';
import { loftRoom } from './rooms/loftRoom';
import { gridToWorld, projectPoint } from '../projection';
import { scenePose } from './scenes/downTheHall';
import { SCENES } from './scenes';

const read = (path: string) =>
  parseLevelMap(readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8'));

/** Down the Hall, shipped and the redesign draft: the motion must fit both. */
const MAPS: Record<string, LevelMap> = {
  shipped: BEFORE_MAPS['scale-up'],
  draft: read('maps/level-03-scale-up.txt'),
};

/** Grid units from the level's outline (0 inside it). */
function outside(p: { x: number; z: number }, map: LevelMap): number {
  const dx = Math.max(-0.5 - p.x, 0, p.x - (map.width - 0.5));
  const dz = Math.max(-0.5 - p.z, 0, p.z - (map.height - 0.5));
  return Math.hypot(dx, dz);
}

describe('sceneOf', () => {
  it('names the scene of a preset, and none for the default', () => {
    for (const [id, a] of Object.entries(ATMOSPHERES)) expect(sceneOf(a)).toBe(id);
    expect(sceneOf(DEFAULT_ATMOSPHERE)).toBeUndefined();
  });
});

describe('ambient motion', () => {
  it('only the canal evening has it', () => {
    expect(ATMOSPHERES['scale-up']?.ambient).toBeDefined();
    expect(ATMOSPHERES.garage?.ambient).toBeUndefined();
    expect(ATMOSPHERES['open-plan']?.ambient).toBeUndefined();
    expect(DEFAULT_ATMOSPHERE.ambient).toBeUndefined();
  });

  for (const [name, map] of Object.entries(MAPS)) {
    const build = SCENES['scale-up'];
    if (!build) throw new Error('no scale-up scene');
    const anchors = ambientAnchors(build(map), map);

    it(`finds steam, a canal and lamp halos round the ${name} map`, () => {
      expect(anchors.steam.length).toBeGreaterThan(0);
      expect(anchors.water.length).toBeGreaterThan(0);
      expect(anchors.halos.length).toBeGreaterThan(0);
    });

    it(`keeps everything that moves a tile clear of the ${name} map`, () => {
      for (const p of [...anchors.steam, ...anchors.smoke])
        expect(outside(p, map)).toBeGreaterThanOrEqual(1);
      for (const w of anchors.water) expect(w.z0).toBeGreaterThanOrEqual(map.height - 0.5 + 1);
    });

    it(`puts the steam up at the van's hatch on the ${name} map`, () => {
      for (const p of anchors.steam) {
        expect(p.y).toBeGreaterThan(0.4);
        expect(p.y).toBeLessThan(1);
      }
    });
  }
});

describe('the incident beacon', () => {
  const maps = {
    shipped: BEFORE_MAPS['seed-round'],
    draft: read('maps/level-04-seed-round.txt'),
  };
  for (const [name, map] of Object.entries(maps)) {
    it(`sits on the loft's own beacon, right beside the dashboard, on the ${name} map`, () => {
      const lens = beaconSpot(map);
      expect(lens).not.toBeNull();
      if (!lens) return;
      const art = loftRoom(map).wallArt;
      const dash = art.find((a) => a.art === 'dashboard');
      const beacon = art.find((a) => a.art === 'beacon');
      expect(dash && beacon && beacon.y === dash.y).toBe(true);
      expect(Math.abs((beacon?.x ?? 0) - (dash?.x ?? 99))).toBeLessThanOrEqual(2.5);
      // Over the beacon's wall tile, up on the wall and just in front of it.
      const wall = gridToWorld(beacon?.x ?? 0, beacon?.y ?? 0);
      expect(lens.x).toBeCloseTo(wall.x);
      expect(lens.z).toBeGreaterThan(wall.z);
      expect(lens.z).toBeLessThan(wall.z + 1);
      expect(lens.y).toBeGreaterThan(0.8);
    });
  }

  it('turns once a second, the same way every time', () => {
    expect(beaconAngle(0, 1)).toBe(0);
    expect(beaconAngle(250, 1)).toBeCloseTo(Math.PI / 2);
    expect(beaconAngle(1250, 1)).toBeCloseTo(beaconAngle(250, 1));
    expect(beaconAngle(500, 2)).toBeCloseTo(0);
  });

  it('flares only while the beam faces the camera', () => {
    // A beam along +x turned by -pi/2 (3/4 of a turn) points along +z, at the camera.
    expect(beaconFlare(beaconAngle(750, 1))).toBeCloseTo(1);
    expect(beaconFlare(beaconAngle(250, 1))).toBe(0);
    expect(beaconFlare(0)).toBeCloseTo(0);
  });
});

describe("the lamps' chase", () => {
  it('stays in [0, 1] and repeats every period', () => {
    for (let t = 0; t < 12000; t += 370) {
      for (let i = 0; i < 5; i++) {
        const k = chaseLevel(t, 6, i, 5);
        expect(k).toBeGreaterThanOrEqual(0);
        expect(k).toBeLessThanOrEqual(1);
        expect(chaseLevel(t + 6000, 6, i, 5)).toBeCloseTo(k);
      }
    }
  });

  it('runs along the row: the next lamp follows a step behind', () => {
    expect(chaseLevel(1200, 6, 1, 5)).toBeCloseTo(chaseLevel(0, 6, 0, 5));
    expect(chaseLevel(0, 6, 0, 5)).not.toBeCloseTo(chaseLevel(0, 6, 2, 5));
  });
});

/** Tiles that are not stations, and how high a station reaches with its hero and monitors. */
const NOT_STATIONS: ReadonlySet<Tile> = new Set<Tile>([
  'wall',
  'floor',
  'counter',
  'void',
  'gap',
  'conveyor',
]);
const STATION_HIGH = 1.2;

describe("the moving heads' sweep", () => {
  const a = ATMOSPHERES['demo-day'];
  const spec = a?.sweep;
  const maps = {
    shipped: BEFORE_MAPS['demo-day'],
    draft: parseDraftMap(
      readFileSync(new URL('../../../maps/level-05-demo-day.txt', import.meta.url), 'utf8'),
    ),
  };

  it('only the stage has it, faint, slow and no wider than 20° either side', () => {
    for (const [id, other] of Object.entries(ATMOSPHERES))
      expect(other.sweep !== undefined, id).toBe(id === 'demo-day');
    expect(DEFAULT_ATMOSPHERE.sweep).toBeUndefined();
    expect(spec?.opacity).toBeLessThanOrEqual(0.15);
    expect(spec?.degrees).toBeLessThanOrEqual(20);
    expect(spec?.seconds).toBeGreaterThanOrEqual(6);
  });

  it('swings each way once a period, neighbours in mirror, the same every time', () => {
    const max = (20 * Math.PI) / 180;
    expect(sweepAngle(0, 8, 20, 0)).toBeCloseTo(0);
    expect(sweepAngle(2000, 8, 20, 0)).toBeCloseTo(max);
    expect(sweepAngle(6000, 8, 20, 0)).toBeCloseTo(-max);
    expect(sweepAngle(2000, 8, 20, 1)).toBeCloseTo(-max);
    expect(sweepAngle(10000, 8, 20, 0)).toBeCloseTo(sweepAngle(2000, 8, 20, 0));
    for (let t = 0; t < 8000; t += 250)
      expect(Math.abs(sweepAngle(t, 8, 20, 0))).toBeLessThanOrEqual(max + 1e-9);
  });

  for (const [name, map] of Object.entries(maps)) {
    it(`hangs from the truss rig's batten over the back wall on the ${name} map`, () => {
      const build = SCENES['demo-day'];
      if (!build || !spec) throw new Error('no demo-day scene or sweep');
      const lenses = movingHeadLenses(build(map), spec.heads);
      expect(lenses).toHaveLength(spec.heads);
      for (const lens of lenses) {
        // Up on the rig, behind the back wall's front face.
        expect(lens.y).toBeGreaterThan(3.5);
        expect(lens.z).toBeLessThan(0.5);
      }
      // Apart: one each side of the LED wall's middle.
      const [l, r] = lenses;
      expect(Math.abs((r?.x ?? 0) - (l?.x ?? 0))).toBeGreaterThan(2);
    });

    it(`never reaches down to a station on screen on the ${name} map`, () => {
      const build = SCENES['demo-day'];
      if (!build || !spec) throw new Error('no demo-day scene or sweep');
      const pose = scenePose(map);
      // The highest a station shows on screen: its top, a hero on it, a monitor (about 1.1 up).
      let stationTop = Infinity;
      for (let y = 0; y < map.height; y++)
        for (let x = 0; x < map.width; x++) {
          const tile = getTile(map, x, y);
          if (tile === null || NOT_STATIONS.has(tile)) continue;
          for (const dx of [-0.5, 0.5])
            for (const dz of [-0.5, 0.5]) {
              const p = projectPoint(pose, gridToWorld(x + dx, y + dz, STATION_HIGH));
              stationTop = Math.min(stationTop, p.y);
            }
        }
      const lenses = movingHeadLenses(build(map), spec.heads);
      expect(lenses.length).toBeGreaterThan(0);
      for (const lens of lenses) {
        for (const deg of [-spec.degrees, -spec.degrees / 2, 0, spec.degrees / 2, spec.degrees]) {
          const end = sweepEnd(lens, spec.length, spec.lean, (deg * Math.PI) / 180);
          expect(end.y).toBeGreaterThanOrEqual(SWEEP_FLOOR);
          // The rim of its far end stays above every station on screen, with room to spare.
          for (const [rx, ry, rz] of [
            [spec.radius, 0, 0],
            [-spec.radius, 0, 0],
            [0, 0, spec.radius],
            [0, -spec.radius * 0.5, 0],
          ] as const) {
            const p = projectPoint(pose, { x: end.x + rx, y: end.y + ry, z: end.z + rz });
            expect(p.y).toBeLessThan(stationTop - 12);
          }
        }
      }
    });
  }

  it('finds no rig in a scene without one', () => {
    const build = SCENES['scale-up'];
    if (!build) throw new Error('no scale-up scene');
    expect(movingHeadLenses(build(MAPS.shipped as LevelMap), 2)).toEqual([]);
  });
});

describe('the day passing (the-reorg)', () => {
  const atmosphere = atmosphereFor('the-reorg');
  const reorgs = THE_REORG.reorgs ?? [];

  /** A round of The Reorg with its lights and `WorldFx`, and its sun and fill. */
  function lit(level = THE_REORG, a = atmosphere) {
    const world = new THREE.Scene();
    world.add(...createLights(level.map, a));
    const fx = new WorldFx(world, level.map, a);
    const lights: THREE.DirectionalLight[] = [];
    world.traverse((o) => {
      if (o instanceof THREE.DirectionalLight) lights.push(o);
    });
    const [sun, fill] = lights;
    if (!sun || !fill) throw new Error('no sun or fill');
    return { world, fx, sun, fill, state: createGame(level, 1, [1]) };
  }

  it('moves the sun from the tick: the same still every time, the morning before the warning', () => {
    const { fx, sun, fill, state } = lit();
    const morning = sun.position.clone();
    const color = sun.color.getHex();
    fx.sync(state, 0);
    expect(sun.position.distanceTo(morning)).toBeLessThan(1e-9);
    const first = reorgs[0];
    if (!first) throw new Error('no reorg');
    state.tick = first.atTick - 90;
    fx.sync(state, 123);
    const half = sun.position.clone();
    expect(half.distanceTo(morning)).toBeGreaterThan(0.5);
    expect(sun.color.getHex()).not.toBe(color);
    // Wall time plays no part.
    fx.sync(state, 99999);
    expect(sun.position.distanceTo(half)).toBeLessThan(1e-9);
    // Another round at the same tick: the same light.
    const other = lit();
    other.state.tick = state.tick;
    other.fx.sync(other.state, 5);
    expect(other.sun.position.distanceTo(half)).toBeLessThan(1e-9);
    expect(other.fill.intensity).toBeCloseTo(fill.intensity);
    // Noon after the switch: higher in the sky than the morning, and no longer off to the left.
    state.tick = first.atTick;
    state.reorgPhase = first.phase;
    state.nextReorg = 1;
    fx.sync(state, 0);
    const target = new THREE.Vector3();
    sun.target.getWorldPosition(target);
    const up = (p: THREE.Vector3) => (p.y - target.y) / Math.hypot(p.x - target.x, p.z - target.z);
    expect(up(sun.position)).toBeGreaterThan(up(morning) * 1.5);
    expect(sun.position.x).toBeGreaterThan(morning.x);
  });

  it('turns the sky down a shade at noon, on either quality, and back up after lunch', () => {
    const { world, fx, state } = lit();
    let sky: THREE.HemisphereLight | undefined;
    world.traverse((o) => {
      if (o instanceof THREE.HemisphereLight) sky ??= o;
    });
    if (!sky) throw new Error('no sky');
    const [first, second] = reorgs;
    if (!first || !second) throw new Error('two reorgs');
    const pair = () => sky?.userData[LOW_SKY_KEY] as { high: number; low: number };
    fx.sync(state, 0);
    expect(sky.intensity).toBeCloseTo(atmosphere.sky.intensity);
    // As the stage leaves it on low: the stand-in sky, scaled the same way.
    sky.intensity = pair().low;
    state.tick = first.atTick;
    state.reorgPhase = first.phase;
    state.nextReorg = 1;
    fx.sync(state, 0);
    const noon = dayLight(atmosphere, { from: 2, to: 2, t: 0 }).sky;
    expect(noon).toBeLessThan(atmosphere.sky.intensity);
    const scale = noon / atmosphere.sky.intensity;
    expect(sky.intensity).toBeCloseTo((atmosphere.lowSky ?? 0) * scale);
    expect(pair().high).toBeCloseTo(noon);
    expect(pair().low).toBeCloseTo((atmosphere.lowSky ?? 0) * scale);
    // After lunch: the preset's own again.
    state.tick = second.atTick;
    state.reorgPhase = second.phase;
    state.nextReorg = 2;
    fx.sync(state, 0);
    expect(sky.intensity).toBeCloseTo(atmosphere.lowSky ?? 0);
    expect(pair().high).toBeCloseTo(atmosphere.sky.intensity);
  });

  it('sets 5-2’s sun by the round’s clock, without a reorg', () => {
    const film = atmosphereFor('design-sprint');
    const { fx, sun, state } = lit(DESIGN_SPRINT, film);
    const afternoon = sun.position.clone();
    fx.sync(state, 0);
    expect(sun.position.distanceTo(afternoon)).toBeLessThan(1e-9);
    state.tick = state.settings.durationTicks;
    fx.sync(state, 0);
    expect(sun.position.y).toBeLessThan(afternoon.y - 1);
    expect(sun.color.getHex()).toBe(film.day?.phases[1]?.sun.color);
  });

  it('lays the evening over 5-2’s paper only, under the play floor, as the sun sets', () => {
    const film = atmosphereFor('design-sprint');
    const plan = designSprintPlan(DESIGN_SPRINT.map);
    if (!film.dusk || !plan) throw new Error('no dusk or plan');
    const geometry = duskPaper(plan, film.dusk);
    const box = new THREE.Box3().setFromBufferAttribute(
      geometry.getAttribute('position') as THREE.BufferAttribute,
    );
    expect(box.min.x).toBeCloseTo(plan.paper.x0);
    expect(box.max.x).toBeCloseTo(plan.paper.x1);
    expect(box.max.z).toBeCloseTo(plan.paper.front);
    expect(box.max.y).toBeLessThan(0);
    // Facing up all over.
    const normal = geometry.getAttribute('normal');
    for (let i = 0; i < normal.count; i++) expect(normal.getY(i)).toBeGreaterThan(0);
    const { world, fx, state } = lit(DESIGN_SPRINT, film);
    const sheets: THREE.Mesh[] = [];
    world.traverse((o) => {
      if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshLambertMaterial)
        sheets.push(o as THREE.Mesh);
    });
    expect(sheets).toHaveLength(1);
    fx.sync(state, 0);
    expect(sheets[0]?.visible).toBe(false);
    state.tick = state.settings.durationTicks;
    fx.sync(state, 0);
    expect(sheets[0]?.visible).toBe(true);
    expect((sheets[0]?.material as THREE.Material).opacity).toBeCloseTo(film.dusk.opacity);
  });

  it('leaves every other level’s sun where it was', () => {
    const synergy = ATMOSPHERES.synergy;
    if (!synergy) throw new Error('no synergy');
    const { fx, sun, state } = lit(SYNERGY, synergy);
    const before = sun.position.clone();
    const color = sun.color.getHex();
    state.tick = 89 * 60;
    fx.sync(state, 0);
    expect(sun.position.distanceTo(before)).toBe(0);
    expect(sun.color.getHex()).toBe(color);
  });
});

describe('the atrium’s sunbeams (the-atrium)', () => {
  const atmosphere = atmosphereFor('the-atrium');

  /** The additive meshes (beams and their lit patches) and the points `WorldFx` adds for a level. */
  function built(map: LevelMap, a = atmosphere) {
    const world = new THREE.Scene();
    world.add(...createLights(map, a));
    new WorldFx(world, map, a);
    const glows: THREE.Mesh[] = [];
    const points: THREE.Points[] = [];
    world.traverse((o) => {
      if (
        o instanceof THREE.Mesh &&
        o.material instanceof THREE.MeshBasicMaterial &&
        o.material.blending === THREE.AdditiveBlending
      )
        glows.push(o as THREE.Mesh);
      if (o instanceof THREE.Points) points.push(o as THREE.Points);
    });
    return { world, glows, points };
  }

  it('fades each beam out at both edges and both ends, brightest low down the middle', () => {
    for (const v of [0, 1]) for (const u of [0, 0.3, 0.5]) expect(beamFalloff(u, v)).toBeCloseTo(0);
    for (const u of [0, 1]) expect(beamFalloff(u, 0.3)).toBeCloseTo(0);
    expect(beamFalloff(0.3, 0.3)).toBeCloseTo(beamFalloff(0.7, 0.3));
    expect(beamFalloff(0.5, 0.15)).toBeGreaterThan(beamFalloff(0.5, 0.7));
    expect(beamFalloff(0.5, 0.12)).toBeCloseTo(1, 0);
  });

  it('draws a beam and a lit patch per sunbeam, kept on every quality, with dust that `low` hides', () => {
    const { glows, points } = built(THE_ATRIUM.map);
    const beams = beamSpots(atmosphere, THE_ATRIUM.map);
    expect(glows).toHaveLength(beams.length * 2);
    for (const g of glows) {
      expect(g.castShadow).toBe(false);
      let hidden = false;
      g.traverseAncestors((p) => {
        if (p.userData[AMBIENT_KEY] === true) hidden = true;
      });
      expect(hidden).toBe(false);
    }
    const dust = points.find(
      (p) =>
        p.geometry.getAttribute('position').count ===
        beamMoteSeeds(atmosphere, THE_ATRIUM.map).length,
    );
    expect(dust?.parent?.userData[AMBIENT_KEY]).toBe(true);
  });

  it('turns each beam toward the fixed camera, running from its foot up to its top', () => {
    const { glows } = built(THE_ATRIUM.map);
    const beams = beamSpots(atmosphere, THE_ATRIUM.map);
    const ribbons = glows.filter((g) => !(g.material as THREE.MeshBasicMaterial).map);
    expect(ribbons).toHaveLength(beams.length);
    const toward = new THREE.Vector3(
      0,
      Math.sin((50 * Math.PI) / 180),
      Math.cos((50 * Math.PI) / 180),
    );
    ribbons.forEach((r, i) => {
      const beam = beams[i];
      if (!beam) throw new Error('no beam');
      const normal = new THREE.Vector3(0, 0, 1).transformDirection(r.matrix);
      expect(Math.abs(normal.dot(toward))).toBeGreaterThan(0.5);
      const foot = new THREE.Vector3().setFromMatrixPosition(r.matrix);
      expect(
        foot.distanceTo(new THREE.Vector3(beam.foot.x, beam.foot.y, beam.foot.z)),
      ).toBeLessThan(1e-6);
    });
  });

  it('colors the falling leaves in turn', () => {
    const { points } = built(THE_ATRIUM.map);
    const leaves = points.find((p) => p.geometry.hasAttribute('color'));
    expect(leaves).toBeDefined();
    expect((leaves?.material as THREE.PointsMaterial).vertexColors).toBe(true);
  });

  it('adds no beams to another level, even one with gaps', () => {
    expect(built(MONOREPO.map, DEFAULT_ATMOSPHERE).glows).toHaveLength(0);
    const spring = ATMOSPHERES['middle-management'];
    if (!spring) throw new Error('no spring');
    // Blossom keeps its one color.
    const petals = built(MONOREPO.map, spring).points.filter((p) =>
      p.geometry.hasAttribute('color'),
    );
    expect(petals).toHaveLength(0);
  });
});

describe('the fire’s light (hackathon)', () => {
  function burning(level = HACKATHON, a = atmosphereFor('hackathon')) {
    const world = new THREE.Scene();
    world.add(...createLights(level.map, a));
    const fx = new WorldFx(world, level.map, a);
    const fires: THREE.PointLight[] = [];
    world.traverse((o) => {
      if (o instanceof THREE.PointLight && o.userData[FIRE_KEY]) fires.push(o);
    });
    return { fx, fires, state: createGame(level, 1, [1]) };
  }
  const only = (fires: THREE.PointLight[]) => {
    const [fire] = fires;
    if (!fire || fires.length !== 1) throw new Error('one fire');
    return fire;
  };

  it('is one light that stays on low, and no other level has one', () => {
    const { fires } = burning();
    expect(only(fires).userData[LAMP_KEY]).toBeUndefined();
    expect(only(fires).castShadow).toBe(false);
    expect(burning(MONOREPO, atmosphereFor('monorepo')).fires).toHaveLength(0);
  });

  it('flickers a few percent off the tick, not the wall clock, and is steady on low', () => {
    const { fx, fires, state } = burning();
    const fire = only(fires);
    const base = fire.intensity;
    const seen = new Set<string>();
    for (let tick = 0; tick < 300; tick += 5) {
      state.tick = tick;
      fx.sync(state, 0);
      const at = fire.intensity;
      seen.add(at.toFixed(3));
      expect(Math.abs(at / base - 1)).toBeLessThanOrEqual(0.08);
      fx.sync(state, 98765);
      expect(fire.intensity).toBe(at);
    }
    expect(seen.size).toBeGreaterThan(20);
    fire.userData[STEADY_KEY] = true;
    for (const tick of [3, 50, 111]) {
      state.tick = tick;
      fx.sync(state, 0);
      expect(fire.intensity).toBeCloseTo(base);
    }
  });

  it('turns blue while the belts are out, and orange again after', () => {
    const { fx, fires, state } = burning();
    const fire = only(fires);
    const orange = fire.color.getHex();
    expect(orange).not.toBe(HALL.bluescreen);
    fx.sync(state, 0);
    expect(fire.color.getHex()).toBe(orange);
    const orders = state.orders;
    state.orders = [{ beltOutage: true } as (typeof orders)[number]];
    fx.sync(state, 0);
    expect(fire.color.getHex()).toBe(HALL.bluescreen);
    state.orders = orders;
    fx.sync(state, 0);
    expect(fire.color.getHex()).toBe(orange);
  });

  it('pales at sunrise', () => {
    const { fx, fires, state } = burning();
    const fire = only(fires);
    fire.userData[STEADY_KEY] = true;
    fx.sync(state, 0);
    const evening = fire.intensity;
    state.nextReorg = 2;
    fx.sync(state, 0);
    expect(fire.intensity).toBeCloseTo(
      evening * dayLight(atmosphereFor('hackathon'), { from: 3, to: 3, t: 0 }).fire,
    );
  });

  it('at sunrise turns the wash up, the server room down and the bars on the floor on', () => {
    const a = atmosphereFor('hackathon');
    const world = new THREE.Scene();
    world.add(...createLights(HACKATHON.map, a));
    const fx = new WorldFx(world, HACKATHON.map, a);
    const spots = () => {
      const found: Record<string, number> = {};
      world.traverse((o) => {
        const share = o.userData[DAY_SHARE_KEY] as DayShare | undefined;
        if (share && o instanceof THREE.SpotLight) found[share.of] = o.intensity / share.base;
      });
      return found;
    };
    const bars = () => {
      let seen: THREE.Mesh | undefined;
      world.traverse((o) => {
        if (
          o instanceof THREE.Mesh &&
          o.material instanceof THREE.MeshBasicMaterial &&
          o.material.map instanceof THREE.DataTexture
        )
          seen ??= o;
      });
      return seen;
    };
    const state = createGame(HACKATHON, 1, [1]);
    fx.sync(state, 0);
    expect(spots()).toEqual({ wash: 1, server: 1 });
    expect(bars()?.visible).toBe(false);
    state.nextReorg = 2;
    fx.sync(state, 0);
    const sunrise = dayLight(a, { from: 3, to: 3, t: 0 });
    expect(spots().wash).toBeCloseTo(sunrise.wash);
    expect(spots().server).toBeCloseTo(sunrise.server);
    expect(bars()?.visible).toBe(true);
  });
});
