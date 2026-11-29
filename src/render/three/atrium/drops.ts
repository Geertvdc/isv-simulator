import { type LevelMap, conveyorAt, getTile, markAt } from '../../../sim/level';
import { gridToWorld } from '../../projection';
import { facingYaw } from '../layout';
import type { ConveyorDressing, Place } from '../rooms/types';
import { ticketModel } from '../ticketModels';
import {
  backWallModel,
  backLawnModel,
  balustradeModel,
  beltBodyModel,
  beltTrussModel,
  benchModel,
  combPlateModel,
  compassRoseModel,
  derekCutoutModel,
  frontWallModel,
  lobbyFloorModel,
  lobbyPlantModel,
  newelModel,
  pavingModel,
  planPrintModel,
  prodTrunkModel,
  railingModel,
  receptionDeskModel,
  sidesModel,
  skybridgeEdgeModel,
  spilledPapersModel,
  travelatorColumnModel,
  travelatorEdgeModel,
  treadSkirtModel,
  wagonExhibitModel,
  yottaRugModel,
} from './models';
import { type AtriumPlan, atriumPlan } from './plan';

/** Yaw that turns a model's front (+z) toward grid step (dx, dy). */
const toward = (dx: number, dy: number): number => Math.atan2(dx, dy);
const ORIGIN = { x: 0, y: 0, z: 0 };

/**
 * The atrium's static build (`RoomDressing.drops`): one continuous space
 * under every gap column instead of a pit per tile. The marble lobby a
 * storey down with its story pieces, the wings' façades and the glass end
 * walls, the bridges' faces over the drop, the railings where gaps meet
 * floor, the travelator's balustrade, skirts and comb plates, and the
 * paving in front of and behind the atrium.
 */
export function atriumDrops(map: LevelMap, place: Place): void {
  const plan = atriumPlan(map);
  if (!plan) return;
  const y = plan.floorY;
  const s = plan.spots;
  const world = (key: string, build: () => ReturnType<typeof lobbyFloorModel>) => {
    place(`atrium:${key}`, build, { at: ORIGIN, yaw: 0 });
  };

  // The room itself.
  world('floor', () => lobbyFloorModel(plan));
  world('back', () => backWallModel(plan));
  world('sides', () => sidesModel(plan));
  world('front', () => frontWallModel(plan));
  world('pavingFront', () => pavingModel(plan, plan.front, plan.front + 3.5, true));
  world('lawnBack', () => backLawnModel(plan, plan.back - 9, plan.back - 0.12));

  // The story down in the lobby.
  const at = (x: number, z: number, lift = 0) => ({ x, y: y + lift, z });
  place('atrium:rose', () => compassRoseModel(), { at: at(s.rose.x, s.rose.z), yaw: 0 });
  place('atrium:rug', yottaRugModel, { at: at(s.rug.x, s.rug.z, 0.006), yaw: s.rug.yaw });
  place('atrium:desk', () => receptionDeskModel(), { at: at(s.desk.x, s.desk.z), yaw: 0 });
  place('atrium:plan', planPrintModel, { at: { x: s.plan.x, y: s.plan.y, z: s.plan.z }, yaw: 0 });
  place('atrium:derek', derekCutoutModel, { at: at(s.derek.x, s.derek.z), yaw: s.derek.yaw });
  place('atrium:wagon', wagonExhibitModel, { at: at(s.wagon.x, s.wagon.z), yaw: s.wagon.yaw });
  place('atrium:bench', benchModel, { at: at(s.bench.x, s.bench.z), yaw: s.bench.yaw });
  place('atrium:prod', prodTrunkModel, { at: at(s.tree.x, s.tree.z), yaw: 0 });
  for (const t of s.tickets) {
    place('atrium:ticket', () => ticketModel('feature'), { at: at(t.x, t.z), yaw: t.yaw });
    place('atrium:papers', spilledPapersModel, { at: at(t.x, t.z), yaw: t.yaw });
  }
  // MONOLITH's sad palms against the back wall's corners.
  for (const x of [plan.x0 + 0.3, plan.x1 - 0.3])
    place('atrium:palm', lobbyPlantModel, { at: at(x, plan.back + 0.3), yaw: 0 });

  // The bridges' faces over the drop.
  const w = plan.x1 - plan.x0;
  const cx = (plan.x0 + plan.x1) / 2;
  for (const bridge of plan.bridges) {
    if (!bridge.openFront) continue;
    const front = { x: cx, y: 0, z: bridge.row + 0.5 };
    // MONOLITH's enamel sign goes on the belt over the deepest view down (its front window two rows or more).
    const view = plan.windows.find((win) => win.z0 === bridge.row + 0.5);
    const sign = !!view && view.z1 - view.z0 >= 2;
    if (bridge.kind === 'belt')
      place(`atrium:truss:${sign ? 'sign' : 'plain'}`, () => beltTrussModel(w, sign), {
        at: front,
        yaw: 0,
      });
    else if (bridge.kind === 'skybridge')
      place('atrium:skyEdge', () => skybridgeEdgeModel(w), { at: front, yaw: 0 });
  }

  // Railings where a gap meets floor.
  for (const r of plan.railings)
    place('atrium:railing', railingModel, { at: gridToWorld(r.x, r.y), yaw: toward(r.dx, r.dy) });

  placeTravelators(map, plan, place);
}

/** The travelators' static parts: skirts, comb plates, the outer balustrade with its newels, its edge, its columns. */
function placeTravelators(map: LevelMap, plan: AtriumPlan, place: Place): void {
  const tiles = map.marks.filter((m) => m.kind === 'travelator');
  const isQ = (x: number, y: number) => markAt(map, x, y) === 'travelator';
  const outside = (x: number, y: number) => {
    const t = getTile(map, x, y);
    return t === null || t === 'void';
  };
  for (const { x, y } of tiles) {
    const alongX = isQ(x - 1, y) || isQ(x + 1, y);
    const [ax, ay] = alongX ? [1, 0] : [0, 1];
    place('atrium:skirt', treadSkirtModel, { at: gridToWorld(x, y), yaw: toward(ax, ay) });
    // Comb plates where the run meets still floor.
    for (const sgn of [-1, 1]) {
      if (isQ(x + ax * sgn, y + ay * sgn)) continue;
      place('atrium:comb', combPlateModel, {
        at: gridToWorld(x, y),
        yaw: toward(ax * sgn, ay * sgn),
      });
    }
    // The balustrade on each outer side (open to the outside), the edge under it, columns outside the atrium.
    const sides: [number, number][] = alongX
      ? [
          [0, 1],
          [0, -1],
        ]
      : [
          [1, 0],
          [-1, 0],
        ];
    for (const [dx, dy] of sides) {
      if (!outside(x + dx, y + dy)) continue;
      place('atrium:balustrade', balustradeModel, { at: gridToWorld(x, y), yaw: toward(dx, dy) });
      for (const sgn of [-1, 1]) {
        if (isQ(x + ax * sgn, y + ay * sgn)) continue;
        place('atrium:newel', newelModel, {
          at: gridToWorld(x + ax * sgn * 0.44, y + ay * sgn * 0.44),
          yaw: toward(dx, dy),
        });
      }
      if (dy === 1) {
        place('atrium:travEdge', () => travelatorEdgeModel(1), {
          at: gridToWorld(x, y + 0.5),
          yaw: 0,
        });
        const inAtrium = x > plan.x0 && x < plan.x1;
        if (!inAtrium && (x + y) % 2 === 0)
          place('atrium:column', travelatorColumnModel, {
            at: gridToWorld(x, y + 0.36),
            yaw: 0,
          });
      }
    }
  }
}

/** Belt tiles in a straight run with the same way: is (x, y) + step the same belt? */
function sameBelt(map: LevelMap, x: number, y: number, dx: number, dy: number): boolean {
  const here = conveyorAt(map, x, y);
  const there = conveyorAt(map, x + dx, y + dy);
  return !!here && !!there && here.dir.x === there.dir.x && here.dir.y === there.dir.y;
}

/**
 * MONOLITH's old mail belts (`RoomDressing.conveyor`): each tile's body by
 * where it sits in its run (the tail and head get the drums) and which side
 * the camera sees.
 */
export const ATRIUM_CONVEYOR: ConveyorDressing = {
  kind(map, x, y) {
    const belt = conveyorAt(map, x, y);
    if (!belt) return 'mid:1';
    const { x: dx, y: dy } = belt.dir;
    const end = !sameBelt(map, x, y, -dx, -dy)
      ? 'tail'
      : !sameBelt(map, x, y, dx, dy)
        ? 'head'
        : 'mid';
    // Local +x points to world (cos yaw, −sin yaw): the side with +z in it is the one the camera sees.
    const face = -Math.sin(facingYaw(belt.dir)) >= 0 ? 1 : -1;
    return `${end}:${face}`;
  },
  model(kind) {
    const [end, face] = kind.split(':');
    const e = end === 'tail' ? -1 : end === 'head' ? 1 : 0;
    return beltBodyModel(e, face === '-1' ? -1 : 1);
  },
};
