import * as THREE from 'three';
import { type KitMaterials, ModelBuilder } from '../../kit';
import { segfaultCat } from '../../setDressing/onCall';
import { DARK, STEEL, WHITE, WOOD } from '../../setDressing/shared';
import { MARKER, YOTTA_VIOLET, board, modelGroup, piece, shine, writing } from '../props';

/** Chapter 4's own props: rooms with names, calendars, slides and the reorg's kit. */

const SANS = 'system-ui, sans-serif';
const TEAL = '#2fa598';

/** Segfault, the grey tabby of the levels, asleep with its face to +z. */
export const segfault = (materials: KitMaterials): THREE.Group =>
  piece(segfaultCat.model(0), materials);

type Paint = (ctx: CanvasRenderingContext2D, width: number, height: number) => void;

/** Printed words, `size` in heights of the sheet, at (x, y) in shares of it. */
function print(
  ctx: CanvasRenderingContext2D,
  words: string,
  x: number,
  y: number,
  size: number,
  color: string,
  align: CanvasTextAlign = 'left',
): void {
  const { width, height } = ctx.canvas;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.font = `bold ${height * size}px ${SANS}`;
  ctx.fillText(words, width * x, height * y);
  ctx.textAlign = 'left';
}

/** A picture `w` × `h` in a frame, its middle `y` up, on two legs down to the floor if it stands. */
function framed(
  materials: KitMaterials,
  {
    w,
    h,
    y,
    frame,
    legs = true,
  }: { w: number; h: number; y: number; frame: number; legs?: boolean },
  paint: Paint,
  lit = false,
): THREE.Group {
  const b = new ModelBuilder().box(w + 0.09, h + 0.09, 0.05, frame, { at: [0, y, 0] }, 0.01);
  if (legs) {
    const long = y - h / 2 + 0.1;
    for (const s of [-1, 1])
      b.box(0.05, long, 0.05, frame, { at: [s * w * 0.36, long / 2, -0.03] }, 0).box(
        0.07,
        0.04,
        0.42,
        frame,
        { at: [s * w * 0.36, 0.02, -0.03] },
        0,
      );
  }
  const group = modelGroup(b, materials);
  const face = board(w, h, paint);
  if (lit) shine(face);
  face.position.set(0, y, 0.03);
  group.add(face);
  return group;
}

/** The plate over the door of the meeting room that's called Mom. */
export function momRoomSign(materials: KitMaterials): THREE.Group {
  return framed(materials, { w: 1.5, h: 0.52, y: 1.88, frame: STEEL }, (ctx, cw, ch) => {
    ctx.fillStyle = YOTTA_VIOLET;
    ctx.fillRect(0, 0, cw, ch);
    print(ctx, 'MOM', 0.5, 0.37, 0.56, '#ffffff', 'center');
    print(ctx, 'seats 6 · wipe your feet', 0.5, 0.81, 0.19, '#e4d6ff', 'center');
  });
}

/** Mom's portrait, in oils and a gold frame, as big as a founder's in any other company. */
export function momPortrait(materials: KitMaterials): THREE.Group {
  return framed(
    materials,
    { w: 0.78, h: 0.98, y: 0, frame: 0xd8a83a, legs: false },
    (ctx, cw, ch) => {
      const dot = (x: number, y: number, rx: number, ry: number, color: string): void => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.ellipse(cw * x, ch * y, cw * rx, cw * ry, 0, 0, Math.PI * 2);
        ctx.fill();
      };
      const back = ctx.createRadialGradient(cw * 0.5, ch * 0.4, 0, cw * 0.5, ch * 0.5, ch * 0.7);
      back.addColorStop(0, '#5a7a5c');
      back.addColorStop(1, '#22382c');
      ctx.fillStyle = back;
      ctx.fillRect(0, 0, cw, ch);
      dot(0.5, 1.02, 0.42, 0.4, '#2f8f8a');
      dot(0.5, 1.06, 0.2, 0.36, '#fff0dc');
      dot(0.5, 0.13, 0.12, 0.12, '#c9c4cc');
      dot(0.5, 0.36, 0.31, 0.3, '#c9c4cc');
      dot(0.5, 0.46, 0.265, 0.26, '#f4c9a4');
      dot(0.36, 0.29, 0.16, 0.08, '#c9c4cc');
      dot(0.62, 0.28, 0.18, 0.08, '#c9c4cc');
      dot(0.3, 0.55, 0.05, 0.035, '#f0908a');
      dot(0.7, 0.55, 0.05, 0.035, '#f0908a');
      ctx.lineCap = 'round';
      for (const x of [0.39, 0.61]) {
        dot(x, 0.45, 0.033, 0.045, '#2a2436');
        ctx.strokeStyle = '#c0392b';
        ctx.lineWidth = cw * 0.026;
        ctx.beginPath();
        ctx.arc(cw * x, ch * 0.45, cw * 0.09, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.strokeStyle = '#a84848';
      ctx.beginPath();
      ctx.arc(cw * 0.5, ch * 0.54, cw * 0.08, 0.3, Math.PI - 0.3);
      ctx.stroke();
      // The brass plate.
      ctx.fillStyle = '#d8a83a';
      ctx.fillRect(cw * 0.12, ch * 0.83, cw * 0.76, ch * 0.13);
      print(ctx, 'First investor', 0.5, 0.897, 0.085, '#3a2a10', 'center');
    },
  );
}

/** Derek's week, on a screen as wide as his ambition. */
export function calendarWall(materials: KitMaterials): THREE.Group {
  return framed(
    materials,
    { w: 2.5, h: 1.36, y: 1.12, frame: DARK },
    (ctx, cw, ch) => {
      ctx.fillStyle = '#f7f8fc';
      ctx.fillRect(0, 0, cw, ch);
      ctx.fillStyle = '#e8543c';
      ctx.fillRect(0, 0, cw, ch * 0.13);
      const days = ['MON', 'TUE', 'WED', 'THU'];
      const colors = ['#7a3cf0', '#2f7fd8', '#d8862a', '#2fa598'];
      const weeks = [
        ['Stand-up', 'Sit-down', 'Prep', 'Meeting'],
        ['Meeting', 'Pre-prep', 'Meeting', 'Alignment'],
        ['Follow-up', 'Meeting', 'Why meet?', 'Meeting'],
        ['Catch-up', 'Ketchup', 'Meeting', 'Lunch?'],
      ];
      days.forEach((day, i) => {
        const x = 0.012 + i * 0.247;
        print(ctx, day, x + 0.115, 0.067, 0.1, '#ffffff', 'center');
        (weeks[i] ?? []).forEach((what, k) => {
          ctx.fillStyle = colors[(i + k * 3) % 4] ?? '#7a3cf0';
          ctx.fillRect(cw * x, ch * (0.15 + k * 0.21), cw * 0.236, ch * 0.2);
          print(ctx, what, x + 0.118, 0.253 + k * 0.21, 0.077, '#ffffff', 'center');
        });
      });
    },
    true,
  );
}

/** An invite, printed out. You can't decline paper. */
export function invite(): THREE.Group {
  const group = new THREE.Group();
  const paint: Paint = (ctx, cw, ch) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = '#e8543c';
    ctx.fillRect(0, 0, cw, ch * 0.3);
    print(ctx, 'INVITE', 0.5, 0.16, 0.22, '#ffffff', 'center');
    print(ctx, 'NOW', 0.5, 0.64, 0.42, '#20304a', 'center');
  };
  const face = board(0.36, 0.28, paint);
  face.position.z = 0.004;
  const back = board(0.36, 0.28, (ctx, cw, ch) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cw, ch);
  });
  back.rotation.y = Math.PI;
  group.add(face, back);
  return group;
}

/** What the meeting is about. */
export function agendaBoard(materials: KitMaterials): THREE.Group {
  return framed(materials, { w: 1.3, h: 0.86, y: 1.22, frame: STEEL }, (ctx, cw, ch) => {
    ctx.fillStyle = '#f7f8f4';
    ctx.fillRect(0, 0, cw, ch);
    writing(ctx, [
      { text: 'AGENDA', x: 0.08, y: 0.17, size: 0.2, color: '#d0342c' },
      { text: '1. Agenda?', x: 0.08, y: 0.47, size: 0.2 },
      { text: '2. Next meeting', x: 0.08, y: 0.77, size: 0.175 },
    ]);
    ctx.fillStyle = '#d0342c';
    ctx.fillRect(cw * 0.08, ch * 0.29, cw * 0.5, ch * 0.016);
  });
}

/** A video call from across the river: one black suit, thirty-nine more on mute. */
export function monolithCall(materials: KitMaterials): THREE.Group {
  const [w, h, y] = [2.5, 1.45, 1.2];
  const group = framed(
    materials,
    { w, h, y, frame: DARK },
    (ctx, cw, ch) => {
      const at = (x: number): number => cw * 0.5 + ch * x;
      const dot = (x: number, py: number, rx: number, ry: number, color: string): void => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.ellipse(at(x), ch * py, ch * rx, ch * ry, 0, 0, Math.PI * 2);
        ctx.fill();
      };
      const slab = (x0: number, y0: number, x1: number, y1: number, color: string): void => {
        ctx.fillStyle = color;
        ctx.fillRect(at(x0), ch * y0, ch * (x1 - x0), ch * (y1 - y0));
      };
      const wall = ctx.createLinearGradient(0, 0, 0, ch);
      wall.addColorStop(0, '#3a4150');
      wall.addColorStop(1, '#171a22');
      ctx.fillStyle = wall;
      ctx.fillRect(0, 0, cw, ch);
      // MONOLITH's own slab on the wall behind him.
      slab(-0.77, 0.07, -0.735, 0.21, '#e8ecf2');
      print(ctx, 'MONOLITH', 0.09, 0.14, 0.09, '#e8ecf2');
      // Shoulders, shirt, tie.
      ctx.fillStyle = '#0c0d12';
      ctx.beginPath();
      ctx.moveTo(at(-0.42), ch);
      ctx.quadraticCurveTo(at(-0.4), ch * 0.75, at(-0.14), ch * 0.72);
      ctx.lineTo(at(0.14), ch * 0.72);
      ctx.quadraticCurveTo(at(0.4), ch * 0.75, at(0.42), ch);
      ctx.fill();
      ctx.fillStyle = '#f2f3f5';
      ctx.beginPath();
      ctx.moveTo(at(-0.1), ch * 0.71);
      ctx.lineTo(at(0.1), ch * 0.71);
      ctx.lineTo(at(0), ch);
      ctx.fill();
      slab(-0.022, 0.74, 0.022, 0.97, '#0c0d12');
      dot(-0.235, 0.54, 0.035, 0.055, '#d9a783');
      dot(0.235, 0.54, 0.035, 0.055, '#d9a783');
      dot(0, 0.42, 0.25, 0.225, '#17181c');
      const skin = ctx.createLinearGradient(at(-0.23), 0, at(0.23), 0);
      skin.addColorStop(0, '#f6cfae');
      skin.addColorStop(1, '#dba884');
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.ellipse(at(0), ch * 0.53, ch * 0.23, ch * 0.215, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#17181c';
      ctx.beginPath();
      ctx.ellipse(at(0), ch * 0.4, ch * 0.235, ch * 0.11, 0.08, 0, Math.PI * 2);
      ctx.fill();
      slab(-0.19, 0.49, -0.015, 0.575, '#050608');
      slab(0.015, 0.49, 0.19, 0.575, '#050608');
      slab(-0.23, 0.49, 0.23, 0.507, '#050608');
      slab(-0.16, 0.515, -0.1, 0.527, '#5a6478');
      slab(0.045, 0.515, 0.105, 0.527, '#5a6478');
      dot(0, 0.61, 0.026, 0.022, '#c98f6c');
      slab(-0.06, 0.672, 0.06, 0.684, '#8a4a44');
      // The call's own bar.
      ctx.fillStyle = '#e8543c';
      ctx.fillRect(cw * 0.86, ch * 0.06, cw * 0.11, ch * 0.11);
      print(ctx, 'LIVE', 0.915, 0.118, 0.075, '#ffffff', 'center');
      ctx.fillStyle = 'rgba(5, 6, 8, 0.8)';
      ctx.fillRect(cw * 0.025, ch * 0.85, cw * 0.29, ch * 0.11);
      print(ctx, 'and 39 others', 0.045, 0.908, 0.075, '#ffffff');
    },
    true,
  );
  return group;
}

/** The desk phone's handset, its cord hanging. */
export function handset(materials: KitMaterials): THREE.Group {
  const shell = 0xf4efe0;
  const b = new ModelBuilder()
    .box(0.07, 0.3, 0.05, shell, {}, 0.02)
    .cylinder(0.055, 0.06, 0.06, shell, { at: [0, 0.13, 0.045], rot: [Math.PI / 2, 0, 0] })
    .cylinder(0.055, 0.06, 0.06, shell, { at: [0, -0.13, 0.045], rot: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 9; i++)
    b.torus(0.022, 0.007, DARK, {
      at: [Math.sin(i * 0.5) * 0.012, -0.17 - i * 0.026, 0.0],
      rot: [Math.PI / 2, 0, 0],
    });
  return modelGroup(b, materials);
}

/** The facilitator's flip chart: her whole method on one sheet. */
export function synergyChart(materials: KitMaterials): THREE.Group {
  const [w, h, y] = [0.95, 1.05, 1.02];
  const group = modelGroup(
    new ModelBuilder()
      .box(w + 0.08, h + 0.06, 0.04, DARK, { at: [0, y, 0] }, 0.01)
      .box(w + 0.1, 0.07, 0.16, DARK, { at: [0, y + h / 2 + 0.03, -0.02] }, 0.01)
      .box(0.05, 1.5, 0.05, DARK, { at: [-0.4, 0.72, -0.12], rot: [0.14, 0, 0] }, 0)
      .box(0.05, 1.5, 0.05, DARK, { at: [0.4, 0.72, -0.12], rot: [0.14, 0, 0] }, 0),
    materials,
  );
  const face = board(w, h, (ctx, cw, ch) => {
    ctx.fillStyle = '#fbfaf4';
    ctx.fillRect(0, 0, cw, ch);
    writing(ctx, [
      { text: 'SYNERGY', x: 0.09, y: 0.13, size: 0.17, color: '#2a5ac8' },
      { text: '1+1=3', x: 0.09, y: 0.42, size: 0.27, color: '#d0342c' },
    ]);
    ctx.fillStyle = '#2a5ac8';
    ctx.fillRect(cw * 0.09, ch * 0.225, cw * 0.8, ch * 0.014);
    ['#ffe066', '#ff9ac0', '#7ae0e8', '#b8ec7a', '#ffb066', '#ffe066'].forEach((color, i) => {
      ctx.save();
      ctx.translate(cw * (0.2 + (i % 3) * 0.3), ch * (0.69 + Math.floor(i / 3) * 0.19));
      ctx.rotate(Math.sin(i * 2.3) * 0.12);
      ctx.fillStyle = color;
      ctx.fillRect(-cw * 0.12, -ch * 0.08, cw * 0.24, ch * 0.16);
      ctx.fillStyle = '#20304a';
      ctx.font = `bold ${ch * 0.075}px ${MARKER}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(['AI', 'yes!', 'and', 'how?', 'AI', 'lunch'][i] ?? '', 0, 0);
      ctx.restore();
    });
  });
  face.position.set(0, y, 0.024);
  group.add(face);
  return group;
}

/** One sticky note, facing +z. */
export function stickyNote(words: string, color: string): () => THREE.Group {
  return () => {
    const group = new THREE.Group();
    const face = board(0.2, 0.2, (ctx, cw, ch) => {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, cw, ch);
      ctx.fillStyle = '#20304a';
      ctx.font = `bold ${ch * 0.42}px ${MARKER}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(words, cw / 2, ch * 0.54);
    });
    face.rotation.z = 0.12;
    group.add(face);
    return group;
  };
}

/** The consultants' whole report: a box, an arrow, the same box. */
export function reorgSlide(materials: KitMaterials): THREE.Group {
  return framed(
    materials,
    { w: 2.5, h: 1.4, y: 1.2, frame: STEEL },
    (ctx, cw, ch) => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, cw, ch);
      ctx.fillStyle = TEAL;
      ctx.fillRect(0, 0, cw, ch * 0.05);
      for (const [x, label] of [
        [0.25, 'BEFORE'],
        [0.75, 'AFTER'],
      ] as const) {
        print(ctx, label, x, 0.19, 0.13, '#20304a', 'center');
        ctx.fillStyle = TEAL;
        ctx.fillRect(cw * (x - 0.15), ch * 0.31, cw * 0.3, ch * 0.4);
        print(ctx, 'YOTTA', x, 0.515, 0.15, '#ffffff', 'center');
      }
      ctx.fillStyle = '#e8543c';
      ctx.beginPath();
      ctx.moveTo(cw * 0.435, ch * 0.47);
      ctx.lineTo(cw * 0.5, ch * 0.47);
      ctx.lineTo(cw * 0.5, ch * 0.41);
      ctx.lineTo(cw * 0.568, ch * 0.51);
      ctx.lineTo(cw * 0.5, ch * 0.61);
      ctx.lineTo(cw * 0.5, ch * 0.55);
      ctx.lineTo(cw * 0.435, ch * 0.55);
      ctx.fill();
      print(ctx, 'Slide 1 of 1', 0.5, 0.86, 0.09, '#7a8494', 'center');
    },
    true,
  );
}

/** The plan, version three: the day's floor plans on the projector screen. */
export function planV3(materials: KitMaterials): THREE.Group {
  return framed(
    materials,
    { w: 1.9, h: 1.34, y: 1.2, frame: WHITE },
    (ctx, cw, ch) => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, cw, ch);
      ctx.fillStyle = TEAL;
      ctx.fillRect(0, 0, cw, ch * 0.22);
      print(ctx, 'THE PLAN V3', 0.06, 0.115, 0.14, '#ffffff');
      print(ctx, '1. Silos', 0.06, 0.36, 0.16, '#20304a');
      print(ctx, '2. ???', 0.06, 0.58, 0.16, '#20304a');
      print(ctx, '3. Matrix', 0.06, 0.8, 0.16, '#20304a');
      print(ctx, 'p. 1/80', 0.95, 0.92, 0.08, '#7a8494', 'right');
      // The three floor plans, as boxes.
      ctx.strokeStyle = TEAL;
      ctx.lineWidth = ch * 0.018;
      for (const [y, cuts] of [
        [0.36, [0.33, 0.66]],
        [0.58, []],
        [0.8, [0.25, 0.5, 0.75]],
      ] as const) {
        const [x, wide, high] = [0.66, 0.26, 0.15];
        ctx.strokeRect(cw * x, ch * (y - high / 2), cw * wide, ch * high);
        ctx.beginPath();
        for (const c of cuts) {
          ctx.moveTo(cw * (x + wide * c), ch * (y - high / 2));
          ctx.lineTo(cw * (x + wide * c), ch * (y + high / 2));
        }
        if (cuts.length > 2) {
          ctx.moveTo(cw * x, ch * y);
          ctx.lineTo(cw * (x + wide), ch * y);
        }
        ctx.stroke();
      }
    },
    true,
  );
}

/** Derek's desk, in a box: a plant, a certificate and nowhere to put them. */
export function derekBox(materials: KitMaterials): THREE.Group {
  const group = modelGroup(
    new ModelBuilder()
      .box(0.56, 0.34, 0.4, 0xc89a62, {}, 0.01)
      .box(0.52, 0.01, 0.36, 0x5a4028, { at: [0, 0.171, 0] }, 0)
      .box(0.29, 0.22, 0.02, WOOD, { at: [-0.11, 0.25, 0.02], rot: [-0.1, 0, 0.08] }, 0)
      .cylinder(0.05, 0.04, 0.1, 0xd87a4a, { at: [0.12, 0.2, -0.05] })
      .sphere(0.085, 0x5aa85a, { at: [0.12, 0.31, -0.05] }, [1, 1.1, 1]),
    materials,
  );
  const label = board(0.5, 0.26, (ctx, cw, ch) => {
    ctx.fillStyle = '#c89a62';
    ctx.fillRect(0, 0, cw, ch);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#20304a';
    ctx.font = `bold ${ch * 0.66}px ${MARKER}`;
    ctx.fillText('DEREK', cw / 2, ch * 0.54);
  });
  label.position.set(0, -0.01, 0.202);
  const years = board(0.25, 0.18, (ctx, cw, ch) => {
    ctx.fillStyle = '#fbf6e6';
    ctx.fillRect(0, 0, cw, ch);
    print(ctx, '10', 0.5, 0.36, 0.5, '#20304a', 'center');
    print(ctx, 'YEARS', 0.5, 0.76, 0.27, '#20304a', 'center');
  });
  years.position.set(-0.11, 0.25, 0.033);
  years.rotation.set(-0.1, 0, 0.08);
  group.add(label, years);
  return group;
}
