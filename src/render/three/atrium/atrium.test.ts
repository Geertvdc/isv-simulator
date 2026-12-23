import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { type LevelMap, conveyorAt, getTile, parseLevelMap } from '../../../sim/level';
import { LEVEL_LOOKS } from '../../mapLook';
import type { Model } from '../kit';
import { ROOMS } from '../rooms';
import type { RoomPlacement } from '../rooms/types';
import { ATRIUM_CONVEYOR, atriumDrops } from './drops';
import { ATRIUM_FLOOR_Y } from './levels';
import { CROWN_PIVOT, lanePose } from './life';
import { beltBodyModel, prodCrownModel, prodTrunkModel } from './models';
import { atriumCamera, atriumPlan, overPlayGap } from './plan';
import { projectPoint } from '../../projection';

const read = (path: string) => parseLevelMap(readFileSync(path, 'utf8'));
const atrium = read('maps/level-13-the-atrium.txt');
const monorepo = read('maps/level-15-monorepo.txt');

/** Every placement `atriumDrops` makes, by key, with its built model. */
function placements(map: LevelMap): Map<string, { model: Model; at: RoomPlacement[] }> {
  const out = new Map<string, { model: Model; at: RoomPlacement[] }>();
  atriumDrops(map, (key, model, p) => {
    let e = out.get(key);
    if (!e) {
      e = { model: model(), at: [] };
      out.set(key, e);
    }
    e.at.push(p);
  });
  return out;
}

/** Every vertex of `model` placed at `p`, in the world. */
function worldPoints(model: Model, p: RoomPlacement): THREE.Vector3[] {
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(p.at.x, p.at.y, p.at.z),
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.yaw),
    new THREE.Vector3(1, 1, 1),
  );
  const out: THREE.Vector3[] = [];
  for (const g of [model.body, model.glow, model.glass]) {
    const pos = g?.getAttribute('position');
    if (!pos) continue;
    for (let i = 0; i < pos.count; i++)
      out.push(new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(m));
  }
  return out;
}

/** The story pieces down in the lobby: they must stay well under the floor wherever a gap shows them. */
const LOBBY = [
  'rose',
  'rug',
  'desk',
  'plan',
  'derek',
  'wagon',
  'bench',
  'prod',
  'ticket',
  'papers',
  'palm',
];

describe('the atrium', () => {
  const plan = atriumPlan(atrium);
  if (!plan) throw new Error('no atrium');

  it('works out the same atrium every time', () => {
    expect(atriumPlan(atrium)).toEqual(plan);
    const a = [...placements(atrium)].map(([k, v]) => [k, v.at]);
    const b = [...placements(atrium)].map(([k, v]) => [k, v.at]);
    expect(a).toEqual(b);
  });

  it('reads its bridges and windows from the map', () => {
    expect(plan.bridges.map((b) => [b.row, b.kind])).toEqual([
      [3, 'belt'],
      [5, 'skybridge'],
      [7, 'belt'],
      [10, 'travelator'],
    ]);
    // A window behind the map, three between the bridges, the front well.
    expect(plan.windows).toHaveLength(5);
    for (const w of plan.windows) expect(w.see1).toBeGreaterThan(w.see0);
    // The other map with gaps gets its own plan, from its own tiles.
    const other = atriumPlan(monorepo);
    expect(other?.x0).not.toBe(plan.x0);
  });

  it('puts each story piece where a window shows it', () => {
    const s = plan.spots;
    const shown = (z: number) => plan.windows.some((w) => z >= w.see0 - 0.6 && z <= w.see1 + 0.6);
    for (const spot of [
      s.desk,
      s.derek,
      s.rose,
      s.rug,
      s.wagon,
      s.bench,
      ...s.tickets,
      ...s.visitors,
    ])
      expect(shown(spot.z), `spot at ${spot.x}, ${spot.z}`).toBe(true);
    for (const spot of [s.tree, s.desk, s.wagon, ...s.visitors]) {
      expect(spot.x).toBeGreaterThan(plan.x0);
      expect(spot.x).toBeLessThan(plan.x1);
    }
  });

  it('keeps the lobby a storey down, never above the lawn', () => {
    expect(plan.floorY).toBe(ATRIUM_FLOOR_Y);
    expect(ATRIUM_FLOOR_Y).toBeLessThanOrEqual(-1.6);
  });

  it('keeps everything in the lobby well under the floor where a gap shows it', () => {
    for (const [key, { model, at }] of placements(atrium)) {
      if (!LOBBY.includes(key.replace('atrium:', ''))) continue;
      for (const p of at)
        for (const v of worldPoints(model, p))
          if (overPlayGap(atrium, v.x, v.z)) expect(v.y, key).toBeLessThan(-0.7);
    }
  });

  it('never lets Prod over a play tile above 0.7 under the floor', () => {
    const tree = plan.spots.tree;
    const crown = prodCrownModel();
    const trunk = prodTrunkModel();
    const pivot = { at: { x: tree.x, y: plan.floorY + CROWN_PIVOT, z: tree.z }, yaw: 0 };
    const foot = { at: { x: tree.x, y: plan.floorY, z: tree.z }, yaw: 0 };
    const points = [...worldPoints(crown, pivot), ...worldPoints(trunk, foot)];
    for (const v of points) {
      const t = getTile(atrium, Math.round(v.x), Math.round(v.z));
      if (t !== null && t !== 'void') expect(v.y).toBeLessThan(-0.7);
    }
    // It crowns over the floor's level, behind the map.
    expect(points.reduce((top, v) => Math.max(top, v.y), -Infinity)).toBeGreaterThan(1.2);
  });

  it("keeps Prod's crown out from under the order cards", () => {
    const tree = plan.spots.tree;
    const pose = atriumCamera(atrium);
    const pivot = { at: { x: tree.x, y: plan.floorY + CROWN_PIVOT, z: tree.z }, yaw: 0 };
    for (const v of worldPoints(prodCrownModel(), pivot)) {
      const s = projectPoint(pose, v);
      if (s.y < 140) expect(s.x).toBeGreaterThan(690);
    }
  });

  it('keeps railings on gap edges no higher than 0.4, the travelator balustrade no higher than 0.6', () => {
    const all = placements(atrium);
    for (const [key, limit] of [
      ['atrium:railing', 0.4],
      ['atrium:balustrade', 0.6],
      ['atrium:newel', 0.6],
    ] as const) {
      const e = all.get(key);
      expect(e, key).toBeDefined();
      for (const p of e?.at ?? [])
        for (const v of worldPoints(
          e?.model ?? { body: new THREE.BufferGeometry(), glow: null, glass: null },
          p,
        ))
          expect(v.y, key).toBeLessThanOrEqual(limit + 1e-6);
    }
    // One railing per gap edge on floor, as the plain drops had.
    expect(all.get('atrium:railing')?.at.length).toBe(plan.railings.length);
  });

  it("gives each belt run a tail and a head, and keeps a belt's body under a ticket", () => {
    for (const c of atrium.conveyors) {
      const kind = ATRIUM_CONVEYOR.kind(atrium, c.x, c.y);
      const back = conveyorAt(atrium, c.x - c.dir.x, c.y - c.dir.y);
      if (!back) expect(kind.startsWith('tail')).toBe(true);
      // The camera sees the side facing the front.
      expect(kind.endsWith(c.dir.x > 0 ? ':-1' : ':1')).toBe(true);
    }
    for (const end of [-1, 0, 1] as const) {
      const body = beltBodyModel(end, 1);
      const top = worldPoints(body, { at: { x: 0, y: 0, z: 0 }, yaw: 0 });
      expect(Math.max(...top.map((v) => v.y))).toBeLessThanOrEqual(0.6);
    }
  });

  it('moves the robots along their lanes, out and back', () => {
    for (const lane of plan.spots.lanes) {
      for (let t = 0; t < lane.period * 2; t += 0.37) {
        const p = lanePose(lane, t);
        expect(p.x).toBeGreaterThanOrEqual(lane.xa - 1e-6);
        expect(p.x).toBeLessThanOrEqual(lane.xb + 1e-6);
        expect(Math.abs(p.dz)).toBeLessThan(0.3);
      }
      expect(lanePose(lane, 1.2)).toEqual(lanePose(lane, 1.2));
    }
  });

  it('keeps its drops, belts and travelators off Monorepo, the other level with gaps', () => {
    const look = LEVEL_LOOKS['monorepo'];
    expect(look).toBeDefined();
    const dressing = look ? ROOMS[look.walls] : undefined;
    expect(dressing).toBeDefined();
    expect(dressing).not.toBe(ROOMS.campus);
    expect(dressing?.conveyor).not.toBe(ATRIUM_CONVEYOR);
    expect(ROOMS.campus?.conveyor).toBe(ATRIUM_CONVEYOR);
  });
});
