// Cached 4K Hero + 2K CC0 Poly Haven photographic PBR texture loader & WebGPU/TSL triplanar helpers.
// All assets live in gitignored `/external_assets/pbr/` (fetched via `pipeline/fetch_pbr_assets.py`).
// Initializes every texture with a valid 4x4 canvas placeholder so Three.js r186 WebGPU never sees
// a null image on frame 0, then swaps in the 4K/2K photographic ImageBitmap/Image on load.
import {at as addressOf} from '../core/address.js';
import * as THREE from 'three/webgpu';
import {
  texture, uv, vec2, vec3, float, pow, abs, max, min, dot, normalize, mix, clamp,
  floor, fract, sin, cos, sqrt, select, smoothstep, dFdx, dFdy, positionWorld, cameraPosition,
} from 'three/tsl';
import { SKY_UNIFORMS } from '../core/webgpu_sky.js';
import { webSurfaces } from '../data/web-surfaces.js';

export const PBR_BASE = '/external_assets/pbr';
const WEB_BASE = '/external_assets/pbr-web';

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
  'beige_wall_001',
  'plastered_wall_02',
  'sandstone_blocks_04',
  'terracotta_floor_tiles',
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
    hdr: addressOf(`${PBR_BASE}/sky/sky_2k.hdr`),
    jpg: addressOf(`${PBR_BASE}/sky/sky_4k.jpg`),
  },
  golden: {
    id: 'citrus_orchard_puresky',
    hdr: addressOf(`${PBR_BASE}/sky/citrus_sky_2k.hdr`),
    jpg: addressOf(`${PBR_BASE}/sky/citrus_sky_4k.jpg`),
  },
};

const _baseCache = new Map();
const _repeatCache = new Map();
const _clonesByBase = new Map();
let useNodeGraphs = true;
let graphInputs;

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

// Prioritise visible colour and normal detail. Packed occlusion, roughness
// and metalness vary more gradually, and can use a smaller mip chain.
const ultra = new URLSearchParams(globalThis.location?.search).get('quality') === 'ultra';
export function mapSize(w,h,kind,full=ultra) {
  const cap=kind==='arm'?1024:2048;
  const factor=full?1:Math.min(1,cap/Math.max(w,h));
  return [Math.max(1,Math.round(w*factor)),Math.max(1,Math.round(h*factor))];
}

async function mapSource(img,kind) {
  const [resizeWidth,resizeHeight]=mapSize(img.width,img.height,kind);
  if((resizeWidth===img.width&&resizeHeight===img.height)||typeof createImageBitmap!=='function')return img;
  try {
    // Apply orientation exactly once, including for WebGL fallback.
    return await createImageBitmap(img,{
      resizeWidth,resizeHeight,resizeQuality:'high',imageOrientation:'flipY',
      colorSpaceConversion:kind==='diff'?'default':'none',
    });
  } catch {
    return img;
  }
}

// A single 4K JPEG can require 64 MiB of decoded pixels before resizing.
// Share four slots across preloading and on-demand material creation. The
// placeholder and repeat variants are available immediately, even in line.
const mapQueue = [];
const maxActiveMaps = 4;
let activeMaps = 0;

// Two hundred files come down at once on a first visit, and now and then a
// connection breaks off half way. Ask again before giving up; a file that is
// not there is not asked for twice.
export async function fetchPicture(url, get = fetch, pause = 700) {
  for (let turn = 1; ; turn++) {
    let missing = false;
    try {
      const res = await get(url, turn > 1 ? { cache: 'reload' } : undefined);
      if (res.ok) return await res.blob();
      missing = res.status < 500 && res.status !== 429 && res.status !== 408;
      throw new Error('HTTP ' + res.status);
    } catch (error) {
      if (missing || turn === 4) throw error;
      await new Promise(resolve => setTimeout(resolve, pause * 2 ** (turn - 1)));
    }
  }
}

/** Waits for `ask()`. If nothing has come after `limit` ms it asks once more, and the first answer counts.
 * While `moving()` says that other files are coming, the line is only slow, and asking twice would make it slower. */
export function patient(ask, limit = 12000, moving = () => false) {
  return new Promise((resolve, reject) => {
    let open = 0, timer;
    const go = again => {
      open++;
      ask(again).then(v => { clearTimeout(timer); resolve(v); }, e => { if (!--open) { clearTimeout(timer); reject(e); } });
    };
    go(false);
    let turns = 0;
    const look = () => { if (moving() && ++turns < 8) timer = setTimeout(look, limit); else go(true); };
    timer = setTimeout(look, limit);
  });
}
// A request can also hang without an end. Then the city goes on with the
// stand-in, and the picture takes its place whenever it comes.
const PATIENCE = 12000;
let came = 0;
const moving = () => performance.now() - Math.max(came, globalThis.__CAME ?? 0) < PATIENCE;

async function decodeMap(url, kind, late) {
  if (activeMaps < maxActiveMaps) activeMaps++;
  else await new Promise(resolve => mapQueue.push(resolve));
  let holds = true;
  const leave = () => {
    if (!holds) return;
    holds = false;
    // Hand the reserved slot directly to the oldest waiter on either
    // success or failure, including image construction and resize errors.
    const next = mapQueue.shift();
    if (next) next();
    else activeMaps--;
  };
  const enough = setTimeout(() => { leave(); late?.(); }, 2 * PATIENCE);
  try {
    // Copies already at the sampled size. A blob decodes off the main thread
    // and the upload copies it. An image element was decoded a second time by
    // its first upload, up to a quarter of a second each.
    if (url.includes(WEB_BASE) && typeof createImageBitmap === 'function') {
      const plain = (file, options) => fetch(file, { ...options, cache: 'no-store' });
      const source = await patient(async again => createImageBitmap(await fetchPicture(url, again ? plain : undefined),
        { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), PATIENCE, moving);
      came = performance.now();
      return { source, flipY: false };
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = url;
    });
    img.onload = img.onerror = null;
    const source = await mapSource(img, kind);
    // A load event can precede decoding. For unscaled images wait here
    // instead of making the first render decode a whole district at once.
    if (source === img) await img.decode?.();
    return { source, flipY: source === img };
  } finally {
    clearTimeout(enough);
    leave();
  }
}

// Copies at the sampled size, made by pipeline/web_surfaces.py. Ultra keeps
// the originals, and so does a checkout where the copies are not built.
export function mapUrls(name, file, full = ultra) {
  const original = addressOf(`${PBR_BASE}/${name}/${file}.jpg`);
  if (full || !webSurfaces.has(name)) return [original];
  return [addressOf(`${WEB_BASE}/${name}/${file}.${file === 'diff' ? 'webp' : 'jpg'}`), original];
}

function loadTexTracked([url, original], kind, isColor) {
  const tex = new THREE.Texture(getPlaceholder(kind));
  configureTexture(tex, isColor, 1, 1);

  let goOn;
  const waited = new Promise(resolve => { goOn = () => { console.warn(`[pbr_textures] Still waiting for ${url}`); resolve(tex); }; });
  const first = decodeMap(url, kind, goOn);
  const come = (original ? first.catch(() => decodeMap(original, kind, goOn)) : first).then(({source, flipY}) => {
    // The stand-in may be with the graphics card already, and storage there keeps its size.
    for (const t of [tex, ...(_clonesByBase.get(tex) ?? [])]) {
      t.dispose();
      t.flipY = flipY;
      t.image = source;
      t.needsUpdate = true;
    }
    return tex;
  }, err => {
    console.warn(`[pbr_textures] Failed to load ${original ?? url}:`, err?.message || err);
    return tex;
  });
  const done = Promise.race([come, waited]);

  return { tex, done };
}

// These GLSL finishes use the photographed colour and packed surface map.
// The cliff has its own relief, while fitting the roof and road uses the
// built geometry. The replaced TSL graphs still bind all three inputs.
const deferredNormals = new Set(['marble_cliff_01', 'clay_roof_tiles_03', 'cobblestone_floor_03']);

function getBaseSet(name, deferNormal = false) {
  if (_baseCache.has(name)) return _baseCache.get(name);
  const diff = loadTexTracked(mapUrls(name, 'diff'), 'diff', true);
  let nor, ready;
  const normal = () => nor ??= loadTexTracked(mapUrls(name, 'nor_gl'), 'nor', false);
  if (!deferNormal) normal();
  const arm = loadTexTracked(mapUrls(name, 'arm'), 'arm', false);

  // Reading a normal, making a repeat variant or requesting full readiness
  // promotes the same cached set. Only the city preload can wait for less.
  const set = {
    name,
    map: diff.tex,
    get normalMap() { return normal().tex; },
    roughnessMap: arm.tex,
    armMap: arm.tex,
    get ready() { return ready ??= Promise.all([diff.done, normal().done, arm.done]).then(() => set); },
  };
  const preload = deferNormal ? Promise.all([diff.done, arm.done]).then(() => set) : set.ready;
  const entry = { set, preload };
  _baseCache.set(name, entry);
  return entry;
}

function cloneWithRepeat(baseTex, isColor, rx, ry) {
  // UV repeat lives on the texture, while decoded pixels and the WebGL
  // allocation are shared across repeat transforms of a single plate.
  const cloned = baseTex.clone();
  configureTexture(cloned, isColor, rx, ry);
  cloned.flipY = baseTex.flipY;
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
  const base = getBaseSet(name).set;
  if (Math.abs(rx - 1) < 1e-4 && Math.abs(ry - 1) < 1e-4) {
    return base;
  }
  const key = `${name}:${rx.toFixed(3)}x${ry.toFixed(3)}`;
  if (_repeatCache.has(key)) return _repeatCache.get(key);

  const arm = cloneWithRepeat(base.armMap, false, rx, ry);
  const set = {
    name,
    map: cloneWithRepeat(base.map, true, rx, ry),
    normalMap: cloneWithRepeat(base.normalMap, false, rx, ry),
    roughnessMap: arm,
    armMap: arm,
    ready: base.ready.then(() => set),
  };
  _repeatCache.set(key, set);
  return set;
}

/** Preload all core 2K Poly Haven PBR texture sets and return a Promise resolving when loaded. */
export function loadAllPbrSets(names = PBR_ASSET_NAMES) {
  return Promise.all(names.map(name => getBaseSet(name).set.ready));
}

// WebGL replaces the TSL graphs before they reach the renderer. Keep the
// texture inputs valid for graph construction without decoding their JPEGs.
// MeshStandardMaterial maps and all sampled GLSL inputs use getPbrSet directly.
export function getNodePbrSet(name) {
  if (useNodeGraphs || (_baseCache.has(name) && !deferredNormals.has(name))) return getPbrSet(name);
  if (!graphInputs) {
    const map = new THREE.Texture(getPlaceholder('diff'));
    const normalMap = new THREE.Texture(getPlaceholder('nor'));
    const armMap = new THREE.Texture(getPlaceholder('arm'));
    graphInputs = {map,normalMap,armMap,roughnessMap:armMap};
  }
  return {...graphInputs,name};
}

export function preloadCitySurfaces(webgpu, glNames = PBR_ASSET_NAMES) {
  useNodeGraphs = webgpu;
  if (webgpu) return loadAllPbrSets();
  return Promise.all(glNames.map(name => getBaseSet(name, deferredNormals.has(name)).preload));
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
 * Smooth physical height-based blend weight (returns layer B weight in [0, 1]).
 * Raised pebbles, cobble crowns & gravel grit cleanly poke through surrounding dust/mud
 * instead of blurring via flat linear cross-fades!
 */
export function heightBlendWeight(hA, hB, maskB, depth = 0.14) {
  const m = clamp(maskB, 0.0, 1.0);
  const aH = hA.add(float(1.0).sub(m));
  const bH = hB.add(m);
  const ma = max(aH, bH).sub(float(depth));
  const wA = max(aH.sub(ma), float(0.0));
  const wB = max(bH.sub(ma), float(0.0));
  return wB.div(max(wA.add(wB), float(1e-4)));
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
  const axisAligned = opts.axisAligned ?? false;
  const normalStrength = opts.normalStrength ?? 1.0;
  const sharpness = opts.sharpness ?? 6.0;
  const patchScale = opts.patchScale ?? 1.0;
  const dualScale = opts.dualScale ?? false;
  const macroBlend = opts.macroBlend ?? 0.0;
  const subRect = opts.subRect ?? null;
  // Automatic near-field 5-step Parallax Occlusion Mapping (<= 25m) on horizontal cobblestone sets (`01` street!)
  const isCobbleSet = typeof pbrSet?.name === 'string' && pbrSet.name.startsWith('cobblestone_floor');
  const pomHeight = opts.pomHeight ?? (isCobbleSet ? 0.036 : 0.0);

  // Near-camera horizontal view tangent for POM (fades cleanly to 0 by 25m -> zero far aliasing, minimal GPU cost!)
  let pomShiftBase = null;
  let sunShiftBase = null;
  let pomFade = null;
  if (pomHeight > 0.0005) {
    const toCam = cameraPosition.sub(positionWorld);
    const camDist = toCam.length();
    pomFade = float(1.0).sub(smoothstep(float(11.0), float(25.0), camDist));
    const vDir = toCam.div(max(camDist, float(1e-4)));
    const denom = max(abs(vDir.y), float(0.36));
    pomShiftBase = vec2(vDir.x, vDir.z).div(denom).mul(float(pomHeight)).mul(pomFade);
    const sDir = SKY_UNIFORMS.sunDir;
    sunShiftBase = vec2(sDir.x, sDir.z).div(max(abs(sDir.y), float(0.38))).mul(float(pomHeight * 0.55)).mul(pomFade);
  }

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
  const bw1Raw = pw1.div(pSum);
  const bw2Raw = pw2.div(pSum);
  const bw3Raw = pw3.div(pSum);

  const sampleTap = (vert, pomSteps) => {
    const off = hash22Vec(vert).mul(11.73).add(vec2(3.17, 7.41));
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
    } else if (axisAligned) {
      // Axis-aligned anti-tiling for coursed ashlar, brick & retaining walls: horizontal courses stay 100% level,
      // while per-hex random horizontal mirror flip + non-harmonic UV offset eliminate ALL pattern repeats!
      const flipX = select(hash21Vec(vert.add(vec2(19.7, 43.1))).greaterThan(0.5), float(-1.0), float(1.0));
      tapUv = vec2(uvBase.x.mul(flipX), uvBase.y).add(off);
      cA = flipX;
      sA = null;
    } else {
      // Apply deterministic 90°/180°/270° flips + non-harmonic offsets to kill street cobble tiling repeat!
      const qRot = floor(hash21Vec(vert.add(vec2(19.7, 43.1))).mul(4.0)).mul(1.5707963);
      cA = cos(qRot);
      sA = sin(qRot);
      tapUv = rotateUV(uvBase, cA, sA).add(off);
    }

    // Near-field Parallax Occlusion Mapping (<= 25m) in each rotated patch's exact tangent frame!
    let selfShadow = float(1.0);
    if (pomShiftBase !== null && pomSteps > 0) {
      const pShift = sA !== null ? rotateUV(pomShiftBase, cA, sA) : (cA !== null ? vec2(pomShiftBase.x.mul(cA), pomShiftBase.y) : pomShiftBase);
      // 4-step iterative height-ray refinement using armMap.r (1.0 = raised stone crown, 0.0 = recessed mortar joint)
      const h0 = float(1.0).sub(texture(pbrSet.armMap, tapUv).r);
      let uvP = tapUv.sub(pShift.mul(h0.mul(0.32)));
      const h1 = float(1.0).sub(texture(pbrSet.armMap, uvP).r);
      uvP = tapUv.sub(pShift.mul(h0.mul(0.35).add(h1.mul(0.65)).mul(0.66)));
      let hFinal = h1;
      if (pomSteps >= 4) {
        const h2 = float(1.0).sub(texture(pbrSet.armMap, uvP).r);
        uvP = tapUv.sub(pShift.mul(h0.mul(0.18).add(h1.mul(0.32)).add(h2.mul(0.50)).mul(0.92)));
        const h3 = float(1.0).sub(texture(pbrSet.armMap, uvP).r);
        uvP = tapUv.sub(pShift.mul(h1.mul(0.20).add(h2.mul(0.35)).add(h3.mul(0.45))));
        hFinal = h3;
      }
      tapUv = uvP;
      // 1-tap directional POM crevice micro-shadowing (raised cobble rims cast crisp shadows into mortar joints!)
      if (sunShiftBase !== null && pomSteps >= 4) {
        const sShift = sA !== null ? rotateUV(sunShiftBase, cA, sA) : (cA !== null ? vec2(sunShiftBase.x.mul(cA), sunShiftBase.y) : sunShiftBase);
        const hSun = float(1.0).sub(texture(pbrSet.armMap, tapUv.add(sShift)).r);
        const occ = smoothstep(float(0.04), float(0.32), hFinal.sub(hSun)).mul(pomFade);
        selfShadow = float(1.0).sub(occ.mul(0.38));
      }
    }

    let sampleUv = tapUv;
    if (subRect) {
      // C0-continuous mirror-repeat fold into a clean unjointed stone interior `[u0, v0, uW, vH]`
      // (eliminates baked-in diagonal grout seams from tiled PBR photos with ZERO mipmap seam spikes!)
      const fx = abs(fract(tapUv.x.mul(0.5)).mul(2.0).sub(1.0));
      const fy = abs(fract(tapUv.y.mul(0.5)).mul(2.0).sub(1.0));
      sampleUv = vec2(float(subRect[0]).add(fx.mul(subRect[2])), float(subRect[1]).add(fy.mul(subRect[3])));
    }

    const diff = texture(pbrSet.map, sampleUv).rgb.mul(selfShadow);
    const arm = texture(pbrSet.armMap, sampleUv).rgb;
    const tnRaw = texture(pbrSet.normalMap, sampleUv).xy.mul(2.0).sub(1.0);
    // Un-rotate (or un-flip) tangent normal XY back to base UV space
    const tn = sA !== null ? rotateUV(tnRaw, cA, sA.negate()) : (cA !== null ? vec2(tnRaw.x.mul(cA), tnRaw.y) : tnRaw);
    return { diff, arm, tn };
  };

  // Full 4-step POM + micro-shadow on primary cobble tap, lean 2-step POM on secondary overlap taps (keeps GPU <= +4ms!)
  const t1 = sampleTap(v1, pomHeight > 0.0005 ? 4 : 0);
  const t2 = sampleTap(v2, pomHeight > 0.0005 ? 2 : 0);
  const t3 = sampleTap(v3, pomHeight > 0.0005 ? 2 : 0);

  // Height-based stochastic patch blending for 3D street cobbles; smooth pure barycentric blend for flat dressed subRect stone!
  let bw1, bw2, bw3;
  if (subRect) {
    bw1 = bw1Raw;
    bw2 = bw2Raw;
    bw3 = bw3Raw;
  } else {
    const hb1 = bw1Raw.add(t1.arm.r.mul(0.38));
    const hb2 = bw2Raw.add(t2.arm.r.mul(0.38));
    const hb3 = bw3Raw.add(t3.arm.r.mul(0.38));
    const hbMax = max(hb1, max(hb2, hb3)).sub(float(0.22));
    const hw1 = max(hb1.sub(hbMax), float(0.0));
    const hw2 = max(hb2.sub(hbMax), float(0.0));
    const hw3 = max(hb3.sub(hbMax), float(0.0));
    const hwSum = max(hw1.add(hw2).add(hw3), float(1e-5));
    bw1 = hw1.div(hwSum);
    bw2 = hw2.div(hwSum);
    bw3 = hw3.div(hwSum);
  }

  // Variance-preserving gain factor: restores local micro-contrast in 3-tap blend zones
  const varNorm = sqrt(max(bw1.mul(bw1).add(bw2.mul(bw2)).add(bw3.mul(bw3)), float(0.45)));
  const contrastGain = min(float(1.0).div(varNorm), float(1.38));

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
  let tn = t1.tn.mul(bw1).add(t2.tn.mul(bw2)).add(t3.tn.mul(bw3)).mul(contrastGain).mul(float(normalStrength));
  let aoOut = rawArm.r;

  // R40 `[01]` Eye-level cobble crevice AO, packed dark mortar grit, micro-normal grain & twin cart-wheel rut darkening!
  if (isCobbleSet && pomFade !== null) {
    // 2nd high-frequency stone/grit micro-normal & crevice AO read (`2.6x` scale, 0 extra bindings!)
    const microUv = rotateUV(uvBase, float(0.848), float(0.530)).mul(2.65).add(vec2(5.1, 9.7));
    const microTnRaw = texture(pbrSet.normalMap, microUv).xy.mul(2.0).sub(1.0);
    const microTn = rotateUV(microTnRaw, float(0.848), float(-0.530));
    const microAo = texture(pbrSet.armMap, microUv).r;
    const cobCrevice = float(1.0).sub(smoothstep(float(0.18), float(0.58), rawArm.r));
    // Packed warm gritty mortar seams between cobbles (warm dusty mortar -> NEVER crushes into #111 black puddles in S05!)
    const gritGrain = mix(float(0.84), float(1.10), microAo);
    diff = mix(diff, diff.mul(vec3(0.76, 0.72, 0.65)).mul(gritGrain), cobCrevice.mul(0.36).mul(pomFade.mul(0.55).add(0.45)));
    // Road ribbons supply their own metre-based wear. Keep the old UV
    // pattern only on callers without a measured road section.
    if (opts.wheelMarks !== false) {
      const roadU = uv().x;
      const rutWobbleW = sin(positionWorld.z.mul(0.28).add(positionWorld.x.mul(0.19))).mul(0.018);
      const rutLaneA = abs(roadU.sub(float(0.29).add(rutWobbleW)));
      const rutLaneB = abs(roadU.sub(float(0.71).add(rutWobbleW)));
      const validRoadU = roadU.greaterThan(0.02).and(roadU.lessThan(0.98)).select(float(1.0), float(0.0));
      const rutBand = max(
        float(1.0).sub(smoothstep(float(0.015), float(0.095), rutLaneA)),
        float(1.0).sub(smoothstep(float(0.015), float(0.095), rutLaneB))
      ).mul(validRoadU);
      diff = mix(diff, diff.mul(vec3(0.80, 0.77, 0.72)), rutBand.mul(0.34));
    }
    tn = tn.add(microTn.mul(0.50).mul(pomFade));
    aoOut = clamp(aoOut.mul(float(1.0).sub(cobCrevice.mul(0.20))).mul(mix(float(1.0), microAo, pomFade.mul(0.24))), 0.38, 1.0);
  }

  return {
    diff,
    ao: aoOut,
    rough: rawArm.g,
    normalXY: tn,
    normalDelta: vec3(tn.x, float(0.0), tn.y),
  };
}

/**
 * Ultra-fast single dominant-axis planar world-space PBR sampler (ONLY 3 texture fetches vs 9–12 in triplanar!).
 * Ideal for all non-cliff architectural surfaces (plaster walls, frescoes, floors, dressed ashlar/marble, timber, metal).
 * Cuts fragment texture bandwidth by 70–75% on Metal-3 WebGPU while keeping crisp world-space scale & normals!
 */
export function sampleDominantPlanarPbr(pbrSet, wp, nW, scale, normalStrength = 0.65) {
  const s = float(scale);
  const ax = abs(nW.x);
  const ay = abs(nW.y);
  const az = abs(nW.z);
  const isTop = ay.greaterThan(max(ax, az));
  const isX = ax.greaterThan(az);

  const uvPlanar = select(
    isTop,
    vec2(wp.x, wp.z),
    select(isX, vec2(wp.z, wp.y), vec2(wp.x, wp.y))
  ).mul(s);

  const diff = texture(pbrSet.map, uvPlanar).rgb;
  const arm = texture(pbrSet.armMap, uvPlanar).rgb;
  const tn = texture(pbrSet.normalMap, uvPlanar).xy.mul(2.0).sub(1.0);

  const rawDelta = select(
    isTop,
    vec3(tn.x, float(0.0), tn.y),
    select(isX, vec3(float(0.0), tn.y, tn.x), vec3(tn.x, tn.y, float(0.0)))
  ).mul(float(normalStrength));
  const tanDelta = rawDelta.sub(nW.mul(dot(rawDelta, nW)));

  return {
    diff,
    ao: arm.r,
    rough: arm.g,
    normalDelta: tanDelta,
  };
}

/**
 * Lightweight 1-binding 3-tap Hex-Grid Stochastic Color/Scalar Sampler (binds ONLY `tex`, ZERO extra slots!).
 * Ideal for multi-biome terrain detail textures (`flower_scattered_dirt`, `gravel_floor`) staying <= 8 slots.
 */
export function sampleStochasticColor(tex, uvBase, opts = {}) {
  const patchScale = opts.patchScale ?? 0.98;
  const sharpness = opts.sharpness ?? 5.5;
  const uvLat = uvBase.mul(float(patchScale));
  const s = vec2(uvLat.x.add(uvLat.y.mul(0.57735027)), uvLat.y.mul(1.15470054));
  const i = floor(s);
  const f = fract(s);
  const cond = f.x.greaterThan(f.y);
  const v1 = i;
  const v2 = select(cond, i.add(vec2(1.0, 0.0)), i.add(vec2(0.0, 1.0)));
  const v3 = i.add(vec2(1.0, 1.0));
  const w1 = select(cond, float(1.0).sub(f.x), float(1.0).sub(f.y));
  const w2 = abs(f.x.sub(f.y));
  const w3 = min(f.x, f.y);
  const sh = float(sharpness);
  const pw1 = pow(max(w1, float(1e-5)), sh);
  const pw2 = pow(max(w2, float(1e-5)), sh);
  const pw3 = pow(max(w3, float(1e-5)), sh);
  const pSum = max(pw1.add(pw2).add(pw3), float(1e-6));
  const bw1 = pw1.div(pSum);
  const bw2 = pw2.div(pSum);
  const bw3 = pw3.div(pSum);
  const tap = (vert) => {
    const off = hash22Vec(vert).mul(11.73).add(vec2(3.17, 7.41));
    const ang = hash21Vec(vert.add(vec2(19.7, 43.1))).mul(6.2831853);
    const tapUv = rotateUV(uvBase, cos(ang), sin(ang)).add(off);
    return texture(tex, tapUv).rgb;
  };
  const d1 = tap(v1);
  const d2 = tap(v2);
  const d3 = tap(v3);
  const raw = d1.mul(bw1).add(d2.mul(bw2)).add(d3.mul(bw3));
  const avg = d1.add(d2).add(d3).mul(0.333333);
  const varNorm = sqrt(max(bw1.mul(bw1).add(bw2.mul(bw2)).add(bw3.mul(bw3)), float(0.45)));
  const gain = min(float(1.0).div(varNorm), float(1.36));
  return max(avg.add(raw.sub(avg).mul(gain)), vec3(0.002));
}

/**
 * GPU Hex-Grid Stochastic Dominant-Axis Planar World-Space PBR Sampler (ONLY 9 texture fetches total!).
 * Completely eliminates periodic grid tiling on buildings, plaster facades, rubble socles, retaining walls,
 * fortification curtains, towers, stairs & temple ashlar while preserving world-space scale (ZERO box stretching!).
 *   - `rotate: true` (plaster, rubble, stucco, earth, cliffs): full 360° per-hex random rotation + offset
 *   - `rotate: false` (ashlar, marble, brick, timber): axis-aligned per-hex horizontal mirror flip + offset
 *     so horizontal courses stay 100% level while ZERO motif repeats across 100m+ walls!
 */
export function sampleAntiTilePlanarPbr(pbrSet, wp, nW, scale, normalStrength = 0.65, opts = {}) {
  const s = float(scale);
  const ax = abs(nW.x);
  const ay = abs(nW.y);
  const az = abs(nW.z);
  const isTop = ay.greaterThan(max(ax, az));
  const isX = ax.greaterThan(az);

  // Opt-in metric aspect-ratio compensation ONLY for flat diagonal residential box walls (`opts.flatCompensate === true`);
  // disabled by default so curved cylinders/drums (Tholos S12!) stay 100% free of `wp * d(hComp)` vertical barcode stripes!
  let uvPlanar;
  if (opts.flatCompensate) {
    const horizLen = max(sqrt(ax.mul(ax).add(az.mul(az))), float(0.25));
    const domH = max(max(ax, az), float(0.50));
    const hComp = min(horizLen.div(domH), float(1.42));
    const vComp = min(float(1.0).div(horizLen), float(1.38));
    uvPlanar = select(
      isTop,
      vec2(wp.x, wp.z),
      select(isX, vec2(wp.z.mul(hComp), wp.y.mul(vComp)), vec2(wp.x.mul(hComp), wp.y.mul(vComp)))
    ).mul(s);
  } else {
    uvPlanar = select(
      isTop,
      vec2(wp.x, wp.z),
      select(isX, vec2(wp.z, wp.y), vec2(wp.x, wp.y))
    ).mul(s);
  }

  const rotate = opts.rotate ?? false;
  const st = sampleStochasticPbr(pbrSet, uvPlanar, {
    rotate,
    axisAligned: !rotate,
    normalStrength,
    sharpness: opts.sharpness ?? 5.5,
    patchScale: opts.patchScale ?? 0.95,
    dualScale: false,
    pomHeight: 0.0,
    subRect: opts.subRect ?? null,
  });

  const tn = st.normalXY;
  const rawDelta = select(
    isTop,
    vec3(tn.x, float(0.0), tn.y),
    select(isX, vec3(float(0.0), tn.y, tn.x), vec3(tn.x, tn.y, float(0.0)))
  );
  const tanDelta = rawDelta.sub(nW.mul(dot(rawDelta, nW)));

  return {
    diff: st.diff,
    ao: st.ao,
    rough: st.rough,
    normalDelta: tanDelta,
  };
}

/**
 * Fast 2-plane dominant-axis world-space triplanar PBR sampler (6 texture fetches vs 9 — 33% faster across all 5,358 houses!).
 * Blends the top 2 dominant projection planes smoothly (zero UV stretching on any angle while skipping the negligible 3rd axis!).
 */
export function sampleTriplanarPbr(pbrSet, wp, nW, scale, normalStrength = 0.65) {
  const s = float(scale);
  const ax = abs(nW.x);
  const ay = abs(nW.y);
  const az = abs(nW.z);

  const uvX = vec2(wp.z, wp.y).mul(s);
  const uvY = vec2(wp.x, wp.z).mul(s);
  const uvZ = vec2(wp.x, wp.y).mul(s);

  // Pick the 2 largest normal axes (3rd axis weight under pow(|n|, 4) is < 2% on architectural & terrain surfaces!)
  const xMin = ax.lessThanEqual(ay).and(ax.lessThanEqual(az));
  const yMin = ay.lessThan(ax).and(ay.lessThanEqual(az));

  const uv1 = select(xMin, uvY, uvX);
  const uv2 = select(xMin, uvZ, select(yMin, uvZ, uvY));

  const a1 = select(xMin, ay, ax);
  const a2 = select(xMin, az, select(yMin, az, ay));
  const p1 = pow(a1, float(4.0));
  const p2 = pow(a2, float(4.0));
  const pSum = max(p1.add(p2), float(1e-5));
  const w2 = p2.div(pSum);

  const d1 = texture(pbrSet.map, uv1).rgb;
  const d2 = texture(pbrSet.map, uv2).rgb;
  const diff = mix(d1, d2, w2);

  const arm1 = texture(pbrSet.armMap, uv1).rgb;
  const arm2 = texture(pbrSet.armMap, uv2).rgb;
  const arm = mix(arm1, arm2, w2);

  const tn1 = texture(pbrSet.normalMap, uv1).xy.mul(2.0).sub(1.0);
  const tn2 = texture(pbrSet.normalMap, uv2).xy.mul(2.0).sub(1.0);

  // Tangent-plane world-space normal perturbation from the 2 active projection planes
  const delta1 = select(
    xMin,
    vec3(tn1.x, float(0.0), tn1.y),
    vec3(float(0.0), tn1.y, tn1.x)
  );
  const delta2 = select(
    xMin,
    vec3(tn2.x, tn2.y, float(0.0)),
    select(yMin, vec3(tn2.x, tn2.y, float(0.0)), vec3(tn2.x, float(0.0), tn2.y))
  );
  const rawDelta = mix(delta1, delta2, w2).mul(normalStrength);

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
    sharpness: 5.5,
    patchScale: 1.05,
    dualScale: false,
    pomHeight: 0.0,
  });

  const far = sampleStochasticPbr(pbrSet, uvFar, {
    rotate: true,
    normalStrength: normalStrength * 0.72,
    sharpness: 5.0,
    patchScale: 0.95,
    dualScale: false,
    pomHeight: 0.0,
  });

  return {
    diff: mix(near.diff, far.diff, blendMask),
    ao: mix(near.ao, far.ao, blendMask),
    rough: mix(near.rough, far.rough, blendMask),
    normalDelta: mix(near.normalDelta, far.normalDelta, blendMask),
  };
}

/**
 * True Hex-Grid Stochastic World-Space Planar/Triplanar PBR sampler (9 fetches — faster & 100% tile-free!).
 * Pass `rotateRad = 0` for coursed ashlar/marble textures (`marble_01`, `old_stone_wall_02`) so courses stay
 * strictly horizontal while per-hex offset + mirror flip eliminate ALL macro repetition.
 */
export function sampleStochasticTriplanarPbr(pbrSet, wp, nW, scale, normalStrength = 0.65, rotateRad = 0.14) {
  const useRot = Math.abs(rotateRad) > 1e-4;
  return sampleAntiTilePlanarPbr(pbrSet, wp, nW, scale, normalStrength, {
    rotate: useRot ? true : false,
    patchScale: 0.95,
    sharpness: 5.5,
  });
}

/**
 * Lean 2-axis smooth triplanar cliff PBR sampler + 2-octave high-freq rock normal (`~4m` + `~0.55m`, 0 extra bindings!):
 * On ALL steep & mid-steep faces (`abs(nW.y) < 0.72`, i.e. > 44° from flat!), uses 100% horizontal side-wall
 * X/Z triplanar projection — killing ALL vertical texture smear on `07`/`08` Acropolis slopes!
 */
export function sampleCliffTriplanarPbr(pbrSet, wp, nW, scale, normalStrength = 0.82) {
  // Strictly zero top-down Y weight on ALL steep & mid-steep slopes (`abs(nW.y) < 0.72`) -> ZERO vertical smear!
  const wyRaw = smoothstep(float(0.72), float(0.92), abs(nW.y));
  const bx = pow(abs(nW.x), float(3.0));
  const bz = pow(abs(nW.z), float(3.0));
  const sideSum = max(bx.add(bz), float(1e-5));
  const wSideX = bx.div(sideSum);
  const wSideZ = bz.div(sideSum);

  const s = float(scale);
  // Subtle ±0.22m organic wobble breaks any tiling without distorting stone strata
  const wX = sin(wp.z.mul(0.08).add(wp.y.mul(0.11))).mul(0.22);
  const wZ = sin(wp.x.mul(0.08).add(wp.y.mul(0.11)).add(1.3)).mul(0.22);

  const uvX = vec2(wp.z.add(wX), wp.y.add(wp.z.mul(0.03)).add(wX.mul(0.5))).mul(s);
  const uvZ = vec2(wp.x.add(wZ), wp.y.sub(wp.x.mul(0.03)).add(wZ.mul(0.5))).mul(s);
  const uvY = vec2(wp.x.add(wZ.mul(0.5)), wp.z.add(wX.mul(0.5))).mul(s);

  // Pick the 2 dominant planes for smooth, unstretched triplanar blending:
  // - Steep & mid-steep slopes (`wyRaw < 0.5`): primary = dominant side (X or Z), secondary = other side (Z or X)!
  // - Flat horizontal shelves (`wyRaw >= 0.5`): primary = top Y, secondary = dominant side (X or Z)!
  const useXDom = abs(nW.x).greaterThan(abs(nW.z));
  const domSideUV = select(useXDom, uvX, uvZ);
  const altSideUV = select(useXDom, uvZ, uvX);
  const isShelf = wyRaw.greaterThan(0.5);

  const uv1 = select(isShelf, uvY, domSideUV);
  const uv2 = select(isShelf, domSideUV, altSideUV);
  const blend2 = select(isShelf, float(1.0).sub(wyRaw), select(useXDom, wSideZ, wSideX));

  const st1 = sampleStochasticPbr(pbrSet, uv1, {
    rotate: 0.42,
    normalStrength: 1.0,
    sharpness: 5.0,
    patchScale: 0.96,
    dualScale: false,
    pomHeight: 0.0,
  });
  const d1 = st1.diff;
  const a1 = vec3(st1.ao, st1.rough, float(0.0));
  const n1 = st1.normalXY;

  // Stochastic secondary axis tap too (ZERO raw non-stochastic repeating rock cells on diagonal slopes!)
  const st2 = sampleStochasticPbr(pbrSet, uv2.add(vec2(3.7, 7.1)), {
    rotate: 0.42,
    normalStrength: 1.0,
    sharpness: 5.0,
    patchScale: 0.96,
    dualScale: false,
    pomHeight: 0.0,
  });
  const d2 = st2.diff;
  const a2 = vec3(st2.ao, st2.rough, float(0.0));
  const n2 = st2.normalXY;

  const diff = mix(d1, max(d2, vec3(0.002)), blend2);
  const arm = mix(a1, a2, blend2);

  // Reconstruct true world-space tangent normal perturbations per projection axis (no raw repeating uvHi!)
  const n1Side = select(useXDom, vec3(float(0.0), n1.y, n1.x), vec3(n1.x, n1.y, float(0.0)));
  const n2Side = select(useXDom, vec3(n2.x, n2.y, float(0.0)), vec3(float(0.0), n2.y, n2.x));
  const delta1 = select(isShelf, vec3(n1.x, float(0.0), n1.y), n1Side);
  const delta2 = select(isShelf, select(useXDom, vec3(float(0.0), n2.y, n2.x), vec3(n2.x, n2.y, float(0.0))), n2Side);
  const rawDelta = mix(delta1, delta2, blend2).mul(float(normalStrength));

  const tanDelta = rawDelta.sub(nW.mul(dot(rawDelta, nW)));
  return {
    diff,
    ao: arm.r,
    rough: arm.g,
    normalDelta: tanDelta,
  };
}

/**
 * Near-camera 4-step Parallax Occlusion Mapping (POM) UV offset for horizontal stone paving, flagstones & earth.
 * Uses the existing `armMap.r` (cavity/height proxy) with zero extra texture bindings and fades cleanly
 * out beyond 25 m so eye-level cobbles, flagstones & rocky trails have genuine 3D relief!
 */
export function applyHorizontalPomUv(pbrSet, uvBase, wp, camPos, heightScale = 0.036) {
  const toCam = camPos.sub(wp);
  const dist = toCam.length();
  const pomFade = float(1.0).sub(smoothstep(float(11.0), float(25.0), dist));
  const vDir = toCam.div(max(dist, float(1e-4)));
  const denom = max(abs(vDir.y), float(0.34));
  const pShift = vec2(vDir.x, vDir.z).div(denom).mul(float(heightScale)).mul(pomFade);

  // 4-step iterative height refinement using ARM red channel (bright = raised crown, dark = recessed joint/hollow)
  const h0 = float(1.0).sub(texture(pbrSet.armMap, uvBase).r);
  const uv1 = uvBase.sub(pShift.mul(h0.mul(0.35)));
  const h1 = float(1.0).sub(texture(pbrSet.armMap, uv1).r);
  const uv2 = uvBase.sub(pShift.mul(h0.mul(0.30).add(h1.mul(0.70)).mul(0.68)));
  const h2 = float(1.0).sub(texture(pbrSet.armMap, uv2).r);
  const uv3 = uvBase.sub(pShift.mul(h1.mul(0.28).add(h2.mul(0.72)).mul(0.92)));
  const h3 = float(1.0).sub(texture(pbrSet.armMap, uv3).r);
  return uvBase.sub(pShift.mul(h1.mul(0.18).add(h2.mul(0.34)).add(h3.mul(0.48))));
}

/** Safely apply a combined world-space tangent normal delta (clamped so normals never invert). */
export function perturbWorldNormal(nW, deltaW, maxTilt = 0.78) {
  const gTan = deltaW.sub(nW.mul(dot(deltaW, nW)));
  const gLen = gTan.length();
  const scale = min(gLen, float(maxTilt)).div(max(gLen, float(1e-5)));
  return normalize(nW.add(gTan.mul(scale)));
}
