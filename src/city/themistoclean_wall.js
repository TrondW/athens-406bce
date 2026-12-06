// Themistoclean City Wall (~6.5 km circuit), 9 Historic Gates, Square Towers & Long Walls to Piraeus
// Historically grounded 406 BCE construction: rough stone socle + plastered sun-dried mudbrick ramparts,
// crenellated battlements, timber wall-walk brackets, quoin-dressed double-tower gates with Aegean-blue
// Athenian banners, and wartime pitched-canvas refugee encampments with campfires (Thucydides 2.17).
import * as THREE from 'three/webgpu';
import {
  color, vec3, float, uv, positionLocal, positionWorld, normalWorldGeometry,
  cameraViewMatrix, transformNormalByViewMatrix, time,
  mix, smoothstep, clamp, abs, fract, floor, sin, cos, bumpMap, mx_noise_float, mx_fractal_noise_float,
} from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { marbleMaterial } from '../materials/marble.js';
import { bronzeMaterial } from '../materials/metal.js';
import { getPbrSet, sampleTriplanarPbr, perturbWorldNormal } from '../materials/pbr_textures.js';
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

  // Aegean cobalt blue field + gilded ochre-gold Greek border bands + central golden emblem ring
  const aegeanDeep = color(0x16467e);
  const aegeanMid = color(0x215ea3);
  const goldTrim = color(0xdca83c);

  const sideBorder = smoothstep(0.08, 0.11, u).mul(float(1.0).sub(smoothstep(0.14, 0.17, u)))
    .add(smoothstep(0.83, 0.86, u).mul(float(1.0).sub(smoothstep(0.89, 0.92, u))));
  const hemBorder = smoothstep(0.14, 0.17, v).mul(float(1.0).sub(smoothstep(0.21, 0.24, v)))
    .add(smoothstep(0.86, 0.88, v).mul(float(1.0).sub(smoothstep(0.91, 0.93, v))));

  // Stylized Athenian golden wreath / owl medallion centered on upper-middle banner
  const du = u.sub(0.5).mul(1.0);
  const dv = v.sub(0.58).mul(2.2);
  const rad = du.mul(du).add(dv.mul(dv)).sqrt();
  const wreathRing = smoothstep(0.22, 0.25, rad).mul(float(1.0).sub(smoothstep(0.29, 0.32, rad)));
  const owlCore = float(1.0).sub(smoothstep(0.10, 0.14, rad));
  const goldMask = clamp(sideBorder.add(hemBorder).add(wreathRing).add(owlCore.mul(0.85)), 0.0, 1.0);

  let col = mix(aegeanDeep, aegeanMid, clothNoise.mul(0.6).add(v.mul(0.25)));
  col = mix(col, goldTrim, goldMask);
  col = col.mul(float(0.92).add(weave).add(clothNoise.mul(0.10)));

  mat.colorNode = col;
  mat.roughnessNode = clamp(mix(float(0.82), float(0.46), goldMask), 0.38, 0.92);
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

/** Photographic 2K PBR lower stone socle (`rock_boulder_dry` + `marble_cliff_01` with masonry courses). */
function createWallStoneSocleMaterial() {
  const rockPbr = getPbrSet('rock_boulder_dry');
  const cliffPbr = getPbrSet('marble_cliff_01');
  const mat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.86, metalness: 0.0 });
  mat.name = 'themistoclean-wall-socle-pbr';

  const wp = positionWorld;
  const nW = normalWorldGeometry;
  const rock = sampleTriplanarPbr(rockPbr, wp, nW, 0.22, 0.88);
  const cliff = sampleTriplanarPbr(cliffPbr, wp, nW, 0.16, 0.78);
  const nMacro = mx_fractal_noise_float(wp.mul(0.10), 2, 2.0, 0.5).mul(0.5).add(0.5);

  // Horizontal polygonal/ashlar stone courses every 0.62m
  const cFrac = fract(wp.y.div(0.62));
  const cJoint = smoothstep(0.0, 0.075, cFrac).mul(smoothstep(0.0, 0.075, float(1.0).sub(cFrac)));

  let col = mix(rock.diff, cliff.diff, nMacro.mul(0.45))
    .mul(vec3(1.10, 1.04, 0.94))
    .mul(float(0.72).add(cJoint.mul(0.28)));
  const ao = mix(rock.ao, cliff.ao, nMacro.mul(0.45));
  col = col.mul(float(0.72).add(ao.mul(0.32)));

  const nPertW = perturbWorldNormal(nW, mix(rock.normalDelta, cliff.normalDelta, nMacro.mul(0.45)), 0.80);
  mat.colorNode = col;
  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  mat.roughnessNode = clamp(mix(rock.rough, cliff.rough, nMacro.mul(0.45)).add(0.08), 0.62, 0.96);
  return mat;
}

/** Photographic 2K PBR weathered plaster-over-mudbrick rampart (`clay_plaster` + `damaged_plaster`). */
function createWallMudbrickMaterial() {
  const clayPbr = getPbrSet('clay_plaster');
  const dmgPbr = getPbrSet('damaged_plaster');
  const mat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.90, metalness: 0.0 });
  mat.name = 'themistoclean-wall-mudbrick-pbr';

  const wp = positionWorld;
  const nW = normalWorldGeometry;
  const base = sampleTriplanarPbr(clayPbr, wp, nW, 0.22, 0.70);
  const dmg = sampleTriplanarPbr(dmgPbr, wp, nW, 0.26, 0.88);
  const nMacro = mx_fractal_noise_float(wp.mul(0.09), 3, 2.0, 0.5).mul(0.5).add(0.5);
  const streak = mx_noise_float(vec3(wp.x.mul(1.2), wp.y.mul(0.10), wp.z.mul(1.2))).mul(0.5).add(0.5);

  const dmgMask = smoothstep(0.42, 0.76, nMacro).mul(0.68);
  // Lift sun-dried plaster-over-mudbrick into warm sunlit Attic sandstone-ochre (never dark mud-brown!)
  const rawMud = mix(base.diff, dmg.diff, dmgMask);
  let col = mix(vec3(0.76, 0.67, 0.54), rawMud.mul(float(1.72)), float(0.72));
  const ao = mix(base.ao, dmg.ao, dmgMask);
  col = col.mul(float(0.80).add(ao.mul(0.24)));

  // Subtle horizontal sun-dried mudbrick lift courses every 0.45m + vertical weathering streaks
  const bFrac = fract(wp.y.div(0.45));
  const bLine = smoothstep(0.0, 0.06, bFrac).mul(smoothstep(0.0, 0.06, float(1.0).sub(bFrac)));
  col = col.mul(float(0.90).add(bLine.mul(0.10))).mul(float(0.88).add(streak.mul(0.16)));

  const nPertW = perturbWorldNormal(nW, mix(base.normalDelta, dmg.normalDelta, dmgMask), 0.72);
  mat.colorNode = col;
  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  mat.roughnessNode = clamp(mix(base.rough, dmg.rough, dmgMask).add(0.10), 0.74, 0.97);
  return mat;
}

/** Photographic 2K PBR dressed ashlar poros masonry for towers & monumental gatehouses. */
function createGateAshlarMaterial() {
  const cliffPbr = getPbrSet('marble_cliff_01');
  const marblePbr = getPbrSet('marble_01');
  const mat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.78, metalness: 0.0 });
  mat.name = 'themistoclean-gate-ashlar-pbr';

  const wp = positionWorld;
  const nW = normalWorldGeometry;
  const cliff = sampleTriplanarPbr(cliffPbr, wp, nW, 0.20, 0.74);
  const marb = sampleTriplanarPbr(marblePbr, wp, nW, 0.24, 0.56);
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
  const blockTone = float(0.88).add(mx_noise_float(vec3(colIdx.mul(2.1), rowIdx.mul(3.3), float(1.9))).mul(0.5).add(0.5).mul(0.22));

  let col = mix(cliff.diff, marb.diff, float(0.35).add(nMacro.mul(0.20)))
    .mul(vec3(1.18, 1.09, 0.94))
    .mul(blockTone)
    .mul(float(0.66).add(ashlarMask.mul(0.34)));
  const ao = mix(cliff.ao, marb.ao, float(0.4));
  col = col.mul(float(0.74).add(ao.mul(0.30)));

  const nPertW = perturbWorldNormal(nW, mix(cliff.normalDelta, marb.normalDelta, float(0.35)), 0.72);
  mat.colorNode = col;
  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  mat.roughnessNode = clamp(mix(cliff.rough, marb.rough, float(0.35)).add(float(1.0).sub(ashlarMask).mul(0.16)).add(0.06), 0.56, 0.96);
  return mat;
}

/** Photographic 2K PBR terracotta tiles for fortification towers & merlon coping (`clay_roof_tiles_02`). */
function createWallRoofTileMaterial() {
  const tilePbr = getPbrSet('clay_roof_tiles_02');
  const mat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.76, metalness: 0.0 });
  mat.name = 'themistoclean-wall-terracotta-pbr';

  const wp = positionWorld;
  const nW = normalWorldGeometry;
  const s = sampleTriplanarPbr(tilePbr, wp, nW, 0.36, 0.85);
  const nPertW = perturbWorldNormal(nW, s.normalDelta, 0.76);
  mat.colorNode = s.diff.mul(vec3(1.12, 1.02, 0.94)).mul(float(0.76).add(s.ao.mul(0.28)));
  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  mat.roughnessNode = clamp(s.rough.add(0.06), 0.50, 0.95);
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

  const { socleMat, mudbrickMat, porosMat, roofMat, timberMat, bronzeMat, darkSlitMat, bannerMat } = sharedMats;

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
      segTransforms.push({ x: mx, y, z: mz, rotY, len: stepLen + 0.8 });

      distSinceTower += stepLen;
      if (distSinceTower >= towerSpacing && s < steps - 1) {
        distSinceTower = 0;
        towerTransforms.push({ x: mx, y, z: mz, rotY });
      }
    }
  }

  // Instanced curtain wall segments:
  // 1) Stone socle + upper limestone cornice ledge
  // 2) Mudbrick rampart + lower breastwork + crenellated merlons (5 merlons per ~18m segment!)
  // 3) Terracotta coping tiles crowning each merlon
  // 4) Timber wall-walk brackets (corbels) + inner planked patrol deck (parodos)
  const dummy = new THREE.Object3D();
  const socleGeo = mergeGeometries([
    boxG(1.0, 7.0, thick + 0.55, 0, -1.5, 0),
    boxG(1.0, 0.34, thick + 0.42, 0, 2.0 + wallH - 0.15, 0), // projecting stone cornice under battlements
  ], false);

  const rampartParts = [
    boxG(1.0, wallH, thick, 0, 2.0 + wallH * 0.5, 0),
  ];
  const copingParts = [];
  const battlementSides = doubleBattlements ? [-1, 1] : [-1]; // -Z is outward on clockwise ring
  const nMerlons = 5;
  for (const bSide of battlementSides) {
    const bz = bSide * (thick * 0.5 - 0.34);
    // Continuous lower breastwork wall (0.72m high)
    rampartParts.push(boxG(1.0, 0.72, 0.68, 0, 2.0 + wallH + 0.36, bz));
    // Spaced crenellated merlons rising another 1.32m above breastwork
    for (let m = 0; m < nMerlons; m++) {
      const mx = -0.5 + (m + 0.5) / nMerlons;
      const mw = 0.56 / nMerlons; // ~2.0m wide merlon with ~1.6m embrasure gap
      rampartParts.push(boxG(mw, 1.32, 0.72, mx, 2.0 + wallH + 0.72 + 0.66, bz));
      copingParts.push(boxG(mw + 0.016, 0.20, 0.90, mx, 2.0 + wallH + 2.14, bz));
    }
  }
  const rampartGeo = mergeGeometries(rampartParts, false);
  const copingGeo = mergeGeometries(copingParts, false);

  // Projecting timber wall-walk brackets + planked patrol deck along inner (+Z) side & outer timber stringers
  const walkParts = [];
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
    // Outer wall-walk timber corbel ends projecting cleanly below outer cornice
    walkParts.push(boxG(0.024, 0.28, 0.72, bx, 2.0 + wallH - 0.52, -(thick * 0.5 + 0.22)));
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

    // Recessed archer window slits & timber roof eaves
    const slitParts = [];
    for (const side of [-1, 1]) {
      slitParts.push(boxG(0.62, 1.35, 0.12, -1.45, tH - 3.9, side * (tW * 0.5 + 0.02)));
      slitParts.push(boxG(0.62, 1.35, 0.12, 1.45, tH - 3.9, side * (tW * 0.5 + 0.02)));
      slitParts.push(boxG(0.12, 1.35, 0.62, side * (tW * 0.5 + 0.02), tH - 3.9, 0));
    }
    const tSlitGeo = mergeGeometries(slitParts, false);

    const tRoofGeo = nonIdx(new THREE.ConeGeometry(5.55, 2.55, 4));
    tRoofGeo.rotateY(Math.PI / 4);
    tRoofGeo.translate(0, tH - 0.95, 0);

    const tBodyIM = new THREE.InstancedMesh(tBodyGeo, porosMat, towerTransforms.length);
    const tSlitIM = new THREE.InstancedMesh(tSlitGeo, darkSlitMat, towerTransforms.length);
    const tRoofIM = new THREE.InstancedMesh(tRoofGeo, roofMat, towerTransforms.length);
    tBodyIM.castShadow = true; tBodyIM.receiveShadow = true;
    tSlitIM.castShadow = false; tSlitIM.userData.castShadow = false;
    tRoofIM.castShadow = false; tRoofIM.userData.castShadow = false;

    towerTransforms.forEach((t, idx) => {
      dummy.position.set(t.x, t.y, t.z);
      dummy.rotation.set(0, t.rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      tBodyIM.setMatrixAt(idx, dummy.matrix);
      tSlitIM.setMatrixAt(idx, dummy.matrix);
      tRoofIM.setMatrixAt(idx, dummy.matrix);
    });
    group.add(tBodyIM, tSlitIM, tRoofIM);
  }

  // Monumental Double-Tower Gatehouses (Dipylon, Sacred Gate, Piraeus Gate, etc.)
  // with projecting corner quoins, crenellated gallery parapets, archer slits & hanging Aegean-blue Athenian banners!
  const bannerGeo = buildBannerGeo(2.15, 5.6);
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

      // Overhanging timber eave fascia + pitched terracotta hipped roof
      const eave = new THREE.Mesh(new THREE.BoxGeometry(tw + 0.9, 0.28, td + 0.9), timberMat);
      eave.position.set(tx, th + 0.08, 0);
      g.add(eave);

      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(tw, td) * 0.78, 3.0, 4), roofMat);
      roof.rotation.y = Math.PI / 4;
      roof.position.set(tx, th + 1.68, 0);
      roof.castShadow = true;
      g.add(roof);

      // Hanging Aegean-blue Athenian banners on major gatehouses (Dipylon, Sacred, Piraeus, etc.)!
      if (isMajor) {
        for (const fz of [-1, 1]) {
          const bz = fz * (td * 0.5 + 0.42);
          // Projecting timber banner crossbar + bronze finials
          const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.35, 8), timberMat);
          bar.rotation.z = Math.PI / 2;
          bar.position.set(tx, th - 4.85, bz);
          g.add(bar);

          for (const ex of [-1.22, 1.22]) {
            const finial = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), bronzeMat);
            finial.position.set(tx + ex, th - 4.85, bz);
            g.add(finial);
          }

          // Projecting horizontal bracket arm tying banner rod into tower wall
          const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.55), timberMat);
          arm.position.set(tx, th - 4.85, fz * (td * 0.5 + 0.20));
          g.add(arm);

          // Animated Aegean-blue Athenian banner draped below rod
          const banner = new THREE.Mesh(bannerGeo, bannerMat);
          banner.position.set(tx, th - 4.90, bz);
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

    // Shadowed recessed gate vault soffit, corbelled architrave & projecting keystone lintel trim on both facades
    const vaultSoffit = new THREE.Mesh(new THREE.BoxGeometry(gw + 0.2, 0.36, 6.1), darkSlitMat);
    vaultSoffit.position.set(0, 6.68, 0);
    g.add(vaultSoffit);
    for (const fz of [-1, 1]) {
      // Recessed shadowed architrave band & projecting dressed stone lintel/corbel brackets
      const archShadow = new THREE.Mesh(new THREE.BoxGeometry(gw + 0.4, 0.55, 0.28), darkSlitMat);
      archShadow.position.set(0, 6.82, fz * 3.24);
      g.add(archShadow);
      const lintelBeam = new THREE.Mesh(new THREE.BoxGeometry(gw + 1.6, 0.56, 0.48), socleMat);
      lintelBeam.position.set(0, 7.22, fz * 3.36);
      lintelBeam.castShadow = true;
      g.add(lintelBeam);
      // Central projecting keystone & flanking stepped corbel jambs
      const keystone = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.88, 0.56), socleMat);
      keystone.position.set(0, 7.24, fz * 3.44);
      g.add(keystone);
      for (const sx of [-1, 1]) {
        const corbel = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.95, 0.65), socleMat);
        corbel.position.set(sx * (gw * 0.48 - 0.22), 6.35, fz * 3.12);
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
      }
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

  // Exposed timber A-frame poles, projecting ridge beam, eave poles & wooden crate beside tent
  const timberParts = [
    boxG(0.14, 0.14, L + 0.65, 0, hRidge + 0.04, 0), // projecting ridge pole
    boxG(0.12, hRidge + 0.25, 0.12, 0, hRidge * 0.5, -hl - 0.08), // rear king post
    boxG(0.12, hRidge + 0.25, 0.12, 0, hRidge * 0.5, hl + 0.08),  // front king post
    boxG(0.10, hWall + 0.15, 0.10, -hw - 0.06, hWall * 0.5, -hl),
    boxG(0.10, hWall + 0.15, 0.10, hw + 0.06, hWall * 0.5, -hl),
    boxG(0.10, hWall + 0.15, 0.10, -hw - 0.06, hWall * 0.5, hl),
    boxG(0.10, hWall + 0.15, 0.10, hw + 0.06, hWall * 0.5, hl),
    // Supply crate stacked beside entrance
    boxG(0.85, 0.65, 0.72, hw + 0.65, 0.32, hl - 0.55),
    boxG(0.58, 0.48, 0.56, hw + 0.62, 0.88, hl - 0.50, 0, 0.25),
  ];

  return {
    canvasGeo: mergeGeometries(canvasParts, false),
    timberGeo: mergeGeometries(timberParts, false),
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
  const flameMat = createCampfireFlameMaterial();
  const emberMat = new THREE.MeshBasicNodeMaterial({ color: 0xff5a14 });

  const longWallCount = 270;
  const innerWallCount = 90;
  const count = longWallCount + innerWallCount;
  const { canvasGeo, timberGeo } = buildRefugeeTentGeos();
  const canvasIM = new THREE.InstancedMesh(canvasGeo, canvasMat, count);
  const timberIM = new THREE.InstancedMesh(timberGeo, timberMat, count);
  canvasIM.castShadow = false; canvasIM.userData.castShadow = false; canvasIM.receiveShadow = true;
  timberIM.castShadow = false; timberIM.userData.castShadow = false;

  // Campfire rings (48 glowing campfires along the Long Walls corridor & inner wall camps)
  const fireCount = 48;
  const ringParts = [];
  for (let s = 0; s < 10; s++) {
    const a = (s / 10) * Math.PI * 2;
    ringParts.push(boxG(0.32, 0.26, 0.28, Math.cos(a) * 0.72, 0.12, Math.sin(a) * 0.72, 0, a));
  }
  const fireRingGeo = mergeGeometries(ringParts, false);
  const emberGeo = nonIdx(new THREE.CylinderGeometry(0.58, 0.64, 0.14, 10).translate(0, 0.08, 0));
  const flameGeo = mergeGeometries([
    nonIdx(new THREE.ConeGeometry(0.38, 1.05, 7).translate(0, 0.58, 0)),
    nonIdx(new THREE.ConeGeometry(0.24, 0.78, 6).translate(0.18, 0.44, 0.10)),
    nonIdx(new THREE.ConeGeometry(0.22, 0.70, 6).translate(-0.16, 0.40, -0.08)),
  ], false);

  const ringIM = new THREE.InstancedMesh(fireRingGeo, stoneMat, fireCount);
  const emberIM = new THREE.InstancedMesh(emberGeo, emberMat, fireCount);
  const flameIM = new THREE.InstancedMesh(flameGeo, flameMat, fireCount);
  ringIM.castShadow = false; ringIM.userData.castShadow = false;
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
      emberIM.setMatrixAt(fIdx, dummy.matrix);
      flameIM.setMatrixAt(fIdx, dummy.matrix);
      fIdx++;
    }
  }

  canvasIM.instanceColor.needsUpdate = true;
  group.add(canvasIM, timberIM, ringIM, emberIM, flameIM);
  return group;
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
    darkSlitMat: new THREE.MeshStandardNodeMaterial({ color: 0x14100e, roughness: 0.96, metalness: 0.0 }),
    bannerMat: createAthenianBannerMaterial(),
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

  return root;
}
