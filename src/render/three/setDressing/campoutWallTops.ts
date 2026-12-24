import * as THREE from 'three';
import { type Model, ModelBuilder } from '../kit';

/**
 * The few large things on and in 5-4's walls: a floor lamp behind the
 * fort's blankets and the event's servers. Each
 * stands on the origin.
 */

/** A floor lamp: its shade over the wall's top. */
export function floorLamp(): Model {
  const b = new ModelBuilder();
  b.cylinder(0.025, 0.025, 0.5, 0x2a2f38, { at: [0, 0.25, 0] }, 8);
  b.cylinder(0.17, 0.3, 0.3, 0x8f7a58, { at: [0, 0.6, 0] }, 24);
  b.add(
    new THREE.CircleGeometry(0.15, 24).rotateX(-Math.PI / 2),
    0xc4924a,
    { at: [0, 0.752, 0] },
    'glow',
  );
  return b.build();
}

export const SERVERS = { w: 0.96, h: 1.21 } as const;

/** Two white server cabinets side by side, facing +z, built into the end of the wall and hardly over its cap. */
export function serverBank(): Model {
  const b = new ModelBuilder();
  const n = 2;
  const { w, h } = SERVERS;
  const cw = w / n;
  for (let k = 0; k < n; k++) {
    const x = (k - (n - 1) / 2) * cw;
    b.box(cw - 0.02, h, 1.02, 0x8794a0, { at: [x, h / 2, 0] }, 0.02);
    b.box(cw - 0.1, h - 0.22, 0.012, 0x1b2430, { at: [x, h / 2 + 0.02, 0.512] }, 0);
    b.box(cw - 0.08, 0.004, 0.86, 0x55646f, { at: [x, h + 0.002, 0] }, 0);
    // Rows of lights, each filled a different way, as if data ran through.
    for (let r = 0; r < 7; r++) {
      const fill = 1 + ((r * 5 + k * 7) % 4);
      const y = 0.22 + r * 0.13;
      const full = cw - 0.18;
      const l = (full * fill) / 4;
      b.screen(l, 0.035, (r + k) % 4 === 0 ? 0x2a8f6c : 0x2a76a8, {
        at: [x - full / 2 + l / 2, y, 0.521],
      });
    }
  }
  return b.build();
}
