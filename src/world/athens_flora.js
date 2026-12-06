// Real Photogrammetry 3D Mediterranean Flora & Botanical Shaders for Golden Age Athens (Summer 406 BCE).
// Pure Three.js r186.1 WebGPU + TSL powered by 100% CC0 Poly Haven 3D Scanned Botanicals:
//   - Ancient Attic Olive Trees (Olea europaea)       : searsia_lucida (olive_tree_a.glb) + island_tree_01 (olive_tree_b.glb)
//   - Agora Oriental Plane Trees (Platanus orientalis): island_tree_02 (plane_tree_a.glb) + tree_small_02 (plane_tree_b.glb)
//   - Greek Umbrella Stone Pines (Pinus pinea)        : pine_tree_01 (stone_pine.glb)
//   - Tall Italian Cypresses (Cupressus sempervirens) : fir_tree_01 sculpted columnar flame (cypress.glb)
//   - 3D Shrubs, Ferns, Wildflowers & Grass           : shrub_01/02/03, fern_02, flower_gazania, grass_medium_02
//   - Delicate emerald Hedera helix wall ivy          : cascading retaining wall & bastion vines
//
// WebGPU TSL Botanical Foliage Shader on every loaded tree/shrub/fern/flower:
//   - Real photographic diffuse + alpha cutout (alphaTest 0.38-0.42, DoubleSide)
//   - Backlit Subsurface Leaf Translucency (pow(clamp(dot(-sunDir, viewDir), 0, 1), 3.0))
//   - Organic Vertex Wind Sway (time) proportional to vertex height above ground
//   - Per-instance color variation across all instanced species

import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  color, vec3, float, positionLocal, positionGeometry, positionWorld, normalViewGeometry, normalWorldGeometry,
  cameraPosition, texture, clamp, abs, dot, normalize, pow, sin, max, time, mix, smoothstep,
} from 'three/tsl';
import { heightAt, slopeAt, isWater } from './athens_heightfield.js';
import { SKY_UNIFORMS } from '../core/webgpu_sky.js';
import { MONUMENTS_406BCE } from '../data/monuments_406bce.js';
import {
  THEMISTOCLEAN_WALL_RING,
  ANCIENT_ROADS,
  ANCIENT_STREAMS,
  isInsideThemistocleanWall,
  isCivicOrWaterExcluded,
  distToPolylineWithTangent,
  queryNearestRoad,
  classifyDeme,
} from '../city/athens_master_plan.js';
import { RNG } from '../core/rng.js';
import { bearingToRotY } from '../geo/enu.js';

const TAU = Math.PI * 2;

// Shared async Poly Haven 3D botanical GLB loader & readiness promise (awaited in src/athens_main.js)
const _floraGltfLoader = new GLTFLoader();
const _floraTexLoader = new THREE.TextureLoader();
const _floraModelPromises = [];
export function waitForFloraModels() {
  return Promise.all(_floraModelPromises);
}

let _platanusBarkTex = null;
function getPlatanusBarkTextures() {
  if (_platanusBarkTex) return _platanusBarkTex;
  const load = (path, isColor = false) => {
    const t = _floraTexLoader.load(path);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2, 4);
    t.anisotropy = 4;
    if (isColor) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  _platanusBarkTex = {
    map: load('/external_assets/pbr/bark_platanus/diff.jpg', true),
    normalMap: load('/external_assets/pbr/bark_platanus/nor_gl.jpg', false),
    roughnessMap: load('/external_assets/pbr/bark_platanus/rough.jpg', false),
  };
  return _platanusBarkTex;
}

// ════════════════════════════════════════════════════════════════════════════
// 1. DETERMINISTIC NOISE & VECTOR HELPERS
// ════════════════════════════════════════════════════════════════════════════

const clampVal = (x, a, b) => (x < a ? a : x > b ? b : x);
const lerpVal = (a, b, t) => a + (b - a) * t;

function hash2(ix, iz, seed = 0) {
  let h = (Math.imul(ix | 0, 374761393) + Math.imul(iz | 0, 668265263) + Math.imul(seed | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function noise2(x, z, seed = 0) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz, seed);
  const b = hash2(ix + 1, iz, seed);
  const c = hash2(ix, iz + 1, seed);
  const d = hash2(ix + 1, iz + 1, seed);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbm2(x, z, oct = 3, seed = 11) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1.0;
  let norm = 0;
  for (let i = 0; i < oct; i++) {
    sum += amp * noise2(x * freq, z * freq, seed + i * 37);
    norm += amp;
    freq *= 2.05;
    amp *= 0.5;
  }
  return sum / norm;
}

// ════════════════════════════════════════════════════════════════════════════
// 2. WEBGPU TSL BOTANICAL FOLIAGE & BARK SHADERS (PHOTOGRAMMETRY GLBs)
// ════════════════════════════════════════════════════════════════════════════

/**
 * WebGPU TSL Photogrammetry Foliage Material (V5 Sunlit AC Odyssey Mediterranean Canopy):
 *   - Preserves real Poly Haven photographic diffuse + alpha-cutout textures
 *   - Sun-drenched Mediterranean canopy albedo lift + canopy-crown upward sun-wrap (smoothstep(-0.3, 0.85, wn.y))
 *   - Lifted warm-sage interior ambient fill with subtle volumetric depth AO (ZERO black-green ink blots!)
 *   - True Golden Sun-Through-Leaves Subsurface Translucency (pow(max(dot(viewDir, -sunDir), 0), 2.5))
 *   - Organic vertex wind sway proportional to vertex height above ground (y = 0 rooted)
 *   - Compatible with InstancedMesh per-instance colors (no colorNode override!)
 */
function createPhotogramFoliageMaterial(rawMat, {
  name,
  tint = 0xffffff,
  sunlitAlbedo = 0x9ab46a,
  shadowFill = 0x586b42,
  transTint = 0xe8f09c,
  roughness = 0.80,
  alphaTest = 0.44,
  trans = 0.48,
  crownLift = 0.36,
  ambientFill = 0.30,
  bounceAmt = 0.14,
  refHeight = 6.0,
  swayAmp = 0.14,
  swaySeed = 0.0,
  hasVertexColors = false,
  isTreeCanopy = true,
  isLod = false,
} = {}) {
  const map = rawMat?.map || null;
  if (map) {
    map.anisotropy = 8;
  }
  const mat = new THREE.MeshStandardNodeMaterial({
    color: tint,
    map,
    normalMap: rawMat?.normalMap || null,
    roughness,
    metalness: 0.0,
    alphaTest,
    vertexColors: hasVertexColors,
    side: THREE.DoubleSide,
  });
  mat.name = name || 'athens-photogram-foliage';

  // Organic Aegean wind sway proportional to height above ground (base at y = 0 stays anchored)
  if (swayAmp > 0.001) {
    const hWeight = clamp(max(float(0.0), positionLocal.y).div(float(Math.max(0.5, refHeight))), 0.0, 1.35);
    const phase = positionLocal.x.mul(0.55).add(positionLocal.z.mul(0.48)).add(float(swaySeed));
    const swayMain = sin(time.mul(1.25).add(phase)).mul(hWeight.mul(hWeight)).mul(float(swayAmp));
    const flutter = sin(time.mul(2.9).add(positionLocal.x.mul(2.0).sub(positionLocal.z.mul(1.8)))).mul(hWeight).mul(float(swayAmp * 0.25));
    mat.positionNode = positionLocal.add(
      vec3(swayMain.add(flutter), float(0.0), swayMain.mul(0.62).sub(flutter.mul(0.45))),
    );
  }

  // V5 R3 Ultra-Fast Sunlit Airy AC Odyssey Canopy Shader:
  //   - ZERO bumpMap, ZERO opacityNode alpha-erosion, ZERO mx_noise_float (restores +15-20 FPS & Early-Z!)
  //   - Full, lush, pointed Mediterranean cypress silhouettes (ZERO moth-eaten holes or floating confetti!)
  //   - Ultra-cheap 2-wave 3D trigonometric micro-leaf albedo & roughness speckle (~6 GPU instructions!)
  //   - Rich interior shadow AO (0.34..1.0) + warm golden-sage sunlit crown wrap + backlit translucency
  const wp = positionWorld;
  const wn = normalize(normalWorldGeometry);
  const viewDir = normalize(cameraPosition.sub(wp));
  const texRgb = map ? texture(map).rgb : color(tint);
  const hFrac = clamp(positionGeometry.y.div(float(Math.max(0.5, refHeight))), 0.0, 1.0);

  mat.normalNode = normalViewGeometry;

  // Deterministic 3D trigonometric micro-leaf bough & tip speckle (near-zero GPU cost!)
  const w1 = sin(wp.x.mul(5.7).add(wp.z.mul(4.9)).add(wp.y.mul(3.1)))
    .mul(sin(wp.z.mul(6.3).sub(wp.x.mul(4.1)).add(wp.y.mul(5.3))));
  const leafCluster = w1.mul(0.5).add(0.5);
  let leafFine = leafCluster;
  if (isTreeCanopy && !isLod) {
    const w2 = sin(wp.x.mul(14.3).sub(wp.y.mul(11.7)).add(wp.z.mul(13.1)))
      .mul(sin(wp.y.mul(15.1).add(wp.z.mul(12.3)).sub(wp.x.mul(10.7))));
    leafFine = clamp(w1.mul(0.32).add(w2.mul(0.28)).add(0.5), 0.0, 1.0);
    // Subtle micro-leaf roughness variation so individual leaf clusters catch warm sun glints (0 bumpMap!)
    mat.roughnessNode = clamp(float(roughness).add(float(0.5).sub(leafFine).mul(0.24)), 0.56, 0.94);
  }

  const crownUp = smoothstep(-0.30, 0.85, wn.y);
  const sunWrap = clamp(dot(wn, SKY_UNIFORMS.sunDir).mul(0.58).add(0.42), 0.0, 1.0);
  const crownSun = crownUp.mul(0.36).add(sunWrap.mul(0.64));

  // Rich interior shadow AO (0.34..1.0) vs multi-tone silver-sage & golden sunlit outer leaf tips (0 extra ALU!)
  const tipSparkle = smoothstep(0.42, 0.82, leafFine);
  const interiorAO = mix(float(0.34), float(1.0), hFrac.mul(0.48).add(crownUp.mul(0.52)))
    .mul(mix(float(0.54), float(1.14), leafCluster));

  const canopyCol = mix(color(shadowFill), color(sunlitAlbedo), crownSun.mul(0.62).add(tipSparkle.mul(0.38)));
  const baseFill = mix(texRgb, canopyCol, float(0.40))
    .mul(mix(vec3(interiorAO), SKY_UNIFORMS.sunColor.mul(mix(float(0.64), float(1.32), tipSparkle)), crownSun.mul(0.74)))
    .mul(mix(float(ambientFill), float(crownLift), crownSun));

  // View-dependent golden sun-through-leaves subsurface translucency + bright backlit golden-sage crown rim shimmer
  const backSun = pow(max(dot(viewDir, SKY_UNIFORMS.sunDir.negate()), float(0.0)), float(2.5));
  const fresnelRim = pow(clamp(float(1.0).sub(abs(dot(wn, viewDir))), 0.0, 1.0), float(2.0));
  const scatterTerm = backSun.mul(fresnelRim.mul(0.45).add(0.55)).mul(1.18)
    .add(fresnelRim.mul(sunWrap).mul(0.58))
    .mul(mix(float(0.62), float(1.38), leafFine));
  const translucency = mix(texRgb, color(transTint), float(0.52))
    .mul(SKY_UNIFORMS.sunColor)
    .mul(scatterTerm.mul(float(trans)));

  // Warm Attic limestone ground bounce on downward-facing undersides
  const downMask = clamp(float(0.5).sub(wn.y.mul(0.5)), 0.0, 1.0);
  const groundBounce = texRgb.mul(color(0x9a845e)).mul(downMask.mul(bounceAmt).add(bounceAmt * 0.16));

  mat.emissiveNode = baseFill.add(translucency).add(groundBounce);
  return mat;
}

/**
 * WebGPU TSL Photogrammetry Bark / Wood Material:
 *   - Warm weathered silvery-grey olive bark & mottled sycamore/plane bark (`bark_platanus`)
 *   - Dusty warm earth blend right at the root collar (0..0.55m) so trunks grow naturally out of soil & rock
 *   - Gentle coherent upper-branch wind sway so branches move smoothly with the canopy
 */
function createPhotogramBarkMaterial(rawMat, {
  name,
  tint = 0xdcd4c6,
  roughness = 0.90,
  refHeight = 6.0,
  swayAmp = 0.07,
  swaySeed = 0.0,
  usePlatanusBark = false,
} = {}) {
  const platanus = usePlatanusBark ? getPlatanusBarkTextures() : null;
  const mat = new THREE.MeshStandardNodeMaterial({
    color: tint,
    map: platanus?.map || rawMat?.map || null,
    normalMap: platanus?.normalMap || rawMat?.normalMap || null,
    roughnessMap: platanus?.roughnessMap || rawMat?.roughnessMap || null,
    roughness,
    metalness: 0.0,
  });
  mat.name = name || 'athens-photogram-bark';

  // Dusty warm Attic earth blend right at the root collar (0..0.55m) + gentle sunlit bark fill
  const rootDust = float(1.0).sub(smoothstep(0.0, 0.56, positionGeometry.y));
  const wn = normalize(normalWorldGeometry);
  const sunWrap = clamp(dot(wn, SKY_UNIFORMS.sunDir).mul(0.5).add(0.5), 0.0, 1.0);
  const barkFill = color(tint).mul(sunWrap.mul(0.06).add(0.055));
  const rootEarthBlend = color(0xbba682).mul(rootDust.mul(0.20));
  mat.emissiveNode = barkFill.add(rootEarthBlend);
  mat.roughnessNode = mix(float(roughness), float(0.96), rootDust.mul(0.70));

  if (swayAmp > 0.001) {
    const hWeight = clamp(max(float(0.0), positionLocal.y).div(float(Math.max(0.5, refHeight))), 0.0, 1.35);
    const phase = positionLocal.x.mul(0.55).add(positionLocal.z.mul(0.48)).add(float(swaySeed));
    const swayMain = sin(time.mul(1.25).add(phase)).mul(hWeight.mul(hWeight)).mul(float(swayAmp));
    mat.positionNode = positionLocal.add(vec3(swayMain, float(0.0), swayMain.mul(0.62)));
  }
  return mat;
}

/** Classify whether a loaded GLTF sub-mesh material is foliage (alpha leaves/needles) vs solid bark. */
function isFoliageMaterial(rawMat, meshName = '', forceFoliage = false) {
  if (forceFoliage) return true;
  const label = `${rawMat?.name || ''} ${meshName || ''}`.toLowerCase();
  if (/(bark|trunk|wood|stem|log)/.test(label) && !/(leaf|leaves|foliage|needle|twig)/.test(label)) {
    return false;
  }
  if (/(leaf|leaves|foliage|needle|frond|twig|shrub|fern|flower|petal|grass|bush|pine_needle|fir_needle)/.test(label)) {
    return true;
  }
  if (rawMat?.transparent || (rawMat?.alphaTest && rawMat.alphaTest > 0) || rawMat?.alphaMap) {
    return true;
  }
  return false;
}

/**
 * Load a multi-primitive Poly Haven 3D botanical `.glb` and spawn paired WebGPU InstancedMeshes
 * (bark + foliage) with per-instance color variation, backlit TSL translucency, and wind sway.
 */
/**
 * Build a lean ~16-tri volumetric crossed-bough LOD geometry mapped to the EXACT SAME
 * Poly Haven 1024x1024 photographic leaf/needle bough-spray atlas (or 10-tri rooted bark trunk).
 * Gives 25x fewer triangles for 2,800+ courtyard & Attica countryside trees while preserving
 * authentic lacy photogrammetry silhouettes, backlit translucency & >= 34-40 FPS in V7/V9!
 */
function buildPhotogramLodGeometry(srcGeo, isFol) {
  srcGeo.computeBoundingBox();
  const bb = srcGeo.boundingBox;
  const minY = bb.min.y;
  const maxY = bb.max.y;
  const h = Math.max(0.5, maxY - minY);
  const rx = Math.max(0.35, (bb.max.x - bb.min.x) * 0.5);
  const rz = Math.max(0.35, (bb.max.z - bb.min.z) * 0.5);
  const rAvg = (rx + rz) * 0.5;
  const cx = (bb.min.x + bb.max.x) * 0.5;
  const cz = (bb.min.z + bb.max.z) * 0.5;

  const pos = [];
  const norm = [];
  const uv = [];
  const idx = [];
  let vBase = 0;

  if (!isFol) {
    // Lean 5-sided tapered rooted bark trunk (10 tris)
    const sides = 5;
    const rBot = clampVal(rAvg * 0.34, 0.14, 0.42);
    const rTop = rBot * 0.42;
    const y0 = Math.min(-0.45, minY);
    const y1 = minY + h * 0.85;
    for (let i = 0; i <= sides; i++) {
      const a = (i / sides) * TAU;
      const ca = Math.cos(a), sa = Math.sin(a);
      pos.push(cx + ca * rBot, y0, cz + sa * rBot);
      norm.push(ca, 0.1, sa);
      uv.push(i / sides, 0);
      pos.push(cx + ca * rTop, y1, cz + sa * rTop);
      norm.push(ca, 0.1, sa);
      uv.push(i / sides, 1.5);
    }
    for (let i = 0; i < sides; i++) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      idx.push(a, c, b, b, c, d);
    }
  } else {
    // Organic species-tapered volumetric LOD canopy (ZERO rectangular card edges!):
    //   - Tall columnar cypress (h > rAvg * 2.5): 3 intersecting 2-tier pointed-flame profiles (24 tris)
    //   - Broad olives, planes & umbrella stone pines: 4 intersecting diamond/oval crown cards + top cap (20 tris)
    const midY = (minY + maxY) * 0.5;
    const isColumnar = h > rAvg * 2.5;

    const pushVertex = (px, py, pz, u, v) => {
      pos.push(px, py, pz);
      let nx = (px - cx) / Math.max(0.2, rAvg);
      let ny = (py - midY) / Math.max(0.2, h * 0.5) + 0.35;
      let nz = (pz - cz) / Math.max(0.2, rAvg);
      const nl = Math.hypot(nx, ny, nz) || 1;
      norm.push(nx / nl, ny / nl, nz / nl);
      uv.push(u, v);
      return vBase++;
    };

    if (isColumnar) {
      // Tapered Italian Cypress flame silhouette (pointed apex, full mid-belly, tucked base — ZERO box edges!)
      const y0 = minY + h * 0.04;
      const y1 = minY + h * 0.32;
      const y2 = minY + h * 0.72;
      const y3 = maxY + h * 0.02;
      for (let c = 0; c < 3; c++) {
        const ang = (c / 3) * Math.PI + 0.25;
        const dx = Math.cos(ang), dz = Math.sin(ang);
        const u0 = (c % 2) * 0.5 + 0.04;
        const u1 = u0 + 0.42;
        const uM = (u0 + u1) * 0.5;
        const v0 = Math.floor(c / 2) * 0.5 + 0.04;
        const v1 = v0 + 0.42;
        const r0 = rAvg * 0.48, r1 = rAvg * 0.92, r2 = rAvg * 0.58;
        const bL = pushVertex(cx - dx * r0, y0, cz - dz * r0, u0 + 0.08, v0);
        const bR = pushVertex(cx + dx * r0, y0, cz + dz * r0, u1 - 0.08, v0);
        const mL = pushVertex(cx - dx * r1, y1, cz - dz * r1, u0, lerpVal(v0, v1, 0.34));
        const mR = pushVertex(cx + dx * r1, y1, cz + dz * r1, u1, lerpVal(v0, v1, 0.34));
        const uL = pushVertex(cx - dx * r2, y2, cz - dz * r2, u0 + 0.07, lerpVal(v0, v1, 0.74));
        const uR = pushVertex(cx + dx * r2, y2, cz + dz * r2, u1 - 0.07, lerpVal(v0, v1, 0.74));
        const tip = pushVertex(cx, y3, cz, uM, v1);
        idx.push(bL, bR, mR, bL, mR, mL);
        idx.push(mL, mR, uR, mL, uR, uL);
        idx.push(uL, uR, tip);
      }
    } else {
      // Rounded hexagonal/diamond bough-spray crown cards for olives, planes & umbrella stone pines (ZERO box edges!)
      const yBot = minY + h * 0.06;
      const yMid = minY + h * 0.54;
      const yTop = maxY + h * 0.02;
      for (let c = 0; c < 3; c++) {
        const ang = (c / 3) * Math.PI + 0.22;
        const dx = Math.cos(ang), dz = Math.sin(ang);
        const u0 = (c % 2) * 0.5 + 0.03;
        const u1 = u0 + 0.44;
        const uM = (u0 + u1) * 0.5;
        const v0 = Math.floor(c / 2) * 0.5 + 0.03;
        const v1 = v0 + 0.44;
        const vM = (v0 + v1) * 0.5;
        const wB = rAvg * 0.62;
        const wM = rAvg * 1.08;
        const wT = rAvg * 0.56;
        const bL = pushVertex(cx - dx * wB, yBot, cz - dz * wB, u0 + 0.08, v0);
        const bR = pushVertex(cx + dx * wB, yBot, cz + dz * wB, u1 - 0.08, v0);
        const mL = pushVertex(cx - dx * wM, yMid, cz - dz * wM, u0, vM);
        const mR = pushVertex(cx + dx * wM, yMid, cz + dz * wM, u1, vM);
        const tL = pushVertex(cx - dx * wT, yTop, cz - dz * wT, u0 + 0.10, v1);
        const tR = pushVertex(cx + dx * wT, yTop, cz + dz * wT, u1 - 0.10, v1);
        idx.push(bL, bR, mR, bL, mR, mL);
        idx.push(mL, mR, tR, mL, tR, tL);
      }
      // Octagonal upper-crown horizontal cap so aerial V7 reads full lush rounded canopies!
      const yCap = minY + h * 0.66;
      const wc = rAvg * 0.94;
      const cIdx = pushVertex(cx, yCap + h * 0.08, cz, 0.75, 0.75);
      const ring = [];
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * TAU;
        ring.push(pushVertex(
          cx + Math.cos(a) * wc, yCap, cz + Math.sin(a) * wc,
          0.75 + Math.cos(a) * 0.22, 0.75 + Math.sin(a) * 0.22,
        ));
      }
      for (let k = 0; k < 6; k++) {
        idx.push(cIdx, ring[k], ring[(k + 1) % 6]);
      }
    }
  }

  const lodGeo = new THREE.BufferGeometry();
  lodGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  lodGeo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  lodGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  lodGeo.setIndex(idx);
  lodGeo.computeBoundingSphere();
  return lodGeo;
}

const NEAR_FULL_DETAIL_CAMERAS = [
  [-228, 54],   // V1 Acropolis West Approach
  [-114, -42],  // V2 Parthenon & Erechtheion Summit
  [-442, -468], // V3 Classical Agora from Hephaisteion
  [-348, -478], // V4 Socrates at Royal Stoa & Stoa of Zeus
  [118, 224],   // V6 Theatre of Dionysus & Odeion
  [-785, -895], // V9 Dipylon Gate & Kerameikos
];

/** True if (x, z) is within 195m of any close-up/mid hero camera -> ALWAYS use full-detail GLB! */
function isNearHeroCamera(x, z, radius = 195) {
  const r2 = radius * radius;
  for (let i = 0; i < NEAR_FULL_DETAIL_CAMERAS.length; i++) {
    const dx = x - NEAR_FULL_DETAIL_CAMERAS[i][0];
    const dz = z - NEAR_FULL_DETAIL_CAMERAS[i][1];
    if (dx * dx + dz * dz < r2) return true;
  }
  return false;
}

/**
 * Load a multi-primitive Poly Haven 3D botanical `.glb` and spawn paired WebGPU InstancedMeshes
 * (full-detail hero shadow-casting + full-detail near-camera non-shadow + ultra-lean >195m LOD).
 */
function spawnPhotogramSpecies(root, {
  url,
  name,
  spots = [],
  noShadowSpots = [],
  foliageTint = 0xffffff,
  sunlitAlbedo = 0x9ab46a,
  shadowFill = 0x586b42,
  transTint = 0xe8f09c,
  barkTint = 0xdcd4c6,
  roughness = 0.80,
  alphaTest = 0.44,
  trans = 0.48,
  crownLift = 0.36,
  ambientFill = 0.30,
  bounceAmt = 0.14,
  refHeight = 6.0,
  swayAmp = 0.14,
  swaySeed = 0.0,
  castFoliageShadow = true,
  forceFoliage = false,
  useLodForFast = true,
  usePlatanusBark = false,
} = {}) {
  const totalCount = (spots?.length || 0) + (noShadowSpots?.length || 0);
  if (totalCount === 0) return;

  const p = new Promise((resolve) => {
    _floraGltfLoader.load(
      url,
      (gltf) => {
        gltf.scene.updateMatrixWorld(true);
        const meshes = [];
        gltf.scene.traverse((o) => {
          if (o.isMesh && o.geometry) meshes.push(o);
        });
        if (meshes.length === 0) {
          console.warn(`[flora] empty GLB scene: ${url}`);
          resolve(null);
          return;
        }

        const speciesGroup = new THREE.Group();
        speciesGroup.name = name;

        const dummy = new THREE.Object3D();
        const col = new THREE.Color();
        const barkCol = new THREE.Color();

        const populateBatch = (geo, mat, batchSpots, batchTag, isFol, doCast) => {
          if (!batchSpots || batchSpots.length === 0) return;
          const im = new THREE.InstancedMesh(geo, mat, batchSpots.length);
          im.name = `${name}-${isFol ? 'foliage' : 'bark'}-${batchTag}`;
          im.castShadow = doCast;
          im.userData.castShadow = doCast;
          im.receiveShadow = true;

          for (let i = 0; i < batchSpots.length; i++) {
            const sp = batchSpots[i];
            dummy.position.set(sp.x, sp.y, sp.z);
            dummy.rotation.set(sp.tiltX || 0, sp.yaw || 0, sp.tiltZ || 0);
            dummy.scale.set(sp.sx, sp.sy, sp.sz ?? sp.sx);
            dummy.updateMatrix();
            im.setMatrixAt(i, dummy.matrix);

            if (isFol) {
              col.setRGB(sp.cr ?? 1.0, sp.cg ?? 1.0, sp.cb ?? 1.0);
              im.setColorAt(i, col);
            } else {
              const bv = 0.88 + ((sp.cr ?? 1.0) - 0.85) * 0.4;
              barkCol.setRGB(bv, bv * 0.98, bv * 0.95);
              im.setColorAt(i, barkCol);
            }
          }
          im.instanceMatrix.needsUpdate = true;
          if (im.instanceColor) im.instanceColor.needsUpdate = true;
          speciesGroup.add(im);
        };

        let totalTris = 0;
        let lodTris = 0;
        for (let mi = 0; mi < meshes.length; mi++) {
          const srcMesh = meshes[mi];
          const geo = srcMesh.geometry.clone();
          if (!srcMesh.matrixWorld.equals(new THREE.Matrix4())) {
            geo.applyMatrix4(srcMesh.matrixWorld);
          }
          if (!geo.attributes.normal) geo.computeVertexNormals();
          geo.computeBoundingSphere();

          const rawMat = Array.isArray(srcMesh.material) ? srcMesh.material[0] : srcMesh.material;
          const isFol = isFoliageMaterial(rawMat, srcMesh.name, forceFoliage);

          const mat = isFol
            ? createPhotogramFoliageMaterial(rawMat, {
                name: `${name}-fol-${mi}`,
                tint: foliageTint,
                sunlitAlbedo,
                shadowFill,
                transTint,
                roughness,
                alphaTest,
                trans,
                crownLift,
                ambientFill,
                bounceAmt,
                refHeight,
                swayAmp,
                swaySeed,
                hasVertexColors: Boolean(geo.attributes.color),
                isTreeCanopy: castFoliageShadow,
              })
            : createPhotogramBarkMaterial(rawMat, {
                name: `${name}-bark-${mi}`,
                tint: barkTint,
                roughness: 0.90,
                refHeight,
                swayAmp: swayAmp * 0.55,
                swaySeed,
                usePlatanusBark,
              });

          // Hero tree canopies cast shadows; trees within 195m of hero cameras ALWAYS use full-detail GLB
          // (castShadow = false -> ZERO paper-ribbon LODs near V1/V3/V4/V6/V9!); distant >195m use 28-tri LOD!
          populateBatch(geo, mat, spots, `${mi}-hero`, isFol, isFol && castFoliageShadow);
          if (noShadowSpots.length > 0) {
            if (useLodForFast) {
              const nearFast = [];
              const farLod = [];
              for (let i = 0; i < noShadowSpots.length; i++) {
                const sp = noShadowSpots[i];
                if (isNearHeroCamera(sp.x, sp.z, 195)) nearFast.push(sp);
                else farLod.push(sp);
              }
              populateBatch(geo, mat, nearFast, `${mi}-nearfast`, isFol, false);
              if (farLod.length > 0) {
                const fastGeo = buildPhotogramLodGeometry(geo, isFol);
                const fastMat = isFol
                  ? createPhotogramFoliageMaterial(rawMat, {
                      name: `${name}-fol-lod-${mi}`,
                      tint: foliageTint,
                      sunlitAlbedo,
                      shadowFill,
                      transTint,
                      roughness,
                      alphaTest,
                      trans,
                      crownLift,
                      ambientFill,
                      bounceAmt,
                      refHeight,
                      swayAmp,
                      swaySeed,
                      hasVertexColors: false,
                      isTreeCanopy: castFoliageShadow,
                      isLod: true,
                    })
                  : mat;
                populateBatch(fastGeo, fastMat, farLod, `${mi}-lod`, isFol, false);
                const fIdx = fastGeo.index ? fastGeo.index.count : fastGeo.attributes.position.count;
                lodTris += Math.round(fIdx / 3);
              }
            } else {
              populateBatch(geo, mat, noShadowSpots, `${mi}-fast`, isFol, false);
            }
          }

          const idxCount = geo.index ? geo.index.count : geo.attributes.position.count;
          totalTris += Math.round(idxCount / 3);
        }

        root.add(speciesGroup);
        const shadowCount = castFoliageShadow ? spots.length : 0;
        const fastCount = (castFoliageShadow ? 0 : spots.length) + noShadowSpots.length;
        console.log(
          `[flora] instanced 3D photogram ${name}: ${shadowCount} shadow (${totalTris}t) + `
          + `${fastCount} fast (${lodTris || totalTris}t/inst)`,
        );
        resolve(speciesGroup);
      },
      undefined,
      (err) => {
        console.warn(`[flora] failed to load ${url}:`, err?.message || err);
        resolve(null);
      },
    );
  });

  _floraModelPromises.push(p);
}

// ════════════════════════════════════════════════════════════════════════════
// 2b. ULTRA-LEAN 12-TRI CROSSED-CARD MEDITERRANEAN GROUND COVER (GRASS, MAQUIS, WILDFLOWERS)
// Saves ~4.4M alpha-tested triangles vs heavy ground GLBs while carpeting every slope & verge!
// ════════════════════════════════════════════════════════════════════════════

function createGroundBotanicalAtlas(kind) {
  const S = 256;
  const cv = document.createElement('canvas');
  cv.width = S;
  cv.height = S;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  const rng = new RNG(`athens-card-${kind}-v4`);

  if (kind === 'grass') {
    ctx.lineCap = 'round';
    for (let i = 0; i < 68; i++) {
      const bx = S * (0.14 + rng.random() * 0.72);
      const h = S * (0.36 + rng.random() * 0.56);
      const lean = (bx / S - 0.5) * 95 + (rng.random() - 0.5) * 44;
      const g = ctx.createLinearGradient(bx, S - 2, bx + lean, S - h);
      const dry = rng.chance(0.32);
      g.addColorStop(0, dry ? '#4b5028' : '#324820');
      g.addColorStop(0.55, dry ? '#7c7d42' : '#587434');
      g.addColorStop(1, dry ? '#b2a862' : '#859c4a');
      ctx.strokeStyle = g;
      ctx.lineWidth = 2.0 + rng.random() * 2.4;
      ctx.beginPath();
      ctx.moveTo(bx, S - 1);
      ctx.quadraticCurveTo(bx + lean * 0.45, S - h * 0.58, bx + lean, S - h);
      ctx.stroke();
    }
  } else if (kind === 'maquis') {
    // Feathery Mediterranean caper / rosemary / wild myrtle maquis shrub spray
    ctx.lineCap = 'round';
    for (let s = 0; s < 14; s++) {
      const bx = S * (0.28 + rng.random() * 0.44);
      const tx = S * (0.08 + rng.random() * 0.84);
      const ty = S * (0.12 + rng.random() * 0.45);
      ctx.strokeStyle = '#4e4230';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(bx, S - 4);
      ctx.quadraticCurveTo((bx + tx) * 0.5, S * 0.55, tx, ty);
      ctx.stroke();
      for (let k = 0; k < 12; k++) {
        const t = 0.2 + (k / 11) * 0.8;
        const lx = lerpVal(bx, tx, t) + (rng.random() - 0.5) * 26;
        const ly = lerpVal(S - 8, ty, t) + (rng.random() - 0.5) * 24;
        const r = 5 + rng.random() * 6.5;
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(rng.random() * Math.PI);
        ctx.fillStyle = mixHex('#43632e', '#7fa152', rng.random(), (rng.random() - 0.5) * 0.16);
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 1.25, r * 0.62, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    }
  } else if (kind === 'lavender') {
    // Blooming Mediterranean violet-blue lavender & silvery-sage rosemary terrace bush (ac_landmarks_01 / ac_tour_07)
    ctx.lineCap = 'round';
    // Dense silvery-sage rosemary/lavender needle tuft at lower half
    for (let s = 0; s < 26; s++) {
      const bx = S * (0.24 + rng.random() * 0.52);
      const tx = S * (0.08 + rng.random() * 0.84);
      const ty = S * (0.36 + rng.random() * 0.30);
      ctx.strokeStyle = mixHex('#587048', '#8aa272', rng.random());
      ctx.lineWidth = 2.6 + rng.random() * 1.6;
      ctx.beginPath();
      ctx.moveTo(bx, S - 2);
      ctx.quadraticCurveTo((bx + tx) * 0.5, S * 0.70, tx, ty);
      ctx.stroke();
      for (let k = 0; k < 7; k++) {
        const t = 0.25 + (k / 6) * 0.72;
        const lx = lerpVal(bx, tx, t) + (rng.random() - 0.5) * 14;
        const ly = lerpVal(S - 6, ty, t) + (rng.random() - 0.5) * 10;
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate((rng.random() - 0.5) * 1.4);
        ctx.fillStyle = mixHex('#607a4e', '#9ab280', rng.random());
        ctx.beginPath();
        ctx.ellipse(0, 0, 7.5, 2.8, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    }
    // Upright blooming violet-blue / muted Mediterranean lavender flower spikes rising above dense sage foliage
    for (let i = 0; i < 18; i++) {
      const bx = S * (0.24 + rng.random() * 0.52);
      const tx = S * (0.14 + rng.random() * 0.72);
      const ty = S * (0.14 + rng.random() * 0.34);
      ctx.strokeStyle = '#627a4e';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(bx, S - 4);
      ctx.quadraticCurveTo((bx + tx) * 0.5, S * 0.56, tx, ty + 24);
      ctx.stroke();
      // Stacked muted violet-blue lavender florets along the upper spike
      const spikeLen = 22 + rng.random() * 18;
      const dx = (tx - bx) * 0.14;
      for (let f = 0; f < 8; f++) {
        const ft = f / 7;
        const fx = tx - dx * (1 - ft) + (rng.random() - 0.5) * 6.5;
        const fy = ty + (1 - ft) * spikeLen;
        const r = (4.0 + rng.random() * 2.4) * (1.05 - ft * 0.35);
        ctx.fillStyle = mixHex('#564f98', '#8a82cc', rng.random(), (rng.random() - 0.5) * 0.10);
        ctx.beginPath();
        ctx.ellipse(fx, fy, r * 0.90, r * 0.60, rng.random() * Math.PI, 0, TAU);
        ctx.fill();
      }
    }
  } else {
    // Multi-stemmed Mediterranean wildflowers (white/neutral base so per-instance color tints gold, purple thyme, white daisy, or pink oleander!)
    ctx.lineCap = 'round';
    for (let i = 0; i < 24; i++) {
      const bx = S * (0.22 + rng.random() * 0.56);
      const tx = S * (0.10 + rng.random() * 0.80);
      const ty = S * (0.12 + rng.random() * 0.52);
      ctx.strokeStyle = '#4b652e';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(bx, S - 2);
      ctx.quadraticCurveTo((bx + tx) * 0.5, S * 0.62, tx, ty);
      ctx.stroke();
      // Multi-petalled blossom head
      const petals = 5 + (i % 3);
      const pr = 6 + rng.random() * 5.5;
      for (let p = 0; p < petals; p++) {
        const a = (p / petals) * TAU + rng.random() * 0.3;
        ctx.fillStyle = mixHex('#d8d2c6', '#ffffff', rng.random());
        ctx.beginPath();
        ctx.ellipse(tx + Math.cos(a) * pr * 0.72, ty + Math.sin(a) * pr * 0.72, pr * 0.62, pr * 0.36, a, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = '#e0b844';
      ctx.beginPath();
      ctx.arc(tx, ty, pr * 0.30, 0, TAU);
      ctx.fill();
    }
  }

  // Fill transparent RGB with matching sunlit sage/lavender so mipmaps never bleed dark fringes
  const img = ctx.getImageData(0, 0, S, S);
  const d = img.data;
  const fillR = kind === 'lavender' ? 116 : 96;
  const fillG = kind === 'lavender' ? 120 : 114;
  const fillB = kind === 'lavender' ? 128 : 66;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 20) {
      d[i] = fillR; d[i + 1] = fillG; d[i + 2] = fillB;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(cv);
  tex.name = `athens-card-${kind}`;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function buildCrossedCardGeometry(w = 1.0, h = 0.72, nCards = 3) {
  const pos = [];
  const norm = [];
  const uv = [];
  const idx = [];
  let vBase = 0;
  for (let c = 0; c < nCards; c++) {
    const a = (c / nCards) * Math.PI + 0.17;
    const dx = Math.cos(a) * w * 0.5;
    const dz = Math.sin(a) * w * 0.5;
    const pts = [
      [-dx, -0.05, -dz],
      [dx, -0.05, dz],
      [dx, h, dz],
      [-dx, h, -dz],
    ];
    const uvs = [[0, 0], [1, 0], [1, 1], [0, 1]];
    for (let k = 0; k < 4; k++) {
      pos.push(pts[k][0], pts[k][1], pts[k][2]);
      norm.push(0, 1, 0);
      uv.push(uvs[k][0], uvs[k][1]);
    }
    idx.push(vBase, vBase + 1, vBase + 2, vBase, vBase + 2, vBase + 3);
    vBase += 4;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}

function spawnCrossedCardSpecies(root, {
  name,
  kind,
  spots,
  w = 1.0,
  h = 0.72,
  nCards = 3,
  tint = 0xffffff,
  sunlitAlbedo = 0x9cb26c,
  shadowFill = 0x5c6e44,
  transTint = 0xe4ec9e,
  crownLift = 0.22,
  ambientFill = 0.18,
  swayAmp = 0.045,
  swaySeed = 1.0,
}) {
  if (!spots || spots.length === 0) return;
  const tex = createGroundBotanicalAtlas(kind);
  const geo = buildCrossedCardGeometry(w, h, nCards);
  const mat = createPhotogramFoliageMaterial({ map: tex }, {
    name: `${name}-mat`,
    tint,
    sunlitAlbedo,
    shadowFill,
    transTint,
    roughness: 0.80,
    alphaTest: 0.40,
    trans: 0.34,
    crownLift,
    ambientFill,
    bounceAmt: 0.10,
    refHeight: h,
    swayAmp,
    swaySeed,
    isTreeCanopy: false,
  });
  const im = new THREE.InstancedMesh(geo, mat, spots.length);
  im.name = name;
  im.castShadow = false;
  im.userData.castShadow = false;
  im.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  for (let i = 0; i < spots.length; i++) {
    const sp = spots[i];
    dummy.position.set(sp.x, sp.y, sp.z);
    dummy.rotation.set(sp.tiltX || 0, sp.yaw || 0, sp.tiltZ || 0);
    dummy.scale.set(sp.sx, sp.sy, sp.sz ?? sp.sx);
    dummy.updateMatrix();
    im.setMatrixAt(i, dummy.matrix);
    col.setRGB(sp.cr ?? 1.0, sp.cg ?? 1.0, sp.cb ?? 1.0);
    im.setColorAt(i, col);
  }
  im.instanceMatrix.needsUpdate = true;
  if (im.instanceColor) im.instanceColor.needsUpdate = true;
  root.add(im);
  console.log(`[flora] instanced lean crossed-card ${name}: ${spots.length} instances (${nCards * 2} tris/inst)`);
}

// ════════════════════════════════════════════════════════════════════════════
// 3. DELICATE EMERALD HEDERA HELIX WALL IVY CURTAINS (RETAINING WALLS)
// ════════════════════════════════════════════════════════════════════════════

function hexToRgb(h) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixHex(a, b, t, jitter = 0) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  const c0 = clampVal(Math.round((A[0] + (B[0] - A[0]) * t) * (1 + jitter)), 0, 255);
  const c1 = clampVal(Math.round((A[1] + (B[1] - A[1]) * t) * (1 + jitter)), 0, 255);
  const c2 = clampVal(Math.round((A[2] + (B[2] - A[2]) * t) * (1 + jitter)), 0, 255);
  return `rgb(${c0},${c1},${c2})`;
}

function paintIvyLeaf(ctx, x, y, ang, size, pal, rng) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.12);
  ctx.bezierCurveTo(size * 0.42, -size * 0.32, size * 0.92, -size * 0.05, size * 0.78, size * 0.36);
  ctx.bezierCurveTo(size * 0.55, size * 0.42, size * 0.42, size * 0.55, size * 0.38, size * 0.62);
  ctx.bezierCurveTo(size * 0.25, size * 0.85, size * 0.12, size * 1.05, 0, size * 1.18);
  ctx.bezierCurveTo(-size * 0.12, size * 1.05, -size * 0.25, size * 0.85, -size * 0.38, size * 0.62);
  ctx.bezierCurveTo(-size * 0.42, size * 0.55, -size * 0.55, size * 0.42, -size * 0.78, size * 0.36);
  ctx.bezierCurveTo(-size * 0.92, -size * 0.05, -size * 0.42, -size * 0.32, 0, -size * 0.12);
  ctx.closePath();

  const j = (rng.random() - 0.5) * 0.22;
  const grad = ctx.createLinearGradient(0, -size * 0.15, 0, size * 1.15);
  grad.addColorStop(0, mixHex(pal[0], pal[1], 0.15, j));
  grad.addColorStop(0.55, mixHex(pal[0], pal[1], 0.62, j));
  grad.addColorStop(1, mixHex(pal[0], pal[1], 1.0, j + 0.06));
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = 'rgba(155, 178, 108, 0.34)';
  ctx.lineWidth = Math.max(0.7, size * 0.065);
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(0, size * 0.98);
  ctx.moveTo(0, size * 0.08); ctx.lineTo(size * 0.58, size * 0.32);
  ctx.moveTo(0, size * 0.08); ctx.lineTo(-size * 0.58, size * 0.32);
  ctx.stroke();
  ctx.restore();
}

function createIvyCurtainAtlas() {
  const S = 512;
  const CS = 256;
  const cv = document.createElement('canvas');
  cv.width = S;
  cv.height = S;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  const rng = new RNG('athens-ivy-curtain-atlas-v2');

  const darkPal = ['#263e1b', '#385427'];
  const midPal = ['#355023', '#4b6932'];
  const youngPal = ['#47652d', '#627f3f'];

  for (let cell = 0; cell < 4; cell++) {
    const ox = (cell % 2) * CS;
    const oy = Math.floor(cell / 2) * CS;
    ctx.save();
    ctx.beginPath();
    ctx.rect(ox + 2, oy + 2, CS - 4, CS - 4);
    ctx.clip();

    const nStrands = 4;
    const allLeaves = [];
    ctx.lineCap = 'round';

    for (let s = 0; s < nStrands; s++) {
      const u = ((s + 0.5 + (rng.random() - 0.5) * 0.35) / nStrands) * 2 - 1;
      const env = Math.pow(Math.max(0.18, 1 - Math.abs(u) * 0.65), 0.7);
      const isLong = (s === 1 || s === 2);
      const drop = CS * env * (isLong ? (0.78 + rng.random() * 0.16) : (0.28 + rng.random() * 0.42));
      let x = ox + CS * 0.5 + u * CS * 0.42;
      let y = oy + 4;
      const steps = Math.max(5, Math.round(drop / 16));
      const pts = [[x, y]];
      for (let k = 1; k <= steps; k++) {
        x = clampVal(x + (rng.random() - 0.5) * 14, ox + 16, ox + CS - 16);
        y = oy + 4 + (k / steps) * drop;
        pts.push([x, y]);
      }

      ctx.strokeStyle = '#363022';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
      ctx.stroke();

      for (let k = 0; k < pts.length; k++) {
        const t = k / Math.max(1, pts.length - 1);
        const [px, py] = pts[k];
        const side = (k % 2 === 0 ? 1 : -1);
        for (let c = 0; c < 2; c++) {
          const lx = clampVal(px + side * (c === 0 ? 7 : -6) + (rng.random() - 0.5) * 8, ox + 12, ox + CS - 12);
          const ly = clampVal(py + (rng.random() - 0.5) * 10, oy + 6, oy + CS - 14);
          const sz = (6.8 + rng.random() * 5.2) * (1.06 - 0.34 * t);
          const z = rng.random();
          const isYoung = t > 0.72 && rng.random() < 0.45;
          allLeaves.push({
            x: lx, y: ly, ang: (rng.random() - 0.5) * 1.1, sz, z,
            pal: isYoung ? youngPal : z < 0.42 ? darkPal : midPal,
          });
        }
      }
    }

    allLeaves.sort((a, b) => a.z - b.z);
    for (const lf of allLeaves) paintIvyLeaf(ctx, lf.x, lf.y, lf.ang, lf.sz, lf.pal, rng);
    ctx.restore();
  }

  // Fill transparent RGB with average emerald so mipmaps never bleed black fringes
  const img = ctx.getImageData(0, 0, S, S);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 16) {
      d[i] = 54; d[i + 1] = 86; d[i + 2] = 36;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(cv);
  tex.name = 'athens-ivy-curtain-atlas';
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function buildIvyCurtainGeometry() {
  const pos = [];
  const norm = [];
  const uv = [];
  const idx = [];
  let vCount = 0;

  const addLayer = (ox, oz, w, h, cell, bend, rotY) => {
    const cx = cell % 2;
    const cy = Math.floor(cell / 2);
    const u0 = cx * 0.5 + 0.01;
    const u1 = (cx + 1) * 0.5 - 0.01;
    const vBot = 1 - (cy + 1) * 0.5 + 0.01;
    const vTop = 1 - cy * 0.5 - 0.01;

    const sideX = Math.cos(rotY);
    const sideZ = -Math.sin(rotY);
    const fnX = Math.sin(rotY);
    const fnZ = Math.cos(rotY);
    const baseIds = [];

    for (let j = 0; j < 3; j++) {
      const t = j / 2;
      const bo = bend * t * t * h;
      for (let i = 0; i < 2; i++) {
        const s = i === 0 ? -0.5 : 0.5;
        pos.push(
          ox + sideX * w * s + fnX * bo,
          -h + 0.08 + h * t,
          oz + sideZ * w * s + fnZ * bo,
        );
        norm.push(fnX, 0.18, fnZ);
        uv.push(i === 0 ? u0 : u1, lerpVal(vBot, vTop, t));
        baseIds.push(vCount++);
      }
    }
    for (let j = 0; j < 2; j++) {
      const a = baseIds[j * 2];
      const b = baseIds[j * 2 + 1];
      const c = baseIds[j * 2 + 3];
      const d = baseIds[j * 2 + 2];
      idx.push(a, b, c, a, c, d);
    }
  };

  addLayer(0.0, 0.10, 3.1, 2.95, 0, 0.05, 0.0);
  addLayer(0.25, 0.19, 2.1, 2.15, 2, 0.08, 0.10);

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}

// ════════════════════════════════════════════════════════════════════════════
// 4. SPATIAL EXCLUSION & TOPOGRAPHIC PLACEMENT RULES (406 BCE ATHENS)
// ════════════════════════════════════════════════════════════════════════════

const MONUMENT_BOXES = Object.values(MONUMENTS_406BCE).map((m) => {
  const rot = bearingToRotY(m.bearingDeg || 0);
  const hw = (m.W || (m.radius ? m.radius * 2 : 30)) * 0.5;
  const hl = (m.L || m.D || (m.radius ? m.radius * 2 : 30)) * 0.5;
  return {
    cx: m.enu[0],
    cz: m.enu[1],
    cos: Math.cos(-rot),
    sin: Math.sin(-rot),
    hw,
    hl,
    maxR: Math.hypot(hw, hl),
  };
});

function distToSeg2D(px, pz, x0, z0, x1, z1) {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len2 = dx * dx + dz * dz;
  if (len2 < 1e-6) return Math.hypot(px - x0, pz - z0);
  const t = Math.max(0, Math.min(1, ((px - x0) * dx + (pz - z0) * dz) / len2));
  return Math.hypot(px - (x0 + dx * t), pz - (z0 + dz * t));
}

function isInsideBuildingCore(x, z, pad = 0.6) {
  // Generous Odeion of Pericles roof + colonnade eaves exclusion (ZERO roof shrubs or colonnade cypress clipping!)
  if (x > 132 - pad && x < 224 + pad && z > 76 - pad && z < 168 + pad) return true;
  // V6 Round 2 Canonical Synchronized Monument & Aqueduct Exclusions (ZERO trees/shrubs inside monuments or aqueducts!)
  if (Math.hypot(x + 165, z + 155) < 24.0 + pad) return true; // Areopagus Rotunda (-165, -155)
  if (Math.hypot(x + 540, z + 310) < 24.0 + pad) return true; // Pnyx Crest Rotunda (-540, -310)
  if (Math.hypot(x - 285, z - 55) < 24.0 + pad) return true;  // Kydathenaion Rotunda (285, 55)
  if (Math.hypot(x + 652, z + 708) < 24.0 + pad) return true; // Kerameikos Rotunda (-652, -708)
  if (Math.hypot(x - 340, z - 265) < 24.0 + pad) return true; // Ilissos Rotunda (340, 265)
  if (Math.hypot(x + 596, z + 844) < 26.0 + pad) return true; // Academy Peristyle (-596, -844)
  if (Math.hypot(x + 355, z + 408) < 22.0 + pad) return true; // Agora SW Nymphaeum (-355, -408)
  if (Math.hypot(x - 66, z - 160) < 20.0 + pad) return true;  // Dionysus Reflecting Court (66, 160)
  if (distToSeg2D(x, z, 245, -110, 485, 115) < 11.0 + pad) return true;   // Ilissos Aqueduct corridor
  if (distToSeg2D(x, z, -910, -835, -690, -655) < 11.0 + pad) return true; // Eridanos Aqueduct corridor
  for (const b of MONUMENT_BOXES) {
    const dx = x - b.cx;
    const dz = z - b.cz;
    const r = b.maxR + pad;
    if (dx * dx + dz * dz > r * r) continue;
    const lx = dx * b.cos - dz * b.sin;
    const lz = dx * b.sin + dz * b.cos;
    if (Math.abs(lx) < b.hw + pad && Math.abs(lz) < b.hl + pad) return true;
  }
  return false;
}

/** Kerameikos walled pottery kiln compound & vineyard trellis blocks (V9 left & right). */
function isInsideKerameikosFarmOrKilns(x, z, pad = 0) {
  // Walled 3-kiln Pottery Compound Yard (around [-642, -822])
  if (x > -662 - pad && x < -618 + pad && z > -836 - pad && z < -806 + pad) return true;
  // Main 12-row vineyard trellis block (keep trellis rows clear, allow olives/pines along wall & behind!)
  if (x > -700 - pad && x < -590 + pad && z > -892 - pad && z < -838 + pad) return true;
  // Secondary vineyard plot on far right outer Kerameikos
  if (x > -815 - pad && x < -775 + pad && z > -852 - pad && z < -820 + pad) return true;
  return false;
}

/** Sanctuary of Dionysus paved limestone courtyard & Theatre orchestra (keep 100% clear of weeds/grass!). */
function isInsideDionysusPavedCourt(x, z) {
  if (x > 74 && x < 144 && z > 132 && z < 202) return true;
  if (Math.hypot(x - 95, z - 108) < 36) return true;
  return false;
}

function isInsideMonumentFootprint(x, z, pad = 3.0) {
  if (isInsideBuildingCore(x, z, pad)) return true;
  if (isInsideKerameikosFarmOrKilns(x, z, pad)) return true;
  // Acropolis summit plateau paved precinct (keeps summit clear around Parthenon/Erechtheion/Propylaea)
  const adx = (x + 26) / 138;
  const adz = (z + 18) / 56;
  if (adx * adx + adz * adz < 1.0) return true;
  // Panathenaic West Ramp approach to Propylaea
  if (x > -235 && x < -140 && z > -55 && z < 8) return true;
  // Theatre of Dionysus wooden ikria auditorium
  if (Math.hypot(x - 95, z - 108) < 42 + pad) return true;
  // Pnyx Phase I auditorium bowl
  if (Math.hypot(x + 639, z + 7) < 40 + pad) return true;
  return false;
}

function isTooCloseToWallOrRoad(x, z, roadMargin = 4.0, wallMargin = 8.5) {
  if (distToPolylineWithTangent(x, z, THEMISTOCLEAN_WALL_RING, true).dist < wallMargin) return true;
  const road = queryNearestRoad(x, z);
  if (road.clearance < roadMargin) return true;
  return false;
}

function isInStreamBed(x, z, pad = 3.0) {
  if (distToPolylineWithTangent(x, z, ANCIENT_STREAMS.eridanos.pts).dist < ANCIENT_STREAMS.eridanos.width * 0.5 + pad) return true;
  if (distToPolylineWithTangent(x, z, ANCIENT_STREAMS.ilissos.pts).dist < ANCIENT_STREAMS.ilissos.width * 0.5 + pad) return true;
  return false;
}

const HERO_CAMERA_EYES = [
  [-228, 54, 15],   // V1 Acropolis West Approach
  [-114, -42, 12],  // V2 Parthenon & Erechtheion Summit
  [-442, -468, 15], // V3 Classical Agora from Hephaisteion
  [-348, -478, 14], // V4 Socrates at Royal Stoa & Stoa of Zeus
  [-645, 18, 15],   // V5 Pnyx Orator View
  [118, 224, 16],   // V6 Theatre of Dionysus & Odeion
  [740, 390, 15],   // V8 Olympieion & Ilissos Valley
  [-785, -895, 18], // V9 Dipylon Gate & Kerameikos
];

/** Prevent any tall tree from spawning directly in front of a hero camera lens or key sightline. */
function isBlockingHeroCamera(x, z) {
  for (const [cx, cz, r] of HERO_CAMERA_EYES) {
    if (Math.hypot(x - cx, z - cz) < r) return true;
  }
  // V4 sightline corridor: [-348, -478] looking west to Stoa of Zeus / Royal Stoa / Apollo / Krene
  if (x > -414 && x < -340 && z > -495 && z < -460) return true;
  // V6 sightline corridor: [118, 224] looking north to Theatre of Dionysus [106, 102]
  if (z > 130 && z < 232) {
    const t = clampVal((z - 102) / (224 - 102), 0, 1);
    const rayX = 106 + (118 - 106) * t;
    if (Math.abs(x - rayX) < 14) return true;
  }
  // V3 immediate foreground sightline from Hephaisteion [-442, -468] looking SE toward Agora [-290, -365]
  if (x > -445 && x < -405 && z > -474 && z < -442) return true;
  return false;
}

// ════════════════════════════════════════════════════════════════════════════
// 5. MASTER BUILDER: buildAtticaFlora()
// ════════════════════════════════════════════════════════════════════════════

export function buildAtticaFlora() {
  const root = new THREE.Group();
  root.name = 'attica-mediterranean-flora';

  const rng = new RNG('athens-406bce-photogram-flora-v4-lush');

  // Split every tree species into:
  //   * Hero shadow-casting instances (near monuments/cameras — crisp dappled shadows, lean count)
  //   * Fast non-shadow instances (1,500+ residential courtyard trees, distant olive orchards,
  //     riparian corridors & Attica countryside — userData.castShadow = false -> >= 32-60 FPS!)
  const planesA = [];
  const planesB = [];
  const planesANoShadow = [];
  const planesBNoShadow = [];

  const cypresses = [];
  const cypressesNoShadow = [];

  const olivesA = [];
  const olivesB = [];
  const olivesANoShadow = [];
  const olivesBNoShadow = [];

  const stonePines = [];
  const stonePinesNoShadow = [];

  const shrub02HeroSpots = [];
  const fern02HeroSpots = [];
  const flowerHeroSpots = [];
  // Ultra-lean crossed-card bulk ground cover (6 tris/clump -> 70x fewer tris than heavy ground GLBs!)
  const cardMaquisSpots = [];
  const cardLavenderSpots = [];
  const cardFlowerSpots = [];
  const cardGrassSpots = [];

  // Shared spot constructors with rich organic Mediterranean color & scale variation
  const makePlaneSpot = (x, z, sc, isFig = false) => {
    const y = heightAt(x, z);
    const v = rng.range(0.86, 1.14);
    const warm = rng.range(-0.06, 0.06);
    return {
      x,
      y: y - 0.22,
      z,
      yaw: rng.range(0, TAU),
      tiltX: rng.range(-0.035, 0.035),
      tiltZ: rng.range(-0.035, 0.035),
      sx: sc * rng.range(0.90, 1.10),
      sy: sc * rng.range(0.90, 1.10),
      cr: v * ((isFig ? 0.94 : 1.00) + warm),
      cg: v * ((isFig ? 1.00 : 1.03) + warm * 0.3),
      cb: v * ((isFig ? 0.84 : 0.88) - warm * 0.6),
    };
  };

  const makeCypressSpot = (x, z, sy) => {
    const y = heightAt(x, z);
    const sx = sy * rng.range(0.86, 1.12);
    const v = rng.range(0.80, 1.08);
    const tintShift = rng.range(-0.05, 0.05);
    return {
      x,
      y: y - 0.28,
      z,
      yaw: rng.range(0, TAU),
      tiltX: rng.range(-0.03, 0.03),
      tiltZ: rng.range(-0.03, 0.03),
      sx,
      sy,
      cr: v * (0.78 + tintShift),
      cg: v * (0.94 + tintShift * 0.4),
      cb: v * (0.72 - tintShift * 0.4),
    };
  };

  const makeOliveSpot = (x, z, sy) => {
    const y = heightAt(x, z);
    const sx = sy * rng.range(0.88, 1.16);
    const v = rng.range(0.84, 1.16);
    const warm = rng.range(-0.07, 0.07);
    return {
      x,
      y: y - 0.34,
      z,
      yaw: rng.range(0, TAU),
      tiltX: rng.range(-0.05, 0.05),
      tiltZ: rng.range(-0.05, 0.05),
      sx,
      sy,
      cr: v * (1.00 + warm),
      cg: v * (1.01 + warm * 0.4),
      cb: v * (0.98 - warm * 0.7),
    };
  };

  const makeStonePineSpot = (x, z, sy) => {
    const y = heightAt(x, z);
    const sx = sy * rng.range(0.92, 1.14);
    const v = rng.range(0.84, 1.12);
    const warm = rng.range(-0.05, 0.05);
    return {
      x,
      y: y - 0.26,
      z,
      yaw: rng.range(0, TAU),
      tiltX: rng.range(-0.03, 0.03),
      tiltZ: rng.range(-0.03, 0.03),
      sx,
      sy,
      cr: v * (0.96 + warm),
      cg: v * (1.00 + warm * 0.4),
      cb: v * (0.88 - warm * 0.6),
    };
  };

  // Ground botanical helpers (always castShadow = false & userData.castShadow = false!)
  const addGroundBotanical = (arr, x, z, sMin, sMax, yOff = -0.05, { maxSlope = 0.64, pad = 0.55, tint = null } = {}) => {
    if (isWater(x, z)) return false;
    if (slopeAt(x, z) > maxSlope) return false;
    const y = heightAt(x, z);
    if (y < 2.0) return false;
    if (isInsideBuildingCore(x, z, pad)) return false;
    if (isInsideDionysusPavedCourt(x, z)) return false;
    const s = rng.range(sMin, sMax);
    const v = rng.range(0.84, 1.16);
    const cr = (tint ? tint[0] : rng.range(0.94, 1.06)) * v;
    const cg = (tint ? tint[1] : rng.range(0.94, 1.06)) * v;
    const cb = (tint ? tint[2] : rng.range(0.88, 1.04)) * v;
    arr.push({
      x,
      y: y + yOff,
      z,
      yaw: rng.range(0, TAU),
      tiltX: rng.range(-0.10, 0.10),
      tiltZ: rng.range(-0.10, 0.10),
      sx: s * rng.range(0.85, 1.22),
      sy: s * rng.range(0.82, 1.18),
      cr,
      cg,
      cb,
    });
    return true;
  };

  const addAnyShrub = (x, z, sMin, sMax, yOff = -0.08, maxSlope = 0.68, heroClose = false) => {
    if (heroClose && shrub02HeroSpots.length < 150 && rng.chance(0.28)) {
      return addGroundBotanical(shrub02HeroSpots, x, z, sMin, sMax, yOff, { maxSlope, pad: 0.8 });
    }
    return addGroundBotanical(cardMaquisSpots, x, z, sMin * 1.15, sMax * 1.25, yOff, { maxSlope, pad: 0.7 });
  };

  /** Blooming violet-blue Mediterranean lavender & rosemary terrace bush (ac_landmarks_01 / ac_tour_07). */
  const addLavenderBush = (x, z, sMin = 0.85, sMax = 1.48, maxSlope = 0.85) => {
    const tint = rng.chance(0.55)
      ? [0.98, 0.96, 1.10]  // vivid periwinkle-violet lavender
      : [1.06, 0.94, 1.08]; // warm amethyst-rosemary lavender
    return addGroundBotanical(cardLavenderSpots, x, z, sMin, sMax, -0.04, { maxSlope, pad: 0.55, tint });
  };

  const addFern = (x, z, sMin = 0.80, sMax = 1.42, maxSlope = 0.70, heroClose = false) => {
    if (heroClose && fern02HeroSpots.length < 75 && rng.chance(0.26)) {
      return addGroundBotanical(fern02HeroSpots, x, z, sMin, sMax, -0.05, { maxSlope, pad: 0.65 });
    }
    return addGroundBotanical(cardMaquisSpots, x, z, sMin * 0.72, sMax * 0.82, -0.04, { maxSlope, pad: 0.6, tint: [0.90, 1.08, 0.76] });
  };

  // Multi-palette Mediterranean wildflower spawner: golden crocus/gazania, creamy white daisies,
  // warm Attic thyme-lavender, and rose-pink oleander blooms
  const addWildflower = (x, z, sMin = 0.78, sMax = 1.38, oleanderMode = false, heroClose = false) => {
    let tint;
    if (oleanderMode) {
      tint = rng.chance(0.65) ? [1.14, 0.66, 0.78] : [1.06, 1.04, 0.96];
    } else {
      const r = rng.random();
      if (r < 0.54) tint = [1.08, 0.94, 0.56];      // Golden-amber Attic crocus & gazania
      else if (r < 0.78) tint = [1.06, 1.04, 0.98]; // White Mediterranean daisies
      else tint = [0.88, 0.66, 1.08];               // Soft purple Attic thyme & wild lavender
    }
    if (heroClose && flowerHeroSpots.length < 90 && rng.chance(0.22)) {
      return addGroundBotanical(flowerHeroSpots, x, z, sMin, sMax, -0.03, { maxSlope: 0.74, pad: 0.55, tint });
    }
    return addGroundBotanical(cardFlowerSpots, x, z, sMin * 1.05, sMax * 1.18, -0.03, { maxSlope: 0.74, pad: 0.55, tint });
  };

  /** Blooming Mediterranean Oleander bush: feathery maquis base + perched pink/white blossom crowns. */
  const addBloomingOleander = (x, z, scale = 1.35) => {
    if (!addGroundBotanical(cardMaquisSpots, x, z, scale * 1.05, scale * 1.30, -0.10, { maxSlope: 0.76, pad: 0.7, tint: [0.86, 0.98, 0.80] })) {
      return false;
    }
    const y = heightAt(x, z);
    const isPink = rng.chance(0.68);
    const tint = isPink ? [1.16, 0.64, 0.78] : [1.08, 1.05, 0.98];
    for (let k = 0; k < 2; k++) {
      const a = rng.range(0, TAU);
      const rad = rng.range(0.25, 0.62) * scale;
      cardFlowerSpots.push({
        x: x + Math.cos(a) * rad,
        y: y + scale * rng.range(0.45, 0.85),
        z: z + Math.sin(a) * rad,
        yaw: rng.range(0, TAU),
        tiltX: rng.range(-0.18, 0.18),
        tiltZ: rng.range(-0.18, 0.18),
        sx: scale * rng.range(0.85, 1.25),
        sy: scale * rng.range(0.75, 1.15),
        cr: tint[0] * rng.range(0.92, 1.08),
        cg: tint[1] * rng.range(0.92, 1.08),
        cb: tint[2] * rng.range(0.92, 1.08),
      });
    }
    return true;
  };

  // =========================================================================
  // PILLAR 2: CIMON'S AGORA ORIENTAL PLANE-TREE GROVES & SACRED SANCTUARY PLANES
  // (Plutarch Cimon 13.8, Plato Phaedrus 230b — V3, V4, V6, V8, V9!)
  // =========================================================================
  const heroPlaneSpecs = [
    // --- Classical Agora North Edge (Stoa Poikile & Royal Stoa North — frames V3 & V4 right!) ---
    [-364, -504, 0.96], // North of Royal Stoa / Stoa of Zeus terrace (clear of V4 sightline!)
    [-352, -526, 1.00], // Beside Stoa Poikile
    [-324, -530, 0.94], // NE Agora Poikile promenade
    [-388, -528, 0.94], // NW Agora Panathenaic entrance
    [-404, -544, 0.96], // NW Panathenaic Way framing (V3 left!)
    [-372, -546, 0.92], // North of Stoa Poikile (V3 left!)
    [-294, -518, 0.96], // NE Agora shade grove
    // --- Classical Agora Central, South & East Groves (V3 hero dappled shade!) ---
    [-376, -444, 1.02], // South of Stoa of Zeus (frames V4 left edge without blocking!)
    [-432, -482, 0.96], // Behind Stoa of Zeus on Kolonos slope (frames V4 backdrop!)
    [-436, -456, 0.92], // Behind Stoa of Zeus SW (frames V4 left backdrop!)
    [-330, -448, 0.94], // East of Altar of Twelve Gods
    [-312, -478, 0.96], // Behind V4 camera, shading east Panathenaic Way (visible in V3!)
    [-286, -446, 0.98], // Eastern Agora shade grove
    [-268, -410, 0.96], // Eastern Agora border
    [-372, -398, 1.00], // West Agora beside Metroon / Bouleuterion
    [-338, -382, 0.92], // Central-South Agora shade grove
    [-298, -372, 0.96], // Mid-East Agora promenade
    [-368, -356, 0.98], // Near Tholos / SW Agora
    [-334, -328, 0.96], // South-central Agora promenade
    [-296, -324, 1.00], // Shading open front of South Stoa I
    [-262, -304, 0.94], // Near SE Fountain House (Enneakrounos)
    [-316, -296, 0.92], // South Stoa I terrace
    [-248, -354, 0.94], // SE Panathenaic Way grove
    [-232, -268, 0.96], // Upper Panathenaic Way toward Eleusinion
    // --- Panathenaic Way NW Avenue (Dipylon -> Agora, visible in V3 & V7!) ---
    [-428, -548, 0.94], [-456, -582, 0.98], [-494, -608, 0.94],
    [-535, -648, 0.96], [-585, -692, 0.94], [-628, -736, 0.96],
    // --- Acropolis Slopes, Sacred Springs & Sanctuary of Dionysus (V1 & V6 hero!) ---
    [-198, -82, 0.90],  // Klepsydra spring terrace below NW Acropolis cliff
    [-168, 56, 0.72],   // V1 SW karst ledge wild fig!
    [-142, 48, 0.68],   // V1 South-West karst ledge wild fig!
    [-186, 26, 0.66],   // V1 SW foreground karst ledge wild fig!
    [-118, 52, 0.70],   // V1 South karst cliff wild fig!
    [-64, 92, 0.96],    // Asclepieion healing spring sanctuary (South Slope)
    [-12, 108, 0.92],   // Between Asclepieion & Theatre
    [38, 118, 0.96],    // West flank of Theatre of Dionysus (V6 left!)
    [48, 138, 0.94],    // West parodos sacred plane (V6 left!)
    [56, 168, 0.98],    // SW Sanctuary of Dionysus grove (V6 foreground left!)
    [32, 182, 0.94],    // Peripatos west of Sanctuary (V6!)
    [146, 174, 0.98],   // Sanctuary of Dionysus Eleuthereus grove (V6 right, clear of Odeion!)
    [164, 194, 0.94],   // SE Sanctuary grove (V6 foreground right!)
    [232, 148, 0.98],   // East flank of Odeion of Pericles (V6 far right, clear of eaves!)
    [234, 112, 0.92],   // NE Odeion shade tree (V6, clear of eaves!)
    // --- Hero Ilissos (Phaedrus) & Kerameikos Eridanos (V8 & V9 hero!) ---
    [668, 415, 1.12],   // Socrates & Phaedrus' grand plane tree on the Ilissos bank!
    [718, 405, 1.04],   // Ilissos bank overlooking Temple of Artemis Agrotera (V8!)
    [618, 442, 1.00],   // Shaded Ilissos bend south of Apollo Delphinios
    [522, 495, 0.96],   // Lower Ilissos river bank
    [825, 362, 1.00],   // Upper Ilissos grove
    [762, 385, 0.98],   // Agrai riverbank
    [-772, -738, 0.96], // Eridanos stream outside Sacred Gate (V9 right!)
    [-752, -728, 0.92], // Sacred Gate Eridanos bank (V9 right!)
    [-818, -756, 0.92], // Eridanos bank mid-Kerameikos (V9!)
    [-865, -772, 0.96], // Eridanos grove along Sacred Way (V9!)
    [-912, -794, 0.94], // Outer Eridanos bend (V9!)
    [-748, -714, 0.88], // Just outside Sacred Gate north bank (V9!)
  ];

  for (let i = 0; i < heroPlaneSpecs.length; i++) {
    const [x, z, sc] = heroPlaneSpecs[i];
    if (isWater(x, z) || isBlockingHeroCamera(x, z)) continue;
    const spot = makePlaneSpot(x, z, sc, false);
    if (i % 2 === 0) planesA.push(spot);
    else planesB.push(spot);
    // Cluster blooming oleanders & cool grass around Agora & sanctuary plane tree roots!
    if (rng.chance(0.65)) {
      const a = rng.range(0, TAU);
      addBloomingOleander(x + Math.cos(a) * rng.range(3.2, 5.5), z + Math.sin(a) * rng.range(3.2, 5.5), rng.range(1.1, 1.6));
    }
  }

  // --- Full Eridanos & Ilissos Riparian Plane-Tree, Reed & Oleander Corridors (V3, V7, V9!) ---
  const populateRiparianStream = (pts, halfW, stepDist, isIlissos) => {
    for (let s = 0; s < pts.length - 1; s++) {
      const [x0, z0] = pts[s];
      const [x1, z1] = pts[s + 1];
      const segLen = Math.hypot(x1 - x0, z1 - z0);
      const nx = -(z1 - z0) / segLen;
      const nz = (x1 - x0) / segLen;
      const steps = Math.max(2, Math.floor(segLen / stepDist));
      for (let k = 0; k < steps; k++) {
        const t = (k + rng.range(0.15, 0.85)) / steps;
        const bx = x0 + (x1 - x0) * t;
        const bz = z0 + (z1 - z0) * t;
        for (const side of [-1, 1]) {
          // Riparian Oriental Plane Trees tracing both banks like emerald ribbons!
          if (rng.chance(isIlissos ? 0.74 : 0.66)) {
            const off = halfW + rng.range(4.2, 11.5);
            const px = bx + nx * side * off;
            const pz = bz + nz * side * off;
            if (!isWater(px, pz) && !isInsideMonumentFootprint(px, pz, 4.0) && !isBlockingHeroCamera(px, pz)
                && queryNearestRoad(px, pz).clearance > 3.2
                && distToPolylineWithTangent(px, pz, THEMISTOCLEAN_WALL_RING, true).dist > 8.5) {
              const sc = rng.range(0.76, 1.12);
              const sp = makePlaneSpot(px, pz, sc, false);
              if (rng.chance(0.55)) planesANoShadow.push(sp);
              else planesBNoShadow.push(sp);
            }
          }
          // Dense riparian reeds (tall golden-green grass), shrubs, ferns & blooming oleanders!
          const bankOff = halfW + rng.range(1.4, 7.5);
          const rx = bx + nx * side * bankOff;
          const rz = bz + nz * side * bankOff;
          if (!isWater(rx, rz) && queryNearestRoad(rx, rz).clearance > 1.6) {
            if (rng.chance(0.75)) {
              addGroundBotanical(cardGrassSpots, rx, rz, 1.55, 2.40, -0.05, { maxSlope: 0.65, pad: 0.5, tint: [0.80, 1.06, 0.72] });
            }
            if (rng.chance(0.45)) addAnyShrub(rx + rng.range(-2.5, 2.5), rz + rng.range(-2.5, 2.5), 0.85, 1.55, -0.08);
            if (rng.chance(0.32)) addFern(rx + rng.range(-2.0, 2.0), rz + rng.range(-2.0, 2.0), 0.88, 1.48);
            if (rng.chance(0.30)) addBloomingOleander(rx + rng.range(-3.0, 3.0), rz + rng.range(-3.0, 3.0), rng.range(1.15, 1.65));
          }
        }
      }
    }
  };
  populateRiparianStream(ANCIENT_STREAMS.eridanos.pts, ANCIENT_STREAMS.eridanos.width * 0.5, 24, false);
  populateRiparianStream(ANCIENT_STREAMS.ilissos.pts, ANCIENT_STREAMS.ilissos.width * 0.5, 26, true);

  // =========================================================================
  // TALL ITALIAN CYPRESSES (Hero Shadow-Casting + Fast Outer/Avenue Cypresses)
  // =========================================================================
  const tryAddCypress = (x, z, scaleMin = 0.74, scaleMax = 1.24, allowSlope = 0.46, roadMargin = 4.0, castShadow = true) => {
    if (isWater(x, z)) return false;
    if (slopeAt(x, z) > allowSlope) return false;
    if (isBlockingHeroCamera(x, z)) return false;
    if (isInsideMonumentFootprint(x, z, 3.2)) return false;
    if (isTooCloseToWallOrRoad(x, z, roadMargin, 7.2)) return false;
    if (isInStreamBed(x, z, 2.5)) return false;
    const y = heightAt(x, z);
    if (y < 4.0) return false;
    const sp = makeCypressSpot(x, z, rng.range(scaleMin, scaleMax));
    if (castShadow) cypresses.push(sp);
    else cypressesNoShadow.push(sp);
    return true;
  };

  // Curated Photographic Framing Cypresses (Views 1, 2, 3, 4, 6 & 9!)
  const heroCypressSpecs = [
    // Acropolis Summit Perimeter & Slopes (V1 & V2)
    [-62, -70, 0.88], [-55, -74, 0.78], [-12, -77, 0.92], [32, -62, 0.96], [42, -55, 0.84],
    [54, -28, 0.90], [58, 12, 0.95], [38, 36, 0.88], [-44, 42, 0.82], [-96, 26, 0.76],
    [-124, -58, 0.86], [-112, -64, 0.78],
    // V1 SW Foreground & West Karst Cliff Framing (including rocky ledges right in front of V1!)
    [-218, 66, 1.06], [-210, 76, 0.90], [-192, 56, 0.98], [-238, 34, 0.94],
    [-252, 18, 0.88], [-178, 72, 0.92], [-162, 62, 0.86], [-204, 88, 0.96],
    [-168, -68, 0.92], [-186, -60, 0.88],
    [-156, 44, 0.84], [-134, 52, 0.88], [-116, 48, 0.82], [-174, 34, 0.80],
    [-198, 22, 0.78], [-184, 18, 0.74], [-148, 26, 0.80], [-128, 34, 0.84],
    // V3 & V4 Kolonos Agoraios / Hephaisteion Sanctuary Garden & Agora Framing
    [-424, -496, 0.98], [-422, -468, 0.92], [-428, -445, 0.86], [-392, -532, 0.94],
    [-448, -424, 0.88], [-468, -420, 0.92], [-488, -430, 0.90], [-494, -456, 0.96],
    [-486, -482, 0.88], [-462, -492, 0.94], [-340, -538, 0.90], [-302, -532, 0.94],
    // V6 Theatre of Dionysus, Sanctuary & South Cliff Framing (100% clear of Odeion [132..224, 76..168]!)
    [62, 134, 0.94], [54, 150, 0.88], [46, 166, 0.96], [72, 154, 0.86],
    [44, 96, 0.92], [58, 86, 0.88], [130, 62, 0.90], [64, 62, 0.86],
    [154, 174, 0.94], [166, 182, 0.90], [198, 174, 0.96], [232, 128, 0.90], [168, 64, 0.84],
    // V9 Kerameikos Demosion Sema & Outer Wall Foreground Cypresses (100% clear of farmhouse/vineyard/kilns!)
    [-702, -804, 1.04], [-718, -818, 0.92], [-746, -844, 1.08],
    [-732, -786, 0.90], [-764, -812, 1.02], [-776, -864, 1.00],
    [-740, -882, 0.96], [-724, -906, 1.02], [-684, -908, 0.96],
    [-642, -912, 0.98], [-554, -854, 0.98], [-518, -864, 0.92],
  ];
  for (const [x, z, sc] of heroCypressSpecs) {
    if (isBlockingHeroCamera(x, z) || isInsideBuildingCore(x, z, 2.5) || isInsideKerameikosFarmOrKilns(x, z, 2.0)) continue;
    cypresses.push(makeCypressSpot(x, z, sc));
  }

  // Acropolis Slope & Cliff Rim Cypresses (V1, V2, V6 — non-shadow for fast V7!)
  for (let i = 0; i < 120; i++) {
    const a = rng.range(0, TAU);
    const rx = rng.range(142, 218);
    const rz = rng.range(60, 132);
    const x = -28 + Math.cos(a) * rx;
    const z = -12 + Math.sin(a) * rz;
    if (x < -145 && z > -42 && z < 8) continue;
    tryAddCypress(x, z, 0.74, 1.24, 0.54, 3.0, false);
  }

  // Kerameikos Demosion Sema & Sacred Way Dense Sacred Cypress Avenues (V9 hero!)
  const demPts = ANCIENT_ROADS.find((r) => r.id === 'demosion_sema')?.pts || [[-678, -781], [-1280, -1380]];
  for (let s = 0; s < demPts.length - 1; s++) {
    const [x0, z0] = demPts[s];
    const [x1, z1] = demPts[s + 1];
    const segLen = Math.hypot(x1 - x0, z1 - z0);
    const nx = -(z1 - z0) / segLen;
    const nz = (x1 - x0) / segLen;
    const steps = Math.floor(segLen / 14);
    for (let k = 1; k < steps; k++) {
      const t = (k + rng.range(-0.22, 0.22)) / steps;
      const bx = x0 + (x1 - x0) * t;
      const bz = z0 + (z1 - z0) * t;
      const nearV9 = s === 0 && t < 0.7;
      for (const side of [-1, 1]) {
        if (rng.chance(0.84)) {
          const dist = rng.range(11.5, 23.0);
          tryAddCypress(bx + nx * side * dist, bz + nz * side * dist, 0.80, 1.32, 0.38, 3.5, nearV9);
        }
        if (rng.chance(0.48)) {
          const dist = rng.range(25.0, 52.0);
          tryAddCypress(bx + nx * side * dist, bz + nz * side * dist, 0.74, 1.22, 0.38, 3.5, false);
        }
      }
    }
  }
  const sacPts = [[-735, -740], [-960, -835], [-1350, -980]];
  for (let s = 0; s < sacPts.length - 1; s++) {
    const [x0, z0] = sacPts[s];
    const [x1, z1] = sacPts[s + 1];
    const segLen = Math.hypot(x1 - x0, z1 - z0);
    const nx = -(z1 - z0) / segLen;
    const nz = (x1 - x0) / segLen;
    const steps = Math.floor(segLen / 18);
    for (let k = 1; k < steps; k++) {
      const t = (k + rng.range(-0.22, 0.22)) / steps;
      const bx = x0 + (x1 - x0) * t;
      const bz = z0 + (z1 - z0) * t;
      for (const side of [-1, 1]) {
        if (rng.chance(0.65)) {
          tryAddCypress(bx + nx * side * rng.range(9.5, 24), bz + nz * side * rng.range(9.5, 24), 0.76, 1.24, 0.38, 3.5, s === 0 && t < 0.5);
        }
      }
    }
  }

  // Sanctuary Hills & Outer Wall Approaches Cypress Clusters
  const sanctuaryCypressZones = [
    { cx: -465, cz: -456, rMin: 24, rMax: 60, target: 22, cast: true },  // Hephaisteion / Kolonos (V3/V4)
    { cx: -310, cz: -108, rMin: 32, rMax: 82, target: 20, cast: false }, // Areopagus (V1)
    { cx: -639, cz: -7, rMin: 46, rMax: 102, target: 22, cast: false },  // Pnyx (V5)
    { cx: -610, cz: 480, rMin: 20, rMax: 120, target: 24, cast: false }, // Mouseion Hill
    { cx: 579, cz: 242, rMin: 56, rMax: 130, target: 24, cast: false },  // Olympieion (V7/V8)
    { cx: 768, cz: 436, rMin: 20, rMax: 95, target: 18, cast: false },   // Artemis Agrotera / Ilissos
    { cx: 115, cz: 175, rMin: 22, rMax: 78, target: 24, cast: true },    // Sanctuary of Dionysus (V6!)
  ];
  for (const zc of sanctuaryCypressZones) {
    let added = 0;
    for (let tries = 0; tries < zc.target * 6 && added < zc.target; tries++) {
      const a = rng.range(0, TAU);
      const r = rng.range(zc.rMin, zc.rMax);
      if (tryAddCypress(zc.cx + Math.cos(a) * r, zc.cz + Math.sin(a) * r, 0.74, 1.24, 0.44, 3.4, zc.cast)) added++;
    }
  }

  // =========================================================================
  // ANCIENT GNARLED ATTIC OLIVES & UMBRELLA STONE PINES (Hero + V9 Orchards + V7 Countryside)
  // =========================================================================
  const heroOlivesASpecs = [
    // Sacred Olive Tree of Athena inside the Pandroseion directly west of the Erechtheion!
    [-38.5, -66.5, 1.02],
    // Acropolis SW & South Karst Slopes (V1 & V2 hero — lush gnarled wild olives on the rocky ledges!)
    [-96.0, -56.0, 0.94], [-232.0, 76.0, 1.14], [-206.0, 62.0, 1.04], [-182.0, 68.0, 1.08],
    [-248.0, 44.0, 1.06], [-162.0, 48.0, 1.02], [-196.0, 92.0, 1.08],
    [-198.0, 38.0, 0.98], [-178.0, 26.0, 0.96], [-156.0, 32.0, 1.00], [-136.0, 42.0, 0.96],
    [-116.0, 44.0, 0.94], [-166.0, 18.0, 0.92], [-144.0, 18.0, 0.90],
    // Classical Agora & Hephaisteion Garden (V3 & V4)
    [-356.0, -444.0, 1.04], [-456.0, -424.0, 0.98], [-482.0, -442.0, 1.02], [-476.0, -482.0, 0.96],
    // Theatre & Sanctuary of Dionysus (V6 hero — 100% clear of Odeion!)
    [70.0, 146.0, 1.08], [48.0, 152.0, 1.04], [62.0, 184.0, 1.10],
    [174.0, 178.0, 1.04], [198.0, 182.0, 1.10], [42.0, 108.0, 1.02], [56.0, 102.0, 0.98],
    // V9 Kerameikos Foreground & Left-Side Orchard Hero Olives (framing behind kilns & along outer wall!)
    [-754, -818, 1.08], [-718, -906, 1.06], [-684, -912, 1.08], [-642, -918, 1.10],
    [-598, -914, 1.06], [-578, -864, 1.10], [-566, -836, 1.08], [-556, -886, 1.10],
    [-542, -852, 1.10], [-512, -856, 1.08], [-476, -864, 1.10], [-588, -824, 1.06],
    [-604, -826, 1.04], [-530, -832, 1.08], [-492, -844, 1.06],
  ];
  for (const [x, z, sc] of heroOlivesASpecs) {
    if (isBlockingHeroCamera(x, z) || isInsideBuildingCore(x, z, 2.5) || isInsideKerameikosFarmOrKilns(x, z, 2.0)) continue;
    const sp = makeOliveSpot(x, z, sc);
    // Root V1 karst ledge olives deeper into steep rock so zero trunks float!
    if (x > -215 && x < -105 && z > 8 && z < 66) sp.y -= 0.35;
    olivesA.push(sp);
  }

  const heroOlivesBSpecs = [
    [-102.0, 22.0, 0.90], [-216.0, 82.0, 1.02], [-172.0, 78.0, 0.96],
    [-190.0, 48.0, 0.96], [-152.0, 40.0, 0.94],
    [-424.0, -478.0, 1.02], [-442.0, -432.0, 0.98],
    [36.0, 144.0, 1.04], [148.0, 176.0, 1.02], [232.0, 134.0, 1.00],
    [-792, -848, 1.06], [-724, -876, 0.98], [-668, -912, 1.04], [-624, -910, 1.06],
  ];
  for (const [x, z, sc] of heroOlivesBSpecs) {
    if (isBlockingHeroCamera(x, z) || isInsideBuildingCore(x, z, 2.5) || isInsideKerameikosFarmOrKilns(x, z, 2.0)) continue;
    olivesB.push(makeOliveSpot(x, z, sc));
  }

  const tryAddOlive = (x, z, { allowInside = false, castShadow = false, roadMargin = 4.6, wallMargin = 9.5 } = {}) => {
    if (isWater(x, z)) return false;
    if (!allowInside && isInsideThemistocleanWall(x, z)) return false;
    if (slopeAt(x, z) > 0.38) return false;
    const y = heightAt(x, z);
    if (y < 6.0 || y > 240.0) return false;
    if (isBlockingHeroCamera(x, z)) return false;
    if (isInsideMonumentFootprint(x, z, 5.0)) return false;
    if (isTooCloseToWallOrRoad(x, z, roadMargin, wallMargin)) return false;
    if (isInStreamBed(x, z, 4.5)) return false;

    const useA = rng.chance(0.64);
    const sp = makeOliveSpot(x, z, rng.range(0.80, 1.28));
    if (castShadow) {
      if (useA) olivesA.push(sp);
      else olivesB.push(sp);
    } else {
      if (useA) olivesANoShadow.push(sp);
      else olivesBNoShadow.push(sp);
    }
    return true;
  };

  // --- V9 LEFT SIDE & OUTER KERAMEIKOS TERRACED ANCIENT OLIVE ORCHARDS (Eradicates beige dirt field!) ---
  // Neat organic terraced rows outside Dipylon / Eriai / Acharnian NW wall (directly filling V9 left!)
  const plantTerracedOrchard = (xMin, xMax, zMin, zMax, stepX, stepZ, angleDeg, density, { castNearV9 = false, addFloorCover = true } = {}) => {
    const rad = (angleDeg * Math.PI) / 180;
    const cosA = Math.cos(rad);
    const sinA = Math.sin(rad);
    const cx = (xMin + xMax) * 0.5;
    const cz = (zMin + zMax) * 0.5;
    const hw = (xMax - xMin) * 0.5;
    const hl = (zMax - zMin) * 0.5;
    for (let u = -hw; u <= hw; u += stepX) {
      for (let v = -hl; v <= hl; v += stepZ) {
        if (!rng.chance(density)) continue;
        const ju = u + rng.range(-stepX * 0.24, stepX * 0.24);
        const jv = v + rng.range(-stepZ * 0.24, stepZ * 0.24);
        const x = cx + ju * cosA - jv * sinA;
        const z = cz + ju * sinA + jv * cosA;
        if (isInsideThemistocleanWall(x, z)) continue;
        const isHeroShadow = castNearV9 && x > -740 && x < -590 && z > -910 && z < -820 && rng.chance(0.28);
        if (tryAddOlive(x, z, { allowInside: false, castShadow: isHeroShadow, roadMargin: 4.2, wallMargin: 6.8 })) {
          if (addFloorCover) {
            // Lean crossed-card orchard grass & wildflower undergrowth (6 tris/clump!)
            if (rng.chance(0.65)) {
              addGroundBotanical(cardGrassSpots, x + rng.range(-4, 4), z + rng.range(-4, 4), 1.05, 1.75, -0.04, { tint: [0.88, 1.02, 0.74] });
            }
            if (rng.chance(0.40)) addWildflower(x + rng.range(-3.5, 3.5), z + rng.range(-3.5, 3.5), 0.88, 1.42);
            if (rng.chance(0.28)) addAnyShrub(x + rng.range(-4.5, 4.5), z + rng.range(-4.5, 4.5), 0.72, 1.32, -0.08);
          }
        }
      }
    }
  };
  // V9 Left-Side Foreground & Midground Terraced Olive Orchard (Dipylon -> Eriai -> Acharnian outer plain!)
  plantTerracedOrchard(-755, -240, -1180, -805, 21, 22, -18, 0.80, { castNearV9: true, addFloorCover: true });
  // V9 Right-Side Terraced Olive Orchard (Outside Sacred Gate & south of Sacred Way!)
  plantTerracedOrchard(-1160, -740, -895, -560, 23, 23, 14, 0.72, { castNearV9: false, addFloorCover: true });

  // Named Historic Attica Countryside Olive Groves (V7 Aerial + V8 + V9 — ultra-lean 26-tri photogram LODs!)
  const oliveGroves = [
    { cx: -1080, cz: -1140, rx: 420, rz: 360, count: 110 }, // Plato's Academy sacred moriai groves
    { cx: 1020, cz: -140, rx: 420, rz: 400, count: 105 },   // Lyceum & eastern foothills (V1 & V7 backdrop!)
    { cx: 940, cz: 540, rx: 400, rz: 360, count: 100 },     // Ilissos / Agrai & Hymettus slopes (V7 & V8!)
    { cx: 180, cz: -1120, rx: 560, rz: 340, count: 120 },   // Northern Attica plain (V7 upper right!)
    { cx: -420, cz: -1240, rx: 460, rz: 300, count: 110 },  // NW Attica orchards (V7 upper center!)
    { cx: 220, cz: 880, rx: 480, rz: 340, count: 95 },      // Cynosarges / Phaleron valley (V7 foreground!)
    { cx: -320, cz: 920, rx: 420, rz: 300, count: 85 },     // South-West Attica plain (V7!)
    { cx: -1260, cz: -180, rx: 380, rz: 480, count: 100 },  // Western plain toward Long Walls (V7 mid-left!)
  ];
  for (const gr of oliveGroves) {
    let placed = 0;
    for (let tries = 0; tries < gr.count * 6 && placed < gr.count; tries++) {
      const a = rng.range(0, TAU);
      const rr = Math.sqrt(rng.random());
      const x = gr.cx + Math.cos(a) * gr.rx * rr;
      const z = gr.cz + Math.sin(a) * gr.rz * rr;
      if (fbm2(x * 0.0042, z * 0.0042, 3, 29) < 0.24) continue;
      if (tryAddOlive(x, z, { allowInside: false, castShadow: false })) placed++;
    }
  }

  // Countryside Cypress Windbreaks & Hillside Maquis Clusters across Attica Plain (V7 Aerial!)
  const windbreakLines = [
    [[-640, -1040], [-360, -980]],
    [[-980, -720], [-1180, -610]],
    [[440, 620], [720, 740]],
    [[140, 780], [420, 860]],
    [[-180, 790], [-480, 840]],
    [[820, -40], [1080, 80]],
    [[780, -420], [1040, -340]],
    [[-1080, -280], [-1280, -120]],
  ];
  for (const [[x0, z0], [x1, z1]] of windbreakLines) {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.max(4, Math.floor(len / 18));
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      const x = x0 + (x1 - x0) * t + rng.range(-3.5, 3.5);
      const z = z0 + (z1 - z0) * t + rng.range(-3.5, 3.5);
      tryAddCypress(x, z, 0.82, 1.30, 0.40, 4.5, false);
    }
  }

  // Inner rocky hill slopes (Acropolis skirts V1, Areopagus, Pnyx, Mouseion, Delphinion, Dionysus V6)
  const innerOliveZones = [
    { cx: -610, cz: 480, rMin: 18, rMax: 95, count: 22, cast: false },
    { cx: -639, cz: -7, rMin: 46, rMax: 94, count: 20, cast: false },
    { cx: -310, cz: -108, rMin: 34, rMax: 78, count: 20, cast: false },
    { cx: 560, cz: 320, rMin: 30, rMax: 98, count: 22, cast: false },
    { cx: -185, cz: 62, rMin: 16, rMax: 68, count: 16, cast: true }, // V1 SW Acropolis karst slopes!
    { cx: 112, cz: 168, rMin: 26, rMax: 84, count: 18, cast: true }, // V6 Sanctuary of Dionysus!
  ];
  for (const iz of innerOliveZones) {
    let placed = 0;
    for (let tries = 0; tries < iz.count * 8 && placed < iz.count; tries++) {
      const a = rng.range(0, TAU);
      const r = rng.range(iz.rMin, iz.rMax);
      if (tryAddOlive(iz.cx + Math.cos(a) * r, iz.cz + Math.sin(a) * r, { allowInside: true, castShadow: iz.cast, roadMargin: 3.4, wallMargin: 7.5 })) placed++;
    }
  }

  // Round 3 Curated Full-Detail Non-Shadow Olives & Stone Pines:
  //   1) Fill V9 left strip between vineyard dry-stone wall & Themistoclean Wall (outside walled kiln yard!)
  //   2) Enrich V1 SW karst rock ledges with gnarled wild olives, umbrella pines & blooming oleanders!
  const v9LeftOrchardOlives = [
    [-610, -824, 1.08], [-594, -830, 1.04], [-576, -836, 1.12], [-558, -844, 1.06],
    [-540, -850, 1.10], [-522, -856, 1.04], [-502, -862, 1.08], [-584, -818, 1.02],
    [-562, -824, 1.10], [-538, -832, 1.06], [-674, -816, 1.04], [-608, -844, 1.06],
    [-582, -854, 1.08], [-624, -842, 1.02],
  ];
  for (let i = 0; i < v9LeftOrchardOlives.length; i++) {
    const [x, z, sc] = v9LeftOrchardOlives[i];
    if (isInsideKerameikosFarmOrKilns(x, z, 1.5)) continue;
    const sp = makeOliveSpot(x, z, sc);
    if (i % 3 === 0) olivesBNoShadow.push(sp);
    else olivesANoShadow.push(sp);
    addGroundBotanical(cardGrassSpots, x + rng.range(-3, 3), z + rng.range(-3, 3), 1.05, 1.65, -0.04, { tint: [0.88, 1.02, 0.74] });
    addWildflower(x + rng.range(-2.5, 2.5), z + rng.range(-2.5, 2.5), 0.85, 1.38, false, true);
  }
  const v1KarstWildOlives = [
    [-212, 46, 0.96], [-196, 32, 0.92], [-184, 52, 0.98], [-170, 38, 0.94],
    [-152, 54, 0.96], [-134, 48, 0.92], [-118, 56, 0.94],
  ];
  for (let i = 0; i < v1KarstWildOlives.length; i++) {
    const [x, z, sc] = v1KarstWildOlives[i];
    const sp = makeOliveSpot(x, z, sc);
    sp.y -= 0.45; // Root deeply into steep SW karst rock!
    if (i % 2 === 0) olivesANoShadow.push(sp);
    else olivesBNoShadow.push(sp);
    addBloomingOleander(x + rng.range(-3.2, 3.2), z + rng.range(-3.2, 3.2), rng.range(1.25, 1.70));
    addWildflower(x + rng.range(-2.8, 2.8), z + rng.range(-2.8, 2.8), 0.90, 1.48, false, true);
  }
  // Curated V9 left & V1 SW umbrella stone pines (full-detail, castShadow = false)
  for (const [x, z, sc] of [[-570, -848, 1.08], [-530, -854, 1.04], [-202, 58, 0.96], [-164, 62, 0.94]]) {
    const sp = makeStonePineSpot(x, z, sc);
    if (z > 0) sp.y -= 0.40;
    stonePinesNoShadow.push(sp);
  }

  // --- GREEK UMBRELLA STONE PINES (Hero + Outer Kerameikos V9 + Hillsides V1/V6/V7) ---
  const heroStonePineSpecs = [
    // V1 SW Acropolis Slope & Areopagus Framing (including rocky SW karst ledges!)
    [-252, 62, 1.05], [-244, -68, 0.96], [-212, 96, 1.02], [-268, 22, 0.98],
    [-182, 42, 0.94], [-138, 56, 0.96],
    // V6 Theatre of Dionysus & South Slope Framing (clear of Odeion!)
    [32, 168, 0.98], [18, 134, 1.02], [234, 164, 1.06], [178, 184, 1.04],
    // V9 Kerameikos Outer Approaches (clear of farmhouse/vineyard/kilns!)
    [-788, -892, 1.12], [-832, -826, 1.06], [-658, -906, 1.08], [-558, -868, 1.10],
    [-562, -902, 1.12], [-520, -918, 1.06], [-718, -944, 1.08],
    [-852, -748, 1.04], [-896, -812, 1.10],
    // V3 Agora Outer East Ridge Framing
    [-252, -498, 1.04], [-242, -372, 1.08],
  ];
  for (const [x, z, sc] of heroStonePineSpecs) {
    if (isBlockingHeroCamera(x, z) || isInsideBuildingCore(x, z, 2.5) || isInsideKerameikosFarmOrKilns(x, z, 2.0)) continue;
    stonePines.push(makeStonePineSpot(x, z, sc));
  }

  const tryAddStonePine = (x, z, { allowInside = true, castShadow = false } = {}) => {
    if (isWater(x, z)) return false;
    if (!allowInside && isInsideThemistocleanWall(x, z)) return false;
    if (slopeAt(x, z) > 0.44) return false;
    const y = heightAt(x, z);
    if (y < 6.0 || y > 240.0) return false;
    if (isBlockingHeroCamera(x, z)) return false;
    if (isInsideMonumentFootprint(x, z, 5.5)) return false;
    if (isTooCloseToWallOrRoad(x, z, 5.2, 10.0)) return false;
    if (isInStreamBed(x, z, 4.5)) return false;

    const sp = makeStonePineSpot(x, z, rng.range(0.82, 1.24));
    if (castShadow) stonePines.push(sp);
    else stonePinesNoShadow.push(sp);
    return true;
  };

  const pineZones = [
    { cx: -620, cz: -960, rMin: 30, rMax: 240, target: 32, allowInside: false, cast: false }, // V9 Left outer Kerameikos!
    { cx: -860, cz: -880, rMin: 35, rMax: 210, target: 30, allowInside: false, cast: false }, // V9 Right/NW Kerameikos!
    { cx: -310, cz: -108, rMin: 38, rMax: 98, target: 16, allowInside: true, cast: false },   // Areopagus slopes (V1!)
    { cx: -639, cz: -7, rMin: 50, rMax: 118, target: 18, allowInside: true, cast: false },    // Pnyx slopes (V5!)
    { cx: -28, cz: 118, rMin: 42, rMax: 145, target: 20, allowInside: true, cast: true },     // Acropolis S/SW perimeter (V1, V6!)
    { cx: -610, cz: 480, rMin: 25, rMax: 125, target: 20, allowInside: true, cast: false },   // Mouseion Hill ridge
    { cx: 520, cz: 620, rMin: 60, rMax: 280, target: 28, allowInside: false, cast: false },   // V7 SE Hymettus/Ilissos ridge
  ];
  for (const pz of pineZones) {
    let added = 0;
    for (let tries = 0; tries < pz.target * 7 && added < pz.target; tries++) {
      const a = rng.range(0, TAU);
      const r = rng.range(pz.rMin, pz.rMax);
      if (tryAddStonePine(pz.cx + Math.cos(a) * r, pz.cz + Math.sin(a) * r, { allowInside: pz.allowInside, castShadow: pz.cast })) added++;
    }
  }

  // =========================================================================
  // PILLAR 1: ~1,650 RESIDENTIAL COURTYARD & POCKET-GARDEN TREES
  // Woven organically right through the 6,700+ terracotta roofs across Melite,
  // Kollytos, Kydathenaion, Skambonidai, Inner Kerameikos & Industrial District!
  // (ALL castShadow = false so V7 & V9 stay >= 34-60 FPS!)
  // =========================================================================
  let courtyardTreeCount = 0;
  const stepCity = 22.5;
  for (let gx = -940; gx <= 705; gx += stepCity) {
    for (let gz = -875; gz <= 665; gz += stepCity) {
      const x = gx + rng.range(-stepCity * 0.44, stepCity * 0.44);
      const z = gz + rng.range(-stepCity * 0.44, stepCity * 0.44);
      if (!isInsideThemistocleanWall(x, z)) continue;
      if (isWater(x, z)) continue;
      if (isBlockingHeroCamera(x, z)) continue;
      if (isCivicOrWaterExcluded(x, z, 2.0)) continue;
      if (isInsideMonumentFootprint(x, z, 3.5)) continue;
      if (isTooCloseToWallOrRoad(x, z, 3.0, 6.8)) continue;
      if (slopeAt(x, z) > 0.48) continue;
      const y = heightAt(x, z);
      if (y < 6.0 || y > 220.0) continue;

      // Organic neighborhood garden clustering (lush courtyard pockets + breathing room!)
      const deme = classifyDeme(x, z);
      const cluster = fbm2(x * 0.0095, z * 0.0095, 3, 73);
      const prob = deme === 'melite_koile' ? 0.56
        : deme === 'kydathenaion' ? 0.52
        : deme === 'kollytos' ? 0.54
        : deme === 'skambonidai' ? 0.48
        : deme === 'inner_kerameikos' ? 0.50
        : 0.42; // industrial_district slightly sparser
      if (rng.random() > prob * (0.62 + cluster * 0.85)) continue;

      const spPick = rng.random();
      if (spPick < 0.32) {
        // Tall dark-emerald courtyard cypresses poking prominently above terracotta roofs (+22% aerial read!)
        const sp = makeCypressSpot(x, z, rng.range(0.92, 1.38));
        sp.cr *= 1.12; sp.cg *= 1.16; sp.cb *= 0.94;
        cypressesNoShadow.push(sp);
      } else if (spPick < 0.62) {
        // Silvery-sage courtyard Attic olives (+24% crown scale for clear V7 aerial read!)
        const sp = makeOliveSpot(x, z, rng.range(1.16, 1.58));
        sp.cr *= 1.14; sp.cg *= 1.18; sp.cb *= 0.94;
        if (rng.chance(0.65)) olivesANoShadow.push(sp);
        else olivesBNoShadow.push(sp);
      } else if (spPick < 0.86) {
        // Broad leafy courtyard figs & pocket-garden shade trees (plane_tree_b, +22% sunlit olive-green crown!)
        const sp = makePlaneSpot(x, z, rng.range(0.92, 1.28), true);
        sp.cr *= 1.12; sp.cg *= 1.18; sp.cb *= 0.92;
        planesBNoShadow.push(sp);
      } else {
        // Mediterranean umbrella stone pines rising above hillside terraces!
        const sp = makeStonePineSpot(x, z, rng.range(1.02, 1.38));
        sp.cr *= 1.12; sp.cg *= 1.16; sp.cb *= 0.94;
        stonePinesNoShadow.push(sp);
      }
      courtyardTreeCount++;
    }
  }

  // =========================================================================
  // PILLAR 4: ULTRA-LEAN CROSSED-CARD + HERO GROUND COVER EVERYWHERE
  // (~6 tris/clump -> 12x fewer triangles than Round 1 while looking EVEN LUSHER!)
  // =========================================================================
  const acroPanathenaic = [
    [-131, -24], [-116, -26], [-102, -29], [-86, -34], [-68, -34],
    [-48, -32], [-26, -34], [-4, -36], [18, -34], [34, -22], [36, -6],
  ];

  // 4a. Acropolis Karst Slopes, Cliff Crevices & Summit Seams (Views 1 & 2!)
  for (let i = 0; i < 280; i++) {
    const a = rng.range(0, TAU);
    const rx = rng.range(110, 224);
    const rz = rng.range(44, 138);
    const x = -28 + Math.cos(a) * rx;
    const z = -14 + Math.sin(a) * rz;
    if (x < -145 && z > -38 && z < 8) continue;
    addAnyShrub(x, z, 0.84, 1.72, -0.14, 0.90, true);
    if (i < 110) addFern(x + rng.range(-2.6, 2.6), z + rng.range(-2.6, 2.6), 0.85, 1.52, 0.86, true);
    if (i < 140) addWildflower(x + rng.range(-2.4, 2.4), z + rng.range(-2.4, 2.4), 0.86, 1.48, false, true);
    if (i < 55) addBloomingOleander(x + rng.range(-3.0, 3.0), z + rng.range(-3.0, 3.0), rng.range(1.20, 1.72));
  }
  // V1 SW Foreground Karst Ledges (directly populates the bare rocky ledges in v4_r1_crop6b_slopes_v1!)
  for (let i = 0; i < 220; i++) {
    const x = rng.range(-242, -88);
    const z = rng.range(-20, 86);
    if (x > -235 && x < -140 && z > -46 && z < 6) continue; // Keep Panathenaic West Ramp clear
    addGroundBotanical(cardGrassSpots, x, z, 1.05, 1.88, -0.06, { maxSlope: 0.95 });
    if (i < 145) addAnyShrub(x + rng.range(-2, 2), z + rng.range(-2, 2), 0.85, 1.68, -0.12, 0.95, true);
    if (i < 95) addFern(x + rng.range(-2, 2), z + rng.range(-2, 2), 0.88, 1.54, 0.92, true);
    if (i < 130) addWildflower(x + rng.range(-2, 2), z + rng.range(-2, 2), 0.90, 1.52, false, true);
    if (i < 88) addLavenderBush(x + rng.range(-1.8, 1.8), z + rng.range(-1.8, 1.8), 0.92, 1.62, 0.95);
    if (i < 42) addBloomingOleander(x, z, rng.range(1.22, 1.72));
  }
  // Acropolis summit perimeter seams & terrace ledges (V1 & V2 blooming violet-blue lavender/rosemary!)
  for (let i = 0; i < 64; i++) {
    const x = rng.range(-126, 52);
    const z = rng.range(-68, 40);
    if (distToPolylineWithTangent(x, z, acroPanathenaic).dist < 4.5) continue;
    addAnyShrub(x, z, 0.50, 0.96, -0.08, 0.68, true);
    if (i < 42) addLavenderBush(x + rng.range(-1.5, 1.5), z + rng.range(-1.5, 1.5), 0.72, 1.24, 0.72);
  }
  for (let i = 0; i < 150; i++) {
    const x = rng.range(-128, 46);
    const z = rng.range(-64, 38);
    if (distToPolylineWithTangent(x, z, acroPanathenaic).dist < 3.6) continue;
    addGroundBotanical(cardGrassSpots, x, z, 0.84, 1.54, -0.04);
    if (i < 85) addWildflower(x + rng.range(-1.8, 1.8), z + rng.range(-1.8, 1.8), 0.82, 1.38, false, true);
  }

  // 4b. Classical Agora Curb Seams, Stoa Bases & Hephaisteion Sanctuary Garden (Views 3 & 4!)
  for (let i = 0; i < 150; i++) {
    const x = rng.range(-498, -250);
    const z = rng.range(-545, -295);
    if (x > -410 && x < -344 && z > -490 && z < -464 && i > 20) continue; // Keep V4 plaza open
    if (queryNearestRoad(x, z).clearance < 1.8) continue;
    addAnyShrub(x, z, 0.62, 1.28, -0.08, 0.68, true);
    if (i < 65) addFern(x + rng.range(-2, 2), z + rng.range(-2, 2), 0.80, 1.36, 0.68, true);
    if (i < 28) addBloomingOleander(x + rng.range(-2, 2), z + rng.range(-2, 2), rng.range(1.10, 1.50));
  }
  // Curated Agora marble terrace & Hephaisteion retaining wall lavender clusters ONLY (zero floating dirt dots!)
  const agoraLavenderSpots = [
    [-428, -482], [-427, -472], [-426, -462], [-427, -452], [-428, -444],
    [-450, -438], [-462, -436], [-474, -440], [-456, -476], [-470, -478],
  ];
  for (const [lx, lz] of agoraLavenderSpots) {
    if (queryNearestRoad(lx, lz).clearance < 1.4) continue;
    addLavenderBush(lx, lz, 0.88, 1.30, 0.78);
    addWildflower(lx + rng.range(-1.4, 1.4), lz + rng.range(-1.4, 1.4), 0.78, 1.20, false, true);
  }
  for (let i = 0; i < 220; i++) {
    const x = rng.range(-495, -245);
    const z = rng.range(-540, -290);
    if (Math.hypot(x + 348.6, z + 468.1) < 6.5) continue;
    if (queryNearestRoad(x, z).clearance < 1.1) continue;
    addGroundBotanical(cardGrassSpots, x, z, 0.84, 1.52, -0.04);
    if (i % 2 === 0) addWildflower(x + rng.range(-1.6, 1.6), z + rng.range(-1.6, 1.6), 0.80, 1.34, false, true);
  }

  // 4c. Sanctuary of Dionysus, Theatre Parodos, Odeion Flanks & South Cliff (View 6 — 100% clear of paved court & Odeion!)
  for (let i = 0; i < 165; i++) {
    const x = rng.range(24, 240);
    const z = rng.range(64, 228);
    addAnyShrub(x, z, 0.74, 1.50, -0.10, 0.72, true);
    if (i < 75) addFern(x + rng.range(-2.2, 2.2), z + rng.range(-2.2, 2.2), 0.84, 1.46, 0.72, true);
    if (i < 34) addBloomingOleander(x + rng.range(-2.5, 2.5), z + rng.range(-2.5, 2.5), rng.range(1.15, 1.62));
  }
  // Anchor lavender/rosemary strictly along rocky Acropolis South Cliff & Sanctuary terrace walls (zero open lawn dots!)
  for (const [lx, lz] of [[52, 68], [64, 66], [78, 66], [112, 66], [126, 67], [48, 136], [52, 150], [58, 164], [142, 178], [162, 178], [184, 178]]) {
    addLavenderBush(lx, lz, 0.90, 1.40, 0.86);
    addLavenderBush(lx + rng.range(-1.6, 1.6), lz + rng.range(-1.2, 1.2), 0.78, 1.18, 0.86);
  }
  for (let i = 0; i < 240; i++) {
    const x = rng.range(26, 240);
    const z = rng.range(72, 230);
    addGroundBotanical(cardGrassSpots, x, z, 0.88, 1.64, -0.04);
    if (i < 120) addWildflower(x + rng.range(-1.8, 1.8), z + rng.range(-1.8, 1.8), 0.84, 1.40, false, true);
  }

  // 4d. Outer Kerameikos Tombs, Demosion Sema, Left-Side Olive Plain & Wall Bases (View 9!)
  for (let i = 0; i < 185; i++) {
    const x = rng.range(-940, -480);
    const z = rng.range(-1080, -680);
    if (queryNearestRoad(x, z).clearance < 1.6) continue;
    addAnyShrub(x, z, 0.76, 1.52, -0.10, 0.68, true);
    if (i < 72) addFern(x + rng.range(-2.4, 2.4), z + rng.range(-2.4, 2.4), 0.84, 1.44, 0.68, true);
    if (i < 32) addBloomingOleander(x + rng.range(-2.8, 2.8), z + rng.range(-2.8, 2.8), rng.range(1.18, 1.64));
  }
  for (let i = 0; i < 290; i++) {
    const x = rng.range(-940, -460);
    const z = rng.range(-1080, -680);
    if (queryNearestRoad(x, z).clearance < 0.9) continue;
    addGroundBotanical(cardGrassSpots, x, z, 0.96, 1.72, -0.04);
    if (i < 150) addWildflower(x + rng.range(-2.0, 2.0), z + rng.range(-2.0, 2.0), 0.86, 1.42, false, true);
  }

  // 4e. Themistoclean Wall Base & Road Gutter Greenery (breaks wall-to-ground seams everywhere!)
  for (let i = 0; i < THEMISTOCLEAN_WALL_RING.length; i++) {
    const [x0, z0] = THEMISTOCLEAN_WALL_RING[i];
    const [x1, z1] = THEMISTOCLEAN_WALL_RING[(i + 1) % THEMISTOCLEAN_WALL_RING.length];
    const segLen = Math.hypot(x1 - x0, z1 - z0);
    const nx = -(z1 - z0) / segLen;
    const nz = (x1 - x0) / segLen;
    const nPts = Math.max(3, Math.floor(segLen / 38));
    for (let k = 0; k < nPts; k++) {
      const t = (k + rng.range(0.15, 0.85)) / nPts;
      const bx = x0 + (x1 - x0) * t;
      const bz = z0 + (z1 - z0) * t;
      const side = rng.chance(0.7) ? 1 : -1;
      const off = rng.range(4.2, 8.8);
      const wx = bx + nx * side * off;
      const wz = bz + nz * side * off;
      if (queryNearestRoad(wx, wz).clearance < 2.2) continue;
      addAnyShrub(wx, wz, 0.78, 1.46, -0.08);
      addGroundBotanical(cardGrassSpots, wx + rng.range(-2.5, 2.5), wz + rng.range(-2.5, 2.5), 0.96, 1.62, -0.04);
      if (rng.chance(0.48)) addWildflower(wx + rng.range(-2.2, 2.2), wz + rng.range(-2.2, 2.2), 0.84, 1.38);
    }
  }

  // 4f. V6 Round 2 Canonical Landmarks Framing + V1 Acropolis Cliff Ledges + V6 Right-Side Theatre Lawn!
  // Strictly outside every monument's canonical footprint (castShadow = false for >= 34 FPS).
  const v6LandmarkFraming = [
    { cx: -165, cz: -155, rMin: 26.5, rMax: 32.5, nCyp: 8,  nShrub: 14, syMin: 1.05, syMax: 1.48 }, // Areopagus Rotunda
    { cx:  285, cz:   55, rMin: 26.5, rMax: 32.5, nCyp: 8,  nShrub: 14, syMin: 1.05, syMax: 1.48 }, // Kydathenaion Rotunda
    { cx: -652, cz: -708, rMin: 26.5, rMax: 32.0, nCyp: 7,  nShrub: 12, syMin: 1.00, syMax: 1.42 }, // Kerameikos Rotunda
    { cx: -355, cz: -408, rMin: 24.5, rMax: 30.0, nCyp: 6,  nShrub: 14, syMin: 0.95, syMax: 1.32 }, // Agora SW Nymphaeum
    { cx: -596, cz: -844, rMin: 28.5, rMax: 35.0, nCyp: 9,  nShrub: 16, syMin: 1.08, syMax: 1.50 }, // Academy Peristyle
  ];
  for (const lm of v6LandmarkFraming) {
    // Framing columnar dark-emerald cypress ring / avenue pairs
    for (let k = 0; k < lm.nCyp; k++) {
      const ang = (k / lm.nCyp) * TAU + rng.range(-0.14, 0.14);
      const rad = rng.range(lm.rMin, lm.rMax);
      const wx = lm.cx + Math.cos(ang) * rad;
      const wz = lm.cz + Math.sin(ang) * rad;
      if (isWater(wx, wz) || isInsideMonumentFootprint(wx, wz, 2.0) || isBlockingHeroCamera(wx, wz)) continue;
      if (queryNearestRoad(wx, wz).clearance < 3.5) continue;
      cypressesNoShadow.push(makeCypressSpot(wx, wz, rng.range(lm.syMin, lm.syMax)));
    }
    // Lush blooming crimson oleander & deep violet lavender perimeter beds
    for (let k = 0; k < lm.nShrub; k++) {
      const ang = (k / lm.nShrub) * TAU + rng.range(-0.18, 0.18);
      const rad = rng.range(lm.rMin - 1.5, lm.rMax - 0.5);
      const wx = lm.cx + Math.cos(ang) * rad;
      const wz = lm.cz + Math.sin(ang) * rad;
      if (queryNearestRoad(wx, wz).clearance < 2.0) continue;
      if (k % 2 === 0) {
        addLavenderBush(wx, wz, 0.98, 1.52, 0.85);
      } else {
        addGroundBotanical(cardMaquisSpots, wx, wz, 1.02, 1.38, -0.08, { maxSlope: 0.80, pad: 0.6, tint: [0.72, 0.90, 0.66] });
        addGroundBotanical(cardFlowerSpots, wx + rng.range(-0.5, 0.5), wz + rng.range(-0.5, 0.5), 0.95, 1.42, 0.36, {
          maxSlope: 0.80,
          pad: 0.55,
          tint: rng.chance(0.55) ? [1.22, 0.36, 0.44] : [0.96, 0.46, 1.18],
        });
      }
    }
  }

  // V1 Acropolis Cliff Ledges: Lush dark-emerald cypress clusters & purple/crimson flowering rock maquis (crop7, sbs_1!)
  // Strictly positioned on lower/mid karst rock ledges clear of Propylaea & Athena Nike sightline.
  const v1CliffCypresses = [
    [-190, 44, 0.96], [-182, 52, 1.04], [-172, 46, 0.88], [-164, 54, 0.94],
    [-144, 46, 0.92], [-136, 56, 1.00], [-122, 54, 0.90], [-108, 48, 0.86],
    [-152, 36, 0.84], [-118, 38, 0.88],
  ];
  for (const [cx, cz, sc] of v1CliffCypresses) {
    if (!isBlockingHeroCamera(cx, cz) && !isInsideBuildingCore(cx, cz, 1.5)) {
      cypressesNoShadow.push(makeCypressSpot(cx, cz, sc));
    }
    for (let m = 0; m < 3; m++) {
      const mx = cx + rng.range(-4.8, 4.8);
      const mz = cz + rng.range(-4.2, 4.2);
      if (m === 0) addLavenderBush(mx, mz, 1.05, 1.55, 0.95);
      else {
        addGroundBotanical(cardMaquisSpots, mx, mz, 1.05, 1.45, -0.06, { maxSlope: 0.95, pad: 0.4, tint: [0.68, 0.88, 0.62] });
        addGroundBotanical(cardFlowerSpots, mx + rng.range(-0.4, 0.4), mz + rng.range(-0.4, 0.4), 0.95, 1.38, 0.34, {
          maxSlope: 0.95,
          pad: 0.4,
          tint: m === 1 ? [1.18, 0.38, 0.48] : [0.92, 0.48, 1.18], // crimson/purple flowering rock maquis!
        });
      }
    }
  }

  // V6 Bare Right-Side Theatre Lawn: Lush olive & dark-emerald cypress clusters framing Theatre east wing -> Odeion slope!
  const v6EastLawnClusters = [
    { x: 138, z: 68, kind: 'cypress', sc: 1.08 },
    { x: 146, z: 64, kind: 'olive',   sc: 1.12 },
    { x: 155, z: 70, kind: 'cypress', sc: 1.16 },
    { x: 164, z: 66, kind: 'olive',   sc: 1.06 },
    { x: 128, z: 112, kind: 'olive',  sc: 0.98 },
    { x: 126, z: 122, kind: 'cypress', sc: 0.94 },
    { x: 130, z: 126, kind: 'olive',  sc: 0.92 },
    { x: 128, z: 134, kind: 'cypress', sc: 0.96 },
  ];
  for (const spot of v6EastLawnClusters) {
    if (isInsideBuildingCore(spot.x, spot.z, 1.2) || isBlockingHeroCamera(spot.x, spot.z)) continue;
    if (spot.kind === 'cypress') cypressesNoShadow.push(makeCypressSpot(spot.x, spot.z, spot.sc));
    else olivesANoShadow.push(makeOliveSpot(spot.x, spot.z, spot.sc));
    addLavenderBush(spot.x + rng.range(-2.2, 2.2), spot.z + rng.range(-2.2, 2.2), 0.92, 1.40, 0.85);
    addGroundBotanical(cardMaquisSpots, spot.x + rng.range(-2.8, 2.8), spot.z + rng.range(-2.8, 2.8), 0.95, 1.35, -0.06, { maxSlope: 0.85, pad: 0.5 });
  }

  // =========================================================================
  // 6. SPAWN ALL PHOTOGRAMMETRY 3D GLBs (V6 DEEP EMERALD & GOLDEN-SAGE MEDITERRANEAN CANOPIES!)
  // =========================================================================
  spawnPhotogramSpecies(root, {
    url: '/external_assets/pbr/models/trees/olive_tree_a.glb',
    name: 'attica-olives-searsia',
    spots: olivesA,
    noShadowSpots: olivesANoShadow,
    foliageTint: 0xa6be88,   // Rich Attic olive: deep emerald-olive interior + sunlit golden-sage crown!
    sunlitAlbedo: 0x9cb46e,
    shadowFill: 0x2d4425,
    transTint: 0xdce68c,
    barkTint: 0xd8d0c2,      // Weathered silvery-grey olive bark
    roughness: 0.78,
    alphaTest: 0.45,
    trans: 0.52,
    crownLift: 0.24,
    ambientFill: 0.11,
    bounceAmt: 0.12,
    refHeight: 5.8,
    swayAmp: 0.14,
    swaySeed: 1.1,
    castFoliageShadow: true,
  });
  spawnPhotogramSpecies(root, {
    url: '/external_assets/pbr/models/trees/olive_tree_b.glb',
    name: 'attica-olives-island',
    spots: olivesB,
    noShadowSpots: olivesBNoShadow,
    foliageTint: 0x9eb680,
    sunlitAlbedo: 0x92aa66,
    shadowFill: 0x283e20,
    transTint: 0xd6e084,
    barkTint: 0xdad2c4,
    roughness: 0.78,
    alphaTest: 0.45,
    trans: 0.50,
    crownLift: 0.23,
    ambientFill: 0.11,
    bounceAmt: 0.12,
    refHeight: 6.4,
    swayAmp: 0.15,
    swaySeed: 2.3,
    castFoliageShadow: true,
  });

  // Oriental Plane Trees & Courtyard Shade Figs (mottled sycamore bark_platanus + deep emerald-olive shadowed interior & golden-sage top!)
  spawnPhotogramSpecies(root, {
    url: '/external_assets/pbr/models/trees/plane_tree_a.glb',
    name: 'attica-planes-a',
    spots: planesA,
    noShadowSpots: planesANoShadow,
    foliageTint: 0x8ab25c,   // Rich emerald-olive Oriental plane with luminous sunlit crown
    sunlitAlbedo: 0x7ea446,
    shadowFill: 0x223b1a,
    transTint: 0xd8ec70,
    barkTint: 0xdcd4c4,
    roughness: 0.76,
    alphaTest: 0.45,
    trans: 0.52,
    crownLift: 0.23,
    ambientFill: 0.10,
    bounceAmt: 0.11,
    refHeight: 11.4,
    swayAmp: 0.22,
    swaySeed: 3.7,
    castFoliageShadow: true,
    usePlatanusBark: true,
  });
  spawnPhotogramSpecies(root, {
    url: '/external_assets/pbr/models/trees/plane_tree_b.glb',
    name: 'attica-planes-b',
    spots: planesB,
    noShadowSpots: planesBNoShadow,
    foliageTint: 0x82aa56,
    sunlitAlbedo: 0x749a40,
    shadowFill: 0x1e3617,
    transTint: 0xd2e668,
    barkTint: 0xdad2c2,
    roughness: 0.76,
    alphaTest: 0.45,
    trans: 0.50,
    crownLift: 0.22,
    ambientFill: 0.10,
    bounceAmt: 0.11,
    refHeight: 10.2,
    swayAmp: 0.20,
    swaySeed: 4.9,
    castFoliageShadow: true,
    usePlatanusBark: true,
  });

  // Iconic Greek Umbrella Stone Pines (Pinus pinea — deep emerald-pine interior + golden-green umbrella crown)
  spawnPhotogramSpecies(root, {
    url: '/external_assets/pbr/models/trees/stone_pine.glb',
    name: 'attica-stone-pines',
    spots: stonePines,
    noShadowSpots: stonePinesNoShadow,
    foliageTint: 0x749854,
    sunlitAlbedo: 0x547838,
    shadowFill: 0x1a3315,
    transTint: 0xaac85c,
    barkTint: 0xd0b898,
    roughness: 0.80,
    alphaTest: 0.45,
    trans: 0.34,
    crownLift: 0.19,
    ambientFill: 0.09,
    bounceAmt: 0.10,
    refHeight: 12.2,
    swayAmp: 0.20,
    swaySeed: 6.1,
    castFoliageShadow: true,
  });

  // Tall Mediterranean Italian Cypresses (Cupressus sempervirens — V6 deep dramatic dark-emerald evergreen #1e3b1b-#3a5d2e + warm golden tips, media/shot1.jpg!)
  spawnPhotogramSpecies(root, {
    url: '/external_assets/pbr/models/trees/cypress.glb',
    name: 'attica-cypresses',
    spots: cypresses,
    noShadowSpots: cypressesNoShadow,
    foliageTint: 0x4c6e3d,
    sunlitAlbedo: 0x3a5d2e,
    shadowFill: 0x172e14,
    transTint: 0x8ea84c,
    barkTint: 0xc2b498,
    roughness: 0.82,
    alphaTest: 0.46,
    trans: 0.28,
    crownLift: 0.16,
    ambientFill: 0.08,
    bounceAmt: 0.08,
    refHeight: 12.6,
    swayAmp: 0.24,
    swaySeed: 7.4,
    castFoliageShadow: true,
  });

  // Hero close-up 3D Photogrammetry Ground Botanicals (lean ~300 total near foreground cameras, castShadow = false!)
  spawnPhotogramSpecies(root, {
    url: '/external_assets/pbr/models/trees/shrub_02.glb',
    name: 'attica-shrub-02-hero',
    spots: shrub02HeroSpots,
    foliageTint: 0xc8d8b0,
    sunlitAlbedo: 0x94ad68,
    shadowFill: 0x566840,
    transTint: 0xe2ec9e,
    roughness: 0.82,
    alphaTest: 0.38,
    trans: 0.38,
    crownLift: 0.26,
    ambientFill: 0.22,
    refHeight: 1.25,
    swayAmp: 0.05,
    swaySeed: 9.1,
    castFoliageShadow: false,
  });
  spawnPhotogramSpecies(root, {
    url: '/external_assets/pbr/models/trees/fern_02.glb',
    name: 'attica-fern-02-hero',
    spots: fern02HeroSpots,
    foliageTint: 0xc8de9e,
    sunlitAlbedo: 0x8eb058,
    shadowFill: 0x506834,
    transTint: 0xe4f496,
    roughness: 0.74,
    alphaTest: 0.38,
    trans: 0.42,
    crownLift: 0.26,
    ambientFill: 0.22,
    refHeight: 0.72,
    swayAmp: 0.045,
    swaySeed: 11.7,
    castFoliageShadow: false,
    forceFoliage: true,
  });
  spawnPhotogramSpecies(root, {
    url: '/external_assets/pbr/models/trees/flower_gazania.glb',
    name: 'attica-flower-gazania-hero',
    spots: flowerHeroSpots,
    foliageTint: 0xf8f0dc,
    sunlitAlbedo: 0xdcc878,
    shadowFill: 0x6e784a,
    transTint: 0xffe89c,
    roughness: 0.72,
    alphaTest: 0.38,
    trans: 0.38,
    crownLift: 0.22,
    ambientFill: 0.18,
    refHeight: 0.48,
    swayAmp: 0.04,
    swaySeed: 12.9,
    castFoliageShadow: false,
    forceFoliage: true,
  });

  // Ultra-lean 6-tri Crossed-Card Mediterranean Maquis, Lavender/Rosemary, Wildflowers/Oleanders & Grass/Reeds
  spawnCrossedCardSpecies(root, {
    name: 'attica-maquis-cards',
    kind: 'maquis',
    spots: cardMaquisSpots,
    w: 1.45,
    h: 1.15,
    nCards: 3,
    tint: 0xbad09c,
    sunlitAlbedo: 0x6e9048,
    shadowFill: 0x2e4622,
    crownLift: 0.20,
    ambientFill: 0.14,
    swayAmp: 0.045,
    swaySeed: 15.1,
  });
  spawnCrossedCardSpecies(root, {
    name: 'attica-lavender-cards',
    kind: 'lavender',
    spots: cardLavenderSpots,
    w: 1.22,
    h: 0.92,
    nCards: 3,
    tint: 0xf4ebff,
    sunlitAlbedo: 0x8e6ae6,
    shadowFill: 0x3b4e38,
    transTint: 0xd6b8ff,
    crownLift: 0.24,
    ambientFill: 0.16,
    swayAmp: 0.042,
    swaySeed: 15.7,
  });
  spawnCrossedCardSpecies(root, {
    name: 'attica-wildflower-cards',
    kind: 'flower',
    spots: cardFlowerSpots,
    w: 0.95,
    h: 0.65,
    nCards: 3,
    tint: 0xf8f2e6,
    sunlitAlbedo: 0xd8ca84,
    shadowFill: 0x687248,
    crownLift: 0.20,
    ambientFill: 0.16,
    swayAmp: 0.04,
    swaySeed: 16.3,
  });
  spawnCrossedCardSpecies(root, {
    name: 'attica-grass-cards',
    kind: 'grass',
    spots: cardGrassSpots,
    w: 1.25,
    h: 0.68,
    nCards: 3,
    tint: 0xe2e8be,
    sunlitAlbedo: 0xa4b068,
    shadowFill: 0x5c683a,
    crownLift: 0.20,
    ambientFill: 0.16,
    swayAmp: 0.055,
    swaySeed: 17.5,
  });

  // =========================================================================
  // 7. DELICATE EMERALD HEDERA IVY CURTAINS (2.5x Richer across V1, V2, V6, V9!)
  // =========================================================================
  const ivyCurtains = [];
  const pushIvy = (x, y, z, outX, outZ, sx = 1.0, sy = 1.0) => {
    const len = Math.hypot(outX, outZ) || 1;
    const nx = outX / len;
    const nz = outZ / len;
    const v = rng.range(0.84, 1.12);
    ivyCurtains.push({
      x, y, z,
      yaw: Math.atan2(nx, nz),
      sx, sy,
      cr: v * rng.range(0.92, 1.05),
      cg: v * rng.range(0.96, 1.06),
      cb: v * rng.range(0.86, 1.00),
    });
  };

  // Acropolis Retaining Walls (upper + lower cascading karst ledges — V1, V2, V6!)
  const acroWallPts = [
    [-145, -45], [-100, -76], [-35, -82], [40, -68], [105, -42],
    [118, -5], [96, 36], [35, 56], [-45, 56], [-115, 36], [-152, 8],
  ];
  for (let i = 0; i < acroWallPts.length - 1; i++) {
    const [x0, z0] = acroWallPts[i];
    const [x1, z1] = acroWallPts[i + 1];
    const dx = x1 - x0;
    const dz = z1 - z0;
    const segLen = Math.hypot(dx, dz);
    const outX = dz / segLen;
    const outZ = -dx / segLen;
    const topY = Math.max(heightAt(x0, z0), heightAt(x1, z1), 146) + 1.55;
    const nPatches = Math.max(5, Math.floor(segLen / 5.5));
    for (let k = 0; k < nPatches; k++) {
      if (rng.chance(0.18)) continue;
      const t = (k + 0.2 + rng.random() * 0.6) / nPatches;
      const wx = x0 + dx * t;
      const wz = z0 + dz * t;
      pushIvy(wx + outX * 1.52, topY, wz + outZ * 1.52, outX, outZ, rng.range(0.82, 1.55), rng.range(0.95, 2.05));
      if (rng.chance(0.45)) {
        // Lower tier karst ledge ivy cascading down the Acropolis cliff face!
        pushIvy(wx + outX * 3.8, topY - rng.range(4.5, 9.5), wz + outZ * 3.8, outX, outZ, rng.range(0.85, 1.45), rng.range(0.90, 1.75));
      }
      if (rng.chance(0.32)) {
        pushIvy(wx - outX * 1.52, topY, wz - outZ * 1.52, -outX, -outZ, rng.range(0.65, 1.15), rng.range(0.65, 1.15));
      }
    }
  }

  // Athena Nike SW Bastion & Chalkotheke Wall Eaves (V1 hero!)
  {
    const nike = MONUMENTS_406BCE.athena_nike;
    const ny = heightAt(nike.enu[0], nike.enu[1]) + 3.4;
    pushIvy(nike.enu[0] - 5.6, ny, nike.enu[1] + 2.5, -0.7, 0.7, 0.95, 1.45);
    pushIvy(nike.enu[0] + 1.2, ny, nike.enu[1] + 6.7, 0.1, 1.0, 1.05, 1.55);
    pushIvy(nike.enu[0] - 5.8, ny, nike.enu[1] - 3.2, -1.0, -0.2, 0.90, 1.35);
    pushIvy(nike.enu[0] - 3.2, ny - 3.8, nike.enu[1] + 5.8, -0.4, 0.9, 1.00, 1.45);

    const ch = MONUMENTS_406BCE.chalkotheke;
    const cYaw = bearingToRotY(ch.bearingDeg);
    const cCos = Math.cos(cYaw);
    const cSin = Math.sin(cYaw);
    const cy = heightAt(ch.enu[0], ch.enu[1]) + 6.0;
    for (const along of [-16, -8, 0, 8, 16]) {
      const lx = along;
      const lz = -ch.W * 0.5 - 0.18;
      const wx = ch.enu[0] + lx * cCos + lz * cSin;
      const wz = ch.enu[1] - lx * cSin + lz * cCos;
      pushIvy(wx, cy, wz, -cSin, -cCos, rng.range(0.72, 1.18), rng.range(0.70, 1.15));
    }
  }

  // Aiakeion solid enclosure walls in the Agora (V3!)
  for (const faceSign of [1, -1]) {
    const m = MONUMENTS_406BCE.aiakeion;
    const rot = bearingToRotY(m.bearingDeg || 0);
    const fwdX = Math.sin(rot);
    const fwdZ = Math.cos(rot);
    const rightX = Math.cos(rot);
    const rightZ = -Math.sin(rot);
    const halfW = (m.W || 24) * 0.44;
    const halfD = (m.D || m.L || 12) * 0.52;
    const baseY = heightAt(m.enu[0], m.enu[1]) + 3.4;
    const cnt = faceSign > 0 ? 5 : 4;
    for (let k = 0; k < cnt; k++) {
      const u = ((k + 0.5) / cnt) * 2 - 1;
      const along = u * halfW + rng.range(-1.2, 1.2);
      const wx = m.enu[0] + rightX * along + fwdX * halfD * faceSign;
      const wz = m.enu[1] + rightZ * along + fwdZ * halfD * faceSign;
      pushIvy(wx, baseY, wz, fwdX * faceSign, fwdZ * faceSign, rng.range(0.85, 1.45), rng.range(0.68, 1.18));
    }
  }

  // Sanctuary of Dionysus & South Acropolis Terrace Retaining Walls (V6 cascading emerald-olive ivy!)
  const dionysusTerraceWalls = [
    [52, 68, 128, 66, 0, 1],    // Upper Acropolis south cliff wall behind Theatre (V6!)
    [48, 134, 68, 166, -1, 0.3], // West Sanctuary of Dionysus retaining terrace
    [136, 178, 198, 178, 0, 1],  // South Sanctuary retaining terrace wall
  ];
  for (const [x0, z0, x1, z1, outX, outZ] of dionysusTerraceWalls) {
    const segLen = Math.hypot(x1 - x0, z1 - z0);
    const cnt = Math.max(4, Math.floor(segLen / 7.5));
    for (let k = 0; k < cnt; k++) {
      const t = (k + 0.25 + rng.random() * 0.5) / cnt;
      const wx = x0 + (x1 - x0) * t;
      const wz = z0 + (z1 - z0) * t;
      const wy = heightAt(wx, wz) + rng.range(2.6, 4.4);
      pushIvy(wx, wy, wz, outX, outZ, rng.range(0.85, 1.45), rng.range(0.85, 1.55));
    }
  }

  // Kolonos Agoraios / Hephaisteion Eastern Terrace Retaining Wall (V3 & V4!)
  for (let k = 0; k < 7; k++) {
    const wz = -492 + k * 10.5 + rng.range(-2.0, 2.0);
    const wx = -426 + rng.range(-1.5, 1.5);
    const wy = heightAt(wx, wz) + rng.range(2.2, 3.6);
    pushIvy(wx, wy, wz, 1.0, 0.1, rng.range(0.82, 1.35), rng.range(0.75, 1.30));
  }

  const ivyAtlas = createIvyCurtainAtlas();
  const ivyMat = new THREE.MeshStandardNodeMaterial({
    color: 0xc4d4ae,
    map: ivyAtlas,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.72,
    metalness: 0.0,
  });
  ivyMat.name = 'athens-hedera-ivy';
  ivyMat.normalNode = normalViewGeometry;
  {
    const wp = positionWorld;
    const wn = normalize(normalWorldGeometry);
    const viewDir = normalize(cameraPosition.sub(wp));
    const texRgb = texture(ivyAtlas).rgb;
    const crownUp = smoothstep(-0.30, 0.85, wn.y);
    const sunWrap = clamp(dot(wn, SKY_UNIFORMS.sunDir).mul(0.5).add(0.5), 0.0, 1.0);
    const backSun = pow(max(dot(viewDir, SKY_UNIFORMS.sunDir.negate()), float(0.0)), float(2.5));
    const sageFill = mix(texRgb, color(0x3b5729), float(0.42)).mul(float(0.16));
    const sunlitIvy = mix(texRgb, color(0x58743c), float(0.40)).mul(SKY_UNIFORMS.sunColor).mul(crownUp.mul(0.45).add(sunWrap.mul(0.55))).mul(float(0.18));
    const backGlow = texRgb.mul(color(0xb0c86c)).mul(SKY_UNIFORMS.sunColor).mul(backSun.mul(0.32));
    ivyMat.emissiveNode = sageFill.add(sunlitIvy).add(backGlow);
  }
  const ivyGeo = buildIvyCurtainGeometry();
  const ivyIM = new THREE.InstancedMesh(ivyGeo, ivyMat, ivyCurtains.length);
  ivyIM.name = 'attica-cascading-ivy';
  ivyIM.castShadow = false;
  ivyIM.userData.castShadow = false;
  ivyIM.receiveShadow = true;
  {
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    for (let i = 0; i < ivyCurtains.length; i++) {
      const it = ivyCurtains[i];
      dummy.position.set(it.x, it.y, it.z);
      dummy.rotation.set(0, it.yaw, 0);
      dummy.scale.set(it.sx, it.sy, it.sx);
      dummy.updateMatrix();
      ivyIM.setMatrixAt(i, dummy.matrix);
      col.setRGB(it.cr, it.cg, it.cb);
      ivyIM.setColorAt(i, col);
    }
    ivyIM.instanceMatrix.needsUpdate = true;
    if (ivyIM.instanceColor) ivyIM.instanceColor.needsUpdate = true;
  }
  root.add(ivyIM);

  const totalTrees = olivesA.length + olivesB.length + olivesANoShadow.length + olivesBNoShadow.length
    + cypresses.length + cypressesNoShadow.length
    + planesA.length + planesB.length + planesANoShadow.length + planesBNoShadow.length
    + stonePines.length + stonePinesNoShadow.length;
  const shadowTrees = olivesA.length + olivesB.length + cypresses.length + planesA.length + planesB.length + stonePines.length;
  console.log(
    `[flora] V4 LUSH 3D flora: ${totalTrees} total trees (${shadowTrees} shadow + ${totalTrees - shadowTrees} fast, `
    + `incl. ${courtyardTreeCount} residential courtyard trees) | `
    + `${olivesA.length + olivesB.length + olivesANoShadow.length + olivesBNoShadow.length} olives, `
    + `${cypresses.length + cypressesNoShadow.length} cypresses, `
    + `${planesA.length + planesB.length + planesANoShadow.length + planesBNoShadow.length} plane/fig trees, `
    + `${stonePines.length + stonePinesNoShadow.length} stone pines | `
    + `${shrub02HeroSpots.length + cardMaquisSpots.length} shrubs/maquis, `
    + `${fern02HeroSpots.length} hero ferns, ${flowerHeroSpots.length + cardFlowerSpots.length} wildflowers/oleanders, `
    + `${cardGrassSpots.length} grass/reed clumps, ${ivyCurtains.length} Hedera ivy curtains`,
  );

  return root;
}
