// City-Planner Procedural Classical Athenian Neighborhoods (~3,400+ Courtyard Oikiai,
// Artisan Workshops, Aristocratic Peristyles, Kilns, Kerameikos Tombs & Suburban Farms).
// Grounded on Rodney S. Young's Industrial District excavations (Houses C & D) and
// Chiara Piccoli's Classical Greek domestic shape grammars; rendered via WebGPU InstancedMesh + TSL.
import * as THREE from 'three/webgpu';
import {
  color, vec2, vec3, float, uv, positionLocal, positionWorld, normalLocal, normalWorld, normalWorldGeometry,
  cameraViewMatrix, transformNormalByViewMatrix, texture, normalMap,
  mix, smoothstep, clamp, abs, fract, floor, cos, sin, bumpMap,
  mx_noise_float, mx_fractal_noise_float,
} from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { marbleMaterial } from '../materials/marble.js';
import { getPbrSet, sampleTriplanarPbr, perturbWorldNormal } from '../materials/pbr_textures.js';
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

  // Lean projecting timber rafters (2 beams per wing -> cuts 36 tris/wing across 7,000 houses!)
  const wParts = [
    boxGeo(w + overhang * 1.85, 0.11, 0.13, 0, yEave - 0.05, -hl * 0.55),
    boxGeo(w + overhang * 1.85, 0.11, 0.13, 0, yEave - 0.05, hl * 0.55),
  ];
  wood.push(placeGeo(mergeGeometries(wParts, false), x, y, z, rotY));
}

/**
 * Emit a 4-sloped Classical Mediterranean hip roof with meter-accurate UVs,
 * terracotta ridge & hip-ridge caps, and projecting timber eave purlins.
 */
function addDetailedHipRoof(roofs, wood, { w, len, ridgeH, x, y, z, rotY = 0, overhang = 0.40 }) {
  const hw = w * 0.5;
  const hl = len * 0.5;
  const ex = hw + overhang;
  const ez = hl + overhang;
  const ridgeHalf = Math.max(0.25, ez - ex * 0.85);
  const slopeRatio = ridgeH / Math.max(hw, 0.1);
  const yEave = -overhang * slopeRatio;
  const yRidge = ridgeH;
  const thick = 0.14;
  const slopeLen = Math.hypot(ex, yRidge - yEave);
  const endSlopeLen = Math.hypot(ez - ridgeHalf, yRidge - yEave);
  const fullLen = ez * 2;
  const fullW = ex * 2;
  const ridgeLen = ridgeHalf * 2;

  const rParts = [];
  // +X trapezoidal slope
  rParts.push(quadGeo(
    [ex, yEave + thick, ez], [ex, yEave + thick, -ez], [0, yRidge + thick, -ridgeHalf], [0, yRidge + thick, ridgeHalf],
    [0, 0], [fullLen, 0], [fullLen - (ez - ridgeHalf), slopeLen], [ez - ridgeHalf, slopeLen],
  ));
  // -X trapezoidal slope
  rParts.push(quadGeo(
    [-ex, yEave + thick, -ez], [-ex, yEave + thick, ez], [0, yRidge + thick, ridgeHalf], [0, yRidge + thick, -ridgeHalf],
    [0, 0], [fullLen, 0], [fullLen - (ez - ridgeHalf), slopeLen], [ez - ridgeHalf, slopeLen],
  ));
  // +Z triangular hip end
  rParts.push(triGeo(
    [-ex, yEave + thick, ez], [ex, yEave + thick, ez], [0, yRidge + thick, ridgeHalf],
    [0, 0], [fullW, 0], [hw + overhang, endSlopeLen],
  ));
  // -Z triangular hip end
  rParts.push(triGeo(
    [ex, yEave + thick, -ez], [-ex, yEave + thick, -ez], [0, yRidge + thick, -ridgeHalf],
    [0, 0], [fullW, 0], [hw + overhang, endSlopeLen],
  ));
  // Eave fascia rim around all 4 sides
  rParts.push(quadGeo([ex, yEave, ez], [ex, yEave, -ez], [ex, yEave + thick, -ez], [ex, yEave + thick, ez], [0, 0], [fullLen, 0], [fullLen, 0.14], [0, 0.14]));
  rParts.push(quadGeo([-ex, yEave, -ez], [-ex, yEave, ez], [-ex, yEave + thick, ez], [-ex, yEave + thick, -ez], [0, 0], [fullLen, 0], [fullLen, 0.14], [0, 0.14]));
  rParts.push(quadGeo([-ex, yEave, ez], [ex, yEave, ez], [ex, yEave + thick, ez], [-ex, yEave + thick, ez], [0, 0], [fullW, 0], [fullW, 0.14], [0, 0.14]));
  rParts.push(quadGeo([ex, yEave, -ez], [-ex, yEave, -ez], [-ex, yEave + thick, -ez], [ex, yEave + thick, -ez], [0, 0], [fullW, 0], [fullW, 0.14], [0, 0.14]));
  // Terracotta ridge cap beam
  rParts.push(boxGeo(0.30, 0.16, ridgeLen + 0.16, 0, yRidge + thick + 0.05, 0));

  roofs.push(placeGeo(mergeGeometries(rParts, false), x, y, z, rotY));

  // Timber eave beams on all 4 sides
  const wParts = [
    boxGeo(0.14, 0.13, fullLen - 0.12, hw + overhang * 0.5, yEave - 0.03, 0),
    boxGeo(0.14, 0.13, fullLen - 0.12, -(hw + overhang * 0.5), yEave - 0.03, 0),
    boxGeo(fullW - 0.12, 0.13, 0.14, 0, yEave - 0.03, hl + overhang * 0.5),
    boxGeo(fullW - 0.12, 0.13, 0.14, 0, yEave - 0.03, -(hl + overhang * 0.5)),
  ];
  wood.push(placeGeo(mergeGeometries(wParts, false), x, y, z, rotY));
}

/**
 * Emit a single-slope lean-to / pastas shed roof (meter-accurate UVs) sloping toward +Z.
 */
function addShedRoof(roofs, wood, { w, d, dropH = 0.72, x, y, z, rotY = 0, overhang = 0.34 }) {
  const hw = w * 0.5 + 0.16;
  const hd = d * 0.5;
  const zBack = -hd;
  const zFront = hd + overhang;
  const yBack = dropH;
  const yFront = -overhang * (dropH / Math.max(d, 0.5));
  const thick = 0.12;
  const slopeLen = Math.hypot(zFront - zBack, yBack - yFront);
  const fullW = hw * 2;

  const rParts = [
    quadGeo(
      [-hw, yFront + thick, zFront], [hw, yFront + thick, zFront], [hw, yBack + thick, zBack], [-hw, yBack + thick, zBack],
      [0, 0], [fullW, 0], [fullW, slopeLen], [0, slopeLen],
    ),
    quadGeo(
      [-hw, yFront, zFront], [hw, yFront, zFront], [hw, yFront + thick, zFront], [-hw, yFront + thick, zFront],
      [0, 0], [fullW, 0], [fullW, 0.12], [0, 0.12],
    ),
  ];
  roofs.push(placeGeo(mergeGeometries(rParts, false), x, y, z, rotY));

  const wParts = [
    boxGeo(fullW - 0.08, 0.12, 0.12, 0, yFront - 0.05, zFront - 0.12),
    boxGeo(0.11, 0.11, zFront - zBack, -hw * 0.72, (yFront + yBack) * 0.5 - 0.05, (zFront + zBack) * 0.5),
    boxGeo(0.11, 0.11, zFront - zBack, hw * 0.72, (yFront + yBack) * 0.5 - 0.05, (zFront + zBack) * 0.5),
  ];
  wood.push(placeGeo(mergeGeometries(wParts, false), x, y, z, rotY));
}

/**
 * Add an overhanging wooden second-story balcony + angled corbel brackets + balustrade + optional pergola beams.
 */
function addWoodenBalcony(wood, cloths, { w = 3.6, d = 1.25, x = 0, y = 3.8, z = 0, dirZ = 1, pergola = false }) {
  const s = dirZ;
  const zMid = z + s * (d * 0.5);
  const zEdge = z + s * d;
  // Planked timber deck + 2 angled timber corbel brackets + crisp balustrade (lean triangle budget)
  wood.push(boxGeo(w, 0.14, d, x, y, zMid));
  for (const bx of [-w * 0.36, w * 0.36]) {
    wood.push(boxGeo(0.14, 0.14, d * 1.12, x + bx, y - 0.44, z + s * (d * 0.44), s * 0.62));
  }
  const railH = 0.96;
  wood.push(boxGeo(w + 0.08, 0.12, 0.10, x, y + railH, zEdge - s * 0.06));
  for (const bx of [-w * 0.46, 0, w * 0.46]) {
    wood.push(boxGeo(0.09, railH, 0.09, x + bx, y + railH * 0.5, zEdge - s * 0.06));
  }
  if (pergola) {
    const pH = 2.25;
    for (const sx of [-1, 1]) {
      wood.push(boxGeo(0.11, pH, 0.11, x + sx * (w * 0.46), y + pH * 0.5, zEdge - s * 0.06));
    }
    wood.push(boxGeo(w + 0.24, 0.11, 0.11, x, y + pH, zEdge - s * 0.06));
    if (cloths) {
      cloths.push(drapedClothGeo(w * 0.94, d + 0.15, 0.10, x, y + pH + 0.12, zMid, s < 0 ? Math.PI : 0, 0.12));
    }
  }
}

/** Add a terracotta clay chimney pot / kitchen flue rising through a roof slope (lean 24-tri geometry). */
function addClayChimneyPot(roofs, x, y, z) {
  roofs.push(boxGeo(0.32, 0.88, 0.32, x, y + 0.44, z));
  roofs.push(boxGeo(0.46, 0.14, 0.46, x, y + 0.94, z));
}

/** Add an external stepped stone staircase climbing from y0 to y1 along Z (lean 4-step flight). */
function addExternalStoneStaircase(socles, walls, { x, y0 = 0.65, y1 = 3.55, zStart, dirZ = 1, w = 1.05 }) {
  const steps = 4;
  const totalH = y1 - y0;
  const run = 2.7;
  const stepD = run / steps;
  for (let i = 0; i < steps; i++) {
    const sh = ((i + 1) / steps) * totalH;
    const sz = zStart + dirZ * ((i + 0.5) * stepD);
    socles.push(boxGeo(w, sh, stepD + 0.04, x, y0 + sh * 0.5, sz));
  }
  walls.push(boxGeo(0.20, totalH * 0.55 + 0.72, run, x + w * 0.5 + 0.08, y0 + totalH * 0.42, zStart + dirZ * (run * 0.5)));
}

/** Add a projecting pitched terracotta tiled doorway/shop awning on angled timber struts. */
function addTerracottaAwning(roofs, wood, { w = 2.4, d = 1.15, x = 0, y = 3.25, z = 0, dirZ = 1 }) {
  const s = dirZ;
  addShedRoof(roofs, wood, {
    w, d, dropH: 0.42,
    x, y, z: z + s * (d * 0.5),
    rotY: s > 0 ? 0 : Math.PI,
    overhang: 0.18,
  });
  for (const sx of [-1, 1]) {
    wood.push(boxGeo(0.10, 0.10, d * 1.1, x + sx * (w * 0.42), y - 0.36, z + s * (d * 0.45), s * 0.68));
  }
}

/**
 * Gently sagging catenary linen shade cloth stretched over an open courtyard or shopfront.
 */
function drapedClothGeo(w, d, sag, x, y, z, rotY = 0, slopeZ = 0) {
  const nx = 2, nz = 2;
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

/** Emit a single outward-facing Z-aligned quad (2 triangles instead of a 12-tri box!). */
function faceQuadZ(x, y, z, w, h, dirZ) {
  const hw = w * 0.5, hh = h * 0.5;
  if (dirZ > 0) {
    return quadGeo([x - hw, y - hh, z], [x + hw, y - hh, z], [x + hw, y + hh, z], [x - hw, y + hh, z], [0, 0], [1, 0], [1, 1], [0, 1]);
  }
  return quadGeo([x + hw, y - hh, z], [x - hw, y - hh, z], [x - hw, y + hh, z], [x + hw, y + hh, z], [0, 0], [1, 0], [1, 1], [0, 1]);
}

/** Emit a single outward-facing X-aligned quad (2 triangles instead of a 12-tri box!). */
function faceQuadX(x, y, z, w, h, dirX) {
  const hw = w * 0.5, hh = h * 0.5;
  if (dirX > 0) {
    return quadGeo([x, y - hh, z + hw], [x, y - hh, z - hw], [x, y + hh, z - hw], [x, y + hh, z + hw], [0, 0], [1, 0], [1, 1], [0, 1]);
  }
  return quadGeo([x, y - hh, z - hw], [x, y - hh, z + hw], [x, y + hh, z + hw], [x, y + hh, z - hw], [0, 0], [1, 0], [1, 1], [0, 1]);
}

/** Add a recessed dark door alcove with stone lintel & recessed timber door leaf (lean 16-tri geometry). */
function addRecessedDoor(socles, wood, recesses, x, yFloor, zFace, dirZ = 1, w = 1.48, h = 2.38) {
  const s = dirZ;
  recesses.push(faceQuadZ(x, yFloor + h * 0.5, zFace + s * 0.04, w, h, s));
  wood.push(faceQuadZ(x, yFloor + h * 0.5 - 0.02, zFace + s * 0.065, w - 0.20, h - 0.14, s));
  socles.push(boxGeo(w + 0.44, 0.26, 0.26, x, yFloor + h + 0.13, zFace + s * 0.09));
}

/** Add a recessed dark shuttered window with stone lintel & wooden shutters (lean 18-tri geometry vs 60!). */
function addShutteredWindow(socles, wood, recesses, x, yCenter, zFace, dirZ = 1, w = 0.96, h = 1.08, openShutters = true) {
  const s = dirZ;
  recesses.push(faceQuadZ(x, yCenter, zFace + s * 0.04, w, h, s));
  socles.push(boxGeo(w + 0.30, 0.18, 0.22, x, yCenter + h * 0.5 + 0.09, zFace + s * 0.08));
  if (openShutters) {
    wood.push(faceQuadZ(x - w * 0.5 - w * 0.24, yCenter, zFace + s * 0.065, w * 0.44, h - 0.04, s));
    wood.push(faceQuadZ(x + w * 0.5 + w * 0.24, yCenter, zFace + s * 0.065, w * 0.44, h - 0.04, s));
  } else {
    wood.push(faceQuadZ(x, yCenter, zFace + s * 0.065, w - 0.08, h - 0.08, s));
  }
}

/** Add a shuttered window on a side wall (+X or -X face, lean 18-tri geometry). */
function addSideWindow(socles, wood, recesses, xFace, yCenter, z, dirX = 1, w = 0.90, h = 1.02) {
  const s = dirX;
  recesses.push(faceQuadX(xFace + s * 0.04, yCenter, z, w, h, s));
  socles.push(boxGeo(0.22, 0.18, w + 0.26, xFace + s * 0.08, yCenter + h * 0.5 + 0.09, z));
  wood.push(faceQuadX(xFace + s * 0.065, yCenter, z - w * 0.72, w * 0.44, h - 0.04, s));
  wood.push(faceQuadX(xFace + s * 0.065, yCenter, z + w * 0.72, w * 0.44, h - 0.04, s));
}

/**
 * Build a multi-part Classical Athenian Courtyard House (Oikia) archetype with:
 *   - deep stone foundation socle (seats cleanly on Melite/Koile hills) + carved lintels & sills
 *   - four plastered mudbrick wings + gable tympana around a genuine unroofed central courtyard
 *   - overhanging corrugated terracotta tiled roofs with ridge caps & timber rafter tails
 *   - recessed dark doors & shuttered windows on street and courtyard facades
 *   - draped cream/ochre linen shade cloths stretched across courtyards & artisan shopfronts
 */
function buildOikiaArchetype({
  W, L, hFront, hBack, hSide, wingDepth = 3.2,
  shopAwning = false, peristyle = false, shadeStyle = 'corner',
  hipBack = false, hipFront = false,
  balcony = false, balconyPergola = false, streetBalcony = false,
  terraceFront = false, openSideWing = false,
  extStair = false, terracottaAwning = false, chimney = true,
}) {
  const walls = [];
  const roofs = [];
  const wood = [];
  const socles = [];
  const recesses = [];
  const cloths = [];

  // Deep fieldstone socle extending 6.5m underground for steep 0.36 sloped hills + 0.65m above grade
  // Plus a projecting dressed stone coping band at the wall-base transition
  socles.push(boxGeo(W + 0.42, 7.15, L + 0.42, 0, -2.92, 0));
  socles.push(boxGeo(W + 0.56, 0.22, L + 0.56, 0, 0.58, 0));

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
  if (hipBack) {
    addDetailedHipRoof(roofs, wood, {
      w: dB, len: W, ridgeH: Math.min(1.75, dB * 0.34),
      x: 0, y: 0.6 + hBack, z: backZ, rotY: Math.PI / 2, overhang: 0.44,
    });
  } else {
    addDetailedGableRoof(walls, roofs, wood, {
      w: dB, len: W, ridgeH: Math.min(1.65, dB * 0.30),
      x: 0, y: 0.6 + hBack, z: backZ, rotY: Math.PI / 2, overhang: 0.44,
    });
  }

  // Front street wing (+Z: doorway, shopfront, vestibule or flat sun-terrace)
  const frontZ = L * 0.5 - dF * 0.5;
  walls.push(boxGeo(W, hFront, dF, 0, 0.6 + hFront * 0.5, frontZ));
  if (terraceFront) {
    // Flat roof sun-terrace with low plastered parapet wall, stone coping & overhead wooden pergola
    const ty = 0.6 + hFront;
    const pH = 0.88;
    walls.push(boxGeo(W, pH, 0.28, 0, ty + pH * 0.5, L * 0.5 - 0.14));
    walls.push(boxGeo(0.28, pH, dF, -W * 0.5 + 0.14, ty + pH * 0.5, frontZ));
    walls.push(boxGeo(0.28, pH, dF, W * 0.5 - 0.14, ty + pH * 0.5, frontZ));
    socles.push(boxGeo(W + 0.16, 0.14, 0.40, 0, ty + pH + 0.06, L * 0.5 - 0.14));
    // Timber pergola framing the sun terrace
    const pergH = 2.35;
    for (const px of [-W * 0.38, 0, W * 0.38]) {
      wood.push(boxGeo(0.13, pergH, 0.13, px, ty + pergH * 0.5, frontZ + dF * 0.34));
      wood.push(boxGeo(0.13, pergH, 0.13, px, ty + pergH * 0.5, frontZ - dF * 0.34));
      wood.push(boxGeo(0.11, 0.11, dF + 0.3, px, ty + pergH + 0.08, frontZ));
    }
    wood.push(boxGeo(W * 0.88, 0.12, 0.12, 0, ty + pergH, frontZ + dF * 0.34));
    wood.push(boxGeo(W * 0.88, 0.12, 0.12, 0, ty + pergH, frontZ - dF * 0.34));
    cloths.push(drapedClothGeo(W * 0.80, dF * 0.86, 0.16, 0, ty + pergH + 0.14, frontZ, 0, 0.05));
  } else if (hipFront) {
    addDetailedHipRoof(roofs, wood, {
      w: dF, len: W, ridgeH: Math.min(1.42, dF * 0.30),
      x: 0, y: 0.6 + hFront, z: frontZ, rotY: Math.PI / 2, overhang: 0.38,
    });
  } else {
    addDetailedGableRoof(walls, roofs, wood, {
      w: dF, len: W, ridgeH: Math.min(1.35, dF * 0.28),
      x: 0, y: 0.6 + hFront, z: frontZ, rotY: Math.PI / 2, overhang: 0.38,
    });
  }

  // Left & right side wings enclosing courtyard (or L-shaped enclosed plastered courtyard wall on one side!)
  for (const side of [-1, 1]) {
    if (openSideWing && side === 1) {
      // Enclosed plastered inner courtyard garden wall with terracotta coping ridge & wooden side gate
      const wx = W * 0.5 - 0.24;
      const wallH = 2.45;
      walls.push(boxGeo(0.46, wallH, midL + 0.2, wx, 0.6 + wallH * 0.5, courtZCenter));
      roofs.push(boxGeo(0.68, 0.20, midL + 0.32, wx, 0.6 + wallH + 0.10, courtZCenter));
      // Recessed wooden courtyard garden door on the courtyard wall
      recesses.push(boxGeo(0.10, 1.95, 1.25, wx + 0.22, 0.6 + 0.98, courtZCenter));
      wood.push(boxGeo(0.08, 1.88, 1.15, wx + 0.25, 0.6 + 0.96, courtZCenter));
    } else {
      const sx = side * (W * 0.5 - dS * 0.5);
      walls.push(boxGeo(dS, hSide, midL + 0.3, sx, 0.6 + hSide * 0.5, courtZCenter));
      // Use lean-to shed roof sloping into courtyard on one side for organic Mediterranean roofline variation
      if (!peristyle && side === -1 && hSide < 4.2) {
        addShedRoof(roofs, wood, {
          w: midL + 0.2, d: dS, dropH: Math.min(0.95, dS * 0.32),
          x: sx, y: 0.6 + hSide, z: courtZCenter, rotY: Math.PI / 2, overhang: 0.32,
        });
      } else {
        addDetailedGableRoof(walls, roofs, wood, {
          w: dS, len: midL + 0.2, ridgeH: Math.min(1.15, dS * 0.28),
          x: sx, y: 0.6 + hSide, z: courtZCenter, rotY: 0, overhang: 0.34,
        });
      }
    }
  }

  // Clay kitchen chimney pot emerging from back or side wing roof
  if (chimney) {
    addClayChimneyPot(roofs, -W * 0.28, 0.6 + hBack + 0.65, backZ - dB * 0.12);
    if (peristyle) {
      addClayChimneyPot(roofs, W * 0.30, 0.6 + hBack + 0.65, backZ + dB * 0.08);
    }
  }

  // Overhanging wooden second-story balcony overlooking courtyard (or street!)
  if (balcony && hBack > 5.0) {
    addWoodenBalcony(wood, cloths, {
      w: Math.min(courtW * 0.86, 4.8), d: 1.28,
      x: 0, y: 0.6 + hBack * 0.52, z: courtBackZ, dirZ: 1,
      pergola: balconyPergola,
    });
  }
  if (streetBalcony && hFront > 4.2) {
    addWoodenBalcony(wood, cloths, {
      w: Math.min(W * 0.48, 4.2), d: 1.15,
      x: W * 0.14, y: 0.6 + hFront * 0.52, z: L * 0.5, dirZ: 1,
      pergola: false,
    });
  }

  // External stepped stone staircase climbing from courtyard to upper floor / terrace
  if (extStair) {
    const stairX = openSideWing ? (W * 0.5 - 1.15) : (courtW * 0.5 - 0.68);
    addExternalStoneStaircase(socles, walls, {
      x: stairX, y0: 0.65, y1: Math.min(hBack * 0.52 + 0.6, 3.85),
      zStart: courtFrontZ - 0.25, dirZ: -1, w: 1.05,
    });
  }

  // Projecting pitched terracotta tiled doorway/shop awning
  if (terracottaAwning) {
    addTerracottaAwning(roofs, wood, {
      w: 2.55, d: 1.18, x: -W * 0.20, y: 3.35, z: L * 0.5, dirZ: 1,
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
 * Photographic 2K Poly Haven PBR Terracotta Roof Material (`clay_roof_tiles_02`).
 * Uses meter-accurate roof UVs so barrel-tile courses align with every gable, hip & shed eave,
 * combined with per-house kiln tint variation (`InstancedMesh.instanceColor`), photographic
 * normal & ARM maps, subtle moss/soot weathering, and sun-baked roughness variation.
 */
function createTerracottaRoofMaterial() {
  const roofPbr = getPbrSet('clay_roof_tiles_02');
  const mat = new THREE.MeshStandardNodeMaterial({
    color: 0xffffff,
    roughness: 0.78,
    metalness: 0.0,
  });
  mat.name = 'athens-corrugated-terracotta-pbr';

  const wp = positionWorld;
  const wn = normalWorld;
  // Meter-accurate UV scaled to ~2.4m per 2K tile repeat (~32 cm barrel-tile pitch)
  const tileUV = uv().mul(vec2(0.42, 0.42));

  const pbrDiff = texture(roofPbr.map, tileUV).rgb;
  const pbrArm = texture(roofPbr.armMap, tileUV).rgb; // R=AO, G=Roughness

  // Macro patchy roof weathering + eave moss/soot accumulation
  const macroWeather = mx_fractal_noise_float(wp.mul(0.12), 3, 2.0, 0.5).mul(0.5).add(0.5);
  const mossNoise = mx_fractal_noise_float(wp.mul(0.58), 2, 2.0, 0.5).mul(0.5).add(0.5);
  const eaveProximity = float(1.0).sub(smoothstep(0.0, 1.8, uv().y));
  const mossMask = smoothstep(0.56, 0.82, mossNoise).mul(eaveProximity.mul(0.55).add(0.45));
  const sootMask = smoothstep(0.62, 0.88, macroWeather).mul(0.24);

  const isTopSlope = smoothstep(0.32, 0.72, wn.y);
  const isSoffit = smoothstep(-0.2, -0.7, wn.y);

  // Lift photographic clay slightly so per-instance warm kiln tint keeps luminous sunlit terracotta
  let shade = pbrDiff.mul(float(1.16))
    .mul(float(0.76).add(pbrArm.r.mul(0.28)))
    .mul(float(0.88).add(macroWeather.mul(0.22)));

  // Subtle Mediterranean lichen/moss near eaves & chimney soot
  shade = mix(shade, vec3(0.32, 0.36, 0.24), mossMask.mul(0.38));
  shade = shade.mul(float(1.0).sub(sootMask));

  const edgeCol = pbrDiff.mul(float(0.92)).mul(float(0.88).add(macroWeather.mul(0.18)));
  let finalCol = mix(edgeCol, shade, isTopSlope);
  finalCol = mix(finalCol, vec3(0.38, 0.31, 0.26), isSoffit.mul(0.85));

  mat.colorNode = finalCol;
  mat.normalNode = normalMap(texture(roofPbr.normalMap, tileUV), vec2(1.45, 1.45));
  mat.roughnessNode = clamp(
    pbrArm.g.mul(0.92).add(mossMask.mul(0.16)).add(float(0.06)),
    0.50,
    0.96,
  );
  return mat;
}

/**
 * Photographic 2K Poly Haven PBR Weathered Attic Lime-Plaster Material (`clay_plaster` + `damaged_plaster`).
 * World-space triplanar sampling guarantees zero UV stretching on any wall/gable size,
 * with rising ground-dust darkening near the stone socle, under-eave shadow AO, and per-house tinting!
 */
function createAtticPlasterMaterial() {
  const clayPbr = getPbrSet('clay_plaster');
  const dmgPbr = getPbrSet('damaged_plaster');
  const mat = new THREE.MeshStandardNodeMaterial({
    color: 0xffffff,
    roughness: 0.90,
    metalness: 0.0,
  });
  mat.name = 'athens-lime-plaster-pbr';

  const wp = positionWorld;
  const lp = positionLocal;
  const nl = normalLocal;
  const nW = normalWorldGeometry;
  const vUv = uv().y;

  const baseSample = sampleTriplanarPbr(clayPbr, wp, nW, 0.26, 0.65);
  const dmgSample = sampleTriplanarPbr(dmgPbr, wp, nW, 0.30, 0.80);

  // Macro lime-wash mottling + exposed damaged-plaster patches near base & weather streaks
  const nMacro = mx_fractal_noise_float(wp.mul(0.14), 3, 2.0, 0.5).mul(0.5).add(0.5);
  const nMid = mx_fractal_noise_float(wp.mul(0.52), 2, 2.0, 0.5).mul(0.5).add(0.5);
  const streak = mx_noise_float(vec3(wp.x.mul(1.6), wp.y.mul(0.14), wp.z.mul(1.6))).mul(0.5).add(0.5);

  // Rising ground dampness & Attic dust splash near the stone socle (y = 0.6..2.1m)
  const dampHeight = float(1.85).add(nMid.mul(0.65));
  const dampMask = float(1.0).sub(smoothstep(0.60, dampHeight, lp.y));
  const dmgMask = clamp(smoothstep(0.56, 0.80, nMacro).mul(0.55).add(dampMask.mul(0.42)), 0.0, 0.78);

  // Lift photographic clay plaster into luminous warm Attic lime-wash ivory/cream/ochre
  const rawPlaster = mix(baseSample.diff, dmgSample.diff, dmgMask);
  let col = mix(vec3(0.90, 0.85, 0.76), rawPlaster.mul(float(1.92)), float(0.68));
  const ao = mix(baseSample.ao, dmgSample.ao, dmgMask);
  col = col.mul(float(0.84).add(ao.mul(0.20))).mul(float(0.92).add(nMacro.mul(0.14)));

  // Warm Attic ground-dust & rising damp darkening at wall base
  col = mix(col, col.mul(vec3(0.76, 0.70, 0.62)), dampMask.mul(0.55));

  // Crisp under-eave shadow AO & subtle rain streaks on vertical faces
  const isVertical = float(1.0).sub(smoothstep(0.45, 0.75, abs(nl.y)));
  const eaveAO = smoothstep(0.76, 1.0, vUv).mul(isVertical);
  const eaveStreak = smoothstep(0.55, 0.96, vUv).mul(smoothstep(0.46, 0.86, streak)).mul(isVertical);
  col = col.mul(float(1.0).sub(eaveAO.mul(0.28)).sub(eaveStreak.mul(0.12)));

  const normalDelta = mix(baseSample.normalDelta, dmgSample.normalDelta, dmgMask);
  const nPertW = perturbWorldNormal(nW, normalDelta, 0.65);

  mat.colorNode = col;
  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  mat.roughnessNode = clamp(
    mix(baseSample.rough, dmgSample.rough, dmgMask).mul(0.92).add(dampMask.mul(0.08)).add(float(0.08)),
    0.72,
    0.97,
  );
  return mat;
}

/**
 * Photographic 2K Poly Haven PBR Fieldstone Socle & Hillside Retaining Terrace Material
 * (`rock_boulder_dry` + `marble_cliff_01` triplanar blend).
 */
function createStoneSocleMaterial() {
  const rockPbr = getPbrSet('rock_boulder_dry');
  const cliffPbr = getPbrSet('marble_cliff_01');
  const mat = new THREE.MeshStandardNodeMaterial({
    color: 0xffffff,
    roughness: 0.86,
    metalness: 0.0,
  });
  mat.name = 'athens-fieldstone-socle-pbr';

  const wp = positionWorld;
  const nW = normalWorldGeometry;

  const rockSample = sampleTriplanarPbr(rockPbr, wp, nW, 0.24, 0.85);
  const cliffSample = sampleTriplanarPbr(cliffPbr, wp, nW, 0.18, 0.75);
  const blend = mx_fractal_noise_float(wp.mul(0.16), 2, 2.0, 0.5).mul(0.5).add(0.5);

  let col = mix(rockSample.diff, cliffSample.diff, blend.mul(0.45)).mul(vec3(1.12, 1.06, 0.96));
  const ao = mix(rockSample.ao, cliffSample.ao, blend.mul(0.45));
  col = col.mul(float(0.72).add(ao.mul(0.32)));

  // Subtle horizontal ashlar/rubble coursing shadow lines every 0.55m
  const courseFrac = fract(wp.y.div(0.55));
  const courseJoint = smoothstep(0.0, 0.08, courseFrac).mul(smoothstep(0.0, 0.08, float(1.0).sub(courseFrac)));
  col = col.mul(float(0.78).add(courseJoint.mul(0.22)));

  const normalDelta = mix(rockSample.normalDelta, cliffSample.normalDelta, blend.mul(0.45));
  const nPertW = perturbWorldNormal(nW, normalDelta, 0.78);

  mat.colorNode = col;
  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  mat.roughnessNode = clamp(mix(rockSample.rough, cliffSample.rough, blend.mul(0.45)).add(0.08), 0.65, 0.96);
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

/** Build a sculpted marble funerary loutrophoros (tall slender twin-handled Classical Attic grave amphora). */
function buildMarbleLoutrophorosGeo() {
  const pts = [
    new THREE.Vector2(0.00, 0.00),
    new THREE.Vector2(0.26, 0.00),
    new THREE.Vector2(0.24, 0.16),
    new THREE.Vector2(0.11, 0.34),
    new THREE.Vector2(0.24, 0.82),
    new THREE.Vector2(0.30, 1.32),
    new THREE.Vector2(0.22, 1.56),
    new THREE.Vector2(0.09, 1.72),
    new THREE.Vector2(0.08, 2.22),
    new THREE.Vector2(0.24, 2.42),
    new THREE.Vector2(0.18, 2.46),
    new THREE.Vector2(0.00, 2.40),
  ];
  const parts = [
    ensureNonIndexed(new THREE.LatheGeometry(pts, 8)),
    boxGeo(0.07, 0.72, 0.07, -0.22, 1.78, 0),
    boxGeo(0.07, 0.72, 0.07, 0.22, 1.78, 0),
    boxGeo(0.22, 0.07, 0.07, -0.14, 2.12, 0),
    boxGeo(0.22, 0.07, 0.07, 0.14, 2.12, 0),
  ];
  return mergeGeometries(parts, false);
}

/** Build a monumental Classical Attic marble naiskos grave shrine (columned pedimented family tomb). */
function buildMarbleNaiskosGeo() {
  const parts = [
    // 2-stepped Pentelic marble base plinth
    boxGeo(2.35, 0.28, 1.35, 0, 0.14, 0),
    boxGeo(2.05, 0.24, 1.15, 0, 0.40, 0),
    // Back relief slab + side enclosure walls
    boxGeo(1.78, 2.35, 0.22, 0, 1.68, -0.34),
    boxGeo(0.20, 2.35, 0.88, -0.84, 1.68, 0.02),
    boxGeo(0.20, 2.35, 0.88, 0.84, 1.68, 0.02),
    // Sculpted seated/standing memorial figure silhouette inside niche
    boxGeo(0.48, 1.35, 0.26, -0.22, 1.25, -0.14),
    boxGeo(0.42, 1.48, 0.24, 0.28, 1.32, -0.14),
    // Two front framing Doric/Ionic pilasters + entablature + cornice
    ensureNonIndexed(new THREE.CylinderGeometry(0.11, 0.13, 2.25, 6).translate(-0.74, 1.65, 0.42)),
    ensureNonIndexed(new THREE.CylinderGeometry(0.11, 0.13, 2.25, 6).translate(0.74, 1.65, 0.42)),
    boxGeo(2.08, 0.26, 1.05, 0, 2.95, 0.05),
    boxGeo(2.24, 0.14, 1.16, 0, 3.14, 0.05),
  ];
  // Triangular pediment + acroteria
  const pw = 1.10, ph = 0.62, pd = 0.54, py = 3.21;
  parts.push(triGeo([-pw, py, pd], [pw, py, pd], [0, py + ph, pd], [0, 0], [1, 0], [0.5, 1]));
  parts.push(triGeo([pw, py, -pd], [-pw, py, -pd], [0, py + ph, -pd], [0, 0], [1, 0], [0.5, 1]));
  parts.push(quadGeo([-pw, py, -pd], [-pw, py, pd], [0, py + ph, pd], [0, py + ph, -pd], [0, 0], [1, 0], [1, 1], [0, 1]));
  parts.push(quadGeo([pw, py, pd], [pw, py, -pd], [0, py + ph, -pd], [0, py + ph, pd], [0, 0], [1, 0], [1, 1], [0, 1]));
  parts.push(boxGeo(0.22, 0.30, 0.16, 0, py + ph + 0.12, 0.05));
  return mergeGeometries(parts, false);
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
      const steps = Math.floor(len / 9.2);
      for (let k = 0; k < steps; k++) {
        const t = (k + 0.5) / steps;
        const bx = x0 + (x1 - x0) * t, bz = z0 + (z1 - z0) * t;
        if (isInsideThemistocleanWall(bx, bz)) continue;
        for (const side of [-1, 1]) {
          // Front monumental row hugging the Sacred Way & Demosion Sema + second terraced cemetery row behind
          for (const row of [0, 1]) {
            if (row === 1 && rnd() < 0.35) continue;
            const dist = road.width * 0.5 + (row === 0 ? 4.2 + rnd() * 5.2 : 12.5 + rnd() * 14.0);
            spots.push({
              x: bx + rx * dist * side,
              z: bz + rz * dist * side,
              rotY: -Math.atan2(dz, dx) + (side > 0 ? Math.PI : 0) + (rnd() - 0.5) * 0.14,
              isNaiskos: rnd() < 0.36,
              tall: rnd() > 0.40,
              hasLekythos: rnd() > 0.25,
              hasLoutrophoros: rnd() > 0.45,
            });
          }
        }
      }
    }
  }

  // Stepped ashlar peribolos tomb enclosure with 2-stepped base, dressed wall & projecting cornice coping
  const peribolosGeo = mergeGeometries([
    boxGeo(6.4, 0.55, 4.4, 0, 0.15, 0),
    boxGeo(5.8, 1.35, 3.85, 0, 0.92, 0),
    boxGeo(6.18, 0.24, 4.22, 0, 1.66, 0),
  ], false);
  const steleGeo = buildPedimentSteleGeo();
  const naiskosGeo = buildMarbleNaiskosGeo();
  const lekythosGeo = buildMarbleLekythosGeo();
  const loutroGeo = buildMarbleLoutrophorosGeo();

  const naiskosSpots = spots.filter((s) => s.isNaiskos);
  const steleSpots = spots.filter((s) => !s.isNaiskos);
  const lekythosSpots = spots.filter((s) => s.hasLekythos);
  const loutroSpots = spots.filter((s) => s.hasLoutrophoros);

  const peribIM = new THREE.InstancedMesh(peribolosGeo, poros, spots.length);
  const steleIM = new THREE.InstancedMesh(steleGeo, marble, Math.max(1, steleSpots.length));
  const naiskosIM = new THREE.InstancedMesh(naiskosGeo, marble, Math.max(1, naiskosSpots.length));
  const lekythosIM = new THREE.InstancedMesh(lekythosGeo, marble, Math.max(1, lekythosSpots.length));
  const loutroIM = new THREE.InstancedMesh(loutroGeo, marble, Math.max(1, loutroSpots.length));

  peribIM.castShadow = true; peribIM.receiveShadow = true;
  steleIM.castShadow = true; steleIM.receiveShadow = true;
  naiskosIM.castShadow = true; naiskosIM.receiveShadow = true;
  lekythosIM.castShadow = false; lekythosIM.userData.castShadow = false;
  loutroIM.castShadow = false; loutroIM.userData.castShadow = false;

  const dummy = new THREE.Object3D();
  let stIdx = 0, nIdx = 0, lIdx = 0, loIdx = 0;
  spots.forEach((s, idx) => {
    const y = heightAt(s.x, s.z);
    const sx = 0.78 + (idx % 3) * 0.24;
    const sz = 0.78 + (idx % 2) * 0.28;
    const sy = 0.85 + ((idx * 7) % 3) * 0.16;
    dummy.position.set(s.x, y, s.z);
    dummy.rotation.set(0, s.rotY, 0);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    peribIM.setMatrixAt(idx, dummy.matrix);

    const topY = y + 1.76 * sy;
    if (s.isNaiskos) {
      const sc = 0.88 + (idx % 3) * 0.14;
      dummy.position.set(s.x, topY, s.z);
      dummy.rotation.set(0, s.rotY, 0);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      naiskosIM.setMatrixAt(nIdx++, dummy.matrix);
    } else {
      const sc = s.tall ? 1.22 : 0.92;
      dummy.position.set(s.x, topY, s.z);
      dummy.rotation.set(0, s.rotY, 0);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      steleIM.setMatrixAt(stIdx++, dummy.matrix);
    }

    if (s.hasLekythos) {
      const offX = Math.cos(s.rotY) * 1.55 * sx;
      const offZ = -Math.sin(s.rotY) * 1.55 * sx;
      dummy.position.set(s.x + offX, topY, s.z + offZ);
      dummy.rotation.set(0, s.rotY + 0.5, 0);
      dummy.scale.set(0.95, 0.95, 0.95);
      dummy.updateMatrix();
      lekythosIM.setMatrixAt(lIdx++, dummy.matrix);
    }
    if (s.hasLoutrophoros) {
      const offX = -Math.cos(s.rotY) * 1.55 * sx;
      const offZ = Math.sin(s.rotY) * 1.55 * sx;
      dummy.position.set(s.x + offX, topY, s.z + offZ);
      dummy.rotation.set(0, s.rotY - 0.3, 0);
      dummy.scale.set(0.92, 0.92, 0.92);
      dummy.updateMatrix();
      loutroIM.setMatrixAt(loIdx++, dummy.matrix);
    }
  });
  g.add(peribIM, steleIM, naiskosIM, lekythosIM, loutroIM);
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

/**
 * Build a Joined Duplex Row-House Insula archetype (~16.2m x 10.6m):
 * Two contiguous Classical Attic courtyard oikiai sharing a party wall with staggered ridge heights,
 * streetfront workshop awning, overhanging wooden balcony, and interlocking terracotta rooflines.
 */
function buildDuplexInsulaArchetype() {
  const left = buildOikiaArchetype({
    W: 8.2, L: 10.4, hFront: 3.9, hBack: 6.4, hSide: 3.7, wingDepth: 2.8,
    hipBack: true, streetBalcony: true, terracottaAwning: true, shadeStyle: 'corner', chimney: true,
  });
  const right = buildOikiaArchetype({
    W: 8.2, L: 10.6, hFront: 3.5, hBack: 4.8, hSide: 3.4, wingDepth: 2.8,
    shopAwning: true, terraceFront: true, openSideWing: false, extStair: true, shadeStyle: 'courtyard', chimney: true,
  });
  const shift = (g, dx, dz) => {
    if (!g) return null;
    const c = g.clone();
    c.translate(dx, 0, dz);
    return c;
  };
  const mergePair = (a, b) => {
    const arr = [];
    if (a) arr.push(a);
    if (b) arr.push(b);
    return arr.length ? mergeGeometries(arr, false) : null;
  };
  return {
    socle: mergePair(shift(left.socle, -4.05, 0), shift(right.socle, 4.05, 0.2)),
    wall: mergePair(shift(left.wall, -4.05, 0), shift(right.wall, 4.05, 0.2)),
    roof: mergePair(shift(left.roof, -4.05, 0), shift(right.roof, 4.05, 0.2)),
    wood: mergePair(shift(left.wood, -4.05, 0), shift(right.wood, 4.05, 0.2)),
    recess: mergePair(shift(left.recess, -4.05, 0), shift(right.recess, 4.05, 0.2)),
    cloth: mergePair(shift(left.cloth, -4.05, 0), shift(right.cloth, 4.05, 0.2)),
  };
}

/**
 * Build a real stepped stone hillside retaining terrace podium with battered lower tier,
 * projecting limestone coping ledge, and 3 downhill stone buttress piers.
 * Oriented so +Z faces downslope.
 */
function buildHillsideTerraceGeo() {
  const parts = [];
  // Upper stone terrace platform (y = -1.8 .. +0.42)
  parts.push(boxGeo(12.8, 2.22, 13.0, 0, -0.69, 0));
  // Lower stepped-out battered retaining wall tier extending deep (-7.0m) so 0.36 slopes never float!
  parts.push(boxGeo(13.8, 5.4, 14.2, 0, -4.3, 0.35));
  // Projecting dressed coping rim framing the terrace edge
  parts.push(boxGeo(13.3, 0.24, 13.5, 0, 0.44, 0.05));
  // 3 stout stone buttress piers bracing the downhill retaining face (+Z)
  for (const bx of [-4.2, 0, 4.2]) {
    parts.push(boxGeo(1.10, 5.8, 1.35, bx, -2.7, 7.25));
    parts.push(boxGeo(1.26, 0.24, 1.50, bx, 0.22, 7.25));
  }
  return mergeGeometries(parts, false);
}

export function buildAthensNeighborhoods() {
  const root = new THREE.Group();
  root.name = 'athens-406bce-neighborhoods';
  const rnd = mulberry32(4060431);

  // 7 authentic Classical Attic courtyard house & joined duplex insula archetypes
  const archetypes = [
    // 0: Standard 1-story Courtyard Oikia (10.6x11.4m) with shed-roof pastas & clay chimney
    buildOikiaArchetype({
      W: 10.6, L: 11.4, hFront: 3.6, hBack: 4.1, hSide: 3.4, wingDepth: 3.0,
      shadeStyle: 'corner', chimney: true,
    }),
    // 1: Dense 2-story Urban Oikia with overhanging wooden courtyard balcony, hip front roof & stone stairs
    buildOikiaArchetype({
      W: 10.2, L: 12.2, hFront: 4.2, hBack: 6.8, hSide: 4.0, wingDepth: 3.1,
      shadeStyle: 'courtyard', hipFront: true, balcony: true, extStair: true, chimney: true,
    }),
    // 2: Artisan Workshop & Street Shopfront with linen & terracotta doorway awning
    buildOikiaArchetype({
      W: 9.6, L: 10.8, hFront: 3.8, hBack: 5.2, hSide: 3.5, wingDepth: 2.9,
      shopAwning: true, terracottaAwning: true, shadeStyle: 'corner', chimney: true,
    }),
    // 3: Wealthy Aristocratic Peristyle House (Melite / Kydathenaion) with hipped roofs, balcony pergola & stairs
    buildOikiaArchetype({
      W: 16.0, L: 17.0, hFront: 4.6, hBack: 7.4, hSide: 4.5, wingDepth: 3.6,
      peristyle: true, hipBack: true, hipFront: true, balcony: true, balconyPergola: true,
      extStair: true, shadeStyle: 'peristyle', chimney: true,
    }),
    // 4: Hillside Terraced L-Shaped Oikia with flat roof sun-terrace pergola, courtyard wall & external stairs
    buildOikiaArchetype({
      W: 10.2, L: 11.6, hFront: 3.5, hBack: 6.4, hSide: 3.8, wingDepth: 3.0,
      terraceFront: true, openSideWing: true, balcony: true, extStair: true,
      terracottaAwning: true, shadeStyle: 'none', chimney: true,
    }),
    // 5: Compact Hipped-Roof 2-Story Townhouse with overhanging street balcony & terracotta awning
    buildOikiaArchetype({
      W: 9.2, L: 10.4, hFront: 5.4, hBack: 6.2, hSide: 3.9, wingDepth: 2.9,
      hipBack: true, hipFront: true, streetBalcony: true, terracottaAwning: true,
      openSideWing: true, shadeStyle: 'corner', chimney: true,
    }),
    // 6: Joined Duplex Row-House Insula (~16.2x10.6m twin party-wall oikiai with staggered ridges)
    buildDuplexInsulaArchetype(),
  ];

  // Deterministic dense organic city-block parcel planner across the 215-hectare walled city + suburbs
  const placements = [[], [], [], [], [], [], []];
  const terraceSpots = [];
  const cellMap = new Map();
  const cellKey = (cx, cz) => `${cx},${cz}`;

  const isParcelFree = (x, z, radius) => {
    const cx = Math.floor(x / 12), cz = Math.floor(z / 12);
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
    const cx = Math.floor(x / 12), cz = Math.floor(z / 12);
    const k = cellKey(cx, cz);
    if (!cellMap.has(k)) cellMap.set(k, []);
    cellMap.get(k).push({ x, z, r });
  };

  const kilnSpots = [];

  // Warm luminous Mediterranean lime-plaster, fired terracotta kiln-tint & courtyard linen palettes
  const wallPalette = [0xfbf4e8, 0xf5e8d2, 0xefe0c4, 0xfdf8ef, 0xe8d3b4, 0xf2dfc2, 0xf0d6be, 0xebd7bc];
  const roofPalette = [0xf6e2d4, 0xead0be, 0xffdfc8, 0xdcc0ac, 0xf2d6c0, 0xe5c4ae, 0xf8e6d2, 0xd8b69e];
  const clothPalette = [0xf3e7cf, 0xe7d2a8, 0xdba85a, 0xc97b4b, 0xebe1cc, 0x3b6787, 0xb84c3c];

  // Pass 1: Dense wall-to-wall organic walled city inside the Themistoclean Wall (~11.0m jittered lattice)
  // Historically crowded 406 BCE Dekeleian-War Athens (Thucydides 2.17, 7.27-28; Rodney Young insulae)
  for (let gx = -940; gx <= 720; gx += 11.0) {
    for (let gz = -880; gz <= 670; gz += 11.0) {
      const x = gx + (rnd() - 0.5) * 4.0;
      const z = gz + (rnd() - 0.5) * 4.0;
      if (!isInsideThemistocleanWall(x, z)) continue;
      if (isWater(x, z) || isCivicOrWaterExcluded(x, z, 1.5)) continue;
      const sl = slopeAt(x, z, 4.0);
      if (sl > 0.34) continue;

      // Keep clear of the Themistoclean Wall inner patrol road (pomerium / peridromos)
      const wallDist = distToPolylineWithTangent(x, z, THEMISTOCLEAN_WALL_RING, true).dist;
      if (wallDist < 9.5) continue;

      // Let houses & streetfront shops hug the street edge (narrow Classical Mediterranean street canyons!)
      const roadInfo = queryNearestRoad(x, z);
      const minClearance = roadInfo.road?.style === 'lane' ? 3.6 : 4.4;
      if (roadInfo.clearance < minClearance) continue;

      const deme = classifyDeme(x, z);
      // Minimal pocket alleys (< 1.5% empty lots) so neighborhoods form continuous interlocking blocks
      if (rnd() < 0.015) continue;

      let archIdx = 0;
      let footprintR = 5.3;
      const rPick = rnd();
      if (deme === 'industrial_district' || deme === 'inner_kerameikos') {
        archIdx = rPick < 0.42 ? 2 : rPick < 0.62 ? 6 : rPick < 0.80 ? 5 : rPick < 0.92 ? 4 : 0;
        if (rnd() < 0.045 && kilnSpots.length < 56) {
          kilnSpots.push([x, z]);
          reserveParcel(x, z, 4.2);
          continue;
        }
      } else if (deme === 'melite_koile') {
        archIdx = rPick < 0.14 ? 3 : rPick < 0.36 ? 4 : rPick < 0.58 ? 6 : rPick < 0.78 ? 1 : rPick < 0.92 ? 5 : 0;
      } else if (deme === 'kydathenaion' || deme === 'kollytos') {
        archIdx = rPick < 0.08 ? 3 : rPick < 0.32 ? 6 : rPick < 0.54 ? 1 : rPick < 0.72 ? 4 : rPick < 0.86 ? 5 : rPick < 0.95 ? 2 : 0;
      } else {
        archIdx = rPick < 0.26 ? 6 : rPick < 0.48 ? 1 : rPick < 0.66 ? 4 : rPick < 0.82 ? 5 : rPick < 0.93 ? 2 : 0;
      }
      if (archIdx === 3) footprintR = 8.2;
      else if (archIdx === 6) footprintR = 6.8;

      // Guarantee aristocratic peristyle & duplex houses stay cleanly inside the Themistoclean Wall
      const minWallDist = archIdx === 3 ? 16.5 : archIdx === 6 ? 13.5 : 9.5;
      if (wallDist < minWallDist) continue;

      if (!isParcelFree(x, z, footprintR)) continue;
      reserveParcel(x, z, footprintR);

      // Orient house front (+Z) parallel/perpendicular to nearest ancient street tangent!
      const roadAngle = -Math.atan2(roadInfo.tz, roadInfo.tx);
      const rotY = roadAngle + (Math.floor(rnd() * 4) * Math.PI) / 2 + (rnd() - 0.5) * 0.12;
      const scaleXZ = 0.88 + rnd() * 0.24;
      const scaleY = 0.88 + rnd() * 0.24;
      const y = heightAt(x, z);

      placements[archIdx].push({
        x, y, z, rotY, scaleXZ, scaleY,
        wallHex: wallPalette[Math.floor(rnd() * wallPalette.length)],
        roofHex: roofPalette[Math.floor(rnd() * roofPalette.length)],
        clothHex: clothPalette[Math.floor(rnd() * clothPalette.length)],
      });

      // Emit a real stepped stone retaining terrace beneath hillside houses (Melite, Koile, Acropolis skirts, etc.)
      if (sl > 0.055) {
        const dhx = heightAt(x + 3.0, z) - heightAt(x - 3.0, z);
        const dhz = heightAt(x, z + 3.0) - heightAt(x, z - 3.0);
        // Downhill direction (-dhx, -dhz) -> orient terrace +Z downslope
        const downRotY = Math.atan2(-dhx, -dhz);
        const tScale = (archIdx === 3 ? 1.32 : archIdx === 6 ? 1.18 : 0.90) * scaleXZ;
        terraceSpots.push({ x, y, z, rotY: downRotY, scaleXZ: tScale });
      }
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
      wallHex: 0xf4ece0, roofHex: 0xf0d8c6, clothHex: 0xefe3ca,
    });
  }

  // Photographic 2K Poly Haven CC0 WebGPU TSL PBR materials
  const socleMat = createStoneSocleMaterial();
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
    roofIM.castShadow = false; roofIM.userData.castShadow = false; roofIM.receiveShadow = true;
    socleIM.castShadow = false; socleIM.userData.castShadow = false; socleIM.receiveShadow = true;
    woodIM.castShadow = false; woodIM.userData.castShadow = false;
    recessIM.castShadow = false; recessIM.userData.castShadow = false;
    if (clothIM) { clothIM.castShadow = false; clothIM.userData.castShadow = false; clothIM.receiveShadow = true; }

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

  // Stepped hillside stone retaining terraces under sloped Melite/Koile/Acropolis-skirt parcels
  if (terraceSpots.length > 0) {
    const terraceGeo = buildHillsideTerraceGeo();
    const terraceIM = new THREE.InstancedMesh(terraceGeo, socleMat, terraceSpots.length);
    terraceIM.castShadow = false;
    terraceIM.userData.castShadow = false;
    terraceIM.receiveShadow = true;
    terraceSpots.forEach((t, i) => {
      dummy.position.set(t.x, t.y, t.z);
      dummy.rotation.set(0, t.rotY, 0);
      dummy.scale.set(t.scaleXZ, 1.0, t.scaleXZ);
      dummy.updateMatrix();
      terraceIM.setMatrixAt(i, dummy.matrix);
    });
    root.add(terraceIM);
  }

  root.add(buildArtisanKilns(kilnSpots));
  root.add(buildKerameikosTombs());

  console.log(`[city] built ${totalHouses} Classical Attic courtyard houses (${terraceSpots.length} terraced), ${kilnSpots.length} kilns, & Kerameikos tombs.`);
  return { group: root, houseCount: totalHouses };
}
