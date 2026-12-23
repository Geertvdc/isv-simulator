import * as THREE from 'three';
import type { LevelMap } from '../../../sim/level';
import type { GameState } from '../../../sim/state';
import { TICKS_PER_SECOND } from '../../../sim/balance';
import { gridToWorld } from '../../projection';
import { AMBIENT_KEY } from '../atmosphere';
import { type KitMaterials, type Model, kitMaterials } from '../kit';
import { FRONT_WALL_HEIGHT, WALL_HEIGHT } from '../layout';
import {
  KIOSK_SIGN,
  TWIN_ART_MODELS,
  cardRugModel,
  ditherModel,
  doorModel,
  frontInlayModel,
  gateModel,
  gitGraphModel,
  kioskModel,
  kioskSignModel,
  planCapModel,
  sunModel,
  noModel,
  slabEdgeModel,
  terminalFloorModel,
  tracesModel,
  trenchModel,
  twinCounter,
  twinFloorModel,
  wallRunModel,
} from '../roomModels/twinTowers';
import { FAN_BLADE_Y, TWIN_TOPS, fanBladesModel, seamCat } from '../setDressing/twinTowersWallTops';
import { disposeTree } from '../stage';
import { TOWERS_CONVEYOR, towersDrops, towersLife, towersShuttle } from '../towers';
import {
  BENCH_HEIGHT,
  type TwinRoom,
  WALL_KIND_HEIGHT,
  twinTowersRoom,
  wallKind,
} from './twinTowersRoom';
import type { GatesLook, RoomDressing } from './types';

/** Wall-top kit stands just over the cap. */
const TOP_LIFT = 0.006;
const ORIGIN = { x: 0, y: 0, z: 0 };

const plans = new WeakMap<LevelMap, TwinRoom>();
function planOf(map: LevelMap): TwinRoom {
  let p = plans.get(map);
  if (!p) {
    p = twinTowersRoom(map);
    plans.set(map, p);
  }
  return p;
}

/**
 * The campus's twin towers, 5-3 Monorepo (wall theme `twinTowers`, floor
 * theme `monorepoFloors`; see `twinTowersRoom` for the plan and
 * `docs/plan/monorepo-environment.md` for the brief): the front end in light
 * mode, the back end in dark mode, the integration room between them, where
 * one dissolves into the other in square pixels and the git graph in the
 * floor merges. The walls are one piece per run, the floor's graphics one
 * piece each, all in world coordinates. The courtyard, the belts and the
 * shuttle are `../towers/`'s.
 */
export const TWIN_TOWERS_ROOM: RoomDressing<TwinRoom> = {
  plan: planOf,
  swapModels: { none: noModel },
  floor: {
    theme: 'monorepoFloors',
    model: twinFloorModel,
    look: (_x, _y, wear) => wear,
    tone: () => 1,
  },
  counter: twinCounter,
  drops: towersDrops,
  conveyor: TOWERS_CONVEYOR,
  shuttle: towersShuttle,
  campus: towersLife,
  gates: (root, map) => new TwinTowersLife(root, map),
  placeStory(plan, map, place) {
    plan.runs.forEach((run, k) => {
      place(`run:${k}`, () => wallRunModel(run), { at: ORIGIN, yaw: 0 });
    });
    // Keys starting with `floor` and `slab:` cast no shadow (see `MapView`).
    for (const s of plan.slabs)
      place(`slab:edge:${s.tribe}`, () => slabEdgeModel(s.tribe, s.loops), { at: ORIGIN, yaw: 0 });
    const ground = (key: string, model: () => Model) => {
      place(`floorGraphic:${key}`, model, { at: ORIGIN, yaw: 0 });
    };
    if (plan.dither.length > 0) ground('dither', () => ditherModel(plan.dither));
    const { card, terminal, trench, rooms } = plan;
    if (card) ground('card', () => cardRugModel(card));
    if (terminal) ground('terminal', () => terminalFloorModel(terminal));
    if (trench) ground('trench', () => trenchModel(trench));
    if (rooms) ground('traces', () => tracesModel(rooms.be));
    if (plan.graph.length > 0) ground('graph', () => gitGraphModel(plan.graph));
    for (const d of plan.doors) {
      const h = (y: number) => WALL_KIND_HEIGHT[wallKind(map, d.x, y)];
      place(`door:${d.tribe}`, () => doorModel(d, h(d.y0 - 1), h(d.y1 + 1)), {
        at: ORIGIN,
        yaw: 0,
      });
    }
    for (const a of plan.art)
      place(`art:${a.art}`, () => TWIN_ART_MODELS[a.art](a.half), {
        at: gridToWorld(a.x, a.y),
        yaw: 0,
      });
    for (const t of plan.tops)
      place(`top:${t.kind}`, TWIN_TOPS[t.kind], {
        at: gridToWorld(t.x, t.y, WALL_HEIGHT + TOP_LIFT),
        yaw: 0,
      });
    if (plan.sun.length > 0) ground('sun', () => sunModel(plan.sun));
    if (plan.planCap) {
      const { x0, x1, y } = plan.planCap;
      place('inlay:plan', () => planCapModel(x1 - x0), {
        at: gridToWorld(x0, y, FRONT_WALL_HEIGHT + TOP_LIFT),
        yaw: 0,
      });
    }
    for (const i of plan.inlays)
      place(`inlay:${i.tribe}`, () => frontInlayModel(i.tribe, i.length), {
        at: gridToWorld(i.x, i.y, FRONT_WALL_HEIGHT + TOP_LIFT),
        yaw: 0,
      });
    for (const k of plan.kiosks)
      place(`kioskSign:${k.tribe}`, () => kioskSignModel(k.tribe), {
        at: gridToWorld(k.x + k.out * KIOSK_SIGN.x, k.y + KIOSK_SIGN.z, KIOSK_SIGN.y),
        yaw: 0,
      });
    for (const k of plan.kiosks)
      place(`kiosk:${k.tribe}`, () => kioskModel(k.tribe), {
        at: gridToWorld(k.x, k.y),
        yaw: (-k.out * Math.PI) / 2,
      });
    if (plan.gate) {
      const { x0, x1, y } = plan.gate;
      place('gate', () => gateModel(x1 - x0 + 1), { at: gridToWorld((x0 + x1) / 2, y), yaw: 0 });
    }
  },
};

/** Segfault's size on the wall (the server-top cat, a touch bigger). */
const CAT_SCALE = 1.15;
/** Turns of the fan a second. */
const FAN_SPEED = 0.55;

/**
 * What moves in the room: the fan on the back end's wall and Segfault's
 * breath. Off the sim's tick, so a still catches it; on `low` it keeps
 * still (the stage hides the probe).
 */
class TwinTowersLife implements GatesLook {
  private readonly group = new THREE.Group();
  private readonly probe = new THREE.Object3D();
  private readonly materials: KitMaterials = kitMaterials();
  private readonly fans: THREE.Group[] = [];
  private readonly cat: THREE.Group | null = null;

  constructor(root: THREE.Group, map: LevelMap) {
    root.add(this.group);
    this.probe.userData[AMBIENT_KEY] = true;
    this.group.add(this.probe);
    const plan = planOf(map);
    for (const t of plan.tops) {
      if (t.kind !== 'fan') continue;
      const blades = this.mesh(fanBladesModel());
      blades.position.set(t.x, WALL_HEIGHT + TOP_LIFT + FAN_BLADE_Y, t.y);
      this.fans.push(blades);
    }
    if (plan.cat) {
      this.cat = this.mesh(seamCat());
      this.cat.position.set(plan.cat.x, BENCH_HEIGHT + TOP_LIFT, plan.cat.y);
      this.cat.scale.setScalar(CAT_SCALE);
    }
  }

  private mesh(model: Model): THREE.Group {
    const g = new THREE.Group();
    const body = new THREE.Mesh(model.body, this.materials.body);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);
    if (model.glow) g.add(new THREE.Mesh(model.glow, this.materials.glow));
    this.group.add(g);
    return g;
  }

  sync(state: GameState): void {
    if (!this.probe.visible) return;
    const t = state.tick / TICKS_PER_SECOND;
    for (const f of this.fans) f.rotation.y = -t * FAN_SPEED * Math.PI * 2;
    if (this.cat) {
      const breath = Math.sin(t * 1.6) * 0.04;
      this.cat.scale.set(CAT_SCALE * (1 - breath * 0.3), CAT_SCALE * (1 + breath), CAT_SCALE);
    }
  }

  destroy(): void {
    this.group.removeFromParent();
    disposeTree(this.group);
  }
}
