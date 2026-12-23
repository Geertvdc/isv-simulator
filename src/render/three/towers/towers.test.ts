import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { SHUTTLE_WAIT_TICKS, TICKS_PER_SECOND } from '../../../sim/balance';
import { conveyorAt, getTile } from '../../../sim/level';
import { GARAGE, MONOREPO } from '../../../sim/levels';
import { type GameState, createGame } from '../../../sim/state';
import { idle } from '../../../sim/testing';
import { type CameraPose, fitCamera3d, projectPoint, roundInsets } from '../../projection';
import { AMBIENT_KEY } from '../atmosphere';
import type { Model } from '../kit';
import { STATION_HEIGHT, levelBox } from '../layout';
import type { RoomPlacement } from '../rooms/types';
import { TOWERS_CONVEYOR, towersDrops } from './drops';
import { TOWERS_GROUND_Y } from './levels';
import { towersLife } from './life';
import { GRIP_Z, cableModel, cartModel, pullerModel } from './models';
import {
  HANDS,
  TUG_GOAL,
  conflictDays,
  mailAt,
  TUG_LEAN,
  tugStance,
  tugSway,
  yardPlan,
} from './plan';
import { LOADED_DASH_TICKS, shuttlePose, towersShuttle } from './shuttle';

const map = MONOREPO.map;
const plan = yardPlan(map);
if (!plan) throw new Error('no yard');

const VIEW = { width: 1440, height: 810 };
const camera: CameraPose = fitCamera3d(levelBox(map), VIEW, roundInsets(VIEW));

function points(model: Model, at: THREE.Matrix4): THREE.Vector3[] {
  const out: THREE.Vector3[] = [];
  for (const g of [model.body, model.glow, model.glass]) {
    const pos = g?.getAttribute('position');
    if (!pos) continue;
    for (let i = 0; i < pos.count; i++)
      out.push(new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(at));
  }
  return out;
}

const placed = (p: RoomPlacement) =>
  new THREE.Matrix4().makeRotationY(p.yaw).setPosition(p.at.x, p.at.y, p.at.z);

function drops(): Map<string, THREE.Vector3[]> {
  const out = new Map<string, THREE.Vector3[]>();
  towersDrops(map, (key, model, p) => {
    out.set(key, [...(out.get(key) ?? []), ...points(model(), placed(p))]);
  });
  return out;
}

/** The pullers and the cable at `t` seconds. */
function tug(t: number): { people: THREE.Vector3[][]; cable: THREE.Vector3[] } {
  if (!plan) return { people: [], cable: [] };
  const sway = tugSway(t);
  return {
    people: plan.tug.people.map((who) => {
      const { lean, step } = tugStance(sway * who.out);
      const turn = new THREE.Euler(0, who.out < 0 ? 0 : Math.PI, lean, 'YXZ');
      const at = new THREE.Matrix4()
        .makeRotationFromEuler(turn)
        .setPosition(who.x + who.out * step, TOWERS_GROUND_Y, plan.tug.z);
      return points(pullerModel(who.tribe, who.look), at);
    }),
    cable: points(
      cableModel(plan),
      new THREE.Matrix4().setPosition(
        plan.seam + sway,
        TOWERS_GROUND_Y + plan.tug.grip,
        plan.tug.z + GRIP_Z,
      ),
    ),
  };
}

const SECONDS = Array.from({ length: 60 }, (_, k) => k * 1.3);
const box = (vs: THREE.Vector3[]) => {
  const s = vs.map((v) => projectPoint(camera, v));
  return {
    left: Math.min(...s.map((p) => p.x)),
    right: Math.max(...s.map((p) => p.x)),
    top: Math.min(...s.map((p) => p.y)),
    bottom: Math.max(...s.map((p) => p.y)),
  };
};

describe('the courtyard', () => {
  it('is there only on a map with a courtyard, the same every time', () => {
    expect(yardPlan(GARAGE.map)).toBeNull();
    expect(yardPlan(map)).toEqual(plan);
    expect(plan.track).toEqual({ z: 2, stops: [6, 15] });
  });

  it('keeps everything off the tiles people walk on', () => {
    for (const [key, vs] of drops())
      for (const v of vs) {
        // A hair over the edge is the lip of the floor itself.
        const x = Math.round(v.x + Math.sign(plan.seam - v.x) * 0.02);
        const tile = getTile(map, x, Math.round(v.z - 0.05));
        if (tile === 'floor') expect(v.y, key).toBeLessThanOrEqual(0);
      }
  });

  it('shows the whole tug of war over the belts and behind the track, whoever is winning', () => {
    const rail = projectPoint(camera, { x: plan.seam, y: 0, z: 1.65 }).y;
    for (const t of SECONDS) {
      const { people, cable } = tug(t);
      for (const vs of [...people, cable]) {
        const s = box(vs);
        expect(s.bottom).toBeLessThan(rail);
        expect(s.top).toBeGreaterThan(145);
        expect(Math.min(...vs.map((v) => v.x))).toBeGreaterThan(plan.x0);
        expect(Math.max(...vs.map((v) => v.x))).toBeLessThan(plan.x1);
      }
      // Tall enough to read as people from the couch.
      const first = box(people[0] ?? []);
      expect(first.bottom - first.top).toBeGreaterThan(24);
    }
  });

  it('shows the board clear of the order cards and never over the tug of war', () => {
    const board = box(drops().get('towers:board') ?? []);
    expect(board.left).toBeGreaterThan(690);
    expect(board.top).toBeGreaterThan(130);
    expect(board.right - board.left).toBeGreaterThan(170);
    for (const t of SECONDS)
      for (const vs of tug(t).people) {
        const s = box(vs);
        if (s.right > board.left) expect(s.top).toBeGreaterThan(board.bottom - 3);
      }
  });

  it('never lets the knot reach the tape', () => {
    let far = 0;
    for (let t = 0; t < 400; t += 0.05) far = Math.max(far, Math.abs(tugSway(t)));
    expect(far).toBeGreaterThan(0.2);
    expect(far).toBeLessThan(TUG_GOAL - 0.25);
  });

  it('leans the winning side back and pulls the losing side up', () => {
    expect(tugStance(0.3).lean).toBeGreaterThan(tugStance(0).lean);
    expect(tugStance(-0.3).lean).toBeLessThan(tugStance(0).lean);
    for (const t of SECONDS) {
      const { lean, step } = tugStance(tugSway(t));
      expect(lean).toBeGreaterThanOrEqual(TUG_LEAN.min);
      expect(lean).toBeLessThanOrEqual(TUG_LEAN.max);
      // Hands on the cable: the feet make up for what the lean doesn't.
      const hands = HANDS.height * Math.sin(lean) - HANDS.reach * Math.cos(lean);
      expect(step + hands).toBeCloseTo(tugSway(t));
    }
  });

  it('counts to 1 now and then and always falls back to 0', () => {
    const seen = Array.from({ length: 1700 }, (_, k) => conflictDays(k / 10));
    expect(seen.filter((d) => d === 1).length).toBeGreaterThan(50);
    expect(seen.filter((d) => d === 0).length).toBeGreaterThan(seen.length * 0.8);
    expect(conflictDays(0)).toBe(0);
  });

  it('sends a plane over and gets a ball back', () => {
    const mail = Array.from({ length: 150 }, (_, k) => mailAt(plan, k / 10));
    const xs = (kind: string) => mail.flatMap((m) => (m?.kind === kind ? [m.at.x] : []));
    const plane = xs('plane').slice(0, 20);
    const ball = xs('ball');
    expect(plane.every((x, i) => i === 0 || x > (plane[i - 1] ?? 0))).toBe(true);
    expect(ball.length).toBeGreaterThan(5);
    expect(ball.every((x, i) => i === 0 || x < (ball[i - 1] ?? 0))).toBe(true);
  });

  it('keeps still on low quality', () => {
    const root = new THREE.Group();
    const look = towersLife(root, map);
    const state = createGame(MONOREPO, 7, [1]);
    const poses = () => {
      const out: number[] = [];
      root.traverse((o) => out.push(...o.position.toArray(), o.rotation.z, o.visible ? 1 : 0));
      return out;
    };
    look.sync(state, 0);
    const start = poses();
    state.tick = 200;
    look.sync(state, 0);
    expect(poses()).not.toEqual(start);
    root.traverse((o) => {
      if (o.userData[AMBIENT_KEY] === true) o.visible = false;
    });
    look.sync(state, 0);
    const still = poses();
    state.tick = 500;
    look.sync(state, 0);
    expect(poses()).toEqual(still);
    look.destroy();
    expect(root.children).toHaveLength(0);
  });
});

describe('the belts', () => {
  it('run in their tribe’s color into one violet end', () => {
    for (const c of map.conveyors) {
      const kind = TOWERS_CONVEYOR.kind(map, c.x, c.y);
      if (c.dir.y !== 0) expect(kind).toBe('merge');
      else expect(kind.startsWith(c.x < plan.seam ? 'fe' : 'be')).toBe(true);
      const first = !conveyorAt(map, c.x - c.dir.x, c.y - c.dir.y);
      if (kind !== 'merge') expect(kind.endsWith('tail')).toBe(first);
    }
    const colors = new Set(map.conveyors.map((c) => TOWERS_CONVEYOR.chevron?.(map, c.x, c.y)));
    expect(colors.size).toBe(3);
  });

  it('never stand up in front of a ticket', () => {
    for (const kind of ['fe:mid', 'fe:tail', 'be:mid', 'be:tail', 'merge'])
      for (const v of points(TOWERS_CONVEYOR.model(kind), new THREE.Matrix4()))
        // The merge arrow stands at the back, behind the belt itself.
        if (kind !== 'merge' || v.z > -0.31) expect(v.y).toBeLessThanOrEqual(STATION_HEIGHT + 0.06);
  });
});

describe('the shuttle', () => {
  const start = (x: number): GameState => {
    const state = createGame(MONOREPO, 7, [1]);
    state.nextOrderTick = Number.MAX_SAFE_INTEGER;
    const p = state.players[0];
    if (p) p.pos = { x, y: 2 };
    return state;
  };
  const pose = (state: GameState) => {
    const lift = state.lifts.find((l) => l.kind === 'shuttle');
    if (!lift) throw new Error('no shuttle');
    return shuttlePose(state, lift);
  };

  it('counts down at its stop, green and then amber', () => {
    const state = start(3);
    expect(pose(state)).toEqual({ x: 6, y: 2, signals: ['board', 'away'], seconds: 3 });
    idle(state, SHUTTLE_WAIT_TICKS - TICKS_PER_SECOND / 2);
    expect(pose(state)).toMatchObject({ x: 6, signals: ['leaving', 'away'], seconds: 1 });
  });

  it('rolls over empty in the time the sim takes, there and back', () => {
    const state = start(3);
    idle(state, SHUTTLE_WAIT_TICKS + 1);
    let last = pose(state).x;
    expect(last).toBeLessThan(6.5);
    expect(pose(state).signals).toEqual(['away', 'away']);
    while (state.lifts.some((l) => l.phase === 'riding')) {
      idle(state, 1);
      const { x } = pose(state);
      expect(x).toBeGreaterThanOrEqual(last);
      expect(x - last).toBeLessThan(0.2);
      last = x;
    }
    expect(pose(state)).toMatchObject({ x: 15, signals: ['away', 'board'] });
    idle(state, SHUTTLE_WAIT_TICKS + 40);
    expect(pose(state).x).toBeLessThan(15);
    expect(pose(state).x).toBeGreaterThan(6);
  });

  it('is under its riders almost at once when loaded', () => {
    const state = start(6);
    idle(state, SHUTTLE_WAIT_TICKS + 1);
    expect(state.lifts.find((l) => l.kind === 'shuttle')?.riders).toHaveLength(1);
    idle(state, LOADED_DASH_TICKS);
    expect(pose(state).x).toBe(state.players[0]?.pos.x);
  });

  it('has a deck low enough to stand on, and cleans up', () => {
    const deck = points(cartModel(), new THREE.Matrix4()).filter(
      (v) => Math.abs(v.z) < 0.3 && Math.abs(v.x) < 0.4,
    );
    expect(Math.max(...deck.map((v) => v.y))).toBeLessThan(0.05);
    const root = new THREE.Group();
    const look = towersShuttle(root, map);
    look.sync(start(3), 0);
    look.destroy();
    expect(root.children).toHaveLength(0);
  });
});
