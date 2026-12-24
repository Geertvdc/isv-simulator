import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createGame } from '../../../sim/state';
import { HACKATHON } from '../../../sim/levels';
import { hackathonPlan } from '../scenes/hackathon';
import {
  alarmAt,
  hallLife,
  mopAt,
  mugOut,
  nodAt,
  sipAt,
  skyGeometry,
  VIEW,
  walkAt,
} from './hallLife';
import { BAG } from '../setDressing/hackathon';
import { WINDOW_TOP } from './levels';

const map = HACKATHON.map;

/** The mean brightness and color of the sky's vertices at one stage of the night (0, 1 or 2). */
function sky(stage: 0 | 1 | 2) {
  const g = skyGeometry(-9, 30);
  const c = g.getAttribute(`c${stage}`);
  // The gradient comes first: 24 bands of two triangles.
  const n = 24 * 6;
  const sum = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    sum[0] = (sum[0] ?? 0) + c.getX(i) / n;
    sum[1] = (sum[1] ?? 0) + c.getY(i) / n;
    sum[2] = (sum[2] ?? 0) + c.getZ(i) / n;
  }
  g.dispose();
  return { r: sum[0] ?? 0, g: sum[1] ?? 0, b: sum[2] ?? 0 };
}

describe('the windows', () => {
  it('go from deep blue over rose to gold, brighter at each step', () => {
    const [evening, first, sunrise] = [sky(0), sky(1), sky(2)];
    expect(evening.b).toBeGreaterThan(evening.r * 2);
    expect(evening.b).toBeLessThan(0.2);
    expect(first.r).toBeGreaterThan(first.g);
    expect(first.r).toBeGreaterThan(evening.r * 3);
    expect(sunrise.r).toBeGreaterThan(sunrise.b);
    expect(sunrise.r).toBeGreaterThan(first.r);
  });

  it('keep the Atrium and both towers inside the panes, right of the order cards', () => {
    for (const { x, w } of [VIEW.atrium, VIEW.light, VIEW.dark]) {
      expect(x - w / 2).toBeGreaterThanOrEqual(15);
      expect(x + w / 2).toBeLessThan(24);
    }
    expect(VIEW.dark.top).toBeLessThan(WINDOW_TOP);
  });

  it("follow the state's night, also on low", () => {
    const root = new THREE.Group();
    const look = hallLife(root, map);
    const material = () => {
      let found: THREE.ShaderMaterial | undefined;
      root.traverse((o) => {
        if (o instanceof THREE.Mesh && o.material instanceof THREE.ShaderMaterial)
          found = o.material;
      });
      if (!found) throw new Error('no sky');
      return found.uniforms.night?.value as number;
    };
    const state = createGame(HACKATHON, 7, [1]);
    look.sync(state, 0);
    expect(material()).toBe(0);
    state.nextReorg = 2;
    state.reorgPhase = 1;
    look.sync(state, 0);
    expect(material()).toBe(2);
    look.destroy();
    expect(root.children).toHaveLength(0);
  });
});

describe('the camp', () => {
  const times = Array.from({ length: 900 }, (_, k) => k * 0.1);

  it("sends Moppy's cousin round the sleeper without driving over them or under the level", () => {
    const plan = hackathonPlan(map);
    for (const t of times) {
      const { x, z } = mopAt(t);
      expect(Math.abs(x) > BAG.l / 2 + 0.2 || Math.abs(z) > BAG.w / 2, `${t}`).toBe(true);
      expect(plan.snorer.z + z).toBeGreaterThan(plan.front + 0.2);
    }
  });

  it('keeps the sleepwalker beside the level, turning by way of the camera', () => {
    const { walk, left } = hackathonPlan(map);
    let last = walkAt(walk, 0);
    for (const t of times) {
      const now = walkAt(walk, t);
      expect(now.x).toBeGreaterThanOrEqual(walk.x0 - 1e-9);
      expect(now.x).toBeLessThan(left - 0.4);
      expect(Math.abs(now.yaw)).toBeLessThanOrEqual(Math.PI / 2 + 1e-9);
      expect(Math.abs(now.x - last.x)).toBeLessThan(0.05);
      expect(Math.abs(now.yaw - last.yaw)).toBeLessThan(0.3);
      last = now;
    }
  });

  it('lets the campers sip and nod, and mostly sit still', () => {
    for (const move of [sipAt, nodAt]) {
      expect(Math.max(...times.map(move))).toBeGreaterThan(0.95);
      expect(times.filter((t) => move(t) > 0.01).length / times.length).toBeLessThan(0.4);
    }
  });

  it('puts the mug out now and then, and hits the alarm when it has rung', () => {
    expect(times.some((t) => mugOut(t) === 1)).toBe(true);
    expect(times.filter((t) => mugOut(t) > 0).length / times.length).toBeLessThan(0.35);
    const rung = times.filter((t) => alarmAt(t).lit).length / times.length;
    expect(rung).toBeGreaterThan(0.05);
    expect(rung).toBeLessThan(0.25);
    for (const t of times) if (!alarmAt(t).lit) expect(alarmAt(t).arm).toBe(0);
  });
});
