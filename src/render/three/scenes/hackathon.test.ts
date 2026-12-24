import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { getTile } from '../../../sim/level';
import { HACKATHON } from '../../../sim/levels';
import { projectPoint } from '../../projection';
import { HALL_FLOOR_Y, WINDOW_TOP } from '../bonfire/levels';
import {
  bigTechTent,
  denSign,
  enterpriseTent,
  garageTent,
  internsDen,
  judgesTable,
  momJudge,
  scaleUpTent,
  startupTent,
  trophyCat,
} from '../setDressing/hackathon';
import type { SetPiece } from '../setDressing/shared';
import { SCENES } from '.';
import { scenePose } from './downTheHall';
import { hackathonPlan, hackathonScene, WINDOW_Z } from './hackathon';
import { GROUND, type ScenePiece } from './types';

const map = HACKATHON.map;
const VIEW = { w: 1440, h: 810 };
/** Screen rectangles the HUD covers at 1440×810, with this level's four order cards. */
const HUD: readonly (readonly [number, number, number, number])[] = [
  [0, 0, 920, 140],
  [0, 755, 135, 810],
  [1320, 755, 1440, 810],
  [1370, 0, 1440, 60],
  [640, 770, 800, 800],
];

/** Every vertex of a placed piece, in the world. */
function worldPoints(p: ScenePiece): THREE.Vector3[] {
  const model = p.piece.model(p.variant);
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(p.at.x, p.at.y, p.at.z),
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.yaw),
    new THREE.Vector3(...p.scale),
  );
  const out: THREE.Vector3[] = [];
  for (const g of [model.body, model.glow, model.glass]) {
    const pos = g?.getAttribute('position');
    if (pos)
      for (let i = 0; i < pos.count; i++)
        out.push(new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(m));
    g?.dispose();
  }
  return out;
}

const solid = (x: number, z: number) => {
  const t = getTile(map, x, z);
  return t !== null && t !== 'void';
};

describe('hackathonScene', () => {
  const scene = hackathonScene(map);
  const pose = scenePose(map);
  const plan = hackathonPlan(map);
  const placed = scene.pieces.map((p) => ({ p, pts: worldPoints(p) }));
  const pointsOf = (piece: SetPiece) => {
    const hit = placed.find((q) => q.p.piece === piece);
    if (!hit) throw new Error('missing piece');
    return hit.pts;
  };
  const box = (pts: readonly THREE.Vector3[]) => {
    const b = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
    for (const v of pts) {
      const s = projectPoint(pose, v);
      b.x0 = Math.min(b.x0, s.x);
      b.x1 = Math.max(b.x1, s.x);
      b.y0 = Math.min(b.y0, s.y);
      b.y1 = Math.max(b.y1, s.y);
    }
    return b;
  };
  const tents = { garageTent, startupTent, bigTechTent, enterpriseTent, scaleUpTent };

  it("is the hackathon level's scene, the same every time", () => {
    expect(SCENES.hackathon).toBe(hackathonScene);
    expect(hackathonScene(map)).toEqual(scene);
  });

  it('reads the two empty corners from the map', () => {
    expect(plan.backCorner).toEqual({ x: 16.5, z: 1.5 });
    expect(plan.frontCorner).toEqual({ x: 16.5, z: 9.5 });
  });

  it('lays the floor flush with the play floor all round, and never under the level', () => {
    for (const g of scene.ground) {
      expect(scene.painters?.[g.kind], g.kind).toBeDefined();
      expect(GROUND + (g.y ?? 0)).toBeCloseTo(HALL_FLOOR_Y);
    }
    const covered = (x: number, z: number) =>
      scene.ground.some((g) => x >= g.x0 && x <= g.x1 && z >= g.z0 && z <= g.z1);
    for (let x = -9; x <= 30; x += 0.5)
      for (let z = -0.75; z <= 15; z += 0.25) {
        if (Math.abs(x % 1) === 0.5 || Math.abs(z % 1) === 0.5) continue;
        expect(covered(x, z), `${x}, ${z}`).toBe(!solid(Math.round(x), Math.round(z)));
      }
    // The horizon lies under the pit, so the pit stays open.
    expect(scene.horizonY).toBeLessThan(-1.2 - GROUND);
  });

  it("stands nothing on the level's floor", () => {
    for (const { p, pts } of placed) {
      const hit = pts.find(
        (v) =>
          Math.abs(v.x - Math.round(v.x)) < 0.48 &&
          Math.abs(v.z - Math.round(v.z)) < 0.48 &&
          solid(Math.round(v.x), Math.round(v.z)),
      );
      expect(hit, `piece at ${p.at.x.toFixed(2)}, ${p.at.z.toFixed(2)}`).toBeUndefined();
    }
  });

  it('keeps everything in front of the level low', () => {
    for (const { pts } of placed)
      for (const v of pts)
        if (v.z > plan.front && v.x > plan.left && v.x < plan.frontCorner.x)
          expect(v.y).toBeLessThan(0.6);
  });

  it('runs the windows along the whole back, up to their height, straight behind the wall', () => {
    const frame = placed.find((q) => q.p.row === 'far');
    if (!frame) throw new Error('no window frame');
    const b = box(frame.pts);
    expect(b.x0).toBeLessThan(0);
    expect(b.x1).toBeGreaterThan(VIEW.w);
    expect(b.y0).toBeLessThan(5);
    for (const v of frame.pts) {
      expect(v.z).toBeGreaterThan(WINDOW_Z - 0.05);
      expect(v.z).toBeLessThan(plan.back + 0.1);
    }
    expect(Math.max(...frame.pts.map((v) => v.y))).toBeGreaterThan(WINDOW_TOP);
  });

  it('shows at least two thirds of every tent, clear of the HUD', () => {
    for (const [name, piece] of Object.entries(tents)) {
      const pts = pointsOf(piece);
      const seen = pts.filter((v) => {
        const s = projectPoint(pose, v);
        return (
          s.x > 0 &&
          s.x < VIEW.w &&
          s.y > 0 &&
          s.y < VIEW.h &&
          !HUD.some(([x0, y0, x1, y1]) => s.x > x0 && s.x < x1 && s.y > y0 && s.y < y1)
        );
      });
      expect(seen.length / pts.length, name).toBeGreaterThan(0.67);
      const b = box(pts);
      const shown = Math.min(b.x1, VIEW.w) - Math.max(b.x0, 0);
      expect(shown / (b.x1 - b.x0), name).toBeGreaterThan(0.67);
    }
  });

  it("keeps the startup's word and the whole sleepwalker inside the left edge", () => {
    const { startup } = plan.tents;
    for (const s of [-1, 1]) {
      // Half the word's width, on the front of the dome.
      const at = { x: startup.x + s * 0.63, y: 0.85, z: startup.z + 0.45 };
      const { x } = projectPoint(pose, at);
      expect(x).toBeGreaterThan(10);
      expect(x).toBeLessThan(92);
    }
    const { x0, x1, z } = plan.walk;
    for (const [x, side] of [
      [x0, -1],
      [x1, 1],
    ] as const)
      for (const y of [0, 1.2]) {
        const s = projectPoint(pose, { x: x + side * 0.42, y, z });
        expect(s.x).toBeGreaterThan(48);
        expect(s.x).toBeLessThan(132);
      }
  });

  it('seats the campers beside the level, whole and clear of the HUD', () => {
    for (const { x, z } of plan.campers) {
      expect(x + 0.35 < plan.left || x - 0.35 > plan.right, `${x}`).toBe(true);
      for (const [dx, y, dz] of [
        [-0.33, 0, 0.3],
        [0.33, 0, 0.3],
        [-0.2, 0.95, 0],
        [0.2, 0.95, 0],
      ] as const) {
        const s = projectPoint(pose, { x: x + dx, y, z: z + dz });
        expect(s.x).toBeGreaterThan(0);
        expect(s.x).toBeLessThan(VIEW.w);
        expect(s.y).toBeLessThan(619);
      }
    }
  });

  it('keeps the den and the judges together in the front corner, clear of the HUD', () => {
    for (const piece of [internsDen, denSign, judgesTable, momJudge, trophyCat]) {
      const b = box(pointsOf(piece));
      expect(b.x0).toBeGreaterThan(1080);
      expect(b.x1).toBeLessThan(VIEW.w);
      expect(b.y0).toBeGreaterThan(575);
      for (const [x0, y0, x1, y1] of HUD)
        expect(b.x1 <= x0 || b.x0 >= x1 || b.y1 <= y0 || b.y0 >= y1).toBe(true);
    }
  });
});
