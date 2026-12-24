// WebGPU + TSL Photographic 4K Hero / 2K Poly Haven CC0 PBR Classical Attic Stone, Polychromy,
// Terracotta, Plaster, Spalling Brick, Mossy Ashlar, Flagstone & Timber Material Library.
// Preserves full API compatibility (`marbleMaterial`, `POLYCHROMY_LEVEL`, `noiseTexture`, `setMaterialAO`,
// `MARBLE_DEBUG`, `BOUNCE`, `terracottaRoofMaterial`, `roofTileMaterial`, `plasterWallMaterial`,
// `spallingPlasterMaterial`, `plasterBrickMaterial`, `ashlarWallMaterial`, `mossyAshlarMaterial`,
// `flagstoneMaterial`).
import {declareFinish} from './finish.js';
import * as THREE from 'three/webgpu';
import {brickCourse,mudbrickWidth} from './attic-earth.js';
import {
  Fn, color, vec2, vec3, vec4, float, uniform, attribute, texture, uv, normalMap, time,
  positionWorld, positionLocal, normalWorld, normalWorldGeometry, normalLocal, normalView, cameraPosition, cameraViewMatrix,
  transformNormalByViewMatrix,
  mix, smoothstep, clamp, abs, fract, floor, sin, cos, pow, exp, length, min, max, dot, normalize, reflect, step, select, fwidth, dFdx, dFdy, sqrt, atan,
  mx_noise_float,
} from 'three/tsl';
import { SKY_UNIFORMS } from '../core/webgpu_sky.js';
import { WEATHER_UNIFORMS } from '../core/weather_system.js';
import {
  getNodePbrSet, sampleTriplanarPbr, sampleDominantPlanarPbr, sampleAntiTilePlanarPbr, sampleStochasticTriplanarPbr, sampleStochasticPbr,
  sampleCliffTriplanarPbr, applyHorizontalPomUv, heightBlendWeight, voronoiPatchNoise, perturbWorldNormal, rotateUV,
} from './pbr_textures.js';

// Global live toggle: 1.0 = Authentic 406 BCE Polychromy, 0.0 = Bare Weathered Stone
export const POLYCHROMY_LEVEL = uniform(1.0);

// Live room-bounded interior radiosity & colour-bleed GI uniforms (updated per frame by webgpu_engine.js;
// strength = 0.0 outdoors so outdoor shots 01/02/07-12 remain 100% untouched!)
export const INTERIOR_GI_UNIFORMS = {
  strength: uniform(0.0),
  roofEnclosed: uniform(0.0),
  roomCenter: uniform(new THREE.Vector3(0, 0, 0)),
  roomAxisX: uniform(new THREE.Vector3(1, 0, 0)),
  roomAxisZ: uniform(new THREE.Vector3(0, 0, 1)),
  roomHalfSize: uniform(new THREE.Vector3(5.0, 4.2, 5.0)),
  hearthPos: uniform(new THREE.Vector3(0, 1.0, 0)),
  hearthBounceCol: uniform(new THREE.Vector3(0, 0, 0)),
  dadoBleedCol: uniform(new THREE.Vector3(0, 0, 0)),
  floorUpBounceCol: uniform(new THREE.Vector3(0, 0, 0)),
};

/**
 * Zero-dither spatial room-bounded interior radiosity & colour-bleed GI (< 0.4ms GPU, 0 extra textures):
 * 1. Smooth 3D analytical darkening into wall-wall, wall-ceiling & wall-floor corners (0 GTAO dither!).
 * 2. Localized crimson/Pompeian dado colour bleed onto adjacent floor & low columns/plinths (`03`).
 * 3. Warm hearth/kiln/oven & sunlit-floor upward bounce illuminating dark timber ceiling beam undersides (`04`-`06` & `03` porch).
 * Strictly masked by `inRoom * INTERIOR_GI_UNIFORMS.strength` so outdoor surfaces stay 100% untouched.
 */
function evalInteriorSpatialGI(posW, nPertW, col, aoFactor, { isTimber = false, sootSuppress = null } = {}) {
  const d = posW.sub(INTERIOR_GI_UNIFORMS.roomCenter);
  const lx = dot(d, INTERIOR_GI_UNIFORMS.roomAxisX);
  const ly = d.y;
  const lz = dot(d, INTERIOR_GI_UNIFORMS.roomAxisZ);
  const hs = INTERIOR_GI_UNIFORMS.roomHalfSize;

  // Smooth room-bounded envelope (zero bleed onto exterior street walls!)
  const inX = float(1.0).sub(smoothstep(hs.x.add(0.15), hs.x.add(0.60), abs(lx)));
  const inZ = float(1.0).sub(smoothstep(hs.z.add(0.15), hs.z.add(0.60), abs(lz)));
  const inY = smoothstep(float(-0.45), float(-0.05), ly)
    .mul(float(1.0).sub(smoothstep(hs.y.add(0.25), hs.y.add(0.75), ly)));
  const mask = inX.mul(inZ).mul(inY).mul(INTERIOR_GI_UNIFORMS.strength);

  // Exact metric distances to walls, ceiling & floor inside active room
  const dWallX = max(hs.x.sub(abs(lx)), float(0.0));
  const dWallBack = max(hs.z.add(lz), float(0.0));
  const dWallFront = max(hs.z.sub(lz), float(0.0));
  const dWallZ = min(dWallBack, dWallFront);
  const dWall = min(dWallX, dWallZ);
  const dDadoWall = min(dWallX, dWallBack); // Left, right & back fresco dado walls in 03
  const dCeil = max(hs.y.sub(ly), float(0.0));
  const dFloor = max(ly, float(0.0));

  // 1. Silky-smooth 3D corner radiosity occlusion (wall-wall, wall-ceiling cove, wall-floor skirting)
  const wxC = float(1.0).sub(smoothstep(float(0.0), float(1.18), dWallX));
  const wzC = float(1.0).sub(smoothstep(float(0.0), float(1.18), dWallZ));
  const wallWallCorner = wxC.mul(wzC);
  const wallCeilCorner = float(1.0).sub(smoothstep(float(0.0), float(1.05), dWall))
    .mul(float(1.0).sub(smoothstep(float(0.0), float(1.05), dCeil)));
  const wallFloorCorner = float(1.0).sub(smoothstep(float(0.0), float(0.58), dWall))
    .mul(float(1.0).sub(smoothstep(float(0.0), float(0.58), dFloor)));
  const cornerOcc = clamp(
    wallWallCorner.mul(0.62).add(wallCeilCorner.mul(0.58)).add(wallFloorCorner.mul(0.28)),
    0.0,
    0.76
  );
  const cornerMult = mix(float(1.0), float(1.0).sub(cornerOcc), mask);

  // 2. Subtle red dado-to-floor colour bleed strictly within 0..0.80m of fresco walls (`03`)
  //    Floor-only (zero vertical bleed onto courtyard wellhead or altar!)
  const upW = clamp(nPertW.y, 0.0, 1.0);
  const downW = clamp(nPertW.y.negate(), 0.0, 1.0);
  const sideW = float(1.0).sub(abs(nPertW.y));
  const dadoProx = float(1.0).sub(smoothstep(float(0.0), float(0.80), dDadoWall));
  const floorDado = pow(dadoProx, float(1.45))
    .mul(upW)
    .mul(float(1.0).sub(smoothstep(float(0.0), float(0.35), dFloor)));
  const dadoRefl = mix(vec3(0.32), col, float(0.68));
  const dadoBleed = INTERIOR_GI_UNIFORMS.dadoBleedCol
    .mul(floorDado)
    .mul(dadoRefl)
    .mul(mix(float(1.0), cornerMult, float(0.35)))
    .mul(aoFactor);

  // 3. Warm hearth/kiln/oven & sunlit-floor upward bounce onto ceiling beam undersides & lower/mid walls
  //    Tighter inverse-square hearth falloff (0.14) + squared corner occlusion so far top corners in 04/05/06
  //    drop cleanly into 0.06-0.10 shadow while beams right above the kiln/oven glow richly!
  const toHearth = INTERIOR_GI_UNIFORMS.hearthPos.sub(posW);
  const hDist2 = max(dot(toHearth, toHearth), float(0.08));
  const hDir = toHearth.div(sqrt(hDist2));
  const hFacing = clamp(dot(nPertW, hDir).mul(0.65).add(0.35), 0.0, 1.0);
  const hAtten = float(1.0).div(float(1.0).add(hDist2.mul(0.14)));
  const upperSideW = sideW.mul(smoothstep(hs.y.mul(0.48), hs.y.mul(0.84), ly)).mul(0.42);
  const ceilCatch = clamp(downW.mul(1.08).add(upperSideW), 0.0, 1.18);
  const wallCatch = sideW.mul(float(1.0).sub(smoothstep(hs.y.mul(0.62), hs.y.mul(0.94), ly))).mul(0.30);
  const floorCatch = upW.mul(float(1.0).div(float(1.0).add(hDist2.mul(0.18)))).mul(0.22);
  const reflCol = isTimber
    ? max(col, vec3(0.12, 0.088, 0.060))
    : max(col, vec3(0.070, 0.062, 0.054));
  const hearthBounce = INTERIOR_GI_UNIFORMS.hearthBounceCol
    .mul(hAtten)
    .mul(hFacing)
    .mul(ceilCatch.add(wallCatch).add(floorCatch));
  const floorUpBounce = INTERIOR_GI_UNIFORMS.floorUpBounceCol
    .mul(clamp(downW.mul(0.96).add(upperSideW.mul(0.45)), 0.0, 1.05));
  const sootFactor = sootSuppress ? float(1.0).sub(sootSuppress.mul(0.76)) : float(1.0);
  const cornerSq = cornerMult.mul(cornerMult);
  const upBounce = hearthBounce.add(floorUpBounce)
    .mul(reflCol)
    .mul(cornerSq)
    .mul(aoFactor)
    .mul(sootFactor);

  return {
    cornerMult,
    giAdd: dadoBleed.add(upBounce).mul(mask),
  };
}

// Legacy exports kept for src/arch/index.js compatibility
export const BOUNCE = { value: new THREE.Vector3(0.30, 0.28, 0.255) };
export const MARBLE_DEBUG = { value: 0 };
export function setMaterialAO() {}
export function noiseTexture() { return null; }

// Calibrated linear-friendly Mediterranean sRGB hex presets for Three.js r186 WebGPU + AgX + Sky PMREM IBL.
// Grounded in luminous warm Pentelic ivory (#e6dbc6 / #ede4d2) matching ac_landmarks_01.jpg & media/shot5.jpg.
// What each variant is, for the WebGL finishes. The colours are the ones that
// the shaders above mix in uniforms.
const FINISHES = {
  weathered: { kind: 'marble', color: 0xcbbba0 },
  pentelic: { kind: 'marble', color: 0xdfd3bc },
  parian: { kind: 'marble', color: 0xe7decb },
  polished: { kind: 'polished', color: 0xdfd4bf },
  eleusinian: { kind: 'marble', color: 0x454442 },
  hymettian: { kind: 'marble', color: 0x949a9e },
  poros: { kind: 'stone', color: 0xcab596, coursed: true },
  ashlarWall: { kind: 'rubble', color: 0xc6b18e },
  mossyAshlar: { kind: 'rubble', color: 0xb6a484 },
  limestone: { kind: 'stone', color: 0xb09b7c, coursed: true },
  ruined: { kind: 'stone', color: 0xc0ae94 },
  mossy: { kind: 'rubble', color: 0xb0a38c },
  interior: { kind: 'marble', color: 0x968570 },
  terracotta: { kind: 'roof', color: 0xb06a4b },
  mudbrick: { kind: 'plaster', color: 0xd4c3a7 },
  spallingPlaster: { kind: 'plaster', color: 0xd8cab2 },
  plasterBrick: { kind: 'plaster', color: 0xdacbb2 },
  terracottaFloor: { kind: 'pottery', color: 0xb26444 },
  flagstone: { kind: 'paving', color: 0xb4a48c },
  timber: { kind: 'wood', color: 0x7b5435 },
  egyptian_blue: { kind: 'pigment', color: 0x1f4e84 },
  cinnabar_red: { kind: 'pigment', color: 0x9e3226 },
  ochre_gold: { kind: 'pigment', color: 0xd49a38 },
};

const VARIANTS = {
  weathered: {
    base: 0xcbbba0, vein: 0x918169, rough: 0.50, weather: 0.64, ochre: 0.35, dark: 0.0,
    bump: 1.50, coursing: 0.62, seamDark: 0.44, seamW: 0.013, mode: 'stone',
  },
  pentelic: {
    base: 0xdfd3bc, vein: 0xa4947c, rough: 0.36, weather: 0.46, ochre: 0.30, dark: 0.0,
    bump: 0.88, coursing: 0.62, seamDark: 0.36, seamW: 0.0105, mode: 'stone',
  },
  parian: {
    base: 0xe7decb, vein: 0xb1a38e, rough: 0.28, weather: 0.28, ochre: 0.18, dark: 0.0,
    bump: 0.78, coursing: 0.56, seamDark: 0.26, seamW: 0.009, mode: 'stone',
  },
  polished: {
    base: 0xdfd4bf, vein: 0xa89a82, rough: 0.24, weather: 0.20, ochre: 0.16, dark: 0.0,
    bump: 0.62, coursing: 0.0, seamDark: 0.0, seamW: 0.007, mode: 'stone',
  },
  eleusinian: {
    base: 0x454442, vein: 0x5c5852, rough: 0.36, weather: 0.26, ochre: 0.08, dark: 0.0,
    bump: 1.26, coursing: 0.55, seamDark: 0.30, seamW: 0.010, mode: 'stone',
  },
  hymettian: {
    base: 0x949a9e, vein: 0x676f78, rough: 0.48, weather: 0.40, ochre: 0.12, dark: 0.0,
    bump: 1.40, coursing: 0.58, seamDark: 0.32, seamW: 0.010, mode: 'stone',
  },
  poros: {
    base: 0xcab596, vein: 0x8f7a5d, rough: 0.72, weather: 0.56, ochre: 0.34, dark: 0.0,
    bump: 1.48, coursing: 0.68, seamDark: 0.42, seamW: 0.016, mode: 'poros',
  },
  ashlarWall: {
    base: 0xc6b18e, vein: 0x826d52, rough: 0.78, weather: 0.70, ochre: 0.32, dark: 0.0,
    bump: 1.65, coursing: 0.58, seamDark: 0.48, seamW: 0.015, mode: 'ashlar',
  },
  mossyAshlar: {
    base: 0xb6a484, vein: 0x67614a, rough: 0.80, weather: 0.78, ochre: 0.28, dark: 0.0,
    bump: 1.72, coursing: 0.58, seamDark: 0.50, seamW: 0.015, moss: 0.58, mode: 'mossyAshlar',
  },
  limestone: {
    base: 0xb09b7c, vein: 0x6b5b47, rough: 0.84, weather: 0.74, ochre: 0.34, dark: 0.0,
    bump: 1.45, coursing: 0.0, seamDark: 0.0, seamW: 0.012, mode: 'karst',
  },
  ruined: {
    base: 0xc0ae94, vein: 0x837662, rough: 0.78, weather: 0.76, ochre: 0.34, dark: 0.0,
    bump: 1.56, coursing: 0.60, seamDark: 0.42, seamW: 0.014, moss: 0.24, mode: 'poros',
  },
  mossy: {
    base: 0xb0a38c, vein: 0x746b5b, rough: 0.82, weather: 0.72, ochre: 0.28, dark: 0.0,
    bump: 1.54, coursing: 0.60, seamDark: 0.40, seamW: 0.013, moss: 0.62, mode: 'poros',
  },
  interior: {
    base: 0x625748, vein: 0x453b30, rough: 0.76, weather: 0.44, ochre: 0.14, dark: 0.50,
    bump: 1.15, coursing: 0.60, seamDark: 0.34, seamW: 0.011, mode: 'stone',
  },
  terracotta: {
    base: 0xaa7455, vein: 0x6f4a35, rough: 0.78, weather: 0.62, ochre: 0.42, dark: 0.0,
    bump: 1.28, coursing: 0.0, seamDark: 0.0, seamW: 0.01, mode: 'terracotta',
  },
  mudbrick: {
    base: 0xd4c3a7, vein: 0xa69175, rough: 0.86, weather: 0.44, ochre: 0.24, dark: 0.0,
    bump: 1.55, coursing: 0.0, seamDark: 0.0, seamW: 0.01, mode: 'plaster',
  },
  spallingPlaster: {
    base: 0xd8cab2, vein: 0x947e63, rough: 0.86, weather: 0.66, ochre: 0.28, dark: 0.0,
    bump: 1.75, coursing: 0.0, seamDark: 0.0, seamW: 0.01, mode: 'spalling',
  },
  plasterBrick: {
    base: 0xdacbb2, vein: 0x916347, rough: 0.84, weather: 0.68, ochre: 0.28, dark: 0.0,
    bump: 1.82, coursing: 0.0, seamDark: 0.0, seamW: 0.01, mode: 'plasterBrick',
  },
  terracottaFloor: {
    base: 0xb26444, vein: 0x763e28, rough: 0.62, weather: 0.36, ochre: 0.18, dark: 0.0,
    bump: 1.45, coursing: 0.0, seamDark: 0.0, seamW: 0.01, mode: 'terracottaFloor',
  },
  flagstone: {
    base: 0xb4a48c, vein: 0x726552, rough: 0.70, weather: 0.62, ochre: 0.26, dark: 0.0,
    bump: 2.45, coursing: 0.0, seamDark: 0.0, seamW: 0.012, mode: 'flagstone',
  },
  timber: {
    base: 0x7b5435, vein: 0x472d18, rough: 0.80, weather: 0.44, ochre: 0.14, dark: 0.0,
    bump: 1.25, coursing: 0.0, seamDark: 0.0, seamW: 0.01, mode: 'timber',
  },
  // Vibrant Classical Golden Age Polychromy: jewel-like mineral pigments (lapis Aegean blue, madder-cinnabar, gleaming gold-ochre)
  egyptian_blue: {
    base: 0x1f4e84, vein: 0x15365e, rough: 0.74, weather: 0.36, ochre: 0.10, dark: 0.0,
    bump: 1.18, coursing: 0.62, seamDark: 0.24, seamW: 0.009, pigment: true, mode: 'stone',
  },
  cinnabar_red: {
    base: 0x9e3226, vein: 0x6e2018, rough: 0.72, weather: 0.36, ochre: 0.12, dark: 0.0,
    bump: 1.18, coursing: 0.62, seamDark: 0.24, seamW: 0.009, pigment: true, mode: 'stone',
  },
  ochre_gold: {
    base: 0xd49a38, vein: 0x996b20, rough: 0.66, weather: 0.36, ochre: 0.14, dark: 0.0,
    bump: 1.18, coursing: 0.62, seamDark: 0.24, seamW: 0.009, pigment: true, mode: 'stone',
  },
};

const _cache = new Map();

/** Safely read optional `aux` vec4 attribute (x=cavity, y=edge, z=streak, w=masonry) without WebGPU warnings. */
const readSafeAux = Fn((_, builder) => {
  if (builder.hasGeometryAttribute('aux')) {
    return attribute('aux', 'vec4');
  }
  return vec4(0.0);
});

/** Safely read optional `color` vec3 vertex-color attribute (multiplied when `o.vertexColors` is enabled). */
const readSafeVertexColor = Fn((_, builder) => {
  if (builder.hasGeometryAttribute('color')) {
    return attribute('color', 'vec3');
  }
  return vec3(1.0);
});

/**
 * Safely read monument-local architectural coordinates `archCoord` (vec4: lx, ly, lz, faceAxis)
 * baked before district batching, falling back to `positionLocal` / `normalLocal` for unmerged meshes.
 * Guarantees marble tiles, stair treads, pool promenades & ashlar walls align 100% with each building!
 */
const readSafeArchCoord = Fn((_, builder) => {
  if (builder.hasGeometryAttribute('archCoord')) {
    return attribute('archCoord', 'vec4');
  }
  return vec4(
    positionLocal.x,
    positionLocal.y,
    positionLocal.z,
    select(abs(normalLocal.x).greaterThan(abs(normalLocal.z)), float(1.0), float(0.0))
  );
});

/** Deterministic 2D hash in [0, 1] for per-block / per-tile tonal variation. */
const hash21 = (px, py) => fract(sin(px.mul(127.1).add(py.mul(311.7))).mul(43758.5453));

/** True non-periodic 3D gradient noise in [0, 1] (eliminates ALL egg-crate sine polka-dots on marble & plaster!). */
const fastWave3D = (p) => mx_noise_float(p.mul(0.48)).mul(0.5).add(0.5);

/**
 * Compute fwidth-antialiased building-aligned (or walkway UV-aligned) Classical architectural masonry seams.
 * Uses monument-local `archCoord` (NEVER skewed world-space XZ!) so marble tiles, stylobates, fountain
 * steps, pool promenades, and stair treads run strictly parallel & perpendicular to every structure!
 */
function buildMasonryInfo(wp, nW, archCoord, auxW, defaultCourseH, baseSeamW, distFade, uvGridCourses = 0) {
  const upAbs = abs(nW.y);
  const isVert = float(1.0).sub(smoothstep(0.45, 0.72, upAbs));
  const isHoriz = smoothstep(0.55, 0.80, upAbs);

  const ax = archCoord.x;
  const ay = archCoord.y;
  const az = archCoord.z;
  const hCoord = select(archCoord.w.greaterThan(0.5), az, ax);

  const isDrum = step(float(0.8), auxW).mul(step(auxW, float(2.2)));
  const isAshlarAux = step(float(2.8), auxW).mul(step(auxW, float(4.2)));
  const isPavingAux = step(float(4.8), auxW).mul(step(auxW, float(6.2)));

  const drumH = float(1.08);
  const ashlarH = max(float(0.24), auxW.sub(3.0).mul(10.0));
  const cH = select(
    isDrum.greaterThan(0.5),
    drumH,
    select(isAshlarAux.greaterThan(0.5), ashlarH, float(defaultCourseH))
  );

  // Horizontal bed joints with fwidth antialiasing (aligned to monument elevation `ay`)
  const cy = ay.div(cH);
  const rowIdx = floor(cy);
  const fy = fract(cy);
  const dy = min(fy, float(1.0).sub(fy)).mul(cH);
  const aaY = max(fwidth(ay), float(0.002));

  // Crisp Classical Greek isodomic half-bond vertical head joints (disabled on column drums)
  const blockLen = cH.mul(float(2.25));
  const rowOff = fract(rowIdx.mul(0.5)).mul(blockLen);
  const cx = hCoord.add(rowOff).div(blockLen);
  const colIdx = floor(cx);
  const fx = fract(cx);
  const dx = min(fx, float(1.0).sub(fx)).mul(blockLen);
  const aaX = max(fwidth(hCoord), float(0.002));

  const jNoise = fastWave3D(wp.mul(1.9));
  const bedW = float(baseSeamW).add(jNoise.mul(baseSeamW * 0.30));
  const headW = float(baseSeamW * 0.82).add(jNoise.mul(baseSeamW * 0.25));

  const bedCov = min(float(1.0), bedW.mul(2.4).div(aaY)).mul(float(1.0).sub(smoothstep(0.10, 0.38, aaY)));
  const headCov = min(float(1.0), headW.mul(2.4).div(aaX)).mul(float(1.0).sub(smoothstep(0.10, 0.38, aaX)));
  const bedLine = float(1.0).sub(smoothstep(max(float(0.0), bedW.sub(aaY.mul(0.5))), bedW.add(aaY.mul(0.75)), dy)).mul(bedCov);
  const headLine = float(1.0).sub(smoothstep(max(float(0.0), headW.sub(aaX.mul(0.5))), headW.add(aaX.mul(0.75)), dx)).mul(headCov).mul(float(1.0).sub(isDrum));
  const wallSeam = max(bedLine, headLine.mul(0.76)).mul(isVert);

  // Orderly Classical marble paving slabs on stylobates, pool promenades, stair treads & curbed walkways
  let paveSeam;
  let paveBlockId;
  if (uvGridCourses > 0) {
    // Curb-parallel running-bond dressed limestone paving on draped Agora walkways (`uv.x` in [0.06..0.94], `uv.y` = dist * 0.1)
    const uNorm = clamp(uv().x.sub(0.06).div(0.88), 0.0, 1.0);
    const uGrid = uNorm.mul(float(uvGridCourses));
    const laneIdx = floor(uGrid);
    const vMeters = uv().y.mul(10.0);
    const slabLen = float(1.45);
    const vGrid = vMeters.div(slabLen).add(fract(laneIdx.mul(0.5)).mul(0.5));
    const fu = fract(uGrid);
    const fv = fract(vGrid);
    const du = min(fu, float(1.0).sub(fu));
    const dv = min(fv, float(1.0).sub(fv)).mul(slabLen);
    const aaU = max(fwidth(uGrid), float(0.002));
    const aaV = max(fwidth(vMeters), float(0.002));
    const wU = float(0.0075);
    const wV = float(0.011);
    const covU = min(float(1.0), wU.mul(2.4).div(aaU)).mul(float(1.0).sub(smoothstep(0.14, 0.44, aaU)));
    const covV = min(float(1.0), wV.mul(2.4).div(aaV)).mul(float(1.0).sub(smoothstep(0.14, 0.44, aaV)));
    const seamU = float(1.0).sub(smoothstep(max(float(0.0), wU.sub(aaU.mul(0.6))), wU.add(aaU.mul(0.9)), du)).mul(covU);
    const seamV = float(1.0).sub(smoothstep(max(float(0.0), wV.sub(aaV.mul(0.6))), wV.add(aaV.mul(0.9)), dv)).mul(covV);
    // Keep outer kerb margins clean so walkway slabs fit neatly inside left/right border kerbs
    const insideWalk = smoothstep(0.01, 0.03, uNorm).mul(float(1.0).sub(smoothstep(0.97, 0.99, uNorm)));
    paveSeam = max(seamU.mul(insideWalk), seamV).mul(isHoriz);
    paveBlockId = hash21(laneIdx, floor(vGrid));
  } else {
    // Strictly rectilinear building-aligned marble slabs (`archCoord.x` x `archCoord.z`) — ZERO diagonal skew!
    const slabSz = select(isPavingAux.greaterThan(0.5), max(float(0.5), auxW.sub(5.0).mul(10.0)), float(1.35));
    const gx = ax.div(slabSz);
    const gz = az.div(slabSz);
    const px = fract(gx);
    const pz = fract(gz);
    const dpx = min(px, float(1.0).sub(px)).mul(slabSz);
    const dpz = min(pz, float(1.0).sub(pz)).mul(slabSz);
    const aaPx = max(fwidth(ax), float(0.002));
    const aaPz = max(fwidth(az), float(0.002));
    const paveW = float(baseSeamW * 1.15);
    const covX = min(float(1.0), paveW.mul(2.4).div(aaPx)).mul(float(1.0).sub(smoothstep(0.12, 0.42, aaPx)));
    const covZ = min(float(1.0), paveW.mul(2.4).div(aaPz)).mul(float(1.0).sub(smoothstep(0.12, 0.42, aaPz)));
    const seamX = float(1.0).sub(smoothstep(max(float(0.0), paveW.sub(aaPx.mul(0.6))), paveW.add(aaPx.mul(0.9)), dpx)).mul(covX);
    const seamZ = float(1.0).sub(smoothstep(max(float(0.0), paveW.sub(aaPz.mul(0.6))), paveW.add(aaPz.mul(0.9)), dpz)).mul(covZ);
    paveSeam = max(seamX, seamZ).mul(isHoriz);
    paveBlockId = hash21(floor(gx), floor(gz));
  }

  const seam = max(wallSeam, paveSeam.mul(0.82)).mul(distFade);
  const wallBlockId = hash21(rowIdx.add(colIdx.mul(1.37)), colIdx.mul(0.71).sub(rowIdx));
  const blockId = mix(wallBlockId, paveBlockId, isHoriz);

  return { seam, blockId, cH, isVert };
}

/**
 * Reusable real-time AC Odyssey weathering & edge-wear TSL pass applied across marble, limestone,
 * ashlar, plaster, terracotta, flagstone, and timber:
 * 1. Screen-space curvature / edge-wear (`dFdx`/`dFdy` on `normalWorld`): sun-bleaches worn edges
 *    (+10-18% warm ivory), lowers roughness (-0.12) for grazing rim-light, and adds micro-chipped
 *    normal breakup so ZERO edge reads as a sterile digital 90° knife-edge.
 * 2. Anisotropic vertical rain-drip grime streaks stretched along Y (`vec3(0.45, 0.08, 0.45)`).
 * 3. Broad 18m & 48m world-space FBM weathering clouds (sun-bleach, moisture darken, ochre dust)
 *    to eliminate all macro texture repetition.
 * 4. Warm ground-contact dust, lichen & contact-AO (0..1.4m) so walls melt into terraces & soil.
 */
function applyRealTimeWeathering({
  col,
  roughNode,
  aoFactor,
  normalDeltaW,
  grazingStrength,
  wp,
  nW,
  edge,
  strk,
  cavEff,
  vertMask,
  upMask,
  northShade,
  fHi,
  fMid,
  nMacro,
  nMid,
  weatherAmt,
  edgeStrength = 0.75,
  streakStrength = 0.36,
  groundStrength = 0.42,
  groundLichen = 1.0,
  chipStrength = 0.24,
  cloudStrength = 1.0,
  boxEdgeAmt = 1.0,
  boxBevelRadius = 0.048,
  boxBevelStrength = 0.44,
  boxRimStrength = 0.22,
  boxChipStrength = 0.42,
  boxGrimeStrength = 0.42,
}) {
  // 1. World-space box-edge proximity (exact metric distance to BoxGeometry face edges via UV Jacobian)
  //    + screen-space curvature fallback (`dFdx`/`dFdy` on `normalWorld`):
  //    Drives true physically-shaded rounded chamfer highlights, localized corner/arris micro-chipping,
  //    and earthy grime in re-entrant base/undercut corners across ALL stone, marble, plaster & timber boxes!
  const dNLen = dFdx(nW).length().add(dFdy(nW).length());
  const curvEdge = smoothstep(float(0.14), float(0.58), dNLen).mul(fHi);

  const uvNode = uv();
  const uBox = uvNode.x;
  const vBox = uvNode.y;
  const dPdx = dFdx(positionWorld);
  const dPdy = dFdy(positionWorld);
  const dUdx = dFdx(uBox);
  const dUdy = dFdy(uBox);
  const dVdx = dFdx(vBox);
  const dVdy = dFdy(vBox);
  const uvDet = dUdx.mul(dVdy).sub(dUdy.mul(dVdx));
  const absUvDet = abs(uvDet);
  const safeUvDet = select(uvDet.greaterThanEqual(0.0), max(absUvDet, float(1e-7)), min(uvDet, float(-1e-7)));
  const dPdu = dPdx.mul(dVdy).sub(dPdy.mul(dVdx)).div(safeUvDet);
  const dPdv = dPdy.mul(dUdx).sub(dPdx.mul(dUdy)).div(safeUvDet);
  const lenU = dPdu.length();
  const lenV = dPdv.length();

  // Strictly gate to flat planar [0,1] BoxGeometry faces (`0.06m..40m`) so curved columns/statues & tiled roads stay clean!
  const isUnitUv = step(float(-0.002), uBox).mul(step(uBox, float(1.002)))
    .mul(step(float(-0.002), vBox)).mul(step(vBox, float(1.002)));
  const isFlatFace = float(1.0).sub(smoothstep(float(0.03), float(0.12), dNLen));
  const detValid = smoothstep(float(1e-6), float(1.2e-5), absUvDet);
  const faceValid = isUnitUv.mul(isFlatFace).mul(detValid).mul(float(boxEdgeAmt)).mul(fMid);
  const validU = faceValid
    .mul(smoothstep(float(0.05), float(0.11), lenU))
    .mul(float(1.0).sub(smoothstep(float(30.0), float(46.0), lenU)));
  const validV = faceValid
    .mul(smoothstep(float(0.05), float(0.11), lenV))
    .mul(float(1.0).sub(smoothstep(float(30.0), float(46.0), lenV)));

  const uClamped = clamp(uBox, 0.0, 1.0);
  const vClamped = clamp(vBox, 0.0, 1.0);
  const distU = min(uClamped, float(1.0).sub(uClamped)).mul(lenU);
  const distV = min(vClamped, float(1.0).sub(vClamped)).mul(lenV);

  // Organic multi-frequency wobble breaks every CAD straight bevel into hand-worked weathered stone/plaster
  const edgeWobble = fastWave3D(wp.mul(4.6).add(vec3(1.7, 3.1, 2.3))).mul(0.56)
    .add(fastWave3D(wp.mul(13.2).add(vec3(6.2, 0.9, 4.7))).mul(0.44));
  const bevelRad = float(boxBevelRadius);
  const radU = min(bevelRad, lenU.mul(0.22)).mul(float(0.64).add(edgeWobble.mul(0.72)));
  const radV = min(bevelRad, lenV.mul(0.22)).mul(float(0.64).add(edgeWobble.mul(0.72)));
  const edgeU = float(1.0).sub(smoothstep(float(0.0), max(radU, float(0.008)), distU)).mul(validU);
  const edgeV = float(1.0).sub(smoothstep(float(0.0), max(radV, float(0.008)), distV)).mul(validV);

  // World-space unit tangents toward the nearest box edge (`±tanU`, `±tanV`)
  const tanU = dPdu.div(max(lenU, float(1e-4)));
  const tanV = dPdv.div(max(lenV, float(1e-4)));
  const dirU = select(uBox.lessThan(0.5), float(-1.0), float(1.0));
  const dirV = select(vBox.lessThan(0.5), float(-1.0), float(1.0));

  // Identify true vertical bottom-junction edge (`vBot -> 0`) vs upper lip edge (`vTop -> 0`) for re-entrant grime!
  const vIsVertical = smoothstep(float(0.52), float(0.82), abs(tanV.y)).mul(vertMask).mul(validV);
  const vBotFrac = select(tanV.y.greaterThan(0.0), vClamped, float(1.0).sub(vClamped));
  const vTopFrac = float(1.0).sub(vBotFrac);
  const distBot = vBotFrac.mul(lenV);
  const distTop = vTopFrac.mul(lenV);
  const botGrimeSpan = min(float(0.22), lenV.mul(0.32)).mul(float(0.60).add(edgeWobble.mul(0.80)));
  const topGrimeSpan = min(float(0.16), lenV.mul(0.24)).mul(float(0.62).add(nMid.mul(0.76)));
  const botJunction = float(1.0).sub(smoothstep(float(0.0), max(botGrimeSpan, float(0.02)), distBot)).mul(vIsVertical);
  const topJunction = float(1.0).sub(smoothstep(float(0.0), max(topGrimeSpan, float(0.02)), distTop)).mul(vIsVertical);
  // Suppress bright rounded-edge highlight right at the dirty bottom floor-junction crease!
  const edgeVExposed = edgeV.mul(float(1.0).sub(botJunction.mul(0.88)));
  // Suppress heavy box-edge & dark frame borders on broad horizontal slabs while
  // letting worn coping lips, bollard caps, kerbs & stair nosings show realistic edge wear.
  const horizCalm = float(1.0).sub(upMask.mul(0.32));
  const boxEdge = clamp(max(edgeU, edgeVExposed), 0.0, 1.0).mul(horizCalm);
  const boxCorner = clamp(edgeU.mul(edgeVExposed).mul(1.65), 0.0, 1.0).mul(horizCalm);
  const realEdge = clamp(max(max(edge, curvEdge), boxEdge), 0.0, 1.0);

  // Physically-shaded rounded chamfer normal roll along exposed box edges + sporadic localized stone/plaster chips!
  const indoorCalm = float(1.0).sub(INTERIOR_GI_UNIFORMS.roofEnclosed.mul(0.78));
  const bevelProfileU = edgeU.mul(edgeU);
  const bevelProfileV = edgeVExposed.mul(edgeVExposed);
  const bevelNormal = tanU.mul(dirU.mul(bevelProfileU)).add(tanV.mul(dirV.mul(bevelProfileV)))
    .mul(float(boxBevelStrength))
    .mul(float(0.72).add(edgeWobble.mul(0.56)))
    .mul(indoorCalm);

  // Localized sporadic edge/corner chipping (concentrated at corners + intermittent notches, NEVER uniform!)
  const chipNotch = clamp(
    boxEdge.mul(smoothstep(float(0.42), float(0.74), edgeWobble)).add(boxCorner.mul(0.85)),
    0.0,
    1.0
  ).mul(float(boxChipStrength)).mul(fHi);

  // Worn rounded-arris bleaching on everyday stone/wood (still gated to 0 on fine temple marble!)
  const edgeGate = float(edgeStrength > 0.001 ? 1.0 : 0.0);
  const arrisWear = clamp(
    realEdge.mul(float(edgeStrength * 0.44)).add(boxEdge.mul(float(boxRimStrength * 0.24)).mul(float(1.0).sub(chipNotch.mul(0.60)))),
    0.0,
    0.36
  ).mul(indoorCalm);
  const edgeBleach = col.mul(vec3(1.08, 1.06, 1.02));
  let outCol = mix(col, edgeBleach, arrisWear);
  // Recessed micro-shadow & exposed raw aggregate inside chipped stone/plaster notches
  outCol = mix(outCol, outCol.mul(vec3(0.68, 0.63, 0.56)), clamp(chipNotch.mul(0.68), 0.0, 0.66));
  let outRough = clamp(
    roughNode
      .sub(realEdge.mul(0.02).mul(indoorCalm).mul(edgeGate))
      .add(boxEdge.mul(0.06).mul(indoorCalm))
      .add(chipNotch.mul(0.18)),
    0.16,
    0.98
  );
  const outGrazing = clamp(
    grazingStrength
      .add(realEdge.mul(0.025).mul(fHi).mul(indoorCalm).mul(edgeGate))
      .mul(float(1.0).sub(boxEdge.mul(0.55))),
    0.0,
    0.85
  );

  // Re-entrant junction grime (dirty floor-base crease, cornice undercut shadow, concave aux cavities!)
  const reEntrantGrime = clamp(
    botJunction.mul(0.76).add(topJunction.mul(0.44)).add(cavEff.mul(0.45)),
    0.0,
    1.0
  ).mul(float(boxGrimeStrength)).mul(float(0.65).add(edgeWobble.mul(0.50)));
  outCol = mix(outCol, outCol.mul(vec3(0.48, 0.43, 0.35)), clamp(reEntrantGrime.mul(0.68), 0.0, 0.60));
  outRough = clamp(outRough.add(reEntrantGrime.mul(0.18)), 0.16, 0.98);

  // Fine micro-chipped normal breakup along edges & corners + rounded bevel normal roll
  const chipA = fastWave3D(wp.mul(11.5)).sub(0.5).mul(2.0);
  const chipB = fastWave3D(wp.mul(21.0).add(vec3(5.3, 11.7, 3.1))).sub(0.5).mul(2.0);
  const chipVec = vec3(chipA, chipB.mul(0.85), chipA.sub(chipB).mul(0.75));
  const chipDelta = chipVec.mul(
    realEdge.mul(float(chipStrength))
      .add(chipNotch.mul(0.48))
      .add(float(chipStrength * 0.12))
  ).mul(fHi).mul(indoorCalm);
  const outNormalDelta = normalDeltaW.add(bevelNormal).add(chipDelta);

  // 2. Subtle organic weathering streaks (softened to eliminate combed vertical barcode lines on friezes & risers!)
  const dripBroad = fastWave3D(vec3(wp.x.mul(0.48), wp.y.mul(0.06), wp.z.mul(0.48))).mul(0.62).add(nMacro.mul(0.38));
  const dripFine = fastWave3D(vec3(wp.x.mul(1.05), wp.y.mul(0.14), wp.z.mul(1.05)));
  const dripMask = smoothstep(float(0.48), float(0.76), dripBroad.mul(0.62).add(dripFine.mul(0.38)))
    .mul(vertMask)
    .mul(float(0.55).add(strk.mul(0.45)))
    .mul(float(weatherAmt))
    .mul(fMid);
  outCol = mix(outCol, outCol.mul(vec3(0.76, 0.72, 0.67)), clamp(dripMask.mul(float(streakStrength * 0.45)), 0.0, 0.18));
  outRough = clamp(outRough.add(dripMask.mul(0.10)), 0.16, 0.98);

  // 3. Broad 5m, 18m & 48m world-space weathering clouds (reuses nMid + nMacro + zero-cost trig for 40+ FPS!)
  const cloud48 = fastWave3D(wp.mul(0.042).add(vec3(17.3, 5.1, 29.7)));
  const blotchField = nMid.mul(0.34).add(nMacro.mul(0.44)).add(cloud48.mul(0.22));
  const bleachCloud = smoothstep(float(0.48), float(0.72), blotchField).mul(float(cloudStrength));
  const moistCloud = smoothstep(float(0.28), float(0.54), float(1.0).sub(blotchField)).mul(float(cloudStrength));
  const ochreDustCloud = smoothstep(float(0.44), float(0.72), nMacro.mul(0.6).add(nMid.mul(0.4))).mul(upMask.mul(0.55).add(0.45)).mul(float(cloudStrength));
  outCol = mix(outCol, outCol.mul(vec3(1.14, 1.12, 1.07)), clamp(bleachCloud.mul(0.58), 0.0, 0.56));
  outCol = mix(outCol, outCol.mul(vec3(0.76, 0.73, 0.67)), clamp(moistCloud.mul(0.56), 0.0, 0.44));
  outCol = mix(outCol, mix(outCol, color(0xbca278), float(0.36)), clamp(ochreDustCloud.mul(0.48), 0.0, 0.42));
  outRough = clamp(outRough.add(moistCloud.mul(0.14)).sub(bleachCloud.mul(0.07)), 0.16, 0.98);

  // 4. Warm ground-contact windblown ochre dust, moss/lichen pockets & contact-AO (0..1.6m)
  const groundContact = smoothstep(float(1.60), float(0.0), max(positionLocal.y, float(0.0)))
    .mul(step(float(-0.15), positionLocal.y))
    .mul(vertMask);
  const baseDustAmt = groundContact.mul(smoothstep(float(0.22), float(0.68), nMacro.mul(0.6).add(nMid.mul(0.4)))).mul(float(groundStrength));
  const baseLichenAmt = groundContact.mul(northShade.mul(0.65).add(0.35))
    .mul(smoothstep(float(0.34), float(0.68), dripBroad))
    .mul(float(groundStrength * 0.88 * groundLichen));
  outCol = mix(outCol, color(0xbca37b), clamp(baseDustAmt.mul(0.58), 0.0, 0.46));
  outCol = mix(outCol, color(0x3a4424), clamp(baseLichenAmt.mul(0.64), 0.0, 0.48));
  outRough = clamp(outRough.add(baseDustAmt.mul(0.18)), 0.16, 0.98);
  const outAo = clamp(
    aoFactor.mul(float(1.0).sub(groundContact.mul(float(groundStrength * 0.62)).add(cavEff.mul(0.12)).add(reEntrantGrime.mul(0.24)))),
    0.12,
    1.0
  );

  return {
    col: outCol,
    roughNode: outRough,
    aoFactor: outAo,
    normalDeltaW: outNormalDelta,
    grazingStrength: outGrazing,
    realEdge,
  };
}

// Dressed exterior limestone on the south slope. Let one quarry
// tint follow each block, and let water carry dirt down from the bed joint.
// A revolving pattern across several courses looks painted on at this scale.
export function dressedPoros() {
  const key = 'stone:south-slope-poros';
  if (_cache.has(key)) return _cache.get(key);
  const mat = new THREE.MeshStandardNodeMaterial({ roughness: 0.8 });
  mat.name = key;
  declareFinish(mat, { kind: 'stone', tinted: true });
  const n = normalize(normalWorld);
  const a = readSafeArchCoord();
  const aux = readSafeAux();
  const near = float(1).sub(smoothstep(55, 175, cameraPosition.sub(positionWorld).length()));
  const courses = buildMasonryInfo(a.xyz, n, a, aux.w, 0.68, 0.009, near);
  const { seam, blockId, cH, isVert } = courses;
  // Use a single continuous cut from the scan for each block. Between
  // 43% and 57% height the photo has no horizontal mortar. The bed joint
  // offsets alternate rows by half a block. Derivatives come from the
  // unfolded face so the texture stays sharp either side of a joint.
  const pbr = getNodePbrSet('sandstone_blocks_04');
  const along = select(a.w.greaterThan(0.5), a.z, a.x);
  const wall = vec2(along.div(cH.mul(2.25)), a.y.div(cH));
  const coord = mix(a.xz.div(1.35), wall, isVert);
  const stagger = fract(floor(coord.y).mul(0.5)).mul(isVert);
  const sign = select(blockId.greaterThan(0.5), float(-1), float(1));
  const scale = vec2(sign.mul(0.29), 0.138);
  const tile = fract(coord.add(vec2(stagger, 0))).sub(0.5);
  const at = tile.mul(scale).add(vec2(blockId.mul(0.224).add(0.456), 0.5));
  const tap = tex => texture(tex, at).grad(dFdx(coord).mul(scale), dFdy(coord).mul(scale));
  const grain = clamp(tap(pbr.map).rgb.div(vec3(0.5624, 0.3794, 0.2186)), 0.74, 1.29);
  const body = mix(color(0xc1ae91), color(0xcfbea2), blockId)
    .mul(mix(vec3(1), grain, float(0.82)));
  const arm = tap(pbr.armMap);
  const bump = tap(pbr.normalMap).xy.mul(2).sub(1);
  const across = normalize(vec3(n.z.add(0.0001), 0, n.x.negate()));
  const delta = mix(vec3(bump.x.mul(sign), 0, bump.y),
    across.mul(bump.x.mul(sign)).add(vec3(0, bump.y, 0)), isVert);
  const runoff = fastWave3D(a.xyz.mul(vec3(5.8, 0.68, 5.8)));
  const drop = float(1).sub(fract(a.y.div(cH))).mul(cH);
  const damp = float(1).sub(smoothstep(0, runoff.mul(0.35).add(0.035), drop))
    .mul(smoothstep(0.35, 0.73, runoff)).mul(isVert).mul(near);
  const cavity = clamp(aux.x.mul(0.42).add(seam.mul(0.56)), 0, 0.8);
  const face = body.mul(float(1).sub(damp.mul(0.145))).mul(float(1).sub(cavity.mul(0.75)));
  const relief = perturbWorldNormal(n, delta.mul(near), 0.83);
  mat.colorNode = face;
  mat.normalNode = transformNormalByViewMatrix(relief, cameraViewMatrix);
  mat.roughnessNode = clamp(arm.g.mul(0.46).add(0.45).add(cavity.mul(0.18)), 0.62, 0.98);
  mat.aoNode = mix(float(0.54), float(1), arm.r).mul(float(1).sub(cavity.mul(0.52)));
  mat.emissiveNode = face.mul(vec3(0.108, 0.076, 0.042)).mul(isVert)
    .mul(SKY_UNIFORMS.dayFactor).mul(float(1).sub(cavity));
  _cache.set(key, mat);
  return mat;
}

/** Quantize 24-bit RGB hex to nearest 16/channel so near-identical caller tints share one cached material instance. */
function quantizeStoneHex(hex) {
  if (hex == null) return null;
  const r = Math.min(255, ((hex >> 16) & 255) + 8) & 0xf0;
  const g = Math.min(255, ((hex >> 8) & 255) + 8) & 0xf0;
  const b = Math.min(255, (hex & 255) + 8) & 0xf0;
  return (r << 16) | (g << 8) | b;
}

/**
 * Create a WebGPU/TSL photographic 2K PBR stone, polychromy, terracotta, timber, flagstone, ashlar, or plaster NodeMaterial.
 * Supports optional `aux` vec4 vertex attribute from src/arch/geom.js (cavity, edge, streak, masonry).
 * R47: Quantized cache keys + uniform-driven tint/roughness/dark cut WGSL->MSL shader compiles by >75% (halving cold boot!).
 */
export function marbleMaterial(o = {}) {
  const variantName = o.variant && VARIANTS[o.variant] ? o.variant : 'pentelic';
  const v = VARIANTS[variantName];
  const cutBoards = variantName === 'timber' && o.cutBoards === true;
  const rawTintHex = o.tint != null ? (typeof o.tint === 'number' ? o.tint : o.tint.getHex?.() ?? 0xffffff) : null;
  const tintHex = quantizeStoneHex(rawTintHex);
  const darkOverride = o.overrides?.dark != null ? Math.round(o.overrides.dark * 4) / 4 : null;
  const rawRough = o.roughness ?? o.overrides?.rough;
  const roughOverride = rawRough != null ? Math.round(rawRough * 8) / 8 : null;
  const side = o.side ?? THREE.FrontSide;
  const effCoursing = o.coursing != null ? o.coursing : v.coursing;
  const groundLichen = o.lichen != null ? Math.max(0, Math.min(1, Number(o.lichen))) : 1.0;
  const weatheredTrim = o.weatheredTrim === true;
  const uvGridCourses = o.uvGrid ? (typeof o.uvGrid === 'number' ? o.uvGrid : 2) : 0;
  // Drop `seed` from cacheKey & shader constants: `positionWorld` is already unique across the 30km city!
  const cacheKey = `${variantName}:${tintHex ?? 'none'}:${darkOverride ?? 'd'}:${roughOverride ?? 'r'}:${o.vertexColors ? 1 : 0}:${o.conicalUv ? 1 : 0}:${effCoursing}:${uvGridCourses}:${side}${cutBoards ? ':cut' : ''}${groundLichen !== 1.0 ? `:l${groundLichen}` : ''}${weatheredTrim ? ':wt' : ''}`;
  if (_cache.has(cacheKey)) return _cache.get(cacheKey);

  const baseRough = roughOverride ?? v.rough;
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: baseRough,
    metalness: 0.0,
    vertexColors: !!o.vertexColors,
    side,
  });
  mat.name = `stone:${variantName}`;
  declareFinish(mat, { ...FINISHES[variantName], tinted: true });
  // The node graph uses uniforms, leaving material.color at white. Carry
  // the same cached values to WebGL without changing the default palette.
  if(tintHex!=null)mat.userData.stoneTint=tintHex;
  if(roughOverride!=null)mat.userData.stoneRough=roughOverride;

  // Hinged leaves carry their wear around with them. Lighting, including
  // room GI and hearth distance, continues to use the world-space position.
  const wp = cutBoards ? positionLocal : positionWorld;
  const archCoord = readSafeArchCoord();
  const nW = side === THREE.DoubleSide
    ? normalize(normalView.transformNormalByInverseViewMatrix(cameraViewMatrix))
    : normalize(normalWorld);
  const aux = readSafeAux();
  const cav = clamp(aux.x, 0.0, 1.0);
  const edge = clamp(aux.y, 0.0, 1.0);
  const strk = clamp(aux.z, 0.0, 1.0);
  const auxW = aux.w;

  const dist = cameraPosition.sub(positionWorld).length();
  const fClose = float(1.0).sub(smoothstep(float(4.0), float(22.0), dist));
  const fHi = float(1.0).sub(smoothstep(float(22.0), float(130.0), dist));
  const fMid = float(1.0).sub(smoothstep(float(110.0), float(640.0), dist));
  // Attenuate vertex-baked flute cavity (`aux.x`) smoothly from 8m -> 30m so slender Doric columns
  // (e.g. V6 Odeion of Pericles) NEVER alias into dark-stripe mottling!
  const cavEff = cav.mul(mix(float(0.08), float(1.0), float(1.0).sub(smoothstep(float(8.0), float(30.0), dist))));
  const upMask = clamp(nW.y, 0.0, 1.0);
  const vertMask = float(1.0).sub(abs(nW.y));
  const sunDir = SKY_UNIFORMS.sunDir;
  const viewDir = normalize(cameraPosition.sub(positionWorld));
  // North-facing / sun-shaded crevice bias for olive-brown moss & damp patina
  const northShade = clamp(
    smoothstep(float(0.28), float(-0.48), dot(nW, sunDir)).mul(0.65)
      .add(clamp(nW.z.negate(), 0.0, 1.0).mul(0.35)),
    0.0,
    1.0
  );
  // Lower wall courses & plinth curbs (0–0.68m above local origin) rising damp + ground-dust splash
  const localBaseDamp = smoothstep(float(0.72), float(0.0), max(positionLocal.y, float(0.0)))
    .mul(step(float(-0.08), positionLocal.y))
    .mul(vertMask);

  // Lean 1-Simplex + zero-Simplex mid-wave weathering (cuts 3D Simplex ALU by 50% across every pixel!)
  const nMacro = mx_noise_float(wp.mul(0.075)).mul(0.5).add(0.5);
  const nMid = fastWave3D(wp.mul(0.36).add(vec3(7.3, 2.1, 11.7))).mul(0.65).add(nMacro.mul(0.35));

  // Uniform-driven base color, roughness & per-variant weathering/ochre/seam knobs -> maximal WGSL/MSL pipeline sharing across all modes!
  const baseCol = uniform(new THREE.Color(tintHex ?? v.base));
  const uBaseRough = uniform(baseRough);
  const uTerracottaTintMix = uniform(tintHex != null && tintHex !== v.base ? 0.26 : 0.0);
  const uDarkMul = uniform(1.0 - (darkOverride ?? v.dark ?? 0.0) * 0.66);
  const uWeather = uniform(v.weather);
  const uOchre = uniform(v.ochre);
  const uSeamDark = uniform(v.seamDark);
  const ochreTint = color(0xbc9159);
  const dustCol = color(0xc2aa84);
  const sageLichenCol = color(0x7c8464);
  const shadeMossCol = color(0x3a4324);

  let col;
  let roughNode;
  let aoFactor = float(1.0).sub(cav.mul(0.56));
  let normalDeltaW = vec3(0.0);
  let emissiveBoost = vec3(0.0);
  let grazingStrength = float(0.0);
  let sssStrength = float(0.0);

  // =========================================================================
  // MODE 1: MUSEUM-GRADE 2K TERRACOTTA BARREL-TILE ROOF (`clay_roof_tiles_03`)
  // Continuous slope-aligned UV + 12x8 quantized per-tile hash + deep trough AO + 1.85 normal relief
  // =========================================================================
  if (v.mode === 'terracotta') {
    const roofPbr = getNodePbrSet('clay_roof_tiles_03');
    const indoors = INTERIOR_GI_UNIFORMS.roofEnclosed;
    const outdoorMask = float(1.0).sub(indoors);
    const isRoof = smoothstep(float(0.22), float(0.48), nW.y).mul(outdoorMask);
    const horizLen = vec2(nW.x, nW.z).length();
    const slopeDirX = select(horizLen.greaterThan(0.04), nW.x.div(max(horizLen, float(0.04))), float(1.0));
    const slopeDirZ = select(horizLen.greaterThan(0.04), nW.z.div(max(horizLen, float(0.04))), float(0.0));

    // Explicit clean conical mesh UV for circular/conical roofs (Tholos S12 -> 100% ZERO radial moiré!),
    // exact continuous roof-plane world distance on flat gabled monument roofs!
    let uTile, vTile;
    if (o.conicalUv) {
      const coneUv = uv();
      uTile = coneUv.x.mul(22.0);
      vTile = coneUv.y.mul(6.4);
    } else {
      uTile = wp.x.mul(slopeDirZ.negate()).add(wp.z.mul(slopeDirX));
      vTile = wp.x.mul(slopeDirX).add(wp.z.mul(slopeDirZ)).div(max(nW.y, float(0.35)));
    }

    // 12 cols x 8 rows in clay_roof_tiles_03 -> scale 0.24 yields authentic ~0.35m x 0.52m Greek roof tiles
    const roofUV = vec2(uTile, vTile).mul(float(0.24));
    const roofDiff = texture(roofPbr.map, roofUV).rgb;
    const roofArm = texture(roofPbr.armMap, roofUV).rgb;
    const roofTn = texture(roofPbr.normalMap, roofUV).xyz.mul(2.0).sub(1.0);

    // Triplanar fallback for vertical terracotta fascias, sima moldings & antefixes
    const tri = sampleTriplanarPbr(roofPbr, wp, nW, 0.26, v.bump * 0.92);

    const rawDiff = mix(tri.diff, roofDiff, isRoof);
    const pbrRough = mix(tri.rough, roofArm.g, isRoof);
    const pbrAo = mix(tri.ao, roofArm.r, isRoof);

    // Quantized UV cell hash matching the exact 12x8 tile grid of clay_roof_tiles_03
    const tileGridU = roofUV.x.mul(12.0);
    const tileGridV = roofUV.y.mul(8.0);
    const tileCell = vec2(floor(tileGridU), floor(tileGridV));
    const tileFracU = fract(tileGridU);
    const tileFracV = fract(tileGridV);
    const hTileA = hash21(tileCell.x, tileCell.y);
    const hTileB = hash21(tileCell.x.add(23.7), tileCell.y.add(51.3));
    const hTileC = hash21(tileCell.x.add(71.1), tileCell.y.add(13.9));

    // Per-house deterministic roof hash (`14m` cells so NO two roofs match in clay hue, age, or soot!)
    const rHouseX = floor(wp.x.div(14.0));
    const rHouseZ = floor(wp.z.div(14.0));
    const rHouseA = hash21(rHouseX, rHouseZ);
    const rHouseB = hash21(rHouseX.add(31.7), rHouseZ.add(17.3));
    const rHouseC = hash21(rHouseX.add(67.1), rHouseZ.add(43.9));
    const houseRoofHue = mix(vec3(0.92, 0.96, 1.04), vec3(1.08, 0.99, 0.90), rHouseA)
      .mul(float(0.84).add(rHouseB.mul(0.30)));
    const roofAge = float(0.45).add(rHouseC.mul(0.85));

    // Desaturated (~18% lower saturation!) sun-aged earthy Attic clay-terracotta palette (kills flat neon orange in 07/12!)
    const colBurnt = color(0x8c614c);     // Weathered dusty Attic sienna
    const colOchre = color(0xa0785f);     // Sun-baked dusty ochre-clay
    const colRose = color(0x946a56);      // Aged muted rose-terracotta
    const colChar = color(0x634636);      // Kiln-fired dark umber-clay
    const colLichen = color(0x5b6442);    // Faint pale olive-grey roof lichen
    const colEfflor = color(0xc9b9a0);    // Subtle dusty limestone crust

    // Per-tile ±10% value & hue jitter across every individual pan/cover tile!
    let tileTone = mix(colBurnt, colOchre, smoothstep(0.12, 0.56, hTileA));
    tileTone = mix(tileTone, colRose, smoothstep(0.54, 0.86, hTileA).mul(0.82));
    tileTone = mix(tileTone, colChar, smoothstep(0.76, 0.96, hTileB).mul(0.58));
    const tileHueVar = mix(vec3(0.94, 0.98, 1.03), vec3(1.06, 0.99, 0.93), hTileC);
    tileTone = tileTone.mul(tileHueVar).mul(float(0.82).add(hTileB.mul(0.36)));

    // Normalize photographic clay_roof_tiles_03 around measured linear mean (0.275, 0.094, 0.040)
    const photoLuma = rawDiff.r.mul(0.32).add(rawDiff.g.mul(0.52)).add(rawDiff.b.mul(0.16));
    const rawContrast = pow(clamp(photoLuma.div(float(0.142)), 0.42, 1.58), float(0.82));
    const photoContrast = mix(float(1.0), rawContrast, float(0.54));
    const photoTint = mix(vec3(0.52, 0.37, 0.28), max(rawDiff, vec3(0.004)), float(0.48));

    // Distance- & derivative-antialiased corrugated barrel-tile rib & course-step overlap shading (kills Tholos cone radial moiré in S12!)
    const roofDistFade = float(1.0).sub(smoothstep(float(180.0), float(460.0), dist));
    const tileFreqAA = float(1.0).sub(smoothstep(float(0.18), float(0.55), max(fwidth(tileGridU), fwidth(tileGridV))));
    const rowOverlap = float(1.0).sub(smoothstep(float(0.0), float(0.20), tileFracV)).mul(isRoof).mul(tileFreqAA);
    const colTrough = float(1.0).sub(smoothstep(float(0.0), float(0.20), min(tileFracU, float(1.0).sub(tileFracU)))).mul(isRoof).mul(tileFreqAA);
    const barrelRibWave = mix(float(0.5), cos(tileFracU.mul(6.28318)).mul(0.5).add(0.5), tileFreqAA);
    const troughShadow = clamp(max(rowOverlap.mul(0.84), colTrough.mul(0.74)).mul(roofDistFade), 0.0, 1.0);
    const combinedAo = clamp(pbrAo.mul(float(1.0).sub(troughShadow.mul(0.56))), 0.22, 1.0);

    // Smooth organic Mediterranean weathering patina + darker ridge/chimney soot patches + faint roof lichen!
    const roofCloudA = nMacro.mul(0.52).add(fastWave3D(wp.mul(0.15).add(vec3(4.1, 0.8, 8.9))).mul(0.48));
    const roofCloudB = nMid.mul(0.48).add(fastWave3D(wp.mul(0.32).add(vec3(13.7, 2.3, 5.1))).mul(0.52));
    const slopeStreak = fastWave3D(vec3(uTile.mul(0.75), vTile.mul(0.10), wp.y.mul(0.15)));
    col = mix(photoTint, tileTone.mul(photoContrast), float(0.86));
    col = mix(col, baseCol.mul(photoContrast), uTerracottaTintMix);
    col = col.mul(mix(vec3(1.0), houseRoofHue, outdoorMask));
    const replTile = smoothstep(float(0.76), float(0.94), hTileC);
    const paleTile = smoothstep(float(0.78), float(0.95), hTileA).mul(float(1.0).sub(replTile));
    const patinaVal = mix(float(0.76), float(1.14), smoothstep(float(0.24), float(0.76), roofCloudA.mul(0.65).add(roofCloudB.mul(0.35))));
    col = col.mul(patinaVal);
    col = mix(col, color(0x633f2e), replTile.mul(0.52));
    col = mix(col, color(0xb89674), paleTile.mul(0.38));
    col = mix(col, color(0xa87d61), smoothstep(0.50, 0.78, roofCloudA).mul(0.16));
    // Darker weathered/sooty patches near roof ridges & chimneys (kills flat uniform orange in 07 Odeion & 12!)
    const ridgeSoot = smoothstep(0.46, 0.82, float(1.0).sub(roofCloudA).mul(0.55).add(slopeStreak.mul(0.45)))
      .mul(smoothstep(0.32, 0.76, roofCloudB.mul(0.6).add(rHouseC.mul(0.4))))
      .mul(roofAge)
      .mul(outdoorMask);
    col = mix(col, color(0x3a2e26), clamp(ridgeSoot.mul(0.60), 0.0, 0.56));
    // Grounded barrel-trough & course-overlap shading (crisp individual tile courses & pan channels in `07` Odeion!)
    col = col.mul(mix(float(0.40), float(1.10), combinedAo)).mul(float(0.78).add(barrelRibWave.mul(0.32).mul(isRoof).mul(roofDistFade)));
    // Faint pale olive-grey lichen on older weathered roofs + subtle dusty crust
    const valleyLichen = clamp(
      float(1.0).sub(combinedAo).mul(1.25).mul(smoothstep(0.34, 0.74, roofCloudB.mul(0.55).add(hTileC.mul(0.45)))).mul(roofAge),
      0.0,
      0.42
    );
    const efflorescence = smoothstep(0.56, 0.82, roofCloudA.mul(0.55).add(hTileA.mul(0.45)))
      .mul(upMask)
      .mul(combinedAo)
      .mul(0.08)
      .mul(outdoorMask);
    const troughDust = upMask.mul(troughShadow).mul(smoothstep(0.42, 0.78, roofCloudB)).mul(0.16).mul(outdoorMask);
    col = mix(col, mix(colLichen, sageLichenCol, smoothstep(0.38, 0.74, roofCloudA).mul(0.50)), valleyLichen.mul(outdoorMask));
    col = mix(col, colEfflor, efflorescence);
    col = mix(col, dustCol, troughDust);
    // Final ~18% outdoor terracotta saturation trim so roofs sit naturally in Mediterranean sunlight (never neon orange!)
    const roofLumaOut = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(col, vec3(roofLumaOut), float(0.18).mul(outdoorMask));
    // Inside roofed interiors (`04`/`05`/`06`), terracotta pithoi & jars render as tactile unglazed Attic fired clay:
    // desaturated earthen clay palette, low-contrast grog grain + potter's wheel rills, darker hand/oil wear at
    // rolled rims, ribs, handles & floor base, and soft matte settling dust on upward-facing shoulders (ZERO frost!).
    const clayMid = mix(baseCol, color(0x9a6346), float(0.36));
    const clayDark = clayMid.mul(vec3(0.68, 0.60, 0.53));
    const clayWarm = clayMid.mul(vec3(1.12, 1.03, 0.92));
    const kilnDrift = smoothstep(0.18, 0.82, roofCloudA.mul(0.58).add(roofCloudB.mul(0.42)));
    const clayGrog = clamp(photoLuma.div(float(0.142)), 0.72, 1.24);
    const wheelRill = fastWave3D(vec3(wp.x.mul(2.8), wp.y.mul(26.0), wp.z.mul(2.8)));
    let indoorPotCol = mix(clayDark, clayWarm, kilnDrift)
      .mul(mix(float(1.0), clayGrog, float(0.58)))
      .mul(float(0.95).add(wheelRill.mul(0.10)))
      .mul(mix(float(0.72), float(1.04), pbrAo));
    // Darker handled/oiled wear concentrated on high-curvature rolled rims, ribs & curved handles + damp base grime
    const potCurv = smoothstep(float(0.12), float(0.56), dFdx(nW).length().add(dFdy(nW).length()));
    const rimWear = clamp(potCurv.mul(float(0.68).add(roofCloudB.mul(0.32))), 0.0, 1.0);
    const baseGrime = float(1.0).sub(smoothstep(float(0.0), float(0.38), max(positionWorld.y.sub(INTERIOR_GI_UNIFORMS.roomCenter.y), float(0.0))));
    indoorPotCol = mix(indoorPotCol, indoorPotCol.mul(vec3(0.54, 0.46, 0.40)), rimWear.mul(0.56));
    indoorPotCol = mix(indoorPotCol, indoorPotCol.mul(vec3(0.66, 0.60, 0.54)), baseGrime.mul(0.52));
    // Soft matte settling ochre-grey dust on upward-facing pithos shoulders (strictly matte, zero white frost!)
    const shoulderDust = smoothstep(float(0.24), float(0.76), nW.y)
      .mul(smoothstep(float(0.22), float(0.78), roofCloudA.mul(0.52).add(roofCloudB.mul(0.48))));
    indoorPotCol = mix(indoorPotCol, color(0x9c8e7a).mul(mix(float(1.0), clayGrog, float(0.35))), shoulderDust.mul(0.42));
    col = mix(col, indoorPotCol, indoors);
    col = col.mul(float(1.0).sub(cav.mul(0.46)));

    // Rain-washed outdoor terracotta barrel ridges catch golden grazing specular (0.24-0.36), while
    // indoor unglazed Attic terracotta pithoi & jars (`roofEnclosed = 1`) stay velvety matte fired clay (0.82-0.97, ZERO white frost!)
    const barrelRidge = smoothstep(0.16, 0.76, sin(tileFracU.mul(3.14159265))).mul(isRoof).mul(combinedAo).mul(outdoorMask);
    const outdoorRough = clamp(
      mix(float(0.38), float(0.84), pbrRough)
        .sub(barrelRidge.mul(0.28))
        .add(hTileB.sub(0.5).mul(0.14))
        .add(troughShadow.mul(0.26))
        .add(valleyLichen.mul(0.22)),
      0.24,
      0.98
    );
    const indoorClayRough = clamp(pbrRough.mul(0.14).add(0.82).add(shoulderDust.mul(0.10)), 0.82, 0.97);
    roughNode = mix(outdoorRough, indoorClayRough, indoors);
    grazingStrength = barrelRidge.mul(0.62).mul(fMid);
    aoFactor = clamp(aoFactor.mul(mix(float(0.32), float(1.0), combinedAo)), 0.20, 1.0);

    // Distance-stable corrugated barrel-tile & course-step normal relief outdoors (deepened R42 for `07` Odeion roof!)
    const tanU = vec3(slopeDirZ.negate(), float(0.0), slopeDirX);
    const tanV = normalize(vec3(slopeDirX.mul(nW.y.negate()), horizLen, slopeDirZ.mul(nW.y.negate())));
    const barrelArch = sin(tileFracU.mul(6.283185)).mul(0.78).mul(isRoof);
    const roofDelta = tanU.mul(roofTn.x.mul(v.bump * 1.15).add(barrelArch))
      .add(tanV.mul(roofTn.y.mul(v.bump * 1.15).sub(rowOverlap.mul(0.82))));
    const indoorClayDelta = tri.normalDelta.mul(0.42).add(vec3(float(0.0), wheelRill.sub(0.5).mul(0.16), float(0.0)));
    normalDeltaW = mix(mix(tri.normalDelta.mul(fMid), roofDelta.mul(roofDistFade), isRoof), indoorClayDelta.mul(fMid), indoors);
  }

  // =========================================================================
  // MODE 2: PHOTOGRAPHIC 2K WEATHERED CLASSICAL TIMBER (`rough_wood`)
  // Per-plank world-space grain shift, weathered silver-grey sun-bleached seat tops vs
  // dark oiled cedar undersides, knots/splits & broad organic wear clouds (ZERO repeated brown stripes!)
  // =========================================================================
  else if (cutBoards) {
    // The door's stiles, rails and recessed boards already have their own
    // metric UV charts. Keep colour, surface relief and joint wear in register.
    const wood = getNodePbrSet('rough_wood');
    const grain = uv();
    const rgb = texture(wood.map, grain).rgb;
    const arm = texture(wood.armMap, grain);
    const value = clamp(dot(rgb, vec3(0.299, 0.587, 0.114)).div(0.1337), 0.21, 1.74);
    col = baseCol.mul(value.mul(0.64).add(0.36)).mul(arm.r.mul(0.46).add(0.54));
    roughNode = clamp(uBaseRough.add(arm.g.sub(0.67).mul(0.32)), 0.63, 0.97);
    aoFactor = aoFactor.mul(mix(float(0.74), float(1.0), arm.r));
    const relief = normalMap(texture(wood.normalMap, grain), vec2(0.58, 0.58));
    normalDeltaW = relief.transformNormalByInverseViewMatrix(cameraViewMatrix).sub(nW).mul(fHi);
  }
  else if (v.mode === 'timber') {
    const woodPbr = getNodePbrSet('rough_wood');

    // Per-plank deterministic ID & grain shift so adjacent Theatre ikria benches, beams & shutters NEVER repeat
    const plankAxisA = select(abs(nW.y).greaterThan(0.5), floor(wp.z.mul(3.2).add(wp.x.mul(0.25))), floor(wp.y.mul(3.4).add(wp.z.mul(0.25))));
    const plankAxisB = floor(wp.x.mul(0.55).add(wp.z.mul(0.45)).add(wp.y.mul(0.35)));
    const pHashA = hash21(plankAxisA, plankAxisB);
    const pHashB = hash21(plankAxisA.add(19.3), plankAxisB.add(41.7));
    const pHashC = hash21(plankAxisA.add(53.1), plankAxisB.add(11.9));

    const wpWood = wp.add(vec3(pHashA.mul(7.3), pHashB.mul(4.7), pHashC.mul(6.1)));
    // Rotate vertical timber faces 90° using exact orthogonal horizontal run (kills P0-1 barcode AND P2-8 2.2x horizontal wood smear on S10 proedria!)
    const isVertWood = float(1.0).sub(smoothstep(float(0.45), float(0.75), abs(nW.y)));
    const wHorizRun = select(abs(nW.x).greaterThan(abs(nW.z)), wpWood.z, wpWood.x);
    const wpWoodHoriz = mix(wpWood, vec3(wpWood.y, wHorizRun, wpWood.y), isVertWood);
    const tri = sampleAntiTilePlanarPbr(woodPbr, wpWoodHoriz, nW, 0.72, v.bump * 0.68, { rotate: false, patchScale: 0.94 });
    // Luminance-centered wood grain contrast (measured rough_wood linear mean 0.1538, 0.1297, 0.1018)
    const woodLum = dot(tri.diff, vec3(0.299, 0.587, 0.114));
    const woodGrain = pow(clamp(woodLum.div(float(0.1337)), 0.36, 1.72), float(1.12));
    const woodChroma = clamp(tri.diff.div(vec3(0.1538, 0.1297, 0.1018)), 0.48, 1.55);
    const woodMod = mix(vec3(woodGrain), woodChroma, float(0.42));

    // Sun-weathered pale cedar & silver-grey driftwood palette (lifted ~1.8x so 08 Theatre ikria NEVER read near-black!)
    const midCedar = baseCol.mul(vec3(1.38, 1.32, 1.24));
    const paleCedar = baseCol.mul(vec3(1.88, 1.78, 1.62));
    let plankBase = mix(midCedar, paleCedar, smoothstep(0.14, 0.82, pHashA));
    plankBase = plankBase.mul(float(0.88).add(pHashB.mul(0.26)));

    const splitField = fastWave3D(vec3(wpWood.x.mul(1.8), wpWood.y.mul(8.5), wpWood.z.mul(1.8)));
    const splitDark = float(1.0).sub(smoothstep(float(0.02), float(0.13), abs(splitField.sub(0.5)))).mul(smoothstep(0.38, 0.80, pHashC));
    const wearCloud = smoothstep(0.22, 0.78, nMacro.mul(0.58).add(nMid.mul(0.42)));

    col = plankBase.mul(woodMod).mul(float(0.92).add(wearCloud.mul(0.22)));
    col = col.mul(float(1.0).sub(splitDark.mul(0.26)));

    // Luminous sun-bleached silver-grey-brown weathered cedar on upward-facing seats/benches!
    const topSeatMask = smoothstep(float(0.36), float(0.80), nW.y);
    const underMask = smoothstep(float(0.35), float(0.82), nW.y.negate());
    const silverBleach = mix(color(0xada494), color(0xc9c0b0), smoothstep(0.22, 0.78, nMid.mul(0.55).add(pHashC.mul(0.45))))
      .mul(mix(vec3(1.0), vec3(woodGrain), float(0.58)));
    const bleachAmt = topSeatMask.mul(float(0.48).add(wearCloud.mul(0.28)).add(pHashA.mul(0.18)));
    col = mix(col, silverBleach, clamp(bleachAmt, 0.0, 0.76));
    col = mix(col, dustCol.mul(mix(vec3(1.0), vec3(woodGrain), float(0.42))), topSeatMask.mul(smoothstep(0.44, 0.82, nMid)).mul(0.24));
    col = col.mul(float(1.0).sub(underMask.mul(0.14)));
    col = col.mul(mix(float(0.78), float(1.08), tri.ao));
    col = col.mul(float(1.0).sub(cav.mul(0.38)));

    // Authentic dry sun-weathered cedar timber roughness (0.78..0.97 -> kills glossy plastic shutter glare in S06!)
    const wornSeat = topSeatMask.mul(smoothstep(0.42, 0.78, tri.ao)).mul(wearCloud);
    roughNode = clamp(
      mix(uBaseRough, tri.rough, float(0.76))
        .sub(wornSeat.mul(0.08))
        .add(bleachAmt.mul(0.12))
        .add(splitDark.mul(0.14))
        .add(float(0.14)),
      0.78,
      0.97
    );
    grazingStrength = wornSeat.mul(0.04).mul(fHi);
    aoFactor = clamp(aoFactor.mul(mix(float(0.50), float(1.0), tri.ao)).mul(float(1.0).sub(splitDark.mul(0.22))), 0.28, 1.0);
    normalDeltaW = tri.normalDelta.mul(fHi);
  }

  // =========================================================================
  // MODE 3: CRAGGY ACROPOLIS LIMESTONE KARST (`rock_boulder_dry`, 07/08 — geometry frozen!)
  // ZERO straight line/joint/bedding terms (no R15/R22 grid!). Fracture read comes purely from
  // 2-octave `rock_boulder_dry` normal relief, broad low-freq organic 8–30m albedo blobs (±15%),
  // soft vertical rainwater/varnish streaks, ochre/grey lichen blotches & deep recess AO!
  // =========================================================================
  else if (v.mode === 'karst') {
    const cliffPbr = getNodePbrSet('rock_boulder_dry');
    // 2-octave crisp rock normal (~4.1m + internal ~0.55m in sampleCliffTriplanarPbr) + pure horizontal side triplanar (0 vertical smear!)
    const triA = sampleCliffTriplanarPbr(cliffPbr, wp, nW, 0.24, 1.72);
    // Close-range sharp fractured limestone micro-detail (reuses same 3 bindings, fades beyond 220m)
    const microFade = float(1.0).sub(smoothstep(float(55.0), float(240.0), dist));
    const triMicro = sampleDominantPlanarPbr(cliffPbr, wp.add(vec3(11.3, 4.7, 19.1)), nW, 0.56, 0.92);

    // Smooth low-contrast albedo normalization (0.76..1.22) keeps paw-print lichen spots gone
    // while 2-octave real rock scan normals carry authentic fractured karst relief!
    const normRaw = clamp(triA.diff.div(vec3(0.4011, 0.3401, 0.2733)), 0.76, 1.22);
    const microLum = clamp(dot(triMicro.diff, vec3(0.299, 0.587, 0.114)).div(float(0.352)), 0.78, 1.22);
    const karstMod = mix(vec3(1.0), normRaw, float(0.66).add(fHi.mul(0.20))).mul(mix(float(1.0), microLum, microFade.mul(0.46)));

    const pbrRough = triA.rough;
    const pbrAo = clamp(triA.ao.mul(mix(float(1.0), triMicro.ao, microFade.mul(0.38))), 0.52, 1.0);

    const limestoneSunlit = color(0xc8c2b7);
    const limestoneMid = color(0x969086);
    const limestoneDeep = color(0x69655d);
    const limestoneOchreBed = color(0xb39a76);
    const limestoneIronBed = color(0x987552);
    const waterVarnish = color(0x4c4338);
    const greyLichen = color(0x6b6f55);

    // R37 upgraded 3-octave ridged/angular Simplex macro relief (pure non-periodic 3D Simplex — ZERO straight lines!):
    // Kills smooth/pillowy look in `08` (`40–120m`) with sharp fractured karst facets, deep undercut ledge shadows
    // & strong ochre/slate/iron-oxide geological breakup while staying distance-stable in `07`!
    const cliffMacroFade = float(1.0).sub(smoothstep(float(650.0), float(1350.0), dist));
    const cliffPbrFade = float(1.0).sub(smoothstep(float(280.0), float(580.0), dist));
    const nearCliff08 = float(1.0).sub(smoothstep(float(95.0), float(210.0), dist)).mul(cliffMacroFade);
    const macroRockH = (p) => {
      const n1 = mx_noise_float(p.mul(vec3(0.068, 0.145, 0.068)).add(vec3(2.3, 1.1, 4.7)));
      const n2 = mx_noise_float(p.mul(vec3(0.165, 0.310, 0.165)).add(vec3(9.1, 3.7, 6.2)));
      const n3 = mx_noise_float(p.mul(vec3(0.360, 0.620, 0.360)).add(vec3(17.4, 8.3, 12.9)));
      const r1 = float(1.0).sub(abs(n1));
      const r2 = float(1.0).sub(abs(n2));
      const r3 = float(1.0).sub(abs(n3));
      const baseField = n1.mul(0.24).add(r1.mul(r1).mul(0.26)).add(r2.mul(0.24)).add(r3.mul(0.16).mul(float(0.35).add(nearCliff08.mul(0.65))));
      return clamp(baseField.add(0.18), 0.0, 1.0);
    };
    const fdStep = mix(float(1.55), float(0.82), nearCliff08);
    const mH0 = macroRockH(wp);
    const mHx = macroRockH(wp.add(vec3(fdStep, float(0.0), float(0.0))));
    const mHy = macroRockH(wp.add(vec3(float(0.0), fdStep, float(0.0))));
    const mHz = macroRockH(wp.add(vec3(float(0.0), float(0.0), fdStep)));
    const normGain08 = mix(float(2.45), float(4.15), nearCliff08);
    const macroLumpNorm = vec3(mH0.sub(mHx), mH0.sub(mHy).mul(1.32), mH0.sub(mHz)).mul(normGain08).mul(cliffMacroFade);
    const macroBoss = smoothstep(float(0.56), float(0.84), mH0);
    const macroHollow = float(1.0).sub(smoothstep(float(0.20), float(0.52), mH0));
    const ledgeOverhang = smoothstep(float(0.015), float(0.145), mHy.sub(mH0)).mul(cliffMacroFade);
    const ledgeTopLip = smoothstep(float(0.015), float(0.135), mH0.sub(mHy)).mul(cliffMacroFade);
    const cragCleft = pow(macroHollow, float(1.55)).mul(cliffMacroFade);

    // R39 Acropolis Geology-Driven Colour Banding + Organic Horizontal Bedding Striations (material-only, ZERO straight CAD lines!):
    // Real Acropolis geology: pale cream-grey Cretaceous limestone cap (`yGeo > 132m`) over warmer red-brown Athenian
    // schist/marl lower formation (`yGeo < 130m`) + non-periodic undulating horizontal sedimentary strata in albedo & normal!
    const strataWarp = mx_noise_float(wp.mul(vec3(0.032, 0.045, 0.032)).add(vec3(4.1, 1.3, 7.9))).mul(4.8)
      .add(mx_noise_float(wp.mul(vec3(0.095, 0.11, 0.095)).add(vec3(11.3, 2.7, 3.5))).mul(1.6));
    const yGeo = wp.y.add(strataWarp);
    const capLimestoneMask = smoothstep(float(125.0), float(136.0), yGeo);
    const unconformityBand = smoothstep(float(122.0), float(130.0), yGeo)
      .mul(float(1.0).sub(smoothstep(float(130.0), float(137.0), yGeo)));

    // Non-periodic horizontal bedding column (7:1 stretched 3D Simplex -> natural 1.5–4.5m undulating sedimentary beds!)
    const bedAt = (yCoord) =>
      mx_noise_float(vec3(wp.x.mul(0.018), yCoord.mul(0.42), wp.z.mul(0.018)).add(vec3(1.9, 3.3, 6.1))).mul(0.32)
        .add(mx_noise_float(vec3(wp.x.mul(0.042), yCoord.mul(0.95), wp.z.mul(0.042)).add(vec3(8.4, 1.7, 2.3))).mul(0.18))
        .add(0.5);
    const bed0 = bedAt(yGeo);
    const bedUp = bedAt(yGeo.add(0.42));
    const bedSlopeY = bed0.sub(bedUp).mul(3.6).mul(vertMask).mul(cliffMacroFade);
    const bedLightBand = smoothstep(float(0.56), float(0.84), bed0);
    const bedDarkSeam = float(1.0).sub(smoothstep(float(0.18), float(0.44), bed0));

    // Broad low-frequency non-periodic organic 8–30m limestone tonal blobs + craggy fractured boss/ledge/cleft breakup!
    const blob30 = fastWave3D(wp.mul(0.065).add(vec3(4.1, 1.9, 8.7))).mul(0.55).add(nMacro.mul(0.45));
    const blob12 = fastWave3D(wp.mul(0.16).add(vec3(13.7, 5.2, 3.1))).mul(0.50).add(nMid.mul(0.50));
    const broadBlob = smoothstep(0.16, 0.84, blob30.mul(0.58).add(blob12.mul(0.42)));

    // R46 `[19/18]` Sub-Metre Angular Rock Fracture Network strictly on steep cliff faces (ZERO UV swirl on rolled-over cliff rim!)
    const steepKarstMask = smoothstep(float(0.24), float(0.46), float(1.0).sub(upMask));
    const fracFade08 = float(1.0).sub(smoothstep(float(175.0), float(360.0), dist)).mul(cliffMacroFade).mul(steepKarstMask);
    const fracWarp = vec3(
      mx_noise_float(wp.mul(0.24).add(vec3(3.1, 7.4, 1.9))),
      mx_noise_float(wp.mul(0.24).add(vec3(11.7, 2.3, 8.6))),
      mx_noise_float(wp.mul(0.24).add(vec3(6.3, 14.1, 4.2)))
    ).mul(0.58);
    const wpFrac = wp.add(fracWarp);
    const fracFieldA = mx_noise_float(wpFrac.mul(vec3(0.54, 0.36, 0.54)).add(vec3(2.9, 5.1, 13.7)));
    const fracFieldB = mx_noise_float(wpFrac.mul(vec3(0.32, 0.96, 0.32)).add(vec3(19.3, 4.2, 7.8)));
    const crackA = float(1.0).sub(smoothstep(float(0.018), float(0.125), abs(fracFieldA)));
    const crackB = float(1.0).sub(smoothstep(float(0.022), float(0.145), abs(fracFieldB)));
    const rockFracCrack = clamp(max(crackA, crackB.mul(0.58)), 0.0, 1.0).mul(fracFade08);
    const fracFacetH = (p) => {
      const f1 = float(1.0).sub(abs(mx_noise_float(p.mul(vec3(0.68, 1.15, 0.68)).add(vec3(5.3, 9.7, 2.1)))));
      const f2 = float(1.0).sub(abs(mx_noise_float(p.mul(vec3(1.35, 2.10, 1.35)).add(vec3(14.1, 3.8, 11.4)))));
      return f1.mul(f1).mul(0.62).add(f2.mul(0.38));
    };
    const fStep = float(0.28);
    const fH0 = fracFacetH(wpFrac);
    const fHx = fracFacetH(wpFrac.add(vec3(fStep, float(0.0), float(0.0))));
    const fHy = fracFacetH(wpFrac.add(vec3(float(0.0), fStep, float(0.0))));
    const fHz = fracFacetH(wpFrac.add(vec3(float(0.0), float(0.0), fStep)));
    const karstFracNorm = vec3(fH0.sub(fHx), fH0.sub(fHy).mul(1.22), fH0.sub(fHz))
      .mul(mix(float(2.4), float(3.8), float(1.0).sub(capLimestoneMask)))
      .mul(fracFade08);
    const facetCrest = smoothstep(float(0.46), float(0.82), fH0).mul(fracFade08);
    const blockToneA = smoothstep(float(0.24), float(0.76), mx_noise_float(wpFrac.mul(vec3(0.42, 0.72, 0.42)).add(vec3(8.7, 1.5, 16.2))).mul(0.5).add(0.5));
    const blockToneB = smoothstep(float(0.26), float(0.74), mx_noise_float(wpFrac.mul(vec3(0.78, 1.25, 0.78)).add(vec3(21.4, 6.9, 3.3))).mul(0.5).add(0.5));

    // Upper Cream-Grey Acropolis Limestone Cap vs Lower Fractured Grey-Ochre-Schist Athenian Flysch/Marl palette!
    let capStone = mix(color(0x888176), color(0xd8d0c0), smoothstep(0.18, 0.82, broadBlob.mul(0.55).add(bedLightBand.mul(0.30)).add(blockToneA.mul(0.15))));
    capStone = mix(capStone, color(0xc2ad8a), smoothstep(0.42, 0.82, blob12).mul(0.40));
    let lowerSchist = mix(color(0x69645a), color(0x9a7d5c), smoothstep(0.18, 0.82, blockToneA.mul(0.58).add(bedLightBand.mul(0.42))));
    lowerSchist = mix(lowerSchist, color(0x8d6143), smoothstep(0.36, 0.80, broadBlob.mul(0.52).add(blockToneB.mul(0.48))).mul(0.52));
    lowerSchist = mix(lowerSchist, color(0xb7aa92), smoothstep(0.56, 0.88, blockToneB.mul(0.55).add(facetCrest.mul(0.45))).mul(0.46));
    const limestoneBase = mix(lowerSchist, capStone, capLimestoneMask);

    col = limestoneBase.mul(karstMod).mul(float(0.86).add(broadBlob.mul(0.24)).add(blockToneA.mul(0.10)));
    // Distinct horizontal bedding striations (cream/ochre bed faces + dark recessed bedding planes + geological unconformity!)
    col = mix(col, col.mul(vec3(1.16, 1.13, 1.07)), bedLightBand.mul(0.46).mul(cliffMacroFade));
    col = mix(col, col.mul(vec3(0.58, 0.54, 0.49)), bedDarkSeam.mul(0.44).mul(cliffMacroFade));
    col = mix(col, col.mul(vec3(0.56, 0.50, 0.44)), unconformityBand.mul(0.52));
    // Crisp sub-metre fracture cracks & sunlit angular facet crests (R42 lifted floor `0x463e36` kills ink-black zebra streaks!)
    col = mix(col, col.mul(vec3(1.16, 1.13, 1.08)), facetCrest.mul(0.40));
    col = mix(col, color(0x463e36), rockFracCrack.mul(mix(float(0.42), float(0.28), capLimestoneMask)));
    // Craggy macro boss highlights, sunlit ochre shelf lips, deep crevice/overhang shadows & dark angular clefts!
    col = mix(col, col.mul(vec3(1.22, 1.17, 1.08)), macroBoss.mul(float(0.46).add(nearCliff08.mul(0.24))).mul(cliffMacroFade));
    col = mix(col, mix(color(0xc2a87e), color(0xa28c68), nMid), ledgeTopLip.mul(float(0.44).add(nearCliff08.mul(0.24))));
    col = mix(col, col.mul(vec3(0.32, 0.30, 0.28)), ledgeOverhang.mul(float(0.64).add(nearCliff08.mul(0.26))));
    col = mix(col, col.mul(vec3(0.28, 0.27, 0.25)), cragCleft.mul(float(0.68).add(nearCliff08.mul(0.24))));

    // Organic ochre & dusty grey-olive Mediterranean lichen blotches across weathered limestone faces
    const lichenField = fastWave3D(wp.mul(0.24).add(vec3(7.3, 2.9, 13.1))).mul(0.55).add(nMid.mul(0.45));
    const ochreLichenMask = smoothstep(0.52, 0.84, lichenField).mul(smoothstep(0.28, 0.74, nMacro)).mul(0.46);
    const greyLichenMask = smoothstep(0.50, 0.84, float(1.0).sub(lichenField).mul(0.6).add(nMid.mul(0.4))).mul(0.44);
    col = mix(col, color(0xa6895e).mul(karstMod), ochreLichenMask);
    col = mix(col, greyLichen.mul(karstMod), greyLichenMask);

    // Soft organic vertical rainwater / manganese desert-varnish streaks streaming downward from ledges (ZERO thin lines!)
    const streakBroad = fastWave3D(vec3(wp.x.mul(0.36), wp.y.mul(0.045), wp.z.mul(0.36)));
    const streakMed = fastWave3D(vec3(wp.x.mul(0.95).add(nMacro.mul(1.8)), wp.y.mul(0.08), wp.z.mul(0.95).sub(nMacro.mul(1.5))));
    const rainStreak = smoothstep(0.52, 0.84, streakBroad.mul(0.58).add(streakMed.mul(0.42)))
      .mul(smoothstep(0.30, 0.74, nMacro))
      .mul(vertMask);
    col = mix(col, waterVarnish.mul(karstMod), rainStreak.mul(0.30));
    // R44 `[07/08]` Dry-ochre fractured scree micro-detail woven inside steep concave chutes (eliminates flat grey bands!)
    const karstChute = clamp(macroHollow.mul(0.65).add(rainStreak.mul(0.55)), 0.0, 1.0).mul(vertMask).mul(cliffMacroFade);
    const karstChuteScree = mix(color(0x8e724e), color(0xb2966c), smoothstep(0.25, 0.78, blockToneA.mul(0.55).add(facetCrest.mul(0.45))))
      .mul(karstMod);
    col = mix(col, karstChuteScree, karstChute.mul(smoothstep(0.28, 0.78, blockToneB.mul(0.60).add(facetCrest.mul(0.40)))).mul(0.54));

    // Deep recess AO darkening in concave pockets, overhang undercuts, angular crag clefts & sub-metre fracture cracks!
    const recessMask = clamp(
      cav.mul(0.68)
        .add(float(1.0).sub(pbrAo).mul(0.64))
        .add(cragCleft.mul(0.64))
        .add(ledgeOverhang.mul(0.60))
        .add(rockFracCrack.mul(0.34)),
      0.0,
      1.0
    );
    col = col.mul(mix(float(0.54), float(1.08), pbrAo));

    // Ledge-top dry golden-olive Attic summer grass & dusty pale-sage lichen slope mask on terraced cliff shelves!
    const ledgeScrubMask = smoothstep(0.46, 0.78, upMask).mul(smoothstep(0.20, 0.70, nMacro.mul(0.52).add(nMid.mul(0.48))));
    const ledgeDryGrass = mix(color(0x8e804e), color(0x546032), smoothstep(0.28, 0.74, nMid));
    const ledgeLichen = mix(color(0x7c7f5a), color(0x9a8c66), nMacro);
    col = mix(col, mix(ledgeLichen, ledgeDryGrass, smoothstep(0.30, 0.72, upMask.mul(0.65).add(nMid.mul(0.35)))), ledgeScrubMask.mul(0.84));
    col = col.mul(float(1.0).sub(cav.mul(0.48)));

    roughNode = clamp(mix(float(0.88), pbrRough.mul(0.24).add(0.74), float(0.76)).add(rockFracCrack.mul(0.06)), 0.82, 0.98);
    aoFactor = clamp(aoFactor.mul(mix(float(0.46), float(1.0), pbrAo)).mul(float(1.0).sub(recessMask.mul(0.56))), 0.18, 1.0);

    // Distance-stable 5-15m Simplex macro lumps/ledges + undulating horizontal bedding normal + sub-metre fracture facets + 2-octave rock relief!
    normalDeltaW = macroLumpNorm
      .add(vec3(float(0.0), bedSlopeY, float(0.0)))
      .add(karstFracNorm)
      .add(triA.normalDelta.mul(cliffPbrFade))
      .add(triMicro.normalDelta.mul(microFade.mul(0.95)));
  }

  // =========================================================================
  // MODE 4: AUTHENTIC MEDITERRANEAN HAND-TROWELED LIMEWASH PLASTER, SPALLING STONE & SPALLING BRICK
  // Clean `plaster` mode uses `beige_wall_001` + `clay_plaster` (ZERO stone polka dots, ZERO Voronoi
  // polygon triangles!) with tactile hand-trowel relief, hairline crazing & warm sun-baked tonal clouds.
  // Explicit `spalling` / `plasterBrick` variants use 100% C1-continuous organic peel edges!
  // =========================================================================
  else if (v.mode === 'plaster' || v.mode === 'spalling' || v.mode === 'plasterBrick') {
    const isSpalling = v.mode === 'spalling';
    const isBrick = v.mode === 'plasterBrick';
    const limePbr = getNodePbrSet('beige_wall_001');           // 2K clean Mediterranean limewash, lin mean (0.3440, 0.2555, 0.1876)
    const clayPbr = getNodePbrSet('clay_plaster');             // 2K hand-troweled clay plaster, lin mean (0.1713, 0.1005, 0.0457)

    // Per-house deterministic hash (~16m cells so separate Tripods Street houses NEVER match in tone, damp height,
    // wear intensity, or rain-streak pattern, while a single ~11m facade stays cohesive!)
    const bldgCellX = floor(wp.x.add(8.0).div(16.0));
    const bldgCellZ = floor(wp.z.add(8.0).div(16.0));
    const bldgHashA = hash21(bldgCellX, bldgCellZ);
    const bldgHashB = hash21(bldgCellX.add(19.3), bldgCellZ.add(7.1));
    const bldgHashC = hash21(bldgCellX.add(47.1), bldgCellZ.add(31.7));
    const limewashShift = mix(vec3(0.95, 0.98, 1.02), vec3(1.05, 0.99, 0.92), bldgHashA)
      .mul(float(0.94).add(bldgHashB.mul(0.12)));
    const houseWearScale = float(0.82).add(bldgHashB.mul(0.36)); // 0.82..1.18x unique aging per house!
    const housePhase = bldgHashA.mul(13.7).add(bldgHashC.mul(7.3));

    if (!isSpalling && !isBrick) {
      // AGED HAND-FLOATED ATTIC LIMEWASH STUCCO (`01`, `02`, `03` — AgX-calibrated so wear reads unmistakably at 960px!):
      // 1) Per-house varied hand-troweled limewash clouds & broad trowel-undulation normals
      // 2) AgX-calibrated earth splash & rising-damp band (~20-25% sRGB drop at 0..0.40m fading by 0.80m,
      //    applied BOTH at ground base AND right above the 0.84m stone orthostate cap on 01/02!)
      // 3) Organic non-periodic rainwater drip streaks under front (2.02m) & side (2.34m) window sills, pergola beams & eaves
      // 4) Corner & wall-edge warm clay under-plaster wear (visible even on flat-shaded BoxGeometry house corners!)
      // Let grazing sun reveal trowel marks in the plaster.
      const triLime = sampleAntiTilePlanarPbr(limePbr, wp, nW, 0.38, 0.58, { rotate: true, patchScale: 0.96 });
      const wallTanW = normalize(vec3(nW.z, float(0.0), nW.x.negate()).add(vec3(1e-5, 0.0, 0.0)));
      const wallHoriz = dot(wp, wallTanW);

      const limeLum = dot(triLime.diff, vec3(0.299, 0.587, 0.114));
      const softGrain = clamp(limeLum.div(float(0.268)), 0.63, 1.33);

      // Broad anisotropic 2–4.5m horizontal hand-troweled limewash passes (readable in BOTH shadow & direct sun, ZERO ~15-30cm sponge spotting!)
      const patchA = smoothstep(0.16, 0.84, nMacro);
      const coatWarp = fastWave3D(vec3(wallHoriz.mul(0.18).add(nMacro.mul(0.75)).add(housePhase), wp.y.mul(0.46), wp.z.mul(0.18))).mul(0.72).add(patchA.mul(0.28));
      const coatFine = fastWave3D(vec3(wallHoriz.mul(0.26).add(2.7).add(housePhase), wp.y.mul(0.68).sub(patchA.mul(0.4)), wp.z.mul(0.26)));
      const renewCoat = smoothstep(0.40, 0.80, coatWarp.mul(0.76).add(coatFine.mul(0.24)));
      const agedCoat = smoothstep(0.38, 0.80, float(1.0).sub(coatWarp).mul(0.72).add(coatFine.mul(0.28)));
      const mottle13m = patchA.mul(0.56).add(coatWarp.mul(0.34)).add(coatFine.mul(0.10));

      col = baseCol.mul(vec3(0.86, 0.83, 0.78)).mul(limewashShift).mul(mix(float(1.0), softGrain, float(0.89)));
      col = mix(col.mul(vec3(0.86, 0.83, 0.78)), col.mul(vec3(1.08, 1.05, 1.00)), mottle13m);
      col = mix(col, col.mul(vec3(1.06, 1.04, 1.01)), renewCoat.mul(0.44));
      col = mix(col, col.mul(vec3(0.87, 0.82, 0.75)), agedCoat.mul(0.53).mul(houseWearScale));

      // R42 `[01/02]` Metric UV-Jacobian top/bottom wall-edge distances (`pDistTop` / `pDistBot`):
      // Works on EVERY exterior plaster wall regardless of box centering or wall height (fixes missed eaves on `01` Choragos
      // House & `02` Nikias right wall!), delivering authentic sparse rain-drip streaks & warm dusty base-splash patina!
      const pUv = uv();
      const pDpDx = dFdx(wp);
      const pDpDy = dFdy(wp);
      const pDuDx = dFdx(pUv.x);
      const pDuDy = dFdy(pUv.x);
      const pDvDx = dFdx(pUv.y);
      const pDvDy = dFdy(pUv.y);
      const pDet = pDuDx.mul(pDvDy).sub(pDuDy.mul(pDvDx));
      const pAbsDet = abs(pDet);
      const pSafeDet = select(pDet.greaterThanEqual(0.0), max(pAbsDet, float(1e-7)), min(pDet, float(-1e-7)));
      const pDpDv = pDpDy.mul(pDuDx).sub(pDpDx.mul(pDuDy)).div(pSafeDet);
      const pLenV = pDpDv.length();
      const pTanVy = pDpDv.y.div(max(pLenV, float(1e-4)));
      const pVValid = step(float(-0.002), pUv.y).mul(step(pUv.y, float(1.002)))
        .mul(smoothstep(float(1e-6), float(1.2e-5), pAbsDet))
        .mul(smoothstep(float(0.55), float(0.85), abs(pTanVy)))
        .mul(smoothstep(float(0.80), float(1.40), pLenV))
        .mul(float(1.0).sub(smoothstep(float(14.0), float(22.0), pLenV)))
        .mul(vertMask);
      const pVClamped = clamp(pUv.y, 0.0, 1.0);
      const pBotFrac = select(pTanVy.greaterThan(0.0), pVClamped, float(1.0).sub(pVClamped));
      const pDistBot = pBotFrac.mul(pLenV);
      const pDistTop = float(1.0).sub(pBotFrac).mul(pLenV);

      // Broad organic limewash aging (removed `abs(plasterCrackN) < 0.048` zero-level isoline loops -> KILLS P1-5 dark wavy contour squiggles on S06 shaded front wall!)

      // Weathered eave overhang rain-shade band along upper exterior walls (works at BOTH metric `pDistTop` & local Y!)
      const eaveWave = fastWave3D(vec3(wallHoriz.mul(0.72).add(housePhase), float(1.3), wp.z.mul(0.72))).sub(0.5).mul(0.38);
      const eaveBandLocal = smoothstep(float(3.05).add(eaveWave), float(4.20), positionLocal.y);
      const eaveBandMetric = float(1.0).sub(smoothstep(float(0.18), float(0.92).add(eaveWave.mul(0.65)), pDistTop)).mul(pVValid);
      const eaveBand = max(eaveBandLocal, eaveBandMetric).mul(vertMask);
      col = mix(col, col.mul(vec3(0.66, 0.61, 0.54)), clamp(eaveBand.mul(float(0.52).add(agedCoat.mul(0.42))).mul(0.72).mul(houseWearScale), 0.0, 0.76));

      col = mix(col, dustCol, upMask.mul(smoothstep(0.30, 0.78, nMid)).mul(0.24));

      // SUBTLE ORGANIC RAINWATER DRIP-STREAKS strictly beneath eaves (`pDistTop < 0.35..1.10m`) & window sills (ZERO curtain stripes!):
      const sillZoneX = smoothstep(float(2.45), float(2.75), abs(positionLocal.x))
        .mul(float(1.0).sub(smoothstep(float(3.92), float(4.22), abs(positionLocal.x))));
      const isFrontFace = smoothstep(float(4.10), float(4.60), abs(positionLocal.z));
      const sillHorizGate = mix(float(0.45), sillZoneX, isFrontFace);

      const sWarp = wallHoriz.add(housePhase.mul(0.53)).add(nMacro.sub(0.5).mul(0.36));
      const sCell = floor(sWarp.div(0.66));
      const sFrac = fract(sWarp.div(0.66));
      const sCenter = float(0.18).add(hash21(sCell, float(17.3)).mul(0.64));
      const sHas = step(float(0.40), hash21(sCell, float(43.7)));
      const sWidth = float(0.065).add(hash21(sCell, float(71.1)).mul(0.10));
      const sJitter = fastWave3D(vec3(wallHoriz.mul(2.4), wp.y.mul(2.1), wp.z.mul(2.4))).sub(0.5).mul(0.045);
      const sProfile = float(1.0).sub(smoothstep(sWidth.mul(0.18), sWidth, abs(sFrac.sub(sCenter).add(sJitter))));
      const sLen = float(0.42).add(hash21(sCell, float(61.9)).mul(0.52)); // Tapered <= 0.94m below sill!
      const sillTail = smoothstep(float(1.96).sub(sLen), float(1.86), positionLocal.y)
        .mul(float(1.0).sub(smoothstep(float(1.98), float(2.08), positionLocal.y)));
      const sillStreak = sProfile.mul(sHas).mul(sillTail).mul(sillHorizGate);

      // Organic tapered eave rain-drip stains descending `0.42..1.12m` from the real top edge (`pDistTop`) of EVERY exterior wall!
      const eWarp = wallHoriz.add(housePhase.mul(0.81)).add(nMid.sub(0.5).mul(0.52));
      const eCell = floor(eWarp.div(1.42));
      const eFrac = fract(eWarp.div(1.42));
      const eCenter = float(0.18).add(hash21(eCell, float(91.3)).mul(0.64));
      const eHas = step(float(0.42), hash21(eCell, float(29.9))); // Sparse ~58% organic clusters, never periodic curtains!
      const eWidth = float(0.048).add(hash21(eCell, float(53.1)).mul(0.075));
      const eProfile = float(1.0).sub(smoothstep(eWidth.mul(0.18), eWidth, abs(eFrac.sub(eCenter).sub(sJitter))));
      const eLen = float(0.42).add(hash21(eCell, float(83.7)).mul(0.70)); // Tapered 0.42..1.12m below roof eave!
      const eaveTailMetric = float(1.0).sub(smoothstep(float(0.08), eLen, pDistTop)).mul(pVValid);
      const eaveTailLocal = smoothstep(float(4.26).sub(eLen.mul(0.72)), float(4.12), positionLocal.y);
      const eaveStreak = eProfile.mul(eHas).mul(max(eaveTailMetric, eaveTailLocal)).mul(0.84);

      const rainTail = clamp(max(sillStreak, eaveStreak).mul(vertMask).mul(fMid).mul(houseWearScale), 0.0, 1.0);
      col = mix(col, col.mul(vec3(0.52, 0.47, 0.40)), rainTail.mul(0.78));

      // AGX-CALIBRATED NON-PERIODIC DUSTY EARTH-SPLASH & RISING-DAMP PATINA (`0..0.68m` above ground & orthostate plinth caps!):
      // Uses metric `pDistBot` so EVERY wall box (`01` Choragos House, `02` Nikias facade, side lanes) gets grounded splash patina!
      const dampNoiseA = fastWave3D(vec3(wallHoriz.mul(0.58).add(housePhase), float(0.7), wp.z.mul(0.58)));
      const dampNoiseB = fastWave3D(vec3(wallHoriz.mul(1.75).add(4.1).add(housePhase), wp.y.mul(2.4), wp.z.mul(1.75)));
      const dampHeightBias = bldgHashC.sub(0.5).mul(0.16);
      const dampWave = dampNoiseA.sub(0.5).mul(0.24).add(dampNoiseB.sub(0.5).mul(0.10)).add(dampHeightBias);
      const dampMetricBot = float(1.0).sub(smoothstep(float(0.22).add(dampWave.mul(0.40)), float(0.74).add(dampWave), pDistBot)).mul(pVValid);
      const yFromGround = max(positionLocal.y, float(0.0));
      const dampAtGround = float(1.0).sub(smoothstep(float(0.36).add(dampWave.mul(0.45)), float(0.86).add(dampWave), yFromGround))
        .mul(step(float(-0.15), positionLocal.y));
      const yAbovePlinth = positionLocal.y.sub(float(0.82));
      const dampAbovePlinth = float(1.0).sub(smoothstep(float(0.38).add(dampWave.mul(0.45)), float(0.90).add(dampWave), max(yAbovePlinth, float(0.0))))
        .mul(smoothstep(float(0.74), float(0.84), positionLocal.y));
      const risingDamp = clamp(max(max(dampAtGround, dampAbovePlinth), dampMetricBot), 0.0, 1.0).mul(vertMask);
      // Warm dusty Attic road-splash speckles + capillary damp darkening across lower `0..0.68m`!
      const splashSpeck = smoothstep(float(0.22), float(0.74), dampNoiseB.mul(0.58).add(coatFine.mul(0.42)));
      const earthSplashMask = risingDamp.mul(splashSpeck);
      col = mix(col, col.mul(vec3(0.48, 0.43, 0.35)), clamp(risingDamp.mul(float(0.68).add(dampNoiseA.mul(0.32))).mul(0.88).mul(houseWearScale), 0.0, 0.90));
      col = mix(col, mix(col.mul(vec3(0.46, 0.40, 0.31)), color(0x886e4e), float(0.44)), clamp(earthSplashMask.mul(0.74).mul(houseWearScale), 0.0, 0.80));

      // CORNER & EDGE WEAR SHOWING DARKER WARM CLAY UNDER-PLASTER (works on BOTH curved jambs AND flat-shaded BoxGeometry house corners!)
      const cornerCurv = smoothstep(float(0.12), float(0.48), dFdx(nW).length().add(dFdy(nW).length()));
      // Detect vertical outer box corners of hero houses (`interior_streamer.js` hw ~4.9..5.7m, hd ~4.5..5.3m)
      const nearCornerX = smoothstep(float(4.45), float(5.55), abs(positionLocal.x));
      const nearCornerZ = smoothstep(float(4.15), float(5.20), abs(positionLocal.z));
      const boxCornerProx = nearCornerX.mul(nearCornerZ);
      const cornerWear = clamp(max(max(edge.mul(0.85), cornerCurv), boxCornerProx.mul(0.88)), 0.0, 1.0)
        .mul(vertMask)
        .mul(smoothstep(float(0.16), float(0.72), nMid.mul(0.55).add(coatFine.mul(0.45))))
        .mul(fMid);
      const underPlasterCol = mix(col.mul(vec3(0.76, 0.71, 0.64)), color(0x9a846a), float(0.28));
      col = mix(col, underPlasterCol, clamp(cornerWear.mul(0.34).mul(houseWearScale), 0.0, 0.36));

      // Silky hand-floated sand-plaster micro-grain with raking-sun normal damping (eliminates grazing-sun bumpy spotting on S06 left wall!)
      const brushStroke = fastWave3D(vec3(wallHoriz.mul(0.95).add(housePhase), wp.y.mul(2.8), wp.z.mul(0.95)));
      const trowelWaveX = fastWave3D(vec3(wallHoriz.mul(0.22).add(nMacro.mul(0.5)).add(housePhase), wp.y.mul(0.52), wp.z.mul(0.22))).sub(0.5);
      const trowelWaveY = fastWave3D(vec3(wallHoriz.mul(0.28).add(5.3).add(housePhase), wp.y.mul(0.62).add(2.1), wp.z.mul(0.28))).sub(0.5);
      const plasterGritA = fastWave3D(wp.mul(22.0).add(vec3(housePhase, float(1.7), housePhase.mul(0.6))));
      const plasterGritB = fastWave3D(wp.mul(36.0).add(vec3(3.7, 1.9, 5.1)));
      const plasterGrit = plasterGritA.mul(0.58).add(plasterGritB.mul(0.42));
      const gritNormalW = wallTanW.mul(plasterGritA.sub(0.5).mul(0.032))
        .add(vec3(float(0.0), plasterGritB.sub(0.5).mul(0.026), float(0.0)))
        .mul(vertMask).mul(fClose);
      const trowelNormalW = wallTanW.mul(trowelWaveX.mul(0.018)).add(vec3(float(0.0), trowelWaveY.mul(0.014), float(0.0))).mul(vertMask);
      col = col.mul(float(0.95).add(brushStroke.mul(0.10))).mul(mix(float(1.0), float(0.97).add(plasterGrit.mul(0.06)), fClose));

      const pbrRough = triLime.rough;
      const pbrAo = triLime.ao;
      col = col.mul(mix(float(0.88), float(1.04), pbrAo));
      col = col.mul(float(1.0).sub(cav.mul(0.34)));

      roughNode = clamp(
        mix(uBaseRough, pbrRough.mul(0.36).add(0.56), float(0.68))
          .sub(mottle13m.mul(0.08))
          .add(brushStroke.sub(0.5).mul(0.10))
          .add(plasterGrit.sub(0.5).mul(0.06).mul(fClose))
          .add(risingDamp.mul(0.12))
          .add(rainTail.mul(0.10))
          .add(cornerWear.mul(0.08)),
        0.70,
        0.98
      );
      aoFactor = clamp(aoFactor.mul(mix(float(0.78), float(1.0), pbrAo)), 0.36, 1.0);
      sssStrength = float(0.03).mul(fHi);

      // Damp plaster normal perturbation gently at extreme raking sunlight (`dot(nW, sunDir) < 0.25`) so hand-troweled limewash never looks bumpy!
      const plasterSunCalm = mix(float(0.32), float(1.0), smoothstep(float(0.06), float(0.36), abs(dot(nW, sunDir))));
      normalDeltaW = triLime.normalDelta.add(trowelNormalW).mul(fMid).add(gritNormalW).mul(plasterSunCalm);
    } else {
      // EXPLICIT SPALLING PLASTER / PLASTER-OVER-BRICK VARIANTS (100% C1-continuous organic peel edges — ZERO Voronoi polygons!)
      const underPbr = isBrick ? getNodePbrSet('damaged_plaster') : getNodePbrSet('plastered_stone_wall');
      const triLime = sampleStochasticTriplanarPbr(limePbr, wp, nW, 0.52, v.bump * 0.95, 0.20);
      const triUnder = sampleStochasticTriplanarPbr(underPbr, wp.add(vec3(7.1, 2.3, 13.7)), nW, isBrick ? 0.42 : 0.34, v.bump * 1.15, 0.14);

      // Organic continuous multi-frequency peel field (ZERO discontinuous vorSpall.cellId!)
      const peelJitter = fastWave3D(wp.mul(1.85)).mul(0.22).add(fastWave3D(wp.mul(4.6)).mul(0.10));
      const spallField = nMacro.mul(0.44).add(nMid.mul(0.26)).add(peelJitter).add(cav.mul(0.32)).add(localBaseDamp.mul(0.36));
      const dmgMask = smoothstep(0.46, 0.68, spallField);
      const spallLip = dmgMask.mul(float(1.0).sub(dmgMask)).mul(4.0);

      const limeLum = dot(triLime.diff, vec3(0.299, 0.587, 0.114));
      const limeGrain = pow(clamp(limeLum.div(float(0.268)), 0.72, 1.32), float(1.40));
      const meanU = isBrick ? vec3(0.3021, 0.2332, 0.1773) : vec3(0.060, 0.055, 0.041);
      const normU = pow(clamp(triUnder.diff.div(meanU), 0.26, 1.85), vec3(1.22));
      const exposedTint = (isBrick ? color(0xb47d5b) : color(0x8a7862)).mul(normU);

      const plasteredCol = baseCol.mul(limewashShift).mul(mix(float(1.0), limeGrain, float(0.75)));
      col = mix(plasteredCol, exposedTint, dmgMask.mul(0.86));
      col = col.mul(float(1.0).sub(spallLip.mul(0.22)));
      col = mix(col, ochreTint, smoothstep(0.42, 0.80, nMacro.mul(0.6).add(nMid.mul(0.4))).mul(v.ochre * 0.55));
      col = mix(col, dustCol, upMask.mul(smoothstep(0.35, 0.78, nMid)).mul(0.22));

      const dampBase = clamp(localBaseDamp.mul(0.70).add(cav.mul(0.30)), 0.0, 1.0)
        .mul(smoothstep(0.24, 0.78, nMid.mul(0.55).add(nMacro.mul(0.45))));
      col = mix(col, col.mul(vec3(0.62, 0.56, 0.48)), dampBase.mul(0.48));

      const pbrRough = mix(triLime.rough, triUnder.rough, dmgMask);
      const pbrAo = mix(triLime.ao, triUnder.ao, dmgMask);
      col = col.mul(mix(float(0.54), float(1.05), pbrAo));
      col = col.mul(float(1.0).sub(cav.mul(0.50)));

      roughNode = clamp(mix(uBaseRough, pbrRough, float(0.78)).sub(dampBase.mul(0.14)).add(cav.mul(0.12)), 0.52, 0.98);
      aoFactor = clamp(aoFactor.mul(mix(float(0.44), float(1.0), pbrAo)), 0.24, 1.0);
      sssStrength = float(0.10).mul(fHi).mul(float(1.0).sub(dmgMask.mul(0.75)));
      normalDeltaW = mix(triLime.normalDelta, triUnder.normalDelta, dmgMask).mul(fMid);
    }
  }

  // =========================================================================
  // MODE 4B: AGED KILN-FIRED ATTIC TERRACOTTA FLOOR PAVERS (`terracotta_floor_tiles` — LEAN 3 FETCHES!)
  // Desaturated earthy clay palette (-25% salmon), organic variable-width mortar joints (breaks laser grid!),
  // strong per-tile tilt/bevel normals, dusty corner/wall drifts, and dark grime under tables!
  // =========================================================================
  else if (v.mode === 'terracottaFloor') {
    const tilePbr = getNodePbrSet('terracotta_floor_tiles'); // 2K exact 9x9 grid, ONLY 3 texture fetches!

    const roomCellX = floor(wp.x.div(13.5));
    const roomCellZ = floor(wp.z.div(13.5));
    const roomH1 = hash21(roomCellX, roomCellZ);
    const roomH2 = hash21(roomCellX.add(17.3), roomCellZ.add(29.1));
    const roomScale = float(0.34).add(roomH1.mul(0.07));
    const uvSwap = roomH2.greaterThan(0.5);
    const rawXZ = select(uvSwap, vec2(wp.z, wp.x.negate()), vec2(wp.x, wp.z));
    // True ±1.5–2cm per-row & per-column hand-laid offset jitter so NO laser-straight joint line crosses the room!
    const rawGrid = rawXZ.mul(roomScale).add(vec2(roomH1.mul(0.37), roomH2.mul(0.61))).mul(float(9.0));
    const rowIdx = floor(rawGrid.y);
    const colIdx = floor(rawGrid.x);
    const rowJitterX = hash21(rowIdx, float(7.13)).sub(0.5).mul(0.24);
    const colJitterY = hash21(colIdx, float(13.71)).sub(0.5).mul(0.18);
    const handWave = vec2(
      fastWave3D(wp.mul(1.15)).sub(0.5).mul(0.11),
      fastWave3D(wp.mul(1.15).add(vec3(9.1, 0.0, 4.7))).sub(0.5).mul(0.11)
    );
    const tileGrid = rawGrid.add(vec2(rowJitterX, colJitterY)).add(handWave);
    const tileUV = tileGrid.div(float(9.0));

    const tileDiff = texture(tilePbr.map, tileUV).rgb;
    const tileArm = texture(tilePbr.armMap, tileUV).rgb;
    const tileTn = texture(tilePbr.normalMap, tileUV).xy.mul(2.0).sub(1.0);
    const isHoriz = smoothstep(0.45, 0.78, abs(nW.y));

    const pbrRough = tileArm.g;
    const pbrAo = tileArm.r;

    const tileCell = floor(tileGrid);
    const tileFrac = fract(tileGrid);
    const hTileA = hash21(tileCell.x, tileCell.y);
    const hTileB = hash21(tileCell.x.add(31.7), tileCell.y.add(57.3));
    const hTileC = hash21(tileCell.x.add(83.1), tileCell.y.add(19.7));
    const hTileD = hash21(tileCell.x.add(11.3), tileCell.y.add(97.1));

    // Pure luminance micro-texture (kills raw texture's intense orange chroma!)
    const tileLum = dot(tileDiff, vec3(0.299, 0.587, 0.114));
    const pbrMod = vec3(pow(clamp(tileLum.div(float(0.0360)), 0.42, 1.58), float(0.86)));

    // Desaturated earthy weathered Attic clay-terracotta palette (-25% saturation vs R4 salmon-orange!)
    const clayPaleBuff = color(0xb29a82);    // Sun-dusted pale ochre-buff paver
    const clayDusty = color(0xa2836d);       // Muted dusty weathered clay
    const clayEarth = color(0x916c57);       // Earthy Attic kiln terracotta
    const clayBurnt = color(0x7c5845);       // Over-fired muted burnt umber-clay
    const claySmoked = color(0x634839);      // Smoked kiln-edge dark clay

    let kilnTone = mix(claySmoked, clayBurnt, smoothstep(0.04, 0.30, hTileA));
    kilnTone = mix(kilnTone, clayEarth, smoothstep(0.26, 0.56, hTileA));
    kilnTone = mix(kilnTone, clayDusty, smoothstep(0.52, 0.80, hTileA).mul(0.88));
    kilnTone = mix(kilnTone, clayPaleBuff, smoothstep(0.74, 0.98, hTileA).mul(0.92));
    const tileValVar = float(0.80).add(hTileB.mul(0.38));
    col = kilnTone.mul(tileValVar).mul(pbrMod);

    const intraBlush = smoothstep(0.25, 0.80, tileFrac.x.mul(hTileC).add(tileFrac.y.mul(float(1.0).sub(hTileC))));
    col = mix(col, col.mul(vec3(1.06, 1.03, 0.98)), intraBlush.mul(0.20));

    // Independent per-tile border offsets (±1.5cm) + variable-width wavy mortar grout (breaks ruler-straight joints!)
    const edgeL = tileFrac.x.sub(hTileA.mul(0.045));
    const edgeR = float(1.0).sub(tileFrac.x).sub(hTileB.mul(0.045));
    const edgeB = tileFrac.y.sub(hTileC.mul(0.045));
    const edgeT = float(1.0).sub(tileFrac.y).sub(hTileD.mul(0.045));
    const edgeX = min(edgeL, edgeR);
    const edgeY = min(edgeB, edgeT);
    const edgeDist = min(edgeX, edgeY);
    const cornerVec = min(tileFrac, float(1.0).sub(tileFrac));
    const cornerDist = sqrt(cornerVec.x.mul(cornerVec.x).add(cornerVec.y.mul(cornerVec.y)));
    const groutJitter = fastWave3D(wp.mul(8.2)).mul(0.025);
    const groutW = float(0.028).add(hTileC.mul(0.036)).add(groutJitter);
    const groutAnalytical = float(1.0).sub(smoothstep(groutW.mul(0.45), groutW.add(0.026), edgeDist)).mul(isHoriz);
    const aoGrout = float(1.0).sub(smoothstep(float(0.36), float(0.72), pbrAo));
    const groutMask = clamp(max(groutAnalytical.mul(0.92), aoGrout.mul(0.68)), 0.0, 1.0);

    const chipCorner = float(1.0).sub(smoothstep(float(0.06), float(0.165), cornerDist.add(groutJitter.mul(2.2))))
      .mul(smoothstep(float(0.66), float(0.72), hTileC))
      .mul(isHoriz);
    const crackDiag = abs(tileFrac.x.sub(tileFrac.y.mul(0.78).add(hTileA.mul(0.35))).add(fastWave3D(wp.mul(6.2)).sub(0.5).mul(0.14)));
    const crackMask = float(1.0).sub(smoothstep(float(0.008), float(0.024), crackDiag))
      .mul(smoothstep(float(0.78), float(0.84), hTileB))
      .mul(isHoriz)
      .mul(fHi);

    const sandyGroutCol = mix(color(0x5b5145), color(0x887c6b), smoothstep(0.25, 0.78, nMid.mul(0.6).add(hTileC.mul(0.4))));
    col = mix(col, sandyGroutCol, groutMask.mul(0.90));
    col = mix(col, color(0x7d705e), chipCorner.mul(0.76));
    col = mix(col, color(0x3a3028), crackMask.mul(0.68));

    // Visible pale dust drifts in corners & along walls + dark grime pools along edges & under furniture!
    const roomRad = vec2(positionLocal.x, positionLocal.z).length();
    const cornerZone = smoothstep(float(2.0), float(4.6), roomRad.add(nMid.sub(0.5).mul(1.3)));
    const dustDriftMask = cornerZone.mul(smoothstep(0.32, 0.78, nMacro.mul(0.55).add(nMid.mul(0.45))));
    const trafficWave = fastWave3D(wp.mul(0.48).add(vec3(3.1, 0.0, 7.7)));
    const footTraffic = smoothstep(0.34, 0.80, nMacro.mul(0.48).add(trafficWave.mul(0.32)).add(nMid.mul(0.20)))
      .mul(float(1.0).sub(cornerZone.mul(0.65)));
    const paleDustCol = mix(color(0xb7ab97), color(0xa59782), nMid);
    // Pale clay/flour/ash dust settles into corner drifts, wall skirts & worn grout
    col = mix(col, paleDustCol, clamp(dustDriftMask.mul(0.48).add(footTraffic.mul(float(0.18).add(groutMask.mul(0.36)))), 0.0, 0.65));
    // Dark damp/sooty grime along outer walls, corners & shadowed spots (under tables/workbenches!)
    const grimeMask = clamp(
      cornerZone.mul(0.62).add(smoothstep(0.48, 0.84, float(1.0).sub(nMacro).mul(0.62).add(nMid.mul(0.38))).mul(0.40)),
      0.0,
      0.84
    );
    col = mix(col, col.mul(vec3(0.54, 0.50, 0.45)), grimeMask.mul(0.60));
    col = col.mul(mix(float(0.56), float(1.06), pbrAo));

    const crownWear = smoothstep(0.46, 0.86, pbrAo)
      .mul(float(1.0).sub(groutMask))
      .mul(float(1.0).sub(chipCorner))
      .mul(float(0.45).add(hTileB.mul(0.55)));
    roughNode = clamp(
      mix(float(0.78), pbrRough.mul(0.46).add(0.46), float(0.65))
        .sub(crownWear.mul(0.24))
        .add(footTraffic.mul(0.16))
        .add(dustDriftMask.mul(0.22))
        .add(groutMask.mul(0.28))
        .add(chipCorner.mul(0.20))
        .add(hTileC.sub(0.5).mul(0.14)),
      0.52,
      0.98
    );
    grazingStrength = crownWear.mul(float(1.0).sub(footTraffic.mul(0.65))).mul(0.24).mul(isHoriz).mul(fHi);
    aoFactor = clamp(
      aoFactor.mul(mix(float(0.34), float(1.0), pbrAo))
        .mul(float(1.0).sub(groutMask.mul(0.38)))
        .mul(float(1.0).sub(grimeMask.mul(0.30))),
      0.18,
      1.0
    );
    // Pronounced per-tile tilt + beveled tile-lip normal so raking light reads uneven hand-laid pavers!
    const tileTilt = vec3(hTileA.sub(0.5).mul(0.22), float(0.0), hTileC.sub(0.5).mul(0.22)).mul(isHoriz);
    const bevelX = select(tileFrac.x.lessThan(0.5), float(-1.0), float(1.0))
      .mul(float(1.0).sub(smoothstep(groutW, groutW.add(0.08), edgeX)));
    const bevelY = select(tileFrac.y.lessThan(0.5), float(-1.0), float(1.0))
      .mul(float(1.0).sub(smoothstep(groutW, groutW.add(0.08), edgeY)));
    const tileLip = vec3(bevelX, float(0.0), bevelY).mul(0.26).mul(isHoriz);
    const tileRotTn = select(uvSwap, vec2(tileTn.y.negate(), tileTn.x), tileTn);
    normalDeltaW = vec3(tileRotTn.x, float(0.0), tileRotTn.y).mul(v.bump * 0.95).add(tileTilt).add(tileLip).mul(fMid);
  }

  // =========================================================================
  // MODE 5: LEAN 6-FETCH DRESSED & MOSSY ASHLAR STONE WALL (zero Voronoi loop, 4x faster!)
  // =========================================================================
  else if (v.mode === 'ashlar' || v.mode === 'mossyAshlar') {
    const isMossyWall = v.mode === 'mossyAshlar';
    const wallA = getNodePbrSet('old_stone_wall_02');
    const wallB = isMossyWall ? getNodePbrSet('mossy_stone_wall') : getNodePbrSet('rustic_stone_wall_02');

    const triA = sampleAntiTilePlanarPbr(wallA, wp, nW, 0.34, v.bump * 0.92, { rotate: false, patchScale: 0.92 });
    const triB = sampleAntiTilePlanarPbr(wallB, wp.add(vec3(9.4, 3.1, 17.2)), nW, isMossyWall ? 0.36 : 0.32, v.bump * 0.96, { rotate: false, patchScale: 0.90 });
    const ashlarMasonry = effCoursing > 0
      ? buildMasonryInfo(wp, nW, archCoord, auxW, effCoursing, v.seamW, fMid, uvGridCourses)
      : { seam: float(0.0), blockId: float(0.5), cH: float(0.58), isVert: vertMask };
    const blendB = isMossyWall
      ? clamp(
          smoothstep(0.28, 0.72, nMid.mul(0.50).add(nMacro.mul(0.50)))
            .mul(float(0.42).add(northShade.mul(0.38)).add(localBaseDamp.mul(0.45)).add(cavEff.mul(0.35))),
          0.0,
          0.88
        )
      : smoothstep(0.34, 0.72, nMacro).mul(0.55);

    const normA = pow(clamp(triA.diff.div(vec3(0.249, 0.194, 0.126)), 0.24, 1.85), vec3(1.24));
    const meanB = isMossyWall ? vec3(0.090, 0.068, 0.039) : vec3(0.251, 0.180, 0.111);
    const normB = pow(clamp(triB.diff.div(meanB), 0.22, 1.92), vec3(1.24));
    const wallDetail = mix(normA, normB, blendB);
    const pbrRough = mix(triA.rough, triB.rough, blendB);
    const pbrAo = mix(triA.ao, triB.ao, blendB);

    const ashlarHueShift = mix(vec3(0.97, 0.99, 1.01), vec3(1.03, 0.99, 0.96), nMid.mul(0.45).add(ashlarMasonry.blockId.mul(0.55)));
    const ashlarBlockVal = float(0.92).add(ashlarMasonry.blockId.mul(0.15));
    col = baseCol.mul(ashlarHueShift).mul(ashlarBlockVal).mul(wallDetail).mul(float(0.90).add(nMacro.mul(0.18)));
    col = mix(col, ochreTint.mul(0.90), smoothstep(0.40, 0.78, nMid).mul(v.ochre * 0.55));
    col = col.mul(mix(float(0.58), float(1.06), pbrAo));

    const ledgeCrust = upMask.mul(smoothstep(0.34, 0.76, nMid));
    col = mix(col, mix(dustCol, sageLichenCol, smoothstep(0.45, 0.85, nMacro).mul(0.60)), ledgeCrust.mul(0.28));

    const rainNoise = fastWave3D(vec3(wp.x.mul(3.2), wp.y.mul(0.15), wp.z.mul(3.2)));
    const rainMask = smoothstep(0.58, 0.86, rainNoise).mul(vertMask).mul(v.weather).mul(fMid);
    col = mix(col, col.mul(vec3(0.68, 0.64, 0.58)), clamp(rainMask.mul(0.36), 0.0, 0.30));

    const dampBase = clamp(localBaseDamp.mul(0.72).add(cavEff.mul(0.28)), 0.0, 1.0);
    col = mix(col, col.mul(vec3(0.68, 0.63, 0.56)), dampBase.mul(0.42));
    const creviceMoss = clamp(
      northShade.mul(float(0.42).add(cavEff.mul(0.55)).add(localBaseDamp.mul(0.48)))
        .mul(smoothstep(0.42, 0.80, nMid)),
      0.0,
      isMossyWall ? 0.44 : 0.24
    );
    col = mix(col, mix(shadeMossCol, sageLichenCol.mul(0.78), nMid.mul(0.45)), creviceMoss);
    col = col.mul(float(1.0).sub(cavEff.mul(0.46)));

    const mortarMask = float(1.0).sub(smoothstep(float(0.32), float(0.72), pbrAo));
    const stoneCrown = smoothstep(0.58, 0.90, pbrAo).mul(float(1.0).sub(creviceMoss));
    roughNode = clamp(
      mix(uBaseRough, pbrRough, float(0.82))
        .sub(stoneCrown.mul(0.24))
        .sub(dampBase.mul(0.14))
        .add(mortarMask.mul(0.24))
        .add(cavEff.mul(0.14)),
      0.38,
      0.98
    );
    grazingStrength = stoneCrown.mul(0.18).mul(fHi);
    const ashlarGritA = fastWave3D(wp.mul(22.0));
    const ashlarGritB = fastWave3D(wp.mul(46.0).add(vec3(4.3, 7.1, 2.9)));
    const ashlarGrit = ashlarGritA.mul(0.56).add(ashlarGritB.mul(0.44));
    col = col.mul(mix(float(1.0), float(0.93).add(ashlarGrit.mul(0.14)), fClose));
    const ashlarGritNorm = vec3(
      ashlarGritA.sub(0.5),
      ashlarGritB.sub(0.5),
      ashlarGritA.sub(ashlarGritB).mul(0.72)
    ).mul(0.34).mul(fClose);
    aoFactor = clamp(aoFactor.mul(mix(float(0.32), float(1.0), pbrAo)), 0.24, 1.0);
    normalDeltaW = mix(triA.normalDelta, triB.normalDelta, blendB).mul(fMid).add(ashlarGritNorm);
  }

  // =========================================================================
  // MODE 6: DRESSED CLASSICAL GREEK LIMESTONE COURTYARD FLAGSTONES (`03` courtyard — irregular slabs, thin grime joints!)
  // Breaks any uniform slab grid via variable-width courses, per-row slab lengths, random slab merges/dutchmen,
  // per-slab UV offset & scale hash, ±8% per-slab tone variation & thin packed-earth grime joints (NOT black bars!)
  // =========================================================================
  else if (v.mode === 'flagstone') {
    const paveA = getNodePbrSet('cobblestone_floor_03'); // 3 bindings
    const jointDirtPbr = getNodePbrSet('stony_dirt_path'); // +3 bindings = 6 <= 10!
    const isHoriz = smoothstep(0.45, 0.78, abs(nW.y));

    // Near-field (<= 25m) parallax shift for recessed flagstone joints (gives true recessed stone depth at 1:1!)
    const pomFadeF = float(1.0).sub(smoothstep(float(11.0), float(25.0), dist)).mul(isHoriz);
    const vHorizF = vec2(viewDir.x, viewDir.z).div(max(abs(viewDir.y), float(0.36)));

    // Irregular course widths (~0.50..0.86m) + per-row varying slab lengths (0.68..1.30m) + random merges & dutchmen!
    const rowCoord = wp.z.div(0.68).add(sin(wp.z.mul(0.85)).mul(0.24)).add(cos(wp.z.mul(1.95)).mul(0.06));
    const slabRowI = floor(rowCoord);
    const slabRowFrac = fract(rowCoord);
    const rowLen = float(0.68).add(hash21(slabRowI, float(3.7)).mul(0.62));
    const slabStagger = hash21(slabRowI, float(13.7)).mul(rowLen);
    const slabColF = wp.x.add(slabStagger).div(rowLen);
    const slabColI = floor(slabColF);
    const slabColFrac = fract(slabColF);

    // Deterministic random slab merge (~24% merge with right neighbor into extra-long slab) & short dutchman insert (~18%)
    const mergeHashL = hash21(slabRowI.add(7.1), slabColI);
    const mergeHashR = hash21(slabRowI.add(7.1), slabColI.sub(1.0));
    const dropRightSeam = step(float(0.76), mergeHashL);
    const dropLeftSeam = step(float(0.76), mergeHashR);
    const mergedColId = select(dropLeftSeam.greaterThan(0.5), slabColI.sub(1.0), slabColI);
    const dutchSplit = step(float(0.82), hash21(slabRowI.add(53.3), mergedColId)).mul(float(1.0).sub(dropRightSeam)).mul(float(1.0).sub(dropLeftSeam));
    const dutchPos = float(0.36).add(hash21(slabRowI.add(71.9), mergedColId).mul(0.28));
    const subId = dutchSplit.mul(step(dutchPos, slabColFrac));

    const slabH1 = hash21(slabRowI, mergedColId.add(subId.mul(13.1)));
    const slabH2 = hash21(slabRowI.add(31.7), mergedColId.add(subId.mul(29.3)).add(17.3));
    const slabH3 = hash21(slabRowI.add(61.1), mergedColId.add(43.9));

    // Per-slab UV offset & scale hash + near-field 4-step POM (`<= 25m`) so flagstone grain & micro-pits read 3D!
    const slabScale = float(0.32).add(slabH2.mul(0.16));
    const uvARaw = vec2(wp.x, wp.z).mul(slabScale).add(vec2(slabH1.mul(4.73), slabH3.mul(6.19)));
    const uvA = applyHorizontalPomUv(paveA, uvARaw, wp, cameraPosition, 0.024);
    const diffA = texture(paveA.map, uvA).rgb;
    const armA = texture(paveA.armMap, uvA).rgb;
    const tnA = texture(paveA.normalMap, uvA).xy.mul(2.0).sub(1.0);

    // Real 4K photoscanned gritty soil & fine pebbles (`stony_dirt_path`, 0.68 repeats/m) packed into recessed joints!
    const uvJointDirt = vec2(wp.x, wp.z).sub(vHorizF.mul(0.028).mul(pomFadeF)).mul(0.68);
    const jDirtDiff = texture(jointDirtPbr.map, uvJointDirt).rgb;
    const jDirtArm = texture(jointDirtPbr.armMap, uvJointDirt).rgb;
    const jDirtTn = texture(jointDirtPbr.normalMap, uvJointDirt).xy.mul(2.0).sub(1.0);

    const lumA = dot(diffA, vec3(0.299, 0.587, 0.114));
    const pbrLum = clamp(lumA.div(float(0.180)), 0.78, 1.20);
    const pbrRough = armA.g;
    const pbrAo = armA.r;

    // Parallax-recessed grime-filled mortar/earth joints (2-step joint parallax shift in <= 25m!)
    const jWobble = fastWave3D(wp.mul(6.5)).sub(0.5).mul(0.006);
    const dRowEdge0 = min(slabRowFrac, float(1.0).sub(slabRowFrac)).add(jWobble);
    const dLeftEdge0 = select(dropLeftSeam.greaterThan(0.5), float(1.0), slabColFrac);
    const dRightEdge0 = select(dropRightSeam.greaterThan(0.5), float(1.0), float(1.0).sub(slabColFrac));
    const dDutchEdge0 = select(dutchSplit.greaterThan(0.5), abs(slabColFrac.sub(dutchPos)), float(1.0));
    const dColEdge0 = min(min(dLeftEdge0, dRightEdge0), dDutchEdge0).add(jWobble);
    const groutZ0 = float(1.0).sub(smoothstep(float(0.006), float(0.020), dRowEdge0));
    const groutX0 = float(1.0).sub(smoothstep(float(0.005), float(0.017), dColEdge0));
    const jointRough0 = clamp(max(groutZ0, groutX0), 0.0, 1.0);

    // Shift world XZ along view ray strictly inside recessed joint trough so joint wall reveals 3D thickness!
    const wpJoint = wp.sub(vec3(vHorizF.x, float(0.0), vHorizF.y).mul(jointRough0.mul(0.032).mul(pomFadeF)));
    const rowFracP = fract(wpJoint.z.div(0.68).add(sin(wpJoint.z.mul(0.85)).mul(0.24)).add(cos(wpJoint.z.mul(1.95)).mul(0.06)));
    const colFracP = fract(wpJoint.x.add(slabStagger).div(rowLen));
    const dRowEdge = min(rowFracP, float(1.0).sub(rowFracP)).add(jWobble);
    const dLeftEdge = select(dropLeftSeam.greaterThan(0.5), float(1.0), colFracP);
    const dRightEdge = select(dropRightSeam.greaterThan(0.5), float(1.0), float(1.0).sub(colFracP));
    const dDutchEdge = select(dutchSplit.greaterThan(0.5), abs(colFracP.sub(dutchPos)), float(1.0));
    const dColEdge = min(min(dLeftEdge, dRightEdge), dDutchEdge).add(jWobble);

    const groutZ = float(1.0).sub(smoothstep(float(0.006), float(0.019), dRowEdge));
    const groutX = float(1.0).sub(smoothstep(float(0.005), float(0.016), dColEdge));
    const jointMask = clamp(max(groutZ, groutX), 0.0, 1.0);

    // Warm sun-baked Attic limestone slab palette with clear ±8% per-slab tone & warm/cool quarry variation!
    let slabTint = mix(color(0xb0a188), color(0xdfd2ba), slabH1);
    slabTint = mix(slabTint, color(0xa89a84), smoothstep(0.50, 0.88, nMid).mul(0.38));
    slabTint = slabTint.mul(float(0.86).add(slabH2.mul(0.28))).mul(vec3(mix(float(1.0), pbrLum, float(0.58))));

    // Height-blended photoscanned Attic soil & grit packed into recessed joints & low stone hollows!
    const groutCol = mix(color(0x6e6454), jDirtDiff.mul(vec3(1.55, 1.48, 1.32)), float(0.68));
    const dirtHeightMask = heightBlendWeight(
      pbrAo,
      jDirtArm.r.mul(0.85).add(0.15),
      clamp(jointMask.mul(0.92).add(float(1.0).sub(pbrAo).mul(0.26)), 0.0, 1.0),
      0.13
    );
    const edgeWearMask = clamp(
      max(
        smoothstep(float(0.014), float(0.048), dRowEdge).mul(float(1.0).sub(smoothstep(float(0.048), float(0.11), dRowEdge))),
        smoothstep(float(0.012), float(0.040), dColEdge).mul(float(1.0).sub(smoothstep(float(0.040), float(0.095), dColEdge)))
      ),
      0.0,
      1.0
    ).mul(float(1.0).sub(jointMask));
    col = mix(slabTint, slabTint.mul(vec3(1.06, 1.04, 1.00)), edgeWearMask.mul(0.34));
    col = mix(col, groutCol, dirtHeightMask.mul(0.82));
    const dustSweep = smoothstep(0.42, 0.82, nMacro.mul(0.58).add(nMid.mul(0.42))).mul(jointMask.mul(0.55).add(0.14));
    col = mix(col, color(0xc2b59d), dustSweep.mul(0.26));
    col = col.mul(mix(float(0.80), float(1.04), pbrAo));
    col = col.mul(float(1.0).sub(cav.mul(0.34)));

    const wearPolish = smoothstep(0.38, 0.82, slabH2).mul(float(1.0).sub(dirtHeightMask));
    roughNode = clamp(
      mix(float(0.82), pbrRough.mul(0.22).add(0.70), float(0.58))
        .sub(wearPolish.mul(0.16))
        .add(dirtHeightMask.mul(0.20)),
      0.60,
      0.98
    );
    grazingStrength = wearPolish.mul(isHoriz).mul(0.16).mul(fMid);
    aoFactor = clamp(aoFactor.mul(mix(float(0.70), float(1.0), pbrAo)).mul(float(1.0).sub(jointMask.mul(0.30))), 0.28, 1.0);

    // Tactile slab surface normal + steep parallax-recessed joint edge bevels + gritty soil micro-normals!
    const bevX = select(slabColFrac.lessThan(0.5), float(-1.0), float(1.0)).mul(clamp(groutX.mul(1.25).add(edgeWearMask.mul(0.42)), 0.0, 1.0));
    const bevZ = select(slabRowFrac.lessThan(0.5), float(-1.0), float(1.0)).mul(clamp(groutZ.mul(1.25).add(edgeWearMask.mul(0.42)), 0.0, 1.0));
    const tnCalm = mix(tnA.mul(v.bump * 0.34), jDirtTn.mul(0.72), dirtHeightMask);
    normalDeltaW = vec3(tnCalm.x.add(bevX.mul(0.34)), float(0.0), tnCalm.y.add(bevZ.mul(0.34))).mul(isHoriz).mul(fMid);
  }

  // =========================================================================
  // MODE 7: LEAN 3-FETCH PENTELIC / PARIAN / POROUS ATTIC POROS / ELEUSINIAN / POLYCHROMY
  // 4x faster than 12-fetch triplanar! `poros` uses pitted `sandstone_blocks_04` (3 bindings),
  // fine marble uses axis-aligned `marble_01` + geological mottling, rain streaks & per-block variation!
  // =========================================================================
  else {
    const isPoros = v.mode === 'poros';
    const stonePbr = getNodePbrSet(isPoros ? 'sandstone_blocks_04' : 'marble_01');
    // Real 4K photoscanned Attic soil & grit packed into horizontal `10` Acropolis flagstone joints (`6 <= 10` bindings!)
    const plazaSoilPbr = isPoros ? getNodePbrSet('stony_dirt_path') : null;

    const isFineMarble = variantName === 'parian' || variantName === 'pentelic' || variantName === 'polished';
    const realSeamW = isFineMarble ? Math.min(v.seamW, 0.0042) : Math.min(v.seamW, 0.0085);
    const courseH = effCoursing > 0 ? effCoursing : 0.62;
    // Near-field (<= 25m) Parallax Occlusion Mapping on horizontal `poros` flagstones (`10` Acropolis plaza!)
    const pomFadeP = isPoros ? float(1.0).sub(smoothstep(float(11.0), float(25.0), dist)).mul(upMask) : float(0.0);
    const masonry = effCoursing > 0
      ? buildMasonryInfo(wp, nW, archCoord, auxW, courseH, realSeamW, fMid, uvGridCourses)
      : { seam: float(0.0), blockId: float(0.5), cH: float(courseH), isVert: vertMask };

    // Sample ONLY the pure unjointed interior slab grain of `marble_01` / `sandstone_blocks_04` via mirror-folded subRect
    // with full 360° hex-stochastic anti-tiling (`rotate: true`): ZERO baked-in diagonal/crooked tile seams anywhere in Athens!
    // Every visible marble tile, stair tread, walkway slab & ashlar joint now comes strictly from building-aligned `buildMasonryInfo`!
    const stoneScale = isPoros ? 0.90 : 1.15;
    const stoneSubRect = isPoros ? [0.37, 0.36, 0.44, 0.18] : [0.09, 0.58, 0.34, 0.18];
    const stepIdxY = floor(wp.y.div(float(0.20)));
    const stepH1 = hash21(stepIdxY, float(17.3));
    const stepH2 = hash21(stepIdxY, float(51.9));
    const stepShiftPos = wp.add(vec3(stepH1.mul(7.31), float(0.0), stepH2.mul(8.93)));

    const stoneSamplePos = mix(stepShiftPos, wp, vertMask);
    const triStone = sampleAntiTilePlanarPbr(
      stonePbr,
      stoneSamplePos,
      nW,
      stoneScale,
      v.bump * (isPoros ? 0.98 : (isFineMarble ? 0.94 : 0.78)),
      { rotate: true, patchScale: 0.94, sharpness: 2.2, subRect: stoneSubRect }
    );

    // Normalize photographic stone around exact measured linear mean
    // sandstone_blocks_04: (0.5624, 0.3794, 0.2186); marble_01: (0.475, 0.341, 0.212)
    const stoneMean = isPoros ? vec3(0.5624, 0.3794, 0.2186) : vec3(0.475, 0.341, 0.212);
    const stoneLo = isFineMarble ? 0.74 : (isPoros ? 0.68 : 0.70);
    const stoneHi = isFineMarble ? 1.24 : (isPoros ? 1.28 : 1.26);
    const stoneNorm = clamp(triStone.diff.div(stoneMean), stoneLo, stoneHi);
    const texDetail = pow(stoneNorm, vec3(isFineMarble ? 1.10 : (isPoros ? 1.12 : 1.10)));

    const pbrRough = triStone.rough;
    const pbrAo = triStone.ao;
    const detailWeight = isPoros ? 0.76 : (v.pigment ? 0.50 : (isFineMarble ? 0.68 : 0.72));

    // Restrained, realistic block-to-block quarry tonal variance (kills chessboard jumps in S06/S12 & cow-spots in S03!)
    const fineBlockSpan = isFineMarble ? float(0.085) : (isPoros ? float(0.115) : float(0.11));
    const blockVar = masonry.blockId.sub(0.5).mul(fineBlockSpan);
    const stoneHueShift = mix(
      isPoros ? vec3(0.96, 0.988, 1.022) : vec3(0.976, 0.992, 1.012),
      isPoros ? vec3(1.038, 0.996, 0.956) : vec3(1.026, 0.996, 0.970),
      masonry.blockId
    );
    // Broad multi-scale geological mottling clouds breaking any uniform stone run (restrained so sunlit S03 ramp risers never look spotted!)
    const geoMottle = nMacro.mul(0.62).add(nMid.mul(0.26)).add(fastWave3D(wp.mul(0.12).add(vec3(3.1, 7.4, 5.2))).mul(0.12));
    col = baseCol.mul(stoneHueShift).mul(mix(vec3(1.0), texDetail, float(detailWeight)));
    col = col.mul(float(0.95).add(geoMottle.mul(0.10)).add(blockVar));
    // True non-periodic stone foliation veins (broad linear organic marble streaks, ZERO ~0.8m camouflage spotting on S03 ramp!)
    if (isFineMarble && !v.pigment) {
      const veinWarp = mx_noise_float(stoneSamplePos.mul(0.42)).mul(1.8);
      const mineralVein = smoothstep(float(0.62), float(0.86), mx_noise_float(stoneSamplePos.mul(vec3(0.48, 1.8, 0.48)).add(vec3(veinWarp, veinWarp.mul(0.35), veinWarp.negate()))).mul(0.5).add(0.5));
      const stonePitting = float(1.0).sub(smoothstep(float(0.34), float(0.74), pbrAo));
      const shelteredUnder = clamp(nW.y.negate().mul(0.68).add(float(1.0).sub(smoothstep(float(-0.15), float(0.45), dot(nW, sunDir))).mul(0.42)), 0.0, 1.0);
      col = mix(col, col.mul(vec3(0.92, 0.90, 0.86)), mineralVein.mul(0.18));
      col = mix(col, col.mul(vec3(0.84, 0.80, 0.75)), stonePitting.mul(0.18));
      // Warm crystalline honey-gold ferric oxidation in sheltered undersides & recessed entablatures
      col = mix(col, col.mul(vec3(1.05, 0.94, 0.76)), shelteredUnder.mul(geoMottle.mul(0.55).add(0.45)).mul(0.28));
    }

    // Soft dark rainwater streaks under cornice & podium moulding + drafted margin on fine Pentelic/Parian walls (`09`!)
    if (isFineMarble && !v.pigment) {
      const corniceWave = fastWave3D(vec3(wp.x.mul(0.65), wp.y.mul(0.18), wp.z.mul(0.65)));
      const underCorniceRain = smoothstep(float(4.55).add(corniceWave.sub(0.5).mul(0.85)), float(6.45), positionLocal.y)
        .mul(vertMask)
        .mul(float(0.55).add(corniceWave.mul(0.45)));
      col = mix(col, col.mul(vec3(0.70, 0.67, 0.63)), underCorniceRain.mul(0.56));

      // Non-periodic soft dark rainwater runoff streaks descending below upper cornice (y~5.4..6.5m) & Caryatid podium moulding (y~2.1..2.6m)
      const wallHorizM = dot(wp, normalize(vec3(nW.z, float(0.0), nW.x.negate()).add(vec3(1e-5, 0.0, 0.0))));
      const mWarp = wallHorizM.add(nMacro.sub(0.5).mul(0.75));
      const mCell = floor(mWarp.div(0.72));
      const mFrac = fract(mWarp.div(0.72));
      const mCtr = float(0.18).add(hash21(mCell, float(23.1)).mul(0.64));
      const mHas = step(float(0.30), hash21(mCell, float(51.7)));
      const mWid = float(0.09).add(hash21(mCell, float(87.3)).mul(0.15));
      const mJit = fastWave3D(vec3(wallHorizM.mul(1.8), wp.y.mul(1.2), wp.z.mul(1.8))).sub(0.5).mul(0.045);
      const mProf = float(1.0).sub(smoothstep(mWid.mul(0.18), mWid, abs(mFrac.sub(mCtr).add(mJit)))).mul(mHas);
      const mLen = float(1.05).add(hash21(mCell, float(67.9)).mul(1.35));
      const topMouldDrip = smoothstep(float(6.25).sub(mLen), float(5.55), positionLocal.y)
        .mul(float(1.0).sub(smoothstep(float(6.35), float(6.65), positionLocal.y)));
      const podMouldDrip = smoothstep(float(2.45).sub(mLen.mul(0.72)), float(2.22), positionLocal.y)
        .mul(float(1.0).sub(smoothstep(float(2.38), float(2.58), positionLocal.y)));
      const corniceStreak = clamp(mProf.mul(max(topMouldDrip, podMouldDrip.mul(0.82))).mul(vertMask).mul(fMid), 0.0, 1.0);
      col = mix(col, col.mul(vec3(0.56, 0.52, 0.46)), corniceStreak.mul(0.76));

      // Subtle drafted-margin perimeter band ONLY when shader coursing is active (skip when `coursing: 0` real 3D blocks are used!)
      if (effCoursing > 0) {
        const isodomicY = fract(archCoord.y.div(float(courseH)));
        const draftedBand = float(1.0).sub(smoothstep(float(0.012), float(0.058), min(isodomicY, float(1.0).sub(isodomicY))))
          .mul(vertMask)
          .mul(fHi);
        col = mix(col, col.mul(vec3(0.92, 0.91, 0.89)), draftedBand.mul(0.42));
      }
    }

    // Warm sun-baked Pentelic/Poros iron-oxide veining & honey-ochre patina clouds
    const veinMask = smoothstep(0.42, 0.78, fastWave3D(wp.mul(vec3(0.85, 0.42, 0.85))).mul(0.55).add(nMid.mul(0.45)));
    const patMask = smoothstep(0.26, 0.72, geoMottle.mul(0.75).add(strk.mul(0.25)));
    col = mix(col, col.mul(vec3(1.07, 0.88, 0.64)), clamp(patMask.mul(upMask.mul(0.50).add(0.50)).add(veinMask.mul(0.28)), 0.0, 1.0).mul(uOchre.mul(isPoros ? 1.28 : 1.05)));

    // Authentic Pentelic Iron-Oxidation Honey-Ochre Patina (`10` Parthenon & `11` Stoa — ~2x stronger in R25!):
    // 1) Concentrated rich golden-honey Fe2O3 patina on sunlit weather faces & lower column drums (0..4.8m)
    // 2) ~6-8% visible organic value & warmth variation across the colonnade (adjacent drums & columns read individually!)
    // 3) Grime nestled into column flute bottoms & recessed moldings (`cavEff`) + darker weathered stylobate edges
    // Gated by `sunWeatherFace` so shaded `09` Erechtheion stays balanced while sunlit `10` Parthenon & `11` Stoa glow!
    if (isFineMarble && !v.pigment) {
      const sunWeatherFace = smoothstep(float(-0.08), float(0.72), dot(nW, SKY_UNIFORMS.sunDir));
      const weatherFace = mix(float(0.22), float(1.0), sunWeatherFace);
      const honeyCloud = smoothstep(0.18, 0.80, nMacro.mul(0.50).add(nMid.mul(0.32)).add(veinMask.mul(0.18)));
      // Broad colonnade-scale organic variation (4-7m wavelength -> ZERO ~1.2m round mold spots on S03 Propylaea ramp risers!)
      const colWaveA = fastWave3D(vec3(wp.x.mul(0.14), wp.y.mul(0.22), wp.z.mul(0.14)));
      const colWaveB = fastWave3D(vec3(wp.x.mul(0.24).add(7.3), wp.y.mul(0.34), wp.z.mul(0.24).add(4.1)));
      const colonnadeVar = smoothstep(0.18, 0.82, colWaveA.mul(0.66).add(colWaveB.mul(0.34)));
      const colonnadeMul = mix(vec3(0.93, 0.89, 0.84), vec3(1.02, 1.00, 0.97), colonnadeVar);
      col = mix(col, col.mul(colonnadeMul), sunWeatherFace.mul(0.44));

      // Warm honey-ochre Pentelic Fe2O3 oxidation on sun/weather-exposed faces
      const weatherHoney = weatherFace.mul(honeyCloud).mul(upMask.mul(0.25).add(0.75));
      col = mix(col, col.mul(vec3(0.95, 0.82, 0.62)), clamp(weatherHoney.mul(0.48), 0.0, 0.44));

      // Lower column drum & wall-base warm honey-ochre oxidation (0..4.8m — lower ~45% of 10.4m Parthenon columns!)
      const drumWave = fastWave3D(vec3(wp.x.mul(0.45), float(1.1), wp.z.mul(0.45))).sub(0.5).mul(1.35);
      const lowerDrumPatina = smoothstep(float(4.80).add(drumWave), float(0.0), max(positionLocal.y, float(0.0)))
        .mul(step(float(-0.15), positionLocal.y))
        .mul(vertMask)
        .mul(float(0.48).add(honeyCloud.mul(0.32)).add(float(1.0).sub(colonnadeVar).mul(0.24)));
      const drumStrength = mix(float(0.22), float(0.74), sunWeatherFace);
      col = mix(col, mix(col.mul(vec3(0.86, 0.66, 0.42)), color(0xb48448), float(0.38)), clamp(lowerDrumPatina.mul(drumStrength), 0.0, 0.66));

      // Slightly darker weathered stylobate edge & crepidoma steps (`positionLocal.y` -1.8..+0.18m, non-grid!)
      const stylobateMask = float(1.0).sub(smoothstep(float(-0.04), float(0.18), positionLocal.y))
        .mul(step(float(-2.20), positionLocal.y));
      const styloVar = float(0.55).add(smoothstep(0.24, 0.78, nMid.mul(0.55).add(nMacro.mul(0.45))).mul(0.45));
      const styloEdge = clamp(stylobateMask.mul(float(0.62).add(upMask.mul(0.20)).add(cavEff.mul(0.35))).mul(styloVar), 0.0, 1.0);
      col = mix(col, col.mul(vec3(0.74, 0.69, 0.60)), styloEdge.mul(0.64));
    }

    // Upward-facing warm dusty-ochre, pale sage-lichen crusts & dusty crevice fill on risers, treads & ledges
    const upDustAmt = isFineMarble ? 0.16 : (isPoros ? 0.40 : 0.28);
    const upLichenMask = upMask.mul(smoothstep(0.36, 0.78, nMacro.mul(0.55).add(nMid.mul(0.45)))).mul(uWeather);
    col = mix(col, mix(dustCol, sageLichenCol, smoothstep(0.46, 0.82, nMid).mul(isFineMarble ? 0.30 : 0.64)), upLichenMask.mul(upDustAmt));
    if (isPoros && plazaSoilPbr) {
      // R42 `[10]` Richer Acropolis Sacred Way Flagstone Weathering:
      // Individual per-slab warm-buff/cool-grey quarry tone split + worn center foot-polish + height-blended
      // `stony_dirt_path` soil & crushed limestone packed deeply into slab perimeter gaps & pitted stone crevices!
      const slabCellX = floor(wp.x.div(1.45));
      const slabCellZ = floor(wp.z.div(1.45));
      const slabH1 = hash21(slabCellX, slabCellZ);
      const slabH2 = hash21(slabCellX.add(37.1), slabCellZ.add(19.7));
      const slabTint = mix(vec3(0.84, 0.85, 0.88), vec3(1.14, 1.06, 0.94), slabH1)
        .mul(float(0.90).add(slabH2.mul(0.22)));
      col = mix(col, col.mul(slabTint), upMask.mul(0.68));

      const uvPlazaSoil = vec2(wp.x, wp.z).mul(0.78);
      const sDiff = texture(plazaSoilPbr.map, uvPlazaSoil).rgb;
      const sArm = texture(plazaSoilPbr.armMap, uvPlazaSoil).rgb;
      const sTn = texture(plazaSoilPbr.normalMap, uvPlazaSoil).xy.mul(2.0).sub(1.0);
      // Detect near-edge slab perimeter gap on horizontal BoxGeometry slabs (`uv` near 0 or 1!) + internal seams + low pores
      // (R43: removed dark looping procedural `slabCrack` rings that drew circular squiggles across `09`/`10`/`02` slabs!)
      const uvSlab = uv();
      const slabBorderProx = float(1.0).sub(smoothstep(float(0.015), float(0.115), min(min(uvSlab.x, float(1.0).sub(uvSlab.x)), min(uvSlab.y, float(1.0).sub(uvSlab.y)))));
      const soilTargetMask = clamp(
        masonry.seam.mul(1.0)
          .add(slabBorderProx.mul(0.76))
          .add(float(1.0).sub(smoothstep(float(0.32), float(0.74), pbrAo)).mul(0.56)),
        0.0,
        1.0
      ).mul(upMask).mul(fMid);
      const soilBlend = heightBlendWeight(pbrAo, sArm.r.mul(0.82).add(0.18), soilTargetMask, 0.13).mul(upMask);
      const soilCalibCol = sDiff.mul(vec3(1.52, 1.40, 1.22)).mul(float(0.68).add(sArm.r.mul(0.36)));
      col = mix(col, soilCalibCol, soilBlend.mul(0.86));
      col = mix(col, col.mul(vec3(0.60, 0.55, 0.48)), clamp(slabBorderProx.mul(0.42), 0.0, 0.50).mul(upMask).mul(fMid));
      // Feed gritty soil normal micro-relief cleanly into horizontal slab hollows & joints!
      triStone.normalDelta = mix(triStone.normalDelta, vec3(sTn.x, float(0.0), sTn.y).mul(1.22), soilBlend.mul(0.78));
    }

    // Subtle natural rainwater weathering (removed 8.5x vertical barcode combing -> KILLS P0-1 proedria stripes, P1-4 Hephaisteion frieze combing & P2-2 Propylaea streaks!)
    const streakNoise = fastWave3D(vec3(wp.x.mul(0.78), wp.y.mul(0.22), wp.z.mul(0.78)));
    const fineStreak = fastWave3D(vec3(wp.x.mul(1.65), wp.y.mul(0.42), wp.z.mul(1.65)));
    const streakMask = smoothstep(0.50, 0.84, streakNoise.mul(0.65).add(fineStreak.mul(0.35)))
      .mul(vertMask)
      .mul(float(0.42).add(strk.mul(0.58)))
      .mul(uWeather)
      .mul(fMid);
    col = mix(col, col.mul(vec3(0.76, 0.72, 0.67)), clamp(streakMask.mul(isPoros ? 0.22 : 0.18), 0.0, 0.20));

    // Rising damp (0–0.65m lower courses & plinth curbs) + restrained olive-moss patina in crevices/joints
    // Kept warm charcoal-buff on `poros` podium sub-foundations (kills blue-black slate look on `09` lowest course!)
    const dampNoise = fastWave3D(vec3(wp.x.mul(0.8), wp.y.mul(0.45), wp.z.mul(0.8)));
    const dampMask = clamp(localBaseDamp.mul(0.86).add(cavEff.mul(0.44)).add(float(1.0).sub(pbrAo).mul(0.36)), 0.0, 1.0)
      .mul(smoothstep(0.22, 0.72, dampNoise))
      .mul(uWeather.mul(isFineMarble ? 0.30 : (isPoros ? 0.34 : 0.62)));
    col = mix(col, col.mul(isPoros ? vec3(0.76, 0.70, 0.61) : vec3(0.58, 0.53, 0.45)), dampMask);

    const shadeCreviceMoss = clamp(
      northShade.mul(0.55).add(0.45).mul(clamp(localBaseDamp.mul(0.70).add(cavEff.mul(0.58)).add(masonry.seam.mul(0.82)), 0.0, 1.0)),
      0.0,
      1.0
    )
      .mul(smoothstep(0.34, 0.74, nMid.mul(0.6).add(nMacro.mul(0.4))))
      .mul(isFineMarble ? 0.14 : (isPoros ? 0.18 : 0.48));
    col = mix(col, mix(color(0x464832), sageLichenCol.mul(0.74), nMid.mul(0.35)), shadeCreviceMoss);

    // Optional moss on mossy / ruined stone
    if (v.moss) {
      const mossMask = smoothstep(0.46, 0.68, nMacro.add(upMask.mul(0.32)).add(cav.mul(0.35)).sub(vertMask.mul(0.20))).mul(v.moss);
      col = mix(col, mix(color(0x283416), color(0x4a5226), nMid), clamp(mossMask, 0.0, 0.85));
    }

    // Smooth column-flute & crevice grime (aux.x, distance-antialiased) and strictly DARKER matte joints
    // (kills thin bright specular highlights along 09 Erechtheion 3D ashlar block seams, deepens 10/11 flute troughs!)
    const fluteLowBoost = isFineMarble
      ? float(1.0).add(smoothstep(float(3.40), float(0.0), max(positionLocal.y, float(0.0))).mul(step(float(-0.15), positionLocal.y)).mul(0.32))
      : float(1.0);
    col = mix(col, col.mul(isFineMarble ? vec3(0.48, 0.43, 0.36) : vec3(0.54, 0.50, 0.44)), clamp(cavEff.mul(float(isFineMarble ? 0.48 : 0.38).add(uWeather.mul(0.14))).mul(fluteLowBoost), 0.0, 0.72));
    if (!isFineMarble) {
      col = mix(col, col.mul(1.05), edge.mul(0.38));
    }
    const mortarTint = isFineMarble ? col.mul(vec3(0.48, 0.44, 0.38)) : mix(col.mul(vec3(0.66, 0.62, 0.54)), color(0x887a64), float(0.38));
    col = mix(col, mortarTint, masonry.seam.mul(isFineMarble ? 0.74 : 0.68));

    // Vibrant Classical Polychromy: rich jewel-like mineral tempera over real marble micro-grain
    if (v.pigment) {
      const barePentelic = color(0xd8cbb4)
        .mul(mix(vec3(1.0), texDetail, float(0.82)))
        .mul(float(0.92).add(nMacro.mul(0.14)).add(blockVar))
        .mul(float(1.0).sub(masonry.seam.mul(0.18)))
        .mul(float(1.0).sub(cavEff.mul(0.32)));
      const chalkFade = smoothstep(0.42, 0.84, nMacro.mul(0.55).add(nMid.mul(0.45))).mul(0.22);
      const chipWear = clamp(edge.mul(0.34).add(float(1.0).sub(pbrAo).mul(0.22)).add(chalkFade), 0.0, 0.50);
      const painted = mix(col, barePentelic, chipWear.mul(0.26));
      col = mix(barePentelic, painted, POLYCHROMY_LEVEL);
    }

    col = col.mul(uDarkMul);

    // Foot-worn Pentelic/Parian marble steps & `02` doorway thresholds:
    // - Readable ~44cm-wide darker (~12% sRGB in AgX sun), mirror-satin foot-polished band across step tread center
    // - Chipped & worn nosing edge breakup along front step lips (`nosingChip`) in both albedo and normal
    // - Gritty dusty street grime accumulated in the outer step corners against jambs & cheek walls
    // - Vertical ashlar walls & all block joints stay strictly matte (ZERO bright seam highlights on 09!)
    const stepZoneAll = isFineMarble
      ? step(float(-1.25), positionLocal.y).mul(float(1.0).sub(smoothstep(float(0.06), float(0.18), positionLocal.y))).mul(fHi)
      : float(0.0);
    const stepTreadZone = upMask.mul(stepZoneAll);
    const centerWobble = fastWave3D(wp.mul(2.4)).sub(0.5).mul(0.09);
    const centerHollow = isFineMarble
      ? float(1.0).sub(smoothstep(float(0.18), float(0.46), abs(positionLocal.x).add(centerWobble)))
          .mul(float(0.80).add(nMid.mul(0.20)))
          .mul(stepTreadZone)
      : float(0.0);
    const stepCornerGrime = isFineMarble
      ? smoothstep(float(0.72), float(1.36), abs(positionLocal.x))
          .mul(float(0.58).add(nMid.mul(0.42)))
          .mul(stepTreadZone)
      : float(0.0);
    // Step nosing edge chipping: detects front horizontal/vertical step bullnose lips via normal curvature + irregular chip pockets!
    const nosingEdge = isFineMarble
      ? smoothstep(float(0.10), float(0.44), dFdx(nW).length().add(dFdy(nW).length())).mul(stepZoneAll)
      : float(0.0);
    const chipNoise = fastWave3D(wp.mul(14.5).add(vec3(3.1, 1.7, 7.9)));
    const nosingChip = nosingEdge.mul(smoothstep(float(0.28), float(0.78), chipNoise.mul(0.65).add(nMid.mul(0.35))));

    const stepWear = upMask.mul(smoothstep(0.40, 0.80, pbrAo)).mul(isFineMarble ? 0.30 : 0.20);
    // Keep `fineWallCurv` strictly to sharp 3D ashlar seam spikes (dNLen > 0.34) so smooth curved Pentelic column
    // drums in `10`/`11`/`09` keep their natural crystalline sheen instead of being forced chalky matte!
    const fineWallCurv = isFineMarble ? smoothstep(float(0.34), float(0.72), dFdx(nW).length().add(dFdy(nW).length())).mul(vertMask) : float(0.0);

    // Pentelic / Parian marble specular realism (`10`/`11`/`09`):
    // Broad lustrous calcite sheen on smooth worn stylobate treads & column drums vs genuinely matte weathered faces!
    const weatherMatteMask = isFineMarble
      ? clamp(
          streakMask.mul(0.85)
            .add(dampMask.mul(0.95))
            .add(upLichenMask.mul(0.85))
            .add(cavEff.mul(0.95))
            .add(masonry.seam.mul(1.0)),
          0.0,
          1.0
        )
      : float(0.0);
    const smoothWornMarble = float(1.0).sub(weatherMatteMask);
    const treadPolish = isFineMarble && !v.pigment
      ? upMask.mul(smoothWornMarble).mul(smoothstep(float(0.28), float(0.78), pbrAo.mul(0.62).add(nMid.mul(0.38))))
      : float(0.0);
    const drumPolish = isFineMarble && !v.pigment
      ? vertMask.mul(smoothWornMarble).mul(smoothstep(float(0.26), float(0.78), nMacro.mul(0.52).add(pbrAo.mul(0.48))))
      : float(0.0);

    if (isFineMarble) {
      // Darken tight 3D ashlar block bevel creases slightly so every joint reads recessed shadow, never white highlight!
      col = mix(col, col.mul(vec3(0.76, 0.74, 0.70)), fineWallCurv.mul(0.48));
      // Readable ~44cm darker (~12% sRGB in direct sun) foot-polished center wear track on `02` doorway steps & threshold!
      col = mix(col, col.mul(vec3(0.44, 0.40, 0.34)), centerHollow.mul(0.88));
      // Chipped worn stone pockets along step nosing edges!
      col = mix(col, col.mul(vec3(0.50, 0.45, 0.38)), nosingChip.mul(0.86));
      // Dusty earth grime tucked into outer step corners against jambs & cheek walls!
      col = mix(col, mix(col.mul(vec3(0.46, 0.41, 0.34)), color(0x756752), float(0.32)), stepCornerGrime.mul(0.88));
    }
    const microRoughBreakup = float(1.0).sub(smoothstep(float(0.30), float(0.78), pbrAo)).mul(0.14);
    roughNode = clamp(
      mix(uBaseRough, pbrRough, float(isPoros ? 0.72 : 0.56))
        .add(microRoughBreakup)
        .sub(stepWear)
        .sub(treadPolish.mul(0.22))
        .sub(drumPolish.mul(0.18))
        .add(weatherMatteMask.mul(0.26))
        .sub(centerHollow.mul(0.38))
        .add(nosingChip.mul(0.28))
        .add(stepCornerGrime.mul(0.32))
        .sub(isFineMarble ? float(0.0) : edge.mul(0.16))
        .add(cavEff.mul(0.24))
        .add(masonry.seam.mul(0.75))
        .add(fineWallCurv.mul(0.28)),
      isFineMarble ? 0.16 : 0.20,
      0.98
    );
    roughNode = mix(roughNode, float(0.97), masonry.seam);
    grazingStrength = clamp(
      stepWear.mul(1.85)
        .add(treadPolish.mul(0.44))
        .add(drumPolish.mul(0.32))
        .add(centerHollow.mul(0.66))
        .add(isFineMarble ? float(0.0) : edge.mul(0.20)),
      0.0,
      0.86
    )
      .mul(float(1.0).sub(masonry.seam))
      .mul(float(1.0).sub(weatherMatteMask.mul(0.90)))
      .mul(float(1.0).sub(fineWallCurv))
      .mul(float(1.0).sub(stepCornerGrime.mul(0.85)))
      .mul(fMid);
    // Subtle backlit warm honey subsurface translucency on sunlit Pentelic & Parian marble edges
    if (isFineMarble && !v.pigment) {
      sssStrength = float(variantName === 'parian' ? 0.18 : 0.12).mul(fMid);
    }
    aoFactor = clamp(
      float(1.0).sub(cavEff.mul(0.44))
        .mul(mix(float(isPoros ? 0.58 : 0.66), float(1.0), pbrAo))
        .mul(float(1.0).sub(masonry.seam.mul(uSeamDark.mul(0.85))))
        .mul(float(1.0).sub(fineWallCurv.mul(0.26)))
        .mul(float(1.0).sub(nosingChip.mul(0.28)))
        .mul(float(1.0).sub(stepCornerGrime.mul(0.24))),
      0.24,
      1.0
    );

    // Subtle recessed ashlar joint normal on rough poros + foot-worn concave dish & chipped step nosing on fine marble (`02`!)
    let grooveDelta = vec3(0.0);
    if (isFineMarble) {
      const hollowSlopeX = clamp(positionLocal.x.negate().mul(0.34), float(-0.22), float(0.22)).mul(centerHollow);
      const chipNorm = vec3(chipNoise.sub(0.5).mul(0.95), chipNoise.sub(0.5).mul(-0.65), fastWave3D(wp.mul(19.0)).sub(0.5).mul(0.95)).mul(nosingChip);
      grooveDelta = vec3(hollowSlopeX, float(0.0), float(0.0)).add(chipNorm);
    }
    if (v.coursing > 0 && !isFineMarble) {
      // Damp groove normal cleanly to ZERO inside thin vertical mortar seams -> kills white dotted pixel sparkles on S02 Parthenon cheek wall!
      grooveDelta = vec3(0.0);
    }
    // Crisp close-up chisel-tooth & porous travertine/Pentelic micro-grain (<22m, 0 extra fetches/compiles!)
    const stoneGritA = fastWave3D(wp.mul(28.0));
    const stoneGritB = fastWave3D(wp.mul(56.0).add(vec3(6.1, 2.3, 9.7)));
    const stoneGrit = stoneGritA.mul(0.55).add(stoneGritB.mul(0.45));
    col = col.mul(mix(float(1.0), float(0.94).add(stoneGrit.mul(0.12)), fClose.mul(isPoros ? 0.92 : 0.56)));
    const stoneGritNorm = vec3(
      stoneGritA.sub(0.5),
      stoneGritB.sub(0.5),
      stoneGritA.sub(stoneGritB).mul(0.72)
    ).mul(isPoros ? 0.36 : 0.20).mul(fClose);
    normalDeltaW = triStone.normalDelta.mul(fHi).add(grooveDelta.mul(fMid)).add(stoneGritNorm);
  }

  // Apply universal real-time world-space box-edge wear (rounded bevel normals, localized corner chipping,
  // re-entrant junction grime), vertical rain-drip streaks, 18m/48m anti-tiling weathering clouds & ground dust
  const isFineMarbleMat = variantName === 'pentelic' || variantName === 'parian' || variantName === 'polished';
  const isCrispSacredMarble = isFineMarbleMat && !weatheredTrim;
  const isKarstMat = v.mode === 'karst';
  const weathered = applyRealTimeWeathering({
    col,
    roughNode,
    aoFactor,
    normalDeltaW,
    grazingStrength,
    wp,
    nW,
    edge,
    strk,
    cavEff,
    vertMask,
    upMask,
    northShade,
    fHi,
    fMid,
    nMacro,
    nMid,
    weatherAmt: uWeather,
    edgeStrength: v.mode === 'timber' ? 0.10 : (v.mode === 'plaster' ? 0.0 : (v.mode === 'terracotta' || v.mode === 'terracottaFloor' ? 0.24 : (isCrispSacredMarble ? 0.08 : (weatheredTrim ? 0.34 : 0.44)))),
    streakStrength: v.mode === 'flagstone' || v.mode === 'terracottaFloor' ? 0.08 : (v.mode === 'plaster' ? 0.0 : (v.mode === 'terracotta' ? 0.38 : (v.mode === 'ashlar' || v.mode === 'poros' || v.mode === 'mossyAshlar' ? 0.38 : 0.42))),
    groundStrength: v.mode === 'flagstone' || v.mode === 'terracotta' || v.mode === 'terracottaFloor' ? 0.14 : (isCrispSacredMarble ? 0.24 : (v.mode === 'plaster' ? 0.22 : (v.mode === 'poros' ? 0.28 : 0.38))),
    groundLichen,
    chipStrength: (isCrispSacredMarble || v.mode === 'plaster') ? 0.12 : (v.mode === 'timber' ? 0.14 : (v.mode === 'flagstone' ? 0.22 : (weatheredTrim ? 0.28 : 0.34))),
    cloudStrength: v.mode === 'plaster' ? 0.24 : (isCrispSacredMarble ? 0.44 : (v.mode === 'terracotta' || v.mode === 'terracottaFloor' ? 0.50 : 0.46)),
    boxEdgeAmt: isKarstMat ? 0.0 : 1.0,
    // D15: stronger rounded bevels, corner chipping & junction grime on everyday
    // non-sacred stone, plaster, flagstone, timber & domestic marble trim (`weatheredTrim`).
    // Sacred fine marble receives a dignified honed arris bevel and light crevice patina.
    boxBevelRadius: v.mode === 'plaster' ? 0.092 : (isCrispSacredMarble ? 0.056 : (v.mode === 'timber' ? 0.062 : (v.mode === 'flagstone' || v.mode === 'terracotta' ? 0.068 : (weatheredTrim ? 0.084 : 0.092)))),
    boxBevelStrength: v.mode === 'plaster' ? 0.68 : (isCrispSacredMarble ? 0.42 : (v.mode === 'timber' ? 0.64 : (v.mode === 'flagstone' || v.mode === 'terracotta' ? 0.78 : (weatheredTrim ? 0.86 : 0.88)))),
    boxRimStrength: v.mode === 'plaster' ? 0.36 : (isCrispSacredMarble ? 0.22 : (v.mode === 'timber' ? 0.38 : (weatheredTrim ? 0.46 : 0.48))),
    boxChipStrength: v.mode === 'plaster' ? 0.68 : (isCrispSacredMarble ? 0.56 : (v.mode === 'timber' ? 0.64 : (v.mode === 'flagstone' || v.mode === 'terracotta' ? 0.82 : (weatheredTrim ? 0.90 : 0.94)))),
    boxGrimeStrength: v.mode === 'plaster' ? 0.64 : (isCrispSacredMarble ? 0.56 : (v.mode === 'timber' ? 0.58 : (weatheredTrim ? 0.78 : 0.80))),
  });
  col = weathered.col;
  roughNode = weathered.roughNode;
  aoFactor = weathered.aoFactor;
  normalDeltaW = weathered.normalDeltaW;
  grazingStrength = weathered.grazingStrength;

  // Physically-based grazing-angle normal horizon clamp: smoothly attenuates tangent normal perturbation
  // below ~18° grazing view angle so perturbed normals NEVER flip behind the view ray (kills black crackle on S10 bastion flank!).
  const viewGrazingAtten = smoothstep(float(0.06), float(0.32), abs(dot(nW, viewDir)));
  const nPertW = perturbWorldNormal(nW, normalDeltaW.mul(viewGrazingAtten), 0.90);

  // Tactile AAA grazing Fresnel golden specular sheen (worn marble steps, ledges, flagstone crowns, terracotta ridges)
  // + backlit warm honey subsurface edge translucency on Pentelic/Parian marble
  const ndotv = clamp(dot(nPertW, viewDir), 0.0, 1.0);
  const fresnel = pow(float(1.0).sub(ndotv), float(3.2));
  const halfVec = normalize(sunDir.add(viewDir));
  const ndoth = clamp(dot(nPertW, halfVec), 0.0, 1.0);
  const sunFacing = smoothstep(float(0.06), float(0.44), dot(nW, sunDir));
  const grazingGlint = isFineMarbleMat
    ? pow(ndoth, float(46.0)).mul(0.68).add(pow(ndoth, float(12.0)).mul(0.38)).add(fresnel.mul(0.46))
    : pow(ndoth, float(54.0)).mul(0.75).add(pow(ndoth, float(16.0)).mul(0.28)).add(fresnel.mul(0.42));
  // Suppress unshadowed outdoor emissive glint inside roofed interiors (`04`/`05`/`06`) AND strongly calm horizontal
  // floor emissive (`upMask`) so shadowed colonnade floors (`11` Stoa!) stay deep dark while sunlit marble gleams via real PBR GGX!
  const outdoorSunSpec = float(1.0).sub(INTERIOR_GI_UNIFORMS.roofEnclosed);
  const horizEmissiveCalm = float(1.0).sub(upMask.mul(0.86));
  const grazingCol = SKY_UNIFORMS.sunColor.mul(grazingGlint).mul(grazingStrength).mul(sunFacing).mul(aoFactor)
    .mul(isFineMarbleMat ? 0.62 : 0.54).mul(outdoorSunSpec).mul(horizEmissiveCalm);

  const backScatter = pow(clamp(dot(viewDir, sunDir.negate()), 0.0, 1.0), float(3.0));
  const wrapSun = smoothstep(float(-0.35), float(0.45), dot(nPertW, sunDir));
  const sssMask = clamp(backScatter.mul(0.75).add(fresnel.mul(wrapSun).mul(0.58)), 0.0, 1.0)
    .mul(float(0.55).add(weathered.realEdge.mul(0.45)))
    .mul(sssStrength)
    .mul(aoFactor)
    .mul(outdoorSunSpec);
  const sssGlow = color(0xffd694).mul(SKY_UNIFORMS.sunColor).mul(sssMask);

  // Honor geometry vertex colors explicitly in WebGPU TSL BEFORE outdoor bounce so per-block tones carry into GI!
  // Kept at natural 1.0x (±4% subtle tone jitter) so `09` Erechtheion reads as carved veined marble, never flat tiles!
  const outdoorAll = float(1.0).sub(INTERIOR_GI_UNIFORMS.strength);
  const downBounceMask = clamp(nPertW.y.negate().mul(0.76).add(vertMask.mul(0.18)), 0.0, 1.0);
  const inShadowSide = float(1.0).sub(smoothstep(float(-0.20), float(0.34), dot(nPertW, sunDir)));
  if (o.vertexColors) {
    col = col.mul(readSafeVertexColor());
  }

  // AC Odyssey Exterior Sunlit-Ground Bounce GI (01 Lysikrates/houses/bench, 02 doorway, 09 Erechtheion, 10 statue bases, 11 Agora):
  // Warms vertical shadow sides & downward undersides proportionally to sunlit Attic limestone/cobble ground below
  // so shadows glow faintly honey-warm instead of cold neutral grey — while keeping `09` recessed Caryatid porch coffers dark!
  const isArchStone = v.mode === 'stone' || v.mode === 'poros' || v.mode === 'ashlar' || v.mode === 'mossyAshlar';
  const isArchExteriorBounce = isArchStone || v.mode === 'plaster' || v.mode === 'timber' || v.mode === 'terracotta';
  const isFineSoffit = variantName === 'parian' || variantName === 'pentelic' || variantName === 'polished';
  const porchSoffitDark = isFineSoffit
    ? smoothstep(float(0.35), float(0.85), nPertW.y.negate())
        .mul(smoothstep(float(3.40), float(4.55), positionLocal.y))
        .mul(outdoorAll)
    : float(0.0);
  if (isFineSoffit) {
    col = mix(col, col.mul(vec3(0.50, 0.47, 0.43)), porchSoffitDark.mul(0.90));
    aoFactor = clamp(aoFactor.mul(float(1.0).sub(porchSoffitDark.mul(0.42))), 0.16, 1.0);
  }
  if (v.mode === 'poros') {
    // Keep ALL shaded poros foundations/retaining walls warm buff-limestone (independent of BoxGeometry local Y)
    col = mix(col, col.mul(vec3(1.18, 1.06, 0.88)), inShadowSide.mul(outdoorAll).mul(0.72));
  }
  const downFace = clamp(nPertW.y.negate(), 0.0, 1.0);
  let warmMarbleBounce = col.mul(vec3(1.36, 1.04, 0.62))
    .mul(
      downFace.mul(isArchExteriorBounce ? 0.19 : 0.06).mul(float(1.0).sub(porchSoffitDark.mul(0.85)))
        .add(inShadowSide.mul(0.030))
    )
    .mul(SKY_UNIFORMS.dayFactor)
    .mul(aoFactor)
    .mul(outdoorAll);
  if (isArchExteriorBounce) {
    const hLocal = max(positionLocal.y, float(0.0));
    // Strongest warm sunlit-ground bounce in lower 0..3.8m, with a 0.44 mid-height floor so upper Lysikrates drum,
    // house walls, benches & `10` statue bases NEVER turn neutral grey in shadow!
    const groundProx = v.mode === 'poros'
      ? float(0.78)
      : mix(float(0.44), float(1.0), pow(float(1.0).sub(smoothstep(float(0.0), float(3.85), hLocal)), float(1.15)));
    // Vertical faces glancing/orthogonal to sun look straight onto sunlit cobbles/plaza right beneath them!
    const horizSunDot = dot(
      normalize(vec3(nPertW.x, float(0.0), nPertW.z).add(vec3(1e-4, 0.0, 0.0))),
      normalize(vec3(sunDir.x, float(0.0), sunDir.z).add(vec3(1e-4, 0.0, 0.0)))
    );
    const groundSunVis = mix(float(0.68), float(1.0), smoothstep(float(-0.85), float(0.30), horizSunDot));
    const bounceGain = isArchStone ? 0.32 : (v.mode === 'plaster' ? 0.34 : 0.20);
    const plazaWarmBounce = col.mul(vec3(1.46, 1.12, 0.66))
      .mul(groundProx.mul(groundSunVis).mul(bounceGain).mul(vertMask))
      .mul(inShadowSide.mul(0.86).add(0.14));
    // Subtle cool upper-sky gradient strictly high up (>3.8m) on fine stone temples only
    const upperCoolGrad = isArchStone && v.mode !== 'poros'
      ? smoothstep(float(3.80), float(8.20), hLocal)
      : float(0.0);
    const highCoolSky = col.mul(vec3(0.68, 0.84, 1.14))
      .mul(upperCoolGrad.mul(0.044).mul(vertMask))
      .mul(inShadowSide);
    warmMarbleBounce = warmMarbleBounce.add(
      plazaWarmBounce.add(highCoolSky).mul(SKY_UNIFORMS.dayFactor).mul(aoFactor).mul(outdoorAll)
    );
  }

  emissiveBoost = grazingCol.add(sssGlow).add(warmMarbleBounce);
  if (v.mode === 'karst') {
    emissiveBoost = emissiveBoost.add(col.mul(mix(float(0.022), float(0.044), upMask)).mul(aoFactor));
  }

  // Dynamic Mediterranean Rain & Wet-Stone Sheen (ultra-lean 4-node TSL for fast WebGPU shader compile;
  // full animated puddles & concentric raindrop ripples live in `athens_roads.js` on all streets & cobbles!)
  const wetHoriz = clamp(upMask.mul(0.88).add(vertMask.mul(0.32)), 0.0, 1.0).mul(WEATHER_UNIFORMS.wetness).mul(outdoorAll);
  col = mix(col, col.mul(vec3(0.54, 0.56, 0.60)), wetHoriz.mul(0.76));
  roughNode = mix(roughNode, clamp(roughNode.mul(0.38), 0.08, 0.42), wetHoriz);
  const wetFresnel = pow(clamp(float(1.0).sub(max(dot(nPertW, viewDir), float(0.0))), 0.0, 1.0), float(4.0));
  emissiveBoost = emissiveBoost.add(SKY_UNIFORMS.horizonColor.mul(wetFresnel.mul(wetHoriz).mul(0.32)).mul(SKY_UNIFORMS.dayFactor.mul(0.75).add(0.25)));

  // Rising wood-smoke soot plume above kiln/oven/hearth onto closed-interior stone chimneys & roof timbers (`04`/`05`/`06` ONLY!)
  let interiorHearthSoot = float(0.0);
  if (v.mode === 'timber' || v.mode === 'poros' || v.mode === 'stone' || v.mode === 'ashlar' || v.mode === 'mossyAshlar') {
    const toH = positionWorld.sub(INTERIOR_GI_UNIFORMS.hearthPos);
    const dHXZ = vec2(toH.x, toH.z).length();
    const dyH = toH.y;
    const sootWobble = fastWave3D(wp.mul(0.85).add(vec3(2.1, 0.5, 5.7)));
    const coneRad = float(0.95).add(max(dyH, float(0.0)).mul(0.58));
    const radialPlume = float(1.0).sub(smoothstep(coneRad.mul(0.22), coneRad.add(sootWobble.mul(0.55)), dHXZ));
    const climbMask = smoothstep(float(0.20), float(1.35), dyH.add(sootWobble.sub(0.5).mul(0.35)));
    interiorHearthSoot = clamp(
      radialPlume.mul(climbMask).mul(float(0.68).add(sootWobble.mul(0.32))).mul(INTERIOR_GI_UNIFORMS.roofEnclosed).mul(0.86),
      0.0,
      0.82
    );
    col = mix(col, mix(color(0x181411), color(0x2b241f), sootWobble), interiorHearthSoot);
    roughNode = clamp(roughNode.add(interiorHearthSoot.mul(0.14)), 0.16, 0.98);
    aoFactor = clamp(aoFactor.mul(float(1.0).sub(interiorHearthSoot.mul(0.24))), 0.18, 1.0);
  }

  // Room-bounded interior radiosity GI (red dado floor bleed in 03, warm hearth/floor upward bounce on timber beams, smooth 3D corner AO)
  const roomGI = evalInteriorSpatialGI(positionWorld, nPertW, col, aoFactor, {
    isTimber: v.mode === 'timber',
    sootSuppress: interiorHearthSoot,
  });
  aoFactor = clamp(aoFactor.mul(roomGI.cornerMult), 0.18, 1.0);
  col = col.mul(mix(float(1.0), roomGI.cornerMult, float(0.28)));
  emissiveBoost = emissiveBoost.add(roomGI.giAdd);

  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  mat.colorNode = col;
  mat.roughnessNode = roughNode;
  mat.aoNode = aoFactor;
  mat.emissiveNode = emissiveBoost;

  _cache.set(cacheKey, mat);
  return mat;
}

/** Convenience helper: museum-grade 4K terracotta barrel-tile roof WebGPU TSL material (`clay_roof_tiles_03`). */
export function terracottaRoofMaterial(o = {}) {
  return marbleMaterial({ ...o, variant: 'terracotta' });
}

/** Alias for terracottaRoofMaterial: crisp overlapping Mediterranean barrel roof tiles. */
export function roofTileMaterial(o = {}) {
  return marbleMaterial({ ...o, variant: 'terracotta' });
}

/** Convenience helper: photographic 4K/2K weathered Attic lime-plaster stucco wall WebGPU TSL material. */
export function plasterWallMaterial(o = {}) {
  return marbleMaterial({ ...o, variant: 'mudbrick' });
}

/** Convenience helper: weathered Mediterranean plaster spalling to reveal real 4K stone masonry blocks underneath. */
export function spallingPlasterMaterial(o = {}) {
  return marbleMaterial({ ...o, variant: 'spallingPlaster' });
}

/** Convenience helper: spalling Attic plaster exposing aged fired brick & rubble (`plaster_brick_01` + 4K `plastered_stone_wall`). */
export function plasterBrickMaterial(o = {}) {
  return marbleMaterial({ ...o, variant: 'plasterBrick' });
}

/** Convenience helper: deeply shadowed 4K dressed & rubble stone masonry wall (`old_stone_wall_02` + `rustic_stone_wall_02`). */
export function ashlarWallMaterial(o = {}) {
  return marbleMaterial({ ...o, variant: 'ashlarWall' });
}

/** Convenience helper: mossy damp weathered stone masonry wall (`mossy_stone_wall` + 4K `old_stone_wall_02`). */
export function mossyAshlarMaterial(o = {}) {
  return marbleMaterial({ ...o, variant: 'mossyAshlar' });
}

/** Convenience helper: 4K high-contrast worn ancient stone flagstone paving (`cobblestone_floor_03` + `cobblestone_floor_04`). */
export function flagstoneMaterial(o = {}) {
  return marbleMaterial({ ...o, variant: 'flagstone' });
}

/** Convenience helper: classical warm kiln-fired terracotta floor tiles (`terracotta_floor_tiles`). */
export function terracottaFloorMaterial(o = {}) {
  return marbleMaterial({ ...o, variant: 'terracottaFloor' });
}

/**
 * Exact continuous 6x5 Classical Greek Key (Meander) pattern in TSL.
 * `s` = coordinate along the band (1.0 = one full meander repeat); `t` = coordinate across the band in [0, 1].
 * Returns 1.0 on the fret stroke, 0.0 on the ground (with 1-row margin at t=0 and t=1).
 */
function greekKeyPattern(s, t) {
  const u = floor(fract(s).mul(6.0));
  const v = floor(clamp(t, 0.0, 0.9999).mul(7.0));
  const inR = (val, lo, hi) => step(float(lo - 0.1), val).mul(step(val, float(hi + 0.1)));
  const r4 = inR(v, 5, 5).mul(max(inR(u, 0, 3), inR(u, 5, 5)));
  const r3 = inR(v, 4, 4).mul(max(inR(u, 3, 3), inR(u, 5, 5)));
  const r2 = inR(v, 3, 3).mul(max(inR(u, 1, 3), inR(u, 5, 5)));
  const r1 = inR(v, 2, 2).mul(max(inR(u, 1, 1), inR(u, 5, 5)));
  const r0 = inR(v, 1, 1).mul(inR(u, 1, 5));
  return clamp(r0.add(r1).add(r2).add(r3).add(r4), 0.0, 1.0);
}

/**
 * Museum-grade Classical Attic River-Pebble Mosaic Floor (5th–4th c. BCE Olynthos / Athens Andron style).
 * Renders individual ~3cm rounded river pebbles with analytical 3D dome normals, recessed lime-mortar grout,
 * double-band Classical Greek Key meander border framing the room perimeter, and a central circular
 * wave-scroll & 8-petal Attic rosette medallion in warm Pentelic ivory, charcoal-slate, terracotta-ochre
 * & Aegean blue-grey pebbles with foot-worn satin specular sheen.
 * Strictly 3 texture bindings (`marble_01` micro-grain) — WebGPU-safe and fast!
 */
export function atticMosaicFloorMaterial(o = {}) {
  const roomW = Number(o.roomW ?? o.width ?? 8.0);
  const roomD = Number(o.roomD ?? o.depth ?? 6.0);
  const borderWidth = Number(o.borderWidth ?? 0.62);
  const side = o.side ?? THREE.FrontSide;
  const seed = Number(o.seed ?? 0);
  const petals = o.petals===6 ? 6 : 8;
  const cacheKey = `atticMosaic:${roomW.toFixed(2)}x${roomD.toFixed(2)}:${borderWidth.toFixed(2)}:${side}:${Math.round(seed * 10)}:${petals}`;
  if (_cache.has(cacheKey)) return _cache.get(cacheKey);

  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.42,
    metalness: 0.0,
    side,
  });
  mat.name = `attic-mosaic:${roomW.toFixed(1)}x${roomD.toFixed(1)}`;
  declareFinish(mat,{kind:'paving'});

  const stonePbr = getNodePbrSet('marble_01'); // 3 bindings only (map, armMap, normalMap)
  const wp = positionWorld;
  const nW = normalize(normalWorld);
  const sunDir = SKY_UNIFORMS.sunDir;
  const viewDir = normalize(cameraPosition.sub(wp));
  const dist = cameraPosition.sub(wp).length();
  const fHi = float(1.0).sub(smoothstep(float(8.0), float(26.0), dist));
  const fMid = float(1.0).sub(smoothstep(float(20.0), float(75.0), dist));

  // Metric room-centered coordinates from standard BoxGeometry/PlaneGeometry top-face UVs
  const uvNode = uv();
  const px = uvNode.x.sub(0.5).mul(float(roomW));
  const pz = uvNode.y.sub(0.5).mul(float(roomD));
  const halfW = float(roomW * 0.5);
  const halfD = float(roomD * 0.5);

  // Ultra-fast 2x2 jittered river-pebble Voronoi tessellation (4 taps vs 9 -> 2.25x faster in Nikias Andron!)
  // Using p0 = floor(pGrid - 0.5) with jitter <= 0.56 guarantees the closest pebble lies strictly inside the 2x2 block!
  const pebScale = float(31.0);
  const pGrid = vec2(px, pz).mul(pebScale).add(vec2(float(seed * 3.7), float(seed * 5.1)));
  const p0 = floor(pGrid.sub(0.5));
  const fp = pGrid.sub(p0);
  const jitter = float(0.56);

  let f1 = float(8.0);
  let f2 = float(8.0);
  let bestCell = p0;
  let bestCenter = p0;
  let bestDiff = vec2(0.0, 0.0);

  for (let dy = 0; dy <= 1; dy++) {
    for (let dx = 0; dx <= 1; dx++) {
      const nb = vec2(float(dx), float(dy));
      const cell = p0.add(nb);
      const rnd = vec2(
        hash21(cell.x, cell.y),
        hash21(cell.x.add(37.3), cell.y.add(19.1))
      );
      const off = rnd.sub(0.5).mul(jitter).add(0.5);
      const pt = nb.add(off);
      const diff = pt.sub(fp);
      const d = sqrt(max(dot(diff, diff), float(1e-6)));
      const closer = d.lessThan(f1);
      f2 = select(closer, f1, min(f2, d));
      f1 = select(closer, d, f1);
      bestCell = select(closer, cell, bestCell);
      bestCenter = select(closer, cell.add(off), bestCenter);
      bestDiff = select(closer, diff, bestDiff);
    }
  }

  const pebEdge = max(f2.sub(f1), float(0.0));
  const pebHashA = hash21(bestCell.x, bestCell.y);
  const pebHashB = hash21(bestCell.x.add(71.3), bestCell.y.add(43.7));
  // Smooth anti-aliased pebble vs lime-mortar grout mask
  const groutMask = float(1.0).sub(smoothstep(float(0.055), float(0.185), pebEdge)).mul(fHi);
  const pebbleBody = float(1.0).sub(groutMask);

  // Snap motif evaluation to each pebble's center so EVERY river pebble holds one crisp natural color!
  const pebWorld = bestCenter.sub(vec2(float(seed * 3.7), float(seed * 5.1))).div(pebScale);
  const mx = mix(px, pebWorld.x, fHi);
  const mz = mix(pz, pebWorld.y, fHi);

  // Distance inward from room perimeter walls
  const dX = max(halfW.sub(abs(mx)), float(0.0));
  const dZ = max(halfD.sub(abs(mz)), float(0.0));
  const distWall = min(dX, dZ);
  const bw = float(borderWidth);

  // Classical Attic Pebble Palette (calibrated for AgX WebGPU)
  const ivoryPeb = color(0xdfd4be);       // Warm Pentelic cream-ivory river marble
  const sandPeb = color(0xcabca0);        // Warm honey-sand river pebble
  const slatePeb = color(0x282d35);       // Deep Attic charcoal-slate river pebble
  const terraPeb = color(0xa24a32);       // Terracotta-ochre burnt-sienna pebble
  const aegeanPeb = color(0x3e5c72);      // Muted Aegean blue-grey river pebble
  const goldOchrePeb = color(0xc99642);   // Warm Attic ochre-gold central boss pebble
  const groutCol = color(0x8e8371);       // Lime-pozzolana recessed mortar grout

  // Start with warm ivory river-pebble field subtly variegated with honey-sand tones
  let motifCol = mix(ivoryPeb, sandPeb, smoothstep(0.25, 0.85, pebHashB).mul(0.32));

  // Subtle diamond tessera accent dots across the open ivory field
  const fldGrid = abs(fract(vec2(mx, mz).mul(1.25)).sub(0.5));
  const fldDiamond = step(fldGrid.x.add(fldGrid.y), float(0.14)).mul(step(bw.add(0.16), distWall));
  motifCol = mix(motifCol, mix(aegeanPeb, slatePeb, float(0.45)), fldDiamond.mul(0.55));

  // Perimeter double-band framing + TRUE CLASSICAL GREEK KEY MEANDER BORDER
  const outerFillet = step(bw.mul(0.16), distWall).mul(step(distWall, bw.mul(0.26)));
  const inKeyBand = step(bw.mul(0.26), distWall).mul(step(distWall, bw.mul(0.78)));
  const innerFillet = step(bw.mul(0.78), distWall).mul(step(distWall, bw.mul(0.88)));
  const terraAccent = step(bw.mul(0.92), distWall).mul(step(distWall, bw.mul(1.02)));

  // Along-perimeter coordinate `sKey` and across-band `tKey` in [0, 1]
  const sKey = select(dX.lessThan(dZ), mz, mx).div(max(bw.mul(0.52), float(0.22)));
  const tKey = clamp(distWall.sub(bw.mul(0.26)).div(max(bw.mul(0.52), float(0.10))), 0.0, 1.0);
  const keyFret = greekKeyPattern(sKey, tKey).mul(inKeyBand);

  // Fill meander band ground with clean pale ivory, then lay slate-charcoal fret & fillets
  motifCol = mix(motifCol, ivoryPeb, inKeyBand);
  motifCol = mix(motifCol, slatePeb, clamp(outerFillet.add(innerFillet).add(keyFret), 0.0, 1.0));
  motifCol = mix(motifCol, terraPeb, terraAccent);

  // CENTRAL CIRCULAR ATTIC ROSETTE & WAVE-SCROLL MEDALLION (scales cleanly to room size!)
  const rad = sqrt(mx.mul(mx).add(mz.mul(mz)));
  const medR = float(Math.max(0.95, Math.min(roomW, roomD) * 0.28));
  const rNorm = rad.div(medR);
  const ang = atan(mz, mx);

  // Medallion outer slate frame ring (0.92..1.00) & Aegean wave-scroll ring (0.72..0.92)
  const inMed = step(rNorm, float(1.0));
  const medOuterRing = step(float(0.92), rNorm).mul(inMed);
  const medWaveBand = step(float(0.70), rNorm).mul(step(rNorm, float(0.92)));
  const medInnerRing = step(float(0.64), rNorm).mul(step(rNorm, float(0.70)));
  const medCoreField = step(rNorm, float(0.64));

  // Running wave-scroll (Vitruvian scroll) ring around the central rosette
  const waveT = rNorm.sub(0.70).div(0.22);
  const waveCurve = sin(ang.mul(12.0).add(waveT.mul(2.4))).mul(0.32).add(0.50);
  const waveFill = step(waveT, waveCurve).mul(medWaveBand);

  // Switch pebble colours in the valleys between petals. The six-lobed
  // rosette uses ochre in place of the red of the eight-lobed version.
  const petalOuter = float(0.40).add(cos(ang.mul(petals)).mul(0.18));
  const inPetal = step(rNorm, petalOuter).mul(step(float(0.16), rNorm)).mul(medCoreField);
  const petalBorder = step(abs(rNorm.sub(petalOuter)), float(0.036)).mul(step(float(0.16), rNorm)).mul(medCoreField);
  const petalAlt = step(float(0.0), cos(ang.mul(petals*.5)));
  const petalCol = mix(petals===6?goldOchrePeb:terraPeb, aegeanPeb, petalAlt.mul(0.82));
  const innerBossRing = step(float(0.13), rNorm).mul(step(rNorm, float(0.18)));
  const centerBoss = step(rNorm, float(0.13));

  motifCol = mix(motifCol, ivoryPeb, inMed);
  motifCol = mix(motifCol, mix(aegeanPeb, slatePeb, float(0.35)), waveFill);
  motifCol = mix(motifCol, slatePeb, clamp(medOuterRing.add(medInnerRing), 0.0, 1.0));
  motifCol = mix(motifCol, petalCol, inPetal);
  motifCol = mix(motifCol, slatePeb, clamp(petalBorder.add(innerBossRing), 0.0, 1.0));
  motifCol = mix(motifCol, goldOchrePeb, centerBoss);

  // Individual natural river-pebble mineral tone variation + subtle marble_01 stone grain
  const stoneUV = vec2(px, pz).mul(float(1.65));
  const pbrDiff = texture(stonePbr.map, stoneUV).rgb;
  const pbrArm = texture(stonePbr.armMap, stoneUV).rgb;
  const pbrTn = texture(stonePbr.normalMap, stoneUV).xy.mul(2.0).sub(1.0);
  const stoneLum = clamp(dot(pbrDiff, vec3(0.299, 0.587, 0.114)).div(float(0.365)), 0.78, 1.22);

  const pebToneVar = float(0.88).add(pebHashA.mul(0.22));
  let col = motifCol.mul(pebToneVar).mul(mix(float(1.0), stoneLum, float(0.45)));
  // Recessed lime-mortar grout between pebbles
  col = mix(col, groutCol.mul(float(0.82).add(stoneLum.mul(0.18))), groutMask.mul(0.92));
  // Side edges of raised mosaic platforms render as clean carved Pentelic marble curbing
  const isTopFace = smoothstep(float(0.45), float(0.78), abs(nW.y));
  col = mix(ivoryPeb.mul(0.88).mul(mix(float(1.0), stoneLum, float(0.55))), col, isTopFace);

  // Subtle foot-traffic patina & room perimeter wall-contact dust/AO
  const wallAoMask = float(1.0).sub(smoothstep(float(0.0), float(0.55), distWall));
  const footWear = float(1.0).sub(smoothstep(float(0.35), float(1.10), rNorm));
  col = col.mul(float(1.0).sub(wallAoMask.mul(0.22)));
  col = col.mul(mix(float(0.68), float(1.05), pebbleBody));

  // Tactile foot-worn satin specular sheen on river-pebble crowns (0.28..0.44) vs dead-matte grout (0.92)
  const pebCrown = clamp(float(1.0).sub(f1.mul(1.45)), 0.0, 1.0).mul(pebbleBody);
  const roughNode = clamp(
    mix(float(0.46), float(0.30), pebCrown.mul(float(0.65).add(footWear.mul(0.35))))
      .add(groutMask.mul(0.52))
      .add(pebHashB.sub(0.5).mul(0.08))
      .add(pbrArm.g.sub(0.5).mul(0.12)),
    0.24,
    0.96
  );

  // Analytical 3D spherical river-pebble dome normal from exact Voronoi center offset + fine marble normal!
  const domeTilt = bestDiff.negate().mul(float(0.62)).mul(pebbleBody).mul(fHi);
  const normalDeltaW = vec3(domeTilt.x, float(0.0), domeTilt.y)
    .add(vec3(pbrTn.x, float(0.0), pbrTn.y).mul(0.22).mul(fMid));
  const nPertW = perturbWorldNormal(nW, normalDeltaW, 0.65);

  const aoFactor = clamp(
    mix(float(0.48), float(1.0), pebbleBody)
      .mul(float(1.0).sub(wallAoMask.mul(0.30)))
      .mul(mix(float(0.78), float(1.0), pbrArm.r)),
    0.24,
    1.0
  );

  // Soft satin Fresnel grazing highlight & warm interior bounce
  const ndotv = clamp(dot(nPertW, viewDir), 0.0, 1.0);
  const fresnel = pow(float(1.0).sub(ndotv), float(3.4));
  const halfVec = normalize(sunDir.add(viewDir));
  const ndoth = clamp(dot(nPertW, halfVec), 0.0, 1.0);
  const satinSheen = SKY_UNIFORMS.sunColor.mul(pow(ndoth, float(38.0)).mul(0.42).add(fresnel.mul(0.18)))
    .mul(pebCrown).mul(aoFactor).mul(0.32);
  const warmBounce = col.mul(vec3(1.16, 0.96, 0.72)).mul(0.048).mul(aoFactor);
  const mosaicGI = evalInteriorSpatialGI(positionWorld, nPertW, col, aoFactor);
  const finalMosaicAo = clamp(aoFactor.mul(mosaicGI.cornerMult), 0.20, 1.0);
  const finalMosaicCol = col.mul(mix(float(1.0), mosaicGI.cornerMult, float(0.24)));

  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  mat.colorNode = finalMosaicCol;
  mat.roughnessNode = roughNode;
  mat.aoNode = finalMosaicAo;
  mat.emissiveNode = satinSheen.add(warmBounce).add(mosaicGI.giAdd);

  _cache.set(cacheKey, mat);
  return mat;
}

/**
 * Authentic 5th-c. Classical Greek Interior Fresco Wall Material:
 * - Lower Dado (`0.0..dadoH`, default `1.05m`): Deep velvety Pompeian/Attic red *buon fresco* with
 *   subtle orthostate panel frames, burnished lime-fresco satin sheen & dark plinth skirting.
 * - Molded Frieze Band (`1.05..1.25m`): Carved/painted cream-and-ochre molding with true Classical
 *   Greek Key Meander motif & analytical relief bevels.
 * - Upper Wall (`1.25m..wallH`): Luminous hand-troweled ivory-cream lime plaster (`beige_wall_001` +
 *   `clay_plaster`, ZERO stone polka dots!) with subtle upper rail band, realistic ceiling-corner AO
 *   darkening & warm hearth/courtyard bounce light response.
 * Strictly 6 texture bindings (well under WebGPU's 10-binding limit).
 */
export function classicalFrescoWallMaterial(o = {}) {
  const dadoHex = o.dadoTint ?? o.dadoColor ?? 0x7c261e;
  const upperHex = o.upperTint ?? o.upperColor ?? o.tint ?? 0xeae0cc;
  const friezeHex = o.friezeOchre ?? 0xc89340;
  const dadoH = Number(o.dadoH ?? 1.05);
  const friezeH = Number(o.friezeH ?? 0.20);
  const wallH = Number(o.wallH ?? o.height ?? 4.3);
  const yOffset = Number(o.yOffset ?? 0.0);
  const side = o.side ?? THREE.FrontSide;
  const seed = Number(o.seed ?? 0);
  const cacheKey = `fresco:${dadoHex}:${upperHex}:${friezeHex}:${dadoH.toFixed(2)}:${friezeH.toFixed(2)}:${wallH.toFixed(2)}:${yOffset.toFixed(2)}:${side}:${Math.round(seed * 10)}`;
  if (_cache.has(cacheKey)) return _cache.get(cacheKey);

  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.72,
    metalness: 0.0,
    side,
  });
  mat.name = `classical-fresco:${dadoHex.toString(16)}`;
  declareFinish(mat, { kind: 'plaster', variant: 'fresco', dado: dadoHex });

  const clayPbr = getNodePbrSet('clay_plaster'); // Lean 3 bindings with authentic hand-troweled lime/clay plaster normal relief!

  const wp = positionWorld.add(vec3(float(seed * 11.3), float(0.0), float(seed * 6.7)));
  const nW = side === THREE.DoubleSide
    ? normalize(normalView.transformNormalByInverseViewMatrix(cameraViewMatrix))
    : normalize(normalWorld);
  const dist = cameraPosition.sub(positionWorld).length();
  const fHi = float(1.0).sub(smoothstep(float(12.0), float(45.0), dist));
  const fMid = float(1.0).sub(smoothstep(float(35.0), float(120.0), dist));

  // Lean 1-Simplex + zero-Simplex mid-wave + 3-fetch smooth hand-floated plaster (4.6x fewer fetches vs R4, ZERO cave popcorn!)
  const nMacro = mx_noise_float(wp.mul(0.18)).mul(0.5).add(0.5);
  const nMid = fastWave3D(wp.mul(0.68).add(vec3(5.2, 1.9, 8.4))).mul(0.65).add(nMacro.mul(0.35));

  // Gentle hand-floated plaster undulation (`03` courtyard upper limewash — ZERO popcorn bump!)
  const triLime = sampleDominantPlanarPbr(clayPbr, wp, nW, 0.24, 0.58);
  const wallTanW = normalize(vec3(nW.z, float(0.0), nW.x.negate()).add(vec3(1e-5, 0.0, 0.0)));
  const wallS = dot(wp, wallTanW);
  const limeLum = dot(triLime.diff, vec3(0.299, 0.587, 0.114));
  const plasterGrain = clamp(limeLum.div(float(0.1154)), 0.78, 1.22);

  // Floor-relative height `yRel` + subtle organic plaster waviness breaking razor-straight vector lines!
  const yRel = positionLocal.y.sub(float(yOffset));
  const vertMask = float(1.0).sub(abs(nW.y));
  const aaY = max(fwidth(yRel), float(0.002));
  const brushWarp = fastWave3D(vec3(wallS.mul(1.85), yRel.mul(2.6), wp.z.mul(1.35))).sub(0.5);
  const yPainted = yRel.add(nMid.sub(0.5).mul(0.016)).add(brushWarp.mul(0.009));
  const sPainted = wallS.add(nMid.sub(0.5).mul(0.018)).add(brushWarp.mul(0.010));

  const dH = float(dadoH);
  const fH = float(friezeH);
  const wH = float(wallH);
  const friezeTop = dH.add(fH);

  // Smooth organically-edged fresco band masks
  const isDado = float(1.0).sub(smoothstep(dH.sub(aaY.mul(1.6)), dH.add(aaY.mul(1.6)), yPainted));
  const isUpper = smoothstep(friezeTop.sub(aaY.mul(1.6)), friezeTop.add(aaY.mul(1.6)), yPainted);
  const isFrieze = clamp(float(1.0).sub(isDado).sub(isUpper), 0.0, 1.0);

  // 1. LOWER DADO (0..dadoH): Aged 406 BCE mineral-pigment cinnabar/madder buon fresco!
  //    Mottled hand-brushed pigment density, ochre bleed, lower 0..0.52m rub-wear & pale lime efflorescence,
  //    and organically abraded painted orthostate panel borders (NEVER flat MS-Paint vector rectangles!)
  const dadoBase = color(dadoHex);
  const brushStroke = fastWave3D(vec3(wallS.mul(0.95), yRel.mul(4.2), wp.z.mul(0.95)));
  const pigmentDensity = clamp(nMacro.mul(0.45).add(nMid.mul(0.32)).add(brushStroke.mul(0.23)), 0.0, 1.0);
  const dadoDeep = dadoBase.mul(vec3(0.76, 0.72, 0.70));
  const dadoOchreBleed = mix(dadoBase.mul(vec3(1.16, 0.96, 0.74)), color(0x9b5a34), float(0.34));
  let dadoPigment = mix(dadoDeep, dadoBase, smoothstep(0.18, 0.58, pigmentDensity));
  dadoPigment = mix(dadoPigment, dadoOchreBleed, smoothstep(0.56, 0.88, nMacro.mul(0.55).add(brushStroke.mul(0.45))).mul(0.52));

  const plinthMask = float(1.0).sub(smoothstep(float(0.10), float(0.15), yPainted));
  // Organic hand-painted panel frames with brush-fade & plaster breakthrough (broken/aged, never razor vector!)
  const panelU = fract(sPainted.div(1.45));
  const panelV = clamp(yPainted.sub(0.14).div(max(dH.sub(0.18), float(0.2))), 0.0, 1.0);
  const pxEdge = min(panelU, float(1.0).sub(panelU));
  const pyEdge = min(panelV, float(1.0).sub(panelV));
  const lineFade = smoothstep(0.18, 0.78, nMid.mul(0.55).add(brushStroke.mul(0.45)));
  const panelFrameLine = max(
    step(float(0.044), pxEdge).mul(step(pxEdge, float(0.062))).mul(step(float(0.07), pyEdge)),
    step(float(0.065), pyEdge).mul(step(pyEdge, float(0.090))).mul(step(float(0.044), pxEdge))
  ).mul(float(1.0).sub(plinthMask)).mul(float(0.34).add(lineFade.mul(0.54)));

  let dadoCol = dadoPigment.mul(float(0.86).add(nMid.mul(0.20))).mul(mix(float(1.0), plasterGrain, float(0.78)));
  dadoCol = mix(dadoCol, dadoBase.mul(vec3(0.52, 0.45, 0.40)), plinthMask.mul(0.74));
  dadoCol = mix(dadoCol, color(0xd2bc92).mul(mix(float(1.0), plasterGrain, float(0.55))), panelFrameLine.mul(0.56));

  // Lower 0..0.52m dusty hand-rubbing wear, pale chalky lime efflorescence & rising damp grime!
  const lowerWearBand = float(1.0).sub(smoothstep(float(0.04), float(0.52), max(yRel, float(0.0))));
  const rubWear = lowerWearBand.mul(smoothstep(0.32, 0.78, nMid.mul(0.55).add(brushStroke.mul(0.45))));
  const efflorSalt = lowerWearBand.mul(smoothstep(0.52, 0.84, nMacro.mul(0.50).add(nMid.mul(0.50))));
  const baseScuff = float(1.0).sub(smoothstep(float(0.0), float(0.24), max(yRel, float(0.0))));
  dadoCol = mix(dadoCol, color(0xb79a7e).mul(mix(float(1.0), plasterGrain, float(0.65))), rubWear.mul(0.38));
  dadoCol = mix(dadoCol, color(0xd0c2a8), efflorSalt.mul(0.34));
  dadoCol = mix(dadoCol, dadoCol.mul(vec3(0.66, 0.60, 0.54)), baseScuff.mul(smoothstep(0.24, 0.74, nMid)).mul(0.46));

  // 2. MOLDED FRIEZE BAND (dadoH..dadoH+friezeH): Aged carved cream fillets + hand-painted Greek Key Meander!
  const fT = clamp(yPainted.sub(dH).div(max(fH, float(0.05))), 0.0, 1.0);
  const lowerFillet = float(1.0).sub(smoothstep(float(0.13), float(0.17), fT));
  const upperFillet = smoothstep(float(0.83), float(0.87), fT);
  const keyBandMask = clamp(float(1.0).sub(lowerFillet).sub(upperFillet), 0.0, 1.0);
  const keyT = clamp(fT.sub(0.15).div(0.70), 0.0, 1.0);
  const wallKey = greekKeyPattern(sPainted.div(max(fH.mul(0.95), float(0.15))), keyT)
    .mul(keyBandMask)
    .mul(float(0.58).add(lineFade.mul(0.42)));

  const creamFrieze = color(0xdccdb0).mul(mix(float(1.0), plasterGrain, float(0.74)));
  const ochreBand = color(friezeHex).mul(mix(float(1.0), plasterGrain, float(0.72)));
  const keyInk = color(0x3a2b22);
  let friezeCol = mix(creamFrieze, ochreBand, keyBandMask.mul(0.38));
  friezeCol = mix(friezeCol, mix(keyInk, dadoBase.mul(0.72), float(0.35)), wallKey.mul(0.78));
  friezeCol = friezeCol.mul(float(0.88).add(nMacro.mul(0.18)));
  const friezeUndercut = smoothstep(float(0.76), float(0.84), fT).mul(float(1.0).sub(upperFillet)).mul(0.30);
  friezeCol = friezeCol.mul(float(1.0).sub(friezeUndercut));

  // 3. UPPER HAND-TROWELED AGED LIME PLASTER (dadoH+friezeH..wallH)
  //    Kills flat uniform cream in `03` Andron with ±7% 1–3m limewash mottling,
  //    warm lower-wall floor/hearth indirect radiosity bounce, and rising smoke/cornice shadow (ZERO cable lines!)
  const upperBase = color(upperHex).mul(vec3(0.82, 0.79, 0.74));
  const upperCloud = smoothstep(0.18, 0.82, nMid.mul(0.46).add(nMacro.mul(0.36)).add(brushStroke.mul(0.18)));
  const plasterStain = smoothstep(0.40, 0.84, nMacro.mul(0.58).add(float(1.0).sub(nMid).mul(0.42)));
  let upperCol = upperBase.mul(mix(float(1.0), plasterGrain, float(0.94)));
  upperCol = mix(upperCol.mul(vec3(0.84, 0.80, 0.75)), upperCol.mul(vec3(1.11, 1.07, 1.01)), upperCloud);
  upperCol = mix(upperCol, mix(upperCol, color(0xbca076), float(0.44)), plasterStain.mul(0.48));

  // Aged Pompeian-red & ochre upper picture-rail trim band near ceiling (`wallH - 0.40m .. wallH - 0.29m`)
  const railBand = step(wH.sub(0.40), yPainted).mul(step(yPainted, wH.sub(0.32)));
  const railOchre = step(wH.sub(0.32), yPainted).mul(step(yPainted, wH.sub(0.29)));
  upperCol = mix(upperCol, dadoBase.mul(0.82), railBand.mul(float(0.48).add(lineFade.mul(0.30))));
  upperCol = mix(upperCol, color(friezeHex).mul(0.90), railOchre.mul(float(0.46).add(lineFade.mul(0.28))));

  // Authentic wood-smoke & oil-lamp soot gradient rising organically toward upper walls & cedar rafters!
  const smokePlume = fastWave3D(vec3(wallS.mul(0.75), yRel.mul(0.28), wp.z.mul(0.75)));
  const smokeHeight = smoothstep(wH.sub(1.75), wH.sub(0.05), yRel.add(smokePlume.sub(0.5).mul(0.42)));
  const smokeSootMask = clamp(smokeHeight.mul(float(0.55).add(smokePlume.mul(0.45))), 0.0, 0.85);
  upperCol = mix(upperCol, upperCol.mul(vec3(0.58, 0.53, 0.47)), smokeSootMask.mul(0.58));

  // Subtle courtyard eave/beam-end drip-stains & vertical corner under-plaster wear on `03` upper limewash (<=12%!)
  const cDripWarp = wallS.add(nMacro.sub(0.5).mul(1.3));
  const cDripCell = floor(cDripWarp.div(1.75));
  const cDripFrac = fract(cDripWarp.div(1.75));
  const cDripCenter = float(0.18).add(hash21(cDripCell, float(31.7)).mul(0.64));
  const cDripHas = step(float(0.45), hash21(cDripCell, float(57.3)));
  const cDripProf = float(1.0).sub(smoothstep(float(0.02), float(0.11), abs(cDripFrac.sub(cDripCenter))));
  const cDripTop = smoothstep(wH.sub(1.15), wH.sub(0.10), yRel);
  const cDripMask = cDripProf.mul(cDripHas).mul(cDripTop).mul(vertMask).mul(fMid);
  upperCol = mix(upperCol, upperCol.mul(vec3(0.86, 0.82, 0.76)), cDripMask.mul(0.82));

  const cCornerCurv = smoothstep(float(0.14), float(0.50), dFdx(nW).length().add(dFdy(nW).length()))
    .mul(vertMask)
    .mul(smoothstep(float(0.24), float(0.76), nMid))
    .mul(fHi);
  upperCol = mix(upperCol, upperCol.mul(vec3(0.88, 0.83, 0.76)), cCornerCurv.mul(0.74));

  // Combine zones seamlessly (vertical walls show full fresco; ceilings/soffits show smoke-warmed plaster)
  let col = dadoCol.mul(isDado).add(friezeCol.mul(isFrieze)).add(upperCol.mul(isUpper));
  col = mix(upperCol, col, smoothstep(float(0.35), float(0.65), vertMask));

  // Realistic interior floor-contact & ceiling-corner AO darkening + aged courtyard base-grime (`03`!)
  const floorContact = float(1.0).sub(smoothstep(float(0.0), float(0.46), max(yRel, float(0.0))));
  const baseGrimeWave = smoothstep(0.26, 0.78, nMacro.mul(0.55).add(nMid.mul(0.45))).mul(floorContact).mul(vertMask);
  const ceilingCornerAo = smoothstep(wH.sub(0.95), wH.sub(0.02), yRel);
  const underFriezeShadow = float(1.0).sub(smoothstep(float(0.0), float(0.06), abs(yRel.sub(dH.sub(0.02))))).mul(0.22);
  const pbrAo = triLime.ao;
  const aoFactor = clamp(
    mix(float(0.60), float(1.0), pbrAo)
      .mul(float(1.0).sub(floorContact.mul(0.32)))
      .mul(float(1.0).sub(ceilingCornerAo.mul(0.40)))
      .mul(float(1.0).sub(underFriezeShadow)),
    0.24,
    1.0
  );
  col = mix(col, col.mul(vec3(0.68, 0.63, 0.56)), baseGrimeWave.mul(0.42));
  col = col.mul(mix(float(0.70), float(1.05), pbrAo));
  col = col.mul(float(1.0).sub(ceilingCornerAo.mul(0.26))).mul(float(1.0).sub(floorContact.mul(0.20)));

  // Aged buon-fresco satin dado (0.56..0.78, rougher where rubbed/effloresced) vs matte hand-troweled upper plaster (0.78..0.96)
  const pbrRough = triLime.rough;
  const roughNode = clamp(
    mix(float(0.84), float(0.60), isDado.mul(vertMask))
      .add(pbrRough.sub(0.65).mul(0.28))
      .add(rubWear.mul(isDado).mul(0.22))
      .add(efflorSalt.mul(isDado).mul(0.20))
      .add(smokeSootMask.mul(0.12))
      .sub(isFrieze.mul(0.06)),
    0.50,
    0.97
  );

  // Analytical carved frieze molding bevel normal + gentle broad hand-floated plaster trowel undulation (ZERO popcorn!)
  const moldingTiltY = lowerFillet.mul(0.30).add(upperFillet.mul(0.34)).sub(friezeUndercut.mul(1.0)).mul(isFrieze).mul(vertMask);
  const cTrowelX = fastWave3D(vec3(wallS.mul(1.30).add(nMacro.mul(1.1)), yRel.mul(1.10), wp.z.mul(1.30))).sub(0.5);
  const cTrowelY = fastWave3D(vec3(wallS.mul(1.75).add(4.7), yRel.mul(1.45).add(1.9), wp.z.mul(1.75))).sub(0.5);
  const cTrowelDelta = wallTanW.mul(cTrowelX.mul(0.26)).add(vec3(float(0.0), cTrowelY.mul(0.22), float(0.0))).mul(vertMask);
  const normalDeltaW = triLime.normalDelta
    .add(cTrowelDelta)
    .add(vec3(float(0.0), moldingTiltY, float(0.0)))
    .mul(fMid);
  const nPertW = perturbWorldNormal(nW, normalDeltaW, 0.72);

  // Leap (b) Vertical Floor/Hearth-to-Ceiling Indirect Bounce GI Gradient:
  // Warm terracotta/mosaic floor bounce illuminates lower-to-mid shaded walls smoothly while upper ceiling corners fall off naturally!
  const sunDir = SKY_UNIFORMS.sunDir;
  const inShadow = float(1.0).sub(smoothstep(float(-0.20), float(0.38), dot(nPertW, sunDir)));
  const floorBounceGrad = float(1.0).sub(smoothstep(float(0.15), float(2.45), max(yRel, float(0.0))));
  const midBounceGlow = smoothstep(float(0.05), float(0.95), yRel).mul(float(1.0).sub(smoothstep(float(1.60), float(3.40), yRel)));
  const warmInteriorBounce = col.mul(vec3(1.30, 0.95, 0.62))
    .mul(float(0.016).add(inShadow.mul(0.028)).add(floorBounceGrad.mul(0.042)).add(midBounceGlow.mul(0.022)))
    .mul(aoFactor);
  const frescoGI = evalInteriorSpatialGI(positionWorld, nPertW, col, aoFactor, { sootSuppress: smokeSootMask });
  const finalFrescoAo = clamp(aoFactor.mul(frescoGI.cornerMult), 0.20, 1.0);
  const finalFrescoCol = col.mul(mix(float(1.0), frescoGI.cornerMult, float(0.28)));

  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  mat.colorNode = finalFrescoCol;
  mat.roughnessNode = roughNode;
  mat.aoNode = finalFrescoAo;
  mat.emissiveNode = warmInteriorBounce.add(frescoGI.giAdd);

  _cache.set(cacheKey, mat);
  return mat;
}

/**
 * Authentic 406 BCE Compacted Beaten-Earth Floor Material for workshops, bakeries & taverns (`04`, `05`, `06`):
 * - Compacted grey-brown Attic clay (`stony_dirt_path`, lean 4 fetches / 3 bindings!)
 * - Organic foot-polished smooth traffic paths (`roughness 0.56..0.68`) vs matte gritty corners (`0.94..0.98`)
 * - Configurable ash/flour/clay-dust smears (`dustTint`, `dustAmount`) & spilled wine stains (`wineStains`)
 * - Scattered fine limestone grit speckles & deep room-perimeter / corner contact grime!
 */
export function beatenEarthFloorMaterial(o = {}) {
  const baseHex = o.tint ?? 0x796c5b;
  const dustHex = o.dustTint ?? 0xb8ad98;
  const dustAmt = Number(o.dustAmount ?? 0.32);
  const wineAmt = Number(o.wineStains ?? 0.0);
  const ashAmt = Number(o.ashSmears ?? 0.35);
  const side = o.side ?? THREE.FrontSide;
  const seed = Number(o.seed ?? 0);
  const cacheKey = `beatenEarth:${baseHex}:${dustHex}:${dustAmt.toFixed(2)}:${wineAmt.toFixed(2)}:${ashAmt.toFixed(2)}:${side}:${Math.round(seed * 10)}`;
  if (_cache.has(cacheKey)) return _cache.get(cacheKey);

  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.88,
    metalness: 0.0,
    side,
  });
  mat.name = `beaten-earth:${baseHex.toString(16)}`;
  declareFinish(mat, { kind: 'earth', color: baseHex });

  const earthPbr = getNodePbrSet('stony_dirt_path'); // Lean 3 bindings, 4 fetches total!
  const wp = positionWorld.add(vec3(float(seed * 9.7), float(0.0), float(seed * 5.3)));
  const nW = normalize(normalWorld);
  const dist = cameraPosition.sub(positionWorld).length();
  const fMid = float(1.0).sub(smoothstep(float(30.0), float(110.0), dist));

  const nMacro = mx_noise_float(wp.mul(0.24)).mul(0.5).add(0.5);
  const nMid = fastWave3D(wp.mul(0.74).add(vec3(4.1, 1.3, 8.7))).mul(0.65).add(nMacro.mul(0.35));

  // Dual broader non-harmonic planar XZ sampling (4 fetches total -> smooth compacted earth, ZERO salt-and-pepper terrazzo!)
  const uvA = vec2(wp.x, wp.z).mul(float(0.32));
  const uvB = rotateUV(vec2(wp.x, wp.z), float(0.6428), float(0.7660)).mul(float(0.13)).add(vec2(5.7, 11.3));
  const diffA = texture(earthPbr.map, uvA).rgb;
  const armA = texture(earthPbr.armMap, uvA).rgb;
  const tnA = texture(earthPbr.normalMap, uvA).xy.mul(2.0).sub(1.0);
  const diffB = texture(earthPbr.map, uvB).rgb;

  // Tactile compacted clay grain (0.64..1.28 — rich packed earth micro-variation, ZERO white terrazzo confetti!)
  const lumA = dot(diffA, vec3(0.299, 0.587, 0.114));
  const lumB = dot(diffB, vec3(0.299, 0.587, 0.114));
  const grainSoft = clamp(mix(lumA, lumB, float(0.46)).div(float(0.056)), 0.64, 1.28);
  // Subtle embedded clay clods & terracotta grit specks (low-contrast warm clay/umber, NEVER white flecks!)
  const coarseGrit = smoothstep(float(1.12), float(1.34), clamp(lumB.div(float(0.056)), 0.0, 1.8))
    .mul(smoothstep(0.48, 0.84, nMid));
  const fineGritWave = fastWave3D(wp.mul(6.8).add(vec3(2.1, 0.0, 7.4)));
  const sherdSpeck = smoothstep(float(0.76), float(0.92), fineGritWave).mul(smoothstep(0.45, 0.82, nMid));

  // Compacted warm-ochre <-> cool-umber Attic clay substrate with crisp ±12% low-frequency mottling
  const baseClay = color(baseHex);
  const dampClay = baseClay.mul(vec3(0.64, 0.60, 0.54));
  const dryClay = baseClay.mul(vec3(1.20, 1.13, 1.03));
  const warmClayCloud = smoothstep(0.16, 0.84, nMacro.mul(0.64).add(nMid.mul(0.36)));
  let col = mix(dampClay, dryClay, warmClayCloud).mul(mix(float(1.0), grainSoft, float(0.66)));
  col = mix(col, baseClay.mul(vec3(0.80, 0.75, 0.68)), coarseGrit.mul(0.34));
  col = mix(col, color(0x8e5e44), sherdSpeck.mul(0.22)); // tiny crushed terracotta sherd grit trampled into workshop earth!

  // Darker foot-polished traffic paths winding across the center vs dusty matte perimeter walls
  const roomRad = vec2(positionLocal.x, positionLocal.z).length();
  const wallEdge = smoothstep(float(1.85), float(4.55), roomRad.add(nMid.sub(0.5).mul(1.25)));
  const pathWave = fastWave3D(wp.mul(0.48).add(vec3(2.3, 0.0, 6.1)));
  const footPath = smoothstep(0.28, 0.74, nMacro.mul(0.50).add(pathWave.mul(0.50))).mul(float(1.0).sub(wallEdge.mul(0.78)));
  col = mix(col, col.mul(vec3(0.76, 0.73, 0.68)), footPath.mul(0.46));

  // Soft translucent clay-slip / workshop spill stains across beaten earth (organic feathered, zero hard edges!)
  const slipField = fastWave3D(wp.mul(0.92).add(vec3(8.1, 0.0, 3.4))).mul(0.60).add(nMacro.mul(0.40));
  const slipStain = smoothstep(0.62, 0.86, slipField).mul(float(1.0).sub(wallEdge.mul(0.65)));
  col = mix(col, mix(col.mul(vec3(0.76, 0.74, 0.70)), color(0x8c8273), float(0.35)), slipStain.mul(0.34));

  // Broad soft ash smears (grey-charcoal wood-ash drifts near hearths/ovens/kilns)
  if (ashAmt > 0.01) {
    const ashMask = smoothstep(0.44, 0.84, float(1.0).sub(nMacro).mul(0.62).add(nMid.mul(0.38))).mul(float(ashAmt));
    col = mix(col, mix(color(0x46423d), color(0x767067), nMid), clamp(ashMask, 0.0, 0.54));
  }
  // Configurable broad workshop dust drifts (flour in 05 bakery, ochre clay dust in 04 pottery, straw-dust in 06 tavern)
  if (dustAmt > 0.01) {
    const dustMask = smoothstep(0.42, 0.84, nMacro.mul(0.58).add(pathWave.mul(0.42))).mul(float(dustAmt));
    col = mix(col, color(dustHex).mul(vec3(0.92, 0.90, 0.86)), clamp(dustMask, 0.0, 0.50));
  }
  // Subtle damp-earth darkening where tavern drinks spill (neutral earth tone — ZERO red/crimson blotch!)
  if (wineAmt > 0.01) {
    const stainField = sin(wp.x.mul(1.45).add(nMacro.mul(3.6))).mul(cos(wp.z.mul(1.65).sub(nMid.mul(3.2)))).mul(0.5).add(0.5);
    const wineMask = smoothstep(0.72, 0.92, stainField).mul(float(1.0).sub(wallEdge.mul(0.5))).mul(float(wineAmt));
    col = mix(col, col.mul(vec3(0.84, 0.81, 0.78)), clamp(wineMask.mul(0.24), 0.0, 0.18));
  }

  // Deep room-perimeter & corner dark damp grime
  col = mix(col, col.mul(vec3(0.50, 0.46, 0.42)), wallEdge.mul(0.62));
  col = col.mul(mix(float(0.72), float(1.06), armA.r));

  // Calibrated roughness 0.75..0.95: darker foot-polished clay paths (0.75..0.81) vs gritty dusty edges (0.92..0.95)
  const roughNode = clamp(
    mix(float(0.92), armA.g.mul(0.24).add(0.72), float(0.55))
      .sub(footPath.mul(0.16))
      .sub(slipStain.mul(0.08))
      .add(wallEdge.mul(0.08)),
    0.75,
    0.95
  );
  const aoFactor = clamp(mix(float(0.58), float(1.0), armA.r).mul(float(1.0).sub(wallEdge.mul(0.36))), 0.22, 1.0);
  // Crisp tamped-earth, grit & embedded-sherd micro-normal relief catching raking kiln/window light!
  const gritBumpX = fastWave3D(wp.mul(8.2).add(vec3(1.7, 0.0, 4.3))).sub(0.5).mul(0.30);
  const gritBumpZ = fastWave3D(wp.mul(8.2).add(vec3(6.9, 0.0, 2.1))).sub(0.5).mul(0.30);
  const normalDeltaW = vec3(tnA.x, float(0.0), tnA.y).mul(float(1.05)).mul(float(1.0).sub(footPath.mul(0.32)))
    .add(vec3(gritBumpX, float(0.0), gritBumpZ))
    .mul(fMid);
  const nPertW = perturbWorldNormal(nW, normalDeltaW, 0.62);

  const warmBounce = col.mul(vec3(1.12, 0.94, 0.72)).mul(0.018).mul(aoFactor);
  const earthGI = evalInteriorSpatialGI(positionWorld, nPertW, col, aoFactor);
  const finalEarthAo = clamp(aoFactor.mul(earthGI.cornerMult), 0.18, 1.0);
  const finalEarthCol = col.mul(mix(float(1.0), earthGI.cornerMult, float(0.26)));
  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  mat.colorNode = finalEarthCol;
  mat.roughnessNode = roughNode;
  mat.aoNode = finalEarthAo;
  mat.emissiveNode = warmBounce.add(earthGI.giAdd);

  _cache.set(cacheKey, mat);
  return mat;
}

/**
 * Authentic 406 BCE Sun-Dried Attic Mudbrick (`plinthos`) Workshop Wall (for `04` Pottery Studio):
 * - Dressed stone socle (`0..socleH`) below large irregular desaturated khaki-grey sun-dried clay *plinthoi* (see attic-earth.js)
 * - Fat smeared earth-straw mortar + broad weathered hand-slapped mud-plaster skim coat covering ~50% of the wall
 *   (breaks up any "modern fired brick veneer" grid!), lower clay-slip splatters & rising kiln smoke darkening!
 * - Lean 3 texture bindings (`old_stone_wall_02`, 3 planar fetches!).
 */
export function rawMudbrickWallMaterial(o = {}) {
  const brickHex = o.tint ?? 0x8a8274;
  const socleH = Number(o.socleH ?? 0.78);
  const wallH = Number(o.wallH ?? 4.3);
  const yOffset = Number(o.yOffset ?? 0.0);
  const claySplatter = Number(o.claySplatter ?? 0.65);
  const sootLevel = Number(o.sootLevel ?? 0.45);
  const side = o.side ?? THREE.FrontSide;
  const seed = Number(o.seed ?? 0);
  const cacheKey = `rawMudbrick:${brickHex}:${socleH.toFixed(2)}:${wallH.toFixed(2)}:${claySplatter.toFixed(2)}:${sootLevel.toFixed(2)}:${side}:${Math.round(seed * 10)}`;
  if (_cache.has(cacheKey)) return _cache.get(cacheKey);

  const mat = new THREE.MeshStandardNodeMaterial({ roughness: 0.92, metalness: 0.0, side });
  mat.name = `raw-mudbrick:${brickHex.toString(16)}`;
  declareFinish(mat, { kind: 'plaster', variant: 'rawBrick', color: brickHex, dado: brickHex });

  const stonePbr = getNodePbrSet('old_stone_wall_02'); // 3 bindings
  const plasterPbr = getNodePbrSet('clay_plaster');    // +3 bindings = 6 <= 10!
  const wp = positionWorld.add(vec3(float(seed * 7.1), float(0.0), float(seed * 4.3)));
  const nW = side === THREE.DoubleSide
    ? normalize(normalView.transformNormalByInverseViewMatrix(cameraViewMatrix))
    : normalize(normalWorld);
  const dist = cameraPosition.sub(positionWorld).length();
  const fHi = float(1.0).sub(smoothstep(float(8.0), float(28.0), dist));
  const fMid = float(1.0).sub(smoothstep(float(32.0), float(115.0), dist));

  const nMacro = mx_noise_float(wp.mul(0.22)).mul(0.5).add(0.5);
  const nMid = fastWave3D(wp.mul(0.82).add(vec3(3.7, 2.1, 6.9))).mul(0.65).add(nMacro.mul(0.35));
  const tri = sampleDominantPlanarPbr(stonePbr, wp, nW, 0.34, 0.50);
  const triPlaster = sampleDominantPlanarPbr(plasterPbr, wp, nW, 0.30, 0.74);
  // Branch-free exact horizontal tangent vector along ANY rotated vertical wall (works identically on back, left & right walls!)
  const wallTanW = normalize(vec3(nW.z, float(0.0), nW.x.negate()).add(vec3(float(1e-5), float(0.0), float(0.0))));
  const wallS = dot(wp, wallTanW);
  const yRel = positionLocal.y.sub(float(yOffset));
  const vertMask = float(1.0).sub(abs(nW.y));

  // Irregular Attic rubble fieldstone socle (`0..socleH`) via fast 2x2 Voronoi cobbles with muted earthy mud-lime mortar!
  const isBrick = smoothstep(float(socleH - 0.035), float(socleH + 0.035), yRel.add(sin(wallS.mul(3.8).add(nMacro.mul(3.0))).mul(0.025)));
  const texLum = clamp(dot(tri.diff, vec3(0.299, 0.587, 0.114)).div(float(0.2026)), 0.72, 1.24);

  const rubGrid = vec2(wallS.mul(2.9), yRel.mul(4.0));
  const rp0 = floor(rubGrid.sub(0.5));
  const rfp = rubGrid.sub(rp0);
  let rf1 = float(8.0);
  let rf2 = float(8.0);
  let rBestCell = rp0;
  let rBestDiff = vec2(0.0, 0.0);
  for (let dy = 0; dy <= 1; dy++) {
    for (let dx = 0; dx <= 1; dx++) {
      const nb = vec2(float(dx), float(dy));
      const cell = rp0.add(nb);
      const rnd = vec2(hash21(cell.x, cell.y), hash21(cell.x.add(29.3), cell.y.add(53.7)));
      const pt = nb.add(rnd.sub(0.5).mul(0.64).add(0.5));
      const diff = pt.sub(rfp);
      const d = sqrt(max(dot(diff, diff), float(1e-5)));
      const closer = d.lessThan(rf1);
      rf2 = select(closer, rf1, min(rf2, d));
      rf1 = select(closer, d, rf1);
      rBestCell = select(closer, cell, rBestCell);
      rBestDiff = select(closer, diff, rBestDiff);
    }
  }
  const rubHashA = hash21(rBestCell.x, rBestCell.y);
  const rubHashB = hash21(rBestCell.x.add(41.1), rBestCell.y.add(17.9));
  const rubMortar = float(1.0).sub(smoothstep(float(0.05), float(0.18), max(rf2.sub(rf1), float(0.0))));
  const rubStoneA = color(0x867c6e); // Muted Attic grey-buff field limestone
  const rubStoneB = color(0x988b78); // Weathered pale poros rubble
  const rubStoneC = color(0x6e665b); // Darker weathered fieldstone
  let rubStoneCol = mix(rubStoneC, rubStoneA, smoothstep(0.12, 0.58, rubHashA));
  rubStoneCol = mix(rubStoneCol, rubStoneB, smoothstep(0.52, 0.92, rubHashA).mul(0.85));
  rubStoneCol = rubStoneCol.mul(float(0.88).add(rubHashB.mul(0.22))).mul(mix(float(1.0), texLum, float(0.56)));
  const rubMortarCol = color(0x6f6556).mul(float(0.88).add(nMid.mul(0.20)));
  const socleCol = mix(rubStoneCol, rubMortarCol, rubMortar.mul(0.66));
  const rubDomeS = rBestDiff.x.negate().mul(0.40).mul(float(1.0).sub(rubMortar));
  const rubDomeY = rBestDiff.y.negate().mul(0.40).mul(float(1.0).sub(rubMortar));
  const socleNormDelta = wallTanW.mul(rubDomeS).add(vec3(float(0.0), rubDomeY, float(0.0)));

  // Unfired brick and clay joints. See attic-earth.js for dimensions.
  // Same-hue nearly flush mud mortar + ~60% weathered mud-plaster skim coat so brick peeks where plaster fell away!
  const bedWave = sin(wallS.mul(1.35).add(nMacro.mul(3.4))).mul(0.015);
  const rowF = yRel.sub(socleH).add(bedWave).div(brickCourse);
  const rowI = floor(rowF);
  const rowFrac = fract(rowF);
  const rowUnitW = float(mudbrickWidth-.015).add(hash21(rowI, float(11.3)).mul(.03));
  const rowStagger = fract(rowI.mul(0.5)).mul(rowUnitW).add(hash21(rowI, float(27.9)).sub(0.5).mul(0.08));
  const colF = wallS.add(rowStagger).div(rowUnitW);
  const colI = floor(colF);
  const colFrac = fract(colF);
  const bHash = hash21(rowI, colI);
  const bHash2 = hash21(rowI.add(19.3), colI.add(37.1));

  // Eroded soft brick edges + nearly flush mud-earth mortar (zero harsh black modern brick grid!)
  const jointWobble = nMid.sub(0.5).mul(0.055).add(fastWave3D(wp.mul(9.5)).sub(0.5).mul(0.028));
  const distEdgeY = min(rowFrac, float(1.0).sub(rowFrac));
  const distEdgeX = min(colFrac, float(1.0).sub(colFrac));
  const cornerRound = float(1.0).sub(smoothstep(float(0.0), float(0.22), distEdgeY))
    .mul(float(1.0).sub(smoothstep(float(0.0), float(0.11), distEdgeX)));
  const mortarY = float(1.0).sub(smoothstep(float(0.06), float(0.18), distEdgeY.add(jointWobble)));
  const mortarX = float(1.0).sub(smoothstep(float(0.02), float(0.07), distEdgeX.add(jointWobble.mul(0.5))));
  const mortarMask = clamp(max(max(mortarY, mortarX), cornerRound.mul(0.65)), 0.0, 1.0);

  // Desaturated sun-dried Attic mud palette (`0x826d54` / `0x725f49` / `0x5d4f3e`) with RECESSED dark earth mortar
  // (NEVER bright-edged stretcher-bond brick lines!)
  const brickPaleMud = color(0x88745a);
  const brickMidMud = color(0x76634d);
  const brickDarkMud = color(0x605140);
  let brickBase = mix(brickDarkMud, brickMidMud, smoothstep(0.10, 0.56, bHash));
  brickBase = mix(brickBase, brickPaleMud, smoothstep(0.48, 0.90, bHash).mul(0.84));
  const mudMortarCol = color(0x4e4336).mul(float(0.88).add(nMid.mul(0.16)));

  let brickCol = brickBase.mul(float(0.90).add(bHash2.mul(0.18))).mul(mix(float(1.0), texLum, float(0.50)));
  brickCol = mix(brickCol, mudMortarCol, mortarMask.mul(0.52));

  // R42 `[04]` Clean Base-Anchored Spall Cap (kills the floating flat-topped dark oval smudge at y~1.35m left of kiln!):
  // Keeps exposed mudbrick strictly tucked along the lower damp-course right above the stone socle (`<= 1.04m`) with
  // soft organic feathered lip (`spallEdge * 0.14`), leaving 100% pure hand-troweled `clay_plaster` above `1.04m`!
  const dampCapWave = fastWave3D(vec3(wallS.mul(1.15), float(0.9), wp.z.mul(1.15))).sub(0.5).mul(0.14);
  const belowShoulder = float(1.0).sub(smoothstep(float(0.84).add(dampCapWave), float(1.04).add(dampCapWave), yRel));
  const nSpallHi = mx_noise_float(wp.mul(0.92).add(vec3(3.2, 1.7, 5.9))).mul(0.5).add(0.5);
  const nSpallDet = fastWave3D(wp.mul(2.15).add(vec3(7.1, 2.4, 1.9)));
  const spallCluster = nSpallHi.mul(0.62).add(nSpallDet.mul(0.38));
  const rawExposedBrick = float(1.0).sub(smoothstep(float(0.34), float(0.46), spallCluster)).mul(belowShoulder);
  const skimMask = float(1.0).sub(rawExposedBrick);
  const spallEdge = skimMask.mul(rawExposedBrick).mul(3.2); // Gentle feathered plaster lip, ZERO dark floating ring!
  const plasterLum = clamp(dot(triPlaster.diff, vec3(0.299, 0.587, 0.114)).div(float(0.1154)), 0.72, 1.24);
  const plasterClouds = smoothstep(0.16, 0.84, nMacro.mul(0.54).add(nMid.mul(0.46)));
  const mudSkimCol = mix(color(0x8c7c65), color(0xb2a289), plasterClouds)
    .mul(mix(float(1.0), plasterLum, float(0.72)));
  brickCol = mix(brickCol.mul(0.86), mudSkimCol, skimMask);
  brickCol = brickCol.mul(float(1.0).sub(spallEdge.mul(0.14)));

  // Embedded chopped golden-straw flecks across exposed damp-course mudbrick & aged lime-mud plaster
  const strawS = fract(wallS.mul(10.5).add(nMid.mul(3.1)));
  const strawY = fract(yRel.mul(24.0).add(hash21(floor(wallS.mul(10.5)), floor(yRel.mul(24.0))).mul(4.0)));
  const strawFleck = step(float(0.86), hash21(floor(wallS.mul(10.5)), floor(yRel.mul(24.0))))
    .mul(step(float(0.14), strawS)).mul(step(strawS, float(0.76)))
    .mul(step(float(0.38), strawY)).mul(step(strawY, float(0.58))).mul(fHi);
  brickCol = mix(brickCol, color(0xb6a278), strawFleck.mul(0.22));

  // Ultra-subtle mud-mortar normal (x0.3) ONLY in small lower spalled patches; full hand-troweled `clay_plaster` relief everywhere else!
  const brickLipY = select(rowFrac.lessThan(0.5), float(1.0), float(-1.0))
    .mul(float(1.0).sub(smoothstep(float(0.05), float(0.18), distEdgeY)))
    .mul(0.036);
  const brickLipS = select(colFrac.lessThan(0.5), float(1.0), float(-1.0))
    .mul(float(1.0).sub(smoothstep(float(0.02), float(0.07), distEdgeX)))
    .mul(0.030);
  const brickNormDelta = mix(
    wallTanW.mul(brickLipS).add(vec3(float(0.0), brickLipY, float(0.0))),
    triPlaster.normalDelta.mul(1.06),
    skimMask
  );

  let col = mix(socleCol, brickCol, isBrick);
  // Broad warm-earth vs shaded-taupe tonal mottling across ALL 3 mudbrick walls (left, right & back!)
  const wallMottle = smoothstep(0.18, 0.84, nMacro.mul(0.58).add(nMid.mul(0.42)));
  col = mix(col.mul(vec3(0.86, 0.85, 0.82)), col.mul(vec3(1.13, 1.09, 1.02)), wallMottle);

  // Dried pale-ochre & damp grey clay-slip splatters across lower 0..1.65m of potter's studio walls!
  if (claySplatter > 0.01) {
    const splatBand = float(1.0).sub(smoothstep(float(0.25), float(1.65), yRel)).mul(vertMask);
    const splatField = sin(wallS.mul(3.6).add(nMacro.mul(4.8))).mul(cos(yRel.mul(4.2).sub(nMid.mul(3.9)))).mul(0.5).add(0.5);
    const splatMask = smoothstep(0.56, 0.84, splatField).mul(splatBand).mul(float(claySplatter));
    col = mix(col, mix(color(0x786e61), color(0xaa9c86), nMid), clamp(splatMask, 0.0, 0.44));
  }

  // Organic rising-damp darker earth band along the base (`0..1.05m`, feathered capillary wave across socle & lowest courses!)
  const baseDampWave = sin(wallS.mul(0.92).add(nMacro.mul(3.4))).mul(0.18)
    .add(cos(wallS.mul(2.1).sub(nMid.mul(2.6))).mul(0.07));
  const baseDampRaw = float(1.0).sub(smoothstep(float(0.0), float(1.04).add(baseDampWave), max(yRel, float(0.0)))).mul(vertMask);
  const baseDampBand = baseDampRaw.mul(sqrt(max(baseDampRaw, float(0.0001))));
  col = mix(col, col.mul(vec3(0.60, 0.57, 0.52)), baseDampBand.mul(float(0.66).add(nMid.mul(0.34))).mul(0.56));

  // Soft shoulder-height hand-grime & clay smudges near shelves & doorway (`04` Pottery Studio, y=0.88..1.62m)
  const relMud = positionWorld.sub(INTERIOR_GI_UNIFORMS.roomCenter);
  const mudLz = dot(relMud, INTERIOR_GI_UNIFORMS.roomAxisZ);
  const mudHs = INTERIOR_GI_UNIFORMS.roomHalfSize;
  const nearDoorOrShelfMud = max(
    smoothstep(mudHs.z.sub(2.20), mudHs.z.sub(0.45), mudLz),
    float(1.0).sub(smoothstep(mudHs.z.negate().add(0.45), mudHs.z.negate().add(1.85), mudLz))
  ).mul(INTERIOR_GI_UNIFORMS.strength);
  const shoulderBandMud = smoothstep(float(0.82), float(1.12), yRel)
    .mul(float(1.0).sub(smoothstep(float(1.38), float(1.74), yRel)))
    .mul(vertMask);
  const handGrimeMud = shoulderBandMud.mul(nearDoorOrShelfMud)
    .mul(smoothstep(0.28, 0.78, nMid.mul(0.58).add(nMacro.mul(0.42))));
  col = mix(col, col.mul(vec3(0.66, 0.60, 0.52)), clamp(handGrimeMud.mul(0.68), 0.0, 0.52));

  // Localized warm kiln scorch halo & flaring charcoal wood-smoke soot plume climbing from kiln flue into roof timbers!
  const toKilnVec = positionWorld.sub(INTERIOR_GI_UNIFORMS.hearthPos);
  const dKiln3D = toKilnVec.length();
  const dKilnXZ = vec2(toKilnVec.x, toKilnVec.z).length();
  const dyKiln = toKilnVec.y;
  const inStudio = INTERIOR_GI_UNIFORMS.strength;
  const smokePlume = fastWave3D(vec3(wallS.mul(0.68), yRel.mul(0.26), wp.z.mul(0.68)));
  const kilnHeatGrad = float(1.0).sub(smoothstep(float(0.4), float(3.4), dKiln3D)).mul(inStudio);
  col = mix(col, col.mul(vec3(1.12, 0.94, 0.76)), kilnHeatGrad.mul(0.36));

  const smokeH = smoothstep(float(wallH * 0.56).add(smokePlume.sub(0.5).mul(0.50)), float(wallH * 0.96), yRel);
  const kilnConeRad = float(1.05).add(max(dyKiln, float(0.0)).mul(0.56));
  const kilnPlumeMask = float(1.0).sub(smoothstep(kilnConeRad.mul(0.20), kilnConeRad.add(smokePlume.mul(0.55)), dKilnXZ))
    .mul(smoothstep(float(0.95).add(smokePlume.sub(0.5).mul(0.35)), float(2.55), yRel))
    .mul(inStudio);
  const sootAmt = clamp(
    max(
      smokeH.mul(float(0.65).add(smokePlume.mul(0.35))).mul(float(sootLevel)).mul(1.05),
      kilnPlumeMask.mul(float(0.76).add(smokePlume.mul(0.24))).mul(0.92)
    ),
    0.0,
    0.88
  );
  col = mix(col, mix(color(0x161210), color(0x28211c), smokePlume), sootAmt);

  // R41 `[04]` Clean Plaster Isolation: blend `old_stone_wall_02` -> `clay_plaster` cleanly across AO, albedo-AO,
  // roughness & normal (`plasterBlend = isBrick * skimMask`) and hard-zero `mortarMask` when `skimMask === 1.0`
  // so ZERO stone/brick ghosting bleeds onto the plastered upper wall above `1.38m` shoulder height!
  const plasterBlend = isBrick.mul(skimMask);
  const effAo = mix(tri.ao, triPlaster.ao, plasterBlend);
  const effRough = mix(tri.rough, triPlaster.rough, plasterBlend);
  const floorAo = float(1.0).sub(smoothstep(float(0.0), float(0.40), max(yRel, float(0.0))));
  const ceilAo = smoothstep(float(wallH - 0.95), float(wallH - 0.02), yRel);
  const aoFactor = clamp(
    mix(float(0.66), float(1.0), effAo)
      .mul(float(1.0).sub(mix(rubMortar.mul(0.30), mortarMask.mul(float(1.0).sub(skimMask)).mul(0.18), isBrick)))
      .mul(float(1.0).sub(floorAo.mul(0.26)))
      .mul(float(1.0).sub(ceilAo.mul(0.42)))
      .mul(float(1.0).sub(sootAmt.mul(0.22))),
    0.20,
    1.0
  );
  col = col.mul(mix(float(0.80), float(1.04), effAo)).mul(float(1.0).sub(ceilAo.mul(0.22)));

  const roughNode = clamp(mix(float(0.92), effRough.mul(0.22).add(0.76), float(0.55)).add(sootAmt.mul(0.06)), 0.80, 0.98);
  const masonryNorm = mix(socleNormDelta, brickNormDelta, isBrick);
  const nPertW = perturbWorldNormal(
    nW,
    tri.normalDelta.mul(float(1.0).sub(plasterBlend)).mul(0.55).add(masonryNorm).mul(fMid),
    0.44
  );
  const mudGI = evalInteriorSpatialGI(positionWorld, nPertW, col, aoFactor, { sootSuppress: sootAmt });
  const finalMudAo = clamp(aoFactor.mul(mudGI.cornerMult), 0.18, 1.0);
  const finalMudCol = col.mul(mix(float(1.0), mudGI.cornerMult, float(0.28)));
  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  mat.colorNode = finalMudCol;
  mat.roughnessNode = roughNode;
  mat.aoNode = finalMudAo;
  mat.emissiveNode = col.mul(vec3(1.12, 0.92, 0.68)).mul(0.018).mul(finalMudAo).mul(float(1.0).sub(sootAmt.mul(0.85))).add(mudGI.giAdd);

  _cache.set(cacheKey, mat);
  return mat;
}

/**
 * Authentic 406 BCE Plain Aged Limewash Interior Wall (NO red dado, NO Greek key, NO repeated tally stamps!)
 * for `05` Bakery & `06` Kapeleion:
 * - Heavy unmistakable rising wood-smoke/oven soot blackening upper wall (`sootLevel = 0.84` for `05` Bakery!)
 * - Patchy flaking aged limewash exposing warm clay-plaster undercoat + lower scuffing & grease/charcoal smudges
 * - Lean 3 texture bindings (`clay_plaster`, 3 planar fetches!).
 */
export function sootyLimewashWallMaterial(o = {}) {
  const wallHex = o.tint ?? 0xd4c6ae;
  const wallH = Number(o.wallH ?? 4.3);
  const yOffset = Number(o.yOffset ?? 0.0);
  const sootLevel = Number(o.sootLevel ?? 0.72);
  const graffitiAmt = Number(o.graffiti ?? 0.0);
  const side = o.side ?? THREE.FrontSide;
  const seed = Number(o.seed ?? 0);
  const cacheKey = `sootyLime:${wallHex}:${wallH.toFixed(2)}:${sootLevel.toFixed(2)}:${graffitiAmt.toFixed(2)}:${side}:${Math.round(seed * 10)}`;
  if (_cache.has(cacheKey)) return _cache.get(cacheKey);

  const mat = new THREE.MeshStandardNodeMaterial({ roughness: 0.88, metalness: 0.0, side });
  mat.name = `sooty-limewash:${wallHex.toString(16)}`;
  declareFinish(mat, { kind: 'plaster', variant: 'limewash', color: wallHex, dado: wallHex });

  const clayPbr = getNodePbrSet('clay_plaster'); // Lean 3 bindings, 3 planar fetches!
  const wp = positionWorld.add(vec3(float(seed * 8.3), float(0.0), float(seed * 5.9)));
  const nW = side === THREE.DoubleSide
    ? normalize(normalView.transformNormalByInverseViewMatrix(cameraViewMatrix))
    : normalize(normalWorld);
  const dist = cameraPosition.sub(positionWorld).length();
  const fMid = float(1.0).sub(smoothstep(float(32.0), float(115.0), dist));

  const nMacro = mx_noise_float(wp.mul(0.24)).mul(0.5).add(0.5);
  const nMid = fastWave3D(wp.mul(0.85).add(vec3(4.3, 1.7, 7.1))).mul(0.65).add(nMacro.mul(0.35));
  const tri = sampleDominantPlanarPbr(clayPbr, wp, nW, 0.24, 0.46);
  const wallTanW = normalize(vec3(nW.z, float(0.0), nW.x.negate()).add(vec3(1e-5, 0.0, 0.0)));
  const wallS = dot(wp, wallTanW);
  const yRel = positionLocal.y.sub(float(yOffset));
  const vertMask = float(1.0).sub(abs(nW.y));

  const limeLum = clamp(dot(tri.diff, vec3(0.299, 0.587, 0.114)).div(float(0.1154)), 0.76, 1.24);
  const patchMask = smoothstep(0.22, 0.78, nMacro.mul(0.62).add(nMid.mul(0.38)));
  const wornPlaster = color(wallHex).mul(vec3(0.82, 0.78, 0.72));
  const rawMudUnder = color(0x917c62);
  let col = mix(wornPlaster.mul(0.82), wornPlaster.mul(1.08), patchMask).mul(mix(float(1.0), limeLum, float(0.65)));
  // Patchy worn limewash exposing warm sandy clay-plaster undercoat
  const peelMask = smoothstep(0.60, 0.86, nMacro.mul(0.55).add(float(1.0).sub(nMid).mul(0.45)));
  col = mix(col, rawMudUnder.mul(limeLum), peelMask.mul(0.54));

  // Lower wall floor-splash & hand-rubbed dark grime (0..1.05m)
  const lowerGrime = float(1.0).sub(smoothstep(float(0.0), float(1.05), max(yRel, float(0.0)))).mul(vertMask);
  col = mix(col, col.mul(vec3(0.54, 0.50, 0.44)), lowerGrime.mul(0.64));

  // Soft hand-grime & shoulder-rub oil smudges at shoulder height (`y=0.88..1.64m`) near doors & back/side shelves (`05`/`06`!)
  const relSoot = positionWorld.sub(INTERIOR_GI_UNIFORMS.roomCenter);
  const sootLx = dot(relSoot, INTERIOR_GI_UNIFORMS.roomAxisX);
  const sootLz = dot(relSoot, INTERIOR_GI_UNIFORMS.roomAxisZ);
  const sootHs = INTERIOR_GI_UNIFORMS.roomHalfSize;
  const nearDoorZone = smoothstep(sootHs.z.sub(2.25), sootHs.z.sub(0.35), sootLz);
  const nearShelfZone = float(1.0).sub(smoothstep(sootHs.z.negate().add(0.45), sootHs.z.negate().add(2.05), sootLz));
  const nearSideReach = smoothstep(sootHs.x.sub(1.35), sootHs.x.sub(0.15), abs(sootLx)).mul(0.65);
  const reachMask = clamp(max(nearDoorZone, max(nearShelfZone, nearSideReach)), 0.0, 1.0).mul(INTERIOR_GI_UNIFORMS.strength);
  const shoulderBand = smoothstep(float(0.84), float(1.14), yRel)
    .mul(float(1.0).sub(smoothstep(float(1.42), float(1.78), yRel)))
    .mul(vertMask);
  const handGrimePatch = smoothstep(0.26, 0.78, nMacro.mul(0.52).add(nMid.mul(0.48))).mul(shoulderBand).mul(reachMask);
  col = mix(col, col.mul(vec3(0.66, 0.60, 0.52)), clamp(handGrimePatch.mul(0.72), 0.0, 0.56));

  // Tavern hand-rubbed back-rest grease & irregular charcoal smudge clouds (ZERO repeated procedural tally stamps!)
  if (graffitiAmt > 0.01) {
    const rubBand = smoothstep(float(0.55), float(0.95), yRel).mul(float(1.0).sub(smoothstep(float(1.35), float(1.85), yRel))).mul(vertMask);
    const smudgePatch = smoothstep(0.48, 0.84, nMacro.mul(0.65).add(nMid.mul(0.35))).mul(rubBand).mul(float(graffitiAmt));
    col = mix(col, col.mul(vec3(0.64, 0.58, 0.50)), clamp(smudgePatch.mul(0.58), 0.0, 0.48));
  }

  // Heavy unmistakable rising wood-smoke & oven/hearth soot plume climbing wall above oven/hearth into roof timbers!
  const toHearthS = positionWorld.sub(INTERIOR_GI_UNIFORMS.hearthPos);
  const dHearthXZS = vec2(toHearthS.x, toHearthS.z).length();
  const dyHearthS = toHearthS.y;
  const smokePlume = fastWave3D(vec3(wallS.mul(0.68), yRel.mul(0.26), wp.z.mul(0.68)));
  const smokeStreak = fastWave3D(vec3(wallS.mul(1.85).add(nMacro.mul(2.1)), yRel.mul(0.42), wp.z.mul(1.85)));
  const sootStart = float(wallH * 0.42).add(smokePlume.sub(0.5).mul(0.60));
  const sootFull = float(wallH * 0.88);
  const sootGrad = smoothstep(sootStart, sootFull, yRel);
  const sootBillow = float(0.62).add(smokePlume.mul(0.24)).add(smokeStreak.mul(0.18));
  const sootMask = clamp(sootGrad.mul(sootBillow).mul(float(sootLevel)).mul(1.26), 0.0, 0.90);
  // Focused billowing charcoal soot plume climbing directly above the bread oven (05) / central hearth (06) into rafters!
  const plumeRadS = float(0.95).add(max(dyHearthS, float(0.0)).mul(0.62));
  const hearthPlumeS = float(1.0).sub(smoothstep(plumeRadS.mul(0.18), plumeRadS.add(smokePlume.mul(0.62)), dHearthXZS))
    .mul(smoothstep(float(1.10).add(smokePlume.sub(0.5).mul(0.35)), float(2.65), yRel))
    .mul(float(0.72).add(smokeStreak.mul(0.28)))
    .mul(INTERIOR_GI_UNIFORMS.strength);
  // Extra intense charcoal-black soot band right under the timber wall-plate & oven flue!
  const plateSoot = smoothstep(float(wallH * 0.72), float(wallH * 0.96), yRel).mul(float(sootLevel));
  const totalSoot = clamp(max(max(sootMask, plateSoot.mul(0.95)), hearthPlumeS.mul(0.94)), 0.0, 0.94);
  col = mix(col, mix(color(0x181411), color(0x2a231e), smokePlume), totalSoot);

  const ceilAo = smoothstep(float(wallH - 1.10), float(wallH - 0.02), yRel);
  const aoFactor = clamp(
    mix(float(0.66), float(1.0), tri.ao)
      .mul(float(1.0).sub(lowerGrime.mul(0.26)))
      .mul(float(1.0).sub(ceilAo.mul(0.44)))
      .mul(float(1.0).sub(totalSoot.mul(0.28))),
    0.18,
    1.0
  );
  col = col.mul(mix(float(0.78), float(1.04), tri.ao)).mul(float(1.0).sub(ceilAo.mul(0.26)));

  const roughNode = clamp(mix(float(0.88), tri.rough.mul(0.28).add(0.66), float(0.60)).add(totalSoot.mul(0.12)), 0.74, 0.98);
  const nPertW = perturbWorldNormal(nW, tri.normalDelta.mul(fMid), 0.48);
  const sootGI = evalInteriorSpatialGI(positionWorld, nPertW, col, aoFactor, { sootSuppress: totalSoot });
  const finalSootAo = clamp(aoFactor.mul(sootGI.cornerMult), 0.16, 1.0);
  const finalSootCol = col.mul(mix(float(1.0), sootGI.cornerMult, float(0.28)));
  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  mat.colorNode = finalSootCol;
  mat.roughnessNode = roughNode;
  mat.aoNode = finalSootAo;
  // Suppress warm bounce emissive where heavy wood-smoke soot blackens the plaster so it stays genuinely dark charcoal!
  mat.emissiveNode = col.mul(vec3(1.18, 0.92, 0.64)).mul(0.020).mul(finalSootAo).mul(float(1.0).sub(totalSoot.mul(0.88))).add(sootGI.giAdd);

  _cache.set(cacheKey, mat);
  return mat;
}

/**
 * Authentic 406 BCE Classical Agora Beaten-Earth & Crushed-Gravel Marketplace Floor (`11` Agora Stoa):
 * - Darker compacted trodden footpaths weaving organically between market stalls, wellhead, fountain & Stoa of Zeus
 * - Crushed limestone gravel & pebbly earth patches breaking up the flat sand plane
 * - Scattered straw wisps, fallen dry olive leaves & tiny terracotta potsherds in BOTH albedo AND normal
 * - Pale windblown limestone dust pooling around stall bases, wellhead/fountain footings & plaza edges
 * - Lean 6 texture bindings (`stony_dirt_path` + `cobblestone_floor_04`, zero extra draw calls!).
 */
/**
 * Authentic 406 BCE Classical Agora Photoscanned Multi-Material Ground (`11` Agora Stoa):
 * - Height-based blending (`heightBlendWeight`) of 3 real Poly Haven 4K/2K CC0 ground scans at true 1:1
 *   eye-level texel density (`stony_dirt_path` 0.62/m + `gravel_floor` 0.86/m + `cobblestone_floor_04` 0.54/m = 9 <= 10!)
 * - Near-field 4-step Parallax Occlusion Mapping (`<= 25m`) on compacted rocky trail & half-buried market cobbles
 * - Darker compacted damp mud/clay footpaths & fountain splash apron vs pale windblown limestone dust in hollows
 * - Crisp raking micro-relief + scattered straw wisps, fallen dry olive leaves & terracotta potsherds!
 */
export function agoraPlazaEarthMaterial(o = {}) {
  const cacheKey = `agoraPlazaEarth:${o.seed ?? 0}`;
  if (_cache.has(cacheKey)) return _cache.get(cacheKey);

  // Strictly 9 texture bindings (3 stony_dirt_path + 3 gravel_floor + 3 cobblestone_floor_04 <= 10!)
  const dirtPbr = getNodePbrSet('stony_dirt_path');
  const gravelPbr = getNodePbrSet('gravel_floor');
  const cobblePbr = getNodePbrSet('cobblestone_floor_04');

  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.90,
    metalness: 0.0,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  mat.name = 'athens-agora-beaten-earth-plaza-r36';
  declareFinish(mat,{kind:'street',variant:'gravel'});

  const wp = positionWorld;
  const nW = normalWorldGeometry;
  const u = uv().x;
  const dist = cameraPosition.sub(positionWorld).length();
  const fHi = float(1.0).sub(smoothstep(float(24.0), float(88.0), dist));
  const fMid = float(1.0).sub(smoothstep(float(65.0), float(195.0), dist));
  const pomFade = float(1.0).sub(smoothstep(float(11.0), float(25.0), dist));

  const nBroad = mx_noise_float(vec3(wp.x.mul(0.036), float(1.1), wp.z.mul(0.036))).mul(0.5).add(0.5);
  const nMacro = mx_noise_float(vec3(wp.x.mul(0.13), float(2.7), wp.z.mul(0.13))).mul(0.5).add(0.5);
  const nMid = fastWave3D(vec3(wp.x.mul(0.48), float(3.1), wp.z.mul(0.48))).mul(0.62).add(nMacro.mul(0.38));

  // True Hex-Grid Stochastic Anti-Tiling across ALL 3 Agora plaza ground layers (calm packed earth + broad 4-10m trodden lanes -> kills uniform speckled gravel in S12!)
  const uvWarp = vec2(nMacro.sub(0.5).mul(0.48), nBroad.sub(0.5).mul(0.48));
  const dirtSt = sampleStochasticPbr(dirtPbr, vec2(wp.x, wp.z).add(uvWarp).mul(0.46), {
    rotate: true,
    normalStrength: 1.02,
    sharpness: 5.5,
    patchScale: 0.98,
    dualScale: false,
    pomHeight: 0.0,
  });
  const dDiff = dirtSt.diff;
  const dArm = vec3(dirtSt.ao, dirtSt.rough, float(0.0));
  const dTn = dirtSt.normalXY;

  const gravSt = sampleStochasticPbr(gravelPbr, vec2(wp.x, wp.z).sub(uvWarp.mul(0.75)).mul(0.56), {
    rotate: true,
    normalStrength: 0.92,
    sharpness: 5.5,
    patchScale: 0.96,
    dualScale: false,
    pomHeight: 0.0,
  });
  const gDiff = gravSt.diff;
  const gArm = vec3(gravSt.ao, gravSt.rough, float(0.0));
  const gTn = gravSt.normalXY;

  const cobSt = sampleStochasticPbr(cobblePbr, vec2(wp.x, wp.z).add(uvWarp.mul(0.5)).mul(0.44), {
    rotate: true,
    normalStrength: 0.96,
    sharpness: 5.5,
    patchScale: 1.02,
    dualScale: false,
    pomHeight: 0.0,
  });
  const cDiff = cobSt.diff;
  const cArm = vec3(cobSt.ao, cobSt.rough, float(0.0));
  const cTn = cobSt.normalXY;

  // Calibrate each photoscan to calm warm compacted Attic hardpan earth with broad 4-10m pedestrian lanes (kills noisy gravel carpet in S12!)
  const macroPlazaTone = mix(vec3(0.84, 0.80, 0.72), vec3(1.16, 1.11, 1.02), smoothstep(0.16, 0.84, nBroad.mul(0.62).add(nMacro.mul(0.38))));
  const dirtRaw = dDiff.mul(vec3(2.22, 2.08, 1.80));
  const dirtPhoto = mix(color(0xb09a78), dirtRaw, float(0.56)).mul(macroPlazaTone);
  const gravRaw = gDiff.mul(vec3(1.02, 0.99, 0.92));
  const gravPhoto = mix(color(0xa89474), gravRaw, float(0.54)).mul(macroPlazaTone);
  const cobPhoto = cDiff.mul(vec3(1.14, 1.09, 1.00));

  // Restrained gravel patches embedded into broad packed earth (never uniform high-frequency dot carpet!)
  const gravelTarget = smoothstep(0.36, 0.80, nMacro.mul(0.56).add(nMid.mul(0.44))).mul(0.52);
  const wGrav = heightBlendWeight(dArm.r, gArm.r, gravelTarget, 0.13);
  let col = mix(dirtPhoto, gravPhoto, wGrav);
  let hCur = mix(dArm.r, gArm.r, wGrav);
  let rCur = mix(dArm.g, gArm.g, wGrav);
  let nCur = mix(dTn.mul(1.12), gTn.mul(1.18), wGrav);

  // Height-based emergence of sparse half-buried cobbles ONLY near wellhead & outer plaza margins
  const dStallA = vec2(wp.x.add(366.5), wp.z.add(464.0)).length();
  const dStallB = vec2(wp.x.add(374.5), wp.z.add(458.0)).length();
  const dWell = vec2(wp.x.add(358.0), wp.z.add(468.0)).length();
  const dStallC = vec2(wp.x.add(364.5), wp.z.add(498.5)).length();
  const minObjD = min(min(dStallA, dStallB), min(dWell, dStallC));
  const edgeDist = u.min(float(1.0).sub(u));
  const cobbleZone = clamp(
    smoothstep(float(5.5), float(1.8), dWell).mul(0.62)
      .add(smoothstep(float(0.62), float(0.88), nBroad.mul(0.56).add(nMid.mul(0.44))).mul(0.34)),
    0.0,
    0.66
  );
  const wCob = heightBlendWeight(hCur, cArm.r, cobbleZone, 0.12);
  col = mix(col, cobPhoto, wCob);
  hCur = mix(hCur, cArm.r, wCob);
  rCur = mix(rCur, cArm.g, wCob);
  nCur = mix(nCur, cTn.mul(1.10), wCob);

  // 2. Broad 4-9m compacted clay-earth pedestrian lanes & curb-base dust/AO contact (kills razor curb seam in S12!)
  const pathNoiseA = mx_noise_float(vec3(wp.x.mul(0.038).add(nBroad.mul(1.9)), float(1.9), wp.z.mul(0.038).sub(nMacro.mul(1.4))));
  const pathNoiseB = mx_noise_float(vec3(wp.x.mul(0.032).sub(nMacro.mul(1.6)), float(4.3), wp.z.mul(0.048).add(nBroad.mul(1.5))));
  const mainTrack = float(1.0).sub(smoothstep(float(0.08), float(0.30), abs(pathNoiseA)));
  const crossTrack = float(1.0).sub(smoothstep(float(0.08), float(0.28), abs(pathNoiseB)));
  const troddenPath = clamp(
    max(mainTrack.mul(0.86), crossTrack.mul(0.72)).mul(float(0.65).add(nMid.mul(0.35))),
    0.0,
    1.0
  );
  // Subtle damp/dusty AO along Great Drain east curb line (x ~ -396..-401, z ~ -445..-340) so curb-to-earth contact feels grounded!
  const drainCurbX = float(-389.6);
  const drainContact = float(1.0).sub(smoothstep(float(0.15), float(1.65), abs(wp.x.sub(drainCurbX))));
  // Natural compacted damp earth & worn footpaths across the Agora
  const dampMud = clamp(
    troddenPath.mul(0.78).add(smoothstep(float(4.8), float(1.2), dWell).mul(0.58)).add(drainContact.mul(0.48)).add(smoothstep(0.56, 0.86, nMid.mul(0.55).add(nMacro.mul(0.45))).mul(0.30)),
    0.0,
    0.82
  ).mul(float(1.0).sub(hCur.mul(0.28)));
  col = mix(col, col.mul(vec3(0.62, 0.56, 0.48)), dampMud.mul(0.64));

  // 3. Pale windblown limestone dust pooling strictly in LOW pockets around stall bases, edges & dry flats!
  const objDustRing = smoothstep(float(5.2), float(1.4), minObjD).mul(smoothstep(float(0.28), float(0.74), nMid.mul(0.55).add(nMacro.mul(0.45))));
  const curbDust = float(1.0).sub(smoothstep(float(0.0), float(0.20), edgeDist)).mul(smoothstep(0.24, 0.76, nMacro.mul(0.55).add(nMid.mul(0.45))));
  const dryDustFlat = smoothstep(0.54, 0.84, nBroad.mul(0.58).add(nMid.mul(0.42))).mul(0.64);
  const dustPool = clamp(
    max(max(objDustRing.mul(0.78), curbDust.mul(0.70)), dryDustFlat).mul(float(1.0).sub(troddenPath.mul(0.68))).mul(float(1.0).sub(hCur.mul(0.40))),
    0.0,
    0.84
  );
  col = mix(col, color(0xd6c6a8).mul(float(0.90).add(dArm.r.mul(0.18))), dustPool.mul(0.74));

  // 4. Scattered straw wisps, fallen dry olive leaves & terracotta potsherd micro-detail in ALBEDO + NORMAL!
  const scGridA = vec2(wp.x, wp.z).mul(5.4);
  const scCellA = floor(scGridA);
  const scFracA = fract(scGridA);
  const scH1 = hash21(scCellA.x, scCellA.y);
  const scH2 = hash21(scCellA.x.add(17.3), scCellA.y.add(41.9));
  const scH3 = hash21(scCellA.x.add(73.1), scCellA.y.add(11.7));
  const scAng = scH2.mul(6.2831);
  const scLocal = scFracA.sub(vec2(float(0.25).add(scH1.mul(0.50)), float(0.25).add(scH3.mul(0.50))));
  const scRotX = scLocal.x.mul(cos(scAng)).sub(scLocal.y.mul(sin(scAng)));
  const scRotY = scLocal.x.mul(sin(scAng)).add(scLocal.y.mul(cos(scAng)));
  const isStraw = step(float(0.70), scH1).mul(step(scH1, float(0.87)))
    .mul(float(1.0).sub(smoothstep(float(0.028), float(0.065), abs(scRotY))))
    .mul(float(1.0).sub(smoothstep(float(0.18), float(0.32), abs(scRotX))))
    .mul(fHi);
  const leafR = length(vec2(scRotX.mul(1.0), scRotY.mul(2.4)));
  const isLeaf = step(float(0.87), scH1).mul(step(scH1, float(0.955)))
    .mul(float(1.0).sub(smoothstep(float(0.10), float(0.19), leafR)))
    .mul(fHi);
  const sherdR = max(abs(scRotX.mul(1.35)), abs(scRotY.mul(1.65)));
  const isSherd = step(float(0.955), scH1)
    .mul(float(1.0).sub(smoothstep(float(0.08), float(0.15), sherdR)))
    .mul(fHi);

  col = mix(col, mix(color(0xbfa062), color(0x9a7d48), scH2), isStraw.mul(0.82));
  col = mix(col, mix(color(0x5e623a), color(0x7d724c), scH3), isLeaf.mul(0.80));
  col = mix(col, mix(color(0xa65a38), color(0x7c3e26), scH2), isSherd.mul(0.88));

  // R47 `[08/11]` High-frequency `2.65/m` crusty pebble/grit micro-normal + crisp stone-speck albedo & crevice AO (extended to 88m!)
  const uvMicroGrit = vec2(wp.x.mul(0.86).add(wp.z.mul(0.51)), wp.z.mul(0.86).sub(wp.x.mul(0.51))).mul(2.65);
  const microTn = texture(dirtPbr.normalMap, uvMicroGrit).xy.mul(2.0).sub(1.0);
  const microGritNorm = vec3(microTn.x, float(0.0), microTn.y).mul(1.75).mul(fHi);
  const microCreviceAo = clamp(texture(dirtPbr.armMap, uvMicroGrit).r, 0.22, 1.0);
  const microGravDiff = texture(gravelPbr.map, uvMicroGrit.mul(1.18)).rgb;
  const microPebbleLum = clamp(dot(microGravDiff, vec3(0.299, 0.587, 0.114)).div(float(0.34)), 0.40, 1.72);
  col = col.mul(mix(float(1.0), microPebbleLum, fHi.mul(0.68))).mul(mix(float(1.0), microCreviceAo, fHi.mul(0.50)));

  const scatterNorm = vec3(
    scRotX.mul(isLeaf.mul(1.8).add(isSherd.mul(2.6))).add(scRotY.mul(isStraw.mul(2.8))),
    float(0.0),
    scRotY.mul(isLeaf.mul(1.8).add(isSherd.mul(2.6))).sub(scRotX.mul(isStraw.mul(1.2)))
  );
  const combinedDelta = vec3(nCur.x, float(0.0), nCur.y)
    .mul(float(1.0).sub(dustPool.mul(0.24)))
    .mul(float(0.96).add(pomFade.mul(0.34)))
    .add(microGritNorm)
    .add(scatterNorm)
    .mul(fMid);
  const nPertW = perturbWorldNormal(nW, combinedDelta, 1.56);

  // Tactile specular breakup: compacted mud footpaths & worn stone tops drop to 0.44–0.64 vs chalky dry dust 0.96!
  const roughNode = clamp(
    rCur.mul(0.38).add(0.58)
      .sub(dampMud.mul(0.28))
      .sub(wCob.mul(0.16))
      .add(dustPool.mul(0.16))
      .sub(isSherd.mul(0.18)),
    0.44,
    0.98
  );
  const aoNode = clamp(
    float(0.42).add(hCur.mul(0.58)).mul(mix(float(1.0), microCreviceAo, fHi.mul(0.60))).mul(float(1.0).sub(dampMud.mul(0.16))),
    0.28,
    1.0
  );

  // Soft feathered alpha border along ribbon edges (`edgeDist`) -> kills the sharp brown rectangular strip in S12!
  const edgeAlphaJit = nMacro.sub(0.5).mul(0.08).add(nMid.sub(0.5).mul(0.05));
  mat.colorNode = col;
  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  mat.roughnessNode = roughNode;
  mat.aoNode = aoNode;
  mat.opacityNode = smoothstep(float(0.02), float(0.26), edgeDist.add(edgeAlphaJit));

  _cache.set(cacheKey, mat);
  return mat;
}
