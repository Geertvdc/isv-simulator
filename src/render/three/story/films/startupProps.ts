import * as THREE from 'three';
import { type KitMaterials, ModelBuilder, tint } from '../../kit';
import { DARK, STEEL, WHITE, WOOD } from '../../setDressing/shared';
import { flightCase, hazeMachine } from '../../setDressing/demoDay';
import { segfaultCat } from '../../setDressing/onCall';
import { planterTree } from '../../setDressing/rooftop';
import { ticketModel } from '../../ticketModels';
import { MARKER, YOTTA_VIOLET, board, modelGroup, piece, shine, writing } from '../props';
import type { Holdable, PropMaker } from '../types';

/** What Startup's pictures bring along: the money, the fire, the views and Moppy. */

const SANS = 'system-ui, sans-serif';
const RED = '#e0342c';
const NAVY = '#20304a';
const GOLD = '#f2c230';

type Paint = (ctx: CanvasRenderingContext2D, width: number, height: number) => void;

/** One line of `size` of the height, its left edge (or middle) at `x`. */
function line(
  ctx: CanvasRenderingContext2D,
  words: string,
  x: number,
  y: number,
  size: number,
  color: string,
  { font = SANS, align = 'left' }: { font?: string; align?: CanvasTextAlign } = {},
): void {
  const { width, height } = ctx.canvas;
  ctx.fillStyle = color;
  ctx.font = `bold ${height * size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(words, width * x, height * y);
}

/** Runs `step` before every frame that shows `mesh`, with the seconds since it was first shown. */
function animate(mesh: THREE.Object3D, step: (seconds: number) => void): void {
  let from: number | null = null;
  mesh.onBeforeRender = () => {
    const now = performance.now() / 1000;
    from ??= now;
    step(now - from);
  };
}

/** A screen whose picture changes `hz` times a second. */
function liveScreen(
  w: number,
  h: number,
  hz: number,
  paint: (ctx: CanvasRenderingContext2D, seconds: number) => void,
  px = 256,
): THREE.Mesh {
  let context: CanvasRenderingContext2D | null = null;
  const face = board(
    w,
    h,
    (ctx) => {
      context = ctx;
      paint(ctx, 0);
    },
    px,
  );
  shine(face);
  let drawn = 0;
  animate(face, (seconds) => {
    const step = Math.floor(seconds * hz);
    if (step === drawn || !context) return;
    drawn = step;
    paint(context, seconds);
    if (face.material instanceof THREE.MeshBasicMaterial && face.material.map)
      face.material.map.needsUpdate = true;
  });
  return face;
}

/** A sheet `w` × `h` on an easel, its middle `y` high. */
function easel(
  materials: KitMaterials,
  w: number,
  h: number,
  y: number,
  frame: number,
  paint: Paint,
  bright = false,
): THREE.Group {
  const group = modelGroup(
    new ModelBuilder()
      .box(w + 0.08, h + 0.08, 0.05, frame, { at: [0, y, 0] }, 0.01)
      .box(0.05, y + h / 2, 0.05, frame, { at: [-w * 0.38, y * 0.72, -0.12], rot: [0.14, 0, 0] }, 0)
      .box(0.05, y + h / 2, 0.05, frame, { at: [w * 0.38, y * 0.72, -0.12], rot: [0.14, 0, 0] }, 0),
    materials,
  );
  const face = board(w, h, paint);
  if (bright) shine(face);
  face.position.set(0, y, 0.028);
  group.add(face);
  return group;
}

// ---- Seed Round ----

/** The city at blue hour behind the loft: lit windows, the tower going up, and MONOLITH's. */
export function skyline(): THREE.Group {
  const [w, h] = [44, 9];
  const face = board(
    w,
    h,
    (ctx, cw, ch) => {
      const u = ch / h;
      const block = (x: number, top: number, wide: number, color: string, salt: number): void => {
        ctx.fillStyle = color;
        ctx.fillRect(x * u, ch - top * u, wide * u, top * u);
        for (let r = 0; r * 0.32 < top - 0.4; r++)
          for (let c = 0; c * 0.3 < wide - 0.35; c++) {
            const s = Math.sin((c + 1) * 12.9898 + (r + 1) * 78.233 + salt * 37.7) * 43758.5453;
            const lit = s - Math.floor(s);
            if (lit < 0.55) continue;
            ctx.fillStyle = lit > 0.85 ? '#ffd890' : lit > 0.7 ? '#c89a64' : '#41508a';
            ctx.fillRect(
              (x + 0.16 + c * 0.3) * u,
              ch - (top - 0.22 - r * 0.32) * u,
              0.15 * u,
              0.17 * u,
            );
          }
      };
      ctx.clearRect(0, 0, cw, ch);
      for (let i = 0, x = 0; x < w; i++) {
        const wide = 1.6 + ((i * 7) % 5) * 0.35;
        block(x, 3.2 + ((i * 13) % 7) * 0.45, wide, '#2c3568', i);
        x += wide + 0.1;
      }
      for (let i = 0, x = -0.6; x < w; i++) {
        const wide = 1.9 + ((i * 5) % 4) * 0.4;
        block(x, 1.7 + ((i * 11) % 6) * 0.42, wide, '#1e244c', i + 50);
        x += wide + 0.5;
      }
      // The glass tower going up, with its crane, and the one everybody works for now.
      const at = (x: number, y: number, wide: number, high: number, color: string): void => {
        ctx.fillStyle = color;
        ctx.fillRect(x * u, ch - (y + high) * u, wide * u, high * u);
      };
      block(22.2, 3.7, 1.9, '#38457c', 91);
      at(22.2, 3.7, 0.08, 0.5, '#6a78b8');
      at(24.02, 3.7, 0.08, 0.5, '#6a78b8');
      at(23.1, 3.7, 0.14, 1.75, '#e0a030');
      at(21.5, 5.2, 3.9, 0.12, '#e0a030');
      at(24.9, 4.3, 0.04, 0.95, '#c8ccd8');
      at(23.09, 5.45, 0.16, 0.16, '#ff4a3a');
      block(27.2, 5.2, 2.5, '#0c0f26', 77);
      at(27.2, 4.45, 2.5, 0.62, '#0c0f26');
      ctx.fillStyle = '#f4f8ff';
      ctx.font = `bold ${0.42 * u}px ${SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('MONOLITH', 28.45 * u, ch - 4.76 * u);
    },
    64,
  );
  shine(face);
  if (face.material instanceof THREE.MeshBasicMaterial) {
    face.material.transparent = true;
    face.material.fog = false;
  }
  face.receiveShadow = false;
  face.position.y = h / 2;
  const group = new THREE.Group();
  group.add(face);
  return group;
}

/** Snow drifting down through a box `w` × `h` × `d` standing on the origin. */
function snowfall(w: number, h: number, d: number, count: number, size: number): PropMaker {
  return () => {
    const at = new Float32Array(count * 3);
    const unit = (n: number): number => {
      const s = Math.sin(n * 91.17) * 43758.5453;
      return s - Math.floor(s);
    };
    const positions = new THREE.BufferAttribute(at, 3);
    const place = (seconds: number): void => {
      for (let i = 0; i < count; i++) {
        const fall = (unit(i + 0.3) + seconds * (0.05 + unit(i + 0.7) * 0.04)) % 1;
        const drift = Math.sin(seconds * 0.8 + i) * 0.12;
        positions.setXYZ(
          i,
          (unit(i + 0.1) - 0.5) * w + drift,
          (1 - fall) * h,
          (unit(i + 0.5) - 0.5) * d,
        );
      }
      positions.needsUpdate = true;
    };
    place(0);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', positions);
    const flakes = new THREE.Points(
      geometry,
      new THREE.PointsMaterial({
        color: 0xeef2ff,
        size,
        map: dot(),
        transparent: true,
        depthWrite: false,
      }),
    );
    flakes.frustumCulled = false;
    animate(flakes, place);
    const group = new THREE.Group();
    group.add(flakes);
    return group;
  };
}

/** A soft round dot, so that points aren't squares. */
function dot(): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const glow = ctx.createRadialGradient(16, 16, 2, 16, 16, 16);
    glow.addColorStop(0, 'rgba(255,255,255,1)');
    glow.addColorStop(0.6, 'rgba(255,255,255,0.8)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 32, 32);
  }
  return new THREE.CanvasTexture(canvas);
}

export const snow = snowfall(16, 6, 9, 420, 0.09);

/** The foil balloon from the closing party, already losing its air. */
export function raisedBalloon(materials: KitMaterials): THREE.Group {
  const foil = 0x8a4cf4;
  const group = modelGroup(
    new ModelBuilder()
      .sphere(0.62, foil, { at: [0, 1.52, 0], rot: [0, 0, -0.12] }, [1.25, 0.82, 0.42])
      // Where the air went out: a slack fold and a dented corner.
      .sphere(0.3, tint(foil, -0.14), { at: [0.62, 1.2, 0.02], rot: [0, 0, -0.7] }, [1, 0.55, 0.5])
      .sphere(0.2, tint(foil, -0.2), { at: [-0.62, 1.32, 0.02], rot: [0, 0, 0.8] }, [1, 0.5, 0.5])
      .cone(0.07, 0.12, foil, { at: [0.02, 0.98, 0] }, 8)
      .cylinder(0.008, 0.008, 0.95, WHITE, { at: [0.02, 0.48, 0] }, 6)
      .box(0.24, 0.16, 0.24, 0xf2c230, { at: [0.02, 0.08, 0] }, 0.02),
    materials,
  );
  const face = board(1.15, 0.6, (ctx, cw, ch) => {
    ctx.clearRect(0, 0, cw, ch);
    line(ctx, 'WE', 0.5, 0.24, 0.36, GOLD, { font: MARKER, align: 'center' });
    line(ctx, 'RAISED!', 0.5, 0.66, 0.4, GOLD, { font: MARKER, align: 'center' });
  });
  if (face.material instanceof THREE.MeshStandardMaterial) face.material.transparent = true;
  face.position.set(0, 1.53, 0.275);
  face.rotation.z = -0.12;
  group.add(face);
  return group;
}

/** The same snow, coming down the basement's light wells. */
export function wellSnow(materials: KitMaterials): THREE.Group {
  const group = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const shaft = snowfall(1.1, 1.4, 0.3, 22, 0.07)(materials);
    shaft.position.x = i * 2.65;
    group.add(shaft);
  }
  return group;
}

/** One light well beside the stairs: a barred opening, street light on the snow behind it. */
export function snowyWell(materials: KitMaterials): THREE.Group {
  const [w, h] = [1.7, 1.3];
  const view = board(w, h, (ctx, cw, ch) => {
    const night = ctx.createLinearGradient(0, 0, 0, ch);
    night.addColorStop(0, '#4a5ca8');
    night.addColorStop(0.6, '#a890b0');
    night.addColorStop(1, '#ffc488');
    ctx.fillStyle = night;
    ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(cw * 0.4, ch * 1.02, cw * 0.8, ch * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  shine(view);
  const frame = new ModelBuilder();
  for (const y of [0, h])
    frame.box(w + 0.2, 0.1, 0.16, 0x8a909c, { at: [0, y - h / 2, 0.05] }, 0.01);
  for (const x of [-w / 2, w / 2]) frame.box(0.1, h, 0.16, 0x8a909c, { at: [x, 0, 0.05] }, 0.01);
  for (const x of [-w / 6, w / 6]) frame.box(0.05, h, 0.05, 0x3a404c, { at: [x, 0, 0.09] }, 0);
  // What blew in, on the sill.
  frame.sphere(0.12, WHITE, { at: [-0.3, -h / 2 + 0.07, 0.12] }, [4.4, 0.7, 1]);
  const group = modelGroup(frame, materials);
  const fall = snowfall(w * 0.9, h, 0.05, 60, 0.11)(materials);
  fall.position.set(0, -h / 2, 0.06);
  group.add(view, fall);
  return group;
}

/** What the loft costs, as long as it is. */
export function viewBill(materials: KitMaterials): THREE.Group {
  const [w, h] = [0.86, 1.02];
  const group = modelGroup(
    new ModelBuilder().box(w + 0.03, h + 0.03, 0.02, WHITE, { at: [0, h / 2, 0] }, 0),
    materials,
  );
  const face = board(w, h, (ctx, cw, ch) => {
    ctx.fillStyle = '#fbfaf4';
    ctx.fillRect(0, 0, cw, ch);
    writing(ctx, [
      { text: 'RENT', x: 0.09, y: 0.12, size: 0.15, color: RED },
      { text: 'loft', x: 0.09, y: 0.33, size: 0.11 },
      { text: '$9,000', x: 0.5, y: 0.33, size: 0.11 },
      { text: 'the view', x: 0.09, y: 0.5, size: 0.11 },
    ]);
    ctx.fillStyle = NAVY;
    ctx.fillRect(cw * 0.08, ch * 0.2, cw * 0.84, ch * 0.012);
    line(ctx, '$500,000', 0.5, 0.8, 0.17, RED, { font: MARKER, align: 'center' });
    ctx.fillStyle = RED;
    ctx.fillRect(cw * 0.12, ch * 0.9, cw * 0.76, ch * 0.02);
  });
  face.position.set(0, h / 2, 0.012);
  group.add(face);
  return group;
}

/** The big screen on launch night, counting. */
export function customerCounter(materials: KitMaterials): THREE.Group {
  const [w, h] = [2.1, 1.15];
  const y = 1.12;
  const group = modelGroup(
    new ModelBuilder()
      .box(w + 0.1, h + 0.1, 0.07, DARK, { at: [0, y, 0] }, 0.02)
      .box(0.08, 0.6, 0.06, STEEL, { at: [-0.7, 0.28, -0.03] }, 0)
      .box(0.08, 0.6, 0.06, STEEL, { at: [0.7, 0.28, -0.03] }, 0)
      .box(1.7, 0.05, 0.4, STEEL, { at: [0, 0.025, -0.02] }, 0.01),
    materials,
  );
  const face = liveScreen(w, h, 9, (ctx, seconds) => {
    const { width, height } = ctx.canvas;
    ctx.fillStyle = '#161a3c';
    ctx.fillRect(0, 0, width, height);
    line(ctx, 'REAL CUSTOMERS', 0.5, 0.17, 0.14, '#a9b4ff', { align: 'center' });
    const count = Math.floor(1204 + seconds * 37).toLocaleString('en-US');
    line(ctx, count, 0.5, 0.55, 0.48, '#7dffb0', { align: 'center' });
    line(ctx, '▲ all of them, right now', 0.5, 0.88, 0.11, GOLD, { align: 'center' });
  });
  face.position.set(0, y, 0.04);
  group.add(face);
  return group;
}

/** Three tongues of flame round the origin, flickering. */
function flames(materials: KitMaterials, size: number): THREE.Group {
  const group = new THREE.Group();
  (
    [
      [-0.13, 0.02, 0.8],
      [0, -0.02, 1.15],
      [0.13, 0.02, 0.9],
    ] as const
  ).forEach(([x, z, high], i) => {
    const flame = new THREE.Group();
    for (const [r, h, color, out] of [
      [0.1, 0.34, 0xff5a1a, 0],
      [0.06, 0.2, 0xffd24a, 0.07],
    ] as const) {
      const { body } = new ModelBuilder().cone(r, h, color, { at: [0, h / 2, out] }, 10).build();
      flame.add(new THREE.Mesh(body, materials.body));
    }
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true });
    for (const mesh of flame.children) if (mesh instanceof THREE.Mesh) mesh.material = mat;
    flame.position.set(x * size, 0, z * size);
    flame.scale.setScalar(high * size);
    const first = flame.children[0];
    if (first)
      animate(first, (seconds) => {
        flame.scale.y = high * size * (1 + Math.sin(seconds * 13 + i * 2.1) * 0.18);
        flame.rotation.z = Math.sin(seconds * 8 + i * 1.7) * 0.12;
      });
    group.add(flame);
  });
  return group;
}

/** Prod's first incident: the red folder, on fire. */
export function hotfix(materials: KitMaterials): THREE.Group {
  const group = piece(ticketModel('incident'), materials);
  const fire = flames(materials, 1);
  fire.position.set(0, 0.06, -0.02);
  group.add(fire);
  return group;
}

/** Prod the plant, in the planter the seed round paid for. */
export const prodPlanter = (materials: KitMaterials): THREE.Group => {
  const group = piece(planterTree.model(0), materials);
  const tag = board(0.4, 0.17, (ctx, cw, ch) => {
    ctx.fillStyle = '#fffbe9';
    ctx.fillRect(0, 0, cw, ch);
    line(ctx, 'Prod', 0.5, 0.54, 0.8, '#2f6b48', { font: MARKER, align: 'center' });
  });
  tag.position.set(0, 0.2, 0.37);
  group.add(tag);
  return group;
};

/** Every request that thought it was first. */
export function featurePile(materials: KitMaterials): THREE.Group {
  const group = new THREE.Group();
  for (let i = 0; i < 7; i++) {
    const sheet = piece(ticketModel('feature'), materials);
    sheet.position.set(Math.sin(i * 2.3) * 0.04, i * 0.075, Math.cos(i * 1.7) * 0.03);
    sheet.rotation.y = Math.sin(i * 3.1) * 0.25;
    group.add(sheet);
  }
  return group;
}

/** Segfault, asleep on whatever is warm. */
export const tabbyCat = (materials: KitMaterials): THREE.Group =>
  piece(segfaultCat.model(0), materials);

/** LAUNCHPAD's invitation: gold, and bigger than it has to be. */
export function invitation(materials: KitMaterials): THREE.Group {
  const [w, h] = [1.7, 0.98];
  const group = modelGroup(
    new ModelBuilder().box(w + 0.07, h + 0.07, 0.035, 0xc8922a, { at: [0, h / 2, 0] }, 0.01),
    materials,
  );
  const face = board(w, h, (ctx, cw, ch) => {
    const gold = ctx.createLinearGradient(0, 0, cw, ch);
    for (const [stop, color] of [
      [0, '#f6d272'],
      [0.45, '#ffeeb4'],
      [1, '#e8b440'],
    ] as const)
      gold.addColorStop(stop, color);
    ctx.fillStyle = gold;
    ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = '#8a5c10';
    ctx.lineWidth = ch * 0.02;
    ctx.strokeRect(ch * 0.05, ch * 0.05, cw - ch * 0.1, ch * 0.9);
    line(ctx, '🚀 LAUNCHPAD', 0.5, 0.2, 0.13, '#5a3a94', { align: 'center' });
    line(ctx, 'DEMO DAY', 0.5, 0.47, 0.25, '#4a2c08', { align: 'center' });
    line(ctx, "You're in, YOTTA!", 0.5, 0.7, 0.12, '#4a2c08', { align: 'center' });
    line(ctx, '3 minutes. Live.', 0.5, 0.86, 0.1, '#a8321c', { align: 'center' });
  });
  face.position.set(0, h / 2, 0.02);
  group.add(face);
  return group;
}

// ---- Demo Day ----

/** The demo's desk: two of the flight cases it came in, and the only laptop that works. */
export const demoDesk = (materials: KitMaterials): THREE.Group =>
  piece(flightCase.model(3), materials);

/** A spotlight from high up on the origin, with its pool on the floor. */
export function spotlight(): THREE.Group {
  const group = new THREE.Group();
  const lamp = new THREE.SpotLight(0xfff0d8, 60, 12, 0.32, 0.45, 1.4);
  lamp.position.set(0, 5.5, -1.6);
  lamp.target.position.set(0, 0.6, 0);
  const pool = new THREE.Mesh(
    new THREE.CircleGeometry(1.7, 40),
    new THREE.MeshBasicMaterial({ color: 0xfff0d8, transparent: true, opacity: 0.16 }),
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = 0.012;
  group.add(lamp, lamp.target, pool);
  return group;
}

/** The hall from the stage: rows of heads in the dark, some filming. */
export function crowd(materials: KitMaterials): THREE.Group {
  const b = new ModelBuilder();
  const screens = new ModelBuilder();
  for (let row = 0; row < 4; row++)
    for (let i = 0; i < 15; i++) {
      const s = Math.sin(row * 41.3 + i * 17.9) * 43758.5453;
      const r = s - Math.floor(s);
      const x = (i - 7 + (row % 2) * 0.5) * 0.95 + (r - 0.5) * 0.2;
      const [y, z] = [row * 0.42, row * 1.15];
      const cloth = [0x4a4468, 0x3e4a66, 0x5a4458, 0x44525a][(i * 3 + row) % 4] ?? 0x4a4468;
      const skin = [0xd8a888, 0x9a6a4a, 0xe8c0a0][(i + row * 2) % 3] ?? 0xd8a888;
      b.capsule(0.24, 0.3, cloth, { at: [x, y + 0.45, z] })
        .sphere(0.24, tint(skin, -0.35), { at: [x, y + 1.02, z] })
        .sphere(0.25, 0x2a2228, { at: [x, y + 1.08, z + 0.05] }, [1, 0.85, 0.95])
        .sphere(0.03, 0x14121a, { at: [x - 0.08, y + 1.03, z - 0.22] })
        .sphere(0.03, 0x14121a, { at: [x + 0.08, y + 1.03, z - 0.22] });
      if (r > 0.68)
        screens.box(0.13, 0.2, 0.02, 0xbfe0ff, { at: [x + 0.16, y + 0.78, z - 0.34] }, 0);
    }
  const group = modelGroup(b, materials);
  const lit = new THREE.Mesh(
    screens.build().body,
    new THREE.MeshBasicMaterial({ vertexColors: true }),
  );
  group.add(lit);
  return group;
}

/** Mom's card, the size she asked for. */
export function reservedForMom(): THREE.Group {
  const group = new THREE.Group();
  const card = board(0.5, 0.26, (ctx, cw, ch) => {
    ctx.fillStyle = '#fbfaf4';
    ctx.fillRect(0, 0, cw, ch);
    line(ctx, 'RESERVED', 0.5, 0.3, 0.34, '#2a2436', { align: 'center' });
    line(ctx, 'Mom ♥', 0.5, 0.72, 0.4, RED, { font: MARKER, align: 'center' });
  });
  group.add(card);
  return group;
}

/** Haze from the machine that leaks: soft puffs, up and away. */
export function haze(): THREE.Group {
  const group = new THREE.Group();
  const map = dot();
  for (let i = 0; i < 9; i++) {
    const material = new THREE.SpriteMaterial({
      map,
      color: 0xc8d0f0,
      transparent: true,
      depthWrite: false,
    });
    const puff = new THREE.Sprite(material);
    animate(puff, (seconds) => {
      const age = (seconds * 0.16 + i / 9) % 1;
      puff.position.set(Math.sin(i * 2.4) * age * 0.9, age * 1.5, Math.cos(i * 1.9) * age * 0.3);
      puff.scale.setScalar(0.35 + age * 1.3);
      material.opacity = 0.34 * Math.sin(age * Math.PI);
    });
    group.add(puff);
  }
  return group;
}

/** The haze machine on its case, hazing at the top and leaking at the bottom. */
export function leakyMachine(materials: KitMaterials): THREE.Group {
  const group = new THREE.Group();
  const box = piece(hazeMachine.model(3), materials);
  box.scale.setScalar(1.7);
  box.position.y = 0.5;
  const stand = modelGroup(
    new ModelBuilder()
      .box(0.92, 0.46, 0.8, 0x24242c, { at: [0, 0.25, 0] }, 0.02)
      .box(0.96, 0.04, 0.84, STEEL, { at: [0, 0.48, 0] }, 0.01)
      .box(0.96, 0.04, 0.84, STEEL, { at: [0, 0.03, 0] }, 0.01),
    materials,
  );
  const cloud = haze();
  cloud.position.set(0, 0.85, 0.45);
  group.add(stand, box, cloud);
  // Over the edge of the case and down its front.
  const wet = liquid();
  for (const [x, w, h] of [
    [-0.16, 0.07, 0.5],
    [0.02, 0.1, 0.5],
    [0.2, 0.05, 0.3],
  ] as const) {
    const run = new THREE.Mesh(new THREE.CapsuleGeometry(w / 2, h - w, 6, 12), wet);
    run.scale.z = 0.5;
    run.position.set(x, 0.51 - h / 2, 0.43);
    group.add(run);
  }
  for (let i = 0; i < 3; i++) {
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 10), wet);
    animate(drop, (seconds) => {
      const age = (seconds * 1.1 + i / 3) % 1;
      drop.position.set(0.2 + i * 0.09, 0.45 - age * age * 0.45, 0.46);
      drop.scale.set(1, 1.3, 1);
    });
    group.add(drop);
  }
  return group;
}

/** Haze fluid: pale blue, wet enough to mirror the lights. */
function liquid(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0x5ab8f0,
    emissive: 0x1a5a90,
    emissiveIntensity: 0.55,
    roughness: 0.08,
    clearcoat: 1,
  });
}

/** A puddle about 3 × 4, with a rim, the lights in it, and rings where it drips. */
export function puddle(): THREE.Group {
  const group = new THREE.Group();
  const outline = (grow: number): THREE.Shape => {
    const points = Array.from({ length: 48 }, (_, n) => {
      const a = (n / 48) * Math.PI * 2;
      const r = 1 + 0.13 * Math.sin(a * 3 + 0.5) + 0.08 * Math.sin(a * 5 + 2);
      return new THREE.Vector2(Math.cos(a) * (1.25 * r + grow), Math.sin(a) * (1.75 * r + grow));
    });
    const shape = new THREE.Shape();
    shape.setFromPoints(
      new THREE.SplineCurve([...points, points[0] ?? new THREE.Vector2()]).getPoints(160),
    );
    return shape;
  };
  const flat = (
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    y: number,
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = y;
    group.add(mesh);
    return mesh;
  };
  const glow = (color: number, opacity: number): THREE.MeshBasicMaterial =>
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
  flat(new THREE.ShapeGeometry(outline(0.05)), glow(0xc8ecff, 0.95), 0.012);
  const pool = flat(new THREE.ShapeGeometry(outline(0)), liquid(), 0.018);
  pool.receiveShadow = true;
  // Reflections: long soft streaks.
  for (const [x, z, w, l] of [
    [-0.7, 0.5, 0.1, 0.8],
    [-0.5, 0.75, 0.05, 0.5],
    [0.55, -0.3, 0.12, 0.9],
    [0.75, 0.0, 0.05, 0.5],
    [0.1, 1.3, 0.35, 0.09],
  ] as const) {
    const streak = flat(new THREE.CircleGeometry(1, 28), glow(0xffffff, 0.75), 0.024);
    streak.scale.set(w, l / 2, 1);
    streak.position.x = x;
    streak.position.z = z;
  }
  for (let i = 0; i < 3; i++) {
    const material = glow(0xffffff, 0.8);
    const ring = flat(new THREE.RingGeometry(0.9, 1, 40), material, 0.026);
    ring.position.set(0.05, 0.026, 0.9);
    animate(ring, (seconds) => {
      const age = (seconds * 0.5 + i / 3) % 1;
      ring.scale.setScalar(0.1 + age * 0.55);
      material.opacity = 0.8 * (1 - age);
    });
  }
  return group;
}

/** Drops of sweat round a head, for whoever holds it. */
export function sweat(): THREE.Group {
  const group = new THREE.Group();
  const drop = new THREE.MeshBasicMaterial({ color: 0x9adcff });
  for (const [x, y, lean] of [
    [-0.36, 0.1, 0.7],
    [-0.42, -0.08, 1.0],
    [0.36, 0.12, -0.7],
    [0.42, -0.06, -1.0],
  ] as const) {
    const one = new THREE.Group();
    const round = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 10), drop);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.075, 12), drop);
    tip.position.y = 0.042;
    one.add(round, tip);
    one.position.set(x, y, 0);
    one.rotation.z = -lean;
    group.add(one);
  }
  return group;
}

/** The LED wall once the clip is out: a view counter that runs away. */
export function viewsWall(): THREE.Group {
  const [w, h] = [11.1, 2.6];
  const face = liveScreen(
    w,
    h,
    15,
    (ctx, seconds) => {
      const { width, height } = ctx.canvas;
      ctx.fillStyle = '#4a22b8';
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = '#5a2ed0';
      for (let i = 0; i < 24; i += 2) ctx.fillRect((width * i) / 24, 0, width / 24, height);
      const views = Math.floor(4_812_066 * (1 + seconds * 0.021)).toLocaleString('en-US');
      line(ctx, views, 0.66, 0.25, 0.38, '#ffffff', { align: 'center' });
      line(ctx, '▲ views ▲', 0.66, 0.53, 0.17, '#ffd84a', { align: 'center' });
    },
    96,
  );
  const group = new THREE.Group();
  group.add(face);
  return group;
}

/** Confetti that keeps coming down over a stage. */
export function confetti(): THREE.Group {
  const count = 170;
  const mesh = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(0.075, 0.05),
    new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
    count,
  );
  const colors = [0xf2c230, 0xe8607a, 0x7a3cf0, 0x46c8a0, 0x4aa8ff, 0xffffff];
  const bit = new THREE.Object3D();
  const unit = (n: number): number => {
    const s = Math.sin(n * 57.31) * 43758.5453;
    return s - Math.floor(s);
  };
  const place = (seconds: number): void => {
    for (let i = 0; i < count; i++) {
      const fall = (unit(i + 0.2) + seconds * (0.09 + unit(i + 0.4) * 0.06)) % 1;
      bit.position.set((unit(i + 0.6) - 0.5) * 9, (1 - fall) * 3.6, (unit(i + 0.8) - 0.5) * 3.4);
      bit.rotation.set(seconds * 3 + i, seconds * 2 + i * 2, i);
      bit.updateMatrix();
      mesh.setMatrixAt(i, bit.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  for (let i = 0; i < count; i++) mesh.setColorAt(i, new THREE.Color(colors[i % colors.length]));
  place(0);
  mesh.frustumCulled = false;
  animate(mesh, place);
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}

/** Mom's phone, its screen to whoever she shows it. */
export function phone(materials: KitMaterials): THREE.Group {
  const group = modelGroup(new ModelBuilder().box(0.2, 0.36, 0.03, DARK, {}, 0.012), materials);
  const face = board(0.18, 0.33, (ctx, cw, ch) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = YOTTA_VIOLET;
    ctx.fillRect(0, 0, cw, ch * 0.5);
    line(ctx, '▶', 0.5, 0.26, 0.26, '#ffffff', { align: 'center' });
    line(ctx, '❤ 5M', 0.5, 0.72, 0.18, RED, { align: 'center' });
  });
  shine(face);
  face.position.z = 0.017;
  group.add(face);
  return group;
}

// ---- On Call ----

/** The traffic, on a screen that is too small for it. */
export function trafficGraph(materials: KitMaterials): THREE.Group {
  const [w, h] = [1.7, 1.0];
  const y = 0.98;
  const red = 0xff3a2a;
  const group = modelGroup(
    new ModelBuilder()
      .box(w + 0.1, h + 0.1, 0.07, DARK, { at: [0, y, 0] }, 0.02)
      .box(0.08, 0.5, 0.06, STEEL, { at: [-0.55, 0.24, -0.03] }, 0)
      .box(0.08, 0.5, 0.06, STEEL, { at: [0.55, 0.24, -0.03] }, 0)
      .box(1.4, 0.05, 0.4, STEEL, { at: [0, 0.025, -0.02] }, 0.01),
    materials,
  );
  const face = board(w, h, (ctx, cw, ch) => {
    ctx.fillStyle = '#10142c';
    ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = '#2c3560';
    ctx.lineWidth = ch * 0.008;
    for (let i = 1; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(0, (ch * i) / 6);
      ctx.lineTo(cw, (ch * i) / 6);
      ctx.stroke();
    }
    line(ctx, 'TRAFFIC', 0.05, 0.13, 0.15, '#ffffff');
    line(ctx, 'normal', 0.05, 0.71, 0.09, '#7dffb0');
    line(ctx, 'now', 0.4, 0.5, 0.15, '#ff6a5a');
  });
  shine(face);
  face.position.set(0, y, 0.04);
  // The line itself, off the top and on.
  const path = new THREE.CatmullRomCurve3(
    [
      [-0.82, 0.62],
      [-0.5, 0.66],
      [-0.2, 0.62],
      [0.1, 0.68],
      [0.34, 0.8],
      [0.5, 1.15],
      [0.62, 1.6],
      [0.69, 2.3],
      [0.74, 3.4],
    ].map(([x, up]) => new THREE.Vector3(x, up, 0.07)),
  );
  const run = new THREE.Mesh(
    new THREE.TubeGeometry(path, 60, 0.028, 8),
    new THREE.MeshBasicMaterial({ color: red }),
  );
  group.add(face, run);
  return group;
}

/** A red beacon, on the beat, standing on whatever is on fire. */
export function alarm(materials: KitMaterials): THREE.Group {
  const group = modelGroup(
    new ModelBuilder().cylinder(0.09, 0.1, 0.05, DARK, { at: [0, 0.025, 0] }, 20),
    materials,
  );
  const lamp = new THREE.PointLight(0xff2a1a, 5, 7, 1.4);
  lamp.position.y = 0.12;
  const dome = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.065, 0.06, 8, 18),
    new THREE.MeshBasicMaterial({ color: 0xff4a3a }),
  );
  dome.position.y = 0.09;
  animate(dome, (seconds) => {
    lamp.intensity = 3.5 + Math.sin(seconds * 5) * 2;
  });
  group.add(lamp, dome);
  return group;
}

/** Moppy, as in the round, with the face it has when you come this close. */
export function moppy(materials: KitMaterials): THREE.Group {
  const group = modelGroup(
    new ModelBuilder()
      .cylinder(0.36, 0.38, 0.2, 0xe8eaec, { at: [0, 0.14, 0] }, 32)
      .cylinder(0.385, 0.385, 0.035, 0x2a7a9a, { at: [0, 0.1, 0] }, 32)
      .cylinder(0.3, 0.34, 0.025, 0xf6f8fa, { at: [0, 0.25, 0] }, 32)
      .box(0.7, 0.05, 0.16, 0x3d8bff, { at: [0, 0.035, -0.32] }, 0.02)
      .sphere(0.05, 0xff8a00, { at: [0.24, 0.27, 0.14] })
      // Two eyes that only look ahead.
      .box(0.34, 0.1, 0.03, 0x1a1e26, { at: [0, 0.175, 0.36] }, 0.02),
    materials,
  );
  const eyes = new THREE.MeshBasicMaterial({ color: 0x7df0ff });
  for (const x of [-0.08, 0.08]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.045, 0.01), eyes);
    eye.position.set(x, 0.175, 0.38);
    group.add(eye);
  }
  const name = board(0.34, 0.11, (ctx, cw, ch) => {
    ctx.fillStyle = '#2a7a9a';
    ctx.fillRect(0, 0, cw, ch);
    line(ctx, 'MOPPY', 0.5, 0.54, 0.85, '#ffffff', { align: 'center' });
  });
  name.position.set(0, 0.268, 0.12);
  name.rotation.x = -Math.PI / 2;
  group.add(name);
  return group;
}

/** Moppy with a passenger: Segfault found the warmest floor. */
export function moppyAndCat(materials: KitMaterials): THREE.Group {
  const group = moppy(materials);
  const cat = tabbyCat(materials);
  cat.position.set(0.02, 0.265, -0.06);
  group.add(cat);
  return group;
}

/** The rota, and the one gap in it. */
export const rota = (materials: KitMaterials): THREE.Group =>
  easel(materials, 1.2, 0.95, 0.98, STEEL, (ctx, cw, ch) => {
    ctx.fillStyle = '#f7f8f4';
    ctx.fillRect(0, 0, cw, ch);
    writing(ctx, [
      { text: 'ON CALL', x: 0.08, y: 0.17, size: 0.2, color: RED },
      { text: '9 to 5', x: 0.08, y: 0.45, size: 0.15 },
      { text: 'Rev', x: 0.62, y: 0.45, size: 0.15 },
      { text: '3 AM', x: 0.08, y: 0.76, size: 0.2 },
      { text: '???', x: 0.6, y: 0.76, size: 0.26, color: RED },
    ]);
    ctx.fillStyle = NAVY;
    ctx.fillRect(cw * 0.08, ch * 0.3, cw * 0.84, ch * 0.012);
    ctx.fillRect(cw * 0.08, ch * 0.59, cw * 0.84, ch * 0.012);
  });

/** The Series A, with its small print. */
export const termSheet = (materials: KitMaterials): THREE.Group =>
  easel(
    materials,
    1.55,
    1.05,
    1.0,
    WOOD,
    (ctx, cw, ch) => {
      ctx.fillStyle = '#fbfaf4';
      ctx.fillRect(0, 0, cw, ch);
      line(ctx, 'SERIES A', 0.5, 0.18, 0.17, '#4a12b8', { align: 'center' });
      line(ctx, '$10,000,000*', 0.5, 0.48, 0.22, '#0c4a26', { align: 'center' });
      ctx.fillStyle = NAVY;
      ctx.fillRect(cw * 0.08, ch * 0.68, cw * 0.84, ch * 0.01);
      line(ctx, '* one condition', 0.08, 0.83, 0.14, '#b81408', { font: MARKER });
    },
    true,
  );

/** Checks in `color`, as on a picnic blanket. */
function plaid(color: number): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = `#${color.toString(16).padStart(6, '0')}`;
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = 'rgba(20, 16, 40, 0.3)';
    ctx.fillRect(0, 0, 22, 64);
    ctx.fillRect(0, 0, 64, 22);
    ctx.fillStyle = 'rgba(255, 244, 220, 0.55)';
    ctx.fillRect(42, 0, 4, 64);
    ctx.fillRect(0, 42, 64, 4);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(7, 3);
  return map;
}

/**
 * A blanket's outline from the neck down to the knees: its height, half its width, and how far
 * it stands out in front and behind; and half the angle it is open at the front.
 */
const DRAPE: readonly (readonly [number, number, number, number, number])[] = [
  [0.8, 0.17, 0.16, 0.2, 0.75],
  [0.78, 0.27, 0.21, 0.27, 0.55],
  [0.72, 0.37, 0.27, 0.34, 0.36],
  [0.62, 0.43, 0.33, 0.39, 0.18],
  [0.5, 0.45, 0.36, 0.4, 0.07],
  [0.38, 0.42, 0.34, 0.38, 0.12],
  [0.28, 0.39, 0.32, 0.36, 0.2],
  [0.17, 0.385, 0.32, 0.36, 0.3],
];

/** A blanket pulled round someone's shoulders and held shut at the chest. */
function blanketOf(color: number): PropMaker {
  return () => {
    const cloth = new THREE.MeshStandardMaterial({
      map: plaid(color),
      roughness: 1,
      side: THREE.DoubleSide,
    });
    const around = 72;
    const rows = 28;
    const at = (u: number, v: number): THREE.Vector3 => {
      const t = v * (DRAPE.length - 1);
      const k = Math.min(DRAPE.length - 2, Math.floor(t));
      const blend = THREE.MathUtils.smoothstep(t - k, 0, 1);
      const upper = DRAPE[k] ?? [0, 0, 0, 0, 0];
      const lower = DRAPE[k + 1] ?? upper;
      const mix = (n: 0 | 1 | 2 | 3 | 4): number => upper[n] + (lower[n] - upper[n]) * blend;
      const open = mix(4);
      // From one edge at the front (+z), round the back, to the other.
      const angle = open + u * (Math.PI * 2 - open * 2);
      // Folds: none on the shoulders, deeper to the hem.
      const fold =
        1 + v * v * (0.05 * Math.sin(angle * 9 + 0.6) + 0.035 * Math.sin(angle * 5 + v * 2));
      const depth = Math.cos(angle) > 0 ? mix(2) : mix(3);
      const hem = v ** 3 * (0.035 * Math.sin(angle * 3 + 1) + 0.015 * Math.sin(angle * 7));
      return new THREE.Vector3(
        Math.sin(angle) * mix(1) * fold,
        mix(0) + hem,
        Math.cos(angle) * depth * fold,
      );
    };
    const drape = new THREE.PlaneGeometry(1, 1, around, rows);
    const spots = drape.getAttribute('position');
    for (let n = 0; n < spots.count; n++) {
      const p = at((n % (around + 1)) / around, Math.floor(n / (around + 1)) / rows);
      spots.setXYZ(n, p.x, p.y, p.z);
    }
    drape.computeVertexNormals();
    const wrap = new THREE.Mesh(drape, cloth);
    // A soft edge all the way round.
    const steps = Array.from({ length: 41 }, (_, n) => n / 40);
    const edge = new THREE.CatmullRomCurve3(
      [
        ...steps.map((v) => at(0, v)),
        ...steps.slice(1).map((u) => at(u, 1)),
        ...steps.slice(1).map((v) => at(1, 1 - v)),
        ...steps.slice(1, -1).map((u) => at(1 - u, 0)),
      ],
      true,
    );
    const trim = new THREE.Mesh(
      new THREE.TubeGeometry(edge, 320, 0.013, 6, true),
      new THREE.MeshStandardMaterial({ color, roughness: 1 }),
    );
    const group = new THREE.Group();
    for (const mesh of [wrap, trim]) {
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
    }
    return group;
  };
}

/** Morning, through one of the light wells `w` × `h`: the sky in the opening and what falls in. */
export function morning(): THREE.Group {
  const group = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const pane = board(1.28, 1.38, (ctx, cw, ch) => {
      const sky = ctx.createLinearGradient(0, 0, 0, ch);
      sky.addColorStop(0, '#8ec0f0');
      sky.addColorStop(0.65, '#ffe0b0');
      sky.addColorStop(1, '#fff6e4');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, cw, ch);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(cw * 0.5, ch, cw * 0.6, ch * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    shine(pane);
    if (pane.material instanceof THREE.MeshBasicMaterial) pane.material.fog = false;
    pane.position.set(i * 2.65, 0, 0);
    group.add(pane);
  }
  const sun = new THREE.DirectionalLight(0xffd09a, 3.4);
  sun.position.set(6, 5, -2);
  sun.target.position.set(3, -2, 6);
  group.add(sun, sun.target);
  return group;
}

export const PHONE: Holdable = { make: phone, reach: 0.46, lift: 0.5, size: 1.1 };
export const SWEAT: Holdable = { make: sweat, reach: 0.05, lift: 1.12, size: 1 };
export const BILL: Holdable = { make: viewBill, reach: 0.4, lift: 0.08, size: 0.68 };
export const BLANKETS: readonly Holdable[] = [0xc8503c, 0x3c7a8c, 0xd8a040, 0x6a4a9c].map(
  (color) => ({ make: blanketOf(color), reach: 0, lift: 0, size: 1 }),
);
