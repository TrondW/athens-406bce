// Living Classical Athenian Citizens (~1,500 Museum-Sculpted Draped Greek Humans in 14 WebGPU InstancedMesh Draw Calls!)
// Uses 14 Public Domain (PDM 1.0) SMK Royal Cast Collection 3D scans processed into lean smooth-shaded GLBs:
//   Standing (10): Sophocles (KAS633), Demosthenes (KAS629), Elder Philosopher (KAS240),
//                  Draped Woman Pudicitia (KAS199), Cloaked Muse Polyhymnia (KAS252),
//                  Armed Hoplite Guard w/ Shield & Spear (KAS629+armor), Bearded Elder w/ Staff (KAS633),
//                  Woman in Belted Peplos (KAS40), Woman in Doric Peplos (KAS838), Maiden Kore in Chiton (KAS1800)
//   Seated   (4):  Seated Philosopher Aristippus (KAS207), Seated Woman Penelope (KAS202),
//                  Seated Elder Woman w/ Vessel (KAS537), Seated Draped Woman Hestia (KAS2118)
//
// Each GLB encodes linear vertex-color channels in `color`:
//   R = High-Res BVH Raytraced Ambient Occlusion / Crevice Depth
//   G = Sculpted Drapery Fold Highlight / Rim Curvature
//   B = Coarse anatomical reference (refined to pixel-sharp smooth curves per-fragment in TSL!)
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  vec3, float, attribute, positionLocal, positionGeometry, positionWorld, normalWorldGeometry, cameraPosition,
  time, instancedBufferAttribute, mix, smoothstep, clamp, abs, sin, cos, atan, floor, fract, dot, normalize, pow,
  bumpMap, mx_noise_float,
} from 'three/tsl';
import { heightAt } from '../world/athens_heightfield.js';
import { SKY_UNIFORMS } from '../core/webgpu_sky.js';
import { ANCIENT_ROADS } from '../city/athens_master_plan.js';
import { mulberry32 } from '../core/rng.js';

// ---------------------------------------------------------------------------
// 14 Museum-Sculpted Citizen Archetypes (GLTF Loader + Async Readiness Gate)
// ---------------------------------------------------------------------------
const CITIZEN_ARCHETYPES = [
  // Standing (indices 0..9)
  { id: 'sophocles',          url: '/external_assets/scans/citizens/citizen_sophocles.glb',          seated: false, gender: 'male',   bearded: true,  elder: true,  role: 'citizen', castShadow: true,  heightM: 1.70 },
  { id: 'demosthenes',        url: '/external_assets/scans/citizens/citizen_demosthenes.glb',        seated: false, gender: 'male',   bearded: true,  elder: false, role: 'citizen', castShadow: true,  heightM: 1.70 },
  { id: 'philosopher',        url: '/external_assets/scans/citizens/citizen_philosopher.glb',        seated: false, gender: 'male',   bearded: true,  elder: true,  role: 'citizen', castShadow: true,  heightM: 1.70 },
  { id: 'woman_chiton',       url: '/external_assets/scans/citizens/citizen_woman_chiton.glb',       seated: false, gender: 'female', bearded: false, elder: false, role: 'citizen', castShadow: true,  heightM: 1.70 },
  { id: 'woman_cloak',        url: '/external_assets/scans/citizens/citizen_woman_cloak.glb',        seated: false, gender: 'female', bearded: false, elder: false, role: 'citizen', castShadow: true,  heightM: 1.68 },
  { id: 'hoplite',            url: '/external_assets/scans/citizens/citizen_hoplite.glb',            seated: false, gender: 'male',   bearded: true,  elder: false, role: 'hoplite', castShadow: true,  heightM: 1.78 },
  { id: 'elder_staff',        url: '/external_assets/scans/citizens/citizen_elder_staff.glb',        seated: false, gender: 'male',   bearded: true,  elder: true,  role: 'staff',   castShadow: true,  heightM: 1.72 },
  { id: 'woman_belted',       url: '/external_assets/scans/citizens/citizen_woman_belted.glb',       seated: false, gender: 'female', bearded: false, elder: false, role: 'citizen', castShadow: true,  heightM: 1.68 },
  { id: 'woman_peplos',       url: '/external_assets/scans/citizens/citizen_woman_peplos.glb',       seated: false, gender: 'female', bearded: false, elder: false, role: 'citizen', castShadow: true,  heightM: 1.68 },
  { id: 'maiden_kore',        url: '/external_assets/scans/citizens/citizen_maiden_kore.glb',        seated: false, gender: 'female', bearded: false, elder: false, role: 'citizen', castShadow: true,  heightM: 1.66 },
  // Seated (indices 10..13)
  { id: 'seated_man',         url: '/external_assets/scans/citizens/citizen_seated_man.glb',         seated: true,  gender: 'male',   bearded: true,  elder: true,  role: 'seated',  castShadow: false, heightM: 1.28 },
  { id: 'seated_woman',       url: '/external_assets/scans/citizens/citizen_seated_woman.glb',       seated: true,  gender: 'female', bearded: false, elder: false, role: 'seated',  castShadow: false, heightM: 1.28 },
  { id: 'seated_elder_woman', url: '/external_assets/scans/citizens/citizen_seated_elder_woman.glb', seated: true,  gender: 'female', bearded: false, elder: true,  role: 'vendor',  castShadow: false, heightM: 1.24 },
  { id: 'seated_hestia',      url: '/external_assets/scans/citizens/citizen_seated_hestia.glb',      seated: true,  gender: 'female', bearded: false, elder: false, role: 'seated',  castShadow: false, heightM: 1.28 },
];

const STANDING_COUNT = 10;

const _gltfLoader = new GLTFLoader();
const _citizenGeoCache = new Map();

function loadCitizenScanGeometry(url) {
  if (_citizenGeoCache.has(url)) return _citizenGeoCache.get(url);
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
          // Guarantee soles/feet rest at EXACT local y === 0.000m (zero buried ankles or floating!)
          found.computeBoundingBox();
          if (found.boundingBox && Math.abs(found.boundingBox.min.y) > 0.0005) {
            found.translate(0, -found.boundingBox.min.y, 0);
            found.computeBoundingBox();
          }
          if (!found.attributes.color) {
            const n = found.attributes.position.count;
            const c = new Float32Array(n * 3);
            for (let i = 0; i < n; i++) { c[i * 3] = 0.8; c[i * 3 + 1] = 0.5; c[i * 3 + 2] = 0.42; }
            found.setAttribute('color', new THREE.BufferAttribute(c, 3));
          }
          found.computeBoundingSphere();
          const tris = found.index ? found.index.count / 3 : found.attributes.position.count / 3;
          console.log(`[citizens-museum] loaded ${url} (${Math.round(tris)} tris)`);
        }
        resolve(found);
      },
      undefined,
      () => resolve(null),
    );
  });
  _citizenGeoCache.set(url, p);
  return p;
}

/** Await all 14 museum-sculpted citizen GLB scans before window.__READY = true. */
export function waitForCitizenScans() {
  return Promise.all(CITIZEN_ARCHETYPES.map((a) => loadCitizenScanGeometry(a.url)));
}

/** Lightweight offline fallback silhouette with matching linear (AO, curv, region) vertex color attribute. */
function buildFallbackCitizenGeo(seated) {
  const h = seated ? 1.28 : 1.70;
  const geo = new THREE.CylinderGeometry(0.18, 0.24, h, 8, 6);
  geo.translate(0, h * 0.5, 0);
  const pos = geo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const yFrac = pos.getY(i) / h;
    col[i * 3] = 0.78;
    col[i * 3 + 1] = 0.5;
    col[i * 3 + 2] = yFrac > 0.88 ? 0.94 : yFrac > 0.80 ? 0.76 : yFrac > 0.30 ? 0.42 : 0.10;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeBoundingSphere();
  return geo;
}

/** Sample position & facing along a polyline at normalized parameter u in [0, 1]. */
function samplePolyline(pts, cumLens, totalLen, u) {
  const target = Math.max(0, Math.min(totalLen, u * totalLen));
  let i = 0;
  while (i < cumLens.length - 2 && cumLens[i + 1] < target) i++;
  const segLen = Math.max(1e-4, cumLens[i + 1] - cumLens[i]);
  const t = (target - cumLens[i]) / segLen;
  const x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t;
  const z = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t;
  const dx = pts[i + 1][0] - pts[i][0], dz = pts[i + 1][1] - pts[i][1];
  const inv = 1 / (Math.hypot(dx, dz) || 1);
  return { x, z, tx: dx * inv, tz: dz * inv };
}

function distToPolyline(x, z, pts) {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const ax = pts[i][0], az = pts[i][1];
    const bx = pts[i + 1][0], bz = pts[i + 1][1];
    const dx = bx - ax, dz = bz - az;
    const l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
    const d = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
    if (d < best) best = d;
  }
  return best;
}

function precomputeRoad(road) {
  const cum = [0];
  let total = 0;
  for (let i = 0; i < road.pts.length - 1; i++) {
    total += Math.hypot(road.pts[i + 1][0] - road.pts[i][0], road.pts[i + 1][1] - road.pts[i][1]);
    cum.push(total);
  }
  return { road, cum, total };
}

/**
 * Deterministic mirror of Agora market stall positions from `athens_living_props.js`
 * (seed 4060930) so dedicated market vendors stand cleanly behind each stall counter
 * and shoppers browse in front without ever clipping into tables or poles!
 */
function computeAgoraMarketStalls() {
  const rnd = mulberry32(4060930);
  const panathenaic = ANCIENT_ROADS.find((r) => r.id === 'panathenaic_way')?.pts || [];
  const clusters = [
    { cx: -355, cz: -455, rx: 32, rz: 22, count: 16, rot: 0.2 },
    { cx: -340, cz: -380, rx: 38, rz: 30, count: 26, rot: 0.05 },
    { cx: -290, cz: -340, rx: 30, rz: 24, count: 18, rot: -0.15 },
    { cx: -375, cz: -335, rx: 24, rz: 18, count: 12, rot: 0.1 },
  ];
  const stalls = [];
  for (const c of clusters) {
    let tries = 0;
    let added = 0;
    while (added < c.count && tries < c.count * 10) {
      tries++;
      const x = c.cx + (rnd() - 0.5) * c.rx * 2;
      const z = c.cz + (rnd() - 0.5) * c.rz * 2;
      if (panathenaic.length && distToPolyline(x, z, panathenaic) < 11.2) continue;
      if (Math.hypot(x + 334, z + 476) < 24.0) continue;
      if (Math.hypot(x + 348.6, z + 468.1) < 16.0) continue;
      if (stalls.some((s) => Math.hypot(x - s.x, z - s.z) < 6.2)) continue;
      stalls.push({ x, z, rotY: c.rot + (rnd() - 0.5) * 0.28 });
      added++;
    }
  }
  return stalls;
}

/**
 * Natural GPU TSL vertex motion for sculpted classical figures:
 * - Gentle stride drapery ripple & subtle upper-body sway/breathing while preserving sculpted anatomy
 * - Hoplite guards maintain disciplined upright stance with subtle alert breathing
 * - Strictly pins feet at y = 0 (zero upward floating!).
 */
function buildSculptedCitizenPositionNode(motionNode, seated, isHoplite) {
  const lp = positionLocal;
  const strideAmp = motionNode.x;
  const phase = motionNode.y;

  if (seated) {
    const upper = smoothstep(0.55, 1.20, lp.y);
    const swayX = sin(time.mul(1.15).add(phase)).mul(upper).mul(0.012);
    const nodZ = cos(time.mul(0.95).add(phase.mul(1.5))).mul(upper).mul(0.010);
    return lp.add(vec3(swayX, float(0.0), nodZ));
  }

  if (isHoplite) {
    // Disciplined guard breathing & subtle shield/helmet micro-poise
    const upper = smoothstep(0.85, 1.65, lp.y);
    const breathZ = sin(time.mul(1.35).add(phase)).mul(upper).mul(0.008);
    const poiseX = cos(time.mul(0.75).add(phase)).mul(upper).mul(0.006);
    return lp.add(vec3(poiseX, float(0.0), breathZ));
  }

  const strideCycle = sin(time.mul(5.2).add(phase));
  const sideLR = smoothstep(-0.08, 0.08, lp.x).mul(2.0).sub(1.0);

  // Subtle lower-drapery stride ripple (feet stay firmly anchored at y = 0!)
  const skirtBand = smoothstep(0.08, 0.24, lp.y).mul(float(1.0).sub(smoothstep(0.52, 0.84, lp.y)));
  const strideZ = strideCycle.mul(sideLR).mul(skirtBand).mul(strideAmp).mul(0.048);

  // Gentle hip/shoulder sway & conversational breathing
  const upperMask = smoothstep(0.75, 1.55, lp.y);
  const walkSwayX = strideCycle.mul(upperMask).mul(strideAmp).mul(0.018);
  const idleSwayX = sin(time.mul(1.25).add(phase)).mul(upperMask).mul(0.012);
  const idleNodZ = cos(time.mul(0.98).add(phase.mul(1.6))).mul(upperMask).mul(0.010);

  return lp.add(vec3(walkSwayX.add(idleSwayX), float(0.0), strideZ.add(idleNodZ)));
}

/**
 * Procedural Classical Greek Geometric Meander / Key-Pattern Band in TSL!
 * Returns [0, 1] mask for crisp woven fretwork along chiton & himation hems.
 */
function buildGreekMeanderBand(uCoord, vFrac) {
  // Repeating Greek key unit cells along circumferential angle uCoord
  const cellU = fract(uCoord.mul(14.0));
  const cellV = clamp(vFrac, 0.0, 1.0);
  // Crisp outer framing rails (top & bottom woven stripes)
  const topRail = smoothstep(0.82, 0.88, cellV).mul(float(1.0).sub(smoothstep(0.94, 0.99, cellV)));
  const botRail = smoothstep(0.02, 0.08, cellV).mul(float(1.0).sub(smoothstep(0.14, 0.20, cellV)));
  // Inner Greek key interlocking bars (4x4 cell grid approximation)
  const gx = floor(cellU.mul(4.0));
  const gy = floor(cellV.mul(4.0));
  const inMidV = smoothstep(0.22, 0.28, cellV).mul(float(1.0).sub(smoothstep(0.72, 0.78, cellV)));
  const barH1 = smoothstep(0.60, 0.66, cellV).mul(float(1.0).sub(smoothstep(0.74, 0.79, cellV)))
    .mul(float(1.0).sub(smoothstep(0.68, 0.74, cellU)));
  const barH2 = smoothstep(0.24, 0.30, cellV).mul(float(1.0).sub(smoothstep(0.38, 0.44, cellV)))
    .mul(smoothstep(0.26, 0.32, cellU));
  const barV1 = smoothstep(0.05, 0.11, cellU).mul(float(1.0).sub(smoothstep(0.22, 0.28, cellU))).mul(inMidV);
  const barV2 = smoothstep(0.56, 0.62, cellU).mul(float(1.0).sub(smoothstep(0.72, 0.78, cellU)))
    .mul(smoothstep(0.36, 0.42, cellV)).mul(float(1.0).sub(smoothstep(0.66, 0.72, cellV)));
  // Combine cleanly (unused gx/gy avoided)
  void gx; void gy;
  return clamp(topRail.add(botRail).add(barH1).add(barH2).add(barV1).add(barV2), 0.0, 1.0);
}

/**
 * Museum-Grade WebGPU TSL Material for SMK Sculpted Classical Greek Citizens & Armed Hoplites.
 * Uses PIXEL-SMOOTH analytic per-fragment masks in local object space (`positionGeometry`)
 * so necklines, diagonal himation drapes, Greek meander hems, faces, veils, and bronze armor
 * have ZERO vertex-triangle sawtooths!
 * Combines with high-res BVH raytraced vertex AO (`vc.x`) and sculpted fold curvature (`vc.y`).
 */
function createSculptedCitizenMaterial({
  spec,
  motionNode,
  chitonColorNode,
  himationColorNode,
  skinColorNode,
  hairColorNode,
}) {
  const isHoplite = spec.role === 'hoplite';
  const isStaff = spec.role === 'staff';

  // Derive contrasting Greek meander border trim color (saffron gold / Tyrian crimson / Aegean indigo)
  // directly from per-instance phase (motionNode.y) so vertex buffers stay <= 8 (WebGPU limit)!
  const trimSel = fract(motionNode.y.mul(1.73205));
  const trimSaffron = vec3(0.88, 0.66, 0.20);
  const trimCrimson = vec3(0.64, 0.16, 0.14);
  const trimIndigo = vec3(0.11, 0.28, 0.48);
  const trimColorNode = isHoplite
    ? trimSaffron
    : mix(mix(trimSaffron, trimCrimson, smoothstep(0.30, 0.36, trimSel)), trimIndigo, smoothstep(0.64, 0.70, trimSel));

  const mat = new THREE.MeshStandardNodeMaterial({
    color: 0xffffff,
    roughness: 0.86,
    metalness: 0.0,
    vertexColors: false,
  });
  mat.name = `citizen-museum-${spec.id}-tsl`;
  mat.positionNode = buildSculptedCitizenPositionNode(motionNode, spec.seated, isHoplite);

  const vc = attribute('color', 'vec3');
  const ao = clamp(vc.x, 0.14, 1.0);
  const foldCurv = clamp(vc.y, 0.0, 1.0);

  // CRITICAL: Use `positionGeometry` (raw pre-instanceMatrix mesh coordinates: y in [0, heightM]),
  // NOT `positionLocal` (which includes InstancedMesh world transform)!
  const lp = positionGeometry;
  const wp = positionWorld;
  const invH = float(1.0 / spec.heightM);
  const yFrac = clamp(lp.y.mul(invH), 0.0, 1.0);

  // -------------------------------------------------------------------------
  // 1. PIXEL-SHARP ANATOMICAL MASKS (Zero Per-Vertex Triangle Sawtooths!)
  //    All smoothstep(lo, hi, x) strictly satisfy lo < hi (WGSL-safe!).
  // -------------------------------------------------------------------------
  const frontFactor = clamp(lp.z.mul(5.5), 0.0, 1.0);
  const neckBaseY = spec.seated
    ? float(0.765).sub(frontFactor.mul(0.030))
    : float(0.835).sub(frontFactor.mul(0.028));
  const neckRad = abs(lp.x);
  const inHeadCol = float(1.0).sub(smoothstep(0.115, 0.165, neckRad));
  const aboveCollar = smoothstep(neckBaseY.sub(0.012), neckBaseY.add(0.012), yFrac);
  const isHeadRegion = aboveCollar.mul(mix(inHeadCol, float(1.0), smoothstep(neckBaseY.add(0.03), neckBaseY.add(0.07), yFrac)));

  const crownY = spec.seated ? float(0.915) : float(0.946);
  const backHairY = spec.seated ? float(0.800) : float(0.855);
  const topHair = smoothstep(crownY.sub(0.014), crownY.add(0.014), yFrac.sub(frontFactor.mul(0.016)));
  const isBackZ = float(1.0).sub(smoothstep(-0.025, 0.018, lp.z));
  const backHair = smoothstep(backHairY.sub(0.014), backHairY.add(0.014), yFrac).mul(isBackZ);
  const sideHair = smoothstep(crownY.sub(0.055), crownY.sub(0.025), yFrac)
    .mul(smoothstep(0.058, 0.082, abs(lp.x)))
    .mul(float(1.0).sub(smoothstep(-0.005, 0.045, lp.z)));

  let beardMask = float(0.0);
  if (spec.bearded) {
    const bLo = spec.seated ? float(0.775) : float(0.840);
    const bHi = spec.seated ? float(0.842) : float(0.890);
    beardMask = smoothstep(bLo.sub(0.010), bLo.add(0.010), yFrac)
      .mul(float(1.0).sub(smoothstep(bHi.sub(0.012), bHi.add(0.012), yFrac)))
      .mul(smoothstep(0.012, 0.045, lp.z))
      .mul(float(1.0).sub(smoothstep(0.045, 0.072, abs(lp.x))));
  }

  const headCoverRaw = clamp(topHair.add(backHair).add(sideHair), 0.0, 1.0).mul(isHeadRegion);
  const wHair = isHoplite
    ? beardMask.mul(isHeadRegion)
    : clamp(headCoverRaw.add(beardMask.mul(isHeadRegion)), 0.0, 1.0);

  // Sandaled feet peeking cleanly beneath lower hem (front +Z, yFrac < 0.055) — ZERO bare legs or bikini stripes!
  const wFeet = float(1.0).sub(smoothstep(0.038, 0.058, yFrac))
    .mul(smoothstep(-0.04, 0.03, lp.z))
    .mul(float(1.0).sub(smoothstep(0.18, 0.24, abs(lp.x))));

  // Pixel-sharp analytic accessory masks in raw local mesh coordinates (lp = positionGeometry):
  //   - Hoplite round bronze shield (aspis): left side lp.x > 0.17, lp.y in [0.52, 1.52]
  //   - Hoplite Corinthian bronze helmet: head crown lp.y in [1.56, 1.83] (excluding face front)
  //   - Hoplite crimson horsehair crest (lophos): lp.y > 1.82 && lp.x > -0.15
  //   - Hoplite upright dory spear: right side lp.x < -0.20 (shaft < 2.34, bronze spearhead >= 2.34)
  //   - Elder walking staff (bakteria): left side lp.x > 0.22 && lp.y < 1.56
  const shieldMask = isHoplite
    ? smoothstep(0.16, 0.20, lp.x)
        .mul(smoothstep(0.50, 0.56, lp.y))
        .mul(float(1.0).sub(smoothstep(1.46, 1.54, lp.y)))
    : float(0.0);
  const helmetMask = isHoplite
    ? smoothstep(1.56, 1.62, lp.y)
        .mul(float(1.0).sub(smoothstep(1.80, 1.84, lp.y)))
        .mul(smoothstep(-0.18, -0.14, lp.x))
    : float(0.0);
  const spearHeadMask = isHoplite
    ? float(1.0).sub(smoothstep(-0.22, -0.18, lp.x)).mul(smoothstep(2.30, 2.35, lp.y))
    : float(0.0);
  const tagCrest = isHoplite
    ? smoothstep(1.81, 1.85, lp.y).mul(smoothstep(-0.18, -0.14, lp.x))
    : float(0.0);
  const tagWood = isHoplite
    ? float(1.0).sub(smoothstep(-0.22, -0.18, lp.x)).mul(float(1.0).sub(smoothstep(2.30, 2.35, lp.y)))
    : isStaff
      ? smoothstep(0.22, 0.25, lp.x).mul(float(1.0).sub(smoothstep(1.53, 1.57, lp.y)))
      : float(0.0);

  // Hoplite Bronze Armor Mask (gleaming round aspis shield + Corinthian helmet + spearhead + muscle cuirass)
  let wBronze = float(0.0);
  if (isHoplite) {
    const cuirassMask = smoothstep(0.95, 1.04, lp.y)
      .mul(float(1.0).sub(smoothstep(1.42, 1.48, lp.y)))
      .mul(float(1.0).sub(smoothstep(0.16, 0.20, abs(lp.x))));
    wBronze = clamp(shieldMask.add(helmetMask).add(spearHeadMask).add(cuirassMask), 0.0, 1.0)
      .mul(float(1.0).sub(tagCrest)).mul(float(1.0).sub(tagWood));
  }
  const wCrest = tagCrest;
  const wWood = tagWood.mul(float(1.0).sub(wBronze)).mul(float(1.0).sub(wCrest));

  const wSkin = clamp(
    isHeadRegion.mul(float(1.0).sub(wHair)).mul(float(1.0).sub(wBronze)).mul(float(1.0).sub(wCrest))
      .add(wFeet.mul(float(1.0).sub(wBronze)).mul(float(1.0).sub(wWood))),
    0.0,
    1.0,
  ).mul(float(1.0).sub(wWood)).mul(float(1.0).sub(wCrest));
  const wGarment = clamp(float(1.0).sub(wSkin).sub(wHair).sub(wBronze).sub(wCrest).sub(wWood), 0.0, 1.0);

  // Smooth organic diagonal himation cloak wrap over lower pleated chiton tunic (ZERO jagged sawtooth!)
  const drapeWave = sin(lp.x.mul(10.0).add(lp.z.mul(8.0))).mul(0.018);
  const diagCoord = yFrac.add(lp.x.mul(0.34)).add(drapeWave);
  const wHimation = spec.seated
    ? smoothstep(0.28, 0.34, yFrac.sub(lp.z.mul(0.22))).mul(wGarment)
    : smoothstep(0.23, 0.28, diagCoord).mul(smoothstep(0.14, 0.19, yFrac)).mul(wGarment);

  // -------------------------------------------------------------------------
  // 2. WOVEN CLASSICAL TEXTILES, GREEK MEANDER HEM BORDERS & BRONZE ARMOR
  // -------------------------------------------------------------------------
  // High-frequency warp/weft linen weave + slub variation
  const warpWeft = sin(lp.x.mul(220.0)).mul(sin(lp.y.mul(220.0))).mul(0.5).add(0.5);
  const weaveFine = mx_noise_float(lp.mul(68.0)).mul(0.5).add(0.5);
  const weaveMed = mx_noise_float(lp.mul(22.0).add(wp.mul(0.30))).mul(0.5).add(0.5);
  const hairCurl = mx_noise_float(lp.mul(48.0)).mul(0.5).add(0.5);

  // Circumferential angle around figure for crisp Greek key meander border
  const thetaU = atan(lp.x, lp.z).mul(0.159155).add(0.5); // [0, 1] around waist/hem
  const hemLo = float(0.075);
  const hemHi = float(0.140);
  const chitonBandMask = spec.seated
    ? float(0.0)
    : smoothstep(hemLo.sub(0.008), hemLo.add(0.006), yFrac)
        .mul(float(1.0).sub(smoothstep(hemHi.sub(0.006), hemHi.add(0.008), yFrac)))
        .mul(wGarment);
  const chitonBandV = clamp(yFrac.sub(hemLo).div(hemHi.sub(hemLo)), 0.0, 1.0);
  const chitonMeander = buildGreekMeanderBand(thetaU, chitonBandV).mul(chitonBandMask);

  // Diagonal himation edge Greek border & saffron/crimson/indigo trim stripe
  const himBandMask = (spec.seated || isHoplite)
    ? float(0.0)
    : smoothstep(0.245, 0.258, diagCoord)
        .mul(float(1.0).sub(smoothstep(0.295, 0.308, diagCoord)))
        .mul(wHimation);
  const himBandV = clamp(diagCoord.sub(0.250).div(float(0.052)), 0.0, 1.0);
  const himMeander = buildGreekMeanderBand(thetaU.add(0.25), himBandV).mul(himBandMask);

  let clothCol = mix(chitonColorNode, himationColorNode, wHimation);
  // Contrasting woven saffron / crimson / indigo border stripe & crisp Greek meander key motif!
  const borderBg = clamp(chitonBandMask.add(himBandMask), 0.0, 1.0);
  const meanderPat = clamp(chitonMeander.add(himMeander), 0.0, 1.0);
  clothCol = mix(clothCol, mix(clothCol.mul(0.84), trimColorNode, float(0.50)), borderBg.mul(0.40));
  clothCol = mix(clothCol, trimColorNode, meanderPat.mul(0.82));
  // Tactile woven linen/raw-wool grain
  clothCol = clothCol.mul(float(0.90).add(weaveFine.mul(0.10)).add(warpWeft.mul(0.04)).add(weaveMed.mul(0.06)));

  // Subtle Attic ochre street-dust weathering near the bottom hem (y < 0.25m, natural dusty road wear!)
  const hemDustMask = float(1.0).sub(smoothstep(0.02, 0.25, lp.y)).mul(wGarment);
  const dustNoise = mx_noise_float(lp.mul(16.0).add(wp.mul(0.42))).mul(0.35).add(0.65);
  const hemDustAmt = hemDustMask.mul(dustNoise).mul(0.40);
  clothCol = mix(clothCol, vec3(0.76, 0.67, 0.52), hemDustAmt);

  // Gleaming hammered Classical Greek bronze armor (warm burnished gold-bronze with dark patina in crevices)
  const bronzeHammer = mx_noise_float(lp.mul(36.0)).mul(0.5).add(0.5);
  const bronzeBase = mix(vec3(0.52, 0.36, 0.16), vec3(0.82, 0.61, 0.28), smoothstep(0.22, 0.85, ao).mul(0.75).add(bronzeHammer.mul(0.25)));
  // Subtle bronze shield rim accent
  const bronzeCol = bronzeBase.mul(float(0.90).add(foldCurv.mul(0.22)));

  // Blend garments, bronze armor, crimson helmet crest, ash-wood spear/staff, warm skin, and hair
  let baseCol = mix(clothCol, bronzeCol, wBronze);
  baseCol = mix(baseCol, vec3(0.66, 0.12, 0.10), wCrest);
  baseCol = mix(baseCol, vec3(0.34, 0.22, 0.12), wWood);
  baseCol = mix(baseCol, skinColorNode, wSkin);
  baseCol = mix(baseCol, hairColorNode.mul(float(0.84).add(hairCurl.mul(0.30))), wHair);

  // Sculpted drapery AO + warm subsurface skin AO (deep sculptural cloth folds + sunlit skin!)
  const clothAO = mix(vec3(0.20, 0.17, 0.15), vec3(1.04, 1.02, 0.99), smoothstep(0.14, 0.94, ao));
  const bronzeAO = mix(vec3(0.32, 0.26, 0.18), vec3(1.12, 1.06, 0.96), smoothstep(0.14, 0.92, ao));
  const skinAO = mix(vec3(0.74, 0.54, 0.43), vec3(1.06, 1.03, 1.00), smoothstep(0.14, 0.88, ao));
  const hairAO = mix(vec3(0.54, 0.44, 0.38), vec3(1.05, 1.02, 1.00), smoothstep(0.14, 0.90, ao));
  let aoTint = mix(clothAO, bronzeAO, wBronze);
  aoTint = mix(mix(aoTint, skinAO, wSkin), hairAO, wHair);

  // Strong ground-contact ankle & lower-hem occlusion (y < 0.20m) so citizens sit weightily on flagstones (zero floating!)
  const groundContactMask = smoothstep(0.0, 0.20, lp.y);
  const groundContactAO = mix(float(0.44), float(1.0), groundContactMask);

  // Sculpted drapery fold rim highlight (G channel: ridges catch warm Attic sunlight)
  const foldLift = mix(float(0.84).add(foldCurv.mul(0.28)), float(0.95).add(foldCurv.mul(0.12)), wSkin);

  mat.colorNode = baseCol.mul(aoTint).mul(foldLift).mul(groundContactAO);

  // Natural woven-wool/linen grazing cloth fuzz sheen + warm golden Fresnel sun-rim + sunlit skin bounce
  const wn = normalize(normalWorldGeometry);
  const viewDir = normalize(cameraPosition.sub(wp));
  const ndotv = clamp(float(1.0).sub(abs(dot(wn, viewDir))), 0.0, 1.0);
  const fresnel = pow(ndotv, float(2.8));
  const sunRimPow = pow(ndotv, float(3.0));
  const sunHalf = dot(wn, SKY_UNIFORMS.sunDir).mul(0.5).add(0.5);
  const sunWrap = clamp(sunHalf.mul(0.96).add(0.04), 0.0, 1.0);
  const sunMask = smoothstep(0.22, 0.85, sunHalf);
  const clothSheen = mix(clothCol, vec3(0.98, 0.93, 0.82), float(0.32))
    .mul(SKY_UNIFORMS.sunColor)
    .mul(fresnel.mul(sunWrap).mul(wGarment).mul(groundContactMask).mul(float(0.16)));
  const warmSunRim = vec3(1.04, 0.90, 0.64)
    .mul(SKY_UNIFORMS.sunColor)
    .mul(sunRimPow.mul(sunMask).mul(groundContactMask).mul(float(0.28)));
  const clothBounce = clothCol.mul(vec3(0.82, 0.72, 0.56)).mul(wGarment).mul(groundContactMask).mul(float(0.032));
  const skinBounce = skinColorNode.mul(vec3(1.06, 0.88, 0.74)).mul(wSkin).mul(sunWrap.mul(0.08).add(0.08));
  mat.emissiveNode = clothSheen.add(warmSunRim).add(clothBounce).add(skinBounce);

  // High-frequency woven cloth micro-bump on garments + hammered bronze bump + subtle hair curl bump
  const bumpSignal = weaveFine.mul(0.46).add(warpWeft.mul(0.24)).add(weaveMed.mul(0.30)).mul(wGarment)
    .add(bronzeHammer.mul(wBronze).mul(0.35))
    .add(hairCurl.mul(wHair).mul(0.45));
  mat.normalNode = bumpMap(bumpSignal, float(0.44));

  // Physically plausible per-region roughness & metalness:
  // Soft matte woven-linen & raw-wool cloth strictly in [0.78, 0.92] (zero shiny plastic!)
  const clothRoughBase = clamp(float(0.81).add(float(1.0).sub(foldCurv).mul(0.10)), 0.78, 0.92);
  const clothRough = mix(clothRoughBase, float(0.92), hemDustMask.mul(0.65));
  let roughOut = mix(clothRough, float(0.24), wBronze);
  roughOut = mix(roughOut, float(0.76), wWood);
  roughOut = mix(mix(roughOut, float(0.62), wSkin), float(0.86), wHair);
  mat.roughnessNode = roughOut;
  if (isHoplite) {
    mat.metalnessNode = wBronze.mul(0.88);
  }

  return mat;
}

// V6 Round 2 Authentic Classical Greek mineral & botanical wool dyes (madder-rose, Tyrian wine, indigo, saffron, olive, ivory):
const CHITON_PALETTE = [
  0xf2ece0, // bright clean white Attic wool
  0xebe3d3, // crisp sunlit ivory linen
  0xf0e9dc, // bleached ceremonial wool
  0xc08a38, // warm golden saffron ochre
  0x8a342c, // authentic madder-rose crimson
  0x244264, // deep Aegean woad indigo
  0x5e2e3e, // regal Tyrian wine-plum
  0x42583e, // Attic olive wool
  0xb68238, // honey saffron ochre
  0x304c6a, // weathered Aegean slate-indigo
  0x6e3a46, // muted murex rose-wine
  0x365448, // deep Mediterranean pine-olive
];

const HIMATION_PALETTE = [
  0x8a342c, // authentic madder-rose mantle
  0x244264, // deep Aegean indigo cloak
  0xc08a38, // warm saffron wool
  0x5e2e3e, // regal Tyrian wine himation
  0x42583e, // Attic olive mantle
  0xf0e9dc, // bright clean white wool cloak
  0x7c2d26, // deep kermes madder
  0x304c6a, // Aegean slate-indigo
  0xb27c34, // warm saffron ochre
  0x6e3a46, // muted Tyrian wine-rose
  0x365448, // deep Mediterranean pine-olive
  0xe8dfd0, // crisp ivory linen cloak
];

// Contrasting woven Greek meander border trim dyes (saffron gold, Tyrian crimson, Aegean indigo, emerald)
const TRIM_PALETTE = [
  0xe0a832, // bright saffron gold border
  0x9c2420, // vivid Tyrian crimson border
  0x1c4476, // deep Aegean indigo border
  0x7c2850, // Tyrian purple-rose border
  0x2c5c3e, // deep olive-emerald border
  0xc88424, // burnished saffron-ochre border
];

// Warm Mediterranean olive-bronze skin tones (#d7aa86 - #bc8863)
const SKIN_PALETTE = [0xd4a480, 0xcc9a76, 0xc4916c, 0xbc8863, 0xd9ad8a];

// Warm Classical Greek hair & beard tones (dark chestnut-brown, warm espresso, elder silver-grey — ZERO pitch black!)
const HAIR_PALETTE_YOUNG = [0x3b281c, 0x4a3324, 0x573d2b, 0x332319, 0x614632];
const HAIR_PALETTE_ELDER = [0x4a382c, 0x5e493a, 0x736c64, 0x8a837a, 0x9b948b, 0x3d2c21];

/**
 * Exact geometry-aware walkable surface height solver.
 * Downward-raycasts ONLY against real walkable paved surfaces (cobblestone roads,
 * Agora/Dipylon/Dionysus flagstone aprons, weathered flagstones, Sanctuary of Dionysus
 * limestone court, Acropolis summit paving terraces, stone bridges, stairs & monument steps)
 * pre-filtered by 2D XZ world AABBs so ZERO citizens EVER have their feet buried beneath
 * raised paving, tiles, curbs, or stone terraces!
 */
function createWalkableSurfaceSampler(walkableRoots = {}) {
  const candidates = [];
  const tmpBox = new THREE.Box3();
  const tmpNormal = new THREE.Vector3();
  const tmpMat3 = new THREE.Matrix3();

  const isExcludedName = (name) => {
    if (!name) return false;
    const n = name.toLowerCase();
    return (
      n.includes('stream') || n.includes('water') || n.includes('verge') ||
      n.includes('tripod') || n.includes('embankment') || n.includes('banner') ||
      n.includes('canopy') || n.includes('awning') || n.includes('roof') ||
      n.includes('vine') || n.includes('foliage') || n.includes('flora') ||
      n.includes('cliff') || n.includes('brazier') || n.includes('flame') ||
      n.includes('statue') || n.includes('column') || n.includes('aqueduct')
    );
  };

  const hasAncestorNamed = (obj, target) => {
    let cur = obj;
    while (cur) {
      if (cur.name === target) return true;
      cur = cur.parent;
    }
    return false;
  };

  const registerRoot = (root, filterFn) => {
    if (!root) return;
    root.updateMatrixWorld(true);
    root.traverse((obj) => {
      if (!(obj.isMesh || obj.isInstancedMesh) || !obj.geometry) return;
      if (!filterFn(obj)) return;
      if (obj.isInstancedMesh) {
        if (typeof obj.computeBoundingBox === 'function') obj.computeBoundingBox();
        if (!obj.boundingBox) return;
        tmpBox.copy(obj.boundingBox).applyMatrix4(obj.matrixWorld);
      } else {
        if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
        if (!obj.geometry.boundingBox) return;
        tmpBox.copy(obj.geometry.boundingBox).applyMatrix4(obj.matrixWorld);
      }
      if (!isFinite(tmpBox.min.x) || !isFinite(tmpBox.max.x)) return;
      candidates.push({
        mesh: obj,
        minX: tmpBox.min.x - 0.25,
        maxX: tmpBox.max.x + 0.25,
        minZ: tmpBox.min.z - 0.25,
        maxZ: tmpBox.max.z + 0.25,
      });
    });
  };

  // 1. Roads, Agora/Dipylon/Dionysus cobble aprons, stairs, bridges & road curbs
  registerRoot(walkableRoots.roads, (obj) => {
    if (isExcludedName(obj.name)) return false;
    if (
      hasAncestorNamed(obj, 'athens-road-moss-verges') ||
      hasAncestorNamed(obj, 'athens-stream-embankments') ||
      hasAncestorNamed(obj, 'street-of-the-tripods')
    ) return false;
    return (
      obj.name.startsWith('road-') ||
      hasAncestorNamed(obj, 'agora-perimeter-paving') ||
      hasAncestorNamed(obj, 'athens-steep-road-stairs') ||
      hasAncestorNamed(obj, 'athens-stream-bridges') ||
      hasAncestorNamed(obj, 'athens-stone-road-curbs')
    );
  });

  // 2. Stoa weathered flagstones & seamless Sanctuary of Dionysus limestone court
  registerRoot(walkableRoots.livingProps, (obj) => (
    obj.name === 'athens-weathered-flagstones' ||
    obj.name === 'v6-sanctuary-dionysus-seamless-limestone-court'
  ));

  // 3. Acropolis summit marble paving terraces & Panathenaic approach stairs
  registerRoot(walkableRoots.acropolis, (obj) => (
    !isExcludedName(obj.name) && hasAncestorNamed(obj, 'acropolis-paving-terraces')
  ));

  // 4. Monument crepidoma / terrace steps / plaza platforms ONLY (skip tall narrow columns/walls/pediments!)
  registerRoot(walkableRoots.monuments, (obj) => {
    if (isExcludedName(obj.name)) return false;
    if (obj.isInstancedMesh) return false;
    if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
    const bb = obj.geometry.boundingBox;
    if (!bb) return false;
    tmpBox.copy(bb).applyMatrix4(obj.matrixWorld);
    const dx = tmpBox.max.x - tmpBox.min.x;
    const dy = tmpBox.max.y - tmpBox.min.y;
    const dz = tmpBox.max.z - tmpBox.min.z;
    // Only horizontal walkable slabs/steps/platforms (at least 2.2m wide in X & Z, <= 4.5m thick)
    return dx >= 2.2 && dz >= 2.2 && dy <= 4.5;
  });

  // Build a fast 2D uniform spatial grid (16m cells) over walkable candidate meshes so every
  // downward raycast checks only the 1-4 meshes overlapping (x, z) instead of all ~734!
  const CELL_SIZE = 16;
  const grid = new Map();
  for (let i = 0; i < candidates.length; i++) {
    const c = candidates[i];
    const gx0 = Math.floor(c.minX / CELL_SIZE);
    const gx1 = Math.floor(c.maxX / CELL_SIZE);
    const gz0 = Math.floor(c.minZ / CELL_SIZE);
    const gz1 = Math.floor(c.maxZ / CELL_SIZE);
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const key = `${gx},${gz}`;
        let bucket = grid.get(key);
        if (!bucket) { bucket = []; grid.set(key, bucket); }
        bucket.push(c);
      }
    }
  }

  const raycaster = new THREE.Raycaster();
  const rayOrigin = new THREE.Vector3();
  const rayDown = new THREE.Vector3(0, -1, 0);
  const hitBuf = [];
  const cache = new Map();

  const sampleSinglePoint = (x, z, hDEM) => {
    let bestY = hDEM;
    const bucket = grid.get(`${Math.floor(x / CELL_SIZE)},${Math.floor(z / CELL_SIZE)}`);
    if (!bucket) return bestY;

    rayOrigin.set(x, hDEM + 2.2, z);
    raycaster.set(rayOrigin, rayDown);
    raycaster.near = 0.0;
    raycaster.far = 3.2;

    for (let i = 0; i < bucket.length; i++) {
      const c = bucket[i];
      if (x < c.minX || x > c.maxX || z < c.minZ || z > c.maxZ) continue;
      hitBuf.length = 0;
      raycaster.intersectObject(c.mesh, false, hitBuf);
      for (let h = 0; h < hitBuf.length; h++) {
        const hit = hitBuf[h];
        const hy = hit.point.y;
        // Accept ONLY walkable horizontal surfaces within [-0.15m, +1.55m] of terrain
        if (hy < hDEM - 0.15 || hy > hDEM + 1.55) continue;
        if (hit.face) {
          tmpMat3.getNormalMatrix(hit.object.matrixWorld);
          tmpNormal.copy(hit.face.normal).applyMatrix3(tmpMat3).normalize();
          // Flip normal if DoubleSide back-face was hit from above
          if (Math.abs(tmpNormal.y) < 0.78) continue;
        }
        if (hy > bestY) bestY = hy;
      }
    }
    return bestY;
  };

  // Sample center + 4 ankle offsets (±0.14m) so NEITHER foot ever clips a sloped stone/slab edge!
  const walkableHeightAt = (x, z) => {
    const key = `${Math.round(x * 4)},${Math.round(z * 4)}`;
    const cached = cache.get(key);
    if (cached !== undefined) return cached;

    const hDEM = heightAt(x, z);
    const yC = sampleSinglePoint(x, z, hDEM);
    let yFootMax = yC;
    const offsets = [[0.14, 0], [-0.14, 0], [0, 0.14], [0, -0.14]];
    for (let i = 0; i < 4; i++) {
      const ox = x + offsets[i][0], oz = z + offsets[i][1];
      const hy = sampleSinglePoint(ox, oz, heightAt(ox, oz));
      if (hy > yFootMax && hy - yC < 0.28) yFootMax = hy;
    }
    // Stand flush on the top of the paving/stone (+0.008m micro-clearance prevents z-fighting on soles)
    const finalY = Math.max(yC, yFootMax - 0.005) + 0.008;
    cache.set(key, finalY);
    return finalY;
  };

  return { walkableHeightAt, candidateCount: candidates.length };
}

export function buildAthensCrowds(engine, walkableRoots = {}) {
  const group = new THREE.Group();
  group.name = 'athens-406bce-living-citizens';
  const rnd = mulberry32(40603991);
  const { walkableHeightAt, candidateCount } = createWalkableSurfaceSampler(walkableRoots);

  const standingAgents = [];
  const seatedAgents = [];
  const marketStalls = computeAgoraMarketStalls();

  // Weighted standing civilian archetype picker across ALL 9 non-hoplite standing scans:
  // 0: sophocles, 1: demosthenes, 2: philosopher, 3: woman_chiton, 4: woman_cloak,
  // 6: father_child, 7: standing_youth, 8: veiled_woman, 9: striding_maiden
  const CIVILIAN_STANDING = [0, 1, 2, 3, 4, 6, 7, 8, 9];
  const pickStandingArch = (avoidArch = -1, pool = CIVILIAN_STANDING) => {
    for (let tries = 0; tries < 8; tries++) {
      const idx = pool[Math.floor(rnd() * pool.length)];
      if (idx !== avoidArch) return idx;
    }
    return pool[0] !== avoidArch ? pool[0] : pool[1 % pool.length];
  };

  // Spatial occupancy check to enforce >= 1.50m inter-citizen separation & zero stall/monument clipping!
  const placedStatic = [];
  const isInsideStallFootprint = (x, z, pad = 2.35) => {
    const p2 = pad * pad;
    for (let i = 0; i < marketStalls.length; i++) {
      const dx = x - marketStalls[i].x;
      const dz = z - marketStalls[i].z;
      if (dx * dx + dz * dz < p2) return true;
    }
    return false;
  };
  const canPlaceAt = (x, z, minDist = 1.55, allowInsideStall = false) => {
    const md2 = minDist * minDist;
    for (let i = 0; i < placedStatic.length; i++) {
      const dx = x - placedStatic[i].x;
      const dz = z - placedStatic[i].z;
      if (dx * dx + dz * dz < md2) return false;
    }
    if (!allowInsideStall && isInsideStallFootprint(x, z, 2.35)) return false;
    // Keep strictly outside Athena Promachos (-92, -32), Altar of 12 Gods (-348.6, -468.1),
    // Agora Zeus pedestal (-384.0, -484.0), Agora Krene Fountain (-368.5, -488.5),
    // Theatre Krene Fountain (126.0, 154.0), Agora Hero Flower Stalls (-366.2, -477.2 & -352.0, -438.0),
    // and View 4 camera lens (-348, -478) so no citizen clips a fountain/stall or photobombs the camera!
    if (Math.hypot(x + 92, z + 32) < 8.2) return false;
    if (Math.hypot(x + 348.6, z + 468.1) < 7.8) return false;
    if (Math.hypot(x + 384.0, z + 484.0) < 3.6) return false;
    if (Math.hypot(x + 368.5, z + 488.5) < 4.8) return false;
    if (Math.hypot(x - 126.0, z - 154.0) < 4.6) return false;
    if (Math.hypot(x + 366.2, z + 477.2) < 3.15) return false;
    if (Math.hypot(x + 352.0, z + 438.0) < 3.15) return false;
    if (Math.hypot(x + 348.0, z + 478.0) < 7.8) return false;
    return true;
  };
  const nearestArchAt = (x, z, radius = 3.2) => {
    const r2 = radius * radius;
    for (let i = placedStatic.length - 1; i >= 0; i--) {
      const dx = x - placedStatic[i].x;
      const dz = z - placedStatic[i].z;
      if (dx * dx + dz * dz < r2) return placedStatic[i].archIdx;
    }
    return -1;
  };

  // =========================================================================
  // 1. ARMED ATHENIAN HOPLITE GUARD PAIRS (Arch 5: Upright Bronze Shield, Crested Helmet & 2.5m Spear!)
  //    Prominently flanking Dipylon Gate & Sacred Gate (V9), Propylaea (V1/V2), Royal Stoa & Stoa of Zeus (V4)!
  // =========================================================================
  const hoplitePosts = [
    // Dipylon Gate outer archway & Demosion Sema sunlit road apron flanking pairs (V9 — unmistakable!)
    { x: -695.0, z: -797.5, yaw: -2.35, sc: 1.16 },
    { x: -681.5, z: -808.0, yaw: -2.35, sc: 1.16 },
    { x: -706.5, z: -812.5, yaw: -2.35, sc: 1.16 },
    { x: -693.0, z: -823.0, yaw: -2.35, sc: 1.16 },
    { x: -669.0, z: -771.0, yaw: 0.78,  sc: 1.08 },
    { x: -683.0, z: -766.5, yaw: 0.78,  sc: 1.08 },
    // Sacred Gate outer archway flanking pair (V9!)
    { x: -735.5, z: -743.0, yaw: -2.25, sc: 1.10 },
    { x: -721.0, z: -749.5, yaw: -2.25, sc: 1.10 },
    // Acropolis Propylaea entrance & inner sanctuary threshold pairs (V1 & V2!)
    { x: -132.0, z: -29.0, yaw: -1.75, sc: 1.04 },
    { x: -130.5, z: -18.5, yaw: -1.75, sc: 1.04 },
    { x: -116.5, z: -29.5, yaw: 1.40,  sc: 1.04 },
    { x: -115.0, z: -19.5, yaw: 1.40,  sc: 1.04 },
    // Agora Stoa of Zeus ceremonial guard pair (V4 — prominently in front of steps, zero clipping!)
    { x: -380.8, z: -474.0, yaw: 1.57, sc: 1.04 },
    { x: -381.8, z: -489.5, yaw: 1.57, sc: 1.04 },
    // Agora Royal Stoa flanking pair (V4!)
    { x: -374.5, z: -501.5, yaw: 1.85, sc: 1.04 },
    { x: -378.5, z: -513.0, yaw: 1.85, sc: 1.04 },
    // Agora Old Bouleuterion / Metroon civic guard pair (V3!)
    { x: -398.5, z: -407.5, yaw: 1.62, sc: 1.04 },
    { x: -399.5, z: -420.5, yaw: 1.62, sc: 1.04 },
  ];
  for (const hp of hoplitePosts) {
    placedStatic.push({ x: hp.x, z: hp.z, archIdx: 5 });
    standingAgents.push({
      kind: 'guard',
      archIdx: 5,
      x: hp.x,
      z: hp.z,
      yaw: hp.yaw,
      phase: rnd() * Math.PI * 2,
      scale: hp.sc || 1.04,
      strideAmp: 0.0,
    });
  }

  // =========================================================================
  // 2. DEDICATED MARKET VENDORS BEHIND AGORA STALLS + BROWSING SHOPPERS IN FRONT (V3, V4!)
  // =========================================================================
  const vendorStandingPool = [3, 8, 7, 1, 4];
  const shopperPool = [6, 8, 9, 3, 4, 7, 0, 1];
  for (let si = 0; si < marketStalls.length; si++) {
    const s = marketStalls[si];
    const c = Math.cos(s.rotY), sn = Math.sin(s.rotY);
    const toWorld = (lx, lz) => [s.x + lx * c + lz * sn, s.z - lx * sn + lz * c];

    // Vendor right behind the merchant counter (local z = -0.46, facing outward +Z = s.rotY!)
    const [vx, vz] = toWorld((rnd() - 0.5) * 0.75, -0.46);
    if (si % 3 === 0) {
      // Seated elder market vendor w/ vessel (Arch 12)
      placedStatic.push({ x: vx, z: vz, archIdx: 12 });
      seatedAgents.push({
        archIdx: 12,
        x: vx,
        z: vz,
        yaw: s.rotY + (rnd() - 0.5) * 0.18,
        phase: rnd() * Math.PI * 2,
        scale: 0.96 + rnd() * 0.08,
      });
    } else {
      const vArch = vendorStandingPool[si % vendorStandingPool.length];
      placedStatic.push({ x: vx, z: vz, archIdx: vArch });
      standingAgents.push({
        kind: 'circle',
        archIdx: vArch,
        x: vx,
        z: vz,
        yaw: s.rotY + (rnd() - 0.5) * 0.22,
        phase: rnd() * Math.PI * 2,
        scale: 0.94 + rnd() * 0.10,
        strideAmp: 0.0,
      });
    }

    // 1–2 Browsing shoppers standing cleanly in front of the stall & display table (local z = 2.8..3.4)
    const numShoppers = si % 2 === 0 ? 2 : 1;
    for (let k = 0; k < numShoppers; k++) {
      const lx = numShoppers === 2 ? (k === 0 ? -0.95 : 0.90) + (rnd() - 0.5) * 0.25 : (rnd() - 0.5) * 1.1;
      const lz = 2.85 + rnd() * 0.55;
      const [sx, sz] = toWorld(lx, lz);
      if (!canPlaceAt(sx, sz, 1.50, false)) continue;
      const sArch = pickStandingArch(nearestArchAt(sx, sz, 2.8), shopperPool);
      placedStatic.push({ x: sx, z: sz, archIdx: sArch });
      standingAgents.push({
        kind: 'circle',
        archIdx: sArch,
        x: sx,
        z: sz,
        yaw: s.rotY + Math.PI + (rnd() - 0.5) * 0.35,
        phase: rnd() * Math.PI * 2,
        scale: 0.93 + rnd() * 0.12,
        strideAmp: 0.0,
      });
    }
  }

  // =========================================================================
  // 3. SOCRATES & ANIMATED PHILOSOPHICAL DEBATE CIRCLES (V4, V2, Agora, Ilissos!)
  // =========================================================================
  const debatePool = [2, 0, 1, 7, 6, 8, 3, 4];
  const socraticCircles = [
    { cx: -378.0, cz: -474.0, count: 6, r: 2.9 }, // Socrates at Stoa of Zeus Eleutherios (V4 hero!)
    { cx: -370.0, cz: -504.0, count: 5, r: 2.7 }, // Royal Stoa Euthyphro encounter (V4!)
    { cx: -362.5, cz: -478.0, count: 5, r: 2.5 }, // Agora public wellhead conversation (V4!)
    { cx: -358.0, cz: -469.5, count: 5, r: 2.8 }, // Near Altar of Twelve Gods (V4 foreground!)
    { cx: -80.0,  cz: -25.0,  count: 5, r: 2.8 }, // Acropolis Panathenaic Way philosophers (V2!)
    { cx: -52.0,  cz: -21.0,  count: 4, r: 2.4 }, // Parthenon West Approach debate (V2!)
    { cx: -434.0, cz: -332.0, count: 6, r: 2.9 }, // Shop of Simon the Shoemaker
    { cx: 710.0,  cz: 416.0,  count: 5, r: 2.3 }, // Ilissos plane tree (Socrates & Phaedrus)
  ];
  for (const sc of socraticCircles) {
    for (let i = 0; i < sc.count; i++) {
      const a = (i / sc.count) * Math.PI * 2 + (rnd() - 0.5) * 0.16;
      const x = sc.cx + Math.cos(a) * sc.r;
      const z = sc.cz + Math.sin(a) * sc.r;
      if (!canPlaceAt(x, z, 1.55)) continue;
      // Round-robin diverse archetypes around the debate circle so NO clones stand side-by-side!
      const archIdx = debatePool[i % debatePool.length];
      placedStatic.push({ x, z, archIdx });
      standingAgents.push({
        kind: 'circle',
        archIdx,
        x,
        z,
        yaw: Math.atan2(-Math.cos(a), -Math.sin(a)),
        phase: rnd() * Math.PI * 2,
        scale: 0.94 + rnd() * 0.12,
        strideAmp: 0.0,
      });
    }
  }

  // =========================================================================
  // 4. AGORA MARKET CROWDS & SHOPPERS (~220 strolling citizens in Plethousa Agora — V3, V4!)
  // =========================================================================
  const marketCenters = [
    [-366, -478, 24], // Stoa of Zeus & Royal Stoa foreground (View 4!)
    [-355, -455, 32], [-340, -380, 38], [-290, -340, 28], [-375, -335, 24],
  ];
  for (let i = 0; i < 235; i++) {
    const [cx, cz, rad] = marketCenters[i % marketCenters.length];
    let wx = 0, wz = 0, ok = false;
    for (let tries = 0; tries < 10; tries++) {
      const ang = rnd() * Math.PI * 2;
      const dist = Math.sqrt(rnd()) * rad;
      wx = cx + Math.cos(ang) * dist;
      wz = cz + Math.sin(ang) * dist;
      if (canPlaceAt(wx, wz, 1.75)) { ok = true; break; }
    }
    if (!ok) continue;
    const archIdx = pickStandingArch(nearestArchAt(wx, wz, 3.8));
    placedStatic.push({ x: wx, z: wz, archIdx });
    standingAgents.push({
      kind: 'wander',
      archIdx,
      cx: wx,
      cz: wz,
      wanderR: 0.80 + rnd() * 1.35,
      phase: rnd() * Math.PI * 2,
      speed: 0.32 + rnd() * 0.55,
      scale: 0.92 + rnd() * 0.14,
      strideAmp: 0.62,
    });
  }

  // =========================================================================
  // 5. DENSE ROAD WALKERS & DIPYLON GATE TRAVELERS (~560 citizens along 406 BCE arteries!)
  // =========================================================================
  const walkerRoads = [
    { id: 'panathenaic_way', count: 175 },
    { id: 'street_of_marble_workers', count: 80 },
    { id: 'peripatos', count: 74 },
    { id: 'street_of_tripods', count: 60 },
    { id: 'sacred_way', count: 62 },        // Travelers entering Sacred Gate (V9!)
    { id: 'demosion_sema', count: 62 },     // Travelers entering Dipylon Gate (V9!)
    { id: 'acharnian_road', count: 28 },
    { id: 'itonian_road', count: 24 },
  ];
  for (const wr of walkerRoads) {
    const r = ANCIENT_ROADS.find((x) => x.id === wr.id);
    if (!r) continue;
    const pre = precomputeRoad(r);
    for (let i = 0; i < wr.count; i++) {
      const u = (i + 0.15 + rnd() * 0.70) / wr.count;
      // Striding maiden (9), standing youth (7), father w/ child (6), veiled woman (8) shine on roads!
      const archIdx = CIVILIAN_STANDING[i % CIVILIAN_STANDING.length];
      standingAgents.push({
        kind: 'walker',
        archIdx,
        pre,
        u,
        dir: i % 2 === 0 ? 1 : -1,
        speed: (1.02 + rnd() * 0.55) / Math.max(pre.total, 1),
        laneOffset: (rnd() - 0.5) * (r.width * 0.62),
        phase: rnd() * Math.PI * 2,
        scale: 0.93 + rnd() * 0.14,
        strideAmp: 1.0,
      });
    }
  }

  // =========================================================================
  // 6. ACROPOLIS PANATHENAIC PROCESSION & SANCTUARY PILGRIMS (~155 citizens — V2!)
  // =========================================================================
  // Ordered festive Panathenaic procession marching from Propylaea toward Parthenon!
  const processionPool = [3, 8, 9, 0, 7, 6, 4, 1];
  for (let i = 0; i < 28; i++) {
    const tFrac = i / 27;
    const row = i % 2 === 0 ? -2.2 : 2.2;
    const px = -124 + tFrac * 108 + (rnd() - 0.5) * 1.4;
    const pz = -26 + tFrac * 2 + row + (rnd() - 0.5) * 1.1;
    if (!canPlaceAt(px, pz, 1.60)) continue;
    const archIdx = processionPool[i % processionPool.length];
    placedStatic.push({ x: px, z: pz, archIdx });
    standingAgents.push({
      kind: 'wander',
      archIdx,
      cx: px,
      cz: pz,
      wanderR: 0.65 + rnd() * 0.9,
      phase: rnd() * Math.PI * 2,
      speed: 0.28 + rnd() * 0.30,
      scale: 0.94 + rnd() * 0.12,
      strideAmp: 0.75,
    });
  }
  const acroZones = [
    [-115, -24, 18], [-74, -26, 18], [-48, -24, 22], [-18, -32, 22],
    [-36, -50, 14], [12, -48, 16], [-62, -6, 16],
  ];
  for (let i = 0; i < 125; i++) {
    const [cx, cz, rad] = acroZones[i % acroZones.length];
    let wx = 0, wz = 0, ok = false;
    for (let tries = 0; tries < 6; tries++) {
      const a = rnd() * Math.PI * 2;
      const d = Math.sqrt(rnd()) * rad;
      wx = cx + Math.cos(a) * d;
      wz = cz + Math.sin(a) * d;
      if (canPlaceAt(wx, wz, 1.70)) { ok = true; break; }
    }
    if (!ok) continue;
    const archIdx = pickStandingArch(nearestArchAt(wx, wz, 3.5));
    placedStatic.push({ x: wx, z: wz, archIdx });
    const isDebating = rnd() < 0.38;
    standingAgents.push({
      kind: isDebating ? 'circle' : 'wander',
      archIdx,
      x: wx,
      z: wz,
      cx: wx,
      cz: wz,
      yaw: rnd() * Math.PI * 2,
      wanderR: 0.8 + rnd() * 1.5,
      phase: rnd() * Math.PI * 2,
      speed: 0.30 + rnd() * 0.40,
      scale: 0.93 + rnd() * 0.14,
      strideAmp: isDebating ? 0.0 : 0.55,
    });
  }

  // =========================================================================
  // 7. PNYX ASSEMBLY + THEATRE OF DIONYSUS FORECOURT + DIPYLON GATE TRAVELERS (V5, V6, V9!)
  // =========================================================================
  const pnyxPool = [0, 1, 2, 6, 7];
  for (let i = 0; i < 65; i++) {
    const x = -639 + (rnd() - 0.5) * 42;
    const z = -7 + (rnd() - 0.25) * 28;
    if (!canPlaceAt(x, z, 1.50)) continue;
    const archIdx = pnyxPool[i % pnyxPool.length];
    placedStatic.push({ x, z, archIdx });
    standingAgents.push({
      kind: 'circle',
      archIdx,
      x,
      z,
      yaw: 0.42 + (rnd() - 0.5) * 0.2,
      phase: rnd() * Math.PI * 2,
      scale: 0.91 + rnd() * 0.14,
      strideAmp: 0.0,
    });
  }
  for (let i = 0; i < 52; i++) {
    const a = rnd() * Math.PI * 2;
    const d = 10 + rnd() * 34;
    const cx = 95 + Math.cos(a) * d;
    const cz = 135 + Math.sin(a) * d * 0.7;
    if (!canPlaceAt(cx, cz, 1.60)) continue;
    const archIdx = pickStandingArch(-1);
    placedStatic.push({ x: cx, z: cz, archIdx });
    standingAgents.push({
      kind: 'wander',
      archIdx,
      cx,
      cz,
      wanderR: 1.0 + rnd() * 1.8,
      phase: rnd() * Math.PI * 2,
      speed: 0.35 + rnd() * 0.45,
      scale: 0.92 + rnd() * 0.14,
      strideAmp: 0.55,
    });
  }
  // Travelers & merchants approaching Dipylon Gate & Sacred Gate (V9!)
  for (let i = 0; i < 45; i++) {
    const cx = -705 + (rnd() - 0.5) * 78;
    const cz = -805 + (rnd() - 0.5) * 78;
    if (!canPlaceAt(cx, cz, 1.60)) continue;
    const archIdx = pickStandingArch(-1);
    placedStatic.push({ x: cx, z: cz, archIdx });
    standingAgents.push({
      kind: 'wander',
      archIdx,
      cx,
      cz,
      wanderR: 1.2 + rnd() * 2.2,
      phase: rnd() * Math.PI * 2,
      speed: 0.40 + rnd() * 0.45,
      scale: 0.92 + rnd() * 0.14,
      strideAmp: 0.65,
    });
  }

  // =========================================================================
  // 8. SEATED CITIZENS (~195 across ALL 4 seated archetypes: 10..13!)
  //    Stoa benches (V4), Acropolis benches (V2), Pnyx (V5), Theatre of Dionysus (V6)!
  // =========================================================================
  const SEATED_POOL = [10, 11, 12, 13];
  const benchSeats = [
    [-389, -492, 1.75], [-387, -484, 1.75], [-385, -476, 1.75], [-383, -468, 1.75],
    [-374, -502, 1.92], [-371, -511, 1.92],
    [-356, -478, 0.45], [-340, -460, -2.4],
    [-102, -20, 0.12], [-82, -22, 0.15], [-64, -24, 0.08], [-46, -24, 0.06],
    [-62, -44, -0.15], [-38, -46, -0.12],
  ];
  let seatSeq = 0;
  for (const [bx, bz, bry] of benchSeats) {
    const rx = Math.cos(bry), rz = -Math.sin(bry);
    for (const off of [-0.68, 0.64]) {
      if (rnd() < 0.20) continue;
      const sx = bx + rx * off, sz = bz + rz * off;
      // Keep View 4 bottom camera edge (-348, -478) free of half-cropped foreground figures!
      if (Math.hypot(sx + 348.0, sz + 478.0) < 9.5) continue;
      seatedAgents.push({
        archIdx: SEATED_POOL[seatSeq++ % SEATED_POOL.length],
        x: sx,
        z: sz,
        yaw: bry + (rnd() - 0.5) * 0.18,
        phase: rnd() * Math.PI * 2,
        scale: 0.94 + rnd() * 0.10,
      });
    }
  }
  for (let i = 0; i < 75; i++) {
    seatedAgents.push({
      archIdx: i % 5 === 0 ? 13 : 10,
      x: -639 + (rnd() - 0.5) * 38,
      z: -5 + (rnd() - 0.3) * 24,
      yaw: 0.42 + (rnd() - 0.5) * 0.15,
      phase: rnd() * Math.PI * 2,
      scale: 0.92 + rnd() * 0.12,
    });
  }
  // Theatre of Dionysus spectators across all 4 seated archetypes (V6!)
  for (let i = 0; i < 72; i++) {
    const ang = -Math.PI * 0.82 + rnd() * Math.PI * 0.64;
    const r = 17 + rnd() * 19;
    const x = 92 + Math.cos(ang) * r;
    const z = 100 + Math.sin(ang) * r;
    seatedAgents.push({
      archIdx: SEATED_POOL[i % SEATED_POOL.length],
      x,
      z,
      yaw: Math.atan2(92 - x, 108 - z),
      phase: rnd() * Math.PI * 2,
      scale: 0.92 + rnd() * 0.10,
    });
  }

  // Bucket agents by archetype index (0..9 standing, 10..13 seated) -> EXACTLY 14 WebGPU InstancedMesh draw calls!
  const buckets = Array.from({ length: CITIZEN_ARCHETYPES.length }, () => []);
  for (const a of standingAgents) buckets[a.archIdx].push(a);
  for (const s of seatedAgents) buckets[s.archIdx].push(s);

  const tmpCol = new THREE.Color();
  const dummy = new THREE.Object3D();
  const archetypeMeshes = [];

  for (let ai = 0; ai < CITIZEN_ARCHETYPES.length; ai++) {
    const spec = CITIZEN_ARCHETYPES[ai];
    const list = buckets[ai];
    const count = Math.max(1, list.length);

    const motionArr = new Float32Array(count * 2);
    const chitonArr = new Float32Array(count * 3);
    const himationArr = new Float32Array(count * 3);
    const skinArr = new Float32Array(count * 3);
    const hairArr = new Float32Array(count * 3);

    const hairPal = spec.elder ? HAIR_PALETTE_ELDER : HAIR_PALETTE_YOUNG;

    for (let k = 0; k < list.length; k++) {
      const ag = list[k];
      motionArr[k * 2] = spec.seated ? 0.0 : ag.strideAmp;
      motionArr[k * 2 + 1] = ag.phase;

      if (spec.role === 'hoplite') {
        // Athenian hoplites wear crimson/indigo battle tunics under gleaming bronze armor
        tmpCol.setHex(k % 3 === 0 ? 0x2c4a6e : 0x8a2c22);
        chitonArr[k * 3] = tmpCol.r; chitonArr[k * 3 + 1] = tmpCol.g; chitonArr[k * 3 + 2] = tmpCol.b;
        tmpCol.setHex(0x7c2620);
        himationArr[k * 3] = tmpCol.r; himationArr[k * 3 + 1] = tmpCol.g; himationArr[k * 3 + 2] = tmpCol.b;
      } else {
        const cIdx = (k + ai + Math.floor(rnd() * 3)) % CHITON_PALETTE.length;
        const hIdx = (k * 3 + ai * 2 + Math.floor(rnd() * 3)) % HIMATION_PALETTE.length;

        tmpCol.setHex(CHITON_PALETTE[cIdx]);
        chitonArr[k * 3] = tmpCol.r; chitonArr[k * 3 + 1] = tmpCol.g; chitonArr[k * 3 + 2] = tmpCol.b;

        tmpCol.setHex(HIMATION_PALETTE[hIdx]);
        himationArr[k * 3] = tmpCol.r; himationArr[k * 3 + 1] = tmpCol.g; himationArr[k * 3 + 2] = tmpCol.b;
      }

      tmpCol.setHex(SKIN_PALETTE[Math.floor(rnd() * SKIN_PALETTE.length)]);
      skinArr[k * 3] = tmpCol.r; skinArr[k * 3 + 1] = tmpCol.g; skinArr[k * 3 + 2] = tmpCol.b;

      tmpCol.setHex(hairPal[Math.floor(rnd() * hairPal.length)]);
      hairArr[k * 3] = tmpCol.r; hairArr[k * 3 + 1] = tmpCol.g; hairArr[k * 3 + 2] = tmpCol.b;
    }

    const mat = createSculptedCitizenMaterial({
      spec,
      motionNode: instancedBufferAttribute(new THREE.InstancedBufferAttribute(motionArr, 2)),
      chitonColorNode: instancedBufferAttribute(new THREE.InstancedBufferAttribute(chitonArr, 3)),
      himationColorNode: instancedBufferAttribute(new THREE.InstancedBufferAttribute(himationArr, 3)),
      skinColorNode: instancedBufferAttribute(new THREE.InstancedBufferAttribute(skinArr, 3)),
      hairColorNode: instancedBufferAttribute(new THREE.InstancedBufferAttribute(hairArr, 3)),
    });

    const fallbackGeo = buildFallbackCitizenGeo(spec.seated);
    const im = new THREE.InstancedMesh(fallbackGeo, mat, count);
    im.name = `citizens:${spec.id}`;
    im.castShadow = spec.castShadow;
    im.userData.castShadow = spec.castShadow;
    im.receiveShadow = true;
    im.frustumCulled = false;

    if (spec.seated) {
      for (let k = 0; k < list.length; k++) {
        const s = list[k];
        const sy = walkableHeightAt(s.x, s.z);
        dummy.position.set(s.x, sy, s.z);
        dummy.rotation.set(0, s.yaw, 0);
        dummy.scale.setScalar(s.scale);
        dummy.updateMatrix();
        im.setMatrixAt(k, dummy.matrix);
      }
      im.instanceMatrix.needsUpdate = true;
    }

    group.add(im);
    archetypeMeshes.push({ spec, list, im });

    // Async upgrade to real Public Domain SMK Royal Cast Collection 3D museum scan!
    loadCitizenScanGeometry(spec.url).then((scanGeo) => {
      if (!scanGeo) return;
      im.geometry = scanGeo;
    });
  }

  // Dynamic position & natural walking stride update for all 10 standing archetypes (0..9)
  // Includes real-time soft repulsion in View 4 Agora foreground & stall-footprint exclusion!
  const updateCrowds = (t) => {
    const agoraPos = [];
    for (let ai = 0; ai < STANDING_COUNT; ai++) {
      const { list, im } = archetypeMeshes[ai];
      for (let k = 0; k < list.length; k++) {
        const a = list[k];
        let x, z, yaw, dip = 0, roll = 0;
        if (a.kind === 'walker') {
          let u = (a.u + t * a.speed * a.dir) % 1;
          if (u < 0) u += 1;
          const p = samplePolyline(a.pre.road.pts, a.pre.cum, a.pre.total, u);
          x = p.x - p.tz * a.laneOffset;
          z = p.z + p.tx * a.laneOffset;
          yaw = Math.atan2(p.tx * a.dir, p.tz * a.dir);
          const sVal = Math.sin(t * 5.2 + a.phase);
          dip = Math.abs(sVal) * 0.007;
          roll = sVal * 0.018;
        } else if (a.kind === 'wander') {
          const ang = t * a.speed + a.phase;
          x = a.cx + Math.cos(ang) * a.wanderR;
          z = a.cz + Math.sin(ang * 0.8) * a.wanderR;
          const vx = -Math.sin(ang) * a.wanderR * a.speed;
          const vz = Math.cos(ang * 0.8) * 0.8 * a.wanderR * a.speed;
          yaw = Math.atan2(vx, vz);
          const sVal = Math.sin(t * 4.4 + a.phase);
          dip = Math.abs(sVal) * 0.006;
          roll = sVal * 0.014;
        } else if (a.kind === 'guard') {
          x = a.x;
          z = a.z;
          yaw = a.yaw + Math.sin(t * 0.55 + a.phase) * 0.04;
          dip = 0;
          roll = 0;
        } else {
          x = a.x;
          z = a.z;
          yaw = a.yaw + Math.sin(t * 0.85 + a.phase) * 0.14;
          dip = 0;
          roll = Math.sin(t * 1.1 + a.phase) * 0.008;
        }

        // Strict exclusion zones: Athena Promachos (-92, -32), Altar of 12 Gods (-348.6, -468.1),
        // Agora Zeus pedestal (-384.0, -484.0), and Agora Wellhead (-367.5, -478.0)!
        const pdx = x + 92, pdz = z + 32;
        const pDist = Math.hypot(pdx, pdz);
        if (pDist < 7.6) {
          const inv = 7.8 / Math.max(pDist, 0.01);
          x = -92 + pdx * inv;
          z = -32 + pdz * inv;
        }
        const adx = x + 348.6, adz = z + 468.1;
        const aDist = Math.hypot(adx, adz);
        if (aDist < 7.6) {
          const inv = 7.8 / Math.max(aDist, 0.01);
          x = -348.6 + adx * inv;
          z = -468.1 + adz * inv;
        }
        const zdx = x + 384.0, zdz = z + 484.0;
        const zDist = Math.hypot(zdx, zdz);
        if (zDist < 3.6) {
          const inv = 3.8 / Math.max(zDist, 0.01);
          x = -384.0 + zdx * inv;
          z = -484.0 + zdz * inv;
        }
        // Keep strictly clear of Agora Hero Flower Stall (-366.2, -477.2) & Central Flower Stall (-352.0, -438.0)!
        const fs1dx = x + 366.2, fs1dz = z + 477.2;
        const fs1Dist = Math.hypot(fs1dx, fs1dz);
        if (fs1Dist < 3.10) {
          const inv = 3.25 / Math.max(fs1Dist, 0.01);
          x = -366.2 + fs1dx * inv;
          z = -477.2 + fs1dz * inv;
        }
        const fs2dx = x + 352.0, fs2dz = z + 438.0;
        const fs2Dist = Math.hypot(fs2dx, fs2dz);
        if (fs2Dist < 3.10) {
          const inv = 3.25 / Math.max(fs2Dist, 0.01);
          x = -352.0 + fs2dx * inv;
          z = -438.0 + fs2dz * inv;
        }
        // Keep strictly clear of Agora Krene Fountain House (-368.5, -488.5) & Theatre Krene Fountain (126.0, 154.0)!
        const kdx = x + 368.5, kdz = z + 488.5;
        const kDist = Math.hypot(kdx, kdz);
        if (kDist < 4.7) {
          const inv = 4.9 / Math.max(kDist, 0.01);
          x = -368.5 + kdx * inv;
          z = -488.5 + kdz * inv;
        }
        const ktDx = x - 126.0, ktDz = z - 154.0;
        const ktDist = Math.hypot(ktDx, ktDz);
        if (ktDist < 4.5) {
          const inv = 4.7 / Math.max(ktDist, 0.01);
          x = 126.0 + ktDx * inv;
          z = 154.0 + ktDz * inv;
        }
        // Keep View 4 camera lens (-348, -478) clear of foreground/bottom-edge photobombers!
        const c4dx = x + 348.0, c4dz = z + 478.0;
        const c4Dist = Math.hypot(c4dx, c4dz);
        if (c4Dist < 7.6) {
          const inv = 7.9 / Math.max(c4Dist, 0.01);
          x = -348.0 + c4dx * inv;
          z = -478.0 + c4dz * inv;
        }

        // Enforce >= 1.48m separation inside View 4 Agora hero precinct so no two citizens ever overlap!
        if (x > -405 && x < -325 && z > -525 && z < -435) {
          for (let j = 0; j < agoraPos.length; j++) {
            const dx = x - agoraPos[j][0];
            const dz = z - agoraPos[j][1];
            const d = Math.hypot(dx, dz);
            if (d < 1.48) {
              const push = (1.52 - d) / Math.max(d, 0.01);
              x += dx * push;
              z += dz * push;
            }
          }
          agoraPos.push([x, z]);
        }

        // Ground sandaled feet cleanly ON actual paved roads, flagstones, courts & terraces (ZERO buried feet!)
        let y;
        if (a._cachedY !== undefined && Math.abs(x - a._cachedX) < 0.55 && Math.abs(z - a._cachedZ) < 0.55) {
          y = a._cachedY;
        } else {
          y = walkableHeightAt(x, z);
          a._cachedX = x;
          a._cachedZ = z;
          a._cachedY = y;
        }
        dummy.position.set(x, y + dip, z);
        dummy.rotation.set(0, yaw, roll);
        dummy.scale.setScalar(a.scale);
        dummy.updateMatrix();
        im.setMatrixAt(k, dummy.matrix);
      }
      im.instanceMatrix.needsUpdate = true;
    }
  };

  updateCrowds(0);
  if (engine) engine.onUpdate((t) => updateCrowds(t));

  let liftedCount = 0;
  let maxLift = 0;
  for (let ai = 0; ai < STANDING_COUNT; ai++) {
    for (const a of archetypeMeshes[ai].list) {
      if (a._cachedY !== undefined) {
        const lift = a._cachedY - heightAt(a._cachedX, a._cachedZ);
        if (lift > 0.03) liftedCount++;
        if (lift > maxLift) maxLift = lift;
      }
    }
  }
  const totalCitizens = standingAgents.length + seatedAgents.length;
  console.log(
    `[living] populated ${totalCitizens} museum-sculpted Classical Athenian citizens ` +
    `(${standingAgents.length} standing/walking + ${seatedAgents.length} seated, 14 WebGPU InstancedMesh draw calls; ` +
    `walkable-surface raycast over ${candidateCount} meshes lifted ${liftedCount} citizens onto paved stone, maxLift=+${maxLift.toFixed(2)}m).`
  );
  return { group, citizenCount: totalCitizens };
}
