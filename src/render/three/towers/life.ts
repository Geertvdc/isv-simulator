import * as THREE from 'three';
import { TICKS_PER_SECOND } from '../../../sim/balance';
import type { LevelMap } from '../../../sim/level';
import type { GameState } from '../../../sim/state';
import { AMBIENT_KEY } from '../atmosphere';
import { lanePose } from '../atrium/life';
import { moppyLampModel, moppyModel } from '../atrium/models';
import { type KitMaterials, type Model, kitMaterials } from '../kit';
import type { CampusLook } from '../rooms/types';
import { disposeTree } from '../stage';
import { TOWERS_GROUND_Y } from './levels';
import { disposeKit, meshOf } from './mesh';
import {
  GRIP_Z,
  boardDigitModel,
  cableModel,
  paperBallModel,
  paperPlaneModel,
  pullerModel,
} from './models';
import {
  type TugPerson,
  type YardPlan,
  conflictDays,
  mailAt,
  tugLean,
  tugSway,
  yardPlan,
} from './plan';

/**
 * What lives in the courtyard (`RoomDressing.campus`): the tug of war with a
 * network cable, the conflict board's number, the paper plane and the mop
 * robot that crosses the line. All of it runs off the sim's tick and keeps
 * still on `low` (the stage hides the motion probe).
 */
export function towersLife(root: THREE.Group, map: LevelMap): CampusLook {
  return new YardLife(root, map);
}

class YardLife implements CampusLook {
  private readonly group = new THREE.Group();
  private readonly probe = new THREE.Object3D();
  private readonly materials: KitMaterials = kitMaterials();
  private readonly plan: YardPlan | null;
  private readonly pullers: { who: TugPerson; body: THREE.Group }[] = [];
  private readonly cable: THREE.Group | null = null;
  private readonly days: THREE.Group[] = [];
  private readonly mail: { plane: THREE.Group; ball: THREE.Group } | null = null;
  private readonly mop: { body: THREE.Group; lamp: THREE.Group } | null = null;

  constructor(root: THREE.Group, map: LevelMap) {
    root.add(this.group);
    this.probe.userData[AMBIENT_KEY] = true;
    this.group.add(this.probe);
    const plan = yardPlan(map);
    this.plan = plan;
    if (!plan) return;

    for (const who of plan.tug.people) {
      const body = this.add(pullerModel(who.tribe, who.look));
      body.position.set(who.x, TOWERS_GROUND_Y, plan.tug.z);
      // Everyone faces the line; the model faces +x.
      body.rotation.order = 'YXZ';
      this.pullers.push({ who, body });
    }
    this.cable = this.add(cableModel(plan));

    for (const n of [0, 1] as const) {
      const digit = this.add(boardDigitModel(plan, n));
      digit.position.set(plan.board.at.x, plan.board.at.y, plan.board.at.z);
      this.days.push(digit);
    }

    this.mail = { plane: this.add(paperPlaneModel()), ball: this.add(paperBallModel()) };
    this.mail.plane.rotation.order = 'YZX';

    const mop = this.add(moppyModel());
    const lamp = meshOf(moppyLampModel(), this.materials);
    mop.add(lamp);
    this.mop = { body: mop, lamp };
  }

  private add(model: Model): THREE.Group {
    const group = meshOf(model, this.materials);
    this.group.add(group);
    return group;
  }

  sync(state: GameState): void {
    const plan = this.plan;
    if (!plan) return;
    const moving = this.probe.visible;
    const t = moving ? state.tick / TICKS_PER_SECOND : 0;

    const sway = tugSway(t);
    this.cable?.position.set(
      plan.seam + sway,
      TOWERS_GROUND_Y + plan.tug.grip,
      plan.tug.z + GRIP_Z,
    );
    for (const { who, body } of this.pullers) {
      body.rotation.y = who.out < 0 ? 0 : Math.PI;
      body.rotation.z = tugLean(sway * who.out);
    }

    const days = conflictDays(t);
    this.days.forEach((digit, n) => (digit.visible = n === days));

    const mail = mailAt(plan, t);
    if (this.mail) {
      for (const kind of ['plane', 'ball'] as const) {
        const note = this.mail[kind];
        note.visible = mail?.kind === kind;
        if (mail?.kind !== kind) continue;
        note.position.set(mail.at.x, mail.at.y, mail.at.z);
        note.rotation.set(mail.roll, 0, mail.pitch + mail.spin);
      }
    }

    if (this.mop) {
      const pose = lanePose(plan.mop, t);
      this.mop.body.position.set(pose.x, TOWERS_GROUND_Y, plan.mop.z + pose.dz);
      this.mop.body.rotation.y = pose.yaw;
      this.mop.lamp.visible = Math.floor(t * 2.2) % 2 === 0;
    }
  }

  destroy(): void {
    this.group.removeFromParent();
    disposeTree(this.group);
    disposeKit(this.materials);
  }
}
