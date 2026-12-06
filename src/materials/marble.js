// WebGPU + TSL Photographic 4K Hero / 2K Poly Haven CC0 PBR Classical Attic Stone, Polychromy,
// Terracotta, Plaster, Spalling Brick, Mossy Ashlar, Flagstone & Timber Material Library.
// Preserves full API compatibility (`marbleMaterial`, `POLYCHROMY_LEVEL`, `noiseTexture`, `setMaterialAO`,
// `MARBLE_DEBUG`, `BOUNCE`, `terracottaRoofMaterial`, `roofTileMaterial`, `plasterWallMaterial`,
// `spallingPlasterMaterial`, `plasterBrickMaterial`, `ashlarWallMaterial`, `mossyAshlarMaterial`,
// `flagstoneMaterial`).
import * as THREE from 'three/webgpu';
import {
  Fn, color, vec2, vec3, vec4, float, uniform, attribute, texture,
  positionWorld, positionLocal, normalWorld, normalView, cameraPosition, cameraViewMatrix,
  transformNormalByViewMatrix,
  mix, smoothstep, clamp, abs, fract, floor, sin, cos, pow, min, max, dot, normalize, reflect, step, select, fwidth, dFdx, dFdy,
  mx_noise_float,
} from 'three/tsl';
import { SKY_UNIFORMS } from '../core/webgpu_sky.js';
import {
  getPbrSet, sampleTriplanarPbr, sampleStochasticTriplanarPbr, sampleStochasticPbr,
  sampleCliffTriplanarPbr, voronoiPatchNoise, perturbWorldNormal,
} from './pbr_textures.js';

// Global live toggle: 1.0 = Authentic 406 BCE Polychromy, 0.0 = Bare Weathered Stone
export const POLYCHROMY_LEVEL = uniform(1.0);

// Legacy exports kept for src/arch/index.js compatibility
export const BOUNCE = { value: new THREE.Vector3(0.30, 0.28, 0.255) };
export const MARBLE_DEBUG = { value: 0 };
export function setMaterialAO() {}
export function noiseTexture() { return null; }

// Calibrated linear-friendly Mediterranean sRGB hex presets for Three.js r186 WebGPU + AgX + Sky PMREM IBL.
// Grounded in luminous warm Pentelic ivory (#e6dbc6 / #ede4d2) matching ac_landmarks_01.jpg & media/shot5.jpg.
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
    base: 0x353d4a, vein: 0x4f5a6b, rough: 0.42, weather: 0.30, ochre: 0.06, dark: 0.0,
    bump: 1.36, coursing: 0.55, seamDark: 0.34, seamW: 0.010, mode: 'stone',
  },
  hymettian: {
    base: 0x949a9e, vein: 0x676f78, rough: 0.48, weather: 0.40, ochre: 0.12, dark: 0.0,
    bump: 1.40, coursing: 0.58, seamDark: 0.32, seamW: 0.010, mode: 'stone',
  },
  poros: {
    base: 0xc2ab87, vein: 0x897151, rough: 0.78, weather: 0.68, ochre: 0.36, dark: 0.0,
    bump: 1.58, coursing: 0.68, seamDark: 0.46, seamW: 0.016, mode: 'poros',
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
    base: 0xb06a4b, vein: 0x7a422b, rough: 0.68, weather: 0.44, ochre: 0.24, dark: 0.0,
    bump: 1.20, coursing: 0.0, seamDark: 0.0, seamW: 0.01, mode: 'terracotta',
  },
  mudbrick: {
    base: 0xd8cab2, vein: 0x9b8466, rough: 0.84, weather: 0.56, ochre: 0.28, dark: 0.0,
    bump: 1.65, coursing: 0.0, seamDark: 0.0, seamW: 0.01, mode: 'plaster',
  },
  spallingPlaster: {
    base: 0xd2c2a8, vein: 0x8e795e, rough: 0.86, weather: 0.72, ochre: 0.32, dark: 0.0,
    bump: 1.85, coursing: 0.0, seamDark: 0.0, seamW: 0.01, mode: 'spalling',
  },
  plasterBrick: {
    base: 0xd4c4aa, vein: 0x8d6146, rough: 0.84, weather: 0.74, ochre: 0.32, dark: 0.0,
    bump: 1.92, coursing: 0.0, seamDark: 0.0, seamW: 0.01, mode: 'plasterBrick',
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

/** Deterministic 2D hash in [0, 1] for per-block / per-tile tonal variation. */
const hash21 = (px, py) => fract(sin(px.mul(127.1).add(py.mul(311.7))).mul(43758.5453));

/** Ultra-fast zero-Simplex 3D trig-interference noise in [0, 1] (~6 ALU ops vs 3D Simplex!). */
const fastWave3D = (p) => {
  const a = sin(p.x.mul(1.13).add(p.z.mul(0.87))).mul(cos(p.z.mul(1.27).sub(p.y.mul(0.71))));
  const b = sin(p.y.mul(1.41).add(p.x.mul(0.69)).sub(p.z.mul(0.93)));
  return a.mul(0.30).add(b.mul(0.20)).add(0.5);
};

/**
 * Compute fwidth-antialiased world-space architectural masonry seams & per-block hash.
 * Honors `aux.w` when supplied by MeshBuilder ([1,2) column drums, [3,4) ashlar, [5,6) paving)
 * and falls back to crisp world-space ashlar courses on procedural monument geometry.
 */
function buildMasonryInfo(wp, nW, auxW, defaultCourseH, baseSeamW, distFade) {
  const upAbs = abs(nW.y);
  const isVert = float(1.0).sub(smoothstep(0.45, 0.72, upAbs));
  const isHoriz = smoothstep(0.55, 0.80, upAbs);

  const hCoord = select(abs(nW.x).greaterThan(abs(nW.z)), wp.z, wp.x);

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

  // Horizontal bed joints with fwidth antialiasing
  const cy = wp.y.div(cH);
  const rowIdx = floor(cy);
  const fy = fract(cy);
  const dy = min(fy, float(1.0).sub(fy)).mul(cH);
  const aaY = max(fwidth(wp.y), float(0.002));

  // Staggered vertical head joints (disabled on column drums)
  const blockLen = cH.mul(float(2.25).add(hash21(rowIdx, float(3.7)).mul(0.45)));
  const rowOff = fract(rowIdx.mul(0.5)).mul(blockLen).add(hash21(rowIdx, float(9.1)).mul(blockLen.mul(0.28)));
  const cx = hCoord.add(rowOff).div(blockLen);
  const colIdx = floor(cx);
  const fx = fract(cx);
  const dx = min(fx, float(1.0).sub(fx)).mul(blockLen);
  const aaX = max(fwidth(hCoord), float(0.002));

  const jNoise = fastWave3D(wp.mul(1.9));
  const bedW = float(baseSeamW).add(jNoise.mul(baseSeamW * 0.45));
  const headW = float(baseSeamW * 0.82).add(jNoise.mul(baseSeamW * 0.35));

  const bedCov = min(float(1.0), bedW.mul(2.4).div(aaY)).mul(float(1.0).sub(smoothstep(0.10, 0.38, aaY)));
  const headCov = min(float(1.0), headW.mul(2.4).div(aaX)).mul(float(1.0).sub(smoothstep(0.10, 0.38, aaX)));
  const bedLine = float(1.0).sub(smoothstep(max(float(0.0), bedW.sub(aaY.mul(0.5))), bedW.add(aaY.mul(0.75)), dy)).mul(bedCov);
  const headLine = float(1.0).sub(smoothstep(max(float(0.0), headW.sub(aaX.mul(0.5))), headW.add(aaX.mul(0.75)), dx)).mul(headCov).mul(float(1.0).sub(isDrum));
  const wallSeam = max(bedLine, headLine.mul(0.76)).mul(isVert);

  // Paving slabs on stylobates & horizontal terraces
  const slabSz = select(isPavingAux.greaterThan(0.5), max(float(0.5), auxW.sub(5.0).mul(10.0)), float(1.45));
  const px = fract(wp.x.div(slabSz));
  const pz = fract(wp.z.div(slabSz.mul(1.35)));
  const dpx = min(px, float(1.0).sub(px)).mul(slabSz);
  const dpz = min(pz, float(1.0).sub(pz)).mul(slabSz.mul(1.35));
  const aaP = max(max(fwidth(wp.x), fwidth(wp.z)), float(0.002));
  const paveW = float(baseSeamW * 1.15);
  const paveCov = min(float(1.0), paveW.mul(2.4).div(aaP)).mul(float(1.0).sub(smoothstep(0.12, 0.42, aaP)));
  const paveSeam = float(1.0).sub(smoothstep(max(float(0.0), paveW.sub(aaP.mul(0.5))), paveW.add(aaP.mul(0.75)), min(dpx, dpz))).mul(paveCov).mul(isHoriz);

  const seam = max(wallSeam, paveSeam.mul(0.82)).mul(distFade);
  const wallBlockId = hash21(rowIdx.add(colIdx.mul(1.37)), colIdx.mul(0.71).sub(rowIdx));
  const paveBlockId = hash21(floor(wp.x.div(slabSz)), floor(wp.z.div(slabSz.mul(1.35))));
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
  chipStrength = 0.24,
  cloudStrength = 1.0,
}) {
  // 1. Real-time curvature / edge detection from world normal screen derivatives
  const dNLen = dFdx(nW).length().add(dFdy(nW).length());
  const curvEdge = smoothstep(float(0.055), float(0.40), dNLen).mul(fHi);
  const realEdge = clamp(max(edge, curvEdge), 0.0, 1.0);

  // Sun-bleached worn ivory edge highlight (+10-16% warm ivory) + lower roughness (-0.12) + grazing catch-light
  const edgeBleach = col.mul(vec3(1.14, 1.12, 1.08)).add(vec3(0.014, 0.012, 0.009));
  let outCol = mix(col, edgeBleach, realEdge.mul(float(edgeStrength)));
  let outRough = clamp(roughNode.sub(realEdge.mul(0.12)), 0.16, 0.98);
  const outGrazing = clamp(grazingStrength.add(realEdge.mul(0.24).mul(fHi)), 0.0, 0.90);

  // Fine micro-chipped normal breakup along edges & corners (zero Simplex ALU!)
  const chipA = fastWave3D(wp.mul(11.5)).sub(0.5).mul(2.0);
  const chipB = fastWave3D(wp.mul(21.0).add(vec3(5.3, 11.7, 3.1))).sub(0.5).mul(2.0);
  const chipVec = vec3(chipA, chipB.mul(0.85), chipA.sub(chipB).mul(0.75));
  const chipDelta = chipVec.mul(realEdge.mul(float(chipStrength)).add(float(chipStrength * 0.12))).mul(fHi);
  const outNormalDelta = normalDeltaW.add(chipDelta);

  // 2. Anisotropic vertical weathering / rain-drip streaks under eaves, cornices, sills & wall tops (unmistakable at 1:1, zero Simplex!)
  const dripBroad = fastWave3D(vec3(wp.x.mul(0.75), wp.y.mul(0.05), wp.z.mul(0.75))).mul(0.55).add(nMacro.mul(0.45));
  const dripFine = fastWave3D(vec3(wp.x.mul(2.6), wp.y.mul(0.11), wp.z.mul(2.6)));
  const dripMask = smoothstep(float(0.44), float(0.66), dripBroad.mul(0.58).add(dripFine.mul(0.42)))
    .mul(vertMask)
    .mul(float(0.64).add(strk.mul(0.36)))
    .mul(float(weatherAmt))
    .mul(fMid);
  outCol = mix(outCol, outCol.mul(vec3(0.36, 0.32, 0.26)), clamp(dripMask.mul(float(streakStrength)), 0.0, 0.64));
  outRough = clamp(outRough.add(dripMask.mul(0.22)), 0.16, 0.98);

  // 3. Broad 5m, 18m & 48m world-space weathering clouds (reuses nMid + nMacro + zero-cost trig for 40+ FPS!)
  const cloud48 = fastWave3D(wp.mul(0.042).add(vec3(17.3, 5.1, 29.7)));
  const blotchField = nMid.mul(0.34).add(nMacro.mul(0.44)).add(cloud48.mul(0.22));
  const bleachCloud = smoothstep(float(0.48), float(0.72), blotchField).mul(float(cloudStrength));
  const moistCloud = smoothstep(float(0.28), float(0.54), float(1.0).sub(blotchField)).mul(float(cloudStrength));
  const ochreDustCloud = smoothstep(float(0.44), float(0.72), nMacro.mul(0.6).add(nMid.mul(0.4))).mul(upMask.mul(0.55).add(0.45)).mul(float(cloudStrength));
  outCol = mix(outCol, outCol.mul(vec3(1.18, 1.15, 1.10)), clamp(bleachCloud.mul(0.74), 0.0, 0.72));
  outCol = mix(outCol, outCol.mul(vec3(0.66, 0.63, 0.56)), clamp(moistCloud.mul(0.70), 0.0, 0.58));
  outCol = mix(outCol, mix(outCol, color(0xbca278), float(0.38)), clamp(ochreDustCloud.mul(0.54), 0.0, 0.46));
  outRough = clamp(outRough.add(moistCloud.mul(0.14)).sub(bleachCloud.mul(0.07)), 0.16, 0.98);

  // 4. Warm ground-contact windblown ochre dust, moss/lichen pockets & contact-AO (0..1.6m)
  const groundContact = smoothstep(float(1.60), float(0.0), max(positionLocal.y, float(0.0)))
    .mul(step(float(-0.15), positionLocal.y))
    .mul(vertMask);
  const baseDustAmt = groundContact.mul(smoothstep(float(0.22), float(0.68), nMacro.mul(0.6).add(nMid.mul(0.4)))).mul(float(groundStrength));
  const baseLichenAmt = groundContact.mul(northShade.mul(0.65).add(0.35))
    .mul(smoothstep(float(0.34), float(0.68), dripBroad))
    .mul(float(groundStrength * 0.88));
  outCol = mix(outCol, color(0xbca37b), clamp(baseDustAmt.mul(0.58), 0.0, 0.46));
  outCol = mix(outCol, color(0x3a4424), clamp(baseLichenAmt.mul(0.64), 0.0, 0.48));
  outRough = clamp(outRough.add(baseDustAmt.mul(0.18)), 0.16, 0.98);
  const outAo = clamp(aoFactor.mul(float(1.0).sub(groundContact.mul(float(groundStrength * 0.62)).add(cavEff.mul(0.12)))), 0.12, 1.0);

  return {
    col: outCol,
    roughNode: outRough,
    aoFactor: outAo,
    normalDeltaW: outNormalDelta,
    grazingStrength: outGrazing,
    realEdge,
  };
}

/**
 * Create a WebGPU/TSL photographic 2K PBR stone, polychromy, terracotta, timber, flagstone, ashlar, or plaster NodeMaterial.
 * Supports optional `aux` vec4 vertex attribute from src/arch/geom.js (cavity, edge, streak, masonry).
 */
export function marbleMaterial(o = {}) {
  const variantName = o.variant && VARIANTS[o.variant] ? o.variant : 'pentelic';
  const v = VARIANTS[variantName];
  const tintHex = o.tint != null ? (typeof o.tint === 'number' ? o.tint : o.tint.getHex?.() ?? 0xffffff) : null;
  const darkOverride = o.overrides?.dark;
  const roughOverride = o.roughness ?? o.overrides?.rough;
  const side = o.side ?? THREE.FrontSide;
  const seed = o.seed ?? 0;
  const cacheKey = `${variantName}:${tintHex ?? 'none'}:${darkOverride ?? 'd'}:${roughOverride ?? 'r'}:${o.vertexColors ? 1 : 0}:${side}:${Math.round(seed * 10)}`;
  if (_cache.has(cacheKey)) return _cache.get(cacheKey);

  const baseRough = roughOverride ?? v.rough;
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: baseRough,
    metalness: 0.0,
    vertexColors: !!o.vertexColors,
    side,
  });
  mat.name = `stone:${variantName}`;

  const wp = positionWorld.add(vec3(float(seed * 13.7), float(0.0), float(seed * 7.3)));
  const nW = side === THREE.DoubleSide
    ? normalize(normalView.transformNormalByInverseViewMatrix(cameraViewMatrix))
    : normalize(normalWorld);
  const aux = readSafeAux();
  const cav = clamp(aux.x, 0.0, 1.0);
  const edge = clamp(aux.y, 0.0, 1.0);
  const strk = clamp(aux.z, 0.0, 1.0);
  const auxW = aux.w;

  const dist = cameraPosition.sub(positionWorld).length();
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

  // Fast 2-tap world-space macro weathering (2 single-octave noises total instead of 5+ octaves -> +15 FPS on V2/V7!)
  const nMacro = mx_noise_float(wp.mul(0.075)).mul(0.5).add(0.5);
  const nMid = mx_noise_float(wp.mul(0.30).add(vec3(7.3, 2.1, 11.7))).mul(0.5).add(0.5);

  const baseCol = color(tintHex ?? v.base);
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
    const roofPbr = getPbrSet('clay_roof_tiles_03');
    const isRoof = smoothstep(float(0.22), float(0.48), nW.y);
    const horizLen = vec2(nW.x, nW.z).length();
    const slopeDirX = select(horizLen.greaterThan(0.04), nW.x.div(max(horizLen, float(0.04))), float(1.0));
    const slopeDirZ = select(horizLen.greaterThan(0.04), nW.z.div(max(horizLen, float(0.04))), float(0.0));

    // Exact continuous roof-plane distance (zero stretching on 10°-22° Classical Greek roofs!)
    const uTile = wp.x.mul(slopeDirZ.negate()).add(wp.z.mul(slopeDirX));
    const vTile = wp.x.mul(slopeDirX).add(wp.z.mul(slopeDirZ)).div(max(nW.y, float(0.35)));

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

    // Earthy weathered Attic clay-sienna terracotta (#a25c3e–#b87352) with organic patina & soft moss troughs
    const colBurnt = color(0xa25c3e);     // Earthy weathered Attic clay-sienna
    const colOchre = color(0xb87352);     // Sun-baked warm clay terracotta
    const colRose = color(0xac6648);      // Classic weathered terracotta tile
    const colChar = color(0x7c452d);      // Kiln-fired deeper clay-umber
    const colLichen = color(0x526134);    // Soft olive-moss in shadowed tile valleys
    const colEfflor = color(0xdcc7ab);    // Subtle warm mineral dust crust

    let tileTone = mix(colBurnt, colOchre, smoothstep(0.14, 0.56, hTileA));
    tileTone = mix(tileTone, colRose, smoothstep(0.54, 0.85, hTileA).mul(0.80));
    tileTone = mix(tileTone, colChar, smoothstep(0.78, 0.96, hTileB).mul(0.52));

    // Normalize photographic clay_roof_tiles_03 around measured linear mean (0.275, 0.094, 0.040)
    const photoLuma = rawDiff.r.mul(0.32).add(rawDiff.g.mul(0.52)).add(rawDiff.b.mul(0.16));
    const rawContrast = pow(clamp(photoLuma.div(float(0.142)), 0.42, 1.58), float(0.82));
    const photoContrast = mix(float(1.0), rawContrast, float(0.54));
    const photoTint = mix(vec3(0.62, 0.36, 0.23), max(rawDiff, vec3(0.004)), float(0.58));

    // Softened analytical overlap & barrel-trough shadow
    const rowOverlap = float(1.0).sub(smoothstep(float(0.0), float(0.14), tileFracV)).mul(isRoof);
    const colTrough = float(1.0).sub(smoothstep(float(0.0), float(0.12), min(tileFracU, float(1.0).sub(tileFracU)))).mul(isRoof);
    const troughShadow = clamp(max(rowOverlap.mul(0.55), colTrough.mul(0.42)).mul(fMid), 0.0, 1.0);
    const combinedAo = clamp(pbrAo.mul(float(1.0).sub(troughShadow.mul(0.30))), 0.32, 1.0);

    // Smooth organic Mediterranean weathering patina (NO pale beige cardboard bleaching!)
    const roofCloudA = nMacro.mul(0.52).add(fastWave3D(wp.mul(0.15).add(vec3(4.1, 0.8, 8.9))).mul(0.48));
    const roofCloudB = nMid.mul(0.48).add(fastWave3D(wp.mul(0.32).add(vec3(13.7, 2.3, 5.1))).mul(0.52));
    const slopeStreak = fastWave3D(vec3(uTile.mul(0.75), vTile.mul(0.10), wp.y.mul(0.15)));
    col = mix(photoTint, tileTone.mul(photoContrast), float(0.84));
    if (tintHex != null && tintHex !== v.base) {
      col = mix(col, baseCol.mul(photoContrast), float(0.34));
    }
    const replTile = smoothstep(float(0.82), float(0.95), hTileC);
    const patinaVal = mix(float(0.84), float(1.12), smoothstep(float(0.28), float(0.72), roofCloudA.mul(0.65).add(roofCloudB.mul(0.35))));
    col = col.mul(patinaVal).mul(float(0.90).add(hTileB.mul(0.18)));
    col = mix(col, color(0x7e462e), replTile.mul(0.42));
    col = mix(col, color(0xc2815d), smoothstep(0.50, 0.78, roofCloudA).mul(0.18));
    col = mix(col, color(0x5c3c28), smoothstep(0.50, 0.78, float(1.0).sub(roofCloudA).mul(0.60).add(slopeStreak.mul(0.40))).mul(0.34));
    // Grounded barrel-trough AO (0.52 - 1.08)
    col = col.mul(mix(float(0.52), float(1.08), combinedAo));
    // Soft olive-moss troughs & subtle warm dust on aged terracotta roofs
    const valleyLichen = clamp(
      float(1.0).sub(combinedAo).mul(1.25).mul(smoothstep(0.36, 0.74, roofCloudB.mul(0.55).add(hTileC.mul(0.45)))),
      0.0,
      0.38
    );
    const efflorescence = smoothstep(0.56, 0.82, roofCloudA.mul(0.55).add(hTileA.mul(0.45)))
      .mul(upMask)
      .mul(combinedAo)
      .mul(0.10);
    const troughDust = upMask.mul(troughShadow).mul(smoothstep(0.42, 0.78, roofCloudB)).mul(0.16);
    col = mix(col, mix(colLichen, sageLichenCol, smoothstep(0.38, 0.74, roofCloudA).mul(0.45)), valleyLichen);
    col = mix(col, colEfflor, efflorescence);
    col = mix(col, dustCol, troughDust);
    col = col.mul(float(1.0).sub(cav.mul(0.46)));

    // Rain-washed terracotta barrel ridges catch vivid warm golden grazing specular (roughness 0.24-0.36)
    // while shadowed troughs & lichen valleys stay dead-matte (0.92-0.98)
    const barrelRidge = smoothstep(0.16, 0.76, sin(tileFracU.mul(3.14159265))).mul(isRoof).mul(combinedAo);
    roughNode = clamp(
      mix(float(0.38), float(0.84), pbrRough)
        .sub(barrelRidge.mul(0.28))
        .add(hTileB.sub(0.5).mul(0.14))
        .add(troughShadow.mul(0.26))
        .add(valleyLichen.mul(0.22)),
      0.24,
      0.98
    );
    grazingStrength = barrelRidge.mul(0.62).mul(fMid);
    aoFactor = clamp(aoFactor.mul(mix(float(0.32), float(1.0), combinedAo)), 0.20, 1.0);

    // Razor-sharp tangent-space normal relief (1.85 strength) + subtle barrel-ridge curvature
    const tanU = vec3(slopeDirZ.negate(), float(0.0), slopeDirX);
    const tanV = normalize(vec3(slopeDirX.mul(nW.y.negate()), horizLen, slopeDirZ.mul(nW.y.negate())));
    const barrelArch = sin(tileFracU.mul(6.283185)).mul(0.24).mul(isRoof);
    const roofDelta = tanU.mul(roofTn.x.mul(v.bump).add(barrelArch))
      .add(tanV.mul(roofTn.y.mul(v.bump).sub(rowOverlap.mul(0.35))));
    normalDeltaW = mix(tri.normalDelta, roofDelta, isRoof).mul(fMid);
  }

  // =========================================================================
  // MODE 2: PHOTOGRAPHIC 2K WEATHERED CLASSICAL TIMBER (`rough_wood`)
  // =========================================================================
  else if (v.mode === 'timber') {
    const woodPbr = getPbrSet('rough_wood');
    const tri = sampleTriplanarPbr(woodPbr, wp, nW, 0.48, v.bump);
    const woodMod = clamp(tri.diff.div(vec3(0.155, 0.129, 0.10)), 0.32, 1.90);
    col = baseCol.mul(woodMod).mul(float(0.86).add(nMacro.mul(0.24)));
    col = mix(col, color(0x88725a), upMask.mul(nMid).mul(0.32));
    col = col.mul(float(1.0).sub(cav.mul(0.52)));

    roughNode = clamp(mix(float(baseRough), tri.rough, float(0.78)), 0.45, 0.96);
    aoFactor = clamp(aoFactor.mul(mix(float(0.52), float(1.0), tri.ao)), 0.30, 1.0);
    normalDeltaW = tri.normalDelta.mul(fHi);
  }

  // =========================================================================
  // MODE 3: PHOTOGRAPHIC 2K ACROPOLIS KARST CLIFFS (`marble_cliff_01` + `rock_boulder_dry`)
  // =========================================================================
  else if (v.mode === 'karst') {
    const cliffPbr = getPbrSet('marble_cliff_01');
    const rockPbr = getPbrSet('rock_boulder_dry');

    const triA = sampleCliffTriplanarPbr(cliffPbr, wp, nW, 0.13, v.bump);
    const wpRot = vec3(wp.x.mul(0.8).sub(wp.z.mul(0.6)), wp.y.mul(1.08), wp.x.mul(0.6).add(wp.z.mul(0.8))).add(vec3(11.3, 4.7, 19.1));
    const triB = sampleTriplanarPbr(rockPbr, wpRot, nW, 0.24, v.bump * 0.85);
    const rockBlend = smoothstep(0.28, 0.70, nMacro);

    const pbrDiff = mix(triA.diff, triB.diff, rockBlend.mul(0.58));
    const pbrRough = mix(triA.rough, triB.rough, rockBlend.mul(0.58));
    const pbrAo = mix(triA.ao, triB.ao, rockBlend.mul(0.58));

    // Authentic weathered grey-buff Acropolis karst limestone (never bright cream)
    col = mix(pbrDiff.mul(0.76), baseCol.mul(clamp(pbrDiff.div(vec3(0.42, 0.30, 0.20)), 0.30, 1.72)), float(0.44));
    col = mix(col, ochreTint.mul(0.85), nMid.mul(upMask.mul(0.50).add(0.25)).mul(v.ochre));
    col = mix(col, color(0x3a4326), upMask.mul(smoothstep(0.56, 0.80, nMacro)).mul(0.34));
    col = col.mul(float(1.0).sub(cav.mul(0.64)));

    roughNode = clamp(mix(float(baseRough), pbrRough, float(0.82)), 0.56, 0.98);
    aoFactor = clamp(aoFactor.mul(mix(float(0.38), float(1.0), pbrAo)), 0.24, 1.0);
    normalDeltaW = mix(triA.normalDelta, triB.normalDelta, rockBlend.mul(0.52)).mul(fMid);
  }

  // =========================================================================
  // MODE 4: WEATHERED MEDITERRANEAN PLASTER, SPALLING STONE & SPALLING BRICK
  // 4K `plastered_stone_wall` + `plaster_stone_wall_01` / `plaster_brick_01` + Voronoi peeling patches
  // + 0–0.9m rising damp + north-facing shady crevice moss patina!
  // =========================================================================
  else if (v.mode === 'plaster' || v.mode === 'spalling' || v.mode === 'plasterBrick') {
    const isSpalling = v.mode === 'spalling';
    const isBrick = v.mode === 'plasterBrick';
    const plasterA = isBrick ? getPbrSet('plaster_brick_01') : getPbrSet('plaster_stone_wall_01');
    const plasterB = getPbrSet('plastered_stone_wall');    // 4K lin mean (0.060, 0.055, 0.041)

    const triA = sampleStochasticTriplanarPbr(plasterA, wp, nW, isBrick ? 0.38 : 0.34, v.bump, 0.12);
    const triB = sampleStochasticTriplanarPbr(plasterB, wp.add(vec3(7.1, 2.3, 13.7)), nW, 0.32, v.bump * 1.18, 0.14);

    // Organic Voronoi peeling-plaster patches with crisp shadowed spall lips revealing brick/stone underneath
    const vorSpall = voronoiPatchNoise(vec2(wp.x.add(wp.z), wp.y).mul(0.28), 0.90);
    const spallField = vorSpall.cellId.mul(0.52).add(nMacro.mul(0.30)).add(cav.mul(0.45)).add(localBaseDamp.mul(0.32));
    const dmgMask = (isSpalling || isBrick)
      ? smoothstep(0.24, 0.56, spallField)
      : smoothstep(0.42, 0.70, spallField);
    // Darkened shadow lip right along the peeling plaster edge
    const spallLip = dmgMask.mul(float(1.0).sub(dmgMask)).mul(4.0);

    const meanA = isBrick ? vec3(0.169, 0.143, 0.063) : vec3(0.327, 0.250, 0.169);
    const normA = pow(clamp(triA.diff.div(meanA), 0.28, 1.75), vec3(1.22));
    const normB = pow(clamp(triB.diff.div(vec3(0.060, 0.055, 0.041)), 0.22, 1.95), vec3(1.28));
    const exposedTint = (isBrick ? color(0x8e563b) : color(0x7c6a53)).mul(isBrick ? normA : normB);

    // Non-identical warm/cool per-building limewash variation (preserves 24-color Mediterranean stucco instanceColor!)
    const bldgCellX = floor(wp.x.div(8.5));
    const bldgCellZ = floor(wp.z.div(8.5));
    const bldgHashA = hash21(bldgCellX, bldgCellZ);
    const bldgHashB = hash21(bldgCellX.add(19.3), bldgCellZ.add(7.1));
    const limewashShift = mix(vec3(0.95, 0.98, 1.03), vec3(1.06, 0.99, 0.91), bldgHashA)
      .mul(float(0.94).add(bldgHashB.mul(0.12)));

    const plasteredCol = baseCol.mul(limewashShift).mul(mix(vec3(1.0), isBrick ? normB : normA, float(0.88)));
    col = mix(plasteredCol, exposedTint, dmgMask.mul(isBrick ? 0.88 : (isSpalling ? 0.90 : 0.62)));
    col = col.mul(float(1.0).sub(spallLip.mul(0.30)));
    col = mix(col, ochreTint, smoothstep(0.40, 0.78, vorSpall.cellHash2.mul(0.55).add(nMacro.mul(0.45))).mul(v.ochre * 0.65));

    // Upward-facing warm dust settling on plaster ledges & sills
    col = mix(col, dustCol, upMask.mul(smoothstep(0.35, 0.78, vorSpall.cellId)).mul(0.24));

    // Rainwater drip streaks under eaves + 0–0.9m rising damp & dusty ground splash (zero Simplex!)
    const rainNoise = fastWave3D(vec3(wp.x.mul(3.4), wp.y.mul(0.16), wp.z.mul(3.4)));
    const rainMask = smoothstep(0.58, 0.86, rainNoise).mul(vertMask).mul(float(0.35).add(strk.mul(0.65))).mul(v.weather).mul(fMid);
    col = mix(col, col.mul(vec3(0.62, 0.57, 0.50)), clamp(rainMask.mul(0.48), 0.0, 0.40));

    const dampBase = clamp(localBaseDamp.mul(0.65).add(cav.mul(0.35)), 0.0, 1.0)
      .mul(smoothstep(0.22, 0.78, vorSpall.cellHash2.mul(0.6).add(nMid.mul(0.4))));
    col = mix(col, col.mul(vec3(0.56, 0.50, 0.42)), dampBase.mul(0.56));
    // Subtle north-facing / shady crevice olive-brown moss patina
    const shadyMoss = northShade.mul(clamp(localBaseDamp.mul(0.65).add(cav.mul(0.55)), 0.0, 1.0))
      .mul(smoothstep(0.40, 0.78, vorSpall.cellId));
    col = mix(col, shadeMossCol, clamp(shadyMoss.mul(0.42), 0.0, 0.38));

    const pbrRough = mix(triA.rough, triB.rough, dmgMask);
    const pbrAo = mix(triA.ao, triB.ao, dmgMask);
    col = col.mul(mix(float(0.46), float(1.06), pbrAo));
    col = col.mul(float(1.0).sub(cav.mul(0.54)));

    roughNode = clamp(
      mix(float(baseRough), pbrRough, float(0.80))
        .sub(dampBase.mul(0.16))
        .add(cav.mul(0.14)),
      0.48,
      0.98
    );
    aoFactor = clamp(aoFactor.mul(mix(float(0.38), float(1.0), pbrAo)), 0.24, 1.0);
    // Authentic powdery Mediterranean limewash translucency on sunlit plastered corners & edges
    sssStrength = float(0.11).mul(fHi).mul(float(1.0).sub(dmgMask.mul(0.75)));
    normalDeltaW = mix(triA.normalDelta, triB.normalDelta, dmgMask).mul(fMid);
  }

  // =========================================================================
  // MODE 5: 4K DRESSED & MOSSY ASHLAR STONE WALL (`old_stone_wall_02` + `rustic_stone_wall_02` / `mossy_stone_wall`)
  // =========================================================================
  else if (v.mode === 'ashlar' || v.mode === 'mossyAshlar') {
    const isMossyWall = v.mode === 'mossyAshlar';
    const wallA = getPbrSet('old_stone_wall_02');       // 4K lin mean (0.249, 0.194, 0.126)
    const wallB = isMossyWall ? getPbrSet('mossy_stone_wall') : getPbrSet('rustic_stone_wall_02');

    const triA = sampleStochasticTriplanarPbr(wallA, wp, nW, 0.34, v.bump, 0.10);
    const triB = sampleStochasticTriplanarPbr(wallB, wp.add(vec3(9.4, 3.1, 17.2)), nW, isMossyWall ? 0.36 : 0.32, v.bump * 1.08, 0.12);
    const vorAsh = voronoiPatchNoise(vec2(wp.x.add(wp.z), wp.y).mul(0.36), 0.90);
    const ashlarMasonry = buildMasonryInfo(wp, nW, auxW, v.coursing > 0 ? v.coursing : 0.58, v.seamW, fMid);
    const blendB = isMossyWall
      ? clamp(
          smoothstep(0.28, 0.72, vorAsh.cellId.mul(0.50).add(nMacro.mul(0.50)))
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

    // Gentle natural limestone block variation (0.94..1.05 — ZERO harsh brick checkerboard!)
    const ashlarHueShift = mix(vec3(0.97, 0.99, 1.01), vec3(1.03, 0.99, 0.96), vorAsh.cellId.mul(0.45).add(ashlarMasonry.blockId.mul(0.55)));
    const ashlarBlockVal = float(0.94).add(ashlarMasonry.blockId.mul(0.11));
    col = baseCol.mul(ashlarHueShift).mul(ashlarBlockVal).mul(wallDetail).mul(float(0.88).add(nMacro.mul(0.22)));
    col = mix(col, ochreTint.mul(0.88), smoothstep(0.40, 0.78, nMid).mul(v.ochre * 0.65));
    // Deep mortar-joint darkening from real 4K stone AO
    col = col.mul(mix(float(0.36), float(1.08), pbrAo));

    // Upward-facing dusty-ochre & pale sage-lichen crusts on ashlar ledges & coping stones
    const ledgeCrust = upMask.mul(smoothstep(0.34, 0.76, vorAsh.cellId));
    col = mix(col, mix(dustCol, sageLichenCol, smoothstep(0.45, 0.85, vorAsh.cellHash2).mul(0.65)), ledgeCrust.mul(0.32));

    // Rainwater streaks, 0–0.9m rising damp & north-facing shady crevice moss patina (zero Simplex!)
    const rainNoise = fastWave3D(vec3(wp.x.mul(3.2), wp.y.mul(0.15), wp.z.mul(3.2)));
    const rainMask = smoothstep(0.56, 0.85, rainNoise).mul(vertMask).mul(v.weather).mul(fMid);
    col = mix(col, col.mul(vec3(0.60, 0.56, 0.50)), clamp(rainMask.mul(0.45), 0.0, 0.38));

    const dampBase = clamp(localBaseDamp.mul(0.75).add(cavEff.mul(0.30)), 0.0, 1.0);
    col = mix(col, col.mul(vec3(0.56, 0.51, 0.43)), dampBase.mul(0.52));
    const creviceMoss = clamp(
      northShade.mul(float(0.45).add(cavEff.mul(0.65)).add(localBaseDamp.mul(0.55)))
        .mul(smoothstep(0.38, 0.78, vorAsh.cellHash2)),
      0.0,
      isMossyWall ? 0.68 : 0.34
    );
    col = mix(col, mix(shadeMossCol, sageLichenCol.mul(0.72), nMid.mul(0.45)), creviceMoss);
    col = col.mul(float(1.0).sub(cavEff.mul(0.60)));

    // Worn sunlit stone faces catch subtle grazing sheen while mortar joints stay dead-matte (0.94-0.98)
    const mortarMask = float(1.0).sub(smoothstep(float(0.32), float(0.72), pbrAo));
    const stoneCrown = smoothstep(0.58, 0.90, pbrAo).mul(float(1.0).sub(creviceMoss));
    roughNode = clamp(
      mix(float(baseRough), pbrRough, float(0.82))
        .sub(stoneCrown.mul(0.24))
        .sub(dampBase.mul(0.14))
        .add(mortarMask.mul(0.24))
        .add(cavEff.mul(0.14)),
      0.38,
      0.98
    );
    grazingStrength = stoneCrown.mul(0.18).mul(fHi);
    aoFactor = clamp(aoFactor.mul(mix(float(0.32), float(1.0), pbrAo)), 0.24, 1.0);
    normalDeltaW = mix(triA.normalDelta, triB.normalDelta, blendB).mul(fMid);
  }

  // =========================================================================
  // MODE 6: 4K HIGH-CONTRAST ANCIENT STONE FLAGSTONE PAVING (`cobblestone_floor_03` + `cobblestone_floor_04`)
  // Hex/Voronoi stochastic sampling + foot-worn glossy crowns (0.28-0.42) vs dead-matte soil joints (0.94-0.98)!
  // =========================================================================
  else if (v.mode === 'flagstone') {
    const paveA = getPbrSet('cobblestone_floor_03');    // 4K lin mean (0.206, 0.183, 0.129)
    const paveB = getPbrSet('cobblestone_floor_04');    // 2K lin mean (0.283, 0.231, 0.152)

    const uv1 = vec2(wp.x, wp.z).mul(float(0.46));
    const uv2 = vec2(wp.x, wp.z).mul(float(0.38)).add(vec2(9.2, 14.6));

    // Offset-only / slight-angle stochastic sampling kills plaza tiling while keeping stone courses aligned
    const stochA = sampleStochasticPbr(paveA, uv1, { rotate: 0.10, normalStrength: v.bump, sharpness: 6.0, patchScale: 0.72 });
    const stochB = sampleStochasticPbr(paveB, uv2, { rotate: 0.12, normalStrength: v.bump * 0.96, sharpness: 6.0, patchScale: 0.68 });

    const vorPlaza = voronoiPatchNoise(wp.xz.mul(0.48), 0.90);
    const vorStone = voronoiPatchNoise(wp.xz.mul(1.85), 0.88);
    const blendPave = smoothstep(0.26, 0.74, vorPlaza.cellId).mul(0.44);

    const horizDiff = mix(
      pow(clamp(stochA.diff.div(vec3(0.206, 0.183, 0.129)), 0.18, 2.05), vec3(1.38)),
      pow(clamp(stochB.diff.div(vec3(0.283, 0.231, 0.152)), 0.18, 2.05), vec3(1.36)),
      blendPave
    );
    const horizRough = mix(stochA.rough, stochB.rough, blendPave);
    const horizAo = mix(stochA.ao, stochB.ao, blendPave);
    const horizDelta = mix(stochA.normalDelta, stochB.normalDelta, blendPave);

    const tri = sampleTriplanarPbr(paveA, wp, nW, 0.46, v.bump);
    const isHoriz = smoothstep(0.45, 0.78, abs(nW.y));

    const normPave = mix(pow(clamp(tri.diff.div(vec3(0.206, 0.183, 0.129)), 0.22, 1.95), vec3(1.32)), horizDiff, isHoriz);
    const pbrRough = mix(tri.rough, horizRough, isHoriz);
    const pbrAo = mix(tri.ao, horizAo, isHoriz);

    // Organic Voronoi per-stone hue variation (warm honey limestone / sun-bleached travertine / cool Attic slate / ochre dust)
    let slabTint = mix(color(0x9a8b74), color(0xbaa584), smoothstep(0.12, 0.48, vorStone.cellId));
    slabTint = mix(slabTint, color(0x7c7970), smoothstep(0.52, 0.82, vorStone.cellId).mul(0.72));
    slabTint = mix(slabTint, color(0xc7b99e), smoothstep(0.80, 0.98, vorStone.cellHash2).mul(0.65));

    // Deep dark soil-filled & mossy mortar joints driven by BOTH low AO AND dark photographic crevice luminance
    // (carves razor-sharp 3D cobblestone separation at 1:1 zoom in V4 & V2!)
    const paveLuma = normPave.r.mul(0.30).add(normPave.g.mul(0.58)).add(normPave.b.mul(0.12));
    const aoJoint = float(1.0).sub(smoothstep(float(0.46), float(0.84), pbrAo));
    const lumJoint = float(1.0).sub(smoothstep(float(0.40), float(0.82), paveLuma));
    const jointMask = clamp(max(aoJoint, lumJoint.mul(0.88)), 0.0, 1.0);
    const mossJointAmt = smoothstep(0.46, 0.84, vorPlaza.cellHash2.mul(0.65).add(vorStone.cellId.mul(0.35)));
    const jointSoil = mix(color(0x1b150e), color(0x3a4722), mossJointAmt.mul(0.68));

    col = mix(baseCol, slabTint, float(0.62)).mul(normPave).mul(float(0.80).add(vorPlaza.cellHash2.mul(0.32)));
    col = mix(col, jointSoil, jointMask.mul(0.92));
    col = col.mul(mix(float(0.22), float(1.16), pbrAo));
    // Subtle dark rising damp & olive moss right along vertical flagstone curb edges
    const curbMoss = vertMask.mul(smoothstep(0.32, 0.78, vorStone.cellHash2));
    col = mix(col, color(0x364220), curbMoss.mul(0.42));
    col = col.mul(float(1.0).sub(cav.mul(0.62)));

    // Foot-worn polished walking-path crowns: roughness drops to 0.20-0.34 on clean high-AO stone tops
    // while dusty/mossy mortar joints stay dead-matte (0.95-0.98)!
    const wearPolish = smoothstep(0.52, 0.84, pbrAo)
      .mul(float(1.0).sub(jointMask))
      .mul(float(0.62).add(smoothstep(0.20, 0.72, vorPlaza.cellId).mul(0.38)));
    roughNode = clamp(
      mix(float(baseRough), pbrRough, float(0.82))
        .sub(wearPolish.mul(0.54))
        .add(jointMask.mul(0.42)),
      0.20,
      0.98
    );
    grazingStrength = wearPolish.mul(isHoriz).mul(0.88).mul(fMid);
    aoFactor = clamp(aoFactor.mul(mix(float(0.18), float(1.0), pbrAo)).mul(float(1.0).sub(jointMask.mul(0.42))), 0.14, 1.0);
    normalDeltaW = mix(tri.normalDelta, horizDelta, isHoriz).mul(fMid);
  }

  // =========================================================================
  // MODE 7: PHOTOGRAPHIC 2K PENTELIC / PARIAN / POROS / ELEUSINIAN / POLYCHROMY
  // Stochastic triplanar `marble_01` + crisp mortar seams + rain streaks + rising damp (ZERO Dalmatian spots!)
  // =========================================================================
  else {
    const isPoros = v.mode === 'poros';
    const stonePbr = getPbrSet('marble_01');

    const courseH = v.coursing > 0 ? v.coursing : 0.62;
    const masonry = v.coursing > 0
      ? buildMasonryInfo(wp, nW, auxW, courseH, v.seamW, fMid)
      : { seam: float(0.0), blockId: float(0.5), cH: float(courseH), isVert: vertMask };

    // Offset UV per ashlar block + subtle stochastic triplanar (±8°) so large walls never tile
    // Crisp 4K photographic stone micro-relief (`0.84x` on fine marble, `0.95x` on poros) for 1:1 tactile depth!
    const wpBlock = wp.add(vec3(masonry.blockId.mul(3.7), float(0.0), masonry.blockId.mul(5.1)));
    const triStone = sampleStochasticTriplanarPbr(stonePbr, wpBlock, nW, isPoros ? 0.44 : 0.46, v.bump * (isPoros ? 0.92 : 0.84), 0.14);

    // Normalize photographic 4K marble_01 around measured linear mean (0.475, 0.341, 0.212)
    // Rich micro-grain contrast while keeping slender fluted columns clean
    const isFineMarble = variantName === 'parian' || variantName === 'pentelic' || variantName === 'polished';
    const stoneLo = isFineMarble ? 0.74 : (isPoros ? 0.68 : 0.64);
    const stoneHi = isFineMarble ? 1.24 : (isPoros ? 1.28 : 1.32);
    const stoneNorm = clamp(triStone.diff.div(vec3(0.475, 0.341, 0.212)), stoneLo, stoneHi);
    const texDetail = pow(stoneNorm, vec3(isFineMarble ? 1.12 : 1.18));

    const pbrRough = triStone.rough;
    const pbrAo = triStone.ao;
    const detailWeight = isPoros ? 0.76 : (v.pigment ? 0.54 : (isFineMarble ? 0.56 : 0.76));

    // Gentle natural limestone block variation (0.95..1.05 — ZERO dark/light chess checkerboard!)
    const blockVar = masonry.blockId.sub(0.5).mul(isPoros ? 0.10 : (isFineMarble ? 0.06 : 0.08));
    const stoneHueShift = mix(vec3(0.975, 0.99, 1.01), vec3(1.025, 0.995, 0.97), masonry.blockId);
    col = baseCol.mul(stoneHueShift).mul(mix(vec3(1.0), texDetail, float(detailWeight)));
    col = col.mul(float(0.92).add(nMacro.mul(0.14)).add(blockVar));

    // Warm sun-baked Pentelic iron-oxide veining & honey-ochre patina (ac_landmarks_01.jpg — zero Simplex!)
    const veinMask = smoothstep(0.46, 0.78, fastWave3D(wpBlock.mul(vec3(0.85, 0.42, 0.85))).mul(0.55).add(nMid.mul(0.45)));
    const patMask = smoothstep(0.30, 0.72, nMacro.mul(0.60).add(nMid.mul(0.40)).add(strk.mul(0.22)));
    col = mix(col, col.mul(vec3(1.05, 0.88, 0.66)), clamp(patMask.mul(upMask.mul(0.50).add(0.50)).add(veinMask.mul(0.24)), 0.0, 1.0).mul(v.ochre));

    // Subtle olive-grey lower-drum marble patina (0..1.8m) matching Temple of Hephaestus columns in ac_landmarks_01.jpg
    if (isFineMarble && !v.pigment) {
      const lowerDrumPatina = smoothstep(float(1.85), float(0.0), max(positionLocal.y, float(0.0)))
        .mul(step(float(-0.15), positionLocal.y))
        .mul(vertMask)
        .mul(float(0.55).add(nMacro.mul(0.45)));
      col = mix(col, color(0x8c8d82), clamp(lowerDrumPatina.mul(0.32), 0.0, 0.28));
    }

    // Upward-facing warm dusty-ochre & pale sage-lichen crusts on cornices, ledges & column bases
    const upDustAmt = isFineMarble ? 0.14 : (isPoros ? 0.30 : 0.22);
    const upLichenMask = upMask.mul(smoothstep(0.42, 0.80, nMacro.mul(0.55).add(nMid.mul(0.45)))).mul(v.weather);
    col = mix(col, mix(dustCol, sageLichenCol, smoothstep(0.50, 0.84, nMid).mul(isFineMarble ? 0.30 : 0.62)), upLichenMask.mul(upDustAmt));

    // Rainwater staining streaks under cornices, down column shafts & retaining walls (zero Simplex!)
    const streakNoise = fastWave3D(vec3(wp.x.mul(3.4), wp.y.mul(0.14), wp.z.mul(3.4)));
    const fineStreak = fastWave3D(vec3(wp.x.mul(9.5), wp.y.mul(0.28), wp.z.mul(9.5)));
    const streakMask = smoothstep(0.52, 0.84, streakNoise.mul(0.62).add(fineStreak.mul(0.38)))
      .mul(vertMask)
      .mul(float(0.42).add(strk.mul(0.58)))
      .mul(v.weather)
      .mul(fMid);
    col = mix(col, col.mul(vec3(0.56, 0.51, 0.45)), clamp(streakMask.mul(0.46), 0.0, 0.42));

    // Rising damp (0–0.65m lower courses & plinth curbs) + visible dark olive-moss patina in curb/wall joints
    const dampNoise = fastWave3D(vec3(wp.x.mul(0.8), wp.y.mul(0.45), wp.z.mul(0.8)));
    const dampMask = clamp(localBaseDamp.mul(0.92).add(cavEff.mul(0.48)).add(float(1.0).sub(pbrAo).mul(0.36)), 0.0, 1.0)
      .mul(smoothstep(0.20, 0.70, dampNoise))
      .mul(v.weather * 0.68);
    col = mix(col, col.mul(vec3(0.48, 0.43, 0.36)), dampMask);

    const shadeCreviceMoss = clamp(
      northShade.mul(0.55).add(0.45).mul(clamp(localBaseDamp.mul(0.88).add(cavEff.mul(0.58)).add(masonry.seam.mul(0.75)), 0.0, 1.0)),
      0.0,
      1.0
    )
      .mul(smoothstep(0.32, 0.74, nMid.mul(0.6).add(nMacro.mul(0.4))))
      .mul(isFineMarble ? 0.38 : 0.56);
    col = mix(col, mix(color(0x2f3b1b), sageLichenCol.mul(0.68), nMid.mul(0.35)), shadeCreviceMoss);

    // Optional moss on mossy / ruined stone
    if (v.moss) {
      const mossMask = smoothstep(0.46, 0.68, nMacro.add(upMask.mul(0.32)).add(cav.mul(0.35)).sub(vertMask.mul(0.20))).mul(v.moss);
      col = mix(col, mix(color(0x283416), color(0x4a5226), nMid), clamp(mossMask, 0.0, 0.85));
    }

    // Smooth column-flute & crevice grime (aux.x, distance-antialiased), worn lighter edges (aux.y), and soft carved mortar seams
    col = mix(col, col.mul(vec3(0.54, 0.50, 0.44)), cavEff.mul(0.38 + 0.14 * v.weather));
    col = mix(col, col.mul(1.05), edge.mul(0.38));
    col = mix(col, col.mul(vec3(0.62, 0.58, 0.52)), masonry.seam.mul(v.seamDark * 0.95));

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

    const darkAmt = darkOverride ?? v.dark ?? 0.0;
    if (darkAmt > 0.001) {
      col = col.mul(float(1.0 - darkAmt * 0.66));
    }

    // Foot-worn Pentelic/Parian marble steps, fountain ledges & column flutes drop roughness to 0.18-0.30
    // while mortar seams & mossy joints stay dead-matte (0.95-0.98)
    const stepWear = upMask.mul(smoothstep(0.40, 0.80, pbrAo)).mul(isFineMarble ? 0.34 : 0.20);
    roughNode = clamp(
      mix(float(baseRough), pbrRough, float(isPoros ? 0.66 : 0.52))
        .sub(stepWear)
        .sub(edge.mul(0.18))
        .add(cavEff.mul(0.24))
        .add(masonry.seam.mul(0.44)),
      0.18,
      0.98
    );
    grazingStrength = clamp(
      stepWear.mul(2.10).add(edge.mul(isFineMarble ? 0.54 : 0.22)).add(float(isFineMarble ? 0.18 : 0.06)),
      0.0,
      0.78
    ).mul(fHi);
    // Subtle backlit warm honey subsurface translucency on sunlit Pentelic & Parian marble edges
    if (isFineMarble && !v.pigment) {
      sssStrength = float(variantName === 'parian' ? 0.24 : 0.18).mul(fMid);
    }
    aoFactor = clamp(
      float(1.0).sub(cavEff.mul(0.44))
        .mul(mix(float(isPoros ? 0.58 : 0.66), float(1.0), pbrAo))
        .mul(float(1.0).sub(masonry.seam.mul(v.seamDark * 0.72))),
      0.30,
      1.0
    );

    // Combine real 4K photographic stochastic stone normal map + crisp ashlar bed-joint groove normal
    let grooveDelta = vec3(0.0);
    if (v.coursing > 0) {
      const cFrac = fract(wp.y.div(masonry.cH));
      const grooveSlope = select(cFrac.lessThan(0.5), float(-1.0), float(1.0))
        .mul(masonry.seam)
        .mul(isPoros ? 0.54 : 0.44)
        .mul(masonry.isVert);
      grooveDelta = vec3(float(0.0), grooveSlope, float(0.0));
    }
    normalDeltaW = triStone.normalDelta.mul(fHi).add(grooveDelta.mul(fMid));
  }

  // Apply universal real-time curvature edge-wear, micro-chipped normals, vertical rain-drip streaks,
  // 18m/48m anti-tiling weathering clouds & 0..1.4m ground-contact dust/lichen across all architectural materials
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
    weatherAmt: v.weather,
    edgeStrength: v.mode === 'timber' ? 0.45 : (v.mode === 'terracotta' ? 0.48 : (variantName === 'pentelic' || variantName === 'parian' ? 0.55 : 0.82)),
    streakStrength: v.mode === 'flagstone' ? 0.10 : (v.mode === 'terracotta' ? 0.38 : (v.mode === 'ashlar' || v.mode === 'poros' || v.mode === 'mossyAshlar' ? 0.86 : 0.60)),
    groundStrength: v.mode === 'flagstone' || v.mode === 'terracotta' ? 0.14 : 0.62,
    chipStrength: (variantName === 'pentelic' || variantName === 'parian' || variantName === 'polished') ? 0.10 : (v.mode === 'timber' ? 0.14 : (v.mode === 'flagstone' ? 0.20 : 0.32)),
    cloudStrength: v.mode === 'terracotta' ? 0.52 : 1.05,
  });
  col = weathered.col;
  roughNode = weathered.roughNode;
  aoFactor = weathered.aoFactor;
  normalDeltaW = weathered.normalDeltaW;
  grazingStrength = weathered.grazingStrength;

  const nPertW = perturbWorldNormal(nW, normalDeltaW, 0.90);

  // Tactile AAA grazing Fresnel golden specular sheen (worn marble steps, ledges, flagstone crowns, terracotta ridges)
  // + backlit warm honey subsurface edge translucency on Pentelic/Parian marble
  const ndotv = clamp(dot(nPertW, viewDir), 0.0, 1.0);
  const fresnel = pow(float(1.0).sub(ndotv), float(3.2));
  const halfVec = normalize(sunDir.add(viewDir));
  const ndoth = clamp(dot(nPertW, halfVec), 0.0, 1.0);
  const sunFacing = smoothstep(float(-0.08), float(0.30), dot(nPertW, sunDir));
  const grazingGlint = pow(ndoth, float(54.0)).mul(1.15).add(pow(ndoth, float(16.0)).mul(0.42)).add(fresnel.mul(0.68));
  const grazingCol = SKY_UNIFORMS.sunColor.mul(grazingGlint).mul(grazingStrength).mul(sunFacing).mul(aoFactor).mul(0.76);

  const backScatter = pow(clamp(dot(viewDir, sunDir.negate()), 0.0, 1.0), float(3.0));
  const wrapSun = smoothstep(float(-0.35), float(0.45), dot(nPertW, sunDir));
  const sssMask = clamp(backScatter.mul(0.75).add(fresnel.mul(wrapSun).mul(0.58)), 0.0, 1.0)
    .mul(float(0.55).add(weathered.realEdge.mul(0.45)))
    .mul(sssStrength)
    .mul(aoFactor);
  const sssGlow = color(0xffd694).mul(SKY_UNIFORMS.sunColor).mul(sssMask);

  emissiveBoost = grazingCol.add(sssGlow);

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
