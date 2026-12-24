import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { getTile } from '../../sim/level';
import { HACKATHON } from '../../sim/levels';
import { isWet } from '../../sim/spills';
import { Mechanics, leakTrickle, puddleField, puddlePart } from './Mechanics';

const map = HACKATHON.map;
const wet = map.marks.filter((m) => m.kind === 'wet');
const trickle = leakTrickle(map, wet);
const field = puddleField(wet, trickle);

function area(g: THREE.BufferGeometry | null): number {
  const p = g?.getAttribute('position');
  if (!p) return 0;
  let sum = 0;
  for (let i = 0; i < p.count; i += 3) {
    const [ax, az] = [p.getX(i + 1) - p.getX(i), p.getZ(i + 1) - p.getZ(i)];
    const [bx, bz] = [p.getX(i + 2) - p.getX(i), p.getZ(i + 2) - p.getZ(i)];
    sum += Math.abs(ax * bz - az * bx) / 2;
  }
  return sum;
}

describe('the joined puddle', () => {
  it('lies on tiles that are slippery all round, so it always shows wet', () => {
    expect(wet).toHaveLength(4);
    for (const t of wet) expect(isWet(map, {}, 0, t.x, t.y)).toBe(true);
  });

  it('covers most of every wet tile', () => {
    for (const t of wet) expect(area(puddlePart(field, t))).toBeGreaterThan(0.7);
  });

  it('has a wavy edge that varies about 0.12 tile', () => {
    const y = wet[0]?.y ?? 0;
    const depths: number[] = [];
    for (let x = 9; x <= 12; x += 0.05) {
      let top = y - 0.5;
      while (field(x, top) < 0) top += 0.002;
      depths.push(top - (y - 0.5));
    }
    const range = Math.max(...depths) - Math.min(...depths);
    expect(range).toBeGreaterThan(0.09);
    expect(range).toBeLessThan(0.17);
  });

  it('runs on over the line between two tiles', () => {
    const [a, b] = wet;
    if (!a || !b) throw new Error('no puddle');
    const x = (a.x + b.x) / 2;
    for (const dy of [-0.45, -0.38, 0, 0.38])
      expect(field(x - 1e-6, a.y + dy)).toBeCloseTo(field(x + 1e-6, a.y + dy), 2);
  });

  it('gets its water from the pool by a trickle no one takes for a wet tile', () => {
    expect(trickle).not.toBeNull();
    if (!trickle) return;
    const below = { x: trickle.into.x, y: trickle.into.y + 1 };
    expect(getTile(map, below.x, below.y)).toBe('floor');
    const a = area(puddlePart(field, below));
    expect(a).toBeGreaterThan(0.02);
    expect(a).toBeLessThan(0.12);
  });

  it('lies flat, facing up, its rim and its water side by side', () => {
    const [t] = wet;
    if (!t) throw new Error('no puddle');
    const water = puddlePart(field, t, 0.04);
    const n = water?.getAttribute('normal');
    for (let i = 0; i < (n?.count ?? 0); i++) expect(n?.getY(i)).toBeCloseTo(1);
    expect(area(water) + area(puddlePart(field, t, 0, 0.04))).toBeCloseTo(
      area(puddlePart(field, t)),
      3,
    );
  });
});

describe('puddles in a room without a joined one', () => {
  it('stay one plain square per tile', () => {
    const world = new THREE.Scene();
    new Mechanics(world, map);
    const squares: { at: number[]; width: number; opacity: number }[] = [];
    world.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const geometry: unknown = o.geometry;
      const material: unknown = o.material;
      if (!(geometry instanceof THREE.PlaneGeometry)) return;
      if (!(material instanceof THREE.MeshBasicMaterial)) return;
      const at = [o.position.x, o.position.z];
      squares.push({ at, width: geometry.parameters.width, opacity: material.opacity });
    });
    expect(squares).toEqual(wet.map((t) => ({ at: [t.x, t.y], width: 0.9, opacity: 0.18 })));
  });
});
