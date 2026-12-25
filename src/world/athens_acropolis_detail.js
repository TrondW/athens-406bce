import {delivered,patient,whole} from '../core/in-steps.js';
import {at as addressOf} from '../core/address.js';
import {limestoneLedge} from './limestone-ledge.js';
import {splitBoulder} from './limestone-talus.js';
import {standable} from './ground.js';
import { fantasy } from '../data/period.js';
import {filterStaticInstances} from './tree-batches.js';
import {registerDistantGeometry} from '../core/gl-batches.js';
import {chamferBox} from '../arch/geom.js';
// Acropolis Look-Dev Dressing, Photogrammetry Karst Cliffs & Hero Sanctuary (406 BCE):
//   - 7 Real Poly Haven 100% CC0 Photogrammetry 3D Cliff & Boulder GLB Scans
//     (coastal_cliff_01/02/04, rock_face_01/02, boulder_01, coast_land_rocks_02)
//     interleaved via InstancedMesh across West, North, East & South escarpments + summit bedrock
//   - Northwest Acropolis caves of Apollo, Zeus and Pan
//   - Fitted facings and stone drainage channels for the summit circuit
//   - Flush weathered Pentelic Panathenaic flagstones with raised curbstones, rainwater drainage channels,
//     rock-cut sanctuary steps, carved karst bedrock outcrops & stepped votive foundation platforms
//   - Sculptures, with turned marble balusters in the fantasy comparison only
import * as THREE from 'three/webgpu';
import {bareRock} from '../materials/ground-layers.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {copyMonumentPart,mergeMonumentParts} from './monument-geometry.js';
import {
  texture as tslTexture, color as tslColor, vec3, float, mix, clamp, dot,
  positionWorld, normalWorld, smoothstep, mx_fractal_noise_float, mx_noise_float,
} from 'three/tsl';
import { drawBanner } from '../props/bannerArt.js';
import { balustradeGeometry } from '../arch/elements.js';
import { columnInfo } from '../arch/orders.js';
import { columnAxes } from '../arch/temple.js';
import { marbleMaterial } from '../materials/marble.js';
import { summitPlatform } from '../arch/summit-court.js';
import { oldPlan } from '../city/city-plan.js';
import { rampEdges, rampLocal } from './way-grading.js';
import { tinted } from '../arch/ramp-forecourt.js';
import { brauronSteps, brauronWall, earlyWall, flankWalls, kerbWall, rockWay, templeSteps, trophy } from '../arch/entrance-court.js';
import { eastRock } from '../arch/summit-southeast.js';
import { ensureStoneUV } from '../arch/temple-distance.js';
import { westernSteps } from '../arch/western-steps.js';
import { grottoes, grottoGeometry } from '../arch/north-grottoes.js';
import {buildKlepsydra} from '../arch/klepsydra.js';
import {klepsydraDistance} from '../arch/klepsydra-plan.js';
import {tuck} from '../arch/klepsydra-rock.js';
import {createBasinWaterMaterial} from '../core/webgpu_water.js';
import {circuitFace} from '../data/summit-survey.js';
import {circuitFacing,circuitRuns} from '../arch/summit-circuit.js';
import { slopeSurface } from '../city/peripatos-stone.js';
import { distanceToWay, distanceToWorks, promYaw, trophyPosts, votivePlatforms } from './summit-paving.js';
import { bronzeMaterial, goldMaterial } from '../materials/metal.js';
import { heightAt, normalAt } from './athens_heightfield.js';
import { buildAcropolisSculptures } from './athens_sculptures.js';
import { MONUMENTS_406BCE } from '../data/monuments_406bce.js';
import { bearingToRotY } from '../geo/enu.js';
import { mulberry32 } from '../core/rng.js';
import { carryRole, declareRole, roleKey } from '../core/roles.js';
import { declareFinish, finishKey } from '../materials/finish.js';

// ---------------------------------------------------------------------------
// 1. REAL POLY HAVEN CC0 PHOTOGRAMMETRY 3D CLIFF & BOULDER SCANS (GLTFLoader)
// Zero procedural rib-boxes! All 7 real photogrammetry GLBs are loaded once and
// instanced with varied rotation, scale, elevation & subtle Attic limestone tint.
// ---------------------------------------------------------------------------
const CLIFF_MODEL_SPECS = [
  { id: 'coastal_cliff_01',    tint: 0xa99f8c, roughness: 0.92, normalScale: 1.35 },
  { id: 'coastal_cliff_02',    tint: 0xa49a87, roughness: 0.92, normalScale: 1.35 },
  { id: 'coastal_cliff_04',    tint: 0x9e9481, roughness: 0.93, normalScale: 1.30 },
  { id: 'rock_face_01',        tint: 0xa99f8d, roughness: 0.91, normalScale: 1.35 },
  { id: 'rock_face_02',        tint: 0xa29886, roughness: 0.92, normalScale: 1.35 },
  { id: 'boulder_01',          tint: 0xa79d8b, roughness: 0.91, normalScale: 1.30 },
  { id: 'coast_land_rocks_02', tint: 0x9b948a, roughness: 0.92, normalScale: 1.25 },
];

const _gltfLoader = patient(new GLTFLoader());
const _cliffAssetCache = new Map();
let _acropolisAssetsPromise = null;

function tuneAtticLimestoneMaterial(srcMat, spec) {
  // Use crisp world-space triplanar stratified Attic limestone PBR (`FrontSide` only!)
  // Eliminates open-back brown scan fins (`shot_006`/`007`) & stretched UV melted clay on SW Nike Bastion (`shot_018`)!
  const mat = marbleMaterial({
    variant: 'limestone',
    tint: spec.tint,
    roughness: Math.max(0.88, spec.roughness || 0.90),
  });
  mat.side = THREE.FrontSide;
  mat.name = `attic-karst-scan:${spec.id}`;
  declareFinish(mat,{kind:'stone',tinted:true});
  return mat;
}

function loadCliffModelAsset(spec) {
  if (_cliffAssetCache.has(spec.id)) return _cliffAssetCache.get(spec.id);
  if (spec.id === 'coast_land_rocks_02') {
    const ledge = Promise.resolve({ id: spec.id, geometry: splitBoulder(limestoneLedge(), 47), material: tuneAtticLimestoneMaterial(null, spec) });
    _cliffAssetCache.set(spec.id, ledge);
    return ledge;
  }
  const url = addressOf(`/external_assets/pbr/models/${spec.id}.glb`);
  const p = new Promise((resolve) => {
    _gltfLoader.load(
      url,
      (gltf) => {
        let bestMesh = null;
        let bestVerts = -1;
        gltf.scene.traverse((child) => {
          if (child.isMesh && child.geometry) {
            const count = child.geometry.attributes?.position?.count || 0;
            if (count > bestVerts) {
              bestVerts = count;
              bestMesh = child;
            }
          }
        });
        if (!bestMesh) {
          console.warn(`[acropolis-cliffs] no mesh in ${url}`);
          resolve(null);
          return;
        }
        const geo = bestMesh.geometry.clone();
        if (!geo.attributes.normal) geo.computeVertexNormals();
        geo.computeBoundingBox();
        geo.computeBoundingSphere();
        const rawMat = Array.isArray(bestMesh.material) ? bestMesh.material[0] : bestMesh.material;
        const mat = tuneAtticLimestoneMaterial(rawMat, spec);
        resolve({ id: spec.id, geometry: geo, material: mat });
      },
      undefined,
      (err) => {
        console.warn(`[acropolis-cliffs] failed to load ${url}:`, err?.message || err);
        resolve(null);
      },
    );
  });
  _cliffAssetCache.set(spec.id, p);
  return p;
}

/** Await all 7 Poly Haven photogrammetry cliff/boulder GLB scans before signaling ready. */
export function waitForAcropolisAssets() {
  return _acropolisAssetsPromise || Promise.resolve();
}

const besideRamp = (x, z) => {
  const [u, v] = rampLocal(x, z);
  return u > rampEdges[0] - 9 && u < rampEdges[1] + 9 && v > 20 && v < 92;
};
function isExcludedFromCliffs(wx, wz) {
  // Theatre of Dionysus orchestra, timber ikria & ENTIRE South Cliff directly above Theatre & Asclepieion (zero pancake rocks in 07/08!)
  if (wz > 60 && Math.hypot(wx - 92, wz - 101) < 43) return true;
  if (wx > -42 && wx < 170 && wz > 14 && wz < 98) return true;
  // Odeion of Pericles (keep SE slope clear of Odeion podium & steps!)
  if (Math.hypot(wx - 178, wz - 121) < 58) return true;
  // Temple of Athena Nike temple top only (allow cliff crags to hug the steep slope BELOW the bastion!)
  if (Math.hypot(wx + 159.4, wz + 3.2) < 14 && heightAt(wx, wz) > 136) return true;
  // Propylaea & full West Panathenaic Sacred Ramp corridor (keep limestone crags cleanly tucked to the sides!)
  if (Math.hypot(wx + 137, wz + 23.8) < 28) return true;
  {
    const pdx = wx + 137, pdz = wz + 23.8;
    const pRot = bearingToRotY(MONUMENTS_406BCE.propylaea.bearingDeg);
    const pc = Math.cos(pRot), ps = Math.sin(pRot);
    const plx = pdx * pc - pdz * ps;
    const plz = pdx * ps + pdz * pc;
    if (plz >= 0 && plz <= 81 && Math.abs(plx) < 10.5) return true;
  }
  // Sanctuary of Asclepius (South slope terrace & cliff foot)
  if (Math.hypot(wx + 31, wz - 71) < 27 || Math.hypot(wx + 31.5, wz - 86) < 22) return true;
  // Erechtheion & Pandroseion precinct (North summit)
  if (Math.hypot(wx + 23, wz + 65) < 34) return true;
  return false;
}

export function buildPhotogrammetryAcropolisCliffs() {
  const g = new THREE.Group();
  g.name = 'acropolis-photogrammetry-cliffs';

  const rnd = mulberry32(4060889);

  const buckets = {
    coastal_cliff_01: [],
    coastal_cliff_02: [],
    coastal_cliff_04: [],
    rock_face_01: [],
    rock_face_02: [],
    boulder_01: [],
    coast_land_rocks_02: [],
  };

  const pushInst = (id, x, y, z, rx, ry, rz, sx, sy, sz, cast = true, shade = 1.0) => {
    const warmR = Math.min(1.06, Math.max(0.80, shade * (1.01 + (rnd() - 0.5) * 0.10)));
    const warmG = Math.min(1.02, Math.max(0.76, shade * (0.95 + (rnd() - 0.5) * 0.10)));
    const warmB = Math.min(0.95, Math.max(0.70, shade * (0.86 + (rnd() - 0.5) * 0.10)));
    buckets[id].push({
      x, y, z, rx, ry, rz, sx, sy, sz, cast,
      r: warmR, g: warmG, b: warmB,
    });
  };

  // Helper: place a deeply-embedded (60-75% buried!) stratified limestone outcrop — NEVER floating chips on the South cliff!
  const placeMonolithCrag = (wx, wz, scaleBase, { maxTop = 146.0, cast = true, shade = 1.0, outPull = -1.8, sinkFactor = 0.78 } = {}) => {
    if (isExcludedFromCliffs(wx, wz)) return;
    // The bank beside the ramp is dressed back to its wall.
    if (!oldPlan && besideRamp(wx, wz)) return;
    // Keep the ENTIRE South Cliff & upper Theatre Peripatos (V6/07 & 08) 100% free of smooth pink-beige pasted chips!
    if (wx > -85 && wx < 170 && wz > 14 && wz < 98) return;
    const [nx, ny, nz] = normalAt(wx, wz, 3.5);
    const hLen = Math.hypot(nx, nz) || 1.0;
    const px = wx + (nx / hLen) * outPull;
    const pz = wz + (nz / hLen) * outPull;
    if (isExcludedFromCliffs(px, pz)) return;
    if (px > -85 && px < 170 && pz > 14 && pz < 98) return;
    const wy = heightAt(px, pz);
    const slopeYaw = Math.atan2(nx, nz);

    // Use lean 2,800-tri stratified coast_land_rocks_02 instead of 20,013-tri boulder_01 (saves ~1.37M scene tris!)
    const id = 'coast_land_rocks_02';
    // 3x scale variance (0.50..1.45x) so rock outcrops never look like identical repeated stamps!
    const var3x = 0.50 + rnd() * 0.95;
    const sx = scaleBase * var3x * 0.78;
    const sy = scaleBase * var3x * 0.52;
    const sz = scaleBase * var3x * 0.72;
    const halfH = sy * 0.65;

    // Seat deeply (>= 55% buried!) into the cliff slope so rock faces fuse organically with bedrock!
    const y = Math.min(wy - halfH * Math.max(0.76, sinkFactor), maxTop - halfH);
    const ry = slopeYaw + (rnd() - 0.5) * Math.PI * 1.1;
    const rx = (rnd() - 0.5) * 0.14;
    const rz = (rnd() - 0.5) * 0.14;
    pushInst(id, px, y, pz, rx, ry, rz, sx, sy, sz, cast, shade);
  };

  // Acropolis escarpment perimeter (clockwise, matching Fortification Walls in athens_monuments.js)
  const wallPts = circuitFace;

  // ---- A. FULL 360° ACROPOLIS ESCARPMENT (NORTH, EAST, SOUTH, WEST) ----
  // Lean high-impact monolithic limestone buttresses around the entire rim (helps V7 >= 36 FPS!)
  for (let s = 0; s < wallPts.length - 1; s++) {
    const [x0, z0] = wallPts[s];
    const [x1, z1] = wallPts[s + 1];
    const dx = x1 - x0;
    const dz = z1 - z0;
    const segLen = Math.hypot(dx, dz);
    const outX = dz / segLen;
    const outZ = -dx / segLen;

    const nSteps = Math.max(3, Math.round(segLen / 16.0));
    for (let k = 0; k < nSteps; k++) {
      const t = (k + 0.5) / nSteps + (rnd() - 0.5) * 0.05;
      const bx = x0 + dx * t;
      const bz = z0 + dz * t;

      // Upper monolith tier hugging the retaining wall plinth
      placeMonolithCrag(bx + outX * (5.5 + rnd() * 3.0), bz + outZ * (5.5 + rnd() * 3.0), 8.2 + rnd() * 3.0, {
        maxTop: 145.6, cast: k % 2 === 0, shade: 1.00, outPull: 1.5,
      });
      // Lower escarpment monolith tier
      placeMonolithCrag(bx + outX * (15.5 + rnd() * 4.5), bz + outZ * (15.5 + rnd() * 4.5), 9.0 + rnd() * 3.2, {
        maxTop: 138.0, cast: false, shade: 0.94, outPull: 2.0,
      });
    }
  }

  // ---- B. HERO VIEW 1: 100% COVERAGE OF SW ESCARPMENT + LOWER-LEFT SLOPE BELOW NIKE BASTION! ----
  // Covers from far-left below Nike Bastion (-186, -2) all the way across the SW Kimonian wall (-45, 56)!
  const swWallSegs = [
    { a: [-177, 1],  b: [-147, 5] }, // Under the bastion of Nike
    { a: [-147, 5],  b: [-111, 16] }, // South-west wall, left bay
    { a: [-111, 16], b: [-45, 39] },  // South-west wall, right bay
  ];
  for (let si = 0; si < swWallSegs.length; si++) {
    const seg = swWallSegs[si];
    const dx = seg.b[0] - seg.a[0];
    const dz = seg.b[1] - seg.a[1];
    const len = Math.hypot(dx, dz);
    const outX = -dz / len; // outward SW normal (negative X, positive Z)
    const outZ = dx / len;
    const cols = Math.max(3, Math.round(len / 9.5));
    for (let i = 0; i <= cols; i++) {
      const t = i / cols;
      const bx = seg.a[0] + dx * t;
      const bz = seg.a[1] + dz * t;
      const rows = [
        { out: 3.5,  sc: 7.4, maxTop: si === 0 ? 137.5 : 144.8, cast: true,  shade: 1.02 },
        { out: 12.5, sc: 8.8, maxTop: si === 0 ? 134.0 : 140.5, cast: i % 2 === 0, shade: 0.98 },
        { out: 23.0, sc: 9.4, maxTop: 133.0, cast: false, shade: 0.93 },
      ];
      for (let r = 0; r < rows.length; r++) {
        const row = rows[r];
        placeMonolithCrag(
          bx + outX * row.out + (rnd() - 0.5) * 2.8,
          bz + outZ * row.out + (rnd() - 0.5) * 2.8,
          row.sc + rnd() * 1.8,
          { maxTop: row.maxTop, cast: row.cast, shade: row.shade, outPull: 0.35, sinkFactor: 0.58 },
        );
      }
    }
  }

  // Extra dense foreground crag cluster directly below Nike Bastion (V1 lower-left cropC1/D0!)
  const nikeSlopeCrags = [
    [-196, 22, 8.8], [-190, 14, 8.4], [-182, 10, 8.2], [-174, 12, 8.4],
    [-166, 14, 8.4], [-158, 16, 8.6], [-150, 18, 8.6], [-142, 22, 8.8],
    [-192, 30, 9.2], [-182, 24, 9.2], [-172, 22, 9.2], [-162, 26, 9.2],
    [-172, 32, 9.5], [-160, 38, 9.8], [-148, 42, 9.4], [-176, 16, 8.6],
    [-164, 24, 8.8], [-150, 30, 8.8], [-138, 36, 9.0], [-188, 38, 8.8],
    [-178, 38, 9.2], [-166, 48, 9.2], [-152, 52, 9.0], [-134, 48, 9.2],
    // Round 46/48 [Shot 14 / crop_11]: Stepped rocky Acropolis limestone shoulder crags clothing BOTH flanks of the Propylaea Sacred Ramp
    // (kills the bare smooth curved tan dirt hump below the left votive column in crop_11!)
    [-207, -43, 7.6], [-188, -32, 8.2], [-176, -34, 8.4], [-164, -36, 7.8],
    [-204, -22, 7.8], [-191, -38, 8.4], [-182, -40, 8.2], [-192, -22, 8.0],
    [-184, -26, 8.2], [-174, -29, 7.8], [-200, -16, 7.6], [-196, -20, 7.8],
    [-190, -28, 8.4], [-180, -36, 8.2], [-170, -40, 8.0], [-206, -28, 8.2],
    // Keep the western talus between the sacred ramp and the shorter
    // southern ascent. The former crown passed through its upper treads.
    [-199,   3, 7.8], [-186,   6, 7.6], [-178,   5, 7.4], [-188,  10, 8.0],
  ];
  for (const [nx, nz, nsc] of nikeSlopeCrags) {
    placeMonolithCrag(nx, nz, nsc, { maxTop: 141.0, cast: false, shade: 0.99, outPull: 0.45, sinkFactor: 0.44 });
  }

  // ---- C. HERO VIEW 6: South Cliff left completely clean for geometric heightfield limestone terracing (ZERO pasted chips!) ----

  // ---- D. LOWER TALUS SCREE & FALLEN BOULDERS AROUND ACROPOLIS BASE (FLATTER BASE ONLY!) ----
  // Keep coast_land_rocks_02 & boulder_01 strictly on gentle lower talus (castShadow = false)!
  for (let i = 0; i < 36; i++) {
    const theta = (i / 36) * Math.PI * 2 + (rnd() - 0.5) * 0.05;
    const diffW = Math.abs(Math.atan2(Math.sin(theta - Math.PI), Math.cos(theta - Math.PI)));
    if (diffW < 0.28) continue;
    const rx = 166 + rnd() * 18;
    const rz = 84 + rnd() * 14;
    const angRot = (-8.0 * Math.PI) / 180;
    const ax = Math.cos(theta) * rx;
    const az = Math.sin(theta) * rz;
    const wx = ax * Math.cos(angRot) + az * Math.sin(angRot) - 38.0;
    const wz = -ax * Math.sin(angRot) + az * Math.cos(angRot) - 4.0;
    if (isExcludedFromCliffs(wx, wz)) continue;
    // Skip entire South Cliff / Theatre Peripatos / SE Odeion shoulder so ZERO smooth beige blobs jut out in 07/08!
    if (wx > -85 && wx < 170 && wz > 14 && wz < 98) continue;
    if (wx > 102 && wz > 20) continue;

    // Two crowns on the northwest shoulder pierced the Peripatos by
    // up to 1.74 m. Move uphill along the road normal, preserving
    // the original scatter decisions and orientation of every scan.
    const onBend = i === 21 || i === 22;
    const x = wx + (onBend ? 6.4 : 0), z = wz + (onBend ? 4.8 : 0);
    const wy = heightAt(x, z);
    const s = 1.8 + rnd() * 2.4;
    pushInst(
      'coast_land_rocks_02', x, wy + s * 0.12, z,
      (rnd() - 0.5) * 0.40, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.40,
      s * (0.9 + rnd() * 0.35), s * (0.62 + rnd() * 0.28), s * (0.9 + rnd() * 0.35),
      false, 0.92,
    );
  }

  // ---- E. VIEW 2 SUMMIT CARVED KARST BEDROCK OUTCROPS (BROAD LEFT + RIGHT COVERAGE!) ----
  // Crisp sunlit karst bedrock outcrops sunk flush across the entire V2 summit ground (cropD1/F1)!
  const summitBedrockSpots = [
    // Left flank (toward Erechtheion & North terrace)
    { x: -120, z: -38, id: 'coast_land_rocks_02', sx: 6.2, sy: 2.3, sz: 5.8, ry: 0.4 },
    // Seat the exposed crowns above the northern verge of the Way. These
    // scans used to rise through the treads and the crossing by up to 1.46 m.
    { x: -194, z: -32.8, id: 'coast_land_rocks_02', sx: 4.4, sy: 2.2, sz: 4.0, ry: 0.7 },
    { x: -189.5, z: -36.8, id: 'coast_land_rocks_02', sx: 4.8, sy: 2.4, sz: 4.2, ry: 1.9 },
    { x: -189.2, z: -32.2, id: 'coast_land_rocks_02', sx: 4.6, sy: 2.3, sz: 4.0, ry: 2.8 },
    { x: -185, z: -33, id: 'coast_land_rocks_02', sx: 4.8, sy: 2.4, sz: 4.2, ry: 0.3 },
    { x: -108, z: -44, id: 'coast_land_rocks_02', sx: 6.8, sy: 2.2, sz: 6.0, ry: 1.7 },
    { x: -94,  z: -48, id: 'coast_land_rocks_02', sx: 6.4, sy: 2.1, sz: 5.6, ry: 2.5 },
    { x: -80,  z: -46, id: 'coast_land_rocks_02', sx: 6.6, sy: 2.2, sz: 5.8, ry: 0.9 },
    { x: -64,  z: -47, id: 'coast_land_rocks_02', sx: 6.2, sy: 2.1, sz: 5.4, ry: 3.0 },
    { x: -48,  z: -48, id: 'coast_land_rocks_02', sx: 6.0, sy: 2.0, sz: 5.2, ry: 1.4 },
    { x: -32,  z: -46, id: 'coast_land_rocks_02', sx: 5.8, sy: 2.0, sz: 5.2, ry: 0.3 },
    { x: -12,  z: -48, id: 'coast_land_rocks_02', sx: 6.2, sy: 2.1, sz: 5.4, ry: 2.4 },
    { x: 14,   z: -48, id: 'coast_land_rocks_02', sx: 6.4, sy: 2.2, sz: 5.6, ry: 1.5 },
    // Right flank (between Panathenaic Way, Athena Promachos, Chalkotheke & Parthenon West!)
    { x: -106, z: -20, id: 'coast_land_rocks_02', sx: 5.8, sy: 2.0, sz: 5.2, ry: 2.6 },
    { x: -94,  z: -16, id: 'coast_land_rocks_02', sx: 6.2, sy: 2.1, sz: 5.4, ry: 0.8 },
    { x: -78,  z: -21, id: 'coast_land_rocks_02', sx: 6.0, sy: 2.0, sz: 5.2, ry: 2.1 },
    { x: -66,  z: -15, id: 'coast_land_rocks_02', sx: 6.4, sy: 2.1, sz: 5.6, ry: 0.5 },
    { x: -52,  z: -19, id: 'coast_land_rocks_02', sx: 5.8, sy: 1.9, sz: 5.0, ry: 1.2 },
    { x: -38,  z: -15, id: 'coast_land_rocks_02', sx: 5.6, sy: 1.9, sz: 4.8, ry: 2.9 },
    { x: -24,  z: -22, id: 'coast_land_rocks_02', sx: 5.4, sy: 1.8, sz: 4.8, ry: 0.7 },
    { x: 32,   z: -36, id: 'coast_land_rocks_02', sx: 5.8, sy: 2.0, sz: 5.0, ry: 0.8 },
    // Low weathered limestone outcrops tucked along terrace seams & V2 summit foreground (lean 2.8k-tri coast_land_rocks_02!)
    { x: -116, z: -35, id: 'coast_land_rocks_02', sx: 1.8, sy: 0.78, sz: 1.5, ry: 0.6 },
    { x: -106, z: -26, id: 'coast_land_rocks_02', sx: 2.1, sy: 0.85, sz: 1.7, ry: 1.4 },
    { x: -96,  z: -46, id: 'coast_land_rocks_02', sx: 1.9, sy: 0.82, sz: 1.6, ry: 2.1 },
    { x: -84,  z: -20, id: 'coast_land_rocks_02', sx: 2.0, sy: 0.76, sz: 1.7, ry: 0.3 },
    { x: -64,  z: -44, id: 'coast_land_rocks_02', sx: 1.8, sy: 0.78, sz: 1.5, ry: 1.3 },
    { x: -72,  z: -18, id: 'coast_land_rocks_02', sx: 1.8, sy: 0.76, sz: 1.5, ry: 1.9 },
    { x: -56,  z: -24, id: 'coast_land_rocks_02', sx: 2.2, sy: 0.84, sz: 1.8, ry: 2.5 },
    { x: -42,  z: -16, id: 'coast_land_rocks_02', sx: 1.7, sy: 0.72, sz: 1.4, ry: 2.8 },
  ];
  for (const sp of summitBedrockSpots) {
    // Keep Erechtheion & Pandroseion steps 100% clear of stray bedrock outcrops (shot_015!)
    if (distanceToWay(sp.x,sp.z) < 5.5 || distanceToWorks(sp.x,sp.z) < 5 || Math.hypot(sp.x + 22.8, sp.z + 65.4) < 26) continue;
    const wy = heightAt(sp.x, sp.z);
    const sink = sp.id === 'boulder_01' ? 0.18 : 0.02;
    pushInst(
      sp.id, sp.x, wy - sink, sp.z,
      0.0, sp.ry, 0.0,
      sp.sx, sp.sy, sp.sz, false, 1.04,
    );
  }

  // Kick off async GLB loading for all 7 photogrammetry scans and populate InstancedMeshes
  const dummy = new THREE.Object3D();
  const ground=slopeSurface(),point=new THREE.Vector3();
  function fitSouthwestScan(it,positions){
    // The scan is a thin bed with a long Z axis. On the southwest
    // escarpment, a horizontal placement left bright shelves projecting
    // over the cliff. Align local up with the bank before turning the
    // stone about its own normal, preserving the individual rotations.
    const {x,z}=it;
    const [nx,ny,nz]=normalAt(x,z,3);
    if(ny>.90)return;
    const yaw=Math.atan2(nx,nz);
    dummy.rotation.set(Math.acos(ny),yaw,0,'YXZ');
    dummy.rotateY(it.ry-yaw);
    dummy.scale.x*=.72;
    dummy.scale.z*=.68;
    dummy.position.y=ground(x,z)-.18;
    dummy.updateMatrix();
    // The actual triangulated bank bends away from the mean tangent.
    // Sample across the scan once at load, sinking any long projecting
    // ends while leaving the shared vertex buffer and distant tier intact.
    let recess=0;
    for(let j=0;j<positions.count;j+=8){
      point.fromBufferAttribute(positions,j).applyMatrix4(dummy.matrix);
      recess=Math.max(recess,point.y-ground(point.x,point.z)-.95);
    }
    dummy.position.y-=recess;
  }

  _acropolisAssetsPromise = delivered(Promise.all(CLIFF_MODEL_SPECS.map((spec) => loadCliffModelAsset(spec))))
    .then((assets) => {
      for (const asset of assets) {
        if (!asset) continue;
        // None over the sunken court and spring house.
        const list = (buckets[asset.id] || []).filter(it=>fantasy||klepsydraDistance(it.x,it.z)>it.sx*1.1);
        if (!list.length) continue;

        const castList = list.filter((it) => it.cast);
        const noCastList = list.filter((it) => !it.cast);

        const spawnBatch = (items, castShadow, suffix) => {
          if (!items.length) return;
          const im = new THREE.InstancedMesh(asset.geometry, asset.material, items.length);
          im.name = `acropolis:photogrammetry-${asset.id}-${suffix}`;
          declareRole(im,{cull:'standing',ground:'outcrop',...(suffix==='talus'&&asset.id==='coast_land_rocks_02'&&{distant:'talus'})});
          bareRock(im);
          im.castShadow = castShadow;
          if (!castShadow) im.userData.castShadow = false;
          im.receiveShadow = true;
          for (let i = 0; i < items.length; i++) {
            const it = items[i];
            dummy.position.set(it.x, it.y, it.z);
            dummy.rotation.set(it.rx, it.ry, it.rz,'XYZ');
            dummy.scale.set(it.sx, it.sy, it.sz);
            if(asset.id==='coast_land_rocks_02'&&(!oldPlan||it.x>=-166&&it.x<=-85&&it.z>=14&&it.z<=61))
              fitSouthwestScan(it,asset.geometry.attributes.position);
            dummy.updateMatrix();
            im.setMatrixAt(i, dummy.matrix);
          }
          im.instanceMatrix.needsUpdate = true;
          im.computeBoundingSphere();
          if(!castShadow)filterStaticInstances(im,.10);
          g.add(im);
        };

        spawnBatch(castList, true, 'hero');
        spawnBatch(noCastList, false, 'talus');
      }
    });

  return g;
}

// ---------------------------------------------------------------------------
// 1B. The northwest rock sanctuaries
// ---------------------------------------------------------------------------
export function buildAcropolisSacredCaves() {
  const g = new THREE.Group();
  g.name = 'acropolis-sacred-grotto-caves';
  const stone = marbleMaterial({
    variant:'limestone', tint:0xa89890, roughness:.92, coursing:0, vertexColors:true,
  });
  const terrain = slopeSurface();
  for(const spec of grottoes){
    const {x,z,yaw,name,scale:k=1} = spec;
    const y = terrain(x,z), c = Math.cos(yaw), s = Math.sin(yaw);
    const floor = (u,v)=>(terrain(x+k*(c*u+s*v),z+k*(c*v-s*u))-y)/k;
    const geometry = grottoGeometry(spec,floor);
    // Its skirt lay on the slope that is opened for the Klepsydra. Tuck what
    // would hang there into the new rock.
    if(!fantasy){
      const p=geometry.attributes.position;let moved=false;
      for(let i=0;i<p.count;i++){
        const u=p.getX(i),v=p.getZ(i),a=[x+k*(c*u+s*v),y+k*p.getY(i),z+k*(c*v-s*u)],b=tuck(...a);
        if(b[0]===a[0]&&b[1]===a[1]&&b[2]===a[2])continue;
        const dx=(b[0]-x)/k,dz=(b[2]-z)/k;
        p.setXYZ(i,c*dx-s*dz,(b[1]-y)/k,s*dx+c*dz);moved=true;
      }
      if(moved)geometry.computeVertexNormals();
    }
    // The same rock as the cliff round it, not a plaster of another colour.
    const cave = new THREE.InstancedMesh(geometry,stone,1);
    cave.setMatrixAt(0,new THREE.Matrix4());
    cave.name = name;
    declareRole(cave,{ground:'outcrop'});bareRock(cave);
    cave.position.set(x,y,z);
    cave.rotation.y = yaw;
    cave.scale.setScalar(k);
    cave.castShadow = cave.receiveShadow = true;
    g.add(cave);
  }
  return g;
}

// ---------------------------------------------------------------------------
// 2. Summit wall facing. The original members and their beds are part
// of buildAcropolisWalls(), on the same axes as these facing blocks.
// ---------------------------------------------------------------------------
// The spring house and paved court beneath them (src/arch/klepsydra.js).
export function buildKlepsydraSpring() {
  const stone=(tint,variant='poros')=>marbleMaterial({variant,tint,roughness:.88,coursing:0,vertexColors:true});
  return buildKlepsydra(slopeSurface(),{
    poros:stone(0xc3b594),hard:stone(0xd2bd8c),grey:stone(0xa3a096),
    marble:stone(0xdad5c8,'weathered'),dark:stone(0x4a4640),clay:stone(0xb5673e,'terracotta'),
    timber:stone(0x8a6a48,'timber'),
    rock:marbleMaterial({variant:'limestone',tint:0xa89890,roughness:.92,coursing:0,vertexColors:true}),
    water:createBasinWaterMaterial({mode:'covered'}),
  });
}

export function buildAcropolisWallMasonryDetail() {
  const stone=marbleMaterial({variant:'poros',tint:0xc2b296,roughness:.82,coursing:0});
  const cap=marbleMaterial({variant:'pentelic',tint:0xd4c5ab,coursing:0});
  return circuitFacing(circuitRuns(heightAt),slopeSurface(),stone,cap,registerDistantGeometry);
}

// ---------------------------------------------------------------------------
// 3. FLUSH PANATHENAIC WAY FLAGSTONES, DRAINAGE CHANNELS, ROCK-CUT STEPS &
//    STEPPED VOTIVE FOUNDATION PLATFORMS (SUMMIT VIEW 2!)
// ---------------------------------------------------------------------------
export function buildAcropolisPavingTerraces() {
  const g = new THREE.Group();
  g.name = 'acropolis-paving-terraces';

  const pentelic = marbleMaterial({ variant: 'weathered', tint: 0xd0c2a8, roughness: 0.66 });
  const limestone = marbleMaterial({ variant: 'poros', tint: 0xb7a68b, roughness: 0.80 });

  // Bare rock and the walls of the entrance court. No slab paving was found
  // here (Stevens 1936), so the ground between the monuments stays living rock.
  const drawn = slopeSurface();
  const ground = (x, z) => Math.max(heightAt(x, z), drawn(x, z));
  const rock = marbleMaterial({variant:'limestone',tint:0xc0c0c0,roughness:.90,coursing:0,vertexColors:true});
  // Tints snap to steps of 16. Keep red a step above green or stone turns olive.
  const rough = marbleMaterial({variant:'poros',tint:0xc8b8a0,roughness:.93,coursing:0,vertexColors:true});
  const hewn = marbleMaterial({variant:'poros',tint:0xd8c6a4,roughness:.84,coursing:0,vertexColors:true});
  const stairs = templeSteps();
  for (const [geometry, material, name, walkable, shadow] of [
    [rockWay(ground), rock, 'rock-cut-way', true, false],
    [eastRock(ground), rock, 'rock-cut-east', true, false],
    [earlyWall(ground), rough, 'early-terrace-wall', false, true],
    [brauronWall(ground), hewn, 'brauroneion-terrace-wall', false, true],
    [brauronSteps(ground), rough, 'brauroneion-rock-steps', true, false],
    [stairs.rock, rock, 'parthenon-court-steps-rock', true, true],
    [stairs.poros, hewn, 'parthenon-court-steps-poros', true, true],
    [kerbWall(ground), hewn, 'parthenon-terrace-kerb', false, true],
    [flankWalls(ground), hewn, 'west-court-walls', false, true],
  ]) {
    tinted(geometry);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = 'acropolis:' + name;
    declareRole(mesh, name.startsWith('rock-cut-') ? { ground: 'outcrop' } : {});
    mesh.castShadow = shadow; mesh.userData.castShadow = shadow;
    mesh.receiveShadow = true;
    if (walkable) Object.assign(mesh.userData, { walkable: true, noMerge: true });
    else standable(mesh); // where a wall is low enough to step on
    g.add(mesh);
  }

  // Stepped votive platforms on the northern terrace.
  for (const vp of votivePlatforms) {
    const wy = heightAt(vp.x, vp.z);
    const vg = new THREE.Group();
    vg.name = 'acropolis:votive-platform';
    vg.position.set(vp.x, wy, vp.z);
    vg.rotation.y = vp.yaw;

    const {bed,steps} = summitPlatform(vp);
    const base = new THREE.Mesh(bed, limestone);
    base.receiveShadow = true;
    base.userData.castShadow = false;
    vg.add(base);

    const plinth = new THREE.Mesh(steps, pentelic);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    vg.add(plinth);

    g.add(vg);
  }

  // The trophies before the Promachos.
  const arms = trophy();
  for (const [geometry, material, name] of [
    [arms.wood, marbleMaterial({ variant: 'timber' }), 'posts'],
    [arms.bronze, bronzeMaterial(), 'armour'],
    [arms.wicker, marbleMaterial({ variant: 'timber', tint: 0xc9a56b }), 'wicker'],
    [arms.cloth, new THREE.MeshStandardMaterial({ name: 'trophy-wool', color: 0xffffff, roughness: .95, side: THREE.DoubleSide }), 'tunics'],
  ]) {
    ensureStoneUV(geometry);
    const mesh = new THREE.InstancedMesh(geometry, material, trophyPosts.length);
    const m = new THREE.Matrix4();
    trophyPosts.forEach(([x, z], i) => mesh.setMatrixAt(i, m.makeRotationY(promYaw).setPosition(x, ground(x, z), z)));
    // Madder, saffron and walnut dyes, long faded in the sun.
    if (name === 'tunics') [0x9c5a44, 0xb99355, 0x84715a].forEach((c, i) => mesh.setColorAt(i, new THREE.Color(c)));
    mesh.name = 'acropolis:trophy-' + name;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    g.add(mesh);
  }

  // The smaller southern approach is independent of the main ramp
  // through the Propylaea. Fit its crossfall to the sculpted rock.
  {
    const stairStone = marbleMaterial({variant:'poros',tint:0xb7a68b,roughness:.80,coursing:0,vertexColors:true});
    const stairs = new THREE.Mesh(westernSteps(slopeSurface()), stairStone);
    stairs.name = 'acropolis:west-approach-stairs';
    stairs.receiveShadow = true;
    stairs.userData.castShadow = false;
    stairs.userData.walkable = true;
    stairs.userData.noMerge = true;
    g.add(stairs);

    const warmTerraceMat = marbleMaterial({ variant: 'poros', tint: 0xcabaa0, roughness: 0.78 });
    const westTerraces = [
      { pts: [[-196, 16], [-182, 11], [-167, 8]], h: 5.5, topOffset: 0.18, thick: 1.55 },
      { pts: [[-190,  7], [-178,  3], [-166, 2]], h: 5.2, topOffset: 0.14, thick: 1.45 },
    ];
    for (const wt of westTerraces) {
      // Sample minimum ground elevation along the wall run so the horizontal terrace crest sits naturally against the slope
      let minTopY = Infinity;
      for (const [tx, tz] of wt.pts) {
        const hy = heightAt(tx, tz);
        if (hy < minTopY) minTopY = hy;
      }
      const terraceTopY = minTopY + wt.topOffset;
      for (let s = 0; s < wt.pts.length - 1; s++) {
        const [x0, z0] = wt.pts[s];
        const [x1, z1] = wt.pts[s + 1];
        const dx = x1 - x0, dz = z1 - z0;
        const len = Math.hypot(dx, dz);
        const cx = (x0 + x1) * 0.5, cz = (z0 + z1) * 0.5;
        const yaw = Math.atan2(dx, dz) - Math.PI * 0.5;

        const wall = new THREE.Mesh(new THREE.BoxGeometry(len + 0.9, wt.h, wt.thick), warmTerraceMat);
        wall.position.set(cx, terraceTopY - wt.h * 0.5, cz);
        wall.rotation.y = yaw;
        wall.castShadow = false; wall.userData.castShadow = false; wall.receiveShadow = true;
        g.add(wall);

        // Two-tier real chamfered overhanging stone coping cap + mid-height batter stringcourse (D15)
        const cap = new THREE.Mesh(chamferBox(len + 1.15, 0.22, wt.thick + 0.34, 0.032, 2), pentelic);
        cap.position.set(cx, terraceTopY + 0.11, cz);
        cap.rotation.y = yaw;
        cap.castShadow = false; cap.userData.castShadow = false; cap.receiveShadow = true;
        g.add(cap);

        const capLip = new THREE.Mesh(chamferBox(len + 1.32, 0.12, wt.thick + 0.50, 0.025, 2), pentelic);
        capLip.position.set(cx, terraceTopY + 0.26, cz);
        capLip.rotation.y = yaw;
        capLip.castShadow = false; capLip.userData.castShadow = false; capLip.receiveShadow = true;
        g.add(capLip);

        const midLedge = new THREE.Mesh(chamferBox(len + 1.0, 0.18, wt.thick + 0.22, 0.028, 1), pentelic);
        midLedge.position.set(cx, terraceTopY - 1.65, cz);
        midLedge.rotation.y = yaw;
        midLedge.castShadow = false; midLedge.userData.castShadow = false; midLedge.receiveShadow = true;
        g.add(midLedge);
      }
    }
  }

  return g;
}

// ---------------------------------------------------------------------------
// 4. CARVED MARBLE BALUSTRADES ALONG ACROPOLIS SANCTUARY TERRACE OVERLOOKS
// Uses pure MeshBuilder balustradeGeometry() from src/arch/elements.js (WebGPU safe!)
// ---------------------------------------------------------------------------
// The separate relief slabs around Athena Nike stay in the 406 BCE scene.
export function acropolisBalustradeRuns(includeFantasy = fantasy) {
  if (!includeFantasy) return [];
  return [
    { a: [-114, -14], b: [-98, -14] },
    { a: [-80, -49], b: [-56, -49] },
    { a: [-4, -46], b: [18, -46] },
    { a: [38, -28], b: [42, -10] },
    { a: [-126, -11], b: [-116, -11] },
    // West Approach terrace overlook balustrade (V1!)
    { a: [-194, 15.5], b: [-169, 8.2], noShadow: true },
  ];
}

function buildAcropolisBalustrades(runs) {
  const g = new THREE.Group();
  g.name = 'acropolis-marble-balustrades';

  const pentelic = marbleMaterial({ variant: 'pentelic', weatheredTrim: true });
  const poros = marbleMaterial({ variant: 'poros' });

  for (let i = 0; i < runs.length; i++) {
    const { a, b, noShadow } = runs[i];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    const ya = heightAt(a[0], a[1]);
    const yb = heightAt(b[0], b[1]);
    const yBase = Math.max(ya, yb) + 0.08;
    const yaw = -Math.atan2(dz, dx);

    const rg = new THREE.Group();
    rg.position.set(a[0], yBase, a[1]);
    rg.rotation.y = yaw;

    const curbH = Math.abs(ya - yb) + 1.35;
    const curb = new THREE.Mesh(chamferBox(len + 0.35, curbH, 0.56, 0.042, 1), poros);
    curb.position.set(len * 0.5, -curbH * 0.5 + 0.02, 0);
    curb.castShadow = !noShadow;
    if (noShadow) curb.userData.castShadow = false;
    curb.receiveShadow = true;
    rg.add(curb);

    const balGeo = balustradeGeometry({
      length: len,
      height: 1.05,
      spacing: 0.34,
      postEvery: 3.4,
      depth: 0.36,
      detail: 0.55,
    });
    const balMesh = new THREE.Mesh(balGeo, pentelic);
    balMesh.castShadow = !noShadow;
    if (noShadow) balMesh.userData.castShadow = false;
    balMesh.receiveShadow = true;
    rg.add(balMesh);

    g.add(rg);
  }

  return g;
}

// ---------------------------------------------------------------------------
// 5. HIGH-RESOLUTION ATHENIAN OWL BANNERS (REUSING src/props/bannerArt.js!)
// Folded cloth geometry + gold rods & acorn finials on Parthenon & Propylaea
// ---------------------------------------------------------------------------
const _bannerTexCache = new Map();

function getAthenianBannerMaterial(styleKey) {
  if (_bannerTexCache.has(styleKey)) return _bannerTexCache.get(styleKey);

  const style = styleKey === 'S'
    ? { bottom: 'straight', header: 'band', aspect: 2.8, fringe: 0.27 }
    : { bottom: 'v', header: 'band', sideBand: 0.065, aspect: 3.1, fringe: 0.30 };

  const H = 1024;
  const W = Math.round((H / style.aspect) / 4) * 4;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  drawBanner(ctx, W, H, 'color', style);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;

  const mat = new THREE.MeshStandardNodeMaterial({
    map: tex,
    roughness: 0.72,
    metalness: 0.14,
    alphaTest: 0.45,
    side: THREE.DoubleSide,
  });
  mat.name = `athenian-owl-banner:${styleKey}`;
  declareFinish(mat,{kind:'cloth',color:0x395a7e});
  _bannerTexCache.set(styleKey, mat);
  return mat;
}

function buildFoldedBannerClothGeo(w, h, seed = 1) {
  const segX = 14;
  const segY = 28;
  const rnd = mulberry32(seed);
  const folds = [];
  for (let k = 0; k < 4; k++) {
    folds.push({
      f: 0.8 + k * 0.85 + rnd() * 0.4,
      ph: rnd() * Math.PI * 2,
      a: (1 / (1 + k * 0.55)) * (0.65 + 0.5 * rnd()),
      b: (rnd() - 0.5) * 1.8,
    });
  }
  const normA = folds.reduce((s, f) => s + f.a, 0);
  const foldAmp = 0.06 + 0.03 * w;

  const nx = segX + 1;
  const ny = segY + 1;
  const pos = new Float32Array(nx * ny * 3);
  const uvArr = new Float32Array(nx * ny * 2);
  for (let j = 0; j < ny; j++) {
    const sv = j / segY;
    const s = sv * h;
    const ss = Math.min(1, sv / 0.42);
    const A = foldAmp * (0.25 + 0.75 * ss * ss * (3 - 2 * ss));
    const billow = Math.sin(sv * Math.PI) * 0.14 + sv * sv * 0.12;
    for (let i = 0; i < nx; i++) {
      const u = i / segX;
      let z = 0;
      for (const f of folds) z += f.a * Math.sin(2 * Math.PI * f.f * u + f.ph + f.b * sv);
      z = (z / normA) * A + billow - 0.014 * Math.pow(Math.abs(2 * u - 1), 6);
      const x = (u - 0.5) * w * (1 - (A / Math.max(w, 0.5)) * 0.25);
      const y = -s;
      const idx = j * nx + i;
      pos[idx * 3] = x;
      pos[idx * 3 + 1] = y;
      pos[idx * 3 + 2] = z;
      uvArr[idx * 2] = u;
      uvArr[idx * 2 + 1] = 1 - sv;
    }
  }
  const indices = [];
  for (let j = 0; j < segY; j++) {
    for (let i = 0; i < segX; i++) {
      const a = j * nx + i;
      const b = a + 1;
      const c = a + nx;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

function buildBannerAssembly({ w, h, styleKey, seed, clothMat, goldMat, bronzeMat, hang = 0.45 }) {
  const grp = new THREE.Group();

  const clothGeo = buildFoldedBannerClothGeo(w, h, seed);
  const cloth = new THREE.Mesh(clothGeo, clothMat);
  cloth.position.y = -0.05;
  cloth.castShadow = true;
  cloth.receiveShadow = true;
  grp.add(cloth);

  const rodLen = w * 1.12 + 0.18;
  const rodR = 0.032;
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(rodR, rodR, rodLen, 8), bronzeMat);
  rod.rotation.z = Math.PI * 0.5;
  rod.castShadow = true;
  grp.add(rod);

  const finGeo = new THREE.SphereGeometry(rodR * 2.1, 8, 6);
  finGeo.scale(1.35, 0.9, 0.9);
  for (const sgn of [-1, 1]) {
    const fin = new THREE.Mesh(finGeo, goldMat);
    fin.position.set(sgn * (rodLen * 0.5 + rodR), 0, 0);
    grp.add(fin);
  }

  if (hang > 0.02) {
    const cordGeo = new THREE.CylinderGeometry(0.012, 0.012, hang, 5);
    for (const sgn of [-1, 1]) {
      const cord = new THREE.Mesh(cordGeo, goldMat);
      cord.position.set(sgn * (w * 0.44), hang * 0.5, 0);
      grp.add(cord);
    }
  }
  return grp;
}

function buildAcropolisBanners() {
  // Historically authentic 406 BCE Acropolis: NO fantasy blue banners hanging between Parthenon or Propylaea marble columns!
  const g = new THREE.Group();
  g.name = 'acropolis-athenian-owl-banners';
  return g;
}

function _unusedLegacyAcropolisBanners() {
  const g = new THREE.Group();
  g.name = 'acropolis-athenian-owl-banners-legacy';

  const matV = getAthenianBannerMaterial('V');
  const matS = getAthenianBannerMaterial('S');
  const goldMat = goldMaterial();
  const bronzeMat = bronzeMaterial();

  const p = MONUMENTS_406BCE.parthenon;
  const pGrp = new THREE.Group();
  pGrp.name = 'parthenon-banners';
  const pRotY = bearingToRotY(p.bearingDeg);
  const pC = Math.cos(pRotY), pS = Math.sin(pRotY);
  let pHMax = heightAt(p.enu[0], p.enu[1]);
  for (const sx of [-0.5, 0, 0.5]) {
    for (const sz of [-0.5, 0, 0.5]) {
      const lx = sx * (p.W + 4.0), lz = sz * (p.L + 4.0);
      const h = heightAt(p.enu[0] + lx * pC + lz * pS, p.enu[1] - lx * pS + lz * pC);
      if (h > pHMax) pHMax = h;
    }
  }
  pGrp.position.set(p.enu[0], Math.max(heightAt(p.enu[0], p.enu[1]) + 1.55, pHMax + 0.45), p.enu[1]);
  pGrp.rotation.y = pRotY;

  const ci = columnInfo({ order: 'doric', height: p.colH });
  const D = ci.D;
  const e = 0.55 * D;
  const ax = p.W / 2 - e;
  const az = p.L / 2 - e;
  const xs = columnAxes(2 * ax, 8, 0.84);
  const zs = columnAxes(2 * az, 17, 0.84);
  const hangY = p.colH - 0.55;

  const frontBays = [1, 2, 4, 5];
  for (const zSide of [-1, 1]) {
    for (let bi = 0; bi < frontBays.length; bi++) {
      const idx = frontBays[bi];
      const bx = (xs[idx] + xs[idx + 1]) * 0.5;
      const gap = xs[idx + 1] - xs[idx] - D;
      const bw = Math.min(2.15, gap * 0.82);
      const bh = bw * 3.1;
      const b = buildBannerAssembly({
        w: bw,
        h: bh,
        styleKey: 'V',
        seed: 40610 + zSide * 31 + bi * 17,
        clothMat: matV,
        goldMat,
        bronzeMat,
        hang: 0.55,
      });
      b.position.set(bx, hangY, zSide * az);
      if (zSide < 0) b.rotation.y = Math.PI;
      pGrp.add(b);
    }
  }

  for (const xSide of [-1, 1]) {
    for (let idx = 1; idx <= 14; idx += 3) {
      const bz = (zs[idx] + zs[idx + 1]) * 0.5;
      const gap = zs[idx + 1] - zs[idx] - D;
      const bw = Math.min(1.95, gap * 0.78);
      const bh = bw * 2.8;
      const b = buildBannerAssembly({
        w: bw,
        h: bh,
        styleKey: 'S',
        seed: 40690 + xSide * 43 + idx * 13,
        clothMat: matS,
        goldMat,
        bronzeMat,
        hang: 0.55,
      });
      b.position.set(xSide * ax, hangY, bz);
      b.rotation.y = xSide > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      pGrp.add(b);
    }
  }
  g.add(pGrp);

  const pr = MONUMENTS_406BCE.propylaea;
  const prGrp = new THREE.Group();
  prGrp.name = 'propylaea-banners';
  const prRotY = bearingToRotY(pr.bearingDeg);
  const prC = Math.cos(prRotY), prS = Math.sin(prRotY);
  let prHMax = heightAt(pr.enu[0], pr.enu[1]);
  for (const sx of [-0.5, 0, 0.5]) {
    for (const sz of [-0.5, 0, 0.5]) {
      const lx = sx * (pr.W + 1.3), lz = sz * (pr.L + 1.3);
      const h = heightAt(pr.enu[0] + lx * prC + lz * prS, pr.enu[1] - lx * prS + lz * prC);
      if (h > prHMax) prHMax = h;
    }
  }
  prGrp.position.set(pr.enu[0], Math.max(heightAt(pr.enu[0], pr.enu[1]) + 0.5, prHMax + 0.38), pr.enu[1]);
  prGrp.rotation.y = prRotY;

  const propBays = [-6.9, -3.55, 3.55, 6.9];
  for (const zSide of [-1, 1]) {
    for (let bi = 0; bi < propBays.length; bi++) {
      const bw = 1.65;
      const bh = bw * 3.05;
      const b = buildBannerAssembly({
        w: bw,
        h: bh,
        styleKey: bi % 2 === 0 ? 'V' : 'S',
        seed: 40750 + zSide * 19 + bi * 23,
        clothMat: bi % 2 === 0 ? matV : matS,
        goldMat,
        bronzeMat,
        hang: 0.45,
      });
      b.position.set(propBays[bi], pr.colH - 0.45, zSide * 9.0);
      if (zSide < 0) b.rotation.y = Math.PI;
      prGrp.add(b);
    }
  }
  g.add(prGrp);

  return g;
}

// ---------------------------------------------------------------------------
// 6. ACROPOLIS CLIFF-TO-WALL BOULDER SCREE & SOUTH CLIFF RETAINING TERRACES
// Eliminates sharp polygonal cliff-to-wall seams in V1 (West Approach) & V6 (South Cliff).
// Strictly castShadow = false & userData.castShadow = false!
// ---------------------------------------------------------------------------
export function buildAcropolisCliffSeamScreeAndTerraces() {
  const g = new THREE.Group();
  g.name = 'acropolis-cliff-seam-scree-and-terraces';

  const limestone = marbleMaterial({ variant: 'poros', tint: 0xb5a995, roughness: 0.88 });
  const pentelic = marbleMaterial({ variant: 'pentelic', tint: 0xdccdb3 });
  const rnd = mulberry32(406992);

  // 1. Weathered tumbled limestone scree & faceted boulders tucked along West Approach (V1) & South Cliff (V6) seams
  const rockGeo = new THREE.DodecahedronGeometry(1.0, 1);
  const posAttr = rockGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i), vy = posAttr.getY(i), vz = posAttr.getZ(i);
    const n = 1.0 + 0.16 * Math.sin(vx * 4.3 + vy * 3.1) * Math.cos(vz * 3.7 - vx * 2.4);
    posAttr.setXYZ(i, vx * n, vy * (n * 0.72), vz * n);
  }
  rockGeo.computeVertexNormals();

  const seamPolylines = [
    // West Approach cliff-to-wall & Nike Bastion base seam (V1 / Shot 14!)
    [[-198, 22], [-186, 15], [-174, 10], [-162, 5], [-156, -8], [-160, -24], [-168, -36]],
    [[-192, 9], [-180, 4], [-168, 0], [-158, -14]],
    // Back the northern outcrops clear of the processional steps.
    [[-194, -33], [-191, -35], [-188, -33], [-184, -34]],
  ];

  const transforms = [];
  const dummy = new THREE.Object3D();
  for (const poly of seamPolylines) {
    for (let i = 0; i < poly.length - 1; i++) {
      const [x0, z0] = poly[i];
      const [x1, z1] = poly[i + 1];
      const dist = Math.hypot(x1 - x0, z1 - z0);
      const count = Math.max(3, Math.round(dist / 3.2));
      for (let k = 0; k < count; k++) {
        const t = (k + 0.2 + rnd() * 0.6) / count;
        const bx = x0 + (x1 - x0) * t + (rnd() - 0.5) * 3.6;
        const bz = z0 + (z1 - z0) * t + (rnd() - 0.5) * 3.6;
        const by = heightAt(bx, bz) - 0.65 + (rnd() - 0.5) * 0.20;
        const sx = 1.05 + rnd() * 1.45;
        const sy = 0.65 + rnd() * 0.85;
        const sz = 0.95 + rnd() * 1.35;
        dummy.position.set(bx, by, bz);
        dummy.rotation.set((rnd() - 0.5) * 0.35, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.35);
        dummy.scale.set(sx, sy, sz);
        dummy.updateMatrix();
        transforms.push(dummy.matrix.clone());
      }
    }
  }

  if (transforms.length > 0) {
    // Broken from the face above, so of the same rock and with its joints.
    const screeIM = new THREE.InstancedMesh(oldPlan ? rockGeo : splitBoulder(rockGeo, 29), limestone, transforms.length);
    screeIM.name = 'acropolis:cliff-seam-scree-boulders';
    declareRole(screeIM, { ground: 'outcrop' });
    screeIM.castShadow = !oldPlan;
    screeIM.userData.castShadow = !oldPlan;
    screeIM.receiveShadow = true;
    for (let i = 0; i < transforms.length; i++) screeIM.setMatrixAt(i, transforms[i]);
    screeIM.instanceMatrix.needsUpdate = true;
    screeIM.computeBoundingSphere();
    g.add(screeIM);
  }

  return g;
}

/**
 * Round 55: Static Acropolis Look-Dev & Sculpture Mesh Consolidation (`678 -> ~55` meshes!).
 * Merges static non-animated plain `THREE.Mesh`es across `acropolis-lookdev-detail` grouped into
 * 3 spatial zones (`acropolis`, `agora`, `outer`) by `(material, castShadow, receiveShadow, walkable, hasColor)`
 * while strictly keeping InstancedMeshes, async GLB targets (`userData.noMerge`), animated flame/water/smoke
 * meshes, and `acropolis-paving-terraces` walkable paving 100% intact.
 */
function mergeStaticAcropolisDetailMeshes(root) {
  const t0 = performance.now();
  root.updateMatrixWorld(true);

  const SKIP_RE = /(flame|ember|water|smoke|stream|jet|splash|pool|glb|placeholder|caryatid)/i;
  const countPlain = (obj) => {
    let n = 0;
    obj.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) n++; });
    return n;
  };
  const beforeCount = countPlain(root);

  const hasAncestorNamed = (obj, target) => {
    let cur = obj;
    while (cur) {
      if (cur.name === target) return true;
      cur = cur.parent;
    }
    return false;
  };

  const zones = {
    acropolis: { id: 'acropolis', name: 'acropolis-lookdev:merged-acropolis', anchor: new THREE.Vector3(-60, 148, -25), parentGrp: null, buckets: new Map() },
    paving:    { id: 'paving',    name: 'acropolis-lookdev:merged-paving',    anchor: new THREE.Vector3(-75, 148, -25), parentGrp: root.children.find((c) => c.name === 'acropolis-paving-terraces') || null, buckets: new Map() },
    agora:     { id: 'agora',     name: 'acropolis-lookdev:merged-agora',     anchor: new THREE.Vector3(-360, 58, -460), parentGrp: null, buckets: new Map() },
    outer:     { id: 'outer',     name: 'acropolis-lookdev:merged-outer',     anchor: new THREE.Vector3(0, 75, 0), parentGrp: null, buckets: new Map() },
  };
  const zoneInvs = {};
  for (const z of Object.values(zones)) {
    zoneInvs[z.id] = new THREE.Matrix4().makeTranslation(-z.anchor.x, -z.anchor.y, -z.anchor.z);
  }

  const materialMergeKey = (mat) => {
    if (
      mat.isMeshStandardNodeMaterial &&
      !mat.colorNode && !mat.map && !mat.normalMap && !mat.roughnessMap && !mat.metalnessMap &&
      !mat.normalNode && !mat.emissiveNode && !mat.roughnessNode && !mat.metalnessNode &&
      !mat.opacityNode && !mat.positionNode && !mat.vertexColors && !mat.alphaTest
    ) {
      return `pbr:${mat.color?.getHex?.() ?? 0}:${Math.round((mat.roughness ?? 0.5) * 20)}:${Math.round((mat.metalness ?? 0) * 20)}:${mat.side ?? 0}:${mat.emissive?.getHex?.() ?? 0}:${Math.round((mat.emissiveIntensity ?? 1) * 10)}`;
    }
    return mat.uuid;
  };

  const tmpPos = new THREE.Vector3();
  const relMat = new THREE.Matrix4();
  const flipTriAttr = (attr) => {
    const arr = attr.array;
    const sz = attr.itemSize;
    const stride = sz * 3;
    for (let i = 0; i < arr.length; i += stride) {
      for (let k = 0; k < sz; k++) {
        const i1 = i + sz + k;
        const i2 = i + sz * 2 + k;
        const tmp = arr[i1];
        arr[i1] = arr[i2];
        arr[i2] = tmp;
      }
    }
  };

  root.traverse((m) => {
    if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh) return;
    if (!m.geometry || !m.geometry.attributes?.position || !m.material || Array.isArray(m.material)) return;
    if (m.userData?.noMerge || m.visible === false) return;
    if (m.material.transparent === true) return;
    const mName = m.name || '';
    const matName = m.material.name || '';
    if (SKIP_RE.test(mName) || SKIP_RE.test(matName)) return;

    const inPaving = hasAncestorNamed(m, 'acropolis-paving-terraces');
    let zone;
    if (inPaving) {
      zone = zones.paving;
    } else {
      tmpPos.setFromMatrixPosition(m.matrixWorld);
      if (tmpPos.x >= -240 && tmpPos.x <= 150 && tmpPos.z >= -120 && tmpPos.z <= 90) {
        zone = zones.acropolis;
      } else if (tmpPos.x <= -220 && tmpPos.x >= -460 && tmpPos.z <= -280 && tmpPos.z >= -580) {
        zone = zones.agora;
      } else {
        zone = zones.outer;
      }
    }

    const isWalkable = Boolean(inPaving || m.userData?.walkable === true || mName.startsWith('monument:approach-stairs-'));
    const needsCol = Boolean(m.material.vertexColors || /sculpt|smk|caryatid|promachos|shield/i.test(matName));
    const hasCol = needsCol && Boolean(m.geometry.attributes.color);
    const castS = Boolean(m.castShadow);
    const recvS = Boolean(m.receiveShadow);
    const key = `${materialMergeKey(m.material)}|${castS ? 1 : 0}|${recvS ? 1 : 0}|${isWalkable ? 1 : 0}|${hasCol ? 1 : 0}${roleKey(m)}${finishKey(m.material)}`;
    let b = zone.buckets.get(key);
    if (!b) {
      b = { mat: m.material, castShadow: castS, receiveShadow: recvS, isWalkable, hasCol, items: [] };
      zone.buckets.set(key, b);
    }
    b.items.push(m);
  });

  for (const zone of Object.values(zones)) {
    const zGrp = new THREE.Group();
    zGrp.name = zone.name;
    zGrp.position.copy(zone.anchor);
    const invAnchor = zoneInvs[zone.id];
    let bIdx = 0;

    for (const b of zone.buckets.values()) {
      if (b.items.length < 2) continue;
      const geos = [];
      let failed = false;

      for (const m of b.items) {
        relMat.multiplyMatrices(invAnchor, m.matrixWorld);
        const det = relMat.determinant();
        if (!Number.isFinite(det) || Math.abs(det) < 1e-10) { failed = true; break; }
        const g = copyMonumentPart(m.geometry,det);
        if (!g.attributes.position) { g.dispose(); failed = true; break; }
        g.applyMatrix4(relMat);
        if (det < 0) {
          flipTriAttr(g.attributes.position);
          if (g.attributes.uv) flipTriAttr(g.attributes.uv);
          if (g.attributes.color) flipTriAttr(g.attributes.color);
          g.computeVertexNormals();
        } else if (!g.attributes.normal) {
          g.computeVertexNormals();
        }
        const nVerts = g.attributes.position.count;
        if (!g.attributes.uv) {
          const p = g.attributes.position;
          const uvArr = new Float32Array(nVerts * 2);
          for (let i = 0; i < nVerts; i++) {
            uvArr[i * 2]     = (p.getX(i) + p.getZ(i)) * 0.5;
            uvArr[i * 2 + 1] = p.getY(i) * 0.5;
          }
          g.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
        } else if (g.attributes.uv.array.constructor !== Float32Array) {
          const src = g.attributes.uv;
          const uvArr = new Float32Array(nVerts * 2);
          for (let i = 0; i < nVerts; i++) {
            uvArr[i * 2] = src.getX(i);
            uvArr[i * 2 + 1] = src.getY(i);
          }
          g.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
        }
        if (b.hasCol) {
          const srcC = g.attributes.color;
          const cArr = new Float32Array(nVerts * 3);
          if (srcC) {
            for (let i = 0; i < nVerts; i++) {
              cArr[i * 3]     = srcC.getX(i);
              cArr[i * 3 + 1] = srcC.getY(i);
              cArr[i * 3 + 2] = srcC.getZ(i);
            }
          } else {
            cArr.fill(1.0);
          }
          g.setAttribute('color', new THREE.BufferAttribute(cArr, 3));
        }
        for (const attrKey of Object.keys(g.attributes)) {
          if (attrKey !== 'position' && attrKey !== 'normal' && attrKey !== 'uv' && !(b.hasCol && attrKey === 'color')) {
            g.deleteAttribute(attrKey);
          }
        }
        geos.push(g);
      }

      if (failed || geos.length < 2) {
        for (const g of geos) g.dispose();
        continue;
      }

      const merged = mergeMonumentParts(geos);
      for (const g of geos) g.dispose();
      if (!merged) continue;

      merged.computeBoundingBox();
      merged.computeBoundingSphere();
      const mergedMesh = new THREE.Mesh(merged, b.mat);
      declareRole(carryRole(b.items[0], mergedMesh), {});
      mergedMesh.castShadow = b.castShadow;
      if (!b.castShadow) mergedMesh.userData.castShadow = false;
      mergedMesh.receiveShadow = b.receiveShadow;
      mergedMesh.frustumCulled = true;
      if (b.isWalkable) {
        mergedMesh.userData.walkable = true;
        mergedMesh.name = zone.id === 'paving'
          ? `monument:approach-stairs-acropolis-paving-m${bIdx++}`
          : `${zone.name}:m${bIdx++}`;
      } else {
        mergedMesh.name = `${zone.name}:m${bIdx++}`;
      }

      for (const m of b.items) {
        if (m.parent) m.parent.remove(m);
      }
      zGrp.add(mergedMesh);
    }

    if (zGrp.children.length > 0) {
      if (zone.parentGrp) zone.parentGrp.add(zGrp);
      else root.add(zGrp);
    }
  }

  const afterCount = countPlain(root);
  console.log(`[acropolis-lookdev] mergeStaticAcropolisDetailMeshes: ${beforeCount} -> ${afterCount} plain meshes (-${beforeCount - afterCount} draw calls) in ${Math.round(performance.now() - t0)} ms`);
}

// ---------------------------------------------------------------------------
// Master Acropolis Look-Dev Builder (called synchronously by src/athens_main.js)
// ---------------------------------------------------------------------------
export function* summitSteps() {
  const root = new THREE.Group();
  root.name = 'acropolis-lookdev-detail';
  declareRole(root,{front:'own'});
  root.add(buildPhotogrammetryAcropolisCliffs());
  yield;
  root.add(buildAcropolisSacredCaves());
  yield;
  if(!fantasy)root.add(buildKlepsydraSpring());
  yield;
  root.add(buildAcropolisWallMasonryDetail());
  yield;
  const sculptures=buildAcropolisSculptures();
  yield;
  root.add(buildAcropolisPavingTerraces());
  yield;
  const rails = acropolisBalustradeRuns();
  if (rails.length) root.add(buildAcropolisBalustrades(rails));
  root.add(buildAcropolisCliffSeamScreeAndTerraces());
  yield;
  root.add(buildAcropolisBanners());
  root.add(sculptures);

  // Round 55: Merge static Acropolis look-dev & sculpture meshes into 3 tight spatial zones!
  mergeStaticAcropolisDetailMeshes(root);

  // Round 36: Guarantee valid `uv` attribute on every Acropolis sculpture/relief mesh (zero AttributeNode warnings!)
  yield;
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
/** The same at one go. */
export function buildAcropolisLookDev(...how){return whole(()=>summitSteps(...how))}
