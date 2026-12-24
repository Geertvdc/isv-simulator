import Phaser from 'phaser';
import * as THREE from 'three';
import { beltsStopped } from '../../sim/campus';
import type { Graphics } from '../../flow/save';
import { type LevelMap, getTile, isWorkSurface } from '../../sim/level';
import { type PlayerId, targetTile } from '../../sim/state';
import type { TicketKind } from '../../sim/tickets';
import { effectsFor } from '../effects';
import type { MapLook } from '../mapLook';
import { playerColor } from '../playerColors';
import {
  type CameraPose,
  type Point,
  type Vec3,
  fitCamera3d,
  focalLength,
  gridToWorld,
  hudTopBand,
  projectPoint,
  roundInsets,
  screenToGround,
} from '../projection';
import type { RoundFrame, RoundRenderer } from '../RoundRenderer';
import { OVERLAY_SCALE, Overlays, POPUP_HEIGHT, type ScreenPoint, overlayScale } from './Overlays';
import { inShutCar } from '../../sim/lifts';
import { withoutReorgTiles } from '../../sim/reorgs';
import { Mechanics } from './Mechanics';
import { ROOMS } from './rooms';
import { People } from './People';
import { Surroundings } from './surroundings';
import { WorldFx } from './WorldFx';
import { blockHeight, levelBox, pickTile, placeTicket } from './layout';
import { type Atmosphere, atmosphereFor, fogRange } from './atmosphere';
import { createLights, dressScene } from './look';
import { kitMaterials } from './kit';
import { type MapView, buildMap } from './MapView';
import { ticketModel } from './ticketModels';
import { type Stage, disposeTree, getStage } from './stage';

const HOVER_COLOR = 0xffffff;
/** About how tall an overlay drawn up from its point is (a card and its title), in overlay pixels. */
const OVERLAY_TALL = 52;

/**
 * The level and round drawn with three.js on the stage canvas under
 * Phaser's. Phaser keeps the scene, the loop, sound and the fade; this syncs
 * three.js objects keyed by entity id.
 */
export class ThreeRoundRenderer implements RoundRenderer {
  private readonly stage: Stage;
  private readonly world = new THREE.Scene();
  private pose: CameraPose;
  private readonly tickets = new Map<number, THREE.Mesh>();
  private readonly ticketGeometries = new Map<TicketKind | 'expired', THREE.BufferGeometry>();
  private readonly materials = kitMaterials();
  private readonly targets = new Map<PlayerId, THREE.Group>();
  private readonly hover: THREE.LineLoop;
  private readonly overlays: Overlays;
  private readonly fx: WorldFx;
  private readonly people: People;
  private readonly mechanics: Mechanics;
  private readonly surroundings: Surroundings;
  private readonly mapView: MapView;
  private readonly atmosphere: Atmosphere;
  private readonly carrierYaw = (id: PlayerId): number | undefined => this.people.yawOf(id);
  /** The last round frame, placed again every render with the camera as it is then. */
  private frame: RoundFrame | null = null;
  private readonly shared = {
    target: new THREE.PlaneGeometry(0.96, 0.96).rotateX(-Math.PI / 2),
    targetFrame: squareFrame(0.5, 0.42),
    targetRim: squareFrame(0.42, 0.39),
  };

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly map: LevelMap,
    look: MapLook,
  ) {
    const parent = scene.game.canvas.parentElement;
    if (!parent) throw new Error('The game canvas has no parent');
    this.stage = getStage(parent);
    this.atmosphere = atmosphereFor(look.scene);
    dressScene(this.world, this.stage.renderer, this.atmosphere);
    // Partitions and rolling desks move in a reorg: `Mechanics` draws them from the live map.
    this.mapView = buildMap(withoutReorgTiles(map), look);
    this.world.add(...createLights(map, this.atmosphere), this.mapView.root);
    this.hover = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-0.5, 0, -0.5),
        new THREE.Vector3(0.5, 0, -0.5),
        new THREE.Vector3(0.5, 0, 0.5),
        new THREE.Vector3(-0.5, 0, 0.5),
      ]),
      new THREE.LineBasicMaterial({ color: HOVER_COLOR }),
    );
    this.hover.visible = false;
    this.world.add(this.hover);
    this.overlays = new Overlays(scene, map);
    this.fx = new WorldFx(this.world, map, this.atmosphere);
    this.people = new People(this.world, this.materials);
    this.mechanics = new Mechanics(this.world, map, ROOMS[look.walls]);
    this.surroundings = new Surroundings(map, look.setting, look.scene);
    this.world.add(this.surroundings.root);

    this.pose = this.fit();
    scene.scale.on(Phaser.Scale.Events.RESIZE, this.onResize);
  }

  destroy(): void {
    this.scene.scale.off(Phaser.Scale.Events.RESIZE, this.onResize);
    this.people.destroy();
    this.mechanics.destroy();
    this.surroundings.destroy();
    for (const geometry of Object.values(this.shared)) geometry.dispose();
    for (const geometry of this.ticketGeometries.values()) geometry.dispose();
    const { body, glow, glass, character } = this.materials;
    for (const material of [body, glow, glass, character]) material.dispose();
    this.stage.forget(this.world);
    if (this.world.background instanceof THREE.Texture) this.world.background.dispose();
    disposeTree(this.world);
    this.world.clear();
    this.frame = null;
  }

  syncRound(frame: RoundFrame): void {
    const { view, events, timeMs } = frame;
    const { state } = view;
    this.frame = frame;

    const seenPlayers = this.people.sync(view, events, timeMs);

    const seenTickets = new Set<number>();
    for (const ticket of state.tickets) {
      const placed = placeTicket(view, ticket, this.carrierYaw);
      if (!placed) continue;
      seenTickets.add(ticket.id);
      let mesh = this.tickets.get(ticket.id);
      const geometry = this.ticketGeometry(ticket.kind, ticket.expired);
      if (!mesh) {
        mesh = new THREE.Mesh(geometry, this.materials.body);
        mesh.castShadow = true;
        this.world.add(mesh);
        this.tickets.set(ticket.id, mesh);
      }
      // Turns grey when its order runs out.
      mesh.geometry = geometry;
      // A ticket carried in a shut lift car rides out of sight with its carrier.
      const loc = ticket.location;
      mesh.visible =
        placed.visible && !(loc.kind === 'player' && inShutCar(state, 'player', loc.playerId));
      putAt(mesh, placed.pos);
      mesh.rotation.y = placed.yaw;
    }
    // Tickets share their geometry and material: nothing to free.
    this.dropMissing(this.tickets, seenTickets, false);

    for (const id of seenPlayers) this.updateTarget(id, targetTile(state, id));
    this.dropMissing(this.targets, seenPlayers);
    this.fx.sync(state, timeMs);
    this.mechanics.sync(view, timeMs);

    for (const effect of effectsFor(state, events)) {
      switch (effect.kind) {
        case 'shake':
          this.fx.startShake(effect.ms, effect.intensity, timeMs);
          break;
        case 'puff':
          this.fx.puff(effect.at, effect.facing, timeMs);
          break;
        case 'popup':
          this.overlays.popup(
            gridToWorld(effect.at.x, effect.at.y, POPUP_HEIGHT),
            effect.text,
            effect.color,
            timeMs,
          );
          break;
      }
    }
  }

  render(timeMs: number, deltaMs: number): void {
    const { width, height } = this.scene.scale;
    this.stage.resize(width, height);
    const shake = this.fx.update(timeMs, { width, height });
    const pose = {
      ...this.pose,
      principal: { x: this.pose.principal.x + shake.x, y: this.pose.principal.y + shake.y },
    };
    this.stage.setPose(pose);
    const project = this.project(pose);
    const frame = this.frame;
    if (frame) this.overlays.sync(frame.view, frame.hints, frame.hintsVisible, timeMs, project);
    this.overlays.place(project, timeMs);
    this.surroundings.update(timeMs, this.stage.currentQuality !== 'low');
    this.mapView.update(timeMs, frame !== null && beltsStopped(frame.view.state));
    this.stage.render(this.world, deltaMs);
  }

  setShake(enabled: boolean): void {
    this.fx.shakeEnabled = enabled;
  }

  setGraphics(graphics: Graphics): void {
    this.stage.setGraphics(graphics);
  }

  setDebug(enabled: boolean): void {
    this.overlays.setDebug(enabled);
  }

  tileAt(sx: number, sy: number): Point {
    return pickTile(this.map, (h) => screenToGround(this.pose, sx, sy, h)) ?? { x: -1, y: -1 };
  }

  setHover(tile: Point | null): void {
    this.hover.visible = tile !== null;
    if (!tile) return;
    putAt(this.hover, gridToWorld(tile.x, tile.y, blockHeight(this.map, tile.x, tile.y) + 0.01));
  }

  /** Canvas point, overlay scale and draw order of world points seen from `pose`. */
  private project(pose: CameraPose): (p: Vec3) => ScreenPoint {
    const f = focalLength(pose);
    // The HUD's order cards cover the top band: overlays over the back row are pushed
    // down to stay under it (most are drawn up from their point, about this tall).
    const hudBottom = hudTopBand(pose.viewport.height);
    return (p) => {
      const s = projectPoint(pose, p);
      const scale = overlayScale(f / s.depth);
      const y = Math.max(s.y, hudBottom + OVERLAY_TALL * scale * OVERLAY_SCALE);
      return { x: s.x, y, scale, depth: 1000 - s.depth };
    };
  }

  private readonly onResize = (): void => {
    this.pose = this.fit();
  };

  /** Frames the level between the HUD bands, and fits the fog to that camera. */
  private fit(): CameraPose {
    const { width, height } = this.scene.scale;
    const viewport = { width, height };
    const pose = fitCamera3d(levelBox(this.map), viewport, roundInsets(viewport));
    const fog = fogRange(this.atmosphere, this.map, pose);
    if (fog && this.world.fog instanceof THREE.Fog) {
      this.world.fog.near = fog.near;
      this.world.fog.far = fog.far;
    }
    return pose;
  }

  /** A see-through plate in the player's color on the block they face; nothing for floor and walls. */
  private updateTarget(id: PlayerId, target: Point): void {
    let mesh = this.targets.get(id);
    if (!mesh) {
      // A light tint, a thick frame in the player's color and a thin white one inside it,
      // so it shows even on a block of the same color.
      const flat = (color: number, opacity: number) =>
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
      mesh = new THREE.Group();
      mesh.add(
        new THREE.Mesh(this.shared.target, flat(playerColor(id), 0.3)),
        new THREE.Mesh(this.shared.targetFrame, flat(playerColor(id), 1)),
        new THREE.Mesh(this.shared.targetRim, flat(0xffffff, 0.9)),
      );
      this.world.add(mesh);
      this.targets.set(id, mesh);
    }
    const onSurface = isWorkSurface(getTile(this.map, target.x, target.y));
    mesh.visible = onSurface;
    if (!onSurface) return;
    // Later players sit slightly higher so two players targeting one block both show.
    const top = blockHeight(this.map, target.x, target.y);
    putAt(mesh, gridToWorld(target.x, target.y, top + 0.01 + id * 0.002));
  }

  /** One folder geometry per ticket kind (and grey once expired), made on first use. */
  private ticketGeometry(kind: TicketKind, expired: boolean): THREE.BufferGeometry {
    const key = expired ? 'expired' : kind;
    let geometry = this.ticketGeometries.get(key);
    if (!geometry) {
      geometry = ticketModel(kind, expired).body;
      this.ticketGeometries.set(key, geometry);
    }
    return geometry;
  }

  private dropMissing<K>(
    objects: Map<K, THREE.Object3D>,
    seen: ReadonlySet<K>,
    dispose = true,
  ): void {
    for (const [key, obj] of objects) {
      if (seen.has(key)) continue;
      this.world.remove(obj);
      if (dispose)
        obj.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            for (const mat of [child.material as THREE.Material].flat()) mat.dispose();
          }
        });
      objects.delete(key);
    }
  }
}

/** A flat square frame on the floor plane, `outer` and `inner` half-widths. */
function squareFrame(outer: number, inner: number): THREE.ShapeGeometry {
  const shape = new THREE.Shape([
    new THREE.Vector2(-outer, -outer),
    new THREE.Vector2(outer, -outer),
    new THREE.Vector2(outer, outer),
    new THREE.Vector2(-outer, outer),
  ]);
  shape.holes.push(
    new THREE.Path([
      new THREE.Vector2(-inner, -inner),
      new THREE.Vector2(-inner, inner),
      new THREE.Vector2(inner, inner),
      new THREE.Vector2(inner, -inner),
    ]),
  );
  return new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2);
}

/** Puts `obj` at world point `p` (from `gridToWorld`, so grid ↔ world stays in projection.ts). */
function putAt(obj: THREE.Object3D, p: Vec3): void {
  obj.position.set(p.x, p.y, p.z);
}

/** The `RoundRendererFactory` `main.ts` hands to `GameScene`. */
export function createThreeRoundRenderer(
  scene: Phaser.Scene,
  map: LevelMap,
  look: MapLook,
): RoundRenderer {
  return new ThreeRoundRenderer(scene, map, look);
}
