import type { LevelMap } from '../../../sim/level';
import { gridToWorld } from '../../projection';
import { tint } from '../kit';
import { CRAFT, sprintSpans } from '../prototype/levels';
import {
  boardRoll,
  brace,
  braceHolder,
  campusFlats,
  cranker,
  cutterTable,
  filmLamp,
  flatTree,
  giantSign,
  hillRange,
  hoister1,
  hoister2,
  offcut,
  judge,
  paintArm,
  painter,
  type PaperSize,
  ROPE_GRIPS,
  paperStands,
  skyPaper,
  taper,
} from '../setDressing/designSprint';
import type { SetPiece } from '../setDressing/shared';
import { type AliveKind, GROUND, type GroundPainter, type Scene, type ScenePiece } from './types';

/**
 * 5-2 Design Sprint's world (`docs/plan/design-sprint-environment.md`): a
 * set, not an outdoors. One roll of sky-blue paper hangs behind the hall and
 * runs out under the whole level; on it stand painted hills, a campus and
 * trees of board, and Mom's garage sign fifteen times bigger, still being
 * hoisted. Where the paper stops the workshop begins. The sun, the clouds,
 * the crank and the van are `prototype/`'s. Placed from the map. Pure data.
 */

interface Spot {
  x: number;
  z: number;
  yaw: number;
}

export interface DesignSprintPlan {
  /** The slab's edges. */
  left: number;
  right: number;
  front: number;
  /** The hall's back wall row and its left wall's column. */
  back: number;
  hall: number;
  paper: PaperSize;
  /**
   * Where a second sheet can come down in front of the sky: from `x0` to
   * `x1` at `z`, between `foot` (where the sky's sweep starts to bulge
   * forward) and `top` (just over the frame's top edge), as world heights.
   */
  sunset: { x0: number; x1: number; z: number; foot: number; top: number };
  sign: { x: number; z: number };
  people: Record<
    'hoister1' | 'hoister2' | 'cranker' | 'painter' | 'braceHolder' | 'taper' | 'judge',
    Spot
  >;
  lamp: Spot;
  roll: { x: number; z: number };
  offcut: { x: number; z: number };
  cutter: { x: number; z: number };
  braces: { x: number; z: number; side: -1 | 1 }[];
  tree: { x: number; z: number };
}

export function designSprintPlan(map: LevelMap): DesignSprintPlan | null {
  const spans = sprintSpans(map);
  if (!spans) return null;
  const { back, left: hallLeft, right: hallRight } = spans.hall;
  const left = -0.5;
  const right = map.width - 0.5;
  const front = map.height - 0.5;
  const sign = { x: hallLeft + 1.62, z: back - 2.4 };
  const [g0, g1] = ROPE_GRIPS;
  const grip = (g: (typeof ROPE_GRIPS)[number] | undefined, off: number): Spot => ({
    x: sign.x + (g?.[0] ?? 0) + off,
    z: sign.z + (g?.[2] ?? 0),
    yaw: -Math.PI / 2,
  });
  const tree = { x: right + 1.5, z: back - 2.1 };
  return {
    left,
    right,
    front,
    back,
    hall: hallLeft,
    paper: {
      x0: left - 0.75,
      x1: right + 1.9,
      back: back - 5.5,
      high: 3.6,
      front: front + 0.85,
      cut: { x: right + 0.5, z: back + 0.6 },
    },
    sunset: {
      x0: left - 0.75,
      x1: right + 1.9,
      z: back - 5.25,
      foot: GROUND + 0.45,
      top: GROUND + 2.3,
    },
    sign,
    people: {
      hoister1: grip(g0, 0.27),
      hoister2: grip(g1, 0.26),
      cranker: { x: hallRight + 0.95, z: back - 3.95, yaw: -Math.PI / 2 },
      painter: { x: tree.x - 0.85, z: tree.z + 0.35, yaw: 1.75 },
      braceHolder: { x: right + 1.12, z: 5.6, yaw: -1.0 },
      taper: { x: right + 1.01, z: 6.85, yaw: -2.3 },
      judge: { x: right + 1.35, z: back - 0.15, yaw: -2.3 },
    },
    lamp: { x: left - 1.85, z: 1.15, yaw: 0.72 },
    roll: { x: left - 1.6, z: 3.1 },
    offcut: { x: left + 3.0, z: front - 0.18 },
    cutter: { x: right + 1.45, z: 3.35 },
    braces: [
      { x: left, z: 1.1, side: -1 },
      { x: left, z: 4.6, side: -1 },
      { x: right, z: 4.9, side: 1 },
      { x: right, z: 6.1, side: 1 },
    ],
    tree,
  };
}

/** Undoes how dark the world outside is drawn (`DIM` in `Surroundings`). */
const FULL = 1 / 0.66;

/** The scene round `map`: pure and deterministic. */
export function designSprintScene(map: LevelMap): Scene {
  const pieces: ScenePiece[] = [];
  const plan = designSprintPlan(map);
  const empty: Scene = { horizon: CRAFT.workshop, ground: [], pieces, people: [], tufts: [] };
  if (!plan) return empty;
  const { left, right, front, back, paper, sign, people, tree } = plan;

  interface PutOptions {
    yaw?: number;
    variant?: number;
    y?: number;
    scale?: number;
    alive?: AliveKind;
    /** Multiplies its colors; 1 is as bright as the room. */
    shade?: number;
    row?: ScenePiece['row'];
    hot?: boolean;
  }
  const put = (piece: SetPiece, x: number, z: number, o: PutOptions = {}) => {
    const c = (o.shade ?? 0.9) * FULL;
    const s = o.scale ?? 1;
    pieces.push({
      piece,
      variant: o.variant ?? 0,
      at: gridToWorld(x, z, GROUND + (o.y ?? 0)),
      yaw: o.yaw ?? 0,
      scale: [s, s, s],
      tint: [c, c, c],
      row: o.row ?? 'near',
      ...(o.alive ? { alive: o.alive } : {}),
      ...(o.hot ? { hot: true } : {}),
    });
  };

  // ---- The sky, wall and floor in one sheet ----
  put(skyPaper(paper), 0, 0, { row: 'far', shade: 1 });
  put(paperStands(paper), 0, 0, { row: 'far' });

  // ---- The painted outdoors, light, bare, middling, dark: low where the sun goes down ----
  const h = plan.hall; // The hills are laid out from the hall's left wall.
  put(
    hillRange(
      'far',
      -3.4,
      9.1,
      [
        [-1.6, 2, 1.3],
        [2, 2.7, 1.62],
        [5.3, 1.9, 0.98],
        [7.8, 1.6, 1.06],
      ],
      [8.6],
    ),
    h,
    back - 4.5,
  );
  put(campusFlats, h + 6.7, back - 3.75);
  put(
    hillRange('mid', -3, 8.3, [
      [-1.7, 1.7, 0.8],
      [1.2, 2.4, 0.95],
      [4.9, 1.5, 0.5],
      [6.9, 1.7, 0.62],
    ]),
    h,
    back - 3.4,
  );
  put(
    hillRange('near', 4.75, 8.1, [
      [5.4, 1.5, 0.4],
      [7, 1.4, 0.5],
    ]),
    h,
    back - 2.75,
  );
  put(flatTree, h + 5.75, back - 2.75, { scale: 0.74 });
  put(flatTree, h - 1.55, back - 1.2, { scale: 0.95 });

  // ---- The giant sign ----
  put(giantSign, sign.x, sign.z, { shade: 1 });

  // ---- Backstage ----
  for (const s of plan.braces) put(brace, s.x, s.z, { yaw: s.side < 0 ? Math.PI : 0 });
  put(filmLamp, plan.lamp.x, plan.lamp.z, { yaw: plan.lamp.yaw, hot: true });
  put(boardRoll, plan.roll.x, plan.roll.z, { shade: 0.72 });
  put(cutterTable, plan.cutter.x, plan.cutter.z);

  // ---- In front: the sheet the outdoors was cut from ----
  put(offcut, plan.offcut.x, plan.offcut.z, { yaw: 0.02, shade: 0.75 });

  // ---- The designers ----
  const stand = (piece: SetPiece, s: Spot, o: PutOptions = {}) => {
    put(piece, s.x, s.z, { yaw: s.yaw, shade: 0.8, ...o });
  };
  stand(hoister1, people.hoister1, { alive: 'sway' });
  stand(hoister2, people.hoister2, { alive: 'sway' });
  stand(cranker, people.cranker, { alive: 'sway' });
  put(flatTree, tree.x, tree.z, { variant: 1 });
  stand(painter, people.painter);
  const { x, z, yaw } = people.painter;
  // The painter's left shoulder, on our side, turned along.
  const shoulder = { x: x - Math.cos(yaw) * 0.17, z: z + Math.sin(yaw) * 0.17 };
  stand(paintArm, { ...shoulder, yaw }, { y: 0.76, alive: 'peck' });
  stand(braceHolder, people.braceHolder);
  stand(taper, people.taper);
  stand(judge, people.judge);

  return {
    ...empty,
    ground: [{ kind: 'workshop', x0: left - 8, x1: right + 9, z0: paper.back - 5, z1: front + 4 }],
    painters: PAINTERS,
  };
}

/** The workshop's own floor: big cast slabs, close in tone. */
const workshop: GroundPainter = (b, g) => {
  const SIZE = 3.2;
  const lay = (x0: number, x1: number, z0: number, z1: number, color: number, y: number) =>
    b.box(x1 - x0, 0.004, z1 - z0, color, { at: [(x0 + x1) / 2, y, (z0 + z1) / 2] }, 0);
  lay(g.x0, g.x1, g.z0, g.z1, tint(CRAFT.workshop, -0.3), 0.001);
  for (let i = 0; g.x0 + i * SIZE < g.x1; i++)
    for (let k = 0; g.z0 + k * SIZE < g.z1; k++) {
      const x = g.x0 + i * SIZE;
      const z = g.z0 + k * SIZE;
      const tone = tint(CRAFT.workshop, -0.04 + ((i * 5 + k * 3) % 4) * 0.02);
      lay(x + 0.02, Math.min(g.x1, x + SIZE) - 0.02, z + 0.02, Math.min(g.z1, z + SIZE) - 0.02, tone, 0.006); // prettier-ignore
    }
};

const PAINTERS: Readonly<Record<string, GroundPainter>> = { workshop };
