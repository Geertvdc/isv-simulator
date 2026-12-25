import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { DESIGN_SPRINT, GARAGE } from '../../../sim/levels';
import { getTile } from '../../../sim/level';
import { type GameState, createGame } from '../../../sim/state';
import { projectPoint } from '../../projection';
import { AMBIENT_KEY } from '../atmosphere';
import { FRONT_WALL_HEIGHT, STATION_HEIGHT } from '../layout';
import { scenePose } from '../scenes/downTheHall';
import { PROTOTYPE_CONVEYOR, prototypeDoors, prototypeLife } from '.';
import { BANDS, sunsetEdge } from './sunset';
import { designSprintPlan } from '../scenes/designSprint';
import {
  doorAngle,
  doorTaken,
  prototypePlan,
  SUN,
  sunAt,
  sunsetAt,
  VAN_HALF,
  VAN_TICKS,
  vanAt,
} from './plan';

const map = DESIGN_SPRINT.map;
const pose = scenePose(map);
const game = (): GameState => createGame(DESIGN_SPRINT, 7, [1, 2]);
const found = prototypePlan(map);
if (!found) throw new Error('no plan');
const plan = found;
const { door } = plan.spans;

/** Every vertex under `o`, in the world. */
function points(o: THREE.Object3D): THREE.Vector3[] {
  o.updateWorldMatrix(true, true);
  const out: THREE.Vector3[] = [];
  o.traverse((m) => {
    if (!(m instanceof THREE.Mesh) || !m.visible) return;
    const pos = (m.geometry as THREE.BufferGeometry).getAttribute('position');
    for (let i = 0; i < pos.count; i++)
      out.push(new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld));
  });
  return out;
}
const part = (root: THREE.Object3D, name: string): THREE.Object3D => {
  const o = root.getObjectByName(name);
  if (!o) throw new Error(`no ${name}`);
  return o;
};
/** As the stage does on `low`. */
const low = (root: THREE.Object3D) => {
  root.traverse((o) => {
    if (o.userData[AMBIENT_KEY] === true) o.visible = false;
  });
};
const stand = (state: GameState, x: number, y: number) => {
  const p = state.players[0];
  if (p) p.pos = { x, y };
};

describe('the revolving door', () => {
  const built = () => {
    const root = new THREE.Group();
    return { root, look: prototypeDoors(root, map), state: game() };
  };

  it('turns under whoever walks through, without a jump when they come and go', () => {
    const state = game();
    let last: number | null = null;
    for (let y = door.y + 1.5; y > door.y - 1.5; y -= 0.05) {
      stand(state, door.x, y);
      const a = doorAngle(state, door, false);
      if (last !== null) expect(Math.abs(a - last)).toBeLessThan(0.25);
      last = a;
    }
    // Half a turn in all: the four flaps are alike, so it looks as before.
    stand(state, door.x, door.y + 1.5);
    expect((last ?? 0) - doorAngle(state, door, false)).toBeCloseTo(Math.PI);
  });

  it('has a flag that follows the door being taken, also on low', () => {
    for (const quality of ['high', 'low']) {
      const { root, look, state } = built();
      if (quality === 'low') low(root);
      // Which side of the flag looks at the camera, by the height of its front.
      const front = () => {
        const n = new THREE.Vector3(0, 0, 1);
        return n.applyQuaternion(part(root, 'flag').getWorldQuaternion(new THREE.Quaternion())).y;
      };
      look.sync(state, 0);
      expect(doorTaken(state, door)).toBe(false);
      expect(front()).toBeGreaterThan(0.7);
      stand(state, door.x, door.y + 0.3);
      expect(doorTaken(state, door)).toBe(true);
      state.tick += 60;
      look.sync(state, 0);
      expect(front()).toBeLessThan(-0.7);
      expect(part(root, 'discTaken').visible).toBe(true);
      expect(part(root, 'drumTaken').visible).toBe(true);
      expect(part(root, 'drumFree').visible).toBe(false);
      expect(part(root, 'discFree').visible).toBe(false);
      stand(state, door.x, door.y + 1);
      state.tick += 60;
      look.sync(state, 0);
      expect(front()).toBeGreaterThan(0.7);
      expect(part(root, 'discFree').visible).toBe(true);
      look.destroy();
      expect(root.children).toHaveLength(0);
    }
  });

  it('stays low where the player in it shows, and inside its own and the next wall tile', () => {
    const { root, look, state } = built();
    look.sync(state, 0);
    for (const v of points(root)) {
      expect(Math.abs(v.z - door.y)).toBeLessThan(0.67);
      expect(v.x).toBeGreaterThan(door.x - 0.7);
      expect(v.x).toBeLessThan(door.x + 1.72);
    }
    for (const v of points(part(root, 'drumFree')))
      if (Math.abs(v.x - door.x) < 0.25 && v.z > door.y) expect(v.y).toBeLessThan(0.1);
  });

  it('is a plain nothing on a map without one', () => {
    const root = new THREE.Group();
    const look = prototypeDoors(root, GARAGE.map);
    look.sync(createGame(GARAGE, 7, [1]), 0);
    expect(points(root)).toHaveLength(0);
    look.destroy();
  });
});

describe('the set', () => {
  const at = (tick: number, onLow = false) => {
    const root = new THREE.Group();
    const look = prototypeLife(root, map);
    if (onLow) low(root);
    const state = game();
    state.tick = tick;
    look.sync(state, 0);
    return { root, look, state };
  };
  const END = game().settings.durationTicks;

  it('keeps its sun in the picture and right of the sign from start to end, always going down', () => {
    let y = Infinity;
    for (let i = 0; i <= 10; i++) {
      const s = sunAt(plan.sun, i / 10);
      expect(s.y).toBeLessThan(y);
      y = s.y;
      const c = projectPoint(pose, s);
      // The face whole at the top; no part of it under the mute button.
      expect(c.y).toBeGreaterThan(30);
      expect(c.y).toBeLessThan(110);
      expect(projectPoint(pose, { ...s, x: s.x + SUN.rays }).x).toBeLessThan(1370);
      expect(s.x - SUN.face).toBeGreaterThan(plan.spans.hall.left + 4.4);
    }
  });

  it('keeps the time on low too, where the rest stands still', () => {
    const [start, end] = [at(0, true), at(END, true)];
    const pos = (r: THREE.Object3D, name: string) => part(r, name).position;
    expect(pos(end.root, 'sun').x).toBeGreaterThan(pos(start.root, 'sun').x + 2);
    for (const name of ['cloud', 'moppy', 'van'])
      expect(pos(end.root, name).x).toBe(pos(start.root, name).x);
  });

  it('lets the painted sunset down from 55% to 90% of the round, also on low', () => {
    expect([0, 0.55, 0.9, 1].map(sunsetAt)).toEqual([0, 0, 1, 1]);
    expect(sunsetAt(0.72)).toBeGreaterThan(0.3);
    const paper = designSprintPlan(map)?.paper;
    if (!paper) throw new Error('no paper');
    const middle = (p: { y: number; z: number }) => projectPoint(pose, { x: 14, ...p }).y;
    expect(middle(sunsetEdge(paper, 0))).toBeLessThan(-10);
    expect(middle(sunsetEdge(paper, 1))).toBeGreaterThan(90);
    for (const onLow of [false, true]) {
      const { root } = at(END, onLow);
      const sheet = points(part(root, 'sunset'));
      let top = -Infinity;
      for (const v of sheet) {
        top = Math.max(top, v.y);
        // Behind the sun, in front of the blue paper.
        expect(v.z).toBeGreaterThan(paper.back);
      }
      expect(projectPoint(pose, { x: 14, y: top, z: paper.back }).y).toBeLessThan(0);
      let sun = Infinity;
      for (const v of points(part(root, 'sun'))) if (v.y > 0.7) sun = Math.min(sun, v.z);
      expect(sun).toBeGreaterThan(paper.back + 0.05);
    }
    expect(BANDS.length).toBeGreaterThan(4);
  });

  it('is the same every time', () => {
    const flat = () => points(at(1234).root).map((v) => v.toArray());
    expect(flat()).toEqual(flat());
  });

  it('puts nothing on the tiles, and stays low in front', () => {
    for (const tick of [0, 1700, 4000, END]) {
      for (const v of points(at(tick).root)) {
        const tile = getTile(map, Math.round(v.x), Math.round(v.z));
        if (v.z < plan.spans.hall.back - 4) continue; // The skies.
        if (tile !== null && tile !== 'void') expect(v.y, v.toArray().join()).toBeLessThan(-0.2);
        if (v.z > map.height - 0.5) expect(v.y).toBeLessThan(FRONT_WALL_HEIGHT);
      }
    }
  });

  it('sends the van off when something ships, and a new one to the hatch', () => {
    const { root, look, state } = at(100);
    const x = () => part(root, 'van').position.x;
    expect(x()).toBe(plan.van.rest);
    state.score += 100;
    state.tick++;
    look.sync(state, 0);
    state.tick += 45;
    look.sync(state, 0);
    expect(x()).toBeGreaterThan(plan.van.rest + 1);
    state.tick += VAN_TICKS;
    look.sync(state, 0);
    expect(x()).toBe(plan.van.rest);
    // All the way along its slot it is clear of the pause hint and the timer.
    const ticks = Array.from({ length: VAN_TICKS + 1 }, (_, i) => vanAt(plan.van, i));
    for (const v of ticks) {
      const s = (dx: number) =>
        projectPoint(pose, { x: v.x + dx * v.long, y: -0.4, z: plan.van.z }).x;
      expect(s(VAN_HALF)).toBeLessThan(1310);
      expect(s(-VAN_HALF)).toBeGreaterThan(690);
    }
    // The garage swallows it before the next one stands up.
    // (what is left on its last frame is behind the pillar).
    expect(Math.min(...ticks.map((v) => v.long))).toBeLessThan(0.12);
    for (const v of points(part(root, 'garage'))) {
      const s = projectPoint(pose, v);
      expect(s.x).toBeLessThan(1318);
      expect(s.x).toBeGreaterThan(1200);
    }
    // It never jumps while it shows.
    ticks.forEach((v, i) => {
      const next = ticks[i + 1];
      if (next && v.up > 0.1 && v.long > 0.15) expect(Math.abs(next.x - v.x)).toBeLessThan(0.2);
    });
  });
});

describe('the belt', () => {
  it('has a start and an end, its sides hardly higher than what runs on it', () => {
    const kinds = map.conveyors.map((c) => PROTOTYPE_CONVEYOR.kind(map, c.x, c.y));
    expect(kinds).toEqual(['start', 'mid', 'end']);
    for (const kind of kinds) {
      const { body } = PROTOTYPE_CONVEYOR.model(kind);
      const pos = body.getAttribute('position');
      for (let i = 0; i < pos.count; i++) {
        // The running top (0.62 wide) stays free.
        if (Math.abs(pos.getX(i)) < 0.31) expect(pos.getY(i)).toBeLessThan(STATION_HEIGHT + 0.011);
        expect(pos.getY(i)).toBeLessThan(STATION_HEIGHT + 0.12);
      }
      body.dispose();
    }
  });
});
