// Acropolis Look-Dev Dressing, Photogrammetry Karst Cliffs & Hero Sanctuary (406 BCE):
//   - 7 Real Poly Haven 100% CC0 Photogrammetry 3D Cliff & Boulder GLB Scans
//     (coastal_cliff_01/02/04, rock_face_01/02, boulder_01, coast_land_rocks_02)
//     interleaved via InstancedMesh across West, North, East & South escarpments + summit bedrock
//   - Sacred Acropolis karst grotto caves (North Caves of Apollo/Pan, South Cave of Dionysus/Thrasyllos)
//   - 3D Kimonian & Themistoclean retaining wall masonry plinths, ashlar quoins, cornice corbels,
//     rainwater gargoyle weep spouts & real 3D carved marble spolia drums + triglyph/architrave blocks
//   - Flush weathered Pentelic Panathenaic flagstones with raised curbstones, rainwater drainage channels,
//     rock-cut sanctuary steps, carved karst bedrock outcrops & stepped votive foundation platforms
//   - Calls buildAcropolisSculptures(), Athenian Owl Banners & carved marble balustrades
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  texture as tslTexture, color as tslColor, vec3, float, mix, clamp, dot,
  positionWorld, normalWorld, smoothstep, mx_fractal_noise_float, mx_noise_float,
} from 'three/tsl';
import { drawBanner } from '../props/bannerArt.js';
import { balustradeGeometry } from '../arch/elements.js';
import { columnInfo } from '../arch/orders.js';
import { columnAxes } from '../arch/temple.js';
import { marbleMaterial } from '../materials/marble.js';
import { bronzeMaterial, goldMaterial } from '../materials/metal.js';
import { heightAt, normalAt } from './athens_heightfield.js';
import { buildAcropolisSculptures } from './athens_sculptures.js';
import { MONUMENTS_406BCE } from '../data/monuments_406bce.js';
import { bearingToRotY } from '../geo/enu.js';
import { mulberry32 } from '../core/rng.js';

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
  { id: 'coast_land_rocks_02', tint: 0xb2a793, roughness: 0.90, normalScale: 1.25 },
];

const _gltfLoader = new GLTFLoader();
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
  return mat;
}

function loadCliffModelAsset(spec) {
  if (_cliffAssetCache.has(spec.id)) return _cliffAssetCache.get(spec.id);
  const url = `/external_assets/pbr/models/${spec.id}.glb`;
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

function isExcludedFromCliffs(wx, wz) {
  // Theatre of Dionysus orchestra, timber ikria & ENTIRE South Cliff directly above Theatre & Asclepieion (zero pancake rocks in 07/08!)
  if (wz > 60 && Math.hypot(wx - 92, wz - 101) < 43) return true;
  if (wx > -42 && wx < 170 && wz > 14 && wz < 98) return true;
  // Odeion of Pericles (keep SE slope clear of Odeion podium & steps!)
  if (Math.hypot(wx - 178, wz - 121) < 58) return true;
  // Temple of Athena Nike temple top only (allow cliff crags to hug the steep slope BELOW the bastion!)
  if (Math.hypot(wx + 167, wz - 1.5) < 14 && heightAt(wx, wz) > 136) return true;
  // Propylaea & full West Panathenaic Sacred Ramp corridor (keep limestone crags cleanly tucked to the sides!)
  if (Math.hypot(wx + 144, wz + 24) < 28) return true;
  {
    const pdx = wx + 144.0, pdz = wz + 24.0;
    const pRot = bearingToRotY(MONUMENTS_406BCE.propylaea.bearingDeg);
    const pc = Math.cos(pRot), ps = Math.sin(pRot);
    const plx = pdx * pc - pdz * ps;
    const plz = pdx * ps + pdz * pc;
    if (plz >= 0 && plz <= 74 && Math.abs(plx) < 10.5) return true;
  }
  // Sanctuary of Asclepius (South slope terrace & cliff foot)
  if (Math.hypot(wx + 31, wz - 71) < 27 || Math.hypot(wx + 31.5, wz - 86) < 22) return true;
  // Erechtheion & Pandroseion precinct (North summit)
  if (Math.hypot(wx + 23, wz + 65) < 34) return true;
  return false;
}

function buildPhotogrammetryAcropolisCliffs() {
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
  const wallPts = [
    [-145, -45], [-100, -76], [-35, -82], [40, -68], [105, -42],
    [118, -5], [96, 36], [35, 56], [-45, 56], [-115, 36], [-152, 8],
  ];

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
    { a: [-184, 6],  b: [-152, 12] }, // Directly under & left of Nike Bastion (kills V1 lower-left washboard!)
    { a: [-152, 8],  b: [-115, 36] }, // SW Kimonian wall left bay
    { a: [-115, 36], b: [-45, 56] },  // SW Kimonian wall right bay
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
    [-198, -28, 7.6], [-188, -32, 8.2], [-176, -34, 8.4], [-164, -36, 7.8],
    [-204, -22, 7.8], [-194, -36, 8.4], [-182, -40, 8.2], [-192, -22, 8.0],
    [-184, -26, 8.2], [-174, -29, 7.8], [-200, -16, 7.6], [-196, -20, 7.8],
    [-190, -28, 8.4], [-180, -36, 8.2], [-170, -40, 8.0], [-206, -28, 8.2],
    [-196,   8, 7.8], [-186,   6, 7.6], [-178,   5, 7.4], [-188,  10, 8.0],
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

    const wy = heightAt(wx, wz);
    const s = 1.8 + rnd() * 2.4;
    pushInst(
      'coast_land_rocks_02', wx, wy + s * 0.12, wz,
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
    // Round 49 [crop_11 lower-left]: Real photogrammetry karst limestone bedrock outcrops anchoring the base seam
    // where the tall left Pinakotheke ashlar retaining terrace wall meets the cobblestone Panathenaic approach!
    { x: -195, z: -20, id: 'coast_land_rocks_02', sx: 4.4, sy: 2.2, sz: 4.0, ry: 0.7 },
    { x: -192, z: -25, id: 'coast_land_rocks_02', sx: 4.8, sy: 2.4, sz: 4.2, ry: 1.9 },
    { x: -189, z: -29, id: 'coast_land_rocks_02', sx: 4.6, sy: 2.3, sz: 4.0, ry: 2.8 },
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
    if (Math.hypot(sp.x + 22.8, sp.z + 65.4) < 26) continue;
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
  const cTmp = new THREE.Color();

  _acropolisAssetsPromise = Promise.all(CLIFF_MODEL_SPECS.map((spec) => loadCliffModelAsset(spec)))
    .then((assets) => {
      for (const asset of assets) {
        if (!asset) continue;
        const list = buckets[asset.id] || [];
        if (!list.length) continue;

        const castList = list.filter((it) => it.cast);
        const noCastList = list.filter((it) => !it.cast);

        const spawnBatch = (items, castShadow, suffix) => {
          if (!items.length) return;
          const im = new THREE.InstancedMesh(asset.geometry, asset.material, items.length);
          im.name = `acropolis:photogrammetry-${asset.id}-${suffix}`;
          im.castShadow = castShadow;
          if (!castShadow) im.userData.castShadow = false;
          im.receiveShadow = true;
          for (let i = 0; i < items.length; i++) {
            const it = items[i];
            dummy.position.set(it.x, it.y, it.z);
            dummy.rotation.set(it.rx, it.ry, it.rz);
            dummy.scale.set(it.sx, it.sy, it.sz);
            dummy.updateMatrix();
            im.setMatrixAt(i, dummy.matrix);
            cTmp.setRGB(it.r, it.g, it.b);
            im.setColorAt(i, cTmp);
          }
          im.instanceMatrix.needsUpdate = true;
          if (im.instanceColor) im.instanceColor.needsUpdate = true;
          im.computeBoundingSphere();
          g.add(im);
        };

        spawnBatch(castList, true, 'hero');
        spawnBatch(noCastList, false, 'talus');
      }
    });

  return g;
}

// ---------------------------------------------------------------------------
// 1B. DARK SHADOWED SACRED ACROPOLIS GROTTO CAVES
// North Caves of Apollo Hypoakraios, Zeus & Pan + South Cave of Dionysus/Thrasyllos
// ---------------------------------------------------------------------------
function buildAcropolisSacredCaves() {
  const g = new THREE.Group();
  g.name = 'acropolis-sacred-grotto-caves';

  const caveDarkMat = new THREE.MeshStandardNodeMaterial({
    color: 0x3b3228,
    roughness: 0.97,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const karstFrameMat = marbleMaterial({ variant: 'limestone', tint: 0x8f806b, roughness: 0.92 });
  const pentelic = marbleMaterial({ variant: 'pentelic', tint: 0xd9cbb4 });

  const caves = [
    // North Slope: Cave of Apollo Hypoakraios (faces North -Z => yaw ~ Math.PI)
    { name: 'cave-apollo', x: -108, z: -80, yOff: -1.2, yaw: Math.PI + 0.35, w: 6.4, h: 6.8, d: 6.5, shrine: false },
    // North Slope: Cave of Zeus Olympios
    { name: 'cave-zeus', x: -82, z: -87, yOff: -1.0, yaw: Math.PI + 0.12, w: 6.0, h: 6.4, d: 6.2, shrine: false },
    // North Slope: Cave of Pan
    { name: 'cave-pan', x: -56, z: -89, yOff: -1.0, yaw: Math.PI - 0.05, w: 5.6, h: 6.0, d: 6.0, shrine: false },
    // South Slope: Natural rock-cut Dionysian cliff-shrine ledge above Theatre (NO black square void!)
  ];

  for (const c of caves) {
    const wy = Math.min(heightAt(c.x, c.z) + c.yOff, 130.5);
    const cg = new THREE.Group();
    cg.name = c.name;
    cg.position.set(c.x, wy, c.z);
    cg.rotation.y = c.yaw;

    // Upright arched cavern interior opening toward +Z (thetaStart=PI/2 puts arch crown at +Y after rotateX(+PI/2)!)
    const archGeo = new THREE.CylinderGeometry(c.w * 0.48, c.w * 0.52, c.d, 14, 1, true, Math.PI * 0.5, Math.PI);
    archGeo.rotateX(Math.PI * 0.5);
    archGeo.scale(1.0, c.h / (c.w * 0.48), 1.0);
    const cavity = new THREE.Mesh(archGeo, caveDarkMat);
    cavity.position.set(0, 0, -c.d * 0.42);
    cavity.userData.castShadow = false;
    cg.add(cavity);

    // Dark recessed interior back shadow wall tucked behind the opening
    const back = new THREE.Mesh(new THREE.PlaneGeometry(c.w * 0.96, c.h * 0.94), caveDarkMat);
    back.position.set(0, c.h * 0.47, -1.25);
    back.userData.castShadow = false;
    cg.add(back);

    // Rugged overhanging limestone rock lintel & cheek jambs framing the grotto mouth
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(c.w + 3.2, 2.2, 3.6), karstFrameMat);
    lintel.position.set(0, c.h * 0.96, 0.2);
    lintel.rotation.z = 0.03;
    lintel.castShadow = true;
    lintel.receiveShadow = true;
    cg.add(lintel);

    for (const side of [-1, 1]) {
      const jamb = new THREE.Mesh(new THREE.BoxGeometry(2.0, c.h * 0.96, 3.2), karstFrameMat);
      jamb.position.set(side * (c.w * 0.5 + 0.75), c.h * 0.48, 0.1);
      jamb.rotation.z = side * -0.05;
      jamb.castShadow = true;
      jamb.receiveShadow = true;
      cg.add(jamb);
    }

    // Rock-cut threshold terrace & Doric votive antae at Cave of Dionysus above Theatre
    if (c.shrine) {
      const thresh = new THREE.Mesh(new THREE.BoxGeometry(c.w + 3.6, 1.4, 4.0), karstFrameMat);
      thresh.position.set(0, -0.5, 1.1);
      thresh.receiveShadow = true;
      thresh.userData.castShadow = false;
      cg.add(thresh);

      for (const side of [-1, 1]) {
        const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.62, c.h * 0.82, 0.62), pentelic);
        pilaster.position.set(side * (c.w * 0.42), c.h * 0.41, 1.35);
        pilaster.castShadow = true;
        pilaster.receiveShadow = true;
        cg.add(pilaster);
      }
      const epistyle = new THREE.Mesh(new THREE.BoxGeometry(c.w * 0.96, 0.68, 0.84), pentelic);
      epistyle.position.set(0, c.h * 0.84, 1.35);
      epistyle.castShadow = true;
      epistyle.receiveShadow = true;
      cg.add(epistyle);
    }

    g.add(cg);
  }

  // Carved Rock-Cut Votive Niches into the Acropolis cliff faces (warm shaded limestone recesses — ZERO black squares!)
  const votiveNiches = [
    // Flanking SW Acropolis cliff face below Nike Bastion & Kimonian Wall (V1 hero escarpment!)
    { x: -158.0, z: 14.5, yOff: 0.5, yaw: -2.25, w: 1.55, h: 2.05 },
    { x: -154.5, z: 16.8, yOff: 1.0, yaw: -2.20, w: 1.25, h: 1.65 },
    { x: -124.0, z: 37.5, yOff: 0.4, yaw: -2.55, w: 1.50, h: 1.90 },
    // Flanking North Slope Caves of Apollo Hypoakraios & Pan
    { x: -101.5, z: -81.8, yOff: 0.5, yaw: Math.PI + 0.30, w: 1.35, h: 1.75 },
    { x: -62.5,  z: -88.2, yOff: 0.6, yaw: Math.PI - 0.04, w: 1.30, h: 1.70 },
  ];
  const nicheBackMat = new THREE.MeshStandardNodeMaterial({ color: 0x4b4034, roughness: 0.96, metalness: 0.0 });
  for (const vn of votiveNiches) {
    const wy = Math.min(heightAt(vn.x, vn.z) + vn.yOff, 134.0);
    const ng = new THREE.Group();
    ng.position.set(vn.x, wy, vn.z);
    ng.rotation.y = vn.yaw;

    // Carved karst rock surround frame
    const surround = new THREE.Mesh(new THREE.BoxGeometry(vn.w + 0.72, vn.h + 0.68, 0.85), karstFrameMat);
    surround.position.set(0, 0, -0.35);
    surround.receiveShadow = true;
    surround.castShadow = false;
    surround.userData.castShadow = false;
    ng.add(surround);

    // Deeply recessed shadowed rock-cut cavity
    const recess = new THREE.Mesh(new THREE.BoxGeometry(vn.w, vn.h, 0.14), nicheBackMat);
    recess.position.set(0, 0, 0.06);
    recess.castShadow = false;
    recess.userData.castShadow = false;
    ng.add(recess);

    // Rock-cut overhanging lintel & threshold shelf
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(vn.w + 0.46, 0.18, 0.44), karstFrameMat);
    shelf.position.set(0, -vn.h * 0.5 - 0.08, 0.12);
    shelf.castShadow = false;
    shelf.userData.castShadow = false;
    ng.add(shelf);
    const hood = new THREE.Mesh(new THREE.BoxGeometry(vn.w + 0.52, 0.22, 0.48), karstFrameMat);
    hood.position.set(0, vn.h * 0.5 + 0.10, 0.14);
    hood.castShadow = false;
    hood.userData.castShadow = false;
    ng.add(hood);

    // Miniature dedicated Parian marble votive relief tablet recessed inside the niche
    const tablet = new THREE.Mesh(new THREE.BoxGeometry(vn.w * 0.56, vn.h * 0.62, 0.10), pentelic);
    tablet.position.set(0, -vn.h * 0.08, 0.14);
    tablet.castShadow = false;
    tablet.userData.castShadow = false;
    ng.add(tablet);

    g.add(ng);
  }

  return g;
}

// ---------------------------------------------------------------------------
// 2. ACROPOLIS RETAINING WALLS 3D MASONRY, QUOINS, GARGOYLES & MARBLE SPOLIA
// Enhances the Kimonian (South) & Themistoclean (North) perimeter walls with
// stepped plinths, rusticated ashlar blocks, bevelled cornice corbels, recessed
// drainage weeps/gargoyles & 3D carved Pre-Parthenon spolia drums + triglyphs!
// ---------------------------------------------------------------------------
function makeSpoliaFlutedDrumGeo(r = 0.92, len = 1.65) {
  const segR = 24;
  const geo = new THREE.CylinderGeometry(r, r, len, segR, 1, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const rad = Math.hypot(x, z);
    if (rad > r * 0.5) {
      const ang = Math.atan2(z, x);
      const flute = 1.0 - 0.048 * Math.max(0, Math.cos(ang * 20));
      pos.setX(i, x * flute);
      pos.setZ(i, z * flute);
    }
  }
  geo.rotateX(Math.PI * 0.5);
  geo.computeVertexNormals();
  return geo;
}

function buildAcropolisWallMasonryDetail() {
  const g = new THREE.Group();
  g.name = 'acropolis-wall-masonry-detail';

  const porosMat = marbleMaterial({ variant: 'poros', tint: 0xc2b296, roughness: 0.82 });
  const capMat = marbleMaterial({ variant: 'pentelic', tint: 0xd9cbb4, roughness: 0.68 });
  const spoliaMat = marbleMaterial({ variant: 'pentelic', tint: 0xe2d6c0, roughness: 0.62 });
  const drainDarkMat = marbleMaterial({ variant: 'limestone', tint: 0x5c5346, roughness: 0.95 });

  // Exact Acropolis wall ring from src/world/athens_monuments.js (local -Z is outward!)
  const pts = [
    [-145, -45], [-100, -76], [-35, -82], [40, -68], [105, -42],
    [118, -5], [96, 36], [35, 56], [-45, 56], [-115, 36], [-152, 8],
  ];

  const rnd = mulberry32(4060512);
  const quoinMats = [];
  const plinthMats = [];
  const corbelMats = [];
  const spoutMats = [];
  const weepMats = [];
  const jointMats = [];
  const copingMats = [];
  const spoliaDrumMats = [];
  const spoliaTriglyphMats = [];

  const M = new THREE.Matrix4();
  const segM = new THREE.Matrix4();
  const locM = new THREE.Matrix4();
  const P = new THREE.Vector3();
  const Q = new THREE.Quaternion();
  const S = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);

  const pushLocal = (list, segMatrix, x, y, z, sx, sy, sz) => {
    P.set(x, y, z);
    Q.identity();
    S.set(sx, sy, sz);
    locM.compose(P, Q, S);
    M.multiplyMatrices(segMatrix, locM);
    list.push(M.clone());
  };

  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i];
    const [x1, z1] = pts[i + 1];
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    const mx = (x0 + x1) * 0.5;
    const mz = (z0 + z1) * 0.5;
    const hRim = Math.max(heightAt(x0, z0), heightAt(x1, z1), 146);
    const yaw = -Math.atan2(dz, dx);

    Q.setFromAxisAngle(UP, yaw);
    P.set(mx, hRim + 1.6, mz);
    S.set(1, 1, 1);
    segM.compose(P, Q, S);

    // 1. Stepped 3D Masonry Plinth Courses along outer base (-Z outward)
    const nPlinth = Math.max(4, Math.floor(len / 5.2));
    for (let k = 0; k < nPlinth; k++) {
      const bx = -len * 0.48 + ((k + 0.5) / nPlinth) * (len * 0.96);
      const bw = (len * 0.96) / nPlinth - 0.14;
      pushLocal(plinthMats, segM, bx, -12.6, -2.18, bw, 1.35, 0.52);
      pushLocal(plinthMats, segM, bx, -14.2, -2.42, bw + 0.08, 1.65, 0.68);
    }

    // 2. Protruding Rusticated Ashlar Quoin & Course Relief Blocks (breaks flat wall shading!)
    const courses = [-2.2, -4.4, -6.6, -8.8, -10.8];
    for (let c = 0; c < courses.length; c++) {
      const cy = courses[c];
      const step = 4.2;
      const nBlocks = Math.floor(len / step);
      const offset = (c % 2) * (step * 0.5);
      for (let b = 0; b < nBlocks; b++) {
        if (rnd() < 0.36) continue; // Organic rhythmic masonry variation
        const bx = -len * 0.46 + b * step + offset;
        if (bx > len * 0.46) continue;
        const bw = 1.9 + rnd() * 1.4;
        const bh = 0.82 + rnd() * 0.28;
        const proud = 0.24 + rnd() * 0.14;
        pushLocal(quoinMats, segM, bx, cy, -1.52 - proud * 0.45, bw, bh, proud);
      }
    }

    // 2B. Refined Weathered Limestone Masonry Joints (horizontal bed joints + staggered vertical ashlar seams) & Bevelled Parapet Coping
    const bedCourses = [-1.4, -3.3, -5.5, -7.7, -9.8, -11.9];
    for (let bi = 0; bi < bedCourses.length; bi++) {
      const by = bedCourses[bi];
      // Continuous subtle weathered mortar shadow bed-joint along outer face (-Z)
      pushLocal(jointMats, segM, 0, by, -1.53, len * 0.96, 0.085, 0.06);
      // Staggered vertical ashlar joints between bed courses
      const vStep = 3.8;
      const nVert = Math.max(2, Math.floor(len / vStep));
      const vOff = (bi % 2) * (vStep * 0.5);
      for (let vj = 0; vj < nVert; vj++) {
        const vx = -len * 0.46 + vj * vStep + vOff;
        if (vx > len * 0.46) continue;
        pushLocal(jointMats, segM, vx, by - 0.95, -1.53, 0.075, 1.85, 0.06);
      }
    }
    // Bevelled weathered limestone coping cap blocks along top parapet crest
    const nCope = Math.max(4, Math.floor(len / 4.4));
    for (let ck = 0; ck < nCope; ck++) {
      const cx = -len * 0.48 + ((ck + 0.5) / nCope) * (len * 0.96);
      const cw = (len * 0.96) / nCope - 0.12;
      pushLocal(copingMats, segM, cx, 0.24, -0.05, cw, 0.34, 3.35);
    }

    // 3. Bevelled Cornice Corbel Brackets & Recessed Drainage Gargoyles / Weep Spouts
    const nCorbels = Math.max(6, Math.floor(len / 2.8));
    for (let c = 0; c < nCorbels; c++) {
      const bx = -len * 0.48 + ((c + 0.5) / nCorbels) * (len * 0.96);
      pushLocal(corbelMats, segM, bx, -0.68, -1.78, 0.46, 0.44, 0.62);
    }
    const nSpouts = Math.max(2, Math.floor(len / 9.5));
    for (let d = 0; d < nSpouts; d++) {
      const bx = -len * 0.42 + ((d + 0.5) / nSpouts) * (len * 0.84);
      // Projecting carved stone rainwater gargoyle trough
      pushLocal(spoutMats, segM, bx, -0.34, -2.08, 0.38, 0.32, 0.82);
      // Dark recessed drainage weep slot & weathered vertical streak below spout
      pushLocal(weepMats, segM, bx, -1.05, -1.56, 0.28, 1.15, 0.12);
    }

    // 4. Themistoclean North Wall (segments 1, 2, 3): Real 3D Protruding Marble Spolia Drums & Triglyphs!
    if (i === 1 || i === 2 || i === 3) {
      const nDrums = Math.max(6, Math.floor(len / 6.2));
      for (let d = 0; d < nDrums; d++) {
        const bx = -len * 0.42 + (d / Math.max(1, nDrums - 1)) * (len * 0.84);
        pushLocal(spoliaDrumMats, segM, bx, -3.6, -1.35, 1.0, 1.0, 1.0);
      }
      // Embedded 3D Doric triglyph-metope entablature blocks above the spolia drums
      const nTrig = Math.max(10, Math.floor(len / 3.4));
      for (let t = 0; t < nTrig; t++) {
        const bx = -len * 0.40 + (t / Math.max(1, nTrig - 1)) * (len * 0.80);
        pushLocal(spoliaTriglyphMats, segM, bx, -1.68, -1.78, 0.58, 1.05, 0.34);
      }
    }
  }

  const addInst = (geo, mat, list, name, cast = false) => {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    im.name = name;
    for (let i = 0; i < list.length; i++) im.setMatrixAt(i, list[i]);
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    im.castShadow = cast;
    if (!cast) im.userData.castShadow = false;
    im.receiveShadow = true;
    g.add(im);
  };

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  addInst(unitBox, porosMat, plinthMats, 'acropolis:wall-stepped-plinths', false);
  addInst(unitBox, porosMat, quoinMats, 'acropolis:wall-ashlar-quoins', false);
  addInst(unitBox, capMat, corbelMats, 'acropolis:wall-cornice-corbels', false);
  addInst(unitBox, capMat, copingMats, 'acropolis:wall-parapet-coping', false);
  addInst(unitBox, drainDarkMat, jointMats, 'acropolis:wall-masonry-joints', false);
  addInst(unitBox, capMat, spoutMats, 'acropolis:wall-drainage-gargoyles', true);
  addInst(unitBox, drainDarkMat, weepMats, 'acropolis:wall-drainage-weeps', false);
  addInst(makeSpoliaFlutedDrumGeo(0.92, 1.75), spoliaMat, spoliaDrumMats, 'acropolis:north-wall-spolia-drums', true);
  addInst(unitBox, spoliaMat, spoliaTriglyphMats, 'acropolis:north-wall-spolia-triglyphs', false);

  return g;
}

// ---------------------------------------------------------------------------
// 3. FLUSH PANATHENAIC WAY FLAGSTONES, DRAINAGE CHANNELS, ROCK-CUT STEPS &
//    STEPPED VOTIVE FOUNDATION PLATFORMS (SUMMIT VIEW 2!)
// ---------------------------------------------------------------------------
function buildAcropolisPavingTerraces() {
  const g = new THREE.Group();
  g.name = 'acropolis-paving-terraces';

  const pentelic = marbleMaterial({ variant: 'weathered', tint: 0xd0c2a8, roughness: 0.66 });
  const limestone = marbleMaterial({ variant: 'poros', tint: 0xb7a68b, roughness: 0.80 });
  const drainStone = marbleMaterial({ variant: 'limestone', tint: 0x7a6e5d, roughness: 0.90 });
  const rnd = mulberry32(4060211);

  const up = new THREE.Vector3(0, 1, 0);
  const nVec = new THREE.Vector3();
  const qSlope = new THREE.Quaternion();
  const qYaw = new THREE.Quaternion();
  const M = new THREE.Matrix4();
  const P = new THREE.Vector3();
  const S = new THREE.Vector3();

  const slabGeo = new THREE.BoxGeometry(1.0, 0.78, 1.0);
  const curbGeo = new THREE.BoxGeometry(1.0, 0.88, 0.48);
  const drainGeo = new THREE.BoxGeometry(1.0, 0.62, 0.36);

  const flagMats = [];
  const flagCols = [];
  const curbMats = [];
  const drainMats = [];
  const stepMats = [];

  const pushSlab = (x, z, w, d, yaw, sink = 0.34, yJitter = 0.002, yawJitter = 0.0) => {
    const y = heightAt(x, z);
    const [nx, ny, nz] = normalAt(x, z, 2.5);
    nVec.set(nx, ny, nz).normalize();
    qSlope.setFromUnitVectors(up, nVec);
    qYaw.setFromAxisAngle(up, yaw + (yawJitter > 0 ? (rnd() - 0.5) * yawJitter : 0));
    qSlope.multiply(qYaw);
    P.set(x, y - sink + (yJitter > 0 ? (rnd() - 0.5) * yJitter : 0), z);
    S.set(w, 1.0, d);
    M.compose(P, qSlope, S);
    flagMats.push(M.clone());
    // Cohesive sun-baked Pentelic marble weathering across orderly architectural flagstones (subtle ±3.5% quarry nuance!)
    const grimeCloud = 0.5 + 0.5 * Math.sin(x * 0.14 + z * 0.11) * Math.cos(x * 0.08 - z * 0.17);
    const v = 0.86 + grimeCloud * 0.09 + (rnd() - 0.5) * 0.05;
    flagCols.push([v, v * 0.985, v * 0.955]);
  };

  const pushCurb = (x, z, len, yaw) => {
    const y = heightAt(x, z);
    const [nx, ny, nz] = normalAt(x, z, 2.5);
    nVec.set(nx, ny, nz).normalize();
    qSlope.setFromUnitVectors(up, nVec);
    qYaw.setFromAxisAngle(up, yaw);
    qSlope.multiply(qYaw);
    P.set(x, y - 0.25, z);
    S.set(len, 1.0, 1.0);
    M.compose(P, qSlope, S);
    curbMats.push(M.clone());
  };

  const pushDrain = (x, z, len, yaw) => {
    const y = heightAt(x, z);
    const [nx, ny, nz] = normalAt(x, z, 2.5);
    nVec.set(nx, ny, nz).normalize();
    qSlope.setFromUnitVectors(up, nVec);
    qYaw.setFromAxisAngle(up, yaw);
    qSlope.multiply(qYaw);
    P.set(x, y - 0.29, z);
    S.set(len, 1.0, 1.0);
    M.compose(P, qSlope, S);
    drainMats.push(M.clone());
  };

  // Smooth Panathenaic Way spine from Propylaea inner exit -> past Athena Promachos ->
  // along Parthenon North flank -> curving toward Parthenon East front & Great Altar
  const spine = [
    [-131, -24],
    [-116, -26],
    [-102, -29],
    [-86, -34],
    [-68, -34],
    [-48, -32],
    [-26, -34],
    [-4, -36],
    [18, -34],
    [34, -22],
    [36, -6],
  ];

  // Exact perpendicular distance to the Panathenaic Way centerline (prevents ANY flanking terrace slab overlapping the avenue!)
  const distToSpine = (px, pz) => {
    let best = 1e9;
    for (let s = 0; s < spine.length - 1; s++) {
      const [ax, az] = spine[s];
      const [bx, bz] = spine[s + 1];
      const vx = bx - ax, vz = bz - az;
      const len2 = vx * vx + vz * vz || 1;
      const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / len2));
      const d = Math.hypot(px - (ax + vx * t), pz - (az + vz * t));
      if (d < best) best = d;
    }
    return best;
  };

  // Athena Promachos square forecourt precinct (neat 7x7 rectilinear marble apron with tight 2cm joints!)
  const promX = -92;
  const promZ = -32;
  const promYaw = bearingToRotY(MONUMENTS_406BCE.athena_promachos.bearingDeg);
  const pc = Math.cos(promYaw);
  const ps = Math.sin(promYaw);
  const inPromachosCourt = (wx, wz, pad = 0.35) => {
    const dx = wx - promX, dz = wz - promZ;
    const lx = dx * pc - dz * ps;
    const lz = dx * ps + dz * pc;
    return Math.abs(lx) < 9.1 + pad && Math.abs(lz) < 9.1 + pad;
  };

  for (let s = 0; s < spine.length - 1; s++) {
    const [x0, z0] = spine[s];
    const [x1, z1] = spine[s + 1];
    const dx = x1 - x0;
    const dz = z1 - z0;
    const segLen = Math.hypot(dx, dz);
    const dirX = dx / segLen;
    const dirZ = dz / segLen;
    const rightX = -dirZ;
    const rightZ = dirX;
    const yaw = Math.atan2(dirX, dirZ) - Math.PI * 0.5;
    const nSteps = Math.max(3, Math.round(segLen / 2.2));
    const stepL = segLen / nSteps;

    for (let k = 0; k < nSteps; k++) {
      const t = (k + 0.5) / nSteps;
      const cx = x0 + dx * t;
      const cz = z0 + dz * t;
      if (inPromachosCourt(cx, cz, 0.0)) continue;

      // Orderly symmetric 3-course Pentelic marble processional paving (uniform 2.18m width, exact half-step running bond on center lane!)
      const lanes = [-2.20, 0.0, 2.20];
      for (let li = 0; li < lanes.length; li++) {
        const lane = lanes[li];
        const alongOff = li === 1 ? (k % 2 === 0 ? 0.0 : 0.0) : 0.0;
        const fx = cx + rightX * lane + dirX * alongOff;
        const fz = cz + rightZ * lane + dirZ * alongOff;
        if (inPromachosCourt(fx, fz, -0.2)) continue;
        pushSlab(fx, fz, stepL - 0.016, 2.18, yaw, 0.14, 0.002, 0.0);
      }

      // Carved rainwater drainage gutter channels tucked cleanly inside both curbstones
      for (const side of [-3.46, 3.46]) {
        const gx = cx + rightX * side;
        const gz = cz + rightZ * side;
        if (inPromachosCourt(gx, gz, 0.1)) continue;
        pushDrain(gx, gz, stepL - 0.02, yaw);
      }

      // Raised bevelled limestone curbstones along both edges of the Panathenaic Way
      for (const side of [-3.86, 3.86]) {
        const kx = cx + rightX * side;
        const kz = cz + rightZ * side;
        if (inPromachosCourt(kx, kz, 0.1)) continue;
        pushCurb(kx, kz, stepL - 0.02, yaw);
      }
    }
  }

  // Rock-cut Acropolis sanctuary steps carved directly into the rising summit karst bedrock
  // (historical Panathenaic Way stepped ascent between Propylaea court and Parthenon terrace)
  const rockStepFlights = [
    { x0: -124, z0: -25, dx: 0.98, dz: -0.18, count: 7, w: 6.4 },
    { x0: -78,  z0: -34, dx: 1.00, dz: 0.02,  count: 5, w: 6.8 },
    { x0: -56,  z0: -21, dx: 0.92, dz: 0.38,  count: 6, w: 4.8 }, // side sanctuary stairs toward Parthenon West court
  ];
  for (const fl of rockStepFlights) {
    const yaw = Math.atan2(fl.dx, fl.dz) - Math.PI * 0.5;
    for (let k = 0; k < fl.count; k++) {
      const sx = fl.x0 + fl.dx * (k * 0.85);
      const sz = fl.z0 + fl.dz * (k * 0.85);
      const sy = heightAt(sx, sz);
      qYaw.setFromAxisAngle(up, yaw);
      P.set(sx, sy - 0.16, sz);
      S.set(0.88, 0.52, fl.w);
      M.compose(P, qYaw, S);
      stepMats.push(M.clone());
    }
  }

  // Orderly tight-fitted 7x7 square marble precinct framing Athena Promachos (2cm joints instead of 22cm gaps!)
  for (let gx = -3; gx <= 3; gx++) {
    for (let gz = -3; gz <= 3; gz++) {
      if (Math.abs(gx) <= 1 && Math.abs(gz) <= 1) continue; // clear Promachos stepped marble pedestal cleanly
      const lx = gx * 2.60;
      const lz = gz * 2.60;
      const wx = promX + lx * pc + lz * ps;
      const wz = promZ - lx * ps + lz * pc;
      pushSlab(wx, wz, 2.58, 2.58, promYaw, 0.28, 0.002, 0.0);
    }
  }

  // Unified, razor-orderly Classical Pentelic marble sanctuary paving aligned strictly to the monuments' axes:
  // 1) South/Parthenon Forecourt aligned to Parthenon `pYaw` (unified with Parthenon West Forecourt -> ZERO colliding double-grids!)
  // 2) North/Erechtheion Sanctuary Court aligned to Erechtheion `erYaw`
  const p = MONUMENTS_406BCE.parthenon;
  const pYaw = bearingToRotY(p.bearingDeg);
  const pCos = Math.cos(pYaw);
  const pSin = Math.sin(pYaw);
  const er = MONUMENTS_406BCE.erechtheion;
  const erYaw = bearingToRotY(er.bearingDeg);

  const darkJointMat = new THREE.MeshStandardNodeMaterial({ color: 0xafa18b, roughness: 0.96, metalness: 0.0 });
  const buildOrderedCourtBed = (x0, x1, z0, z1) => {
    const bedGeo = new THREE.PlaneGeometry(x1 - x0, z1 - z0, 14, 8);
    bedGeo.rotateX(-Math.PI * 0.5);
    const bPos = bedGeo.attributes.position;
    const cxBed = (x0 + x1) * 0.5, czBed = (z0 + z1) * 0.5;
    for (let vi = 0; vi < bPos.count; vi++) {
      const vx = cxBed + bPos.getX(vi);
      const vz = czBed + bPos.getZ(vi);
      bPos.setXYZ(vi, vx, heightAt(vx, vz) + 0.02, vz);
    }
    bedGeo.computeVertexNormals();
    const bedMesh = new THREE.Mesh(bedGeo, darkJointMat);
    bedMesh.castShadow = false; bedMesh.userData.castShadow = false; bedMesh.receiveShadow = true;
    g.add(bedMesh);
  };
  buildOrderedCourtBed(-116, -38, -28, 2);
  buildOrderedCourtBed(-112, -40, -48, -36);

  // 1) Unified Parthenon-aligned South & West Forecourt (crisp 2.40m x 1.80m Classical running-bond Pentelic flagstones!)
  {
    const pitchW = 2.40;
    const pitchD = 1.80;
    const slabW = pitchW - 0.016;
    const slabD = pitchD - 0.016;
    // Step strictly in Parthenon local (lx, lz) so EVERY joint runs 100% parallel & perpendicular to the Parthenon stylobate!
    for (let row = 0; row < 48; row++) {
      const lz = -(p.L * 0.5 + 3.25 + row * pitchD);
      const stagger = (row % 2) * (pitchW * 0.5);
      for (let col = -16; col <= 16; col++) {
        const lx = col * pitchW + stagger;
        const wx = p.enu[0] + lx * pCos + lz * pSin;
        const wz = p.enu[1] - lx * pSin + lz * pCos;
        // Trim cleanly to South Sanctuary court & Parthenon West forecourt bounds
        if (wx < -116 || wx > -35 || wz < -29 || wz > 3) continue;
        if (distToSpine(wx, wz) < 4.15) continue; // Flush right up to Panathenaic Way curb (outer edge = 4.10m) without overlap!
        if (inPromachosCourt(wx, wz, 0.15)) continue; // Flush right up to Promachos precinct apron!
        pushSlab(wx, wz, slabW, slabD, pYaw, 0.345, 0.002, 0.0);
      }
    }
  }

  // 2) Orderly Erechtheion-aligned North Sanctuary Court (crisp 2.40m x 1.80m running-bond flagstones!)
  {
    const erCos = Math.cos(erYaw);
    const erSin = Math.sin(erYaw);
    const pitchW = 2.40;
    const pitchD = 1.80;
    const slabW = pitchW - 0.016;
    const slabD = pitchD - 0.016;
    // Relative to Erechtheion `[-22.77, -65.40]` (bearing 85.8°): `-lz` runs West, `+lx` runs South
    for (let row = -56; row <= -5; row++) {
      const lz = row * pitchD;
      const stagger = ((row & 1) !== 0 ? 1 : 0) * (pitchW * 0.5);
      for (let col = 2; col <= 18; col++) {
        const lx = col * pitchW + stagger;
        const wx = er.enu[0] + lx * erCos + lz * erSin;
        const wz = er.enu[1] - lx * erSin + lz * erCos;
        if (wx < -112 || wx > -40 || wz < -48 || wz > -36) continue;
        if (distToSpine(wx, wz) < 4.15) continue;
        if (inPromachosCourt(wx, wz, 0.15)) continue;
        pushSlab(wx, wz, slabW, slabD, erYaw, 0.345, 0.002, 0.0);
      }
    }
  }

  // Minimal restrained Stepped Votive Foundation Platforms set well back from V2 foreground!
  const votivePlatforms = [
    { x: -40,  z: -41.0, w: 4.0, d: 2.8, yaw: -0.04 },
    { x: 10,   z: -41.5, w: 4.4, d: 3.0, yaw: -0.10 },
  ];
  for (const vp of votivePlatforms) {
    const wy = heightAt(vp.x, vp.z);
    const vg = new THREE.Group();
    vg.position.set(vp.x, wy, vp.z);
    vg.rotation.y = vp.yaw;

    const base = new THREE.Mesh(new THREE.BoxGeometry(vp.w + 0.24, 1.8, vp.d + 0.24), limestone);
    base.position.set(0, -0.78, 0);
    base.receiveShadow = true;
    base.userData.castShadow = false;
    vg.add(base);

    const step1 = new THREE.Mesh(new THREE.BoxGeometry(vp.w - 0.55, 0.28, vp.d - 0.55), pentelic);
    step1.position.set(0, 0.28, 0);
    step1.castShadow = true;
    step1.receiveShadow = true;
    vg.add(step1);

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(vp.w - 1.25, 0.34, vp.d - 1.25), pentelic);
    plinth.position.set(0, 0.56, 0);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    vg.add(plinth);

    g.add(vg);
  }

  // Sculpted marble approach stairs with worn risers & low moulded cheek walls at Parthenon West & East fronts
  const stairGrp = new THREE.Group();
  stairGrp.name = 'parthenon-approach-stairs';
  // Match exact Parthenon footprint-sampled elevation from src/world/athens_monuments.js!
  let pHMax = heightAt(p.enu[0], p.enu[1]);
  for (const sx of [-0.5, 0, 0.5]) {
    for (const sz of [-0.5, 0, 0.5]) {
      const lx = sx * (p.W + 4.0), lz = sz * (p.L + 4.0);
      const h = heightAt(p.enu[0] + lx * pCos + lz * pSin, p.enu[1] - lx * pSin + lz * pCos);
      if (h > pHMax) pHMax = h;
    }
  }
  const pY = Math.max(heightAt(p.enu[0], p.enu[1]) + 1.55, pHMax + 0.45);
  stairGrp.position.set(p.enu[0], pY, p.enu[1]);
  stairGrp.rotation.y = pYaw;
  const stairMat = marbleMaterial({ variant: 'pentelic', tint: 0xd9cbb4 });
  const cheekMat = marbleMaterial({ variant: 'pentelic' });
  const subFoundationMat = marbleMaterial({ variant: 'poros', tint: 0xb9aa90 });

  for (const endSign of [-1, 1]) {
    const stairW = 14.2;
    const stepRise = 0.19;
    const stepTread = 0.40;
    const baseZ = endSign * (p.L * 0.5 + 1.85);
    const localGnd = (lx, lz) => heightAt(p.enu[0] + lx * pCos + lz * pSin, p.enu[1] - lx * pSin + lz * pCos) - pY;

    // March outward from Parthenon crepidoma top step (-0.15m) down at strict 0.19m risers UNTIL
    // left, center, AND right cleanly penetrate `heightAt(wx, wz) - 0.12m` (firstStep <= 0.19m guaranteed!)
    const startTopY = -0.18;
    let nSteps = 0;
    let lowestGnd = -1.6;
    for (let s = 0; s < 24; s++) {
      const sz = baseZ + endSign * ((s + 0.5) * stepTread);
      const curTopY = startTopY - s * stepRise;
      const gMin = Math.min(localGnd(-stairW * 0.5, sz), localGnd(0, sz), localGnd(stairW * 0.5, sz));
      if (gMin < lowestGnd) lowestGnd = gMin;
      nSteps = s + 1;
      if (curTopY <= gMin - 0.12 && nSteps >= 6) break;
    }
    const totalRun = nSteps * stepTread + 0.65;
    const subBotY = lowestGnd - 2.6;
    const subTopY = startTopY - nSteps * stepRise + 0.15;
    const subH = Math.max(2.4, subTopY - subBotY);
    const subPier = new THREE.Mesh(new THREE.BoxGeometry(stairW + 2.35, subH, totalRun + 0.65), subFoundationMat);
    subPier.position.set(0, subTopY - subH * 0.5, baseZ + endSign * (totalRun * 0.5 - 0.25));
    subPier.castShadow = false;
    subPier.userData.castShadow = false;
    subPier.receiveShadow = true;
    stairGrp.add(subPier);

    for (let s = 0; s < nSteps; s++) {
      const topY = startTopY - s * stepRise;
      const d = (s + 1) * stepTread + 0.45;
      const m = new THREE.Mesh(new THREE.BoxGeometry(stairW, stepRise + 0.08, stepTread + 0.08), stairMat);
      m.position.set(0, topY - (stepRise + 0.08) * 0.5, baseZ + endSign * ((s + 0.5) * stepTread));
      m.castShadow = true;
      m.receiveShadow = true;
      m.name = `monument:approach-stairs-parthenon-${endSign < 0 ? 'west' : 'east'}-${s}`;
      m.userData.walkable = true;
      stairGrp.add(m);
    }
    const cheekLen = nSteps * stepTread + 0.85;
    const runDrop = nSteps * stepRise;
    const rakeAngle = Math.atan2(runDrop, Math.max(0.2, nSteps * stepTread));
    const rakeLen = Math.hypot(nSteps * stepTread, runDrop) + 0.45;
    for (const side of [-1, 1]) {
      const cx = side * (stairW * 0.5 + 0.52);
      // Stepped solid cheek blocks directly beneath the smooth raked coping rail (rooted to subBotY, ZERO poking above rail!)
      for (let s = 0; s < nSteps; s++) {
        const sTopY = startTopY - s * stepRise + 0.46;
        const sH = Math.max(1.2, sTopY - subBotY);
        const ck = new THREE.Mesh(new THREE.BoxGeometry(0.95, sH, stepTread + 0.12), cheekMat);
        ck.position.set(cx, sTopY - sH * 0.5, baseZ + endSign * ((s + 0.5) * stepTread));
        ck.castShadow = false;
        ck.userData.castShadow = false;
        ck.receiveShadow = true;
        stairGrp.add(ck);
      }
      // Smooth raked Pentelic cheek coping rail sloping cleanly along the stair flight!
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.22, rakeLen), cheekMat);
      cap.position.set(cx, startTopY - runDrop * 0.5 + 0.56, baseZ + endSign * (nSteps * stepTread * 0.5));
      cap.rotation.x = endSign > 0 ? rakeAngle : -rakeAngle;
      cap.castShadow = true;
      cap.receiveShadow = true;
      stairGrp.add(cap);
    }
  }
  g.add(stairGrp);

  const cTmp = new THREE.Color();
  const addInst = (geo, mat, list, name, cols = null) => {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    for (let i = 0; i < list.length; i++) {
      im.setMatrixAt(i, list[i]);
      if (cols) {
        cTmp.setRGB(cols[i][0], cols[i][1], cols[i][2]);
        im.setColorAt(i, cTmp);
      }
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere();
    im.receiveShadow = true;
    im.castShadow = false;
    im.userData.castShadow = false;
    im.name = name;
    g.add(im);
  };

  // ---- V4 ROUND 2 / ROUND 46: STRICTLY LEVEL DEEPLY-EMBEDDED RETAINING TERRACES BELOW NIKE BASTION (VIEW 1 & SHOT 14!) ----
  // Note: Main monumental stepped zigzag Panathenaic Sacred Ramp is now unified in buildPropylaea() (athens_monuments.js)
  // with zero overlap/z-fighting; here we keep the lower SW dressed ashlar retaining terrace walls below Athena Nike Bastion!
  {
    const approachSpine = [
      [-216, 21],
      [-204, 14],
      [-194,  9],
    ];
    for (let s = 0; s < approachSpine.length - 1; s++) {
      const [x0, z0] = approachSpine[s];
      const [x1, z1] = approachSpine[s + 1];
      const dx = x1 - x0, dz = z1 - z0;
      const segLen = Math.hypot(dx, dz);
      const dirX = dx / segLen, dirZ = dz / segLen;
      const rightX = -dirZ, rightZ = dirX;
      const yaw = Math.atan2(dirX, dirZ) - Math.PI * 0.5;
      const nSteps = Math.max(6, Math.round(segLen / 1.15));
      const stepL = segLen / nSteps;

      for (let k = 0; k < nSteps; k++) {
        const t = (k + 0.5) / nSteps;
        const cx = x0 + dx * t;
        const cz = z0 + dz * t;
        const cy = heightAt(cx, cz);

        // Strictly level fitted marble approach stair treads sunk cleanly into the slope
        qYaw.setFromAxisAngle(up, yaw);
        P.set(cx, cy - 0.24, cz);
        S.set(stepL * 1.08, 1.35, 6.2);
        M.compose(P, qYaw, S);
        stepMats.push(M.clone());

        // Crisp raised Pentelic marble parapet curbs flanking BOTH sides of the stair treads (eliminates raw dirt slicing steps in shot_017!)
        for (const side of [-3.32, 3.32]) {
          const px = cx + rightX * side;
          const pz = cz + rightZ * side;
          const py = Math.max(cy + 0.56, heightAt(px, pz) + 0.48);
          P.set(px, py - 0.85, pz);
          S.set(stepL * 1.12, 2.25, 0.62);
          M.compose(P, qYaw, S);
          curbMats.push(M.clone());
        }
      }
    }

    // 2 Strictly Horizontal, Deeply-Embedded Dressed Ashlar Retaining Terrace Walls below Athena Nike Bastion (V1!)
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

        // Two-tier chamfered overhanging stone coping cap + mid-height batter stringcourse (breaks sharp CG wall edges!)
        const cap = new THREE.Mesh(new THREE.BoxGeometry(len + 1.15, 0.22, wt.thick + 0.34), pentelic);
        cap.position.set(cx, terraceTopY + 0.11, cz);
        cap.rotation.y = yaw;
        cap.castShadow = false; cap.userData.castShadow = false; cap.receiveShadow = true;
        g.add(cap);

        const capLip = new THREE.Mesh(new THREE.BoxGeometry(len + 1.32, 0.12, wt.thick + 0.50), pentelic);
        capLip.position.set(cx, terraceTopY + 0.26, cz);
        capLip.rotation.y = yaw;
        capLip.castShadow = false; capLip.userData.castShadow = false; capLip.receiveShadow = true;
        g.add(capLip);

        const midLedge = new THREE.Mesh(new THREE.BoxGeometry(len + 1.0, 0.18, wt.thick + 0.22), pentelic);
        midLedge.position.set(cx, terraceTopY - 1.65, cz);
        midLedge.rotation.y = yaw;
        midLedge.castShadow = false; midLedge.userData.castShadow = false; midLedge.receiveShadow = true;
        g.add(midLedge);
      }
    }
  }

  // Clean weathered Pentelic limestone flagstones (eliminates thick dark-grouted checkerboard tiles in S01/S02!)
  const weatheredPavingMat = marbleMaterial({ variant: 'pentelic', tint: 0xcabca4, roughness: 0.84, coursing: 0.0 });
  addInst(slabGeo, weatheredPavingMat, flagMats, 'acropolis:panathenaic-flagstones', flagCols);
  addInst(curbGeo, limestone, curbMats, 'acropolis:panathenaic-curbs');
  addInst(drainGeo, drainStone, drainMats, 'acropolis:panathenaic-drainage-channels');
  addInst(new THREE.BoxGeometry(1, 1, 1), limestone, stepMats, 'acropolis:rock-cut-sanctuary-steps');
  return g;
}

// ---------------------------------------------------------------------------
// 4. CARVED MARBLE BALUSTRADES ALONG ACROPOLIS SANCTUARY TERRACE OVERLOOKS
// Uses pure MeshBuilder balustradeGeometry() from src/arch/elements.js (WebGPU safe!)
// ---------------------------------------------------------------------------
function buildAcropolisBalustrades() {
  const g = new THREE.Group();
  g.name = 'acropolis-marble-balustrades';

  const pentelic = marbleMaterial({ variant: 'pentelic' });
  const poros = marbleMaterial({ variant: 'poros' });

  const runs = [
    { a: [-114, -14], b: [-98, -14] },
    { a: [-80, -49], b: [-56, -49] },
    { a: [-4, -46], b: [18, -46] },
    { a: [38, -28], b: [42, -10] },
    { a: [-126, -11], b: [-116, -11] },
    // West Approach terrace overlook balustrade (V1!)
    { a: [-194, 15.5], b: [-169, 8.2], noShadow: true },
  ];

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
    const curb = new THREE.Mesh(new THREE.BoxGeometry(len + 0.35, curbH, 0.56), poros);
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
function buildAcropolisCliffSeamScreeAndTerraces() {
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
    // Round 49 [crop_11 lower-left]: Weathered Acropolis limestone bedrock outcrops anchoring the bottom seam
    // where the tall left Pinakotheke ashlar retaining terrace wall meets the cobblestone Panathenaic approach!
    [[-196, -24], [-192, -28], [-188, -31], [-184, -34]],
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
    const screeIM = new THREE.InstancedMesh(rockGeo, limestone, transforms.length);
    screeIM.name = 'acropolis:cliff-seam-scree-boulders';
    screeIM.castShadow = false;
    screeIM.userData.castShadow = false;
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
    const key = `${materialMergeKey(m.material)}|${castS ? 1 : 0}|${recvS ? 1 : 0}|${isWalkable ? 1 : 0}|${hasCol ? 1 : 0}`;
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
        const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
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

      const merged = mergeGeometries(geos, false);
      for (const g of geos) g.dispose();
      if (!merged) continue;

      merged.computeBoundingBox();
      merged.computeBoundingSphere();
      const mergedMesh = new THREE.Mesh(merged, b.mat);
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
export function buildAcropolisLookDev() {
  const root = new THREE.Group();
  root.name = 'acropolis-lookdev-detail';
  root.add(buildPhotogrammetryAcropolisCliffs());
  root.add(buildAcropolisSacredCaves());
  root.add(buildAcropolisWallMasonryDetail());
  root.add(buildAcropolisPavingTerraces());
  root.add(buildAcropolisBalustrades());
  root.add(buildAcropolisCliffSeamScreeAndTerraces());
  root.add(buildAcropolisBanners());
  root.add(buildAcropolisSculptures());

  // Round 55: Merge static Acropolis look-dev & sculpture meshes into 3 tight spatial zones!
  mergeStaticAcropolisDetailMeshes(root);

  // Round 36: Guarantee valid `uv` attribute on every Acropolis sculpture/relief mesh (zero AttributeNode warnings!)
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
