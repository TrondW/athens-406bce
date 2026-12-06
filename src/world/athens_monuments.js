// Georeferenced Summer 406 BCE Class I Monuments & Mediterranean Flora Builder
// Combines athenaion's parametric src/arch/* orders/temples with custom Classical Attic builders
// (Erechtheion, Propylaea, Athena Promachos, Stoas, 5th-c. Timber Theatre of Dionysus, Odeion of Pericles,
// Pnyx Phase I, Unfinished Peisistratid Olympieion) placed at verified OSM/ASCSA/YSMA ENU coordinates.
import * as THREE from 'three/webgpu';
import {
  color as tslColor, vec2, vec3, float, positionWorld, time,
  mix, smoothstep, clamp, sin, cos, mx_noise_float,
} from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { peripteralTemple, prostyleTemple, columnAxes } from '../arch/temple.js';
import { columnGeometry, columnInfo } from '../arch/orders.js';
import { marbleMaterial } from '../materials/marble.js';
import { getPbrSet } from '../materials/pbr_textures.js';
import { bronzeMaterial, goldMaterial, patinaBronzeMaterial } from '../materials/metal.js';
import { drawBanner } from '../props/bannerArt.js';
import { heightAt, slopeAt, isWater } from './athens_heightfield.js';
import { buildAtticaFlora } from './athens_flora.js';
import { getSculptedFigureGeometry, getSculptedCaryatidMaterial, registerCaryatidMesh } from './athens_sculptures.js';
import { MONUMENTS_406BCE } from '../data/monuments_406bce.js';
import { bearingToRotY } from '../geo/enu.js';
import { mulberry32 } from '../core/rng.js';
import { isInsideThemistocleanWall } from '../city/athens_master_plan.js';

/** Monumental terracotta roof material — rich sun-baked Mediterranean terracotta (contrasts crisply with Pentelic marble!). */
function monumentTiledRoofMaterial(tintHex = null) {
  return marbleMaterial({ variant: 'terracotta', tint: tintHex ?? 0xc87d55 });
}

function addBox(parent, w, h, d, x, y, z, mat, castShadow = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = castShadow;
  if (!castShadow) m.userData.castShadow = false;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/** Disable shadow casting on a mesh or entire distant/ornamental subtree (honored by webgpu_engine.js addWorld). */
function disableShadowCast(obj) {
  obj.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = false;
      o.userData.castShadow = false;
    }
  });
}

/** Disable shadow casting on small gilded/ornamental temple sub-meshes (`:gold`, `:gilt`) while keeping marble/columns casting full shadows. */
function disableTempleGoldShadows(grp) {
  grp.traverse((o) => {
    if (o.isMesh && (o.name.includes(':gold') || o.name.includes('gilt') || o.material?.name?.includes('gold'))) {
      o.castShadow = false;
      o.userData.castShadow = false;
    }
  });
}

/** Place a building with a deep stone foundation plinth so it seats cleanly on sloped real DEM terrain.
 *  When `footprint = { W, L, maxLift }` is given, samples all 4 rotated corners + 4 facade midpoints
 *  so ZERO monument portals, doors, or wings are ever partially occluded by rising uphill terrain. */
function makeSiteGroup(name, [x, z], bearingDeg, padY = 0, footprint = null) {
  const g = new THREE.Group();
  g.name = name;
  const rotY = bearingToRotY(bearingDeg);
  const hC = heightAt(x, z);
  let y = hC + padY;
  if (footprint && footprint.W > 0 && footprint.L > 0) {
    const c = Math.cos(rotY);
    const s = Math.sin(rotY);
    const maxLift = footprint.maxLift ?? 2.6;
    let hMax = hC;
    for (const sx of [-0.5, 0, 0.5]) {
      for (const sz of [-0.5, 0, 0.5]) {
        const lx = sx * footprint.W;
        const lz = sz * footprint.L;
        const wx = x + lx * c + lz * s;
        const wz = z - lx * s + lz * c;
        const h = heightAt(wx, wz);
        if (h > hMax) hMax = h;
      }
    }
    const clearY = Math.min(hMax + 0.16, hC + padY + maxLift);
    if (clearY > y) y = clearY;
  }
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  return g;
}

/** Add a stepped battered stone foundation podium with chamfered coping apron & weathered scree skirt into sloped terrain. */
function addFoundationPodium(parent, W, L, depthBelow = 8.0, topY = 0, mat = null) {
  const m = mat || marbleMaterial({ variant: 'poros' });
  const trimMat = marbleMaterial({ variant: 'pentelic', tint: 0xdccdb3 });
  const screeMat = marbleMaterial({ variant: 'poros', tint: 0xbcae96 });

  // Main upper podium block + battered lower footing tier (eliminates raw vertical box slicing into dirt!)
  const upperH = Math.min(depthBelow * 0.42, 3.2);
  const lowerH = Math.max(1.5, depthBelow - upperH);
  addBox(parent, W + 2.2, upperH, L + 2.2, 0, topY - upperH * 0.5, 0, m, true);
  addBox(parent, W + 3.4, lowerH, L + 3.4, 0, topY - upperH - lowerH * 0.5, 0, m, false);

  // Projecting chamfered water-table coping ledges at topY & batter transition (0 shadow cost, breaks sharp CG edges!)
  const copingGeos = [
    makeBoxGeo(W + 2.68, 0.24, L + 2.68, 0, topY - 0.10, 0),
    makeBoxGeo(W + 2.92, 0.14, L + 2.92, 0, topY - 0.28, 0),
    makeBoxGeo(W + 3.72, 0.26, L + 3.72, 0, topY - upperH + 0.08, 0),
  ];
  const copingMesh = mergeToMesh(copingGeos, trimMat, { castShadow: false, receiveShadow: true, name: 'podium:chamfered-coping' });
  if (copingMesh) parent.add(copingMesh);

  // Tumbled limestone scree/boulder apron tucked naturally around the podium perimeter (0 shadow cost!)
  const screeGeos = [];
  const perimStep = Math.max(3.6, Math.min(6.5, (W + L) * 0.08));
  const halfW = W * 0.5 + 1.55;
  const halfL = L * 0.5 + 1.55;
  const seedBase = Math.abs(Math.round(W * 13 + L * 29)) + 17;
  const rnd = mulberry32(seedBase);
  const pushRock = (rx, ry, rz, s) => {
    const g = new THREE.DodecahedronGeometry(s, 0);
    g.scale(1.25 + rnd() * 0.55, 0.52 + rnd() * 0.34, 1.05 + rnd() * 0.55);
    g.rotateY(rnd() * Math.PI * 2);
    g.rotateX((rnd() - 0.5) * 0.28);
    g.translate(rx, ry, rz);
    screeGeos.push(g);
  };
  for (let x = -halfW; x <= halfW; x += perimStep) {
    for (const sz of [-1, 1]) {
      const jitter = (rnd() - 0.5) * 0.9;
      pushRock(x + jitter, topY - upperH + 0.15 + (rnd() - 0.5) * 0.35, sz * (halfL + 0.25 + rnd() * 0.55), 0.52 + rnd() * 0.42);
    }
  }
  for (let z = -halfL + perimStep; z <= halfL - perimStep; z += perimStep) {
    for (const sx of [-1, 1]) {
      const jitter = (rnd() - 0.5) * 0.9;
      pushRock(sx * (halfW + 0.25 + rnd() * 0.55), topY - upperH + 0.15 + (rnd() - 0.5) * 0.35, z + jitter, 0.52 + rnd() * 0.42);
    }
  }
  const screeMesh = mergeToMesh(screeGeos, screeMat, { castShadow: false, receiveShadow: true, name: 'podium:scree-apron' });
  if (screeMesh) parent.add(screeMesh);
}

/** Add a crisp 3-step classical crepidoma with chamfered overhanging step-nosing moldings rising up to topY. */
function addSteppedCrepidoma(parent, W, L, topY = 0.0, steps = 3, stepH = 0.28, tread = 0.38, mat = null) {
  const m = mat || marbleMaterial({ variant: 'pentelic' });
  const stepGeos = [];
  for (let i = 0; i < steps; i++) {
    const k = steps - 1 - i;
    const sw = W + k * tread * 2;
    const sl = L + k * tread * 2;
    const y = topY - (steps - 0.5 - i) * stepH;
    // Recessed riser + slightly overhanging chamfered tread lip (catches golden grazing sunlight like ac_landmarks_01.jpg!)
    stepGeos.push(makeBoxGeo(sw - 0.06, stepH * 0.72, sl - 0.06, 0, y - stepH * 0.14, 0));
    stepGeos.push(makeBoxGeo(sw + 0.06, stepH * 0.28, sl + 0.06, 0, y + stepH * 0.36, 0));
  }
  const mesh = mergeToMesh(stepGeos, m, { castShadow: true, receiveShadow: true, name: 'monument:stepped-crepidoma' });
  if (mesh) parent.add(mesh);
}

/** Merge an array of BufferGeometries into a single draw-call Mesh (normalizing attributes safely). */
function mergeToMesh(geos, mat, { castShadow = false, receiveShadow = true, name = '' } = {}) {
  const clean = [];
  for (const raw of geos) {
    if (!raw) continue;
    const g = raw.index ? raw.toNonIndexed() : raw.clone();
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) {
      const n = g.attributes.position.count;
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    }
    for (const k of Object.keys(g.attributes)) {
      if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
    }
    clean.push(g);
  }
  if (!clean.length) return null;
  const merged = clean.length === 1 ? clean[0] : mergeGeometries(clean, false);
  for (const g of clean) if (g !== merged) g.dispose();
  if (!merged) return null;
  merged.computeBoundingSphere();
  const mesh = new THREE.Mesh(merged, mat);
  mesh.castShadow = castShadow;
  if (!castShadow) mesh.userData.castShadow = false;
  mesh.receiveShadow = receiveShadow;
  if (name) mesh.name = name;
  return mesh;
}

/** Create a translated/rotated BoxGeometry helper for batch merging. */
function makeBoxGeo(w, h, d, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  if (rz) g.rotateZ(rz);
  if (x || y || z) g.translate(x, y, z);
  return g;
}

/** Build a classical triangular/chamfered imbrex cover-tile rib geometry along +X of length `len`. */
function makeImbrexRibGeo(len, width = 0.14, height = 0.11) {
  const hw = width * 0.5;
  const tw = width * 0.24;
  const sh = new THREE.Shape();
  sh.moveTo(-hw, 0);
  sh.lineTo(-tw, height);
  sh.lineTo(tw, height);
  sh.lineTo(hw, 0);
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false });
  geo.translate(0, 0, -len * 0.5);
  // Rotate so length runs along X, width along Z, height along +Y
  geo.rotateY(Math.PI * 0.5);
  return geo;
}

/** Build a sculpted Classical Attic terracotta palmette antefix geometry (upright shield w/ pointed crown). */
function makeAntefixGeo(w = 0.19, h = 0.28, depth = 0.10) {
  const hw = w * 0.5;
  const sh = new THREE.Shape();
  sh.moveTo(-hw, 0);
  sh.lineTo(-hw * 0.96, h * 0.52);
  sh.lineTo(-hw * 0.58, h * 0.84);
  sh.lineTo(0, h);
  sh.lineTo(hw * 0.58, h * 0.84);
  sh.lineTo(hw * 0.96, h * 0.52);
  sh.lineTo(hw, 0);
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false });
  geo.translate(0, 0, -depth * 0.5);
  return geo;
}

/** Build a carved palmette acroterion (plinth + rising fan palmette) for gable peaks & corners. */
function makeAcroterionGeos(x, y, z, scale = 1.0, rotY = 0) {
  const out = [];
  const plinth = makeBoxGeo(0.46 * scale, 0.22 * scale, 0.34 * scale, 0, 0.11 * scale, 0);
  const fan = makeAntefixGeo(0.54 * scale, 0.78 * scale, 0.14 * scale);
  fan.translate(0, 0.20 * scale, 0);
  for (const g of [plinth, fan]) {
    if (rotY) g.rotateY(rotY);
    g.translate(x, y, z);
    out.push(g);
  }
  return out;
}

/**
 * REAL 3D CORRUGATED CLASSICAL GREEK GABLED ROOF GENERATOR (`add3DTiledRoof`).
 * Generates:
 *  - Base tiled slope shell with crisp meter-accurate UVs (~0.55m tile pitch)
 *  - Actual 3D raised `imbrex` cover-tile ridge ribs every ~0.85m along both slopes
 *  - Actual 3D sculpted terracotta palmette `antefixes` at the foot of every `imbrex` rib
 *  - Raised segmented semicircular/chamfered ridge cap tiles (`kalypteres`) + carved acroteria
 *  - Projecting dark timber rafter tails (`mutules`/`rafters`) & deep recessed dark soffit eaves
 *  - Stone gable tympana & double-stepped projecting raking geison/sima cornices
 * Keeps `castShadow = false` on small antefix/rib/rafter trim meshes for >= 35-50 FPS!
 */
function add3DTiledRoof(parent, W, L, baseY, ridgeH, roofMat, stoneMat, {
  axis = 'Z',
  overhang = 0.58,
  antefixes = true,
  acroteria = true,
  ribPitch = 1.18,
  darkRoofMat = null,
  timberMat = null,
} = {}) {
  const span = axis === 'Z' ? W : L;
  const run = axis === 'Z' ? L : W;
  const halfSpan = span * 0.5 + overhang;
  const runTotal = run + overhang * 2;
  const slopeLen = Math.hypot(halfSpan, ridgeH);
  const slopeAng = Math.atan2(ridgeH, halfSpan);

  const grp = new THREE.Group();
  grp.position.y = baseY;
  if (axis === 'X') grp.rotation.y = Math.PI * 0.5;

  const ribMat = darkRoofMat || roofMat;
  const rafterMat = timberMat || marbleMaterial({ variant: 'timber' });
  const soffitMat = marbleMaterial({ variant: 'interior', tint: 0x3f362c });

  // 1. Base roof slope shell (two crisp planar tiled slopes + underside closing prism, meter-accurate UVs)
  const tileUVScale = 0.55; // ~0.55m classical Corinthian/Laconian tile pitch
  const slopePos = [];
  const slopeUv = [];
  const pushQuad = (a, b, c, d, uLen, vLen) => {
    slopePos.push(...a, ...b, ...c, ...a, ...c, ...d);
    slopeUv.push(0, 0, uLen, 0, uLen, vLen, 0, 0, uLen, vLen, 0, vLen);
  };
  const z0 = -runTotal * 0.5, z1 = runTotal * 0.5;
  // +X slope (outward/upward normal +X,+Y: eave at +halfSpan -> ridge at 0)
  pushQuad([halfSpan, 0, z0], [0, ridgeH, z0], [0, ridgeH, z1], [halfSpan, 0, z1], slopeLen * tileUVScale, runTotal * tileUVScale);
  // -X slope (outward/upward normal -X,+Y: eave at -halfSpan -> ridge at 0)
  pushQuad([-halfSpan, 0, z1], [0, ridgeH, z1], [0, ridgeH, z0], [-halfSpan, 0, z0], slopeLen * tileUVScale, runTotal * tileUVScale);
  // Bottom closing slab (outward normal -Y) so grazing camera angles never see hollow underside
  pushQuad([-halfSpan, 0, z0], [halfSpan, 0, z0], [halfSpan, 0, z1], [-halfSpan, 0, z1], span * tileUVScale, runTotal * tileUVScale);

  const slopeGeo = new THREE.BufferGeometry();
  slopeGeo.setAttribute('position', new THREE.Float32BufferAttribute(slopePos, 3));
  slopeGeo.setAttribute('uv', new THREE.Float32BufferAttribute(slopeUv, 2));
  slopeGeo.computeVertexNormals();
  const slopeMesh = new THREE.Mesh(slopeGeo, roofMat);
  slopeMesh.castShadow = true;
  slopeMesh.receiveShadow = true;
  grp.add(slopeMesh);

  // 2. Actual 3D raised `imbrex` cover-tile ridge ribs + segmented ridge cap tiles (`kalypteres`)
  const clampedPitch = Math.max(0.75, Math.min(1.10, ribPitch));
  const nRibs = Math.min(64, Math.max(5, Math.round(runTotal / clampedPitch)));
  const ribGeos = [];
  const antGeos = [];
  const rafterGeos = [];

  const ribProto = makeImbrexRibGeo(slopeLen + 0.06, 0.11, 0.085);
  const antProto = makeAntefixGeo(0.18, 0.26, 0.10);

  for (let i = 0; i < nRibs; i++) {
    const az = -runTotal * 0.485 + (i / Math.max(1, nRibs - 1)) * (runTotal * 0.97);
    for (const side of [-1, 1]) {
      // 3D imbrex rib lying flush on roof slope
      const r = ribProto.clone();
      r.rotateZ(-side * slopeAng);
      r.translate(side * halfSpan * 0.5, ridgeH * 0.5 + 0.01, az);
      ribGeos.push(r);

      // 3D sculpted palmette antefix seated at the eave foot of each imbrex rib
      if (antefixes) {
        const a = antProto.clone();
        a.rotateY(side > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
        a.translate(side * (halfSpan - 0.04), 0.02, az);
        antGeos.push(a);
      }

      // Projecting dark timber rafter tail underneath the eave overhang
      if (overhang > 0.25) {
        const rLen = overhang + 0.34;
        const rf = makeBoxGeo(rLen, 0.14, 0.12, side * (span * 0.5 + overhang * 0.46), -0.11, az);
        rafterGeos.push(rf);
      }
    }
  }
  ribProto.dispose();
  antProto.dispose();

  // Raised semicircular/chamfered ridge cap tiles (`kalypteres`) along the crest
  const nRidge = Math.min(48, Math.max(4, Math.round(runTotal / 1.05)));
  const ridgeSegLen = (runTotal + 0.18) / nRidge;
  const ridgeCapProto = makeImbrexRibGeo(ridgeSegLen * 0.94, 0.38, 0.24);
  ridgeCapProto.rotateY(Math.PI * 0.5); // align length along Z
  for (let i = 0; i < nRidge; i++) {
    const rz = -runTotal * 0.5 - 0.06 + (i + 0.5) * ridgeSegLen;
    const rc = ridgeCapProto.clone();
    rc.translate(0, ridgeH + (i % 2) * 0.02, rz);
    ribGeos.push(rc);
  }
  ridgeCapProto.dispose();

  const ribsMesh = mergeToMesh(ribGeos, ribMat, { castShadow: false, receiveShadow: true, name: 'roof-imbrex-ribs' });
  if (ribsMesh) grp.add(ribsMesh);

  if (antGeos.length) {
    const antMesh = mergeToMesh(antGeos, stoneMat, { castShadow: false, receiveShadow: true, name: 'roof-antefixes' });
    if (antMesh) grp.add(antMesh);
  }

  // 3. Deep recessed dark shadowed soffit eaves + merged projecting timber rafter tails
  const soffitGeo = makeBoxGeo(span + overhang * 1.65, 0.16, run + overhang * 1.65, 0, -0.09, 0);
  const soffitMesh = mergeToMesh([soffitGeo], soffitMat, { castShadow: false, receiveShadow: true, name: 'roof-soffit' });
  if (soffitMesh) grp.add(soffitMesh);
  if (rafterGeos.length) {
    const rafterMesh = mergeToMesh(rafterGeos, rafterMat, { castShadow: false, receiveShadow: true, name: 'roof-rafters' });
    if (rafterMesh) grp.add(rafterMesh);
  }

  // 4. Stone gable tympanum, double-stepped projecting raking geison/sima cornices & carved acroteria
  const stoneGeos = [];
  const tShape = new THREE.Shape();
  tShape.moveTo(-span * 0.5, 0);
  tShape.lineTo(0, ridgeH * 0.90);
  tShape.lineTo(span * 0.5, 0);
  tShape.closePath();
  const tGeoBase = new THREE.ShapeGeometry(tShape);
  const rakeLen = Math.hypot(halfSpan + 0.16, ridgeH + 0.10);

  for (const end of [-1, 1]) {
    const zFace = end * (runTotal * 0.5 + 0.02);
    const tymp = tGeoBase.clone();
    if (end < 0) tymp.rotateY(Math.PI);
    tymp.translate(0, 0.02, zFace);
    stoneGeos.push(tymp);

    // Horizontal gable geison shelf
    stoneGeos.push(makeBoxGeo(span + overhang * 2.1, 0.22, 0.52, 0, -0.06, end * (runTotal * 0.5 + 0.08)));

    // Two-stepped raking geison + projecting sima crown beams
    for (const side of [-1, 1]) {
      const rake = makeBoxGeo(rakeLen, 0.22, 0.48, side * halfSpan * 0.5, ridgeH * 0.5 + 0.08, end * (runTotal * 0.5 + 0.08), 0, 0, -side * slopeAng);
      const sima = makeBoxGeo(rakeLen + 0.10, 0.12, 0.58, side * halfSpan * 0.5, ridgeH * 0.5 + 0.23, end * (runTotal * 0.5 + 0.13), 0, 0, -side * slopeAng);
      stoneGeos.push(rake, sima);
    }

    // Carved peak & corner acroteria
    if (acroteria) {
      const acScale = Math.max(0.65, Math.min(1.25, span / 14.0));
      stoneGeos.push(...makeAcroterionGeos(0, ridgeH + 0.22, end * (runTotal * 0.5 + 0.06), acScale, end < 0 ? Math.PI : 0));
      for (const side of [-1, 1]) {
        stoneGeos.push(...makeAcroterionGeos(side * (halfSpan + 0.02), 0.12, end * (runTotal * 0.5 + 0.04), acScale * 0.68, end < 0 ? Math.PI : 0));
      }
    }
  }
  tGeoBase.dispose();
  const stoneMesh = mergeToMesh(stoneGeos, stoneMat, { castShadow: true, receiveShadow: true, name: 'roof-pediment-cornices' });
  if (stoneMesh) grp.add(stoneMesh);

  parent.add(grp);
  return grp;
}

/** Alias preserving legacy call signature -> now builds full 3D corrugated tiled roofs everywhere! */
function addGabledRoof(parent, W, L, baseY, ridgeH, roofMat, stoneMat, opts = {}) {
  return add3DTiledRoof(parent, W, L, baseY, ridgeH, roofMat, stoneMat, opts);
}

/**
 * REAL 3D CORRUGATED PYRAMIDAL TILED ROOF GENERATOR (`add3DPyramidalTiledRoof`) for the Odeion of Pericles!
 * Splits ribs cleanly at `midFrac` (mid-roof collar) so upper-tier ribs NEVER crowd or z-fight/moire!
 */
function add3DPyramidalTiledRoof(parent, W, L, eaveY, pyrH, roofMat, stoneMat, {
  overhang = 1.0,
  ribPitch = 1.25,
  antefixes = true,
  darkRoofMat = null,
  timberMat = null,
  stopFrac = 0.90,
  midFrac = 0.0,
} = {}) {
  const halfW = W * 0.5 + overhang;
  const halfL = L * 0.5 + overhang;
  const grp = new THREE.Group();
  grp.position.y = eaveY;

  const ribMat = darkRoofMat || roofMat;
  const rafterMat = timberMat || marbleMaterial({ variant: 'timber' });
  const soffitMat = marbleMaterial({ variant: 'interior', tint: 0x3b3329 });

  // 1. Base 4-sided pyramidal tiled shell with crisp meter-accurate UVs
  const pyrGeo = buildTiledPyramidRoofGeo(halfW, halfL, pyrH, 0.55);
  const pyrMesh = new THREE.Mesh(pyrGeo, roofMat);
  pyrMesh.castShadow = true;
  pyrMesh.receiveShadow = true;
  grp.add(pyrMesh);

  // 2. 3D raised imbrex ribs running up all 4 faces + 4 corner hip-ridge beams + 3D antefixes + rafter tails
  const ribGeos = [];
  const antGeos = [];
  const rafterGeos = [];
  const antProto = makeAntefixGeo(0.22, 0.32, 0.12);
  const tmpM = new THREE.Matrix4();
  const tmpQ = new THREE.Quaternion();
  const upVec = new THREE.Vector3(0, 1, 0);

  const addRibSegment = (p0, p1, w, h, lift = 0.06) => {
    const len = p0.distanceTo(p1);
    if (len < 0.4) return;
    const mid = p0.clone().add(p1).multiplyScalar(0.5);
    const g = new THREE.BoxGeometry(w, h, len);
    tmpM.lookAt(p0, p1, upVec);
    tmpQ.setFromRotationMatrix(tmpM);
    g.applyQuaternion(tmpQ);
    g.translate(mid.x, mid.y + h * 0.45 + lift, mid.z);
    ribGeos.push(g);
  };

  const lowerStop = midFrac > 0.1 ? midFrac - 0.01 : stopFrac;

  // Front/Back faces (±Z) — lower tier (eave -> midFrac or stopFrac)
  const nX = Math.min(48, Math.max(6, Math.round((halfW * 2) / ribPitch)));
  for (const sz of [-1, 1]) {
    for (let i = 1; i < nX - 1; i++) {
      const t = i / (nX - 1);
      const x0 = -halfW + t * (halfW * 2);
      const z0 = sz * halfL;
      const p0 = new THREE.Vector3(x0, 0, z0);
      const p1 = new THREE.Vector3(x0 * (1 - lowerStop), pyrH * lowerStop, z0 * (1 - lowerStop));
      addRibSegment(p0, p1, 0.16, 0.13, 0.05);

      if (antefixes) {
        const a = antProto.clone();
        if (sz < 0) a.rotateY(Math.PI);
        a.translate(x0, 0.02, sz * (halfL - 0.04));
        antGeos.push(a);
      }
      if (overhang > 0.3) {
        rafterGeos.push(makeBoxGeo(0.14, 0.16, overhang + 0.45, x0, -0.14, sz * (L * 0.5 + overhang * 0.48)));
      }
    }
    // Upper tier (above mid-roof collar): sparser ribs cleanly raised off slope so ZERO moire / z-fighting!
    if (midFrac > 0.1) {
      const nUp = Math.min(18, Math.max(5, Math.round((halfW * 2 * (1 - midFrac)) / (ribPitch * 1.15))));
      const uStart = midFrac + 0.03;
      for (let i = 1; i < nUp - 1; i++) {
        const t = i / (nUp - 1);
        const xBase = -halfW + t * (halfW * 2);
        const zBase = sz * halfL;
        const p0 = new THREE.Vector3(xBase * (1 - uStart), pyrH * uStart, zBase * (1 - uStart));
        const p1 = new THREE.Vector3(xBase * (1 - stopFrac), pyrH * stopFrac, zBase * (1 - stopFrac));
        addRibSegment(p0, p1, 0.14, 0.12, 0.08);
      }
    }
  }

  // Left/Right faces (±X) — lower tier + clean sparse upper tier
  const nZ = Math.min(48, Math.max(6, Math.round((halfL * 2) / ribPitch)));
  for (const sx of [-1, 1]) {
    for (let i = 1; i < nZ - 1; i++) {
      const t = i / (nZ - 1);
      const z0 = -halfL + t * (halfL * 2);
      const x0 = sx * halfW;
      const p0 = new THREE.Vector3(x0, 0, z0);
      const p1 = new THREE.Vector3(x0 * (1 - lowerStop), pyrH * lowerStop, z0 * (1 - lowerStop));
      addRibSegment(p0, p1, 0.16, 0.13, 0.05);

      if (antefixes) {
        const a = antProto.clone();
        a.rotateY(sx > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
        a.translate(sx * (halfW - 0.04), 0.02, z0);
        antGeos.push(a);
      }
      if (overhang > 0.3) {
        rafterGeos.push(makeBoxGeo(overhang + 0.45, 0.16, 0.14, sx * (W * 0.5 + overhang * 0.48), -0.14, z0));
      }
    }
    if (midFrac > 0.1) {
      const nUp = Math.min(18, Math.max(5, Math.round((halfL * 2 * (1 - midFrac)) / (ribPitch * 1.15))));
      const uStart = midFrac + 0.03;
      for (let i = 1; i < nUp - 1; i++) {
        const t = i / (nUp - 1);
        const zBase = -halfL + t * (halfL * 2);
        const xBase = sx * halfW;
        const p0 = new THREE.Vector3(xBase * (1 - uStart), pyrH * uStart, zBase * (1 - uStart));
        const p1 = new THREE.Vector3(xBase * (1 - stopFrac), pyrH * stopFrac, zBase * (1 - stopFrac));
        addRibSegment(p0, p1, 0.14, 0.12, 0.08);
      }
    }
  }
  antProto.dispose();

  // 4 Heavy corner hip-ridge cover tiles (`kalypteres`)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addRibSegment(new THREE.Vector3(sx * halfW, 0, sz * halfL), new THREE.Vector3(0, pyrH, 0), 0.68, 0.48, 0.06);
    }
  }

  // Subtle lower stepped tile-course shadow collars (skip upper tier so zero z-fighting above mid-roof collar!)
  for (const frac of (midFrac > 0.1 ? [0.22, 0.42] : [0.35])) {
    const rw = halfW * 2 * (1 - frac) + 0.32;
    const rl = halfL * 2 * (1 - frac) + 0.32;
    ribGeos.push(makeBoxGeo(rw, 0.18, rl, 0, pyrH * frac, 0));
  }

  const ribsMesh = mergeToMesh(ribGeos, ribMat, { castShadow: false, receiveShadow: true, name: 'pyramid-imbrex-ribs' });
  if (ribsMesh) grp.add(ribsMesh);
  if (antGeos.length) {
    const antMesh = mergeToMesh(antGeos, stoneMat, { castShadow: false, receiveShadow: true, name: 'pyramid-antefixes' });
    if (antMesh) grp.add(antMesh);
  }
  const soffitMesh = mergeToMesh([makeBoxGeo(W + overhang * 1.75, 0.20, L + overhang * 1.75, 0, -0.12, 0)], soffitMat, { castShadow: false, receiveShadow: true });
  if (soffitMesh) grp.add(soffitMesh);
  if (rafterGeos.length) {
    const rafterMesh = mergeToMesh(rafterGeos, rafterMat, { castShadow: false, receiveShadow: true, name: 'pyramid-rafters' });
    if (rafterMesh) grp.add(rafterMesh);
  }

  parent.add(grp);
  return grp;
}

/**
 * Add 3D architectural wall relief to eliminate flat cardboard wall planes:
 *  - Projecting stepped orthostate base course (+0.12m) with moulded cap ledge
 *  - Horizontal drafted ashlar stringcourses catching raking sunlight
 *  - Projecting geison dentil blocks under the upper cornice
 */
function addWallArchitecturalRelief(parent, W, L, H, baseY, stoneMat, trimMat, {
  orthostateH = 1.12,
  courseStep = 1.25,
  dentils = true,
  offsetX = 0,
  offsetZ = 0,
} = {}) {
  const stoneGeos = [];
  const trimGeos = [];

  // 1. Stepped orthostate base course (bottom ~1.12m stepped out +0.12m) + moulded cap ledge
  const oH = Math.min(orthostateH, H * 0.35);
  stoneGeos.push(makeBoxGeo(W + 0.24, oH, L + 0.24, offsetX, baseY + oH * 0.5, offsetZ));
  trimGeos.push(makeBoxGeo(W + 0.34, 0.14, L + 0.34, offsetX, baseY + oH + 0.05, offsetZ));

  // 2. Horizontal drafted ashlar shadow-line courses up the wall height
  for (let cy = oH + courseStep; cy < H - 0.55; cy += courseStep) {
    stoneGeos.push(makeBoxGeo(W + 0.10, 0.11, L + 0.10, offsetX, baseY + cy, offsetZ));
  }

  // 3. Upper taenia / necking band + 3D projecting dentil blocks along all 4 faces
  trimGeos.push(makeBoxGeo(W + 0.26, 0.16, L + 0.26, offsetX, baseY + H - 0.14, offsetZ));
  if (dentils) {
    const dStep = 0.58;
    const nX = Math.min(48, Math.max(4, Math.round(W / dStep)));
    const nZ = Math.min(48, Math.max(4, Math.round(L / dStep)));
    for (let i = 0; i < nX; i++) {
      const dx = offsetX - W * 0.48 + (i / Math.max(1, nX - 1)) * (W * 0.96);
      trimGeos.push(makeBoxGeo(0.16, 0.18, 0.16, dx, baseY + H - 0.02, offsetZ + L * 0.5 + 0.14));
      trimGeos.push(makeBoxGeo(0.16, 0.18, 0.16, dx, baseY + H - 0.02, offsetZ - L * 0.5 - 0.14));
    }
    for (let i = 0; i < nZ; i++) {
      const dz = offsetZ - L * 0.48 + (i / Math.max(1, nZ - 1)) * (L * 0.96);
      trimGeos.push(makeBoxGeo(0.16, 0.18, 0.16, offsetX + W * 0.5 + 0.14, baseY + H - 0.02, dz));
      trimGeos.push(makeBoxGeo(0.16, 0.18, 0.16, offsetX - W * 0.5 - 0.14, baseY + H - 0.02, dz));
    }
  }

  const sMesh = mergeToMesh(stoneGeos, stoneMat, { castShadow: false, receiveShadow: true, name: 'wall-ashlar-relief' });
  const tMesh = mergeToMesh(trimGeos, trimMat, { castShadow: false, receiveShadow: true, name: 'wall-mouldings-dentils' });
  if (sMesh) parent.add(sMesh);
  if (tMesh) parent.add(tMesh);
}

/** Build merged 3D moulded anta pilasters (stepped base plinth + recessed-panel shaft + projecting capital). */
function addMouldedAntaPilasters(parent, specs, H, baseY, trimMat) {
  const geos = [];
  for (const { x, z, w, d } of specs) {
    // Stepped Attic base plinth + torus
    geos.push(makeBoxGeo(w + 0.18, 0.22, d + 0.18, x, baseY + 0.11, z));
    geos.push(makeBoxGeo(w + 0.10, 0.14, d + 0.10, x, baseY + 0.29, z));
    // Pilaster shaft
    geos.push(makeBoxGeo(w, H - 0.68, d, x, baseY + 0.36 + (H - 0.68) * 0.5, z));
    // Moulded necking & projecting anta capital (echinus + abacus)
    geos.push(makeBoxGeo(w + 0.12, 0.14, d + 0.12, x, baseY + H - 0.26, z));
    geos.push(makeBoxGeo(w + 0.24, 0.18, d + 0.24, x, baseY + H - 0.09, z));
  }
  const m = mergeToMesh(geos, trimMat, { castShadow: true, receiveShadow: true, name: 'anta-pilasters' });
  if (m) parent.add(m);
}

/** Add a deeply recessed stone-mullioned Classical gallery/clerestory window with sill, jambs, lintel & bronze grille. */
function addMullionedWindow(parent, w, h, x, y, z, rotY, stoneMat, bronzeMat) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  const darkRecess = marbleMaterial({ variant: 'interior', tint: 0x262019 });
  const stoneGeos = [
    // Deep jambs & moulded sill/lintel hood
    makeBoxGeo(0.20, h + 0.12, 0.28, -w * 0.5 - 0.08, 0, 0.06),
    makeBoxGeo(0.20, h + 0.12, 0.28, w * 0.5 + 0.08, 0, 0.06),
    makeBoxGeo(w + 0.44, 0.18, 0.34, 0, -h * 0.5 - 0.08, 0.08),
    makeBoxGeo(w + 0.50, 0.20, 0.38, 0, h * 0.5 + 0.10, 0.10),
    makeBoxGeo(w + 0.64, 0.10, 0.46, 0, h * 0.5 + 0.24, 0.14),
    // Central carved stone mullion pier
    makeBoxGeo(0.14, h, 0.20, 0, 0, 0.02),
  ];
  const sMesh = mergeToMesh(stoneGeos, stoneMat, { castShadow: false, receiveShadow: true });
  if (sMesh) g.add(sMesh);
  addBox(g, w, h, 0.12, 0, 0, -0.04, darkRecess, false);
  // Subtle bronze grille bars
  const barGeos = [
    makeBoxGeo(w * 0.94, 0.04, 0.05, 0, h * 0.16, 0.01),
    makeBoxGeo(w * 0.94, 0.04, 0.05, 0, -h * 0.16, 0.01),
  ];
  const bMesh = mergeToMesh(barGeos, bronzeMat, { castShadow: false, receiveShadow: false });
  if (bMesh) g.add(bMesh);
  parent.add(g);
}

/** Add a 3D coffered wooden/marble portico ceiling visible inside stoas & temple peristyles. */
function addCofferedPorticoCeiling(parent, W, D, ceilingY, woodMat, beamMat, { offsetX = 0, offsetZ = 0, step = 2.4 } = {}) {
  const darkBacking = marbleMaterial({ variant: 'interior', tint: 0x2d241b });
  const backingMesh = mergeToMesh([makeBoxGeo(W, 0.12, D, offsetX, ceilingY + 0.08, offsetZ)], darkBacking, { castShadow: false, receiveShadow: true });
  if (backingMesh) parent.add(backingMesh);

  const beamGeos = [];
  const nx = Math.min(28, Math.max(2, Math.round(W / step)));
  const nz = Math.min(12, Math.max(2, Math.round(D / step)));
  for (let i = 0; i <= nx; i++) {
    const bx = offsetX - W * 0.5 + (i / nx) * W;
    beamGeos.push(makeBoxGeo(0.24, 0.22, D, bx, ceilingY - 0.05, offsetZ));
  }
  for (let j = 0; j <= nz; j++) {
    const bz = offsetZ - D * 0.5 + (j / nz) * D;
    beamGeos.push(makeBoxGeo(W, 0.22, 0.24, offsetX, ceilingY - 0.05, bz));
  }
  const bMesh = mergeToMesh(beamGeos, beamMat || woodMat, { castShadow: false, receiveShadow: true, name: 'coffered-ceiling' });
  if (bMesh) parent.add(bMesh);
}

/** Add a deeply recessed classical bronze-studded double doorway with carved stone architrave, consoles & threshold. */
function addRecessedPortal(parent, w, h, x, y, z, rotY, stoneMat, woodMat, bronzeMat) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  // Deep shadow reveal backing & recessed panelled wooden door leaves
  addBox(g, w, h, 0.16, 0, h * 0.5, -0.14, woodMat, false);
  const bronzeGeos = [
    // Central astragal seam & 3 horizontal bronze cross-bands
    makeBoxGeo(0.09, h * 0.96, 0.12, 0, h * 0.5, -0.05),
  ];
  for (const hy of [0.18, 0.50, 0.82]) {
    bronzeGeos.push(makeBoxGeo(w * 0.92, 0.10, 0.10, 0, h * hy, -0.05));
    // Raised bronze bosses/studs along each cross-band
    for (let s = -2; s <= 2; s++) {
      if (s === 0) continue;
      bronzeGeos.push(makeBoxGeo(0.08, 0.08, 0.14, s * (w * 0.19), h * hy, -0.03));
    }
  }
  // Twin bronze ring-handle knockers
  for (const sgn of [-1, 1]) {
    bronzeGeos.push(makeBoxGeo(0.16, 0.16, 0.12, sgn * (w * 0.18), h * 0.44, -0.02));
  }
  const bMesh = mergeToMesh(bronzeGeos, bronzeMat, { castShadow: false, receiveShadow: true });
  if (bMesh) g.add(bMesh);

  // Carved stone threshold, stepped two-fascia jambs, console brackets & overhanging cornice hood
  const jw = 0.30;
  const stoneGeos = [
    // Projecting stone threshold step
    makeBoxGeo(w + jw * 2 + 0.36, 0.18, 0.62, 0, 0.09, 0.14),
    // Outer & inner stepped jambs
    makeBoxGeo(jw, h + 0.12, 0.44, -w * 0.5 - jw * 0.5, h * 0.5, 0.04),
    makeBoxGeo(jw, h + 0.12, 0.44, w * 0.5 + jw * 0.5, h * 0.5, 0.04),
    makeBoxGeo(0.14, h + 0.04, 0.30, -w * 0.5 - 0.04, h * 0.5, -0.04),
    makeBoxGeo(0.14, h + 0.04, 0.30, w * 0.5 + 0.04, h * 0.5, -0.04),
    // Architrave lintel, frieze & overhanging hyperthyron cornice hood
    makeBoxGeo(w + jw * 2 + 0.34, 0.30, 0.48, 0, h + 0.15, 0.08),
    makeBoxGeo(w + jw * 2 + 0.24, 0.24, 0.42, 0, h + 0.40, 0.06),
    makeBoxGeo(w + jw * 2 + 0.72, 0.18, 0.68, 0, h + 0.60, 0.18),
    // Flanking carved console brackets under the cornice hood
    makeBoxGeo(0.22, 0.46, 0.42, -w * 0.5 - jw - 0.12, h + 0.34, 0.16),
    makeBoxGeo(0.22, 0.46, 0.42, w * 0.5 + jw + 0.12, h + 0.34, 0.16),
  ];
  const sMesh = mergeToMesh(stoneGeos, stoneMat, { castShadow: true, receiveShadow: true });
  if (sMesh) g.add(sMesh);
  parent.add(g);
}

/**
 * Refined 2023 Verri / Brinkmann polychrome Doric accent frieze & embossed gilded bronze shields.
 * Aligned tightly to peripteralTemple()'s exact entablature dimensions (zero bulky proud Lego blocks!).
 */
/** Build a sculpted Classical marble Metope high-relief plaque (moulded frame + carved classical figural relief bosses). */
function makeMetopeReliefGeo(w = 0.85, h = 0.82) {
  const parts = [];
  // Recessed background relief tablet
  parts.push(makeBoxGeo(w, h, 0.036, 0, 0, 0));
  // Upper & lower moulded crowning taenia / fillet frame
  parts.push(makeBoxGeo(w + 0.02, h * 0.09, 0.064, 0, h * 0.455, 0.015));
  parts.push(makeBoxGeo(w + 0.02, h * 0.07, 0.056, 0, -h * 0.465, 0.012));
  // High-relief sculpted classical composition (two dynamic striding figures + shield/drapery arc)
  const fig1 = new THREE.CapsuleGeometry(w * 0.095, h * 0.34, 4, 8);
  fig1.scale(1.0, 1.0, 0.52);
  fig1.rotateZ(0.24);
  fig1.translate(-w * 0.20, -h * 0.04, 0.038);
  parts.push(fig1);
  const head1 = new THREE.SphereGeometry(w * 0.078, 8, 6);
  head1.scale(1.0, 1.15, 0.55);
  head1.translate(-w * 0.25, h * 0.24, 0.042);
  parts.push(head1);

  const fig2 = new THREE.CapsuleGeometry(w * 0.095, h * 0.36, 4, 8);
  fig2.scale(1.0, 1.0, 0.52);
  fig2.rotateZ(-0.22);
  fig2.translate(w * 0.20, -h * 0.03, 0.038);
  parts.push(fig2);
  const head2 = new THREE.SphereGeometry(w * 0.078, 8, 6);
  head2.scale(1.0, 1.15, 0.55);
  head2.translate(w * 0.24, h * 0.25, 0.042);
  parts.push(head2);

  // Central round hoplite shield / drapery boss catching raking Attic sunlight
  const shield = new THREE.CylinderGeometry(w * 0.145, w * 0.155, 0.055, 12);
  shield.rotateX(Math.PI * 0.5);
  shield.translate(0, h * 0.04, 0.044);
  parts.push(shield);

  const clean = parts.map((raw) => {
    const g = raw.index ? raw.toNonIndexed() : raw;
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) {
      const n = g.attributes.position.count;
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    }
    for (const k of Object.keys(g.attributes)) {
      if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
    }
    return g;
  });
  const merged = mergeGeometries(clean, false);
  for (const g of clean) if (g !== merged) g.dispose();
  merged.computeBoundingSphere();
  return merged;
}

/** Build a sculpted Classical marble Lion-Head Rainwater Spout (sima) facing +Z. */
function makeLionSimaSpoutGeo(scale = 1.0) {
  const s = scale;
  const parts = [];
  // Back sima moulding block
  parts.push(makeBoxGeo(0.38 * s, 0.34 * s, 0.16 * s, 0, 0, 0));
  // Carved radial lion mane collar
  const mane = new THREE.CylinderGeometry(0.17 * s, 0.19 * s, 0.14 * s, 10);
  mane.rotateX(Math.PI * 0.5);
  mane.translate(0, 0.01 * s, 0.10 * s);
  parts.push(mane);
  // Sculpted lion brow & snout
  const snout = new THREE.SphereGeometry(0.115 * s, 8, 6);
  snout.scale(1.05, 0.92, 1.35);
  snout.translate(0, 0.02 * s, 0.19 * s);
  parts.push(snout);
  // Projecting lower rainwater spout lip
  parts.push(makeBoxGeo(0.11 * s, 0.055 * s, 0.24 * s, 0, -0.075 * s, 0.22 * s));

  const clean = parts.map((raw) => {
    const g = raw.index ? raw.toNonIndexed() : raw;
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) {
      const n = g.attributes.position.count;
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    }
    for (const k of Object.keys(g.attributes)) {
      if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
    }
    return g;
  });
  const merged = mergeGeometries(clean, false);
  for (const g of clean) if (g !== merged) g.dispose();
  merged.computeBoundingSphere();
  return merged;
}

const _pinaxMatCache = new Map();

/** Procedural Classical Greek Polychrome Votive Pinax (Stoa of Zeus Eleutherios frescoes — Pausanias 1.3.3). */
function makeStoaPinaxMaterial(themeIdx = 0) {
  if (_pinaxMatCache.has(themeIdx)) return _pinaxMatCache.get(themeIdx);
  const W = 768, H = 512;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');

  // Sun-aged dusty mineral fresco ground (matching ac_landmarks_01.jpg's weathered polychromy!)
  const bgThemes = [
    ['#cfc0a2', '#b8a584', '#7c4839', '#322920'], // 0: Hoplite Battle (Dusty ochre ground + weathered terracotta/charcoal)
    ['#4a5d6e', '#394856', '#dfd2b8', '#b89658'], // 1: Assembly of Twelve Gods (Muted slate-indigo + aged ivory/gold)
    ['#8c5646', '#724436', '#e2d4b8', '#2e251e'], // 2: Panathenaic Chariot (Sun-faded Pompeian rose + aged cream/charcoal)
  ];
  const [bg0, bg1, fgMain, fgDark] = bgThemes[themeIdx % bgThemes.length];
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, bg0);
  grad.addColorStop(1, bg1);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle hand-troweled lime fresco plaster texture & aged mineral mottling
  for (let i = 0; i < 420; i++) {
    const px = ((i * 197) % W);
    const py = ((i * 313) % H);
    const r = 6 + (i % 18);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,244,220,0.045)' : 'rgba(40,26,14,0.05)';
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Painted Greek Key / Meander upper & lower decorative fresco bands
  const drawMeanderBand = (yTop, bandH) => {
    ctx.fillStyle = themeIdx === 0 ? '#742c1d' : '#d2ae66';
    ctx.fillRect(30, yTop, W - 60, bandH);
    ctx.strokeStyle = themeIdx === 0 ? '#e5cb92' : '#251c14';
    ctx.lineWidth = 3.5;
    const step = 36;
    for (let x = 38; x < W - 70; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, yTop + bandH - 5);
      ctx.lineTo(x, yTop + 5);
      ctx.lineTo(x + step - 8, yTop + 5);
      ctx.lineTo(x + step - 8, yTop + bandH - 10);
      ctx.lineTo(x + 10, yTop + bandH - 10);
      ctx.lineTo(x + 10, yTop + 12);
      ctx.lineTo(x + step - 16, yTop + 12);
      ctx.stroke();
    }
  };
  drawMeanderBand(28, 32);
  drawMeanderBand(H - 60, 32);

  // Horizon / groundline pedestal frieze
  ctx.fillStyle = 'rgba(32,22,14,0.32)';
  ctx.fillRect(34, H - 94, W - 68, 34);

  const drawHoplite = (cx, baseY, dir = 1, tunicCol = '#8a3222') => {
    ctx.save();
    ctx.translate(cx, baseY);
    ctx.scale(dir, 1);
    // Striding legs & bronze greaves
    ctx.strokeStyle = '#c49345';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, -76); ctx.lineTo(-34, -8);
    ctx.moveTo(12, -76); ctx.lineTo(38, -8);
    ctx.stroke();
    // Pleated chitoniskos tunic + bronze cuirass
    ctx.fillStyle = tunicCol;
    ctx.beginPath();
    ctx.moveTo(-26, -68); ctx.lineTo(-18, -148); ctx.lineTo(22, -148); ctx.lineTo(32, -68);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c99b49';
    ctx.fillRect(-16, -144, 34, 48);
    // Crested Corinthian helmet
    ctx.fillStyle = '#b98939';
    ctx.beginPath();
    ctx.arc(4, -168, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8d2a1c';
    ctx.beginPath();
    ctx.arc(-4, -178, 22, Math.PI * 0.9, Math.PI * 2.05);
    ctx.lineTo(22, -168);
    ctx.closePath();
    ctx.fill();
    // Diagonal bronze-tipped hoplite spear
    ctx.strokeStyle = fgDark;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-64, -70); ctx.lineTo(86, -210);
    ctx.stroke();
    // Large round hoplite aspis shield w/ painted owl/star blazon
    ctx.fillStyle = '#cfa14e';
    ctx.beginPath();
    ctx.arc(24, -118, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#4e2e16';
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.fillStyle = '#7e2a1b';
    ctx.beginPath();
    ctx.arc(24, -118, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  if (themeIdx % 3 === 0) {
    // Theme 0: Heroic Athenian Hoplite Battle (Polygnotan ochre-and-terracotta fresco!)
    drawHoplite(165, H - 88, 1, '#7f2b1e');
    drawHoplite(320, H - 88, 1, '#264666');
    drawHoplite(468, H - 88, -1, '#8c3624');
    drawHoplite(612, H - 88, -1, '#4c3824');
  } else if (themeIdx % 3 === 1) {
    // Theme 1: Athena & Poseidon Contest / Winged Nike Procession (Painterly warm ochre-gold fresco on weathered Attic indigo!)
    const baseY = H - 88;
    // Sacred olive tree arching over the center of the panel
    ctx.strokeStyle = '#c89b50';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(W * 0.5, baseY);
    ctx.quadraticCurveTo(W * 0.5 - 12, baseY - 120, W * 0.5 + 8, baseY - 210);
    ctx.stroke();
    ctx.fillStyle = 'rgba(182, 168, 112, 0.72)';
    for (const [ox, oy, or] of [[0, -218, 44], [-42, -196, 32], [44, -198, 34], [-22, -236, 28], [26, -234, 28]]) {
      ctx.beginPath(); ctx.arc(W * 0.5 + ox, baseY + oy, or, 0, Math.PI * 2); ctx.fill();
    }
    // Striding Athena (left) & Poseidon (right) in dynamic contrapposto with flowing billowing himatia (NO vertical white bars!)
    drawHoplite(210, baseY, 1, '#c89948');
    drawHoplite(558, baseY, -1, '#9d422d');
    // Winged golden Nike swooping overhead with laurel wreath
    ctx.fillStyle = '#d9b460';
    ctx.beginPath();
    ctx.moveTo(W * 0.5, 118);
    ctx.quadraticCurveTo(W * 0.5 - 74, 74, W * 0.5 - 104, 126);
    ctx.quadraticCurveTo(W * 0.5 - 44, 128, W * 0.5, 138);
    ctx.quadraticCurveTo(W * 0.5 + 44, 128, W * 0.5 + 104, 126);
    ctx.quadraticCurveTo(W * 0.5 + 74, 74, W * 0.5, 118);
    ctx.fill();
  } else {
    // Theme 2: Panathenaic Quadriga Chariot & Rearing Horses (Warm aged ochre-gold fresco on muted terracotta!)
    const baseY = H - 88;
    // Chariot body & spoked golden wheel
    ctx.fillStyle = '#cfa04c';
    ctx.fillRect(116, baseY - 122, 92, 64);
    ctx.strokeStyle = '#dcc086';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(162, baseY - 48, 44, 0, Math.PI * 2);
    ctx.stroke();
    for (let sp = 0; sp < 4; sp++) {
      const a = (sp * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(162 - Math.cos(a) * 42, baseY - 48 - Math.sin(a) * 42);
      ctx.lineTo(162 + Math.cos(a) * 42, baseY - 48 + Math.sin(a) * 42);
      ctx.stroke();
    }
    // Charioteer leaning forward holding reins (warm ochre-gold mantle)
    ctx.fillStyle = '#d8b778';
    ctx.beginPath();
    ctx.moveTo(138, baseY - 120); ctx.lineTo(156, baseY - 210); ctx.lineTo(188, baseY - 204); ctx.lineTo(176, baseY - 120);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(176, baseY - 226, 16, 0, Math.PI * 2);
    ctx.fill();

    // Two overlapping rearing Classical horses in warm antique ochre & bronze-gold
    for (const hOff of [0, 44]) {
      const hx = 365 + hOff;
      ctx.fillStyle = hOff === 0 ? '#d8ba80' : '#c29958';
      ctx.beginPath();
      ctx.ellipse(hx, baseY - 118, 76, 36, -0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(hx + 46, baseY - 134);
      ctx.quadraticCurveTo(hx + 94, baseY - 228, hx + 132, baseY - 196);
      ctx.lineTo(hx + 122, baseY - 172);
      ctx.quadraticCurveTo(hx + 84, baseY - 178, hx + 64, baseY - 108);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = hOff === 0 ? '#d8ba80' : '#c29958';
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(hx - 48, baseY - 96); ctx.lineTo(hx - 74, baseY - 8);
      ctx.moveTo(hx - 28, baseY - 94); ctx.lineTo(hx - 44, baseY - 8);
      ctx.moveTo(hx + 42, baseY - 110); ctx.lineTo(hx + 96, baseY - 62); ctx.lineTo(hx + 126, baseY - 82);
      ctx.moveTo(hx + 52, baseY - 104); ctx.lineTo(hx + 104, baseY - 36);
      ctx.stroke();
    }
    ctx.strokeStyle = '#251a12';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(188, baseY - 192); ctx.lineTo(482, baseY - 188);
    ctx.moveTo(188, baseY - 182); ctx.lineTo(526, baseY - 182);
    ctx.stroke();
  }

  // Warm dusty limestone-parchment glaze wash over frescoes for sun-aged AC Odyssey patina
  ctx.fillStyle = 'rgba(218, 204, 178, 0.24)';
  ctx.fillRect(0, 0, W, H);

  // Weathered dark aged cedar & muted antique bronze wood frame border
  ctx.strokeStyle = '#2d2015';
  ctx.lineWidth = 26;
  ctx.strokeRect(13, 13, W - 26, H - 26);
  ctx.strokeStyle = '#9c7e46';
  ctx.lineWidth = 5;
  ctx.strokeRect(28, 28, W - 56, H - 56);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;

  const mat = new THREE.MeshStandardNodeMaterial({
    map: tex,
    roughness: 0.78,
    metalness: 0.02,
    emissive: new THREE.Color(0x1e160d),
    emissiveMap: tex,
    emissiveIntensity: 0.08,
  });
  mat.name = `stoa-zeus-pinax:${themeIdx}`;
  _pinaxMatCache.set(themeIdx, mat);
  return mat;
}

function addDoricPolychromyBands(group, W, L, colH, frontN = 8, sideN = 17) {
  const blue = marbleMaterial({ variant: 'egyptian_blue', tint: 0x163657 });
  const red = marbleMaterial({ variant: 'cinnabar_red', tint: 0x6e1f19 });
  const parianRelief = marbleMaterial({ variant: 'parian', tint: 0xe6dac5 });
  const gold = goldMaterial();
  const bronze = bronzeMaterial();

  const ci = columnInfo({ order: 'doric', height: colH });
  const D = ci.D;
  const e = 0.55 * D;
  const ax = W * 0.5 - e;
  const az = L * 0.5 - e;
  const fA = ci.abacus * 0.5 * 0.97;
  const hA = 0.72 * D;
  const hF = 0.72 * D;
  const hG = 0.38 * D;
  const tw = 0.46 * D;
  const yTaenia = colH + hA - 0.04 * D;
  const yFriezeMid = colH + hA + hF * 0.46;
  const friezeH = hF * 0.84;
  const faceX = ax + fA + 0.015;
  const faceZ = az + fA + 0.015;

  // Refined deep mineral cinnabar taenia fillet band + projecting carved Pentelic architrave ledge along all 4 sides
  const tH = 0.075 * D;
  addBox(group, faceX * 2 + 0.04, tH, 0.06, 0, yTaenia, faceZ + 0.01, red, false);
  addBox(group, faceX * 2 + 0.04, tH, 0.06, 0, yTaenia, -faceZ - 0.01, red, false);
  addBox(group, 0.06, tH, faceZ * 2 + 0.04, faceX + 0.01, yTaenia, 0, red, false);
  addBox(group, 0.06, tH, faceZ * 2 + 0.04, -faceX - 0.01, yTaenia, 0, red, false);

  // Projecting chamfered Pentelic architrave/taenia drip cornice ledge catching golden raking sun (ac_landmarks_01.jpg!)
  const ledgeGeos = [
    makeBoxGeo(faceX * 2 + 0.24, 0.09 * D, 0.14, 0, yTaenia + tH * 0.85, faceZ + 0.05),
    makeBoxGeo(faceX * 2 + 0.24, 0.09 * D, 0.14, 0, yTaenia + tH * 0.85, -faceZ - 0.05),
    makeBoxGeo(0.14, 0.09 * D, faceZ * 2 + 0.24, faceX + 0.05, yTaenia + tH * 0.85, 0),
    makeBoxGeo(0.14, 0.09 * D, faceZ * 2 + 0.24, -faceX - 0.05, yTaenia + tH * 0.85, 0),
  ];
  const ledgeMesh = mergeToMesh(ledgeGeos, parianRelief, { castShadow: false, receiveShadow: true, name: 'doric:architrave-ledge' });
  if (ledgeMesh) group.add(ledgeMesh);

  // Subtle recessed deep-mineral Egyptian blue triglyph pigment accents aligned to exact column axes & midpoints
  const xs = columnAxes(2 * ax, frontN, 0.84);
  const zs = columnAxes(2 * az, sideN, 0.84);
  const trigX = [];
  for (let i = 0; i < xs.length; i++) {
    trigX.push(xs[i]);
    if (i < xs.length - 1) trigX.push((xs[i] + xs[i + 1]) * 0.5);
  }
  const trigZ = [];
  for (let i = 0; i < zs.length; i++) {
    trigZ.push(zs[i]);
    if (i < zs.length - 1) trigZ.push((zs[i] + zs[i + 1]) * 0.5);
  }

  const trigXGeo = new THREE.BoxGeometry(tw * 0.92, friezeH, 0.045);
  const trigZGeo = new THREE.BoxGeometry(0.045, friezeH, tw * 0.92);
  const imTX = new THREE.InstancedMesh(trigXGeo, blue, trigX.length * 2);
  const imTZ = new THREE.InstancedMesh(trigZGeo, blue, trigZ.length * 2);
  imTX.castShadow = false; imTX.userData.castShadow = false;
  imTZ.castShadow = false; imTZ.userData.castShadow = false;
  const dum = new THREE.Object3D();
  let k = 0;
  for (const sx of trigX) {
    for (const sgn of [-1, 1]) {
      dum.position.set(sx, yFriezeMid, sgn * (faceZ - 0.015));
      dum.rotation.set(0, 0, 0);
      dum.scale.set(1, 1, 1);
      dum.updateMatrix();
      imTX.setMatrixAt(k++, dum.matrix);
    }
  }
  imTX.instanceMatrix.needsUpdate = true;
  group.add(imTX);

  k = 0;
  for (const sz of trigZ) {
    for (const sgn of [-1, 1]) {
      dum.position.set(sgn * (faceX - 0.015), yFriezeMid, sz);
      dum.rotation.set(0, 0, 0);
      dum.scale.set(1, 1, 1);
      dum.updateMatrix();
      imTZ.setMatrixAt(k++, dum.matrix);
    }
  }
  imTZ.instanceMatrix.needsUpdate = true;
  group.add(imTZ);

  // Carved Parian Marble High-Relief Metope Plaques seated between every pair of triglyphs on all 4 sides!
  const metSpanX = trigX.length > 1 ? Math.abs(trigX[1] - trigX[0]) - tw * 1.04 : 0.9;
  const metSpanZ = trigZ.length > 1 ? Math.abs(trigZ[1] - trigZ[0]) - tw * 1.04 : 0.9;
  const metGeo = makeMetopeReliefGeo(Math.max(0.45, Math.min(metSpanX, metSpanZ) * 0.96), friezeH * 0.92);
  const metTotal = (Math.max(0, trigX.length - 1) + Math.max(0, trigZ.length - 1)) * 2;
  if (metTotal > 0) {
    const imMet = new THREE.InstancedMesh(metGeo, parianRelief, metTotal);
    imMet.castShadow = false; imMet.userData.castShadow = false;
    imMet.receiveShadow = true;
    let mi = 0;
    for (let i = 0; i < trigX.length - 1; i++) {
      const mx = (trigX[i] + trigX[i + 1]) * 0.5;
      for (const sgn of [-1, 1]) {
        dum.position.set(mx, yFriezeMid, sgn * (faceZ - 0.01));
        dum.rotation.set(0, sgn > 0 ? 0 : Math.PI, 0);
        dum.scale.set(1, 1, 1);
        dum.updateMatrix();
        imMet.setMatrixAt(mi++, dum.matrix);
      }
    }
    for (let i = 0; i < trigZ.length - 1; i++) {
      const mz = (trigZ[i] + trigZ[i + 1]) * 0.5;
      for (const sgn of [-1, 1]) {
        dum.position.set(sgn * (faceX - 0.01), yFriezeMid, mz);
        dum.rotation.set(0, sgn > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, 0);
        dum.scale.set(1, 1, 1);
        dum.updateMatrix();
        imMet.setMatrixAt(mi++, dum.matrix);
      }
    }
    imMet.instanceMatrix.needsUpdate = true;
    imMet.computeBoundingSphere();
    group.add(imMet);
  }

  // Carved Marble Lion-Head Rainwater Spouts (`simas`) along both long flank cornices (±X)!
  const simaScale = Math.max(0.75, Math.min(1.45, D * 0.72));
  const simaGeo = makeLionSimaSpoutGeo(simaScale);
  const ySima = colH + hA + hF + hG + 0.14 * D;
  const ov = 0.42 * D;
  const imSima = new THREE.InstancedMesh(simaGeo, parianRelief, trigZ.length * 2);
  imSima.castShadow = false; imSima.userData.castShadow = false;
  imSima.receiveShadow = true;
  let si = 0;
  for (const sz of trigZ) {
    for (const sgn of [-1, 1]) {
      dum.position.set(sgn * (faceX + ov * 0.92), ySima, sz);
      dum.rotation.set(0, sgn > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, 0);
      dum.scale.set(1, 1, 1);
      dum.updateMatrix();
      imSima.setMatrixAt(si++, dum.matrix);
    }
  }
  imSima.instanceMatrix.needsUpdate = true;
  imSima.computeBoundingSphere();
  group.add(imSima);

  // Embossed gilded bronze votive shields along East (+Z) & West (-Z) architraves (matching AC Odyssey / Pausanias!)
  const shR = Math.min(0.56, D * 0.30);
  const shieldRimGeo = new THREE.CylinderGeometry(shR, shR * 1.04, 0.08, 20);
  shieldRimGeo.rotateX(Math.PI / 2);
  const shieldBossGeo = new THREE.SphereGeometry(shR * 0.68, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.45);
  shieldBossGeo.rotateX(Math.PI / 2);
  for (const sgn of [-1, 1]) {
    for (let i = 0; i < xs.length - 1; i++) {
      const mx = (xs[i] + xs[i + 1]) * 0.5;
      const shGrp = new THREE.Group();
      shGrp.position.set(mx, colH + hA * 0.48, sgn * (faceZ + 0.04));
      if (sgn < 0) shGrp.rotation.y = Math.PI;
      const rim = new THREE.Mesh(shieldRimGeo, gold);
      rim.castShadow = false; rim.userData.castShadow = false;
      const boss = new THREE.Mesh(shieldBossGeo, bronze);
      boss.castShadow = false; boss.userData.castShadow = false;
      boss.scale.set(1, 1, 0.35);
      boss.position.z = 0.02;
      shGrp.add(rim, boss);
      group.add(shGrp);
    }
  }

  // Gilded bronze decorative column rings/bands encircling the fluted peristyle columns (ac_landmarks_01.jpg!)
  const colPositions = [];
  for (const sx of xs) {
    colPositions.push([sx, az], [sx, -az]);
  }
  for (let i = 1; i < zs.length - 1; i++) {
    colPositions.push([ax, zs[i]], [-ax, zs[i]]);
  }
  const bandHeights = [
    { frac: 0.34, rMul: 0.485 },
    { frac: 0.72, rMul: 0.435 },
  ];
  const ringGeo = new THREE.TorusGeometry(1.0, 0.075, 7, 20);
  ringGeo.rotateX(Math.PI * 0.5);
  const imRings = new THREE.InstancedMesh(ringGeo, gold, colPositions.length * bandHeights.length);
  imRings.castShadow = false; imRings.userData.castShadow = false; imRings.receiveShadow = true;
  let ri = 0;
  for (const [cx, cz] of colPositions) {
    for (const bh of bandHeights) {
      const r = D * bh.rMul;
      dum.position.set(cx, colH * bh.frac, cz);
      dum.rotation.set(0, 0, 0);
      dum.scale.set(r, 1.0, r);
      dum.updateMatrix();
      imRings.setMatrixAt(ri++, dum.matrix);
    }
  }
  imRings.instanceMatrix.needsUpdate = true;
  imRings.computeBoundingSphere();
  group.add(imRings);
}

/** Build a Classical Greek Stoa (stepped stylobate, Doric front colonnade, triglyph entablature, pedimented wings, gabled roof). */
function buildClassicalStoa({ name, enu, bearingDeg, W, D, colH = 5.4, wings = false, variant = 'pentelic', roofVariant = 'terracotta', wallTint = null }) {
  const g = makeSiteGroup(name, enu, bearingDeg, 0.6, { W, L: D, maxLift: 2.8 });
  const stone = wallTint ? marbleMaterial({ variant, tint: wallTint }) : marbleMaterial({ variant });
  const trimStone = marbleMaterial({ variant: 'weathered', tint: 0xcab89d });
  const roofMat = roofVariant === 'terracotta' ? monumentTiledRoofMaterial(0xc87d55) : marbleMaterial({ variant: roofVariant });
  const darkRoofMat = roofVariant === 'terracotta' ? monumentTiledRoofMaterial(0x8e4b2e) : marbleMaterial({ variant: 'weathered', tint: 0xb6a488 });
  const blue = marbleMaterial({ variant: 'egyptian_blue', tint: 0x17395b });
  const red = marbleMaterial({ variant: 'cinnabar_red', tint: 0x6f2019 });
  const wood = marbleMaterial({ variant: 'timber' });
  const bronze = bronzeMaterial();

  addFoundationPodium(g, W, D, 10.5, -0.7, marbleMaterial({ variant: 'poros' }));
  addSteppedCrepidoma(g, W, D, 0.30, 3, 0.32, 0.34, stone);

  // Back wall (-Z) & side walls (-X, +X) with stepped orthostate base, drafted ashlar courses & moulded anta pilasters
  const wallH = colH + 0.65;
  addBox(g, W, wallH, 0.65, 0, wallH / 2 + 0.3, -D / 2 + 0.32, stone);
  addBox(g, 0.65, wallH, D, -W / 2 + 0.32, wallH / 2 + 0.3, 0, stone);
  addBox(g, 0.65, wallH, D, W / 2 - 0.32, wallH / 2 + 0.3, 0, stone);
  // 3D stepped orthostate plinth & horizontal drafted ashlar shadow-line courses along back & side walls
  addWallArchitecturalRelief(g, W, 0.65, wallH, 0.3, stone, trimStone, { orthostateH: 1.12, courseStep: 1.25, dentils: false, offsetZ: -D / 2 + 0.32 });
  addWallArchitecturalRelief(g, 0.65, D, wallH, 0.3, stone, trimStone, { orthostateH: 1.12, courseStep: 1.25, dentils: false, offsetX: -W / 2 + 0.32 });
  addWallArchitecturalRelief(g, 0.65, D, wallH, 0.3, stone, trimStone, { orthostateH: 1.12, courseStep: 1.25, dentils: false, offsetX: W / 2 - 0.32 });

  // Moulded exterior & corner anta pilasters with stepped bases & projecting capitals
  const pilSpecs = [];
  const nPil = Math.max(4, Math.round(W / 5.5));
  for (let i = 0; i <= nPil; i++) {
    const px = -W / 2 + 0.35 + (i / nPil) * (W - 0.7);
    pilSpecs.push({ x: px, z: -D / 2 - 0.04, w: 0.58, d: 0.30 });
  }
  for (const sx of [-1, 1]) {
    pilSpecs.push({ x: sx * (W / 2 - 0.35), z: D / 2 - 0.45, w: 0.78, d: 0.78 });
    pilSpecs.push({ x: sx * (W / 2 + 0.04), z: 0, w: 0.28, d: 0.56 });
  }
  addMouldedAntaPilasters(g, pilSpecs, wallH, 0.3, trimStone);

  // Recessed stone-mullioned clerestory gallery windows along the exterior back wall (-Z) on major winged stoas (articulates V1 Brauroneion!)
  if (wings && W >= 24) {
    for (let i = 0; i < nPil; i++) {
      const wx = -W / 2 + 0.35 + ((i + 0.5) / nPil) * (W - 0.7);
      if (Math.abs(wx) < 2.2) continue; // Keep center portal bay clear
      addMullionedWindow(g, 1.32, 1.52, wx, 0.3 + wallH * 0.62, -D / 2 - 0.02, Math.PI, trimStone, bronze);
    }
  }

  // Coffered wooden portico ceiling visible inside the stoa colonnade!
  addCofferedPorticoCeiling(g, W - 1.4, D - 1.2, colH + 0.28, wood, wood, { offsetZ: 0.15, step: 2.3 });

  // Front Doric colonnade (InstancedMesh) — use warm Pentelic stone on columns so shadowed porticoes (V1 Brauroneion!) read crisply
  const colStone = variant === 'poros' && wings ? marbleMaterial({ variant: 'pentelic', tint: 0xd9cab0 }) : stone;
  const nCols = Math.max(4, Math.round(W / 2.85));
  const { geometry: colGeo } = columnGeometry({ order: 'doric', height: colH, detail: 0.6 });
  const im = new THREE.InstancedMesh(colGeo, colStone, nCols);
  im.castShadow = true;
  im.receiveShadow = true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < nCols; i++) {
    const x = -W / 2 + 1.05 + (i / Math.max(1, nCols - 1)) * (W - 2.1);
    dummy.position.set(x, 0.3, D / 2 - 0.72);
    dummy.updateMatrix();
    im.setMatrixAt(i, dummy.matrix);
  }
  im.instanceMatrix.needsUpdate = true;
  g.add(im);

  // Proper Doric Entablature: architrave, cinnabar taenia, recessed frieze with rhythmic Egyptian-blue triglyphs, overhanging geison cornice
  addBox(g, W + 0.2, 0.48, D + 0.1, 0, colH + 0.54, 0, stone);
  addBox(g, W + 0.30, 0.10, 0.14, 0, colH + 0.80, D / 2 - 0.48, red);
  addBox(g, W + 0.1, 0.54, D - 0.06, 0, colH + 1.08, 0, stone);
  const nTrig = Math.max(6, Math.round(W / 1.45));
  const trigGeo = new THREE.BoxGeometry(0.36, 0.48, 0.10);
  const trigIm = new THREE.InstancedMesh(trigGeo, blue, nTrig);
  for (let i = 0; i < nTrig; i++) {
    const tx = -W / 2 + 0.45 + (i / Math.max(1, nTrig - 1)) * (W - 0.9);
    dummy.position.set(tx, colH + 1.08, D / 2 - 0.47);
    dummy.updateMatrix();
    trigIm.setMatrixAt(i, dummy.matrix);
  }
  trigIm.instanceMatrix.needsUpdate = true;
  g.add(trigIm);
  // Overhanging geison cornice
  addBox(g, W + 0.95, 0.28, D + 0.95, 0, colH + 1.48, 0, stone);

  // Carved Marble Metope Relief Plaques & Lion-Head Rainwater Spouts (`simas`) on Stoa of Zeus & Royal Stoa!
  const lowerName = (name || '').toLowerCase();
  const isHeroStoa = lowerName.includes('zeus') || lowerName.includes('royal');
  if (isHeroStoa) {
    const parianMet = marbleMaterial({ variant: 'parian', tint: 0xe6dac5 });
    const metStep = (W - 0.9) / Math.max(1, nTrig - 1);
    const metGeo = makeMetopeReliefGeo(Math.max(0.42, metStep - 0.42), 0.44);
    const metIm = new THREE.InstancedMesh(metGeo, parianMet, Math.max(1, nTrig - 1));
    metIm.castShadow = false; metIm.userData.castShadow = false;
    metIm.receiveShadow = true;
    for (let i = 0; i < nTrig - 1; i++) {
      const mx = -W / 2 + 0.45 + ((i + 0.5) / Math.max(1, nTrig - 1)) * (W - 0.9);
      dummy.position.set(mx, colH + 1.08, D / 2 - 0.48);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      metIm.setMatrixAt(i, dummy.matrix);
    }
    metIm.instanceMatrix.needsUpdate = true;
    g.add(metIm);

    const simaGeo = makeLionSimaSpoutGeo(0.76);
    const simaIm = new THREE.InstancedMesh(simaGeo, parianMet, nTrig);
    simaIm.castShadow = false; simaIm.userData.castShadow = false;
    simaIm.receiveShadow = true;
    for (let i = 0; i < nTrig; i++) {
      const sx = -W / 2 + 0.45 + (i / Math.max(1, nTrig - 1)) * (W - 0.9);
      dummy.position.set(sx, colH + 1.54, D / 2 + 0.46);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      simaIm.setMatrixAt(i, dummy.matrix);
    }
    simaIm.instanceMatrix.needsUpdate = true;
    g.add(simaIm);

    // Deep shadowed cornice bed-moulding fascia strip tucked directly underneath the overhanging geison & lion-head simas!
    const corniceShadowMat = marbleMaterial({ variant: 'limestone', tint: 0x5c5346, roughness: 0.92 });
    addBox(g, W + 0.72, 0.14, 0.22, 0, colH + 1.33, D / 2 + 0.34, corniceShadowMat, false);
  }

  // Stoa of Zeus Eleutherios (View 4): Painted Votive Pinakes (Wall Paintings) & Captured Bronze Shields inside portico back wall!
  // Historically documented by Pausanias 1.3.3 (Polygnotus/Euphranor wall paintings + dedicated hoplite shields)
  if (lowerName.includes('zeus')) {
    const goldMat = goldMaterial();
    const backZ = -D / 2 + 0.72;
    const panelW = 2.65;
    const panelH = 1.95;
    const panelGeo = new THREE.PlaneGeometry(panelW, panelH);
    const frameGeo = new THREE.BoxGeometry(panelW + 0.22, panelH + 0.22, 0.08);
    const shieldRimGeo = new THREE.CylinderGeometry(0.46, 0.49, 0.06, 20);
    shieldRimGeo.rotateX(Math.PI * 0.5);
    const shieldBossGeo = new THREE.SphereGeometry(0.32, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.45);
    shieldBossGeo.rotateX(Math.PI * 0.5);

    // 8 large painted pinax panels flanking the central civic doorway (-X and +X bays)
    const pinaxXs = [-16.2, -12.4, -8.6, -4.8, 4.8, 8.6, 12.4, 16.2];
    for (let i = 0; i < pinaxXs.length; i++) {
      const px = pinaxXs[i];
      if (Math.abs(px) > W * 0.46) continue;
      const py = 2.85;
      const frame = new THREE.Mesh(frameGeo, wood);
      frame.position.set(px, py, backZ - 0.02);
      frame.castShadow = false; frame.userData.castShadow = false;
      g.add(frame);

      const pinax = new THREE.Mesh(panelGeo, makeStoaPinaxMaterial(i % 3));
      pinax.position.set(px, py, backZ + 0.03);
      pinax.castShadow = false; pinax.userData.castShadow = false;
      g.add(pinax);

      // Gleaming embossed captured bronze & gold hoplite shield hung above each pinax!
      const shGrp = new THREE.Group();
      shGrp.position.set(px, 4.55, backZ + 0.04);
      const rim = new THREE.Mesh(shieldRimGeo, goldMat);
      rim.castShadow = false; rim.userData.castShadow = false;
      const boss = new THREE.Mesh(shieldBossGeo, bronze);
      boss.scale.set(1, 1, 0.36);
      boss.position.z = 0.015;
      boss.castShadow = false; boss.userData.castShadow = false;
      shGrp.add(rim, boss);
      g.add(shGrp);
    }
  }

  // Overhanging pitched 3D corrugated terracotta roof at authentic Classical 14° pitch (no steep wall-like slope!)
  const ridgeH = Math.min(1.85, D * 0.14);
  add3DTiledRoof(g, W, D, colH + 1.62, ridgeH, roofMat, stone, {
    axis: 'X', overhang: 0.48, ribPitch: 0.76, antefixes: true, acroteria: true, darkRoofMat, timberMat: wood,
  });

  // Recessed civic doorway centered on back wall
  addRecessedPortal(g, 2.2, Math.min(3.4, colH * 0.65), 0, 0.3, -D / 2 + 0.66, 0, stone, wood, bronze);

  // Optional projecting pedimented wings (Stoa of Zeus Eleutherios / Brauroneion Pi-plan)
  if (wings) {
    const wingW = Math.min(8.5, W * 0.22);
    const wingD = Math.min(7.5, D * 0.82);
    for (const side of [-1, 1]) {
      const wg = new THREE.Group();
      const wx = side * (W / 2 - wingW / 2);
      const wz = D / 2 + wingD / 2 - 0.35;
      wg.position.set(wx, 0, wz);

      addFoundationPodium(wg, wingW, wingD, 7.0, -0.7, marbleMaterial({ variant: 'poros' }));
      addSteppedCrepidoma(wg, wingW, wingD, 0.30, 3, 0.32, 0.32, stone);
      // Outer flank wall of wing with stepped orthostate, drafted ashlar courses & moulded anta pilasters
      addBox(wg, 0.62, wallH, wingD, side * (wingW / 2 - 0.31), wallH / 2 + 0.3, 0, stone);
      addWallArchitecturalRelief(wg, 0.62, wingD, wallH, 0.3, stone, trimStone, {
        orthostateH: 1.10, courseStep: 1.25, dentils: false, offsetX: side * (wingW / 2 - 0.31),
      });
      const wPils = [];
      for (let p = 0; p <= 2; p++) {
        const pz = -wingD * 0.42 + (p / 2) * (wingD * 0.84);
        wPils.push({ x: side * (wingW / 2 + 0.05), z: pz, w: 0.28, d: 0.58 });
      }
      addMouldedAntaPilasters(wg, wPils, wallH, 0.3, trimStone);
      // Recessed stone-mullioned clerestory gallery windows on outer wing flank wall (articulates Brauroneion & Stoa of Zeus!)
      for (const wzOff of [-wingD * 0.21, wingD * 0.21]) {
        addMullionedWindow(wg, 1.18, 1.48, side * (wingW / 2 + 0.02), wallH * 0.62, wzOff, side > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, trimStone, bronze);
      }
      // Coffered wooden ceiling inside projecting wing portico
      addCofferedPorticoCeiling(wg, wingW - 1.2, wingD - 1.0, colH + 0.28, wood, wood, { step: 2.0 });
      // Front 4-column Doric porch + inner return column
      for (let k = 0; k < 4; k++) {
        const cx = -wingW / 2 + 0.72 + (k / 3) * (wingW - 1.44);
        const cm = new THREE.Mesh(colGeo, colStone);
        cm.position.set(cx, 0.3, wingD / 2 - 0.62);
        cm.castShadow = true;
        cm.receiveShadow = true;
        wg.add(cm);
      }
      const innerCol = new THREE.Mesh(colGeo, colStone);
      innerCol.position.set(-side * (wingW / 2 - 0.72), 0.3, 0);
      innerCol.castShadow = true;
      wg.add(innerCol);

      // Moulded Doric entablature + overhanging geison on wing
      addBox(wg, wingW + 0.2, 0.48, wingD + 0.2, 0, colH + 0.54, 0, stone);
      addBox(wg, wingW + 0.28, 0.10, 0.14, 0, colH + 0.80, wingD / 2 - 0.42, red);
      addBox(wg, wingW + 0.12, 0.54, wingD + 0.12, 0, colH + 1.08, 0, stone);
      for (let k = 0; k < 5; k++) {
        const tx = -wingW / 2 + 0.55 + (k / 4) * (wingW - 1.1);
        addBox(wg, 0.34, 0.48, 0.10, tx, colH + 1.08, wingD / 2 - 0.40, blue);
      }
      addBox(wg, wingW + 0.90, 0.28, wingD + 0.90, 0, colH + 1.48, 0, stone);

      // Real 3D corrugated tiled pedimented roof on wing — flush eave & matched 14° Classical pitch (ZERO overlap with main stoa roof!)
      add3DTiledRoof(wg, wingW, wingD, colH + 1.62, Math.min(1.30, wingW * 0.135), roofMat, stone, {
        axis: 'Z', overhang: 0.42, ribPitch: 0.76, antefixes: true, acroteria: true, darkRoofMat, timberMat: wood,
      });
      g.add(wg);
    }
  }
  return g;
}

/** Build the Erechtheion (406 BCE, newly completed!) with SDF-sculpted Caryatids, Eleusinian frieze w/ relief figures & Ionic porches. */
function buildErechtheion() {
  const spec = MONUMENTS_406BCE.erechtheion;
  const g = makeSiteGroup('Erechtheion', spec.enu, spec.bearingDeg, 0.6, { W: spec.W, L: spec.L, maxLift: 1.6 });
  const pentelic = marbleMaterial({ variant: 'pentelic', tint: 0xd4c4aa });
  const eleusinian = marbleMaterial({ variant: 'eleusinian' });
  const parian = marbleMaterial({ variant: 'parian', tint: 0xddd0ba });
  const roofMat = marbleMaterial({ variant: 'weathered', tint: 0xcabaa0 });
  const wood = marbleMaterial({ variant: 'timber' });
  const bronze = bronzeMaterial();
  const gold = goldMaterial();

  const W = spec.W, L = spec.L, H = spec.colH;
  addFoundationPodium(g, W + 4, L + 4, 8.0, -0.85, marbleMaterial({ variant: 'poros' }));
  addSteppedCrepidoma(g, W + 0.4, L + 0.4, 0.0, 3, 0.28, 0.36, pentelic);

  // Main cella body with 3D stepped orthostate base, drafted ashlar courses & moulded corner anta pilasters
  const cellaW = W - 1.2;
  const cellaL = L - 4.8;
  addBox(g, cellaW, H, cellaL, 0, H / 2, -1.4, pentelic);
  addWallArchitecturalRelief(g, cellaW, cellaL, H, 0.0, pentelic, parian, {
    orthostateH: 1.15, courseStep: 1.15, dentils: false, offsetZ: -1.4,
  });
  const erPils = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      erPils.push({ x: sx * (cellaW * 0.5 - 0.12), z: -1.4 + sz * (cellaL * 0.5 - 0.12), w: 0.68, d: 0.68 });
    }
  }
  addMouldedAntaPilasters(g, erPils, H, 0.0, pentelic);

  // Iconic Engaged Ionic West Wall (4 engaged half-columns + recessed stone-mullioned clerestory windows overlooking Pandroseion!)
  const { geometry: westCol } = columnGeometry({ order: 'ionic', height: H * 0.56, detail: 0.6 });
  addBox(g, cellaW + 0.20, 0.30, 0.44, 0, H * 0.42, -1.4 - cellaL * 0.5, pentelic);
  for (let i = 0; i < 4; i++) {
    const wx = -cellaW * 0.36 + (i / 3) * (cellaW * 0.72);
    const ec = new THREE.Mesh(westCol, pentelic);
    ec.position.set(wx, H * 0.44, -1.4 - cellaL * 0.5 - 0.06);
    ec.castShadow = true;
    g.add(ec);
  }
  for (let i = 0; i < 3; i++) {
    const wx = -cellaW * 0.24 + i * (cellaW * 0.24);
    addMullionedWindow(g, 1.02, 1.72, wx, H * 0.66, -1.4 - cellaL * 0.5 - 0.02, Math.PI, pentelic, bronze);
  }

  // Full Ionic Entablature: 3-fascia architrave + DARK BLUE-BLACK ELEUSINIAN FRIEZE + dentils + overhanging corona cornice
  addBox(g, W - 0.55, 0.18, L - 0.35, 0, H + 0.09, 0, pentelic);
  addBox(g, W - 0.42, 0.20, L - 0.22, 0, H + 0.28, 0, pentelic);
  addBox(g, W - 0.28, 0.18, L - 0.08, 0, H + 0.47, 0, pentelic);
  // Iconic dark Eleusinian limestone frieze course wrapping the entire temple
  addBox(g, W - 0.48, 0.64, L - 0.32, 0, H + 0.88, 0, eleusinian);
  // Pinned white Parian marble sculptural relief appliques along the dark Eleusinian frieze!
  const relGeo = new THREE.BoxGeometry(0.32, 0.44, 0.10);
  const relGeoZ = new THREE.BoxGeometry(0.10, 0.44, 0.32);
  for (let i = 0; i < 9; i++) {
    const rx = -W * 0.40 + (i / 8) * (W * 0.80);
    for (const sgn of [-1, 1]) {
      const m = new THREE.Mesh(relGeo, parian);
      m.position.set(rx, H + 0.86, sgn * (L * 0.5 - 0.13));
      g.add(m);
    }
  }
  for (let i = 0; i < 15; i++) {
    const rz = -L * 0.44 + (i / 14) * (L * 0.88);
    for (const sgn of [-1, 1]) {
      const m = new THREE.Mesh(relGeoZ, parian);
      m.position.set(sgn * (W * 0.5 - 0.21), H + 0.86, rz);
      g.add(m);
    }
  }
  // Dentil molding + overhanging Ionic corona cornice
  addBox(g, W + 0.05, 0.14, L + 0.18, 0, H + 1.26, 0, pentelic);
  addBox(g, W + 0.65, 0.28, L + 0.78, 0, H + 1.46, 0, pentelic);

  // East Hexastyle Ionic Porch (+Z front)
  const { geometry: ionicCol } = columnGeometry({ order: 'ionic', height: H, detail: 0.7 });
  for (let i = 0; i < 6; i++) {
    const x = -W / 2 + 0.8 + (i / 5) * (W - 1.6);
    const c = new THREE.Mesh(ionicCol, pentelic);
    c.position.set(x, 0, L / 2 - 0.7);
    c.castShadow = true;
    c.receiveShadow = true;
    g.add(c);
  }
  addRecessedPortal(g, 2.4, 4.2, 0, 0.0, -1.4 + cellaL * 0.5 + 0.02, 0, pentelic, wood, bronze);

  // Monumental North Ionic Porch (projecting -X side, tall 7.6m columns + carved North Portal!)
  const { geometry: northCol } = columnGeometry({ order: 'ionic', height: H + 1.1, detail: 0.65 });
  const nx = -W / 2 - 3.6;
  const npGrp = new THREE.Group();
  npGrp.position.set(nx + 1.2, -0.4, -5.2);
  addSteppedCrepidoma(npGrp, 5.4, 8.8, 0.0, 3, 0.30, 0.34, pentelic);
  addFoundationPodium(npGrp, 6.2, 9.6, 5.0, -0.9, marbleMaterial({ variant: 'poros' }));
  g.add(npGrp);
  const northPos = [
    [nx, -8.8], [nx, -6.4], [nx, -4.0], [nx, -1.6],
    [nx + 2.2, -8.8], [nx + 2.2, -1.6],
  ];
  for (const [px, pz] of northPos) {
    const c = new THREE.Mesh(northCol, pentelic);
    c.position.set(px, -0.4, pz);
    c.castShadow = true;
    c.receiveShadow = true;
    g.add(c);
  }
  // North Porch Ionic entablature + Eleusinian frieze + 3D ribbed Parian marble roof
  const marbleRoofRibMat = marbleMaterial({ variant: 'weathered', tint: 0xb5a387 });
  addBox(g, 5.4, 0.42, 9.0, nx + 1.2, H + 0.90, -5.2, pentelic);
  addBox(g, 5.3, 0.60, 8.9, nx + 1.2, H + 1.40, -5.2, eleusinian);
  addBox(g, 6.0, 0.34, 9.6, nx + 1.2, H + 1.85, -5.2, pentelic);
  const npRoof = add3DTiledRoof(g, 5.6, 9.2, H + 2.02, 1.25, roofMat, pentelic, {
    axis: 'X', overhang: 0.42, antefixes: true, acroteria: true, darkRoofMat: marbleRoofRibMat, timberMat: wood,
  });
  npRoof.position.set(nx + 1.2, H + 2.02, -5.2);
  // Famous monumental carved North Doorway of the Erechtheion
  addRecessedPortal(g, 2.3, 4.6, -cellaW * 0.5 - 0.02, -0.2, -5.2, -Math.PI * 0.5, pentelic, wood, bronze);

  // South Porch of the Maidens (6 REAL SDF-sculpted Caryatids on +X side overlooking Parthenon!)
  const sx = W / 2 + 1.85;
  const czMid = -4.2;
  // Moulded podium with base plinth, ashlar die & overhanging coping cornice
  addBox(g, 4.0, 0.36, 5.6, sx, 0.18, czMid, pentelic);
  addBox(g, 3.6, 1.70, 5.2, sx, 1.20, czMid, pentelic);
  addBox(g, 3.95, 0.24, 5.55, sx, 2.16, czMid, pentelic);
  const podiumTopY = 2.28;

  // 6 SDF-sculpted draped classical maiden figures (4 across +X front, 2 behind)
  const caryatidGeo = getSculptedFigureGeometry('koreStraps');
  const caryatidMat = getSculptedCaryatidMaterial();
  const caryatidPos = [
    [sx + 1.25, -6.1], [sx + 1.25, -4.85], [sx + 1.25, -3.55], [sx + 1.25, -2.3],
    [sx - 0.1, -6.1], [sx - 0.1, -2.3],
  ];
  const plinthGeo = new THREE.BoxGeometry(0.56, 0.16, 0.56);
  const kalathosGeo = new THREE.CylinderGeometry(0.28, 0.19, 0.24, 14);
  const abacusGeo = new THREE.BoxGeometry(0.56, 0.10, 0.56);
  for (const [cx, cz] of caryatidPos) {
    const pl = new THREE.Mesh(plinthGeo, pentelic);
    pl.position.set(cx, podiumTopY + 0.08, cz);
    pl.castShadow = true;
    g.add(pl);

    const maiden = new THREE.Mesh(caryatidGeo, caryatidMat);
    maiden.position.set(cx, podiumTopY + 0.16, cz);
    maiden.scale.setScalar(1.08); // ~2.16m tall sculpted Kore!
    maiden.rotation.y = Math.PI * 0.5; // Face +X toward the Parthenon!
    maiden.castShadow = true;
    maiden.receiveShadow = true;
    registerCaryatidMesh(maiden);
    g.add(maiden);

    // Carved Ionic kalathos basket capital & square abacus crowning each maiden's head
    const kal = new THREE.Mesh(kalathosGeo, parian);
    kal.position.set(cx, podiumTopY + 2.18, cz);
    g.add(kal);
    const ab = new THREE.Mesh(abacusGeo, pentelic);
    ab.position.set(cx, podiumTopY + 2.34, cz);
    g.add(ab);
  }
  // Multi-tiered Ionic entablature & coffered roof over the Caryatids (3 fasciae + disc-rosettes + dentils + corona)
  const cRoofY = podiumTopY + 2.39;
  addBox(g, 3.65, 0.24, 5.25, sx, cRoofY + 0.12, czMid, pentelic);
  addBox(g, 3.80, 0.22, 5.40, sx, cRoofY + 0.35, czMid, pentelic);
  addBox(g, 4.18, 0.26, 5.78, sx, cRoofY + 0.59, czMid, pentelic);
  // Subtle circular Ionic disc-rosettes along upper fascia of Caryatid entablature
  const discGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.06, 12);
  discGeo.rotateZ(Math.PI / 2);
  for (let i = 0; i < 6; i++) {
    const dz = czMid - 2.15 + (i / 5) * 4.30;
    const disc = new THREE.Mesh(discGeo, parian);
    disc.position.set(sx + 1.92, cRoofY + 0.35, dz);
    g.add(disc);
  }

  // Pitched 3D ribbed Parian marble roof with carved pediments, raking cornices, palmette antefixes & gilded acroteria over main cella
  add3DTiledRoof(g, W, L, H + 1.60, 1.95, roofMat, pentelic, {
    axis: 'Z', overhang: 0.48, antefixes: true, acroteria: true, darkRoofMat: marbleRoofRibMat, timberMat: wood,
  });
  for (const sgn of [-1, 1]) {
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.05, 8), gold);
    fin.position.set(0, H + 4.05, sgn * (L * 0.5 + 0.2));
    g.add(fin);
  }

  // Pandroseion walled court (-Z west of Erechtheion) with coping capstones & carved entrance gate
  addBox(g, 11.2, 2.0, 0.48, 0, 1.0, -L / 2 - 12.0, pentelic);
  addBox(g, 11.5, 0.18, 0.68, 0, 2.08, -L / 2 - 12.0, pentelic);
  for (const sxW of [-5.5, 5.5]) {
    addBox(g, 0.48, 2.0, 12.0, sxW, 1.0, -L / 2 - 6.0, pentelic);
    addBox(g, 0.68, 0.18, 12.2, sxW, 2.08, -L / 2 - 6.0, pentelic);
  }
  // Carved Pandroseion gateway pier & lintel
  addBox(g, 0.55, 2.8, 0.65, -1.6, 1.4, -L / 2 - 12.0, pentelic);
  addBox(g, 0.55, 2.8, 0.65, 1.6, 1.4, -L / 2 - 12.0, pentelic);
  addBox(g, 4.1, 0.38, 0.85, 0, 2.95, -L / 2 - 12.0, pentelic);

  return g;
}

/** Build the Propylaea (Mnesikles) + Pinakotheke North Wing + South Wing + Stepped Panathenaic West Approach. */
function buildPropylaea() {
  const spec = MONUMENTS_406BCE.propylaea;
  const g = makeSiteGroup('Propylaea', spec.enu, spec.bearingDeg, 0.5, { W: spec.W, L: spec.L, maxLift: 1.4 });
  const pentelic = marbleMaterial({ variant: 'pentelic' });
  const eleusinian = marbleMaterial({ variant: 'eleusinian' });
  const poros = marbleMaterial({ variant: 'poros' });
  const terracotta = monumentTiledRoofMaterial(0xca7f56);
  const blue = marbleMaterial({ variant: 'egyptian_blue', tint: 0x1b426a });
  const red = marbleMaterial({ variant: 'cinnabar_red', tint: 0x7d221a });
  const wood = marbleMaterial({ variant: 'timber' });
  const bronze = bronzeMaterial();
  const gold = goldMaterial();

  addFoundationPodium(g, 46, 26, 10.0, -1.1, poros);
  // 4-step marble crepidoma (with iconic dark Eleusinian top step!)
  addSteppedCrepidoma(g, 24.0, 20.0, -0.25, 3, 0.30, 0.40, pentelic);
  addBox(g, 23.6, 0.26, 19.6, 0, -0.12, 0, eleusinian);

  // Dark Eleusinian limestone dado band on central gateway walls
  addBox(g, 0.95, 1.4, 18.0, -9.8, 0.7, 0, eleusinian);
  addBox(g, 0.95, 1.4, 18.0, 9.8, 0.7, 0, eleusinian);
  addBox(g, 0.95, 7.6, 18.0, -9.8, 5.2, 0, pentelic);
  addBox(g, 0.95, 7.6, 18.0, 9.8, 5.2, 0, pentelic);

  // Hexastyle Doric outer (+Z) and inner (-Z) facades
  const { geometry: doricCol } = columnGeometry({ order: 'doric', height: 8.81, detail: 0.65 });
  const xs = [-8.6, -5.2, -1.9, 1.9, 5.2, 8.6]; // Wider central Panathenaic roadway bay!
  for (const z of [9.0, -9.0]) {
    for (const x of xs) {
      const c = new THREE.Mesh(doricCol, pentelic);
      c.position.set(x, 0, z);
      c.castShadow = true;
      c.receiveShadow = true;
      g.add(c);
    }
  }
  // Interior Ionic columns flanking the central processional passage
  const { geometry: ionicCol } = columnGeometry({ order: 'ionic', height: 9.8, detail: 0.6 });
  for (const z of [4.2, 0.0, -4.2]) {
    for (const x of [-2.4, 2.4]) {
      const c = new THREE.Mesh(ionicCol, pentelic);
      c.position.set(x, 0, z);
      c.castShadow = true;
      g.add(c);
    }
  }

  // Central Propylaea coffered marble ceiling + Doric entablature (architrave + taenia + triglyph/metope frieze + overhanging geison)
  addCofferedPorticoCeiling(g, 18.6, 17.6, 8.75, pentelic, pentelic, { step: 2.6 });
  addBox(g, 21.8, 0.72, 20.4, 0, 9.17, 0, pentelic);
  for (const sgn of [-1, 1]) {
    addBox(g, 22.0, 0.12, 0.14, 0, 9.56, sgn * 10.22, red);
    for (let i = 0; i < 11; i++) {
      const tx = -9.6 + (i / 10) * 19.2;
      addBox(g, 0.52, 0.68, 0.12, tx, 9.95, sgn * 10.20, blue);
    }
  }
  addBox(g, 21.6, 0.74, 20.2, 0, 9.92, 0, pentelic);
  addBox(g, 22.8, 0.34, 21.4, 0, 10.46, 0, pentelic);
  // Gabled 3D ribbed Pentelic marble roof with pediments, raking cornices, antefixes & gilded palmette acroteria
  const propRoofRibMat = marbleMaterial({ variant: 'weathered', tint: 0xbfb097 });
  const terracottaDark = monumentTiledRoofMaterial(0x78361f);
  add3DTiledRoof(g, 22.0, 20.6, 10.63, 2.85, pentelic, pentelic, {
    axis: 'Z', overhang: 0.60, antefixes: true, acroteria: true, darkRoofMat: propRoofRibMat, timberMat: wood,
  });
  for (const sgn of [-1, 1]) {
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.40, 1.35, 8), gold);
    fin.position.set(0, 14.0, sgn * 10.5);
    g.add(fin);
  }

  // Helper for articulated Doric Propylaea Wings (North Pinakotheke & South Wing — ZERO flat cardboard planes!)
  const { geometry: wingCol } = columnGeometry({ order: 'doric', height: 6.2, detail: 0.6 });
  const buildPropylaeaWing = ({ wx, wz, ww, wd, openSide, isPinakotheke }) => {
    const wg = new THREE.Group();
    wg.position.set(wx, 0.2, wz);

    addFoundationPodium(wg, ww + 1.0, wd + 1.0, 9.0, -1.0, poros);
    addSteppedCrepidoma(wg, ww, wd, 0.0, 3, 0.28, 0.36, pentelic);

    const wallH = 6.2;
    const t = 0.72;
    // Solid outer, back, and front walls with stepped Eleusinian orthostate base & moulded Pentelic cap
    addBox(wg, t + 0.16, 1.15, wd + 0.16, -openSide * (ww * 0.5 - t * 0.5), 0.575, 0, eleusinian);
    addBox(wg, t, wallH - 1.15, wd, -openSide * (ww * 0.5 - t * 0.5), 1.15 + (wallH - 1.15) * 0.5, 0, pentelic);
    addBox(wg, ww + 0.16, 1.15, t + 0.16, 0, 0.575, -wd * 0.5 + t * 0.5, eleusinian);
    addBox(wg, ww, wallH - 1.15, t, 0, 1.15 + (wallH - 1.15) * 0.5, -wd * 0.5 + t * 0.5, pentelic);
    addBox(wg, ww + 0.16, 1.15, t + 0.16, 0, 0.575, wd * 0.5 - t * 0.5, eleusinian);
    addBox(wg, ww, wallH - 1.15, t, 0, 1.15 + (wallH - 1.15) * 0.5, wd * 0.5 - t * 0.5, pentelic);
    // Horizontal drafted ashlar shadow-line courses & dentils wrapping the wing
    addWallArchitecturalRelief(wg, ww, wd, wallH, 0.0, pentelic, pentelic, {
      orthostateH: 1.15, courseStep: 1.25, dentils: true,
    });

    // Moulded corner & intermediate anta pilasters with stepped bases & capitals
    const wPils = [
      { x: openSide * (ww * 0.5 - 0.48), z: -wd * 0.5 + 0.48, w: 0.92, d: 0.92 },
      { x: openSide * (ww * 0.5 - 0.48), z: wd * 0.5 - 0.48, w: 0.92, d: 0.92 },
      { x: -openSide * (ww * 0.5 - 0.42), z: -wd * 0.5 + 0.42, w: 0.86, d: 0.86 },
      { x: -openSide * (ww * 0.5 - 0.42), z: wd * 0.5 - 0.42, w: 0.86, d: 0.86 },
      { x: 0, z: wd * 0.5 + 0.04, w: 0.58, d: 0.28 },
      { x: -openSide * (ww * 0.5 + 0.04), z: 0, w: 0.28, d: 0.58 },
    ];
    addMouldedAntaPilasters(wg, wPils, wallH, 0.0, pentelic);

    // Coffered ceiling inside the wing portico
    addCofferedPorticoCeiling(wg, ww - 1.6, wd - 1.6, wallH - 0.05, wood, pentelic, { step: 2.2 });

    // 3 Fluted Doric columns in antis facing the central Panathenaic approach!
    for (let i = 0; i < 3; i++) {
      const cz = -wd * 0.30 + (i / 2) * (wd * 0.60);
      const col = new THREE.Mesh(wingCol, pentelic);
      col.position.set(openSide * (ww * 0.5 - 0.55), 0, cz);
      col.castShadow = true;
      col.receiveShadow = true;
      wg.add(col);
    }

    // Pinakotheke interior partition wall with recessed bronze doorway & stone-mullioned gallery windows!
    if (isPinakotheke) {
      const innerX = openSide * (ww * 0.5 - 3.6);
      addBox(wg, 0.65, wallH, wd - 1.2, innerX, wallH * 0.5, 0, pentelic);
      addRecessedPortal(wg, 2.0, 3.8, innerX + openSide * 0.34, 0, 0, openSide > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, pentelic, wood, bronze);
      for (const wzOff of [-2.8, 2.8]) {
        addMullionedWindow(wg, 1.18, 1.75, innerX + openSide * 0.34, 3.3, wzOff, openSide > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, pentelic, bronze);
      }
      // Exterior stone-mullioned gallery windows on +Z front facade & outer flank (visible in View 1 left!)
      for (const wxOff of [-3.0, 3.0]) {
        addMullionedWindow(wg, 1.32, 1.92, wxOff, 3.65, wd * 0.5 + 0.02, 0, pentelic, bronze);
      }
      for (const wzOff of [-2.8, 2.8]) {
        addMullionedWindow(wg, 1.26, 1.85, -openSide * (ww * 0.5 + 0.02), 3.65, wzOff, openSide > 0 ? -Math.PI * 0.5 : Math.PI * 0.5, pentelic, bronze);
      }
    } else {
      // South Wing gallery window on +Z facade overlooking Nike sanctuary
      addMullionedWindow(wg, 1.24, 1.80, 0, 3.6, wd * 0.5 + 0.02, 0, pentelic, bronze);
    }

    // Full Doric Entablature: architrave + cinnabar taenia + triglyph frieze + overhanging geison
    addBox(wg, ww + 0.25, 0.56, wd + 0.25, 0, wallH + 0.28, 0, pentelic);
    addBox(wg, ww + 0.34, 0.10, wd + 0.34, 0, wallH + 0.58, 0, red);
    addBox(wg, ww + 0.16, 0.58, wd + 0.16, 0, wallH + 0.90, 0, pentelic);
    for (let i = 0; i < 6; i++) {
      const tx = -ww * 0.42 + (i / 5) * (ww * 0.84);
      addBox(wg, 0.38, 0.52, 0.10, tx, wallH + 0.90, wd * 0.5 + 0.09, blue);
    }
    for (let i = 0; i < 5; i++) {
      const tz = -wd * 0.40 + (i / 4) * (wd * 0.80);
      addBox(wg, 0.10, 0.52, 0.38, openSide * (ww * 0.5 + 0.09), wallH + 0.90, tz, blue);
    }
    addBox(wg, ww + 1.0, 0.30, wd + 1.0, 0, wallH + 1.34, 0, pentelic);

    // Pitched 3D corrugated terracotta roof with imbrex ribs, palmette antefixes, acroteria & timber rafters
    add3DTiledRoof(wg, ww, wd, wallH + 1.49, 1.75, terracotta, pentelic, {
      axis: 'X', overhang: 0.54, antefixes: true, acroteria: true, darkRoofMat: terracottaDark, timberMat: wood,
    });
    g.add(wg);
  };

  // North Wing (Pinakotheke — projecting right/north in local -X, opening toward +X central ramp!)
  buildPropylaeaWing({ wx: -17.5, wz: 4.5, ww: 13.5, wd: 12.0, openSide: 1, isPinakotheke: true });
  // South Wing (truncated by Temple of Athena Nike sanctuary, opening toward -X central ramp!)
  buildPropylaeaWing({ wx: 15.5, wz: 4.8, ww: 9.8, wd: 10.2, openSide: -1, isPinakotheke: false });

  // Monumental Stepped Panathenaic West Approach Staircase & Grooved Processional Ramp ascending toward +Z outer porch
  const nFlights = 34;
  const rampStartZ = 10.6;
  const rampLen = 62.0;
  const totalDrop = 16.5;
  const stepD = rampLen / nFlights;
  const stepH = totalDrop / nFlights;
  const stairMat = marbleMaterial({ variant: 'pentelic', tint: 0xd2c4ac });
  const rampMat = marbleMaterial({ variant: 'limestone', tint: 0xb9aa92 });

  // Solid base wedge beneath staircase so it never floats on the Acropolis West slope
  const baseRamp = new THREE.Mesh(new THREE.BoxGeometry(12.2, 4.5, rampLen + 2.0), poros);
  baseRamp.position.set(0, -totalDrop * 0.5 - 2.3, rampStartZ + rampLen * 0.5);
  baseRamp.rotation.x = Math.atan2(totalDrop, rampLen);
  baseRamp.receiveShadow = true;
  g.add(baseRamp);

  // Stepped pedestrian marble stairs on both sides + central grooved chariot/processional incline
  const stairGeo = new THREE.BoxGeometry(3.4, stepH + 0.55, stepD + 0.14);
  const stairIm = new THREE.InstancedMesh(stairGeo, stairMat, nFlights * 2);
  stairIm.castShadow = true;
  stairIm.receiveShadow = true;
  const dum = new THREE.Object3D();
  let si = 0;
  for (let i = 0; i < nFlights; i++) {
    const sy = -0.55 - i * stepH;
    const sz = rampStartZ + (i + 0.5) * stepD;
    for (const side of [-1, 1]) {
      dum.position.set(side * 4.0, sy, sz);
      dum.rotation.set(0, 0, 0);
      dum.updateMatrix();
      stairIm.setMatrixAt(si++, dum.matrix);
    }
  }
  stairIm.instanceMatrix.needsUpdate = true;
  g.add(stairIm);

  // Central grooved Panathenaic processional way (between the flanking stairs)
  const centerRamp = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.85, rampLen), rampMat);
  centerRamp.position.set(0, -totalDrop * 0.5 - 0.55, rampStartZ + rampLen * 0.5);
  centerRamp.rotation.x = Math.atan2(totalDrop, rampLen);
  centerRamp.receiveShadow = true;
  g.add(centerRamp);

  // Flanking sloped ashlar cheek walls bordering the Panathenaic staircase
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.2, rampLen + 1.0), pentelic);
    cheek.position.set(side * 6.05, -totalDrop * 0.5 + 0.25, rampStartZ + rampLen * 0.5);
    cheek.rotation.x = Math.atan2(totalDrop, rampLen);
    cheek.castShadow = true;
    cheek.receiveShadow = true;
    g.add(cheek);
  }

  return g;
}

/** Build a fluted Pre-Parthenon column drum geometry for Themistoclean North Wall spolia. */
function makeFlutedSpoliaDrumGeo(radius = 0.92, length = 3.2, flutes = 20) {
  const seg = flutes * 3;
  const geo = new THREE.CylinderGeometry(radius, radius, length, seg, 1, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > radius * 0.5) {
      const a = Math.atan2(z, x);
      const flute = Math.max(0, Math.cos(a * flutes));
      const nr = radius - 0.048 * Math.pow(flute, 1.4);
      pos.setXYZ(i, (x / r) * nr, y, (z / r) * nr);
    }
  }
  geo.rotateX(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/** Build Acropolis Kimonian (South) & Themistoclean (North, w/ fluted spolia drums) Fortification Retaining Walls. */
function buildAcropolisWalls() {
  const g = new THREE.Group();
  g.name = 'AcropolisFortificationWalls';
  const wallMat = marbleMaterial({ variant: 'poros' });
  const capMat = marbleMaterial({ variant: 'pentelic', tint: 0xd4c5ab });
  const spoliaMat = marbleMaterial({ variant: 'pentelic' });
  const flutedDrumGeo = makeFlutedSpoliaDrumGeo(0.94, 3.4, 20);

  // Verified elliptical perimeter tracing the Acropolis cliff rim
  const pts = [
    [-145, -45], [-100, -76], [-35, -82], [40, -68], [105, -42],
    [118, -5], [96, 36], [35, 56], [-45, 56], [-115, 36], [-152, 8],
  ];
  for (let i = 0; i < pts.length; i++) {
    const [x0, z0] = pts[i];
    const [x1, z1] = pts[(i + 1) % pts.length];
    if (i === pts.length - 1) continue; // Leave Western Propylaea gateway open!
    const dx = x1 - x0, dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    const hRim = Math.max(heightAt(x0, z0), heightAt(x1, z1), 146);
    const wallH = 16.5;
    const yaw = -Math.atan2(dz, dx);

    const segGrp = new THREE.Group();
    segGrp.position.set(mx, hRim + 1.6, mz);
    segGrp.rotation.y = yaw;

    // 1. Battered lower stone plinth base (wider anchor into cliff bedrock)
    addBox(segGrp, len + 2.0, 5.5, 4.0, 0, -wallH + 2.75, 0, wallMat);
    // 2. Main ashlar fortification wall shaft
    addBox(segGrp, len + 1.6, wallH - 3.5, 3.0, 0, -wallH * 0.5 + 1.75, 0, wallMat);
    // 3. Projecting chamfered string-course / overhanging cornice capstone
    addBox(segGrp, len + 1.9, 0.55, 3.65, 0, -0.25, 0, capMat);
    // 4. Low battlement parapet along outer cliff rim (+Z or -Z depending on winding -> place twin low coping rails)
    addBox(segGrp, len + 1.7, 1.05, 0.72, 0, 0.52, -1.22, wallMat);
    addBox(segGrp, len + 1.85, 0.24, 0.94, 0, 1.12, -1.22, capMat);
    addBox(segGrp, len + 1.7, 0.55, 0.60, 0, 0.28, 1.24, wallMat);

    // 5. Protruding ashlar buttresses every ~16m with stepped weatherings/caps (breaks up flat wall planes!)
    const nBut = Math.max(2, Math.floor(len / 16.5));
    for (let b = 0; b < nBut; b++) {
      const bx = -len * 0.42 + (b / Math.max(1, nBut - 1)) * (len * 0.84);
      // Lower wide buttress toe
      addBox(segGrp, 2.6, 7.5, 4.8, bx, -wallH + 3.75, 0, wallMat);
      // Upper stepped buttress shaft
      addBox(segGrp, 2.2, wallH - 7.8, 4.1, bx, -4.2, 0, wallMat);
      // Buttress capstone
      addBox(segGrp, 2.45, 0.36, 4.45, bx, -0.32, 0, capMat);
    }

    // 6. Themistoclean North Wall: embed real fluted Pre-Parthenon column drums & Doric architrave spolia!
    if (i === 1 || i === 2) {
      for (let k = 0; k < 8; k++) {
        const bx = -len * 0.42 + (k / 7) * (len * 0.84);
        const d = new THREE.Mesh(flutedDrumGeo, spoliaMat);
        d.position.set(bx, -3.6, -0.35);
        d.castShadow = true;
        d.receiveShadow = true;
        segGrp.add(d);
      }
      // Embedded marble Doric architrave & triglyph spolia course just above the drums
      addBox(segGrp, len * 0.65, 1.15, 3.35, 0, -1.65, -0.15, spoliaMat);
    }

    g.add(segGrp);
  }
  return g;
}

/** Build the historically accurate 5th-Century Periclean Theatre of Dionysus (Wooden Ikria + Earth Orchestra + Timber Skene). */
function buildPericleanTheatreOfDionysus() {
  const spec = MONUMENTS_406BCE.theatre_dionysus;
  const g = makeSiteGroup('TheatreOfDionysus5thC', spec.enu, spec.bearingDeg, 0.0);
  const timber = marbleMaterial({ variant: 'timber', tint: 0x7c5d40 });
  const earth = marbleMaterial({ variant: 'poros', tint: 0x85755e, roughness: 0.92 });
  const koilonCheek = marbleMaterial({ variant: 'poros', tint: 0x9b8a70, roughness: 0.88 });
  const poros = marbleMaterial({ variant: 'poros' });
  const red = marbleMaterial({ variant: 'cinnabar_red' });

  // Beaten-earth orchestra floor (~25m wide) on a retained terrace
  addFoundationPodium(g, 34, 30, 12.0, -0.4, poros);
  const orch = new THREE.Mesh(new THREE.CylinderGeometry(12.8, 13.5, 0.5, 24), earth);
  orch.position.set(0, 0.0, 6.0);
  orch.receiveShadow = true;
  g.add(orch);

  // Rectilinear / Trapezoidal tiered WOODEN IKRIA bleachers on solid earthen embankment ascending Acropolis S flank (-Z)
  const tiers = 16;
  for (let i = 0; i < tiers; i++) {
    const y = 0.7 + i * 0.65;
    const z = -7.5 - i * 1.15;
    const wCenter = 22.0 + i * 1.35;
    // Solid earthen/stone riser backing beneath timber bench so benches never float on steep terrain
    addBox(g, wCenter, y + 6.0, 1.20, 0, (y - 6.0) / 2, z, earth);
    addBox(g, wCenter + 0.2, 0.38, 1.05, 0, y + 0.18, z, timber);
    // Flanking angled trapezoidal timber wings
    for (const side of [-1, 1]) {
      const ww = 11.0 + i * 0.55;
      const wx = side * (wCenter / 2 + 4.4 + i * 0.2);
      const bank = new THREE.Mesh(new THREE.BoxGeometry(ww, y + 6.0, 1.15), koilonCheek);
      bank.position.set(wx, (y - 6.0) / 2, z + 3.2);
      bank.rotation.y = side * -0.52;
      bank.castShadow = false;
      bank.userData.castShadow = false;
      bank.receiveShadow = true;
      g.add(bank);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(ww + 0.2, 0.38, 1.0), timber);
      wing.position.set(wx, y + 0.18, z + 3.2);
      wing.rotation.y = side * -0.52;
      wing.castShadow = true;
      wing.receiveShadow = true;
      g.add(wing);
    }
  }

  // Articulated 5th-c. TIMBER SKENE, PROSKENION & PROJECTING PARASKENIA WINGS on stepped stone foundation (+Z)
  // Sun-aged dusty classical fresco tones (muted mineral indigo-slate, weathered Pompeian rose, dusty ochre — ZERO Lego primaries!)
  const blueBackdrop = marbleMaterial({ variant: 'egyptian_blue', tint: 0x4b5c6b });
  const skeneTimber = marbleMaterial({ variant: 'timber', tint: 0x846242 });
  const ochre = marbleMaterial({ variant: 'ochre_gold', tint: 0xaa8e62 });
  const skeneRed = marbleMaterial({ variant: 'cinnabar_red', tint: 0x7c4a3e });
  const terracotta = monumentTiledRoofMaterial(0xb57250);
  const terracottaDark = monumentTiledRoofMaterial(0xa06040);
  const trimStone = marbleMaterial({ variant: 'pentelic', tint: 0xd8c8ae });
  const bronze = bronzeMaterial();

  const skeneZ = 21.0;
  const skeneW = 22.0;
  const skeneD = 5.4;
  const skeneH = 5.6;

  // Stepped stone foundation platform
  addBox(g, skeneW + 3.6, 0.55, skeneD + 3.2, 0, 0.15, skeneZ, poros);
  addBox(g, skeneW + 2.2, 0.45, skeneD + 2.0, 0, 0.65, skeneZ, trimStone);
  const floorY = 0.88;

  // Main timber skene stage-house core with stepped timber dado & horizontal batten mouldings
  addBox(g, skeneW - 0.8, skeneH, skeneD - 0.6, 0, floorY + skeneH * 0.5, skeneZ, timber);
  addWallArchitecturalRelief(g, skeneW - 0.8, skeneD - 0.6, skeneH, floorY, poros, trimStone, {
    orthostateH: 0.95, courseStep: 1.4, dentils: false, offsetZ: skeneZ,
  });

  // Orchestra-facing (-Z) & South viewer-facing (+Z) proskenion carved timber colonnades, royal stairs & framed pinakes!
  for (const sgn of [-1, 1]) {
    const faceZ = skeneZ + sgn * (skeneD * 0.5 - 0.25);
    const colZ = skeneZ + sgn * (skeneD * 0.5 + 0.72);
    // Painted deep mineral Egyptian-blue scenic frieze backdrop
    addBox(g, skeneW - 1.6, skeneH - 1.0, 0.14, 0, floorY + skeneH * 0.52, faceZ + sgn * 0.02, blueBackdrop, false);

    // 3 Recessed Stage Doors (Central Royal Door + 2 flanking doors)
    addRecessedPortal(g, 2.5, 3.8, 0, floorY, faceZ + sgn * 0.06, sgn > 0 ? 0 : Math.PI, trimStone, skeneTimber, bronze);
    addRecessedPortal(g, 1.75, 3.1, -6.2, floorY, faceZ + sgn * 0.06, sgn > 0 ? 0 : Math.PI, trimStone, skeneTimber, bronze);
    addRecessedPortal(g, 1.75, 3.1, 6.2, floorY, faceZ + sgn * 0.06, sgn > 0 ? 0 : Math.PI, trimStone, skeneTimber, bronze);

    // Central Royal Doorway 3-step stone approach stairs descending toward orchestra & South court
    for (let st = 0; st < 3; st++) {
      const sw = 3.4 + st * 0.55;
      const sh = 0.24;
      const sy = floorY - (st + 0.5) * sh;
      const sz = faceZ + sgn * (0.95 + st * 0.42);
      addBox(g, sw, sh, 0.46, 0, sy, sz, trimStone);
    }

    // Framed painted cinnabar-red & ochre theatrical pinakes panels with projecting carved wooden mouldings
    const pinFrameGeos = [];
    for (const [px, pw, panelMat] of [[-3.2, 2.2, skeneRed], [3.2, 2.2, skeneRed], [-9.0, 2.0, ochre], [9.0, 2.0, ochre]]) {
      addBox(g, pw, 2.4, 0.14, px, floorY + 2.65, faceZ + sgn * 0.06, panelMat, false);
      // Carved moulded frame (top, bottom, left, right + miniature cornice hood)
      pinFrameGeos.push(
        makeBoxGeo(pw + 0.30, 0.16, 0.24, px, floorY + 3.92, faceZ + sgn * 0.10),
        makeBoxGeo(pw + 0.42, 0.12, 0.30, px, floorY + 4.08, faceZ + sgn * 0.14),
        makeBoxGeo(pw + 0.30, 0.16, 0.24, px, floorY + 1.38, faceZ + sgn * 0.10),
        makeBoxGeo(0.16, 2.66, 0.24, px - pw * 0.5 - 0.07, floorY + 2.65, faceZ + sgn * 0.10),
        makeBoxGeo(0.16, 2.66, 0.24, px + pw * 0.5 + 0.07, floorY + 2.65, faceZ + sgn * 0.10),
      );
    }
    const pfMesh = mergeToMesh(pinFrameGeos, skeneTimber, { castShadow: false, receiveShadow: true });
    if (pfMesh) g.add(pfMesh);

    // 8 Carved Timber Proskenion Pillars on stepped stone plinths with moulded timber capitals & brackets
    const pilStoneGeos = [];
    const pilWoodGeos = [];
    for (let i = 0; i < 8; i++) {
      const cx = -skeneW * 0.46 + (i / 7) * (skeneW * 0.92);
      pilStoneGeos.push(
        makeBoxGeo(0.64, 0.20, 0.64, cx, floorY + 0.10, colZ),
        makeBoxGeo(0.50, 0.16, 0.50, cx, floorY + 0.28, colZ),
      );
      // Chamfered shaft + necking collar + stepped timber capital + projecting corbel bracket
      pilWoodGeos.push(
        makeBoxGeo(0.36, skeneH - 0.72, 0.36, cx, floorY + 0.36 + (skeneH - 0.72) * 0.5, colZ),
        makeBoxGeo(0.46, 0.14, 0.46, cx, floorY + skeneH - 0.32, colZ),
        makeBoxGeo(0.64, 0.20, 0.64, cx, floorY + skeneH - 0.14, colZ),
        makeBoxGeo(0.28, 0.24, 0.95, cx, floorY + skeneH - 0.02, colZ - sgn * 0.22),
      );
    }
    // Overhanging timber architrave beam & carved frieze fascia
    pilWoodGeos.push(makeBoxGeo(skeneW + 1.0, 0.46, 0.62, 0, floorY + skeneH + 0.18, colZ));
    const psM = mergeToMesh(pilStoneGeos, trimStone, { castShadow: true, receiveShadow: true });
    const pwM = mergeToMesh(pilWoodGeos, skeneTimber, { castShadow: true, receiveShadow: true });
    if (psM) g.add(psM);
    if (pwM) g.add(pwM);
  }

  // Coffered timber proskenion porch ceiling + 3D corrugated terracotta gabled roof with imbrex ribs & palmette antefixes!
  const skeneRoofY = floorY + skeneH + 0.40;
  addCofferedPorticoCeiling(g, skeneW + 0.4, skeneD + 1.8, skeneRoofY - 0.12, timber, timber, { offsetZ: skeneZ, step: 2.2 });
  const skeneRoofGrp = add3DTiledRoof(g, skeneW + 1.2, skeneD + 2.2, skeneRoofY, 2.05, terracotta, trimStone, {
    axis: 'X', overhang: 0.62, antefixes: true, acroteria: true, darkRoofMat: terracottaDark, timberMat: timber,
  });
  skeneRoofGrp.position.z = skeneZ;

  // Projecting Stage-Wing PARASKENIA flanking both ±X ends of the skene (projecting toward orchestra -Z!)
  const paraW = 4.6, paraD = 5.2, paraH = skeneH - 0.4;
  for (const side of [-1, 1]) {
    const pg = new THREE.Group();
    pg.position.set(side * (skeneW * 0.5 + paraW * 0.42), 0, skeneZ - 2.6);
    addBox(pg, paraW + 0.9, 0.55, paraD + 0.9, 0, 0.15, 0, poros);
    addBox(pg, paraW + 0.4, 0.45, paraD + 0.4, 0, 0.65, 0, trimStone);
    // Solid outer & back walls + open colonnaded front toward orchestra (-Z)
    addBox(pg, 0.52, paraH, paraD, side * (paraW * 0.5 - 0.26), floorY + paraH * 0.5, 0, timber);
    addBox(pg, paraW, paraH, 0.52, 0, floorY + paraH * 0.5, paraD * 0.5 - 0.26, timber);
    // Front 3 timber proskenion pillars facing the orchestra
    for (let k = 0; k < 3; k++) {
      const px = -paraW * 0.36 + (k / 2) * (paraW * 0.72);
      addBox(pg, 0.52, 0.24, 0.52, px, floorY + 0.12, -paraD * 0.5 + 0.35, trimStone);
      addBox(pg, 0.34, paraH - 0.4, 0.34, px, floorY + paraH * 0.5, -paraD * 0.5 + 0.35, timber);
      addBox(pg, 0.54, 0.20, 0.54, px, floorY + paraH - 0.14, -paraD * 0.5 + 0.35, timber);
    }
    addBox(pg, paraW + 0.4, 0.40, paraD + 0.4, 0, floorY + paraH + 0.18, 0, timber);
    add3DTiledRoof(pg, paraW, paraD, floorY + paraH + 0.38, 1.35, terracotta, trimStone, {
      axis: 'Z', overhang: 0.48, antefixes: true, acroteria: true, darkRoofMat: terracottaDark, timberMat: timber,
    });
    g.add(pg);
  }

  // Fitted weathered Pentelic limestone Orchestra Stone Perimeter Curbing + rainwater gutter ring!
  {
    const curbSegs = 28;
    const curbR = 13.05;
    const curbGeos = [];
    const drainGeos = [];
    for (let i = 0; i < curbSegs; i++) {
      const a = (i / curbSegs) * Math.PI * 2;
      const segLen = (2 * Math.PI * curbR) / curbSegs + 0.08;
      const cg = new THREE.BoxGeometry(segLen, 0.34, 0.52);
      cg.rotateY(-a);
      cg.translate(Math.sin(a) * curbR, 0.24, 6.0 + Math.cos(a) * curbR);
      curbGeos.push(cg);

      const dg = new THREE.BoxGeometry(segLen * 0.96, 0.14, 0.42);
      dg.rotateY(-a);
      dg.translate(Math.sin(a) * (curbR - 0.52), 0.18, 6.0 + Math.cos(a) * (curbR - 0.52));
      drainGeos.push(dg);
    }
    const curbMesh = mergeToMesh(curbGeos, trimStone, { castShadow: false, receiveShadow: true, name: 'theatre:orchestra-curb' });
    const drainMesh = mergeToMesh(drainGeos, poros, { castShadow: false, receiveShadow: true, name: 'theatre:orchestra-drain' });
    if (curbMesh) g.add(curbMesh);
    if (drainMesh) g.add(drainMesh);
  }

  // Theatrical Prop & Mask Racks flanking both ends of the Skene (facing South Sanctuary court in V6!)
  {
    const maskWhite = marbleMaterial({ variant: 'parian', tint: 0xefe6d5 });
    const maskTerra = marbleMaterial({ variant: 'terracotta', tint: 0xc97b52 });
    const maskOchre = marbleMaterial({ variant: 'ochre_gold', tint: 0xdca54a });
    const costumeCrimson = marbleMaterial({ variant: 'cinnabar_red', tint: 0x9b2c24 });
    const costumePurple = marbleMaterial({ variant: 'egyptian_blue', tint: 0x5c2f63 });
    const ivyGreen = new THREE.MeshStandardNodeMaterial({ color: 0x2c4b1e, roughness: 0.84, metalness: 0.0 });
    const darkMouth = new THREE.MeshStandardNodeMaterial({ color: 0x231610, roughness: 0.92, metalness: 0.0 });

    for (const side of [-1, 1]) {
      const rack = new THREE.Group();
      rack.position.set(side * (skeneW * 0.5 + 3.6), 0.12, skeneZ + 2.8);
      rack.rotation.y = side * -0.24;

      // Cedar A-frame prop & mask rack (vertical posts, crossbars, lower prop shelf)
      const frameGeos = [
        makeBoxGeo(0.14, 2.35, 0.14, -1.65, 1.18, 0),
        makeBoxGeo(0.14, 2.35, 0.14, 1.65, 1.18, 0),
        makeBoxGeo(3.65, 0.12, 0.14, 0, 2.22, 0),
        makeBoxGeo(3.50, 0.10, 0.12, 0, 1.48, 0),
        makeBoxGeo(3.55, 0.09, 0.72, 0, 0.68, 0),
        // Angled A-frame stability feet
        makeBoxGeo(0.12, 0.12, 0.96, -1.65, 0.08, 0),
        makeBoxGeo(0.12, 0.12, 0.96, 1.65, 0.08, 0),
      ];
      const fMesh = mergeToMesh(frameGeos, skeneTimber, { castShadow: false, receiveShadow: true });
      if (fMesh) rack.add(fMesh);

      // 6 Painted Classical Tragic & Comic Theatre Masks hanging along the upper & middle rails!
      const maskSpecs = [
        { x: -1.15, y: 1.92, mat: maskWhite },
        { x: -0.45, y: 1.94, mat: maskTerra },
        { x: 0.25,  y: 1.90, mat: maskOchre },
        { x: 0.95,  y: 1.93, mat: maskWhite },
        { x: -0.82, y: 1.24, mat: maskTerra },
        { x: 0.55,  y: 1.22, mat: maskOchre },
      ];
      for (const ms of maskSpecs) {
        const face = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), ms.mat);
        face.scale.set(0.86, 1.18, 0.52);
        face.position.set(ms.x, ms.y, 0.10);
        face.castShadow = false; face.userData.castShadow = false;
        rack.add(face);
        // Open tragic/comic mouth aperture
        const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.10, 0.08), darkMouth);
        mouth.position.set(ms.x, ms.y - 0.10, 0.20);
        mouth.castShadow = false; mouth.userData.castShadow = false;
        rack.add(mouth);
      }

      // Wooden stage drums (tympana) resting on the lower prop shelf
      for (const dx of [-1.0, -0.35]) {
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.14, 14), maskOchre);
        drum.rotation.z = Math.PI * 0.5 - 0.35;
        drum.position.set(dx, 0.98, 0.05);
        drum.castShadow = false; drum.userData.castShadow = false;
        rack.add(drum);
      }

      // Draped Saffron, Crimson & Tyrian-Purple Stage Costumes hanging on the right bay!
      const robe1 = new THREE.Mesh(new THREE.BoxGeometry(0.58, 1.35, 0.24), side < 0 ? costumeCrimson : costumePurple);
      robe1.position.set(1.18, 1.46, 0.02);
      robe1.castShadow = false; robe1.userData.castShadow = false;
      rack.add(robe1);
      const robe2 = new THREE.Mesh(new THREE.BoxGeometry(0.52, 1.18, 0.22), maskOchre);
      robe2.position.set(0.18, 0.88, -0.10);
      robe2.castShadow = false; robe2.userData.castShadow = false;
      rack.add(robe2);

      // Leaning Dionysian Thyrsi (fennel staffs crowned with ivy & pine-cone finials!)
      for (let t = 0; t < 3; t++) {
        const tx = -1.42 + t * 0.22;
        const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 2.55, 6), skeneTimber);
        staff.position.set(tx, 1.25, 0.36);
        staff.rotation.x = -0.16;
        staff.rotation.z = (t - 1) * 0.08;
        staff.castShadow = false; staff.userData.castShadow = false;
        rack.add(staff);
        const cone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 0), ivyGreen);
        cone.position.set(tx + (t - 1) * 0.09, 2.52, 0.16);
        cone.castShadow = false; cone.userData.castShadow = false;
        rack.add(cone);
      }

      g.add(rack);
    }
  }

  // Flanking sacrificial bronze braziers in the orchestra
  for (const side of [-1, 1]) {
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.32, 1.2, 10), bronze);
    br.position.set(side * 10.5, 0.8, 14.5);
    g.add(br);
  }
  // Timber mechane crane arm rising above the skene
  const crane = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.35, 9.5), timber);
  crane.position.set(4.5, skeneRoofY + 2.2, 18.0);
  crane.rotation.x = 0.42;
  g.add(crane);

  return g;
}

/** Build a 4-sided pyramidal roof BufferGeometry with crisp planar-per-face UVs for clay_roof_tiles_02 PBR. */
function buildTiledPyramidRoofGeo(halfW, halfL, pyrH, tileScale = 0.42) {
  const apex = [0, pyrH, 0];
  const c0 = [-halfW, 0, halfL];
  const c1 = [halfW, 0, halfL];
  const c2 = [halfW, 0, -halfL];
  const c3 = [-halfW, 0, -halfL];
  const faces = [
    [c0, c1, apex, halfW * 2, Math.hypot(halfL, pyrH)],
    [c1, c2, apex, halfL * 2, Math.hypot(halfW, pyrH)],
    [c2, c3, apex, halfW * 2, Math.hypot(halfL, pyrH)],
    [c3, c0, apex, halfL * 2, Math.hypot(halfW, pyrH)],
  ];
  const pos = [];
  const uvArr = [];
  for (const [a, b, tip, baseLen, slopeLen] of faces) {
    pos.push(...a, ...b, ...tip);
    uvArr.push(0, 0, baseLen * tileScale, 0, baseLen * 0.5 * tileScale, slopeLen * tileScale);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvArr, 2));
  geo.computeVertexNormals();
  return geo;
}

/** Build the Odeion of Pericles (62.4 x 68.6 m hypostyle music hall with Doric perimeter portico & ribbed tiled pyramidal roof). */
function buildOdeionOfPericles() {
  const spec = MONUMENTS_406BCE.odeion_pericles;
  const g = makeSiteGroup('OdeionOfPericles', spec.enu, spec.bearingDeg, 0.5);
  const poros = marbleMaterial({ variant: 'poros' });
  const pentelic = marbleMaterial({ variant: 'pentelic', tint: 0xd4c5ab });
  const terracotta = monumentTiledRoofMaterial(0xb57250);
  const terracottaDark = monumentTiledRoofMaterial(0xa06040);
  const timber = marbleMaterial({ variant: 'timber' });
  const bronze = bronzeMaterial();
  const gold = goldMaterial();

  const W = spec.W, L = spec.L;
  const wallH = 8.4;
  addFoundationPodium(g, W + 2.4, L + 2.4, 12.0, -0.9, poros);
  addSteppedCrepidoma(g, W + 0.8, L + 0.8, 0.0, 3, 0.30, 0.42, poros);

  // Inner enclosure hall recessed behind perimeter portico with 3D orthostate, ashlar courses, pilasters & clerestory windows!
  const innerW = W - 5.2;
  const innerL = L - 5.2;
  addBox(g, innerW, wallH, innerL, 0, wallH * 0.5, 0, poros);
  addWallArchitecturalRelief(g, innerW, innerL, wallH, 0.0, poros, pentelic, {
    orthostateH: 1.25, courseStep: 1.45, dentils: true,
  });

  // Moulded exterior stone pilasters along all 4 enclosure walls + recessed clerestory gallery windows + portals
  const odPils = [];
  for (let i = 0; i <= 8; i++) {
    const px = -innerW * 0.48 + (i / 8) * (innerW * 0.96);
    odPils.push({ x: px, z: innerL * 0.5 + 0.14, w: 0.76, d: 0.36 });
    odPils.push({ x: px, z: -innerL * 0.5 - 0.14, w: 0.76, d: 0.36 });
  }
  for (let i = 1; i < 8; i++) {
    const pz = -innerL * 0.48 + (i / 8) * (innerL * 0.96);
    odPils.push({ x: -innerW * 0.5 - 0.14, z: pz, w: 0.36, d: 0.76 });
    odPils.push({ x: innerW * 0.5 + 0.14, z: pz, w: 0.36, d: 0.76 });
  }
  addMouldedAntaPilasters(g, odPils, wallH, 0.0, pentelic);
  // Recessed stone-mullioned clerestory windows on South (+Z) & West (-X) faces (visible in V6!)
  for (const wx of [-20, -12, 12, 20]) {
    addMullionedWindow(g, 1.65, 2.1, wx, 5.2, innerL * 0.5 + 0.04, 0, pentelic, bronze);
  }
  for (const wz of [-20, -10, 10, 20]) {
    addMullionedWindow(g, 1.65, 2.1, -innerW * 0.5 - 0.04, 5.2, wz, -Math.PI * 0.5, pentelic, bronze);
  }
  addRecessedPortal(g, 3.6, 5.2, 0, 0, innerL * 0.5 + 0.04, 0, pentelic, timber, bronze);
  addRecessedPortal(g, 3.2, 4.8, -innerW * 0.5 - 0.04, 0, 0, -Math.PI * 0.5, pentelic, timber, bronze);

  // Perimeter Doric Portico Colonnade (clean chiseled Parian/Pentelic stone — ZERO dark blotchy veins!)
  const odeionColMat = marbleMaterial({ variant: 'parian', tint: 0xe0d3bd });
  const { geometry: dCol } = columnGeometry({ order: 'doric', height: wallH - 1.2, detail: 0.45 });
  const colPositions = [];
  const nFront = 12;
  for (let i = 0; i < nFront; i++) {
    const cx = -W * 0.48 + (i / (nFront - 1)) * (W * 0.96);
    colPositions.push([cx, L * 0.48]);
    colPositions.push([cx, -L * 0.48]);
  }
  const nSide = 12;
  for (let i = 1; i < nSide - 1; i++) {
    const cz = -L * 0.48 + (i / (nSide - 1)) * (L * 0.96);
    colPositions.push([-W * 0.48, cz]);
    colPositions.push([W * 0.48, cz]);
  }
  const colIm = new THREE.InstancedMesh(dCol, odeionColMat, colPositions.length);
  colIm.castShadow = true;
  colIm.receiveShadow = true;
  const dum = new THREE.Object3D();
  for (let i = 0; i < colPositions.length; i++) {
    dum.position.set(colPositions[i][0], 0, colPositions[i][1]);
    dum.updateMatrix();
    colIm.setMatrixAt(i, dum.matrix);
  }
  colIm.instanceMatrix.needsUpdate = true;
  g.add(colIm);

  // Continuous moulded stone architrave, frieze & deep overhanging cornice
  addBox(g, W + 0.4, 0.72, L + 0.4, 0, wallH - 0.84, 0, pentelic);
  addBox(g, W + 0.2, 0.65, L + 0.2, 0, wallH - 0.16, 0, poros);
  addBox(g, W + 1.8, 0.42, L + 1.8, 0, wallH + 0.38, 0, pentelic);

  // Iconic Steep Multi-Tiered 3D Corrugated Tiled Pyramidal Roof (split at midFrac=0.56 -> ZERO upper-tier moire!)
  const pyrH = 14.5;
  const eaveY = wallH + 0.58;
  const peakY = eaveY + pyrH;
  add3DPyramidalTiledRoof(g, W, L, eaveY, pyrH, terracotta, pentelic, {
    overhang: 1.05, ribPitch: 1.65, antefixes: true, darkRoofMat: terracottaDark, timberMat: timber, stopFrac: 0.90, midFrac: 0.56,
  });

  // Stepped mid-roof timber eaves collar / clerestory ventilation ring
  const midY = eaveY + pyrH * 0.56;
  const midW = W * 0.46, midL = L * 0.46;
  addBox(g, midW, 1.35, midL, 0, midY, 0, timber);
  addBox(g, midW + 1.4, 0.38, midL + 1.4, 0, midY + 0.85, 0, pentelic);

  // Crowning Louvered Timber Oculus Lantern + 3D Ribbed Pyramidal Tiled Roof Cap & Gilded Finial
  const lanY = peakY - 1.2;
  addBox(g, 7.6, 2.4, 7.6, 0, lanY + 1.2, 0, timber);
  addBox(g, 8.6, 0.36, 8.6, 0, lanY + 2.55, 0, pentelic);
  add3DPyramidalTiledRoof(g, 8.0, 8.0, lanY + 2.72, 3.2, terracotta, pentelic, {
    overhang: 0.65, ribPitch: 0.95, antefixes: true, darkRoofMat: terracottaDark, timberMat: timber, stopFrac: 0.94,
  });
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.4, 8), gold);
  fin.position.set(0, lanY + 6.4, 0);
  g.add(fin);

  return g;
}

/** Build the Agora Tholos / Skias (18.3m dia. Prytaneis hall with crepidoma, pilasters, framed windows, ribbed roof & East porch). */
function buildAgoraTholos() {
  const spec = MONUMENTS_406BCE.tholos;
  const g = makeSiteGroup('AgoraTholos', spec.enu, spec.bearingDeg, 0.3);
  const poros = marbleMaterial({ variant: 'poros' });
  const pentelic = marbleMaterial({ variant: 'pentelic' });
  const terracotta = monumentTiledRoofMaterial(0xca7f56);
  const terracottaDark = marbleMaterial({ variant: 'terracotta', tint: 0x76341d });
  const red = marbleMaterial({ variant: 'cinnabar_red', tint: 0x7e241c });
  const blue = marbleMaterial({ variant: 'egyptian_blue', tint: 0x1e476e });
  const wood = marbleMaterial({ variant: 'timber' });
  const bronze = bronzeMaterial();
  const gold = goldMaterial();

  const R = spec.radius;
  addFoundationPodium(g, R * 2.2, R * 2.2, 5.0, -0.75, poros);
  // 3-step circular crepidoma
  for (let i = 0; i < 3; i++) {
    const sr = R + (2 - i) * 0.42 + 0.15;
    const st = new THREE.Mesh(new THREE.CylinderGeometry(sr, sr, 0.28, 36), pentelic);
    st.position.y = -0.58 + i * 0.28;
    st.castShadow = true;
    st.receiveShadow = true;
    g.add(st);
  }

  // Circular stone rotunda drum + cinnabar dado + moulded base & entablature cornice
  const wallH = 5.6;
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(R, R, wallH, 36), poros);
  cyl.position.y = wallH * 0.5 + 0.12;
  cyl.castShadow = true;
  cyl.receiveShadow = true;
  g.add(cyl);
  const dado = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.08, R + 0.08, 1.05, 36), red);
  dado.position.y = 0.65;
  g.add(dado);
  const architrave = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.16, R + 0.12, 0.42, 36), pentelic);
  architrave.position.y = wallH + 0.15;
  g.add(architrave);
  const cornice = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.52, R + 0.24, 0.34, 36), pentelic);
  cornice.position.y = wallH + 0.52;
  cornice.castShadow = true;
  g.add(cornice);

  // Rhythmic stone pilasters & framed shuttered windows around the rotunda (skipping East porch angle = 0)
  const nBays = 12;
  for (let i = 0; i < nBays; i++) {
    const a = (i / nBays) * Math.PI * 2;
    // Pilaster between windows
    const pa = a + Math.PI / nBays;
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.42, wallH, 0.24), pentelic);
    pil.position.set(Math.cos(pa) * (R + 0.04), wallH * 0.5 + 0.12, Math.sin(pa) * (R + 0.04));
    pil.rotation.y = -pa + Math.PI * 0.5;
    pil.castShadow = true;
    g.add(pil);

    if (i === 0) continue; // East entrance porch sits at angle 0 (+X)
    const wg = new THREE.Group();
    wg.position.set(Math.cos(a) * R, 3.25, Math.sin(a) * R);
    wg.rotation.y = -a + Math.PI * 0.5;
    addBox(wg, 1.12, 1.82, 0.18, 0, 0, 0.02, blue);
    addBox(wg, 1.48, 0.20, 0.32, 0, 1.02, 0.08, pentelic); // lintel
    addBox(wg, 1.44, 0.16, 0.28, 0, -0.98, 0.06, pentelic); // sill
    g.add(wg);
  }

  // Projecting East Prostyle Doric Entrance Porch (+X)
  const porchGrp = new THREE.Group();
  porchGrp.position.set(R + 1.1, 0.12, 0);
  porchGrp.rotation.y = Math.PI * 0.5;
  addSteppedCrepidoma(porchGrp, 5.2, 3.2, 0.0, 3, 0.28, 0.30, pentelic);
  const { geometry: thCol } = columnGeometry({ order: 'doric', height: wallH - 0.4, detail: 0.55 });
  for (const cx of [-2.0, -0.7, 0.7, 2.0]) {
    const c = new THREE.Mesh(thCol, pentelic);
    c.position.set(cx, 0, 1.15);
    c.castShadow = true;
    porchGrp.add(c);
  }
  addBox(porchGrp, 5.4, 0.65, 3.4, 0, wallH - 0.05, 0, pentelic);
  addGabledRoof(porchGrp, 5.4, 3.6, wallH + 0.28, 1.15, terracotta, pentelic, { axis: 'Z', overhang: 0.35, antefixes: false });
  addRecessedPortal(porchGrp, 1.9, 3.4, 0, 0, -1.05, 0, pentelic, wood, bronze);
  g.add(porchGrp);

  // Conical 3D ribbed terracotta roof with 32 radial imbrex ribs, sculpted eave palmette antefixes & gilded finial
  const roofH = 4.4;
  const roofBaseY = wallH + 0.68;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(R + 1.05, roofH, 36), terracotta);
  roof.position.y = roofBaseY + roofH * 0.5;
  roof.castShadow = true;
  roof.receiveShadow = true;
  g.add(roof);
  const thRibGeos = [];
  const thAntGeos = [];
  const thAntProto = makeAntefixGeo(0.20, 0.28, 0.10);
  const thM = new THREE.Matrix4();
  const thQ = new THREE.Quaternion();
  const thUp = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    const p0 = new THREE.Vector3(Math.cos(a) * (R + 1.02), roofBaseY, Math.sin(a) * (R + 1.02));
    const p1 = new THREE.Vector3(0, roofBaseY + roofH, 0);
    const mid = p0.clone().add(p1).multiplyScalar(0.5);
    const rg = new THREE.BoxGeometry(0.14, 0.12, p0.distanceTo(p1));
    thM.lookAt(p0, p1, thUp);
    thQ.setFromRotationMatrix(thM);
    rg.applyQuaternion(thQ);
    rg.translate(mid.x, mid.y + 0.04, mid.z);
    thRibGeos.push(rg);

    const ag = thAntProto.clone();
    ag.rotateY(-a + Math.PI * 0.5);
    ag.translate(Math.cos(a) * (R + 0.98), roofBaseY + 0.02, Math.sin(a) * (R + 0.98));
    thAntGeos.push(ag);
  }
  thAntProto.dispose();
  const thRibMesh = mergeToMesh(thRibGeos, terracottaDark, { castShadow: false, receiveShadow: true });
  const thAntMesh = mergeToMesh(thAntGeos, pentelic, { castShadow: false, receiveShadow: true });
  if (thRibMesh) g.add(thRibMesh);
  if (thAntMesh) g.add(thAntMesh);
  const finial = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.35, 10), gold);
  finial.position.y = roofBaseY + roofH + 0.55;
  g.add(finial);
  return g;
}

/** Build Pnyx Phase I (strictly North-Northeast facing natural rock slope + lower northern retaining wall + bema). */
function buildPnyxPhase1() {
  const spec = MONUMENTS_406BCE.pnyx_phase_1;
  const g = makeSiteGroup('PnyxPhase1', spec.enu, spec.bearingDeg, 0.2);
  const limestone = marbleMaterial({ variant: 'limestone' });
  const marble = marbleMaterial({ variant: 'pentelic' });

  // Lower northern retaining terrace wall (along +Z = NNE edge of auditorium)
  addBox(g, 64.0, 4.5, 2.4, 0, -1.2, 22.0, limestone);
  // Stepped rock-cut speaker's Bema at the lower northern edge (orator faces SSW uphill across 5k-6k citizens!)
  addBox(g, 7.2, 1.4, 5.0, 0, 0.7, 18.0, marble);
  addBox(g, 5.4, 0.9, 3.6, 0, 1.85, 18.0, marble);
  // Stone altar of Zeus Agoraios near the bema
  addBox(g, 2.2, 1.2, 1.4, -7.0, 0.6, 17.5, marble);
  return g;
}

/** Build the Unfinished Peisistratid Temple of Olympian Zeus (massive 108x41m poros platform + scattered unfluted drums). */
function buildUnfinishedOlympieion() {
  const spec = MONUMENTS_406BCE.olympieion_unfinished;
  const g = makeSiteGroup('UnfinishedOlympieion406BCE', spec.enu, spec.bearingDeg, 0.5);
  const poros = marbleMaterial({ variant: 'poros' });
  const limestone = marbleMaterial({ variant: 'limestone' });

  // Massive Peisistratid foundation terrace & 3-step poros crepidoma (abandoned 510 BCE!)
  addFoundationPodium(g, spec.W, spec.L, 9.0, 0, limestone);
  addBox(g, spec.W + 2.4, 0.6, spec.L + 2.4, 0, 0.3, 0, poros);
  addBox(g, spec.W + 1.2, 0.6, spec.L + 1.2, 0, 0.9, 0, poros);
  addBox(g, spec.W, 0.6, spec.L, 0, 1.5, 0, poros);

  // Scattered unfluted giant poros Doric column drums (~2.3m dia.) left standing/fallen on the empty platform
  const drumGeo = new THREE.CylinderGeometry(1.15, 1.18, 1.55, 18);
  const rnd = mulberry32(4060510);
  const drumPositions = [
    [-16, -42, 2], [-16, -34, 1], [-16, 36, 3], [16, -40, 2], [16, 40, 1],
    [-10, -48, 1], [10, -48, 2], [16, 12, 2], [-16, 4, 1], [0, 48, 1],
  ];
  for (const [dx, dz, stack] of drumPositions) {
    for (let s = 0; s < stack; s++) {
      const m = new THREE.Mesh(drumGeo, poros);
      m.position.set(dx, 1.8 + 0.77 + s * 1.55, dz);
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
    }
  }
  // A few fallen drums lying on their sides
  for (let i = 0; i < 8; i++) {
    const m = new THREE.Mesh(drumGeo, poros);
    m.position.set((rnd() - 0.5) * 30, 2.95, (rnd() - 0.5) * 86);
    m.rotation.z = Math.PI / 2;
    m.rotation.y = rnd() * Math.PI;
    m.castShadow = true;
    g.add(m);
  }
  return g;
}

/** Build the Chalkotheke (406 BCE Bronze Treasury Hall — 3D orthostate, drafted ashlar, moulded pilasters, clerestory windows & 3D tiled roof). */
function buildChalkotheke() {
  const spec = MONUMENTS_406BCE.chalkotheke;
  const g = makeSiteGroup('Chalkotheke', spec.enu, spec.bearingDeg, 0.35, { W: spec.W, L: spec.L, maxLift: 2.2 });
  const poros = marbleMaterial({ variant: 'poros' });
  const pentelic = marbleMaterial({ variant: 'pentelic', tint: 0xd8c9b0 });
  const terracotta = monumentTiledRoofMaterial(0xb57250);
  const terracottaDark = monumentTiledRoofMaterial(0xa06040);
  const wood = marbleMaterial({ variant: 'timber' });
  const bronze = bronzeMaterial();

  const W = spec.W, L = spec.L, H = 6.2;
  addFoundationPodium(g, W + 1.8, L + 1.8, 10.5, -0.8, poros);
  addSteppedCrepidoma(g, W, L, 0.0, 3, 0.28, 0.36, pentelic);

  // Main ashlar treasury hall body + 3D stepped orthostate plinth, drafted ashlar courses & dentils!
  addBox(g, W, H, L, 0, H * 0.5, 0, poros);
  addWallArchitecturalRelief(g, W, L, H, 0.0, poros, pentelic, {
    orthostateH: 1.15, courseStep: 1.22, dentils: true,
  });

  // Moulded projecting stone anta pilasters with stepped bases & capitals along all 4 walls
  const chPils = [];
  const nL = 9;
  for (let i = 0; i <= nL; i++) {
    const pz = -L * 0.5 + 0.45 + (i / nL) * (L - 0.9);
    chPils.push({ x: -W * 0.5 - 0.10, z: pz, w: 0.30, d: 0.72 });
    chPils.push({ x: W * 0.5 + 0.10, z: pz, w: 0.30, d: 0.72 });
  }
  const nW = 4;
  for (let i = 1; i < nW; i++) {
    const px = -W * 0.5 + 0.45 + (i / nW) * (W - 0.9);
    chPils.push({ x: px, z: -L * 0.5 - 0.10, w: 0.72, d: 0.30 });
    chPils.push({ x: px, z: L * 0.5 + 0.10, w: 0.72, d: 0.30 });
  }
  addMouldedAntaPilasters(g, chPils, H, 0.0, pentelic);

  // Recessed stone-mullioned clerestory treasury windows between pilasters along North (-X) & South (+X) faces (visible in V2 right!)
  for (let i = 0; i < nL; i++) {
    if (i === 4) continue; // Keep central portal bay clear
    const wz = -L * 0.5 + 0.45 + ((i + 0.5) / nL) * (L - 0.9);
    addMullionedWindow(g, 1.38, 1.65, -W * 0.5 - 0.02, 4.15, wz, -Math.PI * 0.5, pentelic, bronze);
    addMullionedWindow(g, 1.38, 1.65, W * 0.5 + 0.02, 4.15, wz, Math.PI * 0.5, pentelic, bronze);
  }
  for (const wxOff of [-3.8, 3.8]) {
    addMullionedWindow(g, 1.32, 1.60, wxOff, 4.15, -L * 0.5 - 0.02, Math.PI, pentelic, bronze);
  }

  // Moulded architrave, frieze & overhanging geison cornice
  addBox(g, W + 0.38, 0.44, L + 0.38, 0, H + 0.22, 0, pentelic);
  addBox(g, W + 0.24, 0.48, L + 0.24, 0, H + 0.68, 0, poros);
  addBox(g, W + 1.12, 0.32, L + 1.12, 0, H + 1.06, 0, pentelic);

  // Recessed monumental bronze-studded treasury doors on North face (-X in local coords since bearing=78° faces ENE)
  addRecessedPortal(g, 3.0, 4.4, -W * 0.5 - 0.04, 0.0, 0, -Math.PI * 0.5, pentelic, wood, bronze);
  addRecessedPortal(g, 2.6, 4.0, 0, 0.0, L * 0.5 + 0.04, 0, pentelic, wood, bronze);

  // Overhanging 3D corrugated gabled terracotta roof with imbrex ribs, palmette antefixes, acroteria & timber rafters
  add3DTiledRoof(g, W, L, H + 1.22, 2.35, terracotta, pentelic, {
    axis: 'Z', overhang: 0.62, antefixes: true, acroteria: true, darkRoofMat: terracottaDark, timberMat: wood,
  });
  return g;
}

/** Build an articulated Classical civic building or walled sanctuary courtyard (ZERO flat cardboard walls!). */
function buildCivicHall({ name, enu, bearingDeg, W, L, H = 5.8, variant = 'poros', courtyard = false, porch = false }) {
  const g = makeSiteGroup(name, enu, bearingDeg, 0.3, { W, L, maxLift: 2.2 });
  const stone = marbleMaterial({ variant });
  const trim = marbleMaterial({ variant: 'pentelic', tint: 0xd0c0a6 });
  const roof = monumentTiledRoofMaterial(0xc97e56);
  const darkRoof = monumentTiledRoofMaterial(0x8d4a2d);
  const wood = marbleMaterial({ variant: 'timber' });
  const bronze = bronzeMaterial();
  addFoundationPodium(g, W + 1.2, L + 1.2, 9.5, -0.6, marbleMaterial({ variant: 'limestone' }));

  if (courtyard) {
    // Articulated walled precinct / peristyle courtyard with stepped orthostate plinth, pilasters, coping & gateway portal
    addSteppedCrepidoma(g, W, L, 0.0, 2, 0.24, 0.30, trim);
    const t = 1.1;
    addBox(g, W, H, t, 0, H / 2, -L / 2 + t / 2, stone);
    addBox(g, W, H, t, 0, H / 2, L / 2 - t / 2, stone);
    addBox(g, t, H, L, -W / 2 + t / 2, H / 2, 0, stone);
    addBox(g, t, H, L, W / 2 - t / 2, H / 2, 0, stone);
    addWallArchitecturalRelief(g, W, L, H, 0.0, stone, trim, { orthostateH: Math.min(0.95, H * 0.32), courseStep: 1.35, dentils: false });
    // Moulded stone coping & pitched terracotta wall-caps
    addBox(g, W + 0.35, 0.22, t + 0.35, 0, H + 0.11, -L / 2 + t / 2, trim);
    addBox(g, W + 0.35, 0.22, t + 0.35, 0, H + 0.11, L / 2 - t / 2, trim);
    addBox(g, t + 0.35, 0.22, L + 0.35, -W / 2 + t / 2, H + 0.11, 0, trim);
    addBox(g, t + 0.35, 0.22, L + 0.35, W / 2 - t / 2, H + 0.11, 0, trim);
    addBox(g, W + 0.5, 0.36, t + 0.55, 0, H + 0.38, -L / 2 + t / 2, roof);
    addBox(g, W + 0.5, 0.36, t + 0.55, 0, H + 0.38, L / 2 - t / 2, roof);
    // Pedimented entry gateway on +Z front wall
    addRecessedPortal(g, Math.min(2.4, W * 0.24), Math.min(3.0, H * 0.78), 0, 0, L / 2 + 0.04, 0, trim, wood, bronze);
  } else {
    addSteppedCrepidoma(g, W, L, 0.0, 3, 0.26, 0.34, trim);
    addBox(g, W, H, L, 0, H / 2, 0, stone);
    addWallArchitecturalRelief(g, W, L, H, 0.0, stone, trim, {
      orthostateH: 1.12, courseStep: 1.25, dentils: true,
    });
    // Moulded corner & bay anta pilasters with stepped bases & projecting capitals
    const cvPils = [];
    const nX = Math.max(2, Math.round(W / 5.5));
    for (let i = 0; i <= nX; i++) {
      const px = -W * 0.5 + 0.35 + (i / nX) * (W - 0.7);
      cvPils.push({ x: px, z: -L * 0.5 - 0.08, w: 0.56, d: 0.26 });
      cvPils.push({ x: px, z: L * 0.5 + 0.08, w: 0.56, d: 0.26 });
    }
    const nZ = Math.max(2, Math.round(L / 5.5));
    for (let i = 1; i < nZ; i++) {
      const pz = -L * 0.5 + 0.35 + (i / nZ) * (L - 0.7);
      cvPils.push({ x: -W * 0.5 - 0.08, z: pz, w: 0.26, d: 0.56 });
      cvPils.push({ x: W * 0.5 + 0.08, z: pz, w: 0.26, d: 0.56 });
    }
    addMouldedAntaPilasters(g, cvPils, H, 0.0, trim);

    // Recessed stone-mullioned clerestory windows on side walls (breaks up Metroon/Bouleuterion walls in V3!)
    if (H >= 5.0 && L >= 14.0) {
      for (let i = 0; i < Math.min(4, nZ); i++) {
        const wz = -L * 0.5 + 0.35 + ((i + 0.5) / nZ) * (L - 0.7);
        addMullionedWindow(g, 1.28, 1.65, -W * 0.5 - 0.02, H * 0.62, wz, -Math.PI * 0.5, trim, bronze);
        addMullionedWindow(g, 1.28, 1.65, W * 0.5 + 0.02, H * 0.62, wz, Math.PI * 0.5, trim, bronze);
      }
    }

    // Moulded stone entablature & overhanging cornice
    addBox(g, W + 0.32, 0.42, L + 0.32, 0, H + 0.21, 0, trim);
    addBox(g, W + 0.94, 0.28, L + 0.94, 0, H + 0.56, 0, trim);
    // Overhanging 3D corrugated gabled terracotta roof with imbrex ribs, palmette antefixes, acroteria & timber rafters
    add3DTiledRoof(g, W, L, H + 0.70, Math.min(2.8, W * 0.17), roof, trim, {
      axis: 'Z', overhang: 0.56, antefixes: true, acroteria: true, darkRoofMat: darkRoof, timberMat: wood,
    });
    // Recessed bronze-studded portal
    addRecessedPortal(g, Math.min(2.6, W * 0.22), Math.min(3.8, H * 0.65), 0, 0, L * 0.5 + 0.04, 0, trim, wood, bronze);

    // Optional prostyle Doric columned front porch (New & Old Bouleuterion / Metroon!)
    if (porch) {
      const pD = 4.0;
      const pW = Math.min(W * 0.75, 13.5);
      const pg = new THREE.Group();
      pg.position.set(0, 0, L * 0.5 + pD * 0.5);
      addFoundationPodium(pg, pW + 1.0, pD + 1.0, 6.0, -0.6, marbleMaterial({ variant: 'limestone' }));
      addSteppedCrepidoma(pg, pW, pD, 0.0, 3, 0.26, 0.32, trim);
      const { geometry: pCol } = columnGeometry({ order: 'doric', height: H - 0.2, detail: 0.55 });
      const nC = Math.max(4, Math.round(pW / 2.6));
      for (let i = 0; i < nC; i++) {
        const cx = -pW * 0.44 + (i / (nC - 1)) * (pW * 0.88);
        const cm = new THREE.Mesh(pCol, trim);
        cm.position.set(cx, 0, pD * 0.5 - 0.55);
        cm.castShadow = true;
        pg.add(cm);
      }
      addCofferedPorticoCeiling(pg, pW - 0.8, pD - 0.6, H - 0.22, wood, wood, { step: 2.0 });
      addBox(pg, pW + 0.3, 0.55, pD + 0.2, 0, H + 0.08, 0, trim);
      addBox(pg, pW + 0.85, 0.26, pD + 0.75, 0, H + 0.48, 0, trim);
      add3DTiledRoof(pg, pW, pD + 0.4, H + 0.61, Math.min(1.85, pW * 0.16), roof, trim, {
        axis: 'Z', overhang: 0.44, antefixes: true, acroteria: true, darkRoofMat: darkRoof, timberMat: wood,
      });
      g.add(pg);
    }
  }
  return g;
}

/**
 * Carved Classical Marble Planter Boxes overflowing with blue-purple Mediterranean blooms & trailing ivy
 * (inspired by AC Odyssey Temple of Hephaestus `ac_landmarks_01.jpg` & `media/shot2.jpg`).
 * Strictly 4 InstancedMeshes, castShadow = false & userData.castShadow = false!
 */
function buildCarvedMonumentPlanterBoxes() {
  const g = new THREE.Group();
  g.name = 'monument-carved-flower-planters';

  const marble = marbleMaterial({ variant: 'parian', tint: 0xe4d7c1 });
  const giltRelief = goldMaterial({ color: new THREE.Color(0xc49c48), roughness: 0.36 });
  const leafMat = new THREE.MeshStandardNodeMaterial({ color: 0x3f5b34, roughness: 0.84, metalness: 0.0, side: THREE.DoubleSide });
  const bloomMat = new THREE.MeshStandardNodeMaterial({ color: 0x6f7ec8, roughness: 0.72, metalness: 0.0, side: THREE.DoubleSide });
  const soilMat = new THREE.MeshStandardNodeMaterial({ color: 0x3b3024, roughness: 0.96, metalness: 0.0 });

  // 1. Carved marble planter box with stepped chamfered plinth, recessed relief panels & overhanging cornice rim
  const W = 2.45, D = 1.08, H = 0.92;
  const boxGeos = [
    makeBoxGeo(W + 0.34, 0.16, D + 0.34, 0, 0.08, 0),       // stepped bottom plinth
    makeBoxGeo(W + 0.18, 0.10, D + 0.18, 0, 0.21, 0),       // chamfered torus molding
    makeBoxGeo(W,        H - 0.36, D,    0, 0.26 + (H - 0.36) * 0.5, 0), // main carved die
    makeBoxGeo(W + 0.18, 0.09, D + 0.18, 0, H - 0.10, 0),   // necking astragal
    makeBoxGeo(W + 0.34, 0.14, D + 0.34, 0, H + 0.01, 0),   // overhanging moulded cornice rim
  ];
  // Corner carved pilasters
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      boxGeos.push(makeBoxGeo(0.18, H - 0.30, 0.18, sx * (W * 0.5 - 0.05), 0.26 + (H - 0.30) * 0.5, sz * (D * 0.5 - 0.05)));
    }
  }
  const planterGeo = mergeToMesh(boxGeos, marble)?.geometry;

  // 2. Sculpted gilded bronze relief frieze plaques along front & back faces (like ac_landmarks_01.jpg!)
  const reliefGeos = [];
  for (const sz of [-1, 1]) {
    reliefGeos.push(makeBoxGeo(W - 0.34, 0.05, 0.05, 0, 0.72, sz * (D * 0.5 + 0.02)));
    reliefGeos.push(makeBoxGeo(W - 0.34, 0.05, 0.05, 0, 0.36, sz * (D * 0.5 + 0.02)));
    // Rhythmic relief figures / chariot medallions along frieze
    for (let k = -3; k <= 3; k++) {
      reliefGeos.push(makeBoxGeo(0.16, 0.28, 0.07, k * 0.28, 0.54, sz * (D * 0.5 + 0.03), 0, 0, (k % 2) * 0.08));
    }
  }
  const reliefGeo = mergeToMesh(reliefGeos, giltRelief)?.geometry;

  // 3. Soil bed inside planter rim
  const soilGeo = makeBoxGeo(W - 0.12, 0.08, D - 0.12, 0, H + 0.05, 0);

  // 4. Feathery olive/rosemary foliage sprays + trailing ivy tendrils draping over the carved stone rim
  const rnd = mulberry32(406881);
  const leafGeos = [];
  const bloomGeos = [];
  for (let i = 0; i < 42; i++) {
    const lx = (rnd() - 0.5) * (W - 0.24);
    const lz = (rnd() - 0.5) * (D - 0.20);
    const lh = 0.22 + rnd() * 0.36;
    const leaf = new THREE.TetrahedronGeometry(0.13 + rnd() * 0.06, 0);
    leaf.scale(1.55, 0.38, 0.82);
    leaf.rotateX((rnd() - 0.5) * 0.85);
    leaf.rotateY(rnd() * Math.PI * 2);
    leaf.rotateZ((rnd() - 0.5) * 0.75);
    leaf.translate(lx, H + 0.10 + lh * 0.65, lz);
    leafGeos.push(leaf);
  }
  // Trailing ivy garlands cascading down front & back stone sides
  for (let t = 0; t < 12; t++) {
    const sx = (t / 11 - 0.5) * (W - 0.26);
    const sz = (t % 2 === 0 ? 1 : -1) * (D * 0.5 + 0.17);
    const steps = 4 + (t % 3);
    for (let s = 0; s < steps; s++) {
      const iv = new THREE.TetrahedronGeometry(0.085, 0);
      iv.scale(1.3, 0.42, 0.7);
      iv.rotateY(t * 1.1 + s * 0.6);
      iv.rotateZ(0.45 * (t % 2 === 0 ? 1 : -1));
      iv.translate(sx + Math.sin(s * 1.2) * 0.06, H + 0.02 - s * 0.14, sz + (t % 2 === 0 ? 0.03 : -0.03));
      leafGeos.push(iv);
    }
  }
  // Blue-purple Mediterranean flower spikes (lavender/agapanthus/rosemary blooms matching ac_landmarks_01.jpg!)
  for (let b = 0; b < 34; b++) {
    const bx = (rnd() - 0.5) * (W - 0.26);
    const bz = (rnd() - 0.5) * (D - 0.22);
    const bh = H + 0.28 + rnd() * 0.34;
    const fl = new THREE.DodecahedronGeometry(0.068 + rnd() * 0.035, 0);
    fl.scale(1.15, 0.85, 1.15);
    fl.translate(bx, bh, bz);
    bloomGeos.push(fl);
  }
  const leafGeo = mergeToMesh(leafGeos, leafMat)?.geometry;
  const bloomGeo = mergeToMesh(bloomGeos, bloomMat)?.geometry;

  // Curated placements flanking Stoa of Zeus, Royal Stoa, Hephaisteion, Parthenon & Propylaea (100% clear of V4 Herm!)
  const spots = [
    // Flanking Stoa of Zeus Eleutherios front terrace (V4!)
    { pos: [-390.8, -495.5], ry: Math.PI * 0.5 },
    { pos: [-390.8, -486.0], ry: Math.PI * 0.5 },
    { pos: [-390.8, -478.0], ry: Math.PI * 0.5 },
    { pos: [-390.8, -469.5], ry: Math.PI * 0.5 },
    // Flanking Royal Stoa portico (V4 right!)
    { pos: [-377.5, -512.5], ry: Math.PI * 0.5 },
    { pos: [-377.5, -504.5], ry: Math.PI * 0.5 },
    // Flanking Hephaisteion East & South approach (V3!)
    { pos: [-446.5, -458.0], ry: 0.18 },
    { pos: [-444.0, -471.0], ry: 0.18 },
    { pos: [-468.0, -452.5], ry: 0.18 },
    { pos: [-465.5, -475.5], ry: 0.18 },
    // Flanking Parthenon West & North-West terrace (V1, V2!)
    { pos: [-46.0, -2.5], ry: 0.22 },
    { pos: [-43.0, 17.5], ry: 0.22 },
    { pos: [-24.0, -14.5], ry: 0.22 },
    { pos: [-8.0, -18.0], ry: 0.22 },
    // Flanking Propylaea inner & outer Panathenaic approach (V1, V2!)
    { pos: [-130.0, -32.0], ry: 0.16 },
    { pos: [-129.0, -16.5], ry: 0.16 },
    { pos: [-158.0, -30.5], ry: 0.16 },
    { pos: [-156.5, -15.5], ry: 0.16 },
  ];

  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const bloomTints = [0x6d7ec4, 0x8476bf, 0x5c6eb8, 0x9487cc, 0x7668b4];

  const addInst = (geo, mat, name, tintBlooms = false) => {
    if (!geo) return;
    const im = new THREE.InstancedMesh(geo, mat, spots.length);
    im.name = name;
    im.castShadow = false;
    im.userData.castShadow = false;
    im.receiveShadow = true;
    spots.forEach((sp, i) => {
      dummy.position.set(sp.pos[0], heightAt(sp.pos[0], sp.pos[1]) - 0.06, sp.pos[1]);
      dummy.rotation.set(0, sp.ry, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
      if (tintBlooms) {
        col.setHex(bloomTints[i % bloomTints.length]);
        im.setColorAt(i, col);
      }
    });
    im.instanceMatrix.needsUpdate = true;
    if (tintBlooms && im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere();
    g.add(im);
  };

  addInst(planterGeo, marble, 'monument:carved-planter-boxes');
  addInst(reliefGeo, giltRelief, 'monument:carved-planter-reliefs');
  addInst(soilGeo, soilMat, 'monument:carved-planter-soil');
  addInst(leafGeo, leafMat, 'monument:carved-planter-foliage');
  addInst(bloomGeo, bloomMat, 'monument:carved-planter-blooms', true);
  return g;
}

// Flora moved to src/world/athens_flora.js (owned by flora-botanical)

// ===========================================================================
// V6 EPIC CLASSICAL MONUMENTS:
//   - 5 Gilded-Dome Classical Marble Rotundas / Heroa (media/shot2.jpg)
//   - 2 Grand Multi-Arch Dressed-Stone Classical Aqueducts w/ Turquoise Water
//   - 2 Grand Terraced Nymphaeum Reflecting-Pool Plazas w/ Guardian Lions (ac_tour_04.jpg)
//   - Monumental Academy Peristyle Gymnasium (V9 upper-left)
// ===========================================================================

let _aegeanWaterMat = null;
function getAegeanTurquoiseWaterMaterial() {
  if (_aegeanWaterMat) return _aegeanWaterMat;
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.08,
    metalness: 0.14,
    transparent: true,
    opacity: 0.84,
    side: THREE.DoubleSide,
  });
  mat.name = 'monument:aegean-turquoise-water';
  const wp = positionWorld;
  const t = time.mul(0.85);
  const rip1 = mx_noise_float(vec3(wp.x.mul(0.55).add(t.mul(0.6)), wp.z.mul(0.55).sub(t.mul(0.4)), t.mul(0.25))).mul(0.5).add(0.5);
  const rip2 = sin(wp.x.mul(1.7).add(wp.z.mul(1.3)).add(t.mul(2.4))).mul(0.5).add(0.5);
  const shimmer = clamp(rip1.mul(0.65).add(rip2.mul(0.35)), 0.0, 1.0);
  const deepAegean = tslColor(0x164a5e);
  const midAegean = tslColor(0x2f7588);
  const sunSparkle = tslColor(0x9ec8d4);
  let col = mix(deepAegean, midAegean, smoothstep(0.18, 0.82, shimmer));
  col = mix(col, sunSparkle, smoothstep(0.82, 0.98, shimmer).mul(0.45));
  mat.colorNode = col;
  mat.emissiveNode = col.mul(float(0.03));
  mat.roughnessNode = mix(float(0.14), float(0.05), shimmer);
  _aegeanWaterMat = mat;
  return mat;
}

let _goldDomeMat = null;
function getBurnishedGoldDomeMaterial() {
  if (_goldDomeMat) return _goldDomeMat;
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.26,
    metalness: 0.90,
  });
  mat.name = 'monument:burnished-gold-dome';
  const wp = positionWorld;
  const grain = mx_noise_float(wp.mul(1.8)).mul(0.5).add(0.5);
  const goldDeep = tslColor(0x9e7224);
  const goldSun = tslColor(0xd9ab44);
  const col = mix(goldDeep, goldSun, clamp(grain.mul(0.45).add(0.48), 0.0, 1.0));
  mat.colorNode = col;
  mat.emissiveNode = col.mul(float(0.06));
  _goldDomeMat = mat;
  return mat;
}

let _monumentFlameMat = null;
function getMonumentFlameMaterial() {
  if (_monumentFlameMat) return _monumentFlameMat;
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.4,
    metalness: 0.0,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
  });
  mat.name = 'monument:brazier-flame';
  const wp = positionWorld;
  const flicker = sin(time.mul(6.5).add(wp.x.mul(2.1)).add(wp.z.mul(1.7))).mul(0.5).add(0.5);
  const col = mix(tslColor(0xff6b1a), tslColor(0xffe169), flicker);
  mat.colorNode = col;
  mat.emissiveNode = col.mul(float(2.2));
  _monumentFlameMat = mat;
  return mat;
}

const _epicBannerCache = new Map();
function getEpicBannerMaterial(styleKey = 'royal') {
  if (_epicBannerCache.has(styleKey)) return _epicBannerCache.get(styleKey);
  const H = 512;
  const W = 180;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  if (styleKey === 'crimson') {
    // Rich Dionysiac crimson & gold ceremonial temple banner
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#7d1924';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(W, 0);
    ctx.lineTo(W, H * 0.82);
    ctx.lineTo(W * 0.5, H * 0.98);
    ctx.lineTo(0, H * 0.82);
    ctx.closePath();
    ctx.fill();
    // Gold vertical side stripes & top meander band
    ctx.fillStyle = '#d9a944';
    ctx.fillRect(10, 0, 8, H * 0.83);
    ctx.fillRect(W - 18, 0, 8, H * 0.83);
    ctx.fillRect(0, 14, W, 16);
    ctx.fillRect(0, 38, W, 5);
    // Central golden Dionysiac wreath & kantharos chalice emblem
    ctx.strokeStyle = '#e8be58';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(W * 0.5, H * 0.42, W * 0.28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#f0ca68';
    ctx.beginPath();
    ctx.arc(W * 0.5, H * 0.42, W * 0.12, 0, Math.PI * 2);
    ctx.fill();
    // Gold fringe along V-bottom
    ctx.strokeStyle = '#d9a944';
    ctx.lineWidth = 3;
    for (let x = 8; x < W - 8; x += 9) {
      const t = 1 - Math.abs((x / W) - 0.5) * 2;
      const y0 = H * (0.81 + 0.15 * t);
      ctx.beginPath();
      ctx.moveTo(x, y0);
      ctx.lineTo(x, Math.min(H - 2, y0 + 22));
      ctx.stroke();
    }
  } else {
    drawBanner(ctx, W, H, 'color', { bottom: 'v', header: 'band', sideBand: 0.065, aspect: 2.85, fringe: 0.28 });
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  const mat = new THREE.MeshStandardNodeMaterial({
    map: tex,
    roughness: 0.68,
    metalness: 0.14,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
  });
  mat.name = `epic-banner:${styleKey}`;
  _epicBannerCache.set(styleKey, mat);
  return mat;
}

/** Build a gently billowing banner cloth geometry (width w, height h hanging down from y=0). */
function makeMonumentBannerGeo(w, h, x = 0, y = 0, z = 0, rotY = 0) {
  const g = new THREE.PlaneGeometry(w, h, 4, 8);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const py = pos.getY(i);
    const px = pos.getX(i);
    const v = (h * 0.5 - py) / h; // 0 at top, 1 at bottom
    const wave = Math.sin(v * Math.PI) * 0.14 + Math.cos(px * 4.5) * 0.04 * v;
    pos.setZ(i, wave);
    pos.setY(i, py - h * 0.5);
  }
  g.computeVertexNormals();
  if (rotY) g.rotateY(rotY);
  if (x || y || z) g.translate(x, y, z);
  return g;
}

/** Sample 8 perimeter points + center around a circular footprint to ensure zero terrain clipping. */
function sampleCircleTerrain(cx, cz, radius) {
  let hMin = heightAt(cx, cz);
  let hMax = hMin;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const h = heightAt(cx + Math.cos(a) * radius, cz + Math.sin(a) * radius);
    if (h < hMin) hMin = h;
    if (h > hMax) hMax = h;
  }
  return { hCenter: heightAt(cx, cz), hMin, hMax };
}

/** Push a bronze tripod brazier (pedestal + 3 legs + bowl + embers + flame) into batched geometry arrays. */
function pushTripodBrazierGeos(bronzeGeos, flameGeos, x, y, z, scale = 1.0) {
  const s = scale;
  // Stepped bronze base ring + 3 splayed legs + gadrooned fire bowl
  const base = new THREE.CylinderGeometry(0.42 * s, 0.48 * s, 0.14 * s, 10);
  base.translate(x, y + 0.07 * s, z);
  bronzeGeos.push(base);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const leg = new THREE.CylinderGeometry(0.045 * s, 0.055 * s, 1.05 * s, 6);
    leg.rotateZ(0.14);
    leg.rotateY(a);
    leg.translate(x + Math.cos(a) * 0.24 * s, y + 0.60 * s, z + Math.sin(a) * 0.24 * s);
    bronzeGeos.push(leg);
  }
  const bowl = new THREE.CylinderGeometry(0.56 * s, 0.28 * s, 0.34 * s, 12);
  bowl.translate(x, y + 1.20 * s, z);
  bronzeGeos.push(bowl);
  const rim = new THREE.TorusGeometry(0.56 * s, 0.045 * s, 6, 12);
  rim.rotateX(Math.PI * 0.5);
  rim.translate(x, y + 1.36 * s, z);
  bronzeGeos.push(rim);
  // Flame cone rising from embers
  const fl = new THREE.ConeGeometry(0.32 * s, 0.85 * s, 7);
  fl.translate(x, y + 1.72 * s, z);
  flameGeos.push(fl);
}

/**
 * 1. FIVE GILDED-DOME CLASSICAL MARBLE ROTUNDAS / HEROA (inspired by media/shot2.jpg!)
 * Circular 3-step Pentelic crepidoma, 12-14 fluted Ionic columns, carved circular entablature
 * & gilded frieze, ribbed golden-bronze dome + cupola lantern + acanthus finial, interior hero
 * statue, draped royal-blue Athenian Owl banners & flaming bronze tripod braziers.
 */
function buildGoldenRotundas() {
  const root = new THREE.Group();
  root.name = 'v6-golden-rotundas';

  const pentelic = marbleMaterial({ variant: 'pentelic' });
  const parian = marbleMaterial({ variant: 'parian' });
  const poros = marbleMaterial({ variant: 'poros' });
  const goldDome = getBurnishedGoldDomeMaterial();
  const bronze = bronzeMaterial();
  const flameMat = getMonumentFlameMaterial();
  const bannerMat = getEpicBannerMaterial('royal');
  const heroFigGeo = getSculptedFigureGeometry('athena') || getSculptedFigureGeometry('apollo');

  const SITES = [
    { name: 'AreopagusGoldenRotunda',    x: -165, z: -155, R: 8.6, cols: 14, colH: 8.2, padLift: 0.35, castMain: false },
    { name: 'PnyxCrestGoldenTholos',     x: -540, z: -310, R: 8.2, cols: 14, colH: 7.8, padLift: 0.35, castMain: false },
    { name: 'KydathenaionGoldenRotunda', x:  285, z:   55, R: 8.4, cols: 14, colH: 8.0, padLift: 0.35, castMain: false },
    { name: 'KerameikosHeroonRotunda',   x: -652, z: -708, R: 7.6, cols: 12, colH: 7.6, padLift: 3.85, castMain: false },
    { name: 'IlissosAgraGoldenRotunda',  x:  340, z:  265, R: 8.0, cols: 12, colH: 7.6, padLift: 0.35, castMain: false },
  ];

  for (const s of SITES) {
    const g = new THREE.Group();
    g.name = s.name;
    const { hMin, hMax } = sampleCircleTerrain(s.x, s.z, s.R + 2.8);
    const baseY = hMax + s.padLift;
    const podiumDepth = Math.max(8.5, (baseY - hMin) + 5.5);
    g.position.set(s.x, baseY, s.z);

    const porosGeos = [];
    const marbleGeos = [];
    const goldGeos = [];
    const bronzeGeos = [];
    const flameGeos = [];
    const bannerGeos = [];

    // Deep circular battered stone terrace podium (zero floating corners on steep hillsides!)
    const pod = new THREE.CylinderGeometry(s.R + 2.4, s.R + 3.6, podiumDepth, 24);
    pod.translate(0, -podiumDepth * 0.5 - 0.85, 0);
    porosGeos.push(pod);

    // Chamfered Pentelic podium coping ring + 3-step circular crepidoma
    const cope = new THREE.CylinderGeometry(s.R + 2.65, s.R + 2.55, 0.30, 28);
    cope.translate(0, -0.82, 0);
    marbleGeos.push(cope);
    for (let st = 0; st < 3; st++) {
      const sr = s.R + 1.75 - st * 0.48;
      const sy = -0.68 + st * 0.30 + 0.15;
      const step = new THREE.CylinderGeometry(sr, sr + 0.04, 0.30, 28);
      step.translate(0, sy, 0);
      marbleGeos.push(step);
    }
    const floorTopY = 0.22;

    // 12-14 fluted Ionic columns arranged around the peristyle ring (lean detail 0.18 for >=34 FPS!)
    const { geometry: colBaseGeo } = columnGeometry({ order: 'ionic', height: s.colH, detail: 0.18 });
    const colRingR = s.R - 0.55;
    for (let i = 0; i < s.cols; i++) {
      const a = (i / s.cols) * Math.PI * 2;
      const cx = Math.cos(a) * colRingR;
      const cz = Math.sin(a) * colRingR;
      const cg = colBaseGeo.clone();
      cg.rotateY(-a);
      cg.translate(cx, floorTopY, cz);
      marbleGeos.push(cg);
    }

    // Carved circular architrave, frieze drum, gilded molding rings & overhanging cornice
    const entY = floorTopY + s.colH;
    const archi = new THREE.CylinderGeometry(s.R + 0.15, s.R + 0.08, 0.72, 28, 1, false);
    archi.translate(0, entY + 0.36, 0);
    marbleGeos.push(archi);
    const frieze = new THREE.CylinderGeometry(s.R + 0.22, s.R + 0.22, 0.92, 28);
    frieze.translate(0, entY + 1.18, 0);
    marbleGeos.push(frieze);
    const cornice = new THREE.CylinderGeometry(s.R + 0.78, s.R + 0.28, 0.46, 28);
    cornice.translate(0, entY + 1.86, 0);
    marbleGeos.push(cornice);
    const parapet = new THREE.CylinderGeometry(s.R + 0.52, s.R + 0.52, 0.36, 28);
    parapet.translate(0, entY + 2.26, 0);
    marbleGeos.push(parapet);

    // Gilded frieze trim rings (upper & lower bands catching sunlight!)
    for (const fy of [entY + 0.74, entY + 1.62, entY + 2.12]) {
      const ring = new THREE.TorusGeometry(s.R + 0.28, 0.09, 6, 28);
      ring.rotateX(Math.PI * 0.5);
      ring.translate(0, fy, 0);
      goldGeos.push(ring);
    }

    // Gleaming ribbed golden-bronze hemispherical dome (lean segs for >=34 FPS!)
    const domeBaseY = entY + 2.32;
    const domeR = s.R * 0.96;
    const dome = new THREE.SphereGeometry(domeR, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);
    dome.scale(1.0, 0.62, 1.0);
    dome.translate(0, domeBaseY, 0);
    goldGeos.push(dome);

    // 12 raised meridian ribs across the golden dome
    const domeH = domeR * 0.62;
    for (let r = 0; r < 12; r++) {
      const a = (r / 12) * Math.PI * 2;
      const rib = new THREE.TorusGeometry(domeR + 0.04, 0.085, 4, 8, Math.PI * 0.48);
      rib.scale(1.0, 0.62, 1.0);
      rib.rotateY(a);
      rib.translate(0, domeBaseY, 0);
      goldGeos.push(rib);
    }

    // Circular gilded cupola lantern + tall gilded finial at dome apex
    const apexY = domeBaseY + domeH;
    const cupBase = new THREE.CylinderGeometry(1.35, 1.52, 0.36, 16);
    cupBase.translate(0, apexY - 0.12, 0);
    marbleGeos.push(cupBase);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const pil = new THREE.CylinderGeometry(0.11, 0.12, 1.45, 7);
      pil.translate(Math.cos(a) * 1.05, apexY + 0.78, Math.sin(a) * 1.05);
      marbleGeos.push(pil);
    }
    const cupCap = new THREE.ConeGeometry(1.48, 1.15, 16);
    cupCap.translate(0, apexY + 2.02, 0);
    goldGeos.push(cupCap);
    const finialShaft = new THREE.CylinderGeometry(0.10, 0.22, 1.85, 8);
    finialShaft.translate(0, apexY + 3.25, 0);
    goldGeos.push(finialShaft);
    const finialOrb = new THREE.SphereGeometry(0.36, 10, 8);
    finialOrb.translate(0, apexY + 3.95, 0);
    goldGeos.push(finialOrb);

    // Interior stepped marble pedestal + hero statue
    const ped1 = new THREE.CylinderGeometry(1.65, 1.85, 0.45, 14);
    ped1.translate(0, floorTopY + 0.22, 0);
    marbleGeos.push(ped1);
    const ped2 = new THREE.CylinderGeometry(1.12, 1.24, 1.35, 14);
    ped2.translate(0, floorTopY + 1.12, 0);
    marbleGeos.push(ped2);
    if (heroFigGeo) {
      const st = new THREE.Mesh(heroFigGeo, parian);
      st.scale.setScalar(2.35);
      st.position.set(0, floorTopY + 1.82, 0);
      st.castShadow = false;
      st.userData.castShadow = false;
      g.add(st);
    }

    // 4 draped royal-blue & gold Athenian Owl banners between cardinal columns
    for (let b = 0; b < 4; b++) {
      const a = ((b + 0.5) / 4) * Math.PI * 2;
      const bx = Math.cos(a) * (colRingR + 0.22);
      const bz = Math.sin(a) * (colRingR + 0.22);
      bannerGeos.push(makeMonumentBannerGeo(1.45, 4.1, bx, entY - 0.12, bz, -a + Math.PI * 0.5));
      const rod = new THREE.CylinderGeometry(0.045, 0.045, 1.75, 6);
      rod.rotateZ(Math.PI * 0.5);
      rod.rotateY(-a + Math.PI * 0.5);
      rod.translate(bx, entY - 0.12, bz);
      goldGeos.push(rod);
    }

    // 4 bronze tripod braziers around the crepidoma perimeter
    for (let b = 0; b < 4; b++) {
      const a = (b / 4) * Math.PI * 2;
      const br = s.R + 1.55;
      pushTripodBrazierGeos(bronzeGeos, flameGeos, Math.cos(a) * br, -0.35, Math.sin(a) * br, 1.05);
    }

    const mPod = mergeToMesh(porosGeos, poros, { castShadow: false, receiveShadow: true, name: `${s.name}:podium` });
    const mMar = mergeToMesh(marbleGeos, pentelic, { castShadow: s.castMain, receiveShadow: true, name: `${s.name}:marble` });
    const mGld = mergeToMesh(goldGeos, goldDome, { castShadow: false, receiveShadow: true, name: `${s.name}:gold-dome` });
    const mBrz = mergeToMesh(bronzeGeos, bronze, { castShadow: false, receiveShadow: true, name: `${s.name}:braziers` });
    const mFlm = mergeToMesh(flameGeos, flameMat, { castShadow: false, receiveShadow: false, name: `${s.name}:flames` });
    const mBan = mergeToMesh(bannerGeos, bannerMat, { castShadow: false, receiveShadow: false, name: `${s.name}:banners` });
    for (const m of [mPod, mMar, mGld, mBrz, mFlm, mBan]) if (m) g.add(m);
    root.add(g);
  }
  return root;
}

/**
 * 2. TWO GRAND MULTI-ARCH DRESSED-STONE CLASSICAL AQUEDUCTS (inspired by media/shot2.jpg!)
 * Tall dressed limestone piers sinking deeply into terrain, true semicircular voussoir arches,
 * chamfered Pentelic stringcourse coping & gleaming animated turquoise-azure water channel.
 * Merged into only 4 meshes total across BOTH aqueducts for maximum FPS!
 */
function buildClassicalAqueducts() {
  const root = new THREE.Group();
  root.name = 'v6-classical-aqueducts';

  const poros = marbleMaterial({ variant: 'poros', tint: 0xcabca4 });
  const pentelic = marbleMaterial({ variant: 'pentelic' });
  const waterMat = getAegeanTurquoiseWaterMaterial();

  const stoneGeos = [];
  const trimGeos = [];
  const waterGeos = [];

  const SPANS = [
    // 1. Eridanos / Outer Kerameikos Grand Aqueduct (sweeps 5-6 visible arches across V9 right side & V7!)
    { name: 'EridanosAqueduct', x0: -910, z0: -835, x1: -690, z1: -655, deckLift: 17.5, baySpan: 13.5, width: 4.8 },
    // 2. Ilissos East Valley Grand Aqueduct (SE/East hillside valley — sweeping across V6 upper-right horizon & V7!)
    { name: 'IlissosAqueduct',  x0:  245, z0: -110, x1:  485, z1:  115, deckLift: 18.0, baySpan: 14.2, width: 4.8 },
  ];

  for (const sp of SPANS) {
    const dx = sp.x1 - sp.x0;
    const dz = sp.z1 - sp.z0;
    const totalLen = Math.hypot(dx, dz);
    const numBays = Math.max(8, Math.round(totalLen / sp.baySpan));
    const bayLen = totalLen / numBays;
    const rotY = Math.atan2(dx, dz); // local +Z runs from p0 -> p1

    // Sample terrain along the span to choose a commanding level/gently-sloped aqueduct deck elevation
    let hMaxSpan = -1e9;
    for (let i = 0; i <= numBays; i++) {
      const t = i / numBays;
      const h = heightAt(sp.x0 + dx * t, sp.z0 + dz * t);
      if (h > hMaxSpan) hMaxSpan = h;
    }
    const deckY = hMaxSpan + sp.deckLift;
    const archR = bayLen * 0.36;
    const pierThick = bayLen - archR * 2;
    const springY = deckY - archR - 2.35;

    const placeLocal = (geo, lx, ly, lz) => {
      geo.translate(lx, ly, lz);
      geo.rotateY(rotY);
      geo.translate(sp.x0, 0, sp.z0);
      return geo;
    };

    // Piers at each bay boundary (0..numBays) — extend solidly up to deck underside so ZERO black spandrel slits!
    for (let i = 0; i <= numBays; i++) {
      const lz = i * bayLen;
      const wx = sp.x0 + (dx * i) / numBays;
      const wz = sp.z0 + (dz * i) / numBays;
      const gnd = heightAt(wx, wz);
      const footY = gnd - 9.0;
      const pierTopY = deckY - 1.15;
      const pierH = Math.max(6.0, pierTopY - footY);

      // Main dressed-stone pier shaft extending solidly through the spandrel + battered base plinth
      stoneGeos.push(placeLocal(makeBoxGeo(sp.width, pierH, pierThick + 0.35), 0, footY + pierH * 0.5, lz));
      stoneGeos.push(placeLocal(makeBoxGeo(sp.width + 0.9, 4.5, pierThick + 0.9), 0, gnd - 0.8, lz));
      // Projecting Pentelic impost capital at arch springing
      trimGeos.push(placeLocal(makeBoxGeo(sp.width + 0.65, 0.52, pierThick + 0.65), 0, springY + 0.12, lz));
    }

    // Semicircular voussoir arches + continuous overlapping spandrel walls for each bay
    const archSegs = 9;
    for (let i = 0; i < numBays; i++) {
      const cz = (i + 0.5) * bayLen;
      for (let k = 0; k < archSegs; k++) {
        const a = ((k + 0.5) / archSegs) * Math.PI;
        const az = cz - Math.cos(a) * (archR + 0.42);
        const ay = springY + Math.sin(a) * (archR + 0.42);
        const segLen = (Math.PI * (archR + 0.42)) / archSegs * 1.18;
        const vox = new THREE.BoxGeometry(sp.width + 0.16, 0.96, segLen);
        vox.rotateX(a - Math.PI * 0.5);
        trimGeos.push(placeLocal(vox, 0, ay, az));

        // Overlapping solid masonry spandrel fill rising cleanly from extrados up to deck underside
        const topFillY = deckY - 1.15;
        const spH = Math.max(0.55, topFillY - (springY + Math.sin(a) * (archR + 0.25)));
        const spBox = new THREE.BoxGeometry(sp.width - 0.04, spH, (bayLen / archSegs) * 1.75);
        stoneGeos.push(placeLocal(spBox, 0, topFillY - spH * 0.5, cz - Math.cos(a) * archR));
      }
      // Solid crown entablature band above each arch bay
      stoneGeos.push(placeLocal(makeBoxGeo(sp.width, 1.45, bayLen + 0.25), 0, deckY - 0.68, cz));
    }

    // Continuous chamfered Pentelic stringcourse coping + twin channel parapet walls + turquoise water channel
    const midZ = totalLen * 0.5;
    trimGeos.push(placeLocal(makeBoxGeo(sp.width + 0.85, 0.38, totalLen + pierThick), 0, deckY + 0.05, midZ));
    for (const sx of [-1, 1]) {
      stoneGeos.push(placeLocal(makeBoxGeo(0.75, 1.45, totalLen + pierThick), sx * (sp.width * 0.5 - 0.38), deckY + 0.92, midZ));
      trimGeos.push(placeLocal(makeBoxGeo(0.95, 0.22, totalLen + pierThick), sx * (sp.width * 0.5 - 0.38), deckY + 1.72, midZ));
    }
    // Gleaming animated turquoise-azure water channel along top trough
    const waterW = sp.width - 1.52;
    waterGeos.push(placeLocal(makeBoxGeo(waterW, 0.14, totalLen + pierThick - 0.4), 0, deckY + 1.18, midZ));
  }

  const mStone = mergeToMesh(stoneGeos, poros, { castShadow: false, receiveShadow: true, name: 'aqueducts:dressed-stone' });
  const mTrim = mergeToMesh(trimGeos, pentelic, { castShadow: false, receiveShadow: true, name: 'aqueducts:pentelic-trim' });
  const mWater = mergeToMesh(waterGeos, waterMat, { castShadow: false, receiveShadow: false, name: 'aqueducts:turquoise-water' });
  for (const m of [mStone, mTrim, mWater]) if (m) root.add(m);
  return root;
}

/** Push a stylized carved marble guardian lion seated on a moulded plinth (inspired by ac_tour_04.jpg!). */
function pushGuardianLionGeos(marbleGeos, x, y, z, rotY = 0, scale = 1.0) {
  const s = scale;
  const local = [];
  // Moulded pedestal plinth rising out of the reflecting pool
  local.push(makeBoxGeo(1.75 * s, 1.15 * s, 2.55 * s, 0, 0.575 * s, 0));
  local.push(makeBoxGeo(1.96 * s, 0.18 * s, 2.76 * s, 0, 1.20 * s, 0));
  const ly = 1.30 * s;
  // Haunches & torso
  const body = new THREE.BoxGeometry(0.92 * s, 0.92 * s, 1.55 * s);
  body.translate(0, ly + 0.52 * s, -0.15 * s);
  local.push(body);
  // Broad sculpted lion mane & chest
  const mane = new THREE.DodecahedronGeometry(0.68 * s, 1);
  mane.scale(1.02, 1.18, 0.95);
  mane.translate(0, ly + 1.12 * s, 0.52 * s);
  local.push(mane);
  // Regal lion head & snout
  const head = new THREE.BoxGeometry(0.62 * s, 0.58 * s, 0.66 * s);
  head.translate(0, ly + 1.32 * s, 0.96 * s);
  local.push(head);
  const snout = new THREE.BoxGeometry(0.38 * s, 0.30 * s, 0.34 * s);
  snout.translate(0, ly + 1.18 * s, 1.34 * s);
  local.push(snout);
  // Seated straight forelegs + paws resting forward on plinth
  for (const sx of [-0.30 * s, 0.30 * s]) {
    const leg = new THREE.CylinderGeometry(0.15 * s, 0.13 * s, 1.05 * s, 8);
    leg.translate(sx, ly + 0.55 * s, 0.66 * s);
    local.push(leg);
    const paw = new THREE.BoxGeometry(0.28 * s, 0.18 * s, 0.44 * s);
    paw.translate(sx, ly + 0.09 * s, 0.92 * s);
    local.push(paw);
  }
  for (const g of local) {
    if (rotY) g.rotateY(rotY);
    g.translate(x, y, z);
    marbleGeos.push(g);
  }
}

/**
 * 3. TWO GRAND TERRACED NYMPHAEUM REFLECTING-POOL PLAZAS (inspired by ac_tour_04.jpg!)
 *   1) Grand Agora South-West Enneakrounos Nymphaeum Plaza (V3 foreground/mid-left beside Panathenaic Way!)
 *   2) Sanctuary of Dionysus Reflecting Court & Grand Marble Propylon + Colonnaded Stoa (V6 lower-left!)
 */
function buildNymphaeumPlazas() {
  const root = new THREE.Group();
  root.name = 'v6-nymphaeum-plazas';

  const pentelic = marbleMaterial({ variant: 'pentelic' });
  const parian = marbleMaterial({ variant: 'parian' });
  const poros = marbleMaterial({ variant: 'poros' });
  const waterMat = getAegeanTurquoiseWaterMaterial();
  const goldMat = getBurnishedGoldDomeMaterial();
  const bronze = bronzeMaterial();
  const flameMat = getMonumentFlameMaterial();
  const timberMat = marbleMaterial({ variant: 'weathered', tint: 0x6f4d32 });
  const vineMat = new THREE.MeshStandardNodeMaterial({ color: 0x2f4d24, roughness: 0.88, metalness: 0.0 });
  const lotusMat = new THREE.MeshStandardNodeMaterial({ color: 0xf7e4eb, roughness: 0.65, metalness: 0.0 });

  const PLAZAS = [
    {
      name: 'AgoraEnneakrounosNymphaeum',
      enu: [-355, -408],
      bearingDeg: 98,
      W: 25.0,
      D: 17.5,
      bannerStyle: 'royal',
      hasPropylon: false,
      castMain: true,
    },
    {
      name: 'DionysusReflectingCourtAndPropylon',
      enu: [66, 160],
      bearingDeg: 22,
      W: 26.0,
      D: 18.0,
      bannerStyle: 'crimson',
      hasPropylon: true,
      castMain: true,
    },
  ];

  for (const pl of PLAZAS) {
    const g = makeSiteGroup(pl.name, pl.enu, pl.bearingDeg, 0.35, { W: pl.W + 2, L: pl.D + 2, maxLift: 2.2 });
    const marbleGeos = [];
    const parianGeos = [];
    const porosGeos = [];
    const waterGeos = [];
    const timberGeos = [];
    const vineGeos = [];
    const lotusGeos = [];
    const goldGeos = [];
    const bronzeGeos = [];
    const flameGeos = [];
    const bannerGeos = [];

    // Deep stepped foundation podium & Pentelic terrace deck
    porosGeos.push(makeBoxGeo(pl.W + 2.4, 8.5, pl.D + 2.4, 0, -4.45, 0));
    marbleGeos.push(makeBoxGeo(pl.W + 0.8, 0.42, pl.D + 0.8, 0, -0.18, 0));

    // Raised back pergola terrace (+1.2m high along -Z back half) + central grand marble stair
    const backD = 6.2;
    const backZ = -pl.D * 0.5 + backD * 0.5;
    marbleGeos.push(makeBoxGeo(pl.W, 1.25, backD, 0, 0.62, backZ));
    for (let st = 0; st < 5; st++) {
      marbleGeos.push(makeBoxGeo(5.2, 0.25, 0.42, 0, 0.12 + st * 0.25, backZ + backD * 0.5 + 1.8 - st * 0.38));
    }

    // Twin gleaming turquoise-azure reflecting water basins flanking the central promenade (front half +Z)
    const poolW = pl.W * 0.38;
    const poolD = pl.D - backD - 2.6;
    const poolZ = backZ + backD * 0.5 + poolD * 0.5 + 1.15;
    for (const sx of [-1, 1]) {
      const px = sx * (pl.W * 0.27);
      // Moulded Pentelic pool curb walls framing the basin
      const wallH = 0.58;
      marbleGeos.push(makeBoxGeo(poolW + 0.7, wallH, 0.42, px, wallH * 0.5, poolZ - poolD * 0.5 - 0.16));
      marbleGeos.push(makeBoxGeo(poolW + 0.7, wallH, 0.42, px, wallH * 0.5, poolZ + poolD * 0.5 + 0.16));
      marbleGeos.push(makeBoxGeo(0.42, wallH, poolD + 0.5, px - poolW * 0.5 - 0.16, wallH * 0.5, poolZ));
      marbleGeos.push(makeBoxGeo(0.42, wallH, poolD + 0.5, px + poolW * 0.5 + 0.16, wallH * 0.5, poolZ));
      // Sunlit pale marble basin floor + shimmering turquoise Aegean water surface!
      parianGeos.push(makeBoxGeo(poolW, 0.08, poolD, px, 0.06, poolZ));
      waterGeos.push(makeBoxGeo(poolW - 0.04, 0.08, poolD - 0.04, px, 0.44, poolZ));

      // Floating lily-pad clusters & pale lotus blossoms in the turquoise water (ac_tour_04.jpg!)
      for (let lp = 0; lp < 6; lp++) {
        const lx = px + (lp % 3 - 1) * (poolW * 0.26) + (lp * 0.37 % 0.7 - 0.35);
        const lz = poolZ + (lp < 3 ? -1 : 1) * (poolD * 0.24) + ((lp * 0.53) % 0.6 - 0.3);
        const pad = new THREE.CylinderGeometry(0.42, 0.42, 0.04, 8);
        pad.translate(lx, 0.49, lz);
        vineGeos.push(pad);
        if (lp % 2 === 0) {
          const fl = new THREE.ConeGeometry(0.14, 0.16, 6);
          fl.rotateX(Math.PI);
          fl.translate(lx, 0.56, lz);
          lotusGeos.push(fl);
        }
      }

      // Carved marble guardian lion seated proudly on a plinth inside each reflecting pool!
      pushGuardianLionGeos(parianGeos, px, 0.08, poolZ - 0.4, 0, 1.02);
    }

    // Colonnaded Marble Pergola / Stoa along the raised back terrace (lean detail 0.20!)
    const colH = 5.4;
    const { geometry: colBaseGeo } = columnGeometry({ order: 'ionic', height: colH, detail: 0.20 });
    const colY = 1.24;
    const nCols = 8;
    for (let i = 0; i < nCols; i++) {
      const cx = -pl.W * 0.44 + (i / (nCols - 1)) * (pl.W * 0.88);
      for (const cz of [backZ + backD * 0.38, backZ - backD * 0.36]) {
        const cg = colBaseGeo.clone();
        cg.translate(cx, colY, cz);
        marbleGeos.push(cg);
      }
    }

    // Marble architrave beams + overhanging cornice + timber pergola rafters + lush green trailing vines!
    const entY = colY + colH;
    marbleGeos.push(makeBoxGeo(pl.W + 0.4, 0.68, 0.82, 0, entY + 0.34, backZ + backD * 0.38));
    marbleGeos.push(makeBoxGeo(pl.W + 0.4, 0.68, 0.82, 0, entY + 0.34, backZ - backD * 0.36));
    marbleGeos.push(makeBoxGeo(0.82, 0.68, backD, -pl.W * 0.44, entY + 0.34, backZ));
    marbleGeos.push(makeBoxGeo(0.82, 0.68, backD, pl.W * 0.44, entY + 0.34, backZ));
    for (let r = 0; r < 11; r++) {
      const rx = -pl.W * 0.44 + (r / 10) * (pl.W * 0.88);
      timberGeos.push(makeBoxGeo(0.22, 0.24, backD + 0.9, rx, entY + 0.80, backZ));
    }
    // Slender draped Mediterranean vine garlands hugging the pergola beams & eaves (zero blocky balls!)
    for (const sz of [-1, 1]) {
      const ez = backZ + sz * (backD * 0.43);
      for (let v = 0; v < 7; v++) {
        const vx = -pl.W * 0.42 + (v + 0.5) * (pl.W * 0.84 / 7);
        const sag = new THREE.TorusGeometry(1.65, 0.14, 5, 10, Math.PI * 0.72);
        sag.rotateZ(Math.PI + Math.PI * 0.14);
        sag.scale(1.0, 0.36, 0.75);
        sag.translate(vx, entY + 0.84, ez);
        vineGeos.push(sag);
      }
      // Thin leaf runner hugging the upper timber eave
      vineGeos.push(makeBoxGeo(pl.W * 0.92, 0.16, 0.28, 0, entY + 0.94, ez));
    }

    // Draped royal-blue / crimson ceremonial banners hanging from the pergola colonnade!
    for (let b = 0; b < 5; b++) {
      const bx = -pl.W * 0.36 + (b / 4) * (pl.W * 0.72);
      bannerGeos.push(makeMonumentBannerGeo(1.25, 3.4, bx, entY - 0.05, backZ + backD * 0.42, 0));
      goldGeos.push(makeBoxGeo(1.48, 0.08, 0.08, bx, entY - 0.05, backZ + backD * 0.42));
    }

    // Optional Grand Marble Propylon Archway on the front (+Z) entrance for Sanctuary of Dionysus (V6!)
    const propRoofGeos = [];
    if (pl.hasPropylon) {
      const propZ = pl.D * 0.5 - 0.4;
      const pColH = 5.6;
      const { geometry: pColGeo } = columnGeometry({ order: 'doric', height: pColH, detail: 0.20 });
      for (const sx of [-3.6, -2.2, 2.2, 3.6]) {
        const cg = pColGeo.clone();
        cg.translate(sx, 0.04, propZ);
        marbleGeos.push(cg);
      }
      // Architrave + overhanging horizontal geison cornice shelf
      marbleGeos.push(makeBoxGeo(9.2, 0.86, 1.75, 0, pColH + 0.46, propZ));
      marbleGeos.push(makeBoxGeo(10.0, 0.22, 2.15, 0, pColH + 0.96, propZ));
      // Recessed classical triangular tympanum
      const pedW = 9.0;
      const pedH = 1.60;
      const sh = new THREE.Shape();
      sh.moveTo(-pedW * 0.5, 0);
      sh.lineTo(pedW * 0.5, 0);
      sh.lineTo(0, pedH);
      sh.closePath();
      const pedGeo = new THREE.ExtrudeGeometry(sh, { depth: 1.32, bevelEnabled: false });
      pedGeo.translate(0, pColH + 1.06, propZ - 0.66);
      parianGeos.push(pedGeo);
      // Projecting raking marble cornice beams + warm terracotta pitched roof slopes!
      const slopeLen = Math.hypot(pedW * 0.52, pedH) + 0.45;
      const slopeA = Math.atan2(pedH, pedW * 0.52);
      for (const sx of [-1, 1]) {
        marbleGeos.push(makeBoxGeo(slopeLen, 0.22, 2.18, sx * pedW * 0.26, pColH + 1.08 + pedH * 0.5, propZ, 0, 0, -sx * slopeA));
        propRoofGeos.push(makeBoxGeo(slopeLen, 0.16, 2.38, sx * pedW * 0.26, pColH + 1.24 + pedH * 0.5, propZ, 0, 0, -sx * slopeA));
      }
      // Gilded central & corner acroteria crowning the Propylon
      const acro = new THREE.ConeGeometry(0.36, 1.05, 6);
      acro.translate(0, pColH + 1.15 + pedH + 0.52, propZ);
      goldGeos.push(acro);
    }

    // 4 flanking smoking bronze tripod braziers
    for (const [bx, by, bz] of [
      [-3.1, 1.24, backZ + backD * 0.5 + 0.25],
      [ 3.1, 1.24, backZ + backD * 0.5 + 0.25],
      [-3.2, 0.04, pl.D * 0.5 - 1.1],
      [ 3.2, 0.04, pl.D * 0.5 - 1.1],
    ]) {
      pushTripodBrazierGeos(bronzeGeos, flameGeos, bx, by, bz, 0.95);
    }

    const bannerMat = getEpicBannerMaterial(pl.bannerStyle);
    const meshes = [
      mergeToMesh(porosGeos, poros, { castShadow: false, receiveShadow: true, name: `${pl.name}:podium` }),
      mergeToMesh(marbleGeos, pentelic, { castShadow: pl.castMain, receiveShadow: true, name: `${pl.name}:marble` }),
      mergeToMesh(parianGeos, parian, { castShadow: false, receiveShadow: true, name: `${pl.name}:lions` }),
      mergeToMesh(waterGeos, waterMat, { castShadow: false, receiveShadow: false, name: `${pl.name}:water` }),
      mergeToMesh(timberGeos, timberMat, { castShadow: false, receiveShadow: true, name: `${pl.name}:pergola-timber` }),
      mergeToMesh(vineGeos, vineMat, { castShadow: false, receiveShadow: true, name: `${pl.name}:vines-lilies` }),
      mergeToMesh(lotusGeos, lotusMat, { castShadow: false, receiveShadow: false, name: `${pl.name}:lotus` }),
      mergeToMesh(goldGeos, goldMat, { castShadow: false, receiveShadow: false, name: `${pl.name}:gold` }),
      mergeToMesh(bronzeGeos, bronze, { castShadow: false, receiveShadow: true, name: `${pl.name}:braziers` }),
      mergeToMesh(flameGeos, flameMat, { castShadow: false, receiveShadow: false, name: `${pl.name}:flames` }),
      mergeToMesh(bannerGeos, bannerMat, { castShadow: false, receiveShadow: false, name: `${pl.name}:banners` }),
      propRoofGeos.length ? mergeToMesh(propRoofGeos, monumentTiledRoofMaterial(0xb46f4c), { castShadow: false, receiveShadow: true, name: `${pl.name}:propylon-roof` }) : null,
    ];
    for (const m of meshes) if (m) g.add(m);
    root.add(g);
  }
  return root;
}

/**
 * 4. MONUMENTAL ACADEMY PERISTYLE GYMNASIUM (V9 upper-left behind the olive orchard/vineyards!)
 * Full 4-sided fluted marble peristyle courtyard, warm sun-baked Mediterranean terracotta hipped
 * colonnade roofs, shimmering turquoise central reflecting pool & gilded hero statue.
 */
function buildAcademyPeristyleGymnasium() {
  const W = 34.0;
  const L = 26.0;
  const wingD = 5.4;
  const colH = 5.2;
  const g = makeSiteGroup('AcademyPeristyleGymnasium', [-596, -844], 38, 0.35, { W: W + 2, L: L + 2, maxLift: 2.8 });

  const pentelic = marbleMaterial({ variant: 'pentelic' });
  const poros = marbleMaterial({ variant: 'poros' });
  const terracotta = monumentTiledRoofMaterial(0xb46f4c);
  const waterMat = getAegeanTurquoiseWaterMaterial();
  const goldMat = getBurnishedGoldDomeMaterial();
  const bannerMat = getEpicBannerMaterial('royal');

  const porosGeos = [];
  const marbleGeos = [];
  const roofGeos = [];
  const waterGeos = [];
  const goldGeos = [];
  const bannerGeos = [];

  // Deep battered podium + 3-step crepidoma
  porosGeos.push(makeBoxGeo(W + 3.0, 9.0, L + 3.0, 0, -4.6, 0));
  for (let st = 0; st < 3; st++) {
    marbleGeos.push(makeBoxGeo(W + (2 - st) * 0.75, 0.28, L + (2 - st) * 0.75, 0, -0.56 + st * 0.28, 0));
  }
  const floorY = 0.14;

  // Open 4-sided outer fluted Doric colonnade gallery (lean detail 0.18 for >=34 FPS!)
  const outColGeo = columnGeometry({ order: 'doric', height: colH, detail: 0.18 }).geometry;
  for (let i = 0; i < 10; i++) {
    const cx = -W * 0.47 + (i / 9) * (W * 0.94);
    for (const cz of [-L * 0.47, L * 0.47]) {
      const cg = outColGeo.clone();
      cg.translate(cx, floorY, cz);
      marbleGeos.push(cg);
    }
  }
  for (let j = 1; j < 7; j++) {
    const cz = -L * 0.47 + (j / 7) * (L * 0.94);
    for (const cx of [-W * 0.47, W * 0.47]) {
      const cg = outColGeo.clone();
      cg.translate(cx, floorY, cz);
      marbleGeos.push(cg);
    }
  }
  // Outer continuous marble architrave & cornice supporting the terracotta hipped roofs
  const entOuterY = floorY + colH;
  marbleGeos.push(makeBoxGeo(W + 0.4, 0.72, 0.82, 0, entOuterY + 0.36, -L * 0.47));
  marbleGeos.push(makeBoxGeo(W + 0.4, 0.72, 0.82, 0, entOuterY + 0.36, L * 0.47));
  marbleGeos.push(makeBoxGeo(0.82, 0.72, L + 0.4, -W * 0.47, entOuterY + 0.36, 0));
  marbleGeos.push(makeBoxGeo(0.82, 0.72, L + 0.4, W * 0.47, entOuterY + 0.36, 0));

  // Inner 4-sided fluted Doric peristyle colonnade framing the open courtyard
  const cW = W - wingD * 2;
  const cL = L - wingD * 2;
  const { geometry: colBaseGeo } = columnGeometry({ order: 'doric', height: colH, detail: 0.18 });
  const nx = 8;
  const nz = 6;
  for (let i = 0; i < nx; i++) {
    const cx = -cW * 0.5 + (i / (nx - 1)) * cW;
    for (const cz of [-cL * 0.5, cL * 0.5]) {
      const cg = colBaseGeo.clone();
      cg.translate(cx, floorY, cz);
      marbleGeos.push(cg);
    }
  }
  for (let j = 1; j < nz - 1; j++) {
    const cz = -cL * 0.5 + (j / (nz - 1)) * cL;
    for (const cx of [-cW * 0.5, cW * 0.5]) {
      const cg = colBaseGeo.clone();
      cg.translate(cx, floorY, cz);
      marbleGeos.push(cg);
    }
  }

  // Inner peristyle entablature + 4 warm sun-baked Mediterranean terracotta hipped wing roofs!
  const entY = floorY + colH;
  marbleGeos.push(makeBoxGeo(cW + 1.0, 0.72, 0.75, 0, entY + 0.36, -cL * 0.5));
  marbleGeos.push(makeBoxGeo(cW + 1.0, 0.72, 0.75, 0, entY + 0.36, cL * 0.5));
  marbleGeos.push(makeBoxGeo(0.75, 0.72, cL + 1.0, -cW * 0.5, entY + 0.36, 0));
  marbleGeos.push(makeBoxGeo(0.75, 0.72, cL + 1.0, cW * 0.5, entY + 0.36, 0));

  const roofY = entY + 0.85;
  const roofH = 1.65;
  // North & South pitched roof wings
  for (const sz of [-1, 1]) {
    const zMid = sz * (L * 0.5 - wingD * 0.5);
    const slopeA = Math.atan2(roofH, wingD * 0.55);
    const slopeLen = Math.hypot(wingD * 0.55, roofH) + 0.45;
    roofGeos.push(makeBoxGeo(W + 0.8, 0.24, slopeLen, 0, roofY + roofH * 0.5, zMid - wingD * 0.25, -slopeA, 0, 0));
    roofGeos.push(makeBoxGeo(W + 0.8, 0.24, slopeLen, 0, roofY + roofH * 0.5, zMid + wingD * 0.25, slopeA, 0, 0));
    goldGeos.push(makeBoxGeo(W + 0.4, 0.16, 0.22, 0, roofY + roofH + 0.08, zMid));
  }
  // East & West pitched roof wings
  for (const sx of [-1, 1]) {
    const xMid = sx * (W * 0.5 - wingD * 0.5);
    const slopeA = Math.atan2(roofH, wingD * 0.55);
    const slopeLen = Math.hypot(wingD * 0.55, roofH) + 0.45;
    roofGeos.push(makeBoxGeo(slopeLen, 0.24, cL + 1.2, xMid - wingD * 0.25, roofY + roofH * 0.5, 0, 0, 0, slopeA));
    roofGeos.push(makeBoxGeo(slopeLen, 0.24, cL + 1.2, xMid + wingD * 0.25, roofY + roofH * 0.5, 0, 0, 0, -slopeA));
    goldGeos.push(makeBoxGeo(0.22, 0.16, cL + 1.0, xMid, roofY + roofH + 0.08, 0));
  }

  // Central shimmering turquoise-azure reflecting pool in the open palaestra courtyard!
  const pW = cW * 0.58;
  const pL = cL * 0.54;
  marbleGeos.push(makeBoxGeo(pW + 0.8, 0.52, pL + 0.8, 0, floorY + 0.26, 0));
  waterGeos.push(makeBoxGeo(pW, 0.12, pL, 0, floorY + 0.50, 0));
  // Central gilded bronze hero statue on stepped marble plinth rising from the pool
  marbleGeos.push(makeBoxGeo(1.8, 1.4, 1.8, 0, floorY + 0.72, 0));
  const heroGeo = getSculptedFigureGeometry('apollo') || getSculptedFigureGeometry('athena');
  if (heroGeo) {
    const st = new THREE.Mesh(heroGeo, goldMat);
    st.scale.setScalar(2.1);
    st.position.set(0, floorY + 1.44, 0);
    st.castShadow = false;
    st.userData.castShadow = false;
    g.add(st);
  }

  // Draped royal-blue Athenian banners flanking the front entrance
  for (const sx of [-4.2, 4.2]) {
    bannerGeos.push(makeMonumentBannerGeo(1.3, 3.6, sx, entY - 0.1, L * 0.5 + 0.12, 0));
  }

  const meshes = [
    mergeToMesh(porosGeos, poros, { castShadow: false, receiveShadow: true, name: 'academy:podium' }),
    mergeToMesh(marbleGeos, pentelic, { castShadow: false, receiveShadow: true, name: 'academy:marble' }),
    mergeToMesh(roofGeos, terracotta, { castShadow: false, receiveShadow: true, name: 'academy:terracotta-roof' }),
    mergeToMesh(waterGeos, waterMat, { castShadow: false, receiveShadow: false, name: 'academy:turquoise-pool' }),
    mergeToMesh(goldGeos, goldMat, { castShadow: false, receiveShadow: false, name: 'academy:gold-trim' }),
    mergeToMesh(bannerGeos, bannerMat, { castShadow: false, receiveShadow: false, name: 'academy:banners' }),
  ];
  for (const m of meshes) if (m) g.add(m);
  return g;
}

/** Master builder placing all Vertical Slice 1 Summer 406 BCE monuments at exact ENU coordinates. */
export function buildAthens406BCEMonuments() {
  const root = new THREE.Group();
  root.name = 'athens-406bce-monuments';

  // ---- 1. ACROPOLIS SUMMIT ----
  root.add(buildAcropolisWalls());

  // Parthenon (8 x 17 Doric, 69.51 x 30.86m @ 77.06° ENE, Pentelic marble + 2023 Verri polychromy)
  {
    const s = MONUMENTS_406BCE.parthenon;
    const B = peripteralTemple({
      order: 'doric',
      front: 8,
      side: 17,
      W: s.W,
      L: s.L,
      colH: s.colH,
      steps: 3,
      stepH: 0.51,
      tread: 0.70,
      pitch: 13.5,
      porch: 6,
      gild: 0.85,
      acroteria: 'palmette',
      corners: 'palmette',
      variant: 'pentelic',
      roofTint: 0xf4eee2,
      detail: 0.8,
      name: 'Parthenon',
    });
    const y = heightAt(s.enu[0], s.enu[1]) + 1.55;
    const grp = B.finalize({ position: [s.enu[0], y, s.enu[1]], rotY: bearingToRotY(s.bearingDeg), ao: false });
    disableTempleGoldShadows(grp);
    addFoundationPodium(grp, s.W + 3.0, s.L + 3.0, 9.0, -1.5, marbleMaterial({ variant: 'poros' }));
    addDoricPolychromyBands(grp, s.W, s.L, s.colH, 8, 17);
    // Coffered marble peristyle ceiling visible inside Parthenon colonnade (V1, V2!)
    addCofferedPorticoCeiling(grp, s.W - 2.6, s.L - 2.6, s.colH + 0.15, marbleMaterial({ variant: 'pentelic' }), marbleMaterial({ variant: 'pentelic' }), { step: 3.6 });
    root.add(grp);
  }

  root.add(buildErechtheion());
  root.add(buildPropylaea());

  // Temple of Athena Nike (Ionic amphiprostyle 5.44 x 8.27m on projecting SW bastion + Nike Parapet)
  {
    const s = MONUMENTS_406BCE.athena_nike;
    const B = prostyleTemple({
      order: 'ionic',
      porch: 4,
      amphi: true,
      W: s.W,
      L: s.L,
      colH: s.colH,
      steps: 3,
      stepH: 0.28,
      tread: 0.36,
      pitch: 14,
      gild: 0.6,
      variant: 'pentelic',
      roofTint: 0xe6dac4,
      detail: 0.8,
      name: 'TempleOfAthenaNike',
    });
    const y = heightAt(s.enu[0], s.enu[1]) + 4.2;
    const grp = B.finalize({ position: [s.enu[0], y, s.enu[1]], rotY: bearingToRotY(s.bearingDeg), ao: false });
    disableTempleGoldShadows(grp);
    // Articulated stepped battered ashlar Mycenaean/Classical Nike Bastion (ZERO plain poros boxes!)
    const bastionMat = marbleMaterial({ variant: 'poros' });
    const trimMat = marbleMaterial({ variant: 'pentelic' });
    const parapetMat = marbleMaterial({ variant: 'parian' });
    const darkNiche = marbleMaterial({ variant: 'interior', tint: 0x2c251e });
    addBox(grp, 12.8, 8.5, 15.2, 0, -10.5, 0, bastionMat);
    addBox(grp, 11.4, 5.5, 13.8, 0, -3.6, 0, bastionMat);
    // Stepped ashlar courses, battered plinth ledges, corner drafted quoins & dentil cornice on Nike Bastion!
    addWallArchitecturalRelief(grp, 11.4, 13.8, 5.5, -6.35, bastionMat, trimMat, {
      orthostateH: 1.35, courseStep: 1.15, dentils: true,
    });
    const bPils = [
      { x: -5.78, z: -6.98, w: 0.92, d: 0.92 },
      { x: 5.78, z: -6.98, w: 0.92, d: 0.92 },
      { x: -5.78, z: 6.98, w: 0.92, d: 0.92 },
      { x: 5.78, z: 6.98, w: 0.92, d: 0.92 },
    ];
    addMouldedAntaPilasters(grp, bPils, 5.5, -6.35, trimMat);
    // Authentic Classical recessed ashlar votive niche on West bastion face (-Z) w/ carved marble relief stele (ZERO brown cabinet doors!)
    const nicheStone = marbleMaterial({ variant: 'poros', tint: 0x9b8e78 });
    addBox(grp, 2.9, 2.6, 0.18, 0, -3.55, -6.92, nicheStone, false);
    // Moulded stepped Pentelic architrave frame + pedimented hood framing the votive niche
    addBox(grp, 0.34, 2.85, 0.42, -1.58, -3.55, -6.96, trimMat);
    addBox(grp, 0.34, 2.85, 0.42, 1.58, -3.55, -6.96, trimMat);
    addBox(grp, 3.85, 0.28, 0.56, 0, -2.02, -7.02, trimMat);
    addBox(grp, 4.10, 0.16, 0.66, 0, -1.80, -7.06, trimMat);
    addBox(grp, 3.70, 0.24, 0.52, 0, -4.98, -7.00, trimMat);
    // Carved Parian marble votive relief stele & plinth recessed inside the ashlar niche
    addBox(grp, 1.45, 0.26, 0.34, 0, -4.72, -6.95, parapetMat);
    addBox(grp, 1.12, 1.85, 0.22, 0, -3.65, -6.95, parapetMat);
    addBox(grp, 1.32, 0.16, 0.30, 0, -2.66, -6.96, parapetMat);
    // Overhanging bastion cornice capstone + sculpted Nike Parapet slabs with carved pilasters
    addBox(grp, 12.2, 0.44, 14.6, 0, -0.85, 0, trimMat);
    addBox(grp, 11.4, 1.05, 0.28, 0, -0.20, -6.5, parapetMat);
    addBox(grp, 11.6, 0.16, 0.44, 0, 0.38, -6.5, trimMat);
    addBox(grp, 0.28, 1.05, 13.5, 5.6, -0.20, 0, parapetMat);
    addBox(grp, 0.44, 0.16, 13.7, 5.6, 0.38, 0, trimMat);
    addBox(grp, 0.28, 1.05, 13.5, -5.6, -0.20, 0, parapetMat);
    addBox(grp, 0.44, 0.16, 13.7, -5.6, 0.38, 0, trimMat);
    root.add(grp);
  }

  // Athena Promachos sculpted version in src/world/athens_sculptures.js

  // Brauroneion Pi-Stoa (warm Pentelic ashlar w/ back clerestory windows so V1 center reads as sunlit Classical sanctuary, never dark grey shed!)
  root.add(buildClassicalStoa({ ...MONUMENTS_406BCE.brauroneion, colH: 4.5, wings: true, variant: 'pentelic', wallTint: 0xd4c4a8 }));
  root.add(buildChalkotheke());
  root.add(buildCivicHall({ ...MONUMENTS_406BCE.arrephorion, H: 4.8, variant: 'pentelic' }));
  root.add(buildCivicHall({ ...MONUMENTS_406BCE.zeus_polieus, H: 3.4, variant: 'poros', courtyard: true }));
  {
    const a = MONUMENTS_406BCE.great_altar_athena;
    const g = makeSiteGroup('GreatAltarOfAthena', a.enu, a.bearingDeg, 0.1);
    const m = marbleMaterial({ variant: 'pentelic' });
    const parian = marbleMaterial({ variant: 'parian' });
    const bronze = bronzeMaterial();
    addSteppedCrepidoma(g, a.W + 0.6, a.L + 0.6, 0.65, 3, 0.24, 0.36, m);
    addBox(g, a.W, 1.35, a.L, 0, 1.32, 0, m);
    addBox(g, a.W + 0.55, 0.28, a.L + 0.55, 0, 2.12, 0, parian);
    // Classical Ionic altar volute bolsters along both ends
    const bolGeo = new THREE.CylinderGeometry(0.32, 0.32, a.W + 0.4, 14);
    bolGeo.rotateZ(Math.PI / 2);
    for (const sgn of [-1, 1]) {
      const b = new THREE.Mesh(bolGeo, parian);
      b.position.set(0, 2.38, sgn * (a.L * 0.5 - 0.15));
      b.castShadow = true;
      g.add(b);
    }
    // Bronze sacrificial altar grill table
    addBox(g, a.W * 0.72, 0.14, a.L * 0.72, 0, 2.32, 0, bronze);
    root.add(g);
  }

  // ---- 2. ACROPOLIS SLOPES ----
  root.add(buildPericleanTheatreOfDionysus());
  root.add(buildOdeionOfPericles());
  root.add(buildClassicalStoa({ ...MONUMENTS_406BCE.asclepieion, colH: 4.2, variant: 'poros' }));
  {
    const s = MONUMENTS_406BCE.dionysus_sanctuary;
    const B = prostyleTemple({
      order: 'doric',
      porch: 4,
      amphi: false,
      W: s.W,
      L: s.L,
      colH: 5.5,
      variant: 'poros',
      roofTint: 0xcc825a,
      detail: 0.55,
      name: 'NewTempleOfDionysus',
    });
    const y = heightAt(s.enu[0], s.enu[1]) + 1.0;
    const grp = B.finalize({ position: [s.enu[0], y, s.enu[1]], rotY: bearingToRotY(s.bearingDeg), ao: false });
    addFoundationPodium(grp, s.W + 2, s.L + 2, 8.0, -0.8);
    root.add(grp);
  }

  // ---- 3. CLASSICAL AGORA (OPEN 406 BCE SQUARE) ----
  // Hephaisteion (6 x 13 Doric, 31.77 x 13.75m @ 100.62° East)
  {
    const s = MONUMENTS_406BCE.hephaisteion;
    const B = peripteralTemple({
      order: 'doric',
      front: 6,
      side: 13,
      W: s.W,
      L: s.L,
      colH: s.colH,
      steps: 3,
      stepH: 0.36,
      tread: 0.48,
      pitch: 14,
      porch: 2,
      gild: 0.35,
      variant: 'pentelic',
      roofTint: 0xce845a,
      detail: 0.75,
      name: 'Hephaisteion',
    });
    const y = heightAt(s.enu[0], s.enu[1]) + 1.2;
    const grp = B.finalize({ position: [s.enu[0], y, s.enu[1]], rotY: bearingToRotY(s.bearingDeg), ao: false });
    disableTempleGoldShadows(grp);
    addFoundationPodium(grp, s.W + 2.4, s.L + 2.4, 7.0, -1.0);
    addDoricPolychromyBands(grp, s.W, s.L, s.colH, 6, 13);
    addCofferedPorticoCeiling(grp, s.W - 2.0, s.L - 2.0, s.colH + 0.12, marbleMaterial({ variant: 'pentelic' }), marbleMaterial({ variant: 'pentelic' }), { step: 2.6 });
    root.add(grp);
  }

  root.add(buildClassicalStoa({ ...MONUMENTS_406BCE.royal_stoa, colH: 4.5, variant: 'poros' }));
  root.add(buildClassicalStoa({ ...MONUMENTS_406BCE.stoa_zeus, colH: 5.8, wings: true, variant: 'pentelic' }));
  root.add(buildClassicalStoa({ ...MONUMENTS_406BCE.stoa_poikile, colH: 6.0, variant: 'poros' }));
  root.add(buildCivicHall({ ...MONUMENTS_406BCE.old_bouleuterion_metroon, H: 6.4, variant: 'poros', porch: true }));
  root.add(buildCivicHall({ ...MONUMENTS_406BCE.new_bouleuterion, H: 7.2, variant: 'poros', porch: true }));
  root.add(buildAgoraTholos());
  root.add(buildCivicHall({ ...MONUMENTS_406BCE.altar_twelve_gods, H: 1.6, variant: 'pentelic', courtyard: true }));
  root.add(buildCivicHall({ ...MONUMENTS_406BCE.aiakeion, H: 3.2, variant: 'poros', courtyard: true }));
  root.add(buildClassicalStoa({ ...MONUMENTS_406BCE.south_stoa_i, colH: 5.2, variant: 'poros' }));
  root.add(buildClassicalStoa({ ...MONUMENTS_406BCE.se_fountain_house, colH: 4.2, variant: 'poros' }));
  root.add(buildCivicHall({ ...MONUMENTS_406BCE.mint, H: 4.8, variant: 'poros', courtyard: true }));
  root.add(buildCivicHall({ ...MONUMENTS_406BCE.state_prison, H: 4.6, variant: 'poros', courtyard: true }));
  root.add(buildCivicHall({ ...MONUMENTS_406BCE.simon_shoemaker, H: 3.6, variant: 'mudbrick', courtyard: true }));

  // ---- 4. CIVIC HILLS & ILISSOS ----
  root.add(buildPnyxPhase1());
  {
    const oly = buildUnfinishedOlympieion();
    disableShadowCast(oly); // Distant Ilissos site: skip shadow-pass tris
    root.add(oly);
  }

  // Temple of Apollo Delphinios (distant Ilissos temple — skip shadow-pass tris for >=30 FPS!)
  {
    const s = MONUMENTS_406BCE.apollo_delphinios;
    const B = peripteralTemple({
      order: 'doric',
      front: 6,
      side: 13,
      W: s.W,
      L: s.L,
      colH: s.colH,
      variant: 'poros',
      roofTint: 0xca8058,
      detail: 0.55,
      name: 'ApolloDelphinios',
    });
    const y = heightAt(s.enu[0], s.enu[1]) + 1.0;
    const grp = B.finalize({ position: [s.enu[0], y, s.enu[1]], rotY: bearingToRotY(s.bearingDeg), ao: false });
    addFoundationPodium(grp, s.W + 2, s.L + 2, 7.0, -0.8);
    disableShadowCast(grp);
    root.add(grp);
  }

  // Temple of Artemis Agrotera (distant Ilissos temple — skip shadow-pass tris for >=30 FPS!)
  {
    const s = MONUMENTS_406BCE.artemis_agrotera;
    const B = prostyleTemple({
      order: 'ionic',
      porch: 4,
      amphi: true,
      W: s.W,
      L: s.L,
      colH: s.colH,
      variant: 'pentelic',
      roofTint: 0xd28b62,
      detail: 0.7,
      name: 'ArtemisAgrotera',
    });
    const y = heightAt(s.enu[0], s.enu[1]) + 1.0;
    const grp = B.finalize({ position: [s.enu[0], y, s.enu[1]], rotY: bearingToRotY(s.bearingDeg), ao: false });
    addFoundationPodium(grp, s.W + 2, s.L + 2, 7.0, -0.8);
    disableShadowCast(grp);
    root.add(grp);
  }

  // ---- 5. V6 EPIC GOLDEN ROTUNDAS, ARCHED AQUEDUCTS, NYMPHAEUM PLAZAS & ACADEMY GYMNASIUM ----
  root.add(buildGoldenRotundas());
  root.add(buildClassicalAqueducts());
  root.add(buildNymphaeumPlazas());
  root.add(buildAcademyPeristyleGymnasium());

  // ---- 6. CARVED MONUMENT PLANTER BOXES & MEDITERRANEAN ATTICA FLORA ----
  root.add(buildCarvedMonumentPlanterBoxes());
  root.add(buildAtticaFlora());

  return root;
}
