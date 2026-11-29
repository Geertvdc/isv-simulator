import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { getTile } from '../../../sim/level';
import { MONOREPO, THE_ATRIUM } from '../../../sim/levels';
import { LEVEL_LOOKS } from '../../mapLook';
import { type Vec3, fitCamera3d, projectPoint, roundInsets } from '../../projection';
import { atriumSpan } from '../atrium/levels';
import { type Model, tint } from '../kit';
import { FRONT_WALL_HEIGHT, STATION_HEIGHT, WALL_HEIGHT, levelBox } from '../layout';
import { FLOOR_COLORS, PALETTE, WALL_COLORS } from '../look';
import {
  CAMPUS_ART_MODELS,
  CAMPUS_PIER_MODELS,
  CAMPUS_STATIC_COLORS,
  CAMPUS_SWAP_MODELS,
  COPING,
  COUNTER_TOP,
  DOCK_H,
  WASHER_OUT,
  campusCounter,
  campusFloorModel,
  campusLook,
  chuteModel,
  dockModel,
  hatchModel,
  washerModel,
} from '../roomModels/campus';
import { CAMPUS_TOPS } from '../setDressing/campusWallTops';
import { ROOMS, floorDressing } from '.';
import { CAMPUS_ROOM, CAMPUS_TOP_Y } from './campus';
import {
  CAMPUS_FLOOR,
  CAMPUS_KIND,
  CAMPUS_WALLS,
  FLOOR_WEAR,
  HUD_RECTS,
  LOW_TOP_MAX,
  MONOLITH_LOW,
  MONOLITH_TOPS,
  YOTTA_LOW,
  BORDER,
  WORN,
  YOTTA_TOPS,
  campusPiece,
  campusRoom,
  campusWallSwap,
  isFace,
} from './campusRoom';

const luminance = (c: number) => {
  const { r, g, b } = new THREE.Color(c);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const bounds = (m: Model) => {
  const box = new THREE.Box3();
  for (const g of [m.body, m.glow, m.glass]) {
    if (!g) continue;
    g.computeBoundingBox();
    if (g.boundingBox) box.union(g.boundingBox);
  }
  return box;
};
const stationTops = Object.values(PALETTE.station).map((c) => tint(c, 0.4));
const map = THE_ATRIUM.map;
const plan = campusRoom(map);
const key = (x: number, y: number) => `${x},${y}`;
const kindOf = (w: number) => w - (w % CAMPUS_KIND);
const STEPS = [
  [0, -1],
  [0, 1],
  [-1, 0],
  [1, 0],
] as const;

/** Every story piece the dressing places: its key, model and where. */
const placed: { key: string; model: Model; at: Vec3; yaw: number }[] = [];
CAMPUS_ROOM.placeStory?.(plan, map, (k, model, p) =>
  placed.push({ key: k, model: model(), at: p.at, yaw: p.yaw }),
);

function corners(p: (typeof placed)[number]): Vec3[] {
  const box = bounds(p.model);
  const out: Vec3[] = [];
  const c = Math.cos(p.yaw);
  const s = Math.sin(p.yaw);
  for (const x of [box.min.x, box.max.x])
    for (const y of [box.min.y, box.max.y])
      for (const z of [box.min.z, box.max.z])
        out.push({ x: p.at.x + x * c + z * s, y: p.at.y + y, z: p.at.z - x * s + z * c });
  return out;
}

describe('The campus room plan', () => {
  it('is the campus theme, used by The Atrium only', () => {
    expect(ROOMS.campus).toBe(CAMPUS_ROOM);
    expect(floorDressing('campusFloors', CAMPUS_ROOM)).toBe(CAMPUS_ROOM.floor);
    const walls = Object.entries(LEVEL_LOOKS).filter(([, l]) => l.walls === 'campus');
    expect(walls.map(([id]) => id)).toEqual(['the-atrium']);
    const floors = Object.entries(LEVEL_LOOKS).filter(([, l]) => l.floor === 'campusFloors');
    expect(floors.map(([id]) => id)).toEqual(['the-atrium']);
    // Other themes keep their own dressing.
    for (const [theme, room] of Object.entries(ROOMS))
      if (theme !== 'campus') expect(room, theme).not.toBe(CAMPUS_ROOM);
  });

  it('splits the floor into the wings at the atrium, from the map', () => {
    const span = atriumSpan(map);
    expect(span).not.toBeNull();
    if (!span) return;
    for (const [k, w] of Object.entries(plan.floorWear)) {
      const [x, y] = k.split(',').map(Number) as [number, number];
      if (map.marks.some((m) => m.kind === 'travelator' && m.x === x && m.y === y)) {
        expect(kindOf(w), k).toBe(CAMPUS_FLOOR.travel);
        continue;
      }
      if (x < span.x0 && kindOf(w) !== CAMPUS_FLOOR.threshold)
        expect(kindOf(w), k).toBe(CAMPUS_FLOOR.oak);
      if (x > span.x1) expect(kindOf(w), k).toBe(CAMPUS_FLOOR.carpet);
      if (x > span.x0 && x < span.x1) expect(kindOf(w), k).toBe(CAMPUS_FLOOR.deck);
    }
  });

  it('plans any campus map, and the same plan every time', () => {
    expect(campusRoom(map)).toEqual(plan);
    const other = campusRoom(MONOREPO.map);
    expect(other.art.length).toBeGreaterThan(0);
    expect(other.tops.length).toBeGreaterThan(0);
    for (const s of Object.values(other.swaps)) expect(CAMPUS_SWAP_MODELS[s], s).toBeDefined();
  });

  it('builds every floor look, wall, face, door and wall-top prop the plan uses', () => {
    for (const [k, w] of Object.entries(plan.floorWear)) {
      const [x, y] = k.split(',').map(Number) as [number, number];
      expect(
        campusFloorModel(campusLook(x, y, w)).body.getAttribute('position').count,
        k,
      ).toBeGreaterThan(0);
    }
    expect(Object.keys(CAMPUS_SWAP_MODELS).length).toBe(CAMPUS_WALLS.length);
    for (const w of CAMPUS_WALLS) expect(CAMPUS_SWAP_MODELS[campusWallSwap(w)]).toBeDefined();
    for (const s of Object.values(plan.swaps)) expect(CAMPUS_ROOM.swapModels?.[s], s).toBeDefined();
    for (const a of plan.art) expect(CAMPUS_ART_MODELS[a.art]).toBeDefined();
    for (const t of plan.tops) expect(CAMPUS_TOPS[t.kind]).toBeDefined();
    expect(plan.hatch).not.toBeNull();
    expect(plan.dock).not.toBeNull();
    expect(plan.chute).not.toBeNull();
  });

  it('keeps counters, caps and floors darker than every station top', () => {
    for (const top of stationTops)
      for (const c of [
        ...CAMPUS_STATIC_COLORS,
        COPING,
        WALL_COLORS.campus.top,
        ...FLOOR_COLORS.campusFloors,
      ])
        expect(luminance(c), c.toString(16)).toBeLessThan(luminance(top));
    expect(new THREE.Color(COUNTER_TOP).getHSL({ h: 0, s: 0, l: 0 }).s).toBeLessThan(0.3);
    const box = bounds(
      campusCounter({ minusEnd: true, plusEnd: true, legs: true, knob: false, yaw: 0 }).base,
    );
    expect(box.max.y).toBeLessThanOrEqual(STATION_HEIGHT + 0.001);
  });

  it('dresses every back face, with at least 10 distinct face pieces', () => {
    expect(new Set(plan.art.map((a) => a.art)).size).toBeGreaterThanOrEqual(10);
    for (let y = 0; y < map.height; y++)
      for (let x = 0; x < map.width; x++)
        if (isFace(map, x, y) && plan.outer[key(x, y)] === 'back')
          expect(
            plan.art.some((a) => a.x === x && a.y === y),
            key(x, y),
          ).toBe(true);
    // The east wing's back wall stands full height (its face carries MONOLITH's lacquer).
    for (const a of plan.art.filter((q) => q.x > (atriumSpan(map)?.x1 ?? 0) && q.y === 2))
      expect(plan.swaps[key(a.x, a.y)], key(a.x, a.y)).toMatch(/^campus:east:wall:-?\d:1:/);
    for (const [name, build] of Object.entries(CAMPUS_ART_MODELS)) {
      const box = bounds(build());
      expect(box.max.y, name).toBeLessThanOrEqual(WALL_HEIGHT);
      expect(box.min.z, name).toBeGreaterThanOrEqual(0.49);
      expect(box.min.x, name).toBeGreaterThanOrEqual(-0.5);
      expect(box.max.x, name).toBeLessThanOrEqual(0.5);
    }
  });

  it('piles at least 20 distinct props in clusters, each wing its own, no two neighbours alike', () => {
    const kinds = new Set(plan.tops.map((t) => t.kind));
    expect(kinds.size).toBeGreaterThanOrEqual(20);
    const yotta = new Set<string>([...YOTTA_TOPS, ...YOTTA_LOW]);
    const monolith = new Set<string>([...MONOLITH_TOPS, ...MONOLITH_LOW]);
    for (const t of plan.tops) {
      const wing = plan.wings[key(t.x, t.y)];
      if (wing === 'west') expect(monolith.has(t.kind) && !yotta.has(t.kind), t.kind).toBe(false);
      if (wing === 'east') expect(yotta.has(t.kind), t.kind).toBe(false);
    }
    const byTile = new Map<string, typeof plan.tops>();
    for (const t of plan.tops) byTile.set(key(t.x, t.y), [...(byTile.get(key(t.x, t.y)) ?? []), t]);
    for (const [k, list] of byTile)
      expect(new Set(list.map((t) => t.kind)).size, k).toBe(list.length);
    // Every straight run of three or more wall tiles carries a cluster.
    const isWall = (x: number, y: number) => getTile(map, x, y) === 'wall';
    for (const [dx, dy] of [
      [1, 0],
      [0, 1],
    ] as const)
      for (let y = 0; y < map.height; y++)
        for (let x = 0; x < map.width; x++) {
          if (!isWall(x, y) || isWall(x - dx, y - dy)) continue;
          const run: string[] = [];
          for (let u = 0; isWall(x + u * dx, y + u * dy); u++)
            run.push(key(x + u * dx, y + u * dy));
          if (run.length < 3) continue;
          expect(
            run.some((k) => byTile.has(k)),
            `run from ${key(x, y)}`,
          ).toBe(true);
        }
  });

  it('keeps the front low: low kit on the low walls, the door pieces under the side walls', () => {
    for (const t of plan.tops) {
      const h = bounds(CAMPUS_TOPS[t.kind]()).max.y;
      if (campusPiece(map, t.x, t.y) === 'wall-front') {
        expect(t.h).toBe(FRONT_WALL_HEIGHT);
        expect(h, t.kind).toBeLessThanOrEqual(LOW_TOP_MAX + 0.001);
      } else {
        expect(t.h + 0.004).toBe(CAMPUS_TOP_Y);
        expect(h, t.kind).toBeLessThanOrEqual(0.62);
      }
    }
    for (const w of CAMPUS_WALLS.filter((q) => q.piece === 'wall-front'))
      expect(
        bounds(CAMPUS_SWAP_MODELS[campusWallSwap(w)]?.() ?? washerModel()).max.y,
      ).toBeLessThanOrEqual(FRONT_WALL_HEIGHT + 0.01);
    expect(bounds(dockModel(2)).max.y).toBeLessThanOrEqual(DOCK_H + 0.15);
    expect(bounds(chuteModel()).max.y).toBeLessThanOrEqual(WALL_HEIGHT);
    const hatch = bounds(hatchModel(2));
    expect(hatch.max.z).toBeLessThanOrEqual(-0.45);
    expect(hatch.max.y).toBeLessThanOrEqual(WALL_HEIGHT + 0.01);
  });

  it('puts the wall-washers on the back faces’ tops, nothing over the floor', () => {
    expect(plan.washers.length).toBeGreaterThanOrEqual(6);
    const lamp = bounds(washerModel());
    expect(lamp.max.y).toBeLessThanOrEqual(0.03);
    expect(lamp.max.z).toBeLessThanOrEqual(WASHER_OUT);
    for (const w of plan.washers) {
      const art = plan.art.find((a) => a.x === w.x && a.y + 0.5 === w.z);
      expect(art, `${w.x},${w.z}`).toBeDefined();
      expect(plan.outer[key(w.x, w.z - 0.5)]).toBe('back');
    }
    expect(new Set(plan.washers.map((w) => plan.wings[key(w.x, w.z - 0.5)]))).toEqual(
      new Set(['west', 'east']),
    );
  });

  it('keeps every story piece out from under the HUD', () => {
    const view = { width: 1440, height: 810 };
    const pose = fitCamera3d(levelBox(map), view, roundInsets(view));
    expect(placed.length).toBeGreaterThan(30);
    for (const p of placed) {
      const shown = corners(p).map((v) => projectPoint(pose, v));
      for (const [hud, [x0, y0, x1, y1]] of Object.entries(HUD_RECTS)) {
        const under = shown.filter((s) => s.x > x0 && s.x < x1 && s.y > y0 && s.y < y1);
        expect(under.length, `${hud}: ${p.key} at ${p.at.x.toFixed(2)}, ${p.at.z.toFixed(2)}`).toBe(
          0,
        );
      }
    }
  });

  it('stands nothing of its own on a floor tile, and lays only plain floor on a spawn', () => {
    for (const p of placed) {
      if (p.key === 'washer') continue;
      const t = getTile(map, Math.round(p.at.x), Math.round(p.at.z));
      expect(t, `${p.key} at ${p.at.x},${p.at.z}`).not.toBe('floor');
    }
    for (const s of [...map.spawns, ...map.managerSpawns])
      expect((plan.floorWear[key(s.x, s.y)] ?? 0) % CAMPUS_KIND, key(s.x, s.y)).toBe(0);
  });

  it('lays placed wear in both wings, the worn path from the bug queue to the tests', () => {
    const flags = Object.entries(plan.floorWear).map(([k, w]) => ({ k, f: w % CAMPUS_KIND, w }));
    const west = flags.filter(({ k }) => plan.wings[k] === 'west');
    const east = flags.filter(({ k }) => plan.wings[k] === 'east');
    expect(west.filter(({ f }) => f & FLOOR_WEAR.mat).length).toBeGreaterThanOrEqual(2);
    expect(west.filter(({ f }) => f & FLOOR_WEAR.rug).length).toBe(6);
    expect(west.filter(({ f }) => f & FLOOR_WEAR.rugFold).length).toBe(1);
    expect(west.some(({ f }) => f & FLOOR_WEAR.notes)).toBe(true);
    const path = east.filter(({ f }) => f & WORN);
    expect(path.length).toBeGreaterThanOrEqual(6);
    for (const b of [...map.tiles.flatMap((t, i) => (t === 'testBench' ? [i] : []))].map((i) => ({
      x: i % map.width,
      y: Math.floor(i / map.width),
    }))) {
      const near = path.some(({ k }) => {
        const [x, y] = k.split(',').map(Number) as [number, number];
        return Math.abs(x - b.x) + Math.abs(y - b.y) <= 2;
      });
      expect(near, key(b.x, b.y)).toBe(true);
    }
    expect(east.some(({ f }) => f & FLOOR_WEAR.dents)).toBe(true);
    // The atrium's edges get their nosing.
    expect(
      flags.filter(({ f }) => f & (FLOOR_WEAR.noseE | FLOOR_WEAR.noseW)).length,
    ).toBeGreaterThanOrEqual(4);
  });

  it('dresses the corner piers: the trophy cabinet along the east one, the garage photo and a plant on the west one', () => {
    const cabinet = plan.piers.find((p) => p.art === 'trophyWall');
    const photo = plan.piers.find((p) => p.art === 'garageCase');
    expect(cabinet && plan.wings[key(cabinet.x, Math.round(cabinet.y))]).toBe('east');
    expect(cabinet?.span).toBeGreaterThanOrEqual(2);
    expect(photo && plan.wings[key(photo.x, photo.y)]).toBe('west');
    const at = photo ? key(photo.x, photo.y) : '';
    expect(plan.tops.some((t) => t.kind === 'pierPlant' && key(t.x, t.y) === at)).toBe(true);
    // The cabinet hangs on the face, shallow: nothing reaches more than 0.2 into the floor before it.
    const box = bounds(CAMPUS_PIER_MODELS.trophyWall(cabinet?.span ?? 2));
    expect(box.max.z).toBeLessThanOrEqual(0.7);
    expect(box.max.y).toBeLessThanOrEqual(WALL_HEIGHT);
    expect(box.max.x - box.min.x).toBeLessThanOrEqual(cabinet?.span ?? 2);
  });

  it('borders MONOLITH’s carpet along every wall and station, and lays YOTTA’s first new tiles by the belt', () => {
    const edge = (x: number, y: number) => {
      const t = getTile(map, x, y);
      return t !== null && t !== 'void' && t !== 'floor' && t !== 'gap';
    };
    const spawns = new Set([...map.spawns, ...map.managerSpawns].map((p) => key(p.x, p.y)));
    for (const [k, w] of Object.entries(plan.floorWear)) {
      const [x, y] = k.split(',').map(Number) as [number, number];
      if (kindOf(w) !== CAMPUS_FLOOR.carpet || getTile(map, x, y) !== 'floor' || spawns.has(k))
        continue;
      const f = w % CAMPUS_KIND;
      if (edge(x, y - 1)) expect(f & FLOOR_WEAR.borderN, k).toBeTruthy();
      if (edge(x - 1, y)) expect(f & FLOOR_WEAR.borderW, k).toBeTruthy();
      if (!STEPS.some(([dx, dy]) => edge(x + dx, y + dy)))
        expect(
          f &
            (BORDER &
              ~(
                FLOOR_WEAR.cornerNW |
                FLOOR_WEAR.cornerNE |
                FLOOR_WEAR.cornerSW |
                FLOOR_WEAR.cornerSE
              )),
          k,
        ).toBe(0);
    }
    const fresh = Object.entries(plan.floorWear).filter(([, w]) => w & FLOOR_WEAR.newTiles);
    expect(fresh.length).toBe(1);
    const [k] = fresh[0] ?? [''];
    expect(plan.wings[k]).toBe('east');
  });

  it('puts clusters on the low front walls, one about every three tiles, with leaves between', () => {
    const low = plan.tops.filter((t) => campusPiece(map, t.x, t.y) === 'wall-front');
    const front = low.filter((t) => t.y === map.height - 1 || t.y === 9);
    for (const row of new Set(front.map((t) => t.y))) {
      const kit = front.filter((t) => t.y === row && t.kind !== 'leafDrift');
      expect(kit.length, `row ${row}`).toBeGreaterThanOrEqual(4);
    }
    expect(low.some((t) => t.kind === 'leafDrift')).toBe(true);
  });
});
