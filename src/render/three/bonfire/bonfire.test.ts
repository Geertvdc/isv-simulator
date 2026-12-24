import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { REORG_WARNING_TICKS } from '../../../sim/balance';
import { getTile } from '../../../sim/level';
import { GARAGE, HACKATHON } from '../../../sim/levels';
import { projectPoint } from '../../projection';
import type { Model } from '../kit';
import { STATION_HEIGHT, facingYaw } from '../layout';
import { scenePose } from '../scenes/downTheHall';
import { atmosphereFor, dayLight } from '../atmosphere';
import { BONFIRE_CONVEYOR, bonfireDrops } from './drops';
import { CELL_H, CELL_W, SWITCH_TICKS, asideAt, pixelAt, playingAt } from './flames';
import { FIRE_TOP, PIT_FLOOR_Y, hallSpans } from './levels';
import { beltKind, lettersModel, monitorMatrix, pileModel, screensGeometry } from './models';
import { FOLD_TICKS, LEAF, LEAVES, STACK, SWING, laneShut, leavesAt, shutBy } from './motion';
import { GLOW_REACH, HERO, SPARKS, firePlan, glowAt, shareAt, sparkAt } from './plan';

const { map } = HACKATHON;
const plan = firePlan(map);
const spans = hallSpans(map);
if (!plan || !spans) throw new Error('no fire');
const pose = scenePose(map);

function vertices(...geometries: (THREE.BufferGeometry | null)[]): THREE.Vector3[] {
  const out: THREE.Vector3[] = [];
  for (const g of geometries) {
    const pos = g?.getAttribute('position');
    if (!pos) continue;
    for (let i = 0; i < pos.count; i++) out.push(new THREE.Vector3().fromBufferAttribute(pos, i));
  }
  return out;
}
const all = (m: Model) => vertices(m.body, m.glow, m.glass);
const pile = [...all(pileModel(plan)), ...vertices(screensGeometry(plan))];

describe('the bonfire', () => {
  it('is there only on a map with a pit, the same every time', () => {
    expect(firePlan(GARAGE.map)).toBeNull();
    expect(firePlan(map)).toEqual(plan);
    const keys: string[] = [];
    bonfireDrops(map, (key) => keys.push(key));
    expect(keys).toEqual(['bonfire:pit', 'bonfire:pile', 'bonfire:letters']);
    bonfireDrops(GARAGE.map, (key) => keys.push(key));
    expect(keys).toHaveLength(3);
  });

  it('is a pile of 14 to 20 monitors with the biggest in the middle', () => {
    expect(plan.monitors.length).toBeGreaterThanOrEqual(14);
    expect(plan.monitors.length).toBeLessThanOrEqual(20);
    const hero = plan.monitors[HERO];
    for (const m of plan.monitors)
      expect(m.w * m.h).toBeLessThanOrEqual((hero?.w ?? 0) * (hero?.h ?? 0));
  });

  it('stays in the pit and under its top', () => {
    const { pit } = plan;
    for (const v of pile) {
      expect(v.y).toBeLessThanOrEqual(FIRE_TOP);
      expect(v.x).toBeGreaterThan(pit.x0);
      expect(v.x).toBeLessThan(pit.x1);
      expect(v.z).toBeGreaterThan(pit.y0);
      expect(v.z).toBeLessThan(pit.y1);
    }
  });

  it('narrows from its foot to its tip', () => {
    const half = (from: number, to: number) => {
      let w = 0;
      for (const v of pile)
        if (v.y >= from && v.y < to) w = Math.max(w, Math.abs(v.x - plan.middle.x));
      return w;
    };
    const widths = [half(PIT_FLOOR_Y, 0), half(0.6, 0.9), half(1.1, 1.35), half(1.45, 2)];
    widths.slice(1).forEach((w, i) => {
      expect(w).toBeLessThan(widths[i] ?? 0);
    });
    expect(widths[0]).toBeGreaterThan(1.5);
    expect(widths[3]).toBeLessThan(0.4);
  });

  it('never covers the belt behind it, nor the belts beside it', () => {
    const { pit } = plan;
    for (const v of pile) {
      const p = projectPoint(pose, v);
      const behind = projectPoint(pose, { x: v.x, y: STATION_HEIGHT, z: pit.y0 });
      expect(p.y).toBeGreaterThan(behind.y);
      // The side belts' inner top edges, at the same height on the screen.
      const at = (x: number) => {
        const a = projectPoint(pose, { x, y: STATION_HEIGHT, z: pit.y0 });
        const b = projectPoint(pose, { x, y: STATION_HEIGHT, z: pit.y1 });
        return a.x + ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y);
      };
      expect(p.x).toBeGreaterThan(at(pit.x0));
      expect(p.x).toBeLessThan(at(pit.x1));
    }
  });

  it('leaves the name on the belt clear of its tip', () => {
    let right = -Infinity;
    for (const v of all(lettersModel(plan))) right = Math.max(right, projectPoint(pose, v).x);
    const low = projectPoint(pose, { x: 10, y: 0.25, z: plan.pit.y0 }).y;
    for (const v of pile) {
      const p = projectPoint(pose, v);
      if (p.y < low) expect(p.x).toBeGreaterThan(right);
    }
  });

  it('turns most of its screens to the camera', () => {
    const seen = plan.monitors.filter((m) => {
      const out = new THREE.Vector3(0, 0, 1).transformDirection(monitorMatrix(m));
      return out.dot(new THREE.Vector3(0, Math.sin(0.87), Math.cos(0.87))) > 0.7;
    });
    expect(seen.length).toBeGreaterThanOrEqual(11);
  });

  it('sends its sparks up behind whoever walks in front', () => {
    for (let i = 0; i < SPARKS; i++)
      for (let tick = 0; tick < 400; tick += 7) {
        const s = sparkAt(i, tick);
        expect(s.z).toBeLessThan(0);
        expect(Math.abs(s.x)).toBeLessThan(0.6);
        expect(s.s).toBeGreaterThanOrEqual(0);
      }
  });
});

describe('the video of a fire', () => {
  const mean = (cell: number, tick: number) => {
    let sum = 0;
    for (let y = 0; y < CELL_H; y++)
      for (let x = 0; x < CELL_W; x++) {
        const [r, g, b] = pixelAt(cell, 0.75, tick, 'fire', null, x, y);
        sum += 0.2126 * r + 0.7152 * g + 0.0722 * b;
      }
    return sum / (CELL_W * CELL_H);
  };

  it('is hotter at the bottom, differs per screen and moves', () => {
    const frame = (cell: number, tick: number) =>
      Array.from({ length: CELL_W * CELL_H }, (_, i) =>
        pixelAt(cell, 0.75, tick, 'fire', null, i % CELL_W, Math.floor(i / CELL_W)).join(),
      ).join(' ');
    expect(frame(1, 60)).toBe(frame(1, 60));
    expect(frame(1, 60)).not.toBe(frame(2, 60));
    expect(frame(1, 60)).not.toBe(frame(1, 120));
    for (let cell = 0; cell < 17; cell++) {
      const green = (y: number) => {
        let sum = 0;
        for (let x = 0; x < CELL_W; x++) sum += pixelAt(cell, 0.75, 60, 'fire', null, x, y)[1];
        return sum;
      };
      expect(green(0)).toBeGreaterThan(green(CELL_H - 1));
      expect(mean(cell, 60)).toBeGreaterThan(85);
    }
  });

  it('stays orange: a small pale core at the foot, a dark ember behind the tips', () => {
    let [orange, pale, dark, all] = [0, 0, 0, 0];
    plan.monitors.forEach((m, cell) => {
      for (let tick = 0; tick < 600; tick += 60)
        for (let y = 0; y < CELL_H; y++)
          for (let x = 0; x < CELL_W; x++) {
            const [r, g, b] = pixelAt(cell, m.heat, tick, 'fire', null, x, y);
            all++;
            if (b > 0x60) {
              pale++;
              expect(y).toBeLessThan(CELL_H / 2);
            } else if (r === 255 && g > 0x7c) orange++;
            else if (r < 0x80) dark++;
          }
    });
    expect(orange / all).toBeGreaterThan(0.5);
    expect(pale / all).toBeGreaterThan(0.05);
    expect(pale / all).toBeLessThan(0.16);
    expect(dark / all).toBeGreaterThan(0.06);
  });

  it('shows something else on one screen for a second now and then, never the biggest', () => {
    let ticks = 0;
    for (let tick = 0; tick < 420 * 8; tick++) {
      const a = asideAt(tick, plan.monitors.length);
      if (!a) continue;
      ticks++;
      expect(a.cell).not.toBe(HERO);
      expect(a.cell).toBeLessThan(plan.monitors.length);
    }
    expect(ticks).toBe(70 * 8);
  });

  it('goes blue on every screen after a short stutter, and comes back', () => {
    for (let cell = 0; cell < plan.monitors.length; cell++) {
      expect(playingAt(cell, true, SWITCH_TICKS)).toBe('blue');
      expect(playingAt(cell, true, Infinity)).toBe('blue');
      expect(playingAt(cell, false, SWITCH_TICKS)).toBe('fire');
    }
    expect(playingAt(0, true, 0)).toBe('black');
  });
});

describe('the glow', () => {
  it('is strongest at the pit, gone four tiles out and further toward the camera', () => {
    const { pit } = plan;
    expect(glowAt(pit, pit.x0, 5)).toBeCloseTo(1);
    expect(glowAt(pit, pit.x0 - 2, 5)).toBeLessThan(0.5);
    expect(glowAt(pit, pit.x0 - GLOW_REACH, 5)).toBe(0);
    expect(glowAt(pit, 10, pit.y1 + 2)).toBeGreaterThan(glowAt(pit, 10, pit.y0 - 2));
  });

  it('pales a little at sunrise, as the light does', () => {
    const light = dayLight(atmosphereFor('hackathon'), { from: 3, to: 3, t: 0 });
    expect(shareAt(2)).toBeCloseTo(light.fire);
    expect([shareAt(0), shareAt(1), shareAt(2)]).toEqual([1, 1, 0.8]);
  });
});

describe('the mail belt', () => {
  it('joins every belt to the next and rails off the rest', () => {
    for (const belt of map.conveyors) {
      const yaw = facingYaw(belt.dir);
      const kind = beltKind(map, belt.x, belt.y);
      // Front, back, right and left in its own space, turned the way the map view turns the body.
      const sides = [0, Math.PI, Math.PI / 2, -Math.PI / 2];
      sides.forEach((side, i) => {
        const x = belt.x + Math.round(Math.sin(yaw + side));
        const y = belt.y + Math.round(Math.cos(yaw + side));
        const next = getTile(map, x, y);
        const open = next === 'conveyor' || i === 0;
        expect(kind.charAt(i), `${belt.x},${belt.y} side ${i}`).toBe(open ? 'o' : 'r');
      });
      for (const v of all(BONFIRE_CONVEYOR.model(kind))) {
        expect(Math.max(Math.abs(v.x), Math.abs(v.z))).toBeLessThan(0.51);
        expect(v.y).toBeLessThanOrEqual(STATION_HEIGHT + 0.05);
      }
    }
  });
});

describe('the folding walls', () => {
  const [west = [], east = []] = spans.lanes;

  it('always shut one lane and leave the other open', () => {
    expect([laneShut(map, west, 1), laneShut(map, east, 1)]).toEqual([false, true]);
    expect([laneShut(map, west, 2), laneShut(map, east, 2)]).toEqual([true, false]);
  });

  it('are shut a hair before the tiles are, and out of the way at once after', () => {
    expect(shutBy(false, true, -REORG_WARNING_TICKS)).toBe(0);
    expect(shutBy(false, true, -100)).toBeGreaterThan(0);
    expect(shutBy(false, true, -100)).toBeLessThan(0.1);
    expect(shutBy(false, true, -SWING.to)).toBeCloseTo(1);
    expect(shutBy(false, true, 0)).toBe(1);
    expect(shutBy(true, false, -1)).toBe(1);
    expect(shutBy(true, false, 6)).toBeLessThan(0.35);
    expect(shutBy(true, false, FOLD_TICKS)).toBe(0);
    let last = 0;
    for (let t = -REORG_WARNING_TICKS; t <= 0; t++) {
      const now = shutBy(false, true, t);
      expect(now).toBeGreaterThanOrEqual(last);
      last = now;
    }
  });

  it('fill the lane shut, and stand in at most 0.22 of a tile folded', () => {
    const shut = leavesAt(1);
    expect((shut[LEAVES - 1]?.s ?? 0) + LEAF / 2).toBeCloseTo(west.length);
    for (const leaf of shut) expect(leaf.turn).toBeCloseTo(0);
    expect(STACK).toBeLessThanOrEqual(0.22);
    const folded = leavesAt(0);
    const last = folded[LEAVES - 1];
    expect((last?.s ?? 1) + (last?.thickness ?? 1) / 2).toBeLessThanOrEqual(0.22);
    for (const leaf of folded) expect(Math.abs(leaf.turn)).toBeCloseTo(Math.PI / 2);
  });
});
