// City-Planner Procedural Classical Athenian Neighborhoods (~3,400+ Courtyard Oikiai,
// Artisan Workshops, Aristocratic Peristyles, Kilns, Kerameikos Tombs & Suburban Farms).
// Grounded on Rodney S. Young's Industrial District excavations (Houses C & D) and
// Chiara Piccoli's Classical Greek domestic shape grammars; rendered via WebGPU InstancedMesh + TSL.
import * as THREE from 'three/webgpu';
import {
  color, vec2, vec3, float, uv, positionLocal, positionWorld, normalLocal, normalWorld,
  mix, smoothstep, clamp, abs, fract, floor, cos, sin, bumpMap,
  mx_noise_float, mx_fractal_noise_float,
} from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { marbleMaterial } from '../materials/marble.js';
import { heightAt, slopeAt, isWater } from '../world/athens_heightfield.js';
import {
  THEMISTOCLEAN_WALL_RING,
  isInsideThemistocleanWall,
  distToPolylineWithTangent,
  queryNearestRoad,
  isCivicOrWaterExcluded,
  classifyDeme,
  ANCIENT_ROADS,
} from './athens_master_plan.js';
import { mulberry32 } from '../core/rng.js';

function ensureNonIndexed(g) {
  const out = g.index ? g.toNonIndexed() : g;
  if (!out.getAttribute('normal')) out.computeVertexNormals();
  return out;
}

function boxGeo(w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  if (rz) g.rotateZ(rz);
  g.translate(x, y, z);
  return ensureNonIndexed(g);
}

/** Create a non-indexed quad geometry (position, normal, uv) with explicit winding p0->p1->p2, p0->p2->p3. */
function quadGeo(p0, p1, p2, p3, uv0, uv1, uv2, uv3) {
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

/** Create a non-indexed triangle geometry (position, normal, uv). */
function triGeo(p0, p1, p2, uv0, uv1, uv2) {
  const positions = new Float32Array([
    p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2],
  ]);
  const uvs = new Float32Array([
    uv0[0], uv0[1], uv1[0], uv1[1], uv2[0], uv2[1],
  ]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  g.computeVertexNormals();
  return g;
}

/** Transform a geometry by rotY and translation (x, y, z). */
function placeGeo(g, x, y, z, rotY = 0) {
  if (rotY) g.rotateY(rotY);
  g.translate(x, y, z);
  return g;
}

/**
 * Emit a detailed Classical Greek gable roof:
 * - Overhanging sloped terracotta roof planes with meter-accurate UVs (u along eave, v up slope)
 * - Raised terracotta ridge cap beam & crisp eave fascias
 * - Plastered triangular gable tympana emitted into `walls`
 * - Projecting timber eave purlins & spaced rafter tails emitted into `wood`
 */
function addDetailedGableRoof(walls, roofs, wood, { w, len, ridgeH, x, y, z, rotY = 0, overhang = 0.42 }) {
  const hw = w * 0.5;
  const hl = len * 0.5;
  const ex = hw + overhang;
  const ez = hl + 0.32;
  const slopeRatio = ridgeH / Math.max(hw, 0.1);
  const eaveDrop = overhang * slopeRatio;
  const yEave = -eaveDrop;
  const yRidge = ridgeH;
  const thick = 0.14;
  const slopeLen = Math.hypot(ex, yRidge - yEave);
  const fullLen = ez * 2;

  const rParts = [];
  // +X slope top (outward normal +X, +Y; u along eave Z, v up slope toward ridge)
  rParts.push(quadGeo(
    [ex, yEave + thick, ez], [ex, yEave + thick, -ez], [0, yRidge + thick, -ez], [0, yRidge + thick, ez],
    [0, 0], [fullLen, 0], [fullLen, slopeLen], [0, slopeLen],
  ));
  // -X slope top (outward normal -X, +Y; u along eave Z, v up slope toward ridge)
  rParts.push(quadGeo(
    [-ex, yEave + thick, -ez], [-ex, yEave + thick, ez], [0, yRidge + thick, ez], [0, yRidge + thick, -ez],
    [0, 0], [fullLen, 0], [fullLen, slopeLen], [0, slopeLen],
  ));
  // Eave fascia edges (+X outward and -X outward)
  rParts.push(quadGeo(
    [ex, yEave, ez], [ex, yEave, -ez], [ex, yEave + thick, -ez], [ex, yEave + thick, ez],
    [0, 0], [fullLen, 0], [fullLen, 0.14], [0, 0.14],
  ));
  rParts.push(quadGeo(
    [-ex, yEave, -ez], [-ex, yEave, ez], [-ex, yEave + thick, ez], [-ex, yEave + thick, -ez],
    [0, 0], [fullLen, 0], [fullLen, 0.14], [0, 0.14],
  ));
  // Verge fascia edges (+Z outward and -Z outward)
  for (const sz of [-1, 1]) {
    const zf = sz * ez;
    if (sz > 0) {
      rParts.push(quadGeo([ex, yEave, zf], [ex, yEave + thick, zf], [0, yRidge + thick, zf], [0, yRidge, zf], [0, 0], [0, 0.14], [slopeLen, 0.14], [slopeLen, 0]));
      rParts.push(quadGeo([0, yRidge, zf], [0, yRidge + thick, zf], [-ex, yEave + thick, zf], [-ex, yEave, zf], [0, 0], [0, 0.14], [slopeLen, 0.14], [slopeLen, 0]));
    } else {
      rParts.push(quadGeo([0, yRidge, zf], [0, yRidge + thick, zf], [ex, yEave + thick, zf], [ex, yEave, zf], [0, 0], [0, 0.14], [slopeLen, 0.14], [slopeLen, 0]));
      rParts.push(quadGeo([-ex, yEave, zf], [-ex, yEave + thick, zf], [0, yRidge + thick, zf], [0, yRidge, zf], [0, 0], [0, 0.14], [slopeLen, 0.14], [slopeLen, 0]));
    }
  }
  // Underside soffits omitted (unseen from street/aerial) to keep 3,400-house triangle budget lean
  // Terracotta ridge cap along apex (z = -ez..+ez)
  rParts.push(boxGeo(0.30, 0.16, fullLen + 0.08, 0, yRidge + thick + 0.05, 0));

  const mergedRoof = mergeGeometries(rParts, false);
  roofs.push(placeGeo(mergedRoof, x, y, z, rotY));

  // Plastered gable tympanum triangles at +Z and -Z wall lines
  const gParts = [
    triGeo([-hw, 0, hl], [hw, 0, hl], [0, ridgeH + 0.04, hl], [0, 0.82], [1, 0.82], [0.5, 0.98]),
    triGeo([hw, 0, -hl], [-hw, 0, -hl], [0, ridgeH + 0.04, -hl], [0, 0.82], [1, 0.82], [0.5, 0.98]),
  ];
  walls.push(placeGeo(mergeGeometries(gParts, false), x, y, z, rotY));

  // Projecting timber eave purlins + spaced rafter tails under both eaves
  const wParts = [];
  for (const sx of [-1, 1]) {
    // Longitudinal timber wall-plate / eave beam
    wParts.push(boxGeo(0.14, 0.13, fullLen - 0.1, sx * (hw + overhang * 0.55), yEave - 0.03, 0));
  }
  // Spaced projecting rafter tails (3 per wing for crisp eave silhouettes at high FPS across 3,400 houses)
  const nRafters = 2;
  for (let i = 0; i <= nRafters; i++) {
    const rz = -hl * 0.72 + (i / nRafters) * (len * 0.72);
    wParts.push(boxGeo(w + overhang * 1.9, 0.11, 0.13, 0, yEave - 0.06, rz));
  }
  wood.push(placeGeo(mergeGeometries(wParts, false), x, y, z, rotY));
}

/**
 * Gently sagging catenary linen shade cloth stretched over an open courtyard or shopfront.
 */
function drapedClothGeo(w, d, sag, x, y, z, rotY = 0, slopeZ = 0) {
  const nx = 4, nz = 3;
  const parts = [];
  const pt = (u, v) => {
    const lx = (u - 0.5) * w;
    const lz = (v - 0.5) * d;
    const catenary = sag * Math.sin(Math.PI * u) * Math.sin(Math.PI * v)
      + sag * 0.22 * Math.sin(Math.PI * u);
    const ly = -catenary - (v - 0.5) * slopeZ;
    return [lx, ly, lz];
  };
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const u0 = i / nx, u1 = (i + 1) / nx;
      const v0 = j / nz, v1 = (j + 1) / nz;
      parts.push(quadGeo(
        pt(u0, v0), pt(u0, v1), pt(u1, v1), pt(u1, v0),
        [u0, v0], [u0, v1], [u1, v1], [u1, v0],
      ));
    }
  }
  // Small hanging front & back scalloped valance strips (0.22m drop)
  for (let i = 0; i < nx; i++) {
    const u0 = i / nx, u1 = (i + 1) / nx;
    const pA = pt(u0, 1), pB = pt(u1, 1);
    const drop0 = 0.22 + 0.04 * Math.sin(u0 * Math.PI * 3);
    const drop1 = 0.22 + 0.04 * Math.sin(u1 * Math.PI * 3);
    parts.push(quadGeo(
      [pA[0], pA[1] - drop0, pA[2]], [pB[0], pB[1] - drop1, pB[2]], pB, pA,
      [u0, 0.98], [u1, 0.98], [u1, 0.90], [u0, 0.90],
    ));
  }
  return placeGeo(mergeGeometries(parts, false), x, y, z, rotY);
}

/** Add a recessed dark door alcove with pale stone lintel, timber jambs & recessed double door leaves. */
function addRecessedDoor(socles, wood, recesses, x, yFloor, zFace, dirZ = 1, w = 1.48, h = 2.38) {
  const s = dirZ;
  // Dark shadowed doorway alcove backing sitting proud of mudbrick wall plane by 0.03m
  recesses.push(boxGeo(w, h, 0.08, x, yFloor + h * 0.5, zFace + s * 0.03));
  // Recessed wooden door panel framed inside alcove
  wood.push(boxGeo(w - 0.18, h - 0.12, 0.07, x, yFloor + h * 0.5 - 0.02, zFace + s * 0.06));
  // Projecting carved stone lintel above doorway
  socles.push(boxGeo(w + 0.48, 0.28, 0.30, x, yFloor + h + 0.14, zFace + s * 0.11));
}

/** Add a recessed dark shuttered window alcove with stone lintel, sill & hinged wooden shutters. */
function addShutteredWindow(socles, wood, recesses, x, yCenter, zFace, dirZ = 1, w = 0.96, h = 1.08, openShutters = true) {
  const s = dirZ;
  // Dark recessed interior opening
  recesses.push(boxGeo(w, h, 0.08, x, yCenter, zFace + s * 0.03));
  // Stone lintel & projecting sill
  socles.push(boxGeo(w + 0.32, 0.19, 0.24, x, yCenter + h * 0.5 + 0.10, zFace + s * 0.09));
  socles.push(boxGeo(w + 0.26, 0.13, 0.24, x, yCenter - h * 0.5 - 0.07, zFace + s * 0.09));
  if (openShutters) {
    // Open louvered wooden shutters flanking the dark window opening
    wood.push(boxGeo(w * 0.44, h - 0.04, 0.08, x - w * 0.5 - w * 0.24, yCenter, zFace + s * 0.09, 0, s * 0.18));
    wood.push(boxGeo(w * 0.44, h - 0.04, 0.08, x + w * 0.5 + w * 0.24, yCenter, zFace + s * 0.09, 0, -s * 0.18));
  } else {
    wood.push(boxGeo(w - 0.06, h - 0.06, 0.07, x, yCenter, zFace + s * 0.07));
  }
}

/** Add a shuttered window on a side wall (+X or -X face). */
function addSideWindow(socles, wood, recesses, xFace, yCenter, z, dirX = 1, w = 0.90, h = 1.02) {
  const s = dirX;
  recesses.push(boxGeo(0.08, h, w, xFace + s * 0.03, yCenter, z));
  socles.push(boxGeo(0.24, 0.18, w + 0.28, xFace + s * 0.09, yCenter + h * 0.5 + 0.10, z));
  socles.push(boxGeo(0.24, 0.12, w + 0.24, xFace + s * 0.09, yCenter - h * 0.5 - 0.06, z));
  wood.push(boxGeo(0.08, h - 0.04, w * 0.44, xFace + s * 0.09, yCenter, z - w * 0.72));
  wood.push(boxGeo(0.08, h - 0.04, w * 0.44, xFace + s * 0.09, yCenter, z + w * 0.72));
}

/**
 * Build a multi-part Classical Athenian Courtyard House (Oikia) archetype with:
 *   - deep stone foundation socle (seats cleanly on Melite/Koile hills) + carved lintels & sills
 *   - four plastered mudbrick wings + gable tympana around a genuine unroofed central courtyard
 *   - overhanging corrugated terracotta tiled roofs with ridge caps & timber rafter tails
 *   - recessed dark doors & shuttered windows on street and courtyard facades
 *   - draped cream/ochre linen shade cloths stretched across courtyards & artisan shopfronts
 */
function buildOikiaArchetype({ W, L, hFront, hBack, hSide, wingDepth = 3.2, shopAwning = false, peristyle = false, shadeStyle = 'corner' }) {
  const walls = [];
  const roofs = [];
  const wood = [];
  const socles = [];
  const recesses = [];
  const cloths = [];

  // Deep fieldstone socle extending 4.5m underground for sloped hills + 0.65m above grade
  socles.push(boxGeo(W + 0.40, 5.15, L + 0.40, 0, -1.92, 0));

  // Four wings framing an unroofed central courtyard
  const dF = wingDepth;
  const dB = wingDepth + (peristyle ? 1.1 : 0.45);
  const dS = Math.min(wingDepth * 0.82, W * 0.28);
  const midL = Math.max(2.2, L - dF - dB);
  const courtW = Math.max(2.6, W - 2 * dS);
  const courtZCenter = (dB - dF) * 0.5;
  const courtBackZ = -L * 0.5 + dB;
  const courtFrontZ = L * 0.5 - dF;

  // Back wing (-Z: main oikos / gynaikonitis / upper floor)
  const backZ = -L * 0.5 + dB * 0.5;
  walls.push(boxGeo(W, hBack, dB, 0, 0.6 + hBack * 0.5, backZ));
  addDetailedGableRoof(walls, roofs, wood, {
    w: dB, len: W, ridgeH: Math.min(1.65, dB * 0.30),
    x: 0, y: 0.6 + hBack, z: backZ, rotY: Math.PI / 2, overhang: 0.44,
  });

  // Front street wing (+Z: doorway, shopfront or vestibule)
  const frontZ = L * 0.5 - dF * 0.5;
  walls.push(boxGeo(W, hFront, dF, 0, 0.6 + hFront * 0.5, frontZ));
  addDetailedGableRoof(walls, roofs, wood, {
    w: dF, len: W, ridgeH: Math.min(1.35, dF * 0.28),
    x: 0, y: 0.6 + hFront, z: frontZ, rotY: Math.PI / 2, overhang: 0.38,
  });

  // Left & right side wings enclosing courtyard
  for (const side of [-1, 1]) {
    const sx = side * (W * 0.5 - dS * 0.5);
    walls.push(boxGeo(dS, hSide, midL + 0.3, sx, 0.6 + hSide * 0.5, courtZCenter));
    addDetailedGableRoof(walls, roofs, wood, {
      w: dS, len: midL + 0.2, ridgeH: Math.min(1.15, dS * 0.28),
      x: sx, y: 0.6 + hSide, z: courtZCenter, rotY: 0, overhang: 0.34,
    });
  }

  // Street facade (+Z): recessed timber street door + stone lintel + shuttered windows
  addRecessedDoor(socles, wood, recesses, -W * 0.20, 0.65, L * 0.5, 1, 1.48, 2.38);
  if (shopAwning) {
    // Open artisan workshop counter opening on right of street facade
    addRecessedDoor(socles, wood, recesses, W * 0.20, 0.65, L * 0.5, 1, 2.15, 2.25);
  } else {
    addShutteredWindow(socles, wood, recesses, W * 0.22, 2.45, L * 0.5, 1, 0.92, 0.96, false);
  }
  if (hFront > 4.1) {
    addShutteredWindow(socles, wood, recesses, -W * 0.22, 0.6 + hFront - 1.25, L * 0.5, 1, 0.98, 1.06, true);
    addShutteredWindow(socles, wood, recesses, W * 0.22, 0.6 + hFront - 1.25, L * 0.5, 1, 0.98, 1.06, true);
  }

  // Back exterior facade (-Z) & Courtyard-facing oikos facade (+Z face of back wing)
  if (hBack > 4.9) {
    addShutteredWindow(socles, wood, recesses, -W * 0.25, 0.6 + hBack - 1.45, -L * 0.5, -1, 1.0, 1.08, true);
    addShutteredWindow(socles, wood, recesses, W * 0.25, 0.6 + hBack - 1.45, -L * 0.5, -1, 1.0, 1.08, true);
    // Upper courtyard windows overlooking central court
    addShutteredWindow(socles, wood, recesses, -courtW * 0.24, 0.6 + hBack - 1.45, courtBackZ, 1, 1.0, 1.08, true);
    addShutteredWindow(socles, wood, recesses, courtW * 0.24, 0.6 + hBack - 1.45, courtBackZ, 1, 1.0, 1.08, true);
  }
  // Ground-level courtyard oikos doorway
  addRecessedDoor(socles, wood, recesses, 0, 0.65, courtBackZ, 1, 1.55, 2.35);

  // Side exterior shuttered windows on freestanding aristocratic peristyle houses
  if (peristyle) {
    addSideWindow(socles, wood, recesses, W * 0.5, 0.6 + hBack - 1.45, backZ, 1);
    addSideWindow(socles, wood, recesses, -W * 0.5, 0.6 + hBack - 1.45, backZ, -1);
  }

  // Street-front artisan workshop draped linen awning (+Z)
  if (shopAwning) {
    const awW = W * 0.68;
    const awD = 2.35;
    const awX = W * 0.14;
    const awZ = L * 0.5 + awD * 0.5;
    cloths.push(drapedClothGeo(awW, awD, 0.14, awX, 3.08, awZ, 0, 0.42));
    // Timber support poles & cross-beam
    wood.push(boxGeo(0.14, 2.75, 0.14, awX - awW * 0.46, 1.95, L * 0.5 + awD - 0.08));
    wood.push(boxGeo(0.14, 2.75, 0.14, awX + awW * 0.46, 1.95, L * 0.5 + awD - 0.08));
    wood.push(boxGeo(awW + 0.2, 0.12, 0.12, awX, 2.86, L * 0.5 + awD - 0.08));
    // Timber workshop bench beneath awning
    wood.push(boxGeo(awW * 0.72, 0.85, 0.85, awX, 1.02, L * 0.5 + 0.72));
  }

  // Aristocratic courtyard peristyle colonnade (fluted-look stone columns with capitals + architrave)
  if (peristyle) {
    const cx0 = courtW * 0.5 - 0.45;
    const czMin = courtBackZ + 0.55;
    const czMax = courtFrontZ - 0.55;
    const czMid = (czMin + czMax) * 0.5;
    for (const sx of [-cx0, 0, cx0]) {
      for (const sz of [czMin, czMax]) {
        const colCyl = new THREE.CylinderGeometry(0.17, 0.21, 3.25, 8);
        colCyl.translate(sx, 2.28, sz);
        walls.push(ensureNonIndexed(colCyl));
        socles.push(boxGeo(0.48, 0.18, 0.48, sx, 0.69, sz));
        socles.push(boxGeo(0.50, 0.16, 0.50, sx, 3.96, sz));
      }
    }
    for (const sx of [-cx0, cx0]) {
      const colCyl = new THREE.CylinderGeometry(0.17, 0.21, 3.25, 8);
      colCyl.translate(sx, 2.28, czMid);
      walls.push(ensureNonIndexed(colCyl));
      socles.push(boxGeo(0.48, 0.18, 0.48, sx, 0.69, czMid));
      socles.push(boxGeo(0.50, 0.16, 0.50, sx, 3.96, czMid));
    }
    // Timber pergola beams spanning courtyard
    wood.push(boxGeo(courtW, 0.16, 0.16, 0, 4.10, czMin));
    wood.push(boxGeo(courtW, 0.16, 0.16, 0, 4.10, czMax));
    // Dramatic twin draped cream/ochre linen shade cloths stretched over aristocratic courtyard
    const sailW = courtW * 0.88;
    const sailD = (czMax - czMin) * 0.44;
    cloths.push(drapedClothGeo(sailW, sailD, 0.26, 0, 4.18, czMin + sailD * 0.58, 0, 0.08));
    cloths.push(drapedClothGeo(sailW, sailD, 0.26, 0, 4.18, czMax - sailD * 0.58, Math.PI, 0.08));
  } else if (shadeStyle === 'courtyard') {
    // Draped linen courtyard shade sail stretched between side wings
    const sailW = Math.max(2.0, courtW * 0.92);
    const sailD = Math.max(1.8, midL * 0.56);
    const sailY = Math.min(hSide, hFront) + 0.25;
    cloths.push(drapedClothGeo(sailW, sailD, 0.22, 0, sailY, courtZCenter - 0.25, 0, 0.06));
    wood.push(boxGeo(sailW + 0.3, 0.11, 0.11, 0, sailY + 0.04, courtZCenter - 0.25 - sailD * 0.48));
    wood.push(boxGeo(sailW + 0.3, 0.11, 0.11, 0, sailY + 0.04, courtZCenter - 0.25 + sailD * 0.48));
  } else if (shadeStyle === 'corner') {
    // Modest partial courtyard linen awning over kitchen/work corner
    const sailW = Math.max(1.8, courtW * 0.65);
    const sailD = Math.max(1.6, midL * 0.45);
    const sailY = hSide + 0.12;
    cloths.push(drapedClothGeo(sailW, sailD, 0.18, -courtW * 0.14, sailY, courtZCenter - midL * 0.16, 0, 0.12));
    wood.push(boxGeo(0.12, sailY - 0.6, 0.12, -courtW * 0.14 + sailW * 0.48, 0.6 + (sailY - 0.6) * 0.5, courtZCenter - midL * 0.16 + sailD * 0.46));
  }

  return {
    socle: mergeGeometries(socles, false),
    wall: mergeGeometries(walls, false),
    roof: mergeGeometries(roofs, false),
    wood: mergeGeometries(wood, false),
    recess: mergeGeometries(recesses, false),
    cloth: cloths.length ? mergeGeometries(cloths, false) : null,
  };
}

/**
 * Self-contained WebGPU TSL Corrugated Terracotta Roof Material.
 * Renders Laconian/Corinthian clay barrel-tile ridges, horizontal tile-overlap shadow bands,
 * per-tile firing jitter, subtle moss/soot weathering, sun-bleaching & crisp roughness/normal bump.
 * Multiplied automatically by InstancedMesh.instanceColor in Three.js r186.1 WebGPU!
 */
function createTerracottaRoofMaterial() {
  const mat = new THREE.MeshStandardNodeMaterial({
    color: 0xffffff,
    roughness: 0.78,
    metalness: 0.0,
  });
  mat.name = 'athens-corrugated-terracotta-tsl';

  const wp = positionWorld;
  const wn = normalWorld;
  const uCoord = uv().x; // meters along eave (across barrel tiles)
  const vCoord = uv().y; // meters up roof slope (along tile courses)

  // Hand-laid slight lateral wobble per row
  const wobble = mx_noise_float(vec3(wp.x.mul(0.55), wp.z.mul(0.55), wp.y.mul(0.3))).mul(0.032);
  const pitch = float(0.34);  // 34 cm barrel-tile column pitch
  const course = float(0.42); // 42 cm tile overlap course length

  const uTile = uCoord.add(wobble).div(pitch);
  const colIdx = floor(uTile);
  const uFrac = fract(uTile); // 0..1 across one channel+cover pair

  // Staggered course offset per column
  const colSeed = fract(sin(colIdx.mul(12.9898)).mul(43758.5453));
  const vTile = vCoord.div(course).add(colSeed.mul(0.18));
  const rowIdx = floor(vTile);
  const vFrac = fract(vTile); // 0..1 up one tile course

  // Barrel-tile sinusoidal ridge profile: convex cover (bright/sun-caught) vs concave channel (shaded/dusty)
  const ridgeWave = cos(uFrac.mul(6.283185)).mul(0.5).add(0.5); // 1 at cover crest, 0 in channel trough
  const coverMask = smoothstep(0.28, 0.72, ridgeWave);

  // Horizontal tile-overlap shadow lip at the lower edge of every course
  const overlapShadow = smoothstep(0.0, 0.20, vFrac);
  const overlapLip = float(0.46).add(overlapShadow.mul(0.54));

  // Per-tile firing variation (darker aged tiles, lighter replaced tiles)
  const tileNoise = mx_noise_float(vec3(colIdx.mul(1.73).add(wp.x.mul(0.04)), rowIdx.mul(2.19).add(wp.z.mul(0.04)), float(3.7))).mul(0.5).add(0.5);
  const tileTone = float(0.72).add(tileNoise.mul(0.46));

  // Macro patchy roof weathering + moss/soot accumulation in channels and near eaves
  const macroWeather = mx_fractal_noise_float(wp.mul(0.14), 3, 2.0, 0.5).mul(0.5).add(0.5);
  const mossNoise = mx_fractal_noise_float(wp.mul(0.65), 2, 2.0, 0.5).mul(0.5).add(0.5);
  const eaveProximity = float(1.0).sub(smoothstep(0.0, 1.8, vCoord));
  const channelMask = float(1.0).sub(coverMask);
  const mossMask = smoothstep(0.50, 0.78, mossNoise).mul(channelMask.mul(0.65).add(0.35)).mul(eaveProximity.mul(0.55).add(0.45));
  const sootMask = smoothstep(0.56, 0.85, macroWeather).mul(0.34);

  // Sloped planes vs ridge cap/soffit modulation
  const isTopSlope = smoothstep(0.35, 0.75, wn.y);
  const isSoffit = smoothstep(-0.2, -0.7, wn.y);

  // Combine neutral-warm multiplier (preserves per-house terracotta instanceColor cleanly!)
  let shade = vec3(1.0, 0.98, 0.95)
    .mul(tileTone)
    .mul(float(0.62).add(coverMask.mul(0.46)))
    .mul(overlapLip)
    .mul(float(0.86).add(macroWeather.mul(0.24)));

  // Subtle sun-bleaching & lime-mortar dust on exposed tile crests
  shade = mix(shade, vec3(1.16, 1.06, 0.94), coverMask.mul(smoothstep(0.45, 0.85, macroWeather)).mul(0.24));
  // Subtle dark olive-brown moss & chimney soot weathering
  shade = mix(shade, vec3(0.42, 0.47, 0.33), mossMask.mul(0.52));
  shade = shade.mul(float(1.0).sub(sootMask));

  // Apply barrel-tile shading primarily on top slopes; darken underside soffits cleanly
  const neutralEdge = vec3(0.88, 0.84, 0.80).mul(float(0.88).add(macroWeather.mul(0.20)));
  let finalCol = mix(neutralEdge, shade, isTopSlope);
  finalCol = mix(finalCol, vec3(0.42, 0.36, 0.31), isSoffit.mul(0.85));

  // Crisp procedural height for WebGPU bumpMap normal perturbation (barrel ridges + course overlap steps)
  const clayGrain = mx_noise_float(wp.mul(8.0)).mul(0.06);
  const tileHeight = ridgeWave.mul(0.68).add(vFrac.mul(0.32)).add(clayGrain).mul(isTopSlope);

  mat.colorNode = finalCol;
  mat.normalNode = bumpMap(tileHeight, float(1.85));
  mat.roughnessNode = clamp(
    float(0.64)
      .add(channelMask.mul(0.20))
      .add(mossMask.mul(0.18))
      .add(float(1.0).sub(overlapShadow).mul(0.14))
      .add(clayGrain.mul(1.2)),
    0.52,
    0.96,
  );
  return mat;
}

/**
 * Self-contained WebGPU TSL Weathered Attic Lime-Plaster Material.
 * Features hand-trowelled stucco grain, broad lime-wash mottling, rising ground dampness/dust
 * near the stone socle (positionLocal.y), crisp under-eave shadow darkening (uv.y),
 * and per-instance Mediterranean tinting via InstancedMesh.instanceColor!
 */
function createAtticPlasterMaterial() {
  const mat = new THREE.MeshStandardNodeMaterial({
    color: 0xffffff,
    roughness: 0.90,
    metalness: 0.0,
  });
  mat.name = 'athens-lime-plaster-tsl';

  const wp = positionWorld;
  const lp = positionLocal;
  const nl = normalLocal;
  const vUv = uv().y;

  // Hand-trowelled lime plaster mottling + fine sand stucco grain + subtle rain streaks
  const nMacro = mx_fractal_noise_float(wp.mul(0.16), 3, 2.0, 0.5).mul(0.5).add(0.5);
  const nMid = mx_fractal_noise_float(wp.mul(0.62), 2, 2.0, 0.5).mul(0.5).add(0.5);
  const nFine = mx_noise_float(wp.mul(5.2)).mul(0.5).add(0.5);
  const streak = mx_noise_float(vec3(wp.x.mul(1.7), wp.y.mul(0.14), wp.z.mul(1.7))).mul(0.5).add(0.5);

  // Neutral warm stucco base (modulated by per-house instanceColor!)
  let col = vec3(1.0, 0.99, 0.96)
    .mul(float(0.84).add(nMacro.mul(0.16)).add(nMid.mul(0.08)).add(nFine.sub(0.5).mul(0.06)));

  // Rising ground dampness & warm Attic dust splash near the stone socle (y = 0.6..2.0m)
  const dampHeight = float(1.75).add(nMid.mul(0.65));
  const dampMask = float(1.0).sub(smoothstep(0.60, dampHeight, lp.y));
  col = mix(col, col.mul(vec3(0.72, 0.67, 0.60)), dampMask.mul(0.72));

  // Under-eave shadow darkening & rain grime streaks on vertical walls
  const isVertical = float(1.0).sub(smoothstep(0.45, 0.75, abs(nl.y)));
  const eaveAO = smoothstep(0.78, 1.0, vUv).mul(isVertical);
  const eaveStreak = smoothstep(0.55, 0.96, vUv).mul(smoothstep(0.45, 0.85, streak)).mul(isVertical);
  col = col.mul(float(1.0).sub(eaveAO.mul(0.28)).sub(eaveStreak.mul(0.12)));

  // Subtle hand-trowelled stucco bump relief
  const stuccoH = nMid.mul(0.55).add(nFine.mul(0.45));

  mat.colorNode = col;
  mat.normalNode = bumpMap(stuccoH, float(0.42));
  mat.roughnessNode = clamp(
    float(0.85).add(dampMask.mul(0.09)).add(nFine.sub(0.5).mul(0.12)),
    0.76,
    0.97,
  );
  return mat;
}

/** Self-contained WebGPU TSL Courtyard Draped Linen Shade-Cloth Material. */
function createCourtyardLinenMaterial() {
  const mat = new THREE.MeshStandardNodeMaterial({
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  mat.name = 'athens-courtyard-linen-tsl';

  const u = uv().x;
  const v = uv().y;
  const wp = positionWorld;

  // Fine woven linen warp/weft grain + sun-aged fabric slub
  const weave = sin(u.mul(140.0)).mul(sin(v.mul(110.0))).mul(0.035);
  const slub = mx_noise_float(wp.mul(2.4)).mul(0.5).add(0.5);

  // Subtle decorative woven Attic stripe border along front & side hems
  const borderV = smoothstep(0.82, 0.85, v).mul(float(1.0).sub(smoothstep(0.90, 0.93, v)));
  const borderU = smoothstep(0.04, 0.07, u).mul(float(1.0).sub(smoothstep(0.10, 0.13, u)))
    .add(smoothstep(0.87, 0.90, u).mul(float(1.0).sub(smoothstep(0.93, 0.96, u))));
  const stripe = clamp(borderV.add(borderU), 0.0, 1.0);

  let col = vec3(1.0, 0.98, 0.94).mul(float(0.90).add(slub.mul(0.14)).add(weave));
  // Subtle warm terracotta/umber woven border band
  col = mix(col, vec3(0.68, 0.44, 0.34), stripe.mul(0.55));

  mat.colorNode = col;
  mat.normalNode = bumpMap(slub.mul(0.5).add(weave.mul(6.0)), float(0.22));
  return mat;
}

/**
 * Build sculpted Classical Attic pediment-capped Kerameikos grave stele geometry (naiskos type)
 * with stepped plinth, flanking anta pilasters, architrave, triangular pediment & 3 acroteria.
 */
function buildPedimentSteleGeo() {
  const parts = [];
  // 2-stepped marble base plinth
  parts.push(boxGeo(1.36, 0.24, 0.62, 0, 0.12, 0));
  parts.push(boxGeo(1.16, 0.22, 0.50, 0, 0.35, 0));
  // Recessed central relief shaft
  parts.push(boxGeo(0.92, 1.72, 0.24, 0, 1.32, -0.02));
  // Flanking naiskos anta pilasters framing the relief niche
  parts.push(boxGeo(0.16, 1.74, 0.34, -0.44, 1.33, 0.02));
  parts.push(boxGeo(0.16, 1.74, 0.34, 0.44, 1.33, 0.02));
  // Projecting architrave & cornice molding
  parts.push(boxGeo(1.18, 0.16, 0.40, 0, 2.26, 0.02));
  parts.push(boxGeo(1.28, 0.10, 0.46, 0, 2.38, 0.02));

  // Triangular pediment cap (width 1.24, height 0.42, depth 0.42)
  const pw = 0.62, ph = 0.42, pd = 0.21, py = 2.43;
  // Front & back tympanum triangles
  parts.push(triGeo([-pw, py, pd], [pw, py, pd], [0, py + ph, pd], [0, 0], [1, 0], [0.5, 1]));
  parts.push(triGeo([pw, py, -pd], [-pw, py, -pd], [0, py + ph, -pd], [0, 0], [1, 0], [0.5, 1]));
  // Left & right raking geison slopes
  parts.push(quadGeo([-pw, py, -pd], [-pw, py, pd], [0, py + ph, pd], [0, py + ph, -pd], [0, 0], [1, 0], [1, 1], [0, 1]));
  parts.push(quadGeo([pw, py, pd], [pw, py, -pd], [0, py + ph, -pd], [0, py + ph, pd], [0, 0], [1, 0], [1, 1], [0, 1]));
  // Central apex & twin corner palmette acroteria
  parts.push(boxGeo(0.18, 0.26, 0.14, 0, py + ph + 0.10, 0.02));
  parts.push(boxGeo(0.14, 0.18, 0.14, -pw + 0.06, py + 0.08, 0.02));
  parts.push(boxGeo(0.14, 0.18, 0.14, pw - 0.06, py + 0.08, 0.02));

  return mergeGeometries(parts, false);
}

/** Build a sculpted marble funerary lekythos (tall Classical Attic grave oil vessel). */
function buildMarbleLekythosGeo() {
  const pts = [
    new THREE.Vector2(0.00, 0.00),
    new THREE.Vector2(0.28, 0.00),
    new THREE.Vector2(0.26, 0.14),
    new THREE.Vector2(0.13, 0.26),
    new THREE.Vector2(0.28, 0.58),
    new THREE.Vector2(0.32, 1.12),
    new THREE.Vector2(0.26, 1.38),
    new THREE.Vector2(0.11, 1.52),
    new THREE.Vector2(0.10, 1.82),
    new THREE.Vector2(0.20, 1.96),
    new THREE.Vector2(0.14, 2.02),
    new THREE.Vector2(0.00, 1.98),
  ];
  const g = new THREE.LatheGeometry(pts, 10);
  return ensureNonIndexed(g);
}

/** Build Outer Kerameikos Demosion Sema (State Cemetery) & Street of the Tombs monuments NW of Dipylon. */
function buildKerameikosTombs() {
  const g = new THREE.Group();
  g.name = 'kerameikos-demosion-sema-tombs';
  const marble = marbleMaterial({ variant: 'pentelic' });
  const poros = marbleMaterial({ variant: 'poros' });
  const rnd = mulberry32(4060399);

  const dromos = ANCIENT_ROADS.find((r) => r.id === 'demosion_sema');
  const sacred = ANCIENT_ROADS.find((r) => r.id === 'sacred_way');
  const spots = [];

  for (const road of [dromos, sacred]) {
    if (!road) continue;
    for (let i = 0; i < road.pts.length - 1; i++) {
      const [x0, z0] = road.pts[i], [x1, z1] = road.pts[i + 1];
      const len = Math.hypot(x1 - x0, z1 - z0);
      const dx = (x1 - x0) / len, dz = (z1 - z0) / len;
      const rx = -dz, rz = dx;
      const steps = Math.floor(len / 13.5);
      for (let k = 0; k < steps; k++) {
        const t = (k + 0.5) / steps;
        const bx = x0 + (x1 - x0) * t, bz = z0 + (z1 - z0) * t;
        if (isInsideThemistocleanWall(bx, bz)) continue;
        for (const side of [-1, 1]) {
          const dist = road.width * 0.5 + 4.8 + rnd() * 14.5;
          spots.push({
            x: bx + rx * dist * side,
            z: bz + rz * dist * side,
            rotY: -Math.atan2(dz, dx) + (side > 0 ? Math.PI : 0),
            tall: rnd() > 0.42,
            hasLekythos: rnd() > 0.35,
          });
        }
      }
    }
  }

  // Stepped ashlar peribolos tomb enclosure with projecting stone coping cap
  const peribolosGeo = mergeGeometries([
    boxGeo(5.8, 1.55, 3.9, 0, 0.55, 0),
    boxGeo(6.15, 0.24, 4.25, 0, 1.44, 0),
  ], false);
  const steleGeo = buildPedimentSteleGeo();
  const lekythosGeo = buildMarbleLekythosGeo();

  const peribIM = new THREE.InstancedMesh(peribolosGeo, poros, spots.length);
  const steleIM = new THREE.InstancedMesh(steleGeo, marble, spots.length);
  const lekythosSpots = spots.filter((s) => s.hasLekythos);
  const lekythosIM = new THREE.InstancedMesh(lekythosGeo, marble, Math.max(1, lekythosSpots.length));
  peribIM.castShadow = true; peribIM.receiveShadow = true;
  steleIM.castShadow = true; steleIM.receiveShadow = true;
  lekythosIM.castShadow = true;

  const dummy = new THREE.Object3D();
  let lIdx = 0;
  spots.forEach((s, idx) => {
    const y = heightAt(s.x, s.z);
    const sx = 0.82 + (idx % 3) * 0.22;
    const sz = 0.82 + (idx % 2) * 0.26;
    dummy.position.set(s.x, y, s.z);
    dummy.rotation.set(0, s.rotY, 0);
    dummy.scale.set(sx, 1, sz);
    dummy.updateMatrix();
    peribIM.setMatrixAt(idx, dummy.matrix);

    const sc = s.tall ? 1.18 : 0.90;
    dummy.position.set(s.x, y + 1.54, s.z);
    dummy.rotation.set(0, s.rotY, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    steleIM.setMatrixAt(idx, dummy.matrix);

    if (s.hasLekythos) {
      const offX = Math.cos(s.rotY) * 1.45;
      const offZ = -Math.sin(s.rotY) * 1.45;
      dummy.position.set(s.x + offX, y + 1.54, s.z + offZ);
      dummy.rotation.set(0, s.rotY + 0.5, 0);
      dummy.scale.set(0.95, 0.95, 0.95);
      dummy.updateMatrix();
      lekythosIM.setMatrixAt(lIdx++, dummy.matrix);
    }
  });
  g.add(peribIM, steleIM, lekythosIM);
  return g;
}

/** Build domed Attic pottery & bronze-casting kilns in the Industrial District and Inner Kerameikos. */
function buildArtisanKilns(kilnSpots) {
  const g = new THREE.Group();
  g.name = 'athens-artisan-kilns';
  if (!kilnSpots.length) return g;
  const brick = marbleMaterial({ variant: 'terracotta' });
  const kilnGeo = mergeGeometries([
    ensureNonIndexed(new THREE.CylinderGeometry(1.15, 1.92, 2.8, 12).translate(0, 1.4, 0)),
    ensureNonIndexed(new THREE.SphereGeometry(1.18, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55).translate(0, 2.75, 0)),
    ensureNonIndexed(new THREE.CylinderGeometry(0.42, 0.65, 1.65, 10).translate(0, 4.15, 0)),
    boxGeo(1.1, 1.25, 1.45, 0, 0.62, 1.65), // stoking tunnel / firebox
  ], false);
  const kilnIM = new THREE.InstancedMesh(kilnGeo, brick, kilnSpots.length);
  kilnIM.castShadow = true;
  kilnIM.receiveShadow = true;

  const dummy = new THREE.Object3D();
  kilnSpots.forEach(([x, z], idx) => {
    const y = heightAt(x, z);
    dummy.position.set(x, y - 0.15, z);
    dummy.rotation.set(0, idx * 0.7, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    kilnIM.setMatrixAt(idx, dummy.matrix);
  });
  g.add(kilnIM);
  return g;
}

export function buildAthensNeighborhoods() {
  const root = new THREE.Group();
  root.name = 'athens-406bce-neighborhoods';
  const rnd = mulberry32(4060431);

  // 4 authentic Classical Attic courtyard house archetypes
  const archetypes = [
    // 0: Standard 1-story Courtyard Oikia (11x12m)
    buildOikiaArchetype({ W: 10.8, L: 11.8, hFront: 3.6, hBack: 4.1, hSide: 3.4, wingDepth: 3.0, shadeStyle: 'corner' }),
    // 1: Dense 2-story Urban Oikia (Kollytos / Kydathenaion / Skambonidai)
    buildOikiaArchetype({ W: 10.4, L: 12.6, hFront: 4.2, hBack: 6.8, hSide: 4.0, wingDepth: 3.1, shadeStyle: 'courtyard' }),
    // 2: Artisan Workshop & Street Shopfront (Industrial District / Kerameikos / Agora fringe)
    buildOikiaArchetype({ W: 9.8, L: 11.2, hFront: 3.8, hBack: 5.2, hSide: 3.5, wingDepth: 2.9, shopAwning: true, shadeStyle: 'corner' }),
    // 3: Wealthy Aristocratic Peristyle House (Melite / Kydathenaion — House of Callias / Agathon style)
    buildOikiaArchetype({ W: 16.5, L: 17.5, hFront: 4.6, hBack: 7.4, hSide: 4.5, wingDepth: 3.6, peristyle: true, shadeStyle: 'peristyle' }),
  ];

  // Deterministic organic city-block parcel planner across the 215-hectare walled city + suburbs
  const placements = [[], [], [], []];
  const cellMap = new Map();
  const cellKey = (cx, cz) => `${cx},${cz}`;

  const isParcelFree = (x, z, radius) => {
    const cx = Math.floor(x / 16), cz = Math.floor(z / 16);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const list = cellMap.get(cellKey(cx + dx, cz + dz));
        if (!list) continue;
        for (const p of list) {
          if (Math.hypot(x - p.x, z - p.z) < radius + p.r) return false;
        }
      }
    }
    return true;
  };
  const reserveParcel = (x, z, r) => {
    const cx = Math.floor(x / 16), cz = Math.floor(z / 16);
    const k = cellKey(cx, cz);
    if (!cellMap.has(k)) cellMap.set(k, []);
    cellMap.get(k).push({ x, z, r });
  };

  const kilnSpots = [];

  // Warm Mediterranean lime-plaster, fired terracotta & courtyard linen palettes
  const wallPalette = [0xf4ebda, 0xecddc4, 0xe6d1b3, 0xf8f1e4, 0xdfc6a3, 0xebd6b7, 0xe8cab2];
  const roofPalette = [0xcc6944, 0xbc5a38, 0xd4764e, 0xb25232, 0xc76e49, 0xba6240];
  const clothPalette = [0xf3e7cf, 0xe7d2a8, 0xdba85a, 0xc97b4b, 0xebe1cc, 0x3b6787, 0xb84c3c];

  // Pass 1: Dense organic walled city inside the Themistoclean Wall (~15m jittered lattice)
  for (let gx = -940; gx <= 720; gx += 15.5) {
    for (let gz = -880; gz <= 670; gz += 15.5) {
      const x = gx + (rnd() - 0.5) * 6.5;
      const z = gz + (rnd() - 0.5) * 6.5;
      if (!isInsideThemistocleanWall(x, z)) continue;
      if (isWater(x, z) || isCivicOrWaterExcluded(x, z, 5.0)) continue;
      if (slopeAt(x, z, 4.0) > 0.25) continue;

      // Keep clear of the Themistoclean Wall inner patrol road (pomerium / peridromos ~12m!)
      const wallDist = distToPolylineWithTangent(x, z, THEMISTOCLEAN_WALL_RING, true).dist;
      if (wallDist < 12.5) continue;

      // Align house organically to the nearest ancient street & avoid paving over roads!
      const roadInfo = queryNearestRoad(x, z);
      if (roadInfo.clearance < 6.8) continue;

      const deme = classifyDeme(x, z);
      // Natural tiny urban courtyards / pocket plazas (~14% open space)
      if (rnd() < 0.14) continue;

      let archIdx = 0;
      let footprintR = 7.4;
      if (deme === 'industrial_district' || deme === 'inner_kerameikos') {
        archIdx = rnd() < 0.62 ? 2 : 0;
        if (rnd() < 0.07 && kilnSpots.length < 48) {
          kilnSpots.push([x, z]);
          reserveParcel(x, z, 5.0);
          continue;
        }
      } else if (deme === 'melite_koile') {
        archIdx = rnd() < 0.18 ? 3 : rnd() < 0.55 ? 1 : 0;
      } else if (deme === 'kydathenaion' || deme === 'kollytos') {
        archIdx = rnd() < 0.10 ? 3 : rnd() < 0.55 ? 1 : rnd() < 0.80 ? 2 : 0;
      } else {
        archIdx = rnd() < 0.45 ? 1 : rnd() < 0.72 ? 2 : 0;
      }
      if (archIdx === 3) footprintR = 10.6;
      // Guarantee aristocratic peristyle & standard houses stay well inside the Themistoclean Wall & gate towers
      if (wallDist < (archIdx === 3 ? 21.5 : 15.5)) continue;

      if (!isParcelFree(x, z, footprintR)) continue;
      reserveParcel(x, z, footprintR);

      // Orient house front (+Z) parallel/perpendicular to nearest ancient street tangent!
      const roadAngle = -Math.atan2(roadInfo.tz, roadInfo.tx);
      const rotY = roadAngle + (Math.floor(rnd() * 4) * Math.PI) / 2 + (rnd() - 0.5) * 0.14;
      const scaleXZ = 0.86 + rnd() * 0.26;
      const scaleY = 0.88 + rnd() * 0.24;

      placements[archIdx].push({
        x, y: heightAt(x, z), z, rotY, scaleXZ, scaleY,
        wallHex: wallPalette[Math.floor(rnd() * wallPalette.length)],
        roofHex: roofPalette[Math.floor(rnd() * roofPalette.length)],
        clothHex: clothPalette[Math.floor(rnd() * clothPalette.length)],
      });
    }
  }

  // Pass 2: Suburban Attic farmsteads & olive-press villas outside the walls (Lyceum, Ilissos, Academy)
  for (let i = 0; i < 180; i++) {
    const ang = rnd() * Math.PI * 2;
    const rad = 820 + rnd() * 520;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    if (isInsideThemistocleanWall(x, z) || isWater(x, z) || isCivicOrWaterExcluded(x, z, 12.0)) continue;
    if (slopeAt(x, z, 5.0) > 0.16) continue;
    if (queryNearestRoad(x, z).clearance < 10.0) continue;
    if (!isParcelFree(x, z, 16.0)) continue;
    reserveParcel(x, z, 16.0);
    placements[0].push({
      x, y: heightAt(x, z), z, rotY: rnd() * Math.PI * 2,
      scaleXZ: 0.95 + rnd() * 0.35, scaleY: 0.9 + rnd() * 0.2,
      wallHex: 0xf4ece0, roofHex: 0xc46742, clothHex: 0xefe3ca,
    });
  }

  // Self-contained procedural WebGPU TSL materials
  const socleMat = marbleMaterial({ variant: 'limestone' });
  const plasterMat = createAtticPlasterMaterial();
  const roofMat = createTerracottaRoofMaterial();
  const woodMat = marbleMaterial({ variant: 'timber' });
  const recessMat = new THREE.MeshStandardNodeMaterial({ color: 0x16110e, roughness: 0.96, metalness: 0.0 });
  const clothMat = createCourtyardLinenMaterial();

  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  let totalHouses = 0;

  archetypes.forEach((arch, idx) => {
    const list = placements[idx];
    if (!list.length) return;
    totalHouses += list.length;

    const socleIM = new THREE.InstancedMesh(arch.socle, socleMat, list.length);
    const wallIM = new THREE.InstancedMesh(arch.wall, plasterMat, list.length);
    const roofIM = new THREE.InstancedMesh(arch.roof, roofMat, list.length);
    const woodIM = new THREE.InstancedMesh(arch.wood, woodMat, list.length);
    const recessIM = new THREE.InstancedMesh(arch.recess, recessMat, list.length);
    const clothIM = arch.cloth ? new THREE.InstancedMesh(arch.cloth, clothMat, list.length) : null;

    wallIM.castShadow = true; wallIM.receiveShadow = true;
    roofIM.castShadow = true; roofIM.receiveShadow = true;
    socleIM.receiveShadow = true;
    if (clothIM) { clothIM.castShadow = false; clothIM.receiveShadow = true; }

    list.forEach((p, i) => {
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, p.rotY, 0);
      dummy.scale.set(p.scaleXZ, p.scaleY, p.scaleXZ);
      dummy.updateMatrix();
      socleIM.setMatrixAt(i, dummy.matrix);
      wallIM.setMatrixAt(i, dummy.matrix);
      roofIM.setMatrixAt(i, dummy.matrix);
      woodIM.setMatrixAt(i, dummy.matrix);
      recessIM.setMatrixAt(i, dummy.matrix);
      if (clothIM) clothIM.setMatrixAt(i, dummy.matrix);

      col.setHex(p.wallHex);
      wallIM.setColorAt(i, col);
      col.setHex(p.roofHex);
      roofIM.setColorAt(i, col);
      if (clothIM) {
        col.setHex(p.clothHex);
        clothIM.setColorAt(i, col);
      }
    });
    wallIM.instanceColor.needsUpdate = true;
    roofIM.instanceColor.needsUpdate = true;
    if (clothIM) clothIM.instanceColor.needsUpdate = true;

    root.add(socleIM, wallIM, roofIM, woodIM, recessIM);
    if (clothIM) root.add(clothIM);
  });

  root.add(buildArtisanKilns(kilnSpots));
  root.add(buildKerameikosTombs());

  console.log(`[city] built ${totalHouses} Classical Attic courtyard houses, ${kilnSpots.length} kilns, & Kerameikos tombs.`);
  return { group: root, houseCount: totalHouses };
}
