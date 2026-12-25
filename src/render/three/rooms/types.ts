import type * as THREE from 'three';
import type { LevelMap } from '../../../sim/level';
import type { GameState } from '../../../sim/state';
import type { FloorTheme } from '../../mapLook';
import type { WallPiece } from '../../mapShape';
import type { Vec3 } from '../../projection';
import type { Model } from '../kit';
import type { StationModel } from '../stationModels';
import type { CounterRun } from './counterRun';

/**
 * How a wall theme dresses its room (`rooms/<theme>.ts`, registered in
 * `rooms/index.ts`): `MapView` asks it for a plan of the room, then for the
 * models it builds from. Everything is optional; what a dressing leaves out
 * is built the default way (hashed wall decorations and clutter, the
 * theme's plain walls and floor, the wooden slab, plain counters, no lamps).
 */

/** One placed copy of a model: where its origin goes, its turn, and an instance tint (white keeps its colors). */
export interface RoomPlacement {
  at: Vec3;
  yaw: number;
  tint?: number;
}

/**
 * Places a copy of `model` (built once per `key`; every copy with the key
 * is one instanced mesh).
 */
export type Place = (key: string, model: () => Model, p: RoomPlacement) => void;

/**
 * A room's plan, worked out from the map's own tiles (pure, no three.js, so
 * it can be tested). Tiles are keyed `x,y`. A field left out means the
 * default for it.
 */
export interface RoomPlan {
  /** What hangs on each wall, by name in `WALL_DECO_MODELS`; replaces the hashed decorations. */
  decos?: Record<string, string>;
  /** Wear on each floor tile, a number the floor's `look` turns into a floor look; bare tiles left out. */
  floorWear?: Record<string, number>;
  /**
   * Props on the wall tops (from `RoomDressing.wallTops`): each tile's
   * `slot` (consecutive slots pick different props) and the step toward a
   * neighbour to lean on. Replaces the hashed wall-top clutter.
   */
  capProps?: { x: number; y: number; slot: number; toward: { dx: number; dy: number } }[];
  /** Low props lying on the front wall (from `RoomDressing.frontWallProps`), by `slot` as for `capProps`. */
  frontProps?: { x: number; y: number; slot: number }[];
  /**
   * Wall tiles built as another model (a closed garage door), by name in
   * `RoomDressing.swapModels`; the floor runs under them.
   */
  swaps?: Record<string, string>;
}

/** A floor theme's own floor: its model per look, and how each tile picks its look and tone. */
export interface FloorDressing {
  /** The floor theme it builds; used whenever a level has this floor, whatever its walls. */
  theme: FloorTheme;
  /** The floor tile in look `look` (from `look`, else 0). */
  model(look: number): Model;
  /** The look of tile (x, y) with `wear` (from `RoomPlan.floorWear`, else 0). */
  look?(x: number, y: number, wear: number): number;
  /** The brightness of tile (x, y) in level `level` (its `levelSalt`), around 1; else a gentle checker. */
  tone?(x: number, y: number, level: number): number;
}

/**
 * The live look of a level's moving tiles (reorg partitions and rolling
 * desks, `reorgTiles`), in place of `Mechanics`' stand-in boxes. It reads the
 * live tiles and the reorg schedule from `state` each frame and may animate
 * (fold, slide, roll) as visual-only state; drive any animation from the
 * sim's tick (`state.tick`, `state.settings.reorgs`, `reorgWarning`) rather
 * than wall time, so a still from a screenshot scene catches it mid-move.
 * A tile that is solid in the sim must read solid by the time it is.
 */
export interface MovingTilesLook {
  sync(state: GameState, timeMs: number): void;
  destroy(): void;
}

/**
 * The live look of a level's badge turnstiles (`state.gates`, which way each
 * lets people through, flipped by a reorg) and its meeting doors (their
 * free / invited / in-session light, `meetingDoors`), in place of
 * `Mechanics`' floor arrows and door lamps. Same rules as `MovingTilesLook`:
 * read the state each frame, animate from the sim's tick.
 */
export interface GatesLook {
  sync(state: GameState, timeMs: number): void;
  destroy(): void;
}

/**
 * The live look of a level's campus pieces (the travelators, and whatever
 * lives in the room's own space, like the people down in an atrium), in
 * place of `Mechanics`' grey strips and arrows. Same rules as
 * `MovingTilesLook`: read the state each frame, keep a travelator's way
 * readable at a glance, keep still on `low` quality.
 */
export interface CampusLook {
  sync(state: GameState, timeMs: number): void;
  destroy(): void;
}

/**
 * A belt tile's body in the room's own style (its running top stays
 * `MapView`'s scrolling chevrons). `kind` names the body for the belt at
 * (x, y) (a span over a drop, an end on the floor, ...); `model` builds it,
 * once per kind, facing the belt's way (+z).
 */
export interface ConveyorDressing {
  kind(map: LevelMap, x: number, y: number): string;
  model(kind: string): Model;
  /** The color of the running chevrons on the belt at (x, y); left out, they are yellow. */
  chevron?: (map: LevelMap, x: number, y: number) => number;
}

/** A room's dressing, for one wall theme. `P` is its own plan, with whatever its story needs. */
export interface RoomDressing<P extends RoomPlan = RoomPlan> {
  /** The plan of the room on `map`: pure and deterministic. */
  plan(map: LevelMap): P;
  /** What stands on wall tops, for `capProps` or the hashed clutter. */
  wallTops?: readonly (() => Model)[];
  /** What lies on the front wall, for `frontProps`. */
  frontWallProps?: readonly (() => Model)[];
  /** The wall model per piece, in `looks` looks (picked per tile by its hash). */
  wall?: { model(piece: WallPiece, look: number): Model; looks: number };
  /** The floor, for the floor theme it names. */
  floor?: FloorDressing;
  /** The foundation under every tile (in place of the wooden slab), in `looks` looks. */
  foundation?: { model(look: number): Model; looks: number };
  /** The color of water on the floor (wet tiles); left out, the usual purple-blue. */
  wet?: number;
  /** Neighbouring wet tiles make one rounded puddle instead of a square each. */
  wetJoined?: boolean;
  /** The counter model for a tile from its run (in place of the plain counter). */
  counter?: (run: CounterRun) => StationModel;
  /** Models for `RoomPlan.swaps`, by name. */
  swapModels?: Readonly<Record<string, () => Model>>;
  /**
   * The light fitting hung at each of the atmosphere's lamp spots (see
   * `lampSpots`), its top `hang` over the spot, and the wire strung wall to
   * wall through the tops of each row's fittings (from `[x, y]` points).
   */
  lamp?: {
    model: () => Model;
    wire?: { hang: number; model(points: readonly [number, number][]): Model };
    /**
     * Where the fitting for the lamp spot `at` hangs instead (moved along
     * its row), or null for none there (the light itself stays at the spot);
     * left out, every spot gets its fitting.
     */
    fit?(at: Vec3, map: LevelMap): Vec3 | null;
  };
  /** Places the room's one-off story pieces (doors, a banner, a stain). */
  placeStory?(plan: P, map: LevelMap, place: Place): void;
  /** Keys of story pieces that cast no shadow (flat things: a mat, a stain). */
  flat?: ReadonlySet<string>;
  /**
   * Builds the moving tiles' own look under `root` (folding walls, rolling
   * tables); left out, `Mechanics` draws plain partition and desk boxes.
   */
  movingTiles?(root: THREE.Group, map: LevelMap): MovingTilesLook;
  /**
   * Builds the turnstiles' and meeting doors' own look under `root` (badge
   * gates, a staff door, door lights); left out, `Mechanics` draws floor
   * arrows and a lamp over each door.
   */
  gates?(root: THREE.Group, map: LevelMap): GatesLook;
  /**
   * Builds the drops (gap tiles) its own way with `place`: the shaft, what
   * is seen at the bottom, the railings, the undersides of what bridges
   * them. Static, and it may reach outside the map. Left out, `MapView`
   * builds a plain shaft per gap tile.
   */
  drops?(map: LevelMap, place: Place): void;
  /** The belts' bodies (in place of the plain conveyor block). */
  conveyor?: ConveyorDressing;
  /**
   * Builds the campus pieces' own look under `root` (travelators, life in
   * an atrium); left out, `Mechanics` draws grey strips with arrows.
   */
  campus?(root: THREE.Group, map: LevelMap): CampusLook;
  /**
   * Builds the campus shuttle's own look under `root` (the cart, its track,
   * its stops' lights and countdown), from the `shuttle` lift in
   * `state.lifts`; left out, `Mechanics` draws a lit plate per stop. Same
   * rules as `CampusLook`; which stop it stands at and when it is about to
   * leave must read at a glance.
   */
  shuttle?(root: THREE.Group, map: LevelMap): CampusLook;
  /**
   * Builds the revolving doors' own look under `root` (the drum, its
   * turning wings, whether it is taken); left out, `Mechanics` draws a
   * glass drum with spinning wings. Same rules as `CampusLook`.
   */
  revolvingDoors?(root: THREE.Group, map: LevelMap): CampusLook;
}
