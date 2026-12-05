// WebGPU + TSL Procedural Classical Attic Stone, Polychromy, Terracotta & Plaster Material Library.
// Preserves full API compatibility (`marbleMaterial`, `POLYCHROMY_LEVEL`, `noiseTexture`, `setMaterialAO`,
// `MARBLE_DEBUG`, `BOUNCE`) plus exports `terracottaRoofMaterial()` and `plasterWallMaterial()`.
// Tuned for Three.js r186.1 WebGPU + TSL with fwidth-antialiased masonry/tiles and zero-inversion normalNode.
import * as THREE from 'three/webgpu';
import {
  Fn, color, vec2, vec3, vec4, float, uniform, attribute,
  positionWorld, normalWorldGeometry, normalView, cameraPosition, cameraViewMatrix,
  transformNormalByViewMatrix,
  mix, smoothstep, clamp, abs, fract, floor, sin, cos, pow, min, max, dot, normalize, step, select, fwidth,
  mx_noise_float, mx_fractal_noise_float, mx_worley_noise_float,
} from 'three/tsl';

// Global live toggle: 1.0 = Authentic 406 BCE Polychromy, 0.0 = Bare Weathered Stone
export const POLYCHROMY_LEVEL = uniform(1.0);

// Legacy exports kept for src/arch/index.js compatibility
export const BOUNCE = { value: new THREE.Vector3(0.30, 0.28, 0.255) };
export const MARBLE_DEBUG = { value: 0 };
export function setMaterialAO() {}
export function noiseTexture() { return null; }

// Calibrated linear-friendly Mediterranean sRGB hex presets (sunIntensity ~5.2, AgX tone mapping).
// Pentelic marble sits in the authentic warm cream-ivory ~0.58-0.72 linear range with warm indirect
// bounce so sunlit faces glow golden-ivory while shaded colonnades keep luminous Attic warmth.
const VARIANTS = {
  weathered: {
    base: 0xd8c6a9, vein: 0xa2927b, rough: 0.54, weather: 0.46, ochre: 0.30, dark: 0.0,
    bump: 0.18, coursing: 0.62, seamDark: 0.24, seamW: 0.011, bounce: 0.045, mode: 'stone',
  },
  pentelic: {
    base: 0xe2d0b3, vein: 0xb2a188, rough: 0.45, weather: 0.30, ochre: 0.28, dark: 0.0,
    bump: 0.15, coursing: 0.62, seamDark: 0.17, seamW: 0.0085, bounce: 0.055, mode: 'stone',
  },
  parian: {
    base: 0xe8dcc6, vein: 0xc2b59f, rough: 0.35, weather: 0.18, ochre: 0.14, dark: 0.0,
    bump: 0.10, coursing: 0.56, seamDark: 0.13, seamW: 0.007, bounce: 0.055, mode: 'stone',
  },
  polished: {
    base: 0xe1d4be, vein: 0xb6a892, rough: 0.25, weather: 0.14, ochre: 0.12, dark: 0.0,
    bump: 0.06, coursing: 0.0, seamDark: 0.0, seamW: 0.007, bounce: 0.045, mode: 'stone',
  },
  eleusinian: {
    base: 0x303842, vein: 0x4b5563, rough: 0.42, weather: 0.26, ochre: 0.06, dark: 0.0,
    bump: 0.15, coursing: 0.55, seamDark: 0.22, seamW: 0.009, bounce: 0.015, mode: 'stone',
  },
  hymettian: {
    base: 0x949a9e, vein: 0x666e76, rough: 0.48, weather: 0.34, ochre: 0.12, dark: 0.0,
    bump: 0.17, coursing: 0.58, seamDark: 0.20, seamW: 0.009, bounce: 0.03, mode: 'stone',
  },
  poros: {
    base: 0xc4aa82, vein: 0x8d7452, rough: 0.74, weather: 0.62, ochre: 0.38, dark: 0.0,
    bump: 0.34, coursing: 0.68, seamDark: 0.38, seamW: 0.015, bounce: 0.04, mode: 'poros',
  },
  limestone: {
    base: 0xa69172, vein: 0x675844, rough: 0.82, weather: 0.72, ochre: 0.36, dark: 0.0,
    bump: 0.54, coursing: 0.0, seamDark: 0.0, seamW: 0.012, bounce: 0.025, mode: 'karst',
  },
  ruined: {
    base: 0xc4b59d, vein: 0x867a67, rough: 0.72, weather: 0.74, ochre: 0.34, dark: 0.0,
    bump: 0.30, coursing: 0.60, seamDark: 0.30, seamW: 0.013, bounce: 0.035, moss: 0.22, mode: 'stone',
  },
  mossy: {
    base: 0xb3a791, vein: 0x766e5e, rough: 0.78, weather: 0.70, ochre: 0.26, dark: 0.0,
    bump: 0.28, coursing: 0.60, seamDark: 0.28, seamW: 0.012, bounce: 0.025, moss: 0.60, mode: 'stone',
  },
  interior: {
    base: 0x6c6050, vein: 0x483f35, rough: 0.72, weather: 0.40, ochre: 0.14, dark: 0.52,
    bump: 0.16, coursing: 0.60, seamDark: 0.24, seamW: 0.010, bounce: 0.02, mode: 'stone',
  },
  terracotta: {
    base: 0x9c4829, vein: 0x6c2d17, rough: 0.68, weather: 0.44, ochre: 0.22, dark: 0.0,
    bump: 0.42, coursing: 0.0, seamDark: 0.0, seamW: 0.01, bounce: 0.02, mode: 'terracotta',
  },
  mudbrick: {
    base: 0xcab391, vein: 0x9e8767, rough: 0.86, weather: 0.46, ochre: 0.30, dark: 0.0,
    bump: 0.22, coursing: 0.0, seamDark: 0.0, seamW: 0.01, bounce: 0.04, mode: 'plaster',
  },
  timber: {
    base: 0x764e2e, vein: 0x422814, rough: 0.80, weather: 0.42, ochre: 0.14, dark: 0.0,
    bump: 0.34, coursing: 0.0, seamDark: 0.0, seamW: 0.01, bounce: 0.025, mode: 'timber',
  },
  // 2023 Verri / Brinkmann Polychromy mineral pigments (cuprorivaite Egyptian blue, cinnabar, ochre)
  egyptian_blue: {
    base: 0x174884, vein: 0x0e2f59, rough: 0.66, weather: 0.22, ochre: 0.06, dark: 0.0,
    bump: 0.15, coursing: 0.62, seamDark: 0.15, seamW: 0.008, bounce: 0.03, pigment: true, mode: 'stone',
  },
  cinnabar_red: {
    base: 0x94241c, vein: 0x60140e, rough: 0.62, weather: 0.22, ochre: 0.08, dark: 0.0,
    bump: 0.15, coursing: 0.62, seamDark: 0.15, seamW: 0.008, bounce: 0.03, pigment: true, mode: 'stone',
  },
  ochre_gold: {
    base: 0xbc7d24, vein: 0x855313, rough: 0.56, weather: 0.22, ochre: 0.12, dark: 0.0,
    bump: 0.15, coursing: 0.62, seamDark: 0.15, seamW: 0.008, bounce: 0.035, pigment: true, mode: 'stone',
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

/** Project a world-space height gradient onto the surface tangent plane and transform to view space safely. */
function applyWorldGradientNormal(nW, gradW, maxTilt = 0.72) {
  const gTan = gradW.sub(nW.mul(dot(gradW, nW)));
  const gLen = gTan.length();
  const scale = min(gLen, float(maxTilt)).div(max(gLen, float(1e-5)));
  const nPertW = normalize(nW.sub(gTan.mul(scale)));
  return transformNormalByViewMatrix(nPertW, cameraViewMatrix);
}

/**
 * Compute fwidth-antialiased world-space architectural masonry seams & per-block hash.
 * Honors `aux.w` when supplied by MeshBuilder ([1,2) column drums, [3,4) ashlar, [5,6) paving)
 * and falls back to crisp world-space ashlar courses on procedural Box/Cylinder monument geometry.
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

  // Coverage-weighted anti-aliased joint lines (crisp up close, smooth fade when sub-pixel)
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

  return { seam, blockId, cH };
}

/**
 * Create a WebGPU/TSL procedural stone, polychromy, terracotta, timber, or plaster NodeMaterial.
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
    : normalWorldGeometry;
  const aux = readSafeAux();
  const cav = clamp(aux.x, 0.0, 1.0);
  const edge = clamp(aux.y, 0.0, 1.0);
  const strk = clamp(aux.z, 0.0, 1.0);
  const auxW = aux.w;

  const dist = cameraPosition.sub(positionWorld).length();
  const fHi = float(1.0).sub(smoothstep(float(18.0), float(140.0), dist));
  const fMid = float(1.0).sub(smoothstep(float(85.0), float(520.0), dist));
  const upMask = clamp(nW.y, 0.0, 1.0);
  const vertMask = float(1.0).sub(abs(nW.y));

  // Shared multi-scale world-space noise
  const nMacro = mx_fractal_noise_float(wp.mul(0.085), 3, 2.05, 0.5).mul(0.5).add(0.5);
  const nMid = mx_fractal_noise_float(wp.mul(0.42), 2, 2.0, 0.5).mul(0.5).add(0.5);
  const nFine = mx_noise_float(wp.mul(3.4)).mul(0.5).add(0.5);
  const nMicro = mx_noise_float(wp.mul(16.0)).mul(0.5).add(0.5);

  const baseCol = color(tintHex ?? v.base);
  const veinCol = color(v.vein);
  const ochreTint = color(0xbc9159);

  let col;
  let roughNode;
  let aoFactor = float(1.0).sub(cav.mul(0.52));

  // =========================================================================
  // MODE 1: FWIDTH-ANTIALIASED CORRUGATED TERRACOTTA BARREL-TILE ROOF
  // =========================================================================
  if (v.mode === 'terracotta') {
    const isRoof = smoothstep(float(0.28), float(0.52), nW.y);
    const horizLen = vec2(nW.x, nW.z).length();
    const slopeDirX = select(horizLen.greaterThan(0.08), nW.x.div(max(horizLen, float(0.08))), float(1.0));
    const slopeDirZ = select(horizLen.greaterThan(0.08), nW.z.div(max(horizLen, float(0.08))), float(0.0));
    const uTile = wp.x.mul(slopeDirZ.negate()).add(wp.z.mul(slopeDirX));
    const vTile = select(
      horizLen.greaterThan(0.08),
      wp.y.div(max(horizLen, float(0.18))),
      wp.x.mul(slopeDirX).add(wp.z.mul(slopeDirZ))
    );

    const tilePitch = float(0.46);
    const courseLen = float(0.60);
    const uPhase = uTile.div(tilePitch);
    const vPhase = vTile.div(courseLen);
    const colId = floor(uPhase);
    const rowId = floor(vPhase);
    const uFrac = fract(uPhase);
    const vFrac = fract(vPhase);

    // Nyquist-tuned antialiasing: keeps barrel tiles crisp on Tholos/Bouleuterion/Odeion while eliminating moire afar
    const fwTile = max(fwidth(uPhase), fwidth(vPhase));
    const tileAA = float(1.0).sub(smoothstep(float(0.45), float(1.05), fwTile));

    const barrel = cos(uFrac.mul(Math.PI * 2.0)).mul(0.5).add(0.5);
    const ridgeHighlight = smoothstep(0.22, 0.86, barrel);
    const overlapLip = smoothstep(0.0, 0.16, vFrac);
    const tileRand = hash21(colId, rowId);
    const tileRand2 = hash21(colId.mul(1.7).add(3.1), rowId.mul(2.3));

    const clayBright = color(0xb65a34);
    const clayMid = baseCol;
    const clayDark = color(0x6b2c16);
    const clayWeathered = color(0x7e543d);

    let tileCol = mix(clayDark, clayBright, tileRand.mul(0.75).add(0.15));
    tileCol = mix(tileCol, clayMid, float(0.35));
    tileCol = mix(tileCol, clayWeathered, smoothstep(0.55, 0.88, nMacro).mul(0.45));
    tileCol = mix(tileCol, color(0xc66b3c), step(float(0.88), tileRand2).mul(0.42));
    tileCol = mix(tileCol, color(0x4f2414), step(tileRand2, float(0.09)).mul(0.50));

    // Corrugated shading fades smoothly to average weathered clay tone when tiles become sub-pixel
    const avgRoofCol = mix(clayMid, clayWeathered, smoothstep(0.45, 0.82, nMacro).mul(0.48))
      .mul(float(0.86).add(nMid.mul(0.16)));
    const corrugShade = mix(float(0.66), float(1.12), ridgeHighlight).mul(mix(float(0.60), float(1.0), overlapLip));
    tileCol = mix(avgRoofCol, tileCol.mul(corrugShade), tileAA);

    const channelLichen = float(1.0).sub(ridgeHighlight).mul(smoothstep(0.52, 0.78, nMid)).mul(0.32).mul(tileAA);
    tileCol = mix(tileCol, color(0x524c3a), channelLichen);

    const plainClay = mix(veinCol, baseCol, nMid.mul(0.7).add(0.3)).mul(float(0.90).add(nFine.mul(0.18)));
    col = mix(plainClay, tileCol, isRoof);
    col = col.mul(float(1.0).sub(cav.mul(0.45)));

    roughNode = clamp(
      float(baseRough).add(nFine.sub(0.5).mul(0.16)).add(float(1.0).sub(ridgeHighlight).mul(isRoof).mul(tileAA).mul(0.16)),
      0.40,
      0.96
    );
    aoFactor = clamp(aoFactor.mul(mix(float(1.0), mix(float(0.78), float(1.0), ridgeHighlight), isRoof.mul(tileAA))), 0.35, 1.0);

    // Antialiased world-space normal perturbation for corrugated clay barrel tiles
    const eps = float(0.026);
    const tileH = (p) => {
      const uP = p.x.mul(slopeDirZ.negate()).add(p.z.mul(slopeDirX)).div(tilePitch);
      const vP = select(
        horizLen.greaterThan(0.08),
        p.y.div(max(horizLen, float(0.18))),
        p.x.mul(slopeDirX).add(p.z.mul(slopeDirZ))
      ).div(courseLen);
      const hRidge = cos(fract(uP).mul(Math.PI * 2.0)).mul(0.046).mul(tileAA);
      const hStep = fract(vP).mul(0.020).mul(tileAA);
      const hGrain = mx_noise_float(p.mul(11.0)).mul(0.008).mul(fHi);
      return hRidge.add(hStep).mul(isRoof).add(hGrain);
    };
    const h0 = tileH(wp);
    const grad = vec3(
      tileH(wp.add(vec3(eps, 0.0, 0.0))).sub(h0),
      tileH(wp.add(vec3(0.0, eps, 0.0))).sub(h0),
      tileH(wp.add(vec3(0.0, 0.0, eps))).sub(h0)
    ).div(eps).mul(float(v.bump * 0.92)).mul(fMid);
    mat.normalNode = applyWorldGradientNormal(nW, grad, 0.65);
  }

  // =========================================================================
  // MODE 2: WEATHERED CLASSICAL TIMBER (Theatre of Dionysus skene, ikria, eaves)
  // =========================================================================
  else if (v.mode === 'timber') {
    const grain = mx_fractal_noise_float(vec3(wp.x.mul(1.8), wp.y.mul(0.85), wp.z.mul(1.8)).add(vec3(nMacro.mul(1.4))), 3, 2.2, 0.52).mul(0.5).add(0.5);
    const fibers = mx_noise_float(vec3(wp.x.mul(14.0), wp.y.mul(2.4), wp.z.mul(14.0))).mul(0.5).add(0.5);
    const plankF = fract(wp.y.mul(3.6));
    const plankSeam = float(1.0).sub(smoothstep(0.0, 0.065, min(plankF, float(1.0).sub(plankF)))).mul(fMid);
    const plankTone = hash21(floor(wp.y.mul(3.6)), floor(wp.x.mul(0.35).add(wp.z.mul(0.35))));

    col = mix(veinCol, baseCol, grain.mul(0.70).add(fibers.mul(0.30)));
    col = col.mul(float(0.86).add(plankTone.mul(0.28)));
    col = mix(col, color(0x8a745c), upMask.mul(nMid).mul(0.38));
    col = col.mul(float(1.0).sub(plankSeam.mul(0.42))).mul(float(1.0).sub(cav.mul(0.48)));
    roughNode = clamp(float(baseRough).add(fibers.sub(0.5).mul(0.18)).add(plankSeam.mul(0.14)), 0.45, 0.96);

    const eps = float(0.02);
    const woodH = (p) => {
      const f = mx_noise_float(vec3(p.x.mul(14.0), p.y.mul(2.2), p.z.mul(14.0))).mul(0.020);
      const pf = fract(p.y.mul(3.6));
      const groove = float(1.0).sub(smoothstep(0.0, 0.08, min(pf, float(1.0).sub(pf)))).mul(-0.026);
      return f.add(groove);
    };
    const h0 = woodH(wp);
    const grad = vec3(
      woodH(wp.add(vec3(eps, 0.0, 0.0))).sub(h0),
      woodH(wp.add(vec3(0.0, eps, 0.0))).sub(h0),
      woodH(wp.add(vec3(0.0, 0.0, eps))).sub(h0)
    ).div(eps).mul(float(v.bump)).mul(fHi);
    mat.normalNode = applyWorldGradientNormal(nW, grad, 0.58);
  }

  // =========================================================================
  // MODE 3: FRACTURED KARST LIMESTONE OUTCROPS & BEDROCK CRAGS
  // =========================================================================
  else if (v.mode === 'karst') {
    const warp = mx_fractal_noise_float(wp.mul(0.11), 2, 2.0, 0.5);
    const blocks = mx_worley_noise_float(vec3(wp.x.mul(0.28), wp.y.mul(0.22), wp.z.mul(0.28)).add(vec3(warp.mul(0.8))));
    const cracks = mx_worley_noise_float(vec3(wp.x.mul(0.58), wp.y.mul(0.42), wp.z.mul(0.58)));
    const fissure = float(1.0).sub(smoothstep(0.05, 0.25, min(blocks, cracks.mul(1.2))));
    const strataBreak = sin(wp.y.mul(1.35).add(warp.mul(4.5))).mul(0.5).add(0.5);

    const karstPale = color(0xbca88b);
    const karstWarm = baseCol;
    const karstDark = color(0x42382c);

    col = mix(karstWarm, karstPale, clamp(blocks.mul(0.55).add(strataBreak.mul(0.30)).add(nMacro.mul(0.15)), 0.0, 1.0));
    col = mix(col, ochreTint, nMid.mul(upMask.mul(0.55).add(0.28)).mul(v.ochre));
    col = mix(col, karstDark, clamp(fissure.mul(0.72), 0.0, 0.80));
    col = mix(col, color(0x434a2e), upMask.mul(smoothstep(0.54, 0.78, nMacro)).mul(0.36));
    col = col.mul(float(0.86).add(nFine.mul(0.26))).mul(float(1.0).sub(cav.mul(0.52)));
    roughNode = clamp(float(baseRough).add(nFine.sub(0.5).mul(0.16)).add(fissure.mul(0.12)), 0.56, 0.98);
    aoFactor = clamp(aoFactor.mul(float(1.0).sub(fissure.mul(0.46))), 0.28, 1.0);

    const eps = float(0.065);
    const karstH = (p) => {
      const w = mx_fractal_noise_float(p.mul(0.11), 2, 2.0, 0.5);
      const blk = mx_worley_noise_float(vec3(p.x.mul(0.28), p.y.mul(0.22), p.z.mul(0.28)).add(vec3(w.mul(0.8)))).mul(0.18);
      const cr = mx_worley_noise_float(vec3(p.x.mul(0.58), p.y.mul(0.42), p.z.mul(0.58))).mul(0.11);
      const bed = sin(p.y.mul(1.35).add(w.mul(4.5))).mul(0.045);
      const pit = mx_noise_float(p.mul(2.8)).mul(0.028).mul(fHi);
      return blk.add(cr).add(bed).add(pit);
    };
    const h0 = karstH(wp);
    const grad = vec3(
      karstH(wp.add(vec3(eps, 0.0, 0.0))).sub(h0),
      karstH(wp.add(vec3(0.0, eps, 0.0))).sub(h0),
      karstH(wp.add(vec3(0.0, 0.0, eps))).sub(h0)
    ).div(eps).mul(float(v.bump)).mul(fMid);
    mat.normalNode = applyWorldGradientNormal(nW, grad, 0.76);
  }

  // =========================================================================
  // MODE 4: WEATHERED ATTIC LIME-PLASTER / MUDBRICK
  // =========================================================================
  else if (v.mode === 'plaster') {
    const stucco = mx_fractal_noise_float(wp.mul(1.6), 3, 2.1, 0.5).mul(0.5).add(0.5);
    const blotch = mx_fractal_noise_float(wp.mul(0.28), 2, 2.0, 0.5).mul(0.5).add(0.5);
    col = mix(veinCol, baseCol, stucco.mul(0.55).add(blotch.mul(0.45)));
    col = mix(col, ochreTint, smoothstep(0.42, 0.78, nMacro).mul(v.ochre));
    col = col.mul(float(0.92).add(nFine.mul(0.16))).mul(float(1.0).sub(cav.mul(0.48)));
    roughNode = clamp(float(baseRough).add(nFine.sub(0.5).mul(0.14)), 0.62, 0.98);

    const eps = float(0.03);
    const stuccoH = (p) => mx_fractal_noise_float(p.mul(2.4), 2, 2.1, 0.5).mul(0.022).add(mx_noise_float(p.mul(11.0)).mul(0.008));
    const h0 = stuccoH(wp);
    const grad = vec3(
      stuccoH(wp.add(vec3(eps, 0.0, 0.0))).sub(h0),
      stuccoH(wp.add(vec3(0.0, eps, 0.0))).sub(h0),
      stuccoH(wp.add(vec3(0.0, 0.0, eps))).sub(h0)
    ).div(eps).mul(float(v.bump)).mul(fHi);
    mat.normalNode = applyWorldGradientNormal(nW, grad, 0.50);
  }

  // =========================================================================
  // MODE 5: PENTELIC / PARIAN / POROS / ELEUSINIAN / POLYCHROMY CLASSICAL STONE
  // =========================================================================
  else {
    const courseH = v.coursing > 0 ? v.coursing : 0.62;
    const masonry = v.coursing > 0
      ? buildMasonryInfo(wp, nW, auxW, courseH, v.seamW, fMid)
      : { seam: float(0.0), blockId: float(0.5), cH: float(courseH) };

    // Organic Pentelic veining (subtle grey-ochre diagonal mineral veins)
    const veinWarp = mx_fractal_noise_float(vec3(wp.x.mul(0.28), wp.y.mul(0.55), wp.z.mul(0.28)), 2, 2.0, 0.5);
    const veinWave = abs(sin(wp.x.mul(0.65).add(wp.y.mul(1.05)).sub(wp.z.mul(0.48)).mul(1.5).add(veinWarp.mul(5.8))));
    const veinMask = float(1.0).sub(smoothstep(0.0, 0.14, veinWave)).mul(v.mode === 'poros' ? 0.18 : 0.24).mul(fMid);

    // Base warm cream-ivory stone + subtle per-block ashlar/drum tonal variation
    const blockVar = masonry.blockId.sub(0.5).mul(v.mode === 'poros' ? 0.16 : 0.085);
    col = mix(baseCol, veinCol, veinMask);
    col = col.mul(float(0.94).add(nMacro.mul(0.12)).add(blockVar));
    col = col.mul(float(0.96).add(nMid.mul(0.08)));

    // Warm sun-baked Pentelic honey-ochre iron patina
    const patMask = smoothstep(0.36, 0.74, nMacro.mul(0.65).add(nMid.mul(0.35)).add(strk.mul(0.18)));
    col = mix(col, col.mul(vec3(1.05, 0.91, 0.73)), patMask.mul(upMask.mul(0.55).add(0.45)).mul(v.ochre));

    // Vertical rain-wash drip streaks down column shafts, entablatures, and retaining walls
    const streakNoise = mx_noise_float(vec3(wp.x.mul(4.8), wp.y.mul(0.20), wp.z.mul(4.8))).mul(0.5).add(0.5);
    const fineStreak = mx_noise_float(vec3(wp.x.mul(14.0), wp.y.mul(0.42), wp.z.mul(14.0))).mul(0.5).add(0.5);
    const streakMask = smoothstep(0.60, 0.85, streakNoise.mul(0.62).add(fineStreak.mul(0.38)))
      .mul(vertMask)
      .mul(float(0.42).add(strk.mul(0.75)))
      .mul(v.weather)
      .mul(fMid);
    col = mix(col, col.mul(vec3(0.68, 0.64, 0.58)), clamp(streakMask.mul(0.50), 0.0, 0.48));

    // Fine mineral pitting / lichen speckles
    const pitSpeck = smoothstep(0.75, 0.90, nMicro).mul(smoothstep(0.40, 0.72, nMid)).mul(v.weather).mul(fHi);
    col = mix(col, vec3(0.26, 0.24, 0.20), pitSpeck.mul(v.mode === 'poros' ? 0.52 : 0.24));

    // Optional moss on mossy / ruined stone
    if (v.moss) {
      const mossMask = smoothstep(0.46, 0.68, nMacro.add(upMask.mul(0.32)).add(cav.mul(0.35)).sub(vertMask.mul(0.20))).mul(v.moss);
      col = mix(col, mix(color(0x283416), color(0x4a5226), nFine), clamp(mossMask, 0.0, 0.85));
    }

    // Crevice grime (aux.x), worn lighter edges (aux.y), and warm-shadowed ashlar/column-drum seams
    col = mix(col, col.mul(vec3(0.50, 0.46, 0.40)), cav.mul(0.55 + 0.28 * v.weather));
    col = mix(col, col.mul(1.07), edge.mul(0.52));
    col = mix(col, col.mul(vec3(0.56, 0.51, 0.44)), masonry.seam.mul(v.seamDark * 1.45));

    // 2023 Verri / Brinkmann Polychromy: matte mineral tempera grain + subtle edge wear -> bare marble toggle
    if (v.pigment) {
      const temperaGrain = nMicro.sub(0.5).mul(0.14).add(nFine.sub(0.5).mul(0.08));
      const pigmentCol = col.mul(float(1.0).add(temperaGrain));
      const barePentelic = color(0xe2d0b3)
        .mul(float(0.93).add(nMacro.mul(0.13)).add(blockVar))
        .mul(float(1.0).sub(masonry.seam.mul(0.18)))
        .mul(float(1.0).sub(cav.mul(0.45)));
      const chipWear = clamp(edge.mul(0.45).add(smoothstep(0.78, 0.92, nMicro).mul(0.14)), 0.0, 0.55);
      const painted = mix(pigmentCol, barePentelic, chipWear.mul(0.42));
      col = mix(barePentelic, painted, POLYCHROMY_LEVEL);
    }

    // Optional interior darkening (for cella depths)
    const darkAmt = darkOverride ?? v.dark ?? 0.0;
    if (darkAmt > 0.001) {
      col = col.mul(float(1.0 - darkAmt * 0.62));
    }

    roughNode = clamp(
      float(baseRough)
        .add(nFine.sub(0.5).mul(0.18))
        .add(cav.mul(0.20))
        .add(masonry.seam.mul(0.18))
        .sub(edge.mul(0.06)),
      0.16,
      0.96
    );
    aoFactor = clamp(aoFactor.mul(float(1.0).sub(masonry.seam.mul(v.seamDark * 0.85))), 0.30, 1.0);

    // World-space finite-difference normal perturbation: pitted stone + weathered pores + subtle mortar groove
    const eps = float(v.mode === 'poros' ? 0.032 : 0.022);
    const poreScale = float(v.mode === 'poros' ? 4.8 : 9.5);
    const macroScale = float(v.mode === 'poros' ? 1.4 : 2.1);
    const grooveDepth = v.mode === 'poros' ? -0.024 : -0.013;
    const stoneH = (p) => {
      const nPore = mx_noise_float(p.mul(poreScale));
      const pit = smoothstep(0.15, -0.35, nPore).mul(-0.026);
      const nWave = mx_noise_float(p.mul(macroScale)).mul(0.018);
      const cFrac = fract(p.y.div(masonry.cH));
      const cDist = min(cFrac, float(1.0).sub(cFrac)).mul(masonry.cH);
      const groove = v.coursing > 0
        ? float(1.0).sub(smoothstep(float(0.006), float(0.022), cDist)).mul(grooveDepth).mul(vertMask)
        : float(0.0);
      return nWave.add(pit.mul(fHi)).add(groove);
    };
    const h0 = stoneH(wp);
    const grad = vec3(
      stoneH(wp.add(vec3(eps, 0.0, 0.0))).sub(h0),
      stoneH(wp.add(vec3(0.0, eps, 0.0))).sub(h0),
      stoneH(wp.add(vec3(0.0, 0.0, eps))).sub(h0)
    ).div(eps).mul(float(v.bump)).mul(fMid);
    mat.normalNode = applyWorldGradientNormal(nW, grad, 0.60);
  }

  // Subtle warm Attic sun-bounce fill so shaded Pentelic/Parian colonnades glow golden-ivory (like athenaion)
  const bounceAmt = (v.bounce ?? 0.03) * (1.0 - (darkOverride ?? v.dark ?? 0.0) * 0.7);
  if (bounceAmt > 0.001) {
    const warmBounce = col.mul(vec3(1.12, 0.96, 0.74)).mul(float(bounceAmt)).mul(float(0.65).add(float(1.0).sub(upMask).mul(0.35))).mul(aoFactor);
    mat.emissiveNode = warmBounce;
  }

  mat.colorNode = col;
  mat.roughnessNode = roughNode;
  mat.aoNode = aoFactor;

  _cache.set(cacheKey, mat);
  return mat;
}

/** Convenience helper: corrugated Classical terracotta roof tile WebGPU TSL material. */
export function terracottaRoofMaterial(o = {}) {
  return marbleMaterial({ ...o, variant: 'terracotta' });
}

/** Convenience helper: weathered Attic lime-plaster stucco wall WebGPU TSL material. */
export function plasterWallMaterial(o = {}) {
  return marbleMaterial({ ...o, variant: 'mudbrick' });
}
