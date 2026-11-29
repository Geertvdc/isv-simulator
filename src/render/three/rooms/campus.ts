import type { LevelMap } from '../../../sim/level';
import { gridToWorld } from '../../projection';
import { WALL_HEIGHT } from '../layout';
import {
  CAMPUS_ART_MODELS,
  CAMPUS_FOUNDATION_LOOKS,
  CAMPUS_PIER_MODELS,
  CAMPUS_SWAP_MODELS,
  campusCounter,
  campusDefaultWall,
  campusFloorModel,
  campusFoundationModel,
  campusLook,
  campusTone,
  chuteModel,
  dockModel,
  hatchModel,
  washerModel,
} from '../roomModels/campus';
import { CAMPUS_TOPS } from '../setDressing/campusWallTops';
import { ATRIUM_CONVEYOR, atriumDrops } from '../atrium/drops';
import { atriumCampus } from '../atrium/life';
import { type CampusRoom, campusRoom } from './campusRoom';
import { OUT_YAW } from './towerRoom';
import type { RoomDressing } from './types';

/** Wall-top kit stands just over the coping. */
const TOP_LIFT = 0.004;

/** Story pieces that are flat or thin (art on a face): they cast no shadow. */
const FLAT = new Set<string>(Object.keys(CAMPUS_ART_MODELS).map((a) => `art:${a}`));

const plans = new WeakMap<LevelMap, CampusRoom>();
function planOf(map: LevelMap): CampusRoom {
  let p = plans.get(map);
  if (!p) {
    p = campusRoom(map);
    plans.set(map, p);
  }
  return p;
}

/**
 * MONOLITH's old campus, now YOTTA's, 5-1 The Atrium (wall theme `campus`,
 * floor theme `campusFloors`; see `campusRoom` for the plan and
 * `docs/plan/the-atrium-environment.md` for the brief): two office wings
 * across a glass atrium the week YOTTA moved in. Board-formed concrete
 * walls under cool precast coping, oak fins where they look into the
 * atrium; the west wing YOTTA's (pale oak, its rug and chair mats, the
 * `yotta.` poster, the original roadmap, the sprint board, the team's
 * photos, the garage photo in a case on its front corner pier with a plant
 * on top, its own kit on the tops), the east wing still MONOLITH's (grey M
 * carpet in a black-and-gilt border, worn from the bug queue to the tests,
 * YOTTA's first new tiles by the belt, black lacquer with the M under a
 * sticker, gilt-framed values, the trophy cabinet along its corner pier,
 * pale squares where pictures hung, its leftovers on the tops); the mail room's hatch
 * behind the inbox, the release dock behind the ship, the OLD BRAND chute
 * behind the bin; black steel wall-washers on the back faces' tops (the
 * Light track's spots shine from `CampusRoom.washers`). The atrium itself
 * (the drop, the lobby, the belts' bodies, the travelator) is
 * `../atrium/`'s.
 */
export const CAMPUS_ROOM: RoomDressing<CampusRoom> = {
  plan: planOf,
  wall: { model: campusDefaultWall, looks: 3 },
  floor: { theme: 'campusFloors', model: campusFloorModel, look: campusLook, tone: campusTone },
  foundation: { model: campusFoundationModel, looks: CAMPUS_FOUNDATION_LOOKS },
  counter: campusCounter,
  swapModels: CAMPUS_SWAP_MODELS,
  flat: FLAT,
  drops: atriumDrops,
  conveyor: ATRIUM_CONVEYOR,
  campus: atriumCampus,
  placeStory(plan, _map, place) {
    for (const a of plan.art)
      place(`art:${a.art}`, CAMPUS_ART_MODELS[a.art], { at: gridToWorld(a.x, a.y), yaw: 0 });
    for (const p of plan.piers)
      place(`pier:${p.art}:${p.span}`, () => CAMPUS_PIER_MODELS[p.art](p.span), {
        at: gridToWorld(p.x, p.y),
        yaw: p.yaw,
      });
    for (const t of plan.tops)
      place(`top:${t.kind}`, CAMPUS_TOPS[t.kind], {
        at: gridToWorld(t.x + t.dx, t.y + t.dy, t.h + TOP_LIFT),
        yaw: t.yaw,
      });
    for (const at of plan.washers) place('washer', washerModel, { at, yaw: 0 });
    if (plan.hatch) {
      const span = plan.hatch.tiles.length;
      place(`hatch:${span}`, () => hatchModel(span), {
        at: gridToWorld(plan.hatch.mid.x, plan.hatch.mid.y),
        yaw: OUT_YAW[plan.hatch.side],
      });
    }
    if (plan.dock) {
      const span = plan.dock.tiles.length;
      const yaw = OUT_YAW[plan.dock.side];
      place(`dock:${span}`, () => dockModel(span, yaw), {
        at: gridToWorld(plan.dock.mid.x, plan.dock.mid.y),
        yaw,
      });
    }
    if (plan.chute) {
      const yaw = OUT_YAW[plan.chute.side];
      place('chute', () => chuteModel(yaw), {
        at: gridToWorld(plan.chute.mid.x, plan.chute.mid.y),
        yaw,
      });
    }
  },
};

/** The height wall-top props stand at, for the tests. */
export const CAMPUS_TOP_Y = WALL_HEIGHT + TOP_LIFT;
