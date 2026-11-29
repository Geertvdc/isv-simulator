import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { type LevelMap, getTile, parseLevelMap } from '../../../sim/level';
import { projectPoint } from '../../projection';
import { STATION_HEIGHT, WALL_HEIGHT } from '../layout';
import { atriumSpan, CAMPUS_GROUND_Y } from '../atrium/levels';
import { SCENES } from '.';
import { atriumPlan, BLOCK_AT, HORIZON_Y, HUD, LAWN, SUNBEAMS, theAtriumScene } from './theAtrium';
import { scenePose } from './downTheHall';
import { groundModel } from './ground';
import type { ScenePiece } from './types';
import * as at from '../setDressing/theAtrium';
import * as canal from '../setDressing/canal';
import * as suburb from '../setDressing/suburb';
import { carriedBox } from '../setDressing/hypergrowth';

const read = (name: string): LevelMap =>
  parseLevelMap(readFileSync(new URL(`../../../../maps/${name}`, import.meta.url), 'utf8'));
const map = read('level-13-the-atrium.txt');

const GROUND = -0.463;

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

/** Whether world point (x, z) lies over one of the level's own (non-void) tiles. */
function onSlab(x: number, z: number, inset = 0.02): boolean {
  const tx = Math.round(x);
  const tz = Math.round(z);
  if (Math.abs(x - tx) > 0.5 - inset || Math.abs(z - tz) > 0.5 - inset) return false;
  const tile = getTile(map, tx, tz);
  return tile !== null && tile !== 'void';
}

/** Whether every tile within one of (x, z) is off the level (void or outside the map). */
function aTileFromRoom(x: number, z: number): boolean {
  for (let dx = -1; dx <= 1; dx++)
    for (let dz = -1; dz <= 1; dz++) {
      const t = getTile(map, Math.round(x) + dx, Math.round(z) + dz);
      if (t !== null && t !== 'void') return false;
    }
  return true;
}

/**
 * Screen rectangles the HUD covers at 1440×810: (x0, y0, x1, y1). Kept in
 * step with the scene's, and with the round's HUD (`roundInsets` in
 * `projection.ts` and the DOM overlay).
 */
const HUD_RECTS: Record<string, [number, number, number, number]> = {
  orders: [0, 0, 690, 140],
  legend: [14, 619, 218, 734],
  score: [0, 755, 135, 810],
  timer: [1320, 755, 1440, 810],
  mute: [1370, 0, 1440, 60],
  pause: [600, 765, 840, 810],
};

/** Food and drink pieces from the other scenes: none of them belong here. */
const FOOD = new Set<unknown>([canal.coffeeVan, canal.kegs, canal.flourSacks, suburb.pizzaPile]);

describe('theAtriumScene', () => {
  const scene = theAtriumScene(map);
  const pose = scenePose(map);
  const plan = atriumPlan(map);
  const span = atriumSpan(map);
  if (!span) throw new Error('no atrium');
  const find = (piece: unknown) => scene.pieces.filter((p) => p.piece === piece);
  const one = (piece: unknown) => {
    const p = find(piece)[0];
    if (!p) throw new Error('missing piece');
    return p;
  };
  const screen = (p: ScenePiece) => worldPoints(p).map((v) => projectPoint(pose, v));
  /** The front edge (a tile edge) of the column under x. */
  const frontOf = (x: number) => {
    const f = plan.fronts.find((r) => x >= r.x0 && x <= r.x1);
    return f ? f.z : map.height - 0.5;
  };

  it("is the atrium level's scene", () => {
    expect(SCENES['the-atrium']).toBe(theAtriumScene);
  });

  it('builds the same scene every time', () => {
    expect(theAtriumScene(map)).toEqual(scene);
  });

  it("reads the atrium's strip, the two wings, their fronts and the ship, bin and inbox from the map", () => {
    expect(plan.strip).toEqual(span);
    expect(plan.west.x1).toBeLessThanOrEqual(span.x0);
    expect(plan.east.x0).toBeGreaterThanOrEqual(span.x1);
    expect(plan.east.back).toBeGreaterThan(plan.west.back);
    // West wing, the travelator, the east wing: three runs of front edge.
    expect(plan.fronts.map((f) => f.z)).toEqual([9.5, 10.5, 11.5]);
    for (const f of plan.fronts) {
      expect(f.x1 <= span.x0 || f.x0 >= span.x1).toBe(true);
      for (let x = f.x0 + 0.5; x < f.x1; x++) {
        expect(getTile(map, x, f.z - 0.5), `${x}`).not.toBe('void');
        expect(getTile(map, x, f.z + 0.5) ?? 'void').toBe('void');
      }
    }
    expect(plan.ship.length).toBeGreaterThan(0);
    expect(plan.bin.length).toBeGreaterThan(0);
    expect(plan.inbox.length).toBeGreaterThan(0);
  });

  it("keeps the atrium's strip clear: no piece, no person, no ground in it", () => {
    for (const p of scene.pieces)
      for (const v of worldPoints(p))
        expect(
          v.x > span.x0 + 0.01 && v.x < span.x1 - 0.01,
          `piece at ${p.at.x.toFixed(2)}, ${p.at.z.toFixed(2)}`,
        ).toBe(false);
    for (const person of scene.people)
      expect(person.at.x > span.x0 - 0.3 && person.at.x < span.x1 + 0.3).toBe(false);
    for (const g of scene.ground)
      expect(g.x1 <= span.x0 + 1e-6 || g.x0 >= span.x1 - 1e-6).toBe(true);
  });

  it("keeps the sunbeams' patch behind the atrium free of tall pieces", () => {
    for (const p of scene.pieces)
      for (const v of worldPoints(p)) {
        if (v.x < span.x1 || v.x > SUNBEAMS.x1 || v.z < SUNBEAMS.z0 || v.z > SUNBEAMS.z1) continue;
        expect(
          v.y - CAMPUS_GROUND_Y,
          `piece at ${p.at.x.toFixed(2)}, ${p.at.z.toFixed(2)}`,
        ).toBeLessThan(SUNBEAMS.high);
      }
  });

  it("stands nothing on the level's slab", () => {
    for (const p of scene.pieces) {
      const low = worldPoints(p).filter(
        (v) => v.y > GROUND - 0.005 && v.y - GROUND < WALL_HEIGHT + 0.45,
      );
      const hit = low.find((v) => onSlab(v.x, v.z));
      expect(hit, `piece at ${p.at.x.toFixed(2)}, ${p.at.z.toFixed(2)}`).toBeUndefined();
    }
    for (const person of scene.people) expect(onSlab(person.at.x, person.at.z, -0.3)).toBe(false);
  });

  it('stands the outside on the lawn a storey down, and the horizon under it', () => {
    expect(LAWN).toBeCloseTo(CAMPUS_GROUND_Y - GROUND);
    expect(scene.horizonY).toBe(HORIZON_Y);
    expect(HORIZON_Y).toBeLessThan(LAWN - 1);
    for (const g of scene.ground) {
      expect(scene.painters?.[g.kind], g.kind).toBeDefined();
      expect(g.y).toBeCloseTo(LAWN);
    }
  });

  it('covers all the ground the camera sees outside the strip with lawn, lake and paths', () => {
    for (let x = -8; x <= 30; x += 0.5)
      for (let z = -12; z <= 14; z += 0.5) {
        if (x > span.x0 && x < span.x1) continue;
        expect(
          scene.ground.some((g) => x >= g.x0 && x <= g.x1 && z >= g.z0 && z <= g.z1),
          `${x}, ${z}`,
        ).toBe(true);
      }
  });

  it("builds the wings' ground floor under every front edge, down to the lawn", () => {
    for (const f of plan.fronts) {
      const facade = scene.pieces.find(
        (p) => Math.abs(p.at.x - f.x0) < 1e-6 && Math.abs(p.at.z - f.z - 0.02) < 1e-6,
      );
      expect(facade, `${f.x0}`).toBeDefined();
      if (!facade) continue;
      const ys = worldPoints(facade).map((v) => v.y);
      expect(Math.min(...ys)).toBeCloseTo(CAMPUS_GROUND_Y, 1);
      expect(Math.max(...ys)).toBeLessThan(GROUND + 0.03);
    }
  });

  it('keeps everything in front of the level low (under the slab), and nobody there', () => {
    for (const p of scene.pieces)
      for (const v of worldPoints(p)) {
        if (v.x < -0.5 || v.x > map.width - 0.5) continue;
        if (v.z <= frontOf(v.x) + 0.01) continue;
        expect(v.y, `piece at ${p.at.x.toFixed(2)}, ${p.at.z.toFixed(2)}`).toBeLessThan(
          GROUND + 0.03,
        );
      }
    for (const person of scene.people) {
      if (person.at.x < -0.5 || person.at.x > map.width - 0.5) continue;
      expect(person.at.z).toBeLessThan(frontOf(person.at.x));
    }
  });

  it('keeps the story props out from under the HUD', () => {
    for (const p of scene.pieces) {
      if (p.row === 'far') continue;
      const shown = screen(p);
      for (const [hud, [x0, y0, x1, y1]] of Object.entries(HUD_RECTS)) {
        const under = shown.filter((s) => s.x > x0 && s.x < x1 && s.y > y0 && s.y < y1);
        expect(under.length, `${hud}: piece at ${p.at.x.toFixed(2)}, ${p.at.z.toFixed(2)}`).toBe(0);
      }
    }
    expect(HUD.length).toBe(Object.keys(HUD_RECTS).length);
  });

  it('keeps its campus people small, grey, busy, a tile from the room and out from under the HUD', () => {
    expect(scene.people.length).toBeGreaterThanOrEqual(6);
    for (const person of scene.people) {
      expect(person.pose).not.toBe('idle');
      expect(aTileFromRoom(person.at.x, person.at.z), `person at ${person.at.x}`).toBe(true);
      expect(person.grey ?? 0).toBeGreaterThanOrEqual(0.3);
      for (const dy of [0, 0.7, 1.3]) {
        const s = projectPoint(pose, { x: person.at.x, y: person.at.y + dy, z: person.at.z });
        for (const [hud, [x0, y0, x1, y1]] of Object.entries(HUD_RECTS))
          expect(s.x > x0 && s.x < x1 && s.y > y0 && s.y < y1, `${hud}: ${person.pose}`).toBe(
            false,
          );
      }
    }
    const poses = new Set(scene.people.map((p) => p.pose));
    for (const p of ['carrying', 'mowing', 'phoning', 'chatting', 'sipping'] as const)
      expect(poses.has(p), p).toBe(true);
  });

  it("swaps the logo on MONOLITH's block behind the east wing: yott lit, a. in a basket, ITH still up, the O on a strap", () => {
    const block = one(at.monolithBlock(at.BLOCK.w, at.BLOCK.d, at.BLOCK.h));
    expect(block.at.z).toBeCloseTo(plan.east.back - BLOCK_AT.back);
    for (const v of worldPoints(block)) expect(v.x).toBeGreaterThan(span.x1 + 0.5);
    const sign = one(at.yottSign);
    expect(sign.hot).toBe(true);
    for (const s of screen(sign)) {
      expect(s.x).toBeGreaterThan(700);
      expect(s.x).toBeLessThan(1370);
      expect(s.y).toBeGreaterThan(0);
      expect(s.y).toBeLessThan(140);
    }
    // Big enough to read: the lit letters over 30 px high.
    const ys = screen(sign).map((s) => s.y);
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(30);
    expect(find(at.crownRack).length).toBe(1);
    expect(at.OLD_WORD).toBe('MONOLITH');
    for (const t of [
      'MONOLITH',
      'YOTTA CAMPUS >',
      'THINK',
      'MONOLITHIC',
      'MAIL ROOM',
      'RELEASES',
      'MOVING IN',
    ])
      expect(at.spellable(t), t).toBe(true);
    const baskets = find(at.pickerBasket);
    expect(baskets.map((b) => b.variant).sort()).toEqual([0, 1]);
    for (const b of baskets) expect(b.alive).toBe('sway');
    // The a. on its way up, just under its slot.
    const a = baskets.find((b) => b.variant === 0);
    if (!a) throw new Error('no a');
    expect(a.hot).toBe(true);
    expect(Math.abs(a.at.x - (sign.at.x + at.slotX(at.A_SLOT)))).toBeLessThan(0.4);
    expect(one(at.dangleO).alive).toBe('sway');
    expect(find(at.monolithBlock(at.BLOCK.w, at.BLOCK.d, at.BLOCK.h)).length).toBe(1);
  });

  it('dresses the logo site: 8+ distinct story props behind the east wing, a living foreman', () => {
    const behind = scene.pieces.filter(
      (p) => p.at.z < plan.east.back && p.at.x > span.x1 && p.at.x < plan.east.x1 + 0.5,
    );
    const kinds = new Set(behind.map((p) => p.piece));
    for (const k of [
      at.fallenL,
      at.letterCrate,
      at.laidLetters,
      at.palletO,
      at.siteCones,
      at.foreman,
      at.groundCrew,
      at.pickerTrailer,
      at.crownRack,
      at.yottSign,
      at.pickerBasket,
      at.dangleO,
    ])
      expect(kinds.has(k)).toBe(true);
    expect(kinds.size).toBeGreaterThanOrEqual(14);
    expect(one(at.foreman).alive).toBe('pace');
  });

  it('keeps the trees and the logo site off the stations on screen', () => {
    const STATIONS = new Set(['keyboard', 'testBench', 'pipeline', 'bugQueue', 'review', 'merge']);
    const rects: [number, number, number, number][] = [];
    for (let z = 0; z < map.height; z++)
      for (let x = 0; x < map.width; x++) {
        if (!STATIONS.has(getTile(map, x, z) ?? 'void')) continue;
        const pts = [];
        for (const dx of [-0.5, 0.5])
          for (const dz of [-0.5, 0.5])
            for (const y of [0, STATION_HEIGHT + 0.15])
              pts.push(projectPoint(pose, { x: x + dx, y, z: z + dz }));
        const xs = pts.map((p) => p.x);
        const ys = pts.map((p) => p.y);
        rects.push([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]);
      }
    const site = scene.pieces.filter(
      (p) =>
        p.piece === at.autumnTree ||
        (p.at.z < plan.east.back - 1 && p.at.x > span.x1 && p.piece !== at.leafPile),
    );
    expect(site.length).toBeGreaterThan(20);
    for (const p of site)
      for (const s of screen(p))
        for (const [x0, y0, x1, y1] of rects)
          expect(
            s.x > x0 && s.x < x1 && s.y > y0 && s.y < y1,
            `piece at ${p.at.x.toFixed(2)}, ${p.at.z.toFixed(2)}`,
          ).toBe(false);
  });

  it('keeps the outside greyed so the stations stay the most saturated things', () => {
    const sat = (c: number) => {
      const r = (c >> 16) & 255;
      const g = (c >> 8) & 255;
      const b = c & 255;
      return (Math.max(r, g, b) - Math.min(r, g, b)) / Math.max(r, g, b);
    };
    for (const c of at.AUTUMN) expect(sat(c), c.toString(16)).toBeLessThan(0.56);
  });

  it('marks the people nearest the room as campus: a hard hat and hi-vis at the dock, beanies by the lake', () => {
    const near = (piece: unknown, pose: string) =>
      find(piece).some((p) =>
        scene.people.some(
          (q) => q.pose === pose && Math.hypot(q.at.x - p.at.x, q.at.z - p.at.z) < 0.1,
        ),
      );
    expect(near(at.hardHat, 'carrying')).toBe(true);
    expect(near(at.hiVis, 'carrying')).toBe(true);
    expect(near(at.beanie, 'phoning')).toBe(true);
    expect(near(at.beanie, 'sipping')).toBe(true);
    for (const hat of [...find(at.hardHat), ...find(at.beanie)]) {
      const q = scene.people.find((p) => Math.hypot(p.at.x - hat.at.x, p.at.z - hat.at.z) < 0.1);
      expect(q?.grey ?? 0).toBeGreaterThanOrEqual(0.45);
      expect(hat.at.y).toBeCloseTo(q?.at.y ?? Infinity);
    }
  });

  it('runs the mail room behind the west wing, its belt up to the inbox', () => {
    const inbox = plan.inbox;
    const x = inbox.reduce((s, t) => s + t.x, 0) / inbox.length;
    const room = scene.pieces.find((p) => p.at.z < plan.west.back && Math.abs(p.at.x - x) < 0.01);
    expect(room).toBeDefined();
    const belts = scene.pieces.filter((p) =>
      worldPoints(p).some((v) => Math.abs(v.z - (plan.west.back - 0.06)) < 0.06),
    );
    expect(belts.length).toBeGreaterThanOrEqual(1);
  });

  it('ships releases from the dock under the ship: a chute down to the van, a parcel carried across', () => {
    const z = plan.ship.reduce((s, t) => s + t.z, 0) / plan.ship.length;
    const chute = scene.pieces.find(
      (p) => p.at.x < plan.west.x0 && Math.abs(p.at.z - z) < 0.3 && p.piece !== at.yottaVan,
    );
    expect(chute).toBeDefined();
    if (chute) {
      const top = worldPoints(chute).reduce((m, v) => (v.x > m.x ? v : m));
      expect(top.x).toBeGreaterThan(plan.west.x0 - 0.15);
      expect(top.y).toBeGreaterThan(0);
    }
    const van = one(at.yottaVan);
    expect(Math.abs(van.at.z - z)).toBeLessThan(1);
    expect(scene.people.some((p) => p.pose === 'carrying' && Math.abs(p.at.z - z) < 1.2)).toBe(
      true,
    );
    expect(find(carriedBox).length).toBe(1);
    const bin = plan.bin[0];
    if (!bin) throw new Error('no bin');
    expect(Math.abs(one(at.merchSkip).at.z - bin.z)).toBeLessThan(0.5);
  });

  it('puts the lake on the right: water past the lakeside path, a jetty, ducks, the shuttle', () => {
    const lake = scene.ground.find((g) => g.kind === 'lake');
    if (!lake) throw new Error('no lake');
    expect(lake.x0).toBeGreaterThan(plan.east.x1 + 1);
    expect(find(canal.duck).filter((d) => d.alive === 'bob').length).toBeGreaterThanOrEqual(3);
    expect(one(at.rowBoat).alive).toBe('bob');
    expect(one(at.shuttleBlink).alive).toBe('blink');
    expect(one(at.campusShuttle).at.x).toBeGreaterThan(plan.east.x1 + 0.6);
  });

  it('gives every living piece a body, a tile from the room, and enough of them', () => {
    const alive = scene.pieces.filter((q) => q.alive);
    for (const kind of ['sway', 'pace', 'wisp', 'bob', 'blink'])
      expect(
        alive.some((p) => p.alive === kind),
        kind,
      ).toBe(true);
    expect(alive.length).toBeGreaterThanOrEqual(10);
    for (const p of alive) {
      const { body } = p.piece.model(p.variant);
      expect(body.getAttribute('position').count).toBeGreaterThan(0);
      expect(aTileFromRoom(p.at.x, p.at.z), `alive at ${p.at.x}, ${p.at.z}`).toBe(true);
    }
  });

  it('fills both sides, the back and the front out to the frame', () => {
    const atp = scene.pieces.map((p) => p.at);
    expect(atp.some((p) => p.x < -3)).toBe(true);
    expect(atp.some((p) => p.x > map.width + 2)).toBe(true);
    expect(atp.some((p) => p.z < -6)).toBe(true);
    expect(atp.some((p) => p.z > map.height - 1)).toBe(true);
  });

  it('brings no food or drink', () => {
    for (const p of scene.pieces) expect(FOOD.has(p.piece)).toBe(false);
  });

  it('builds its ground', () => {
    const { body } = groundModel(scene);
    expect(body.getAttribute('position').count).toBeGreaterThan(1000);
    body.dispose();
  });
});
