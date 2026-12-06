// WebGPU + TSL Classical Acropolis Sculptures & Architectural Props
// Uses the repo's CPU SDF sculptors (src/sculpt/*), architectural orders (src/arch/*),
// and Canvas2D emblem artwork (src/props/bannerArt.js) with 100% WebGPU TSL NodeMaterials
// (zero legacy GLSL ShaderMaterial / onBeforeCompile).
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  color, vec3, float, attribute, positionWorld, normalWorld, uv, texture, time,
  mix, smoothstep, clamp, abs, sin, select, mx_noise_float, mx_fractal_noise_float,
} from 'three/tsl';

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

  // Warm sunlit antique gold-bronze patina (lifted midtones so face, helmet & drapery folds gleam clearly in V2!)
  const bronzeDeep = color(0x3b2814);
  const bronzeMid = color(0x8d6735);
  const bronzeHighlight = color(0xc69852);
  const verdigris = color(0x45705e);
  let bodyCol = mix(bronzeDeep, bronzeMid, clamp(nMacro.mul(0.55).add(0.45), 0.0, 1.0));
  bodyCol = mix(bodyCol, bronzeHighlight, smoothstep(0.42, 0.90, ao).mul(0.52));
  const patinaAmt = clamp(cav.mul(0.34).add(upMask.mul(0.18)).add(nFine.mul(0.14)).mul(0.46), 0.0, 0.36);
  bodyCol = mix(bodyCol, verdigris, patinaAmt);

  // Gleaming burnished gold for Attic helmet crest, embossed trim, gorgoneion aegis & bracelets
  const goldDark = color(0xc2902d);
  const goldBright = color(0xfadb78);
  let goldCol = mix(goldDark, goldBright, clamp(nFine.mul(0.40).add(0.60), 0.0, 1.0));

  const shadeAO = mix(float(0.44), float(1.06), smoothstep(0.12, 0.90, ao));
  const creviceDark = float(1.0).sub(cav.mul(0.26));
  bodyCol = bodyCol.mul(shadeAO).mul(creviceDark);
  goldCol = goldCol.mul(mix(float(0.58), float(1.04), smoothstep(0.14, 0.9, ao)));

  mat.colorNode = mix(bodyCol, goldCol, goldMask);
  mat.metalnessNode = mix(float(0.84).sub(patinaAmt.mul(0.28)), float(0.95), goldMask);
  mat.roughnessNode = clamp(
    mix(float(0.34).add(patinaAmt.mul(0.24)).add(cav.mul(0.14)), float(0.20).add(nFine.mul(0.10)), goldMask),
    0.18,
    0.72,
  );
  const bronzeFill = bodyCol.mul(float(0.09)).mul(shadeAO);
  const goldFill = goldCol.mul(float(0.16)).mul(shadeAO);
  mat.emissiveNode = mix(bronzeFill, goldFill, goldMask);
  return mat;
}

/** Warm antique classical gold-bronze TSL material for real SMK museum 3D scans (no vertex-color dependency). */
function makeMuseumBronzeMaterial(name = 'smk-museum-bronze', { patina = 0.22 } = {}) {
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.34,
    metalness: 0.84,
    vertexColors: false,
  });
  mat.name = name;
  const wp = positionWorld;
  const wn = normalWorld;
  const nMacro = mx_fractal_noise_float(wp.mul(0.65), 3, 2.0, 0.5).mul(0.5).add(0.5);
  const nFine = mx_noise_float(wp.mul(4.5)).mul(0.5).add(0.5);
  const upMask = clamp(wn.y, 0.0, 1.0);
  const rimLift = clamp(float(1.0).sub(abs(wn.y)).mul(0.55).add(upMask.mul(0.45)), 0.0, 1.0);

  const bronzeDeep = color(0x3f2b16);
  const bronzeMid = color(0x946d39);
  const bronzeGold = color(0xd2a358);
  const verdigris = color(0x4a7865);

  let col = mix(bronzeDeep, bronzeMid, clamp(nMacro.mul(0.50).add(0.46), 0.0, 1.0));
  col = mix(col, bronzeGold, rimLift.mul(0.45));
  const patAmt = clamp(upMask.mul(0.35).add(nFine.mul(0.30)).mul(float(patina)), 0.0, 0.34);
  col = mix(col, verdigris, patAmt);

  mat.colorNode = col;
  mat.metalnessNode = float(0.84).sub(patAmt.mul(0.28));
  mat.roughnessNode = clamp(float(0.32).add(patAmt.mul(0.28)).add(nFine.sub(0.5).mul(0.08)), 0.22, 0.68);
  mat.emissiveNode = col.mul(float(0.08));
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

function makeSculptedMarbleMaterial(key, { baseHex = 0xf4ede0, polyTintHex = null, polyWeight = 0.0 } = {}) {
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
  return mat;
}

function makeSculptedBronzeMaterial(key, { gilded = false, patina = 0.25 } = {}) {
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

function buildCachedStatueGeo(typeId, detail = 0.68) {
  if (_statueCache.has(typeId)) return _statueCache.get(typeId);
  const all = STATUE_TYPES.concat(PED_TYPES);
  const T = all.find((t) => t.id === typeId) || STATUE_TYPES[0];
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
  const f = 1 / Math.sqrt(Math.max(0.25, detail));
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

  // Warm veined Pentelic marble tablet background
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#dfd4c0');
  grad.addColorStop(0.5, '#d7cab3');
  grad.addColorStop(1, '#cfc0a6');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle recessed moulded border frame
  ctx.strokeStyle = 'rgba(72, 58, 42, 0.55)';
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 18, W - 36, H - 36);
  ctx.strokeStyle = 'rgba(255, 248, 232, 0.45)';
  ctx.lineWidth = 4;
  ctx.strokeRect(26, 26, W - 52, H - 52);

  // Classical Attic lapidary engraved lettering (chiseled shadow + highlight bevel)
  ctx.font = '600 72px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Bottom-right sunlight bevel highlight
  ctx.fillStyle = 'rgba(255, 250, 238, 0.65)';
  ctx.fillText(text, W * 0.5 + 2.5, H * 0.52 + 2.5);
  // Deep chiseled shadow groove
  ctx.fillStyle = '#47392a';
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

  // Carved marble Owl-in-Laurel-Wreath Relief Medallions on front (+Z) & back (-Z) pedestal faces
  const medGeo = reliefMedallion(0.50, 'wreath', 52);
  const medMat = makeSculptedMarbleMaterial('athena-medallion', { baseHex: 0xf7f1e5 });
  const medY = crepTop + pedH * 0.36;
  for (const side of [1, -1]) {
    const med = new THREE.Mesh(medGeo, medMat);
    med.position.set(0, medY, side * (pedW * 0.5 + 0.03));
    if (side < 0) med.rotation.y = Math.PI;
    med.castShadow = true;
    med.receiveShadow = true;
    g.add(med);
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

  // ---- SDF-Sculpted Colossal Athena Figure (~9.0m figure = 4.5x nominal 2.0m figure!)
  const A = athenaSpec('A');
  const fig = A.fig;
  const bodyGeo = meshRegion(fig.bodySdf, fig.bounds, 0.025, { smooth: 1, project: 1 });
  const headGeo = meshRegion(fig.headSdf, fig.headBounds, 0.011, { smooth: 1, project: 1 });

  // Enhanced gilding mask: gilded Attic helmet crest + helmet scroll trim + gorgoneion + bracelets!
  const headC = fig.joints.headC;
  const bodyGold = (x, y, z) => fig.gold(x, y, z);
  const headGold = (x, y, z) => {
    const baseG = fig.gold(x, y, z);
    // Smoothly gild only the tall sweeping horsehair crest plume & ridge above the helmet bowl
    const dy = y - (headC[1] + 0.165);
    const crestMask = dy > 0 ? Math.min(1.0, dy / 0.028) : 0.0;
    return Math.max(baseG, crestMask);
  };

  const groundOcc = (x, y, z, nx, ny) => {
    const h = Math.max(0, y);
    return Math.max(0, 0.35 * (1 - h / 0.09)) * (0.6 - 0.4 * ny);
  };
  bakeAttributesFast(bodyGeo, fig.sdf, bodyGold, { aoDist: 0.09, cavDist: 0.011, extraOcc: groundOcc });
  bakeAttributesFast(headGeo, fig.sdf, headGold, { aoDist: 0.06, cavDist: 0.007 });

  // Mesh BOTH sculpted hands (fig.hands is populated when handRegion: true — restores right spear grip & left shield hand!)
  const handGeos = (fig.hands || []).map((H) => {
    const hg = meshRegion(H.sdf, H.bounds, 0.012, { smooth: 1, project: 1 });
    bakeAttributesFast(hg, fig.sdf, bodyGold, { aoDist: 0.06, cavDist: 0.008 });
    return hg;
  });

  const figureGeo = mergeGeos([bodyGeo, headGeo, ...handGeos]);
  const figureMat = makeAthenaColossusMaterial();

  const S = (spec.height || 9.0) / 2.0; // 4.5 -> 9.0m figure, spear reaches ~11.1m above pedestal!
  const statueGrp = new THREE.Group();
  statueGrp.name = 'athena-promachos-figure-group';
  statueGrp.position.set(0, statueBaseY, 0);
  statueGrp.scale.setScalar(S);

  const figMesh = new THREE.Mesh(figureGeo, figureMat);
  figMesh.castShadow = true;
  figMesh.receiveShadow = true;
  statueGrp.add(figMesh);

  // Async upgrade to real Public Domain SMK Royal Cast Collection Athena Pallas Giustiniani (KAS255) scan!
  const museumBronzeMat = makeMuseumBronzeMaterial('athena-promachos-smk-bronze', { patina: 0.20 });
  loadMuseumScanGeometry('/external_assets/scans/athena_promachos.glb').then((scanGeo) => {
    if (!scanGeo) return;
    figMesh.geometry = scanGeo;
    figMesh.material = museumBronzeMat;
    figMesh.scale.set(1.05, 1.05, 1.05);
  });

  // Embossed Bronze & Gold Athenian Owl Shield (with crisp 512x512 owl + laurel + sunburst emblem!)
  const shGeo = shieldGeometry({ R: A.shield.R, N: 84, style: 'all' });
  const shTex = emblemTexture('all', 512, 1);
  const shMat = makeAthenaShieldMaterial(shTex);
  const shMesh = new THREE.Mesh(shGeo, shMat);
  shMesh.applyMatrix4(shieldMatrix(A.shield));
  shMesh.castShadow = true;
  shMesh.receiveShadow = true;
  statueGrp.add(shMesh);

  // Massive Gilded Bronze Spear passing cleanly through Athena's raised right fist
  const spLen = A.spear.top[1] - A.spear.base[1];
  const spGeo = spearGeometry({ length: spLen, r: A.spear.r * 1.12, seg: 12, blade: 0.25 });
  const spMesh = new THREE.Mesh(spGeo, goldMat);
  spMesh.position.set(A.spear.base[0], 0, A.spear.base[2]);
  spMesh.castShadow = true;
  spMesh.receiveShadow = true;
  statueGrp.add(spMesh);

  g.add(statueGrp);

  console.log(`[acropolis-sculpt] Athena Promachos built in ${Math.round(performance.now() - t0)} ms`);
  return g;
}

// ---------------------------------------------------------------------------
// 2. PARTHENON EAST & WEST PEDIMENT SCULPTURE GROUPS (Birth of Athena & Contest)
// ---------------------------------------------------------------------------
function buildParthenonPediments() {
  const t0 = performance.now();
  const s = MONUMENTS_406BCE.parthenon;
  const pGrp = new THREE.Group();
  pGrp.name = 'parthenon-pediment-sculptures';
  pGrp.position.set(s.enu[0], heightAt(s.enu[0], s.enu[1]) + 1.55, s.enu[1]);
  pGrp.rotation.y = bearingToRotY(s.bearingDeg);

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
  const tympBlue = marbleMaterial({ variant: 'egyptian_blue', tint: 0x163657 });
  const triW = pedSpec.baseWidth * 0.49;
  const triH = pedSpec.height * 0.96;
  const tympShape = new THREE.Shape();
  tympShape.moveTo(-triW, 0);
  tympShape.lineTo(triW, 0);
  tympShape.lineTo(0, triH);
  tympShape.closePath();
  const tympGeo = new THREE.ShapeGeometry(tympShape);

  // 3 subtle classical Parian marble finishes (ivory marble, ochre-accented, cinnabar-accented)
  const pedMats = [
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

  // Reusable fluted Ionic & Doric column geometries + classical moulded pedestals!
  const { geometry: ionicColGeo, info: ionicInfo } = columnGeometry({ order: 'ionic', height: 4.8, detail: 0.65 });
  const { geometry: doricColGeo, info: doricInfo } = columnGeometry({ order: 'doric', height: 4.5, detail: 0.65 });
  const honPedGeo = pedestalGeometry({ w: 1.35, d: 1.35, h: 1.35 });
  const votPedGeo = pedestalGeometry({ w: 1.25, d: 1.25, h: 1.75 });

  // A) Tall fluted Ionic/Doric honorific votive columns topped by gilded/bronze sculpted classical figures
  const honorifics = [
    { pos: [-124, -15], rot: 0.55, order: 'ionic', fig: 'koreStraps', finish: 'gilt' },
    { pos: [-116, -36], rot: 2.35, order: 'doric', fig: 'warrior', finish: 'bronze' },
    { pos: [-96, -15], rot: 0.25, order: 'ionic', fig: 'athenaMini', finish: 'gilt' },
    { pos: [-84, -46], rot: 2.80, order: 'ionic', fig: 'oratorScroll', finish: 'patina' },
    { pos: [-58, -16], rot: -0.65, order: 'doric', fig: 'warrior', finish: 'gilt' },
    { pos: [-50, -44], rot: 2.50, order: 'ionic', fig: 'koreStraps', finish: 'bronze' },
    { pos: [33, -18], rot: 1.20, order: 'ionic', fig: 'athenaMini', finish: 'gilt' },
    { pos: [37, 4], rot: 1.55, order: 'doric', fig: 'oratorScroll', finish: 'bronze' },
    { pos: [24, -48], rot: 2.40, order: 'ionic', fig: 'koreStraps', finish: 'gilt' },
  ];

  // B) Heroic freestanding marble & bronze votive statues on moulded pedestals along the Panathenaic Way
  const votives = [
    // Flanking Propylaea inner exit onto the Acropolis sanctuary
    { pos: [-127, -29], rot: 1.35, fig: 'warrior', finish: 'bronze', scale: 1.25 },
    { pos: [-126, -19], rot: 1.85, fig: 'koreStraps', finish: 'marble', scale: 1.22 },
    // Flanking the Panathenaic approach to Athena Promachos & Parthenon West front
    { pos: [-78, -24], rot: -0.95, fig: 'oratorScroll', finish: 'marble', scale: 1.28 },
    { pos: [-72, -38], rot: 2.65, fig: 'koreStraps', finish: 'marble', scale: 1.24 },
    { pos: [-54, -29], rot: -1.35, fig: 'athenaMini', finish: 'marble', scale: 1.35 },
    // Flanking Parthenon West crepidoma corners (safe outside steps!)
    { pos: [-49, -6], rot: -1.10, fig: 'warrior', finish: 'patina', scale: 1.32 },
    { pos: [-46, 20], rot: -1.55, fig: 'oratorScroll', finish: 'marble', scale: 1.28 },
    // Along North sanctuary terrace overlooking Erechtheion & Great Altar
    { pos: [-26, -42], rot: 0.15, fig: 'koreStraps', finish: 'marble', scale: 1.22 },
    { pos: [-6, -45], rot: -0.25, fig: 'oratorScroll', finish: 'bronze', scale: 1.25 },
    { pos: [28, -32], rot: 1.45, fig: 'koreStraps', finish: 'marble', scale: 1.26 },
  ];

  const ionicColMats = [];
  const doricColMats = [];
  const honPedMats = [];
  const votPedMats = [];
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

  for (const v of votives) {
    const [x, z] = v.pos;
    const y = heightAt(x, z) - 0.15;
    Q.setFromAxisAngle(Y, v.rot);

    const fnd = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.2, 1.85), pentelic);
    fnd.position.set(x, y - 0.55, z);
    fnd.rotation.y = v.rot;
    fnd.receiveShadow = true;
    g.add(fnd);

    P.set(x, y, z); S.set(1, 1, 1);
    M.compose(P, Q, S); votPedMats.push(M.clone());

    P.set(x, y + 1.75, z); S.set(v.scale, v.scale, v.scale);
    M.compose(P, Q, S);
    pushFig(v.fig, v.finish, M.clone());
  }

  const addInst = (geo, mat, list, name) => {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    for (let i = 0; i < list.length; i++) im.setMatrixAt(i, list[i]);
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    im.castShadow = true;
    im.receiveShadow = true;
    im.name = name;
    g.add(im);
  };

  addInst(honPedGeo, pentelic, honPedMats, 'acropolis:honorific-pedestals');
  addInst(votPedGeo, pentelic, votPedMats, 'acropolis:votive-pedestals');
  addInst(ionicColGeo, pentelic, ionicColMats, 'acropolis:honorific-ionic-cols');
  addInst(doricColGeo, pentelic, doricColMats, 'acropolis:honorific-doric-cols');

  const matMap = { marble: matMarble, gilt: matGilt, bronze: matBronze, patina: matPatina };
  for (const [key, list] of figBuckets) {
    const [figId, finish] = key.split('|');
    const geo = getSculptedFigureGeometry(figId);
    addInst(geo, matMap[finish] || matMarble, list, `acropolis:statue-${key}`);
  }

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
  const turb = mx_noise_float(vec3(u.mul(3.2).add(wp.x), v.mul(4.5).sub(time.mul(4.2)), wp.z)).mul(0.32);
  const halfW = float(0.88).mul(float(1.0).sub(v).pow(0.82)).mul(smoothstep(0.0, 0.14, v));
  const dist = abs(u.add(turb.mul(v))).div(halfW.add(0.001));
  const mask = smoothstep(1.0, 0.12, dist).mul(smoothstep(1.0, 0.45, v)).mul(smoothstep(0.0, 0.08, v));

  const core = smoothstep(0.75, 0.05, dist).mul(float(1.0).sub(v.mul(0.75)));
  const colOuter = color(0xff4a08);
  const colMid = color(0xffa424);
  const colCore = color(0xfff1b0);
  const flameCol = mix(mix(colOuter, colMid, smoothstep(0.1, 0.55, core)), colCore, smoothstep(0.55, 0.92, core));

  mat.colorNode = flameCol.mul(float(2.4));
  mat.opacityNode = clamp(mask.mul(0.92), 0.0, 1.0);
  return mat;
}

function buildAcropolisBraziers() {
  const g = new THREE.Group();
  g.name = 'acropolis-bronze-braziers';

  const bowlGeo = buildGadroonedBowlGeo();
  const tripodGeo = buildLionTripodGeo(1.05);
  const coalGeo = buildCoalBedGeo();
  const flameGeo = buildVolumetricFlameGeo();
  const pierGeo = pedestalGeometry({ w: 0.95, d: 0.95, h: 1.25 });

  const bowlBronze = bronzeMaterial({ color: new THREE.Color(0xaa7f42), roughness: 0.30 });
  const tripodBronze = patinaBronzeMaterial({ color: new THREE.Color(0x645439), roughness: 0.46 });
  const marble = marbleMaterial({ variant: 'pentelic' });
  const coalMat = makeCoalMaterial();
  const flameMat = makeFlameMaterial();

  const specs = [
    // Flanking Athena Promachos pedestal corners!
    { pos: [-96.2, -35.8], dia: 1.15, stand: 'pier' },
    { pos: [-94.6, -27.2], dia: 1.15, stand: 'pier' },
    { pos: [-87.5, -36.5], dia: 1.05, stand: 'tripod' },
    { pos: [-86.8, -28.0], dia: 1.05, stand: 'tripod' },
    // Flanking Propylaea inner & outer Panathenaic approach
    { pos: [-131.5, -28.5], dia: 1.20, stand: 'pier' },
    { pos: [-130.5, -20.0], dia: 1.20, stand: 'pier' },
    { pos: [-156.5, -27.5], dia: 1.20, stand: 'pier' },
    { pos: [-155.5, -18.5], dia: 1.20, stand: 'pier' },
    // Flanking Parthenon West entrance approach (visible in Views 1 & 2!)
    { pos: [-47.5, 2.5], dia: 1.25, stand: 'pier' },
    { pos: [-44.5, 13.5], dia: 1.25, stand: 'pier' },
    // Flanking Parthenon East entrance & Great Altar of Athena
    { pos: [31.5, -11.5], dia: 1.25, stand: 'pier' },
    { pos: [29.0, 0.5], dia: 1.25, stand: 'pier' },
    { pos: [7.5, -52.5], dia: 1.15, stand: 'tripod' },
    { pos: [16.5, -52.5], dia: 1.15, stand: 'tripod' },
    // Erechtheion South/East sanctuary approach
    { pos: [-15.0, -56.0], dia: 1.00, stand: 'tripod' },
    { pos: [-66.0, -25.0], dia: 1.05, stand: 'tripod' },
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

  const addInst = (geo, mat, list, name, cast = true) => {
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
    g.translate(cx, cy + h * 0.47);
    const L = h * 0.92, W = w * 0.46 * shape;
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(W * 1.05, -L * 0.12, W, -L * 0.62, 0, -L);
    g.bezierCurveTo(-W, -L * 0.62, -W * 1.05, -L * 0.12, 0, 0);
    const gr = g.createLinearGradient(-W, 0, W, 0);
    gr.addColorStop(0, col[0]); gr.addColorStop(0.5, col[1]); gr.addColorStop(1, col[2]);
    g.fillStyle = gr; g.fill();
    g.strokeStyle = 'rgba(120,150,82,0.5)'; g.lineWidth = 2.0;
    g.beginPath(); g.moveTo(0, -4); g.lineTo(0, -L * 0.92); g.stroke();
    g.restore();
  };
  const greens = [
    ['#182d10', '#29481d', '#14260d'],
    ['#1f3a15', '#335721', '#1a3211'],
    ['#15280d', '#244117', '#11210b'],
    ['#233c1b', '#3a5d2e', '#1e3516'],
  ];
  for (let i = 0; i < 4; i++) {
    leafCell(64 + (i % 2) * 128, 128 + Math.floor(i / 2) * 256, 128, 250, i % 2 ? 1.15 : 0.92, greens[i]);
  }

  // Right half: Mediterranean violet-purple & rosy oleander blossoms
  const flower = (cx, cy, r, base, light) => {
    g.save(); g.translate(cx, cy);
    for (let p = 0; p < 5; p++) {
      g.save(); g.rotate((p / 5) * Math.PI * 2 + rnd() * 0.2);
      g.beginPath(); g.moveTo(0, 0);
      g.bezierCurveTo(r * 0.55, -r * 0.2, r * 0.6, -r * 0.95, 0, -r);
      g.bezierCurveTo(-r * 0.6, -r * 0.95, -r * 0.55, -r * 0.2, 0, 0);
      const gr = g.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
      gr.addColorStop(0, '#361346'); gr.addColorStop(0.38, base); gr.addColorStop(1, light);
      g.fillStyle = gr; g.fill();
      g.restore();
    }
    g.beginPath(); g.arc(0, 0, r * 0.13, 0, Math.PI * 2); g.fillStyle = '#efd676'; g.fill();
    g.restore();
  };
  flower(320, 64, 54, '#653196', '#9a6cd0');
  flower(448, 64, 52, '#532882', '#865ac0');
  flower(320, 192, 52, '#b04b7c', '#de84ae');
  flower(448, 192, 54, '#5e2c8a', '#9263c6');
  // Dark opaque core patch in bottom-right corner
  g.fillStyle = '#12220c';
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

  // Dark inner leafy core
  const core = new THREE.IcosahedronGeometry(1, 1);
  const cp = core.attributes.position;
  const cBase = pos.length / 3;
  for (let i = 0; i < cp.count; i++) {
    const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i);
    pos.push(x * r * 0.78, (y * 0.5 + 0.5) * h * 0.76, z * r * 0.78);
    const sn = norm3([x, y + 0.4, z]);
    nor.push(sn[0], sn[1], sn[2]);
    uvArr.push(0.75, 0.25);
  }
  const cIdx = core.index ? core.index.array : Array.from({ length: cp.count }, (_, i) => i);
  for (let i = 0; i < cIdx.length; i++) idx.push(cIdx[i] + cBase);

  for (let i = 0; i < leaves; i++) {
    const a = rnd() * Math.PI * 2;
    const e = Math.pow(rnd(), 0.78) * Math.PI * 0.49;
    const k = 0.84 + 0.22 * rnd();
    const px = Math.cos(a) * Math.cos(e) * r * k;
    const py = Math.sin(e) * h * k;
    const pz = Math.sin(a) * Math.cos(e) * r * k;
    const radial = norm3([px / r, py / h, pz / r]);
    const n = norm3([radial[0] + (rnd() - 0.5), radial[1] + 0.45 + (rnd() - 0.5) * 0.8, radial[2] + (rnd() - 0.5)]);
    const up0 = norm3([radial[0] * 0.6 + (rnd() - 0.5), 0.7 + rnd(), radial[2] * 0.6 + (rnd() - 0.5)]);
    const sz = 0.14 + 0.09 * rnd();
    quad([px, py, pz], n, up0, sz * 0.68, sz, LEAF_CELLS[Math.floor(rnd() * 4)], radial);
  }

  for (let i = 0; i < flowers; i++) {
    const a = rnd() * Math.PI * 2;
    const e = (0.14 + 0.84 * Math.pow(rnd(), 0.65)) * Math.PI * 0.49;
    const k = 1.02 + 0.06 * rnd();
    const px = Math.cos(a) * Math.cos(e) * r * k;
    const py = Math.sin(e) * h * k + 0.01;
    const pz = Math.sin(a) * Math.cos(e) * r * k;
    const radial = norm3([px / r, py / h, pz / r]);
    const n = norm3([radial[0] + (rnd() - 0.5) * 0.5, radial[1] + 0.6, radial[2] + (rnd() - 0.5) * 0.5]);
    const spin = rnd() * Math.PI * 2;
    const sz = 0.13 + 0.07 * rnd();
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
    { pos: [-96, -39], kind: 'krater', h: 1.15 },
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
  g.rotation.y = Math.PI * 0.48; // Facing East across the Classical Agora & Panathenaic Way!

  const pentelic = marbleMaterial({ variant: 'pentelic' });
  const poros = marbleMaterial({ variant: 'poros' });
  const fnd = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.6, 2.6), poros);
  fnd.position.set(0, -0.75, 0);
  fnd.receiveShadow = true;
  fnd.userData.castShadow = false;
  g.add(fnd);

  const step1 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.26, 2.2), pentelic);
  step1.position.set(0, 0.13, 0);
  step1.castShadow = true; step1.receiveShadow = true;
  g.add(step1);

  const pedGeo = pedestalGeometry({ w: 1.55, d: 1.55, h: 1.65 });
  const ped = new THREE.Mesh(pedGeo, pentelic);
  ped.position.set(0, 0.26, 0);
  ped.castShadow = true; ped.receiveShadow = true;
  g.add(ped);

  // Instant SDF heroic warrior fallback -> upgraded asynchronously to real SMK Zeus of Artemision (KAS2100)!
  const fallbackGeo = getSculptedFigureGeometry('warrior');
  const bronzeMat = makeMuseumBronzeMaterial('zeus-artemision-bronze', { patina: 0.24 });
  const statue = new THREE.Mesh(fallbackGeo, bronzeMat);
  statue.position.set(0, 1.91, 0);
  statue.scale.setScalar(1.38); // Heroic ~2.75m bronze statue!
  statue.castShadow = true;
  statue.receiveShadow = true;
  g.add(statue);

  loadMuseumScanGeometry('/external_assets/scans/zeus_artemision.glb').then((scanGeo) => {
    if (!scanGeo) return;
    statue.geometry = scanGeo;
  });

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
  root.add(buildAcropolisStatuaryAndHonorifics());
  root.add(buildAcropolisBraziers());
  root.add(buildAcropolisPlanterUrns());
  root.add(buildAgoraHeroZeusStatue());

  // Async upgrade all 6 Erechtheion Caryatids to real SMK Royal Cast Collection Caryatid C (KAS838) scan!
  loadMuseumScanGeometry('/external_assets/scans/caryatid.glb').then((scanGeo) => {
    if (!scanGeo || !_caryatidMeshes.length) return;
    const carMat = marbleMaterial({ variant: 'parian', tint: 0xe2d5bf });
    for (const m of _caryatidMeshes) {
      m.geometry = scanGeo;
      m.material = carMat;
    }
  });

  return root;
}
