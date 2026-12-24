import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { getTile } from '../../../sim/level';
import { GARAGE, HACKATHON } from '../../../sim/levels';
import { LEVEL_LOOKS } from '../../mapLook';
import { type Vec3, fitCamera3d, projectPoint, roundInsets } from '../../projection';
import type { Model } from '../kit';
import { FRONT_WALL_HEIGHT, STATION_HEIGHT, levelBox, tilesOf } from '../layout';
import { PLAN, writable } from '../roomModels/campout';
import { CAMPOUT_ROOM } from './campout';
import { campoutRoom, lowWall } from './campoutRoom';

const map = HACKATHON.map;
const plan = campoutRoom(map);

interface Placed {
  at: Vec3;
  yaw: number;
  model: () => Model;
}
const placed = new Map<string, Placed[]>();
CAMPOUT_ROOM.placeStory?.(plan, map, (key, model, p) => {
  placed.set(key, [...(placed.get(key) ?? []), { model, ...p }]);
});

/** The world box of every copy of `key`. */
function boxes(key: string): THREE.Box3[] {
  return (placed.get(key) ?? []).map((p) => {
    const box = new THREE.Box3();
    const m = p.model();
    for (const g of [m.body, m.glow, m.glass]) {
      if (!g?.getAttribute('position')) continue;
      g.computeBoundingBox();
      if (g.boundingBox) box.union(g.boundingBox);
    }
    return box.translate(new THREE.Vector3(p.at.x, p.at.y, p.at.z));
  });
}

describe('campout room', () => {
  it('dresses 5-4, the same every time, and leaves a map without a pit bare', () => {
    expect(LEVEL_LOOKS.hackathon?.walls).toBe('campout');
    expect(campoutRoom(map)).toEqual(plan);
    expect(campoutRoom(GARAGE.map).runs).toEqual([]);
  });

  it('puts every wall in exactly one run', () => {
    const tiles = plan.runs.flatMap((r) => r.tiles.map((t) => `${t.x},${t.y}`));
    expect(new Set(tiles).size).toBe(tiles.length);
    expect(tiles.length).toBe(tilesOf(map, 'wall').length);
  });

  it('walls both lift cabins in at full height in one shell, open to the front', () => {
    const shell = plan.runs.filter((r) => r.zone === 'lift');
    expect(shell).toHaveLength(1);
    expect(shell[0]?.low).toBe(false);
    expect(plan.signs).toHaveLength(2);
    for (const [x, y] of plan.signs) {
      const has = (tx: number, ty: number) =>
        shell[0]?.tiles.some((t) => t.x === tx && t.y === ty) === true;
      expect([has(x, y), has(x - 1, y + 1), has(x + 1, y + 1)]).toEqual([true, true, true]);
      expect(getTile(map, x, y + 2)).toBe('floor');
    }
  });

  it('cuts every wall with the room right behind it down, and the front row', () => {
    for (const w of tilesOf(map, 'wall')) {
      const behind = getTile(map, w.x, w.y - 1);
      const room = behind !== null && behind !== 'void' && behind !== 'wall';
      if (room || w.y === map.height - 1) expect(lowWall(map, w.x, w.y)).toBe(true);
    }
  });

  it('lays boards round the pit and never over it', () => {
    const pit = plan.spans?.pit;
    expect(pit).toBeDefined();
    if (!pit) return;
    for (const b of plan.boards) {
      const over = b.x0 < pit.x1 && b.x1 > pit.x0 && b.y0 < pit.y1 && b.y1 > pit.y0;
      expect(over).toBe(false);
    }
  });

  it('keeps floor graphics flat, below the puddles', () => {
    for (const key of placed.keys())
      if (key.startsWith('floorGraphic:'))
        for (const b of boxes(key)) expect(b.max.y).toBeLessThan(0.012);
  });

  it('keeps the front low', () => {
    for (const key of ['demoSign', 'inlay:plan'])
      for (const b of boxes(key)) {
        expect(boxes(key).length).toBeGreaterThan(0);
        expect(b.max.y).toBeLessThan(FRONT_WALL_HEIGHT + 0.4);
      }
    for (const b of boxes('demoSign')) expect(b.max.y).toBeLessThan(0.4);
  });

  it('gives the fort front walls that stand well over the quilt', () => {
    const low = plan.runs.flatMap((r, k) => (r.zone === 'fort' && r.low ? [k] : []));
    expect(low.length).toBeGreaterThan(0);
    for (const k of low)
      for (const b of boxes(`run:${k}`)) {
        expect(b.max.y).toBeGreaterThan(0.33);
        expect(b.max.y).toBeLessThan(STATION_HEIGHT);
      }
  });

  it('keeps the servers inside the wall they stand in', () => {
    const [box] = boxes('servers');
    const at = plan.servers;
    expect(box && at).toBeTruthy();
    if (!box || !at) return;
    expect(box.min.x).toBeGreaterThanOrEqual(at[0] - 0.5);
    expect(box.max.x).toBeLessThanOrEqual(at[0] + 0.5);
  });

  it('prints the network clear of every start, on open floor', () => {
    const [box] = boxes('floorGraphic:network');
    expect(box).toBeDefined();
    if (!box) return;
    for (const s of map.spawns)
      expect(box.distanceToPoint(new THREE.Vector3(s.x, 0.006, s.y))).toBeGreaterThan(0.3);
    for (let x = Math.round(box.min.x); x <= Math.round(box.max.x); x++)
      for (let y = Math.round(box.min.z); y <= Math.round(box.max.z); y++)
        expect(getTile(map, x, y)).toBe('floor');
  });

  it('runs the cold line round the server room, open at its doorway and at the lift', () => {
    expect(plan.coldLine.length).toBeGreaterThan(4);
    const edge = plan.spans?.serverEdge ?? 0;
    for (const { from, to } of plan.coldLine) {
      expect(Math.min(from[0], to[0])).toBeGreaterThan(edge + 0.5);
      expect(from[0] === to[0] || Math.abs(from[1] - to[1]) < 1e-9).toBe(true);
    }
    for (let y = 0; y < map.height; y++) {
      if (getTile(map, edge, y) !== 'floor') continue;
      const crosses = plan.coldLine.some(
        ({ from, to }) =>
          Math.abs(from[0] - to[0]) < 1e-9 &&
          from[0] < edge + 0.7 &&
          Math.min(from[1], to[1]) < y &&
          Math.max(from[1], to[1]) > y,
      );
      expect(crosses).toBe(false);
    }
  });

  it('makes one pool of the wide counter, its boards at station height', () => {
    expect(plan.pools).toHaveLength(1);
    const p = plan.pools[0];
    const [box] = boxes('pool:1');
    expect(p && box).toBeTruthy();
    if (!p || !box) return;
    expect(box.min.x).toBeGreaterThan(p.x0 - 0.55);
    expect(box.max.x).toBeLessThan(p.x1 + 0.55);
    expect(box.max.y).toBeLessThan(STATION_HEIGHT + 0.4);
  });

  it('writes the plan with signs the pen knows', () => {
    for (const t of [PLAN, 'ELEVATOR', 'PITCH', 'DEMO']) expect(writable(t)).toBe(true);
  });

  it('shows the bulb and the plan clear of the order cards and the timer', () => {
    const view = { width: 1440, height: 810 };
    const pose = fitCamera3d(levelBox(map), view, roundInsets(view));
    for (const key of ['top:bulb', 'inlay:plan', 'top:elevatorPitch'])
      for (const { at, model } of placed.get(key) ?? []) {
        const m = model();
        let [top, corner] = [Infinity, false];
        for (const g of [m.body, m.glow]) {
          const pos = g?.getAttribute('position');
          if (!pos) continue;
          for (let i = 0; i < pos.count; i++) {
            const s = projectPoint(pose, {
              x: at.x + pos.getX(i),
              y: at.y + pos.getY(i),
              z: at.z + pos.getZ(i),
            });
            if (s.x < 920) top = Math.min(top, s.y);
            corner ||= s.x > 1320 && s.y > 755;
          }
        }
        expect(top).toBeGreaterThan(141);
        expect(corner).toBe(false);
      }
  });
});
