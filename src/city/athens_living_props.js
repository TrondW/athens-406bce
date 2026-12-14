// Living City Infrastructure & Street Furniture for Summer 406 BCE Athens:
//   - Plethousa Agora ("Full Market"): 72 Classical wicker & dyed-linen market stalls (skenai)
//     with catenary-sagging draped woven canopies, produce crates, woven baskets, hanging textiles,
//     money-changers' tables (trapezai), & sculpted Attic terracotta amphorae
//   - Gate Stables, Water Troughs & Spoked Two-Wheeled Carts inside Athens' major gates
//   - Acropolis Votive Statues, Inscribed Decree Stelai, Sacrificial Braziers, & Street-Corner Herms
import * as THREE from 'three/webgpu';
import { fantasy } from '../data/period.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  color, vec2, vec3, vec4, float, uv, attribute, positionLocal, positionGeometry, positionWorld, normalWorldGeometry, cameraPosition, cameraViewMatrix, transformNormalByViewMatrix, time,
  instancedBufferAttribute, mix, smoothstep, clamp, abs, fract, floor, exp, sin, cos, pow, dot, normalize, length, step, min,
  bumpMap, mx_noise_float, mx_fractal_noise_float, texture,
} from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SKY_UNIFORMS } from '../core/webgpu_sky.js';
import {
  createBasinWaterMaterial,
  createFountainJetMaterial,
  createFountainSplashDiscMaterial,
  createCalmTroughWaterMaterial,
  createWetStoneBasinMaterial,
  buildParabolicWaterJetGeometry,
  buildSplashCrownGeometry,
} from '../core/webgpu_water.js';
import { marbleMaterial } from '../materials/marble.js';
import { bronzeMaterial, goldMaterial } from '../materials/metal.js';
import { getPbrSet } from '../materials/pbr_textures.js';
import { heightAt, normalAt } from '../world/athens_heightfield.js';
import { tripodsGround } from './athens_roads.js';
import { waitForFloraModels } from '../world/athens_flora.js';
import { THEMISTOCLEAN_WALL_RING, HISTORIC_GATES, distToPolylineWithTangent, ANCIENT_ROADS, ANCIENT_STREAMS } from './athens_master_plan.js';
import { MONUMENTS_406BCE } from '../data/monuments_406bce.js';
import { bearingToRotY } from '../geo/enu.js';
import { mulberry32 } from '../core/rng.js';

// Shared async Poly Haven 3D Prop GLB loader & exported readiness barrier for athens_main.js
const _propGltfLoader = new GLTFLoader();
const _propModelPromises = [];

export function waitForPropModels() {
  return Promise.all([..._propModelPromises, waitForFloraModels()]);
}

// Paved aprons & South Slope / Sanctuary walkways whose surface sits above raw heightAt(x, z),
// ensuring ZERO street props (pithoi, benches, stalls, carts, planters, altars, herms) sink into paving!
const _PROP_PAVED_APRONS = [
  // Agora perimeter walkways (athens_roads.js +0.21m)
  { pts: [[-396, -502], [-402, -450], [-408, -402], [-408, -354], [-402, -318]], hw: 5.0, lift: 0.21 },
  { pts: [[-396, -312], [-348, -301], [-295, -295], [-254, -292]], hw: 4.5, lift: 0.21 },
  { pts: [[-356, -528], [-318, -520], [-286, -494]], hw: 4.2, lift: 0.21 },
  // V6 Sanctuary of Dionysus processional flagstone terrace (athens_roads.js +0.21m)
  { pts: [[68, 178], [108, 174], [148, 170], [186, 166]], hw: 6.0, lift: 0.21 },
  { pts: [[118, 152], [118, 188], [118, 212]], hw: 4.5, lift: 0.21 },
  // V9 Dipylon & Sacred Gate outer flagstone aprons (athens_roads.js +0.21m)
  { pts: [[-708, -792], [-680, -760], [-652, -732]], hw: 8.2, lift: 0.21 },
  { pts: [[-768, -724], [-740, -695], [-710, -668]], hw: 7.0, lift: 0.21 },
  { pts: [[-755, -710], [-718, -746], [-692, -774]], hw: 4.8, lift: 0.21 },
  // South Slope Peripatos Sacred Walkway & connecting terraces (athens_roads.js +0.20..0.22m)
  { pts: [[-172, 48], [-142, 72], [-104, 83], [-64, 85], [-31, 86], [4, 86], [34, 84], [54, 80], [72, 74], [94, 71], [118, 72], [138, 76], [162, 78], [192, 74], [218, 62]], hw: 2.8, lift: 0.22 },
  { pts: [[136.5, 76], [136.5, 96], [136.5, 114], [136.5, 130]], hw: 2.4, lift: 0.20 },
  { pts: [[52, 82], [49, 98], [53, 114], [64, 128]], hw: 2.1, lift: 0.20 },
  { pts: [[-46, 84], [-31, 84], [-16, 84]], hw: 3.8, lift: 0.21 },
  // Sanctuary of Dionysus seamless paths A/B/C (athens_living_props.js +0.085m)
  { pts: [[146, 130], [124, 130], [104, 128], [86, 125], [78, 120], [77, 113]], hw: 2.2, lift: 0.085 },
  { pts: [[112, 114], [102, 126], [103, 146], [106, 162]], hw: 2.2, lift: 0.085 },
  { pts: [[72, 142], [88, 146], [104, 148], [124, 146], [144, 142]], hw: 2.0, lift: 0.085 },
];

/**
 * Exact paved-surface-aware ground elevation for living props.
 * Prevents props on cobblestone avenues, Agora/Dipylon/Peripatos paving, or the Sanctuary of Dionysus
 * limestone court from sinking 10-24cm beneath the paving surface!
 */
function propSurfaceY(x, z, extraOffset = 0) {
  let lift = 0;
  // 1. Check paved ancient roads (aligned w/ athens_roads.js street_of_tripods [218,62] & +0.16m fallback)
  for (let i = 0; i < ANCIENT_ROADS.length; i++) {
    const rd = ANCIENT_ROADS[i];
    const pts = rd.id === 'street_of_tripods' ? [[218, 62], ...rd.pts.slice(1)] : rd.pts;
    const hw = rd.width * 0.5 + 0.25;
    if (distToPolylineWithTangent(x, z, pts).dist < hw) {
      lift = Math.max(lift, 0.16);
      break;
    }
  }
  // 2. Check paved civic/sanctuary aprons & Peripatos terraces
  if (lift < 0.22) {
    for (let i = 0; i < _PROP_PAVED_APRONS.length; i++) {
      const a = _PROP_PAVED_APRONS[i];
      if (a.lift <= lift) continue;
      if (distToPolylineWithTangent(x, z, a.pts).dist < a.hw) {
        lift = a.lift;
      }
    }
  }
  // 3. Check seamless Sanctuary of Dionysus oval limestone court (cx=99, cz=136, rx=14.5, rz=11.7 -> +0.085m)
  if (lift < 0.085) {
    const dx = (x - 99) / 14.5;
    const dz = (z - 136) / 11.7;
    if (dx * dx + dz * dz <= 1.0) lift = 0.085;
  }
  // 4. Check Stoa of Zeus & Royal Stoa fitted weathered flagstones (+0.025m)
  if (lift < 0.025 && x >= -392 && x <= -380 && z >= -515 && z <= -459) {
    lift = 0.025;
  }
  return heightAt(x, z) + lift + extraOffset;
}

/**
 * Round 54: Partition heavy citywide prop InstancedMeshes (totalTris >= 35,000) into a 3×3 spatial grid
 * with tight boundingSpheres, frustumCulled = true, and userData.streetDetailMaxDist = 155.
 * Preserves per-instance colors, transforms, shadow flags, and optional `animalBatches` references.
 */
function partitionPropInstancedMesh(parent, im, {
  gridN = 3,
  minTotalTris = 12000,
  streetDetailMaxDist = 135,
  instancesRef = null,
  batchCollector = null,
} = {}) {
  if (!im || !im.isInstancedMesh || !im.geometry || im.count <= 0) return [im].filter(Boolean);
  const name = im.name || '';
  if (name === 'athens-living:soaring-mediterranean-birds' || name === 'athens-living:golden-sunlit-dust-motes') {
    return [im];
  }
  const geo = im.geometry;
  for (const attr of Object.values(geo.attributes)) {
    if (attr && attr.isInstancedBufferAttribute) return [im];
  }
  const geoTris = geo.index ? geo.index.count / 3 : (geo.attributes.position ? geo.attributes.position.count / 3 : 0);
  const totalTris = geoTris * im.count;

  const attachSingle = () => {
    im.computeBoundingSphere();
    im.frustumCulled = true;
    if (im.boundingSphere && im.boundingSphere.radius < 120) {
      im.userData.streetDetailMaxDist = streetDetailMaxDist;
    }
    if (!im.parent && parent) parent.add(im);
    if (instancesRef && batchCollector) batchCollector.push({ im, instances: instancesRef });
    return [im];
  };

  if (totalTris < minTotalTris || im.count < 6) return attachSingle();

  const srcArr = im.instanceMatrix.array;
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < im.count; i++) {
    const px = srcArr[i * 16 + 12];
    const pz = srcArr[i * 16 + 14];
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (pz < minZ) minZ = pz;
    if (pz > maxZ) maxZ = pz;
  }
  const spanX = maxX - minX;
  const spanZ = maxZ - minZ;
  if (!Number.isFinite(spanX) || Math.max(spanX, spanZ) < 60.0) {
    im.computeBoundingSphere();
    im.frustumCulled = true;
    im.userData.streetDetailMaxDist = streetDetailMaxDist;
    if (!im.parent && parent) parent.add(im);
    if (instancesRef && batchCollector) batchCollector.push({ im, instances: instancesRef });
    return [im];
  }

  const buckets = Array.from({ length: gridN * gridN }, () => []);
  const invX = spanX > 1e-4 ? gridN / spanX : 0;
  const invZ = spanZ > 1e-4 ? gridN / spanZ : 0;
  for (let i = 0; i < im.count; i++) {
    const px = srcArr[i * 16 + 12];
    const pz = srcArr[i * 16 + 14];
    const cx = Math.min(gridN - 1, Math.max(0, Math.floor((px - minX) * invX)));
    const cz = Math.min(gridN - 1, Math.max(0, Math.floor((pz - minZ) * invZ)));
    buckets[cz * gridN + cx].push(i);
  }
  let nonEmpty = 0;
  for (let b = 0; b < buckets.length; b++) if (buckets[b].length > 0) nonEmpty++;
  if (nonEmpty <= 1) {
    im.computeBoundingSphere();
    im.frustumCulled = true;
    im.userData.streetDetailMaxDist = streetDetailMaxDist;
    if (!im.parent && parent) parent.add(im);
    if (instancesRef && batchCollector) batchCollector.push({ im, instances: instancesRef });
    return [im];
  }

  const targetParent = im.parent || parent;
  if (im.parent) im.parent.remove(im);

  const hasColor = Boolean(im.instanceColor);
  const srcColArr = hasColor ? im.instanceColor.array : null;
  const tmpCol = new THREE.Color();
  const out = [];

  for (let cz = 0; cz < gridN; cz++) {
    for (let cx = 0; cx < gridN; cx++) {
      const idxs = buckets[cz * gridN + cx];
      if (idxs.length === 0) continue;
      const subIM = new THREE.InstancedMesh(geo, im.material, idxs.length);
      subIM.name = `${name}:c${cx}_${cz}`;
      subIM.position.copy(im.position);
      subIM.rotation.copy(im.rotation);
      subIM.scale.copy(im.scale);
      subIM.castShadow = im.castShadow;
      if (!im.castShadow) subIM.userData.castShadow = false;
      subIM.receiveShadow = im.receiveShadow;
      subIM.userData.streetDetailMaxDist = streetDetailMaxDist;

      const dstArr = subIM.instanceMatrix.array;
      for (let k = 0; k < idxs.length; k++) {
        const srcIdx = idxs[k];
        const s16 = srcIdx * 16;
        const d16 = k * 16;
        for (let m = 0; m < 16; m++) dstArr[d16 + m] = srcArr[s16 + m];
        if (hasColor) {
          tmpCol.setRGB(srcColArr[srcIdx * 3], srcColArr[srcIdx * 3 + 1], srcColArr[srcIdx * 3 + 2]);
          subIM.setColorAt(k, tmpCol);
        }
      }
      subIM.instanceMatrix.needsUpdate = true;
      if (subIM.instanceColor) subIM.instanceColor.needsUpdate = true;
      subIM.computeBoundingSphere();
      subIM.frustumCulled = true;
      if (targetParent) targetParent.add(subIM);
      if (instancesRef && batchCollector) {
        batchCollector.push({ im: subIM, instances: idxs.map((idx) => instancesRef[idx]) });
      }
      out.push(subIM);
    }
  }
  return out;
}

function spawnPolyHavenProp(parent, url, name, instances, { castShadow = false, tint = 0xffffff, roughness = 0.80, overrideMaterial = null, alphaTest = 0, doubleSide = false } = {}) {
  if (!instances || instances.length === 0) return;
  const p = new Promise((resolve) => {
    _propGltfLoader.load(
      url,
      (gltf) => {
        gltf.scene.updateMatrixWorld(true);
        const meshes = [];
        gltf.scene.traverse((o) => {
          if (o.isMesh && o.geometry) meshes.push(o);
        });
        if (!meshes.length) { resolve(null); return; }
        const srcMesh = meshes[0];
        const geo = srcMesh.geometry.clone();
        if (srcMesh.matrixWorld && !srcMesh.matrixWorld.equals(new THREE.Matrix4())) {
          geo.applyMatrix4(srcMesh.matrixWorld);
        }
        if (!geo.attributes.normal) geo.computeVertexNormals();
        const rawMat = Array.isArray(srcMesh.material) ? srcMesh.material[0] : srcMesh.material;
        const mat = overrideMaterial || new THREE.MeshStandardNodeMaterial({
          color: tint,
          map: rawMat?.map || null,
          normalMap: rawMat?.normalMap || null,
          roughnessMap: rawMat?.roughnessMap || null,
          roughness,
          metalness: rawMat?.metalness ?? 0.0,
          alphaTest: alphaTest || rawMat?.alphaTest || 0,
          side: doubleSide ? THREE.DoubleSide : (rawMat?.side ?? THREE.FrontSide),
        });
        if (!overrideMaterial) mat.name = `${name}-mat`;
        const im = new THREE.InstancedMesh(geo, mat, instances.length);
        im.name = name;
        im.castShadow = castShadow;
        im.userData.castShadow = castShadow;
        im.receiveShadow = true;
        const d = new THREE.Object3D();
        for (let i = 0; i < instances.length; i++) {
          const it = instances[i];
          d.position.set(it.x, it.y, it.z);
          d.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0);
          const sx = it.sx ?? it.sc ?? 1;
          const sy = it.sy ?? it.sc ?? 1;
          const sz = it.sz ?? it.sc ?? 1;
          d.scale.set(sx, sy, sz);
          d.updateMatrix();
          im.setMatrixAt(i, d.matrix);
        }
        im.instanceMatrix.needsUpdate = true;
        const cells = partitionPropInstancedMesh(parent, im, { gridN: 3, minTotalTris: 12000, streetDetailMaxDist: 135 });
        console.log(`[props] instanced Poly Haven 3D ${name}: ${instances.length} instances (${cells.length} cell${cells.length > 1 ? 's' : ''})`);
        resolve(cells[0] || im);
      },
      undefined,
      () => resolve(null),
    );
  });
  _propModelPromises.push(p);
}

function nonIdx(g) {
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  const out = g.index ? g.toNonIndexed() : g;
  if (!out.getAttribute('normal')) out.computeVertexNormals();
  return out;
}

function boxG(w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  if (rz) g.rotateZ(rz);
  g.translate(x, y, z);
  return nonIdx(g);
}

function quadG(p0, p1, p2, p3, uv0, uv1, uv2, uv3) {
  const positions = new Float32Array([
    p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2],
    p0[0], p0[1], p0[2], p2[0], p2[1], p2[2], p3[0], p3[1], p3[2],
  ]);
  const uvs = new Float32Array([
    uv0[0], uv0[1], uv1[0], uv1[1], uv2[0], uv2[1],
    uv0[0], uv0[1], uv2[0], uv2[1], uv3[0], uv3[1],
  ]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  g.computeVertexNormals();
  return g;
}

/**
 * Build a subdivided gently sagging draped canvas canopy geometry (10x8 catenary grid + scalloped front & side valances).
 * Anchored cleanly to the 4 stall poles at (-2.3, 2.86, -1.6), (+2.3, 2.86, -1.6), (-2.3, 2.42, +1.6), (+2.3, 2.42, +1.6).
 */
function buildDrapedCanopyGeo(W = 5.2, D = 3.9, hBack = 2.94, hFront = 2.46) {
  const nx = 10, nz = 8;
  const parts = [];

  const pt = (u, v) => {
    const x = (u - 0.5) * W;
    const z = (v - 0.5) * D;
    const baseY = hBack + (hFront - hBack) * v;
    // Deep graceful AC Odyssey catenary sag in center + sculpted edge drape along unsupported spans
    const centerSag = 0.42 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
    const edgeSag = 0.13 * Math.sin(Math.PI * u) + 0.085 * Math.sin(Math.PI * v);
    // Subtle cross-drape cloth ripple
    const ripple = 0.025 * Math.sin(u * Math.PI * 3.0) * Math.sin(v * Math.PI);
    const y = baseY - centerSag - edgeSag - ripple;
    return [x, y, z];
  };

  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const u0 = i / nx, u1 = (i + 1) / nx;
      const v0 = j / nz, v1 = (j + 1) / nz;
      parts.push(quadG(
        pt(u0, v0), pt(u0, v1), pt(u1, v1), pt(u1, v0),
        [u0, v0], [u0, v1], [u1, v1], [u1, v0],
      ));
    }
  }

  // Hanging scalloped front valance (+Z edge, v = 1) + corner linen tassels
  for (let i = 0; i < nx; i++) {
    const u0 = i / nx, u1 = (i + 1) / nx;
    const pA = pt(u0, 1), pB = pt(u1, 1);
    const d0 = 0.32 + 0.07 * Math.sin(u0 * Math.PI * 5.0);
    const d1 = 0.32 + 0.07 * Math.sin(u1 * Math.PI * 5.0);
    parts.push(quadG(
      [pA[0], pA[1] - d0, pA[2] + 0.03],
      [pB[0], pB[1] - d1, pB[2] + 0.03],
      pB, pA,
      [u0, 0.99], [u1, 0.99], [u1, 0.88], [u0, 0.88],
    ));
    // Subtle hanging linen tassels at alternate valance peaks
    if (i % 2 === 0) {
      const mx = (pA[0] + pB[0]) * 0.5;
      const my = (pA[1] - d0 + pB[1] - d1) * 0.5;
      const mz = (pA[2] + pB[2]) * 0.5 + 0.04;
      parts.push(nonIdx(new THREE.ConeGeometry(0.032, 0.14, 5).translate(mx, my - 0.06, mz)));
    }
  }

  // Hanging side valances (-X and +X edges)
  for (const side of [0, 1]) {
    const uEdge = side;
    const outX = side === 0 ? -0.02 : 0.02;
    for (let j = 0; j < nz; j++) {
      const v0 = j / nz, v1 = (j + 1) / nz;
      const pA = pt(uEdge, v0), pB = pt(uEdge, v1);
      const d0 = 0.26 + 0.05 * Math.sin(v0 * Math.PI * 4.0);
      const d1 = 0.26 + 0.05 * Math.sin(v1 * Math.PI * 4.0);
      if (side === 1) {
        parts.push(quadG(
          [pB[0] + outX, pB[1] - d1, pB[2]], [pA[0] + outX, pA[1] - d0, pA[2]], pA, pB,
          [0.99, v1], [0.99, v0], [0.90, v0], [0.90, v1],
        ));
      } else {
        parts.push(quadG(
          [pA[0] + outX, pA[1] - d0, pA[2]], [pB[0] + outX, pB[1] - d1, pB[2]], pB, pA,
          [0.01, v0], [0.01, v1], [0.10, v1], [0.10, v0],
        ));
      }
    }
  }

  return mergeGeometries(parts, false);
}

/**
 * WebGPU TSL Subsurface-Translucent Woven & Bordered Linen Canvas Material for Agora market canopies & hanging textiles.
 * Features backlit Mediterranean sun-glow (dot(-sunDir, viewDir)) + gentle breeze billow + woven linen grid + Greek border stripes.
 * Multiplied automatically by InstancedMesh.instanceColor in Three.js WebGPU!
 */
function createWovenCanvasMaterial({ animateBreeze = true, sssGain = 1.0, baseTint = null } = {}) {
  const mat = new THREE.MeshStandardNodeMaterial({
    color: 0xffffff,
    roughness: 0.88,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  mat.name = animateBreeze ? 'agora-woven-canopy-sss-tsl' : 'agora-hanging-textile-sss-tsl';

  const u = uv().x;
  const v = uv().y;
  const wp = positionWorld;

  if (animateBreeze) {
    // Gentle breeze billow in the sagging canopy center, anchored tightly at the 4 pole corners
    const pinMask = sin(u.mul(3.14159)).mul(sin(v.mul(3.14159)));
    const billow = sin(time.mul(2.1).add(wp.x.mul(0.35)).add(wp.z.mul(0.35))).mul(pinMask).mul(0.068);
    mat.positionNode = positionLocal.add(vec3(float(0.0), billow, float(0.0)));
  }

  // Crisp woven linen warp/weft fabric grid + natural flax slub
  const warp = sin(u.mul(180.0)).mul(0.5).add(0.5);
  const weft = sin(v.mul(160.0)).mul(0.5).add(0.5);
  const weave = warp.mul(0.5).add(weft.mul(0.5)).sub(0.5).mul(0.085);
  const slub = mx_noise_float(wp.mul(3.2)).mul(0.5).add(0.5);

  // Authentic AC Odyssey multi-stripe gold-trimmed navy/ochre border bands along canopy hems & edges (ac_landmarks_04.jpg!)
  const frontBand1 = smoothstep(0.80, 0.82, v).mul(float(1.0).sub(smoothstep(0.85, 0.87, v)));
  const frontBand2 = smoothstep(0.89, 0.905, v).mul(float(1.0).sub(smoothstep(0.935, 0.95, v)));
  const goldHem = smoothstep(0.955, 0.968, v).mul(float(1.0).sub(smoothstep(0.985, 0.995, v)));
  const sideBand = smoothstep(0.035, 0.055, u).mul(float(1.0).sub(smoothstep(0.08, 0.10, u)))
    .add(smoothstep(0.90, 0.92, u).mul(float(1.0).sub(smoothstep(0.945, 0.965, u))));
  // Subtle alternating geometric Greek key ticks inside main border band
  const keyTick = smoothstep(0.35, 0.65, sin(u.mul(110.0)).mul(0.5).add(0.5));
  const borderMask = clamp(frontBand1.mul(float(0.65).add(keyTick.mul(0.35))).add(sideBand), 0.0, 1.0);
  const goldStripeMask = clamp(frontBand2.add(goldHem), 0.0, 1.0);

  // Thin center translucency mask + natural draped fold shading
  const thinMask = sin(u.mul(3.14159)).mul(sin(v.mul(3.14159)));
  const sagShade = float(0.86).add(thinMask.mul(0.16));

  let col = (baseTint ? color(baseTint) : vec3(1.0, 0.99, 0.96)).mul(sagShade).mul(float(0.92).add(slub.mul(0.14)).add(weave));
  const foldShade = float(0.90).add(sin(u.mul(18.0).add(v.mul(7.0))).mul(0.10));
  col = col.mul(foldShade);
  // Sun-faded mineral-dyed border bands (muted charcoal-woad & dusty ochre-flax — ZERO neon blue/gold!)
  col = mix(col, vec3(0.24, 0.26, 0.29), borderMask.mul(0.45));
  col = mix(col, vec3(0.76, 0.63, 0.42), goldStripeMask.mul(0.62));

  // Subtle matte backlit linen sun-transmission (keeps fabrics dry, sun-bleached & grounded)
  const viewDir = normalize(cameraPosition.sub(wp));
  const sunDir = SKY_UNIFORMS.sunDir;
  const backSun = pow(clamp(dot(sunDir.negate(), viewDir), 0.0, 1.0), float(2.2));
  const sunUp = clamp(sunDir.y.mul(1.8), 0.25, 1.0);
  const sssFactor = float(0.035).add(backSun.mul(0.22)).mul(sunUp).mul(float(sssGain));
  const clothThin = float(0.50).add(thinMask.mul(0.50)).mul(float(1.0).sub(borderMask.mul(0.55)));
  mat.emissiveNode = vec3(0.88, 0.72, 0.48).mul(sssFactor).mul(clothThin).mul(float(0.85).add(slub.mul(0.20)));

  mat.colorNode = col;
  mat.normalNode = bumpMap(slub.mul(0.55).add(weave.mul(6.8)), float(0.78));
  mat.roughnessNode = clamp(float(0.91).add(slub.sub(0.5).mul(0.08)), 0.86, 0.98);
  return mat;
}

/**
 * Custom TSL Attic Red-Figure & Black-Figure Painted Terracotta Band Shader for hero pottery!
 * Renders glossy Attic black slip on foot/neck/lip with warm terracotta belly frieze, Greek meander borders & painted motifs.
 */
function createAtticPaintedPotteryMaterial({ style = 'red-figure', height = 0.80 } = {}) {
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.34,
    metalness: 0.04,
  });
  mat.name = `athens-attic-${style}-pottery-tsl`;

  const hy = clamp(positionLocal.y.div(float(height)), 0.0, 1.0);
  const u = uv().x;
  const wp = positionWorld;
  const clayNoise = mx_noise_float(wp.mul(18.0)).mul(0.5).add(0.5);
  const wheelGroove = sin(hy.mul(140.0)).mul(0.5).add(0.5);

  // Decorative belly frieze band (0.24..0.72), flanked by narrow Greek key / meander borders
  const inFrieze = smoothstep(0.22, 0.25, hy).mul(float(1.0).sub(smoothstep(0.69, 0.72, hy)));
  const lowBorder = smoothstep(0.16, 0.18, hy).mul(float(1.0).sub(smoothstep(0.22, 0.24, hy)));
  const highBorder = smoothstep(0.71, 0.73, hy).mul(float(1.0).sub(smoothstep(0.77, 0.79, hy)));
  const borderBand = clamp(lowBorder.add(highBorder), 0.0, 1.0);

  // Crisp Greek key / meander & palmette frieze patterns along circumference
  const keyPat = smoothstep(0.35, 0.65, sin(u.mul(96.0)).mul(sin(hy.mul(130.0))).mul(0.5).add(0.5));
  const figureWave = smoothstep(0.32, 0.68, sin(u.mul(36.0)).mul(cos(hy.mul(18.0).sub(2.4))).mul(0.5).add(0.5));
  const rayBand = smoothstep(0.04, 0.07, hy).mul(float(1.0).sub(smoothstep(0.14, 0.16, hy)));
  const rays = smoothstep(0.42, 0.58, sin(u.mul(72.0)).mul(0.5).add(0.5));

  const atticClay = color(0xd86b3a).mul(float(0.90).add(clayNoise.mul(0.18)));
  const atticSlip = color(0x1f1a17).mul(float(0.85).add(clayNoise.mul(0.25)));
  const ochreTrim = color(0xe4a25a);

  let col;
  let slipMask;
  if (style === 'red-figure') {
    const redMask = clamp(inFrieze.mul(figureWave.mul(0.88)).add(borderBand.mul(keyPat)).add(rayBand.mul(rays)), 0.0, 1.0);
    col = mix(atticSlip, atticClay, redMask);
    col = mix(col, ochreTrim, borderBand.mul(float(1.0).sub(keyPat)).mul(0.28));
    slipMask = float(1.0).sub(redMask);
  } else {
    const blackBody = float(1.0).sub(inFrieze);
    const blackFig = inFrieze.mul(figureWave);
    slipMask = clamp(blackBody.add(blackFig).add(borderBand.mul(keyPat)), 0.0, 1.0);
    col = mix(atticClay, atticSlip, slipMask);
  }

  mat.colorNode = col;
  mat.roughnessNode = mix(float(0.44), float(0.22), slipMask).add(clayNoise.sub(0.5).mul(0.06));
  mat.normalNode = bumpMap(wheelGroove.mul(0.35).add(clayNoise.mul(0.45)), float(0.28));
  return mat;
}

/** Animated glowing charcoal forge ember bed TSL material for the Bronze-Smith / Armorer shop! */
function createForgeEmberMaterial() {
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.82,
    metalness: 0.05,
  });
  mat.name = 'athens-forge-charcoal-embers-tsl';
  const wp = positionWorld;
  const n1 = mx_noise_float(wp.mul(9.5)).mul(0.5).add(0.5);
  const pulse = sin(time.mul(3.2).add(wp.x.mul(2.4)).add(wp.z.mul(1.7))).mul(0.5).add(0.5);
  const hot = smoothstep(0.32, 0.78, n1.mul(0.75).add(pulse.mul(0.25)));
  mat.colorNode = mix(color(0x1b1715), color(0x6b220c), hot);
  mat.emissiveNode = mix(color(0xff3c08), color(0xffbe38), pow(hot, float(2.0))).mul(hot).mul(float(1.85).add(pulse.mul(0.95)));
  mat.normalNode = bumpMap(n1, float(0.75));
  return mat;
}

/** Whitewashed gypsum wood notice boards (leukomata) with crisp dark terracotta/ink Greek decree lines! */
function createLeukomataDecreeMaterial() {
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.86,
    metalness: 0.0,
  });
  mat.name = 'athens-eponymous-leukomata-tsl';
  const u = uv().x;
  const v = uv().y;
  const wp = positionWorld;
  const grain = mx_noise_float(wp.mul(10.0)).mul(0.5).add(0.5);
  // Warm wooden border frame around each gypsum tablet
  const inTablet = smoothstep(0.06, 0.09, u).mul(float(1.0).sub(smoothstep(0.91, 0.94, u)))
    .mul(smoothstep(0.06, 0.09, v)).mul(float(1.0).sub(smoothstep(0.91, 0.94, v)));
  const inMargins = smoothstep(0.12, 0.15, u).mul(float(1.0).sub(smoothstep(0.85, 0.88, u)))
    .mul(smoothstep(0.12, 0.15, v)).mul(float(1.0).sub(smoothstep(0.85, 0.88, v)));
  // Crisp horizontal rows of painted Greek letters
  const lineWave = smoothstep(0.58, 0.80, sin(v.mul(115.0)).mul(0.5).add(0.5));
  const wordBreak = smoothstep(0.24, 0.42, mx_noise_float(vec3(u.mul(20.0), v.mul(52.0), float(1.7))).mul(0.5).add(0.5));
  const inkMask = inMargins.mul(lineWave).mul(wordBreak);
  const rubricBand = smoothstep(0.78, 0.83, v).mul(float(1.0).sub(smoothstep(0.85, 0.89, v))).mul(inMargins);

  const woodFrame = color(0x6e4e32).mul(float(0.88).add(grain.mul(0.20)));
  const chalkBase = color(0xefe6d2).mul(float(0.92).add(grain.mul(0.12)));
  const charcoalInk = color(0x2d221c);
  const vermilionInk = color(0x9e3222);
  let tabletCol = mix(chalkBase, charcoalInk, inkMask.mul(0.82));
  tabletCol = mix(tabletCol, vermilionInk, rubricBand.mul(lineWave).mul(0.88));
  const col = mix(woodFrame, tabletCol, inTablet);

  mat.colorNode = col;
  mat.normalNode = bumpMap(grain.mul(0.6).add(inTablet.mul(0.4)), float(0.38));
  return mat;
}

/** Translucent aerated parabolic water jet TSL material for Classical Stone Fountain Houses (Krenai). */
function createFountainWaterJetMaterial() {
  return createFountainJetMaterial();
}

/** Crystal translucent rippling fountain basin water pool TSL material with concentric impact waves & lacy foam. */
function createFountainPoolMaterial() {
  return createBasinWaterMaterial({ mode: 'krene' });
}

/** Calm optical water surface with capillary micro-ripples & Schlick Fresnel for troughs, louteria & clay settling tanks. */
function createCalmWaterMaterial(shallowHex = 0x263b3e, deepHex = 0x152528, rough = 0.24) {
  return createCalmTroughWaterMaterial({
    shallowHex,
    deepHex,
    turbidity: rough >= 0.30 ? 0.82 : 0.0,
  });
}

/** Alpha-cutout botanical grape-leaf foliage card TSL material (ZERO N64 solid origami triangles!). */
function createGrapeVineLeafMaterial() {
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.82,
    metalness: 0.0,
    side: THREE.DoubleSide,
    alphaTest: 0.44,
  });
  mat.name = 'athens-botanical-grape-leaf-tsl';
  const u = uv().x.sub(0.5).mul(2.0);
  const v = uv().y.sub(0.5).mul(2.0);
  const wp = positionWorld;

  // Multi-lobed 5-point grapevine leaf cluster silhouette in UV space
  const r = u.mul(u).add(v.mul(v)).sqrt();
  const ang = sin(u.mul(7.5)).mul(cos(v.mul(7.5)));
  const nLeaf = mx_noise_float(vec3(u.mul(5.2).add(wp.x.mul(1.7)), wp.y.mul(2.1), v.mul(5.2).add(wp.z.mul(1.7)))).mul(0.5).add(0.5);
  const lobeR = float(0.76).add(ang.mul(0.16)).add(nLeaf.sub(0.5).mul(0.24));
  const mask = float(1.0).sub(smoothstep(lobeR.sub(0.14), lobeR.add(0.06), r));

  // Sun-dappled organic Mediterranean olive-vine greens + delicate leaf venation
  const macro = mx_noise_float(wp.mul(1.4)).mul(0.5).add(0.5);
  const vein = abs(u).mul(3.5).add(sin(v.mul(16.0).sub(abs(u).mul(8.0))).mul(0.18));
  const veinMask = float(1.0).sub(smoothstep(0.0, 0.22, vein));
  let col = mix(color(0x283d1a), color(0x4c662e), clamp(macro.mul(0.55).add(nLeaf.mul(0.45)), 0.0, 1.0));
  col = mix(col, color(0x667c3d), veinMask.mul(0.32));

  mat.colorNode = col;
  mat.opacityNode = mask;
  mat.normalNode = bumpMap(nLeaf.mul(0.6).add(veinMask.mul(0.4)), float(0.55));
  return mat;
}

/** Subtle rising translucent frankincense smoke wisps TSL material (opacity <= 0.22, zero steam-pipe look!). */
function createIncenseSmokeMaterial() {
  const mat = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  mat.name = 'athens-thymiaterion-incense-smoke-tsl';
  const u = uv().x;
  const v = uv().y;
  const wp = positionWorld;

  // Delicate curling upward drift
  const swayX = sin(time.mul(1.35).add(v.mul(5.2)).add(wp.x)).mul(v).mul(0.32);
  const swayZ = cos(time.mul(1.10).add(v.mul(4.6)).add(wp.z)).mul(v).mul(0.28);
  mat.positionNode = positionLocal.add(vec3(swayX, float(0.0), swayZ));

  // Soft wispy fBM smoke opacity strictly capped <= 0.22 so it reads as delicate incense!
  const smokeN = mx_fractal_noise_float(vec3(u.mul(3.4).add(wp.x.mul(0.2)), v.mul(4.0).sub(time.mul(0.55)), wp.z.mul(0.2))).mul(0.5).add(0.5);
  const wisp = smoothstep(0.32, 0.82, smokeN);
  const edgeFade = smoothstep(0.08, 0.42, u).mul(float(1.0).sub(smoothstep(0.58, 0.92, u)));
  const vertFade = smoothstep(0.0, 0.20, v).mul(float(1.0).sub(smoothstep(0.48, 1.0, v)));
  const alpha = clamp(wisp.mul(edgeFade).mul(vertFade).mul(0.24), 0.0, 0.22);

  mat.colorNode = mix(color(0xc8bfb2), color(0xe4ddd2), v);
  mat.opacityNode = alpha;
  return mat;
}

/** Weathered oak stave + dark iron hoop TSL material for Poly Haven Barrel_01.glb. */
function createOakBarrelMaterial() {
  const wood = getPbrSet('rough_wood', 2);
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.84,
    metalness: 0.05,
  });
  mat.name = 'athens-oak-hooped-barrel-tsl';

  const ly = positionLocal.y; // Normalized 0..0.96m barrel height
  const u = uv().x;
  const staveGroove = smoothstep(0.10, 0.35, abs(sin(u.mul(44.0))));
  const n = mx_noise_float(positionWorld.mul(6.5)).mul(0.5).add(0.5);

  // 4 crisp horizontal dark hammered-iron barrel hoops
  const band = (h) => float(1.0).sub(smoothstep(0.018, 0.032, abs(ly.sub(h))));
  const hoopMask = clamp(band(0.14).add(band(0.34)).add(band(0.62)).add(band(0.82)), 0.0, 1.0);

  const oakLight = color(0x8c6844);
  const oakDark = color(0x523a24);
  const woodGrain = texture(wood.map, uv().mul(vec2(2.0, 2.0))).rgb;
  const woodLuma = clamp(woodGrain.r.mul(0.30).add(woodGrain.g.mul(0.59)).add(woodGrain.b.mul(0.11)).div(float(0.16)), 0.72, 1.24);
  const woodCol = mix(oakDark, oakLight, clamp(staveGroove.mul(0.72).add(n.mul(0.28)), 0.0, 1.0)).mul(woodLuma);
  const ironCol = color(0x302d2a).mul(float(0.85).add(n.mul(0.30)));

  mat.colorNode = mix(woodCol, ironCol, hoopMask);
  mat.metalnessNode = mix(float(0.02), float(0.72), hoopMask);
  mat.roughnessNode = mix(float(0.86), float(0.46), hoopMask);
  mat.normalNode = bumpMap(staveGroove.mul(0.55).add(hoopMask.mul(0.85)), float(0.65));
  return mat;
}

/** Procedural woven wicker basket TSL shader. */
function createWickerMaterial() {
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.90,
    metalness: 0.0,
  });
  mat.name = 'agora-wicker-basket-tsl';

  const u = uv().x;
  const v = uv().y;
  const wp = positionWorld;
  const coils = sin(v.mul(68.0)).mul(0.5).add(0.5);
  const ribs = sin(u.mul(44.0).add(v.mul(12.0))).mul(0.5).add(0.5);
  const basketWeave = coils.mul(0.65).add(ribs.mul(0.35));
  const n = mx_noise_float(wp.mul(4.5)).mul(0.5).add(0.5);

  const strawLight = color(0xc9a468);
  const strawDark = color(0x886435);
  mat.colorNode = mix(strawDark, strawLight, clamp(basketWeave.mul(0.75).add(n.mul(0.25)), 0.0, 1.0));
  mat.normalNode = bumpMap(basketWeave, float(0.65));
  return mat;
}

/** Build a sculpted tapered woven wicker basket geometry via LatheGeometry (16-seg watertight Greek kalathos!). */
function buildWickerBasketGeo(radiusScale = 1.0, heightScale = 1.0) {
  const pts = [
    new THREE.Vector2(0.00, 0.00),
    new THREE.Vector2(0.19 * radiusScale, 0.00),
    new THREE.Vector2(0.24 * radiusScale, 0.20 * heightScale),
    new THREE.Vector2(0.30 * radiusScale, 0.44 * heightScale),
    new THREE.Vector2(0.33 * radiusScale, 0.52 * heightScale),
    new THREE.Vector2(0.31 * radiusScale, 0.56 * heightScale),
    new THREE.Vector2(0.27 * radiusScale, 0.54 * heightScale),
    new THREE.Vector2(0.24 * radiusScale, 0.44 * heightScale),
    new THREE.Vector2(0.18 * radiusScale, 0.14 * heightScale),
    new THREE.Vector2(0.00, 0.14 * heightScale),
  ];
  return nonIdx(new THREE.LatheGeometry(pts, 16));
}

/** Build a profiled Attic terracotta amphora seated solidly in a flared ring stand (hypostaton — ZERO hovering pointed toes!). */
function buildAmphoraGeo() {
  const pts = [
    new THREE.Vector2(0.00, -0.10), // buried base skirt prevents downhill slope hovering!
    new THREE.Vector2(0.17, -0.10),
    new THREE.Vector2(0.18, 0.04),  // flared terracotta ring-foot / woven stand base
    new THREE.Vector2(0.14, 0.09),
    new THREE.Vector2(0.16, 0.20),
    new THREE.Vector2(0.24, 0.44),
    new THREE.Vector2(0.23, 0.62),
    new THREE.Vector2(0.12, 0.76),
    new THREE.Vector2(0.10, 0.90),
    new THREE.Vector2(0.14, 0.96),
    new THREE.Vector2(0.10, 0.97),
    new THREE.Vector2(0.00, 0.92),
  ];
  return nonIdx(new THREE.LatheGeometry(pts, 10));
}

/** Build draped hanging textile swags & folded cloth bolts geometry for market stalls. */
function buildHangingTextilesGeo() {
  const parts = [];
  // Two gently curved hanging dyed cloth panels draped over the left side pole bar (x = -2.26)
  for (let p = 0; p < 2; p++) {
    const zc = -0.75 + p * 1.15;
    const w = 0.88, h = 1.15;
    const ny = 4;
    for (let j = 0; j < ny; j++) {
      const v0 = j / ny, v1 = (j + 1) / ny;
      const y0 = 2.46 - v0 * h, y1 = 2.46 - v1 * h;
      const sway0 = Math.sin(v0 * Math.PI) * 0.09;
      const sway1 = Math.sin(v1 * Math.PI) * 0.09;
      parts.push(quadG(
        [-2.26 + sway0, y0, zc - w * 0.5], [-2.26 + sway0, y0, zc + w * 0.5],
        [-2.26 + sway1, y1, zc + w * 0.5], [-2.26 + sway1, y1, zc - w * 0.5],
        [0, v0], [1, v0], [1, v1], [0, v1],
      ));
    }
  }
  // Folded bolts of dyed cloth stacked on the right end of the merchant counter
  parts.push(boxG(0.62, 0.14, 0.46, -1.25, 1.03, 0.42, 0, 0.08));
  parts.push(boxG(0.58, 0.13, 0.44, -1.24, 1.16, 0.42, 0, -0.05));
  parts.push(boxG(0.52, 0.12, 0.40, -1.25, 1.28, 0.43, 0, 0.12));
  return mergeGeometries(parts, false);
}

/** Build 5 specialized Classical Athenian shop archetypes (kykloi) across the Agora (V3, V4), Theatre (V6) & Dipylon (V9):
 *    0 = Attic Pottery Merchant (Kerameus) — 3-tier display shelves + Attic red/black-figure vases, pots & jugs
 *    1 = Textile & Wool Dyer Shop — tall hanging racks + sun-translucent crimson/saffron/indigo cloaks, bolts & woven rugs
 *    2 = Olive Oil, Wine & Produce Vendor — tables, iron-hooped barrels, cheese boxes, wicker produce/bread baskets, brass vessels & scales
 *    3 = Bronze-Smith / Armorer & Cobbler (Simon's Workshop!) — glowing charcoal forge, hoplite shields, Corinthian helmets, spears & stools
 *    4 = Money-Changer (Trapezites) & Scribe Stall — banking table, bronze coin trays, wax tablets, papyrus scrolls & iron-banded strongbox
 */
function buildAgoraMarketStalls(propPools) {
  const g = new THREE.Group();
  g.name = 'agora-plethousa-market';
  const rnd = mulberry32(4060930);

  // Corner guy-rope helper from pole top to ground stake
  const ropeG = (x0, y0, z0, x1, y1, z1, r = 0.018) => {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
    const len = Math.hypot(dx, dy, dz);
    const cyl = new THREE.CylinderGeometry(r, r, len, 5);
    const q = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(dx / len, dy / len, dz / len),
    );
    cyl.applyQuaternion(q);
    cyl.translate((x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5);
    return nonIdx(cyl);
  };

  // Shared 4-post awning frame base helper — weathered turned cylindrical timber poles rooted -0.35m for sloped plazas!
  const turnedPole = (px, h, pz) => [
    nonIdx(new THREE.CylinderGeometry(0.068, 0.084, h + 0.35, 6).translate(px, (h - 0.35) * 0.5, pz)),
    nonIdx(new THREE.TorusGeometry(0.088, 0.022, 4, 8).rotateX(Math.PI * 0.5).translate(px, h * 0.44, pz)),
    nonIdx(new THREE.TorusGeometry(0.082, 0.022, 4, 8).rotateX(Math.PI * 0.5).translate(px, h - 0.14, pz)),
    nonIdx(new THREE.OctahedronGeometry(0.082, 0).translate(px, h + 0.05, pz)),
  ];
  const basePosts = (w, d, hB, hF) => {
    const hw = w * 0.5, hd = d * 0.5;
    return [
      ...turnedPole(-hw, hB, -hd),
      ...turnedPole(hw, hB, -hd),
      ...turnedPole(-hw, hF, hd),
      ...turnedPole(hw, hF, hd),
      boxG(w + 0.22, 0.09, 0.09, 0, hB - 0.08, -hd),
      boxG(w + 0.22, 0.09, 0.09, 0, hF - 0.08, hd),
      boxG(0.08, 0.08, d + 0.18, -hw, (hB + hF) * 0.5 - 0.06, 0, Math.atan2(hB - hF, d)),
      boxG(0.08, 0.08, d + 0.18, hw, (hB + hF) * 0.5 - 0.06, 0, Math.atan2(hB - hF, d)),
      ropeG(-hw, hB - 0.10, -hd, -hw - 0.52, 0.02, -hd - 0.45),
      ropeG(hw, hB - 0.10, -hd, hw + 0.52, 0.02, -hd - 0.45),
      ropeG(-hw, hF - 0.10, hd, -hw - 0.52, 0.02, hd + 0.45),
      ropeG(hw, hF - 0.10, hd, hw + 0.52, 0.02, hd + 0.45),
    ];
  };

  // ---- ARCHETYPE 0: ATTIC POTTERY MERCHANT (KERAMEUS) ----
  const potteryFrameGeo = mergeGeometries([
    ...basePosts(4.6, 3.3, 2.94, 2.44),
    // 3-tier stepped wooden display shelving along back wall
    boxG(3.9, 0.10, 0.62, 0, 0.56, -1.18),
    boxG(3.9, 0.10, 0.54, 0, 1.18, -1.28),
    boxG(3.9, 0.10, 0.46, 0, 1.78, -1.36),
    boxG(0.12, 1.85, 0.58, -1.85, 0.92, -1.26),
    boxG(0.12, 1.85, 0.58, 0.0, 0.92, -1.26),
    boxG(0.12, 1.85, 0.58, 1.85, 0.92, -1.26),
    // Side low display plinth & front inspection bench
    boxG(0.75, 0.52, 2.1, -1.78, 0.26, 0.15),
    boxG(2.8, 0.10, 0.95, 0.25, 0.84, 0.65),
    boxG(0.12, 0.82, 0.84, -1.02, 0.41, 0.65),
    boxG(0.12, 0.82, 0.84, 1.52, 0.41, 0.65),
  ], false);

  // ---- ARCHETYPE 1: TEXTILE & WOOL DYER SHOP ----
  const textileFrameGeo = mergeGeometries([
    ...basePosts(4.8, 3.4, 3.04, 2.48),
    // Tall timber cloth-hanging racks (rear high rail, mid display rail, left & right cross-rails)
    boxG(4.4, 0.09, 0.09, 0, 2.55, -1.25),
    boxG(4.4, 0.09, 0.09, 0, 1.88, -0.55),
    boxG(0.12, 2.60, 0.12, -2.05, 1.30, -1.25),
    boxG(0.12, 2.60, 0.12, 2.05, 1.30, -1.25),
    boxG(0.09, 0.09, 2.9, -2.25, 2.15, 0.10),
    boxG(0.09, 0.09, 2.9, 2.25, 2.15, 0.10),
    // Low folding table & stacked dye crates
    boxG(3.2, 0.10, 1.05, 0, 0.86, 0.62),
    boxG(2.9, 0.78, 0.88, 0, 0.42, 0.62),
  ], false);

  // Draped wool cloaks, hanging bolts & wool skeins (split into 2 color layers for rich multi-dye look!)
  const makeDrapedPanel = (x0, yTop, z0, w, h, axis = 'x') => {
    const segs = [];
    const ny = 4;
    for (let j = 0; j < ny; j++) {
      const v0 = j / ny, v1 = (j + 1) / ny;
      const y0 = yTop - v0 * h, y1 = yTop - v1 * h;
      const s0 = Math.sin(v0 * Math.PI) * 0.09;
      const s1 = Math.sin(v1 * Math.PI) * 0.09;
      if (axis === 'x') {
        segs.push(quadG(
          [x0 - w * 0.5, y0, z0 + s0], [x0 + w * 0.5, y0, z0 + s0],
          [x0 + w * 0.5, y1, z0 + s1], [x0 - w * 0.5, y1, z0 + s1],
          [0, v0], [1, v0], [1, v1], [0, v1],
        ));
      } else {
        segs.push(quadG(
          [x0 + s0, y0, z0 - w * 0.5], [x0 + s0, y0, z0 + w * 0.5],
          [x0 + s1, y1, z0 + w * 0.5], [x0 + s1, y1, z0 - w * 0.5],
          [0, v0], [1, v0], [1, v1], [0, v1],
        ));
      }
    }
    return segs;
  };
  const textileDrapePrimaryGeo = mergeGeometries([
    // Rear high draped dyed woolen cloaks (crimson / saffron / indigo)
    ...makeDrapedPanel(-1.25, 2.54, -1.24, 1.05, 1.48, 'x'),
    ...makeDrapedPanel(1.18, 2.54, -1.24, 1.08, 1.42, 'x'),
    // Left side hanging cloth banner
    ...makeDrapedPanel(-2.24, 2.14, -0.35, 0.96, 1.24, 'z'),
    // Stacked folded cloth bolts on counter left
    boxG(0.68, 0.14, 0.48, -0.95, 0.98, 0.62, 0, 0.08),
    boxG(0.62, 0.13, 0.45, -0.94, 1.12, 0.62, 0, -0.06),
    boxG(0.56, 0.12, 0.42, -0.95, 1.24, 0.63, 0, 0.11),
    // Woven Greek rug laid flat in front of textile shop
    boxG(2.45, 0.04, 1.45, 0.0, 0.02, 2.15),
  ], false);
  const textileDrapeAccentGeo = mergeGeometries([
    // Center rear contrast cloak + right side hanging cloth + hanging skeins of wool!
    ...makeDrapedPanel(0.0, 2.54, -1.22, 1.12, 1.52, 'x'),
    ...makeDrapedPanel(2.24, 2.14, 0.25, 0.92, 1.18, 'z'),
    // Hanging skeins of dyed wool along mid crossbar
    ...[-1.3, -0.85, -0.4, 0.4, 0.85, 1.3].map((sx) =>
      nonIdx(new THREE.CylinderGeometry(0.065, 0.085, 0.58, 7).translate(sx, 1.58, -0.55)),
    ),
    // Folded bolts on counter right
    boxG(0.64, 0.14, 0.46, 0.88, 0.98, 0.62, 0, -0.10),
    boxG(0.58, 0.13, 0.42, 0.86, 1.11, 0.62, 0, 0.07),
  ], false);

  // ---- ARCHETYPE 2: OLIVE OIL, WINE & PRODUCE VENDOR ----
  const produceFrameGeo = mergeGeometries([
    ...basePosts(4.6, 3.3, 2.90, 2.40),
    // Merchant counter table + rear bench + stacked wooden produce crates
    boxG(3.85, 0.12, 1.22, 0, 0.92, 0.45),
    boxG(3.62, 0.78, 1.02, 0, 0.44, 0.45),
    boxG(3.2, 0.64, 0.66, 0, 0.32, -1.08),
    boxG(0.84, 0.54, 0.64, -1.62, 0.27, 1.32, 0, 0.14),
    boxG(0.74, 0.46, 0.56, -1.58, 0.77, 1.30, 0, -0.09),
    boxG(0.80, 0.52, 0.62, 1.42, 0.26, 1.28, 0, -0.18),
  ], false);

  // ---- ARCHETYPE 3: BRONZE-SMITH / ARMORER & COBBLER (SIMON'S WORKSHOP!) ----
  const armorerFrameGeo = mergeGeometries([
    ...basePosts(4.8, 3.5, 3.00, 2.46),
    // Wooden weapon & armor display rack along back-right
    boxG(2.6, 0.12, 0.55, 0.85, 0.12, -1.15),
    boxG(0.12, 1.95, 0.12, -0.35, 1.02, -1.15),
    boxG(0.12, 1.95, 0.12, 2.05, 1.02, -1.15),
    boxG(2.55, 0.10, 0.10, 0.85, 1.85, -1.15),
    boxG(2.55, 0.10, 0.10, 0.85, 1.08, -1.15),
    // Heavy oak anvil stump + tool bench + stacked wooden crates
    nonIdx(new THREE.CylinderGeometry(0.32, 0.36, 0.76, 10).translate(-0.55, 0.38, 0.55)),
    boxG(1.85, 0.12, 0.88, 1.15, 0.86, 0.48),
    boxG(1.65, 0.76, 0.72, 1.15, 0.40, 0.48),
    boxG(0.78, 0.52, 0.58, -1.82, 0.26, 1.18, 0, 0.15),
    boxG(0.68, 0.44, 0.50, -1.78, 0.74, 1.16, 0, -0.12),
    // 4 wooden spear shafts leaning in weapon rack
    ...[-0.15, 0.05, 1.68, 1.88].map((sx) =>
      nonIdx(new THREE.CylinderGeometry(0.022, 0.024, 2.35, 6).rotateX(-0.14).translate(sx, 1.16, -1.04)),
    ),
  ], false);

  // Stone charcoal forge hearth (left side of armorer shop)
  const forgeStoneGeo = mergeGeometries([
    boxG(1.22, 0.88, 1.12, -1.48, 0.44, -0.78),
    boxG(1.32, 0.14, 1.22, -1.48, 0.92, -0.78),
    // Stone wind-hood backing
    boxG(1.18, 0.78, 0.24, -1.48, 1.36, -1.24),
  ], false);
  // Glowing charcoal bed inside forge
  const forgeEmberGeo = mergeGeometries([
    nonIdx(new THREE.CylinderGeometry(0.42, 0.46, 0.16, 10).translate(-1.48, 0.98, -0.74)),
    nonIdx(new THREE.DodecahedronGeometry(0.24, 1).scale(1.6, 0.45, 1.4).translate(-1.48, 1.06, -0.74)),
  ], false);
  // Gleaming bronze hoplite shields (aspides), Corinthian helmets, spearheads & anvil!
  const armorerBronzeGeo = mergeGeometries([
    // 3 round convex hoplite shields (aspides) displayed on weapon rack
    ...[0.38, 0.88, 1.38].map((sx) =>
      nonIdx(new THREE.CylinderGeometry(0.42, 0.44, 0.09, 14).rotateX(Math.PI / 2 - 0.18).translate(sx, 1.46, -1.06)),
    ),
    ...[0.38, 0.88, 1.38].map((sx) =>
      nonIdx(new THREE.TorusGeometry(0.42, 0.032, 6, 16).rotateX(-0.18).translate(sx, 1.46, -1.02)),
    ),
    // 2 Corinthian bronze helmets displayed on counter / rack pegs
    ...[0.68, 1.32].map((hx) =>
      nonIdx(new THREE.SphereGeometry(0.16, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.72).translate(hx, 1.06, 0.48)),
    ),
    ...[0.68, 1.32].map((hx) =>
      nonIdx(new THREE.TorusGeometry(0.16, 0.032, 6, 10, Math.PI).rotateY(Math.PI / 2).translate(hx, 1.18, 0.48)),
    ),
    // 4 bronze spearheads atop shafts
    ...[-0.15, 0.05, 1.68, 1.88].map((sx) =>
      nonIdx(new THREE.ConeGeometry(0.042, 0.26, 5).rotateX(-0.14).translate(sx, 2.38, -1.21)),
    ),
    // Forged bronze anvil atop oak stump
    boxG(0.44, 0.20, 0.22, -0.55, 0.86, 0.55),
    nonIdx(new THREE.ConeGeometry(0.09, 0.24, 6).rotateZ(-Math.PI / 2).translate(-0.24, 0.90, 0.55)),
  ], false);

  // ---- ARCHETYPE 4: MONEY-CHANGER (TRAPEZITES) & SCRIBE STALL ----
  const scribeFrameGeo = mergeGeometries([
    ...basePosts(4.3, 3.1, 2.84, 2.38),
    // Neat wooden banking counter (trapeza) with raised back rim & privacy rail
    boxG(3.35, 0.11, 1.10, 0, 0.88, 0.35),
    boxG(3.15, 0.80, 0.92, 0, 0.42, 0.35),
    boxG(3.40, 0.08, 0.08, 0, 1.05, -0.18),
    // Heavy oak iron-banded strongbox tucked behind banking table
    boxG(0.92, 0.56, 0.58, -1.18, 0.28, -0.92, 0, 0.16),
    boxG(0.96, 0.08, 0.62, -1.18, 0.58, -0.92, 0, 0.16),
    // Rear scroll shelving cabinet
    boxG(1.65, 1.35, 0.44, 0.85, 0.68, -1.12),
  ], false);

  // Bronze coin trays, stacked tetradrachms, balance scale & strongbox iron bands
  const scribeBronzeGeo = mergeGeometries([
    // Two shallow bronze coin counting trays + stacked coin piles
    nonIdx(new THREE.CylinderGeometry(0.24, 0.21, 0.04, 12).translate(-0.62, 0.96, 0.42)),
    nonIdx(new THREE.CylinderGeometry(0.20, 0.18, 0.04, 12).translate(-0.08, 0.96, 0.48)),
    nonIdx(new THREE.CylinderGeometry(0.045, 0.045, 0.08, 8).translate(-0.68, 1.01, 0.40)),
    nonIdx(new THREE.CylinderGeometry(0.045, 0.045, 0.06, 8).translate(-0.56, 1.00, 0.45)),
    nonIdx(new THREE.CylinderGeometry(0.045, 0.045, 0.09, 8).translate(-0.12, 1.01, 0.46)),
    // Strongbox metal straps & clasp
    boxG(0.08, 0.62, 0.62, -1.46, 0.31, -0.92, 0, 0.16),
    boxG(0.08, 0.62, 0.62, -0.90, 0.31, -0.92, 0, 0.16),
    // Brass balance scale on right counter
    nonIdx(new THREE.CylinderGeometry(0.10, 0.13, 0.04, 8).translate(0.95, 0.96, 0.45)),
    nonIdx(new THREE.CylinderGeometry(0.020, 0.026, 0.40, 6).translate(0.95, 1.18, 0.45)),
    boxG(0.44, 0.022, 0.022, 0.95, 1.35, 0.45, 0, 0.20, 0.05),
    nonIdx(new THREE.CylinderGeometry(0.085, 0.055, 0.032, 8).translate(0.75, 1.15, 0.49)),
    nonIdx(new THREE.CylinderGeometry(0.085, 0.055, 0.032, 8).translate(1.15, 1.19, 0.41)),
  ], false);

  // Ivory wax writing tablets (diptychs) & rolled papyrus scrolls!
  const scribeIvoryGeo = mergeGeometries([
    // Open diptych wax writing tablets on banking table
    boxG(0.32, 0.03, 0.42, 0.42, 0.95, 0.36, 0, 0.18),
    boxG(0.32, 0.03, 0.42, 0.72, 0.96, 0.31, 0, 0.18, 0.12),
    // Rolled papyrus scrolls stacked on counter & standing in scroll bucket
    nonIdx(new THREE.CylinderGeometry(0.038, 0.038, 0.44, 8).rotateZ(Math.PI / 2).rotateY(0.25).translate(-1.12, 0.97, 0.38)),
    nonIdx(new THREE.CylinderGeometry(0.036, 0.036, 0.42, 8).rotateZ(Math.PI / 2).rotateY(-0.18).translate(-1.08, 0.97, 0.50)),
    nonIdx(new THREE.CylinderGeometry(0.036, 0.036, 0.42, 8).rotateZ(Math.PI / 2).rotateY(0.10).translate(-1.10, 1.03, 0.44)),
    // Upright scrolls on rear cabinet
    ...[0.42, 0.54, 0.66, 0.98, 1.12, 1.24].map((sx) =>
      nonIdx(new THREE.CylinderGeometry(0.035, 0.035, 0.36, 7).translate(sx, 1.52, -1.08)),
    ),
  ], false);

  // Brass merchant balance scale (for Produce Vendors)
  const scaleGeo = mergeGeometries([
    nonIdx(new THREE.CylinderGeometry(0.11, 0.14, 0.04, 8).translate(0.92, 1.00, 0.55)),
    nonIdx(new THREE.CylinderGeometry(0.022, 0.028, 0.42, 6).translate(0.92, 1.22, 0.55)),
    boxG(0.46, 0.024, 0.024, 0.92, 1.40, 0.55, 0, 0.22, 0.06),
    nonIdx(new THREE.CylinderGeometry(0.09, 0.06, 0.035, 8).translate(0.71, 1.19, 0.59)),
    nonIdx(new THREE.CylinderGeometry(0.09, 0.06, 0.035, 8).translate(1.13, 1.23, 0.51)),
  ], false);

  // Golden-crusted Attic round bread loaves stacked on Produce counters
  const breadGeo = mergeGeometries([
    nonIdx(new THREE.SphereGeometry(0.16, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.62).scale(1.25, 0.72, 1.15).translate(-1.02, 0.99, 0.45)),
    nonIdx(new THREE.SphereGeometry(0.15, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.62).scale(1.20, 0.70, 1.10).translate(-0.78, 0.99, 0.62)),
    nonIdx(new THREE.SphereGeometry(0.14, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.62).scale(1.22, 0.68, 1.12).translate(-0.92, 1.10, 0.52)),
  ], false);

  const canopyGeo = buildDrapedCanopyGeo(5.2, 3.9, 2.94, 2.44);
  const basketGeo = buildWickerBasketGeo();
  const amphGeo = buildAmphoraGeo();
  const produceGeo = nonIdx(new THREE.SphereGeometry(0.28, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.65));

  // ---- CURATED HERO SHOWCASE SHOPS (V4 AGORA, V6 THEATRE, V9 DIPYLON) + AGORA KYKLOI CLUSTERS ----
  const stalls = [];
  // 1. Curated V4 Agora Showcase Shops (3 dramatically distinct hero shops cleanly framed in V4 + all 5 across V3/V6/V9!)
  const curatedShops = [
    // V4 Left-Midground (+Z side): Attic Pottery Merchant (Kerameus) + vibrant Textile & Wool Dyer + Armorer/Produce!
    { x: -366.5, z: -464.0, rotY: 2.48, type: 0 },        // Attic Pottery Merchant (Kerameus) — red/black-figure vases on 3-tier shelves!
    { x: -374.5, z: -458.0, rotY: 2.28, type: 1 },        // Textile & Wool Dyer Shop — overflowing crimson/saffron/indigo cloth bolts!
    { x: -383.5, z: -454.0, rotY: 1.52, type: 3 },        // Bronze-Smith / Armorer (Simon's Workshop!) — gleaming hoplite shields & forge!
    // V4 Right-Midground (-Z side): Olive Oil/Produce Vendor & Money-Changer/Scribe facing South into V4
    { x: -364.5, z: -498.5, rotY: 0.25, type: 2 },        // Olive Oil, Wine & Produce Vendor — baskets, barrels, brass scales!
    { x: -375.0, z: -501.5, rotY: 0.20, type: 4 },        // Money-Changer (Trapezites) & Scribe — coin trays, wax tablets, scrolls!
    // V6 Theatre of Dionysus Festival Shops
    { x: 74, z: 138, rotY: 0.28, type: 2 },               // Wine & Produce Festival Vendor
    { x: 86, z: 162, rotY: Math.PI - 0.15, type: 0 },     // Attic Pottery Souvenir Merchant
    { x: 118, z: 138, rotY: -0.32, type: 1 },             // Festive Saffron/Crimson Textile Stall
    { x: 132, z: 152, rotY: -0.58, type: 4 },             // Festival Scribe & Money-Changer
    // V9 Dipylon Gate & Kerameikos (literally "Potter's Quarter"!)
    { x: -692, z: -772, rotY: 0.78, type: 0 },            // Kerameikos Master Potter's Stall #1
    { x: -746, z: -744, rotY: 0.92, type: 0 },            // Kerameikos Master Potter's Stall #2
    { x: -678, z: -788, rotY: 0.75, type: 2 },            // Dipylon Gate Provisions & Wine Vendor
    { x: -724, z: -754, rotY: 1.15, type: 3 },            // Kerameikos Bronze-Smith & Wheelwright
  ];
  stalls.push(...curatedShops);

  // 2. Market clusters (kykloi) across the open Classical Agora (V3!) — strictly keeping Panathenaic Way & V4 walkway open!
  const panathenaic = ANCIENT_ROADS.find((r) => r.id === 'panathenaic_way').pts;
  const clusters = [
    { cx: -355, cz: -446, rx: 30, rz: 20, count: 14, rot: 0.20, types: [0, 1, 2, 4] },
    { cx: -340, cz: -380, rx: 38, rz: 30, count: 24, rot: 0.05, types: [0, 1, 2, 3, 4] },
    { cx: -290, cz: -340, rx: 30, rz: 24, count: 16, rot: -0.15, types: [1, 2, 0, 4] },
    { cx: -378, cz: -335, rx: 24, rz: 18, count: 12, rot: 0.10, types: [3, 0, 2, 1] }, // SW Agora near Simon's Workshop!
  ];

  for (const c of clusters) {
    let tries = 0;
    let added = 0;
    while (added < c.count && tries < c.count * 12) {
      tries++;
      const x = c.cx + (rnd() - 0.5) * c.rx * 2;
      const z = c.cz + (rnd() - 0.5) * c.rz * 2;
      if (distToPolylineWithTangent(x, z, panathenaic).dist < 11.2) continue;
      // Keep View 4 eye-level camera foreground (-348, -478), Altar of 12 Gods (-348.6, -468.1) & V6 Agora SW Nymphaeum (-355, -408) clear!
      if (Math.hypot(x + 348, z + 478) < 22.0) continue;
      if (Math.hypot(x + 348.6, z + 468.1) < 15.0) continue;
      if (Math.hypot(x + 355, z + 408) < 22.0) continue;
      if (stalls.some((s) => Math.hypot(x - s.x, z - s.z) < 6.4)) continue;
      stalls.push({
        x,
        z,
        rotY: c.rot + (rnd() - 0.5) * 0.28,
        type: c.types[(added + Math.floor(rnd() * c.types.length)) % c.types.length],
      });
      added++;
    }
  }

  // Materials
  const timberMat = marbleMaterial({ variant: 'timber' });
  const porosMat = marbleMaterial({ variant: 'poros' });
  const canopyMat = createWovenCanvasMaterial({ animateBreeze: true, sssGain: 1.0 });
  const textileMat = createWovenCanvasMaterial({ animateBreeze: false, sssGain: 0.72 });
  const wickerMat = createWickerMaterial();
  const terracottaMat = marbleMaterial({ variant: 'terracotta' });
  const bronzeMat = bronzeMaterial();
  const forgeEmberMat = createForgeEmberMaterial();
  const produceMat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.72, metalness: 0.0 });
  const breadMat = new THREE.MeshStandardNodeMaterial({ color: 0xc58e49, roughness: 0.84, metalness: 0.0 });
  const ivoryMat = new THREE.MeshStandardNodeMaterial({ color: 0xeae0c8, roughness: 0.55, metalness: 0.0 });

  // Authentic 406 BCE sun-bleached & mineral-dyed matte woven linen canopies (ZERO electric blues or saturated game tents!):
  const canopyPalettesByType = [
    [0xc4b79f, 0x9e8b70, 0x8b5e4f, 0x626e74], // 0: Pottery — sun-bleached flax, oatmeal hemp, faded madder, dusty slate-woad
    [0x8f5b4d, 0x9d8458, 0x616c72, 0xb8a991], // 1: Textile Dyer — weathered madder, muted ochre, faded woad-slate, raw linen
    [0x6b725d, 0xb8a991, 0x9d8458, 0x8b5e4f], // 2: Olive Oil / Wine / Produce — dried olive-sage, unbleached flax, ochre, faded red
    [0x6e6a62, 0x875a4c, 0x9b8359, 0x666e5c], // 3: Bronze-Smith / Armorer — soot-weathered canvas, iron-oxide, ochre, olive
    [0x626e74, 0xc4b79f, 0x9b8359, 0x6b725d], // 4: Money-Changer / Scribe — muted civic slate, raw flax, ochre, sage
  ];
  const textilePrimaryPalette = [0x82443c, 0x45586b, 0xa88446, 0x4a6357, 0x8b4c42];
  const textileAccentPalette = [0xb38f4e, 0x4a5e70, 0x884840, 0xd4c8b4, 0x4e665a];
  const producePalette = [0x4c5d2c, 0x5c3650, 0x914438, 0xb08236, 0xb8a46a, 0x733e32];

  // Bucket stalls by archetype
  const byType = [[], [], [], [], []];
  for (const s of stalls) byType[s.type].push(s);

  const frameGeos = [potteryFrameGeo, textileFrameGeo, produceFrameGeo, armorerFrameGeo, scribeFrameGeo];
  const frameNames = ['shops-pottery-frames', 'shops-textile-frames', 'shops-produce-frames', 'shops-armorer-frames', 'shops-scribe-frames'];

  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const toWorld = (s, lx, lz) => {
    const c = Math.cos(s.rotY), sn = Math.sin(s.rotY);
    return [s.x + lx * c + lz * sn, s.z - lx * sn + lz * c];
  };

  // Shared canopies for all stalls (color-coded per shop archetype, castShadow = false for V7/V9 >= 32 FPS!)
  const canopyIM = new THREE.InstancedMesh(canopyGeo, canopyMat, stalls.length);
  canopyIM.name = 'agora-translucent-canopies';
  canopyIM.castShadow = false;
  canopyIM.userData.castShadow = false;
  canopyIM.receiveShadow = true;

  stalls.forEach((s, i) => {
    const y = propSurfaceY(s.x, s.z);
    dummy.position.set(s.x, y, s.z);
    dummy.rotation.set(0, s.rotY, 0);
    const scX = s.type === 4 ? 0.90 : s.type === 1 ? 1.04 : 1.0;
    const scZ = s.type === 4 ? 0.90 : 1.0;
    dummy.scale.set(scX, 1.0, scZ);
    dummy.updateMatrix();
    canopyIM.setMatrixAt(i, dummy.matrix);
    const pal = canopyPalettesByType[s.type];
    col.setHex(pal[Math.floor(rnd() * pal.length)]);
    canopyIM.setColorAt(i, col);
  });
  canopyIM.instanceMatrix.needsUpdate = true;
  canopyIM.instanceColor.needsUpdate = true;
  g.add(canopyIM);

  // Per-archetype frame InstancedMeshes
  for (let t = 0; t < 5; t++) {
    const list = byType[t];
    if (list.length === 0) continue;
    const im = new THREE.InstancedMesh(frameGeos[t], timberMat, list.length);
    im.name = frameNames[t];
    im.castShadow = true;
    im.receiveShadow = true;
    list.forEach((s, i) => {
      dummy.position.set(s.x, propSurfaceY(s.x, s.z), s.z);
      dummy.rotation.set(0, s.rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    });
    im.instanceMatrix.needsUpdate = true;
    g.add(im);
  }

  // ---- POPULATE ARCHETYPE 0: ATTIC POTTERY MERCHANTS (KERAMEUS) ----
  const potteryStalls = byType[0];
  if (potteryStalls.length > 0 && propPools) {
    const amphIM = new THREE.InstancedMesh(amphGeo, terracottaMat, potteryStalls.length * 4);
    amphIM.castShadow = false; amphIM.userData.castShadow = false;
    potteryStalls.forEach((s, i) => {
      const y = propSurfaceY(s.x, s.z);
      // Shelf Tier 1 (y+0.61), Tier 2 (y+1.23), Tier 3 (y+1.83) packed with varied Poly Haven Attic pottery!
      const shelfItems = [
        { pool: 'ceramicVase2', lx: -1.35, ly: 0.61, lz: -1.16, sc: 0.72 },
        { pool: 'ceramicVase3', lx: -0.55, ly: 0.61, lz: -1.16, sc: 0.68 },
        { pool: 'antiqueVases', lx: 0.35, ly: 0.61, lz: -1.16, sc: 0.66 },
        { pool: 'ceramicVase4', lx: 1.25, ly: 0.61, lz: -1.16, sc: 0.78 },
        { pool: 'smallVases', lx: -1.25, ly: 1.23, lz: -1.26, sc: 0.74 },
        { pool: 'jugs', lx: -0.45, ly: 1.23, lz: -1.26, sc: 0.88 },
        { pool: 'ceramicPot', lx: 0.35, ly: 1.23, lz: -1.26, sc: 0.90 },
        { pool: 'ceramicVase2', lx: 1.20, ly: 1.23, lz: -1.26, sc: 0.64 },
        { pool: 'jugs', lx: -1.10, ly: 1.83, lz: -1.35, sc: 0.82 },
        { pool: 'ceramicVase4', lx: 0.0, ly: 1.83, lz: -1.35, sc: 0.74 },
        { pool: 'ceramicPot', lx: 1.05, ly: 1.83, lz: -1.35, sc: 0.84 },
        // Front inspection table hero red/black-figure vases & ground display cluster!
        { pool: 'ceramicVase3', lx: -0.45, ly: 0.89, lz: 0.65, sc: 0.82 },
        { pool: 'ceramicVase2', lx: 0.35, ly: 0.89, lz: 0.68, sc: 0.78 },
        { pool: 'jugs', lx: 1.02, ly: 0.89, lz: 0.62, sc: 0.95 },
        { pool: 'antiqueVases', lx: -1.78, ly: 0.52, lz: 0.55, sc: 0.96 },
        { pool: 'ceramicVase3', lx: 1.95, ly: 0.0, lz: 0.95, sc: 1.08 },
        { pool: 'ceramicPot', lx: -1.52, ly: 0.0, lz: 1.38, sc: 1.02 },
      ];
      for (const it of shelfItems) {
        const [wx, wz] = toWorld(s, it.lx, it.lz);
        const wy = it.ly > 0.05 ? y + it.ly : propSurfaceY(wx, wz);
        propPools[it.pool].push({ x: wx, y: wy, z: wz, ry: s.rotY + rnd() * Math.PI * 2, sc: it.sc * (0.92 + rnd() * 0.16) });
      }
      // 4 terracotta amphorae flanking booth entrance & hanging from eaves
      for (let k = 0; k < 4; k++) {
        const lx = k < 2 ? 1.95 + k * 0.38 : (k === 2 ? -1.45 : 1.45);
        const lz = k < 2 ? -0.15 + k * 0.55 : 1.56;
        const [ax, az] = toWorld(s, lx, lz);
        dummy.position.set(ax, k < 2 ? propSurfaceY(ax, az) : y + 1.84, az);
        dummy.rotation.set(k < 2 ? 0 : 0.08, s.rotY + k * 1.1, k < 2 ? 0 : 0.05);
        const asc = k < 2 ? 0.88 + rnd() * 0.24 : 0.52;
        dummy.scale.set(asc, asc, asc);
        dummy.updateMatrix();
        amphIM.setMatrixAt(i * 4 + k, dummy.matrix);
      }
    });
    amphIM.instanceMatrix.needsUpdate = true;
    g.add(amphIM);
  }

  // ---- POPULATE ARCHETYPE 1: TEXTILE & WOOL DYER SHOPS ----
  const textileStalls = byType[1];
  if (textileStalls.length > 0) {
    const texPriIM = new THREE.InstancedMesh(textileDrapePrimaryGeo, textileMat, textileStalls.length);
    const texAccIM = new THREE.InstancedMesh(textileDrapeAccentGeo, textileMat, textileStalls.length);
    texPriIM.castShadow = false; texPriIM.userData.castShadow = false; texPriIM.receiveShadow = true;
    texAccIM.castShadow = false; texAccIM.userData.castShadow = false; texAccIM.receiveShadow = true;
    textileStalls.forEach((s, i) => {
      const y = propSurfaceY(s.x, s.z);
      dummy.position.set(s.x, y, s.z);
      dummy.rotation.set(0, s.rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      texPriIM.setMatrixAt(i, dummy.matrix);
      texAccIM.setMatrixAt(i, dummy.matrix);
      col.setHex(textilePrimaryPalette[i % textilePrimaryPalette.length]);
      texPriIM.setColorAt(i, col);
      col.setHex(textileAccentPalette[(i + 2) % textileAccentPalette.length]);
      texAccIM.setColorAt(i, col);
      if (propPools) {
        const [bx, bz] = toWorld(s, -1.85, 1.05);
        propPools.cheeseBoxes.push({ x: bx, y: propSurfaceY(bx, bz), z: bz, ry: s.rotY + 0.25, sc: 1.12 });
        const [px, pz] = toWorld(s, 1.85, 0.95);
        propPools.ceramicPot.push({ x: px, y: propSurfaceY(px, pz), z: pz, ry: rnd() * Math.PI * 2, sc: 1.18 });
        const [tx, tz] = toWorld(s, 0.0, 1.85);
        if (i % 2 === 0) propPools.tables.push({ x: tx, y: propSurfaceY(tx, tz), z: tz, ry: s.rotY, sc: 0.96 });
      }
    });
    texPriIM.instanceMatrix.needsUpdate = true; texPriIM.instanceColor.needsUpdate = true;
    texAccIM.instanceMatrix.needsUpdate = true; texAccIM.instanceColor.needsUpdate = true;
    g.add(texPriIM, texAccIM);
  }

  // ---- POPULATE ARCHETYPE 2: OLIVE OIL, WINE & PRODUCE VENDORS ----
  const produceStalls = byType[2];
  if (produceStalls.length > 0) {
    const scaleIM = new THREE.InstancedMesh(scaleGeo, bronzeMat, produceStalls.length);
    const breadIM = new THREE.InstancedMesh(breadGeo, breadMat, produceStalls.length);
    const basketIM = new THREE.InstancedMesh(basketGeo, wickerMat, produceStalls.length * 4);
    const produceIM = new THREE.InstancedMesh(produceGeo, produceMat, produceStalls.length * 4);
    for (const im of [scaleIM, breadIM, basketIM, produceIM]) {
      im.castShadow = false; im.userData.castShadow = false; im.receiveShadow = true;
    }
    const basketOffsets = [
      [-0.36, 0.98, 0.46, 0.85],
      [0.36, 0.98, 0.44, 0.92],
      [1.12, 0.00, 1.34, 1.14],
      [-0.65, 0.00, 1.48, 1.04],
    ];
    produceStalls.forEach((s, i) => {
      const y = propSurfaceY(s.x, s.z);
      dummy.position.set(s.x, y, s.z);
      dummy.rotation.set(0, s.rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      scaleIM.setMatrixAt(i, dummy.matrix);
      breadIM.setMatrixAt(i, dummy.matrix);

      for (let b = 0; b < 4; b++) {
        const [lx, ly, lz, sc] = basketOffsets[b];
        const [wx, wz] = toWorld(s, lx, lz);
        const wy = ly > 0.1 ? y + ly : propSurfaceY(wx, wz);
        dummy.position.set(wx, wy, wz);
        dummy.rotation.set(0, s.rotY + b * 1.1, 0);
        dummy.scale.set(sc, sc, sc);
        dummy.updateMatrix();
        basketIM.setMatrixAt(i * 4 + b, dummy.matrix);

        dummy.position.set(wx, wy + 0.44 * sc, wz);
        dummy.scale.set(sc * 1.05, sc * 0.72, sc * 1.05);
        dummy.updateMatrix();
        produceIM.setMatrixAt(i * 4 + b, dummy.matrix);
        col.setHex(producePalette[Math.floor(rnd() * producePalette.length)]);
        produceIM.setColorAt(i * 4 + b, col);
      }

      if (propPools) {
        const [bx1, bz1] = toWorld(s, -2.02, 0.72);
        propPools.barrels.push({ x: bx1, y: propSurfaceY(bx1, bz1), z: bz1, ry: rnd() * Math.PI * 2, sc: 0.90 + rnd() * 0.14 });
        const [bx2, bz2] = toWorld(s, -1.96, -0.25);
        propPools.barrels2.push({ x: bx2, y: propSurfaceY(bx2, bz2), z: bz2, ry: rnd() * Math.PI * 2, sc: 0.92 + rnd() * 0.14 });
        const [cx, cz] = toWorld(s, 0.25, 1.38);
        propPools.cheeseBoxes.push({ x: cx, y: propSurfaceY(cx, cz), z: cz, ry: s.rotY + 0.12, sc: 1.08 });
        const [bpX, bpZ] = toWorld(s, 1.48, 0.45);
        propPools.brassPots.push({ x: bpX, y: y + 0.98, z: bpZ, ry: rnd() * Math.PI * 2, sc: 0.92 });
        const [bvX, bvZ] = toWorld(s, -1.48, 0.48);
        propPools.brassVases.push({ x: bvX, y: y + 0.98, z: bvZ, ry: rnd() * Math.PI * 2, sc: 0.84 });
        if (i % 2 === 0) {
          const [tx, tz] = toWorld(s, -0.15, 2.02);
          propPools.tables.push({ x: tx, y: propSurfaceY(tx, tz), z: tz, ry: s.rotY + (rnd() - 0.5) * 0.18, sc: 0.98 });
        }
      }
    });
    scaleIM.instanceMatrix.needsUpdate = true;
    breadIM.instanceMatrix.needsUpdate = true;
    basketIM.instanceMatrix.needsUpdate = true;
    produceIM.instanceMatrix.needsUpdate = true;
    produceIM.instanceColor.needsUpdate = true;
    g.add(scaleIM, breadIM, basketIM, produceIM);
  }

  // ---- POPULATE ARCHETYPE 3: BRONZE-SMITH / ARMORER & COBBLER (SIMON'S WORKSHOP!) ----
  const armorerStalls = byType[3];
  if (armorerStalls.length > 0) {
    const forgeStoneIM = new THREE.InstancedMesh(forgeStoneGeo, porosMat, armorerStalls.length);
    const forgeEmberIM = new THREE.InstancedMesh(forgeEmberGeo, forgeEmberMat, armorerStalls.length);
    const armorerBronzeIM = new THREE.InstancedMesh(armorerBronzeGeo, bronzeMat, armorerStalls.length);
    // Even a small workshop batch can span the Agora and Dipylon.
    // Apply the same distance rule as the other street-level fixtures.
    for(const part of [forgeStoneIM,forgeEmberIM,armorerBronzeIM]){
      part.userData.streetDetailMaxDist=135;
    }
    forgeStoneIM.castShadow = true; forgeStoneIM.receiveShadow = true;
    forgeEmberIM.castShadow = false; forgeEmberIM.userData.castShadow = false;
    armorerBronzeIM.castShadow = false; armorerBronzeIM.userData.castShadow = false;
    armorerStalls.forEach((s, i) => {
      const y = propSurfaceY(s.x, s.z);
      dummy.position.set(s.x, y, s.z);
      dummy.rotation.set(0, s.rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      forgeStoneIM.setMatrixAt(i, dummy.matrix);
      forgeEmberIM.setMatrixAt(i, dummy.matrix);
      armorerBronzeIM.setMatrixAt(i, dummy.matrix);
      if (propPools) {
        const [chX, chZ] = toWorld(s, 0.35, 1.38);
        propPools.chairs.push({ x: chX, y: propSurfaceY(chX, chZ), z: chZ, ry: s.rotY + 2.4, sc: 0.96 });
        const [ch2X, ch2Z] = toWorld(s, -0.55, 1.52);
        propPools.chairs.push({ x: ch2X, y: propSurfaceY(ch2X, ch2Z), z: ch2Z, ry: s.rotY - 2.6, sc: 0.92 });
        const [qbX, qbZ] = toWorld(s, -1.98, 0.15);
        propPools.barrels2.push({ x: qbX, y: propSurfaceY(qbX, qbZ), z: qbZ, ry: rnd() * Math.PI * 2, sc: 0.92 });
        const [bpX, bpZ] = toWorld(s, 1.72, 0.45);
        propPools.brassPots.push({ x: bpX, y: y + 0.92, z: bpZ, ry: rnd() * Math.PI * 2, sc: 1.05 });
        const [t2X, t2Z] = toWorld(s, 1.85, 1.48);
        propPools.tables2.push({ x: t2X, y: propSurfaceY(t2X, t2Z), z: t2Z, ry: s.rotY - 0.18, sc: 0.94 });
      }
    });
    forgeStoneIM.instanceMatrix.needsUpdate = true;
    forgeEmberIM.instanceMatrix.needsUpdate = true;
    armorerBronzeIM.instanceMatrix.needsUpdate = true;
    g.add(forgeStoneIM, forgeEmberIM, armorerBronzeIM);
  }

  // ---- POPULATE ARCHETYPE 4: MONEY-CHANGER (TRAPEZITES) & SCRIBE STALLS ----
  const scribeStalls = byType[4];
  if (scribeStalls.length > 0) {
    const scribeBronzeIM = new THREE.InstancedMesh(scribeBronzeGeo, bronzeMat, scribeStalls.length);
    const scribeIvoryIM = new THREE.InstancedMesh(scribeIvoryGeo, ivoryMat, scribeStalls.length);
    scribeBronzeIM.castShadow = false; scribeBronzeIM.userData.castShadow = false;
    scribeIvoryIM.castShadow = false; scribeIvoryIM.userData.castShadow = false;
    scribeStalls.forEach((s, i) => {
      const y = propSurfaceY(s.x, s.z);
      dummy.position.set(s.x, y, s.z);
      dummy.rotation.set(0, s.rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      scribeBronzeIM.setMatrixAt(i, dummy.matrix);
      scribeIvoryIM.setMatrixAt(i, dummy.matrix);
      if (propPools) {
        const [chX, chZ] = toWorld(s, 0.10, -0.58);
        propPools.chairs.push({ x: chX, y: propSurfaceY(chX, chZ), z: chZ, ry: s.rotY, sc: 0.96 });
        const [t2X, t2Z] = toWorld(s, -0.05, 1.48);
        if (i % 2 === 0) propPools.tables2.push({ x: t2X, y: propSurfaceY(t2X, t2Z), z: t2Z, ry: s.rotY, sc: 0.92 });
        const [jX, jZ] = toWorld(s, 1.32, 0.35);
        propPools.jugs.push({ x: jX, y: y + 0.93, z: jZ, ry: rnd() * Math.PI * 2, sc: 0.78 });
      }
    });
    scribeBronzeIM.instanceMatrix.needsUpdate = true;
    scribeIvoryIM.instanceMatrix.needsUpdate = true;
    g.add(scribeBronzeIM, scribeIvoryIM);
  }

  return g;
}

/** Build Stables, Water Troughs & Spoked Two-Wheeled Attic Carts loaded with real Poly Haven barrels & amphorae! */
function buildGateStablesAndCarts(propPools) {
  const g = new THREE.Group();
  g.name = 'athens-gate-stables-and-carts';
  const timber = marbleMaterial({ variant: 'timber' });
  const roofMat = marbleMaterial({ variant: 'terracotta' });
  const stone = marbleMaterial({ variant: 'poros' });

  const majorGates = HISTORIC_GATES.filter((gt) => gt.major);

  // Upgraded two-wheeled Attic supply cart with true 8-spoke rimmed wooden wheels & slatted side rails!
  const buildSpokedWheel = (wx) => {
    const wParts = [];
    const rim = new THREE.TorusGeometry(0.60, 0.055, 6, 16);
    rim.rotateY(Math.PI / 2);
    rim.translate(wx, 0.62, 0);
    wParts.push(nonIdx(rim));
    const hub = new THREE.CylinderGeometry(0.11, 0.11, 0.16, 8);
    hub.rotateZ(Math.PI / 2);
    hub.translate(wx, 0.62, 0);
    wParts.push(nonIdx(hub));
    for (let sp = 0; sp < 4; sp++) {
      const a = (sp / 4) * Math.PI;
      const spoke = new THREE.BoxGeometry(0.055, 1.16, 0.055);
      spoke.rotateX(a);
      spoke.translate(wx, 0.62, 0);
      wParts.push(nonIdx(spoke));
    }
    return wParts;
  };
  const cartGeo = mergeGeometries([
    boxG(1.62, 0.16, 2.65, 0, 0.82, 0),    // cart bed planks
    boxG(0.09, 0.12, 2.62, -0.78, 1.04, 0), // left lower rail
    boxG(0.09, 0.12, 2.62, -0.78, 1.36, 0), // left upper rail
    boxG(0.09, 0.12, 2.62, 0.78, 1.04, 0),  // right lower rail
    boxG(0.09, 0.12, 2.62, 0.78, 1.36, 0),  // right upper rail
    boxG(0.08, 0.56, 0.08, -0.78, 1.16, -1.15),
    boxG(0.08, 0.56, 0.08, -0.78, 1.16, 0.0),
    boxG(0.08, 0.56, 0.08, -0.78, 1.16, 1.15),
    boxG(0.08, 0.56, 0.08, 0.78, 1.16, -1.15),
    boxG(0.08, 0.56, 0.08, 0.78, 1.16, 0.0),
    boxG(0.08, 0.56, 0.08, 0.78, 1.16, 1.15),
    boxG(1.62, 0.52, 0.09, 0, 1.14, -1.28), // back gate
    boxG(2.12, 0.12, 0.12, 0, 0.62, 0),     // axle beam
    boxG(0.10, 0.10, 2.25, -0.44, 0.88, 2.25),
    boxG(0.10, 0.10, 2.25, 0.44, 0.88, 2.25),
    ...buildSpokedWheel(-0.94),
    ...buildSpokedWheel(0.94),
  ], false);

  const carts = [];
  for (const gt of majorGates) {
    const [gx, gz] = THEMISTOCLEAN_WALL_RING[gt.idx];
    // Push ~28m inward toward city center (0, 0) from gatehouse
    const inv = 1 / (Math.hypot(gx, gz) || 1);
    const ix = gx - gx * inv * 28;
    const iz = gz - gz * inv * 28;
    const perpX = -gz * inv, perpZ = gx * inv;

    // Open-fronted timber stable shed (14 x 6m) + stone watering trough
    const sx = ix + perpX * 16, sz = iz + perpZ * 16;
    const sy = heightAt(sx, sz);
    const shed = new THREE.Group();
    shed.position.set(sx, sy, sz);
    shed.rotation.y = Math.atan2(-gx, -gz);

    const back = new THREE.Mesh(new THREE.BoxGeometry(14.0, 3.6, 0.55), stone);
    back.position.set(0, 1.8, -2.8);
    back.castShadow = true;
    shed.add(back);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.35, 6.9), roofMat);
    roof.position.set(0, 3.9, 0);
    roof.rotation.x = 0.12;
    roof.castShadow = true;
    shed.add(roof);
    for (let p = -6; p <= 6; p += 3) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.4, 0.24), timber);
      post.position.set(p, 1.7, 2.8);
      shed.add(post);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(14.2, 0.22, 0.24), timber);
    beam.position.set(0, 3.42, 2.8);
    shed.add(beam);
    const trough = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.75, 0.95), stone);
    trough.position.set(0, 0.38, 4.8);
    shed.add(trough);
    g.add(shed);

    // Park 3 Attic supply carts near each gate stable
    for (let c = 0; c < 3; c++) {
      carts.push({
        x: ix - perpX * (10 + c * 4.5),
        z: iz - perpZ * (10 + c * 4.5),
        rotY: Math.atan2(-gx, -gz) + c * 0.4,
      });
    }
  }

  // Also park supply carts right inside the Classical Agora, Kerameikos approach & Theatre terrace (Views 3, 4, 6, 9!)
  const extraCarts = [
    { x: -358, z: -468, rotY: 0.42 },  // Agora near Altar of 12 Gods (View 4!)
    { x: -348, z: -489, rotY: -1.15 }, // Agora near Royal Stoa (View 4!)
    { x: -322, z: -412, rotY: 0.85 },  // Central Agora market (View 3!)
    { x: -378, z: -352, rotY: 2.10 },  // SW Agora near Tholos (View 3!)
    { x: -292, z: -312, rotY: -0.55 }, // South Stoa I supply cart (View 3!)
    { x: -725, z: -835, rotY: 0.72 },  // Demosion Sema outside Dipylon Gate (View 9!)
    { x: -680, z: -784, rotY: 0.78 },  // Loaded supply cart passing through Dipylon Gate!
    { x: -782, z: -755, rotY: 1.45 },  // Sacred Way outside Sacred Gate (View 9!)
    { x: 64, z: 142, rotY: 0.35 },     // Theatre of Dionysus prop cart west (View 6!)
    { x: 132, z: 158, rotY: -0.68 },   // Theatre of Dionysus festival cart east (View 6!)
    // Street of the Tripods, Panathenaic Way & Industrial District loaded Attic ox-carts!
    { x: 234.5, z: -38.0, rotY: 0.15 }, // Street of the Tripods north of hero houses (clear of 01, G01 & Nikias steps!)
    { x: 238, z: -72, rotY: 0.12 },    // Street of the Tripods mid-avenue
    { x: -452, z: -268, rotY: 0.65 },  // Street of the Marble Workers workshop cart
    { x: -530, z: -135, rotY: -0.42 }, // Industrial District / Melite lane
    { x: -512, z: -612, rotY: 0.78 },  // Panathenaic Way Kerameikos trade wagon
    // Round 46 Citywide Living Carts: Shot 11 closeup, Shot 08 Agora, Shot 07 Panathenaic, Shot 06 Melite, Shot 09 Kerameikos!
    { x: -285.5, z: -382.5, rotY: -0.58 }, // Shot 11 Living Closeup supply cart
    { x: -302.5, z: -385.5, rotY:  0.65 }, // Shot 11 Agora east-lane handcart/wagon
    { x: -339.5, z: -435.5, rotY:  0.38 }, // Shot 08 Agora Market supply cart
    { x: -431.5, z: -543.5, rotY:  0.82 }, // Shot 07 Panathenaic Way merchant cart (100% clear of horse & walker lane!)
    { x: -526.0, z: -122.0, rotY: -0.68 }, // Shot 06 Melite hillside trade cart
    { x: -714.5, z: -801.5, rotY:  0.76 }, // Shot 09 Kerameikos heavy timber/marble ox-cart
  ];
  carts.push(...extraCarts);

  const cartIM = new THREE.InstancedMesh(cartGeo, timber, carts.length);
  cartIM.castShadow = false;
  cartIM.userData.castShadow = false;
  cartIM.receiveShadow = true;
  // Burlap grain sacks & stacked timber planks piled into supply carts (smooth 14x10 sacks w/ woven burlap grain!)
  const sackMat = new THREE.MeshStandardNodeMaterial({ color: 0xb69e7a, roughness: 0.94, metalness: 0.0 });
  sackMat.name = 'athens-cart-burlap-sacks-tsl';
  const skLp = positionGeometry;
  const skWeave = sin(skLp.x.mul(95.0)).mul(sin(skLp.z.mul(95.0))).mul(0.5).add(0.5);
  const skFold = mx_noise_float(skLp.mul(14.0)).mul(0.5).add(0.5);
  sackMat.colorNode = color(0xb69e7a).mul(float(0.86).add(skFold.mul(0.18)).add(skWeave.mul(0.06)));
  sackMat.normalNode = bumpMap(skFold.mul(0.65).add(skWeave.mul(0.35)), float(0.45));
  const sackGeo = mergeGeometries([
    nonIdx(new THREE.SphereGeometry(0.32, 14, 10).scale(1.25, 0.72, 0.92).translate(-0.26, 1.12, 0.56)),
    nonIdx(new THREE.SphereGeometry(0.30, 14, 10).scale(1.18, 0.70, 0.88).translate(0.28, 1.10, -0.52)),
    nonIdx(new THREE.SphereGeometry(0.26, 14, 10).scale(1.15, 0.68, 0.85).translate(-0.02, 1.38, 0.12)),
  ], false);
  const plankCargoGeo = mergeGeometries([
    boxG(0.24, 0.07, 2.35, 0.48, 0.94, 0.0, 0, 0.04),
    boxG(0.24, 0.07, 2.35, 0.48, 1.02, 0.02, 0, -0.02),
  ], false);
  const sackIM = new THREE.InstancedMesh(sackGeo, sackMat, carts.length);
  const plankIM = new THREE.InstancedMesh(plankCargoGeo, timber, carts.length);
  sackIM.castShadow = false; sackIM.userData.castShadow = false; sackIM.receiveShadow = true;
  plankIM.castShadow = false; plankIM.userData.castShadow = false; plankIM.receiveShadow = true;

  const dummy = new THREE.Object3D();
  carts.forEach((c, i) => {
    const cy = propSurfaceY(c.x, c.z);
    dummy.position.set(c.x, cy, c.z);
    dummy.rotation.set(0, c.rotY, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    cartIM.setMatrixAt(i, dummy.matrix);
    sackIM.setMatrixAt(i, dummy.matrix);
    plankIM.setMatrixAt(i, dummy.matrix);

    // Pile real Poly Haven 3D Barrels, CheeseBoxes & Attic Vases directly onto each spoked cart bed!
    if (propPools) {
      const cosR = Math.cos(c.rotY), sinR = Math.sin(c.rotY);
      const bx = c.x + (-0.28 * cosR + -0.45 * sinR);
      const bz = c.z + (-(-0.28) * sinR + -0.45 * cosR);
      (i % 2 === 0 ? propPools.barrels : propPools.barrels2).push({ x: bx, y: cy + 0.90, z: bz, ry: c.rotY + 0.4, sc: 0.74 });
      const vx = c.x + (0.34 * cosR + 0.42 * sinR);
      const vz = c.z + (-(0.34) * sinR + 0.42 * cosR);
      const vasePool = i % 3 === 0 ? propPools.antiqueVases : i % 3 === 1 ? propPools.ceramicVase2 : propPools.ceramicVase3;
      vasePool.push({ x: vx, y: cy + 0.90, z: vz, ry: c.rotY - 0.6, sc: 0.86 });
      const cx = c.x + (-0.34 * cosR + 0.48 * sinR);
      const cz = c.z + (-(-0.34) * sinR + 0.48 * cosR);
      propPools.cheeseBoxes.push({ x: cx, y: cy + 0.90, z: cz, ry: c.rotY + 0.12, sc: 0.95 });
    }
  });
  cartIM.instanceMatrix.needsUpdate = true;
  sackIM.instanceMatrix.needsUpdate = true;
  plankIM.instanceMatrix.needsUpdate = true;
  g.add(cartIM, sackIM, plankIM);

  // ---- AAA SPOKED IRON-RIMMED WOODEN HANDBARROWS WITH PLANK SIDES & IRON STRAPPING (v8_shot_100 foreground!) ----
  const forgedIronMat = new THREE.MeshStandardNodeMaterial({
    color: 0x332f2b,
    roughness: 0.48,
    metalness: 0.82,
  });
  forgedIronMat.name = 'athens-cart-forged-iron';

  // Add forged-iron tire bands & corner strapping onto the large supply carts too!
  const cartIronGeo = mergeGeometries([
    nonIdx(new THREE.TorusGeometry(0.64, 0.022, 6, 18).rotateY(Math.PI * 0.5).translate(-0.94, 0.62, 0)),
    nonIdx(new THREE.TorusGeometry(0.64, 0.022, 6, 18).rotateY(Math.PI * 0.5).translate( 0.94, 0.62, 0)),
    nonIdx(new THREE.CylinderGeometry(0.125, 0.125, 0.05, 10).rotateZ(Math.PI * 0.5).translate(-0.94, 0.62, 0)),
    nonIdx(new THREE.CylinderGeometry(0.125, 0.125, 0.05, 10).rotateZ(Math.PI * 0.5).translate( 0.94, 0.62, 0)),
    boxG(0.11, 0.58, 0.11, -0.78, 1.16, -1.26),
    boxG(0.11, 0.58, 0.11,  0.78, 1.16, -1.26),
    boxG(0.11, 0.58, 0.11, -0.78, 1.16,  1.26),
    boxG(0.11, 0.58, 0.11,  0.78, 1.16,  1.26),
  ], false);
  const cartIronIM = new THREE.InstancedMesh(cartIronGeo, forgedIronMat, carts.length);
  cartIronIM.castShadow = false; cartIronIM.userData.castShadow = false; cartIronIM.receiveShadow = true;
  carts.forEach((c, i) => {
    const cy = propSurfaceY(c.x, c.z);
    dummy.position.set(c.x, cy, c.z);
    dummy.rotation.set(0, c.rotY, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    cartIronIM.setMatrixAt(i, dummy.matrix);
  });
  cartIronIM.instanceMatrix.needsUpdate = true;
  g.add(cartIronIM);

  const barrowWoodWheel = (wx) => {
    const parts = [];
    // Thick chamfered wooden felloe rim + turned axle hub + 8 radial wooden spokes!
    const rim = new THREE.TorusGeometry(0.34, 0.036, 7, 16);
    rim.rotateY(Math.PI / 2);
    rim.translate(wx, 0.37, 0);
    parts.push(nonIdx(rim));
    const hub = new THREE.CylinderGeometry(0.075, 0.082, 0.12, 10);
    hub.rotateZ(Math.PI / 2);
    hub.translate(wx, 0.37, 0);
    parts.push(nonIdx(hub));
    for (let sp = 0; sp < 4; sp++) {
      const spk = new THREE.CylinderGeometry(0.018, 0.022, 0.64, 6);
      spk.rotateX((sp / 4) * Math.PI);
      spk.translate(wx, 0.37, 0);
      parts.push(nonIdx(spk));
    }
    return parts;
  };
  const handbarrowGeo = mergeGeometries([
    // Individual bevelled floor planks (5 planks with subtle gaps)
    boxG(0.17, 0.06, 1.44, -0.36, 0.50, 0),
    boxG(0.17, 0.06, 1.44, -0.18, 0.50, 0),
    boxG(0.17, 0.06, 1.44,  0.00, 0.50, 0),
    boxG(0.17, 0.06, 1.44,  0.18, 0.50, 0),
    boxG(0.17, 0.06, 1.44,  0.36, 0.50, 0),
    // Cross-sills & wooden axle beam
    boxG(1.22, 0.09, 0.09, 0, 0.37, 0),
    boxG(0.96, 0.07, 0.08, 0, 0.44, -0.52),
    boxG(0.96, 0.07, 0.08, 0, 0.44,  0.52),
    // Planked wooden side walls (3 slatted horizontal boards per side + corner stanchions)
    boxG(0.05, 0.10, 1.42, -0.46, 0.59, 0),
    boxG(0.05, 0.10, 1.42, -0.46, 0.71, 0),
    boxG(0.05, 0.10, 1.42, -0.46, 0.83, 0),
    boxG(0.05, 0.10, 1.42,  0.46, 0.59, 0),
    boxG(0.05, 0.10, 1.42,  0.46, 0.71, 0),
    boxG(0.05, 0.10, 1.42,  0.46, 0.83, 0),
    // Front & back plank headboards
    boxG(0.94, 0.10, 0.05, 0, 0.59, -0.70),
    boxG(0.94, 0.10, 0.05, 0, 0.71, -0.70),
    boxG(0.94, 0.10, 0.05, 0, 0.83, -0.70),
    boxG(0.94, 0.10, 0.05, 0, 0.59,  0.70),
    boxG(0.94, 0.10, 0.05, 0, 0.71,  0.70),
    // Vertical timber corner & mid stanchions
    boxG(0.07, 0.44, 0.07, -0.47, 0.69, -0.68),
    boxG(0.07, 0.44, 0.07,  0.47, 0.69, -0.68),
    boxG(0.07, 0.44, 0.07, -0.47, 0.69,  0.00),
    boxG(0.07, 0.44, 0.07,  0.47, 0.69,  0.00),
    boxG(0.07, 0.44, 0.07, -0.47, 0.69,  0.68),
    boxG(0.07, 0.44, 0.07,  0.47, 0.69,  0.68),
    // Long tapered pulling shafts & rested front support legs
    boxG(0.065, 0.065, 2.08, -0.35, 0.50, 0.72),
    boxG(0.065, 0.065, 2.08,  0.35, 0.50, 0.72),
    boxG(0.065, 0.48, 0.065, -0.35, 0.24, 0.56),
    boxG(0.065, 0.48, 0.065,  0.35, 0.24, 0.56),
    ...barrowWoodWheel(-0.56),
    ...barrowWoodWheel(0.56),
  ], false);

  // Forged iron wheel tires, hub bands, corner strapping plates & linchpins for every handbarrow!
  const handbarrowIronGeo = mergeGeometries([
    // Outer iron wheel tires
    nonIdx(new THREE.TorusGeometry(0.375, 0.015, 6, 18).rotateY(Math.PI / 2).translate(-0.56, 0.37, 0)),
    nonIdx(new THREE.TorusGeometry(0.375, 0.015, 6, 18).rotateY(Math.PI / 2).translate( 0.56, 0.37, 0)),
    // Hub iron rings & axle end-caps
    nonIdx(new THREE.CylinderGeometry(0.086, 0.086, 0.035, 10).rotateZ(Math.PI / 2).translate(-0.56, 0.37, 0)),
    nonIdx(new THREE.CylinderGeometry(0.086, 0.086, 0.035, 10).rotateZ(Math.PI / 2).translate( 0.56, 0.37, 0)),
    // Forged iron corner L-straps bracing wooden plank sides
    boxG(0.09, 0.04, 0.22, -0.47, 0.84, -0.62),
    boxG(0.09, 0.04, 0.22,  0.47, 0.84, -0.62),
    boxG(0.09, 0.04, 0.22, -0.47, 0.58, -0.62),
    boxG(0.09, 0.04, 0.22,  0.47, 0.58, -0.62),
    boxG(0.09, 0.04, 0.22, -0.47, 0.84,  0.62),
    boxG(0.09, 0.04, 0.22,  0.47, 0.84,  0.62),
    boxG(0.09, 0.38, 0.04, -0.48, 0.71,  0.00),
    boxG(0.09, 0.38, 0.04,  0.48, 0.71,  0.00),
  ], false);

  const handbarrowSpots = [
    { x: -361, z: -463, ry: 0.65 },  // V4 Agora near Pottery Merchant
    { x: -372, z: -492, ry: -0.82 }, // V4 Agora near Textile Shop
    { x: -334, z: -388, ry: 1.25 },  // V3 Central Agora
    { x: -362, z: -346, ry: -0.45 }, // V3 SW Agora
    { x: 92, z: 148, ry: 0.52 },     // V6 Theatre forecourt
    { x: 144, z: 132, ry: -0.45 },   // V6 Odeion West Portico edge
    { x: 222, z: 58, ry: 0.30 },     // Street of the Tripods corner (v8_shot_100 foreground!)
    { x: -474, z: -208, ry: 0.85 },  // Street of the Marble Workers
    { x: -702, z: -786, ry: 0.90 },  // V9 Dipylon Gate potteries
    { x: -738, z: -762, ry: 1.65 },  // V9 Sacred Gate approach
  ];
  const barrowIM = new THREE.InstancedMesh(handbarrowGeo, timber, handbarrowSpots.length);
  barrowIM.name = 'athens-wooden-handbarrows';
  barrowIM.castShadow = false; barrowIM.userData.castShadow = false; barrowIM.receiveShadow = true;
  const barrowIronIM = new THREE.InstancedMesh(handbarrowIronGeo, forgedIronMat, handbarrowSpots.length);
  barrowIronIM.name = 'athens-handbarrows-iron-strapping';
  barrowIronIM.castShadow = false; barrowIronIM.userData.castShadow = false; barrowIronIM.receiveShadow = true;

  handbarrowSpots.forEach((b, i) => {
    const by = propSurfaceY(b.x, b.z);
    dummy.position.set(b.x, by, b.z);
    dummy.rotation.set(0, b.ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    barrowIM.setMatrixAt(i, dummy.matrix);
    barrowIronIM.setMatrixAt(i, dummy.matrix);
    if (propPools) {
      // Transform cargo cleanly in cart-local space so real Poly Haven amphorae, baskets, jugs & barrels sit INSIDE the plank bed!
      const c = Math.cos(b.ry), s = Math.sin(b.ry);
      const toW = (lx, lz) => [b.x + lx * c + lz * s, b.z - lx * s + lz * c];
      const [ax, az] = toW(-0.20, -0.34);
      const [bx, bz] = toW( 0.21, -0.26);
      const [cx, cz] = toW(-0.18,  0.24);
      const [dx, dz] = toW( 0.20,  0.30);
      // Real Poly Haven Attic amphora + woven wicker harvest basket + matte terracotta pot on 01 hero cart (kills green-yellow brass bloom!) + hooped wine barrel!
      propPools.antiqueVases.push({ x: ax, y: by + 0.53, z: az, ry: b.ry + 0.4, sc: 0.86 });
      propPools.wickerBasket1.push({ x: bx, y: by + 0.53, z: bz, ry: b.ry - 0.5, sc: 0.94 });
      if (b.x === 222 && b.z === 58) {
        propPools.ceramicPot.push({ x: cx, y: by + 0.53, z: cz, ry: b.ry + 1.1, sc: 0.82 });
      } else {
        propPools.jugs.push({ x: cx, y: by + 0.53, z: cz, ry: b.ry + 1.1, sc: 0.96 });
      }
      if (i % 2 === 0) {
        propPools.barrels2.push({ x: dx, y: by + 0.53, z: dz, ry: b.ry + 0.2, sc: 0.52 });
      } else {
        propPools.wickerBasket2.push({ x: dx, y: by + 0.53, z: dz, ry: b.ry + 0.7, sc: 0.92 });
      }
    }
  });
  barrowIM.instanceMatrix.needsUpdate = true;
  barrowIronIM.instanceMatrix.needsUpdate = true;
  g.add(barrowIM, barrowIronIM);

  return g;
}

/** Build a carved Pentelic marble decree stele with triangular pediment & bronze laurel medallion (replaces bowling-pin lathe votives!). */
function buildVotiveSteleGeo() {
  return mergeGeometries([
    boxG(0.72, 1.56, 0.22, 0, 0.78, 0),       // inscribed marble stele shaft
    boxG(0.84, 0.12, 0.28, 0, 1.62, 0),       // molded cornice
    nonIdx(new THREE.ConeGeometry(0.54, 0.32, 4).rotateY(Math.PI / 4).scale(1.06, 1.0, 0.34).translate(0, 1.84, 0)), // pediment
  ], false);
}

/** Build Acropolis votive decree stelai, Agora horoi & street-corner Herms. */
function buildVotivesHermsAndAltars() {
  const g = new THREE.Group();
  g.name = 'athens-votives-herms-stelai';
  const marble = marbleMaterial({ variant: 'pentelic' });
  const bronze = bronzeMaterial();

  // Animated sacrificial brazier flame material
  const flameMat = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
  const fFlick = sin(time.mul(8.5).add(positionWorld.x.mul(1.9))).mul(0.5).add(0.5);
  flameMat.positionNode = positionLocal.add(vec3(
    sin(time.mul(6.2).add(uv().y.mul(4.5))).mul(uv().y).mul(0.08),
    fFlick.mul(uv().y).mul(0.10),
    float(0.0),
  ));
  flameMat.colorNode = mix(color(0xffe17a), color(0xff5e18), uv().y).mul(float(1.15).add(fFlick.mul(0.3)));

  // 1. Minimal Acropolis Panathenaic Way weathered stone decree stelai (cleared foreground V2 clutter!)
  const acropolisSpots = [
    [-56, -26], [-12, -34], [28, -26],
  ];
  const weatheredSteleMat = marbleMaterial({ variant: 'poros', tint: 0xc3b49d, roughness: 0.86 });
  const baseGeo = mergeGeometries([
    boxG(1.18, 0.22, 0.92, 0, 0.11, 0),
    boxG(0.94, 0.56, 0.68, 0, 0.50, 0),
    boxG(1.08, 0.14, 0.80, 0, 0.85, 0),
  ], false);
  const figGeo = buildVotiveSteleGeo();
  const baseIM = new THREE.InstancedMesh(baseGeo, weatheredSteleMat, acropolisSpots.length);
  const figIM = new THREE.InstancedMesh(figGeo, weatheredSteleMat, acropolisSpots.length);
  baseIM.castShadow = false; baseIM.userData.castShadow = false; baseIM.receiveShadow = true;
  figIM.castShadow = false; figIM.userData.castShadow = false; figIM.receiveShadow = true;

  const dummy = new THREE.Object3D();
  acropolisSpots.forEach(([x, z], i) => {
    const y = heightAt(x, z);
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, i * 0.6, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    baseIM.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, y + 0.92, z);
    dummy.updateMatrix();
    figIM.setMatrixAt(i, dummy.matrix);
  });
  g.add(baseIM, figIM);

  // 2. Street-corner Herms & Agora Horoi (carved Pentelic shafts topped by REAL CC0 `marble_bust_01.glb` busts, strictly on curbs!)
  const hermSpots = [
    [-388, -495], [-380, -492], [-372, -498], [-392, -488], // Famous Stoa of the Herms cluster NW Agora!
    [-424, -342], [-270, -295], [-348, -455], [-235, -310], // Agora boundary horoi
    [-460, -245], [-551, -108], [-210, -220], [161, -210], [25, 365], [-670, -760],
    // Additional 406 BCE neighborhood crossroads Herms (curb-aligned, NEVER blocking chariot lanes!)
    [220, 66], [242, -80], [24, -290], [-182, -330], [176, 168], [-72, 168], [-492, -166], [-358, -606],
  ];
  const hermGeo = mergeGeometries([
    boxG(0.62, 0.56, 0.56, 0, -0.08, 0), // deep plinth skirt so Herms NEVER float on hillside corners!
    boxG(0.42, 1.38, 0.36, 0, 0.89, 0),  // tapered Pentelic shaft
    boxG(0.48, 0.08, 0.42, 0, 1.58, 0),  // carved cornice collar below bust
    boxG(0.56, 0.14, 0.16, 0, 1.38, 0),  // traditional Herm shoulder bosses
  ], false);
  const hermIM = new THREE.InstancedMesh(hermGeo, marble, hermSpots.length);
  hermIM.castShadow = false;
  hermIM.userData.castShadow = false;
  hermIM.receiveShadow = true;
  const hermBusts = [];
  hermSpots.forEach(([x, z], i) => {
    const ry = i * 0.9;
    const hy = propSurfaceY(x, z);
    dummy.position.set(x, hy, z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    hermIM.setMatrixAt(i, dummy.matrix);
    hermBusts.push({ x, y: hy + 1.59, z, ry, sc: 0.72 });
  });
  hermIM.instanceMatrix.needsUpdate = true;
  hermIM.computeBoundingSphere();
  hermIM.frustumCulled = true;
  g.add(hermIM);
  spawnPolyHavenProp(g, '/external_assets/pbr/models/props/marble_bust_01.glb', 'athens-herm-carved-busts', hermBusts, {
    castShadow: false,
    overrideMaterial: marble,
  });

  // 3. Grounded bronze tripod sacrificial braziers at major sanctuaries (ZERO floating cauldrons or opaque traffic cones!)
  const emberMat = createForgeEmberMaterial();
  const smokeMat = createIncenseSmokeMaterial();
  const brazierSpots = [
    [12, -54, 0.0], [-348.6, -468.1, 0.55], [-442, -455, 0.0], [107, 152, 0.0],
  ];
  const brazierStoneGeo = mergeGeometries([
    boxG(1.18, 0.52, 1.18, 0, -0.10, 0), // buried stepped stone plinth (ZERO hovering on slopes!)
    boxG(0.92, 0.18, 0.92, 0, 0.24, 0),
  ], false);
  const brazierTripodParts = [
    nonIdx(new THREE.SphereGeometry(0.46, 12, 8, 0, Math.PI * 2, Math.PI * 0.40, Math.PI * 0.60).translate(0, 1.30, 0)),
    nonIdx(new THREE.TorusGeometry(0.46, 0.042, 6, 14).rotateX(Math.PI * 0.5).translate(0, 1.32, 0)),
  ];
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2;
    const leg = new THREE.CylinderGeometry(0.036, 0.048, 1.05, 6);
    leg.translate(Math.cos(a) * 0.28, 0.78, Math.sin(a) * 0.28);
    brazierTripodParts.push(nonIdx(leg));
  }
  const brazierBronzeGeo = mergeGeometries(brazierTripodParts, false);
  const brazierEmberGeo = nonIdx(new THREE.SphereGeometry(0.36, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55).scale(1.0, 0.42, 1.0).translate(0, 1.28, 0));
  const softFlameMat = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const flU = uv().x.sub(0.5).mul(2.0);
  const flV = uv().y;
  const flFlick = sin(time.mul(9.2).add(positionWorld.x.mul(2.1)).add(flV.mul(5.5))).mul(0.5).add(0.5);
  softFlameMat.positionNode = positionLocal.add(vec3(
    sin(time.mul(7.0).add(flV.mul(5.0))).mul(flV).mul(0.09),
    flFlick.mul(flV).mul(0.08),
    float(0.0),
  ));
  const flShape = float(1.0).sub(smoothstep(float(0.10), float(0.95).sub(flV.mul(0.72)), abs(flU)));
  const flMask = flShape.mul(smoothstep(0.0, 0.16, flV)).mul(float(1.0).sub(smoothstep(0.58, 1.0, flV)));
  softFlameMat.colorNode = mix(color(0xffdf7a), color(0xff5212), flV).mul(float(1.25).add(flFlick.mul(0.35)));
  softFlameMat.opacityNode = clamp(flMask.mul(0.78), 0.0, 0.80);

  const brazierFlameParts = [];
  const brazierSmokeParts = [];
  for (let r = 0; r < 2; r++) {
    const fp = new THREE.PlaneGeometry(0.54, 0.72, 2, 6);
    fp.rotateY((r * Math.PI) / 2 + 0.4);
    fp.translate(0, 1.66, 0);
    brazierFlameParts.push(nonIdx(fp));
    const sp = new THREE.PlaneGeometry(0.82, 2.5, 2, 8);
    sp.rotateY((r * Math.PI) / 2 + 0.8);
    sp.translate(0, 3.05, 0);
    brazierSmokeParts.push(nonIdx(sp));
  }
  const brazierFlameGeo = mergeGeometries(brazierFlameParts, false);
  const brazierSmokeGeo = mergeGeometries(brazierSmokeParts, false);
  for (const [x, z, yOff] of brazierSpots) {
    const y = propSurfaceY(x, z, yOff);
    const bg = new THREE.Group();
    bg.position.set(x, y, z);
    const ms = new THREE.Mesh(brazierStoneGeo, marble); ms.castShadow = false; ms.userData.castShadow = false; ms.receiveShadow = true;
    const mb = new THREE.Mesh(brazierBronzeGeo, bronze); mb.castShadow = false; mb.userData.castShadow = false; mb.receiveShadow = true;
    const me = new THREE.Mesh(brazierEmberGeo, emberMat); me.castShadow = false; me.userData.castShadow = false;
    const mf = new THREE.Mesh(brazierFlameGeo, softFlameMat); mf.castShadow = false; mf.userData.castShadow = false;
    const mk = new THREE.Mesh(brazierSmokeGeo, smokeMat); mk.castShadow = false; mk.userData.castShadow = false;
    bg.add(ms, mb, me, mf, mk);
    g.add(bg);
  }

  return g;
}

/**
 * Build weathered cracked limestone paving slabs, stepping stones & loose pebbles (~1,500 instances)
 * conforming tightly to local terrain slope across Acropolis, Agora, South Slope & Kerameikos!
 */
function buildWeatheredPavingAndPebbles() {
  const g = new THREE.Group();
  g.name = 'athens-weathered-paving-and-pebbles';
  const rnd = mulberry32(40607731);

  // Subtle chamfered limestone flagstone geometry (deep skirt so corners NEVER float on slopes!)
  const slabGeo = nonIdx(new THREE.BoxGeometry(1.0, 0.34, 1.0));
  // Angular weathered limestone cobble/pebble
  const pebbleGeo = nonIdx(new THREE.DodecahedronGeometry(0.24, 0));
  pebbleGeo.scale(1.25, 0.52, 0.95);

  const slabMat = new THREE.MeshStandardNodeMaterial({
    color: 0xffffff,
    roughness: 0.88,
    metalness: 0.0,
  });
  slabMat.name = 'athens-weathered-flagstone-tsl';
  const wp = positionWorld;
  const crackN = mx_noise_float(wp.mul(1.85)).mul(0.5).add(0.5);
  const grainN = mx_noise_float(wp.mul(9.5)).mul(0.5).add(0.5);
  const crackLine = smoothstep(0.46, 0.50, abs(crackN.sub(0.5)));
  slabMat.colorNode = vec3(1.0, 0.98, 0.94).mul(float(0.78).add(grainN.mul(0.22))).mul(float(0.84).add(crackLine.mul(0.16)));
  slabMat.normalNode = bumpMap(grainN.mul(0.55).add(crackLine.mul(0.45)), float(0.55));
  slabMat.roughnessNode = clamp(float(0.86).add(grainN.sub(0.5).mul(0.12)), 0.74, 0.96);

  const pebbleMat = new THREE.MeshStandardNodeMaterial({
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.0,
  });
  pebbleMat.name = 'athens-loose-pebbles-tsl';
  pebbleMat.colorNode = vec3(1.0, 0.97, 0.92).mul(float(0.82).add(grainN.mul(0.20)));

  const slabs = [];
  const pebbles = [];

  const up = new THREE.Vector3(0, 1, 0);
  const nVec = new THREE.Vector3();
  const qSlope = new THREE.Quaternion();
  const qYaw = new THREE.Quaternion();
  const P = new THREE.Vector3();
  const S = new THREE.Vector3();
  const M = new THREE.Matrix4();

  // Earthy, dusty sun-weathered Attic limestone tones that blend seamlessly into Poly Haven ground rock!
  const slabTints = [0x9e907a, 0x948570, 0xa89a82, 0x8d7f6a, 0x998b75, 0x867864];

  const pushSlab = (x, z, w, d, yaw, sink = 0.145) => {
    const y = heightAt(x, z);
    const [nx, ny, nz] = normalAt(x, z, 2.0);
    nVec.set(nx, ny, nz).normalize();
    qSlope.setFromUnitVectors(up, nVec);
    qYaw.setFromAxisAngle(up, yaw);
    qSlope.multiply(qYaw);
    P.set(x, y - sink, z);
    S.set(w, 1.0, d);
    M.compose(P, qSlope, S);
    slabs.push({ mat: M.clone(), hex: slabTints[Math.floor(rnd() * slabTints.length)] });
  };

  const pushPebble = (x, z, sc) => {
    // Cull pebbles on paved roads or inside monument/stoa footprints (kills floating boulder at (-305, -295) beside South Stoa I!)
    for (let i = 0; i < ANCIENT_ROADS.length; i++) {
      if (distToPolylineWithTangent(x, z, ANCIENT_ROADS[i].pts).dist < ANCIENT_ROADS[i].width * 0.5 + 1.2) return;
    }
    if (x > -342 && x < -252 && z > -304 && z < -274) return; // South Stoa I & steps
    if (x > -425 && x < -372 && z > -525 && z < -456) return; // Stoa of Zeus & Royal Stoa paving
    if (Math.hypot(x + 355, z + 408) < 22) return;            // Agora SW Nymphaeum
    const y = heightAt(x, z);
    P.set(x, y - 0.08 * sc, z);
    qYaw.setFromEuler(new THREE.Euler((rnd() - 0.5) * 0.25, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.25));
    S.set(sc * (0.8 + rnd() * 0.4), sc * (0.55 + rnd() * 0.35), sc * (0.8 + rnd() * 0.4));
    M.compose(P, qYaw, S);
    pebbles.push({ mat: M.clone(), hex: slabTints[Math.floor(rnd() * slabTints.length)] });
  };

  // Tight, continuous fitted flagstone apron ONLY along Stoa of Zeus & Royal Stoa steps (< 3cm seams, zero isolated domino tiles!)
  for (let gx = -391; gx <= -381; gx += 2.0) {
    for (let gz = -514; gz <= -460; gz += 2.0) {
      if (Math.hypot(gx + 348.6, gz + 468.1) < 8.5) continue;
      pushSlab(gx, gz, 1.98, 1.98, 0.18, 0.145);
    }
  }

  // 3. Small grounded weathered limestone pebbles & stone chips across natural dirt verges (ZERO giant floating boulders!)
  const pebbleZones = [
    { x0: -125, x1: 38, z0: -68, z1: 38, n: 180, sMin: 0.42, sMax: 0.88 },     // Acropolis summit
    { x0: -435, x1: -265, z0: -528, z1: -312, n: 220, sMin: 0.42, sMax: 0.92 }, // Classical Agora earth
    { x0: 35, x1: 185, z0: 75, z1: 195, n: 110, sMin: 0.45, sMax: 0.95 },       // South Slope earth
    { x0: -910, x1: -610, z0: -960, z1: -690, n: 130, sMin: 0.45, sMax: 0.95 }, // Dipylon Gate & Kerameikos
  ];
  for (const pz of pebbleZones) {
    for (let i = 0; i < pz.n; i++) {
      const x = pz.x0 + rnd() * (pz.x1 - pz.x0);
      const z = pz.z0 + rnd() * (pz.z1 - pz.z0);
      pushPebble(x, z, pz.sMin + rnd() * (pz.sMax - pz.sMin));
    }
  }

  const col = new THREE.Color();
  const slabIM = new THREE.InstancedMesh(slabGeo, slabMat, slabs.length);
  slabIM.name = 'athens-weathered-flagstones';
  slabIM.receiveShadow = true;
  slabIM.castShadow = false;
  slabIM.userData.castShadow = false;
  slabs.forEach((s, i) => {
    slabIM.setMatrixAt(i, s.mat);
    col.setHex(s.hex);
    slabIM.setColorAt(i, col);
  });
  slabIM.instanceMatrix.needsUpdate = true;
  slabIM.instanceColor.needsUpdate = true;

  const pebbleIM = new THREE.InstancedMesh(pebbleGeo, pebbleMat, pebbles.length);
  pebbleIM.name = 'athens-loose-pebbles';
  pebbleIM.receiveShadow = true;
  pebbleIM.castShadow = false;
  pebbleIM.userData.castShadow = false;
  pebbles.forEach((p, i) => {
    pebbleIM.setMatrixAt(i, p.mat);
    col.setHex(p.hex);
    pebbleIM.setColorAt(i, col);
  });
  pebbleIM.instanceMatrix.needsUpdate = true;
  pebbleIM.instanceColor.needsUpdate = true;

  g.add(slabIM, pebbleIM);
  return g;
}

/**
 * Build Living Urban & Sanctuary Civic Props:
 *   - Carved Pentelic marble civic benches (exedrai) along Stoa of Zeus, Royal Stoa, Panathenaic Way & Acropolis
 *   - Giant terracotta olive-oil pithoi & stacked wine amphora clusters
 *   - Woven Mediterranean market rugs & carpets laid flush on stone/earth
 *   - Shaded timber pergola trellises draped with grape vines
 *   - Inscribed Pentelic marble decree stelai with pediments (Royal Stoa, Acropolis, Kerameikos)
 *   - Tight street-front shop awnings & overhead shade banners along dense 406 BCE avenues!
 */
function buildUrbanCivicProps() {
  const g = new THREE.Group();
  g.name = 'athens-urban-civic-props';
  const rnd = mulberry32(40608821);

  const marble = marbleMaterial({ variant: 'pentelic' });
  const timber = marbleMaterial({ variant: 'timber' });
  const terracotta = marbleMaterial({ variant: 'terracotta' });
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();

  // ---- 1. CARVED MARBLE CIVIC BENCHES (EXEDRAI) ----
  const benchGeo = mergeGeometries([
    boxG(2.45, 0.14, 0.62, 0, 0.48, 0),       // molded marble seat slab
    boxG(2.54, 0.06, 0.68, 0, 0.54, 0),       // upper seat lip
    boxG(0.22, 0.72, 0.56, -0.96, 0.10, 0),   // left lion-paw pedestal leg (rooted -0.26m for slopes!)
    boxG(0.22, 0.72, 0.56, 0.96, 0.10, 0),    // right lion-paw pedestal leg
    boxG(0.30, 0.36, 0.64, -0.96, -0.06, 0),  // left plinth foot
    boxG(0.30, 0.36, 0.64, 0.96, -0.06, 0),   // right plinth foot
  ], false);

  const benchSpots = [
    // Stoa of Zeus Eleutherios & Royal Stoa forecourt (View 4 — where Socrates & citizens sit!)
    { x: -389, z: -492, ry: 1.75 }, { x: -387, z: -484, ry: 1.75 },
    { x: -385, z: -476, ry: 1.75 }, { x: -383, z: -468, ry: 1.75 },
    { x: -374, z: -502, ry: 1.92 }, { x: -371, z: -511, ry: 1.92 },
    // Along Agora Panathenaic Way & Altar of Twelve Gods (Views 3 & 4)
    { x: -356, z: -478, ry: 0.45 }, { x: -340, z: -460, ry: -2.4 },
    { x: -346, z: -442, ry: 0.75 }, { x: -328, z: -425, ry: 0.75 },
    { x: -312, z: -405, ry: 0.72 }, { x: -298, z: -385, ry: 0.70 },
    { x: -298, z: -302, ry: 0.05 }, { x: -282, z: -302, ry: 0.05 },
    // Acropolis Sanctuary Panathenaic Way & Parthenon Forecourt (View 2!)
    { x: -102, z: -20, ry: 0.12 }, { x: -98, z: -38, ry: -0.15 }, { x: -82, z: -22, ry: 0.15 },
    { x: -74, z: -36, ry: -0.12 }, { x: -64, z: -24, ry: 0.08 },  { x: -46, z: -24, ry: 0.06 },
    { x: -62, z: -44, ry: -0.15 }, { x: -38, z: -46, ry: -0.12 },
    { x: -18, z: -44, ry: -0.18 }, { x: 14, z: -42, ry: -0.25 },
    // Theatre of Dionysus forecourt & Odeion terrace (View 6!) & Kerameikos (View 9!)
    { x: 76, z: 138, ry: 0.25 }, { x: 88, z: 148, ry: 0.12 }, { x: 102, z: 152, ry: -0.08 },
    { x: 114, z: 144, ry: -0.22 }, { x: 126, z: 154, ry: -0.30 }, { x: 72, z: 156, ry: 0.42 },
    { x: -708, z: -815, ry: 0.78 }, { x: -692, z: -798, ry: 0.78 },
  ];
  const benchIM = new THREE.InstancedMesh(benchGeo, marble, benchSpots.length);
  benchIM.name = 'athens-civic-benches';
  benchIM.castShadow = false;
  benchIM.userData.castShadow = false;
  benchIM.receiveShadow = true;
  benchSpots.forEach((b, i) => {
    dummy.position.set(b.x, propSurfaceY(b.x, b.z), b.z);
    dummy.rotation.set(0, b.ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    benchIM.setMatrixAt(i, dummy.matrix);
  });
  benchIM.instanceMatrix.needsUpdate = true;
  g.add(benchIM);

  // ---- 2. HUMAN-SCALE TERRACOTTA OLIVE-OIL PITHOI & STACKED WINE AMPHORAE ----
  const pithosPts = [
    new THREE.Vector2(0.00, 0.00),
    new THREE.Vector2(0.11, 0.02),
    new THREE.Vector2(0.22, 0.22),
    new THREE.Vector2(0.28, 0.48),
    new THREE.Vector2(0.24, 0.68),
    new THREE.Vector2(0.14, 0.82),
    new THREE.Vector2(0.18, 0.90),
    new THREE.Vector2(0.14, 0.92),
    new THREE.Vector2(0.11, 0.80),
    new THREE.Vector2(0.00, 0.74),
  ];
  const pithosGeo = nonIdx(new THREE.LatheGeometry(pithosPts, 10));
  const amphGeo = buildAmphoraGeo();

  const pithosSpots = [];
  const extraAmphSpots = [];
  const addJarCluster = (cx, cz, nPithoi, nAmph) => {
    for (let k = 0; k < nPithoi; k++) {
      const a = (k / Math.max(1, nPithoi)) * Math.PI * 2 + rnd() * 0.6;
      const r = 0.42 + rnd() * 0.85;
      pithosSpots.push({ x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r, sc: 0.78 + rnd() * 0.22, ry: rnd() * Math.PI * 2 });
    }
    for (let k = 0; k < nAmph; k++) {
      const a = rnd() * Math.PI * 2;
      const r = 0.35 + rnd() * 1.4;
      extraAmphSpots.push({ x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r, sc: 0.76 + rnd() * 0.22, ry: rnd() * Math.PI * 2, tilt: rnd() < 0.2 ? 0.20 : 0 });
    }
  };

  // Curated clusters in Views 2, 3, 4, 6, 9 + street-front shops along dense 406 BCE avenues!
  const jarClusters = [
    // Acropolis Chalkotheke storage flank & Erechtheion/Brauroneion terrace (View 2!)
    [-76, 12, 3, 5], [-58, 10, 4, 6], [-94, 4, 2, 4], [-34, -52, 2, 4], [24, -44, 2, 4],
    // Stoa of Zeus & Royal Stoa perimeter (View 4 — tucked cleanly at edges, NOT cluttering mid-walkway!)
    [-382, -496, 2, 4], [-378, -464, 2, 4],
    [-392, -448, 2, 4], [-362, -454, 2, 4],
    // Central & South Agora market clusters (View 3!)
    [-345, -398, 4, 7], [-318, -365, 3, 6], [-292, -315, 4, 6], [-385, -342, 3, 5],
    [-424, -340, 3, 5], [-268, -296, 3, 5],
    // Theatre of Dionysus & South Slope festival forecourt (View 6!)
    [72, 134, 3, 5], [116, 138, 3, 5], [138, 128, 2, 4], [84, 158, 2, 4], [122, 162, 2, 4],
    // Dipylon & Sacred Gates Kerameikos potteries (View 9!)
    [-695, -778, 4, 7], [-745, -748, 4, 6], [-658, -752, 3, 5],
  ];
  for (const [cx, cz, np, na] of jarClusters) addJarCluster(cx, cz, np, na);

  // Pack street-front shop amphora clusters along dense arterial roads (Panathenaic Way, Marble Workers, Tripods)
  for (const rid of ['panathenaic_way', 'street_of_marble_workers', 'street_of_tripods', 'peripatos']) {
    const rd = ANCIENT_ROADS.find((r) => r.id === rid);
    if (!rd) continue;
    const runs = rd.frontages ?? rd.pts;
    for (let s = 0; s < runs.length - 1; s++) {
      const [x0, z0] = runs[s];
      const [x1, z1] = runs[s + 1];
      const segLen = Math.hypot(x1 - x0, z1 - z0);
      const nx = -(z1 - z0) / Math.max(segLen, 1e-4);
      const nz = (x1 - x0) / Math.max(segLen, 1e-4);
      const nStops = Math.max(1, Math.floor(segLen / 34));
      for (let k = 0; k < nStops; k++) {
        const t = (k + 0.3 + rnd() * 0.4) / nStops;
        const side = k % 2 === 0 ? 1 : -1;
        const d = rd.width * 0.5 + 1.6;
        addJarCluster(x0 + (x1 - x0) * t + nx * side * d, z0 + (z1 - z0) * t + nz * side * d, 1, 3);
      }
    }
  }

  const pithosIM = new THREE.InstancedMesh(pithosGeo, terracotta, pithosSpots.length);
  pithosIM.name = 'athens-terracotta-pithoi';
  pithosIM.castShadow = false;
  pithosIM.userData.castShadow = false;
  pithosIM.receiveShadow = true;
  pithosSpots.forEach((p, i) => {
    dummy.position.set(p.x, propSurfaceY(p.x, p.z, -0.02), p.z);
    dummy.rotation.set(0, p.ry, 0);
    dummy.scale.set(p.sc, p.sc, p.sc);
    dummy.updateMatrix();
    pithosIM.setMatrixAt(i, dummy.matrix);
  });
  pithosIM.instanceMatrix.needsUpdate = true;

  const extraAmphIM = new THREE.InstancedMesh(amphGeo, terracotta, extraAmphSpots.length);
  extraAmphIM.name = 'athens-street-amphorae';
  extraAmphIM.castShadow = false;
  extraAmphIM.userData.castShadow = false;
  extraAmphIM.receiveShadow = true;
  extraAmphSpots.forEach((a, i) => {
    dummy.position.set(a.x, propSurfaceY(a.x, a.z, -0.02), a.z);
    dummy.rotation.set(a.tilt, a.ry, 0);
    dummy.scale.set(a.sc, a.sc, a.sc);
    dummy.updateMatrix();
    extraAmphIM.setMatrixAt(i, dummy.matrix);
  });
  extraAmphIM.instanceMatrix.needsUpdate = true;
  g.add(pithosIM, extraAmphIM);

  // ---- 3. WOVEN MEDITERRANEAN MARKET RUGS & CARPETS (Views 3 & 4!) ----
  const rugGeo = nonIdx(new THREE.BoxGeometry(2.8, 0.04, 1.9));
  const rugMat = createWovenCanvasMaterial({ animateBreeze: false });
  rugMat.name = 'athens-woven-market-rugs-tsl';
  const rugPalette = [0x8f2d28, 0x1e4675, 0xcf9532, 0x245c50, 0xede4d0, 0x9c322c];
  const rugSpots = [
    [-376, -482, 0.18], [-370, -472, 0.35],
    [-362, -448, -0.15], [-338, -442, 0.25],
    [-352, -408, 0.05], [-344, -392, -0.18], [-332, -384, 0.22], [-324, -374, 0.08],
    [-358, -372, -0.12], [-340, -360, 0.30], [-312, -352, -0.25], [-298, -338, 0.14],
    [-366, -346, 0.18], [-378, -334, -0.10], [-318, -322, 0.06], [-288, -318, -0.20],
    // Theatre of Dionysus festival forecourt rugs (View 6!)
    [82, 146, 0.22], [108, 150, -0.18], [94, 158, 0.08],
  ];
  const rugIM = new THREE.InstancedMesh(rugGeo, rugMat, rugSpots.length);
  rugIM.name = 'athens-woven-market-rugs';
  rugIM.castShadow = false;
  rugIM.userData.castShadow = false;
  rugIM.receiveShadow = true;
  const upVec = new THREE.Vector3(0, 1, 0);
  const nV = new THREE.Vector3();
  const qS = new THREE.Quaternion();
  const qY = new THREE.Quaternion();
  rugSpots.forEach(([x, z, ry], i) => {
    const [nx, ny, nz] = normalAt(x, z, 1.8);
    nV.set(nx, ny, nz).normalize();
    qS.setFromUnitVectors(upVec, nV);
    qY.setFromAxisAngle(upVec, ry);
    qS.multiply(qY);
    dummy.position.set(x, propSurfaceY(x, z, 0.03), z);
    dummy.quaternion.copy(qS);
    dummy.scale.set(0.85 + rnd() * 0.45, 1.0, 0.85 + rnd() * 0.45);
    dummy.updateMatrix();
    rugIM.setMatrixAt(i, dummy.matrix);
    col.setHex(rugPalette[i % rugPalette.length]);
    rugIM.setColorAt(i, col);
  });
  rugIM.instanceMatrix.needsUpdate = true;
  rugIM.instanceColor.needsUpdate = true;
  g.add(rugIM);

  // ---- 4. SHADED TIMBER PERGOLA TRELLISES WITH DRAPED GRAPE VINES (Views 3, 4, 6!) ----
  const pergolaFrameGeo = mergeGeometries([
    boxG(0.18, 4.10, 0.18, -2.5, 1.20, -1.7), // posts rooted -0.85m so ZERO corners hover on slopes!
    boxG(0.18, 4.10, 0.18, 2.5, 1.20, -1.7),
    boxG(0.18, 4.10, 0.18, -2.5, 1.20, 1.7),
    boxG(0.18, 4.10, 0.18, 2.5, 1.20, 1.7),
    boxG(5.6, 0.16, 0.16, 0, 3.18, -1.7),
    boxG(5.6, 0.16, 0.16, 0, 3.18, 1.7),
    ...[-2.4, -1.6, -0.8, 0, 0.8, 1.6, 2.4].map((rx) => boxG(0.10, 0.12, 3.9, rx, 3.30, 0)),
  ], false);
  const vineParts = [];
  const pLeafRnd = mulberry32(4061842);
  // P1-4 FIX (T27): Lush dense overlapping Mediterranean grapevine canopy & trailing shaded rafter-edge drapes (`T11`, `T12`)!
  for (let vx = -2.70; vx <= 2.71; vx += 0.38) {
    for (let vz = -1.90; vz <= 1.91; vz += 0.40) {
      const edgeNorm = Math.max(Math.abs(vx) / 2.70, Math.abs(vz) / 1.90);
      if (edgeNorm > 0.86 && pLeafRnd() < 0.45) continue;
      if (pLeafRnd() < 0.10) continue;
      for (let c = 0; c < 3; c++) {
        const s = 0.60 + pLeafRnd() * 0.30;
        const card = new THREE.PlaneGeometry(s, s);
        card.rotateX(-Math.PI * 0.5 + (pLeafRnd() - 0.5) * 0.80);
        card.rotateY(pLeafRnd() * Math.PI * 2);
        card.rotateZ((pLeafRnd() - 0.5) * 0.48);
        const dropEdge = edgeNorm > 0.76 ? -0.32 * (edgeNorm - 0.72) * 3.0 : 0.0;
        card.translate(
          vx + (pLeafRnd() - 0.5) * 0.34,
          3.36 + dropEdge + (pLeafRnd() - 0.5) * 0.16,
          vz + (pLeafRnd() - 0.5) * 0.34,
        );
        vineParts.push(nonIdx(card));
      }
    }
  }
  const pergolaVineGeo = mergeGeometries(vineParts, false);
  const vineMat = createGrapeVineLeafMaterial();

  const pergolaSpots = [
    { x: -378, z: -454, ry: 0.18 }, // South of Stoa of Zeus (View 4 left!)
    { x: -358, z: -504, ry: 0.35 }, // North of Royal Stoa (View 4 right!)
    { x: -366, z: -432, ry: 0.12 }, // West Agora (View 3!)
    { x: -322, z: -348, ry: -0.20 }, // Central Agora wine terrace (View 3!)
    { x: -428, z: -332, ry: 0.72 }, // Simon the Shoemaker's shop arbor (View 3!)
    { x: -282, z: -308, ry: 0.05 }, // South Stoa I terrace (View 3!)
    { x: 64, z: 130, ry: 0.32 },    // Theatre of Dionysus wine arbor west (View 6!)
    { x: 126, z: 148, ry: -0.28 },  // Theatre of Dionysus festival arbor east (View 6!)
    { x: -712, z: -762, ry: 0.80 }, // Inside Dipylon Gate tavern pergola (View 9!)
  ];
  const pergFrameIM = new THREE.InstancedMesh(pergolaFrameGeo, timber, pergolaSpots.length);
  const pergVineIM = new THREE.InstancedMesh(pergolaVineGeo, vineMat, pergolaSpots.length);
  pergFrameIM.castShadow = false; pergFrameIM.userData.castShadow = false; pergFrameIM.receiveShadow = true;
  pergVineIM.castShadow = false; pergVineIM.userData.castShadow = false; pergVineIM.receiveShadow = true;
  pergolaSpots.forEach((p, i) => {
    dummy.position.set(p.x, propSurfaceY(p.x, p.z), p.z);
    dummy.rotation.set(0, p.ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    pergFrameIM.setMatrixAt(i, dummy.matrix);
    pergVineIM.setMatrixAt(i, dummy.matrix);
  });
  pergFrameIM.instanceMatrix.needsUpdate = true;
  pergVineIM.instanceMatrix.needsUpdate = true;
  g.add(pergFrameIM, pergVineIM);

  // ---- 5. INSCRIBED PENTELIC MARBLE DECREE STELAI WITH PEDIMENT CROWNS ----
  const steleGeo = mergeGeometries([
    boxG(0.92, 0.24, 0.56, 0, 0.12, 0),       // molded plinth base
    boxG(0.74, 1.85, 0.22, 0, 1.16, 0),       // inscribed marble shaft
    boxG(0.84, 0.12, 0.28, 0, 2.12, 0),       // architrave cornice
    nonIdx(new THREE.ConeGeometry(0.56, 0.34, 4).rotateY(Math.PI / 4).scale(1.08, 1.0, 0.36).translate(0, 2.34, 0)), // triangular pediment crown
  ], false);
  const steleSpots = [
    // Acropolis Panathenaic Way & Erechtheion/Parthenon decrees (cleared immediate V2 foreground clutter!)
    [-48, -22, 0.10], [-10, -44, 0.18], [18, -42, 0.20],
    // Royal Stoa & Stoa of Zeus (Law Codes of Solon & Athenian Decrees — View 4!)
    [-386, -500, 1.72], [-384, -494, 1.78], [-388, -474, 1.75], [-386, -464, 1.75],
    [-376, -514, 1.88], [-368, -482, 0.42], [-356, -462, -0.35], [-344, -474, 0.55],
    // Agora Metroon / Bouleuterion & South Stoa archives (View 3!)
    [-396, -418, 1.65], [-398, -406, 1.68], [-352, -342, 0.25], [-305, -298, 0.02],
    // Kerameikos Demosion Sema casualty lists & grave stelai (View 9!)
    [-695, -802, 0.78], [-712, -818, 0.78], [-730, -836, 0.78], [-748, -854, 0.78],
    [-686, -826, -2.35], [-704, -844, -2.35], [-722, -862, -2.35], [-740, -880, -2.35],
    // Theatre of Dionysus choregic decree stelai (View 6!)
    [76, 142, 0.15], [90, 154, 0.05], [106, 156, -0.12], [118, 142, -0.18], [130, 146, -0.25], [68, 152, 0.35],
  ];
  const weatheredDecreeMat = marbleMaterial({ variant: 'poros', tint: 0xc2b39c, roughness: 0.86 });
  const steleIM = new THREE.InstancedMesh(steleGeo, weatheredDecreeMat, steleSpots.length);
  steleIM.name = 'athens-decree-stelai';
  steleIM.castShadow = false;
  steleIM.userData.castShadow = false;
  steleIM.receiveShadow = true;
  const steleCol = new THREE.Color();
  const steleTints = [0xc9baa2, 0xb7a890, 0xa89b87, 0xd1c4ae, 0x9e927f];
  steleSpots.forEach(([x, z, ry], i) => {
    // Varied heights, widths, subtle antique settling lean & weathered stone tones (NO uniform white blocks in Kerameikos 12!)
    const sx = 0.82 + rnd() * 0.34;
    const sy = 0.68 + rnd() * 0.62;
    const sz = 0.84 + rnd() * 0.30;
    dummy.position.set(x, propSurfaceY(x, z), z);
    dummy.rotation.set((rnd() - 0.5) * 0.06, ry + (rnd() - 0.5) * 0.14, (rnd() - 0.5) * 0.06);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    steleIM.setMatrixAt(i, dummy.matrix);
    steleCol.setHex(steleTints[i % steleTints.length]);
    steleIM.setColorAt(i, steleCol);
  });
  steleIM.instanceMatrix.needsUpdate = true;
  if (steleIM.instanceColor) steleIM.instanceColor.needsUpdate = true;
  g.add(steleIM);

  // ---- 5b. CHOREGIC BRONZE TRIPOD MONUMENTS (Sanctuary of Dionysus & Theatre Forecourt — View 6!) ----
  const bronze = bronzeMaterial();
  const tripodBaseGeo = mergeGeometries([
    boxG(1.9, 0.32, 1.9, 0, 0.16, 0),
    boxG(1.45, 0.30, 1.45, 0, 0.47, 0),
    boxG(1.05, 1.45, 1.05, 0, 1.34, 0),
    boxG(1.22, 0.18, 1.22, 0, 2.15, 0),
  ], false);
  const tripodBronzeGeo = mergeGeometries([
    // 3 bronze tripod legs + cauldron bowl + twin ring handles
    boxG(0.08, 1.28, 0.08, 0.32, 2.84, 0.0, 0, 0, 0.14),
    boxG(0.08, 1.28, 0.08, -0.16, 2.84, 0.28, -0.12, 0, -0.08),
    boxG(0.08, 1.28, 0.08, -0.16, 2.84, -0.28, 0.12, 0, -0.08),
    nonIdx(new THREE.SphereGeometry(0.46, 10, 8, 0, Math.PI * 2, Math.PI * 0.4, Math.PI * 0.6).translate(0, 3.38, 0)),
    nonIdx(new THREE.TorusGeometry(0.16, 0.035, 6, 10).translate(0.42, 3.54, 0)),
    nonIdx(new THREE.TorusGeometry(0.16, 0.035, 6, 10).translate(-0.42, 3.54, 0)),
  ], false);
  const tripodSpots = [
    [78, 148, 0.2], [116, 152, -0.3], [134, 138, -0.5], [66, 140, 0.4],
  ];
  const triBaseIM = new THREE.InstancedMesh(tripodBaseGeo, marble, tripodSpots.length);
  const triBronzeIM = new THREE.InstancedMesh(tripodBronzeGeo, bronze, tripodSpots.length);
  triBaseIM.castShadow = true; triBaseIM.receiveShadow = true;
  triBronzeIM.castShadow = false; triBronzeIM.userData.castShadow = false;
  tripodSpots.forEach(([x, z, ry], i) => {
    dummy.position.set(x, propSurfaceY(x, z), z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    triBaseIM.setMatrixAt(i, dummy.matrix);
    triBronzeIM.setMatrixAt(i, dummy.matrix);
  });
  triBaseIM.instanceMatrix.needsUpdate = true;
  triBronzeIM.instanceMatrix.needsUpdate = true;
  g.add(triBaseIM, triBronzeIM);

  // ---- 5c. VARIED WOODEN PRODUCE CRATES & MERCHANT TABLES (V4 Agora edge & V6 forecourt!) ----
  const crateClusterGeo = mergeGeometries([
    boxG(1.35, 0.78, 0.72, 0, 0.39, 0),       // merchant wooden table/bench
    boxG(0.68, 0.46, 0.54, -0.95, 0.23, 0.18, 0, 0.22),
    boxG(0.58, 0.42, 0.48, -0.92, 0.66, 0.16, 0, -0.14),
    boxG(0.64, 0.44, 0.52, 0.92, 0.22, -0.12, 0, -0.18),
  ], false);
  const crateSpots = [
    // Theatre forecourt supply crates (removed lone V4 Agora Tetris blocks — replaced by real Poly Haven tables!)
    [82, 136, 0.22], [112, 146, -0.35],
  ];
  const crateIM = new THREE.InstancedMesh(crateClusterGeo, timber, crateSpots.length);
  crateIM.name = 'athens-wooden-crate-tables';
  crateIM.castShadow = false;
  crateIM.userData.castShadow = false;
  crateIM.receiveShadow = true;
  crateSpots.forEach(([x, z, ry], i) => {
    dummy.position.set(x, propSurfaceY(x, z), z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    crateIM.setMatrixAt(i, dummy.matrix);
  });
  crateIM.instanceMatrix.needsUpdate = true;
  g.add(crateIM);

  // ---- 6. TIGHT STREET-FRONT SHOP AWNINGS ALONG DENSE 406 BCE AVENUES ----
  // Full 4-post timber stall frame rooted -0.75m on slopes + grounded timber merchant counter & draped catenary scalloped linen canopy!
  const awningFrameGeo = mergeGeometries([
    boxG(0.11, 3.45, 0.11, -1.65, 0.98,  1.10),
    boxG(0.11, 3.45, 0.11,  1.65, 0.98,  1.10),
    boxG(0.11, 3.75, 0.11, -1.65, 1.12, -1.05),
    boxG(0.11, 3.75, 0.11,  1.65, 1.12, -1.05),
    boxG(3.45, 0.09, 0.09,  0.00, 2.66,  1.10),
    boxG(3.45, 0.09, 0.09,  0.00, 2.94, -1.05),
    boxG(0.08, 0.08, 2.25, -1.65, 2.80,  0.02, 0.13),
    boxG(0.08, 0.08, 2.25,  1.65, 2.80,  0.02, 0.13),
    // Grounded timber shop counter & plank apron (so NO streetfront awning ever reads as a bare empty 4-stick frame!)
    boxG(2.75, 0.10, 0.86,  0.00, 0.88,  0.18),
    boxG(2.58, 0.72, 0.08,  0.00, 0.46,  0.56),
    boxG(0.12, 1.48, 0.78, -1.24, 0.12,  0.18),
    boxG(0.12, 1.48, 0.78,  1.24, 0.12,  0.18),
  ], false);
  const awningCanopyGeo = buildDrapedCanopyGeo(3.65, 2.40, 2.98, 2.68);
  const awningMat = createWovenCanvasMaterial({ animateBreeze: true });
  const awningSpots = [];
  for (const rid of ['panathenaic_way', 'street_of_marble_workers', 'street_of_tripods', 'peripatos']) {
    const rd = ANCIENT_ROADS.find((r) => r.id === rid);
    if (!rd) continue;
    const runs = rd.frontages ?? rd.pts;
    for (let s = 0; s < runs.length - 1; s++) {
      const [x0, z0] = runs[s];
      const [x1, z1] = runs[s + 1];
      const dx = x1 - x0, dz = z1 - z0;
      const segLen = Math.hypot(dx, dz);
      const nx = -dz / Math.max(segLen, 1e-4);
      const nz = dx / Math.max(segLen, 1e-4);
      const nAwn = Math.max(1, Math.floor(segLen / 30));
      for (let k = 0; k < nAwn; k++) {
        const t = (k + 0.25 + rnd() * 0.5) / nAwn;
        const side = (s + k) % 2 === 0 ? 1 : -1;
        const wx = x0 + dx * t + nx * side * (rd.width * 0.5 + 2.6);
        const wz = z0 + dz * t + nz * side * (rd.width * 0.5 + 2.6);
        // Keep Acropolis summit, Peripatos/Tripods hero doorways & stairs, Melite G03 lane, Eridanos/Ilissos streams, Shot 05/06/07 sightlines & monuments clear!
        if (Math.hypot(wx + 26, wz + 18) < 150) continue;
        if (wx > 160 && wx < 248 && wz > -36 && wz < 98) continue; // Keep all 8 Tripods hero doorways & stairs 100% clear!
        if (Math.hypot(wx + 546, wz + 112) < 32) continue; // Keep G03 Melite steep lane & stairs 100% clear of bare awnings!
        if (Math.hypot(wx - 158, wz + 222) < 18) continue; // Keep Shot 05 Kydathenaion foreground clear!
        if (Math.hypot(wx + 455, wz + 558) < 28) continue; // Keep Shot 07 Panathenaic/Eridanos crossing clear!
        if (distToPolylineWithTangent(wx, wz, ANCIENT_STREAMS.eridanos.pts).dist < 9.5) continue;
        if (distToPolylineWithTangent(wx, wz, ANCIENT_STREAMS.ilissos.pts).dist < 11.0) continue;
        if (Math.hypot(wx + 348, wz + 478) < 36) continue;
        if (Math.hypot(wx + 378, wz + 468) < 16) continue;
        if (Math.hypot(wx + 382, wz + 444) < 16) continue;
        if (Math.hypot(wx + 348.6, wz + 468.1) < 16) continue;
        let nearMon = false;
        for (const m of Object.values(MONUMENTS_406BCE)) {
          if (Math.hypot(wx - m.enu[0], wz - m.enu[1]) < 16) { nearMon = true; break; }
        }
        if (nearMon) continue;
        awningSpots.push({ x: wx, z: wz, ry: Math.atan2(-nx * side, -nz * side) });
      }
    }
  }
  if (awningSpots.length > 0) {
    const awningFrameIM = new THREE.InstancedMesh(awningFrameGeo, timber, awningSpots.length);
    const awningIM = new THREE.InstancedMesh(awningCanopyGeo, awningMat, awningSpots.length);
    awningFrameIM.name = 'athens-streetfront-awning-frames';
    awningIM.name = 'athens-streetfront-awnings';
    awningFrameIM.castShadow = false; awningFrameIM.userData.castShadow = false; awningFrameIM.receiveShadow = true;
    awningIM.castShadow = false; awningIM.userData.castShadow = false; awningIM.receiveShadow = true;
    awningSpots.forEach((a, i) => {
      dummy.position.set(a.x, propSurfaceY(a.x, a.z), a.z);
      dummy.rotation.set(0, a.ry, 0);
      dummy.scale.set(0.9 + rnd() * 0.25, 1.0, 0.9 + rnd() * 0.20);
      dummy.updateMatrix();
      awningFrameIM.setMatrixAt(i, dummy.matrix);
      awningIM.setMatrixAt(i, dummy.matrix);
      col.setHex(rugPalette[i % rugPalette.length]);
      awningIM.setColorAt(i, col);
    });
    awningFrameIM.instanceMatrix.needsUpdate = true;
    awningIM.instanceMatrix.needsUpdate = true;
    awningIM.instanceColor.needsUpdate = true;
    awningFrameIM.computeBoundingSphere(); awningFrameIM.frustumCulled = true;
    awningIM.computeBoundingSphere(); awningIM.frustumCulled = true;
    g.add(awningFrameIM, awningIM);
  }

  return g;
}

/**
 * Build AAA Agora Plaza Edge Architecture (V4) & Sanctuary Details (V2, V4, V6, V9):
 *   - Bevelled limestone curbstones, stepped transition blocks & carved rainwater drainage gutter (V4)
 *   - Inscribed Marble Boundary Stone (Horos) & Stone Public Wellhead with Timber A-frame + Bronze Pulley (V4)
 *   - Carved Marble Water Basins (Perirrhanteria) with reflective water bowls (V2, V4, V6, V9)
 *   - Stone Votive Altars draped with Festive Floral Garlands (V2, V4, V6, V9)
 *   - Stacked Marble Construction Column Drums & Masons' Ashlar Blocks at minor sanctuary edges (V2, V6)
 */
function buildAgoraPlazaEdgeAndSanctuaryProps(propPools) {
  const g = new THREE.Group();
  g.name = 'athens-plaza-edge-and-sanctuary-props';
  const rnd = mulberry32(40605591);

  const marble = marbleMaterial({ variant: 'pentelic' });
  const poros = marbleMaterial({ variant: 'poros' });
  const timber = marbleMaterial({ variant: 'timber' });
  const bronze = bronzeMaterial();
  const dummy = new THREE.Object3D();

  // ---- 1. BEVELLED LIMESTONE CURBSTONES, STEPPED TRANSITION BLOCKS & CARVED DRAINAGE GUTTER (V4) ----
  const curbGeo = mergeGeometries([
    // Main bevelled limestone curbstone block
    boxG(0.62, 0.44, 1.94, 0, 0.04, 0),
    boxG(0.50, 0.10, 1.92, 0, 0.28, 0),
    // Stepped transition apron block on plaza side
    boxG(0.46, 0.24, 1.90, 0.50, -0.06, 0),
    // Recessed carved stone drainage gutter lip on outer road side
    boxG(0.14, 0.22, 1.94, -0.58, -0.08, 0),
    boxG(0.36, 0.12, 1.94, -0.44, -0.14, 0),
  ], false);

  const curbSpots = [];
  // Continuous flush bevelled curb + gutter bordering the Stoa of Zeus / Royal Stoa apron (zero Jenga gaps!)
  for (let gz = -514; gz <= -460; gz += 1.88) {
    if (Math.hypot(-380 + 348.6, gz + 468.1) < 8.5) continue;
    curbSpots.push({ x: -380.2, z: gz, ry: 0.16 });
  }
  // Single continuous flush bevelled limestone curb coping cap sealing the V4 front-right Panathenaic apron edge!
  {
    const x0 = -362.5, z0 = -492.0, x1 = -345.0, z1 = -468.8;
    const dx = x1 - x0, dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    const yaw = Math.atan2(dx, dz);
    const y0 = heightAt(x0, z0), y1 = heightAt(x1, z1);
    const pitch = -Math.atan2(y1 - y0, len);
    const capGeo = mergeGeometries([
      boxG(0.64, 0.62, len, 0, -0.14, 0),
      boxG(0.52, 0.10, len, 0, 0.20, 0),
    ], false);
    const capMesh = new THREE.Mesh(capGeo, poros);
    capMesh.name = 'agora-v4-flush-curb-cap';
    capMesh.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5 + 0.08, (z0 + z1) * 0.5);
    capMesh.rotation.set(pitch, yaw, 0, 'YXZ');
    capMesh.castShadow = false;
    capMesh.userData.castShadow = false;
    capMesh.receiveShadow = true;
    g.add(capMesh);
  }
  const curbIM = new THREE.InstancedMesh(curbGeo, poros, curbSpots.length);
  curbIM.name = 'agora-bevelled-curbstones-gutter';
  curbIM.castShadow = false;
  curbIM.userData.castShadow = false;
  curbIM.receiveShadow = true;
  curbSpots.forEach((c, i) => {
    dummy.position.set(c.x, heightAt(c.x, c.z), c.z);
    dummy.rotation.set(0, c.ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    curbIM.setMatrixAt(i, dummy.matrix);
  });
  curbIM.instanceMatrix.needsUpdate = true;
  g.add(curbIM);

  // ---- 2. STONE PUBLIC WELLHEAD (PHREAR) WITH TIMBER A-FRAME & BRONZE PULLEY (V4 Agora Edge!) ----
  const wellPositions = [
    { x: -367.5, z: -482.5, ry: 0.35 }, // Hero V4 Agora plaza edge wellhead!
    { x: -318.0, z: -362.0, ry: -0.40 }, // Central Agora market wellhead (V3)
    { x: 88.0, z: 154.0, ry: 0.15 },    // Theatre of Dionysus forecourt wellhead (V6)
  ];
  const wellStoneGeo = mergeGeometries([
    // Octagonal stone curb base + molded cylindrical wellhead drum + flaring coping rim
    nonIdx(new THREE.CylinderGeometry(1.18, 1.26, 0.24, 12).translate(0, 0.12, 0)),
    nonIdx(new THREE.CylinderGeometry(0.84, 0.88, 0.92, 14).translate(0, 0.68, 0)),
    nonIdx(new THREE.TorusGeometry(0.84, 0.11, 8, 16).rotateX(Math.PI / 2).translate(0, 1.14, 0)),
  ], false);
  const wellTimberGeo = mergeGeometries([
    // Timber A-frame posts + crossbeam + windlass roller + hanging wooden bucket
    boxG(0.14, 2.35, 0.14, -0.96, 1.18, 0),
    boxG(0.14, 2.35, 0.14, 0.96, 1.18, 0),
    boxG(2.28, 0.15, 0.16, 0, 2.34, 0),
    boxG(2.46, 0.10, 0.96, 0, 2.48, 0, 0.16, 0, 0),
    nonIdx(new THREE.CylinderGeometry(0.025, 0.025, 1.05, 6).translate(0, 1.72, 0)), // hemp rope
    nonIdx(new THREE.CylinderGeometry(0.18, 0.14, 0.32, 10).translate(0, 1.24, 0)),  // wooden bucket
  ], false);
  const wellBronzeGeo = mergeGeometries([
    // Bronze pulley wheel & bracket + bucket handle hoop
    nonIdx(new THREE.TorusGeometry(0.13, 0.032, 6, 12).translate(0, 2.18, 0)),
    boxG(0.08, 0.22, 0.18, 0, 2.24, 0),
    nonIdx(new THREE.TorusGeometry(0.17, 0.018, 5, 10, Math.PI).translate(0, 1.38, 0)),
  ], false);

  for (const wp of wellPositions) {
    const wy = propSurfaceY(wp.x, wp.z);
    const wg = new THREE.Group();
    wg.position.set(wp.x, wy, wp.z);
    wg.rotation.y = wp.ry;
    const ms = new THREE.Mesh(wellStoneGeo, marble); ms.castShadow = true; ms.receiveShadow = true;
    const mt = new THREE.Mesh(wellTimberGeo, timber); mt.castShadow = true;
    const mb = new THREE.Mesh(wellBronzeGeo, bronze); mb.userData.castShadow = false;
    wg.add(ms, mt, mb);
    g.add(wg);
  }

  // ---- 3. CARVED MARBLE WATER BASINS (PERIRRHANTERIA) AT SANCTUARY ENTRANCES (V2, V4, V6, V9) ----
  const basinGeo = mergeGeometries([
    nonIdx(new THREE.CylinderGeometry(0.46, 0.56, 0.16, 12).translate(0, 0.08, 0)),
    nonIdx(new THREE.CylinderGeometry(0.19, 0.25, 0.86, 12).translate(0, 0.58, 0)),
    nonIdx(new THREE.CylinderGeometry(0.68, 0.22, 0.26, 16).translate(0, 1.12, 0)),
    nonIdx(new THREE.TorusGeometry(0.66, 0.055, 8, 16).rotateX(Math.PI / 2).translate(0, 1.24, 0)),
  ], false);
  const waterDiskGeo = nonIdx(new THREE.CylinderGeometry(0.60, 0.60, 0.03, 14).translate(0, 1.21, 0));
  const waterMat = new THREE.MeshStandardNodeMaterial({ color: 0x3b6c7a, roughness: 0.12, metalness: 0.15 });
  const basinSpots = [
    [-135, -24], [-135, -18],            // Flanking Propylaea monumental entrance (Batch 1 P2!)
    [-124, -26], [-86, -30], [-36, -30], // Acropolis Propylaea & Parthenon entrances (V2!)
    [-374.5, -478.0], [-352, -464],      // Agora Stoa of Zeus steps & Altar of 12 Gods (100% clear of citizens!)
    [94, 144], [110, 152],               // Sanctuary & Theatre of Dionysus (V6!)
    [-704, -808], [-742, -756],          // Kerameikos Dipylon & Sacred Gate sanctuaries (V9!)
  ];
  const basinIM = new THREE.InstancedMesh(basinGeo, marble, basinSpots.length);
  const waterIM = new THREE.InstancedMesh(waterDiskGeo, waterMat, basinSpots.length);
  basinIM.castShadow = false; basinIM.userData.castShadow = false; basinIM.receiveShadow = true;
  waterIM.castShadow = false; waterIM.userData.castShadow = false;
  basinSpots.forEach(([x, z], i) => {
    dummy.position.set(x, propSurfaceY(x, z), z);
    dummy.rotation.set(0, i * 0.7, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    basinIM.setMatrixAt(i, dummy.matrix);
    waterIM.setMatrixAt(i, dummy.matrix);
  });
  basinIM.instanceMatrix.needsUpdate = true;
  waterIM.instanceMatrix.needsUpdate = true;
  g.add(basinIM, waterIM);

  // ---- 4. STONE VOTIVE ALTARS WITH FESTIVE FLORAL GARLANDS (V2, V4, V6, V9) ----
  const altarStoneGeo = mergeGeometries([
    boxG(1.56, 0.22, 1.12, 0, 0.11, 0),
    boxG(1.24, 0.92, 0.86, 0, 0.68, 0),
    boxG(1.48, 0.18, 1.04, 0, 1.22, 0),
    // Corner acroteria bolsters on altar top
    nonIdx(new THREE.CylinderGeometry(0.11, 0.11, 0.96, 8).rotateX(Math.PI / 2).translate(-0.62, 1.38, 0)),
    nonIdx(new THREE.CylinderGeometry(0.11, 0.11, 0.96, 8).rotateX(Math.PI / 2).translate(0.62, 1.38, 0)),
  ], false);
  // Delicate carved bronze-olive relief festoon + votive plaque (replaces Play-Doh green U-torus!)
  const garlandGeo = mergeGeometries([
    boxG(0.76, 0.36, 0.05, 0, 0.72, 0.44),
    boxG(0.76, 0.36, 0.05, 0, 0.72, -0.44),
    nonIdx(new THREE.TorusGeometry(0.36, 0.032, 6, 12, Math.PI).rotateZ(Math.PI).translate(0, 1.02, 0.45)),
    nonIdx(new THREE.TorusGeometry(0.36, 0.032, 6, 12, Math.PI).rotateZ(Math.PI).translate(0, 1.02, -0.45)),
  ], false);
  const garlandMat = new THREE.MeshStandardNodeMaterial({ color: 0x52563d, roughness: 0.62, metalness: 0.35 });

  const altarSpots = [
    [-106, -34, 0.15], [-68, -32, 0.10], [-20, -40, -0.12], // Acropolis Panathenaic Way (V2!)
    [-369, -472, 1.68], [-356, -472, 0.20],                  // Agora forecourt (V4!)
    [82, 144, 0.25], [116, 146, -0.22],                      // Theatre of Dionysus (V6!)
    [-718, -824, 0.78], [-736, -844, 0.78],                  // Kerameikos tombs (V9!)
  ];
  const altarIM = new THREE.InstancedMesh(altarStoneGeo, marble, altarSpots.length);
  const garlandIM = new THREE.InstancedMesh(garlandGeo, garlandMat, altarSpots.length);
  altarIM.castShadow = true; altarIM.receiveShadow = true;
  garlandIM.castShadow = false; garlandIM.userData.castShadow = false;
  altarSpots.forEach(([x, z, ry], i) => {
    dummy.position.set(x, propSurfaceY(x, z), z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    altarIM.setMatrixAt(i, dummy.matrix);
    garlandIM.setMatrixAt(i, dummy.matrix);
  });
  altarIM.instanceMatrix.needsUpdate = true;
  garlandIM.instanceMatrix.needsUpdate = true;
  g.add(altarIM, garlandIM);

  // ---- 5. STACKED MARBLE CONSTRUCTION DRUMS & MASONS' BLOCKS AT MINOR SANCTUARY EDGES (V2, V6) ----
  const masonGeo = mergeGeometries([
    // Standing fluted column drum + tilted resting drum + stacked dressed ashlar blocks
    nonIdx(new THREE.CylinderGeometry(0.52, 0.54, 0.88, 16).translate(-0.75, 0.44, 0.15)),
    nonIdx(new THREE.CylinderGeometry(0.50, 0.52, 0.82, 16).rotateZ(Math.PI / 2).translate(0.32, 0.50, -0.25)),
    boxG(1.18, 0.48, 0.68, 0.85, 0.24, 0.65, 0, 0.22),
    boxG(1.06, 0.42, 0.62, 0.82, 0.68, 0.62, 0, -0.08),
  ], false);
  const masonSpots = [
    [-58, -56, 0.35], [-44, 12, -0.45], [32, -48, 0.85], // Minor Acropolis edges (Erechtheion finishing 406 BCE — V2!)
    [62, 146, 0.42], [142, 136, -0.60],                  // Theatre of Dionysus & Odeion edges (V6!)
  ];
  const masonIM = new THREE.InstancedMesh(masonGeo, marble, masonSpots.length);
  masonIM.name = 'athens-masons-marble-drums';
  masonIM.castShadow = true; masonIM.receiveShadow = true;
  masonSpots.forEach(([x, z, ry], i) => {
    dummy.position.set(x, propSurfaceY(x, z), z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    masonIM.setMatrixAt(i, dummy.matrix);
  });
  masonIM.instanceMatrix.needsUpdate = true;
  g.add(masonIM);

  // ---- 6. CURATED HERO POLY HAVEN 3D PROPS TUCKED CLEANLY BY STALLS & WELLHEAD (ZERO RANDOM LONE POTS!) ----
  if (propPools) {
    const heroTables = [
      [-374, -480, 1.72], [-368, -468, 0.25], [-364, -492, 1.45],
      [84, 140, 0.22], [112, 148, -0.30], // V6 Theatre forecourt
      [-706, -792, 0.78],                 // V9 Dipylon Gate potteries
    ];
    for (const [x, z, ry] of heroTables) {
      const ty = propSurfaceY(x, z);
      propPools.tables.push({ x, y: ty, z, ry, sc: 1.02 });
      propPools.smallVases.push({ x: x + 0.22, y: ty + 0.84, z: z - 0.14, ry: ry + 0.6, sc: 0.78 });
      // Pair a hooped oak barrel tightly beside each wooden merchant table!
      propPools.barrels.push({ x: x - 0.92, y: propSurfaceY(x - 0.92, z + 0.15), z: z + 0.15, ry: ry + 0.5, sc: 0.88 });
    }
    const heroBarrels = [
      [-368.8, -482.2, 0.8], // Tucked right against V4 stone wellhead base!
      [78, 136, 0.5], [118, 142, 1.8],
      [-700, -782, 0.9], [-746, -752, 2.2],
    ];
    for (const [x, z, ry] of heroBarrels) {
      propPools.barrels.push({ x, y: propSurfaceY(x, z), z, ry, sc: 0.90 + rnd() * 0.12 });
    }
    const heroVases = [
      // V2 Acropolis Chalkotheke storage wall (NO lone pot in V2 bottom-right!)
      [-78, 10, 0.4], [-74, 12, 1.5], [-60, 12, 2.3],
      // V4 tucked beside wellhead & Stoa table (NO random lone vases on empty cobbles!)
      [-368.4, -483.4, 0.6], [-374.8, -479.2, 1.1],
      // V6 Theatre of Dionysus & V9 Kerameikos potteries
      [74, 138, 0.5], [114, 140, 1.7], [-696, -776, 0.9], [-712, -812, 1.4], [-744, -750, 2.4],
    ];
    for (const [x, z, ry] of heroVases) {
      propPools.antiqueVases.push({ x, y: propSurfaceY(x, z), z, ry, sc: 0.92 + rnd() * 0.20 });
      propPools.smallVases.push({ x: x + 0.52, y: propSurfaceY(x + 0.52, z + 0.32), z: z + 0.32, ry: ry + 1.1, sc: 0.84 + rnd() * 0.20 });
    }
  }

  return g;
}

/**
 * Build Iconic Civic, Sacred & Everyday Living-World Landmarks:
 *   1. Monument of the Eponymous Heroes (Agora V3/V4): stepped marble enclosure, bronze railings, hero plinths & whitewashed leukomata decree boards
 *   2. Classical Stone Fountain House (Krene) (Agora V4 & Theatre V6): marble basin, bronze lion-head spouts, animated shimmering water jets & rippling reflective pool
 *   3. Panathenaic Festival Garlands & Draped Street Banners (V2 Acropolis, V3/V4 Agora, V6 Theatre, V9 Dipylon)
 *   4. Acropolis Mason's Wooden Timber Crane (Polyspastos) & Suspended Marble Column Drum (V2 East/North Erechtheion maintenance edge)
 *   5. Burning Bronze Incense Thymiateria with Rising Soft Translucent Smoke Wisps beside altars (V2, V4, V6, V9)
 */
function buildIconicCivicAndSacredLandmarks() {
  const g = new THREE.Group();
  g.name = 'athens-iconic-civic-sacred-landmarks';

  const marble = marbleMaterial({ variant: 'pentelic' });
  const poros = marbleMaterial({ variant: 'poros' });
  const timber = marbleMaterial({ variant: 'timber' });
  const bronze = bronzeMaterial();
  const gold = goldMaterial();
  const leukomataMat = createLeukomataDecreeMaterial();
  const waterJetMat = createFountainWaterJetMaterial();
  const waterPoolMat = createFountainPoolMaterial();
  const smokeMat = createIncenseSmokeMaterial();
  const bannerMat = createWovenCanvasMaterial({ animateBreeze: true, sssGain: 0.92 });
  // P0-6 FIX (T16): Organic Panathenaic woven olive & bay-laurel garland with bold crimson-terracotta & saffron-gold diagonal spiral wraps!
  const garlandTex = (() => {
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 256;
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, 512, 256);
    ctx.strokeStyle = '#62563d';
    ctx.lineWidth = 14;
    ctx.beginPath(); ctx.moveTo(4, 128); ctx.lineTo(508, 128); ctx.stroke();
    const gRnd = mulberry32(406991);
    for (let i = 0; i < 58; i++) {
      const t = (i + 0.4 + gRnd() * 0.3) / 58;
      const lx = 10 + t * 492;
      const side = (i % 2 === 0) ? -1 : 1;
      const ang = side * (0.34 + gRnd() * 0.62) + (gRnd() - 0.5) * 0.24;
      const len = 34 + gRnd() * 28;
      const wid = 8.5 + gRnd() * 5.0;
      ctx.save();
      ctx.translate(lx, 128 + side * (2 + gRnd() * 8));
      ctx.rotate(ang);
      ctx.fillStyle = (i % 4 === 0) ? '#8a9876' : (i % 3 === 0 ? '#687a4e' : '#4a5c38');
      ctx.beginPath();
      ctx.ellipse(len * 0.46, 0, len * 0.52, wid, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#9aa888';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(len * 0.85, 0); ctx.stroke();
      ctx.restore();
    }
    for (const rx of [118, 256, 394]) {
      ctx.save();
      ctx.translate(rx, 128);
      ctx.rotate(0.42);
      ctx.fillStyle = '#b8422a';
      ctx.fillRect(-18, -36, 36, 72);
      ctx.fillStyle = '#dfb04c';
      ctx.fillRect(-7, -36, 14, 72);
      ctx.restore();
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  })();
  const oliveGarlandMat = new THREE.MeshLambertNodeMaterial({
    map: garlandTex,
    alphaTest: 0.34,
    reflectivity: 0.0,
    side: THREE.DoubleSide,
  });
  oliveGarlandMat.name = 'panathenaic-olive-foliage-tsl';
  const gSamp = texture(garlandTex);
  oliveGarlandMat.colorNode = vec4(gSamp.rgb, gSamp.a);
  oliveGarlandMat.emissiveNode = gSamp.rgb.mul(0.14);
  const garlandRibbonMat = new THREE.MeshLambertNodeMaterial({
    color: 0xb8442c,
    reflectivity: 0.0,
    side: THREE.DoubleSide,
  });
  garlandRibbonMat.name = 'panathenaic-garland-ribbons';
  garlandRibbonMat.colorNode = mix(color(0xb8422a), color(0xdfb04c), smoothstep(float(0.36), float(0.64), uv().x));
  garlandRibbonMat.emissiveNode = color(0x7a341c).mul(0.18);
  const terracotta = marbleMaterial({ variant: 'terracotta' });
  const darkStone = marbleMaterial({ variant: 'hymettian' });
  const forgeEmberMat = createForgeEmberMaterial();

  const ropeG = (x0, y0, z0, x1, y1, z1, r = 0.022) => {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
    const len = Math.hypot(dx, dy, dz);
    const cyl = new THREE.CylinderGeometry(r, r, len, 6);
    const q = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(dx / len, dy / len, dz / len),
    );
    cyl.applyQuaternion(q);
    cyl.translate((x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5);
    return nonIdx(cyl);
  };

  // ---- 1. MONUMENT OF THE EPONYMOUS HEROES (AGORA V3/V4) ----
  // Authentic carved Pentelic marble orthostate pedestal, bronze perimeter fence, framed whitewashed leukomata
  // decree boards, and sculpted Classical bronze votive tripods on carved marble plinths (ZERO bowling-pin cones!).
  const buildEponymousHeroes = (cx, cz, rotY, len = 10.6, numPanels = 8) => {
    const grp = new THREE.Group();
    grp.name = 'monument-eponymous-heroes';
    grp.position.set(cx, heightAt(cx, cz), cz);
    grp.rotation.y = rotY;

    const stoneParts = [
      // Stepped Pentelic marble krepidoma & molded orthostate pedestal
      boxG(2.65, 0.24, len + 1.4, 0, 0.12, 0),
      boxG(2.25, 0.22, len + 0.9, 0, 0.35, 0),
      boxG(1.16, 1.36, len, 0, 1.14, 0),
      boxG(1.38, 0.14, len + 0.22, 0, 1.88, 0),
      boxG(1.48, 0.08, len + 0.32, 0, 1.98, 0),
    ];
    // Perimeter marble fence posts with pyramidal caps
    const nPosts = Math.max(4, Math.floor(len / 1.8) + 1);
    for (let i = 0; i < nPosts; i++) {
      const pz = -len * 0.5 - 0.35 + (i / (nPosts - 1)) * (len + 0.7);
      stoneParts.push(boxG(0.15, 1.02, 0.15, -1.14, 0.71, pz));
      stoneParts.push(boxG(0.15, 1.02, 0.15, 1.14, 0.71, pz));
      stoneParts.push(boxG(0.19, 0.06, 0.19, -1.14, 1.24, pz));
      stoneParts.push(boxG(0.19, 0.06, 0.19, 1.14, 1.24, pz));
    }
    // Carved marble votive tripod bases & inscribed hero plinths atop the cornice
    const nTripods = Math.min(5, Math.max(2, Math.floor(numPanels / 2)));
    for (let h = 0; h < nTripods; h++) {
      const hz = -len * 0.38 + (h / Math.max(1, nTripods - 1)) * (len * 0.76);
      stoneParts.push(boxG(0.56, 0.18, 0.56, 0, 2.11, hz));
      stoneParts.push(boxG(0.42, 0.14, 0.42, 0, 2.27, hz));
    }
    const stoneMesh = new THREE.Mesh(mergeGeometries(stoneParts, false), marble);
    stoneMesh.castShadow = true; stoneMesh.receiveShadow = true;
    grp.add(stoneMesh);

    // Bronze horizontal enclosure rails + authentic sculpted Classical bronze votive tripods (3 legs + cauldron + ring handles!)
    const bronzeParts = [
      boxG(0.045, 0.055, len + 0.75, -1.14, 1.12, 0),
      boxG(0.045, 0.055, len + 0.75, 1.14, 1.12, 0),
      boxG(0.045, 0.055, len + 0.75, -1.14, 0.76, 0),
      boxG(0.045, 0.055, len + 0.75, 1.14, 0.76, 0),
      boxG(2.34, 0.055, 0.045, 0, 1.12, -len * 0.5 - 0.35),
      boxG(2.34, 0.055, 0.045, 0, 1.12, len * 0.5 + 0.35),
    ];
    for (let h = 0; h < nTripods; h++) {
      const hz = -len * 0.38 + (h / Math.max(1, nTripods - 1)) * (len * 0.76);
      // 3 slender bronze tripod legs meeting at hammered cauldron bowl + twin ring handles
      bronzeParts.push(ropeG(0.14, 2.34, hz, 0.09, 3.04, hz, 0.022));
      bronzeParts.push(ropeG(-0.08, 2.34, hz + 0.13, -0.05, 3.04, hz + 0.08, 0.022));
      bronzeParts.push(ropeG(-0.08, 2.34, hz - 0.13, -0.05, 3.04, hz - 0.08, 0.022));
      bronzeParts.push(nonIdx(new THREE.SphereGeometry(0.18, 10, 7, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58).translate(0, 3.08, hz)));
      bronzeParts.push(nonIdx(new THREE.TorusGeometry(0.17, 0.020, 6, 12).rotateX(Math.PI / 2).translate(0, 3.12, hz)));
      bronzeParts.push(nonIdx(new THREE.TorusGeometry(0.065, 0.015, 5, 10).translate(0.17, 3.19, hz)));
      bronzeParts.push(nonIdx(new THREE.TorusGeometry(0.065, 0.015, 5, 10).translate(-0.17, 3.19, hz)));
    }
    const bronzeMesh = new THREE.Mesh(mergeGeometries(bronzeParts, false), bronze);
    bronzeMesh.castShadow = false; bronzeMesh.userData.castShadow = false;
    grp.add(bronzeMesh);

    // Warm whitewashed wooden public notice boards (leukomata) hung on both long faces of the monument!
    const boardParts = [];
    for (let b = 0; b < numPanels; b++) {
      const bz = -len * 0.43 + (b / Math.max(1, numPanels - 1)) * (len * 0.86);
      const bw = Math.min(0.95, (len / numPanels) * 0.80);
      boardParts.push(boxG(0.06, 0.94, bw, 0.61, 1.24, bz));
      boardParts.push(boxG(0.06, 0.94, bw, -0.61, 1.24, bz));
    }
    const boardMesh = new THREE.Mesh(mergeGeometries(boardParts, false), leukomataMat);
    boardMesh.castShadow = false; boardMesh.userData.castShadow = false; boardMesh.receiveShadow = true;
    grp.add(boardMesh);

    g.add(grp);
  };
  // Historic Monument of the Eponymous Heroes (V3 west Agora) + V4 Royal Stoa civic decree enclosure (100% clear of stalls!)
  buildEponymousHeroes(-382.0, -442.0, 0.14, 10.6, 8);
  buildEponymousHeroes(-377.5, -469.5, 1.62, 4.6, 4);

  // ---- 2. CLASSICAL STONE FOUNTAIN HOUSE (KRENE) — DORIC PEDIMENT, SCULPTED LION SPOUTS & FROTHY STREAMS (V4 & V6) ----
  const buildFountainHouse = (cx, cz, rotY) => {
    const fg = new THREE.Group();
    fg.name = 'athens-classical-krene-fountain';
    fg.position.set(cx, heightAt(cx, cz), cz);
    fg.rotation.y = rotY;

    // True triangular Greek Doric pediment helper (ExtrudeGeometry triangle tympanum)
    const tympShape = new THREE.Shape();
    tympShape.moveTo(-1.82, 0);
    tympShape.lineTo(1.82, 0);
    tympShape.lineTo(0, 0.62);
    tympShape.closePath();
    const tympGeo = nonIdx(new THREE.ExtrudeGeometry(tympShape, { depth: 0.46, bevelEnabled: false }).translate(0, 3.16, -1.16));

    // Stepped Pentelic marble krepidoma, molded basin parapet, fluted pilasters, Doric architrave, triglyphs & raking cornice!
    const stoneParts = [
      boxG(4.50, 0.22, 3.30, 0, 0.11, 0),       // lower step
      boxG(4.10, 0.20, 2.90, 0, 0.32, 0),       // upper step
      // Molded basin walls + overhanging marble coping rim (proportioned so eye-level viewers clearly see the full rippling spring water!)
      boxG(3.66, 0.64, 0.22, 0, 0.72, 1.06),
      boxG(3.78, 0.09, 0.32, 0, 1.08, 1.06),    // front coping lip (top = 1.125)
      boxG(0.24, 0.64, 2.18, -1.70, 0.72, 0.08),
      boxG(0.34, 0.09, 2.28, -1.70, 1.08, 0.08),
      boxG(0.24, 0.64, 2.18, 1.70, 0.72, 0.08),
      boxG(0.34, 0.09, 2.28, 1.70, 1.08, 0.08),
      // Rear spring-house ashlar wall + flanking Doric corner antae pilasters with molded capitals
      boxG(3.68, 2.52, 0.44, 0, 1.66, -0.96),
      boxG(0.34, 2.48, 0.62, -1.70, 1.64, -0.90),
      boxG(0.34, 2.48, 0.62, 1.70, 1.64, -0.90),
      boxG(0.44, 0.12, 0.72, -1.70, 2.86, -0.90), // left anta capital
      boxG(0.44, 0.12, 0.72, 1.70, 2.86, -0.90),  // right anta capital
      // Doric entablature: architrave + projecting horizontal geison cornice (triglyphs, taenia & akroteria polychromed below!)
      boxG(4.06, 0.24, 0.66, 0, 3.00, -0.90),
      boxG(4.24, 0.10, 0.80, 0, 3.14, -0.88),
      tympGeo,
      // Raking pediment cornice slopes (left & right)
      boxG(2.14, 0.11, 0.86, -1.00, 3.52, -0.88, 0, 0, 0.328),
      boxG(2.14, 0.11, 0.86, 1.00, 3.52, -0.88, 0, 0, -0.328),
      // Carved square architectural stone relief plaques behind each bronze lion-head spout
      ...[-0.98, 0.0, 0.98].map((sx) => boxG(0.42, 0.44, 0.08, sx, 1.76, -0.72)),
    ];
    const stoneM = new THREE.Mesh(mergeGeometries(stoneParts, false), marble);
    stoneM.castShadow = true; stoneM.receiveShadow = true;

    // Round 35 [11 Krene Polychromy]: Subtle ~40% faded Egyptian-blue triglyphs & pediment ground,
    // weathered madder-red taenia & antique gilded corner/apex akroteria unifying 11 with Stoa of Zeus!
    const kreneBlueMat = new THREE.MeshStandardNodeMaterial({ color: 0x506c84, roughness: 0.88, metalness: 0.0 });
    const kreneRedMat = new THREE.MeshStandardNodeMaterial({ color: 0x9b5a4d, roughness: 0.88, metalness: 0.0 });
    const kreneGiltMat = new THREE.MeshStandardNodeMaterial({ color: 0xcda456, roughness: 0.38, metalness: 0.82 });
    const tympFaceShape = new THREE.Shape();
    tympFaceShape.moveTo(-1.62, 0.03);
    tympFaceShape.lineTo(1.62, 0.03);
    tympFaceShape.lineTo(0, 0.54);
    tympFaceShape.closePath();
    const tympFaceGeo = nonIdx(new THREE.ShapeGeometry(tympFaceShape).translate(0, 3.16, -0.695));
    const kreneBlueM = new THREE.Mesh(mergeGeometries([
      ...[-1.4, -0.7, 0.0, 0.7, 1.4].map((tx) => boxG(0.16, 0.20, 0.08, tx, 3.00, -0.56)),
      tympFaceGeo,
    ], false), kreneBlueMat);
    kreneBlueM.castShadow = false; kreneBlueM.userData.castShadow = false; kreneBlueM.receiveShadow = true;
    const kreneRedM = new THREE.Mesh(mergeGeometries([
      boxG(4.12, 0.065, 0.06, 0, 2.88, -0.565),
      boxG(2.14, 0.055, 0.04, -1.00, 3.55, -0.45, 0, 0, 0.328),
      boxG(2.14, 0.055, 0.04,  1.00, 3.55, -0.45, 0, 0, -0.328),
    ], false), kreneRedMat);
    kreneRedM.castShadow = false; kreneRedM.userData.castShadow = false; kreneRedM.receiveShadow = true;
    const kreneGiltM = new THREE.Mesh(mergeGeometries([
      boxG(0.24, 0.28, 0.14, 0, 3.94, -0.88),
      boxG(0.18, 0.20, 0.12, -1.96, 3.28, -0.88),
      boxG(0.18, 0.20, 0.12,  1.96, 3.28, -0.88),
    ], false), kreneGiltMat);
    kreneGiltM.castShadow = false; kreneGiltM.userData.castShadow = false; kreneGiltM.receiveShadow = true;
    fg.add(kreneBlueM, kreneRedM, kreneGiltM);

    // Terracotta pitched roof tiles crowning the spring-house pediment!
    const roofTileGeo = mergeGeometries([
      boxG(2.10, 0.09, 0.88, -0.98, 3.60, -0.90, 0, 0, 0.328),
      boxG(2.10, 0.09, 0.88, 0.98, 3.60, -0.90, 0, 0, -0.328),
      boxG(0.16, 0.12, 0.92, 0, 3.90, -0.90), // terracotta ridge cover
    ], false);
    const roofTileM = new THREE.Mesh(roofTileGeo, terracotta);
    roofTileM.castShadow = false; roofTileM.userData.castShadow = false;

    // Submerged carved limestone basin floor + recessed inner capillary wet-stone liner strictly BELOW coping rim (y <= 1.075 < 1.125!)
    // Eliminates the raised dark-brown frame on W03's limestone coping while showing authentic glossy wet inner walls!
    const wetKreneStone = createWetStoneBasinMaterial({ waterY: 1.01, wetBandH: 0.11, baseHex: 0xd6c6ac, veinHex: 0xb5a48a });
    const linerGeo = mergeGeometries([
      boxG(3.18, 0.50, 1.78, 0, 0.65, 0.10),
      boxG(3.14, 0.22, 0.03, 0, 0.965, -0.74),
      boxG(3.14, 0.22, 0.03, 0, 0.965,  0.94),
      boxG(0.03, 0.22, 1.70, -1.56, 0.965, 0.10),
      boxG(0.03, 0.22, 1.70,  1.56, 0.965, 0.10),
    ], false);
    const linerM = new THREE.Mesh(linerGeo, wetKreneStone);
    linerM.castShadow = false; linerM.userData.castShadow = false;
    fg.add(stoneM, roofTileM, linerM);

    // 3 Architectural Sculpted Bronze Lion-Head Spouts (mane collar + brow + snout + tapered pipe — ZERO bowling balls!)
    const spoutParts = [];
    const jetParts = [];
    const crownParts = [];
    for (const sx of [-0.98, 0.0, 0.98]) {
      // Sculpted bronze mane medallion collar
      spoutParts.push(nonIdx(new THREE.TorusGeometry(0.135, 0.036, 6, 10).translate(sx, 1.76, -0.66)));
      // Faceted lion brow & cheek plates
      spoutParts.push(boxG(0.19, 0.11, 0.10, sx, 1.81, -0.64));
      spoutParts.push(boxG(0.15, 0.09, 0.12, sx, 1.73, -0.61));
      // Tapered architectural bronze water spout pipe emerging from lion's jaws
      spoutParts.push(nonIdx(new THREE.CylinderGeometry(0.032, 0.044, 0.24, 8).rotateX(Math.PI / 2 + 0.12).translate(sx, 1.70, -0.54)));
      // Organic tapered translucent aerated parabolic water stream into the crystal basin
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx, 1.69, -0.43),
        new THREE.Vector3(sx, 1.56, -0.18),
        new THREE.Vector3(sx, 1.32, 0.04),
        new THREE.Vector3(sx, 0.99, 0.18),
      ]);
      jetParts.push(buildParabolicWaterJetGeometry(curve, { rStart: 0.017, rEnd: 0.032, tubularSegments: 14, radialSegments: 8 }));
      const crown = buildSplashCrownGeometry(0.22, 0.15);
      crown.translate(sx, 1.020, 0.18);
      crownParts.push(crown);
    }
    const spoutM = new THREE.Mesh(mergeGeometries(spoutParts, false), bronze);
    spoutM.castShadow = false; spoutM.userData.castShadow = false;
    const jetM = new THREE.Mesh(mergeGeometries(jetParts, false), waterJetMat);
    jetM.castShadow = false; jetM.userData.castShadow = false;
    const crownM = new THREE.Mesh(mergeGeometries(crownParts, false), createFountainSplashDiscMaterial());
    crownM.castShadow = false; crownM.userData.castShadow = false;

    // Crystal translucent rippling fountain basin water pool (with real GPU planar reflection on hero Agora Krene!)
    const usePlanar = cx < 0;
    let poolMatUse = waterPoolMat;
    if (usePlanar) {
      // Exact local spout impact coordinates inside poolM (mesh centered at x=0, z=0.10; jets plunge at z=0.18 -> local z=+0.08)
      const { material: pMat, reflectorTarget: pTarget } = createBasinWaterMaterial({
        mode: 'krene',
        usePlanarReflector: true,
        spoutLocalPoints: [[-0.98, 0.08], [0.0, 0.08], [0.98, 0.08]],
      });
      pTarget.position.set(0, 1.01, 0.10);
      pTarget.rotation.x = -Math.PI * 0.5;
      fg.add(pTarget);
      poolMatUse = pMat;
    }
    const poolGeo = new THREE.PlaneGeometry(3.16, 1.78, 1, 1);
    poolGeo.rotateX(-Math.PI / 2);
    const poolM = new THREE.Mesh(poolGeo, poolMatUse);
    poolM.position.set(0, 1.01, 0.10);
    poolM.castShadow = false; poolM.userData.castShadow = false;
    fg.add(spoutM, jetM, crownM, poolM);

    g.add(fg);
  };
  // Hero Agora Fountain House (100% framed in V4 right-midground & V3!) + Theatre of Dionysus Fountain House (V6)
  buildFountainHouse(-368.5, -488.5, 0.58);
  buildFountainHouse(126.0, 154.0, -0.55);

  // ---- 3. PANATHENAIC FESTIVAL GARLANDS & DRAPED STREET BANNERS (V2, V3/V4, V6, V9) ----
  // Lush layered olive-leaf foliage swags + draped woven cloth ribbons/tassels at pole tie-points (ZERO beads or cartoon triangles!)
  const garlandSpans = [
    // Acropolis Panathenaic Way (V2) — shifted cleanly outward so they frame the Sacred Way WITHOUT crossing the flaming brazier!
    { x0: -98, z0: -44, x1: -84, z1: -44, h: 3.9, col: 0xd4a030 },
    { x0: -70, z0: -44, x1: -56, z1: -44, h: 3.9, col: 0x3b5878 },
    { x0: -98, z0: -14, x1: -84, z1: -14, h: 3.9, col: 0xa23c34 },
    // Agora Panathenaic Way & V4 Plaza edges (flanking north/south edges, keeping Stoa of Zeus 100% unobstructed!)
    { x0: -362, z0: -492, x1: -376, z1: -494, h: 4.1, col: 0xd4a030 },
    { x0: -362, z0: -463, x1: -376, z1: -461, h: 4.1, col: 0x3b5878 },
    { x0: -346, z0: -446, x1: -332, z1: -436, h: 4.2, col: 0xa23c34 },
    { x0: -324, z0: -416, x1: -310, z1: -406, h: 4.2, col: 0xd4a030 },
    { x0: -304, z0: -386, x1: -290, z1: -376, h: 4.2, col: 0x3b5878 },
    // Dipylon Gate & Demosion Sema entrance (V9!) — flanking the approach road
    { x0: -744, z0: -834, x1: -724, z1: -814, h: 4.4, col: 0xd4a030 },
    { x0: -726, z0: -852, x1: -706, z1: -832, h: 4.4, col: 0x3b5878 },
    { x0: -718, z0: -808, x1: -698, z1: -788, h: 4.4, col: 0xa23c34 },
    // Theatre of Dionysus festival entrance (V6!)
    { x0: 80, z0: 148, x1: 96, z1: 148, h: 4.2, col: 0xa23c34 },
    { x0: 104, z0: 150, x1: 120, z1: 150, h: 4.2, col: 0xd4a030 },
  ];

  const poleGeo = mergeGeometries([
    boxG(0.38, 0.32, 0.38, 0, 0.16, 0),
    nonIdx(new THREE.CylinderGeometry(0.068, 0.095, 4.15, 8).translate(0, 2.20, 0)),
    boxG(0.68, 0.07, 0.07, 0, 3.78, 0), // banner cross-arm
  ], false);
  const finialGeo = nonIdx(new THREE.SphereGeometry(0.11, 8, 6).translate(0, 4.38, 0));
  const poleBannerGeo = mergeGeometries([
    quadG([-0.24, 3.74, 0.05], [0.24, 3.74, 0.05], [0.20, 2.15, 0.09], [-0.20, 2.15, 0.09], [0, 0], [1, 0], [1, 1], [0, 1]),
    // Soft draped woven tie-ribbons & tassels hanging from garland attachment collar
    quadG([-0.08, 4.02, 0.08], [0.08, 4.02, 0.08], [0.05, 3.22, 0.14], [-0.05, 3.22, 0.14], [0, 0], [1, 0], [1, 1], [0, 1]),
  ], false);

  const poleIM = new THREE.InstancedMesh(poleGeo, timber, garlandSpans.length * 2);
  const finialIM = new THREE.InstancedMesh(finialGeo, gold, garlandSpans.length * 2);
  const poleBannerIM = new THREE.InstancedMesh(poleBannerGeo, bannerMat, garlandSpans.length * 2);
  poleIM.castShadow = false; poleIM.userData.castShadow = false;
  finialIM.castShadow = false; finialIM.userData.castShadow = false;
  poleBannerIM.castShadow = false; poleBannerIM.userData.castShadow = false;

  const garlandSwagParts = [];
  const garlandRibbonParts = [];
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  garlandSpans.forEach((sp, idx) => {
    const y0 = heightAt(sp.x0, sp.z0);
    const y1 = heightAt(sp.x1, sp.z1);
    const spanLen = Math.max(1e-4, Math.hypot(sp.x1 - sp.x0, sp.z1 - sp.z0));
    const yaw = Math.atan2(sp.x1 - sp.x0, sp.z1 - sp.z0);
    const pts = [[sp.x0, y0, sp.z0], [sp.x1, y1, sp.z1]];
    pts.forEach(([px, py, pz], side) => {
      const k = idx * 2 + side;
      dummy.position.set(px, py, pz);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(1, sp.h / 4.2, 1);
      dummy.updateMatrix();
      poleIM.setMatrixAt(k, dummy.matrix);
      finialIM.setMatrixAt(k, dummy.matrix);
      poleBannerIM.setMatrixAt(k, dummy.matrix);
      col.setHex(sp.col);
      poleBannerIM.setColorAt(k, col);
    });
    // P0-6 FIX (T16): Plush irregular 3D woven olive-bough garland + fluttering crimson-terracotta & saffron-gold hanging festival ribbon tails!
    const nSeg = Math.max(24, Math.floor(spanLen / 0.36));
    const curvePts = [];
    for (let j = 0; j <= nSeg; j++) {
      const t = j / nSeg;
      const gx = sp.x0 + (sp.x1 - sp.x0) * t;
      const gz = sp.z0 + (sp.z1 - sp.z0) * t;
      const gy = (y0 + sp.h) * (1 - t) + (y1 + sp.h) * t - Math.sin(t * Math.PI) * 0.85;
      curvePts.push(new THREE.Vector3(gx, gy, gz));
    }
    const curve = new THREE.CatmullRomCurve3(curvePts);
    const segCount = Math.max(16, Math.floor(spanLen / 0.56));
    const upRef = new THREE.Vector3(0, 1, 0);
    const tmpM = new THREE.Matrix4();
    const tmpQ = new THREE.Quaternion();
    const tmpX = new THREE.Vector3();
    const tmpY = new THREE.Vector3();
    const tmpZ = new THREE.Vector3();
    for (let j = 0; j < segCount; j++) {
      const t0 = j / segCount;
      const t1 = (j + 1) / segCount;
      const tm = (t0 + t1) * 0.5;
      const p0 = curve.getPoint(t0);
      const p1 = curve.getPoint(t1);
      const mid = p0.clone().add(p1).multiplyScalar(0.5);
      const segLen = p0.distanceTo(p1) * 1.24;
      tmpX.subVectors(p1, p0).normalize();
      tmpZ.crossVectors(tmpX, upRef).normalize();
      if (tmpZ.lengthSq() < 1e-4) tmpZ.set(1, 0, 0);
      tmpY.crossVectors(tmpZ, tmpX).normalize();
      tmpM.makeBasis(tmpX, tmpY, tmpZ);
      tmpQ.setFromRotationMatrix(tmpM);
      const fullness = (0.30 + Math.sin(tm * Math.PI) * 0.10) * (0.90 + ((j * 7 + idx) % 5) * 0.05);
      for (let f = 0; f < 3; f++) {
        const card = new THREE.PlaneGeometry(segLen, fullness);
        card.rotateX((f / 3) * Math.PI + ((j * 13 + idx * 5) % 11) * 0.27);
        card.applyQuaternion(tmpQ);
        card.translate(mid.x, mid.y, mid.z);
        garlandSwagParts.push(nonIdx(card));
      }
      if (j > 0 && j < segCount - 1 && j % 3 === 1) {
        for (const rSide of [-1, 1]) {
          const rLen = 0.44 + ((j + idx) % 3) * 0.14;
          const rib = new THREE.PlaneGeometry(0.068, rLen);
          rib.translate(0, -rLen * 0.5, 0);
          rib.rotateZ(rSide * 0.18 + Math.sin(j * 1.7 + idx) * 0.12);
          rib.rotateY(yaw + rSide * 0.42);
          rib.translate(mid.x, mid.y - 0.04, mid.z);
          garlandRibbonParts.push(nonIdx(rib));
        }
      }
    }
  });
  poleIM.instanceMatrix.needsUpdate = true;
  finialIM.instanceMatrix.needsUpdate = true;
  poleBannerIM.instanceMatrix.needsUpdate = true;
  poleBannerIM.instanceColor.needsUpdate = true;
  const garlandSwagsMesh = new THREE.Mesh(mergeGeometries(garlandSwagParts, false), oliveGarlandMat);
  garlandSwagsMesh.name = 'panathenaic-olive-garlands';
  garlandSwagsMesh.castShadow = false; garlandSwagsMesh.userData.castShadow = false;
  const garlandRibbonsMesh = new THREE.Mesh(mergeGeometries(garlandRibbonParts, false), garlandRibbonMat);
  garlandRibbonsMesh.name = 'panathenaic-garland-ribbons';
  garlandRibbonsMesh.castShadow = false; garlandRibbonsMesh.userData.castShadow = false;
  g.add(poleIM, finialIM, poleBannerIM, garlandSwagsMesh, garlandRibbonsMesh);

  // ---- 4. ACROPOLIS MASON'S WOODEN TIMBER CRANE (POLYSPASTOS) & SUSPENDED MARBLE COLUMN DRUM (V2!) ----
  {
    const cx = 22.0, cz = -50.0, rotY = -0.62;
    const cg = new THREE.Group();
    cg.name = 'acropolis-masons-polyspastos-crane';
    cg.position.set(cx, heightAt(cx, cz), cz);
    cg.rotation.y = rotY;

    // Twin A-frame timber sheer-legs leaning forward + cross-braces + capstan windlass drum
    const craneWood = mergeGeometries([
      boxG(4.4, 0.22, 0.28, 0, 0.11, -1.2), // timber sill beam
      ropeG(-1.65, 0.15, -1.2, -0.18, 6.4, 1.35, 0.14), // left sheer-leg
      ropeG(1.65, 0.15, -1.2, 0.18, 6.4, 1.35, 0.14),   // right sheer-leg
      boxG(2.6, 0.14, 0.14, 0, 2.2, -0.35),             // lower cross-brace
      boxG(1.6, 0.14, 0.14, 0, 4.3, 0.50),              // upper cross-brace
      // Capstan windlass drum & spoked turn-bars
      nonIdx(new THREE.CylinderGeometry(0.18, 0.18, 2.35, 10).rotateZ(Math.PI / 2).translate(0, 1.15, -0.82)),
      boxG(0.08, 1.25, 0.08, 1.32, 1.15, -0.82, 0.35),
      boxG(0.08, 1.25, 0.08, 1.32, 1.15, -0.82, 1.92),
      // Rear stabilizing timber guy-ropes + hoist tackle ropes
      ropeG(0, 6.35, 1.35, -1.9, 0.05, -4.4, 0.026),
      ropeG(0, 6.35, 1.35, 1.9, 0.05, -4.4, 0.026),
      ropeG(0, 6.25, 1.35, 0, 1.25, -0.82, 0.024), // windlass lead line
      ropeG(0, 6.15, 1.35, 0, 2.65, 1.35, 0.028),  // main vertical hoist cable
      ropeG(-0.08, 6.15, 1.35, -0.08, 2.65, 1.35, 0.022),
      ropeG(0.08, 6.15, 1.35, 0.08, 2.65, 1.35, 0.022),
    ], false);
    const craneWoodM = new THREE.Mesh(craneWood, timber);
    craneWoodM.castShadow = true; craneWoodM.receiveShadow = true;

    // Bronze pulley block + iron lewis lifting tongs
    const craneBronze = mergeGeometries([
      boxG(0.28, 0.42, 0.22, 0, 6.10, 1.35),
      boxG(0.24, 0.36, 0.20, 0, 2.72, 1.35),
      nonIdx(new THREE.TorusGeometry(0.12, 0.03, 6, 10).translate(0, 2.48, 1.35)),
    ], false);
    const craneBronzeM = new THREE.Mesh(craneBronze, bronze);
    craneBronzeM.castShadow = false; craneBronzeM.userData.castShadow = false;

    // Suspended carved Pentelic marble column drum mid-hoist + resting dressed ashlar block below!
    const craneStone = mergeGeometries([
      nonIdx(new THREE.CylinderGeometry(0.56, 0.58, 0.92, 16).translate(0, 1.95, 1.35)),
      boxG(1.45, 0.54, 0.86, 1.55, 0.27, 1.05, 0, 0.22),
    ], false);
    const craneStoneM = new THREE.Mesh(craneStone, marble);
    craneStoneM.castShadow = true; craneStoneM.receiveShadow = true;
    cg.add(craneWoodM, craneBronzeM, craneStoneM);
    g.add(cg);
  }

  // ---- 5. BURNING BRONZE INCENSE THYMIATERIA WITH RISING SOFT TRANSLUCENT SMOKE WISPS (V2, V4, V6, V9) ----
  const thymiaterionGeo = mergeGeometries([
    // Fluted bronze tripod feet + slender tall stem + incense bowl + perforated finial
    boxG(0.38, 0.08, 0.08, 0, 0.06, 0, 0, 0),
    boxG(0.38, 0.08, 0.08, 0, 0.06, 0, 0, Math.PI / 3),
    boxG(0.38, 0.08, 0.08, 0, 0.06, 0, 0, -Math.PI / 3),
    nonIdx(new THREE.CylinderGeometry(0.035, 0.055, 1.28, 8).translate(0, 0.70, 0)),
    nonIdx(new THREE.CylinderGeometry(0.24, 0.09, 0.22, 12).translate(0, 1.38, 0)),
    nonIdx(new THREE.TorusGeometry(0.24, 0.024, 6, 12).rotateX(Math.PI / 2).translate(0, 1.48, 0)),
  ], false);
  const thymEmberGeo = nonIdx(new THREE.SphereGeometry(0.16, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55).scale(1.0, 0.45, 1.0).translate(0, 1.46, 0));
  // Crossed vertical translucent smoke ribbons rising 2.6m from the incense bowl
  const smokeRibbonParts = [];
  for (let r = 0; r < 2; r++) {
    const plane = new THREE.PlaneGeometry(0.68, 2.65, 2, 10);
    plane.rotateY((r * Math.PI) / 2 + 0.35);
    plane.translate(0, 2.80, 0);
    smokeRibbonParts.push(nonIdx(plane));
  }
  const smokeGeo = mergeGeometries(smokeRibbonParts, false);

  const thymSpots = [
    // Acropolis altars (V2!)
    [-104.5, -33.0], [-66.5, -31.0], [-18.5, -39.0], [13.5, -54.0],
    // Agora Altar of 12 Gods & Stoa of Zeus forecourt (V4 — curling incense at both corners of Altar of 12 Gods!)
    [-367.8, -471.2], [-355.0, -470.8], [-347.2, -466.8], [-350.2, -469.4],
    // Theatre of Dionysus & Kerameikos altars (V6 & V9!)
    [83.5, 143.0], [114.8, 145.2], [-716.8, -822.8], [-734.8, -842.8],
  ];
  const thymIM = new THREE.InstancedMesh(thymiaterionGeo, bronze, thymSpots.length);
  const thymEmberIM = new THREE.InstancedMesh(thymEmberGeo, forgeEmberMat, thymSpots.length);
  const smokeIM = new THREE.InstancedMesh(smokeGeo, smokeMat, thymSpots.length);
  for (const im of [thymIM, thymEmberIM, smokeIM]) {
    im.castShadow = false;
    im.userData.castShadow = false;
  }
  thymSpots.forEach(([x, z], i) => {
    dummy.position.set(x, propSurfaceY(x, z), z);
    dummy.rotation.set(0, i * 0.85, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    thymIM.setMatrixAt(i, dummy.matrix);
    thymEmberIM.setMatrixAt(i, dummy.matrix);
    smokeIM.setMatrixAt(i, dummy.matrix);
  });
  thymIM.instanceMatrix.needsUpdate = true;
  thymEmberIM.instanceMatrix.needsUpdate = true;
  smokeIM.instanceMatrix.needsUpdate = true;
  g.add(thymIM, thymEmberIM, smokeIM);

  return g;
}

/**
 * V4 OVERHAUL 1 — LUSH DIONYSIAN SANCTUARY & THEATRE OF DIONYSUS (View 6):
 *   - 8 lush grapevine-covered cedar arbors with draped vine foliage & hanging purple grape clusters
 *   - Fitted weathered limestone sanctuary paving paths + bevelled stone curbing connecting Odeion,
 *     Reclining Dionysus, Standing Sophocles & Theatre parodoi
 *   - Choregic Tripod Avenue (8 bronze victory tripods on stepped Pentelic pedestals)
 *   - Carved stone benches, ribbed terracotta wine pithoi & Poly Haven festival amphorae
 */
function buildDionysianSanctuaryOverhaul(propPools) {
  const g = new THREE.Group();
  g.name = 'v4-dionysian-sanctuary-overhaul';

  const timber = marbleMaterial({ variant: 'timber', tint: 0x7c5a3a });
  const limestone = marbleMaterial({ variant: 'weathered', tint: 0xc5b69d, roughness: 0.78 });
  const curbStone = marbleMaterial({ variant: 'poros', tint: 0xb2a186, roughness: 0.84 });
  const pentelic = marbleMaterial({ variant: 'pentelic', tint: 0xd8cbb4 });
  const bronze = bronzeMaterial();
  const terraPithos = marbleMaterial({ variant: 'terracotta', tint: 0xb8623d });

  // Muted authentic Mediterranean dark olive-vine green (ZERO neon lime or Play-Doh green!)
  const vineLeafMat = new THREE.MeshStandardNodeMaterial({ color: 0x3b5025, roughness: 0.86, metalness: 0.0 });
  const vn = mx_noise_float(positionWorld.mul(3.1)).mul(0.5).add(0.5);
  vineLeafMat.colorNode = mix(color(0x253517), color(0x526634), vn);

  // Deep Dionysian purple wine-grape cluster material
  const grapeMat = new THREE.MeshStandardNodeMaterial({ color: 0x3b1846, roughness: 0.42, metalness: 0.04 });
  const gn = mx_noise_float(positionWorld.mul(6.5)).mul(0.5).add(0.5);
  grapeMat.colorNode = mix(color(0x280d34), color(0x5c2468), gn);

  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const nVec = new THREE.Vector3();
  const qSlope = new THREE.Quaternion();
  const qYaw = new THREE.Quaternion();
  const M = new THREE.Matrix4();
  const P = new THREE.Vector3();
  const S = new THREE.Vector3();
  const rnd = mulberry32(406601);

  // ---- 1. LUSH GRAPEVINE-COVERED WOODEN ARBORS & PERGOLAS ----
  const arborW = 6.2, arborD = 4.4, arborH = 3.15;
  const arborTimberGeo = mergeGeometries([
    // 4 thick cedar corner posts (sunk -0.9m for sloped V6 terrain!)
    boxG(0.24, arborH + 0.9, 0.24, -arborW * 0.46, arborH * 0.5 - 0.45, -arborD * 0.44),
    boxG(0.24, arborH + 0.9, 0.24,  arborW * 0.46, arborH * 0.5 - 0.45, -arborD * 0.44),
    boxG(0.24, arborH + 0.9, 0.24, -arborW * 0.46, arborH * 0.5 - 0.45,  arborD * 0.44),
    boxG(0.24, arborH + 0.9, 0.24,  arborW * 0.46, arborH * 0.5 - 0.45,  arborD * 0.44),
    // Angled knee-braces
    boxG(0.14, 0.85, 0.14, -arborW * 0.40, arborH - 0.35, -arborD * 0.44, 0, 0, -0.68),
    boxG(0.14, 0.85, 0.14,  arborW * 0.40, arborH - 0.35, -arborD * 0.44, 0, 0,  0.68),
    boxG(0.14, 0.85, 0.14, -arborW * 0.40, arborH - 0.35,  arborD * 0.44, 0, 0, -0.68),
    boxG(0.14, 0.85, 0.14,  arborW * 0.40, arborH - 0.35,  arborD * 0.44, 0, 0,  0.68),
    // Heavy main eaves girders
    boxG(arborW + 0.7, 0.20, 0.20, 0, arborH, -arborD * 0.44),
    boxG(arborW + 0.7, 0.20, 0.20, 0, arborH,  arborD * 0.44),
    // 9 overhead trellis rafters
    ...[-2.8, -2.1, -1.4, -0.7, 0, 0.7, 1.4, 2.1, 2.8].map((rx) => boxG(0.11, 0.14, arborD + 0.6, rx, arborH + 0.14, 0)),
    // Longitudinal vine purlins
    ...[-1.6, -0.8, 0, 0.8, 1.6].map((rz) => boxG(arborW + 0.5, 0.08, 0.08, 0, arborH + 0.23, rz)),
  ], false);

  // P1-3 FIX (T30): Thick mounded 3D Mediterranean Dionysian grapevine roof blanket + cascading vertical eave curtains (`0.45..0.95m`)!
  const vineCanopyParts = [];
  const arbRnd = mulberry32(406612);
  for (let vx = -3.05; vx <= 3.06; vx += 0.42) {
    for (let vz = -2.15; vz <= 2.16; vz += 0.44) {
      const edgeA = Math.max(Math.abs(vx) / (arborW * 0.5), Math.abs(vz) / (arborD * 0.5));
      if (edgeA > 0.90 && arbRnd() < 0.35) continue;
      if (arbRnd() < 0.08) continue;
      for (let c = 0; c < 3; c++) {
        const s = 0.62 + arbRnd() * 0.30;
        const leaf = new THREE.PlaneGeometry(s, s);
        // Steeply angled overlapping vine mounds (`arborH + 0.10 .. +0.58m`) -> thick lush 3D volume at eye level in T11!
        leaf.rotateX(-Math.PI * 0.5 + (arbRnd() - 0.5) * 1.15);
        leaf.rotateY(arbRnd() * Math.PI * 2);
        leaf.rotateZ((arbRnd() - 0.5) * 0.68);
        const moundH = 0.34 * Math.max(0.0, 1.0 - edgeA * 0.65);
        leaf.translate(
          vx + (arbRnd() - 0.5) * 0.34,
          arborH + 0.14 + moundH + (arbRnd() - 0.5) * 0.24,
          vz + (arbRnd() - 0.5) * 0.34,
        );
        vineCanopyParts.push(nonIdx(leaf));
      }
    }
  }
  // Cascading vertical grapevine leaf curtains draping `0.45..0.95m` down ALL 4 eaves & girders (`T11 (0-24%, 64-70%)`)!
  for (let vx = -3.0; vx <= 3.01; vx += 0.38) {
    for (const sideZ of [-1, 1]) {
      const dropLen = 0.42 + arbRnd() * 0.52;
      for (let dy = 0.0; dy < dropLen; dy += 0.28) {
        const cur = new THREE.PlaneGeometry(0.46 + arbRnd() * 0.18, 0.48 + arbRnd() * 0.18);
        cur.rotateY((arbRnd() - 0.5) * 0.9 + (sideZ < 0 ? Math.PI : 0));
        cur.rotateX((arbRnd() - 0.5) * 0.45);
        cur.translate(vx + (arbRnd() - 0.5) * 0.16, arborH + 0.06 - dy, sideZ * (arborD * 0.46 + 0.06 + (arbRnd() - 0.5) * 0.14));
        vineCanopyParts.push(nonIdx(cur));
      }
    }
  }
  for (let vz = -1.95; vz <= 1.96; vz += 0.40) {
    for (const sideX of [-1, 1]) {
      const dropLen = 0.40 + arbRnd() * 0.50;
      for (let dy = 0.0; dy < dropLen; dy += 0.28) {
        const cur = new THREE.PlaneGeometry(0.46 + arbRnd() * 0.18, 0.48 + arbRnd() * 0.18);
        cur.rotateY(Math.PI * 0.5 + (arbRnd() - 0.5) * 0.9);
        cur.rotateX((arbRnd() - 0.5) * 0.45);
        cur.translate(sideX * (arborW * 0.48 + 0.06 + (arbRnd() - 0.5) * 0.14), arborH + 0.06 - dy, vz + (arbRnd() - 0.5) * 0.16);
        vineCanopyParts.push(nonIdx(cur));
      }
    }
  }
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      for (let h = 0.65; h < arborH; h += 0.48) {
        const ang = h * 2.8 + sx;
        const sprig = new THREE.PlaneGeometry(0.32, 0.32);
        sprig.rotateY(ang);
        sprig.rotateZ(0.35);
        sprig.translate(
          sx * (arborW * 0.46) + Math.cos(ang) * 0.16,
          h,
          sz * (arborD * 0.44) + Math.sin(ang) * 0.16,
        );
        vineCanopyParts.push(nonIdx(sprig));
      }
    }
  }
  const arborVineGeo = mergeGeometries(vineCanopyParts, false);

  // Rich hanging dark-amethyst wine-grape clusters dangling visibly beneath the trellis rafters (`T11` eye level!)
  const grapeParts = [];
  for (let gx = -2.5; gx <= 2.51; gx += 0.82) {
    for (let gz = -1.6; gz <= 1.61; gz += 0.92) {
      const cone = new THREE.ConeGeometry(0.18, 0.48, 6);
      cone.rotateX(Math.PI);
      cone.translate(gx + Math.sin(gx + gz) * 0.18, arborH - 0.22 - (Math.abs(Math.sin(gx * 3.1)) * 0.18), gz + Math.cos(gx * 2) * 0.14);
      grapeParts.push(nonIdx(cone));
    }
  }
  const arborGrapeGeo = mergeGeometries(grapeParts, false);

  const arborSpots = [
    // West Sanctuary Dionysian Vine Arcade (strictly clear of Dionysus Reflecting Court (66, 160, r=20m)!)
    { x: 64,  z: 124, ry: 0.24 },
    { x: 70,  z: 136, ry: 0.20 },
    // East Sanctuary Vine Arcade (bridging between Reclining Dionysus & Odeion steps in V6!)
    { x: 124, z: 124, ry: -0.22 },
    { x: 131, z: 138, ry: -0.26 },
    { x: 137, z: 152, ry: -0.18 },
    // Mid-South Sanctuary Festival Arbor near Temple of Dionysus approach
    { x: 118, z: 156, ry: -0.12 },
  ];

  const arbTimberIM = new THREE.InstancedMesh(arborTimberGeo, timber, arborSpots.length);
  const arbVineIM = new THREE.InstancedMesh(arborVineGeo, createGrapeVineLeafMaterial(), arborSpots.length);
  const arbGrapeIM = new THREE.InstancedMesh(arborGrapeGeo, grapeMat, arborSpots.length);
  for (const im of [arbTimberIM, arbVineIM, arbGrapeIM]) {
    im.castShadow = false;
    im.userData.castShadow = false;
    im.receiveShadow = true;
  }
  arborSpots.forEach((p, i) => {
    dummy.position.set(p.x, propSurfaceY(p.x, p.z), p.z);
    dummy.rotation.set(0, p.ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    arbTimberIM.setMatrixAt(i, dummy.matrix);
    arbVineIM.setMatrixAt(i, dummy.matrix);
    arbGrapeIM.setMatrixAt(i, dummy.matrix);
  });
  arbTimberIM.instanceMatrix.needsUpdate = true;
  arbVineIM.instanceMatrix.needsUpdate = true;
  arbGrapeIM.instanceMatrix.needsUpdate = true;
  g.add(arbTimberIM, arbVineIM, arbGrapeIM);

  // ---- 2. 406 BCE WEATHERED OLD PAVED SANCTUARY THRESHING/FESTIVAL FLOOR & AWNING CLUSTER (07!) ----
  // Softly blended worn stone slabs half-drifted with Attic beaten earth & dust (NO sharp concentric bullseye decal!)
  const sanctuaryPavingMat = (() => {
    const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.93, metalness: 0.0 });
    m.name = 'v6-sanctuary-dionysus-multi-zone-plaza';
    const wp = positionWorld;
    const dx = wp.x.sub(float(99.0));
    const dz = wp.z.sub(float(136.0));
    const rEll = length(vec2(dx.div(14.2), dz.div(11.4))); // 0 center .. 1 outer ellipse curb

    const nBroad = mx_noise_float(vec3(wp.x.mul(0.09), float(1.3), wp.z.mul(0.09))).mul(0.5).add(0.5);
    const nMid = mx_noise_float(vec3(wp.x.mul(0.28), float(3.7), wp.z.mul(0.28))).mul(0.5).add(0.5);
    const nFine = mx_noise_float(vec3(wp.x.mul(1.35), float(6.1), wp.z.mul(1.35))).mul(0.5).add(0.5);

    // Strongly warped irregular stone-to-earth edges so worn paving breaks organically into earth (zero target rings!)
    const rWarp = rEll.add(nBroad.sub(0.5).mul(0.42)).add(nMid.sub(0.5).mul(0.26));

    // Irregular weathered flagstone slab joints (softened & partially filled with blown Attic earth)
    const sx = fract(wp.x.mul(0.68).add(nMid.mul(0.06)));
    const sz = fract(wp.z.mul(0.54).add(floor(wp.x.mul(0.68)).mul(0.37)).add(nMid.mul(0.05)));
    const slabJoint = smoothstep(0.0, 0.055, sx).mul(smoothstep(0.0, 0.055, float(1.0).sub(sx)))
      .mul(smoothstep(0.0, 0.055, sz)).mul(smoothstep(0.0, 0.055, float(1.0).sub(sz)));
    const slabId = fract(sin(floor(wp.x.mul(0.68)).mul(127.1).add(floor(wp.z.mul(0.54)).mul(311.7))).mul(43758.5453));

    // Gentle low-contrast worn stone patches near altar & perimeter, heavily broken up by blown earth drifts!
    const dirtDrift = smoothstep(0.32, 0.76, nBroad.mul(0.58).add(nMid.mul(0.42)));
    const innerPatch = float(1.0).sub(smoothstep(0.22, 0.52, rWarp)).mul(float(1.0).sub(dirtDrift.mul(0.55)));
    const outerPatch = smoothstep(0.62, 0.92, rWarp).mul(float(1.0).sub(dirtDrift.mul(0.62)));
    const stoneZone = clamp(innerPatch.add(outerPatch), 0.0, 0.78);

    // Soft trodden festival paths linking Reclining Dionysus, Odeion stairs & cistern
    const dNS = abs(dx.add(mx_noise_float(vec3(wp.z.mul(0.11), float(2.1), float(0.0))).mul(1.8)));
    const dEW = abs(dz.sub(float(6.0)).add(mx_noise_float(vec3(wp.x.mul(0.11), float(4.3), float(0.0))).mul(1.8)));
    const radialWalk = clamp(exp(dNS.div(2.8).mul(dNS.div(2.8)).negate()).add(exp(dEW.div(2.6).mul(dEW.div(2.6)).negate())), 0.0, 1.0);

    // Harmonized warm dusty-limestone paving & warm compacted Attic earth (60%+ less contrast -> organic old plaza!)
    const slabBase = mix(color(0x9a8970), color(0xac9a7f), slabId.mul(0.55).add(nBroad.mul(0.45)))
      .mul(float(0.86).add(slabJoint.mul(0.14)));

    let earthCol = mix(color(0x88755a), color(0x9d896b), nBroad.mul(0.58).add(nMid.mul(0.42)));
    earthCol = mix(earthCol, color(0x736047), clamp(radialWalk.mul(0.26).add(smoothstep(0.56, 0.86, nMid).mul(0.22)), 0.0, 0.38));
    earthCol = mix(earthCol, color(0xb09d72), smoothstep(0.76, 0.90, nFine).mul(0.24));

    let col = mix(earthCol, slabBase, stoneZone.mul(0.68));
    // Soft dusty olive-moss & chaff tucked into worn crevices near perimeter curb
    const curbMoss = smoothstep(0.66, 0.96, rWarp).mul(float(1.0).sub(slabJoint)).mul(smoothstep(0.42, 0.80, nMid)).mul(0.38);
    col = mix(col, color(0x636742), curbMoss);

    m.colorNode = col;
    m.normalNode = bumpMap(nFine.mul(0.55).add(nMid.mul(0.45)).sub(float(1.0).sub(slabJoint).mul(stoneZone).mul(0.28)), float(0.80));
    m.roughnessNode = clamp(mix(float(0.95), float(0.86), stoneZone).sub(radialWalk.mul(0.05)), 0.80, 0.97);
    return m;
  })();
  const sanctuaryCurbMat = marbleMaterial({ variant: 'poros', tint: 0xa69882, roughness: 0.88 });
  const paveGeos = [];
  const curbMats = [];

  const pushContinuousRibbon = (pts, width = 4.2) => {
    // Subdivide polyline into smooth terrain-conforming cross-sections (skirt -> edge -> crown -> edge -> skirt)
    const samplePts = [];
    for (let s = 0; s < pts.length - 1; s++) {
      const [x0, z0] = pts[s];
      const [x1, z1] = pts[s + 1];
      const dx = x1 - x0, dz = z1 - z0;
      const len = Math.hypot(dx, dz);
      const dirX = dx / Math.max(len, 1e-4), dirZ = dz / Math.max(len, 1e-4);
      const rx = -dirZ, rz = dirX;
      const yaw = Math.atan2(dirX, dirZ) - Math.PI * 0.5;
      const steps = Math.max(2, Math.round(len / 1.8));
      const stepL = len / steps;
      for (let k = 0; k < steps; k++) {
        const t = k / steps;
        samplePts.push({ x: x0 + dx * t, z: z0 + dz * t, rx, rz });
        // Bevelled curb stones flanking both sides of the sanctuary path
        const tc = (k + 0.5) / steps;
        const cx = x0 + dx * tc;
        const cz = z0 + dz * tc;
        for (const side of [-1, 1]) {
          const kx = cx + rx * (side * (width * 0.5 + 0.22));
          const kz = cz + rz * (side * (width * 0.5 + 0.22));
          const ky = heightAt(kx, kz);
          const [nx, ny, nz] = normalAt(kx, kz, 2.2);
          nVec.set(nx, ny, nz).normalize();
          qSlope.setFromUnitVectors(up, nVec);
          qYaw.setFromAxisAngle(up, yaw);
          qSlope.multiply(qYaw);
          P.set(kx, ky - 0.26, kz);
          S.set(stepL * 0.98, 0.68, 0.36);
          M.compose(P, qSlope, S);
          curbMats.push(M.clone());
        }
      }
      if (s === pts.length - 2) {
        samplePts.push({ x: x1, z: z1, rx, rz });
      }
    }
    const halfW = width * 0.5;
    const profX = [-halfW - 0.28, -halfW, 0, halfW, halfW + 0.28];
    const profY = [-0.18, 0.055, 0.085, 0.055, -0.18];
    const cols = profX.length;
    const rows = samplePts.length;
    const pos = [];
    const uvs = [];
    const idx = [];
    for (let r = 0; r < rows; r++) {
      const sp = samplePts[r];
      for (let c = 0; c < cols; c++) {
        const wx = sp.x + sp.rx * profX[c];
        const wz = sp.z + sp.rz * profX[c];
        const wy = heightAt(wx, wz) + profY[c];
        pos.push(wx, wy, wz);
        uvs.push(wx * 0.25, wz * 0.25);
      }
    }
    for (let r = 0; r < rows - 1; r++) {
      for (let c = 0; c < cols - 1; c++) {
        const a = r * cols + c;
        const b = a + 1;
        const d = (r + 1) * cols + c;
        const e = d + 1;
        idx.push(a, b, d, b, e, d);
      }
    }
    const gRibbon = new THREE.BufferGeometry();
    gRibbon.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    gRibbon.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    gRibbon.setIndex(idx);
    gRibbon.computeVertexNormals();
    paveGeos.push(nonIdx(gRibbon));
  };

  // Path A: Odeion West Portico steps -> Reclining Dionysus -> cleanly into Theatre West parodos behind skene wing!
  pushContinuousRibbon([[146, 130], [124, 130], [104, 128], [86, 125], [78, 120], [77, 113]], 4.0);
  // Path B: Theatre East parodos -> Reclining Dionysus -> Standing Sophocles -> Temple of Dionysus!
  pushContinuousRibbon([[112, 114], [102, 126], [103, 146], [106, 162]], 4.0);
  // Path C: Sanctuary West Festival Promenade (linking West vine arbors to Sophocles plaza & Odeion south steps)
  pushContinuousRibbon([[72, 142], [88, 146], [104, 148], [124, 146], [144, 142]], 3.6);

  // Seamless continuous organic elliptical limestone courtyard terrace around Reclining Dionysus & Sophocles
  // (conforms smoothly to South Slope terrain with tucked ground skirt — ZERO grid, ZERO alternating tiles!)
  {
    const cx = 99, cz = 136, rx = 14.2, rz = 11.4;
    const rings = 10, segs = 40;
    const pos = [];
    const uvs = [];
    const idx = [];
    // Center vertex
    const cy0 = heightAt(cx, cz) + 0.09;
    pos.push(cx, cy0, cz);
    uvs.push(cx * 0.25, cz * 0.25);
    for (let r = 1; r <= rings; r++) {
      const frac = r / rings;
      const isSkirt = r === rings;
      const radMul = isSkirt ? 1.035 : frac;
      const yLift = isSkirt ? -0.18 : (0.09 - Math.pow(frac, 3.0) * 0.04);
      for (let s = 0; s < segs; s++) {
        const ang = (s / segs) * Math.PI * 2;
        // Subtle organic boundary wave so terrace feels hand-fitted rather than a machine circle
        const organic = 1.0 + 0.035 * Math.sin(ang * 3.0 + 0.6) + 0.022 * Math.cos(ang * 5.0 - 0.4);
        const wx = cx + Math.cos(ang) * rx * radMul * organic;
        const wz = cz + Math.sin(ang) * rz * radMul * organic;
        const wy = heightAt(wx, wz) + yLift;
        pos.push(wx, wy, wz);
        uvs.push(wx * 0.25, wz * 0.25);
      }
    }
    // Inner fan triangles
    for (let s = 0; s < segs; s++) {
      const a = 1 + s;
      const b = 1 + ((s + 1) % segs);
      idx.push(0, b, a);
    }
    // Concentric rings
    for (let r = 1; r < rings; r++) {
      const base0 = 1 + (r - 1) * segs;
      const base1 = 1 + r * segs;
      for (let s = 0; s < segs; s++) {
        const sn = (s + 1) % segs;
        const a = base0 + s;
        const b = base0 + sn;
        const d = base1 + s;
        const e = base1 + sn;
        idx.push(a, b, d, b, e, d);
      }
    }
    const courtGeo = new THREE.BufferGeometry();
    courtGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    courtGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    courtGeo.setIndex(idx);
    courtGeo.computeVertexNormals();
    paveGeos.push(nonIdx(courtGeo));

    // Fitted bevelled stone perimeter curb framing the oval limestone courtyard (leaves clean gaps at path entries!)
    const nCurb = 36;
    const pathEntries = [[113, 130], [85, 126], [103, 125], [103, 147], [86, 146], [112, 146]];
    for (let s = 0; s < nCurb; s++) {
      const ang = (s / nCurb) * Math.PI * 2;
      const organic = 1.0 + 0.035 * Math.sin(ang * 3.0 + 0.6) + 0.022 * Math.cos(ang * 5.0 - 0.4);
      const kx = cx + Math.cos(ang) * (rx + 0.18) * organic;
      const kz = cz + Math.sin(ang) * (rz + 0.18) * organic;
      if (pathEntries.some(([px, pz]) => Math.hypot(kx - px, kz - pz) < 3.4)) continue;
      // Tangent along ellipse
      const tx = -Math.sin(ang) * rx;
      const tz =  Math.cos(ang) * rz;
      const yaw = Math.atan2(tx, tz) - Math.PI * 0.5;
      const segArc = (Math.PI * 2 / nCurb) * Math.hypot(tx, tz);
      const ky = heightAt(kx, kz);
      const [nx, ny, nz] = normalAt(kx, kz, 2.2);
      nVec.set(nx, ny, nz).normalize();
      qSlope.setFromUnitVectors(up, nVec);
      qYaw.setFromAxisAngle(up, yaw);
      qSlope.multiply(qYaw);
      P.set(kx, ky - 0.14, kz);
      S.set(segArc * 0.98, 0.82, 0.58);
      M.compose(P, qSlope, S);
      curbMats.push(M.clone());
    }
  }

  const sanctuaryCourtMesh = new THREE.Mesh(mergeGeometries(paveGeos, false), sanctuaryPavingMat);
  sanctuaryCourtMesh.name = 'v6-sanctuary-dionysus-beaten-earth-court';
  sanctuaryCourtMesh.castShadow = false;
  sanctuaryCourtMesh.userData.castShadow = false;
  sanctuaryCourtMesh.receiveShadow = true;

  const curbIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), sanctuaryCurbMat, curbMats.length);
  for (let i = 0; i < curbMats.length; i++) curbIM.setMatrixAt(i, curbMats[i]);
  curbIM.instanceMatrix.needsUpdate = true;
  curbIM.castShadow = false; curbIM.userData.castShadow = false; curbIM.receiveShadow = true;
  g.add(sanctuaryCourtMesh, curbIM);

  // Round 31 [07]: Classical Dionysia Festival Awning Cluster & Central Forecourt Offering Altar
  // Adds lively midground focal texture right on the flanks of 07's foreground plaza (castShadow = false!)
  {
    const awningMatA = createWovenCanvasMaterial({ animateBreeze: true, sssGain: 0.35, baseTint: 0xc2b296 }); // Sun-bleached flax
    const awningMatB = createWovenCanvasMaterial({ animateBreeze: true, sssGain: 0.35, baseTint: 0x9a5c46 }); // Muted madder-terracotta
    const festStalls = [
      { x:  86.2, z: 144.2, ry:  0.48, mat: awningMatA }, // West flank beside cistern gatherers
      { x: 112.4, z: 143.8, ry: -0.52, mat: awningMatB }, // East flank beside Odeion stair gatherers
    ];
    const postTimberGeos = [];
    const tableTimberGeos = [];
    const amphGeos = [];
    const ampP = [
      new THREE.Vector2(0.015, 0.0), new THREE.Vector2(0.06, 0.07), new THREE.Vector2(0.16, 0.28),
      new THREE.Vector2(0.17, 0.44), new THREE.Vector2(0.07, 0.62), new THREE.Vector2(0.095, 0.72),
    ];
    for (const st of festStalls) {
      const sg = new THREE.Group();
      const sy = propSurfaceY(st.x, st.z);
      sg.position.set(st.x, sy, st.z);
      sg.rotation.y = st.ry;
      // 4 dark cedar corner posts + eaves + slanted woven linen canopy
      const wS = 3.2, dS = 2.2, hF = 2.45, hB = 2.05;
      const fGeos = [
        boxG(0.11, hF + 0.4, 0.11, -wS * 0.46, hF * 0.5 - 0.2,  dS * 0.44),
        boxG(0.11, hF + 0.4, 0.11,  wS * 0.46, hF * 0.5 - 0.2,  dS * 0.44),
        boxG(0.11, hB + 0.4, 0.11, -wS * 0.46, hB * 0.5 - 0.2, -dS * 0.44),
        boxG(0.11, hB + 0.4, 0.11,  wS * 0.46, hB * 0.5 - 0.2, -dS * 0.44),
        boxG(wS + 0.2, 0.09, 0.09, 0, hF - 0.05,  dS * 0.44),
        boxG(wS + 0.2, 0.09, 0.09, 0, hB - 0.05, -dS * 0.44),
        // Market counter table & front trestle legs
        boxG(2.4, 0.08, 0.82, 0, 0.82, 0.18),
        boxG(0.10, 0.82, 0.72, -1.02, 0.41, 0.18),
        boxG(0.10, 0.82, 0.72,  1.02, 0.41, 0.18),
      ];
      const fMesh = new THREE.Mesh(mergeGeometries(fGeos, false), timber);
      fMesh.castShadow = false; fMesh.userData.castShadow = false; fMesh.receiveShadow = true;
      const cGeo = new THREE.PlaneGeometry(wS + 0.35, dS + 0.45, 4, 4);
      cGeo.rotateX(-Math.PI * 0.5 + 0.18);
      cGeo.translate(0, (hF + hB) * 0.5 + 0.06, 0);
      const cMesh = new THREE.Mesh(cGeo, st.mat);
      cMesh.castShadow = false; cMesh.userData.castShadow = false; cMesh.receiveShadow = true;
      sg.add(fMesh, cMesh);
      g.add(sg);

      // Cluster 3 terracotta amphorae & CC0 baskets right beside each festival awning
      const ca = Math.cos(st.ry), sa = Math.sin(st.ry);
      const locW = (lx, lz) => [st.x + lx * ca + lz * sa, st.z - lx * sa + lz * ca];
      for (const [lx, lz, sc] of [[-1.55, 0.65, 1.0], [-1.30, 0.95, 0.88], [1.45, 0.70, 0.96]]) {
        const [ax, az] = locW(lx, lz);
        const ag = nonIdx(new THREE.LatheGeometry(ampP, 10));
        ag.scale(sc, sc, sc);
        ag.translate(ax, propSurfaceY(ax, az), az);
        amphGeos.push(ag);
      }
      if (propPools) {
        const [bx, bz] = locW(1.25, 0.95);
        propPools.wickerBasket1.push({ x: bx, y: propSurfaceY(bx, bz), z: bz, ry: st.ry + 0.5, sc: 0.98 });
        const [bx2, bz2] = locW(-0.4, 0.25);
        propPools.wickerBasket2.push({ x: bx2, y: sy + 0.86, z: bz2, ry: st.ry, sc: 0.86 });
      }
    }
    if (amphGeos.length) {
      const aM = new THREE.Mesh(mergeGeometries(amphGeos, false), terraPithos);
      aM.name = 'v6-festival-awning-amphorae';
      aM.castShadow = false; aM.userData.castShadow = false; aM.receiveShadow = true;
      g.add(aM);
    }

    // Low carved round marble forecourt offering altar dais at the center of the textured medallion (99, 136)
    const ay0 = propSurfaceY(99.0, 136.0);
    const altarGrp = new THREE.Group();
    altarGrp.position.set(99.0, ay0, 136.0);
    const aStep = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.56, 0.24, 18), curbStone);
    aStep.position.y = 0.12; aStep.castShadow = false; aStep.userData.castShadow = false; aStep.receiveShadow = true;
    const aDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.78, 0.86, 16), pentelic);
    aDrum.position.y = 0.67; aDrum.castShadow = false; aDrum.userData.castShadow = false; aDrum.receiveShadow = true;
    const aCap = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.76, 0.14, 16), pentelic);
    aCap.position.y = 1.15; aCap.castShadow = false; aCap.userData.castShadow = false; aCap.receiveShadow = true;
    const aBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.22, 0.26, 14), bronze);
    aBowl.position.y = 1.34; aBowl.castShadow = false; aBowl.userData.castShadow = false; aBowl.receiveShadow = true;
    altarGrp.add(aStep, aDrum, aCap, aBowl);
    g.add(altarGrp);
  }

  // ---- 3. CHOREGIC TRIPOD AVENUE (8 Bronze Victory Tripods on Stepped Pentelic Pedestals!) ----
  const pedGeo = mergeGeometries([
    boxG(1.55, 0.65, 1.55, 0, 0.02, 0),
    boxG(1.22, 0.24, 1.22, 0, 0.44, 0),
    boxG(0.88, 1.45, 0.88, 0, 1.28, 0),
    boxG(1.06, 0.16, 1.06, 0, 2.08, 0),
  ], false);
  const tripParts = [];
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2;
    const leg = new THREE.CylinderGeometry(0.04, 0.055, 1.28, 6);
    leg.translate(Math.cos(a) * 0.28, 2.74, Math.sin(a) * 0.28);
    tripParts.push(nonIdx(leg));
  }
  const bowl = new THREE.SphereGeometry(0.46, 12, 8, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58);
  bowl.translate(0, 3.44, 0);
  tripParts.push(nonIdx(bowl));
  const rimRing = new THREE.TorusGeometry(0.46, 0.045, 6, 14);
  rimRing.rotateX(Math.PI * 0.5);
  rimRing.translate(0, 3.46, 0);
  tripParts.push(nonIdx(rimRing));
  for (let k = 0; k < 2; k++) {
    const ear = new THREE.TorusGeometry(0.14, 0.028, 5, 10);
    ear.translate(k === 0 ? -0.46 : 0.46, 3.56, 0);
    tripParts.push(nonIdx(ear));
  }
  const tripodGeo = mergeGeometries(tripParts, false);

  const tripodSpots = [
    [138, 127], [128, 132], [118, 134], [112, 123],
    [84, 123],  [78, 132],  [86, 143],  [114, 146],
  ];
  const pedIM = new THREE.InstancedMesh(pedGeo, pentelic, tripodSpots.length);
  const tripIM = new THREE.InstancedMesh(tripodGeo, bronze, tripodSpots.length);
  for (const im of [pedIM, tripIM]) {
    im.castShadow = false; im.userData.castShadow = false; im.receiveShadow = true;
  }
  tripodSpots.forEach(([x, z], i) => {
    dummy.position.set(x, propSurfaceY(x, z), z);
    dummy.rotation.set(0, i * 0.45, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    pedIM.setMatrixAt(i, dummy.matrix);
    tripIM.setMatrixAt(i, dummy.matrix);
  });
  pedIM.instanceMatrix.needsUpdate = true;
  tripIM.instanceMatrix.needsUpdate = true;
  g.add(pedIM, tripIM);

  // ---- 4. CARVED STONE BENCHES, TERRACOTTA WINE PITHOI & FESTIVAL AMPHORAE ----
  const benchGeo = mergeGeometries([
    boxG(2.35, 0.14, 0.62, 0, 0.50, 0),
    boxG(0.24, 0.65, 0.56, -0.92, 0.14, 0),
    boxG(0.24, 0.65, 0.56,  0.92, 0.14, 0),
  ], false);
  const benchSpots = [
    [64, 124, 0.24], [70, 136, 0.20], [124, 124, -0.22], [131, 138, -0.26],
    [91, 133, 0.30], [107, 133, -0.30], [95, 149, 0.18], [115, 150, -0.18],
    // V6 East Theatre lawn & Sanctuary courtyard perimeter benches
    [127, 118, -0.52], [130, 130, -0.35],
  ];
  const benchIM = new THREE.InstancedMesh(benchGeo, pentelic, benchSpots.length);
  benchIM.castShadow = false; benchIM.userData.castShadow = false; benchIM.receiveShadow = true;
  benchSpots.forEach(([x, z, ry], i) => {
    dummy.position.set(x, propSurfaceY(x, z), z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    benchIM.setMatrixAt(i, dummy.matrix);
  });
  benchIM.instanceMatrix.needsUpdate = true;
  g.add(benchIM);

  // Ribbed Dionysian terracotta wine pithoi (large round-bellied festival storage jars!)
  const pithosProfile = [
    new THREE.Vector2(0.18, 0.0),
    new THREE.Vector2(0.42, 0.22),
    new THREE.Vector2(0.56, 0.64),
    new THREE.Vector2(0.48, 1.06),
    new THREE.Vector2(0.28, 1.24),
    new THREE.Vector2(0.36, 1.36),
    new THREE.Vector2(0.30, 1.38),
  ];
  const pithosGeo = nonIdx(new THREE.LatheGeometry(pithosProfile, 12));
  const pithosSpots = [
    [61.5, 122.5], [62.8, 121.8], [67.5, 136.5], [73.5, 150.5],
    [126.5, 122.2], [127.8, 123.4], [133.5, 136.8], [139.5, 150.2],
    [93.5, 126.8], [104.2, 126.5], [101.2, 146.5], [107.8, 146.2],
    [82.5, 118.2], [103.5, 118.4],
  ];
  const pithosIM = new THREE.InstancedMesh(pithosGeo, terraPithos, pithosSpots.length);
  pithosIM.castShadow = false; pithosIM.userData.castShadow = false; pithosIM.receiveShadow = true;
  pithosSpots.forEach(([x, z], i) => {
    const sc = 0.85 + (i % 4) * 0.10;
    dummy.position.set(x, propSurfaceY(x, z, -0.02), z);
    dummy.rotation.set(0, i * 1.1, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    pithosIM.setMatrixAt(i, dummy.matrix);
    // Pair with Poly Haven painted festival amphorae
    if (propPools) {
      const ax = x + 0.85, az = z + 0.45;
      const pool = i % 2 === 0 ? propPools.antiqueVases : propPools.ceramicVase2;
      pool.push({ x: ax, y: propSurfaceY(ax, az), z: az, ry: i * 1.7, sc: 0.92 + (i % 3) * 0.10 });
    }
  });
  pithosIM.instanceMatrix.needsUpdate = true;
  g.add(pithosIM);

  return g;
}

/**
 * V4 OVERHAUL 2 — LUSH KERAMEIKOS ATTIC VINEYARDS, ORCHARD TERRACE WALLS, POTTERY KILN COMPOUND
 * & CEMETERY GARDENS (View 9):
 *   - 10 terraced Classical Attic vineyard trellis rows with lush green grapevines & purple grapes
 *     transforming the empty left expanse outside the NW Themistoclean Wall
 *   - Low dry-stone orchard & garden terrace walls bordering Demosion Sema & Kerameikos tombs
 *   - Suburban Kerameikos Pottery Kiln Compound (3 domed brick kilns, glowing fireboxes, oak
 *     woodpiles & rows of drying terracotta amphorae)
 *   - Carved marble cemetery benches, ritual louteria water basins & flowering planter urns
 */
function buildKerameikosGardensVineyardsAndKilns(propPools) {
  const g = new THREE.Group();
  g.name = 'v4-kerameikos-gardens-vineyards-kilns';

  const stakeTimber = marbleMaterial({ variant: 'timber', tint: 0x6c4f33 });
  const dryStone = marbleMaterial({ variant: 'poros', tint: 0xa99b84, roughness: 0.90 });
  const kilnBrick = marbleMaterial({ variant: 'terracotta', tint: 0xab5536 });
  const pentelic = marbleMaterial({ variant: 'pentelic', tint: 0xd6c8b2 });
  const emberMat = createForgeEmberMaterial();
  const waterMat = createCalmWaterMaterial(0x283e42, 0x16262a, 0.22);
  const clayWaterMat = createCalmWaterMaterial(0x78634a, 0x564533, 0.36);

  // Botanical alpha-cutout multi-lobed grapevine foliage material (ZERO flat N64 origami triangles!)
  const vineMat = createGrapeVineLeafMaterial();
  const bushMat = new THREE.MeshStandardNodeMaterial({ color: 0x3b5326, roughness: 0.86, metalness: 0.0 });
  const bn = mx_noise_float(positionWorld.mul(2.8)).mul(0.5).add(0.5);
  bushMat.colorNode = mix(color(0x2b421c), color(0x526b35), bn);

  const grapeMat = new THREE.MeshStandardNodeMaterial({ color: 0x3b1846, roughness: 0.44, metalness: 0.04 });
  const flowerMat = new THREE.MeshStandardNodeMaterial({ color: 0xb8485c, roughness: 0.74, metalness: 0.0 });
  const fn = mx_noise_float(positionWorld.mul(4.5)).mul(0.5).add(0.5);
  flowerMat.colorNode = mix(color(0x9e3448), color(0xd88e9c), fn);

  const dummy = new THREE.Object3D();
  const rnd = mulberry32(406901);

  // ---- 1. CLASSICAL ATTIC VINEYARD TRELLIS ROWS (Alpha-cutout grape-leaf frond clusters + berry bunches!) ----
  const bayLen = 5.5;
  const trellisWoodGeo = mergeGeometries([
    boxG(0.10, 2.00, 0.10, -bayLen * 0.5, 0.68, 0),
    boxG(0.10, 2.00, 0.10,  0,            0.68, 0),
    boxG(0.10, 2.00, 0.10,  bayLen * 0.5, 0.68, 0),
    boxG(bayLen + 0.1, 0.07, 0.07, 0, 1.48, 0),
    boxG(bayLen + 0.1, 0.06, 0.06, 0, 0.92, 0),
  ], false);

  const trellisVineParts = [];
  const tvRnd = mulberry32(406915);
  for (let vx = -bayLen * 0.46; vx <= bayLen * 0.46; vx += 0.48) {
    for (let vy = 0.76; vy <= 1.60; vy += 0.34) {
      if (tvRnd() < 0.18) continue; // airy organic gaps showing timber stakes & rails
      const w = 0.54 + tvRnd() * 0.24;
      const h = 0.44 + tvRnd() * 0.20;
      const cx = vx + (tvRnd() - 0.5) * 0.22;
      const cy = vy + (tvRnd() - 0.5) * 0.14;
      const cz = (tvRnd() - 0.5) * 0.26;
      // Crossed botanical alpha-cutout leaf cards (reads naturally from EVERY eye-level angle!)
      const c1 = new THREE.PlaneGeometry(w, h);
      c1.rotateX((tvRnd() - 0.5) * 0.70);
      c1.rotateY((tvRnd() - 0.5) * 0.85);
      c1.rotateZ((tvRnd() - 0.5) * 0.45);
      c1.translate(cx, cy, cz);
      trellisVineParts.push(nonIdx(c1));
      const c2 = new THREE.PlaneGeometry(w * 0.88, h * 0.88);
      c2.rotateY(Math.PI * 0.5 + (tvRnd() - 0.5) * 0.65);
      c2.rotateX((tvRnd() - 0.5) * 0.65);
      c2.translate(cx, cy, cz);
      trellisVineParts.push(nonIdx(c2));
    }
  }
  const trellisVineGeo = mergeGeometries(trellisVineParts, false);

  // Clustered round wine-grape berry bunches (replaces geometric purple cones!)
  const trellisGrapeParts = [];
  for (let gx = -2.0; gx <= 2.01; gx += 1.0) {
    trellisGrapeParts.push(
      nonIdx(new THREE.DodecahedronGeometry(0.085, 0).translate(gx - 0.04, 1.24, 0.22)),
      nonIdx(new THREE.DodecahedronGeometry(0.080, 0).translate(gx + 0.05, 1.20, 0.24)),
      nonIdx(new THREE.DodecahedronGeometry(0.070, 0).translate(gx, 1.12, 0.23)),
    );
  }
  const trellisGrapeGeo = mergeGeometries(trellisGrapeParts, false);

  const trellisSpots = [];
  // Main terraced vineyard block outside NW Themistoclean Wall (Dipylon -> Eriai, V9 left!)
  const vineYaw = 0.36; // Parallel to NW Themistoclean Wall slope
  const vc = Math.cos(vineYaw), vs = Math.sin(vineYaw);
  for (let row = 0; row < 12; row++) {
    const rowOffZ = row * 4.8;
    const nBays = row < 8 ? 13 : 10;
    for (let b = 0; b < nBays; b++) {
      const lx = (b - 2) * bayLen;
      const wx = -670 + lx * vc + rowOffZ * vs;
      const wz = -840 - lx * vs + rowOffZ * -vc;
      // Keep cleanly outside the NW wall line & east of Demosion Sema road
      const wallZ = -781 + (-845 - -781) * ((wx - -678) / (-510 - -678));
      if (wz > wallZ - 24) continue;
      if (wx < -712 + (wz + 820) * 0.95) continue; // clear Demosion Sema
      trellisSpots.push({ x: wx, z: wz, ry: vineYaw });
    }
  }
  // Second smaller vineyard garden plot on far right outer Kerameikos (beyond tombs)
  for (let row = 0; row < 4; row++) {
    for (let b = 0; b < 5; b++) {
      const wx = -806 + b * 5.4;
      const wz = -828 - row * 5.2;
      trellisSpots.push({ x: wx, z: wz, ry: 0.14 });
    }
  }

  const trWoodIM = new THREE.InstancedMesh(trellisWoodGeo, stakeTimber, trellisSpots.length);
  const trVineIM = new THREE.InstancedMesh(trellisVineGeo, vineMat, trellisSpots.length);
  const trGrapeIM = new THREE.InstancedMesh(trellisGrapeGeo, grapeMat, trellisSpots.length);
  for (const im of [trWoodIM, trVineIM, trGrapeIM]) {
    im.castShadow = false; im.userData.castShadow = false; im.receiveShadow = true;
  }
  trellisSpots.forEach((p, i) => {
    dummy.position.set(p.x, heightAt(p.x, p.z), p.z);
    dummy.rotation.set(0, p.ry, 0);
    dummy.scale.set(1, 0.92 + (i % 5) * 0.05, 1);
    dummy.updateMatrix();
    trWoodIM.setMatrixAt(i, dummy.matrix);
    trVineIM.setMatrixAt(i, dummy.matrix);
    trGrapeIM.setMatrixAt(i, dummy.matrix);
  });
  trWoodIM.instanceMatrix.needsUpdate = true;
  trVineIM.instanceMatrix.needsUpdate = true;
  trGrapeIM.instanceMatrix.needsUpdate = true;
  g.add(trWoodIM, trVineIM, trGrapeIM);

  // ---- 2. LOW DRY-STONE ORCHARD & GARDEN TERRACE WALLS ----
  const wallSegGeo = mergeGeometries([
    boxG(3.6, 1.35, 0.68, 0, 0.22, 0),     // rugged fieldstone course sunk -0.45m
    boxG(3.66, 0.16, 0.78, 0, 0.96, 0),    // flat weathered coping capstones
  ], false);
  const wallRuns = [
    // Bordering the left vineyard & orchard terraces along Demosion Sema east edge (V9 left!)
    [[-678, -818], [-694, -834], [-714, -856], [-736, -880]],
    // Vineyard lower retaining wall parallel to Themistoclean Wall
    [[-672, -834], [-625, -852], [-578, -870]],
    // Vineyard upper garden terrace wall
    [[-686, -876], [-634, -894], [-582, -912]],
    // Bordering Kerameikos tomb precincts on the right of Demosion Sema (V9 right!)
    [[-730, -792], [-752, -810], [-776, -830]],
    [[-752, -772], [-774, -790], [-796, -808]],
  ];
  const wallMats = [];
  for (const run of wallRuns) {
    for (let s = 0; s < run.length - 1; s++) {
      const [x0, z0] = run[s];
      const [x1, z1] = run[s + 1];
      const dx = x1 - x0, dz = z1 - z0;
      const len = Math.hypot(dx, dz);
      const steps = Math.max(2, Math.round(len / 3.55));
      const yaw = Math.atan2(dx, dz) - Math.PI * 0.5;
      for (let k = 0; k < steps; k++) {
        const t = (k + 0.5) / steps;
        const wx = x0 + dx * t;
        const wz = z0 + dz * t;
        dummy.position.set(wx, heightAt(wx, wz), wz);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set((len / steps) / 3.55, 0.92 + rnd() * 0.16, 1);
        dummy.updateMatrix();
        wallMats.push(dummy.matrix.clone());
      }
    }
  }
  const dryWallIM = new THREE.InstancedMesh(wallSegGeo, dryStone, wallMats.length);
  dryWallIM.castShadow = false; dryWallIM.userData.castShadow = false; dryWallIM.receiveShadow = true;
  wallMats.forEach((m, i) => dryWallIM.setMatrixAt(i, m));
  dryWallIM.instanceMatrix.needsUpdate = true;
  g.add(dryWallIM);

  // ---- 2b. CLASSICAL KERAMEIKOS TOMB-PLOT PERIBOLOS ENCLOSURES (V9 Dipylon & Demosion Sema!) ----
  // Authentic darker weathered poros limestone family burial-plot borders & gravel beds (breaks up flat beige earth in 12!)
  {
    const peribolosStone = marbleMaterial({ variant: 'poros', tint: 0x7a6f5f, roughness: 0.92 });
    const peribolosCap = marbleMaterial({ variant: 'poros', tint: 0x8f8472, roughness: 0.88 });
    const peribolosGravel = marbleMaterial({ variant: 'poros', tint: 0x6c5e4c, roughness: 0.96 });
    const peribolosPlots = [
      // Right-of-Demosion-Sema family precincts (visible foreground & midground right in 12_dipylon_wall_v9!)
      { cx: -744, cz: -840, w: 12.5, d: 9.2, ry: 0.78, h: 0.92 },
      { cx: -764, cz: -820, w: 11.2, d: 8.6, ry: 0.78, h: 0.84 },
      { cx: -726, cz: -820, w: 10.6, d: 8.4, ry: 0.78, h: 0.88 },
      { cx: -754, cz: -796, w: 11.8, d: 8.2, ry: 0.76, h: 0.82 },
      { cx: -782, cz: -802, w: 10.4, d: 7.8, ry: 0.74, h: 0.78 },
      // Left-of-Demosion-Sema public & hero tomb plots (foreground/midground left in 12_dipylon_wall_v9!)
      { cx: -718, cz: -862, w: 12.0, d: 8.8, ry: 0.78, h: 0.88 },
      { cx: -700, cz: -842, w: 11.4, d: 8.2, ry: 0.78, h: 0.84 },
      { cx: -738, cz: -876, w: 10.8, d: 7.6, ry: 0.76, h: 0.76 },
    ];
    const pWallGeos = [];
    const pCapGeos = [];
    const pBedGeos = [];
    for (const pl of peribolosPlots) {
      const cy = heightAt(pl.cx, pl.cz);
      const c = Math.cos(pl.ry), s = Math.sin(pl.ry);
      const addSeg = (geos, lx, ly, lz, sx, sy, sz) => {
        const wx = pl.cx + lx * c + lz * s;
        const wz = pl.cz - lx * s + lz * c;
        const wy = heightAt(wx, wz);
        const geo = nonIdx(new THREE.BoxGeometry(sx, sy, sz));
        geo.rotateY(pl.ry);
        geo.translate(wx, wy + ly, wz);
        geos.push(geo);
      };
      const hw = pl.w * 0.5, hd = pl.d * 0.5, t = 0.54;
      // 3-sided + gated front stone peribolos retaining wall rooted -0.55m into earth
      addSeg(pWallGeos, 0, pl.h * 0.5 - 0.25, -hd, pl.w + t, pl.h + 0.55, t);
      addSeg(pCapGeos,  0, pl.h + 0.06,       -hd, pl.w + t + 0.16, 0.14, t + 0.16);
      addSeg(pWallGeos, -hw, pl.h * 0.5 - 0.25, 0, t, pl.h + 0.55, pl.d);
      addSeg(pCapGeos,  -hw, pl.h + 0.06,       0, t + 0.16, 0.14, pl.d + 0.16);
      addSeg(pWallGeos,  hw, pl.h * 0.5 - 0.25, 0, t, pl.h + 0.55, pl.d);
      addSeg(pCapGeos,   hw, pl.h + 0.06,       0, t + 0.16, 0.14, pl.d + 0.16);
      // Front flanking low curb cheeks leaving a 2.8m ceremonial entrance gap
      const wingW = Math.max(2.2, (pl.w - 2.8) * 0.5);
      for (const side of [-1, 1]) {
        const lx = side * (hw - wingW * 0.5);
        addSeg(pWallGeos, lx, pl.h * 0.42 - 0.25, hd, wingW, pl.h * 0.84 + 0.55, t);
        addSeg(pCapGeos,  lx, pl.h * 0.84 + 0.05, hd, wingW + 0.14, 0.12, t + 0.14);
      }
      // Dark weathered crushed-gravel burial terrace bed inside plot
      const bed = nonIdx(new THREE.BoxGeometry(pl.w - 0.5, 0.36, pl.d - 0.5));
      bed.rotateY(pl.ry);
      bed.translate(pl.cx, cy - 0.08, pl.cz);
      pBedGeos.push(bed);
    }
    const addPM = (geos, mat, name) => {
      if (!geos.length) return;
      const m = new THREE.Mesh(mergeGeometries(geos, false), mat);
      m.name = name;
      m.castShadow = false; m.userData.castShadow = false; m.receiveShadow = true;
      g.add(m);
    };
    addPM(pWallGeos, peribolosStone, 'kerameikos-tomb-peribolos-walls');
    addPM(pCapGeos, peribolosCap, 'kerameikos-tomb-peribolos-caps');
    addPM(pBedGeos, peribolosGravel, 'kerameikos-tomb-gravel-beds');
  }

  // ---- 3. SUBURBAN KERAMEIKOS POTTERY KILN COMPOUND (Walled Work Yard + Clay Apron + 3 Domed Kilns + Drying Racks!) ----
  const clayApronMat = marbleMaterial({ variant: 'mudbrick', tint: 0xb6997a, roughness: 0.92 });
  // Compacted clay-and-flagstone kiln compound work yard centered at (-642, -823)
  {
    const yard = new THREE.Group();
    const ycx = -642, ycz = -823;
    yard.position.set(ycx, heightAt(ycx, ycz), ycz);
    yard.rotation.y = 0.34;
    const apron = new THREE.Mesh(new THREE.BoxGeometry(30.0, 0.85, 16.5), clayApronMat);
    apron.position.set(0, -0.36, 0);
    apron.castShadow = false; apron.userData.castShadow = false; apron.receiveShadow = true;
    yard.add(apron);
    // Low dry-stone compound yard enclosure walls (with open entry gate on West/Demosion Sema side)
    const yWallGeos = [
      boxG(30.4, 1.45, 0.65, 0, 0.32, -8.2),      // North/rear wall
      boxG(30.4, 1.45, 0.65, 0, 0.32,  8.2),      // South/wall-side border
      boxG(0.65, 1.45, 16.8, 15.0, 0.32, 0),      // East end wall
      boxG(0.65, 1.45, 5.4, -15.0, 0.32, -5.5),   // West gate left pier
      boxG(0.65, 1.45, 5.4, -15.0, 0.32,  5.5),   // West gate right pier
    ];
    const yWallM = new THREE.Mesh(mergeGeometries(yWallGeos, false), dryStone);
    yWallM.castShadow = false; yWallM.userData.castShadow = false; yWallM.receiveShadow = true;
    yard.add(yWallM);

    // Timber pottery drying rack shed along the north edge of the kiln compound
    const rackM = new THREE.Mesh(mergeGeometries([
      boxG(0.16, 2.6, 0.16, -6.5, 1.1, -5.8), boxG(0.16, 2.6, 0.16, 0, 1.1, -5.8), boxG(0.16, 2.6, 0.16, 6.5, 1.1, -5.8),
      boxG(0.16, 2.2, 0.16, -6.5, 0.9, -3.6), boxG(0.16, 2.2, 0.16, 0, 0.9, -3.6), boxG(0.16, 2.2, 0.16, 6.5, 0.9, -3.6),
      boxG(13.8, 0.12, 2.8, 0, 2.38, -4.7, 0.14, 0, 0),
      boxG(13.2, 0.10, 1.2, 0, 0.85, -4.8),
      boxG(13.2, 0.10, 1.2, 0, 1.45, -4.8),
    ], false), stakeTimber);
    rackM.castShadow = false; rackM.userData.castShadow = false; rackM.receiveShadow = true;
    yard.add(rackM);

    // Clay levigation water settling tank with natural murky terracotta-ochre water (ZERO blue fountain dash rings!) + wet clay heap
    const tank = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.72, 2.2), dryStone);
    tank.position.set(-10.5, 0.28, -4.6);
    tank.castShadow = false; tank.userData.castShadow = false; tank.receiveShadow = true;
    const tankWater = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.08, 1.6), clayWaterMat);
    tankWater.position.set(-10.5, 0.62, -4.6);
    tankWater.castShadow = false; tankWater.userData.castShadow = false;
    const clayHeap = new THREE.Mesh(new THREE.DodecahedronGeometry(0.92, 1), kilnBrick);
    clayHeap.scale.set(1.35, 0.52, 1.15);
    clayHeap.position.set(-10.4, 0.24, -1.8);
    clayHeap.castShadow = false; clayHeap.userData.castShadow = false; clayHeap.receiveShadow = true;
    yard.add(tank, tankWater, clayHeap);

    // Pack the kiln drying rack shelves with freshly turned red/black-figure vases!
    if (propPools) {
      const cy = heightAt(ycx, ycz);
      const yc = Math.cos(0.34), ys = Math.sin(0.34);
      for (let shelf = 0; shelf < 2; shelf++) {
        const ly = shelf === 0 ? 0.90 : 1.50;
        for (let k = -5; k <= 5; k++) {
          const lx = k * 1.12;
          const lz = -4.8;
          const wx = ycx + lx * yc + lz * ys;
          const wz = ycz - lx * ys + lz * yc;
          const pool = (k + shelf) % 3 === 0 ? propPools.ceramicVase2 : (k + shelf) % 3 === 1 ? propPools.ceramicVase3 : propPools.jugs;
          pool.push({ x: wx, y: cy + ly, z: wz, ry: k * 0.5, sc: 0.62 + ((k + 5) % 2) * 0.08 });
        }
      }
    }

    g.add(yard);
  }

  const kilnSpots = [
    { x: -654, z: -818, ry: -0.55 },
    { x: -642, z: -822, ry: -0.45 },
    { x: -630, z: -826, ry: -0.35 },
  ];
  for (const ks of kilnSpots) {
    const kg = new THREE.Group();
    kg.position.set(ks.x, heightAt(ks.x, ks.z), ks.z);
    kg.rotation.y = ks.ry;

    // Stone plinth + lower kiln firing chamber + corbelled terracotta dome + chimney flue!
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.55, 1.35, 14), dryStone);
    base.position.y = 0.25;
    base.receiveShadow = true; base.castShadow = false; base.userData.castShadow = false;
    kg.add(base);

    const dome = new THREE.Mesh(new THREE.SphereGeometry(2.15, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), kilnBrick);
    dome.scale.set(1.0, 1.25, 1.0);
    dome.position.y = 0.85;
    dome.castShadow = true; dome.receiveShadow = true;
    kg.add(dome);

    const flue = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.62, 0.85, 10), kilnBrick);
    flue.position.y = 3.55;
    flue.castShadow = false; flue.userData.castShadow = false;
    kg.add(flue);

    // Projecting brick stoking firebox tunnel + glowing kiln ember bed!
    const firebox = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.15, 1.65), kilnBrick);
    firebox.position.set(0, 0.52, 2.05);
    firebox.castShadow = false; firebox.userData.castShadow = false;
    kg.add(firebox);
    const embers = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.55, 0.24), emberMat);
    embers.position.set(0, 0.36, 2.86);
    embers.castShadow = false; embers.userData.castShadow = false;
    kg.add(embers);

    // Stacked split-oak kiln woodpile beside the firebox
    const woodpile = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.85, 0.95), stakeTimber);
    woodpile.position.set(2.35, 0.40, 1.65);
    woodpile.castShadow = false; woodpile.userData.castShadow = false;
    kg.add(woodpile);

    g.add(kg);

    // Orderly rows of fresh sun-drying terracotta amphorae & pots outside each kiln!
    if (propPools) {
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 4; c++) {
          const px = ks.x - 2.6 + c * 1.15;
          const pz = ks.z - 4.2 - r * 1.25;
          const pool = (r + c) % 3 === 0 ? propPools.ceramicPot : (r + c) % 3 === 1 ? propPools.ceramicVase4 : propPools.jugs;
          pool.push({ x: px, y: propSurfaceY(px, pz), z: pz, ry: c * 0.8, sc: 0.84 + (c % 2) * 0.14 });
        }
      }
    }
  }

  // Delicate thin rising kiln & hearth smoke plumes for Kerameikos (12) & city roofs (07) are built in buildHearthAndKilnSmokeWisps()!

  // ---- 4. CARVED MARBLE CEMETERY BENCHES, FLOWERING PLANTER URNS & RITUAL WATER BASINS (LOUTERIA) ----
  const cBenchGeo = mergeGeometries([
    boxG(2.25, 0.14, 0.60, 0, 0.48, 0),
    boxG(0.22, 0.62, 0.52, -0.88, 0.12, 0),
    boxG(0.22, 0.62, 0.52,  0.88, 0.12, 0),
  ], false);
  const cBenchSpots = [
    [-698, -808, 0.78], [-716, -826, 0.78], [-734, -844, 0.78],
    [-708, -836, -2.35], [-726, -854, -2.35], [-746, -792, 0.65], [-764, -806, 0.58],
  ];
  const cBenchIM = new THREE.InstancedMesh(cBenchGeo, pentelic, cBenchSpots.length);
  cBenchIM.castShadow = false; cBenchIM.userData.castShadow = false; cBenchIM.receiveShadow = true;
  cBenchSpots.forEach(([x, z, ry], i) => {
    dummy.position.set(x, propSurfaceY(x, z), z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    cBenchIM.setMatrixAt(i, dummy.matrix);
  });
  cBenchIM.instanceMatrix.needsUpdate = true;
  g.add(cBenchIM);

  // Ritual marble louteria water basins along the Demosion Sema & Kerameikos tombs
  const louterionGeo = mergeGeometries([
    nonIdx(new THREE.CylinderGeometry(0.32, 0.42, 0.18, 10).translate(0, 0.09, 0)),
    nonIdx(new THREE.CylinderGeometry(0.14, 0.18, 0.86, 10).translate(0, 0.56, 0)),
    nonIdx(new THREE.CylinderGeometry(0.58, 0.24, 0.24, 12).translate(0, 1.06, 0)),
  ], false);
  const basinWaterGeo = nonIdx(new THREE.CylinderGeometry(0.50, 0.50, 0.04, 12).translate(0, 1.15, 0));
  const basinSpots = [
    [-692, -800], [-712, -820], [-732, -840], [-702, -828], [-742, -784], [-760, -798],
  ];
  const loutIM = new THREE.InstancedMesh(louterionGeo, pentelic, basinSpots.length);
  const loutWaterIM = new THREE.InstancedMesh(basinWaterGeo, waterMat, basinSpots.length);
  for (const im of [loutIM, loutWaterIM]) {
    im.castShadow = false; im.userData.castShadow = false; im.receiveShadow = true;
  }
  basinSpots.forEach(([x, z], i) => {
    dummy.position.set(x, propSurfaceY(x, z), z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    loutIM.setMatrixAt(i, dummy.matrix);
    loutWaterIM.setMatrixAt(i, dummy.matrix);
  });
  loutIM.instanceMatrix.needsUpdate = true;
  loutWaterIM.instanceMatrix.needsUpdate = true;
  g.add(loutIM, loutWaterIM);

  // Flowering marble planter urns along Demosion Sema, Dipylon Wall foot & Kerameikos tombs
  const urnProfile = [
    new THREE.Vector2(0.24, 0.0), new THREE.Vector2(0.18, 0.16),
    new THREE.Vector2(0.42, 0.52), new THREE.Vector2(0.46, 0.78),
    new THREE.Vector2(0.36, 0.92), new THREE.Vector2(0.44, 1.02),
  ];
  const urnGeo = nonIdx(new THREE.LatheGeometry(urnProfile, 10));
  const bushParts = [];
  for (let b = 0; b < 5; b++) {
    const a = (b / 5) * Math.PI * 2;
    const f = new THREE.DodecahedronGeometry(0.32, 0);
    f.scale(1.15, 0.92, 1.15);
    f.translate(Math.cos(a) * 0.22, 1.18 + (b % 2) * 0.14, Math.sin(a) * 0.22);
    bushParts.push(nonIdx(f));
  }
  const urnBushGeo = mergeGeometries(bushParts, false);
  const bloomParts = [];
  for (let b = 0; b < 6; b++) {
    const a = (b / 6) * Math.PI * 2 + 0.3;
    const fl = new THREE.DodecahedronGeometry(0.12, 0);
    fl.translate(Math.cos(a) * 0.34, 1.32 + (b % 2) * 0.14, Math.sin(a) * 0.34);
    bloomParts.push(nonIdx(fl));
  }
  const urnBloomGeo = mergeGeometries(bloomParts, false);

  const urnSpots = [
    [-686, -792], [-704, -812], [-722, -830], [-740, -848],
    [-694, -820], [-714, -840], [-732, -858], [-748, -778],
    [-762, -790], [-774, -804], [-666, -798], [-648, -806],
  ];
  const urnIM = new THREE.InstancedMesh(urnGeo, pentelic, urnSpots.length);
  const uBushIM = new THREE.InstancedMesh(urnBushGeo, bushMat, urnSpots.length);
  const uBloomIM = new THREE.InstancedMesh(urnBloomGeo, flowerMat, urnSpots.length);
  for (const im of [urnIM, uBushIM, uBloomIM]) {
    im.castShadow = false; im.userData.castShadow = false; im.receiveShadow = true;
  }
  urnSpots.forEach(([x, z], i) => {
    dummy.position.set(x, propSurfaceY(x, z), z);
    dummy.rotation.set(0, i * 0.9, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    urnIM.setMatrixAt(i, dummy.matrix);
    uBushIM.setMatrixAt(i, dummy.matrix);
    uBloomIM.setMatrixAt(i, dummy.matrix);
  });
  urnIM.instanceMatrix.needsUpdate = true;
  uBushIM.instanceMatrix.needsUpdate = true;
  uBloomIM.instanceMatrix.needsUpdate = true;
  g.add(urnIM, uBushIM, uBloomIM);

  return g;
}

/**
 * V4 OVERHAUL 3 — LUSH AGORA FLOWER & GARLAND SELLER STALLS, GRAPEVINE TAVERN PERGOLAS
 * & SCULPTED TERRACOTTA OLIVE/LAUREL PLANTERS (Views 3 & 4):
 */
function buildAgoraLushFlowerStallAndPlanters(propPools) {
  const g = new THREE.Group();
  g.name = 'v4-agora-flower-stalls-and-planters';

  const timber = marbleMaterial({ variant: 'timber', tint: 0x825d3b });
  const terracotta = marbleMaterial({ variant: 'terracotta', tint: 0xc26c44 });
  const canopyMat = createWovenCanvasMaterial({ animateBreeze: true, sssGain: 1.0 });

  const shrubMat = new THREE.MeshStandardNodeMaterial({ color: 0x3b5025, roughness: 0.84, metalness: 0.0 });
  const sn = mx_noise_float(positionWorld.mul(3.4)).mul(0.5).add(0.5);
  shrubMat.colorNode = mix(color(0x263818), color(0x556a38), sn);

  // Muted authentic Mediterranean floral tones (ZERO chunky neon gem balls!)
  const roseMat = new THREE.MeshStandardNodeMaterial({ color: 0x9c545b, roughness: 0.78, metalness: 0.0 });
  const saffronMat = new THREE.MeshStandardNodeMaterial({ color: 0xb68d46, roughness: 0.78, metalness: 0.0 });
  const jasmineMat = new THREE.MeshStandardNodeMaterial({ color: 0xd8d0c0, roughness: 0.80, metalness: 0.0 });
  const grapeMat = new THREE.MeshStandardNodeMaterial({ color: 0x3d2244, roughness: 0.54, metalness: 0.02 });

  const dummy = new THREE.Object3D();

  // ---- 1. AUTHENTIC SUN-BLEACHED FLOWER & GARLAND SELLER STALLS (100% clear of marble Herm bust at [-362.5, -471.5]!) ----
  const flowerStallSpots = [
    { x: -366.2, z: -477.2, ry: 0.42 },  // Cleanly framed in V4 left-midground, 6.8m clear of Herm bust & 5.5m clear of wellhead!
    { x: -352.0, z: -438.0, ry: 0.18 },  // Central Agora Flower Market (V3!)
  ];
  // Sun-bleached natural unbleached Attic flax linen canopy (eliminates bright electric-blue tent in V4!)
  const heroFlowerCanopyMat = createWovenCanvasMaterial({ animateBreeze: true, sssGain: 0.24, baseTint: 0xbba98f });
  const darkTimber = marbleMaterial({ variant: 'timber', tint: 0x6b4e34 });
  const wickerMat = createWickerMaterial();
  const atticPotMat = createAtticPaintedPotteryMaterial({ style: 'red-figure', height: 0.65 });
  const lavMat = new THREE.MeshStandardNodeMaterial({ color: 0x7c748f, roughness: 0.84, metalness: 0.0 });

  for (let fsi = 0; fsi < flowerStallSpots.length; fsi++) {
    const fs = flowerStallSpots[fsi];
    const fg = new THREE.Group();
    fg.position.set(fs.x, propSurfaceY(fs.x, fs.z), fs.z);
    fg.rotation.y = fs.ry;

    // Dark weathered turned cedar poles rooted -0.35m for sloped plazas + timber stall frame + stepped display bench
    const pole = (px, h, pz) => [
      nonIdx(new THREE.CylinderGeometry(0.068, 0.084, h + 0.35, 6).translate(px, (h - 0.35) * 0.5, pz)),
      nonIdx(new THREE.TorusGeometry(0.088, 0.022, 4, 8).rotateX(Math.PI * 0.5).translate(px, h * 0.44, pz)),
      nonIdx(new THREE.TorusGeometry(0.082, 0.022, 4, 8).rotateX(Math.PI * 0.5).translate(px, h - 0.14, pz)),
      nonIdx(new THREE.OctahedronGeometry(0.082, 0).translate(px, h + 0.05, pz)),
    ];
    const frameMesh = new THREE.Mesh(mergeGeometries([
      ...pole(-1.9, 3.06, -1.2),
      ...pole( 1.9, 3.06, -1.2),
      ...pole(-1.9, 2.66,  1.2),
      ...pole( 1.9, 2.66,  1.2),
      boxG(4.1, 0.10, 0.10, 0, 3.00, -1.2),
      boxG(4.1, 0.10, 0.10, 0, 2.60,  1.2),
      // 3-tier stepped dark weathered cedar flower & pottery benches (ALL 3 tiers fully leg-supported — ZERO floating back shelf!)
      boxG(3.5, 0.10, 0.76, 0, 0.50,  0.72),
      boxG(3.5, 0.10, 0.70, 0, 0.86,  0.10),
      boxG(3.5, 0.10, 0.64, 0, 1.18, -0.50),
      // Front merchant counter apron + sturdy cedar support legs under mid & back tiers rooted -0.35m!
      boxG(3.5, 0.82, 0.08, 0, 0.08,  1.05),
      boxG(0.11, 1.18, 0.11, -1.55, 0.27,  0.10),
      boxG(0.11, 1.18, 0.11,  1.55, 0.27,  0.10),
      boxG(0.11, 1.18, 0.11,  0.00, 0.27,  0.10),
      boxG(0.11, 1.50, 0.11, -1.55, 0.43, -0.50),
      boxG(0.11, 1.50, 0.11,  1.55, 0.43, -0.50),
      boxG(0.11, 1.50, 0.11,  0.00, 0.43, -0.50),
      boxG(3.2,  0.09, 0.09,  0.00, 0.46, -0.50), // rear lower cross-stretcher
      boxG(0.09, 0.09, 1.28, -1.55, 0.46,  0.10), // left side tie-rail
      boxG(0.09, 0.09, 1.28,  1.55, 0.46,  0.10), // right side tie-rail
    ], false), darkTimber);
    // Round 39 [11]: Cast crisp hard canopy & frame shadow on the foreground Agora Flower Stall (`fsi === 0`)!
    const castStallShadow = fsi === 0;
    frameMesh.castShadow = castStallShadow; frameMesh.userData.castShadow = castStallShadow; frameMesh.receiveShadow = true;
    fg.add(frameMesh);

    // Sun-bleached woven linen catenary draped shade sail casting hard shadow across 11 foreground plaza!
    const can = new THREE.Mesh(buildDrapedCanopyGeo(4.4, 3.0, 3.06, 2.66), heroFlowerCanopyMat);
    can.castShadow = castStallShadow; can.userData.castShadow = castStallShadow; can.receiveShadow = true;
    fg.add(can);

    // Varied sculptural Attic pottery, wide terracotta herb bowls, wicker flower baskets & organic bouquets (ZERO identical tiny cup rows!)
    const potGeos = [];
    const paintedGeos = [];
    const basketGeos = [];
    const leafGeos = [];
    const roseGeos = [];
    const safGeos = [];
    const lavGeos = [];

    const amphProf = [
      new THREE.Vector2(0.08, 0.0), new THREE.Vector2(0.18, 0.22),
      new THREE.Vector2(0.16, 0.40), new THREE.Vector2(0.08, 0.52), new THREE.Vector2(0.12, 0.58),
    ];
    const bowlProf = [
      new THREE.Vector2(0.14, 0.0), new THREE.Vector2(0.24, 0.14), new THREE.Vector2(0.22, 0.22),
    ];

    // Varied, asymmetric organic curation across the 3 lowered tiers (ZERO sail clipping!)
    const curatedItems = [
      // Front low bench (y=0.55, z=0.72) — wide herb bowls, wicker baskets & tall flanking amphora
      { x: -1.32, y: 0.55, z: 0.72, kind: 'painted', sc: 0.96, bloom: 'lav' },
      { x: -0.68, y: 0.55, z: 0.74, kind: 'basket',  sc: 0.98, bloom: 'rose' },
      { x:  0.04, y: 0.55, z: 0.70, kind: 'bowl',    sc: 1.12, bloom: 'lav' },
      { x:  0.76, y: 0.55, z: 0.74, kind: 'basket',  sc: 0.92, bloom: 'saf' },
      { x:  1.34, y: 0.55, z: 0.70, kind: 'bowl',    sc: 1.00, bloom: 'rose' },
      // Mid bench (y=0.91, z=0.10) — mixed painted Attic vases & herb bowls
      { x: -1.24, y: 0.91, z: 0.12, kind: 'bowl',    sc: 1.08, bloom: 'rose' },
      { x: -0.46, y: 0.91, z: 0.08, kind: 'painted', sc: 0.88, bloom: 'lav' },
      { x:  0.32, y: 0.91, z: 0.12, kind: 'basket',  sc: 1.02, bloom: 'lav' },
      { x:  1.12, y: 0.91, z: 0.10, kind: 'painted', sc: 0.94, bloom: 'saf' },
      // Top rear bench (y=1.23, z=-0.50) — sculptural Attic amphorae & lush rosemary/lavender planters
      { x: -1.16, y: 1.23, z: -0.48, kind: 'painted', sc: 0.98, bloom: 'lav' },
      { x: -0.32, y: 1.23, z: -0.52, kind: 'bowl',    sc: 1.12, bloom: 'rose' },
      { x:  0.52, y: 1.23, z: -0.48, kind: 'painted', sc: 0.94, bloom: 'lav' },
      { x:  1.24, y: 1.23, z: -0.50, kind: 'bowl',    sc: 1.02, bloom: 'saf' },
    ];
    curatedItems.forEach((it, idx) => {
      const topH = it.kind === 'painted' ? 0.56 * it.sc : it.kind === 'basket' ? 0.28 * it.sc : 0.22 * it.sc;
      if (it.kind === 'painted') {
        paintedGeos.push(nonIdx(new THREE.LatheGeometry(amphProf, 10).scale(it.sc, it.sc, it.sc).translate(it.x, it.y, it.z)));
      } else if (it.kind === 'basket') {
        basketGeos.push(nonIdx(new THREE.CylinderGeometry(0.24 * it.sc, 0.18 * it.sc, 0.26 * it.sc, 9).translate(it.x, it.y + 0.13 * it.sc, it.z)));
      } else {
        potGeos.push(nonIdx(new THREE.LatheGeometry(bowlProf, 10).scale(it.sc, it.sc, it.sc).translate(it.x, it.y, it.z)));
      }
      // Lush feathery rosemary/olive foliage sprays
      for (let lf = 0; lf < 7; lf++) {
        const a = lf * 0.90 + idx * 1.1;
        const rad = 0.04 + (lf % 3) * 0.05;
        leafGeos.push(nonIdx(new THREE.TetrahedronGeometry(0.11, 0).scale(1.5, 0.36, 0.70).rotateY(a).rotateZ(0.38).translate(it.x + Math.cos(a) * rad, it.y + topH + 0.06 + (lf % 3) * 0.04, it.z + Math.sin(a) * rad)));
      }
      // Delicate organic floral sprigs (soft fine-scale florets, ZERO chunky origami dodecahedra!)
      for (let bf = 0; bf < 9; bf++) {
        const a = bf * 0.72 + idx * 0.7;
        const rad = 0.025 + (bf % 3) * 0.042;
        const bloom = nonIdx(new THREE.SphereGeometry(0.028 + (bf % 2) * 0.010, 6, 5).scale(1.15, 0.80, 1.15).translate(it.x + Math.cos(a) * rad, it.y + topH + 0.13 + (bf % 3) * 0.036, it.z + Math.sin(a) * rad));
        if (it.bloom === 'lav') lavGeos.push(bloom);
        else if (it.bloom === 'rose') roseGeos.push(bloom);
        else safGeos.push(bloom);
      }
    });

    // Hanging braided laurel wreaths along front eave
    for (let w = 0; w < 4; w++) {
      const wx = -1.20 + w * 0.80;
      leafGeos.push(nonIdx(new THREE.TorusGeometry(0.20, 0.055, 6, 10).translate(wx, 2.34, 1.22)));
      const b = nonIdx(new THREE.DodecahedronGeometry(0.065, 0).translate(wx, 2.16, 1.26));
      if (w % 2 === 0) lavGeos.push(b); else safGeos.push(b);
    }

    const addPart = (geos, mat) => {
      if (!geos.length) return;
      const m = new THREE.Mesh(mergeGeometries(geos, false), mat);
      m.castShadow = false; m.userData.castShadow = false; m.receiveShadow = true;
      fg.add(m);
    };
    addPart(potGeos, terracotta);
    addPart(paintedGeos, atticPotMat);
    addPart(basketGeos, wickerMat);
    addPart(leafGeos, shrubMat);
    addPart(roseGeos, roseMat);
    addPart(safGeos, saffronMat);
    addPart(lavGeos, lavMat);
    g.add(fg);
  }

  // ---- 1b. LIVED-IN AGORA MARKET DETRITUS: PACKING STRAW, SPILLED PRODUCE & CLAY SHERDS (V4!) ----
  // Grounded right around V4 market stalls & flower seller (castShadow = false, NO flat polygonal grey pads!)
  {
    const detRnd = mulberry32(406889);
    const strawMat = new THREE.MeshStandardNodeMaterial({ color: 0x9b895c, roughness: 0.96, metalness: 0.0 });
    const figOliveMat = new THREE.MeshStandardNodeMaterial({ color: 0x4b572c, roughness: 0.84, metalness: 0.0 });
    const gourdMat = new THREE.MeshStandardNodeMaterial({ color: 0x9e7144, roughness: 0.82, metalness: 0.0 });
    const strawGeos = [], produceDropGeos = [], sherdGeos = [];
    const detritusCenters = [
      { x: -366.2, z: -477.2, r: 3.4 }, // V4 flower stall
      { x: -366.5, z: -464.0, r: 3.6 }, // V4 pottery stall
      { x: -374.5, z: -458.0, r: 3.6 }, // V4 textile stall
      { x: -364.5, z: -498.5, r: 3.4 }, // V4 olive-oil & produce stall
      { x: -375.0, z: -501.5, r: 3.2 }, // V4 scribe stall
      { x: -367.5, z: -482.5, r: 2.6 }, // V4 public wellhead spills
      { x: -358.0, z: -468.0, r: 3.0 }, // V4 supply cart chaff sweepings
    ];
    for (const dc of detritusCenters) {
      // Scattered dry packing straw & wicker scraps beneath counters
      for (let s = 0; s < 14; s++) {
        const a = detRnd() * Math.PI * 2;
        const rad = 0.6 + detRnd() * dc.r;
        const px = dc.x + Math.cos(a) * rad;
        const pz = dc.z + Math.sin(a) * rad;
        const py = propSurfaceY(px, pz) + 0.020;
        strawGeos.push(boxG(0.32 + detRnd() * 0.28, 0.022, 0.05 + detRnd() * 0.04, px, py, pz, 0, detRnd() * Math.PI, 0));
      }
      // Spilled olives/figs & broken terracotta amphora sherds
      for (let f = 0; f < 10; f++) {
        const a = detRnd() * Math.PI * 2;
        const rad = 0.9 + detRnd() * (dc.r * 0.85);
        const px = dc.x + Math.cos(a) * rad;
        const pz = dc.z + Math.sin(a) * rad;
        const py = propSurfaceY(px, pz) + 0.038;
        if (f < 6) {
          const gF = nonIdx(new THREE.DodecahedronGeometry(0.052 + detRnd() * 0.040, 0));
          gF.scale(1.15, 0.75, 1.0);
          gF.translate(px, py, pz);
          produceDropGeos.push(gF);
        } else {
          sherdGeos.push(boxG(0.14 + detRnd() * 0.12, 0.026, 0.10 + detRnd() * 0.08, px, py - 0.014, pz, 0.06, detRnd() * Math.PI, 0.05));
        }
      }
    }
    const addDet = (geos, mat, name) => {
      if (!geos.length) return;
      const m = new THREE.Mesh(mergeGeometries(geos, false), mat);
      m.name = name;
      m.castShadow = false; m.userData.castShadow = false; m.receiveShadow = true;
      g.add(m);
    };
    addDet(strawGeos, strawMat, 'agora-v4-market-straw-chaff');
    addDet(produceDropGeos, figOliveMat, 'agora-v4-spilled-produce');
    addDet(sherdGeos, gourdMat, 'agora-v4-clay-sherds');
  }

  // ---- 2. LARGE SCULPTED CLASSICAL KRATER PLANTER URNS HOLDING LUSH FEATHERY OLIVE/LAUREL SHRUBS (V4 & V3!) ----
  // Smooth 24-segment Classical bell-krater silhouette with moulded foot & rolled lip (eliminates lumpy faceted pot in crop5!)
  const planterProfile = [
    new THREE.Vector2(0.00, 0.00), new THREE.Vector2(0.26, 0.00), new THREE.Vector2(0.28, 0.05),
    new THREE.Vector2(0.20, 0.11), new THREE.Vector2(0.17, 0.18), new THREE.Vector2(0.24, 0.25),
    new THREE.Vector2(0.35, 0.40), new THREE.Vector2(0.41, 0.56), new THREE.Vector2(0.40, 0.72),
    new THREE.Vector2(0.36, 0.82), new THREE.Vector2(0.43, 0.88), new THREE.Vector2(0.45, 0.92),
    new THREE.Vector2(0.40, 0.94), new THREE.Vector2(0.34, 0.90),
  ];
  const planterPotGeo = new THREE.LatheGeometry(planterProfile, 24);
  planterPotGeo.computeVertexNormals();
  const planterUrnMat = marbleMaterial({ variant: 'pentelic', tint: 0xd8c8ae, roughness: 0.62 });
  // Crisp multi-twigged feathery Mediterranean olive/laurel sprays (ZERO smooth broccoli blobs!)
  const shrubParts = [];
  const twigRnd = mulberry32(406412);
  for (let b = 0; b < 26; b++) {
    const a = (b / 26) * Math.PI * 2 + (twigRnd() - 0.5) * 0.4;
    const rad = 0.08 + twigRnd() * 0.36;
    const h = 0.96 + twigRnd() * 0.68;
    const leafCard = new THREE.TetrahedronGeometry(0.13 + twigRnd() * 0.06, 0);
    leafCard.scale(1.45, 0.42, 0.78);
    leafCard.rotateX((twigRnd() - 0.5) * 0.9);
    leafCard.rotateY(a);
    leafCard.rotateZ((twigRnd() - 0.5) * 0.8);
    leafCard.translate(Math.cos(a) * rad, h, Math.sin(a) * rad);
    shrubParts.push(nonIdx(leafCard));
  }
  const planterShrubGeo = mergeGeometries(shrubParts, false);
  const planterBlossomGeo = mergeGeometries([
    nonIdx(new THREE.DodecahedronGeometry(0.065, 0).translate(0.24, 1.32, 0.14)),
    nonIdx(new THREE.DodecahedronGeometry(0.060, 0).translate(-0.22, 1.38, -0.16)),
    nonIdx(new THREE.DodecahedronGeometry(0.065, 0).translate(0.08, 1.50, -0.18)),
    nonIdx(new THREE.DodecahedronGeometry(0.055, 0).translate(-0.12, 1.24, 0.22)),
  ], false);

  const planterSpots = [
    // Flanking Stoa of Zeus Eleutherios steps & wings (V4!)
    [-390.5, -497.5], [-390.5, -467.5], [-387.5, -482.5], [-389.0, -474.5], [-389.0, -490.5],
    // Flanking Royal Stoa portico (V4 right!)
    [-376.5, -514.5], [-376.5, -503.0],
    // Flanking Flower Stall & Stoa forecourt (cleanly clear of V4 camera at -348, -478!)
    [-364.5, -468.5], [-368.5, -473.5], [-372.0, -460.0],
    // V3 Agora central walkways & South Stoa / Bouleuterion terrace
    [-364, -442], [-348, -432], [-388, -412], [-392, -398], [-320, -352], [-302, -304],
  ];

  const pPotIM = new THREE.InstancedMesh(planterPotGeo, planterUrnMat, planterSpots.length);
  const pShrubIM = new THREE.InstancedMesh(planterShrubGeo, shrubMat, planterSpots.length);
  const pBloomIM = new THREE.InstancedMesh(planterBlossomGeo, roseMat, planterSpots.length);
  for (const im of [pPotIM, pShrubIM, pBloomIM]) {
    im.castShadow = false; im.userData.castShadow = false; im.receiveShadow = true;
  }
  planterSpots.forEach(([x, z], i) => {
    const sc = 0.92 + (i % 3) * 0.10;
    dummy.position.set(x, propSurfaceY(x, z), z);
    dummy.rotation.set(0, i * 1.3, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    pPotIM.setMatrixAt(i, dummy.matrix);
    pShrubIM.setMatrixAt(i, dummy.matrix);
    pBloomIM.setMatrixAt(i, dummy.matrix);
  });
  pPotIM.instanceMatrix.needsUpdate = true;
  pShrubIM.instanceMatrix.needsUpdate = true;
  pBloomIM.instanceMatrix.needsUpdate = true;
  g.add(pPotIM, pShrubIM, pBloomIM);

  // ---- 3. TAVERN BENCHES, HANGING GRAPE CLUSTERS & WINE AMPHORAE UNDER AGORA PERGOLAS ----
  const tavBenchGeo = mergeGeometries([
    boxG(2.2, 0.10, 0.44, 0, 0.46, -0.78),
    boxG(2.2, 0.10, 0.44, 0, 0.46,  0.78),
    boxG(2.4, 0.12, 0.86, 0, 0.78,  0.0),
    boxG(0.14, 0.78, 0.72, -0.95, 0.39, 0),
    boxG(0.14, 0.78, 0.72,  0.95, 0.39, 0),
  ], false);
  const pergGrapeGeo = mergeGeometries([
    nonIdx(new THREE.ConeGeometry(0.14, 0.38, 6).rotateX(Math.PI).translate(-1.5, 3.02, -0.8)),
    nonIdx(new THREE.ConeGeometry(0.14, 0.38, 6).rotateX(Math.PI).translate( 0.0, 3.00,  0.7)),
    nonIdx(new THREE.ConeGeometry(0.14, 0.38, 6).rotateX(Math.PI).translate( 1.5, 3.04, -0.6)),
    nonIdx(new THREE.ConeGeometry(0.14, 0.38, 6).rotateX(Math.PI).translate(-0.8, 3.02,  0.9)),
    nonIdx(new THREE.ConeGeometry(0.14, 0.38, 6).rotateX(Math.PI).translate( 1.2, 3.00,  0.8)),
  ], false);
  const agoraPergs = [
    { x: -378, z: -454, ry: 0.18 },
    { x: -358, z: -504, ry: 0.35 },
    { x: -366, z: -432, ry: 0.12 },
    { x: -322, z: -348, ry: -0.20 },
    { x: -428, z: -332, ry: 0.72 },
  ];
  const tbIM = new THREE.InstancedMesh(tavBenchGeo, timber, agoraPergs.length);
  const pgIM = new THREE.InstancedMesh(pergGrapeGeo, grapeMat, agoraPergs.length);
  for (const im of [tbIM, pgIM]) {
    im.castShadow = false; im.userData.castShadow = false; im.receiveShadow = true;
  }
  agoraPergs.forEach((p, i) => {
    dummy.position.set(p.x, propSurfaceY(p.x, p.z), p.z);
    dummy.rotation.set(0, p.ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    tbIM.setMatrixAt(i, dummy.matrix);
    pgIM.setMatrixAt(i, dummy.matrix);
    if (propPools) {
      const ax = p.x + 2.1, az = p.z + 1.2;
      propPools.barrels.push({ x: ax, y: propSurfaceY(ax, az), z: az, ry: i * 1.1, sc: 0.94 });
      const vx = p.x - 2.1, vz = p.z + 1.1;
      propPools.antiqueVases.push({ x: vx, y: propSurfaceY(vx, vz), z: vz, ry: i * 0.7, sc: 0.90 });
    }
  });
  tbIM.instanceMatrix.needsUpdate = true;
  pgIM.instanceMatrix.needsUpdate = true;
  g.add(tbIM, pgIM);

  return g;
}

/**
 * AC Odyssey Agora & Kerameikos Living Craft Props (`ac_tour_05.jpg`, `ac_landmarks_04.jpg`):
 * - Stacked plump burlap grain/flour sacks
 * - Weathered timber drying racks & stacked wooden crates
 * - Painted Attic red/black-figure pithoi & amphora clusters
 * - Carved marble water basins (louteria) on fluted pedestals
 * - Low dry-stone garden curbs edging Agora & Kerameikos beds
 * Strictly InstancedMeshes, castShadow = false & userData.castShadow = false, V4 Herm 100% clear!
 */
function buildAgoraCraftSacksBasinsAndCurbs() {
  const g = new THREE.Group();
  g.name = 'agora-craft-sacks-basins-curbs';

  const burlapMat = new THREE.MeshStandardNodeMaterial({ color: 0xcab998, roughness: 0.94, metalness: 0.0 });
  const timberMat = marbleMaterial({ variant: 'timber' });
  const marbleMat = marbleMaterial({ variant: 'pentelic', tint: 0xe2d5be });
  const curbStoneMat = marbleMaterial({ variant: 'poros', tint: 0xc0b096 });
  const waterMat = createCalmWaterMaterial(0x283e42, 0x16262a, 0.20);
  const atticPithosMat = createAtticPaintedPotteryMaterial({ style: 'red-figure', height: 1.05 });

  // 1. Stacked Burlap Grain/Flour Sacks (plump pillow-sack stack of 5 sacks like ac_tour_05.jpg!)
  const makeSack = (sx, sy, sz, ry = 0, rz = 0, sc = 1.0) => {
    const s = new THREE.SphereGeometry(0.36 * sc, 10, 7);
    s.scale(1.42, 0.56, 0.88);
    s.rotateZ(rz);
    s.rotateY(ry);
    s.translate(sx, sy, sz);
    return nonIdx(s);
  };
  const sackStackGeo = mergeGeometries([
    makeSack(-0.34, 0.18, 0.0, 0.12, 0.0, 1.05),
    makeSack( 0.36, 0.18, 0.08, -0.18, 0.0, 1.02),
    makeSack(-0.02, 0.18, 0.52, 0.06, 0.0, 0.96),
    makeSack(-0.18, 0.50, 0.16, -0.08, 0.04, 0.95),
    makeSack( 0.24, 0.50, 0.24, 0.22, -0.05, 0.92),
    makeSack( 0.02, 0.80, 0.20, 0.10, 0.02, 0.86),
  ], false);

  const sackSpots = [
    // V4 Agora midground (clear of camera -348,-478 & Herm!)
    { x: -362.5, z: -463.0, ry: 0.45 },
    { x: -371.0, z: -459.5, ry: 1.15 },
    { x: -361.5, z: -496.0, ry: -0.35 },
    { x: -378.5, z: -498.5, ry: 0.80 },
    // V3 Agora central market lanes
    { x: -350.0, z: -440.0, ry: 0.22 },
    { x: -335.0, z: -386.0, ry: 1.40 },
    { x: -318.0, z: -362.0, ry: -0.60 },
    // V6 Theatre Festival stalls
    { x: 78.5, z: 141.0, ry: 0.50 },
    { x: 114.0, z: 142.0, ry: -0.40 },
    // V9 Dipylon Gate & Kerameikos potter's yard (ac_tour_05.jpg!)
    { x: -688.0, z: -769.0, ry: 0.72 },
    { x: -741.5, z: -741.0, ry: 1.05 },
    { x: -674.0, z: -784.0, ry: 0.40 },
    { x: -720.0, z: -751.0, ry: -0.25 },
  ];

  // 2. Weathered Timber Drying Rack + Wooden Crates (ac_tour_05.jpg!)
  const rackGeo = mergeGeometries([
    // Slatted wooden drying/storage rack
    boxG(0.10, 1.92, 0.10, -0.88, 0.96, -0.32),
    boxG(0.10, 1.92, 0.10,  0.88, 0.96, -0.32),
    boxG(0.10, 1.92, 0.10, -0.88, 0.96,  0.32),
    boxG(0.10, 1.92, 0.10,  0.88, 0.96,  0.32),
    boxG(1.90, 0.08, 0.68,  0.0, 0.52, 0.0),
    boxG(1.90, 0.08, 0.68,  0.0, 1.16, 0.0),
    boxG(1.90, 0.08, 0.68,  0.0, 1.78, 0.0),
    // Stacked wooden crates beside rack
    boxG(0.76, 0.54, 0.58, 1.42, 0.27, 0.08, 0, 0.14),
    boxG(0.66, 0.46, 0.50, 1.40, 0.77, 0.06, 0, -0.10),
  ], false);

  const rackSpots = [
    { x: -369.5, z: -466.5, ry: 2.35 },
    { x: -380.0, z: -456.5, ry: 1.55 },
    { x: -367.5, z: -501.0, ry: 0.25 },
    { x: -695.0, z: -775.0, ry: 0.80 },
    { x: -749.0, z: -747.5, ry: 0.95 },
    { x: -727.5, z: -757.0, ry: 1.10 },
  ];

  // 3. Painted Attic Red/Black-Figure Pithoi & Amphora Ground Clusters (`ac_tour_05.jpg`, `ac_landmarks_04.jpg`!)
  const pithosProf = [
    new THREE.Vector2(0.18, 0.0), new THREE.Vector2(0.24, 0.14),
    new THREE.Vector2(0.42, 0.44), new THREE.Vector2(0.40, 0.72),
    new THREE.Vector2(0.24, 0.88), new THREE.Vector2(0.32, 0.98),
    new THREE.Vector2(0.26, 1.02),
  ];
  const p1 = nonIdx(new THREE.LatheGeometry(pithosProf, 12));
  const p2 = nonIdx(new THREE.LatheGeometry(pithosProf, 12).scale(0.76, 0.82, 0.76).translate(0.64, 0, 0.22));
  const p3 = nonIdx(new THREE.LatheGeometry(pithosProf, 12).scale(0.62, 0.68, 0.62).translate(-0.56, 0, 0.34));
  const pithosClusterGeo = mergeGeometries([p1, p2, p3], false);

  const pithosSpots = [
    { x: -364.0, z: -466.0, ry: 0.4 },
    { x: -372.5, z: -462.5, ry: 1.6 },
    { x: -367.0, z: -495.5, ry: -0.7 },
    { x: -386.5, z: -484.0, ry: 0.9 },
    { x: -352.0, z: -436.0, ry: 2.1 },
    { x: -690.0, z: -767.0, ry: 0.5 },
    { x: -744.0, z: -740.0, ry: 1.2 },
    { x: 84.0, z: 158.0, ry: 0.3 },
  ];

  // 4. Carved Marble Water Basins (Louteria) on Fluted Pedestals
  const louterionProf = [
    new THREE.Vector2(0.38, 0.0), new THREE.Vector2(0.36, 0.12),
    new THREE.Vector2(0.22, 0.20), new THREE.Vector2(0.18, 0.76),
    new THREE.Vector2(0.26, 0.84), new THREE.Vector2(0.62, 0.98),
    new THREE.Vector2(0.68, 1.12), new THREE.Vector2(0.62, 1.14),
    new THREE.Vector2(0.54, 1.00), new THREE.Vector2(0.0, 0.92),
  ];
  const basinGeo = nonIdx(new THREE.LatheGeometry(louterionProf, 16));
  const basinWaterGeo = nonIdx(new THREE.CircleGeometry(0.56, 16).rotateX(-Math.PI * 0.5).translate(0, 1.06, 0));

  const basinSpots = [
    // Stoa of Zeus & Royal Stoa sanctuary forecourt (V4!)
    { x: -385.5, z: -482.5 },
    { x: -374.0, z: -508.5 },
    // Agora Panathenaic Way & Fountain terrace (V3)
    { x: -358.0, z: -446.0 },
    { x: -326.0, z: -356.0 },
    // Dionysian Sanctuary (V6)
    { x: 96.0, z: 146.5 },
    // Dipylon Gate courtyard (V9)
    { x: -684.0, z: -782.0 },
  ];

  // 5. Low Dry-Stone Garden Curbs edging Agora & Kerameikos beds
  const curbGeo = mergeGeometries([
    boxG(3.6, 0.32, 0.42, 0, 0.16, 0),
    boxG(3.72, 0.10, 0.50, 0, 0.34, 0),
  ], false);
  const curbSpots = [
    { x: -389.5, z: -492.0, ry: Math.PI * 0.5 },
    { x: -389.5, z: -473.0, ry: Math.PI * 0.5 },
    { x: -376.0, z: -508.5, ry: Math.PI * 0.5 },
    { x: -698.0, z: -762.0, ry: 0.78 },
    { x: -738.0, z: -748.0, ry: 0.85 },
  ];

  const dummy = new THREE.Object3D();
  const spawnIM = (geo, mat, list, name, yOff = 0) => {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    im.name = name;
    im.castShadow = false;
    im.userData.castShadow = false;
    im.receiveShadow = true;
    list.forEach((p, i) => {
      dummy.position.set(p.x, propSurfaceY(p.x, p.z, yOff), p.z);
      dummy.rotation.set(0, p.ry || 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    });
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    g.add(im);
  };

  spawnIM(sackStackGeo, burlapMat, sackSpots, 'agora:burlap-grain-sacks', -0.02);
  spawnIM(rackGeo, timberMat, rackSpots, 'agora:timber-drying-racks', -0.02);
  spawnIM(pithosClusterGeo, atticPithosMat, pithosSpots, 'agora:painted-attic-pithoi', -0.02);
  spawnIM(basinGeo, marbleMat, basinSpots, 'agora:marble-louteria-basins', -0.02);
  spawnIM(basinWaterGeo, waterMat, basinSpots, 'agora:marble-louteria-water', -0.02);
  spawnIM(curbGeo, curbStoneMat, curbSpots, 'agora:dry-stone-garden-curbs', -0.04);

  return g;
}

/**
 * SOUTH SLOPE / PERIPATOS SACRED URBANISM (Directly enriches V6 & South Slope of Acropolis!):
 *   - Votive choregic shrines (pedimented marble naiskoi) & garlanded stone altars along the Peripatos
 *   - Bronze choregic victory tripods on deeply-rooted stepped marble pedestals
 *   - Inscribed Pentelic marble boundary stones (Horoi — HOROS PERIPATOU)
 *   - Lush grape-vine pergolas with hanging grapes & shaded marble resting benches on the West & Saddle terraces
 *   - Curling frankincense smoke wisps & warm altar embers at every Peripatos shrine!
 * Strictly batched InstancedMeshes with castShadow = false + userData.castShadow = false for high FPS.
 */
function buildPeripatosSouthSlopeShrinesAndPergolas(propPools) {
  const g = new THREE.Group();
  g.name = 'peripatos-south-slope-shrines-pergolas';

  const pentelic = marbleMaterial({ variant: 'pentelic', tint: 0xd9ccb6 });
  const poros = marbleMaterial({ variant: 'poros', tint: 0xb7a68c, roughness: 0.86 });
  const timber = marbleMaterial({ variant: 'timber', tint: 0x7a5838 });
  const bronze = bronzeMaterial();
  const emberMat = createForgeEmberMaterial();
  const smokeMat = createIncenseSmokeMaterial();

  const vineLeafMat = new THREE.MeshStandardNodeMaterial({ color: 0x3b5025, roughness: 0.86, metalness: 0.0 });
  const vn = mx_noise_float(positionWorld.mul(3.1)).mul(0.5).add(0.5);
  vineLeafMat.colorNode = mix(color(0x253617), color(0x526734), vn);

  const grapeMat = new THREE.MeshStandardNodeMaterial({ color: 0x3b1846, roughness: 0.44, metalness: 0.04 });

  const dummy = new THREE.Object3D();

  // ---- 1. VOTIVE CHOREGIC SHRINES (PEDIMENTED NAISKOI) & MARBLE ALTARS ALONG PERIPATOS ----
  // Deep -0.95m foundation plinth ensures ZERO corners ever float on the sloped Acropolis South Cliff foot!
  const shrineStoneGeo = mergeGeometries([
    boxG(2.90, 1.35, 2.30, 0, -0.42, 0),       // deep-rooted poros terrace foundation
    boxG(2.55, 0.24, 1.95, 0, 0.36, 0),        // upper marble crepidoma step
    boxG(2.10, 2.35, 0.30, 0, 1.65, -0.62),    // rear relief orthostate slab
    boxG(0.26, 2.35, 1.32, -0.96, 1.65, -0.10), // left anta wall
    boxG(0.26, 2.35, 1.32,  0.96, 1.65, -0.10), // right anta wall
    nonIdx(new THREE.CylinderGeometry(0.13, 0.16, 2.28, 8).translate(-0.72, 1.62, 0.56)), // front left Doric column
    nonIdx(new THREE.CylinderGeometry(0.13, 0.16, 2.28, 8).translate( 0.72, 1.62, 0.56)), // front right Doric column
    boxG(2.44, 0.30, 1.68, 0, 2.96, -0.02),    // architrave & cornice
    boxG(2.62, 0.14, 1.82, 0, 3.16, -0.02),    // projecting geison
    // Triangular marble pediment crown
    nonIdx(new THREE.ConeGeometry(1.66, 0.68, 4).rotateY(Math.PI / 4).scale(1.12, 1.0, 0.76).translate(0, 3.55, -0.02)),
    // Front offering altar in front of naiskos
    boxG(1.15, 0.85, 0.72, 0, 0.78, 1.48),
    boxG(1.30, 0.16, 0.84, 0, 1.24, 1.48),
  ], false);

  const shrineEmberGeo = nonIdx(new THREE.SphereGeometry(0.22, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55).scale(1.3, 0.42, 1.0).translate(0, 1.34, 1.48));
  const shrineSmokeParts = [];
  for (let r = 0; r < 2; r++) {
    const pl = new THREE.PlaneGeometry(0.75, 2.8, 2, 10);
    pl.rotateY((r * Math.PI) / 2 + 0.3);
    pl.translate(0, 2.75, 1.48);
    shrineSmokeParts.push(nonIdx(pl));
  }
  const shrineSmokeGeo = mergeGeometries(shrineSmokeParts, false);

  const shrineSpots = [
    { x: 40,  z: 91, ry: 0.14 },   // West South Slope terraced choregic shrine (V6 left!)
    // Removed steep cliff-path shrines [68, 74] & [127, 75] that read as floating stone boxes in 08!
    { x: 146, z: 93, ry: -0.35 },  // Theatre-Odeion saddle shrine overlooking stairs (V6!)
    { x: -16, z: 85, ry: 0.06 },   // Asclepieion east votive naiskos
  ];
  const shrineIM = new THREE.InstancedMesh(shrineStoneGeo, pentelic, shrineSpots.length);
  const sEmberIM = new THREE.InstancedMesh(shrineEmberGeo, emberMat, shrineSpots.length);
  const sSmokeIM = new THREE.InstancedMesh(shrineSmokeGeo, smokeMat, shrineSpots.length);
  for (const im of [shrineIM, sEmberIM, sSmokeIM]) {
    im.castShadow = false; im.userData.castShadow = false; im.receiveShadow = true;
  }
  shrineSpots.forEach((s, i) => {
    dummy.position.set(s.x, propSurfaceY(s.x, s.z), s.z);
    dummy.rotation.set(0, s.ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    shrineIM.setMatrixAt(i, dummy.matrix);
    sEmberIM.setMatrixAt(i, dummy.matrix);
    sSmokeIM.setMatrixAt(i, dummy.matrix);
  });
  shrineIM.instanceMatrix.needsUpdate = true;
  sEmberIM.instanceMatrix.needsUpdate = true;
  sSmokeIM.instanceMatrix.needsUpdate = true;
  g.add(shrineIM, sEmberIM, sSmokeIM);

  // ---- 2. SCULPTED BRONZE CHOREGIC TRIPOD MONUMENTS ALONG UPPER PERIPATOS & SADDLE STAIRS ----
  const pPedGeo = mergeGeometries([
    boxG(1.76, 1.32, 1.76, 0, -0.32, 0), // deeply rooted -0.98m into South Slope!
    boxG(1.42, 0.22, 1.42, 0, 0.42, 0),
    boxG(1.16, 0.16, 1.16, 0, 0.60, 0),
    boxG(0.92, 1.38, 0.92, 0, 1.36, 0),
    boxG(1.06, 0.12, 1.06, 0, 2.08, 0),
    boxG(1.18, 0.16, 1.18, 0, 2.20, 0),
  ], false);
  const pTripParts = [];
  // Central bronze floral support stem + double stretcher rings
  const stemPts = [
    new THREE.Vector2(0.00, 2.28), new THREE.Vector2(0.14, 2.28),
    new THREE.Vector2(0.06, 2.48), new THREE.Vector2(0.05, 2.98),
    new THREE.Vector2(0.13, 3.16), new THREE.Vector2(0.00, 3.18),
  ];
  pTripParts.push(nonIdx(new THREE.LatheGeometry(stemPts, 10)));
  pTripParts.push(nonIdx(new THREE.TorusGeometry(0.28, 0.022, 6, 14).rotateX(Math.PI * 0.5).translate(0, 2.74, 0)));
  pTripParts.push(nonIdx(new THREE.TorusGeometry(0.35, 0.022, 6, 14).rotateX(Math.PI * 0.5).translate(0, 3.14, 0)));
  // 3 curved lion-paw legs + upright ring handles (`ota`)
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    pTripParts.push(boxG(0.12, 0.07, 0.18, ca * 0.35, 2.31, sa * 0.35, 0, -a + Math.PI * 0.5));
    const lowerLeg = new THREE.CylinderGeometry(0.032, 0.044, 0.56, 6);
    lowerLeg.rotateZ(0.14);
    lowerLeg.rotateY(-a);
    lowerLeg.translate(ca * 0.32, 2.58, sa * 0.32);
    pTripParts.push(nonIdx(lowerLeg));
    const upperLeg = new THREE.CylinderGeometry(0.030, 0.036, 0.72, 6);
    upperLeg.rotateZ(-0.18);
    upperLeg.rotateY(-a);
    upperLeg.translate(ca * 0.36, 3.14, sa * 0.36);
    pTripParts.push(nonIdx(upperLeg));
    const ringH = new THREE.TorusGeometry(0.13, 0.024, 6, 12);
    ringH.rotateY(-a + Math.PI * 0.5);
    ringH.translate(ca * 0.48, 3.66, sa * 0.48);
    pTripParts.push(nonIdx(ringH));
  }
  // Sculpted classical lathe cauldron with everted lip
  const bowlPts = [
    new THREE.Vector2(0.00, 3.12), new THREE.Vector2(0.24, 3.16),
    new THREE.Vector2(0.42, 3.32), new THREE.Vector2(0.48, 3.50),
    new THREE.Vector2(0.44, 3.59), new THREE.Vector2(0.51, 3.63),
    new THREE.Vector2(0.43, 3.63), new THREE.Vector2(0.32, 3.34),
    new THREE.Vector2(0.00, 3.24),
  ];
  pTripParts.push(nonIdx(new THREE.LatheGeometry(bowlPts, 16)));
  pTripParts.push(nonIdx(new THREE.TorusGeometry(0.48, 0.030, 6, 16).rotateX(Math.PI * 0.5).translate(0, 3.62, 0)));
  const pTripGeo = mergeGeometries(pTripParts, false);

  const pTripodSpots = [
    [56, 79], [84, 71], [108, 71],
    [131.5, 81], [141.5, 81], [141.5, 103], [131.5, 108],
  ];
  const pPedIM = new THREE.InstancedMesh(pPedGeo, pentelic, pTripodSpots.length);
  const pTripIM = new THREE.InstancedMesh(pTripGeo, bronze, pTripodSpots.length);
  for (const im of [pPedIM, pTripIM]) {
    im.castShadow = false; im.userData.castShadow = false; im.receiveShadow = true;
  }
  pTripodSpots.forEach(([x, z], i) => {
    dummy.position.set(x, propSurfaceY(x, z), z);
    dummy.rotation.set(0, i * 0.52, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    pPedIM.setMatrixAt(i, dummy.matrix);
    pTripIM.setMatrixAt(i, dummy.matrix);
  });
  pPedIM.instanceMatrix.needsUpdate = true;
  pTripIM.instanceMatrix.needsUpdate = true;
  g.add(pPedIM, pTripIM);

  // ---- 3. INSCRIBED MARBLE BOUNDARY STONES (HOROI — "HOROS PERIPATOU") ----
  const horosGeo = mergeGeometries([
    boxG(0.68, 0.62, 0.42, 0, -0.14, 0), // buried foundation socket
    boxG(0.54, 1.24, 0.24, 0, 0.78, 0),  // flat-topped inscribed Pentelic shaft
    boxG(0.60, 0.08, 0.28, 0, 1.42, 0),  // crisp top abacus lip
  ], false);
  const horosSpots = [
    // South Slope Peripatos & Asclepieion sacred boundary horoi
    [-142, 75, 0.42], [-64, 88, 0.08], [-38, 88, 0.04], [12, 88, -0.06],
    [48, 83, 0.16], [94, 73, 0.02], [132, 76, -0.14], [142, 120, -0.25],
    [184, 76, -0.18], [212, 65, -0.45],
    // Street of the Tripods & Classical Agora inscribed marble boundary horoi (Batch 1 P2 + Batch 2 P2!)
    [225, 115, -0.35], [224, 52, -0.15],
    [-425, -520, 0.35], [-410, -340, 0.15], [-382, -525, 0.08],
  ];
  const horosIM = new THREE.InstancedMesh(horosGeo, pentelic, horosSpots.length);
  horosIM.name = 'peripatos-marble-horoi';
  horosIM.castShadow = false; horosIM.userData.castShadow = false; horosIM.receiveShadow = true;
  horosSpots.forEach(([x, z, ry], i) => {
    dummy.position.set(x, propSurfaceY(x, z), z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    horosIM.setMatrixAt(i, dummy.matrix);
  });
  horosIM.instanceMatrix.needsUpdate = true;
  g.add(horosIM);

  // ---- 4. LUSH GRAPE-VINE PERGOLAS & MARBLE BENCHES ON SOUTH SLOPE TERRACES (V6!) ----
  const pW = 5.4, pD = 3.8, pH = 3.05;
  const pPergTimberGeo = mergeGeometries([
    boxG(0.22, pH + 1.15, 0.22, -pW * 0.46, pH * 0.5 - 0.55, -pD * 0.44),
    boxG(0.22, pH + 1.15, 0.22,  pW * 0.46, pH * 0.5 - 0.55, -pD * 0.44),
    boxG(0.22, pH + 1.15, 0.22, -pW * 0.46, pH * 0.5 - 0.55,  pD * 0.44),
    boxG(0.22, pH + 1.15, 0.22,  pW * 0.46, pH * 0.5 - 0.55,  pD * 0.44),
    boxG(pW + 0.6, 0.18, 0.18, 0, pH, -pD * 0.44),
    boxG(pW + 0.6, 0.18, 0.18, 0, pH,  pD * 0.44),
    ...[-2.4, -1.6, -0.8, 0, 0.8, 1.6, 2.4].map((rx) => boxG(0.10, 0.12, pD + 0.5, rx, pH + 0.12, 0)),
  ], false);

  const pBenchGeo = mergeGeometries([
    boxG(2.30, 0.14, 0.60, 0, 0.50, 0),
    boxG(0.24, 0.95, 0.54, -0.88, 0.02, 0), // deeply rooted -0.45m for South Slope!
    boxG(0.24, 0.95, 0.54,  0.88, 0.02, 0),
  ], false);

  const pVineParts = [];
  const pvRnd = mulberry32(406691);
  for (let vx = -2.55; vx <= 2.56; vx += 0.46) {
    for (let vz = -1.75; vz <= 1.76; vz += 0.48) {
      if (pvRnd() < 0.22) continue;
      for (let c = 0; c < 2; c++) {
        const lf = new THREE.TetrahedronGeometry(0.18 + pvRnd() * 0.10, 0);
        lf.scale(1.65, 0.15, 1.15);
        lf.rotateX((pvRnd() - 0.5) * 0.55);
        lf.rotateY(pvRnd() * Math.PI * 2);
        lf.rotateZ((pvRnd() - 0.5) * 0.45);
        lf.translate(vx + (pvRnd() - 0.5) * 0.24, pH + 0.24 + (pvRnd() - 0.5) * 0.14, vz + (pvRnd() - 0.5) * 0.24);
        pVineParts.push(nonIdx(lf));
      }
    }
  }
  const pGrapeParts = [];
  for (let gx = -1.8; gx <= 1.81; gx += 1.2) {
    for (let gz = -1.0; gz <= 1.01; gz += 1.0) {
      const gr = new THREE.ConeGeometry(0.14, 0.36, 5);
      gr.rotateX(Math.PI);
      gr.translate(gx, pH - 0.14, gz);
      pGrapeParts.push(nonIdx(gr));
    }
  }

  const pPergSpots = [
    // West Theatre stepped South Slope garden terraces (fills empty left slope in V6!)
    { x: 26,  z: 101, ry: 0.08 },
    { x: 40,  z: 102, ry: 0.12 },
    { x: 32,  z: 115, ry: 0.06 },
    { x: 45,  z: 116, ry: 0.10 },
    // Theatre-Odeion saddle stepped garden terraces (fills empty right slope in V6!)
    { x: 128, z: 91,  ry: -0.10 },
    { x: 145, z: 104, ry: -0.20 },
    { x: 128, z: 105, ry: -0.08 },
    // Asclepieion & Upper Peripatos shaded rest arbors
    { x: -42, z: 89,  ry: 0.04 },
    { x: 20,  z: 87,  ry: -0.05 },
  ];
  const ppTimberIM = new THREE.InstancedMesh(pPergTimberGeo, timber, pPergSpots.length);
  const ppVineIM = new THREE.InstancedMesh(mergeGeometries(pVineParts, false), vineLeafMat, pPergSpots.length);
  const ppGrapeIM = new THREE.InstancedMesh(mergeGeometries(pGrapeParts, false), grapeMat, pPergSpots.length);
  const ppBenchIM = new THREE.InstancedMesh(pBenchGeo, poros, pPergSpots.length);
  for (const im of [ppTimberIM, ppVineIM, ppGrapeIM, ppBenchIM]) {
    im.castShadow = false; im.userData.castShadow = false; im.receiveShadow = true;
  }
  pPergSpots.forEach((p, i) => {
    const py = propSurfaceY(p.x, p.z);
    dummy.position.set(p.x, py, p.z);
    dummy.rotation.set(0, p.ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    ppTimberIM.setMatrixAt(i, dummy.matrix);
    ppVineIM.setMatrixAt(i, dummy.matrix);
    ppGrapeIM.setMatrixAt(i, dummy.matrix);
    ppBenchIM.setMatrixAt(i, dummy.matrix);
    if (propPools) {
      const vx = p.x + 2.2, vz = p.z + 1.1;
      propPools.antiqueVases.push({ x: vx, y: propSurfaceY(vx, vz), z: vz, ry: i * 1.1, sc: 0.90 });
    }
  });
  ppTimberIM.instanceMatrix.needsUpdate = true;
  ppVineIM.instanceMatrix.needsUpdate = true;
  ppGrapeIM.instanceMatrix.needsUpdate = true;
  ppBenchIM.instanceMatrix.needsUpdate = true;
  g.add(ppTimberIM, ppVineIM, ppGrapeIM, ppBenchIM);

  return g;
}

/**
 * ENRICHED 406 BCE STREET LIFE:
 *   - Domed clay neighborhood bread ovens (ipnoi) with glowing hearth embers & curling smoke wisps
 *   - Roadside stone watering troughs along major trade arteries
 *   - Batched shopkeeper wares (woven produce baskets & amphora racks along Street of Tripods & Marble Workers)
 * Strictly InstancedMeshes with castShadow = false + userData.castShadow = false!
 */
function buildStreetLifeOvensTroughsAndWares(propPools) {
  const g = new THREE.Group();
  g.name = 'athens-406bce-street-ovens-troughs-wares';

  const poros = marbleMaterial({ variant: 'poros', tint: 0xb7a78e });
  const terracotta = marbleMaterial({ variant: 'terracotta', tint: 0xb55e3c });
  const emberMat = createForgeEmberMaterial();
  const smokeMat = createIncenseSmokeMaterial();
  const waterMat = createCalmWaterMaterial(0x283e42, 0x16262a, 0.22);
  const wickerMat = createWickerMaterial();

  const dummy = new THREE.Object3D();

  // ---- 1. NEIGHBORHOOD DOMED CLAY BREAD OVENS (IPNOI) WITH GLOWING EMBERS & HEARTH SMOKE ----
  const ovenBaseGeo = mergeGeometries([
    boxG(1.95, 1.30, 1.95, 0, 0.25, 0), // stone oven hearth table rooted -0.40m
    boxG(2.08, 0.14, 2.08, 0, 0.94, 0), // projecting stone hearth slab
  ], false);
  const ovenDomeGeo = mergeGeometries([
    nonIdx(new THREE.SphereGeometry(0.88, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56).scale(1.0, 1.12, 1.0).translate(0, 0.98, -0.08)),
    nonIdx(new THREE.CylinderGeometry(0.20, 0.28, 0.72, 8).translate(0, 2.15, -0.25)), // clay flue chimney
    boxG(0.74, 0.58, 0.52, 0, 1.24, 0.72), // front baking arch mouth
  ], false);
  const ovenEmberGeo = boxG(0.52, 0.34, 0.16, 0, 1.16, 0.94);
  const ovenSmokeParts = [];
  for (let r = 0; r < 2; r++) {
    const pl = new THREE.PlaneGeometry(0.85, 3.2, 2, 10);
    pl.rotateY((r * Math.PI) / 2 + 0.25);
    pl.translate(0, 4.0, -0.25);
    ovenSmokeParts.push(nonIdx(pl));
  }
  const ovenSmokeGeo = mergeGeometries(ovenSmokeParts, false);

  // Strict road-clearance filter so NO bread oven, watering trough, or shop basket EVER spawns on a cobbled road!
  const isClearOfAllRoads = (x, z, pad = 2.0) => {
    for (let i = 0; i < ANCIENT_ROADS.length; i++) {
      const rd = ANCIENT_ROADS[i];
      if (distToPolylineWithTangent(x, z, rd.pts).dist < rd.width * 0.5 + pad) return false;
    }
    return true;
  };

  const ovenSpots = [
    { x: -332, z: -368, ry: 0.45 },  // Agora central bakery corner (V3!)
    { x: -463, z: -282, ry: 1.10 },  // Street of the Marble Workers artisan bakery (cleanly OFF cobbled road!)
    { x: -544, z: -132, ry: -0.60 }, // Melite/Koile crossroads bakery
    { x: 215,  z: 42,   ry: -1.40 }, // Street of the Tripods corner bakery (cleanly OFF road!)
    { x: 253,  z: -68,  ry: -1.65 }, // Kydathenaion avenue bakery
    { x: -668, z: -756, ry: 0.80 },  // Inner Dipylon Gate traveler bakery (V9!)
  ].filter((o) => isClearOfAllRoads(o.x, o.z, 2.0));
  const ovBaseIM = new THREE.InstancedMesh(ovenBaseGeo, poros, ovenSpots.length);
  const ovDomeIM = new THREE.InstancedMesh(ovenDomeGeo, terracotta, ovenSpots.length);
  const ovEmberIM = new THREE.InstancedMesh(ovenEmberGeo, emberMat, ovenSpots.length);
  const ovSmokeIM = new THREE.InstancedMesh(ovenSmokeGeo, smokeMat, ovenSpots.length);
  for (const im of [ovBaseIM, ovDomeIM, ovEmberIM, ovSmokeIM]) {
    im.castShadow = false; im.userData.castShadow = false; im.receiveShadow = true;
  }
  ovenSpots.forEach((o, i) => {
    dummy.position.set(o.x, propSurfaceY(o.x, o.z), o.z);
    dummy.rotation.set(0, o.ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    ovBaseIM.setMatrixAt(i, dummy.matrix);
    ovDomeIM.setMatrixAt(i, dummy.matrix);
    ovEmberIM.setMatrixAt(i, dummy.matrix);
    ovSmokeIM.setMatrixAt(i, dummy.matrix);
  });
  for (const im of [ovBaseIM, ovDomeIM, ovEmberIM, ovSmokeIM]) im.instanceMatrix.needsUpdate = true;
  g.add(ovBaseIM, ovDomeIM, ovEmberIM, ovSmokeIM);

  // ---- 2. ROADSIDE STONE WATERING TROUGHS (WITH COOL WATER) ALONG TRADE ARTERIES ----
  const troughStoneGeo = mergeGeometries([
    boxG(2.65, 0.88, 0.18, 0, 0.24,  0.44),
    boxG(2.65, 0.88, 0.18, 0, 0.24, -0.44),
    boxG(0.18, 0.88, 0.96, -1.24, 0.24, 0),
    boxG(0.18, 0.88, 0.96,  1.24, 0.24, 0),
    boxG(2.45, 0.42, 0.88, 0, 0.02, 0),
  ], false);
  const troughWaterGeo = nonIdx(new THREE.PlaneGeometry(2.26, 0.68).rotateX(-Math.PI * 0.5).translate(0, 0.58, 0));

  const troughSpots = [
    { x: -556, z: -656, ry: 0.78 },  // Panathenaic Way Kerameikos horse trough (cleanly off cobbles!)
    { x: -454, z: -316, ry: 1.20 },  // Street of the Marble Workers trough
    { x: 235,  z: 48,   ry: -0.40 }, // Street of the Tripods trough
    { x: 158,  z: 162,  ry: -0.15 }, // Sanctuary of Dionysus South road trough
    { x: -735, z: -822, ry: 0.78 },  // Demosion Sema outside Dipylon Gate (V9!)
    { x: -506, z: -162, ry: 0.25 },  // Koile crossroads trough
  ].filter((t) => isClearOfAllRoads(t.x, t.z, 1.6));
  const trStoneIM = new THREE.InstancedMesh(troughStoneGeo, poros, troughSpots.length);
  const trWaterIM = new THREE.InstancedMesh(troughWaterGeo, waterMat, troughSpots.length);
  for (const im of [trStoneIM, trWaterIM]) {
    im.castShadow = false; im.userData.castShadow = false; im.receiveShadow = true;
  }
  troughSpots.forEach((t, i) => {
    dummy.position.set(t.x, propSurfaceY(t.x, t.z), t.z);
    dummy.rotation.set(0, t.ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    trStoneIM.setMatrixAt(i, dummy.matrix);
    trWaterIM.setMatrixAt(i, dummy.matrix);
  });
  trStoneIM.instanceMatrix.needsUpdate = true;
  trWaterIM.instanceMatrix.needsUpdate = true;
  g.add(trStoneIM, trWaterIM);

  // ---- 2b. PLATO'S PHAEDRUS ILISSOS RIVERBANK STEPPING-STONES & MARBLE BENCH (shot_086, (550, 460)) ----
  {
    const stepGeo = nonIdx(new THREE.CylinderGeometry(0.62, 0.74, 0.42, 9));
    const ilissosStones = [
      [544, 466], [547, 468], [550, 470], [553, 472], [556, 474],
      [546, 461], [552, 460], [558, 458],
    ];
    const stIM = new THREE.InstancedMesh(stepGeo, poros, ilissosStones.length);
    stIM.name = 'phaedrus-ilissos-stepping-stones';
    stIM.castShadow = false; stIM.userData.castShadow = false; stIM.receiveShadow = true;
    ilissosStones.forEach(([x, z], i) => {
      dummy.position.set(x, heightAt(x, z) - 0.04, z);
      dummy.rotation.set(0, i * 0.9, 0);
      dummy.scale.set(0.85 + (i % 3) * 0.16, 1.0, 0.78 + ((i + 1) % 3) * 0.14);
      dummy.updateMatrix();
      stIM.setMatrixAt(i, dummy.matrix);
    });
    stIM.instanceMatrix.needsUpdate = true;
    g.add(stIM);
  }

  // ---- 3. ROADSIDE SHOPKEEPER WOVEN BASKETS & POTTERY RACK CLUSTERS ----
  const shopBasketClusterGeo = mergeGeometries([
    buildWickerBasketGeo().translate(-0.48, 0, 0.12),
    buildWickerBasketGeo().scale(0.84, 0.88, 0.84).translate(0.32, 0, -0.18),
    buildWickerBasketGeo().scale(0.72, 0.76, 0.72).translate(0.14, 0, 0.44),
  ], false);
  const shopWaresSpots = [
    { x: -360, z: -454, ry: 0.35 }, { x: -342, z: -418, ry: 1.15 },
    { x: -308, z: -348, ry: -0.50 }, { x: -464, z: -260, ry: 0.80 },
    // Simon the Shoemaker's lively cobbler corner (-420..-434, -330..-338 — Batch 2 P1 #8!)
    { x: -422, z: -332, ry: 0.62 }, { x: -429, z: -336, ry: -0.45 }, { x: -416, z: -335, ry: 0.25 },
    { x: 236,  z: 36,   ry: -0.25 }, { x: 251,  z: -48,  ry: 0.15 },
    { x: 82,   z: 152,  ry: 0.22 }, { x: 118,  z: 150,  ry: -0.30 },
    { x: -698, z: -774, ry: 0.72 }, { x: -738, z: -746, ry: 0.95 },
  ].filter((s) => isClearOfAllRoads(s.x, s.z, 1.4));
  const swBasketIM = new THREE.InstancedMesh(shopBasketClusterGeo, wickerMat, shopWaresSpots.length);
  swBasketIM.name = 'athens-roadside-shop-baskets';
  swBasketIM.castShadow = false; swBasketIM.userData.castShadow = false; swBasketIM.receiveShadow = true;
  shopWaresSpots.forEach((s, i) => {
    const sy = propSurfaceY(s.x, s.z);
    dummy.position.set(s.x, sy, s.z);
    dummy.rotation.set(0, s.ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    swBasketIM.setMatrixAt(i, dummy.matrix);
    if (propPools && i % 2 === 0) {
      propPools.jugs.push({ x: s.x + 0.68, y: propSurfaceY(s.x + 0.68, s.z + 0.24), z: s.z + 0.24, ry: s.ry + 0.6, sc: 0.88 });
    }
  });
  swBasketIM.instanceMatrix.needsUpdate = true;
  g.add(swBasketIM);

  // Enrich Simon the Shoemaker's Corner (-424, -332) with cobbler workbench, stools & stacked leather/craft crates!
  if (propPools) {
    const sy1 = propSurfaceY(-424.5, -333.5);
    propPools.tables2.push({ x: -424.5, y: sy1, z: -333.5, ry: 0.72, sc: 1.02 });
    propPools.chairs.push({ x: -423.2, y: propSurfaceY(-423.2, -332.8), z: -332.8, ry: 2.8, sc: 0.96 });
    propPools.chairs.push({ x: -425.8, y: propSurfaceY(-425.8, -334.2), z: -334.2, ry: 0.4, sc: 0.94 });
    propPools.cheeseBoxes.push({ x: -426.2, y: propSurfaceY(-426.2, -332.2), z: -332.2, ry: 0.35, sc: 1.12 });
    propPools.barrels.push({ x: -421.0, y: propSurfaceY(-421.0, -334.0), z: -334.0, ry: 1.1, sc: 0.92 });
  }

  return g;
}

// One level bowl with a continuous hoop, three splayed legs and flared
// bronze feet. Vary the length below the hoop, never the height of the rim.
function brazierLeg(x, y, z, angle, ground) {
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const fx = x + .26 * cos, fz = z + .26 * sin;
  const bottom = ground(fx, fz) - y;
  const profile = [[.001, bottom-.003], [.044, bottom-.003], [.044, bottom+.012],
    [.029, bottom+.031], [.024, bottom+.058], [.020, .483], [.027, .496],
    [.027, .541], [.019, .551], [.023, .913], [.034, .928], [.034, .975]];
  const leg = new THREE.LatheGeometry(profile.map(([r,h]) => new THREE.Vector2(r,h)), 10);
  const p = leg.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const h = p.getY(i);
    const d = .26 - .10 * h;
    const px = x + p.getX(i) + d*cos, pz = z + p.getZ(i) + d*sin;
    // Seat the underside and lip on the local slope, including across a seam.
    const py = h < bottom+.02 ? ground(px,pz) + h - bottom : y + h;
    p.setXYZ(i, px, py, pz);
  }
  leg.computeVertexNormals();
  return nonIdx(leg);
}

/**
 * HERO STREET OF THE TRIPODS 406 BCE LIVING AVENUE DRESSING (`[216, 66] -> [242, -32]`):
 *   - Overhead draped festive woven cloth banners & olive-leaf garlands strung across the avenue between houses
 *   - Real Poly Haven photogrammetry amphorae, crates, wicker baskets, wine barrels & wooden stools clustered
 *     outside shop doorways (STRICTLY >= 2.2m clear of every open doorway of our 8 hero enterable houses!)
 *   - Carved Pentelic marble street benches with sculpted lion-leg supports
 *   - Bronze pedestal/wall braziers with warm glowing charcoal embers & delicate incense wisps
 *   - Inscribed Pentelic marble `horoi` (boundary stones) framing the avenue!
 */
function buildStreetOfTheTripodsHeroDressing(propPools, ground) {
  const g = new THREE.Group();
  g.name = 'street-of-the-tripods-hero-dressing';

  const pentelic = marbleMaterial({ variant: 'pentelic', tint: 0xdfd3be });
  const timber = marbleMaterial({ variant: 'timber', tint: 0x765234 });
  const bronze = bronzeMaterial();
  const emberMat = createForgeEmberMaterial();
  const smokeMat = createIncenseSmokeMaterial();
  const bannerMat = createWovenCanvasMaterial({ animateBreeze: true, sssGain: 0.95 });
  const oliveLeafMat = createGrapeVineLeafMaterial();
  const ropeMat = new THREE.MeshStandardNodeMaterial({ color: 0x8e7450, roughness: 0.94, metalness: 0.0 });
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();

  // Exact open doorway & exterior stair corridors of the 8 hero enterable houses along Street of the Tripods — NEVER block!
  const heroDoorways = [
    [226.76, 43.30, -1], [230.85, 22.71, -1], [234.07, 1.26, -1], [216.25, 25.29, 1],
    [218.55, 3.82, 1], [236.39, -21.11, -1], [222.13, -19.29, 1], [223.80, 62.61, -1],
  ];
  const isClearOfDoors = (x, z, pad = 2.45) => {
    for (let i = 0; i < heroDoorways.length; i++) {
      const [dx, dz, sideDir] = heroDoorways[i];
      if (Math.hypot(x - dx, z - dz) < pad) return false;
      // Keep a clean >= 1.8m approach corridor in front of every East & West exterior staircase!
      const stairPad = sideDir > 0 ? Math.max(pad, 2.85) : Math.max(pad * 0.88, 2.05);
      if (Math.hypot(x - (dx + sideDir * 1.65), z - dz) < stairPad) return false;
    }
    return true;
  };

  // ---- 1. MUTED OVERHEAD SUN-SHADE LINEN CORDS FURTHER NORTH ALONG TRIPODS (ANCHORED WALL-TO-WALL, ZERO LONE POLES IN G02!) ----
  const spanConfigs = [
    { ax: 216.0, az: 13.4, bx: 232.6, bz: 11.8, tint: 0x916354 }, // Muted faded madder wall-to-wall by Kapeleion
    { ax: 218.2, az: -3.2, bx: 234.8, bz: -4.8, tint: 0xa48a5b }, // Muted raw ochre wall-to-wall north of Kriton's bakery
    { ax: 220.4, az: -15.4, bx: 236.4, bz: -17.0, tint: 0x626f75 }, // Sun-faded slate-woad wall-to-wall by Sculptor / Olive Press
  ];

  const ropeParts = [];
  const poleParts = [];
  const bannerGeos = [];

  spanConfigs.forEach((sp, idx) => {
    const yA = propSurfaceY(sp.ax, sp.az) + 4.45;
    const yB = propSurfaceY(sp.bx, sp.bz) + 4.45;
    const yHigh = Math.max(yA, yB);
    const dx = sp.bx - sp.ax, dz = sp.bz - sp.az;
    const spanLen = Math.hypot(dx, dz);
    const ux = dx / spanLen, uz = dz / spanLen;

    // Subtle high eave timber wall-rings only (NO freestanding street poles blocking G02 West-side stairs!)
    for (const [px, pz] of [[sp.ax, sp.az], [sp.bx, sp.bz]]) {
      poleParts.push(nonIdx(new THREE.SphereGeometry(0.075, 6, 5).translate(px, yHigh, pz)));
    }

    // Smooth catenary braided cord + softly draped woven-linen pennants (ZERO cardboard leaf triangles!)
    const nSegs = 12;
    const sagMax = 0.68;
    for (let s = 0; s < nSegs; s++) {
      const t0 = s / nSegs, t1 = (s + 1) / nSegs;
      const tm = (t0 + t1) * 0.5;
      const x0 = sp.ax + dx * t0, z0 = sp.az + dz * t0;
      const x1 = sp.ax + dx * t1, z1 = sp.az + dz * t1;
      const sag0 = Math.sin(t0 * Math.PI) * sagMax;
      const sag1 = Math.sin(t1 * Math.PI) * sagMax;
      const py0 = yHigh - sag0;
      const py1 = yHigh - sag1;

      const p0 = new THREE.Vector3(x0, py0, z0);
      const p1 = new THREE.Vector3(x1, py1, z1);
      const dv = new THREE.Vector3().subVectors(p1, p0);
      const segL = dv.length();
      const cord = new THREE.CylinderGeometry(0.016, 0.016, segL + 0.02, 5);
      cord.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dv.clone().normalize()));
      cord.translate((x0 + x1) * 0.5, (py0 + py1) * 0.5, (z0 + z1) * 0.5);
      ropeParts.push(nonIdx(cord));

      // Graceful hanging woven linen pennants with gentle wind curve across center 8 segments
      if (s >= 2 && s <= nSegs - 3) {
        const dropH = (s % 2 === 0 ? 0.62 : 0.48) + Math.sin(tm * Math.PI) * 0.14;
        const midX0 = x0 + uz * 0.04, midZ0 = z0 - ux * 0.04;
        const midX1 = x1 + uz * 0.04, midZ1 = z1 - ux * 0.04;
        const pGeo = mergeGeometries([
          quadG(
            [x0, py0 - 0.03, z0], [x1, py1 - 0.03, z1],
            [midX1, py1 - dropH * 0.52, midZ1], [midX0, py0 - dropH * 0.52, midZ0],
            [t0, 0.0], [t1, 0.0], [t1, 0.50], [t0, 0.50],
          ),
          quadG(
            [midX0, py0 - dropH * 0.52, midZ0], [midX1, py1 - dropH * 0.52, midZ1],
            [x1 + uz * 0.09, py1 - dropH, z1 - ux * 0.09], [x0 + uz * 0.09, py0 - dropH, z0 - ux * 0.09],
            [t0, 0.50], [t1, 0.50], [t1, 0.96], [t0, 0.96],
          ),
        ], false);
        bannerGeos.push({ geo: pGeo, tint: (s + idx) % 3 === 0 ? sp.tint : ((s + idx) % 3 === 1 ? 0xc2b59c : 0x9e8c72) });
      }
    }
  });

  if (ropeParts.length) {
    const rM = new THREE.Mesh(mergeGeometries(ropeParts, false), ropeMat);
    rM.name = 'tripods-overhead-garland-ropes';
    rM.castShadow = false; rM.userData.castShadow = false;
    g.add(rM);
  }
  if (poleParts.length) {
    const pM = new THREE.Mesh(mergeGeometries(poleParts, false), timber);
    pM.name = 'tripods-overhead-garland-poles';
    pM.castShadow = false; pM.userData.castShadow = false; pM.receiveShadow = true;
    g.add(pM);
  }
  // Group banners by 3 muted mineral-dyed linen hues -> lean 3 draw calls!
  const byTint = new Map();
  for (const bg of bannerGeos) {
    if (!byTint.has(bg.tint)) byTint.set(bg.tint, []);
    byTint.get(bg.tint).push(bg.geo);
  }
  for (const [hex, geos] of byTint.entries()) {
    const bMat = createWovenCanvasMaterial({ animateBreeze: true, sssGain: 0.25, baseTint: hex });
    const bm = new THREE.Mesh(mergeGeometries(geos, false), bMat);
    bm.name = `tripods-overhead-banners-${hex.toString(16)}`;
    bm.castShadow = false; bm.userData.castShadow = false;
    g.add(bm);
  }

  // ---- 2. CARVED PENTELIC MARBLE STREET BENCHES WITH SCULPTED LION-LEG SUPPORTS ----
  const marbleBenchGeo = mergeGeometries([
    // Moulded seat slab with subtle front edge overhang
    boxG(1.96, 0.13, 0.58, 0, 0.50, 0),
    boxG(1.86, 0.06, 0.50, 0, 0.41, 0),
    // Sculpted winged lion-paw bench legs (rooted -0.25m for sloped cobbles)
    boxG(0.18, 0.72, 0.52, -0.76, 0.08, 0),
    boxG(0.18, 0.72, 0.52,  0.76, 0.08, 0),
    boxG(0.24, 0.12, 0.58, -0.76, 0.04, 0.03),
    boxG(0.24, 0.12, 0.58,  0.76, 0.04, 0.03),
    // Carved back-stretcher rail
    boxG(1.42, 0.14, 0.10, 0, 0.28, -0.14),
  ], false);
  const benchSpots = [
    { x: 225.4, z: 57.6, ry: -1.48 }, // South of Choragos House (clear of doorway!)
    { x: 226.4, z: 36.8, ry: -1.42 }, // Beside House of Nikias south flank
    { x: 217.2, z: 32.0, ry:  1.72 }, // Opposite Nikias along west side
    { x: 230.2, z: 16.5, ry: -1.42 }, // Between Euphronios Pottery & Kriton Bakery
    { x: 218.2, z: 10.6, ry:  1.72 }, // Beside Kapeleion Wine Tavern
    { x: 221.4, z: -12.6, ry: 1.74 }, // Near Marble Sculptor Atelier
  ].filter((b) => isClearOfDoors(b.x, b.z, 2.3));
  if (benchSpots.length) {
    const bm = new THREE.InstancedMesh(marbleBenchGeo, pentelic, benchSpots.length);
    bm.name = 'tripods-marble-street-benches';
    bm.castShadow = false; bm.userData.castShadow = false; bm.receiveShadow = true;
    benchSpots.forEach((b, i) => {
      dummy.position.set(b.x, propSurfaceY(b.x, b.z), b.z);
      dummy.rotation.set(0, b.ry, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      bm.setMatrixAt(i, dummy.matrix);
    });
    bm.instanceMatrix.needsUpdate = true;
    g.add(bm);
  }

  // ---- 3. BRONZE STREET BRAZIERS WITH GLOWING EMBERS FLANKING DOORWAYS & MONUMENTS ----
  const bBowlPts = [
    new THREE.Vector2(0.00, 0.92), new THREE.Vector2(0.14, 0.94),
    new THREE.Vector2(0.28, 1.06), new THREE.Vector2(0.32, 1.18),
    new THREE.Vector2(0.36, 1.21), new THREE.Vector2(0.27, 1.21),
    new THREE.Vector2(0.20, 1.04), new THREE.Vector2(0.00, 1.00),
  ];
  const bowl = nonIdx(new THREE.LatheGeometry(bBowlPts, 32));
  const hoop = nonIdx(new THREE.TorusGeometry(.208, .013, 8, 32).rotateX(Math.PI * .5).translate(0, .52, 0));
  const brazierEmberGeo = nonIdx(new THREE.SphereGeometry(0.22, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55).scale(1.0, 0.45, 1.0).translate(0, 1.14, 0));
  const brazierSmokeParts = [];
  for (let r = 0; r < 2; r++) {
    const pl = new THREE.PlaneGeometry(0.55, 1.8, 2, 8);
    pl.rotateY((r * Math.PI) / 2 + 0.4);
    pl.translate(0, 2.08, 0);
    brazierSmokeParts.push(nonIdx(pl));
  }
  const brazierSmokeGeo = mergeGeometries(brazierSmokeParts, false);

  const brazierSpots = [
    [227.6, 39.2], // Flanking House of Nikias south side (removed wall-clipping [227.6, 48.2] bowl from G01 right!)
    [229.8, 26.8], [231.6, 18.8], // Flanking Euphronios Pottery Studio
    [233.2,  5.2], [218.6,  9.4], // Flanking Kriton Bakery & Kapeleion Tavern (clear of West stairs!)
    [216.6, 19.4],
    [221.4, 51.4, .75*Math.PI], // Set one foot along the diagonal edge of the victory tripod's landing.
    [235.6, -17.4], [222.2, -13.6], // By Olive Press & Sculptor Atelier (clear of West stairs!)
  ].filter(([x, z]) => isClearOfDoors(x, z, 2.35));

  if (brazierSpots.length) {
    const bronzeParts = [];
    const emIM = new THREE.InstancedMesh(brazierEmberGeo, emberMat, brazierSpots.length);
    const smIM = new THREE.InstancedMesh(brazierSmokeGeo, smokeMat, brazierSpots.length);
    brazierSpots.forEach(([x, z, alignment], i) => {
      const y = ground(x, z);
      const angle = alignment ?? -i * 1.1;
      bronzeParts.push(bowl.clone().translate(x,y,z), hoop.clone().translate(x,y,z));
      for (let k = 0; k < 3; k++) {
        bronzeParts.push(brazierLeg(x, y, z, angle + k * Math.PI * 2 / 3, ground));
      }
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, -angle, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      emIM.setMatrixAt(i, dummy.matrix);
      smIM.setMatrixAt(i, dummy.matrix);
    });
    const brIM = new THREE.Mesh(mergeGeometries(bronzeParts, false), bronze);
    brIM.name = 'tripods-bronze-braziers';
    for (const im of [brIM, emIM, smIM]) {
      im.castShadow = false; im.userData.castShadow = false; im.receiveShadow = true;
    }
    emIM.instanceMatrix.needsUpdate = true;
    smIM.instanceMatrix.needsUpdate = true;
    g.add(brIM, emIM, smIM);
  }

  // ---- 4. LIVED-IN SHOPFRONT CLUSTERS OF REAL POLY HAVEN AMPHORAE, CRATES, BASKETS & BARRELS ----
  // Every cluster is tucked beside house walls & STRICTLY >= 2.2m clear of every hero building doorway!
  if (propPools) {
    const shopClusters = [
      // Choragos House corner & House of Nikias flanks (100% clear of G01 camera, Nikias wall & steps!)
      { x: 224.8, z: 59.0, ry: -1.5, kind: 'wine' },
      { x: 226.2, z: 50.6, ry: -1.4, kind: 'amphora' },
      { x: 227.6, z: 38.4, ry: -1.4, kind: 'basket' },
      // Pottery Studio of Euphronios exterior display cluster
      { x: 229.8, z: 27.6, ry: -1.4, kind: 'pottery' },
      { x: 231.5, z: 18.2, ry: -1.4, kind: 'pottery' },
      // Bakery of Kriton exterior flour barrels & bread baskets
      { x: 233.2, z:  5.8, ry: -1.4, kind: 'bakery' },
      { x: 234.8, z: -3.2, ry: -1.4, kind: 'bakery' },
      // Household of Lysistrata (west side — cleanly outside 2.5m exterior stairs!)
      { x: 217.0, z: 30.5, ry:  1.7, kind: 'basket' },
      { x: 216.6, z: 18.6, ry:  1.7, kind: 'amphora' },
      // Kapeleion Wine Tavern exterior barrels, stools & wine jugs (cleanly outside West stairs!)
      { x: 218.6, z:  9.8, ry:  1.7, kind: 'wine' },
      { x: 219.0, z: -2.4, ry:  1.7, kind: 'wine' },
      // Attic Olive-Oil Press & Marble Sculptor Atelier
      { x: 235.6, z: -16.4, ry: -1.38, kind: 'amphora' },
      { x: 237.2, z: -25.4, ry: -1.38, kind: 'wine' },
      { x: 222.4, z: -13.4, ry:  1.74, kind: 'pottery' },
      { x: 223.0, z: -25.0, ry:  1.74, kind: 'basket' },
    ];
    for (const cl of shopClusters) {
      if (!isClearOfDoors(cl.x, cl.z, 2.25)) continue;
      const c = Math.cos(cl.ry), s = Math.sin(cl.ry);
      const place = (pool, lx, lz, sc, dr = 0) => {
        const wx = cl.x + lx * c + lz * s;
        const wz = cl.z - lx * s + lz * c;
        if (!isClearOfDoors(wx, wz, 2.1)) return;
        pool.push({ x: wx, y: propSurfaceY(wx, wz), z: wz, ry: cl.ry + dr, sc });
      };
      if (cl.kind === 'wine') {
        place(propPools.barrels, -0.55, 0.12, 0.86, 0.3);
        place(propPools.barrels2, 0.35, -0.18, 0.82, 1.1);
        place(propPools.jugs, 0.12, 0.52, 0.96, -0.5);
        place(propPools.woodenStool1, 0.95, 0.35, 0.95, 0.6);
      } else if (cl.kind === 'pottery') {
        place(propPools.antiqueVases, -0.50, 0.10, 1.02, 0.4);
        place(propPools.ceramicVase2, 0.18, -0.16, 0.96, 1.3);
        place(propPools.ceramicVase3, 0.68, 0.15, 0.92, -0.6);
        place(propPools.woodenCrate2, -0.10, 0.48, 0.96, 0.12);
      } else if (cl.kind === 'bakery') {
        place(propPools.wickerBasket1, -0.45, 0.18, 1.04, 0.4);
        place(propPools.wickerBasket2, 0.25, 0.28, 1.06, -0.3);
        place(propPools.woodenCrate1, 0.55, -0.22, 0.98, 0.2);
        place(propPools.woodenBucket1, -0.78, -0.12, 0.94, 0.8);
      } else if (cl.kind === 'basket') {
        place(propPools.wickerBasket1, -0.42, 0.15, 1.02, 0.7);
        place(propPools.wickerBasket2, 0.24, 0.30, 0.98, -0.4);
        place(propPools.antiqueVases, 0.58, -0.14, 0.92, 0.2);
        place(propPools.woodenStool1, -0.82, 0.26, 0.94, 0.9);
      } else {
        // 'amphora'
        place(propPools.antiqueVases, -0.48, 0.10, 1.04, 0.2);
        place(propPools.ceramicVase4, 0.16, -0.12, 0.94, 0.8);
        place(propPools.brassVase2, 0.62, 0.16, 0.92, -0.4);
        place(propPools.woodenCrate1, -0.12, 0.46, 0.92, 0.15);
      }
    }
  }

  return g;
}

/**
 * Round 24/25 Street Chickens & Non-Uniform Ground Clutter (`01` Street of the Tripods & `11` Classical Agora):
 *   - 10 smooth-shaded Mediterranean Chickens (5 in 01 verge/cobble edge + 5 in 11 Agora foreground), 2 poses (standing & pecking)
 *   - 01 Wall-base & cobble-edge clutter: 2 CC0 wooden stools, broken terracotta amphora + sherds, clustered curved straw
 * (Primitive procedural dog/goats/donkey removed in R25; 100% grounded via propSurfaceY(), strictly clear of 02 Nikias doorway!)
 */
// The sampler already checks a 20 cm radius. A curled cat fits within
// that contact area. Sampling a second, larger ring made it hover uphill.
export function animalBase(it,sample,r=.32) {
  if(it.y!==undefined)return it.y;
  const {x,z,yOff=0}=it;
  if(!sample)return propSurfaceY(x,z,yOff);
  const center=sample(x,z);
  if(it.compact)return center+yOff;
  return Math.max(center,sample(x+r,z),sample(x-r,z),sample(x,z+r),sample(x,z-r))+yOff;
}

function buildTripodsAndAgoraAnimalsAndStreetClutter(propPools, rootGroup, animalBatches, ground) {
  const g = new THREE.Group();
  g.name = 'tripods-agora-animals-and-clutter';
  const rnd = mulberry32(4062424);

  // =========================================================================
  // ROUND 58 PHOTOREALISTIC FULL-PBR MEDITERRANEAN ANIMALS (14 CC0 ANATOMICAL GLBs!)
  //   - Uses EACH GLB's real embedded UV-mapped 1024x1024 PBR maps (BaseColor, Normal, ORM)
  //     preserving crisp fur/wool/feathers, realistic hooves/claws/beaks, and glossy wet eyes!
  //   - Supports multi-material GLBs (e.g., `donkey_laden` w/ woven wicker panniers & terracotta amphorae)
  //   - Subtle Mediterranean sun fur/feather grazing rim + alive breathing/head-bob vertex animation
  //     with feet/paws/hooves 100% pinned at local y === 0.000m!
  // =========================================================================
  const buildAnimalPbrMaterial = (rawMat, spec, slotIdx = 0) => {
    const isBird = Boolean(spec.isBird);
    const isResting = spec.id === 'dog_resting' || spec.id === 'cat_resting';
    const srcMap = rawMat?.map || null;
    const srcNor = rawMat?.normalMap || null;
    const srcRough = rawMat?.roughnessMap || null;
    const mat = new THREE.MeshStandardNodeMaterial({
      color: rawMat?.color ? rawMat.color.clone() : new THREE.Color(0xffffff),
      map: srcMap,
      normalMap: srcNor,
      // Smooth normal scale kills single-pixel specular fireflies on fur/feathers!
      normalScale: new THREE.Vector2(isBird ? 0.64 : 0.68, isBird ? 0.64 : 0.68),
      aoMap: rawMat?.aoMap || null,
      aoMapIntensity: rawMat?.aoMap ? 0.45 : 0.0,
      roughness: isBird ? 0.78 : 0.84,
      metalness: 0.0,
    });
    mat.name = `animal-pbr:${spec.id}:${slotIdx}`;

    if (srcMap) {
      srcMap.colorSpace = THREE.SRGBColorSpace;
      srcMap.anisotropy = 4;
    }
    if (srcNor) srcNor.anisotropy = 4;
    const gp = positionGeometry;
    const wp = positionWorld;
    const phase = wp.x.mul(0.43).add(wp.z.mul(0.67));
    const groundPin = isResting
      ? smoothstep(0.06, 0.22, gp.y)
      : smoothstep(0.04, isBird ? 0.11 : 0.28, gp.y);
    const breathAmp = isResting ? 0.0022 : (isBird ? 0.0022 : 0.0050);
    const breathY = sin(time.mul(isBird ? 3.2 : 1.9).add(phase)).mul(breathAmp).mul(groundPin);
    const frontMask = isResting
      ? float(0.0)
      : smoothstep(0.04, isBird ? 0.14 : 0.36, gp.z).mul(groundPin);
    const isPecking = spec.id === 'chicken_peck' || spec.id === 'pigeon_pecking';
    const headBobAmp = isPecking ? 0.010 : (isBird ? 0.006 : 0.009);
    const headBobY = sin(time.mul(isPecking ? 4.6 : (isBird ? 3.4 : 1.7)).add(phase.mul(1.7))).mul(headBobAmp).mul(frontMask);
    const animPosNode = positionLocal.add(vec3(float(0.0), breathY.add(headBobY), float(0.0)));

    const isHairCardSlot = (rawMat?.name || '').toLowerCase().includes('mane') || (rawMat?.name || '').toLowerCase().includes('goat_beard');
    if (isHairCardSlot) {
      const hairMat = new THREE.MeshStandardNodeMaterial({
        color: new THREE.Color(0xffffff),
        map: srcMap,
        roughness: 0.72,
        metalness: 0.0,
        alphaTest: 0.34,
        side: THREE.DoubleSide,
      });
      hairMat.name = `animal-hair:${spec.id}:${slotIdx}`;
      hairMat.positionNode = animPosNode;
      if (srcMap) {
        hairMat.colorNode = texture(srcMap).rgb;
        hairMat.opacityNode = texture(srcMap).a;
      }
      const wnH = normalize(normalWorldGeometry);
      const vdH = normalize(cameraPosition.sub(wp));
      const frH = pow(clamp(float(1.0).sub(abs(dot(wnH, vdH))), 0.0, 1.0), float(2.8));
      const sunH = clamp(dot(wnH, SKY_UNIFORMS.sunDir).mul(0.5).add(0.5), 0.25, 1.0);
      const baseH = srcMap ? texture(srcMap).rgb : vec3(0.20, 0.12, 0.07);
      hairMat.emissiveNode = baseH.mul(0.10).add(SKY_UNIFORMS.sunColor.mul(frH).mul(sunH).mul(0.12));
      return hairMat;
    }

    const isEyeSlot = (rawMat?.name || '').toLowerCase().includes('eye');
    if (isEyeSlot) {
      const isSheepEye = spec.id === 'sheep_grazing' || spec.id === 'sheep_alert';
      const eyeMat = new THREE.MeshStandardNodeMaterial({
        color: new THREE.Color(0xffffff),
        map: srcMap,
        roughness: isSheepEye ? 0.22 : 0.04, // Prevents blinding white GGX sun-hotspot on tilted head-down grazing sheep (`A11`!)
        metalness: 0.0,
        envMapIntensity: isSheepEye ? 0.08 : 0.18,
      });
      eyeMat.name = `animal-eye:${spec.id}:${slotIdx}`;
      eyeMat.positionNode = animPosNode;
      if (srcMap) {
        // Keep eye iris 100% true to its 256px natural texture (NEVER multiplied by coat tint!)
        eyeMat.colorNode = texture(srcMap).rgb;
      }
      const wnE = normalize(normalWorldGeometry);
      const vdE = normalize(cameraPosition.sub(wp));
      const hvE = normalize(SKY_UNIFORMS.sunDir.add(vdE));
      // Natural liquid-glass cornea specular sky catchlight (restrained on wool sheep so grazing head-down eyes NEVER blow out white!)
      const catchlight = pow(clamp(dot(wnE, hvE), 0.0, 1.0), float(165.0)).mul(isSheepEye ? 0.35 : 2.3);
      const skyGlint = pow(clamp(float(1.0).sub(abs(dot(wnE, vdE))), 0.0, 1.0), float(3.2)).mul(isSheepEye ? 0.05 : 0.11);
      const eyeRgb = srcMap ? texture(srcMap).rgb : vec3(0.3, 0.2, 0.1);
      const bakedGlint = smoothstep(0.92, 0.98, eyeRgb.r).mul(smoothstep(0.90, 0.97, eyeRgb.b));
      eyeMat.emissiveNode = SKY_UNIFORMS.sunColor.mul(catchlight.add(skyGlint).add(bakedGlint.mul(isSheepEye ? 0.45 : 0.90))).add(eyeRgb.mul(0.08));
      return eyeMat;
    }

    // Natural gleaming sunlit equine coat sheen (`minR=0.28`) on bay horse (`A08`), lanolin matte wool on sheep!
    const isWool = spec.id === 'sheep_grazing' || spec.id === 'sheep_alert';
    const isHorse = spec.id === 'horse_standing';
    const coatGrain = mx_noise_float(gp.mul(isBird ? 95.0 : (isWool ? 64.0 : 62.0))).mul(0.5).add(0.5);
    const fineStrand = mx_noise_float(vec3(gp.x.mul(isWool ? 96.0 : 185.0), gp.y.mul(isWool ? 96.0 : 52.0), gp.z.mul(isWool ? 96.0 : 185.0))).mul(0.5).add(0.5);
    const baseRough = srcRough ? texture(srcRough).g : float(isBird ? 0.80 : (isHorse ? 0.36 : 0.82));
    const isWetEye = srcRough ? float(1.0).sub(smoothstep(0.05, 0.12, baseRough)) : float(0.0);
    const minR = isHorse ? 0.28 : (isWool ? 0.86 : 0.60);
    const coatR = clamp(baseRough.add(coatGrain.sub(0.5).mul(0.18)).add(fineStrand.sub(0.5).mul(0.12)), float(minR), float(0.97));
    mat.roughnessNode = mix(coatR, float(0.035), isWetEye);
    // Crisp tactile fur/wool/feather micro-albedo grain + lanolin/dust warmth near lower legs & hooves
    if (srcMap) {
      const baseTex = texture(srcMap).rgb;
      const microMod = float(0.90).add(coatGrain.mul(0.11)).add(fineStrand.mul(0.09));
      const legDust = isResting ? float(0.0) : float(1.0).sub(smoothstep(0.02, isBird ? 0.08 : 0.22, gp.y));
      const dustyCol = mix(baseTex.mul(microMod), vec3(0.66, 0.58, 0.46), legDust.mul(isWool ? 0.26 : 0.10));
      mat.colorNode = dustyCol;
    }
    // Soft ground-contact AO under paws/hooves (smoothly feathered on curled cat so ZERO horizontal band slices its flank!)
    const contactAO = isResting
      ? mix(float(0.84), float(1.0), smoothstep(0.0, 0.05, gp.y))
      : mix(float(0.36), float(1.0), smoothstep(0.0, 0.12, gp.y));
    mat.aoNode = clamp(contactAO.mul(float(0.86).add(coatGrain.mul(0.14))), 0.30, 1.0);
    mat.positionNode = animPosNode;

    // Soft Mediterranean backlit fur/wool/feather rim + subtle warm stone-bounce shadow lift (zero crushed black coats!)
    const wn = normalize(normalWorldGeometry);
    const viewDir = normalize(cameraPosition.sub(wp));
    const fresnel = pow(clamp(float(1.0).sub(abs(dot(wn, viewDir))), 0.0, 1.0), float(isWool ? 2.4 : 3.4));
    const sunUp = clamp(dot(wn, SKY_UNIFORMS.sunDir).mul(0.5).add(0.5), 0.20, 1.0);
    const halfVecA = normalize(SKY_UNIFORMS.sunDir.add(viewDir));
    const eyeCatchA = pow(clamp(dot(wn, halfVecA), 0.0, 1.0), float(110.0)).mul(0.95).mul(isWetEye);
    const rimGain = isWool ? 0.26 : 0.15;
    const furRim = vec3(0.13, 0.11, 0.085).mul(SKY_UNIFORMS.sunColor).mul(fresnel).mul(sunUp).mul(groundPin).mul(rimGain);
    const rawCol = rawMat?.color ? rawMat.color : new THREE.Color(0.25, 0.20, 0.16);
    const shadowBounce = srcMap
      ? texture(srcMap).rgb.mul(vec3(0.085, 0.076, 0.064))
      : vec3(rawCol.r * 0.08, rawCol.g * 0.07, rawCol.b * 0.06);
    mat.emissiveNode = furRim.add(shadowBounce).add(SKY_UNIFORMS.sunColor.mul(eyeCatchA));
    return mat;
  };

  // Soft radial ground-contact AO shadow disc pool shared across ALL 14 animal species ->
  // locks EVERY hoof, paw, belly & claw solidly onto sunlit cobbles/sand/grass (`A01`–`A12` grounding fix!)
  // CRITICAL FIX (`A04` cat horizontal line!): update each shadow disc's exact `y + 0.006` INSIDE the async
  // GLB `.load()` callback using the EXACT SAME `liveWalkY` as the animal mesh so NO shadow disc ever floats
  // 8cm above the cobbles slicing across the 22cm curled cat's waist!
  const _animalShadowSpots = [];
  let _animalShadowIM = null;
  const _animalShadowDummy = new THREE.Object3D();
  const _addAnimalContactShadow = (x, y, z, rx, rz, yaw) => {
    const idx = _animalShadowSpots.length;
    _animalShadowSpots.push({ x, y, z, rx, rz, yaw });
    return idx;
  };
  const _syncAnimalShadowY = (idx, y) => {
    const s = _animalShadowSpots[idx];
    if (!s) return;
    s.y = y;
    if (_animalShadowIM) {
      _animalShadowDummy.position.set(s.x, s.y, s.z);
      _animalShadowDummy.rotation.set(0, s.yaw, 0);
      _animalShadowDummy.scale.set(s.rx, 1.0, s.rz);
      _animalShadowDummy.updateMatrix();
      _animalShadowIM.setMatrixAt(idx, _animalShadowDummy.matrix);
      _animalShadowIM.instanceMatrix.needsUpdate = true;
    }
  };

  const spawnAnimalSpecies = (spec, instances) => {
    if (!instances || instances.length === 0) return;
    const shadowIndices = [];
    const liveWalkY0 = rootGroup?.userData?._animalWalkableY;
    for (let i = 0; i < instances.length; i++) {
      const it = instances[i];
      const y0 = animalBase(it,liveWalkY0);
      const scA = it.sc || 1.0;
      const sRx = (spec.shadowRx || (spec.isBird ? 0.16 : 0.44)) * scA;
      const sRz = (spec.shadowRz || (spec.isBird ? 0.22 : 0.80)) * scA;
      const index=_addAnimalContactShadow(it.x,y0+.006,it.z,sRx,sRz,it.yaw||0);
      shadowIndices.push(index);
      it.syncContact=y=>_syncAnimalShadowY(index,y+.005);
    }
    const url = `/external_assets/pbr/models/animals/${spec.id}.glb`;
    const p = new Promise((resolve) => {
      _propGltfLoader.load(
        url,
        (gltf) => {
          gltf.scene.updateMatrixWorld(true);
          const srcMeshes = [];
          gltf.scene.traverse((o) => {
            if (o.isMesh && o.geometry) srcMeshes.push(o);
          });
          if (!srcMeshes.length) { resolve(null); return; }

          // Compute unified min.y across all sub-meshes so multi-material GLBs stay perfectly aligned & grounded!
          let globalMinY = Infinity;
          const prepared = [];
          for (let mi = 0; mi < srcMeshes.length; mi++) {
            const sm = srcMeshes[mi];
            const geo = sm.geometry.clone();
            if (sm.matrixWorld && !sm.matrixWorld.equals(new THREE.Matrix4())) {
              geo.applyMatrix4(sm.matrixWorld);
            }
            if (!geo.attributes.normal) geo.computeVertexNormals();
            geo.computeBoundingBox();
            if (geo.boundingBox && geo.boundingBox.min.y < globalMinY) {
              globalMinY = geo.boundingBox.min.y;
            }
            if (!geo.attributes.uv && geo.attributes.position) {
              const pa = geo.attributes.position;
              const uva = new Float32Array(pa.count * 2);
              for (let i = 0; i < pa.count; i++) {
                uva[i * 2] = (pa.getX(i) + pa.getZ(i)) * 0.5;
                uva[i * 2 + 1] = pa.getY(i) * 0.5;
              }
              geo.setAttribute('uv', new THREE.BufferAttribute(uva, 2));
            }
            const rawMat = Array.isArray(sm.material) ? sm.material[0] : sm.material;
            prepared.push({ geo, rawMat });
          }

          const d = new THREE.Object3D();
          const col = new THREE.Color();
          const liveWalkY = rootGroup?.userData?._animalWalkableY;
          let firstCell = null;

          for (let mi = 0; mi < prepared.length; mi++) {
            const { geo, rawMat } = prepared[mi];
            if (Number.isFinite(globalMinY) && Math.abs(globalMinY) > 0.0005) {
              geo.translate(0, -globalMinY, 0);
            }
            geo.computeBoundingBox();
            geo.computeBoundingSphere();

            const mat = buildAnimalPbrMaterial(rawMat, spec, mi);
            const im = new THREE.InstancedMesh(geo, mat, instances.length);
            im.name = mi === 0 ? `animals:${spec.id}` : `animals:${spec.id}:part${mi}`;
            im.castShadow = Boolean(spec.castShadow);
            im.userData.castShadow = Boolean(spec.castShadow);
            // The close cascade resolves the curled cat now. It must also
            // receive the moving shadow from the market awning.
            im.receiveShadow = true;
            im.userData.receiveShadow = true;
            im.frustumCulled = true;

            for (let i = 0; i < instances.length; i++) {
              const it = instances[i];
              const y = animalBase(it,liveWalkY);
              d.position.set(it.x, y, it.z);
              d.rotation.set(it.rx || 0, it.yaw || 0, it.rz || 0);
              d.scale.setScalar(it.sc || 1.0);
              d.updateMatrix();
              im.setMatrixAt(i, d.matrix);
              if (mi === 0 && shadowIndices[i] !== undefined) {
                // Keep contact shadow disc locked strictly 5mm above exact final animal ground `y` (`A04` horizontal plane fix!)
                _syncAnimalShadowY(shadowIndices[i], y + 0.005);
              }
              // Keep natural photorealistic PBR albedo crisp (gentle variation only on slot 0 coat!)
              col.setHex(mi === 0 ? (it.tint || 0xffffff) : 0xffffff);
              im.setColorAt(i, col);
            }
            im.instanceMatrix.needsUpdate = true;
            if (im.instanceColor) im.instanceColor.needsUpdate = true;
            const cells = partitionPropInstancedMesh(g, im, {
              gridN: 3,
              minTotalTris: 18000,
              streetDetailMaxDist: 145,
              instancesRef: instances,
              batchCollector: animalBatches,
            });
            if (!firstCell) firstCell = cells[0] || im;
          }
          console.log(`[animals-pbr] instanced ${spec.id}.glb: ${instances.length} instances (${prepared.length} mat part${prepared.length > 1 ? 's' : ''})`);
          resolve(firstCell);
        },
        undefined,
        () => resolve(null),
      );
    });
    _propModelPromises.push(p);
  };

  // --- 1. Laden Attic Pack Donkeys ---
  spawnAnimalSpecies(
    { id: 'donkey_laden', isBird: false, castShadow: true },
    [
      { x: 228.8, z: 46.2, yaw: -2.05, sc: 0.96, tint: 0xffffff }, // Clear of Tripods wooden market table (`A05` background!)
      { x: -287.6, z: -384.6, yaw: -0.78, sc: 1.02, tint: 0xffffff, yOff: 0.03 }, // 11 cleanly atop flush limestone path beside cart!
      { x: -301.8, z: -387.8, yaw:  0.92, sc: 1.00, tint: 0xf6efe6 },
      { x: -336.8, z: -432.5, yaw: -2.15, sc: 1.00, tint: 0xffffff },
      { x: -346.5, z: -446.8, yaw:  1.15, sc: 0.98, tint: 0xf4eadf },
      { x: -366.8, z: -468.8, yaw:  0.48, sc: 0.98, tint: 0xffffff },
      { x: -442.2, z: -547.2, yaw:  0.82, sc: 1.02, tint: 0xffffff },
      { x: -421.5, z: -528.0, yaw: -2.28, sc: 0.98, tint: 0xf2e8dc },
      { x: -524.2, z: -124.2, yaw: -0.72, sc: 0.96, tint: 0xffffff },
      { x:  144.5, z: -231.2, yaw: -2.20, sc: 0.96, tint: 0xf8f1e8 },
      { x:  201.5, z: -289.0, yaw:  0.85, sc: 0.96, tint: 0xffffff },
      { x: -697.8, z: -790.2, yaw:  0.76, sc: 1.00, tint: 0xffffff }, // Moved 6.5m clear of A09 yoked Dipylon oxen!
    ],
  );

  // --- 2. Unladen Attic Donkeys / Mules ---
  spawnAnimalSpecies(
    { id: 'donkey_standing', isBird: false, castShadow: true },
    [
      { x: -284.2, z: -379.5, yaw:  2.35, sc: 0.98, tint: 0xffffff },
      { x: -430.2, z: -534.8, yaw:  0.75, sc: 1.00, tint: 0xefe5d8 },
      { x: -342.4, z: -439.2, yaw: -1.45, sc: 0.96, tint: 0xffffff },
      { x: -533.5, z: -116.5, yaw:  1.15, sc: 0.95, tint: 0xf4ece2 },
      { x:  134.0, z: -238.5, yaw:  0.95, sc: 0.96, tint: 0xffffff },
      { x: -694.0, z: -776.5, yaw:  0.85, sc: 0.98, tint: 0xf4eee6 }, // Dead-center 100% open Dipylon flagstone plaza (`A07`, ZERO bushes, ZERO curb seam!)
    ],
  );

  // --- 3. Classical Greek Cavalry / Processional Horses ---
  spawnAnimalSpecies(
    { id: 'horse_standing', isBird: false, castShadow: true },
    [
      { x: -437.5, z: -541.5, yaw:  0.84, sc: 1.00, tint: 0xffffff },
      { x: -290.5, z: -375.5, yaw: -2.42, sc: 0.98, tint: 0xf4e4d6 },
      { x: -351.8, z: -458.5, yaw:  1.25, sc: 0.98, tint: 0xe6d8c8 },
      { x: -693.8, z: -785.2, yaw: -2.25, sc: 1.02, tint: 0xffffff },
      { x: -688.5, z: -798.5, yaw: -2.35, sc: 1.00, tint: 0xdccbb8 },
      { x: -322.0, z: -418.0, yaw:  0.85, sc: 1.00, tint: 0xece2d4 }, // Moved cleanly off G10/14 Propylaea Sacred Ramp onto flat Agora!
    ],
  );

  // --- 4. Heavy Yoked Attic Draft Oxen (shifted onto open Dipylon road dirt strictly clear of cemetery stone stele block in `A09`!) ---
  spawnAnimalSpecies(
    { id: 'ox_draft', isBird: false, castShadow: true },
    [
      { x: -705.2, z: -794.2, yaw:  0.76, sc: 0.98, tint: 0xffffff },
      { x: -703.8, z: -795.6, yaw:  0.78, sc: 0.96, tint: 0xf0e0d0 },
      { x: -677.6, z: -781.6, yaw:  0.78, sc: 0.98, tint: 0xffffff },
      { x: -509.6, z: -609.6, yaw:  0.78, sc: 0.98, tint: 0xf2e4d6 },
      { x: -214.5, z: -32.0,  yaw:  1.10, sc: 0.98, tint: 0xffffff },
    ],
  );
  // Continuous carved weathered-oak double-yoke beam (`zygon`) seated cleanly ON TOP of BOTH paired Dipylon oxen's wooden collars + braided rawhide lashings (`A09`)!
  {
    const ox1 = [-705.2, -794.2], ox2 = [-703.8, -795.6];
    const yawOx = 0.77;
    const fwdX = Math.sin(yawOx) * 0.20, fwdZ = Math.cos(yawOx) * 0.20;
    const w1x = ox1[0] + fwdX, w1z = ox1[1] + fwdZ;
    const w2x = ox2[0] + fwdX, w2z = ox2[1] + fwdZ;
    const y1 = propSurfaceY(w1x, w1z), y2 = propSurfaceY(w2x, w2z);
    const mx = 0.5 * (w1x + w2x), mz = 0.5 * (w1z + w2z);
    // Seated cleanly ON TOP of the twin sculpted collar horn-pegs (`+1.20m`, ZERO horn/neck clipping!)
    const my = Math.min(y1, y2) + 1.20;
    // Sculpted hand-carved Classical Attic arched weathered-oak double yoke (`zygon`) with carved neck cradles,
    // central bronze draft ring & dark braided leather harness lashings snugly gripping each ox's wooden collar (`A09`!)
    const yokeLen = Math.hypot(w2x - w1x, w2z - w1z) + 0.56;
    const yokeGeo = new THREE.BoxGeometry(yokeLen, 0.095, 0.115, 28, 3, 3);
    const yp = yokeGeo.attributes.position;
    for (let vi = 0; vi < yp.count; vi++) {
      const vx = yp.getX(vi), vy = yp.getY(vi), vz = yp.getZ(vi);
      // Graceful Classical double-arched profile: raised over each ox's neck cradle & tapered hand-carved end-knobs!
      const nx1 = Math.exp(-Math.pow((vx + 0.94) / 0.28, 2));
      const nx2 = Math.exp(-Math.pow((vx - 0.94) / 0.28, 2));
      const archLift = (nx1 + nx2) * 0.048;
      const endTaper = 1.0 - 0.34 * Math.pow(Math.abs(vx) / (yokeLen * 0.5), 2.5);
      // Softly chamfered timber edges so it reads as hand-adzed weathered oak, NOT a sharp box or smooth dowel!
      const bevel = (Math.abs(vy) > 0.032 && Math.abs(vz) > 0.042) ? 0.86 : 1.0;
      yp.setXYZ(vi, vx, vy * endTaper * bevel + archLift, vz * endTaper * bevel);
    }
    yokeGeo.computeVertexNormals();
    const yokeMat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.88, metalness: 0.0 });
    const ylp = positionGeometry;
    const oakGrain = mx_noise_float(vec3(ylp.x.mul(9.0), ylp.y.mul(88.0), ylp.z.mul(88.0))).mul(0.5).add(0.5);
    const oakSplit = mx_noise_float(vec3(ylp.x.mul(3.2), ylp.y.mul(36.0), ylp.z.mul(36.0))).mul(0.5).add(0.5);
    yokeMat.colorNode = mix(vec3(0.20, 0.12, 0.06), vec3(0.42, 0.28, 0.15), oakGrain.mul(0.65).add(oakSplit.mul(0.35)));
    yokeMat.roughnessNode = clamp(float(0.86).add(oakGrain.sub(0.5).mul(0.16)), 0.76, 0.97);
    yokeMat.normalNode = bumpMap(oakGrain.mul(0.65).add(oakSplit.mul(0.35)), float(0.76));
    const strapMat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.86, metalness: 0.0 });
    const ropeTwist = sin(ylp.x.mul(110.0).add(ylp.y.mul(110.0))).mul(0.5).add(0.5);
    strapMat.colorNode = mix(vec3(0.18, 0.10, 0.05), vec3(0.34, 0.21, 0.11), ropeTwist);
    const ringMat = new THREE.MeshStandardNodeMaterial({ color: 0x6b522c, roughness: 0.44, metalness: 0.82 });
    const yokeGrp = new THREE.Group();
    yokeGrp.name = 'animals:dipylon-double-ox-yoke';
    // Seated flush directly ON each ox's sculpted neck collar (`my - 0.035` eliminates floating gap!)
    yokeGrp.position.set(mx, my - 0.035, mz);
    yokeGrp.rotation.y = Math.atan2(-(w2z - w1z), w2x - w1x);
    const beamM = new THREE.Mesh(yokeGeo, yokeMat);
    beamM.castShadow = true; beamM.receiveShadow = true;
    yokeGrp.add(beamM);
    // Snug carved wooden saddle pads + curved wooden/leather U-shaped throat yoke bows wrapping cleanly under each ox's neck (`A09`!)
    const padGeo = new THREE.BoxGeometry(0.24, 0.048, 0.125);
    const strapGeo = new THREE.TorusGeometry(0.058, 0.012, 8, 16);
    const throatBowGeo = new THREE.TorusGeometry(0.215, 0.020, 8, 22, Math.PI * 1.18);
    for (const sx of [-0.94, 0.94]) {
      const pad = new THREE.Mesh(padGeo, yokeMat);
      pad.position.set(sx, -0.014, 0); pad.castShadow = true; yokeGrp.add(pad);
      // Authentic Classical Attic wooden U-bow (`zeugle`) hugging BOTH oxen's necks tightly right under yoke beam (ZERO sliver gap on right ox in `A09`!)
      const uBow = new THREE.Mesh(throatBowGeo, strapMat);
      uBow.position.set(sx, -0.174, sx < 0 ? 0.125 : 0.145);
      uBow.rotation.set(0.30, 0, Math.PI * 0.91);
      uBow.scale.set(0.82, 0.98, 1.0);
      uBow.castShadow = true; uBow.receiveShadow = true;
      yokeGrp.add(uBow);
      for (const [dxL, dAng] of [[-0.048, -0.22], [0.0, 0.0], [0.048, 0.22]]) {
        const bow = new THREE.Mesh(strapGeo, strapMat);
        bow.position.set(sx + dxL, 0.012, 0);
        bow.rotation.set(0.08, Math.PI * 0.5 + dAng, 0);
        bow.scale.set(1.02, 0.98, 1.0);
        bow.castShadow = true;
        yokeGrp.add(bow);
      }
    }
    // Central braided rawhide lashing wrapping the yoke beam cleanly for the pole hitch
    for (const dxC of [-0.028, 0.0, 0.028]) {
      const cStrap = new THREE.Mesh(strapGeo, strapMat);
      cStrap.position.set(dxC, 0.0, 0);
      cStrap.rotation.set(0, Math.PI * 0.5, 0);
      cStrap.scale.set(1.00, 0.94, 1.0);
      cStrap.castShadow = true;
      yokeGrp.add(cStrap);
    }
    g.add(yokeGrp);
  }

  // --- 5. Classical Laconian Hounds (Standing & Resting — ZERO clipping/burial!) ---
  spawnAnimalSpecies(
    { id: 'dog_standing', isBird: false, castShadow: true },
    [
      { x:  216.9, z:   57.7, yaw:  0.65, sc: 0.96, tint: 0xffffff, yOff: 0.055 }, // 01 Tripods cobble crown (paws 100% above stones!)
      { x: -291.4, z: -388.2, yaw:  0.95, sc: 1.00, tint: 0xffffff, yOff: 0.015 }, // 11 golden right third of crop_08 (100% uncropped!)
      { x: -306.5, z: -388.2, yaw: -1.15, sc: 0.98, tint: 0xf2e4d4 },
      { x: -332.8, z: -427.6, yaw: -2.05, sc: 0.98, tint: 0xffffff },
      { x: -363.40, z: -478.00, yaw:  0.85, sc: 0.96, tint: 0xebd8c4 }, // Shifted 0.42m cleanly clear of P08 dark wooden chest corner!
      { x: -443.4, z: -542.6, yaw:  0.78, sc: 1.00, tint: 0xffffff }, // Moved clear of P09 Panathenaic Way walkers!
      { x: -703.4, z: -786.8, yaw:  0.95, sc: 0.98, tint: 0xf4e8da }, // Strictly clear of Dipylon reed blades & bushes!
      { x:  148.2, z: -227.6, yaw: -2.10, sc: 0.96, tint: 0xffffff },
      { x: -516.8, z: -130.8, yaw: -0.55, sc: 0.96, tint: 0xeddcc8 },
    ],
  );
  spawnAnimalSpecies(
    { id: 'dog_resting', isBird: false, castShadow: true, shadowRx: 0.38, shadowRz: 0.54 },
    [
      { x:  215.45, z:  56.45, yaw:  1.22, sc: 1.00, tint: 0xffffff, yOff: -0.022 }, // 01 Tripods sphinx-lying resting Laconian hound (`A02`!)
      { x: -287.2,  z: -388.2, yaw: -2.15, sc: 1.00, tint: 0xffffff, yOff: -0.016 }, // 11 sunny earthen verge beside cart
      { x: -343.2,  z: -436.0, yaw:  1.45, sc: 0.98, tint: 0xebd8c4, yOff: -0.016 },
      { x: -522.4,  z: -132.2, yaw:  0.42, sc: 0.96, tint: 0xffffff, yOff: -0.016 },
      { x:  142.5,  z: -233.2, yaw: -1.65, sc: 0.96, tint: 0xf2e4d4, yOff: -0.016 },
    ],
  );

  // --- 6. Mediterranean Goats (warm dappled cream-ochre, chestnut-piebald & dark Attic mountain coats — ZERO plastic white!) ---
  spawnAnimalSpecies(
    { id: 'goat_standing', isBird: false, castShadow: true, shadowRx: 0.32, shadowRz: 0.58 },
    [
      { x: -294.2, z: -381.8, yaw:  1.15, sc: 0.96, tint: 0xcab090 },
      { x: -523.5, z: -131.5, yaw: -0.95, sc: 0.96, tint: 0xb9946e }, // 06 Melite rocky grass verge (chestnut-fawn)
      { x: -531.5, z: -121.2, yaw:  1.65, sc: 0.94, tint: 0x8f7256 }, // dark-horned Attic mountain goat
      { x: -700.5, z: -803.8, yaw:  0.55, sc: 0.98, tint: 0xd2bc9c },
      { x: -620.5, z:  -44.0, yaw:  1.25, sc: 1.00, tint: 0xa6825e },
      { x: -612.0, z:  -48.5, yaw: -2.10, sc: 0.96, tint: 0xc8ae8c },
      { x: -292.0, z: -124.0, yaw:  0.75, sc: 0.98, tint: 0x8c7058 },
      { x:  314.8, z:  249.2, yaw: -0.95, sc: 0.98, tint: 0xf4ece2, yOff: 0.016 }, // A10 open sunlit Ilissos meadow (ZERO curb/bush clipping!)
      { x:   28.5, z:  168.0, yaw:  1.45, sc: 0.96, tint: 0xd4be9e },
    ],
  );
  spawnAnimalSpecies(
    { id: 'goat_grazing', isBird: false, castShadow: true, shadowRx: 0.30, shadowRz: 0.56 },
    [
      { x: -525.0, z: -130.6, yaw:  2.25, sc: 0.95, tint: 0xd6c09e },
      { x: -702.0, z: -802.5, yaw: -0.85, sc: 0.98, tint: 0xb48e6a },
      { x: -624.0, z:  -45.2, yaw: -1.15, sc: 1.00, tint: 0x94765a },
      { x: -616.5, z:  -47.8, yaw:  0.45, sc: 0.96, tint: 0xd0b896 },
      { x: -608.8, z:  -51.0, yaw:  2.55, sc: 0.98, tint: 0xab8662 },
      { x: -286.5, z: -126.5, yaw: -1.80, sc: 0.96, tint: 0xcab292 },
      { x: -281.0, z: -121.0, yaw:  0.95, sc: 0.95, tint: 0x8b6e56 },
      { x:  316.0, z:  248.6, yaw: -1.95, sc: 0.98, tint: 0xf2e8da, yOff: 0.016 }, // A10 grazing goat strictly >= 2.0m clear of ALL sheep (ZERO head-in-sheep clip!)
      { x:  316.5, z:  240.0, yaw: -2.05, sc: 0.96, tint: 0x7e644c },
      { x:   24.2, z:  171.5, yaw: -0.65, sc: 0.95, tint: 0xbe9a74 },
      { x:   31.5, z:  165.2, yaw:  2.15, sc: 0.94, tint: 0xd8c4a6 },
    ],
  );

  // --- 7. Woolly Attic Grazing Sheep Herds (unbleached lanolin cream, warm ochre-fleece & dappled dun — clear of Rotunda steps!) ---
  spawnAnimalSpecies(
    { id: 'sheep_grazing', isBird: false, castShadow: true, shadowRx: 0.34, shadowRz: 0.60 },
    [
      { x: -698.2, z: -805.6, yaw:  0.65, sc: 0.98, tint: 0xdfd0b6 },
      { x: -695.8, z: -806.4, yaw: -1.25, sc: 0.96, tint: 0xd0bc9e },
      { x: -628.0, z:  -48.0, yaw:  0.85, sc: 1.00, tint: 0xdac9ae },
      { x: -622.5, z:  -52.5, yaw: -1.95, sc: 0.96, tint: 0xc4ae8e },
      { x: -614.0, z:  -54.0, yaw:  1.35, sc: 0.98, tint: 0xe2d4bc },
      { x: -296.5, z: -129.0, yaw: -0.75, sc: 0.96, tint: 0xd5c2a4 },
      { x: -290.0, z: -132.5, yaw:  2.35, sc: 0.95, tint: 0xc2ab8c },
      { x:  312.5, z:  248.7, yaw: -1.75, sc: 0.98, tint: 0xf4eee4, yOff: 0.018 }, // A11 foreground grazing sheep
      { x:  319.7, z:  245.1, yaw:  0.95, sc: 0.96, tint: 0xe6dac8, yOff: 0.018 },
      { x:  322.7, z:  242.9, yaw:  2.65, sc: 0.95, tint: 0xddd0bc, yOff: 0.018 },
      { x:   21.5, z:  167.0, yaw:  1.15, sc: 0.95, tint: 0xdccbb0 },
    ],
  );
  // 2nd distinct head-up alert sheep pose (`A11` -> right beside foreground grazing sheep, ZERO cloned grazing flock!)
  spawnAnimalSpecies(
    { id: 'sheep_alert', isBird: false, castShadow: true, shadowRx: 0.28, shadowRz: 0.48 },
    [
      { x:  313.7, z:  250.3, yaw: -2.35, sc: 0.98, tint: 0xefe5d6, yOff: 0.018 }, // Proud head-up alert sheep right beside grazing sheep in `A11`!
      { x:  308.4, z:  246.2, yaw: -2.45, sc: 0.95, tint: 0xebe2d4, yOff: 0.018 }, // Cleared from bottom-right crop edge of A11!
      { x:  317.8, z:  246.4, yaw:  1.45, sc: 0.96, tint: 0xdfd4c2, yOff: 0.018 },
    ],
  );

  // --- 7b. Dense Real Poly Haven 3D Grass Tufts under A10/A11 Ilissos flock (ZERO flat pea-green polygon blobs!) ---
  {
    const pd = new THREE.Object3D();
    // 76 lush real Poly Haven CC0 3D photogram grass tufts (`grass_medium_02.glb`) clustered densely on Ilissos grassy meadow (`x=308..317, z=240..252`)!
    const grassSpots = [
      [309.4, 245.4, 1.05], [309.9, 245.1, 1.00], [310.3, 244.6, 0.94], [310.7, 245.3, 0.98],
      [311.1, 244.1, 0.96], [311.6, 243.9, 1.06], [312.0, 243.5, 0.92], [312.3, 244.5, 0.94],
      [312.0, 248.5, 1.12], [312.5, 248.7, 1.08], [313.0, 249.1, 1.02], [312.7, 248.1, 0.98],
      [310.5, 249.3, 1.04], [311.0, 249.6, 0.98], [311.4, 250.0, 0.92], [311.1, 248.8, 0.96],
      [313.5, 247.6, 1.06], [314.0, 247.8, 1.00], [314.4, 248.2, 0.92], [313.8, 247.0, 0.96],
      [313.2, 249.3, 0.94], [313.9, 249.1, 0.92], [314.5, 248.7, 0.86], [310.0, 246.1, 0.96],
      [310.9, 246.5, 1.02], [311.7, 247.0, 0.98], [312.5, 246.5, 0.96], [313.3, 246.0, 0.98],
      [309.7, 244.3, 0.92], [311.9, 249.5, 0.96], [313.3, 248.6, 1.00], [314.7, 247.4, 0.92],
      [309.0, 244.5, 0.96], [309.5, 246.9, 1.00], [310.4, 247.8, 0.98], [311.6, 247.9, 1.04],
      [312.9, 247.3, 0.96], [314.1, 246.5, 0.94], [314.9, 245.7, 0.92], [313.7, 245.0, 0.96],
      [312.8, 243.7, 0.98], [311.3, 243.1, 0.94], [310.2, 243.5, 0.96], [309.3, 246.1, 0.94],
      [311.5, 245.7, 1.02], [312.3, 245.5, 0.98], [310.6, 244.0, 0.96], [314.3, 248.9, 0.94],
      [313.2, 249.9, 0.96], [312.1, 250.3, 0.92], [310.0, 248.9, 0.96], [309.2, 247.7, 0.92],
      [315.1, 248.1, 0.90], [313.9, 249.5, 0.94], [310.8, 245.6, 1.02], [311.9, 244.8, 0.98],
      [312.4, 248.4, 1.08], [312.8, 248.8, 1.04], [311.7, 248.9, 1.00], [313.1, 248.3, 1.02],
      [311.3, 244.4, 1.02], [309.7, 244.8, 1.00], [310.4, 245.2, 0.98], [311.8, 244.3, 1.04],
      [310.5, 248.3, 0.98], [312.1, 247.6, 1.00], [313.4, 248.1, 0.98], [314.2, 247.4, 0.96],
      [310.1, 247.3, 0.96], [311.0, 247.5, 0.98], [312.3, 247.1, 1.00], [313.0, 246.6, 0.96],
      [311.2, 249.2, 1.02], [312.3, 249.4, 1.04], [312.7, 249.6, 1.00], [313.6, 249.0, 0.98],
    ];
    const grnd = mulberry32(4066410);
    _propModelPromises.push(new Promise((resolve) => {
      _propGltfLoader.load(
        '/external_assets/pbr/models/props/grass_medium_02.glb',
        (gltf) => {
          const meshes = [];
          gltf.scene.updateMatrixWorld(true);
          gltf.scene.traverse((o) => { if (o.isMesh && o.geometry) meshes.push(o); });
          for (let mi = 0; mi < meshes.length; mi++) {
            const m = meshes[mi];
            const gg = m.geometry.clone();
            gg.applyMatrix4(m.matrixWorld);
            const rawM = Array.isArray(m.material) ? m.material[0] : m.material;
            if (rawM?.map) rawM.map.anisotropy = 4;
            // Warm sunlit Mediterranean Attica pasture grass (wide soft sunlit blades -> ZERO T10 pepper-confetti aliasing!)
            const gMat = new THREE.MeshLambertNodeMaterial({
              map: rawM?.map || null,
              alphaTest: 0.20,
              reflectivity: 0.0,
              side: THREE.DoubleSide,
            });
            gMat.name = `animals-grazing-pasture-grass-${mi}`;
            const gTex = rawM?.map ? texture(rawM.map) : vec4(vec3(0.28, 0.28, 0.16), float(1.0));
            const gLuma = gTex.r.mul(0.30).add(gTex.g.mul(0.59)).add(gTex.b.mul(0.11));
            const warmPasture = vec3(gLuma.mul(1.22), gLuma.mul(1.24), gLuma.mul(0.76));
            const gCol = mix(gTex.rgb, warmPasture, float(0.55)).mul(vec3(1.02, 1.00, 0.78));
            // P0-5 FIX (T14): Soft, low, overlapping warm golden-ochre & dusty-olive Attica summer meadow drifts (ZERO vertical bristle confetti in T10!)
            const gAlbed = clamp(mix(gCol, vec3(0.32, 0.29, 0.16), float(0.62)), vec3(0.16, 0.15, 0.08), vec3(0.42, 0.38, 0.24));
            const gDist = length(cameraPosition.sub(positionWorld));
            const gAlpha = min(float(1.0), gTex.a.mul(mix(float(1.0), float(1.42), smoothstep(float(6.0), float(28.0), gDist))));
            gMat.colorNode = vec4(gAlbed, gAlpha);
            const grassN = normalize(mix(vec3(0.0, 1.0, 0.0), normalize(normalWorldGeometry), float(0.15)));
            gMat.normalNode = normalize(transformNormalByViewMatrix(grassN, cameraViewMatrix));
            const gH = clamp(positionGeometry.y.mul(2.8), 0.0, 1.0);
            gMat.emissiveNode = gAlbed.mul(mix(float(0.36), float(0.48), gH)).mul(SKY_UNIFORMS.dayFactor);
            // Expand into dense soft overlapping pasture carpet drifts on BOTH right sheep paddock AND left Rotunda lawn (`P2-2`)!
            const denseGrassSpots = [];
            for (let gi = 0; gi < grassSpots.length; gi++) {
              const [gx, gz, gsc] = grassSpots[gi];
              denseGrassSpots.push([gx, gz, gsc]);
              denseGrassSpots.push([gx + (grnd() - 0.5) * 0.9, gz + (grnd() - 0.5) * 0.9, gsc * (0.85 + grnd() * 0.35)]);
            }
            // P1-3 FIX (T21): Compute exact visible camera-left flank of T10 ([305,226] -> [345,268]) in (Forward, Left) camera coordinates!
            // F = (+0.690, +0.724), LEFT = (+0.724, -0.690): dist = 7..34m ahead, side = 5.2..19.5m left -> seamless lush golden-olive left lawn!
            for (let li = 0; li < 240; li++) {
              const distF = 7.0 + grnd() * 27.0;
              const sideL = 5.2 + grnd() * 14.5;
              const lx = 305.0 + distF * 0.690 + sideL * 0.724;
              const lz = 226.0 + distF * 0.724 - sideL * 0.690;
              const tR = Math.max(0, Math.min(1, ((lx - 292) * 48 + (lz - 208) * 57) / (48 * 48 + 57 * 57)));
              const dRoad = Math.hypot(lx - (292 + 48 * tR), lz - (208 + 57 * tR));
              if (dRoad < 4.9) continue;
              denseGrassSpots.push([lx, lz, 1.10 + grnd() * 0.48]);
            }
            const gim = new THREE.InstancedMesh(gg, gMat, denseGrassSpots.length);
            gim.name = `animals:grazing-polyhaven-grass:${mi}`;
            gim.castShadow = false;
            gim.receiveShadow = true;
            // Keep a clean 0.34m hoof-clearance exclusion around the foreground Ilissos sheep so grass never slices ankles (`A11`)!
            const sheepPts = [[312.5, 248.7], [310.9, 249.5], [313.9, 247.7]];
            for (let gi = 0; gi < denseGrassSpots.length; gi++) {
              let [gx, gz, gsc] = denseGrassSpots[gi];
              for (const [sx, sz] of sheepPts) {
                const d = Math.hypot(gx - sx, gz - sz);
                if (d < 0.34) {
                  const ang = Math.atan2(gz - sz, gx - sx);
                  gx = sx + Math.cos(ang) * 0.42;
                  gz = sz + Math.sin(ang) * 0.42;
                }
              }
              pd.position.set(gx, propSurfaceY(gx, gz, 0.01), gz);
              pd.rotation.set(0, grnd() * Math.PI * 2, 0);
              pd.scale.set(gsc * 1.62, gsc * 0.56, gsc * 1.62);
              pd.updateMatrix();
              gim.setMatrixAt(gi, pd.matrix);
            }
            gim.instanceMatrix.needsUpdate = true;
            gim.computeBoundingSphere();
            g.add(gim);
          }
          resolve(true);
        },
        undefined,
        () => resolve(false),
      );
    }));
  }

  // --- 8. Sculpted Mediterranean Chickens (3 Truly Distinct Hen Breeds: Speckled Buff-Cream, Warm Russet, Barred Slate-Grey + Rooster!) ---
  const chickenSpots = [
    { x:  215.8, z:   59.0, yaw:  0.85, peck: true,  tint: 0xfff0d0, sc: 0.98, yOff: 0.088 },
    { x:  215.9, z:   57.9, yaw: -1.65, peck: false, tint: 0xffffff, sc: 0.98, yOff: 0.095 },
    { x:  216.6, z:   58.4, yaw:  1.95, peck: true,  tint: 0xc87446, sc: 0.96, yOff: 0.088 },
    { x:  216.4, z:   57.7, yaw: -0.55, peck: true,  tint: 0x6e7682, sc: 0.94, yOff: 0.088 },
    { x: -286.3, z: -390.5, yaw:  1.15, peck: true,  tint: 0xe6b688, sc: 0.98, yOff: 0.015 }, // 11 open sunny verge spaced >=1.5m perpendicular to camera!
    { x: -287.8, z: -389.8, yaw: -1.35, peck: false, tint: 0xf6eee2, sc: 0.96, yOff: 0.015 },
    { x: -289.2, z: -389.1, yaw:  2.25, peck: true,  tint: 0xc89268, sc: 0.94, yOff: 0.015 },
    { x: -304.2, z: -389.6, yaw:  0.65, peck: true,  tint: 0xdca478, sc: 0.96 },
    { x: -305.0, z: -390.2, yaw: -2.15, peck: false, tint: 0xf2e6d6, sc: 0.95 },
    { x: -331.4, z: -426.2, yaw:  0.95, peck: true,  tint: 0xd8a274, sc: 0.96, yOff: 0.015 },
    { x: -332.0, z: -426.8, yaw: -1.85, peck: false, tint: 0xf4eadc, sc: 0.94, yOff: 0.015 },
    { x: -363.6, z: -475.8, yaw:  1.15, peck: true,  tint: 0xe0aa7c, sc: 0.96 },
    { x: -364.2, z: -476.4, yaw: -1.45, peck: false, tint: 0xf6eee0, sc: 0.94 },
    { x: -363.1, z: -476.8, yaw:  2.45, peck: true,  tint: 0xc08c66, sc: 0.92 },
    { x: -522.2, z: -129.6, yaw:  0.45, peck: true,  tint: 0xdca87c, sc: 0.94 },
    { x: -523.0, z: -129.0, yaw: -2.10, peck: false, tint: 0xf4eadc, sc: 0.94 },
    { x:  146.4, z: -229.2, yaw:  1.35, peck: true,  tint: 0xc48e66, sc: 0.94 },
    { x:  147.2, z: -228.6, yaw: -1.15, peck: false, tint: 0xf2e8da, sc: 0.94 },
  ];
  spawnAnimalSpecies({ id: 'chicken_stand', isBird: true, castShadow: true, shadowRx: 0.14, shadowRz: 0.20 }, chickenSpots.filter((c) => !c.peck));
  spawnAnimalSpecies({ id: 'chicken_peck',  isBird: true, castShadow: true, shadowRx: 0.14, shadowRz: 0.22 }, chickenSpots.filter((c) => c.peck));

  // --- 9. Mediterranean Rock Doves / City Pigeons ---
  const pigeonSpots = [
    { x:  218.12, z:  56.96, yaw:  0.75, peck: true,  tint: 0xffffff, sc: 1.05, yOff: 0.088 }, // Natural clean spacing (`A05`!)
    { x:  218.78, z:  56.12, yaw: -1.55, peck: false, tint: 0xf4f2ee, sc: 1.00, yOff: 0.074 },
    { x:  218.28, z:  56.18, yaw:  0.45, peck: true,  tint: 0xeef0f2, sc: 1.02, yOff: 0.088 }, // Rotated into crisp 3/4 profile (kills headless-lump rear angle in `A05`!)
    { x: -292.2, z: -389.2, yaw:  0.95, peck: true,  tint: 0xffffff, sc: 1.08, yOff: 0.015 }, // 11 cleanly inside crop_08 right third!
    { x: -292.7, z: -389.8, yaw: -1.25, peck: false, tint: 0xf2eee8, sc: 1.04, yOff: 0.015 },
    { x: -291.6, z: -389.6, yaw:  2.45, peck: true,  tint: 0xe6e8ec, sc: 1.02, yOff: 0.015 },
    { x: -334.5, z: -428.5, yaw: -0.65, peck: true,  tint: 0xffffff, sc: 1.06 },
    { x: -335.2, z: -429.0, yaw:  1.85, peck: false, tint: 0xeeeae4, sc: 1.04 },
    { x: -365.4, z: -483.8, yaw:  0.55, peck: true,  tint: 0xffffff, sc: 1.05 },
    { x: -366.1, z: -484.4, yaw: -2.05, peck: false, tint: 0xf2eee8, sc: 1.02 },
    { x: -447.6, z: -551.2, yaw:  0.95, peck: true,  tint: 0xffffff, sc: 1.06 },
    { x: -446.8, z: -550.4, yaw: -1.65, peck: false, tint: 0xece8e2, sc: 1.02 },
    { x:  -54.5, z:  -16.5, yaw:  1.15, peck: true,  tint: 0xffffff, sc: 1.08 },
    { x:  -53.8, z:  -15.8, yaw: -1.45, peck: false, tint: 0xf6f4f0, sc: 1.05 },
    { x:  -89.5, z:  -35.2, yaw:  2.05, peck: false, tint: 0xffffff, sc: 1.05 },
    { x:  -90.2, z:  -34.6, yaw: -0.85, peck: true,  tint: 0xeeece8, sc: 1.02 },
    { x: -703.0, z: -793.2, yaw:  1.45, peck: true,  tint: 0xffffff, sc: 1.04 },
    { x:  149.6, z: -226.8, yaw: -1.95, peck: false, tint: 0xf0ece6, sc: 1.04 },
  ];
  spawnAnimalSpecies({ id: 'pigeon_perched', isBird: true, castShadow: true, shadowRx: 0.12, shadowRz: 0.17 }, pigeonSpots.filter((c) => !c.peck));
  spawnAnimalSpecies({ id: 'pigeon_pecking', isBird: true, castShadow: true, shadowRx: 0.14, shadowRz: 0.20 }, pigeonSpots.filter((c) => c.peck));

  // --- 10. Sunbathing Mediterranean Street Cats ---
  spawnAnimalSpecies(
    { id: 'cat_resting', isBird: false, castShadow: true, shadowRx: 0.28, shadowRz: 0.30 },
    [
      { x:  220.55, z:   59.45, yaw: -2.10, sc: 1.08, tint: 0xffffff, compact: true, yOff: -0.004 }, // Beside the cart on the Street of the Tripods.
      { x: -291.8, z: -390.6, yaw:  1.15, sc: 1.06, tint: 0xffffff, yOff: 0.02 }, // 11 golden lower-right foreground cleanly inside crop_08!
      { x: -331.8, z: -426.0, yaw: -2.25, sc: 1.04, tint: 0xf6eee4, yOff: 0.025 }, // 08 open cobbles east of path curb (ZERO curb clip!)
      { x: -517.4, z: -129.6, yaw:  1.15, sc: 1.05, tint: 0xffffff, yOff: 0.02 },
      { x:  149.8, z: -225.8, yaw: -0.95, sc: 1.05, tint: 0xf8f0e6, yOff: 0.02 },
    ],
  );

  // --- 10b. Soft Radial Ground-Contact AO Shadow Discs Beneath ALL 14 Animal Species (`A01`–`A12`!) ---
  if (_animalShadowSpots.length > 0) {
    const shGeo = new THREE.PlaneGeometry(2.0, 2.0);
    shGeo.rotateX(-Math.PI * 0.5);
    const shMat = new THREE.MeshBasicNodeMaterial({
      color: 0x16110b,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const uvSh = uv().sub(vec2(0.5, 0.5)).mul(2.0);
    const r2 = dot(uvSh, uvSh);
    // Grounded weighty contact AO shadow strictly beneath paws/belly/cat (`0.52` core -> anchors `A04` cat & `A02` hound solidly!)
    shMat.opacityNode = clamp(float(1.0).sub(smoothstep(0.02, 0.72, r2)), 0.0, 1.0).pow(float(1.65)).mul(0.52);
    const shIM = new THREE.InstancedMesh(shGeo, shMat, _animalShadowSpots.length);
    _animalShadowIM = shIM;
    shIM.name = 'animals:contact-ao-shadows';
    shIM.castShadow = false;
    shIM.userData.castShadow = false;
    shIM.receiveShadow = false;
    shIM.renderOrder = 1;
    const sd = new THREE.Object3D();
    for (let i = 0; i < _animalShadowSpots.length; i++) {
      const s = _animalShadowSpots[i];
      sd.position.set(s.x, s.y, s.z);
      sd.rotation.set(0, s.yaw, 0);
      sd.scale.set(s.rx, 1.0, s.rz);
      sd.updateMatrix();
      shIM.setMatrixAt(i, sd.matrix);
    }
    shIM.instanceMatrix.needsUpdate = true;
    g.add(shIM);
  }

  // 2. `01` Street of the Tripods Non-Uniform Wall-Base & Cobble-Edge Clutter (clear of 02 Nikias doorway!)
  //    - 2 CC0 photogrammetry stools tucked near right house walls (0 extra draw calls!)
  if (propPools) {
    propPools.woodenStool1.push({ x: 225.4, y: propSurfaceY(225.4, 56.4, 0.0), z: 56.4, ry: 0.45, sc: 0.96 });
    propPools.chairs.push({ x: 225.1, y: propSurfaceY(225.1, 51.8, 0.0), z: 51.8, ry: -1.10, sc: 0.95 });
  }
  //    - Cracked/broken terracotta amphora lying at right wall base + 14 non-uniform curved potsherds
  {
    const clayMat = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.90, metalness: 0.0 });
    const sherdGeos = [];
    // Fit a rigid piece of fired clay to the slope, then settle it until its
    // lowest point touches the actual shoulder, road or junction triangle.
    function seatClay(g, x, z, tint) {
      const p = g.attributes.position;
      const pigment = new Float32Array(p.count * 3);
      const body = new THREE.Color(tint ?? 0xb06644), core = new THREE.Color(0xc68a62);
      for (let i = 0; i < p.count; i++) {
        // The pale, porous fracture contrasts with the fired outer face.
        const edge = tint !== undefined && Math.abs(g.attributes.normal.getY(i)) < .5;
        (edge ? core : body).toArray(pigment, i*3);
      }
      g.setAttribute('color', new THREE.BufferAttribute(pigment, 3));
      const dx = ground(x+.08,z) - ground(x-.08,z);
      const dz = ground(x,z+.08) - ground(x,z-.08);
      g.rotateZ(Math.atan2(dx,.16)).rotateX(-Math.atan2(dz,.16));
      let y = -Infinity;
      for (let i = 0; i < p.count; i++) {
        y = Math.max(y, ground(x+p.getX(i), z+p.getZ(i)) - p.getY(i));
      }
      sherdGeos.push(nonIdx(g.translate(x, y-.002, z)));
    }
    // Broken half-amphora resting on its side by right house wall corner (224.8, 55.3)
    const bPts = [
      new THREE.Vector2(0.02, 0.0), new THREE.Vector2(0.07, 0.09),
      new THREE.Vector2(0.17, 0.28), new THREE.Vector2(0.16, 0.40),
      new THREE.Vector2(0.11, 0.46),
    ];
    const brokenAmp = new THREE.LatheGeometry(bPts, 9, 0, Math.PI * 1.45);
    brokenAmp.rotateZ(Math.PI * 0.48);
    brokenAmp.rotateY(0.65);
    seatClay(brokenAmp, 224.8, 55.3);
    // Sherds at the wall, beside the dedication and along the left verge.
    const sherdClusters = [
      [224.8, 55.3, 7, 0.85],
      [218.2, 55.8, 4, 0.46],
      [215.8, 58.1, 3, 0.65],
    ];
    for (const [cx, cz, cnt, spread] of sherdClusters) {
      for (let i = 0; i < cnt; i++) {
        const sx = cx + (rnd() - 0.5) * spread * 2;
        const sz = cz + (rnd() - 0.5) * spread * 2;
        // A fractured wall has thickness and curvature. Keep the generator's
        // six draws per piece so the surrounding scene retains its seed.
        const w = .036 + rnd()*.090, d = .031 + rnd()*.075;
        const sGeo = new THREE.BoxGeometry(w, .006, d, 5, 1, 1);
        const arc = w*(.045 + rnd()*.07), apex = (rnd()-.5)*1.5, skew = (rnd()-.5)*.71;
        const p = sGeo.attributes.position;
        for (let k = 0; k < p.count; k++) {
          const u = p.getX(k)*2/w, v = p.getZ(k)*2/d;
          const slope = Math.abs(u-apex) / (u < apex ? 1+apex : 1-apex);
          const fracture = 1 - slope*(v > 0 ? .83 : .51) + .122*Math.sin(8*u+v+sx*7);
          p.setXYZ(k, p.getX(k), p.getY(k) + arc*(1-u*u),
            p.getZ(k)*fracture + skew*u*d);
        }
        const tint = [0x975535, 0xb66c46, 0x84432b, 0xb7734f][i%4];
        seatClay(sGeo.rotateY(rnd() * Math.PI * 2), sx, sz, tint);
      }
    }
    const cleanSherds = sherdGeos.map((sg) => {
      if (sg.attributes.uv) sg.deleteAttribute('uv');
      sg.computeVertexNormals();
      return sg;
    });
    const sherdMesh = new THREE.Mesh(mergeGeometries(cleanSherds, false), clayMat);
    sherdMesh.name = 'tripods:broken-amphora-and-sherds';
    sherdMesh.castShadow = false;
    sherdMesh.userData.castShadow = false;
    sherdMesh.receiveShadow = true;
    g.add(sherdMesh);
  }
  //    - Clustered curved golden-umber straw wisps strictly around handbarrow wheel, broken amphora & chicken verge
  {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.07, 0.004, 0),
      new THREE.Vector3(-0.02, 0.014, 0.016),
      new THREE.Vector3(0.03, 0.012, -0.012),
      new THREE.Vector3(0.08, 0.004, 0.006),
    ]);
    const strawGeo = new THREE.TubeGeometry(curve, 4, 0.005, 4, false);
    const strawMat = new THREE.MeshStandardNodeMaterial({ color: 0x9c824c, roughness: 0.95, metalness: 0.0 });
    const strawClusters = [
      [222.4, 58.6, 12, 0.65], // Under & beside handbarrow wheel
      [224.8, 55.6, 10, 0.60], // Beside right wall base & broken amphora
      [215.7, 58.2, 12, 0.85], // Around pecking chickens on left verge
    ];
    const strawPts = [];
    for (const [cx, cz, cnt, spread] of strawClusters) {
      for (let i = 0; i < cnt; i++) {
        const sx = cx + (rnd() - 0.5) * spread * 2;
        const sz = cz + (rnd() - 0.5) * spread * 2;
        strawPts.push({ x: sx, y: propSurfaceY(sx, sz, 0.006), z: sz, yaw: rnd() * Math.PI * 2, sc: 0.85 + rnd() * 0.55 });
      }
    }
    const strawIM = new THREE.InstancedMesh(strawGeo, strawMat, strawPts.length);
    strawIM.name = 'tripods:clustered-street-straw';
    strawIM.castShadow = false;
    strawIM.userData.castShadow = false;
    strawIM.receiveShadow = true;
    const d = new THREE.Object3D();
    for (let i = 0; i < strawPts.length; i++) {
      const p = strawPts[i];
      d.position.set(p.x, p.y, p.z);
      d.rotation.set(0, p.yaw, 0);
      d.scale.setScalar(p.sc);
      d.updateMatrix();
      strawIM.setMatrixAt(i, d.matrix);
    }
    strawIM.instanceMatrix.needsUpdate = true;
    strawIM.computeBoundingSphere();
    strawIM.frustumCulled = true;
    g.add(strawIM);
  }

  return g;
}

/**
 * Round 32 [12/07 life]: Scene-lit billowing, 28°-downwind-drifting warm woodsmoke puffs!
 *   - Uses scene-lit MeshStandardNodeMaterial w/ distinctly warm ash/ochre-grey albedo so smoke
 *     reads as authentic warm-neutral grey woodsmoke even under cool cloud shadow (NEVER icy sky-blue!)
 */
function createAerialSmokeWispMaterial() {
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.96,
    metalness: 0.0,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexColors: false,
  });
  mat.name = 'athens-aerial-hearth-kiln-smoke-tsl';

  const uvCoord = uv();
  const u = uvCoord.x;
  const v = uvCoord.y;
  const wp = positionWorld;
  const pData = attribute('color', 'vec3'); // r = plume height t (0..1), g = puff phase, b = vertical puff lighting
  const tH = pData.x;
  const pSeed = pData.y;

  // Gentle organic thermal breeze sway (uses positionLocal ONLY — never positionWorld in vertex stage!)
  const bendMask = pow(clamp(tH, 0.0, 1.0), float(1.35));
  const swayX = sin(time.mul(0.48).add(tH.mul(3.6)).add(pSeed.mul(6.28))).mul(bendMask).mul(1.25);
  const swayZ = cos(time.mul(0.41).add(tH.mul(3.2)).sub(pSeed.mul(5.1))).mul(bendMask).mul(0.95);
  mat.positionNode = positionLocal.add(vec3(swayX, float(0.0), swayZ));

  // Soft radial Gaussian puff envelope (eliminates ALL rectangular card edges & vertical stripes!)
  const centered = uvCoord.sub(vec2(0.5, 0.5)).mul(2.0);
  const radDist = length(centered);
  const radialFade = pow(clamp(float(1.0).sub(radDist), 0.0, 1.0), float(1.75));

  // Strong multi-octave 3D fBM puff breakup carving organic curling cloudlets & clear gaps
  const n1 = mx_fractal_noise_float(
    vec3(wp.x.mul(0.14).add(u.mul(1.8)), wp.y.mul(0.12).sub(time.mul(0.12)), wp.z.mul(0.14).add(v.mul(1.8))),
    3,
    2.1,
    0.54,
  ).mul(0.5).add(0.5);
  const n2 = mx_noise_float(
    vec3(wp.x.mul(0.32).sub(pSeed.mul(4.0)), wp.y.mul(0.28).sub(time.mul(0.18)), wp.z.mul(0.32)),
  ).mul(0.5).add(0.5);
  const puffMask = smoothstep(0.22, 0.74, n1.mul(0.68).add(n2.mul(0.32)));

  // Smooth fade-in at kiln flue + airy top-40% dissipation; peak ~0.25 so plumes read softly through 12's aerial haze!
  const baseFade = smoothstep(0.0, 0.12, tH);
  const topFade = float(1.0).sub(smoothstep(0.46, 0.98, tH));
  const alpha = clamp(radialFade.mul(puffMask).mul(baseFade).mul(topFade).mul(0.56), 0.0, 0.26);

  // Scene-lit warm ash-ochre woodsmoke albedo (warmer golden-grey compensates cool cloud-shadow tint -> NEVER blue-grey!)
  const litShade = clamp(v.mul(0.55).add(tH.mul(0.28)).add(n2.mul(0.22)), 0.0, 1.0);
  const smokeCol = mix(color(0x9e8c76), color(0xe0cfb6), litShade);
  mat.colorNode = smokeCol;
  mat.opacityNode = alpha;
  // Subtle warm-sun wrap so shaded undersides stay warm dusty grey rather than absorbing cool blue hemisphere light
  mat.emissiveNode = smokeCol.mul(SKY_UNIFORMS.sunColor).mul(vec3(0.14, 0.12, 0.095)).mul(litShade.mul(0.6).add(0.4));
  return mat;
}

function buildHearthAndKilnSmokeWisps() {
  const g = new THREE.Group();
  g.name = 'athens-hearth-and-kiln-smoke-wisps';
  const smokeMat = createAerialSmokeWispMaterial();

  // Build 8 overlapping ascending angled puff cloud sprites along a 28°-downwind-leaning curved trajectory
  // Widens fast from ~2.4m at base to 13–15m dissolving puffs aloft (ZERO vertical pole artifacts!)
  const buildBillowPlumeGeo = (height, baseW, topW, driftX, driftZ, faceYaw, seed) => {
    const parts = [];
    const nPuffs = 8;
    for (let p = 0; p < nPuffs; p++) {
      const t = (p + 0.35) / nPuffs; // 0.04 .. 0.92
      // Widen fast with height (2.4m base -> 13-15m wide dissolving puffs!)
      const sz = baseW + (topW - baseW) * Math.pow(t, 0.70);
      // Curved downwind trajectory leaning ~28 deg in the upper half + organic lateral puff offset
      const bend = Math.pow(t, 1.24);
      const cx = driftX * bend + Math.sin(p * 2.1 + seed) * sz * 0.14;
      const cy = t * height;
      const cz = driftZ * bend + Math.cos(p * 1.7 - seed) * sz * 0.14;

      // Two gently angled crossed puff sprites per puff station oriented toward the aerial vista
      for (let vIdx = 0; vIdx < 2; vIdx++) {
        const pl = new THREE.PlaneGeometry(sz, sz * (0.86 + (p % 2) * 0.14), 1, 1);
        pl.rotateZ(((p * 0.73 + vIdx * 1.1 + seed) % 1.0 - 0.5) * 0.9);
        pl.rotateY(faceYaw + (vIdx === 0 ? -0.32 : 0.42) + Math.sin(p + seed) * 0.20);
        pl.translate(cx, cy, cz);
        const ni = nonIdx(pl);
        const nV = ni.attributes.position.count;
        const cArr = new Float32Array(nV * 3);
        const pPhase = ((p * 0.37 + vIdx * 0.53 + seed * 0.19) % 1.0 + 1.0) % 1.0;
        for (let vi = 0; vi < nV; vi++) {
          cArr[vi * 3 + 0] = t;
          cArr[vi * 3 + 1] = pPhase;
          cArr[vi * 3 + 2] = 0.5;
        }
        ni.setAttribute('color', new THREE.BufferAttribute(cArr, 3));
        parts.push(ni);
      }
    }
    return mergeGeometries(parts, false);
  };

  // Round 43 [12]: Purged the 2 Kerameikos kiln plumes that blurred as grey diagonal smudges across
  // the left Themistoclean curtain wall in `12_dipylon_wall_v9`; kept only the 2 distant far-east city plumes!
  const plumeSpecs = [
    { x:  275.0, z: -165.0, baseOff: 6.6, h: 28.0, bw: 2.4, tw: 14.2, dx:  15.5, dz: -1.5, yaw:  0.10, seed: 5.9 }, // 07 Upper-right city roof #1
    { x:  315.0, z: -205.0, baseOff: 6.8, h: 31.0, bw: 2.6, tw: 15.2, dx:  16.8, dz: -1.7, yaw:  0.10, seed: 7.4 }, // 07 Upper-right city roof #2
  ];

  for (let i = 0; i < plumeSpecs.length; i++) {
    const p = plumeSpecs[i];
    const geo = buildBillowPlumeGeo(p.h, p.bw, p.tw, p.dx, p.dz, p.yaw, p.seed);
    const m = new THREE.Mesh(geo, smokeMat);
    m.name = `athens:smoke-wisp-${i}`;
    m.position.set(p.x, heightAt(p.x, p.z) + p.baseOff, p.z);
    m.castShadow = false;
    m.userData.castShadow = false;
    m.receiveShadow = false;
    m.renderOrder = 4;
    g.add(m);
  }
  return g;
}

/**
 * Round 27 [11] Agora Market Floor Clutter Around Stalls:
 *   - Non-uniform clusters of baskets (CC0 wicker + tipped wicker w/ spilled olives/figs/pomegranates),
 *     slumped tied burlap grain sacks, upright & leaning terracotta amphorae stacked tightly against
 *     visible V4 stall wooden posts & public wellhead, low merchant crates & curved potsherds!
 *   - Central pedestrian walkway (x in [-362,-350], z in [-482,-472]) stays 100% clear!
 */
function buildV4AgoraMarketFloorClutter(propPools) {
  const g = new THREE.Group();
  g.name = 'v4-agora-market-floor-clutter';
  const rnd = mulberry32(406927);

  const terracottaMat = marbleMaterial({ variant: 'terracotta', tint: 0xb96c46, roughness: 0.86 });
  const paleClayMat = marbleMaterial({ variant: 'terracotta', tint: 0xc99c74, roughness: 0.88 });
  const burlapMat = new THREE.MeshStandardNodeMaterial({ color: 0xac9978, roughness: 0.96, metalness: 0.0 });
  const wickerMat = createWickerMaterial();
  const oliveProduceMat = new THREE.MeshStandardNodeMaterial({ color: 0x4b5a2c, roughness: 0.80, metalness: 0.0 });
  const figProduceMat = new THREE.MeshStandardNodeMaterial({ color: 0x8e4c36, roughness: 0.78, metalness: 0.0 });
  const strawMat = new THREE.MeshStandardNodeMaterial({ color: 0xb49f66, roughness: 0.96, metalness: 0.0 });

  // 1. Real CC0 Poly Haven baskets, wooden crates, buckets & ceramic pots tucked right beside V4 stall posts!
  if (propPools) {
    const pushPool = (arr, x, z, ry, sc) => arr.push({ x, y: propSurfaceY(x, z), z, ry, sc });
    // Foreground Flower Stall (-366.2, -477.2) front & side post bases
    pushPool(propPools.wickerBasket1, -364.3, -476.0, 0.55, 0.96);
    pushPool(propPools.wickerBasket2, -367.7, -478.8, 1.85, 0.92);
    pushPool(propPools.woodenCrate1,  -367.9, -476.3, 0.48, 0.84);
    pushPool(propPools.ceramicPot,    -364.9, -478.6, 2.20, 0.88);
    // Left Pottery Merchant Stall (-366.5, -464.0) outer corner posts
    pushPool(propPools.wickerBasket2, -364.7, -465.6, 2.40, 1.00);
    pushPool(propPools.woodenCrate1,  -368.1, -465.3, 2.55, 0.88);
    pushPool(propPools.ceramicVase2,  -364.9, -464.8, 1.25, 0.86);
    pushPool(propPools.ceramicVase3,  -365.4, -465.7, 0.45, 0.78);
    // Left-mid Textile Stall (-374.5, -458.0) post cluster
    pushPool(propPools.wickerBasket1, -372.6, -460.0, 2.15, 0.98);
    pushPool(propPools.wickerBasket2, -373.3, -460.5, 0.85, 0.90);
    // Public Wellhead (-367.5, -482.5) base buckets & pottery
    pushPool(propPools.woodenBucket1, -366.2, -482.0, 0.95, 0.96);
    pushPool(propPools.ceramicPot,    -368.5, -483.3, 1.65, 0.92);
    // Right-mid Produce & Olive Oil Stall (-364.5, -498.5) front posts
    pushPool(propPools.wickerBasket1, -363.2, -496.5, 0.30, 0.98);
    pushPool(propPools.woodenCrate1,  -366.1, -496.8, 0.22, 0.86);
  }

  // 2. Stacked upright & leaning Attic transport amphorae hugging stall posts & wellhead!
  const ampProf = [
    new THREE.Vector2(0.015, 0.00), new THREE.Vector2(0.055, 0.06),
    new THREE.Vector2(0.155, 0.24), new THREE.Vector2(0.185, 0.42),
    new THREE.Vector2(0.145, 0.56), new THREE.Vector2(0.068, 0.65),
    new THREE.Vector2(0.065, 0.75), new THREE.Vector2(0.095, 0.79),
    new THREE.Vector2(0.072, 0.80),
  ];
  const amphGeosA = [];
  const amphGeosB = [];
  const amphSpots = [
    // Flower stall front-left & rear posts (upright + leaning pair!)
    { x: -364.6, z: -475.5, tiltX: 0.04, tiltZ: 0.03, ry: 0.4, sc: 0.96, pale: false },
    { x: -364.2, z: -475.3, tiltX: 0.44, tiltZ: 0.14, ry: 1.9, sc: 0.88, pale: true  },
    { x: -367.5, z: -478.2, tiltX: 0.03, tiltZ: 0.02, ry: 2.6, sc: 1.02, pale: false },
    // Left Pottery stall post stack (3 clustered, 1 leaning!)
    { x: -364.5, z: -465.1, tiltX: 0.03, tiltZ: 0.04, ry: 0.9, sc: 1.04, pale: false },
    { x: -364.1, z: -465.5, tiltX: 0.50, tiltZ: -0.18, ry: 2.3, sc: 0.92, pale: true },
    { x: -368.3, z: -464.7, tiltX: 0.02, tiltZ: 0.03, ry: 1.1, sc: 0.98, pale: false },
    // Textile stall outer post
    { x: -372.3, z: -459.6, tiltX: 0.42, tiltZ: 0.12, ry: 0.7, sc: 0.94, pale: true  },
    // Public Stone Wellhead water amphorae
    { x: -366.0, z: -482.5, tiltX: 0.04, tiltZ: 0.02, ry: 1.5, sc: 1.02, pale: false },
    { x: -366.4, z: -482.9, tiltX: 0.36, tiltZ: -0.15, ry: 0.3, sc: 0.90, pale: true },
    { x: -368.8, z: -482.7, tiltX: 0.02, tiltZ: 0.04, ry: 2.8, sc: 0.96, pale: false },
    // Right Produce/Oil stall post stack
    { x: -362.8, z: -496.9, tiltX: 0.03, tiltZ: 0.02, ry: 0.2, sc: 1.06, pale: false },
    { x: -362.5, z: -496.5, tiltX: 0.48, tiltZ: 0.16, ry: 2.1, sc: 0.92, pale: true  },
    { x: -366.5, z: -496.4, tiltX: 0.04, tiltZ: 0.03, ry: 1.3, sc: 1.00, pale: false },
  ];
  for (const a of amphSpots) {
    const ag = nonIdx(new THREE.LatheGeometry(ampProf, 12));
    ag.scale(a.sc, a.sc, a.sc);
    ag.rotateX(a.tiltX);
    ag.rotateZ(a.tiltZ);
    ag.rotateY(a.ry);
    const yLift = a.tiltX > 0.25 ? 0.10 * a.sc : -0.01;
    ag.translate(a.x, propSurfaceY(a.x, a.z, yLift), a.z);
    if (a.pale) amphGeosB.push(ag); else amphGeosA.push(ag);
  }

  // 3. Plump slumped woven burlap grain & olive sacks grouped tightly at stall post bases!
  const makeSackGeo = (sx, sy, sz, x, z, ry, slumpZ = 0) => {
    const sg = new THREE.SphereGeometry(0.28, 10, 8);
    const pos = sg.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
      const t = (vy + 0.28) / 0.56; // 0 bottom .. 1 tied top
      const bulge = t < 0.65 ? (1.14 - t * 0.22) : (0.98 - (t - 0.65) * 1.35);
      const fold = 1.0 + 0.07 * Math.sin(Math.atan2(vz, vx) * 5.0 + t * 4.0);
      vx *= sx * Math.max(0.32, bulge) * fold;
      vz *= sz * Math.max(0.32, bulge) * fold;
      vy = Math.max(0.0, (vy + 0.28) * sy);
      pos.setXYZ(i, vx, vy, vz);
    }
    sg.computeVertexNormals();
    if (slumpZ) sg.rotateZ(slumpZ);
    sg.rotateY(ry);
    sg.translate(x, propSurfaceY(x, z, -0.01), z);
    return nonIdx(sg);
  };
  const sackGeos = [];
  const sackSpots = [
    // Flower stall left & back posts
    [-365.1, -475.7, 1.08, 0.95, 0.88, 0.4, 0.06],
    [-365.5, -476.1, 0.96, 0.84, 0.86, 1.5, -0.10],
    [-367.3, -478.9, 1.05, 0.90, 0.92, 2.2, 0.08],
    // Pottery stall posts
    [-365.2, -466.1, 1.12, 0.96, 0.90, 0.9, 0.05],
    [-367.6, -465.6, 0.98, 0.82, 0.88, 2.6, -0.08],
    // Textile stall
    [-373.0, -459.4, 1.10, 0.98, 0.92, 1.2, 0.06],
    [-373.6, -459.8, 0.95, 0.85, 0.86, 2.4, -0.12],
    // Wellhead base
    [-368.1, -483.6, 1.00, 0.84, 0.86, 0.5, 0.07],
    // Produce stall posts
    [-363.6, -497.1, 1.12, 0.98, 0.90, 0.2, 0.05],
    [-364.1, -496.7, 0.98, 0.86, 0.86, 1.8, -0.09],
    [-365.7, -497.2, 1.04, 0.92, 0.88, 2.9, 0.06],
  ];
  for (const [x, z, sx, sy, sz, ry, sl] of sackSpots) {
    sackGeos.push(makeSackGeo(sx, sy, sz, x, z, ry, sl));
  }

  // 4. Open woven market baskets overflowing with olives/figs + 3 tipped baskets w/ spilled produce trails!
  const bskProf = [
    new THREE.Vector2(0.01, 0.00), new THREE.Vector2(0.16, 0.00),
    new THREE.Vector2(0.22, 0.14), new THREE.Vector2(0.26, 0.28),
    new THREE.Vector2(0.27, 0.32), new THREE.Vector2(0.23, 0.32),
    new THREE.Vector2(0.18, 0.14), new THREE.Vector2(0.01, 0.10),
  ];
  const basketGeos = [];
  const oliveGeos = [];
  const figGeos = [];
  const basketSpots = [
    // Upright brimming produce baskets beside stall posts
    { x: -364.0, z: -476.6, ry: 0.3, tipped: false, figs: false }, // Flower stall right-front
    { x: -367.2, z: -475.9, ry: 1.4, tipped: false, figs: true  }, // Flower stall side
    { x: -365.8, z: -465.4, ry: 2.1, tipped: false, figs: false }, // Pottery stall corner
    { x: -363.8, z: -496.2, ry: 0.8, tipped: false, figs: true  }, // Produce stall front
    // 3 Tipped wicker baskets spilling olives & figs right beside stall posts (high-character V4 storytelling!)
    { x: -364.8, z: -474.9, ry: 0.72, tipped: true, figs: false }, // Flower stall edge spill
    { x: -365.1, z: -466.5, ry: 2.35, tipped: true, figs: true  }, // Pottery stall edge spill
    { x: -365.4, z: -496.2, ry: -0.45, tipped: true, figs: true }, // Produce stall edge spill
  ];
  for (const b of basketSpots) {
    const bg = nonIdx(new THREE.LatheGeometry(bskProf, 11));
    const y0 = propSurfaceY(b.x, b.z);
    if (b.tipped) {
      bg.rotateZ(Math.PI * 0.46);
      bg.rotateY(b.ry);
      bg.translate(b.x, y0 + 0.19, b.z);
      basketGeos.push(bg);
      // Spill 9 rounded figs/olives rolling naturally out of the tipped mouth onto the beaten earth!
      const dirX = Math.cos(-b.ry), dirZ = Math.sin(-b.ry);
      const targetArr = b.figs ? figGeos : oliveGeos;
      for (let k = 0; k < 9; k++) {
        const dist = 0.24 + rnd() * 0.56;
        const spread = (rnd() - 0.5) * 0.44;
        const px = b.x + dirX * dist - dirZ * spread;
        const pz = b.z + dirZ * dist + dirX * spread;
        const rFruit = 0.042 + rnd() * 0.022;
        const fg = nonIdx(new THREE.SphereGeometry(rFruit, 6, 5));
        fg.scale(1.15, 0.82, 1.05);
        fg.translate(px, propSurfaceY(px, pz, rFruit * 0.72), pz);
        targetArr.push(fg);
      }
    } else {
      bg.rotateY(b.ry);
      bg.translate(b.x, y0, b.z);
      basketGeos.push(bg);
      // Mound of produce heaped in the open basket mouth
      const targetArr = b.figs ? figGeos : oliveGeos;
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2 + rnd() * 0.4;
        const r = k === 0 ? 0.0 : 0.09 + rnd() * 0.07;
        const rF = 0.055 + rnd() * 0.018;
        const fg = nonIdx(new THREE.SphereGeometry(rF, 6, 5));
        fg.scale(1.15, 0.85, 1.05);
        fg.translate(b.x + Math.cos(a) * r, y0 + 0.27 + (k === 0 ? 0.04 : 0.0), b.z + Math.sin(a) * r);
        targetArr.push(fg);
      }
    }
  }

  // 5. Crisp curved terracotta potsherds & tucked dry packing straw wisps around the stall post bases!
  const sherdGeos = [];
  const strawGeos = [];
  const sherdPostBases = [
    [-364.5, -475.8], [-367.6, -478.4], [-364.8, -465.4],
    [-367.9, -465.0], [-366.2, -482.6], [-363.2, -496.7],
  ];
  for (const [cx, cz] of sherdPostBases) {
    for (let s = 0; s < 4; s++) {
      const sx = cx + (rnd() - 0.5) * 1.15;
      const sz = cz + (rnd() - 0.5) * 1.15;
      const sg = nonIdx(new THREE.CylinderGeometry(0.075 + rnd() * 0.055, 0.065 + rnd() * 0.05, 0.08 + rnd() * 0.06, 5, 1, true, 0, 1.4 + rnd() * 0.9));
      sg.rotateX(Math.PI * 0.5 + (rnd() - 0.5) * 0.30);
      sg.rotateY(rnd() * Math.PI * 2);
      sg.translate(sx, propSurfaceY(sx, sz, 0.016), sz);
      sherdGeos.push(sg);
    }
    for (let w = 0; w < 5; w++) {
      const wx = cx + (rnd() - 0.5) * 1.35;
      const wz = cz + (rnd() - 0.5) * 1.35;
      strawGeos.push(boxG(0.28 + rnd() * 0.24, 0.018, 0.042 + rnd() * 0.025, wx, propSurfaceY(wx, wz, 0.012), wz, 0.04, rnd() * Math.PI, 0.03));
    }
  }

  const addBatch = (geos, mat, name) => {
    if (!geos.length) return;
    const clean = geos.map((geo) => {
      const g0 = geo.index ? geo.toNonIndexed() : geo;
      if (!g0.attributes.normal) g0.computeVertexNormals();
      return g0;
    });
    const m = new THREE.Mesh(mergeGeometries(clean, false), mat);
    m.name = name;
    m.castShadow = false;
    m.userData.castShadow = false;
    m.receiveShadow = true;
    g.add(m);
  };

  addBatch(amphGeosA, terracottaMat, 'v4-agora:post-amphorae-terra');
  addBatch(amphGeosB, paleClayMat, 'v4-agora:post-amphorae-pale');
  addBatch(sackGeos, burlapMat, 'v4-agora:post-burlap-sacks');
  addBatch(basketGeos, wickerMat, 'v4-agora:post-wicker-baskets');
  addBatch(oliveGeos, oliveProduceMat, 'v4-agora:spilled-olives');
  addBatch(figGeos, figProduceMat, 'v4-agora:spilled-figs');
  addBatch(sherdGeos, terracottaMat, 'v4-agora:post-curved-sherds');
  addBatch(strawGeos, strawMat, 'v4-agora:post-straw-wisps');

  return g;
}

/**
 * Round 33 [01/11]: Hero-LOD Frame-Near Life Props — Drying Laundry Lines Suspended Between
 * 01's Houses (Choragos House <-> House of Nikias sunlit alley) + Sculpted Hanging Classical
 * Bronze Oil Lamps (Lychnoi) on Wrought-Iron Wall Brackets (01) & Market Stall Eaves (11)!
 * Strictly castShadow = false, anchored physically to real walls/eaves, zero doorway overlap!
 */
function buildR33LaundryLinesAndHangingLamps() {
  const g = new THREE.Group();
  g.name = 'r33-laundry-lines-and-hanging-lamps';

  const ropeMat = new THREE.MeshStandardNodeMaterial({ color: 0x8e7c5d, roughness: 0.96, metalness: 0.0 });
  const ironMat = new THREE.MeshStandardNodeMaterial({ color: 0x2e2a26, roughness: 0.62, metalness: 0.78 });
  const bronzeLampMat = bronzeMaterial({ color: new THREE.Color(0x9a7242), roughness: 0.36 });
  const wickGlowMat = new THREE.MeshBasicNodeMaterial({ color: 0xffba5a });

  // 1. TWO CATENARY-SAGGING DRYING LAUNDRY LINES SPANNING THE SUNLIT ALLEY BETWEEN 01's RIGHT HOUSES!
  //    Anchored directly into Choragos House north corner (223.7, 57.0) <-> House of Nikias south corner (227.6, 48.9)
  //    Strictly y >= +3.5m above cobbles & z >= 48.9 (100% clear of 02 doorway at z=43.3 & Lysikrates!)
  const laundryLines = [
    {
      p0: [223.68, heightAt(223.68, 57.01) + 4.18, 57.01],
      p1: [227.62, heightAt(227.62, 48.93) + 4.22, 48.93],
      sag: 0.72,
      cloths: [
        { t: 0.16, w: 0.92, h: 1.05, col: 0xd8ccb4 }, // Sun-bleached Attic linen chiton
        { t: 0.32, w: 0.78, h: 0.88, col: 0x8d4a3c }, // Faded madder-red wool cloak
        { t: 0.49, w: 1.08, h: 1.18, col: 0xcec1a8 }, // Cream wool himation sheet
        { t: 0.66, w: 0.72, h: 0.82, col: 0x455868 }, // Aged woad-indigo cloth
        { t: 0.82, w: 0.86, h: 0.94, col: 0xb08b4c }, // Warm saffron-ochre linen towel
      ],
    },
    {
      p0: [226.08, heightAt(226.08, 56.96) + 4.26, 56.96],
      p1: [230.09, heightAt(230.09, 48.56) + 4.30, 48.56],
      sag: 0.65,
      cloths: [
        { t: 0.22, w: 0.84, h: 0.96, col: 0xc8bba2 },
        { t: 0.44, w: 0.96, h: 1.08, col: 0x626b4b }, // Muted olive-sage cloth
        { t: 0.65, w: 0.78, h: 0.90, col: 0xd5c8b0 },
        { t: 0.83, w: 0.82, h: 0.86, col: 0x7d4c44 },
      ],
    },
  ];

  const ropeGeos = [];
  for (let li = 0; li < laundryLines.length; li++) {
    const ln = laundryLines[li];
    const [x0, y0, z0] = ln.p0;
    const [x1, y1, z1] = ln.p1;
    const pts = [];
    for (let s = 0; s <= 12; s++) {
      const t = s / 12;
      const sagY = -4.0 * ln.sag * t * (1.0 - t);
      pts.push(new THREE.Vector3(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + sagY, z0 + (z1 - z0) * t));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    ropeGeos.push(nonIdx(new THREE.TubeGeometry(curve, 16, 0.016, 5, false)));

    const lineYaw = Math.atan2(x1 - x0, z1 - z0) + Math.PI * 0.5;
    for (let ci = 0; ci < ln.cloths.length; ci++) {
      const cl = ln.cloths[ci];
      const pt = curve.getPoint(cl.t);
      const cGeo = new THREE.PlaneGeometry(cl.w, cl.h, 4, 6);
      const pos = cGeo.attributes.position;
      for (let vi = 0; vi < pos.count; vi++) {
        let vx = pos.getX(vi);
        let vy = pos.getY(vi); // -h/2..+h/2
        const tDown = Math.max(0.0, Math.min(1.0, (cl.h * 0.5 - vy) / cl.h)); // 0 at rope .. 1 at bottom hem
        // Natural hanging fabric billow & gentle wind-blown wave in the Aegean breeze!
        const foldZ = Math.sin(vx * 7.5 + ci * 2.1) * 0.065 * (0.2 + 0.8 * tDown) + Math.pow(tDown, 1.5) * 0.14;
        const taperX = 1.0 - tDown * 0.06 + Math.sin(tDown * Math.PI) * 0.04;
        pos.setXYZ(vi, vx * taperX, vy - cl.h * 0.5, foldZ);
      }
      cGeo.computeVertexNormals();
      const cMat = createWovenCanvasMaterial({ animateBreeze: true, sssGain: 0.42, baseTint: cl.col });
      const cMesh = new THREE.Mesh(cGeo, cMat);
      cMesh.name = `r33:laundry-cloth-${li}-${ci}`;
      cMesh.position.copy(pt);
      cMesh.rotation.y = lineYaw + (ci % 2 === 0 ? 0.08 : -0.08);
      cMesh.castShadow = false;
      cMesh.userData.castShadow = false;
      cMesh.receiveShadow = true;
      g.add(cMesh);
    }
  }
  if (ropeGeos.length) {
    const rMesh = new THREE.Mesh(mergeGeometries(ropeGeos, false), ropeMat);
    rMesh.name = 'r33:laundry-hemp-lines';
    rMesh.castShadow = false; rMesh.userData.castShadow = false;
    g.add(rMesh);
  }

  // 2. HERO-LOD HANGING CLASSICAL BRONZE OIL LAMPS (LYCHNOI) IN 01 & 11!
  const lampProf = [
    new THREE.Vector2(0.00, 0.00), new THREE.Vector2(0.065, 0.00),
    new THREE.Vector2(0.115, 0.035), new THREE.Vector2(0.135, 0.075),
    new THREE.Vector2(0.105, 0.110), new THREE.Vector2(0.062, 0.115),
    new THREE.Vector2(0.055, 0.095),
  ];
  let lampIdx = 0;
  const buildLampUnit = ({ x, y, z, yaw = 0, wallBracket = false, chainLen = 0.48 }) => {
    const id = lampIdx++;
    const lg = new THREE.Group();
    lg.name = `r33:hanging-lamp-${id}`;
    lg.position.set(x, y, z);
    lg.rotation.y = yaw;
    const ironParts = [];
    const bronzeParts = [];

    if (wallBracket) {
      // Wall mounting backplate + projecting wrought-iron bracket arm + curved scroll brace
      ironParts.push(boxG(0.06, 0.34, 0.035, 0, 0.02, 0.015));
      ironParts.push(boxG(0.035, 0.035, 0.44, 0, 0.12, 0.22));
      const brace = new THREE.CylinderGeometry(0.014, 0.014, 0.38, 6);
      brace.rotateX(0.72);
      brace.translate(0, -0.01, 0.15);
      ironParts.push(nonIdx(brace));
    }
    const hangZ = wallBracket ? 0.41 : 0.0;
    const topY = wallBracket ? 0.11 : 0.0;
    const bowlY = topY - chainLen;

    // Suspension ring + 3 slender bronze chains converging to the hanging bronze oil reservoir
    const ring = new THREE.TorusGeometry(0.032, 0.008, 6, 12);
    ring.translate(0, topY - 0.02, hangZ);
    bronzeParts.push(nonIdx(ring));
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2;
      const cPts = [
        new THREE.Vector3(0, topY - 0.03, hangZ),
        new THREE.Vector3(Math.cos(a) * 0.105, bowlY + 0.095, hangZ + Math.sin(a) * 0.105),
      ];
      bronzeParts.push(nonIdx(new THREE.TubeGeometry(new THREE.LineCurve3(cPts[0], cPts[1]), 2, 0.006, 4, false)));
    }
    // Sculpted bronze oil lamp reservoir + 2 projecting spout nozzles
    const bowl = nonIdx(new THREE.LatheGeometry(lampProf, 14));
    bowl.translate(0, bowlY, hangZ);
    bronzeParts.push(bowl);
    for (const sgn of [-1, 1]) {
      const sp = new THREE.CylinderGeometry(0.016, 0.028, 0.11, 7);
      sp.rotateZ(sgn * Math.PI * 0.46);
      sp.translate(sgn * 0.145, bowlY + 0.072, hangZ);
      bronzeParts.push(nonIdx(sp));
      // Tiny warm glowing oil wick at nozzle tip
      const wk = new THREE.Mesh(new THREE.SphereGeometry(0.020, 6, 5), wickGlowMat);
      wk.name = `r33:lamp-wick-${id}-${sgn > 0 ? 1 : 0}`;
      wk.position.set(sgn * 0.195, bowlY + 0.090, hangZ);
      wk.castShadow = false; wk.userData.castShadow = false;
      lg.add(wk);
    }

    if (ironParts.length) {
      const im = new THREE.Mesh(mergeGeometries(ironParts, false), ironMat);
      im.name = `r33:lamp-bracket-${id}`;
      im.castShadow = false; im.userData.castShadow = false; im.receiveShadow = true;
      lg.add(im);
    }
    const bm = new THREE.Mesh(mergeGeometries(bronzeParts, false), bronzeLampMat);
    bm.name = `r33:lamp-bronze-${id}`;
    bm.castShadow = false; bm.userData.castShadow = false; bm.receiveShadow = true;
    lg.add(bm);
    g.add(lg);
  };

  // 01 Street of the Tripods: 2 wall-bracket hanging Classical bronze oil lamps flush on sunlit plaster facades!
  //   - Lamp 0: Choragos House west plaster wall beside foreground shuttered window (exact wall face at [223.72, 59.01])
  buildLampUnit({ x: 223.72, y: heightAt(223.72, 59.01) + 3.05, z: 59.01, yaw: -1.55, wallBracket: true, chainLen: 0.42 });
  //   - Lamp 1: House of Nikias west plaster wall south of doorway (exact wall face at [227.41, 47.65], clear of 02 door!)
  buildLampUnit({ x: 227.41, y: heightAt(227.41, 47.65) + 2.95, z: 47.65, yaw: -1.42, wallBracket: true, chainLen: 0.44 });

  // 11 Classical Agora: 3 chain-suspended Classical bronze oil lamps anchored flush under stall beams & wellhead crossbeam!
  buildLampUnit({ x: -364.71, y: propSurfaceY(-366.2, -477.2) + 2.57, z: -476.55, yaw: 0.42, wallBracket: false, chainLen: 0.46 }); // Flower stall front-right eave beam
  buildLampUnit({ x: -366.20, y: propSurfaceY(-366.5, -464.0) + 2.34, z: -465.85, yaw: 2.48, wallBracket: false, chainLen: 0.44 }); // Pottery stall front eave beam
  buildLampUnit({ x: -368.04, y: propSurfaceY(-367.5, -482.5) + 2.30, z: -482.30, yaw: 0.35, wallBracket: false, chainLen: 0.46 }); // Public stone wellhead left crossbeam

  return g;
}

// Plain clay interpretation. The stand proportions and concave profile are
// based on Toledo Museum of Art 1958.69B, an Attic stand of about 510 BCE.
// The stand's inner lip catches the taper with the toe clear of the paving.
function supportedAmphora(x,z,turn,scale,ground) {
  const y = ground(x,z);
  const lathe = profile => new THREE.LatheGeometry(profile.map(([r,h]) => new THREE.Vector2(r,h)), 24);
  const jar = lathe([[.001,0],[.020,.001],[.023,.019],[.036,.071],[.086,.168],
    [.141,.291],[.169,.404],[.174,.463],[.163,.517],[.137,.574],[.085,.623],
    [.061,.645],[.058,.67],[.061,.777],[.073,.789],[.075,.807],[.070,.814],
    [.049,.814],[.045,.801],[.044,.663],[.054,.634],[.102,.590],[.001,.55]]);
  const pieces = [nonIdx(jar.translate(0,.027,0))];
  for (const sign of [-1,1]) {
    const path = new THREE.CatmullRomCurve3([[.054,.778],[.113,.791],[.134,.774],
      [.144,.727],[.145,.664],[.132,.611]].map(([r,h])=>new THREE.Vector3(sign*r,h,0)));
    pieces.push(nonIdx(new THREE.TubeGeometry(path,14,.016,8,false)));
  }
  const body = mergeGeometries(pieces,false).scale(scale,scale,scale).rotateY(turn).translate(x,y,z);
  const stand = lathe([[.071,0],[.0975,0],[.0975,.011],[.095,.017],[.086,.020],
    [.077,.051],[.073,.090],[.075,.127],[.078,.151],[.087,.153],[.088,.165],
    [.085,.170],[.072,.170],[.068,.154],[.061,.091],[.064,.036],[.071,0]]);
  stand.scale(scale,scale,scale).translate(x,y,z);
  const p = stand.attributes.position;
  for(let i=0;i<p.count;i++){
    const h=p.getY(i)-y;
    const delta=ground(p.getX(i),p.getZ(i))-y-.003;
    p.setY(i,y+h+delta*(1-THREE.MathUtils.smoothstep(h,.012,.080)));
  }
  stand.computeVertexNormals();
  return [body, nonIdx(stand)];
}

/**
 * Round 38 [01/11]: Dappled-Shadow Slatted Pergola & Shopfront Textile Awning + Rich Street Clutter in `01`,
 * AND Dense Market Goods, Dyed-Cloth Bolts, Baskets & Striped Woven Awnings across `11` Classical Agora!
 * Uses exact `16.1h` solar projection (`sunDir = [-0.819, +0.573, +0.009]`) so `01`'s pergola throws crisp
 * AC Odyssey-style dappled hard shadows across the foreground cobbles without blocking ANY sightline!
 */
function buildR38TripodsAndAgoraLife(propPools,ground) {
  const g = new THREE.Group();
  g.name = 'r38-tripods-awning-and-agora-market-density';

  const cedar = marbleMaterial({ variant: 'timber', tint: 0x6b4b30 });
  const terracottaMat = marbleMaterial({ variant: 'terracotta', tint: 0xb66642, roughness: 0.84 });
  const paleClayMat = marbleMaterial({ variant: 'terracotta', tint: 0xc58d68, roughness: 0.86 });
  const burlapMat = new THREE.MeshStandardNodeMaterial({ color: 0x9b8665, roughness: 0.96, metalness: 0.0 });
  const wickerMat = createWickerMaterial();

  // Procedural sun-washed Classical striped woven linen awning CanvasTexture (warm cream + faded madder/ochre stripes!)
  const makeStripedAwningMat = (stripeHex, accentHex, seed = 38) => {
    const cv = document.createElement('canvas');
    cv.width = 256; cv.height = 256;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#d4c4a6';
    ctx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 32) {
      ctx.fillStyle = (x / 32) % 2 === 0 ? stripeHex : accentHex;
      ctx.fillRect(x + 4, 0, 14, 256);
    }
    // Subtle woven slub & Attic sun-fade grain
    const rnd = mulberry32(4063800 + seed);
    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = rnd() < 0.55 ? 'rgba(222, 208, 182, 0.22)' : 'rgba(92, 74, 54, 0.14)';
      ctx.fillRect(rnd() * 256, rnd() * 256, 2 + rnd() * 14, 1.5);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 1);
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    const mat = new THREE.MeshStandardNodeMaterial({
      map: tex,
      roughness: 0.90,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    mat.name = `r38:striped-linen-awning-${seed}`;
    return mat;
  };

  const madderAwningMat = makeStripedAwningMat('#8e463a', '#b68c4a', 1);
  const saffronAwningMat = makeStripedAwningMat('#b48640', '#485d70', 2);
  const indigoAwningMat = makeStripedAwningMat('#3e5468', '#8c493d', 3);

  // =========================================================================
  // 1. [01] GROUNDED ALLEYWAY SUN-SAIL SHADE CANOPY SPANNING BETWEEN CHORAGOS HOUSE & HOUSE OF NIKIAS
  //    (Replaces R38's cropped floating top-left pergola! Both wall anchors + cedar cross-beams are 100% grounded
  //    into real house plaster walls across 01's sunlit right-midground alley, casting crisp shadow onto the street!)
  // =========================================================================
  {
    const agAlley = new THREE.Group();
    agAlley.name = 'r39:tripods-alley-sunsail';
    const y0 = heightAt(223.72, 56.98) + 3.92;
    const y1 = heightAt(227.58, 48.95) + 3.98;
    // Two timber tie-beams + striped linen sun-sail stretched cleanly across the upper sunlit gap (z=50.5..56.0, clear of 02 door!)
    const pStart = new THREE.Vector3(223.85, y0, 56.65);
    const pEnd   = new THREE.Vector3(227.35, y1, 49.45);
    const mid    = pStart.clone().add(pEnd).multiplyScalar(0.5);
    const spanL  = pStart.distanceTo(pEnd);
    const yawA   = Math.atan2(pEnd.x - pStart.x, pEnd.z - pStart.z);
    const sailGeo = new THREE.PlaneGeometry(2.35, spanL * 0.72, 6, 8);
    sailGeo.rotateX(-Math.PI * 0.5);
    const sp = sailGeo.attributes.position;
    for (let vi = 0; vi < sp.count; vi++) {
      const vx = sp.getX(vi), vz = sp.getZ(vi);
      const sag = -0.22 * Math.cos((vx / 1.18) * Math.PI * 0.5) * Math.cos((vz / (spanL * 0.36)) * Math.PI * 0.5);
      sp.setY(vi, sag);
    }
    sailGeo.computeVertexNormals();
    const sailMesh = new THREE.Mesh(sailGeo, saffronAwningMat);
    sailMesh.name = 'r39:tripods-alley-sunsail-cloth';
    sailMesh.position.set(mid.x + 0.65, mid.y - 0.05, mid.z);
    sailMesh.rotation.y = yawA;
    sailMesh.castShadow = true;
    sailMesh.userData.castShadow = true;
    sailMesh.receiveShadow = true;
    agAlley.add(sailMesh);
    g.add(agAlley);
  }

  // =========================================================================
  // 2. [01] CHORAGOS HOUSE CANTILEVERED STRIPED TEXTILE & CEDAR SHOPFRONT AWNING
  //    Anchored flush to Choragos House west plaster wall (`x = 223.72, z = 57.5..61.8, y = +4.02 -> +3.65m`)
  //    cleanly ABOVE the shuttered window & hanging bronze lamp (frames 01 upper-right & casts shade onto wall/bench!)
  // =========================================================================
  {
    const ag = new THREE.Group();
    ag.name = 'r38:choragos-shopfront-awning';
    const wallY = heightAt(223.72, 59.6) + 4.02;
    const timberParts = [
      boxG(0.10, 0.12, 4.45, 223.68, wallY, 59.65),
      boxG(0.10, 0.10, 4.45, 222.25, wallY - 0.34, 59.65),
    ];
    for (const rz of [57.60, 58.95, 60.35, 61.70]) {
      timberParts.push(
        boxG(1.58, 0.08, 0.08, 222.95, wallY - 0.17, rz, 0, 0, 0.23),
        boxG(0.92, 0.07, 0.07, 223.32, wallY - 0.56, rz, 0, 0, -0.68),
      );
    }
    const aTim = new THREE.Mesh(mergeGeometries(timberParts, false), cedar);
    aTim.name = 'r38:choragos-awning-timber';
    aTim.castShadow = true; aTim.userData.castShadow = true; aTim.receiveShadow = true;
    ag.add(aTim);

    const clothGeo = new THREE.PlaneGeometry(1.62, 4.40, 6, 10);
    clothGeo.rotateX(-Math.PI * 0.5);
    const cp = clothGeo.attributes.position;
    for (let vi = 0; vi < cp.count; vi++) {
      const vx = cp.getX(vi); // -0.81 (street edge) .. +0.81 (wall)
      const vz = cp.getZ(vi);
      const tOut = (0.81 - vx) / 1.62;
      const wave = -0.045 * Math.sin(tOut * Math.PI) * (0.65 + 0.35 * Math.cos(vz * 4.5));
      cp.setY(vi, -tOut * 0.35 + wave);
    }
    clothGeo.computeVertexNormals();
    const aCloth = new THREE.Mesh(clothGeo, madderAwningMat);
    aCloth.name = 'r38:choragos-awning-cloth';
    aCloth.position.set(222.96, wallY + 0.03, 59.65);
    aCloth.castShadow = true; aCloth.userData.castShadow = true; aCloth.receiveShadow = true;
    ag.add(aCloth);
    g.add(ag);
  }

  // =========================================================================
  // 2b. ROUND 43 [07]: SANCTUARY OF DIONYSUS CIRCULAR FORECOURT FRAMING
  //     Refined dressed-stone perimeter kerb ring, carved marble ritual benches,
  //     twin bronze votive tripods & terracotta ritual amphorae framing the bare
  //     circular forecourt disc (center ~[94.5, 144.5], r ~11.8m) in `07`!
  //     Strictly castShadow = false on kerbs/props so V6 GPU stays lean.
  // =========================================================================
  {
    const fg = new THREE.Group();
    fg.name = 'r43:dionysus-forecourt-framing';
    const fcX = 94.5, fcZ = 144.5;
    const porosMat = marbleMaterial({ variant: 'poros', tint: 0xd0c1a6, roughness: 0.86 });
    const pentMat = marbleMaterial({ variant: 'pentelic', tint: 0xe2d4ba, roughness: 0.74 });
    const patBronze = new THREE.MeshStandardNodeMaterial({ color: 0x3b3528, roughness: 0.44, metalness: 0.76 });
    const clayMat = marbleMaterial({ variant: 'terracotta', tint: 0xb26d4a, roughness: 0.84 });

    // 1. Segmented dressed limestone kerb blocks & low offering plinths framing the circular forecourt rim
    const kerbGeos = [];
    const benchGeos = [];
    const rRim = 11.4;
    for (let i = 0; i < 24; i++) {
      // Leave wide ceremonial approach openings on North (toward Theatre skene) & South-East (toward Odeion)
      const ang = (i / 24) * Math.PI * 2;
      if ((ang > 1.25 && ang < 1.88) || (ang > 4.45 && ang < 5.05)) continue;
      const kx = fcX + Math.cos(ang) * rRim;
      const kz = fcZ + Math.sin(ang) * rRim;
      const ky = propSurfaceY(kx, kz);
      const kb = boxG(2.45, 0.34, 0.46, kx, ky + 0.06, kz, 0, -ang + Math.PI * 0.5, 0);
      kerbGeos.push(kb);
      // Every 5th sector gets a carved marble curved-style stone spectator bench (exedra seat) facing the altar!
      if (i % 5 === 1) {
        const bx = fcX + Math.cos(ang) * (rRim - 0.85);
        const bz = fcZ + Math.sin(ang) * (rRim - 0.85);
        const by = propSurfaceY(bx, bz);
        benchGeos.push(
          boxG(2.25, 0.14, 0.56, bx, by + 0.48, bz, 0, -ang + Math.PI * 0.5, 0),
          boxG(0.22, 0.44, 0.46, bx + Math.sin(ang) * 0.85, by + 0.22, bz - Math.cos(ang) * 0.85, 0, -ang + Math.PI * 0.5, 0),
          boxG(0.22, 0.44, 0.46, bx - Math.sin(ang) * 0.85, by + 0.22, bz + Math.cos(ang) * 0.85, 0, -ang + Math.PI * 0.5, 0),
        );
      }
    }
    // 2. Stepped circular stone apron paving ring around the central sanctuary altar (breaks up bare smooth disc!)
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const sx = fcX + Math.cos(ang) * 3.1;
      const sz = fcZ + Math.sin(ang) * 3.1;
      const sy = propSurfaceY(sx, sz);
      kerbGeos.push(boxG(1.42, 0.12, 1.12, sx, sy + 0.01, sz, 0, -ang, 0));
    }
    const kerbM = new THREE.Mesh(mergeGeometries(kerbGeos, false), porosMat);
    kerbM.name = 'r43:forecourt-rim-kerbs';
    kerbM.castShadow = false; kerbM.userData.castShadow = false; kerbM.receiveShadow = true;
    const benchM = new THREE.Mesh(mergeGeometries(benchGeos, false), pentMat);
    benchM.name = 'r43:forecourt-marble-benches';
    benchM.castShadow = false; benchM.userData.castShadow = false; benchM.receiveShadow = true;
    fg.add(kerbM, benchM);

    // 3. Twin bronze votive tripods on stepped Pentelic plinths + terracotta ritual kraters flanking the forecourt
    const bronzeGeos = [];
    const plinthGeos = [];
    const vaseGeos = [];
    const tripodCoords = [[fcX - 6.8, fcZ - 4.2], [fcX + 6.8, fcZ - 4.2], [fcX - 5.6, fcZ + 6.4], [fcX + 5.8, fcZ + 5.8]];
    for (const [tx, tz] of tripodCoords) {
      const ty = propSurfaceY(tx, tz);
      plinthGeos.push(
        boxG(1.22, 0.26, 1.22, tx, ty + 0.13, tz),
        boxG(0.88, 0.72, 0.88, tx, ty + 0.62, tz),
        boxG(0.98, 0.12, 0.98, tx, ty + 1.04, tz),
      );
      const bowl = nonIdx(new THREE.SphereGeometry(0.36, 10, 6, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55));
      bowl.translate(tx, ty + 1.88, tz);
      bronzeGeos.push(bowl);
      for (let leg = 0; leg < 3; leg++) {
        const la = (leg / 3) * Math.PI * 2;
        const lx = tx + Math.cos(la) * 0.24, lz = tz + Math.sin(la) * 0.24;
        bronzeGeos.push(boxG(0.06, 0.78, 0.06, lx, ty + 1.48, lz));
      }
      // Paired terracotta ritual amphorae beside each tripod plinth
      const vp = [
        new THREE.Vector2(0.02, 0.0), new THREE.Vector2(0.16, 0.26), new THREE.Vector2(0.18, 0.46),
        new THREE.Vector2(0.08, 0.68), new THREE.Vector2(0.12, 0.82),
      ];
      const vg = nonIdx(new THREE.LatheGeometry(vp, 8));
      vg.translate(tx + 0.82, ty, tz + 0.35);
      vaseGeos.push(vg);
    }
    const plM = new THREE.Mesh(mergeGeometries(plinthGeos, false), pentMat);
    plM.castShadow = false; plM.userData.castShadow = false; plM.receiveShadow = true;
    const brM = new THREE.Mesh(mergeGeometries(bronzeGeos, false), patBronze);
    brM.castShadow = false; brM.userData.castShadow = false; brM.receiveShadow = true;
    const vaM = new THREE.Mesh(mergeGeometries(vaseGeos, false), clayMat);
    vaM.castShadow = false; vaM.userData.castShadow = false; vaM.receiveShadow = true;
    fg.add(plM, brM, vaM);
    g.add(fg);
  }

  // =========================================================================
  // 3. [01] RICH STREET CLUTTER (SCANNED BASKETS, CRATES, VASES, AMPHORAE & SACKS)
  //    Tucked organically along Choragos wall/bench ends, handbarrow side, Lysikrates foot & terrace wall
  //    (strictly clear of central cobbles & 02 Nikias doorway z in [41.4..45.0]!)
  // =========================================================================
  const pushGround = (arr, x, z, ry, sc) => arr.push({ x, y: propSurfaceY(x, z), z, ry, sc });
  const pushElev = (arr, x, y, z, ry, sc) => arr.push({ x, y, z, ry, sc });
  if (propPools) {
    // 01 Right foreground beside stone bench & Choragos wall
    pushGround(propPools.wickerBasket1, 223.05, 62.15, 0.55, 0.96);
    pushGround(propPools.wickerBasket2, 222.65, 61.75, 1.85, 0.88);
    pushGround(propPools.ceramicVase2,  223.15, 57.55, 0.42, 0.92);
    pushGround(propPools.wickerBasket1, 222.75, 57.15, 2.20, 0.90);
    pushGround(propPools.woodenCrate1,  223.35, 56.60, 0.14, 0.86);
    pushGround(propPools.ceramicPot,    221.60, 56.95, 1.35, 0.88);
    // 01 Midground right corner & left Lysikrates / terrace base
    pushGround(propPools.wickerBasket2, 224.20, 55.85, 0.85, 0.94);
    pushGround(propPools.ceramicVase3,  224.85, 54.90, 2.40, 0.90);
    // In the historical scene the six vessels in festival.js occupy this step.
    if (fantasy) {
      pushGround(propPools.wickerBasket1, 218.25, 54.75, 1.15, 0.92);
      pushGround(propPools.smallVases,    218.55, 55.35, 0.40, 0.86);
    }
    pushGround(propPools.woodenCrate1,  223.95, 55.20, 0.62, 0.88);
    pushGround(propPools.wickerBasket2, 224.45, 54.60, 2.05, 0.90);
  }

  // Sculpted Attic transport amphorae (upright & leaning) + slumped burlap grain sacks in 01 & 11!
  const amphPts = [
    new THREE.Vector2(0.015, 0.00), new THREE.Vector2(0.055, 0.08),
    new THREE.Vector2(0.155, 0.28), new THREE.Vector2(0.175, 0.46),
    new THREE.Vector2(0.125, 0.60), new THREE.Vector2(0.064, 0.68),
    new THREE.Vector2(0.068, 0.80), new THREE.Vector2(0.098, 0.85),
    new THREE.Vector2(0.080, 0.87),
  ];
  const amphBaseGeo = nonIdx(new THREE.LatheGeometry(amphPts, 10));
  const amphGeos = [];
  const paleAmphGeos = [];
  const sackGeos = [];
  const addAmphora = (x, y, z, ry, sc = 1.0, tiltX = 0.02, tiltZ = 0.02, pale = false) => {
    const ag = amphBaseGeo.clone();
    ag.scale(sc, sc, sc);
    ag.rotateX(tiltX);
    ag.rotateZ(tiltZ);
    ag.rotateY(ry);
    ag.translate(x, y, z);
    (pale ? paleAmphGeos : amphGeos).push(ag);
  };
  const addSack = (x, y, z, sx, sy, sz, ry) => {
    const sg = nonIdx(new THREE.IcosahedronGeometry(0.28, 1));
    sg.scale(sx, sy * 0.72, sz);
    sg.translate(0, 0.20 * sy, 0);
    sg.rotateY(ry);
    sg.translate(x, y, z);
    sackGeos.push(sg);
  };

  // Place stock beside the handbarrow and the corner crates. Leave the
  // stone entry steps, bench and the barrow itself clear of loose jars.
  const tripodsAmphorae = [
    [221.40, 58.72, .68, .93, false],
    [221.63, 59.09, 1.65, .82, true],
    [223.95, 56.25, .50, .98, false],
    ...(fantasy ? [
      [218.02, 54.42, 2.1, .96, true],
      [217.85, 54.78, .80, .86, false],
    ] : []),
    [223.85, 54.45, 1.5, .94, false],
    [224.25, 54.10, 2.7, .88, true],
  ];
  for (const [x, z, turn, scale, pale] of tripodsAmphorae) {
    const [jar,stand] = supportedAmphora(x,z,turn,scale,ground);
    (pale ? paleAmphGeos : amphGeos).push(jar);
    (pale ? amphGeos : paleAmphGeos).push(stand);
  }
  const tripodsSacks = [
    [222.78, 62.10, 1.05, 0.92, 0.88, 0.4],
    [223.12, 56.95, 1.12, 0.96, 0.90, 1.8],
    [221.85, 56.78, 0.96, 0.85, 0.86, 2.4],
  ];
  for (const [x, z, sx, sy, sz, ry] of tripodsSacks) {
    addSack(x, propSurfaceY(x, z), z, sx, sy, sz, ry);
  }

  // =========================================================================
  // 4. [11] CLASSICAL AGORA MARKET CLUTTER DENSITY:
  //    - Piled stall goods (dyed-wool cloth bolts, brimming fruit/olive/grain baskets, pottery ON stalls!)
  //    - 2 extra striped woven linen Agora merchant awnings (left-foreground table + right-mid spice/cloth stall!)
  //    - 22+ extra CC0 baskets, crates, buckets, bronze jugs & leaning amphorae across 11!
  // =========================================================================
  const clothBoltGeosByMat = [[], [], [], []];
  const clothBoltMats = [
    new THREE.MeshStandardNodeMaterial({ color: 0x8d342c, roughness: 0.90, metalness: 0.0 }), // Madder crimson wool bolt
    new THREE.MeshStandardNodeMaterial({ color: 0xc29238, roughness: 0.90, metalness: 0.0 }), // Crocus saffron wool bolt
    new THREE.MeshStandardNodeMaterial({ color: 0x2e4a64, roughness: 0.90, metalness: 0.0 }), // Aegean indigo wool bolt
    new THREE.MeshStandardNodeMaterial({ color: 0xd8ccb4, roughness: 0.92, metalness: 0.0 }), // Bleached Attic linen bolt
  ];
  const basketGeos = [];
  const produceGeosByMat = [[], [], []];
  const produceMats = [
    new THREE.MeshStandardNodeMaterial({ color: 0x9e3a2e, roughness: 0.62, metalness: 0.0 }), // Pomegranates / red figs
    new THREE.MeshStandardNodeMaterial({ color: 0x556232, roughness: 0.66, metalness: 0.0 }), // Green Attic olives
    new THREE.MeshStandardNodeMaterial({ color: 0xc59b52, roughness: 0.86, metalness: 0.0 }), // Golden grain / hearth loaves
  ];

  const addClothBolt = (x, y, z, ry, len = 0.56, rad = 0.11, matIdx = 0) => {
    const bg = nonIdx(new THREE.CylinderGeometry(rad, rad, len, 10));
    bg.rotateZ(Math.PI * 0.5);
    bg.rotateY(ry);
    bg.translate(x, y + rad, z);
    clothBoltGeosByMat[matIdx % clothBoltGeosByMat.length].push(bg);
  };
  const addProduceBasket = (x, y, z, sc = 1.0, prodIdx = 0) => {
    const bGeo = nonIdx(new THREE.CylinderGeometry(0.24 * sc, 0.17 * sc, 0.24 * sc, 10));
    bGeo.translate(x, y + 0.12 * sc, z);
    basketGeos.push(bGeo);
    const pGeo = nonIdx(new THREE.SphereGeometry(0.21 * sc, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.56));
    pGeo.scale(1.0, 0.62, 1.0);
    pGeo.translate(x, y + 0.21 * sc, z);
    produceGeosByMat[prodIdx % produceGeosByMat.length].push(pGeo);
  };

  // A) Pile rich visible goods ON TOP of the 3 existing hero Agora stalls (`11`)!
  //    1. Foreground Flower & Garland Stall (-366.2, -477.2, ry=0.42; bench tops y = +0.55, +0.91, +1.23)
  {
    const fsY = propSurfaceY(-366.2, -477.2);
    const toFS = (lx, lz) => {
      const c = Math.cos(0.42), s = Math.sin(0.42);
      return [-366.2 + lx * c + lz * s, -477.2 - lx * s + lz * c];
    };
    const [b1x, b1z] = toFS(-1.20, 0.72); addProduceBasket(b1x, fsY + 0.55, b1z, 1.05, 0);
    const [b2x, b2z] = toFS(-0.35, 0.74); addProduceBasket(b2x, fsY + 0.55, b2z, 1.00, 1);
    const [b3x, b3z] = toFS( 0.55, 0.70); addProduceBasket(b3x, fsY + 0.55, b3z, 1.08, 2);
    const [b4x, b4z] = toFS( 1.28, 0.68); addProduceBasket(b4x, fsY + 0.55, b4z, 0.96, 0);
    const [c1x, c1z] = toFS(-1.05, 0.10); addClothBolt(c1x, fsY + 0.91, c1z, 0.42, 0.54, 0.10, 0);
    const [c2x, c2z] = toFS(-0.98, 0.14); addClothBolt(c2x, fsY + 1.08, c2z, 0.48, 0.50, 0.095, 1);
    const [c3x, c3z] = toFS( 0.95, 0.08); addClothBolt(c3x, fsY + 0.91, c3z, 0.36, 0.54, 0.10, 2);
    if (propPools) {
      const [v1x, v1z] = toFS(0.15, 0.12); pushElev(propPools.ceramicVase2, v1x, fsY + 0.91, v1z, 0.6, 0.72);
      const [v2x, v2z] = toFS(1.32, -0.45); pushElev(propPools.jugs, v2x, fsY + 1.23, v2z, 1.4, 0.85);
      const [v3x, v3z] = toFS(-0.55, -0.48); pushElev(propPools.ceramicPot, v3x, fsY + 1.23, v3z, 0.9, 0.78);
    }
  }
  //    2. Left Pottery Stall (-366.5, -464.0, ry=2.48; bench top y = +0.89)
  {
    const psY = propSurfaceY(-366.5, -464.0);
    const toPS = (lx, lz) => {
      const c = Math.cos(2.48), s = Math.sin(2.48);
      return [-366.5 + lx * c + lz * s, -464.0 - lx * s + lz * c];
    };
    const [p1x, p1z] = toPS(-0.5, 0.62); addProduceBasket(p1x, psY + 0.89, p1z, 0.95, 2);
    const [p2x, p2z] = toPS( 0.8, 0.65); addProduceBasket(p2x, psY + 0.89, p2z, 1.02, 0);
    if (propPools) {
      const [v1x, v1z] = toPS(0.15, 0.60); pushElev(propPools.ceramicVase3, v1x, psY + 0.89, v1z, 1.1, 0.84);
      const [v2x, v2z] = toPS(1.25, 0.58); pushElev(propPools.jugs, v2x, psY + 0.89, v2z, 2.2, 0.88);
    }
  }

  // B) Two extra striped woven linen Agora awnings + goods stalls (`11` left-mid & right-mid — castShadow = true for crisp ground shadows!)
  const buildStripedAgoraStall = ({ x, z, ry, w, d, hF, hB, awningMat, withTable = true, boltColors = [0, 1, 2] }) => {
    const sg = new THREE.Group();
    const sy = propSurfaceY(x, z);
    sg.position.set(x, sy, z);
    sg.rotation.y = ry;
    const hw = w * 0.5, hd = d * 0.5;
    const timParts = [
      boxG(0.12, hB + 0.35, 0.12, -hw, (hB - 0.35) * 0.5, -hd),
      boxG(0.12, hB + 0.35, 0.12,  hw, (hB - 0.35) * 0.5, -hd),
      boxG(0.12, hF + 0.35, 0.12, -hw, (hF - 0.35) * 0.5,  hd),
      boxG(0.12, hF + 0.35, 0.12,  hw, (hF - 0.35) * 0.5,  hd),
      boxG(w + 0.24, 0.09, 0.09, 0, hB - 0.05, -hd),
      boxG(w + 0.24, 0.09, 0.09, 0, hF - 0.05,  hd),
      boxG(0.08, 0.08, d + 0.24, -hw, (hB + hF) * 0.5 - 0.04, 0, Math.atan2(hB - hF, d)),
      boxG(0.08, 0.08, d + 0.24,  hw, (hB + hF) * 0.5 - 0.04, 0, Math.atan2(hB - hF, d)),
    ];
    if (withTable) {
      timParts.push(
        boxG(w - 0.32, 0.09, d * 0.52, 0, 0.84, 0.12),
        boxG(0.10, 0.84, 0.10, -hw + 0.25, 0.42, -hd * 0.25),
        boxG(0.10, 0.84, 0.10,  hw - 0.25, 0.42, -hd * 0.25),
        boxG(0.10, 0.84, 0.10, -hw + 0.25, 0.42,  hd * 0.45),
        boxG(0.10, 0.84, 0.10,  hw - 0.25, 0.42,  hd * 0.45),
      );
    }
    const timM = new THREE.Mesh(mergeGeometries(timParts, false), cedar);
    timM.castShadow = true; timM.userData.castShadow = true; timM.receiveShadow = true;
    sg.add(timM);

    const cGeo = new THREE.PlaneGeometry(w + 0.36, d + 0.42, 6, 6);
    cGeo.rotateX(-Math.PI * 0.5);
    const cp = cGeo.attributes.position;
    for (let vi = 0; vi < cp.count; vi++) {
      const vx = cp.getX(vi), vz = cp.getZ(vi);
      const tF = (vz + (d + 0.42) * 0.5) / (d + 0.42);
      const ySlope = hB * (1 - tF) + hF * tF;
      const sag = -0.13 * Math.cos((vx / (hw + 0.18)) * Math.PI * 0.5) * Math.sin(tF * Math.PI);
      cp.setY(vi, ySlope + sag);
    }
    cGeo.computeVertexNormals();
    const cM = new THREE.Mesh(cGeo, awningMat);
    cM.castShadow = true; cM.userData.castShadow = true; cM.receiveShadow = true;
    sg.add(cM);
    g.add(sg);

    // Load the counter top with dyed cloth bolts & brimming fruit/olive/grain baskets!
    if (withTable) {
      const toW = (lx, lz) => {
        const c = Math.cos(ry), s = Math.sin(ry);
        return [x + lx * c + lz * s, z - lx * s + lz * c];
      };
      const [bx0, bz0] = toW(-hw * 0.55, 0.12); addClothBolt(bx0, sy + 0.88, bz0, ry, 0.56, 0.105, boltColors[0]);
      const [bx1, bz1] = toW(-hw * 0.48, 0.22); addClothBolt(bx1, sy + 1.05, bz1, ry + 0.12, 0.52, 0.095, boltColors[1]);
      const [bx2, bz2] = toW( 0.05, 0.16);      addProduceBasket(bx2, sy + 0.88, bz2, 1.05, 0);
      const [bx3, bz3] = toW( hw * 0.48, 0.10); addProduceBasket(bx3, sy + 0.88, bz3, 1.00, 1);
      const [bx4, bz4] = toW( hw * 0.52, 0.34); addClothBolt(bx4, sy + 0.88, bz4, ry - 0.18, 0.48, 0.095, boltColors[2]);
    }
  };

  // Round 39 [11]: 3 crisp FOREGROUND-THIRD hard-shadow striped merchant awnings (dist 15-17m, ndcX = -0.84, -0.52, +0.80,
  // pairing w/ foreground Flower Stall at ndcX = -0.18 -> 4 foreground hard-shadow awnings, 100% clear of Krene Fountain, Herms & Heroes!)
  //   1. Foreground-left pottery & textile awning (`[-364.2, -468.8]`, ndcX = -0.84)
  buildStripedAgoraStall({ x: -364.2, z: -468.8, ry: 0.54, w: 3.2, d: 2.0, hF: 2.34, hB: 2.68, awningMat: madderAwningMat, withTable: true, boltColors: [0, 1, 3] });
  //   2. Foreground center-left spice & linen awning (`[-365.4, -472.6]`, ndcX = -0.52)
  buildStripedAgoraStall({ x: -365.4, z: -472.6, ry: 0.44, w: 3.1, d: 2.0, hF: 2.32, hB: 2.66, awningMat: indigoAwningMat, withTable: true, boltColors: [2, 3, 1] });
  //   3. Foreground-right olive-oil & grain awning right of Krene Fountain (`[-361.8, -490.2]`, ndcX = +0.80, 0 Krene occlusion!)
  buildStripedAgoraStall({ x: -361.8, z: -490.2, ry: 0.24, w: 3.1, d: 2.0, hF: 2.32, hB: 2.66, awningMat: saffronAwningMat, withTable: true, boltColors: [1, 2, 0] });
  // Midground Agora Linen & Dye Merchant Stall (framed cleanly in 11 left-midground!)
  buildStripedAgoraStall({ x: -373.0, z: -471.5, ry: 0.52, w: 3.6, d: 2.3, hF: 2.38, hB: 2.74, awningMat: indigoAwningMat, withTable: true, boltColors: [0, 1, 2] });
  // Midground Agora Spice, Olive & Cloth Stall (cleanly beside wellhead & clear of Krene/Stoa steps!)
  buildStripedAgoraStall({ x: -373.8, z: -491.0, ry: 0.32, w: 3.8, d: 2.4, hF: 2.40, hB: 2.78, awningMat: saffronAwningMat, withTable: true, boltColors: [1, 3, 0] });

  // C) Dense CC0 floor baskets, crates, buckets, jugs & leaning amphorae across 11!
  if (propPools) {
    const agoraExtra = [
      [propPools.wickerBasket1, -365.4, -475.2, 0.8, 1.02],
      [propPools.wickerBasket2, -367.2, -475.5, 2.1, 0.96],
      [propPools.woodenCrate1,  -364.2, -478.2, 0.4, 0.88],
      [propPools.ceramicVase2,  -368.1, -477.4, 1.6, 0.90],
      [propPools.wickerBasket1, -371.6, -470.8, 0.5, 0.98],
      [propPools.wickerBasket2, -372.2, -473.0, 1.9, 0.94],
      [propPools.woodenCrate1,  -374.4, -472.6, 0.3, 0.90],
      [propPools.ceramicVase3,  -371.9, -472.0, 2.5, 0.88],
      [propPools.wickerBasket1, -372.4, -489.8, 1.1, 1.00],
      [propPools.wickerBasket2, -373.0, -492.4, 2.4, 0.95],
      [propPools.woodenBucket1, -366.8, -483.8, 0.7, 0.96],
      [propPools.jugs,          -368.2, -483.4, 1.5, 0.94],
      [propPools.wickerBasket1, -363.6, -466.4, 0.9, 0.96],
      [propPools.ceramicPot,    -364.1, -464.5, 1.8, 0.90],
      [propPools.wickerBasket2, -362.8, -470.8, 0.6, 0.90], // tucked beside Herm plinth
    ];
    for (const [pool, x, z, ry, sc] of agoraExtra) pushGround(pool, x, z, ry, sc);
  }
  const agoraExtraAmphorae = [
    [-371.4, -471.4, 0.6, 1.00, 0.02, 0.03, false],
    [-371.8, -471.7, 1.9, 0.88, 0.36, 0.14, true],
    [-372.0, -490.5, 1.1, 0.98, 0.03, -0.02, false],
    [-372.5, -490.2, 2.4, 0.88, 0.38, -0.12, true],
    [-365.6, -478.9, 0.7, 0.96, 0.02, 0.02, false],
    [-366.0, -479.1, 2.2, 0.86, 0.34, 0.15, true],
  ];
  for (const [x, z, ry, sc, tx, tz, pale] of agoraExtraAmphorae) {
    addAmphora(x, propSurfaceY(x, z), z, ry, sc, tx, tz, pale);
  }
  for (const [x, z, sc, pi] of [
    [-365.2, -476.2, 1.02, 0], [-366.9, -478.2, 0.98, 1],
    [-371.8, -470.3, 1.05, 2], [-372.6, -489.3, 1.04, 0],
    [-364.2, -465.2, 0.96, 1], [222.55, 61.95, 0.96, 1], [222.95, 57.35, 0.94, 0],
  ]) {
    addProduceBasket(x, propSurfaceY(x, z), z, sc, pi);
  }

  // Merge all lean clutter batches (strictly castShadow = false!)
  const addMerged = (geos, mat, name) => {
    if (!geos.length) return;
    const m = new THREE.Mesh(mergeGeometries(geos, false), mat);
    m.name = name;
    m.castShadow = false;
    m.userData.castShadow = false;
    m.receiveShadow = true;
    g.add(m);
  };
  addMerged(amphGeos, terracottaMat, 'r38:street-agora-amphorae');
  addMerged(paleAmphGeos, paleClayMat, 'r38:street-agora-amphorae-pale');
  addMerged(sackGeos, burlapMat, 'r38:tripods-burlap-sacks');
  addMerged(basketGeos, wickerMat, 'r38:market-produce-baskets');
  clothBoltGeosByMat.forEach((arr, i) => addMerged(arr, clothBoltMats[i], `r38:dyed-cloth-bolts-${i}`));
  produceGeosByMat.forEach((arr, i) => addMerged(arr, produceMats[i], `r38:market-produce-mounds-${i}`));

  return g;
}

/**
 * Round 46 Citywide Living Street Dressing (`05` Kydathenaion, `06` Melite, `07` Panathenaic Way,
 * `08` Agora Market, `09` Kerameikos & `11` Living Closeup):
 *   - Extends Street of the Tripods storytelling density citywide in 6 lean InstancedMesh draw calls
 *     (shaded linen street awnings, stone animal water troughs w/ calm water, roadside marble herms w/ wreaths,
 *     wooden amphora racks, heaped produce baskets & hanging bronze street lanterns) + existing CC0 propPools!
 *   - Strictly castShadow = false & frustumCulled = true so Agora GPU FPS stays lean!
 */
function buildCitywideDistrictStreetDressing(propPools) {
  const g = new THREE.Group();
  g.name = 'r46-citywide-living-street-dressing';

  const timberMat = new THREE.MeshStandardNodeMaterial({ color: 0x6f5136, roughness: 0.88, metalness: 0.0 });
  const limestoneMat = marbleMaterial({ variant: 'poros', tint: 0xd4c6ac, roughness: 0.88 });
  const pentelicMat = marbleMaterial({ variant: 'pentelic', tint: 0xe2d8c5, roughness: 0.72 });
  const canopyMat = createWovenCanvasMaterial({ animateBreeze: true, sssGain: 0.65 });
  const troughWaterMat = createCalmWaterMaterial(0x2d4a4c, 0x182b2e, 0.16);
  const bronzeMat = bronzeMaterial();
  const wreathMat = new THREE.MeshStandardNodeMaterial({ color: 0x4b6334, roughness: 0.84, metalness: 0.0 });
  const clayMat = marbleMaterial({ variant: 'terracotta', tint: 0xc27048, roughness: 0.82 });
  const wickerMat = createWickerMaterial();

  const makeIM = (name, geo, mat, list, colors = null) => {
    if (!list.length) return null;
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    im.name = name;
    im.castShadow = false;
    im.userData.castShadow = false;
    im.receiveShadow = true;
    const d = new THREE.Object3D();
    const c = new THREE.Color();
    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      const y = it.y !== undefined ? it.y : propSurfaceY(it.x, it.z, it.yOff || 0);
      d.position.set(it.x, y, it.z);
      d.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0);
      d.scale.setScalar(it.sc || 1.0);
      d.updateMatrix();
      im.setMatrixAt(i, d.matrix);
      if (colors) {
        c.setHex(it.tint ?? colors[i % colors.length]);
        im.setColorAt(i, c);
      }
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere();
    im.frustumCulled = true;
    g.add(im);
    return im;
  };

  // 1. Shaded Linen Street Stalls / Sun-Awnings (grounded 4-post timber stall rooted -0.85m on slopes + solid counter & draped canopy!)
  const stallFrameGeo = mergeGeometries([
    nonIdx(new THREE.CylinderGeometry(0.060, 0.075, 3.65, 8).translate(-1.55, 0.98, -1.05)),
    nonIdx(new THREE.CylinderGeometry(0.060, 0.075, 3.65, 8).translate( 1.55, 0.98, -1.05)),
    nonIdx(new THREE.CylinderGeometry(0.060, 0.075, 3.25, 8).translate(-1.55, 0.78,  1.05)),
    nonIdx(new THREE.CylinderGeometry(0.060, 0.075, 3.25, 8).translate( 1.55, 0.78,  1.05)),
    boxG(3.30, 0.09, 0.09, 0, 2.68, -1.05),
    boxG(3.30, 0.09, 0.09, 0, 2.28,  1.05),
    boxG(0.08, 0.08, 2.24, -1.55, 2.48, 0.0, 0.19),
    boxG(0.08, 0.08, 2.24,  1.55, 2.48, 0.0, 0.19),
    boxG(2.75, 0.10, 0.96, 0, 0.86,  0.22),
    boxG(2.58, 0.78, 0.09, 0, 0.44,  0.64),
    boxG(0.12, 1.40, 0.84, -1.18, 0.14, 0.22),
    boxG(0.12, 1.40, 0.84,  1.18, 0.14, 0.22),
  ], false);
  const stallCanopyGeo = buildDrapedCanopyGeo(3.65, 2.55, 2.74, 2.32);
  const districtStalls = [
    // 07 Panathenaic Way roadside merchant (strictly on DRY paved plaza well east of Eridanos stream!)
    { x: -412.0, z: -527.5, ry:  0.82, sc: 0.98, tint: 0xb6694a },
    // 11 Living Closeup / SE Agora market edge
    { x: -282.5, z: -377.5, ry: -2.25, sc: 1.00, tint: 0xcba96e },
    { x: -299.2, z: -380.8, ry:  0.65, sc: 0.96, tint: 0xd8cab2 },
    // 08 Classical Agora Market foreground flank
    { x: -343.5, z: -432.0, ry:  0.48, sc: 0.98, tint: 0x9b5446 },
    // 06 Melite Hillside neighborhood stalls (shifted cleanly OFF G03 lane center & house stairs!)
    { x: -528.8, z: -127.5, ry: -0.78, sc: 0.92, tint: 0xd4c5aa },
    { x: -552.5, z: -123.5, ry: -0.72, sc: 0.90, tint: 0xc09b62 },
    // 05 Kydathenaion residential street awnings (framed cleanly down-street!)
    { x:  139.0, z: -236.0, ry:  2.35, sc: 0.92, tint: 0xdacbb2 },
    { x:  203.0, z: -286.5, ry: -1.15, sc: 0.92, tint: 0xa45c4c },
    // 09 Kerameikos votive flower & pottery stall
    { x: -707.5, z: -791.5, ry:  2.38, sc: 0.96, tint: 0xd6c7ad },
  ];
  makeIM('r46:district-stall-frames', stallFrameGeo, timberMat, districtStalls);
  makeIM('r46:district-stall-canopies', stallCanopyGeo, canopyMat, districtStalls, [0xd9cbb2, 0xb6694a, 0xcba96e]);

  // 2. Carved Stone Water Troughs for Donkeys, Horses & Draft Oxen (stone basin + calm reflective water!)
  const troughStoneGeo = mergeGeometries([
    boxG(1.72, 0.24, 0.78, 0, 0.12, 0),
    boxG(1.72, 0.44, 0.12, 0, 0.46, -0.33),
    boxG(1.72, 0.44, 0.12, 0, 0.46,  0.33),
    boxG(0.12, 0.44, 0.56, -0.80, 0.46, 0),
    boxG(0.12, 0.44, 0.56,  0.80, 0.46, 0),
    boxG(1.80, 0.08, 0.86, 0, 0.69, 0),
  ], false);
  const troughWaterGeo = boxG(1.48, 0.04, 0.54, 0, 0.62, 0);
  const troughSpots = [
    { x: -435.5, z: -545.2, ry:  0.82, sc: 1.00 }, // 07 Panathenaic Way curb
    { x: -289.5, z: -381.2, ry: -0.58, sc: 1.00 }, // 11 Living Closeup
    { x: -337.2, z: -430.2, ry:  0.42, sc: 1.00 }, // 08 Agora Market
    { x: -525.8, z: -125.6, ry: -0.72, sc: 0.94 }, // 06 Melite Hillside
    { x:  142.8, z: -232.4, ry: -2.20, sc: 0.94 }, // 05 Kydathenaion
    { x: -708.8, z: -797.6, ry:  0.76, sc: 1.02 }, // 09 Kerameikos Ox-Station
  ];
  makeIM('r46:district-stone-troughs', troughStoneGeo, limestoneMat, troughSpots);
  makeIM('r46:district-trough-water', troughWaterGeo, troughWaterMat, troughSpots);

  // 3. Roadside Carved Pentelic Marble Herms (ZERO white egg-spheres! Topped by real CC0 `marble_bust_01.glb` busts on curbs!)
  const hermGeo = mergeGeometries([
    boxG(0.56, 0.18, 0.56, 0, 0.09, 0),       // stepped plinth
    boxG(0.32, 1.34, 0.28, 0, 0.85, 0),       // tapered marble shaft
    boxG(0.38, 0.07, 0.34, 0, 1.52, 0),       // carved cornice collar
    boxG(0.46, 0.11, 0.14, 0, 1.32, 0),       // classical side shoulder bosses
  ], false);
  const wreathGeo = nonIdx(new THREE.TorusGeometry(0.16, 0.032, 6, 12).translate(0, 1.14, 0.15));
  const hermSpots = [
    // Placed strictly on sidewalk curbs / house-corners — NEVER obstructing chariot lanes!
    { x: -438.2, z: -546.5, ry:  0.45, sc: 0.98 }, // 07 Panathenaic Way curb side (clear of Eridanos stream!)
    { x: -421.5, z: -535.5, ry:  2.35, sc: 0.98 }, // 07 Panathenaic Way east curb
    { x: -294.8, z: -386.8, ry:  0.95, sc: 0.96 }, // 11 Living Closeup edge
    { x: -330.2, z: -425.0, ry: -1.45, sc: 0.98 }, // 08 Agora Market corner
    { x: -514.2, z: -128.4, ry:  0.85, sc: 0.96 }, // 06 Melite house-side curb (moved OFF center of road!)
    { x:  146.5, z: -226.2, ry: -1.85, sc: 0.96 }, // 05 Kydathenaion sidewalk edge
    { x: -704.2, z: -790.5, ry:  0.82, sc: 0.98 }, // 09 Kerameikos roadside
  ];
  makeIM('r46:district-roadside-herms', hermGeo, pentelicMat, hermSpots);
  makeIM('r46:district-herm-wreaths', wreathGeo, wreathMat, hermSpots);
  const districtHermBusts = hermSpots.map((h) => ({
    x: h.x,
    y: propSurfaceY(h.x, h.z) + 1.54 * (h.sc || 1.0),
    z: h.z,
    ry: h.ry || 0,
    sc: 0.68 * (h.sc || 1.0),
  }));
  spawnPolyHavenProp(g, '/external_assets/pbr/models/props/marble_bust_01.glb', 'r47:district-herm-carved-busts', districtHermBusts, {
    castShadow: false,
    overrideMaterial: pentelicMat,
  });

  // 4. Wooden Amphora Display Racks (3 cradled Attic terracotta amphorae in slatted timber stand!)
  const rackWoodGeo = mergeGeometries([
    boxG(1.38, 0.07, 0.42, 0, 0.46, 0),
    boxG(0.08, 0.56, 0.42, -0.64, 0.28, 0),
    boxG(0.08, 0.56, 0.42,  0.64, 0.28, 0),
    boxG(1.36, 0.06, 0.06, 0, 0.18, -0.18),
    boxG(1.36, 0.06, 0.06, 0, 0.18,  0.18),
  ], false);
  const ampOne = buildAmphoraGeo();
  const rackAmpGeo = mergeGeometries([
    ampOne.clone().scale(0.82, 0.84, 0.82).translate(-0.42, 0.08, 0),
    ampOne.clone().scale(0.88, 0.90, 0.88).translate( 0.00, 0.08, 0),
    ampOne.clone().scale(0.80, 0.82, 0.80).translate( 0.42, 0.08, 0),
  ], false);
  const rackSpots = [
    { x: -433.6, z: -546.4, ry:  0.82, sc: 1.00 }, // 07 Panathenaic Way dry east curb
    { x: -286.8, z: -380.2, ry: -0.60, sc: 1.00 }, // 11 Living Closeup
    { x: -301.2, z: -383.2, ry:  0.65, sc: 0.98 }, // 11 Agora east lane
    { x: -335.0, z: -431.2, ry:  0.42, sc: 1.00 }, // 08 Agora Market
    { x: -527.2, z: -125.8, ry: -0.78, sc: 0.95 }, // 06 Melite
    { x:  141.5, z: -233.5, ry:  2.35, sc: 0.95 }, // 05 Kydathenaion
    { x: -708.0, z: -793.0, ry:  2.38, sc: 0.98 }, // 09 Kerameikos
  ];
  makeIM('r46:district-amphora-racks', rackWoodGeo, timberMat, rackSpots);
  makeIM('r46:district-racked-amphorae', rackAmpGeo, clayMat, rackSpots);

  // 5. Heaped Woven Produce Baskets (figs, olives, saffron bread, pomegranates!) + Bronze Lantern Stands
  const prodBaskGeo = buildWickerBasketGeo();
  const prodMoundGeo = nonIdx(new THREE.SphereGeometry(0.28, 9, 6).scale(1.0, 0.56, 1.0).translate(0, 0.52, 0));
  const prodMoundMat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.86, metalness: 0.0 });
  const prodSpots = [
    { x: -433.0, z: -545.6, ry: 0.4, sc: 0.92, tint: 0x5c6e32 }, // olives (dry curb)
    { x: -434.0, z: -546.0, ry: 1.2, sc: 0.88, tint: 0xb64a30 }, // pomegranates
    { x: -284.2, z: -378.8, ry: 0.7, sc: 0.96, tint: 0xc99c52 }, // flatbread
    { x: -285.1, z: -379.5, ry: 2.1, sc: 0.92, tint: 0x623f58 }, // figs
    { x: -298.4, z: -382.2, ry: 1.1, sc: 0.94, tint: 0x5c6e32 }, // olives
    { x: -334.2, z: -429.8, ry: 0.9, sc: 0.96, tint: 0xb64a30 }, // pomegranates
    { x: -341.8, z: -433.6, ry: 1.8, sc: 0.94, tint: 0xc99c52 }, // bread
    { x: -527.8, z: -126.8, ry: 0.5, sc: 0.90, tint: 0x623f58 }, // Melite figs
    { x:  140.8, z: -234.4, ry: 1.5, sc: 0.90, tint: 0xc99c52 }, // Kydathenaion bread
    { x: -707.2, z: -792.4, ry: 0.8, sc: 0.92, tint: 0xb64a30 }, // Kerameikos votive fruit
  ];
  makeIM('r46:district-produce-baskets', prodBaskGeo, wickerMat, prodSpots);
  makeIM('r46:district-produce-mounds', prodMoundGeo, prodMoundMat, prodSpots, [0x5c6e32, 0xb64a30, 0xc99c52, 0x623f58]);

  // Tall tripod bronze street lamp / lantern posts flanking district avenues
  const lampPostGeo = mergeGeometries([
    nonIdx(new THREE.CylinderGeometry(0.032, 0.048, 2.35, 6).translate(0, 1.18, 0)),
    boxG(0.46, 0.06, 0.06, 0.20, 2.28, 0),
    nonIdx(new THREE.CylinderGeometry(0.09, 0.07, 0.22, 8).translate(0.38, 2.08, 0)),
    nonIdx(new THREE.ConeGeometry(0.11, 0.09, 8).translate(0.38, 2.22, 0)),
  ], false);
  const lampSpots = [
    { x: -442.0, z: -547.2, ry:  0.82, sc: 1.0 },
    { x: -291.5, z: -385.0, ry: -0.65, sc: 1.0 },
    { x: -522.0, z: -129.0, ry: -0.70, sc: 0.96 },
    { x:  154.5, z: -224.0, ry:  2.30, sc: 0.96 },
    { x: -719.5, z: -803.0, ry:  0.78, sc: 1.0 },
  ];
  makeIM('r46:district-bronze-lanterns', lampPostGeo, bronzeMat, lampSpots);

  // 6. Populate ZERO-extra-draw-call CC0 Poly Haven doorstep pots, baskets, barrels & crates citywide!
  if (propPools) {
    const addPool = (pool, x, z, ry, sc = 0.95) => {
      if (pool) pool.push({ x, y: propSurfaceY(x, z), z, ry, sc });
    };
    // 11 Living Closeup
    addPool(propPools.wickerBasket1, -287.2, -383.8, 0.4, 1.00);
    addPool(propPools.wickerBasket2, -288.0, -385.5, 1.8, 0.96);
    addPool(propPools.woodenCrate1,  -284.8, -381.4, 0.9, 0.92);
    addPool(propPools.ceramicVase2,  -286.0, -384.2, 2.2, 0.96);
    addPool(propPools.barrels,       -284.4, -383.4, 0.5, 0.94);
    addPool(propPools.wickerBasket1, -301.0, -386.8, 1.1, 0.98);
    addPool(propPools.ceramicPot,    -303.6, -387.2, 0.6, 0.96);
    // 08 Classical Agora foreground
    addPool(propPools.wickerBasket1, -335.8, -430.8, 0.6, 1.00);
    addPool(propPools.wickerBasket2, -338.2, -433.8, 2.0, 0.96);
    addPool(propPools.ceramicVase2,  -340.5, -434.2, 1.4, 0.95);
    addPool(propPools.barrels,       -341.2, -436.4, 0.2, 0.92);
    // 07 Panathenaic Way (cleanly clear of Eridanos south embankment!)
    addPool(propPools.ceramicVase2,  -438.4, -548.2, 1.2, 0.96);
    addPool(propPools.wickerBasket1, -435.0, -547.8, 0.5, 0.96);
    addPool(propPools.barrels,       -433.8, -539.5, 0.8, 0.92);
    // 06 Melite Hillside doorsteps
    addPool(propPools.ceramicPot,    -519.2, -129.4, 0.8, 0.95);
    addPool(propPools.ceramicVase2,  -524.8, -126.2, 1.9, 0.92);
    addPool(propPools.wickerBasket2, -526.8, -124.2, 0.4, 0.94);
    addPool(propPools.woodenCrate1,  -529.4, -125.6, 1.3, 0.90);
    // 05 Kydathenaion doorsteps (curb-aligned for R48 [154,-220]->[110,-256]!)
    addPool(propPools.ceramicPot,     145.2, -231.0, 0.5, 0.95);
    addPool(propPools.ceramicVase2,   140.4, -234.8, 1.7, 0.94);
    addPool(propPools.wickerBasket1,  141.2, -234.2, 1.0, 0.96);
    addPool(propPools.ceramicPot,     202.2, -288.4, 2.1, 0.94);
    // 09 Kerameikos
    addPool(propPools.ceramicVase2,  -708.5, -792.8, 0.7, 0.98);
    addPool(propPools.wickerBasket2, -715.8, -802.8, 1.6, 0.94);
  }

  return g;
}

/**
 * R53 Living Atmosphere Magic:
 * 1) ONE lean GPU-animated InstancedMesh of 36 graceful Mediterranean swallows / rock doves soaring in
 *    wide sunlit thermal arcs 18–55m above Acropolis, Classical Agora, Street of the Tripods & Ilissos!
 *    - 14 tris/bird (504 tris total), 1 draw call, 4 vertex buffers (<= 8 WebGPU limit), valid UVs, castShadow=false.
 */
function buildSoaringMediterraneanBirds() {
  const BIRD_COUNT = 36;
  const rnd = mulberry32(4065301);

  // Sleek swept-wing Mediterranean swallow / rock-dove silhouette (nose +Z, wings ±X, arched gull profile, forked tail -Z)
  const verts = [];
  const uvs = [];
  const pushTri = (a, b, c) => {
    verts.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    uvs.push(
      (a[0] + 0.36) / 0.72, (a[2] + 0.26) / 0.48,
      (b[0] + 0.36) / 0.72, (b[2] + 0.26) / 0.48,
      (c[0] + 0.36) / 0.72, (c[2] + 0.26) / 0.48,
    );
  };
  const nose   = [ 0.000,  0.004,  0.200];
  const crown  = [ 0.000,  0.026,  0.045];
  const shL    = [-0.042,  0.010,  0.055];
  const shR    = [ 0.042,  0.010,  0.055];
  const hipL   = [-0.032,  0.006, -0.085];
  const hipR   = [ 0.032,  0.006, -0.085];
  const tailC  = [ 0.000,  0.008, -0.175];
  const tailL  = [-0.056,  0.014, -0.245];
  const tailR  = [ 0.056,  0.014, -0.245];
  const midFL  = [-0.165,  0.034,  0.072];
  const midBL  = [-0.150,  0.020, -0.068];
  const tipL   = [-0.345,  0.012, -0.048];
  const midFR  = [ 0.165,  0.034,  0.072];
  const midBR  = [ 0.150,  0.020, -0.068];
  const tipR   = [ 0.345,  0.012, -0.048];

  // Streamlined fuselage & forked swallow tail (6 tris)
  pushTri(nose, shL, crown);
  pushTri(nose, crown, shR);
  pushTri(crown, shL, hipL);
  pushTri(crown, hipR, shR);
  pushTri(crown, hipL, tailC);
  pushTri(crown, tailC, hipR);
  pushTri(hipL, tailL, tailC);
  pushTri(hipR, tailC, tailR);
  // Swept left & right arched wings (6 tris)
  pushTri(shL, midFL, midBL);
  pushTri(shL, midBL, hipL);
  pushTri(midFL, tipL, midBL);
  pushTri(shR, midBR, midFR);
  pushTri(shR, hipR, midBR);
  pushTri(midFR, midBR, tipR);

  const birdGeo = new THREE.BufferGeometry();
  birdGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  birdGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  birdGeo.computeVertexNormals();

  // 4 iconic sunlit thermal zones across Classical Athens (18–55m above local terrain!)
  const zones = [
    // Acropolis Summit & Parthenon (10 birds)
    { cx: -28,  cz: -18,  altMin: 24, altMax: 52, rMin: 20, rMax: 38, count: 6 },
    { cx: -88,  cz: -32,  altMin: 20, altMax: 44, rMin: 16, rMax: 30, count: 4 },
    // Classical Agora & Hephaisteion (10 birds)
    { cx: -348, cz: -448, altMin: 20, altMax: 46, rMin: 18, rMax: 34, count: 6 },
    { cx: -366, cz: -484, altMin: 19, altMax: 38, rMin: 15, rMax: 28, count: 4 },
    // Street of the Tripods & Theatre of Dionysus (10 birds)
    { cx: 214,  cz: 34,   altMin: 19, altMax: 42, rMin: 15, rMax: 28, count: 5 },
    { cx: 96,   cz: 118,  altMin: 22, altMax: 48, rMin: 18, rMax: 34, count: 5 },
    // Ilissos River Valley & Olympieion (6 birds)
    { cx: 312,  cz: 220,  altMin: 22, altMax: 54, rMin: 20, rMax: 38, count: 6 },
  ];

  const orbitArr = new Float32Array(BIRD_COUNT * 4);
  const orbitAttr = new THREE.InstancedBufferAttribute(orbitArr, 4);
  const aOrbit = instancedBufferAttribute(orbitAttr);

  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.78,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  mat.name = 'athens-soaring-mediterranean-birds-tsl';

  const gp = positionGeometry;
  const orbitR = aOrbit.x;
  const angSpeed = aOrbit.y;
  const phase = aOrbit.z;
  const flapFreq = aOrbit.w;

  const ang = time.mul(angSpeed).add(phase);
  const dir = step(float(0.0), angSpeed).mul(2.0).sub(1.0); // +1 or -1 orbital direction
  // Graceful intermittent Mediterranean glide & wingbeat cadence
  const glideEnv = smoothstep(0.18, 0.72, sin(time.mul(0.76).add(phase.mul(2.7))).mul(0.5).add(0.5));
  const wingDist = abs(gp.x);
  const flapAmp = float(0.16).add(glideEnv.mul(0.56));
  const flapY = sin(time.mul(flapFreq).add(phase.mul(3.1)).sub(wingDist.mul(3.8))).mul(wingDist).mul(flapAmp);
  const bankY = gp.x.mul(dir).mul(0.24);
  const ly = gp.y.add(flapY).add(bankY);

  // Align nose (+Z) strictly tangent to circular thermal orbit
  const fx = sin(ang).negate().mul(dir);
  const fz = cos(ang).mul(dir);
  const rx = fz;
  const rz = fx.negate();
  const wx = gp.x.mul(rx).add(gp.z.mul(fx));
  const wz = gp.x.mul(rz).add(gp.z.mul(fz));

  const sc = float(0.92).add(fract(phase.mul(5.17)).mul(0.34));
  const ox = cos(ang).mul(orbitR);
  const oz = sin(ang).mul(orbitR);
  const oy = sin(ang.mul(2.0).add(phase)).mul(2.2);

  // instanceMatrix is pure translation (cx, cy, cz), so positionLocal - positionGeometry === exact orbit center!
  const center = positionLocal.sub(gp);
  mat.positionNode = center.add(vec3(ox.add(wx.mul(sc)), oy.add(ly.mul(sc)), oz.add(wz.mul(sc))));

  // Subtle Mediterranean swift/rock-dove plumage (dark slate upper wings + warm sunlit cream-taupe underside)
  const wn = normalWorldGeometry;
  const isUpper = smoothstep(-0.15, 0.25, wn.y);
  const wingTipDark = smoothstep(0.12, 0.34, wingDist);
  const upperCol = mix(color(0x464c56), color(0x282c34), wingTipDark);
  const underCol = mix(color(0xc2b8a6), color(0x8e867a), wingTipDark);
  const sunCatch = clamp(dot(wn, SKY_UNIFORMS.sunDir).mul(0.5).add(0.5), 0.0, 1.0);
  mat.colorNode = mix(underCol, upperCol, isUpper).mul(float(0.84).add(sunCatch.mul(0.26)));

  const im = new THREE.InstancedMesh(birdGeo, mat, BIRD_COUNT);
  im.name = 'athens-living:soaring-mediterranean-birds';
  im.castShadow = false;
  im.userData.castShadow = false;
  im.receiveShadow = false;
  im.frustumCulled = false;

  const d = new THREE.Object3D();
  let idx = 0;
  for (const z of zones) {
    for (let k = 0; k < z.count && idx < BIRD_COUNT; k++) {
      const cx = z.cx + (rnd() - 0.5) * 22.0;
      const cz = z.cz + (rnd() - 0.5) * 22.0;
      const gy = heightAt(cx, cz);
      const cy = gy + z.altMin + rnd() * (z.altMax - z.altMin);
      d.position.set(cx, cy, cz);
      d.rotation.set(0, 0, 0);
      d.scale.set(1, 1, 1);
      d.updateMatrix();
      im.setMatrixAt(idx, d.matrix);

      const orbitRVal = z.rMin + rnd() * (z.rMax - z.rMin);
      const signDir = rnd() < 0.5 ? 1.0 : -1.0;
      const spdVal = (0.14 + rnd() * 0.14) * signDir;
      const phVal = rnd() * Math.PI * 2;
      const flapVal = 4.6 + rnd() * 2.8;
      orbitArr[idx * 4 + 0] = orbitRVal;
      orbitArr[idx * 4 + 1] = spdVal;
      orbitArr[idx * 4 + 2] = phVal;
      orbitArr[idx * 4 + 3] = flapVal;
      idx++;
    }
  }
  im.instanceMatrix.needsUpdate = true;
  orbitAttr.needsUpdate = true;
  im.computeBoundingSphere();
  return im;
}

/**
 * R53 Living Atmosphere Magic:
 * 2) ONE whisper-subtle GPU-animated TSL golden sunlit dust-mote cloud (~180 tiny warm golden specks)
 *    drifting lazily in sun-raked corridors along Street of the Tripods & Classical Agora!
 *    - Smooth translucent glow fading completely beyond 22m, 1 draw call, 4 vertex buffers (<= 8), castShadow=false.
 */
function buildGoldenSunlitDustMotes() {
  const MOTE_COUNT = 180;
  const rnd = mulberry32(4065302);

  // Two tiny crossed quads (4 tris/mote = 720 tris total) so motes catch sunlight cleanly from any angle
  const hs = 0.019;
  const q1 = quadG([-hs, -hs, 0], [hs, -hs, 0], [hs, hs, 0], [-hs, hs, 0], [0, 0], [1, 0], [1, 1], [0, 1]);
  const q2 = quadG([0, -hs, -hs], [0, -hs, hs], [0, hs, hs], [0, hs, -hs], [0, 0], [1, 0], [1, 1], [0, 1]);
  const moteGeo = mergeGeometries([q1, q2], false);

  const seedArr = new Float32Array(MOTE_COUNT * 4);
  const seedAttr = new THREE.InstancedBufferAttribute(seedArr, 4);
  const aSeed = instancedBufferAttribute(seedAttr);

  const mat = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  mat.name = 'athens-sunlit-dust-motes-tsl';

  const ampX = aSeed.x;
  const ampY = aSeed.y;
  const ph = aSeed.z;
  const spd = aSeed.w;

  // Lazy sunlit Mediterranean air-current drift (pure GPU vertex displacement!)
  const driftX = sin(time.mul(spd).add(ph)).mul(ampX).add(cos(time.mul(spd.mul(0.47)).add(ph.mul(1.9))).mul(0.16));
  const driftY = sin(time.mul(spd.mul(0.71)).add(ph.mul(2.3))).mul(ampY);
  const driftZ = cos(time.mul(spd.mul(0.83)).add(ph.mul(1.4))).mul(ampX);
  mat.positionNode = positionLocal.add(vec3(driftX, driftY, driftZ));

  const du = uv().x.sub(0.5).mul(2.0);
  const dv = uv().y.sub(0.5).mul(2.0);
  const r2 = du.mul(du).add(dv.mul(dv));
  const disc = exp(r2.mul(-5.8)).mul(float(1.0).sub(smoothstep(0.15, 1.0, r2)));

  // Smooth distance fade: whisper-subtle up close, fading completely beyond 22m (and fading < 1.1m from camera eye!)
  const camDist = length(cameraPosition.sub(positionWorld));
  const farFade = float(1.0).sub(smoothstep(13.0, 22.0, camDist));
  const nearFade = smoothstep(0.95, 2.25, camDist);
  const shimmer = sin(time.mul(1.85).add(ph.mul(5.3))).mul(0.28).add(0.72);

  mat.colorNode = color(0xffe3a4).mul(float(1.15).mul(shimmer));
  mat.opacityNode = clamp(disc.mul(shimmer).mul(farFade).mul(nearFade).mul(0.24), 0.0, 0.26);

  const im = new THREE.InstancedMesh(moteGeo, mat, MOTE_COUNT);
  im.name = 'athens-living:golden-sunlit-dust-motes';
  im.castShadow = false;
  im.userData.castShadow = false;
  im.receiveShadow = false;

  const d = new THREE.Object3D();
  // 85 motes in sun-raked Street of the Tripods corridor + 95 motes in Classical Agora sunlit market & Stoa lanes
  for (let i = 0; i < MOTE_COUNT; i++) {
    let x, z, hMin, hMax;
    if (i < 85) {
      // Street of the Tripods (Lysikrates Monument, Nikias lane & sunlit stone avenue)
      x = 214.0 + rnd() * 18.0;
      z = -16.0 + rnd() * 82.0;
      hMin = 0.85;
      hMax = 4.6;
    } else {
      // Classical Agora (Plethousa market stalls, Altar of 12 Gods & Stoa of Zeus colonnade sunbeams)
      x = -390.0 + rnd() * 54.0;
      z = -504.0 + rnd() * 72.0;
      hMin = 0.90;
      hMax = 5.1;
    }
    const y = propSurfaceY(x, z) + hMin + rnd() * (hMax - hMin);
    const sc = 0.72 + rnd() * 0.68;
    d.position.set(x, y, z);
    d.rotation.set(rnd() * 0.4, rnd() * Math.PI * 2, rnd() * 0.4);
    d.scale.setScalar(sc);
    d.updateMatrix();
    im.setMatrixAt(i, d.matrix);

    seedArr[i * 4 + 0] = 0.24 + rnd() * 0.36; // horizontal drift amp (m)
    seedArr[i * 4 + 1] = 0.14 + rnd() * 0.24; // vertical drift amp (m)
    seedArr[i * 4 + 2] = rnd() * Math.PI * 2; // phase
    seedArr[i * 4 + 3] = 0.26 + rnd() * 0.32; // gentle drift speed
  }
  im.instanceMatrix.needsUpdate = true;
  seedAttr.needsUpdate = true;
  im.computeBoundingSphere();
  if (im.boundingSphere) im.boundingSphere.radius += 2.5;
  im.frustumCulled = true;
  return im;
}

export function buildAthensLivingProps(roads) {
  const root = new THREE.Group();
  root.name = 'athens-406bce-living-props';
  const propPools = {
    tables: [],
    tables2: [],
    barrels: [],
    barrels2: [],
    antiqueVases: [],
    smallVases: [],
    ceramicVase2: [],
    ceramicVase3: [],
    ceramicVase4: [],
    ceramicPot: [],
    jugs: [],
    brassPots: [],
    brassVases: [],
    brassVase2: [],
    cheeseBoxes: [],
    chairs: [],
    wickerBasket1: [],
    wickerBasket2: [],
    woodenCrate1: [],
    woodenCrate2: [],
    woodenBucket1: [],
    woodenStool1: [],
  };
  root.add(buildAgoraMarketStalls(propPools));
  root.add(buildGateStablesAndCarts(propPools));
  root.add(buildVotivesHermsAndAltars());
  root.add(buildWeatheredPavingAndPebbles());
  root.add(buildUrbanCivicProps());
  root.add(buildAgoraPlazaEdgeAndSanctuaryProps(propPools));
  root.add(buildIconicCivicAndSacredLandmarks());
  root.add(buildDionysianSanctuaryOverhaul(propPools));
  root.add(buildPeripatosSouthSlopeShrinesAndPergolas(propPools));
  root.add(buildStreetLifeOvensTroughsAndWares(propPools));
  const ground = roads ? tripodsGround(roads) : propSurfaceY;
  root.userData.tripodsGround = ground;
  root.add(buildStreetOfTheTripodsHeroDressing(propPools, ground));
  root.add(buildKerameikosGardensVineyardsAndKilns(propPools));
  root.add(buildAgoraLushFlowerStallAndPlanters(propPools));
  root.add(buildAgoraCraftSacksBasinsAndCurbs());
  const animalBatches = [];
  root.userData._animalWalkableY = null;
  root.userData.regroundAnimals = (sampleY) => {
    root.userData._animalWalkableY = sampleY;
    const d = new THREE.Object3D();
    for (let bi = 0; bi < animalBatches.length; bi++) {
      const { im, instances } = animalBatches[bi];
      for (let i = 0; i < instances.length; i++) {
        const it = instances[i];
        const baseWalkY = animalBase(it,sampleY,.42);
        it.syncContact?.(baseWalkY);
        d.position.set(it.x, baseWalkY, it.z);
        d.rotation.set(it.rx || 0, it.yaw || 0, it.rz || 0);
        d.scale.setScalar(it.sc || 1.0);
        d.updateMatrix();
        im.setMatrixAt(i, d.matrix);
      }
      im.instanceMatrix.needsUpdate = true;
      im.computeBoundingSphere();
    }
  };
  root.add(buildTripodsAndAgoraAnimalsAndStreetClutter(propPools, root, animalBatches, ground));
  root.add(buildV4AgoraMarketFloorClutter(propPools));
  root.add(buildHearthAndKilnSmokeWisps());
  root.add(buildR33LaundryLinesAndHangingLamps());
  root.add(buildR38TripodsAndAgoraLife(propPools,ground));
  root.add(buildCitywideDistrictStreetDressing(propPools));
  root.add(buildSoaringMediterraneanBirds());
  root.add(buildGoldenSunlitDustMotes());

  // Spawn 100% AUTHENTIC 406 BCE CC0 Poly Haven 3D Props (ZERO modern hazmat drums, ZERO Victorian porcelain, ZERO stenciled boxes!)
  const atticRedFigureMat = createAtticPaintedPotteryMaterial({ style: 'red-figure', height: 0.82 });
  const atticBlackFigureMat = createAtticPaintedPotteryMaterial({ style: 'black-figure', height: 0.78 });
  const atticClayMat = marbleMaterial({ variant: 'terracotta', tint: 0xc2774f });
  const brassVesselMat = bronzeMaterial();

  // Authentic rustic timber tables, Greek X-frame folding stools (diphros), plain slatted crates, wicker baskets & real iron-hooped oak wine barrels!
  spawnPolyHavenProp(root, '/external_assets/pbr/models/props/WoodenTable_01.glb', 'polyhaven-wooden-tables', propPools.tables, { castShadow: false, roughness: 0.84 });
  spawnPolyHavenProp(root, '/external_assets/pbr/models/props/wooden_table_02.glb', 'polyhaven-wooden-tables-02', propPools.tables2, { castShadow: false, roughness: 0.85 });
  spawnPolyHavenProp(root, '/external_assets/pbr/models/props/folding_wooden_stool.glb', 'polyhaven-diphros-stools', propPools.chairs, { castShadow: false, roughness: 0.85 });
  spawnPolyHavenProp(root, '/external_assets/pbr/models/props/wooden_crate_01.glb', 'polyhaven-wooden-crates-all', [...propPools.cheeseBoxes, ...propPools.woodenCrate1, ...propPools.woodenCrate2], { castShadow: false, roughness: 0.86 });
  spawnPolyHavenProp(root, '/external_assets/pbr/models/props/wine_barrel_01.glb', 'polyhaven-oak-wine-barrels', [...propPools.barrels, ...propPools.barrels2], { castShadow: false, roughness: 0.84, overrideMaterial: createOakBarrelMaterial() });
  // Round 49: Solid watertight 16-seg Classical Greek woven wicker baskets (replaces openwork rib-cage GLB ghost baskets citywide!)
  const sharedWickerMat = createWickerMaterial();
  const spawnSolidBaskets = (name, instances, rScale, hScale) => {
    if (!instances || !instances.length) return;
    const geo = buildWickerBasketGeo(rScale, hScale);
    const im = new THREE.InstancedMesh(geo, sharedWickerMat, instances.length);
    im.name = name;
    im.castShadow = false;
    im.userData.castShadow = false;
    im.receiveShadow = true;
    const bd = new THREE.Object3D();
    for (let i = 0; i < instances.length; i++) {
      const it = instances[i];
      bd.position.set(it.x, it.y, it.z);
      bd.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0);
      bd.scale.set(it.sx ?? it.sc ?? 1, it.sy ?? it.sc ?? 1, it.sz ?? it.sc ?? 1);
      bd.updateMatrix();
      im.setMatrixAt(i, bd.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    im.frustumCulled = true;
    root.add(im);
  };
  spawnSolidBaskets('athens-wicker-baskets-tall', propPools.wickerBasket1, 0.88, 0.92);
  spawnSolidBaskets('athens-wicker-baskets-wide', propPools.wickerBasket2, 1.06, 0.56);
  spawnPolyHavenProp(root, '/external_assets/pbr/models/props/wooden_bucket_01.glb', 'polyhaven-wooden-buckets-01', propPools.woodenBucket1, { castShadow: false, roughness: 0.84 });
  spawnPolyHavenProp(root, '/external_assets/pbr/models/props/wooden_stool_01.glb', 'polyhaven-wooden-stools-01', propPools.woodenStool1, { castShadow: false, roughness: 0.84 });

  // Authentic Attic Terracotta, Red-Figure & Black-Figure Pottery (ZERO Chinese porcelain or modern white square vases!)
  spawnPolyHavenProp(root, '/external_assets/pbr/models/props/ceramic_vase_02.glb', 'polyhaven-attic-red-figure-vases', [...propPools.antiqueVases, ...propPools.ceramicVase3], { castShadow: false, overrideMaterial: atticRedFigureMat });
  spawnPolyHavenProp(root, '/external_assets/pbr/models/props/ceramic_vase_02.glb', 'polyhaven-attic-black-figure-vases', propPools.ceramicVase2, { castShadow: false, overrideMaterial: atticBlackFigureMat });
  spawnPolyHavenProp(root, '/external_assets/pbr/models/props/planter_pot_clay.glb', 'polyhaven-attic-clay-pots', [...propPools.smallVases, ...propPools.ceramicVase4], { castShadow: false, roughness: 0.82 });
  spawnPolyHavenProp(root, '/external_assets/pbr/models/props/ceramic_pot.glb', 'polyhaven-terracotta-cooking-pots', propPools.ceramicPot, { castShadow: false, overrideMaterial: atticClayMat });

  // Round 44 [11]: Lightweight low-profile ground dressing (limestone kerb chips, curved terracotta potsherds &
  // tipped woven basket rim) breaking up the bare bottom-left foreground earth strip (`x~18..55%, y~86..98%`,
  // strictly castShadow = false and < 320 tris -> 0ms V4 GPU impact!).
  // (Removed crude geometric `r44:agora-fg-stone-chips` & `r44:agora-fg-potsherds` scattered bricks in P08!)

  // Gleaming hammered bronze/copper oinochoe pitchers & brass vessels (raised roughness 0.42->0.56 to prevent specular bloom orbs!)
  spawnPolyHavenProp(root, '/external_assets/pbr/models/props/brass_vase_04.glb', 'polyhaven-bronze-oinochoai', propPools.jugs, { castShadow: false, roughness: 0.56 });
  spawnPolyHavenProp(root, '/external_assets/pbr/models/props/brass_pot_01.glb', 'polyhaven-brass-pots', propPools.brassPots, { castShadow: false, overrideMaterial: brassVesselMat });
  spawnPolyHavenProp(root, '/external_assets/pbr/models/props/brass_vase_01.glb', 'polyhaven-brass-vases', propPools.brassVases, { castShadow: false, overrideMaterial: brassVesselMat });
  spawnPolyHavenProp(root, '/external_assets/pbr/models/props/brass_vase_02.glb', 'polyhaven-brass-vases-02', propPools.brassVase2, { castShadow: false, overrideMaterial: brassVesselMat });

  // Round 54: Partition heavy synchronous citywide prop InstancedMeshes (totalTris >= 35k) into a 3×3 spatial grid
  // with tight boundingSpheres + frustumCulled = true + userData.streetDetailMaxDist = 155 (swallows & dust motes untouched!).
  {
    const syncInstanced = [];
    root.traverse((o) => {
      if (o.isInstancedMesh && o.geometry && o.count > 0) syncInstanced.push(o);
    });
    let splitCount = 0;
    let cellsCreated = 0;
    for (const im of syncInstanced) {
      const cells = partitionPropInstancedMesh(im.parent || root, im, { gridN: 3, minTotalTris: 12000, streetDetailMaxDist: 135 });
      if (cells.length > 1) {
        splitCount++;
        cellsCreated += cells.length;
      }
    }
    if (splitCount > 0) {
      console.log(`[props] partitioned ${splitCount} heavy sync InstancedMeshes into ${cellsCreated} 3x3 spatial cells (streetDetailMaxDist=135m)`);
    }
  }

  // Lock userData.castShadow = false on all non-shadow-casting props & guarantee valid `uv` on every prop geometry!
  const uvSeen = new Set();
  root.traverse((o) => {
    if (!(o.isMesh || o.isInstancedMesh)) return;
    if (!o.castShadow) o.userData.castShadow = false;
    const geo = o.geometry;
    if (geo && !geo.attributes.uv && geo.attributes.position && !uvSeen.has(geo.uuid)) {
      uvSeen.add(geo.uuid);
      const pos = geo.attributes.position;
      const uvArr = new Float32Array(pos.count * 2);
      for (let i = 0; i < pos.count; i++) {
        uvArr[i * 2]     = (pos.getX(i) + pos.getZ(i)) * 0.5;
        uvArr[i * 2 + 1] = pos.getY(i) * 0.5;
      }
      geo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
    }
  });

  return root;
}
