import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { getTile } from '../../../sim/level';
import { DESIGN_SPRINT } from '../../../sim/levels';
import { projectPoint } from '../../projection';
import {
  cutterTable,
  filmLamp,
  flatTree,
  giantSign,
  offcut,
  boardRoll,
  onSign,
  SIGN_LETTERS,
} from '../setDressing/designSprint';
import { SCENES } from '.';
import { designSprintPlan, designSprintScene } from './designSprint';
import { scenePose } from './downTheHall';
import { GROUND, type ScenePiece } from './types';

const map = DESIGN_SPRINT.map;
const VIEW = { w: 1440, h: 810 };
/** Screen rectangles the HUD covers at 1440×810, with this level's three order cards. */
const HUD: readonly (readonly [number, number, number, number])[] = [
  [0, 0, 690, 140],
  [0, 755, 135, 810],
  [1320, 755, 1440, 810],
  [1370, 0, 1440, 60],
  [14, 619, 218, 734],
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

describe('designSprintScene', () => {
  const scene = designSprintScene(map);
  const pose = scenePose(map);
  const plan = designSprintPlan(map);
  if (!plan) throw new Error('no plan');
  const placed = scene.pieces.map((p) => ({ p, pts: worldPoints(p) }));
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
  const clear = (b: ReturnType<typeof box>) =>
    HUD.every(([x0, y0, x1, y1]) => b.x1 <= x0 || b.x0 >= x1 || b.y1 <= y0 || b.y0 >= y1);

  it("is the design sprint level's scene, the same every time", () => {
    expect(SCENES['design-sprint']).toBe(designSprintScene);
    expect(designSprintScene(map)).toEqual(scene);
  });

  it('fills the top of the frame with the paper from 600 to 1300 px, hanging behind the hall', () => {
    const { x0, x1, back, high, cut } = plan.paper;
    expect(back).toBeCloseTo(plan.back - 5.5);
    const y = GROUND + high;
    expect(projectPoint(pose, { x: x0, y, z: back }).x).toBeLessThan(600);
    expect(projectPoint(pose, { x: (x0 + x1) / 2, y, z: back }).y).toBeLessThan(0);
    // Down its right edge, as far as the frame's top shows it.
    for (let h = 0; h < high; h += 0.2) {
      const s = projectPoint(pose, { x: x1, y: GROUND + h, z: back });
      if (s.y > 0) expect(s.x).toBeGreaterThan(1300);
    }
    expect(cut.x).toBeGreaterThan(plan.right);
  });

  it('runs the paper out in front of the slab, its cut edge in the frame', () => {
    const edge = projectPoint(pose, { x: 4, y: GROUND, z: plan.paper.front });
    expect(edge.y).toBeGreaterThan(755);
    expect(edge.y).toBeLessThan(VIEW.h - 15);
  });

  it("stands nothing on the level's floor", () => {
    for (const { p, pts } of placed) {
      const hit = pts.find(
        (v) =>
          v.y > GROUND + 0.05 &&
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
        if (v.z > plan.front && v.x > plan.left && v.x < plan.right)
          expect(v.y - GROUND).toBeLessThan(0.6);
  });

  it('keeps the designers a tile from the room, whole and in the frame', () => {
    const people = Object.entries(plan.people);
    expect(people.length).toBeLessThanOrEqual(11);
    for (const [name, { x, z }] of people) {
      for (let tx = 0; tx < map.width; tx++)
        for (let tz = 0; tz < map.height; tz++)
          if (solid(tx, tz)) {
            const dx = Math.max(0, Math.abs(x - tx) - 0.5);
            const dz = Math.max(0, Math.abs(z - tz) - 0.5);
            expect(Math.hypot(dx, dz), `${name} by ${tx}, ${tz}`).toBeGreaterThanOrEqual(1);
          }
      for (const y of [GROUND, GROUND + 1.25]) {
        const s = projectPoint(pose, { x, y, z });
        expect(s.x, name).toBeGreaterThan(20);
        expect(s.x, name).toBeLessThan(VIEW.w - 20);
        expect(s.y, name).toBeGreaterThan(0);
      }
    }
  });

  it('shows all five letters of the giant sign, right of the order cards and above the stations', () => {
    const at = placed.find((q) => q.p.piece === giantSign)?.p.at;
    if (!at) throw new Error('no sign');
    expect(SIGN_LETTERS.map((l) => l.ch).join('')).toBe('YOTTA');
    // The back row's props stand up to about 1.5 over their tiles' back edge.
    const stations = projectPoint(pose, { x: 10, y: 1.5, z: plan.back - 0.5 }).y;
    for (const l of SIGN_LETTERS) {
      const half = (l.size * l.stretch * 4) / 6 / 2 + 0.12;
      for (const [u, v] of [
        [l.x - half, l.y - 0.12],
        [l.x + half, l.y - 0.12],
        [l.x - half, l.y + l.size + 0.12],
        [l.x + half, l.y + l.size + 0.12],
      ] as const) {
        const [x, y, z] = onSign(u, v, 0.07).at;
        const s = projectPoint(pose, { x: at.x + x, y: at.y + y, z: at.z + z });
        expect(s.x, l.ch).toBeGreaterThan(700);
        expect(s.x, l.ch).toBeLessThan(VIEW.w);
        expect(s.y, l.ch).toBeGreaterThan(20);
        expect(s.y, l.ch).toBeLessThan(stations);
      }
    }
  });

  it('keeps the back row calm: nobody behind the traffic lights, and the sign clear of the wall', () => {
    for (const [name, { x, z }] of Object.entries(plan.people)) {
      const foot = projectPoint(pose, { x, y: GROUND, z });
      if (foot.y < 260) expect(foot.x, name).toBeGreaterThan(1150);
    }
    expect(plan.back - 0.5 - plan.sign.z).toBeGreaterThan(1.8);
  });

  it('leaves room for the sunset sheet in front of the sky and behind the sun', () => {
    const { sunset, paper } = plan;
    expect(sunset.z - paper.back).toBeCloseTo(0.25);
    expect(sunset.z).toBeLessThan(plan.back - 4.95);
    expect(projectPoint(pose, { x: 9, y: sunset.top, z: sunset.z }).y).toBeLessThan(0);
    for (const { p, pts } of placed)
      if (p.row === 'near')
        for (const v of pts)
          if (v.y > sunset.foot && v.x > sunset.x0 && v.x < sunset.x1)
            expect(v.z).toBeGreaterThan(sunset.z);
  });

  it('keeps the story props clear of the HUD', () => {
    for (const piece of [giantSign, filmLamp, cutterTable, boardRoll]) {
      const hit = placed.find((q) => q.p.piece === piece);
      if (!hit) throw new Error('missing piece');
      const b = box(hit.pts);
      // The sign's left post may touch the cards; its board may not.
      if (piece === giantSign) b.x0 += 40;
      expect(clear(b)).toBe(true);
    }
    // The offcut lies under the player list, which is hidden by default, but never under the score.
    const sheet = placed.find((q) => q.p.piece === offcut);
    if (!sheet) throw new Error('missing offcut');
    const b = box(sheet.pts);
    expect(b.x0).toBeGreaterThan(135);
    expect(b.y1).toBeLessThan(765);
    for (const { p, pts } of placed) if (p.piece === flatTree) expect(clear(box(pts))).toBe(true);
  });
});
