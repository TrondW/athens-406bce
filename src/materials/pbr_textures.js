// Cached 2K CC0 Poly Haven photographic PBR texture loader & WebGPU/TSL triplanar helpers.
// All assets live in gitignored `/external_assets/pbr/` (fetched via `pipeline/fetch_pbr_assets.py`).
// Initializes every texture with a valid 2x2 canvas placeholder so Three.js r186 WebGPU never sees
// a null image on frame 0, then swaps in the 2K photographic ImageBitmap/Image on load.
import * as THREE from 'three/webgpu';
import {
  texture, vec2, vec3, float, pow, abs, max, min, dot, normalize, mix,
} from 'three/tsl';

export const PBR_BASE = '/external_assets/pbr';

export const PBR_ASSET_NAMES = [
  'marble_01',
  'marble_cliff_01',
  'rock_boulder_dry',
  'clay_roof_tiles_02',
  'clay_plaster',
  'damaged_plaster',
  'cobblestone_floor_02',
  'aerial_ground_rock',
  'coast_sand_rocks_02',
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
  tex.needsUpdate = true;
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
 * Sample a planar XZ PBR texture set with dual-scale rotated anti-tiling (ideal for terrain ground).
 * Eliminates repeating grid patterns across large open expanses while preserving crisp 2K pebbles/grit.
 */
export function sampleAntiTileGroundPbr(pbrSet, wp, scaleNear, scaleFar, blendMask, normalStrength = 0.70) {
  const uv1 = vec2(wp.x, wp.z).mul(float(scaleNear));
  // 37-degree rotated + offset second octave to break all periodic grid repetition
  const uv2 = rotateUV(vec2(wp.x, wp.z), float(0.7986), float(0.6018)).mul(float(scaleFar)).add(vec2(17.3, 41.9));

  const diff1 = texture(pbrSet.map, uv1).rgb;
  const diff2 = texture(pbrSet.map, uv2).rgb;
  const diff = mix(diff1, diff2, blendMask);

  const arm1 = texture(pbrSet.armMap, uv1).rgb;
  const arm2 = texture(pbrSet.armMap, uv2).rgb;
  const arm = mix(arm1, arm2, blendMask);

  const tn1 = texture(pbrSet.normalMap, uv1).xy.mul(2.0).sub(1.0);
  const tn2r = texture(pbrSet.normalMap, uv2).xy.mul(2.0).sub(1.0);
  // Un-rotate second octave normal XY back to world XZ
  const tn2 = rotateUV(tn2r, float(0.7986), float(-0.6018));
  const tn = mix(tn1, tn2, blendMask).mul(normalStrength);

  return {
    diff,
    ao: arm.r,
    rough: arm.g,
    normalDelta: vec3(tn.x, float(0.0), tn.y),
  };
}

/**
 * Sample a PBR texture set in world-space triplanar coordinates oriented for HORIZONTAL stratified karst cliffs.
 * Swaps U/V on vertical cliff faces (with a subtle 8° geological dip) so vertical quarry/fracture textures
 * read as authentic horizontal sedimentary limestone strata, and suppresses top-down Y projection on slopes
 * steeper than ~30° to eliminate vertical UV stretching completely.
 */
export function sampleCliffTriplanarPbr(pbrSet, wp, nW, scale, normalStrength = 0.95) {
  // Suppress Y projection on steep slopes (|nW.y| < 0.85) so cliffs never stretch top-down UVs
  const wyRaw = max(float(0.0), abs(nW.y).sub(0.55)).mul(2.22);
  const bx = pow(abs(nW.x), float(5.0));
  const by = pow(wyRaw, float(5.0));
  const bz = pow(abs(nW.z), float(5.0));
  const bSum = max(bx.add(by).add(bz), float(1e-5));
  const wx = bx.div(bSum);
  const wy = by.div(bSum);
  const wz = bz.div(bSum);

  const s = float(scale);
  // Swap (y, z) and (y, x) + subtle geological dip (0.14) so rock seams run horizontally across cliff faces
  const uvX = vec2(wp.y.add(wp.z.mul(0.14)), wp.z.mul(0.75)).mul(s);
  const uvY = vec2(wp.x, wp.z).mul(s);
  const uvZ = vec2(wp.y.sub(wp.x.mul(0.14)), wp.x.mul(0.75)).mul(s);

  const diff = texture(pbrSet.map, uvX).rgb.mul(wx)
    .add(texture(pbrSet.map, uvY).rgb.mul(wy))
    .add(texture(pbrSet.map, uvZ).rgb.mul(wz));

  const arm = texture(pbrSet.armMap, uvX).rgb.mul(wx)
    .add(texture(pbrSet.armMap, uvY).rgb.mul(wy))
    .add(texture(pbrSet.armMap, uvZ).rgb.mul(wz));

  const tnX = texture(pbrSet.normalMap, uvX).xyz.mul(2.0).sub(1.0);
  const tnY = texture(pbrSet.normalMap, uvY).xyz.mul(2.0).sub(1.0);
  const tnZ = texture(pbrSet.normalMap, uvZ).xyz.mul(2.0).sub(1.0);

  // Map swapped tangent normals cleanly back to world axes (u=y, v=z on X; u=y, v=x on Z)
  const rawDelta = vec3(
    tnY.x.mul(wy).add(tnZ.y.mul(wz)),
    tnX.x.mul(wx).add(tnZ.x.mul(wz)),
    tnX.y.mul(wx).add(tnY.y.mul(wy))
  ).mul(normalStrength);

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
