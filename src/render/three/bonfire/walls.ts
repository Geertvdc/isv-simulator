import type * as THREE from 'three';
import { Group } from 'three';
import type { LevelMap } from '../../../sim/level';
import { reorgWarning } from '../../../sim/reorgs';
import type { GameState } from '../../../sim/state';
import { reorgClock } from '../boardroom/motion';
import { type KitMaterials, type Model, kitMaterials } from '../kit';
import { WALL_HEIGHT } from '../layout';
import type { MovingTilesLook } from '../rooms/types';
import { disposeTree } from '../stage';
import { disposeKit, meshOf } from '../towers/mesh';
import { hallSpans } from './levels';
import { lampModel, laneModel, laneWarningModel, leafModel } from './models';
import { LEAF, LEAVES, halfAt, laneShut, lampOn, leavesAt } from './motion';

interface Half {
  tiles: { x: number; y: number }[];
  /** The hinge: the lane's outer edge at the side room's wall. */
  x: number;
  z: number;
  /** Which way it folds out. */
  out: 1 | -1;
  leaves: THREE.Group[];
  lamp: THREE.Group;
  lit: THREE.Group;
  warning: THREE.Group;
}

/**
 * 4-2's walnut folding wall, sawn in two (`RoomDressing.movingTiles`): one
 * half hinged to the fort's wall, one to the server room's, each over its own
 * lane past the fire. As one folds out the other folds in (`motion.ts`).
 */
export function bonfireWalls(root: THREE.Group, map: LevelMap): MovingTilesLook {
  return new Halves(root, map);
}

class Halves implements MovingTilesLook {
  private readonly group = new Group();
  private readonly materials: KitMaterials = kitMaterials();
  private readonly halves: Half[] = [];

  constructor(
    root: THREE.Group,
    private readonly map: LevelMap,
  ) {
    root.add(this.group);
    const add = (model: Model) => {
      const g = meshOf(model, this.materials);
      this.group.add(g);
      return g;
    };
    (hallSpans(map)?.lanes ?? []).forEach((tiles, k) => {
      const first = tiles[0];
      if (!first) return;
      const out = k === 0 ? 1 : -1;
      const xs = tiles.map((t) => t.x);
      const x = out > 0 ? Math.min(...xs) - 0.5 : Math.max(...xs) + 0.5;
      const z = first.y;
      const lane = add(laneModel(tiles.length));
      const warning = add(laneWarningModel(tiles.length));
      for (const g of [lane, warning]) {
        g.position.set(x, 0, z);
        g.rotation.y = out > 0 ? 0 : Math.PI;
      }
      this.halves.push({
        tiles,
        x,
        z,
        out,
        leaves: Array.from({ length: LEAVES }, () => add(leafModel())),
        lamp: add(lampModel(false)),
        lit: add(lampModel(true)),
        warning,
      });
    });
  }

  sync(state: GameState): void {
    const clock = reorgClock(state);
    const warned = reorgWarning(state);
    const on = warned !== null && lampOn(warned.inTicks);
    for (const half of this.halves) {
      const poses = leavesAt(halfAt(this.map, half.tiles, clock));
      poses.forEach((pose, k) => {
        const leaf = half.leaves[k];
        if (!leaf) return;
        // Each a hair higher than the last, so the caps never fight as they pass.
        leaf.position.set(half.x + half.out * pose.s, k * 0.0015, half.z);
        leaf.rotation.y = half.out * pose.turn;
        leaf.scale.z = pose.thickness;
      });
      // On the leading leaf, near its far end.
      const lead = poses[LEAVES - 1];
      if (lead) {
        const reach = (LEAF / 2 - 0.1) * half.out;
        const yaw = half.out * lead.turn;
        for (const lamp of [half.lamp, half.lit]) {
          lamp.position.set(
            half.x + half.out * lead.s + reach * Math.cos(yaw),
            WALL_HEIGHT + 0.005,
            half.z - reach * Math.sin(yaw),
          );
          lamp.rotation.y = yaw;
        }
      }
      half.lit.visible = on;
      // The floor lights up only where the wall is coming.
      half.warning.visible = on && !laneShut(this.map, half.tiles, state.reorgPhase);
    }
  }

  destroy(): void {
    this.group.removeFromParent();
    disposeTree(this.group);
    disposeKit(this.materials);
  }
}
