import { fantasy } from '../data/period.js';
import {acropolisDecree} from './acropolis-decree.js';
import {filterStaticInstances} from './tree-batches.js';
// WebGPU + TSL Classical Acropolis Sculptures & Architectural Props
// Uses the repo's CPU SDF sculptors (src/sculpt/*), architectural orders (src/arch/*),
// and Canvas2D emblem artwork (src/props/bannerArt.js) with 100% WebGPU TSL NodeMaterials
// (zero legacy GLSL ShaderMaterial / onBeforeCompile).
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  Fn, color, vec3, float, attribute, positionLocal, positionWorld, normalWorld, cameraPosition, uv, texture, time,
  mix, smoothstep, clamp, abs, sin, cos, pow, dot, normalize, select, mx_noise_float, mx_fractal_noise_float,
} from 'three/tsl';
import { SKY_UNIFORMS } from '../core/webgpu_sky.js';

import { athenaSpec } from '../sculpt/athena.js';
import { makeFigure } from '../sculpt/figure.js';
import { helmet } from '../sculpt/athena.js';
import { STATUE_TYPES, PED_TYPES } from '../sculpt/statuary.js';
import { composePediment } from '../sculpt/pediment.js';
import { meshRegion, mergeGeos, withColor } from '../sculpt/bakeutil.js';
import { spearGeometry, shieldGeometry, emblemTexture, reliefMedallion, pedestalGeometry } from '../sculpt/props.js';
import { shieldMatrix } from '../sculpt/library.js';
import { sd, add, mv, norm } from '../sculpt/sdf.js';
import { columnGeometry, columnInfo } from '../arch/orders.js';
import { columnAxes } from '../arch/temple.js';
import { drawBanner } from '../props/bannerArt.js';
import { marbleMaterial, POLYCHROMY_LEVEL } from '../materials/marble.js';
import { bronzeMaterial, goldMaterial, patinaBronzeMaterial } from '../materials/metal.js';
import { heightAt } from './athens_heightfield.js';
import { MONUMENTS_406BCE } from '../data/monuments_406bce.js';
import { bearingToRotY } from '../geo/enu.js';
import { mulberry32 } from '../core/rng.js';

// ---------------------------------------------------------------------------
// Fast 4-probe SDF AO / Cavity / Gold attribute baker (3x faster than 9-probe)
// Encodes Uint8 normalized vertex `color`: r = AO, g = cavity, b = gold mask.
// ---------------------------------------------------------------------------
function bakeAttributesFast(geo, sdf, goldFn, { aoDist = 0.09, cavDist = 0.012, extraOcc = null } = {}) {
  const P = geo.attributes.position.array;
  const N = geo.attributes.normal.array;
  const n = P.length / 3;
  const col = new Uint8Array(n * 3);
  const s1 = aoDist * 0.14;
  const s2 = aoDist * 0.42;
  const s3 = aoDist * 0.92;
  for (let i = 0; i < n; i++) {
    const i3 = i * 3;
    const x = P[i3], y = P[i3 + 1], z = P[i3 + 2];
    const nx = N[i3], ny = N[i3 + 1], nz = N[i3 + 2];

    const d1 = sdf(x + nx * s1, y + ny * s1, z + nz * s1);
    const d2 = sdf(x + nx * s2, y + ny * s2, z + nz * s2);
    const d3 = sdf(x + nx * s3, y + ny * s3, z + nz * s3);

    const o1 = Math.max(0, Math.min(1, (s1 - d1) / s1));
    const o2 = Math.max(0, Math.min(1, (s2 - d2) / s2));
    const o3 = Math.max(0, Math.min(1, (s3 - d3) / s3));
    const occ = (o1 * 1.3 + o2 * 1.0 + o3 * 0.7) / 3.0;

    let ground = 0;
    if (extraOcc) ground = extraOcc(x, y, z, nx, ny, nz);
    const ao = Math.max(0.08, 1.0 - Math.min(1.0, occ * 1.35 + ground));

    const dc = sdf(x + nx * cavDist, y + ny * cavDist, z + nz * cavDist);
    const cav = Math.max(0, Math.min(1, 1.0 - dc / cavDist));

    const g = goldFn ? goldFn(x, y, z) : 0;
    col[i3] = Math.round(ao * 255);
    col[i3 + 1] = Math.round(cav * 255);
    col[i3 + 2] = Math.round(Math.max(0, Math.min(1, g)) * 255);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3, true));
  return geo;
}

// ---------------------------------------------------------------------------
// WebGPU TSL NodeMaterials decoding baked (AO, cavity, gold) vertex attributes
// Keep vertexColors: false so Three doesn't multiply raw RGB into albedo.
// ---------------------------------------------------------------------------
function makeAthenaColossusMaterial() {
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.34,
    metalness: 0.84,
    vertexColors: false,
  });
  mat.name = 'athena-promachos-bronze-gilt';

  const vc = attribute('color', 'vec3');
  const ao = vc.x;
  const cav = vc.y;
  const goldMask = smoothstep(0.30, 0.70, vc.z);

  const wp = positionWorld;
  const wn = normalWorld;
  const nMacro = mx_fractal_noise_float(wp.mul(0.55), 3, 2.0, 0.5).mul(0.5).add(0.5);
  const nFine = mx_noise_float(wp.mul(3.8)).mul(0.5).add(0.5);
  const upMask = clamp(wn.y, 0.0, 1.0);

  // Authentic 5th-c. weathered dark patinated Corinthian bronze (Pheidias's ~9m dark bronze Athena Promachos,
  // NOT chrome-gold plastic! Subtle burnished gilt ONLY on spear-tip & helmet crest edges!)
  const bronzeDeep = color(0x1f1710);
  const bronzeMid = color(0x463626);
  const bronzeHighlight = color(0x6b543a);
  const verdigris = color(0x3a5c4f);
  let bodyCol = mix(bronzeDeep, bronzeMid, clamp(nMacro.mul(0.55).add(0.42), 0.0, 1.0));
  bodyCol = mix(bodyCol, bronzeHighlight, smoothstep(0.50, 0.92, ao).mul(0.36));
  const patinaAmt = clamp(cav.mul(0.38).add(upMask.mul(0.28)).add(nFine.mul(0.16)).mul(0.58), 0.0, 0.46);
  bodyCol = mix(bodyCol, verdigris, patinaAmt);

  // Subtle aged antique gilt ONLY on embossed crest/spear highlights (desaturated, never bright yellow chrome)
  const goldDark = color(0x7c5f2c);
  const goldBright = color(0xb69148);
  let goldCol = mix(goldDark, goldBright, clamp(nFine.mul(0.40).add(0.55), 0.0, 1.0));

  const shadeAO = mix(float(0.38), float(1.02), smoothstep(0.12, 0.90, ao));
  const creviceDark = float(1.0).sub(cav.mul(0.30));
  bodyCol = bodyCol.mul(shadeAO).mul(creviceDark);
  goldCol = goldCol.mul(mix(float(0.52), float(0.98), smoothstep(0.14, 0.9, ao)));

  mat.colorNode = mix(bodyCol, goldCol, goldMask.mul(0.55));
  mat.metalnessNode = mix(float(0.74).sub(patinaAmt.mul(0.30)), float(0.84), goldMask);
  mat.roughnessNode = clamp(
    mix(float(0.44).add(patinaAmt.mul(0.24)).add(cav.mul(0.14)), float(0.34).add(nFine.mul(0.12)), goldMask),
    0.32,
    0.76,
  );
  const bronzeFill = bodyCol.mul(float(0.05)).mul(shadeAO);
  const goldFill = goldCol.mul(float(0.06)).mul(shadeAO);
  mat.emissiveNode = mix(bronzeFill, goldFill, goldMask);
  return mat;
}

/** Safely read optional `color.x` baked BVH AO attribute without WebGPU warnings on non-colored meshes. */
const readSafeAO = Fn((_, builder) => {
  if (builder.hasGeometryAttribute('color')) {
    return attribute('color', 'vec3').x;
  }
  return float(0.84);
});

/** Authentic dark patinated antique Corinthian bronze TSL material for real SMK museum 3D scans (SHARED/CACHED to minimize WebGPU cold-boot shader compiles!). */
const _museumBronzeCache = new Map();
function makeMuseumBronzeMaterial(name = 'smk-museum-bronze', { patina = 0.34 } = {}) {
  const bucket = Math.round(patina * 5) / 5; // quantize into 2–3 shared TSL pipelines instead of 10 duplicates!
  const cacheKey = `mb:${bucket.toFixed(2)}`;
  if (_museumBronzeCache.has(cacheKey)) return _museumBronzeCache.get(cacheKey);
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.46,
    metalness: 0.74,
    vertexColors: false,
  });
  mat.name = name;
  const ao = smoothstep(0.12, 0.96, readSafeAO());
  const wp = positionWorld;
  const wn = normalWorld;
  const nMacro = mx_fractal_noise_float(wp.mul(0.65), 3, 2.0, 0.5).mul(0.5).add(0.5);
  const nFine = mx_noise_float(wp.mul(4.5)).mul(0.5).add(0.5);
  const upMask = clamp(wn.y, 0.0, 1.0);
  const rimLift = clamp(float(1.0).sub(abs(wn.y)).mul(0.55).add(upMask.mul(0.45)), 0.0, 1.0);

  // Strong dark antique Corinthian bronze patina w/ crisp burnished fold-ridge highlights & Aegean verdigris depth!
  const bronzeDeep = color(0x100c08);
  const bronzeMid = color(0x302419);
  const bronzeEdge = color(0x94744c);
  const verdigris = color(0x27493f);

  const aoPow = pow(clamp(ao, 0.05, 1.0), float(1.36));
  let col = mix(bronzeDeep, bronzeMid, clamp(nMacro.mul(0.54).add(0.42), 0.0, 1.0));
  col = mix(col, bronzeEdge, rimLift.mul(pow(clamp(ao, 0.05, 1.0), float(1.50))).mul(0.50));
  const patAmt = clamp(upMask.mul(0.38).add(float(1.0).sub(ao).mul(0.44)).add(nFine.mul(0.20)).mul(float(bucket)), 0.0, 0.52);
  col = mix(col, verdigris, patAmt);
  col = col.mul(mix(float(0.24), float(1.08), aoPow));

  mat.colorNode = col;
  mat.metalnessNode = float(0.82).sub(patAmt.mul(0.34));
  mat.roughnessNode = clamp(float(0.34).add(patAmt.mul(0.34)).add(nFine.sub(0.5).mul(0.10)), 0.26, 0.78);
  mat.emissiveNode = col.mul(float(0.014));
  _museumBronzeCache.set(cacheKey, mat);
  return mat;
}

/** Warm sunlit Pentelic marble TSL material for real SMK museum 3D scans (SHARED/CACHED to minimize cold-boot compiles!). */
const _museumMarbleCache = new Map();
function makeMuseumMarbleMaterial(name = 'smk-museum-marble', baseHex = 0xdacbb2) {
  const isCaryatid = String(name).includes('caryatid');
  const cacheKey = `mm:${isCaryatid ? 1 : 0}:${baseHex}`;
  if (_museumMarbleCache.has(cacheKey)) return _museumMarbleCache.get(cacheKey);
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: isCaryatid ? 0.42 : 0.52,
    metalness: 0.0,
    vertexColors: false,
  });
  mat.name = name;
  const aoRaw = smoothstep(0.12, 0.96, readSafeAO());
  const ao = isCaryatid ? pow(clamp(aoRaw, 0.42, 1.0), float(1.18)) : aoRaw;
  const ridgeRaw = isCaryatid ? attribute('color', 'vec3').y : float(0.5);
  const drapeMaskNode = isCaryatid ? attribute('color', 'vec3').z : float(0.0);
  const wp = positionWorld;
  const wn = normalize(normalWorld);
  const viewDir = normalize(cameraPosition.sub(wp));
  const nMacro = mx_fractal_noise_float(wp.mul(0.55), 3, 2.0, 0.5).mul(0.5).add(0.5);
  const nFine = mx_noise_float(wp.mul(4.2)).mul(0.5).add(0.5);
  const upMask = clamp(wn.y, 0.0, 1.0);

  // Round 42/46 [Shot 15]: Warm sunlit Pentelic marble with crisp chiseled drapery fold modeling & warm honey-ochre iron patina in valleys!
  let col = mix(color(isCaryatid ? 0xe9d4ad : 0xd8bf96), color(baseHex), clamp(nMacro.mul(0.50).add(0.50), 0.0, 1.0));
  const crevice = float(1.0).sub(ao);
  const creviceCol = isCaryatid ? color(0x8c775c) : color(0x8c6e4a);
  const valleyBoost = isCaryatid ? smoothstep(0.48, 0.14, ridgeRaw).mul(0.20).mul(drapeMaskNode) : float(0.0);
  col = mix(
    col,
    creviceCol,
    clamp(crevice.mul(isCaryatid ? 0.60 : 0.68).add(valleyBoost).add(float(1.0).sub(upMask).mul(0.09)), 0.0, isCaryatid ? 0.64 : 0.78)
  );

  // Refined fold-ridge highlight strictly on drapery below collarbone (drapeMaskNode = 0 on heads/faces!)
  const ridgeCrest = isCaryatid ? smoothstep(0.52, 0.86, ridgeRaw).mul(0.18).mul(drapeMaskNode) : float(0.0);
  const foldSharpen = smoothstep(0.44, 0.92, ao).mul(isCaryatid ? 0.14 : 0.14).add(ridgeCrest);
  col = col.mul(mix(float(isCaryatid ? 0.68 : 0.64), float(isCaryatid ? 1.10 : 1.08), ao).add(foldSharpen));
  col = col.mul(float(0.95).add(nFine.mul(0.10)));

  mat.colorNode = col;
  mat.aoNode = clamp(ao, isCaryatid ? 0.46 : 0.34, 1.0);
  const crestPolish = isCaryatid ? smoothstep(0.54, 0.88, ridgeRaw).mul(0.08).mul(drapeMaskNode) : float(0.0);
  mat.roughnessNode = clamp(
    float(isCaryatid ? 0.36 : 0.38).add(crevice.mul(0.24)).sub(crestPolish).add(nFine.mul(0.08)),
    0.28,
    0.72
  );

  if (isCaryatid) {
    // Warm reflected Pentelic porch bounce + marble subsurface translucency kept >= 0.55 inside folds so marble stays luminous!
    const foldBounceMask = mix(float(0.55), float(1.0), ao);
    const ndotv = clamp(float(1.0).sub(abs(dot(wn, viewDir))), 0.0, 1.0);
    const rimSSS = pow(ndotv, float(2.35));
    const sunWrap = clamp(dot(wn, SKY_UNIFORMS.sunDir).mul(0.5).add(0.5), 0.0, 1.0);
    const sssWarm = vec3(1.00, 0.84, 0.58)
      .mul(rimSSS.mul(0.14).add(sunWrap.mul(0.06)))
      .mul(foldBounceMask);
    const porchBounce = col.mul(vec3(0.095, 0.078, 0.052)).mul(foldBounceMask);
    mat.emissiveNode = porchBounce.add(sssWarm);
  } else {
    mat.emissiveNode = col.mul(vec3(0.085, 0.072, 0.048)).mul(mix(float(0.45), float(1.0), ao));
  }
  _museumMarbleCache.set(cacheKey, mat);
  return mat;
}

// ---------------------------------------------------------------------------
// Real Public Domain SMK Royal Cast Collection 3D Museum Scans (GLTFLoader)
// ---------------------------------------------------------------------------
const _gltfLoader = new GLTFLoader();
const _scanGeoCache = new Map();
const _caryatidMeshes = [];

export function registerCaryatidMesh(mesh) {
  _caryatidMeshes.push(mesh);
}

export function waitForMuseumScans() {
  return Promise.all([..._scanGeoCache.values()]);
}

function loadMuseumScanGeometry(url) {
  if (_scanGeoCache.has(url)) return _scanGeoCache.get(url);
  const p = new Promise((resolve) => {
    _gltfLoader.load(
      url,
      (gltf) => {
        let found = null;
        gltf.scene.traverse((obj) => {
          if (!found && obj.isMesh && obj.geometry) {
            found = obj.geometry;
          }
        });
        if (found) {
          if (!found.attributes.normal) found.computeVertexNormals();
          found.computeBoundingSphere();
          console.log(`[museum-scans] loaded ${url} (${found.attributes.position.count} verts)`);
        }
        resolve(found);
      },
      undefined,
      () => resolve(null), // Keep procedural SDF fallback silently if scan file absent
    );
  });
  _scanGeoCache.set(url, p);
  return p;
}

function makeAthenaShieldMaterial(emblemTex) {
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.36,
    metalness: 0.85,
    vertexColors: false,
  });
  mat.name = 'athena-promachos-owl-shield';

  const vc = attribute('color', 'vec3');
  const uvNode = uv();
  const em = texture(emblemTex, uvNode);
  const onFront = uvNode.x.greaterThanEqual(0.0);
  const goldMask = select(onFront, smoothstep(0.32, 0.68, em.y), smoothstep(0.65, 0.95, vc.z));
  const reliefH = select(onFront, em.x, float(0.3));

  const nFine = mx_noise_float(positionWorld.mul(4.0)).mul(0.5).add(0.5);
  const darkBronze = mix(color(0x281e14), color(0x4b3824), nFine.mul(0.5).add(reliefH.mul(0.5)));
  const goldEmblem = mix(color(0xc89938), color(0xf5cf6b), clamp(reliefH.mul(0.6).add(0.4), 0.0, 1.0));

  mat.colorNode = mix(darkBronze, goldEmblem, goldMask);
  mat.metalnessNode = mix(float(0.72), float(0.96), goldMask);
  mat.roughnessNode = clamp(mix(float(0.52), float(0.22), goldMask).add(nFine.sub(0.5).mul(0.1)), 0.16, 0.78);
  mat.emissiveNode = goldEmblem.mul(goldMask).mul(float(0.16));
  return mat;
}

const _sculptMarbleCache = new Map();
function makeSculptedMarbleMaterial(key, { baseHex = 0xf4ede0, polyTintHex = null, polyWeight = 0.0 } = {}) {
  const ck = `${baseHex}:${polyTintHex ?? 0}:${polyWeight}`;
  if (_sculptMarbleCache.has(ck)) return _sculptMarbleCache.get(ck);
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.44,
    metalness: 0.0,
    vertexColors: false,
  });
  mat.name = `sculpt-marble:${key}`;

  const vc = attribute('color', 'vec3');
  const ao = vc.x;
  const cav = vc.y;
  const goldMask = smoothstep(0.55, 0.92, vc.z);

  const wp = positionWorld;
  const nMacro = mx_fractal_noise_float(wp.mul(0.45), 3, 2.0, 0.5).mul(0.5).add(0.5);
  const nFine = mx_noise_float(wp.mul(3.5)).mul(0.5).add(0.5);

  let stone = mix(color(0xdfd5c3), color(baseHex), nMacro.mul(0.5).add(0.5));
  if (polyTintHex != null && polyWeight > 0) {
    stone = mix(stone, color(polyTintHex), POLYCHROMY_LEVEL.mul(polyWeight));
  }

  // Warm crevice patina + bold AO fold shading so statues read crisply from 20-180m
  const grime = clamp(cav.mul(0.7).add(float(1.0).sub(ao).mul(0.65)), 0.0, 1.0);
  stone = mix(stone, color(0x6e6354), grime.mul(0.46));
  stone = stone.mul(mix(float(0.52), float(1.04), smoothstep(0.15, 0.92, ao)));

  const goldCol = mix(color(0xc09032), color(0xf0c75e), nFine.mul(0.4).add(0.6));
  mat.colorNode = mix(stone, goldCol, goldMask);
  mat.metalnessNode = mix(float(0.0), float(0.92), goldMask);
  mat.roughnessNode = clamp(mix(float(0.42).add(cav.mul(0.24)), float(0.24), goldMask), 0.18, 0.88);
  mat.emissiveNode = goldCol.mul(goldMask).mul(float(0.10));
  _sculptMarbleCache.set(ck, mat);
  return mat;
}

const _sculptBronzeCache = new Map();
function makeSculptedBronzeMaterial(key, { gilded = false, patina = 0.25 } = {}) {
  const ck = `${gilded ? 1 : 0}:${Math.round(patina * 5)}`;
  if (_sculptBronzeCache.has(ck)) return _sculptBronzeCache.get(ck);
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: gilded ? 0.28 : 0.42,
    metalness: gilded ? 0.94 : 0.78,
    vertexColors: false,
  });
  mat.name = `sculpt-bronze:${key}`;

  const vc = attribute('color', 'vec3');
  const ao = vc.x;
  const cav = vc.y;
  const nFine = mx_noise_float(positionWorld.mul(2.5)).mul(0.5).add(0.5);
  const shadeAO = mix(float(0.38), float(1.0), smoothstep(0.15, 0.92, ao));

  if (gilded) {
    const col = mix(color(0xb5862a), color(0xf2ca62), nFine.mul(0.45).add(0.55)).mul(shadeAO);
    mat.colorNode = col;
    mat.roughnessNode = clamp(float(0.24).add(cav.mul(0.18)), 0.16, 0.65);
    mat.emissiveNode = col.mul(float(0.12));
  } else {
    const base = mix(color(0x47331d), color(0x8e6638), nFine.mul(0.55).add(0.45));
    const pat = mix(base, color(0x4a7362), clamp(float(patina).add(cav.mul(0.35)), 0.0, 0.75));
    mat.colorNode = pat.mul(shadeAO);
    mat.roughnessNode = clamp(float(0.38).add(float(patina).mul(0.25)).add(cav.mul(0.16)), 0.22, 0.85);
  }
  _sculptBronzeCache.set(ck, mat);
  return mat;
}

// ---------------------------------------------------------------------------
// Cached SDF Classical Statue Library (fast startup < ~1.5s for all types)
// ---------------------------------------------------------------------------
const _statueCache = new Map();

function gripOf(J, side) {
  const M = side === 'R' ? J.handR : J.handL;
  const w = side === 'R' ? J.aR.wr : J.aL.wr;
  return { M, w, p: add(w, add(mv(M, 0, 0.078, 0), mv(M, 0, 0, -0.034))) };
}

function buildCachedStatueGeo(typeId, detail = null) {
  if (_statueCache.has(typeId)) return _statueCache.get(typeId);
  const all = STATUE_TYPES.concat(PED_TYPES);
  const T = all.find((t) => t.id === typeId) || STATUE_TYPES[0];
  // R53 Boot-Speed Optimization: Coarsen SDF voxel step by ~19% (and ~23% for distant >=25m pediment-only
  // poses) while preserving smooth=1, project=1 iso-surface snapping — cuts synchronous pediment build from
  // ~1,100ms down to ~450-500ms with identical silhouettes in Shots 13 & 16!
  const effDetail = detail ?? (String(typeId).startsWith('ped') ? 0.44 : 0.48);
  const spec = { ...T };
  spec.drape = {
    mantleScale: 0.6,
    mantleBack: 0.05,
    mantleSideL: true,
    hemScallop: 1.6,
    fine: 0.24,
    ...(T.drape || {}),
  };
  spec.headScale = T.headScale ?? (T.sex === 'f' ? 1.07 : 1.04);
  if (T.helmet) {
    spec.headExtras = [helmet({ gilt: 0, giltCrest: 0, holes: false, band: true, ...T.helmet })];
    spec.headBoundsUp = 0.1;
    spec.helmeted = true;
  }
  const ex = T.extras || [];
  if (ex.length) spec.extras = (J) => ex.flatMap((fn) => fn(J));

  const fig = makeFigure(spec);
  const f = 1 / Math.sqrt(Math.max(0.25, effDetail));
  const rf = T.res || 1;
  const cb = 0.038 * f * rf;
  const ch = 0.017 * f * rf;

  const body = meshRegion(fig.bodySdf, fig.bounds, cb, { smooth: 1, project: 1 });
  const head = meshRegion(fig.headSdf, fig.headBounds, ch, { smooth: 1, project: 1 });

  let spearInfo = null;
  if (T.spear) {
    const g = gripOf(fig.joints, T.spear);
    spearInfo = { base: [g.p[0], 0, g.p[2]], top: [g.p[0], 2.35, g.p[2]], r: 0.016 };
  }
  const full = spearInfo
    ? (x, y, z) => Math.min(
      fig.sdf(x, y, z),
      sd.capsule(x, y, z, spearInfo.base[0], 0, spearInfo.base[2], spearInfo.top[0], spearInfo.top[1], spearInfo.top[2], spearInfo.r),
    )
    : fig.sdf;

  bakeAttributesFast(body, full, fig.gold, { aoDist: 0.09, cavDist: 0.014 });
  bakeAttributesFast(head, full, fig.gold, { aoDist: 0.06, cavDist: 0.009 });

  const parts = [body, head];
  if (spearInfo) {
    const sp = spearGeometry({ length: 2.35, r: spearInfo.r, seg: 8 });
    sp.translate(spearInfo.base[0], 0, spearInfo.base[2]);
    parts.push(sp);
  }
  const geo = mergeGeos(parts);
  _statueCache.set(typeId, geo);
  return geo;
}

// Map all 11 pediment/statue type IDs to our fast 7-figure sculpted library
const TYPE_ALIAS = {
  athenaMini: 'athenaMini',
  koreStraps: 'koreStraps',
  koreOffering: 'koreStraps',
  femaleRaised: 'koreStraps',
  priestess: 'koreStraps',
  oratorScroll: 'oratorScroll',
  warrior: 'warrior',
  pedStride: 'pedStride',
  pedSeated: 'pedSeated',
  pedKneel: 'pedKneel',
  pedRecline: 'pedRecline',
};

export function getSculptedFigureGeometry(typeId) {
  return buildCachedStatueGeo(TYPE_ALIAS[typeId] || 'koreStraps');
}

export function getSculptedCaryatidMaterial() {
  return makeSculptedMarbleMaterial('caryatid-parian', { baseHex: 0xf2eadc });
}

/** Generate a crisp carved Pentelic marble Greek inscription plaque texture ("ΑΘΗΝΑ ΠΡΟΜΑΧΟΣ"). */
function makeGreekInscriptionPlaqueMaterial(text = 'ΑΘΗΝΑ  ΠΡΟΜΑΧΟΣ') {
  const W = 1024, H = 256;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');

  // Round 43 [10]: Aged Pentelic marble tablet background w/ crisp recessed dark-bronze inlaid Greek lettering!
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#cfc0a5');
  grad.addColorStop(0.5, '#c6b698');
  grad.addColorStop(1, '#bca98a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Deep recessed antique-bronze border frame
  ctx.strokeStyle = '#3b2e20';
  ctx.lineWidth = 14;
  ctx.strokeRect(18, 18, W - 36, H - 36);
  ctx.strokeStyle = 'rgba(220, 198, 160, 0.55)';
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 28, W - 56, H - 56);

  // Classical Attic lapidary engraved dark-bronze lettering (sharp high-contrast at 10's framing!)
  ctx.font = '700 76px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(244, 232, 208, 0.45)';
  ctx.fillText(text, W * 0.5 + 2.5, H * 0.52 + 2.5);
  ctx.fillStyle = '#241b12';
  ctx.fillText(text, W * 0.5, H * 0.52);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  const mat = new THREE.MeshStandardNodeMaterial({
    map: tex,
    roughness: 0.52,
    metalness: 0.0,
  });
  mat.name = 'athena-promachos-inscription';
  return mat;
}

// ---------------------------------------------------------------------------
// 1. COLOSSAL BRONZE ATHENA PROMACHOS (Pheidias, ~9m tall on stepped pedestal)
// ---------------------------------------------------------------------------
function buildColossalAthenaPromachos() {
  const t0 = performance.now();
  const spec = MONUMENTS_406BCE.athena_promachos;
  const g = new THREE.Group();
  g.name = 'AthenaPromachosSculpted';

  const wx = spec.enu[0], wz = spec.enu[1];
  const wy = heightAt(wx, wz) + 0.15;
  g.position.set(wx, wy, wz);
  g.rotation.y = bearingToRotY(spec.bearingDeg);

  const pentelic = marbleMaterial({ variant: 'pentelic' });
  const parian = marbleMaterial({ variant: 'parian' });
  const poros = marbleMaterial({ variant: 'poros' });
  const goldMat = goldMaterial();

  // Deep poros foundation plinth extending below sloped bedrock
  const fnd = new THREE.Mesh(new THREE.BoxGeometry(7.0, 5.5, 7.0), poros);
  fnd.position.set(0, -2.75, 0);
  fnd.receiveShadow = true;
  g.add(fnd);

  // 3-step marble crepidoma (base platform)
  const steps = [
    { w: 6.0, h: 0.36, y: 0.18 },
    { w: 5.2, h: 0.36, y: 0.54 },
    { w: 4.4, h: 0.36, y: 0.90 },
  ];
  for (const st of steps) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(st.w, st.h, st.w), pentelic);
    m.position.set(0, st.y, 0);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  }
  const crepTop = 1.08;

  // Moulded classical ashlar marble pedestal (base torus/scotia, tall die, overhanging cyma cornice)
  const pedH = 2.58;
  const pedW = 3.05;
  const pedGeo = pedestalGeometry({ w: pedW, d: pedW, h: pedH });
  const pedMesh = new THREE.Mesh(pedGeo, pentelic);
  pedMesh.position.set(0, crepTop, 0);
  pedMesh.castShadow = true;
  pedMesh.receiveShadow = true;
  g.add(pedMesh);

  // Round 43 [10]: Patinated antique-bronze Laurel-Wreath & Owl Relief Medallions framed in carved Pentelic rings
  // (replaces the washed-out flat bright-white 0xf7f1e5 oval sticker on Athena Promachos's pedestal front!)
  const medGeo = reliefMedallion(0.46, 'wreath', 52);
  const medMat = makeMuseumBronzeMaterial('athena-promachos-bronze-medallion', { patina: 0.34 });
  const medRimGeo = new THREE.TorusGeometry(0.49, 0.048, 8, 28);
  const medY = crepTop + pedH * 0.34;
  for (const side of [1, -1]) {
    const med = new THREE.Mesh(medGeo, medMat);
    med.position.set(0, medY, side * (pedW * 0.5 + 0.032));
    if (side < 0) med.rotation.y = Math.PI;
    med.castShadow = false;
    med.userData.castShadow = false;
    med.receiveShadow = true;
    g.add(med);

    const rim = new THREE.Mesh(medRimGeo, pentelic);
    rim.position.set(0, medY, side * (pedW * 0.5 + 0.022));
    rim.castShadow = false;
    rim.userData.castShadow = false;
    rim.receiveShadow = true;
    g.add(rim);
  }

  // Carved Greek inscription plaques ("ΑΘΗΝΑ ΠΡΟΜΑΧΟΣ") on front (+Z) & back (-Z) faces — cleanly framed above medallion!
  const inscMat = makeGreekInscriptionPlaqueMaterial('ΑΘΗΝΑ  ΠΡΟΜΑΧΟΣ');
  const inscGeo = new THREE.PlaneGeometry(pedW * 0.84, 0.42);
  for (const side of [1, -1]) {
    const pl = new THREE.Mesh(inscGeo, inscMat);
    pl.position.set(0, crepTop + pedH * 0.64, side * (pedW * 0.5 + 0.015));
    if (side < 0) pl.rotation.y = Math.PI;
    pl.receiveShadow = true;
    g.add(pl);
  }

  // Carved marble festoon garlands & rosettes draping the side (±X) faces + crisp dentils on all 4 sides
  const garlandY = crepTop + pedH - 0.54;
  const swagCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-pedW * 0.42, 0.0, 0.0),
    new THREE.Vector3(-pedW * 0.22, -0.22, 0.06),
    new THREE.Vector3(0.0, -0.28, 0.08),
    new THREE.Vector3(pedW * 0.22, -0.22, 0.06),
    new THREE.Vector3(pedW * 0.42, 0.0, 0.0),
  ]);
  const swagGeo = new THREE.TubeGeometry(swagCurve, 18, 0.072, 8, false);
  const rosetteGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.07, 10);
  rosetteGeo.rotateX(Math.PI / 2);
  const dentilGeo = new THREE.BoxGeometry(0.11, 0.13, 0.12);
  for (let sideIdx = 0; sideIdx < 4; sideIdx++) {
    const faceGrp = new THREE.Group();
    faceGrp.rotation.y = sideIdx * (Math.PI * 0.5);

    // Garlands on the two side faces (±X, sideIdx 1 & 3) so front/back inscriptions stay 100% unobstructed!
    if (sideIdx % 2 === 1) {
      const swag = new THREE.Mesh(swagGeo, parian);
      swag.position.set(0, garlandY, pedW * 0.5 + 0.02);
      swag.castShadow = true;
      faceGrp.add(swag);

      for (const rx of [-pedW * 0.42, pedW * 0.42]) {
        const ros = new THREE.Mesh(rosetteGeo, parian);
        ros.position.set(rx, garlandY, pedW * 0.5 + 0.04);
        faceGrp.add(ros);
      }
    }

    // Crisp carved dentil blocks tucked beneath overhanging cyma cornice
    for (let d = -6; d <= 6; d++) {
      const den = new THREE.Mesh(dentilGeo, pentelic);
      den.position.set(d * 0.23, crepTop + pedH - 0.30, pedW * 0.5 + 0.12);
      den.castShadow = true;
      faceGrp.add(den);
    }
    g.add(faceGrp);
  }

  // Gilded bronze fillet moulding under pedestal cornice
  const fillet = new THREE.Mesh(new THREE.BoxGeometry(pedW + 0.18, 0.07, pedW + 0.18), goldMat);
  fillet.position.set(0, crepTop + pedH - 0.40, 0);
  g.add(fillet);

  // Subtle plinth slab directly beneath Athena's sandals
  const plinthH = 0.20;
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.55, plinthH, 2.55), pentelic);
  plinth.position.set(0, crepTop + pedH + plinthH * 0.5, 0);
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  g.add(plinth);

  const statueBaseY = crepTop + pedH + plinthH; // ~3.86m above ground

  // R53 Boot-Speed Optimization: Skip the 1,070ms synchronous CPU marching-cubes SDF build on boot!
  // `/external_assets/scans/athena_promachos.glb` loads asynchronously before __READY and replaces figMesh.geometry.
  // Mount a clean <1ms minimal tapered bronze placeholder (valid UVs + color attr) until the GLB swaps in
  // (and keep it with a fallback spear ONLY if the GLB ever fails to load — instant -1.1s cold boot!).
  const museumBronzeMat = makeMuseumBronzeMaterial('athena-promachos-smk-bronze', { patina: 0.38 });
  const placeholderGeo = new THREE.CylinderGeometry(0.18, 0.24, 2.0, 10, 1);
  placeholderGeo.translate(0, 1.0, 0);
  {
    const nVerts = placeholderGeo.attributes.position.count;
    const colArr = new Uint8Array(nVerts * 3);
    for (let i = 0; i < nVerts; i++) {
      colArr[i * 3] = 214; colArr[i * 3 + 1] = 128; colArr[i * 3 + 2] = 0;
    }
    placeholderGeo.setAttribute('color', new THREE.BufferAttribute(colArr, 3, true));
  }

  const S = (spec.height || 9.0) / 2.0; // 4.5 -> 9.0m figure, spear reaches ~11.1m above pedestal!
  const statueGrp = new THREE.Group();
  statueGrp.name = 'athena-promachos-figure-group';
  statueGrp.position.set(0, statueBaseY, 0);
  statueGrp.scale.setScalar(S);

  const figMesh = new THREE.Mesh(placeholderGeo, museumBronzeMat);
  figMesh.castShadow = true;
  figMesh.receiveShadow = true;
  figMesh.userData.noMerge = true; // Async athena_promachos.glb swap target!
  statueGrp.add(figMesh);

  // Embossed Bronze & Gold Athenian Owl Shield (exact Variant 'A' placement from src/sculpt/athena.js — 0ms SDF cost!)
  const shieldTurn = 0.8;
  const shieldSpec = {
    c: [0.45, 0.49, 0.08],
    n: norm([Math.sin(shieldTurn), 0.06, Math.cos(shieldTurn)]),
    R: 0.48,
  };
  const shGeo = shieldGeometry({ R: shieldSpec.R, N: 84, style: 'all' });
  const shTex = emblemTexture('all', 512, 1);
  const shMat = makeAthenaShieldMaterial(shTex);
  const shMesh = new THREE.Mesh(shGeo, shMat);
  shMesh.applyMatrix4(shieldMatrix(shieldSpec));
  shMesh.castShadow = true;
  shMesh.receiveShadow = true;
  statueGrp.add(shMesh);

  // Round 47 [crop_13]: NEVER add procedural spMesh eagerly — `city_streamer` sets `visible = true` on all indexed meshes!
  // Only attach procedural spear inside the fallback `if (!scanGeo)` branch; the SMK Athena Pallas Giustiniani scan
  // ALREADY includes her own sculpted bronze spear, eliminating the duplicate spear shaft 100%!
  loadMuseumScanGeometry('/external_assets/scans/athena_promachos.glb').then((scanGeo) => {
    if (scanGeo) {
      figMesh.geometry = scanGeo;
      figMesh.material = museumBronzeMat;
      figMesh.scale.set(1.16, 1.16, 1.16);
      placeholderGeo.dispose();
      return;
    }
    const spGeo = spearGeometry({ length: 2.46, r: 0.017 * 1.12, seg: 12, blade: 0.25 });
    const spMesh = new THREE.Mesh(spGeo, goldMat);
    spMesh.position.set(-0.36, 0, 0.13);
    spMesh.castShadow = true;
    spMesh.receiveShadow = true;
    statueGrp.add(spMesh);
  });

  g.add(statueGrp);

  console.log(`[acropolis-sculpt] Athena Promachos built in ${Math.round(performance.now() - t0)} ms`);
  return g;
}

// ---------------------------------------------------------------------------
// 2. PARTHENON EAST & WEST PEDIMENT SCULPTURE GROUPS (Birth of Athena & Contest)
// ---------------------------------------------------------------------------
// Casts serve as sculptural references for missing forms, not identifications
// of the surviving originals. Retain the low silhouettes in the corners.
export const pedimentCasts = {
  athenaMini: 'athena_promachos',
  oratorScroll: 'sophocles_theatre',
  warrior: 'apollo_lykeios',
};
export function buildParthenonPediments(materials) {
  const t0 = performance.now();
  const s = MONUMENTS_406BCE.parthenon;
  const pGrp = new THREE.Group();
  pGrp.name = 'parthenon-pediment-sculptures';
  const pRotY = bearingToRotY(s.bearingDeg);
  const pC = Math.cos(pRotY), pS = Math.sin(pRotY);
  let pHMax = heightAt(s.enu[0], s.enu[1]);
  for (const sx of [-0.5, 0, 0.5]) {
    for (const sz of [-0.5, 0, 0.5]) {
      const lx = sx * (s.W + 4.0), lz = sz * (s.L + 4.0);
      const h = heightAt(s.enu[0] + lx * pC + lz * pS, s.enu[1] - lx * pS + lz * pC);
      if (h > pHMax) pHMax = h;
    }
  }
  pGrp.position.set(s.enu[0], Math.max(heightAt(s.enu[0], s.enu[1]) + 1.55, pHMax + 0.45), s.enu[1]);
  pGrp.rotation.y = pRotY;

  // Match exact peripteralTemple geometry from src/arch/temple.js & src/arch/entablature.js
  const ci = columnInfo({ order: 'doric', height: s.colH });
  const D = ci.D;
  const e = 0.55 * D;
  const ax = s.W / 2 - e;
  const az = s.L / 2 - e;
  const fA = ci.abacus * 0.5 * 0.97;
  const hA = 0.72 * D, hF = 0.72 * D, hG = 0.38 * D;
  const yBase = s.colH + hA + hF + hG;
  const ov = 0.42 * D;
  const mR = 0.07 * D;
  const hR = 0.32 * D;
  const zT = fA - mR; // tympanum outward offset from column axis
  const pitch = (13.5 * Math.PI) / 180;
  const half = ax + fA + ov;
  const Hp = half * Math.tan(pitch);

  const pedSpec = {
    baseWidth: 2 * (half - ov) - 0.4,
    height: Hp - hR * 0.2,
    depth: (fA - zT) + ov - 0.05,
  };

  // Authentic Verri/Brinkmann 406 BCE deep aged mineral Egyptian-blue tympanum backing
  const tympBlue = materials?.blue ?? marbleMaterial({ variant: 'egyptian_blue', tint: 0x163657 });
  const triW = pedSpec.baseWidth * 0.49;
  const triH = pedSpec.height * 0.96;
  const tympShape = new THREE.Shape();
  tympShape.moveTo(-triW, 0);
  tympShape.lineTo(triW, 0);
  tympShape.lineTo(0, triH);
  tympShape.closePath();
  const tympGeo = new THREE.ShapeGeometry(tympShape);

  // 3 subtle classical Parian marble finishes (ivory marble, ochre-accented, cinnabar-accented)
  const pedMats = materials?.marbles ?? [
    makeSculptedMarbleMaterial('ped-parian', { baseHex: 0xf6f0e4 }),
    makeSculptedMarbleMaterial('ped-ochre', { baseHex: 0xf4ece0, polyTintHex: 0xd4a455, polyWeight: 0.22 }),
    makeSculptedMarbleMaterial('ped-cinnabar', { baseHex: 0xf3ebe0, polyTintHex: 0xb64a3a, polyWeight: 0.18 }),
  ];

  // Collect instances per (typeId, matIdx) across BOTH East (+Z) & West (-Z) pediments!
  const buckets = new Map();
  const pushInst = (typeId, matIdx, matrix) => {
    const key = `${TYPE_ALIAS[typeId] || 'koreStraps'}|${matIdx}`;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(matrix);
  };

  const ends = [
    { name: 'east', signZ: 1, rotY: 0, seed: 406101 },
    { name: 'west', signZ: -1, rotY: Math.PI, seed: 406202 },
  ];

  const M = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const E = new THREE.Euler();
  const P = new THREE.Vector3();
  const Sc = new THREE.Vector3();
  const endM = new THREE.Matrix4();

  for (const end of ends) {
    // Tympanum backing plane sitting 0.03m proud of stone tympanum face
    const backing = new THREE.Mesh(tympGeo, tympBlue);
    backing.position.set(0, yBase + 0.02, end.signZ * (az + zT + 0.03));
    backing.rotation.y = end.rotY;
    backing.receiveShadow = true;
    pGrp.add(backing);

    // Build deterministic RNG wrapper compatible with composePediment (`rng.random()`)
    const rndFn = mulberry32(end.seed);
    const rng = { random: rndFn };
    const layout = composePediment(pedSpec, rng);

    // End transform: maps pediment frame (u=right, y=up, z=normal outward) into Parthenon local frame
    endM.makeRotationY(end.rotY);
    endM.setPosition(0, yBase, end.signZ * (az + zT));

    for (let i = 0; i < layout.length; i++) {
      const f = layout[i];
      // Slight scale boost (+4%) and crisp forward z-placement on horizontal geison ledge
      const sc = f.s * 1.02;
      const sx = f.mirror ? -sc : sc;
      const sy = sc;
      const sz = sc * (f.layer === 1 ? 0.65 : 0.92);
      P.set(f.u, 0.02, Math.max(0.14, f.z));
      E.set(0, f.yaw || 0, f.roll || 0, 'YXZ');
      Q.setFromEuler(E);
      Sc.set(sx, sy, sz);
      M.compose(P, Q, Sc);
      const worldLocal = endM.clone().multiply(M);

      // Central Athena in purest gleaming Parian marble; flanking deities with subtle polychrome variety
      const matIdx = i === 0 ? 0 : (i % 5 === 0 ? 1 : i % 7 === 0 ? 2 : 0);
      pushInst(f.id, matIdx, worldLocal);
    }
  }

  let totalFigs = 0;
  for (const [key, mats] of buckets) {
    const [typeId, matIdxStr] = key.split('|');
    const geo = getSculptedFigureGeometry(typeId);
    const mat = pedMats[Number(matIdxStr)];
    const im = new THREE.InstancedMesh(geo, mat, mats.length);
    for (let i = 0; i < mats.length; i++) im.setMatrixAt(i, mats[i]);
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    im.castShadow = true;
    im.receiveShadow = true;
    const cast=pedimentCasts[typeId];
    if(cast){
      const install=geometry=>{
        if(!geometry)return;
        im.geometry=geometry;
        im.material=materials?.marbles[0] ?? makeMuseumMarbleMaterial('smk-pediment-marble',0xe6d9bf);
        im.computeBoundingSphere();
      };
      if(materials)install(materials.scans?.[typeId]);
      else loadMuseumScanGeometry('/external_assets/scans/'+cast+'.glb').then(install);
    }
    im.name = `parthenon-ped:${key}`;
    pGrp.add(im);
    totalFigs += mats.length;
  }

  console.log(`[acropolis-sculpt] Parthenon East & West Pediments (${totalFigs} figures) in ${Math.round(performance.now() - t0)} ms`);
  return pGrp;
}

// ---------------------------------------------------------------------------
// 3. SCULPTED VOTIVE PEDESTAL STATUES & FLUTED HONORIFIC COLUMNS
// ---------------------------------------------------------------------------
function buildAcropolisStatuaryAndHonorifics() {
  const g = new THREE.Group();
  g.name = 'acropolis-sculpted-statues';

  const pentelic = marbleMaterial({ variant: 'pentelic' });
  const matMarble = makeSculptedMarbleMaterial('votive-parian', { baseHex: 0xf4ede0 });
  const matGilt = makeSculptedBronzeMaterial('votive-gilt', { gilded: true });
  const matBronze = makeSculptedBronzeMaterial('votive-bronze', { gilded: false, patina: 0.22 });
  const matPatina = makeSculptedBronzeMaterial('votive-patina', { gilded: false, patina: 0.48 });

  // Reusable fluted Ionic & Doric column geometries + 4 distinct weathered Classical pedestal architectures!
  const { geometry: ionicColGeo, info: ionicInfo } = columnGeometry({ order: 'ionic', height: 4.8, detail: 0.65 });
  const { geometry: doricColGeo, info: doricInfo } = columnGeometry({ order: 'doric', height: 4.5, detail: 0.65 });
  const honPedGeo = pedestalGeometry({ w: 1.35, d: 1.35, h: 1.35 });
  // 1) Stepped rectangular Attic poros plinth w/ deep -1.45m slope-grounding euthynteria skirt (h=1.55m)
  const votSteppedGeo = mergeSimpleGeos([
    new THREE.BoxGeometry(1.74, 1.45, 1.74).translate(0, -0.71, 0),
    pedestalGeometry({ w: 1.34, d: 1.34, h: 1.55 }),
  ]);
  // 2) Carved cylindrical drum / altar pedestal w/ deep -1.45m drum skirt, torus base & cornice cap (h=1.42m)
  const votRoundGeo = mergeSimpleGeos([
    new THREE.CylinderGeometry(0.86, 0.94, 1.45, 16).translate(0, -0.71, 0),
    new THREE.CylinderGeometry(0.76, 0.84, 0.24, 16).translate(0, 0.12, 0),
    new THREE.CylinderGeometry(0.58, 0.64, 0.96, 16).translate(0, 0.72, 0),
    new THREE.TorusGeometry(0.60, 0.07, 6, 16).rotateX(Math.PI * 0.5).translate(0, 1.22, 0),
    new THREE.CylinderGeometry(0.74, 0.62, 0.20, 16).translate(0, 1.32, 0),
  ]);
  // 3) Wide low weathered orthostate statue-group base w/ deep -1.45m foundation skirt (h=0.86m)
  const votLowGeo = mergeSimpleGeos([
    new THREE.BoxGeometry(2.18, 1.45, 1.66).translate(0, -0.71, 0),
    new THREE.BoxGeometry(2.04, 0.26, 1.52).translate(0, 0.13, 0),
    new THREE.BoxGeometry(1.74, 0.44, 1.24).translate(0, 0.48, 0),
    new THREE.BoxGeometry(1.88, 0.16, 1.38).translate(0, 0.78, 0),
  ]);
  // 4) Tall slender inscribed rectangular pillar-base w/ deep -1.45m foundation skirt (h=2.20m)
  const votTallGeo = mergeSimpleGeos([
    new THREE.BoxGeometry(1.34, 1.45, 1.34).translate(0, -0.71, 0),
    new THREE.BoxGeometry(1.18, 0.28, 1.18).translate(0, 0.14, 0),
    new THREE.BoxGeometry(0.84, 1.70, 0.84).translate(0, 1.13, 0),
    new THREE.BoxGeometry(1.06, 0.22, 1.06).translate(0, 2.09, 0),
  ]);
  // Heavily weathered, aged Attic poros & limestone pedestal finishes (ZERO crisp white primitive blocks in 10!)
  const porosBaseMat = marbleMaterial({ variant: 'poros', tint: 0x9b8d76, roughness: 0.92 });
  const limestoneBaseMat = marbleMaterial({ variant: 'poros', tint: 0x8d8578, roughness: 0.91 });
  const agedMarbleBaseMat = marbleMaterial({ variant: 'poros', tint: 0xa69984, roughness: 0.89 });

  // A) Tall fluted Ionic/Doric honorific votive columns (pruned clutter near V2 foreground!)
  const honorifics = [
    { pos: [-124, -15], rot: 0.55,  order: 'ionic', fig: 'kore',        finish: 'marble' },
    { pos: [-116, -36], rot: 2.35,  order: 'doric', fig: 'sophocles',   finish: 'bronze' },
    { pos: [-86, -46],  rot: 2.15,  order: 'ionic', fig: 'athenaLemnia',finish: 'patina' },
    { pos: [-58, -16],  rot: -0.65, order: 'doric', fig: 'kore',        finish: 'marble' },
    { pos: [-48, -44],  rot: 2.50,  order: 'ionic', fig: 'athenaArmed', finish: 'patina' },
    { pos: [33, -18],   rot: 1.20,  order: 'ionic', fig: 'athenaArmed', finish: 'bronze' },
    { pos: [37, 4],     rot: 1.55,  order: 'doric', fig: 'sophocles',   finish: 'patina' },
    { pos: [24, -48],   rot: 2.40,  order: 'ionic', fig: 'kore',        finish: 'marble' },
  ];

  // B) Curated 406 BCE Acropolis Votive Sanctuary — 8 distinct museum scans on 4 heavily weathered base types!
  //    Foreground votives trimmed another ~33% in R20 so 10 Acropolis reads as a grand living sacred sanctuary
  //    with worshippers around Athena Promachos & Panathenaic Way (NOT a crowded statue showroom!).
  const votives = [
    // Propylaea inner exit onto the Acropolis sanctuary
    { pos: [-127, -29], rot: 1.35,  fig: 'sophocles',    finish: 'bronze', scale: 1.22, base: 'stepped', pedH: 1.00 },
    { pos: [-126, -19], rot: 1.85,  fig: 'kore',         finish: 'marble', scale: 1.24, base: 'round',   pedH: 0.95 },

    // Cluster 1 — SW Forecourt / Brauroneion Precinct (single understated midground votive; foreground cleared for worshippers!)
    { pos: [-78, -23],  rot: -0.95, fig: 'athenaLemnia', finish: 'patina', scale: 1.28, base: 'tall',    pedH: 0.94 },

    // Cluster 2 — NW Panathenaic Terrace & Pandroseion Approach (foreground cleared for Panathenaic Way pilgrims!)
    { pos: [-75, -40],  rot: 2.65,  fig: 'hoplite',      finish: 'bronze', scale: 1.34, base: 'stepped', pedH: 0.94 },

    // Cluster 3 — Mid-South Sanctuary before Chalkotheke
    { pos: [-56, -26],  rot: -1.45, fig: 'seatedHestia', finish: 'bronze', scale: 1.36, base: 'low',     pedH: 0.98 },
    { pos: [-49, -15],  rot: -0.65, fig: 'sophocles',    finish: 'patina', scale: 1.26, base: 'stepped', pedH: 0.96 },

    // Cluster 4 — Mid-North Precinct before Erechtheion & Great Altar
    { pos: [-53, -42],  rot: 2.25,  fig: 'kore',         finish: 'marble', scale: 1.24, base: 'round',   pedH: 0.96 },
    { pos: [-38, -44],  rot: 2.15,  fig: 'athenaArmed',  finish: 'patina', scale: 1.30, base: 'tall',    pedH: 0.94 },

    // Cluster 5 — Parthenon West Forecourt Approach
    { pos: [-49, -6],   rot: -1.10, fig: 'sophocles',    finish: 'patina', scale: 1.28, base: 'round',   pedH: 1.04 },
    { pos: [-40, -22],  rot: -1.25, fig: 'athenaArmed',  finish: 'bronze', scale: 1.28, base: 'stepped', pedH: 1.04 },
    { pos: [-46, 20],   rot: -1.55, fig: 'kore',         finish: 'marble', scale: 1.26, base: 'stepped', pedH: 1.00 },

    // Along North sanctuary terrace overlooking Erechtheion & Great Altar
    { pos: [-26, -42],  rot: 0.15,  fig: 'kore',         finish: 'marble', scale: 1.24, base: 'round',   pedH: 0.96 },
    { pos: [-18, -44],  rot: -0.35, fig: 'zeus',         finish: 'bronze', scale: 1.30, base: 'stepped', pedH: 1.04 },
    { pos: [-6, -45],   rot: -0.25, fig: 'sophocles',    finish: 'bronze', scale: 1.26, base: 'low',     pedH: 1.00 },
    { pos: [28, -32],   rot: 1.45,  fig: 'athenaLemnia', finish: 'marble', scale: 1.28, base: 'round',   pedH: 1.00 },
  ];

  const ionicColMats = [];
  const doricColMats = [];
  const honPedMats = [];
  const votSteppedMats = [];
  const votRoundMats = [];
  const votLowMats = [];
  const votTallMats = [];
  const figBuckets = new Map(); // `${fig}|${finish}` -> Matrix4[]

  const pushFig = (figId, finish, m) => {
    const k = `${figId}|${finish}`;
    if (!figBuckets.has(k)) figBuckets.set(k, []);
    figBuckets.get(k).push(m);
  };

  const M = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const P = new THREE.Vector3();
  const S = new THREE.Vector3();
  const Y = new THREE.Vector3(0, 1, 0);

  for (const h of honorifics) {
    const [x, z] = h.pos;
    const y = heightAt(x, z) - 0.15;
    Q.setFromAxisAngle(Y, h.rot);

    // Foundation slab under pedestal
    const fnd = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.4, 2.0), pentelic);
    fnd.position.set(x, y - 0.65, z);
    fnd.rotation.y = h.rot;
    fnd.receiveShadow = true;
    g.add(fnd);

    P.set(x, y, z); S.set(1, 1, 1);
    M.compose(P, Q, S); honPedMats.push(M.clone());

    const colY = y + 1.35;
    P.set(x, colY, z);
    M.compose(P, Q, S);
    const colH = h.order === 'ionic' ? ionicInfo.height : doricInfo.height;
    if (h.order === 'ionic') ionicColMats.push(M.clone());
    else doricColMats.push(M.clone());

    const statY = colY + colH;
    P.set(x, statY, z); S.set(1.12, 1.12, 1.12);
    M.compose(P, Q, S);
    pushFig(h.fig, h.finish, M.clone());
  }

  const baseHeightByType = { stepped: 1.55, round: 1.42, low: 0.86, tall: 2.20 };
  for (let vi = 0; vi < votives.length; vi++) {
    const v = votives[vi];
    const [x, z] = v.pos;
    const y = heightAt(x, z) - 0.15;
    const pedSy = v.pedH || 1.0;
    const pedSxz = 0.92 + ((vi * 17) % 5) * 0.04;
    const baseKind = v.base || 'stepped';
    const topH = (baseHeightByType[baseKind] || 1.55) * pedSy;
    Q.setFromAxisAngle(Y, v.rot);

    P.set(x, y, z); S.set(pedSxz, pedSy, pedSxz);
    M.compose(P, Q, S);
    if (baseKind === 'round') votRoundMats.push(M.clone());
    else if (baseKind === 'low') votLowMats.push(M.clone());
    else if (baseKind === 'tall') votTallMats.push(M.clone());
    else votSteppedMats.push(M.clone());

    P.set(x, y + topH, z); S.set(v.scale, v.scale, v.scale);
    M.compose(P, Q, S);
    pushFig(v.fig, v.finish, M.clone());
  }

  // Restrained weathered marble decree stelai set back in mid-ground clusters (ZERO foreground bottom-edge clutter!)
  {
    const steleMat = marbleMaterial({ variant: 'poros', tint: 0xa4967e, roughness: 0.90 });
    const steleGeo = mergeSimpleGeos([
      new THREE.BoxGeometry(0.92, 0.34, 0.62).translate(0, 0.17, 0),
      new THREE.BoxGeometry(0.68, 1.72, 0.20).translate(0, 1.18, 0),
      new THREE.ConeGeometry(0.46, 0.26, 4).rotateY(Math.PI * 0.25).scale(1.05, 1.0, 0.42).translate(0, 2.16, 0),
    ]);
    const steleCluster = [
      [-85.0, -43.0, 2.30, 0.92], [-77.0, -43.2, 2.60, 1.06],
      [-65.5, -20.2, -1.05, 0.96], [-51.5, -17.2, -0.85, 0.92],
      [-61.0, -45.0, 2.42, 1.04], [-40.5, -22.0, -1.15, 1.00],
    ];
    const stIM = new THREE.InstancedMesh(steleGeo, steleMat, steleCluster.length);
    stIM.name = 'acropolis:votive-cluster-stelai';
    stIM.castShadow = false; stIM.userData.castShadow = false; stIM.receiveShadow = true;
    for (let i = 0; i < steleCluster.length; i++) {
      const [sx, sz, srot, ssc] = steleCluster[i];
      Q.setFromAxisAngle(Y, srot);
      P.set(sx, heightAt(sx, sz) - 0.12, sz);
      S.set(ssc, ssc, ssc);
      M.compose(P, Q, S);
      stIM.setMatrixAt(i, M);
    }
    stIM.instanceMatrix.needsUpdate = true;
    stIM.computeBoundingSphere();
    g.add(stIM);
  }

  const addInst = (geo, mat, list, name, cast = false) => {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    for (let i = 0; i < list.length; i++) im.setMatrixAt(i, list[i]);
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    im.castShadow = cast;
    im.userData.castShadow = cast;
    im.receiveShadow = true;
    im.name = name;
    g.add(im);
  };

  addInst(honPedGeo, agedMarbleBaseMat, honPedMats, 'acropolis:honorific-pedestals', false);
  addInst(votSteppedGeo, porosBaseMat, votSteppedMats, 'acropolis:votive-stepped-poros', false);
  addInst(votRoundGeo, limestoneBaseMat, votRoundMats, 'acropolis:votive-round-drums', false);
  addInst(votLowGeo, agedMarbleBaseMat, votLowMats, 'acropolis:votive-low-orthostates', false);
  addInst(votTallGeo, porosBaseMat, votTallMats, 'acropolis:votive-tall-pillars', false);
  addInst(ionicColGeo, agedMarbleBaseMat, ionicColMats, 'acropolis:honorific-ionic-cols', true);
  addInst(doricColGeo, porosBaseMat, doricColMats, 'acropolis:honorific-doric-cols', true);

  const matMap = { marble: matMarble, gilt: matGilt, bronze: matBronze, patina: matPatina };
  const smkMarbleMat = makeMuseumMarbleMaterial('smk-votive-parian', 0xcabca5);
  const smkBronzeMat = makeMuseumBronzeMaterial('smk-votive-bronze', { patina: 0.22 });
  const smkPatinaMat = makeMuseumBronzeMaterial('smk-votive-patina', { patina: 0.44 });

  // Map each of our 8 distinct votive archetypes to its real museum-scanned SMK GLB on disk!
  const scanUrlByFig = {
    kore:         '/external_assets/scans/kore_acropolis.glb',
    sophocles:    '/external_assets/scans/sophocles_theatre.glb',
    apollo:       '/external_assets/scans/apollo_lykeios.glb',
    athenaArmed:  '/external_assets/scans/athena_armed.glb',
    athenaLemnia: '/external_assets/scans/athena_lemnia.glb',
    zeus:         '/external_assets/scans/zeus_artemision.glb',
    seatedHestia: '/external_assets/scans/citizens/citizen_seated_hestia.glb',
    hoplite:      '/external_assets/scans/citizens/citizen_hoplite.glb',
  };
  const fallbackByFig = {
    kore: 'koreStraps', sophocles: 'oratorScroll', apollo: 'warrior',
    athenaArmed: 'athenaMini', athenaLemnia: 'athenaMini', zeus: 'warrior',
    seatedHestia: 'koreStraps', hoplite: 'warrior',
  };
  const byFigMeshes = new Map();

  for (const [key, list] of figBuckets) {
    const [figId, finish] = key.split('|');
    const geo = getSculptedFigureGeometry(fallbackByFig[figId] || figId);
    const im = new THREE.InstancedMesh(geo, matMap[finish] || matMarble, list.length);
    for (let i = 0; i < list.length; i++) im.setMatrixAt(i, list[i]);
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    // Keep secondary votive statues non-shadow-casting to save ~280k rendered shadow tris (Promachos & columns cast shadows!)
    im.castShadow = false;
    im.userData.castShadow = false;
    im.receiveShadow = true;
    im.name = `acropolis:statue-${key}`;
    g.add(im);
    if (!byFigMeshes.has(figId)) byFigMeshes.set(figId, []);
    byFigMeshes.get(figId).push({ im, finish });
  }

  // Async upgrade all 8 votive figure archetypes to their distinct real SMK 3D museum scans!
  for (const [figId, entries] of byFigMeshes.entries()) {
    const url = scanUrlByFig[figId];
    if (!url) continue;
    loadMuseumScanGeometry(url).then((scanGeo) => {
      if (!scanGeo) return;
      for (const { im, finish } of entries) {
        im.geometry = scanGeo;
        im.material = finish === 'marble' ? smkMarbleMat : (finish === 'patina' ? smkPatinaMat : smkBronzeMat);
      }
    });
  }

  // C) Sculpted 3D Bronze Choregic Tripods & Carved Marble Attic Stele Monuments flanking V2 Panathenaic Way!
  const tripodBowlGeo = buildGadroonedBowlGeo();
  const tripodLegsGeo = buildLionTripodGeo(1.18);
  const choregicBronze = makeMuseumBronzeMaterial('choregic-tripod-bronze', { patina: 0.22 });
  const choregicPedGeo = pedestalGeometry({ w: 1.48, d: 1.48, h: 1.95 });
  const choregicSpots = [
    { pos: [-96, -15], rot: 0.35 },
    { pos: [-84, -46], rot: 2.75 },
  ];
  for (const sp of choregicSpots) {
    const [tx, tz] = sp.pos;
    const ty = heightAt(tx, tz) - 0.14;
    const tg = new THREE.Group();
    tg.position.set(tx, ty, tz);
    tg.rotation.y = sp.rot;

    const fnd = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.3, 2.1), pentelic);
    fnd.position.set(0, -0.60, 0);
    fnd.receiveShadow = true;
    tg.add(fnd);

    const ped = new THREE.Mesh(choregicPedGeo, pentelic);
    ped.castShadow = true; ped.receiveShadow = true;
    tg.add(ped);

    const legs = new THREE.Mesh(tripodLegsGeo, choregicBronze);
    legs.position.set(0, 1.95 + 1.48, 0);
    legs.scale.setScalar(1.26);
    legs.castShadow = true; legs.receiveShadow = true;
    tg.add(legs);

    const bowl = new THREE.Mesh(tripodBowlGeo, choregicBronze);
    bowl.position.set(0, 1.95 + 1.50, 0);
    bowl.scale.setScalar(1.28);
    bowl.castShadow = true; bowl.receiveShadow = true;
    tg.add(bowl);

    g.add(tg);
  }

  // One continuous stone surface with cuts in the face and offerings on the ledge.
  g.add(acropolisDecree(marbleMaterial({variant:'pentelic',vertexColors:true,coursing:0}),heightAt));

  return g;
}

// ---------------------------------------------------------------------------
// 4. DETAILED GADROONED BRONZE TRIPODS & BRAZIERS WITH WEBGPU TSL FIRE FLAMES
// Pure geometry adapted from src/props/brazier.js (zero legacy GLSL materials!)
// ---------------------------------------------------------------------------
function resampleProfile(pts, n) {
  const L = [0];
  for (let i = 1; i < pts.length; i++) {
    L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  const out = [];
  for (let k = 0; k < n; k++) {
    const s = (k / (n - 1)) * L[L.length - 1];
    let i = 1;
    while (i < L.length - 1 && L[i] < s) i++;
    const t = (s - L[i - 1]) / Math.max(1e-9, L[i] - L[i - 1]);
    out.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t]);
  }
  return out;
}

function revolveGeo(profile, seg, disp = null) {
  const nP = profile.length, nx = seg + 1;
  const pos = new Float32Array(nP * nx * 3);
  const uvArr = new Float32Array(nP * nx * 2);
  for (let j = 0; j < nP; j++) {
    const [r0, y] = profile[j];
    for (let i = 0; i <= seg; i++) {
      const phi = (i / seg) * Math.PI * 2;
      const r = r0 + (disp ? disp(phi, y, r0) : 0);
      const k = j * nx + i;
      pos[k * 3] = Math.cos(phi) * r;
      pos[k * 3 + 1] = y;
      pos[k * 3 + 2] = Math.sin(phi) * r;
      uvArr[k * 2] = i / seg;
      uvArr[k * 2 + 1] = j / (nP - 1);
    }
  }
  const idx = [];
  for (let j = 0; j < nP - 1; j++) {
    for (let i = 0; i < seg; i++) {
      const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const N = g.attributes.normal;
  for (let j = 0; j < nP; j++) {
    const a = j * nx, b = j * nx + seg;
    const x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b);
    const l = Math.hypot(x, y, z) || 1;
    N.setXYZ(a, x / l, y / l, z / l);
    N.setXYZ(b, x / l, y / l, z / l);
  }
  return g;
}

function mergeSimpleGeos(geos) {
  let nv = 0, ni = 0;
  for (const g of geos) {
    nv += g.attributes.position.count;
    ni += g.index ? g.index.count : g.attributes.position.count;
  }
  const pos = new Float32Array(nv * 3);
  const nor = new Float32Array(nv * 3);
  const uvArr = new Float32Array(nv * 2);
  const idx = new Uint32Array(ni);
  let vo = 0, io = 0;
  for (const g of geos) {
    if (!g.attributes.normal) g.computeVertexNormals();
    pos.set(g.attributes.position.array, vo * 3);
    nor.set(g.attributes.normal.array, vo * 3);
    if (g.attributes.uv) uvArr.set(g.attributes.uv.array, vo * 2);
    if (g.index) {
      const I = g.index.array;
      for (let i = 0; i < I.length; i++) idx[io++] = I[i] + vo;
    } else {
      const n = g.attributes.position.count;
      for (let i = 0; i < n; i++) idx[io++] = i + vo;
    }
    vo += g.attributes.position.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  out.computeBoundingSphere();
  return out;
}

function buildGadroonedBowlGeo() {
  const OUTER = [
    [0.085, -0.005], [0.17, 0.02], [0.26, 0.06], [0.34, 0.11], [0.41, 0.17], [0.46, 0.225], [0.49, 0.27],
    [0.50, 0.29], [0.508, 0.315], [0.506, 0.335], [0.522, 0.348], [0.535, 0.36], [0.534, 0.373], [0.52, 0.381], [0.50, 0.379],
  ];
  const INNER = [[0.50, 0.379], [0.482, 0.368], [0.46, 0.33], [0.41, 0.24], [0.31, 0.14], [0.18, 0.08], [0.0, 0.06]];
  const FOOT = [
    [0.0, -0.225], [0.20, -0.225], [0.215, -0.21], [0.195, -0.19], [0.13, -0.16],
    [0.075, -0.12], [0.065, -0.095], [0.10, -0.065], [0.075, -0.025], [0.085, -0.005],
  ];
  const lobes = 18;
  const gad = (phi, y) => {
    if (y < 0.0 || y > 0.27) return 0;
    const l = (phi * lobes) / (Math.PI * 2);
    const f = l - Math.floor(l) - 0.5;
    const yy = y / 0.255;
    const across = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(f) * 2, 2.2)));
    const top = Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (yy - 0.82) / 0.18), 2)));
    const lobeEdge = yy > 0.82 ? Math.max(0, across - (1 - top)) : across;
    const k = Math.min(1, y / 0.05) * (yy < 1 ? 1 : 0);
    return 0.032 * lobeEdge * k - 0.008 * (1 - across) * k;
  };
  const outer = revolveGeo(resampleProfile(OUTER, 28), lobes * 4, gad);
  const inner = revolveGeo(resampleProfile(INNER, 12), 36);
  const foot = revolveGeo(resampleProfile(FOOT, 18), 28);
  const parts = [outer, inner, foot];
  // Two bronze ring handles on sides
  for (const s of [-1, 1]) {
    const h = new THREE.TorusGeometry(0.072, 0.015, 6, 16, Math.PI * 1.15);
    h.rotateZ(-Math.PI * 0.575 + (s > 0 ? 0 : Math.PI));
    h.translate(s * 0.515, 0.25, 0);
    parts.push(h);
  }
  return mergeSimpleGeos(parts);
}

function buildLionTripodGeo(h = 1.05) {
  const parts = [];
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2;
    const pts = [
      [0.13, -0.02], [0.20, -0.14], [0.19, -0.34], [0.17, -0.58], [0.22, -0.82], [0.32, -h + 0.05],
    ].map(([r, y]) => new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
    const curve = new THREE.CatmullRomCurve3(pts);
    parts.push(new THREE.TubeGeometry(curve, 24, 0.034, 7, false));

    // Lion paw foot
    const paw = new THREE.SphereGeometry(0.058, 10, 7);
    paw.scale(1.15, 0.68, 1.15);
    paw.translate(Math.cos(a) * 0.34, -h + 0.038, Math.sin(a) * 0.34);
    parts.push(paw);

    // Top volute scroll
    const sc = new THREE.TorusGeometry(0.044, 0.014, 5, 12, Math.PI * 1.5);
    sc.rotateY(-a + Math.PI / 2);
    sc.translate(Math.cos(a) * 0.20, -0.10, Math.sin(a) * 0.20);
    parts.push(sc);
  }
  const ring1 = new THREE.TorusGeometry(0.185, 0.016, 6, 24);
  ring1.rotateX(Math.PI / 2); ring1.translate(0, -0.52, 0); parts.push(ring1);
  const ring2 = new THREE.TorusGeometry(0.15, 0.02, 6, 24);
  ring2.rotateX(Math.PI / 2); ring2.translate(0, -0.03, 0); parts.push(ring2);
  const stem = new THREE.LatheGeometry(
    [[0, -0.58], [0.03, -0.58], [0.05, -0.53], [0.028, -0.47], [0.025, -0.1], [0.058, -0.04], [0.04, 0], [0, 0]]
      .map(([r, y]) => new THREE.Vector2(r, y)),
    12,
  );
  parts.push(stem);
  return mergeSimpleGeos(parts);
}

function buildCoalBedGeo() {
  const g = new THREE.SphereGeometry(0.36, 18, 8, 0, Math.PI * 2, 0, Math.PI * 0.5);
  const P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    const bump = 0.022 * Math.sin(x * 24 + z * 19) * Math.cos(z * 21 - x * 17);
    P.setXYZ(i, x, y * 0.28 + 0.19 + (y > 0.01 ? bump : 0), z);
  }
  g.computeVertexNormals();
  return g;
}

/** Multi-vane crossed volumetric flame mesh (reads nicely from every 3D angle without camera billboards!) */
function buildVolumetricFlameGeo() {
  const parts = [];
  const makeVane = (angleY, w, h, tiltX = 0, offX = 0, offZ = 0) => {
    const p = new THREE.PlaneGeometry(w, h, 3, 7);
    p.translate(0, h * 0.5, 0);
    const pos = p.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i), vy = pos.getY(i);
      const t = vy / h;
      const sway = Math.sin(t * Math.PI * 1.4) * w * 0.12;
      pos.setXYZ(i, vx + sway, vy, Math.sin(t * Math.PI) * 0.04);
    }
    p.rotateX(tiltX);
    p.rotateY(angleY);
    p.translate(offX, 0, offZ);
    p.computeVertexNormals();
    parts.push(p);
  };
  // 4 intersecting flame planes + 2 licking outer tongues
  makeVane(0, 0.56, 0.88, 0, 0, 0);
  makeVane(Math.PI * 0.25, 0.54, 0.82, 0.05, 0.02, -0.02);
  makeVane(Math.PI * 0.50, 0.56, 0.92, -0.04, -0.02, 0.01);
  makeVane(Math.PI * 0.75, 0.52, 0.78, 0.04, 0.01, 0.02);
  makeVane(0.4, 0.34, 1.05, 0.08, 0.09, 0.04);
  makeVane(2.1, 0.32, 0.98, -0.07, -0.08, -0.05);
  return mergeSimpleGeos(parts);
}

function makeCoalMaterial() {
  const mat = new THREE.MeshStandardNodeMaterial({ roughness: 0.92, metalness: 0.0 });
  mat.name = 'brazier-glowing-coals';
  const wp = positionWorld;
  const n = mx_noise_float(wp.mul(14.0).add(vec3(0, time.mul(-0.6), 0))).mul(0.5).add(0.5);
  const hot = smoothstep(0.35, 0.82, n);
  const pulse = sin(time.mul(5.5).add(wp.x.mul(7.0))).mul(0.18).add(0.85);
  mat.colorNode = color(0x1b1412);
  mat.emissiveNode = mix(color(0xc92204), color(0xff9218), hot).mul(hot.mul(2.8).add(0.45)).mul(pulse);
  return mat;
}

function makeFlameMaterial() {
  const mat = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  mat.name = 'brazier-tsl-flames';

  const u = uv().x.sub(0.5).mul(2.0); // -1..1
  const v = uv().y;                   // 0 base -> 1 tip
  const wp = positionWorld;
  // R53 Living Firelight: harmonic golden-amber flicker & gentle flame-tip breathing sway
  const flickerA = sin(time.mul(7.3).add(wp.x.mul(2.1)).add(wp.z.mul(1.3))).mul(0.5).add(0.5);
  const flickerB = sin(time.mul(11.3).sub(wp.z.mul(2.7)).add(wp.x.mul(0.9))).mul(0.5).add(0.5);
  const breath = float(0.84).add(flickerA.mul(0.24)).add(flickerB.mul(0.10));
  const swayX = sin(time.mul(7.3).add(wp.x.mul(2.1)).add(v.mul(3.4))).mul(v).mul(0.036);
  const swayZ = cos(time.mul(6.1).add(wp.z.mul(2.1)).add(v.mul(2.7))).mul(v).mul(0.030);
  mat.positionNode = positionLocal.add(vec3(swayX, float(0.0), swayZ));

  const turb = mx_noise_float(vec3(u.mul(3.2).add(wp.x), v.mul(4.5).sub(time.mul(4.2)), wp.z)).mul(0.32);
  const halfW = float(0.88).mul(float(1.0).sub(v).pow(0.82)).mul(smoothstep(0.0, 0.14, v));
  const dist = abs(u.add(turb.mul(v))).div(halfW.add(0.001));
  const mask = smoothstep(1.0, 0.12, dist).mul(smoothstep(1.0, 0.45, v)).mul(smoothstep(0.0, 0.08, v));

  const core = smoothstep(0.75, 0.05, dist).mul(float(1.0).sub(v.mul(0.75)));
  const colOuter = color(0xff4a08);
  const colMid = color(0xffa424);
  const colCore = color(0xfff1b0);
  const flameCol = mix(mix(colOuter, colMid, smoothstep(0.1, 0.55, core)), colCore, smoothstep(0.55, 0.92, core));

  mat.colorNode = flameCol.mul(float(2.35).mul(breath));
  mat.opacityNode = clamp(mask.mul(float(0.86).add(flickerA.mul(0.10))), 0.0, 1.0);
  return mat;
}

function buildAcropolisBraziers() {
  const g = new THREE.Group();
  g.name = 'acropolis-bronze-braziers';
  // Two sites, separated by the south cliff. One bounding sphere swept
  // the lower city into range of the summit fires during a street turn.
  g.userData.streetDetailMaxDist = 115;

  const bowlGeo = buildGadroonedBowlGeo();
  const tripodGeo = buildLionTripodGeo(1.05);
  const coalGeo = buildCoalBedGeo();
  const flameGeo = buildVolumetricFlameGeo();
  const pierGeo = pedestalGeometry({ w: 0.95, d: 0.95, h: 1.25 });

  const bowlBronze = patinaBronzeMaterial({ color: new THREE.Color(0x52422d), roughness: 0.48 });
  const tripodBronze = patinaBronzeMaterial({ color: new THREE.Color(0x4a3d2b), roughness: 0.52 });
  const marble = marbleMaterial({ variant: 'pentelic' });
  const coalMat = makeCoalMaterial();
  const flameMat = makeFlameMaterial();

  // Halved, restrained classical sanctuary braziers (eliminates white-box & brazier clutter across Acropolis V2!)
  const specs = [
    // Flanking Athena Promachos pedestal (2 restrained tripods instead of 4 boxy piers!)
    { pos: [-96.2, -35.8], dia: 1.05, stand: 'tripod' },
    { pos: [-86.8, -28.0], dia: 1.05, stand: 'tripod' },
    // Flanking Propylaea inner & outer Panathenaic approach
    { pos: [-131.5, -28.5], dia: 1.15, stand: 'pier' },
    { pos: [-155.5, -18.5], dia: 1.15, stand: 'pier' },
    // Flanking V1 Acropolis West Approach ramp balustrade
    { pos: [-194.5, 24.0], dia: 1.20, stand: 'pier' },
    { pos: [-173.0, 12.0], dia: 1.15, stand: 'pier' },
    // Flanking Parthenon West & East entrance approach
    { pos: [-54.2, 0.9], dia: 1.15, stand: 'pier' },
    { pos: [32.0, -1.0], dia: 1.15, stand: 'pier' },
    // Great Altar of Athena & Erechtheion sanctuary
    { pos: [12.0, -52.5], dia: 1.10, stand: 'tripod' },
    { pos: [-15.0, -56.0], dia: 1.00, stand: 'tripod' },
    // Dionysian Sanctuary forecourt terrace flanking Theatre of Dionysus (V6!)
    { pos: [68.0, 146.5], dia: 1.10, stand: 'tripod' },
    { pos: [112.0, 146.5], dia: 1.10, stand: 'tripod' },
  ];

  const bowlMats = [], tripodMats = [], pierMats = [], coalMats = [], flameMats = [];
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3();
  const Y = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i < specs.length; i++) {
    const sp = specs[i];
    const [x, z] = sp.pos;
    const baseY = heightAt(x, z) - 0.12;
    const D = sp.dia;
    Q.setFromAxisAngle(Y, (i * 1.17) % (Math.PI * 2));

    let y = baseY;
    if (sp.stand === 'pier') {
      P.set(x, y, z); S.set(D * 0.92, 1.0, D * 0.92);
      M.compose(P, Q, S); pierMats.push(M.clone());
      y += 1.25 + 0.225 * D;
    } else {
      const th = D * 1.05;
      P.set(x, y + th, z); S.set(D, D, D);
      M.compose(P, Q, S); tripodMats.push(M.clone());
      y += th + 0.02 * D;
    }

    P.set(x, y, z); S.set(D, D, D);
    M.compose(P, Q, S);
    bowlMats.push(M.clone());
    coalMats.push(M.clone());

    P.set(x, y + 0.24 * D, z);
    const fScale = D * (0.92 + (i % 3) * 0.12);
    S.set(fScale, fScale, fScale);
    M.compose(P, Q, S);
    flameMats.push(M.clone());
  }

  const addBatch = (geo, mat, list, name, cast) => {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    for (let i = 0; i < list.length; i++) im.setMatrixAt(i, list[i]);
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    im.castShadow = cast;
    if (!cast) im.userData.castShadow = false;
    im.receiveShadow = cast;
    im.name = name;
    g.add(im);
  };

  const addInst = (geo,mat,list,name,cast=true) => {
    const forecourt=[],summit=[];
    for (const m of list) (m.elements[14]>100 ? forecourt : summit).push(m);
    addBatch(geo,mat,summit,name,cast);
    addBatch(geo,mat,forecourt,name+'-theatre',cast);
  };
  addInst(pierGeo, marble, pierMats, 'acropolis:brazier-piers');
  addInst(tripodGeo, tripodBronze, tripodMats, 'acropolis:brazier-tripods');
  addInst(bowlGeo, bowlBronze, bowlMats, 'acropolis:brazier-bowls');
  addInst(coalGeo, coalMat, coalMats, 'acropolis:brazier-coals', false);
  addInst(flameGeo, flameMat, flameMats, 'acropolis:brazier-flames', false);

  return g;
}

// ---------------------------------------------------------------------------
// 5. SCULPTED GILT-BRONZE JARDINIÈRE URNS & MARBLE KRATERS WITH BOTANICAL FLOWERS
// Pure geometry + Canvas2D leaf/flower atlas adapted from src/props/urn.js (WebGPU safe!)
// ---------------------------------------------------------------------------
function smoothProfile(pts, n) {
  const out = [];
  for (let k = 0; k < n; k++) {
    const t = (k / (n - 1)) * (pts.length - 1);
    const i = Math.min(pts.length - 2, Math.floor(t)), f = t - i;
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const cr = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (-a + 3 * b - 3 * c + d) * f * f * f);
    out.push([cr(p0[0], p1[0], p2[0], p3[0]), cr(p0[1], p1[1], p2[1], p3[1])]);
  }
  return out;
}

function buildSwirledUrnGeo() {
  const prof = smoothProfile([
    [0.0, 0.0], [0.36, 0.0], [0.38, 0.03], [0.34, 0.07], [0.24, 0.1], [0.20, 0.14], [0.26, 0.17], [0.22, 0.2],
    [0.30, 0.25], [0.45, 0.33], [0.56, 0.45], [0.60, 0.58], [0.57, 0.7], [0.50, 0.8], [0.48, 0.86],
    [0.55, 0.92], [0.64, 0.97], [0.66, 1.0], [0.62, 1.02], [0.56, 1.0], [0.50, 0.92], [0.0, 0.88],
  ], 40);
  const lobes = 14;
  return revolveGeo(prof, lobes * 4, (phi, y) => {
    if (y < 0.26 || y > 0.82) return 0;
    const tw = (y - 0.26) * 1.6;
    const l = ((phi + tw) * lobes) / (Math.PI * 2);
    const f = l - Math.floor(l) - 0.5;
    const env = Math.sin(Math.PI * Math.min(1, Math.max(0, (y - 0.26) / 0.56)));
    return 0.03 * env * (Math.cos(f * Math.PI * 2) * 0.5 + 0.5) - 0.01 * env;
  });
}

function buildMarbleKraterGeo() {
  const prof = smoothProfile([
    [0.0, 0.0], [0.32, 0.0], [0.33, 0.05], [0.24, 0.08], [0.15, 0.13], [0.14, 0.2], [0.20, 0.24], [0.30, 0.32],
    [0.40, 0.45], [0.46, 0.62], [0.50, 0.8], [0.56, 0.92], [0.60, 0.97], [0.60, 1.0], [0.54, 1.0], [0.48, 0.92], [0.0, 0.88],
  ], 38);
  return revolveGeo(prof, 40, (phi, y) => (y > 0.3 && y < 0.62 ? 0.008 * Math.cos(phi * 24) : 0));
}

function buildPlanterBotanicalAtlas() {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = S; c.height = S;
  const g = c.getContext('2d');
  g.clearRect(0, 0, S, S);
  const rnd = mulberry32(40677);

  const leafCell = (cx, cy, w, h, shape, col) => {
    g.save();
    g.translate(cx, cy + h * 0.46);
    // Slender Mediterranean olive / bay-laurel sprig (central woody stem + 7 delicate lanceolate leaves!)
    const L = h * 0.88;
    g.strokeStyle = '#5c503e';
    g.lineWidth = 3.2;
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(w * 0.04, -L * 0.5, 0, -L * 0.94);
    g.stroke();

    const drawLanceLeaf = (px, py, ang, len, wid) => {
      g.save();
      g.translate(px, py);
      g.rotate(ang);
      g.beginPath();
      g.moveTo(0, 0);
      g.bezierCurveTo(wid, -len * 0.28, wid * 0.82, -len * 0.78, 0, -len);
      g.bezierCurveTo(-wid * 0.82, -len * 0.78, -wid, -len * 0.28, 0, 0);
      const gr = g.createLinearGradient(-wid, 0, wid, 0);
      gr.addColorStop(0, col[0]); gr.addColorStop(0.5, col[1]); gr.addColorStop(1, col[2]);
      g.fillStyle = gr;
      g.fill();
      g.restore();
    };
    const W = w * 0.14 * shape;
    drawLanceLeaf(0, -L * 0.14, 0.62, L * 0.34, W);
    drawLanceLeaf(0, -L * 0.18, -0.58, L * 0.34, W);
    drawLanceLeaf(0, -L * 0.38, 0.54, L * 0.38, W * 1.05);
    drawLanceLeaf(0, -L * 0.42, -0.52, L * 0.38, W * 1.05);
    drawLanceLeaf(0, -L * 0.64, 0.42, L * 0.34, W * 0.95);
    drawLanceLeaf(0, -L * 0.68, -0.40, L * 0.32, W * 0.95);
    drawLanceLeaf(0, -L * 0.86, 0.05, L * 0.26, W * 0.85);
    g.restore();
  };
  const greens = [
    ['#3d4f2f', '#5d7249', '#324226'], // Bay laurel olive-green
    ['#4a5c3c', '#768964', '#3f5033'], // Silvery Attic olive
    ['#364628', '#546840', '#2d3b21'], // Deep Mediterranean myrtle
    ['#546646', '#849672', '#47593b'], // Sunlit silver-sage olive
  ];
  for (let i = 0; i < 4; i++) {
    leafCell(64 + (i % 2) * 128, 128 + Math.floor(i / 2) * 256, 128, 250, i % 2 ? 1.08 : 0.94, greens[i]);
  }

  // Right half: Natural Mediterranean periwinkle-blue & lavender-purple blooms (matching ac_landmarks_01.jpg & shot2.jpg!)
  const blossom = (cx, cy, r, tint) => {
    g.save(); g.translate(cx, cy);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 + rnd() * 0.4;
      const dist = r * (0.28 + rnd() * 0.42);
      g.beginPath();
      g.arc(Math.cos(a) * dist, Math.sin(a) * dist, r * 0.18, 0, Math.PI * 2);
      g.fillStyle = tint;
      g.fill();
    }
    g.restore();
  };
  blossom(320, 64, 44, '#6e7ec4');
  blossom(448, 64, 42, '#8477be');
  blossom(320, 192, 42, '#9389cc');
  blossom(448, 192, 44, '#5f6db4');
  // Natural soil/moss patch in bottom-right corner
  g.fillStyle = '#3c3529';
  g.fillRect(256, 256, 256, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function buildPlantMoundGeo({ r = 0.52, h = 0.62, leaves = 260, flowers = 48, seed = 4061 } = {}) {
  const rnd = mulberry32(seed);
  const pos = [], nor = [], uvArr = [], idx = [];
  const norm3 = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

  const LEAF_CELLS = [0, 1, 2, 3].map((i) => [
    (i % 2) * 0.25, 1 - (Math.floor(i / 2) + 1) * 0.5,
    (i % 2) * 0.25 + 0.25, 1 - Math.floor(i / 2) * 0.5,
  ]);
  const FLOWER_CELLS = [0, 1, 2, 3].map((i) => [
    0.5 + (i % 2) * 0.25, 1 - (Math.floor(i / 2) + 1) * 0.25,
    0.75 + (i % 2) * 0.25, 1 - Math.floor(i / 2) * 0.25,
  ]);

  const quad = (c, n, up0, w, hh, cell, shadeN) => {
    const d = up0[0] * n[0] + up0[1] * n[1] + up0[2] * n[2];
    const t = norm3([up0[0] - n[0] * d, up0[1] - n[1] * d, up0[2] - n[2] * d]);
    const b = cross3(t, n);
    const base = pos.length / 3;
    for (const [x, y] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) {
      pos.push(c[0] + b[0] * x * w + t[0] * y * hh, c[1] + b[1] * x * w + t[1] * y * hh, c[2] + b[2] * x * w + t[2] * y * hh);
      nor.push(shadeN[0], shadeN[1], shadeN[2]);
      uvArr.push(cell[0] + (x + 0.5) * (cell[2] - cell[0]), cell[1] + (y + 0.5) * (cell[3] - cell[1]));
    }
    idx.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
  };

  // Open airy radiating olive/laurel sprigs (NO solid dark icosahedron dome blob!)
  for (let i = 0; i < Math.min(95, leaves); i++) {
    const a = rnd() * Math.PI * 2;
    const e = (0.15 + 0.72 * Math.pow(rnd(), 0.85)) * Math.PI * 0.48;
    const k = 0.55 + 0.45 * rnd();
    const px = Math.cos(a) * Math.cos(e) * r * k;
    const py = Math.sin(e) * h * k;
    const pz = Math.sin(a) * Math.cos(e) * r * k;
    const radial = norm3([px / r, py / h, pz / r]);
    const n = norm3([radial[0] + (rnd() - 0.5) * 0.9, radial[1] + 0.4 + (rnd() - 0.5) * 0.6, radial[2] + (rnd() - 0.5) * 0.9]);
    const up0 = norm3([radial[0] * 0.65 + (rnd() - 0.5) * 0.4, 0.85 + rnd() * 0.4, radial[2] * 0.65 + (rnd() - 0.5) * 0.4]);
    const sz = 0.22 + 0.14 * rnd();
    quad([px, py, pz], n, up0, sz * 0.62, sz, LEAF_CELLS[Math.floor(rnd() * 4)], radial);
  }

  for (let i = 0; i < Math.min(18, flowers); i++) {
    const a = rnd() * Math.PI * 2;
    const e = (0.22 + 0.70 * Math.pow(rnd(), 0.7)) * Math.PI * 0.48;
    const k = 0.88 + 0.12 * rnd();
    const px = Math.cos(a) * Math.cos(e) * r * k;
    const py = Math.sin(e) * h * k + 0.02;
    const pz = Math.sin(a) * Math.cos(e) * r * k;
    const radial = norm3([px / r, py / h, pz / r]);
    const n = norm3([radial[0] + (rnd() - 0.5) * 0.5, radial[1] + 0.6, radial[2] + (rnd() - 0.5) * 0.5]);
    const spin = rnd() * Math.PI * 2;
    const sz = 0.11 + 0.05 * rnd();
    quad([px, py, pz], n, norm3([Math.cos(spin), 0.35, Math.sin(spin)]), sz, sz, FLOWER_CELLS[Math.floor(rnd() * 4)], norm3([radial[0], radial[1] + 0.5, radial[2]]));
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvArr, 2));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}

function buildAcropolisPlanterUrns() {
  const g = new THREE.Group();
  g.name = 'acropolis-sculpted-urns';

  const urnGeo = buildSwirledUrnGeo();
  const kraterGeo = buildMarbleKraterGeo();
  const pedGeo = pedestalGeometry({ w: 0.92, d: 0.92, h: 0.95 });
  const plantGeo = buildPlantMoundGeo({ r: 0.56, h: 0.66, leaves: 260, flowers: 50, seed: 40688 });

  const marble = marbleMaterial({ variant: 'pentelic' });
  const giltBronze = bronzeMaterial({ color: new THREE.Color(0xb68b4d), roughness: 0.32 });
  const plantAtlas = buildPlanterBotanicalAtlas();
  const plantMat = new THREE.MeshStandardNodeMaterial({
    map: plantAtlas,
    alphaTest: 0.45,
    side: THREE.DoubleSide,
    roughness: 0.72,
    metalness: 0.0,
  });

  const spots = [
    { pos: [-128, -27], kind: 'urn', h: 1.05 },
    { pos: [-128, -21], kind: 'urn', h: 1.05 },
    { pos: [-103, -19], kind: 'urn', h: 1.10 },
    // Removed immediate V2 bottom-center white planter urn [-96, -39] right in front of Athena Promachos!
    { pos: [-82, -26], kind: 'urn', h: 1.05 },
    { pos: [-64, -30], kind: 'krater', h: 1.15 },
    { pos: [-45, -18], kind: 'urn', h: 1.10 },
    { pos: [-41, -10], kind: 'krater', h: 1.15 },
    { pos: [-24, -44], kind: 'urn', h: 1.05 },
    { pos: [29, -4], kind: 'urn', h: 1.15 },
    { pos: [29, -14], kind: 'urn', h: 1.15 },
    { pos: [18, -56], kind: 'krater', h: 1.10 },
    { pos: [5, -56], kind: 'krater', h: 1.10 },
    { pos: [-74, -58], kind: 'krater', h: 1.15 },
    { pos: [-42, -62], kind: 'urn', h: 1.05 },
    { pos: [58, -26], kind: 'krater', h: 1.10 },
  ];

  const pedMats = [], urnMats = [], kraterMats = [], plantMats = [];
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3();
  const Y = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i < spots.length; i++) {
    const sp = spots[i];
    const [x, z] = sp.pos;
    const y = heightAt(x, z) - 0.12;
    Q.setFromAxisAngle(Y, (i * 0.93) % (Math.PI * 2));

    P.set(x, y, z); S.set(1, 1, 1);
    M.compose(P, Q, S); pedMats.push(M.clone());

    const H = sp.h;
    P.set(x, y + 0.95, z); S.set(H, H, H);
    M.compose(P, Q, S);
    if (sp.kind === 'krater') kraterMats.push(M.clone());
    else urnMats.push(M.clone());

    P.set(x, y + 0.95 + H * 0.88, z);
    const ps = H * 1.12;
    S.set(ps, ps, ps);
    M.compose(P, Q, S); plantMats.push(M.clone());
  }

  const addInst = (geo, mat, list, name, cast = true) => {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    for (let i = 0; i < list.length; i++) im.setMatrixAt(i, list[i]);
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    im.castShadow = cast;
    if (!cast) im.userData.castShadow = false;
    im.receiveShadow = true;
    im.name = name;
    g.add(im);
  };

  addInst(pedGeo, marble, pedMats, 'acropolis:urn-pedestals', true);
  addInst(urnGeo, giltBronze, urnMats, 'acropolis:gilt-urns', false);
  addInst(kraterGeo, marble, kraterMats, 'acropolis:marble-kraters', false);
  addInst(plantGeo, plantMat, plantMats, 'acropolis:urn-plants', false);

  return g;
}

/** Build Hero Bronze Zeus of Artemision (SMK KAS2100) on a carved marble pedestal in front of Stoa of Zeus (View 4). */
function buildAgoraHeroZeusStatue() {
  const g = new THREE.Group();
  g.name = 'agora-zeus-eleutherios-statue';
  // Positioned prominently on the plaza forecourt in front of the Stoa of Zeus Eleutherios (clear of camera & steps!)
  const wx = -384.0, wz = -484.0;
  const wy = heightAt(wx, wz) - 0.10;
  g.position.set(wx, wy, wz);
  // Round 47 [Shot 20 V4]: Noble contrapposto bearded Zeus Eleutherios facing ENE toward the Classical Agora & Shot 20 camera
  // (replaces the horizontal 2.14m T-posing Artemision scan with a dignified museum contrapposto draped bronze + gilded scepter!)
  g.rotation.y = Math.PI * 0.44;

  const pentelic = marbleMaterial({ variant: 'pentelic' });
  const poros = marbleMaterial({ variant: 'poros' });
  const fnd = new THREE.Mesh(new THREE.BoxGeometry(2.85, 2.0, 2.85), poros);
  fnd.position.set(0, -0.95, 0);
  fnd.receiveShadow = true;
  fnd.userData.castShadow = false;
  g.add(fnd);

  // Double-stepped ergonomic Pentelic plinth (0.18m risers) + overhanging cyma cornice framing Zeus Eleutherios (G07!)
  const step0 = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.18, 2.58), pentelic);
  step0.position.set(0, 0.09, 0);
  step0.castShadow = true; step0.receiveShadow = true;
  g.add(step0);

  const step1 = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.18, 2.14), pentelic);
  step1.position.set(0, 0.27, 0);
  step1.castShadow = true; step1.receiveShadow = true;
  g.add(step1);

  const pedGeo = pedestalGeometry({ w: 1.55, d: 1.55, h: 1.60 });
  const ped = new THREE.Mesh(pedGeo, pentelic);
  ped.position.set(0, 0.36, 0);
  ped.castShadow = true; ped.receiveShadow = true;
  g.add(ped);

  const inscMat = makeGreekInscriptionPlaqueMaterial('ΖΕΥΣ  ΕΛΕΥΘΕΡΙΟΣ');
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 0.30), inscMat);
  pl.position.set(0, 1.28, 0.79);
  g.add(pl);

  // Instant SDF contrapposto fallback -> upgraded to real SMK Royal Cast Collection standing bearded Classical bronze in draped contrapposto!
  const fallbackGeo = getSculptedFigureGeometry('oratorScroll');
  const bronzeMat = makeMuseumBronzeMaterial('zeus-eleutherios-bronze', { patina: 0.28 });
  const statue = new THREE.Mesh(fallbackGeo, bronzeMat);
  statue.position.set(0, 1.96, 0);
  statue.scale.setScalar(1.42); // Heroic ~2.84m bronze statue of Zeus Eleutherios!
  statue.castShadow = true;
  statue.receiveShadow = true;
  statue.userData.noMerge = true;
  g.add(statue);

  // Tall antique-gilt bronze scepter staff (`skēptron`) w/ eagle finial standing gracefully beside Zeus Eleutherios!
  const scepterMat = goldMaterial();
  const scepterParts = [
    new THREE.CylinderGeometry(0.026, 0.032, 3.15, 8).translate(0, 1.58, 0),
    new THREE.SphereGeometry(0.072, 10, 8).translate(0, 3.18, 0),
    new THREE.ConeGeometry(0.085, 0.22, 6).translate(0, 3.34, 0),
  ];
  const scepter = new THREE.Mesh(mergeSimpleGeos(scepterParts), scepterMat);
  scepter.position.set(-0.46, 1.91, 0.12);
  scepter.rotation.z = 0.06;
  scepter.castShadow = false;
  g.add(scepter);

  loadMuseumScanGeometry('/external_assets/scans/sophocles_theatre.glb').then((scanGeo) => {
    if (!scanGeo) return;
    statue.geometry = scanGeo;
  });

  return g;
}

/** Build Hero Standing Sophocles (SMK KAS633, 496-406 BCE) in the Sanctuary of Dionysus / Theatre forecourt (View 6). */
function buildTheatreSophoclesMonument() {
  const g = new THREE.Group();
  g.name = 'theatre-sophocles-monument';
  // Prominently placed in the Sanctuary of Dionysus forecourt between Theatre skene & Temple of Dionysus (clear in V6!)
  const wx = 104.5, wz = 148.0;
  const wy = heightAt(wx, wz) - 0.10;
  g.position.set(wx, wy, wz);
  g.rotation.y = 0.22; // Facing SSE toward Sanctuary courtyard & View 6 camera!

  const pentelic = marbleMaterial({ variant: 'pentelic' });
  const poros = marbleMaterial({ variant: 'poros' });
  const fnd = new THREE.Mesh(new THREE.BoxGeometry(3.0, 2.0, 3.0), poros);
  fnd.position.set(0, -0.95, 0);
  fnd.receiveShadow = true;
  fnd.userData.castShadow = false;
  g.add(fnd);

  // 2-step marble crepidoma
  const step1 = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.28, 2.55), pentelic);
  step1.position.set(0, 0.14, 0);
  step1.castShadow = true; step1.receiveShadow = true;
  g.add(step1);
  const step2 = new THREE.Mesh(new THREE.BoxGeometry(2.10, 0.26, 2.10), pentelic);
  step2.position.set(0, 0.41, 0);
  step2.castShadow = true; step2.receiveShadow = true;
  g.add(step2);

  // Carved marble pedestal + Greek inscription plaque ("ΣΟΦΟΚΛΗΣ  ΑΘΗΝΑΙΟΣ")
  const pedGeo = pedestalGeometry({ w: 1.58, d: 1.58, h: 1.78 });
  const ped = new THREE.Mesh(pedGeo, pentelic);
  ped.position.set(0, 0.54, 0);
  ped.castShadow = true; ped.receiveShadow = true;
  g.add(ped);

  const inscMat = makeGreekInscriptionPlaqueMaterial('ΣΟΦΟΚΛΗΣ  ΑΘΗΝΑΙΟΣ');
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 0.34), inscMat);
  pl.position.set(0, 1.56, 0.81);
  g.add(pl);

  // Heroic ~2.8m Standing Sophocles statue (instant SDF fallback -> real SMK KAS633 3D museum scan!)
  const fallbackGeo = getSculptedFigureGeometry('oratorScroll');
  const bronzeMat = makeMuseumBronzeMaterial('sophocles-theatre-bronze', { patina: 0.22 });
  const statue = new THREE.Mesh(fallbackGeo, bronzeMat);
  statue.position.set(0, 2.32, 0);
  statue.scale.setScalar(1.42);
  statue.castShadow = true;
  statue.receiveShadow = true;
  statue.userData.noMerge = true;
  g.add(statue);

  loadMuseumScanGeometry('/external_assets/scans/sophocles_theatre.glb').then((scanGeo) => {
    if (!scanGeo) return;
    statue.geometry = scanGeo;
  });

  return g;
}

// ---------------------------------------------------------------------------
// 6. FIVE NEW LIVE-VERIFIED SMK PUBLIC DOMAIN MUSEUM 3D SCANS (6 -> 10 TOTAL!)
//    6. Athena Lemnia (KAS40) — Propylaea inner exit onto Acropolis (V1/V2)
//    7. Apollo Lykeios (KAS1026) — Agora / Stoa of Zeus precinct (V4)
//    8. Bearded Hermes Head (KAS2373) — Classical Athenian Marble Herms (V2/V4/V9)
//    9. Reclining Dionysus (KAS2115) — Sanctuary of Dionysus altar plinth (V6)
//   10. Standing Armed Athena (KAS2128) — Acropolis Panathenaic Way votive (V2)
// ---------------------------------------------------------------------------

/** 6. Phidias's bronze Athena Lemnia (SMK KAS40) right beside the Propylaea exit onto the Acropolis (Pausanias 1.28.2, V1/V2). */
function buildAthenaLemniaMonument() {
  const g = new THREE.Group();
  g.name = 'acropolis-athena-lemnia';
  // Pulled slightly forward/inward so BOTH her full bronze figure AND marble pedestal frame 100% cleanly inside V2!
  const wx = -99.5, wz = -27.5;
  const wy = heightAt(wx, wz) - 0.12;
  g.position.set(wx, wy, wz);
  g.rotation.y = -1.25; // Facing WNW toward arriving pilgrims exiting the Propylaea (heroic in V1 & V2!)

  const pentelic = marbleMaterial({ variant: 'pentelic' });
  const poros = marbleMaterial({ variant: 'poros' });
  const fnd = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.8, 2.6), poros);
  fnd.position.set(0, -0.85, 0);
  fnd.receiveShadow = true; fnd.userData.castShadow = false;
  g.add(fnd);

  const step1 = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.26, 2.25), pentelic);
  step1.position.set(0, 0.13, 0);
  step1.castShadow = true; step1.receiveShadow = true;
  g.add(step1);

  const ped = new THREE.Mesh(pedestalGeometry({ w: 1.52, d: 1.52, h: 1.72 }), pentelic);
  ped.position.set(0, 0.26, 0);
  ped.castShadow = true; ped.receiveShadow = true;
  g.add(ped);

  const inscMat = makeGreekInscriptionPlaqueMaterial('ΑΘΗΝΑ  ΛΗΜΝΙΑ');
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.26, 0.32), inscMat);
  pl.position.set(0, 1.34, 0.78);
  g.add(pl);

  const fallbackGeo = getSculptedFigureGeometry('athenaMini');
  const bronzeMat = makeMuseumBronzeMaterial('athena-lemnia-bronze', { patina: 0.20 });
  const statue = new THREE.Mesh(fallbackGeo, bronzeMat);
  statue.position.set(0, 1.98, 0);
  statue.scale.setScalar(1.32); // ~2.64m heroic bronze Athena Lemnia (unclipped in V2!)
  statue.castShadow = true; statue.receiveShadow = true;
  statue.userData.noMerge = true;
  g.add(statue);

  loadMuseumScanGeometry('/external_assets/scans/athena_lemnia.glb').then((scanGeo) => {
    if (!scanGeo) return;
    statue.geometry = scanGeo;
  });

  return g;
}

/** 7. Gleaming bronze Apollo Lykeios (SMK KAS1026) in the Classical Agora / Stoa of Zeus precinct (V4). */
function buildAgoraApolloLykeiosMonument() {
  const g = new THREE.Group();
  g.name = 'agora-apollo-lykeios';
  const wx = -381.0, wz = -472.0;
  const wy = heightAt(wx, wz) - 0.10;
  g.position.set(wx, wy, wz);
  g.rotation.y = Math.PI * 0.62; // Facing ENE across Agora square & View 4 camera

  const pentelic = marbleMaterial({ variant: 'pentelic' });
  const poros = marbleMaterial({ variant: 'poros' });
  const fnd = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.6, 2.6), poros);
  fnd.position.set(0, -0.75, 0);
  fnd.receiveShadow = true; fnd.userData.castShadow = false;
  g.add(fnd);

  const step1 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.26, 2.2), pentelic);
  step1.position.set(0, 0.13, 0);
  step1.castShadow = true; step1.receiveShadow = true;
  g.add(step1);

  const ped = new THREE.Mesh(pedestalGeometry({ w: 1.50, d: 1.50, h: 1.65 }), pentelic);
  ped.position.set(0, 0.26, 0);
  ped.castShadow = true; ped.receiveShadow = true;
  g.add(ped);

  const inscMat = makeGreekInscriptionPlaqueMaterial('ΑΠΟΛΛΩΝ  ΛΥΚΕΙΟΣ');
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 0.30), inscMat);
  pl.position.set(0, 1.28, 0.77);
  g.add(pl);

  const fallbackGeo = getSculptedFigureGeometry('warrior');
  const bronzeMat = makeMuseumBronzeMaterial('apollo-lykeios-bronze', { patina: 0.18 });
  const statue = new THREE.Mesh(fallbackGeo, bronzeMat);
  statue.position.set(0, 1.91, 0);
  statue.scale.setScalar(1.36); // ~2.72m heroic bronze Apollo Lykeios
  statue.castShadow = true; statue.receiveShadow = true;
  statue.userData.noMerge = true;
  g.add(statue);

  loadMuseumScanGeometry('/external_assets/scans/apollo_lykeios.glb').then((scanGeo) => {
    if (!scanGeo) return;
    statue.geometry = scanGeo;
  });

  return g;
}

/** 8. Sculpted Classical Athenian Marble Herms topped with SMK Bearded Hermes Head (KAS2373) lining Agora, Acropolis & Kerameikos (V2/V4/V9). */
function buildClassicalAthenianHerms() {
  const g = new THREE.Group();
  g.name = 'classical-athenian-herms';

  // Harmonized warm Pentelic marble matching the SMK Bearded Hermes Head scan!
  const hermMarble = marbleMaterial({ variant: 'pentelic', tint: 0xd8c9ae });
  const bronze = makeMuseumBronzeMaterial('herm-arm-bosses-bronze', { patina: 0.26 });
  const smkHermMarble = makeMuseumMarbleMaterial('smk-hermes-head-marble', 0xdacbb2);
  const garlandMat = marbleMaterial({ variant: 'parian', tint: 0xe0d3bc });
  const hermInscMat = makeGreekInscriptionPlaqueMaterial('ΕΡΜΗΣ');

  // Tapered square marble pillar shaft (0.38m base -> 0.32m shoulder, 1.58m tall) w/ deep -0.85m base skirt & smooth shoulder collar (G12!)
  const shaftGeo = new THREE.CylinderGeometry(0.226, 0.268, 1.58, 4, 1);
  shaftGeo.rotateY(Math.PI * 0.25);
  shaftGeo.translate(0, 0.22 + 0.79, 0);
  const baseGeo = new THREE.BoxGeometry(0.74, 1.05, 0.74);
  baseGeo.translate(0, -0.28, 0);
  const collarGeo = mergeSimpleGeos([
    new THREE.BoxGeometry(0.42, 0.11, 0.42).translate(0, 1.77, 0),
    new THREE.CylinderGeometry(0.145, 0.175, 0.14, 14).translate(0, 1.86, 0),
  ]);
  const plinthMouldGeo = new THREE.BoxGeometry(0.52, 0.10, 0.52);
  plinthMouldGeo.translate(0, 0.28, 0);
  const inscPlaneGeo = new THREE.PlaneGeometry(0.28, 0.12);
  inscPlaneGeo.translate(0, 1.12, 0.185);
  const armBossGeo = new THREE.BoxGeometry(0.60, 0.11, 0.11);
  armBossGeo.translate(0, 1.50, 0);
  const garlandGeo = new THREE.TorusGeometry(0.18, 0.036, 7, 14, Math.PI);
  garlandGeo.rotateZ(Math.PI);
  garlandGeo.translate(0, 1.38, 0.18);
  const fallbackHeadGeo = new THREE.SphereGeometry(0.17, 12, 10);
  fallbackHeadGeo.scale(0.88, 1.25, 0.96);
  fallbackHeadGeo.translate(0, 0.22, 0);

  const hermSpecs = [
    // Stoa of the Herms / Royal Stoa / Stoa of Zeus forecourt (View 4!)
    { pos: [-365.0, -488.0], rot: 1.55 },
    { pos: [-367.5, -495.5], rot: 1.62 },
    { pos: [-372.5, -501.5], rot: 1.85 },
    { pos: [-379.5, -494.5], rot: 1.48 },
    { pos: [-362.5, -471.5], rot: 1.42 },
    { pos: [-369.0, -464.5], rot: 1.32 },
    // Acropolis Panathenaic Way (removed immediate V2 foreground white Herm [-97.5, -38.5]!)
    { pos: [-86.0, -26.5], rot: 2.85 },
    { pos: [-66.5, -37.5], rot: 0.18 },
    { pos: [-52.0, -26.0], rot: 2.95 },
    // Dipylon Gate / Kerameikos Panathenaic Way (View 9!)
    { pos: [-655.0, -755.0], rot: 0.78 },
    { pos: [-645.0, -762.0], rot: 0.78 },
    { pos: [-628.0, -730.0], rot: 0.78 },
    { pos: [-618.0, -737.0], rot: 0.78 },
  ];

  const n = hermSpecs.length;
  const imBase = new THREE.InstancedMesh(baseGeo, hermMarble, n);
  const imPlinth = new THREE.InstancedMesh(plinthMouldGeo, hermMarble, n);
  const imShaft = new THREE.InstancedMesh(shaftGeo, hermMarble, n);
  const imCollar = new THREE.InstancedMesh(collarGeo, hermMarble, n);
  const imInsc = new THREE.InstancedMesh(inscPlaneGeo, hermInscMat, n);
  const imArms = new THREE.InstancedMesh(armBossGeo, bronze, n);
  const imGarland = new THREE.InstancedMesh(garlandGeo, garlandMat, n);
  const imHeads = new THREE.InstancedMesh(fallbackHeadGeo, smkHermMarble, n);
  for (const im of [imBase, imPlinth, imShaft, imCollar, imInsc, imArms, imGarland, imHeads]) {
    im.castShadow = true;
    im.receiveShadow = true;
  }
  for (const im of [imPlinth, imCollar, imInsc, imArms, imGarland]) {
    im.castShadow = false; im.userData.castShadow = false;
  }

  const M = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const P = new THREE.Vector3();
  const S = new THREE.Vector3();
  const Y = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i < n; i++) {
    const [hx, hz] = hermSpecs[i].pos;
    const hy = heightAt(hx, hz) - 0.10;
    Q.setFromAxisAngle(Y, hermSpecs[i].rot);
    P.set(hx, hy, hz);
    S.set(1, 1, 1);
    M.compose(P, Q, S);
    imBase.setMatrixAt(i, M);
    imPlinth.setMatrixAt(i, M);
    imShaft.setMatrixAt(i, M);
    imCollar.setMatrixAt(i, M);
    imInsc.setMatrixAt(i, M);
    imArms.setMatrixAt(i, M);
    imGarland.setMatrixAt(i, M);

    // Mount Hermes head cleanly seated into the shoulder collar (ZERO segmented pale neck gap in G12!)
    P.set(hx, hy + 1.75, hz);
    S.set(0.28, 0.28, 0.28);
    M.compose(P, Q, S);
    imHeads.setMatrixAt(i, M);
  }
  for (const im of [imBase, imPlinth, imShaft, imCollar, imInsc, imArms, imGarland, imHeads]) {
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    g.add(im);
  }

  loadMuseumScanGeometry('/external_assets/scans/hermes_head.glb').then((scanGeo) => {
    if (!scanGeo) return;
    imHeads.geometry = scanGeo;
  });

  return g;
}

/** 9. Parthenon East Pediment Reclining Dionysus (SMK KAS2115) on carved marble sanctuary altar plinth in Sanctuary of Dionysus / Theatre forecourt (V6). */
function buildSanctuaryRecliningDionysus() {
  const g = new THREE.Group();
  g.name = 'sanctuary-reclining-dionysus';
  // Prominently centered in the open sunlit Theatre of Dionysus / Sanctuary forecourt WELL ABOVE V6 HUD bar!
  const wx = 98.5, wz = 128.0;
  const wy = heightAt(wx, wz) - 0.10;
  g.position.set(wx, wy, wz);
  g.rotation.y = 0.14; // Facing SSW toward Sanctuary courtyard & View 6 camera

  // Warm weathered Attic limestone/Pentelic tones (NO stark bright-white base slab in V6!)
  const pentelic = marbleMaterial({ variant: 'weathered', tint: 0xcab89d });
  const parian = marbleMaterial({ variant: 'pentelic', tint: 0xd5c5aa });
  const poros = marbleMaterial({ variant: 'poros', tint: 0xb09f84 });
  const pavedStone = marbleMaterial({ variant: 'poros', tint: 0xbba88c });

  // Deep-seated paved Pentelic marble sanctuary courtyard terrace beneath Reclining Dionysus (100% flush on V6 slope!)
  const apron = new THREE.Mesh(new THREE.BoxGeometry(8.2, 1.8, 5.4), pavedStone);
  apron.position.set(0, -0.88, 0);
  apron.receiveShadow = true; apron.castShadow = false; apron.userData.castShadow = false;
  g.add(apron);

  const fnd = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.0, 2.8), poros);
  fnd.position.set(0, -0.92, 0);
  fnd.receiveShadow = true; fnd.userData.castShadow = false;
  g.add(fnd);

  // 2-step wide marble altar crepidoma
  const step1 = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.30, 2.5), pentelic);
  step1.position.set(0, 0.15, 0);
  step1.castShadow = true; step1.receiveShadow = true;
  g.add(step1);
  const step2 = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.28, 2.1), pentelic);
  step2.position.set(0, 0.44, 0);
  step2.castShadow = true; step2.receiveShadow = true;
  g.add(step2);

  // Wide carved marble sanctuary altar plinth + cornice + Ionic bolster scrolls
  const plinth = new THREE.Mesh(pedestalGeometry({ w: 3.45, d: 1.70, h: 1.48 }), pentelic);
  plinth.position.set(0, 0.58, 0);
  plinth.castShadow = true; plinth.receiveShadow = true;
  g.add(plinth);

  const bolGeo = new THREE.CylinderGeometry(0.18, 0.18, 1.62, 12);
  bolGeo.rotateX(Math.PI * 0.5);
  for (const sx of [-1.60, 1.60]) {
    const bol = new THREE.Mesh(bolGeo, parian);
    bol.position.set(sx, 2.10, 0);
    bol.castShadow = true;
    g.add(bol);
  }

  const inscMat = makeGreekInscriptionPlaqueMaterial('ΔΙΟΝΥΣΟΣ  ΕΛΕΥΘΕΡΕΥΣ');
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(2.60, 0.38), inscMat);
  pl.position.set(0, 1.40, 0.87);
  g.add(pl);

  const fallbackGeo = getSculptedFigureGeometry('pedRecline');
  const marbleMat = makeMuseumMarbleMaterial('dionysus-reclining-parian', 0xdccdb6);
  const statue = new THREE.Mesh(fallbackGeo, marbleMat);
  statue.position.set(0, 2.06, 0);
  statue.scale.setScalar(1.48); // Heroic monumental Parthenon-scale Reclining Dionysus clearly legible in V6!
  statue.castShadow = true; statue.receiveShadow = true;
  statue.userData.noMerge = true;
  g.add(statue);

  loadMuseumScanGeometry('/external_assets/scans/dionysus_reclining.glb').then((scanGeo) => {
    if (!scanGeo) return;
    statue.geometry = scanGeo;
  });

  return g;
}

/** 10. Standing Armed Athena w/ Shield (SMK KAS2128) as bronze votive sanctuary monument along Acropolis Panathenaic Way (V2). */
function buildArmedAthenaVotive() {
  const g = new THREE.Group();
  g.name = 'acropolis-athena-armed-votive';
  const wx = -64.5, wz = -24.5;
  const wy = heightAt(wx, wz) - 0.12;
  g.position.set(wx, wy, wz);
  g.rotation.y = -0.55; // Facing NNW toward the Panathenaic Way & View 2 camera

  const pentelic = marbleMaterial({ variant: 'pentelic' });
  const poros = marbleMaterial({ variant: 'poros' });
  const fnd = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.6, 2.5), poros);
  fnd.position.set(0, -0.75, 0);
  fnd.receiveShadow = true; fnd.userData.castShadow = false;
  g.add(fnd);

  const step1 = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.26, 2.15), pentelic);
  step1.position.set(0, 0.13, 0);
  step1.castShadow = true; step1.receiveShadow = true;
  g.add(step1);

  const ped = new THREE.Mesh(pedestalGeometry({ w: 1.48, d: 1.48, h: 1.72 }), pentelic);
  ped.position.set(0, 0.26, 0);
  ped.castShadow = true; ped.receiveShadow = true;
  g.add(ped);

  const inscMat = makeGreekInscriptionPlaqueMaterial('ΑΘΗΝΑ  ΝΙΚΗΦΟΡΟΣ');
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 0.30), inscMat);
  pl.position.set(0, 1.32, 0.76);
  g.add(pl);

  const fallbackGeo = getSculptedFigureGeometry('athenaMini');
  const bronzeMat = makeMuseumBronzeMaterial('athena-armed-bronze', { patina: 0.22 });
  const statue = new THREE.Mesh(fallbackGeo, bronzeMat);
  statue.position.set(0, 1.98, 0);
  statue.scale.setScalar(1.34); // ~2.68m heroic bronze armed Athena
  statue.castShadow = true; statue.receiveShadow = true;
  statue.userData.noMerge = true;
  g.add(statue);

  loadMuseumScanGeometry('/external_assets/scans/athena_armed.glb').then((scanGeo) => {
    if (!scanGeo) return;
    statue.geometry = scanGeo;
  });

  return g;
}

// ---------------------------------------------------------------------------
// 7. CARVED CLASSICAL MARBLE EXEDRAE (SEMICIRCULAR SEATING NICHES) &
//    INSCRIBED MARBLE DEDICATION BASES (Acropolis Panathenaic Way V2 & Theatre V6)
// ---------------------------------------------------------------------------
function buildSanctuaryExedraeAndBases() {
  const g = new THREE.Group();
  g.name = 'sanctuary-exedrae-and-dedication-bases';

  const pentelic = marbleMaterial({ variant: 'pentelic' });
  const parian = marbleMaterial({ variant: 'parian' });
  const poros = marbleMaterial({ variant: 'poros' });
  const bronze = makeMuseumBronzeMaterial('dedication-base-bronze', { patina: 0.30 });
  const dedInscMat = makeGreekInscriptionPlaqueMaterial('ΑΝΕΘΗΚΕΝ  ΑΘΗΝΑΙ');

  const exedraSpecs = [
    // Acropolis Panathenaic Way North overlook (V2)
    { pos: [-74.0, -44.0], rot: 0.08, r: 3.0 },
    // Acropolis Panathenaic Way South terrace (V2)
    { pos: [-56.0, -17.0], rot: Math.PI - 0.14, r: 2.85 },
    // Sanctuary of Dionysus / Theatre forecourt (V6)
    { pos: [92.0, 152.5], rot: 0.42, r: 3.1 },
  ];

  for (const ex of exedraSpecs) {
    const [x, z] = ex.pos;
    const y = heightAt(x, z) - 0.14;
    const eg = new THREE.Group();
    eg.position.set(x, y, z);
    eg.rotation.y = ex.rot;

    const R = ex.r;
    const segs = 10;
    const arcSpan = Math.PI * 0.78;
    const startAng = -arcSpan * 0.5;
    const stepAng = arcSpan / segs;

    for (let i = 0; i < segs; i++) {
      const ang = startAng + (i + 0.5) * stepAng;
      const segW = R * stepAng * 1.04;
      const sx = Math.sin(ang) * R;
      const sz = -Math.cos(ang) * R;

      // Deep slope-grounded foundation + curved crepidoma step (zero floating corners on slopes!)
      const step = new THREE.Mesh(new THREE.BoxGeometry(segW + 0.08, 1.75, 1.38), poros);
      step.position.set(sx * 0.96, -0.66, sz * 0.96);
      step.rotation.y = -ang;
      step.receiveShadow = true; step.castShadow = false; step.userData.castShadow = false;
      eg.add(step);

      // Carved curved Pentelic marble bench seat slab
      const bench = new THREE.Mesh(new THREE.BoxGeometry(segW + 0.04, 0.46, 0.72), pentelic);
      bench.position.set(sx * 0.92, 0.43, sz * 0.92);
      bench.rotation.y = -ang;
      bench.castShadow = true; bench.receiveShadow = true;
      eg.add(bench);

      // Curved panelled marble backrest wall
      const back = new THREE.Mesh(new THREE.BoxGeometry(segW + 0.05, 1.18, 0.34), pentelic);
      back.position.set(sx * 1.04, 0.79, sz * 1.04);
      back.rotation.y = -ang;
      back.castShadow = true; back.receiveShadow = true;
      eg.add(back);

      // Moulded overhanging backrest cornice capstone
      const cap = new THREE.Mesh(new THREE.BoxGeometry(segW + 0.08, 0.16, 0.48), parian);
      cap.position.set(sx * 1.04, 1.44, sz * 1.04);
      cap.rotation.y = -ang;
      cap.castShadow = true; cap.receiveShadow = true;
      eg.add(cap);
    }

    // Carved marble end-antae piers with scroll armrests at both tips of the semicircular exedra
    for (const sgn of [-1, 1]) {
      const endAng = sgn * (arcSpan * 0.5 + 0.03);
      const exX = Math.sin(endAng) * (R * 0.98);
      const exZ = -Math.cos(endAng) * (R * 0.98);
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.52, 0.92), parian);
      pier.position.set(exX, 0.76, exZ);
      pier.rotation.y = -endAng;
      pier.castShadow = true; pier.receiveShadow = true;
      eg.add(pier);
    }

    // Center dedication plaque on backrest inner face
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 0.30), dedInscMat);
    pl.position.set(0, 1.05, -(R * 1.04 - 0.19));
    eg.add(pl);

    g.add(eg);
  }

  // Restrained Inscribed Marble Dedication Bases (pruned V2 immediate foreground clutter!)
  const baseSpecs = [
    { pos: [-60.5, -35.5], rot: 0.15, w: 1.70, d: 1.15 },
    { pos: [110.5, 144.0], rot: 0.18, w: 1.75, d: 1.25 },
    { pos: [98.0, 155.5],  rot: 0.30, w: 1.65, d: 1.15 },
  ];
  for (const bs of baseSpecs) {
    const [x, z] = bs.pos;
    const y = heightAt(x, z) - 0.12;
    const bg = new THREE.Group();
    bg.position.set(x, y, z);
    bg.rotation.y = bs.rot;

    const sub = new THREE.Mesh(new THREE.BoxGeometry(bs.w + 0.44, 1.65, bs.d + 0.44), poros);
    sub.position.set(0, -0.75, 0);
    sub.receiveShadow = true; sub.castShadow = false; sub.userData.castShadow = false;
    bg.add(sub);

    const step = new THREE.Mesh(new THREE.BoxGeometry(bs.w + 0.24, 0.22, bs.d + 0.24), pentelic);
    step.position.set(0, 0.11, 0);
    step.castShadow = true; step.receiveShadow = true;
    bg.add(step);

    const die = new THREE.Mesh(new THREE.BoxGeometry(bs.w, 0.72, bs.d), pentelic);
    die.position.set(0, 0.58, 0);
    die.castShadow = true; die.receiveShadow = true;
    bg.add(die);

    const crown = new THREE.Mesh(new THREE.BoxGeometry(bs.w + 0.16, 0.14, bs.d + 0.16), parian);
    crown.position.set(0, 1.01, 0);
    crown.castShadow = false; crown.userData.castShadow = false; crown.receiveShadow = true;
    bg.add(crown);

    // Chamfered overhanging cornice lip & gilded bronze relief medallion on pedestal face (ac_landmarks_01.jpg!)
    const lip = new THREE.Mesh(new THREE.BoxGeometry(bs.w + 0.28, 0.08, bs.d + 0.28), parian);
    lip.position.set(0, 1.10, 0);
    lip.castShadow = false; lip.userData.castShadow = false; lip.receiveShadow = true;
    bg.add(lip);

    const med = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.05, 16), bronze);
    med.rotation.x = Math.PI * 0.5;
    med.position.set(0, 0.58, -bs.d * 0.5 - 0.02);
    med.castShadow = false; med.userData.castShadow = false;
    bg.add(med);

    // Engraved Greek dedication plaque + small bronze votive tripod-ring offering on top
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(bs.w * 0.78, 0.28), dedInscMat);
    pl.position.set(0, 0.62, bs.d * 0.5 + 0.015);
    bg.add(pl);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.035, 8, 18), bronze);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.set(0, 1.12, 0);
    ring.castShadow = false; ring.userData.castShadow = false;
    bg.add(ring);

    g.add(bg);
  }

  return g;
}

// ---------------------------------------------------------------------------
// 14. EIGHTEEN TALL FLUTED MARBLE VOTIVE COLUMNS (media/shot2.jpg, ac_landmarks_01.jpg!)
// Rising 8.5-10.5m on stepped relief pedestals, crowned with gleaming gilded bronze
// statues & tripod finials + royal-blue Athenian owl banners across V1, V3, V4, V6 & V9!
// ---------------------------------------------------------------------------
let _votiveBannerMat = null;
function getVotiveColumnBannerMaterial() {
  if (_votiveBannerMat) return _votiveBannerMat;
  const H = 512;
  const W = 180;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  drawBanner(ctx, W, H, 'color', { bottom: 'v', header: 'band', sideBand: 0.065, aspect: 2.85, fringe: 0.28 });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  _votiveBannerMat = new THREE.MeshStandardNodeMaterial({
    map: tex,
    roughness: 0.68,
    metalness: 0.14,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
  });
  _votiveBannerMat.name = 'votive-column:owl-banner';
  return _votiveBannerMat;
}

function buildTallVotiveColumns() {
  const g = new THREE.Group();
  g.name = 'v6-tall-votive-columns';

  const pentelic = marbleMaterial({ variant: 'pentelic' });
  const giltMat = makeSculptedBronzeMaterial('votive-gilded-statue', { gilded: true, patina: 0.08 });
  const bannerMat = getVotiveColumnBannerMaterial();

  const SITES = [
    // Acropolis West Approach (V1 — prominent foreground/midground monumental framing; relocated [-162,-42] off Pinakotheke corner roof!)
    { x: -198, z:   22, h: 10.6, rotY:  1.2, crown: 'statue' },
    { x: -186, z:   24, h: 10.2, rotY:  1.2, crown: 'tripod' },
    { x: -176, z:   14, h:  9.8, rotY:  1.1, crown: 'statue' },
    { x: -184, z:  -34, h:  8.6, rotY: -0.3, crown: 'statue' },
    { x: -146, z:  -48, h:  9.2, rotY: -0.3, crown: 'tripod' },
    // Agora Panathenaic Way & Square (V3 / V4)
    { x: -372, z: -448, h: 9.2, rotY:  1.5, crown: 'statue' },
    { x: -352, z: -442, h: 9.0, rotY:  1.5, crown: 'tripod' },
    { x: -332, z: -418, h: 9.5, rotY:  0.8, crown: 'statue' },
    { x: -310, z: -395, h: 9.2, rotY:  0.8, crown: 'tripod' },
    { x: -286, z: -368, h: 9.6, rotY:  0.8, crown: 'statue' },
    { x: -378, z: -462, h: 8.6, rotY:  1.6, crown: 'statue' },
    // Sanctuary of Dionysus (V6)
    { x:   76, z:  152, h: 9.0, rotY:  0.1, crown: 'statue' },
    { x:  122, z:  156, h: 9.0, rotY: -0.1, crown: 'tripod' },
    { x:   78, z:  178, h: 8.8, rotY:  0.1, crown: 'tripod' },
    { x:  124, z:  180, h: 8.8, rotY: -0.1, crown: 'statue' },
    // Demosion Sema & Dipylon Gate (V9)
    { x: -718, z: -818, h: 9.6, rotY:  0.75, crown: 'statue' },
    { x: -698, z: -834, h: 9.6, rotY:  0.75, crown: 'tripod' },
    { x: -746, z: -848, h: 9.4, rotY:  0.75, crown: 'tripod' },
    { x: -726, z: -864, h: 9.4, rotY:  0.75, crown: 'statue' },
  ];

  // Shared unit column shaft + stepped pedestal + gilded crown geometries (instanced for ultra-low draw calls!)
  const pedGeos = [];
  const pFoot = new THREE.BoxGeometry(2.2, 3.2, 2.2);
  pFoot.translate(0, -1.5, 0);
  pedGeos.push(pFoot);
  const pStep1 = new THREE.BoxGeometry(2.05, 0.36, 2.05);
  pStep1.translate(0, 0.18, 0);
  pedGeos.push(pStep1);
  const pStep2 = new THREE.BoxGeometry(1.65, 0.34, 1.65);
  pStep2.translate(0, 0.53, 0);
  pedGeos.push(pStep2);
  const pDado = new THREE.BoxGeometry(1.32, 1.45, 1.32);
  pDado.translate(0, 1.42, 0);
  pedGeos.push(pDado);
  const pCap = new THREE.BoxGeometry(1.56, 0.24, 1.56);
  pCap.translate(0, 2.26, 0);
  pedGeos.push(pCap);
  const pedGeo = mergeSimpleGeos(pedGeos);

  const { geometry: colGeo } = columnGeometry({ order: 'ionic', height: 6.8, detail: 0.20 });
  const colMeshGeos = [pedGeo];
  const colClone = colGeo.clone();
  colClone.translate(0, 2.38, 0);
  colMeshGeos.push(colClone);
  const abacus = new THREE.BoxGeometry(1.36, 0.26, 1.36);
  abacus.translate(0, 2.38 + 6.8 + 0.13, 0);
  colMeshGeos.push(abacus);
  const fullColGeo = mergeSimpleGeos(colMeshGeos);

  // Museum-grade sculpted gadrooned bronze Delphic tripod crown with lion-paw legs & ring handles (replaces chunky cone in shot_004!)
  const triLegs = buildLionTripodGeo(1.18);
  triLegs.translate(0, 1.24, 0);
  const triBowl = buildGadroonedBowlGeo();
  triBowl.translate(0, 1.26, 0);
  const triPlinth = new THREE.CylinderGeometry(0.46, 0.52, 0.14, 18);
  triPlinth.translate(0, 0.07, 0);
  const tripodGeo = mergeSimpleGeos([triPlinth, triLegs, triBowl]);
  tripodGeo.scale(1.22, 1.22, 1.22);

  // Draped royal-blue Athenian owl banner hanging below the column capital
  const banGeo = new THREE.PlaneGeometry(0.92, 2.65, 3, 6);
  banGeo.translate(0, -1.32, 0.56);

  const statueGeo = getSculptedFigureGeometry('athena') || getSculptedFigureGeometry('apollo');

  const colInst = new THREE.InstancedMesh(fullColGeo, pentelic, SITES.length);
  colInst.name = 'votive-columns:marble-shafts';
  colInst.castShadow = false;
  colInst.userData.castShadow = false;
  colInst.receiveShadow = true;

  const banInst = new THREE.InstancedMesh(banGeo, bannerMat, SITES.length);
  banInst.name = 'votive-columns:owl-banners';
  banInst.castShadow = false;
  banInst.userData.castShadow = false;
  banInst.receiveShadow = false;

  const statueSites = SITES.filter((s) => s.crown === 'statue');
  const tripodSites = SITES.filter((s) => s.crown === 'tripod');
  const votiveBronzeMat = makeMuseumBronzeMaterial('votive-columns-patina-bronze', { patina: 0.36 });
  const statueInst = statueGeo ? new THREE.InstancedMesh(statueGeo, votiveBronzeMat, statueSites.length) : null;
  if (statueInst) {
    statueInst.name = 'votive-columns:gilded-statues';
    statueInst.castShadow = false;
    statueInst.userData.castShadow = false;
  }
  const tripodInst = new THREE.InstancedMesh(tripodGeo, patinaBronzeMaterial(), tripodSites.length);
  tripodInst.name = 'votive-columns:gilded-tripods';
  tripodInst.castShadow = false;
  tripodInst.userData.castShadow = false;

  const dummy = new THREE.Object3D();
  let si = 0;
  let ti = 0;
  for (let i = 0; i < SITES.length; i++) {
    const s = SITES[i];
    const gy = heightAt(s.x, s.z);
    const scaleY = s.h / 9.4;

    dummy.position.set(s.x, gy, s.z);
    dummy.rotation.set(0, s.rotY, 0);
    dummy.scale.set(1.0, scaleY, 1.0);
    dummy.updateMatrix();
    colInst.setMatrixAt(i, dummy.matrix);

    const topY = gy + 9.44 * scaleY;
    dummy.position.set(s.x, topY - 0.55, s.z);
    dummy.rotation.set(0, s.rotY, 0);
    dummy.scale.set(1.0, 1.0, 1.0);
    dummy.updateMatrix();
    banInst.setMatrixAt(i, dummy.matrix);

    if (s.crown === 'statue' && statueInst) {
      dummy.position.set(s.x, topY, s.z);
      dummy.rotation.set(0, s.rotY, 0);
      dummy.scale.setScalar(1.95);
      dummy.updateMatrix();
      statueInst.setMatrixAt(si++, dummy.matrix);
    } else {
      dummy.position.set(s.x, topY, s.z);
      dummy.rotation.set(0, s.rotY, 0);
      dummy.scale.setScalar(1.0);
      dummy.updateMatrix();
      tripodInst.setMatrixAt(ti++, dummy.matrix);
    }
  }
  colInst.instanceMatrix.needsUpdate = true;
  banInst.instanceMatrix.needsUpdate = true;
  if (statueInst) {
    statueInst.instanceMatrix.needsUpdate = true;
    statueInst.computeBoundingSphere();
    g.add(statueInst);
  }
  tripodInst.instanceMatrix.needsUpdate = true;
  tripodInst.computeBoundingSphere();
  colInst.computeBoundingSphere();
  filterStaticInstances(colInst,.10);
  // Historically authentic 406 BCE votive columns: marble shaft + patinated bronze statue/tripod only (NO medieval owl banners!)
  g.add(colInst, tripodInst);
  return g;
}

/**
 * Authentic 406 BCE Street of the Tripods (Tripodes) Choregic Monuments lining the East Acropolis slope
 * (`(140, 145) -> (225, 55) -> (245, -85)`): stepped marble choregic victory pedestals & miniature pedimented
 * Doric shrine aediculae, every one crowned with a sculpted gadrooned bronze Delphic Tripod! (Batch 4 Ticket #6).
 */
function buildStreetOfTheTripodsChoregicMonuments() {
  const g = new THREE.Group();
  g.name = 'street-of-the-tripods-choregic-monuments';

  const pentelic = marbleMaterial({ variant: 'pentelic', tint: 0xd9cbb4 });
  const poros = marbleMaterial({ variant: 'poros' });
  const bronzeMat = makeMuseumBronzeMaterial('tripodes-choregic-bronze', { patina: 0.18 });
  const inscMat = makeGreekInscriptionPlaqueMaterial('ΧΟΡΗΓΟΣ  ΕΝΙΚΑ');
  const { geometry: miniColGeo } = columnGeometry({ order: 'doric', height: 2.85, detail: 0.35 });

  // Sculpted gadrooned bronze Delphic tripod geometry (reuses museum-grade lathe bowl + lion-paw tripod legs!)
  const triLegs = buildLionTripodGeo(1.18);
  triLegs.translate(0, 1.24, 0);
  const triBowl = buildGadroonedBowlGeo();
  triBowl.translate(0, 1.26, 0);
  const triPlinth = new THREE.CylinderGeometry(0.44, 0.50, 0.14, 18);
  triPlinth.translate(0, 0.07, 0);
  const tripodGeo = mergeSimpleGeos([triPlinth, triLegs, triBowl]);
  tripodGeo.scale(1.18, 1.18, 1.18);

  const pedGeo = pedestalGeometry({ w: 1.75, d: 1.75, h: 2.45 });

  // Positioned ~11-13m west/uphill on the East Acropolis terrace flank overlooking the Street of the Tripods (100% clear of road-edge pedestals!)
  const MONS = [
    { x: 178, z:  92, yaw:  0.82, kind: 'pedestal' },
    { x: 198, z:  68, yaw:  0.96, kind: 'shrine'   },
    { x: 210, z:  44, yaw:  1.38, kind: 'pedestal' },
    { x: 215, z:  16, yaw:  1.45, kind: 'shrine'   },
    { x: 219, z: -14, yaw:  1.48, kind: 'pedestal' },
    { x: 223, z: -44, yaw:  1.50, kind: 'shrine'   },
    { x: 227, z: -74, yaw:  1.62, kind: 'pedestal' },
    { x: 210, z: -112, yaw: 2.08, kind: 'pedestal' },
  ];

  const tripodMats = [];
  const M = new THREE.Matrix4();
  const P = new THREE.Vector3();
  const Q = new THREE.Quaternion();
  const S = new THREE.Vector3(1, 1, 1);
  const Y = new THREE.Vector3(0, 1, 0);

  for (const m of MONS) {
    // Sample 2.5m square footprint so retaining plinth never floats on the East Acropolis slope
    const hMax = Math.max(
      heightAt(m.x, m.z),
      heightAt(m.x - 1.8, m.z),
      heightAt(m.x + 1.8, m.z),
      heightAt(m.x, m.z - 1.8),
      heightAt(m.x, m.z + 1.8),
    );
    const y = hMax + 0.12;
    const mg = new THREE.Group();
    mg.position.set(m.x, y, m.z);
    mg.rotation.y = m.yaw;

    if (m.kind === 'shrine') {
      // Miniature Classical Doric Choregic Aedicula Shrine (stepped podium + 4 fluted Doric columns + entablature + tripod crown!)
      const fnd = new THREE.Mesh(new THREE.BoxGeometry(4.2, 5.2, 4.2), poros);
      fnd.position.set(0, -2.55, 0);
      fnd.receiveShadow = true; fnd.castShadow = false; fnd.userData.castShadow = false;
      mg.add(fnd);
      for (let st = 0; st < 3; st++) {
        const sw = 3.6 - st * 0.36;
        const step = new THREE.Mesh(new THREE.BoxGeometry(sw, 0.22, sw), pentelic);
        step.position.set(0, 0.11 + st * 0.22, 0);
        step.receiveShadow = true; step.castShadow = false; step.userData.castShadow = false;
        mg.add(step);
      }
      const flY = 0.66;
      for (const sx of [-1.1, 1.1]) {
        for (const sz of [-1.1, 1.1]) {
          const col = new THREE.Mesh(miniColGeo, pentelic);
          col.position.set(sx, flY, sz);
          col.castShadow = false; col.userData.castShadow = false; col.receiveShadow = true;
          mg.add(col);
        }
      }
      // Moulded Doric architrave, frieze & overhanging stepped acroterion base crowning the shrine
      const arch = new THREE.Mesh(new THREE.BoxGeometry(2.95, 0.42, 2.95), pentelic);
      arch.position.set(0, flY + 2.85 + 0.21, 0);
      arch.castShadow = false; arch.userData.castShadow = false; arch.receiveShadow = true;
      mg.add(arch);
      const corn = new THREE.Mesh(new THREE.BoxGeometry(3.38, 0.24, 3.38), pentelic);
      corn.position.set(0, flY + 3.40, 0);
      corn.castShadow = false; corn.userData.castShadow = false;
      mg.add(corn);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.34, 1.72), pentelic);
      cap.position.set(0, flY + 3.69, 0);
      cap.castShadow = false; cap.userData.castShadow = false;
      mg.add(cap);
      // Dedication plaque facing Street of the Tripods (+Z)
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.36), inscMat);
      pl.position.set(0, flY + 3.06, 1.49);
      pl.castShadow = false; pl.userData.castShadow = false;
      mg.add(pl);

      Q.setFromAxisAngle(Y, m.yaw);
      P.set(m.x, y + flY + 3.86, m.z);
      M.compose(P, Q, S);
      tripodMats.push(M.clone());
    } else {
      // Stepped Carved Marble Choregic Victory Pedestal + Engraved Dedication Plaque + Bronze Tripod Crown
      const fnd = new THREE.Mesh(new THREE.BoxGeometry(2.8, 4.8, 2.8), poros);
      fnd.position.set(0, -2.35, 0);
      fnd.receiveShadow = true; fnd.castShadow = false; fnd.userData.castShadow = false;
      mg.add(fnd);
      const step = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.28, 2.35), pentelic);
      step.position.set(0, 0.14, 0);
      step.receiveShadow = true; step.castShadow = false; step.userData.castShadow = false;
      mg.add(step);
      const ped = new THREE.Mesh(pedGeo, pentelic);
      ped.position.set(0, 0.28, 0);
      ped.castShadow = false; ped.userData.castShadow = false; ped.receiveShadow = true;
      mg.add(ped);
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 0.30), inscMat);
      pl.position.set(0, 1.75, 0.89);
      pl.castShadow = false; pl.userData.castShadow = false;
      mg.add(pl);

      Q.setFromAxisAngle(Y, m.yaw);
      P.set(m.x, y + 0.28 + 2.45, m.z);
      M.compose(P, Q, S);
      tripodMats.push(M.clone());
    }
    g.add(mg);
  }

  if (tripodMats.length) {
    const triIM = new THREE.InstancedMesh(tripodGeo, bronzeMat, tripodMats.length);
    triIM.name = 'tripodes:choregic-bronze-tripods';
    for (let i = 0; i < tripodMats.length; i++) triIM.setMatrixAt(i, tripodMats[i]);
    triIM.instanceMatrix.needsUpdate = true;
    triIM.computeBoundingSphere();
    triIM.castShadow = false;
    triIM.userData.castShadow = false;
    triIM.receiveShadow = true;
    g.add(triIM);
  }
  return g;
}

// ---------------------------------------------------------------------------
// 16. ACROPOLIS SUMMIT AUTHENTIC 5TH-CENTURY BCE VOTIVE DEDICATIONS (V2 / 10!)
//     24 irregular, historically authentic dedications clustered organically along
//     the Sacred Way edges & around the Athena Promachos plaza (NEVER in a grid!):
//       - 9 Inscribed Marble Votive Decree Stelae (pediment + acroteria + Attic Greek inscription)
//       - 5 Bronze Delphic Tripods on 2-stepped weathered Pentelic/poros pedestals
//       - 5 Carved Marble Offering Tables (Trapezai) topped w/ dark-bronze phialai & vessels
//       - 3 Stone-Weathered Sanctuary Herms
//       - 2 Weathered Stepped Dedication Bases w/ bronze votive offerings
//     Strictly clear of Promachos plinth, Lemnia, all existing statues/urns/braziers,
//     acropolisHeroClusters worshippers, and the 09 Erechtheion sightline (x <= -34)!
// ---------------------------------------------------------------------------
function buildAcropolisSummitDedications() {
  const g = new THREE.Group();
  g.name = 'acropolis-summit-authentic-dedications';

  const agedPentelic = marbleMaterial({ variant: 'weathered', tint: 0xcab89d, roughness: 0.84 });
  const warmPentelic = marbleMaterial({ variant: 'pentelic', tint: 0xd6c7ae, roughness: 0.80 });
  const porosStone = marbleMaterial({ variant: 'poros', tint: 0xa6977e, roughness: 0.90 });
  const dedBronze = makeMuseumBronzeMaterial('acropolis-ded-patina-bronze', { patina: 0.36 });
  const decreeInscMat = makeGreekInscriptionPlaqueMaterial('ΕΔΟΞΕΝ ΤΗΙ ΒΟΥΛΗΙ ΚΑΙ ΤΩΙ ΔΗΜΩΙ');

  const M = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const P = new THREE.Vector3();
  const S = new THREE.Vector3();
  const Y = new THREE.Vector3(0, 1, 0);

  // --- A) 9 Inscribed Marble Votive Decree Stelae (stepped socket + tapered shaft + kyma cornice + pediment + 3 acroteria) ---
  const steleStoneGeos = [];
  // Buried foundation skirt (hugs sloped bedrock seamlessly)
  steleStoneGeos.push(new THREE.BoxGeometry(0.96, 0.72, 0.66).translate(0, -0.34, 0));
  // Lower poros/marble socket step
  steleStoneGeos.push(new THREE.BoxGeometry(0.88, 0.24, 0.58).translate(0, 0.12, 0));
  // Upper moulded stele plinth
  steleStoneGeos.push(new THREE.BoxGeometry(0.72, 0.14, 0.42).translate(0, 0.31, 0));
  // Gently tapered marble stele slab (built as 4-sided truncated frustum rotated 45 deg, scaled to rectangular profile)
  const shaftGeo = new THREE.CylinderGeometry(0.35, 0.41, 1.66, 4, 1);
  shaftGeo.rotateY(Math.PI * 0.25);
  shaftGeo.scale(1.0, 1.0, 0.34);
  shaftGeo.translate(0, 0.38 + 0.83, 0);
  steleStoneGeos.push(shaftGeo);
  // Moulded Ionic kyma crown & overhanging geison cornice
  steleStoneGeos.push(new THREE.BoxGeometry(0.62, 0.08, 0.25).translate(0, 2.08, 0));
  steleStoneGeos.push(new THREE.BoxGeometry(0.68, 0.06, 0.28).translate(0, 2.15, 0));
  // Triangular pediment gable
  const pedGable = new THREE.ConeGeometry(0.45, 0.24, 4);
  pedGable.rotateY(Math.PI * 0.25);
  pedGable.scale(1.06, 1.0, 0.36);
  pedGable.translate(0, 2.30, 0);
  steleStoneGeos.push(pedGable);
  // Three carved palmette acroteria finials (center apex + two corner eaves)
  steleStoneGeos.push(new THREE.CylinderGeometry(0.025, 0.055, 0.15, 6).translate(0, 2.47, 0));
  steleStoneGeos.push(new THREE.CylinderGeometry(0.02, 0.042, 0.11, 6).translate(-0.31, 2.23, 0));
  steleStoneGeos.push(new THREE.CylinderGeometry(0.02, 0.042, 0.11, 6).translate(0.31, 2.23, 0));
  const decreeSteleGeo = mergeSimpleGeos(steleStoneGeos);
  const steleInscGeo = new THREE.PlaneGeometry(0.44, 0.56);
  steleInscGeo.translate(0, 1.44, 0.112);

  // 9 organic asymmetric placements clustered near existing sanctuaries & Sacred Way edges (NEVER a regular grid!)
  const steleSpecs = [
    // South-west Promachos sanctuary cluster (2 paired stelae slightly canted toward Sacred Way)
    { x: -104.8, z: -25.2, rot:  0.42, sc: 0.96, sy: 1.04 },
    { x: -103.4, z: -23.6, rot:  0.18, sc: 0.90, sy: 0.88 },
    // North-west flank behind Cluster A & Promachos
    { x:  -97.2, z: -41.4, rot:  2.78, sc: 1.02, sy: 1.08 },
    { x:  -95.4, z: -42.5, rot:  2.42, sc: 0.92, sy: 0.91 },
    // South Sacred Way mid-cluster east of Athena Lemnia
    { x:  -82.6, z: -18.2, rot: -0.32, sc: 1.04, sy: 1.12 },
    { x:  -80.8, z: -17.4, rot: -0.58, sc: 0.94, sy: 0.94 },
    // North Sacred Way cluster between Exedra & Cluster B
    { x:  -71.4, z: -38.8, rot:  2.95, sc: 1.00, sy: 1.05 },
    // Midground South-East cluster approaching Parthenon West terrace
    { x:  -61.6, z: -15.4, rot: -0.45, sc: 0.98, sy: 1.06 },
    // North-East terrace cluster (well west of 09 Erechtheion sightline x <= -34)
    { x:  -46.8, z: -37.2, rot:  2.62, sc: 1.02, sy: 1.02 },
  ];

  const steleIM = new THREE.InstancedMesh(decreeSteleGeo, agedPentelic, steleSpecs.length);
  steleIM.name = 'acropolis-ded:decree-stelae';
  steleIM.castShadow = true;
  steleIM.receiveShadow = true;
  const steleInscIM = new THREE.InstancedMesh(steleInscGeo, decreeInscMat, steleSpecs.length);
  steleInscIM.name = 'acropolis-ded:decree-stelae-inscriptions';
  steleInscIM.castShadow = false;
  steleInscIM.userData.castShadow = false;
  for (let i = 0; i < steleSpecs.length; i++) {
    const s = steleSpecs[i];
    const wy = heightAt(s.x, s.z) - 0.08;
    Q.setFromAxisAngle(Y, s.rot);
    P.set(s.x, wy, s.z);
    S.set(s.sc, s.sy, s.sc);
    M.compose(P, Q, S);
    steleIM.setMatrixAt(i, M);
    steleInscIM.setMatrixAt(i, M);
  }
  steleIM.instanceMatrix.needsUpdate = true; steleIM.computeBoundingSphere();
  steleInscIM.instanceMatrix.needsUpdate = true; steleInscIM.computeBoundingSphere();
  g.add(steleIM, steleInscIM);

  // --- B) 5 Bronze Delphic Tripods on 2-Stepped Weathered Marble Pedestals (deep -1.45m slope skirt!) ---
  const triPedGeos = [];
  triPedGeos.push(new THREE.BoxGeometry(1.60, 1.50, 1.60).translate(0, -0.72, 0));
  triPedGeos.push(new THREE.BoxGeometry(1.42, 0.24, 1.42).translate(0, 0.12, 0));
  triPedGeos.push(new THREE.BoxGeometry(1.16, 0.22, 1.16).translate(0, 0.35, 0));
  triPedGeos.push(new THREE.BoxGeometry(0.92, 0.82, 0.92).translate(0, 0.87, 0));
  triPedGeos.push(new THREE.BoxGeometry(1.08, 0.12, 1.08).translate(0, 1.34, 0));
  const triPedGeo = mergeSimpleGeos(triPedGeos);

  const triLegs = buildLionTripodGeo(1.14);
  triLegs.translate(0, 1.20, 0);
  const triBowl = buildGadroonedBowlGeo();
  triBowl.translate(0, 1.22, 0);
  const triPlinth = new THREE.CylinderGeometry(0.42, 0.48, 0.10, 14);
  triPlinth.translate(0, 0.05, 0);
  const delphicTripodGeo = mergeSimpleGeos([triPlinth, triLegs, triBowl]);

  const tripodSpecs = [
    { x: -103.6, z: -38.6, rot:  0.85, sc: 1.04 }, // SW-NW framing Promachos approach
    { x:  -92.4, z: -18.4, rot: -0.25, sc: 1.06 }, // South flank opposite Promachos
    { x:  -76.8, z: -33.2, rot:  2.20, sc: 0.96 }, // Midground north rim past Promachos
    { x:  -69.6, z: -22.2, rot: -0.62, sc: 1.02 }, // South Sacred Way anchor near Armed Athena
    { x:  -53.4, z: -34.6, rot:  2.55, sc: 1.00 }, // Upper Sacred Way north flank toward Parthenon
  ];

  const triPedIM = new THREE.InstancedMesh(triPedGeo, warmPentelic, tripodSpecs.length);
  triPedIM.name = 'acropolis-ded:tripod-pedestals';
  triPedIM.castShadow = true; triPedIM.receiveShadow = true;
  const triBronzeIM = new THREE.InstancedMesh(delphicTripodGeo, dedBronze, tripodSpecs.length);
  triBronzeIM.name = 'acropolis-ded:bronze-delphic-tripods';
  triBronzeIM.castShadow = true; triBronzeIM.receiveShadow = true;
  for (let i = 0; i < tripodSpecs.length; i++) {
    const t = tripodSpecs[i];
    const wy = heightAt(t.x, t.z) - 0.08;
    Q.setFromAxisAngle(Y, t.rot);
    P.set(t.x, wy, t.z);
    S.set(t.sc, t.sc, t.sc);
    M.compose(P, Q, S);
    triPedIM.setMatrixAt(i, M);
    P.set(t.x, wy + 1.40 * t.sc, t.z);
    S.set(t.sc * 1.05, t.sc * 1.05, t.sc * 1.05);
    M.compose(P, Q, S);
    triBronzeIM.setMatrixAt(i, M);
  }
  triPedIM.instanceMatrix.needsUpdate = true; triPedIM.computeBoundingSphere();
  triBronzeIM.instanceMatrix.needsUpdate = true; triBronzeIM.computeBoundingSphere();
  g.add(triPedIM, triBronzeIM);

  // --- C) 5 Carved Marble Offering Tables (Trapezai) w/ Dark-Bronze Phialai & Libation Pitchers ---
  const trapezaStoneGeos = [];
  // Deep slope-grounded foundation & base slab
  trapezaStoneGeos.push(new THREE.BoxGeometry(1.60, 1.35, 0.98).translate(0, -0.65, 0));
  trapezaStoneGeos.push(new THREE.BoxGeometry(1.48, 0.14, 0.86).translate(0, 0.07, 0));
  // Twin carved slab supports w/ lion-paw plinth blocks & recessed flutes
  for (const sx of [-0.52, 0.52]) {
    trapezaStoneGeos.push(new THREE.BoxGeometry(0.22, 0.10, 0.76).translate(sx, 0.19, 0));
    trapezaStoneGeos.push(new THREE.BoxGeometry(0.16, 0.58, 0.68).translate(sx, 0.53, 0));
    trapezaStoneGeos.push(new THREE.BoxGeometry(0.22, 0.08, 0.74).translate(sx, 0.86, 0));
  }
  // Overhanging moulded Pentelic marble tabletop
  trapezaStoneGeos.push(new THREE.BoxGeometry(1.54, 0.10, 0.88).translate(0, 0.95, 0));
  trapezaStoneGeos.push(new THREE.BoxGeometry(1.62, 0.06, 0.94).translate(0, 1.03, 0));
  const trapezaStoneGeo = mergeSimpleGeos(trapezaStoneGeos);

  // Bronze libation vessels seated atop the tabletop (2 wide shallow phialai + 1 oinochoe jug)
  const vesselGeos = [];
  const phiale1 = new THREE.CylinderGeometry(0.16, 0.09, 0.055, 12);
  phiale1.translate(-0.34, 1.088, 0.06);
  vesselGeos.push(phiale1);
  const phiale2 = new THREE.CylinderGeometry(0.13, 0.075, 0.048, 12);
  phiale2.translate(0.08, 1.084, -0.10);
  vesselGeos.push(phiale2);
  const jugBody = new THREE.LatheGeometry(
    [[0, 0], [0.065, 0], [0.085, 0.09], [0.072, 0.21], [0.036, 0.28], [0.055, 0.34], [0.045, 0.35]].map(([r, y]) => new THREE.Vector2(r, y)),
    10,
  );
  jugBody.translate(0.36, 1.06, 0.04);
  vesselGeos.push(jugBody);
  const trapezaVesselGeo = mergeSimpleGeos(vesselGeos);

  const trapezaSpecs = [
    { x: -105.4, z: -31.8, rot:  1.42, sc: 1.02 }, // Near Promachos west worshippers (Cluster A)
    { x:  -92.8, z: -24.4, rot:  0.12, sc: 0.98 }, // South side of Athena Promachos plinth
    { x:  -82.8, z: -36.8, rot: -0.22, sc: 1.04 }, // North-east of Promachos along Sacred Way
    { x:  -73.2, z: -19.2, rot:  0.28, sc: 0.96 }, // South sanctuary cluster
    { x:  -57.4, z: -31.2, rot: -0.15, sc: 1.00 }, // Midground Sacred Way altar table
  ];

  const trapIM = new THREE.InstancedMesh(trapezaStoneGeo, warmPentelic, trapezaSpecs.length);
  trapIM.name = 'acropolis-ded:offering-tables';
  trapIM.castShadow = true; trapIM.receiveShadow = true;
  const trapVesIM = new THREE.InstancedMesh(trapezaVesselGeo, dedBronze, trapezaSpecs.length);
  trapVesIM.name = 'acropolis-ded:offering-table-vessels';
  trapVesIM.castShadow = false; trapVesIM.userData.castShadow = false; trapVesIM.receiveShadow = true;
  for (let i = 0; i < trapezaSpecs.length; i++) {
    const tr = trapezaSpecs[i];
    const wy = heightAt(tr.x, tr.z) - 0.08;
    Q.setFromAxisAngle(Y, tr.rot);
    P.set(tr.x, wy, tr.z);
    S.set(tr.sc, tr.sc, tr.sc);
    M.compose(P, Q, S);
    trapIM.setMatrixAt(i, M);
    trapVesIM.setMatrixAt(i, M);
  }
  trapIM.instanceMatrix.needsUpdate = true; trapIM.computeBoundingSphere();
  trapVesIM.instanceMatrix.needsUpdate = true; trapVesIM.computeBoundingSphere();
  g.add(trapIM, trapVesIM);

  // --- D) 3 Stone-Weathered Sanctuary Herms (tapered poros pillar + arm bosses + bearded head) ---
  const hermGeos = [];
  hermGeos.push(new THREE.BoxGeometry(0.80, 1.35, 0.80).translate(0, -0.65, 0));
  hermGeos.push(new THREE.BoxGeometry(0.68, 0.22, 0.68).translate(0, 0.11, 0));
  const hShaft = new THREE.CylinderGeometry(0.24, 0.29, 1.38, 4, 1);
  hShaft.rotateY(Math.PI * 0.25);
  hShaft.translate(0, 0.22 + 0.69, 0);
  hermGeos.push(hShaft);
  // Square sanctuary arm bosses
  hermGeos.push(new THREE.BoxGeometry(0.62, 0.14, 0.16).translate(0, 1.44, 0));
  // Sculpted shoulder collar + bearded Archaic/Classical head
  hermGeos.push(new THREE.CylinderGeometry(0.14, 0.18, 0.10, 10).translate(0, 1.64, 0));
  const hHead = new THREE.SphereGeometry(0.145, 10, 8);
  hHead.scale(0.92, 1.18, 0.96);
  hHead.translate(0, 1.82, 0);
  hermGeos.push(hHead);
  // Wedge-shaped Classical beard & hair crown roll
  const hBeard = new THREE.ConeGeometry(0.085, 0.16, 6);
  hBeard.rotateX(Math.PI);
  hBeard.translate(0, 1.69, 0.08);
  hermGeos.push(hBeard);
  const weatheredHermGeo = mergeSimpleGeos(hermGeos);

  const hermSpecs = [
    { x: -101.8, z: -21.2, rot:  0.68, sc: 1.02 }, // Near Lemnia sanctuary entrance
    { x:  -77.6, z: -28.6, rot:  2.75, sc: 0.98 }, // Sacred Way threshold marker
    { x:  -48.6, z: -21.6, rot: -0.92, sc: 1.00 }, // Parthenon West approach boundary
  ];

  const hermIM = new THREE.InstancedMesh(weatheredHermGeo, porosStone, hermSpecs.length);
  hermIM.name = 'acropolis-ded:sanctuary-herms';
  hermIM.castShadow = true; hermIM.receiveShadow = true;
  for (let i = 0; i < hermSpecs.length; i++) {
    const h = hermSpecs[i];
    const wy = heightAt(h.x, h.z) - 0.08;
    Q.setFromAxisAngle(Y, h.rot);
    P.set(h.x, wy, h.z);
    S.set(h.sc, h.sc, h.sc);
    M.compose(P, Q, S);
    hermIM.setMatrixAt(i, M);
  }
  hermIM.instanceMatrix.needsUpdate = true; hermIM.computeBoundingSphere();
  g.add(hermIM);

  // --- E) 2 Weathered Stepped Dedication Statue Bases w/ Bronze Votive Rings & Offering Plaques ---
  const baseGeos = [];
  baseGeos.push(new THREE.BoxGeometry(1.98, 1.50, 1.42).translate(0, -0.72, 0));
  baseGeos.push(new THREE.BoxGeometry(1.78, 0.24, 1.24).translate(0, 0.12, 0));
  baseGeos.push(new THREE.BoxGeometry(1.52, 0.68, 1.02).translate(0, 0.58, 0));
  baseGeos.push(new THREE.BoxGeometry(1.66, 0.14, 1.14).translate(0, 0.99, 0));
  const dedBaseGeo = mergeSimpleGeos(baseGeos);

  const ringGeos = [];
  const vRing = new THREE.TorusGeometry(0.24, 0.036, 8, 18);
  vRing.rotateX(Math.PI * 0.5);
  vRing.translate(-0.26, 1.09, 0);
  ringGeos.push(vRing);
  const vBowl = new THREE.CylinderGeometry(0.19, 0.11, 0.07, 12);
  vBowl.translate(0.32, 1.095, 0.04);
  ringGeos.push(vBowl);
  const dedBaseBronzeGeo = mergeSimpleGeos(ringGeos);

  const baseSpecs = [
    { x: -85.8, z: -32.2, rot:  0.22, sc: 1.00 }, // East side of Promachos plinth
    { x: -63.4, z: -40.8, rot:  2.84, sc: 1.04 }, // North terrace near decree stelae
  ];

  const baseIM = new THREE.InstancedMesh(dedBaseGeo, porosStone, baseSpecs.length);
  baseIM.name = 'acropolis-ded:stepped-bases';
  baseIM.castShadow = true; baseIM.receiveShadow = true;
  const baseBronzeIM = new THREE.InstancedMesh(dedBaseBronzeGeo, dedBronze, baseSpecs.length);
  baseBronzeIM.name = 'acropolis-ded:stepped-base-offerings';
  baseBronzeIM.castShadow = false; baseBronzeIM.userData.castShadow = false;
  for (let i = 0; i < baseSpecs.length; i++) {
    const b = baseSpecs[i];
    const wy = heightAt(b.x, b.z) - 0.08;
    Q.setFromAxisAngle(Y, b.rot);
    P.set(b.x, wy, b.z);
    S.set(b.sc, b.sc, b.sc);
    M.compose(P, Q, S);
    baseIM.setMatrixAt(i, M);
    baseBronzeIM.setMatrixAt(i, M);
  }
  baseIM.instanceMatrix.needsUpdate = true; baseIM.computeBoundingSphere();
  baseBronzeIM.instanceMatrix.needsUpdate = true; baseBronzeIM.computeBoundingSphere();
  g.add(baseIM, baseBronzeIM);

  return g;
}

// ---------------------------------------------------------------------------
// ROUND 46 HERO MONUMENT SCULPTURES:
//   A) Hephaisteion East & West Carved Pedimental Relief Figures (Shot 17!)
//   B) Agora Monument of the Eponymous Heroes — 10 Bronze Tribal Statues (Shots 08, 20!)
//   C) Agora Tyrannicides Bronze Statues — Harmodius & Aristogeiton (Shots 08, 20!)
//   D) Kerameikos Hero Funerary Monuments: Fluted Relief Lekythoi, Carved Relief
//      Naiskos Stelai w/ Rosettes & Votive Wreaths, Charging Bull, Guardian Lion &
//      Winged Sphinx Monuments on Stepped Ashlar Family Periboloi (Shots 09, 23!)
// ---------------------------------------------------------------------------

/** A) Carved Parian marble pedimental relief groups for Hephaisteion East (+Z, Shot 17!) & West (-Z) gables. */
function buildHephaisteionPediments() {
  const s = MONUMENTS_406BCE.hephaisteion;
  const hGrp = new THREE.Group();
  hGrp.name = 'hephaisteion-pediment-sculptures';
  const hRotY = bearingToRotY(s.bearingDeg);
  const hC = Math.cos(hRotY), hS = Math.sin(hRotY);
  let hHMax = heightAt(s.enu[0], s.enu[1]);
  for (const sx of [-0.5, 0, 0.5]) {
    for (const sz of [-0.5, 0, 0.5]) {
      const lx = sx * (s.W + 2.8), lz = sz * (s.L + 2.8);
      const h = heightAt(s.enu[0] + lx * hC + lz * hS, s.enu[1] - lx * hS + lz * hC);
      if (h > hHMax) hHMax = h;
    }
  }
  const yFloor = Math.max(heightAt(s.enu[0], s.enu[1]) + 1.2, hHMax + 0.55);
  hGrp.position.set(s.enu[0], yFloor, s.enu[1]);
  hGrp.rotation.y = hRotY;

  const ci = columnInfo({ order: 'doric', height: s.colH });
  const D = ci.D;
  const e = 0.55 * D;
  const ax = s.W * 0.5 - e;
  const az = s.L * 0.5 - e;
  const fA = ci.abacus * 0.5 * 0.97;
  const hA = 0.72 * D, hF = 0.72 * D, hG = 0.38 * D;
  const yBase = s.colH + hA + hF + hG;
  const ov = 0.42 * D;
  const zT = fA - 0.07 * D;
  const pitch = (14.0 * Math.PI) / 180;
  const half = ax + fA + ov;
  const Hp = half * Math.tan(pitch);

  const pedSpec = {
    baseWidth: 2 * (half - ov) - 0.3,
    height: Hp - 0.06 * D,
    depth: (fA - zT) + ov - 0.04,
  };

  const tympBlue = marbleMaterial({ variant: 'egyptian_blue', tint: 0x173657 });
  const triW = pedSpec.baseWidth * 0.49;
  const triH = pedSpec.height * 0.96;
  const tympShape = new THREE.Shape();
  tympShape.moveTo(-triW, 0);
  tympShape.lineTo(triW, 0);
  tympShape.lineTo(0, triH);
  tympShape.closePath();
  const tympGeo = new THREE.ShapeGeometry(tympShape);

  const pedMat = makeSculptedMarbleMaterial('heph-ped-parian', { baseHex: 0xf4ecdc, polyTintHex: 0xc99c52, polyWeight: 0.14 });
  const buckets = new Map();
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  const P = new THREE.Vector3(), Sc = new THREE.Vector3(), endM = new THREE.Matrix4();

  for (const end of [{ signZ: 1, rotY: 0, seed: 406711 }, { signZ: -1, rotY: Math.PI, seed: 406722 }]) {
    const backing = new THREE.Mesh(tympGeo, tympBlue);
    backing.position.set(0, yBase + 0.02, end.signZ * (az + zT + 0.03));
    backing.rotation.y = end.rotY;
    backing.receiveShadow = true;
    hGrp.add(backing);

    const rng = { random: mulberry32(end.seed) };
    const layout = composePediment(pedSpec, rng);
    endM.makeRotationY(end.rotY);
    endM.setPosition(0, yBase, end.signZ * (az + zT));

    for (let i = 0; i < layout.length; i++) {
      const f = layout[i];
      const sc = f.s * 1.04;
      P.set(f.u, 0.02, Math.max(0.11, f.z));
      E.set(0, f.yaw || 0, f.roll || 0, 'YXZ');
      Q.setFromEuler(E);
      Sc.set(f.mirror ? -sc : sc, sc, sc * 0.84);
      M.compose(P, Q, Sc);
      const key = TYPE_ALIAS[f.id] || 'koreStraps';
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(endM.clone().multiply(M));
    }
  }
  for (const [typeId, mats] of buckets) {
    const geo = getSculptedFigureGeometry(typeId);
    const im = new THREE.InstancedMesh(geo, pedMat, mats.length);
    for (let i = 0; i < mats.length; i++) im.setMatrixAt(i, mats[i]);
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    im.castShadow = false; im.userData.castShadow = false;
    im.receiveShadow = true;
    im.name = `hephaisteion-ped:${typeId}`;
    hGrp.add(im);
  }
  return hGrp;
}

/** B) Monument of the Eponymous Heroes — 10 sculpted dark-patinated bronze tribal hero statues mounted cleanly atop the Agora enclosure! */
function buildAgoraEponymousHeroesStatues() {
  const g = new THREE.Group();
  g.name = 'agora-eponymous-heroes-10-bronzes';
  const cx = -382.0, cz = -442.0, rotY = 0.14, len = 10.6;
  const baseY = heightAt(cx, cz) + 2.02;
  g.position.set(cx, baseY, cz);
  g.rotation.y = rotY;

  const bronzeMat = makeMuseumBronzeMaterial('eponymous-10-heroes-bronze', { patina: 0.34 });
  const marble = marbleMaterial({ variant: 'pentelic', tint: 0xdcccb0 });
  const types = ['warrior', 'oratorScroll', 'athenaMini', 'warrior', 'oratorScroll', 'warrior', 'athenaMini', 'oratorScroll', 'warrior', 'oratorScroll'];
  const plinthGeos = [];
  const buckets = new Map();
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  const P = new THREE.Vector3(), Sc = new THREE.Vector3();

  for (let i = 0; i < 10; i++) {
    // 10 tribal hero statues evenly spaced along the 10.6m marble cornice, slightly staggered off tripod centers
    const hz = -len * 0.45 + (i / 9) * (len * 0.90);
    const hx = (i % 2 === 0 ? 0.18 : -0.18);
    plinthGeos.push(new THREE.BoxGeometry(0.46, 0.14, 0.46).translate(hx, 0.07, hz));
    const tId = types[i];
    if (!buckets.has(tId)) buckets.set(tId, []);
    P.set(hx, 0.14, hz);
    E.set(0, Math.PI * 0.5 + (i % 2 === 0 ? -0.18 : 0.18), 0);
    Q.setFromEuler(E);
    const sc = 0.82 + (i % 3) * 0.03;
    Sc.set(sc, sc, sc);
    M.compose(P, Q, Sc);
    buckets.get(tId).push(M.clone());
  }
  const pMesh = new THREE.Mesh(mergeSimpleGeos(plinthGeos), marble);
  pMesh.castShadow = false; pMesh.receiveShadow = true;
  g.add(pMesh);

  for (const [tId, mats] of buckets) {
    const geo = getSculptedFigureGeometry(tId);
    const im = new THREE.InstancedMesh(geo, bronzeMat, mats.length);
    for (let i = 0; i < mats.length; i++) im.setMatrixAt(i, mats[i]);
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    im.castShadow = true; im.receiveShadow = true;
    im.name = `eponymous-heroes:${tId}`;
    g.add(im);
  }
  return g;
}

/** C) Iconic Classical Agora Tyrannicides Bronze Group (Harmodius & Aristogeiton, Kritios & Nesiotes 477 BCE — Shots 08 & 20!). */
function buildAgoraTyrannicidesMonument() {
  const g = new THREE.Group();
  g.name = 'agora-tyrannicides-harmodius-aristogeiton';
  // Heroic placement along Panathenaic Way in central Agora (clearly visible in Shot 08 & Shot 20 without obstructing stalls!)
  const wx = -362.5, wz = -454.5;
  const wy = heightAt(wx, wz) - 0.08;
  g.position.set(wx, wy, wz);
  g.rotation.y = 0.92; // Facing ESE toward arriving citizens & Shot 08 camera!

  const pentelic = marbleMaterial({ variant: 'pentelic', tint: 0xdccbb0 });
  const poros = marbleMaterial({ variant: 'poros' });
  const bronzeMat = makeMuseumBronzeMaterial('tyrannicides-dark-bronze', { patina: 0.36 });
  const bladeMat = patinaBronzeMaterial({ color: new THREE.Color(0x6e593c), roughness: 0.34 });

  // Stepped Pentelic pedestal with deep foundation skirt & Simonides Greek epigram plaque
  const pedParts = [
    new THREE.BoxGeometry(3.8, 1.6, 2.4).translate(0, -0.78, 0),
    new THREE.BoxGeometry(3.5, 0.26, 2.1).translate(0, 0.13, 0),
    new THREE.BoxGeometry(3.1, 0.24, 1.75).translate(0, 0.38, 0),
    new THREE.BoxGeometry(2.75, 1.38, 1.42).translate(0, 1.19, 0),
    new THREE.BoxGeometry(3.02, 0.18, 1.66).translate(0, 1.97, 0),
  ];
  const pedMesh = new THREE.Mesh(mergeSimpleGeos(pedParts), pentelic);
  pedMesh.castShadow = true; pedMesh.receiveShadow = true;
  g.add(pedMesh);

  const inscMat = makeGreekInscriptionPlaqueMaterial('ΑΡΜΟΔΙΟΣ  ΚΑΙ  ΑΡΙΣΤΟΓΕΙΤΩΝ');
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 0.34), inscMat);
  pl.position.set(0, 1.36, 0.725);
  g.add(pl);

  // Twin Heroic Striding Bronze Figures (Aristogeiton left lunging forward w/ extended sword, Harmodius right slashing overhead!)
  const wGeo = getSculptedFigureGeometry('warrior');
  const hGeo = getSculptedFigureGeometry('oratorScroll');
  const topY = 2.06;

  // Aristogeiton (older bearded hero striding forward-left with sword extended)
  const arist = new THREE.Mesh(wGeo, bronzeMat);
  arist.position.set(-0.62, topY, 0.05);
  arist.rotation.set(0.06, -0.22, 0.04);
  arist.scale.set(1.22, 1.24, 1.22);
  arist.castShadow = true; arist.receiveShadow = true;
  g.add(arist);

  // Harmodius (young hero striding forward-right in dynamic counter-pose with raised sword!)
  const harm = new THREE.Mesh(hGeo, bronzeMat);
  harm.position.set(0.64, topY, -0.04);
  harm.rotation.set(-0.04, 0.32, -0.05);
  harm.scale.set(-1.18, 1.20, 1.18);
  harm.castShadow = true; harm.receiveShadow = true;
  g.add(harm);

  // Sculpted bronze Classical swords (`xiphos` / `kopis`) held dynamically by both Tyrannicides
  const swordGeo = mergeSimpleGeos([
    new THREE.BoxGeometry(0.055, 0.78, 0.018).translate(0, 0.42, 0),
    new THREE.BoxGeometry(0.18, 0.036, 0.04).translate(0, 0.02, 0),
    new THREE.CylinderGeometry(0.024, 0.024, 0.18, 6).translate(0, -0.08, 0),
  ]);
  const sw1 = new THREE.Mesh(swordGeo, bladeMat);
  sw1.position.set(-0.98, topY + 1.48, 0.48);
  sw1.rotation.set(1.18, -0.25, 0.35);
  const sw2 = new THREE.Mesh(swordGeo, bladeMat);
  sw2.position.set(0.95, topY + 2.08, 0.16);
  sw2.rotation.set(-0.55, 0.25, -0.82);
  g.add(sw1, sw2);

  return g;
}

/**
 * D) MUSEUM-GRADE KERAMEIKOS FUNERARY MONUMENTS & TOMBS (Shots 09 & 23!):
 *    - Stepped ashlar family enclosure walls (`periboloi`) w/ golden-ochre ferric iron patina & lichen crevices
 *    - Fluted & relief-carved Pentelic marble lekythoi w/ curved handles, neck moldings & votive ribbons/wreaths
 *    - Carved relief pediment naiskos tomb stelai w/ rosettes, 3D dexiosis relief figures & Greek epitaphs
 *    - Sculpted Funerary Charging Bull (Tomb of Dionysios of Kollytos), Guardian Lion & Winged Sphinx monuments!
 */
function buildKerameikosHeroFuneraryMonuments() {
  const g = new THREE.Group();
  g.name = 'kerameikos-hero-funerary-monuments';

  // Custom weathered Pentelic funerary marble TSL material with rich warm golden-ochre ferric patina & dark weathered crevices (cached!)
  const makeWeatheredFuneraryMarble = (name, baseHex = 0xd4be98) => {
    const mat = new THREE.MeshStandardNodeMaterial({ roughness: 0.78, metalness: 0.0 });
    mat.name = name;
    const wp = positionWorld;
    const wn = normalize(normalWorld);
    const nMacro = mx_fractal_noise_float(wp.mul(0.55), 3, 2.0, 0.5).mul(0.5).add(0.5);
    const nFine = mx_noise_float(wp.mul(5.2)).mul(0.5).add(0.5);
    const nLichen = mx_noise_float(wp.mul(2.8).add(vec3(7.1, 3.3, 12.4))).mul(0.5).add(0.5);
    const upFacing = clamp(wn.y, 0.0, 1.0);
    const baseCol = color(baseHex);
    const ochrePatina = color(0xad8044); // Rich Attic ferric golden-ochre iron staining
    const lichenCrevice = color(0x5b5842); // Weathered olive-brown limestone lichen & shadow crevice patina
    let col = mix(baseCol, ochrePatina, clamp(nMacro.mul(0.62).sub(0.06), 0.0, 0.54));
    const lichenMask = smoothstep(0.54, 0.82, nLichen).mul(upFacing.mul(0.55).add(0.45)).mul(0.48);
    col = mix(col, lichenCrevice, lichenMask);
    col = col.mul(float(0.86).add(nFine.mul(0.22)));
    mat.colorNode = col;
    mat.roughnessNode = clamp(float(0.68).add(lichenMask.mul(0.22)).add(nFine.mul(0.10)), 0.56, 0.95);
    return mat;
  };

  const funeraryMarble = makeWeatheredFuneraryMarble('kerameikos:weathered-pentelic-marble', 0xd8c6a6);
  const funeraryPoros = makeWeatheredFuneraryMarble('kerameikos:weathered-peribolos-poros', 0xb8a688);

  const ribbonMat = new THREE.MeshStandardNodeMaterial({ color: 0x8e2c22, roughness: 0.82, metalness: 0.0 });
  const wreathMat = new THREE.MeshStandardNodeMaterial({ color: 0x4b5c34, roughness: 0.78, metalness: 0.10 });
  // The repeated dexiosis relief is anonymous. Hegeso's stele depicts a
  // seated woman with her attendant, not this standing pair.
  const epitaphMat = fantasy ? makeGreekInscriptionPlaqueMaterial('ΗΓΗΣΩ  ΠΡΟΞΕΝΟ') : null;
  const bullPlaqueMat = fantasy ? makeGreekInscriptionPlaqueMaterial('ΔΙΟΝΥΣΙΟΣ  ΑΛΦΙΝΟΥ') : null;
  const darkBronze = fantasy ? makeMuseumBronzeMaterial('kerameikos:funerary-bull-bronze', { patina: 0.40 }) : null;

  // 1) Carved Deeply-Fluted Pentelic Marble Funerary Lekythos Geometry (24 deep concave flutes + waist relief band + ribbon handle!)
  const lekythosProf = [
    [0.01, 0.00], [0.40, 0.00], [0.42, 0.08], [0.32, 0.14], [0.18, 0.24],
    [0.24, 0.36], [0.42, 0.68], [0.54, 1.12], [0.58, 1.56], [0.54, 1.84],
    [0.36, 1.98], [0.18, 2.06], [0.16, 2.38], [0.28, 2.52], [0.34, 2.66],
    [0.28, 2.70], [0.16, 2.58], [0.01, 2.48],
  ];
  // Deeper crisp 24-flute carving (0.036m relief) + bold shoulder gadroons & waist relief rings so flutes catch raking sunlight in crop_06!
  const flutedLekythosBody = revolveGeo(resampleProfile(lekythosProf, 54), 56, (th, y, r) => {
    const fluteMask = (y > 0.38 && y < 1.86) ? Math.sin(((y - 0.38) / 1.48) * Math.PI) : 0;
    const bandMask = (y > 1.02 && y < 1.50) ? 0.10 : 1.0;
    const flute = Math.cos(th * 24) * 0.036 * fluteMask * bandMask;
    const mouldRing = (Math.abs(y - 1.00) < 0.038 || Math.abs(y - 1.52) < 0.038 || Math.abs(y - 2.04) < 0.034) ? 0.036 : 0;
    return r + flute + mouldRing;
  });
  const lekHandleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.46, 1.82, 0),
    new THREE.Vector3(0.56, 2.08, 0),
    new THREE.Vector3(0.45, 2.35, 0),
    new THREE.Vector3(0.18, 2.36, 0),
  ]);
  const lekParts = [
    new THREE.BoxGeometry(0.94, 0.18, 0.94).translate(0, 0.09, 0),
    flutedLekythosBody.translate(0, 0.18, 0),
    new THREE.TubeGeometry(lekHandleCurve, 14, 0.056, 8, false).translate(0, 0.18, 0),
  ];
  // Carved high-relief figures & rosettes wrapping the waist band of the lekythos
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const med = new THREE.CylinderGeometry(0.11, 0.13, 0.08, 12);
    med.rotateZ(Math.PI * 0.5);
    med.rotateY(-a);
    med.translate(Math.cos(a) * 0.58, 1.44, Math.sin(a) * 0.58);
    lekParts.push(med);
  }
  const flutedLekythosGeo = mergeSimpleGeos(lekParts);
  const lekWreathGeo = mergeSimpleGeos([
    new THREE.TorusGeometry(0.22, 0.045, 6, 16).rotateX(Math.PI * 0.5).translate(0, 2.26, 0),
    new THREE.TorusGeometry(0.57, 0.038, 6, 22).rotateX(Math.PI * 0.5).translate(0, 1.76, 0),
  ]);
  const lekRibbonGeo = mergeSimpleGeos([
    new THREE.BoxGeometry(0.11, 0.64, 0.03).rotateZ(0.18).translate(0.28, 1.92, 0.36),
    new THREE.BoxGeometry(0.10, 0.56, 0.03).rotateZ(-0.22).translate(-0.22, 1.88, 0.42),
  ]);

  // 2) Carved Relief Naiskos Grave Stele Geometry (deep recessed dark-crevice shrine niche, fluted pilasters, pediment + rosettes + 3D dexiosis relief!)
  const steleParts = [
    new THREE.BoxGeometry(1.78, 0.24, 0.90).translate(0, 0.12, 0),
    new THREE.BoxGeometry(1.54, 0.22, 0.74).translate(0, 0.35, 0),
    new THREE.BoxGeometry(1.38, 2.26, 0.26).translate(0, 1.58, -0.14),
    // Flanking carved Ionic pilasters framing the deep relief niche
    new THREE.BoxGeometry(0.22, 2.22, 0.52).translate(-0.62, 1.56, 0.06),
    new THREE.BoxGeometry(0.22, 2.22, 0.52).translate( 0.62, 1.56, 0.06),
    new THREE.BoxGeometry(0.30, 0.14, 0.60).translate(-0.62, 2.66, 0.08),
    new THREE.BoxGeometry(0.30, 0.14, 0.60).translate( 0.62, 2.66, 0.08),
    // Moulded architrave & overhanging geison cornice
    new THREE.BoxGeometry(1.66, 0.26, 0.62).translate(0, 2.86, 0.08),
    new THREE.BoxGeometry(1.88, 0.15, 0.72).translate(0, 3.06, 0.10),
    // Bold deeply carved twin floral rosettes on upper stele shaft
    new THREE.CylinderGeometry(0.13, 0.14, 0.08, 14).rotateX(Math.PI * 0.5).translate(-0.36, 2.86, 0.39),
    new THREE.CylinderGeometry(0.13, 0.14, 0.08, 14).rotateX(Math.PI * 0.5).translate( 0.36, 2.86, 0.39),
  ];
  const pedS = new THREE.Shape();
  pedS.moveTo(-0.90, 0); pedS.lineTo(0.90, 0); pedS.lineTo(0, 0.58); pedS.closePath();
  const pedEx = new THREE.ExtrudeGeometry(pedS, { depth: 0.58, bevelEnabled: false });
  pedEx.translate(0, 3.13, -0.22);
  steleParts.push(pedEx);
  steleParts.push(
    new THREE.ConeGeometry(0.15, 0.38, 6).scale(1.0, 1.0, 0.45).translate(0, 3.86, 0.05),
    new THREE.ConeGeometry(0.11, 0.24, 6).scale(1.0, 1.0, 0.45).translate(-0.86, 3.25, 0.05),
    new THREE.ConeGeometry(0.11, 0.24, 6).scale(1.0, 1.0, 0.45).translate( 0.86, 3.25, 0.05),
  );
  // 3D high-relief classical farewell figures (`dexiosis`!) projecting crisply out of the shadowed naiskos niche
  const relFig1 = getSculptedFigureGeometry('koreStraps').clone();
  relFig1.scale(0.68, 0.84, 0.34);
  relFig1.translate(-0.24, 0.50, 0.12);
  const relFig2 = getSculptedFigureGeometry('oratorScroll').clone();
  relFig2.scale(0.66, 0.86, 0.34);
  relFig2.translate(0.26, 0.50, 0.12);
  steleParts.push(relFig1, relFig2);
  const carvedNaiskosGeo = mergeSimpleGeos(steleParts);
  // Deep shadow-stone recessed naiskos background slab so the white carved relief figures pop with dramatic museum contrast!
  const nicheBackMat = marbleMaterial({ variant: 'poros', tint: 0x43392c, roughness: 0.94 });
  const nicheBackGeo = new THREE.BoxGeometry(1.04, 2.10, 0.05).translate(0, 1.56, 0.005);

  // 3) Round 47 [crop_06]: ANATOMICALLY LOFTED CLASSICAL BRONZE CHARGING BULL (Tomb of Dionysios of Kollytos!)
  //    Continuous multi-station muscular cross-section loft (haunches -> narrow waist -> broad ribcage -> muscular withers hump
  //    -> thick bull neck -> sculpted brow/muzzle/dewlap + bent articulated legs w/ knees, fetlocks & hooves — ZERO balloon spheres or straight pipes!)
  let bullGeo;
  if (fantasy) {
    const bullParts = [];
    // Build continuous anatomical lofted torso-neck-head mesh from x = -0.92 (rump) to x = +1.36 (muzzle)
    const stations = [
      // [x, yCenter, ryHeight, rzWidth, yTopBoost, yDewlap]
      [-0.90, 1.10, 0.14, 0.14, 0.00, 0.00], // rump tip
      [-0.76, 1.14, 0.36, 0.32, 0.04, 0.00], // pelvic haunches
      [-0.48, 1.12, 0.42, 0.36, 0.02, 0.02], // muscular flank
      [-0.12, 1.10, 0.44, 0.38, 0.00, 0.03], // barrel ribcage
      [ 0.24, 1.18, 0.52, 0.44, 0.10, 0.08], // massive shoulder withers hump
      [ 0.58, 1.24, 0.54, 0.45, 0.16, 0.14], // bull hump crest & deep chest brisket
      [ 0.86, 1.14, 0.40, 0.32, 0.08, 0.16], // bowed charging neck & hanging dewlap
      [ 1.08, 1.02, 0.28, 0.24, 0.02, 0.06], // broad taurine skull & brow
      [ 1.28, 0.90, 0.18, 0.16, 0.00, 0.02], // tapered snout
      [ 1.38, 0.87, 0.11, 0.11, 0.00, 0.00], // muzzle tip
    ];
    const ringSegs = 18;
    const pos = [], uvs = [], idx = [];
    for (let si = 0; si < stations.length; si++) {
      const [sx, sy, ry, rz, topB, dew] = stations[si];
      const u = si / (stations.length - 1);
      for (let ri = 0; ri <= ringSegs; ri++) {
        const th = (ri / ringSegs) * Math.PI * 2;
        const cT = Math.cos(th), sT = Math.sin(th);
        // Sculpt anatomical cross-section: subtle spinal ridge on top, deep dewlap fold underneath, rib definition on flanks
        const yOff = sT * ry + (sT > 0 ? Math.pow(sT, 3) * topB : -Math.pow(-sT, 3) * dew);
        const zOff = cT * rz * (1.0 - 0.10 * Math.abs(sT));
        pos.push(sx, sy + yOff, zOff);
        uvs.push(u * 2.0, ri / ringSegs);
      }
    }
    const stride = ringSegs + 1;
    for (let si = 0; si < stations.length - 1; si++) {
      for (let ri = 0; ri < ringSegs; ri++) {
        const a = si * stride + ri;
        const b = a + 1;
        const c = (si + 1) * stride + ri;
        const d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
    const bodyG = new THREE.BufferGeometry();
    bodyG.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    bodyG.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    bodyG.setIndex(idx);
    bodyG.computeVertexNormals();
    bullParts.push(bodyG);

    // Sweeping crescent taurine horns + sculpted pointed ears
    for (const sgn of [-1, 1]) {
      const hornC = new THREE.CatmullRomCurve3([
        new THREE.Vector3(1.06, 1.20, sgn * 0.15),
        new THREE.Vector3(1.22, 1.28, sgn * 0.36),
        new THREE.Vector3(1.48, 1.48, sgn * 0.38),
        new THREE.Vector3(1.62, 1.60, sgn * 0.30),
      ]);
      bullParts.push(new THREE.TubeGeometry(hornC, 10, 0.044, 7, false));
      const ear = new THREE.ConeGeometry(0.055, 0.18, 6);
      ear.rotateZ(sgn * 0.9); ear.rotateX(sgn * 1.1);
      ear.translate(1.00, 1.14, sgn * 0.24);
      bullParts.push(ear);
    }

    // 4 Articulated Charging Muscular Legs (upper thigh/shoulder -> bent knee/hock -> tapered cannon bone -> cloven hoof!)
    const pushArticulatedLeg = (pts, radii) => {
      const cLeg = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
      const segs = 12, radSegs = 8;
      const frames = cLeg.computeFrenetFrames(segs, false);
      const lp = [], lu = [], li = [];
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const P = cLeg.getPointAt(t);
        // Interpolate radius smoothly from muscular upper shoulder/thigh down to slender fetlock & flared hoof
        const idxF = t * (radii.length - 1);
        const i0 = Math.floor(idxF), i1 = Math.min(radii.length - 1, i0 + 1);
        const r = radii[i0] + (radii[i1] - radii[i0]) * (idxF - i0);
        const N = frames.normals[i], B = frames.binormals[i];
        for (let j = 0; j <= radSegs; j++) {
          const a = (j / radSegs) * Math.PI * 2;
          const vx = P.x + r * (Math.cos(a) * N.x + Math.sin(a) * B.x);
          const vy = P.y + r * (Math.cos(a) * N.y + Math.sin(a) * B.y);
          const vz = P.z + r * (Math.cos(a) * N.z + Math.sin(a) * B.z);
          lp.push(vx, vy, vz);
          lu.push(j / radSegs, t);
        }
      }
      const st = radSegs + 1;
      for (let i = 0; i < segs; i++) {
        for (let j = 0; j < radSegs; j++) {
          const a = i * st + j, b = a + 1, c = (i + 1) * st + j, d = c + 1;
          li.push(a, c, b, b, c, d);
        }
      }
      const lg = new THREE.BufferGeometry();
      lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
      lg.setAttribute('uv', new THREE.Float32BufferAttribute(lu, 2));
      lg.setIndex(li);
      lg.computeVertexNormals();
      bullParts.push(lg);
    };
    // Front-left planting forward; front-right bent dynamically pawing the earth; rear legs driving forward!
    pushArticulatedLeg([[0.46, 0.96,  0.26], [0.64, 0.56,  0.28], [0.76, 0.24,  0.26], [0.80, 0.02,  0.26]], [0.16, 0.11, 0.075, 0.095]);
    pushArticulatedLeg([[0.40, 0.94, -0.26], [0.56, 0.58, -0.27], [0.38, 0.28, -0.26], [0.44, 0.04, -0.26]], [0.16, 0.11, 0.075, 0.095]);
    pushArticulatedLeg([[-0.54, 0.98,  0.25], [-0.74, 0.58,  0.26], [-0.56, 0.26,  0.25], [-0.52, 0.02,  0.25]], [0.18, 0.12, 0.075, 0.095]);
    pushArticulatedLeg([[-0.60, 0.98, -0.25], [-0.82, 0.56, -0.26], [-0.76, 0.24, -0.25], [-0.72, 0.02, -0.25]], [0.18, 0.12, 0.075, 0.095]);

    // Sweeping sculpted tail w/ tufted tip
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.84, 1.24, 0),
      new THREE.Vector3(-1.08, 0.96, 0.06),
      new THREE.Vector3(-1.04, 0.58, 0.12),
      new THREE.Vector3(-0.96, 0.36, 0.14),
    ]);
    bullParts.push(new THREE.TubeGeometry(tailCurve, 9, 0.034, 6, false));
    bullParts.push(new THREE.ConeGeometry(0.068, 0.18, 7).rotateZ(Math.PI).translate(-0.96, 0.32, 0.14));
    bullGeo = mergeSimpleGeos(bullParts);
  }

  // 4) Sculpted Funerary Guardian Lion / Winged Sphinx Geometry (reclining majestic lion/sphinx on stepped pillar!)
  const sphinxParts = [];
  sphinxParts.push(new THREE.BoxGeometry(1.45, 0.22, 0.72).translate(0, 0.11, 0));
  // Seated/crouching feline torso & haunches
  sphinxParts.push(new THREE.SphereGeometry(0.38, 12, 9).scale(1.48, 0.86, 0.80).translate(-0.08, 0.56, 0));
  // Proud upright chest, noble head & sculpted lion mane / sphinx headdress
  sphinxParts.push(new THREE.CylinderGeometry(0.24, 0.32, 0.58, 10).rotateZ(-0.22).translate(0.36, 0.84, 0));
  sphinxParts.push(new THREE.SphereGeometry(0.26, 12, 9).translate(0.46, 1.22, 0));
  // Twin extended front paws resting proudly on the plinth
  for (const sgn of [-1, 1]) {
    sphinxParts.push(new THREE.BoxGeometry(0.58, 0.16, 0.16).translate(0.52, 0.30, sgn * 0.20));
    // Sweeping Archaic/Classical sickle-shaped marble wings rising behind shoulders!
    const wS = new THREE.Shape();
    wS.moveTo(0, 0); wS.quadraticCurveTo(-0.55, 0.42, -0.78, 1.05);
    wS.quadraticCurveTo(-0.32, 0.86, -0.05, 0.32); wS.closePath();
    const wing = new THREE.ExtrudeGeometry(wS, { depth: 0.07, bevelEnabled: false });
    wing.rotateY(sgn * 0.16);
    wing.translate(0.22, 0.72, sgn * 0.22 - 0.035);
    sphinxParts.push(wing);
  }
  const sphinxGeo = mergeSimpleGeos(sphinxParts);

  // Curated Hero Kerameikos Family Periboloi flanking Shot 09 (`[-738,-818]` -> `[-678,-772]`) & Shot 23!
  // Round 49 [crop_06]: Restored heroPlots[0] back into crop_06's upper-left golden framing (`[-718.2, -814.8]`)
  // on a commanding +1.05m raised moulded ashlar Doric pier (`3.0m` tall) so the lofted bronze Charging Bull rises
  // majestically ABOVE & 100% CLEAR of the green roadside festoon garland against the Attic sky!
  const heroPlots = [
    // Left-foreground Hero Peribolos (Tomb of Dionysios of Kollytos — Lofted Charging Bronze Bull + Relief Naiskos + Fluted Lekythos!)
    { x: -718.2, z: -814.8, rotY: -0.82, hero: 'bull', bullLift: 1.05 },
    // Right-foreground Hero Peribolos (Tomb of Hegeso — Carved Relief Naiskos + Fluted Lekythos + Winged Sphinx!)
    { x: -725.5, z: -796.5, rotY: -2.72, hero: 'sphinx', bullLift: 0.0 },
    // Left-midground Hero Peribolos (Family Precinct w/ Relief Naiskos + Fluted Lekythos + Winged Sphinx!)
    { x: -700.5, z: -801.5, rotY: -0.82, hero: 'sphinx', bullLift: 0.0 },
    // Right-midground Hero Peribolos (Charging Bull Pillar + Relief Stele + Fluted Lekythos approaching Dipylon Gate!)
    { x: -707.0, z: -781.5, rotY: -2.72, hero: 'bull', bullLift: 0.45 },
    // Additional V9 Demosion Sema Hero Precincts visible in Shot 23!
    { x: -746.0, z: -838.0, rotY: -0.82, hero: 'bull', bullLift: 0.35 },
    { x: -754.0, z: -816.0, rotY: -2.72, hero: 'sphinx', bullLift: 0.0 },
  ];

  for (const hp of heroPlots) {
    const pg = new THREE.Group();
    const gy = heightAt(hp.x, hp.z);
    pg.position.set(hp.x, gy, hp.z);
    pg.rotation.y = hp.rotY;

    // Stepped ashlar family enclosure wall (`peribolos`, 7.2m × 4.6m) w/ deep -2.2m grounded skirt so zero corners hover on slopes!
    const wallParts = [
      new THREE.BoxGeometry(7.5, 3.0, 4.9).translate(0, -1.15, 0),
      new THREE.BoxGeometry(7.0, 1.15, 4.4).translate(0, 0.85, 0),
      // Projecting drafted corner quoins & mid-course band
      new THREE.BoxGeometry(7.16, 0.16, 4.56).translate(0, 0.82, 0),
    ];
    const pWall = new THREE.Mesh(mergeSimpleGeos(wallParts), funeraryPoros);
    pWall.castShadow = false; pWall.receiveShadow = true;
    pg.add(pWall);

    const pCap = new THREE.Mesh(new THREE.BoxGeometry(7.38, 0.24, 4.78), funeraryMarble);
    pCap.position.set(0, 1.54, 0);
    pCap.castShadow = false; pCap.receiveShadow = true;
    pg.add(pCap);

    const deckY = 1.66;

    // Centerpiece: Carved Relief Naiskos Grave Stele + Deep Shadowed Niche Backing + Greek Epitaph Plaque
    const stele = new THREE.Mesh(carvedNaiskosGeo, funeraryMarble);
    stele.position.set(-0.85, deckY, 0);
    stele.castShadow = true; stele.receiveShadow = true;
    const nBack = new THREE.Mesh(nicheBackGeo, nicheBackMat);
    nBack.position.set(-0.85, deckY, 0);
    pg.add(stele, nBack);
    if (epitaphMat) {
      const ep = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.22), epitaphMat);
      ep.position.set(-0.85, deckY + 2.86, 0.395);
      pg.add(ep);
    }

    // Flanking Museum-Grade Fluted Pentelic Marble Lekythos + Crimson Votive Ribbon + Wreath!
    const lek = new THREE.Mesh(flutedLekythosGeo, funeraryMarble);
    lek.position.set(-2.55, deckY, 0.45);
    lek.scale.setScalar(0.96);
    lek.castShadow = true; lek.receiveShadow = true;
    const lw = new THREE.Mesh(lekWreathGeo, wreathMat);
    lw.position.copy(lek.position); lw.scale.copy(lek.scale);
    const lr = new THREE.Mesh(lekRibbonGeo, ribbonMat);
    lr.position.copy(lek.position); lr.scale.copy(lek.scale);
    pg.add(lek, lw, lr);

    // The bull of Dionysios dates to c. 345 BCE. Omit its supporting
    // monument as well, retaining the family enclosure, stele and lekythos.
    if (hp.hero === 'bull' && !fantasy) {
      g.add(pg);
      continue;
    }
    const pilH = 1.95 + (hp.bullLift || 0);
    const pilParts = [
      new THREE.BoxGeometry(1.78, 0.24, 1.48).translate(1.85, deckY + 0.12, 0.10),
      new THREE.BoxGeometry(1.42, pilH, 1.12).translate(1.85, deckY + 0.24 + pilH * 0.5, 0.10),
      new THREE.BoxGeometry(1.74, 0.24, 1.42).translate(1.85, deckY + 0.36 + pilH, 0.10),
    ];
    const pilM = new THREE.Mesh(mergeSimpleGeos(pilParts), funeraryMarble);
    pilM.castShadow = true; pilM.receiveShadow = true;
    pg.add(pilM);

    const monTopY = deckY + 0.48 + pilH;
    if (hp.hero === 'bull') {
      const bullM = new THREE.Mesh(bullGeo, darkBronze);
      bullM.position.set(1.85, monTopY, 0.10);
      bullM.rotation.y = -0.35;
      bullM.scale.setScalar(0.92);
      bullM.castShadow = true; bullM.receiveShadow = true;
      pg.add(bullM);
      const bp = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 0.24), bullPlaqueMat);
      bp.position.set(1.85, deckY + 0.24 + pilH * 0.62, 0.67);
      pg.add(bp);
    } else {
      const spM = new THREE.Mesh(sphinxGeo, funeraryMarble);
      spM.position.set(1.85, monTopY, 0.10);
      spM.rotation.y = -0.55;
      spM.scale.setScalar(1.08);
      spM.castShadow = true; spM.receiveShadow = true;
      pg.add(spM);
    }

    g.add(pg);
  }

  return g;
}

// ---------------------------------------------------------------------------
// Master export called by buildAcropolisLookDev() in athens_acropolis_detail.js
// ---------------------------------------------------------------------------
export function buildAcropolisSculptures() {
  const root = new THREE.Group();
  root.name = 'acropolis-hero-sculptures';
  root.add(buildColossalAthenaPromachos());
  root.add(buildParthenonPediments());
  root.add(buildHephaisteionPediments());
  root.add(buildAcropolisStatuaryAndHonorifics());
  root.add(buildAcropolisBraziers());
  root.add(buildAcropolisPlanterUrns());
  root.add(buildAgoraHeroZeusStatue());
  root.add(buildAgoraEponymousHeroesStatues());
  root.add(buildAgoraTyrannicidesMonument());
  root.add(buildKerameikosHeroFuneraryMonuments());
  // The theatre portrait of Sophocles and the Lykeios type are both
  // fourth-century works. Exclude their bases and inscriptions too.
  if (fantasy) root.add(buildTheatreSophoclesMonument());
  // 5 new live-verified Public Domain SMK museum 3D scans + Classical Exedrae & Dedication Bases
  root.add(buildAthenaLemniaMonument());
  if (fantasy) root.add(buildAgoraApolloLykeiosMonument());
  root.add(buildClassicalAthenianHerms());
  root.add(buildSanctuaryRecliningDionysus());
  root.add(buildArmedAthenaVotive());
  root.add(buildSanctuaryExedraeAndBases());
  root.add(buildTallVotiveColumns());
  root.add(buildStreetOfTheTripodsChoregicMonuments());
  root.add(buildAcropolisSummitDedications());

/**
 * Round 41 [09 Erechtheion Caryatid Drapery Sharpening]:
 * Enhances the SMK Royal Cast Collection Caryatid scan with discrete 1-ring mean-curvature
 * analysis, chiseled vertical peplos fold depth (+4.2mm along ridges/valleys strictly below
 * the neck so the classical face remains serene), unsharp-masked drapery normals, and deepened
 * crevice AO + ridge-crest encoding in vertex `color` (R=AO, G=ridgeCrest, B=draperyMask).
 */
function sharpenCaryatidSculptureGeometry(srcGeo) {
  const geo = srcGeo.clone();
  const posAttr = geo.attributes.position;
  const nVerts = posAttr.count;
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const norAttr = geo.attributes.normal;
  const colAttr = geo.attributes.color;

  // Build 1-ring vertex adjacency (works on both indexed and non-indexed geometries)
  const adj = Array.from({ length: nVerts }, () => new Set());
  const idx = geo.index;
  const triCount = idx ? Math.floor(idx.count / 3) : Math.floor(nVerts / 3);
  for (let t = 0; t < triCount; t++) {
    const a = idx ? idx.getX(t * 3) : t * 3;
    const b = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
    const c = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
    adj[a].add(b); adj[a].add(c);
    adj[b].add(a); adj[b].add(c);
    adj[c].add(a); adj[c].add(b);
  }

  const px0 = new Float32Array(nVerts), py0 = new Float32Array(nVerts), pz0 = new Float32Array(nVerts);
  const nx0 = new Float32Array(nVerts), ny0 = new Float32Array(nVerts), nz0 = new Float32Array(nVerts);
  for (let i = 0; i < nVerts; i++) {
    px0[i] = posAttr.getX(i); py0[i] = posAttr.getY(i); pz0[i] = posAttr.getZ(i);
    nx0[i] = norAttr.getX(i); ny0[i] = norAttr.getY(i); nz0[i] = norAttr.getZ(i);
  }

  const curvArr = new Float32Array(nVerts);
  const newColors = new Float32Array(nVerts * 3);
  const newUvs = !geo.attributes.uv ? new Float32Array(nVerts * 2) : null;

  // Pass 1: Compute 1-ring discrete signed curvature strictly on peplos drapery BELOW collarbone (y <= 1.44m)!
  // Heads, faces, necks & hair (y > 1.46m) have drapeMask = 0.0 so faces stay 100% noble classical marble!
  for (let i = 0; i < nVerts; i++) {
    const nb = adj[i];
    const y = py0[i];
    const drapeMask = y <= 0.04 ? 0.0 : y <= 1.38 ? 1.0 : y < 1.48 ? (1.48 - y) / 0.10 : 0.0;
    let curv = 0.0;
    if (nb.size > 0 && drapeMask > 0.001) {
      let ax = 0, ay = 0, az = 0;
      for (const j of nb) { ax += px0[j]; ay += py0[j]; az += pz0[j]; }
      const inv = 1.0 / nb.size;
      const dx = px0[i] - ax * inv;
      const dy = py0[i] - ay * inv;
      const dz = pz0[i] - az * inv;
      curv = dx * nx0[i] + dy * ny0[i] + dz * nz0[i];
    }
    curvArr[i] = curv;
    // Gentle sculptural peplos flute deepening (±2.4mm strictly below collarbone for crisp 16.2h raking-light folds!)
    const disp = Math.max(-0.0024, Math.min(0.0024, curv * 0.58)) * drapeMask;
    posAttr.setXYZ(i, px0[i] + nx0[i] * disp, py0[i] + ny0[i] * disp, pz0[i] + nz0[i] * disp);

    // Raise valley AO floor to 0.42 (and >= 0.62 on head/face so eyes & mouths NEVER darken into hollow skull masks!)
    const aoOrig = colAttr ? colAttr.getX(i) : 0.78;
    const valleyDrop = curv < 0 ? Math.min(0.24, -curv * 28.0 * drapeMask) : 0.0;
    const ridgeLift = curv > 0 ? Math.min(0.14, curv * 24.0 * drapeMask) : 0.0;
    const aoFloor = drapeMask > 0.05 ? 0.42 : 0.64;
    const aoSharp = Math.max(aoFloor, Math.min(1.0, aoOrig * (1.0 - valleyDrop) + ridgeLift));
    const ridgeEncoded = Math.max(0.0, Math.min(1.0, 0.5 + curv * 42.0 * drapeMask));
    newColors[i * 3 + 0] = aoSharp;
    newColors[i * 3 + 1] = ridgeEncoded;
    newColors[i * 3 + 2] = drapeMask;

    if (newUvs) {
      newUvs[i * 2 + 0] = Math.atan2(px0[i], pz0[i]) / (Math.PI * 2) + 0.5;
      newUvs[i * 2 + 1] = y * 0.5;
    }
  }
  posAttr.needsUpdate = true;
  geo.setAttribute('color', new THREE.BufferAttribute(newColors, 3));
  if (newUvs) geo.setAttribute('uv', new THREE.BufferAttribute(newUvs, 2));

  // Pass 2: Recompute normals + gentle drapery-only unsharp mask (0.55x strictly below collarbone; 0 on faces!)
  geo.computeVertexNormals();
  const n1 = new Float32Array(norAttr.array);
  for (let i = 0; i < nVerts; i++) {
    const nb = adj[i];
    if (!nb.size) continue;
    const y = py0[i];
    const drapeMask = y <= 0.04 ? 0.0 : y <= 1.38 ? 1.0 : y < 1.48 ? (1.48 - y) / 0.10 : 0.0;
    if (drapeMask <= 0.001) continue;
    let anx = 0, any = 0, anz = 0;
    for (const j of nb) {
      anx += n1[j * 3]; any += n1[j * 3 + 1]; anz += n1[j * 3 + 2];
    }
    const inv = 1.0 / nb.size;
    const boost = 0.55 * drapeMask;
    let snx = n1[i * 3] + (n1[i * 3] - anx * inv) * boost;
    let sny = n1[i * 3 + 1] + (n1[i * 3 + 1] - any * inv) * boost;
    let snz = n1[i * 3 + 2] + (n1[i * 3 + 2] - anz * inv) * boost;
    const len = Math.hypot(snx, sny, snz) || 1.0;
    norAttr.setXYZ(i, snx / len, sny / len, snz / len);
  }
  norAttr.needsUpdate = true;
  geo.computeBoundingSphere();
  return geo;
}

  // Async upgrade all 6 Erechtheion Caryatids to real SMK Royal Cast Collection Caryatid C (KAS838) scan w/ chiseled drapery folds!
  loadMuseumScanGeometry('/external_assets/scans/caryatid.glb').then((scanGeo) => {
    if (!scanGeo || !_caryatidMeshes.length) return;
    const sharpGeo = sharpenCaryatidSculptureGeometry(scanGeo);
    const carMat = makeMuseumMarbleMaterial('smk-caryatid-pentelic', 0xebd4ae);
    for (const m of _caryatidMeshes) {
      m.geometry = sharpGeo;
      m.material = carMat;
    }
  });

  // Guarantee EVERY sculpture BufferGeometry has a valid `uv` attribute (0 WebGPU "uv not found" warnings!)
  const uvSeen = new Set();
  root.traverse((o) => {
    if (!(o.isMesh || o.isInstancedMesh)) return;
    const geo = o.geometry;
    if (!geo || geo.attributes.uv || !geo.attributes.position || uvSeen.has(geo.uuid)) return;
    uvSeen.add(geo.uuid);
    const pos = geo.attributes.position;
    const uvArr = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      uvArr[i * 2]     = (pos.getX(i) + pos.getZ(i)) * 0.5;
      uvArr[i * 2 + 1] = pos.getY(i) * 0.5;
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
  });

  return root;
}
