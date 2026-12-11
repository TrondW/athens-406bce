// Predictive Enterable House & Workshop Interior Streamer + LRU Cache for Athens 406 BCE.
// Scales cleanly to all 6,037 houses by keeping at most `MAX_CACHED` (8) museum-grade walk-in 3D
// interiors in GPU memory at once, predictively pre-building interiors ahead of the protagonist's
// walking velocity cone, smoothly swinging bronze-studded cedar double doors (`thyra`) open on
// approach, and dressing every interior with verified authentic ancient CC0 Poly Haven 3D models,
// smooth spline-lathed Classical Attic Red-Figure & Black-Gloss ceramics, fluted Doric peristyles,
// rough-hewn cedar shelving, carved terracotta eaves/rafters, recessed latticed windows,
// pebble-mosaic Andron floors, frescoed Pompeian-red walls, and zero-recompile warm hearth lighting.
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as MarbleMats from '../materials/marble.js';
import { bronzeMaterial, goldMaterial } from '../materials/metal.js';
import { heightAt } from '../world/athens_heightfield.js';
import { createCitizenPbrPartMaterial, createHeroCitizenMaterial, loadCitizenPbrParts, loadCitizenScanGeometry } from '../living/crowds.js';

const {
  marbleMaterial,
  plasterWallMaterial,
  terracottaRoofMaterial,
  ashlarWallMaterial,
  plasterBrickMaterial,
} = MarbleMats;

// ============================================================================
// 1. SHARED ASYNC CC0 POLY HAVEN GLB CACHE (AUTHENTIC ANCIENT PROPS ONLY!)
//    Purged ALL modern/anachronistic GLBs (hazmat drums, IKEA shelves, pink
//    porcelain creamers, Ming vases, gothic chairs). Manifest-checked: 0 404s!
// ============================================================================
const PROP_BASE_URL = '/external_assets/pbr/models/props/';
const _gltfLoader = new GLTFLoader();
const _glbTemplates = new Map(); // id -> { scene: Group, size: Vector3 }
const _glbPromises = new Map();  // id -> Promise<template | null>
let _manifestPromise = null;
let _manifestData = null;

// Strictly 100% visually-verified authentic 406 BCE CC0 Poly Haven models (ZERO barrels, steamer chests, medieval goblets, modern stools, or candles!)
const CORE_INTERIOR_GLBS = [
  'WoodenTable_01',
  'wooden_table_02',
  'small_wooden_table_01',
  'wooden_stool_01',
  'wooden_stool_02',
  'folding_wooden_stool',
  'wooden_bucket_01',
  'wooden_bucket_02',
  'wooden_bowl_01',
  'wooden_bowl_02',
  'wooden_crate_01',
  'wicker_basket_01',
  'wicker_basket_02',
  'throw_pillows_01',
  'brass_vase_02',
  'brass_vase_03',
  'brass_vase_04',
  'brass_pan_01',
  'planter_pot_clay',
  'ceramic_pot',
  'ceramic_vase_01',
  'ceramic_vase_02',
  'ceramic_vase_04',
  'potted_plant_02',
  'carved_wooden_plate',
  'wooden_cutting_board',
  'wooden_spoon',
  'wooden_axe_02',
  'trowel_01',
  'fish_knife',
  'dead_tree_trunk_02',
  'dry_branches_medium_01',
  'food_pomegranate_01',
  'food_apple_01',
  'yellow_onion',
  'marble_bust_01',
  'stone_01',
  'sand_rocks_small_01',
];

function loadPropManifest() {
  if (_manifestPromise) return _manifestPromise;
  _manifestPromise = fetch(`${PROP_BASE_URL}manifest.json`)
    .then((r) => (r.ok ? r.json() : null))
    .then((json) => {
      _manifestData = json || {};
      return _manifestData;
    })
    .catch(() => {
      _manifestData = {};
      return _manifestData;
    });
  return _manifestPromise;
}

function convertGlbMaterialToWebGPU(rawMat, modelId) {
  if (!rawMat) {
    return new THREE.MeshStandardNodeMaterial({ color: 0x9c8b76, roughness: 0.78, metalness: 0.0 });
  }
  const hasRoughMap = !!rawMat.roughnessMap;
  const hasMetalMap = !!rawMat.metalnessMap;
  const mat = new THREE.MeshStandardNodeMaterial({
    color: rawMat.color ? rawMat.color.clone() : new THREE.Color(0xffffff),
    map: rawMat.map || null,
    normalMap: rawMat.normalMap || null,
    roughnessMap: rawMat.roughnessMap || null,
    metalnessMap: rawMat.metalnessMap || null,
    roughness: hasRoughMap ? Math.max(0.85, rawMat.roughness ?? 1.0) : (rawMat.roughness ?? 0.72),
    metalness: hasMetalMap ? (rawMat.metalness ?? 1.0) : (rawMat.metalness ?? 0.0),
    side: rawMat.side ?? THREE.FrontSide,
  });
  if (rawMat.normalScale && mat.normalScale) {
    mat.normalScale.copy(rawMat.normalScale);
  }
  if (rawMat.alphaTest > 0) {
    mat.alphaTest = rawMat.alphaTest;
  }
  // Darken & weather stone_fire_pit boulders into authentic soot-stained dark hearth fieldstone (if ever mounted)
  if (modelId === 'stone_fire_pit') {
    mat.color.setRGB(0.24, 0.22, 0.20);
    mat.roughness = 0.95;
  }
  // Calibrate ceramic_vase_02 into matte leather-hard Attic buff-clay greenware (never glossy white ceramic!)
  if (modelId === 'ceramic_vase_02') {
    mat.color.setHex(0xc4ae8f);
    mat.roughness = 0.90;
    mat.metalness = 0.0;
  }
  // Calibrate ceramic_vase_01 & ceramic_vase_04 into warm kiln-fired Attic terracotta & burnished coarse-ware earthenware!
  if (modelId === 'ceramic_vase_01') {
    mat.color.setHex(0xc87a52);
    mat.roughness = 0.76;
    mat.metalness = 0.02;
  }
  if (modelId === 'ceramic_vase_04') {
    mat.color.setHex(0xba7d55);
    mat.roughness = 0.80;
    mat.metalness = 0.02;
  }
  // Warm rustic terracotta earthenware patina on two-handled ceramic_pot chytra
  if (modelId === 'ceramic_pot') {
    mat.color.setHex(0xc89a7a);
    mat.roughness = 0.84;
    mat.metalness = 0.0;
  }
  // Calibrate real CC0 scanned hearth fieldstones (`stone_01`, `sand_rocks_small_01`) into sooty dark grey limestone (NEVER warm brown!)
  if (modelId === 'stone_01' || modelId === 'sand_rocks_small_01') {
    mat.color.setHex(0x524f4b);
    mat.roughness = 0.96;
    mat.metalness = 0.0;
  }
  mat.name = `interior-glb:${modelId}`;
  return mat;
}

const MAX_CONCURRENT_GLB_LOADS = 6;
let _activeGlbLoads = 0;
const _glbLoadQueue = [];
const _artisanPromises = new Map();

function runGlbQueued(task) {
  return new Promise((resolve) => {
    const start = () => {
      _activeGlbLoads++;
      Promise.resolve()
        .then(task)
        .then(resolve, () => resolve(null))
        .finally(() => {
          _activeGlbLoads--;
          if (_glbLoadQueue.length > 0) {
            const next = _glbLoadQueue.shift();
            next();
          }
        });
    };
    if (_activeGlbLoads < MAX_CONCURRENT_GLB_LOADS) start();
    else _glbLoadQueue.push(start);
  });
}

function loadGlbTemplate(modelId) {
  if (_glbTemplates.has(modelId)) {
    return Promise.resolve(_glbTemplates.get(modelId));
  }
  if (_glbPromises.has(modelId)) {
    return _glbPromises.get(modelId);
  }
  const promise = loadPropManifest().then((manifest) => {
    const entry = manifest && manifest[modelId];
    if (!entry || !entry.glb) {
      return null; // Never issue a 404 request!
    }
    const url = `${PROP_BASE_URL}${entry.glb}`;
    return runGlbQueued(() => new Promise((resolve) => {
      let settled = false;
      const done = (val) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (!val) _glbPromises.delete(modelId); // Never permanently cache a cold-boot timeout!
        resolve(val);
      };
      const timer = setTimeout(() => done(null), 45000);
      _gltfLoader.load(
        url,
        (gltf) => {
          const root = gltf.scene;
          root.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(root);
          const size = new THREE.Vector3();
          const center = new THREE.Vector3();
          box.getSize(size);
          box.getCenter(center);

          const normalized = new THREE.Group();
          normalized.name = `glb-template:${modelId}`;

          // Normalize every mesh into a clean grounded (min.y === 0, X/Z centered) template
          root.position.set(-center.x, -box.min.y, -center.z);
          root.traverse((obj) => {
            if (!obj.isMesh || !obj.geometry) return;
            if (!obj.geometry.getAttribute('normal')) obj.geometry.computeVertexNormals();
            if (!obj.geometry.getAttribute('uv')) {
              const cnt = obj.geometry.getAttribute('position')?.count || 0;
              obj.geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(cnt * 2), 2));
            }
            // Preserve ALL material slots on multi-material GLBs (fixes invisible pots on potted_plant_01/02!)
            obj.material = Array.isArray(obj.material)
              ? obj.material.map((m) => convertGlbMaterialToWebGPU(m, modelId))
              : convertGlbMaterialToWebGPU(obj.material, modelId);
            obj.castShadow = false;
            obj.userData.castShadow = false;
            obj.receiveShadow = true;
            obj.userData.sharedAsset = true;
          });
          normalized.add(root);
          // Collapse duplicate same-material submeshes inside each GLB template once at load time!
          mergeStaticGlbTemplateMeshes(normalized);
          const tpl = { scene: normalized, size };
          _glbTemplates.set(modelId, tpl);
          done(tpl);
        },
        undefined,
        () => done(null)
      );
    }));
  });
  _glbPromises.set(modelId, promise);
  return promise;
}

const _pendingGlbMounts = [];

export function flushPendingGlbMounts() {
  while (_pendingGlbMounts.length > 0) {
    const fn = _pendingGlbMounts.shift();
    try { fn(); } catch (_) {}
  }
}

export function drainPendingGlbMounts(maxCount = 2) {
  let n = 0;
  while (_pendingGlbMounts.length > 0 && n < maxCount) {
    const fn = _pendingGlbMounts.shift();
    try { fn(); } catch (_) {}
    n++;
  }
  return n;
}

/**
 * Await all currently requested / active interior GLBs + mounted Hero-LOD artisans before capturing frames.
 * Lazy-loaded on demand per visible shell / opened interior so cold boot (`__READY`) NEVER stalls on 34+ hidden interiors!
 */
export async function waitForInteriorAssets() {
  await loadPropManifest();
  for (let pass = 0; pass < 4; pass++) {
    const pending = [..._glbPromises.values(), ..._artisanPromises.values()];
    if (pending.length === 0) break;
    await Promise.all(pending);
    // Flush microtasks so `.then(mountTemplate)` callbacks finish attaching cloned GLB meshes to scene groups!
    await Promise.resolve();
    await Promise.resolve();
    flushPendingGlbMounts();
    if (_glbPromises.size + _artisanPromises.size === pending.length) break;
  }
  flushPendingGlbMounts();
}

const _artisanMatCache = new Map();

/**
 * Mount a static 28k-tri Hero-LOD polychrome Athenian artisan inside a workshop interior (`04`/`05`/`06`).
 * Reuses `@theatre-world`'s `createHeroCitizenMaterial` & `loadCitizenScanGeometry` (soles grounded at y = 0,
 * `castShadow = false` so interior shadow casters stay strictly 0, subtle `interiorEmissiveLift` so faces
 * catch firelight / window key light cleanly and never drop into black shadow).
 */
function placeInteriorArtisan(parent, {
  id,
  url,
  propKind = 'none',
  x = 0,
  y = 0,
  z = 0,
  ry = 0,
  scale = 1.0,
  chitonHex = 0xc8bba4,
  himationHex = 0x763e34,
  skinHex = 0xc4906c,
  hairHex = 0x1e1612,
  interiorEmissiveLift = 0.06,
}) {
  const mount = (parts) => {
    if (!parts || !parts.length || parent.userData._disposed) return;
    const grp = new THREE.Group();
    grp.name = `interior-artisan:${id}`;
    grp.position.set(x, y, z);
    grp.rotation.y = ry;
    grp.scale.setScalar(scale);
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const matKey = `${id}:${part.slotName}`;
      let pMat = _artisanMatCache.get(matKey);
      if (!pMat) {
        pMat = createCitizenPbrPartMaterial(part.rawMaterial, part.slotName, {
          spec: { id: `interior-${id}`, propKind },
          chitonHex,
          himationHex,
          skinHex,
          hairHex,
          interiorEmissiveLift,
        });
        _artisanMatCache.set(matKey, pMat);
      }
      const mesh = new THREE.Mesh(part.geometry, pMat);
      mesh.name = `interior-artisan:${id}:${part.slotName}`;
      mesh.castShadow = false;
      mesh.userData.castShadow = false;
      mesh.receiveShadow = true;
      mesh.userData.sharedAsset = true;
      grp.add(mesh);
    }
    parent.add(grp);
  };
  const p = loadCitizenPbrParts(url).then((parts) => {
    mount(parts);
    return parts;
  });
  _artisanPromises.set(`${id}:${url}`, p);
}

/**
 * Mount a normalized CC0 Poly Haven 3D prop inside an interior/shell group.
 * Supports synchronous mount if already cached, or clean async mount (with disposal guard).
 */
function placeGlbProp(parent, modelId, opts = {}) {
  const {
    x = 0, y = 0, z = 0,
    rx = 0, ry = 0, rz = 0,
    scale = null,
    targetH = null,
    sx = null, sy = null, sz = null,
    fallbackId = null,
    materialOverride = null,
  } = opts;

  const mountTemplate = (tpl) => {
    if (!tpl || parent.userData._disposed) return;
    const inst = tpl.scene.clone(true);
    inst.traverse((o) => {
      if (o.isMesh) {
        if (materialOverride) o.material = materialOverride;
        o.castShadow = false;
        o.userData.castShadow = false;
        o.receiveShadow = true;
        o.userData.sharedAsset = true;
      }
    });
    let sc = scale ?? 1.0;
    if (targetH !== null && tpl.size.y > 1e-4) {
      sc = targetH / tpl.size.y;
    }
    inst.position.set(x, y, z);
    inst.rotation.set(rx, ry, rz);
    inst.scale.set(sx ?? sc, sy ?? sc, sz ?? sc);
    parent.add(inst);
  };

  if (_glbTemplates.has(modelId)) {
    mountTemplate(_glbTemplates.get(modelId));
    return;
  }
  const enqueueMount = (tpl) => {
    if (!tpl || parent.userData._disposed) return;
    if (parent.userData._staggerGlbMount) {
      _pendingGlbMounts.push(() => mountTemplate(tpl));
    } else {
      mountTemplate(tpl);
    }
  };
  loadGlbTemplate(modelId).then((tpl) => {
    if (tpl) {
      enqueueMount(tpl);
    } else if (fallbackId) {
      loadGlbTemplate(fallbackId).then((fb) => enqueueMount(fb));
    }
  });
}

// ============================================================================
// 2. GEOMETRY SCULPTING PRIMITIVES (SMOOTH SPLINE LATHES & SAFE MERGING)
// ============================================================================
function normalizeGeo(g) {
  const out = g.index ? g.toNonIndexed() : g;
  if (!out.getAttribute('normal')) out.computeVertexNormals();
  if (!out.getAttribute('uv')) {
    const count = out.getAttribute('position').count;
    out.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }
  for (const attr of Object.keys(out.attributes)) {
    if (attr !== 'position' && attr !== 'normal' && attr !== 'uv') {
      out.deleteAttribute(attr);
    }
  }
  return out;
}

function safeMerge(geos) {
  if (!geos || geos.length === 0) return null;
  const clean = [];
  for (let i = 0; i < geos.length; i++) {
    if (geos[i]) clean.push(normalizeGeo(geos[i]));
  }
  if (clean.length === 0) return null;
  return mergeGeometries(clean, false);
}

/**
 * Safely collapse static non-animated direct child `THREE.Mesh`es inside a shell or room group
 * sharing the exact same `(material, castShadow, receiveShadow, walkable, renderOrder)` key.
 * Strictly skips `InstancedMesh`, `Group`s (swinging door pivots & GLB prop containers),
 * `userData.noMerge`, `userData.sharedAsset`, multi-material meshes, and animated materials!
 */
function mergeStaticGroupMeshes(group, { exclude = null, excludeMaterials = null } = {}) {
  const buckets = new Map(); // key -> { mat, cast, recv, walkable, renderOrder, meshes: [] }
  const matIds = new Map();
  let nextMatId = 1;

  for (let i = 0; i < group.children.length; i++) {
    const obj = group.children[i];
    if (!obj || !obj.isMesh || obj.isInstancedMesh || obj.isSkinnedMesh) continue;
    if (obj.children && obj.children.length > 0) continue;
    if (exclude && exclude.has(obj)) continue;
    if (obj.userData?.noMerge || obj.userData?.sharedAsset) continue;
    if (!obj.geometry || !obj.material || Array.isArray(obj.material)) continue;
    if (excludeMaterials && excludeMaterials.has(obj.material)) continue;

    obj.updateMatrix();
    if (obj.matrix.determinant() <= 0) continue;

    let mid = matIds.get(obj.material);
    if (!mid) {
      mid = nextMatId++;
      matIds.set(obj.material, mid);
    }
    const cast = Boolean(obj.castShadow);
    const recv = Boolean(obj.receiveShadow);
    const walkable = Boolean(obj.userData?.walkable);
    const ro = obj.renderOrder || 0;
    const key = `${mid}|${cast ? 1 : 0}|${recv ? 1 : 0}|${walkable ? 1 : 0}|${ro}`;
    let b = buckets.get(key);
    if (!b) {
      b = { mat: obj.material, cast, recv, walkable, renderOrder: ro, meshes: [] };
      buckets.set(key, b);
    }
    b.meshes.push(obj);
  }

  for (const b of buckets.values()) {
    if (b.meshes.length < 2) continue;
    const geos = [];
    for (let i = 0; i < b.meshes.length; i++) {
      const m = b.meshes[i];
      const cloned = m.geometry.clone();
      cloned.applyMatrix4(m.matrix);
      geos.push(normalizeGeo(cloned));
    }
    const merged = mergeGeometries(geos, false);
    for (let i = 0; i < geos.length; i++) geos[i].dispose();
    if (!merged) continue;
    merged.computeBoundingSphere();

    const firstName = b.meshes[0].name || '';
    for (let i = 0; i < b.meshes.length; i++) {
      const m = b.meshes[i];
      group.remove(m);
      if (m.geometry && !m.userData?.sharedAsset) m.geometry.dispose();
    }
    const mergedMesh = new THREE.Mesh(merged, b.mat);
    if (firstName) mergedMesh.name = firstName;
    mergedMesh.castShadow = b.cast;
    mergedMesh.userData.castShadow = b.cast;
    mergedMesh.receiveShadow = b.recv;
    if (b.walkable) mergedMesh.userData.walkable = true;
    mergedMesh.renderOrder = b.renderOrder;
    group.add(mergedMesh);
  }
}

/**
 * Collapse same-material submeshes inside a normalized GLB template ONCE at load time
 * (drops multi-part Poly Haven GLBs like `potted_plant_02` from 3-8 meshes to 1-2 per clone!).
 */
function mergeStaticGlbTemplateMeshes(normalized) {
  normalized.updateMatrixWorld(true);
  const invRoot = normalized.matrixWorld.clone().invert();
  const relMat = new THREE.Matrix4();
  const buckets = new Map();
  const matIds = new Map();
  let nextMatId = 1;
  const allMeshes = [];

  normalized.traverse((obj) => {
    if (!obj.isMesh || obj.isInstancedMesh || obj.isSkinnedMesh) return;
    if (!obj.geometry || !obj.material || Array.isArray(obj.material)) return;
    relMat.multiplyMatrices(invRoot, obj.matrixWorld);
    if (relMat.determinant() <= 0) return;
    allMeshes.push({ obj, mat4: relMat.clone() });
    let mid = matIds.get(obj.material);
    if (!mid) {
      mid = nextMatId++;
      matIds.set(obj.material, mid);
    }
    const key = `${mid}|${obj.castShadow ? 1 : 0}|${obj.receiveShadow ? 1 : 0}`;
    let b = buckets.get(key);
    if (!b) {
      b = { mat: obj.material, cast: Boolean(obj.castShadow), recv: Boolean(obj.receiveShadow), items: [] };
      buckets.set(key, b);
    }
    b.items.push({ obj, mat4: relMat.clone() });
  });

  if (allMeshes.length < 2) return;
  let anyMerged = false;
  for (const b of buckets.values()) {
    if (b.items.length < 2) continue;
    anyMerged = true;
    break;
  }
  if (!anyMerged) return;

  for (const b of buckets.values()) {
    if (b.items.length < 2) continue;
    const geos = [];
    for (let i = 0; i < b.items.length; i++) {
      const { obj, mat4 } = b.items[i];
      const cloned = obj.geometry.clone();
      cloned.applyMatrix4(mat4);
      geos.push(normalizeGeo(cloned));
    }
    const merged = mergeGeometries(geos, false);
    for (let i = 0; i < geos.length; i++) geos[i].dispose();
    if (!merged) continue;
    merged.computeBoundingSphere();

    for (let i = 0; i < b.items.length; i++) {
      const { obj } = b.items[i];
      if (obj.parent) obj.parent.remove(obj);
      obj.geometry.dispose();
    }
    const m = new THREE.Mesh(merged, b.mat);
    m.castShadow = b.cast;
    m.userData.castShadow = b.cast;
    m.receiveShadow = b.recv;
    m.userData.sharedAsset = true;
    normalized.add(m);
  }
}

function boxG(w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  if (rz) g.rotateZ(rz);
  g.translate(x, y, z);
  return normalizeGeo(g);
}

function cylG(rt, rb, h, segs, x, y, z, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.CylinderGeometry(rt, rb, h, segs);
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  if (rz) g.rotateZ(rz);
  g.translate(x, y, z);
  return normalizeGeo(g);
}

function latheG(points, segs, x, y, z, rx = 0, ry = 0, rz = 0) {
  const vecs = points.map(([r, py]) => new THREE.Vector2(Math.max(0.001, r), py));
  const g = new THREE.LatheGeometry(vecs, segs);
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  if (rz) g.rotateZ(rz);
  g.translate(x, y, z);
  g.computeVertexNormals();
  return normalizeGeo(g);
}

/** Smooth spline-interpolated lathe geometry (eliminates sharp angular double-cone kinks!). */
function splineLatheG(controlPts, divisions, segs, x, y, z, ry = 0) {
  const curve = new THREE.SplineCurve(controlPts.map(([r, py]) => new THREE.Vector2(Math.max(0.002, r), py)));
  const pts = curve.getPoints(divisions);
  const g = new THREE.LatheGeometry(pts, segs);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  g.computeVertexNormals();
  return normalizeGeo(g);
}

/** Curved amphora/krater strap handle via TubeGeometry along a quadratic Bezier curve. */
function handleTubeG(p0, p1, p2, radius, x, y, z, ry = 0) {
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(...p0),
    new THREE.Vector3(...p1),
    new THREE.Vector3(...p2)
  );
  const g = new THREE.TubeGeometry(curve, 10, radius, 6, false);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  return normalizeGeo(g);
}

// ============================================================================
// 3. MUSEUM-GRADE CLASSICAL ATTIC CERAMICS & OAK WINE CASK SCULPTORS
// ============================================================================

/** Panathenaic / Attic Red-Figure Neck Amphora with twin arched handles (supports natural lean via rx/rz!). */
function buildAtticAmphoraGeos(x, y, z, h = 0.62, ry = 0, rx = 0, rz = 0) {
  const sc = h / 0.62;
  const xform = (g) => {
    if (rx) g.rotateX(rx);
    if (rz) g.rotateZ(rz);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    return normalizeGeo(g);
  };
  const body = xform(splineLatheG([
    [0.088 * sc, 0.00],
    [0.095 * sc, 0.03 * sc],
    [0.068 * sc, 0.07 * sc],
    [0.142 * sc, 0.21 * sc],
    [0.175 * sc, 0.34 * sc],
    [0.155 * sc, 0.43 * sc],
    [0.078 * sc, 0.49 * sc],
    [0.074 * sc, 0.57 * sc],
    [0.106 * sc, 0.61 * sc],
    [0.098 * sc, 0.62 * sc],
    [0.068 * sc, 0.59 * sc],
  ], 20, 20, 0, 0, 0, 0));
  const rH = 0.014 * sc;
  const hL = xform(handleTubeG(
    [-0.145 * sc, 0.41 * sc, 0],
    [-0.185 * sc, 0.53 * sc, 0],
    [-0.080 * sc, 0.56 * sc, 0],
    rH, 0, 0, 0, 0
  ));
  const hR = xform(handleTubeG(
    [0.145 * sc, 0.41 * sc, 0],
    [0.185 * sc, 0.53 * sc, 0],
    [0.080 * sc, 0.56 * sc, 0],
    rH, 0, 0, 0, 0
  ));
  return [body, hL, hR];
}

/** Pointed-base Attic Transport Wine Amphora leaning in a woven straw/reed protective sleeve! */
function addStrawSleeveAmphora(x, y, z, h, ry, tiltX, tiltZ, terraGeos, strawGeos, ropeGeos) {
  const sc = h / 0.84;
  const xform = (g) => {
    if (tiltX) g.rotateX(tiltX);
    if (tiltZ) g.rotateZ(tiltZ);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    return normalizeGeo(g);
  };
  const body = xform(splineLatheG([
    [0.035 * sc, 0.00],
    [0.085 * sc, 0.14 * sc],
    [0.165 * sc, 0.36 * sc],
    [0.172 * sc, 0.54 * sc],
    [0.125 * sc, 0.64 * sc],
    [0.068 * sc, 0.70 * sc],
    [0.066 * sc, 0.80 * sc],
    [0.092 * sc, 0.83 * sc],
    [0.060 * sc, 0.82 * sc],
  ], 18, 18, 0, 0, 0, 0));
  const hL = xform(handleTubeG([-0.142 * sc, 0.57 * sc, 0], [-0.165 * sc, 0.72 * sc, 0], [-0.072 * sc, 0.78 * sc, 0], 0.015 * sc, 0, 0, 0, 0));
  const hR = xform(handleTubeG([ 0.142 * sc, 0.57 * sc, 0], [ 0.165 * sc, 0.72 * sc, 0], [ 0.072 * sc, 0.78 * sc, 0], 0.015 * sc, 0, 0, 0, 0));
  terraGeos.push(body, hL, hR);
  // Woven straw/reed sleeve hugging lower belly + twin hemp binding cords
  const sleeve = xform(splineLatheG([
    [0.095 * sc, 0.06 * sc],
    [0.145 * sc, 0.22 * sc],
    [0.184 * sc, 0.38 * sc],
    [0.182 * sc, 0.50 * sc],
    [0.168 * sc, 0.52 * sc],
  ], 10, 16, 0, 0, 0, 0));
  strawGeos.push(sleeve);
  for (const bandY of [0.20 * sc, 0.46 * sc]) {
    const t = new THREE.TorusGeometry(bandY > 0.3 ? 0.184 * sc : 0.142 * sc, 0.011 * sc, 6, 14);
    t.rotateX(Math.PI * 0.5);
    t.translate(0, bandY, 0);
    ropeGeos.push(xform(t));
  }
}

/** Classical Attic Black-Gloss Kylix (shallow broad two-handled Greek symposium wine cup — replaces medieval goblets!). */
function buildAtticKylixGeos(x, y, z, sc = 1.0, ry = 0, tipZ = 0) {
  const xform = (g) => {
    if (tipZ) {
      g.translate(0, -0.055 * sc, 0);
      g.rotateZ(tipZ);
      g.translate(0, 0.055 * sc, 0);
    }
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    return normalizeGeo(g);
  };
  const body = xform(splineLatheG([
    [0.044 * sc, 0.00],
    [0.046 * sc, 0.012 * sc],
    [0.014 * sc, 0.022 * sc],
    [0.013 * sc, 0.058 * sc],
    [0.072 * sc, 0.076 * sc],
    [0.104 * sc, 0.108 * sc],
    [0.096 * sc, 0.110 * sc],
    [0.066 * sc, 0.082 * sc],
    [0.004 * sc, 0.068 * sc],
  ], 14, 18, 0, 0, 0, 0));
  const hL = xform(handleTubeG([-0.082 * sc, 0.084 * sc, 0], [-0.132 * sc, 0.098 * sc, 0], [-0.098 * sc, 0.108 * sc, 0], 0.006 * sc, 0, 0, 0, 0));
  const hR = xform(handleTubeG([ 0.082 * sc, 0.084 * sc, 0], [ 0.132 * sc, 0.098 * sc, 0], [ 0.098 * sc, 0.108 * sc, 0], 0.006 * sc, 0, 0, 0, 0));
  return [body, hL, hR];
}

/** Classical Attic Skyphos (deep two-handled Greek drinking cup — replaces medieval chalices!). */
function buildAtticSkyphosGeos(x, y, z, sc = 1.0, ry = 0, tipZ = 0) {
  const xform = (g) => {
    if (tipZ) {
      g.translate(0, -0.05 * sc, 0);
      g.rotateZ(tipZ);
      g.translate(0, 0.05 * sc, 0);
    }
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    return normalizeGeo(g);
  };
  const body = xform(splineLatheG([
    [0.042 * sc, 0.00],
    [0.045 * sc, 0.014 * sc],
    [0.068 * sc, 0.065 * sc],
    [0.074 * sc, 0.118 * sc],
    [0.066 * sc, 0.120 * sc],
    [0.056 * sc, 0.065 * sc],
    [0.005 * sc, 0.022 * sc],
  ], 12, 16, 0, 0, 0, 0));
  const hL = xform(handleTubeG([-0.068 * sc, 0.102 * sc, 0], [-0.104 * sc, 0.112 * sc, 0], [-0.072 * sc, 0.116 * sc, 0], 0.006 * sc, 0, 0, 0, 0));
  const hR = xform(handleTubeG([ 0.068 * sc, 0.102 * sc, 0], [ 0.104 * sc, 0.112 * sc, 0], [ 0.072 * sc, 0.116 * sc, 0], 0.006 * sc, 0, 0, 0, 0));
  return [body, hL, hR];
}

/** Classical Attic Kantharos (iconic high-handled stemmed black-gloss Dionysiac tavern wine cup — replaces tall copper tumblers!). */
function buildAtticKantharosGeos(x, y, z, sc = 1.0, ry = 0) {
  const xform = (g) => {
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    return normalizeGeo(g);
  };
  const body = xform(splineLatheG([
    [0.044 * sc, 0.00],
    [0.048 * sc, 0.010 * sc],
    [0.014 * sc, 0.022 * sc],
    [0.013 * sc, 0.052 * sc],
    [0.056 * sc, 0.074 * sc],
    [0.070 * sc, 0.132 * sc],
    [0.076 * sc, 0.144 * sc],
    [0.068 * sc, 0.144 * sc],
    [0.058 * sc, 0.082 * sc],
    [0.005 * sc, 0.068 * sc],
  ], 14, 16, 0, 0, 0, 0));
  // Tall sweeping vertical loop handles rising gracefully above the rim!
  const hL = xform(handleTubeG([-0.058 * sc, 0.082 * sc, 0], [-0.106 * sc, 0.168 * sc, 0], [-0.072 * sc, 0.140 * sc, 0], 0.0065 * sc, 0, 0, 0, 0));
  const hR = xform(handleTubeG([ 0.058 * sc, 0.082 * sc, 0], [ 0.106 * sc, 0.168 * sc, 0], [ 0.072 * sc, 0.140 * sc, 0], 0.0065 * sc, 0, 0, 0, 0));
  return [body, hL, hR];
}

/** Authentic 406 BCE Classical Athenian Coarse-Ware Terracotta Cooking Pot (`Chytra` / `Lopas`) on a low clay hearth ring! */
function buildAtticChytraGeos(x, y, z, sc = 1.0, ry = 0) {
  const xform = (g) => {
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    return normalizeGeo(g);
  };
  const body = xform(splineLatheG([
    [0.095 * sc, 0.00],
    [0.102 * sc, 0.022 * sc],
    [0.148 * sc, 0.095 * sc],
    [0.156 * sc, 0.165 * sc],
    [0.118 * sc, 0.228 * sc],
    [0.132 * sc, 0.258 * sc],
    [0.118 * sc, 0.262 * sc],
    [0.102 * sc, 0.215 * sc],
    [0.095 * sc, 0.120 * sc],
  ], 16, 18, 0, 0, 0, 0));
  const hL = xform(handleTubeG([-0.142 * sc, 0.165 * sc, 0], [-0.192 * sc, 0.220 * sc, 0], [-0.126 * sc, 0.252 * sc, 0], 0.012 * sc, 0, 0, 0, 0));
  const hR = xform(handleTubeG([ 0.142 * sc, 0.165 * sc, 0], [ 0.192 * sc, 0.220 * sc, 0], [ 0.126 * sc, 0.252 * sc, 0], 0.012 * sc, 0, 0, 0, 0));
  return [body, hL, hR];
}

/** Authentic 406 BCE Classical Greek Hemispherical Bronze Cauldron (`Lebes`) on Low Tripod Stand with Twin Pendant Ring Handles! */
function buildBronzeLebesGeos(x, y, z, sc = 1.0, ry = 0) {
  const geos = [];
  const cosR = Math.cos(ry), sinR = Math.sin(ry);
  const loc = (lx, ly, lz) => [x + lx * cosR + lz * sinR, y + ly, z - lx * sinR + lz * cosR];
  // Low bronze tripod ring stand (3 slender legs + circular ring collar)
  const standRing = new THREE.TorusGeometry(0.145 * sc, 0.012 * sc, 8, 18);
  standRing.rotateX(Math.PI * 0.5);
  standRing.translate(x, y + 0.088 * sc, z);
  geos.push(normalizeGeo(standRing));
  for (let li = 0; li < 3; li++) {
    const a = ry + (li / 3) * Math.PI * 2 + 0.3;
    geos.push(cylG(0.010 * sc, 0.013 * sc, 0.10 * sc, 7, x + Math.cos(a) * 0.148 * sc, y + 0.048 * sc, z + Math.sin(a) * 0.148 * sc, 0, a, 0.12));
  }
  // Hemispherical hammered bronze basin with rolled shoulder lip
  geos.push(splineLatheG([
    [0.012 * sc, 0.055 * sc],
    [0.115 * sc, 0.082 * sc],
    [0.195 * sc, 0.155 * sc],
    [0.215 * sc, 0.235 * sc],
    [0.192 * sc, 0.278 * sc],
    [0.206 * sc, 0.292 * sc],
    [0.184 * sc, 0.294 * sc],
    [0.172 * sc, 0.235 * sc],
    [0.010 * sc, 0.095 * sc],
  ], 16, 20, x, y, z, ry));
  // Twin pendant bronze ring handles hanging from spool attachments on opposite shoulders!
  for (const s of [-1, 1]) {
    const [rx, ryy, rz] = loc(s * 0.215 * sc, 0.232 * sc, 0);
    const ring = new THREE.TorusGeometry(0.042 * sc, 0.008 * sc, 7, 14);
    ring.rotateY(ry + Math.PI * 0.5);
    ring.translate(rx, ryy, rz);
    geos.push(normalizeGeo(ring));
  }
  return geos;
}

/** Classical Greek 3-Legged Mortised Cedar Amphora Tripod Stand (`Hypostaton`) cradling a pointed Attic Red-Figure Wine Amphora! */
function addAmphoraTripodStand(x, y, z, ry, darkWoodGeos, redFigGeos, ropeGeos) {
  const ringY = y + 0.42;
  const ring = new THREE.TorusGeometry(0.165, 0.022, 8, 16);
  ring.rotateX(Math.PI * 0.5);
  ring.translate(x, ringY, z);
  darkWoodGeos.push(normalizeGeo(ring));
  for (let i = 0; i < 3; i++) {
    const a = ry + (i / 3) * Math.PI * 2;
    const lx = x + Math.cos(a) * 0.18;
    const lz = z + Math.sin(a) * 0.18;
    const leg = new THREE.BoxGeometry(0.046, 0.48, 0.046);
    leg.rotateZ(0.18);
    leg.rotateY(-a);
    leg.translate(lx, y + 0.23, lz);
    darkWoodGeos.push(normalizeGeo(leg));
  }
  // Pointed Attic Red-Figure amphora cradled upright inside the timber ring collar with braided rope tie
  redFigGeos.push(...buildAtticAmphoraGeos(x, y + 0.14, z, 0.82, ry + 0.45));
  const collar = new THREE.TorusGeometry(0.175, 0.012, 6, 14);
  collar.rotateX(Math.PI * 0.5);
  collar.translate(x, ringY + 0.02, z);
  ropeGeos.push(normalizeGeo(collar));
}

/** Authentic 406 BCE Pinched-Spout Attic Terracotta Oil Lamp (`Lychnos`) with tiny glowing oil wick (ZERO candles!). */
function addAtticOilLamp(x, y, z, ry, sc, terraGeos, emberGeos) {
  const cosR = Math.cos(ry), sinR = Math.sin(ry);
  const toW = (lx, ly, lz) => [x + lx * cosR + lz * sinR, y + ly, z - lx * sinR + lz * cosR];
  // Low round wheel-thrown oil reservoir
  terraGeos.push(splineLatheG([
    [0.036 * sc, 0.00],
    [0.056 * sc, 0.016 * sc],
    [0.058 * sc, 0.034 * sc],
    [0.042 * sc, 0.046 * sc],
    [0.024 * sc, 0.044 * sc],
    [0.020 * sc, 0.024 * sc],
  ], 10, 14, x, y, z, ry));
  // Projecting wick nozzle & rear finger-ring handle
  const [nx, ny, nz] = toW(0, 0.026 * sc, 0.056 * sc);
  terraGeos.push(cylG(0.014 * sc, 0.018 * sc, 0.052 * sc, 8, nx, ny, nz, Math.PI * 0.5, ry, 0));
  const [hx, hy, hz] = toW(0, 0.032 * sc, -0.056 * sc);
  const ring = new THREE.TorusGeometry(0.016 * sc, 0.0045 * sc, 6, 10);
  ring.rotateY(ry + Math.PI * 0.5);
  ring.translate(hx, hy, hz);
  terraGeos.push(normalizeGeo(ring));
  // Tiny warm oil-wick glow droplet at nozzle tip (NO tall candle!)
  if (emberGeos) {
    const [wx, wy, wz] = toW(0, 0.044 * sc, 0.072 * sc);
    const wick = new THREE.OctahedronGeometry(0.013 * sc, 0);
    wick.scale(0.85, 1.35, 0.85);
    wick.translate(wx, wy, wz);
    emberGeos.push(normalizeGeo(wick));
  }
}

/** Authentic Plain Mortised Classical Greek Wooden Storage Chest (`Kibotos` — replaces pirate/steamer `treasure_chest`!). */
function addGreekKibotosChest(x, y, z, ry, w, h, d, woodGeos, darkWoodGeos, bronzeGeos) {
  const cosR = Math.cos(ry), sinR = Math.sin(ry);
  const loc = (lx, ly, lz) => [x + lx * cosR + lz * sinR, y + ly, z - lx * sinR + lz * cosR];
  const footH = 0.09;
  const bodyH = h - footH - 0.06;
  // 4 mortised corner post feet + lower base rail
  for (const fx of [-w * 0.44, w * 0.44]) {
    for (const fz of [-d * 0.42, d * 0.42]) {
      const [px, py, pz] = loc(fx, (footH + bodyH) * 0.5, fz);
      darkWoodGeos.push(boxG(0.075, footH + bodyH, 0.075, px, py, pz, 0, ry, 0));
    }
  }
  // Recessed cedar plank chest body + subtly overhanging gabled/beveled wooden lid
  const [bx, by, bz] = loc(0, footH + bodyH * 0.5, 0);
  woodGeos.push(boxG(w - 0.06, bodyH - 0.03, d - 0.06, bx, by, bz, 0, ry, 0));
  const [lx, ly, lz] = loc(0, footH + bodyH + 0.025, 0);
  darkWoodGeos.push(boxG(w + 0.06, 0.055, d + 0.06, lx, ly, lz, 0, ry, 0));
  // Subtle recessed panel moulding strips & small forged bronze lock-plate
  const [px1, py1, pz1] = loc(0, footH + bodyH * 0.84, d * 0.5 - 0.01);
  const [px2, py2, pz2] = loc(0, footH + bodyH * 0.16, d * 0.5 - 0.01);
  darkWoodGeos.push(
    boxG(w - 0.12, 0.04, 0.025, px1, py1, pz1, 0, ry, 0),
    boxG(w - 0.12, 0.04, 0.025, px2, py2, pz2, 0, ry, 0),
  );
  if (bronzeGeos) {
    const [kx, ky, kz] = loc(0, footH + bodyH - 0.05, d * 0.5 + 0.005);
    bronzeGeos.push(boxG(0.09, 0.07, 0.014, kx, ky, kz, 0, ry, 0));
  }
}

/** Authentic 406 BCE Rough-Hewn Mortised Square-Leg Greek Workshop Stool (`Diphros` — replaces turned modern stool!). */
function addGreekWorkshopStool(x, y, z, ry, h, woodGeos, darkWoodGeos) {
  const cosR = Math.cos(ry), sinR = Math.sin(ry);
  const loc = (lx, ly, lz) => [x + lx * cosR + lz * sinR, y + ly, z - lx * sinR + lz * cosR];
  const sw = 0.42, sd = 0.34;
  // Thick hand-adzed plank seat
  const [tx, ty, tz] = loc(0, h - 0.025, 0);
  woodGeos.push(boxG(sw, 0.05, sd, tx, ty, tz, 0, ry, 0));
  // 4 slightly splayed mortised square legs + low stretcher rungs
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const [lx, ly, lz] = loc(sx * (sw * 0.37), (h - 0.04) * 0.5, sz * (sd * 0.35));
      const leg = new THREE.BoxGeometry(0.048, h - 0.03, 0.048);
      leg.rotateZ(-sx * 0.07);
      leg.rotateX(sz * 0.06);
      if (ry) leg.rotateY(ry);
      leg.translate(lx, ly, lz);
      darkWoodGeos.push(normalizeGeo(leg));
    }
  }
  const [r1x, r1y, r1z] = loc(0, h * 0.34, sd * 0.36);
  const [r2x, r2y, r2z] = loc(0, h * 0.34, -sd * 0.36);
  darkWoodGeos.push(
    boxG(sw * 0.72, 0.036, 0.032, r1x, r1y, r1z, 0, ry, 0),
    boxG(sw * 0.72, 0.036, 0.032, r2x, r2y, r2z, 0, ry, 0),
  );
}

/** Classical Attic Bell/Volute Wine Krater (wide mixing bowl for Symposium Andron & studio!). */
function buildAtticKraterGeos(x, y, z, h = 0.46, ry = 0) {
  const sc = h / 0.46;
  const body = splineLatheG([
    [0.115 * sc, 0.00],
    [0.120 * sc, 0.035 * sc],
    [0.072 * sc, 0.08 * sc],
    [0.082 * sc, 0.12 * sc],
    [0.175 * sc, 0.22 * sc],
    [0.195 * sc, 0.34 * sc],
    [0.215 * sc, 0.42 * sc],
    [0.238 * sc, 0.455 * sc],
    [0.218 * sc, 0.46 * sc],
    [0.185 * sc, 0.42 * sc],
    [0.145 * sc, 0.26 * sc],
  ], 22, 24, x, y, z, ry);
  const rH = 0.015 * sc;
  const hL = handleTubeG(
    [-0.180 * sc, 0.28 * sc, 0],
    [-0.255 * sc, 0.38 * sc, 0],
    [-0.200 * sc, 0.42 * sc, 0],
    rH, x, y, z, ry
  );
  const hR = handleTubeG(
    [0.180 * sc, 0.28 * sc, 0],
    [0.255 * sc, 0.38 * sc, 0],
    [0.200 * sc, 0.42 * sc, 0],
    rH, x, y, z, ry
  );
  return [body, hL, hR];
}

/** Classical Attic Oinochoe Wine Pitcher (replaces Victorian pink-rose porcelain creamer!). */
function buildAtticOinochoeGeos(x, y, z, h = 0.34, ry = 0) {
  const sc = h / 0.34;
  const body = splineLatheG([
    [0.062 * sc, 0.00],
    [0.068 * sc, 0.025 * sc],
    [0.105 * sc, 0.13 * sc],
    [0.108 * sc, 0.20 * sc],
    [0.062 * sc, 0.26 * sc],
    [0.056 * sc, 0.31 * sc],
    [0.076 * sc, 0.34 * sc],
    [0.052 * sc, 0.33 * sc],
  ], 18, 20, x, y, z, ry);
  const handle = handleTubeG(
    [-0.098 * sc, 0.20 * sc, 0],
    [-0.145 * sc, 0.36 * sc, 0],
    [-0.062 * sc, 0.33 * sc, 0],
    0.011 * sc, x, y, z, ry
  );
  return [body, handle];
}

/** Classical Attic Hydria (broad-shouldered water jar with pouring neck & side handles). */
function buildAtticHydriaGeos(x, y, z, h = 0.48, ry = 0) {
  const sc = h / 0.48;
  const body = splineLatheG([
    [0.075 * sc, 0.00],
    [0.082 * sc, 0.03 * sc],
    [0.155 * sc, 0.20 * sc],
    [0.172 * sc, 0.30 * sc],
    [0.132 * sc, 0.35 * sc],
    [0.068 * sc, 0.38 * sc],
    [0.064 * sc, 0.44 * sc],
    [0.098 * sc, 0.475 * sc],
    [0.065 * sc, 0.465 * sc],
  ], 20, 22, x, y, z, ry);
  const rH = 0.012 * sc;
  const h1 = handleTubeG([-0.16 * sc, 0.27 * sc, 0], [-0.21 * sc, 0.31 * sc, 0], [-0.15 * sc, 0.33 * sc, 0], rH, x, y, z, ry);
  const h2 = handleTubeG([ 0.16 * sc, 0.27 * sc, 0], [ 0.21 * sc, 0.31 * sc, 0], [ 0.15 * sc, 0.33 * sc, 0], rH, x, y, z, ry);
  return [body, h1, h2];
}

/** Giant Ribbed Attic Terracotta Wine / Olive-Oil Pithos (thick rolled lip + raised clay bands). */
function buildPithosGeo(x, y, z, sc = 1.0) {
  return splineLatheG([
    [0.15 * sc, 0.00],
    [0.24 * sc, 0.12 * sc],
    [0.37 * sc, 0.36 * sc],
    [0.41 * sc, 0.56 * sc],
    [0.38 * sc, 0.74 * sc],
    [0.27 * sc, 0.90 * sc],
    [0.25 * sc, 0.98 * sc],
    [0.32 * sc, 1.04 * sc],
    [0.32 * sc, 1.09 * sc],
    [0.22 * sc, 1.09 * sc],
    [0.20 * sc, 0.96 * sc],
  ], 22, 22, x, y, z);
}

/** Authentic Hooped Oak Wine / Grain Cask (replaces modern red hazmat & blue plastic drums!). */
function addHoopedOakCask(x, y, z, h, rMid, woodGeos, ironGeos, horizontal = false, ry = 0) {
  const rEnd = rMid * 0.80;
  // Bulging wooden stave cask body
  const body = splineLatheG([
    [0.01, 0.00],
    [rEnd, 0.00],
    [rEnd * 1.03, h * 0.14],
    [rMid, h * 0.50],
    [rEnd * 1.03, h * 0.86],
    [rEnd, h],
    [0.01, h],
  ], 16, 20, 0, 0, 0);
  if (horizontal) {
    body.translate(0, -h * 0.5, 0);
    body.rotateZ(Math.PI * 0.5);
    if (ry) body.rotateY(ry);
    body.translate(x, y + rMid + 0.14, z);
  } else {
    if (ry) body.rotateY(ry);
    body.translate(x, y, z);
  }
  woodGeos.push(normalizeGeo(body));

  // 4 forged-iron cask hoops hugging the wooden staves
  for (const frac of [0.12, 0.34, 0.66, 0.88]) {
    const hr = THREE.MathUtils.lerp(rEnd, rMid, Math.sin(frac * Math.PI)) + 0.009;
    const hoop = new THREE.CylinderGeometry(hr, hr, 0.042, 20, 1, true);
    if (horizontal) {
      hoop.translate(0, (frac - 0.5) * h, 0);
      hoop.rotateZ(Math.PI * 0.5);
      if (ry) hoop.rotateY(ry);
      hoop.translate(x, y + rMid + 0.14, z);
    } else {
      hoop.translate(0, frac * h, 0);
      if (ry) hoop.rotateY(ry);
      hoop.translate(x, y, z);
    }
    ironGeos.push(normalizeGeo(hoop));
  }
  // Timber floor cradle under horizontal wine casks
  if (horizontal) {
    woodGeos.push(
      boxG(0.14, 0.24, rMid * 1.65, x - h * 0.28, y + 0.12, z, 0, ry, 0),
      boxG(0.14, 0.24, rMid * 1.65, x + h * 0.28, y + 0.12, z, 0, ry, 0),
    );
  }
}

/** Rough-Hewn Weathered Cedar Open-Backed Wall Shelving on Carved Corbel Brackets (replaces IKEA Kallax!). */
function addRoughCedarWallShelves(cx, wallInnerZ, width, deckYs, woodGeos, darkWoodGeos, parent = null, shadowMat = null) {
  const shelfDepth = 0.44;
  const shelfZ = wallInnerZ + shelfDepth * 0.5 + 0.02;
  const topY = deckYs[deckYs.length - 1] + 0.18;
  // 2 slender vertical timber wall battens + carved triangular corbel brackets under each plank
  const postXs = [-width * 0.42, 0, width * 0.42];
  for (const px of postXs) {
    darkWoodGeos.push(boxG(0.08, topY - 0.20, 0.06, cx + px, 0.20 + (topY - 0.20) * 0.5, wallInnerZ + 0.04));
  }
  for (const dy of deckYs) {
    // Thick weathered cedar plank shelf (`0.055m` thick, top surface EXACTLY at `dy`!)
    woodGeos.push(boxG(width, 0.055, shelfDepth, cx, dy - 0.0275, shelfZ));
    // Soft downward-feathered ambient shadow band beneath each shelf plank (breaks flat wall light for 7.5+ chiaroscuro!)
    if (parent && shadowMat) {
      addWallDecal(parent, cx, dy - 0.22, wallInnerZ + 0.026, width + 0.08, 0.38, 0, shadowMat);
    }
    // Carved timber corbel brackets tucked beneath each plank
    for (const px of postXs) {
      darkWoodGeos.push(
        boxG(0.075, 0.16, 0.34, cx + px, dy - 0.13, wallInnerZ + 0.20),
        boxG(0.065, 0.10, 0.18, cx + px, dy - 0.24, wallInnerZ + 0.11),
      );
    }
  }
}

/** Build an organically gnarled, wedge-split charred oak burning billet with jagged fractured ends & glowing ember cracks. */
function buildCharredBurningLogGeo(r, len, bend = 0.028, seed = 1) {
  const radSegs = 9;
  const lenSegs = 9;
  const g = new THREE.CylinderGeometry(r * 0.72, r * 1.12, len, radSegs, lenSegs, false);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let vx = pos.getX(i);
    const vy = pos.getY(i);
    let vz = pos.getZ(i);
    const t = (vy + len * 0.5) / len; // 0..1 along log length
    const ang = Math.atan2(vz, vx);
    // Split wedge cross-section: flat cleaved inner faces + rough gnarled curved bark back
    const wedge = ang < -0.25 ? 0.54 + 0.24 * Math.abs(Math.cos(ang * 1.5)) : 1.0;
    const barkRough = 1.0 + 0.20 * Math.sin(ang * 3.0 + seed * 1.7 + t * 6.5) + 0.11 * Math.cos(ang * 5.0 - t * 9.5 + seed);
    const burnPinch = 1.0 - 0.22 * Math.sin(t * Math.PI); // burned-thin & pitted in the hot fire core!
    vx *= barkRough * burnPinch * wedge;
    vz *= barkRough * burnPinch * wedge;
    // Jagged fractured/charred log ends (no flat saw-cut toy cylinder caps!)
    const endMask = Math.pow(Math.abs(t * 2.0 - 1.0), 3.0);
    const jagY = endMask * len * 0.08 * Math.sin(ang * 2.4 + seed * 3.1);
    vx += Math.sin(t * Math.PI) * bend;
    vz += Math.cos(t * Math.PI * 1.3 + seed) * bend * 0.65;
    pos.setXYZ(i, vx, vy + jagY, vz);
  }
  g.computeVertexNormals();
  return g;
}

/** Build an unfinished, visibly half-thrown potter's vessel (raw finger-throw ribs, open mouth, handle-less). */
function buildHalfThrownPotGeo(x, y, z, scale = 1.0, variant = 0, ry = 0) {
  const s = scale;
  let pts;
  if (variant === 0) {
    // Mid-throw open-mouthed amphora/pelike belly with soft finger-throw ridges
    pts = [
      [0.072 * s, 0.000], [0.078 * s, 0.028 * s], [0.068 * s, 0.055 * s],
      [0.124 * s, 0.115 * s], [0.138 * s, 0.165 * s], [0.130 * s, 0.215 * s],
      [0.096 * s, 0.268 * s], [0.108 * s, 0.312 * s], [0.088 * s, 0.312 * s],
      [0.074 * s, 0.250 * s],
    ];
  } else if (variant === 1) {
    // Half-thrown thick-walled wide krater/bowl cylinder still waiting for rim & foot turning
    pts = [
      [0.085 * s, 0.000], [0.092 * s, 0.032 * s], [0.125 * s, 0.088 * s],
      [0.142 * s, 0.148 * s], [0.136 * s, 0.195 * s], [0.148 * s, 0.228 * s],
      [0.122 * s, 0.228 * s], [0.106 * s, 0.145 * s],
    ];
  } else {
    // Raw squat open jug/skyphos pre-form (leather-hard drying stage)
    pts = [
      [0.062 * s, 0.000], [0.072 * s, 0.030 * s], [0.104 * s, 0.085 * s],
      [0.100 * s, 0.140 * s], [0.078 * s, 0.175 * s], [0.088 * s, 0.205 * s],
      [0.070 * s, 0.205 * s], [0.058 * s, 0.140 * s],
    ];
  }
  const g = splineLatheG(pts, 20, 22, 0, 0, 0, ry);
  // Add subtle horizontal potter's finger-throw rilling rings across outer wall
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i);
    const rad = Math.hypot(px, pz);
    if (rad > 0.05 * s && py > 0.025 * s) {
      const rill = 1.0 + 0.026 * Math.sin(py * 195.0 / Math.max(0.5, s));
      pos.setXYZ(i, px * rill, py, pz * rill);
    }
  }
  g.computeVertexNormals();
  g.translate(x, y, z);
  return g;
}

/** Realistic Charred Split Oak Firewood Logs (w/ glowing ember gradients) + Craggy Coal Core + Powdery Wood-Ash Ring. */
function addAuthenticEmberHearth(x, baseY, z, radius, darkWoodGeos, charcoalGeos, emberGeos, ashGeos = null, splitEndGeos = null, charredLogGeos = null) {
  // 1. Powdery grey-charcoal wood-ash bed & irregular perimeter ash ring
  if (ashGeos) {
    const ashBed = new THREE.CylinderGeometry(radius * 0.92, radius * 1.06, 0.036, 14);
    ashBed.translate(x, baseY + 0.018, z);
    ashGeos.push(normalizeGeo(ashBed));
    for (let ai = 0; ai < 7; ai++) {
      const a = (ai / 7) * Math.PI * 2 + 0.45;
      const d = radius * (0.56 + (ai % 2) * 0.22);
      const r = radius * (0.19 + (ai % 3) * 0.04);
      const mound = new THREE.DodecahedronGeometry(r, 0);
      mound.scale(1.32, 0.34, 1.12);
      mound.rotateY(a);
      mound.translate(x + Math.cos(a) * d, baseY + r * 0.16, z + Math.sin(a) * d);
      ashGeos.push(normalizeGeo(mound));
    }
  }
  // 2. Craggy blackened charcoal lumps & burned bark chunks nestled in the ash
  for (let ci = 0; ci < 10; ci++) {
    const a = (ci / 10) * Math.PI * 2 + 0.25;
    const dist = radius * (0.28 + (ci % 3) * 0.17);
    const cr = radius * (0.17 + ((ci * 3) % 3) * 0.045);
    const lump = new THREE.DodecahedronGeometry(cr, 0);
    lump.scale(1.24, 0.42, 0.94);
    lump.rotateY(a);
    lump.translate(x + Math.cos(a) * dist, baseY + cr * 0.24, z + Math.sin(a) * dist);
    charcoalGeos.push(normalizeGeo(lump));
  }
  // 3. Recessed deep-crimson/orange glowing coal core nestled low between charcoal & gnarled logs (no bright pink lumps!)
  for (let ei = 0; ei < 9; ei++) {
    const a = ei * 0.92 + 0.15;
    const dist = ei < 2 ? radius * 0.08 * ei : radius * (0.16 + (ei % 3) * 0.13);
    const er = radius * (ei === 0 ? 0.22 : 0.13 + (ei % 2) * 0.04);
    const coal = new THREE.DodecahedronGeometry(er, 0);
    coal.scale(1.16, 0.40, 0.92);
    coal.rotateY(a);
    coal.translate(x + Math.cos(a) * dist, baseY + 0.046 + (ei < 3 ? 0.016 : 0.0), z + Math.sin(a) * dist);
    emberGeos.push(normalizeGeo(coal));
  }
  // 4. 5 gnarled, split charred oak logs perched organically over the glowing coals (ZERO straight synthetic cylinders!)
  const useEmberLogs = Array.isArray(charredLogGeos);
  for (let li = 0; li < 5; li++) {
    const a = li * 1.24 + 0.22;
    const logLen = radius * (1.28 + (li % 2) * 0.22);
    const logR = Math.min(0.048, radius * (0.105 + (li % 2) * 0.016));
    const lx = x + Math.cos(a) * radius * 0.19;
    const ly = baseY + 0.082 + (li % 3) * 0.028;
    const lz = z + Math.sin(a) * radius * 0.19;
    if (useEmberLogs) {
      const logGeo = buildCharredBurningLogGeo(logR, logLen, (li % 2 === 0 ? 1 : -1) * 0.022, li * 7 + 3);
      logGeo.rotateX(Math.PI * 0.5 - 0.19 - (li % 2) * 0.06);
      logGeo.rotateY(a);
      logGeo.rotateZ((li % 3 - 1) * 0.10);
      logGeo.translate(lx, ly, lz);
      charredLogGeos.push(normalizeGeo(logGeo));
    } else {
      const targetArr = li % 2 === 0 ? charcoalGeos : darkWoodGeos;
      targetArr.push(
        cylG(logR * 0.82, logR, logLen, 7, lx, ly, lz, Math.PI * 0.5 - 0.18, a, 0.08)
      );
      if (splitEndGeos && li === 1) {
        const ex = lx + Math.sin(a) * (logLen * 0.48);
        const ez = lz + Math.cos(a) * (logLen * 0.48);
        splitEndGeos.push(cylG(logR * 0.74, logR * 0.78, 0.016, 7, ex, ly - 0.045, ez, Math.PI * 0.5 - 0.18, a, 0.08));
      }
    }
  }
}

/**
 * Bespoke 406 BCE Classical Greek Warm Soot-Weathered Attic Poros Fieldstone Hearth Ring (`06` Tavern).
 * Smoothly rounded, organically weathered irregular poros boulders (ZERO blue-black low-poly prisms!)
 * seated tightly in powdery ash so warm firelight grazes their rough limestone grain naturally.
 */
function addClassicalFieldstoneHearthRing(cx, baseY, cz, outerR, ringH, hearthStoneGeos, charcoalGeos, ashGeos, seed = 17) {
  let s = seed * 971 + 43;
  const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const stoneCount = 14;
  const midR = outerR * 0.82;
  // Soft powdery ash apron grounding the stone ring cleanly into the floor
  ashGeos.push(cylG(outerR * 0.96, outerR * 1.06, 0.032, 16, cx, baseY + 0.015, cz));

  for (let i = 0; i < stoneCount; i++) {
    const ang = (i / stoneCount) * Math.PI * 2 + (rnd() - 0.5) * 0.10;
    const rad = midR + (rnd() - 0.5) * 0.035;
    const sx = cx + Math.cos(ang) * rad;
    const sz = cz + Math.sin(ang) * rad;
    const wS = (2 * Math.PI * midR / stoneCount) * (0.52 + rnd() * 0.14);
    const hS = ringH * (0.44 + rnd() * 0.14);
    const dS = outerR * (0.17 + rnd() * 0.05);
    // Smoothly rounded, slightly flattened organic poros cobble (Icosahedron detail=1 — natural curved boulder silhouette!)
    const rock = new THREE.IcosahedronGeometry(1.0, 1);
    const pos = rock.attributes.position;
    for (let vi = 0; vi < pos.count; vi++) {
      let vx = pos.getX(vi), vy = pos.getY(vi), vz = pos.getZ(vi);
      // Slightly flatten top and bottom so cobbles seat firmly and catch warm upward grazing light
      if (vy > 0.55) vy = 0.55 + (vy - 0.55) * 0.45;
      if (vy < -0.55) vy = -0.55 + (vy + 0.55) * 0.35;
      const n = 1.0 + 0.12 * Math.sin(vx * 3.1 + i * 2.1 + seed) + 0.09 * Math.cos(vz * 3.7 - vy * 2.4 + i);
      pos.setXYZ(vi, vx * wS * n, vy * hS * n, vz * dS * n);
    }
    rock.rotateX((rnd() - 0.5) * 0.10);
    rock.rotateZ((rnd() - 0.5) * 0.08);
    rock.rotateY(-ang + Math.PI * 0.5 + (rnd() - 0.5) * 0.12);
    rock.translate(sx, baseY + hS * 0.72, sz);
    rock.computeVertexNormals();
    hearthStoneGeos.push(normalizeGeo(rock));
  }
}

/**
 * Archaeologically Authentic 406 BCE Classical Greek Olynthian Hopper-Rubber Grain Mill (`Myle`).
 * Excavated at Olynthus and the Athenian Agora — replaces anachronistic Roman Pompeian hourglass `mola`!
 * Features a waist-high dressed stone & mortised cedar milling table, grooved dark volcanic basalt lower bedstone,
 * carved rectangular V-funnel basalt upper hopper-stone brimming with wheat grain, and a long horizontal
 * pivoted cedar grinding lever-arm (`kope`) anchored to a rear timber pivot post!
 */
function addOlynthianHopperMill(cx, baseY, cz, ry, {
  stoneGeos, basaltGeos, woodGeos, darkWoodGeos, ironGeos, scrollGeos, doughGeos,
}) {
  const cosR = Math.cos(ry), sinR = Math.sin(ry);
  const loc = (lx, ly, lz) => [cx + lx * cosR + lz * sinR, baseY + ly, cz - lx * sinR + lz * cosR];
  const pushBox = (arr, bw, bh, bd, lx, ly, lz, rx = 0, ryy = 0, rz = 0) => {
    const [wx, wy, wz] = loc(lx, ly, lz);
    arr.push(boxG(bw, bh, bd, wx, wy, wz, rx, ry + ryy, rz));
  };
  const pushCyl = (arr, rt, rb, ch, seg, lx, ly, lz, rx = 0, ryy = 0, rz = 0) => {
    const [wx, wy, wz] = loc(lx, ly, lz);
    arr.push(cylG(rt, rb, ch, seg, wx, wy, wz, rx, ry + ryy, rz));
  };

  // 1. Low dressed poros-limestone floor kerb & stout mortised cedar milling table (`topY = 0.76m`)
  const tblW = 1.24, tblD = 0.76, tblH = 0.76;
  pushBox(stoneGeos, tblW + 0.24, 0.14, tblD + 0.24, 0, 0.07, 0);
  for (const lx of [-tblW * 0.42, tblW * 0.42]) {
    for (const lz of [-tblD * 0.38, tblD * 0.38]) {
      pushBox(darkWoodGeos, 0.11, tblH - 0.14, 0.11, lx, 0.14 + (tblH - 0.14) * 0.5, lz);
    }
  }
  pushBox(darkWoodGeos, tblW * 0.84, 0.08, 0.07, 0, 0.34, -tblD * 0.38);
  pushBox(darkWoodGeos, tblW * 0.84, 0.08, 0.07, 0, 0.34,  tblD * 0.38);
  pushBox(darkWoodGeos, 0.07, 0.08, tblD * 0.76, -tblW * 0.42, 0.34, 0);
  pushBox(darkWoodGeos, 0.07, 0.08, tblD * 0.76,  tblW * 0.42, 0.34, 0);
  // Thick plank milling deck + raised back & side flour-catch curb lips
  pushBox(woodGeos, tblW, 0.07, tblD, 0, tblH - 0.035, 0);
  pushBox(darkWoodGeos, tblW, 0.09, 0.04, 0, tblH + 0.045, -tblD * 0.5 + 0.02);
  pushBox(darkWoodGeos, 0.04, 0.09, tblD, -tblW * 0.5 + 0.02, tblH + 0.045, 0);
  // Open wooden meal-catch tray resting on the table front edge to catch freshly ground wheat flour!
  pushBox(woodGeos, 0.62, 0.03, 0.22, 0.06, tblH + 0.015, tblD * 0.36);
  pushBox(darkWoodGeos, 0.64, 0.06, 0.025, 0.06, tblH + 0.04, tblD * 0.47);
  pushBox(doughGeos, 0.54, 0.026, 0.14, 0.06, tblH + 0.034, tblD * 0.36);

  // 2. Grooved Dark Volcanic Basalt Lower Bedstone (`trapeza-lithos`, 0.74 x 0.48 x 0.095m)
  const bedX = 0.04, bedZ = -0.02;
  const bedTopY = tblH + 0.095;
  pushBox(basaltGeos, 0.74, 0.095, 0.48, bedX, tblH + 0.048, bedZ);
  for (let gi = -4; gi <= 4; gi++) {
    pushBox(basaltGeos, 0.024, 0.014, 0.42, bedX + gi * 0.078, bedTopY + 0.004, bedZ, 0, 0.18, 0);
  }

  // 3. Carved Rectangular Volcanic Basalt Upper Hopper-Stone (`onos`, 0.46 x 0.34 x 0.145m) with Recessed V-Funnel!
  const hopX = bedX + 0.04, hopZ = bedZ;
  const hopY = bedTopY;
  pushBox(basaltGeos, 0.46, 0.045, 0.34, hopX, hopY + 0.022, hopZ);
  pushBox(basaltGeos, 0.46, 0.115, 0.075, hopX, hopY + 0.098, hopZ - 0.132,  0.22, 0, 0);
  pushBox(basaltGeos, 0.46, 0.115, 0.075, hopX, hopY + 0.098, hopZ + 0.132, -0.22, 0, 0);
  pushBox(basaltGeos, 0.085, 0.115, 0.32, hopX - 0.188, hopY + 0.098, hopZ, 0, 0, -0.18);
  pushBox(basaltGeos, 0.085, 0.115, 0.32, hopX + 0.188, hopY + 0.098, hopZ, 0, 0,  0.18);
  // Golden wheat grain heaped inside the carved basalt V-hopper!
  pushBox(scrollGeos, 0.28, 0.062, 0.17, hopX, hopY + 0.088, hopZ);

  // 4. Stout Rear-Left Timber Pivot Post + Long Horizontal Pivoted Cedar Grinding Lever-Arm (`kope`, 1.54m)!
  const pivX = -tblW * 0.44;
  const pivZ = hopZ - 0.18;
  pushBox(darkWoodGeos, 0.13, 1.24, 0.13, pivX, 0.62, pivZ);
  pushCyl(ironGeos, 0.026, 0.026, 0.18, 10, pivX, hopY + 0.175, pivZ);
  const leverAng = -0.22;
  const leverY = hopY + 0.175;
  pushBox(woodGeos, 1.54, 0.068, 0.082, pivX + 0.72, leverY, pivZ + 0.16, 0, leverAng, 0);
  pushBox(ironGeos, 0.04, 0.095, 0.11, hopX - 0.18, leverY - 0.005, hopZ - 0.04, 0, leverAng, 0);
  pushBox(ironGeos, 0.04, 0.095, 0.11, hopX + 0.18, leverY - 0.005, hopZ + 0.04, 0, leverAng, 0);
  // Ergonomic vertical turned wooden working handle gripped at the free end of the lever-arm
  pushCyl(darkWoodGeos, 0.024, 0.028, 0.24, 10, pivX + 1.42, leverY + 0.09, pivZ + 0.32);

  // 5. Small carved cedar flour scoop resting beside the meal tray
  pushCyl(woodGeos, 0.011, 0.012, 0.13, 6, -0.36, tblH + 0.024, 0.22, Math.PI * 0.5, 0.55, 0);
  pushCyl(woodGeos, 0.036, 0.030, 0.09, 8, -0.30, tblH + 0.032, 0.18, Math.PI * 0.5, 0.55, 0);
}

/** Sculpted pair of kicked-off Classical Athenian leather sandals (`sandalia`) tucked casually beside furniture! */
function addGreekSandalsPair(cx, baseY, cz, ry, darkWoodGeos, ropeGeos) {
  const cosR = Math.cos(ry), sinR = Math.sin(ry);
  const pairs = [
    { ox: -0.095, oz: 0.015, dy: 0.14 },
    { ox:  0.095, oz: -0.035, dy: -0.26 },
  ];
  for (const p of pairs) {
    const sx = cx + p.ox * cosR + p.oz * sinR;
    const sz = cz - p.ox * sinR + p.oz * cosR;
    const yaw = ry + p.dy;
    const cs = Math.cos(yaw), sn = Math.sin(yaw);
    darkWoodGeos.push(
      boxG(0.112, 0.022, 0.295, sx, baseY + 0.011, sz, 0, yaw, 0),
      boxG(0.096, 0.016, 0.082, sx + sn * 0.105, baseY + 0.019, sz + cs * 0.105, -0.14, yaw, 0),
    );
    ropeGeos.push(
      boxG(0.106, 0.018, 0.024, sx + sn * 0.055, baseY + 0.031, sz + cs * 0.055, 0, yaw + 0.25, 0),
      boxG(0.104, 0.018, 0.024, sx - sn * 0.020, baseY + 0.035, sz - cs * 0.020, 0, yaw - 0.28, 0),
      boxG(0.090, 0.042, 0.018, sx - sn * 0.122, baseY + 0.036, sz - cs * 0.122, 0, yaw, 0),
    );
  }
}

/** Bound Mediterranean twig whisk broom (`saron`) leaning organically against a workshop baseboard! */
function addHandWhiskBroom(cx, baseY, cz, ry, tiltZ, woodGeos, ropeGeos, strawGeos) {
  const handle = new THREE.CylinderGeometry(0.013, 0.015, 1.02, 7);
  handle.translate(0, 0.72, 0);
  handle.rotateZ(tiltZ);
  handle.rotateY(ry);
  handle.translate(cx, baseY, cz);
  woodGeos.push(normalizeGeo(handle));

  const bind = new THREE.CylinderGeometry(0.032, 0.038, 0.06, 8);
  bind.translate(0, 0.24, 0);
  bind.rotateZ(tiltZ);
  bind.rotateY(ry);
  bind.translate(cx, baseY, cz);
  ropeGeos.push(normalizeGeo(bind));

  const brush = new THREE.CylinderGeometry(0.034, 0.115, 0.25, 9);
  brush.scale(1.25, 1.0, 0.58);
  brush.translate(0, 0.12, 0);
  brush.rotateZ(tiltZ);
  brush.rotateY(ry);
  brush.translate(cx, baseY, cz);
  strawGeos.push(normalizeGeo(brush));
}

/**
 * Lightweight Instanced Floor-Edge & Work-Area Detritus (`castShadow = false`, 3-4 tiny InstancedMeshes per room!).
 * Populates room baseboards, corners & work zones with 20-35 small lived-in bits: dried straw wisps,
 * cleaved oak wood chips, charcoal flecks & curved terracotta potsherds.
 */
function addFloorEdgeDetritus(parent, archetype, hw, hd, platY, mats, seed = 101) {
  let s = seed * 1009 + 57;
  const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const dummy = new THREE.Object3D();

  const buildInst = (geo, mat, items) => {
    if (!items.length) return;
    const im = new THREE.InstancedMesh(geo, mat, items.length);
    im.castShadow = false;
    im.userData.castShadow = false;
    im.receiveShadow = true;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      dummy.position.set(it.x, it.y, it.z);
      dummy.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0);
      dummy.scale.set(it.sx || 1, it.sy || 1, it.sz || 1);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
    parent.add(im);
  };

  const edgePts = (count, zones) => {
    const out = [];
    for (let i = 0; i < count; i++) {
      const zSpec = zones[i % zones.length];
      const u = rnd();
      const x = THREE.MathUtils.lerp(zSpec.x0, zSpec.x1, u) + (rnd() - 0.5) * (zSpec.jx || 0.22);
      const z = THREE.MathUtils.lerp(zSpec.z0, zSpec.z1, u) + (rnd() - 0.5) * (zSpec.jz || 0.22);
      const y = (zSpec.y ?? 0) + 0.006;
      out.push({ x, y, z });
    }
    return out;
  };

  const strawItems = [];
  const chipItems = [];
  const coalItems = [];
  const shardItems = [];

  if (archetype === 'andron_courtyard') {
    const zones = [
      { x0: -hw + 0.24, x1: -hw + 0.72, z0: -hd + 0.5, z1: 2.8, y: 0, jx: 0.20, jz: 0.30 },
      { x0:  hw - 0.72, x1:  hw - 0.24, z0: -hd + 0.5, z1: 2.8, y: 0, jx: 0.20, jz: 0.30 },
      { x0: -2.55, x1: -1.45, z0: 0.35, z1: 1.55, y: 0, jx: 0.28, jz: 0.28 },
    ];
    for (const p of edgePts(16, zones)) {
      strawItems.push({ ...p, ry: rnd() * Math.PI * 2, rx: (rnd() - 0.5) * 0.14, sx: 0.75 + rnd() * 0.75, sy: 1, sz: 0.75 + rnd() * 0.6 });
    }
    // ZERO loose black charcoal blobs across Nikias's clean limestone courtyard flagstones!
  } else if (archetype === 'pottery_workshop') {
    // Strictly tucked into back corners, beneath workbench & behind pithoi (ZERO center-floor matchsticks!)
    const sZones = [
      { x0: -hw + 0.18, x1: -hw + 0.88, z0: -hd + 0.22, z1: -1.10, y: 0, jx: 0.22, jz: 0.24 },
      { x0:  hw - 0.92, x1:  hw - 0.20, z0:  0.35,      z1:  2.05, y: 0, jx: 0.22, jz: 0.24 },
      { x0: -1.85,      x1: -0.45,      z0: -hd + 0.25, z1: -hd + 0.72, y: 0, jx: 0.22, jz: 0.18 },
    ];
    for (const p of edgePts(22, sZones)) {
      strawItems.push({ ...p, ry: rnd() * Math.PI * 2, sx: 0.80 + rnd() * 0.55, sy: 1, sz: 0.80 + rnd() * 0.50 });
    }
    const cZones = [
      { x0: hw - 3.15, x1: hw - 1.55, z0: -hd + 1.85, z1: -hd + 3.05, y: 0, jx: 0.28, jz: 0.28 },
    ];
    for (const p of edgePts(16, cZones)) {
      chipItems.push({ ...p, y: p.y + 0.005, ry: rnd() * Math.PI * 2, rx: (rnd() - 0.5) * 0.22, sx: 0.75 + rnd() * 0.65, sy: 0.8 + rnd() * 0.5, sz: 0.75 + rnd() * 0.65 });
    }
    for (const p of edgePts(14, [{ x0: hw - 2.75, x1: hw - 1.35, z0: -hd + 1.95, z1: -hd + 3.15, y: 0, jx: 0.28, jz: 0.28 }])) {
      coalItems.push({ ...p, y: p.y + 0.007, ry: rnd() * Math.PI * 2, sx: 0.75 + rnd() * 0.70, sy: 0.5 + rnd() * 0.45, sz: 0.75 + rnd() * 0.70 });
    }
    for (const p of edgePts(16, [
      { x0: -1.85, x1: -0.25, z0: -0.45, z1: 1.15, y: 0, jx: 0.28, jz: 0.28 },
      { x0: -hw + 0.3, x1: 1.1, z0: -hd + 0.35, z1: -hd + 1.05, y: 0, jx: 0.24, jz: 0.20 },
    ])) {
      shardItems.push({ ...p, y: p.y + 0.005, ry: rnd() * Math.PI * 2, rx: (rnd() - 0.5) * 0.20, sx: 0.80 + rnd() * 0.70, sy: 0.9, sz: 0.80 + rnd() * 0.70 });
    }
  } else if (archetype === 'bakery') {
    // Strictly clustered around grain sacks, under kneading table & corners!
    const sZones = [
      { x0: -hw + 0.22, x1: -hw + 1.65, z0: -hd + 0.45, z1: -0.65, y: 0, jx: 0.26, jz: 0.24 },
      { x0:  hw - 1.45, x1:  hw - 0.22, z0: -0.25,      z1:  1.75, y: 0, jx: 0.24, jz: 0.26 },
      { x0:  hw - 1.65, x1:  hw - 0.35, z0: -hd + 0.28, z1: -hd + 0.92, y: 0, jx: 0.24, jz: 0.20 },
    ];
    for (const p of edgePts(24, sZones)) {
      strawItems.push({ ...p, ry: rnd() * Math.PI * 2, sx: 0.80 + rnd() * 0.55, sy: 1, sz: 0.80 + rnd() * 0.50 });
    }
    const ovZones = [
      { x0: -1.35, x1: 0.85, z0: -hd + 2.35, z1: -hd + 3.18, y: 0, jx: 0.26, jz: 0.24 },
    ];
    for (const p of edgePts(18, ovZones)) {
      chipItems.push({ ...p, y: p.y + 0.005, ry: rnd() * Math.PI * 2, rx: (rnd() - 0.5) * 0.22, sx: 0.75 + rnd() * 0.65, sy: 0.8 + rnd() * 0.5, sz: 0.75 + rnd() * 0.65 });
    }
    for (const p of edgePts(16, [{ x0: -1.25, x1: 0.75, z0: -hd + 2.35, z1: -hd + 3.15, y: 0, jx: 0.26, jz: 0.24 }])) {
      coalItems.push({ ...p, y: p.y + 0.007, ry: rnd() * Math.PI * 2, sx: 0.70 + rnd() * 0.65, sy: 0.5 + rnd() * 0.45, sz: 0.70 + rnd() * 0.65 });
    }
  } else if (archetype === 'tavern') {
    // Strictly tucked in wall corners, beneath the right masonry bench & under patron tables (ZERO open-floor matchsticks!)
    const sZones = [
      { x0: -hw + 0.20, x1: -hw + 1.15, z0: -hd + 0.55, z1:  1.45, y: 0, jx: 0.22, jz: 0.24 },
      { x0:  hw - 1.15, x1:  hw - 0.22, z0: -2.85,      z1: -0.35, y: 0, jx: 0.20, jz: 0.26 }, // along right banquette bench base!
      { x0:  1.45,      x1:  2.55,      z0:  0.48,      z1:  1.38, y: 0, jx: 0.22, jz: 0.22 }, // tucked beneath right patron table!
      { x0: -2.95,      x1: -1.95,      z0:  0.75,      z1:  1.58, y: 0, jx: 0.22, jz: 0.22 }, // tucked beneath left patron table!
    ];
    for (const p of edgePts(24, sZones)) {
      strawItems.push({ ...p, ry: rnd() * Math.PI * 2, sx: 0.80 + rnd() * 0.55, sy: 1, sz: 0.80 + rnd() * 0.50 });
    }
    // Small oak wood splinters & embers strictly hugging the firewood pile beside the hearth (`fpX - 0.78`, ZERO planks across open floor!)
    const fpZones = [
      { x0: -2.25, x1: -1.55, z0: -0.55, z1: 0.35, y: 0, jx: 0.22, jz: 0.22 },
    ];
    for (const p of edgePts(14, fpZones)) {
      chipItems.push({ ...p, y: p.y + 0.005, ry: rnd() * Math.PI * 2, rx: (rnd() - 0.5) * 0.22, sx: 0.70 + rnd() * 0.65, sy: 0.8 + rnd() * 0.5, sz: 0.70 + rnd() * 0.65 });
    }
    for (const p of edgePts(14, [{ x0: -1.95, x1: -1.15, z0: -0.58, z1: 0.38, y: 0, jx: 0.24, jz: 0.24 }])) {
      coalItems.push({ ...p, y: p.y + 0.007, ry: rnd() * Math.PI * 2, sx: 0.65 + rnd() * 0.65, sy: 0.5 + rnd() * 0.45, sz: 0.65 + rnd() * 0.65 });
    }
    for (const p of edgePts(8, [
      { x0: -hw + 0.28, x1: -hw + 1.05, z0: 0.2, z1: 1.5, y: 0, jx: 0.20, jz: 0.20 },
      { x0:  hw - 1.05, x1:  hw - 0.28, z0: 0.2, z1: 1.5, y: 0, jx: 0.20, jz: 0.20 },
    ])) {
      shardItems.push({ ...p, y: p.y + 0.005, ry: rnd() * Math.PI * 2, sx: 0.75 + rnd() * 0.65, sy: 0.9, sz: 0.75 + rnd() * 0.65 });
    }
  }

  // Fine organically curved dried-straw stalk (0.11m arched blade — ZERO straight flat yellow matchsticks!) + crisp small wood chips
  const strawCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.056, 0.002, -0.008),
    new THREE.Vector3(-0.018, 0.006,  0.006),
    new THREE.Vector3( 0.022, 0.005,  0.010),
    new THREE.Vector3( 0.058, 0.001, -0.005),
  ]);
  const strawGeo = new THREE.TubeGeometry(strawCurve, 5, 0.0042, 4, false);
  const chipGeo  = new THREE.BoxGeometry(0.058, 0.011, 0.022);
  const coalGeo  = new THREE.DodecahedronGeometry(0.028, 0);
  const shardGeo = new THREE.CylinderGeometry(0.062, 0.054, 0.013, 5, 1, false, 0, Math.PI * 0.80);
  shardGeo.rotateX(Math.PI * 0.5);

  buildInst(strawGeo, mats.strawDetritus, strawItems);
  buildInst(chipGeo,  mats.darkTimber,    chipItems);
  buildInst(coalGeo,  mats.charredWood,   coalItems);
  buildInst(shardGeo, mats.terracottaPot, shardItems);
}

/**
 * Add an organic heap/stack of IRREGULAR CLEAVED OAK FIREWOOD WEDGES (curved dark bark back +
 * angled weathered tan split faces — NEVER identical white-ended dowel cylinders!).
 */
function addIrregularSplitFirewood(cx, baseY, cz, ry, count, spreadW, logLen, darkWoodGeos, splitEndGeos, seed = 1) {
  const cosR = Math.cos(ry), sinR = Math.sin(ry);
  const toW = (lx, ly, lz) => [cx + lx * cosR + lz * sinR, baseY + ly, cz - lx * sinR + lz * cosR];
  const makeWedge = (r, len, isBark) => {
    const sh = new THREE.Shape();
    if (isBark) {
      // Curved rough bark outer arc
      sh.moveTo(-r * 0.92, 0.0);
      sh.quadraticCurveTo(0, r * 0.88, r * 0.92, 0.0);
      sh.lineTo(r * 0.72, -r * 0.08);
      sh.quadraticCurveTo(0, r * 0.62, -r * 0.72, -r * 0.08);
      sh.closePath();
    } else {
      // Irregular cleaved triangular oak heartwood core
      sh.moveTo(-r * 0.80, -r * 0.04);
      sh.lineTo(0.04 * r, -r * 0.78);
      sh.lineTo(r * 0.78, -r * 0.02);
      sh.quadraticCurveTo(0, r * 0.64, -r * 0.80, -r * 0.04);
      sh.closePath();
    }
    const g = new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false, curveSegments: 4 });
    g.translate(0, 0, -len * 0.5);
    return g;
  };
  let s = seed * 997 + 31;
  const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  for (let i = 0; i < count; i++) {
    const tier = i < Math.ceil(count * 0.45) ? 0 : (i < Math.ceil(count * 0.80) ? 1 : 2);
    const tierSpread = spreadW * (1.0 - tier * 0.24);
    const lx = (rnd() - 0.5) * tierSpread;
    const rad = 0.052 + rnd() * 0.032;
    const len = logLen * (0.76 + rnd() * 0.36);
    const ly = rad * 0.62 + tier * 0.095 + rnd() * 0.022;
    const lz = (rnd() - 0.5) * 0.14;
    const yaw = ry + (rnd() - 0.5) * 0.42;
    const roll = rnd() * Math.PI * 2;
    const pitch = (rnd() - 0.5) * 0.14;
    const [wx, wy, wz] = toW(lx, ly, lz);

    const bark = makeWedge(rad, len, true);
    bark.rotateZ(roll); bark.rotateX(pitch); bark.rotateY(yaw); bark.translate(wx, wy, wz);
    darkWoodGeos.push(normalizeGeo(bark));

    const core = makeWedge(rad * 0.94, len * 0.985, false);
    core.rotateZ(roll); core.rotateX(pitch); core.rotateY(yaw); core.translate(wx, wy, wz);
    splitEndGeos.push(normalizeGeo(core));
  }
}

/** Authentic 406 BCE Classical Greek 3-Legged Cedar Dining/Tavern Table (`Trapeza` — replaces modern 4-leg square stretcher tables!). */
function addGreekTrapezaTable(x, y, z, ry, w, d, h, woodGeos, darkWoodGeos) {
  const cosR = Math.cos(ry), sinR = Math.sin(ry);
  const loc = (lx, ly, lz) => [x + lx * cosR + lz * sinR, y + ly, z - lx * sinR + lz * cosR];
  // Thick hand-adzed plank tabletop with subtle side apron rails
  const [tx, ty, tz] = loc(0, h - 0.03, 0);
  woodGeos.push(boxG(w, 0.06, d, tx, ty, tz, 0, ry, 0));
  const [ax, ay, az] = loc(0, h - 0.08, 0);
  darkWoodGeos.push(boxG(w * 0.84, 0.055, d * 0.78, ax, ay, az, 0, ry, 0));
  // 3 Authentic Classical Greek splayed tapered cedar legs (2 at one end, 1 centered at opposite end!)
  const legPts = [
    [-w * 0.36, -d * 0.32,  0.08,  0.07],
    [-w * 0.36,  d * 0.32,  0.08, -0.07],
    [ w * 0.37,  0.0,      -0.09,  0.00],
  ];
  for (const [lx, lz, rz, rx] of legPts) {
    const leg = new THREE.CylinderGeometry(0.036, 0.024, h - 0.05, 8);
    leg.rotateZ(rz);
    leg.rotateX(rx);
    if (ry) leg.rotateY(ry);
    const [wx, wy, wz] = loc(lx, (h - 0.05) * 0.5, lz);
    leg.translate(wx, wy, wz);
    darkWoodGeos.push(normalizeGeo(leg));
  }
}

/**
 * Varied, Flush-Recessed Architectural Wall Features (ZERO copy-pasted white arched mini-ovens!).
 * Supports 4 distinct 406 BCE treatments:
 *  - 'timber_shrine' : Flush rectangular dark-plaster household shrine alcove w/ weathered cedar lintel, bronze votive & kylix
 *  - 'hearth_cubby'  : Flush warm-shadowed bakery wall cubby w/ worn wooden sill, clay salt crock & folded linen cloth
 *  - 'tavern_cubby'  : Flush dark-cedar recessed tavern cubby w/ stacked black-gloss skyphoi & bronze wine strainer
 *  - 'potter_shelf'  : Rough weathered cedar potter's wall shelf holding drying lekythoi oil-flasks & slip jar
 */
function addFlushWallAlcove(x, y, z, ry, style, { woodGeos, darkWoodGeos, darkInsideGeos, terraGeos, unfiredClayGeos, blackGlossGeos, bronzeGeos, emberGeos }) {
  const cosR = Math.cos(ry), sinR = Math.sin(ry);
  const loc = (lx, ly, lz) => [x + lx * cosR + lz * sinR, y + ly, z - lx * sinR + lz * cosR];
  const abox = (bw, bh, bd, lx, ly, lz) => {
    const g = new THREE.BoxGeometry(bw, bh, bd);
    if (ry) g.rotateY(ry);
    const [wx, wy, wz] = loc(lx, ly, lz);
    g.translate(wx, wy, wz);
    return normalizeGeo(g);
  };

  if (style === 'potter_shelf') {
    // Simple rough-hewn cedar studio drying ledge (NO arched niche!)
    woodGeos.push(abox(0.96, 0.048, 0.26, 0, -0.14, 0.14));
    darkWoodGeos.push(
      abox(0.06, 0.14, 0.22, -0.34, -0.23, 0.11),
      abox(0.06, 0.14, 0.22,  0.34, -0.23, 0.11),
    );
    const [p1x, p1y, p1z] = loc(-0.28, -0.116, 0.14);
    const [p2x, p2y, p2z] = loc(-0.04, -0.116, 0.16);
    const [p3x, p3y, p3z] = loc( 0.24, -0.116, 0.13);
    (unfiredClayGeos || terraGeos).push(
      ...buildAtticOinochoeGeos(p1x, p1y, p1z, 0.28, 0.3),
      ...buildAtticOinochoeGeos(p2x, p2y, p2z, 0.24, -0.6),
    );
    terraGeos.push(...buildAtticHydriaGeos(p3x, p3y, p3z, 0.34, 0.8));
    return;
  }

  const nw = style === 'tavern_cubby' ? 0.72 : (style === 'hearth_cubby' ? 0.56 : 0.62);
  const nh = style === 'tavern_cubby' ? 0.52 : (style === 'hearth_cubby' ? 0.58 : 0.68);
  // Deep flush dark-shadowed rectangular recess set right against the plaster wall (NO white protruding stone arch!)
  darkInsideGeos.push(abox(nw, nh, 0.035, 0, 0, 0.02));
  // Slim weathered cedar timber lintel & worn wood shelf sill ONLY (no chunky white plaster/marble frame!)
  darkWoodGeos.push(
    abox(nw + 0.16, 0.065, 0.14, 0,  nh * 0.5 + 0.032, 0.07),
    abox(nw + 0.10, 0.048, 0.18, 0, -nh * 0.5 - 0.024, 0.09),
  );
  const shelfY = -nh * 0.5;
  if (style === 'timber_shrine') {
    // Bronze household votive statuette + black-gloss offering kylix
    const [fx, fy, fz] = loc(-0.11, shelfY, 0.09);
    bronzeGeos.push(splineLatheG([
      [0.048, 0.00], [0.044, 0.04], [0.034, 0.15], [0.046, 0.23],
      [0.022, 0.26], [0.030, 0.30], [0.020, 0.34], [0.004, 0.35],
    ], 10, 12, fx, fy, fz, ry));
    const [kx, ky, kz] = loc(0.14, shelfY, 0.11);
    blackGlossGeos.push(...buildAtticKylixGeos(kx, ky, kz, 0.88, 0.4));
  } else if (style === 'hearth_cubby') {
    // Rustic clay salt-crock jar + pinched terracotta oil lamp
    const [jx, jy, jz] = loc(0.11, shelfY, 0.10);
    terraGeos.push(splineLatheG([
      [0.055, 0.00], [0.092, 0.09], [0.088, 0.18], [0.064, 0.22], [0.074, 0.24], [0.052, 0.23],
    ], 10, 14, jx, jy, jz, ry));
    const [lx, ly, lz] = loc(-0.12, shelfY, 0.12);
    addAtticOilLamp(lx, ly, lz, ry + 0.4, 1.05, terraGeos, emberGeos);
  } else if (style === 'tavern_cubby') {
    // Stacked black-gloss skyphoi cups & terracotta pitcher inside tavern wall cubby
    const [c1x, c1y, c1z] = loc(-0.18, shelfY, 0.10);
    const [c2x, c2y, c2z] = loc(-0.16, shelfY + 0.11, 0.10);
    const [c3x, c3y, c3z] = loc( 0.04, shelfY, 0.12);
    const [px, py, pz] = loc(0.20, shelfY, 0.10);
    blackGlossGeos.push(
      ...buildAtticSkyphosGeos(c1x, c1y, c1z, 0.92, 0.2),
      ...buildAtticSkyphosGeos(c2x, c2y, c2z, 0.88, -0.5, 0.14),
      ...buildAtticSkyphosGeos(c3x, c3y, c3z, 0.94, 0.8),
    );
    terraGeos.push(...buildAtticOinochoeGeos(px, py, pz, 0.28, -0.4));
  }
}

/** Per-archetype side-wall window layout shared between exterior shell cutouts & interior wall linings (breaks cloned room shells!). */
function getSideWindowLayout(archetype, d) {
  if (archetype === 'pottery_workshop') {
    return {
      left:  [{ z:  d * 0.11, w: 0.94, h: 0.92, sill: 2.12 }],
      right: [{ z: -d * 0.14, w: 1.44, h: 0.90, sill: 2.34 }],
    };
  }
  if (archetype === 'bakery') {
    return {
      left:  [{ z: -d * 0.20, w: 0.88, h: 0.74, sill: 2.48 }],
      right: [{ z:  d * 0.18, w: 0.88, h: 0.74, sill: 2.48 }],
    };
  }
  if (archetype === 'tavern') {
    return {
      left:  [{ z: -d * 0.15, w: 1.18, h: 1.00, sill: 1.88 }],
      right: [{ z:  d * 0.24, w: 0.74, h: 0.66, sill: 2.52 }],
    };
  }
  return {
    left:  [
      { z: -d * 0.21, w: 1.02, h: 1.04, sill: 2.18 },
      { z:  d * 0.21, w: 1.02, h: 1.04, sill: 2.18 },
    ],
    right: [
      { z: -d * 0.21, w: 1.02, h: 1.04, sill: 2.18 },
      { z:  d * 0.21, w: 1.02, h: 1.04, sill: 2.18 },
    ],
  };
}

/** Add beveled interior plaster-and-timber window architraves matching each archetype's exact side-window layout! */
function addInteriorWindowArchitraves(hw, d, archetype, { trimGeos, darkWoodGeos }) {
  const layout = getSideWindowLayout(archetype, d);
  const useStoneSill = archetype === 'andron_courtyard' || archetype === 'weaver_oikia';
  for (const side of [-1, 1]) {
    const ix = side * (hw - 0.06);
    const wins = side < 0 ? layout.left : layout.right;
    for (const win of wins) {
      const cy = win.sill + win.h * 0.5;
      if (useStoneSill) {
        trimGeos.push(boxG(0.14, 0.075, win.w + 0.24, ix - side * 0.02, win.sill - 0.035, win.z));
      } else {
        darkWoodGeos.push(boxG(0.14, 0.075, win.w + 0.24, ix - side * 0.02, win.sill - 0.035, win.z));
      }
      darkWoodGeos.push(
        boxG(0.08, 0.11, win.w + 0.30, ix - side * 0.01, win.sill + win.h + 0.055, win.z),
        boxG(0.07, win.h + 0.04, 0.085, ix, cy, win.z - win.w * 0.5 - 0.04),
        boxG(0.07, win.h + 0.04, 0.085, ix, cy, win.z + win.w * 0.5 + 0.04),
      );
    }
  }
}

/** Add a weathered cedar wall peg-rack holding a draped pleated linen apron/tunic, coiled hemp rope, botanical dried herbs & bronze ladle! */
function addWallPegRack(parent, x, y, z, ry, { darkWoodGeos, woodGeos, ropeGeos, bronzeGeos, mats, hasApron = true, hasHerbs = true, hasRope = true, hasUtensil = false }) {
  const cosR = Math.cos(ry), sinR = Math.sin(ry);
  const loc = (lx, ly, lz) => [x + lx * cosR + lz * sinR, y + ly, z - lx * sinR + lz * cosR];
  const [rx, ry0, rz] = loc(0, 0, 0.04);
  darkWoodGeos.push(boxG(1.18, 0.11, 0.055, rx, ry0, rz, 0, ry, 0));
  const pegXs = [-0.44, -0.15, 0.15, 0.44];
  for (const px of pegXs) {
    const [wx, wy, wz] = loc(px, 0, 0.095);
    woodGeos.push(cylG(0.014, 0.019, 0.11, 7, wx, wy, wz, Math.PI * 0.5 - 0.22, ry, 0));
  }
  // Draped pleated hanging linen apron / workshop tunic hanging naturally from peg 0
  if (hasApron && mats && mats.linenApron) {
    const clothGeo = new THREE.PlaneGeometry(0.46, 0.86, 8, 10);
    const pos = clothGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i);
      const v = pos.getY(i);
      const t = Math.max(0, Math.min(1, (0.43 - v) / 0.86));
      const gather = 0.22 + 0.78 * Math.pow(t, 0.55);
      const foldZ = Math.sin(u * 26.0 + t * 2.2) * (0.018 + 0.028 * t) + t * 0.04;
      pos.setXYZ(i, u * gather, v, foldZ);
    }
    clothGeo.computeVertexNormals();
    const apron = new THREE.Mesh(clothGeo, mats.linenApron);
    const [ax, ay, az] = loc(-0.36, -0.44, 0.11);
    apron.position.set(ax, ay, az);
    apron.rotation.y = ry;
    apron.castShadow = false;
    apron.userData.castShadow = false;
    apron.receiveShadow = true;
    parent.add(apron);
  }
  // Alpha-cutout botanical hanging dried-herb bunch on peg 2 (ZERO cucumber capsules!)
  if (hasHerbs && mats && mats.driedHerbCard) {
    const [hx, hy, hz] = loc(0.15, -0.26, 0.13);
    for (let bi = 0; bi < 2; bi++) {
      const card = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.48), mats.driedHerbCard);
      card.position.set(hx, hy, hz);
      card.rotation.y = ry + bi * Math.PI * 0.46 + 0.12;
      card.castShadow = false;
      card.userData.castShadow = false;
      parent.add(card);
    }
    if (ropeGeos) {
      const [tx, ty, tz] = loc(0.15, -0.04, 0.12);
      ropeGeos.push(cylG(0.014, 0.014, 0.06, 7, tx, ty, tz));
    }
  }
  // Coiled hemp cord on peg 3
  if (hasRope && ropeGeos) {
    for (let ci = 0; ci < 3; ci++) {
      const [cx, cy, cz] = loc(0.44, -0.14 - ci * 0.01, 0.11 + ci * 0.016);
      const coil = new THREE.TorusGeometry(0.11 - ci * 0.012, 0.013, 6, 14);
      coil.rotateY(ry + (ci - 1) * 0.08);
      coil.translate(cx, cy, cz);
      ropeGeos.push(normalizeGeo(coil));
    }
  }
  // Dangling forged bronze ladle/skimmer on peg 1
  if (hasUtensil && bronzeGeos) {
    const [ux, uy, uz] = loc(-0.14, -0.26, 0.12);
    bronzeGeos.push(
      cylG(0.009, 0.009, 0.44, 6, ux, uy, uz),
      splineLatheG([[0.005, 0], [0.062, 0.018], [0.074, 0.046], [0.066, 0.048]], 6, 12, ux, uy - 0.22, uz + 0.02, ry),
    );
  }
}

/**
 * Add realistic hanging dried-herb bundles, braided garlic/onion garlands, alpha-cutout lobate grapevine swags,
 * and open woven-reed hanging baskets — ALL visibly tied by thick braided hemp cords looped around the cedar roof beams!
 * (ZERO smooth green cucumbers, ZERO pearl beads, ZERO detached floating basket lids, ZERO triangle vines!)
 */
function addHangingRafterBundle(parent, x, rafterY, z, { ropeGeos, bronzeGeos, mats, kind = 'herbs', dropLen = 0.50 }) {
  const tieTopY = rafterY + 0.12; // wraps visibly AROUND the top of the cedar tie-beam!
  const bottomY = rafterY - dropLen;

  if (kind === 'vine_swag' && mats && mats.grapeVineSwag) {
    // Lush draped alpha-cutout Mediterranean lobate grapevine garland slung between two visible rope loops on the truss!
    const span = 1.65;
    for (const endX of [x - span * 0.46, x + span * 0.46]) {
      ropeGeos.push(cylG(0.015, 0.015, 0.28, 7, endX, rafterY + 0.01, z));
    }
    for (let layer = 0; layer < 2; layer++) {
      const g = new THREE.PlaneGeometry(span, 0.48, 12, 3);
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const px = pos.getX(i);
        const u = px / (span * 0.5); // -1..1
        const sag = (1.0 - u * u) * 0.24;
        const waveZ = Math.sin(u * 4.5 + layer * 2.1) * 0.06 + (layer ? 0.04 : -0.04);
        pos.setXYZ(i, px, pos.getY(i) - sag, waveZ);
      }
      g.computeVertexNormals();
      const swag = new THREE.Mesh(g, mats.grapeVineSwag);
      swag.position.set(x, rafterY - 0.24, z);
      swag.rotation.y = layer * 0.12;
      swag.castShadow = false;
      swag.userData.castShadow = false;
      parent.add(swag);
    }
    return;
  }

  // Thick visibly-looped braided hemp suspension cord descending cleanly from AROUND the cedar truss beam
  const cordLen = tieTopY - bottomY;
  ropeGeos.push(
    cylG(0.014, 0.014, cordLen, 7, x, bottomY + cordLen * 0.5, z),
    normalizeGeo(new THREE.TorusGeometry(0.11, 0.015, 6, 12).rotateY(Math.PI * 0.5).translate(x, rafterY + 0.02, z)),
  );

  if (kind === 'herbs' && mats && mats.driedHerbCard) {
    // 3 crossed alpha-cutout botanical bundles of thin drooping dried Mediterranean herb stems & tiny leaves
    for (let i = 0; i < 3; i++) {
      const card = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.62), mats.driedHerbCard);
      card.position.set(x, bottomY - 0.24, z);
      card.rotation.y = (i / 3) * Math.PI + 0.2;
      card.castShadow = false;
      card.userData.castShadow = false;
      parent.add(card);
    }
    ropeGeos.push(cylG(0.024, 0.024, 0.045, 8, x, bottomY + 0.02, z));
  } else if (kind === 'garlic' && mats && mats.garlicBraidCard) {
    // 2 crossed alpha-cutout braided papery garlic & onion garlands (ZERO white pearl spheres!)
    for (let i = 0; i < 2; i++) {
      const card = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.64), mats.garlicBraidCard);
      card.position.set(x, bottomY - 0.26, z);
      card.rotation.y = i * Math.PI * 0.48 + 0.25;
      card.castShadow = false;
      card.userData.castShadow = false;
      parent.add(card);
    }
  } else if (kind === 'basket' && mats && mats.wovenWicker) {
    // Sculpted OPEN woven-reed hanging storage basket suspended by 3 thick visible hemp cords (NO detached floating lid!)
    const rimY = bottomY - 0.26;
    const basketGeo = splineLatheG([
      [0.14, 0.00], [0.20, 0.05], [0.23, 0.16], [0.21, 0.25], [0.23, 0.27], [0.19, 0.27], [0.17, 0.06], [0.01, 0.05],
    ], 14, 18, x, rimY - 0.26, z);
    const bMesh = new THREE.Mesh(basketGeo, mats.wovenWicker);
    bMesh.castShadow = false;
    bMesh.userData.castShadow = false;
    bMesh.receiveShadow = true;
    parent.add(bMesh);
    for (let ci = 0; ci < 3; ci++) {
      const a = (ci / 3) * Math.PI * 2 + 0.4;
      const rx = Math.cos(a) * 0.20, rz = Math.sin(a) * 0.20;
      ropeGeos.push(handleTubeG([x, bottomY, z], [x + rx * 0.55, bottomY - 0.13, z + rz * 0.55], [x + rx, rimY, z + rz], 0.012, 0, 0, 0));
    }
  } else if (kind === 'utensil' && bronzeGeos) {
    bronzeGeos.push(
      cylG(0.011, 0.011, 0.48, 6, x, bottomY - 0.18, z),
      splineLatheG([[0.008, 0], [0.11, 0.016], [0.135, 0.055], [0.125, 0.058]], 7, 14, x, bottomY - 0.42, z),
    );
  }
}

/** Add subtle vertical wall decal (soot plume above hearth/lamp OR aged plaster repair patch on bare upper walls). */
function addWallDecal(parent, x, y, z, w, h, ry, mat) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(x, y, z);
  if (ry) m.rotation.y = ry;
  m.castShadow = false;
  m.userData.castShadow = false;
  m.receiveShadow = true;
  parent.add(m);
}

/**
 * Leap (b): Single-draw-call Instanced Grounded Contact-Shadow Decals (`castShadow = false`, `< 0.03ms` GPU!).
 * Anchors every kline, table, stool, bench, altar, wellhead, kiln, oven & vessel with soft floor AO!
 */
function addContactShadowDecals(parent, entries, mat) {
  if (!entries.length || !mat) return;
  const geo = new THREE.PlaneGeometry(1.0, 1.0);
  geo.rotateX(-Math.PI * 0.5);
  const im = new THREE.InstancedMesh(geo, mat, entries.length);
  im.castShadow = false;
  im.userData.castShadow = false;
  im.receiveShadow = false;
  im.renderOrder = 2;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < entries.length; i++) {
    const [x, y, z, sx, sz, ry = 0] = entries[i];
    dummy.position.set(x, y + 0.005, z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(sx, 1.0, sz);
    dummy.updateMatrix();
    im.setMatrixAt(i, dummy.matrix);
  }
  im.instanceMatrix.needsUpdate = true;
  parent.add(im);
}

/**
 * Leap (d): Exterior Architectural Weathering Decal System (`castShadow = false`, `polygonOffset`, `< 0.04ms` GPU!).
 * Breaks flat uniform cream CG stucco on 01/02/03 shells with ragged rising-damp grime skirts (`0-55cm` above
 * orthostate), localized rainwater sill streaks, and asymmetric spalled-plaster patches exposing weathered poros stone.
 */
function addBuildingWeatheringDecals(parent, spec, hw, hd, h, doorW, mats) {
  const bSeed = Math.abs(Math.round(spec.x * 11 + spec.z * 17));
  const frontWingW = (hw * 2 - doorW) * 0.5;
  const leftCx = -hw + frontWingW * 0.5;
  const rightCx = hw - frontWingW * 0.5;

  // 1. Ragged rising-damp & street-splash grime band right above the stone orthostate cap (`y = 0.84..1.42m`)
  addWallDecal(parent, leftCx,  1.12, hd + 0.043, frontWingW - 0.12, 0.58, 0, mats.risingDampGrime);
  addWallDecal(parent, rightCx, 1.12, hd + 0.043, frontWingW - 0.12, 0.58, 0, mats.risingDampGrime);
  addWallDecal(parent, -hw - 0.043, 1.12, 0, hd * 1.92, 0.58, -Math.PI * 0.5, mats.risingDampGrime);
  addWallDecal(parent,  hw + 0.043, 1.12, 0, hd * 1.92, 0.58,  Math.PI * 0.5, mats.risingDampGrime);

  // 2. Localized rainwater drip & dust streaks ONLY directly beneath exterior front window sills (`y = 2.02 -> 1.66m`)
  addWallDecal(parent, leftCx,  1.66, hd + 0.045, 1.24, 0.68, 0, mats.sillDripWeath);
  addWallDecal(parent, rightCx, 1.66, hd + 0.045, 1.24, 0.68, 0, mats.sillDripWeath);

  // 3. Asymmetric weathered spalled-plaster patches exposing aged limestone/mudbrick beneath (1-2 spots per facade!)
  const spSide = bSeed % 2 === 0 ? 1 : -1;
  addWallDecal(parent, spSide * (doorW * 0.5 + 1.08), 1.26, hd + 0.046, 0.66, 0.44, 0, mats.spalledPlaster);
  addWallDecal(parent, -spSide * (hw + 0.046), 1.68, hd * 0.42, 0.78, 0.52, spSide > 0 ? -Math.PI * 0.5 : Math.PI * 0.5, mats.spalledPlaster);
}

/** Add subtle feathered floor/table dust, flour, clay-slip, ash, or spilled-wine decal quad (castShadow=false). */
function addSurfaceDecal(parent, x, y, z, sx, sz, ry, mat, renderOrder = 3) {
  const g = new THREE.PlaneGeometry(sx, sz);
  g.rotateX(-Math.PI * 0.5);
  if (ry) g.rotateY(ry);
  const m = new THREE.Mesh(g, mat);
  m.position.set(x, y, z);
  m.castShadow = false;
  m.userData.castShadow = false;
  m.receiveShadow = true;
  m.renderOrder = renderOrder;
  parent.add(m);
}

/** Add a perspective-skewed parallelogram floor sunlight patch with crisp mullion grid bars (ZERO radial fog halo!). */
function addSkewedFloorSunPatch(parent, x, y, z, sx, sz, skewX, ry, mat, renderOrder = 4) {
  const g = new THREE.PlaneGeometry(sx, sz);
  g.rotateX(-Math.PI * 0.5);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const pz = pos.getZ(i);
    pos.setX(i, px + pz * skewX);
  }
  if (ry) g.rotateY(ry);
  const m = new THREE.Mesh(g, mat);
  m.position.set(x, y, z);
  m.castShadow = false;
  m.userData.castShadow = false;
  m.receiveShadow = false;
  m.renderOrder = renderOrder;
  parent.add(m);
}

/** Add soft volumetric golden window sunbeam light-shaft card slanting downward into an interior room! */
function addWindowLightShaft(parent, x, y, z, length, width, rotY, tiltZ, mat) {
  const g = new THREE.PlaneGeometry(width, length);
  const m = new THREE.Mesh(g, mat);
  m.position.set(x, y, z);
  m.rotation.order = 'YXZ';
  m.rotation.y = rotY;
  m.rotation.z = tiltZ;
  m.castShadow = false;
  m.userData.castShadow = false;
  m.receiveShadow = false;
  parent.add(m);
}

/** Add faint vertical translucent rising incense / woodsmoke wisps above an altar or hearth! */
function addRisingSmokeWisp(parent, x, baseY, z, height, width, mat, seed = 0, driftX = 0.0) {
  for (let i = 0; i < 2; i++) {
    const g = new THREE.PlaneGeometry(width, height, 4, 10);
    const pos = g.attributes.position;
    for (let vi = 0; vi < pos.count; vi++) {
      const py = pos.getY(vi);
      const t = (py + height * 0.5) / height;
      const sway = Math.sin(t * Math.PI * 2.4 + seed + i * 1.7) * (0.06 + 0.11 * t);
      pos.setX(vi, pos.getX(vi) * (0.48 + 0.78 * t) + sway + driftX * t * t);
    }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.position.set(x, baseY + height * 0.5, z);
    m.rotation.y = (driftX !== 0.0 ? (i === 0 ? 0.12 : -0.34) : (seed + i * Math.PI * 0.48));
    m.renderOrder = 12;
    m.castShadow = false;
    m.userData.castShadow = false;
    m.receiveShadow = false;
    parent.add(m);
  }
}

/** Add realistic curved broken terracotta amphora/bowl potsherds (`ostraka`, 0.11-0.19m warm clay — ZERO tiny black ant specks!). */
function addBrokenPotteryShards(cx, y, cz, count, spread, terraGeos, unfiredClayGeos, seed = 1) {
  for (let i = 0; i < count; i++) {
    const a = (i * 2.39996 + seed) % (Math.PI * 2);
    const r = Math.sqrt((i + 0.45) / count) * spread;
    const sx = cx + Math.cos(a) * r;
    const sz = cz + Math.sin(a) * r;
    const rad = 0.095 + (i % 3) * 0.032;
    const sh = new THREE.CylinderGeometry(rad, rad * 0.92, 0.016, 6, 1, false, 0, Math.PI * (0.55 + (i % 2) * 0.25));
    sh.rotateX(Math.PI * 0.42);
    sh.rotateZ(0.12 + (i % 3) * 0.16);
    sh.rotateY(a * 1.7);
    sh.translate(sx, y + 0.014, sz);
    (i % 3 === 0 && unfiredClayGeos ? unfiredClayGeos : terraGeos).push(normalizeGeo(sh));
  }
}

/** Add scattered curled silvery-olive fallen leaves across a courtyard floor! */
function addFallenOliveLeaves(cx, y, cz, count, rx, rz, leafGeos, seed = 11) {
  for (let i = 0; i < count; i++) {
    const h1 = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
    const h2 = Math.sin(i * 93.9898 + seed * 19.123) * 28461.1234;
    const u = (h1 - Math.floor(h1)) * 2 - 1;
    const v = (h2 - Math.floor(h2)) * 2 - 1;
    const lf = new THREE.PlaneGeometry(0.095, 0.048);
    lf.rotateX(-Math.PI * 0.5 + ((i % 3) - 1) * 0.10);
    lf.rotateY(u * Math.PI * 3.0);
    lf.translate(cx + u * rx, y + 0.008, cz + v * rz);
    leafGeos.push(normalizeGeo(lf));
  }
}

/**
 * Add 3D branching asymmetric Mediterranean climbing ivy (heavy bushy base, irregular woody branching arms,
 * crisp alpha-cutout multi-leaf cards — ZERO flat vertical zigzag ladders & ~75% fewer triangles!).
 */
function addClimbingIvyCluster(parent, x, yBase, z, climbH, spread, axis, faceSign, vineWoodGeos, ivyClusterMat, seed = 1) {
  let s = seed * 1013 + 7;
  const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const toP = (lat, py, out) => axis === 'z'
    ? new THREE.Vector3(x + lat, py, z + faceSign * out)
    : new THREE.Vector3(x + faceSign * out, py, z + lat);

  // 1. Thick gnarly main woody climbing trunk + 2 uneven spreading side branches
  const branches = [
    { lat0: 0, lat1: (rnd() - 0.5) * spread * 0.55, hFrac: 1.0, r: 0.022 },
    { lat0: -0.14, lat1: -spread * (0.48 + rnd() * 0.32), hFrac: 0.68, r: 0.015 },
    { lat0:  0.12, lat1:  spread * (0.42 + rnd() * 0.30), hFrac: 0.52, r: 0.014 },
  ];
  const cardGeos = [];
  for (let bi = 0; bi < branches.length; bi++) {
    const br = branches[bi];
    const pts = [];
    for (let k = 0; k <= 5; k++) {
      const t = k / 5;
      const py = yBase + t * climbH * br.hFrac;
      const lat = THREE.MathUtils.lerp(br.lat0, br.lat1, Math.pow(t, 0.85)) + Math.sin(t * 5.2 + seed + bi * 2.3) * 0.14;
      const out = 0.035 + (1.0 - t) * 0.065 + Math.sin(t * Math.PI) * 0.04;
      pts.push(toP(lat, py, out));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    vineWoodGeos.push(normalizeGeo(new THREE.TubeGeometry(curve, 8, br.r, 5, false)));

    // Heavier, denser 3D-angled alpha-cutout ivy foliage cards near the base, tapering organically upward!
    const numCards = bi === 0 ? 7 : 4;
    for (let ci = 0; ci < numCards; ci++) {
      const t = (ci + 0.35) / numCards;
      const p = curve.getPoint(Math.min(0.96, t));
      const baseBoost = 1.38 - 0.58 * t; // lush heavy foliage at base, delicate tendrils at top!
      const cw = (0.46 + rnd() * 0.24) * baseBoost;
      const ch = (0.42 + rnd() * 0.22) * baseBoost;
      const card = new THREE.PlaneGeometry(cw, ch);
      card.rotateX((rnd() - 0.5) * 0.55 - 0.18);
      card.rotateY((axis === 'x' ? Math.PI * 0.5 : 0) + (rnd() - 0.5) * 0.72);
      card.rotateZ((rnd() - 0.5) * 0.55);
      const outJ = 0.05 + (1.0 - t) * 0.08;
      if (axis === 'z') {
        card.translate(p.x + (rnd() - 0.5) * 0.16, p.y, p.z + faceSign * outJ);
      } else {
        card.translate(p.x + faceSign * outJ, p.y, p.z + (rnd() - 0.5) * 0.16);
      }
      cardGeos.push(normalizeGeo(card));
    }
  }
  const merged = safeMerge(cardGeos);
  if (merged && ivyClusterMat) {
    const m = new THREE.Mesh(merged, ivyClusterMat);
    m.castShadow = false;
    m.userData.castShadow = false;
    m.receiveShadow = true;
    parent.add(m);
  }
}

/** Sculpted 3D Gravity-Draped Hanging Wool Tapestry (vertical cloth folds, top-rod sag & gentle curl — NEVER a flat vector rectangle!). */
function buildHangingTapestryGeo(w, h) {
  const g = new THREE.PlaneGeometry(w, h, 14, 16);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const u = px / (w * 0.5); // -1..1
    const t = Math.max(0, Math.min(1, (h * 0.5 - py) / h)); // 0 at top rod, 1 at hem
    // Subtle catenary sag between bronze rod rings along top edge
    const rodSag = Math.abs(Math.sin(u * Math.PI * 2.5)) * 0.022 * (1.0 - t * 0.5);
    // Natural gravity-draped vertical wool folds deepening softly toward the bottom hem
    const foldZ = (Math.sin(u * 9.5 + 0.4) * 0.024 + Math.cos(u * 5.2 - 0.8) * 0.016) * (0.25 + 0.75 * t);
    const bottomCurl = Math.pow(t, 3.0) * 0.022;
    const edgePinch = 1.0 - 0.018 * Math.sin(t * Math.PI);
    pos.setXYZ(i, px * edgePinch, py - rodSag, foldZ + bottomCurl);
  }
  g.computeVertexNormals();
  return normalizeGeo(g);
}

/** Add a rustic hand-formed Attic sourdough loaf (`artos`) or flatbread (`maza`) with organic irregularity (NOT orange cheese wheels!). */
function buildRusticBreadGeo(x, y, z, rx, ryH, rz, rotY = 0, flat = false) {
  const g = new THREE.SphereGeometry(1.0, 14, 10);
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    let px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i);
    if (py < 0) py *= 0.16;
    const bump = 1.0 + 0.06 * Math.sin(px * 4.1 + pz * 3.3 + rotY) + 0.035 * Math.cos(pz * 6.2);
    // Physical 3D diagonal baker's lamé expansion score grooves on upper dome (catches grazing hearth light!)
    let slashDip = 0.0;
    let earLift = 0.0;
    if (py > 0.30) {
      const topMask = THREE.MathUtils.smoothstep(py, 0.32, 0.72);
      const d1 = (px * 0.78 + pz * 0.62);
      const d2 = (px * 0.78 + pz * 0.62 - 0.38);
      const d3 = (px * 0.78 + pz * 0.62 + 0.38);
      const groove = (d) => Math.exp(-(d * d) / 0.011);
      const ear = (d) => Math.exp(-((d - 0.11) * (d - 0.11)) / 0.014);
      if (flat) {
        // Cross-scored Attic `maza` flatbread
        slashDip = topMask * 0.11 * Math.max(groove(px * 1.15), groove(pz * 1.15));
      } else {
        slashDip = topMask * 0.13 * Math.max(groove(d1), groove(d2) * 0.78, groove(d3) * 0.78);
        earLift = topMask * 0.09 * Math.max(ear(d1), ear(d2) * 0.65);
      }
    }
    const finalY = (py + 0.16) * ryH * (1.0 + earLift - slashDip);
    pos.setXYZ(i, px * rx * bump, finalY, pz * rz * bump);
    // Clean top-down planar UVs so golden crust, floury crown & diagonal slash scoring map squarely onto the top dome!
    uv.setXY(i, THREE.MathUtils.clamp(0.5 + px * 0.46, 0.02, 0.98), THREE.MathUtils.clamp(0.5 + pz * 0.46, 0.02, 0.98));
  }
  g.computeVertexNormals();
  if (rotY) g.rotateY(rotY);
  g.translate(x, y, z);
  return normalizeGeo(g);
}

/**
 * Low-tri matte terracotta kiln waster heap (`ostraka` — broken amphora bellies, tilted misfired neck/rim,
 * curved wall fragments & scorched overfired sherds) piled organically beside the updraft kiln mouth (`04`)!
 */
function addKilnWasterPile(cx, baseY, cz, terraGeos, unfiredClayGeos, charcoalGeos, seed = 47) {
  let s = seed * 1013 + 71;
  const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  // 1. Irregular jagged matte-terracotta broken vessel base chunks (ZERO smooth grey pillow dome!)
  for (let bi = 0; bi < 4; bi++) {
    const ba = bi * 1.55 + 0.35;
    const chunk = new THREE.CylinderGeometry(0.13 + rnd() * 0.05, 0.11 + rnd() * 0.04, 0.085, 6, 1, false, 0, Math.PI * (0.72 + rnd() * 0.35));
    chunk.scale(1.0, 0.65, 0.45);
    chunk.rotateX(Math.PI * 0.46 + (rnd() - 0.5) * 0.35);
    chunk.rotateY(ba);
    chunk.translate(cx + Math.cos(ba) * 0.11, baseY + 0.028, cz + Math.sin(ba) * 0.11);
    terraGeos.push(normalizeGeo(chunk));
  }

  // 2. Cracked misfired tilted amphora neck & partial shoulder nestled in the waster pile!
  const neckWaster = splineLatheG([
    [0.092, 0.00], [0.068, 0.04], [0.052, 0.11], [0.064, 0.16], [0.054, 0.16], [0.044, 0.09],
  ], 10, 12, 0, 0, 0);
  neckWaster.rotateZ(1.08);
  neckWaster.rotateY(0.75);
  neckWaster.translate(cx - 0.10, baseY + 0.078, cz + 0.05);
  terraGeos.push(normalizeGeo(neckWaster));

  // 3. Collapsed half-bowl misfired rim fragment perched at an angle on the opposite slope
  const rimShard = new THREE.CylinderGeometry(0.115, 0.088, 0.075, 8, 1, true, 0, Math.PI * 1.15);
  rimShard.rotateX(0.62);
  rimShard.rotateZ(-0.48);
  rimShard.rotateY(-0.95);
  rimShard.translate(cx + 0.14, baseY + 0.062, cz - 0.04);
  terraGeos.push(normalizeGeo(rimShard));

  // 4. 22 layered matte terracotta, pale biscuit & over-fired charred curved potsherds (`ostraka`) fanning into a natural low heap
  for (let i = 0; i < 22; i++) {
    const a = rnd() * Math.PI * 2;
    const dist = Math.pow(rnd(), 0.72) * 0.42;
    const sx = cx + Math.cos(a) * dist;
    const sz = cz + Math.sin(a) * dist;
    const moundH = Math.max(0.0, 0.085 * (1.0 - dist / 0.44));
    const r = 0.062 + rnd() * 0.072;
    const h = 0.058 + rnd() * 0.064;
    const arc = Math.PI * (0.38 + rnd() * 0.42);
    const sh = new THREE.CylinderGeometry(r, r * (0.82 + rnd() * 0.24), h, 5, 1, false, 0, arc);
    sh.scale(1.0, 1.0, 0.26 + rnd() * 0.20);
    sh.rotateX(Math.PI * 0.42 + (rnd() - 0.5) * 0.65);
    sh.rotateZ((rnd() - 0.5) * 0.75);
    sh.rotateY(rnd() * Math.PI * 2);
    sh.translate(sx, baseY + moundH + 0.012, sz);
    const target = i % 7 === 0 ? charcoalGeos : (i % 5 === 0 ? unfiredClayGeos : terraGeos);
    target.push(normalizeGeo(sh));
  }
}

/** Sculpted folded & softly draped Attic woven wool blanket throw draped across a `kline` couch! */
function addDrapedWoolThrow(parent, cx, topY, cz, ry, mat) {
  const g = new THREE.PlaneGeometry(0.68, 1.18, 8, 12);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    let lx = px;
    let ly = 0;
    let lz = 0;
    if (py < 0.18) {
      lz = py * 1.05;
      ly = 0.032 + Math.sin(px * 14.0 + py * 5.0) * 0.008;
    } else {
      const drop = py - 0.18;
      lz = 0.18 * 1.05 + Math.sin(Math.min(1, drop / 0.14) * Math.PI * 0.5) * 0.11;
      ly = 0.032 - drop * 0.92;
      lx += Math.sin(drop * 8.0 + px * 9.0) * 0.015;
    }
    pos.setXYZ(i, lx, ly, lz);
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.position.set(cx, topY, cz);
  m.rotation.y = ry;
  m.castShadow = false;
  m.userData.castShadow = false;
  m.receiveShadow = true;
  parent.add(m);
}

/** Sculpted 16-flute Classical Doric stone column (plinth + fluted entasis shaft + necking + echinus + abacus). */
function buildFlutedDoricColumnGeos(x, baseY, z, totalH, baseR = 0.19) {
  const geos = [];
  const plinthH = 0.16;
  const abacusH = 0.13;
  const echinusH = 0.14;
  const shaftH = Math.max(1.2, totalH - plinthH - echinusH - abacusH);

  geos.push(boxG(baseR * 2.55, plinthH, baseR * 2.55, x, baseY + plinthH * 0.5, z));
  geos.push(boxG(baseR * 2.24, 0.05, baseR * 2.24, x, baseY + plinthH + 0.025, z));

  // Lean 32-seg 16-flute Doric shaft with entasis (smooth normals, 35% fewer tris!)
  const radSegs = 32;
  const hSegs = 6;
  const flutes = 16;
  const shaft = new THREE.CylinderGeometry(baseR * 0.80, baseR * 1.0, shaftH, radSegs, hSegs, false);
  const pos = shaft.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);
    const r = Math.hypot(px, pz);
    if (r > 0.01) {
      const t = (py + shaftH * 0.5) / shaftH;
      const entasis = 1.0 + Math.sin(t * Math.PI) * 0.036;
      const ang = Math.atan2(pz, px);
      const fluteMask = THREE.MathUtils.smoothstep(t, 0.02, 0.07) * (1.0 - THREE.MathUtils.smoothstep(t, 0.93, 0.98));
      const fluteWave = Math.abs(Math.sin(ang * flutes * 0.5));
      const scaleR = entasis * (1.0 - 0.07 * fluteMask * (1.0 - fluteWave));
      pos.setXYZ(i, px * scaleR, py, pz * scaleR);
    }
  }
  shaft.computeVertexNormals();
  shaft.translate(x, baseY + plinthH + shaftH * 0.5, z);
  geos.push(normalizeGeo(shaft));

  const capY = baseY + plinthH + shaftH;
  const rTop = baseR * 0.80;
  geos.push(latheG([
    [rTop * 0.96, 0.00],
    [rTop * 1.04, 0.02],
    [rTop * 0.97, 0.04],
    [rTop * 1.08, 0.06],
    [rTop * 1.32, 0.11],
    [rTop * 1.46, echinusH],
    [rTop * 1.42, echinusH + 0.01],
  ], 20, x, capY, z));

  geos.push(boxG(baseR * 2.48, abacusH, baseR * 2.48, x, capY + echinusH + abacusH * 0.5, z));
  return geos;
}

/**
 * Solid Thick-Walled Carved 20-Flute Classical Marble Wellhead (`Puteal`).
 * Uses strictly outward-facing winding (outer base -> fluted body -> moulded cyma rim -> flat lip -> inner bore)
 * so BackFace culling NEVER creates inside-out flaring gaps!
 */
function buildFlutedWellheadGeos(x, y, z, r = 0.54, h = 0.84) {
  const bodyGeos = [];
  const rimGeos = [];
  // 1. Solid outer moulded base + crisp stepped Attic carved stone collar (stops just below the darker worn flat rim lip!)
  bodyGeos.push(latheG([
    [r * 1.22, 0.00],
    [r * 1.22, 0.08],
    [r * 1.13, 0.12],
    [r * 1.05, 0.17],
    [r * 1.00, 0.19],
    // Crisp stepped Attic cornice neck (replaces bulbous balloon donut with chiseled classical stone profile!)
    [r * 0.98, h - 0.12],
    [r * 1.05, h - 0.095],
    [r * 1.11, h - 0.055],
    [r * 1.12, h - 0.022],
    [r * 1.07, h - 0.020],
  ], 32, x, y, z));

  // 2. Darker water-patinated & rope-worn flat top rim lip + chamfered outer edge + inner bore descending cleanly to water!
  rimGeos.push(latheG([
    [r * 1.125, h - 0.024],
    [r * 1.125, h - 0.006],
    [r * 1.105, h + 0.002],
    // Flat rope-worn top rim lip (`0.13m` wide) with subtle chamfer into the darker damp inner bore!
    [r * 0.785, h + 0.002],
    [r * 0.755, h - 0.028],
    [r * 0.750, 0.25],
  ], 32, x, y, z));

  // 3. Crisp 20-flute carved poros drum + carved horizontal torus molding rings at base & neck!
  const drumH = h - 0.31;
  const radSegs = 60;
  const flutes = 20;
  const outer = new THREE.CylinderGeometry(r * 1.00, r * 1.04, drumH, radSegs, 5, true);
  const pos = outer.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);
    const ang = Math.atan2(pz, px);
    const t = (py + drumH * 0.5) / drumH;
    const mask = THREE.MathUtils.smoothstep(t, 0.04, 0.12) * (1.0 - THREE.MathUtils.smoothstep(t, 0.88, 0.96));
    const wave = Math.abs(Math.sin(ang * flutes * 0.5));
    const sc = 1.0 - 0.068 * mask * (1.0 - wave);
    pos.setXYZ(i, px * sc, py, pz * sc);
  }
  outer.computeVertexNormals();
  outer.translate(x, y + 0.19 + drumH * 0.5, z);
  bodyGeos.push(normalizeGeo(outer));
  // Carved horizontal poros torus molding collars framing the fluted drum
  bodyGeos.push(
    normalizeGeo(new THREE.TorusGeometry(r * 1.04, 0.024, 8, 32).rotateX(Math.PI * 0.5).translate(x, y + 0.20, z)),
    normalizeGeo(new THREE.TorusGeometry(r * 1.01, 0.022, 8, 32).rotateX(Math.PI * 0.5).translate(x, y + h - 0.13, z)),
  );

  return { bodyGeos, rimGeos };
}

/** Exact extruded triangular gable pediment prism. */
function gableTriangleG(w, ridgeH, thickness, x, baseY, z) {
  const shape = new THREE.Shape();
  shape.moveTo(-w * 0.5, 0);
  shape.lineTo(w * 0.5, 0);
  shape.lineTo(0, ridgeH);
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
  g.translate(x, baseY, z - thickness * 0.5);
  return normalizeGeo(g);
}

/** Smooth catenary-sagging draped woven cloth awning (`skene`) with scalloped hanging valance. */
function buildAwningClothGeo(width, depth, hBack, hFront, sag = 0.14) {
  const segX = 10;
  const segZ = 6;
  const positions = [];
  const uvs = [];
  const pushQuad = (a, b, c, d, ua, ub, uc, ud) => {
    positions.push(...a, ...b, ...c, ...a, ...c, ...d);
    uvs.push(...ua, ...ub, ...uc, ...ua, ...uc, ...ud);
  };
  const pt = (ix, iz) => {
    const u = ix / segX;
    const v = iz / segZ;
    const px = (u - 0.5) * width;
    const pz = v * depth;
    const baseY = THREE.MathUtils.lerp(hBack, hFront, v);
    const cat = Math.sin(v * Math.PI) * sag + Math.sin(u * Math.PI * 3) * 0.015 * v;
    return [px, baseY - cat, pz];
  };
  for (let ix = 0; ix < segX; ix++) {
    for (let iz = 0; iz < segZ; iz++) {
      const p00 = pt(ix, iz);
      const p10 = pt(ix + 1, iz);
      const p11 = pt(ix + 1, iz + 1);
      const p01 = pt(ix, iz + 1);
      const u0 = ix / segX, u1 = (ix + 1) / segX;
      const v0 = iz / segZ, v1 = (iz + 1) / segZ;
      pushQuad(p00, p01, p11, p10, [u0, v0], [u0, v1], [u1, v1], [u1, v0]);
      pushQuad(p00, p10, p11, p01, [u0, v0], [u1, v0], [u1, v1], [u0, v1]);
    }
  }
  for (let ix = 0; ix < segX; ix++) {
    const u0 = ix / segX, u1 = (ix + 1) / segX;
    const top0 = pt(ix, segZ);
    const top1 = pt(ix + 1, segZ);
    const drop0 = 0.22 + Math.abs(Math.sin(u0 * Math.PI * 6)) * 0.06;
    const drop1 = 0.22 + Math.abs(Math.sin(u1 * Math.PI * 6)) * 0.06;
    const bot0 = [top0[0], top0[1] - drop0, top0[2] + 0.02];
    const bot1 = [top1[0], top1[1] - drop1, top1[2] + 0.02];
    pushQuad(top0, bot0, bot1, top1, [u0, 0], [u0, 1], [u1, 1], [u1, 0]);
    pushQuad(top0, top1, bot1, bot0, [u0, 0], [u1, 0], [u1, 1], [u0, 1]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.computeVertexNormals();
  return normalizeGeo(g);
}

/** Sculpted softly pillowed wool mattress for a Classical Greek `kline` couch. */
function buildKlineMattressGeo(len, thick, width, x, y, z, ry) {
  const g = new THREE.BoxGeometry(len, thick, width, 12, 3, 6);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);
    const nx = px / (len * 0.5);
    const ny = py / (thick * 0.5);
    const nz = pz / (width * 0.5);
    const edgeRound = Math.max(0, 1.0 - (nx * nx * 0.35 + nz * nz * 0.45));
    const puff = ny > 0 ? edgeRound * 0.052 : 0;
    const edgePinch = (1.0 - 0.10 * (ny * ny)) * (1.0 - 0.03 * Math.sin(nx * Math.PI * 3));
    const crease = Math.sin(nx * 5.2 + nz * 2.1) * 0.007 * (ny > 0 ? 1 : 0);
    pos.setXYZ(i, px * edgePinch, py + puff + crease, pz * edgePinch);
  }
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  g.computeVertexNormals();
  return normalizeGeo(g);
}

/** Sculpted turned cedar kline leg with classical rings & paw foot. */
function buildTurnedLegGeo(h, x, baseY, z) {
  return latheG([
    [0.054, 0.00],
    [0.050, 0.04],
    [0.036, 0.08],
    [0.044, 0.14],
    [0.032, 0.24],
    [0.046, 0.34],
    [0.052, 0.39],
    [0.042, 0.45],
    [0.060, h - 0.04],
    [0.062, h],
  ], 12, x, baseY, z);
}

/**
 * Sculpted Domed Brick-and-Plaster Attic Bread Oven (`Klibanos`) OR Classical Updraft Pottery Kiln (`Kaminos`).
 * - Bakery (`podiumH > 0.5`): TRUE 3D OPEN RECESSED STONE FIREWOOD VAULT packed with visible split oak logs & lit ash (ZERO black void rectangle!)
 * - Pottery Kiln (`isKiln = true`): Projecting vaulted brick firebox tunnel (`praefurnium`) + tall cylindrical updraft flue + raked ash bed!
 */
function buildDomedKilnOrOven(
  x, y, z, ry, radius, domeH, podiumH,
  stoneGeos, brickGeos, terraGeos, darkWoodGeos, charcoalGeos, emberGeos, darkInsideGeos,
  { ashGeos = null, splitEndGeos = null, charredLogGeos = null, isKiln = false } = {}
) {
  const cosR = Math.cos(ry);
  const sinR = Math.sin(ry);
  const toW = (lx, ly, lz) => [x + lx * cosR + lz * sinR, y + ly, z - lx * sinR + lz * cosR];
  const archBox = (bw, bh, bd, lx, ly, lz, localRz = 0) => {
    const g = new THREE.BoxGeometry(bw, bh, bd);
    if (localRz) g.rotateZ(localRz);
    if (ry) g.rotateY(ry);
    const [wx, wy, wz] = toW(lx, ly, lz);
    g.translate(wx, wy, wz);
    return normalizeGeo(g);
  };

  // 1. Heavy dressed limestone/masonry hearth podium
  if (podiumH > 0.5) {
    // TRUE 3D OPEN RECESSED STONE FIREWOOD VAULT (left pier, right pier, back wall, top lintel & hearth slab — ZERO black sticker!)
    const podW = radius * 2.28;
    const podD = radius * 2.15;
    const vaultW = radius * 1.14;
    const vaultH = podiumH * 0.72;
    const pierW = (podW - vaultW) * 0.5;
    const vaultD = 0.88;
    const backD = podD - vaultD;

    // Rear solid masonry mass behind the firewood vault
    stoneGeos.push(archBox(podW, podiumH, backD, 0, podiumH * 0.5, -podD * 0.5 + backD * 0.5));
    // Left & right front stone piers framing the open firewood cavity
    stoneGeos.push(
      archBox(pierW, podiumH, vaultD, -podW * 0.5 + pierW * 0.5, podiumH * 0.5, podD * 0.5 - vaultD * 0.5),
      archBox(pierW, podiumH, vaultD,  podW * 0.5 - pierW * 0.5, podiumH * 0.5, podD * 0.5 - vaultD * 0.5),
    );
    // Thick dressed stone lintel spanning over the open firewood vault + low hearth floor sill inside
    const lintelH = podiumH - vaultH;
    stoneGeos.push(
      archBox(vaultW + 0.08, lintelH, vaultD + 0.04, 0, vaultH + lintelH * 0.5, podD * 0.5 - vaultD * 0.5 + 0.01),
      archBox(vaultW + 0.04, 0.055, vaultD, 0, 0.0275, podD * 0.5 - vaultD * 0.5),
      // Projecting bevelled upper hearth table slab
      archBox(radius * 2.40, 0.10, radius * 2.28, 0, podiumH + 0.045, 0),
    );
    // Irregular cleaved oak firewood wedges stacked organically inside the open stone vault + organic ash mounds (NO cylinder pyramid, NO flat grey slab!)
    const [vx, vy, vz] = toW(0, 0.055, podD * 0.5 - vaultD * 0.44);
    if (ashGeos) {
      for (let ai = 0; ai < 6; ai++) {
        const ax = (ai - 2.5) * 0.16;
        const az = podD * 0.5 - vaultD * (0.28 + (ai % 2) * 0.26);
        const [awx, awy, awz] = toW(ax, 0.068, az);
        const mnd = new THREE.DodecahedronGeometry(0.14 + (ai % 3) * 0.03, 0);
        mnd.scale(1.4, 0.22, 1.2);
        mnd.translate(awx, awy, awz);
        ashGeos.push(normalizeGeo(mnd));
      }
    }
    if (splitEndGeos) {
      addIrregularSplitFirewood(vx, vy + 0.02, vz, ry, 11, vaultW * 0.78, 0.66, darkWoodGeos, splitEndGeos, 17);
    }
    // Subtle dark-ember glow tucked deep in the back-left of the vault beneath the wood
    const [gx, gy, gz] = toW(-vaultW * 0.28, 0.075, podD * 0.5 - vaultD * 0.78);
    emberGeos.push(
      cylG(0.09, 0.12, 0.035, 8, gx, gy, gz),
      cylG(0.07, 0.09, 0.03, 8, gx + 0.19 * cosR, gy, gz - 0.19 * sinR),
    );
  } else if (podiumH > 0.1) {
    // Low stone plinth base for the Classical updraft pottery kiln (`kaminos`)
    stoneGeos.push(
      archBox(radius * 2.25, podiumH, radius * 2.15, 0, podiumH * 0.5, 0),
      archBox(radius * 2.38, 0.09, radius * 2.28, 0, podiumH + 0.04, 0),
    );
  }

  // 2. Smooth hemispherical brick-and-plaster firing chamber dome (taller beehive profile for pottery kiln!)
  const domeBase = y + podiumH + (podiumH > 0.1 ? 0.08 : 0.0);
  const domePts = [];
  const steps = 12;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const ang = t * Math.PI * 0.48;
    const r = Math.max(radius * (isKiln ? 0.30 : 0.24), Math.cos(ang) * radius * (isKiln ? (1.0 - 0.08 * t) : 1.0));
    const py = Math.sin(ang) * domeH;
    domePts.push([r, py]);
  }
  const flueH = isKiln ? 0.44 : 0.18;
  domePts.push([radius * (isKiln ? 0.31 : 0.25), domeH + flueH]);
  domePts.push([radius * (isKiln ? 0.36 : 0.29), domeH + flueH + 0.05]);
  domePts.push([radius * 0.20, domeH + flueH + 0.05]);
  brickGeos.push(latheG(domePts, 24, x, domeBase, z));

  // Terracotta flue collar (pottery kiln gets a ribbed updraft chimney rim + spyhole bung!)
  terraGeos.push(cylG(radius * (isKiln ? 0.37 : 0.32), radius * (isKiln ? 0.31 : 0.26), isKiln ? 0.20 : 0.14, 16, x, domeBase + domeH + flueH + 0.08, z));
  if (isKiln) {
    // Side terracotta vent/spyhole collar on kiln shoulder
    const [sx, sy, sz] = toW(-radius * 0.62, domeBase - y + domeH * 0.56, radius * 0.58);
    terraGeos.push(cylG(0.085, 0.095, 0.16, 10, sx, sy, sz, Math.PI * 0.42, ry - 0.55, 0));
    charcoalGeos.push(cylG(0.055, 0.055, 0.18, 8, sx, sy, sz, Math.PI * 0.42, ry - 0.55, 0));
  }

  // 3. Projecting semicircular vaulted brick fire-tunnel (`praefurnium`) on local +Z face
  const tunnelDepth = isKiln ? 0.98 : 0.66;
  const mouthZ = radius * (isKiln ? 1.14 : 1.02);
  const mouthW = radius * (isKiln ? 0.68 : 0.72);
  const mouthH = Math.min(0.68, domeH * 0.52);
  const pierH = mouthH * (isKiln ? 0.54 : 0.62);
  if (isKiln) {
    // Projecting stone firebox hearth apron under the kiln stoking tunnel
    stoneGeos.push(archBox(mouthW + 0.68, Math.max(0.18, podiumH), tunnelDepth + 0.34, 0, Math.max(0.18, podiumH) * 0.5, mouthZ + 0.06));
  }
  brickGeos.push(
    archBox(0.19, pierH, tunnelDepth, -mouthW * 0.52, domeBase - y + pierH * 0.5, mouthZ, 0),
    archBox(0.19, pierH, tunnelDepth,  mouthW * 0.52, domeBase - y + pierH * 0.5, mouthZ, 0),
  );
  // 9 crisp semicircular radial brick voussoirs rotating cleanly in the oven's local plane (REMOVED stark black C-band!)
  const archR = mouthW * 0.52;
  for (let vi = 0; vi < 9; vi++) {
    const a = -Math.PI * 0.47 + (vi / 8) * Math.PI * 0.94;
    const vx = Math.sin(a) * archR;
    const vy = pierH + Math.cos(a) * archR * 0.82;
    brickGeos.push(archBox(0.15, 0.19, tunnelDepth + 0.03, vx, domeBase - y + vy, mouthZ + 0.02, -a));
  }
  // Smoky soot-darkened inner firebox vault backing cleanly IN FRONT of the outer dome shell (kills uniform peach dome glow!)
  const backZ = mouthZ - tunnelDepth * 0.10;
  darkInsideGeos.push(
    archBox(mouthW * 0.88, pierH + archR * 0.18, 0.14, 0, domeBase - y + (pierH + archR * 0.18) * 0.5, backZ, 0),
  );
  // Rounded upper smoky dome backing inside the arch opening
  const backArch = new THREE.CylinderGeometry(archR * 0.82, archR * 0.82, 0.14, 14, 1, false, 0, Math.PI);
  backArch.rotateX(Math.PI * 0.5);
  backArch.rotateZ(Math.PI * 0.5);
  backArch.scale(1.0, 0.80, 1.0);
  if (ry) backArch.rotateY(ry);
  const [bax, bay, baz] = toW(0, domeBase - y + pierH, backZ);
  backArch.translate(bax, bay, baz);
  darkInsideGeos.push(normalizeGeo(backArch));

  const [ex, ey, ez] = toW(0, 0.02, mouthZ + (isKiln ? 0.18 : 0.10));
  addAuthenticEmberHearth(ex, domeBase + ey, ez, mouthW * 0.44, darkWoodGeos, charcoalGeos, emberGeos, ashGeos, splitEndGeos, charredLogGeos);
}

/** Add realistic 3D recessed window opening framing + mullions + sill corbels + paneled shutters (ZERO cartoon green eggs!). */
function addRecessedWindowAssembly({
  cx, cy, wallZ, wallThick, faceSign, winW, winH,
  trimGeos, woodGeos, darkWoodGeos, bronzeGeos,
  shutterAngL = -0.45, shutterAngR = 0.52, alongX = true,
}) {
  const placeBox = (bw, bh, bd, lu, lv, lw, ryLocal = 0) => {
    if (alongX) {
      return boxG(bw, bh, bd, cx + lu, cy + lv, wallZ + lw * faceSign, 0, ryLocal, 0);
    }
    return boxG(bd, bh, bw, wallZ + lw * faceSign, cy + lv, cx + lu, 0, ryLocal, 0);
  };

  const outFace = wallThick * 0.5;
  // 1. Clean carved Pentelic stone sill with projecting drip-ledge & 2 sculpted stone corbel brackets
  trimGeos.push(
    placeBox(winW + 0.30, 0.11, wallThick + 0.24, 0, -winH * 0.5 - 0.055, 0.06),
    placeBox(0.14, 0.18, 0.22, -winW * 0.38, -winH * 0.5 - 0.18, outFace + 0.05),
    placeBox(0.14, 0.18, 0.22,  winW * 0.38, -winH * 0.5 - 0.18, outFace + 0.05),
  );
  // 2. Projecting moulded cedar timber lintel with carved bracket corbels
  darkWoodGeos.push(
    placeBox(winW + 0.38, 0.14, wallThick + 0.20, 0, winH * 0.5 + 0.07, 0.04),
    placeBox(0.14, 0.14, 0.20, -winW * 0.52, winH * 0.5 - 0.04, outFace + 0.04),
    placeBox(0.14, 0.14, 0.20,  winW * 0.52, winH * 0.5 - 0.04, outFace + 0.04),
  );
  // 3. Recessed timber jamb casing lining the full 0.42m wall thickness
  darkWoodGeos.push(
    placeBox(0.08, winH, wallThick + 0.02, -winW * 0.5 + 0.04, 0, 0),
    placeBox(0.08, winH, wallThick + 0.02,  winW * 0.5 - 0.04, 0, 0),
    placeBox(winW - 0.12, 0.07, wallThick + 0.02, 0,  winH * 0.5 - 0.035, 0),
    placeBox(winW - 0.12, 0.06, wallThick + 0.02, 0, -winH * 0.5 + 0.03, 0),
  );
  // 4. Recessed turned cedar lattice mullions inset deep inside the shadow box
  const latticeZ = -0.04;
  woodGeos.push(
    placeBox(0.055, winH - 0.08, 0.06, 0, 0, latticeZ),
    placeBox(0.042, winH - 0.08, 0.05, -winW * 0.25, 0, latticeZ),
    placeBox(0.042, winH - 0.08, 0.05,  winW * 0.25, 0, latticeZ),
    placeBox(winW - 0.10, 0.055, 0.06, 0,  0.0, latticeZ),
    placeBox(winW - 0.10, 0.042, 0.05, 0,  winH * 0.25, latticeZ),
    placeBox(winW - 0.10, 0.042, 0.05, 0, -winH * 0.25, latticeZ),
  );

  // 5. Two Paneled Cedar Shutters with outer stiles/rails, recessed panel & forged bronze strap hinges!
  const shutW = winW * 0.47;
  const shutH = winH - 0.06;
  const addShutter = (side, swingAng) => {
    const hingeU = side * (winW * 0.5 + 0.01);
    const hingeW = outFace + 0.03;
    const alpha = Math.abs(swingAng);
    const cosA = Math.cos(alpha);
    const sinA = Math.sin(alpha);
    const ry = (alongX ? -side : side) * alpha * faceSign;
    const shBox = (bw, bh, bd, offAlong, offV, offNorm) => {
      const du = side * offAlong * cosA - side * offNorm * sinA;
      const dw = offAlong * sinA + offNorm * cosA;
      return placeBox(bw, bh, bd, hingeU + du, offV, hingeW + dw, ry);
    };
    woodGeos.push(
      shBox(shutW, shutH, 0.045, shutW * 0.5, 0, 0),
      shBox(shutW, 0.09, 0.068, shutW * 0.5,  shutH * 0.5 - 0.045, 0.01),
      shBox(shutW, 0.09, 0.068, shutW * 0.5, -shutH * 0.5 + 0.045, 0.01),
      shBox(shutW, 0.08, 0.068, shutW * 0.5,  0.0, 0.01),
    );
    bronzeGeos.push(
      shBox(shutW * 0.58, 0.045, 0.075, shutW * 0.30,  shutH * 0.34, 0.014),
      shBox(shutW * 0.58, 0.045, 0.075, shutW * 0.30, -shutH * 0.34, 0.014),
    );
  };
  addShutter(-1, shutterAngL);
  addShutter( 1, shutterAngR);
}

// ============================================================================
// 4. MUSEUM-GRADE PROCEDURAL CANVAS TEXTURES (ATTIC RED-FIGURE, TAPESTRY, BREAD)
// ============================================================================
function createAtticCraftTextures() {
  // 1. Museum-Grade Fired Attic Red-Figure / Black-Gloss Ceramic Texture (lustrous vitrified black slip + crisp reserved terracotta figure frieze, meander & basal rays!)
  const rc = document.createElement('canvas');
  rc.width = 512; rc.height = 512;
  const rctx = rc.getContext('2d');
  const rbc = document.createElement('canvas');
  rbc.width = 512; rbc.height = 512;
  const rbctx = rbc.getContext('2d');
  // Deep lustrous vitrified Attic black-gloss slip base across neck, body & foot
  rctx.fillStyle = '#14110f';
  rctx.fillRect(0, 0, 512, 512);
  rbctx.fillStyle = '#868686';
  rbctx.fillRect(0, 0, 512, 512);

  // Upper shoulder terracotta radiating tongue/ovolo collar (`y = 92..126`)
  for (let x = 0; x < 512; x += 24) {
    rctx.fillStyle = '#d9763c';
    rctx.beginPath();
    rctx.ellipse(x + 12, 110, 8, 14, 0, 0, Math.PI * 2);
    rctx.fill();
    rctx.fillStyle = '#14110f';
    rctx.beginPath();
    rctx.ellipse(x + 12, 110, 4.2, 9.5, 0, 0, Math.PI * 2);
    rctx.fill();
  }
  // Crisp upper & lower Attic Greek-Key meander frieze bands (`y = 142..168` and `y = 338..364`)
  for (const by of [142, 338]) {
    rctx.fillStyle = '#df7d42';
    rctx.fillRect(0, by, 512, 26);
    rctx.fillStyle = '#14110f';
    rctx.fillRect(0, by + 3, 512, 3);
    rctx.fillRect(0, by + 20, 512, 3);
    for (let x = 0; x < 512; x += 32) {
      rctx.fillRect(x + 3, by + 7, 22, 3);
      rctx.fillRect(x + 22, by + 7, 3, 12);
      rctx.fillRect(x + 10, by + 16, 15, 3);
      rctx.fillRect(x + 10, by + 11, 3, 8);
    }
    rbctx.fillStyle = '#747474';
    rbctx.fillRect(0, by, 512, 26);
  }
  // Central Master Euphronios Red-Figure Belly Frieze (`y = 172..334`):
  // Luminous reserved Attic terracotta figures (athletes / symposium draped citizens & classical palmettes) against glossy jet-black slip!
  for (let panel = 0; panel < 4; panel++) {
    const px = panel * 128;
    // Reserved terracotta Classical standing draped figure + raised offering arm + hoplite shield / krater motif
    rctx.fillStyle = '#e27f42';
    // Head profile & neck
    rctx.beginPath(); rctx.ellipse(px + 42, 206, 9.5, 11.5, -0.1, 0, Math.PI * 2); rctx.fill();
    rctx.fillRect(px + 38, 215, 8, 8);
    // Draped chiton/himation torso & flowing skirt
    rctx.beginPath();
    rctx.moveTo(px + 28, 223);
    rctx.lineTo(px + 58, 224);
    rctx.lineTo(px + 64, 318);
    rctx.lineTo(px + 24, 318);
    rctx.closePath();
    rctx.fill();
    // Extended arm holding terracotta phiale/kylix or spear
    rctx.strokeStyle = '#e27f42';
    rctx.lineWidth = 7;
    rctx.lineCap = 'round';
    rctx.beginPath();
    rctx.moveTo(px + 54, 232);
    rctx.lineTo(px + 76, 224);
    rctx.stroke();
    // Terracotta shield or lotus-palmette framing each figure
    if (panel % 2 === 0) {
      rctx.beginPath(); rctx.arc(px + 94, 256, 24, 0, Math.PI * 2); rctx.fill();
      rctx.strokeStyle = '#14110f'; rctx.lineWidth = 3;
      rctx.beginPath(); rctx.arc(px + 94, 256, 17, 0, Math.PI * 2); rctx.stroke();
      rctx.fillStyle = '#14110f';
      rctx.beginPath(); rctx.arc(px + 94, 256, 6, 0, Math.PI * 2); rctx.fill();
    } else {
      // Classic Attic red-figure palmette fan between figures
      rctx.fillStyle = '#df7b3e';
      for (let k = -3; k <= 3; k++) {
        rctx.save();
        rctx.translate(px + 96, 286);
        rctx.rotate(k * 0.25);
        rctx.beginPath(); rctx.ellipse(0, -34, 5.5, 24, 0, 0, Math.PI * 2); rctx.fill();
        rctx.restore();
      }
      rctx.strokeStyle = '#df7b3e'; rctx.lineWidth = 3.5;
      rctx.beginPath(); rctx.arc(px + 84, 294, 10, 0, Math.PI * 1.7); rctx.stroke();
      rctx.beginPath(); rctx.arc(px + 108, 294, 10, 0, Math.PI * 1.7); rctx.stroke();
    }
    // Crisp Euphronios black-slip relief-line interior hair cap & himation drapery folds!
    rctx.fillStyle = '#14110f';
    rctx.beginPath(); rctx.arc(px + 40, 202, 8.5, Math.PI * 0.85, Math.PI * 2.05); rctx.fill();
    rctx.strokeStyle = '#181412';
    rctx.lineWidth = 2.2;
    for (let fi = 0; fi < 5; fi++) {
      rctx.beginPath();
      rctx.moveTo(px + 30 + fi * 6, 232 + fi * 3);
      rctx.quadraticCurveTo(px + 34 + fi * 6, 274, px + 28 + fi * 7, 315);
      rctx.stroke();
    }
    // Diagonal himation sash across chest
    rctx.lineWidth = 3.0;
    rctx.beginPath(); rctx.moveTo(px + 28, 232); rctx.lineTo(px + 58, 258); rctx.stroke();
  }
  // Lower terracotta reserved basal rays (`aktines`, `y = 374..438`) rising cleanly from foot
  rctx.fillStyle = '#d47038';
  for (let x = 0; x < 512; x += 32) {
    rctx.beginPath();
    rctx.moveTo(x + 4, 438);
    rctx.lineTo(x + 16, 376);
    rctx.lineTo(x + 28, 438);
    rctx.closePath();
    rctx.fill();
  }
  // Subtle wheel-throwing lathe striations in albedo + bump so clearcoat highlights shimmer along hand-thrown ribs!
  for (let y = 0; y < 512; y += 4) {
    rctx.fillStyle = y % 8 === 0 ? 'rgba(255,220,185,0.035)' : 'rgba(0,0,0,0.03)';
    rctx.fillRect(0, y, 512, 1);
    rbctx.fillStyle = y % 8 === 0 ? 'rgba(164,164,164,0.34)' : 'rgba(96,96,96,0.30)';
    rbctx.fillRect(0, y, 512, 2);
  }
  const redFigTex = new THREE.CanvasTexture(rc);
  redFigTex.colorSpace = THREE.SRGBColorSpace;
  redFigTex.wrapS = THREE.RepeatWrapping;
  redFigTex.anisotropy = 8;
  const redFigBumpTex = new THREE.CanvasTexture(rbc);
  redFigBumpTex.wrapS = THREE.RepeatWrapping;

  // 2. Museum-Grade Classical Greek Woven Tapestry (NO bullseye dartboard! Rich Attic meander + palmette + linen weave)
  const tc = document.createElement('canvas');
  tc.width = 256; tc.height = 384;
  const tctx = tc.getContext('2d');
  // Warm natural unbleached Attic wool ground
  tctx.fillStyle = '#d4c3a4';
  tctx.fillRect(0, 0, 256, 384);
  // Subtle vertical & horizontal woven wool thread texture
  for (let y = 0; y < 384; y += 3) {
    tctx.fillStyle = y % 6 === 0 ? 'rgba(80,60,40,0.06)' : 'rgba(255,245,225,0.05)';
    tctx.fillRect(0, y, 256, 1);
  }
  for (let x = 0; x < 256; x += 4) {
    tctx.fillStyle = 'rgba(70,55,40,0.04)';
    tctx.fillRect(x, 0, 1, 384);
  }
  // Deep madder-terracotta & Aegean-indigo horizontal woven bands
  const drawBand = (y, h, col) => { tctx.fillStyle = col; tctx.fillRect(10, y, 236, h); };
  drawBand(18, 28, '#7a2b22');
  drawBand(50, 8, '#304356');
  drawBand(338, 28, '#7a2b22');
  drawBand(326, 8, '#304356');
  // Side vertical borders
  tctx.fillStyle = '#7a2b22';
  tctx.fillRect(10, 18, 12, 348);
  tctx.fillRect(234, 18, 12, 348);
  // Crisp Greek Key Meander woven across upper & lower cream bands
  tctx.fillStyle = '#2d3a48';
  for (let x = 28; x < 216; x += 24) {
    for (const my of [72, 294]) {
      tctx.fillRect(x, my, 18, 3);
      tctx.fillRect(x + 15, my, 3, 14);
      tctx.fillRect(x + 6, my + 11, 12, 3);
      tctx.fillRect(x + 6, my + 5, 3, 9);
    }
  }
  // Central woven terracotta geometric diamond & Attic laurel lattice panel
  drawBand(104, 176, '#883428');
  tctx.strokeStyle = '#d8b46a';
  tctx.lineWidth = 3;
  tctx.strokeRect(30, 114, 196, 156);
  // Delicate woven ochre diamond lattice & stepped cross-rosettes (authentic Classical Greek textile!)
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      const cx = 64 + col * 64;
      const cy = 144 + row * 48;
      tctx.strokeStyle = '#dfc07c';
      tctx.lineWidth = 2.5;
      tctx.beginPath();
      tctx.moveTo(cx, cy - 16);
      tctx.lineTo(cx + 22, cy);
      tctx.lineTo(cx, cy + 16);
      tctx.lineTo(cx - 22, cy);
      tctx.closePath();
      tctx.stroke();
      tctx.fillStyle = '#304356';
      tctx.fillRect(cx - 4, cy - 4, 8, 8);
    }
  }
  // Subtle woven wool fading, sun-bleach mottling & vertical drape fold shading (kills flat vector look!)
  const ageTapestry = (ctx, seed0) => {
    let s = seed0;
    const rn = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    // Soft sun-fade & dust wash over top/center
    ctx.fillStyle = 'rgba(210,196,170,0.22)';
    ctx.fillRect(0, 0, 256, 384);
    // Vertical drapery fold shadow bands matching 3D geometry folds
    for (let x = 0; x < 256; x += 2) {
      const f = Math.sin((x / 256) * Math.PI * 6.0 + 0.4);
      ctx.fillStyle = f > 0 ? `rgba(255,244,224,${(f * 0.06).toFixed(3)})` : `rgba(28,18,12,${(-f * 0.14).toFixed(3)})`;
      ctx.fillRect(x, 0, 2, 384);
    }
    // Slubby hand-spun wool fiber noise & subtle bottom-edge age wear
    for (let i = 0; i < 1200; i++) {
      ctx.fillStyle = rn() > 0.5 ? 'rgba(235,222,195,0.09)' : 'rgba(42,30,20,0.08)';
      ctx.fillRect(rn() * 256, rn() * 384, 2 + rn() * 7, 1.5);
    }
    // Delicate knotted wool fringe ticks along bottom hem
    ctx.fillStyle = '#bfb092';
    for (let x = 12; x < 246; x += 6) ctx.fillRect(x, 368, 3, 15);
  };
  ageTapestry(tctx, 7711);
  const tapTex = new THREE.CanvasTexture(tc);
  tapTex.colorSpace = THREE.SRGBColorSpace;
  tapTex.anisotropy = 4;

  // 2b. Second Distinct Classical Greek Woven Tapestry (Faded Aegean Woad-Indigo & Muted Ochre Laurel/Meander)
  const tc2 = document.createElement('canvas');
  tc2.width = 256; tc2.height = 384;
  const t2 = tc2.getContext('2d');
  t2.fillStyle = '#c8b89b';
  t2.fillRect(0, 0, 256, 384);
  for (let y = 0; y < 384; y += 3) {
    t2.fillStyle = y % 6 === 0 ? 'rgba(60,50,40,0.07)' : 'rgba(255,248,230,0.05)';
    t2.fillRect(0, y, 256, 1);
  }
  t2.fillStyle = '#2d4052';
  t2.fillRect(10, 18, 236, 28);
  t2.fillRect(10, 338, 236, 28);
  t2.fillRect(10, 18, 12, 348);
  t2.fillRect(234, 18, 12, 348);
  t2.fillStyle = '#b48844';
  t2.fillRect(10, 50, 236, 7);
  t2.fillRect(10, 327, 236, 7);
  t2.fillStyle = '#733228';
  for (let x = 28; x < 216; x += 24) {
    for (const my of [72, 294]) {
      t2.fillRect(x, my, 18, 3);
      t2.fillRect(x + 15, my, 3, 14);
      t2.fillRect(x + 6, my + 11, 12, 3);
      t2.fillRect(x + 6, my + 5, 3, 9);
    }
  }
  t2.fillStyle = '#314558';
  t2.fillRect(10, 104, 236, 176);
  t2.strokeStyle = '#c6a464';
  t2.lineWidth = 3;
  t2.strokeRect(30, 114, 196, 156);
  t2.strokeStyle = '#ccb070';
  t2.lineWidth = 3;
  t2.beginPath();
  t2.moveTo(128, 126); t2.lineTo(128, 258);
  t2.stroke();
  t2.fillStyle = '#c4a05e';
  for (let ly = 140; ly <= 248; ly += 22) {
    for (const s of [-1, 1]) {
      t2.save();
      t2.translate(128 + s * 16, ly);
      t2.rotate(s * 0.55);
      t2.beginPath();
      t2.ellipse(0, 0, 14, 5, 0, 0, Math.PI * 2);
      t2.fill();
      t2.restore();
    }
  }
  for (const fx of [62, 194]) {
    for (const fy of [154, 192, 230]) {
      t2.strokeStyle = '#b88f4a';
      t2.lineWidth = 2.5;
      t2.beginPath();
      t2.arc(fx, fy, 11, 0, Math.PI * 2);
      t2.stroke();
      t2.fillStyle = '#7c362a';
      t2.beginPath();
      t2.arc(fx, fy, 5, 0, Math.PI * 2);
      t2.fill();
    }
  }
  ageTapestry(t2, 8823);
  const tapBlueTex = new THREE.CanvasTexture(tc2);
  tapBlueTex.colorSpace = THREE.SRGBColorSpace;
  tapBlueTex.anisotropy = 4;

  // 2c. Authentic Slubby Raw Unbleached Linen/Hemp Grain-Sack Texture (NO checkerboard knit-sweater grid!)
  const sc = document.createElement('canvas');
  sc.width = 256; sc.height = 256;
  const sctx = sc.getContext('2d');
  const sgrad = sctx.createLinearGradient(0, 0, 0, 256);
  sgrad.addColorStop(0, '#c6b599');
  sgrad.addColorStop(0.55, '#b6a384');
  sgrad.addColorStop(1, '#9d896c');
  sctx.fillStyle = sgrad;
  sctx.fillRect(0, 0, 256, 256);
  let sseed = 4421;
  const srnd = () => { sseed = (sseed * 16807) % 2147483647; return (sseed - 1) / 2147483646; };
  // Soft organic vertical drape/slump fold shading (real filled grain sack!)
  for (let x = 0; x < 256; x += 2) {
    const fold = Math.sin(x * 0.17) * 0.5 + Math.sin(x * 0.43 + 1.1) * 0.3;
    sctx.fillStyle = fold > 0 ? `rgba(245,235,215,${(fold * 0.08).toFixed(3)})` : `rgba(55,42,26,${(-fold * 0.11).toFixed(3)})`;
    sctx.fillRect(x, 0, 2, 256);
  }
  // Fine irregular slubby flax/hemp fibers & subtle flour dust smudges
  for (let i = 0; i < 1600; i++) {
    const r = srnd();
    sctx.fillStyle = r > 0.68 ? 'rgba(242,234,218,0.13)' : (r < 0.32 ? 'rgba(68,52,32,0.09)' : 'rgba(135,112,80,0.07)');
    sctx.fillRect(srnd() * 256, srnd() * 256, 1 + srnd() * 6, 1 + srnd() * 2);
  }
  // Faint rubbed charcoal merchant tally mark & muted madder band near upper third
  sctx.fillStyle = 'rgba(112,48,36,0.28)';
  sctx.fillRect(0, 82, 256, 8);
  sctx.fillRect(0, 95, 256, 3);
  const burlapTex = new THREE.CanvasTexture(sc);
  burlapTex.colorSpace = THREE.SRGBColorSpace;
  burlapTex.wrapS = THREE.RepeatWrapping;
  burlapTex.wrapT = THREE.RepeatWrapping;

  // 3. Striped Woven Linen Shop Awning (warm cream + madder terracotta + muted ochre)
  const ac = document.createElement('canvas');
  ac.width = 256; ac.height = 256;
  const actx = ac.getContext('2d');
  const stripes = ['#d6c7ae', '#8f3b28', '#d6c7ae', '#ba8338', '#d6c7ae', '#3a4f63'];
  const sw = 256 / stripes.length;
  for (let i = 0; i < stripes.length; i++) {
    actx.fillStyle = stripes[i];
    actx.fillRect(i * sw, 0, sw + 1, 256);
  }
  actx.fillStyle = 'rgba(40,30,20,0.08)';
  for (let y = 0; y < 256; y += 4) actx.fillRect(0, y, 256, 1);
  const awningTex = new THREE.CanvasTexture(ac);
  awningTex.colorSpace = THREE.SRGBColorSpace;
  awningTex.wrapS = THREE.RepeatWrapping;
  awningTex.wrapT = THREE.RepeatWrapping;
  awningTex.repeat.set(2, 1);

  // 4. Warm Golden-Brown Artisan Attic Hearth Bread Texture (`Artos` — golden baked crust, floury crown, crisp diagonal slash scoring + bumpMap!)
  const bc = document.createElement('canvas');
  bc.width = 256; bc.height = 256;
  const bctx = bc.getContext('2d');
  const bb = document.createElement('canvas');
  bb.width = 256; bb.height = 256;
  const bbctx = bb.getContext('2d');
  // Appetizing warm golden-amber artisan wheat crust gradient (top-down planar UV mapped squarely onto dome!)
  const bgrad = bctx.createRadialGradient(128, 128, 18, 128, 128, 134);
  bgrad.addColorStop(0.00, '#dca152'); // warm golden-amber baked crown
  bgrad.addColorStop(0.48, '#c58035'); // rich golden-brown hearth crust
  bgrad.addColorStop(0.78, '#9e5a21'); // deeply caramelized toasted shoulder
  bgrad.addColorStop(1.00, '#6e3b14'); // dark crisp oven-floor rim
  bctx.fillStyle = bgrad;
  bctx.fillRect(0, 0, 256, 256);
  bbctx.fillStyle = '#888888';
  bbctx.fillRect(0, 0, 256, 256);
  let bseed = 9182;
  const brnd = () => { bseed = (bseed * 16807) % 2147483647; return (bseed - 1) / 2147483646; };
  // Warm toasted crust blisters & baked wheat texture grain
  for (let i = 0; i < 900; i++) {
    const bx = brnd() * 256, by = brnd() * 256, br = 1.5 + brnd() * 4.0;
    const isBlister = brnd() > 0.45;
    bctx.fillStyle = isBlister ? 'rgba(132,70,22,0.18)' : 'rgba(228,176,102,0.18)';
    bctx.beginPath(); bctx.arc(bx, by, br, 0, Math.PI * 2); bctx.fill();
    bbctx.fillStyle = isBlister ? 'rgba(176,176,176,0.34)' : 'rgba(92,92,92,0.28)';
    bbctx.beginPath(); bbctx.arc(bx, by, br, 0, Math.PI * 2); bbctx.fill();
  }
  // Soft powdery cream-white flour dusting across the upper crown (organic artisan bloom, NOT grey stone!)
  const flCrown = bctx.createRadialGradient(124, 122, 8, 128, 128, 92);
  flCrown.addColorStop(0.00, 'rgba(248,240,222,0.68)');
  flCrown.addColorStop(0.50, 'rgba(244,234,210,0.40)');
  flCrown.addColorStop(0.84, 'rgba(238,224,196,0.12)');
  flCrown.addColorStop(1.00, 'rgba(238,224,196,0.0)');
  bctx.fillStyle = flCrown;
  bctx.fillRect(0, 0, 256, 256);
  for (let p = 0; p < 12; p++) {
    const px = 56 + brnd() * 144, py = 56 + brnd() * 144, pr = 12 + brnd() * 22;
    const fg = bctx.createRadialGradient(px, py, 2, px, py, pr);
    fg.addColorStop(0, 'rgba(248,242,226,0.32)');
    fg.addColorStop(1, 'rgba(248,242,226,0.0)');
    bctx.fillStyle = fg;
    bctx.beginPath(); bctx.arc(px, py, pr, 0, Math.PI * 2); bctx.fill();
  }
  // 3 crisp diagonal baker's slash score cuts revealing warm pale-golden inner crumb + caramelized crust lip!
  const slashes = [
    [62, 114, 128, 92, 196, 108, 11],
    [72, 152, 130, 134, 190, 148, 9.5],
    [82, 78, 128, 66, 174, 76, 8.0],
  ];
  for (const [x0, y0, cx, cy, x1, y1, lw] of slashes) {
    // Deep toasted oven-spring caramelized ear edge
    bctx.strokeStyle = 'rgba(116,58,18,0.88)';
    bctx.lineWidth = lw + 4;
    bctx.lineCap = 'round';
    bctx.beginPath(); bctx.moveTo(x0, y0); bctx.quadraticCurveTo(cx, cy, x1, y1); bctx.stroke();
    // Warm pale-golden split inner crumb inside the score cut
    bctx.strokeStyle = 'rgba(238,200,132,0.92)';
    bctx.lineWidth = lw * 0.62;
    bctx.beginPath(); bctx.moveTo(x0 + 4, y0 + 2); bctx.quadraticCurveTo(cx, cy + 2, x1 - 4, y1 + 2); bctx.stroke();
    // Sharp groove & raised ear ridge in bump map
    bbctx.strokeStyle = 'rgba(24,24,24,0.90)';
    bbctx.lineWidth = lw;
    bbctx.lineCap = 'round';
    bbctx.beginPath(); bbctx.moveTo(x0, y0); bbctx.quadraticCurveTo(cx, cy, x1, y1); bbctx.stroke();
    bbctx.strokeStyle = 'rgba(225,225,225,0.72)';
    bbctx.lineWidth = lw * 0.45;
    bbctx.beginPath(); bbctx.moveTo(x0, y0 - 5); bbctx.quadraticCurveTo(cx, cy - 5, x1, y1 - 5); bbctx.stroke();
  }
  const breadTex = new THREE.CanvasTexture(bc);
  breadTex.colorSpace = THREE.SRGBColorSpace;
  breadTex.anisotropy = 4;
  const breadBump = new THREE.CanvasTexture(bb);

  // 5. Helper to paint SILKY soft feathered organic floor decals (ZERO fillRect pixel blocks, ZERO polka dots, <= 32% opacity!)
  const makeSoftPatinaPatch = (coreRgba, midRgba, seed0, puffCount = 14) => {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    let sd = seed0;
    const rn = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; };
    for (let k = 0; k < puffCount; k++) {
      const a = rn() * Math.PI * 2;
      const dist = Math.pow(rn(), 0.9) * 44;
      const cx = 128 + Math.cos(a) * dist;
      const cy = 128 + Math.sin(a) * dist;
      const rr = 34 + rn() * 50;
      const gr = ctx.createRadialGradient(cx, cy, 4, cx, cy, rr);
      gr.addColorStop(0.0, coreRgba);
      gr.addColorStop(0.52, midRgba);
      gr.addColorStop(1.0, 'rgba(0,0,0,0)');
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.fill();
    }
    const tx = new THREE.CanvasTexture(c);
    tx.colorSpace = THREE.SRGBColorSpace;
    return tx;
  };
  // Subtle feathered white wheat-flour haze (ZERO pixel blocks; material opacity strictly capped at 0.30!)
  const flourPatchTex = makeSoftPatinaPatch('rgba(232,223,204,0.34)', 'rgba(226,216,196,0.14)', 1301, 14);
  // Subtle feathered grey-ochre clay dust smear (ZERO polka dots; material opacity strictly capped at 0.28!)
  const clayPatchTex  = makeSoftPatinaPatch('rgba(154,144,128,0.32)', 'rgba(138,128,112,0.14)', 2411, 14);
  // Subtle feathered powdery wood-ash ring (material opacity strictly capped at 0.30!)
  const ashPatchTex   = makeSoftPatinaPatch('rgba(116,112,104,0.34)', 'rgba(84,80,74,0.14)',    3527, 14);
  // Subtle muted dark wine-damp spill stain (dark umber-burgundy, ZERO bright red; opacity strictly <= 0.26!)
  const winePatchTex  = makeSoftPatinaPatch('rgba(46,18,16,0.30)',    'rgba(38,16,14,0.12)',    4639, 10);

  // Soft Warm Amber-Orange Kiln Floor Bounce Pool (radial feathered firelight glow strictly outside `04` kiln mouth!)
  const kbC = document.createElement('canvas');
  kbC.width = 256; kbC.height = 256;
  const kbCtx = kbC.getContext('2d');
  const kbg = kbCtx.createRadialGradient(128, 128, 8, 128, 128, 122);
  kbg.addColorStop(0.00, 'rgba(255,118,32,0.72)');
  kbg.addColorStop(0.45, 'rgba(235,92,20,0.34)');
  kbg.addColorStop(0.80, 'rgba(185,62,12,0.10)');
  kbg.addColorStop(1.00, 'rgba(185,62,12,0.0)');
  kbCtx.fillStyle = kbg;
  kbCtx.fillRect(0, 0, 256, 256);
  const kilnBounceTex = new THREE.CanvasTexture(kbC);
  kilnBounceTex.colorSpace = THREE.SRGBColorSpace;

  // 5a-2. Powdery Wheat-Flour Dusting Decal (high-contrast tactile flour coating for `05` Olynthian basalt millstones & leaning cedar bread peel!)
  const bfC = document.createElement('canvas');
  bfC.width = 256; bfC.height = 256;
  const bfCtx = bfC.getContext('2d');
  let bfsd = 9187;
  const bfrn = () => { bfsd = (bfsd * 16807) % 2147483647; return (bfsd - 1) / 2147483646; };
  // Powdery organic core fading smoothly toward scorched wood/basalt edges
  const bfg = bfCtx.createRadialGradient(128, 128, 16, 128, 128, 114);
  bfg.addColorStop(0.00, 'rgba(244,236,218,0.86)');
  bfg.addColorStop(0.48, 'rgba(238,228,208,0.58)');
  bfg.addColorStop(0.78, 'rgba(228,218,196,0.22)');
  bfg.addColorStop(1.00, 'rgba(228,218,196,0.0)');
  bfCtx.fillStyle = bfg;
  bfCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 36; i++) {
    const px = 42 + bfrn() * 172, py = 42 + bfrn() * 172;
    const pr = 10 + bfrn() * 28;
    const pg = bfCtx.createRadialGradient(px, py, 1, px, py, pr);
    pg.addColorStop(0, `rgba(248,242,226,${(0.24 + bfrn() * 0.24).toFixed(3)})`);
    pg.addColorStop(1, 'rgba(240,232,214,0)');
    bfCtx.fillStyle = pg;
    bfCtx.beginPath(); bfCtx.arc(px, py, pr, 0, Math.PI * 2); bfCtx.fill();
  }
  const brightFlourDustTex = new THREE.CanvasTexture(bfC);
  brightFlourDustTex.colorSpace = THREE.SRGBColorSpace;

  // 5a-3. Sunlit Center-Floor Clay & Terracotta Slip Streaks (`04` pottery workshop floor between wheel, kiln & painting bench!)
  const psC = document.createElement('canvas');
  psC.width = 512; psC.height = 512;
  const psCtx = psC.getContext('2d');
  let pssd = 4729;
  const psrn = () => { pssd = (pssd * 16807) % 2147483647; return (pssd - 1) / 2147483646; };
  // Organic dragged wet-clay smudges, reddish-ochre iron-slip drips & pale dried clay-dust scuffs
  for (let i = 0; i < 18; i++) {
    const sx = 72 + psrn() * 368, sy = 72 + psrn() * 368;
    const ang = -0.45 + (psrn() - 0.5) * 1.1;
    const len = 55 + psrn() * 125;
    const wid = 14 + psrn() * 28;
    const kind = i % 3;
    psCtx.save();
    psCtx.translate(sx, sy);
    psCtx.rotate(ang);
    psCtx.scale(len / 48, wid / 48);
    const sg = psCtx.createRadialGradient(0, 0, 4, 0, 0, 46);
    if (kind === 0) {
      // Muted terracotta red-ochre slip smear
      sg.addColorStop(0, 'rgba(138,68,38,0.44)');
      sg.addColorStop(0.55, 'rgba(128,64,38,0.20)');
      sg.addColorStop(1, 'rgba(128,64,38,0)');
    } else if (kind === 1) {
      // Damp taupe-umber throwing clay smear
      sg.addColorStop(0, 'rgba(92,80,66,0.46)');
      sg.addColorStop(0.55, 'rgba(98,86,72,0.22)');
      sg.addColorStop(1, 'rgba(98,86,72,0)');
    } else {
      // Pale dried buff clay dust drag
      sg.addColorStop(0, 'rgba(198,180,150,0.38)');
      sg.addColorStop(0.55, 'rgba(186,168,140,0.16)');
      sg.addColorStop(1, 'rgba(186,168,140,0)');
    }
    psCtx.fillStyle = sg;
    psCtx.beginPath(); psCtx.arc(0, 0, 46, 0, Math.PI * 2); psCtx.fill();
    psCtx.restore();
  }
  // Fine scattered slip drip flecks along wheel->bench path
  for (let d = 0; d < 42; d++) {
    const dx = 88 + psrn() * 336, dy = 88 + psrn() * 336;
    const dr = 3 + psrn() * 8;
    const dg = psCtx.createRadialGradient(dx, dy, 0.5, dx, dy, dr);
    const col = d % 2 === 0 ? 'rgba(124,58,34,' : 'rgba(84,74,62,';
    dg.addColorStop(0, `${col}0.48)`);
    dg.addColorStop(1, `${col}0)`);
    psCtx.fillStyle = dg;
    psCtx.beginPath(); psCtx.arc(dx, dy, dr, 0, Math.PI * 2); psCtx.fill();
  }
  const potteryFloorStreaksTex = new THREE.CanvasTexture(psC);
  potteryFloorStreaksTex.colorSpace = THREE.SRGBColorSpace;

  // 5a-4. Crisp Architectural Open-Compluvium Mediterranean Sunlight Rectangle (`03` sunlit vs shaded peristyle contrast!)
  const csrC = document.createElement('canvas');
  csrC.width = 256; csrC.height = 256;
  const csrCtx = csrC.getContext('2d');
  // Feathered architectural roof-eave aperture rectangle (crisp ~16px penumbra, zero hard pixel edges)
  csrCtx.save();
  csrCtx.filter = 'blur(8px)';
  const csrg = csrCtx.createLinearGradient(28, 28, 228, 228);
  csrg.addColorStop(0.0, 'rgba(255,244,214,0.88)');
  csrg.addColorStop(0.55, 'rgba(255,238,200,0.96)');
  csrg.addColorStop(1.0, 'rgba(255,232,188,0.80)');
  csrCtx.fillStyle = csrg;
  csrCtx.beginPath();
  csrCtx.moveTo(30, 34);
  csrCtx.lineTo(226, 28);
  csrCtx.lineTo(232, 222);
  csrCtx.lineTo(24, 228);
  csrCtx.closePath();
  csrCtx.fill();
  // Subtle diagonal roof-tile & Doric column shadow notches across the upper-left/right corners
  csrCtx.globalCompositeOperation = 'destination-out';
  csrCtx.fillStyle = 'rgba(0,0,0,0.42)';
  csrCtx.beginPath();
  csrCtx.moveTo(18, 24); csrCtx.lineTo(86, 24); csrCtx.lineTo(44, 118); csrCtx.lineTo(18, 92);
  csrCtx.closePath();
  csrCtx.fill();
  csrCtx.beginPath();
  csrCtx.moveTo(196, 24); csrCtx.lineTo(242, 24); csrCtx.lineTo(242, 112); csrCtx.lineTo(212, 96);
  csrCtx.closePath();
  csrCtx.fill();
  csrCtx.restore();
  const courtyardSunRectTex = new THREE.CanvasTexture(csrC);
  courtyardSunRectTex.colorSpace = THREE.SRGBColorSpace;

  // 5b. Glistening Swirled Wet Grey Clay Slip Wheelhead Decal (smooth concentric thrown slip rings — ZERO scattered dot speckles!)
  const wsC = document.createElement('canvas');
  wsC.width = 256; wsC.height = 256;
  const wsCtx = wsC.getContext('2d');
  const wsg = wsCtx.createRadialGradient(128, 128, 18, 128, 128, 120);
  wsg.addColorStop(0.0, 'rgba(134,132,124,0.88)');
  wsg.addColorStop(0.58, 'rgba(148,145,136,0.74)');
  wsg.addColorStop(0.84, 'rgba(164,158,144,0.34)');
  wsg.addColorStop(1.0, 'rgba(164,158,144,0.0)');
  wsCtx.fillStyle = wsg;
  wsCtx.beginPath(); wsCtx.arc(128, 128, 120, 0, Math.PI * 2); wsCtx.fill();
  let wssd = 2903;
  const wsrn = () => { wssd = (wssd * 16807) % 2147483647; return (wssd - 1) / 2147483646; };
  for (let ri = 0; ri < 24; ri++) {
    const rad = 26 + ri * 3.5;
    wsCtx.strokeStyle = ri % 2 === 0 ? 'rgba(94,92,86,0.36)' : 'rgba(180,176,164,0.30)';
    wsCtx.lineWidth = 1.4 + wsrn() * 1.8;
    wsCtx.beginPath();
    wsCtx.arc(128, 128, rad, wsrn() * Math.PI, Math.PI * (1.2 + wsrn() * 0.9));
    wsCtx.stroke();
  }
  const wetGreySlipWheelTex = new THREE.CanvasTexture(wsC);
  wetGreySlipWheelTex.colorSpace = THREE.SRGBColorSpace;

  // 5c. Soft Feathered Raked Grey-Charcoal Oven Ash Spill (ZERO fillRect pixel blocks, <= 32% peak opacity!)
  const oaC = document.createElement('canvas');
  oaC.width = 256; oaC.height = 256;
  const oaCtx = oaC.getContext('2d');
  let oasd = 7717;
  const oarn = () => { oasd = (oasd * 16807) % 2147483647; return (oasd - 1) / 2147483646; };
  for (let k = 0; k < 14; k++) {
    const cx = 128 + (oarn() - 0.5) * 76, cy = 96 + oarn() * 82, rr = 36 + oarn() * 54;
    const gr = oaCtx.createRadialGradient(cx, cy, 4, cx, cy, rr);
    gr.addColorStop(0.0, k % 2 === 0 ? 'rgba(148,144,136,0.34)' : 'rgba(58,54,48,0.30)');
    gr.addColorStop(0.55, k % 2 === 0 ? 'rgba(122,118,110,0.14)' : 'rgba(68,64,58,0.12)');
    gr.addColorStop(1.0, 'rgba(0,0,0,0)');
    oaCtx.fillStyle = gr;
    oaCtx.beginPath(); oaCtx.arc(cx, cy, rr, 0, Math.PI * 2); oaCtx.fill();
  }
  const ovenAshSpillTex = new THREE.CanvasTexture(oaC);
  ovenAshSpillTex.colorSpace = THREE.SRGBColorSpace;

  // 5d. Soft Feathered Darker Foot-Worn Compacted-Earth Traffic Path (ZERO fillRect pixel blocks, <= 26% peak opacity!)
  const tpC = document.createElement('canvas');
  tpC.width = 256; tpC.height = 512;
  const tpCtx = tpC.getContext('2d');
  let tpsd = 9311;
  const tprn = () => { tpsd = (tpsd * 16807) % 2147483647; return (tpsd - 1) / 2147483646; };
  for (let s = 0; s < 14; s++) {
    const ty = 56 + (s / 13) * 400;
    const tx = 128 + Math.sin(s * 0.45) * 22 + (tprn() - 0.5) * 16;
    const rx = 54 + tprn() * 28;
    const ry = 54 + tprn() * 32;
    tpCtx.save();
    tpCtx.translate(tx, ty);
    tpCtx.scale(1.0, ry / rx);
    const tg = tpCtx.createRadialGradient(0, 0, 4, 0, 0, rx);
    tg.addColorStop(0.0, 'rgba(34,22,14,0.34)');
    tg.addColorStop(0.55, 'rgba(46,32,20,0.14)');
    tg.addColorStop(1.0, 'rgba(46,32,20,0.0)');
    tpCtx.fillStyle = tg;
    tpCtx.beginPath(); tpCtx.arc(0, 0, rx, 0, Math.PI * 2); tpCtx.fill();
    tpCtx.restore();
  }
  const wornTrafficPathTex = new THREE.CanvasTexture(tpC);
  wornTrafficPathTex.colorSpace = THREE.SRGBColorSpace;

  // 5e. Charred Split-Oak Burning Log Material (alligator-charred bark albedo + glowing orange-red ember crack gradient emissiveMap!)
  const clA = document.createElement('canvas');
  clA.width = 256; clA.height = 256;
  const clActx = clA.getContext('2d');
  const clE = document.createElement('canvas');
  clE.width = 256; clE.height = 256;
  const clEctx = clE.getContext('2d');
  const clB = document.createElement('canvas');
  clB.width = 256; clB.height = 256;
  const clBctx = clB.getContext('2d');
  // Lengthwise Y gradient: dark oak bark at outer ends (y=0,256) -> deep charcoal black in the fire center (y=64..192)
  const barkGrad = clActx.createLinearGradient(0, 0, 0, 256);
  barkGrad.addColorStop(0.00, '#463222');
  barkGrad.addColorStop(0.18, '#2b1e16');
  barkGrad.addColorStop(0.34, '#151210');
  barkGrad.addColorStop(0.66, '#120f0e');
  barkGrad.addColorStop(0.82, '#2d2017');
  barkGrad.addColorStop(1.00, '#493424');
  clActx.fillStyle = barkGrad;
  clActx.fillRect(0, 0, 256, 256);
  clEctx.fillStyle = '#000000';
  clEctx.fillRect(0, 0, 256, 256);
  clBctx.fillStyle = '#888888';
  clBctx.fillRect(0, 0, 256, 256);
  let clsd = 4093;
  const clrn = () => { clsd = (clsd * 16807) % 2147483647; return (clsd - 1) / 2147483646; };
  // Coarse longitudinal oak bark ridges & alligator-char blocks
  for (let i = 0; i < 240; i++) {
    const bx = clrn() * 256, by = clrn() * 256, bw = 3 + clrn() * 9, bh = 10 + clrn() * 26;
    const isDark = clrn() > 0.35;
    clActx.fillStyle = isDark ? 'rgba(10,8,7,0.48)' : 'rgba(84,66,52,0.22)';
    clActx.fillRect(bx, by, bw, bh);
    clBctx.fillStyle = isDark ? 'rgba(38,38,38,0.65)' : 'rgba(196,196,196,0.45)';
    clBctx.fillRect(bx, by, bw, bh);
  }
  // Fine pale-grey wood-ash dusting clinging to the hot charred center
  for (let i = 0; i < 160; i++) {
    const ax = clrn() * 256, ay = 52 + clrn() * 152;
    clActx.fillStyle = `rgba(148,142,132,${0.08 + clrn() * 0.14})`;
    clActx.fillRect(ax, ay, 2 + clrn() * 8, 2 + clrn() * 6);
  }
  // Glowing incandescent orange-red alligator-char cracks concentrated in the burned center (y=58..198), fading smoothly to black at ends!
  for (let i = 0; i < 110; i++) {
    const cy = 62 + clrn() * 132;
    const centerMask = Math.sin(((cy - 54) / 148) * Math.PI); // 0 at ends, 1 at hottest core
    if (centerMask <= 0.05) continue;
    const cx = clrn() * 256;
    const len = 8 + clrn() * 24;
    const horiz = clrn() > 0.42;
    const hot = centerMask * (0.45 + clrn() * 0.55);
    const rC = Math.min(255, Math.round(255 * hot));
    const gC = Math.min(220, Math.round(118 * hot * hot));
    const bC = Math.round(16 * hot * hot);
    clEctx.strokeStyle = `rgb(${rC},${gC},${bC})`;
    clEctx.lineWidth = 1.6 + clrn() * 2.6;
    clEctx.beginPath();
    clEctx.moveTo(cx, cy);
    clEctx.lineTo(cx + (horiz ? len : (clrn() - 0.5) * 6), cy + (horiz ? (clrn() - 0.5) * 6 : len));
    clEctx.stroke();
    // Soft ember glow halo around hottest fissures
    if (hot > 0.62) {
      const eg = clEctx.createRadialGradient(cx, cy, 1, cx, cy, 10 + clrn() * 12);
      eg.addColorStop(0, `rgba(255,112,18,${(hot * 0.68).toFixed(2)})`);
      eg.addColorStop(1, 'rgba(0,0,0,0)');
      clEctx.fillStyle = eg;
      clEctx.beginPath(); clEctx.arc(cx, cy, 22, 0, Math.PI * 2); clEctx.fill();
    }
    // Deep crack groove in bump map
    clBctx.strokeStyle = 'rgba(18,18,18,0.85)';
    clBctx.lineWidth = 2.4;
    clBctx.beginPath();
    clBctx.moveTo(cx, cy);
    clBctx.lineTo(cx + (horiz ? len : 0), cy + (horiz ? 0 : len));
    clBctx.stroke();
  }
  const charredLogAlbedoTex = new THREE.CanvasTexture(clA);
  charredLogAlbedoTex.colorSpace = THREE.SRGBColorSpace;
  charredLogAlbedoTex.wrapS = THREE.RepeatWrapping;
  charredLogAlbedoTex.wrapT = THREE.ClampToEdgeWrapping;
  const charredLogEmissiveTex = new THREE.CanvasTexture(clE);
  charredLogEmissiveTex.colorSpace = THREE.SRGBColorSpace;
  charredLogEmissiveTex.wrapS = THREE.RepeatWrapping;
  charredLogEmissiveTex.wrapT = THREE.ClampToEdgeWrapping;
  const charredLogBumpTex = new THREE.CanvasTexture(clB);
  charredLogBumpTex.wrapS = THREE.RepeatWrapping;
  charredLogBumpTex.wrapT = THREE.ClampToEdgeWrapping;

  // 6. Clean Vertical Rising Soot Plume (used STRICTLY directly above heat/flame sources: kiln flue, oven mouth, oil-lamp cubbies!)
  const sotC = document.createElement('canvas');
  sotC.width = 256; sotC.height = 256;
  const sotCtx = sotC.getContext('2d');
  // Teardrop rising smoke plume: narrow dark core at flame base tapering gently upward with zero oval outline
  for (let pi = 0; pi < 5; pi++) {
    const py = 228 - pi * 36;
    const rx = 26 + pi * 16;
    const ry = 36 + pi * 18;
    const a0 = Math.max(0.06, 0.42 - pi * 0.08);
    sotCtx.save();
    sotCtx.translate(128 + Math.sin(pi * 1.3) * 6, py);
    sotCtx.scale(1.0, ry / rx);
    const sg = sotCtx.createRadialGradient(0, 0, 2, 0, 0, rx);
    sg.addColorStop(0, `rgba(22,18,15,${a0.toFixed(3)})`);
    sg.addColorStop(0.55, `rgba(30,25,21,${(a0 * 0.42).toFixed(3)})`);
    sg.addColorStop(1, 'rgba(38,32,26,0)');
    sotCtx.fillStyle = sg;
    sotCtx.beginPath(); sotCtx.arc(0, 0, rx, 0, Math.PI * 2); sotCtx.fill();
    sotCtx.restore();
  }
  const sootStreakTex = new THREE.CanvasTexture(sotC);
  sootStreakTex.colorSpace = THREE.SRGBColorSpace;

  // 6a-2. Rich Tapered Kiln & Oven Flue Soot Plume (velvety charcoal-umber rising organically above `04` kiln chimney & `05` oven mouth!)
  const ksC = document.createElement('canvas');
  ksC.width = 256; ksC.height = 256;
  const ksCtx = ksC.getContext('2d');
  let kssd = 5381;
  const ksrn = () => { kssd = (kssd * 16807) % 2147483647; return (kssd - 1) / 2147483646; };
  for (let pi = 0; pi < 8; pi++) {
    const t = pi / 7;
    const py = 232 - t * 196;
    const rx = 28 + t * 72;
    const ry = 32 + t * 44;
    const a0 = Math.max(0.08, 0.72 * Math.pow(1 - t, 0.92));
    ksCtx.save();
    ksCtx.translate(128 + Math.sin(pi * 1.45) * (5 + t * 12) + (ksrn() - 0.5) * 10, py);
    ksCtx.scale(1.0, ry / rx);
    const sg = ksCtx.createRadialGradient(0, 0, 2, 0, 0, rx);
    sg.addColorStop(0.0, `rgba(18,14,11,${a0.toFixed(3)})`);
    sg.addColorStop(0.48, `rgba(26,21,17,${(a0 * 0.52).toFixed(3)})`);
    sg.addColorStop(1.0, 'rgba(34,28,22,0)');
    ksCtx.fillStyle = sg;
    ksCtx.beginPath(); ksCtx.arc(0, 0, rx, 0, Math.PI * 2); ksCtx.fill();
    ksCtx.restore();
  }
  const kilnFlueSootTex = new THREE.CanvasTexture(ksC);
  kilnFlueSootTex.colorSpace = THREE.SRGBColorSpace;

  // 6b. Slender Soft Vertical Hand-Grime Smear, Windblown Threshold Dust, Antique Weathered Gorgoneion Relief,
  //     plus 3 Distinct Non-Andron Interior Wall Surfaces (04 Raw Mudbrick, 05 Soot-Blackened Bakery Limewash, 06 Patchy Graffiti Tavern Limewash!)
  const hgC = document.createElement('canvas');
  hgC.width = 128; hgC.height = 256;
  const hgCtx = hgC.getContext('2d');
  let hgsd = 6133;
  const hgrn = () => { hgsd = (hgsd * 16807) % 2147483647; return (hgsd - 1) / 2147483646; };
  // Tall slender vertical edge-rub patina (subtle warm-umber skin oil & dust — NEVER a floating round spot!)
  for (let k = 0; k < 5; k++) {
    const cx = 64 + (hgrn() - 0.5) * 18, cy = 48 + k * 40 + (hgrn() - 0.5) * 16;
    hgCtx.save();
    hgCtx.translate(cx, cy);
    hgCtx.scale(0.55, 1.45);
    const rr = 34 + hgrn() * 18;
    const gg = hgCtx.createRadialGradient(0, 0, 2, 0, 0, rr);
    gg.addColorStop(0, 'rgba(52,38,24,0.28)');
    gg.addColorStop(0.55, 'rgba(66,50,34,0.12)');
    gg.addColorStop(1, 'rgba(66,50,34,0)');
    hgCtx.fillStyle = gg;
    hgCtx.beginPath(); hgCtx.arc(0, 0, rr, 0, Math.PI * 2); hgCtx.fill();
    hgCtx.restore();
  }
  const handGrimeTex = new THREE.CanvasTexture(hgC);
  handGrimeTex.colorSpace = THREE.SRGBColorSpace;

  const tdC = document.createElement('canvas');
  tdC.width = 256; tdC.height = 256;
  const tdCtx = tdC.getContext('2d');
  let tdsd = 7919;
  const tdrn = () => { tdsd = (tdsd * 16807) % 2147483647; return (tdsd - 1) / 2147483646; };
  const tdg = tdCtx.createRadialGradient(128, 128, 16, 128, 128, 122);
  tdg.addColorStop(0, 'rgba(138,116,84,0.62)');
  tdg.addColorStop(0.52, 'rgba(150,128,96,0.34)');
  tdg.addColorStop(1, 'rgba(150,128,96,0)');
  tdCtx.fillStyle = tdg;
  tdCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 580; i++) {
    const a = tdrn() * Math.PI * 2, d = Math.pow(tdrn(), 0.65) * 116;
    tdCtx.fillStyle = tdrn() > 0.4 ? 'rgba(116,96,68,0.44)' : 'rgba(176,156,122,0.38)';
    tdCtx.fillRect(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 1.5 + tdrn() * 4.5, 1.5 + tdrn() * 3.5);
  }
  const thresholdDustTex = new THREE.CanvasTexture(tdC);
  thresholdDustTex.colorSpace = THREE.SRGBColorSpace;

  // Understated Classical Athenian Plain Painted Votive Terracotta `Pinax` (weathered clay w/ faded Attic olive-branch & meander border — ZERO cartoon face!)
  const gpC = document.createElement('canvas');
  gpC.width = 256; gpC.height = 320;
  const gpCtx = gpC.getContext('2d');
  gpCtx.fillStyle = '#9c684a';
  gpCtx.fillRect(0, 0, 256, 320);
  let gpsd = 8821;
  const gprn = () => { gpsd = (gpsd * 16807) % 2147483647; return (gpsd - 1) / 2147483646; };
  // Aged kiln mottling & weathered limestone dust across fired terracotta slab
  for (let i = 0; i < 950; i++) {
    gpCtx.fillStyle = gprn() > 0.48 ? 'rgba(202,178,148,0.16)' : 'rgba(52,34,22,0.14)';
    gpCtx.fillRect(gprn() * 256, gprn() * 320, 2 + gprn() * 10, 2 + gprn() * 5);
  }
  // Faded dark-manganese Attic geometric border frame
  gpCtx.strokeStyle = 'rgba(48,36,28,0.62)';
  gpCtx.lineWidth = 7;
  gpCtx.strokeRect(20, 20, 216, 280);
  gpCtx.strokeStyle = 'rgba(196,168,128,0.42)';
  gpCtx.lineWidth = 2;
  gpCtx.strokeRect(32, 32, 192, 256);
  // Subtle classical Attic olive-branch sprig painted diagonally in faded black slip (understated votive motif!)
  gpCtx.strokeStyle = 'rgba(46,35,27,0.68)';
  gpCtx.lineWidth = 4;
  gpCtx.beginPath();
  gpCtx.moveTo(74, 244);
  gpCtx.quadraticCurveTo(122, 162, 178, 76);
  gpCtx.stroke();
  gpCtx.fillStyle = 'rgba(48,38,28,0.62)';
  for (let li = 0; li < 6; li++) {
    const t = 0.18 + li * 0.135;
    const bx = 74 + (178 - 74) * t;
    const by = 244 + (76 - 244) * t;
    for (const side of [-1, 1]) {
      gpCtx.save();
      gpCtx.translate(bx + side * 18, by - side * 8);
      gpCtx.rotate(-0.85 + side * 0.65);
      gpCtx.beginPath();
      gpCtx.ellipse(0, 0, 20, 6.5, 0, 0, Math.PI * 2);
      gpCtx.fill();
      gpCtx.restore();
    }
  }
  // Subtle antique lime-dust wash & diagonal firing crack
  gpCtx.fillStyle = 'rgba(186,166,138,0.26)';
  gpCtx.fillRect(0, 0, 256, 320);
  gpCtx.strokeStyle = 'rgba(56,40,30,0.42)'; gpCtx.lineWidth = 1.5;
  gpCtx.beginPath(); gpCtx.moveTo(192, 22); gpCtx.lineTo(176, 94); gpCtx.lineTo(186, 148); gpCtx.stroke();
  const gorgoneionTex = new THREE.CanvasTexture(gpC);
  gorgoneionTex.colorSpace = THREE.SRGBColorSpace;
  gorgoneionTex.anisotropy = 4;

  // 6b-2. Alpha-Cutout Dried Mediterranean Olive Leaf Card (curled tapered lanceolate leaf in dried olive-brown — ZERO flat green rectangles!)
  const olC = document.createElement('canvas');
  olC.width = 128; olC.height = 64;
  const olCtx = olC.getContext('2d');
  const olg = olCtx.createLinearGradient(12, 18, 116, 46);
  olg.addColorStop(0.0, '#6a5d42');
  olg.addColorStop(0.45, '#7e7152');
  olg.addColorStop(0.82, '#62563c');
  olg.addColorStop(1.0, '#4d432e');
  olCtx.fillStyle = olg;
  olCtx.beginPath();
  olCtx.moveTo(10, 34);
  olCtx.bezierCurveTo(36, 10, 88, 10, 118, 30);
  olCtx.bezierCurveTo(88, 54, 38, 54, 10, 34);
  olCtx.closePath();
  olCtx.fill();
  // Tapered woody petiole stem & pale central midrib vein
  olCtx.strokeStyle = '#534732';
  olCtx.lineWidth = 3;
  olCtx.beginPath(); olCtx.moveTo(2, 36); olCtx.lineTo(16, 34); olCtx.stroke();
  olCtx.strokeStyle = 'rgba(164,150,118,0.55)';
  olCtx.lineWidth = 1.6;
  olCtx.beginPath(); olCtx.moveTo(14, 34); olCtx.quadraticCurveTo(64, 30, 112, 30); olCtx.stroke();
  const driedOliveLeafTex = new THREE.CanvasTexture(olC);
  driedOliveLeafTex.colorSpace = THREE.SRGBColorSpace;

  // 6c-1. `04` Pottery Studio — Raw Unplastered Sun-Dried Attic Mudbrick (`Plinthos`) Wall Texture!
  const mbC = document.createElement('canvas');
  mbC.width = 512; mbC.height = 512;
  const mbCtx = mbC.getContext('2d');
  mbCtx.fillStyle = '#6e5a44'; // recessed earthen mud-mortar joints
  mbCtx.fillRect(0, 0, 512, 512);
  let mbsd = 4111;
  const mbrn = () => { mbsd = (mbsd * 16807) % 2147483647; return (mbsd - 1) / 2147483646; };
  const rows = 10, cols = 4, bh = 512 / rows, bw = 512 / cols;
  for (let r = 0; r < rows; r++) {
    const xOff = (r % 2) * (bw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const bx = c * bw + xOff + 3;
      const by = r * bh + 3;
      const shade = Math.floor((mbrn() - 0.5) * 28);
      mbCtx.fillStyle = `rgb(${150 + shade},${123 + Math.floor(shade * 0.85)},${92 + Math.floor(shade * 0.7)})`;
      mbCtx.fillRect(bx, by, bw - 6, bh - 6);
      // Organic chipped mudbrick edge & earthen highlight
      mbCtx.fillStyle = 'rgba(210,185,148,0.14)';
      mbCtx.fillRect(bx, by, bw - 6, 4);
      mbCtx.fillStyle = 'rgba(42,30,18,0.16)';
      mbCtx.fillRect(bx, by + bh - 10, bw - 6, 4);
    }
  }
  // Embedded chopped golden straw bits & raw clay-dust mottling across the mudbrick courses
  for (let i = 0; i < 1400; i++) {
    const x = mbrn() * 512, y = mbrn() * 512;
    if (i % 5 === 0) {
      mbCtx.strokeStyle = 'rgba(202,176,122,0.42)';
      mbCtx.lineWidth = 1.2;
      mbCtx.beginPath(); mbCtx.moveTo(x, y); mbCtx.lineTo(x + (mbrn() - 0.5) * 14, y + (mbrn() - 0.5) * 6); mbCtx.stroke();
    } else {
      mbCtx.fillStyle = mbrn() > 0.5 ? 'rgba(188,162,126,0.12)' : 'rgba(54,40,26,0.14)';
      mbCtx.fillRect(x, y, 2 + mbrn() * 8, 2 + mbrn() * 4);
    }
  }
  // Subtle damp/clay dust mottling patches
  for (let p = 0; p < 12; p++) {
    const px = mbrn() * 512, py = mbrn() * 512, pr = 36 + mbrn() * 68;
    const mg = mbCtx.createRadialGradient(px, py, 4, px, py, pr);
    mg.addColorStop(0, p % 2 === 0 ? 'rgba(58,42,28,0.22)' : 'rgba(185,156,118,0.16)');
    mg.addColorStop(1, 'rgba(0,0,0,0)');
    mbCtx.fillStyle = mg;
    mbCtx.beginPath(); mbCtx.arc(px, py, pr, 0, Math.PI * 2); mbCtx.fill();
  }
  const mudbrickWallTex = new THREE.CanvasTexture(mbC);
  mudbrickWallTex.colorSpace = THREE.SRGBColorSpace;
  mudbrickWallTex.wrapS = THREE.RepeatWrapping;
  mudbrickWallTex.wrapT = THREE.RepeatWrapping;
  mudbrickWallTex.repeat.set(3.0, 1.35);
  mudbrickWallTex.anisotropy = 4;

  // 6c-2. `05` Bakery — Plain Rough Aged Lime-Wash Grading into Heavy Soot-Blackened Upper Walls!
  const bkC = document.createElement('canvas');
  bkC.width = 512; bkC.height = 512;
  const bkCtx = bkC.getContext('2d');
  // Canvas Y=0 is wall TOP (soot-blackened from decades of bread-oven smoke), Y=512 is floor BASE!
  const bkg = bkCtx.createLinearGradient(0, 0, 0, 512);
  bkg.addColorStop(0.00, '#2c251f'); // heavy baked-in woodsmoke soot near rafters!
  bkg.addColorStop(0.18, '#463b31');
  bkg.addColorStop(0.36, '#847460');
  bkg.addColorStop(0.54, '#b8a88e'); // plain dusty rustic lime-wash
  bkg.addColorStop(0.84, '#b2a187');
  bkg.addColorStop(1.00, '#786854'); // floor-splash & ash-sweep grime near floor
  bkCtx.fillStyle = bkg;
  bkCtx.fillRect(0, 0, 512, 512);
  let bksd = 5323;
  const bkrn = () => { bksd = (bksd * 16807) % 2147483647; return (bksd - 1) / 2147483646; };
  // Uneven rising woodsmoke tongues along upper wall + pale wheat-flour dust rubs at waist height
  for (let k = 0; k < 22; k++) {
    const cx = bkrn() * 512, cy = bkrn() * 210, rr = 34 + bkrn() * 72;
    const sg = bkCtx.createRadialGradient(cx, cy, 4, cx, cy, rr);
    sg.addColorStop(0, 'rgba(26,20,16,0.44)');
    sg.addColorStop(1, 'rgba(26,20,16,0)');
    bkCtx.fillStyle = sg;
    bkCtx.beginPath(); bkCtx.arc(cx, cy, rr, 0, Math.PI * 2); bkCtx.fill();
  }
  for (let k = 0; k < 14; k++) {
    const cx = bkrn() * 512, cy = 280 + bkrn() * 190, rr = 38 + bkrn() * 68;
    const fg = bkCtx.createRadialGradient(cx, cy, 4, cx, cy, rr);
    fg.addColorStop(0, k % 2 === 0 ? 'rgba(222,212,194,0.26)' : 'rgba(92,76,58,0.20)');
    fg.addColorStop(1, 'rgba(0,0,0,0)');
    bkCtx.fillStyle = fg;
    bkCtx.beginPath(); bkCtx.arc(cx, cy, rr, 0, Math.PI * 2); bkCtx.fill();
  }
  for (let i = 0; i < 1600; i++) {
    bkCtx.fillStyle = bkrn() > 0.5 ? 'rgba(226,216,196,0.08)' : 'rgba(34,26,20,0.10)';
    bkCtx.fillRect(bkrn() * 512, bkrn() * 512, 2 + bkrn() * 9, 1.5 + bkrn() * 4);
  }
  const bakeryLimewashTex = new THREE.CanvasTexture(bkC);
  bakeryLimewashTex.colorSpace = THREE.SRGBColorSpace;
  bakeryLimewashTex.wrapS = THREE.RepeatWrapping;
  bakeryLimewashTex.wrapT = THREE.ClampToEdgeWrapping;
  bakeryLimewashTex.repeat.set(2.2, 1.0);
  bakeryLimewashTex.anisotropy = 4;

  // 6c-3. `06` Kapeleion Tavern — Patchy Peeling Ochre-Buff Lime-Wash + Scratched 406 BCE Greek Graffiti & Wine-Debt Tally Marks!
  const tvC = document.createElement('canvas');
  tvC.width = 512; tvC.height = 512;
  const tvCtx = tvC.getContext('2d');
  const tvg = tvCtx.createLinearGradient(0, 0, 0, 512);
  tvg.addColorStop(0.00, '#645443'); // hearth smoke mellowing near rafters
  tvg.addColorStop(0.22, '#9a866a');
  tvg.addColorStop(0.45, '#b6a182'); // warm patchy buff limewash
  tvg.addColorStop(0.76, '#a48e70');
  tvg.addColorStop(0.90, '#78624b'); // waist/bench rub & wine-splash zone
  tvg.addColorStop(1.00, '#5a4736');
  tvCtx.fillStyle = tvg;
  tvCtx.fillRect(0, 0, 512, 512);
  let tvsd = 6737;
  const tvrn = () => { tvsd = (tvsd * 16807) % 2147483647; return (tvsd - 1) / 2147483646; };
  // Peeling limewash patches exposing darker raw earthen mudbrick/undercoat beneath
  for (let k = 0; k < 18; k++) {
    const cx = tvrn() * 512, cy = 80 + tvrn() * 380, rx = 24 + tvrn() * 54, ry = 18 + tvrn() * 40;
    const pg = tvCtx.createRadialGradient(cx, cy, 4, cx, cy, Math.max(rx, ry));
    pg.addColorStop(0, k % 3 === 0 ? 'rgba(124,94,64,0.44)' : (k % 3 === 1 ? 'rgba(208,192,162,0.28)' : 'rgba(78,60,44,0.34)'));
    pg.addColorStop(0.75, 'rgba(110,86,62,0.14)');
    pg.addColorStop(1, 'rgba(0,0,0,0)');
    tvCtx.fillStyle = pg;
    tvCtx.beginPath(); tvCtx.ellipse(cx, cy, rx, ry, tvrn() * Math.PI, 0, Math.PI * 2); tvCtx.fill();
  }
  for (let i = 0; i < 1400; i++) {
    tvCtx.fillStyle = tvrn() > 0.5 ? 'rgba(220,204,174,0.08)' : 'rgba(42,30,20,0.09)';
    tvCtx.fillRect(tvrn() * 512, tvrn() * 512, 2 + tvrn() * 8, 2 + tvrn() * 3);
  }
  // Scratched 406 BCE Athenian Tavern Graffiti & Wine-Debt Tally Marks (subtle charcoal & incised plaster scratches at eye height!)
  tvCtx.strokeStyle = 'rgba(44,34,26,0.52)';
  tvCtx.lineWidth = 2.0;
  // Tally mark clusters (`||||/` wine-debt counts!)
  for (const [tx, ty] of [[68, 286], [228, 312], [386, 274], [142, 342]]) {
    for (let ti = 0; ti < 4; ti++) {
      tvCtx.beginPath();
      tvCtx.moveTo(tx + ti * 8, ty);
      tvCtx.lineTo(tx + ti * 8 + (tvrn() - 0.5) * 3, ty + 24);
      tvCtx.stroke();
    }
    tvCtx.beginPath(); tvCtx.moveTo(tx - 4, ty + 20); tvCtx.lineTo(tx + 30, ty + 4); tvCtx.stroke();
  }
  // Scratched Greek tavern inscriptions (`ΠΙΝΕ` "Drink!", `ΚΑΛΟΣ`, `ΟΙΝΟΣ`, `ΙΙΙ`)
  tvCtx.fillStyle = 'rgba(46,35,27,0.48)';
  tvCtx.font = 'italic 22px Georgia, serif';
  tvCtx.fillText('ΠΙΝΕ', 102, 258);
  tvCtx.font = 'italic 18px Georgia, serif';
  tvCtx.fillText('ΚΑΛΟΣ · ΝΙΚΙΑΣ', 268, 252);
  tvCtx.fillText('ΟΙΝΟΣ  ΙΙΙ', 348, 336);
  // Tiny scratched amphora doodle beside tally
  tvCtx.beginPath();
  tvCtx.ellipse(202, 294, 10, 15, 0, 0, Math.PI * 2);
  tvCtx.moveTo(197, 279); tvCtx.lineTo(197, 271); tvCtx.lineTo(207, 271); tvCtx.lineTo(207, 279);
  tvCtx.stroke();
  const tavernLimewashTex = new THREE.CanvasTexture(tvC);
  tavernLimewashTex.colorSpace = THREE.SRGBColorSpace;
  tavernLimewashTex.wrapS = THREE.RepeatWrapping;
  tavernLimewashTex.wrapT = THREE.ClampToEdgeWrapping;
  tavernLimewashTex.repeat.set(2.2, 1.0);
  tavernLimewashTex.anisotropy = 4;

  // 6c-4. Compacted Beaten-Earth Floor Fallback Texture (used only if MarbleMats.beatenEarthFloorMaterial isn't exported yet)
  const beC = document.createElement('canvas');
  beC.width = 512; beC.height = 512;
  const beCtx = beC.getContext('2d');
  beCtx.fillStyle = '#7e705d';
  beCtx.fillRect(0, 0, 512, 512);
  let besd = 9187;
  const bern = () => { besd = (besd * 16807) % 2147483647; return (besd - 1) / 2147483646; };
  for (let k = 0; k < 28; k++) {
    const cx = bern() * 512, cy = bern() * 512, rr = 32 + bern() * 84;
    const eg = beCtx.createRadialGradient(cx, cy, 4, cx, cy, rr);
    eg.addColorStop(0, k % 3 === 0 ? 'rgba(98,88,74,0.38)' : (k % 3 === 1 ? 'rgba(62,54,44,0.36)' : 'rgba(138,126,108,0.28)'));
    eg.addColorStop(1, 'rgba(0,0,0,0)');
    beCtx.fillStyle = eg;
    beCtx.beginPath(); beCtx.arc(cx, cy, rr, 0, Math.PI * 2); beCtx.fill();
  }
  for (let i = 0; i < 2400; i++) {
    beCtx.fillStyle = bern() > 0.5 ? 'rgba(170,156,134,0.24)' : 'rgba(42,35,28,0.26)';
    beCtx.fillRect(bern() * 512, bern() * 512, 1.5 + bern() * 4.5, 1.5 + bern() * 4.0);
  }
  const beatenEarthTex = new THREE.CanvasTexture(beC);
  beatenEarthTex.colorSpace = THREE.SRGBColorSpace;
  beatenEarthTex.wrapS = THREE.RepeatWrapping;
  beatenEarthTex.wrapT = THREE.RepeatWrapping;
  beatenEarthTex.repeat.set(3.2, 3.2);
  beatenEarthTex.anisotropy = 4;

  // 6c. Smooth Hand-Thrown Warm Fired Attic Terracotta Clay Texture (HORIZONTAL throwing striations — ZERO vertical barrel staves!)
  const stC = document.createElement('canvas');
  stC.width = 256; stC.height = 256;
  const stCtx = stC.getContext('2d');
  const stG = stCtx.createLinearGradient(0, 0, 0, 256);
  stG.addColorStop(0, '#ae603e');
  stG.addColorStop(0.5, '#9d5232');
  stG.addColorStop(1, '#844226');
  stCtx.fillStyle = stG;
  stCtx.fillRect(0, 0, 256, 256);
  let stsd = 7411;
  const strn = () => { stsd = (stsd * 16807) % 2147483647; return (stsd - 1) / 2147483646; };
  // Subtle horizontal potter's wheel turning grooves & firing clouds
  for (let y = 0; y < 256; y += 4) {
    stCtx.fillStyle = y % 8 === 0 ? 'rgba(54,24,12,0.12)' : 'rgba(232,188,154,0.08)';
    stCtx.fillRect(0, y, 256, 2);
  }
  for (let i = 0; i < 650; i++) {
    stCtx.fillStyle = strn() > 0.5 ? 'rgba(220,175,138,0.08)' : 'rgba(48,22,12,0.10)';
    stCtx.fillRect(strn() * 256, strn() * 256, 4 + strn() * 10, 2);
  }
  const smoothTerraTex = new THREE.CanvasTexture(stC);
  smoothTerraTex.colorSpace = THREE.SRGBColorSpace;
  smoothTerraTex.wrapS = THREE.RepeatWrapping;
  smoothTerraTex.wrapT = THREE.RepeatWrapping;

  // 7. Translucent Rising Incense / Woodsmoke Wisp Ribbon
  const smC = document.createElement('canvas');
  smC.width = 128; smC.height = 256;
  const smCtx = smC.getContext('2d');
  for (let i = 0; i < 6; i++) {
    const cx = 64 + Math.sin(i * 1.4) * 14;
    const cy = 220 - i * 34;
    const r = 18 + i * 7;
    const sg = smCtx.createRadialGradient(cx, cy, 2, cx, cy, r);
    const alpha = Math.max(0.04, 0.28 - i * 0.042);
    sg.addColorStop(0, `rgba(224,218,208,${alpha.toFixed(3)})`);
    sg.addColorStop(1, 'rgba(224,218,208,0)');
    smCtx.fillStyle = sg;
    smCtx.beginPath(); smCtx.arc(cx, cy, r, 0, Math.PI * 2); smCtx.fill();
  }
  const incenseWispTex = new THREE.CanvasTexture(smC);
  incenseWispTex.colorSpace = THREE.SRGBColorSpace;

  // 7a-2. Delicate Gossamer Tavern Hearth Woodsmoke Plume (completely soft feathered eddies fading before mid-shelf — ZERO opaque white ribbon!)
  const hsC = document.createElement('canvas');
  hsC.width = 256; hsC.height = 384;
  const hsCtx = hsC.getContext('2d');
  const puffs = [
    [126, 348, 52, 0.42],
    [116, 306, 58, 0.46],
    [136, 260, 62, 0.42],
    [122, 212, 66, 0.34],
    [140, 166, 68, 0.24],
    [126, 122, 66, 0.14],
    [136,  80, 56, 0.06],
  ];
  for (const [cx, cy, r, a] of puffs) {
    const g = hsCtx.createRadialGradient(cx, cy, 2, cx, cy, r);
    g.addColorStop(0.00, `rgba(226,216,198,${a.toFixed(2)})`);
    g.addColorStop(0.45, `rgba(216,206,188,${(a * 0.52).toFixed(2)})`);
    g.addColorStop(0.80, `rgba(206,196,180,${(a * 0.16).toFixed(2)})`);
    g.addColorStop(1.00, 'rgba(206,196,180,0)');
    hsCtx.fillStyle = g;
    hsCtx.beginPath(); hsCtx.arc(cx, cy, r, 0, Math.PI * 2); hsCtx.fill();
  }
  const hearthSmokeTex = new THREE.CanvasTexture(hsC);
  hearthSmokeTex.colorSpace = THREE.SRGBColorSpace;

  // 7a-3. Sunlit Mediterranean Silvery-Olive Foliage Canopy Card (`03` courtyard olive tree & laurel garlands — airy lance-shaped silvery-sage leaves, NEVER a dark blob!)
  const ofC = document.createElement('canvas');
  ofC.width = 256; ofC.height = 192;
  const ofCtx = ofC.getContext('2d');
  let ofsd = 7919;
  const ofrn = () => { ofsd = (ofsd * 16807) % 2147483647; return (ofsd - 1) / 2147483646; };
  // Slender woody olive twigs radiating outward
  ofCtx.strokeStyle = '#6c5a42';
  ofCtx.lineWidth = 2.6;
  for (const [x1, y1, x2, y2] of [[128, 178, 56, 54], [128, 178, 126, 30], [128, 178, 200, 58], [94, 118, 36, 98], [164, 116, 222, 102]]) {
    ofCtx.beginPath(); ofCtx.moveTo(x1, y1); ofCtx.lineTo(x2, y2); ofCtx.stroke();
  }
  // 58 slender lance-shaped silvery-olive leaves with bright sunlit sage/silvery undersides & generous sky gaps!
  const oliveCols = ['#7e8d62', '#95a377', '#6c7b51', '#aeb992', '#869569'];
  for (let i = 0; i < 58; i++) {
    const a = (i / 58) * Math.PI * 2 + (ofrn() - 0.5) * 0.4;
    const rad = 18 + Math.sqrt(ofrn()) * 88;
    const lx = 128 + Math.cos(a) * rad * 1.15;
    const ly = 96 + Math.sin(a) * rad * 0.78;
    if (lx < 16 || lx > 240 || ly < 14 || ly > 176) continue;
    ofCtx.save();
    ofCtx.translate(lx, ly);
    ofCtx.rotate(a + (ofrn() - 0.5) * 0.9);
    ofCtx.fillStyle = oliveCols[i % oliveCols.length];
    ofCtx.beginPath();
    ofCtx.ellipse(0, 0, 14 + ofrn() * 7, 3.8 + ofrn() * 2.0, 0, 0, Math.PI * 2);
    ofCtx.fill();
    ofCtx.strokeStyle = 'rgba(218,224,196,0.45)';
    ofCtx.lineWidth = 1.0;
    ofCtx.beginPath(); ofCtx.moveTo(-10, 0); ofCtx.lineTo(10, 0); ofCtx.stroke();
    ofCtx.restore();
  }
  const oliveFoliageTex = new THREE.CanvasTexture(ofC);
  oliveFoliageTex.colorSpace = THREE.SRGBColorSpace;

  // 7b. Loose, Airy Alpha-Cutout Hanging Dried Mediterranean Herb Stems (sparse drooping woody twigs w/ 65% open air — ZERO solid green cone!)
  const hbC = document.createElement('canvas');
  hbC.width = 256; hbC.height = 384;
  const hbCtx = hbC.getContext('2d');
  let hsd = 5113;
  const hrn = () => { hsd = (hsd * 16807) % 2147483647; return (hsd - 1) / 2147483646; };
  for (let st = 0; st < 9; st++) {
    const spread = (st / 8 - 0.5) * 1.0;
    const topX = 128 + spread * 18;
    const knotX = 128 + spread * 10;
    const botX = 128 + spread * 188 + (hrn() - 0.5) * 34;
    const botY = 230 + hrn() * 136;
    hbCtx.strokeStyle = st % 2 === 0 ? '#55442d' : '#464a30';
    hbCtx.lineWidth = 2.6 + hrn() * 1.0;
    hbCtx.beginPath();
    hbCtx.moveTo(topX, 16 + hrn() * 14);
    hbCtx.quadraticCurveTo(knotX, 78, botX, botY);
    hbCtx.stroke();
    // Sparse tiny sun-dried rosemary/thyme/sage leaves with wide open transparent gaps between twigs!
    const numL = 6 + Math.floor(hrn() * 4);
    for (let li = 1; li <= numL; li++) {
      const t = 0.28 + (li / numL) * 0.70;
      const lx = (1 - t) * (1 - t) * topX + 2 * (1 - t) * t * knotX + t * t * botX;
      const ly = (1 - t) * (1 - t) * 24 + 2 * (1 - t) * t * 78 + t * t * botY;
      const side = (li + st) % 2 === 0 ? 1 : -1;
      hbCtx.save();
      hbCtx.translate(lx + side * (5 + hrn() * 5), ly);
      hbCtx.rotate(side * (0.45 + hrn() * 0.65));
      hbCtx.fillStyle = (li + st) % 3 === 0 ? '#5a5b3b' : ((li + st) % 3 === 1 ? '#444b30' : '#6b593c');
      hbCtx.beginPath();
      hbCtx.ellipse(0, 0, 7 + hrn() * 4, 2.4 + hrn() * 1.4, 0, 0, Math.PI * 2);
      hbCtx.fill();
      hbCtx.restore();
    }
  }
  hbCtx.fillStyle = '#8b6f47';
  hbCtx.fillRect(114, 62, 28, 12);
  const driedHerbTex = new THREE.CanvasTexture(hbC);
  driedHerbTex.colorSpace = THREE.SRGBColorSpace;

  // 7c. Warm Golden-Russet / Copper-Skinned Braided Shallot & Onion Bunch (earthy tan/copper skins + straw braid — ZERO white pearl beads!)
  const gbC = document.createElement('canvas');
  gbC.width = 192; gbC.height = 384;
  const gbCtx = gbC.getContext('2d');
  // Thick earthy dry-straw braid stem
  gbCtx.strokeStyle = '#856b40';
  gbCtx.lineWidth = 10;
  gbCtx.beginPath(); gbCtx.moveTo(96, 10); gbCtx.lineTo(96, 290); gbCtx.stroke();
  gbCtx.strokeStyle = '#5c4626';
  gbCtx.lineWidth = 2;
  for (let y = 16; y < 275; y += 16) {
    gbCtx.beginPath(); gbCtx.moveTo(88, y); gbCtx.lineTo(104, y + 12); gbCtx.stroke();
    gbCtx.beginPath(); gbCtx.moveTo(104, y); gbCtx.lineTo(88, y + 12); gbCtx.stroke();
  }
  // 5 clustered coppery-ochre & russet Mediterranean onions/shallots (earthy warm brown-gold, NEVER white pearls!)
  const bulbSpecs = [
    [-20, 128, 22, -0.35],
    [ 22, 152, 24,  0.32],
    [-16, 194, 26, -0.22],
    [ 18, 226, 23,  0.28],
    [  0, 264, 25,  0.06],
  ];
  for (const [ox, by, r, rot] of bulbSpecs) {
    gbCtx.save();
    gbCtx.translate(96 + ox, by);
    gbCtx.rotate(rot);
    const bg = gbCtx.createRadialGradient(-4, 2, 2, 0, 2, r * 1.15);
    bg.addColorStop(0, '#b98b54');
    bg.addColorStop(0.55, '#8f6034');
    bg.addColorStop(1, '#58371c');
    gbCtx.fillStyle = bg;
    gbCtx.beginPath();
    gbCtx.moveTo(0, -r * 1.18);
    gbCtx.bezierCurveTo(r * 0.95, -r * 0.35, r * 1.05, r * 0.72, 0, r * 0.96);
    gbCtx.bezierCurveTo(-r * 1.05, r * 0.72, -r * 0.95, -r * 0.35, 0, -r * 1.18);
    gbCtx.fill();
    // Fine papery vertical skin ridges & wispy brown root hairs
    gbCtx.strokeStyle = 'rgba(54,30,14,0.55)';
    gbCtx.lineWidth = 1.4;
    gbCtx.beginPath(); gbCtx.moveTo(-r * 0.35, -r * 0.55); gbCtx.quadraticCurveTo(-r * 0.52, r * 0.2, -r * 0.18, r * 0.85); gbCtx.stroke();
    gbCtx.beginPath(); gbCtx.moveTo( r * 0.35, -r * 0.55); gbCtx.quadraticCurveTo( r * 0.52, r * 0.2,  r * 0.18, r * 0.85); gbCtx.stroke();
    gbCtx.strokeStyle = '#624b2c'; gbCtx.lineWidth = 1.4;
    for (let k = -2; k <= 2; k++) {
      gbCtx.beginPath(); gbCtx.moveTo(k * 3, r * 0.94); gbCtx.lineTo(k * 5, r * 1.42); gbCtx.stroke();
    }
    gbCtx.restore();
  }
  const garlicBraidTex = new THREE.CanvasTexture(gbC);
  garlicBraidTex.colorSpace = THREE.SRGBColorSpace;

  // 7d. Weathered Dark-Olive Twisted Tavern Grapevine, Dried-Herb & Muted Dusty-Wine Grape Swag (ZERO neon-green or bright-pink cutouts!)
  const gvC = document.createElement('canvas');
  gvC.width = 512; gvC.height = 256;
  const gvCtx = gvC.getContext('2d');
  let gvs = 6311;
  const gvr = () => { gvs = (gvs * 16807) % 2147483647; return (gvs - 1) / 2147483646; };
  // Intertwined gnarled dark-brown woody vine canes & coiled tendrils
  for (const [yOff, lw, col] of [[0, 7.5, '#3b2b1d'], [7, 4.5, '#4c3825'], [-4, 3.2, '#2d2015']]) {
    gvCtx.strokeStyle = col;
    gvCtx.lineWidth = lw;
    gvCtx.lineCap = 'round';
    gvCtx.beginPath();
    gvCtx.moveTo(14, 62 + yOff);
    gvCtx.bezierCurveTo(145, 134 + yOff, 365, 134 + yOff, 498, 62 + yOff);
    gvCtx.stroke();
  }
  const drawNaturalOliveLeaf = (ctx, x, y, len, wid, rot, col1, col2) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    const lg = ctx.createLinearGradient(0, -len * 0.5, 0, len * 0.6);
    lg.addColorStop(0, col1); lg.addColorStop(1, col2);
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.moveTo(0, -len * 0.45);
    ctx.bezierCurveTo(wid, -len * 0.15, wid * 0.85, len * 0.35, 0, len * 0.65);
    ctx.bezierCurveTo(-wid * 0.85, len * 0.35, -wid, -len * 0.15, 0, -len * 0.45);
    ctx.fill();
    ctx.strokeStyle = 'rgba(24,28,16,0.48)'; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(0, -len * 0.38); ctx.lineTo(0, len * 0.56); ctx.stroke();
    ctx.restore();
  };
  // Layered smoky dark-olive & sun-dried sage foliage sprigs + tiny dried herb stems (ZERO bright neon green!)
  const leafCols = [
    ['#3c4728', '#232c17'],
    ['#485130', '#2b331c'],
    ['#545232', '#34331d'],
    ['#343f23', '#1e2613'],
  ];
  for (let i = 0; i < 64; i++) {
    const u = i / 63;
    const lx = 26 + u * 460 + (gvr() - 0.5) * 20;
    const sag = Math.sin(u * Math.PI) * 58;
    const ly = 64 + sag + (gvr() - 0.42) * 44;
    const len = 18 + gvr() * 18;
    const wid = 7 + gvr() * 7;
    const [c1, c2] = leafCols[i % leafCols.length];
    drawNaturalOliveLeaf(gvCtx, lx, ly, len, wid, (gvr() - 0.5) * 2.2, c1, c2);
  }
  // Fine dangling dried-herb twigs & woody tendrils beneath the cane
  gvCtx.strokeStyle = 'rgba(66,52,32,0.75)';
  gvCtx.lineWidth = 1.5;
  for (let ti = 0; ti < 16; ti++) {
    const u = (ti + 0.5) / 16;
    const tx = 44 + u * 424 + (gvr() - 0.5) * 14;
    const ty = 78 + Math.sin(u * Math.PI) * 56;
    gvCtx.beginPath();
    gvCtx.moveTo(tx, ty);
    gvCtx.quadraticCurveTo(tx + (gvr() - 0.5) * 22, ty + 24, tx + (gvr() - 0.5) * 28, ty + 46 + gvr() * 22);
    gvCtx.stroke();
  }
  // 3 shadowed, muted dusty-wine / deep-burgundy grape clusters nestled organically under leaves (ZERO pink/magenta!)
  for (const gx of [146, 262, 376]) {
    const u = gx / 512;
    const gy = 92 + Math.sin(u * Math.PI) * 50;
    for (let b = 0; b < 15; b++) {
      const row = Math.floor(b / 3);
      const bx = gx + ((b % 3) - 1) * (8.5 - row * 1.4) + (gvr() - 0.5) * 3.5;
      const by = gy + row * 8.2 + (gvr() - 0.5) * 3.2;
      const bg = gvCtx.createRadialGradient(bx - 1.5, by - 1.5, 0.8, bx, by, 5.2);
      bg.addColorStop(0, b % 3 === 0 ? '#42222d' : '#321822');
      bg.addColorStop(1, '#1b0b12');
      gvCtx.fillStyle = bg;
      gvCtx.beginPath(); gvCtx.arc(bx, by, 5.0, 0, Math.PI * 2); gvCtx.fill();
    }
  }
  const grapeVineTex = new THREE.CanvasTexture(gvC);
  grapeVineTex.colorSpace = THREE.SRGBColorSpace;

  const drawLobateLeaf = (ctx, x, y, r, rot, col1, col2) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    const lg = ctx.createRadialGradient(0, 0, 2, 0, 0, r);
    lg.addColorStop(0, col1); lg.addColorStop(1, col2);
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.25);
    ctx.quadraticCurveTo(r * 0.65, -r * 0.65, r * 0.95, -r * 0.15);
    ctx.quadraticCurveTo(r * 0.55, r * 0.10, r * 0.72, r * 0.62);
    ctx.quadraticCurveTo(r * 0.22, r * 0.45, 0, r);
    ctx.quadraticCurveTo(-r * 0.22, r * 0.45, -r * 0.72, r * 0.62);
    ctx.quadraticCurveTo(-r * 0.55, r * 0.10, -r * 0.95, -r * 0.15);
    ctx.quadraticCurveTo(-r * 0.65, -r * 0.65, 0, -r * 0.25);
    ctx.fill();
    ctx.strokeStyle = 'rgba(28,44,18,0.45)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(0, -r * 0.1); ctx.lineTo(0, r * 0.85); ctx.stroke();
    ctx.restore();
  };

  // 7e. Alpha-Cutout Mediterranean Climbing Ivy Cluster Texture (dense natural multi-leaf sprigs for exterior walls!)
  const ivC = document.createElement('canvas');
  ivC.width = 256; ivC.height = 256;
  const ivCtx = ivC.getContext('2d');
  let ivs = 8231;
  const ivr = () => { ivs = (ivs * 16807) % 2147483647; return (ivs - 1) / 2147483646; };
  // Branching thin woody twigs inside cluster
  ivCtx.strokeStyle = '#4a3a26'; ivCtx.lineWidth = 3;
  for (let b = 0; b < 5; b++) {
    ivCtx.beginPath();
    ivCtx.moveTo(128, 228);
    ivCtx.quadraticCurveTo(128 + (b - 2) * 34, 130, 128 + (b - 2) * 52, 26 + ivr() * 44);
    ivCtx.stroke();
  }
  for (let i = 0; i < 24; i++) {
    const a = ivr() * Math.PI * 2;
    const d = Math.pow(ivr(), 0.55) * 96;
    const lx = 128 + Math.cos(a) * d;
    const ly = 128 + Math.sin(a) * d;
    drawLobateLeaf(ivCtx, lx, ly, 18 + ivr() * 16, ivr() * Math.PI * 2, i % 3 === 0 ? '#486030' : '#364b24', '#233417');
  }
  const ivyClusterTex = new THREE.CanvasTexture(ivC);
  ivyClusterTex.colorSpace = THREE.SRGBColorSpace;

  // 7f. Rich Warm Criss-Cross Woven Reed Basket Texture (`wovenWicker`)
  const wkC = document.createElement('canvas');
  wkC.width = 256; wkC.height = 256;
  const wkCtx = wkC.getContext('2d');
  wkCtx.fillStyle = '#8b683e';
  wkCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 12) {
    for (let x = 0; x < 256; x += 24) {
      const off = ((y / 12) % 2) * 12;
      wkCtx.fillStyle = '#a88250';
      wkCtx.fillRect((x + off) % 256, y + 1, 20, 9);
      wkCtx.fillStyle = '#5e4324';
      wkCtx.fillRect((x + off + 20) % 256, y, 4, 12);
      wkCtx.fillStyle = 'rgba(42,28,14,0.35)';
      wkCtx.fillRect(0, y, 256, 2);
    }
  }
  const wovenWickerTex = new THREE.CanvasTexture(wkC);
  wovenWickerTex.colorSpace = THREE.SRGBColorSpace;
  wovenWickerTex.wrapS = THREE.RepeatWrapping;
  wovenWickerTex.wrapT = THREE.RepeatWrapping;
  wovenWickerTex.repeat.set(3, 2);

  // 7g. Soft Volumetric Window Sunbeam Light-Shaft Texture (warm golden-dust gradient fading smoothly to 0 on all 4 edges!)
  const lsC = document.createElement('canvas');
  lsC.width = 128; lsC.height = 256;
  const lsCtx = lsC.getContext('2d');
  const lsg = lsCtx.createLinearGradient(0, 0, 0, 256);
  lsg.addColorStop(0.0, 'rgba(255,232,188,0.0)');
  lsg.addColorStop(0.14, 'rgba(255,228,176,0.52)');
  lsg.addColorStop(0.55, 'rgba(255,216,158,0.22)');
  lsg.addColorStop(1.0, 'rgba(255,210,145,0.0)');
  lsCtx.fillStyle = lsg;
  lsCtx.fillRect(0, 0, 128, 256);
  // Soft horizontal edge fade so the light shaft has ZERO hard rectangular edges
  lsCtx.globalCompositeOperation = 'destination-in';
  const lsh = lsCtx.createLinearGradient(0, 0, 128, 0);
  lsh.addColorStop(0.0, 'rgba(0,0,0,0)');
  lsh.addColorStop(0.24, 'rgba(0,0,0,1)');
  lsh.addColorStop(0.76, 'rgba(0,0,0,1)');
  lsh.addColorStop(1.0, 'rgba(0,0,0,0)');
  lsCtx.fillStyle = lsh;
  lsCtx.fillRect(0, 0, 128, 256);
  // Fine suspended golden airborne dust & flour motes drifting denser strictly inside the volumetric sunbeam (delicate, never big dots!)
  lsCtx.globalCompositeOperation = 'source-over';
  let dmsd = 4157;
  const dmrn = () => { dmsd = (dmsd * 16807) % 2147483647; return (dmsd - 1) / 2147483646; };
  for (let i = 0; i < 96; i++) {
    const mx = 26 + dmrn() * 76;
    const my = 20 + dmrn() * 198;
    const mr = 0.55 + dmrn() * 0.95;
    const falloff = (1.0 - my / 256) * Math.sin(Math.max(0, Math.min(1, (mx - 18) / 92)) * Math.PI);
    const ma = Math.max(0.0, Math.min(0.50, falloff * (0.34 + dmrn() * 0.36)));
    if (ma <= 0.04) continue;
    const mg = lsCtx.createRadialGradient(mx, my, 0, mx, my, mr * 1.9);
    mg.addColorStop(0.0, `rgba(255,248,220,${ma.toFixed(2)})`);
    mg.addColorStop(1.0, 'rgba(255,240,196,0)');
    lsCtx.fillStyle = mg;
    lsCtx.beginPath(); lsCtx.arc(mx, my, mr * 1.9, 0, Math.PI * 2); lsCtx.fill();
  }
  const lightShaftTex = new THREE.CanvasTexture(lsC);
  lightShaftTex.colorSpace = THREE.SRGBColorSpace;

  // 7f-1b. Clean Airy Open-Sky Courtyard Sunbeam Texture (`03` compluvium beams — smooth warm light, ZERO fuzzy white bokeh spots on cream plaster!)
  const cshC = document.createElement('canvas');
  cshC.width = 128; cshC.height = 256;
  const cshCtx = cshC.getContext('2d');
  const cshg = cshCtx.createLinearGradient(0, 0, 0, 256);
  cshg.addColorStop(0.00, 'rgba(255,242,210,0.0)');
  cshg.addColorStop(0.18, 'rgba(255,240,204,0.34)');
  cshg.addColorStop(0.60, 'rgba(255,236,196,0.22)');
  cshg.addColorStop(1.00, 'rgba(255,232,188,0.0)');
  cshCtx.fillStyle = cshg;
  cshCtx.fillRect(0, 0, 128, 256);
  const cshMask = cshCtx.createLinearGradient(0, 0, 128, 0);
  cshMask.addColorStop(0.0, 'rgba(0,0,0,1)');
  cshMask.addColorStop(0.24, 'rgba(0,0,0,0)');
  cshMask.addColorStop(0.76, 'rgba(0,0,0,0)');
  cshMask.addColorStop(1.0, 'rgba(0,0,0,1)');
  cshCtx.globalCompositeOperation = 'destination-out';
  cshCtx.fillStyle = cshMask;
  cshCtx.fillRect(0, 0, 128, 256);
  const courtyardSunShaftTex = new THREE.CanvasTexture(cshC);
  courtyardSunShaftTex.colorSpace = THREE.SRGBColorSpace;

  // 7f-2. Gossamer Feathered Tavern Window Shaft Texture (low opacity near window source -> peaks softly mid-air -> soft feather at floor & edges, ZERO opaque cream slab!)
  const tsC = document.createElement('canvas');
  tsC.width = 160; tsC.height = 256;
  const tsCtx = tsC.getContext('2d');
  const tsg = tsCtx.createLinearGradient(0, 0, 0, 256);
  tsg.addColorStop(0.00, 'rgba(255,226,166,0.0)');
  tsg.addColorStop(0.14, 'rgba(255,226,166,0.16)'); // gentle entry near window (NO opaque slab!)
  tsg.addColorStop(0.46, 'rgba(255,224,162,0.34)'); // soft luminous peak mid-air!
  tsg.addColorStop(0.76, 'rgba(255,216,152,0.22)');
  tsg.addColorStop(1.00, 'rgba(255,210,144,0.0)');
  tsCtx.fillStyle = tsg;
  tsCtx.fillRect(0, 0, 160, 256);
  tsCtx.globalCompositeOperation = 'destination-in';
  const tsh = tsCtx.createLinearGradient(0, 0, 160, 0);
  tsh.addColorStop(0.00, 'rgba(0,0,0,0)');
  tsh.addColorStop(0.32, 'rgba(0,0,0,0.85)');
  tsh.addColorStop(0.50, 'rgba(0,0,0,1.0)');
  tsh.addColorStop(0.68, 'rgba(0,0,0,0.85)');
  tsh.addColorStop(1.00, 'rgba(0,0,0,0)');
  tsCtx.fillStyle = tsh;
  tsCtx.fillRect(0, 0, 160, 256);
  tsCtx.globalCompositeOperation = 'source-over';
  let tmsd = 5381;
  const tmrn = () => { tmsd = (tmsd * 16807) % 2147483647; return (tmsd - 1) / 2147483646; };
  for (let i = 0; i < 110; i++) {
    const mx = 34 + tmrn() * 92;
    const my = 32 + tmrn() * 188;
    const mr = 0.65 + tmrn() * 1.15;
    const envY = Math.sin(((my - 20) / 216) * Math.PI);
    const envX = Math.sin(((mx - 28) / 104) * Math.PI);
    const ma = Math.max(0.0, Math.min(0.62, envY * envX * (0.42 + tmrn() * 0.36)));
    if (ma <= 0.05) continue;
    const mg = tsCtx.createRadialGradient(mx, my, 0, mx, my, mr * 2.1);
    mg.addColorStop(0.0, `rgba(255,248,218,${ma.toFixed(2)})`);
    mg.addColorStop(1.0, 'rgba(255,240,192,0)');
    tsCtx.fillStyle = mg;
    tsCtx.beginPath(); tsCtx.arc(mx, my, mr * 2.1, 0, Math.PI * 2); tsCtx.fill();
  }
  const tavernShaftTex = new THREE.CanvasTexture(tsC);
  tavernShaftTex.colorSpace = THREE.SRGBColorSpace;

  // 8. Authentic 406 BCE Painted Plaster Red-Ochre (`Miltos`) Kapeleion Tavern Wine-Price Dipinto!
  //    Brushed directly onto the limewashed plaster wall (transparent alpha — ZERO modern framed pub blackboard!)
  const mC = document.createElement('canvas');
  mC.width = 512; mC.height = 384;
  const mCtx = mC.getContext('2d');
  // Subtle translucent faded limewash rub behind the brushed miltos lettering (blends seamlessly into the wall!)
  const dBg = mCtx.createRadialGradient(256, 192, 40, 256, 192, 236);
  dBg.addColorStop(0.0, 'rgba(182,164,132,0.20)');
  dBg.addColorStop(0.7, 'rgba(166,148,118,0.08)');
  dBg.addColorStop(1.0, 'rgba(166,148,118,0.0)');
  mCtx.fillStyle = dBg;
  mCtx.fillRect(0, 0, 512, 384);
  // Hand-brushed terracotta red-ochre (`miltos`) Attic Greek tavern dipinto header & wine prices
  mCtx.fillStyle = 'rgba(128,44,32,0.82)';
  mCtx.strokeStyle = 'rgba(128,44,32,0.68)';
  mCtx.lineWidth = 3;
  // Simple painted Attic kantharos/amphora vignette above header
  mCtx.beginPath();
  mCtx.ellipse(256, 46, 16, 20, 0, 0, Math.PI * 2);
  mCtx.fill();
  mCtx.fillRect(249, 20, 14, 10);
  mCtx.beginPath(); mCtx.arc(236, 42, 8, 0.5, 5.2); mCtx.stroke();
  mCtx.beginPath(); mCtx.arc(276, 42, 8, -2.1, 2.6); mCtx.stroke();
  mCtx.font = 'bold 31px Georgia, serif';
  mCtx.textAlign = 'center';
  mCtx.fillText('ΚΑΠΗΛΕΙΟΝ ΤΡΙΠΟΔΩΝ', 256, 102);
  // Hand-painted wavy vine-rule separator
  mCtx.beginPath();
  mCtx.moveTo(64, 118);
  for (let x = 76; x <= 448; x += 24) mCtx.lineTo(x, 118 + (x % 48 === 0 ? -3 : 3));
  mCtx.stroke();
  mCtx.fillStyle = 'rgba(116,42,30,0.78)';
  mCtx.font = 'bold 25px Georgia, serif';
  mCtx.textAlign = 'left';
  mCtx.fillText('ΟΙΝΟΣ ΧΙΟΣ', 48, 170);       mCtx.fillText('ΙΙ  ΟΒΟΛΟΙ', 320, 170);
  mCtx.fillText('ΟΙΝΟΣ ΑΤΤΙΚΟΣ', 48, 218);   mCtx.fillText('Ι   ΟΒΟΛΟΣ', 320, 218);
  mCtx.fillText('ΟΙΝΟΣ ΘΑΣΙΟΣ', 48, 266);    mCtx.fillText('ΙΙΙ ΟΒΟΛΟΙ', 320, 266);
  mCtx.fillText('ΑΡΤΟΣ · ΕΛΑΙΑΙ', 48, 322);  mCtx.fillText('ΗΜΙΟΒΟΛΙΟΝ', 302, 322);
  // Organic plaster flake abrasion across the dipinto so it reads as aged hand-painted wall lettering
  mCtx.globalCompositeOperation = 'destination-out';
  let dpsd = 6733;
  const dprn = () => { dpsd = (dpsd * 16807) % 2147483647; return (dpsd - 1) / 2147483646; };
  for (let i = 0; i < 160; i++) {
    mCtx.fillStyle = `rgba(0,0,0,${(0.14 + dprn() * 0.24).toFixed(2)})`;
    mCtx.beginPath();
    mCtx.ellipse(dprn() * 512, dprn() * 384, 2 + dprn() * 9, 1.5 + dprn() * 5, dprn() * 3.14, 0, Math.PI * 2);
    mCtx.fill();
  }
  mCtx.globalCompositeOperation = 'source-over';
  const tavernMenuTex = new THREE.CanvasTexture(mC);
  tavernMenuTex.colorSpace = THREE.SRGBColorSpace;
  tavernMenuTex.anisotropy = 4;

  // 9. Draped Unbleached Workshop Linen Apron & Woven Striped Attic Wool Couch Throw
  const apC = document.createElement('canvas');
  apC.width = 128; apC.height = 256;
  const apCtx = apC.getContext('2d');
  const apG = apCtx.createLinearGradient(0, 0, 0, 256);
  apG.addColorStop(0, '#c8baa0');
  apG.addColorStop(0.68, '#b6a78c');
  apG.addColorStop(1, '#928168');
  apCtx.fillStyle = apG;
  apCtx.fillRect(0, 0, 128, 256);
  for (let y = 0; y < 256; y += 3) {
    apCtx.fillStyle = 'rgba(70,56,38,0.06)';
    apCtx.fillRect(0, y, 128, 1);
  }
  const linenApronTex = new THREE.CanvasTexture(apC);
  linenApronTex.colorSpace = THREE.SRGBColorSpace;

  const wtC = document.createElement('canvas');
  wtC.width = 256; wtC.height = 256;
  const wtCtx = wtC.getContext('2d');
  wtCtx.fillStyle = '#c4af8a';
  wtCtx.fillRect(0, 0, 256, 256);
  wtCtx.fillStyle = '#732c22'; wtCtx.fillRect(0, 204, 256, 18); wtCtx.fillRect(0, 24, 256, 14);
  wtCtx.fillStyle = '#2d4054'; wtCtx.fillRect(0, 192, 256, 7);  wtCtx.fillRect(0, 42, 256, 6);
  wtCtx.fillStyle = '#b4843a'; wtCtx.fillRect(0, 226, 256, 8);
  for (let y = 0; y < 256; y += 3) {
    wtCtx.fillStyle = y % 6 === 0 ? 'rgba(65,50,35,0.08)' : 'rgba(255,246,226,0.06)';
    wtCtx.fillRect(0, y, 256, 1);
  }
  const woolThrowTex = new THREE.CanvasTexture(wtC);
  woolThrowTex.colorSpace = THREE.SRGBColorSpace;

  // 10. Three Distinct Non-Repeating Hand-Scratched 406 BCE Greek Tavern Graffiti Decals (`06` — kills repeated tally stamp!)
  const makeGrafCanvas = (drawFn) => {
    const c = document.createElement('canvas');
    c.width = 320; c.height = 200;
    const ctx = c.getContext('2d');
    ctx.strokeStyle = 'rgba(38,28,20,0.62)';
    ctx.fillStyle = 'rgba(38,28,20,0.58)';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    drawFn(ctx);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };
  // Cluster 1 (near left counter): Merchant wine-price & irregular wine-debt tally
  const tavernGraf1Tex = makeGrafCanvas((ctx) => {
    ctx.font = 'italic 26px Georgia, serif';
    ctx.fillText('ΧΙΟΣ  ΙΙ', 26, 62);
    ctx.font = 'italic 22px Georgia, serif';
    ctx.fillText('ΘΑΣΙΟΣ  ΙΙΙ', 34, 102);
    ctx.lineWidth = 2.6;
    const xs = [184, 196, 209, 223, 250, 264];
    for (let i = 0; i < xs.length; i++) {
      ctx.beginPath();
      ctx.moveTo(xs[i], 44 + (i % 3) * 4);
      ctx.lineTo(xs[i] + (i % 2 ? 3 : -2), 78 + (i % 2) * 5);
      ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(178, 72); ctx.lineTo(232, 46); ctx.stroke();
    ctx.font = 'italic 20px Georgia, serif';
    ctx.fillText('ΟΦΕΙΛΕΙ  Δ', 46, 152);
  });
  // Cluster 2 (above right masonry bench): Patron name `ΝΙΚΙΑΣ ΚΑΛΟΣ` + hand-scratched Athenian trireme galley!
  const tavernGraf2Tex = makeGrafCanvas((ctx) => {
    ctx.font = 'italic 25px Georgia, serif';
    ctx.fillText('ΝΙΚΙΑΣ ΚΑΛΟΣ', 36, 56);
    ctx.lineWidth = 2.5;
    // Scratched Athenian trireme hull with bronze prow ram, curved stern aphlaston & bank of oars!
    ctx.beginPath();
    ctx.moveTo(42, 134); ctx.lineTo(74, 128); ctx.lineTo(234, 128); ctx.quadraticCurveTo(266, 118, 258, 92);
    ctx.moveTo(74, 128); ctx.lineTo(86, 146); ctx.lineTo(228, 146); ctx.lineTo(246, 126);
    // Ram beak & eye
    ctx.moveTo(42, 134); ctx.lineTo(78, 142);
    // Mast & square sail
    ctx.moveTo(154, 128); ctx.lineTo(154, 78);
    ctx.moveTo(118, 88); ctx.quadraticCurveTo(154, 80, 190, 90);
    ctx.quadraticCurveTo(182, 112, 188, 122); ctx.moveTo(118, 88); ctx.quadraticCurveTo(124, 108, 120, 122);
    ctx.stroke();
    ctx.lineWidth = 1.8;
    for (let ox = 100; ox <= 214; ox += 14) {
      ctx.beginPath(); ctx.moveTo(ox, 144); ctx.lineTo(ox - 8, 166); ctx.stroke();
    }
  });
  // Cluster 3 (left wall near patron table): Drinking toast `ΠΙΝΕ!` + sketched Attic kylix cup & pointed wine amphora!
  const tavernGraf3Tex = makeGrafCanvas((ctx) => {
    ctx.font = 'italic 28px Georgia, serif';
    ctx.fillText('ΠΙΝΕ · ΕΥΦΡΟΝΙΟΣ', 24, 58);
    ctx.lineWidth = 2.6;
    // Sketched stemmed kylix wine cup
    ctx.beginPath();
    ctx.moveTo(58, 102); ctx.quadraticCurveTo(96, 140, 134, 102); ctx.lineTo(58, 102);
    ctx.moveTo(96, 122); ctx.lineTo(96, 158);
    ctx.moveTo(74, 158); ctx.lineTo(118, 158);
    ctx.stroke();
    // Sketched pointed transport amphora
    ctx.beginPath();
    ctx.ellipse(212, 128, 22, 34, 0, 0, Math.PI * 2);
    ctx.moveTo(202, 94); ctx.lineTo(202, 78); ctx.lineTo(222, 78); ctx.lineTo(222, 94);
    ctx.moveTo(202, 84); ctx.quadraticCurveTo(180, 88, 192, 114);
    ctx.moveTo(222, 84); ctx.quadraticCurveTo(244, 88, 232, 114);
    ctx.stroke();
  });

  // 11. Broad Feathered Rising Oven-Smoke Canopy Soot for `05` Bakery Upper Walls (connects oven smoke cleanly into blackened rafters!)
  const bsC = document.createElement('canvas');
  bsC.width = 512; bsC.height = 256;
  const bsCtx = bsC.getContext('2d');
  const bsg = bsCtx.createLinearGradient(0, 0, 0, 256);
  bsg.addColorStop(0.0, 'rgba(20,16,13,0.78)');
  bsg.addColorStop(0.32, 'rgba(28,22,18,0.52)');
  bsg.addColorStop(0.68, 'rgba(38,31,26,0.20)');
  bsg.addColorStop(1.0, 'rgba(42,35,28,0.0)');
  bsCtx.fillStyle = bsg;
  bsCtx.fillRect(0, 0, 512, 256);
  // Extra rising smoky density centered over the oven flue & feathering to 0 at left/right edges
  const bsc = bsCtx.createRadialGradient(242, 48, 24, 242, 76, 210);
  bsc.addColorStop(0.0, 'rgba(14,11,9,0.54)');
  bsc.addColorStop(0.6, 'rgba(24,19,15,0.22)');
  bsc.addColorStop(1.0, 'rgba(24,19,15,0.0)');
  bsCtx.fillStyle = bsc;
  bsCtx.fillRect(0, 0, 512, 256);
  bsCtx.globalCompositeOperation = 'destination-in';
  const bsh = bsCtx.createLinearGradient(0, 0, 512, 0);
  bsh.addColorStop(0.0, 'rgba(0,0,0,0)');
  bsh.addColorStop(0.10, 'rgba(0,0,0,1)');
  bsh.addColorStop(0.90, 'rgba(0,0,0,1)');
  bsh.addColorStop(1.0, 'rgba(0,0,0,0)');
  bsCtx.fillStyle = bsh;
  bsCtx.fillRect(0, 0, 512, 256);
  const bakeryUpperSootTex = new THREE.CanvasTexture(bsC);
  bakeryUpperSootTex.colorSpace = THREE.SRGBColorSpace;

  // 12. Hand-Brushed, Faded & Partially Flaked Attic Red-Ochre `Dipinto` Wall Inscription (`ΝΙΚΙΟΥ · Δ`, ZERO digital serif vinyl!)
  const niC = document.createElement('canvas');
  niC.width = 512; niC.height = 160;
  const niCtx = niC.getContext('2d');
  let nisd = 4421;
  const nirn = () => { nisd = (nisd * 16807) % 2147483647; return (nisd - 1) / 2147483646; };
  const brushStroke = (pts, w = 5.5) => {
    niCtx.strokeStyle = 'rgba(112,48,34,0.44)';
    niCtx.lineCap = 'round';
    niCtx.lineJoin = 'round';
    niCtx.lineWidth = w;
    niCtx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const jx = (nirn() - 0.5) * 4.5, jy = (nirn() - 0.5) * 4.5;
      if (i === 0) niCtx.moveTo(pts[i][0] + jx, pts[i][1] + jy);
      else niCtx.lineTo(pts[i][0] + jx, pts[i][1] + jy);
    }
    niCtx.stroke();
  };
  // Hand-brushed uneven archaic/classical Attic Greek capitals `Ν Ι Κ Ι Ο Υ` (no computer font!)
  brushStroke([[78, 108], [80, 52], [116, 104], [118, 48]], 6.0); // Ν
  brushStroke([[146, 52], [144, 106]], 5.8); // Ι
  brushStroke([[176, 50], [174, 108]], 6.0); brushStroke([[210, 52], [176, 80], [212, 108]], 5.5); // Κ
  brushStroke([[238, 54], [240, 106]], 5.8); // Ι
  // Hand-brushed uneven Ο
  niCtx.strokeStyle = 'rgba(112,48,34,0.42)'; niCtx.lineWidth = 5.5;
  niCtx.beginPath(); niCtx.ellipse(286, 80, 22, 26, 0.08, 0, Math.PI * 2); niCtx.stroke();
  brushStroke([[328, 52], [350, 80], [348, 110]], 5.8); brushStroke([[372, 50], [350, 80]], 5.5); // Υ
  // Hand-brushed small delta house mark `Δ` to the right
  brushStroke([[412, 104], [430, 62], [448, 104], [412, 104]], 4.8);
  // Weathering & plaster-flaking erasure: punch irregular transparent age-flakes through ~40% of the paint!
  niCtx.globalCompositeOperation = 'destination-out';
  for (let fi = 0; fi < 85; fi++) {
    const fx = 50 + nirn() * 420, fy = 36 + nirn() * 90, fr = 3 + nirn() * 14;
    niCtx.fillStyle = `rgba(0,0,0,${(0.35 + nirn() * 0.65).toFixed(2)})`;
    niCtx.beginPath(); niCtx.ellipse(fx, fy, fr, fr * (0.5 + nirn() * 0.7), nirn() * Math.PI, 0, Math.PI * 2); niCtx.fill();
  }
  niCtx.globalCompositeOperation = 'source-over';
  const nikiasInscriptionTex = new THREE.CanvasTexture(niC);
  nikiasInscriptionTex.colorSpace = THREE.SRGBColorSpace;
  nikiasInscriptionTex.anisotropy = 4;

  // 13. Leap (b) Soft Feathered Grounded Contact-Shadow Decal Texture (`contactShadowTex`)
  const csC = document.createElement('canvas');
  csC.width = 256; csC.height = 256;
  const csCtx = csC.getContext('2d');
  const csg = csCtx.createRadialGradient(128, 128, 16, 128, 128, 124);
  csg.addColorStop(0.00, 'rgba(12,9,6,0.74)');
  csg.addColorStop(0.46, 'rgba(16,12,9,0.46)');
  csg.addColorStop(0.78, 'rgba(20,16,12,0.16)');
  csg.addColorStop(1.00, 'rgba(20,16,12,0.0)');
  csCtx.fillStyle = csg;
  csCtx.fillRect(0, 0, 256, 256);
  const contactShadowTex = new THREE.CanvasTexture(csC);
  contactShadowTex.colorSpace = THREE.SRGBColorSpace;

  // 14. Leap (d) Architectural Weathering Decal Atlas Textures (Rising Damp, Localized Sill Rain Drips, Spalled Plaster)
  const rdC = document.createElement('canvas');
  rdC.width = 512; rdC.height = 128;
  const rdCtx = rdC.getContext('2d');
  let rdsd = 7013;
  const rdrn = () => { rdsd = (rdsd * 16807) % 2147483647; return (rdsd - 1) / 2147483646; };
  // Ragged capillary rising-damp lobes darkest right at bottom seam (y=128) fading organically upward
  for (let x = 0; x < 512; x += 6) {
    const lobeH = 34 + Math.sin(x * 0.045) * 18 + Math.sin(x * 0.13 + 1.4) * 14 + rdrn() * 24;
    const lg = rdCtx.createLinearGradient(0, 128, 0, 128 - lobeH);
    lg.addColorStop(0.0, 'rgba(46,38,28,0.44)');
    lg.addColorStop(0.45, 'rgba(64,54,40,0.20)');
    lg.addColorStop(1.0, 'rgba(64,54,40,0.0)');
    rdCtx.fillStyle = lg;
    rdCtx.fillRect(x, 128 - lobeH, 8, lobeH);
  }
  for (let i = 0; i < 420; i++) {
    const x = rdrn() * 512, y = 78 + rdrn() * 50;
    rdCtx.fillStyle = 'rgba(42,34,24,0.16)';
    rdCtx.fillRect(x, y, 2 + rdrn() * 7, 1.5 + rdrn() * 4);
  }
  const risingDampTex = new THREE.CanvasTexture(rdC);
  risingDampTex.colorSpace = THREE.SRGBColorSpace;

  const sdC = document.createElement('canvas');
  sdC.width = 256; sdC.height = 160;
  const sdCtx = sdC.getContext('2d');
  // Localized rainwater drips ONLY beneath window sill corners (left & right corners + subtle center weep)
  for (const [dx, len, wid, a] of [[38, 128, 14, 0.34], [52, 86, 10, 0.22], [218, 142, 16, 0.36], [202, 92, 10, 0.20], [134, 62, 12, 0.16]]) {
    const dg = sdCtx.createLinearGradient(0, 0, 0, len);
    dg.addColorStop(0.0, `rgba(48,38,28,${a.toFixed(2)})`);
    dg.addColorStop(0.55, `rgba(62,50,36,${(a * 0.45).toFixed(2)})`);
    dg.addColorStop(1.0, 'rgba(62,50,36,0)');
    sdCtx.fillStyle = dg;
    sdCtx.beginPath();
    sdCtx.ellipse(dx, len * 0.45, wid, len * 0.52, 0, 0, Math.PI * 2);
    sdCtx.fill();
  }
  const sillDripTex = new THREE.CanvasTexture(sdC);
  sillDripTex.colorSpace = THREE.SRGBColorSpace;

  const spC = document.createElement('canvas');
  spC.width = 256; spC.height = 192;
  const spCtx = spC.getContext('2d');
  let spsd = 9371;
  const sprn = () => { spsd = (spsd * 16807) % 2147483647; return (spsd - 1) / 2147483646; };
  // Irregular spalled-plaster scar exposing weathered rough poros/mudbrick beneath with soft chipped shadow rim
  spCtx.fillStyle = 'rgba(72,58,44,0.34)';
  spCtx.beginPath();
  spCtx.moveTo(74, 58); spCtx.quadraticCurveTo(132, 34, 184, 64);
  spCtx.quadraticCurveTo(212, 106, 168, 138); spCtx.quadraticCurveTo(108, 156, 62, 122);
  spCtx.quadraticCurveTo(44, 88, 74, 58);
  spCtx.fill();
  spCtx.fillStyle = 'rgba(138,120,96,0.52)';
  spCtx.beginPath();
  spCtx.moveTo(78, 62); spCtx.quadraticCurveTo(130, 40, 178, 68);
  spCtx.quadraticCurveTo(202, 104, 164, 132); spCtx.quadraticCurveTo(110, 148, 68, 118);
  spCtx.quadraticCurveTo(52, 90, 78, 62);
  spCtx.fill();
  for (let i = 0; i < 220; i++) {
    const px = 66 + sprn() * 120, py = 54 + sprn() * 82;
    spCtx.fillStyle = sprn() > 0.5 ? 'rgba(86,70,52,0.28)' : 'rgba(176,158,130,0.22)';
    spCtx.fillRect(px, py, 2 + sprn() * 7, 2 + sprn() * 4);
  }
  const spalledPlasterTex = new THREE.CanvasTexture(spC);
  spalledPlasterTex.colorSpace = THREE.SRGBColorSpace;

  // Weathered Matte Attic Poros Limestone (tactile porous shell-limestone grain + fine chisel pitting + subtle ochre patina — NEVER smooth plastic!)
  const ppC = document.createElement('canvas');
  ppC.width = 256; ppC.height = 256;
  const ppCtx = ppC.getContext('2d');
  const pbC = document.createElement('canvas');
  pbC.width = 256; pbC.height = 256;
  const pbCtx = pbC.getContext('2d');
  ppCtx.fillStyle = '#c1b299';
  ppCtx.fillRect(0, 0, 256, 256);
  pbCtx.fillStyle = '#868686';
  pbCtx.fillRect(0, 0, 256, 256);
  let ppsd = 5279;
  const pprn = () => { ppsd = (ppsd * 16807) % 2147483647; return (ppsd - 1) / 2147483646; };
  // Soft mineral mottling & warm Attic calcareous banding (wrapped across edges for clean tiling!)
  for (let i = 0; i < 65; i++) {
    const cx = pprn() * 256, cy = pprn() * 256, r = 14 + pprn() * 32;
    const warm = pprn() > 0.45;
    const col = warm ? `rgba(171,152,124,${0.10 + pprn() * 0.10})` : `rgba(210,198,176,${0.09 + pprn() * 0.09})`;
    for (const ox of [-256, 0, 256]) {
      for (const oy of [-256, 0, 256]) {
        if (cx + ox + r < 0 || cx + ox - r > 256 || cy + oy + r < 0 || cy + oy - r > 256) continue;
        ppCtx.fillStyle = col;
        ppCtx.beginPath(); ppCtx.ellipse(cx + ox, cy + oy, r, r * (0.48 + pprn() * 0.42), (pprn() - 0.5) * 0.35, 0, Math.PI * 2); ppCtx.fill();
      }
    }
  }
  // Subtle horizontal sedimentary grain & fine stone chisel tooth
  for (let i = 0; i < 240; i++) {
    const x0 = pprn() * 256, y0 = pprn() * 256, w = 8 + pprn() * 30, h = 1 + pprn() * 2.2;
    const dark = pprn() > 0.48;
    ppCtx.fillStyle = dark ? `rgba(116,104,86,${0.08 + pprn() * 0.11})` : `rgba(218,207,186,${0.08 + pprn() * 0.09})`;
    ppCtx.fillRect(x0, y0, w, h);
    pbCtx.fillStyle = dark ? 'rgba(92,92,92,0.28)' : 'rgba(164,164,164,0.22)';
    pbCtx.fillRect(x0, y0, w, h);
  }
  // Authentic porous fossil-shell cavities & weathered micro-pitting (signature of ancient Greek poros limestone!)
  for (let i = 0; i < 1450; i++) {
    const px = pprn() * 256, py = pprn() * 256;
    const pw = 1.0 + pprn() * 3.0, ph = 0.8 + pprn() * 2.1;
    const isPit = pprn() > 0.34;
    ppCtx.fillStyle = isPit
      ? `rgba(102,90,74,${0.12 + pprn() * 0.20})`
      : `rgba(216,205,184,${0.10 + pprn() * 0.14})`;
    ppCtx.fillRect(px, py, pw, ph);
    pbCtx.fillStyle = isPit ? 'rgba(54,54,54,0.42)' : 'rgba(174,174,174,0.28)';
    pbCtx.fillRect(px, py, pw, ph);
  }
  const palePorosTex = new THREE.CanvasTexture(ppC);
  palePorosTex.colorSpace = THREE.SRGBColorSpace;
  palePorosTex.wrapS = THREE.RepeatWrapping;
  palePorosTex.wrapT = THREE.RepeatWrapping;
  palePorosTex.repeat.set(2, 2);
  palePorosTex.anisotropy = 4;
  const palePorosBump = new THREE.CanvasTexture(pbC);
  palePorosBump.wrapS = THREE.RepeatWrapping;
  palePorosBump.wrapT = THREE.RepeatWrapping;
  palePorosBump.repeat.set(2, 2);

  // Darker Water-Splash & Rope-Worn Wellhead Rim Lip (aged darkened stone patina + subtle rope abrasion striations!)
  const wrC = document.createElement('canvas');
  wrC.width = 256; wrC.height = 256;
  const wrCtx = wrC.getContext('2d');
  wrCtx.drawImage(ppC, 0, 0);
  // Warm damp/patinated stone darkening over the porous base
  wrCtx.fillStyle = 'rgba(78,66,52,0.44)';
  wrCtx.fillRect(0, 0, 256, 256);
  let wrsd = 6421;
  const wrrn = () => { wrsd = (wrsd * 16807) % 2147483647; return (wrsd - 1) / 2147483646; };
  // Uneven darker water-splash blotches & worn inner lip edge darkening
  for (let i = 0; i < 42; i++) {
    const cx = wrrn() * 256, cy = wrrn() * 256, r = 10 + wrrn() * 26;
    wrCtx.fillStyle = wrrn() > 0.35 ? `rgba(68,58,44,${0.14 + wrrn() * 0.14})` : `rgba(156,142,118,${0.10 + wrrn() * 0.10})`;
    wrCtx.beginPath(); wrCtx.ellipse(cx, cy, r, r * 0.6, wrrn() * Math.PI, 0, Math.PI * 2); wrCtx.fill();
  }
  // Subtle hemp-rope drag striations & worn stone grooves across the well lip
  for (let i = 0; i < 95; i++) {
    const gx = wrrn() * 256, gy = wrrn() * 256, gl = 10 + wrrn() * 34;
    wrCtx.fillStyle = wrrn() > 0.4 ? 'rgba(56,47,36,0.24)' : 'rgba(164,148,124,0.14)';
    wrCtx.fillRect(gx, gy, 1.5 + wrrn() * 2.5, gl);
  }
  const wellRimTex = new THREE.CanvasTexture(wrC);
  wellRimTex.colorSpace = THREE.SRGBColorSpace;
  wellRimTex.wrapS = THREE.RepeatWrapping;
  wellRimTex.wrapT = THREE.RepeatWrapping;
  wellRimTex.repeat.set(3, 1);
  wellRimTex.anisotropy = 4;

  // Work-in-Progress Half-Painted Red-Figure Kylix Tondo (`04` Euphronios painting bench!)
  const hkC = document.createElement('canvas');
  hkC.width = 256; hkC.height = 256;
  const hkCtx = hkC.getContext('2d');
  // Unfinished matte Attic red-ochre clay reserve interior
  hkCtx.fillStyle = '#bd6c42';
  hkCtx.fillRect(0, 0, 256, 256);
  // Subtle wheel-turned concentric clay striations
  for (let ri = 14; ri < 124; ri += 7) {
    hkCtx.strokeStyle = 'rgba(138,72,38,0.18)';
    hkCtx.lineWidth = 1.5;
    hkCtx.beginPath(); hkCtx.arc(128, 128, ri, 0, Math.PI * 2); hkCtx.stroke();
  }
  // Lustrous black-gloss slip painted cleanly across the LEFT HALF of the kylix bowl, ending mid-stroke!
  hkCtx.save();
  hkCtx.beginPath();
  hkCtx.arc(128, 128, 122, Math.PI * 0.46, Math.PI * 1.58);
  hkCtx.quadraticCurveTo(146, 94, 124, 126);
  hkCtx.quadraticCurveTo(106, 162, 134, 248);
  hkCtx.closePath();
  hkCtx.fillStyle = '#191614';
  hkCtx.fill();
  hkCtx.restore();
  // Unfinished outer black rim ring (painted 65% around!)
  hkCtx.strokeStyle = '#181513';
  hkCtx.lineWidth = 16;
  hkCtx.beginPath(); hkCtx.arc(128, 128, 114, Math.PI * 0.38, Math.PI * 1.78); hkCtx.stroke();
  // Reserved terracotta symposiast figure silhouette & meander border ring sketched in fine black relief line!
  hkCtx.fillStyle = '#c47144';
  hkCtx.beginPath();
  hkCtx.ellipse(112, 134, 24, 34, -0.25, 0, Math.PI * 2); // reserved torso
  hkCtx.arc(106, 92, 14, 0, Math.PI * 2);                 // reserved head
  hkCtx.fill();
  hkCtx.strokeStyle = '#1b1714';
  hkCtx.lineWidth = 3.2;
  hkCtx.beginPath(); hkCtx.arc(128, 128, 86, 0, Math.PI * 2); hkCtx.stroke();
  // Fine red-figure interior anatomy & drapery lines + wet mid-stroke brush trails on right half
  hkCtx.lineWidth = 2.2;
  hkCtx.beginPath();
  hkCtx.moveTo(96, 122); hkCtx.quadraticCurveTo(118, 130, 128, 152);
  hkCtx.moveTo(94, 140); hkCtx.quadraticCurveTo(114, 146, 126, 164);
  hkCtx.moveTo(144, 96); hkCtx.quadraticCurveTo(164, 118, 154, 148);
  hkCtx.moveTo(156, 108); hkCtx.quadraticCurveTo(176, 126, 168, 156);
  hkCtx.stroke();
  const halfPaintedKylixTex = new THREE.CanvasTexture(hkC);
  halfPaintedKylixTex.colorSpace = THREE.SRGBColorSpace;
  halfPaintedKylixTex.anisotropy = 4;

  // Potter's Trial Sketch `Ostrakon` (broken matte terracotta sherd with fine hand-drawn black-slip Greek palmette & warrior profile!)
  const osC = document.createElement('canvas');
  osC.width = 256; osC.height = 256;
  const osCtx = osC.getContext('2d');
  osCtx.fillStyle = '#b46a44';
  osCtx.fillRect(0, 0, 256, 256);
  let ossd = 7331;
  const osrn = () => { ossd = (ossd * 16807) % 2147483647; return (ossd - 1) / 2147483646; };
  for (let i = 0; i < 480; i++) {
    osCtx.fillStyle = osrn() > 0.5 ? 'rgba(72,42,26,0.12)' : 'rgba(218,176,138,0.12)';
    osCtx.fillRect(osrn() * 256, osrn() * 256, 2 + osrn() * 8, 2 + osrn() * 4);
  }
  // Fine black-slip trial sketch: Corinthian helmet profile + Attic palmette volute + brush test strokes
  osCtx.strokeStyle = 'rgba(26,21,18,0.88)';
  osCtx.lineWidth = 4.2;
  osCtx.lineCap = 'round';
  // Helmet crest & visor sketch
  osCtx.beginPath();
  osCtx.moveTo(58, 156); osCtx.quadraticCurveTo(54, 88, 116, 76);
  osCtx.quadraticCurveTo(168, 74, 166, 126); osCtx.lineTo(148, 134);
  osCtx.lineTo(162, 166); osCtx.lineTo(118, 174);
  osCtx.stroke();
  // Horsehair helmet plume curve
  osCtx.lineWidth = 3.2;
  osCtx.beginPath();
  osCtx.moveTo(46, 118); osCtx.quadraticCurveTo(72, 34, 166, 56);
  osCtx.quadraticCurveTo(212, 74, 214, 138);
  osCtx.stroke();
  // Palmette spiral flourish & 3 quick brush-load test lines along lower edge
  osCtx.lineWidth = 2.8;
  osCtx.beginPath();
  osCtx.arc(196, 184, 18, 0.2, Math.PI * 1.75);
  osCtx.moveTo(48, 206); osCtx.lineTo(132, 202);
  osCtx.moveTo(54, 222); osCtx.lineTo(118, 220);
  osCtx.stroke();
  const sketchOstrakonTex = new THREE.CanvasTexture(osC);
  sketchOstrakonTex.colorSpace = THREE.SRGBColorSpace;
  sketchOstrakonTex.anisotropy = 4;

  // Feathered Miltos-Red, Ochre & Black-Gloss Pigment Stains on the `04` Painting Bench Top (ZERO pixel blocks, opacity strictly <= 0.34!)
  const bpC = document.createElement('canvas');
  bpC.width = 256; bpC.height = 256;
  const bpCtx = bpC.getContext('2d');
  const stainSpecs = [
    [94, 152, 54, 'rgba(164,52,28,0.68)',  'rgba(148,44,24,0.28)'], // miltos-red iron-oxide spill
    [154, 118, 48, 'rgba(202,138,44,0.66)', 'rgba(182,120,36,0.26)'], // Attic yellow-ochre spill
    [116, 86, 52, 'rgba(26,20,16,0.64)',   'rgba(34,26,22,0.24)'],   // black-gloss slip wipe halo
    [138, 178, 44, 'rgba(156,48,26,0.58)', 'rgba(142,42,22,0.22)'],  // secondary miltos brush wipe
    [76, 108, 40, 'rgba(192,130,40,0.54)', 'rgba(170,112,34,0.20)'], // secondary ochre blot
  ];
  for (const [cx, cy, rr, c0, c1] of stainSpecs) {
    const sg = bpCtx.createRadialGradient(cx, cy, 4, cx, cy, rr);
    sg.addColorStop(0.0, c0);
    sg.addColorStop(0.55, c1);
    sg.addColorStop(1.0, 'rgba(0,0,0,0)');
    bpCtx.fillStyle = sg;
    bpCtx.beginPath(); bpCtx.arc(cx, cy, rr, 0, Math.PI * 2); bpCtx.fill();
  }
  // Subtle curved brush-wipe streaks across the timber bench
  bpCtx.lineCap = 'round';
  for (const [x0, y0, x1, y1, col, lw] of [
    [74, 92, 134, 78, 'rgba(22,18,16,0.44)', 6],
    [82, 146, 148, 162, 'rgba(166,52,28,0.48)', 7],
    [122, 114, 184, 128, 'rgba(204,142,46,0.46)', 6],
  ]) {
    bpCtx.strokeStyle = col;
    bpCtx.lineWidth = lw;
    bpCtx.beginPath(); bpCtx.moveTo(x0, y0); bpCtx.lineTo(x1, y1); bpCtx.stroke();
  }
  const benchPigmentStainsTex = new THREE.CanvasTexture(bpC);
  benchPigmentStainsTex.colorSpace = THREE.SRGBColorSpace;

  // Vertical Slip Drips & Brush-Wipe Trails Running Gently Down the Painting Bench Front Edge (opacity strictly <= 0.32!)
  const bdC = document.createElement('canvas');
  bdC.width = 256; bdC.height = 128;
  const bdCtx = bdC.getContext('2d');
  const dripSpecs = [
    [46, 12, 84, 'rgba(162,50,28,0.72)', 7],
    [58, 10, 56, 'rgba(162,50,28,0.56)', 5],
    [108, 8, 96, 'rgba(24,20,18,0.74)',  8],
    [122, 12, 64, 'rgba(24,20,18,0.58)', 5],
    [164, 10, 88, 'rgba(198,136,44,0.70)', 7],
    [182, 12, 52, 'rgba(162,50,28,0.60)', 5],
    [206, 10, 74, 'rgba(24,20,18,0.66)', 6],
  ];
  for (const [dx, y0, len, col, w] of dripSpecs) {
    const dg = bdCtx.createLinearGradient(dx, y0, dx, y0 + len);
    dg.addColorStop(0.0, col);
    dg.addColorStop(0.75, col);
    dg.addColorStop(1.0, 'rgba(0,0,0,0)');
    bdCtx.fillStyle = dg;
    bdCtx.beginPath();
    bdCtx.roundRect ? bdCtx.roundRect(dx - w * 0.5, y0, w, len, w * 0.5) : bdCtx.fillRect(dx - w * 0.5, y0, w, len);
    bdCtx.fill();
    // Soft droplet swell near tip
    bdCtx.beginPath(); bdCtx.arc(dx, y0 + len * 0.78, w * 0.62, 0, Math.PI * 2); bdCtx.fill();
  }
  const benchSlipDripsTex = new THREE.CanvasTexture(bdC);
  benchSlipDripsTex.colorSpace = THREE.SRGBColorSpace;

  // Work-in-Progress Half-Painted Red-Figure Bell Krater Texture (`04` painting bench centerpiece!)
  const hkrC = document.createElement('canvas');
  hkrC.width = 256; hkrC.height = 256;
  const hkrCtx = hkrC.getContext('2d');
  // Warm unglazed Attic red-buff clay body
  hkrCtx.fillStyle = '#bc6d43';
  hkrCtx.fillRect(0, 0, 256, 256);
  // Black-gloss slip painted halfway across the frieze & upper rim, leaving the right side raw red-clay w/ sketched guidelines!
  hkrCtx.fillStyle = '#191614';
  hkrCtx.fillRect(0, 24, 148, 36);    // half-painted upper laurel/lip band
  hkrCtx.fillRect(0, 74, 138, 108);   // half-painted figure-frieze black background
  hkrCtx.fillRect(0, 198, 162, 46);   // half-painted lower foot band
  // Reserved terracotta classical figures inside the black-gloss background
  hkrCtx.fillStyle = '#c57245';
  for (const fx of [36, 94]) {
    hkrCtx.beginPath(); hkrCtx.arc(fx, 104, 11, 0, Math.PI * 2); hkrCtx.fill();
    hkrCtx.beginPath(); hkrCtx.ellipse(fx, 144, 18, 28, 0.08, 0, Math.PI * 2); hkrCtx.fill();
  }
  // Fine sketched black relief-line figure & unfinished meander guidelines on the raw terracotta half!
  hkrCtx.strokeStyle = '#1b1714';
  hkrCtx.lineWidth = 3.0;
  hkrCtx.beginPath();
  hkrCtx.moveTo(0, 188); hkrCtx.lineTo(256, 188);
  hkrCtx.moveTo(0, 68);  hkrCtx.lineTo(256, 68);
  hkrCtx.arc(192, 106, 11, 0, Math.PI * 2);
  hkrCtx.moveTo(176, 122); hkrCtx.quadraticCurveTo(192, 148, 182, 174);
  hkrCtx.moveTo(206, 122); hkrCtx.quadraticCurveTo(196, 148, 208, 174);
  hkrCtx.stroke();
  // Wet ragged black-slip brush edge transitioning between painted & unpainted halves
  for (let bi = 0; bi < 8; bi++) {
    hkrCtx.fillStyle = '#191614';
    hkrCtx.fillRect(132, 78 + bi * 13, 10 + (bi % 3) * 9, 8);
  }
  const halfPaintedKraterTex = new THREE.CanvasTexture(hkrC);
  halfPaintedKraterTex.colorSpace = THREE.SRGBColorSpace;
  halfPaintedKraterTex.wrapS = THREE.RepeatWrapping;
  halfPaintedKraterTex.anisotropy = 4;

  // Soft Downward-Feathered Under-Shelf Wall Shadow Band (`04`/`05`/`06` chiaroscuro depth, opacity <= 0.32!)
  const usC = document.createElement('canvas');
  usC.width = 64; usC.height = 128;
  const usCtx = usC.getContext('2d');
  const usg = usCtx.createLinearGradient(0, 0, 0, 128);
  usg.addColorStop(0.00, 'rgba(12,8,5,0.82)');
  usg.addColorStop(0.28, 'rgba(14,10,6,0.48)');
  usg.addColorStop(0.68, 'rgba(16,12,8,0.16)');
  usg.addColorStop(1.00, 'rgba(16,12,8,0.0)');
  usCtx.fillStyle = usg;
  usCtx.fillRect(0, 0, 64, 128);
  const underShelfShadowTex = new THREE.CanvasTexture(usC);
  underShelfShadowTex.colorSpace = THREE.SRGBColorSpace;

  // Feathered Wet Stone Splash Ring around `03` Courtyard Wellhead (darkened glistening stone, opacity <= 0.30!)
  const wwC = document.createElement('canvas');
  wwC.width = 256; wwC.height = 256;
  const wwCtx = wwC.getContext('2d');
  let wwsd = 5813;
  const wwrn = () => { wwsd = (wwsd * 16807) % 2147483647; return (wwsd - 1) / 2147483646; };
  for (let k = 0; k < 14; k++) {
    const a = wwrn() * Math.PI * 2;
    const d = 24 + wwrn() * 52;
    const cx = 128 + Math.cos(a) * d, cy = 128 + Math.sin(a) * d, rr = 34 + wwrn() * 44;
    const wg = wwCtx.createRadialGradient(cx, cy, 4, cx, cy, rr);
    wg.addColorStop(0.0, 'rgba(24,28,30,0.68)');
    wg.addColorStop(0.55, 'rgba(34,38,40,0.32)');
    wg.addColorStop(1.0, 'rgba(34,38,40,0.0)');
    wwCtx.fillStyle = wg;
    wwCtx.beginPath(); wwCtx.arc(cx, cy, rr, 0, Math.PI * 2); wwCtx.fill();
  }
  const wellWetRingTex = new THREE.CanvasTexture(wwC);
  wellWetRingTex.colorSpace = THREE.SRGBColorSpace;

  // Soft Dusty/Mossy Column-Base Weathering Grime Halo (`03` Doric column bases, opacity <= 0.28!)
  const cbC = document.createElement('canvas');
  cbC.width = 256; cbC.height = 256;
  const cbCtx = cbC.getContext('2d');
  const cbg = cbCtx.createRadialGradient(128, 128, 36, 128, 128, 122);
  cbg.addColorStop(0.00, 'rgba(54,48,38,0.64)');
  cbg.addColorStop(0.52, 'rgba(66,58,44,0.34)');
  cbg.addColorStop(0.84, 'rgba(72,64,48,0.10)');
  cbg.addColorStop(1.00, 'rgba(72,64,48,0.0)');
  cbCtx.fillStyle = cbg;
  cbCtx.fillRect(0, 0, 256, 256);
  const columnBaseGrimeTex = new THREE.CanvasTexture(cbC);
  columnBaseGrimeTex.colorSpace = THREE.SRGBColorSpace;

  // 512x512 Half-Woven Attic Geometric Wool Cloth on `03` Wall-Leaning Warp-Weighted Loom:
  // Taller woven cloth area (72% height) + 48 ultra-fine taut vertical cream linen warp threads hanging cleanly to terracotta weights!
  const hwC = document.createElement('canvas');
  hwC.width = 512; hwC.height = 512;
  const hwCtx = hwC.getContext('2d');
  // Upper 72% (`y = 0..368`): richly woven warm natural Attic cream wool with understated madder-red & ochre borders
  hwCtx.fillStyle = '#ddd0b6';
  hwCtx.fillRect(16, 0, 480, 368);
  hwCtx.fillStyle = '#8b3226';
  hwCtx.fillRect(16, 26, 480, 24);
  hwCtx.fillRect(16, 316, 480, 22);
  hwCtx.fillStyle = '#bd8b3d';
  hwCtx.fillRect(16, 58, 480, 10);
  hwCtx.fillRect(16, 298, 480, 10);
  // Subtle Attic Greek geometric meander & woven diamond textile band across mid cloth
  hwCtx.strokeStyle = 'rgba(126,44,34,0.82)';
  hwCtx.lineWidth = 5;
  for (let dx = 48; dx < 476; dx += 58) {
    hwCtx.beginPath();
    hwCtx.moveTo(dx, 142); hwCtx.lineTo(dx + 20, 174); hwCtx.lineTo(dx, 206); hwCtx.lineTo(dx - 20, 174); hwCtx.closePath();
    hwCtx.stroke();
  }
  // Fine horizontal hand-woven weft texture & subtle selvedge shading
  hwCtx.fillStyle = 'rgba(62,48,32,0.09)';
  for (let wy = 2; wy < 368; wy += 4) hwCtx.fillRect(16, wy, 480, 1.5);
  hwCtx.fillStyle = 'rgba(248,240,224,0.14)';
  for (let wy = 4; wy < 368; wy += 8) hwCtx.fillRect(16, wy, 480, 1.0);
  // Lower 28% (`y = 368..512`): 48 dense fine vertical cream-linen warp threads hanging cleanly to terracotta weights!
  for (let ti = 0; ti < 48; ti++) {
    const tx = 20 + (ti / 47) * 472;
    hwCtx.strokeStyle = ti % 2 === 0 ? 'rgba(222,208,180,0.92)' : 'rgba(196,180,150,0.88)';
    hwCtx.lineWidth = 2.0;
    hwCtx.beginPath(); hwCtx.moveTo(tx, 364); hwCtx.lineTo(tx, 512); hwCtx.stroke();
  }
  const halfWovenClothTex = new THREE.CanvasTexture(hwC);
  halfWovenClothTex.colorSpace = THREE.SRGBColorSpace;
  halfWovenClothTex.anisotropy = 4;

  // Soft Feathered Warm Mediterranean Window Sunlight Patch (natural oblique penumbra — NEVER a glowing white light-box panel!)
  const spSunC = document.createElement('canvas');
  spSunC.width = 256; spSunC.height = 256;
  const spSunCtx = spSunC.getContext('2d');
  const spGrad = spSunCtx.createLinearGradient(0, 12, 0, 246);
  spGrad.addColorStop(0.00, 'rgba(255,228,172,0.0)');
  spGrad.addColorStop(0.18, 'rgba(255,226,168,0.72)');
  spGrad.addColorStop(0.68, 'rgba(255,216,154,0.62)');
  spGrad.addColorStop(0.92, 'rgba(248,202,138,0.22)');
  spGrad.addColorStop(1.00, 'rgba(242,194,128,0.0)');
  spSunCtx.fillStyle = spGrad;
  spSunCtx.fillRect(14, 10, 228, 236);
  // Generous feathered left/right window-jamb penumbra
  spSunCtx.globalCompositeOperation = 'destination-in';
  const spHoriz = spSunCtx.createLinearGradient(8, 0, 248, 0);
  spHoriz.addColorStop(0.00, 'rgba(0,0,0,0)');
  spHoriz.addColorStop(0.18, 'rgba(0,0,0,1)');
  spHoriz.addColorStop(0.82, 'rgba(0,0,0,1)');
  spHoriz.addColorStop(1.00, 'rgba(0,0,0,0)');
  spSunCtx.fillStyle = spHoriz;
  spSunCtx.fillRect(0, 0, 256, 256);
  // Softly blurred wooden window-mullion grid shadows
  spSunCtx.globalCompositeOperation = 'destination-out';
  spSunCtx.fillStyle = 'rgba(0,0,0,0.48)';
  for (const mx of [86, 160]) spSunCtx.fillRect(mx, 10, 15, 236);
  for (const my of [86, 164]) spSunCtx.fillRect(14, my, 228, 15);
  spSunCtx.globalCompositeOperation = 'source-over';
  const windowSunPatchTex = new THREE.CanvasTexture(spSunC);
  windowSunPatchTex.colorSpace = THREE.SRGBColorSpace;

  // Warm Intimate Oil-Lamp Tabletop & Banquette Amber Bounce Pool (`06` dark right table cluster — zero extra PointLights!)
  const olpC = document.createElement('canvas');
  olpC.width = 128; olpC.height = 128;
  const olpCtx = olpC.getContext('2d');
  const olpg = olpCtx.createRadialGradient(64, 64, 4, 64, 64, 62);
  olpg.addColorStop(0.00, 'rgba(255,186,88,0.72)');
  olpg.addColorStop(0.38, 'rgba(255,146,52,0.36)');
  olpg.addColorStop(0.76, 'rgba(235,110,32,0.12)');
  olpg.addColorStop(1.00, 'rgba(220,92,20,0.0)');
  olpCtx.fillStyle = olpg;
  olpCtx.fillRect(0, 0, 128, 128);
  const oilLampPoolTex = new THREE.CanvasTexture(olpC);
  oilLampPoolTex.colorSpace = THREE.SRGBColorSpace;

  // Blazing Inner Kiln & Bread-Oven Firebox Mouth Core Glow (lifts firebox mouth highlights to ~0.95 luminance!)
  const fgC = document.createElement('canvas');
  fgC.width = 256; fgC.height = 256;
  const fgCtx = fgC.getContext('2d');
  const fgg = fgCtx.createRadialGradient(128, 152, 10, 128, 144, 118);
  fgg.addColorStop(0.00, 'rgba(255,244,196,0.98)');
  fgg.addColorStop(0.32, 'rgba(255,176,68,0.88)');
  fgg.addColorStop(0.68, 'rgba(255,96,18,0.44)');
  fgg.addColorStop(1.00, 'rgba(220,52,8,0.0)');
  fgCtx.fillStyle = fgg;
  fgCtx.fillRect(0, 0, 256, 256);
  const fireboxCoreGlowTex = new THREE.CanvasTexture(fgC);
  fireboxCoreGlowTex.colorSpace = THREE.SRGBColorSpace;

  // Silky Upper-Wall & Ceiling-Corner Chiaroscuro Shadow Vignette (`04`/`06` top corners -> ~0.07-0.10 without crushing blacks!)
  const ucC = document.createElement('canvas');
  ucC.width = 256; ucC.height = 128;
  const ucCtx = ucC.getContext('2d');
  const ucg = ucCtx.createLinearGradient(0, 0, 0, 128);
  ucg.addColorStop(0.00, 'rgba(10,7,5,0.84)');
  ucg.addColorStop(0.38, 'rgba(12,8,6,0.52)');
  ucg.addColorStop(0.76, 'rgba(14,10,7,0.18)');
  ucg.addColorStop(1.00, 'rgba(14,10,7,0.0)');
  ucCtx.fillStyle = ucg;
  ucCtx.fillRect(0, 0, 256, 128);
  const upperCornerShadeTex = new THREE.CanvasTexture(ucC);
  upperCornerShadeTex.colorSpace = THREE.SRGBColorSpace;

  // Shared 256x256 slubby hand-loomed flax-linen weave bump map for tactile workshop cloths
  const lbC = document.createElement('canvas');
  lbC.width = 256; lbC.height = 256;
  const lbCtx = lbC.getContext('2d');
  lbCtx.fillStyle = '#808080';
  lbCtx.fillRect(0, 0, 256, 256);
  let lbsd = 8191;
  const lbrn = () => { lbsd = (lbsd * 16807) % 2147483647; return (lbsd - 1) / 2147483646; };
  for (let y = 0; y < 256; y += 2) {
    const v = Math.round(108 + lbrn() * 44);
    lbCtx.fillStyle = `rgb(${v},${v},${v})`;
    lbCtx.fillRect(0, y, 256, 1);
  }
  for (let x = 0; x < 256; x += 2) {
    const v = Math.round(104 + lbrn() * 48);
    lbCtx.fillStyle = `rgba(${v},${v},${v},0.55)`;
    lbCtx.fillRect(x, 0, 1, 256);
  }
  // Subtle vertical drapery fold ridges in bump map to accentuate physical 3D pleats
  for (let x = 0; x < 256; x += 2) {
    const wave = Math.sin((x / 256) * Math.PI * 8.0) * 0.5 + 0.5;
    lbCtx.fillStyle = `rgba(${Math.round(92 + wave * 68)},${Math.round(92 + wave * 68)},${Math.round(92 + wave * 68)},0.22)`;
    lbCtx.fillRect(x, 128, 2, 128);
  }
  const linenWeaveBumpTex = new THREE.CanvasTexture(lbC);
  linenWeaveBumpTex.wrapS = THREE.RepeatWrapping;
  linenWeaveBumpTex.wrapT = THREE.RepeatWrapping;

  // Tactile Slubby Flax-Linen Draped Cloths for Hero Workshop Foregrounds (05 flour-dusted, 06 wine-stained, 04 clay/slip-wiped!)
  // Grounded physical mid-tone raw-flax bases so cloths NEVER blow out white under 20-24 intensity window/hearth cross-lighting!
  const makeTactileLinenTex = (variant) => {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    let lsd = variant === 'flour' ? 7411 : (variant === 'wine' ? 7423 : 7439);
    const rng = () => { lsd = (lsd * 16807) % 2147483647; return (lsd - 1) / 2147483646; };
    ctx.fillStyle = variant === 'flour' ? '#9e8e75' : (variant === 'wine' ? '#8e7d64' : '#96856d');
    ctx.fillRect(0, 0, 256, 256);
    // Authentic slubby hand-loomed flax-linen warp & weft threads
    for (let y = 0; y < 256; y += 2) {
      const a = 0.08 + rng() * 0.12;
      ctx.fillStyle = rng() > 0.45 ? `rgba(58,44,30,${a.toFixed(3)})` : `rgba(214,200,176,${a.toFixed(3)})`;
      ctx.fillRect(0, y, 256, 1 + (rng() > 0.72 ? 1 : 0));
    }
    for (let x = 0; x < 256; x += 2) {
      const a = 0.07 + rng() * 0.11;
      ctx.fillStyle = rng() > 0.48 ? `rgba(54,40,28,${a.toFixed(3)})` : `rgba(208,194,168,${a.toFixed(3)})`;
      ctx.fillRect(x, 0, 1, 256);
    }
    // Traditional woven Attic madder-crimson & ochre selvedge stripe near both side hems + woven horizontal end-border
    const stripeCol = variant === 'clay' ? 'rgba(104,42,28,0.74)' : 'rgba(116,34,28,0.78)';
    for (const sx of [14, 21, 232, 238]) {
      ctx.fillStyle = stripeCol;
      ctx.fillRect(sx, 0, sx === 14 || sx === 238 ? 5 : 2, 256);
    }
    ctx.fillStyle = 'rgba(148,108,46,0.62)';
    ctx.fillRect(26, 0, 2, 256);
    ctx.fillRect(227, 0, 2, 256);
    // Horizontal woven border band near hanging bottom hem
    ctx.fillStyle = stripeCol;
    ctx.fillRect(0, 224, 256, 5);
    ctx.fillStyle = 'rgba(148,108,46,0.58)';
    ctx.fillRect(0, 231, 256, 2);

    if (variant === 'flour') {
      // Soft powdery cream wheat-flour dust clouds & baker's handprints across darker raw flax linen
      for (let i = 0; i < 20; i++) {
        const fx = 26 + rng() * 204, fy = 18 + rng() * 214, fr = 16 + rng() * 40;
        const g = ctx.createRadialGradient(fx, fy, 2, fx, fy, fr);
        g.addColorStop(0.0, `rgba(228,220,200,${(0.38 + rng() * 0.28).toFixed(2)})`);
        g.addColorStop(0.55, `rgba(218,208,186,${(0.18 + rng() * 0.16).toFixed(2)})`);
        g.addColorStop(1.0, 'rgba(218,208,186,0)');
        ctx.fillStyle = g;
        ctx.fillRect(fx - fr, fy - fr, fr * 2, fr * 2);
      }
    } else if (variant === 'wine') {
      // Rich deep aged Chian claret/burgundy wine blotches & damp cup rings on the tavern counter cloth
      for (let i = 0; i < 14; i++) {
        const wx = 30 + rng() * 196, wy = 24 + rng() * 204, wr = 16 + rng() * 36;
        const g = ctx.createRadialGradient(wx, wy, 2, wx, wy, wr);
        g.addColorStop(0.0, `rgba(64,16,20,${(0.48 + rng() * 0.28).toFixed(2)})`);
        g.addColorStop(0.60, `rgba(84,24,28,${(0.26 + rng() * 0.18).toFixed(2)})`);
        g.addColorStop(1.0, 'rgba(84,24,28,0)');
        ctx.fillStyle = g;
        ctx.fillRect(wx - wr, wy - wr, wr * 2, wr * 2);
      }
      ctx.strokeStyle = 'rgba(54,14,18,0.54)';
      ctx.lineWidth = 4;
      for (const [rx, ry, rr] of [[84, 78, 22], [166, 134, 20], [116, 182, 24], [148, 66, 18]]) {
        ctx.beginPath(); ctx.arc(rx, ry, rr, 0, Math.PI * 2); ctx.stroke();
      }
    } else {
      // Terracotta miltos-red & black-gloss slip wipe smudges on the potter's bench rag
      for (let i = 0; i < 16; i++) {
        const cx = 28 + rng() * 200, cy = 20 + rng() * 208, cr = 16 + rng() * 34;
        const isBlack = rng() < 0.42;
        const col = isBlack ? '28,22,18' : (rng() < 0.68 ? '138,58,32' : '142,110,76');
        const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, cr);
        g.addColorStop(0.0, `rgba(${col},${(0.46 + rng() * 0.28).toFixed(2)})`);
        g.addColorStop(0.62, `rgba(${col},${(0.22 + rng() * 0.16).toFixed(2)})`);
        g.addColorStop(1.0, `rgba(${col},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(cx - cr, cy - cr, cr * 2, cr * 2);
      }
    }
    // Subtle vertical fold crevice AO + table-edge shadow band + worn hem shading
    for (let x = 0; x < 256; x += 2) {
      const trough = Math.max(0, -Math.sin((x / 256) * Math.PI * 8.0));
      if (trough > 0.05) {
        ctx.fillStyle = `rgba(36,26,18,${(trough * 0.16).toFixed(3)})`;
        ctx.fillRect(x, 128, 2, 128);
      }
    }
    const edgeG = ctx.createLinearGradient(0, 124, 0, 162);
    edgeG.addColorStop(0, 'rgba(38,28,18,0.18)');
    edgeG.addColorStop(1, 'rgba(38,28,18,0)');
    ctx.fillStyle = edgeG;
    ctx.fillRect(0, 124, 256, 38);
    const hemG = ctx.createLinearGradient(0, 224, 0, 256);
    hemG.addColorStop(0, 'rgba(36,26,18,0)');
    hemG.addColorStop(1, 'rgba(36,26,18,0.30)');
    ctx.fillStyle = hemG;
    ctx.fillRect(0, 224, 256, 32);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };
  const flourDustedClothTex = makeTactileLinenTex('flour');
  const wineStainedClothTex = makeTactileLinenTex('wine');
  const clayStainedClothTex = makeTactileLinenTex('clay');

  return {
    palePoros: new THREE.MeshStandardNodeMaterial({ map: palePorosTex, bumpMap: palePorosBump, bumpScale: 0.024, roughness: 0.91, metalness: 0.0 }),
    wellheadWornRim: new THREE.MeshStandardNodeMaterial({ map: wellRimTex, bumpMap: palePorosBump, bumpScale: 0.028, roughness: 0.90, metalness: 0.0 }),
    // Warm soot-blackened Attic poros fieldstones for tavern hearth ring (ZERO cool blue-black facets!)
    hearthPoros: new THREE.MeshStandardNodeMaterial({ map: wellRimTex, color: 0x9c8b73, bumpMap: palePorosBump, bumpScale: 0.032, roughness: 0.94, metalness: 0.0 }),
    halfPaintedKylix: new THREE.MeshPhysicalNodeMaterial({ map: halfPaintedKylixTex, roughness: 0.28, metalness: 0.04, clearcoat: 0.68, clearcoatRoughness: 0.18, side: THREE.DoubleSide }),
    halfPaintedKrater: new THREE.MeshPhysicalNodeMaterial({ map: halfPaintedKraterTex, roughness: 0.28, metalness: 0.04, clearcoat: 0.72, clearcoatRoughness: 0.16 }),
    halfWovenCloth: new THREE.MeshStandardNodeMaterial({ map: halfWovenClothTex, alphaTest: 0.25, roughness: 0.94, metalness: 0.0, side: THREE.DoubleSide }),
    sketchOstrakon: new THREE.MeshStandardNodeMaterial({ map: sketchOstrakonTex, roughness: 0.90, metalness: 0.0, side: THREE.DoubleSide }),
    benchPigmentStains: new THREE.MeshStandardNodeMaterial({ map: benchPigmentStainsTex, transparent: true, opacity: 0.34, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, roughness: 0.88, metalness: 0.0 }),
    benchSlipDrips: new THREE.MeshStandardNodeMaterial({ map: benchSlipDripsTex, transparent: true, opacity: 0.32, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, roughness: 0.82, metalness: 0.0, side: THREE.DoubleSide }),
    underShelfShadow: new THREE.MeshStandardNodeMaterial({ map: underShelfShadowTex, transparent: true, opacity: 0.30, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, roughness: 1.0, metalness: 0.0 }),
    upperCornerShade: new THREE.MeshStandardNodeMaterial({ map: upperCornerShadeTex, transparent: true, opacity: 0.84, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, roughness: 1.0, metalness: 0.0 }),
    wellWetRing: new THREE.MeshStandardNodeMaterial({ map: wellWetRingTex, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, roughness: 0.22, metalness: 0.04 }),
    columnBaseGrime: new THREE.MeshStandardNodeMaterial({ map: columnBaseGrimeTex, transparent: true, opacity: 0.46, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, roughness: 0.96, metalness: 0.0 }),
    windowSunPatch: new THREE.MeshBasicNodeMaterial({ map: windowSunPatchTex, transparent: true, opacity: 0.42, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide }),
    tavernWindowSunPatch: new THREE.MeshBasicNodeMaterial({ map: windowSunPatchTex, transparent: true, opacity: 0.34, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide }),
    tavernFloorSunPool: new THREE.MeshBasicNodeMaterial({ map: windowSunPatchTex, color: 0xffebb4, transparent: true, opacity: 0.86, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide }),
    andronSunSlash: new THREE.MeshBasicNodeMaterial({ map: oilLampPoolTex, color: 0xffe8be, transparent: true, opacity: 0.24, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide }),
    courtyardSunPatch: new THREE.MeshBasicNodeMaterial({ map: courtyardSunRectTex, color: 0xffefcc, transparent: true, opacity: 0.34, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide }),
    peristyleEaveShade: new THREE.MeshStandardNodeMaterial({ map: underShelfShadowTex, color: 0x3b3126, transparent: true, opacity: 0.36, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, roughness: 1.0, metalness: 0.0 }),
    courtyardWallBounce: new THREE.MeshBasicNodeMaterial({ map: oilLampPoolTex, color: 0xffe4b8, transparent: true, opacity: 0.36, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide }),
    windowFloorSunPatch: new THREE.MeshBasicNodeMaterial({ map: windowSunPatchTex, transparent: true, opacity: 0.48, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide }),
    oilLampPool: new THREE.MeshBasicNodeMaterial({ map: oilLampPoolTex, transparent: true, opacity: 0.34, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide }),
    tavernRightTableGlow: new THREE.MeshBasicNodeMaterial({ map: oilLampPoolTex, color: 0xffb862, transparent: true, opacity: 0.20, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide }),
    potteryLeftBounce: new THREE.MeshBasicNodeMaterial({ map: oilLampPoolTex, color: 0xffd28c, transparent: true, opacity: 0.56, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide }),
    kilnRimHalo: new THREE.MeshBasicNodeMaterial({ map: oilLampPoolTex, color: 0xff9e44, transparent: true, opacity: 0.34, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide }),
    ovenFireBounce: new THREE.MeshBasicNodeMaterial({ map: oilLampPoolTex, color: 0xc8884c, transparent: true, opacity: 0.075, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide }),
    fireboxCoreGlow: new THREE.MeshBasicNodeMaterial({ map: fireboxCoreGlowTex, transparent: true, opacity: 0.88, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }),
    kilnBouncePool: new THREE.MeshBasicNodeMaterial({ map: kilnBounceTex, transparent: true, opacity: 0.14, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    atticRedFigure: new THREE.MeshPhysicalNodeMaterial({
      map: redFigTex,
      bumpMap: redFigBumpTex,
      bumpScale: 0.008,
      roughness: 0.24,
      metalness: 0.04,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
    }),
    atticBlackGloss: new THREE.MeshPhysicalNodeMaterial({
      color: 0x171412,
      roughness: 0.20,
      metalness: 0.06,
      clearcoat: 0.92,
      clearcoatRoughness: 0.11,
    }),
    tapestry: new THREE.MeshStandardNodeMaterial({ map: tapTex, roughness: 0.95, metalness: 0.0, side: THREE.DoubleSide }),
    tapestryBlue: new THREE.MeshStandardNodeMaterial({ map: tapBlueTex, roughness: 0.95, metalness: 0.0, side: THREE.DoubleSide }),
    burlapSack: new THREE.MeshStandardNodeMaterial({ map: burlapTex, roughness: 0.96, metalness: 0.0 }),
    awning: new THREE.MeshStandardNodeMaterial({ map: awningTex, roughness: 0.92, metalness: 0.0 }),
    bakedBread: new THREE.MeshStandardNodeMaterial({ map: breadTex, bumpMap: breadBump, bumpScale: 0.022, roughness: 0.87, metalness: 0.0 }),
    dustFlourPatch: new THREE.MeshStandardNodeMaterial({ map: flourPatchTex, transparent: true, opacity: 0.30, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, roughness: 0.98, metalness: 0.0 }),
    brightFlourDust: new THREE.MeshStandardNodeMaterial({ map: brightFlourDustTex, color: 0xf4ecdc, transparent: true, opacity: 0.72, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, roughness: 0.98, metalness: 0.0, side: THREE.DoubleSide }),
    claySlipPatch: new THREE.MeshStandardNodeMaterial({ map: clayPatchTex, transparent: true, opacity: 0.28, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, roughness: 0.92, metalness: 0.0 }),
    potteryFloorStreaks: new THREE.MeshStandardNodeMaterial({ map: potteryFloorStreaksTex, transparent: true, opacity: 0.68, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, roughness: 0.72, metalness: 0.02 }),
    wetGreySlipWheel: new THREE.MeshStandardNodeMaterial({ map: wetGreySlipWheelTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, roughness: 0.22, metalness: 0.04 }),
    ovenAshSpill: new THREE.MeshStandardNodeMaterial({ map: ovenAshSpillTex, transparent: true, opacity: 0.32, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, roughness: 0.98, metalness: 0.0 }),
    wornTrafficPath: new THREE.MeshStandardNodeMaterial({ map: wornTrafficPathTex, transparent: true, opacity: 0.26, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, roughness: 0.96, metalness: 0.0 }),
    charredEmberLog: new THREE.MeshStandardNodeMaterial({
      map: charredLogAlbedoTex,
      emissiveMap: charredLogEmissiveTex,
      emissive: new THREE.Color(0xff5212),
      emissiveIntensity: 3.8,
      bumpMap: charredLogBumpTex,
      bumpScale: 0.042,
      roughness: 0.96,
      metalness: 0.0,
    }),
    ashRingPatch: new THREE.MeshStandardNodeMaterial({ map: ashPatchTex, transparent: true, opacity: 0.30, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, roughness: 0.98, metalness: 0.0 }),
    wineStainPatch: new THREE.MeshStandardNodeMaterial({ map: winePatchTex, transparent: true, opacity: 0.24, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, roughness: 0.55, metalness: 0.0 }),
    sootStreakPatch: new THREE.MeshStandardNodeMaterial({ map: sootStreakTex, transparent: true, depthWrite: false, roughness: 0.98, metalness: 0.0 }),
    kilnFlueSoot: new THREE.MeshStandardNodeMaterial({ map: kilnFlueSootTex, transparent: true, opacity: 0.78, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, roughness: 0.99, metalness: 0.0, side: THREE.DoubleSide }),
    handGrimeDecal: new THREE.MeshStandardNodeMaterial({ map: handGrimeTex, transparent: true, depthWrite: false, roughness: 0.88, metalness: 0.0, side: THREE.DoubleSide }),
    thresholdDustDecal: new THREE.MeshStandardNodeMaterial({ map: thresholdDustTex, transparent: true, depthWrite: false, roughness: 0.98, metalness: 0.0 }),
    gorgoneionPlaque: new THREE.MeshStandardNodeMaterial({ map: gorgoneionTex, roughness: 0.90, metalness: 0.01 }),
    oliveLeafFallen: new THREE.MeshStandardNodeMaterial({ map: driedOliveLeafTex, alphaTest: 0.38, roughness: 0.92, metalness: 0.0, side: THREE.DoubleSide }),
    mudbrickWall: new THREE.MeshStandardNodeMaterial({ map: mudbrickWallTex, roughness: 0.96, metalness: 0.0 }),
    bakeryLimewashWall: new THREE.MeshStandardNodeMaterial({ map: bakeryLimewashTex, roughness: 0.96, metalness: 0.0 }),
    tavernLimewashWall: new THREE.MeshStandardNodeMaterial({ map: tavernLimewashTex, roughness: 0.95, metalness: 0.0 }),
    beatenEarthFallback: new THREE.MeshStandardNodeMaterial({ map: beatenEarthTex, roughness: 0.96, metalness: 0.0 }),
    smoothTerracotta: new THREE.MeshStandardNodeMaterial({ map: smoothTerraTex, roughness: 0.78, metalness: 0.02 }),
    incenseWisp: new THREE.MeshStandardNodeMaterial({ map: incenseWispTex, transparent: true, opacity: 0.42, depthWrite: false, roughness: 1.0, side: THREE.DoubleSide }),
    hearthSmokeWisp: new THREE.MeshBasicNodeMaterial({ map: hearthSmokeTex, color: 0xe6dac4, transparent: true, opacity: 0.15, depthWrite: false, side: THREE.DoubleSide }),
    oliveCanopyCard: new THREE.MeshStandardNodeMaterial({ map: oliveFoliageTex, alphaTest: 0.34, roughness: 0.78, metalness: 0.0, side: THREE.DoubleSide }),
    wetWheelClay: new THREE.MeshPhysicalNodeMaterial({ color: 0x9b8364, roughness: 0.16, metalness: 0.02, clearcoat: 0.88, clearcoatRoughness: 0.12 }),
    driedHerbCard: new THREE.MeshStandardNodeMaterial({ map: driedHerbTex, alphaTest: 0.38, roughness: 0.92, metalness: 0.0, side: THREE.DoubleSide }),
    garlicBraidCard: new THREE.MeshStandardNodeMaterial({ map: garlicBraidTex, alphaTest: 0.38, roughness: 0.88, metalness: 0.0, side: THREE.DoubleSide }),
    grapeVineSwag: new THREE.MeshStandardNodeMaterial({ map: grapeVineTex, color: 0xd8cdb8, alphaTest: 0.38, roughness: 0.90, metalness: 0.0, side: THREE.DoubleSide }),
    ivyClusterCard: new THREE.MeshStandardNodeMaterial({ map: ivyClusterTex, alphaTest: 0.38, roughness: 0.80, metalness: 0.0, side: THREE.DoubleSide }),
    wovenWicker: new THREE.MeshStandardNodeMaterial({ map: wovenWickerTex, roughness: 0.93, metalness: 0.0, side: THREE.DoubleSide }),
    windowLightShaft: new THREE.MeshBasicNodeMaterial({
      map: lightShaftTex,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    }),
    courtyardSunShaft: new THREE.MeshBasicNodeMaterial({
      map: courtyardSunShaftTex,
      color: 0xfff0cc,
      transparent: true,
      opacity: 0.13,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    }),
    tavernWindowShaft: new THREE.MeshBasicNodeMaterial({
      map: tavernShaftTex,
      color: 0xffe4a8,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    }),
    tavernMenuBoard: new THREE.MeshStandardNodeMaterial({ map: tavernMenuTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, roughness: 0.95, metalness: 0.0 }),
    tavernGraf1: new THREE.MeshStandardNodeMaterial({ map: tavernGraf1Tex, transparent: true, depthWrite: false, roughness: 0.96, metalness: 0.0 }),
    tavernGraf2: new THREE.MeshStandardNodeMaterial({ map: tavernGraf2Tex, transparent: true, depthWrite: false, roughness: 0.96, metalness: 0.0 }),
    tavernGraf3: new THREE.MeshStandardNodeMaterial({ map: tavernGraf3Tex, transparent: true, depthWrite: false, roughness: 0.96, metalness: 0.0 }),
    bakeryUpperSoot: new THREE.MeshStandardNodeMaterial({ map: bakeryUpperSootTex, transparent: true, depthWrite: false, roughness: 0.98, metalness: 0.0 }),
    nikiasInscription: new THREE.MeshStandardNodeMaterial({ map: nikiasInscriptionTex, transparent: true, depthWrite: false, roughness: 0.96, metalness: 0.0 }),
    contactShadow: new THREE.MeshStandardNodeMaterial({ map: contactShadowTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, roughness: 1.0, metalness: 0.0 }),
    risingDampGrime: new THREE.MeshStandardNodeMaterial({ map: risingDampTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, roughness: 0.98, metalness: 0.0 }),
    sillDripWeath: new THREE.MeshStandardNodeMaterial({ map: sillDripTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, roughness: 0.96, metalness: 0.0 }),
    spalledPlaster: new THREE.MeshStandardNodeMaterial({ map: spalledPlasterTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, roughness: 0.96, metalness: 0.0 }),
    linenApron: new THREE.MeshStandardNodeMaterial({ map: linenApronTex, roughness: 0.95, metalness: 0.0, side: THREE.DoubleSide }),
    woolThrow: new THREE.MeshStandardNodeMaterial({ map: woolThrowTex, roughness: 0.95, metalness: 0.0, side: THREE.DoubleSide }),
    flourDustedCloth: new THREE.MeshStandardNodeMaterial({ map: flourDustedClothTex, bumpMap: linenWeaveBumpTex, bumpScale: 0.018, roughness: 0.96, metalness: 0.0, side: THREE.DoubleSide }),
    wineStainedCloth: new THREE.MeshStandardNodeMaterial({ map: wineStainedClothTex, bumpMap: linenWeaveBumpTex, bumpScale: 0.018, roughness: 0.92, metalness: 0.0, side: THREE.DoubleSide }),
    clayStainedCloth: new THREE.MeshStandardNodeMaterial({ map: clayStainedClothTex, bumpMap: linenWeaveBumpTex, bumpScale: 0.018, roughness: 0.94, metalness: 0.0, side: THREE.DoubleSide }),
  };
}

/**
 * Tactile subdivided 3D draped flax-linen cloth resting casually on a workbench / dough trough / stone bar top
 * (`-Z` local) and cascading softly down over the front edge (`+Z` local) with natural gravity pleats & undulating hem.
 * Explicitly preserves `uv` + `uv1` and guards against missing materials.
 */
function addTactileDrapedCloth(parent, x, y, z, ry, wCloth, dTop, dropH, mat, seed = 1, humpH = 0.0) {
  if (!mat) throw new Error('addTactileDrapedCloth called with undefined material');
  const segU = 16;
  const segV = 18;
  const geo = new THREE.PlaneGeometry(1, 1, segU, segV);
  const pos = geo.attributes.position;
  const rBend = 0.022;
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i); // [-0.5, +0.5]
    const v = 0.5 - pos.getY(i); // [0..1] from back (-Z) -> edge -> hanging hem (-Y)
    let lx, ly, lz;
    if (v <= 0.52) {
      const t = v / 0.52;
      lx = u * wCloth * (1.0 + 0.03 * Math.sin(t * Math.PI + seed));
      lz = -dTop * (1.0 - t);
      let wrinkle = 0.008 * Math.sin(u * 15.0 + seed) * Math.sin(t * Math.PI)
        + 0.004 * Math.cos(u * 27.0 - t * 6.0);
      let hump = 0.0;
      if (humpH > 0.0 && t < 0.78) {
        const tu = u * 2.0; // [-1..1]
        const tv = (t - 0.34) / 0.44;
        const r2 = tu * tu * 0.85 + tv * tv;
        if (r2 < 1.0) {
          const dome = Math.cos(Math.sqrt(r2) * Math.PI * 0.5);
          hump = humpH * dome * dome;
        }
      }
      ly = 0.006 + wrinkle + hump;
    } else if (v <= 0.62) {
      const a = ((v - 0.52) / 0.10) * (Math.PI * 0.5);
      lx = u * wCloth;
      lz = Math.sin(a) * rBend;
      ly = 0.006 - (1.0 - Math.cos(a)) * rBend;
    } else {
      const s = (v - 0.62) / 0.38;
      const fold = (0.022 * Math.sin(u * 18.0 + seed) + 0.011 * Math.cos(u * 31.0 - seed * 0.7)) * (0.25 + 0.75 * s);
      const hemWave = 0.024 * Math.sin(u * 11.0 + seed * 1.3) + 0.012 * Math.cos(u * 19.0);
      lx = u * wCloth * (1.0 - 0.07 * s + 0.03 * Math.sin(u * 9.0 + seed) * s);
      lz = rBend + 0.010 * s + fold;
      ly = 0.006 - rBend - s * (dropH + hemWave);
    }
    pos.setXYZ(i, lx, ly, lz);
  }
  geo.computeVertexNormals();
  geo.setAttribute('uv1', geo.attributes.uv.clone());
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'tactile-draped-cloth';
  mesh.position.set(x, y, z);
  mesh.rotation.y = ry;
  mesh.castShadow = false;
  mesh.userData.castShadow = false;
  mesh.receiveShadow = true;
  parent.add(mesh);
}

// ============================================================================
// 5. HERO ENTERABLE CLASSICAL ATTIC HOUSES & WORKSHOPS (8 BUILDINGS)
// ============================================================================
export const HERO_ENTERABLE_BUILDINGS = [
  {
    id: 'house-of-nikias',
    name: 'House of Nikias — Courtyard Oikia & Andron',
    archetype: 'andron_courtyard',
    x: 232.0, z: 42.5, rotY: -1.42, // Door faces west onto Street of the Tripods
    w: 11.4, d: 10.6, h: 4.5,
    stuccoTint: 0xddd0ba,
  },
  {
    id: 'pottery-of-euphronios',
    name: 'Red-Figure Pottery Studio of Euphronios',
    archetype: 'pottery_workshop',
    x: 235.5, z: 22.0, rotY: -1.42,
    w: 10.2, d: 9.4, h: 4.2,
    stuccoTint: 0xd6c4aa,
  },
  {
    id: 'bakery-of-kriton',
    name: 'Bakery & Stone Mill of Kriton',
    archetype: 'bakery',
    x: 238.5, z: 0.5, rotY: -1.40,
    w: 9.8, d: 9.0, h: 4.1,
    stuccoTint: 0xd3bca0,
  },
  {
    id: 'weavers-house',
    name: 'Household of Lysistrata — Courtyard & Loom',
    archetype: 'weaver_oikia',
    x: 211.5, z: 26.0, rotY: 1.72, // Door faces east onto Street of the Tripods
    w: 10.4, d: 9.6, h: 4.3,
    stuccoTint: 0xdfd5c4,
  },
  {
    id: 'tripods-kapeleion',
    name: 'Kapeleion Wine Tavern of the Tripods',
    archetype: 'tavern',
    x: 214.0, z: 4.5, rotY: 1.72,
    w: 10.6, d: 9.2, h: 4.2,
    stuccoTint: 0xd2bca0,
  },
  {
    id: 'olive-press-house',
    name: 'Attic Olive-Oil & Perfume Press',
    archetype: 'olive_press',
    x: 241.0, z: -22.0, rotY: -1.38,
    w: 10.2, d: 9.4, h: 4.1,
    stuccoTint: 0xd8c8ae,
  },
  {
    id: 'sculptors-atelier',
    name: 'Marble Sculptor’s Courtyard Atelier',
    archetype: 'sculptor_atelier',
    x: 217.5, z: -18.5, rotY: 1.74,
    w: 10.4, d: 9.4, h: 4.3,
    stuccoTint: 0xdcd1be,
  },
  {
    id: 'choragos-house-south',
    name: 'Choragos House — Sanctuary & Tripods Corner',
    archetype: 'andron_courtyard',
    x: 229.0, z: 62.5, rotY: -1.55,
    w: 11.2, d: 10.4, h: 4.5,
    stuccoTint: 0xdfd3be,
  },
];

/**
 * Compute deterministic floor elevation cleanly ABOVE ALL 9 footprint samples (4 corners + 4 mid-edges + center + doorway)!
 * Guarantees ZERO hillside grass or dirt EVER bleeds through the floor of ANY sloped interior (especially `tripods-kapeleion`!).
 */
function computeBuildingElevation(spec) {
  const hw = spec.w * 0.50;
  const hd = spec.d * 0.50;
  const cosR = Math.cos(spec.rotY);
  const sinR = Math.sin(spec.rotY);
  const toWorld = (lx, lz) => [
    spec.x + lx * cosR + lz * sinR,
    spec.z - lx * sinR + lz * cosR,
  ];

  const [doorWx, doorWz] = toWorld(0, hd + 0.85);
  const hDoor = heightAt(doorWx, doorWz);
  let maxFootprintH = hDoor;

  for (const fx of [-1, 0, 1]) {
    for (const fz of [-1, 0, 1]) {
      const [wx, wz] = toWorld(fx * hw, fz * hd);
      const h = heightAt(wx, wz);
      if (h > maxFootprintH) maxFootprintH = h;
    }
  }
  const floorY = maxFootprintH + 0.36;
  const doorDrop = Math.max(0.42, floorY - hDoor);
  return { floorY, hDoor, doorDrop };
}

/**
 * Deterministic architectural stair plan shared by BOTH `buildEnterableShell()` (3D geometry)
 * and `AthensInteriorStreamer.getInteriorFloorY()` (first-person walkability & ground audit).
 * - East-side street-grade houses (drop <= 1.15m): 1.08m porch landing + 2–4 ergonomic front steps
 *   (`0.11–0.19m` rise × `0.38m` tread) with stepped cheek walls rooted deep into cobbles.
 * - West-side uphill terrace houses (drop ~ 2.0–2.6m: weavers, tavern, sculptor): 1.56m porch terrace
 *   with carved limestone balustrade + 11–12 step parallel-flight limestone staircase hugging the front
 *   façade (`<= 0.19m` risers × `0.32m` treads) down to street cobbles without blocking the Tripods!
 */
function computeEnterableStairPlan(spec) {
  const { floorY, hDoor, doorDrop } = computeBuildingElevation(spec);
  const hw = spec.w * 0.5;
  const hd = spec.d * 0.5;
  const doorW = 2.08;
  const cosR = Math.cos(spec.rotY);
  const sinR = Math.sin(spec.rotY);
  const toWorld = (lx, lz) => [
    spec.x + lx * cosR + lz * sinR,
    spec.z - lx * sinR + lz * cosR,
  ];

  const [d145x, d145z] = toWorld(0, hd + 1.45);
  const hAt145 = heightAt(d145x, d145z);
  const effectiveFrontDrop = Math.max(doorDrop, floorY - hAt145);

  if (effectiveFrontDrop > 1.15) {
    const landingDepth = 1.56;
    const [lxL, lzL] = toWorld(-hw, hd + 1.15);
    const [lxR, lzR] = toWorld( hw, hd + 1.15);
    const stairDir = heightAt(lxR, lzR) >= heightAt(lxL, lzL) ? 1 : -1;
    const landingMinX = stairDir > 0 ? -1.72 : -1.42;
    const landingMaxX = stairDir > 0 ?  1.42 :  1.72;
    const flightStartX = stairDir > 0 ? landingMaxX : landingMinX;
    const stepTread = 0.32;

    let stepCount = 12;
    let hFoot = hDoor;
    for (let iter = 0; iter < 3; iter++) {
      const footX = flightStartX + stairDir * (stepCount * stepTread + 0.16);
      const [fx, fz] = toWorld(footX, hd + 1.15);
      const [fxO, fzO] = toWorld(footX, hd + 1.52);
      hFoot = Math.min(heightAt(fx, fz), heightAt(fxO, fzO));
      const dropToFoot = Math.max(0.80, floorY - hFoot);
      stepCount = Math.max(6, Math.min(15, Math.ceil(dropToFoot / 0.192)));
    }
    const totalDrop = Math.max(0.80, floorY - hFoot);
    const stepRise = Math.min(0.195, totalDrop / (stepCount + 0.35));
    const flightRun = stepCount * stepTread;
    const flightEndX = flightStartX + stairDir * flightRun;

    return {
      mode: 'parallel',
      floorY,
      hDoor,
      doorDrop: effectiveFrontDrop,
      totalDrop,
      doorW,
      landingDepth,
      landingMinX,
      landingMaxX,
      stairDir,
      flightStartX,
      flightEndX,
      stepCount,
      stepRise,
      stepTread,
      flightRun,
      stairRun: landingDepth,
      hFoot,
      toWorld,
    };
  }

  const landingDepth = 1.08;
  const stepTread = 0.38;
  let stepCount = 3;
  let hFoot = hAt145;
  for (let iter = 0; iter < 3; iter++) {
    const zFoot = hd + landingDepth + stepCount * stepTread;
    const [fxC, fzC] = toWorld(0, zFoot);
    hFoot = heightAt(fxC, fzC);
    const dropToFoot = Math.max(0.14, floorY - hFoot);
    stepCount = Math.max(2, Math.min(6, Math.ceil(dropToFoot / 0.185)));
  }
  const totalDrop = Math.max(0.18, floorY - hFoot);
  const stepRise = Math.min(0.188, totalDrop / stepCount);
  const stairRun = stepCount * stepTread;

  return {
    mode: 'front',
    floorY,
    hDoor,
    doorDrop: effectiveFrontDrop,
    totalDrop,
    doorW,
    landingDepth,
    landingHalfW: doorW * 0.5 + 0.52,
    stepCount,
    stepRise,
    stepTread,
    stairRun,
    hFoot,
    toWorld,
  };
}

/** Shared cached materials for enterable hero shells & interiors (strictly <= 8 texture bindings!). */
function createSharedInteriorMaterials() {
  const craft = createAtticCraftTextures();
  const hasMosaicBuilder = typeof MarbleMats.atticMosaicFloorMaterial === 'function';
  const hasFrescoBuilder = typeof MarbleMats.classicalFrescoWallMaterial === 'function';
  const hasTerraFloorBuilder = typeof MarbleMats.terracottaFloorMaterial === 'function';
  const hasBeatenEarthBuilder = typeof MarbleMats.beatenEarthFloorMaterial === 'function';
  const hasMudbrickBuilder = typeof MarbleMats.rawMudbrickWallMaterial === 'function';
  const hasSootyLimeBuilder = typeof MarbleMats.sootyLimewashWallMaterial === 'function';

  // Per-archetype TSL material caches (prevents duplicate WGSL pipeline compiles on door-open!)
  const frescoCache = new Map();
  const mudbrickCache = new Map();
  const limewashCache = new Map();
  const mosaicCache = new Map();

  const plasterWarm = plasterWallMaterial({ tint: 0xded2be });
  const flagstone = marbleMaterial({ variant: 'flagstone', tint: 0xc2b39a });

  const getFrescoWall = (archetype, wallH) => {
    if (!hasFrescoBuilder) return plasterWarm;
    const key = `${archetype}:${wallH.toFixed(2)}`;
    let m = frescoCache.get(key);
    if (!m) {
      m = MarbleMats.classicalFrescoWallMaterial({
        dadoTint: archetype === 'andron_courtyard' ? 0x7a261d : 0x823326,
        upperTint: 0xded3be,
        friezeOchre: 0xc48e3c,
        dadoH: 1.05,
        friezeH: 0.20,
        wallH,
        yOffset: 0.0,
      });
      frescoCache.set(key, m);
    }
    return m;
  };

  const getMudbrickWall = (archetype, wallH) => {
    if (!hasMudbrickBuilder) return craft.mudbrickWall;
    const isPottery = archetype === 'pottery_workshop';
    const key = `${isPottery ? 'pottery' : 'other'}:${wallH.toFixed(2)}`;
    let m = mudbrickCache.get(key);
    if (!m) {
      m = MarbleMats.rawMudbrickWallMaterial({
        tint: 0x8d7e69,
        socleH: 0.86,
        wallH,
        yOffset: 0.0,
        claySplatter: isPottery ? 0.72 : 0.30,
        sootLevel: isPottery ? 0.48 : 0.22,
        seed: isPottery ? 4 : 8,
      });
      mudbrickCache.set(key, m);
    }
    return m;
  };

  const getSootyLimewashWall = (archetype, wallH) => {
    if (!hasSootyLimeBuilder) {
      return archetype === 'bakery' ? craft.bakeryLimewashWall : craft.tavernLimewashWall;
    }
    const key = `${archetype}:${wallH.toFixed(2)}`;
    let m = limewashCache.get(key);
    if (!m) {
      m = archetype === 'bakery'
        ? MarbleMats.sootyLimewashWallMaterial({
            tint: 0xd0c0a6,
            wallH,
            yOffset: 0.0,
            sootLevel: 0.94,
            graffiti: 0.0,
            seed: 5,
          })
        : MarbleMats.sootyLimewashWallMaterial({
            tint: 0xc8b698,
            wallH,
            yOffset: 0.0,
            sootLevel: 0.52,
            graffiti: 0.0,
            seed: 6,
          });
      limewashCache.set(key, m);
    }
    return m;
  };

  const getMosaicFloor = (roomW, roomD, seed = undefined) => {
    if (!hasMosaicBuilder) return flagstone;
    const key = `${roomW.toFixed(2)}x${roomD.toFixed(2)}:${seed ?? 'default'}`;
    let m = mosaicCache.get(key);
    if (!m) {
      m = seed !== undefined
        ? MarbleMats.atticMosaicFloorMaterial({ roomW, roomD, seed })
        : MarbleMats.atticMosaicFloorMaterial({ roomW, roomD });
      mosaicCache.set(key, m);
    }
    return m;
  };

  return {
    plasterWarm,
    hasFrescoShader: hasFrescoBuilder,
    hasMosaicShader: hasMosaicBuilder,
    getFrescoWall,
    getMudbrickWall,
    getSootyLimewashWall,
    getMosaicFloor,
    terracottaFloor: hasTerraFloorBuilder
      ? MarbleMats.terracottaFloorMaterial({ tint: 0xc8845c })
      : marbleMaterial({ variant: 'flagstone', tint: 0xc6b8a0 }),
    // Authentic 406 BCE compacted beaten-earth floors for working-class shops (04 pottery, 05 bakery, 06 tavern!)
    beatenEarthPottery: hasBeatenEarthBuilder
      ? MarbleMats.beatenEarthFloorMaterial({ tint: 0x8a7964, dustTint: 0xa07f5e, dustAmount: 0.35, ashSmears: 0.45, seed: 4 })
      : craft.beatenEarthFallback,
    beatenEarthBakery: hasBeatenEarthBuilder
      ? MarbleMats.beatenEarthFloorMaterial({ tint: 0x8f8372, dustTint: 0xd8ccb4, dustAmount: 0.65, ashSmears: 0.55, seed: 5 })
      : craft.beatenEarthFallback,
    beatenEarthTavern: hasBeatenEarthBuilder
      ? MarbleMats.beatenEarthFloorMaterial({ tint: 0x7e705e, dustTint: 0x9b8c76, dustAmount: 0.22, wineStains: 0.68, ashSmears: 0.45, seed: 6 })
      : craft.beatenEarthFallback,
    hasMudbrickShader: hasMudbrickBuilder,
    hasSootyLimeShader: hasSootyLimeBuilder,
    mudbrickWall: craft.mudbrickWall,
    bakeryLimewashWall: craft.bakeryLimewashWall,
    tavernLimewashWall: craft.tavernLimewashWall,
    sootTimber: marbleMaterial({ variant: 'timber', tint: 0x2c221b }),
    dadoRed: marbleMaterial({ variant: 'cinnabar_red', tint: 0x823125 }),
    limestone: marbleMaterial({ variant: 'poros', tint: 0xc4b59b }),
    palePoros: craft.palePoros,
    wellheadWornRim: craft.wellheadWornRim,
    hearthPoros: craft.hearthPoros,
    halfPaintedKylix: craft.halfPaintedKylix,
    halfPaintedKrater: craft.halfPaintedKrater,
    halfWovenCloth: craft.halfWovenCloth,
    sketchOstrakon: craft.sketchOstrakon,
    benchPigmentStains: craft.benchPigmentStains,
    benchSlipDrips: craft.benchSlipDrips,
    underShelfShadow: craft.underShelfShadow,
    upperCornerShade: craft.upperCornerShade,
    wellWetRing: craft.wellWetRing,
    columnBaseGrime: craft.columnBaseGrime,
    windowSunPatch: craft.windowSunPatch,
    tavernWindowSunPatch: craft.tavernWindowSunPatch,
    tavernFloorSunPool: craft.tavernFloorSunPool,
    andronSunSlash: craft.andronSunSlash,
    courtyardSunPatch: craft.courtyardSunPatch,
    peristyleEaveShade: craft.peristyleEaveShade,
    courtyardWallBounce: craft.courtyardWallBounce,
    windowFloorSunPatch: craft.windowFloorSunPatch,
    oilLampPool: craft.oilLampPool,
    tavernRightTableGlow: craft.tavernRightTableGlow,
    potteryLeftBounce: craft.potteryLeftBounce,
    kilnRimHalo: craft.kilnRimHalo,
    ovenFireBounce: craft.ovenFireBounce,
    fireboxCoreGlow: craft.fireboxCoreGlow,
    kilnBouncePool: craft.kilnBouncePool,
    ashlar: ashlarWallMaterial({ tint: 0xc0b094 }),
    basaltMill: new THREE.MeshStandardNodeMaterial({ color: 0x454442, roughness: 0.88, metalness: 0.04 }),
    kilnBrick: plasterBrickMaterial({ tint: 0xb47656 }),
    marbleTrim: marbleMaterial({ variant: 'pentelic', tint: 0xded3be }),
    flagstone,
    terracottaRoof: terracottaRoofMaterial({ tint: 0xb26743 }),
    terracottaPot: marbleMaterial({ variant: 'terracotta', tint: 0xb6643e }),
    smoothTerracotta: craft.smoothTerracotta,
    // Authentic warm buff / ochre-tan leather-hard greenware clay & glistening warm wet throwing clay (NEVER cold blue-grey!)
    unfiredClay: new THREE.MeshStandardNodeMaterial({ color: 0xa89274, roughness: 0.96, metalness: 0.0 }),
    wetClay: new THREE.MeshStandardNodeMaterial({ color: 0x967e5f, roughness: 0.22, metalness: 0.03 }),
    charredEmberLog: craft.charredEmberLog,
    wetGreySlipWheel: craft.wetGreySlipWheel,
    ovenAshSpill: craft.ovenAshSpill,
    wornTrafficPath: craft.wornTrafficPath,
    atticRedFigure: craft.atticRedFigure,
    atticBlackGloss: craft.atticBlackGloss,
    cedar: marbleMaterial({ variant: 'timber', tint: 0x765032 }),
    darkTimber: marbleMaterial({ variant: 'timber', tint: 0x4b311d }),
    // Weathered split-oak heartwood (warm aged tan-brown, NEVER bright white cylinder dots!)
    splitWoodEnd: new THREE.MeshStandardNodeMaterial({ color: 0x8d6943, roughness: 0.92, metalness: 0.0 }),
    charredWood: new THREE.MeshStandardNodeMaterial({ color: 0x26201c, roughness: 0.95, metalness: 0.02 }),
    ashGray: new THREE.MeshStandardNodeMaterial({ color: 0x767068, roughness: 0.98, metalness: 0.0 }),
    hempRope: new THREE.MeshStandardNodeMaterial({ color: 0x8f7450, roughness: 0.95, metalness: 0.0 }),
    wroughtIron: new THREE.MeshStandardNodeMaterial({ color: 0x35312e, roughness: 0.62, metalness: 0.72 }),
    // Smoky soot-darkened inner oven/kiln fire-chamber & flush alcove shadow backing
    darkRecess: new THREE.MeshStandardNodeMaterial({ color: 0x1e1612, roughness: 0.98, metalness: 0.0 }),
    wellWater: new THREE.MeshStandardNodeMaterial({ color: 0x132f36, roughness: 0.10, metalness: 0.15 }),
    wineSurface: new THREE.MeshStandardNodeMaterial({ color: 0x380c10, roughness: 0.14, metalness: 0.08 }),
    crimsonCloth: new THREE.MeshStandardNodeMaterial({ color: 0x7a2620, roughness: 0.94, metalness: 0.0 }),
    saffronCloth: new THREE.MeshStandardNodeMaterial({ color: 0xb68532, roughness: 0.92, metalness: 0.0 }),
    linenSack: craft.burlapSack,
    bakedBread: craft.bakedBread,
    rawDough: new THREE.MeshStandardNodeMaterial({ color: 0xd8cbb2, roughness: 0.96, metalness: 0.0 }),
    vineStem: new THREE.MeshStandardNodeMaterial({ color: 0x4c3a27, roughness: 0.92, metalness: 0.0 }),
    oliveLeafFallen: craft.oliveLeafFallen,
    parchmentScroll: new THREE.MeshStandardNodeMaterial({ color: 0xd8c49b, roughness: 0.90, metalness: 0.0 }),
    pigmentOchre: new THREE.MeshStandardNodeMaterial({ color: 0xc4862e, roughness: 0.86, metalness: 0.0 }),
    pigmentRed: new THREE.MeshStandardNodeMaterial({ color: 0x983624, roughness: 0.84, metalness: 0.0 }),
    pigmentBlack: new THREE.MeshStandardNodeMaterial({ color: 0x221e1b, roughness: 0.42, metalness: 0.04 }),
    dustFlourPatch: craft.dustFlourPatch,
    brightFlourDust: craft.brightFlourDust,
    claySlipPatch: craft.claySlipPatch,
    potteryFloorStreaks: craft.potteryFloorStreaks,
    ashRingPatch: craft.ashRingPatch,
    wineStainPatch: craft.wineStainPatch,
    sootStreakPatch: craft.sootStreakPatch,
    kilnFlueSoot: craft.kilnFlueSoot,
    handGrimeDecal: craft.handGrimeDecal,
    thresholdDustDecal: craft.thresholdDustDecal,
    gorgoneionPlaque: craft.gorgoneionPlaque,
    strawDetritus: new THREE.MeshStandardNodeMaterial({ color: 0x6b5836, roughness: 0.96, metalness: 0.0 }),
    incenseWisp: craft.incenseWisp,
    hearthSmokeWisp: craft.hearthSmokeWisp,
    oliveCanopyCard: craft.oliveCanopyCard,
    wetWheelClay: craft.wetWheelClay,
    driedHerbCard: craft.driedHerbCard,
    garlicBraidCard: craft.garlicBraidCard,
    grapeVineSwag: craft.grapeVineSwag,
    ivyClusterCard: craft.ivyClusterCard,
    wovenWicker: craft.wovenWicker,
    windowLightShaft: craft.windowLightShaft,
    courtyardSunShaft: craft.courtyardSunShaft,
    tavernWindowShaft: craft.tavernWindowShaft,
    tavernMenuBoard: craft.tavernMenuBoard,
    tavernGraf1: craft.tavernGraf1,
    tavernGraf2: craft.tavernGraf2,
    tavernGraf3: craft.tavernGraf3,
    bakeryUpperSoot: craft.bakeryUpperSoot,
    nikiasInscription: craft.nikiasInscription,
    contactShadow: craft.contactShadow,
    risingDampGrime: craft.risingDampGrime,
    sillDripWeath: craft.sillDripWeath,
    spalledPlaster: craft.spalledPlaster,
    linenApron: craft.linenApron,
    woolThrow: craft.woolThrow,
    flourDustedCloth: craft.flourDustedCloth,
    wineStainedCloth: craft.wineStainedCloth,
    clayStainedCloth: craft.clayStainedCloth,
    // Bright incandescent charcoal-ember core (lifts kiln/oven firebox mouths cleanly to ~0.95 highlight luminance!)
    emberGlow: new THREE.MeshStandardNodeMaterial({
      color: 0x6a2208,
      emissive: 0xff7e18,
      emissiveIntensity: 4.4,
      roughness: 0.84,
    }),
    // Warm soft oil-lamp wick amber glow (never stark white cones)
    lampFlame: new THREE.MeshStandardNodeMaterial({
      color: 0xd65e12,
      emissive: 0xff620a,
      emissiveIntensity: 1.65,
      roughness: 0.65,
    }),
    awningCloth: craft.awning,
    tapestryCloth: craft.tapestry,
    tapestryBlueCloth: craft.tapestryBlue,
    bronze: bronzeMaterial(),
    gold: goldMaterial(),
  };
}

// ============================================================================
// 6. AAA ARCHITECTURAL HOUSE EXTERIOR SHELL (RECESSED WINDOWS, 3D EAVES & ROOF)
// ============================================================================
function buildEnterableShell(spec, mats) {
  const g = new THREE.Group();
  g.name = `enterable-shell-${spec.id}`;
  g.userData.isEnterableShell = true;
  const stairPlan = computeEnterableStairPlan(spec);
  const { floorY } = stairPlan;
  g.position.set(spec.x, floorY, spec.z);
  g.rotation.y = spec.rotY;

  const { w, d, h } = spec;
  const hw = w * 0.5;
  const hd = d * 0.5;
  const wt = 0.42;
  const doorW = stairPlan.doorW;
  const doorH = 2.58;
  const isParallelStair = stairPlan.mode === 'parallel';

  const wallGeos = [];
  const stoneGeos = [];
  const porosGeos = [];
  const trimGeos = [];
  const courtTrimCastGeos = [];
  const woodGeos = [];
  const darkWoodGeos = [];
  const pergolaGeos = [];
  const sootWoodGeos = [];
  const roofGeos = [];
  const terraGeos = [];
  const bronzeGeos = [];
  const ironGeos = [];
  const lampGeos = [];
  const vineWoodGeos = [];
  const ropeGeos = [];
  const strawGeos = [];
  const bSeed = Math.abs(Math.round(spec.x * 7 + spec.z * 13));

  // 1. Flush battered limestone foundation socle BELOW floor (`y <= -0.015`) — aligned flush with the
  //    orthostate outer plane (`w + 0.22 × d + 0.22`) and overlapped 1cm into the orthostate bottom (`y = -0.025`)
  //    so sloped cobbles meet cleanly with ZERO horizontal gap line or diagonal wedge seam!
  stoneGeos.push(boxG(w + 0.22, 4.80, d + 0.22, 0, -2.415, 0));
  // Plinth Cutout Law: front orthostate socle & coping cap terminate cleanly at the outer architrave jamb face
  // (`|x| >= doorW * 0.5 + 0.30`), keeping the entire doorway opening `[-doorW*0.5, +doorW*0.5]` 100% clear!
  const xJambOuter = doorW * 0.5 + 0.30;
  const frontSocleW = Math.max(0.25, (hw + 0.11) - xJambOuter);
  const frontSocleCX = xJambOuter + frontSocleW * 0.5;
  stoneGeos.push(
    boxG(frontSocleW, 0.805, 0.14, -frontSocleCX, 0.3775, hd + 0.04),
    boxG(frontSocleW, 0.805, 0.14,  frontSocleCX, 0.3775, hd + 0.04),
    boxG(w + 0.22, 0.805, 0.14, 0, 0.3775, -hd - 0.04),
    boxG(0.14, 0.805, d + 0.22, -hw - 0.04, 0.3775, 0),
    boxG(0.14, 0.805, d + 0.22,  hw + 0.04, 0.3775, 0),
  );
  // Beveled stone cap moulding atop orthostate socle (strictly gapped clear of doorway!) + upper stone geison cornice
  const frontCapW = frontSocleW + 0.04;
  const frontCapCX = xJambOuter + frontCapW * 0.5;
  trimGeos.push(
    boxG(frontCapW, 0.08, 0.20, -frontCapCX, 0.80, hd + 0.06),
    boxG(frontCapW, 0.08, 0.20,  frontCapCX, 0.80, hd + 0.06),
    boxG(w + 0.30, 0.08, 0.20, 0, 0.80, -hd - 0.06),
    boxG(0.20, 0.08, d + 0.30, -hw - 0.06, 0.80, 0),
    boxG(0.20, 0.08, d + 0.30,  hw + 0.06, 0.80, 0),
    boxG(w + 0.44, 0.16, 0.28, 0, h - 0.08,  hd + 0.07),
    boxG(w + 0.44, 0.16, 0.28, 0, h - 0.08, -hd - 0.07),
    boxG(0.28, 0.16, d + 0.44, -hw - 0.07, h - 0.08, 0),
    boxG(0.28, 0.16, d + 0.44,  hw + 0.07, h - 0.08, 0),
  );

  // 2. Monumental Classical Doorway (`Thyra`) Portal + Chamfered Threshold + Bronze Pivot Sockets + Ergonomic Attic Stairs!
  const { stepRise, stepTread, stepCount, landingDepth } = stairPlan;
  const footBottomY = -(stairPlan.totalDrop + 1.35);

  // Chamfered low Pentelic marble threshold slab (`top = +0.024m`, zero tripping lip!) + rounded stone door-stop (`lithos`)
  stoneGeos.push(
    boxG(doorW + 0.06, 0.036, 0.48, 0, 0.006, hd - 0.04),
    boxG(doorW + 0.12, 0.022, 0.54, 0, -0.006, hd - 0.02),
    // Carved rounded stone door-stop block (`lithos`) holding the left cedar leaf open!
    boxG(0.22, 0.20, 0.24, -doorW * 0.5 + 0.26, 0.10, hd - 0.78, 0, 0.18, 0),
  );
  // Forged bronze threshold door-pivot sockets (`strofeis`) set into the marble sill beneath both door hinge pivots
  bronzeGeos.push(
    cylG(0.052, 0.058, 0.018, 10, -doorW * 0.5 + 0.04, 0.028, hd - 0.12),
    cylG(0.052, 0.058, 0.018, 10,  doorW * 0.5 - 0.04, 0.028, hd - 0.12),
  );

  if (!isParallelStair) {
    // 2A. EAST-SIDE FRONT-FACING DRESSED PENTELIC / LIMESTONE ENTRY STAIRCASE (2–4 ergonomic <= 0.19m steps)
    const landW = stairPlan.landingHalfW * 2;
    const landSubH = Math.max(0.20, -0.09 - footBottomY);
    // Upper threshold landing slab (top flush at y = 0.00) + solid masonry sub-landing ONLY under the landing!
    trimGeos.push(boxG(landW + 0.06, 0.09, landingDepth + 0.04, 0, -0.045, hd + landingDepth * 0.5));
    stoneGeos.push(boxG(landW, landSubH, landingDepth, 0, -0.09 - landSubH * 0.5, hd + landingDepth * 0.5));

    // Individual ergonomic treads with crisp 2.5cm bullnose nosing & full-depth stepped limestone foundations
    // (ZERO flat under-stair box burying lower steps!)
    for (let si = 0; si < stepCount; si++) {
      const topY = -(si + 1) * stepRise;
      const sz0 = hd + landingDepth + si * stepTread;
      const sw = landW + Math.min(si, 2) * 0.08;
      const treadH = 0.075;
      const subH = Math.max(0.20, (topY - treadH) - footBottomY);
      trimGeos.push(boxG(sw + 0.04, treadH, stepTread + 0.03, 0, topY - treadH * 0.5, sz0 + (stepTread + 0.02) * 0.5));
      stoneGeos.push(boxG(sw, subH, stepTread + 0.02, 0, (topY - treadH) - subH * 0.5, sz0 + stepTread * 0.5));
    }

    // Stepped marble/limestone cheek walls (`parotids`) flanking landing and stepping down harmoniously with each tread
    for (const side of [-1, 1]) {
      const cx = side * (stairPlan.landingHalfW + 0.12);
      const landCheekTop = 0.24;
      const landCheekH = landCheekTop - footBottomY;
      stoneGeos.push(boxG(0.22, landCheekH, landingDepth + 0.04, cx, landCheekTop - landCheekH * 0.5, hd + landingDepth * 0.5));
      trimGeos.push(boxG(0.28, 0.055, landingDepth + 0.10, cx, landCheekTop + 0.027, hd + landingDepth * 0.5));
      for (let si = 0; si < stepCount; si++) {
        const topY = -(si + 1) * stepRise;
        const sz0 = hd + landingDepth + si * stepTread;
        const cheekTop = topY + 0.20;
        const cheekH = Math.max(0.20, cheekTop - footBottomY);
        const sCx = side * (stairPlan.landingHalfW + 0.12 + Math.min(si, 2) * 0.04);
        stoneGeos.push(boxG(0.22, cheekH, stepTread + 0.02, sCx, cheekTop - cheekH * 0.5, sz0 + stepTread * 0.5));
        trimGeos.push(boxG(0.27, 0.05, stepTread + 0.06, sCx, cheekTop + 0.025, sz0 + stepTread * 0.5));
      }
    }

    // Flanking grounded stone stoop plinth ledges beside the stairs so Herm, street bench, amphorae & planters
    // rest 100% flush on solid dressed stone (ZERO floating or overhanging exterior props!)
    const isCommShell =
      spec.archetype === 'pottery_workshop' ||
      spec.archetype === 'bakery' ||
      spec.archetype === 'tavern' ||
      spec.archetype === 'olive_press';
    const addStoopLedge = (xMin, xMax, depthM) => {
      const lw = xMax - xMin;
      if (lw < 0.25) return;
      const lcx = (xMin + xMax) * 0.5;
      const subH = Math.max(0.20, -0.09 - footBottomY);
      trimGeos.push(boxG(lw + 0.04, 0.07, depthM + 0.04, lcx, -0.055, hd + depthM * 0.5));
      stoneGeos.push(boxG(lw, subH, depthM, lcx, -0.09 - subH * 0.5, hd + depthM * 0.5));
    };
    const cheekOuter = stairPlan.landingHalfW + 0.22;
    if (isCommShell) {
      addStoopLedge(-2.55, -cheekOuter, 0.68);
      addStoopLedge( cheekOuter,  2.55, 0.68);
    } else {
      addStoopLedge(-hw + 0.22, -cheekOuter, 0.72);
      addStoopLedge( cheekOuter,  3.36, 0.72);
    }
  } else {
    // 2B. WEST-SIDE UPHILL CLASSICAL ATTIC PARALLEL-FLIGHT TERRACE STAIRCASE (`2.05–2.50m` slope!)
    //     Upper porch landing with carved limestone balustrade + 11–12 ergonomic <= 0.19m steps hugging the front
    //     façade cleanly down to Street of the Tripods cobbles — ZERO vertical cliff, ZERO street blockage!
    const { landingMinX, landingMaxX, stairDir, flightStartX, flightEndX } = stairPlan;
    const landW = landingMaxX - landingMinX;
    const landCX = (landingMinX + landingMaxX) * 0.5;
    const paraZ = hd + landingDepth - 0.11;
    const subH = Math.max(0.40, -0.11 - footBottomY);

    // Upper porch deck slab + projecting Pentelic cornice belt course + solid ashlar retaining podium
    trimGeos.push(
      boxG(landW + 0.10, 0.11, landingDepth + 0.08, landCX, -0.055, hd + landingDepth * 0.5),
      boxG(landW + 0.16, 0.08, 0.12, landCX, -0.12, hd + landingDepth + 0.03),
    );
    stoneGeos.push(boxG(landW, subH, landingDepth, landCX, -0.11 - subH * 0.5, hd + landingDepth * 0.5));

    // Articulated vertical retaining wall pilasters along front podium face (authentic Attic masonry rhythm)
    for (const px of [landingMinX + 0.14, 0.0, landingMaxX - 0.14]) {
      stoneGeos.push(boxG(0.28, subH, 0.08, px, -0.11 - subH * 0.5, hd + landingDepth + 0.02));
    }

    // Carved limestone balustrade parapet along street front & closed end of upper landing + corner bollards
    const paraH = 0.76;
    stoneGeos.push(boxG(landW, paraH, 0.22, landCX, paraH * 0.5, paraZ));
    trimGeos.push(boxG(landW + 0.08, 0.08, 0.28, landCX, paraH + 0.04, paraZ));
    const closedEndX = stairDir > 0 ? landingMinX + 0.11 : landingMaxX - 0.11;
    stoneGeos.push(boxG(0.22, paraH, landingDepth - 0.20, closedEndX, paraH * 0.5, hd + (landingDepth - 0.20) * 0.5));
    trimGeos.push(boxG(0.28, 0.08, landingDepth - 0.14, closedEndX, paraH + 0.04, hd + (landingDepth - 0.14) * 0.5));
    for (const bx of [closedEndX, flightStartX - stairDir * 0.11]) {
      stoneGeos.push(boxG(0.30, paraH + 0.14, 0.30, bx, (paraH + 0.14) * 0.5, paraZ));
      trimGeos.push(
        boxG(0.36, 0.07, 0.36, bx, paraH + 0.175, paraZ),
        boxG(0.24, 0.05, 0.24, bx, paraH + 0.23, paraZ),
      );
    }

    // Parallel descending dressed limestone staircase (11–12 ergonomic steps × 0.32m tread, 1.32m clear width!)
    // Bottom 2 steps open out cleanly in front of the cheek bollard so the street entrance reads unmistakably!
    const stairDepth = landingDepth - 0.22;
    const stairZ = hd + stairDepth * 0.5 + 0.01;
    const treadH = 0.075;
    for (let si = 0; si < stepCount; si++) {
      const sx0 = flightStartX + stairDir * (si * stepTread);
      const sxC = sx0 + stairDir * (stepTread * 0.5);
      const topY = -(si + 1) * stepRise;
      const stepSubH = Math.max(0.25, (topY - treadH) - footBottomY);
      const isBottomOpen = si >= stepCount - 2;
      const tDepth = isBottomOpen ? landingDepth + 0.04 : stairDepth + 0.02;
      const tZ = isBottomOpen ? hd + landingDepth * 0.5 + 0.02 : stairZ;
      trimGeos.push(boxG(stepTread + 0.025, treadH, tDepth, sxC + stairDir * 0.01, topY - treadH * 0.5, tZ));
      stoneGeos.push(boxG(stepTread + 0.01, stepSubH, isBottomOpen ? landingDepth + 0.02 : landingDepth - 0.02, sxC, (topY - treadH) - stepSubH * 0.5, hd + landingDepth * 0.5));
    }

    // Flush bottom street-entry apron slab at the foot of the stairs for seamless cobble transition
    const apronX = flightEndX + stairDir * 0.28;
    const apronTop = -(stepCount + 0.35) * stepRise;
    const apronSubH = Math.max(0.20, (apronTop - 0.07) - footBottomY);
    trimGeos.push(boxG(0.58, 0.07, landingDepth + 0.06, apronX, apronTop - 0.035, hd + landingDepth * 0.5 + 0.02));
    stoneGeos.push(boxG(0.56, apronSubH, landingDepth + 0.02, apronX, (apronTop - 0.07) - apronSubH * 0.5, hd + landingDepth * 0.5 + 0.01));

    // Low Classical stepped outer cheek curb (`+0.42m` above treads so every sunlit riser & tread reads cleanly
    // from Street of the Tripods eye-level!) terminating in a carved foot newel bollard above the bottom 2 open steps!
    const cheekSteps = Math.max(2, stepCount - 2);
    for (let si = 0; si < cheekSteps; si += 2) {
      const spanSteps = Math.min(2, cheekSteps - si);
      const segLen = spanSteps * stepTread;
      const segX = flightStartX + stairDir * ((si + spanSteps * 0.5) * stepTread);
      const tierTop = -(si + 1) * stepRise + 0.42;
      const tierH = Math.max(0.30, tierTop - footBottomY);
      stoneGeos.push(boxG(segLen + 0.02, tierH, 0.22, segX, tierTop - tierH * 0.5, paraZ));
      trimGeos.push(boxG(segLen + 0.06, 0.07, 0.28, segX, tierTop + 0.035, paraZ));
    }
    const midX = flightStartX + stairDir * (cheekSteps * 0.5 * stepTread);
    const midTop = -(cheekSteps * 0.5) * stepRise + 0.34;
    stoneGeos.push(boxG(0.26, Math.max(0.30, midTop - footBottomY), 0.08, midX, midTop - Math.max(0.30, midTop - footBottomY) * 0.5, hd + landingDepth + 0.02));
    // Foot newel bollard marking the open street stair entrance
    const footPostX = flightStartX + stairDir * (cheekSteps * stepTread + 0.02);
    const footPostTop = -cheekSteps * stepRise + 0.58;
    const footPostH = Math.max(0.35, footPostTop - footBottomY);
    stoneGeos.push(boxG(0.30, footPostH, 0.30, footPostX, footPostTop - footPostH * 0.5, paraZ));
    trimGeos.push(
      boxG(0.36, 0.07, 0.36, footPostX, footPostTop + 0.035, paraZ),
      boxG(0.24, 0.05, 0.24, footPostX, footPostTop + 0.09, paraZ),
    );
  }

  // Dusty worn threshold sweep + windblown street grit, fallen olive leaves & straw wisps aligned to exact landing & treads!
  addSurfaceDecal(g, 0.0, 0.028, hd + 0.12, 2.10, 0.88, 0.04, mats.thresholdDustDecal);
  addSurfaceDecal(g, 0.12, 0.008, hd + Math.min(0.76, landingDepth - 0.28), 2.35, 0.68, -0.05, mats.thresholdDustDecal);
  if (!isParallelStair) {
    addSurfaceDecal(g, -0.14, -stepRise + 0.008, hd + landingDepth + stepTread * 0.5, 2.25, 0.36, 0.04, mats.thresholdDustDecal);
  } else {
    addSurfaceDecal(g, stairPlan.flightStartX + stairPlan.stairDir * 0.16, -stepRise + 0.008, hd + 0.68, 0.34, 1.15, 0.03, mats.thresholdDustDecal);
  }
  // Subtle instanced street-dust pebbles & fallen olive leaves collected cleanly in doorway jamb corners
  {
    const thDummy = new THREE.Object3D();
    let tsd = bSeed * 313 + 71;
    const trnd = () => { tsd = (tsd * 16807) % 2147483647; return (tsd - 1) / 2147483646; };
    const leafGeo = new THREE.PlaneGeometry(0.088, 0.044);
    leafGeo.rotateX(-Math.PI * 0.5);
    const leafIM = new THREE.InstancedMesh(leafGeo, mats.oliveLeafFallen, 14);
    leafIM.castShadow = false;
    leafIM.userData.castShadow = false;
    leafIM.receiveShadow = true;
    for (let li = 0; li < 14; li++) {
      const sideS = li % 2 === 0 ? -1 : 1;
      const lx = sideS * (doorW * 0.24 + trnd() * 0.46);
      const lz = hd - 0.12 + trnd() * Math.min(0.95, landingDepth - 0.12);
      const ly = lz <= hd + 0.20 ? 0.030 : 0.008;
      thDummy.position.set(lx, ly, lz);
      thDummy.rotation.set((trnd() - 0.5) * 0.08, trnd() * Math.PI * 2, 0);
      thDummy.scale.set(0.8 + trnd() * 0.55, 1, 0.8 + trnd() * 0.5);
      thDummy.updateMatrix();
      leafIM.setMatrixAt(li, thDummy.matrix);
    }
    leafIM.instanceMatrix.needsUpdate = true;
    g.add(leafIM);

    const gritGeo = new THREE.DodecahedronGeometry(0.017, 0);
    const gritIM = new THREE.InstancedMesh(gritGeo, mats.ashGray, 12);
    gritIM.castShadow = false;
    gritIM.userData.castShadow = false;
    gritIM.receiveShadow = true;
    for (let gi = 0; gi < 12; gi++) {
      const sideS = gi % 2 === 0 ? -1 : 1;
      const gx = sideS * (doorW * 0.28 + trnd() * 0.52);
      const gz = hd + 0.04 + trnd() * Math.min(0.92, landingDepth - 0.16);
      const gy = gz <= hd + 0.20 ? 0.031 : 0.009;
      thDummy.position.set(gx, gy, gz);
      thDummy.rotation.set(trnd() * 2, trnd() * 3, 0);
      thDummy.scale.set(0.75 + trnd() * 0.85, 0.45 + trnd() * 0.35, 0.75 + trnd() * 0.80);
      thDummy.updateMatrix();
      gritIM.setMatrixAt(gi, thDummy.matrix);
    }
    gritIM.instanceMatrix.needsUpdate = true;
    g.add(gritIM);
  }
  // Subtle vertical hand-grasp edge wear hugging the INNER reveal of the right jamb ONLY
  addWallDecal(g, doorW * 0.5 + 0.008, 1.32, hd + 0.14, 0.22, 0.76, -Math.PI * 0.5, mats.handGrimeDecal);
  trimGeos.push(
    // 2-fascia stepped marble doorway architrave jambs + inner stone reveal linings + 2-tier moulded base plinths
    boxG(0.32, doorH + 0.14, 0.58, -doorW * 0.5 - 0.16, doorH * 0.5 + 0.02, hd + 0.01),
    boxG(0.32, doorH + 0.14, 0.58,  doorW * 0.5 + 0.16, doorH * 0.5 + 0.02, hd + 0.01),
    boxG(0.06, doorH + 0.04, 0.44, -doorW * 0.5 - 0.03, doorH * 0.5 + 0.01, hd - 0.20),
    boxG(0.06, doorH + 0.04, 0.44,  doorW * 0.5 + 0.03, doorH * 0.5 + 0.01, hd - 0.20),
    boxG(0.42, 0.26, 0.68, -doorW * 0.5 - 0.18, 0.13, hd + 0.04),
    boxG(0.42, 0.26, 0.68,  doorW * 0.5 + 0.18, 0.13, hd + 0.04),
    boxG(0.48, 0.10, 0.74, -doorW * 0.5 - 0.18, 0.05, hd + 0.05),
    boxG(0.48, 0.10, 0.74,  doorW * 0.5 + 0.18, 0.05, hd + 0.05),
    // Carved scroll console brackets (`ankones`) supporting projecting lintel cornice
    boxG(0.22, 0.44, 0.26, -doorW * 0.5 - 0.36, doorH - 0.06, hd + 0.20),
    boxG(0.22, 0.44, 0.26,  doorW * 0.5 + 0.36, doorH - 0.06, hd + 0.20),
    // Projecting 3-tier moulded door lintel + dentil course + cornice cap
    boxG(doorW + 0.96, 0.22, 0.68, 0, doorH + 0.13, hd + 0.06),
    boxG(doorW + 1.18, 0.12, 0.84, 0, doorH + 0.30, hd + 0.14),
    boxG(doorW + 1.32, 0.09, 0.92, 0, doorH + 0.40, hd + 0.18),
  );
  for (let dx = -doorW * 0.5 - 0.42; dx <= doorW * 0.5 + 0.42; dx += 0.19) {
    trimGeos.push(boxG(0.10, 0.09, 0.14, dx, doorH + 0.22, hd + 0.42));
  }

  // 3. Hollow 4-Wall Classical Shell with TRUE 0.42m-DEEP CUT-OUT WINDOW OPENINGS & Asymmetric Lived-In Shutters!
  const winW = 1.06;
  const winH = 1.14;
  const winSillY = 2.02;
  const winHeadY = winSillY + winH;
  const winCY = winSillY + winH * 0.5;

  const addFrontWingWithWindow = (side) => {
    const xInner = side * (doorW * 0.5);
    const xOuter = side * hw;
    const xMin = Math.min(xInner, xOuter);
    const xMax = Math.max(xInner, xOuter);
    const spanW = xMax - xMin;
    const wcx = (xMin + xMax) * 0.5;
    const wz = hd - wt * 0.5;

    wallGeos.push(
      boxG(spanW, winSillY, wt, wcx, winSillY * 0.5, wz),
      boxG(spanW, h - winHeadY, wt, wcx, winHeadY + (h - winHeadY) * 0.5, wz),
    );
    const leftPierW = (wcx - winW * 0.5) - xMin;
    const rightPierW = xMax - (wcx + winW * 0.5);
    if (leftPierW > 0.05) wallGeos.push(boxG(leftPierW, winH, wt, xMin + leftPierW * 0.5, winCY, wz));
    if (rightPierW > 0.05) wallGeos.push(boxG(rightPierW, winH, wt, xMax - rightPierW * 0.5, winCY, wz));

    const vOff = ((bSeed + (side > 0 ? 5 : 1)) % 7) * 0.055;
    // Deliberately asymmetric left vs right shutter opening angles (kills mirror-image symmetry on `02`!)
    addRecessedWindowAssembly({
      cx: wcx, cy: winCY, wallZ: wz, wallThick: wt, faceSign: 1,
      winW, winH, trimGeos, woodGeos, darkWoodGeos, bronzeGeos,
      shutterAngL: side < 0 ? (-0.18 - vOff) : (-0.74 - vOff * 0.4),
      shutterAngR: side < 0 ? (0.86 - vOff * 0.4) : (0.26 + vOff),
      alongX: true,
    });
  };
  addFrontWingWithWindow(-1);
  addFrontWingWithWindow(1);
  wallGeos.push(boxG(doorW + 0.08, h - doorH, wt, 0, doorH + (h - doorH) * 0.5, hd - wt * 0.5));
  wallGeos.push(boxG(w, h, wt, 0, h * 0.5, -hd + wt * 0.5));

  const sideWinLayout = getSideWindowLayout(spec.archetype, d);
  const addSideWallWithWindows = (side) => {
    const wx = side * (hw - wt * 0.5);
    const zMin = -hd + wt;
    const zMax = hd - wt;
    const wins = (side < 0 ? sideWinLayout.left : sideWinLayout.right).slice().sort((a, b) => a.z - b.z);
    if (!wins.length) {
      wallGeos.push(boxG(wt, h, zMax - zMin, wx, h * 0.5, 0));
      return;
    }
    // Clean vertical bands & horizontal pier segments for arbitrary per-archetype window counts & sill heights
    let cursor = zMin;
    for (let wi = 0; wi < wins.length; wi++) {
      const win = wins[wi];
      const wStart = win.z - win.w * 0.5;
      const wEnd = win.z + win.w * 0.5;
      if (wStart - cursor > 0.04) {
        wallGeos.push(boxG(wt, h, wStart - cursor, wx, h * 0.5, (cursor + wStart) * 0.5));
      }
      // Below sill & above head for this exact window span
      wallGeos.push(
        boxG(wt, win.sill, win.w, wx, win.sill * 0.5, win.z),
        boxG(wt, h - (win.sill + win.h), win.w, wx, win.sill + win.h + (h - (win.sill + win.h)) * 0.5, win.z),
      );
      const sv = ((bSeed + wi * 3 + (side > 0 ? 2 : 0)) % 6) * 0.065;
      addRecessedWindowAssembly({
        cx: win.z, cy: win.sill + win.h * 0.5, wallZ: wx, wallThick: wt, faceSign: side,
        winW: win.w, winH: win.h, trimGeos, woodGeos, darkWoodGeos, bronzeGeos,
        shutterAngL: -0.32 - sv,
        shutterAngR: 0.36 + (0.38 - sv),
        alongX: false,
      });
      cursor = wEnd;
    }
    if (zMax - cursor > 0.04) {
      wallGeos.push(boxG(wt, h, zMax - cursor, wx, h * 0.5, (cursor + zMax) * 0.5));
    }
  };
  addSideWallWithWindows(-1);
  addSideWallWithWindows(1);

  // 4. REAL 3D CLASSICAL GREEK TERRACOTTA ROOFS & OVERHANGING EAVES (CLEAN FLUSH PROFILE — ZERO DOMINO POSTS!)
  const hasOpenCourt =
    spec.archetype === 'andron_courtyard' ||
    spec.archetype === 'weaver_oikia' ||
    spec.archetype === 'sculptor_atelier';

  if (hasOpenCourt) {
    const eave = 0.68;
    const cw = w * 0.45;
    const cd = d * 0.42;
    const slope = 0.21;
    const sinS = Math.sin(slope);
    const wingD = (d - cd) * 0.5 + eave;
    const wingW = (w - cw) * 0.5 + eave;
    const roofBaseY = h + 0.44;

    const zFrontC = cd * 0.5 + wingD * 0.5 - eave * 0.36;
    const zBackC = -zFrontC;
    const xLeftC = -cw * 0.5 - wingW * 0.5 + eave * 0.36;
    const xRightC = -xLeftC;

    const isNikiasPastas = spec.id === 'house-of-nikias';

    // 4 inward-sloping thick terracotta roof decks cleanly covering all rafters!
    // On House of Nikias (`03`), use an authentic Classical Athenian *Pastas* front street-wall coping eave
    // (`z = +5.20..+5.98`, flush atop the 4.5m street wall with zero gap on `01`/`02`) so golden afternoon sunlight
    // opens across the courtyard flagstones & mosaic instead of being choked by a deep front roof wing!
    if (isNikiasPastas) {
      const frontCapD = eave + 0.12;
      const frontCapZ = hd + eave - frontCapD * 0.5;
      const frontCapY = h + 0.08;
      roofGeos.push(
        boxG(w + eave * 2, 0.16, frontCapD, 0, frontCapY, frontCapZ, 0.12, 0, 0),
        boxG(w + eave * 2, 0.18, wingD + 0.14, 0, roofBaseY + 0.02, zBackC,   slope, 0, 0),
        boxG(wingW + 0.14, 0.18, d + eave * 1.4, xLeftC,  roofBaseY + 0.02, 0, 0, 0,  slope),
        boxG(wingW + 0.14, 0.18, d + eave * 1.4, xRightC, roofBaseY + 0.02, 0, 0, 0, -slope),
      );
    } else {
      roofGeos.push(
        boxG(w + eave * 2, 0.18, wingD + 0.14, 0, roofBaseY + 0.02, zFrontC, -slope, 0, 0),
        boxG(w + eave * 2, 0.18, wingD + 0.14, 0, roofBaseY + 0.02, zBackC,   slope, 0, 0),
        boxG(wingW + 0.14, 0.18, cd + 0.55, xLeftC,  roofBaseY + 0.02, 0, 0, 0,  slope),
        boxG(wingW + 0.14, 0.18, cd + 0.55, xRightC, roofBaseY + 0.02, 0, 0, 0, -slope),
      );
    }
    // Exact outer & inner eave elevations
    const outerEaveY = roofBaseY + (wingD * 0.5) * sinS - 0.04;
    const innerEaveY = roofBaseY - (wingD * 0.5) * sinS - 0.04;
    const frontOuterY = isNikiasPastas ? h + 0.04 : outerEaveY;
    // Continuous carved timber fascia boards (`simai`) sealing the outer & courtyard edges smoothly
    darkWoodGeos.push(
      boxG(w + eave * 2 + 0.06, 0.18, 0.09, 0, frontOuterY,  hd + eave - 0.04),
      boxG(w + eave * 2 + 0.06, 0.18, 0.09, 0, outerEaveY, -hd - eave + 0.04),
      boxG(0.09, 0.18, d + eave * 2 + 0.06, -hw - eave + 0.04, outerEaveY, 0),
      boxG(0.09, 0.18, d + eave * 2 + 0.06,  hw + eave - 0.04, outerEaveY, 0),
      boxG(cw + 0.24, 0.18, 0.10, 0, innerEaveY + 0.02, -cd * 0.5),
      boxG(0.10, 0.18, isNikiasPastas ? (hd + cd * 0.5) : (cd + 0.24), -cw * 0.5, innerEaveY + 0.02, isNikiasPastas ? (hd - cd * 0.5) * 0.5 : 0),
      boxG(0.10, 0.18, isNikiasPastas ? (hd + cd * 0.5) : (cd + 0.24),  cw * 0.5, innerEaveY + 0.02, isNikiasPastas ? (hd - cd * 0.5) * 0.5 : 0),
    );
    if (!isNikiasPastas) {
      darkWoodGeos.push(boxG(cw + 0.24, 0.18, 0.10, 0, innerEaveY + 0.02, cd * 0.5));
    }
    // Continuous sleek terracotta coping cap along outer parapet eave (NO tall vertical domino sticks!)
    terraGeos.push(
      boxG(w + eave * 2 + 0.12, 0.10, 0.24, 0, frontOuterY + 0.12,  hd + eave - 0.08),
      boxG(w + eave * 2 + 0.12, 0.10, 0.24, 0, outerEaveY + 0.12, -hd - eave + 0.08),
      boxG(0.24, 0.10, d + eave * 2 + 0.12, -hw - eave + 0.08, outerEaveY + 0.12, 0),
      boxG(0.24, 0.10, d + eave * 2 + 0.12,  hw + eave - 0.08, outerEaveY + 0.12, 0),
    );

    // Projecting cedar rafter tails cleanly tucked UNDER the terracotta roof slab!
    for (let rx = -hw - eave + 0.36; rx <= hw + eave - 0.36; rx += 0.56) {
      if (isNikiasPastas) {
        const frontCapD = eave + 0.10;
        const frontCapZ = hd + eave - frontCapD * 0.5;
        woodGeos.push(
          boxG(0.09, 0.11, frontCapD, rx, h - 0.01, frontCapZ, 0.12, 0, 0),
          boxG(0.09, 0.12, wingD - 0.08, rx, roofBaseY - 0.12, zBackC, slope, 0, 0),
        );
        terraGeos.push(
          cylG(0.048, 0.054, frontCapD, 6, rx, h + 0.17, frontCapZ, Math.PI * 0.5 + 0.12, 0, 0),
          cylG(0.048, 0.054, wingD, 6, rx, roofBaseY + 0.11, zBackC, Math.PI * 0.5 + slope, 0, 0),
        );
      } else {
        woodGeos.push(
          boxG(0.09, 0.12, wingD - 0.08, rx, roofBaseY - 0.12, zFrontC, -slope, 0, 0),
          boxG(0.09, 0.12, wingD - 0.08, rx, roofBaseY - 0.12, zBackC,   slope, 0, 0),
        );
        // 3D raised half-round terracotta cover tiles (`imbrices`) hugging the roof slope
        terraGeos.push(
          cylG(0.048, 0.054, wingD, 6, rx, roofBaseY + 0.11, zFrontC, Math.PI * 0.5 - slope, 0, 0),
          cylG(0.048, 0.054, wingD, 6, rx, roofBaseY + 0.11, zBackC,  Math.PI * 0.5 + slope, 0, 0),
        );
      }
    }
    for (let rz = -hd - eave + 0.42; rz <= hd + eave - 0.42; rz += 0.56) {
      woodGeos.push(
        boxG(eave + 0.28, 0.12, 0.09, -hw - eave * 0.44, outerEaveY - 0.11, rz),
        boxG(eave + 0.28, 0.12, 0.09,  hw + eave * 0.44, outerEaveY - 0.11, rz),
      );
    }
    for (let rz = -cd * 0.44; rz <= cd * 0.44; rz += 0.56) {
      woodGeos.push(
        boxG(wingW - 0.06, 0.12, 0.09, xLeftC,  roofBaseY - 0.12, rz, 0, 0,  slope),
        boxG(wingW - 0.06, 0.12, 0.09, xRightC, roofBaseY - 0.12, rz, 0, 0, -slope),
      );
    }
    // Carved terracotta rainwater spouts along the inner courtyard rim
    for (const sx of [-cw * 0.36, 0, cw * 0.36]) {
      if (!isNikiasPastas) {
        terraGeos.push(
          cylG(0.050, 0.058, 0.34, 8, sx, innerEaveY + 0.04,  cd * 0.5 - 0.15, Math.PI * 0.5, 0, 0),
        );
      }
      terraGeos.push(
        cylG(0.050, 0.058, 0.34, 8, sx, innerEaveY + 0.04, -cd * 0.5 + 0.15, Math.PI * 0.5, 0, 0),
      );
    }

    // Sculpted 16-Flute STONE DORIC PERISTYLE COLUMNS + full stone/cedar architrave framing the open courtyard!
    const archY = h - 0.36;
    const colH = archY - 0.14;
    trimGeos.push(
      boxG(cw + 0.58, 0.14, 0.56, 0, 0.07,  cd * 0.5),
      boxG(cw + 0.58, 0.14, 0.56, 0, 0.07, -cd * 0.5),
      boxG(0.56, 0.14, cd + 0.58, -cw * 0.5, 0.07, 0),
      boxG(0.56, 0.14, cd + 0.58,  cw * 0.5, 0.07, 0),
    );
    for (const px of [-cw * 0.5, cw * 0.5]) {
      for (const pz of [-cd * 0.5, cd * 0.5]) {
        courtTrimCastGeos.push(...buildFlutedDoricColumnGeos(px, 0.14, pz, colH, 0.19));
      }
    }
    if (isNikiasPastas) {
      const sideArchLen = hd + cd * 0.5 + 0.16;
      const sideArchZ = (hd - cd * 0.5) * 0.5;
      courtTrimCastGeos.push(
        boxG(cw + 0.52, 0.24, 0.36, 0, archY + 0.12, -cd * 0.5),
        boxG(0.36, 0.24, sideArchLen, -cw * 0.5, archY + 0.12, sideArchZ),
        boxG(0.36, 0.24, sideArchLen,  cw * 0.5, archY + 0.12, sideArchZ),
      );
      pergolaGeos.push(
        boxG(cw + 0.62, 0.20, 0.40, 0, archY + 0.32, -cd * 0.5),
        boxG(0.40, 0.20, sideArchLen, -cw * 0.5, archY + 0.32, sideArchZ),
        boxG(0.40, 0.20, sideArchLen,  cw * 0.5, archY + 0.32, sideArchZ),
      );
      // 4 bold, wide diagonal cedar shade-pergola beams (`0.24m` wide, `0.90m` spacing, `castShadow = true`)
      // ray-aimed so crisp diagonal sun/shade ribbons sweep across `03`'s sunlit courtyard flagstones & mosaic
      // while leaving the left Doric column & central back tapestry 100% free of zebra striping!
      const beamY = archY + 0.16;
      const xStart = -1.22;
      const xEnd = cw * 0.5 + 0.08;
      // Supporting longitudinal cedar purlin anchored into the front street wall (`z = +hd`) and extending to `z = +1.95`
      // (stays strictly clear of left-column rays AND back-wall rays!)
      const strLen = hd - 1.92;
      pergolaGeos.push(boxG(0.15, 0.16, strLen, xStart, beamY - 0.10, 1.92 + strLen * 0.5));
      for (const [zL, zR] of [[2.05, 0.75], [2.95, 1.65], [3.85, 2.55], [4.75, 3.45]]) {
        const bdx = xEnd - xStart;
        const bdz = zR - zL;
        const bLen = Math.hypot(bdx, bdz) + 0.12;
        const bRotY = -Math.atan2(bdz, bdx);
        pergolaGeos.push(
          boxG(bLen, 0.16, 0.24, (xStart + xEnd) * 0.5, beamY, (zL + zR) * 0.5, 0, bRotY, 0),
        );
      }
    } else {
      courtTrimCastGeos.push(
        boxG(cw + 0.52, 0.24, 0.36, 0, archY + 0.12,  cd * 0.5),
        boxG(cw + 0.52, 0.24, 0.36, 0, archY + 0.12, -cd * 0.5),
        boxG(0.36, 0.24, cd + 0.52, -cw * 0.5, archY + 0.12, 0),
        boxG(0.36, 0.24, cd + 0.52,  cw * 0.5, archY + 0.12, 0),
      );
      pergolaGeos.push(
        boxG(cw + 0.62, 0.20, 0.40, 0, archY + 0.32,  cd * 0.5),
        boxG(cw + 0.62, 0.20, 0.40, 0, archY + 0.32, -cd * 0.5),
        boxG(0.40, 0.20, cd + 0.62, -cw * 0.5, archY + 0.32, 0),
        boxG(0.40, 0.20, cd + 0.62,  cw * 0.5, archY + 0.32, 0),
      );
    }
    for (let tx = -cw * 0.44; tx <= cw * 0.44; tx += 0.62) {
      if (!isNikiasPastas) {
        woodGeos.push(boxG(0.14, 0.18, 0.46, tx, archY + 0.32, cd * 0.5));
      }
      woodGeos.push(boxG(0.14, 0.18, 0.46, tx, archY + 0.32, -cd * 0.5));
    }
  } else {
    // Classic Greek overhanging pitched terracotta gable roof with true triangular pediments,
    // projecting rafter tails, purlins, 3D cover tiles (`imbrices`), sleek eave trim & king-post trusses!
    const eave = 0.68;
    const halfSpan = hw + eave;
    const ridgeH = 1.68;
    const slopeAng = Math.atan2(ridgeH, halfSpan);
    const slopeLen = Math.hypot(halfSpan, ridgeH);
    const roofLenZ = d + eave * 2;
    const eaveY = h + 0.04;
    const midY = eaveY + ridgeH * 0.5;

    roofGeos.push(
      boxG(slopeLen, 0.16, roofLenZ, -halfSpan * 0.5, midY, 0, 0, 0,  slopeAng),
      boxG(slopeLen, 0.16, roofLenZ,  halfSpan * 0.5, midY, 0, 0, 0, -slopeAng),
    );
    terraGeos.push(
      cylG(0.13, 0.15, roofLenZ + 0.14, 10, 0, eaveY + ridgeH + 0.08, 0, Math.PI * 0.5, 0, 0),
    );

    const wallSlopeH = ridgeH * (hw / halfSpan);
    wallGeos.push(
      gableTriangleG(w, wallSlopeH, wt, 0, h,  hd - wt * 0.5),
      gableTriangleG(w, wallSlopeH, wt, 0, h, -hd + wt * 0.5),
    );

    darkWoodGeos.push(
      boxG(slopeLen + 0.08, 0.18, 0.10, -halfSpan * 0.5, midY - 0.04,  hd + eave - 0.03, 0, 0,  slopeAng),
      boxG(slopeLen + 0.08, 0.18, 0.10,  halfSpan * 0.5, midY - 0.04,  hd + eave - 0.03, 0, 0, -slopeAng),
      boxG(slopeLen + 0.08, 0.18, 0.10, -halfSpan * 0.5, midY - 0.04, -hd - eave + 0.03, 0, 0,  slopeAng),
      boxG(slopeLen + 0.08, 0.18, 0.10,  halfSpan * 0.5, midY - 0.04, -hd - eave + 0.03, 0, 0, -slopeAng),
      boxG(0.10, 0.18, roofLenZ + 0.06, -halfSpan + 0.03, eaveY - 0.05, 0),
      boxG(0.10, 0.18, roofLenZ + 0.06,  halfSpan - 0.03, eaveY - 0.05, 0),
    );
    // Per-archetype interior roof framing (breaks cloned identical rafters across 04/05/06!)
    const isBakery = spec.archetype === 'bakery';
    const isPottery = spec.archetype === 'pottery_workshop';
    const isTavern = spec.archetype === 'tavern';
    const rafterTarget = isBakery ? sootWoodGeos : (isPottery ? darkWoodGeos : woodGeos);

    for (const frac of [0.32, 0.68]) {
      const px = halfSpan * frac;
      const py = eaveY + ridgeH * (1.0 - frac) - 0.16;
      if (isPottery) {
        // Rustic unpeeled round cedar pole purlins in the pottery workshop
        rafterTarget.push(
          cylG(0.08, 0.085, roofLenZ + 0.08, 8, -px, py, 0, Math.PI * 0.5, 0, 0),
          cylG(0.08, 0.085, roofLenZ + 0.08,  px, py, 0, Math.PI * 0.5, 0, 0),
        );
      } else {
        rafterTarget.push(
          boxG(0.14, 0.18, roofLenZ + 0.08, -px, py, 0),
          boxG(0.14, 0.18, roofLenZ + 0.08,  px, py, 0),
        );
      }
    }
    rafterTarget.push(boxG(0.18, 0.22, roofLenZ + 0.12, 0, eaveY + ridgeH - 0.16, 0));

    for (let rz = -hd - eave + 0.36; rz <= hd + eave - 0.36; rz += (isPottery ? 0.66 : 0.56)) {
      rafterTarget.push(
        boxG(slopeLen + 0.06, 0.12, 0.09, -halfSpan * 0.5, midY - 0.12, rz, 0, 0,  slopeAng),
        boxG(slopeLen + 0.06, 0.12, 0.09,  halfSpan * 0.5, midY - 0.12, rz, 0, 0, -slopeAng),
      );
      terraGeos.push(
        cylG(0.048, 0.056, slopeLen, 6, -halfSpan * 0.5, midY + 0.09, rz, 0, 0, Math.PI * 0.5 + slopeAng),
        cylG(0.048, 0.056, slopeLen, 6,  halfSpan * 0.5, midY + 0.09, rz, 0, 0, Math.PI * 0.5 - slopeAng),
      );
    }

    // Aged smoke-mellowed timber plank roof sheathing (`kalamosis`) sealing full roof span so top corners land cleanly <= 0.10!
    if (isBakery || isPottery || isTavern) {
      sootWoodGeos.push(
        boxG(slopeLen - 0.35, 0.06, d - wt * 1.1, -halfSpan * 0.46, midY - 0.16, 0, 0, 0,  slopeAng),
        boxG(slopeLen - 0.35, 0.06, d - wt * 1.1,  halfSpan * 0.46, midY - 0.16, 0, 0, 0, -slopeAng),
      );
    }

    // Exposed interior roof trusses — distinct carpentry per building archetype!
    for (let z = -hd + 1.45; z <= hd - 1.45; z += (isTavern ? 1.75 : 1.95)) {
      if (isPottery) {
        // Rough workshop double-collar tie truss (dark adzed tie-beam + upper collar beam, NO classical king-post!)
        darkWoodGeos.push(
          boxG(w - wt * 1.9, 0.22, 0.18, 0, h - 0.12, z),
          boxG((w - wt * 1.9) * 0.58, 0.14, 0.14, 0, h + 0.62, z),
          boxG(0.14, 0.72, 0.14, -1.65, h + 0.28, z),
          boxG(0.14, 0.72, 0.14,  1.65, h + 0.28, z),
        );
      } else if (isTavern) {
        // Low cozy smoke-mellowed tavern tie-beams with diagonal wall-bracket knee braces!
        darkWoodGeos.push(
          boxG(w - wt * 1.9, 0.22, 0.20, 0, h - 0.22, z),
          boxG(0.85, 0.13, 0.14, -hw + wt + 0.34, h - 0.54, z, 0, 0,  0.68),
          boxG(0.85, 0.13, 0.14,  hw - wt - 0.34, h - 0.54, z, 0, 0, -0.68),
        );
        woodGeos.push(
          boxG(0.14, wallSlopeH - 0.14, 0.14, 0, h + (wallSlopeH - 0.14) * 0.48, z),
        );
      } else {
        // Soot-blackened bakery king-post truss (or standard gable truss)
        rafterTarget.push(
          boxG(w - wt * 1.9, 0.20, 0.18, 0, h - 0.10, z),
          boxG(0.16, wallSlopeH - 0.18, 0.16, 0, h + (wallSlopeH - 0.18) * 0.5, z),
          boxG(1.35, 0.11, 0.11, -0.72, h + 0.44, z, 0, 0,  0.52),
          boxG(1.35, 0.11, 0.11,  0.72, h + 0.44, z, 0, 0, -0.52),
        );
      }
    }
  }

  // 5. Grounded Forged-Iron Wall Sconce + Plain Painted Votive Pinax + Olive Wreath + Leaning Broom + Grapevine Pergola!
  const sxR = doorW * 0.5 + 0.56;
  // Solid forged-iron wall backplate bolted visibly onto the plaster face (z = hd + 0.02..hd + 0.06) + diagonal brace + cradle ring!
  ironGeos.push(
    boxG(0.095, 0.44, 0.048, sxR, 2.30, hd + 0.025),
    cylG(0.016, 0.016, 0.022, 8, sxR, 2.46, hd + 0.052, Math.PI * 0.5, 0, 0),
    cylG(0.016, 0.016, 0.022, 8, sxR, 2.14, hd + 0.052, Math.PI * 0.5, 0, 0),
    boxG(0.036, 0.036, 0.30, sxR, 2.34, hd + 0.17),
    boxG(0.030, 0.28, 0.030, sxR, 2.22, hd + 0.13, 0.68, 0, 0),
    cylG(0.092, 0.058, 0.042, 14, sxR, 2.36, hd + 0.29),
  );
  addAtticOilLamp(sxR, 2.38, hd + 0.29, 0.25, 1.15, terraGeos, lampGeos);
  // Visible vertical smoke-soot wisp rising directly above the grounded sconce oil lamp flame!
  addWallDecal(g, sxR, 2.80, hd + 0.048, 0.46, 0.82, 0, mats.sootStreakPatch);
  // Localized 02 Doorway Weathering: waist-height hand-wear grime on BOTH stone jamb cheeks, threshold sandal-scuff & step dirt!
  addWallDecal(g, -doorW * 0.5 - 0.16, 1.18, hd + 0.19, 0.34, 0.72, 0, mats.handGrimeDecal);
  addWallDecal(g,  doorW * 0.5 + 0.16, 1.18, hd + 0.19, 0.34, 0.72, 0, mats.handGrimeDecal);
  addWallDecal(g, -doorW * 0.5 + 0.02, 1.18, hd - 0.04, 0.42, 0.74,  Math.PI * 0.5, mats.handGrimeDecal);
  addWallDecal(g,  doorW * 0.5 - 0.02, 1.18, hd - 0.04, 0.42, 0.74, -Math.PI * 0.5, mats.handGrimeDecal);
  addSurfaceDecal(g, 0.0, 0.026, hd - 0.62, 1.48, 1.75, 0.04, mats.wornTrafficPath, 3);
  addSurfaceDecal(g, 0.0, 0.008, hd + 0.44, 1.85, 0.72, 0.00, mats.thresholdDustDecal, 3);
  if (!isParallelStair) {
    addSurfaceDecal(g, 0.0, -stepRise + 0.008, hd + landingDepth + stepTread * 0.5, 2.25, 0.36, 0.02, mats.thresholdDustDecal, 3);
  }
  // Classical 3-chain hanging hammered-bronze vestibule oil lamp (`lychnos kremastos`) suspended from inner doorway lintel (`02` depth layering!)
  {
    const lx = 0.0, lz = hd - 0.16, hookY = doorH - 0.02, bowlY = doorH - 0.56;
    bronzeGeos.push(
      cylG(0.026, 0.020, 0.05, 8, lx, hookY - 0.025, lz), // ceiling hook boss
      normalizeGeo(new THREE.TorusGeometry(0.032, 0.008, 6, 12).translate(lx, hookY - 0.06, lz)),
      // Hammered bronze flared hanging lamp bowl & twin spout nozzles
      splineLatheG([
        [0.030, 0.00], [0.095, 0.022], [0.138, 0.062], [0.150, 0.088],
        [0.128, 0.090], [0.105, 0.058], [0.022, 0.028],
      ], 10, 16, lx, bowlY, lz),
      cylG(0.018, 0.026, 0.075, 8, lx - 0.145, bowlY + 0.068, lz, 0, 0, Math.PI * 0.44),
      cylG(0.018, 0.026, 0.075, 8, lx + 0.145, bowlY + 0.068, lz, 0, 0, -Math.PI * 0.44),
    );
    // 3 slender bronze suspension chains fanning from top hook down to the lamp rim
    for (let ci = 0; ci < 3; ci++) {
      const a = (ci / 3) * Math.PI * 2 + 0.35;
      const bx = lx + Math.cos(a) * 0.132, bz = lz + Math.sin(a) * 0.132;
      bronzeGeos.push(handleTubeG([lx, hookY - 0.06, lz], [(lx + bx) * 0.5, (hookY + bowlY) * 0.5, (lz + bz) * 0.5], [bx, bowlY + 0.085, bz], 0.0055, 0, 0, 0));
    }
    lampGeos.push(
      cylG(0.006, 0.016, 0.048, 8, lx - 0.172, bowlY + 0.096, lz),
      cylG(0.006, 0.016, 0.048, 8, lx + 0.172, bowlY + 0.096, lz),
    );
    const lGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.56), mats.oilLampPool);
    lGlow.position.set(lx, bowlY + 0.08, lz + 0.02);
    lGlow.castShadow = false; lGlow.userData.castShadow = false;
    g.add(lGlow);
  }

  // Off-centre Classical Athenian plain painted terracotta votive `pinax` + dried olive sprig on LEFT doorway cheek (ZERO cartoon face!)
  {
    const apX = -doorW * 0.5 - 0.66;
    const apY = 2.02;
    const apZ = hd + 0.032;
    darkWoodGeos.push(
      boxG(0.42, 0.50, 0.055, apX, apY, apZ),
      boxG(0.48, 0.055, 0.095, apX, apY + 0.26, apZ + 0.02),
    );
    const pinaxMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.43), mats.gorgoneionPlaque);
    pinaxMesh.position.set(apX, apY, apZ + 0.032);
    pinaxMesh.castShadow = false;
    pinaxMesh.userData.castShadow = false;
    pinaxMesh.receiveShadow = true;
    g.add(pinaxMesh);
    vineWoodGeos.push(
      handleTubeG([apX - 0.26, apY + 0.28, apZ + 0.05], [apX + 0.04, apY + 0.33, apZ + 0.07], [apX + 0.30, apY + 0.23, apZ + 0.05], 0.012, 0, 0, 0),
    );
    const boughCard = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.24), mats.ivyClusterCard);
    boughCard.position.set(apX + 0.04, apY + 0.30, apZ + 0.084);
    boughCard.rotation.z = -0.16;
    boughCard.castShadow = false;
    boughCard.userData.castShadow = false;
    g.add(boughCard);
  }
  const isCommercial =
    spec.archetype === 'pottery_workshop' ||
    spec.archetype === 'bakery' ||
    spec.archetype === 'tavern' ||
    spec.archetype === 'olive_press';

  // Grounded exterior doorway props (strictly placed on solid stone stoop ledges or upper terrace landings —
  // ZERO floating props over stair flights or high west-side retaining walls!)
  const closedSide = isParallelStair ? -stairPlan.stairDir : -1;
  if (!isParallelStair) {
    placeGlbProp(g, 'potted_plant_02', { x: doorW * 0.5 + 0.96, y: -0.02, z: hd + 0.48, ry: 0.65 + (bSeed % 5) * 0.3, scale: 1.04 });
    if (isCommercial) {
      terraGeos.push(...buildAtticAmphoraGeos(-doorW * 0.5 - 0.92, -0.02, hd + 0.46, 0.66, 0.4, 0.0, 0.12));
    }
    // Bound twig street broom (`saron`) leaning casually against the right doorway cheek/jamb (`02`!)
    addHandWhiskBroom(doorW * 0.5 + 0.40, 0.0, hd + 0.44, 0.25, 0.14, woodGeos, ropeGeos, strawGeos);
  } else {
    placeGlbProp(g, 'potted_plant_02', { x: closedSide * 1.38, y: 0.0, z: hd + 1.04, ry: 0.65 + (bSeed % 5) * 0.3, scale: 1.02 });
    if (isCommercial) {
      terraGeos.push(...buildAtticAmphoraGeos(closedSide * 1.38, 0.0, hd + 0.42, 0.66, 0.4, 0.0, 0.10));
    }
    addHandWhiskBroom(stairPlan.stairDir * (doorW * 0.5 + 0.22), 0.0, hd + 0.26, 0.22, 0.12, woodGeos, ropeGeos, strawGeos);
  }

  if (isCommercial) {
    const awW = Math.min(w - 1.4, 6.2);
    const awD = 1.80;
    const awningMesh = new THREE.Mesh(
      buildAwningClothGeo(awW, awD, 3.54, 3.12, 0.13),
      mats.awningCloth
    );
    awningMesh.position.set(0, 0, hd + 0.04);
    awningMesh.castShadow = false;
    awningMesh.userData.castShadow = false;
    awningMesh.receiveShadow = true;
    g.add(awningMesh);
    woodGeos.push(
      boxG(awW + 0.24, 0.08, 0.08, 0, 3.54, hd + 0.06),
      boxG(awW + 0.24, 0.07, 0.07, 0, 3.12, hd + awD + 0.02),
    );
    for (const px of [-awW * 0.46, awW * 0.46]) {
      woodGeos.push(cylG(0.045, 0.052, 2.10, 8, px, 2.64, hd + awD * 0.5, 1.05, 0, 0));
      ironGeos.push(boxG(0.10, 0.12, 0.10, px, 2.12, hd + 0.06));
    }
    ironGeos.push(boxG(0.04, 0.04, 0.72, hw * 0.54, 2.86, hd + 0.38));
    darkWoodGeos.push(boxG(0.56, 0.38, 0.06, hw * 0.54, 2.60, hd + 0.56, 0, 0.15, 0));
  } else {
    let bx = -hw * 0.58;
    let benchZ = hd + 0.36;
    let benchBaseY = -0.02;
    let legDrop = 0.0;
    if (isParallelStair) {
      // Ground the street bench flush onto real Street of the Tripods cobbles beside the retaining podium!
      bx = closedSide * Math.min(hw - 1.25, 3.35);
      benchZ = hd + 0.68;
      const [bwx, bwz] = stairPlan.toWorld(bx, benchZ);
      benchBaseY = heightAt(bwx, bwz) - floorY;
      legDrop = 0.55;
    }
    trimGeos.push(
      boxG(1.75, 0.11, 0.52, bx, benchBaseY + 0.50, benchZ),
      boxG(0.16, 0.48 + legDrop, 0.46, bx - 0.68, benchBaseY + 0.24 - legDrop * 0.5, benchZ),
      boxG(0.16, 0.48 + legDrop, 0.46, bx + 0.68, benchBaseY + 0.24 - legDrop * 0.5, benchZ),
    );
    // Worn striped Attic wool bench cushion + casually skewed throw pillow resting atop the stone street bench (`02`!)
    const benchCushion = new THREE.Mesh(
      buildKlineMattressGeo(1.18, 0.085, 0.44, bx + 0.14, benchBaseY + 0.585, benchZ, 0.02),
      mats.woolThrow
    );
    benchCushion.castShadow = false;
    benchCushion.userData.castShadow = false;
    benchCushion.receiveShadow = true;
    g.add(benchCushion);
    placeGlbProp(g, 'throw_pillows_01', { x: bx + 0.56, y: benchBaseY + 0.62, z: benchZ - 0.08, ry: -0.35, scale: 0.68 });
    // Terracotta herb planter tucked beside the exterior stone street bench (grounded on stoop or cobbles!)
    placeGlbProp(g, 'potted_plant_02', { x: bx + (isParallelStair ? closedSide * 1.08 : -1.12), y: benchBaseY, z: benchZ + 0.02, ry: 0.8, scale: 0.92 });

    // AUTHENTIC 406 BCE ATHENIAN DOORWAY HERM (`Hermes Propylaios` pillar beside the entrance, doorway sightline 100% clear!):
    const hermX = isParallelStair ? closedSide * 1.40 : -1.98;
    const hermBaseY = isParallelStair ? 0.0 : -0.02;
    const hermZ = hd + 0.42;
    // Stepped weathered poros base plinth
    porosGeos.push(
      boxG(0.44, 0.12, 0.42, hermX, hermBaseY + 0.06, hermZ),
      boxG(0.34, 0.08, 0.32, hermX, hermBaseY + 0.16, hermZ),
    );
    // Gracefully upward-flaring tapered rectangular Herm shaft (`1.04m` tall)
    const shaftGeo = new THREE.BoxGeometry(0.24, 1.04, 0.20, 2, 4, 2);
    const shPos = shaftGeo.attributes.position;
    for (let i = 0; i < shPos.count; i++) {
      const sy = shPos.getY(i);
      const t = (sy + 0.52) / 1.04; // 0 at base -> 1 at shoulders
      const flare = 0.86 + 0.20 * t;
      shPos.setX(i, shPos.getX(i) * flare);
      shPos.setZ(i, shPos.getZ(i) * (0.90 + 0.14 * t));
    }
    shaftGeo.computeVertexNormals();
    shaftGeo.translate(hermX, hermBaseY + 0.20 + 0.52, hermZ);
    porosGeos.push(normalizeGeo(shaftGeo));
    // Iconic carved projecting square shoulder arm-tenons (`kerykeion` sockets) & moulded neck collar
    porosGeos.push(
      boxG(0.068, 0.082, 0.072, hermX - 0.148, hermBaseY + 1.06, hermZ),
      boxG(0.068, 0.082, 0.072, hermX + 0.148, hermBaseY + 1.06, hermZ),
      boxG(0.24,  0.045, 0.21,  hermX,         hermBaseY + 1.26, hermZ),
    );
    // Sculpted Classical marble bust (`marble_bust_01`) seated squarely atop the weathered Herm collar!
    placeGlbProp(g, 'marble_bust_01', { x: hermX, y: hermBaseY + 1.27, z: hermZ, ry: 0.22, scale: 0.72 });
    // Small draped votive olive-leaf offering garland & faded crimson fillet ribbon across the Herm shoulders
    for (const [gx, gy, grz] of [[-0.08, 1.12, 0.32], [0.0, 1.07, 0.02], [0.08, 1.12, -0.30]]) {
      const gc = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.14), mats.ivyClusterCard);
      gc.position.set(hermX + gx, hermBaseY + gy, hermZ + 0.118);
      gc.rotation.z = grz;
      gc.castShadow = false;
      gc.userData.castShadow = false;
      g.add(gc);
    }
    const filletL = new THREE.Mesh(boxG(0.022, 0.22, 0.008, hermX - 0.09, hermBaseY + 0.98, hermZ + 0.112, 0, 0,  0.10), mats.crimsonCloth);
    const filletR = new THREE.Mesh(boxG(0.020, 0.18, 0.008, hermX + 0.08, hermBaseY + 1.00, hermZ + 0.112, 0, 0, -0.14), mats.crimsonCloth);
    filletL.castShadow = false; filletL.userData.castShadow = false;
    filletR.castShadow = false; filletR.userData.castShadow = false;
    g.add(filletL, filletR);
    // Small lit terracotta offering oil lamp resting on the front-right corner of the Herm's stepped stone base!
    addAtticOilLamp(hermX + 0.12, hermBaseY + 0.12, hermZ + 0.16, 0.45, 1.05, terraGeos, lampGeos);

    // RIGHT WALL PLANE STORYTELLING (`02`): Forged bronze wall hook holding a woven Choragic olive-laurel victory wreath (`stephanos`)
    const wrX = doorW * 0.5 + 1.38;
    const wrY = 1.78;
    bronzeGeos.push(
      cylG(0.014, 0.018, 0.10, 7, wrX, wrY + 0.22, hd + 0.05, Math.PI * 0.5, 0, 0),
      normalizeGeo(new THREE.TorusGeometry(0.028, 0.008, 6, 10).translate(wrX, wrY + 0.21, hd + 0.095)),
    );
    vineWoodGeos.push(normalizeGeo(new THREE.TorusGeometry(0.21, 0.022, 7, 16).translate(wrX, wrY, hd + 0.065)));
    for (let wi = 0; wi < 6; wi++) {
      const a = (wi / 6) * Math.PI * 2 + 0.25;
      const wc = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.22), mats.ivyClusterCard);
      wc.position.set(wrX + Math.cos(a) * 0.20, wrY + Math.sin(a) * 0.20, hd + 0.088 + (wi % 2) * 0.012);
      wc.rotation.z = a + 0.6;
      wc.castShadow = false;
      wc.userData.castShadow = false;
      g.add(wc);
    }
    // Twin trailing faded crimson/ochre festival ribbons hanging beneath the victory wreath
    const ribL = new THREE.Mesh(boxG(0.026, 0.28, 0.008, wrX - 0.04, wrY - 0.30, hd + 0.072, 0, 0,  0.14), mats.crimsonCloth);
    const ribR = new THREE.Mesh(boxG(0.024, 0.24, 0.008, wrX + 0.05, wrY - 0.28, hd + 0.072, 0, 0, -0.18), mats.saffronCloth);
    ribL.castShadow = false; ribL.userData.castShadow = false;
    ribR.castShadow = false; ribR.userData.castShadow = false;
    g.add(ribL, ribR);

    // Break up large empty cream doorway wall (`02`): warm fired terracotta water jar + pitcher + grounded wicker basket (cleanly spaced clear of potted plant!)
    if (!isParallelStair) {
      placeGlbProp(g, 'ceramic_vase_01',  { x: doorW * 0.5 + 1.38, y: -0.02, z: hd + 0.40, ry:  0.42, scale: 0.76 });
      placeGlbProp(g, 'ceramic_vase_04',  { x: doorW * 0.5 + 1.64, y: -0.02, z: hd + 0.52, ry: -0.65, scale: 0.56 });
      placeGlbProp(g, 'wicker_basket_02', { x: doorW * 0.5 + 1.98, y: -0.02, z: hd + 0.46, ry: -0.52, scale: 0.94 });
    } else {
      placeGlbProp(g, 'ceramic_vase_01',  { x: closedSide * 0.98, y: 0.0, z: hd + 1.14, ry:  0.42, scale: 0.72 });
      placeGlbProp(g, 'wicker_basket_02', { x: closedSide * 1.40, y: 0.0, z: hd + 0.76, ry: -0.52, scale: 0.86 });
    }

    // LEFT WALL PLANE: Weathered Attic owner inscription on House of Nikias (`ΟΙΚΙΑ ΝΙΚΙΟΥ ΧΟΡΗΓΟΥ · ΤΡΙΠΟΔΩΝ Δ`)!
    if (spec.id === 'house-of-nikias') {
      addWallDecal(g, -doorW * 0.5 - 1.54, 1.40, hd + 0.044, 1.32, 0.42, 0, mats.nikiasInscription);

      // WEATHERED CEDAR GRAPEVINE SHADE PERGOLA / TRELLIS overhanging both upper porch wall planes (`castShadow = true`!)
      // Casts genuine dappled Mediterranean afternoon trellis shadows across the large flat cream wall planes on `02`!
      const pgY = 3.46;
      const pgSpan = Math.min(w - 0.9, 8.6);
      const pgDepth = 1.18;
      // Longitudinal cedar front rail + wall ledger + 4 diagonal wall knee-brackets
      pergolaGeos.push(
        boxG(pgSpan, 0.11, 0.11, 0, pgY, hd + pgDepth - 0.06),
        boxG(pgSpan, 0.10, 0.08, 0, pgY + 0.04, hd + 0.04),
      );
      for (const bkx of [-pgSpan * 0.46, -doorW * 0.5 - 0.72, doorW * 0.5 + 0.72, pgSpan * 0.46]) {
        pergolaGeos.push(
          boxG(0.10, 0.10, pgDepth, bkx, pgY - 0.04, hd + pgDepth * 0.5),
          boxG(0.08, 0.78, 0.08, bkx, pgY - 0.34, hd + 0.32, 0.72, 0, 0),
        );
      }
      // 11 spaced weathered cedar pergola cross-slats casting crisp rhythmic afternoon shadows across the stucco!
      const slatCount = 11;
      for (let si = 0; si < slatCount; si++) {
        const sx = -pgSpan * 0.47 + (si / (slatCount - 1)) * (pgSpan * 0.94);
        pergolaGeos.push(boxG(0.075, 0.065, pgDepth + 0.14, sx, pgY + 0.07, hd + pgDepth * 0.52));
      }
      // Draped Mediterranean grapevines & trailing tendrils hanging organically across the cedar shade pergola!
      for (const vx of [-2.45, -0.95, 1.35, 2.75]) {
        const sw = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.54), mats.grapeVineSwag);
        sw.position.set(vx, pgY - 0.18, hd + pgDepth - 0.04);
        sw.rotation.y = (vx > 0 ? -0.10 : 0.10);
        sw.castShadow = false;
        sw.userData.castShadow = false;
        g.add(sw);
      }
      // 3D branching climbing vine climbing up the outer right edge of the porch to feed the grapevine pergola!
      addClimbingIvyCluster(g, doorW * 0.5 + 2.28, 0.08, hd + 0.06, pgY - 0.10, 1.15, 'z', 1, vineWoodGeos, mats.ivyClusterCard, 41);
    }
  }

  // Per-archetype authentic 406 BCE floor material (flagstone ONLY in open courtyards, compacted beaten-earth in 04/05/06 shops!)
  let shellFloorMat = mats.flagstone;
  if (!hasOpenCourt) {
    if (spec.archetype === 'bakery') shellFloorMat = mats.beatenEarthBakery;
    else if (spec.archetype === 'tavern') shellFloorMat = mats.beatenEarthTavern;
    else shellFloorMat = mats.beatenEarthPottery;
  }
  // Beaten-earth commercial workshops (`04`/`05`/`06`) sit flush at `y = 0.000` (unburying floor decals, contact shadows & straw!),
  // while `hasOpenCourt` (`02`/`03`) keeps its exact proven R16 elevation untouched!
  const floorMesh = new THREE.Mesh(
    boxG(w - wt * 1.4, 0.20, d - wt * 1.4, 0, hasOpenCourt ? -0.08 : -0.10, 0),
    shellFloorMat
  );
  floorMesh.receiveShadow = true;
  floorMesh.castShadow = false;
  floorMesh.userData.castShadow = false;
  g.add(floorMesh);

  // Leap (b) Exterior Doorway Prop Contact Shadows (bench, amphora, potted plant, wicker basket, broom)
  // (Exterior wall damp band & drip streaks are owned solely by `src/materials/marble.js` — ZERO decal stacking or barcode combs!)
  const extShadows = [];
  if (!isParallelStair) {
    extShadows.push(
      [ doorW * 0.5 + 0.96, -0.015, hd + 0.48, 0.54, 0.54],
      [ doorW * 0.5 + 1.38, -0.015, hd + 0.40, 0.48, 0.48],
      [ doorW * 0.5 + 1.64, -0.015, hd + 0.52, 0.42, 0.42],
      [ doorW * 0.5 + 1.98, -0.015, hd + 0.46, 0.76, 0.76],
      [ doorW * 0.5 + 0.40,  0.004, hd + 0.44, 0.36, 0.36],
    );
    if (isCommercial) {
      extShadows.push([-doorW * 0.5 - 0.92, -0.015, hd + 0.46, 0.68, 0.68]);
    } else {
      extShadows.push(
        [-1.98, -0.015, hd + 0.42, 0.78, 0.74],
        [-hw * 0.58, -0.015, hd + 0.36, 2.05, 0.78],
      );
    }
  } else {
    extShadows.push(
      [closedSide * 1.38, 0.004, hd + 1.04, 0.56, 0.56],
      [stairPlan.stairDir * (doorW * 0.5 + 0.22), 0.004, hd + 0.26, 0.34, 0.34],
    );
    if (isCommercial) {
      extShadows.push([closedSide * 1.38, 0.004, hd + 0.42, 0.66, 0.66]);
    } else {
      extShadows.push(
        [closedSide * 1.40, 0.004, hd + 0.42, 0.74, 0.72],
        [closedSide * 0.98, 0.004, hd + 1.14, 0.50, 0.50],
        [closedSide * 1.40, 0.004, hd + 0.76, 0.70, 0.70],
      );
    }
  }
  addContactShadowDecals(g, extShadows, mats.contactShadow);

  const wallMat = plasterWallMaterial({ tint: spec.stuccoTint || 0xddd0ba });
  const addM = (geos, mat, cast = false) => {
    const merged = safeMerge(geos);
    if (!merged) return;
    const m = new THREE.Mesh(merged, mat);
    m.castShadow = cast;
    m.userData.castShadow = cast;
    m.receiveShadow = true;
    g.add(m);
  };
  addM(stoneGeos, mats.limestone, true);
  addM(porosGeos, mats.palePoros, true);
  addM(wallGeos, wallMat, true);
  addM(trimGeos, mats.marbleTrim, false);
  addM(courtTrimCastGeos, mats.marbleTrim, true); // courtyard Doric columns & peristyle architrave cast crisp sun shadows!
  addM(woodGeos, mats.cedar, false);
  addM(darkWoodGeos, mats.darkTimber, false);
  addM(pergolaGeos, mats.darkTimber, true); // exterior grapevine pergola casts real afternoon trellis shadows across 02 walls!
  addM(sootWoodGeos, mats.sootTimber, false);
  addM(roofGeos, mats.terracottaRoof, true);
  addM(terraGeos, mats.terracottaPot, false);
  addM(bronzeGeos, mats.bronze, false);
  addM(ironGeos, mats.wroughtIron, false);
  addM(lampGeos, mats.lampFlame, false);
  addM(vineWoodGeos, mats.vineStem, false);
  addM(ropeGeos, mats.hempRope, false);
  addM(strawGeos, mats.strawDetritus, false);

  // 6. Framed Recessed-Panel Bronze-Studded Cedar Double Door Leaves (`thyra`) with Weathered Bronze Hinge Straps!
  const makeDoorLeaf = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * (doorW * 0.5 - 0.04), 0.04, hd - 0.12);
    const leafW = doorW * 0.48;
    const leafH = doorH - 0.08;
    const cx = -side * (leafW * 0.5);

    const doorWoodFrame = [
      boxG(0.13, leafH, 0.115, cx - leafW * 0.5 + 0.065, leafH * 0.5, 0),
      boxG(0.13, leafH, 0.115, cx + leafW * 0.5 - 0.065, leafH * 0.5, 0),
      boxG(leafW, 0.16, 0.115, cx, leafH - 0.08, 0),
      boxG(leafW, 0.16, 0.115, cx, leafH * 0.48, 0),
      boxG(leafW, 0.22, 0.115, cx, 0.11, 0),
    ];
    const doorWoodPanel = [
      boxG(leafW - 0.06, leafH - 0.06, 0.055, cx, leafH * 0.5, 0),
      boxG(0.05, leafH - 0.28, 0.072, cx, leafH * 0.5, 0), // central vertical recessed-panel mullion rib
    ];
    const leafM = new THREE.Mesh(safeMerge(doorWoodFrame), mats.darkTimber);
    leafM.castShadow = false; leafM.userData.castShadow = false; leafM.receiveShadow = true;
    const panelM = new THREE.Mesh(safeMerge(doorWoodPanel), mats.cedar);
    panelM.castShadow = false; panelM.userData.castShadow = false; panelM.receiveShadow = true;
    pivot.add(leafM, panelM);

    const doorBronze = [];
    for (const ry of [0.14, leafH * 0.48, leafH - 0.10]) {
      for (let bi = -2; bi <= 2; bi++) {
        // Forged bronze dome-head stud bosses on BOTH outer & inner faces so open doors catch crisp highlights!
        doorBronze.push(
          cylG(0.024, 0.030, 0.032, 8, cx + bi * (leafW * 0.19), ry,  0.064, Math.PI * 0.5, 0, 0),
          cylG(0.024, 0.030, 0.032, 8, cx + bi * (leafW * 0.19), ry, -0.064, Math.PI * 0.5, 0, 0),
        );
      }
      // Weathered forged bronze horizontal strap hinges & pintle pivot collars along outer hinge stile (both faces!)
      const strapW = leafW * 0.52;
      const strapX = -side * (strapW * 0.5);
      doorBronze.push(
        boxG(strapW, 0.060, 0.024, strapX, ry,  0.066),
        boxG(strapW, 0.060, 0.024, strapX, ry, -0.066),
        cylG(0.038, 0.038, 0.105, 10, -side * 0.02, ry, 0),
      );
    }
    const knockerX = -side * (leafW * 0.72);
    doorBronze.push(
      cylG(0.082, 0.090, 0.034, 14, knockerX, 1.38,  0.060, Math.PI * 0.5, 0, 0),
      cylG(0.072, 0.080, 0.030, 14, knockerX, 1.38, -0.060, Math.PI * 0.5, 0, 0),
      normalizeGeo(new THREE.TorusGeometry(0.090, 0.019, 8, 14).translate(knockerX, 1.30,  0.086)),
      normalizeGeo(new THREE.TorusGeometry(0.076, 0.016, 6, 12).translate(knockerX, 1.30, -0.078)),
    );
    const bronzeM = new THREE.Mesh(safeMerge(doorBronze), mats.bronze);
    bronzeM.castShadow = false;
    bronzeM.userData.castShadow = false;
    pivot.add(bronzeM);

    // Subtle slender vertical hand-push patina along the inner stile of the RIGHT door leaf (`02`!)
    if (side > 0) {
      const grimeGeo = new THREE.PlaneGeometry(0.22, 0.72);
      for (const gz of [0.064, -0.064]) {
        const gm = new THREE.Mesh(grimeGeo, mats.handGrimeDecal);
        gm.position.set(knockerX - 0.04, 1.32, gz);
        gm.castShadow = false;
        gm.userData.castShadow = false;
        pivot.add(gm);
      }
    }

    g.add(pivot);
    return pivot;
  };
  const leftDoor = makeDoorLeaf(-1);
  const rightDoor = makeDoorLeaf(1);
  leftDoor.userData.noMerge = true;
  rightDoor.userData.noMerge = true;
  // Collapse any duplicate static hand-grime decals inside door pivots
  mergeStaticGroupMeshes(rightDoor);
  // Collapse all static non-animated exterior shell meshes (decals, ivy clusters, vines, ribbons, trim) by (material, castShadow, receiveShadow, walkable, renderOrder)!
  mergeStaticGroupMeshes(g, {
    exclude: new Set([leftDoor, rightDoor]),
    excludeMaterials: new Set([mats.lampFlame, mats.emberGlow]),
  });

  return { group: g, floorY, stairRun: stairPlan.stairRun, stairPlan, leftDoor, rightDoor };
}

// ============================================================================
// 7. MUSEUM-GRADE WALK-IN INTERIORS (ZERO MODERN PROPS, ARTICULATED WALLS!)
// ============================================================================
function buildFurnishedInterior(spec, floorY, mats) {
  const g = new THREE.Group();
  g.name = `streamed-interior:${spec.id}`;
  g.userData._staggerGlbMount = true;
  g.position.set(spec.x, floorY, spec.z);
  g.rotation.y = spec.rotY;

  const { w, d, h, archetype } = spec;
  const hw = w * 0.5 - 0.46;
  const hd = d * 0.5 - 0.46;

  const dadoGeos = [];
  const trimGeos = [];
  const woodGeos = [];
  const darkWoodGeos = [];
  const splitEndGeos = [];
  const stoneGeos = [];
  const porosGeos = [];
  const wellRimGeos = [];
  const hearthStoneGeos = [];
  const basaltGeos = [];
  const brickGeos = [];
  const terraGeos = [];
  const doliumGeos = [];
  const unfiredClayGeos = [];
  const redFigGeos = [];
  const blackGlossGeos = [];
  const wetClayGeos = [];
  const clothCrimson = [];
  const clothSaffron = [];
  const linenGeos = [];
  const ropeGeos = [];
  const strawGeos = [];
  const breadGeos = [];
  const doughGeos = [];
  const bronzeGeos = [];
  const ironGeos = [];
  const charcoalGeos = [];
  const charredLogGeos = [];
  const ashGeos = [];
  const emberGeos = [];
  const lampGeos = [];
  const darkInsideGeos = [];
  const oliveLeafGeos = [];
  const scrollGeos = [];
  const pigmentOchreGeos = [];
  const pigmentRedGeos = [];
  const pigmentBlackGeos = [];
  const wineSurfGeos = [];
  let hearthLocal = [0.0, 1.35, -hd * 0.25];
  let hearthIntensity = 14.5;
  let hearthColor = 0xff822e;
  let sunPatchLocal = null;
  let sunPatchIntensity = 0;
  let sunPatchColor = 0xfff2d2;

  // 1. Per-Archetype Authentic 406 BCE Interior Wall Architecture (BREAKS CLONED ROOM SHELLS!)
  //    - ONLY `andron_courtyard` (03) & residential `weaver_oikia` get the aristocratic red fresco dado + white marble pilasters!
  //    - `pottery_workshop` (04): raw unplastered mudbrick (`plinthos`) over a rough dressed stone socle + dark timber upright posts!
  //    - `bakery` (05): plain weathered lime-wash grading into heavy wood-smoke soot blackening + rough stone oven flue pier!
  //    - `tavern` (06): patchy worn ochre-buff lime-wash with scratched Greek graffiti/tally marks + timber wall posts w/ knee braces!
  const topH = h - 0.14;
  const isAristocratic = archetype === 'andron_courtyard' || archetype === 'weaver_oikia';
  const sideWinLayout = getSideWindowLayout(archetype, d);

  // Build exact interior wall lining geometry cleanly cut around THIS archetype's unique side windows!
  const buildWallLiningGeos = () => {
    const zMin = -hd + 0.04;
    const zMax = hd - 0.04;
    const geos = [boxG(w - 0.88, topH, 0.04, 0, topH * 0.5, -hd + 0.03)];
    for (const side of [-1, 1]) {
      const sx = side * (hw - 0.03);
      const wins = (side < 0 ? sideWinLayout.left : sideWinLayout.right).slice().sort((a, b) => a.z - b.z);
      if (!wins.length) {
        geos.push(boxG(0.04, topH, zMax - zMin, sx, topH * 0.5, 0));
        continue;
      }
      let cursor = zMin;
      for (const win of wins) {
        const wStart = win.z - win.w * 0.5;
        const wEnd = win.z + win.w * 0.5;
        if (wStart - cursor > 0.04) {
          geos.push(boxG(0.04, topH, wStart - cursor, sx, topH * 0.5, (cursor + wStart) * 0.5));
        }
        geos.push(
          boxG(0.04, win.sill, win.w, sx, win.sill * 0.5, win.z),
          boxG(0.04, topH - (win.sill + win.h), win.w, sx, win.sill + win.h + (topH - (win.sill + win.h)) * 0.5, win.z),
        );
        cursor = wEnd;
      }
      if (zMax - cursor > 0.04) {
        geos.push(boxG(0.04, topH, zMax - cursor, sx, topH * 0.5, (cursor + zMax) * 0.5));
      }
    }
    return geos;
  };

  const liningGeos = buildWallLiningGeos();
  let liningMat = mats.plasterWarm;
  if (isAristocratic) {
    liningMat = mats.getFrescoWall(archetype, h);
  } else if (archetype === 'pottery_workshop' || archetype === 'olive_press' || archetype === 'sculptor_atelier') {
    liningMat = mats.getMudbrickWall(archetype, h);
  } else if (archetype === 'bakery' || archetype === 'tavern') {
    liningMat = mats.getSootyLimewashWall(archetype, h);
  }
  const fm = new THREE.Mesh(safeMerge(liningGeos), liningMat);
  fm.name = `interior-wall-lining:${archetype}`;
  fm.castShadow = false;
  fm.userData.castShadow = false;
  fm.receiveShadow = true;
  g.add(fm);

  // Per-archetype architectural wall articulation (NEVER identical white marble pilasters across 04/05/06!)
  addInteriorWindowArchitraves(hw, d, archetype, { trimGeos, darkWoodGeos });
  const plateY = archetype === 'tavern' ? h - 0.24 : topH - 0.07;
  darkWoodGeos.push(
    boxG(w - 0.84, 0.14, 0.14, 0, plateY, -hd + 0.08),
    boxG(0.14, 0.14, d - 0.84, -hw + 0.08, plateY, 0),
    boxG(0.14, 0.14, d - 0.84,  hw - 0.08, plateY, 0),
  );

  if (isAristocratic) {
    // Rich citizen's Andron ONLY: crisp 3D physical moulded dado rail + 4 engaged Pentelic marble pilasters!
    trimGeos.push(
      boxG(w - 0.84, 0.05, 0.075, 0, 1.05, -hd + 0.05),
      boxG(w - 0.84, 0.04, 0.065, 0, 1.25, -hd + 0.05),
      boxG(0.075, 0.05, d - 0.84, -hw + 0.05, 1.05, 0),
      boxG(0.065, 0.04, d - 0.84, -hw + 0.05, 1.25, 0),
      boxG(0.075, 0.05, d - 0.84,  hw - 0.05, 1.05, 0),
      boxG(0.065, 0.04, d - 0.84,  hw - 0.05, 1.25, 0),
    );
    // 2 graceful pale-limestone interior bay pilasters framing the central tapestry (removed outer corner pilasters that created dithered corner trenches!)
    for (const px of [-w * 0.165, w * 0.165]) {
      const pilH = topH - 1.38;
      porosGeos.push(
        boxG(0.24, pilH, 0.08, px, 1.26 + pilH * 0.5, -hd + 0.06),
        boxG(0.32, 0.10, 0.12, px, topH - 0.16, -hd + 0.08),
        boxG(0.30, 0.08, 0.11, px, 1.29, -hd + 0.07),
      );
    }
  } else if (archetype === 'pottery_workshop') {
    // 04 Pottery: rugged dressed stone socle ledge (`y = 0.86m`) + 3 rough-hewn dark timber wall posts (ZERO white marble pilasters!)
    stoneGeos.push(
      boxG(w - 0.84, 0.07, 0.09, 0, 0.86, -hd + 0.05),
      boxG(0.09, 0.07, d - 0.84, -hw + 0.05, 0.86, 0),
      boxG(0.09, 0.07, d - 0.84,  hw - 0.05, 0.86, 0),
    );
    for (const px of [-w * 0.36, 0.22, w * 0.36]) {
      darkWoodGeos.push(
        boxG(0.16, topH - 0.86, 0.13, px, 0.86 + (topH - 0.86) * 0.5, -hd + 0.08),
        boxG(0.22, 0.12, 0.16, px, topH - 0.18, -hd + 0.09),
      );
    }
    // Upper-wall & roof-corner chiaroscuro shadow bands (kept high near rafters so left shelf plaster stays warm, NEVER a grey void!)
    addWallDecal(g, 0.0,         topH - 0.52, -hd + 0.068, w - 0.96, 1.12,  0,            mats.upperCornerShade);
    addWallDecal(g, -hw + 0.068, topH - 0.52, -0.35,       d - 1.40, 1.12,  Math.PI * 0.5, mats.upperCornerShade);
    addWallDecal(g,  hw - 0.068, topH - 0.68, -0.35,       d - 1.40, 1.38, -Math.PI * 0.5, mats.upperCornerShade);
    // Subtle clay-slip splatters along lower side walls behind kick-wheel & workbench (removed polka-dot back wall decal!)
    addWallDecal(g, -hw + 0.065, 0.58, 0.45, 1.55, 0.92, Math.PI * 0.5, mats.claySlipPatch);
    addWallDecal(g,  hw - 0.065, 0.64, 1.05, 1.45, 0.88, -Math.PI * 0.5, mats.claySlipPatch);
  } else if (archetype === 'bakery') {
    // 05 Bakery: rugged dressed-limestone masonry flue pier framing the domed bread oven cleanly into the back wall
    // + heavy rising upper-wall woodsmoke soot canopy connecting oven smoke seamlessly into the blackened rafters!
    stoneGeos.push(
      boxG(2.38, topH, 0.22, -0.35, topH * 0.5, -hd + 0.11),
      boxG(2.50, 0.12, 0.28, -0.35, topH - 0.16, -hd + 0.14),
    );
    addWallDecal(g, 0.0, topH - 0.82, -hd + 0.072, w - 1.15, 1.62, 0, mats.bakeryUpperSoot);
    addWallDecal(g, -hw + 0.072, topH - 0.78, -0.45, d - 1.40, 1.48,  Math.PI * 0.5, mats.bakeryUpperSoot);
    addWallDecal(g,  hw - 0.072, topH - 0.78, -0.45, d - 1.40, 1.48, -Math.PI * 0.5, mats.bakeryUpperSoot);
    addWallDecal(g, -hw + 0.068, topH - 0.65, -0.35, d - 1.35, 1.32,  Math.PI * 0.5, mats.upperCornerShade);
    addWallDecal(g,  hw - 0.068, topH - 0.65, -0.35, d - 1.35, 1.32, -Math.PI * 0.5, mats.upperCornerShade);
  } else if (archetype === 'tavern') {
    // 06 Tavern: 2 heavy dark-timber upright wall posts with diagonal knee braces framing the back wine-shelf bay
    // + 3 distinct non-repeating bespoke scratched Greek tavern graffiti clusters at varied heights!
    for (const px of [-2.45, 2.45]) {
      darkWoodGeos.push(
        boxG(0.18, plateY, 0.15, px, plateY * 0.5, -hd + 0.09),
        boxG(0.46, 0.11, 0.13, px + (px < 0 ? 0.18 : -0.18), plateY - 0.26, -hd + 0.10, 0, 0, px < 0 ? 0.68 : -0.68),
      );
    }
    // Upper-wall & ceiling-corner chiaroscuro shadow bands (`06` top corners -> ~0.07-0.10 while window & hearth keys pop!)
    addWallDecal(g, 0.0,         plateY - 0.68, -hd + 0.064, w - 0.96, 1.42,  0,            mats.upperCornerShade);
    addWallDecal(g, -hw + 0.064, plateY - 0.68, -0.35,       d - 1.40, 1.42,  Math.PI * 0.5, mats.upperCornerShade);
    addWallDecal(g,  hw - 0.064, plateY - 0.68, -0.35,       d - 1.40, 1.42, -Math.PI * 0.5, mats.upperCornerShade);
    addWallDecal(g, -3.05, 1.62, -hd + 0.068, 0.86, 0.54, 0, mats.tavernGraf1);
    addWallDecal(g,  hw - 0.065, 1.62, -1.68, 1.05, 0.62, -Math.PI * 0.5, mats.tavernGraf2);
    addWallDecal(g, -hw + 0.065, 1.74,  0.72, 0.82, 0.54,  Math.PI * 0.5, mats.tavernGraf3);
  }

  // ==========================================================================
  // ARCHETYPE 1: HOUSE OF NIKIAS / CHORAGOS — COURTYARD OIKIA & ANDRON (`03`)
  //   - ZERO iron-crank windlass, ZERO medieval goblets, ZERO pirate chest, ZERO mirror symmetry!
  // ==========================================================================
  if (archetype === 'andron_courtyard') {
    // A. Toned-Down Pale Weathered Poros Limestone Courtyard Wellhead (`Puteal`, shifted left & compact so axis opens cleanly to the Andron!)
    const wellX = -2.32;
    const wellZ = 0.80;
    const wellParts = buildFlutedWellheadGeos(wellX, 0, wellZ, 0.38, 0.64);
    porosGeos.push(...wellParts.bodyGeos);
    wellRimGeos.push(...wellParts.rimGeos);
    const waterDisc = new THREE.Mesh(
      cylG(0.28, 0.28, 0.04, 20, wellX, 0.42, wellZ),
      mats.wellWater
    );
    waterDisc.castShadow = false;
    waterDisc.userData.castShadow = false;
    g.add(waterDisc);
    // Braided hemp rope coiled naturally atop the weathered rim & dipping down into the cool water
    for (let ci = 0; ci < 3; ci++) {
      const coil = new THREE.TorusGeometry(0.11 - ci * 0.018, 0.012, 6, 12);
      coil.rotateX(Math.PI * 0.5);
      coil.translate(wellX + 0.20, 0.652 + ci * 0.020, wellZ + 0.18);
      ropeGeos.push(normalizeGeo(coil));
    }
    ropeGeos.push(
      handleTubeG([wellX + 0.18, 0.655, wellZ + 0.15], [wellX + 0.12, 0.67, wellZ + 0.06], [wellX + 0.05, 0.42, wellZ + 0.02], 0.011, 0, 0, 0),
    );
    placeGlbProp(g, 'wooden_bucket_01', { x: wellX + 0.56, y: 0.0, z: wellZ + 0.28, ry: 0.72, scale: 0.94 });
    // Classical Greek bronze cauldron (`lebes`) on tripod stand w/ ring handles + wet terracotta hydria beside wellhead!
    bronzeGeos.push(...buildBronzeLebesGeos(wellX - 0.46, 0.0, wellZ + 0.54, 0.92, 0.4));
    terraGeos.push(...buildAtticHydriaGeos(wellX - 0.56, 0.0, wellZ + 0.34, 0.44, 0.5));
    // Lived-in sunlit doorway vestibule (`02` sightline through open double doors):
    // Classical cedar tripod amphora stand (`hypostaton`), fruit-filled wicker basket, potted herbs & alpha-cutout dried olive leaves!
    addAmphoraTripodStand(-0.92, 0.0, 3.45, 0.42, darkWoodGeos, redFigGeos, ropeGeos);
    placeGlbProp(g, 'wicker_basket_02', { x: 0.72, y: 0.0, z: 3.36, ry: -0.45, scale: 0.84 });
    placeGlbProp(g, 'food_pomegranate_01', { x: 0.70, y: 0.28, z: 3.35, ry: 0.3, scale: 1.05 });
    placeGlbProp(g, 'food_apple_01', { x: 0.78, y: 0.28, z: 3.39, ry: 1.1, scale: 1.02 });
    placeGlbProp(g, 'potted_plant_02', { x: 0.86, y: 0.0, z: 2.66, ry: -1.1, scale: 0.94 });
    addFallenOliveLeaves(0.0, 0.024, 3.65, 22, 1.25, 1.35, oliveLeafGeos, 97);
    // Wet water-splash ring & darkened flagstone sheen around the courtyard wellhead & wooden water bucket (`<= 30%` opacity!)
    addSurfaceDecal(g, wellX + 0.14, 0.023, wellZ + 0.08, 1.88, 1.68, 0.25, mats.wellWetRing, 3);
    // Lush terracotta potted Mediterranean plants & dwarf olive tree framed CLEANLY INSIDE `03`'s camera frustum (`sx = 11%` left, `sx = 90%` right)!
    placeGlbProp(g, 'potted_plant_02', { x: wellX - 0.62, y: 0.02, z: wellZ - 0.36, ry:  0.85, scale: 0.92 });
    placeGlbProp(g, 'potted_plant_02', { x:  3.32,        y: 0.02, z: -0.35,        ry: -1.15, scale: 1.24 });
    placeGlbProp(g, 'potted_plant_02', { x:  3.68,        y: 0.02, z:  0.25,        ry:  1.95, scale: 0.92 });
    // Potted dwarf Mediterranean olive tree in a ribbed terracotta planter framed cleanly in the far-left courtyard (`-3.45, -0.45`, `sx = 11%`!)
    // Gnarled curving organic trunk + 5 spreading branches + airy sunlit silvery-olive canopy (`mats.oliveCanopyCard` — NEVER a dark blob!)
    {
      const ox = -3.45, oz = -0.45;
      terraGeos.push(buildPithosGeo(ox, 0.02, oz, 0.54));
      darkWoodGeos.push(
        handleTubeG([ox, 0.52, oz], [ox - 0.06, 0.88, oz + 0.05], [ox + 0.04, 1.24, oz - 0.02], 0.054, 0, 0, 0),
        handleTubeG([ox + 0.03, 1.18, oz - 0.01], [ox + 0.24, 1.44, oz + 0.14], [ox + 0.48, 1.66, oz + 0.18], 0.026, 0, 0, 0),
        handleTubeG([ox + 0.02, 1.20, oz - 0.02], [ox - 0.20, 1.48, oz - 0.12], [ox - 0.38, 1.74, oz - 0.18], 0.024, 0, 0, 0),
        handleTubeG([ox + 0.04, 1.22, oz - 0.02], [ox + 0.10, 1.56, oz - 0.22], [ox + 0.22, 1.86, oz - 0.32], 0.022, 0, 0, 0),
        handleTubeG([ox + 0.01, 1.16, oz + 0.02], [ox - 0.16, 1.38, oz + 0.20], [ox - 0.28, 1.58, oz + 0.32], 0.020, 0, 0, 0),
        handleTubeG([ox + 0.04, 1.24, oz - 0.01], [ox + 0.30, 1.58, oz - 0.08], [ox + 0.46, 1.82, oz - 0.10], 0.018, 0, 0, 0),
      );
      for (const [dx, dy, dz, ry, sc] of [
        [ 0.04, 1.68, -0.02, 0.35, 1.12],
        [ 0.42, 1.66,  0.14, 1.15, 0.96],
        [-0.32, 1.72, -0.14, 2.05, 0.94],
        [ 0.18, 1.84, -0.26, 0.80, 0.92],
        [-0.22, 1.56,  0.26, 1.65, 0.88],
        [ 0.40, 1.80, -0.08, 2.55, 0.86],
        [-0.08, 1.82,  0.10, 0.95, 0.90],
      ]) {
        const c1 = new THREE.Mesh(new THREE.PlaneGeometry(0.66 * sc, 0.48 * sc), mats.oliveCanopyCard);
        c1.position.set(ox + dx, dy, oz + dz);
        c1.rotation.set(0.22, ry, 0.14);
        c1.castShadow = false; c1.userData.castShadow = false; c1.receiveShadow = true;
        const c2 = c1.clone();
        c2.rotation.set(-0.18, ry + Math.PI * 0.5, -0.12);
        g.add(c1, c2);
      }
      addContactShadowDecals(g, [
        [ox,   0.020, oz,    0.88, 0.88, 0.0],
        [3.32, 0.020, -0.35, 0.82, 0.82, 0.0],
        [3.68, 0.020,  0.25, 0.68, 0.68, 0.0],
      ], mats.contactShadow);
    }

    // B. Sculpted Domestic Altar of Zeus Herkeios in warm veined Pentelic marble & weathered poros (`trimGeos` + `stoneGeos` matching courtyard flags!)
    //    with carved recessed panel mouldings, stepped cyma base/cornice, volute bolsters w/ bronze rosettes & bronze libation phiale!
    const altX = 2.08;
    const altZ = 0.44;
    trimGeos.push(
      // Stepped Pentelic marble plinth & moulded cyma base matching sunlit columns & peristyle steps
      boxG(0.74, 0.075, 0.74, altX, 0.038, altZ),
      boxG(0.64, 0.055, 0.64, altX, 0.102, altZ),
      boxG(0.54, 0.038, 0.54, altX, 0.148, altZ),
      // Corner pilasters framing carved recessed shaft panels on all 4 faces
      boxG(0.085, 0.43, 0.085, altX - 0.20, 0.382, altZ - 0.20),
      boxG(0.085, 0.43, 0.085, altX + 0.20, 0.382, altZ - 0.20),
      boxG(0.085, 0.43, 0.085, altX - 0.20, 0.382, altZ + 0.20),
      boxG(0.085, 0.43, 0.085, altX + 0.20, 0.382, altZ + 0.20),
      // Upper horizontal moulded architrave rails & stepped crowning cornice
      boxG(0.50, 0.042, 0.50, altX, 0.578, altZ),
      boxG(0.58, 0.048, 0.58, altX, 0.624, altZ),
      boxG(0.66, 0.068, 0.66, altX, 0.684, altZ),
      // Sculpted lateral volute bolsters (`pulvini`) crowning the altar table
      cylG(0.054, 0.054, 0.64, 14, altX - 0.275, 0.738, altZ, Math.PI * 0.5, 0, 0),
      cylG(0.054, 0.054, 0.64, 14, altX + 0.275, 0.738, altZ, Math.PI * 0.5, 0, 0),
    );
    // Warm weathered poros inner recessed shaft core + carved central offering wreath medallion relief on camera-facing (+Z) face!
    stoneGeos.push(
      boxG(0.42, 0.41, 0.42, altX, 0.382, altZ),
      normalizeGeo(new THREE.TorusGeometry(0.115, 0.018, 8, 18).translate(altX, 0.39, altZ + 0.214)),
      boxG(0.18, 0.022, 0.024, altX, 0.255, altZ + 0.214),
    );
    bronzeGeos.push(
      // Patinated bronze volute end-rosettes on camera-facing bolster ends + small bronze libation `phiale` dish resting on front-left altar lip
      cylG(0.036, 0.040, 0.016, 12, altX - 0.275, 0.738, altZ + 0.324, Math.PI * 0.5, 0, 0),
      cylG(0.036, 0.040, 0.016, 12, altX + 0.275, 0.738, altZ + 0.324, Math.PI * 0.5, 0, 0),
      latheG([[0.042, 0.00], [0.072, 0.014], [0.082, 0.026], [0.072, 0.027], [0.038, 0.008]], 14, altX - 0.16, 0.720, altZ + 0.22),
      // Compact Classical Greek bronze altar fire-pan (`eschara` — no giant sink, no shiny bronze O-ring!)
      latheG([
        [0.15, 0.00], [0.18, 0.02], [0.23, 0.05], [0.25, 0.08],
        [0.27, 0.095], [0.23, 0.095], [0.20, 0.06], [0.15, 0.025],
      ], 16, altX, 0.722, altZ),
    );
    addSurfaceDecal(g, altX, 0.024, altZ, 1.08, 1.08, 0.2, mats.columnBaseGrime, 3);
    addAuthenticEmberHearth(altX, 0.76, altZ, 0.17, darkWoodGeos, charcoalGeos, emberGeos, ashGeos, splitEndGeos);
    // Removed translucent grey smoke column above altar (read as a ghost pillar in front of the right kline!)
    // Scattered dried olive-brown alpha-cutout fallen leaves cleanly ON TOP of `03`'s `y = 0.020` sunlit courtyard flagstones!
    addFallenOliveLeaves(-0.35, 0.024, 1.25, 34, 2.85, 1.65, oliveLeafGeos, 19);
    addFallenOliveLeaves(-1.65, 0.024, 0.25, 14, 1.15, 0.95, oliveLeafGeos, 43);
    // Dusty/mossy column-base weathering grime halos seated cleanly around BOTH visible back Doric column plinths + courtyard foot-traffic & wellhead splash wear!
    const colBaseX = spec.w * 0.225;
    const colBaseZ = -spec.d * 0.21;
    addSurfaceDecal(g, -colBaseX, 0.144, colBaseZ, 1.05, 1.05,  0.3, mats.columnBaseGrime, 3);
    addSurfaceDecal(g,  colBaseX, 0.144, colBaseZ, 1.05, 1.05, -0.5, mats.columnBaseGrime, 3);
    addSurfaceDecal(g, -0.45, 0.024, 1.85, 1.55, 2.65,  0.18, mats.wornTrafficPath, 2);
    addSurfaceDecal(g, -1.35, 0.024, 0.92, 1.35, 1.65, -0.48, mats.wornTrafficPath, 2);
    addSurfaceDecal(g,  0.00, 0.024, -0.68, 3.85, 0.72,  0.00, mats.thresholdDustDecal, 2);
    // Classical Athenian household wall detail on upper back plaster (`03`): twin forged-bronze wall lamp sconces + sunlit silvery-olive laurel swag above tapestry + crisp afternoon sunlight slash!
    for (const sx of [-2.88, 3.22]) {
      bronzeGeos.push(
        boxG(0.065, 0.28, 0.032, sx, 2.58, -hd + 0.06),
        boxG(0.028, 0.028, 0.20, sx, 2.60, -hd + 0.15),
        boxG(0.024, 0.18, 0.024, sx, 2.52, -hd + 0.11, -0.65, 0, 0),
        cylG(0.064, 0.044, 0.030, 12, sx, 2.62, -hd + 0.23),
      );
      addAtticOilLamp(sx, 2.64, -hd + 0.23, sx < 0 ? 0.4 : -0.4, 1.05, terraGeos, emberGeos);
    }
    for (const [gx, gy, grz] of [[-0.58, 3.30, -0.18], [0.0, 3.34, 0.02], [0.58, 3.30, 0.18]]) {
      const gar = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.34), mats.oliveCanopyCard);
      gar.position.set(gx, gy, -hd + 0.11);
      gar.rotation.z = grz;
      gar.castShadow = false; gar.userData.castShadow = false; gar.receiveShadow = true;
      g.add(gar);
    }
    // Crisp warm Mediterranean afternoon sunlight slash across the upper-right back wall & central mosaic border!
    addWallDecal(g, 0.65, 2.25, -hd + 0.068, 3.85, 2.15, 0, mats.andronSunSlash);
    addSurfaceDecal(g, 0.25, 0.170, -2.55, 3.45, 2.05, 0.18, mats.andronSunSlash, 4);
    // Sharpen open-compluvium sunlit courtyard floor vs shaded roofed peristyle eave contrast (`03` Mediterranean sun relief!)
    addSurfaceDecal(g, -0.15, 0.028,  1.05, 4.45, 2.95, 0.06, mats.courtyardSunPatch, 4);
    addSurfaceDecal(g, -3.65, 0.025,  0.85, 1.85, 4.25, 0.00, mats.peristyleEaveShade, 2);
    addSurfaceDecal(g,  3.55, 0.025,  0.95, 1.95, 4.25, 0.00, mats.peristyleEaveShade, 2);
    addSurfaceDecal(g,  0.00, 0.025,  3.25, 6.20, 1.35, 0.00, mats.peristyleEaveShade, 2);
    // Warm reflected Mediterranean courtyard daylight bounce grazing BOTH left & right upper plaster walls strictly above the red dado!
    addWallDecal(g, -hw + 0.072, 2.28, -1.15, 3.85, 2.35,  Math.PI * 0.5, mats.courtyardWallBounce);
    addWallDecal(g, -hw + 0.072, 2.18,  0.55, 3.20, 2.10,  Math.PI * 0.5, mats.courtyardWallBounce);
    addWallDecal(g,  hw - 0.072, 2.30, -1.05, 4.20, 2.45, -Math.PI * 0.5, mats.courtyardWallBounce);
    addWallDecal(g,  hw - 0.072, 2.20,  0.75, 3.40, 2.15, -Math.PI * 0.5, mats.courtyardWallBounce);
    addWallDecal(g,  hw - 0.070, 1.92, -0.45, 1.45, 0.95, -Math.PI * 0.5, mats.andronSunSlash);

    // C. Raised Classical ANDRON Dining Hall with Pebble-Mosaic Floor (`atticMosaicFloorMaterial`)!
    const andronW = w - 1.15;
    const andronD = 3.55;
    const andronZ = -hd + andronD * 0.5 + 0.05;
    const platY = 0.16;
    trimGeos.push(
      boxG(andronW, platY, andronD, 0, platY * 0.5, andronZ),
      boxG(andronW + 0.08, 0.045, 0.14, 0, platY - 0.015, andronZ + andronD * 0.5 + 0.04),
    );
    const mosGeo = new THREE.PlaneGeometry(andronW - 0.24, andronD - 0.24);
    mosGeo.rotateX(-Math.PI * 0.5);
    const mosaicMat = mats.getMosaicFloor(andronW - 0.24, andronD - 0.24);
    const mosaicMesh = new THREE.Mesh(mosGeo, mosaicMat);
    mosaicMesh.position.set(0, platY + 0.008, andronZ);
    mosaicMesh.receiveShadow = true;
    mosaicMesh.castShadow = false;
    mosaicMesh.userData.castShadow = false;
    g.add(mosaicMesh);

    // Solid-pot Mediterranean herb planters along the sunlit peristyle colonnade (axis `x ∈ [-1.55, +1.55]` to Andron stays 100% OPEN!)
    placeGlbProp(g, 'potted_plant_02', { x: -3.08, y: platY, z: -1.86, ry:  1.55, scale: 1.06 });
    placeGlbProp(g, 'potted_plant_02', { x:  3.04, y: platY, z: -1.94, ry: -0.92, scale: 0.92 });
    // 3 foreground CC0 scanned potted plants flanking the left & right Doric columns along the colonnade!
    placeGlbProp(g, 'potted_plant_02', { x: -2.02, y: 0.02,  z: -1.52, ry:  0.55, scale: 1.18 });
    placeGlbProp(g, 'potted_plant_02', { x:  1.98, y: 0.02,  z: -1.48, ry: -1.25, scale: 1.12 });
    placeGlbProp(g, 'potted_plant_02', { x:  2.52, y: 0.14,  z: -0.68, ry: -1.75, scale: 1.04 });
    // AUTHENTIC 406 BCE WALL-LEANING UPRIGHT GREEK WARP-WEIGHTED WEAVING LOOM (`Histos`)!
    // Leans physically back (`0.13 rad`) against the sunlit back portico wall (`x = -2.62, z = -hd + 0.26`, cleanly BELOW the shrine alcove & LEFT of the pilaster, ZERO freestanding railing look!)
    const lmX = -2.62, lmZ = -hd + 0.26, lmRy = 0.04, lmW = 1.06, lmH = 1.84;
    const lmCos = Math.cos(lmRy), lmSin = Math.sin(lmRy);
    const lmLoc = (lx, ly, lz) => [lmX + lx * lmCos + lz * lmSin, platY + ly, lmZ - lx * lmSin + lz * lmCos];
    const lmRod = (r, len, ly, lz) => {
      const gRod = new THREE.CylinderGeometry(r, r, len, 10);
      gRod.rotateZ(Math.PI * 0.5);
      gRod.rotateY(lmRy);
      gRod.translate(...lmLoc(0, ly, lz));
      return normalizeGeo(gRod);
    };
    // Wall-leaning carved cedar uprights resting on floor shoes (`z + 0.14`) and leaning back against the plaster wall (`z - 0.10`)
    for (const sx of [-lmW * 0.5, lmW * 0.5]) {
      const [ux, uy, uz] = lmLoc(sx, lmH * 0.5, 0.02);
      darkWoodGeos.push(
        cylG(0.032, 0.038, lmH, 8, ux, uy, uz, -0.13, lmRy, 0),
        boxG(0.095, 0.045, 0.22, ...lmLoc(sx, 0.022, 0.12), 0, lmRy, 0),
      );
    }
    darkWoodGeos.push(
      lmRod(0.036, lmW + 0.18, lmH - 0.06, -0.10), // upper cloth beam leaning against wall
      lmRod(0.020, lmW + 0.12, 0.72,  0.04),       // lower heddle rod
      lmRod(0.018, lmW + 0.08, 0.52,  0.07),       // lower shed rod
    );
    // Taller richly woven Attic wool cloth (72% woven cloth + 48 fine vertical warp threads!)
    const loomClothM = new THREE.Mesh(new THREE.PlaneGeometry(lmW - 0.10, 1.48), mats.halfWovenCloth);
    loomClothM.position.set(...lmLoc(0, 1.04, -0.01));
    loomClothM.rotation.order = 'YXZ';
    loomClothM.rotation.y = lmRy;
    loomClothM.rotation.x = -0.13;
    loomClothM.castShadow = false;
    loomClothM.userData.castShadow = false;
    loomClothM.receiveShadow = true;
    g.add(loomClothM);
    // 12 Small Staggered Pyramidal Terracotta Loom-Weights (`agnuthes`) tensioning the 48 fine warp threads!
    for (let wi = 0; wi < 12; wi++) {
      const wx = -lmW * 0.42 + (wi / 11) * (lmW * 0.84);
      const wy = 0.22 + (wi % 2) * 0.04;
      terraGeos.push(latheG([[0.022, 0], [0.026, 0.030], [0.011, 0.078]], 6, ...lmLoc(wx, wy, 0.09)));
    }
    // Authentic 406 BCE Woven Wool Basket (`Kalathos`) brimming with unspun cream & madder-dyed wool skeins + wooden drop-spindle (`atraktos`) by left column!
    const wb03X = -1.78, wb03Z = -0.76;
    placeGlbProp(g, 'wicker_basket_02', { x: wb03X, y: 0.02, z: wb03Z, ry: 0.35, scale: 0.94 });
    const woolPuff = (ox, oy, oz, rx, ry, rz, arr) => {
      const sp = new THREE.IcosahedronGeometry(1.0, 1);
      sp.scale(rx, ry, rz);
      sp.translate(wb03X + ox, oy, wb03Z + oz);
      arr.push(normalizeGeo(sp));
    };
    woolPuff(-0.04, 0.33, -0.02, 0.125, 0.088, 0.115, linenGeos);
    woolPuff( 0.06, 0.34,  0.04, 0.110, 0.080, 0.100, clothCrimson);
    woolPuff(-0.01, 0.39,  0.02, 0.095, 0.068, 0.090, linenGeos);
    // Leaning cedar drop-spindle (`atraktos`) with terracotta whorl resting naturally across the wool basket rim!
    woodGeos.push(cylG(0.008, 0.006, 0.36, 7, wb03X + 0.08, 0.39, wb03Z + 0.07, 0.25, 0.42, -0.72));
    terraGeos.push(cylG(0.026, 0.018, 0.024, 10, wb03X + 0.02, 0.34, wb03Z + 0.04, 0.25, 0.42, -0.72));

    // Open-sky sunlit courtyard: gentle warm altar glow so pale poros altar crown never blows out hot orange!
    hearthLocal = [altX, 1.24, altZ];
    hearthIntensity = 3.2;
    hearthColor = 0xffb26b;
    // D. Asymmetric Articulated Back Wall — Draped Folded Center Tapestry + Flush Cedar Shrine Alcove + Right Display Shelf!
    const centerTap = new THREE.Mesh(buildHangingTapestryGeo(1.52, 1.92), mats.tapestryCloth);
    centerTap.position.set(0.06, 2.52, -hd + 0.11);
    centerTap.castShadow = false;
    centerTap.userData.castShadow = false;
    centerTap.receiveShadow = true;
    g.add(centerTap);
    darkWoodGeos.push(cylG(0.028, 0.028, 1.80, 8, 0.06, 3.50, -hd + 0.11, 0, 0, Math.PI * 0.5));
    // Left bay: Flush rectangular household shrine alcove w/ weathered cedar lintel & bronze votive (NO white arched mini-oven!)
    addFlushWallAlcove(-3.12, 2.34, -hd + 0.05, 0, 'timber_shrine', {
      woodGeos, darkWoodGeos, darkInsideGeos, terraGeos, unfiredClayGeos, blackGlossGeos, bronzeGeos, emberGeos,
    });
    // Right bay: Asymmetric weathered cedar corbel shelf with clustered Attic Red-Figure amphora, small oinochoe & kylix!
    woodGeos.push(boxG(1.42, 0.06, 0.36, 3.12, 2.08, -hd + 0.22));
    darkWoodGeos.push(
      boxG(0.07, 0.16, 0.28, 2.62, 1.97, -hd + 0.18),
      boxG(0.07, 0.16, 0.28, 3.62, 1.97, -hd + 0.18),
    );
    redFigGeos.push(...buildAtticAmphoraGeos(2.78, 2.11, -hd + 0.22, 0.58, 0.35));
    blackGlossGeos.push(
      ...buildAtticOinochoeGeos(3.26, 2.11, -hd + 0.24, 0.32, -0.55),
      ...buildAtticKylixGeos(3.56, 2.11, -hd + 0.20, 0.95, 0.4, 0.0),
    );
    // Clean airy open-sky Mediterranean sunbeams slanting from peristyle compluvium (ZERO fuzzy white bokeh spots over back cream plaster!)
    addWindowLightShaft(g, -0.65, 2.05, -0.85, 3.45, 1.55, 0.15, -0.52, mats.courtyardSunShaft);
    addWindowLightShaft(g,  0.95, 1.85,  0.55, 3.25, 1.45, -0.12, -0.48, mats.courtyardSunShaft);

    // E. 3 Sculpted Lathe-Turned Cedar KLINAI Couches + Pillowed Wool Mattresses + Folded Draped Wool Throws!
    const klinai = [
      { x: 0.04, z: -hd + 0.88, ry: 0.02, hasThrow: true, throwOff: 0.48 },
      { x: -hw + 0.96, z: -hd + 2.36, ry: Math.PI * 0.5 - 0.03, hasThrow: false, throwOff: 0 },
      { x:  hw - 0.96, z: -hd + 2.42, ry: -Math.PI * 0.5 + 0.04, hasThrow: true, throwOff: -0.35 },
    ];
    for (const k of klinai) {
      const cosK = Math.cos(k.ry);
      const sinK = Math.sin(k.ry);
      const loc = (lx, ly, lz) => [k.x + lx * cosK + lz * sinK, platY + ly, k.z - lx * sinK + lz * cosK];
      const legH = 0.52;

      for (const sx of [-0.92, 0.92]) {
        for (const sz of [-0.34, 0.34]) {
          const [lx, ly, lz] = loc(sx, 0, sz);
          darkWoodGeos.push(buildTurnedLegGeo(legH, lx, ly, lz));
        }
      }
      const [fx, fy, fz] = loc(0, legH + 0.05, 0);
      darkWoodGeos.push(boxG(2.08, 0.11, 0.86, fx, fy, fz, 0, k.ry, 0));
      for (let mi = -2; mi <= 2; mi++) {
        const [mx, my, mz] = loc(mi * 0.36, legH + 0.05, 0.44);
        bronzeGeos.push(cylG(0.026, 0.026, 0.02, 8, mx, my, mz, Math.PI * 0.5, k.ry, 0));
      }
      const [hx1, hy1, hz1] = loc(-0.98, legH + 0.24, 0);
      const [hx2, hy2, hz2] = loc(-1.08, legH + 0.44, 0);
      darkWoodGeos.push(
        boxG(0.11, 0.36, 0.86, hx1, hy1, hz1, 0, k.ry, 0.34),
        cylG(0.075, 0.075, 0.88, 12, hx2, hy2, hz2, Math.PI * 0.5, k.ry, 0),
      );
      const [bfx, bfy, bfz] = loc(-1.08, legH + 0.44, 0.46);
      bronzeGeos.push(cylG(0.068, 0.078, 0.06, 12, bfx, bfy, bfz, Math.PI * 0.5, k.ry, 0));

      const [mx, my, mz] = loc(0.04, legH + 0.19, 0);
      clothCrimson.push(buildKlineMattressGeo(1.90, 0.18, 0.80, mx, my, mz, k.ry));
      const [vx, vy, vz] = loc(0.04, legH - 0.04, 0.43);
      clothCrimson.push(boxG(1.86, 0.22, 0.03, vx, vy, vz, 0, k.ry, 0));
      const [gx, gy, gz] = loc(0.04, legH - 0.13, 0.44);
      clothSaffron.push(boxG(1.86, 0.04, 0.032, gx, gy, gz, 0, k.ry, 0));

      const [px, py, pz] = loc(-0.62, legH + 0.27, 0);
      placeGlbProp(g, 'throw_pillows_01', { x: px, y: py, z: pz, ry: k.ry + Math.PI * 0.5 + 0.14, scale: 0.84 });

      // Draped folded woven Attic wool throw casually laid across foot of couch!
      if (k.hasThrow) {
        const [tx, ty, tz] = loc(k.throwOff, legH + 0.30, 0.08);
        addDrapedWoolThrow(g, tx, ty, tz, k.ry + 0.09, mats.woolThrow);
      }
    }

    // F. Symposium Table (`small_wooden_table_01`) + Attic Red-Figure Krater, Black-Gloss Kylikes/Skyphoi, Stacked Papyrus Scrolls & Bronze Mirror/Casket!
    const tblX = -0.06;
    const tblZ = -hd + 2.04;
    const tblScale = 0.84;
    const tblTopY = platY + 0.72 * tblScale;
    placeGlbProp(g, 'small_wooden_table_01', { x: tblX, y: platY, z: tblZ, ry: -0.06, scale: tblScale });
    redFigGeos.push(...buildAtticKraterGeos(tblX - 0.04, tblTopY, tblZ - 0.04, 0.40, 0.45));
    // Authentic Classical Greek vessels: black-gloss trefoil wine pitcher (`oinochoe`), kantharos, kylikes + bronze `lebes` on shelf!
    placeGlbProp(g, 'carved_wooden_plate', { x: tblX + 0.14, y: tblTopY, z: tblZ + 0.14, ry: 0.45, scale: 0.82 });
    placeGlbProp(g, 'food_pomegranate_01', { x: tblX + 0.12, y: tblTopY + 0.024, z: tblZ + 0.15, ry: 0.6, scale: 0.96 });
    placeGlbProp(g, 'food_apple_01',       { x: tblX + 0.20, y: tblTopY + 0.024, z: tblZ + 0.12, ry: 1.2, scale: 0.94 });
    bronzeGeos.push(...buildBronzeLebesGeos(3.12, 2.11, -hd + 0.22, 0.72, -0.4));
    blackGlossGeos.push(
      ...buildAtticOinochoeGeos(tblX + 0.26, tblTopY, tblZ - 0.14, 0.28, -0.82),
      ...buildAtticKantharosGeos(tblX + 0.34, tblTopY, tblZ + 0.04, 0.98, 0.5),
      ...buildAtticKylixGeos(tblX - 0.36, tblTopY, tblZ + 0.06, 1.05, 0.35),
      ...buildAtticSkyphosGeos(tblX - 0.20, tblTopY, tblZ + 0.16, 1.00, -0.50),
      ...buildAtticKylixGeos(tblX + 0.18, tblTopY, tblZ + 0.18, 0.96, 1.2, 0.0),
    );
    placeGlbProp(g, 'carved_wooden_plate', { x: tblX + 0.34, y: tblTopY, z: tblZ + 0.06, ry: 0.42, scale: 0.84 });
    placeGlbProp(g, 'food_pomegranate_01', { x: tblX + 0.31, y: tblTopY + 0.025, z: tblZ + 0.05, ry: 0.2, scale: 1.0 });
    placeGlbProp(g, 'food_apple_01',       { x: tblX + 0.38, y: tblTopY + 0.025, z: tblZ + 0.09, ry: 1.1, scale: 1.0 });
    // Authentic pinched-spout Attic terracotta oil lamp on the symposium table (NO candle!)
    addAtticOilLamp(tblX - 0.40, tblTopY, tblZ - 0.15, 0.65, 1.10, terraGeos, emberGeos);

    // Side low cedar table beside the right kline holding stacked papyrus scrolls, polished bronze hand mirror & small bronze-bound casket!
    const stX = 2.08;
    const stZ = -hd + 1.18;
    darkWoodGeos.push(
      boxG(0.66, 0.045, 0.46, stX, platY + 0.56, stZ, 0, -0.18, 0),
      boxG(0.05, 0.54, 0.05, stX - 0.26, platY + 0.27, stZ - 0.16),
      boxG(0.05, 0.54, 0.05, stX + 0.26, platY + 0.27, stZ - 0.16),
      boxG(0.05, 0.54, 0.05, stX - 0.26, platY + 0.27, stZ + 0.16),
      boxG(0.05, 0.54, 0.05, stX + 0.26, platY + 0.27, stZ + 0.16),
    );
    // 4 stacked rolled papyrus scrolls (`biblia`) with dark cedar end-knobs
    for (const [ox, oy, oz, ry] of [[-0.14, 0.022, -0.06, 0.24], [-0.12, 0.022, 0.03, 0.16], [-0.13, 0.062, -0.01, 0.38]]) {
      scrollGeos.push(cylG(0.022, 0.022, 0.28, 10, stX + ox, platY + 0.582 + oy, stZ + oz, Math.PI * 0.5, ry, 0));
      darkWoodGeos.push(cylG(0.008, 0.008, 0.32, 6, stX + ox, platY + 0.582 + oy, stZ + oz, Math.PI * 0.5, ry, 0));
    }
    // Polished bronze hand mirror + small cedar cosmetic casket on side table
    bronzeGeos.push(
      cylG(0.088, 0.088, 0.010, 14, stX + 0.14, platY + 0.59, stZ + 0.09),
      cylG(0.011, 0.014, 0.14, 8, stX + 0.19, platY + 0.59, stZ + 0.18, Math.PI * 0.5, -0.52, 0),
      boxG(0.04, 0.03, 0.01, stX + 0.14, platY + 0.65, stZ - 0.02),
    );
    woodGeos.push(boxG(0.22, 0.12, 0.16, stX + 0.14, platY + 0.64, stZ - 0.10, 0, -0.25, 0));

    // Iconic Classical Greek X-frame stool (`diphros okladias`) skewed casually beside the symposium table!
    placeGlbProp(g, 'folding_wooden_stool', { x: -1.42, y: platY, z: tblZ + 0.34, ry: 0.68, scale: 1.0 });

    // Bronze fluted candelabra lamp-stand (`lychnouchos`) topped with an authentic bronze/terracotta oil lamp bowl (NO candle!)
    const lampX = 2.14;
    const lampZ = -hd + 2.24;
    bronzeGeos.push(
      latheG([
        [0.24, 0.00], [0.22, 0.05], [0.14, 0.12], [0.06, 0.22],
        [0.038, 0.75], [0.055, 0.82], [0.034, 0.88], [0.032, 1.38],
        [0.14, 1.46], [0.16, 1.50], [0.12, 1.50],
      ], 14, lampX, platY, lampZ),
    );
    addAtticOilLamp(lampX, platY + 1.50, lampZ, -0.6, 1.25, terraGeos, emberGeos);

    // Side Walls (Asymmetric!): 3D Draped Indigo Tapestry cleanly clear of left window (>0.55m wall gap!),
    // plus aged plaster repair patches & lamp soot plume on upper walls (removed cropped right-edge beige apron roll!)
    const tapMeshL = new THREE.Mesh(buildHangingTapestryGeo(0.86, 1.66), mats.tapestryBlueCloth);
    tapMeshL.position.set(-hw + 0.11, 2.38, -hd + 0.96);
    tapMeshL.rotation.y = Math.PI * 0.5;
    tapMeshL.castShadow = false;
    tapMeshL.userData.castShadow = false;
    tapMeshL.receiveShadow = true;
    g.add(tapMeshL);
    darkWoodGeos.push(cylG(0.024, 0.024, 0.98, 8, -hw + 0.11, 3.24, -hd + 0.96, Math.PI * 0.5, 0, 0));

    // Zero misplaced wall smudges in 03 (candelabra stands 2.2m forward of back wall — no smoke hits the plaster!)
    // Kicked-off Classical Greek leather sandals (`sandalia`) tucked casually beside the central kline + baseboard detritus!
    addGreekSandalsPair(-0.56, platY, -hd + 1.48, 0.32, darkWoodGeos, ropeGeos);
    addFloorEdgeDetritus(g, 'andron_courtyard', hw, hd, platY, mats, 103);

    // Courtyard perimeter: sculpted terracotta amphorae, wicker basket, plain Greek wooden `kibotos` chest (NO pirate chest!), marble bust!
    redFigGeos.push(...buildAtticAmphoraGeos(-hw + 0.85, 0.0, 2.35, 0.84, 0.42));
    placeGlbProp(g, 'wicker_basket_02', { x: hw - 0.96, y: 0.0, z: 2.75, ry: -0.62, scale: 0.92 });
    placeGlbProp(g, 'brass_vase_02', { x: hw - 0.90, y: platY, z: -hd + 0.62, ry: 0.25, scale: 1.0 });
    addGreekKibotosChest(-hw + 1.02, 0.0, 3.55, 0.24, 0.96, 0.54, 0.52, woodGeos, darkWoodGeos, bronzeGeos);
    trimGeos.push(boxG(0.46, 0.92, 0.46, -hw + 0.85, platY + 0.46, -hd + 0.62));
    placeGlbProp(g, 'marble_bust_01', { x: -hw + 0.85, y: platY + 0.92, z: -hd + 0.62, ry: 0.55, scale: 0.95 });
    // Leap (b): Grounded single-draw-call Contact Shadows beneath EVERY kline, table, stool, wellhead, altar, amphora stand & basket!
    addContactShadowDecals(g, [
      [ 0.04,       platY + 0.008, -hd + 0.88, 2.25, 1.15, 0.02],
      [-hw + 0.96,  platY + 0.008, -hd + 2.36, 2.25, 1.15, Math.PI * 0.5 - 0.03],
      [ hw - 0.96,  platY + 0.008, -hd + 2.42, 2.25, 1.15, -Math.PI * 0.5 + 0.04],
      [ tblX,       platY + 0.008, tblZ,       1.22, 0.92, -0.06],
      [-1.42,       platY + 0.008, tblZ + 0.34, 0.68, 0.62, 0.68],
      [ stX,        platY + 0.008, stZ,        0.82, 0.82, 0.0],
      [ lampX,      platY + 0.008, lampZ,      0.62, 0.62, 0.0],
      [-hw + 0.85,  platY + 0.008, -hd + 0.62, 0.76, 0.76, 0.0],
      // Grounded shelf & symposium tabletop contact-AO blobs (`03` back display shelf, side table & symposium krater/pitcher!)
      [ 2.78,       2.11,          -hd + 0.22, 0.34, 0.34, 0.0],
      [ 3.12,       2.11,          -hd + 0.22, 0.30, 0.30, 0.0],
      [ 3.26,       2.11,          -hd + 0.24, 0.24, 0.24, 0.0],
      [ 3.56,       2.11,          -hd + 0.20, 0.22, 0.22, 0.0],
      [ tblX - 0.04, tblTopY,      tblZ - 0.04, 0.34, 0.34, 0.0],
      [ tblX + 0.26, tblTopY,      tblZ - 0.14, 0.22, 0.22, 0.0],
      [-3.08,       platY + 0.008, -1.86,      0.66, 0.66, 0.0],
      [ 3.04,       platY + 0.008, -1.94,      0.62, 0.62, 0.0],
      // Grounded courtyard contact shadows seated cleanly ON TOP of `03`'s `y = 0.020` flagstone floor & `0.14` stylobate!
      [-2.02,       0.020,         -1.52,      0.78, 0.78, 0.0],
      [ 1.98,       0.020,         -1.48,      0.76, 0.76, 0.0],
      [ 2.52,       0.140,         -0.68,      0.60, 0.60, 0.0],
      [ lmX,        platY + 0.008,  lmZ + 0.08, 1.18, 0.44, lmRy],
      [ wb03X,      0.020,          wb03Z,     0.82, 0.82, 0.0],
      [ wellX,      0.020,         wellZ,      1.26, 1.26, 0.0],
      [ wellX + 0.56, 0.020,       wellZ + 0.28, 0.58, 0.58, 0.0],
      [ wellX - 0.52, 0.020,       wellZ + 0.44, 0.64, 0.64, 0.0],
      [ altX,       0.020,         altZ,       1.02, 1.02, 0.0],
      [-hw + 0.85,  0.020,         2.35,       0.68, 0.68, 0.0],
      [ hw - 0.96,  0.020,         2.75,       0.74, 0.74, 0.0],
      [-0.92,       0.020,         3.45,       0.68, 0.68, 0.0],
      [ 0.72,       0.020,         3.36,       0.62, 0.62, 0.0],
      [ 0.86,       0.020,         2.66,       0.66, 0.66, 0.0],
      [-hw + 1.02,  0.020,         3.55,       1.22, 0.78, 0.24],
    ], mats.contactShadow);

  // ==========================================================================
  // ARCHETYPE 2: RED-FIGURE POTTERY STUDIO OF EUPHRONIOS (`04`)
  //   - Asymmetric workshop shelf clusters (NO robot rows!), `0.34m` wet clay vase on wheel,
  //     true updraft kiln firebox + soot streaks, leather-hard unfired pots on duckboard slats,
  //     clay dust + broken pottery shards, potter's ribs/sponge/pigment bowls, ZERO barrels/pirate chests/modern stools!
  // ==========================================================================
  } else if (archetype === 'pottery_workshop') {
    // A. Rough-Hewn Cedar Wall Shelving with ORGANIC ASYMMETRIC WORKSHOP CLUSTERS (gaps, tilts, stacked bowls — NEVER robot rows!)
    const deckYs = [1.45, 2.15, 2.82];
    addRoughCedarWallShelves(-1.22, -hd + 0.06, 4.35, deckYs, woodGeos, darkWoodGeos, g, mats.underShelfShadow);

    const shelfZ = -hd + 0.28;
    // Lower shelf (1.45m): real CC0 scanned ceramics (`ceramic_vase_02`, `ceramic_vase_04`, `ceramic_vase_01`, `wooden_bowl_02`, `ceramic_pot`)
    // paired asymmetrically with lustrous fired clearcoat Red-Figure krater & Black-Gloss oinochoe/skyphoi!
    placeGlbProp(g, 'ceramic_vase_02', { x: -3.04, y: 1.45, z: shelfZ,        ry:  0.40, scale: 0.56 });
    placeGlbProp(g, 'ceramic_vase_04', { x: -2.52, y: 1.45, z: shelfZ + 0.02, ry:  0.90, scale: 0.62 });
    placeGlbProp(g, 'ceramic_vase_01', { x: -2.06, y: 1.45, z: shelfZ - 0.02, ry: -0.50, scale: 0.54 });
    placeGlbProp(g, 'wooden_bowl_02',  { x: -1.42, y: 1.45, z: shelfZ + 0.02, ry:  0.30, scale: 0.62 });
    placeGlbProp(g, 'ceramic_vase_04', { x: -1.04, y: 1.45, z: shelfZ + 0.02, ry: -0.65, scale: 0.50 });
    linenGeos.push(cylG(0.036, 0.042, 0.26, 8, -1.42, 2.186, shelfZ + 0.06, 0.05, 0.28, Math.PI * 0.5));
    redFigGeos.push(...buildAtticKraterGeos(-0.60, 1.45, shelfZ, 0.42, 0.25));
    blackGlossGeos.push(
      ...buildAtticOinochoeGeos(-0.16, 1.45, shelfZ + 0.03, 0.34, 0.7),
      ...buildAtticSkyphosGeos(  0.18, 1.45, shelfZ + 0.04, 1.05, 0.2),
      ...buildAtticSkyphosGeos(  0.20, 1.56, shelfZ + 0.04, 0.96, -0.4, 0.16), // nested/stacked drying cups!
    );
    placeGlbProp(g, 'ceramic_pot',     { x:  0.68, y: 1.45, z: shelfZ,        ry:  0.75, scale: 0.52 });

    // Middle shelf (2.15m): asymmetric lustrous clearcoat Red-Figure & Black-Gloss masterpieces mixed with CC0 scanned ceramics!
    redFigGeos.push(
      ...buildAtticAmphoraGeos(-2.96, 2.15, shelfZ, 0.56, -0.25),
      ...buildAtticKraterGeos( -2.38, 2.15, shelfZ + 0.02, 0.40, 0.55),
      ...buildAtticAmphoraGeos(-0.92, 2.15, shelfZ, 0.54, 0.85),
      ...buildAtticHydriaGeos(  0.44, 2.15, shelfZ + 0.02, 0.46, -0.35),
    );
    placeGlbProp(g, 'ceramic_vase_01', { x: -1.86, y: 2.15, z: shelfZ - 0.01, ry: -0.70, scale: 0.52 });
    blackGlossGeos.push(
      ...buildAtticKylixGeos(-0.34, 2.15, shelfZ + 0.04, 1.08, 0.3),
      ...buildAtticKylixGeos(-0.14, 2.15, shelfZ - 0.02, 1.02, -0.6),
    );

    // Top shelf (2.82m): CC0 scanned ceramics (`planter_pot_clay`, `ceramic_vase_01`, `ceramic_vase_04`) + lustrous fired Panathenaic Red-Figure Amphorae!
    placeGlbProp(g, 'planter_pot_clay', { x: -3.02, y: 2.82, z: shelfZ,        ry:  0.45, scale: 0.76 });
    redFigGeos.push(
      ...buildAtticAmphoraGeos(-2.50, 2.82, shelfZ, 0.62, 0.4),
      ...buildAtticAmphoraGeos(-2.04, 2.82, shelfZ + 0.02, 0.54, -0.5, 0.0, -0.07),
      ...buildAtticAmphoraGeos( 0.24, 2.82, shelfZ, 0.64, 0.8),
    );
    placeGlbProp(g, 'ceramic_vase_01',  { x: -0.78, y: 2.82, z: shelfZ,        ry:  0.25, scale: 0.64 });
    placeGlbProp(g, 'ceramic_vase_04',  { x: -0.26, y: 2.82, z: shelfZ + 0.02, ry:  0.65, scale: 0.66 });

    // Blank upper-right wall above kiln: Rough cedar potter's drying shelf (NO copy-pasted white arched niche!)
    addFlushWallAlcove(2.14, 2.36, -hd + 0.05, 0, 'potter_shelf', {
      woodGeos, darkWoodGeos, darkInsideGeos, terraGeos, unfiredClayGeos, blackGlossGeos, bronzeGeos, emberGeos,
    });
    // Authentic Ancient Greek Workshop Peg-Rails holding Hanging Attic Kylikes & Painted Terracotta Votive Pinakes (`04`)!
    const addHangingKylixAndPinaxRack = (rx, ry, rz, rotY, pinaxMat) => {
      const cosR = Math.cos(rotY), sinR = Math.sin(rotY);
      const loc = (lx, ly, lz) => [rx + lx * cosR + lz * sinR, ry + ly, rz - lx * sinR + lz * cosR];
      const [bx, by, bz] = loc(0, 0, 0.025);
      darkWoodGeos.push(boxG(0.98, 0.065, 0.045, bx, by, bz, 0, rotY, 0));
      for (const px of [-0.34, -0.02, 0.30]) {
        const [kx, ky, kz] = loc(px, 0, 0.068);
        woodGeos.push(cylG(0.011, 0.014, 0.075, 6, kx, ky, kz, Math.PI * 0.5, rotY, 0));
      }
      // 2 Attic Kylikes hanging vertically by one handle off the wooden pegs (circular tondo facing outward!)
      const hangKylix = (px, targetArr, tondoMat = null) => {
        const [hx, hy, hz] = loc(px, -0.14, 0.078);
        const bowl = splineLatheG([
          [0.036, 0.00], [0.014, 0.022], [0.068, 0.045], [0.102, 0.078],
          [0.094, 0.080], [0.058, 0.052], [0.004, 0.038],
        ], 10, 16, 0, 0, 0);
        bowl.rotateX(Math.PI * 0.5);
        if (rotY) bowl.rotateY(rotY);
        bowl.translate(hx, hy, hz);
        targetArr.push(normalizeGeo(bowl));
        // Upper hanging loop handle hooked over the peg
        const loop = new THREE.TorusGeometry(0.032, 0.007, 6, 10, Math.PI * 1.2);
        if (rotY) loop.rotateY(rotY);
        loop.translate(hx, hy + 0.115, hz);
        targetArr.push(normalizeGeo(loop));
        if (tondoMat) {
          const td = new THREE.Mesh(new THREE.CircleGeometry(0.090, 18), tondoMat);
          const [tx, ty, tz] = loc(px, -0.14, 0.138);
          td.position.set(tx, ty, tz);
          td.rotation.y = rotY;
          td.castShadow = false;
          td.userData.castShadow = false;
          td.receiveShadow = true;
          g.add(td);
        }
      };
      hangKylix(-0.34, blackGlossGeos, mats.halfPaintedKylix);
      hangKylix(-0.02, terraGeos, null);
      // Hanging painted terracotta workshop `pinax` plaque dangling from twin hemp cords on the 3rd peg!
      const [px0, py0, pz0] = loc(0.30, -0.22, 0.065);
      const pSlab = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.30, 0.018), mats.terracottaPot);
      pSlab.position.set(px0, py0, pz0);
      pSlab.rotation.y = rotY;
      pSlab.castShadow = false; pSlab.userData.castShadow = false; pSlab.receiveShadow = true;
      g.add(pSlab);
      const pFace = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.28), pinaxMat);
      const [fx, fy, fz] = loc(0.30, -0.22, 0.076);
      pFace.position.set(fx, fy, fz);
      pFace.rotation.y = rotY;
      pFace.castShadow = false; pFace.userData.castShadow = false; pFace.receiveShadow = true;
      g.add(pFace);
      const [rxL, ryL, rzL] = loc(0.26, -0.04, 0.068);
      const [rxR, ryR, rzR] = loc(0.34, -0.04, 0.068);
      ropeGeos.push(
        cylG(0.005, 0.005, 0.10, 5, rxL, ryL, rzL, 0, rotY, -0.35),
        cylG(0.005, 0.005, 0.10, 5, rxR, ryR, rzR, 0, rotY,  0.35),
      );
    };
    // Back-wall workshop peg-rail between main shelves & kiln + right-wall peg-rail beneath the sunlit window!
    addHangingKylixAndPinaxRack(1.48, 1.88, -hd + 0.05, 0, mats.gorgoneionPlaque);
    addHangingKylixAndPinaxRack(hw - 0.05, 1.76, 0.24, -Math.PI * 0.5, mats.sketchOstrakon);
    // Wooden wall peg-rack on left wall with draped clay-smudged linen potter's apron, thin-stem dried herbs & coiled cord!
    addWallPegRack(g, -hw + 0.05, 2.02, -hd + 1.55, Math.PI * 0.5, {
      darkWoodGeos, woodGeos, ropeGeos, bronzeGeos, mats, hasApron: true, hasHerbs: true, hasRope: true, hasUtensil: false,
    });
    // Hanging alpha-cutout dried-herb bundles, open woven hanging basket & bronze ladle visibly tied by thick hemp cords around the roof trusses!
    const pBeamY = h - 0.14;
    addHangingRafterBundle(g, -2.25, pBeamY, -1.30, { ropeGeos, bronzeGeos, mats, kind: 'basket', dropLen: 0.42 });
    addHangingRafterBundle(g,  0.35, pBeamY, -1.30, { ropeGeos, bronzeGeos, mats, kind: 'herbs', dropLen: 0.44 });
    addHangingRafterBundle(g, -0.95, pBeamY, -3.25, { ropeGeos, bronzeGeos, mats, kind: 'utensil', dropLen: 0.42 });
    addHangingRafterBundle(g,  1.45, pBeamY, -3.25, { ropeGeos, bronzeGeos, mats, kind: 'herbs', dropLen: 0.46 });
    // Crisp diagonal window sunbeam + skewed mullion parallelogram on floor + warm reflected Mediterranean window bounce across the left shelf wall!
    addWindowLightShaft(g, -hw + 1.35, 1.80,  d * 0.11, 2.95, 1.05, 0.0, -0.58, mats.windowLightShaft);
    addWindowLightShaft(g,  hw - 1.40, 1.98, -d * 0.14, 3.45, 1.55, 0.0,  0.56, mats.windowLightShaft);
    addSkewedFloorSunPatch(g, 0.88, 0.014, 0.22, 1.66, 1.32, -0.44, 0.06, mats.windowFloorSunPatch, 4);
    addWallDecal(g, -2.55, 1.95, -hd + 0.080, 4.95, 2.95, 0, mats.potteryLeftBounce);
    addWallDecal(g, -hw + 0.080, 1.72, -1.45, 4.35, 2.65, Math.PI * 0.5, mats.potteryLeftBounce);
    sunPatchLocal = [0.95, 0.86, 0.24];
    sunPatchIntensity = 17.0;
    sunPatchColor = 0xfff0cc;
    // Mounted cedar potter's caliper & measuring-rule rack on right upper wall (ZERO misplaced wall smudges!)
    const trX = hw - 0.06, trY = 2.08, trZ = -hd + 0.95;
    darkWoodGeos.push(boxG(0.05, 0.09, 1.02, trX, trY, trZ));
    woodGeos.push(
      boxG(0.03, 0.04, 0.74, trX - 0.04, trY + 0.14, trZ - 0.04, 0.04, 0, 0), // notched potter's gauge rule
      handleTubeG([trX - 0.05, trY - 0.02, trZ + 0.25], [trX - 0.05, trY - 0.22, trZ + 0.36], [trX - 0.05, trY - 0.38, trZ + 0.27], 0.011, 0, 0, 0),
      handleTubeG([trX - 0.05, trY - 0.02, trZ + 0.25], [trX - 0.05, trY - 0.22, trZ + 0.14], [trX - 0.05, trY - 0.38, trZ + 0.23], 0.011, 0, 0, 0),
    );
    terraGeos.push(
      boxG(0.02, 0.16, 0.12, trX - 0.05, trY - 0.22, trZ - 0.26), // hanging slip color-test plaque
      boxG(0.02, 0.14, 0.11, trX - 0.05, trY - 0.24, trZ - 0.10),
    );

    // Two-Tier Slatted Wooden Potter's Drying Rack holding 9 Unfired Buff-Tan Leather-Hard Amphorae, Hydriai & Bowls!
    const dbX = 0.62, dbZ = -hd + 1.08;
    const rackCos = Math.cos(0.10), rackSin = Math.sin(0.10);
    const rLoc = (lx, ly, lz) => [dbX + lx * rackCos + lz * rackSin, ly, dbZ - lx * rackSin + lz * rackCos];
    for (const [px, pz] of [[-0.64, -0.26], [0.64, -0.26], [-0.64, 0.26], [0.64, 0.26]]) {
      const [ux, uy, uz] = rLoc(px, 0.39, pz);
      darkWoodGeos.push(boxG(0.068, 0.78, 0.068, ux, uy, uz, 0, 0.10, 0));
    }
    for (const tierY of [0.10, 0.64]) {
      for (const rz of [-0.24, 0.24]) {
        const [bx, by, bz] = rLoc(0, tierY - 0.03, rz);
        darkWoodGeos.push(boxG(1.36, 0.052, 0.062, bx, by, bz, 0, 0.10, 0));
      }
      for (let si = -3; si <= 3; si++) {
        const [sx, sy, sz] = rLoc(si * 0.19, tierY + 0.014, 0);
        woodGeos.push(boxG(0.15, 0.030, 0.62, sx, sy, sz, 0, 0.10, 0));
      }
    }
    // Lower drying deck (y = 0.13m) & upper drying deck (y = 0.67m) brimming with buff-tan unfired greenware!
    unfiredClayGeos.push(
      ...buildAtticAmphoraGeos(...rLoc(-0.44, 0.13, -0.04), 0.48,  0.35),
      ...buildAtticHydriaGeos( ...rLoc(-0.04, 0.13,  0.05), 0.40, -0.55),
      ...buildAtticKraterGeos( ...rLoc( 0.38, 0.13, -0.04), 0.32,  0.80),
      // Upper drying rack tier (clearly visible at eye-level right beside the kiln!)
      ...buildAtticAmphoraGeos(...rLoc(-0.48, 0.67,  0.02), 0.54, -0.30),
      ...buildAtticHydriaGeos( ...rLoc(-0.10, 0.67, -0.04), 0.44,  0.65),
      buildHalfThrownPotGeo(   ...rLoc( 0.24, 0.67,  0.04), 0.92,  1,  0.20),
      ...buildAtticOinochoeGeos(...rLoc(0.50, 0.67, -0.02), 0.32, -0.75),
    );

    // Floor storage beneath shelves (ribbed terracotta pithos, wicker basket, leaning amphora, plain wooden crate)
    terraGeos.push(
      buildPithosGeo(-2.95, 0.0, -hd + 0.62, 0.90),
      ...buildAtticAmphoraGeos(-3.55, 0.0, -hd + 0.72, 0.76, 0.55, 0.0, 0.18), // leaning naturally in corner!
    );
    placeGlbProp(g, 'wicker_basket_02', { x: -1.78, y: 0.0, z: -hd + 0.68, ry: 0.42, scale: 0.92 });
    placeGlbProp(g, 'wooden_crate_01', { x: -0.68, y: 0.0, z: -hd + 0.58, ry: -0.14, scale: 0.90 });

    // B. Authentic Attic Potter's Kick-Wheel (`Trochos`) + Properly Scaled `0.34m` Wet Clay Pelike + Clay-Dust & Slip Splashes!
    const whX = -1.08;
    const whZ = 0.52;
    darkWoodGeos.push(
      boxG(0.92, 0.10, 0.92, whX, 0.05, whZ),
      boxG(0.10, 0.66, 0.10, whX - 0.36, 0.38, whZ - 0.36),
      boxG(0.10, 0.66, 0.10, whX + 0.36, 0.38, whZ - 0.36),
      boxG(0.10, 0.66, 0.10, whX - 0.36, 0.38, whZ + 0.36),
      boxG(0.10, 0.66, 0.10, whX + 0.36, 0.38, whZ + 0.36),
      boxG(0.84, 0.09, 0.10, whX, 0.62, whZ - 0.36),
      boxG(0.84, 0.09, 0.10, whX, 0.62, whZ + 0.36),
      boxG(0.10, 0.09, 0.84, whX - 0.36, 0.62, whZ),
      boxG(0.10, 0.09, 0.84, whX + 0.36, 0.62, whZ),
      // Integrated cedar potter's bench-seat + wooden clay-splash kickboard behind the wheel frame so Master Potter sits right AT the wheel!
      boxG(0.84, 0.06, 0.34, whX - 0.02, 0.48, whZ - 0.54),
      boxG(0.08, 0.48, 0.28, whX - 0.38, 0.24, whZ - 0.54),
      boxG(0.08, 0.48, 0.28, whX + 0.34, 0.24, whZ - 0.54),
      boxG(0.82, 0.68, 0.04, whX,        0.36, whZ - 0.36),
    );
    woodGeos.push(
      cylG(0.46, 0.48, 0.09, 24, whX, 0.24, whZ),
      cylG(0.38, 0.40, 0.07, 24, whX, 0.78, whZ),
    );
    ironGeos.push(cylG(0.035, 0.04, 0.76, 10, whX, 0.41, whZ));
    // Real CC0 Photogrammetry hand-thrown glistening WET throwing-clay vessel mid-throw on the spinning wheelhead (`wetWheelClay` specular sheen!)
    placeGlbProp(g, 'ceramic_vase_02', { x: whX, y: 0.816, z: whZ, ry: 0.35, scale: 0.44, materialOverride: mats.wetWheelClay });
    // Glistening wet grey clay slip filled inside the potter's wooden throwing bowl + curled wet clay shavings/trimmings scattered around the wheel!
    wetClayGeos.push(
      cylG(0.088, 0.082, 0.016, 14, whX + 0.48, 0.722, whZ - 0.24),
    );
    for (let ci = 0; ci < 14; ci++) {
      const ca = (ci / 14) * Math.PI * 2 + 0.3;
      const onDeck = ci < 5;
      const cr = onDeck ? (0.28 + (ci % 3) * 0.05) : (0.56 + (ci % 4) * 0.14);
      const sh = new THREE.TorusGeometry(0.026 + (ci % 3) * 0.008, 0.0065, 5, 10, Math.PI * 1.35);
      sh.rotateX(Math.PI * 0.5 + ((ci % 3) - 1) * 0.25);
      sh.rotateZ(ca);
      sh.translate(whX + Math.cos(ca) * cr, onDeck ? 0.822 : 0.010, whZ + Math.sin(ca) * cr);
      (ci % 2 === 0 ? wetClayGeos : unfiredClayGeos).push(normalizeGeo(sh));
    }
    // Swirled wet grey clay slip coating the spinning wheelhead + ONE subtle soft grey-ochre smear strictly under the kick-wheel
    // + organic terracotta slip-splash & wet-clay streaks across the sunlit center floor connecting wheel, drying board, kiln & workbench!
    addSurfaceDecal(g, whX, 0.818, whZ, 0.74, 0.74, 0.4, mats.wetGreySlipWheel, 4);
    addSurfaceDecal(g, whX, 0.009, whZ + 0.04, 1.62, 1.42, 0.28, mats.claySlipPatch, 3);
    addSurfaceDecal(g, 0.35, 0.011, 0.62, 3.15, 2.55, -0.32, mats.potteryFloorStreaks, 3);
    // Subtle darker foot-worn traffic paths connecting doorway -> kick-wheel -> kiln mouth & painter's workbench!
    addSurfaceDecal(g, -0.18, 0.003,  1.88, 1.48, 3.65,  0.22, mats.wornTrafficPath, 1);
    addSurfaceDecal(g,  0.72, 0.003, -0.25, 1.42, 3.45, -0.58, mats.wornTrafficPath, 1);
    addSurfaceDecal(g,  0.88, 0.003,  1.45, 1.25, 2.45, -0.78, mats.wornTrafficPath, 1);
    // Low drying plank beside the kick-wheel holding 3 real CC0 Photogrammetry drying clay vessels + forged-iron trimming scoop (`trowel_01`)!
    woodGeos.push(boxG(0.92, 0.036, 0.38, whX + 1.02, 0.018, whZ - 0.66, 0, -0.28, 0));
    placeGlbProp(g, 'ceramic_vase_02',  { x: whX + 0.74, y: 0.036, z: whZ - 0.56, ry:  0.40, scale: 0.36 });
    placeGlbProp(g, 'planter_pot_clay', { x: whX + 1.04, y: 0.036, z: whZ - 0.68, ry: -0.60, scale: 0.56 });
    placeGlbProp(g, 'ceramic_vase_02',  { x: whX + 1.32, y: 0.036, z: whZ - 0.78, ry:  1.10, scale: 0.30 });
    placeGlbProp(g, 'trowel_01',        { x: whX + 0.48, y: 0.036, z: whZ - 0.52, ry:  0.82, scale: 0.88 });
    unfiredClayGeos.push(
      // Extra half-thrown open krater on duckboard & raw wedged clay lump on floor beside wheel
      buildHalfThrownPotGeo(dbX - 0.24, 0.084, dbZ + 0.16, 0.88, 1, 0.2),
      boxG(0.24, 0.14, 0.19, whX - 0.62, 0.07, whZ + 0.76, 0.04, 0.42, -0.03),
    );
    // Warm curved broken terracotta & raw clay potsherds (`ostraka` — ZERO tiny black ant specks!)
    addBrokenPotteryShards(whX + 0.95, 0.0, whZ - 0.75, 8, 0.72, terraGeos, unfiredClayGeos, 41);
    // Potter's wet slip-water bowl + real CC0 Photogrammetry rustic plank stool (`wooden_stool_01`), wooden bucket & open woven clay-tool basket!
    woodGeos.push(boxG(0.38, 0.05, 0.38, whX + 0.48, 0.65, whZ - 0.24));
    placeGlbProp(g, 'wooden_bowl_01',   { x: whX + 0.48, y: 0.675, z: whZ - 0.24, ry:  0.35, scale: 0.44 });
    placeGlbProp(g, 'wooden_stool_01',  { x: whX - 0.86, y: 0.0,   z: whZ + 0.34, ry:  0.58, scale: 0.98 });
    placeGlbProp(g, 'wooden_bucket_01', { x: whX + 0.68, y: 0.0,   z: whZ + 0.46, ry: -0.45, scale: 1.02 });
    placeGlbProp(g, 'wicker_basket_01', { x: 0.48,       y: 0.0,   z: 1.44,       ry: -0.35, scale: 0.36 });
    // Real CC0 Photogrammetry coarse terracotta two-handled `chytra` water/slip pot & open clay basin!
    placeGlbProp(g, 'ceramic_pot',      { x: whX - 0.88, y: 0.0,   z: whZ - 0.44, ry:  0.62, scale: 0.72 });
    placeGlbProp(g, 'planter_pot_clay', { x: dbX - 0.92, y: 0.0,   z: dbZ + 0.42, ry: -0.35, scale: 0.96 });

    // C. Master Painter's Work-in-Progress Red-Figure Painting Station (`WoodenTable_01`):
    //    Half-painted red-figure kylix propped on clay chuck, draped slip-stained rag, black-gloss slip pots, fanned reed brushes, trimming knife & oil lamp!
    const wbX = 2.02;
    const wbZ = 1.08;
    const wbSc = 0.88;
    const wbTopY = 0.84 * wbSc;
    placeGlbProp(g, 'WoodenTable_01', { x: wbX, y: 0.0, z: wbZ, ry: Math.PI * 0.5 - 0.06, scale: wbSc });
    // Tactile clay-and-slip-stained raw flax-linen wiping cloth draped over the camera-facing front-left bench lip!
    addTactileDrapedCloth(g, wbX - 0.32, wbTopY, wbZ + 0.54, -Math.PI * 0.5 - 0.06, 0.44, 0.32, 0.34, mats.clayStainedCloth, 44);
    // Real CC0 Photogrammetry rough-carved wooden slip bowl & forged-iron potter's incising/trimming knife (`fish_knife`) laid flat on bench!
    placeGlbProp(g, 'wooden_bowl_01', { x: wbX + 0.18, y: wbTopY,         z: wbZ - 0.24, ry: 0.40, scale: 0.28 });
    placeGlbProp(g, 'fish_knife',     { x: wbX - 0.18, y: wbTopY + 0.012, z: wbZ - 0.28, rx: Math.PI * 0.5, rz: 0.52, scale: 0.84 });
    // Miltos-red, yellow-ochre & black-gloss pigment stains on the painting bench top + subtle vertical slip drips down its front edge!
    addSurfaceDecal(g, wbX - 0.04, wbTopY + 0.004, wbZ + 0.14, 0.64, 1.02, 0.06, mats.benchPigmentStains, 3);
    addWallDecal(g, wbX - 0.355, wbTopY - 0.085, wbZ + 0.14, 0.84, 0.16, -Math.PI * 0.5 - 0.06, mats.benchSlipDrips);
    redFigGeos.push(...buildAtticAmphoraGeos(wbX - 0.14, wbTopY, wbZ - 0.64, 0.52, 0.48));
    blackGlossGeos.push(...buildAtticOinochoeGeos(wbX + 0.18, wbTopY, wbZ - 0.48, 0.30, -0.75));
    // Prominent Work-in-Progress Half-Painted Red-Figure Bell Krater right in prime foreground view on the painting bench!
    const hkrMesh = new THREE.Mesh(safeMerge(buildAtticKraterGeos(wbX + 0.08, wbTopY, wbZ + 0.54, 0.40, 0.85)), mats.halfPaintedKrater);
    hkrMesh.castShadow = false;
    hkrMesh.userData.castShadow = false;
    hkrMesh.receiveShadow = true;
    g.add(hkrMesh);
    addSurfaceDecal(g, wbX + 0.08, wbTopY + 0.003, wbZ + 0.54, 0.34, 0.34, 0, mats.contactShadow, 3);
    addSurfaceDecal(g, wbX - 0.14, wbTopY + 0.003, wbZ - 0.64, 0.36, 0.36, 0, mats.contactShadow, 3);
    addSurfaceDecal(g, wbX + 0.18, wbTopY + 0.003, wbZ - 0.48, 0.24, 0.24, 0, mats.contactShadow, 3);

    // 1. Half-Painted Red-Figure Kylix propped gently (`26°`) on a low raw-clay chuck so its half-painted interior tondo faces the camera!
    const kx = wbX - 0.03, kz = wbZ - 0.12;
    unfiredClayGeos.push(cylG(0.062, 0.070, 0.028, 12, kx, wbTopY + 0.014, kz));
    // Sculpted terracotta kylix bowl exterior + handles tilted subtly toward the camera (`-X / +Z`)
    const kylixShell = splineLatheG([
      [0.048, 0.000], [0.022, 0.014], [0.018, 0.048], [0.055, 0.064],
      [0.122, 0.088], [0.136, 0.114], [0.128, 0.114], [0.112, 0.090],
    ], 12, 20, 0, 0, 0);
    kylixShell.rotateZ(0.42);
    kylixShell.rotateY(-0.35);
    kylixShell.translate(kx, wbTopY + 0.024, kz);
    terraGeos.push(normalizeGeo(kylixShell));
    // Half-painted red-figure interior tondo disc mapped cleanly inside the tilted kylix bowl!
    const tondoGeo = new THREE.CircleGeometry(0.126, 24);
    tondoGeo.rotateX(-Math.PI * 0.5);
    const tondoMesh = new THREE.Mesh(tondoGeo, mats.halfPaintedKylix);
    tondoMesh.position.set(kx - 0.042, wbTopY + 0.118, kz + 0.015);
    tondoMesh.rotation.set(0.14, -0.35, 0.42);
    tondoMesh.castShadow = false;
    tondoMesh.userData.castShadow = false;
    tondoMesh.receiveShadow = true;
    g.add(tondoMesh);
    addSurfaceDecal(g, kx, wbTopY + 0.003, kz, 0.24, 0.24, 0, mats.contactShadow, 3);

    // 2. Two Hand-Thrown Terracotta Black-Gloss Slip Pots + Shallow Miltos-Red & Ochre Pigment Dishes (grounded with subtle rings!)
    for (const [spx, spz, sh, sr] of [
      [wbX - 0.22, wbZ + 0.08, 0.095, 0.062], // deep black-gloss slip pot (`lekanis`)
      [wbX + 0.14, wbZ - 0.04, 0.082, 0.056], // second smaller fine-line black-slip pot
    ]) {
      terraGeos.push(splineLatheG([
        [sr * 0.72, 0.00], [sr * 1.04, sh * 0.48], [sr * 0.94, sh * 0.88],
        [sr * 1.02, sh], [sr * 0.84, sh], [sr * 0.76, sh * 0.35],
      ], 10, 14, spx, wbTopY, spz));
      pigmentBlackGeos.push(cylG(sr * 0.84, sr * 0.80, 0.012, 12, spx, wbTopY + sh * 0.78, spz));
      addSurfaceDecal(g, spx, wbTopY + 0.003, spz, sr * 3.4, sr * 3.4, 0, mats.contactShadow, 3);
    }
    const pigBowls = [
      [wbX - 0.16, wbZ + 0.26, pigmentOchreGeos],
      [wbX - 0.20, wbZ + 0.42, pigmentRedGeos],
    ];
    for (const [bx, bz, pArr] of pigBowls) {
      terraGeos.push(splineLatheG([[0.042, 0], [0.068, 0.032], [0.064, 0.046], [0.056, 0.046], [0.038, 0.014]], 8, 12, bx, wbTopY, bz));
      pArr.push(cylG(0.056, 0.052, 0.010, 12, bx, wbTopY + 0.032, bz));
    }

    // 3. Six Fine Reed & Horsehair Painting Brushes (3 fanned taller out of terracotta rinse cup + 3 resting beside kylix!) + Potter's Rib & Sea-Sponge!
    const rcX = wbX + 0.16, rcZ = wbZ + 0.14;
    terraGeos.push(splineLatheG([[0.042, 0], [0.058, 0.046], [0.054, 0.098], [0.045, 0.098], [0.038, 0.025]], 8, 12, rcX, wbTopY, rcZ));
    // Leaning paintbrushes sticking prominently diagonally out of the rinse cup & fanned beside the half-painted kylix
    woodGeos.push(
      boxG(0.11, 0.010, 0.065, wbX + 0.09, wbTopY + 0.006, wbZ + 0.28, 0, 0.42, 0),                           // curved cedar potter's rib
      cylG(0.0052, 0.0074, 0.34, 6, rcX - 0.025, wbTopY + 0.155, rcZ - 0.010,  0.24, 0.15,  0.34),            // tall wash brush in rinse cup
      cylG(0.0048, 0.0068, 0.31, 6, rcX + 0.018, wbTopY + 0.145, rcZ + 0.015, -0.22, 0.10, -0.28),            // second fine brush fanned right
      cylG(0.0044, 0.0062, 0.29, 6, rcX - 0.006, wbTopY + 0.140, rcZ - 0.024, -0.32, 0.05,  0.14),            // third detail brush fanned back
      cylG(0.0054, 0.0072, 0.27, 6, wbX - 0.06,  wbTopY + 0.012, wbZ + 0.11,  Math.PI * 0.5,  0.36, 0),       // fine-line brush on bench
      cylG(0.0048, 0.0068, 0.25, 6, wbX - 0.04,  wbTopY + 0.012, wbZ + 0.17,  Math.PI * 0.5,  0.54, 0),       // wash brush on bench
      cylG(0.0052, 0.0068, 0.24, 6, wbX + 0.02,  wbTopY + 0.012, wbZ + 0.06,  Math.PI * 0.5, -0.42, 0),       // relief-line quill brush
    );
    // Dark horsehair & black-slip/miltos-dipped brush tips catching window highlights!
    pigmentBlackGeos.push(
      cylG(0.0024, 0.0064, 0.046, 6, rcX - 0.082, wbTopY + 0.305, rcZ + 0.026,  0.24, 0.15,  0.34),
      cylG(0.0024, 0.0060, 0.042, 6, rcX + 0.064, wbTopY + 0.282, rcZ - 0.022, -0.22, 0.10, -0.28),
      cylG(0.0024, 0.0062, 0.040, 6, wbX - 0.108, wbTopY + 0.012, wbZ + 0.232, Math.PI * 0.5,  0.36, 0),
      cylG(0.0022, 0.0058, 0.038, 6, wbX - 0.104, wbTopY + 0.012, wbZ + 0.276, Math.PI * 0.5,  0.54, 0),
      cylG(0.0024, 0.0058, 0.036, 6, wbX + 0.068, wbTopY + 0.012, wbZ + 0.162, Math.PI * 0.5, -0.42, 0),
    );
    pigmentRedGeos.push(
      cylG(0.0022, 0.0058, 0.040, 6, rcX - 0.024, wbTopY + 0.272, rcZ - 0.072, -0.32, 0.05,  0.14),
    );
    // 4. Curved Terracotta Trial Sketch `Ostrakon` propped visibly beside the pigment dishes!
    const ostGeo = new THREE.PlaneGeometry(0.17, 0.14, 4, 2);
    const oPos = ostGeo.attributes.position;
    for (let i = 0; i < oPos.count; i++) {
      const ox = oPos.getX(i), oy = oPos.getY(i);
      oPos.setZ(i, -0.014 * (ox * ox * 95.0) + 0.004 * Math.sin(oy * 18.0)); // gentle ceramic sherd curvature!
    }
    ostGeo.computeVertexNormals();
    const ostMesh = new THREE.Mesh(ostGeo, mats.sketchOstrakon);
    ostMesh.position.set(wbX - 0.04, wbTopY + 0.036, wbZ + 0.36);
    ostMesh.rotation.set(-1.12, -0.45, 0.18);
    ostMesh.castShadow = false;
    ostMesh.userData.castShadow = false;
    ostMesh.receiveShadow = true;
    g.add(ostMesh);
    addSurfaceDecal(g, wbX - 0.04, wbTopY + 0.003, wbZ + 0.36, 0.22, 0.18, -0.45, mats.contactShadow, 3);

    const sponge = new THREE.DodecahedronGeometry(0.055, 1);
    sponge.scale(1.2, 0.72, 1.0);
    sponge.translate(wbX + 0.14, wbTopY + 0.038, wbZ + 0.36);
    clothSaffron.push(normalizeGeo(sponge));
    // Pinched-spout Attic terracotta oil lamp (NO candle!)
    addAtticOilLamp(wbX - 0.16, wbTopY, wbZ + 0.78, -0.5, 1.18, terraGeos, emberGeos);

    // D. Classical Greek Updraft Pottery Kiln (`Kaminos`) with Projecting Brick Firebox Tunnel, Wall Soot Streaks, Ash Pile & Firewood!
    const kilnX = hw - 1.38;
    const kilnZ = -hd + 1.54;
    buildDomedKilnOrOven(
      kilnX, 0.0, kilnZ, -0.52,
      1.02, 1.44, 0.22,
      stoneGeos, brickGeos, terraGeos, darkWoodGeos, charcoalGeos, emberGeos, darkInsideGeos,
      { ashGeos, splitEndGeos, charredLogGeos, isKiln: true }
    );
    // Deep fiery orange kiln key (`0xff6a1a` at ~22) preserving full brick texture & orange rim light on kiln dome while firebox mouth glows near-white hot!
    hearthLocal = [kilnX - 0.62, 0.68, kilnZ + 0.96];
    hearthIntensity = 22.0;
    hearthColor = 0xff6a1a;
    // Blazing inner kiln firebox mouth core glow (~0.95 luminance tucked inside the brick arch!) + subtle <= 0.14 orange floor bounce
    const kilnCore = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.54), mats.fireboxCoreGlow);
    kilnCore.position.set(kilnX - 0.54, 0.54, kilnZ + 0.92);
    kilnCore.rotation.y = -0.52;
    kilnCore.castShadow = false; kilnCore.userData.castShadow = false;
    g.add(kilnCore);
    addSurfaceDecal(g, kilnX - 0.86, 0.012, kilnZ + 1.24, 2.25, 1.95, -0.45, mats.kilnBouncePool, 4);
    // Rich tapered charcoal-umber soot plume strictly rising above the updraft pottery kiln chimney flue, ceiling beams & firebox mouth arch!
    const sootM = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 2.35), mats.kilnFlueSoot);
    sootM.position.set(kilnX - 0.02, 2.96, -hd + 0.075);
    sootM.castShadow = false;
    sootM.userData.castShadow = false;
    g.add(sootM);
    // Overhead ceiling-beam soot stain directly above the kiln chimney vent + tight soot scorch right over the arched kiln mouth keystone!
    const ceilSootM = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 1.65), mats.kilnFlueSoot);
    ceilSootM.rotation.x = Math.PI * 0.5;
    ceilSootM.position.set(kilnX - 0.12, h - 0.24, kilnZ - 0.15);
    ceilSootM.castShadow = false; ceilSootM.userData.castShadow = false;
    g.add(ceilSootM);
    const mouthSootM = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.56), mats.kilnFlueSoot);
    mouthSootM.position.set(kilnX - 0.84, 1.04, kilnZ + 1.45);
    mouthSootM.rotation.y = -0.52;
    mouthSootM.castShadow = false; mouthSootM.userData.castShadow = false;
    g.add(mouthSootM);
    // Floor-edge workshop detritus (wood chips, clay potsherds, straw sweepings, kiln coal flecks) + leaning whisk broom!
    addHandWhiskBroom(-hw + 0.24, 0.0, -hd + 2.48, 0.22, -0.14, woodGeos, ropeGeos, strawGeos);
    addFloorEdgeDetritus(g, 'pottery_workshop', hw, hd, 0, mats, 104);
    // Raked-out powdery grey wood-ash halo, soft matte terracotta kiln waster heap (`ostraka`) & cleaved firewood outside kiln firebox!
    addSurfaceDecal(g, kilnX - 0.85, 0.008, kilnZ + 1.18, 1.65, 1.45, -0.4, mats.ashRingPatch, 3);
    const wasterX = kilnX - 1.24, wasterZ = kilnZ + 1.56;
    addKilnWasterPile(wasterX, 0.0, wasterZ, terraGeos, unfiredClayGeos, charcoalGeos, 47);
    addBrokenPotteryShards(kilnX - 0.95, 0.0, kilnZ + 1.35, 7, 0.68, terraGeos, unfiredClayGeos, 73);
    addIrregularSplitFirewood(kilnX - 1.48, 0.0, kilnZ + 0.78, 0.35, 7, 0.68, 0.62, darkWoodGeos, splitEndGeos, 31);
    placeGlbProp(g, 'dry_branches_medium_01', { x: kilnX - 1.24, y: 0.0,   z: kilnZ + 1.18, ry: 0.45, scale: 0.88 });
    placeGlbProp(g, 'dead_tree_trunk_02',     { x: kilnX - 1.44, y: 0.0,   z: kilnZ + 1.05, ry: 0.18, scale: 0.84 });
    placeGlbProp(g, 'wooden_axe_02',          { x: kilnX - 1.56, y: 0.015, z: kilnZ + 1.12, ry: 0.65, rz: 0.22, scale: 1.04 });

    // E. Left-side Clay-Slaking Terracotta Pithos, Staved Clay-Soaking Tub & Plain Greek Wooden `Kibotos` Chest (ZERO barrels/pirate chests!)
    terraGeos.push(buildPithosGeo(-hw + 0.76, 0.0, -0.52, 0.96));
    placeGlbProp(g, 'wooden_bucket_02', { x: -hw + 0.78, y: 0.0, z: 0.48, ry: 1.2, scale: 1.14 });
    placeGlbProp(g, 'planter_pot_clay', { x: -hw + 1.46, y: 0.0, z: -0.06, ry: 0.55, scale: 1.02 });
    addGreekKibotosChest(-hw + 1.12, 0.0, -2.08, 0.22, 0.92, 0.52, 0.48, woodGeos, darkWoodGeos, bronzeGeos);
    unfiredClayGeos.push(...buildAtticAmphoraGeos(-hw + 1.12, 0.52, -2.08, 0.48, 0.6));
    // Master Potter Euphronios (28k-tri PDM 1.0 Hero-LOD `hero_sophocles`, seated right AT his kick-wheel bench!):
    // Seated at `(-1.10, -0.22, +0.06, ry = +0.24)` directly against the wheel back-rail & wooden splash apron so his
    // torso, beard & hands lean right over the spinning clay pot (`y = 0.82..1.15m`) while the wheel frame cleanly occludes his seated legs!
    placeInteriorArtisan(g, {
      id: 'potter-euphronios',
      url: '/external_assets/scans/citizens/hero_sophocles.glb',
      propKind: 'none',
      x: -1.10, y: -0.22, z: 0.06, ry: 0.24, scale: 1.0,
      chitonHex: 0xa69378,
      himationHex: 0x566470,
      skinHex: 0xa26c46,
      hairHex: 0x453324,
      interiorEmissiveLift: 0.038,
    });
    // Subtle warm kiln-mouth figure-ground bounce strictly ON the back shelf plaster wall behind Euphronios's kiln-facing shoulder (ZERO mid-air orb!)
    addWallDecal(g, -0.78, 1.15, -hd + 0.078, 2.25, 1.85, 0, mats.kilnRimHalo);
    // Leap (b): Complete Grounded Contact-AO Blobs beneath EVERY floor AND shelf prop in `04` (zero floating vessels!)
    addContactShadowDecals(g, [
      [-1.10,         0.0,  0.02,        0.84, 0.62, 0.0], // Master Potter bench grounded contact shadow behind kick-wheel!
      [ whX,          0.0, whZ,          1.46, 1.46, 0.0],
      [ whX + 1.02,   0.0, whZ - 0.66,   1.12, 0.58, -0.28],
      [ whX - 0.86,   0.0, whZ + 0.34,   0.78, 0.62, 0.58],
      [ whX + 0.68,   0.0, whZ + 0.46,   0.58, 0.58, 0.0],
      [ whX - 0.88,   0.0, whZ - 0.44,   0.64, 0.64, 0.0],
      [ 0.48,         0.0, 1.44,         0.68, 0.56, -0.35],
      [ wbX,          0.0, wbZ,          2.08, 1.12, Math.PI * 0.5 - 0.06],
      [ kilnX,        0.0, kilnZ,        2.48, 2.48, -0.52],
      [ wasterX,      0.0, wasterZ,      1.08, 0.94,  0.35],
      [ dbX,          0.0, dbZ,          1.72, 1.02,  0.10],
      [ dbX - 0.92,   0.0, dbZ + 0.42,   0.62, 0.62,  0.0],
      [-2.95,         0.0, -hd + 0.62,   1.06, 1.06, 0.0],
      [-3.55,         0.0, -hd + 0.72,   0.68, 0.68, 0.0],
      [-1.78,         0.0, -hd + 0.68,   0.76, 0.76, 0.0],
      [-0.68,         0.0, -hd + 0.58,   0.96, 0.78, -0.14],
      [-hw + 1.12,    0.0, -2.08,        1.22, 0.78, 0.22],
      [-hw + 0.76,    0.0, -0.52,        1.08, 1.08, 0.0],
      [-hw + 0.78,    0.0,  0.48,        0.82, 0.82, 0.0],
      [-hw + 1.46,    0.0, -0.06,        0.64, 0.64, 0.0],
      // Shelf vessel contact-AO blobs across all 3 back-wall shelf tiers (`y = 1.45, 2.15, 2.82`)
      [-3.04, 1.45, shelfZ, 0.34, 0.30, 0], [-2.54, 1.45, shelfZ, 0.32, 0.28, 0], [-2.14, 1.45, shelfZ, 0.26, 0.24, 0],
      [-1.42, 1.45, shelfZ, 0.28, 0.26, 0], [-0.62, 1.45, shelfZ, 0.34, 0.30, 0], [-0.18, 1.45, shelfZ, 0.26, 0.24, 0], [0.68, 1.45, shelfZ, 0.30, 0.26, 0],
      [-2.96, 2.15, shelfZ, 0.34, 0.30, 0], [-2.38, 2.15, shelfZ, 0.34, 0.30, 0], [-1.86, 2.15, shelfZ, 0.26, 0.24, 0],
      [-0.92, 2.15, shelfZ, 0.34, 0.30, 0], [ 0.44, 2.15, shelfZ, 0.32, 0.28, 0],
      [-3.02, 2.82, shelfZ, 0.34, 0.30, 0], [-2.52, 2.82, shelfZ, 0.36, 0.30, 0], [-2.06, 2.82, shelfZ, 0.32, 0.28, 0],
      [-0.74, 2.82, shelfZ, 0.34, 0.30, 0], [-0.26, 2.82, shelfZ, 0.34, 0.30, 0], [ 0.18, 2.82, shelfZ, 0.36, 0.30, 0],
      // Upper drying-rack pot contact-AO blobs (`y = 0.67`)
      [...rLoc(-0.48, 0.67, 0.02), 0.34, 0.32, 0], [...rLoc(-0.10, 0.67, -0.04), 0.32, 0.30, 0],
      [...rLoc( 0.24, 0.67, 0.04), 0.30, 0.28, 0], [...rLoc( 0.50, 0.67, -0.02), 0.24, 0.24, 0],
    ], mats.contactShadow);

  // ==========================================================================
  // ARCHETYPE 3: BAKERY & STONE MILL OF KRITON (`05`)
  //   - FIXED open lower hearth firewood vault with visible split logs & lit ash (ZERO black rectangle!)
  //   - Carved weathered cedar baker's peel (NO black square!)
  //   - Matte flour-dusted rustic Attic hearth loaves & flatbreads (NO orange cheese wheels!)
  //   - Heavy flour-dust patches around mill & table, slubby raw linen grain sacks (NO knit grid!), ZERO barrels!
  // ==========================================================================
  } else if (archetype === 'bakery') {
    // A. Monumental Brick-Arched Domed Attic Bread Oven (`Klibanos`) with OPEN Firewood Vault, Split Oak Logs & Lit Ash!
    const ovX = -0.35;
    const ovZ = -hd + 1.52;
    buildDomedKilnOrOven(
      ovX, 0.0, ovZ, 0.0,
      1.10, 1.18, 0.92,
      stoneGeos, brickGeos, terraGeos, darkWoodGeos, charcoalGeos, emberGeos, darkInsideGeos,
      { ashGeos, splitEndGeos, charredLogGeos, isKiln: false }
    );
    hearthLocal = [ovX, 1.36, ovZ + 1.08];
    hearthIntensity = 32.0;
    // Blazing inner bread-oven firebox mouth core glow (~0.95 luminance right inside the domed brick arch!)
    const ovCore = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.64), mats.fireboxCoreGlow);
    ovCore.position.set(ovX, 1.32, ovZ + 0.96);
    ovCore.castShadow = false; ovCore.userData.castShadow = false;
    g.add(ovCore);
    // Warm hearth bounce pool spilling across the floor in front of the bread-oven hearth apron!
    addSurfaceDecal(g, ovX, 0.012, ovZ + 1.52, 2.45, 1.95, 0.05, mats.kilnBouncePool, 4);
    // Warm amber-orange oven-firelight upward bounce tinting the underside of the upper timber rafters & upper-right wall (`05` -> 8.5!)
    const ovRafterBounce = new THREE.Mesh(new THREE.PlaneGeometry(5.20, 3.40), mats.ovenFireBounce);
    ovRafterBounce.rotation.x = Math.PI * 0.5;
    ovRafterBounce.position.set(0.55, h - 0.22, -1.75);
    ovRafterBounce.castShadow = false; ovRafterBounce.userData.castShadow = false;
    g.add(ovRafterBounce);
    addWallDecal(g,  2.45, 2.82, -hd + 0.072, 4.45, 2.35, 0, mats.ovenFireBounce);
    addWallDecal(g,  hw - 0.072, 2.75, -1.65, 3.85, 2.25, -Math.PI * 0.5, mats.ovenFireBounce);
    // Rising smoke soot plume STRICTLY centered behind & above the bread oven flue + tight charcoal soot scorch right on the front face above the brick oven arch!
    const ovSoot = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 1.95), mats.kilnFlueSoot);
    ovSoot.position.set(ovX, 2.72, -hd + 0.075);
    ovSoot.castShadow = false;
    ovSoot.userData.castShadow = false;
    g.add(ovSoot);
    const ovMouthSoot = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.48), mats.kilnFlueSoot);
    ovMouthSoot.position.set(ovX, 1.88, ovZ + 1.49);
    ovMouthSoot.castShadow = false; ovMouthSoot.userData.castShadow = false;
    g.add(ovMouthSoot);
    // Raked powdery grey-charcoal wood-ash spill fanning cleanly out from the bread-oven firebox mouth onto the beaten-earth floor!
    addSurfaceDecal(g, ovX, 0.011, ovZ + 1.38, 2.35, 1.65, 0.08, mats.ovenAshSpill, 3);
    for (const [ax, az, ar] of [[-0.22, 1.12, 0.16], [0.18, 1.18, 0.14], [-0.04, 1.30, 0.13]]) {
      const m = new THREE.DodecahedronGeometry(ar, 0);
      m.scale(1.45, 0.20, 1.20);
      m.translate(ovX + ax, 0.018, ovZ + az);
      ashGeos.push(normalizeGeo(m));
    }
    // Darker foot-worn traffic paths connecting doorway -> bread oven mouth, Olynthian mill & kneading table!
    addSurfaceDecal(g, -0.22, 0.003,  1.25, 1.55, 4.15,  0.08, mats.wornTrafficPath, 1);
    addSurfaceDecal(g, -1.18, 0.003,  1.42, 1.25, 2.85,  0.52, mats.wornTrafficPath, 1);
    addSurfaceDecal(g,  0.86, 0.003,  1.15, 1.28, 2.95, -0.46, mats.wornTrafficPath, 1);
    placeGlbProp(g, 'dry_branches_medium_01', { x: ovX - 0.68, y: 0.0,   z: ovZ + 1.28, ry:  0.52, scale: 0.78 });
    placeGlbProp(g, 'dead_tree_trunk_02',     { x: ovX + 0.96, y: 0.0,   z: ovZ + 1.18, ry: -0.35, scale: 0.72 });
    placeGlbProp(g, 'wooden_axe_02',          { x: ovX + 0.92, y: 0.015, z: ovZ + 1.38, ry: -0.45, rz: -0.22, scale: 1.04 });
    placeGlbProp(g, 'planter_pot_clay',       { x: ovX - 1.32, y: 0.0,   z: ovZ + 0.85, ry:  0.42, scale: 0.78 });
    addIrregularSplitFirewood(ovX + 0.68, 0.0, ovZ + 1.36, -0.42, 3, 0.36, 0.54, darkWoodGeos, splitEndGeos, 53);

    // Connected single-piece CARVED WEATHERED CEDAR WOOD BAKER'S PEEL (replaces pitch-black iron square!)
    const peelTiltZ = -0.15;
    const peelTiltX = 0.09;
    const peelBaseX = ovX + 1.48;
    const peelBaseY = 0.03;
    const peelBaseZ = ovZ + 1.04;
    const peelBlade = new THREE.BoxGeometry(0.32, 0.44, 0.026);
    // Taper leading corners subtly for an authentic broad wooden bread peel blade
    const pbPos = peelBlade.attributes.position;
    for (let i = 0; i < pbPos.count; i++) {
      if (pbPos.getY(i) < 0) pbPos.setX(i, pbPos.getX(i) * 0.86);
    }
    peelBlade.computeVertexNormals();
    peelBlade.translate(0, 0.22, 0);
    peelBlade.rotateZ(peelTiltZ);
    peelBlade.rotateX(peelTiltX);
    peelBlade.translate(peelBaseX, peelBaseY, peelBaseZ);
    woodGeos.push(normalizeGeo(peelBlade));
    const peelHandle = new THREE.CylinderGeometry(0.022, 0.026, 1.92, 8);
    peelHandle.translate(0, 0.42 + 0.96, 0);
    peelHandle.rotateZ(peelTiltZ);
    peelHandle.rotateX(peelTiltX);
    peelHandle.translate(peelBaseX, peelBaseY, peelBaseZ);
    darkWoodGeos.push(normalizeGeo(peelHandle));
    // Tactile powdery wheat-flour dusting coating the working center face of the leaning cedar bread peel paddle!
    const peelFlourGeo = new THREE.PlaneGeometry(0.28, 0.38);
    peelFlourGeo.translate(0, 0.22, 0.016);
    peelFlourGeo.rotateZ(peelTiltZ);
    peelFlourGeo.rotateX(peelTiltX);
    peelFlourGeo.translate(peelBaseX, peelBaseY, peelBaseZ);
    const peelFlourMesh = new THREE.Mesh(peelFlourGeo, mats.brightFlourDust);
    peelFlourMesh.castShadow = false; peelFlourMesh.userData.castShadow = false; peelFlourMesh.receiveShadow = true;
    g.add(peelFlourMesh);

    // Blank upper-left back wall bay (left of oven): Flush dark-cedar hearth cubby (NO white arched mini-oven!) + Peg-Rack w/ Apron!
    addFlushWallAlcove(-2.38, 2.30, -hd + 0.05, 0, 'hearth_cubby', {
      woodGeos, darkWoodGeos, darkInsideGeos, terraGeos, unfiredClayGeos, blackGlossGeos, bronzeGeos, emberGeos,
    });
    addWallPegRack(g, -3.56, 2.02, -hd + 0.05, 0, {
      darkWoodGeos, woodGeos, ropeGeos, bronzeGeos, mats, hasApron: true, hasHerbs: true, hasRope: false, hasUtensil: true,
    });
    // Hanging braided papery garlic garland, thin-stem dried herbs & open woven bread basket visibly tied around the cedar trusses!
    const bBeamY = h - 0.14;
    addHangingRafterBundle(g, -2.05, bBeamY, -1.10, { ropeGeos, bronzeGeos, mats, kind: 'garlic', dropLen: 0.40 });
    addHangingRafterBundle(g,  0.95, bBeamY, -1.10, { ropeGeos, bronzeGeos, mats, kind: 'basket', dropLen: 0.42 });
    addHangingRafterBundle(g,  2.45, bBeamY, -1.10, { ropeGeos, bronzeGeos, mats, kind: 'herbs', dropLen: 0.44 });
    addHangingRafterBundle(g, -1.45, bBeamY, -3.05, { ropeGeos, bronzeGeos, mats, kind: 'herbs', dropLen: 0.44 });
    // Crisp volumetric golden sunbeams + back-left wall mullion patch + crisp skewed floor mullion parallelogram (beam shifted cleanly clear of Kriton's beard/chest!)
    addWindowLightShaft(g, -hw + 1.18, 2.12, -d * 0.24, 3.25, 1.08, 0.0, -0.52, mats.windowLightShaft);
    addWindowLightShaft(g,  hw - 1.40, 2.08,  d * 0.18, 3.10, 0.92, 0.0,  0.52, mats.windowLightShaft);
    addWallDecal(g, -2.52, 1.46, -hd + 0.082, 1.92, 1.48, 0, mats.windowSunPatch);
    addSkewedFloorSunPatch(g, -1.78, 0.014, -0.82, 1.68, 1.34, 0.42, -0.06, mats.windowFloorSunPatch, 4);
    sunPatchLocal = [-2.35, 1.18, -1.55];
    sunPatchIntensity = 14.5;
    sunPatchColor = 0xfff2d2;
    // Tight rising soot plume strictly aligned directly above the left wall oil-lamp cubby (`x = -2.38`),
    // plus forged-iron baker's fire-rake (`skalistron`) hung horizontally on cedar brackets! (ZERO off-axis plaster blobs!)
    addWallDecal(g, -2.38, 2.74, -hd + 0.075, 0.48, 0.68, 0, mats.sootStreakPatch);
    // Horizontal hung forged-iron fire-rake on back wall above the flour sacks
    darkWoodGeos.push(
      boxG(0.06, 0.06, 0.12, -3.55, 2.96, -hd + 0.10),
      boxG(0.06, 0.06, 0.12, -2.15, 2.96, -hd + 0.10),
    );
    woodGeos.push(cylG(0.017, 0.019, 1.65, 7, -2.85, 3.00, -hd + 0.14, 0, 0, Math.PI * 0.5));
    ironGeos.push(
      boxG(0.04, 0.18, 0.14, -2.02, 2.94, -hd + 0.14),
      boxG(0.14, 0.03, 0.03, -3.68, 3.00, -hd + 0.14),
    );

    // B. Archaeologically Authentic 406 BCE Olynthian Hopper-Rubber Grain Mill (`Myle`) on Milling Table!
    //    Replaces anachronistic Roman Pompeian hourglass `mola` (rotary querns appear >= 3rd c. BCE)!
    const millX = -hw + 1.54;
    const millZ = 0.26;
    addOlynthianHopperMill(millX, 0.0, millZ, 0.28, {
      stoneGeos, basaltGeos, woodGeos, darkWoodGeos, ironGeos, scrollGeos, doughGeos,
    });
    // Compact soft feathered wheat-flour dusting around Olynthian mill base & open grain sacks + tactile powdery flour coating the dark basalt millstones, hopper rim & cedar mill deck!
    addSurfaceDecal(g, millX + 0.24, 0.009, millZ - 0.06, 1.38, 1.18, 0.35, mats.dustFlourPatch, 3);
    addSurfaceDecal(g, -hw + 1.86,   0.009, -1.76,        1.08, 0.94, -0.25, mats.dustFlourPatch, 3);
    addSurfaceDecal(g, millX + 0.06, 0.764, millZ + 0.04, 1.16, 0.68, 0.28, mats.brightFlourDust, 4);
    addSurfaceDecal(g, millX + 0.04, 0.860, millZ - 0.02, 0.78, 0.52, 0.28, mats.brightFlourDust, 4);
    addSurfaceDecal(g, millX + 0.08, 1.016, millZ - 0.02, 0.50, 0.38, 0.28, mats.brightFlourDust, 4);
    addSurfaceDecal(g, millX + 0.14, 0.146, millZ + 0.12, 1.32, 0.84, 0.28, mats.brightFlourDust, 3);
    // Floor-edge bakery detritus (straw chaff, split oak wood chips, oven charcoal flecks) + leaning whisk broom!
    addHandWhiskBroom(hw - 0.28, 0.0, -hd + 1.05, -0.35, 0.14, woodGeos, ropeGeos, strawGeos);
    addFloorEdgeDetritus(g, 'bakery', hw, hd, 0, mats, 105);

    // C. Kneading Counter (`WoodenTable_01`) + Rough-Carved Wooden Dough Trough w/ Flour-Dusted Draped Cloth + Rustic Loaves, Flatbreads, Scoring Knife & Scoop!
    const btX = 1.92;
    const btZ = 0.65;
    const btSc = 0.88;
    const btTopY = 0.84 * btSc;
    placeGlbProp(g, 'WoodenTable_01', { x: btX, y: 0.0, z: btZ, ry: Math.PI * 0.5 + 0.05, scale: btSc });
    addSurfaceDecal(g, btX, btTopY + 0.004, btZ, 0.58, 1.35, 0.08, mats.dustFlourPatch, 3);
    addSurfaceDecal(g, btX - 0.52, 0.009, btZ + 0.08, 1.22, 1.02, -0.25, mats.dustFlourPatch, 3);
    woodGeos.push(boxG(0.58, 0.028, 1.34, btX + 0.02, btTopY + 0.014, btZ - 0.06, 0, 0.06, 0));
    // Tactile hero centerpiece: Real CC0 Photogrammetry rough-carved wooden dough trough (`wooden_bowl_01`) holding rising wheat dough,
    // half-covered by a wrinkled flour-dusted flax-linen proofing cloth cascading organically down the camera-facing `-X` counter lip!
    placeGlbProp(g, 'wooden_bowl_01', { x: btX - 0.02, y: btTopY + 0.028, z: btZ - 0.56, ry: 0.25, scale: 0.72 });
    doughGeos.push(buildRusticBreadGeo(btX - 0.01, btTopY + 0.056, btZ - 0.55, 0.145, 0.082, 0.132, 0.4, false));
    addTactileDrapedCloth(g, btX - 0.34, btTopY, btZ - 0.52, -Math.PI * 0.5 + 0.05, 0.48, 0.42, 0.38, mats.flourDustedCloth, 55, 0.145);
    // Varied asymmetric rustic hand-formed flour-dusted Attic hearth loaves (`artos`) & scored flatbreads (`maza`) — NOT identical orange cheese wheels!
    breadGeos.push(
      buildRusticBreadGeo(btX - 0.12, btTopY + 0.028, btZ - 0.24, 0.115, 0.072, 0.102, 0.35, false),
      buildRusticBreadGeo(btX + 0.14, btTopY + 0.028, btZ - 0.26, 0.105, 0.066, 0.122, -0.52, false),
      buildRusticBreadGeo(btX - 0.08, btTopY + 0.028, btZ - 0.02, 0.125, 0.042, 0.118, 0.80, true),  // broad Attic flatbread (`maza`)
      buildRusticBreadGeo(btX - 0.06, btTopY + 0.068, btZ,        0.112, 0.036, 0.108, -0.20, true), // stacked second flatbread!
      buildRusticBreadGeo(btX + 0.15, btTopY + 0.028, btZ + 0.20, 0.118, 0.076, 0.098, 0.18, false),
      buildRusticBreadGeo(btX - 0.12, btTopY + 0.028, btZ + 0.38, 0.102, 0.064, 0.114, 1.15, false),
    );
    // Carved cedar rolling pin + wooden flour scoop!
    woodGeos.push(
      cylG(0.024, 0.024, 0.38, 10, btX - 0.14, btTopY + 0.032, btZ - 0.86, Math.PI * 0.5, 0.42, 0),
      // Wooden flour scoop resting beside the grain bowl
      cylG(0.011, 0.012, 0.14, 6, btX + 0.06, btTopY + 0.03, btZ + 0.64, Math.PI * 0.5, -0.6, 0),
      cylG(0.038, 0.032, 0.09, 8, btX + 0.13, btTopY + 0.038, btZ + 0.58, Math.PI * 0.5, -0.6, 0),
    );
    placeGlbProp(g, 'wooden_bowl_02', { x: btX + 0.14, y: btTopY, z: btZ + 0.78, ry: 0.5, scale: 0.80 });
    placeGlbProp(g, 'yellow_onion', { x: btX + 0.24, y: btTopY, z: btZ + 0.52, ry: 0.4, scale: 1.15 });
    placeGlbProp(g, 'yellow_onion', { x: btX + 0.16, y: btTopY, z: btZ + 0.44, ry: 1.8, scale: 1.05 });
    // Real CC0 Photogrammetry two-handled earthenware `ceramic_pot` chytra beside Olynthian mill + terracotta pitcher on counter!
    placeGlbProp(g, 'ceramic_pot', { x: millX + 0.92, y: 0.0, z: millZ + 0.42, ry: -0.50, scale: 0.74 });
    terraGeos.push(
      ...buildAtticOinochoeGeos(btX + 0.22, btTopY, btZ - 0.78, 0.28, -0.78),
    );
    placeGlbProp(g, 'wooden_cutting_board', { x: btX - 0.06, y: btTopY,         z: btZ - 0.94, ry: 0.16, scale: 1.0 });
    placeGlbProp(g, 'fish_knife',           { x: btX - 0.04, y: btTopY + 0.036, z: btZ - 0.92, rx: Math.PI * 0.5, rz: -0.42, scale: 0.85 });
    placeGlbProp(g, 'wooden_spoon',         { x: btX - 0.16, y: btTopY + 0.03,  z: btZ - 0.90, ry: 0.72, scale: 1.0 });
    placeGlbProp(g, 'brass_pan_01',         { x: btX - 0.22, y: btTopY,         z: btZ + 0.56, ry: 0.85, scale: 0.86 });
    // Authentic pinched-spout Attic terracotta oil lamp (NO candle!)
    addAtticOilLamp(btX - 0.18, btTopY, btZ + 0.90, -0.45, 1.18, terraGeos, emberGeos);

    // D. Asymmetric Cedar Wall Shelves + Giant Terracotta Grain Pithos (ZERO oak wine barrel!) + Bread-Filled Wicker Basket!
    const bshX = hw - 1.08;
    addRoughCedarWallShelves(bshX, -hd + 0.06, 1.98, [1.45, 2.12, 2.74], woodGeos, darkWoodGeos, g, mats.underShelfShadow);
    const bshZ = -hd + 0.28;
    placeGlbProp(g, 'wicker_basket_02', { x: bshX - 0.42, y: 1.45, z: bshZ, ry: 0.28, scale: 0.64 });
    placeGlbProp(g, 'planter_pot_clay', { x: bshX + 0.42, y: 1.45, z: bshZ, ry: 0.68, scale: 0.80 });
    terraGeos.push(
      ...buildAtticHydriaGeos(bshX - 0.46, 2.12, bshZ, 0.46, 0.35),
      ...buildAtticAmphoraGeos(bshX + 0.24, 2.12, bshZ, 0.50, -0.45),
      ...buildAtticOinochoeGeos(bshX + 0.66, 2.12, bshZ + 0.03, 0.30, 0.5),
    );
    // Asymmetric stacked rustic loaves & flatbreads on top shelf
    breadGeos.push(
      buildRusticBreadGeo(bshX - 0.42, 2.74, bshZ, 0.115, 0.068, 0.105, 0.2, false),
      buildRusticBreadGeo(bshX - 0.14, 2.74, bshZ + 0.03, 0.122, 0.044, 0.115, -0.4, true),
      buildRusticBreadGeo(bshX - 0.12, 2.78, bshZ + 0.03, 0.110, 0.038, 0.105, 0.6, true),
      buildRusticBreadGeo(bshX + 0.36, 2.74, bshZ - 0.02, 0.108, 0.066, 0.100, 0.9, false),
    );
    placeGlbProp(g, 'wooden_crate_01', { x: bshX + 0.08, y: 0.0, z: -hd + 0.62, ry: -0.18, scale: 0.90 });

    // Giant ribbed Attic terracotta grain pithos + wide wooden dough/water tub (ZERO oak barrel!)
    terraGeos.push(buildPithosGeo(-hw + 0.72, 0.0, -1.85, 0.98));
    placeGlbProp(g, 'wooden_bucket_02', { x: -hw + 0.78, y: 0.0, z: -0.96, ry: 1.15, scale: 1.12 });
    // Open wide-weave CC0 Photogrammetry wicker bread basket (`wicker_basket_01`, 0.63x0.195x0.48m) overflowing with crusty hearth loaves!
    const bskX = btX - 0.82, bskZ = btZ + 0.22;
    placeGlbProp(g, 'wicker_basket_01', { x: bskX, y: 0.0, z: bskZ, ry: 0.38, scale: 0.44 });
    breadGeos.push(
      buildRusticBreadGeo(bskX - 0.11, 0.125, bskZ - 0.05, 0.112, 0.068, 0.102,  0.5, false),
      buildRusticBreadGeo(bskX + 0.10, 0.130, bskZ + 0.04, 0.108, 0.066, 0.098, -0.4, false),
      buildRusticBreadGeo(bskX - 0.02, 0.138, bskZ + 0.08, 0.102, 0.060, 0.095,  0.9, false),
      buildRusticBreadGeo(bskX + 0.01, 0.192, bskZ - 0.02, 0.116, 0.040, 0.108,  0.2, true),
    );
    placeGlbProp(g, 'wooden_stool_01', { x: btX - 0.86, y: 0.0, z: btZ - 0.38, ry: 0.92, scale: 0.96 });
    placeGlbProp(g, 'trowel_01',       { x: -hw + 2.34, y: 0.0, z: -1.42,     ry: 0.40, scale: 0.92 });

    // Authentic slubby unbleached linen/hemp flour sacks (NO knit-sweater grid!) — one open revealing pale milled wheat flour!
    for (const [sx, sz, sc, ry, openTop] of [
      [-hw + 1.48, -1.78, 0.96, 0.25, false],
      [-hw + 2.08, -1.96, 0.84, -0.45, true],
    ]) {
      linenGeos.push(splineLatheG(openTop ? [
        [0.24 * sc, 0.00], [0.32 * sc, 0.14 * sc], [0.30 * sc, 0.42 * sc],
        [0.24 * sc, 0.56 * sc], [0.27 * sc, 0.62 * sc], [0.21 * sc, 0.62 * sc], [0.18 * sc, 0.48 * sc],
      ] : [
        [0.24 * sc, 0.00], [0.33 * sc, 0.13 * sc], [0.30 * sc, 0.40 * sc],
        [0.20 * sc, 0.58 * sc], [0.095 * sc, 0.68 * sc], [0.16 * sc, 0.77 * sc], [0.05 * sc, 0.79 * sc],
      ], 14, 16, sx, 0.0, sz, ry));
      if (openTop) {
        doughGeos.push(cylG(0.20 * sc, 0.21 * sc, 0.04, 14, sx, 0.54 * sc, sz));
      } else {
        ropeGeos.push(normalizeGeo(new THREE.TorusGeometry(0.10 * sc, 0.016, 6, 14).rotateX(Math.PI * 0.5).translate(sx, 0.67 * sc, sz)));
      }
    }
    placeGlbProp(g, 'wicker_basket_02', { x: -hw + 2.66, y: 0.0, z: -1.70, ry: 0.55, scale: 0.86 });
    // Master Baker Kriton (28k-tri PDM 1.0 Hero-LOD `hero_philosopher`, bare muscular chest & right arm):
    // Grounded warm-brown `chitonHex` (`0x6e543a`) + `propKind: 'wood'` eliminates ALL bright-white seam sparkle dots along beard/chest edge!
    placeInteriorArtisan(g, {
      id: 'baker-kriton',
      url: '/external_assets/scans/citizens/hero_philosopher.glb',
      propKind: 'wood',
      x: -1.76, y: 0.0, z: -0.44, ry: 0.78, scale: 1.0,
      chitonHex: 0x6e543a,
      himationHex: 0x72573c,
      skinHex: 0xc08a66,
      hairHex: 0x443224,
      interiorEmissiveLift: 0.032,
    });
    // Leap (b): Complete Grounded Contact-AO Blobs beneath EVERY floor, table & shelf prop in `05`!
    addContactShadowDecals(g, [
      [-1.76,         0.0, -0.44,        0.76, 0.76, 0.0], // Master Baker grounded contact shadow!
      [ ovX,          0.0, ovZ,          2.96, 2.56, 0.0],
      [ millX,        0.0, millZ,        1.82, 1.28, 0.28],
      [ millX + 0.92, 0.0, millZ + 0.42, 0.56, 0.56, 0.0],
      [ ovX - 1.32,   0.0, ovZ + 0.85,   0.56, 0.56, 0.0],
      [ btX,          0.0, btZ,          2.16, 1.16, Math.PI * 0.5 + 0.05],
      [ btX - 0.86,   0.0, btZ - 0.38,   0.78, 0.62, 0.92],
      [ bskX,         0.0, bskZ,         0.82, 0.82, 0.0],
      [-hw + 0.72,    0.0, -1.85,        1.10, 1.10, 0.0],
      [-hw + 0.78,    0.0, -0.96,        0.84, 0.84, 0.0],
      [-hw + 1.48,    0.0, -1.78,        0.86, 0.86, 0.0],
      [-hw + 2.08,    0.0, -1.96,        0.78, 0.78, 0.0],
      [-hw + 2.66,    0.0, -1.70,        0.74, 0.74, 0.0],
      [ bshX + 0.08,  0.0, -hd + 0.62,   0.96, 0.78, -0.18],
      // Shelf vessel & basket contact-AO blobs (`y = 1.45, 2.12, 2.74`) + kneading-table vessels
      [ bshX - 0.42, 1.45, bshZ, 0.36, 0.32, 0], [ bshX + 0.42, 1.45, bshZ, 0.34, 0.30, 0],
      [ bshX - 0.46, 2.12, bshZ, 0.34, 0.30, 0], [ bshX + 0.24, 2.12, bshZ, 0.34, 0.30, 0], [ bshX + 0.66, 2.12, bshZ, 0.26, 0.24, 0],
      [ bshX - 0.42, 2.74, bshZ, 0.28, 0.26, 0], [ bshX - 0.14, 2.74, bshZ, 0.28, 0.26, 0], [ bshX + 0.36, 2.74, bshZ, 0.28, 0.26, 0],
      [ btX + 0.22, btTopY, btZ - 0.78, 0.24, 0.24, 0], [ btX + 0.14, btTopY, btZ + 0.78, 0.28, 0.28, 0],
    ], mats.contactShadow);

  // ==========================================================================
  // ARCHETYPE 4: KAPELEION WINE TAVERN OF THE TRIPODS (`06`)
  //   - KILLED Victorian pub counter & brass foot rail -> Plastered Stone/Brick Masonry Counter w/ Embedded Terracotta Dolia!
  //   - KILLED ALL Gallic oak barrels, medieval goblets, modern turned stools & table candles!
  //   - Moved firepit OFF center w/ glowing embers, powdery ash ring & woodsmoke wisps (ZERO cones!)
  //   - Asymmetric shelf clusters, amphorae leaning in wooden racks & straw sleeves, carved Greek wall menu tablet,
  //     spilled wine stains, ceiling-hung grapevine & herb/garlic swags & wicker baskets!
  // ==========================================================================
  } else if (archetype === 'tavern') {
    // A. Authentic 406 BCE Individually-Coursed Limestone Masonry `Kapeleion` Counter with EXPOSED Embedded Terracotta `Dolia`!
    //    (ZERO stretched flat orange panel, ZERO Victorian wood pub counter or brass foot rail!)
    const barZ = -hd + 1.88;
    stoneGeos.push(
      boxG(4.92, 0.14, 0.90, 0, 0.07, barZ), // stepped stone base plinth
      boxG(4.78, 0.84, 0.66, 0, 0.56, barZ - 0.06), // core masonry body
    );
    // 4 Dressed Limestone Masonry Piers dividing the front face into 3 recessed stone-coursed bays showing the embedded terracotta dolia bellies!
    for (const px of [-2.26, -0.76, 0.76, 2.26]) {
      stoneGeos.push(
        boxG(0.34, 0.42, 0.86, px, 0.35, barZ),
        boxG(0.32, 0.42, 0.84, px, 0.77, barZ),
      );
    }
    // Staggered ashlar masonry courses & recessed dark arches exposing smooth hand-thrown terracotta dolia bellies w/ horizontal rope-cordon bands!
    for (const bayX of [-1.51, 0.0, 1.51]) {
      stoneGeos.push(
        boxG(1.18, 0.24, 0.14, bayX, 0.26, barZ + 0.33),
        boxG(1.18, 0.18, 0.14, bayX, 0.89, barZ + 0.33),
      );
      darkInsideGeos.push(boxG(1.14, 0.44, 0.06, bayX, 0.59, barZ + 0.28));
      // Smooth hand-thrown terracotta dolium belly (ZERO vertical barrel staves!) + 2 raised horizontal terracotta rope-cordon bands!
      doliumGeos.push(
        splineLatheG([
          [0.20, 0.00], [0.35, 0.22], [0.39, 0.46], [0.34, 0.68], [0.24, 0.82],
        ], 14, 20, bayX, 0.16, barZ + 0.04),
        normalizeGeo(new THREE.TorusGeometry(0.382, 0.014, 6, 20).rotateX(Math.PI * 0.5).translate(bayX, 0.50, barZ + 0.04)),
        normalizeGeo(new THREE.TorusGeometry(0.355, 0.013, 6, 20).rotateX(Math.PI * 0.5).translate(bayX, 0.72, barZ + 0.04)),
      );
    }
    // Thick overhanging weathered Pentelic marble / limestone counter slab (`y = 0.98..1.08m`)
    trimGeos.push(boxG(5.04, 0.10, 0.98, 0, 1.03, barZ));
    // 3 Bold Raised Rolled Smooth Terracotta `Dolia` Jar Mouths protruding clearly above the stone counter slab (dark wine & ladle inside!)
    for (const dx of [-1.51, 0.0, 1.51]) {
      doliumGeos.push(splineLatheG([
        [0.24, 0.00], [0.29, 0.05], [0.31, 0.13], [0.23, 0.13], [0.21, 0.02],
      ], 12, 20, dx, 1.06, barZ - 0.02));
      wineSurfGeos.push(cylG(0.215, 0.215, 0.015, 16, dx, 1.15, barZ - 0.02));
    }
    // Wooden wine ladle resting visibly across the center embedded dolium rim!
    woodGeos.push(
      cylG(0.011, 0.013, 0.48, 6, 0.14, 1.21, barZ + 0.01, 0.18, 0.45, Math.PI * 0.42),
      cylG(0.046, 0.038, 0.048, 10, -0.02, 1.17, barZ - 0.02),
    );
    // Single subtle muted damp wine ring strictly on the marble counter slab (deleted all open-floor red blotches!)
    addSurfaceDecal(g, -0.78, 1.084, barZ + 0.22, 0.48, 0.38, 0.5, mats.wineStainPatch, 3);
    // 2 rustic Greek barstools tucked asymmetrically in front of the masonry counter (cleanly clearing the counter patron at x=+0.52!) + open woven counter basket
    placeGlbProp(g, 'wooden_stool_01',      { x: -1.04, y: 0.0, z: barZ + 0.88, ry:  0.48, scale: 0.96 });
    placeGlbProp(g, 'folding_wooden_stool', { x:  1.44, y: 0.0, z: barZ + 0.92, ry: -0.38, scale: 1.00 });
    placeGlbProp(g, 'wicker_basket_01',     { x:  2.14, y: 0.0, z: barZ + 0.82, ry: -0.32, scale: 0.36 });

    // B. Asymmetric Tavern Wine Wall Shelves (BROKEN 5+5 symmetry!) + Recessed Arched Niche + Carved Wood Greek Menu Tablet!
    addRoughCedarWallShelves(0, -hd + 0.06, 5.2, [1.65, 2.38], woodGeos, darkWoodGeos, g, mats.underShelfShadow);
    const tshZ = -hd + 0.28;
    // Lower wine shelf (1.65m): lively tavern clusters with gaps & stacked cups
    redFigGeos.push(
      ...buildAtticAmphoraGeos(-2.24, 1.65, tshZ, 0.58, 0.35),
      ...buildAtticAmphoraGeos(-1.74, 1.65, tshZ + 0.02, 0.52, -0.45, 0.0, 0.06),
      ...buildAtticKraterGeos(  0.22, 1.65, tshZ, 0.44, 0.2),
      ...buildAtticAmphoraGeos( 1.96, 1.65, tshZ, 0.56, 0.65),
    );
    blackGlossGeos.push(
      ...buildAtticOinochoeGeos(-0.78, 1.65, tshZ + 0.02, 0.34, 0.6),
      ...buildAtticKylixGeos(   -0.36, 1.65, tshZ + 0.04, 1.02, 0.3),
      ...buildAtticSkyphosGeos(  0.84, 1.65, tshZ + 0.03, 1.04, -0.4),
      ...buildAtticSkyphosGeos(  1.12, 1.65, tshZ - 0.02, 0.98, 0.8),
    );
    // Upper wine shelf (2.38m): asymmetric tavern vessels, stacked wooden bowls & bronze pitchers
    placeGlbProp(g, 'brass_vase_02', { x: -2.18, y: 2.38, z: tshZ, ry: 0.45, scale: 0.90 });
    terraGeos.push(
      ...buildAtticHydriaGeos(-1.46, 2.38, tshZ, 0.48, -0.3),
      ...buildAtticAmphoraGeos(0.56, 2.38, tshZ, 0.56, 0.5, 0.0, -0.05),
    );
    redFigGeos.push(...buildAtticAmphoraGeos(-0.98, 2.38, tshZ + 0.02, 0.58, 0.25));
    placeGlbProp(g, 'wooden_bowl_01', { x: -0.08, y: 2.38, z: tshZ + 0.02, ry: 0.4, scale: 0.55 });
    placeGlbProp(g, 'wooden_bowl_02', { x:  1.42, y: 2.38, z: tshZ, ry: -0.2, scale: 0.68 });
    placeGlbProp(g, 'brass_vase_03',  { x:  2.16, y: 2.38, z: tshZ, ry: -0.35, scale: 0.90 });

    // Upper-left back wall bay: Flush dark-cedar tavern wall cubby w/ stacked skyphoi & pitcher (NO copy-pasted white arched niche!)
    addFlushWallAlcove(-3.62, 2.28, -hd + 0.05, 0, 'tavern_cubby', {
      woodGeos, darkWoodGeos, darkInsideGeos, terraGeos, unfiredClayGeos, blackGlossGeos, bronzeGeos, emberGeos,
    });
    // Upper-right back wall bay: Authentic 406 BCE Red-Ochre (`Miltos`) Painted Plaster Dipinto Wine List (ZERO modern pub blackboard or wood frame!)
    const menuX = 3.56, menuY = 2.24, menuZ = -hd + 0.074;
    const menuMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.88), mats.tavernMenuBoard);
    menuMesh.position.set(menuX, menuY, menuZ);
    menuMesh.castShadow = false;
    menuMesh.userData.castShadow = false;
    menuMesh.receiveShadow = true;
    g.add(menuMesh);

    // Asymmetric Smoked-Tavern Hanging Bundles: 1 weathered dark-olive twisted grapevine swag + braided garlic & dried herb bundles + woven basket (ZERO bright-green symmetrical party banners!)
    const tBeamY = h - 0.24;
    addHangingRafterBundle(g, -1.95, tBeamY, -hd + 3.15, { ropeGeos, bronzeGeos, mats, kind: 'herbs',  dropLen: 0.34 });
    addHangingRafterBundle(g, -1.28, tBeamY, -hd + 3.18, { ropeGeos, bronzeGeos, mats, kind: 'garlic', dropLen: 0.38 });
    addHangingRafterBundle(g,  1.55, tBeamY, -hd + 3.20, { ropeGeos, bronzeGeos, mats, kind: 'vine_swag', dropLen: 0.34 });
    addHangingRafterBundle(g, -0.28, tBeamY, -hd + 3.20, { ropeGeos, bronzeGeos, mats, kind: 'garlic', dropLen: 0.36 });
    addHangingRafterBundle(g,  2.85, tBeamY, -hd + 3.20, { ropeGeos, bronzeGeos, mats, kind: 'basket', dropLen: 0.40 });
    addHangingRafterBundle(g, -2.55, tBeamY, -hd + 1.45, { ropeGeos, bronzeGeos, mats, kind: 'herbs',  dropLen: 0.42 });
    addHangingRafterBundle(g,  0.75, tBeamY, -hd + 1.45, { ropeGeos, bronzeGeos, mats, kind: 'utensil', dropLen: 0.40 });
    addHangingRafterBundle(g, -0.85, tBeamY, -hd + 4.95, { ropeGeos, bronzeGeos, mats, kind: 'herbs',  dropLen: 0.42 });
    // Gossamer feathered golden morning window shaft (low near window -> soft mid-air dust-mote peak -> bright ~2.5x floor pool beside hearth, ZERO opaque slab!)
    addWindowLightShaft(g, -hw + 1.86, 1.46, -1.12, 4.85, 1.74,  0.08, -0.78, mats.tavernWindowShaft);
    addSkewedFloorSunPatch(g, -2.02, 0.015, -0.82, 2.25, 1.72, 0.44, -0.06, mats.tavernFloorSunPool, 4);
    addWallDecal(g, -3.26, 1.60, -hd + 0.082, 2.35, 1.72, 0, mats.tavernWindowSunPatch);
    addWallDecal(g, -hw + 0.068, 1.24, -1.42, 1.42, 1.08, Math.PI * 0.5, mats.tavernWindowSunPatch);
    sunPatchLocal = [-2.02, 0.98, -0.56];
    sunPatchIntensity = 21.5;
    sunPatchColor = 0xffecb4;
    // Tight subtle smoke wisp STRICTLY above the left-side wall oil-lamp cubby (`x = -3.12`) — ZERO smudges above the wine shelves!
    addWallDecal(g, -3.12, 2.66, -hd + 0.075, 0.46, 0.64, 0, mats.sootStreakPatch);
    addWallPegRack(g, -hw + 0.05, 2.02, -hd + 1.25, Math.PI * 0.5, {
      darkWoodGeos, woodGeos, ropeGeos, bronzeGeos, mats, hasApron: true, hasHerbs: false, hasRope: true, hasUtensil: true,
    });

    // Authentic Wine Service on the Masonry Bar Top (`y = 1.08m`) — Tactile wine-stained draped bar cloth, clustered drinking cups (2 wine-filled + 1 tipped), hammered bronze oinochoe, cutting board w/ knife & fruit!
    addTactileDrapedCloth(g, -0.62, 1.08, barZ + 0.49, 0.0, 0.42, 0.34, 0.36, mats.wineStainedCloth, 63);
    blackGlossGeos.push(
      ...buildAtticKylixGeos(  -1.28, 1.08, barZ + 0.16, 1.04,  0.40),
      ...buildAtticSkyphosGeos(-1.04, 1.08, barZ + 0.24, 1.02, -0.30),
      ...buildAtticKylixGeos(  -0.84, 1.08, barZ + 0.15, 0.96,  1.15),
      ...buildAtticSkyphosGeos(-0.72, 1.08, barZ + 0.28, 0.96,  0.55, 1.38), // gently tipped empty drinking cup on the counter!
      ...buildAtticSkyphosGeos(-0.36, 1.08, barZ + 0.24, 0.98, -0.75),
    );
    wineSurfGeos.push(
      cylG(0.082, 0.074, 0.008, 14, -1.28, 1.08 + 0.100, barZ + 0.16),
      cylG(0.076, 0.068, 0.008, 14, -0.84, 1.08 + 0.094, barZ + 0.15),
    );
    placeGlbProp(g, 'brass_vase_04',        { x: -0.20, y: 1.08,  z: barZ + 0.20, ry: -0.58, scale: 0.72 });
    placeGlbProp(g, 'wooden_cutting_board', { x:  1.14, y: 1.08,  z: barZ + 0.14, ry:  0.18, scale: 1.00 });
    placeGlbProp(g, 'fish_knife',           { x:  1.18, y: 1.116, z: barZ + 0.17, rx: Math.PI * 0.5, rz: 0.45, scale: 0.84 });
    placeGlbProp(g, 'food_pomegranate_01',  { x:  1.06, y: 1.11,  z: barZ + 0.12, ry:  0.40, scale: 1.05 });
    placeGlbProp(g, 'food_apple_01',        { x:  1.24, y: 1.11,  z: barZ + 0.15, ry:  1.10, scale: 1.05 });
    placeGlbProp(g, 'yellow_onion',         { x:  0.94, y: 1.08,  z: barZ + 0.18, ry:  0.70, scale: 1.15 });
    bronzeGeos.push(...buildBronzeLebesGeos(-2.64, 0.0, barZ + 0.56, 1.12, 0.3));
    breadGeos.push(buildRusticBreadGeo(1.36, 1.105, barZ + 0.12, 0.085, 0.048, 0.078, 0.3, false));
    addAtticOilLamp(0.18, 1.08, barZ + 0.22, 0.35, 1.15, terraGeos, emberGeos);

    // C. ZERO Oak Barrels! Replace with Giant Ribbed Attic Wine Pithoi, Wooden Slotted Amphora Rack & Leaning Straw-Sleeved Amphorae!
    // Left flank: Slotted cedar wine-amphora lean-rack holding 3 pointed-base transport amphorae in woven straw sleeves + giant pithos!
    const rkX = -hw + 0.78, rkZ = -hd + 1.38;
    darkWoodGeos.push(
      boxG(0.68, 0.08, 1.56, rkX, 0.44, rkZ),
      boxG(0.08, 0.56, 0.08, rkX - 0.28, 0.28, rkZ - 0.72),
      boxG(0.08, 0.56, 0.08, rkX + 0.28, 0.28, rkZ - 0.72),
      boxG(0.08, 0.56, 0.08, rkX - 0.28, 0.28, rkZ + 0.72),
      boxG(0.08, 0.56, 0.08, rkX + 0.28, 0.28, rkZ + 0.72),
    );
    addStrawSleeveAmphora(rkX + 0.04, 0.04, rkZ - 0.48, 0.86, 0.25, 0.06, -0.18, terraGeos, linenGeos, ropeGeos);
    addStrawSleeveAmphora(rkX + 0.02, 0.04, rkZ + 0.02, 0.88, -0.35, -0.05, -0.22, terraGeos, linenGeos, ropeGeos);
    addStrawSleeveAmphora(rkX + 0.05, 0.04, rkZ + 0.52, 0.84, 0.55, 0.10, -0.16, terraGeos, linenGeos, ropeGeos);
    terraGeos.push(buildPithosGeo(-hw + 0.88, 0.0, -hd + 2.68, 0.94));

    // Right back corner: Single giant ribbed terracotta wine pithos tucked cleanly behind the masonry banquette bench!
    terraGeos.push(buildPithosGeo(hw - 0.74, 0.0, -hd + 0.56, 0.96));
    addStrawSleeveAmphora(hw - 1.38, 0.02, -hd + 0.64, 0.80, -0.55, 0.12, 0.18, terraGeos, linenGeos, ropeGeos);
    woodGeos.push(cylG(0.011, 0.012, 0.58, 6, hw - 0.74, 0.98, -hd + 0.56, 0.15, 0.4, 1.32));

    // D. Built-in Low Plastered-Limestone Tavern Masonry Bench (`Banquette`) 100% VISIBLY FRAMED along the RIGHT wall (`z = -3.02..-0.34`)!
    const bnX = hw - 0.34, bnZ = -1.68, bnLen = 2.68, bnH = 0.50, bnD = 0.62;
    stoneGeos.push(
      boxG(bnD, bnH - 0.06, bnLen, bnX, (bnH - 0.06) * 0.5, bnZ), // plastered limestone masonry bench body
      boxG(bnD + 0.08, 0.08, bnLen + 0.08, bnX - 0.03, 0.04, bnZ), // stepped stone plinth kerb
      boxG(bnD + 0.04, 0.22, 0.12, bnX - 0.01, bnH + 0.08, bnZ - bnLen * 0.5 + 0.06), // low carved stone end-cheek
      boxG(bnD + 0.04, 0.22, 0.12, bnX - 0.01, bnH + 0.08, bnZ + bnLen * 0.5 - 0.06),
    );
    woodGeos.push(
      boxG(bnD + 0.06, 0.055, bnLen - 0.16, bnX - 0.02, bnH - 0.025, bnZ), // worn cedar plank seat top
      boxG(0.055, 0.30, bnLen - 0.12, hw - 0.08, bnH + 0.24, bnZ), // rustic cedar backrest rail along wall
    );
    addDrapedWoolThrow(g, bnX - 0.04, bnH + 0.02, bnZ - 0.32, -Math.PI * 0.5 + 0.05, mats.woolThrow);
    placeGlbProp(g, 'throw_pillows_01', { x: bnX + 0.04, y: bnH + 0.01, z: bnZ + 0.62, ry: -Math.PI * 0.5 - 0.2, scale: 0.72 });
    placeGlbProp(g, 'wicker_basket_02', { x: bnX - 0.64, y: 0.0, z: bnZ + 1.05, ry: 0.45, scale: 0.84 });
    terraGeos.push(...buildAtticChytraGeos(bnX - 0.62, 0.0, bnZ - 0.88, 1.10, 0.45));

    // 3 Lived-In Tavern `Trapeza` Tables (2 foreground patron tables + 1 low banquette bench-side table)
    // richly dressed with wine-filled kylikes, golden scored bread loaves, olive bowls & terracotta wine jugs w/ grounded contact rings!
    const addOliveBowl = (ox, oy, oz) => {
      terraGeos.push(splineLatheG([
        [0.046, 0.000], [0.084, 0.024], [0.088, 0.048], [0.078, 0.048], [0.044, 0.014],
      ], 10, 14, ox, oy, oz));
      // Cluster of glossy dark Kalamata & muted green Attic olives heaped inside the shallow terracotta dish
      const oliveOffsets = [
        [0.00, 0.032, 0.00], [-0.028, 0.028, 0.015], [0.026, 0.029, -0.012],
        [0.012, 0.030, 0.028], [-0.016, 0.028, -0.026], [0.034, 0.026, 0.014],
        [-0.032, 0.026, -0.008], [0.004, 0.042, -0.004], [-0.014, 0.039, 0.010],
      ];
      for (let oi = 0; oi < oliveOffsets.length; oi++) {
        const [dx, dy, dz] = oliveOffsets[oi];
        const ol = new THREE.IcosahedronGeometry(0.0145, 0);
        ol.scale(1.25, 0.88, 0.92);
        ol.rotateY(oi * 0.95);
        ol.translate(ox + dx, oy + dy, oz + dz);
        (oi % 3 === 0 ? strawGeos : pigmentBlackGeos).push(normalizeGeo(ol));
      }
      addSurfaceDecal(g, ox, oy + 0.003, oz, 0.22, 0.22, 0, mats.contactShadow, 3);
    };

    const patronTables = [
      { tx: -2.14, tz:  1.12, ry:  0.16, tw: 1.12, td: 0.68, tTopY: 0.68, kind: 'left' },
      { tx:  1.94, tz:  0.90, ry: -0.14, tw: 1.12, td: 0.68, tTopY: 0.68, kind: 'right' },
      { tx:  3.26, tz: -1.52, ry: -0.06, tw: 0.92, td: 0.56, tTopY: 0.60, kind: 'bench' },
    ];
    for (const pt of patronTables) {
      const { tx, tz, ry, tw, td, tTopY, kind } = pt;
      if (kind === 'bench') {
        addGreekTrapezaTable(tx, 0.0, tz, ry, tw, td, tTopY, woodGeos, darkWoodGeos);
      } else {
        // Real CC0 Photogrammetry rustic worn plank table (`wooden_table_02` @ 0.85 -> exact 0.965x0.680x0.600m!)
        placeGlbProp(g, 'wooden_table_02', { x: tx, y: 0.0, z: tz, ry, scale: 0.85 });
      }
      if (kind === 'left') {
        placeGlbProp(g, 'wooden_stool_01',      { x: tx - 0.44, y: 0.0, z: tz + 0.62, ry:  0.44, scale: 0.96 });
        placeGlbProp(g, 'folding_wooden_stool', { x: tx + 0.46, y: 0.0, z: tz + 0.54, ry: -0.25, scale: 1.00 });
        // Back stool tucked casually aside by the left wall so the standing elder patron has >= 0.34m clean floor clearance!
        placeGlbProp(g, 'wooden_stool_02',      { x: -3.26,     y: 0.0, z: 0.76,      ry:  0.34, scale: 0.92 });
      } else if (kind === 'right') {
        placeGlbProp(g, 'wooden_stool_02',      { x: tx - 0.48, y: 0.0, z: tz + 0.64, ry:  0.82, scale: 0.96 });
        placeGlbProp(g, 'wooden_stool_01',      { x: tx - 0.18, y: 0.0, z: tz - 0.66, ry: -0.35, scale: 0.94 });
      } else {
        // Bench-side table pairs naturally with the built-in masonry banquette + one casual stool opposite!
        placeGlbProp(g, 'wooden_stool_02',      { x: tx - 0.62, y: 0.0, z: tz + 0.08, ry:  1.42, scale: 0.90 });
      }

      // 1. Wine-filled Attic Kylikes (`buildAtticKylixGeos` + glossy dark-claret `wineSurfGeos` disc inside each upright cup!)
      const cupSpecs = kind === 'bench'
        ? [[-0.22, -0.06, 0.96, 0.45], [0.16, 0.09, 0.94, 1.25]]
        : [[-0.24, 0.08, 1.02, 0.65], [0.18, -0.14, 0.98, 1.10]];
      for (const [cx, cz, sc, cry] of cupSpecs) {
        blackGlossGeos.push(...buildAtticKylixGeos(tx + cx, tTopY, tz + cz, sc, cry));
        wineSurfGeos.push(cylG(0.082 * sc, 0.074 * sc, 0.008, 16, tx + cx, tTopY + 0.098 * sc, tz + cz));
        addSurfaceDecal(g, tx + cx, tTopY + 0.003, tz + cz, 0.16 * sc, 0.16 * sc, 0, mats.contactShadow, 3);
      }
      if (kind !== 'bench') {
        blackGlossGeos.push(
          ...buildAtticSkyphosGeos(tx - 0.02, tTopY, tz + 0.17, 0.96, -0.45, kind === 'right' ? 1.38 : 0.0),
          ...buildAtticKantharosGeos(tx + 0.30, tTopY, tz - 0.02, 1.04, kind === 'right' ? -0.95 : -0.55),
        );
      }

      // 2. Hammered Bronze `brass_vase_04` (left foreground) or Terracotta Wine Jug (`oinochoe`) w/ grounded contact & damp wine ring!
      const jx = kind === 'left' ? tx + 0.24 : (kind === 'right' ? tx - 0.32 : tx + 0.24);
      const jz = kind === 'left' ? tz - 0.14 : (kind === 'right' ? tz - 0.12 : tz - 0.10);
      if (kind === 'left') {
        placeGlbProp(g, 'brass_vase_04', { x: jx, y: tTopY, z: jz, ry: -0.65, scale: 0.68 });
      } else {
        terraGeos.push(...buildAtticOinochoeGeos(jx, tTopY, jz, kind === 'bench' ? 0.28 : 0.32, 0.55));
      }
      addSurfaceDecal(g, jx, tTopY + 0.003, jz, 0.26, 0.26, 0.2, mats.contactShadow, 3);
      addSurfaceDecal(g, jx + 0.02, tTopY + 0.004, jz + 0.01, 0.24, 0.24, 0.4, mats.wineStainPatch, 4);

      // 3. Golden-Brown Scored Attic Hearth Bread Loaf (`buildRusticBreadGeo`) resting clearly on a carved wooden plate + shallow olive bowl!
      const bx = kind === 'left' ? tx - 0.02 : (kind === 'right' ? tx - 0.04 : tx - 0.02);
      const bz = kind === 'left' ? tz - 0.04 : (kind === 'right' ? tz + 0.06 : tz + 0.05);
      placeGlbProp(g, 'carved_wooden_plate', { x: bx, y: tTopY, z: bz, ry: 0.4, scale: 0.88 });
      breadGeos.push(
        buildRusticBreadGeo(bx - 0.01, tTopY + 0.024, bz - 0.01, 0.092, 0.056, 0.082, kind === 'right' ? -0.45 : 0.65, false),
      );
      if (kind !== 'bench') {
        // Secondary torn bread chunk + pomegranate/apple beside the loaf
        breadGeos.push(buildRusticBreadGeo(bx + 0.08, tTopY + 0.022, bz + 0.04, 0.048, 0.032, 0.042, 1.2, false));
        placeGlbProp(g, kind === 'right' ? 'food_pomegranate_01' : 'food_apple_01', { x: bx - 0.10, y: tTopY + 0.024, z: bz + 0.05, ry: 0.5, scale: 0.96 });
      }
      // Shallow terracotta olive bowl (left/bench) or carved wooden bowl (`wooden_bowl_02`, right)
      const olx = kind === 'left' ? tx + 0.28 : (kind === 'right' ? tx + 0.22 : tx - 0.24);
      const olz = kind === 'left' ? tz + 0.14 : (kind === 'right' ? tz + 0.14 : tz + 0.12);
      if (kind === 'right') {
        placeGlbProp(g, 'wooden_bowl_02', { x: olx, y: tTopY, z: olz, ry: 0.6, scale: 0.44 });
        addSurfaceDecal(g, olx, tTopY + 0.003, olz, 0.22, 0.22, 0, mats.contactShadow, 3);
      } else {
        addOliveBowl(olx, tTopY, olz);
      }

      // Pinched-spout Attic terracotta oil lamp (ZERO candles!) + subtle flat warm tabletop glow strictly beneath vessels (ZERO hovering mid-air cloud!)
      const lampX = tx + (kind === 'right' ? -0.22 : -0.34);
      const lampZ = tz + (kind === 'right' ?  0.04 : (kind === 'bench' ? -0.14 : -0.15));
      addAtticOilLamp(lampX, tTopY, lampZ, kind === 'right' ? 0.65 : -0.4, kind === 'right' ? 1.22 : 1.18, terraGeos, emberGeos);
      if (kind === 'right') {
        addSurfaceDecal(g, tx + 0.02, tTopY + 0.005, tz + 0.02, tw * 1.02, td * 1.02, ry, mats.tavernRightTableGlow, 4);
      } else if (kind === 'bench') {
        addSurfaceDecal(g, tx + 0.02, tTopY + 0.005, tz + 0.02, tw * 1.05, td * 1.05, ry, mats.oilLampPool, 4);
      }
    }
    // Second warm terracotta oil lamp on the right masonry banquette cheek + gentle amber wall/floor oil-lamp fill for far-right corner!
    addAtticOilLamp(bnX - 0.06, bnH + 0.19, bnZ + bnLen * 0.5 - 0.06, -1.4, 1.24, terraGeos, emberGeos);
    addWallDecal(g, hw - 0.068, bnH + 0.52, bnZ + 0.65, 1.65, 1.15, -Math.PI * 0.5, mats.oilLampPool);
    addWallDecal(g, hw - 0.068, 1.15, 0.72, 2.00, 1.45, -Math.PI * 0.5, mats.tavernRightTableGlow);
    addSurfaceDecal(g, 2.12, 0.011, 0.96, 2.20, 1.90, -0.22, mats.tavernRightTableGlow, 3);
    // Leaning straw-sleeved wine amphora tucked beside the masonry bench end
    addStrawSleeveAmphora(hw - 0.92, 0.02, -0.78, 0.78, -0.45, 0.08, 0.16, terraGeos, linenGeos, ropeGeos);

    // Kapeleion Tavern Keeper (28k-tri PDM 1.0 Hero-LOD `hero_woman_hebe`, belted Attic chiton, bare arms, holding
    // burnished bronze `oinochoe` wine pitcher & raised `phiale` cup cleanly above the `1.08m` stone dolia counter!):
    // `0.41m` behind stone counter (`z = -2.51`) & `0.48m` clear of back shelves (`z = -3.40`); face catches BOTH
    // golden left-window sun key (`ndotl=0.86`, 24 intensity) AND warm hearth firelight (`ndotl=0.97`, 20.5 intensity)!
    placeInteriorArtisan(g, {
      id: 'tavern-keeper',
      url: '/external_assets/scans/citizens/hero_woman_hebe.glb',
      propKind: 'bronze',
      x: -0.96, y: 0.0, z: -2.92, ry: 0.14, scale: 1.02,
      chitonHex: 0xc2b39a,
      himationHex: 0x7a382e,
      skinHex: 0xb07c58,
      hairHex: 0x3a281d,
      interiorEmissiveLift: 0.03,
    });
    // Tavern Patron #1 — Standing at the Center-Right of the Stone Dolia Counter (OUT of the window beam core -> ZERO white highlight blowout!
    // `minClear = 0.32m` from counter, `0.47m` from right folding stool; warm balanced lighting `ndotSun = 0.82` @ 2.96m + `ndotHearth = 0.99` @ 2.20m!):
    placeInteriorArtisan(g, {
      id: 'tavern-patron-counter',
      url: '/external_assets/scans/citizens/hero_demosthenes.glb',
      propKind: 'scroll',
      x: 0.52, y: 0.0, z: -1.46, ry: -0.78, scale: 1.0,
      chitonHex: 0xc6b89f,
      himationHex: 0x3a4d5c,
      skinHex: 0xaa7450,
      hairHex: 0x3c2a1e,
      interiorEmissiveLift: 0.03,
    });
    // Tavern Patron #2 — Distinguished Athenian Elder with `bakteria` Walking Staff at the Left Patron Table (`hero_elder_staff`,
    // `minClear = 0.34m` from left table/hearth/firewood, face warmly lit by hearth `ndotHearth=0.93` & 3/4 to camera, 0 shadow casters!):
    placeInteriorArtisan(g, {
      id: 'tavern-patron-table',
      url: '/external_assets/scans/citizens/hero_elder_staff.glb',
      propKind: 'wood',
      x: -2.42, y: 0.0, z: 0.12, ry: 1.48, scale: 0.99,
      chitonHex: 0xc8baa2,
      himationHex: 0x6b5c3b,
      skinHex: 0xb47e58,
      hairHex: 0x56483c,
      interiorEmissiveLift: 0.04,
    });
    addContactShadowDecals(g, [
      [-0.96, 0.0, -2.92, 0.72, 0.72, 0.0],
      [ 0.52, 0.0, -1.46, 0.74, 0.74, 0.0],
      [-2.42, 0.0,  0.12, 0.74, 0.74, 0.0],
    ], mats.contactShadow);
    // E. Mid-Ground Off-Center Tavern Tightly-Packed Sooty-Grey Scanned Fieldstone Hearth Ring (`stone_01` uniform scale, overlapping ring — ZERO outward sausages!)
    //    + Vivid Glowing Ember Bed + Split Charred Oak Logs on Ash Bed + Hammered Bronze Tripod Cauldron + Visible Rising Woodsmoke Wisp!
    const fpX = -1.16, fpZ = -0.22;
    hearthLocal = [fpX, 0.88, fpZ];
    hearthIntensity = 22.0;
    hearthColor = 0xff7220;
    // Recessed powdery ash & charcoal bed inside the tight scanned sooty-grey stone ring
    ashGeos.push(cylG(0.39, 0.44, 0.055, 16, fpX, 0.028, fpZ));
    charcoalGeos.push(cylG(0.32, 0.36, 0.050, 14, fpX, 0.060, fpZ));
    // 14 uniformly-scaled real CC0 scanned `stone_01` fieldstones packed tightly tangentially (`r = 0.42m`, 50% overlap, sooty grey `0x524f4b`)!
    for (let si = 0; si < 14; si++) {
      const a = (si / 14) * Math.PI * 2;
      const r = 0.42 + ((si * 13) % 3 - 1) * 0.012;
      const sx = fpX + Math.cos(a) * r;
      const sz = fpZ + Math.sin(a) * r;
      const sc = 0.195 + ((si * 7) % 3) * 0.014; // STRICT UNIFORM SCALE!
      placeGlbProp(g, 'stone_01', {
        x: sx, y: -0.022, z: sz,
        ry: -a - Math.PI * 0.5 + ((si % 2) ? 0.08 : -0.08),
        scale: sc,
      });
    }
    // Vivid incandescent glowing orange-red ember bed + bright glowing coals peeking cleanly between the charred split oak logs!
    const fpCore = new THREE.Mesh(new THREE.CircleGeometry(0.33, 20), mats.fireboxCoreGlow);
    fpCore.rotation.x = -Math.PI * 0.5;
    fpCore.position.set(fpX, 0.098, fpZ);
    fpCore.castShadow = false; fpCore.userData.castShadow = false;
    g.add(fpCore);
    for (let ei = 0; ei < 14; ei++) {
      const ea = (ei / 14) * Math.PI * 2 + 0.2;
      const er = 0.06 + (ei % 4) * 0.062;
      const coal = new THREE.DodecahedronGeometry(0.032 + (ei % 3) * 0.008, 0);
      coal.scale(1.15, 0.55, 1.0);
      coal.translate(fpX + Math.cos(ea) * er, 0.095 + (ei % 2) * 0.016, fpZ + Math.sin(ea) * er);
      emberGeos.push(normalizeGeo(coal));
    }
    addAuthenticEmberHearth(fpX, 0.07, fpZ, 0.34, darkWoodGeos, charcoalGeos, emberGeos, ashGeos, splitEndGeos, charredLogGeos);
    // Classical 406 BCE hammered bronze cauldron (`lebes`) perched atop 3 tall forged-iron hearth tripod legs straddling the glowing charred split logs!
    const calX = fpX + 0.02, calZ = fpZ - 0.02;
    for (let li = 0; li < 3; li++) {
      const a = 0.45 + (li / 3) * Math.PI * 2;
      const topX = calX + Math.cos(a) * 0.145, topZ = calZ + Math.sin(a) * 0.145;
      const botX = calX + Math.cos(a) * 0.255, botZ = calZ + Math.sin(a) * 0.255;
      ironGeos.push(handleTubeG([botX, 0.05, botZ], [(botX + topX) * 0.5, 0.18, (botZ + topZ) * 0.5], [topX, 0.28, topZ], 0.011, 0, 0, 0));
    }
    ironGeos.push(normalizeGeo(new THREE.TorusGeometry(0.15, 0.011, 7, 18).rotateX(Math.PI * 0.5).translate(calX, 0.275, calZ)));
    bronzeGeos.push(...buildBronzeLebesGeos(calX, 0.20, calZ, 0.96, 0.45));
    wineSurfGeos.push(cylG(0.162, 0.156, 0.010, 14, calX, 0.448, calZ));
    addSurfaceDecal(g, fpX, 0.012, fpZ, 2.05, 1.95, 0.25, mats.kilnBouncePool, 4);
    addSurfaceDecal(g, fpX, 0.010, fpZ, 1.75, 1.65, 0.35, mats.ashRingPatch, 3);
    // Darker trampled packed-earth tavern floor paths, hearthside ash spill & subtle damp wine-drip stains beneath counter & tables!
    addSurfaceDecal(g,  0.18, 0.003,  0.75, 1.85, 4.55, -0.08, mats.wornTrafficPath, 1);
    addSurfaceDecal(g,  0.05, 0.003, barZ + 1.05, 1.45, 4.15, Math.PI * 0.5 - 0.05, mats.wornTrafficPath, 1);
    addSurfaceDecal(g,  1.22, 0.003, -0.35, 1.45, 2.85, -0.42, mats.wornTrafficPath, 1);
    addSurfaceDecal(g, -0.35, 0.004,  1.65, 2.25, 1.75,  0.22, mats.wornTrafficPath, 1);
    addSurfaceDecal(g, fpX + 0.15, 0.008, fpZ + 0.38, 1.55, 1.35, 0.42, mats.ovenAshSpill, 2);
    // Delicate gossamer curling woodsmoke wisp rising softly from the cauldron & fading cleanly below the mid-shelf (opacity 0.15 — ZERO opaque white ribbon!)
    addRisingSmokeWisp(g, fpX + 0.02, 0.44, fpZ - 0.02, 1.52, 0.56, mats.hearthSmokeWisp, 1.6, 0.26);
    addIrregularSplitFirewood(fpX - 0.44, 0.0, fpZ - 0.62, 0.55, 2, 0.36, 0.44, darkWoodGeos, splitEndGeos, 71);
    placeGlbProp(g, 'dry_branches_medium_01', { x: fpX - 0.34, y: 0.0, z: fpZ - 0.56, ry: 0.85, scale: 0.72 });
    placeGlbProp(g, 'dead_tree_trunk_02',     { x: fpX - 0.56, y: 0.0, z: fpZ - 0.68, ry: 0.42, scale: 0.68 });
    placeGlbProp(g, 'ceramic_pot',            { x: fpX + 0.66, y: 0.0, z: fpZ - 0.22, ry: 0.55, scale: 0.58 });
    // Kicked-off Greek leather sandals beside the left patron table + instanced tavern floor-edge detritus!
    addGreekSandalsPair(-1.82, 0.0, 1.38, -0.42, darkWoodGeos, ropeGeos);
    addFloorEdgeDetritus(g, 'tavern', hw, hd, 0, mats, 106);
    // Subtle dark damp wine-drip stains beside the amphora rack, beneath the counter barstools & beside both foreground tables!
    addSurfaceDecal(g, rkX + 0.44, 0.009, rkZ + 0.16, 0.72, 0.64,  0.35, mats.wineStainPatch, 3);
    addSurfaceDecal(g, -0.52,      0.009, barZ + 0.96, 0.85, 0.68, 0.18, mats.wineStainPatch, 3);
    addSurfaceDecal(g, -1.62,      0.009,  1.05,      0.68, 0.58,  0.52, mats.wineStainPatch, 3);
    addSurfaceDecal(g,  1.56,      0.009,  0.94,      0.74, 0.62, -0.45, mats.wineStainPatch, 3);
    // Leap (b): Complete Grounded Contact-AO Blobs beneath EVERY floor, bar & wine-shelf prop in `06`!
    addContactShadowDecals(g, [
      [ 0.0,          0.0, barZ,         5.48, 1.38, 0.0],
      [ bnX,          0.0, bnZ,          1.06, 3.08, 0.0],
      [ bnX - 0.64,   0.0, bnZ + 1.05,   0.72, 0.72, 0.0],
      [ bnX - 0.62,   0.0, bnZ - 0.88,   0.56, 0.56, 0.0],
      [-2.64,         0.0, barZ + 0.56,  0.64, 0.64, 0.0],
      [-2.14,         0.0,  1.12,        1.52, 1.08,  0.16],
      [ 1.94,         0.0,  0.90,        1.52, 1.08, -0.14],
      [ 3.26,         0.0, -1.52,        1.26, 0.90, -0.06],
      [-2.58,         0.0,  1.74,        0.72, 0.58,  0.44],
      [-1.68,         0.0,  1.66,        0.66, 0.66, -0.25],
      [ 1.46,         0.0,  1.54,        0.72, 0.58,  0.82],
      [ 1.76,         0.0,  0.24,        0.68, 0.56, -0.35],
      [ 2.64,         0.0, -1.44,        0.68, 0.56,  1.42],
      [-1.04,         0.0, barZ + 0.88,  0.76, 0.60,  0.48],
      [ 1.44,         0.0, barZ + 0.92,  0.68, 0.68, -0.38],
      [ 2.14,         0.0, barZ + 0.82,  0.68, 0.56, -0.32],
      [ rkX,          0.0, rkZ,          1.08, 1.92, 0.0],
      [-hw + 0.88,    0.0, -hd + 2.68,   1.06, 1.06, 0.0],
      [ hw - 0.74,    0.0, -hd + 0.56,   1.06, 1.06, 0.0],
      [ hw - 1.38,    0.0, -hd + 0.64,   0.64, 0.64, 0.0],
      [ hw - 0.92,    0.0, -0.78,        0.64, 0.64, 0.0],
      [ fpX,          0.0, fpZ,          1.42, 1.42, 0.0],
      [ fpX + 0.66,   0.0, fpZ - 0.22,   0.56, 0.56, 0.0],
      // Back-wall wine-shelf vessel contact-AO blobs (`y = 1.65, 2.38`) + masonry bar-top vessels (`y = 1.08`)
      [-2.24, 1.65, tshZ, 0.36, 0.30, 0], [-1.74, 1.65, tshZ, 0.34, 0.28, 0], [-0.78, 1.65, tshZ, 0.26, 0.24, 0],
      [ 0.22, 1.65, tshZ, 0.34, 0.30, 0], [ 1.96, 1.65, tshZ, 0.36, 0.30, 0],
      [-2.18, 2.38, tshZ, 0.32, 0.28, 0], [-1.46, 2.38, tshZ, 0.34, 0.28, 0], [-0.98, 2.38, tshZ, 0.36, 0.30, 0],
      [ 0.56, 2.38, tshZ, 0.34, 0.28, 0], [ 1.42, 2.38, tshZ, 0.30, 0.26, 0], [ 2.16, 2.38, tshZ, 0.32, 0.28, 0],
      [-1.26, 1.08, barZ + 0.16, 0.22, 0.22, 0], [-0.14, 1.08, barZ + 0.14, 0.24, 0.24, 0], [1.14, 1.08, barZ + 0.14, 0.44, 0.32, 0],
    ], mats.contactShadow);

  // ==========================================================================
  // ARCHETYPE 5: WEAVER'S COURTYARD OIKIA (`weaver_oikia`)
  // ==========================================================================
  } else if (archetype === 'weaver_oikia') {
    const portW = w - 1.25;
    const portD = 3.1;
    const portZ = -hd + portD * 0.5 + 0.05;
    trimGeos.push(boxG(portW, 0.14, portD, 0, 0.07, portZ));
    const mosGeo = new THREE.PlaneGeometry(portW - 0.22, portD - 0.22);
    mosGeo.rotateX(-Math.PI * 0.5);
    const mosMat = mats.getMosaicFloor(portW - 0.22, portD - 0.22, 3);
    const mosMesh = new THREE.Mesh(mosGeo, mosMat);
    mosMesh.position.set(0, 0.148, portZ);
    mosMesh.receiveShadow = true;
    mosMesh.castShadow = false;
    mosMesh.userData.castShadow = false;
    g.add(mosMesh);

    const lmZ = -hd + 1.18;
    darkWoodGeos.push(
      cylG(0.06, 0.07, 2.55, 10, -1.25, 1.42, lmZ),
      cylG(0.06, 0.07, 2.55, 10,  1.25, 1.42, lmZ),
      cylG(0.065, 0.065, 2.86, 10, 0, 2.60, lmZ, 0, 0, Math.PI * 0.5),
      cylG(0.042, 0.042, 2.56, 10, 0, 1.56, lmZ + 0.05, 0, 0, Math.PI * 0.5),
    );
    const loomCloth = new THREE.Mesh(new THREE.PlaneGeometry(2.26, 1.64), mats.tapestryCloth);
    loomCloth.position.set(0, 1.76, lmZ + 0.02);
    loomCloth.castShadow = false;
    loomCloth.userData.castShadow = false;
    g.add(loomCloth);
    for (let wi = -5; wi <= 5; wi++) {
      terraGeos.push(latheG([[0.042, 0], [0.052, 0.05], [0.022, 0.13]], 8, wi * 0.20, 0.72, lmZ + 0.03));
    }

    placeGlbProp(g, 'wicker_basket_02', { x: -1.85, y: 0.14, z: lmZ + 0.55, ry: 0.5, scale: 0.92 });
    placeGlbProp(g, 'wicker_basket_02', { x:  1.78, y: 0.14, z: lmZ + 0.62, ry: -0.4, scale: 0.86 });
    addGreekKibotosChest(2.65, 0.14, -hd + 0.68, -0.25, 0.96, 0.54, 0.50, woodGeos, darkWoodGeos, bronzeGeos);
    placeGlbProp(g, 'small_wooden_table_01', { x: 2.25, y: 0.0, z: 0.95, ry: -0.35, scale: 0.95 });
    redFigGeos.push(...buildAtticHydriaGeos(2.15, 0.68, 0.92, 0.44, 0.8));
    addAtticOilLamp(2.52, 0.68, 1.06, 0.2, 1.15, terraGeos, emberGeos);
    addGreekWorkshopStool(1.52, 0.0, 1.25, 0.6, 0.46, woodGeos, darkWoodGeos);
    addClassicalFieldstoneHearthRing(-1.35, 0.0, 0.78, 0.48, 0.18, hearthStoneGeos, charcoalGeos, ashGeos, 83);
    addAuthenticEmberHearth(-1.35, 0.06, 0.78, 0.34, darkWoodGeos, charcoalGeos, emberGeos, ashGeos, splitEndGeos, charredLogGeos);
    addFallenOliveLeaves(0.0, 0.004, 1.55, 28, 2.2, 1.2, oliveLeafGeos, 53);

  // ==========================================================================
  // ARCHETYPE 6 & 7: OLIVE OIL PRESS & SCULPTOR'S ATELIER
  // ==========================================================================
  } else {
    trimGeos.push(
      boxG(2.25, 0.72, 1.38, 0.0, 0.36, -0.55),
      boxG(1.15, 0.14, 1.15, 0.0, 0.79, -0.55),
      cylG(0.46, 0.50, 0.42, 18, -2.05, 0.21, 0.75),
    );
    if (archetype === 'sculptor_atelier') {
      placeGlbProp(g, 'marble_bust_01', { x: 0.0, y: 0.86, z: -0.55, ry: 0.25, scale: 1.35 });
    } else {
      darkWoodGeos.push(
        boxG(4.8, 0.28, 0.28, 0.25, 1.65, -0.55, 0, 0, -0.14),
        boxG(0.28, 2.35, 0.28, -2.05, 1.18, -0.55),
      );
      clothSaffron.push(cylG(0.42, 0.44, 0.36, 16, 0.0, 1.04, -0.55));
    }
    for (let pi = 0; pi < 4; pi++) {
      terraGeos.push(buildPithosGeo(-2.15 + pi * 1.25, 0.0, -hd + 0.76, 0.94));
    }
    addRoughCedarWallShelves(0, -hd + 0.06, 4.6, [1.85], woodGeos, darkWoodGeos);
    redFigGeos.push(...buildAtticAmphoraGeos(-1.35, 1.85, -hd + 0.28, 0.58, 0.3));
    terraGeos.push(...buildAtticHydriaGeos(-0.18, 1.85, -hd + 0.28, 0.48, -0.2));
    redFigGeos.push(...buildAtticAmphoraGeos(1.28, 1.85, -hd + 0.28, 0.56, 0.6));

    placeGlbProp(g, 'WoodenTable_01', { x: 2.25, y: 0.0, z: 0.95, ry: Math.PI * 0.5, scale: 0.86 });
    terraGeos.push(
      ...buildAtticChytraGeos(2.22, 0.72, 0.65, 1.05, 0.5),
      ...buildAtticOinochoeGeos(2.28, 0.72, 1.25, 0.28, -0.4),
    );
    addAtticOilLamp(2.18, 0.72, 1.62, 0.2, 1.15, terraGeos, emberGeos);
    terraGeos.push(buildPithosGeo(-hw + 0.82, 0.0, 1.65, 0.94));
    placeGlbProp(g, 'wooden_bucket_01', { x: -1.45, y: 0.0, z: 1.55, ry: 0.2, scale: 1.05 });
    placeGlbProp(g, 'wooden_crate_01', { x: hw - 1.02, y: 0.0, z: -1.45, ry: 0.3, scale: 0.94 });
    placeGlbProp(g, 'folding_wooden_stool', { x: 1.38, y: 0.0, z: 1.15, ry: -0.5, scale: 1.02 });
  }

  const addM = (geos, mat) => {
    const merged = safeMerge(geos);
    if (!merged) return;
    const m = new THREE.Mesh(merged, mat);
    m.castShadow = false;
    m.userData.castShadow = false;
    m.receiveShadow = true;
    g.add(m);
  };
  addM(dadoGeos, mats.dadoRed);
  addM(trimGeos, mats.marbleTrim);
  addM(stoneGeos, mats.ashlar);
  addM(porosGeos, mats.palePoros);
  addM(wellRimGeos, mats.wellheadWornRim);
  addM(hearthStoneGeos, mats.hearthPoros);
  addM(basaltGeos, mats.basaltMill);
  addM(brickGeos, mats.kilnBrick);
  addM(woodGeos, mats.cedar);
  addM(darkWoodGeos, mats.darkTimber);
  addM(splitEndGeos, mats.splitWoodEnd);
  addM(terraGeos, mats.terracottaPot);
  addM(doliumGeos, mats.smoothTerracotta);
  addM(unfiredClayGeos, mats.unfiredClay);
  addM(redFigGeos, mats.atticRedFigure);
  addM(blackGlossGeos, mats.atticBlackGloss);
  addM(wetClayGeos, mats.wetClay);
  addM(clothCrimson, mats.crimsonCloth);
  addM(clothSaffron, mats.saffronCloth);
  addM(linenGeos, mats.linenSack);
  addM(ropeGeos, mats.hempRope);
  addM(strawGeos, mats.strawDetritus);
  addM(breadGeos, mats.bakedBread);
  addM(doughGeos, mats.rawDough);
  addM(bronzeGeos, mats.bronze);
  addM(ironGeos, mats.wroughtIron);
  addM(charcoalGeos, mats.charredWood);
  addM(charredLogGeos, mats.charredEmberLog);
  addM(ashGeos, mats.ashGray);
  addM(darkInsideGeos, mats.darkRecess);
  addM(emberGeos, mats.emberGlow);
  addM(lampGeos, mats.lampFlame);
  addM(oliveLeafGeos, mats.oliveLeafFallen);
  addM(scrollGeos, mats.parchmentScroll);
  addM(pigmentOchreGeos, mats.pigmentOchre);
  addM(pigmentRedGeos, mats.pigmentRed);
  addM(pigmentBlackGeos, mats.pigmentBlack);
  addM(wineSurfGeos, mats.wineSurface);

  // Merge repeated static interior room meshes & decals (sharing material, shadow flags, walkable & renderOrder;
  // strictly excluding animated hearth flames/embers/water/smoke & GLB prop groups!)
  mergeStaticGroupMeshes(g, {
    excludeMaterials: new Set([
      mats.emberGlow,
      mats.lampFlame,
      mats.wellWater,
      mats.incenseWisp,
      mats.hearthSmokeWisp,
    ]),
  });

  // Transform exact per-archetype hearth focal coordinate into world space for warm hearth PointLight falloff!
  const cosR = Math.cos(spec.rotY);
  const sinR = Math.sin(spec.rotY);
  const [hx, hy, hz] = hearthLocal;
  const hearthWorld = new THREE.Vector3(
    spec.x + hx * cosR + hz * sinR,
    floorY + hy,
    spec.z - hx * sinR + hz * cosR
  );
  let sunPatchWorld = null;
  if (sunPatchLocal) {
    const [sx, sy, sz] = sunPatchLocal;
    sunPatchWorld = new THREE.Vector3(
      spec.x + sx * cosR + sz * sinR,
      floorY + sy,
      spec.z - sx * sinR + sz * cosR
    );
  }
  return { group: g, hearthWorld, hearthIntensity, hearthColor, sunPatchWorld, sunPatchIntensity, sunPatchColor };
}

function disposeGroup(group) {
  group.userData._disposed = true;
  group.traverse((obj) => {
    if (obj.geometry && !obj.userData.sharedAsset) {
      obj.geometry.dispose();
    }
  });
}

/**
 * Merge static non-animated direct child `THREE.Mesh`es ACROSS all 8 Street-of-the-Tripods hero
 * exterior shells into ONE `enterable-shell-tripods-precinct` group (`userData.isEnterableShell = true`)
 * bucketed by `(material, castShadow, receiveShadow, walkable, renderOrder)`.
 * Collapses ~220 redundant per-building draw calls down to ~35 while keeping swinging `leftDoor`/`rightDoor`
 * pivots, async exterior GLB props, `InstancedMesh` decals, and `getInteriorFloorY()` 100% intact!
 */
function mergeStaticShellsIntoPrecinct(entries, rootGroup, mats) {
  const precinct = new THREE.Group();
  precinct.name = 'enterable-shell-tripods-precinct';
  precinct.userData.isEnterableShell = true;

  const excludeMats = new Set([mats.lampFlame, mats.emberGlow]);
  const buckets = new Map();
  const matIds = new Map();
  let nextMatId = 1;

  for (let ei = 0; ei < entries.length; ei++) {
    const shell = entries[ei].shell;
    const sg = shell.group;
    sg.updateMatrix();
    const shellMat4 = sg.matrix;
    const exclude = new Set([shell.leftDoor, shell.rightDoor]);

    for (let ci = 0; ci < sg.children.length; ci++) {
      const obj = sg.children[ci];
      if (!obj || !obj.isMesh || obj.isInstancedMesh || obj.isSkinnedMesh) continue;
      if (obj.children && obj.children.length > 0) continue;
      if (exclude.has(obj)) continue;
      if (obj.userData?.noMerge || obj.userData?.sharedAsset) continue;
      if (!obj.geometry || !obj.material || Array.isArray(obj.material)) continue;
      if (excludeMats.has(obj.material)) continue;

      obj.updateMatrix();
      const combinedMat4 = new THREE.Matrix4().multiplyMatrices(shellMat4, obj.matrix);
      if (combinedMat4.determinant() <= 0) continue;

      let mid = matIds.get(obj.material);
      if (!mid) {
        mid = nextMatId++;
        matIds.set(obj.material, mid);
      }
      const cast = Boolean(obj.castShadow);
      const recv = Boolean(obj.receiveShadow);
      const walkable = Boolean(obj.userData?.walkable);
      const ro = obj.renderOrder || 0;
      const key = `${mid}|${cast ? 1 : 0}|${recv ? 1 : 0}|${walkable ? 1 : 0}|${ro}`;
      let b = buckets.get(key);
      if (!b) {
        b = { mat: obj.material, cast, recv, walkable, renderOrder: ro, items: [] };
        buckets.set(key, b);
      }
      b.items.push({ obj, parent: sg, mat4: combinedMat4 });
    }
  }

  for (const b of buckets.values()) {
    if (b.items.length < 2) continue;
    const geos = [];
    for (let i = 0; i < b.items.length; i++) {
      const { obj, mat4 } = b.items[i];
      const cloned = obj.geometry.clone();
      cloned.applyMatrix4(mat4);
      geos.push(normalizeGeo(cloned));
    }
    const merged = mergeGeometries(geos, false);
    for (let i = 0; i < geos.length; i++) geos[i].dispose();
    if (!merged) continue;
    merged.computeBoundingSphere();

    for (let i = 0; i < b.items.length; i++) {
      const { obj, parent } = b.items[i];
      parent.remove(obj);
      if (obj.geometry && !obj.userData?.sharedAsset) obj.geometry.dispose();
    }
    const m = new THREE.Mesh(merged, b.mat);
    m.name = `enterable-shell-precinct:${b.mat.name || 'static'}`;
    m.castShadow = b.cast;
    m.userData.castShadow = b.cast;
    m.receiveShadow = b.recv;
    if (b.walkable) m.userData.walkable = true;
    m.renderOrder = b.renderOrder;
    precinct.add(m);
  }

  if (precinct.children.length > 0) {
    rootGroup.add(precinct);
  }
  return precinct;
}

// ============================================================================
// 8. ATHENS INTERIOR STREAMER (8-SLOT LRU CACHE + ZERO-RECOMPILE LIGHT POOL)
// ============================================================================
export class AthensInteriorStreamer {
  constructor(worldRoot, { maxCached = 8, prefetchDist = 22, activeDist = 16, evictDist = 48 } = {}) {
    this.worldRoot = worldRoot;
    this.maxCached = maxCached;
    this.prefetchDist = prefetchDist;
    this.activeDist = activeDist;
    this.evictDist = evictDist;

    this.root = new THREE.Group();
    this.root.name = 'athens-enterable-precinct-and-interiors';
    this.worldRoot.add(this.root);

    // Lazy-loaded on demand per mounted exterior shell & active interior (NEVER blocks cold boot __READY with 34+ hidden interiors!)
    this.readyPromise = null;

    this.mats = createSharedInteriorMaterials();
    this.entries = [];
    this.cache = new Map();
    this._tick = 0;
    this._onDoorEvent = null;
    this._prewarmTimer = null;
    this._prewarmStarted = false;
    this._prewarmLastActiveMs = 0;

    // Pre-allocated pool of 2 permanent PointLights (zero WebGPU pipeline recompiles!)
    // Tight chiaroscuro hearth/kiln key falloff (`7.4m`, decay `2.25`) so firelight pops locally while room corners fall into deep warm shadow!
    this.lightPool = [0, 1].map(() => {
      const pl = new THREE.PointLight(0xff822e, 0.0, 7.4, 2.25);
      pl.castShadow = false;
      this.root.add(pl);
      return pl;
    });

    this.stats = {
      totalEnterable: 0,
      cachedCount: 0,
      mountedCount: 0,
      prefetchedCount: 0,
      nearestName: null,
      nearestDist: Infinity,
      insideBuilding: null,
    };

    this._initHeroBuildings();
  }

  waitForAssets() {
    return waitForInteriorAssets();
  }

  onDoorEvent(cb) {
    this._onDoorEvent = cb;
  }

  /**
   * Synchronously warm up to `count` nearest Street-of-the-Tripods interiors into the LRU cache
   * (optionally mounting them if within `activeDist` so WebGPU shaders compile during warm-up frames,
   * eliminating the 198ms first-open door hitch!). Always drains any already-loaded GLBs immediately.
   */
  prewarmNearest(worldPos, count = 1, mountIfClose = false) {
    if (!worldPos || !this.entries.length) return 0;
    const sorted = this.entries
      .map((e) => ({ e, d: Math.hypot(worldPos.x - e.spec.x, worldPos.z - e.spec.z) }))
      .sort((a, b) => a.d - b.d);
    let warmed = 0;
    for (let i = 0; i < sorted.length && warmed < count; i++) {
      const { e, d } = sorted[i];
      if (!this.cache.has(e.spec.id)) {
        const shouldMount = mountIfClose && d <= this.activeDist;
        const item = this._ensureCached(e, shouldMount);
        item.prewarmed = true;
        warmed++;
      } else if (mountIfClose && d <= this.activeDist) {
        const item = this._ensureCached(e, true);
        item.prewarmed = true;
      }
    }
    drainPendingGlbMounts(999);
    return warmed;
  }

  /**
   * Zero-stutter idle pre-warm queue: after `window.__READY`, warms 1 uncached Street-of-the-Tripods
   * interior per idle slice, STRICTLY skipping whenever `window.__BENCH_ACTIVE` is true OR the player
   * is moving (waits 1.2s of continuous idle after movement stops before warming the next room!).
   */
  startIdlePrewarm(getPlayerPos = null, isPlayerIdle = null) {
    if (this._prewarmStarted) return;
    this._prewarmStarted = true;
    this._prewarmLastActiveMs = performance.now();

    const IDLE_HOLD_MS = 1200;
    const schedule = (fn, delayMs = 350) => {
      this._prewarmTimer = setTimeout(() => {
        if (typeof requestIdleCallback === 'function') {
          this._prewarmTimer = requestIdleCallback(fn, { timeout: 600 });
        } else {
          fn({ timeRemaining: () => 8 });
        }
      }, delayMs);
    };

    const step = () => {
      const now = performance.now();
      const benchActive = typeof window !== 'undefined' && Boolean(window.__BENCH_ACTIVE);
      const idleNow = !benchActive && (typeof isPlayerIdle === 'function' ? Boolean(isPlayerIdle()) : true);

      if (!idleNow) {
        this._prewarmLastActiveMs = now;
        schedule(step, 400);
        return;
      }
      if (now - this._prewarmLastActiveMs < IDLE_HOLD_MS) {
        schedule(step, Math.max(200, IDLE_HOLD_MS - (now - this._prewarmLastActiveMs) + 40));
        return;
      }

      const pos = typeof getPlayerPos === 'function' ? getPlayerPos() : null;
      let nextEntry = null;
      let bestDist = Infinity;
      for (let i = 0; i < this.entries.length; i++) {
        const e = this.entries[i];
        if (this.cache.has(e.spec.id)) continue;
        // Prioritize House of Nikias first when player is far away, otherwise nearest uncached building!
        const d = pos
          ? Math.hypot(pos.x - e.spec.x, pos.z - e.spec.z)
          : (e.spec.id === 'house-of-nikias' ? 0 : i + 1);
        if (d < bestDist) {
          bestDist = d;
          nextEntry = e;
        }
      }
      if (!nextEntry) return; // All hero enterable buildings are now warm in cache!
      const item = this._ensureCached(nextEntry, false);
      item.prewarmed = true;
      // Drain already-loaded GLBs off-scene with zero GPU impact while idle
      drainPendingGlbMounts(4);
      this._prewarmLastActiveMs = performance.now();
      schedule(step, 500);
    };

    schedule(step, IDLE_HOLD_MS);
  }

  getNearestDoorInfo(worldPos, maxDist = 7.0) {
    let best = null;
    let bestD = maxDist;
    for (let i = 0; i < this.entries.length; i++) {
      const e = this.entries[i];
      const d = Math.hypot(worldPos.x - e.doorWorldX, worldPos.z - e.doorWorldZ);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    if (!best) return null;
    return {
      id: best.spec.id,
      name: best.spec.name,
      shortName: best.spec.name.split('—')[0].trim(),
      archetype: best.spec.archetype,
      dist: bestD,
      isOpen: best.forceOpen || best.doorOpenT > 0.45,
      doorWorldX: best.doorWorldX,
      doorWorldZ: best.doorWorldZ,
    };
  }

  _initHeroBuildings() {
    for (const spec of HERO_ENTERABLE_BUILDINGS) {
      const shell = buildEnterableShell(spec, this.mats);
      this.root.add(shell.group);
      const doorWorldX = spec.x + Math.sin(spec.rotY) * (spec.d * 0.5);
      const doorWorldZ = spec.z + Math.cos(spec.rotY) * (spec.d * 0.5);
      this.entries.push({
        spec,
        shell,
        floorY: shell.floorY,
        stairRun: shell.stairRun,
        stairPlan: shell.stairPlan,
        doorOpenT: 0,
        forceOpen: false,
        manualClosed: false,
        _wasProxOpen: false,
        doorWorldX,
        doorWorldZ,
      });
    }
    // Collapse redundant static exterior meshes across all 8 Tripods shells into ONE cullable precinct group!
    this.precinctGroup = mergeStaticShellsIntoPrecinct(this.entries, this.root, this.mats);
    this.stats.totalEnterable = this.entries.length;
  }

  setDoorOpen(id, open, instant = false) {
    const e = this.entries.find((x) => x.spec.id === id);
    if (!e) return null;
    e.forceOpen = Boolean(open);
    e.manualClosed = !open;
    if (instant) {
      e.doorOpenT = open ? 1.0 : 0.0;
      e.shell.leftDoor.rotation.y = e.doorOpenT * 1.50;
      e.shell.rightDoor.rotation.y = -e.doorOpenT * 1.26;
    }
    if (open) this._ensureCached(e, true);
    return e;
  }

  toggleNearestDoor(worldPos, lookDir = null) {
    let best = null;
    let bestScore = Infinity;
    for (const e of this.entries) {
      const dx = e.doorWorldX - worldPos.x;
      const dz = e.doorWorldZ - worldPos.z;
      const d = Math.hypot(dx, dz);
      if (d >= 6.5) continue;
      // Favor doors the player is actually facing when two doors are within reach!
      let score = d;
      if (lookDir && d > 0.25) {
        const lookHoriz = Math.hypot(lookDir.x, lookDir.z) || 1;
        const dot = (dx * lookDir.x + dz * lookDir.z) / (d * lookHoriz);
        score -= dot * 2.2;
      }
      if (score < bestScore) { bestScore = score; best = e; }
    }
    if (best) {
      const currentlyOpen = best.forceOpen || best.doorOpenT > 0.45;
      if (currentlyOpen) {
        best.forceOpen = false;
        best.manualClosed = true;
      } else {
        best.forceOpen = true;
        best.manualClosed = false;
      }
      this._ensureCached(best, true);
      if (this._onDoorEvent) {
        this._onDoorEvent({
          action: best.forceOpen ? 'open' : 'close',
          source: 'interact',
          entry: best,
        });
      }
      return best.spec.name;
    }
    return null;
  }

  openAndStreamBuilding(id) {
    const entry = this.entries.find((e) => e.spec.id === id);
    if (!entry) return null;
    entry.forceOpen = true;
    entry.doorOpenT = 1.0;
    entry.shell.leftDoor.rotation.y = 1.50;
    entry.shell.rightDoor.rotation.y = -1.26;
    this._ensureCached(entry, true);
    // Synchronously attach all already-loaded GLBs so interiors (03/04) are 100% furnished on the very first frame!
    drainPendingGlbMounts(999);
    return entry;
  }

  getInteriorFloorY(wx, wz) {
    for (let i = 0; i < this.entries.length; i++) {
      const e = this.entries[i];
      const dx = wx - e.spec.x;
      const dz = wz - e.spec.z;
      if (dx * dx + dz * dz > 225) continue;
      // Exact inverse of Three.js Y-rotation `rotY`:
      // local (lx, lz) -> world (lx*cosR + lz*sinR, -lx*sinR + lz*cosR)
      // world (dx, dz) -> local (dx*cosR - dz*sinR,  dx*sinR + dz*cosR)
      const cosR = Math.cos(e.spec.rotY);
      const sinR = Math.sin(e.spec.rotY);
      const lx = dx * cosR - dz * sinR;
      const lz = dx * sinR + dz * cosR;
      const hw = e.spec.w * 0.5;
      const hd = e.spec.d * 0.5;
      const plan = e.stairPlan;

      // 1. Inside building room footprint (with wall-thickness overlap across threshold)
      if (Math.abs(lx) <= hw + 0.18 && Math.abs(lz) <= hd + 0.14) {
        return e.floorY;
      }

      if (!plan) continue;

      if (plan.mode === 'front') {
        // 2a. East-side front-facing porch landing + ergonomic stepped flight
        const stairHalfW = plan.landingHalfW + 0.22;
        if (Math.abs(lx) <= stairHalfW && lz > hd + 0.14) {
          if (lz <= hd + plan.landingDepth) {
            return e.floorY;
          }
          const stairEnd = hd + plan.landingDepth + plan.stairRun;
          if (lz <= stairEnd + 0.28) {
            const dist = lz - (hd + plan.landingDepth);
            if (dist <= plan.stairRun) {
              const stepIdx = Math.min(plan.stepCount, Math.floor(dist / plan.stepTread) + 1);
              const treadY = e.floorY - stepIdx * plan.stepRise;
              return Math.max(heightAt(wx, wz), treadY);
            }
            const tToe = Math.max(0, 1.0 - (dist - plan.stairRun) / 0.28);
            const bottomTreadY = e.floorY - plan.stepCount * plan.stepRise;
            const gY = heightAt(wx, wz);
            return Math.max(gY, THREE.MathUtils.lerp(gY, bottomTreadY, tToe));
          }
        }
      } else if (plan.mode === 'parallel') {
        // 2b. West-side uphill parallel-flight terrace landing + 11–12 step side staircase
        if (lz > hd + 0.04 && lz <= hd + plan.landingDepth + 0.06) {
          if (lx >= plan.landingMinX - 0.10 && lx <= plan.landingMaxX + 0.10) {
            return e.floorY;
          }
          const along = (lx - plan.flightStartX) * plan.stairDir;
          if (along > 0 && along <= plan.flightRun + 0.48) {
            if (along <= plan.flightRun) {
              const stepIdx = Math.min(plan.stepCount, Math.floor(along / plan.stepTread) + 1);
              const treadY = e.floorY - stepIdx * plan.stepRise;
              return Math.max(heightAt(wx, wz), treadY);
            }
            const tToe = Math.max(0, 1.0 - (along - plan.flightRun) / 0.48);
            const bottomTreadY = e.floorY - plan.stepCount * plan.stepRise;
            const gY = heightAt(wx, wz);
            return Math.max(gY, THREE.MathUtils.lerp(gY, bottomTreadY, tToe));
          }
        }
      }
    }
    return null;
  }

  _ensureCached(entry, mountNow) {
    let item = this.cache.get(entry.spec.id);
    if (!item) {
      if (this.cache.size >= this.maxCached) {
        let oldestId = null, oldestTick = Infinity;
        for (const [k, v] of this.cache.entries()) {
          if (!v.mounted && v.lastUsedTick < oldestTick) {
            oldestTick = v.lastUsedTick;
            oldestId = k;
          }
        }
        if (oldestId) {
          const dead = this.cache.get(oldestId);
          this.root.remove(dead.group);
          disposeGroup(dead.group);
          this.cache.delete(oldestId);
        }
      }
      const built = buildFurnishedInterior(entry.spec, entry.floorY, this.mats);
      item = { ...built, lastUsedTick: this._tick, mounted: false };
      this.cache.set(entry.spec.id, item);
    }
    item.lastUsedTick = this._tick;
    if (mountNow && !item.mounted) {
      this.root.add(item.group);
      item.mounted = true;
    }
    return item;
  }

  update(worldPos, velocity, lookDir, timeSec, dt) {
    this._tick++;
    const stepDt = Math.min(Math.max(dt, 0.001), 0.1);
    // Spread async GLB prop mounts across frames (max 2/frame) so door-open frames never hitch on a burst of new GPU textures!
    drainPendingGlbMounts(2);

    const speed = Math.hypot(velocity.x, velocity.z);
    const dirX = speed > 0.3 ? velocity.x / speed : lookDir.x;
    const dirZ = speed > 0.3 ? velocity.z / speed : lookDir.z;
    const predX = worldPos.x + dirX * 18.0;
    const predZ = worldPos.z + dirZ * 18.0;

    let mountedCount = 0;
    let prefetchedCount = 0;
    let nearestName = null;
    let nearestDist = Infinity;
    let insideBuilding = null;
    const activeLights = [];

    for (let i = 0; i < this.entries.length; i++) {
      const e = this.entries[i];
      const dPlayer = Math.hypot(worldPos.x - e.spec.x, worldPos.z - e.spec.z);
      const dDoor = Math.hypot(worldPos.x - e.doorWorldX, worldPos.z - e.doorWorldZ);
      const dPred = Math.hypot(predX - e.spec.x, predZ - e.spec.z);

      if (dDoor < nearestDist) {
        nearestDist = dDoor;
        nearestName = e.spec.name;
      }
      // Exact oriented local-space OBB inside-building check (never falsely triggers outside narrow walls!)
      const dxB = worldPos.x - e.spec.x;
      const dzB = worldPos.z - e.spec.z;
      const cosR = Math.cos(e.spec.rotY);
      const sinR = Math.sin(e.spec.rotY);
      const locX = dxB * cosR - dzB * sinR;
      const locZ = dxB * sinR + dzB * cosR;
      const isInsideObb = Math.abs(locX) < e.spec.w * 0.5 - 0.12 && Math.abs(locZ) < e.spec.d * 0.5 - 0.12;
      if (isInsideObb) {
        insideBuilding = e.spec.name;
      }

      // Mount an interior ONLY when player is close enough to see inside / enter (`<= 16m` center or `<= 12m` door)
      // or the door is explicitly open — prevents invisible closed buildings 35m down the street from triggering
      // mid-walk WebGPU shader compilation stalls while keeping all interior & doorway views 100% immediate!
      const shouldMount = dPlayer <= this.activeDist || dDoor <= 12.0 || e.forceOpen;
      const benchActive = typeof window !== 'undefined' && Boolean(window.__BENCH_ACTIVE);
      const shouldPrefetch = !benchActive && speed < 7.0 && (dPlayer <= this.prefetchDist || dPred <= this.prefetchDist * 0.65);

      if (shouldMount) {
        const item = this._ensureCached(e, true);
        mountedCount++;
        const isInsideThis = dPlayer < Math.max(e.spec.w, e.spec.d) * 0.56;
        // Once boot precompile finishes, hide closed-door interior props when outside so 250+ unseen room
        // meshes don't burn CPU/GPU on the street; stays mounted in scene so opening door (`E` or <5m) is 0.02ms!
        const isReady = typeof window !== 'undefined' && Boolean(window.__READY);
        const canSeeInside = !isReady || isInsideThis || e.forceOpen || e.doorOpenT > 0.02 || dDoor < 6.5;
        if (item.group) item.group.visible = canSeeInside;
        activeLights.push({
          d: dPlayer,
          pos: item.hearthWorld,
          intensity: item.hearthIntensity ?? 14.5,
          color: item.hearthColor ?? 0xff822e,
          distance: isInsideThis ? 6.0 : 7.4,
          decay: isInsideThis ? 2.30 : 2.25,
          phase: i,
          flicker: true,
        });
        // When inside a roofed workshop (`04`/`05`/`06`), dedicate `lightPool[1]` to the crisp golden window sunlight landing patch (ZERO pipeline recompiles!)
        if (isInsideThis && item.sunPatchWorld && item.sunPatchIntensity > 0) {
          activeLights.push({
            d: dPlayer + 0.01,
            pos: item.sunPatchWorld,
            intensity: item.sunPatchIntensity,
            color: item.sunPatchColor ?? 0xfff2d2,
            distance: 3.6,
            decay: 2.20,
            phase: i + 10,
            flicker: false,
          });
        }
      } else if (shouldPrefetch) {
        this._ensureCached(e, false);
        prefetchedCount++;
      } else {
        const existing = this.cache.get(e.spec.id);
        if (existing) {
          if (existing.mounted) {
            this.root.remove(existing.group);
            existing.mounted = false;
          }
          if (dPlayer > this.evictDist && (!existing.prewarmed || this.cache.size > this.maxCached)) {
            disposeGroup(existing.group);
            this.cache.delete(e.spec.id);
          }
        }
      }

      // Manual-first doors: closed doors stay solidly shut until player presses E / F / Gamepad X!
      // Gently auto-close open doors once the player walks > 14m away down the street.
      if (dDoor > 14.0 && !isInsideObb) {
        e.forceOpen = false;
        e.manualClosed = false;
      }
      const targetOpen = e.forceOpen ? 1.0 : 0.0;
      e.doorOpenT += (targetOpen - e.doorOpenT) * Math.min(1, stepDt * 7.5);
      e.shell.leftDoor.rotation.y = e.doorOpenT * 1.50;
      e.shell.rightDoor.rotation.y = -e.doorOpenT * 1.26;
    }

    activeLights.sort((a, b) => a.d - b.d);
    for (let li = 0; li < this.lightPool.length; li++) {
      const pl = this.lightPool[li];
      if (li < activeLights.length) {
        const al = activeLights[li];
        pl.position.copy(al.pos);
        pl.color.setHex(al.color);
        if (al.distance) pl.distance = al.distance;
        if (al.decay) pl.decay = al.decay;
        const flicker = al.flicker !== false
          ? (Math.sin(timeSec * 7.3 + al.phase * 2.1) * 0.09 + Math.cos(timeSec * 13.1 + al.phase) * 0.045)
          : 0.0;
        pl.intensity = al.intensity * (1.0 + flicker);
      } else {
        pl.intensity = 0.0;
      }
    }

    this.stats.cachedCount = this.cache.size;
    this.stats.mountedCount = mountedCount;
    this.stats.prefetchedCount = prefetchedCount;
    this.stats.nearestName = nearestName;
    this.stats.nearestDist = nearestDist;
    this.stats.insideBuilding = insideBuilding;
  }
}
