import * as THREE from 'three';
import { SHUTTLE_SPEED, TICKS_PER_SECOND } from '../../../sim/balance';
import type { LevelMap } from '../../../sim/level';
import { type Lift, liftBroken, liftChimes } from '../../../sim/lifts';
import type { GameState } from '../../../sim/state';
import { type KitMaterials, kitMaterials } from '../kit';
import type { CampusLook } from '../rooms/types';
import { disposeTree } from '../stage';
import { signalAt } from './drops';
import { disposeKit, meshOf } from './mesh';
import { SIGNAL_TILT, SIGNAL_Y, cartModel, digitModel, stopFrameGeometry } from './models';
import { yardPlan } from './plan';

/** What a stop's signal says: get on, it leaves within a second, it isn't here, or it is out of order. */
export type StopSignal = 'board' | 'leaving' | 'away' | 'broken';

export interface ShuttlePose {
  /** The cart's middle, in grid x and y. */
  x: number;
  y: number;
  /** Each stop's signal, in the lift's own order. */
  signals: StopSignal[];
  /** Whole seconds until it leaves; null while it rides or is out of order. */
  seconds: number | null;
}

/**
 * Ticks a loaded cart takes to get over. The sim puts riders on the far stop
 * the moment they leave and holds them there for the ride, so a loaded cart
 * darts across to be under them; an empty one rolls over in the ride's time.
 */
export const LOADED_DASH_TICKS = 10;

const EMPTY_POSE: ShuttlePose = { x: 0, y: 0, signals: [], seconds: null };

/** Where the cart is and what its stops say, from the sim's state alone. */
export function shuttlePose(state: GameState, lift: Lift): ShuttlePose {
  const to = lift.stops[lift.at]?.[0];
  if (!to) return EMPTY_POSE;
  const broken = liftBroken(state, lift);
  const signals = lift.stops.map((_, floor): StopSignal => {
    if (broken) return 'broken';
    if (lift.phase !== 'open' || floor !== lift.at) return 'away';
    return liftChimes(state, lift) ? 'leaving' : 'board';
  });
  const left = Math.max(0, lift.until - state.tick);
  if (lift.phase === 'open') {
    const seconds = broken ? null : Math.max(1, Math.ceil(left / TICKS_PER_SECOND));
    return { x: to.x, y: to.y, signals, seconds };
  }
  // `dir` still points the way it left.
  const from = lift.stops[lift.at - lift.dir]?.[0] ?? to;
  const tiles = Math.abs(to.x - from.x) + Math.abs(to.y - from.y);
  const ride = Math.max(1, Math.ceil((tiles / SHUTTLE_SPEED) * TICKS_PER_SECOND));
  const gone = Math.min(ride, Math.max(0, ride - left));
  const f = lift.riders.length > 0 ? Math.min(1, gone / LOADED_DASH_TICKS) : gone / ride;
  const eased = f * f * (3 - 2 * f);
  return {
    x: from.x + (to.x - from.x) * eased,
    y: from.y + (to.y - from.y) * eased,
    signals,
    seconds: null,
  };
}

/** The bar across a stop's signal head. */
const BAR_COLOR: Readonly<Record<StopSignal, number>> = {
  board: 0x35c95c,
  leaving: 0xff9a1f,
  away: 0xd63a2a,
  broken: 0xd63a2a,
};
/** The floor frame round a stop where the cart isn't. */
const FRAME_AWAY = 0x6a7683;

interface StopLook {
  bar: THREE.MeshBasicMaterial;
  frame: THREE.MeshBasicMaterial;
  digits: Map<string, THREE.Object3D>;
}

/** The shuttle's live look (`RoomDressing.shuttle`): the cart on its track, a light and a countdown per stop. */
export function towersShuttle(root: THREE.Group, map: LevelMap): CampusLook {
  return new ShuttleLook(root, map);
}

class ShuttleLook implements CampusLook {
  private readonly group = new THREE.Group();
  private readonly materials: KitMaterials = kitMaterials();
  private readonly cart: THREE.Group;
  private readonly stops: StopLook[] = [];

  constructor(root: THREE.Group, map: LevelMap) {
    root.add(this.group);
    this.cart = meshOf(cartModel(), this.materials);
    this.cart.visible = false;
    this.group.add(this.cart);
    const plan = yardPlan(map);
    if (!plan?.track) return;
    const { z, stops } = plan.track;
    for (const x of stops) {
      const bar = new THREE.MeshBasicMaterial({ toneMapped: false });
      const frameLight = new THREE.MeshBasicMaterial({ toneMapped: false });
      const frame = new THREE.Mesh(stopFrameGeometry(), frameLight);
      frame.position.set(x, 0.022, z);
      const head = new THREE.Group();
      const at = signalAt(plan, x, z);
      head.position.set(at.x, SIGNAL_Y, at.z);
      head.rotation.x = SIGNAL_TILT;
      const lamp = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.07), bar);
      lamp.position.set(0, 0.32, 0.075);
      head.add(lamp);
      const digits = new Map<string, THREE.Object3D>();
      for (const [ch, color] of [
        ['3', 0x35c95c],
        ['2', 0x35c95c],
        ['1', 0xd97a14],
      ] as const) {
        const digit = meshOf(digitModel(ch, 0.085, color), this.materials);
        digit.position.set(0, -0.08, 0.075);
        head.add(digit);
        digits.set(ch, digit);
      }
      this.group.add(frame, head);
      this.stops.push({ bar, frame: frameLight, digits });
    }
  }

  sync(state: GameState): void {
    const lift = state.lifts.find((l) => l.kind === 'shuttle');
    this.cart.visible = lift !== undefined;
    if (!lift) return;
    const pose = shuttlePose(state, lift);
    this.cart.position.set(pose.x, 0, pose.y);
    this.stops.forEach((stop, i) => {
      const signal = pose.signals[i] ?? 'away';
      stop.bar.color.setHex(BAR_COLOR[signal]);
      stop.frame.color.setHex(signal === 'away' ? FRAME_AWAY : BAR_COLOR[signal]);
      // The last second blinks: four times, off for a third of each.
      if (signal === 'leaving' && state.tick % 15 >= 10)
        for (const light of [stop.bar, stop.frame]) light.color.multiplyScalar(0.45);
      const here = signal === 'board' || signal === 'leaving';
      const shown = here && pose.seconds !== null ? String(Math.min(3, pose.seconds)) : '';
      for (const [ch, digit] of stop.digits) digit.visible = ch === shown;
    });
  }

  destroy(): void {
    this.group.removeFromParent();
    disposeTree(this.group);
    disposeKit(this.materials);
  }
}
