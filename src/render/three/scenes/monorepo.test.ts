import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { getTile } from '../../../sim/level';
import { MONOREPO } from '../../../sim/levels';
import { projectPoint } from '../../projection';
import { STATION_HEIGHT, WALL_HEIGHT } from '../layout';
import { towerSpans, TOWERS_GROUND_Y } from '../towers/levels';
import * as at from '../setDressing/monorepo';
import { SCENES } from '.';
import { scenePose } from './downTheHall';
import { groundModel } from './ground';
import {
  HORIZON_Y,
  HUD,
  LAWN,
  LAWN_DUSK,
  monorepoPlan,
  monorepoScene,
  YARD_BACK,
} from './monorepo';
import { GROUND, type ScenePiece } from './types';

const map = MONOREPO.map;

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

describe('monorepoScene', () => {
  const scene = monorepoScene(map);
  const pose = scenePose(map);
  const plan = monorepoPlan(map);
  const spans = towerSpans(map);
  if (!spans) throw new Error('no courtyard');
  const placed = scene.pieces.map((p) => ({ p, pts: worldPoints(p) }));
  const name = (p: ScenePiece) => `piece at ${p.at.x.toFixed(2)}, ${p.at.z.toFixed(2)}`;
  const box = (pts: readonly THREE.Vector3[]) => {
    const s = pts.map((v) => projectPoint(pose, v));
    return {
      x0: Math.min(...s.map((q) => q.x)),
      x1: Math.max(...s.map((q) => q.x)),
      y0: Math.min(...s.map((q) => q.y)),
      y1: Math.max(...s.map((q) => q.y)),
    };
  };
  const pointsOf = (piece: unknown) => {
    const hit = placed.find((q) => q.p.piece === piece);
    if (!hit) throw new Error('missing piece');
    return hit;
  };
  /** The front edge (a tile edge) of the column under x. */
  const frontOf = (x: number) => (x > plan.link.x0 && x < plan.link.x1 ? plan.link.z : plan.towers);

  it("is the monorepo level's scene, the same every time", () => {
    expect(SCENES.monorepo).toBe(monorepoScene);
    expect(monorepoScene(map)).toEqual(scene);
  });

  it('reads the towers, the link and the gate from the map', () => {
    expect(plan.yard).toEqual({
      x0: spans.yard.x0,
      x1: spans.yard.x1,
      z0: spans.yard.y0,
      z1: spans.yard.y1,
    });
    expect(plan.towers).toBe(map.height - 0.5);
    expect(plan.link.z).toBe(plan.towers - 1);
    expect(plan.link.x0).toBeLessThan(plan.seam);
    expect(plan.link.x1).toBeGreaterThan(plan.seam);
    expect(plan.gate).toBe(plan.seam);
  });

  it("stands nothing on the level's slab", () => {
    for (const { p, pts } of placed) {
      const hit = pts.find(
        (v) =>
          v.y > GROUND + 0.03 &&
          Math.abs(v.x - Math.round(v.x)) < 0.48 &&
          Math.abs(v.z - Math.round(v.z)) < 0.48 &&
          solid(Math.round(v.x), Math.round(v.z)),
      );
      expect(hit, name(p)).toBeUndefined();
    }
  });

  it('keeps out of the courtyard', () => {
    const { x0, x1, z1 } = plan.yard;
    for (const { p, pts } of placed)
      expect(
        pts.some((v) => v.x > x0 + 0.03 && v.x < x1 - 0.03 && v.z > YARD_BACK && v.z < z1),
        name(p),
      ).toBe(false);
    for (const g of scene.ground)
      expect(g.x1 <= x0 || g.x0 >= x1 || g.z1 <= YARD_BACK || g.z0 >= z1, g.kind).toBe(true);
  });

  it('lays a dark campus two storeys down, everywhere but the courtyard, over a lower horizon', () => {
    expect(LAWN).toBeCloseTo(TOWERS_GROUND_Y - GROUND);
    expect(scene.horizonY).toBe(HORIZON_Y);
    expect(HORIZON_Y).toBeLessThan(LAWN - 1);
    for (const g of scene.ground) {
      expect(scene.painters?.[g.kind], g.kind).toBeDefined();
      expect(g.y).toBeCloseTo(LAWN);
    }
    const lawns = scene.ground.filter((g) => g.kind === 'lawn');
    for (let x = -8; x <= 30; x += 0.5)
      for (let z = -12; z <= 14; z += 0.5) {
        if (x > plan.yard.x0 && x < plan.yard.x1 && z > YARD_BACK && z < plan.link.z) continue;
        expect(
          lawns.some((g) => x >= g.x0 && x <= g.x1 && z >= g.z0 && z <= g.z1),
          `${x}, ${z}`,
        ).toBe(true);
      }
    // Dark, and nowhere near a bright green.
    for (const k of [16, 8, 0]) expect((LAWN_DUSK >> k) & 255).toBeLessThan(0x60);
  });

  it('keeps everything in front of the level low', () => {
    for (const { p, pts } of placed)
      for (const v of pts) {
        if (v.x < plan.left || v.x > plan.right || v.z <= frontOf(v.x) + 0.01) continue;
        if (v.y > 0.6) throw new Error(`${name(p)} is ${v.y.toFixed(2)} high`);
      }
  });

  it('shows both logos and the `main` sign, clear of the HUD', () => {
    const word = placed.filter(({ p }) => p.at.z > plan.link.z && p.at.y > TOWERS_GROUND_Y);
    const inFront = (x0: number, x1: number, minW: number) =>
      word
        .map(({ p, pts }) => ({ p, b: box(pts) }))
        .filter(({ b }) => b.x0 > x0 && b.x1 < x1 && b.x1 - b.x0 > minW);
    const fe = inFront(150, 480, 200);
    const be = inFront(955, 1320, 200);
    expect(fe).toHaveLength(1);
    expect(be).toHaveLength(1);
    expect(be[0]?.p.hot).toBe(true);
    const sign = box(pointsOf(at.mainSign).pts);
    for (const b of [fe[0]?.b, be[0]?.b, sign]) {
      if (!b) throw new Error('no logo');
      expect(b.y1).toBeLessThan(810);
      expect(b.y1 - b.y0).toBeGreaterThan(25);
      for (const [x0, y0, x1, y1] of HUD)
        expect(b.x1 <= x0 || b.x0 >= x1 || b.y1 <= y0 || b.y0 >= y1).toBe(true);
    }
    for (const t of [at.PROMPT, 'main']) expect(at.monoSpellable(t)).toBe(true);
  });

  it('hangs the lettering upright on screen', () => {
    const be = placed.find(({ p }) => p.alive === 'blink' && p.at.z > plan.towers);
    if (!be) throw new Error('no cursor');
    const left = (pts: THREE.Vector3[]) => Math.min(...pts.map((v) => projectPoint(pose, v).x));
    const ys = be.pts.map((v) => v.y);
    const lo = Math.min(...ys);
    const hi = Math.max(...ys);
    const front = Math.max(...be.pts.map((v) => v.z));
    const at0 = be.pts.filter((v) => v.y < lo + 0.001 && v.z > front - 0.001);
    const at1 = be.pts.filter((v) => v.y > hi - 0.001 && v.z > front - 0.001);
    expect(Math.abs(left(at0) - left(at1))).toBeLessThan(1);
  });

  it("raises the back end's core in full view: LEDs in turns, three fans, a mast light", () => {
    const back = placed.filter(({ p }) => p.at.x > plan.yard.x1 && p.at.z < plan.back);
    const kinds = back.map(({ p }) => p.alive);
    expect(kinds.filter((k) => k === 'spin')).toHaveLength(3);
    expect(kinds.filter((k) => k === 'blink')).toHaveLength(at.LED_GROUPS + 1);
    for (const { p, pts } of back.filter(({ p }) => p.alive === 'spin')) {
      const b = box(pts);
      expect(b.y0, name(p)).toBeGreaterThan(80);
      expect(b.y1, name(p)).toBeLessThan(180);
      expect(b.x1).toBeLessThan(1370);
    }
  });

  it('leaves no lawn between the back walls and the cores, and covers no station', () => {
    for (const x of [plan.left + 1, plan.right - 1]) {
      const near = placed.some(
        ({ pts }) =>
          pts.some((v) => v.x <= x && v.z > plan.back - 0.1 && v.z < plan.back) &&
          pts.some((v) => v.x >= x && v.z > plan.back - 0.1 && v.z < plan.back) &&
          pts.some((v) => v.y >= WALL_HEIGHT - 0.1),
      );
      expect(near, `${x}`).toBe(true);
    }
    // Whatever stands nearer to the camera than a station must not reach over it on screen.
    const SKIP = new Set(['wall', 'floor', 'gap', 'void', 'conveyor']);
    for (let z = 0; z < map.height; z++)
      for (let x = 0; x < map.width; x++) {
        const t = getTile(map, x, z);
        if (t === null || SKIP.has(t)) continue;
        const b = box(
          [-0.45, 0.45].flatMap((dx) =>
            [-0.45, 0.45].flatMap((dz) =>
              [0, STATION_HEIGHT].map((y) => new THREE.Vector3(x + dx, y, z + dz)),
            ),
          ),
        );
        for (const { p, pts } of placed) {
          if (p.at.z < z) continue;
          const over = pts.some((v) => {
            if (v.z < z + 0.5 || v.y < 0) return false;
            const s = projectPoint(pose, v);
            return s.x > b.x0 && s.x < b.x1 && s.y > b.y0 && s.y < b.y1;
          });
          expect(over, `${name(p)} over ${t} at ${x}, ${z}`).toBe(false);
        }
      }
  });

  it("lights 5-1's Atrium behind the courtyard, between the order cards and the back end's core", () => {
    const { p } = pointsOf(at.atriumLantern);
    expect(p.at.z).toBeLessThan(YARD_BACK);
    const { w, h, d, ridge } = at.LANTERN;
    const hall = box([
      new THREE.Vector3(p.at.x - w / 2, p.at.y, p.at.z),
      new THREE.Vector3(p.at.x + w / 2, p.at.y + h, p.at.z),
      // The whole roof, to the back of the ridge.
      new THREE.Vector3(p.at.x, p.at.y + h + ridge + 0.04, p.at.z - d / 2 - 0.05),
    ]);
    expect(hall.x0).toBeGreaterThan(690);
    expect(hall.x1).toBeLessThan(915);
    expect(hall.y0).toBeGreaterThan(0);
  });

  it('runs the violet line straight down the seam and out of the frame, `main` beside it', () => {
    const deck = placed.find(({ p }) => p.at.x === plan.seam && p.at.z > plan.link.z);
    if (!deck) throw new Error('no gangway');
    const zs = deck.pts.map((v) => v.z);
    const end = projectPoint(pose, { x: plan.seam, y: GROUND, z: Math.max(...zs) });
    expect(end.y).toBeGreaterThan(810);
    const sign = box(pointsOf(at.mainSign).pts);
    expect(sign.x0).toBeGreaterThan(805);
    expect(sign.x1).toBeLessThan(945);
  });

  it('puts one lit campus building behind the back end, clear of the mute button', () => {
    const halls = placed.filter(({ p }) => p.piece === at.campusHall);
    expect(halls).toHaveLength(1);
    const b = box(halls[0]?.pts ?? []);
    expect(b.x0).toBeGreaterThan(1170);
    expect(b.x1).toBeLessThan(1375);
    expect(b.y0).toBeGreaterThan(10);
    expect(b.y1).toBeLessThan(140);
  });

  it('flies a flag for each tribe outside the towers', () => {
    const fe = pointsOf(at.tribeFlag('fe', -1));
    const be = pointsOf(at.tribeFlag('be', 1));
    expect(Math.max(...fe.pts.map((v) => v.x))).toBeLessThan(plan.left);
    expect(Math.min(...be.pts.map((v) => v.x))).toBeGreaterThan(plan.right);
    for (const f of [fe, be]) {
      expect(f.p.alive).toBe('sway');
      expect(box(f.pts).y0).toBeGreaterThan(140);
    }
  });

  it('keeps blue and green on their own sides of the paths, two storeys down', () => {
    const people = scene.pieces.filter((p) => p.piece === at.tribePerson);
    expect(people.length).toBeGreaterThanOrEqual(4);
    expect(people.length).toBeLessThanOrEqual(8);
    expect(scene.people).toHaveLength(0);
    const paths = scene.ground.filter((g) => g.kind === 'path');
    for (const q of people) {
      expect(q.at.y).toBe(TOWERS_GROUND_Y);
      const path = paths.find(
        (g) => g.x1 - g.x0 < 2 && q.at.x > g.x0 && q.at.x < g.x1 && q.at.z > g.z0,
      );
      if (!path) throw new Error('off the path');
      expect(q.at.x < (path.x0 + path.x1) / 2).toBe(q.variant < 4);
    }
  });

  it('gives every living piece a body, and keeps it a tile from where people play', () => {
    for (const { p } of placed) {
      if (!p.alive) continue;
      expect(p.piece.model(p.variant).body.getAttribute('position').count).toBeGreaterThan(0);
      for (let z = 0; z < map.height; z++)
        for (let x = 0; x < map.width; x++)
          if (getTile(map, x, z) === 'floor')
            expect(Math.hypot(p.at.x - x, p.at.z - z), name(p)).toBeGreaterThan(1);
    }
  });

  it('stays light enough to draw', () => {
    const vertices = placed.reduce((s, { pts }) => s + pts.length, 0);
    const { body } = groundModel(scene);
    const count = body.getAttribute('position').count;
    body.dispose();
    expect(count).toBeGreaterThan(500);
    expect((vertices + count) / 3).toBeLessThan(120_000);
  });
});
