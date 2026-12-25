import * as THREE from 'three';
import { TICKS_PER_SECOND } from '../../../sim/balance';
import type { LevelMap } from '../../../sim/level';
import { gridToWorld } from '../../projection';
import { AMBIENT_KEY } from '../atmosphere';
import { type Model, kitMaterials } from '../kit';
import { WALL_HEIGHT } from '../layout';
import { PROTOTYPE_CONVEYOR, prototypeDoors, prototypeLife } from '../prototype';
import {
  boardRunModel,
  boxTable,
  braceModel,
  drawingModel,
  hatchModel,
  ideasBoxModel,
  jointsModel,
  matPrintModel,
  matTileModel,
  paperModel,
  planCapModel,
  prototypeCapModel,
  shipCapModel,
  slabEdgeModel,
  slabTileModel,
  thisWayUpModel,
} from '../roomModels/cardboard';
import { noModel } from '../roomModels/twinTowers';
import {
  CAT_BACK,
  catBack,
  catBox,
  giantScissors,
  prodPair,
  tapeRoll,
} from '../setDressing/cardboardWallTops';
import { disposeTree } from '../stage';
import { disposeKit, meshOf } from '../towers/mesh';
import { type CardboardRoom, type Pt, cardboardRoom } from './cardboardRoom';
import type { CampusLook, RoomDressing } from './types';

const ORIGIN = { x: 0, y: 0, z: 0 };
/** Things on a wall stand just over its cap; drawings lie just off its face. */
const LIFT = 0.008;
const FACE = 0.5 + 0.006;

const plans = new WeakMap<LevelMap, CardboardRoom>();
function planOf(map: LevelMap): CardboardRoom {
  let p = plans.get(map);
  if (!p) {
    p = cardboardRoom(map);
    plans.set(map, p);
  }
  return p;
}

/** One breath of Segfault's, in seconds, and how far its back swells. */
const BREATH = { seconds: 3.6, swell: 0.05 };

/** Everything that moves in the set (`prototypeLife`), and Segfault breathing in its box; still on `low`. */
function lifeInTheSet(root: THREE.Group, map: LevelMap): CampusLook {
  const set = prototypeLife(root, map);
  const materials = kitMaterials();
  const back = meshOf(catBack(), materials);
  // The stage hides what is marked ambient on `low`.
  const probe = new THREE.Object3D();
  probe.userData[AMBIENT_KEY] = true;
  const { cat } = planOf(map);
  if (cat) {
    const at = gridToWorld(cat[0], cat[1], WALL_HEIGHT + LIFT);
    back.position.set(at.x + CAT_BACK.x, at.y + CAT_BACK.y, at.z + CAT_BACK.z);
    root.add(back, probe);
  }
  return {
    sync(state, timeMs) {
      set.sync(state, timeMs);
      const t = probe.visible ? state.tick / TICKS_PER_SECOND : 0;
      const breath = 1 + Math.sin((t / BREATH.seconds) * Math.PI * 2) * BREATH.swell;
      back.scale.set(1, breath, 1);
    },
    destroy() {
      set.destroy();
      probe.removeFromParent();
      back.removeFromParent();
      disposeTree(back);
      disposeKit(materials);
    },
  };
}

/**
 * The cardboard office, 5-2 Design Sprint (wall theme `cardboard`, floor
 * theme `cardboardFloors`; see `cardboardRoom` for the plan and
 * `docs/plan/design-sprint-environment.md` for the brief): the design team's
 * life-size prototype of an office, in cardboard and marker pen, on a violet
 * cutting mat. The walls are one flat of board per run and the floors one
 * piece each, in world coordinates. The revolving door, the belt and
 * everything that moves are `../prototype/`'s.
 */
export const CARDBOARD_ROOM: RoomDressing<CardboardRoom> = {
  plan: planOf,
  swapModels: { none: noModel },
  floor: { theme: 'cardboardFloors', model: matTileModel, look: () => 0, tone: () => 1 },
  foundation: { model: slabTileModel, looks: 1 },
  counter: boxTable,
  conveyor: PROTOTYPE_CONVEYOR,
  revolvingDoors: prototypeDoors,
  campus: lifeInTheSet,
  placeStory(plan, map, place) {
    if (!plan.spans) return;
    // Keys starting with `floor` or `slab:` cast no shadow (see `MapView`).
    const world = (key: string, model: () => Model) => {
      place(key, model, { at: ORIGIN, yaw: 0 });
    };
    world('floorGraphic:mat', () => matPrintModel(plan));
    world('floorGraphic:paper', () => paperModel(plan, map));
    world('slab:edge', () => slabEdgeModel(plan.edges));
    plan.runs.forEach((run, k) => {
      world(`run:${k}`, () => boardRunModel(run));
    });
    world('inlay:joints', () => jointsModel(plan.drawings));
    for (const d of plan.drawings)
      place(`drawing:${d.kind}`, () => drawingModel(d), {
        at: gridToWorld(d.x, d.y + FACE),
        yaw: 0,
      });
    for (const a of plan.arrows)
      place('drawing:up', thisWayUpModel, {
        at: gridToWorld(a.x + a.faces * FACE, a.y),
        yaw: (a.faces * Math.PI) / 2,
      });
    const { prototype, shipIt, thePlan, hatch, inbox } = plan;
    if (prototype) world('inlay:prototype', () => prototypeCapModel(prototype));
    if (thePlan) world('inlay:plan', () => planCapModel(thePlan));
    if (shipIt) world('inlay:ship', () => shipCapModel(shipIt));
    if (hatch)
      place('hatch', () => hatchModel(hatch.x1 - hatch.x0), {
        at: gridToWorld((hatch.x0 + hatch.x1) / 2, hatch.y),
        yaw: 0,
      });
    if (inbox)
      place('ideas', ideasBoxModel, { at: gridToWorld(inbox.x - 0.52, inbox.y1 - 0.1), yaw: 0 });
    const top = (key: string, at: Pt | null, model: () => Model, yaw = 0) => {
      if (at) place(key, model, { at: gridToWorld(at[0], at[1], WALL_HEIGHT + LIFT), yaw });
    };
    top('top:cat', plan.cat, catBox);
    top('top:prod', plan.prod, prodPair);
    top('top:scissors', plan.scissors, giantScissors, 0.12);
    top('top:tape', plan.roll, tapeRoll);
    for (const s of plan.braces)
      place('brace', braceModel, { at: gridToWorld(s.x, s.y), yaw: s.out > 0 ? 0 : Math.PI });
  },
  flat: new Set(['inlay:joints', 'inlay:prototype', 'inlay:plan', 'inlay:ship']),
};
