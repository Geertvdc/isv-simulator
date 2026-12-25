import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { BlockTile, LevelMap } from '../../sim/level';
import type { FloorTheme, WallTheme } from '../mapLook';
import { gridToWorld } from '../projection';
import {
  type Atmosphere,
  DEFAULT_ATMOSPHERE,
  accentSpots,
  floodPlacements,
  lampColor,
  lampSpots,
  poolPlacements,
  sideLightSpots,
  stationFillSpots,
  sunPlacement,
  washPlacement,
} from './atmosphere';
import { COLOR } from './palette';

/**
 * The 3D look's palette and light: warm and saturated like a toy diorama.
 * The colors with a role (stations, tickets, the slab) live here; the
 * swatches several models share are named in `palette.ts`.
 */
export const PALETTE = {
  /** The diorama's slab: a thick wooden base. */
  slab: COLOR.walnut,
  slabEdge: 0x9a6b47,
  /** Behind the diorama: dark blue, lighter in the middle. */
  backdropInner: COLOR.midnight,
  backdropOuter: 0x12141b,
  /** Counter tops (light laminate) over darker fronts. */
  counterTop: 0xf0e6d2,
  counterFront: COLOR.chestnut,
  /** Every station keeps its signature color (`tileColor`), which the HUD recipes use too. */
  station: {
    inbox: COLOR.skyBlue,
    bugQueue: 0xe05a5a,
    keyboard: 0x6cc070,
    testBench: COLOR.mustard,
    review: 0xb07ce0,
    pipeline: 0xe9804f,
    ship: 0x3fd6a6,
    bin: 0x5d6168,
    whiteboard: 0xdfe6ee,
    // Raspberry: apart from the pipeline's orange and the review's purple.
    merge: 0xe8459a,
  } satisfies Readonly<Record<Exclude<BlockTile, 'wall' | 'counter' | 'conveyor'>, number>>,
  conveyor: COLOR.asphalt,
  ticket: {
    feature: 0xf6f1e4,
    bug: COLOR.blush,
    incident: 0xff6b57,
    frontend: 0xcfe6ff,
    backend: 0xd3f0d0,
    fullstack: 0xe6d9ff,
  },
  manager: 0x3b3f4a,
  skin: COLOR.skinLight,
  white: COLOR.white,
  ink: 0x1a1d24,
  screenGlow: COLOR.screenGlow,
} as const;

/**
 * The world map's colors (phase 19, made a circuit board in phase 20): the
 * island is a board whose solder mask turns from fresh green to grey city
 * paving left to right, with a dark FR4 edge, gold contact fingers round
 * its rim and lighter traces on top; it floats on a dark editor-grid sea. The
 * road is a data bus: dark, with copper edges and cyan packets.
 */
export const MAP_PALETTE = {
  /** Top of the land tiles (the board's solder mask), per chapter id. */
  ground: {
    garage: 0x8fc94f,
    startup: 0x4eb46a,
    'scale-up': 0x82b38a,
    enterprise: 0xa6b2a4,
    'big-tech': 0xb9c4cb,
  } as Readonly<Record<string, number>>,
  groundFallback: 0x8fc46a,
  /** Big Tech's mown lawn, in stripes. */
  lawn: 0x6fc052,
  lawnStripe: 0x62b347,
  /** Paved ground: sidewalks round buildings, the back street, city concrete, the plaza. */
  paving: {
    paving: 0xd6d0c2,
    concrete: 0xb7bbbb,
    asphalt: COLOR.asphalt,
    plaza: 0xe6d8bb,
  },
  /** The board's rim round the land, and the gold contact fingers on it. */
  rim: 0x2f3d36,
  pad: 0xe2b448,
  /** The board's edge under the solder mask: dark FR4. */
  earth: 0x26332e,
  /** The editor background the board floats on, and its grid lines. */
  sea: 0x17213a,
  seaGrid: 0x2c3c63,
  /** A soft glow on the "water" round the board. */
  shallows: 0x223c66,
  /** The board's traces (drawn lighter than the mask), vias and silkscreen. */
  trace: 'rgba(255, 255, 255, 0.24)',
  via: '#e8bd55',
  viaHole: '#2a2f26',
  silkscreen: 'rgba(255, 255, 255, 0.78)',
  road: 0x2a303c,
  roadEdge: 0xd9993c,
  roadDash: 0x62e6ff,
  /** Flag accents, per chapter id: the same as the chapter colors in the CSS. */
  flag: {
    garage: 0xd98b3a,
    startup: COLOR.freshGreen,
    'scale-up': 0x4f8fe0,
    enterprise: COLOR.purple,
    'big-tech': COLOR.teal,
  } as Readonly<Record<string, number>>,
  flagFallback: 0xe0e0e0,
  pole: 0xf1efe8,
  plate: 0xe3dccb,
  finial: COLOR.sunYellow,
  /** The ring round the selected flag. */
  selected: COLOR.gold,
} as const;

/** Floor colors per theme: base and the alternate tile for a gentle checker. */
export const FLOOR_COLORS: Readonly<Record<FloorTheme, readonly [number, number]>> = {
  concrete: [0xb8a487, 0xab977b],
  // A warm teal: blue carpet sank into the backdrop.
  carpet: [0x3f8a80, 0x3a8078],
  parquet: [COLOR.wood, 0xab7947],
  // Sealed garage concrete, a touch cool; the second is the expansion joints, thin and pale.
  slab: [0xa3a39f, 0x75736d],
  // Grey-blue office carpet tiles; the second is the tiles laid the other way.
  carpetTiles: [0x75879a, 0x6f8195],
  // Old wide factory floorboards, weathered grey-brown; the second is the dark gaps between them.
  boards: [0x968676, 0x4a3c32],
  // A loft's polished concrete, light warm grey; the second is the saw cuts, thin and darker.
  polished: [0xaaa69e, 0x86827a],
  // Painted stage decks, a dark grey; the second is the joints between the decks.
  stageDeck: [0x55575f, 0x666872],
  // A server room's grey raised-floor tiles; the second is the joints between the tiles.
  raisedFloor: [0x868b90, 0x969a9f],
  // A rented floor's new carpet tiles, cool blue-grey; the second is the tiles laid the other way.
  corporateCarpet: [0x7f8ea3, 0x7a899c],
  // A rubber ground floor, grey-green; the second is the seams.
  mixedFloors: [0x828a80, 0x747b72],
  // Worn office carpet tiles on the hot-desk floor; the second is the tiles laid the other way.
  threeFloors: [0x71879a, 0x667c8f],
  // An HQ floor's new deep slate broadloom; the second is a run from another dye lot.
  towerFloors: [0x606c80, 0x5c687b],
  // The tower's boardroom floor: the dev and ops sides' warmer slate broadloom (late sun); the second another dye lot.
  boardroomFloors: [0x6d6f81, 0x696b7c],
  // The boardroom floor mid-reorg: 4-2's slate broadloom a day later, dustier and greyer; the second another dye lot.
  reorgFloors: [0x6a6d7c, 0x666978],
  // The campus's first floor: pale oak in YOTTA's wing; the second MONOLITH's grey carpet in the other.
  campusFloors: [0x94866f, 0x565c67],
  // The two towers: light mode's pale blue-grey tiles; the second dark mode's rubber,
  // lighter than it looks: it lies on the shadow side at dusk and must not turn into a hole.
  monorepoFloors: [0xa4b5c4, 0x4a545f],
  // The great hall at night: dark timber; the second the server room's pale tiles.
  campoutFloors: [0x654c3d, 0x4c5b68],
  // The cardboard office: the hall's violet cutting mat; the second the studio's drawing paper.
  cardboardFloors: [0x463a72, 0xb4ae9f],
};

/** Wall colors per theme: face and top. Caps stay darker than stations, so the eye goes to the stations. */
export const WALL_COLORS: Readonly<Record<WallTheme, { face: number; top: number }>> = {
  plaster: { face: 0x8fa3b8, top: 0x5e6f82 },
  wood: { face: 0x9a5a32, top: 0x6b4529 },
  glass: { face: COLOR.glassClear, top: 0x7d8c9a },
  // Painted cinder block over a grey-green dado, capped with concrete coping.
  garage: { face: 0xc4c0b4, top: 0x8d8b86 },
  // Magnolia plasterboard, capped with a cool light trim.
  officePark: { face: 0xc4b898, top: 0x6c747a },
  // Red factory brick (over a limewashed band), capped with cool stone coping.
  warehouse: { face: 0x805a4e, top: 0x6e706d },
  // White-painted brick over birch ply, capped with cool light coping.
  loft: { face: 0xd3d5d2, top: 0x72777c },
  // Charcoal scenery flats, capped dark with a brushed aluminium lip along the open edges.
  stageSet: { face: 0x3a3b42, top: 0x3e3f43 },
  // Painted concrete block, muted grey-green, capped with cool cast-concrete coping.
  basement: { face: 0x6f7d74, top: 0x666b70 },
  // Light grey plasterboard under glass partitions, capped with a slim cool aluminium head track.
  midRise: { face: 0xc9ccce, top: 0x80888f },
  // The same building's partitions, lower down; the stairwell is painted block.
  lowerFloors: { face: 0xc0c3bd, top: 0x868d93 },
  // The same building's partitions, higher up and lived in, capped with cool concrete coping (3-1's lip).
  upperFloors: { face: 0xc9ccce, top: 0x9a9d9a },
  // YOTTA Tower's glass partitions on a pale plinth, capped with a slim brushed head track over cool glass grey.
  tower: { face: 0xd3d6d8, top: 0x737c85 },
  // The tower's boardroom floor: walnut on a dark stone plinth, capped with dark honed stone.
  boardroom: { face: 0x5c5550, top: 0x5e5c59 },
  // The boardroom floor mid-reorg: the consultants' grey art panels (a step darker than the tower's, so the stations lead) and glass, capped with its cool head track.
  reorg: { face: 0x899096, top: 0x737c85 },
  // MONOLITH's campus: board-formed concrete and oak battens, capped with cool precast coping.
  campus: { face: 0xb9b5ad, top: 0x7a8088 },
  // The front-end tower's glossy white panels; the back-end tower brings its own charcoal steel.
  twinTowers: { face: 0xdde5ec, top: 0x83a0bd },
  // The hall's own dark panelling; the fort's blankets and the server room's steel are the room's.
  campout: { face: 0x3d4560, top: 0x39415c },
  // Corrugated board, its cap a shade darker so the stations win.
  cardboard: { face: 0xb98a5c, top: 0x936a45 },
};

/** Marks the room's warm lamps, which only `medium` and `high` quality light (see `Stage`). */
export const LAMP_KEY = 'lamp';
/** A lamp's place in `lampSpots`, on the lamps of the row only (not the side lights). */
export const LAMP_INDEX_KEY = 'lampIndex';
/** An accent light's place in `Atmosphere.accents` (see `accentSpots`). */
export const ACCENT_INDEX_KEY = 'accentIndex';
/** The light of a fire of screens: holds its `Flood`, whose `fire` `WorldFx` plays. */
export const FIRE_KEY = 'fire';
/** A spot light the day turns up or down by a share of its own (`DayLight.wash`, `DayLight.server`): holds a `DayShare`. */
export const DAY_SHARE_KEY = 'dayShare';
export interface DayShare {
  of: 'wash' | 'server';
  base: number;
}
/** Set by `Stage` on a fire's light: true on `low`, where it doesn't flicker. */
export const STEADY_KEY = 'steady';
/** Marks the sun and the fill, which `WorldFx` moves through the day (`Atmosphere.day`). */
export const DAY_LIGHT_KEY = 'dayLight';

/**
 * Lights for a level: sky, sun with soft shadows fitted to the map, a fill
 * and, if the atmosphere has them, warm lamps in the room. The light comes
 * from `atmosphere` (see `atmosphere.ts`), today's studio light by default.
 */
export function createLights(
  map: Pick<LevelMap, 'width' | 'height'> & Partial<Pick<LevelMap, 'tiles'>>,
  atmosphere: Atmosphere = DEFAULT_ATMOSPHERE,
): THREE.Object3D[] {
  const { width, height } = map;
  const cx = (width - 1) / 2;
  const cy = (height - 1) / 2;
  const { sky: SKY, sun: SUN, fill: FILL } = atmosphere;
  const sky = new THREE.HemisphereLight(SKY.sky, SKY.ground, SKY.intensity);
  if (atmosphere.lowSky !== undefined)
    sky.userData[LOW_SKY_KEY] = { high: SKY.intensity, low: atmosphere.lowSky };

  const sun = new THREE.DirectionalLight(SUN.color, SUN.intensity);
  // From behind and left: shadows fall forward and right, toward the camera,
  // where they show under people and props instead of hiding behind them.
  const placed = sunPlacement(atmosphere, map);
  put(sun, placed.position);
  put(sun.target, placed.target);
  sun.castShadow = true;
  const reach = placed.reach;
  const cam = sun.shadow.camera;
  cam.left = -reach;
  cam.right = reach;
  cam.top = reach;
  cam.bottom = -reach;
  cam.near = 1;
  cam.far = 40;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = SUN.softness ?? 4;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.025;

  sun.userData[DAY_LIGHT_KEY] = 'sun';

  const fill = new THREE.DirectionalLight(FILL.color, FILL.intensity);
  fill.userData[DAY_LIGHT_KEY] = 'fill';
  // From the camera side, so the front faces the sun leaves in shade aren't black.
  put(fill, gridToWorld(cx + width * 0.6, cy + height * 1.2, 6));
  put(fill.target, gridToWorld(cx, cy));

  // A stage's wash: brighter on the room than on the world round it, no shadows.
  const washed = washPlacement(atmosphere, map);
  const wash: THREE.Object3D[] = [];
  if (washed && atmosphere.wash) {
    const spot = new THREE.SpotLight(atmosphere.wash.color, atmosphere.wash.intensity);
    spot.angle = washed.angle;
    spot.penumbra = 0.55;
    spot.decay = 0;
    spot.userData[DAY_SHARE_KEY] = {
      of: 'wash',
      base: atmosphere.wash.intensity,
    } satisfies DayShare;
    put(spot, washed.position);
    put(spot.target, washed.target);
    wash.push(spot, spot.target);
  }

  // The office's own lights per floor (`pools`): soft spots, no shadows, kept on `low` like the wash.
  if (atmosphere.pools) {
    for (const pool of poolPlacements(atmosphere, map)) {
      const spot = new THREE.SpotLight(atmosphere.pools.color, pool.intensity);
      spot.angle = pool.angle;
      spot.penumbra = 0.7;
      spot.decay = 0;
      put(spot, pool.position);
      put(spot.target, pool.target);
      wash.push(spot, spot.target);
    }
  }

  // Floodlights per part of the map (`floods`), the same kind of soft spots, kept on `low` too;
  // a fire shines all round, and `WorldFx` finds it by its key.
  for (const { position, target, angle, flood } of floodPlacements(atmosphere, map)) {
    if (flood.omni) {
      const { reach, decay } = flood.omni;
      const light = new THREE.PointLight(flood.color, flood.intensity, reach, decay);
      if (flood.fire) light.userData[FIRE_KEY] = flood;
      put(light, position);
      wash.push(light);
      continue;
    }
    const spot = new THREE.SpotLight(flood.color, flood.intensity, 0, angle, 0.7, 0);
    if (flood.part === 'server')
      spot.userData[DAY_SHARE_KEY] = { of: 'server', base: flood.intensity } satisfies DayShare;
    put(spot, position);
    put(spot.target, target);
    wash.push(spot, spot.target);
  }

  // Bare bulbs: cheap point lights with a short reach and no shadows.
  const lamps = lampSpots(atmosphere, map).map((p, i) => {
    const spec = atmosphere.lamps;
    const color = lampColor(atmosphere, i);
    const lamp = new THREE.PointLight(color, spec?.intensity, spec?.distance, 2);
    put(lamp, p);
    lamp.userData[LAMP_KEY] = true;
    lamp.userData[LAMP_INDEX_KEY] = i;
    return lamp;
  });
  // Working light in the world beside the room: hidden on `low` like the lamps, but no lamp of the row.
  const sides = sideLightSpots(atmosphere, map).map(({ at, color }) => {
    const spec = atmosphere.sides;
    const light = new THREE.PointLight(color, spec?.intensity, spec?.distance, 2);
    put(light, at);
    light.userData[LAMP_KEY] = true;
    return light;
  });
  // Coloured light from the world's fittings (a beacon, the boiler, the racks): hidden on `low`
  // too. The light wells' own come with their snow (`WorldFx`), which knows the scene's wells.
  const accents = accentSpots(atmosphere, map, []).map(({ at, accent, index }) => {
    const light = new THREE.PointLight(accent.color, accent.intensity, accent.distance, 2);
    put(light, at);
    light.userData[LAMP_KEY] = true;
    light.userData[ACCENT_INDEX_KEY] = index;
    return light;
  });
  // A little warm light on the stations the room's light misses: hidden on `low` too.
  const stations = stationFillSpots(atmosphere, map).map((at) => {
    const spec = atmosphere.stationFill;
    const light = new THREE.PointLight(spec?.color, spec?.intensity, spec?.distance, 2);
    put(light, at);
    light.userData[LAMP_KEY] = true;
    return light;
  });
  return [
    sky,
    sun,
    sun.target,
    fill,
    fill.target,
    ...wash,
    ...lamps,
    ...sides,
    ...accents,
    ...stations,
  ];
}

let environment: THREE.Texture | null = null;

/** A soft studio room to reflect, made once per renderer. */
export function roomEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  if (environment) return environment;
  const pmrem = new THREE.PMREMGenerator(renderer);
  environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  return environment;
}

/**
 * Marks the sky light whose intensity `Stage` swaps on `low`
 * (`Atmosphere.lowSky`): `{ high, low }`, the intensities for post-processed
 * quality and for `low`.
 */
export const LOW_SKY_KEY = 'lowSky';
/** Where a scene keeps its vignette for `Stage` (an `Atmosphere['vignette']`). */
export const VIGNETTE_KEY = 'vignette';
/** Where a scene keeps its ambient occlusion strength for `Stage` (`Atmosphere.occlusion`). */
export const OCCLUSION_KEY = 'occlusion';

/**
 * Dresses `scene` with the room reflections, the backdrop and the
 * atmosphere's fog and vignette (fog distances come later, from the camera:
 * see `fogRange`).
 */
export function dressScene(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  atmosphere: Atmosphere = DEFAULT_ATMOSPHERE,
): void {
  scene.environment = roomEnvironment(renderer);
  scene.environmentIntensity = atmosphere.environment;
  scene.background = backdrop(atmosphere.backdrop);
  if (atmosphere.fog) scene.fog = new THREE.Fog(atmosphere.fog.color);
  if (atmosphere.vignette) scene.userData[VIGNETTE_KEY] = atmosphere.vignette;
  if (atmosphere.occlusion !== undefined) scene.userData[OCCLUSION_KEY] = atmosphere.occlusion;
}

/** A radial gradient behind the diorama, so it doesn't float in flat black. */
function backdrop(
  colors: { inner: number; outer: number } = {
    inner: PALETTE.backdropInner,
    outer: PALETTE.backdropOuter,
  },
): THREE.Texture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(size / 2, size * 0.45, 0, size / 2, size / 2, size * 0.75);
    g.addColorStop(0, css(colors.inner));
    g.addColorStop(1, css(colors.outer));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** A plain, slightly rough material: the toy look. */
export function matte(color: number, roughness = 0.75): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 });
}

function css(color: number): string {
  return `#${color.toString(16).padStart(6, '0')}`;
}

function put(obj: THREE.Object3D, p: { x: number; y: number; z: number }): void {
  obj.position.set(p.x, p.y, p.z);
}
