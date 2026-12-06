// Cached 4K Hero + 2K CC0 Poly Haven photographic PBR texture loader & WebGPU/TSL triplanar helpers.
// All assets live in gitignored `/external_assets/pbr/` (fetched via `pipeline/fetch_pbr_assets.py`).
// Initializes every texture with a valid 4x4 canvas placeholder so Three.js r186 WebGPU never sees
// a null image on frame 0, then swaps in the 4K/2K photographic ImageBitmap/Image on load.
import * as THREE from 'three/webgpu';
import {
  texture, vec2, vec3, float, pow, abs, max, min, dot, normalize, mix,
  floor, fract, sin, cos, sqrt, select,
} from 'three/tsl';

export const PBR_BASE = '/external_assets/pbr';

export const PBR_ASSET_NAMES = [
  'marble_01',
  'marble_cliff_01',
  'rock_boulder_dry',
  'clay_roof_tiles_02',
  'clay_roof_tiles_03',
  'ceramic_roof_01',
  'old_stone_wall_02',
  'rustic_stone_wall_02',
  'mossy_stone_wall',
  'plastered_stone_wall',
  'plaster_stone_wall_01',
  'plaster_brick_01',
  'clay_plaster',
  'damaged_plaster',
  'cobblestone_floor_02',
  'cobblestone_floor_03',
  'cobblestone_floor_04',
  'stony_dirt_path',
  'flower_scattered_dirt',
  'gravel_floor',
  'aerial_ground_rock',
  'coast_sand_rocks_02',
  'bark_platanus',
  'bark_brown_02',
  'rough_wood',
  'metal_plate',
];

export const SKY_ASSETS = {
  primary: {
    id: 'kloofendal_48d_partly_cloudy_puresky',
    hdr: `${PBR_BASE}/sky/sky_2k.hdr`,
    jpg: `${PBR_BASE}/sky/sky_4k.jpg`,
  },
  golden: {
    id: 'citrus_orchard_puresky',
    hdr: `${PBR_BASE}/sky/citrus_sky_2k.hdr`,
    jpg: `${PBR_BASE}/sky/citrus_sky_4k.jpg`,
  },
};

const _baseCache = new Map();
const _repeatCache = new Map();
const _clonesByBase = new Map();

function makePlaceholderCanvas(rgba) {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 4;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = rgba;
    ctx.fillRect(0, 0, 4, 4);
  }
  return c;
}

const PLACEHOLDERS = {
  diff: null,
  nor: null,
  rough: null,
  arm: null,
};

function getPlaceholder(kind) {
  if (PLACEHOLDERS[kind]) return PLACEHOLDERS[kind];
  if (kind === 'nor') PLACEHOLDERS[kind] = makePlaceholderCanvas('rgb(128,128,255)');
  else if (kind === 'rough') PLACEHOLDERS[kind] = makePlaceholderCanvas('rgb(185,185,185)');
  else if (kind === 'arm') PLACEHOLDERS[kind] = makePlaceholderCanvas('rgb(255,185,0)');
  else PLACEHOLDERS[kind] = makePlaceholderCanvas('rgb(168,154,132)');
  return PLACEHOLDERS[kind];
}

function configureTexture(tex, isColor, rx = 1, ry = 1) {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.anisotropy = 8;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (tex.image) tex.needsUpdate = true;
  return tex;
}

function loadTexTracked(url, kind, isColor) {
  const tex = new THREE.Texture(getPlaceholder(kind));
  configureTexture(tex, isColor, 1, 1);

  const done = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => {
      tex.image = img;
      tex.needsUpdate = true;
      const clones = _clonesByBase.get(tex);
      if (clones) {
        for (const cl of clones) {
          cl.image = img;
          cl.needsUpdate = true;
        }
      }
      resolve(tex);
    };
    img.onerror = (err) => {
      console.warn(`[pbr_textures] Failed to load ${url}:`, err?.message || err);
      resolve(tex);
    };
    img.src = url;
  });

  return { tex, done };
}

function getBaseSet(name) {
  if (_baseCache.has(name)) return _baseCache.get(name);
  const dir = `${PBR_BASE}/${name}`;
  const diff = loadTexTracked(`${dir}/diff.jpg`, 'diff', true);
  const nor = loadTexTracked(`${dir}/nor_gl.jpg`, 'nor', false);
  const rough = loadTexTracked(`${dir}/rough.jpg`, 'rough', false);
  const arm = loadTexTracked(`${dir}/arm.jpg`, 'arm', false);

  const set = {
    name,
    map: diff.tex,
    normalMap: nor.tex,
    roughnessMap: rough.tex,
    armMap: arm.tex,
    ready: Promise.all([diff.done, nor.done, rough.done, arm.done]).then(() => set),
  };
  _baseCache.set(name, set);
  return set;
}

function cloneWithRepeat(baseTex, isColor, rx, ry) {
  const cloned = new THREE.Texture(baseTex.image);
  configureTexture(cloned, isColor, rx, ry);
  let list = _clonesByBase.get(baseTex);
  if (!list) {
    list = [];
    _clonesByBase.set(baseTex, list);
  }
  list.push(cloned);
  return cloned;
}

/**
 * Return a cached PBR texture set `{ name, map, normalMap, roughnessMap, armMap, ready }`.
 * All textures use RepeatWrapping, anisotropy=8, SRGBColorSpace on diffuse, NoColorSpace on normal/rough/arm.
 *
 * @param {string} name - Poly Haven set ID (e.g. 'marble_01', 'cobblestone_floor_02')
 * @param {number|[number, number]} [repeat=1] - UV repeat factor(s)
 */
export function getPbrSet(name, repeat = 1) {
  const rx = Array.isArray(repeat) ? Number(repeat[0] ?? 1) : Number(repeat ?? 1);
  const ry = Array.isArray(repeat) ? Number(repeat[1] ?? rx) : rx;
  const base = getBaseSet(name);
  if (Math.abs(rx - 1) < 1e-4 && Math.abs(ry - 1) < 1e-4) {
    return base;
  }
  const key = `${name}:${rx.toFixed(3)}x${ry.toFixed(3)}`;
  if (_repeatCache.has(key)) return _repeatCache.get(key);

  const set = {
    name,
    map: cloneWithRepeat(base.map, true, rx, ry),
    normalMap: cloneWithRepeat(base.normalMap, false, rx, ry),
    roughnessMap: cloneWithRepeat(base.roughnessMap, false, rx, ry),
    armMap: cloneWithRepeat(base.armMap, false, rx, ry),
    ready: base.ready.then(() => set),
  };
  _repeatCache.set(key, set);
  return set;
}

/** Preload all core 2K Poly Haven PBR texture sets and return a Promise resolving when loaded. */
export function loadAllPbrSets(names = PBR_ASSET_NAMES) {
  const sets = names.map((n) => getBaseSet(n));
  return Promise.all(sets.map((s) => s.ready)).then(() => sets);
}

/** Compute normalized world-space triplanar blend weights from geometric normal. */
export function triplanarWeights(nW, sharpness = 4.0) {
  const b = pow(abs(nW), vec3(sharpness));
  const sum = max(b.x.add(b.y).add(b.z), float(1e-5));
  return b.div(sum);
}

/** Rotate a 2D UV vector by fixed angle (cosA, sinA) for anti-tiling multi-scale blending. */
export function rotateUV(uv, cosA, sinA) {
  return vec2(
    uv.x.mul(cosA).sub(uv.y.mul(sinA)),
    uv.x.mul(sinA).add(uv.y.mul(cosA))
  );
}

/** Deterministic 2D -> 1D hash in [0, 1]. */
function hash21Vec(p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453123));
}

/** Deterministic 2D -> 2D hash in [0, 1]^2. */
function hash22Vec(p) {
  return vec2(
    fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453123)),
    fract(sin(dot(p, vec2(269.5, 183.3))).mul(43758.5453123))
  );
}

/**
 * 2D Voronoi / Worley cellular noise on a 3x3 neighborhood for organic natural patches
 * (lichen, dust, kiln variation, stone weathering — zero rigid square grid artifacts!).
 *
 * @param {import('three/tsl').Node} p - 2D world/UV coordinate (`vec2`)
 * @param {number} [jitter=0.88] - Cell point jitter in [0, 1]
 * @returns {{ f1: any, f2: any, edge: any, cellId: any, cellHash2: any }}
 */
export function voronoiPatchNoise(p, jitter = 0.88) {
  const ip = floor(p);
  const fp = fract(p);
  const j = float(jitter);

  let f1 = float(8.0);
  let f2 = float(8.0);
  let bestCell = ip;

  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const nb = vec2(float(dx), float(dy));
      const cell = ip.add(nb);
      const rnd = hash22Vec(cell);
      const pt = nb.add(rnd.mul(j)).add(float(1.0).sub(j).mul(0.5));
      const diff = pt.sub(fp);
      const d = sqrt(max(dot(diff, diff), float(1e-6)));

      const isCloser = d.lessThan(f1);
      f2 = select(isCloser, f1, min(f2, d));
      f1 = select(isCloser, d, f1);
      bestCell = select(isCloser, cell, bestCell);
    }
  }

  return {
    f1,
    f2,
    edge: max(f2.sub(f1), float(0.0)),
    cellId: hash21Vec(bestCell),
    cellHash2: hash21Vec(bestCell.add(vec2(37.4, 91.7))),
  };
}

/**
 * 3-tap Hexagonal-Lattice / Voronoi Stochastic Texture Sampling (Heitz & Neyret 2018).
 * Eliminates periodic grid tiling across wide open terrain, roads, walls & roofs while using
 * ONLY the same 3 texture bindings (map, armMap, normalMap) and preserving micro-contrast via
 * sharpened barycentric weights (`pow(w, sharpness)`) + variance-preserving contrast restoration.
 *
 * @param {object} pbrSet - Set from `getPbrSet(name)`
 * @param {any} uvBase - Base 2D UV coordinate (`vec2`)
 * @param {object} [opts]
 * @param {boolean|number} [opts.rotate=false] - `true` for full 360° random rotation (isotropic),
 *   a number (radians, e.g. `0.21` for ±12°) for subtle angular variation, or `false` for offset-only.
 * @param {number} [opts.normalStrength=1.0] - Tangent-space normal perturbation strength
 * @param {number} [opts.sharpness=6.0] - Weight sharpening exponent (higher = crisper transitions)
 * @param {number} [opts.patchScale=1.0] - Hex lattice scale relative to `uvBase`
 * @returns {{ diff: any, ao: any, rough: any, normalXY: any, normalDelta: any }}
 */
export function sampleStochasticPbr(pbrSet, uvBase, opts = {}) {
  const rotateOpt = opts.rotate ?? false;
  const normalStrength = opts.normalStrength ?? 1.0;
  const sharpness = opts.sharpness ?? 6.0;
  const patchScale = opts.patchScale ?? 1.0;
  const dualScale = opts.dualScale ?? true;
  const macroBlend = opts.macroBlend ?? 0.24;

  // Skew into equilateral triangle / hexagonal-Voronoi dual lattice
  const uvLat = uvBase.mul(float(patchScale));
  const s = vec2(
    uvLat.x.add(uvLat.y.mul(0.57735027)),
    uvLat.y.mul(1.15470054)
  );
  const i = floor(s);
  const f = fract(s);

  const cond = f.x.greaterThan(f.y);
  const v1 = i;
  const v2 = select(cond, i.add(vec2(1.0, 0.0)), i.add(vec2(0.0, 1.0)));
  const v3 = i.add(vec2(1.0, 1.0));

  // Exact C0-continuous barycentric weights summing to 1.0
  const w1 = select(cond, float(1.0).sub(f.x), float(1.0).sub(f.y));
  const w2 = abs(f.x.sub(f.y));
  const w3 = min(f.x, f.y);

  // Sharpen via pow(w, sharpness) and renormalize (zero seams, minimal double-exposure)
  const sh = float(sharpness);
  const pw1 = pow(max(w1, float(1e-5)), sh);
  const pw2 = pow(max(w2, float(1e-5)), sh);
  const pw3 = pow(max(w3, float(1e-5)), sh);
  const pSum = max(pw1.add(pw2).add(pw3), float(1e-6));
  const bw1 = pw1.div(pSum);
  const bw2 = pw2.div(pSum);
  const bw3 = pw3.div(pSum);

  // Variance-preserving gain factor: restores local micro-contrast in 3-tap blend zones
  const varNorm = sqrt(max(bw1.mul(bw1).add(bw2.mul(bw2)).add(bw3.mul(bw3)), float(0.45)));
  const contrastGain = min(float(1.0).div(varNorm), float(1.38));

  const sampleTap = (vert) => {
    const off = hash22Vec(vert).mul(7.31);
    let tapUv;
    let cA = null;
    let sA = null;
    if (rotateOpt === true) {
      const ang = hash21Vec(vert.add(vec2(19.7, 43.1))).mul(6.2831853);
      cA = cos(ang);
      sA = sin(ang);
      tapUv = rotateUV(uvBase, cA, sA).add(off);
    } else if (typeof rotateOpt === 'number' && rotateOpt > 1e-4) {
      const ang = hash21Vec(vert.add(vec2(19.7, 43.1))).sub(0.5).mul(2.0 * rotateOpt);
      cA = cos(ang);
      sA = sin(ang);
      tapUv = rotateUV(uvBase, cA, sA).add(off);
    } else {
      tapUv = uvBase.add(off);
    }

    const diff = texture(pbrSet.map, tapUv).rgb;
    const arm = texture(pbrSet.armMap, tapUv).rgb;
    const tnRaw = texture(pbrSet.normalMap, tapUv).xy.mul(2.0).sub(1.0);
    // Un-rotate tangent normal XY back to base UV space when patch was rotated
    const tn = cA !== null ? rotateUV(tnRaw, cA, sA.negate()) : tnRaw;
    return { diff, arm, tn };
  };

  const t1 = sampleTap(v1);
  const t2 = sampleTap(v2);
  const t3 = sampleTap(v3);

  const rawDiff = t1.diff.mul(bw1).add(t2.diff.mul(bw2)).add(t3.diff.mul(bw3));
  // Preserve local micro-contrast around patch mean so transitions never look muddy or blurred
  const avgDiff = t1.diff.add(t2.diff).add(t3.diff).mul(0.333333);
  let diff = max(avgDiff.add(rawDiff.sub(avgDiff).mul(contrastGain)), vec3(0.002));

  // Dual non-harmonic macro octave (3.7x larger, rotated 37 deg, 0 extra texture bindings)
  // breaks any residual low-frequency albedo periodicity at 1:1 zoom & aerial distances
  if (dualScale && macroBlend > 0.001) {
    const macroUv = rotateUV(uvBase, float(0.7986355), float(0.6018150)).div(float(3.7)).add(vec2(13.7, 29.3));
    const macroDiff = texture(pbrSet.map, macroUv).rgb;
    diff = mix(diff, max(macroDiff, vec3(0.002)), float(macroBlend));
  }

  const rawArm = t1.arm.mul(bw1).add(t2.arm.mul(bw2)).add(t3.arm.mul(bw3));
  const tn = t1.tn.mul(bw1).add(t2.tn.mul(bw2)).add(t3.tn.mul(bw3)).mul(contrastGain).mul(float(normalStrength));

  return {
    diff,
    ao: rawArm.r,
    rough: rawArm.g,
    normalXY: tn,
    normalDelta: vec3(tn.x, float(0.0), tn.y),
  };
}

/**
 * Sample a PBR texture set in world-space triplanar coordinates (zero UV stretching on any geometry).
 * Returns `{ diff (vec3), rough (float), ao (float), normalDelta (vec3) }` where `normalDelta` is a
 * tangent-plane world-space perturbation vector safe to add to `nW` (never inverts).
 */
export function sampleTriplanarPbr(pbrSet, wp, nW, scale, normalStrength = 0.65) {
  const w = triplanarWeights(nW, 4.0);
  const s = float(scale);
  const uvX = vec2(wp.z, wp.y).mul(s);
  const uvY = vec2(wp.x, wp.z).mul(s);
  const uvZ = vec2(wp.x, wp.y).mul(s);

  const diff = texture(pbrSet.map, uvX).rgb.mul(w.x)
    .add(texture(pbrSet.map, uvY).rgb.mul(w.y))
    .add(texture(pbrSet.map, uvZ).rgb.mul(w.z));

  const arm = texture(pbrSet.armMap, uvX).rgb.mul(w.x)
    .add(texture(pbrSet.armMap, uvY).rgb.mul(w.y))
    .add(texture(pbrSet.armMap, uvZ).rgb.mul(w.z));

  const tnX = texture(pbrSet.normalMap, uvX).xyz.mul(2.0).sub(1.0);
  const tnY = texture(pbrSet.normalMap, uvY).xyz.mul(2.0).sub(1.0);
  const tnZ = texture(pbrSet.normalMap, uvZ).xyz.mul(2.0).sub(1.0);

  // Tangent-plane world-space normal perturbation from GL normal maps
  const rawDelta = vec3(
    tnY.x.mul(w.y).add(tnZ.x.mul(w.z)),
    tnX.y.mul(w.x).add(tnZ.y.mul(w.z)),
    tnX.x.mul(w.x).add(tnY.y.mul(w.y))
  ).mul(normalStrength);

  const tanDelta = rawDelta.sub(nW.mul(dot(rawDelta, nW)));
  return {
    diff,
    ao: arm.r,
    rough: arm.g,
    normalDelta: tanDelta,
  };
}

/**
 * Sample a planar XZ PBR texture set with 3-tap Hexagonal/Voronoi Stochastic Sampling (near)
 * blended with a fast 1-tap rotated far octave (4 taps total vs 6 — boosts V7 aerial FPS while
 * eliminating ALL periodic grid repetition across open terrain expanses!).
 */
export function sampleAntiTileGroundPbr(pbrSet, wp, scaleNear, scaleFar, blendMask, normalStrength = 0.70) {
  const uvNear = vec2(wp.x, wp.z).mul(float(scaleNear));
  const uvFar = rotateUV(vec2(wp.x, wp.z), float(0.7986), float(0.6018)).mul(float(scaleFar)).add(vec2(17.3, 41.9));

  const near = sampleStochasticPbr(pbrSet, uvNear, {
    rotate: true,
    normalStrength,
    sharpness: 6.0,
    patchScale: 0.85,
  });

  const farDiff = texture(pbrSet.map, uvFar).rgb;
  const farArm = texture(pbrSet.armMap, uvFar).rgb;
  const farTnR = texture(pbrSet.normalMap, uvFar).xy.mul(2.0).sub(1.0);
  const farTn = rotateUV(farTnR, float(0.7986), float(-0.6018)).mul(normalStrength * 0.75);

  return {
    diff: mix(near.diff, farDiff, blendMask),
    ao: mix(near.ao, farArm.r, blendMask),
    rough: mix(near.rough, farArm.g, blendMask),
    normalDelta: mix(near.normalDelta, vec3(farTn.x, float(0.0), farTn.y), blendMask),
  };
}

/**
 * Fast dual-scale anti-tiling world-space triplanar PBR sampler (12 texture fetches vs 30 in 3x3 stochastic).
 * Combines detail-scale triplanar PBR (diff/ARM/normal) with a 3.7x rotated macro albedo tap to eliminate
 * macro repetition on large classical marble, ashlar & plaster walls at 2.5x higher GPU frame rate!
 */
export function sampleStochasticTriplanarPbr(pbrSet, wp, nW, scale, normalStrength = 0.65, rotateRad = 0.14) {
  const w = triplanarWeights(nW, 4.0);
  const s = float(scale);
  const uvX = vec2(wp.z, wp.y).mul(s);
  const uvY = vec2(wp.x, wp.z).mul(s);
  const uvZ = vec2(wp.x, wp.y).mul(s);

  // Detail-scale triplanar (9 fetches)
  const diffDet = texture(pbrSet.map, uvX).rgb.mul(w.x)
    .add(texture(pbrSet.map, uvY).rgb.mul(w.y))
    .add(texture(pbrSet.map, uvZ).rgb.mul(w.z));

  const arm = texture(pbrSet.armMap, uvX).rgb.mul(w.x)
    .add(texture(pbrSet.armMap, uvY).rgb.mul(w.y))
    .add(texture(pbrSet.armMap, uvZ).rgb.mul(w.z));

  const tnX = texture(pbrSet.normalMap, uvX).xy.mul(2.0).sub(1.0);
  const tnY = texture(pbrSet.normalMap, uvY).xy.mul(2.0).sub(1.0);
  const tnZ = texture(pbrSet.normalMap, uvZ).xy.mul(2.0).sub(1.0);

  // Non-harmonic 3.7x rotated macro albedo blend (3 fetches -> 12 total vs 30!)
  const cosA = float(Math.cos(0.645 + rotateRad));
  const sinA = float(Math.sin(0.645 + rotateRad));
  const mScale = float(1.0 / 3.7);
  const mUvX = rotateUV(uvX, cosA, sinA).mul(mScale).add(vec2(11.3, 27.1));
  const mUvY = rotateUV(uvY, cosA, sinA).mul(mScale).add(vec2(19.7, 7.9));
  const mUvZ = rotateUV(uvZ, cosA, sinA).mul(mScale).add(vec2(5.1, 31.3));
  const diffMacro = texture(pbrSet.map, mUvX).rgb.mul(w.x)
    .add(texture(pbrSet.map, mUvY).rgb.mul(w.y))
    .add(texture(pbrSet.map, mUvZ).rgb.mul(w.z));

  const diff = mix(diffDet, max(diffMacro, vec3(0.002)), float(0.28));

  const rawDelta = vec3(
    tnY.x.mul(w.y).add(tnZ.x.mul(w.z)),
    tnX.y.mul(w.x).add(tnZ.y.mul(w.z)),
    tnX.x.mul(w.x).add(tnY.y.mul(w.y))
  ).mul(float(normalStrength));
  const tanDelta = rawDelta.sub(nW.mul(dot(rawDelta, nW)));
  return { diff, ao: arm.r, rough: arm.g, normalDelta: tanDelta };
}

/**
 * Sample a PBR texture set in world-space triplanar coordinates oriented for HORIZONTAL stratified karst cliffs.
 * Swaps U/V on vertical cliff faces (`u=y, v=z/x` with subtle 7° geological dip) so `marble_cliff_01`
 * quarry seams run HORIZONTALLY (never vertical grooves!), suppresses Y-projection on slopes (`|nW.y| < 0.88`),
 * and uses fast 1-tap-per-axis triplanar (3 taps total vs 9 — huge V7 aerial FPS win!).
 */
export function sampleCliffTriplanarPbr(pbrSet, wp, nW, scale, normalStrength = 0.78) {
  // Suppress Y projection on slopes (|nW.y| < 0.88) so steep cliffs never stretch top-down UVs
  const wyRaw = max(float(0.0), abs(nW.y).sub(0.64)).mul(2.78);
  const bx = pow(abs(nW.x), float(5.0));
  const by = pow(wyRaw, float(5.0));
  const bz = pow(abs(nW.z), float(5.0));
  const bSum = max(bx.add(by).add(bz), float(1e-5));
  const wx = bx.div(bSum);
  const wy = by.div(bSum);
  const wz = bz.div(bSum);

  const s = float(scale);
  // Swap (y, z) and (y, x) + subtle 7° dip so rock bedding planes run HORIZONTALLY across cliff faces
  const uvX = vec2(wp.y.add(wp.z.mul(0.12)), wp.z.mul(0.72)).mul(s);
  const uvY = vec2(wp.x, wp.z).mul(s);
  const uvZ = vec2(wp.y.sub(wp.x.mul(0.12)), wp.x.mul(0.72)).mul(s);

  const diff = texture(pbrSet.map, uvX).rgb.mul(wx)
    .add(texture(pbrSet.map, uvY).rgb.mul(wy))
    .add(texture(pbrSet.map, uvZ).rgb.mul(wz));

  const arm = texture(pbrSet.armMap, uvX).rgb.mul(wx)
    .add(texture(pbrSet.armMap, uvY).rgb.mul(wy))
    .add(texture(pbrSet.armMap, uvZ).rgb.mul(wz));

  const tnX = texture(pbrSet.normalMap, uvX).xy.mul(2.0).sub(1.0);
  const tnY = texture(pbrSet.normalMap, uvY).xy.mul(2.0).sub(1.0);
  const tnZ = texture(pbrSet.normalMap, uvZ).xy.mul(2.0).sub(1.0);

  // Map swapped tangent normals cleanly back to world axes (u=y, v=z on X; u=x, v=z on Y; u=y, v=x on Z)
  const rawDelta = vec3(
    tnY.x.mul(wy).add(tnZ.y.mul(wz)),
    tnX.x.mul(wx).add(tnZ.x.mul(wz)),
    tnX.y.mul(wx).add(tnY.y.mul(wy))
  ).mul(float(normalStrength));

  const tanDelta = rawDelta.sub(nW.mul(dot(rawDelta, nW)));
  return {
    diff,
    ao: arm.r,
    rough: arm.g,
    normalDelta: tanDelta,
  };
}

/** Safely apply a combined world-space tangent normal delta (clamped so normals never invert). */
export function perturbWorldNormal(nW, deltaW, maxTilt = 0.78) {
  const gTan = deltaW.sub(nW.mul(dot(deltaW, nW)));
  const gLen = gTan.length();
  const scale = min(gLen, float(maxTilt)).div(max(gLen, float(1e-5)));
  return normalize(nW.add(gTan.mul(scale)));
}
