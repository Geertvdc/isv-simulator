import type { LevelMap } from '../../../sim/level';
import { gridToWorld } from '../../projection';
import { BONFIRE_CONVEYOR, bonfireDrops, bonfireWalls, hallLives } from '../bonfire';
import type { Model } from '../kit';
import { FRONT_WALL_HEIGHT, WALL_HEIGHT } from '../layout';
import {
  POOL_BLUE,
  boardsModel,
  bulbModel,
  callPlateModel,
  campCounter,
  campFloorModel,
  campPlanModel,
  campWallModel,
  demoMatModel,
  demoStageModel,
  elevatorSignModel,
  ideaCardModel,
  polesModel,
  poolModel,
  quiltModel,
  serverFloorModel,
  stringLightsModel,
} from '../roomModels/campout';
import { noModel } from '../roomModels/twinTowers';
import { cushionHeap, floorLamp, serverBank } from '../setDressing/campoutWallTops';
import { type CampoutRoom, campoutRoom } from './campoutRoom';
import type { RoomDressing } from './types';

const ORIGIN = { x: 0, y: 0, z: 0 };
/** Things on a wall stand just over its cap. */
const TOP_LIFT = 0.004;

const plans = new WeakMap<LevelMap, CampoutRoom>();
function planOf(map: LevelMap): CampoutRoom {
  let p = plans.get(map);
  if (!p) {
    p = campoutRoom(map);
    plans.set(map, p);
  }
  return p;
}

/**
 * The great hall on hackathon night, 5-4 (wall theme `campout`, floor theme
 * `campoutFloors`; see `campoutRoom` for the plan and
 * `docs/plan/hackathon-environment.md` for the brief): a dark timber floor
 * round the fire, the design room as a blanket fort, the server room as the
 * one cold, bright place, the lift in one steel shell between them. The
 * walls are one piece per run, the floors one piece per room, all in world
 * coordinates. The fire, the belt and the folding walls are `../bonfire/`'s.
 */
export const CAMPOUT_ROOM: RoomDressing<CampoutRoom> = {
  plan: planOf,
  swapModels: { none: noModel },
  floor: {
    theme: 'campoutFloors',
    model: campFloorModel,
    look: (_x, _y, wear) => wear,
    tone: () => 1,
  },
  counter: campCounter,
  wet: POOL_BLUE,
  drops: bonfireDrops,
  conveyor: BONFIRE_CONVEYOR,
  movingTiles: bonfireWalls,
  campus: hallLives,
  placeStory(plan, _map, place) {
    // Keys starting with `floor` cast no shadow (see `MapView`).
    const world = (key: string, model: () => Model) => {
      place(key, model, { at: ORIGIN, yaw: 0 });
    };
    if (plan.boards.length > 0) world('floorGraphic:boards', () => boardsModel(plan.boards));
    if (plan.quilt.length > 0) world('floorGraphic:quilt', () => quiltModel(plan.quilt));
    if (plan.serverTiles.length > 0)
      world('floorGraphic:server', () => serverFloorModel(plan.serverTiles));
    const hallX = plan.spans?.serverEdge ?? 0;
    plan.runs.forEach((run, k) => {
      world(`run:${k}`, () => campWallModel(run, plan.poles, hallX));
    });
    if (plan.poles.length > 0) world('poles', () => polesModel(plan.poles, plan.doorPoles));
    const { lights, heap, lamp, bulb, planCap, demo, servers } = plan;
    if (lights) world('stringLights', () => stringLightsModel(lights));
    const top = (key: string, [x, y]: readonly [number, number], h: number, model: () => Model) => {
      place(key, model, { at: gridToWorld(x, y, h + TOP_LIFT), yaw: 0 });
    };
    if (heap) top('top:cushions', heap, FRONT_WALL_HEIGHT, cushionHeap);
    if (lamp) top('top:lamp', lamp, WALL_HEIGHT - 0.1, floorLamp);
    if (servers)
      place('servers', serverBank, { at: gridToWorld(servers[0] + 0.18, servers[1]), yaw: 0 });
    if (bulb) top('top:bulb', [bulb[0], bulb[1] + 0.36], WALL_HEIGHT, bulbModel);
    plan.cards.forEach(([x, y], k) => {
      place(`ideaCard:${k}`, () => ideaCardModel(k), { at: gridToWorld(x, y), yaw: 0 });
    });
    if (planCap)
      top('inlay:plan', [planCap.x0, planCap.y], FRONT_WALL_HEIGHT, () =>
        campPlanModel(planCap.x1 - planCap.x0),
      );
    if (demo) {
      const [w, x] = [demo.x1 - demo.x0 + 1, (demo.x0 + demo.x1) / 2];
      place('demoStage', () => demoStageModel(w), { at: gridToWorld(x, demo.y + 0.5), yaw: 0 });
      place('floorGraphic:demo', () => demoMatModel(w), { at: gridToWorld(x, demo.y - 1), yaw: 0 });
    }
    for (const p of plan.pools)
      place(`pool:${p.x1 - p.x0}`, () => poolModel(p.x1 - p.x0 + 1), {
        at: gridToWorld((p.x0 + p.x1) / 2, p.y),
        yaw: 0,
      });
    for (const [x, y] of plan.signs) {
      top('top:elevatorPitch', [x, y + 0.42], WALL_HEIGHT, elevatorSignModel);
      place('callPlate', callPlateModel, {
        at: gridToWorld(x < hallX ? x - 1 : x + 1, y + 1),
        yaw: 0,
      });
    }
  },
};
