import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { getTile } from '../../../sim/level';
import { DESIGN_SPRINT, GARAGE } from '../../../sim/levels';
import { LEVEL_LOOKS } from '../../mapLook';
import { type Vec3, fitCamera3d, projectPoint, roundInsets } from '../../projection';
import type { Model } from '../kit';
import { FRONT_WALL_HEIGHT, SLAB_DEPTH, WALL_HEIGHT, levelBox, tilesOf } from '../layout';
import { onPaper } from '../prototype/levels';
import { CARDBOARD_ROOM } from './cardboard';
import { cardboardRoom, lowWall } from './cardboardRoom';

const map = DESIGN_SPRINT.map;
const plan = cardboardRoom(map);

interface Placed {
  key: string;
  at: Vec3;
  yaw: number;
  model: () => Model;
}
const placed: Placed[] = [];
CARDBOARD_ROOM.placeStory?.(plan, map, (key, model, p) => placed.push({ key, model, ...p }));

/** Every corner of what is placed under `key`, in the world. */
function points(key: string): THREE.Vector3[] {
  return placed
    .filter((p) => p.key === key)
    .flatMap((p) => {
      const pos = p.model().body.getAttribute('position');
      const move = new THREE.Matrix4().makeRotationY(p.yaw).setPosition(p.at.x, p.at.y, p.at.z);
      return Array.from({ length: pos.count }, (_, i) =>
        new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(move),
      );
    });
}
const boxOf = (key: string) => new THREE.Box3().setFromPoints(points(key));

const view = { width: 1440, height: 810 };
const pose = fitCamera3d(levelBox(map), view, roundInsets(view));
/** The rectangle `key` covers on the 1440 × 810 shot. */
function onScreen(key: string) {
  const r = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
  for (const p of points(key)) {
    const s = projectPoint(pose, p);
    r.x0 = Math.min(r.x0, s.x);
    r.x1 = Math.max(r.x1, s.x);
    r.y0 = Math.min(r.y0, s.y);
    r.y1 = Math.max(r.y1, s.y);
  }
  return r;
}

describe('cardboard room', () => {
  it('dresses 5-2, the same every time, and leaves a map without a revolving door bare', () => {
    expect(LEVEL_LOOKS['design-sprint']?.walls).toBe('cardboard');
    expect(cardboardRoom(map)).toEqual(plan);
    expect(cardboardRoom(GARAGE.map).runs).toEqual([]);
  });

  it('puts every wall in exactly one flat, its wave running through every tile', () => {
    const tiles = plan.runs.flatMap((r) => r.tiles.map((t) => `${t.x},${t.y}`));
    expect(new Set(tiles).size).toBe(tiles.length);
    expect(tiles.length).toBe(tilesOf(map, 'wall').length);
    for (const r of plan.runs) expect(r.path).toHaveLength(r.tiles.length + 2);
  });

  it('cuts walls down in front of the rooms and keeps the back walls tall', () => {
    for (const w of tilesOf(map, 'wall')) {
      const behind = getTile(map, w.x, w.y - 1);
      const open = behind !== null && behind !== 'void' && behind !== 'wall';
      expect(lowWall(map, w.x, w.y)).toBe(open || w.y === map.height - 1);
    }
  });

  it('prints the mat off the paper only, and keeps both floors flat', () => {
    const { spans } = plan;
    expect(spans).not.toBeNull();
    if (!spans) return;
    expect(plan.matTiles.length).toBeGreaterThan(40);
    for (const t of plan.matTiles) expect(onPaper(spans, t.x, t.y)).toBe(false);
    expect(boxOf('floorGraphic:mat').max.y).toBeLessThan(0.012);
    const paper = boxOf('floorGraphic:paper');
    expect(paper.min.x).toBeGreaterThan(spans.studio.x0);
    expect(paper.max.x).toBeLessThan(spans.studio.x1);
    expect(paper.max.z).toBeLessThan(spans.studio.y1);
    // The curled corner stays under a developer's shoes' height.
    expect(paper.max.y).toBeLessThan(0.2);
  });

  it('prints numbers only where no station hides them', () => {
    const front = plan.numbers.filter((n) => n.y > map.height / 2).map((n) => n.n);
    const back = plan.numbers.filter((n) => n.y < map.height / 2).map((n) => n.n);
    expect(front).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 10, 14, 15]);
    expect(back).toEqual([13, 14, 15]);
  });

  it('draws one thing per stretch, each on a tall wall with open floor or the bin in front', () => {
    expect(plan.drawings.map((d) => d.kind).sort()).toEqual(
      ['clock', 'door', 'extinguisher', 'hoop', 'rack', 'shelf', 'window'].sort(),
    );
    for (const d of plan.drawings) {
      const x = Math.floor(d.x);
      expect(getTile(map, x, d.y)).toBe('wall');
      expect(lowWall(map, x, d.y)).toBe(false);
      expect(['floor', 'bin']).toContain(getTile(map, x, d.y + 1));
      const b = boxOf(`drawing:${d.kind}`);
      expect(b.max.y).toBeLessThan(WALL_HEIGHT);
      expect(b.max.x - b.min.x).toBeLessThan(d.w);
    }
  });

  it('faces the slab with corrugated board from the ground to the low walls', () => {
    const b = boxOf('slab:edge');
    expect(b.min.y).toBeCloseTo(-SLAB_DEPTH, 2);
    expect(b.max.y).toBeLessThanOrEqual(FRONT_WALL_HEIGHT);
    expect(b.max.z).toBeLessThan(map.height - 0.5 + 0.03);
  });

  it('keeps the front low', () => {
    for (const key of ['hatch', 'inlay:prototype', 'inlay:plan', 'inlay:ship'])
      expect(boxOf(key).max.y).toBeLessThan(0.6);
  });

  it('keeps the lettering on the shot, clear of the hatch, the order cards and the timer', () => {
    for (const key of ['inlay:prototype', 'inlay:plan', 'inlay:ship', 'ideas']) {
      const r = onScreen(key);
      expect(r.x0).toBeGreaterThan(0);
      expect(r.x1).toBeLessThan(1440);
      expect(r.y0).toBeGreaterThan(140);
      expect(r.y1).toBeLessThan(755);
    }
    const hatch = plan.hatch;
    expect(hatch).not.toBeNull();
    if (!hatch) return;
    expect(boxOf('inlay:plan').min.x).toBeGreaterThan(hatch.x1);
    expect(boxOf('inlay:ship').max.x).toBeLessThan(hatch.x0);
  });

  it('keeps what stands on the walls off the floor and clear of the order cards', () => {
    for (const key of ['top:cat', 'top:prod', 'top:scissors']) {
      const b = boxOf(key);
      const c = b.getCenter(new THREE.Vector3());
      expect(getTile(map, Math.floor(c.x + 0.5), Math.round(c.z))).toBe('wall');
      expect(onScreen(key).y0).toBeGreaterThan(140);
    }
  });
});
