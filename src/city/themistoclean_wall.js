// Themistoclean City Wall (~6.5 km circuit), 9 Historic Gates, Square Towers & Long Walls to Piraeus
// Historically grounded 406 BCE construction: rough stone socle + plastered sun-dried mudbrick ramparts,
// crenellated battlements, timber wall-walk brackets, quoin-dressed double-tower gates with Aegean-blue
// Athenian banners, and wartime pitched-canvas refugee encampments with campfires (Thucydides 2.17).
import * as THREE from 'three/webgpu';
import {
  color, vec2, vec3, float, uv, positionLocal, positionWorld, normalWorld, normalWorldGeometry,
  cameraViewMatrix, transformNormalByViewMatrix, texture, normalMap, time,
  mix, smoothstep, clamp, abs, fract, floor, sin, cos, pow, bumpMap, mx_noise_float, mx_fractal_noise_float,
} from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { marbleMaterial } from '../materials/marble.js';
import { bronzeMaterial } from '../materials/metal.js';
import { getPbrSet, sampleTriplanarPbr, perturbWorldNormal, voronoiPatchNoise } from '../materials/pbr_textures.js';
import { heightAt } from '../world/athens_heightfield.js';
import { THEMISTOCLEAN_WALL_RING, HISTORIC_GATES, LONG_WALLS } from './athens_master_plan.js';
import { mulberry32 } from '../core/rng.js';

function nonIdx(g) {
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

function triG(p0, p1, p2, uv0, uv1, uv2) {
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

/** Create an oriented 3D beam (BoxGeometry) spanning from p0 to p1. */
function beamBetweenG(p0, p1, w, h) {
  const v0 = new THREE.Vector3(p0[0], p0[1], p0[2]);
  const v1 = new THREE.Vector3(p1[0], p1[1], p1[2]);
  const dir = new THREE.Vector3().subVectors(v1, v0);
  const len = dir.length();
  const mid = new THREE.Vector3().addVectors(v0, v1).multiplyScalar(0.5);
  const g = new THREE.BoxGeometry(w, h, len);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.normalize());
  g.applyQuaternion(q);
  g.translate(mid.x, mid.y, mid.z);
  return nonIdx(g);
}

/**
 * Build a true 3D corrugated-tile pyramid roof for watchtowers & gatehouse towers with:
 * - 4 overhanging triangular roof slopes with meter-accurate UVs (u along eave, v up slope)
 * - 4 raised 3D diagonal hip-ridge terracotta ribs (kalypteres) + apex finial
 * - Crisp eave fascia rim around all 4 sides
 */
function buildTiledPyramidRoofGeo(w, d, h, overhang = 0.65) {
  const ex = w * 0.5 + overhang;
  const ez = d * 0.5 + overhang;
  const thick = 0.18;
  const slopeX = Math.hypot(ex, h);
  const slopeZ = Math.hypot(ez, h);
  const fullW = ex * 2;
  const fullD = ez * 2;

  const parts = [];
  // +Z slope (facing +Z, +Y)
  parts.push(triG([-ex, thick, ez], [ex, thick, ez], [0, h + thick, 0], [0, 0], [fullW, 0], [ex, slopeZ]));
  // -Z slope (facing -Z, +Y)
  parts.push(triG([ex, thick, -ez], [-ex, thick, -ez], [0, h + thick, 0], [0, 0], [fullW, 0], [ex, slopeZ]));
  // +X slope (facing +X, +Y)
  parts.push(triG([ex, thick, ez], [ex, thick, -ez], [0, h + thick, 0], [0, 0], [fullD, 0], [ez, slopeX]));
  // -X slope (facing -X, +Y)
  parts.push(triG([-ex, thick, -ez], [-ex, thick, ez], [0, h + thick, 0], [0, 0], [fullD, 0], [ez, slopeX]));

  // Eave fascia rim on all 4 sides
  parts.push(quadG([-ex, 0, ez], [ex, 0, ez], [ex, thick, ez], [-ex, thick, ez], [0, 0], [fullW, 0], [fullW, thick], [0, thick]));
  parts.push(quadG([ex, 0, -ez], [-ex, 0, -ez], [-ex, thick, -ez], [ex, thick, -ez], [0, 0], [fullW, 0], [fullW, thick], [0, thick]));
  parts.push(quadG([ex, 0, ez], [ex, 0, -ez], [ex, thick, -ez], [ex, thick, ez], [0, 0], [fullD, 0], [fullD, thick], [0, thick]));
  parts.push(quadG([-ex, 0, -ez], [-ex, 0, ez], [-ex, thick, ez], [-ex, thick, -ez], [0, 0], [fullD, 0], [fullD, thick], [0, thick]));

  // 4 raised 3D diagonal terracotta hip-ridge ribs (kalypteres) + terracotta apex finial
  const apex = [0, h + thick + 0.08, 0];
  parts.push(beamBetweenG([ex, thick + 0.04, ez], apex, 0.28, 0.18));
  parts.push(beamBetweenG([-ex, thick + 0.04, ez], apex, 0.28, 0.18));
  parts.push(beamBetweenG([ex, thick + 0.04, -ez], apex, 0.28, 0.18));
  parts.push(beamBetweenG([-ex, thick + 0.04, -ez], apex, 0.28, 0.18));
  parts.push(nonIdx(new THREE.CylinderGeometry(0.10, 0.28, 0.52, 8).translate(0, h + thick + 0.26, 0)));

  return mergeGeometries(parts, false);
}

/** Animated WebGPU TSL Aegean-blue Athenian Gatehouse Banner material with gold border & owl emblem motif. */
function createAthenianBannerMaterial() {
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.78,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  mat.name = 'athens-gate-banner-tsl';

  const u = uv().x;
  const v = uv().y; // 1 = top rod, 0 = bottom swallowtail hem
  const wp = positionWorld;

  // Gentle breeze billow anchored at top crossbar (v = 1 -> 0 displacement)
  const hang = float(1.0).sub(v);
  const wave = sin(time.mul(2.3).add(wp.x.mul(0.25)).add(wp.z.mul(0.25)).add(hang.mul(4.5)))
    .mul(hang.mul(hang)).mul(0.22);
  const ripple = cos(time.mul(3.6).add(u.mul(6.0)).add(hang.mul(5.5))).mul(hang).mul(0.05);
  mat.positionNode = positionLocal.add(vec3(float(0.0), float(0.0), wave.add(ripple)));

  // Woven fabric texture
  const weave = sin(u.mul(90.0)).mul(sin(v.mul(180.0))).mul(0.03);
  const clothNoise = mx_noise_float(wp.mul(2.5)).mul(0.5).add(0.5);

  // V6 Vibrant Royal Aegean Blue (#1e4675) + Burnished Gold Athena Owl & Olive Wreath Banner (media/shot1.jpg & shot2.jpg!)
  const aegeanDeep = color(0x112c56);
  const aegeanMid = color(0x1e4675);
  const goldTrim = color(0xe4b64a);

  const sideBorder = smoothstep(0.06, 0.085, u).mul(float(1.0).sub(smoothstep(0.125, 0.15, u)))
    .add(smoothstep(0.85, 0.875, u).mul(float(1.0).sub(smoothstep(0.915, 0.94, u))));
  const innerLine = smoothstep(0.165, 0.18, u).mul(float(1.0).sub(smoothstep(0.195, 0.21, u)))
    .add(smoothstep(0.79, 0.805, u).mul(float(1.0).sub(smoothstep(0.82, 0.835, u))));
  const hemBorder = smoothstep(0.12, 0.145, v).mul(float(1.0).sub(smoothstep(0.185, 0.21, v)))
    .add(smoothstep(0.87, 0.89, v).mul(float(1.0).sub(smoothstep(0.92, 0.94, v))));

  // Stylized Athenian golden olive-wreath medallion + owl body & wings centered on upper-middle banner
  const du = u.sub(0.5).mul(1.0);
  const dv = v.sub(0.58).mul(2.4);
  const rad = du.mul(du).add(dv.mul(dv)).sqrt();
  const wreathRing = smoothstep(0.24, 0.27, rad).mul(float(1.0).sub(smoothstep(0.31, 0.34, rad)));
  const owlBody = float(1.0).sub(smoothstep(0.09, 0.13, du.mul(1.35).mul(du.mul(1.35)).add(dv.mul(0.85).mul(dv.mul(0.85))).sqrt()));
  const owlHead = float(1.0).sub(smoothstep(0.06, 0.09, du.mul(1.15).mul(du.mul(1.15)).add(dv.sub(0.11).mul(dv.sub(0.11))).sqrt()));
  const goldMask = clamp(sideBorder.add(innerLine.mul(0.75)).add(hemBorder).add(wreathRing).add(owlBody.mul(0.92)).add(owlHead.mul(0.95)), 0.0, 1.0);

  const sunFade = float(1.0).sub(smoothstep(0.0, 0.35, v)).mul(0.10);
  let col = mix(aegeanDeep, aegeanMid, clothNoise.mul(0.50).add(v.mul(0.32)));
  col = mix(col, goldTrim, goldMask);
  col = mix(col, col.mul(vec3(1.10, 1.06, 1.00)), sunFade);
  col = col.mul(float(0.90).add(weave.mul(1.8)).add(clothNoise.mul(0.12)));

  mat.colorNode = col;
  mat.metalnessNode = goldMask.mul(0.42);
  mat.roughnessNode = clamp(mix(float(0.84), float(0.42), goldMask), 0.38, 0.92);
  return mat;
}

/** Build a subdivided hanging banner geometry with swallowtail notch at bottom (top at y = 0, hangs down to -H). */
function buildBannerGeo(W = 1.65, H = 4.6) {
  const nx = 4, ny = 8;
  const parts = [];
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const u0 = i / nx, u1 = (i + 1) / nx;
      const v0 = j / ny, v1 = (j + 1) / ny;
      const pt = (u, v) => {
        const x = (u - 0.5) * W;
        // Subtle swallowtail V-cut along bottom edge (v == 0)
        const notch = (1 - v) * (1 - v) * Math.max(0, 1 - Math.abs(u - 0.5) * 2.2) * 0.55;
        const y = -(1 - v) * H + notch;
        return [x, y, 0];
      };
      parts.push(quadG(pt(u0, v0), pt(u1, v0), pt(u1, v1), pt(u0, v1), [u0, v0], [u1, v0], [u1, v1], [u0, v1]));
    }
  }
  return mergeGeometries(parts, false);
}

/** Weathered woven canvas TSL material for wartime Long Walls refugee tents. */
function createRefugeeCanvasMaterial() {
  const mat = new THREE.MeshStandardNodeMaterial({
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  mat.name = 'refugee-weathered-canvas-tsl';

  const wp = positionWorld;
  const u = uv().x;
  const v = uv().y;
  const weave = sin(u.mul(120.0)).mul(sin(v.mul(120.0))).mul(0.03);
  const grime = mx_noise_float(wp.mul(0.85)).mul(0.5).add(0.5);
  const dustBase = float(1.0).sub(smoothstep(0.0, 0.38, v));
  const seam = smoothstep(0.46, 0.50, abs(u.sub(0.5))).mul(0.18);

  let col = vec3(1.0, 0.98, 0.93).mul(float(0.82).add(grime.mul(0.24)).add(weave));
  col = mix(col, col.mul(vec3(0.72, 0.65, 0.56)), dustBase.mul(0.55));
  col = col.mul(float(1.0).sub(seam));

  mat.colorNode = col;
  mat.normalNode = bumpMap(grime.mul(0.5).add(weave.mul(5.0)), float(0.28));
  return mat;
}

/** Animated glowing campfire flame TSL material. */
function createCampfireFlameMaterial() {
  const mat = new THREE.MeshBasicNodeMaterial({
    side: THREE.DoubleSide,
  });
  mat.name = 'refugee-campfire-flame-tsl';

  const wp = positionWorld;
  const v = uv().y;
  const flicker = sin(time.mul(9.5).add(wp.x.mul(1.7)).add(wp.z.mul(1.3))).mul(0.5).add(0.5);
  const sway = sin(time.mul(6.8).add(wp.x).add(v.mul(5.0))).mul(v).mul(0.10);

  mat.positionNode = positionLocal.add(vec3(sway, flicker.mul(v).mul(0.12), sway.mul(0.7)));
  const coreCol = color(0xffdf78);
  const midCol = color(0xff771a);
  const tipCol = color(0xc9320c);
  const grad = mix(coreCol, midCol, smoothstep(0.1, 0.55, v));
  mat.colorNode = mix(grad, tipCol, smoothstep(0.55, 1.0, v)).mul(float(1.15).add(flicker.mul(0.35)));
  return mat;
}

/** Add projecting alternating long/short stone corner quoins up all 4 vertical corners of a tower. */
function addTowerQuoins(group, porosMat, tw, th, td, xCenter, yBase, zCenter) {
  const quoinParts = [];
  const courseH = 0.72;
  const nCourses = Math.floor((th - 0.6) / courseH);
  for (let c = 0; c < nCourses; c++) {
    const cy = yBase + 0.4 + c * courseH;
    const even = c % 2 === 0;
    const qx = even ? 1.05 : 0.62;
    const qz = even ? 0.62 : 1.05;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        quoinParts.push(boxG(
          qx, courseH - 0.08, qz,
          xCenter + sx * (tw * 0.5 - qx * 0.5 + 0.14),
          cy,
          zCenter + sz * (td * 0.5 - qz * 0.5 + 0.14),
        ));
      }
    }
  }
  // Horizontal stone stringcourse & top cornice band
  quoinParts.push(boxG(tw + 0.42, 0.36, td + 0.42, xCenter, yBase + th * 0.52, zCenter));
  quoinParts.push(boxG(tw + 0.52, 0.42, td + 0.52, xCenter, yBase + th - 0.15, zCenter));

  const mesh = new THREE.Mesh(mergeGeometries(quoinParts, false), porosMat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
}

/** Photographic 4K PBR drafted lower ashlar stone socle with moss-and-dust weathering (`old_stone_wall_02` + `rustic_stone_wall_02` + `mossy_stone_wall`). */
function createWallStoneSocleMaterial() {
  const oldStonePbr = getPbrSet('old_stone_wall_02');
  const rusticPbr = getPbrSet('rustic_stone_wall_02');
  const mossyPbr = getPbrSet('mossy_stone_wall');
  const mat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.84, metalness: 0.0 });
  mat.name = 'themistoclean-wall-socle-pbr';

  const wp = positionWorld;
  const nW = normalWorldGeometry;
  const oldS = sampleTriplanarPbr(oldStonePbr, wp, nW, 0.26, 1.25);
  const rustS = sampleTriplanarPbr(rusticPbr, wp, nW, 0.22, 1.15);
  const mossS = sampleTriplanarPbr(mossyPbr, wp, nW, 0.30, 1.25);
  const vMoss = voronoiPatchNoise(vec2(wp.x.add(wp.z).mul(0.14), wp.y.mul(0.24)), 0.88);
  const nMacro = mx_fractal_noise_float(wp.mul(0.10), 2, 2.0, 0.5).mul(0.5).add(0.5);

  // Drafted lower ashlar courses every 0.62m with staggered vertical block joints
  const rowIdx = floor(wp.y.div(0.62));
  const cFrac = fract(wp.y.div(0.62));
  const vCoord = wp.x.add(wp.z).div(1.25).add(fract(rowIdx.mul(0.5)));
  const vFrac = fract(vCoord);
  const cJoint = smoothstep(0.0, 0.07, cFrac).mul(smoothstep(0.0, 0.07, float(1.0).sub(cFrac)));
  const vJoint = smoothstep(0.0, 0.045, vFrac).mul(smoothstep(0.0, 0.045, float(1.0).sub(vFrac)));
  const ashlarMask = cJoint.mul(vJoint);

  // Organic Voronoi moss & damp lichen patches in shaded socle seams + sun-baked dust variation
  const mossMask = clamp(smoothstep(0.54, 0.86, vMoss.cellId).mul(smoothstep(0.32, 0.78, nMacro)).mul(0.65), 0.0, 0.65);

  const stoneDiff = mix(oldS.diff, rustS.diff, nMacro.mul(0.42)).mul(vec3(1.16, 1.09, 0.97));
  const mossyDiff = mossS.diff.mul(vec3(0.90, 0.96, 0.80));
  let col = mix(stoneDiff, mossyDiff, mossMask).mul(float(0.64).add(ashlarMask.mul(0.36)));
  const ao = pow(clamp(mix(mix(oldS.ao, rustS.ao, nMacro.mul(0.42)), mossS.ao, mossMask), 0.06, 1.0), float(1.45));
  col = col.mul(float(0.60).add(ao.mul(0.44)));

  const baseNorm = mix(oldS.normalDelta, rustS.normalDelta, nMacro.mul(0.42));
  const nPertW = perturbWorldNormal(nW, mix(baseNorm, mossS.normalDelta, mossMask), 1.28);
  mat.colorNode = col;
  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  mat.roughnessNode = clamp(mix(mix(oldS.rough, rustS.rough, nMacro.mul(0.42)), mossS.rough, mossMask).add(0.06), 0.58, 0.96);
  return mat;
}

/** Photographic 4K PBR weathered Attic plaster-over-brick rampart (`plastered_stone_wall` + `plaster_brick_01` + `mossy_stone_wall`). */
function createWallMudbrickMaterial() {
  const plasterPbr = getPbrSet('plastered_stone_wall');
  const brickPlasterPbr = getPbrSet('plaster_brick_01');
  const mossyPbr = getPbrSet('mossy_stone_wall');
  const mat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.86, metalness: 0.0 });
  mat.name = 'themistoclean-wall-mudbrick-pbr';

  const wp = positionWorld;
  const nW = normalWorldGeometry;
  const base = sampleTriplanarPbr(plasterPbr, wp, nW, 0.36, 1.45);
  const brickP = sampleTriplanarPbr(brickPlasterPbr, wp, nW, 0.42, 1.80);
  const mossP = sampleTriplanarPbr(mossyPbr, wp, nW, 0.36, 1.50);

  // Isotropic organic Voronoi patches + multi-scale 3D noise (ZERO horizontal UV/course banding!)
  const vPatch = voronoiPatchNoise(vec2(wp.x.add(wp.z), wp.y).mul(0.20), 0.90);
  const nMacro = mx_fractal_noise_float(wp.mul(0.14), 3, 2.0, 0.5).mul(0.5).add(0.5);
  const nDetail = mx_fractal_noise_float(wp.mul(0.42), 2, 2.0, 0.5).mul(0.5).add(0.5);
  const streak = mx_noise_float(vec3(wp.x.mul(1.6), wp.y.mul(0.10), wp.z.mul(1.6))).mul(0.5).add(0.5);

  // Organic spalling plaster patches exposing plaster_brick_01 & weathered stone/moss seams
  const brickExpose = clamp(smoothstep(0.28, 0.68, vPatch.cellId).mul(0.75).add(smoothstep(0.45, 0.80, nMacro).mul(0.35)), 0.0, 0.90);
  const mossSeam = clamp(smoothstep(0.60, 0.88, vPatch.cellHash2).mul(smoothstep(0.35, 0.76, streak)).mul(0.42), 0.0, 0.38);

  // Warm sun-bleached Attic sandstone-limewash contrasting crisply with spalled terracotta-ochre brick
  const plasterWarm = base.diff.mul(vec3(1.34, 1.24, 1.06));
  const brickWarm = brickP.diff.mul(vec3(1.18, 1.00, 0.82));
  const mossStone = mossP.diff.mul(vec3(0.92, 0.96, 0.80));
  let col = mix(plasterWarm, brickWarm, brickExpose);
  col = mix(col, mossStone, mossSeam);

  // Subtle isotropic limestone/ochre patch variation & vertical rainwater drip streaks
  const patchTone = mix(vec3(0.90, 0.86, 0.78), vec3(1.12, 1.06, 0.96), vPatch.cellHash2);
  col = col.mul(patchTone).mul(float(0.90).add(nDetail.mul(0.18)));
  const ao = pow(clamp(mix(mix(base.ao, brickP.ao, brickExpose), mossP.ao, mossSeam), 0.08, 1.0), float(1.45));
  col = col.mul(float(0.60).add(ao.mul(0.44))).mul(float(0.86).add(streak.mul(0.18)));

  const baseN = mix(base.normalDelta, brickP.normalDelta, brickExpose);
  const nPertW = perturbWorldNormal(nW, mix(baseN, mossP.normalDelta, mossSeam), 1.65);
  mat.colorNode = col;
  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  mat.roughnessNode = clamp(mix(mix(base.rough, brickP.rough, brickExpose), mossP.rough, mossSeam).add(0.06), 0.66, 0.96);
  return mat;
}

/** Photographic 2K PBR dressed ashlar poros masonry for towers & monumental gatehouses (`old_stone_wall_02` + `marble_01`). */
function createGateAshlarMaterial() {
  const stonePbr = getPbrSet('old_stone_wall_02');
  const marblePbr = getPbrSet('marble_01');
  const mat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.78, metalness: 0.0 });
  mat.name = 'themistoclean-gate-ashlar-pbr';

  const wp = positionWorld;
  const nW = normalWorldGeometry;
  const stone = sampleTriplanarPbr(stonePbr, wp, nW, 0.24, 1.15);
  const marb = sampleTriplanarPbr(marblePbr, wp, nW, 0.26, 0.72);
  const nMacro = mx_fractal_noise_float(wp.mul(0.12), 2, 2.0, 0.5).mul(0.5).add(0.5);

  // Crisp running-bond ashlar masonry courses (0.68m height x 1.35m block length)
  const rowIdx = floor(wp.y.div(0.68));
  const rowFrac = fract(wp.y.div(0.68));
  const rowShift = fract(rowIdx.mul(0.5));
  const horizCoord = wp.x.add(wp.z).div(1.35).add(rowShift);
  const colIdx = floor(horizCoord);
  const colFrac = fract(horizCoord);

  const hJoint = smoothstep(0.0, 0.055, rowFrac).mul(smoothstep(0.0, 0.055, float(1.0).sub(rowFrac)));
  const vJoint = smoothstep(0.0, 0.038, colFrac).mul(smoothstep(0.0, 0.038, float(1.0).sub(colFrac)));
  const ashlarMask = hJoint.mul(vJoint);
  const blockTone = float(0.86).add(mx_noise_float(vec3(colIdx.mul(2.1), rowIdx.mul(3.3), float(1.9))).mul(0.5).add(0.5).mul(0.24));

  let col = mix(stone.diff, marb.diff, float(0.32).add(nMacro.mul(0.18)))
    .mul(vec3(1.22, 1.13, 0.97))
    .mul(blockTone)
    .mul(float(0.62).add(ashlarMask.mul(0.38)));
  const ao = pow(clamp(mix(stone.ao, marb.ao, float(0.35)), 0.06, 1.0), float(1.38));
  col = col.mul(float(0.64).add(ao.mul(0.40)));

  const nPertW = perturbWorldNormal(nW, mix(stone.normalDelta, marb.normalDelta, float(0.32)), 1.12);
  mat.colorNode = col;
  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  mat.roughnessNode = clamp(mix(stone.rough, marb.rough, float(0.32)).add(float(1.0).sub(ashlarMask).mul(0.18)).add(0.05), 0.54, 0.96);
  return mat;
}

/** Photographic 2K PBR corrugated terracotta tiles for fortification towers & merlon coping (`clay_roof_tiles_03`). */
function createWallRoofTileMaterial() {
  const tilePbr = getPbrSet('clay_roof_tiles_03');
  const mat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.74, metalness: 0.0 });
  mat.name = 'themistoclean-wall-terracotta-pbr';

  const wp = positionWorld;
  const tileUV = uv().mul(vec2(0.55, 0.55));
  const diff = texture(tilePbr.map, tileUV).rgb;
  const arm = texture(tilePbr.armMap, tileUV).rgb;

  // Per-tile hash hue breakup — warm rich sun-baked Mediterranean terracotta (matching rich city roofs, NOT faded beige!)
  const cell = vec2(floor(uv().x.mul(1.85)), floor(uv().y.mul(1.65)));
  const h1 = fract(sin(cell.x.mul(127.1).add(cell.y.mul(311.7)).add(floor(wp.x.mul(0.1)).mul(19.3))).mul(43758.5453));
  const tileTint = mix(vec3(1.18, 0.62, 0.38), vec3(1.38, 0.78, 0.48), h1);
  const barrelWave = cos(uv().x.mul(11.42)).mul(0.5).add(0.5);
  const deepAO = pow(clamp(arm.r, 0.06, 1.0), float(1.50));

  let col = diff.mul(tileTint)
    .mul(float(0.58).add(deepAO.mul(0.50)))
    .mul(float(0.76).add(barrelWave.mul(0.28)));
  mat.colorNode = col;
  mat.normalNode = normalMap(texture(tilePbr.normalMap, tileUV), vec2(1.75, 1.75));
  mat.roughnessNode = clamp(arm.g.mul(0.90).add(0.06), 0.48, 0.95);
  return mat;
}

/** Photographic 2K PBR heavy weathered timber for wall-walk decks, eaves & gate doors (`rough_wood`). */
function createWallTimberMaterial() {
  const woodPbr = getPbrSet('rough_wood');
  const mat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.84, metalness: 0.0 });
  mat.name = 'themistoclean-wall-timber-pbr';

  const wp = positionWorld;
  const nW = normalWorldGeometry;
  const s = sampleTriplanarPbr(woodPbr, wp, nW, 0.42, 0.82);
  const nPertW = perturbWorldNormal(nW, s.normalDelta, 0.74);
  mat.colorNode = s.diff.mul(vec3(0.84, 0.74, 0.62)).mul(float(0.76).add(s.ao.mul(0.28)));
  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  mat.roughnessNode = clamp(s.rough.add(0.08), 0.62, 0.96);
  return mat;
}

/** Build a terrain-following fortified curtain wall with stone socle, mudbrick rampart, crenellations, timber wall-walk brackets & towers. */
function buildFortificationPolyline(pts, { closed = false, gateIndices = new Map(), towerSpacing = 58, wallH = 7.2, thick = 3.2, name = 'wall', doubleBattlements = false, sharedMats }) {
  const group = new THREE.Group();
  group.name = name;

  const { socleMat, mudbrickMat, porosMat, roofMat, timberMat, bronzeMat, darkSlitMat, bannerMat, flameMat } = sharedMats;

  const segTransforms = [];
  const towerTransforms = [];
  const gateSpecs = [];

  const nSegs = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < nSegs; i++) {
    const p0 = pts[i];
    const p1 = pts[(i + 1) % pts.length];
    const dx = p1[0] - p0[0], dz = p1[1] - p0[1];
    const totalLen = Math.hypot(dx, dz);
    const rotY = -Math.atan2(dz, dx);

    const gate0 = gateIndices.get(i);
    const gate1 = gateIndices.get((i + 1) % pts.length);
    const startSkip = gate0 ? gate0.width * 0.65 : 0;
    const endSkip = gate1 ? gate1.width * 0.65 : 0;
    const usable = totalLen - startSkip - endSkip;

    if (gate0) {
      gateSpecs.push({ x: p0[0], z: p0[1], rotY, gate: gate0 });
    }
    if (usable < 4) continue;

    // Subdivide wall curtain into ~18m terrain-following blocks so it hugs hills & valleys seamlessly
    const steps = Math.max(1, Math.ceil(usable / 18.0));
    const stepLen = usable / steps;
    let distSinceTower = towerSpacing * 0.5;

    for (let s = 0; s < steps; s++) {
      const dMid = startSkip + (s + 0.5) * stepLen;
      const t = dMid / totalLen;
      const mx = p0[0] + dx * t;
      const mz = p0[1] + dz * t;
      const y = heightAt(mx, mz);
      // Exact +0.04m seam tolerance (eliminates overlapping box Z-fighting vertical panel seams in V9!)
      segTransforms.push({ x: mx, y, z: mz, rotY, len: stepLen + 0.04 });

      distSinceTower += stepLen;
      if (distSinceTower >= towerSpacing && s < steps - 1) {
        distSinceTower = 0;
        towerTransforms.push({ x: mx, y, z: mz, rotY });
      }
    }
  }

  // Instanced curtain wall segments:
  // 1) Drafted stone socle + upper stepped water-table + overhanging corbelled stone cornice brackets
  // 2) Mudbrick-and-plaster rampart + lower breastwork + crenellated merlons (5 merlons per ~18m segment!)
  // 3) Pitched 3D terracotta saddle coping tiles crowning each merlon
  // 4) Exposed horizontal timber tie-beams, timber wall-walk corbels, patrol deck & angled arrow-slit defense shutters
  const dummy = new THREE.Object3D();
  const socleParts = [
    boxG(1.0, 7.0, thick + 0.64, 0, -1.5, 0),
    // Two-tier projecting chamfered stone water-table drip coping ledge (breaks razor-sharp wall edge!)
    boxG(1.0, 0.24, thick + 0.88, 0, 2.00, 0),
    boxG(1.0, 0.14, thick + 1.04, 0, 2.18, 0),
    // Two-tier overhanging chamfered stone cornice under battlements
    boxG(1.0, 0.28, thick + 0.72, 0, 2.0 + wallH - 0.18, 0),
    boxG(1.0, 0.16, thick + 0.92, 0, 2.0 + wallH + 0.04, 0),
    // Vertical dressed-stone buttress pilaster covering every segment joint cleanly + outer defensive ditch curb boulders!
    boxG(0.055, wallH + 2.4, thick + 0.48, -0.49, 2.0 + wallH * 0.42, 0),
    boxG(0.18, 0.65, 1.15, -0.32, 0.15, -(thick * 0.5 + 0.78), 0, 0.12),
    boxG(0.14, 0.52, 0.95, 0.12, 0.08, -(thick * 0.5 + 0.92), 0, -0.18),
    boxG(0.16, 0.58, 1.05, 0.38, 0.12, -(thick * 0.5 + 0.74), 0, 0.08),
    // Outer defensive ditch / dry-moat stone curb berm + staggered weathered rubble stones & low outer kerb wall
    boxG(1.0, 0.44, 0.80, 0, -0.02, -(thick * 0.5 + 2.45)),
    boxG(0.42, 0.55, 0.62, -0.26, 0.14, -(thick * 0.5 + 3.65), 0, 0.08),
    boxG(0.36, 0.48, 0.54, 0.24, 0.10, -(thick * 0.5 + 4.10), 0, -0.10),
    boxG(0.11, 0.36, 0.68, -0.06, 0.06, -(thick * 0.5 + 1.55), 0, 0.24),
    boxG(0.09, 0.30, 0.58, 0.42, 0.04, -(thick * 0.5 + 2.95), 0, -0.32),
  ];
  // Weathered faceted limestone scree stones tucked along both outer & inner wall base seams (0 extra draw calls!)
  for (const [rx, rz, rsx, rsy, rsz, ry] of [
    [-0.40, -(thick * 0.5 + 0.58), 0.075, 0.48, 0.68, 0.3],
    [-0.14, -(thick * 0.5 + 0.64), 0.065, 0.42, 0.60, 1.1],
    [ 0.18, -(thick * 0.5 + 0.54), 0.080, 0.50, 0.72, 2.0],
    [ 0.44, -(thick * 0.5 + 0.62), 0.060, 0.38, 0.56, 0.7],
    [-0.28,  (thick * 0.5 + 0.54), 0.065, 0.40, 0.58, 1.5],
    [ 0.22,  (thick * 0.5 + 0.58), 0.070, 0.44, 0.62, 2.4],
  ]) {
    const rock = nonIdx(new THREE.DodecahedronGeometry(1.0, 0));
    rock.scale(rsx, rsy, rsz);
    rock.rotateY(ry);
    rock.translate(rx, rsy * 0.45 - 0.08, rz);
    socleParts.push(rock);
  }
  const nCorbels = 6;
  for (let c = 0; c < nCorbels; c++) {
    const cx = -0.5 + (c + 0.5) / nCorbels;
    // Projecting 3D stone corbel brackets supporting the overhanging outer battlement cornice
    socleParts.push(boxG(0.032, 0.44, 0.42, cx, 2.0 + wallH - 0.48, -(thick * 0.5 + 0.18)));
    if (doubleBattlements) {
      socleParts.push(boxG(0.032, 0.44, 0.42, cx, 2.0 + wallH - 0.48, thick * 0.5 + 0.18));
    }
  }
  const socleGeo = mergeGeometries(socleParts, false);

  const rampartParts = [
    boxG(1.0, wallH, thick, 0, 2.0 + wallH * 0.5, 0),
  ];
  const copingParts = [];
  const walkParts = [];
  const battlementSides = doubleBattlements ? [-1, 1] : [-1]; // -Z is outward on clockwise ring
  const nMerlons = 5;
  for (const bSide of battlementSides) {
    const bz = bSide * (thick * 0.5 - 0.30 + 0.14); // slightly overhanging on corbelled cornice!
    // Continuous lower breastwork wall (0.74m high)
    rampartParts.push(boxG(1.0, 0.74, 0.72, 0, 2.0 + wallH + 0.37, bz));
    // Spaced crenellated merlons rising another 1.34m above breastwork
    for (let m = 0; m < nMerlons; m++) {
      const mx = -0.5 + (m + 0.5) / nMerlons;
      const mw = 0.56 / nMerlons; // ~2.0m wide merlon with ~1.6m embrasure gap
      rampartParts.push(boxG(mw, 1.34, 0.76, mx, 2.0 + wallH + 0.74 + 0.67, bz));
      // 3D stepped/pitched terracotta saddle coping crowning each merlon
      copingParts.push(boxG(mw + 0.018, 0.16, 0.96, mx, 2.0 + wallH + 2.14, bz));
      copingParts.push(boxG(mw + 0.014, 0.14, 0.54, mx, 2.0 + wallH + 2.28, bz));
      // Angled wooden defensive arrow-slit shutter propped in the embrasure gap between merlons
      const gapX = mx + 0.5 / nMerlons;
      if (gapX < 0.48) {
        walkParts.push(boxG(0.36 / nMerlons, 0.92, 0.12, gapX, 2.0 + wallH + 1.35, bz + bSide * 0.22, bSide * 0.26));
      }
    }
  }
  const rampartGeo = mergeGeometries(rampartParts, false);
  const copingGeo = mergeGeometries(copingParts, false);

  // Inner timber wall-walk deck & brackets (tie-beams kept recessed inside masonry so outer wall never shows horizontal stripes!)
  const walkZ = thick * 0.5 + 0.45;
  // Continuous inner timber patrol walk deck
  walkParts.push(boxG(1.0, 0.20, 1.20, 0, 2.0 + wallH - 0.28, walkZ));
  // Inner timber handrail
  walkParts.push(boxG(1.0, 0.12, 0.12, 0, 2.0 + wallH + 0.68, walkZ + 0.52));
  const nBrackets = 5;
  for (let b = 0; b < nBrackets; b++) {
    const bx = -0.5 + (b + 0.5) / nBrackets;
    // Projecting inner timber corbel bracket & diagonal brace
    walkParts.push(boxG(0.024, 0.28, 1.32, bx, 2.0 + wallH - 0.50, walkZ - 0.08));
    walkParts.push(boxG(0.022, 0.24, 1.42, bx, 2.0 + wallH - 1.06, walkZ - 0.26, 0.62));
    // Handrail stanchion post
    walkParts.push(boxG(0.018, 0.98, 0.14, bx, 2.0 + wallH + 0.20, walkZ + 0.52));
    // Outer wall-walk timber tie-beam ends projecting cleanly on outer rampart face
    walkParts.push(boxG(0.024, 0.24, 0.68, bx, 2.0 + wallH * 0.68, -(thick * 0.5 + 0.18)));
  }
  const walkGeo = mergeGeometries(walkParts, false);

  const socleIM = new THREE.InstancedMesh(socleGeo, socleMat, segTransforms.length);
  const rampartIM = new THREE.InstancedMesh(rampartGeo, mudbrickMat, segTransforms.length);
  const copingIM = new THREE.InstancedMesh(copingGeo, roofMat, segTransforms.length);
  const walkIM = new THREE.InstancedMesh(walkGeo, timberMat, segTransforms.length);
  rampartIM.castShadow = true; rampartIM.receiveShadow = true;
  socleIM.castShadow = false; socleIM.userData.castShadow = false; socleIM.receiveShadow = true;
  copingIM.castShadow = false; copingIM.userData.castShadow = false;
  walkIM.castShadow = false; walkIM.userData.castShadow = false;

  segTransforms.forEach((s, idx) => {
    dummy.position.set(s.x, s.y, s.z);
    dummy.rotation.set(0, s.rotY, 0);
    dummy.scale.set(s.len, 1, 1);
    dummy.updateMatrix();
    socleIM.setMatrixAt(idx, dummy.matrix);
    rampartIM.setMatrixAt(idx, dummy.matrix);
    copingIM.setMatrixAt(idx, dummy.matrix);
    walkIM.setMatrixAt(idx, dummy.matrix);
  });
  group.add(socleIM, rampartIM, copingIM, walkIM);

  // Dry Mediterranean thyme/garrigue scrub tufts tucked organically into outer wall rubble & kerb seams (0 shadow cost!)
  if (segTransforms.length > 0) {
    const scrubParts = [];
    for (const [sx, sz, sc] of [
      [-0.36, -(thick * 0.5 + 1.15), 1.0],
      [-0.12, -(thick * 0.5 + 2.95), 0.85],
      [0.16, -(thick * 0.5 + 1.35), 0.95],
      [0.34, -(thick * 0.5 + 3.55), 1.1],
    ]) {
      const tuft = nonIdx(new THREE.DodecahedronGeometry(0.46 * sc, 0));
      tuft.scale(1.35, 0.68, 1.15);
      tuft.translate(sx, 0.24 * sc, sz);
      scrubParts.push(tuft);
    }
    const scrubGeo = mergeGeometries(scrubParts, false);
    const scrubMat = new THREE.MeshStandardNodeMaterial({
      color: 0x5d6442,
      roughness: 0.94,
      metalness: 0.0,
    });
    const wpS = positionWorld;
    const nS = mx_fractal_noise_float(wpS.mul(1.8), 2, 2.0, 0.5).mul(0.5).add(0.5);
    scrubMat.colorNode = mix(color(0x495232), color(0x7c7a52), nS);
    const scrubIM = new THREE.InstancedMesh(scrubGeo, scrubMat, segTransforms.length);
    scrubIM.castShadow = false;
    scrubIM.userData.castShadow = false;
    scrubIM.receiveShadow = true;
    segTransforms.forEach((s, idx) => {
      dummy.position.set(s.x, s.y, s.z);
      dummy.rotation.set(0, s.rotY, 0);
      dummy.scale.set(s.len, 1, 1);
      dummy.updateMatrix();
      scrubIM.setMatrixAt(idx, dummy.matrix);
    });
    group.add(scrubIM);
  }

  // Instanced square defensive watchtowers with corner quoins, arrow slits, timber eaves & pitched terracotta roofs
  if (towerTransforms.length > 0) {
    const tH = wallH + 6.5;
    const tW = 6.9;
    const tBodyParts = [
      boxG(tW, tH, tW, 0, tH * 0.5 - 2.2, 0),
      boxG(tW + 0.45, 0.38, tW + 0.45, 0, tH - 2.35, 0), // top stone cornice
      boxG(tW + 0.35, 0.32, tW + 0.35, 0, wallH * 0.65, 0), // mid stringcourse
    ];
    // Corner quoins on watchtowers
    for (let c = 0; c < 10; c++) {
      const cy = -0.8 + c * 1.12;
      const even = c % 2 === 0;
      const qx = even ? 0.92 : 0.56;
      const qz = even ? 0.56 : 0.92;
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          tBodyParts.push(boxG(qx, 0.96, qz, sx * (tW * 0.5 - qx * 0.5 + 0.12), cy, sz * (tW * 0.5 - qz * 0.5 + 0.12)));
        }
      }
    }
    const tBodyGeo = mergeGeometries(tBodyParts, false);

    // Recessed archer window slits & projecting timber eaves + arrow-slit shutters
    const slitParts = [];
    const tTimberParts = [
      boxG(tW + 1.05, 0.26, tW + 1.05, 0, tH - 2.12, 0), // overhanging timber eave plate
    ];
    for (const side of [-1, 1]) {
      slitParts.push(boxG(0.62, 1.35, 0.12, -1.45, tH - 3.9, side * (tW * 0.5 + 0.02)));
      slitParts.push(boxG(0.62, 1.35, 0.12, 1.45, tH - 3.9, side * (tW * 0.5 + 0.02)));
      slitParts.push(boxG(0.12, 1.35, 0.62, side * (tW * 0.5 + 0.02), tH - 3.9, 0));
      // Angled wooden defensive arrow-slit shutters propped above embrasures
      tTimberParts.push(boxG(0.76, 0.95, 0.10, -1.45, tH - 3.65, side * (tW * 0.5 + 0.22), side * 0.34));
      tTimberParts.push(boxG(0.76, 0.95, 0.10, 1.45, tH - 3.65, side * (tW * 0.5 + 0.22), side * 0.34));
      // Projecting timber rafter tails under pyramid roof eaves
      for (const rx of [-2.2, 0, 2.2]) {
        tTimberParts.push(boxG(0.18, 0.18, tW + 1.45, rx, tH - 2.26, 0));
      }
    }
    const tSlitGeo = mergeGeometries(slitParts, false);
    const tTimberGeo = mergeGeometries(tTimberParts, false);

    // True 3D corrugated-tile pyramid roof with 3D hip-ridge ribs & apex finial
    const tRoofGeo = buildTiledPyramidRoofGeo(tW, tW, 2.75, 0.65);
    tRoofGeo.translate(0, tH - 2.02, 0);

    const tBodyIM = new THREE.InstancedMesh(tBodyGeo, porosMat, towerTransforms.length);
    const tSlitIM = new THREE.InstancedMesh(tSlitGeo, darkSlitMat, towerTransforms.length);
    const tTimberIM = new THREE.InstancedMesh(tTimberGeo, timberMat, towerTransforms.length);
    const tRoofIM = new THREE.InstancedMesh(tRoofGeo, roofMat, towerTransforms.length);
    tBodyIM.castShadow = true; tBodyIM.receiveShadow = true;
    tSlitIM.castShadow = false; tSlitIM.userData.castShadow = false;
    tTimberIM.castShadow = false; tTimberIM.userData.castShadow = false;
    tRoofIM.castShadow = false; tRoofIM.userData.castShadow = false;

    towerTransforms.forEach((t, idx) => {
      dummy.position.set(t.x, t.y, t.z);
      dummy.rotation.set(0, t.rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      tBodyIM.setMatrixAt(idx, dummy.matrix);
      tSlitIM.setMatrixAt(idx, dummy.matrix);
      tTimberIM.setMatrixAt(idx, dummy.matrix);
      tRoofIM.setMatrixAt(idx, dummy.matrix);
    });
    group.add(tBodyIM, tSlitIM, tTimberIM, tRoofIM);
  }

  // Monumental Double-Tower Gatehouses (Dipylon, Sacred Gate, Piraeus Gate, etc.)
  // with projecting corner quoins, crenellated gallery parapets, archer slits & tall fluttering royal-blue & gold Athena Owl banners!
  const bannerGeo = buildBannerGeo(2.55, 7.6);
  for (const gs of gateSpecs) {
    const g = new THREE.Group();
    g.name = `gate-${gs.gate.id}`;
    const y = heightAt(gs.x, gs.z);
    g.position.set(gs.x, y, gs.z);
    g.rotation.y = gs.rotY;

    const gw = gs.gate.width;
    const isMajor = !!gs.gate.major;
    const tw = isMajor ? 8.2 : 6.2;
    const td = isMajor ? 9.6 : 7.5;
    const th = isMajor ? 15.0 : 12.2;

    // Flanking twin stone gate towers with 2-tier stepped stone plinths, ashlar courses, quoins & archer galleries
    for (const side of [-1, 1]) {
      const tx = side * (gw * 0.5 + tw * 0.45);
      // 2-tier stepped ashlar stone plinth base grounding tower cleanly into sloped terrain
      const plinthLower = new THREE.Mesh(new THREE.BoxGeometry(tw + 1.45, 5.2, td + 1.45), socleMat);
      plinthLower.position.set(tx, -1.6, 0);
      plinthLower.receiveShadow = true;
      g.add(plinthLower);

      const plinthUpper = new THREE.Mesh(new THREE.BoxGeometry(tw + 0.78, 1.55, td + 0.78), socleMat);
      plinthUpper.position.set(tx, 1.45, 0);
      plinthUpper.castShadow = true;
      plinthUpper.receiveShadow = true;
      g.add(plinthUpper);

      const plinthCap = new THREE.Mesh(new THREE.BoxGeometry(tw + 0.94, 0.24, td + 0.94), porosMat);
      plinthCap.position.set(tx, 2.28, 0);
      g.add(plinthCap);

      // Main dressed ashlar tower shaft
      const tower = new THREE.Mesh(new THREE.BoxGeometry(tw, th + 2.5, td), porosMat);
      tower.position.set(tx, th * 0.5 - 1.25, 0);
      tower.castShadow = true;
      tower.receiveShadow = true;
      g.add(tower);

      // Projecting alternating long/short stone corner quoins + stringcourses
      addTowerQuoins(g, socleMat, tw, th, td, tx, 0, 0);

      // Recessed dark archer embrasures & stone lintels on outer (-Z) & inner (+Z) tower faces
      for (const fz of [-1, 1]) {
        for (const sx of [-1.8, 1.8]) {
          const slit = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.65, 0.16), darkSlitMat);
          slit.position.set(tx + sx, th - 3.6, fz * (td * 0.5 + 0.03));
          g.add(slit);
          const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.24, 0.30), socleMat);
          lintel.position.set(tx + sx, th - 2.68, fz * (td * 0.5 + 0.09));
          g.add(lintel);
        }
      }

      // Overhanging timber eave fascia + projecting rafter tails + 3D corrugated-tile hipped pyramid roof
      const eave = new THREE.Mesh(new THREE.BoxGeometry(tw + 1.15, 0.30, td + 1.15), timberMat);
      eave.position.set(tx, th + 0.08, 0);
      g.add(eave);
      for (const rx of [-tw * 0.34, 0, tw * 0.34]) {
        const rafter = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.20, td + 1.55), timberMat);
        rafter.position.set(tx + rx, th - 0.08, 0);
        g.add(rafter);
      }

      const gateRoofGeo = buildTiledPyramidRoofGeo(tw, td, 3.35, 0.72);
      const roof = new THREE.Mesh(gateRoofGeo, roofMat);
      roof.position.set(tx, th + 0.20, 0);
      roof.castShadow = true;
      g.add(roof);

      // Tall fluttering royal-blue & gold Athena Owl banners on major gatehouses (Dipylon, Sacred, Piraeus, etc.)!
      if (isMajor) {
        for (const fz of [-1, 1]) {
          const bz = fz * (td * 0.5 + 0.46);
          // Projecting timber banner crossbar + bronze finials
          const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.85, 8), timberMat);
          bar.rotation.z = Math.PI / 2;
          bar.position.set(tx, th - 3.65, bz);
          g.add(bar);

          for (const ex of [-1.48, 1.48]) {
            const finial = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), bronzeMat);
            finial.position.set(tx + ex, th - 3.65, bz);
            g.add(finial);
          }

          // Projecting horizontal bracket arm tying banner rod into tower wall
          const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.62), timberMat);
          arm.position.set(tx, th - 3.65, fz * (td * 0.5 + 0.22));
          g.add(arm);

          // Animated royal-blue & gold Athenian Owl banner draped dramatically down tower face
          const banner = new THREE.Mesh(bannerGeo, bannerMat);
          banner.position.set(tx, th - 3.70, bz);
          if (fz < 0) banner.rotation.y = Math.PI;
          banner.castShadow = true;
          g.add(banner);
        }
      }
    }

    // Overhead bridge / lintel gallery spanning the gate passage + shadowed arch/lintel recess + crenellated battlements
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(gw + 2.2, 3.8, 6.6), porosMat);
    lintel.position.set(0, 8.6, 0);
    lintel.castShadow = true;
    lintel.receiveShadow = true;
    g.add(lintel);

    // Deeply recessed arched gate portal with 3D radiating stone voussoir arch, keystone & shadowed barrel-vault soffit
    const vaultSoffit = new THREE.Mesh(new THREE.BoxGeometry(gw + 0.2, 0.42, 6.2), darkSlitMat);
    vaultSoffit.position.set(0, 6.68, 0);
    g.add(vaultSoffit);
    for (const fz of [-1, 1]) {
      // Deeply recessed dark portal shadow frame
      const archShadow = new THREE.Mesh(new THREE.BoxGeometry(gw + 0.4, 0.65, 0.38), darkSlitMat);
      archShadow.position.set(0, 6.76, fz * 3.16);
      g.add(archShadow);
      // 3D segmented stone voussoir arch ring (7 radiating dressed ashlar arch stones!)
      const archR = gw * 0.52;
      const archCenterY = 5.45;
      const nVoussoirs = 7;
      for (let v = 0; v < nVoussoirs; v++) {
        const ang = Math.PI * (0.14 + (v / (nVoussoirs - 1)) * 0.72);
        const vx = Math.cos(ang) * archR;
        const vy = archCenterY + Math.sin(ang) * (archR * 0.42);
        const isKey = v === Math.floor(nVoussoirs / 2);
        const vw = isKey ? 0.96 : 0.82;
        const vh = isKey ? 1.05 : 0.78;
        const vd = isKey ? 0.68 : 0.54;
        const vStone = new THREE.Mesh(new THREE.BoxGeometry(vw, vh, vd), socleMat);
        vStone.position.set(vx, vy, fz * (isKey ? 3.48 : 3.38));
        vStone.rotation.z = ang - Math.PI * 0.5;
        vStone.castShadow = true;
        g.add(vStone);
      }
      // Flanking stepped stone impost corbel jambs
      for (const sx of [-1, 1]) {
        const corbel = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.05, 0.72), socleMat);
        corbel.position.set(sx * (gw * 0.48 - 0.22), 6.25, fz * 3.18);
        g.add(corbel);
      }
    }

    const galleryCornice = new THREE.Mesh(new THREE.BoxGeometry(gw + 2.4, 0.34, 7.1), socleMat);
    galleryCornice.position.set(0, 10.65, 0);
    g.add(galleryCornice);

    // Crenellated merlons crowning the overhead gate bridge on both outer & inner edges
    const nGateMerlons = Math.max(3, Math.round(gw / 2.2));
    for (const fz of [-1, 1]) {
      for (let m = 0; m < nGateMerlons; m++) {
        const mx = -gw * 0.44 + (m / Math.max(1, nGateMerlons - 1)) * gw * 0.88;
        const merlon = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.25, 0.62), porosMat);
        merlon.position.set(mx, 11.42, fz * 3.05);
        merlon.castShadow = true;
        g.add(merlon);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.16, 0.78), roofMat);
        cap.position.set(mx, 12.12, fz * 3.05);
        g.add(cap);
      }
    }

    // Central Aegean-blue banner hanging over the Dipylon & Sacred Gate arches!
    if (isMajor) {
      for (const fz of [-1, 1]) {
        const cb = new THREE.Mesh(bannerGeo, bannerMat);
        cb.scale.set(0.85, 0.72, 1.0);
        cb.position.set(0, 10.2, fz * 3.55);
        if (fz < 0) cb.rotation.y = Math.PI;
        cb.castShadow = true;
        g.add(cb);

        // Hanging round wooden defense shields (hoplite aspides w/ bronze rims & bosses) along gatehouse battlements!
        const shieldDiskGeo = new THREE.CylinderGeometry(0.56, 0.56, 0.10, 12);
        shieldDiskGeo.rotateX(Math.PI / 2);
        const shieldRimGeo = new THREE.TorusGeometry(0.55, 0.055, 6, 14);
        const shieldBossGeo = new THREE.SphereGeometry(0.14, 8, 6);
        for (const sx of [-gw * 0.36, -gw * 0.16, gw * 0.16, gw * 0.36]) {
          const shZ = fz * 3.44;
          const disk = new THREE.Mesh(shieldDiskGeo, timberMat);
          disk.position.set(sx, 11.35, shZ);
          disk.castShadow = false; disk.userData.castShadow = false;
          g.add(disk);
          const rim = new THREE.Mesh(shieldRimGeo, bronzeMat);
          rim.position.set(sx, 11.35, shZ + fz * 0.05);
          rim.castShadow = false; rim.userData.castShadow = false;
          g.add(rim);
          const boss = new THREE.Mesh(shieldBossGeo, bronzeMat);
          boss.position.set(sx, 11.35, shZ + fz * 0.08);
          boss.castShadow = false; boss.userData.castShadow = false;
          g.add(boss);
        }

        // Glowing bronze fire braziers / gatehouse signal lanterns on twin battlement corners & flanking portal jambs!
        const brazierPositions = [
          [-gw * 0.48, 10.85, fz * 3.15],
          [gw * 0.48, 10.85, fz * 3.15],
          [-gw * 0.48 - 1.1, 3.85, fz * (td * 0.5 + 0.55)],
          [gw * 0.48 + 1.1, 3.85, fz * (td * 0.5 + 0.55)],
        ];
        for (const [bx, by, bz] of brazierPositions) {
          // Bronze tripod stand + flared bronze fire bowl + animated flame plume
          const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.85, 6), bronzeMat);
          stand.position.set(bx, by + 0.42, bz);
          stand.castShadow = false; stand.userData.castShadow = false;
          g.add(stand);
          const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.24, 0.36, 8), bronzeMat);
          bowl.position.set(bx, by + 0.96, bz);
          bowl.castShadow = false; bowl.userData.castShadow = false;
          g.add(bowl);
          const flame = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.78, 6), flameMat);
          flame.position.set(bx, by + 1.46, bz);
          flame.castShadow = false; flame.userData.castShadow = false;
          g.add(flame);
        }
      }

      // Wood-and-rope supply hoist derrick projecting from the inner (+Z) Dipylon / Sacred Gate tower!
      const hx = gw * 0.5 + tw * 0.45;
      const hz = td * 0.5;
      const hoistParts = [
        boxG(0.24, 0.24, 3.1, hx, th - 1.8, hz + 1.45), // projecting timber hoist boom
        beamBetweenG([hx, th - 3.6, hz + 0.15], [hx, th - 1.85, hz + 2.15], 0.18, 0.18), // angled timber knee strut
        nonIdx(new THREE.CylinderGeometry(0.28, 0.28, 0.14, 10).rotateZ(Math.PI / 2).translate(hx, th - 2.18, hz + 2.75)), // pulley wheel
        boxG(0.07, 5.2, 0.07, hx, th - 4.75, hz + 2.75), // taut hoist rope
        boxG(1.15, 0.92, 1.05, hx, th - 7.65, hz + 2.75, 0, 0.22), // suspended wooden supply crate
      ];
      const hoistMesh = new THREE.Mesh(mergeGeometries(hoistParts, false), timberMat);
      hoistMesh.castShadow = false; hoistMesh.userData.castShadow = false;
      g.add(hoistMesh);
    }

    // Open bronze-studded heavy timber gate doors swung inward inside passage
    const doorLen = gw * 0.42;
    for (const side of [-1, 1]) {
      const doorX = side * (gw * 0.48);
      const doorZ = -gw * 0.22;
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.46, 6.4, doorLen), timberMat);
      door.position.set(doorX, 3.2, doorZ);
      door.castShadow = true;
      g.add(door);
      // Heavy bronze reinforcement bands + raised hemispherical bronze bosses/studs across timber leaves
      for (const by of [1.2, 3.2, 5.2]) {
        const band = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.22, doorLen - 0.12), bronzeMat);
        band.position.set(doorX, by, doorZ);
        g.add(band);
        // 4 raised bronze studs along each band on the passage-facing side
        for (let st = 0; st < 4; st++) {
          const sz = doorZ - doorLen * 0.36 + (st / 3) * (doorLen * 0.72);
          const stud = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), bronzeMat);
          stud.position.set(doorX - side * 0.28, by, sz);
          g.add(stud);
        }
      }
      // Heavy bronze gate-pull ring boss
      const ringBoss = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 6, 10), bronzeMat);
      ringBoss.rotation.y = Math.PI / 2;
      ringBoss.position.set(doorX - side * 0.30, 2.35, doorZ - doorLen * 0.28);
      g.add(ringBoss);
    }
    group.add(g);
  }

  // Batch-merge all static non-banner Mesh children by (material, castShadow) so 1,400+ wall/tower/gate/stud
  // meshes collapse into ~8 batched WebGPU draw calls with ZERO visual change!
  group.updateMatrixWorld(true);
  const buckets = new Map();
  const toRemove = [];
  const skipShadowMats = new Set([sharedMats.bronzeMat, sharedMats.darkSlitMat, sharedMats.timberMat]);
  const isLongWall = name.startsWith('long-wall-');

  group.traverse((obj) => {
    if (!obj.isMesh || obj.isInstancedMesh) return;
    if (obj.material === sharedMats.bannerMat || obj.material === sharedMats.flameMat) {
      obj.castShadow = false;
      obj.userData.castShadow = false;
      return;
    }
    const cs = !isLongWall && !skipShadowMats.has(obj.material) && obj.castShadow !== false && obj.userData.castShadow !== false;
    const key = `${obj.material.uuid}|${cs ? 1 : 0}`;
    if (!buckets.has(key)) buckets.set(key, { mat: obj.material, castShadow: cs, geos: [] });
    const raw = obj.geometry;
    const gClone = raw.index ? raw.toNonIndexed() : raw.clone();
    gClone.applyMatrix4(obj.matrixWorld);
    if (!gClone.attributes.normal) gClone.computeVertexNormals();
    if (!gClone.attributes.uv) {
      const n = gClone.attributes.position.count;
      gClone.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    }
    for (const k of Object.keys(gClone.attributes)) {
      if (k !== 'position' && k !== 'normal' && k !== 'uv') gClone.deleteAttribute(k);
    }
    buckets.get(key).geos.push(gClone);
    toRemove.push(obj);
  });

  for (const obj of toRemove) {
    if (obj.parent) obj.parent.remove(obj);
  }
  for (const b of buckets.values()) {
    if (!b.geos.length) continue;
    const merged = b.geos.length === 1 ? b.geos[0] : mergeGeometries(b.geos, false);
    if (!merged) continue;
    const m = new THREE.Mesh(merged, b.mat);
    m.castShadow = b.castShadow;
    m.userData.castShadow = b.castShadow;
    m.receiveShadow = true;
    m.name = `${name}:batched-${b.castShadow ? 'shadow' : 'fast'}`;
    group.add(m);
  }

  return group;
}

/** Build a pitched weathered-canvas tent geometry with catenary-sagging side slopes & open front flap. */
function buildRefugeeTentGeos() {
  const W = 4.2, L = 4.6, hWall = 1.05, hRidge = 2.65;
  const hw = W * 0.5, hl = L * 0.5;

  // Subdivided pitched canvas roof + side walls + back triangular gable (sagging gently between ridge & eaves)
  const canvasParts = [];
  const nx = 4, nz = 4;
  for (const sx of [-1, 1]) {
    const pt = (u, v) => {
      // u = 0..1 along length (-hl..+hl), v = 0..1 from eave (sx*hw, hWall) to ridge (0, hRidge)
      const z = -hl + u * L;
      const x = sx * hw * (1 - v);
      const sag = 0.14 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
      const y = hWall + (hRidge - hWall) * v - sag;
      return [x, y, z];
    };
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        const u0 = i / nx, u1 = (i + 1) / nx;
        const v0 = j / nz, v1 = (j + 1) / nz;
        if (sx > 0) {
          canvasParts.push(quadG(pt(u0, v0), pt(u1, v0), pt(u1, v1), pt(u0, v1), [u0, v0], [u1, v0], [u1, v1], [u0, v1]));
        } else {
          canvasParts.push(quadG(pt(u1, v0), pt(u0, v0), pt(u0, v1), pt(u1, v1), [u1, v0], [u0, v0], [u0, v1], [u1, v1]));
        }
      }
    }
    // Lower vertical canvas skirt walls (ground -> hWall)
    const z0 = -hl, z1 = hl;
    if (sx > 0) {
      canvasParts.push(quadG([hw, 0, z0], [hw, 0, z1], [hw, hWall, z1], [hw, hWall, z0], [0, 0], [1, 0], [1, 0.35], [0, 0.35]));
    } else {
      canvasParts.push(quadG([-hw, 0, z1], [-hw, 0, z0], [-hw, hWall, z0], [-hw, hWall, z1], [0, 0], [1, 0], [1, 0.35], [0, 0.35]));
    }
  }
  // Closed back wall (-Z)
  canvasParts.push(quadG([hw, 0, -hl], [-hw, 0, -hl], [-hw, hWall, -hl], [hw, hWall, -hl], [0, 0], [1, 0], [1, 0.35], [0, 0.35]));
  canvasParts.push(quadG([hw, hWall, -hl], [-hw, hWall, -hl], [0, hRidge, -hl], [0, hRidge, -hl], [0, 0.35], [1, 0.35], [0.5, 1], [0.5, 1]));
  // Front entry tied-back flaps (+Z) leaving dark open center doorway
  canvasParts.push(quadG([-hw, 0, hl], [-0.72, 0, hl], [-0.45, hWall + 0.55, hl], [-hw, hWall, hl], [0, 0], [0.35, 0], [0.35, 0.5], [0, 0.35]));
  canvasParts.push(quadG([0.72, 0, hl], [hw, 0, hl], [hw, hWall, hl], [0.45, hWall + 0.55, hl], [0.65, 0], [1, 0], [1, 0.35], [0.65, 0.5]));

  // Exposed timber A-frame poles, projecting ridge beam, lean-to windbreak, supply crates & firewood beside tent
  const timberParts = [
    boxG(0.14, 0.14, L + 0.72, 0, hRidge + 0.04, 0), // projecting ridge pole
    boxG(0.12, hRidge + 0.25, 0.12, 0, hRidge * 0.5, -hl - 0.08), // rear king post
    boxG(0.12, hRidge + 0.25, 0.12, 0, hRidge * 0.5, hl + 0.08),  // front king post
    boxG(0.10, hWall + 0.15, 0.10, -hw - 0.06, hWall * 0.5, -hl),
    boxG(0.10, hWall + 0.15, 0.10, hw + 0.06, hWall * 0.5, -hl),
    boxG(0.10, hWall + 0.15, 0.10, -hw - 0.06, hWall * 0.5, hl),
    boxG(0.10, hWall + 0.15, 0.10, hw + 0.06, hWall * 0.5, hl),
    // Side lean-to awning frame poles
    boxG(0.09, 1.55, 0.09, -hw - 1.15, 0.77, -0.85),
    boxG(0.09, 1.55, 0.09, -hw - 1.15, 0.77, 1.15),
    boxG(0.09, 0.09, 2.35, -hw - 1.15, 1.54, 0.15),
    // Supply crates, wooden barrel, stacked firewood bundle & leaning windbreak beside entrance
    boxG(0.88, 0.68, 0.74, hw + 0.68, 0.34, hl - 0.55),
    boxG(0.60, 0.50, 0.58, hw + 0.65, 0.92, hl - 0.50, 0, 0.25),
    nonIdx(new THREE.CylinderGeometry(0.32, 0.30, 0.86, 8).translate(hw + 1.38, 0.43, hl - 0.25)), // wooden supply cask
    boxG(0.95, 0.28, 0.44, -hw - 0.62, 0.14, hl - 0.40, 0, 0.14),
    boxG(0.88, 0.24, 0.36, -hw - 0.60, 0.38, hl - 0.40, 0, -0.08),
    // Clothesline poles & hanging weathered linen blanket between tent & windbreak
    boxG(0.08, 1.85, 0.08, hw + 1.85, 0.92, -0.45),
    boxG(0.05, 0.05, 2.35, hw + 1.85, 1.72, 0.65),
  ];
  // Side canvas lean-to shade flap + hanging camp cloth blanket on drying rack
  canvasParts.push(quadG(
    [-hw, hWall + 0.55, -0.95], [-hw, hWall + 0.55, 1.25],
    [-hw - 1.20, 1.52, 1.25], [-hw - 1.20, 1.52, -0.95],
    [0, 0], [1, 0], [1, 1], [0, 1],
  ));
  canvasParts.push(quadG(
    [hw + 1.88, 0.72, -0.10], [hw + 1.88, 0.72, 1.22],
    [hw + 1.85, 1.70, 1.22], [hw + 1.85, 1.70, -0.10],
    [0, 0], [1, 0], [1, 1], [0, 1],
  ));

  // Terracotta water/grain amphorae tucked beside refugee tents
  const clayParts = [
    nonIdx(new THREE.CylinderGeometry(0.20, 0.13, 0.64, 6).translate(hw + 0.45, 0.32, hl + 0.28)),
    nonIdx(new THREE.CylinderGeometry(0.17, 0.11, 0.52, 6).translate(hw + 0.82, 0.26, hl + 0.42)),
  ];

  return {
    canvasGeo: mergeGeometries(canvasParts, false),
    timberGeo: mergeGeometries(timberParts, false),
    clayGeo: mergeGeometries(clayParts, false),
  };
}

/** Build dense wartime 406 BCE refugee camp inside the Long Walls corridor & inner wall margins (Thucydides 2.17). */
function buildLongWallsRefugeeShelters(sharedMats) {
  const group = new THREE.Group();
  group.name = 'long-walls-refugee-shelters';
  const rnd = mulberry32(4060217);

  const timberMat = sharedMats.timberMat;
  const canvasMat = createRefugeeCanvasMaterial();
  const stoneMat = sharedMats.socleMat;
  const clayMat = sharedMats.roofMat;
  const flameMat = sharedMats.flameMat;
  const emberMat = new THREE.MeshBasicNodeMaterial({ color: 0xff5a14 });

  const longWallCount = 270;
  const innerWallCount = 90;
  const count = longWallCount + innerWallCount;
  const { canvasGeo, timberGeo, clayGeo } = buildRefugeeTentGeos();
  const canvasIM = new THREE.InstancedMesh(canvasGeo, canvasMat, count);
  const timberIM = new THREE.InstancedMesh(timberGeo, timberMat, count);
  const clayIM = new THREE.InstancedMesh(clayGeo, clayMat, count);
  canvasIM.castShadow = false; canvasIM.userData.castShadow = false; canvasIM.receiveShadow = true;
  timberIM.castShadow = false; timberIM.userData.castShadow = false;
  clayIM.castShadow = false; clayIM.userData.castShadow = false;

  // Campfire rings + wooden cooking tripods over 48 glowing campfires along the Long Walls corridor & inner wall camps
  const fireCount = 48;
  const ringParts = [];
  for (let s = 0; s < 10; s++) {
    const a = (s / 10) * Math.PI * 2;
    ringParts.push(boxG(0.32, 0.26, 0.28, Math.cos(a) * 0.72, 0.12, Math.sin(a) * 0.72, 0, a));
  }
  const fireRingGeo = mergeGeometries(ringParts, false);
  const tripodParts = [];
  for (let a = 0; a < 3; a++) {
    const ang = (a / 3) * Math.PI * 2;
    tripodParts.push(beamBetweenG([Math.cos(ang) * 0.88, 0.0, Math.sin(ang) * 0.88], [0, 1.55, 0], 0.08, 0.08));
  }
  tripodParts.push(nonIdx(new THREE.SphereGeometry(0.28, 8, 6).translate(0, 0.86, 0))); // suspended cooking pot
  const tripodGeo = mergeGeometries(tripodParts, false);
  const emberGeo = nonIdx(new THREE.CylinderGeometry(0.58, 0.64, 0.14, 10).translate(0, 0.08, 0));
  const flameGeo = mergeGeometries([
    nonIdx(new THREE.ConeGeometry(0.38, 1.05, 7).translate(0, 0.58, 0)),
    nonIdx(new THREE.ConeGeometry(0.24, 0.78, 6).translate(0.18, 0.44, 0.10)),
    nonIdx(new THREE.ConeGeometry(0.22, 0.70, 6).translate(-0.16, 0.40, -0.08)),
  ], false);

  const ringIM = new THREE.InstancedMesh(fireRingGeo, stoneMat, fireCount);
  const tripodIM = new THREE.InstancedMesh(tripodGeo, timberMat, fireCount);
  const emberIM = new THREE.InstancedMesh(emberGeo, emberMat, fireCount);
  const flameIM = new THREE.InstancedMesh(flameGeo, flameMat, fireCount);
  ringIM.castShadow = false; ringIM.userData.castShadow = false;
  tripodIM.castShadow = false; tripodIM.userData.castShadow = false;
  emberIM.castShadow = false; emberIM.userData.castShadow = false;
  flameIM.castShadow = false; flameIM.userData.castShadow = false;

  const tentPalette = [0xe4d5b7, 0xd4be97, 0xc7aa82, 0xceb38e, 0xbc8c68, 0x9aa49e, 0xdccaa8, 0xb89672];
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const north = LONG_WALLS.north;
  const south = LONG_WALLS.south;
  let fIdx = 0;

  // 1) Dense refugee shanties & pitched tents inside the Long Walls corridor (first ~2.5 km from Piraeus Gate)
  for (let i = 0; i < longWallCount; i++) {
    const useNorth = i % 2 === 0;
    const pts = useNorth ? north : south;
    const segIdx = i % 3;
    const t = rnd();
    const p0 = pts[segIdx], p1 = pts[segIdx + 1];
    const dx = p1[0] - p0[0], dz = p1[1] - p0[1];
    const len = Math.hypot(dx, dz);
    const nx = -dz / len, nz = dx / len;
    const inward = useNorth ? -1 : 1; // Tuck inside the protected Long Walls corridor
    const offset = (5.0 + rnd() * 24.0) * inward;
    const x = p0[0] + dx * t + nx * offset;
    const z = p0[1] + dz * t + nz * offset;
    const y = heightAt(x, z);
    const rotY = -Math.atan2(dz, dx) + (rnd() - 0.5) * 0.45;
    const s = 0.78 + rnd() * 0.48;

    dummy.position.set(x, y - 0.08, z);
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    canvasIM.setMatrixAt(i, dummy.matrix);
    timberIM.setMatrixAt(i, dummy.matrix);
    clayIM.setMatrixAt(i, dummy.matrix);

    col.setHex(tentPalette[Math.floor(rnd() * tentPalette.length)]);
    canvasIM.setColorAt(i, col);

    if (i % 7 === 0 && fIdx < fireCount - 10) {
      const fx = x + nx * (4.0 * inward);
      const fz = z + nz * (4.0 * inward);
      const fy = heightAt(fx, fz);
      dummy.position.set(fx, fy, fz);
      dummy.rotation.set(0, rnd() * Math.PI * 2, 0);
      dummy.scale.set(1.0, 1.0, 1.0);
      dummy.updateMatrix();
      ringIM.setMatrixAt(fIdx, dummy.matrix);
      tripodIM.setMatrixAt(fIdx, dummy.matrix);
      emberIM.setMatrixAt(fIdx, dummy.matrix);
      flameIM.setMatrixAt(fIdx, dummy.matrix);
      fIdx++;
    }
  }

  // 2) Wartime Dekeleian-War refugee shelters tucked along inner margins of the Themistoclean Wall
  const ring = THEMISTOCLEAN_WALL_RING;
  for (let j = 0; j < innerWallCount; j++) {
    const idx = longWallCount + j;
    const seg = Math.floor(rnd() * ring.length);
    const p0 = ring[seg];
    const p1 = ring[(seg + 1) % ring.length];
    const t = 0.14 + rnd() * 0.72; // avoid gatehouses at vertices
    const dx = p1[0] - p0[0], dz = p1[1] - p0[1];
    const len = Math.hypot(dx, dz) || 1;
    // Clockwise ring -> inward normal is (-dz/len, dx/len)
    const ix = -dz / len, iz = dx / len;
    const offset = 5.2 + rnd() * 3.4;
    const x = p0[0] + dx * t + ix * offset;
    const z = p0[1] + dz * t + iz * offset;
    const y = heightAt(x, z);
    const rotY = -Math.atan2(dz, dx) + (rnd() - 0.5) * 0.30;
    const s = 0.72 + rnd() * 0.36;

    dummy.position.set(x, y - 0.08, z);
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    canvasIM.setMatrixAt(idx, dummy.matrix);
    timberIM.setMatrixAt(idx, dummy.matrix);
    clayIM.setMatrixAt(idx, dummy.matrix);

    col.setHex(tentPalette[Math.floor(rnd() * tentPalette.length)]);
    canvasIM.setColorAt(idx, col);

    if (j % 9 === 0 && fIdx < fireCount) {
      const fx = x + ix * 3.2;
      const fz = z + iz * 3.2;
      const fy = heightAt(fx, fz);
      dummy.position.set(fx, fy, fz);
      dummy.rotation.set(0, rnd() * Math.PI * 2, 0);
      dummy.scale.set(0.9, 0.9, 0.9);
      dummy.updateMatrix();
      ringIM.setMatrixAt(fIdx, dummy.matrix);
      tripodIM.setMatrixAt(fIdx, dummy.matrix);
      emberIM.setMatrixAt(fIdx, dummy.matrix);
      flameIM.setMatrixAt(fIdx, dummy.matrix);
      fIdx++;
    }
  }

  canvasIM.instanceColor.needsUpdate = true;
  for (const im of [canvasIM, timberIM, clayIM, ringIM, tripodIM, emberIM, flameIM]) {
    im.castShadow = false;
    im.userData.castShadow = false;
  }
  group.add(canvasIM, timberIM, clayIM, ringIM, tripodIM, emberIM, flameIM);
  return group;
}

/**
 * Lush wall-base creeping ivy & Mediterranean climbing foliage hugging the outer stone socle foot
 * of the Themistoclean Wall around Dipylon Gate, Sacred Gate & Eriai Gate (View 9!).
 * Strictly `castShadow = false` for zero shadow-pass FPS overhead.
 */
function buildWallBaseCreepingIvy() {
  const g = new THREE.Group();
  g.name = 'themistoclean-wall-base-ivy';

  const ivyMat = new THREE.MeshStandardNodeMaterial({ color: 0x2a491c, roughness: 0.84, metalness: 0.0 });
  const n = mx_noise_float(positionWorld.mul(2.6)).mul(0.5).add(0.5);
  ivyMat.colorNode = mix(color(0x1b3211), color(0x46682a), n);

  // Sculpted organic creeping ivy patch cluster climbing 0..3.6m up the stone socle
  const parts = [];
  const specs = [
    [-1.1, 0.35, 0.25, 0.72, 0.55, 0.42],
    [ 0.0, 0.42, 0.28, 0.88, 0.65, 0.46],
    [ 1.1, 0.32, 0.22, 0.70, 0.52, 0.40],
    [-0.5, 1.12, 0.18, 0.64, 0.78, 0.36],
    [ 0.5, 1.28, 0.16, 0.60, 0.86, 0.34],
    [ 0.0, 2.05, 0.14, 0.56, 0.92, 0.30],
    [-0.3, 2.85, 0.12, 0.42, 0.74, 0.26],
  ];
  for (const [x, y, z, sx, sy, sz] of specs) {
    const c = new THREE.DodecahedronGeometry(0.55, 1);
    c.scale(sx, sy, sz);
    c.translate(x, y, z);
    parts.push(nonIdx(c));
  }
  const ivyGeo = mergeGeometries(parts, false);

  const rnd = mulberry32(406909);
  const mats = [];
  const dummy = new THREE.Object3D();

  // Place along the outer face of NW wall stretches visible in V9:
  // idx 0->1 (Dipylon -> Eriai), idx 1->2, and idx 21->0 (Sacred -> Dipylon), idx 20->21
  const segPairs = [[0, 1], [1, 2], [21, 0], [20, 21]];
  for (const [i0, i1] of segPairs) {
    const p0 = THEMISTOCLEAN_WALL_RING[i0];
    const p1 = THEMISTOCLEAN_WALL_RING[i1];
    if (!p0 || !p1) continue;
    const dx = p1[0] - p0[0];
    const dz = p1[1] - p0[1];
    const len = Math.hypot(dx, dz);
    if (len < 10) continue;
    // Clockwise ring -> outward normal is (dz/len, -dx/len)
    const ox = dz / len, oz = -dx / len;
    const rotY = Math.atan2(ox, oz);
    const nClusters = Math.max(4, Math.floor(len / 9.5));
    for (let k = 0; k < nClusters; k++) {
      const t = (k + 0.5 + (rnd() - 0.5) * 0.4) / nClusters;
      // Keep gate openings clear near segment endpoints
      if (t < 0.08 || t > 0.92) continue;
      const wx = p0[0] + dx * t + ox * 1.72;
      const wz = p0[1] + dz * t + oz * 1.72;
      const wy = heightAt(wx, wz);
      dummy.position.set(wx, wy - 0.10, wz);
      dummy.rotation.set(0, rotY + (rnd() - 0.5) * 0.14, 0);
      const sx = 0.85 + rnd() * 0.65;
      const sy = 0.72 + rnd() * 0.78;
      dummy.scale.set(sx, sy, 0.85 + rnd() * 0.35);
      dummy.updateMatrix();
      mats.push(dummy.matrix.clone());
    }
  }

  if (mats.length) {
    const ivyIM = new THREE.InstancedMesh(ivyGeo, ivyMat, mats.length);
    ivyIM.castShadow = false;
    ivyIM.userData.castShadow = false;
    ivyIM.receiveShadow = true;
    mats.forEach((m, i) => ivyIM.setMatrixAt(i, m));
    ivyIM.instanceMatrix.needsUpdate = true;
    g.add(ivyIM);
  }
  return g;
}

export function buildAthensFortifications() {
  const root = new THREE.Group();
  root.name = 'athens-406bce-fortifications';

  const gateMap = new Map(HISTORIC_GATES.map((g) => [g.idx, g]));
  const sharedMats = {
    socleMat: createWallStoneSocleMaterial(),
    mudbrickMat: createWallMudbrickMaterial(),
    porosMat: createGateAshlarMaterial(),
    roofMat: createWallRoofTileMaterial(),
    timberMat: createWallTimberMaterial(),
    bronzeMat: bronzeMaterial(),
    darkSlitMat: new THREE.MeshStandardNodeMaterial({ color: 0x352a22, roughness: 0.94, metalness: 0.0 }),
    bannerMat: createAthenianBannerMaterial(),
    flameMat: createCampfireFlameMaterial(),
  };

  // 1. ~6.5 km Themistoclean City Wall + 9 Historic Gates + Towers + Battlements & Banners
  root.add(buildFortificationPolyline(THEMISTOCLEAN_WALL_RING, {
    closed: true,
    gateIndices: gateMap,
    towerSpacing: 56,
    wallH: 7.4,
    thick: 3.2,
    name: 'themistoclean-city-wall',
    sharedMats,
  }));

  // 2. North, Middle/South & Phaleric Long Walls stretching SW to Piraeus & Phaleron!
  root.add(buildFortificationPolyline(LONG_WALLS.north, {
    closed: false, towerSpacing: 95, wallH: 8.2, thick: 3.6, name: 'long-wall-north', doubleBattlements: true, sharedMats,
  }));
  root.add(buildFortificationPolyline(LONG_WALLS.south, {
    closed: false, towerSpacing: 95, wallH: 8.2, thick: 3.6, name: 'long-wall-south', doubleBattlements: true, sharedMats,
  }));
  root.add(buildFortificationPolyline(LONG_WALLS.phaleric, {
    closed: false, towerSpacing: 120, wallH: 7.0, thick: 3.2, name: 'long-wall-phaleric', doubleBattlements: true, sharedMats,
  }));

  // 3. Dense wartime 406 BCE pitched-canvas refugee camps with glowing campfires between the Long Walls & inner wall margins
  root.add(buildLongWallsRefugeeShelters(sharedMats));

  // 4. Lush wall-base creeping ivy along Dipylon, Sacred & Eriai wall socles (View 9!)
  root.add(buildWallBaseCreepingIvy());

  return root;
}
