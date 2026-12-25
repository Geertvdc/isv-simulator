import * as THREE from 'three';
import type { LevelMap } from '../../../sim/level';
import type { GameState } from '../../../sim/state';
import { AMBIENT_KEY } from '../atmosphere';
import { type KitMaterials, type Model, kitMaterials } from '../kit';
import type { CampusLook } from '../rooms/types';
import { disposeTree } from '../stage';
import { disposeKit, meshOf } from '../towers/mesh';
import { sprintSpans } from './levels';
import {
  FLAG_BOARD,
  discModel,
  drumModel,
  flagModel,
  flagSpot,
  flagStandModel,
  flapsModel,
  maxOneModel,
  maxOneSpot,
} from './models';
import { FLIP_TICKS, doorAngle, doorTaken } from './plan';

/**
 * The revolving door (`RoomDressing.revolvingDoors`): a cardboard drum with
 * four flaps on a broom handle, drum and floor violet when free and red when
 * taken, and beside it a flag that turns from IN
 * (green) to BUSY (red) while somebody is in it. Only the idle turn stops on
 * `low`; the push and the flag are the mechanic and stay.
 */
export function prototypeDoors(root: THREE.Group, map: LevelMap): CampusLook {
  return new DoorLook(root, map);
}

class DoorLook implements CampusLook {
  private readonly group = new THREE.Group();
  private readonly probe = new THREE.Object3D();
  private readonly materials: KitMaterials = kitMaterials();
  private readonly door: { x: number; y: number } | null = null;
  private readonly flaps: THREE.Group | null = null;
  private readonly discs: { free: THREE.Group; taken: THREE.Group } | null = null;
  private readonly drums: { free: THREE.Group; taken: THREE.Group } | null = null;
  private readonly flag: THREE.Group | null = null;
  /** How far the flag has turned to BUSY, 0 to 1, and the tick that was at. */
  private turned: number | null = null;
  private tick = 0;

  constructor(root: THREE.Group, map: LevelMap) {
    root.add(this.group);
    this.probe.userData[AMBIENT_KEY] = true;
    this.group.add(this.probe);
    const spans = sprintSpans(map);
    if (!spans) return;
    this.door = spans.door;
    const { x, y } = spans.door;
    this.discs = {
      free: this.add('discFree', discModel(false)),
      taken: this.add('discTaken', discModel(true)),
    };
    this.drums = {
      free: this.add('drumFree', drumModel(false)),
      taken: this.add('drumTaken', drumModel(true)),
    };
    for (const d of [...Object.values(this.discs), ...Object.values(this.drums)])
      d.position.set(x, 0, y);
    this.flaps = this.add('flaps', flapsModel());
    this.flaps.position.set(x, 0, y);
    const sign = maxOneSpot(spans);
    this.add('max', maxOneModel()).position.set(sign.x, sign.y, sign.z);
    const at = flagSpot(spans);
    this.add('stand', flagStandModel()).position.set(at.x, at.y, at.z);
    this.flag = this.add('flag', flagModel());
    this.flag.position.set(at.x, at.y + FLAG_BOARD.axle, at.z);
  }

  private add(name: string, model: Model): THREE.Group {
    const g = meshOf(model, this.materials);
    g.name = name;
    this.group.add(g);
    return g;
  }

  sync(state: GameState): void {
    if (!this.door || !this.flaps || !this.flag || !this.discs || !this.drums) return;
    this.flaps.rotation.y = doorAngle(state, this.door, this.probe.visible);
    const target = doorTaken(state, this.door) ? 1 : 0;
    for (const part of [this.discs, this.drums]) {
      part.taken.visible = target === 1;
      part.free.visible = target === 0;
    }
    const passed = state.tick - this.tick;
    this.tick = state.tick;
    // The first frame, and a new round, show the flag as it is.
    if (this.turned === null || passed < 0) this.turned = target;
    const step = passed / FLIP_TICKS;
    this.turned =
      target > this.turned
        ? Math.min(target, this.turned + step)
        : Math.max(target, this.turned - step);
    this.flag.rotation.x =
      FLAG_BOARD.tilt - Math.PI * this.turned * this.turned * (3 - 2 * this.turned);
  }

  destroy(): void {
    this.group.removeFromParent();
    disposeTree(this.group);
    disposeKit(this.materials);
  }
}
