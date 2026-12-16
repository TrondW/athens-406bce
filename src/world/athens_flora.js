// Real Photogrammetry 3D Mediterranean Flora & Botanical Shaders for Golden Age Athens (Summer 406 BCE).
// Pure Three.js r186.1 WebGPU + TSL powered by 100% CC0 Poly Haven 3D Scanned Botanicals:
//   - Ancient Attic Olive Trees (Olea europaea)       : searsia_lucida (olive_tree_a.glb) + island_tree_01 (olive_tree_b.glb)
//   - Agora Oriental Plane Trees (Platanus orientalis): island_tree_02 (plane_tree_a.glb) + tree_small_02 (plane_tree_b.glb)
//   - Greek Umbrella Stone Pines (Pinus pinea)        : pine_tree_01 (stone_pine.glb)
//   - Tall Italian Cypresses (Cupressus sempervirens) : fir_tree_01 sculpted columnar flame (cypress.glb)
//   - 3D Shrubs, Ferns, Wildflowers & Grass           : maquis, fern_02, flower_gazania, Blender wild oats
//   - Delicate emerald Hedera helix wall ivy          : cascading retaining wall & bastion vines
//
// WebGPU TSL Botanical Foliage Shader on every loaded tree/shrub/fern/flower:
//   - Real photographic diffuse + alpha cutout (alphaTest 0.38-0.42, DoubleSide)
//   - Backlit Subsurface Leaf Translucency (pow(clamp(dot(-sunDir, viewDir), 0, 1), 3.0))
//   - Organic Vertex Wind Sway (time) proportional to vertex height above ground
//   - Per-instance color variation across all instanced species

import * as THREE from 'three/webgpu';
import { fantasy } from '../data/period.js';
import { treeBatches } from './tree-batches.js';
import { groundSprays, oatTussock } from './street-flora.js';
import { distantTrunk, secondaryBark } from './tree-roots.js';
import {gymnasiumPlanting} from './gymnasium-groves.js';
import {clearStoaRoots} from './stoa-clearance.js';
import { plantGroves } from './grove-contact.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  color, vec2, vec3, vec4, float, uv, attribute, positionLocal, positionGeometry, positionWorld,
  normalViewGeometry, normalWorldGeometry, cameraPosition, cameraViewMatrix, transformNormalByViewMatrix,
  frontFacing, texture, clamp, abs, dot, cross, normalize, pow, sin, cos, max, min, time, mix, smoothstep,
} from 'three/tsl';
import { heightAt, normalAt, slopeAt, isWater } from './athens_heightfield.js';
import { courtGrowth } from './summit-paving.js';
import { sampleAcropolisSouthCliffPoint } from './athens_terrain_mesh.js';
import { SKY_UNIFORMS } from '../core/webgpu_sky.js';
import { WEATHER_UNIFORMS } from '../core/weather_system.js';
import { MONUMENTS_406BCE } from '../data/monuments_406bce.js';
import {
  THEMISTOCLEAN_WALL_RING,
  LONG_WALLS,
  ANCIENT_ROADS,
  ANCIENT_STREAMS,
  isInsideThemistocleanWall,
  isCivicOrWaterExcluded,
  distToPolylineWithTangent,
  queryRoadReserve as queryNearestRoad,
  classifyDeme,
} from '../city/athens_master_plan.js';
import { RNG } from '../core/rng.js';
import { bearingToRotY } from '../geo/enu.js';
import { marbleMaterial } from '../materials/marble.js';
import { insideKiln } from '../city/kerameikos-yard.js';
import {clearSacredWayPlants} from '../city/sacred-way.js';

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

// Round 53: Spatial 4x4 (dense urban) & 2x2 (lightweight LOD/groundcover) Tile Partitioning
// Reuses the exact same shared materials (0 extra WebGPU shader compiles) with tight conservative
// boundingSpheres + frustumCulled = true so off-frustum tree/flora tiles cull cleanly in BOTH main pass & CSM
// without adding hundreds of tiny draw calls for ultra-lightweight far-LOD / ground-cover batches!
const FLORA_TILE_MIN = -800;
const FLORA_TILE_MAX = 640;
const FLORA_TILE_N = 4;
const FLORA_TILE_SPAN = (FLORA_TILE_MAX - FLORA_TILE_MIN) / FLORA_TILE_N; // 360m
const FLORA_UNDERGROWTH_MAX_DIST = 130;

function floraGeoTriCount(geo) {
  if (!geo) return 0;
  if (geo.index) return (geo.index.count / 3) | 0;
  return geo.attributes?.position ? ((geo.attributes.position.count / 3) | 0) : 0;
}

function partitionFloraTiles(spots, { gridN = FLORA_TILE_N, getX = (s) => s.x, getZ = (s) => s.z } = {}) {
  if (!spots || spots.length === 0) return [];
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < spots.length; i++) {
    const x = getX(spots[i]);
    const z = getZ(spots[i]);
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  // Keep small localized batches in a single tight InstancedMesh (0 wasted draw calls!)
  if (gridN <= 1 || spots.length <= 16 || ((maxX - minX) <= 300 && (maxZ - minZ) <= 300)) {
    return [{ tag: 't0_0', items: spots }];
  }

  // Urban/citywide batches use canonical [-800..+640] grid (360m cells for 4x4, 720m for 2x2);
  // outer Attica far-LOD batches spanning beyond [-1080..+920] use data-driven gridN x gridN bounds!
  const useCanonical = minX >= -1080 && maxX <= 920 && minZ >= -1080 && maxZ <= 920;
  const gMinX = useCanonical ? FLORA_TILE_MIN : minX;
  const gSpanX = useCanonical ? ((FLORA_TILE_MAX - FLORA_TILE_MIN) / gridN) : Math.max(1, (maxX - minX) / gridN);
  const gMinZ = useCanonical ? FLORA_TILE_MIN : minZ;
  const gSpanZ = useCanonical ? ((FLORA_TILE_MAX - FLORA_TILE_MIN) / gridN) : Math.max(1, (maxZ - minZ) / gridN);

  const buckets = Array.from({ length: gridN * gridN }, () => []);
  for (let i = 0; i < spots.length; i++) {
    const sp = spots[i];
    const tx = Math.max(0, Math.min(gridN - 1, Math.floor((getX(sp) - gMinX) / gSpanX)));
    const tz = Math.max(0, Math.min(gridN - 1, Math.floor((getZ(sp) - gMinZ) / gSpanZ)));
    buckets[tz * gridN + tx].push(sp);
  }
  const nonEmpty = [];
  for (let ti = 0; ti < buckets.length; ti++) {
    if (buckets[ti].length > 0) {
      const tx = ti % gridN;
      const tz = (ti / gridN) | 0;
      nonEmpty.push({ tag: `t${tx}_${tz}`, items: buckets[ti] });
    }
  }
  return nonEmpty;
}

function finalizeFloraTileMesh(im, padM = 2.0) {
  im.instanceMatrix.needsUpdate = true;
  if (im.instanceColor) im.instanceColor.needsUpdate = true;
  im.computeBoundingBox();
  im.computeBoundingSphere();
  if (im.boundingBox && !im.boundingBox.isEmpty()) {
    const boxSphere = new THREE.Sphere();
    im.boundingBox.getBoundingSphere(boxSphere);
    if (!im.boundingSphere || boxSphere.radius < im.boundingSphere.radius) {
      im.boundingSphere = boxSphere;
    }
  }
  if (im.boundingSphere && Number.isFinite(im.boundingSphere.radius)) {
    im.boundingSphere.radius += padM;
  }
  im.frustumCulled = true;
  return im;
}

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
 * Compute per-bough volumetric canopy metadata `aCanopy = vec3(aoDepth, cardVal, cardHue)` ONCE per
 * loaded tree GLB (zero runtime draw-call cost):
 *   - Supports curved 3D V-folded 6-vert bough wings (build_botanical_models.py) AND legacy 4-vert quads
 *     cleanly without tearing geometry!
 *   - Preserves sculpted volumetric outward crown normals and computes balanced canopy interior-to-tip
 *     AO (0.40..1.00 — dappled shade without crushed pitch-black foliage cores!).
 *   - Assigns deterministic per-bough value & Mediterranean hue micro-variation across the crown.
 */
function refineTreeCanopyGeometry(geo, speciesName = '') {
  const posAttr = geo.attributes.position;
  if (!posAttr || posAttr.count < 12) return false;
  const nVerts = posAttr.count;
  const nameL = String(speciesName || '').toLowerCase();
  const isCypress = nameL.includes('cypress');
  const isStonePine = nameL.includes('pine');

  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  const minY = bb.min.y;
  const maxY = bb.max.y;
  const spanY = Math.max(0.5, maxY - minY);
  const cx = (bb.min.x + bb.max.x) * 0.5;
  const cy = minY + spanY * (isCypress ? 0.44 : isStonePine ? 0.42 : 0.50);
  const cz = (bb.min.z + bb.max.z) * 0.5;
  const maxR = Math.max(0.45, Math.hypot((bb.max.x - bb.min.x) * 0.5, (bb.max.z - bb.min.z) * 0.5));

  if (!geo.attributes.normal) geo.computeVertexNormals();
  const norAttr = geo.attributes.normal;
  const canopyArr = new Float32Array(nVerts * 3);

  const hash1 = (i, s) => {
    const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453123;
    return v - Math.floor(v);
  };

  // Curved 6-vert 4-tri 3D domed botanical sprays (check %6 FIRST so even*6 counts never mis-group as 4!)
  const groupSize = (nVerts % 6 === 0) ? 6 : (nVerts % 4 === 0 ? 4 : 1);
  if (groupSize > 1) {
    const nGroups = nVerts / groupSize;
    for (let c = 0; c < nGroups; c++) {
      const b = c * groupSize;
      let mx = 0, my = 0, mz = 0;
      for (let k = 0; k < groupSize; k++) {
        mx += posAttr.getX(b + k);
        my += posAttr.getY(b + k);
        mz += posAttr.getZ(b + k);
      }
      mx /= groupSize; my /= groupSize; mz /= groupSize;

      const r1 = hash1(c, 1.3);
      const r2 = hash1(c, 7.9);
      const r3 = hash1(c, 19.4);

      // Smooth outward volumetric crown normal blended gently with curved 3D spray dome normal
      let ox = mx - cx;
      let oy = (my - cy) * (isCypress ? 0.50 : 0.85) + (isCypress ? 0.22 : 0.36) * maxR;
      let oz = mz - cz;
      const ol = Math.hypot(ox, oy, oz) || 1.0;
      ox /= ol; oy /= ol; oz /= ol;

      // Subtle organic per-bough value jitter (0.92..1.08 — kills jarring lime-vs-black patchwork card tiles!)
      const cardVal = lerpVal(0.92, 1.08, r2);
      const cardHue = r3;

      for (let k = 0; k < groupSize; k++) {
        const vi = b + k;
        const vx = posAttr.getX(vi);
        const vy = posAttr.getY(vi);
        const vz = posAttr.getZ(vi);

        // P0-2 FIX (T25): Break macro sphere lollipop shading! Use 78% per-spray curved micro-orientation + 22% gentle radial lift
        // so EVERY individual leaf cluster catches dappled sun & deep cavity shadows across BOTH sunlit & shaded sides!
        const cBlend = isCypress ? 0.26 : 0.22;
        let nx = norAttr.getX(vi) * (1.0 - cBlend) + ox * cBlend + (r1 - 0.5) * 0.44;
        let ny = norAttr.getY(vi) * (1.0 - cBlend) + oy * cBlend + (r2 - 0.5) * 0.34;
        let nz = norAttr.getZ(vi) * (1.0 - cBlend) + oz * cBlend + (r3 - 0.5) * 0.44;
        const nl = Math.hypot(nx, ny, nz) || 1.0;
        norAttr.setXYZ(vi, nx / nl, ny / nl, nz / nl);

        // Deep volumetric interior branch cavity AO + azimuthal vertical plume crevices on cypress (`P1-1` kills smooth green socks!)
        const vh = clampVal((vy - minY) / spanY, 0.0, 1.0);
        const vr = Math.hypot(vx - cx, vz - cz);
        const expectedR = isCypress
          ? Math.max(0.24, maxR * lerpVal(0.95, 0.22, Math.pow(vh, 1.12)))
          : maxR;
        const radFrac = clampVal(vr / expectedR, 0.0, 1.0);
        const cypressCrevice = isCypress
          ? (0.76 + 0.24 * Math.sin(Math.atan2(vz - cz, vx - cx) * 8.0 + vy * 1.35))
          : 1.0;
        const rawDepth = isCypress
          ? clampVal((radFrac * 0.58 + vh * 0.42) * cypressCrevice, 0.0, 1.0)
          : clampVal(radFrac * 0.58 + vh * 0.42, 0.0, 1.0);
        const aoDepth = clampVal(0.20 + 0.80 * Math.pow(rawDepth, 1.18), 0.20, 1.0);

        canopyArr[vi * 3 + 0] = aoDepth;
        canopyArr[vi * 3 + 1] = cardVal;
        canopyArr[vi * 3 + 2] = cardHue;
      }
    }
    norAttr.needsUpdate = true;
  } else {
    for (let vi = 0; vi < nVerts; vi++) {
      const vx = posAttr.getX(vi), vy = posAttr.getY(vi), vz = posAttr.getZ(vi);
      const vh = clampVal((vy - minY) / spanY, 0.0, 1.0);
      const vr = clampVal(Math.hypot(vx - cx, vz - cz) / maxR, 0.0, 1.0);
      canopyArr[vi * 3 + 0] = clampVal(0.42 + 0.58 * Math.pow(vr * 0.55 + vh * 0.45, 1.10), 0.42, 1.0);
      canopyArr[vi * 3 + 1] = 1.0;
      canopyArr[vi * 3 + 2] = 0.5;
    }
  }

  geo.setAttribute('aCanopy', new THREE.BufferAttribute(canopyArr, 3));
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return true;
}

// Instance positions already include the ENU placement here. The
// travelling wave is shared by bark and foliage on both levels of
// detail. Only the flexible leaf tips receive the faster oscillation.
function windOffset(refHeight, amplitude, seed, leaves) {
  const h=clamp(positionGeometry.y.div(Math.max(.4,refHeight)),0,1.2);
  const field=positionLocal.x.mul(.156).add(positionLocal.z.mul(.117));
  const gust=sin(time.mul(.98).sub(field).add(seed*.081)).mul(.64)
    .add(sin(time.mul(1.57).sub(field.mul(1.76)).add(seed)).mul(.36));
  const bend=gust.mul(h.mul(h)).mul(.76);
  const flutter=leaves ? sin(time.mul(3.36).sub(field).add(positionGeometry.x.mul(2.06))
    .sub(positionGeometry.z.mul(1.82))).mul(h).mul(.107) : float(0);
  return vec3(bend.add(flutter),0,bend.mul(.71).sub(flutter.mul(.46)))
    .mul(WEATHER_UNIFORMS.windStrength.mul(amplitude));
}

/**
 * WebGPU TSL Photogrammetry Foliage Material (R26 PBR Volumetric Mediterranean Canopy):
 *   - Uses real PBR directional sun + CSM shadows via `colorNode` (preserving `map.a` & `instanceColor`!)
 *   - Sculpted outward volumetric crown normals (NO `normalViewGeometry` override!)
 *   - Deep radial/vertical canopy core AO (`aCanopy.x` on BOTH `colorNode` & `aoNode` — kills flat cones!)
 *   - Per-card value (`±22%`) & olive/emerald/golden-sage hue jitter (`aCanopy.yz`)
 *   - Restrained sunlit-tip subsurface translucency + ground bounce (75% less flat unlit emissive wash!)
 *   - Properly rooted vertex wind sway via `positionGeometry.y`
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
  hasCanopyData = false,
  isTreeCanopy = true,
  isLod = false,
  castsSelfShadow = true,
} = {}) {
  const map = rawMat?.map || null;
  if (map) {
    map.anisotropy = 16;
  }
  const norMap = rawMat?.normalMap || null;
  if (norMap) {
    norMap.anisotropy = 4;
  }
  // MeshLambertNodeMaterial avoids Three.js r186 PhysicalLightingModel's hardcoded `f90: 1` white chalk Fresnel blowout,
  // while we inject TRUE 3D leaf normal-map perturbation (`transformNormalByViewMatrix(leafN, cameraViewMatrix)`),
  // chlorophyll-tinted waxy cuticle specular, frontFacing silver-sage olive undersides, deep core AO & backlit SSS!
  const mat = new THREE.MeshLambertNodeMaterial({
    color: tint,
    map,
    alphaTest,
    reflectivity: 0.0,
    vertexColors: hasVertexColors,
    side: THREE.DoubleSide,
  });
  mat.name = name || 'athens-photogram-foliage';

  const nameLow = (name || '').toLowerCase();
  const isGrassMat = nameLow.includes('grass') || nameLow.includes('dry-straw');
  const isCypressMat = nameLow.includes('cypress');
  const isOliveMat = nameLow.includes('olive');
  const isPlaneMat = nameLow.includes('plane');
  const isPineMat = nameLow.includes('pine');
  const isDryStrawMat = nameLow.includes('dry-straw');

  if (swayAmp > .001 || isGrassMat) {
    let bend=windOffset(refHeight,swayAmp,swaySeed,true);
    if(isGrassMat){
      const h=clamp(positionGeometry.y.div(Math.max(.4,refHeight)),0,1.35);
      const droop=h.mul(h);
      bend=bend.add(vec3(positionGeometry.x.mul(.62),-.14,positionGeometry.z.mul(.62)).mul(droop));
    }
    mat.positionNode=positionLocal.add(bend);
  }

  const wp = positionWorld;
  const wn = normalize(normalWorldGeometry);
  const toCam = cameraPosition.sub(wp);
  const camDist = toCam.length();
  const viewDir = normalize(toCam);
  const texSample = map ? texture(map) : vec4(color(tint), float(1.0));
  const texRgb = texSample.rgb;

  // P1-4 FIX (T30): Cap `isLod` distAlphaBoost at `1.03` (prevents far-city T12 alpha cards from bloating into smooth pistachio gumdrop domes!)
  const distAlphaBoost = isTreeCanopy
    ? (isLod
      ? mix(float(1.0), float(1.03), smoothstep(float(80.0), float(240.0), camDist))
      : mix(float(1.0), float(isCypressMat ? 1.06 : 1.14), smoothstep(float(35.0), float(165.0), camDist)))
    : (isGrassMat
      ? mix(float(1.0), float(1.28), smoothstep(float(8.0), float(34.0), camDist))
          .mul(float(1.0).sub(smoothstep(float(40.0), float(68.0), camDist)))
      : float(1.0));
  const finalAlpha = min(float(1.0), texSample.a.mul(distAlphaBoost));
  const hFrac = clamp(positionGeometry.y.div(float(Math.max(0.5, refHeight))), 0.0, 1.0);

  // Per-pixel 3D leaf normal perturbation from baked 1024px tangent-space leaf/needle normal map!
  // Transformed cleanly into view space and assigned to `mat.normalNode` so REAL directional PBR lighting &
  // CSM shadows sculpt every individual leaf blade & needle (fixes P0-6 flat card normal override!).
  let leafN = wn;
  if (norMap && isTreeCanopy && !isLod) {
    const nm = texture(norMap).xyz.mul(2.0).sub(1.0);
    const upRef = vec3(0.0, 1.0, 0.015);
    const tAxis = normalize(cross(upRef, wn).add(vec3(1e-4, 0.0, 0.0)));
    const bAxis = normalize(cross(wn, tAxis));
    leafN = normalize(wn.add(tAxis.mul(nm.x.mul(0.92))).add(bAxis.mul(nm.y.mul(0.92))));
  }
  if (isTreeCanopy) {
    mat.normalNode = normalize(transformNormalByViewMatrix(leafN, cameraViewMatrix));
  } else if (isGrassMat) {
    // Blend grass blade normals toward terrain up-vector so distant golden straw never darkens into black confetti!
    const grassN = normalize(mix(vec3(0.0, 1.0, 0.0), wn, float(0.35)));
    mat.normalNode = normalize(transformNormalByViewMatrix(grassN, cameraViewMatrix));
  }

  // Deterministic 3D micro-leaf bough & tip speckle
  const w1 = sin(wp.x.mul(5.7).add(wp.z.mul(4.9)).add(wp.y.mul(3.1)))
    .mul(sin(wp.z.mul(6.3).sub(wp.x.mul(4.1)).add(wp.y.mul(5.3))));
  const leafCluster = w1.mul(0.5).add(0.5);
  let leafFine = leafCluster;
  if (isTreeCanopy && !isLod) {
    const w2 = sin(wp.x.mul(14.3).sub(wp.y.mul(11.7)).add(wp.z.mul(13.1)))
      .mul(sin(wp.y.mul(15.1).add(wp.z.mul(12.3)).sub(wp.x.mul(10.7))));
    leafFine = clamp(w1.mul(0.32).add(w2.mul(0.28)).add(0.5), 0.0, 1.0);
  }

  const crownUp = smoothstep(-0.28, 0.82, leafN.y);
  const sunAlign = clamp(dot(leafN, SKY_UNIFORMS.sunDir).mul(0.5).add(0.5), 0.0, 1.0);
  const crownSun = crownUp.mul(0.35).add(sunAlign.mul(0.65));
  const tipSparkle = smoothstep(0.36, 0.84, leafFine);
  const leafChroma = clamp(texRgb.g.sub(texRgb.r.mul(0.76)).mul(5.0), 0.0, 1.0);

  const softSunTint = vec3(0.98, 0.99, 0.80);
  // P0-2 FIX (T25): Authentic desaturated late-summer Attica Mediterranean palette (ZERO neon-lime/chartreuse washout in T06/T08/T10/T12!)
  const maxLeafLinear = isCypressMat
    ? vec3(0.118, 0.144, 0.098)
    : isPineMat
      ? vec3(0.132, 0.152, 0.094)
      : isOliveMat
        ? vec3(0.152, 0.162, 0.124)
        : vec3(0.142, 0.160, 0.102);

  if (hasCanopyData && isTreeCanopy) {
    // Unified AAA WebGPU TSL Volumetric Canopy (hero 3D photogrammetry trees + nearFast + volumetric multi-lobe LODs!):
    const canData = attribute('aCanopy', 'vec3');
    const aoDepth = canData.x;
    const cardVal = canData.y;   // 0.92 .. 1.08 subtle organic bough variation
    const cardHue = canData.z;   // 0.0 (deep olive/emerald) .. 1.0 (sunlit dusty sage/olive)

    const leafDotSun = clamp(dot(leafN, SKY_UNIFORMS.sunDir), -1.0, 1.0);
    // Balanced per-cluster 3D normal micro-relief (`0.68..1.32` -> dappled micro-facets WITHOUT crushing shaded T04 hemispheres black!)
    const leafSunRelief = mix(float(0.68), float(1.32), leafDotSun.mul(0.5).add(0.5));

    const baseLeaf = min(texRgb.mul(color(tint)), maxLeafLinear.mul(1.36));
    const toneShift = clamp(cardHue.mul(0.38).add(aoDepth.mul(0.40)).add(tipSparkle.mul(0.22)), 0.0, 1.0);
    const hueTarget = mix(color(shadowFill), color(sunlitAlbedo), toneShift);
    // P1-2 FIX (T30): Crisp sunlit Platanus micro-cavity contrast (`coreMin: 0.36` on planes, `0.42` others, `fineVar: 0.80..1.20`)
    // paired with decoupled `aoNode` and un-occluded shadow-side `skyHemFill` (ZERO matte sunlit flattening AND ZERO black crush!)
    const coreMin = isPlaneMat ? 0.36 : 0.42;
    const coreDark = mix(float(coreMin), float(1.08), aoDepth);
    const fineVar = mix(float(0.80), float(1.20), leafFine);

    // Shadow-casting hero trees rely on REAL CSM shadows + `coreDark`;
    // non-shadow `nearFast` & `farLod` get sculpted directional contrast (`0.46..1.0` -> kills flat T12 far-city gumdrops!)
    const sunSelfOcc = castsSelfShadow
      ? float(1.0)
      : mix(float(0.46), float(1.0), smoothstep(float(-0.24), float(0.58), leafDotSun).mul(mix(float(0.36), float(1.0), aoDepth)));

    const speciesTintBlend = float(isCypressMat ? 0.30 : (isOliveMat ? 0.24 : 0.28)).mul(leafChroma);
    const unoccludedLeaf = mix(baseLeaf, hueTarget, speciesTintBlend).mul(cardVal).mul(fineVar);
    let rawAlbedo = unoccludedLeaf
      .mul(coreDark)
      .mul(leafSunRelief)
      .mul(sunSelfOcc);

    // Unmistakable two-sided Olea europaea glaucous silvery-sage undersides + grazing olive-silver shimmer (dusty sage, ZERO lime!)
    if (isOliveMat) {
      const isBackLeaf = frontFacing.select(float(0.0), float(1.0));
      const texSilver = smoothstep(0.34, 0.70, texRgb.b.div(max(texRgb.g, float(0.04))));
      const grazingSilver = pow(clamp(float(1.0).sub(abs(dot(leafN, viewDir))), 0.0, 1.0), float(2.5)).mul(0.22);
      const silverAmt = clamp(isBackLeaf.mul(0.46).add(texSilver.mul(0.22)).add(grazingSilver), 0.0, 0.54)
        .mul(leafChroma)
        .mul(mix(float(0.45), float(1.0), aoDepth));
      rawAlbedo = mix(rawAlbedo, vec3(0.20, 0.22, 0.185).mul(coreDark).mul(leafSunRelief).mul(fineVar).mul(sunSelfOcc), silverAmt);
    }

    // Crisp photographic highlight shoulder keeping sunlit outer leaves desaturated Mediterranean sage/olive (ZERO lime blowout!)
    const softAlbedo = rawAlbedo.mul(maxLeafLinear.mul(2.15)).div(rawAlbedo.add(maxLeafLinear.mul(1.22)));

    // P1-4 FIX (T30): Gentle aerial haze (`0.14` on farLod -> preserves crisp sunlit-to-shaded relief on T12 far-city crowns!)
    const distHaze = smoothstep(float(280.0), float(920.0), camDist).mul(isLod ? 0.14 : 0.18);
    const finalAlbedo = mix(softAlbedo, vec3(0.22, 0.25, 0.23), distHaze);
    mat.colorNode = vec4(finalAlbedo, finalAlpha);
    // Single-stage decoupled ambient occlusion (`0.50..1.0` -> crisp micro-cavities without squaring into black mud!)
    mat.aoNode = clamp(mix(float(0.50), float(1.0), aoDepth), 0.50, 1.0);

    // Subtle waxy leaf cuticle sun glisten strictly on sunlit upward-facing outer leaves (boosted on Platanus for crisp leaf sparkle!)
    const halfSun = normalize(SKY_UNIFORMS.sunDir.add(viewDir));
    const ndoth = clamp(dot(leafN, halfSun), 0.0, 1.0);
    const sunFront = smoothstep(-0.04, 0.58, leafDotSun);
    const waxySpecCol = isOliveMat
      ? vec3(0.26, 0.30, 0.24)
      : isPlaneMat
        ? vec3(0.26, 0.32, 0.18)
        : vec3(0.18, 0.24, 0.16);
    const waxySpec = waxySpecCol
      .mul(pow(ndoth, float(isPlaneMat ? 16.0 : 24.0)))
      .mul(sunFront)
      .mul(aoDepth)
      .mul(leafChroma)
      .mul(float(isCypressMat ? 0.10 : (isPlaneMat ? 0.26 : (isPineMat ? 0.14 : 0.16))))
      .mul(SKY_UNIFORMS.dayFactor);

    // P0-3 FIX: Rich warm golden-chartreuse backlit SSS filtering naturally through thin sunlit outer rims!
    const outerTipMask = smoothstep(0.42, 0.90, aoDepth).mul(leafChroma);
    const backSun = pow(max(dot(viewDir, SKY_UNIFORMS.sunDir.negate()), float(0.0)), float(2.2));
    const sideWrap = smoothstep(-0.20, 0.72, dot(viewDir, SKY_UNIFORMS.sunDir.negate())).mul(0.32);
    const fresnelRim = pow(clamp(float(1.0).sub(abs(dot(leafN, viewDir))), 0.0, 1.0), float(1.9));
    const scatterTerm = clamp(backSun.add(sideWrap).mul(fresnelRim.mul(0.45).add(0.55)).mul(1.05).mul(outerTipMask), 0.0, 0.95);
    const translucency = min(
      mix(finalAlbedo, color(transTint).mul(0.62), float(0.54))
        .mul(softSunTint)
        .mul(scatterTerm.mul(float(trans * 0.78)))
        .mul(SKY_UNIFORMS.dayFactor),
      vec3(0.185, 0.225, 0.075),
    );

    // P1-2 FIX (T30): Tighter `shadeGate` (`smoothstep(-0.18, 0.36, leafDotSun) * 0.94`) cuts ambient wash on sunlit Platanus leaves (`T04`/`T06`/`T08`)
    // while driving full cool sky-lit relief strictly on shaded undersides (`leafDotSun < 0`)!
    const sunExposure = smoothstep(float(-0.18), float(0.36), leafDotSun);
    const shadeGate = float(1.0).sub(sunExposure.mul(0.94));
    const skyDomeTint = vec3(0.78, 0.90, 1.06);
    const shadeRelief = clamp(aoDepth.mul(0.55).add(crownUp.mul(0.30)).add(leafSunRelief.sub(0.68).mul(0.28)), 0.0, 1.0);
    const skyBase = mix(color(shadowFill).mul(0.85), min(unoccludedLeaf, maxLeafLinear), float(0.58));
    const fillLo = isOliveMat ? 0.34 : 0.32;
    const fillHi = isOliveMat ? 0.62 : 0.58;
    const skyHemFill = skyBase
      .mul(skyDomeTint)
      .mul(mix(float(fillLo), float(fillHi), shadeRelief))
      .mul(mix(float(0.78), float(1.22), leafFine))
      .mul(shadeGate)
      .mul(SKY_UNIFORMS.dayFactor);
    const downMask = clamp(float(0.55).sub(leafN.y.mul(0.5)), 0.0, 1.0);
    const groundBounce = skyBase.mul(color(0xd2c298))
      .mul(downMask.mul(bounceAmt * 1.15).add(bounceAmt * 0.20))
      .mul(mix(float(0.55), float(1.0), aoDepth))
      .mul(shadeGate)
      .mul(SKY_UNIFORMS.dayFactor);

    mat.emissiveNode = skyHemFill.add(translucency).add(waxySpec).add(groundBounce);
  } else {
    // P0-5 FIX (T14): Ground shrubs (`med_maquis_bush`, `med_lavender_bush`), ferns, flowers & sunlit Attica dry grasses!
    // Lifted shaded-base AO (`0.74..1.00`) + warm sky fill kills crushed-black maquis inkblots (`T01`, `T05`)!
    const baseAoRamp = isCypressMat ? mix(float(0.76), float(1.0), smoothstep(0.02, 0.24, hFrac)) : float(1.0);
    const interiorAO = mix(float(isGrassMat ? 0.80 : 0.74), float(1.00), hFrac.mul(0.52).add(crownUp.mul(0.48)))
      .mul(mix(float(0.92), float(1.08), leafCluster))
      .mul(baseAoRamp);
    const canopyCol = mix(color(shadowFill), color(sunlitAlbedo), crownSun.mul(0.56).add(tipSparkle.mul(0.44)));
    const texLuma = texRgb.r.mul(0.30).add(texRgb.g.mul(0.59)).add(texRgb.b.mul(0.11));
    const dryStrawTex = vec3(texLuma.mul(1.18), texLuma.mul(1.08), texLuma.mul(0.82));
    const baseLeaf = isDryStrawMat
      ? mix(dryStrawTex, texRgb, float(0.12)).mul(color(tint))
      : texRgb.mul(color(tint));
    const rawLodCol = mix(baseLeaf, canopyCol, float(isCypressMat ? 0.40 : isDryStrawMat ? 0.56 : 0.34)).mul(interiorAO);
    const finalLodCol = isTreeCanopy ? min(rawLodCol, maxLeafLinear) : min(rawLodCol, vec3(0.36, 0.35, 0.28));
    mat.colorNode = vec4(finalLodCol, finalAlpha);
    mat.aoNode = clamp(mix(float(0.72), float(1.0), hFrac).mul(baseAoRamp), 0.70, 1.0);

    const gSunExp = smoothstep(float(-0.15), float(0.60), dot(wn, SKY_UNIFORMS.sunDir));
    const gShadeGate = float(1.0).sub(gSunExp.mul(0.62));
    const baseFill = finalLodCol
      .mul(vec3(0.84, 0.92, 1.02))
      .mul(mix(float(isGrassMat ? 0.32 : 0.32), float(isGrassMat ? 0.44 : 0.48), crownUp.mul(0.5).add(hFrac.mul(0.5))))
      .mul(gShadeGate)
      .mul(SKY_UNIFORMS.dayFactor);
    const backSun = pow(max(dot(viewDir, SKY_UNIFORMS.sunDir.negate()), float(0.0)), float(2.8));
    const fresnelRim = pow(clamp(float(1.0).sub(abs(dot(wn, viewDir))), 0.0, 1.0), float(2.2));
    const scatterTerm = clamp(backSun.mul(fresnelRim.mul(0.45).add(0.55)).mul(0.68), 0.0, 0.68);
    const translucency = min(
      mix(finalLodCol, color(transTint).mul(0.42), float(0.42))
        .mul(softSunTint)
        .mul(scatterTerm.mul(float(trans * 0.36)))
        .mul(SKY_UNIFORMS.dayFactor),
      vec3(0.085, 0.110, 0.038),
    );
    const downMask = clamp(float(0.55).sub(wn.y.mul(0.5)), 0.0, 1.0);
    const groundBounce = finalLodCol.mul(color(0xb8a478)).mul(downMask.mul(bounceAmt * 0.68).add(bounceAmt * 0.14)).mul(SKY_UNIFORMS.dayFactor);

    mat.emissiveNode = baseFill.add(translucency).add(groundBounce);
  }
  return mat;
}

/**
 * WebGPU TSL Photogrammetry Bark / Wood Material (R49 2-Scale Photographic Fissured Bark):
 *   - Matte `MeshLambertNodeMaterial` (zero backlit white Fresnel glare!) with real Poly Haven bark
 *     diffuse + normal map sampled at BOTH macro (1x) & fine close-up (2.8x) UV detail so foreground trunks
 *     in `10` Grove (`crop_07`) show crisp fissured silvery-grey olive & plated pine bark (ZERO zebra stripes!)
 *   - Dusty warm limestone earth blend right at the root collar (0..0.75m) so flared roots grow naturally out of soil
 *   - Lifted backlit ambient bounce so shaded camera-facing trunks reveal rich gnarled wood relief!
 */
function createPhotogramBarkMaterial(rawMat, {
  name,
  tint = 0xdcd4c6,
  roughness = 0.94,
  refHeight = 6.0,
  swayAmp = 0.07,
  swaySeed = 0.0,
  usePlatanusBark = false,
} = {}) {
  const platanus = usePlatanusBark ? getPlatanusBarkTextures() : null;
  const barkMap = platanus?.map || rawMat?.map || null;
  if (barkMap) {
    barkMap.wrapS = THREE.RepeatWrapping;
    barkMap.wrapT = THREE.RepeatWrapping;
    barkMap.anisotropy = 8;
  }
  const barkNor = platanus?.normalMap || rawMat?.normalMap || null;
  if (barkNor) {
    barkNor.wrapS = THREE.RepeatWrapping;
    barkNor.wrapT = THREE.RepeatWrapping;
  }
  const mat = new THREE.MeshLambertNodeMaterial({
    color: tint,
    map: barkMap,
    normalMap: barkNor,
    normalScale: new THREE.Vector2(1.9, 1.9),
    reflectivity: 0.0,
  });
  mat.name = name || 'athens-photogram-bark';

  const nameL = (name || '').toLowerCase();
  const isOliveBark = nameL.includes('olive');
  const isPineBark = nameL.includes('pine');
  const isPlaneBark = nameL.includes('plane');
  const isCypressBark = nameL.includes('cypress');

  const wp = positionWorld;
  const lp = positionGeometry;
  const wn = normalize(normalWorldGeometry);
  const sunWrap = clamp(dot(wn, SKY_UNIFORMS.sunDir).mul(0.5).add(0.5), 0.0, 1.0);

  // Dual-scale real Poly Haven bark detail — calibrated in LINEAR color space (`SRGBColorSpace` texture reads in linear 0.02..0.24!):
  //   - Platanus (`isPlaneBark`): unmistakable exfoliating cream-buff / dusty-olive / warm-taupe camouflage plates (ZERO vertical stripes!)
  //   - Pinus pinea (`isPineBark`): deep charcoal-fissured armored polygonal plates with warm reddish-cinnamon upper trunk!
  //   - Olea europaea (`isOliveBark`): deeply fluted weathered silvery-ash gnarled wood!
  const uvBase = uv();
  let baseBark;
  let photoCrevice;
  if (isPlaneBark && barkMap) {
    // P1-1 FIX (T12): Unmistakable crisp-edged exfoliating Platanus orientalis camouflage plates (creamy-buff / olive-khaki / dark brown flakes!)
    const plMacro = texture(barkMap, uvBase.mul(vec2(1.4, 1.6))).rgb;
    const plFine = texture(barkMap, uvBase.mul(vec2(3.6, 4.0))).rgb;
    const plRaw = mix(plMacro, plFine, float(0.40));
    const plLuma = plRaw.r.mul(0.30).add(plRaw.g.mul(0.59)).add(plRaw.b.mul(0.11));
    photoCrevice = smoothstep(float(0.032), float(0.115), plLuma);
    // Crisp organic 3D peeling camouflage plate field (sharp smoothstep edges -> authentic flaking sycamore bark, ZERO blurry airbrushing!)
    const p3 = lp.mul(vec3(3.1, 2.4, 3.1));
    const warp = sin(p3.y.mul(1.7).add(p3.z.mul(1.9))).mul(0.55).add(cos(p3.x.mul(2.3).sub(p3.y.mul(1.4))).mul(0.45));
    const plateField = sin(p3.x.mul(1.9).add(warp)).mul(cos(p3.y.mul(1.5).sub(p3.z.mul(1.7)).add(warp.mul(0.7))))
      .mul(0.5).add(0.5).add(photoCrevice.sub(0.5).mul(0.42));
    const plateCream = smoothstep(float(0.58), float(0.66), plateField);
    const plateDark = float(1.0).sub(smoothstep(float(0.26), float(0.35), plateField));
    const darkScale = vec3(0.11, 0.095, 0.075);
    const olivePlate = vec3(0.28, 0.30, 0.21);
    const creamFlake = vec3(0.54, 0.50, 0.40);
    const plCamo = mix(mix(olivePlate, creamFlake, plateCream), darkScale, plateDark.mul(0.88));
    const plPhoto = pow(max(plRaw, vec3(0.012)), vec3(0.58)).mul(color(tint));
    baseBark = min(mix(plPhoto, plCamo, float(0.58)), vec3(0.54, 0.50, 0.41));
  } else if (isPineBark && barkMap) {
    // P1-3 FIX (T24): Authentic photogrammetry-led vertically fissured warm cinnamon-terracotta & ash-grey Pinus pinea bark (ZERO zebra bands!)
    const pnMacro = texture(barkMap, uvBase.mul(vec2(2.6, 1.5))).rgb;
    const pnDetail = texture(barkMap, uvBase.mul(vec2(5.8, 3.2))).rgb;
    const pnRaw = mix(pnMacro, pnDetail, float(0.48));
    const pnLuma = pnRaw.r.mul(0.30).add(pnRaw.g.mul(0.59)).add(pnRaw.b.mul(0.11));
    // Subtle vertical longitudinal bark grooves (NO cross-horizontal ring bands!) blended organically with real Poly Haven bark texture
    const vRib = sin(uvBase.x.mul(22.0).add(sin(uvBase.y.mul(4.0)).mul(0.9))).mul(0.5).add(0.5);
    const vFine = cos(uvBase.x.mul(44.0).sub(uvBase.y.mul(3.5))).mul(0.5).add(0.5);
    const vertGroove = smoothstep(float(0.12), float(0.72), vRib.mul(0.65).add(vFine.mul(0.35)));
    photoCrevice = clamp(smoothstep(float(0.022), float(0.145), pnLuma).mul(0.68).add(vertGroove.mul(0.32)), 0.0, 1.0);
    const pineUpperWarm = smoothstep(float(1.2), float(6.0), lp.y);
    const ashPlate = vec3(0.42, 0.35, 0.28);
    const cinnPlate = vec3(0.58, 0.34, 0.19);
    const plateCol = mix(ashPlate, cinnPlate, clamp(pineUpperWarm.mul(0.62).add(vRib.mul(0.32)), 0.0, 1.0));
    const fissureCol = vec3(0.14, 0.098, 0.068);
    const plated = mix(fissureCol, plateCol, photoCrevice);
    const photoTone = pow(max(pnRaw, vec3(0.014)), vec3(0.56)).mul(color(tint));
    baseBark = min(mix(photoTone, plated, float(0.56)), vec3(0.56, 0.37, 0.23));
  } else if (isCypressBark) {
    // P1-5 FIX (T30): Crisp high-frequency longitudinal fibrous Italian Cypress bark (eliminates smooth clay bole in T02 macro!)
    const cyMacro = barkMap ? texture(barkMap, uvBase.mul(vec2(5.2, 2.0))).rgb : vec3(0.30, 0.25, 0.20);
    const cyFine = barkMap ? texture(barkMap, uvBase.mul(vec2(11.0, 4.2))).rgb : vec3(0.30, 0.25, 0.20);
    const cyRaw = mix(cyMacro, cyFine, float(0.50));
    const cyLuma = cyRaw.r.mul(0.30).add(cyRaw.g.mul(0.59)).add(cyRaw.b.mul(0.11));
    const ribA = sin(lp.x.mul(52.0).add(lp.z.mul(48.0)).add(lp.y.mul(2.8))).mul(0.5).add(0.5);
    const ribB = cos(lp.x.mul(92.0).sub(lp.z.mul(84.0)).add(lp.y.mul(4.6))).mul(0.5).add(0.5);
    const fibrous = ribA.mul(0.58).add(ribB.mul(0.42));
    photoCrevice = clamp(smoothstep(float(0.022), float(0.145), cyLuma).mul(0.50).add(fibrous.mul(0.50)), 0.0, 1.0);
    const deepGroove = vec3(0.11, 0.092, 0.074);
    const ridgeAsh = vec3(0.32, 0.27, 0.22);
    const silverStrip = vec3(0.44, 0.39, 0.33);
    const cyStrips = mix(mix(deepGroove, ridgeAsh, smoothstep(float(0.18), float(0.68), photoCrevice)), silverStrip, smoothstep(float(0.74), float(0.95), photoCrevice));
    baseBark = mix(pow(max(cyRaw, vec3(0.012)), vec3(0.55)).mul(color(tint)), cyStrips, float(0.68));
  } else {
    const barkTexMacro = barkMap ? texture(barkMap, uvBase.mul(vec2(isOliveBark ? 2.1 : 1.5, isOliveBark ? 2.4 : 1.7))).rgb : vec3(0.45, 0.40, 0.34);
    const barkTexDetail = barkMap ? texture(barkMap, uvBase.mul(vec2(isOliveBark ? 4.8 : 3.6, isOliveBark ? 4.4 : 3.2))).rgb : vec3(0.45, 0.40, 0.34);
    const barkTexRaw = mix(barkTexMacro, barkTexDetail, float(0.52));
    const barkLumaLin = barkTexRaw.r.mul(0.30).add(barkTexRaw.g.mul(0.59)).add(barkTexRaw.b.mul(0.11));
    photoCrevice = smoothstep(float(0.028), float(0.165), barkLumaLin);
    const barkTexRgb = pow(max(barkTexRaw, vec3(0.012)), vec3(0.54));
    const patinaCol = isOliveBark ? vec3(0.45, 0.44, 0.39) : vec3(0.34, 0.31, 0.26);
    const rawBark = barkTexRgb.mul(color(tint)).mul(mix(float(0.56), float(1.24), photoCrevice));
    const weatheredBark = mix(rawBark, patinaCol.mul(mix(float(0.52), float(1.22), photoCrevice)), float(0.36));
    baseBark = min(weatheredBark, vec3(0.48, 0.44, 0.38));
  }

  // P0-2 FIX (T27): Crisp vertical bark relief down to soil (light `0.24` dust on cypress so fluted bark never turns smooth clay, `0.42` warm soil-grey on olive/plane!)
  const rootWarp = sin(lp.x.mul(7.5).add(lp.z.mul(6.8))).mul(0.22).add(photoCrevice.sub(0.5).mul(0.36));
  const rootDust = float(1.0).sub(smoothstep(-0.35, 0.78, lp.y.add(rootWarp)));
  const dustCol = isOliveBark ? vec3(0.34, 0.30, 0.24) : vec3(0.40, 0.35, 0.26);
  const dustAmt = isCypressBark ? 0.22 : 0.42;
  // A small reduction at the root flare connects the bark to the
  // shelter on the soil. Keep the high-frequency ridges in the shadows.
  const shade = float(1).sub(rootDust.mul(.29));
  mat.colorNode = mix(baseBark, dustCol, rootDust.mul(dustAmt)).mul(shade);

  // Balanced shaded-side bark fill so foreground backlit trunks (`T01`, `T03`, `T04`) reveal crisp bark fissures & camouflage!
  const barkFill = baseBark.mul(sunWrap.mul(0.16).add(mix(float(0.20), float(0.36), photoCrevice)));
  const rootEarthBlend = color(0x8c7b5c).mul(rootDust.mul(0.06));
  mat.emissiveNode = barkFill.add(rootEarthBlend).mul(shade).mul(SKY_UNIFORMS.dayFactor);

  if (swayAmp > .001) {
    mat.positionNode=positionLocal.add(windOffset(refHeight,swayAmp,swaySeed,false));
  }
  return mat;
}

/**
 * Round 42 [08]: Sculpt subtle organic helical fluting, knotted burls & natural limb bend onto
 * photogrammetric olive trunks so smooth Y-forks read as gnarled ancient Attic Olea europaea!
 */
function gnarlOliveBarkGeometry(geo) {
  // Keep subtle extra gnarl enhancement on olive trunks (R46 GLBs already have sculpted root flares & helical fluting!)
  const posAttr = geo.attributes.position;
  if (!posAttr || posAttr.count < 12) return;
  geo.computeBoundingBox();
  const minY = geo.boundingBox.min.y;
  const spanY = Math.max(0.5, geo.boundingBox.max.y - minY);
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i), y = posAttr.getY(i), z = posAttr.getZ(i);
    const h = Math.max(0, (y - minY) / spanY);
    const r = Math.hypot(x, z);
    const ang = Math.atan2(z, x);
    const flute = (Math.sin(ang * 5.0 + h * 7.5) * 0.008 + Math.cos(ang * 3.0 - h * 11.0) * 0.006) * Math.min(1.0, h * 3.0);
    const bendX = Math.sin(h * 3.0) * 0.032 * h;
    const bendZ = Math.cos(h * 2.4 + 0.8) * 0.024 * h;
    const dirX = r > 0.01 ? x / r : 1;
    const dirZ = r > 0.01 ? z / r : 0;
    posAttr.setXYZ(i, x + dirX * flute + bendX, y, z + dirZ * flute + bendZ);
  }
  posAttr.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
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

// Preserve the actual proportion of each crown when mapping boughs
// into the species' 2 x 2 spray atlas.
function buildPhotogramLodGeometry(srcGeo, isFol, crown, species) {
  srcGeo.computeBoundingBox();
  const bb = srcGeo.boundingBox;
  if (!isFol) return distantTrunk(bb,crown??bb);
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

  {
    const midY = (minY + maxY) * 0.5;
    const isColumnar = h > rAvg * 2.4;
    const isUmbrellaPine = species.includes('pine');

    const pushVertex = (px, py, pz, u, v) => {
      pos.push(px, py, pz);
      let nx = (px - cx) / Math.max(0.25, rAvg);
      let ny = (py - midY) / Math.max(0.25, h * 0.5) + 0.42;
      let nz = (pz - cz) / Math.max(0.25, rAvg);
      const nl = Math.hypot(nx, ny, nz) || 1;
      norm.push(nx / nl, ny / nl, nz / nl);
      uv.push(u, v);
      return vBase++;
    };

    // Helper: add a full 2x2 atlas cell billboard/tilted bough card (ZERO sliced edges!)
    const addCellQuad = (p0, p1, p2, p3, cellIdx) => {
      const cellX = cellIdx % 2;
      const cellY = Math.floor(cellIdx / 2) % 2;
      const u0 = cellX * 0.5 + 0.012;
      const u1 = (cellX + 1) * 0.5 - 0.012;
      const v0 = 1.0 - (cellY + 1) * 0.5 + 0.012;
      const v1 = 1.0 - cellY * 0.5 - 0.012;
      const i0 = pushVertex(p0[0], p0[1], p0[2], u0, v0);
      const i1 = pushVertex(p1[0], p1[1], p1[2], u1, v0);
      const i2 = pushVertex(p2[0], p2[1], p2[2], u1, v1);
      const i3 = pushVertex(p3[0], p3[1], p3[2], u0, v1);
      idx.push(i0, i1, i2, i0, i2, i3);
    };

    if (isColumnar) {
      // P1-1 FIX (T25): Asymmetric stepped feathered Mediterranean cypress plume LOD (ZERO smooth pointed bowling-pin cones in T12!)
      const tiers = [
        { yb: minY - h * 0.08, yt: minY + h * 0.36, w: rAvg * 0.96, n: 4, phase: 0.22, lean: 0.16 },
        { yb: minY + h * 0.20, yt: minY + h * 0.62, w: rAvg * 1.16, n: 4, phase: 0.74, lean: 0.24 },
        { yb: minY + h * 0.46, yt: minY + h * 0.85, w: rAvg * 0.88, n: 4, phase: 1.28, lean: 0.22 },
        { yb: minY + h * 0.70, yt: maxY + h * 0.06, w: rAvg * 0.54, n: 3, phase: 0.52, lean: 0.18 },
      ];
      let cellCounter = 0;
      for (let ti = 0; ti < tiers.length; ti++) {
        const tr = tiers[ti];
        for (let c = 0; c < tr.n; c++) {
          const ang = (c / tr.n) * Math.PI + tr.phase;
          const dx = Math.cos(ang), dz = Math.sin(ang);
          const ox = -dz * rAvg * tr.lean * ((c % 2) ? 1 : -1) + ((c + ti) % 3 - 1) * rAvg * 0.10;
          const oz =  dx * rAvg * tr.lean * ((c % 2) ? 1 : -1) + ((c * 2 + ti) % 3 - 1) * rAvg * 0.10;
          const wJitter = tr.w * (0.88 + ((c * 7 + ti * 3) % 5) * 0.06);
          const lower = tr.yb + ((c*7+ti*3)%5)*.018*h;
          const rise = .026*h*((c%3)-1);
          const ytJitter = tr.yt + ((c % 2) ? 0.04 : -0.05) * h;
          addCellQuad(
            [cx + ox - dx * wJitter, lower+rise, cz + oz - dz * wJitter],
            [cx + ox + dx * wJitter, lower-rise, cz + oz + dz * wJitter],
            [cx + ox * 0.5 + dx * wJitter * 0.78, ytJitter, cz + oz * 0.5 + dz * wJitter * 0.78],
            [cx + ox * 0.5 - dx * wJitter * 0.78, ytJitter, cz + oz * 0.5 - dz * wJitter * 0.78],
            cellCounter++,
          );
        }
      }
    } else if (isUmbrellaPine) {
      // P0-1 FIX (T27): Deeper convex 12-card sculpted Pinus pinea dome LOD (`yRim..yTop` deepened 45% -> NEVER flattens into horizontal pancakes in T03/T05/T12!)
      const yRim = minY - h * 0.14;
      const yMid = minY + h * 0.50;
      const yTop = maxY + h * 0.28;
      const wRad = rAvg * 1.10;
      // 6 outer sloping rim skirts wrapping downward around the parasol perimeter (gives thick rounded 3D umbrella silhouette from T12!)
      for (let c = 0; c < 6; c++) {
        const ang = (c / 6) * TAU + 0.24;
        const dx = Math.cos(ang), dz = Math.sin(ang);
        const tx = -dz, tz = dx;
        const rOut = wRad * 1.04;
        const rIn = wRad * 0.36;
        const halfW = wRad * 0.66;
        const yOff = Math.sin(c*2.39)*h*.116;
        addCellQuad(
          [cx + dx * rOut - tx * halfW, yRim + yOff, cz + dz * rOut - tz * halfW],
          [cx + dx * rOut + tx * halfW, yRim + yOff, cz + dz * rOut + tz * halfW],
          [cx + dx * rIn + tx * halfW * 0.78, yTop - yOff * 0.3, cz + dz * rIn + tz * halfW * 0.78],
          [cx + dx * rIn - tx * halfW * 0.78, yTop - yOff * 0.3, cz + dz * rIn - tz * halfW * 0.78],
          c,
        );
      }
      // 6 steeply pitched inner dome arches rising smoothly to a convex rounded Mediterranean crown apex!
      for (let c = 0; c < 6; c++) {
        const ang = (c / 6) * Math.PI + 0.42;
        const dx = Math.cos(ang), dz = Math.sin(ang);
        const lean = wRad * 0.24 * ((c % 2) ? 1 : -1);
        addCellQuad(
          [cx - dx * wRad * 0.92 - dz * lean, yMid - h * 0.28, cz - dz * wRad * 0.92 + dx * lean],
          [cx + dx * wRad * 0.92 - dz * lean, yMid - h * 0.28, cz + dz * wRad * 0.92 + dx * lean],
          [cx + dx * wRad * 0.62 + dz * lean * 0.6, yTop + h * 0.06, cz + dz * wRad * 0.62 - dx * lean * 0.6],
          [cx - dx * wRad * 0.62 + dz * lean * 0.6, yTop + h * 0.06, cz - dz * wRad * 0.62 - dx * lean * 0.6],
          c + 2,
        );
      }
    } else {
      // P1-4 FIX (T30): Asymmetric multi-lobe sculpted Olive & Oriental Plane LOD (varied card heights/widths -> ZERO smooth gumdrop mounds in T12!)
      const yB = minY - h * 0.08;
      const yT = maxY + h * 0.10;
      const wR = rAvg * 1.12;
      for (let c = 0; c < 6; c++) {
        const ang = (c / 6) * Math.PI + 0.18;
        const dx = Math.cos(ang), dz = Math.sin(ang);
        const lean = rAvg * (0.14 + (c % 3) * 0.06) * ((c % 2) ? 1 : -1);
        const wJ = wR * (0.78 + ((c * 7) % 5) * 0.09);
        const hBot = yB + ((c % 2) ? h * 0.08 : 0.0);
        const hTop = yT + (((c * 3) % 5) - 2) * h * 0.09;
        addCellQuad(
          [cx - dx * wJ - dz * lean, hBot, cz - dz * wJ + dx * lean],
          [cx + dx * wJ - dz * lean, hBot, cz + dz * wJ + dx * lean],
          [cx + dx * wJ * 0.88 + dz * lean, hTop, cz + dz * wJ * 0.88 - dx * lean],
          [cx - dx * wJ * 0.88 + dz * lean, hTop, cz - dz * wJ * 0.88 - dx * lean],
          c,
        );
      }
      for (let k = 0; k < 2; k++) {
        const yCap = minY + h * (0.44 + k * 0.28);
        const a = k * 0.92 + 0.35;
        const ca = Math.cos(a) * wR * (0.86 - k * 0.12), sa = Math.sin(a) * wR * (0.86 - k * 0.12);
        addCellQuad(
          [cx - ca + sa, yCap, cz - sa - ca],
          [cx + ca + sa, yCap + h * 0.06, cz + sa - ca],
          [cx + ca - sa, yCap + h * 0.14, cz + sa + ca],
          [cx - ca - sa, yCap + h * 0.08, cz - sa + ca],
          k + 2,
        );
      }
    }
  }

  const lodGeo = new THREE.BufferGeometry();
  lodGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  lodGeo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  lodGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  lodGeo.setIndex(idx);
  // P0-7: Bake matching volumetric `aCanopy` core-to-tip AO (`[0.26..1.00]`) onto EVERY far-LOD foliage mesh so distant
  // hillside & citywide trees (`T04`, `T06`, `T12`) share the EXACT shaded-core volumetric depth & palette of hero trees!
  {
    const nV = pos.length / 3;
    const can = new Float32Array(nV * 3);
    for (let i = 0; i < nV; i++) {
      const px = pos[i * 3], py = pos[i * 3 + 1], pz = pos[i * 3 + 2];
      const vh = clampVal((py - minY) / Math.max(0.5, h), 0.0, 1.0);
      const vr = clampVal(Math.hypot(px - cx, pz - cz) / Math.max(0.4, rAvg * 1.15), 0.0, 1.0);
      const ao = clampVal(0.26 + 0.74 * Math.pow(vr * 0.55 + vh * 0.45, 1.10), 0.26, 1.0);
      can[i * 3 + 0] = ao;
      can[i * 3 + 1] = 0.95 + ((i * 37) % 10) * 0.01;
      can[i * 3 + 2] = ((i * 53) % 100) / 100.0;
    }
    lodGeo.setAttribute('aCanopy', new THREE.BufferAttribute(can, 3));
  }
  lodGeo.computeBoundingSphere();
  return lodGeo;
}

// Per-camera full-detail 3D tree radii covering ALL 12 tree shots & 24 citywide views
// (ZERO close-up or mid-range bowling-pin/lollipop LODs in T01–T12!)
const NEAR_FULL_DETAIL_CAMERAS = [
  [92, 106, 225],     // T11/T12 Theatre Eye-Level & Acropolis South Slope full-detail hillside!
  [118, 224, 210],    // T12 V6 Theatre of Dionysus & Odeion
  [217, 65, 145],     // 01 Street of the Tripods
  [-114, -42, 175],   // Acropolis Summit & Propylaea
  [-348, -478, 195],  // T08 Classical Agora & Stoas
  [-455, -558, 175],  // T06 Panathenaic Way & Eridanos Bridge
  [-455, -455, 130],  // Hephaisteion Sacred Garden
  [-760, -855, 200],  // T07 Dipylon Gate & Kerameikos
  [154, -220, 155],   // T09 Kydathenaion Residential Street
  [-525, -120, 160],  // Melite Hillside Houses & Terraces
  [-110, 104, 165],   // T01/T02/T03/T05 Open Sanctuary Botanical Grove
  [335, 250, 195],    // T10 Ilissos Aqueduct, Bronze Rotunda & Parkland
  [620, 385, 260],    // T04 Phaedrus Plane, Olympieion & Ilissos Valley
  [-639, -7, 185],    // V5 Pnyx Democratic Assembly
  [-228, 54, 135],    // Acropolis West Approach
];

/** True if (x, z) is within a hero camera's full-detail radius -> use full-detail 3D GLB; far hills use lean LODs! */
function isNearHeroCamera(x, z) {
  for (let i = 0; i < NEAR_FULL_DETAIL_CAMERAS.length; i++) {
    const c = NEAR_FULL_DETAIL_CAMERAS[i];
    const dx = x - c[0];
    const dz = z - c[1];
    if (dx * dx + dz * dz < c[2] * c[2]) return true;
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
  streetDetailMaxDist = null,
} = {}) {
  const totalCount = (spots?.length || 0) + (noShadowSpots?.length || 0);
  if (totalCount === 0) return;

  const p = _floraGltfLoader.loadAsync(url)
      .then(async (gltf) => {
        gltf.scene.updateMatrixWorld(true);
        const meshes = [];
        gltf.scene.traverse((o) => {
          if (o.isMesh && o.geometry) meshes.push(o);
        });
        if (meshes.length === 0) {
          console.warn(`[flora] empty GLB scene: ${url}`);
          return null;
        }

        const speciesGroup = new THREE.Group();
        speciesGroup.name = name;

        const dummy = new THREE.Object3D();
        const col = new THREE.Color();
        const barkCol = new THREE.Color();

        // Both parts of a tree must cross the streaming boundary together.
        // Keep tighter per-mesh draw bounds for the frustum itself.
        const crown=new THREE.Box3(), standsByTile=new Map();
        if(castFoliageShadow){
          for(const m of meshes) {
            const raw=Array.isArray(m.material)?m.material[0]:m.material;
            if(!isFoliageMaterial(raw,m.name,forceFoliage))continue;
            m.geometry.computeBoundingBox();
            crown.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld));
          }
        }
        const paired=!crown.isEmpty();
        let tiledMeshCount = 0;
        const populateBatch = (geo, mat, batchSpots, batchTag, isFol, doCast) => {
          if (!batchSpots || batchSpots.length === 0) return;
          const swayPad = isFol ? Math.max(2.0, swayAmp * 8.0) : 1.5;
          const totalBatchTris = floraGeoTriCount(geo) * batchSpots.length;
          // Heavy tree/foliage batches (>= 80k tris), shadow-casting batches, and >=40k nearfast batches get 4x4 tiling;
          // medium nearfast (20k..40k) gets 3x3; far-LOD & other medium batches get 2x2; tiny (<25k) stay 1 compact mesh!
          const isLodBatch = String(batchTag).includes('-lod');
          const isNearFastBatch = String(batchTag).includes('-nearfast');
          const gridN = (paired && !isLodBatch) || doCast
            ? 4
            : (isLodBatch
              ? 2
              : (isNearFastBatch
                ? (totalBatchTris >= 40000 ? 4 : (totalBatchTris >= 20000 ? 3 : 2))
                : (totalBatchTris >= 80000 ? 4 : (totalBatchTris >= 25000 ? 2 : 1))));
          const tiles = partitionFloraTiles(batchSpots, { gridN });
          for (let ti = 0; ti < tiles.length; ti++) {
            const { tag, items } = tiles[ti];
            const im = new THREE.InstancedMesh(geo, mat, items.length);
            im.name = `${name}-${isFol ? 'foliage' : 'bark'}-${batchTag}-${tag}`;
            // Each near tree has a second, lightweight representation at
            // the same root. Keep the original distant groves independent.
            if(paired&&isNearFastBatch)im.userData.treeTier='near';
            if(batchTag.endsWith('-lod-backup'))im.userData.treeTier='far';
            im.castShadow = doCast;
            im.userData.castShadow = doCast;
            im.receiveShadow = true;
            if (streetDetailMaxDist != null) {
              im.userData.streetDetailMaxDist = streetDetailMaxDist;
            } else if (isNearFastBatch && !isLodBatch && (paired || totalBatchTris >= 20000)) {
              // Coarse outer streaming limit. The paired root selector handles individual trees.
              im.userData.streetDetailMaxDist = 210;
            }

            for (let i = 0; i < items.length; i++) {
              const sp = items[i];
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
            const stands=treeBatches(finalizeFloraTileMesh(im,swayPad),swayPad);
            if(paired&&!isLodBatch){
              const key=batchTag.slice(batchTag.indexOf('-'))+'-'+tag;
              if(!standsByTile.has(key))standsByTile.set(key,im.boundingSphere.clone());
              const sphere=standsByTile.get(key);
              sphere.union(im.boundingSphere);
              for(const stand of stands)stand.userData.streamingSphere=sphere;
            }
            for(const stand of stands)speciesGroup.add(stand);
            tiledMeshCount+=stands.length;
          }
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
          const hasCanopyData = (isFol && castFoliageShadow) ? refineTreeCanopyGeometry(geo, name) : false;
          if (!isFol && (name || '').toLowerCase().includes('olive')) {
            gnarlOliveBarkGeometry(geo);
          }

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
                hasCanopyData,
                isTreeCanopy: castFoliageShadow,
              })
            : createPhotogramBarkMaterial(rawMat, {
                name: `${name}-bark-${mi}`,
                tint: barkTint,
                roughness: 0.90,
                refHeight,
                swayAmp,
                swaySeed,
                usePlatanusBark,
              });

          // The same near-tree placements cast trunk and crown shadows.
          // The larger secondary groves retain their analytical shading.
          if (isFol && !castFoliageShadow) mat.userData.groundFlora = true;
          populateBatch(geo, mat, spots, `${mi}-hero`, isFol, castFoliageShadow);
          if (noShadowSpots.length > 0) {
            const nearFastMat = isFol
              ? createPhotogramFoliageMaterial(rawMat, {
                  name: `${name}-fol-noshadow-${mi}`,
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
                  hasCanopyData,
                  isTreeCanopy: castFoliageShadow,
                  castsSelfShadow: false,
                })
              : mat;
            if (useLodForFast) {
              const nearFast = [];
              const farLod = [];
              for (let i = 0; i < noShadowSpots.length; i++) {
                const sp = noShadowSpots[i];
                if (isNearHeroCamera(sp.x, sp.z)) nearFast.push(sp);
                else farLod.push(sp);
              }
              const secondary=paired && !isFol && nearFast.length ? await secondaryBark(geo) : geo;
              populateBatch(secondary, nearFastMat, nearFast, `${mi}-nearfast`, isFol, false);
              if (farLod.length > 0 || (paired && nearFast.length)) {
                const fastGeo = buildPhotogramLodGeometry(geo, isFol, paired ? crown : null, name);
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
                      hasCanopyData: Boolean(fastGeo.attributes.aCanopy),
                      isTreeCanopy: castFoliageShadow,
                      isLod: true,
                      castsSelfShadow: false,
                    })
                  : mat;
                if(paired)populateBatch(fastGeo,fastMat,nearFast,`${mi}-lod-backup`,isFol,false);
                populateBatch(fastGeo, fastMat, farLod, `${mi}-lod`, isFol, false);
                const fIdx = fastGeo.index ? fastGeo.index.count : fastGeo.attributes.position.count;
                lodTris += Math.round(fIdx / 3);
              }
            } else {
              populateBatch(geo, nearFastMat, noShadowSpots, `${mi}-fast`, isFol, false);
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
          + `${fastCount} fast (${lodTris || totalTris}t/inst) across ${tiledMeshCount} spatial tiles`,
        );
        return speciesGroup;
      }).catch((err) => {
        console.warn(`[flora] failed to load ${url}:`, err?.message || err);
        return null;
      });

  _floraModelPromises.push(p);
}

// ════════════════════════════════════════════════════════════════════════════
// 2b. ULTRA-LEAN 12-TRI CROSSED-CARD MEDITERRANEAN GROUND COVER (GRASS, MAQUIS, WILDFLOWERS)
// Saves ~4.4M alpha-tested triangles vs heavy ground GLBs while carpeting every slope & verge!
// ════════════════════════════════════════════════════════════════════════════

function createGroundBotanicalAtlas(kind) {
  const S = 512;
  const cv = document.createElement('canvas');
  cv.width = S;
  cv.height = S;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  const rng = new RNG(`athens-card-${kind}-v5`);

  if (kind === 'grass') {
    // Keep the tips inside the atlas so no blade is cut square at its edges.
    for (let i = 0; i < 68; i++) {
      const fan = rng.range(-1, 1);
      const bx = S * (0.50 + 0.28 * fan);
      const tx = S * (0.50 + 0.39 * fan + rng.range(-0.08, 0.08));
      const ty = S * (rng.range(0.05, 0.58) + 0.27 * fan * fan);
      const cx = lerpVal(bx, tx, 0.28);
      const cy = lerpVal(S, ty, 0.87);
      const half = rng.range(2.4, 4.7);
      const g = ctx.createLinearGradient(bx, S, tx, ty);
      const dry = rng.chance(0.62);
      g.addColorStop(0, dry ? '#665031' : '#494621');
      g.addColorStop(0.55, dry ? '#a79452' : '#7f843d');
      g.addColorStop(1, dry ? '#d1b674' : '#acaf5d');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(bx - half, S);
      ctx.quadraticCurveTo(cx - half, cy, tx, ty);
      ctx.quadraticCurveTo(cx + half, cy, bx + half, S);
      ctx.fill();
    }
  } else if (kind === 'maquis') {
    // A shared woody base with looser, uneven leaf pairs at the shoot tips.
    ctx.lineCap = 'round';
    for (let s = 0; s < 21; s++) {
      const bx = S * rng.range(.36,.64);
      const tx = S * rng.range(.08,.92);
      const ty = S * rng.range(.11,.53);
      const cx = (bx + tx) * 0.5 + (rng.random() - 0.5) * 50;
      const cy = lerpVal(S,ty,rng.range(.49,.83));
      ctx.strokeStyle = mixHex('#4a3e2c', '#685942', rng.random());
      ctx.lineWidth = rng.range(3.2,5.8);
      ctx.beginPath();
      ctx.moveTo(bx, S - 4);
      ctx.quadraticCurveTo(cx, cy, tx, ty);
      ctx.stroke();
      const pairs = rng.int(7,12);
      for (let k = 0; k < pairs*2; k++) {
        const t = .22 + Math.floor(k/2)/(pairs-1)*.76 + rng.range(-.018,.018);
        const omt = 1 - t;
        const px = omt * omt * bx + 2 * omt * t * cx + t * t * tx;
        const py = omt * omt * (S - 4) + 2 * omt * t * cy + t * t * ty;
        const side = (k % 2 === 0) ? -1 : 1;
        const tangent = Math.atan2(omt*(cy-S+4)+t*(ty-cy),omt*(cx-bx)+t*(tx-cx));
        const la = tangent + side * rng.range(.43,1.29);
        const len = rng.range(17,32);
        const wid = rng.range(5.3,9.2);
        ctx.save();
        ctx.translate(px + Math.cos(la) * len * 0.45, py + Math.sin(la) * len * 0.45);
        ctx.rotate(la);
        // Tapered pointed Mediterranean lanceolate leaf with subtle shadow/midrib depth
        ctx.fillStyle = mixHex('#2e4720', '#7c944c', t * 0.55 + rng.random() * 0.45, (rng.random() - 0.5) * 0.14);
        ctx.beginPath();
        ctx.moveTo(-len * 0.55, 0);
        ctx.quadraticCurveTo(0, -wid, len * 0.55, 0);
        ctx.quadraticCurveTo(0, wid, -len * 0.55, 0);
        ctx.fill();
        ctx.restore();
      }
    }
  } else if (kind === 'lavender') {
    // Blooming Mediterranean violet-blue lavender & silvery-sage rosemary terrace bush (512px crisp detail!)
    ctx.lineCap = 'round';
    for (let s = 0; s < 34; s++) {
      const bx = S * (0.24 + rng.random() * 0.52);
      const tx = S * (0.08 + rng.random() * 0.84);
      const ty = S * (0.34 + rng.random() * 0.30);
      ctx.strokeStyle = mixHex('#587048', '#8aa272', rng.random());
      ctx.lineWidth = 3.6 + rng.random() * 2.0;
      ctx.beginPath();
      ctx.moveTo(bx, S - 2);
      ctx.quadraticCurveTo((bx + tx) * 0.5, S * 0.70, tx, ty);
      ctx.stroke();
      for (let k = 0; k < 10; k++) {
        const t = 0.22 + (k / 9) * 0.76;
        const lx = lerpVal(bx, tx, t) + (rng.random() - 0.5) * 22;
        const ly = lerpVal(S - 10, ty, t) + (rng.random() - 0.5) * 16;
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate((rng.random() - 0.5) * 1.4);
        ctx.fillStyle = mixHex('#5c764a', '#9eb486', rng.random());
        ctx.beginPath();
        ctx.ellipse(0, 0, 12.0, 3.8, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    }
    for (let i = 0; i < 24; i++) {
      const bx = S * (0.24 + rng.random() * 0.52);
      const tx = S * (0.14 + rng.random() * 0.72);
      const ty = S * (0.14 + rng.random() * 0.32);
      ctx.strokeStyle = '#627a4e';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(bx, S - 4);
      ctx.quadraticCurveTo((bx + tx) * 0.5, S * 0.56, tx, ty + 42);
      ctx.stroke();
      const spikeLen = 40 + rng.random() * 34;
      const dx = (tx - bx) * 0.14;
      for (let f = 0; f < 10; f++) {
        const ft = f / 9;
        const fx = tx - dx * (1 - ft) + (rng.random() - 0.5) * 11;
        const fy = ty + (1 - ft) * spikeLen;
        const r = (6.8 + rng.random() * 4.0) * (1.05 - ft * 0.35);
        ctx.fillStyle = mixHex('#726e8c', '#a8a2bc', rng.random(), (rng.random() - 0.5) * 0.08);
        ctx.beginPath();
        ctx.ellipse(fx, fy, r * 0.90, r * 0.60, rng.random() * Math.PI, 0, TAU);
        ctx.fill();
      }
    }
  } else {
    // Crisp 512px Mediterranean blooming oleander / wildflower bush with slender lanceolate leaves & delicate petals!
    ctx.lineCap = 'round';
    for (let i = 0; i < 30; i++) {
      const bx = S * (0.22 + rng.random() * 0.56);
      const tx = S * (0.08 + rng.random() * 0.84);
      const ty = S * (0.12 + rng.random() * 0.50);
      const cx = (bx + tx) * 0.5 + (rng.random() - 0.5) * 40;
      const cy = S * 0.62;
      ctx.strokeStyle = '#485d2e';
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.moveTo(bx, S - 2);
      ctx.quadraticCurveTo(cx, cy, tx, ty);
      ctx.stroke();
      // Slender oleander/cistus foliage leaves along each flowering stem
      for (let k = 0; k < 7; k++) {
        const t = 0.25 + (k / 6) * 0.62;
        const omt = 1 - t;
        const px = omt * omt * bx + 2 * omt * t * cx + t * t * tx;
        const py = omt * omt * (S - 2) + 2 * omt * t * cy + t * t * ty;
        const side = (k % 2 === 0) ? -1 : 1;
        const la = Math.atan2(ty - cy, tx - cx) + side * 0.65;
        ctx.save();
        ctx.translate(px + Math.cos(la) * 8, py + Math.sin(la) * 8);
        ctx.rotate(la);
        ctx.fillStyle = mixHex('#385226', '#6e8844', rng.random());
        ctx.beginPath();
        ctx.moveTo(-11, 0); ctx.quadraticCurveTo(0, -4.2, 11, 0); ctx.quadraticCurveTo(0, 4.2, -11, 0);
        ctx.fill();
        ctx.restore();
      }
      // Delicate 5-petal blossom cluster
      const petals = 5;
      const pr = 9 + rng.random() * 8.5;
      for (let p = 0; p < petals; p++) {
        const a = (p / petals) * TAU + rng.random() * 0.3;
        ctx.fillStyle = mixHex('#dfd8cc', '#ffffff', rng.random());
        ctx.beginPath();
        ctx.ellipse(tx + Math.cos(a) * pr * 0.68, ty + Math.sin(a) * pr * 0.68, pr * 0.60, pr * 0.34, a, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = '#dcb244';
      ctx.beginPath();
      ctx.arc(tx, ty, pr * 0.26, 0, TAU);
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
  // Canvas backing stores premultiply RGB by alpha. Upload the straight
  // pixels directly to retain edge colour through every filtered mip.
  const tex = new THREE.DataTexture(new Uint8Array(d.buffer,d.byteOffset,d.byteLength), S, S);
  tex.flipY = true;
  tex.generateMipmaps = true;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.name = `athens-card-${kind}`;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function plantOats(root, name, spots, dry, swaySeed) {
  if (!spots.length) return;
  const geo = oatTussock(dry);
  const mat = new THREE.MeshLambertNodeMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mat.name = name + '-fol-0';
  mat.userData.groundFlora = true;
  mat.positionNode = positionLocal.add(windOffset(.56, .025, swaySeed, true));
  const triangles = floraGeoTriCount(geo) * spots.length;
  const grid = triangles >= 80000 ? 4 : triangles >= 25000 ? 2 : 1;
  instanceGround(root, name + '-foliage-0-hero', geo, mat, spots, grid, 2);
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
  const geo = groundSprays(w, h, Math.max(7, nCards * 2 + 2));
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
  mat.userData.groundFlora = true;
  instanceGround(root, name, geo, mat, spots, 2, Math.max(1.5, swayAmp * 6.0));
}

function instanceGround(root, name, geo, mat, spots, gridN, swayPad) {
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const tiles = partitionFloraTiles(spots, { gridN });
  for (let ti = 0; ti < tiles.length; ti++) {
    const { tag, items } = tiles[ti];
    const im = new THREE.InstancedMesh(geo, mat, items.length);
    im.name = `${name}:${tag}`;
    im.castShadow = false;
    im.userData.castShadow = false;
    im.receiveShadow = true;
    im.userData.streetDetailMaxDist = FLORA_UNDERGROWTH_MAX_DIST;
    for (let i = 0; i < items.length; i++) {
      const sp = items[i];
      dummy.position.set(sp.x, sp.y, sp.z);
      dummy.rotation.set(sp.tiltX || 0, sp.yaw || 0, sp.tiltZ || 0);
      dummy.scale.set(sp.sx, sp.sy, sp.sz ?? sp.sx);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
      col.setRGB(sp.cr ?? 1.0, sp.cg ?? 1.0, sp.cb ?? 1.0);
      im.setColorAt(i, col);
    }
    for (const stand of treeBatches(finalizeFloraTileMesh(im, swayPad), swayPad)) root.add(stand);
  }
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
  if (Math.hypot(x + 596, z + 844) < 30.5 + pad) return true; // Academy Peristyle (-596, -844 — clear of colonnade!)
  if (Math.hypot(x + 355, z + 408) < 22.0 + pad) return true; // Agora SW Nymphaeum (-355, -408)
  if (Math.hypot(x - 66, z - 160) < 20.0 + pad) return true;  // Dionysus Reflecting Court (66, 160)
  // 8 Hero Enterable Street of the Tripods Houses & Workshops (+2.5m strict wall buffer — ZERO boulders/shrubs inside interiors!)
  if (Math.hypot(x - 232.0, z - 42.5) < 9.6 + pad) return true; // House of Nikias
  if (Math.hypot(x - 235.5, z - 22.0) < 9.0 + pad) return true; // Pottery Studio of Euphronios
  if (Math.hypot(x - 238.5, z - 0.5)  < 8.8 + pad) return true; // Bakery of Kriton
  if (Math.hypot(x - 211.5, z - 26.0) < 9.2 + pad) return true; // Household of Lysistrata
  if (Math.hypot(x - 214.0, z - 4.5)  < 9.2 + pad) return true; // Tripods Kapeleion Tavern
  if (Math.hypot(x - 241.0, z + 22.0) < 9.0 + pad) return true; // Attic Olive-Oil Press
  if (Math.hypot(x - 217.5, z + 18.5) < 9.0 + pad) return true; // Marble Sculptor Atelier
  if (Math.hypot(x - 229.0, z - 62.5) < 9.6 + pad) return true; // Choragos House South
  if (distToSeg2D(x, z, 245, -110, 485, 115) < 11.0 + pad) return true;   // Ilissos Aqueduct corridor
  if (distToSeg2D(x, z, -910, -835, -690, -655) < 11.0 + pad) return true; // Eridanos Aqueduct corridor
  // Strict Eridanos, Ilissos & Great Drain stream-channel exclusion (ZERO trees/shrubs growing inside river water!)
  for (const streamKey of ['eridanos', 'ilissos', 'greatDrain']) {
    const st = ANCIENT_STREAMS[streamKey];
    if (!st || !st.pts) continue;
    const clearR = st.width * 0.5 + 2.4 + pad;
    for (let si = 0; si < st.pts.length - 1; si++) {
      const [ax, az] = st.pts[si];
      const [bx, bz] = st.pts[si + 1];
      if (distToSeg2D(x, z, ax, az, bx, bz) < clearR) return true;
    }
  }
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

function isTooCloseToLongWalls(x, z, wallMargin = 9.0) {
  if (distToPolylineWithTangent(x, z, LONG_WALLS.north, false).dist < wallMargin) return true;
  if (distToPolylineWithTangent(x, z, LONG_WALLS.south, false).dist < wallMargin) return true;
  if (distToPolylineWithTangent(x, z, LONG_WALLS.phaleric, false).dist < wallMargin) return true;
  return false;
}

function isTooCloseToWallOrRoad(x, z, roadMargin = 4.0, wallMargin = 8.5) {
  if (distToPolylineWithTangent(x, z, THEMISTOCLEAN_WALL_RING, true).dist < wallMargin) return true;
  if (isTooCloseToLongWalls(x, z, wallMargin + 1.5)) return true;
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
  [-654, -34, 14],  // 22 R47 Pnyx Assembly Camera
  [118, 224, 16],   // V6 Theatre of Dionysus & Odeion
  [740, 390, 15],   // V8 Olympieion & Ilissos Valley
  [-785, -895, 18], // V9 Dipylon Gate & Kerameikos
  [217, 65, 5.4],   // 01 Street of the Tripods hero eye-level camera
  [154, -220, 10],  // 05 R48 Kydathenaion Residential Street
  [-512, -135, 10], // 06 Melite Hillside Houses & Terraces
  [-455, -558, 10], // 07 Panathenaic Way
  [-325, -420, 10], // 08 Classical Agora Market Eye-Level
  [-738, -818, 10], // 09 Kerameikos Sacred Way & Tombs Eye-Level
  [-92, 118, 8.5],  // 10 R48 Mediterranean Botanical Grove Closeup ([-92,118] -> [-128,92])
  [-295, -398, 9.5],// 11 Living Animals & Citizens Closeup
  [305, 226, 15],   // 12 Ilissos Aqueduct & Rotunda lens clearance
  [358, 175, 13],   // 12 Alt Ilissos Aqueduct lens clearance
  [-66, -14, 16],   // 13 Parthenon West Facade Eye-Level
  [-222, -8, 14],   // 14 R47 Propylaea Sacred Ramp Eye-Level
  [-430, -448, 9.5],// 17 Hephaisteion Eye-Level
];

/** Prevent any tall tree from spawning directly in front of a hero camera lens or key sightline. */
function isBlockingHeroCamera(x, z) {
  for (const [cx, cz, r] of HERO_CAMERA_EYES) {
    if (Math.hypot(x - cx, z - cz) < r) return true;
  }
  // 13 Parthenon West & East Facade monumental plaza sightline (keep ONLY Athena's Pandroseion Olive north of Erechtheion!)
  if (x > -92 && x < 55 && z > -46 && z < 22) return true;
  // 12 Ilissos Bronze Rotunda sightline corridor: [305, 226] -> [340, 265] (10.5m clean road+Rotunda lens corridor; allows flanking parkland groves!)
  if (distToSeg2D(x, z, 302, 222, 354, 280) < 10.5) return true;
  // 22 R47 Pnyx Assembly & Bema sightline corridor: [-654, -34] -> [-612, -16]
  if (distToSeg2D(x, z, -658, -36, -605, -12) < 15.0) return true;
  // V4 central sightline lane: [-348, -478] looking west to Stoa of Zeus porch (allows Kimon's plane trees on left/right plaza flanks!)
  if (x > -406 && x < -350 && z > -484 && z < -469) return true;
  // V6 sightline corridor: [118, 224] looking north to Theatre of Dionysus [106, 102]
  if (z > 130 && z < 232) {
    const t = clampVal((z - 102) / (224 - 102), 0, 1);
    const rayX = 106 + (118 - 106) * t;
    if (Math.abs(x - rayX) < 14) return true;
  }
  // V3 immediate foreground sightline from Hephaisteion [-442, -468] looking SE toward Agora [-290, -365]
  if (x > -445 && x < -405 && z > -474 && z < -442) return true;
  // T03 Hero Stone Pine macro sightline corridor: [-101.8, 90.2] -> [-115.5, 85.0] (keeps foreground clear of blocking trees!)
  if (distToSeg2D(x, z, -101.8, 90.2, -115.5, 85.0) < 4.8 && Math.hypot(x + 118, z - 84) > 3.0) return true;
  return false;
}

// ════════════════════════════════════════════════════════════════════════════
// 5. MASTER BUILDER: buildAtticaFlora()
// ════════════════════════════════════════════════════════════════════════════

// Each patch owns an independent stream shared by its spot helpers.
// Rejecting trees beside one changed road should not reshuffle distant
// courtyards. Installation and restoration happen synchronously.
export function plantPatch(rng,kind,x,z,plant){
  const previous=rng.next;
  rng.next=new RNG(['attica',kind,x,z].join('/')).next;
  try{return plant()}finally{rng.next=previous}
}

// Two trees on the Areopagus approach were rooted under a tiled roof
// and a party wall. Transplant the seeded trees to the open shoulders
// after spacing so the surrounding grove keeps its positions and scale.
export function clearAreopagusRoofs(cypresses,olives,ground){
  function move(trees,fromX,fromZ,x,z,depth){
    const tree=trees.find(t=>Math.abs(t.x-fromX)<.01&&Math.abs(t.z-fromZ)<.01);
    if(tree)Object.assign(tree,{x,z,y:ground(x,z)-depth});
  }
  move(cypresses,-183.646,-175.733,-188,-170.5,.25);
  move(olives,-158.102,-187.141,-153.5,-205,.37);
}

export function buildAtticaFlora(soil=heightAt) {
  // The visible triangles differ from the bilinear elevation grid. Keep
  // planting decisions deterministic and adjust only the root height.
  const plantHeight = (x,z) => {
    const y = soil(x,z);
    return Number.isFinite(y) ? y : heightAt(x,z);
  };
  const root = new THREE.Group();
  root.name = 'athens-406bce-flora';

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
  const shrub03HeroSpots = [];
  const lavender03HeroSpots = [];
  const fern02HeroSpots = [];
  const flowerHeroSpots = [];
  const hero3DGrassSpots = [];
  // Ultra-lean crossed-card bulk ground cover (ONLY used for distant >140m hills — NEVER foreground hero close-ups!)
  const cardMaquisSpots = [];
  const cardLavenderSpots = [];
  const cardFlowerSpots = [];
  const cardGrassSpots = [];

  // Shared spot constructors with rich organic Mediterranean color, scale & deep slope-rooted grounding
  // (R46 GLBs have flared root buttresses extending to minY = -0.85..-1.09m so trunks NEVER float on steep slopes!)
  const makePlaneSpot = (x, z, sc, isFig = false) => {
    const y = heightAt(x, z);
    const sl = slopeAt(x, z);
    const v = rng.range(0.88, 1.14);
    const warm = rng.range(-0.06, 0.06);
    // Deterministic hash for asymmetric `sz` without shifting subsequent hero `rng` yaw sequence!
    const szHash = 0.84 + (Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1) * 0.34;
    return {
      x,
      y: y - 0.30 - sl * 1.45,
      z,
      yaw: rng.range(0, TAU),
      tiltX: rng.range(-0.04, 0.04),
      tiltZ: rng.range(-0.04, 0.04),
      sx: sc * rng.range(0.88, 1.14),
      sy: sc * rng.range(0.88, 1.12),
      sz: sc * szHash,
      cr: v * ((isFig ? 0.94 : 1.00) + warm),
      cg: v * ((isFig ? 1.00 : 1.03) + warm * 0.3),
      cb: v * ((isFig ? 0.86 : 0.90) - warm * 0.5),
    };
  };

  const makeCypressSpot = (x, z, sy) => {
    const y = heightAt(x, z);
    const sl = slopeAt(x, z);
    // P1-1 FIX (T27): Deeply ground ALL cypresses (extra `-0.35m` on Kerameikos terrace so T07 right cypress sits flush behind kerb w/ ZERO black gap!)
    const isKeram = x < -680 && x > -795 && z < -760 && z > -870;
    const syVar = sy * rng.range(0.84, 1.18);
    const sx = syVar * rng.range(0.84, 1.16);
    const v = rng.range(0.86, 1.12);
    const tintShift = rng.range(-0.05, 0.05);
    return {
      x,
      y: y - (isKeram ? 0.52 : 0.22) - sl * 0.60,
      z,
      yaw: rng.range(0, TAU),
      tiltX: rng.range(-0.045, 0.045),
      tiltZ: rng.range(-0.045, 0.045),
      sx,
      sy: syVar,
      cr: v * (0.90 + tintShift),
      cg: v * (0.98 + tintShift * 0.4),
      cb: v * (0.86 - tintShift * 0.4),
    };
  };

  const makeOliveSpot = (x, z, sy) => {
    const y = heightAt(x, z);
    const sl = slopeAt(x, z);
    const sx = sy * rng.range(0.86, 1.22);
    const szHash = 0.84 + (Math.abs(Math.sin(x * 39.346 + z * 11.135) * 23421.631) % 1) * 0.36;
    const v = rng.range(0.90, 1.12);
    const warm = rng.range(-0.03, 0.03);
    // P1-1 FIX (T30): Ground Kerameikos olives cleanly into the terrace (`-0.18m`, NOT `+0.72m` which perched T07 right olive in mid-air!)
    const isKeramTerrace = x < -680 && x > -795 && z < -760 && z > -870;
    return {
      x,
      y: y + (isKeramTerrace ? -0.18 : -0.34) - sl * 1.40,
      z,
      yaw: rng.range(0, TAU),
      tiltX: rng.range(-0.055, 0.055),
      tiltZ: rng.range(-0.055, 0.055),
      sx,
      sy,
      sz: sy * szHash,
      cr: v * (1.00 + warm),
      cg: v * (1.02 + warm * 0.4),
      cb: v * (0.96 - warm * 0.6),
    };
  };

  const makeStonePineSpot = (x, z, sy) => {
    const y = heightAt(x, z);
    const sl = slopeAt(x, z);
    const sx = sy * rng.range(0.88, 1.20);
    const sz = sy * rng.range(0.86, 1.18);
    const v = rng.range(0.88, 1.14);
    const warm = rng.range(-0.05, 0.05);
    return {
      x,
      y: y - 0.34 - sl * 1.45,
      z,
      yaw: rng.range(0, TAU),
      tiltX: rng.range(-0.04, 0.04),
      tiltZ: rng.range(-0.04, 0.04),
      sx,
      sy: sy * rng.range(0.92, 1.12),
      sz,
      cr: v * (0.96 + warm),
      cg: v * (1.02 + warm * 0.4),
      cb: v * (0.90 - warm * 0.5),
    };
  };

  // Ground botanical helpers (always castShadow = false & userData.castShadow = false!)
  // STRICT steep-cliff guard (slope <= 0.36 globally!) + Acropolis summit paving guard eliminates ALL floating leaf cards & summit weeds!
  const addGroundBotanical = (arr, x, z, sMin, sMax, yOff = -0.05, { maxSlope = 0.36, pad = 0.65, tint = null } = {}) => {
    if (isWater(x, z)) return false;
    const sl = slopeAt(x, z);
    const hardSlopeCap = Math.min(maxSlope, 0.36);
    if (sl > hardSlopeCap) return false;
    // Keep steep Acropolis South Cliff & East Scree rockface directly above Theatre/Odeion 100% free of floating green cards!
    if (x > 26 && x < 215 && z > 20 && z < 92 && sl > 0.16) return false;
    // Keep SW Nike Bastion rocky face (shot_018) 100% free of floating leaf cards!
    if (x > -205 && x < -145 && z > -20 && z < 35 && sl > 0.22) return false;
    const y = heightAt(x, z);
    if (y < 2.0) return false;
    // Keep Acropolis summit sacred marble paving (shot_010 / shot_015 / shot_020) 100% free of stray grass/lavender/wildflower tufts!
    const sumDx = (x + 24) / 148;
    const sumDz = (z + 18) / 64;
    if (sumDx * sumDx + sumDz * sumDz < 1.0 && y > 134.0) return false;
    if (isInsideBuildingCore(x, z, pad)) return false;
    if (isInsideDionysusPavedCourt(x, z)) return false;
    // Keep ALL 5 Bronze Rotundas & new approach steps (R <= 24.5m) + Ilissos promenade 100% weed-free (G11 / crop_09)!
    if (Math.hypot(x - 340, z - 265) < 24.5) return false;
    if (Math.hypot(x + 165, z + 155) < 23.0) return false;
    if (Math.hypot(x + 540, z + 310) < 23.0) return false;
    if (Math.hypot(x - 285, z - 55)  < 23.0) return false;
    if (Math.hypot(x + 652, z + 708) < 23.0) return false;
    if (distToSeg2D(x, z, 292, 208, 340, 265) < 7.2) return false;
    // Keep monument approach stair aprons 100% free of stray shrubs/grasses (Propylaea G10, Hephaisteion G09, Agora West Stoas/Tholos/Bouleuterion G07/G08)!
    if (x > -235 && x < -140 && z > -50 && z < 8) return false;
    if (x > -465 && x < -428 && z > -466 && z < -440) return false;
    if (x > -432 && x < -376 && z > -518 && z < -326) return false;
    // Keep Street of the Tripods 8 enterable doorways & ENTIRE West-side 2.5m staircase frontage (G02) 100% clear!
    if (x > 210.0 && x < 225.5 && z > -26.0 && z < 35.0) return false;
    if (x > 212 && x < 244 && z > -26 && z < 68) {
      const tDoors = [
        [226.76, 43.30], [230.85, 22.71], [234.07, 1.26], [216.25, 25.29],
        [218.55, 3.82], [236.39, -21.11], [222.13, -19.29], [223.80, 62.61],
      ];
      for (let ti = 0; ti < tDoors.length; ti++) {
        if (Math.hypot(x - tDoors[ti][0], z - tDoors[ti][1]) < 3.4) return false;
      }
    }
    // Keep Kerameikos Dipylon Gate road apron (G12) & foreground marble grave stele terrace (T07) strictly free of overlapping weeds!
    if (x > -700 && x < -636 && z > -796 && z < -740 && queryNearestRoad(x, z).clearance < 1.8) return false;
    if (x > -726 && x < -698 && z > -808 && z < -782) return false;
    // Keep immediate foreground lens of Street of the Tripods eye-level view [217, 65] clear of oversized random leaf cards!
    if (Math.hypot(x - 217, z - 65) < 5.4) return false;
    const s = rng.range(sMin, sMax);
    const v = rng.range(0.84, 1.16);
    const cr = (tint ? tint[0] : rng.range(0.94, 1.06)) * v;
    const cg = (tint ? tint[1] : rng.range(0.94, 1.06)) * v;
    const cb = (tint ? tint[2] : rng.range(0.88, 1.04)) * v;
    arr.push({
      x,
      // Sink proportionally to slope so downhill corners NEVER float in mid-air!
      y: plantHeight(x,z) + yOff - sl * 0.52,
      z,
      yaw: rng.range(0, TAU),
      tiltX: rng.range(-0.08, 0.08),
      tiltZ: rng.range(-0.08, 0.08),
      sx: s * rng.range(0.85, 1.22),
      sy: s * rng.range(0.82, 1.18),
      cr,
      cg,
      cb,
    });
    return true;
  };

  const isCloseHeroFlora = (x, z) => (
    (x > -158 && x < -78 && z > 66 && z < 134) ||     // T01/T02/T03/T05 Open Sanctuary Botanical Grove
    (x > 615 && x < 745 && z > 375 && z < 455) ||     // T04 Phaedrus Plane & Ilissos Bank
    (x > 35 && x < 175 && z > 78 && z < 195) ||       // T11 Theatre & South Slope
    (x > 275 && x < 395 && z > 210 && z < 318) ||     // T10 Ilissos Rotunda Parkland
    (x > -475 && x < -275 && z > -570 && z < -370) || // T06/T08 Panathenaic & Agora
    (x > -795 && x < -675 && z > -870 && z < -755) || // T07 Kerameikos Sacred Way (`P2-3`)
    (x > 85 && x < 185 && z > -285 && z < -190)       // T09 Kydathenaion Courtyards (`P2-3`)
  );

  const isNearHeroTreeTrunk = (x, z, minD = 1.65) => {
    // Explicit generous clearance around T02 hero cypress (-126, 114) & all placed hero trunks (`P1-4` & `P2-2`)!
    if (Math.hypot(x + 126, z - 114) < 3.1) return true;
    const allHeroTrunks = [olivesA, olivesB, planesA, planesB, stonePines, cypresses];
    const d2 = minD * minD;
    for (let a = 0; a < allHeroTrunks.length; a++) {
      const list = allHeroTrunks[a];
      for (let i = 0; i < list.length; i++) {
        const dx = x - list[i].x, dz = z - list[i].z;
        if (dx * dx + dz * dz < d2) return true;
      }
    }
    return false;
  };

  const addAnyShrub = (x, z, sMin, sMax, yOff = -0.08, maxSlope = 0.40, heroClose = false) => {
    // P1-2 FIX (T27): Exclude standalone dot-shrubs from T04 open sand, T08 Agora stalls/wall, T10 lawn margin & T12 bare hillside scree (`x=120..225, z=32..118`)!
    if (x > 580 && x < 725 && z > 350 && z < 445) return false;
    if (x > -395 && x < -265 && z > -445 && z < -355) return false;
    if (x > 120 && x < 225 && z > 32 && z < 118) return false;
    if (x > 292 && x < 332 && z > 228 && z < 275) return false;
    if (isNearHeroTreeTrunk(x, z, 1.65)) return false;
    const cap = Math.min(maxSlope, 0.42);
    // Anchor every close hero shrub with warm golden dry-grass tufts so bushes integrate naturally into soil!
    if (isCloseHeroFlora(x, z)) {
      addGroundBotanical(hero3DGrassSpots, x + rng.range(-0.7, 0.7), z + rng.range(-0.7, 0.7), 1.15, 1.72, -0.05, { maxSlope: cap, pad: 0.35, tint: [0.98, 0.90, 0.64] });
      if (rng.chance(0.55)) {
        return addGroundBotanical(shrub02HeroSpots, x, z, sMin * 0.85, sMax * 1.02, yOff, { maxSlope: cap, pad: 0.7 });
      }
      return addGroundBotanical(shrub03HeroSpots, x, z, sMin * 0.72, sMax * 0.96, yOff, { maxSlope: cap, pad: 0.65 });
    }
    if (heroClose && shrub02HeroSpots.length < 220 && rng.chance(0.32)) {
      return addGroundBotanical(shrub02HeroSpots, x, z, sMin, sMax, yOff, { maxSlope: cap, pad: 0.8 });
    }
    return addGroundBotanical(cardMaquisSpots, x, z, sMin * 1.15, sMax * 1.25, yOff, { maxSlope: cap, pad: 0.7 });
  };

  /** Blooming violet-blue Mediterranean lavender & rosemary terrace bush (enforces >= 1.8m separation from green maquis & >= 1.8m from trunks!). */
  const addLavenderBush = (x, z, sMin = 0.85, sMax = 1.48, maxSlope = 0.38) => {
    // Keep bare hillside scree (`T12`), upper Theatre retaining wall foot (`x=65..130, z=60..88`), Agora (`T08`), T04 open sand & T10 lawn margin clean (`P1-6`/`P2-3`)
    if (x > 120 && x < 245 && z > 32 && z < 120) return false;
    if (x > 65 && x < 130 && z > 60 && z < 88) return false;
    if (x > -395 && x < -265 && z > -445 && z < -355) return false;
    if (x > 580 && x < 725 && z > 350 && z < 445) return false;
    if (x > 292 && x < 332 && z > 228 && z < 275) return false;
    if (isNearHeroTreeTrunk(x, z, 1.85)) return false;
    for (let i = 0; i < shrub02HeroSpots.length; i++) {
      if (Math.hypot(x - shrub02HeroSpots[i].x, z - shrub02HeroSpots[i].z) < 1.8) return false;
    }
    // Anchor every close hero lavender bush with 2 companion dry golden grass tufts (eliminates lone naked purple dots on bare dirt like T05!)
    if (isCloseHeroFlora(x, z)) {
      addGroundBotanical(hero3DGrassSpots, x + rng.range(-0.6, 0.6), z + rng.range(-0.6, 0.6), 1.05, 1.55, -0.05, { maxSlope: 0.40, pad: 0.35, tint: [0.98, 0.90, 0.64] });
    }
    const tint = rng.chance(0.55)
      ? [0.96, 0.92, 1.10]  // dusty royal-violet lavender
      : [1.00, 0.94, 1.08]; // warm amethyst-rosemary lavender
    if (isCloseHeroFlora(x, z)) {
      return addGroundBotanical(lavender03HeroSpots, x, z, sMin * 0.68, sMax * 0.88, -0.06, { maxSlope: Math.min(maxSlope, 0.40), pad: 0.55, tint });
    }
    return addGroundBotanical(cardLavenderSpots, x, z, sMin, sMax, -0.05, { maxSlope: Math.min(maxSlope, 0.40), pad: 0.55, tint });
  };

  const addFern = (x, z, sMin = 0.80, sMax = 1.42, maxSlope = 0.24, heroClose = false) => {
    // P0-5 FIX (T16): Keep `fern_02.glb` strictly out of exposed sunlit Sanctuary & T04 sandy slopes (kills plastic lime-green rosettes!)
    if ((x > -165 && x < -75 && z > 65 && z < 140) || (x > 625 && x < 715 && z > 380 && z < 445)) {
      return addGroundBotanical(hero3DGrassSpots, x, z, 1.15, 1.75, -0.05, { maxSlope: 0.38, pad: 0.4, tint: [0.96, 0.90, 0.66] });
    }
    const cap = Math.min(maxSlope, 0.24);
    if (isCloseHeroFlora(x, z) || (heroClose && fern02HeroSpots.length < 95 && rng.chance(0.45))) {
      return addGroundBotanical(fern02HeroSpots, x, z, sMin * 0.90, sMax * 1.00, -0.05, { maxSlope: cap, pad: 0.65 });
    }
    return addGroundBotanical(cardMaquisSpots, x, z, sMin * 0.72, sMax * 0.82, -0.04, { maxSlope: cap, pad: 0.6, tint: [0.90, 1.08, 0.76] });
  };

  // Multi-palette Mediterranean wildflower spawner: P1-4 FIX (T25) keeps harsh rusty-orange gazania petals OUT of T01/T04/T05 macro slopes!
  const addWildflower = (x, z, sMin = 0.78, sMax = 1.38, oleanderMode = false, heroClose = false) => {
    if ((x > -165 && x < -75 && z > 65 && z < 140) || (x > 615 && x < 725 && z > 370 && z < 445)) {
      return addGroundBotanical(hero3DGrassSpots, x, z, 1.15, 1.75, -0.05, { maxSlope: 0.38, pad: 0.4, tint: [0.96, 0.90, 0.64] });
    }
    let tint;
    if (oleanderMode) {
      tint = rng.chance(0.65) ? [1.04, 0.84, 0.88] : [1.02, 1.00, 0.94];
    } else {
      const r = rng.random();
      if (r < 0.54) tint = [1.02, 0.96, 0.76];      // Soft pale-cream Attic chamomile
      else if (r < 0.78) tint = [1.02, 1.00, 0.94]; // White Mediterranean daisies
      else tint = [0.90, 0.82, 1.04];               // Soft purple Attic thyme & wild lavender
    }
    if (isCloseHeroFlora(x, z) || (heroClose && flowerHeroSpots.length < 140 && rng.chance(0.40))) {
      return addGroundBotanical(flowerHeroSpots, x, z, sMin * 0.54, sMax * 0.68, -0.04, { maxSlope: 0.38, pad: 0.55, tint });
    }
    return addGroundBotanical(cardFlowerSpots, x, z, sMin * 0.95, sMax * 1.08, -0.04, { maxSlope: 0.38, pad: 0.55, tint });
  };

  /** Blooming Mediterranean Oleander bush: real 3D maquis (ZERO detached rusty-orange gazania shards!) */
  const addBloomingOleander = (x, z, scale = 1.35) => {
    const sl = slopeAt(x, z);
    if (sl > 0.38) return false;
    if (x > 580 && x < 725 && z > 350 && z < 445) return false;
    if (x > -395 && x < -265 && z > -445 && z < -355) return false;
    if (isNearHeroTreeTrunk(x, z, 1.65)) return false;
    const isHero = isCloseHeroFlora(x, z);
    const baseArr = isHero ? shrub02HeroSpots : cardMaquisSpots;
    if (!addGroundBotanical(baseArr, x, z, scale * (isHero ? 0.78 : 1.05), scale * (isHero ? 0.96 : 1.30), -0.10, { maxSlope: 0.38, pad: 0.7, tint: [0.88, 0.98, 0.84] })) {
      return false;
    }
    return true;
  };

  // =========================================================================
  // PILLAR 2: CIMON'S AGORA ORIENTAL PLANE-TREE GROVES & SACRED SANCTUARY PLANES
  // (Plutarch Cimon 13.8, Plato Phaedrus 230b — V3, V4, V6, V8, V9!)
  // =========================================================================
  const heroPlaneSpecs = [
    // --- Kimon's Classical Agora Plane Trees (Plutarch Cimon 13.7 — lush dappled afternoon shade inside V4 & V3!) ---
    [-384, -464, 1.06], // V4 Left-midground beside Stoa of Zeus south wing (casts dappled shade across plaza!)
    [-364, -449, 1.03], // Shade south of the pottery stall, clear of the Tyrannicides pedestal.
    [-374, -451, 1.04], // V4 Left-center shade plane casting long SW->NE canopy shadow!
    [-342, -447, 1.05], // V4 Foreground-left margin casting dappled shade into lower plaza!
    [-382, -500, 1.04], // V4 Right-midground between Stoa of Zeus & Royal Stoa!
    [-366, -508, 1.08], // V4 Right midground shading Royal Stoa / Stoa of Herms!
    [-356, -492, 0.96], // V4 Near-right margin framing right side without blocking Stoa!
    [-394, -448, 1.00], // South end of Stoa of Zeus colonnade!
    // --- Classical Agora North Edge (Stoa Poikile & Royal Stoa North — frames V3 & V4 right!) ---
    [-364, -504, 0.96], // North of Royal Stoa / Stoa of Zeus terrace (clear of V4 sightline!)
    [-352, -526, 1.00], // Beside Stoa Poikile
    [-324, -530, 0.94], // NE Agora Poikile promenade
    [-392, -521, 0.94], // NW Agora Panathenaic entrance
    [-404, -544, 0.96], // NW Panathenaic Way framing (V3 left!)
    [-372, -546, 0.92], // North of Stoa Poikile (V3 left!)
    [-294, -518, 0.96], // NE Agora shade grove
    // --- Classical Agora Central, South & East Groves (V3 hero dappled shade!) ---
    [-376, -444, 1.02], // South of Stoa of Zeus (frames V4 left edge without blocking!)
    [-432, -482, 0.96], // Behind Stoa of Zeus on Kolonos slope (frames V4 backdrop!)
    [-436, -456, 0.92], // Behind Stoa of Zeus SW (frames V4 left backdrop!)
    [-315, -451, 0.94], // East of Altar of Twelve Gods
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
          // Inside walled dense urban Eridanos (shot_094), skip tight house-wall trees so branches never clip houses!
          const urbanEridanos = !isIlissos && isInsideThemistocleanWall(bx, bz);
          if (!urbanEridanos && rng.chance(isIlissos ? 0.78 : 0.66)) {
            const off = halfW + rng.range(4.5, 11.5);
            const px = bx + nx * side * off;
            const pz = bz + nz * side * off;
            if (!isWater(px, pz) && !isInsideBuildingCore(px, pz, 0.2) && !isInsideMonumentFootprint(px, pz, 4.5) && !isBlockingHeroCamera(px, pz)
                && queryNearestRoad(px, pz).clearance > 3.2
                && !isTooCloseToLongWalls(px, pz, 9.5)
                && distToPolylineWithTangent(px, pz, THEMISTOCLEAN_WALL_RING, true).dist > 8.5) {
              const sc = rng.range(0.80, 1.16);
              const sp = makePlaneSpot(px, pz, sc, false);
              // P0-2 FIX (T23): Promote T06 Eridanos Bridge riverbank planes to shadow-casting hero batches (kills flat unshadowed T06 plane!)
              const isT06BridgePlane = !isIlissos && px > -480 && px < -400 && pz > -575 && pz < -495;
              if (isT06BridgePlane) {
                if (rng.chance(0.55)) planesA.push(sp);
                else planesB.push(sp);
              } else {
                if (rng.chance(0.55)) planesANoShadow.push(sp);
                else planesBNoShadow.push(sp);
              }
            }
          }
          // Dense riparian reeds (tall golden-green grass), shrubs, ferns & blooming oleanders!
          const bankOff = halfW + rng.range(1.4, 7.5);
          const rx = bx + nx * side * bankOff;
          const rz = bz + nz * side * bankOff;
          if (!isWater(rx, rz) && queryNearestRoad(rx, rz).clearance > 1.6) {
            if (rng.chance(0.75)) {
              const gArr = isCloseHeroFlora(rx, rz) ? hero3DGrassSpots : cardGrassSpots;
              addGroundBotanical(gArr, rx, rz, isCloseHeroFlora(rx, rz) ? 0.95 : 1.55, isCloseHeroFlora(rx, rz) ? 1.48 : 2.40, -0.05, { maxSlope: 0.65, pad: 0.5, tint: [0.88, 1.02, 0.74] });
            }
            if (rng.chance(0.45)) addAnyShrub(rx + rng.range(-2.5, 2.5), rz + rng.range(-2.5, 2.5), 0.85, 1.55, -0.08);
            if (rng.chance(0.32)) addFern(rx + rng.range(-2.0, 2.0), rz + rng.range(-2.0, 2.0), 0.88, 1.48);
            if (rng.chance(0.30)) addBloomingOleander(rx + rng.range(-3.0, 3.0), rz + rng.range(-3.0, 3.0), rng.range(1.15, 1.65));
          }
        }
      }
    }
  };
  // Extend Ilissos & Eridanos riparian ribbons further into outer Attica plain so V7/V8/V9 rivers shine lush green!
  populateRiparianStream(ANCIENT_STREAMS.eridanos.pts, ANCIENT_STREAMS.eridanos.width * 0.5, 19, false);
  populateRiparianStream(ANCIENT_STREAMS.ilissos.pts, ANCIENT_STREAMS.ilissos.width * 0.5, 20, true);
  // Outer Ilissos upper-east & lower-south riparian extensions (V7 & V8!)
  populateRiparianStream([[1680, -80], [1420, 40], [1180, 140]], 4.2, 24, true);
  populateRiparianStream([[-640, 1180], [-940, 1460], [-1280, 1780]], 4.2, 26, true);
  // Outer Eridanos west-to-Kephissos extension (V7 & V9!)
  populateRiparianStream([[-1180, -860], [-1520, -960], [-1880, -1080]], 3.0, 26, false);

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
    [-424, -496, 0.98], [-422, -468, 0.92], [-428, -445, 0.86], [-392, -541, 0.94],
    [-448, -424, 0.88], [-468, -420, 0.92], [-488, -430, 0.90], [-494, -456, 0.96],
    [-486, -482, 0.88], [-462, -492, 0.94], [-340, -538, 0.90], [-302, -532, 0.94],
    // V6 Theatre of Dionysus, Sanctuary & South Slope Framing (100% clear of Odeion [132..224, 76..168] & steep cliffs!)
    [62, 134, 0.94], [54, 150, 0.88], [46, 166, 0.96], [72, 154, 0.86],
    [44, 96, 0.96], [56, 88, 0.92], [134, 70, 1.04], [150, 68, 1.00],
    [154, 174, 0.94], [166, 182, 0.90], [198, 174, 0.96], [232, 128, 0.96],
    // V2 Acropolis Summit North Margin Cypresses ONLY (strictly north of Erechtheion/Pandroseion — ZERO trees blocking Shot 13 Parthenon!)
    [-65, -58, 0.94], [-52, -62, 0.98],
    // V9 Kerameikos Demosion Sema & Outer Wall Foreground Cypresses (100% clear of Dipylon road, farmhouse/vineyard/kilns!)
    [-732, -786, 0.90], [-764, -812, 1.02], [-776, -864, 1.00],
    [-740, -882, 0.96], [-724, -906, 1.02], [-684, -908, 0.96],
    [-642, -912, 0.98], [-554, -854, 0.98], [-518, -864, 0.92],
    [-788, -834, 0.94], [-758, -868, 0.92], [-704, -886, 0.96], [-614, -826, 0.90],
  ];
  for (const [x, z, sc] of heroCypressSpecs) {
    // P1-5 FIX: Strict terrace slope <= 0.26 & exclude sheer Acropolis cliff walls (ZERO cliff-perching cypresses in T03/T11/T12!)
    if (slopeAt(x, z) > 0.26) continue;
    if (x > -175 && x < 140 && z > 20 && z < 88 && heightAt(x, z) > 98) continue;
    // Keep Dipylon Gate cobblestone forecourt & all ancient road treads strictly free of blocking cypresses!
    if (x > -728 && x < -655 && z > -828 && z < -752) continue;
    if (queryNearestRoad(x, z).clearance < 2.6) continue;
    if (isBlockingHeroCamera(x, z) || isInsideBuildingCore(x, z, 3.2) || isInsideKerameikosFarmOrKilns(x, z, 2.0)) continue;
    cypresses.push(makeCypressSpot(x, z, sc));
  }

  // Acropolis Slope & Cliff Rim Cypresses (V1, V2, V6 — organic terraced clusters strictly on slope <= 0.25!)
  for (let i = 0; i < 85; i++) {
    const a = rng.range(0, TAU);
    const rx = rng.range(142, 218);
    const rz = rng.range(60, 132);
    const x = -28 + Math.cos(a) * rx;
    const z = -12 + Math.sin(a) * rz;
    if (x < -145 && z > -42 && z < 8) continue;
    if (x > -175 && x < 140 && z > 20 && z < 88 && heightAt(x, z) > 98) continue;
    tryAddCypress(x, z, 0.78, 1.24, 0.25, 3.0, false);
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
  for (const zc of sanctuaryCypressZones) plantPatch(rng,'cypress',zc.cx,zc.cz,()=>{
    let added = 0;
    for (let tries = 0; tries < zc.target * 6 && added < zc.target; tries++) {
      const a = rng.range(0, TAU);
      const r = rng.range(zc.rMin, zc.rMax);
      if (tryAddCypress(zc.cx + Math.cos(a) * r, zc.cz + Math.sin(a) * r, 0.74, 1.24, 0.44, 3.4, zc.cast)) added++;
    }
  });

  // =========================================================================
  // ANCIENT GNARLED ATTIC OLIVES & UMBRELLA STONE PINES (Hero + V9 Orchards + V7 Countryside)
  // =========================================================================
  const heroOlivesASpecs = [
    // Sacred Olive Tree of Athena inside the Pandroseion ONLY (strictly north of Erechtheion — ZERO trees blocking Shot 13 Parthenon!)
    [-38.5, -66.5, 1.02], [-60.5, -56.5, 0.96], [-78.5, -54.5, 0.92],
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
    // V9 Kerameikos Foreground & Left-Side Orchard Hero Olives (framing vineyard, kilns, wall & tombs in 12!)
    [-754, -818, 1.08], [-718, -906, 1.06], [-684, -912, 1.08], [-642, -918, 1.10],
    [-598, -914, 1.06], [-578, -864, 1.10], [-566, -836, 1.08], [-556, -886, 1.10],
    [-542, -852, 1.10], [-512, -856, 1.08], [-476, -864, 1.10], [-588, -824, 1.06],
    [-604, -826, 1.04], [-530, -832, 1.08], [-492, -844, 1.06],
    [-712, -880, 1.04], [-684, -894, 1.06], [-652, -898, 1.08], [-620, -894, 1.04],
    [-664, -804, 1.02], [-632, -804, 1.04], [-608, -818, 1.00], [-752, -866, 1.02],
    [-778, -848, 1.06], [-796, -824, 1.04], [-768, -784, 1.00], [-738, -876, 0.98],
    [-794, -866, 1.02], [-808, -794, 1.04], [-722, -872, 0.96],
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

  // Named Historic Attica Countryside Olive Groves (V7 Aerial + V8 + V9 — ultra-lean volumetric LODs!)
  // Expanded across the entire Attica plain, Hymettus foothills, Kephissos valley & Phaleron basin
  // so V7 Panorama (24), V8 Olympieion (21) & V9 Dipylon (23) showcase rich Mediterranean greenery!
  const oliveGroves = [
    { cx: -1080, cz: -1140, rx: 440, rz: 380, count: 145 }, // Plato's Academy sacred moriai groves
    { cx: 1020, cz: -140, rx: 450, rz: 420, count: 140 },   // Lyceum & eastern foothills (V1 & V7 backdrop!)
    { cx: 940, cz: 540, rx: 460, rz: 400, count: 145 },     // Ilissos / Agrai & Hymettus slopes (V7 & V8!)
    { cx: 180, cz: -1120, rx: 580, rz: 360, count: 150 },   // Northern Attica plain (V7 upper right!)
    { cx: -420, cz: -1240, rx: 480, rz: 340, count: 140 },  // NW Attica orchards (V7 upper center!)
    { cx: 220, cz: 880, rx: 520, rz: 380, count: 130 },     // Cynosarges / Phaleron valley (V7 foreground!)
    { cx: -320, cz: 920, rx: 460, rz: 340, count: 115 },    // South-West Attica plain (V7!)
    { cx: -1260, cz: -180, rx: 420, rz: 500, count: 130 },  // Western plain toward Long Walls (V7 mid-left!)
    // R46 Outer Attic Plain & Foothill Belts (transforming barren outer tan plains in V7/V8/V9!)
    { cx: 1420, cz: 320, rx: 520, rz: 480, count: 130 },    // Hymettus lower western foothills (V8 & V7!)
    { cx: 1380, cz: -580, rx: 520, rz: 460, count: 120 },   // NE Lycabettus-Penteli olive belt (V7!)
    { cx: 780, cz: -1080, rx: 500, rz: 420, count: 120 },   // N-NE Attica rural estates (V7!)
    { cx: -920, cz: -1580, rx: 560, rz: 420, count: 125 },  // Upper Kephissos olive forest (V7 & V9!)
    { cx: -1560, cz: -840, rx: 520, rz: 480, count: 120 },  // Eleusis Sacred Way olive plains (V7 & V9!)
    { cx: -1620, cz: 260, rx: 500, rz: 480, count: 110 },   // Outer Piraeus / Long Walls orchards (V7!)
    { cx: -920, cz: 1180, rx: 520, rz: 420, count: 105 },   // Phaleron marsh-edge & coastal olive groves (V7!)
    { cx: 740, cz: 1080, rx: 520, rz: 420, count: 115 },    // SE Ilissos-Hymettus outer agricultural estates (V7 & V8!)
    { cx: 160, cz: -1680, rx: 640, rz: 420, count: 120 },   // Far Northern Mesogeia plain (V7!)
    { cx: -150, cz: 1420, rx: 580, rz: 360, count: 100 },   // Coastal Phaleron approach groves (V7!)
  ];
  for (const gr of oliveGroves) {
    let placed = 0;
    for (let tries = 0; tries < gr.count * 6 && placed < gr.count; tries++) {
      const a = rng.range(0, TAU);
      const rr = Math.sqrt(rng.random());
      const x = gr.cx + Math.cos(a) * gr.rx * rr;
      const z = gr.cz + Math.sin(a) * gr.rz * rr;
      if (fbm2(x * 0.0038, z * 0.0038, 3, 29) < 0.22) continue;
      if (tryAddOlive(x, z, { allowInside: false, castShadow: false })) {
        placed++;
        // Mix occasional tall columnar cypress & umbrella stone pine into rural Attica groves for natural silhouette rhythm!
        if (placed % 7 === 0) {
          tryAddCypress(x + rng.range(-12, 12), z + rng.range(-12, 12), 0.90, 1.38, 0.42, 4.5, false);
        } else if (placed % 11 === 0) {
          const px = x + rng.range(-14, 14);
          const pz = z + rng.range(-14, 14);
          if (!isWater(px, pz) && !isInsideThemistocleanWall(px, pz) && slopeAt(px, pz) <= 0.44
              && !isInsideMonumentFootprint(px, pz, 5.5) && !isTooCloseToWallOrRoad(px, pz, 5.2, 10.0)
              && !isInStreamBed(px, pz, 4.5)) {
            stonePinesNoShadow.push(makeStonePineSpot(px, pz, rng.range(0.86, 1.26)));
          }
        }
      }
    }
  }

  // Countryside Cypress Windbreaks & Hillside Maquis Clusters across Attica Plain (V7 Aerial & V8!)
  const windbreakLines = [
    [[-640, -1040], [-360, -980]],
    [[-980, -720], [-1180, -610]],
    [[440, 620], [720, 740]],
    [[140, 780], [420, 860]],
    [[-180, 790], [-480, 840]],
    [[820, -40], [1080, 80]],
    [[780, -420], [1040, -340]],
    [[-1080, -280], [-1280, -120]],
    // R46 Extended rural estate windbreaks across outer V7 & V8 plains
    [[960, 260], [1280, 380]],
    [[880, 560], [1180, 720]],
    [[420, -980], [780, -900]],
    [[-1180, -980], [-1480, -820]],
    [[-560, 1020], [-220, 1120]],
    [[340, 1020], [680, 1080]],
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
  for (const iz of innerOliveZones) plantPatch(rng,'olive',iz.cx,iz.cz,()=>{
    let placed = 0;
    for (let tries = 0; tries < iz.count * 8 && placed < iz.count; tries++) {
      const a = rng.range(0, TAU);
      const r = rng.range(iz.rMin, iz.rMax);
      if (tryAddOlive(iz.cx + Math.cos(a) * r, iz.cz + Math.sin(a) * r, { allowInside: true, castShadow: iz.cast, roadMargin: 3.4, wallMargin: 7.5 })) placed++;
    }
  });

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
    if (isInsideKerameikosFarmOrKilns(x, z, 1.5) || isInsideBuildingCore(x, z, 4.0) || queryNearestRoad(x, z).clearance < 2.8) continue;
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
  // P0-2 FIX (T30): Unified Acropolis cliff-rim & SW parapet exclusion (`x in -185..165, z in -85..74` where `heightAt > 100 || slopeAt > 0.32`,
  // PLUS main Acropolis summit/wall `x in -112..165, z in -85..92 && heightAt > 102`) -> kills T03 SW cliff trees `(90-99%, 17-43%)` while preserving hero `(-118, 84)`!
  const isAcropolisCliffOrSummit = (x, z) => (
    (x > -112 && x < 165 && z > -85 && z < 92 && heightAt(x, z) > 102)
    || (x > -185 && x < 165 && z > -85 && z < 75 && (heightAt(x, z) > 100 || slopeAt(x, z) > 0.32))
  );

  for (const [x, z, sc] of heroStonePineSpecs) {
    if (isAcropolisCliffOrSummit(x, z) || isBlockingHeroCamera(x, z) || isInsideBuildingCore(x, z, 2.5) || isInsideKerameikosFarmOrKilns(x, z, 2.0)) continue;
    stonePines.push(makeStonePineSpot(x, z, sc));
  }

  const tryAddStonePine = (x, z, { allowInside = true, castShadow = false } = {}) => {
    if (isWater(x, z)) return false;
    if (isAcropolisCliffOrSummit(x, z)) return false;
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
  for (const pz of pineZones) plantPatch(rng,'pine',pz.cx,pz.cz,()=>{
    let added = 0;
    for (let tries = 0; tries < pz.target * 7 && added < pz.target; tries++) {
      const a = rng.range(0, TAU);
      const r = rng.range(pz.rMin, pz.rMax);
      if (tryAddStonePine(pz.cx + Math.cos(a) * r, pz.cz + Math.sin(a) * r, { allowInside: pz.allowInside, castShadow: pz.cast })) added++;
    }
  });

  // =========================================================================
  // PILLAR 1: ~2,100 RESIDENTIAL COURTYARD & POCKET-GARDEN TREES
  // Woven organically right through the 5,350+ terracotta roofs across Melite,
  // Kollytos, Kydathenaion, Skambonidai, Inner Kerameikos & Industrial District!
  // (ALL castShadow = false so citywide GPU FPS stays fast!)
  // =========================================================================
  let courtyardTreeCount = 0;
  const stepCity = 20.0;
  for (let gx = -940; gx <= 705; gx += stepCity) {
    for (let gz = -875; gz <= 665; gz += stepCity) plantPatch(rng,'courtyard',gx,gz,()=>{
      const x = gx + rng.range(-stepCity * 0.44, stepCity * 0.44);
      const z = gz + rng.range(-stepCity * 0.44, stepCity * 0.44);
      if (!isInsideThemistocleanWall(x, z)) return;
      if (isWater(x, z)) return;
      if (isBlockingHeroCamera(x, z)) return;
      if (isCivicOrWaterExcluded(x, z, 2.0)) return;
      if (isInsideMonumentFootprint(x, z, 3.5)) return;
      if (isTooCloseToWallOrRoad(x, z, 3.2, 6.8)) return;
      if (slopeAt(x, z) > 0.46) return;
      const y = heightAt(x, z);
      if (y < 6.0 || y > 220.0) return;

      // Organic neighborhood garden clustering (lush courtyard pockets + breathing room!)
      const deme = classifyDeme(x, z);
      const cluster = fbm2(x * 0.0095, z * 0.0095, 3, 73);
      const prob = deme === 'melite_koile' ? 0.62
        : deme === 'kydathenaion' ? 0.58
        : deme === 'kollytos' ? 0.60
        : deme === 'skambonidai' ? 0.52
        : deme === 'inner_kerameikos' ? 0.54
        : 0.46; // industrial_district slightly sparser
      if (rng.random() > prob * (0.64 + cluster * 0.85)) return;

      // P1-3 FIX: Residential courtyards grow lush spreading Attic olives, courtyard figs/planes & occasional hillside stone pines
      // (NO solitary tall 13m cypress antennas poking stiffly right behind 5m terracotta roof ridges in T08/T09!)
      const spPick = rng.random();
      if (spPick < 0.56) {
        // Silvery-sage courtyard Attic olives peeking organically over limestone courtyard walls
        const sp = makeOliveSpot(x, z, rng.range(1.08, 1.48));
        if (rng.chance(0.58)) olivesANoShadow.push(sp);
        else olivesBNoShadow.push(sp);
      } else if (spPick < 0.88) {
        // Broad leafy courtyard figs, pomegranates & Oriental planes
        const sp = makePlaneSpot(x, z, rng.range(0.84, 1.18), true);
        planesBNoShadow.push(sp);
      } else {
        // Mediterranean umbrella stone pines rising above hillside terraces!
        const sp = makeStonePineSpot(x, z, rng.range(0.96, 1.28));
        stonePinesNoShadow.push(sp);
      }
      courtyardTreeCount++;
    });
  }

  // Curated District Showcase Flora for 05 Kydathenaion, 06 Melite, 07 Panathenaic, 08 Agora, 10 Sanctuary Grove & 12 Ilissos Rotunda!
  // Strictly outside roads, buildings & camera lenses; full-detail 3D canopies + real 3D understory shrubs!
  const districtAccentGroves = [
    // P0-2 & P2-1 FIX (T23): T09 Kydathenaion Residential Street ([154,-220] -> [115,-252]) shadow-casting courtyard olives, planes, cypresses & stone pines!
    { x: 148, z: -206, kind: 'olive', sc: 1.12, hero: true }, { x: 132, z: -214, kind: 'olive', sc: 1.06, hero: true },
    { x: 112, z: -232, kind: 'plane', sc: 0.94, hero: true }, { x: 146, z: -246, kind: 'olive', sc: 1.08, hero: true },
    { x: 124, z: -258, kind: 'plane', sc: 0.96, hero: true }, { x: 113, z: -252, kind: 'cypress', sc: 1.08, hero: true },
    { x: 104, z: -260, kind: 'pine', sc: 1.08, hero: true }, { x: 96, z: -248, kind: 'pine', sc: 1.06, hero: true },
    { x: 108, z: -268, kind: 'pine', sc: 1.04, hero: true }, { x: 100, z: -262, kind: 'cypress', sc: 1.02, hero: true },
    { x: 116, z: -274, kind: 'cypress', sc: 0.96, hero: true },
    // 06 Melite Hillside Houses & Terraces ([-512,-135] -> [-552,-100]) lush terraced olives, pines & cypresses
    { x: -532, z: -124, kind: 'olive', sc: 1.12 }, { x: -544, z: -116, kind: 'cypress', sc: 1.06 },
    { x: -564, z: -96,  kind: 'pine',  sc: 1.08 }, { x: -538, z: -86,  kind: 'olive', sc: 1.06 },
    { x: -568, z: -122, kind: 'plane', sc: 0.94 }, { x: -522, z: -98,  kind: 'cypress', sc: 0.98 },
    // P0-5: T06 Panathenaic Way & Eridanos Bridge ([-452,-556] -> [-430,-536]) processional shade planes & olives framing BOTH flanks!
    { x: -432, z: -538, kind: 'plane', sc: 1.04, hero: true }, { x: -418, z: -512, kind: 'plane', sc: 1.00, hero: true },
    { x: -468, z: -532, kind: 'olive', sc: 1.14, hero: true }, { x: -446, z: -504, kind: 'olive', sc: 1.08, hero: true },
    { x: -438, z: -548, kind: 'olive', sc: 1.06, hero: true }, { x: -416, z: -530, kind: 'plane', sc: 0.98, hero: true },
    { x: -404, z: -522, kind: 'olive', sc: 1.08, hero: true }, { x: -432, z: -556, kind: 'olive', sc: 1.06, hero: true },
    // P0-5 & P1-5: T08 Classical Agora ([-325,-420] -> [-288,-386]) Plutarch's Kimon grand shade planes framing BOTH left plaza & right market!
    { x: -346, z: -426, kind: 'plane', sc: 0.98, hero: true }, { x: -358, z: -412, kind: 'olive', sc: 1.12, hero: true },
    { x: -310, z: -414, kind: 'plane', sc: 0.96, hero: true }, { x: -348, z: -396, kind: 'plane', sc: 1.00, hero: true },
    { x: -362, z: -438, kind: 'olive', sc: 1.08, hero: true }, { x: -302, z: -396, kind: 'plane', sc: 1.00, hero: true },
    { x: -316, z: -386, kind: 'plane', sc: 0.98, hero: true }, { x: -292, z: -406, kind: 'olive', sc: 1.10, hero: true },
    { x: -322, z: -400, kind: 'plane', sc: 1.04, hero: true }, { x: -303, z: -418, kind: 'plane', sc: 0.98, hero: true },
    { x: -332, z: -392, kind: 'plane', sc: 1.02, hero: true }, { x: -338, z: -406, kind: 'olive', sc: 1.10, hero: true },
    // 10 R48 Open Sanctuary Mediterranean Botanical Grove ([-92, 118] -> [-128, 92]):
    { x: -112, z: 112, kind: 'olive',   sc: 1.12, hero: true },
    { x: -102, z: 96,  kind: 'plane',   sc: 0.96, hero: true },
    { x: -124, z: 98,  kind: 'olive',   sc: 1.16, hero: true },
    { x: -118, z: 84,  kind: 'pine',    sc: 1.08, hero: true },
    { x: -134, z: 92,  kind: 'cypress', sc: 1.08, hero: true },
    { x: -126, z: 114, kind: 'cypress', sc: 1.06, hero: true },
    { x: -140, z: 86,  kind: 'pine',    sc: 1.10, hero: false },
    { x: -138, z: 104, kind: 'olive',   sc: 1.10, hero: false },
    // P0-5: T10 Ilissos Rotunda Parkland ([305,226] -> [345,268]) lush framing LEFT & RIGHT parkland groves (planes, pines, olives, cypresses)!
    { x: 304, z: 256, kind: 'plane',   sc: 0.96, hero: true }, { x: 312, z: 268, kind: 'olive',   sc: 1.14, hero: true },
    { x: 296, z: 244, kind: 'olive',   sc: 1.12, hero: true }, { x: 302, z: 274, kind: 'cypress', sc: 1.02, hero: true },
    { x: 292, z: 264, kind: 'pine',    sc: 1.04, hero: true }, { x: 334, z: 238, kind: 'olive',   sc: 1.12, hero: true },
    { x: 348, z: 244, kind: 'plane',   sc: 0.96, hero: true }, { x: 356, z: 254, kind: 'cypress', sc: 1.04, hero: true },
    { x: 366, z: 248, kind: 'pine',    sc: 1.06, hero: true }, { x: 372, z: 284, kind: 'cypress', sc: 1.06, hero: true },
    { x: 348, z: 304, kind: 'pine',    sc: 1.06, hero: true }, { x: 386, z: 224, kind: 'plane',   sc: 1.00, hero: false },
  ];
  for (const ag of districtAccentGroves) {
    if (isWater(ag.x, ag.z) || isBlockingHeroCamera(ag.x, ag.z)) continue;
    if (isInsideBuildingCore(ag.x, ag.z, 2.4) || queryNearestRoad(ag.x, ag.z).clearance < 2.2) continue;
    if (slopeAt(ag.x, ag.z) > 0.46) continue;
    if (ag.kind === 'olive') (ag.hero ? olivesA : olivesANoShadow).push(makeOliveSpot(ag.x, ag.z, ag.sc));
    else if (ag.kind === 'cypress') (ag.hero ? cypresses : cypressesNoShadow).push(makeCypressSpot(ag.x, ag.z, ag.sc));
    else if (ag.kind === 'pine') (ag.hero ? stonePines : stonePinesNoShadow).push(makeStonePineSpot(ag.x, ag.z, ag.sc));
    else (ag.hero ? planesA : planesBNoShadow).push(makePlaneSpot(ag.x, ag.z, ag.sc, false));
    // Nest aromatic maquis, rosemary/lavender, blooming oleanders & dry golden grass tufts around base!
    for (let k = 0; k < 3; k++) {
      const a = rng.range(0, TAU);
      const r = rng.range(1.6, 3.8);
      const sx = ag.x + Math.cos(a) * r, sz = ag.z + Math.sin(a) * r;
      if (queryNearestRoad(sx, sz).clearance < 1.2) continue;
      if (k === 0) addAnyShrub(sx, sz, 0.88, 1.52, -0.08, 0.38, true);
      else if (k === 1) addLavenderBush(sx, sz, 0.84, 1.32, 0.38);
      else addBloomingOleander(sx, sz, rng.range(1.05, 1.48));
    }
  }

  // R48 Dense Phrygana, Rosemary, Thyme, Dry Golden Grass & Wildflower Carpets (10 Open Sanctuary Grove, 06 Melite, 12 Ilissos, 21 V8!)
  // Ensures zero trees stand on sterile bare sand while keeping roads & plazas clean!
  for (let i = 0; i < 140; i++) {
    // R48 Shot 10 Open Sanctuary Grove ([-92, 118] -> [-128, 92]): 100% REAL 3D scanned Poly Haven shrubs, lavender, flowers, ferns & lush dry grass!
    const gx = rng.range(-146, -88);
    const gz = rng.range(78, 126);
    if (Math.hypot(gx + 92, gz - 118) < 4.8) continue;
    if (queryNearestRoad(gx, gz).clearance < 1.4) continue;
    addGroundBotanical(hero3DGrassSpots, gx, gz, 1.25, 1.95, -0.04, { maxSlope: 0.42, pad: 0.5, tint: [0.98, 0.94, 0.72] });
    if (i % 2 === 0) addAnyShrub(gx + rng.range(-1.8, 1.8), gz + rng.range(-1.8, 1.8), 0.78, 1.22, -0.08, 0.40, true);
    if (i % 4 === 0) addLavenderBush(gx + rng.range(-1.6, 1.6), gz + rng.range(-1.6, 1.6), 0.76, 1.12, 0.38);
    if (i % 3 === 0) addWildflower(gx + rng.range(-1.6, 1.6), gz + rng.range(-1.6, 1.6), 0.82, 1.26, false, true);
    if (i % 9 === 0) addBloomingOleander(gx + rng.range(-2.0, 2.0), gz + rng.range(-2.0, 2.0), rng.range(1.02, 1.38));
  }
  // P1-2 FIX (T20): Lush cohesive multi-scale coastal phrygana + golden grass drifts anchoring ALL visible T04 plane bases (incl. right plane `[660, 408]`!) w/ ZERO lone left sand dot!
  for (const [px, pz] of [[668, 415], [660, 408], [718, 405], [618, 442]]) {
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * TAU + rng.range(-0.3, 0.3);
      const r = rng.range(0.7, 3.6);
      const sx = px + Math.cos(a) * r, sz = pz + Math.sin(a) * r;
      if (isWater(sx, sz)) continue;
      addGroundBotanical(hero3DGrassSpots, sx, sz, 1.55, 2.35, -0.05, { maxSlope: 0.45, pad: 0.3, tint: [0.98, 0.90, 0.62] });
      if (k % 5 === 0) addGroundBotanical(shrub02HeroSpots, sx + rng.range(-0.5, 0.5), sz + rng.range(-0.5, 0.5), 1.10, 1.44, -0.08, { maxSlope: 0.45, pad: 0.4 });
    }
  }
  for (const [dx, dz] of [[664, 417], [671, 414], [662, 409]]) {
    if (isWater(dx, dz)) continue;
    addGroundBotanical(shrub02HeroSpots, dx, dz, 1.22, 1.50, -0.09, { maxSlope: 0.42, pad: 0.4 });
    addGroundBotanical(shrub02HeroSpots, dx + 0.9, dz - 0.5, 0.85, 1.15, -0.08, { maxSlope: 0.42, pad: 0.4 });
    for (let g = 0; g < 12; g++) {
      const a = (g / 12) * TAU + rng.range(-0.3, 0.3);
      const r = rng.range(0.5, 2.4);
      if (!isWater(dx + Math.cos(a) * r, dz + Math.sin(a) * r)) {
        addGroundBotanical(hero3DGrassSpots, dx + Math.cos(a) * r, dz + Math.sin(a) * r, 1.60, 2.40, -0.05, { maxSlope: 0.42, pad: 0.3, tint: [0.98, 0.90, 0.62] });
      }
    }
  }
  // P2-2 FIX (T16): Natural dry golden meadow verge drifts on the LEFT flank of T10 Ilissos Rotunda promenade!
  for (let i = 0; i < 36; i++) {
    const lx = rng.range(296, 322);
    const lz = rng.range(236, 268);
    if (isWater(lx, lz) || queryNearestRoad(lx, lz).clearance < 1.2) continue;
    addGroundBotanical(hero3DGrassSpots, lx, lz, 1.05, 1.62, -0.04, { maxSlope: 0.38, pad: 0.3, tint: [0.95, 0.89, 0.64] });
  }
  // R48 Enrich 21 V8 Olympieion & Ilissos Valley Floor with natural olive/cypress/maquis clusters (transforms bare tan foreground!)
  for (let i = 0; i < 42; i++) {
    const vx = rng.range(455, 735);
    const vz = rng.range(265, 455);
    if (isWater(vx, vz) || isBlockingHeroCamera(vx, vz) || isInsideBuildingCore(vx, vz, 4.5)) continue;
    if (queryNearestRoad(vx, vz).clearance < 3.4 || distToPolylineWithTangent(vx, vz, THEMISTOCLEAN_WALL_RING, true).dist < 8.5) continue;
    if (slopeAt(vx, vz) > 0.40) continue;
    const roll = rng.random();
    if (roll < 0.52) olivesANoShadow.push(makeOliveSpot(vx, vz, rng.range(0.95, 1.34)));
    else if (roll < 0.78) cypressesNoShadow.push(makeCypressSpot(vx, vz, rng.range(0.90, 1.32)));
    else planesBNoShadow.push(makePlaneSpot(vx, vz, rng.range(0.88, 1.18), false));
  }
  for (let i = 0; i < 120; i++) {
    // 21 V8 Olympieion & Ilissos Valley floor scrub + dry grass pockets
    const vx = rng.range(455, 745);
    const vz = rng.range(240, 475);
    if (isWater(vx, vz) || isInsideBuildingCore(vx, vz, 2.5) || queryNearestRoad(vx, vz).clearance < 2.0) continue;
    addGroundBotanical(cardGrassSpots, vx, vz, 1.25, 2.15, -0.04, { maxSlope: 0.42, pad: 0.8, tint: [0.92, 0.88, 0.60] });
    if (i % 2 === 0) addAnyShrub(vx + rng.range(-2.4, 2.4), vz + rng.range(-2.4, 2.4), 0.95, 1.68, -0.08, 0.40, false);
    if (i % 5 === 0) addBloomingOleander(vx + rng.range(-2.8, 2.8), vz + rng.range(-2.8, 2.8), rng.range(1.10, 1.55));
  }
  for (let i = 0; i < 65; i++) {
    // 06 Melite hillside roadside & courtyard stone-terrace verge scrub (strictly off cobblestone street!)
    const mx = rng.range(-575, -505);
    const mz = rng.range(-148, -82);
    if (queryNearestRoad(mx, mz).clearance < 2.2) continue;
    addGroundBotanical(cardGrassSpots, mx, mz, 0.85, 1.48, -0.04, { maxSlope: 0.42, pad: 0.7, tint: [0.94, 0.88, 0.62] });
    if (i % 2 === 0) addAnyShrub(mx + rng.range(-1.6, 1.6), mz + rng.range(-1.6, 1.6), 0.68, 1.22, -0.08, 0.40, true);
    if (i % 4 === 0) addLavenderBush(mx + rng.range(-1.4, 1.4), mz + rng.range(-1.4, 1.4), 0.70, 1.08, 0.38);
  }
  for (let i = 0; i < 55; i++) {
    // 12 Ilissos Rotunda outer perimeter greenery (strictly outside 24.5m paved Rotunda plaza!)
    const ix = rng.range(282, 392);
    const iz = rng.range(212, 316);
    if (Math.hypot(ix - 340, iz - 265) < 24.5) continue;
    if (queryNearestRoad(ix, iz).clearance < 2.2) continue;
    addGroundBotanical(cardGrassSpots, ix, iz, 0.95, 1.65, -0.04, { maxSlope: 0.42, pad: 0.7, tint: [0.92, 0.88, 0.62] });
    if (i % 2 === 0) addAnyShrub(ix + rng.range(-1.8, 1.8), iz + rng.range(-1.8, 1.8), 0.78, 1.38, -0.08, 0.40, true);
    if (i % 4 === 0) addBloomingOleander(ix + rng.range(-2.0, 2.0), iz + rng.range(-2.0, 2.0), rng.range(1.02, 1.42));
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
  // Acropolis summit perimeter stays clean carved marble & bedrock (no neon grass/lavender in summit paving — shot_010!)
  // Sacred Olive of Athena inside Pandroseion (-38.5, -66.5) is placed in heroOlivesASpecs.

  // 4b. Classical Agora Perimeter Curb Seams, Stoa Bases & Excavated Garden of Hephaestus (Views 3 & 4!)
  // Keep open bustling Agora market square (x in [-422..-286], z in [-518..-312]) clean compacted earth (ZERO stray lawn weeds!)
  const isAgoraMarketFloor = (ax, az) => ax > -422 && ax < -286 && az > -518 && az < -312;
  for (let i = 0; i < 150; i++) {
    const x = rng.range(-498, -250);
    const z = rng.range(-545, -295);
    if (isAgoraMarketFloor(x, z)) continue;
    if (queryNearestRoad(x, z).clearance < 1.8) continue;
    addAnyShrub(x, z, 0.62, 1.28, -0.08, 0.36, true);
    if (i < 65) addFern(x + rng.range(-2, 2), z + rng.range(-2, 2), 0.80, 1.36, 0.36, true);
    if (i < 28) addBloomingOleander(x + rng.range(-2, 2), z + rng.range(-2, 2), rng.range(1.10, 1.50));
  }
  // Curated Agora marble terrace & Hephaisteion retaining wall lavender clusters ONLY (zero floating dirt dots!)
  const agoraLavenderSpots = [
    [-428, -482], [-427, -472], [-426, -462], [-427, -452], [-428, -444],
    [-450, -438], [-462, -436], [-474, -440], [-456, -476], [-470, -478],
  ];
  for (const [lx, lz] of agoraLavenderSpots) {
    if (queryNearestRoad(lx, lz).clearance < 1.4) continue;
    addLavenderBush(lx, lz, 0.88, 1.30, 0.36);
    addWildflower(lx + rng.range(-1.4, 1.4), lz + rng.range(-1.4, 1.4), 0.78, 1.20, false, true);
  }
  for (let i = 0; i < 220; i++) {
    const x = rng.range(-495, -245);
    const z = rng.range(-540, -290);
    if (isAgoraMarketFloor(x, z)) continue;
    if (Math.hypot(x + 348.6, z + 468.1) < 6.5) continue;
    if (queryNearestRoad(x, z).clearance < 1.5) continue;
    addGroundBotanical(cardGrassSpots, x, z, 0.84, 1.48, -0.04);
    if (i % 2 === 0) addWildflower(x + rng.range(-1.6, 1.6), z + rng.range(-1.6, 1.6), 0.80, 1.34, false, true);
  }

  // The formal garden belongs to a later phase (Pounder, Hesperia,
  // p. 242). Keep its layout in the optional fantasy reconstruction.
  {
    const heph = MONUMENTS_406BCE.hephaisteion;
    const hRot = bearingToRotY(heph.bearingDeg || 100.62);
    const cosH = Math.cos(hRot);
    const sinH = Math.sin(hRot);
    // Temple local axes: local Z = length (L=31.77, along facade axis), local X = width (W=13.75)
    const potSpots = [];
    // Double archaeological rows along South & North flanks of Hephaisteion crepidoma
    for (const side of [-1, 1]) {
      for (const rowOff of [9.6, 13.0]) {
        for (let k = -3; k <= 3; k++) {
          const lz = k * 4.3;
          const lx = side * rowOff;
          const wx = heph.enu[0] + lx * cosH + lz * sinH;
          const wz = heph.enu[1] - lx * sinH + lz * cosH;
          if (slopeAt(wx, wz) > 0.38 || isInsideBuildingCore(wx, wz, 0.6)) continue;
          potSpots.push({ x: wx, y: heightAt(wx, wz), z: wz, sc: 1.05, kind: (Math.abs(k) + (rowOff > 11 ? 1 : 0)) % 3 });
        }
      }
    }
    // Symmetrical row behind West opisthodomos of Hephaisteion
    for (let k = -2; k <= 2; k++) {
      const lx = k * 4.4;
      const lz = -19.6;
      const wx = heph.enu[0] + lx * cosH + lz * sinH;
      const wz = heph.enu[1] - lx * sinH + lz * cosH;
      if (slopeAt(wx, wz) > 0.38 || isInsideBuildingCore(wx, wz, 0.6)) continue;
      potSpots.push({ x: wx, y: heightAt(wx, wz), z: wz, sc: 1.02, kind: Math.abs(k) % 3 });
    }
    // Flanking East terrace sanctuary planters (clearly visible framing North & South sides of Shot 17!)
    for (const side of [-1, 1]) {
      for (const [lxOff, lzOff] of [[9.8, 17.6], [13.2, 16.4], [11.6, 21.8], [15.4, 20.4]]) {
        const lx = side * lxOff;
        const lz = lzOff;
        const wx = heph.enu[0] + lx * cosH + lz * sinH;
        const wz = heph.enu[1] - lx * sinH + lz * cosH;
        if (slopeAt(wx, wz) > 0.42 || isInsideBuildingCore(wx, wz, 0.4)) continue;
        potSpots.push({ x: wx, y: heightAt(wx, wz), z: wz, sc: 1.24, kind: (lzOff > 19 ? 1 : 0) });
      }
    }
    if (potSpots.length > 0) {
      // Continue sampling the same placements in both periods. Later
      // districts share this random stream, including the flower variants.
      const gardenBatches = [cardMaquisSpots, flowerHeroSpots, cardFlowerSpots,
        shrub02HeroSpots, hero3DGrassSpots, lavender03HeroSpots, cardLavenderSpots];
      const starts = gardenBatches.map(batch => batch.length);
      let potIM;
      if (fantasy) {
        // Sculpted flanged Attic terracotta planting pot (LatheGeometry with tapered body, rolled rim & recessed collar, valid UVs!)
        const potProfile = [
          new THREE.Vector2(0.01, -0.18),
          new THREE.Vector2(0.32, -0.18),
          new THREE.Vector2(0.36, 0.02),
          new THREE.Vector2(0.44, 0.30),
          new THREE.Vector2(0.50, 0.42),
          new THREE.Vector2(0.54, 0.48),
          new THREE.Vector2(0.49, 0.54),
          new THREE.Vector2(0.42, 0.52),
          new THREE.Vector2(0.38, 0.36),
          new THREE.Vector2(0.01, 0.34),
        ];
        const potGeo = new THREE.LatheGeometry(potProfile, 16);
        potGeo.computeVertexNormals();
        const potMat = marbleMaterial({ variant: 'terracotta', seed: 9.4 });
        potIM = new THREE.InstancedMesh(potGeo, potMat, potSpots.length);
        potIM.name = 'garden-of-hephaestus-terracotta-pots';
        potIM.castShadow = false;
        potIM.userData.castShadow = false;
        potIM.receiveShadow = true;
        potIM.userData.streetDetailMaxDist = FLORA_UNDERGROWTH_MAX_DIST;
      }
      const dummy = new THREE.Object3D();
      for (let i = 0; i < potSpots.length; i++) {
        const pt = potSpots[i];
        dummy.position.set(pt.x, pt.y + 0.02, pt.z);
        dummy.rotation.set(0, rng.range(0, TAU), 0);
        dummy.scale.set(pt.sc, pt.sc, pt.sc);
        dummy.updateMatrix();
        potIM?.setMatrixAt(i, dummy.matrix);
        // Myrtle, scarlet-blooming pomegranate/oleander & fragrant laurel/rosemary growing directly out of each terracotta pot!
        if (pt.kind === 0) {
          addGroundBotanical(cardMaquisSpots, pt.x, pt.z, 1.05 * pt.sc, 1.38 * pt.sc, 0.24 * pt.sc, { maxSlope: 0.42, pad: 0.15, tint: [0.76, 1.02, 0.66] });
          addWildflower(pt.x + rng.range(-0.18, 0.18), pt.z + rng.range(-0.18, 0.18), 0.72, 1.02, true, true);
        } else if (pt.kind === 1) {
          addBloomingOleander(pt.x, pt.z, rng.range(1.05, 1.32) * pt.sc);
        } else {
          addLavenderBush(pt.x, pt.z, 0.90 * pt.sc, 1.24 * pt.sc, 0.42);
        }
      }
      if (potIM) root.add(finalizeFloraTileMesh(potIM, 1.0));
      else gardenBatches.forEach((batch, i) => { batch.length = starts[i]; });
    }
  }

  // 4c. Sanctuary of Dionysus, Theatre Parodos, Odeion Flanks & South Slope (View 6 — 100% clear of paved court, roads & Odeion!)
  for (let i = 0; i < 165; i++) {
    const x = rng.range(24, 240);
    const z = rng.range(72, 228);
    if (queryNearestRoad(x, z).clearance < 2.2) continue;
    addAnyShrub(x, z, 0.74, 1.50, -0.10, 0.36, true);
    if (i < 75) addFern(x + rng.range(-2.2, 2.2), z + rng.range(-2.2, 2.2), 0.84, 1.46, 0.36, true);
    if (i < 34) addBloomingOleander(x + rng.range(-2.5, 2.5), z + rng.range(-2.5, 2.5), rng.range(1.15, 1.62));
  }
  // Anchor lavender/rosemary strictly along Sanctuary terrace walls (zero steep-cliff dots or road encroachment!)
  for (const [lx, lz] of [[48, 136], [52, 150], [58, 164], [148, 182], [164, 182], [184, 182]]) {
    if (queryNearestRoad(lx, lz).clearance < 2.2) continue;
    addLavenderBush(lx, lz, 0.90, 1.40, 0.36);
    addLavenderBush(lx + rng.range(-1.6, 1.6), lz + rng.range(-1.2, 1.2), 0.78, 1.18, 0.36);
  }
  for (let i = 0; i < 240; i++) {
    const x = rng.range(26, 240);
    const z = rng.range(74, 230);
    if (queryNearestRoad(x, z).clearance < 2.2) continue;
    addGroundBotanical(cardGrassSpots, x, z, 0.84, 1.42, -0.05);
    if (i < 120) addWildflower(x + rng.range(-1.8, 1.8), z + rng.range(-1.8, 1.8), 0.80, 1.32, false, true);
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
    { cx: -652, cz: -708, rMin: 27.5, rMax: 33.0, nCyp: 6,  nShrub: 12, syMin: 1.00, syMax: 1.42 }, // Kerameikos Rotunda
    { cx: -355, cz: -408, rMin: 26.0, rMax: 31.0, nCyp: 6,  nShrub: 12, syMin: 0.95, syMax: 1.32 }, // Agora SW Nymphaeum
    { cx: -596, cz: -844, rMin: 34.5, rMax: 40.0, nCyp: 8,  nShrub: 14, syMin: 1.08, syMax: 1.50 }, // Academy Peristyle (strictly clear of colonnade!)
  ];
  for (const lm of v6LandmarkFraming) {
    // Framing columnar dark-emerald cypress ring / avenue pairs
    for (let k = 0; k < lm.nCyp; k++) {
      const ang = (k / lm.nCyp) * TAU + rng.range(-0.14, 0.14);
      const rad = rng.range(lm.rMin, lm.rMax);
      const wx = lm.cx + Math.cos(ang) * rad;
      const wz = lm.cz + Math.sin(ang) * rad;
      if (isWater(wx, wz) || slopeAt(wx, wz) > 0.38 || isInsideMonumentFootprint(wx, wz, 2.5) || isBlockingHeroCamera(wx, wz)) continue;
      if (queryNearestRoad(wx, wz).clearance < 3.5) continue;
      cypressesNoShadow.push(makeCypressSpot(wx, wz, rng.range(lm.syMin, lm.syMax)));
    }
    // Lush blooming crimson oleander & deep violet lavender perimeter beds
    for (let k = 0; k < lm.nShrub; k++) {
      const ang = (k / lm.nShrub) * TAU + rng.range(-0.18, 0.18);
      const rad = rng.range(lm.rMin - 1.0, lm.rMax - 0.5);
      const wx = lm.cx + Math.cos(ang) * rad;
      const wz = lm.cz + Math.sin(ang) * rad;
      if (queryNearestRoad(wx, wz).clearance < 2.2) continue;
      if (k % 2 === 0) {
        addLavenderBush(wx, wz, 0.98, 1.52, 0.36);
      } else {
        addGroundBotanical(cardMaquisSpots, wx, wz, 1.02, 1.38, -0.08, { maxSlope: 0.36, pad: 0.8, tint: [0.72, 0.90, 0.66] });
        addGroundBotanical(cardFlowerSpots, wx + rng.range(-0.4, 0.4), wz + rng.range(-0.4, 0.4), 0.90, 1.32, 0.16, {
          maxSlope: 0.36,
          pad: 0.8,
          tint: rng.chance(0.55) ? [1.22, 0.36, 0.44] : [0.96, 0.46, 1.18],
        });
      }
    }
  }

  // V1 Acropolis Cliff Ledges: Lush dark-emerald cypress clusters & purple/crimson flowering rock maquis (crop7, sbs_1!)
  // Strictly positioned on grounded lower/mid karst rock ledges (slope <= 0.42!) clear of Propylaea & Athena Nike sightline.
  const v1CliffCypresses = [
    [-190, 44, 0.96], [-182, 52, 1.04], [-172, 46, 0.88], [-164, 54, 0.94],
    [-144, 46, 0.92], [-136, 56, 1.00], [-122, 54, 0.90], [-108, 48, 0.86],
    [-152, 36, 0.84], [-118, 38, 0.88],
  ];
  for (const [cx, cz, sc] of v1CliffCypresses) {
    if (slopeAt(cx, cz) <= 0.42 && !isBlockingHeroCamera(cx, cz) && !isInsideBuildingCore(cx, cz, 1.5)) {
      cypressesNoShadow.push(makeCypressSpot(cx, cz, sc));
    }
    for (let m = 0; m < 3; m++) {
      const mx = cx + rng.range(-4.8, 4.8);
      const mz = cz + rng.range(-4.2, 4.2);
      if (slopeAt(mx, mz) > 0.40) continue;
      if (m === 0) addLavenderBush(mx, mz, 1.05, 1.55, 0.40);
      else {
        addGroundBotanical(cardMaquisSpots, mx, mz, 1.05, 1.45, -0.08, { maxSlope: 0.40, pad: 0.4, tint: [0.68, 0.88, 0.62] });
        addGroundBotanical(cardFlowerSpots, mx + rng.range(-0.4, 0.4), mz + rng.range(-0.4, 0.4), 0.90, 1.30, 0.16, {
          maxSlope: 0.38,
          pad: 0.4,
          tint: m === 1 ? [1.18, 0.38, 0.48] : [0.92, 0.48, 1.18], // crimson/purple flowering rock maquis!
        });
      }
    }
  }

  // =========================================================================
  // 4g. P0 LUSH MULTI-LAYERED MEDITERRANEAN SACRED GROVES & DENSE UNDERSTORY
  //     (South Slope / Peripatos, Theatre-Odeion Flanks, Areopagus, Pnyx,
  //      Philopappos/Mouseion, Ilissos Valley, Kerameikos & Agora Edges!)
  //     Replaces sparse lonely trees on yellow dirt with organic clusters of
  //     3–8 varied trees (tall dark-emerald cypresses + wide silvery Attic olives
  //     + umbrella stone pines + spreading plane trees) anchored by dense grounded
  //     maquis/laurel/oleander/rosemary/lavender/grass understory (slope <= 0.40!).
  // =========================================================================
  const placedGroveTrunks = [];
  const isClearForGroveTree = (tx, tz, { allowInside = true, roadMargin = 2.8, allowPeripatosEdge = false } = {}) => {
    if (isWater(tx, tz)) return false;
    if (!allowInside && isInsideThemistocleanWall(tx, tz)) return false;
    if (slopeAt(tx, tz) > 0.40) return false;
    const ty = heightAt(tx, tz);
    if (ty < 6.0 || ty > 235.0) return false;
    if (isBlockingHeroCamera(tx, tz)) return false;
    if (isInsideBuildingCore(tx, tz, 2.2)) return false;
    if (isInsideDionysusPavedCourt(tx, tz)) return false;
    if (isInsideKerameikosFarmOrKilns(tx, tz, 2.0)) return false;
    if (isInStreamBed(tx, tz, 3.0)) return false;
    // Theatre of Dionysus seating & orchestra clearance (strictly outside ikria!)
    if (Math.hypot(tx - 95, tz - 108) < 43.5) return false;
    // Keep Peripatos South Slope stone walkway ribbon (~z = 79..86 from x = -40..135) open for pedestrians!
    if (tx > -45 && tx < 138 && tz > 79 && tz < 86) return false;
    // Keep Acropolis summit plateau paved precinct clear
    const adx = (tx + 26) / 140;
    const adz = (tz + 18) / 58;
    if (adx * adx + adz * adz < 1.0) return false;
    // Keep Panathenaic West Ramp clear
    if (tx > -235 && tx < -138 && tz > -55 && tz < 8) return false;
    // Keep Pnyx Phase I auditorium bowl clear
    if (Math.hypot(tx + 639, tz + 7) < 42) return false;
    if (distToPolylineWithTangent(tx, tz, THEMISTOCLEAN_WALL_RING, true).dist < 7.5) return false;
    if (isTooCloseToLongWalls(tx, tz, 10.0)) return false;
    if (!allowPeripatosEdge && queryNearestRoad(tx, tz).clearance < roadMargin) return false;
    if (allowPeripatosEdge && queryNearestRoad(tx, tz).clearance < 1.8) return false;
    for (let i = 0; i < placedGroveTrunks.length; i++) {
      const p = placedGroveTrunks[i];
      const dx = tx - p[0], dz = tz - p[1];
      if (dx * dx + dz * dz < 9.6) return false; // >= 3.1m trunk separation for organic interlocking crowns
    }
    return true;
  };

  /**
   * Plant an organic Mediterranean sacred grove cluster (3-8 varied trees + multi-layered
   * grounded maquis, laurel, oleander, rosemary/lavender, wildflower & wild grass understory).
   */
  const plantMediterraneanGroveCluster = ({
    cx,
    cz,
    radius = 12,
    treeCount = 6,
    understoryCount = 26,
    castRatio = 0.0,
    style = 'mixed', // 'mixed' | 'cypress_olive' | 'pine_olive' | 'plane_sanctuary'
    scaleBoost = 1.0,
    allowInside = true,
    allowPeripatosEdge = false,
  }) => {
    let treesPlaced = 0;
    for (let tries = 0; tries < treeCount * 7 && treesPlaced < treeCount; tries++) {
      const ang = (treesPlaced / Math.max(1, treeCount)) * TAU + rng.range(-0.55, 0.55);
      const rad = treesPlaced === 0 ? rng.range(0.0, radius * 0.25) : rng.range(radius * 0.22, radius);
      const tx = cx + Math.cos(ang) * rad;
      const tz = cz + Math.sin(ang) * rad;
      if (!isClearForGroveTree(tx, tz, { allowInside, allowPeripatosEdge })) continue;

      const doCast = castRatio > 0 && rng.random() < castRatio;
      const r = rng.random();
      if (style === 'cypress_olive') {
        if (r < 0.44) {
          const sp = makeCypressSpot(tx, tz, rng.range(1.04, 1.46) * scaleBoost);
          if (doCast) cypresses.push(sp); else cypressesNoShadow.push(sp);
        } else if (r < 0.84) {
          const sp = makeOliveSpot(tx, tz, rng.range(1.02, 1.38) * scaleBoost);
          if (doCast) { if (rng.chance(0.6)) olivesA.push(sp); else olivesB.push(sp); }
          else { if (rng.chance(0.6)) olivesANoShadow.push(sp); else olivesBNoShadow.push(sp); }
        } else {
          const sp = makeStonePineSpot(tx, tz, rng.range(0.98, 1.30) * scaleBoost);
          if (doCast) stonePines.push(sp); else stonePinesNoShadow.push(sp);
        }
      } else if (style === 'pine_olive') {
        if (r < 0.36) {
          const sp = makeStonePineSpot(tx, tz, rng.range(1.02, 1.38) * scaleBoost);
          if (doCast) stonePines.push(sp); else stonePinesNoShadow.push(sp);
        } else if (r < 0.76) {
          const sp = makeOliveSpot(tx, tz, rng.range(1.04, 1.40) * scaleBoost);
          if (doCast) { if (rng.chance(0.6)) olivesA.push(sp); else olivesB.push(sp); }
          else { if (rng.chance(0.6)) olivesANoShadow.push(sp); else olivesBNoShadow.push(sp); }
        } else {
          const sp = makeCypressSpot(tx, tz, rng.range(1.00, 1.40) * scaleBoost);
          if (doCast) cypresses.push(sp); else cypressesNoShadow.push(sp);
        }
      } else if (style === 'plane_sanctuary') {
        if (r < 0.34) {
          const sp = makePlaneSpot(tx, tz, rng.range(0.94, 1.24) * scaleBoost, false);
          if (doCast) { if (rng.chance(0.5)) planesA.push(sp); else planesB.push(sp); }
          else { if (rng.chance(0.5)) planesANoShadow.push(sp); else planesBNoShadow.push(sp); }
        } else if (r < 0.66) {
          const sp = makeCypressSpot(tx, tz, rng.range(1.02, 1.44) * scaleBoost);
          if (doCast) cypresses.push(sp); else cypressesNoShadow.push(sp);
        } else {
          const sp = makeOliveSpot(tx, tz, rng.range(1.00, 1.36) * scaleBoost);
          if (doCast) { if (rng.chance(0.6)) olivesA.push(sp); else olivesB.push(sp); }
          else { if (rng.chance(0.6)) olivesANoShadow.push(sp); else olivesBNoShadow.push(sp); }
        }
      } else {
        if (r < 0.32) {
          const sp = makeCypressSpot(tx, tz, rng.range(1.04, 1.48) * scaleBoost);
          if (doCast) cypresses.push(sp); else cypressesNoShadow.push(sp);
        } else if (r < 0.66) {
          const sp = makeOliveSpot(tx, tz, rng.range(1.02, 1.40) * scaleBoost);
          if (doCast) { if (rng.chance(0.6)) olivesA.push(sp); else olivesB.push(sp); }
          else { if (rng.chance(0.6)) olivesANoShadow.push(sp); else olivesBNoShadow.push(sp); }
        } else if (r < 0.86) {
          const sp = makeStonePineSpot(tx, tz, rng.range(0.98, 1.32) * scaleBoost);
          if (doCast) stonePines.push(sp); else stonePinesNoShadow.push(sp);
        } else {
          const sp = makePlaneSpot(tx, tz, rng.range(0.92, 1.22) * scaleBoost, true);
          if (doCast) planesB.push(sp); else planesBNoShadow.push(sp);
        }
      }
      placedGroveTrunks.push([tx, tz]);
      treesPlaced++;

      // Immediate root-collar shrub & grass collar hugging every grove trunk!
      for (let c = 0; c < 3; c++) {
        const ca = rng.range(0, TAU);
        const cr = rng.range(1.1, 3.2);
        const sx = tx + Math.cos(ca) * cr;
        const sz = tz + Math.sin(ca) * cr;
        if (queryNearestRoad(sx, sz).clearance < 1.3) continue;
        if (Math.hypot(sx - 95, sz - 108) < 42.5) continue;
        if (c === 0) addAnyShrub(sx, sz, 0.96, 1.68, -0.10, 0.40, true);
        else if (c === 1) addGroundBotanical(cardGrassSpots, sx, sz, 1.10, 1.85, -0.05, { maxSlope: 0.40, tint: [0.84, 1.02, 0.72] });
        else if (rng.chance(0.55)) addLavenderBush(sx, sz, 0.88, 1.42, 0.38);
        else addWildflower(sx, sz, 0.85, 1.38, false, true);
      }
    }

    // Broad multi-layered Mediterranean maquis, laurel/myrtle, oleander, rosemary/lavender & wild grass carpet!
    for (let u = 0; u < understoryCount; u++) {
      const a = rng.range(0, TAU);
      const rr = Math.sqrt(rng.random()) * (radius * 1.22);
      const ux = cx + Math.cos(a) * rr;
      const uz = cz + Math.sin(a) * rr;
      if (queryNearestRoad(ux, uz).clearance < 1.3) continue;
      if (Math.hypot(ux - 95, uz - 108) < 42.5) continue;
      if (ux > -45 && ux < 138 && uz > 80 && uz < 85) continue; // Keep Peripatos footpath tread clean
      const pick = rng.random();
      if (pick < 0.34) {
        // Dense dark-green Mediterranean maquis / laurel / myrtle shrub
        addAnyShrub(ux, uz, 0.90, 1.72, -0.10, 0.40, true);
      } else if (pick < 0.56) {
        // Golden-green Attic wild grass & herb tuft
        addGroundBotanical(cardGrassSpots, ux, uz, 1.05, 1.85, -0.05, { maxSlope: 0.40, tint: [0.88, 1.02, 0.74] });
      } else if (pick < 0.72) {
        // Fragrant violet-blue lavender & rosemary bush
        addLavenderBush(ux, uz, 0.86, 1.45, 0.38);
      } else if (pick < 0.84) {
        // Blooming pink/white Mediterranean oleander bush
        addBloomingOleander(ux, uz, rng.range(1.12, 1.56));
      } else if (pick < 0.93) {
        // Shade fern under grove canopy
        addFern(ux, uz, 0.84, 1.42, 0.38, true);
      } else {
        // Clustered Attic wildflowers
        addWildflower(ux, uz, 0.82, 1.36, false, true);
      }
    }
  };

  // --- SOUTH SLOPE / PERIPATOS SACRED GROVES (Directly transforms sparse yellow-dirt slope in V6!) ---
  // Keep castRatio = 0.0 on added groves (curated hero V6 trees already cast crisp shadows -> keeps total shadow trees <= 320 for >= 30 FPS!)
  const southSlopeGroves = [
    // West of Theatre of Dionysus & Asclepieion terraced groves (fills V6 left hillside!)
    { cx: 36,  cz: 108, radius: 13, treeCount: 7, understoryCount: 24, castRatio: 0.0, style: 'cypress_olive', scaleBoost: 1.08, allowPeripatosEdge: true },
    { cx: 18,  cz: 132, radius: 15, treeCount: 7, understoryCount: 24, castRatio: 0.0, style: 'mixed', scaleBoost: 1.10, allowPeripatosEdge: true },
    { cx: -8,  cz: 108, radius: 14, treeCount: 6, understoryCount: 22, castRatio: 0.0, style: 'pine_olive', scaleBoost: 1.06, allowPeripatosEdge: true },
    { cx: -32, cz: 138, radius: 16, treeCount: 6, understoryCount: 20, castRatio: 0.0, style: 'mixed', scaleBoost: 1.06 },
    { cx: 44,  cz: 156, radius: 12, treeCount: 6, understoryCount: 22, castRatio: 0.0, style: 'plane_sanctuary', scaleBoost: 1.06, allowPeripatosEdge: true },
    { cx: 24,  cz: 182, radius: 14, treeCount: 5, understoryCount: 20, castRatio: 0.0, style: 'cypress_olive', scaleBoost: 1.04 },
    // Wedge between Theatre East Wing, SE Cliff Shoulder & Odeion North Flank (kills V6/shot_004 bare yellow-dirt wedge!)
    { cx: 142, cz: 66,  radius: 11, treeCount: 6, understoryCount: 22, castRatio: 0.0, style: 'cypress_olive', scaleBoost: 1.08, allowPeripatosEdge: true },
    { cx: 166, cz: 66,  radius: 12, treeCount: 6, understoryCount: 22, castRatio: 0.0, style: 'pine_olive', scaleBoost: 1.08, allowPeripatosEdge: true },
    { cx: 194, cz: 66,  radius: 12, treeCount: 6, understoryCount: 20, castRatio: 0.0, style: 'cypress_olive', scaleBoost: 1.06, allowPeripatosEdge: true },
    { cx: 214, cz: 78,  radius: 11, treeCount: 5, understoryCount: 12, castRatio: 0.0, style: 'mixed', scaleBoost: 1.06, allowPeripatosEdge: true },
    { cx: 130, cz: 118, radius: 7,  treeCount: 4, understoryCount: 18, castRatio: 0.0, style: 'cypress_olive', scaleBoost: 0.96, allowPeripatosEdge: true },
    { cx: 144, cz: 144, radius: 8,  treeCount: 4, understoryCount: 18, castRatio: 0.0, style: 'cypress_olive', scaleBoost: 0.98, allowPeripatosEdge: true },
    { cx: 52,  cz: 116, radius: 10, treeCount: 5, understoryCount: 20, castRatio: 0.0, style: 'cypress_olive', scaleBoost: 1.04, allowPeripatosEdge: true },
    { cx: 64,  cz: 82,  radius: 9,  treeCount: 4, understoryCount: 18, castRatio: 0.0, style: 'pine_olive', scaleBoost: 1.00, allowPeripatosEdge: true },
    { cx: 146, cz: 94,  radius: 8,  treeCount: 4, understoryCount: 18, castRatio: 0.0, style: 'cypress_olive', scaleBoost: 1.00, allowPeripatosEdge: true },
    // East & South-East of Odeion of Pericles + Sanctuary Foreground Right Flank (frames V6 right!)
    { cx: 242, cz: 108, radius: 14, treeCount: 6, understoryCount: 18, castRatio: 0.0, style: 'mixed', scaleBoost: 1.08 },
    { cx: 248, cz: 158, radius: 15, treeCount: 6, understoryCount: 18, castRatio: 0.0, style: 'pine_olive', scaleBoost: 1.08 },
    { cx: 178, cz: 186, radius: 13, treeCount: 6, understoryCount: 20, castRatio: 0.0, style: 'plane_sanctuary', scaleBoost: 1.06, allowPeripatosEdge: true },
    { cx: 212, cz: 192, radius: 14, treeCount: 5, understoryCount: 18, castRatio: 0.0, style: 'cypress_olive', scaleBoost: 1.04 },
    // Acropolis East & North Lower Skirts (Peripatos sacred ring!)
    { cx: 185, cz: -10, radius: 16, treeCount: 6, understoryCount: 16, castRatio: 0.0, style: 'cypress_olive', scaleBoost: 1.06 },
    { cx: 145, cz: -82, radius: 15, treeCount: 5, understoryCount: 16, castRatio: 0.0, style: 'pine_olive', scaleBoost: 1.04 },
    { cx: 18,  cz: -116, radius: 16, treeCount: 6, understoryCount: 16, castRatio: 0.0, style: 'mixed', scaleBoost: 1.04 },
    { cx: -88, cz: -118, radius: 15, treeCount: 5, understoryCount: 16, castRatio: 0.0, style: 'cypress_olive', scaleBoost: 1.04 },
  ];
  for (const gr of southSlopeGroves) {
    plantPatch(rng,'grove',gr.cx,gr.cz,()=>plantMediterraneanGroveCluster(gr));
  }

  // --- KEY ATHENS HILLSIDE PARKS & SACRED GROVES (Areopagus, Pnyx, Philopappos, Ilissos, Kerameikos, Agora Edges!) ---
  const hillsideParkGroves = [
    // Areopagus rocky hillside & NW Acropolis / Areopagus Rotunda groves (V1, V3 & shot_074!)
    { cx: -348, cz: -134, radius: 16, treeCount: 6, understoryCount: 24, style: 'pine_olive', scaleBoost: 1.05 },
    { cx: -268, cz: -124, radius: 15, treeCount: 6, understoryCount: 24, style: 'cypress_olive', scaleBoost: 1.05 },
    { cx: -324, cz: -72,  radius: 15, treeCount: 6, understoryCount: 24, style: 'mixed', scaleBoost: 1.04 },
    { cx: -276, cz: -74,  radius: 14, treeCount: 5, understoryCount: 22, style: 'cypress_olive', scaleBoost: 1.02 },
    { cx: -132, cz: -146, radius: 14, treeCount: 6, understoryCount: 28, style: 'cypress_olive', scaleBoost: 1.06, allowPeripatosEdge: true },
    { cx: -196, cz: -118, radius: 15, treeCount: 6, understoryCount: 28, style: 'pine_olive', scaleBoost: 1.06, allowPeripatosEdge: true },
    { cx: -148, cz: -112, radius: 14, treeCount: 6, understoryCount: 26, style: 'mixed', scaleBoost: 1.04, allowPeripatosEdge: true },
    { cx: -228, cz: -148, radius: 15, treeCount: 6, understoryCount: 26, style: 'cypress_olive', scaleBoost: 1.04 },
    // East Acropolis Slope overlooking Street of the Tripods (clothes bare slope in shot_075!)
    { cx: 196,  cz: 38,   radius: 13, treeCount: 7, understoryCount: 32, style: 'cypress_olive', scaleBoost: 1.08, allowPeripatosEdge: true },
    { cx: 204,  cz: 8,    radius: 13, treeCount: 7, understoryCount: 32, style: 'pine_olive', scaleBoost: 1.08, allowPeripatosEdge: true },
    { cx: 206,  cz: -28,  radius: 14, treeCount: 7, understoryCount: 30, style: 'mixed', scaleBoost: 1.06, allowPeripatosEdge: true },
    { cx: 186,  cz: 64,   radius: 12, treeCount: 6, understoryCount: 28, style: 'cypress_olive', scaleBoost: 1.06, allowPeripatosEdge: true },
    // Pnyx & Hill of the Nymphs groves (V5 & V7)
    { cx: -692, cz: -46,  radius: 18, treeCount: 7, understoryCount: 22, style: 'pine_olive', scaleBoost: 1.08 },
    { cx: -584, cz: -56,  radius: 16, treeCount: 6, understoryCount: 20, style: 'cypress_olive', scaleBoost: 1.05 },
    { cx: -686, cz: 46,   radius: 18, treeCount: 7, understoryCount: 22, style: 'mixed', scaleBoost: 1.06 },
    { cx: -586, cz: 50,   radius: 16, treeCount: 6, understoryCount: 20, style: 'pine_olive', scaleBoost: 1.05 },
    // Philopappos / Mouseion Hill wooded slopes (V7 & V1 backdrop)
    { cx: -658, cz: 432,  radius: 20, treeCount: 8, understoryCount: 24, style: 'pine_olive', scaleBoost: 1.10 },
    { cx: -558, cz: 448,  radius: 19, treeCount: 7, understoryCount: 22, style: 'cypress_olive', scaleBoost: 1.08 },
    { cx: -642, cz: 528,  radius: 20, treeCount: 7, understoryCount: 22, style: 'mixed', scaleBoost: 1.08 },
    { cx: -552, cz: 520,  radius: 18, treeCount: 7, understoryCount: 22, style: 'pine_olive', scaleBoost: 1.08 },
    // Ilissos Valley, Artemis Agrotera & Olympieion Sacred Groves (V7, V8, shot_085, shot_086 — Phaedrus riparian parkland!)
    { cx: 618,  cz: 392,  radius: 18, treeCount: 7, understoryCount: 28, style: 'plane_sanctuary', scaleBoost: 1.10, allowInside: true },
    { cx: 696,  cz: 446,  radius: 18, treeCount: 7, understoryCount: 28, style: 'mixed', scaleBoost: 1.08, allowInside: false },
    { cx: 745,  cz: 424,  radius: 17, treeCount: 7, understoryCount: 28, style: 'plane_sanctuary', scaleBoost: 1.08, allowInside: false },
    { cx: 692,  cz: 386,  radius: 16, treeCount: 6, understoryCount: 26, style: 'cypress_olive', scaleBoost: 1.06, allowInside: false },
    { cx: 565,  cz: 468,  radius: 18, treeCount: 7, understoryCount: 30, style: 'plane_sanctuary', scaleBoost: 1.10, allowInside: false },
    { cx: 502,  cz: 488,  radius: 18, treeCount: 7, understoryCount: 30, style: 'plane_sanctuary', scaleBoost: 1.08, allowInside: false },
    { cx: 452,  cz: 518,  radius: 18, treeCount: 6, understoryCount: 26, style: 'mixed', scaleBoost: 1.06, allowInside: false },
    { cx: 512,  cz: 438,  radius: 18, treeCount: 6, understoryCount: 24, style: 'plane_sanctuary', scaleBoost: 1.06, allowInside: true },
    { cx: 658,  cz: 294,  radius: 16, treeCount: 6, understoryCount: 22, style: 'cypress_olive', scaleBoost: 1.06, allowInside: false },
    { cx: 486,  cz: 306,  radius: 16, treeCount: 6, understoryCount: 22, style: 'cypress_olive', scaleBoost: 1.05, allowInside: true },
    // Diochares Gate & Lyceum Suburban Sacred Olive Groves & Cypress Avenues (shot_089, shot_090!)
    { cx: 785,  cz: -108, radius: 18, treeCount: 7, understoryCount: 28, style: 'cypress_olive', scaleBoost: 1.08, allowInside: false },
    { cx: 792,  cz: -192, radius: 18, treeCount: 7, understoryCount: 28, style: 'pine_olive', scaleBoost: 1.08, allowInside: false },
    { cx: 868,  cz: -120, radius: 20, treeCount: 8, understoryCount: 30, style: 'mixed', scaleBoost: 1.10, allowInside: false },
    { cx: 882,  cz: -206, radius: 20, treeCount: 8, understoryCount: 30, style: 'cypress_olive', scaleBoost: 1.10, allowInside: false },
    { cx: 966,  cz: -124, radius: 20, treeCount: 8, understoryCount: 28, style: 'pine_olive', scaleBoost: 1.10, allowInside: false },
    { cx: 982,  cz: -212, radius: 20, treeCount: 8, understoryCount: 28, style: 'mixed', scaleBoost: 1.10, allowInside: false },
    // Itonian Gate & Southern Phaleron Approach Groves (shot_093!)
    { cx: 86,   cz: 662,  radius: 18, treeCount: 7, understoryCount: 28, style: 'cypress_olive', scaleBoost: 1.08, allowInside: false },
    { cx: 212,  cz: 656,  radius: 18, treeCount: 7, understoryCount: 28, style: 'pine_olive', scaleBoost: 1.08, allowInside: false },
    { cx: 108,  cz: 726,  radius: 18, treeCount: 7, understoryCount: 26, style: 'mixed', scaleBoost: 1.06, allowInside: false },
    { cx: 224,  cz: 718,  radius: 18, treeCount: 6, understoryCount: 26, style: 'cypress_olive', scaleBoost: 1.06, allowInside: false },
    // Long Walls & Piraeus Highway Corridor Groves (shot_092!)
    { cx: -1082, cz: -195, radius: 20, treeCount: 7, understoryCount: 26, style: 'pine_olive', scaleBoost: 1.08, allowInside: false },
    { cx: -1165, cz: -182, radius: 20, treeCount: 7, understoryCount: 26, style: 'cypress_olive', scaleBoost: 1.08, allowInside: false },
    { cx: -1118, cz: -32,  radius: 20, treeCount: 7, understoryCount: 26, style: 'mixed', scaleBoost: 1.08, allowInside: false },
    { cx: -1212, cz: -46,  radius: 20, treeCount: 7, understoryCount: 26, style: 'pine_olive', scaleBoost: 1.08, allowInside: false },
    // Agora Edges & Kolonos Agoraios Sanctuary Gardens (V3 & V4)
    { cx: -478, cz: -422, radius: 14, treeCount: 6, understoryCount: 24, style: 'cypress_olive', scaleBoost: 1.02 },
    { cx: -484, cz: -486, radius: 14, treeCount: 6, understoryCount: 24, style: 'pine_olive', scaleBoost: 1.02 },
    { cx: -268, cz: -468, radius: 14, treeCount: 6, understoryCount: 24, style: 'plane_sanctuary', scaleBoost: 1.04 },
    // Outer Kerameikos & Academy Sacred Groves (V9)
    { cx: -738, cz: -842, radius: 15, treeCount: 6, understoryCount: 26, style: 'cypress_olive', scaleBoost: 1.08, allowInside: false },
    { cx: -618, cz: -906, radius: 16, treeCount: 7, understoryCount: 26, style: 'pine_olive', scaleBoost: 1.08, allowInside: false },
    { cx: -845, cz: -802, radius: 16, treeCount: 6, understoryCount: 24, style: 'mixed', scaleBoost: 1.06, allowInside: false },
    // West Pnyx Themistoclean Wall & Peiraic Gate Exterior Mediterranean Groves (fixes barren shot_043 & shot_056!)
    { cx: -948, cz: -55,  radius: 18, treeCount: 7, understoryCount: 30, style: 'pine_olive', scaleBoost: 1.08, allowInside: false },
    { cx: -968, cz: -115, radius: 18, treeCount: 7, understoryCount: 28, style: 'cypress_olive', scaleBoost: 1.08, allowInside: false },
    { cx: -944, cz: 24,   radius: 17, treeCount: 6, understoryCount: 26, style: 'mixed', scaleBoost: 1.06, allowInside: false },
    { cx: -985, cz: -315, radius: 18, treeCount: 7, understoryCount: 28, style: 'cypress_olive', scaleBoost: 1.08, allowInside: false },
    { cx: -992, cz: -405, radius: 18, treeCount: 7, understoryCount: 28, style: 'pine_olive', scaleBoost: 1.08, allowInside: false },
    { cx: -970, cz: -225, radius: 17, treeCount: 6, understoryCount: 26, style: 'mixed', scaleBoost: 1.06, allowInside: false },
  ];
  for (const gr of hillsideParkGroves) {
    plantPatch(rng,'grove',gr.cx,gr.cz,()=>plantMediterraneanGroveCluster(gr));
  }

  // Curated Mediterranean cypresses & gnarled olives tucked organically around the upper rim of the
  // carved Theatre of Dionysus bowl (V6 & 08_theatre_eye_level! Uses fast no-shadow batches -> 0 FPS hit!)
  {
    const thSpec = MONUMENTS_406BCE.theatre_dionysus;
    const thRot = bearingToRotY(thSpec.bearingDeg || 168);
    const thCos = Math.cos(thRot), thSin = Math.sin(thRot);
    const thRimAngles = [
      { a: Math.PI * 0.08, r: 33.8, type: 'cypress', sc: 0.92 },
      { a: Math.PI * 0.16, r: 34.4, type: 'olive',   sc: 0.88 },
      { a: Math.PI * 0.28, r: 34.8, type: 'cypress', sc: 0.98 },
      { a: Math.PI * 0.40, r: 35.2, type: 'olive',   sc: 0.84 },
      { a: Math.PI * 0.60, r: 35.2, type: 'olive',   sc: 0.86 },
      { a: Math.PI * 0.72, r: 34.8, type: 'cypress', sc: 0.96 },
      { a: Math.PI * 0.84, r: 34.4, type: 'olive',   sc: 0.90 },
      { a: Math.PI * 0.92, r: 33.8, type: 'cypress', sc: 0.92 },
    ];
    for (const tr of thRimAngles) {
      const lx = Math.cos(tr.a) * tr.r;
      const lz = 4.0 - Math.sin(tr.a) * tr.r;
      const wx = thSpec.enu[0] + lx * thCos + lz * thSin;
      const wz = thSpec.enu[1] - lx * thSin + lz * thCos;
      const wy = heightAt(wx, wz) - 0.16;
      const entry = {
        x: wx, y: wy, z: wz,
        yaw: rng.range(0, TAU), tiltX: 0, tiltZ: 0,
        sx: tr.sc, sy: tr.sc * rng.range(0.95, 1.14), sz: tr.sc,
        cr: rng.range(0.90, 1.04), cg: rng.range(0.94, 1.06), cb: rng.range(0.88, 1.00),
      };
      if (tr.type === 'cypress') cypressesNoShadow.push(entry);
      else olivesANoShadow.push(entry);
    }
  }

  // =========================================================================
  // Seed these approaches independently, keeping the pre-existing
  // distribution elsewhere in Attica unchanged.
  const approaches=gymnasiumPlanting(plantHeight);
  const stands={oliveA:[olivesANoShadow,olivesA],oliveB:[olivesBNoShadow,olivesB],
    plane:[planesANoShadow,planesA]};
  for(const spot of approaches.trees)stands[spot.kind][Number(spot.shade)].push(spot);
  shrub02HeroSpots.push(...approaches.shrubs);

  // 6. SPAWN ALL PHOTOGRAMMETRY 3D GLBs (R47 100x PHOTOREALISTIC MEDITERRANEAN CANOPIES!)
  //    Calibrated to real CC0 Poly Haven 1024px photo-leaf diffuse + 512px normal maps
  //    (deep warm olive silver-green, lush Oriental plane green, deep cypress & stone-pine emerald,
  //     lifted weathered gnarled bark — ZERO chalky white-mint blowouts, ZERO black cylinders!)
  // =========================================================================
  // =========================================================================
  // P0-8: Authentic Sun-Baked Dusty Summer 406 BCE Mediterranean Palette!
  // ZERO neon chartreuse, ZERO spring apple-green, ZERO kelly-green bowling pins!
  // =========================================================================
  // P0-1 FIX (T20): Unified Velvety Silvery-Olive Mediterranean Palette (lifted cool sky-lit shadowFill -> ZERO black crush in T01/T05/T12!)
  spawnPhotogramSpecies(root, {
    url: '/external_assets/pbr/models/trees/olive_tree_a.glb',
    name: 'attica-olives-searsia',
    spots: olivesA,
    noShadowSpots: olivesANoShadow,
    foliageTint: 0xc2ccb4,
    sunlitAlbedo: 0x72845e,
    shadowFill: 0x54684c,
    transTint: 0x9cae74,
    barkTint: 0xb6ac9c,
    roughness: 0.82,
    alphaTest: 0.38,
    trans: 0.44,
    crownLift: 0.22,
    ambientFill: 0.22,
    bounceAmt: 0.20,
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
    foliageTint: 0xc0cab2,
    sunlitAlbedo: 0x70825c,
    shadowFill: 0x52664a,
    transTint: 0x9aac72,
    barkTint: 0xb4aa9a,
    roughness: 0.82,
    alphaTest: 0.38,
    trans: 0.42,
    crownLift: 0.22,
    ambientFill: 0.22,
    bounceAmt: 0.20,
    refHeight: 6.4,
    swayAmp: 0.15,
    swaySeed: 2.3,
    castFoliageShadow: true,
  });

  // Oriental Plane Trees (crisp exfoliating Platanus bark + warm dusty mature Mediterranean olive-emerald -> ZERO kelly-green pop!)
  spawnPhotogramSpecies(root, {
    url: '/external_assets/pbr/models/trees/plane_tree_a.glb',
    name: 'attica-planes-a',
    spots: planesA,
    noShadowSpots: planesANoShadow,
    foliageTint: 0xaeb698,
    sunlitAlbedo: 0x5c6c46,
    shadowFill: 0x384832,
    transTint: 0x8a9c64,
    barkTint: 0xe6decb,
    roughness: 0.80,
    alphaTest: 0.36,
    trans: 0.46,
    crownLift: 0.20,
    ambientFill: 0.14,
    bounceAmt: 0.14,
    refHeight: 11.2,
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
    foliageTint: 0xa8b094,
    sunlitAlbedo: 0x566642,
    shadowFill: 0x34442e,
    transTint: 0x82945e,
    barkTint: 0xe2dac6,
    roughness: 0.80,
    alphaTest: 0.36,
    trans: 0.44,
    crownLift: 0.19,
    ambientFill: 0.13,
    bounceAmt: 0.14,
    refHeight: 10.2,
    swayAmp: 0.20,
    swaySeed: 4.9,
    castFoliageShadow: true,
    usePlatanusBark: true,
  });

  // Iconic Greek Umbrella Stone Pines (lifted luminous Mediterranean pine-sage -> ZERO near-black underside crush in T05/T10!)
  spawnPhotogramSpecies(root, {
    url: '/external_assets/pbr/models/trees/stone_pine.glb',
    name: 'attica-stone-pines',
    spots: stonePines,
    noShadowSpots: stonePinesNoShadow,
    foliageTint: 0xb2bc9a,
    sunlitAlbedo: 0x5c6e44,
    shadowFill: 0x364830,
    transTint: 0x82965c,
    barkTint: 0xd8ba9c,
    roughness: 0.84,
    alphaTest: 0.32,
    trans: 0.38,
    crownLift: 0.18,
    ambientFill: 0.16,
    bounceAmt: 0.16,
    refHeight: 12.6,
    swayAmp: 0.20,
    swaySeed: 6.1,
    castFoliageShadow: true,
  });

  // Tall Mediterranean Italian Cypresses (P1-1 FIX: alphaTest 0.42 + sculpted vertical plume crevices -> ZERO smooth green socks!)
  spawnPhotogramSpecies(root, {
    url: '/external_assets/pbr/models/trees/cypress.glb',
    name: 'attica-cypresses',
    spots: cypresses,
    noShadowSpots: cypressesNoShadow,
    foliageTint: 0xadbda0,
    sunlitAlbedo: 0x566c44,
    shadowFill: 0x344832,
    transTint: 0x748a58,
    barkTint: 0xb8aa94,
    roughness: 0.86,
    alphaTest: 0.42,
    trans: 0.32,
    crownLift: 0.16,
    ambientFill: 0.18,
    bounceAmt: 0.16,
    refHeight: 12.8,
    swayAmp: 0.22,
    swaySeed: 7.4,
    castFoliageShadow: true,
  });

  // P0-2, P1-6 & P2-3 FIX (T30): Global post-placement quality guard BEFORE instancing!
  // 1) Purge ANY non-Pandroseion tree from the Acropolis cliff-rim & SW parapet (`T03 (90-99%, 17-43%)`, `T11`, `T12`)!
  const filterAcropolisRim = (arr) => {
    for (let i = arr.length - 1; i >= 0; i--) {
      const t = arr[i];
      if (isAcropolisCliffOrSummit(t.x, t.z) && Math.hypot(t.x + 28, t.z + 28) > 12) arr.splice(i, 1);
    }
  };
  const allTreeArrays = [stonePines, planesA, planesB, olivesA, olivesB, cypresses, stonePinesNoShadow, planesANoShadow, planesBNoShadow, olivesANoShadow, olivesBNoShadow, cypressesNoShadow];
  const approachPaths=ANCIENT_ROADS.filter(r=>['demosion_sema','lyceum_road'].includes(r.id));
  const processionalRoad=ANCIENT_ROADS.find(r=>r.id==='panathenaic_way');
  for (const arr of allTreeArrays) {
    filterAcropolisRim(arr);
    // Hand-placed olives predate the road clearance test. Apply it after
    // seeding to keep both approaches clear without moving other trees.
    for(let i=arr.length-1;i>=0;i--){
      const {x,z}=arr[i];
      if(x>-465&&x<-296&&z>-561&&z<-396&&
        distToPolylineWithTangent(x,z,processionalRoad.pts).dist<processionalRoad.width/2+.8){
        arr.splice(i,1);
        continue;
      }
      if((x < -663 && z < -768) || x > 700){
        if(approachPaths.some(r=>distToPolylineWithTangent(x,z,r.pts).dist<r.width/2+1.6))arr.splice(i,1);
      }
    }
  }
  // 2) Global `>= 3.4m` trunk-to-trunk collision guard across ALL species (eliminates T03 cypress-in-pine-trunk `(6-10%, 75-99%)` & T02 overlap!)
  {
    const keptTrunks = [];
    for (const arr of allTreeArrays) {
      for (let i = arr.length - 1; i >= 0; i--) {
        const t = arr[i];
        let collide = false;
        for (let k = 0; k < keptTrunks.length; k++) {
          const dx = t.x - keptTrunks[k][0], dz = t.z - keptTrunks[k][1];
          if (dx * dx + dz * dz < 11.56) { collide = true; break; }
        }
        if (collide) arr.splice(i, 1);
        else keptTrunks.push([t.x, t.z]);
      }
    }
  }
  for (const arr of [cypresses, cypressesNoShadow]) {
    for (let i = arr.length - 1; i >= 0; i--) {
      const t = arr[i];
      if (Math.hypot(t.x - 64, t.z - 124) < 5.5 || Math.hypot(t.x - 70, t.z - 136) < 5.5 || Math.hypot(t.x - 64, t.z - 130) < 5.5) {
        arr.splice(i, 1);
      }
    }
  }
  clearStoaRoots(allTreeArrays);
  for(const spots of allTreeArrays)clearSacredWayPlants(spots);
  clearAreopagusRoofs(cypressesNoShadow,olivesBNoShadow,plantHeight);
  // 3) Clear stray dots in T04 open sand, T10 left lawn margin, T12 bare scree & T12 upper Theatre retaining wall foot (`x=65..130, z=60..88`)
  for (const arr of [flowerHeroSpots, cardFlowerSpots, cardMaquisSpots, cardLavenderSpots, shrub02HeroSpots, shrub03HeroSpots, lavender03HeroSpots]) {
    for (let i = arr.length - 1; i >= 0; i--) {
      const s = arr[i];
      if ((s.x > 65 && s.x < 130 && s.z > 60 && s.z < 88)
          || (s.x > 290 && s.x < 334 && s.z > 226 && s.z < 276)
          || (s.x > 120 && s.x < 235 && s.z > 32 && s.z < 118)) {
        arr.splice(i, 1);
      }
    }
  }
  for (const arr of [flowerHeroSpots, cardFlowerSpots, cardMaquisSpots, cardLavenderSpots]) {
    for (let i = arr.length - 1; i >= 0; i--) {
      const s = arr[i];
      if (s.x > 580 && s.x < 725 && s.z > 350 && s.z < 445) arr.splice(i, 1);
    }
  }

  // =========================================================================
  // 6b. LEAN AAA STREET-EDGE & THEATRE-RIM PHOTOGRAMMETRY LIMESTONE + MEDITERRANEAN FLORA
  //     - ZERO floating road leaves (`offset >= halfRoadW + 0.85m`, strict road carriageway filter!)
  //     - Rooted maquis and two-sided wild oats
  //     - ZERO brown mud slabs (`coast_land_rocks_03` purged!) & ZERO 20k-tri `boulder_01` bloat (`stone_01` 1.2k tris!)
  //     - Strict +2.5m padded exclusion around all 8 hero enterable buildings (ZERO wall clipping!)
  // =========================================================================
  const spawnPhotogramRockBatch = (url, name, rockSpots, { tint = 0xded4c0, roughness = 0.88, overrideMat = null } = {}) => {
    if (!rockSpots.length) return;
    const p = new Promise((resolve) => {
      _floraGltfLoader.load(
        url,
        (gltf) => {
          gltf.scene.updateMatrixWorld(true);
          let srcMesh = null;
          gltf.scene.traverse((o) => { if (!srcMesh && o.isMesh && o.geometry) srcMesh = o; });
          if (!srcMesh) { resolve(null); return; }
          const geo = srcMesh.geometry.clone();
          if (!srcMesh.matrixWorld.equals(new THREE.Matrix4())) geo.applyMatrix4(srcMesh.matrixWorld);
          if (!geo.attributes.normal) geo.computeVertexNormals();
          const rawMat = Array.isArray(srcMesh.material) ? srcMesh.material[0] : srcMesh.material;
          const mat = overrideMat || new THREE.MeshStandardNodeMaterial({
            color: tint,
            map: rawMat?.map || null,
            normalMap: rawMat?.normalMap || null,
            roughnessMap: rawMat?.roughnessMap || null,
            roughness,
            metalness: 0.0,
          });
          if (!overrideMat) mat.name = `${name}-mat`;
          const dummy = new THREE.Object3D();
          const col = new THREE.Color();
          const rockGroup = new THREE.Group();
          rockGroup.name = name;
          const tiles = partitionFloraTiles(rockSpots, { gridN: floraGeoTriCount(geo) * rockSpots.length >= 60000 ? 3 : 2 });
          for (let ti = 0; ti < tiles.length; ti++) {
            const { tag, items } = tiles[ti];
            const im = new THREE.InstancedMesh(geo, mat, items.length);
            im.name = `${name}:${tag}`;
            im.castShadow = false;
            im.userData.castShadow = false;
            im.receiveShadow = true;
            im.userData.streetDetailMaxDist = FLORA_UNDERGROWTH_MAX_DIST;
            for (let i = 0; i < items.length; i++) {
              const sp = items[i];
              dummy.position.set(sp.x, sp.y, sp.z);
              dummy.rotation.set(sp.tiltX || 0, sp.yaw || 0, sp.tiltZ || 0);
              dummy.scale.set(sp.sx, sp.sy, sp.sz ?? sp.sx);
              dummy.updateMatrix();
              im.setMatrixAt(i, dummy.matrix);
              col.setRGB(sp.cr ?? 1.0, sp.cg ?? 1.0, sp.cb ?? 1.0);
              im.setColorAt(i, col);
            }
            rockGroup.add(finalizeFloraTileMesh(im, 1.5));
          }
          root.add(rockGroup);
          resolve(rockGroup);
        },
        undefined,
        () => resolve(null),
      );
    });
    _floraModelPromises.push(p);
  };

  // Strict carriageway, doorway & West-side exterior stair clearance so ZERO rock or leaf EVER sits on cobblestones or blocks a door/stair!
  const heroTripodsDoors = [
    [226.76, 43.30], [230.85, 22.71], [234.07, 1.26], [216.25, 25.29],
    [218.55, 3.82], [236.39, -21.11], [222.13, -19.29], [223.80, 62.61],
    [218.2, 25.29], [220.5, 3.82], [224.1, -19.29], // West-side 2.5m exterior stair corridors
  ];
  const tripodsRoadPts = [[218, 62], [225, 55], [245, -85]];
  const isClearForStreetEdge = (x, z, minRoadPad = 0.78) => {
    // Keep ENTIRE West-side Tripods parallel staircase frontage & G02 sightline 100% free of plinth-clipping boulders & stray bushes!
    if (x > 210.0 && x < 226.0 && z > -26.0 && z < 35.0) return false;
    // Strictly outside Street of the Tripods cobblestone carriageway (halfW = 2.75m)!
    if (distToPolylineWithTangent(x, z, tripodsRoadPts).dist < 2.75 + minRoadPad) return false;
    // Strictly outside East Peripatos stair & Peripatos walkway paving!
    if (distToPolylineWithTangent(x, z, [[202, 72], [217, 63]]).dist < 2.35) return false;
    // Strictly clear of Lysikrates Choregic Shrine crepidoma (220, 53.5)
    if (Math.hypot(x - 220.0, z - 53.5) < 2.35) return false;
    // Strictly clear of all 8 hero enterable doorways, West stair landings & padded house interiors (+2.5m)!
    for (let i = 0; i < heroTripodsDoors.length; i++) {
      if (Math.hypot(x - heroTripodsDoors[i][0], z - heroTripodsDoors[i][1]) < 3.4) return false;
    }
    if (isInsideBuildingCore(x, z, 0.5)) return false;
    return true;
  };

  const streetStone01Spots = [];
  const streetBoulder01Spots = [];
  const streetCoastRocksSpots = [];
  const streetSandRocksSpots = [];
  const streetGrass02Spots = [];
  const streetShrub01Spots = [];

  const pushEdgeSpot = (arr, x, z, sx, sy, sz, yOff = -0.04, tiltAmp = 0.07, explicitY = null) => {
    const surface = arr === streetGrass02Spots || arr === streetShrub01Spots ? plantHeight : heightAt;
    const y = (explicitY !== null ? explicitY : surface(x, z)) + yOff;
    const v = rng.range(0.90, 1.08);
    arr.push({
      x, y, z,
      yaw: rng.range(0, TAU),
      tiltX: rng.range(-tiltAmp, tiltAmp),
      tiltZ: rng.range(-tiltAmp, tiltAmp),
      sx, sy, sz,
      cr: v * rng.range(0.95, 1.04),
      cg: v * rng.range(0.96, 1.04),
      cb: v * rng.range(0.92, 1.02),
    });
  };

  // 1) Curated foreground left-shoulder dressing for `01_tripods_street_eye` / `crop_02` (x=211..218.5, z=52..62):
  //    Pale Attic limestone rocks (`boulder_01`, `coast_rocks_01`, `sand_rocks_small_01`) deeply embedded in verge soil
  //    with sunlit Mediterranean wild oats hugging every buried rock base!
  const heroTripodsClusters = [
    // Round 39 [01]: Clean pale Attic limestone scanned rocks (`stone_01.glb` + `sand_rocks_small_01.glb`),
    // uniform scale & half the size (replaces dark hairy `boulder_01` haystack!), half-embedded in the left verge!
    { x: 214.2, z: 57.7, kind: 'stone', sc: 0.52 },
    { x: 215.2, z: 58.9, kind: 'stone', sc: 0.44 },
    { x: 213.7, z: 59.3, kind: 'sand',  sc: 0.56 },
    { x: 214.7, z: 58.3, kind: 'sand',  sc: 0.46 },
    { x: 213.1, z: 56.6, kind: 'stone', sc: 0.48 },
    // Grounded 3D scanned golden-olive Attic grass tufts tightly hugging the pale limestone rock skirts!
    { x: 213.7, z: 57.7, kind: 'grass', sc: 0.56 },
    { x: 214.1, z: 58.1, kind: 'grass', sc: 0.52 },
    { x: 214.7, z: 57.9, kind: 'grass', sc: 0.54 },
    { x: 214.0, z: 57.1, kind: 'grass', sc: 0.48 },
    { x: 215.0, z: 59.2, kind: 'grass', sc: 0.52 },
    { x: 215.6, z: 58.8, kind: 'grass', sc: 0.46 },
    { x: 213.4, z: 59.2, kind: 'grass', sc: 0.50 },
    { x: 214.4, z: 59.6, kind: 'grass', sc: 0.46 },
  ];
  for (const hc of heroTripodsClusters) {
    if (!isClearForStreetEdge(hc.x, hc.z, 0.72)) continue;
    if (hc.kind === 'boulder') pushEdgeSpot(streetBoulder01Spots, hc.x, hc.z, hc.sc, hc.sc, hc.sc, -0.14, 0.05);
    else if (hc.kind === 'coast') pushEdgeSpot(streetCoastRocksSpots, hc.x, hc.z, hc.sc, hc.sc, hc.sc, -0.05, 0.05);
    else if (hc.kind === 'sand') pushEdgeSpot(streetSandRocksSpots, hc.x, hc.z, hc.sc, hc.sc, hc.sc, -0.06, 0.05);
    else if (hc.kind === 'stone') pushEdgeSpot(streetStone01Spots, hc.x, hc.z, hc.sc, hc.sc, hc.sc, -0.10, 0.06);
    else if (hc.kind === 'shrub') pushEdgeSpot(streetShrub01Spots, hc.x, hc.z, hc.sc, hc.sc * 0.92, hc.sc, -0.04, 0.04);
    else if (hc.kind === 'grass') pushEdgeSpot(streetGrass02Spots, hc.x, hc.z, hc.sc, hc.sc * 0.85, hc.sc, -0.02, 0.04);
  }

  // 2) Lean organic shoulders along Street of the Tripods (`z=48..-28`) & East Peripatos (`[176,76] -> [206,69]`):
  const dressLeanShoulder = (pts, halfW, stepM) => {
    for (let s = 0; s < pts.length - 1; s++) {
      const [x0, z0] = pts[s], [x1, z1] = pts[s + 1];
      const dx = x1 - x0, dz = z1 - z0;
      const len = Math.hypot(dx, dz) || 1;
      const ux = dx / len, uz = dz / len;
      const rx = -uz, rz = ux;
      const n = Math.max(2, Math.floor(len / stepM));
      for (let k = 0; k <= n; k++) {
        const t = k / n;
        const cx = x0 + dx * t, cz = z0 + dz * t;
        for (const side of [-1, 1]) {
          const lat = halfW + rng.range(0.95, 2.05);
          const wx = cx + rx * (side * lat);
          const wz = cz + rz * (side * lat);
          if (!isClearForStreetEdge(wx, wz, 0.85)) continue;
          if (rng.chance(0.70)) {
            const gs = rng.range(0.75, 1.10);
            pushEdgeSpot(streetGrass02Spots, wx, wz, gs, gs * 0.85, gs, -0.02, 0.05);
          }
          if (rng.chance(0.42)) {
            const rs = rng.range(0.45, 0.78);
            pushEdgeSpot(streetStone01Spots, wx + rx * (side * 0.35), wz + rz * (side * 0.35), rs * 1.15, rs * 0.70, rs, -0.08, 0.10);
          }
          if (rng.chance(0.28)) {
            const bx = cx + rx * (side * (lat + 0.95));
            const bz = cz + rz * (side * (lat + 0.95));
            if (isClearForStreetEdge(bx, bz, 1.35)) {
              const bs = rng.range(0.68, 0.98);
              pushEdgeSpot(streetShrub01Spots, bx, bz, bs, bs * 0.90, bs, -0.04, 0.04);
            }
          }
        }
      }
    }
  };
  dressLeanShoulder([[224, 52], [233, 22], [240, -18]], 2.85, 5.5);
  dressLeanShoulder([[176, 76], [200, 72]], 2.65, 5.0);

  // 3) Carved Theatre of Dionysus Upper Horseshoe Rim (V6 & 08_theatre_eye_level!):
  //    Lean pale Attic limestone rocks (`stone_01`) + sunlit Mediterranean grass & shrubs (ZERO charcoal-black blobs!)
  {
    const thSpec = MONUMENTS_406BCE.theatre_dionysus;
    const thRot = bearingToRotY(thSpec.bearingDeg || 168);
    const thCos = Math.cos(thRot), thSin = Math.sin(thRot);
    for (let i = 0; i < 22; i++) {
      const a = Math.PI * 0.04 + (i / 21) * Math.PI * 0.92;
      const rad = 30.9 + rng.range(0.3, 2.6);
      const lx = Math.cos(a) * rad;
      const lz = 4.0 - Math.sin(a) * rad;
      const rx = thSpec.enu[0] + lx * thCos + lz * thSin;
      const rz = thSpec.enu[1] - lx * thSin + lz * thCos;
      if (i % 2 === 0) {
        const rs = rng.range(0.55, 0.95);
        pushEdgeSpot(streetStone01Spots, rx, rz, rs * 1.2, rs * 0.72, rs, -0.10, 0.10);
      }
      if (i === 4 || i === 10 || i === 16) {
        pushEdgeSpot(streetSandRocksSpots, rx, rz, 0.85, 0.62, 0.85, -0.10, 0.08);
      }
      const gs = rng.range(0.85, 1.32);
      pushEdgeSpot(streetGrass02Spots, rx + rng.range(-0.6, 0.6), rz + rng.range(-0.6, 0.6), gs, gs * 0.88, gs, -0.02, 0.05);
      if (i % 3 === 1) {
        const bRad = rad + 1.4;
        const blx = Math.cos(a) * bRad;
        const blz = 4.0 - Math.sin(a) * bRad;
        const bx = thSpec.enu[0] + blx * thCos + blz * thSin;
        const bz = thSpec.enu[1] - blx * thSin + blz * thCos;
        const bs = rng.range(0.75, 1.12);
        pushEdgeSpot(streetShrub01Spots, bx, bz, bs, bs * 0.90, bs, -0.04, 0.04);
      }
    }
  }

  // 4) Grounded Theatre Koilon Flank Mound Limestone Outcrops, Dry Attic Scrub & Grass Drifts (V6 07 — ZERO net new tris!)
  //    Uses the exact rotated koilon front-edge boundary (`seatFrontZ = 4.0 - 0.185*|lx|`) so dry grass/maquis drifts &
  //    warm photogrammetry limestone boulders climb naturally UP BOTH the East & West conical earth embankments above the pale ashlar analemma!
  {
    const thSpec = MONUMENTS_406BCE.theatre_dionysus;
    const thRot = bearingToRotY(thSpec.bearingDeg || 168);
    const thCos = Math.cos(thRot), thSin = Math.sin(thRot);
    const localToWorldTh = (lx, lz) => [
      thSpec.enu[0] + lx * thCos + lz * thSin,
      thSpec.enu[1] - lx * thSin + lz * thCos,
    ];
    const isInsideKoilonSeatsOrSkene = (wx, wz) => {
      const dx = wx - thSpec.enu[0], dz = wz - thSpec.enu[1];
      const lx = dx * thCos - dz * thSin;
      const lz = dx * thSin + dz * thCos;
      const rBowl = Math.hypot(lx, lz - 4.0);
      // Exact koilon seating wedge front edge (aStart=0.06*PI -> sin≈0.187); leaves the exposed south-facing earth cones open!
      const seatFrontZ = 4.0 - 0.185 * Math.abs(lx);
      if (lz < seatFrontZ + 0.8 && rBowl < 31.2) return true;
      if (Math.abs(lx) < 14.5 && lz > 6.0 && lz < 25.0) return true;
      return false;
    };
    // P1-5 FIX (T14): Keep boulders grounded cleanly at the lower theatre flank base (removed 4 awkward mid-slope chunks sticking out of T11's steep west embankment!)
    const flankLocalBoulders = [
      [22.5, 2.8, 1.18], [26.8, 4.4, 1.32], [29.5, 1.8, 1.12], [20.5, 6.2, 1.15],
      [31.5, 6.8, 1.25], [25.0, 9.2, 1.10], [33.5, 11.2, 1.20],
      [-25.5, 9.8, 1.12], [-33.0, 11.6, 1.18],
    ];
    for (const [lx, lz, bsc] of flankLocalBoulders) {
      const [bx, bz] = localToWorldTh(lx, lz);
      if (isInsideKoilonSeatsOrSkene(bx, bz)) continue;
      pushEdgeSpot(streetBoulder01Spots, bx, bz, bsc * 1.12, bsc * 0.84, bsc, -0.24, 0.16);
    }
    // Organic Gaussian-clustered drifts of desaturated dry Attic summer straw & sage-olive scrub climbing UP both
    // conical flank faces (especially the bare East flank!) AND hugging the pale ashlar analemma wall bases — ZERO extra tris!
    const flankLocalDrifts = [
      // Upper & mid East conical mound face (x755..900, y380..460 in 07!)
      { lx: 22.0, lz: 2.2, rx: 4.8, rz: 2.4, n: 28 },
      { lx: 27.5, lz: 4.2, rx: 5.2, rz: 2.8, n: 30 },
      { lx: 31.2, lz: 0.6, rx: 3.8, rz: 3.2, n: 22 },
      { lx: 23.5, lz: 11.4, rx: 6.2, rz: 2.2, n: 20 }, // East analemma wall base drift
      // Upper & mid West conical mound face
      { lx: -22.5, lz: 2.4, rx: 4.8, rz: 2.4, n: 24 },
      { lx: -27.8, lz: 4.4, rx: 5.2, rz: 2.8, n: 24 },
      { lx: -31.2, lz: 0.8, rx: 3.8, rz: 3.2, n: 18 },
      { lx: -24.0, lz: 11.4, rx: 6.2, rz: 2.2, n: 18 }, // West analemma wall base drift
    ];
    for (const dr of flankLocalDrifts) {
      for (let i = 0; i < dr.n; i++) {
        const lx = dr.lx + (rng.random() + rng.random() - 1.0) * dr.rx;
        const lz = dr.lz + (rng.random() + rng.random() - 1.0) * dr.rz;
        const [fx, fz] = localToWorldTh(lx, lz);
        if (isInsideKoilonSeatsOrSkene(fx, fz)) continue;
        if (isInsideBuildingCore(fx, fz, 0.8)) continue;
        const sl = slopeAt(fx, fz);
        const fy = heightAt(fx, fz) - 0.12 - sl * 0.42;
        const sG = rng.range(1.30, 2.25);
        const vG = rng.range(0.80, 1.04);
        // Desaturated dry Attic summer golden-straw & dusty ochre-olive
        cardGrassSpots.push({
          x: fx, y: fy, z: fz,
          yaw: rng.range(0, TAU),
          tiltX: rng.range(-0.14, 0.14),
          tiltZ: rng.range(-0.14, 0.14),
          sx: sG, sy: sG * rng.range(0.80, 1.08),
          cr: 0.85 * vG, cg: 0.78 * vG, cb: 0.56 * vG,
        });
        if (i % 2 === 0) {
          const sM = rng.range(1.15, 1.95);
          const dustySage = i % 4 === 0;
          cardMaquisSpots.push({
            x: fx + rng.range(-0.7, 0.7), y: fy - 0.05, z: fz + rng.range(-0.7, 0.7),
            yaw: rng.range(0, TAU),
            tiltX: rng.range(-0.12, 0.12),
            tiltZ: rng.range(-0.12, 0.12),
            sx: sM, sy: sM * rng.range(0.76, 1.04),
            cr: (dustySage ? 0.60 : 0.72) * vG,
            cg: (dustySage ? 0.63 : 0.68) * vG,
            cb: (dustySage ? 0.46 : 0.49) * vG,
          });
        }
      }
    }
    // 4a-bis) Round 51/52 Subtle Low Olive-Gold Dry Mediterranean Clumps & Grounded Mossy Stones (G03 Melite, G04 Koile, G06 South Slope!)
    //         Reuses existing `cardGrassSpots` (6-tri cards) + `streetStone01Spots` (1.2k-tri `stone_01.glb`, 0 extra draw calls!)
    //         Tucked strictly at outer natural earth/stone terrace bases (`road.clearance` in [2.35m, 4.8m]) — ZERO paving pokes, ZERO stiff bright green!
    const terraceContactZones = [
      { x0: -578, x1: -522, z0: -132, z1: -82, count: 24 }, // G03 Melite steep hillside terraces
      { x0: -602, x1: -542, z0:   58, z1: 108, count: 24 }, // G04 Koile / Pnyx slope terraces & risers
      { x0:  116, x1:  162, z0:  178, z1: 224, count: 22 }, // G06 South Slope / Peripatos hillside terraces
    ];
    for (const tz of terraceContactZones) {
      let placed = 0;
      let tries = 0;
      while (placed < tz.count && tries < tz.count * 9) {
        tries++;
        const tx = rng.range(tz.x0, tz.x1);
        const tzp = rng.range(tz.z0, tz.z1);
        if (isWater(tx, tzp) || isInsideBuildingCore(tx, tzp, 2.0) || isInsideDionysusPavedCourt(tx, tzp)) continue;
        const rd = queryNearestRoad(tx, tzp);
        // Strictly off road cobbles, curbstones & stair aprons — tucked cleanly against outer hillside stone/terrace bases!
        if (rd.clearance < 2.35 || rd.clearance > 4.8) continue;
        const sl = slopeAt(tx, tzp);
        if (sl > 0.32) continue;
        const vG = rng.range(0.76, 0.96);
        const sW = rng.range(0.46, 0.76);
        const sH = rng.range(0.32, 0.50); // Low, soft late-summer clumps (never tall stiff vertical blades!)
        const warmStraw = placed % 2 === 0;
        cardGrassSpots.push({
          x: tx,
          y: heightAt(tx, tzp) - 0.08 - sl * 0.45,
          z: tzp,
          yaw: rng.range(0, TAU),
          tiltX: rng.range(-0.10, 0.10),
          tiltZ: rng.range(-0.10, 0.10),
          sx: sW,
          sy: sH,
          cr: (warmStraw ? 0.84 : 0.74) * vG,
          cg: (warmStraw ? 0.70 : 0.66) * vG,
          cb: (warmStraw ? 0.40 : 0.42) * vG,
        });
        // Pair ~40% of terrace-edge clumps with a grounded low mossy Attic limestone edge stone!
        if (placed % 5 < 2) {
          const rs = rng.range(0.24, 0.44);
          const ox = tx + rng.range(-0.42, 0.42);
          const oz = tzp + rng.range(-0.42, 0.42);
          if (queryNearestRoad(ox, oz).clearance >= 2.25 && !isInsideBuildingCore(ox, oz, 1.8)) {
            const vStone = rng.range(0.84, 1.00);
            streetStone01Spots.push({
              x: ox,
              y: heightAt(ox, oz) - 0.10 - sl * 0.28,
              z: oz,
              yaw: rng.range(0, TAU),
              tiltX: rng.range(-0.08, 0.08),
              tiltZ: rng.range(-0.08, 0.08),
              sx: rs * rng.range(1.05, 1.35),
              sy: rs * rng.range(0.48, 0.68),
              sz: rs * rng.range(0.95, 1.25),
              cr: vStone * 0.86,
              cg: vStone * 0.90,
              cb: vStone * 0.75,
            });
          }
        }
        placed++;
      }
    }

    // 4a-ter) Rich Mediterranean Hillside, Verge, Kerameikos & Parkland Ground Vegetation Pass:
    //         Reuses ultra-fast instanced `cardGrassSpots`, `cardMaquisSpots`, `cardFlowerSpots`, `lavender03HeroSpots`
    //         & `streetStone01Spots` (0 extra draw calls, 0 extra shaders, strictly clear of cobbles, stairs, water & interiors!)
    const lushGroundZones = [
      // Acropolis South Slope & Peripatos hillside (`S09` camera [-102,90] -> [-118,84], `Shot 10`, `Shot 19`!)
      { x0: -155, x1: 60,   z0: 66,    z1: 180,  grass: 520, maquis: 110, flower: 150, minClear: 0.9, maxClear: 50, maxSlope: 0.64, bldgPad: 1.6 },
      // Melite, Koile & Pnyx steep residential roadside verges & house bases (`S07` [-534,-120]->[-565,-92], `Shot 06`!)
      { x0: -595, x1: -505, z0: -145,  z1: -68,  grass: 240, maquis: 42,  flower: 58,  minClear: 0.65, maxClear: 6.5, maxSlope: 0.44, bldgPad: 0.75 },
      // Kydathenaion & Street of the Tripods earthen embankments & wall bases (`S05` [154,-220]->[122,-242], `S06`!)
      { x0: 100,  x1: 240,  z0: -265,  z1: 85,   grass: 260, maquis: 48,  flower: 65,  minClear: 0.70, maxClear: 7.5, maxSlope: 0.44, bldgPad: 0.80 },
      // Outer Kerameikos cemetery, Demosion Sema & Themistoclean Wall plain (`S08` V9, `Shot 09` [-738,-818]!)
      { x0: -880, x1: -620, z0: -960,  z1: -735, grass: 620, maquis: 135, flower: 165, minClear: 1.0,  maxClear: 65, maxSlope: 0.42, bldgPad: 1.4 },
      // Ilissos Valley parkland & Olympieion meadow (`S11` perimeter, `Shot 12`, `Shot 21`!)
      { x0: 210,  x1: 660,  z0: 140,   z1: 420,  grass: 340, maquis: 64,  flower: 85,  minClear: 1.8,  maxClear: 80, maxSlope: 0.38, bldgPad: 1.6 },
    ];
    for (const lz of lushGroundZones) {
      // 1) Multi-tone lush green & golden Mediterranean wild grass clumps
      let placedG = 0, triesG = 0;
      while (placedG < lz.grass && triesG < lz.grass * 8) {
        triesG++;
        const gx = rng.range(lz.x0, lz.x1);
        const gz = rng.range(lz.z0, lz.z1);
        if (isWater(gx, gz) || isInsideBuildingCore(gx, gz, lz.bldgPad) || isInsideMonumentFootprint(gx, gz, 2.0) || isInsideDionysusPavedCourt(gx, gz)) continue;
        // Keep Ilissos Rotunda 25.5m paved cobble plaza completely clear
        if (Math.hypot(gx - 285, gz - 210) < 25.8) continue;
        const rd = queryNearestRoad(gx, gz);
        if (rd.clearance < lz.minClear || rd.clearance > lz.maxClear) continue;
        const sl = slopeAt(gx, gz);
        if (sl > lz.maxSlope) continue;
        const vG = rng.range(0.76, 1.06);
        const sW = rng.range(0.58, 1.15);
        const sH = rng.range(0.40, 0.80);
        const tonePick = placedG % 3; // 0 = lush olive-green, 1 = deep Mediterranean sage-green, 2 = warm sunlit golden grass
        const cr = (tonePick === 0 ? 0.50 : tonePick === 1 ? 0.40 : 0.82) * vG;
        const cg = (tonePick === 0 ? 0.78 : tonePick === 1 ? 0.66 : 0.72) * vG;
        const cb = (tonePick === 0 ? 0.28 : tonePick === 1 ? 0.26 : 0.32) * vG;
        cardGrassSpots.push({
          x: gx, y: heightAt(gx, gz) - 0.06 - sl * 0.38, z: gz,
          yaw: rng.range(0, TAU), tiltX: rng.range(-0.14, 0.14), tiltZ: rng.range(-0.14, 0.14),
          sx: sW, sy: sH, cr, cg, cb,
        });
        placedG++;
      }
      // 2) Wild rosemary, myrtle & lavender maquis shrubs
      let placedM = 0, triesM = 0;
      while (placedM < lz.maquis && triesM < lz.maquis * 9) {
        triesM++;
        const mx = rng.range(lz.x0, lz.x1);
        const mz = rng.range(lz.z0, lz.z1);
        if (isWater(mx, mz) || isInsideBuildingCore(mx, mz, lz.bldgPad + 0.3) || isInsideMonumentFootprint(mx, mz, 2.4) || isInsideDionysusPavedCourt(mx, mz)) continue;
        if (Math.hypot(mx - 285, mz - 210) < 26.5) continue;
        const rd = queryNearestRoad(mx, mz);
        if (rd.clearance < lz.minClear + 0.35 || rd.clearance > lz.maxClear) continue;
        const sl = slopeAt(mx, mz);
        if (sl > lz.maxSlope) continue;
        if (placedM % 3 === 0) {
          addLavenderBush(mx, mz, 0.78, 1.32, lz.maxSlope);
        } else {
          addGroundBotanical(cardMaquisSpots, mx, mz, 0.74, 1.28, -0.08, {
            maxSlope: lz.maxSlope, pad: 0.4,
            tint: placedM % 2 === 0 ? [0.60, 0.90, 0.46] : [0.50, 0.80, 0.42],
          });
        }
        placedM++;
      }
      // 3) Mediterranean wildflowers (crimson poppies, golden broom & violet wild thyme!)
      let placedF = 0, triesF = 0;
      while (placedF < lz.flower && triesF < lz.flower * 8) {
        triesF++;
        const fx = rng.range(lz.x0, lz.x1);
        const fz = rng.range(lz.z0, lz.z1);
        if (isWater(fx, fz) || isInsideBuildingCore(fx, fz, lz.bldgPad + 0.1) || isInsideMonumentFootprint(fx, fz, 2.2) || isInsideDionysusPavedCourt(fx, fz)) continue;
        if (Math.hypot(fx - 285, fz - 210) < 26.0) continue;
        const rd = queryNearestRoad(fx, fz);
        if (rd.clearance < lz.minClear + 0.15 || rd.clearance > lz.maxClear) continue;
        const sl = slopeAt(fx, fz);
        if (sl > lz.maxSlope) continue;
        const fType = placedF % 3;
        const tint = fType === 0 ? [1.26, 0.32, 0.34] // crimson Mediterranean poppy / oleander
          : fType === 1 ? [1.20, 0.96, 0.26]          // sunlit golden broom / wild chamomile
          : [0.84, 0.46, 1.20];                       // violet wild thyme / lavender blossom
        addGroundBotanical(cardFlowerSpots, fx, fz, 0.68, 1.18, 0.08, {
          maxSlope: lz.maxSlope, pad: 0.3, tint,
        });
        placedF++;
      }
    }

    // 4b) Acropolis South Cliff Ledge Colonies (`07` South Slope & `08` Theatre Eye-Level — R22):
    //     ~50 ultra-lean crossed botanical cards grouped into 10 organic colonies (3–6 cards each)
    //     strictly on true flat horizontal cliff shelves (`normal.y > 0.60` via finite differences —
    //     ZERO cards on vertical rock faces!), scale 0.4–2.2×, dusty sage/olive-grey + dry-ochre base tufts.
    {
        const sampleCliffFlat = (x, z) => {
        const p0 = sampleAcropolisSouthCliffPoint(x, z);
        if (p0.w <= 0.55 || p0.y <= 117.5 || p0.y >= 149.2) return null;
        const px = sampleAcropolisSouthCliffPoint(x + 0.7, z);
        const pz = sampleAcropolisSouthCliffPoint(x, z + 0.7);
        const ux = px.x - p0.x, uy = px.y - p0.y, uz = px.z - p0.z;
        const vx = pz.x - p0.x, vy = pz.y - p0.y, vz = pz.z - p0.z;
        const nx = uy * vz - uz * vy;
        const ny = uz * vx - ux * vz;
        const nz = ux * vy - uy * vx;
        const len = Math.hypot(nx, ny, nz) || 1;
        const nyAbs = Math.abs(ny) / len;
        if (nyAbs <= 0.60) return null;
        return { gx: x, gz: z, x: p0.x, y: p0.y, z: p0.z, ny: nyAbs };
      };
      const flatPool = [];
      for (let gx = -18; gx <= 132; gx += 1.8) {
        for (let gz = 22; gz <= 76; gz += 1.5) {
          const fp = sampleCliffFlat(gx, gz);
          if (fp) flatPool.push(fp);
        }
      }
      // Pick up to 14 distinct ledge-colony seeds spaced >= 7.8m apart across the South Cliff
      // (ensures 7–8 natural shelf colonies appear right inside 08's upper cliff framing as well as 07!)
      const colonySeeds = [];
      for (let i = 0; i < flatPool.length && colonySeeds.length < 14; i++) {
        const idx = (i * 17 + 5) % flatPool.length;
        const c = flatPool[idx];
        if (c.ny < 0.63) continue;
        let farEnough = true;
        for (let s = 0; s < colonySeeds.length; s++) {
          const sd = colonySeeds[s];
          if (Math.hypot(c.x - sd.x, (c.y - sd.y) * 1.35, c.z - sd.z) < 7.8) {
            farEnough = false;
            break;
          }
        }
        if (farEnough) colonySeeds.push(c);
      }
      // Dusty sage/olive-grey tints (`0x6f7a52..0x8a8a68` scaled to neutralize the maquis atlas green cast!)
      const cliffSageTints = [
        [0.44, 0.45, 0.34], // Dusty sage-olive (0x6f7a52 neutralised)
        [0.49, 0.49, 0.38], // Silvery olive-grey (0x7d8360)
        [0.54, 0.52, 0.41], // Dry pale lichen-olive (0x8a8a68)
        [0.42, 0.42, 0.32], // Shadowed crevice thyme-grey
      ];
      let cliffCards = 0;
      for (let ci = 0; ci < colonySeeds.length && cliffCards < 78; ci++) {
        const seed = colonySeeds[ci];
        // Fine local ledge scan around seed to gather 5..6 true-flat (ny > 0.60) points along the exact same shelf line!
        const members = [seed];
        for (let dx = -3.8; dx <= 3.85 && members.length < 7; dx += 0.80) {
          for (let dz = -2.2; dz <= 2.25 && members.length < 7; dz += 0.68) {
            if (Math.abs(dx) < 0.42 && Math.abs(dz) < 0.42) continue;
            const cand = sampleCliffFlat(seed.gx + dx, seed.gz + dz);
            if (!cand) continue;
            if (Math.abs(cand.y - seed.y) > 1.35) continue;
            const hd = Math.hypot(cand.x - seed.x, cand.z - seed.z);
            if (hd < 0.58 || hd > 4.2) continue;
            if (members.some((m) => Math.hypot(m.x - cand.x, m.z - cand.z) < 0.58)) continue;
            members.push(cand);
          }
        }
        const targetN = Math.min(members.length, 5 + (ci % 2)); // 5..6 cards per colony -> ~72..78 total!
        for (let k = 0; k < targetN && cliffCards < 78; k++) {
          const pt = members[k];
          const vC = rng.range(0.84, 1.06);
          if (k === 0) {
            // Core anchor scrub tucked deep into ledge recess (1.55–2.20× scale)
            const sCore = rng.range(1.55, 2.20);
            const tCol = cliffSageTints[ci % cliffSageTints.length];
            cardMaquisSpots.push({
              x: pt.x, y: pt.y - 0.30, z: pt.z,
              yaw: rng.range(0, TAU),
              tiltX: rng.range(-0.08, 0.14),
              tiltZ: rng.range(-0.10, 0.10),
              sx: sCore, sy: sCore * rng.range(0.66, 0.88),
              cr: tCol[0] * vC, cg: tCol[1] * vC, cb: tCol[2] * vC,
            });
          } else if (k <= 2) {
            // Mid companion olive-grey scrub along the same ledge (0.75–1.35× scale)
            const sMid = rng.range(0.75, 1.35);
            const tCol = cliffSageTints[(ci + k) % cliffSageTints.length];
            cardMaquisSpots.push({
              x: pt.x, y: pt.y - 0.24, z: pt.z,
              yaw: rng.range(0, TAU),
              tiltX: rng.range(-0.08, 0.12),
              tiltZ: rng.range(-0.10, 0.10),
              sx: sMid, sy: sMid * rng.range(0.68, 0.90),
              cr: tCol[0] * vC, cg: tCol[1] * vC, cb: tCol[2] * vC,
            });
          } else {
            // Small dry-ochre Attic base tufts tucked into ledge cracks (0.40–0.85× scale)
            const sTuft = rng.range(0.42, 0.86);
            cardGrassSpots.push({
              x: pt.x, y: pt.y - 0.18, z: pt.z,
              yaw: rng.range(0, TAU),
              tiltX: rng.range(-0.08, 0.10),
              tiltZ: rng.range(-0.10, 0.10),
              sx: sTuft, sy: sTuft * rng.range(0.72, 0.96),
              cr: 0.66 * vC, cg: 0.58 * vC, cb: 0.38 * vC,
            });
          }
          cliffCards++;
        }
      }
    }
  }

  // Keep the original seed sequence for the rest of the city. Only accept
  // shoots at paired flagstone edges after checking the final location.
  {
    const seeds = [];
    for (let tries = 0; tries < 180 && seeds.length < 22; tries++) {
      const wx = rng.range(-114, -44);
      const wz = rng.range(-48, -12);
      if (Math.hypot(wx + 92, wz + 32) < 5.6) continue;
      if (Math.abs(wz + 32) < 3.4) continue;
      if (Math.hypot(wx + 114, wz + 42) < 6.5) continue;
      if (isInsideBuildingCore(wx, wz, 1.4)) continue;
      const gs = rng.range(0.42, 0.72);
      pushEdgeSpot(seeds, wx, wz, gs, gs * 0.74, gs, -0.02, 0.04);
    }
    streetGrass02Spots.push(...courtGrowth(seeds, heightAt, normalAt, (x,z)=>isInsideBuildingCore(x,z,1.4)));
  }

  // 6) Dramatic Kerameikos Plain Pale Limestone Bedrock Outcrops & Rocky Dry-Scrub Clusters (V9 12_dipylon_wall_v9!)
  {
    // 26 clustered pale Attic limestone bedrock outcrops & dry-scrub pockets hugging Themistoclean Wall foot & Kerameikos tomb plots!
    const kerLimestoneOutcrops = [
      // Existing necropolis & ditch outcrops
      [-762, -856, 1.45], [-758, -852, 0.96], [-784, -836, 1.55], [-788, -832, 1.02],
      [-742, -874, 1.38], [-736, -868, 0.92], [-796, -808, 1.48], [-768, -782, 1.32],
      [-706, -882, 1.42], [-668, -806, 1.35], [-634, -802, 1.48], [-604, -816, 1.40],
      [-724, -866, 1.18], [-776, -868, 1.36],
      // Round 42 [12]: Rocky limestone talus & dry-scrub anchors along outer Themistoclean Wall foot (Dipylon <-> Sacred Gate & flanks!)
      [-754, -764, 1.32], [-738, -770, 1.24], [-718, -778, 1.28], [-670, -786, 1.36],
      [-652, -792, 1.26], [-632, -798, 1.34], [-612, -804, 1.28], [-590, -810, 1.30],
      // Kerameikos tomb plot base rocks breaking up the smooth necropolis turf
      [-748, -824, 1.12], [-722, -836, 1.08], [-692, -832, 1.16], [-680, -856, 1.14],
    ];
    for (const [ox, oz, osc] of kerLimestoneOutcrops) {
      pushEdgeSpot(streetStone01Spots, ox, oz, osc * 1.45, osc * 0.68, osc * 1.25, -0.18, 0.12);
      // Cluster 3D woody Attic scrub tightly around wall-foot & tomb rocks (never giant flat cards overlapping T07 marble stelae!)
      for (let m = 0; m < 4; m++) {
        const ang = (m / 4) * TAU + rng.range(-0.4, 0.4);
        const rad = rng.range(1.2, 3.0);
        const sx = ox + Math.cos(ang) * rad;
        const sz = oz + Math.sin(ang) * rad;
        if (sx > -728 && sx < -694 && sz > -800 && sz < -770) continue;
        addAnyShrub(sx, sz, 0.72, 1.05, -0.08, 0.36);
      }
    }
    // Round 43 [07]: Break up the smooth dark-green east Acropolis hillside behind the Odeion (x=134..206, z=32..96)
    // with pale Attic limestone bedrock outcrops (castShadow=false) + lean 6-tri dry straw-ochre scrub & grass cards
    // (total < 14k tris -> keeps V6 GPU comfortably <= 140ms!)
    const eastSlopeOutcrops = [
      [142, 58, 1.38], [150, 52, 1.52], [158, 64, 1.32], [166, 48, 1.48], [174, 58, 1.42],
      [182, 66, 1.35], [148, 70, 1.24], [162, 74, 1.30], [178, 44, 1.46], [190, 56, 1.38],
      [154, 42, 1.36], [168, 38, 1.44], [186, 72, 1.28], [196, 64, 1.34],
    ];
    for (const [ox, oz, osc] of eastSlopeOutcrops) {
      pushEdgeSpot(streetStone01Spots, ox, oz, osc * 1.42, osc * 0.66, osc * 1.22, -0.22, 0.16);
      for (let m = 0; m < 4; m++) {
        const ang = (m / 4) * TAU + rng.range(-0.4, 0.4);
        const rad = rng.range(1.2, 3.8);
        const sx = ox + Math.cos(ang) * rad, sz = oz + Math.sin(ang) * rad;
        if (m % 2 === 0) {
          addGroundBotanical(cardGrassSpots, sx, sz, 1.25, 2.05, -0.05, {
            maxSlope: 0.62, pad: 0.4, tint: [0.96, 0.86, 0.56],
          });
        }
      }
    }

    // Dense 6-tri crossed botanical cards breaking up the wide Kerameikos plain from V9's high vantage (~2.4k tris total!)
    for (let i = 0; i < 320; i++) {
      const kx = rng.range(-832, -572);
      const kz = rng.range(-912, -752);
      if (Math.hypot(kx + 785, kz + 895) < 11.0) continue;
      if (isInsideBuildingCore(kx, kz, 1.4) || isInsideKerameikosFarmOrKilns(kx, kz, 0.8)) continue;
      if (queryNearestRoad(kx, kz).clearance < 1.0) continue;
      addGroundBotanical(cardGrassSpots, kx, kz, 1.20, 2.05, -0.04);
      if (i % 2 === 0) {
        addGroundBotanical(cardMaquisSpots, kx + rng.range(-1.8, 1.8), kz + rng.range(-1.8, 1.8), 1.15, 1.88, -0.08, {
          maxSlope: 0.42,
          pad: 0.8,
          tint: rng.chance(0.55) ? [0.58, 0.76, 0.46] : [0.80, 0.78, 0.48],
        });
      }
    }
    // R48 Shot 10 Open Sanctuary Botanical Grove limestone karst outcrops ([-92, 118] -> [-128, 92])
    const r48GroveRocks = [
      [-103, 112, 0.92], [-110, 107, 1.12], [-116, 113, 0.88], [-106, 98, 1.05],
      [-120, 102, 1.18], [-126, 95, 0.96], [-115, 89, 1.08], [-131, 98, 1.02],
      [-122, 110, 0.86], [-108, 116, 0.82],
    ];
    for (const [rx, rz, rsc] of r48GroveRocks) {
      if (queryNearestRoad(rx, rz).clearance < 1.8) continue;
      pushEdgeSpot(streetStone01Spots, rx, rz, rsc * 1.32, rsc * 0.62, rsc * 1.15, -0.18, 0.12);
    }
  }

  // Spawn real CC0 Poly Haven photogrammetry pale Attic limestone rocks (`stone_01.glb` + `sand_rocks_small_01.glb` — clean uniform limestone!)
  const atticLimestoneRockMat = marbleMaterial({ variant: 'poros', tint: 0xd6c9b0, roughness: 0.90 });
  if (streetBoulder01Spots.length > 0) {
    spawnPhotogramRockBatch('/external_assets/pbr/models/props/stone_01.glb', 'street-edge-limestone-boulder', streetBoulder01Spots, { overrideMat: atticLimestoneRockMat });
  }
  if (streetCoastRocksSpots.length > 0) {
    spawnPhotogramRockBatch('/external_assets/pbr/models/props/coast_rocks_01.glb', 'street-edge-coast-rocks-01', streetCoastRocksSpots, { overrideMat: atticLimestoneRockMat });
  }
  spawnPhotogramRockBatch('/external_assets/pbr/models/props/stone_01.glb', 'street-edge-stone-01', streetStone01Spots, { overrideMat: atticLimestoneRockMat });
  if (streetSandRocksSpots.length > 0) {
    spawnPhotogramRockBatch('/external_assets/pbr/models/props/sand_rocks_small_01.glb', 'street-edge-sand-rocks-01', streetSandRocksSpots, { overrideMat: atticLimestoneRockMat });
  }

  // Cull only after sampling so the seed sequence and distant plant
  // placements are unchanged. Do this before painting ground occlusion.
  for(const spots of [streetGrass02Spots,cardGrassSpots,cardMaquisSpots,
    cardLavenderSpots,cardFlowerSpots,streetShrub01Spots,shrub02HeroSpots,
    shrub03HeroSpots,lavender03HeroSpots,flowerHeroSpots]){
    clearSacredWayPlants(spots);
    for(let i=spots.length-1;i>=0;i--){
      const {x,z}=spots[i];
      if(insideKiln(x,z))spots.splice(i,1);
    }
  }
  clearSacredWayPlants(fern02HeroSpots);
  clearSacredWayPlants(hero3DGrassSpots);
  plantOats(root, 'street-edge-grass-02', streetGrass02Spots, false, 21.3);
  // Use the same rooted maquis on verges. shrub_01 contains an 8 m row of sample plants.
  spawnPhotogramSpecies(root, {
    url: '/external_assets/pbr/models/trees/med_maquis_bush.glb',
    name: 'attica-shrub-02-hero',
    spots: [...shrub02HeroSpots, ...shrub03HeroSpots, ...streetShrub01Spots],
    foliageTint: 0xdce4c6,
    sunlitAlbedo: 0x98aa76,
    shadowFill: 0x6e805a,
    transTint: 0xcfd998,
    barkTint: 0xb6a894,
    roughness: 0.86,
    alphaTest: 0.44,
    trans: 0.38,
    crownLift: 0.26,
    ambientFill: 0.38,
    bounceAmt: 0.32,
    refHeight: 0.95,
    swayAmp: 0.035,
    swaySeed: 9.1,
    castFoliageShadow: false,
    streetDetailMaxDist: FLORA_UNDERGROWTH_MAX_DIST,
  });

  spawnPhotogramSpecies(root, {
    url: '/external_assets/pbr/models/trees/fern_02.glb',
    name: 'attica-fern-02-hero',
    spots: fern02HeroSpots,
    foliageTint: 0xa2ae8a,
    sunlitAlbedo: 0x5c6e42,
    shadowFill: 0x3e4e2e,
    transTint: 0x8e9e64,
    roughness: 0.84,
    alphaTest: 0.40,
    trans: 0.42,
    crownLift: 0.26,
    ambientFill: 0.22,
    refHeight: 0.72,
    swayAmp: 0.045,
    swaySeed: 11.7,
    castFoliageShadow: false,
    forceFoliage: true,
    streetDetailMaxDist: FLORA_UNDERGROWTH_MAX_DIST,
  });
  spawnPhotogramSpecies(root, {
    url: '/external_assets/pbr/models/trees/flower_gazania.glb',
    name: 'attica-flower-gazania-hero',
    spots: flowerHeroSpots,
    foliageTint: 0xc8ccb0,
    sunlitAlbedo: 0xb8ba94,
    shadowFill: 0x6a764c,
    transTint: 0xd6d49e,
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
    streetDetailMaxDist: FLORA_UNDERGROWTH_MAX_DIST,
  });

  // P0-6 FIX: Real 3D Woody Blooming Mediterranean Lavender (`med_lavender_bush.glb`) & lush 3D sunlit Attic grass!
  spawnPhotogramSpecies(root, {
    url: '/external_assets/pbr/models/trees/med_lavender_bush.glb',
    name: 'attica-lavender-01-hero',
    spots: lavender03HeroSpots,
    foliageTint: 0xd6d2e4,
    sunlitAlbedo: 0x8e86b0,
    shadowFill: 0x5c6458,
    transTint: 0xc2bad8,
    barkTint: 0xa49884,
    roughness: 0.85,
    alphaTest: 0.48,
    trans: 0.32,
    crownLift: 0.22,
    ambientFill: 0.28,
    bounceAmt: 0.20,
    refHeight: 0.85,
    swayAmp: 0.035,
    swaySeed: 10.3,
    castFoliageShadow: false,
    streetDetailMaxDist: FLORA_UNDERGROWTH_MAX_DIST,
  });
  plantOats(root, 'attica-hero-3d-grass-dry-straw', hero3DGrassSpots, true, 14.2);

  // Filter any leftover 2D crossed-card spots strictly outside close hero flora zones so ZERO 2D sticks appear in T01–T05/T11!
  const farMaquisSpots = cardMaquisSpots.filter((s) => !isCloseHeroFlora(s.x, s.z));
  const farLavenderSpots = cardLavenderSpots.filter((s) => !isCloseHeroFlora(s.x, s.z));
  const farFlowerSpots = cardFlowerSpots.filter((s) => !isCloseHeroFlora(s.x, s.z));
  const farGrassSpots = cardGrassSpots.filter((s) => !isCloseHeroFlora(s.x, s.z));

  // Ultra-lean 6-tri Crossed-Card Mediterranean Maquis, Lavender/Rosemary, Wildflowers/Oleanders & Grass/Reeds (distant slopes ONLY!)
  spawnCrossedCardSpecies(root, {
    name: 'attica-maquis-cards',
    kind: 'maquis',
    spots: farMaquisSpots,
    w: 1.55,
    h: 1.05,
    nCards: 3,
    tint: 0xc2d0a8,
    sunlitAlbedo: 0x768c58,
    shadowFill: 0x48583c,
    crownLift: 0.22,
    ambientFill: 0.22,
    swayAmp: 0.045,
    swaySeed: 15.1,
  });
  spawnCrossedCardSpecies(root, {
    name: 'attica-lavender-cards',
    kind: 'lavender',
    spots: farLavenderSpots,
    w: 1.22,
    h: 0.92,
    nCards: 3,
    tint: 0xd8d6de,
    sunlitAlbedo: 0x7e7a94,
    shadowFill: 0x4e5848,
    transTint: 0xa49eb6,
    crownLift: 0.20,
    ambientFill: 0.22,
    swayAmp: 0.042,
    swaySeed: 15.7,
  });
  spawnCrossedCardSpecies(root, {
    name: 'attica-wildflower-cards',
    kind: 'flower',
    spots: farFlowerSpots,
    w: 0.95,
    h: 0.65,
    nCards: 3,
    tint: 0xf8f2e6,
    sunlitAlbedo: 0xd8ca84,
    shadowFill: 0x687248,
    crownLift: 0.20,
    ambientFill: 0.22,
    swayAmp: 0.04,
    swaySeed: 16.3,
  });
  spawnCrossedCardSpecies(root, {
    name: 'attica-grass-cards',
    kind: 'grass',
    spots: farGrassSpots,
    w: 1.25,
    h: 0.68,
    nCards: 3,
    tint: 0xe2e8be,
    sunlitAlbedo: 0xa4b068,
    shadowFill: 0x687246,
    crownLift: 0.20,
    ambientFill: 0.22,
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
    const nPatches = Math.max(3, Math.floor(segLen / 11.0));
    for (let k = 0; k < nPatches; k++) {
      if (rng.chance(0.45)) continue;
      const t = (k + 0.2 + rng.random() * 0.6) / nPatches;
      const wx = x0 + dx * t;
      const wz = z0 + dz * t;
      pushIvy(wx + outX * 1.52, topY, wz + outZ * 1.52, outX, outZ, rng.range(0.65, 1.35), rng.range(0.75, 1.75));
      if (rng.chance(0.20)) {
        pushIvy(wx - outX * 1.52, topY, wz - outZ * 1.52, -outX, -outZ, rng.range(0.55, 0.95), rng.range(0.55, 0.95));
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

  }
  if (MONUMENTS_406BCE.chalkotheke) {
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

  // Sanctuary of Dionysus Retaining Terrace Walls (strictly clear of DionysusReflectingCourt [66,160] pools!)
  const dionysusTerraceWalls = [
    [44, 132, 50, 150, -1, 0.3], // West Sanctuary of Dionysus retaining terrace (west of reflecting court!)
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

  // Kolonos Agoraios / Hephaisteion Eastern & Southern Terrace Retaining Walls (V3, V4 & Shot 17!)
  for (let k = 0; k < 9; k++) {
    const wz = -492 + k * 9.0 + rng.range(-1.6, 1.6);
    const wx = -426 + rng.range(-1.2, 1.2);
    const wy = heightAt(wx, wz) + rng.range(2.2, 3.6);
    pushIvy(wx, wy, wz, 1.0, 0.1, rng.range(0.84, 1.38), rng.range(0.78, 1.32));
  }
  // Areopagus lower terrace. The open Pnyx slope has no high ivy wall.
  const pnyxTerraceIvy = [
    [-295, -138, 0.2, -1.0], [-318, -142, -0.1, -1.0], [-340, -132, -0.5, -0.8],
  ];
  for (const [ix, iz, ox, oz] of pnyxTerraceIvy) {
    pushIvy(ix, heightAt(ix, iz) + rng.range(2.4, 3.8), iz, ox, oz, rng.range(0.95, 1.50), rng.range(0.85, 1.45));
  }

  const ivyAtlas = createIvyCurtainAtlas();
  const ivyMat = new THREE.MeshLambertNodeMaterial({
    color: 0xc4d4ae,
    map: ivyAtlas,
    alphaTest: 0.42,
    reflectivity: 0.0,
    side: THREE.DoubleSide,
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
    const backSun = pow(max(dot(viewDir, SKY_UNIFORMS.sunDir.negate()), float(0.0)), float(2.8));
    const softIvySun = vec3(0.96, 1.0, 0.68);
    const sageFill = mix(texRgb, color(0x3b5729), float(0.42)).mul(float(0.22));
    const sunlitIvy = mix(texRgb, color(0x58743c), float(0.40)).mul(softIvySun).mul(crownUp.mul(0.45).add(sunWrap.mul(0.55))).mul(float(0.08));
    const backGlow = min(texRgb.mul(color(0x98b458)).mul(softIvySun).mul(backSun.mul(0.16)), vec3(0.04, 0.06, 0.02));
    ivyMat.emissiveNode = sageFill.add(sunlitIvy).add(backGlow);
  }
  const ivyGeo = buildIvyCurtainGeometry();
  {
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    for (const { tag, items } of partitionFloraTiles(ivyCurtains, { gridN: 2 })) {
      const ivyIM = new THREE.InstancedMesh(ivyGeo, ivyMat, items.length);
      ivyIM.name = `attica-cascading-ivy:${tag}`;
      ivyIM.castShadow = false;
      ivyIM.userData.castShadow = false;
      ivyIM.receiveShadow = true;
      ivyIM.userData.streetDetailMaxDist = FLORA_UNDERGROWTH_MAX_DIST;
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        dummy.position.set(it.x, it.y, it.z);
        dummy.rotation.set(0, it.yaw, 0);
        dummy.scale.set(it.sx, it.sy, it.sx);
        dummy.updateMatrix();
        ivyIM.setMatrixAt(i, dummy.matrix);
        col.setRGB(it.cr, it.cg, it.cb);
        ivyIM.setColorAt(i, col);
      }
      root.add(finalizeFloraTileMesh(ivyIM, 1.5));
    }
  }

  // =========================================================================
  // 7b. CLIMBING ATTIC GRAPEVINES (Vitis vinifera) WITH HANGING GRAPE CLUSTERS
  //     Draping residential courtyard pergolas, Tripods/Melite/Kydathenaion
  //     retaining walls, Kerameikos farmstead walls & Agora terrace ledges!
  // =========================================================================
  {
    const makeGrapevineAtlas = () => {
      const S = 512;
      const cv = document.createElement('canvas');
      cv.width = S;
      cv.height = S;
      const ctx = cv.getContext('2d', { willReadFrequently: true });
      const vRng = new RNG('athens-vitis-vinifera-r46');
      ctx.lineCap = 'round';
      // Woody climbing vine stems + coiled tendrils
      const nodes = [];
      for (let s = 0; s < 5; s++) {
        let x = S * (0.14 + s * 0.18 + vRng.range(-0.04, 0.04));
        let y = 10;
        const drop = S * vRng.range(0.62, 0.90);
        const steps = 9;
        ctx.strokeStyle = '#5c4832';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let k = 1; k <= steps; k++) {
          x = clampVal(x + vRng.range(-22, 22), 28, S - 28);
          y = 10 + (k / steps) * drop;
          ctx.lineTo(x, y);
          nodes.push([x, y, k / steps]);
        }
        ctx.stroke();
      }
      // Deep amethyst Attic grape clusters hanging beneath vine nodes
      for (let i = 0; i < nodes.length; i += 4) {
        const [gx, gy, t] = nodes[i];
        if (t < 0.25 || t > 0.82) continue;
        const rows = [3, 4, 3, 2, 1];
        for (let r = 0; r < rows.length; r++) {
          const cnt = rows[r];
          for (let c = 0; c < cnt; c++) {
            const bx = gx + (c - (cnt - 1) * 0.5) * 6.5 + vRng.range(-1.5, 1.5);
            const by = gy + 8 + r * 6.0;
            ctx.fillStyle = vRng.chance(0.55) ? '#42284e' : '#5c386c';
            ctx.beginPath();
            ctx.arc(bx, by, 4.2, 0, TAU);
            ctx.fill();
            ctx.fillStyle = 'rgba(185, 165, 210, 0.45)';
            ctx.beginPath();
            ctx.arc(bx - 1.2, by - 1.2, 1.4, 0, TAU);
            ctx.fill();
          }
        }
      }
      // Broad 5-lobed sunlit golden-emerald Mediterranean grapevine leaves
      for (const [nx, ny, t] of nodes) {
        for (let k = 0; k < 2; k++) {
          const lx = clampVal(nx + vRng.range(-24, 24), 22, S - 22);
          const ly = clampVal(ny + vRng.range(-16, 16), 20, S - 24);
          const sz = vRng.range(16, 26) * (1.08 - t * 0.25);
          paintIvyLeaf(ctx, lx, ly, vRng.range(-0.9, 0.9), sz, k === 0 ? ['#446624', '#729438'] : ['#567a2c', '#8eb046'], vRng);
        }
      }
      // Dilate RGB into transparent pixels to avoid dark mipmap edges
      const img = ctx.getImageData(0, 0, S, S);
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 16) {
          d[i] = 88; d[i + 1] = 118; d[i + 2] = 48;
        }
      }
      ctx.putImageData(img, 0, 0);
      const tex = new THREE.CanvasTexture(cv);
      tex.name = 'athens-vitis-grapevine-atlas';
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      tex.needsUpdate = true;
      return tex;
    };

    // Strictly attach climbing grapevines ONLY to mathematically verified solid monument retaining walls
    // (ZERO guessed street/house coordinates — eliminates all mid-street floating vines in crop_02 & crop_03!)
    const vineSpots = [
      // Sanctuary of Dionysus South retaining terrace wall (verified retaining wall line z = 178)
      [148, 178.4, 0.0, 1.0, 1.18, 1.12, 2.8], [164, 178.4, 0.0, 1.0, 1.15, 1.08, 2.8],
      [182, 178.4, 0.0, 1.0, 1.20, 1.14, 2.8],
      // Aiakeion solid enclosure walls in the Classical Agora (verified monument wall faces)
      [MONUMENTS_406BCE.aiakeion.enu[0] - 6, MONUMENTS_406BCE.aiakeion.enu[1] + 6.3, 0.0, 1.0, 1.12, 1.04, 3.1],
      [MONUMENTS_406BCE.aiakeion.enu[0] + 6, MONUMENTS_406BCE.aiakeion.enu[1] + 6.3, 0.0, 1.0, 1.10, 1.02, 3.1],
    ];

    const vineAtlas = makeGrapevineAtlas();
    const vineMat = createPhotogramFoliageMaterial({ map: vineAtlas }, {
      name: 'athens-climbing-grapevines-mat',
      tint: 0xdce6be,
      sunlitAlbedo: 0x9eb84c,
      shadowFill: 0x385224,
      transTint: 0xe0f07c,
      roughness: 0.74,
      alphaTest: 0.40,
      trans: 0.52,
      crownLift: 0.24,
      ambientFill: 0.18,
      bounceAmt: 0.14,
      refHeight: 2.6,
      swayAmp: 0.04,
      swaySeed: 19.3,
      isTreeCanopy: false,
    });
    const buildVineCurtainGeo = () => {
      const pos = [], norm = [], uv = [], idx = [];
      let vCount = 0;
      const addDrape = (ox, oz, w, h, bend, rotY) => {
        const sX = Math.cos(rotY), sZ = -Math.sin(rotY);
        const fX = Math.sin(rotY), fZ = Math.cos(rotY);
        const ids = [];
        for (let j = 0; j < 3; j++) {
          const t = j / 2;
          const bo = bend * t * t * h;
          for (let i = 0; i < 2; i++) {
            const s = i === 0 ? -0.5 : 0.5;
            pos.push(ox + sX * w * s + fX * bo, -h + 0.08 + h * t, oz + sZ * w * s + fZ * bo);
            norm.push(fX, 0.22, fZ);
            uv.push(i === 0 ? 0.01 : 0.99, lerpVal(0.01, 0.99, t));
            ids.push(vCount++);
          }
        }
        for (let j = 0; j < 2; j++) {
          const a = ids[j * 2], b = a + 1, c = ids[j * 2 + 3], d = ids[j * 2 + 2];
          idx.push(a, b, c, a, c, d);
        }
      };
      addDrape(0.0, 0.12, 2.9, 2.65, 0.07, 0.0);
      addDrape(0.22, 0.22, 2.0, 1.95, 0.10, 0.12);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeBoundingSphere();
      return g;
    };
    const vineGeo = buildVineCurtainGeo();
    const vineIM = new THREE.InstancedMesh(vineGeo, vineMat, vineSpots.length);
    vineIM.name = 'attica-climbing-grapevines';
    vineIM.castShadow = false;
    vineIM.userData.castShadow = false;
    vineIM.receiveShadow = true;
    vineIM.userData.streetDetailMaxDist = FLORA_UNDERGROWTH_MAX_DIST;
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    for (let i = 0; i < vineSpots.length; i++) {
      const [vx, vz, ox, oz, sx, sy, yH] = vineSpots[i];
      const len = Math.hypot(ox, oz) || 1;
      dummy.position.set(vx, heightAt(vx, vz) + yH, vz);
      dummy.rotation.set(0, Math.atan2(ox / len, oz / len), 0);
      dummy.scale.set(sx, sy, sx);
      dummy.updateMatrix();
      vineIM.setMatrixAt(i, dummy.matrix);
      const vv = rng.range(0.90, 1.10);
      col.setRGB(vv, vv * 1.02, vv * 0.94);
      vineIM.setColorAt(i, col);
    }
    root.add(finalizeFloraTileMesh(vineIM, 1.5));
  }

  // =========================================================================
  // ROUND 34 [01/11/10 GROUND LIFE]: NATURAL IRREGULAR VERGE DRIFTS (15-35cm)
  // WITH OPEN BARE-EARTH GAPS + TINY 3-8cm ROAD-EDGE & PLINTH CRACK-WEEDS ONLY!
  //   - ZERO tufts on 01's cobbled carriageway (strict polyline distance guard!)
  //   - Lower per-card silhouette contrast + abundant dry/dead golden Attic blades
  //   - Strictly castShadow = false, ~3.8k tris total!
  // =========================================================================
  {
    const gRng = new RNG(4063401);

    const makeBotanicalCardTexture = (kind) => {
      const S = 256;
      const cv = document.createElement('canvas');
      cv.width = S; cv.height = S;
      const ctx = cv.getContext('2d');
      ctx.clearRect(0, 0, S, S);
      const tRng = new RNG(kind === 'grass' ? 3401 : kind === 'weeds' ? 3402 : 3403);

      if (kind === 'grass') {
        // Soft natural Mediterranean summer meadow tuft: 78% dry/dead golden-straw & pale dusty-wheat blades
        // mixed w/ 22% muted dusty sage-olive shoots — finer low-contrast blades that merge cleanly into drifts!
        for (let b = 0; b < 52; b++) {
          const x0 = S * (0.14 + tRng.next() * 0.72);
          const lean = (tRng.next() - 0.5) * S * 0.86;
          const h = S * (0.28 + tRng.next() * 0.64);
          const w = 1.6 + tRng.next() * 1.8;
          const roll = tRng.next();
          const gr = ctx.createLinearGradient(x0, S, x0 + lean, S - h);
          if (roll < 0.50) {
            // Sun-bleached dry golden-straw Attic oat-grass (low contrast against dusty verge soil)
            gr.addColorStop(0.0, '#8d7f59');
            gr.addColorStop(0.48, '#b5a372');
            gr.addColorStop(1.0, '#d2c290');
          } else if (roll < 0.78) {
            // Dead wheat-tan curled grass blades
            gr.addColorStop(0.0, '#847452');
            gr.addColorStop(0.55, '#a8956a');
            gr.addColorStop(1.0, '#c4b286');
          } else {
            // Muted dusty Mediterranean sage-olive (never harsh dark emerald!)
            gr.addColorStop(0.0, '#626c44');
            gr.addColorStop(0.52, '#7d8858');
            gr.addColorStop(1.0, '#9fa574');
          }
          ctx.strokeStyle = gr;
          ctx.lineWidth = w;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(x0, S);
          ctx.quadraticCurveTo(x0 + lean * 0.42, S - h * 0.64, x0 + lean, S - h);
          ctx.stroke();
          // Delicate dry golden wild-oat seed husks on a subset of taller dry blades
          if (roll < 0.50 && h > S * 0.72 && b % 2 === 0) {
            ctx.fillStyle = '#cfbe8c';
            for (let k = 0; k < 2; k++) {
              ctx.beginPath();
              ctx.ellipse(x0 + lean * (0.88 + k * 0.06), S - h * (0.88 + k * 0.05), 2.2, 4.4, lean * 0.005, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      } else if (kind === 'weeds') {
        // Low dusty-sage Attic wild thyme, dry mallow & kerb-crack rosettes (soft earth-blended palette!)
        for (let b = 0; b < 32; b++) {
          const x0 = S * (0.16 + tRng.next() * 0.68);
          const lean = (tRng.next() - 0.5) * S * 0.88;
          const h = S * (0.20 + tRng.next() * 0.48);
          ctx.strokeStyle = '#6c724b';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(x0, S);
          ctx.quadraticCurveTo(x0 + lean * 0.48, S - h * 0.58, x0 + lean, S - h);
          ctx.stroke();
          const cols = ['#6a7448', '#7b8356', '#8d8f62', '#9d976b'];
          ctx.fillStyle = cols[b % cols.length];
          for (let lf = 1; lf <= 4; lf++) {
            const ft = lf / 4;
            const lx = x0 + lean * ft;
            const ly = S - h * ft;
            for (const sgn of [-1, 1]) {
              ctx.beginPath();
              ctx.ellipse(lx + sgn * 6, ly, 7.6, 3.6, sgn * 0.42 + lean * 0.003, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      } else {
        // Restrained dry-meadow Attic chamomile & wild thyme sprigs on slender dry stems
        for (let b = 0; b < 24; b++) {
          const x0 = S * (0.20 + tRng.next() * 0.60);
          const lean = (tRng.next() - 0.5) * S * 0.82;
          const h = S * (0.34 + tRng.next() * 0.50);
          ctx.strokeStyle = b % 2 === 0 ? '#8c885a' : '#6f784c';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(x0, S);
          ctx.quadraticCurveTo(x0 + lean * 0.44, S - h * 0.58, x0 + lean, S - h);
          ctx.stroke();
          const bx = x0 + lean, by = S - h;
          const roll = b % 5;
          if (roll <= 2) {
            ctx.fillStyle = '#e2d8be'; // Soft sun-warmed wild chamomile
            for (let p = 0; p < 5; p++) {
              const pa = (p / 5) * Math.PI * 2;
              ctx.beginPath(); ctx.arc(bx + Math.cos(pa) * 4.2, by + Math.sin(pa) * 4.2, 2.8, 0, Math.PI * 2); ctx.fill();
            }
            ctx.fillStyle = '#c49d46';
            ctx.beginPath(); ctx.arc(bx, by, 2.6, 0, Math.PI * 2); ctx.fill();
          } else {
            ctx.fillStyle = '#9288a8'; // Muted dusty Mediterranean wild thyme sprig
            for (let p = 0; p < 4; p++) {
              ctx.beginPath(); ctx.arc(bx + (p - 1.5) * 2.2, by + p * 3.2, 3.0, 0, Math.PI * 2); ctx.fill();
            }
          }
        }
      }
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      tex.needsUpdate = true;
      return tex;
    };

    // Ultra-lean 12-tri crossed 3-plane low botanical tuft geometry rooted at y = 0
    const buildStarTuftGeo = (w = 0.34, h = 0.25) => {
      const pos = [], nor = [], uvArr = [], idx = [];
      let vo = 0;
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI + 0.22;
        const ca = Math.cos(a), sa = Math.sin(a);
        const hw = w * 0.5;
        const ox = -sa * 0.03, oz = ca * 0.03;
        pos.push(
          -hw * ca, 0, -hw * sa,
           hw * ca, 0,  hw * sa,
          -hw * ca + ox, h, -hw * sa + oz,
           hw * ca + ox, h,  hw * sa + oz,
        );
        for (let vi = 0; vi < 4; vi++) nor.push(0, 1, 0);
        uvArr.push(0, 0, 1, 0, 0, 1, 1, 1);
        idx.push(vo, vo + 1, vo + 2, vo + 2, vo + 1, vo + 3);
        vo += 4;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvArr, 2));
      g.setIndex(idx);
      g.computeBoundingSphere();
      return g;
    };

    const makeTuftMat = (name, tex, rough = 0.96) => {
      const m = new THREE.MeshLambertNodeMaterial({
        map: tex,
        alphaTest: 0.36,
        reflectivity: 0.0,
        side: THREE.DoubleSide,
      });
      m.name = name;
      m.userData.groundFlora = true;
      // Gentle earth-blended root AO (0.72 -> 1.0) so low tufts merge softly into sunlit soil w/ ZERO dark spiky silhouettes!
      const hT = clamp(positionGeometry.y.mul(4.0), 0.0, 1.0);
      m.aoNode = mix(float(0.72), float(1.0), hT);
      m.emissiveNode = color(0x9a8d5e).mul(hT.mul(0.038));
      return m;
    };

    const grassSpotsR33 = [];
    const weedSpotsR33 = [];
    const flowerSpotsR33 = [];
    const pushTuft = (arr, x, z, sx, sy, yOff = -0.015, tint = [1, 1, 1], surface=plantHeight) => {
      const y = surface(x, z) + yOff;
      const v = gRng.range(0.90, 1.08);
      arr.push({
        x, y, z,
        yaw: gRng.range(0, TAU),
        sx, sy, sz: sx,
        cr: tint[0] * v, cg: tint[1] * v, cb: tint[2] * v,
      });
    };

    // Strict cobblestone carriageway exclusion for 01 Street of the Tripods + East Peripatos connector!
    const isOnTripodsCarriageway = (x, z, pad = 3.65) => {
      if (distToPolylineWithTangent(x, z, tripodsRoadPts).dist < pad) return true;
      if (distToPolylineWithTangent(x, z, [[192, 74], [218, 62]]).dist < 2.85) return true;
      if (Math.hypot(x - 220.0, z - 53.5) < 2.12) return true;
      return false;
    };

    // --- A) 01 STREET OF THE TRIPODS: 4 DENSE IRREGULAR MERGING VERGE DRIFTS (15-34cm) + OPEN BARE-EARTH GAPS ---
    // Each drift packs many small low tufts tightly along an elongated irregular axis around rocks & terrace walls,
    // deliberately leaving natural sun-baked bare-earth gaps between drifts (ZERO polka-dot lawn, ZERO road tufts!).
    const vergeDrifts = [
      // Drift 1: Tight boulder-skirt mat wrapping the two buried limestone boulders (214.3, 57.5) & (215.5, 59.0)
      { x0: 213.6, z0: 57.1, x1: 215.5, z1: 59.1, spread: 0.78, count: 44 },
      // Drift 2: Lower-left verge bank hugging the far bottom-left hillside edge (strictly west of cobbles!)
      { x0: 211.8, z0: 59.8, x1: 214.1, z1: 62.6, spread: 0.92, count: 40 },
      // Drift 3: Upper-left terrace masonry foot & step flank (windblown seed drift against stone wall)
      { x0: 211.0, z0: 49.4, x1: 214.4, z1: 54.0, spread: 0.88, count: 44 },
      // Drift 4: Mid-left rocky hollow & slope toe (merges smoothly into background verge)
      { x0: 210.4, z0: 55.2, x1: 212.4, z1: 57.6, spread: 0.82, count: 28 },
    ];
    for (const dr of vergeDrifts) {
      const dx = dr.x1 - dr.x0, dz = dr.z1 - dr.z0;
      const dLen = Math.hypot(dx, dz) || 1;
      const nx = -dz / dLen, nz = dx / dLen;
      for (let i = 0; i < dr.count; i++) {
        // Biased toward overlapping core strips so tufts physically merge into continuous organic mats
        const along = gRng.next();
        const perp = (gRng.next() - 0.5) * 2.0 * Math.pow(gRng.next(), 0.72) * dr.spread;
        const tx = dr.x0 + dx * along + nx * perp;
        const tz = dr.z0 + dz * along + nz * perp;
        if (isOnTripodsCarriageway(tx, tz, 3.68)) continue;
        const roll = gRng.next();
        if (roll < 0.72) {
          // 15-33cm low dry golden-straw & dusty-olive tufts (w=0.34*sx, h=0.25*sy)
          const tCol = gRng.chance(0.75) ? [1.04, 0.99, 0.85] : [0.92, 0.95, 0.80];
          pushTuft(grassSpotsR33, tx, tz, gRng.range(0.74, 1.24), gRng.range(0.62, 1.32), -0.015, tCol);
        } else if (roll < 0.91) {
          pushTuft(weedSpotsR33, tx, tz, gRng.range(0.68, 1.12), gRng.range(0.56, 1.05), -0.015, [0.94, 0.96, 0.84]);
        } else {
          pushTuft(flowerSpotsR33, tx, tz, gRng.range(0.62, 0.96), gRng.range(0.64, 1.00), -0.015, [1.0, 0.98, 0.92]);
        }
      }
    }

    // --- A2) TINY 3-8cm ROAD-EDGE, KERB-JOINT & STEP-RISER CRACK-WEEDS ONLY (ZERO ON CARRIAGEWAY!) ---
    // 1. Irregular tiny 3-7cm crack-weeds tucked strictly into 01's outer west curb joint (dist = 3.24..3.52m)
    const curbJointSpots = [
      [215.6, 59.5], [216.1, 58.9], [216.6, 58.3], [217.5, 57.3],
      [218.2, 56.5], [218.8, 55.9], [219.4, 55.2], [217.1, 57.8],
      [215.2, 60.1], [214.8, 60.6], [216.3, 58.6], [218.5, 56.2],
    ];
    for (const [cx, cz] of curbJointSpots) {
      const tx = cx + gRng.range(-0.14, 0.14);
      const tz = cz + gRng.range(-0.14, 0.14);
      if (distToPolylineWithTangent(tx, tz, tripodsRoadPts).dist < 3.18) continue;
      const arr = gRng.chance(0.55) ? weedSpotsR33 : grassSpotsR33;
      // 3.5-7.5cm ultra-low crack-weed (h=0.25*0.18..0.28 = 4.5-7cm, w=0.34*0.36..0.52 = 12-18cm)
      pushTuft(arr, tx, tz, gRng.range(0.36, 0.54), gRng.range(0.16, 0.30), -0.009, [1.02, 0.98, 0.84]);
    }
    // 2. Lysikrates Choregic Monument crepidoma foot seam (10 irregular 3-7cm crack-weeds strictly hugging stone base!)
    const lysiAngles = [0.25, 0.42, 1.15, 1.88, 2.04, 2.65, 3.45, 4.10, 4.95, 5.60];
    for (const a of lysiAngles) {
      const r = gRng.range(2.04, 2.13);
      const tx = 220.0 + Math.cos(a) * r;
      const tz = 53.5 + Math.sin(a) * r;
      const arr = gRng.chance(0.55) ? weedSpotsR33 : grassSpotsR33;
      pushTuft(arr, tx, tz, gRng.range(0.32, 0.50), gRng.range(0.15, 0.28), -0.009, [0.98, 0.96, 0.84]);
    }
    // 3. Right foreground wall/bench/Herm masonry foot (14 tiny 3-7cm crack-weeds strictly flush w/ wall base, clear of 02 door!)
    const rightCrackSpots = [
      [223.62, 61.9], [223.66, 60.4], [223.70, 58.6], [223.64, 57.1],
      [224.65, 56.4], [225.45, 54.6], [226.15, 51.8], [226.65, 49.4],
      [226.95, 47.9], [226.72, 46.4], [226.40, 45.4],
    ];
    for (const [bx, bz] of rightCrackSpots) {
      for (let j = 0; j < 2; j++) {
        const tx = bx + gRng.range(-0.10, 0.10);
        const tz = bz + gRng.range(-0.22, 0.22);
        if (tz > 41.4 && tz < 45.0) continue; // Keep 02 Nikias doorway threshold pristine!
        const arr = j === 0 ? weedSpotsR33 : grassSpotsR33;
        pushTuft(arr, tx, tz, gRng.range(0.30, 0.48), gRng.range(0.15, 0.28), -0.009, [0.98, 0.95, 0.84]);
      }
    }

    // --- B) 10 ACROPOLIS SUMMIT: TINY 4-8cm CRACK-WEEDS STRICTLY AT PLINTH & STEP CORNERS (ZERO OPEN FLAGSTONE DOTS!) ---
    const acropBases = [
      // Athena Promachos stepped pedestal corners (-92, -32)
      [-97.0, -33.0], [-96.8, -30.6], [-94.0, -37.0], [-90.2, -37.1], [-87.1, -34.2], [-87.5, -28.9],
      // Foreground stelae & offering table plinth corners
      [-104.8, -25.2], [-103.4, -23.6], [-97.2, -41.4], [-95.4, -42.5],
      [-92.8, -24.4], [-86.8, -28.0], [-82.8, -36.8], [-77.6, -28.6], [-74.0, -44.0],
    ];
    for (const [bx, bz] of acropBases) {
      for (let j = 0; j < 2; j++) {
        const a = gRng.range(0, TAU);
        const r = gRng.range(0.28, 0.56);
        const tx = bx + Math.cos(a) * r;
        const tz = bz + Math.sin(a) * r;
        const arr = j === 0 ? weedSpotsR33 : grassSpotsR33;
        pushTuft(arr, tx, tz, gRng.range(0.34, 0.54), gRng.range(0.18, 0.34), -0.015, [1.04, 0.98, 0.82], heightAt);
      }
    }

    // --- C) 11 CLASSICAL AGORA: TIGHT 5-12cm KERB-SEAM, FOUNTAIN/WELLHEAD & STALL-POST CRACK-WEEDS ---
    const agoraBases = [
      // Krene fountain base (-358.2, -489.0) & stone curb seam
      [-357.2, -487.0], [-359.4, -487.4], [-356.8, -490.2], [-360.5, -489.8],
      [-354.5, -483.8], [-356.2, -484.4], [-353.0, -482.2], [-355.0, -480.8],
      // Public stone wellhead (-367.5, -482.5) & Herm plinths (-362.5, -471.5)
      [-366.2, -483.6], [-368.6, -481.4], [-362.5, -471.5], [-369.0, -464.5],
      // Market stall post bases
      [-364.6, -475.4], [-367.8, -478.6], [-364.8, -465.4], [-368.0, -465.0],
      // Stoa of Zeus Eleutherios front step risers
      [-384.2, -494.0], [-384.4, -488.0], [-384.6, -481.0], [-384.5, -474.0], [-384.3, -467.5],
    ];
    for (const [bx, bz] of agoraBases) {
      for (let j = 0; j < 3; j++) {
        const a = gRng.range(0, TAU);
        const r = gRng.range(0.28, 0.72);
        const tx = bx + Math.cos(a) * r;
        const tz = bz + Math.sin(a) * r;
        if (tx > -361.5 && tx < -351.0 && tz > -480.5 && tz < -472.5) continue;
        const arr = j === 0 ? weedSpotsR33 : grassSpotsR33;
        pushTuft(arr, tx, tz, gRng.range(0.38, 0.64), gRng.range(0.22, 0.44), -0.009, [1.00, 0.96, 0.84]);
      }
    }

    const spawnTuftIM = (name, geo, mat, list) => {
      if (!list.length) return;
      const d = new THREE.Object3D();
      const c = new THREE.Color();
      for (const { tag, items } of partitionFloraTiles(list, { gridN: 2 })) {
        const im = new THREE.InstancedMesh(geo, mat, items.length);
        im.name = `${name}:${tag}`;
        im.castShadow = false;
        im.userData.castShadow = false;
        im.receiveShadow = true;
        im.userData.streetDetailMaxDist = FLORA_UNDERGROWTH_MAX_DIST;
        for (let i = 0; i < items.length; i++) {
          const it = items[i];
          d.position.set(it.x, it.y, it.z);
          d.rotation.set(0, it.yaw, 0);
          d.scale.set(it.sx, it.sy, it.sz);
          d.updateMatrix();
          im.setMatrixAt(i, d.matrix);
          c.setRGB(it.cr, it.cg, it.cb);
          im.setColorAt(i, c);
        }
        root.add(finalizeFloraTileMesh(im, 1.0));
      }
    };

    const gTex = makeBotanicalCardTexture('grass');
    const wTex = makeBotanicalCardTexture('weeds');
    const fTex = makeBotanicalCardTexture('wildflowers');
    spawnTuftIM('ground-life:golden-attic-grass', buildStarTuftGeo(0.34, 0.25), makeTuftMat('r34-golden-grass-mat', gTex, 0.92), grassSpotsR33);
    spawnTuftIM('ground-life:attic-weeds-thyme', buildStarTuftGeo(0.28, 0.18), makeTuftMat('r34-weeds-thyme-mat', wTex, 0.90), weedSpotsR33);
    spawnTuftIM('ground-life:attic-wildflowers', buildStarTuftGeo(0.30, 0.22), makeTuftMat('r34-wildflowers-mat', fTex, 0.88), flowerSpotsR33);

    // =========================================================================
    // ROUND 41 [01/11/12 CLUSTERED DRY STRAW-GOLD CLUMPS & GPU LEAN-OUT]:
    //   - Purged bright-green clip-art `weed_plant_02.glb` completely!
    //   - Sun-baked oat ribbons share the same dry-pigment gradient throughout the city.
    //   - CLUSTERS ONLY (tight 3-7 clump pockets hugged strictly to kerbs, wall
    //     bases, rock pockets & Lysikrates monument plinth — ZERO uniform scatter
    //     across bare dirt or cobbles!).
    //   - Dropped heavy V6 south-slope scanned grass/weed overdraw so V6 GPU
    //     drops back down near ~100ms!
    // =========================================================================
    const r41Rng = new RNG(4064101);
    const makeStrawSpot = (x, z, sx, sy, yOff = -0.02) => ({
      x,
      y: plantHeight(x, z) + yOff,
      z,
      yaw: r41Rng.range(0, TAU),
      tiltX: r41Rng.range(-0.07, 0.07),
      tiltZ: r41Rng.range(-0.07, 0.07),
      sx,
      sy,
      sz: sx,
      cr: r41Rng.range(0.92, 1.08),
      cg: r41Rng.range(0.90, 1.06),
      cb: r41Rng.range(0.84, 1.00),
    });

    // Helper: emit a tight organic multi-tuft cluster anchored to a stone/wall/kerb seam
    const addTightStrawCluster = (arr, cx, cz, count, radX, radZ, sMin, sMax, yOff = -0.02, guardRoad = false) => {
      for (let i = 0; i < count; i++) {
        const a = r41Rng.range(0, TAU);
        const r = Math.pow(r41Rng.next(), 1.25); // biased tightly to the anchor center
        const tx = cx + Math.cos(a) * radX * r;
        const tz = cz + Math.sin(a) * radZ * r;
        if (guardRoad && isOnTripodsCarriageway(tx, tz, 3.68)) continue;
        if (tx > 222.0 && tz > 41.3 && tz < 45.1) continue; // Keep 02 doorway pristine!
        const sx = r41Rng.range(sMin, sMax);
        const sy = sx * r41Rng.range(0.76, 1.02);
        arr.push(makeStrawSpot(tx, tz, sx, sy, yOff));
      }
    };

    // 1. [01] Street of the Tripods: tight dry straw-gold clusters strictly at kerbs, wall bases, rock seams & Lysikrates plinth
    const r41TripodsStraw = [];
    // Left rock & kerb border seam pockets (tightly clustered around the left-foreground rocks & kerb border, leaving open bare dirt clean!)
    addTightStrawCluster(r41TripodsStraw, 214.4, 59.8, 7, 0.58, 0.52, 0.34, 0.58, -0.02, true);
    addTightStrawCluster(r41TripodsStraw, 212.5, 60.4, 6, 0.55, 0.48, 0.36, 0.62, -0.02, true);
    addTightStrawCluster(r41TripodsStraw, 213.4, 58.1, 5, 0.46, 0.44, 0.30, 0.52, -0.02, true);
    // Left-rear terrace retaining wall foot & stair base
    addTightStrawCluster(r41TripodsStraw, 212.6, 53.0, 7, 0.62, 0.42, 0.36, 0.64, -0.02, true);
    addTightStrawCluster(r41TripodsStraw, 214.3, 51.8, 5, 0.48, 0.38, 0.32, 0.54, -0.02, true);
    // Lysikrates monument plinth foot seams (tucked directly into the stepped stone base!)
    addTightStrawCluster(r41TripodsStraw, 218.2, 54.4, 5, 0.32, 0.45, 0.24, 0.40, -0.01, false);
    addTightStrawCluster(r41TripodsStraw, 218.7, 52.3, 4, 0.28, 0.36, 0.22, 0.36, -0.01, false);
    addTightStrawCluster(r41TripodsStraw, 220.4, 55.6, 4, 0.40, 0.22, 0.22, 0.36, -0.01, false);
    // Right Choragos House wall base, stone bench foot, Herm plinth & Nikias flank kerb seam
    addTightStrawCluster(r41TripodsStraw, 223.62, 62.1, 4, 0.16, 0.38, 0.22, 0.36, -0.01, false);
    addTightStrawCluster(r41TripodsStraw, 223.68, 57.6, 4, 0.18, 0.36, 0.22, 0.36, -0.01, false);
    addTightStrawCluster(r41TripodsStraw, 225.85, 53.2, 4, 0.20, 0.42, 0.22, 0.36, -0.01, false);
    addTightStrawCluster(r41TripodsStraw, 226.75, 48.8, 3, 0.18, 0.34, 0.20, 0.34, -0.01, false);

    // 2. [11] Classical Agora: compact dry straw-gold clusters strictly at tree bases, Krene corners & Stoa step seams
    const r41AgoraStraw = [];
    const a11ClusterAnchors = [
      [-374.0, -464.5, 4, 0.75], [-375.5, -496.5, 4, 0.75], [-368.5, -495.5, 4, 0.70],
      [-368.5, -488.5, 3, 0.55], [-364.2, -468.8, 3, 0.48], [-361.8, -490.2, 3, 0.48],
      [-384.2, -495.5, 3, 0.50], [-384.5, -482.0, 3, 0.50], [-384.2, -468.0, 3, 0.50],
      [-380.0, -465.5, 3, 0.55], [-380.0, -498.0, 3, 0.55],
    ];
    for (const [ax, az, cnt, rad] of a11ClusterAnchors) {
      addTightStrawCluster(r41AgoraStraw, ax, az, cnt, rad, rad, 0.28, 0.48, -0.01, false);
    }

    // 3. [12] Kerameikos Wall Foot & Demosion Sema Tomb Plots: dry straw-gold scrub clusters hugging wall base & tombs!
    const r41KeramStraw = [];
    const wallFootAnchors = [
      [-756, -764], [-740, -770], [-722, -778], [-670, -786], [-652, -792],
      [-632, -798], [-612, -804], [-748, -824], [-724, -836], [-694, -830],
    ];
    for (const [wx, wz] of wallFootAnchors) {
      addTightStrawCluster(r41KeramStraw, wx, wz, 3, 1.2, 1.2, 0.65, 1.05, -0.04, false);
    }
    for (let i = 0; i < 12; i++) {
      const cx = r41Rng.range(-782, -674);
      const cz = r41Rng.range(-892, -782);
      if (Math.hypot(cx + 742, cz + 848) < 10.5) continue;
      if (isInsideBuildingCore(cx, cz, 1.5)) continue;
      if (queryNearestRoad(cx, cz).clearance < 0.6) continue;
      addTightStrawCluster(r41KeramStraw, cx, cz, 3, 0.85, 0.85, 0.55, 0.92, -0.04, false);
    }

    // 4. [R47 GROUNDCOVER CARPETS]: Dense organic dry golden Attic grass drifts + aromatic phrygana/rosemary/thyme
    //    hugging tree roots & verges in 10 Botanical Grove, 12 Ilissos perimeter, 06 Melite verge & 21 V8 Ilissos valley!
    //    Merged into ONE shared dry-straw InstancedMesh batch (saves 2 TSL shader compiles for faster cold boot!)
    const r47GroundCarpets = [];
    // 10 R48 Open Sanctuary Botanical Grove ([-92, 118] -> [-128, 92]): rich golden dry-grass drifts hugging olive/pine/cypress root flares & karst stones!
    const groveAnchors = [
      [-100.5, 113.0, 9, 2.6], [-107.0, 108.5, 10, 2.8], [-113.0, 111.5, 10, 3.0],
      [-103.5, 97.5, 9, 2.8], [-116.5, 101.0, 10, 3.0], [-124.0, 98.5, 10, 3.2],
      [-118.5, 86.0, 9, 2.8], [-128.0, 91.5, 10, 3.0], [-134.0, 93.0, 9, 2.8],
      [-125.0, 112.5, 8, 2.6], [-109.5, 92.5, 8, 2.6], [-121.0, 106.5, 9, 2.8],
    ];
    for (const [gx, gz, cnt, rad] of groveAnchors) {
      addTightStrawCluster(r47GroundCarpets, gx, gz, cnt, rad, rad, 0.62, 1.18, -0.04, false);
    }
    // 12 Ilissos Aqueduct & Rotunda outer lawn/verge margins (strictly outside Rotunda 24.5m stone precinct AND 11.2m approach road!)
    const ilissosGroundAnchors = [
      [294, 258, 7, 2.8], [308, 286, 7, 2.8], [368, 248, 8, 3.0],
      [372, 282, 8, 3.0], [348, 300, 7, 2.8],
    ];
    for (const [ix, iz, cnt, rad] of ilissosGroundAnchors) {
      if (Math.hypot(ix - 340, iz - 265) < 24.5 || distToSeg2D(ix, iz, 292, 208, 340, 265) < 8.5) continue;
      addTightStrawCluster(r47GroundCarpets, ix, iz, cnt, rad, rad, 0.58, 1.05, -0.04, false);
    }
    // 06 Melite hillside roadside & courtyard stone-terrace verge drifts (strictly off cobblestone street!)
    const meliteVergeAnchors = [
      [-520, -138, 6, 2.2], [-530, -124, 7, 2.4], [-542, -114, 7, 2.4],
      [-554, -104, 7, 2.4], [-524, -102, 6, 2.2], [-540, -88, 6, 2.2],
    ];
    for (const [mx, mz, cnt, rad] of meliteVergeAnchors) {
      if (queryNearestRoad(mx, mz).clearance < 2.2) continue;
      addTightStrawCluster(r47GroundCarpets, mx, mz, cnt, rad, rad, 0.48, 0.88, -0.04, false);
    }
    // 21 V8 Olympieion & Ilissos Valley foreground scrub/grass drifts
    for (let i = 0; i < 18; i++) {
      const vx = r41Rng.range(480, 725);
      const vz = r41Rng.range(260, 445);
      if (isWater(vx, vz) || isInsideBuildingCore(vx, vz, 2.5) || queryNearestRoad(vx, vz).clearance < 2.2) continue;
      addTightStrawCluster(r47GroundCarpets, vx, vz, 4, 2.4, 2.4, 0.85, 1.48, -0.04, false);
    }

    // Single shared InstancedMesh dry-straw batch (replaces 3 separate TSL shader compiles -> faster cold boot!)
    const allR47DryStraw = [
      ...r41TripodsStraw,
      ...r41AgoraStraw,
      ...r41KeramStraw,
      ...r47GroundCarpets,
    ];
    clearSacredWayPlants(allR47DryStraw);
    plantOats(root, 'r47-citywide-dry-straw', allR47DryStraw, true, 27.9);
  }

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

  // Paint only surviving placements into the actual terrain. Unlike
  // translucent skirt discs, this follows slopes and cannot float over
  // the road. Trees with a live shadow only need a little shelter.
  plantGroves([
    [olivesA,3.3,.66],[olivesB,3.6,.66],[planesA,5.1,.68],[planesB,4.7,.68],
    [stonePines,5.95,.61],[cypresses,1.76,.73],
    [olivesANoShadow,3.3,.95],[olivesBNoShadow,3.6,.95],
    [planesANoShadow,5.1,1],[planesBNoShadow,4.7,1],
    [stonePinesNoShadow,5.95,.92],[cypressesNoShadow,1.76,.96],
    [shrub02HeroSpots,1.15,.63],[shrub03HeroSpots,1.05,.56],[lavender03HeroSpots,.85,.47],
    [streetShrub01Spots,1.05,.56],
    [farMaquisSpots,1.2,.49],[farLavenderSpots,.84,.39],
  ]);

  // Export solid tree trunk cylinders for citywide capsule collision (olives, cypresses, planes, pines)
  const treeColliders = [];
  const pushTrees = (arr, baseR) => {
    for (let i = 0; i < arr.length; i++) {
      const t = arr[i];
      if (!t || !Number.isFinite(t.x) || !Number.isFinite(t.z)) continue;
      const sc = t.scale ?? t.s ?? 1.0;
      treeColliders.push({
        x: t.x,
        y: t.y ?? heightAt(t.x, t.z),
        z: t.z,
        r: Math.max(0.28, Math.min(0.62, baseR * sc)),
      });
    }
  };
  pushTrees(olivesA, 0.38); pushTrees(olivesANoShadow, 0.38);
  pushTrees(olivesB, 0.36); pushTrees(olivesBNoShadow, 0.36);
  pushTrees(cypresses, 0.34); pushTrees(cypressesNoShadow, 0.34);
  pushTrees(planesA, 0.50); pushTrees(planesANoShadow, 0.50);
  pushTrees(planesB, 0.48); pushTrees(planesBNoShadow, 0.48);
  pushTrees(stonePines, 0.46); pushTrees(stonePinesNoShadow, 0.46);
  root.userData.treeColliders = treeColliders;

  return root;
}
