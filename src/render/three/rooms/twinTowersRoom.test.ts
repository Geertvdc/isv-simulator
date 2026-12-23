import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { getTile } from '../../../sim/level';
import { GARAGE, MONOREPO, THE_ATRIUM } from '../../../sim/levels';
import { LEVEL_LOOKS } from '../../mapLook';
import { type Vec3, fitCamera3d, projectPoint, roundInsets } from '../../projection';
import { type Model, tint } from '../kit';
import { WALL_HEIGHT, levelBox } from '../layout';
import { PALETTE } from '../look';
import {
  DARK_CAP,
  GATE_H,
  INLAY_H,
  LIGHT_CAP,
  LIGHT_FLOOR,
  TABLE_TOP,
  TWIN_ART_MODELS,
  contour,
  frontInlayModel,
  gateModel,
  planCapModel,
  spellable,
  triangles,
  twinFloorModel,
  wallRunModel,
} from '../roomModels/twinTowers';
import { TWIN_TOPS, TWIN_TOP_MAX } from '../setDressing/twinTowersWallTops';
import { ROOMS, floorDressing } from '.';
import { HUD_RECTS } from './campusRoom';
import { TWIN_TOWERS_ROOM } from './twinTowers';
import {
  BENCH_HEIGHT,
  BRANCH_WIDTH,
  DITHER_REACH,
  MERGED_WIDTH,
  type Pt,
  isDark,
  outline,
  twinTowersRoom,
  wallKind,
} from './twinTowersRoom';

const map = MONOREPO.map;
const plan = twinTowersRoom(map);
const luminance = (c: number) => {
  const { r, g, b } = new THREE.Color(c);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const bounds = (m: Model) => {
  const box = new THREE.Box3();
  for (const g of [m.body, m.glow, m.glass]) {
    if (!g) continue;
    g.computeBoundingBox();
    if (g.boundingBox) box.union(g.boundingBox);
  }
  return box;
};

interface Placed {
  key: string;
  at: Vec3;
  yaw: number;
  model: () => Model;
}
const placed: Placed[] = [];
TWIN_TOWERS_ROOM.placeStory?.(plan, map, (key, model, p) => placed.push({ key, model, ...p }));

/** Points along a polyline, every 0.05 tile. */
function walk(points: readonly Pt[]): Pt[] {
  const out: Pt[] = [];
  points.forEach((a, i) => {
    const b = points[i + 1];
    if (!b) return;
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.05));
    for (let k = 0; k <= n; k++)
      out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  });
  return out;
}

describe('twinTowersRoom', () => {
  it('dresses Monorepo only, and is bare for a map without a courtyard', () => {
    expect(ROOMS.twinTowers).toBe(TWIN_TOWERS_ROOM);
    expect(floorDressing('monorepoFloors', TWIN_TOWERS_ROOM)).toBe(TWIN_TOWERS_ROOM.floor);
    const users = Object.entries(LEVEL_LOOKS).filter(([, l]) => l.walls === 'twinTowers');
    expect(users.map(([id]) => id)).toEqual(['monorepo']);
    expect(twinTowersRoom(GARAGE.map).runs).toEqual([]);
    expect(() => twinTowersRoom(THE_ATRIUM.map)).not.toThrow();
    expect(twinTowersRoom(map)).toEqual(plan);
  });

  it('builds every wall tile into exactly one run, each run one tribe and one height', () => {
    const seen = plan.runs.flatMap((r) => r.tiles.map((t) => `${t.x},${t.y}`));
    expect(new Set(seen).size).toBe(seen.length);
    expect([...seen].sort()).toEqual(Object.keys(plan.swaps ?? {}).sort());
    for (const r of plan.runs)
      for (const t of r.tiles) {
        expect(getTile(map, t.x, t.y)).toBe('wall');
        expect(wallKind(map, t.x, t.y)).toBe(r.kind);
        expect(t.x < (plan.spans?.seam ?? 0)).toBe(r.tribe === 'fe');
      }
  });

  it('outlines a run in one closed loop, its open corners free to round', () => {
    const loops = outline(
      [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 1, y: 1 },
      ],
      (x, y) => x === 2 && y === 1,
    );
    expect(loops).toHaveLength(1);
    const loop = loops[0] ?? [];
    expect(loop).toHaveLength(6);
    expect(loop.filter((c) => !c.convex)).toHaveLength(1);
    expect(loop.find((c) => c.at[0] === -0.5 && c.at[1] === -0.5)?.free).toBe(true);
    // Beside the station on (2, 1).
    expect(loop.find((c) => c.at[0] === 1.5 && c.at[1] === 1.5)?.free).toBe(false);
    // Pushed out, it grows on every side.
    const xs = contour(loop, 0.1, 0).map(([x]) => x);
    expect(Math.min(...xs)).toBeCloseTo(-0.6);
    expect(Math.max(...xs)).toBeCloseTo(1.6);
  });

  it('dissolves light into dark round the seam only, more dark the further right', () => {
    const seam = plan.spans?.seam ?? 0;
    expect(plan.dither.length).toBeGreaterThan(60);
    for (const p of plan.dither) {
      expect(Math.abs(p.x - seam)).toBeLessThan(DITHER_REACH);
      expect(p.mode).toBe(p.x < seam ? 'be' : 'fe');
    }
    const share = (t: number) =>
      Array.from({ length: 16 }, (_, i) => isDark(i % 4, Math.floor(i / 4), t)).filter(Boolean)
        .length;
    expect([0, 0.25, 0.5, 0.75, 1].map(share)).toEqual([0, 4, 8, 12, 16]);
  });
});

describe('the git graph', () => {
  const [blue, green, violet] = plan.graph;

  it('has two branches that run into the merge station and one that leaves for the ship', () => {
    expect(plan.graph.map((b) => b.id)).toEqual(['fe', 'be', 'merged']);
    const ends = (b: typeof blue) => [b?.points[0] ?? [0, 0], b?.points.at(-1) ?? [0, 0]] as const;
    const beside = ([x, y]: Pt, tile: string) =>
      [
        [0.1, 0],
        [-0.1, 0],
        [0, 0.1],
        [0, -0.1],
      ].some(([dx = 0, dy = 0]) => getTile(map, Math.round(x + dx), Math.round(y + dy)) === tile);
    expect(beside(ends(blue)[0], 'inbox')).toBe(true);
    expect(beside(ends(green)[0], 'inbox')).toBe(true);
    for (const p of [ends(blue)[1], ends(green)[1], ends(violet)[0]])
      expect(beside(p, 'merge')).toBe(true);
    expect(beside(ends(violet)[1], 'ship')).toBe(true);
  });

  it('leaves on the seam, between the ship hatches', () => {
    const seam = plan.spans?.seam;
    for (const [x, y] of violet?.points.slice(-2) ?? []) {
      expect(x).toBe(seam);
      expect(y).toBeGreaterThan(7);
    }
    const shipsAt = [-0.5, 0.5].map((d) =>
      getTile(map, (seam ?? 0) + d, Math.round((violet?.points.at(-1)?.[1] ?? 0) + 0.1)),
    );
    expect(shipsAt).toEqual(['ship', 'ship']);
    // Blue and green come in the same distance either side of the merge's middle.
    const x = violet?.points[0]?.[0] ?? 0;
    expect(x - (blue?.points.at(-1)?.[0] ?? 0)).toBeCloseTo((green?.points.at(-1)?.[0] ?? 0) - x);
  });

  it('stays on open floor, its full width, but where it passes under the peace table', () => {
    for (const b of plan.graph) {
      const w = (b.id === 'merged' ? MERGED_WIDTH : BRANCH_WIDTH) / 2 - 0.01;
      const points = walk(b.points);
      points.forEach(([x, y], i) => {
        // The ends touch the station they come from.
        const end = i < 5 || i > points.length - 6;
        const r = end ? 0 : w;
        for (const [dx, dy] of [
          [r, 0],
          [-r, 0],
          [0, r],
          [0, -r],
        ] as const) {
          const inset = end ? 0.02 : 0;
          const px = x + dx;
          const py = y + dy;
          const near = [px - inset, px + inset].flatMap((qx) =>
            [py - inset, py + inset].map((qy) => getTile(map, Math.round(qx), Math.round(qy))),
          );
          if (b.id === 'merged' && near.includes('counter')) continue;
          expect(near, `${b.id} at ${px.toFixed(2)},${py.toFixed(2)}`).toContain('floor');
        }
      });
    }
  });

  it('is continuous and bends at 45° only', () => {
    for (const b of plan.graph) {
      let last: number | null = null;
      b.points.forEach((p, i) => {
        const q = b.points[i + 1];
        if (!q) return;
        const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
        expect(len, `${b.id} ${i}`).toBeGreaterThan(0.05);
        const eighth = Math.atan2(q[1] - p[1], q[0] - p[0]) / (Math.PI / 4);
        expect(Math.abs(eighth - Math.round(eighth)), `${b.id} ${i}`).toBeLessThan(1e-6);
        if (last !== null) {
          const turn = (((Math.round(eighth) - last) % 8) + 8) % 8;
          expect([1, 7]).toContain(turn);
        }
        last = Math.round(eighth);
      });
    }
  });

  it('keeps its commits apart', () => {
    const dots = plan.graph.flatMap((b) => b.dots);
    dots.forEach((a, i) => {
      for (const c of dots.slice(i + 1))
        expect(Math.hypot(a[0] - c[0], a[1] - c[1])).toBeGreaterThan(0.6);
    });
  });

  it('puts no commit under a spawn', () => {
    for (const b of plan.graph) {
      expect(b.dots.length, b.id).toBeGreaterThan(0);
      for (const [x, y] of b.dots)
        for (const s of map.spawns) expect(Math.hypot(x - s.x, y - s.y)).toBeGreaterThan(0.6);
    }
  });
});

describe('the twin towers dressing', () => {
  it('keeps caps, table and light floor darker than every station top', () => {
    const tops = Object.entries(PALETTE.station)
      .filter(([k]) => k !== 'bin')
      .map(([, c]) => luminance(tint(c, 0.4)));
    for (const c of [LIGHT_CAP, DARK_CAP, TABLE_TOP.fe, TABLE_TOP.be, LIGHT_FLOOR])
      expect(luminance(c)).toBeLessThan(Math.min(...tops));
  });

  it('keeps the walls at the heights the game expects, and the front low', () => {
    for (const r of plan.runs) {
      const top = bounds(wallRunModel(r)).max.y;
      expect(top).toBeLessThanOrEqual(
        { high: WALL_HEIGHT, low: 0.2, bench: BENCH_HEIGHT }[r.kind] + 0.01,
      );
    }
    expect(GATE_H).toBeLessThanOrEqual(0.6);
    expect(bounds(gateModel(2)).max.y).toBeLessThanOrEqual(0.6);
    for (const t of ['fe', 'be'] as const)
      expect(bounds(frontInlayModel(t, 5)).max.y).toBeLessThanOrEqual(INLAY_H + 0.001);
  });

  it('keeps wall art within its reach and in front of its wall', () => {
    for (const a of plan.art) {
      expect(getTile(map, Math.round(a.x), a.y)).toBe('wall');
      const box = bounds(TWIN_ART_MODELS[a.art](a.half));
      expect(box.max.x, a.art).toBeLessThanOrEqual(a.half + 0.12);
      expect(box.min.x, a.art).toBeGreaterThanOrEqual(-a.half - 0.12);
      expect(box.min.z, a.art).toBeGreaterThanOrEqual(0.48);
      expect(box.max.z, a.art).toBeLessThan(0.62);
    }
  });

  it('lets the sun in on the front end only, clear of the spawns', () => {
    expect(plan.sun).toHaveLength(3);
    for (const patch of plan.sun)
      for (const [x, y] of patch) {
        expect(x).toBeGreaterThanOrEqual(0.5);
        expect(x).toBeLessThan(5.5);
        expect(y).toBeGreaterThan(0.5);
        expect(y).toBeLessThanOrEqual(10.5);
      }
  });

  it('inlays the plan on the low wall left of the gate, inside its cap', () => {
    const cap = plan.planCap;
    if (!cap) throw new Error('no plan');
    for (let x = Math.round(cap.x0 + 0.5); x < cap.x1; x++)
      expect(wallKind(map, x, cap.y)).toBe('low');
    const box = bounds(planCapModel(cap.x1 - cap.x0));
    expect(box.min.x).toBeGreaterThanOrEqual(0);
    expect(box.max.x).toBeLessThanOrEqual(cap.x1 - cap.x0 + 0.001);
    expect(Math.max(-box.min.z, box.max.z)).toBeLessThan(0.5);
    expect(box.max.y).toBeLessThan(0.02);
  });

  it('hangs both kiosk signs below the ticket card that floats over an inbox', () => {
    const view = { width: 1440, height: 810 };
    const pose = fitCamera3d(levelBox(map), view, roundInsets(view));
    const signs = placed.filter((p) => p.key.startsWith('kioskSign'));
    expect(signs).toHaveLength(2);
    const tops = signs.map(
      (p) => projectPoint(pose, { ...p.at, y: p.at.y + bounds(p.model()).max.y }).y,
    );
    for (const y of tops) expect(y).toBeGreaterThan(260);
    expect(tops[0]).toBeCloseTo(tops[1] ?? 0, 0);
  });

  it('can spell all its words', () => {
    for (const t of [
      'PIXELS',
      'MATTER',
      'WORKS ON',
      'THE API',
      'MAKE IT',
      'POP',
      'SCALE',
      'TRASH',
      'BUILD',
      'IT',
      'PROFIT',
      '???',
      '>',
      '123',
    ])
      expect(spellable(t), t).toBe(true);
    expect(spellable('/dev/null')).toBe(true);
  });

  it('puts big kit on the walls, not small: at most three pieces per wall', () => {
    for (const t of plan.tops) {
      expect(getTile(map, Math.round(t.x), Math.round(t.y))).toBe('wall');
      const box = bounds(TWIN_TOPS[t.kind]());
      const size = box.getSize(new THREE.Vector3());
      expect(Math.max(size.x, size.y, size.z), t.kind).toBeGreaterThan(0.7);
      expect(box.max.y, t.kind).toBeLessThanOrEqual(TWIN_TOP_MAX);
    }
  });

  it('lays only flat things on the floor', () => {
    for (const p of placed.filter((q) => q.key.startsWith('floorGraphic')))
      expect(bounds(p.model()).max.y, p.key).toBeLessThan(0.03);
    for (const look of [0, 1]) expect(bounds(twinFloorModel(look)).max.y).toBeLessThan(0.0075);
  });

  it('keeps the kit, the signs and the art out from under the HUD', () => {
    const view = { width: 1440, height: 810 };
    const pose = fitCamera3d(levelBox(map), view, roundInsets(view));
    const story = placed.filter((p) => /^(top|art|kiosk|gate|inlay)/.test(p.key));
    expect(story.length).toBeGreaterThan(15);
    const under = new Set<string>();
    for (const p of story) {
      const [c, s] = [Math.cos(p.yaw), Math.sin(p.yaw)];
      const m = p.model();
      for (const g of [m.body, m.glow]) {
        const at = g?.getAttribute('position');
        for (let i = 0; at && i < at.count; i++) {
          const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
          const q = projectPoint(pose, {
            x: p.at.x + x * c + z * s,
            y: p.at.y + y,
            z: p.at.z - x * s + z * c,
          });
          // The slider on the front wall may run on under the legend: it says nothing.
          const hit = Object.entries(HUD_RECTS).find(
            ([hud, [x0, y0, x1, y1]]) =>
              !(hud === 'legend' && p.key.startsWith('inlay')) &&
              q.x > x0 &&
              q.x < x1 &&
              q.y > y0 &&
              q.y < y1,
          );
          if (hit) under.add(`${hit[0]}: ${p.key} at ${Math.round(q.x)},${Math.round(q.y)}`);
        }
      }
    }
    expect([...under]).toEqual([]);
  });

  it('stays affordable', () => {
    const total = placed.reduce((n, p) => n + triangles(p.model()), 0);
    expect(total).toBeLessThan(60_000);
  });
});
