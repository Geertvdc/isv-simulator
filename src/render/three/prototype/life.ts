import * as THREE from 'three';
import { TICKS_PER_SECOND } from '../../../sim/balance';
import type { LevelMap } from '../../../sim/level';
import type { GameState } from '../../../sim/state';
import { AMBIENT_KEY } from '../atmosphere';
import { type KitMaterials, type Model, kitMaterials } from '../kit';
import type { CampusLook } from '../rooms/types';
import { designSprintPlan } from '../scenes/designSprint';
import { GROUND } from '../scenes/types';
import type { PaperSize } from '../setDressing/designSprint';
import { disposeTree } from '../stage';
import { disposeKit, meshOf } from '../towers/mesh';
import {
  cloudModel,
  cloudStringModel,
  crankModel,
  crankPostModel,
  garageModel,
  caseGeometry,
  moppyModel,
  moppyStringModel,
  nookModel,
  ropeModel,
  slotModel,
  sunFaceModel,
  sunModel,
  vanModel,
  VAN_TILT,
} from './models';
import {
  CRANK_TURNS,
  type PrototypePlan,
  SLEEPY,
  SUN,
  VAN_TICKS,
  cloudLine,
  cloudsAt,
  crankSpot,
  moppyAt,
  moppyTrack,
  prototypePlan,
  roundProgress,
  sunAt,
  sunsetAt,
  vanAt,
} from './plan';
import { SunsetSheet, sunsetBarModel, sunsetEdge } from './sunset';

/**
 * The set's machinery (`RoomDressing.campus`): the sun that goes down with
 * the round's clock and the painted sunset let down behind it, the clouds, the original sign in the nook,
 * the delivery van and cardboard Moppy. On `low` the sun still keeps the
 * time and everything else stands still in its place.
 */
export function prototypeLife(root: THREE.Group, map: LevelMap): CampusLook {
  return new SetLife(root, map);
}

interface Parts {
  sun: THREE.Group;
  awake: THREE.Group;
  sleepy: THREE.Group;
  crank: THREE.Group;
  rope: THREE.Group;
  clouds: [THREE.Group, THREE.Group];
  van: THREE.Group;
  moppy: THREE.Group;
  /** What Moppy has just wiped: a unit long along +x. */
  trail: THREE.Mesh;
  sunset: { paper: PaperSize; sheet: SunsetSheet; bar: THREE.Group } | null;
}

class SetLife implements CampusLook {
  private readonly group = new THREE.Group();
  private readonly probe = new THREE.Object3D();
  private readonly materials: KitMaterials = kitMaterials();
  private readonly plan: PrototypePlan | null;
  private readonly parts: Parts | null = null;
  /** The score last seen (it goes up when a ticket ships), and the tick the van left at. */
  private score: number | null = null;
  private left = -Infinity;
  private tick = 0;

  constructor(root: THREE.Group, map: LevelMap) {
    root.add(this.group);
    this.probe.userData[AMBIENT_KEY] = true;
    this.group.add(this.probe);
    this.plan = prototypePlan(map);
    if (!this.plan) return;
    const { spans, van } = this.plan;
    this.add('nook', nookModel(spans));
    const glass = new THREE.MeshStandardMaterial({
      color: 0xc4dde4,
      roughness: 0.08,
      transparent: true,
      opacity: 0.05,
      depthWrite: false,
    });
    this.group.add(new THREE.Mesh(caseGeometry(spans), glass));
    const wiped = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const lane = new THREE.PlaneGeometry(1, 0.8).rotateX(-Math.PI / 2).translate(0.5, 0, 0);
    // Freshest behind the brushes (x 0), gone at its far end.
    const at = lane.getAttribute('position');
    const fade = new Float32Array(at.count * 4).fill(1);
    for (let i = 0; i < at.count; i++) fade[i * 4 + 3] = 1 - Math.min(1, Math.abs(at.getX(i)));
    lane.setAttribute('color', new THREE.BufferAttribute(fade, 4));
    wiped.vertexColors = true;
    const trail = new THREE.Mesh(lane, wiped);
    this.group.add(trail);
    this.add('garage', garageModel(van));
    this.add('slot', slotModel(van));
    this.add('cloudString', cloudStringModel(spans));
    this.add('moppyString', moppyStringModel(spans));
    const crank = crankSpot(spans);
    this.add('crankPost', crankPostModel(spans)).position.set(crank.x, crank.y, crank.z);

    const disc = this.add('sun', sunModel());
    disc.rotation.order = 'XZY';
    disc.rotation.x = SUN.tilt;
    const awake = meshOf(sunFaceModel(false), this.materials);
    const sleepy = meshOf(sunFaceModel(true), this.materials);
    disc.add(awake, sleepy);
    const wheel = this.add('crank', crankModel());
    wheel.position.set(crank.x, crank.y, crank.z + 0.2);
    const line = cloudLine(spans);
    const clouds: [THREE.Group, THREE.Group] = [
      this.add('cloud', cloudModel(0)),
      this.add('cloud', cloudModel(1)),
    ];
    for (const c of clouds) c.position.set(0, line.y, line.z);
    this.parts = {
      sun: disc,
      awake,
      sleepy,
      crank: wheel,
      rope: this.add('rope', ropeModel(0.03)),
      clouds,
      van: this.add('van', vanModel()),
      moppy: this.add('moppy', moppyModel()),
      trail,
      sunset: this.sunset(map),
    };
    this.parts.van.position.set(van.rest, GROUND, van.z);
  }

  /** The evening's roll of sky: plain color, whatever the lamps do. */
  private sunset(map: LevelMap): Parts['sunset'] {
    const paper = designSprintPlan(map)?.paper;
    if (!paper) return null;
    const sheet = new SunsetSheet(paper);
    const paint = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(sheet.geometry, paint);
    mesh.name = 'sunset';
    mesh.frustumCulled = false;
    this.group.add(mesh);
    const bar = this.add('sunsetBar', sunsetBarModel(paper));
    bar.position.x = (paper.x0 + paper.x1) / 2;
    return { paper, sheet, bar };
  }

  private add(name: string, model: Model): THREE.Group {
    const g = meshOf(model, this.materials);
    g.name = name;
    this.group.add(g);
    return g;
  }

  sync(state: GameState): void {
    if (!this.plan || !this.parts) return;
    const { spans, sun, van } = this.plan;
    const p = this.parts;
    const moving = this.probe.visible;
    const t = moving ? state.tick / TICKS_PER_SECOND : 0;

    const progress = roundProgress(state);
    const at = sunAt(sun, progress);
    p.sun.position.set(at.x, at.y, at.z);
    p.sun.rotation.z = at.lean * 0.5;
    p.sleepy.visible = progress >= SLEEPY;
    p.awake.visible = !p.sleepy.visible;
    p.crank.rotation.z = -progress * CRANK_TURNS * Math.PI * 2;
    if (p.sunset) {
      const { paper, sheet, bar } = p.sunset;
      const down = sunsetAt(progress);
      sheet.hang(down);
      const edge = sunsetEdge(paper, down);
      bar.position.y = edge.y;
      bar.position.z = edge.z + 0.05;
    }
    // The rope from the crank to the sun's back.
    const end = crankSpot(spans);
    const dir = new THREE.Vector3(at.x - end.x, at.y - end.y, at.z - end.z);
    p.rope.position.set(end.x, end.y, end.z);
    p.rope.scale.set(dir.length(), 1, 1);
    p.rope.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir.normalize());

    const [a, b] = cloudsAt(spans, t);
    p.clouds[0].position.x = a;
    p.clouds[1].position.x = b;
    // The score only goes up when something ships.
    if (state.tick < this.tick) this.left = -Infinity;
    this.tick = state.tick;
    if (this.score !== null && state.score > this.score && state.tick - this.left > VAN_TICKS)
      this.left = state.tick;
    this.score = state.score;
    const v = vanAt(van, moving ? state.tick - this.left : VAN_TICKS);
    p.van.position.set(v.x, GROUND + v.hop, van.z);
    p.van.visible = v.long > 0.02;
    p.van.scale.x = Math.max(0.02, v.long);
    p.van.rotation.set(VAN_TILT - (1 - v.up) * (Math.PI / 2 + VAN_TILT), 0, v.lean);

    const m = moppyAt(spans, t);
    const lane = moppyTrack(spans).z;
    p.moppy.position.set(m.x, GROUND, lane);
    // It looks a little the way it goes; the wiped trail grows behind it.
    p.moppy.rotation.y = m.way * 0.3;
    p.trail.position.set(m.x, GROUND + 0.035, lane);
    p.trail.scale.x = -m.way * 0.95 || 1e-4;
  }

  destroy(): void {
    this.group.removeFromParent();
    disposeTree(this.group);
    disposeKit(this.materials);
  }
}
