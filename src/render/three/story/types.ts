import type * as THREE from 'three';
import type { GameState } from '../../../sim/state';
import type { Character } from '../Characters';
import type { KitMaterials } from '../kit';
import type { Pose } from '../pose';
import type { SetPiece } from '../setDressing/shared';

/** What a story's pictures are made of. `StorySet` films them; `films/` holds them. */

export type Vec = readonly [number, number, number];

/** Builds someone of the story's cast (`cast.ts`), once per film set. */
export type Actor = (materials: KitMaterials) => Character;

/** Builds a prop (`props.ts`), standing on the origin and facing +z. */
export type PropMaker = (materials: KitMaterials) => THREE.Group;

/** Something to carry: how far in front of whoever holds it, how high, and how big. */
export interface Holdable {
  make: PropMaker;
  reach: number;
  lift: number;
  size: number;
}

export type ActorPose =
  | 'idle'
  | 'type'
  | 'carry'
  | 'push'
  | 'cheer'
  | 'wave'
  | 'offer'
  | 'think'
  | 'arms'
  | 'present'
  | 'throw'
  | 'catch'
  /** A one-off: changes the idle pose (hands are per person, y up from their feet), `seconds` running. */
  | ((pose: Pose, seconds: number) => void);

export interface Spot {
  at: Vec;
  /** Which way they face: 0 is toward +z (the camera's side), radians. */
  yaw: number;
  pose: ActorPose;
  /** Walks this far while the picture is new. */
  move?: Vec;
  holds?: Holdable;
}

/** Anyone but a founder. */
export interface OtherSpot extends Spot {
  who: Actor;
}

export interface Prop {
  what: PropMaker;
  at: Vec;
  yaw?: number;
  size?: number;
  /** Slides this far while the picture is new. */
  move?: Vec;
  /** Flies here over and over, in an arc this high. */
  toss?: { to: Vec; high: number };
}

export interface Shot {
  eye: Vec;
  target: Vec;
  /** Vertical field of view in degrees for a frame of `aspect`. */
  fov: number;
  /** Width over height of the frame the shot is composed for; wider or taller frames show more. */
  aspect: number;
  /** The camera-side key light, so faces read against the level's own light. */
  key: number;
  /** Where the founders stand, by join order: always four, the first two carry the picture. */
  founders: readonly Spot[];
  others?: readonly OtherSpot[];
  props?: readonly Prop[];
  /** The family car, off its usual pad, and how far it rolls while the picture is new. */
  car?: { at: Vec; yaw: number; move?: Vec };
  /**
   * Poses the level's own machines (lifts, belts, folding walls, wet floor):
   * changes this shot's own quiet round before every frame. The round never ticks.
   */
  round?: (state: GameState, shownMs: number) => void;
}

/** What filming in a level changes about its world. */
export interface Location {
  /** The sky, from the top down to the horizon. */
  sky: readonly string[];
  haze: { color: number; near: number; far: number };
  /** The camera-side key light's color. */
  key: number;
  /** Pieces of the level's world that stay away: they'd stand in a picture, or a shot moves them. */
  without: ReadonlySet<SetPiece>;
  /** Where the family car stands when a shot doesn't say; none leaves it out. */
  car?: NonNullable<Shot['car']>;
}

/** One level's pictures: as many as its words (`src/sim/story/`) have panels. */
export interface LevelFilm {
  location: Location;
  page: readonly Shot[];
  ending: readonly Shot[];
  /** Films the ending in another level's world. */
  endingIn?: { levelId: string; location: Location };
}

/** A chapter's films by level id. */
export type ChapterFilms = Readonly<Record<string, LevelFilm>>;
