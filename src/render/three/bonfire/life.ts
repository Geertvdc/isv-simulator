import * as THREE from 'three';
import { beltsStopped } from '../../../sim/campus';
import type { LevelMap } from '../../../sim/level';
import type { GameState } from '../../../sim/state';
import { fireWave } from '../WorldFx';
import { AMBIENT_KEY, LOW_OPACITY_KEY, dayClock } from '../atmosphere';
import type { CampusLook } from '../rooms/types';
import { disposeTree } from '../stage';
import { CELL_H, CELL_W, FRAME_TICKS, SWITCH_TICKS, asideAt, pixelAt, playingAt } from './flames';
import { HALL, nightAt } from './levels';
import {
  coreGeometry,
  floorGlowGeometry,
  pitFaceGeometry,
  screensGeometry,
  wallGlowGeometry,
} from './models';
import { type FirePlan, HERO, SPARKS, firePlan, shareAt, sparkAt } from './plan';

/** The glow lies over the floor and its boards, under the puddles. */
const GLOW_Y = 0.008;
/** The level's exposure (1.66) comes on top of this off `low`: any more and orange goes cream. */
const SCREEN_BOOST = 0.95;
const BLUE_BOOST = 1.14;
/** What the fire's glow takes out of the boards' own colour at the pit's edge (red, green, blue), and what the blue one does. */
const FIRE_TAKES = 0x1484c4;
const FIRE_TAKES_AT_DAWN = 0x5090c0;
const BLUE_TAKES = 0xbc8c00;
/** The pool on the boards: amber, clearer than the fire's own orange. */
const AMBER = 0xffa640;
/** The pit's faces against the level's exposure, off `low`. */
const PIT_SHARE = 0.62;
/** How much more of the blue glow than of the orange one the pit's faces take. */
const BLUE_PIT = 15;
/** How much the glow follows `fireWave`. */
const FLICKER = 0.05;
/** The moment of the video `low` stands still at. */
const STILL_TICK = 90;

/**
 * The fire (`RoomDressing.campus`): the flames screen by screen, the glow
 * they paint on the floor and the pit, the sparks, and the blue screens of a
 * belt outage. The picture follows the sim's tick; on `low` it stands still,
 * lit, and only the outage changes it. The light itself is the atmosphere's
 * (`Flood.fire`).
 */
export function bonfireLife(root: THREE.Group, map: LevelMap): CampusLook {
  const plan = firePlan(map);
  return plan ? new Fire(root, plan) : { sync: () => undefined, destroy: () => undefined };
}

class Fire implements CampusLook {
  private readonly group = new THREE.Group();
  private readonly probe = new THREE.Object3D();
  private readonly pixels: Uint8Array;
  private readonly texture: THREE.DataTexture;
  private readonly screens: THREE.MeshBasicMaterial;
  private readonly core: THREE.MeshBasicMaterial;
  private readonly pit: THREE.MeshBasicMaterial;
  private readonly walls: THREE.MeshBasicMaterial;
  private readonly glows: THREE.MeshBasicMaterial[] = [];
  private readonly shades: THREE.MeshBasicMaterial[] = [];
  private readonly sparks: THREE.InstancedMesh;
  private readonly dawn = new THREE.Color();
  private drawn = '';
  private blue: boolean | null = null;
  /** The tick the fire last went out or came back; long ago when the level opens that way. */
  private since = -Infinity;

  constructor(
    root: THREE.Group,
    private readonly plan: FirePlan,
  ) {
    root.add(this.group);
    this.probe.userData[AMBIENT_KEY] = true;
    this.group.add(this.probe);

    const width = plan.monitors.length * CELL_W;
    this.pixels = new Uint8Array(width * CELL_H * 4).fill(255);
    this.texture = new THREE.DataTexture(this.pixels, width, CELL_H);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.magFilter = THREE.NearestFilter;
    this.texture.minFilter = THREE.NearestFilter;
    this.screens = new THREE.MeshBasicMaterial({ map: this.texture, toneMapped: false });
    this.group.add(new THREE.Mesh(screensGeometry(plan), this.screens));

    this.core = new THREE.MeshBasicMaterial({ toneMapped: false });
    this.group.add(new THREE.Mesh(coreGeometry(plan), this.core));

    // On the floor in three layers: one takes the other colours out of the boards, so
    // they go deep ember instead of pale; one brightens what is left (the grain stays);
    // one is a little plain light, so dark boards show it too.
    const floor = floorGlowGeometry(plan);
    const shade = this.glow({ high: 1, low: 0.55 }, true);
    shade.blending = THREE.CustomBlending;
    shade.blendSrc = THREE.ZeroFactor;
    shade.blendDst = THREE.OneMinusSrcColorFactor;
    // The picture's own alpha stays whole: without this the floor would go see-through.
    shade.blendSrcAlpha = THREE.ZeroFactor;
    shade.blendDstAlpha = THREE.OneFactor;
    shade.premultipliedAlpha = true;
    const shine = this.glow({ high: 0.5, low: 0.2 });
    shine.blending = THREE.CustomBlending;
    shine.blendSrc = THREE.DstColorFactor;
    shine.blendDst = THREE.OneFactor;
    shine.blendSrcAlpha = THREE.ZeroFactor;
    shine.blendDstAlpha = THREE.OneFactor;
    shine.premultipliedAlpha = true;
    const haze = this.glow({ high: 0.025, low: 0.04 });
    [shade, shine, haze].forEach((material, k) => {
      const mesh = new THREE.Mesh(floor, material);
      mesh.position.y = GLOW_Y + k * 0.0005;
      // In this order, and before the puddles.
      mesh.renderOrder = k - 3;
      this.group.add(mesh);
    });
    this.pit = new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    this.group.add(new THREE.Mesh(pitFaceGeometry(plan), this.pit));
    this.walls = this.glow({ high: 0.07, low: 0.12 });
    const walls = new THREE.Mesh(wallGlowGeometry(plan), this.walls);
    // A hair toward the camera, off the faces it lies on.
    walls.position.set(0, 0.002, 0.003);
    this.group.add(walls);

    this.sparks = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 1).rotateX(-0.87),
      new THREE.MeshBasicMaterial({ color: 0xffb347, toneMapped: false }),
      SPARKS,
    );
    this.sparks.frustumCulled = false;
    this.sparks.userData[AMBIENT_KEY] = true;
    this.group.add(this.sparks);
  }

  private glow(opacity: { high: number; low: number }, dims = false): THREE.MeshBasicMaterial {
    const material = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: opacity.high,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
      fog: false,
    });
    material.userData[LOW_OPACITY_KEY] = opacity;
    (dims ? this.shades : this.glows).push(material);
    return material;
  }

  sync(state: GameState): void {
    const blue = beltsStopped(state);
    if (blue !== this.blue) {
      if (this.blue !== null) this.since = state.tick;
      this.blue = blue;
    }
    const moving = this.probe.visible;
    const tick = moving ? state.tick : STILL_TICK;
    const since = state.tick - this.since;
    this.paint(tick, blue, since);

    // The glow goes out with the screens for a blink, then comes back in their colour.
    const dip = since < SWITCH_TICKS && Math.floor(since / 3) % 2 === 0 ? 0.35 : 1;
    const strength = (moving ? 1 + FLICKER * fireWave(tick) : 1) * dip;
    // Blue shows less on brown boards than orange does: it takes more.
    const night = nightAt(dayClock(state, true));
    const glow = strength * shareAt(night) * (blue ? 1.4 : 1);
    for (const m of this.glows) m.color.setHex(blue ? HALL.bluescreen : AMBER).multiplyScalar(glow);
    this.screens.color.setScalar(moving ? (blue ? BLUE_BOOST : SCREEN_BOOST) : 1);
    // The pit stays dark against the screens; in an outage the blue fills it.
    if (blue) this.walls.color.multiplyScalar(BLUE_PIT);
    this.pit.color.setHex(blue ? 0xa8bcff : 0xffffff).multiplyScalar(moving ? PIT_SHARE : 1);
    // The sunrise lights the boards too, so the fire's pool takes more out of them then.
    const day = Math.min(1, Math.max(0, night - 1));
    for (const m of this.shades)
      m.color
        .setHex(blue ? BLUE_TAKES : FIRE_TAKES)
        .lerp(this.dawn.setHex(blue ? BLUE_TAKES : FIRE_TAKES_AT_DAWN), day)
        .multiplyScalar(dip);
    this.core.color.setHex(blue ? 0x123a9e : 0xc23c0c).multiplyScalar(strength);

    if (moving) this.fly(tick, blue);
  }

  /** The screens' pixels, only when the picture changed. */
  private paint(tick: number, blue: boolean, since: number): void {
    const n = this.plan.monitors.length;
    const switching = since < SWITCH_TICKS;
    const frame = blue ? 'blue' : String(Math.floor(tick / FRAME_TICKS));
    const key = switching ? `${frame}:${since}` : frame;
    if (key === this.drawn) return;
    this.drawn = key;
    const aside = blue ? null : asideAt(tick, n);
    this.plan.monitors.forEach((m, cell) => {
      const playing = playingAt(cell, blue, since);
      const art = blue ? (cell === HERO ? 'sad' : null) : aside?.cell === cell ? aside.art : null;
      for (let y = 0; y < CELL_H; y++)
        for (let x = 0; x < CELL_W; x++)
          this.pixels.set(
            pixelAt(cell, m.heat, tick, playing, art, x, y),
            ((y * n + cell) * CELL_W + x) * 4,
          );
    });
    this.texture.needsUpdate = true;
  }

  private fly(tick: number, blue: boolean): void {
    const { x, z } = this.plan.middle;
    const at = new THREE.Matrix4();
    for (let i = 0; i < SPARKS; i++) {
      const s = sparkAt(i, tick);
      // No fire, no sparks.
      const size = blue ? 0 : s.s;
      at.makeScale(size, size, size).setPosition(x + s.x, s.y, z + s.z);
      this.sparks.setMatrixAt(i, at);
    }
    this.sparks.instanceMatrix.needsUpdate = true;
  }

  destroy(): void {
    this.group.removeFromParent();
    disposeTree(this.group);
    this.texture.dispose();
  }
}
