// WebGPU + TSL Photographic 2K Poly Haven CC0 PBR Classical Attic Stone, Polychromy, Terracotta,
// Plaster, Flagstone & Timber Material Library.
// Preserves full API compatibility (`marbleMaterial`, `POLYCHROMY_LEVEL`, `noiseTexture`, `setMaterialAO`,
// `MARBLE_DEBUG`, `BOUNCE`, `terracottaRoofMaterial`, `plasterWallMaterial`) + exports `flagstoneMaterial()`.
import * as THREE from 'three/webgpu';
import {
  Fn, color, vec2, vec3, vec4, float, uniform, attribute, texture,
  positionWorld, normalWorld, normalView, cameraPosition, cameraViewMatrix,
  transformNormalByViewMatrix,
  mix, smoothstep, clamp, abs, fract, floor, sin, pow, min, max, dot, normalize, step, select, fwidth,
  mx_noise_float, mx_fractal_noise_float,
} from 'three/tsl';
import {
  getPbrSet, sampleTriplanarPbr, sampleCliffTriplanarPbr, perturbWorldNormal, rotateUV,
} from './pbr_textures.js';

// Global live toggle: 1.0 = Authentic 406 BCE Polychromy, 0.0 = Bare Weathered Stone
export const POLYCHROMY_LEVEL = uniform(1.0);

// Legacy exports kept for src/arch/index.js compatibility
export const BOUNCE = { value: new THREE.Vector3(0.30, 0.28, 0.255) };
export const MARBLE_DEBUG = { value: 0 };
export function setMaterialAO() {}
export function noiseTexture() { return null; }

// Calibrated linear-friendly Mediterranean sRGB hex presets for Three.js r186 WebGPU + AgX + Sky PMREM IBL.
// Lowered ~18-22% from chalk white into warm Pentelic honey-cream (#d0be9e) matching media/shot5.jpg.
const VARIANTS = {
  weathered: {
    base: 0xc0ab8b, vein: 0x8d7d66, rough: 0.58, weather: 0.56, ochre: 0.34, dark: 0.0,
    bump: 0.68, coursing: 0.62, seamDark: 0.32, seamW: 0.012, mode: 'stone',
  },
  pentelic: {
    base: 0xd0be9e, vein: 0x9c8b72, rough: 0.48, weather: 0.42, ochre: 0.32, dark: 0.0,
    bump: 0.62, coursing: 0.62, seamDark: 0.25, seamW: 0.0095, mode: 'stone',
  },
  parian: {
    base: 0xd7c8ac, vein: 0xab9d86, rough: 0.38, weather: 0.24, ochre: 0.18, dark: 0.0,
    bump: 0.46, coursing: 0.56, seamDark: 0.18, seamW: 0.008, mode: 'stone',
  },
  polished: {
    base: 0xd2c3a8, vein: 0xa4967e, rough: 0.28, weather: 0.18, ochre: 0.16, dark: 0.0,
    bump: 0.30, coursing: 0.0, seamDark: 0.0, seamW: 0.007, mode: 'stone',
  },
  eleusinian: {
    base: 0x2b323d, vein: 0x454f5d, rough: 0.46, weather: 0.28, ochre: 0.06, dark: 0.0,
    bump: 0.58, coursing: 0.55, seamDark: 0.28, seamW: 0.009, mode: 'stone',
  },
  hymettian: {
    base: 0x858b90, vein: 0x5c646c, rough: 0.52, weather: 0.38, ochre: 0.12, dark: 0.0,
    bump: 0.60, coursing: 0.58, seamDark: 0.26, seamW: 0.009, mode: 'stone',
  },
  poros: {
    base: 0xb1976f, vein: 0x7c6546, rough: 0.80, weather: 0.64, ochre: 0.36, dark: 0.0,
    bump: 0.82, coursing: 0.68, seamDark: 0.42, seamW: 0.015, mode: 'poros',
  },
  limestone: {
    base: 0xa28d6e, vein: 0x5f503e, rough: 0.86, weather: 0.74, ochre: 0.34, dark: 0.0,
    bump: 0.96, coursing: 0.0, seamDark: 0.0, seamW: 0.012, mode: 'karst',
  },
  ruined: {
    base: 0xb09f87, vein: 0x776b59, rough: 0.78, weather: 0.74, ochre: 0.34, dark: 0.0,
    bump: 0.76, coursing: 0.60, seamDark: 0.36, seamW: 0.013, moss: 0.22, mode: 'poros',
  },
  mossy: {
    base: 0xa1947e, vein: 0x696152, rough: 0.82, weather: 0.70, ochre: 0.26, dark: 0.0,
    bump: 0.76, coursing: 0.60, seamDark: 0.34, seamW: 0.012, moss: 0.60, mode: 'poros',
  },
  interior: {
    base: 0x52483b, vein: 0x393128, rough: 0.78, weather: 0.44, ochre: 0.14, dark: 0.58,
    bump: 0.52, coursing: 0.60, seamDark: 0.28, seamW: 0.010, mode: 'stone',
  },
  terracotta: {
    base: 0x9c4829, vein: 0x662914, rough: 0.68, weather: 0.46, ochre: 0.22, dark: 0.0,
    bump: 0.98, coursing: 0.0, seamDark: 0.0, seamW: 0.01, mode: 'terracotta',
  },
  mudbrick: {
    base: 0xbea784, vein: 0x917a5b, rough: 0.86, weather: 0.48, ochre: 0.28, dark: 0.0,
    bump: 0.68, coursing: 0.0, seamDark: 0.0, seamW: 0.01, mode: 'plaster',
  },
  flagstone: {
    base: 0xa4947c, vein: 0x6a5e4d, rough: 0.80, weather: 0.56, ochre: 0.24, dark: 0.0,
    bump: 1.45, coursing: 0.0, seamDark: 0.0, seamW: 0.012, mode: 'flagstone',
  },
  timber: {
    base: 0x724b2c, vein: 0x3e2512, rough: 0.82, weather: 0.42, ochre: 0.14, dark: 0.0,
    bump: 0.76, coursing: 0.0, seamDark: 0.0, seamW: 0.01, mode: 'timber',
  },
  // 2023 Verri / Brinkmann Polychromy aged mineral pigments (cuprorivaite Egyptian blue, muted cinnabar, ochre)
  egyptian_blue: {
    base: 0x173c68, vein: 0x0d2544, rough: 0.72, weather: 0.28, ochre: 0.06, dark: 0.0,
    bump: 0.48, coursing: 0.62, seamDark: 0.20, seamW: 0.008, pigment: true, mode: 'stone',
  },
  cinnabar_red: {
    base: 0x7e221b, vein: 0x52120d, rough: 0.68, weather: 0.28, ochre: 0.08, dark: 0.0,
    bump: 0.48, coursing: 0.62, seamDark: 0.20, seamW: 0.008, pigment: true, mode: 'stone',
  },
  ochre_gold: {
    base: 0xa86f20, vein: 0x764911, rough: 0.60, weather: 0.28, ochre: 0.12, dark: 0.0,
    bump: 0.48, coursing: 0.62, seamDark: 0.20, seamW: 0.008, pigment: true, mode: 'stone',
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

  const jNoise = mx_noise_float(wp.mul(1.9)).mul(0.5).add(0.5);
  const bedW = float(baseSeamW).add(jNoise.mul(baseSeamW * 0.45));
  const headW = float(baseSeamW * 0.82).add(jNoise.mul(baseSeamW * 0.35));

  const bedCov = min(float(1.0), bedW.mul(2.4).div(aaY)).mul(float(1.0).sub(smoothstep(0.10, 0.38, aaY)));
  const headCov = min(float(1.0), headW.mul(2.4).div(aaX)).mul(float(1.0).sub(smoothstep(0.10, 0.38, aaX)));
  const bedLine = float(1.0).sub(smoothstep(max(float(0.0), bedW.sub(aaY.mul(0.5))), bedW.add(aaY.mul(0.75)), dy)).mul(bedCov);
  const headLine = float(1.0).sub(smoothstep(max(float(0.0), headW.sub(aaX.mul(0.5))), headW.add(aaX.mul(0.75)), dx)).mul(headCov).mul(float(1.0).sub(isDrum));
  const wallSeam = max(bedLine, headLine.mul(0.72)).mul(isVert);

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

  const seam = max(wallSeam, paveSeam.mul(0.78)).mul(distFade);
  const wallBlockId = hash21(rowIdx.add(colIdx.mul(1.37)), colIdx.mul(0.71).sub(rowIdx));
  const paveBlockId = hash21(floor(wp.x.div(slabSz)), floor(wp.z.div(slabSz.mul(1.35))));
  const blockId = mix(wallBlockId, paveBlockId, isHoriz);

  return { seam, blockId, cH, isVert };
}

/**
 * Create a WebGPU/TSL photographic 2K PBR stone, polychromy, terracotta, timber, flagstone, or plaster NodeMaterial.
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
  const fHi = float(1.0).sub(smoothstep(float(25.0), float(180.0), dist));
  const fMid = float(1.0).sub(smoothstep(float(95.0), float(580.0), dist));
  // Attenuate vertex-baked flute cavity (`aux.x`) beyond 35m to prevent sub-pixel moire blotches on slender columns (e.g. Odeion V6)
  const cavEff = cav.mul(mix(float(0.30), float(1.0), float(1.0).sub(smoothstep(float(30.0), float(85.0), dist))));
  const upMask = clamp(nW.y, 0.0, 1.0);
  const vertMask = float(1.0).sub(abs(nW.y));

  // Subtle world-space macro variation (breaks tiling across large classical façades & cliffs)
  const nMacro = mx_fractal_noise_float(wp.mul(0.075), 3, 2.05, 0.5).mul(0.5).add(0.5);
  const nMid = mx_fractal_noise_float(wp.mul(0.32), 2, 2.0, 0.5).mul(0.5).add(0.5);

  const baseCol = color(tintHex ?? v.base);
  const ochreTint = color(0xbc9159);

  let col;
  let roughNode;
  let aoFactor = float(1.0).sub(cav.mul(0.56));
  let normalDeltaW = vec3(0.0);

  // =========================================================================
  // MODE 1: PHOTOGRAPHIC 2K TERRACOTTA BARREL-TILE ROOF (`clay_roof_tiles_02`)
  // =========================================================================
  if (v.mode === 'terracotta') {
    const roofPbr = getPbrSet('clay_roof_tiles_02');
    const isRoof = smoothstep(float(0.24), float(0.50), nW.y);
    const horizLen = vec2(nW.x, nW.z).length();
    const slopeDirX = select(horizLen.greaterThan(0.08), nW.x.div(max(horizLen, float(0.08))), float(1.0));
    const slopeDirZ = select(horizLen.greaterThan(0.08), nW.z.div(max(horizLen, float(0.08))), float(0.0));
    const uTile = wp.x.mul(slopeDirZ.negate()).add(wp.z.mul(slopeDirX));
    const vTile = select(
      horizLen.greaterThan(0.08),
      wp.y.div(max(horizLen, float(0.18))),
      wp.x.mul(slopeDirX).add(wp.z.mul(slopeDirZ))
    );

    const roofUV = vec2(uTile, vTile).mul(float(0.42));
    const roofDiff = texture(roofPbr.map, roofUV).rgb;
    const roofArm = texture(roofPbr.armMap, roofUV).rgb;
    const roofTn = texture(roofPbr.normalMap, roofUV).xyz.mul(2.0).sub(1.0);

    // Triplanar fallback for vertical terracotta fascias/ante-fixes
    const tri = sampleTriplanarPbr(roofPbr, wp, nW, 0.44, v.bump * 1.25);

    const rawDiff = mix(tri.diff, roofDiff, isRoof);
    const pbrRough = mix(tri.rough, roofArm.g, isRoof);
    const pbrAo = mix(tri.ao, roofArm.r, isRoof);

    // Crisp kiln-fired Mediterranean barrel tiles with deepened channel/overlap trough shadows
    col = pow(max(rawDiff, vec3(0.005)), vec3(1.16)).mul(float(0.84).add(nMacro.mul(0.28)));
    col = col.mul(mix(float(0.46), float(1.12), pbrAo));
    col = mix(col, color(0x64402c), smoothstep(0.54, 0.86, nMacro).mul(0.38));
    col = mix(col, color(0x474230), smoothstep(0.58, 0.84, nMid).mul(0.24));
    col = col.mul(float(1.0).sub(cav.mul(0.48)));

    roughNode = clamp(mix(float(baseRough), pbrRough, float(0.82)), 0.34, 0.96);
    aoFactor = clamp(aoFactor.mul(mix(float(0.38), float(1.0), pbrAo)), 0.26, 1.0);

    // Project roof slope normal map tangent delta into world space (strong corrugated relief)
    const tanU = vec3(slopeDirZ.negate(), float(0.0), slopeDirX);
    const tanV = normalize(vec3(slopeDirX.mul(nW.y.negate()), horizLen, slopeDirZ.mul(nW.y.negate())));
    const roofDelta = tanU.mul(roofTn.x).add(tanV.mul(roofTn.y)).mul(float(v.bump * 1.48));
    normalDeltaW = mix(tri.normalDelta, roofDelta, isRoof).mul(fMid);
  }

  // =========================================================================
  // MODE 2: PHOTOGRAPHIC 2K WEATHERED CLASSICAL TIMBER (`rough_wood`)
  // =========================================================================
  else if (v.mode === 'timber') {
    const woodPbr = getPbrSet('rough_wood');
    const tri = sampleTriplanarPbr(woodPbr, wp, nW, 0.45, v.bump);
    const woodMod = clamp(tri.diff.div(vec3(0.155, 0.129, 0.10)), 0.35, 1.85);
    col = baseCol.mul(woodMod).mul(float(0.88).add(nMacro.mul(0.22)));
    col = mix(col, color(0x88725a), upMask.mul(nMid).mul(0.32));
    col = col.mul(float(1.0).sub(cav.mul(0.50)));

    roughNode = clamp(mix(float(baseRough), tri.rough, float(0.75)), 0.45, 0.96);
    aoFactor = clamp(aoFactor.mul(mix(float(0.58), float(1.0), tri.ao)), 0.32, 1.0);
    normalDeltaW = tri.normalDelta.mul(fHi);
  }

  // =========================================================================
  // MODE 3: PHOTOGRAPHIC 2K ACROPOLIS KARST CLIFFS (`marble_cliff_01` horizontal strata + `rock_boulder_dry`)
  // =========================================================================
  else if (v.mode === 'karst') {
    const cliffPbr = getPbrSet('marble_cliff_01');
    const rockPbr = getPbrSet('rock_boulder_dry');

    const triA = sampleCliffTriplanarPbr(cliffPbr, wp, nW, 0.12, v.bump * 0.95);
    const wpRot = vec3(wp.x.mul(0.8).sub(wp.z.mul(0.6)), wp.y.mul(1.08), wp.x.mul(0.6).add(wp.z.mul(0.8))).add(vec3(11.3, 4.7, 19.1));
    const triB = sampleTriplanarPbr(rockPbr, wpRot, nW, 0.22, v.bump * 0.80);
    const rockBlend = smoothstep(0.28, 0.70, nMacro);

    const pbrDiff = mix(triA.diff, triB.diff, rockBlend.mul(0.58));
    const pbrRough = mix(triA.rough, triB.rough, rockBlend.mul(0.58));
    const pbrAo = mix(triA.ao, triB.ao, rockBlend.mul(0.58));

    // Authentic weathered grey-buff Acropolis karst limestone (never bright cream)
    col = mix(pbrDiff.mul(0.76), baseCol.mul(clamp(pbrDiff.div(vec3(0.42, 0.32, 0.23)), 0.32, 1.65)), float(0.42));
    col = mix(col, ochreTint.mul(0.85), nMid.mul(upMask.mul(0.50).add(0.25)).mul(v.ochre));
    col = mix(col, color(0x3a4326), upMask.mul(smoothstep(0.56, 0.80, nMacro)).mul(0.32));
    col = col.mul(float(1.0).sub(cav.mul(0.62)));

    roughNode = clamp(mix(float(baseRough), pbrRough, float(0.80)), 0.56, 0.98);
    aoFactor = clamp(aoFactor.mul(mix(float(0.42), float(1.0), pbrAo)), 0.24, 1.0);
    normalDeltaW = mix(triA.normalDelta, triB.normalDelta, rockBlend.mul(0.52)).mul(fMid);
  }

  // =========================================================================
  // MODE 4: PHOTOGRAPHIC 2K WEATHERED ATTIC LIME PLASTER (`clay_plaster` + `damaged_plaster`)
  // =========================================================================
  else if (v.mode === 'plaster') {
    const plasterA = getPbrSet('clay_plaster');
    const plasterB = getPbrSet('damaged_plaster');
    const triA = sampleTriplanarPbr(plasterA, wp, nW, 0.38, v.bump);
    const triB = sampleTriplanarPbr(plasterB, wp.add(vec3(7.1, 2.3, 13.7)), nW, 0.26, v.bump * 1.1);
    const dmgMask = smoothstep(0.36, 0.72, nMacro.mul(0.7).add(cav.mul(0.45)));

    const pbrDiff = mix(triA.diff, triB.diff, dmgMask);
    const normDiff = clamp(pbrDiff.div(vec3(0.24, 0.17, 0.11)), 0.45, 1.55);
    col = baseCol.mul(mix(vec3(1.0), normDiff, float(0.72)));
    col = mix(col, ochreTint, smoothstep(0.45, 0.82, nMacro).mul(v.ochre * 0.65));
    col = col.mul(float(1.0).sub(cav.mul(0.50)));

    const pbrRough = mix(triA.rough, triB.rough, dmgMask);
    const pbrAo = mix(triA.ao, triB.ao, dmgMask);
    roughNode = clamp(mix(float(baseRough), pbrRough, float(0.72)), 0.60, 0.98);
    aoFactor = clamp(aoFactor.mul(mix(float(0.55), float(1.0), pbrAo)), 0.30, 1.0);
    normalDeltaW = mix(triA.normalDelta, triB.normalDelta, dmgMask).mul(fHi);
  }

  // =========================================================================
  // MODE 5: PHOTOGRAPHIC 2K ANCIENT STONE FLAGSTONE PAVING (`cobblestone_floor_02`)
  // =========================================================================
  else if (v.mode === 'flagstone') {
    const pavePbr = getPbrSet('cobblestone_floor_02');
    const uv1 = vec2(wp.x, wp.z).mul(float(0.52));
    const uv2 = rotateUV(vec2(wp.x, wp.z), float(0.866), float(0.5)).mul(float(0.24)).add(vec2(9.2, 14.6));
    const diff1 = texture(pavePbr.map, uv1).rgb;
    const arm1 = texture(pavePbr.armMap, uv1).rgb;
    const tn1 = texture(pavePbr.normalMap, uv1).xy.mul(2.0).sub(1.0);
    const macroVar = texture(pavePbr.map, uv2).rgb;

    const tri = sampleTriplanarPbr(pavePbr, wp, nW, 0.52, v.bump);
    const isHoriz = smoothstep(0.45, 0.78, abs(nW.y));

    const paveDiff = mix(tri.diff, diff1, isHoriz);
    const normPave = pow(clamp(paveDiff.div(vec3(0.18, 0.15, 0.11)), 0.28, 1.90), vec3(1.32));
    const pbrRough = mix(tri.rough, arm1.g, isHoriz);
    const pbrAo = mix(tri.ao, arm1.r, isHoriz);

    // Crisp weathered ancient stone slabs with darkened joints (never a flat cream ribbon)
    col = baseCol.mul(normPave).mul(float(0.82).add(nMacro.mul(0.24)));
    col = mix(col, col.mul(clamp(macroVar.div(vec3(0.18, 0.15, 0.11)), 0.72, 1.28)), float(0.22));
    col = col.mul(mix(float(0.48), float(1.05), pbrAo));
    col = col.mul(float(1.0).sub(cav.mul(0.55)));

    roughNode = clamp(mix(float(baseRough), pbrRough, float(0.82)), 0.44, 0.98);
    aoFactor = clamp(aoFactor.mul(mix(float(0.36), float(1.0), pbrAo)), 0.24, 1.0);
    normalDeltaW = mix(tri.normalDelta, vec3(tn1.x, float(0.0), tn1.y).mul(float(v.bump)), isHoriz).mul(fMid);
  }

  // =========================================================================
  // MODE 6: PHOTOGRAPHIC 2K PENTELIC / PARIAN / POROS / ELEUSINIAN / POLYCHROMY
  // =========================================================================
  else {
    const isPoros = v.mode === 'poros';
    // Use clean warm `marble_01` as primary on BOTH marble and poros columns/walls (zero grey Dalmatian blotches on Odeion!)
    const stonePbr = getPbrSet('marble_01');
    const detailPbr = isPoros ? getPbrSet('rock_boulder_dry') : null;

    const courseH = v.coursing > 0 ? v.coursing : 0.62;
    const masonry = v.coursing > 0
      ? buildMasonryInfo(wp, nW, auxW, courseH, v.seamW, fMid)
      : { seam: float(0.0), blockId: float(0.5), cH: float(courseH), isVert: vertMask };

    // Offset UV slightly per ashlar block so adjacent stone blocks never share identical marble veins!
    const wpBlock = wp.add(vec3(masonry.blockId.mul(3.7), float(0.0), masonry.blockId.mul(5.1)));
    const triStone = sampleTriplanarPbr(stonePbr, wpBlock, nW, isPoros ? 0.46 : 0.42, v.bump);
    // Secondary rotated octave breaks repetition on huge continuous stylobates/walls; fine pitting for poros
    const wpMacro = vec3(wp.x.mul(0.8).sub(wp.z.mul(0.6)), wp.y.mul(0.95), wp.x.mul(0.6).add(wp.z.mul(0.8))).add(vec3(13.1, 2.7, 7.9));
    const triMacro = sampleTriplanarPbr(detailPbr ?? stonePbr, wpMacro, nW, isPoros ? 0.92 : 0.16, v.bump * (isPoros ? 0.55 : 0.40));

    // Normalize photographic texture around its measured linear mean + boost veining contrast
    const stoneNorm = clamp(triStone.diff.div(vec3(0.45, 0.35, 0.21)), 0.48, 1.48);
    let texDetail;
    if (isPoros) {
      // Luminance-only micro-pitting from `rock_boulder_dry` prevents dark-grey lichen blotches on poros columns
      const pitLum = triMacro.diff.r.mul(0.30).add(triMacro.diff.g.mul(0.59)).add(triMacro.diff.b.mul(0.11));
      const pitMod = clamp(pitLum.div(float(0.35)), 0.72, 1.24);
      texDetail = pow(stoneNorm, vec3(1.28)).mul(mix(float(1.0), pitMod, float(0.42)));
    } else {
      const macroNorm = clamp(triMacro.diff.div(vec3(0.45, 0.35, 0.21)), 0.58, 1.38);
      texDetail = pow(mix(stoneNorm, macroNorm, float(0.26)), vec3(1.38));
    }

    const pbrRough = mix(triStone.rough, triMacro.rough, float(isPoros ? 0.42 : 0.28));
    const pbrAo = mix(triStone.ao, triMacro.ao, float(isPoros ? 0.42 : 0.28));
    const detailWeight = isPoros ? 0.88 : (v.pigment ? 0.58 : 0.86);

    const blockVar = masonry.blockId.sub(0.5).mul(isPoros ? 0.18 : 0.11);
    col = baseCol.mul(mix(vec3(1.0), texDetail, float(detailWeight)));
    col = col.mul(float(0.92).add(nMacro.mul(0.14)).add(blockVar));

    // Warm sun-baked Pentelic honey-ochre iron patina
    const patMask = smoothstep(0.32, 0.72, nMacro.mul(0.65).add(nMid.mul(0.35)).add(strk.mul(0.22)));
    col = mix(col, col.mul(vec3(1.04, 0.89, 0.69)), patMask.mul(upMask.mul(0.55).add(0.45)).mul(v.ochre));

    // Subtle vertical rain-wash drip streaks down column shafts, entablatures, and retaining walls (media/shot5.jpg)
    const streakNoise = mx_noise_float(vec3(wp.x.mul(3.6), wp.y.mul(0.14), wp.z.mul(3.6))).mul(0.5).add(0.5);
    const fineStreak = mx_noise_float(vec3(wp.x.mul(11.0), wp.y.mul(0.32), wp.z.mul(11.0))).mul(0.5).add(0.5);
    const streakMask = smoothstep(0.60, 0.86, streakNoise.mul(0.62).add(fineStreak.mul(0.38)))
      .mul(vertMask)
      .mul(float(0.38).add(strk.mul(0.65)))
      .mul(v.weather)
      .mul(fMid);
    col = mix(col, col.mul(vec3(0.66, 0.62, 0.56)), clamp(streakMask.mul(0.42), 0.0, 0.36));

    // Optional moss on mossy / ruined stone
    if (v.moss) {
      const mossMask = smoothstep(0.46, 0.68, nMacro.add(upMask.mul(0.32)).add(cav.mul(0.35)).sub(vertMask.mul(0.20))).mul(v.moss);
      col = mix(col, mix(color(0x283416), color(0x4a5226), nMid), clamp(mossMask, 0.0, 0.85));
    }

    // Deep column-flute & crevice grime (aux.x, distance-antialiased), worn lighter edges (aux.y), and crisp ashlar/drum mortar seams
    col = mix(col, col.mul(vec3(0.42, 0.38, 0.33)), cavEff.mul(0.62 + 0.22 * v.weather));
    col = mix(col, col.mul(1.06), edge.mul(0.42));
    col = mix(col, col.mul(vec3(0.44, 0.39, 0.33)), masonry.seam.mul(v.seamDark * 1.85));

    // 2023 Verri / Brinkmann Polychromy: matte mineral tempera over real marble micro-grain -> bare stone toggle
    if (v.pigment) {
      const barePentelic = color(0xd0be9e)
        .mul(mix(vec3(1.0), texDetail, float(0.86)))
        .mul(float(0.92).add(nMacro.mul(0.14)).add(blockVar))
        .mul(float(1.0).sub(masonry.seam.mul(0.24)))
        .mul(float(1.0).sub(cavEff.mul(0.52)));
      const chipWear = clamp(edge.mul(0.44).add(float(1.0).sub(pbrAo).mul(0.24)), 0.0, 0.52);
      const painted = mix(col, barePentelic, chipWear.mul(0.36));
      col = mix(barePentelic, painted, POLYCHROMY_LEVEL);
    }

    const darkAmt = darkOverride ?? v.dark ?? 0.0;
    if (darkAmt > 0.001) {
      col = col.mul(float(1.0 - darkAmt * 0.66));
    }

    roughNode = clamp(
      mix(float(baseRough), pbrRough, float(isPoros ? 0.65 : 0.52))
        .add(cavEff.mul(0.22))
        .add(masonry.seam.mul(0.20))
        .sub(edge.mul(0.06)),
      0.18,
      0.96
    );
    aoFactor = clamp(
      float(1.0).sub(cavEff.mul(0.66))
        .mul(mix(float(isPoros ? 0.48 : 0.66), float(1.0), pbrAo))
        .mul(float(1.0).sub(masonry.seam.mul(v.seamDark * 1.05))),
      0.26,
      1.0
    );

    // Combine real 2K photographic stone normal map + crisp ashlar bed-joint groove normal
    let grooveDelta = vec3(0.0);
    if (v.coursing > 0) {
      const cFrac = fract(wp.y.div(masonry.cH));
      const grooveSlope = select(cFrac.lessThan(0.5), float(-1.0), float(1.0))
        .mul(masonry.seam)
        .mul(isPoros ? 0.42 : 0.28)
        .mul(masonry.isVert);
      grooveDelta = vec3(float(0.0), grooveSlope, float(0.0));
    }
    normalDeltaW = triStone.normalDelta.add(triMacro.normalDelta.mul(0.38)).add(grooveDelta).mul(fMid);
  }

  const nPertW = perturbWorldNormal(nW, normalDeltaW, 0.74);
  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  mat.colorNode = col;
  mat.roughnessNode = roughNode;
  mat.aoNode = aoFactor;

  _cache.set(cacheKey, mat);
  return mat;
}

/** Convenience helper: photographic 2K terracotta barrel-tile roof WebGPU TSL material. */
export function terracottaRoofMaterial(o = {}) {
  return marbleMaterial({ ...o, variant: 'terracotta' });
}

/** Convenience helper: photographic 2K weathered Attic lime-plaster stucco wall WebGPU TSL material. */
export function plasterWallMaterial(o = {}) {
  return marbleMaterial({ ...o, variant: 'mudbrick' });
}

/** Convenience helper: photographic 2K ancient stone flagstone paving WebGPU TSL material. */
export function flagstoneMaterial(o = {}) {
  return marbleMaterial({ ...o, variant: 'flagstone' });
}
