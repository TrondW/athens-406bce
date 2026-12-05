// Living City Infrastructure & Street Furniture for Summer 406 BCE Athens:
//   - Plethousa Agora ("Full Market"): 72 Classical wicker & dyed-linen market stalls (skenai)
//     with catenary-sagging draped woven canopies, produce crates, woven baskets, hanging textiles,
//     money-changers' tables (trapezai), & sculpted Attic terracotta amphorae
//   - Gate Stables, Water Troughs & Spoked Two-Wheeled Carts inside Athens' major gates
//   - Acropolis Votive Statues, Inscribed Decree Stelai, Sacrificial Braziers, & Street-Corner Herms
import * as THREE from 'three/webgpu';
import {
  color, vec3, float, uv, positionLocal, positionWorld, time,
  mix, smoothstep, clamp, abs, sin, cos, bumpMap, mx_noise_float,
} from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { marbleMaterial } from '../materials/marble.js';
import { bronzeMaterial } from '../materials/metal.js';
import { heightAt } from '../world/athens_heightfield.js';
import { THEMISTOCLEAN_WALL_RING, HISTORIC_GATES, distToPolylineWithTangent, ANCIENT_ROADS } from './athens_master_plan.js';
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

/**
 * Build a subdivided gently sagging draped canvas canopy geometry (10x8 catenary grid + scalloped front & side valances).
 * Anchored cleanly to the 4 stall poles at (-2.3, 2.86, -1.6), (+2.3, 2.86, -1.6), (-2.3, 2.42, +1.6), (+2.3, 2.42, +1.6).
 */
function buildDrapedCanopyGeo(W = 5.2, D = 3.9, hBack = 2.90, hFront = 2.42) {
  const nx = 8, nz = 6;
  const parts = [];

  const pt = (u, v) => {
    const x = (u - 0.5) * W;
    const z = (v - 0.5) * D;
    const baseY = hBack + (hFront - hBack) * v;
    // Natural catenary sag in center + gentler sag along unsupported mid-edges
    const centerSag = 0.28 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
    const edgeSag = 0.065 * Math.sin(Math.PI * u) + 0.045 * Math.sin(Math.PI * v);
    // Slight ridge crease along cross-rope
    const y = baseY - centerSag - edgeSag;
    return [x, y, z];
  };

  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const u0 = i / nx, u1 = (i + 1) / nx;
      const v0 = j / nz, v1 = (j + 1) / nz;
      parts.push(quadG(
        pt(u0, v0), pt(u0, v1), pt(u1, v1), pt(u1, v0),
        [u0, v0], [u0, v1], [u1, v1], [u1, v0],
      ));
    }
  }

  // Hanging scalloped front valance (+Z edge, v = 1)
  for (let i = 0; i < nx; i++) {
    const u0 = i / nx, u1 = (i + 1) / nx;
    const pA = pt(u0, 1), pB = pt(u1, 1);
    const d0 = 0.30 + 0.06 * Math.sin(u0 * Math.PI * 5.0);
    const d1 = 0.30 + 0.06 * Math.sin(u1 * Math.PI * 5.0);
    parts.push(quadG(
      [pA[0], pA[1] - d0, pA[2] + 0.03],
      [pB[0], pB[1] - d1, pB[2] + 0.03],
      pB, pA,
      [u0, 0.99], [u1, 0.99], [u1, 0.88], [u0, 0.88],
    ));
  }

  // Hanging side valances (-X and +X edges)
  for (const side of [0, 1]) {
    const uEdge = side;
    const outX = side === 0 ? -0.02 : 0.02;
    for (let j = 0; j < nz; j++) {
      const v0 = j / nz, v1 = (j + 1) / nz;
      const pA = pt(uEdge, v0), pB = pt(uEdge, v1);
      const d0 = 0.24 + 0.04 * Math.sin(v0 * Math.PI * 4.0);
      const d1 = 0.24 + 0.04 * Math.sin(v1 * Math.PI * 4.0);
      if (side === 1) {
        parts.push(quadG(
          [pB[0] + outX, pB[1] - d1, pB[2]], [pA[0] + outX, pA[1] - d0, pA[2]], pA, pB,
          [0.99, v1], [0.99, v0], [0.90, v0], [0.90, v1],
        ));
      } else {
        parts.push(quadG(
          [pA[0] + outX, pA[1] - d0, pA[2]], [pB[0] + outX, pB[1] - d1, pB[2]], pB, pA,
          [0.01, v0], [0.01, v1], [0.10, v1], [0.10, v0],
        ));
      }
    }
  }

  return mergeGeometries(parts, false);
}

/**
 * WebGPU TSL Woven & Bordered Linen Canvas Material for Agora market canopies & hanging textiles.
 * Multiplied automatically by InstancedMesh.instanceColor in Three.js WebGPU!
 */
function createWovenCanvasMaterial({ animateBreeze = true } = {}) {
  const mat = new THREE.MeshStandardNodeMaterial({
    color: 0xffffff,
    roughness: 0.90,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  mat.name = animateBreeze ? 'agora-woven-canopy-tsl' : 'agora-hanging-textile-tsl';

  const u = uv().x;
  const v = uv().y;
  const wp = positionWorld;

  if (animateBreeze) {
    // Gentle breeze billow in the sagging canopy center, anchored tightly at the 4 pole corners
    const pinMask = sin(u.mul(3.14159)).mul(sin(v.mul(3.14159)));
    const billow = sin(time.mul(2.1).add(wp.x.mul(0.35)).add(wp.z.mul(0.35))).mul(pinMask).mul(0.065);
    mat.positionNode = positionLocal.add(vec3(float(0.0), billow, float(0.0)));
  }

  // Crisp woven linen warp/weft fabric grid + natural flax slub
  const warp = sin(u.mul(180.0)).mul(0.5).add(0.5);
  const weft = sin(v.mul(160.0)).mul(0.5).add(0.5);
  const weave = warp.mul(0.5).add(weft.mul(0.5)).sub(0.5).mul(0.08);
  const slub = mx_noise_float(wp.mul(3.0)).mul(0.5).add(0.5);

  // Authentic Classical Greek woven border stripes along canopy hems & edges
  const frontBand1 = smoothstep(0.84, 0.86, v).mul(float(1.0).sub(smoothstep(0.89, 0.91, v)));
  const frontBand2 = smoothstep(0.93, 0.945, v).mul(float(1.0).sub(smoothstep(0.965, 0.98, v)));
  const sideBand = smoothstep(0.04, 0.06, u).mul(float(1.0).sub(smoothstep(0.085, 0.105, u)))
    .add(smoothstep(0.895, 0.915, u).mul(float(1.0).sub(smoothstep(0.94, 0.96, u))));
  // Subtle alternating geometric Greek key ticks inside main border band
  const keyTick = smoothstep(0.35, 0.65, sin(u.mul(110.0)).mul(0.5).add(0.5));
  const borderMask = clamp(frontBand1.mul(float(0.65).add(keyTick.mul(0.35))).add(frontBand2).add(sideBand), 0.0, 1.0);

  // Subtle sunlit center translucency & crease shading
  const sagShade = float(0.88).add(sin(u.mul(3.14159)).mul(sin(v.mul(3.14159))).mul(0.14));

  let col = vec3(1.0, 0.99, 0.96).mul(sagShade).mul(float(0.92).add(slub.mul(0.14)).add(weave));
  // Crisp cream/gold woven border stripe with high readability from elevated Agora views
  col = mix(col, vec3(1.32, 1.24, 1.06), borderMask.mul(0.72));

  mat.colorNode = col;
  mat.normalNode = bumpMap(slub.mul(0.45).add(weave.mul(3.5)), float(0.28));
  mat.roughnessNode = clamp(float(0.88).add(slub.sub(0.5).mul(0.10)), 0.78, 0.96);
  return mat;
}

/** Procedural woven wicker basket TSL shader. */
function createWickerMaterial() {
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.90,
    metalness: 0.0,
  });
  mat.name = 'agora-wicker-basket-tsl';

  const u = uv().x;
  const v = uv().y;
  const wp = positionWorld;
  const coils = sin(v.mul(68.0)).mul(0.5).add(0.5);
  const ribs = sin(u.mul(44.0).add(v.mul(12.0))).mul(0.5).add(0.5);
  const basketWeave = coils.mul(0.65).add(ribs.mul(0.35));
  const n = mx_noise_float(wp.mul(4.5)).mul(0.5).add(0.5);

  const strawLight = color(0xc9a468);
  const strawDark = color(0x886435);
  mat.colorNode = mix(strawDark, strawLight, clamp(basketWeave.mul(0.75).add(n.mul(0.25)), 0.0, 1.0));
  mat.normalNode = bumpMap(basketWeave, float(0.65));
  return mat;
}

/** Build a sculpted tapered woven wicker basket geometry via LatheGeometry. */
function buildWickerBasketGeo() {
  const pts = [
    new THREE.Vector2(0.00, 0.00),
    new THREE.Vector2(0.22, 0.00),
    new THREE.Vector2(0.27, 0.22),
    new THREE.Vector2(0.34, 0.48),
    new THREE.Vector2(0.37, 0.56),
    new THREE.Vector2(0.33, 0.58),
    new THREE.Vector2(0.29, 0.50),
    new THREE.Vector2(0.21, 0.14),
    new THREE.Vector2(0.00, 0.14),
  ];
  return nonIdx(new THREE.LatheGeometry(pts, 10));
}

/** Build a profiled Attic terracotta transport amphora geometry via LatheGeometry. */
function buildAmphoraGeo() {
  const pts = [
    new THREE.Vector2(0.00, 0.00),
    new THREE.Vector2(0.07, 0.02),
    new THREE.Vector2(0.15, 0.18),
    new THREE.Vector2(0.24, 0.44),
    new THREE.Vector2(0.23, 0.62),
    new THREE.Vector2(0.12, 0.76),
    new THREE.Vector2(0.10, 0.90),
    new THREE.Vector2(0.14, 0.96),
    new THREE.Vector2(0.10, 0.97),
    new THREE.Vector2(0.00, 0.92),
  ];
  return nonIdx(new THREE.LatheGeometry(pts, 10));
}

/** Build draped hanging textile swags & folded cloth bolts geometry for market stalls. */
function buildHangingTextilesGeo() {
  const parts = [];
  // Two gently curved hanging dyed cloth panels draped over the left side pole bar (x = -2.26)
  for (let p = 0; p < 2; p++) {
    const zc = -0.75 + p * 1.15;
    const w = 0.88, h = 1.15;
    const ny = 4;
    for (let j = 0; j < ny; j++) {
      const v0 = j / ny, v1 = (j + 1) / ny;
      const y0 = 2.46 - v0 * h, y1 = 2.46 - v1 * h;
      const sway0 = Math.sin(v0 * Math.PI) * 0.09;
      const sway1 = Math.sin(v1 * Math.PI) * 0.09;
      parts.push(quadG(
        [-2.26 + sway0, y0, zc - w * 0.5], [-2.26 + sway0, y0, zc + w * 0.5],
        [-2.26 + sway1, y1, zc + w * 0.5], [-2.26 + sway1, y1, zc - w * 0.5],
        [0, v0], [1, v0], [1, v1], [0, v1],
      ));
    }
  }
  // Folded bolts of dyed cloth stacked on the right end of the merchant counter
  parts.push(boxG(0.62, 0.14, 0.46, -1.25, 1.03, 0.42, 0, 0.08));
  parts.push(boxG(0.58, 0.13, 0.44, -1.24, 1.16, 0.42, 0, -0.05));
  parts.push(boxG(0.52, 0.12, 0.40, -1.25, 1.28, 0.43, 0, 0.12));
  return mergeGeometries(parts, false);
}

/** Build ~72 temporary Classical wicker & dyed-linen market booths (skenai) across the open Agora square. */
function buildAgoraMarketStalls() {
  const g = new THREE.Group();
  g.name = 'agora-plethousa-market';
  const rnd = mulberry32(4060930);

  // Detailed timber booth frame + eaves tie-beams + counter (trapeza) + stacked slatted produce crates!
  const frameGeo = mergeGeometries([
    // 4 vertical corner timber poles
    boxG(0.15, 2.92, 0.15, -2.30, 1.46, -1.65),
    boxG(0.15, 2.92, 0.15, 2.30, 1.46, -1.65),
    boxG(0.15, 2.46, 0.15, -2.30, 1.23, 1.65),
    boxG(0.15, 2.46, 0.15, 2.30, 1.23, 1.65),
    // Horizontal eaves tie-beams & textile hanging rod
    boxG(4.78, 0.11, 0.11, 0, 2.86, -1.65),
    boxG(4.78, 0.11, 0.11, 0, 2.40, 1.65),
    boxG(0.10, 0.10, 3.45, -2.30, 2.52, 0, 0.13),
    boxG(0.10, 0.10, 3.45, 2.30, 2.52, 0, 0.13),
    // Merchant counter table (trapeza) with shelf legs & planked top
    boxG(3.85, 0.12, 1.25, 0, 0.92, 0.45),
    boxG(3.65, 0.78, 1.05, 0, 0.44, 0.45),
    // Rear display bench
    boxG(3.2, 0.65, 0.68, 0, 0.34, -1.10),
    // Stacked wooden produce crates beside & in front of the stall counter
    boxG(0.86, 0.56, 0.66, -1.65, 0.28, 1.32, 0, 0.14),
    boxG(0.76, 0.48, 0.58, -1.62, 0.80, 1.30, 0, -0.09),
    boxG(0.82, 0.54, 0.64, 1.42, 0.27, 1.28, 0, -0.18),
    boxG(0.68, 0.44, 0.56, 0.55, 0.22, 1.34, 0, 0.06),
  ], false);

  const canopyGeo = buildDrapedCanopyGeo(5.2, 3.9, 2.90, 2.42);
  const textileGeo = buildHangingTextilesGeo();
  const basketGeo = buildWickerBasketGeo();
  const amphGeo = buildAmphoraGeo();
  const produceGeo = nonIdx(new THREE.SphereGeometry(0.28, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.65));

  // Market clusters (kykloi) across the open Classical Agora — strictly keeping the Panathenaic Way open!
  const panathenaic = ANCIENT_ROADS.find((r) => r.id === 'panathenaic_way').pts;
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
      if (distToPolylineWithTangent(x, z, panathenaic).dist < 11.2) continue;
      if (stalls.some((s) => Math.hypot(x - s.x, z - s.z) < 6.2)) continue;
      stalls.push({ x, z, rotY: c.rot + (rnd() - 0.5) * 0.28 });
      added++;
    }
  }

  const timberMat = marbleMaterial({ variant: 'timber' });
  const canopyMat = createWovenCanvasMaterial({ animateBreeze: true });
  const textileMat = createWovenCanvasMaterial({ animateBreeze: false });
  const wickerMat = createWickerMaterial();
  const terracottaMat = marbleMaterial({ variant: 'terracotta' });
  const produceMat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.72, metalness: 0.0 });

  // Vibrant AC Odyssey-inspired Aegean dyes for market canopies & hanging textiles
  const dyePalette = [0x1c537a, 0x2a6b92, 0xb83d2e, 0xdca43a, 0xf2e7d0, 0xe8d2a6, 0x3b607a, 0xa85538];
  const textilePalette = [0xb9382e, 0xd99e32, 0x205882, 0x7b3348, 0xf0e4ca, 0x4b7352];
  // Mediterranean produce colors: olives, figs, pomegranates, citrons, grain, red grapes
  const producePalette = [0x4c5d2c, 0x5c3650, 0xb6372a, 0xd99c2b, 0xd4bd7a, 0x8e3a2d];

  const frameIM = new THREE.InstancedMesh(frameGeo, timberMat, stalls.length);
  const canopyIM = new THREE.InstancedMesh(canopyGeo, canopyMat, stalls.length);
  const textileIM = new THREE.InstancedMesh(textileGeo, textileMat, stalls.length);
  const basketIM = new THREE.InstancedMesh(basketGeo, wickerMat, stalls.length * 3);
  const produceIM = new THREE.InstancedMesh(produceGeo, produceMat, stalls.length * 3);
  const amphIM = new THREE.InstancedMesh(amphGeo, terracottaMat, stalls.length * 3);

  frameIM.castShadow = true; frameIM.receiveShadow = true;
  canopyIM.castShadow = true; canopyIM.receiveShadow = true;
  textileIM.castShadow = false;
  basketIM.castShadow = false;
  amphIM.castShadow = false;

  const dummy = new THREE.Object3D();
  const col = new THREE.Color();

  // Helper to place a stall-local point (lx, ly, lz) into world space
  const toWorld = (s, lx, lz) => {
    const c = Math.cos(s.rotY), sn = Math.sin(s.rotY);
    return [s.x + lx * c + lz * sn, s.z - lx * sn + lz * c];
  };

  const basketLocalOffsets = [
    [-0.42, 0.98, 0.45, 0.85], // on merchant counter left-mid
    [0.35, 0.98, 0.42, 0.92],  // on merchant counter center
    [1.15, 0.00, 1.30, 1.12],  // large woven floor basket in front of stall
  ];

  stalls.forEach((s, i) => {
    const y = heightAt(s.x, s.z);
    dummy.position.set(s.x, y, s.z);
    dummy.rotation.set(0, s.rotY, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    frameIM.setMatrixAt(i, dummy.matrix);
    canopyIM.setMatrixAt(i, dummy.matrix);
    textileIM.setMatrixAt(i, dummy.matrix);

    col.setHex(dyePalette[Math.floor(rnd() * dyePalette.length)]);
    canopyIM.setColorAt(i, col);
    col.setHex(textilePalette[Math.floor(rnd() * textilePalette.length)]);
    textileIM.setColorAt(i, col);

    // 3 woven wicker baskets brimming with colorful Mediterranean produce
    for (let b = 0; b < 3; b++) {
      const [lx, ly, lz, sc] = basketLocalOffsets[b];
      const [wx, wz] = toWorld(s, lx, lz);
      const wy = ly > 0.1 ? y + ly : heightAt(wx, wz);
      dummy.position.set(wx, wy, wz);
      dummy.rotation.set(0, s.rotY + b * 1.1, 0);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      basketIM.setMatrixAt(i * 3 + b, dummy.matrix);

      // Produce mound tucked inside basket rim
      dummy.position.set(wx, wy + 0.44 * sc, wz);
      dummy.scale.set(sc * 1.05, sc * 0.72, sc * 1.05);
      dummy.updateMatrix();
      produceIM.setMatrixAt(i * 3 + b, dummy.matrix);

      col.setHex(producePalette[Math.floor(rnd() * producePalette.length)]);
      produceIM.setColorAt(i * 3 + b, col);
    }

    // 3 sculpted Attic terracotta amphorae clustered beside each booth
    for (let k = 0; k < 3; k++) {
      const [ax, az] = toWorld(s, 2.05 + (k % 2) * 0.45, -0.35 + k * 0.52);
      const ay = heightAt(ax, az);
      const asc = 0.85 + rnd() * 0.28;
      dummy.position.set(ax, ay, az);
      dummy.rotation.set(0, s.rotY + k * 1.2, 0);
      dummy.scale.set(asc, asc, asc);
      dummy.updateMatrix();
      amphIM.setMatrixAt(i * 3 + k, dummy.matrix);
    }
  });
  canopyIM.instanceColor.needsUpdate = true;
  textileIM.instanceColor.needsUpdate = true;
  produceIM.instanceColor.needsUpdate = true;

  g.add(frameIM, canopyIM, textileIM, basketIM, produceIM, amphIM);
  return g;
}

/** Build Stables, Water Troughs & Spoked Two-Wheeled Attic Carts inside Athens' major gates. */
function buildGateStablesAndCarts() {
  const g = new THREE.Group();
  g.name = 'athens-gate-stables-and-carts';
  const timber = marbleMaterial({ variant: 'timber' });
  const roofMat = marbleMaterial({ variant: 'terracotta' });
  const stone = marbleMaterial({ variant: 'poros' });

  const majorGates = HISTORIC_GATES.filter((gt) => gt.major);

  // Upgraded two-wheeled Attic supply cart with round wheels & slatted side rails
  const wheelL = nonIdx(new THREE.CylinderGeometry(0.62, 0.62, 0.14, 12).rotateZ(Math.PI / 2).translate(-0.92, 0.62, 0));
  const wheelR = nonIdx(new THREE.CylinderGeometry(0.62, 0.62, 0.14, 12).rotateZ(Math.PI / 2).translate(0.92, 0.62, 0));
  const cartGeo = mergeGeometries([
    boxG(1.62, 0.18, 2.65, 0, 0.82, 0),    // cart bed
    boxG(0.10, 0.55, 2.60, -0.78, 1.15, 0), // left side slat wall
    boxG(0.10, 0.55, 2.60, 0.78, 1.15, 0),  // right side slat wall
    boxG(1.62, 0.55, 0.10, 0, 1.15, -1.28), // back gate
    boxG(2.05, 0.14, 0.14, 0, 0.62, 0),     // axle beam
    boxG(0.11, 0.11, 2.25, -0.44, 0.88, 2.25),
    boxG(0.11, 0.11, 2.25, 0.44, 0.88, 2.25),
    wheelL,
    wheelR,
  ], false);

  const carts = [];
  for (const gt of majorGates) {
    const [gx, gz] = THEMISTOCLEAN_WALL_RING[gt.idx];
    // Push ~28m inward toward city center (0, 0) from gatehouse
    const inv = 1 / (Math.hypot(gx, gz) || 1);
    const ix = gx - gx * inv * 28;
    const iz = gz - gz * inv * 28;
    const perpX = -gz * inv, perpZ = gx * inv;

    // Open-fronted timber stable shed (14 x 6m) + stone watering trough
    const sx = ix + perpX * 16, sz = iz + perpZ * 16;
    const sy = heightAt(sx, sz);
    const shed = new THREE.Group();
    shed.position.set(sx, sy, sz);
    shed.rotation.y = Math.atan2(-gx, -gz);

    const back = new THREE.Mesh(new THREE.BoxGeometry(14.0, 3.6, 0.55), stone);
    back.position.set(0, 1.8, -2.8);
    back.castShadow = true;
    shed.add(back);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.35, 6.9), roofMat);
    roof.position.set(0, 3.9, 0);
    roof.rotation.x = 0.12;
    roof.castShadow = true;
    shed.add(roof);
    for (let p = -6; p <= 6; p += 3) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.4, 0.24), timber);
      post.position.set(p, 1.7, 2.8);
      shed.add(post);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(14.2, 0.22, 0.24), timber);
    beam.position.set(0, 3.42, 2.8);
    shed.add(beam);
    const trough = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.75, 0.95), stone);
    trough.position.set(0, 0.38, 4.8);
    shed.add(trough);
    g.add(shed);

    // Park 3 Attic supply carts near each gate stable
    for (let c = 0; c < 3; c++) {
      carts.push({
        x: ix - perpX * (10 + c * 4.5),
        z: iz - perpZ * (10 + c * 4.5),
        rotY: Math.atan2(-gx, -gz) + c * 0.4,
      });
    }
  }

  const cartIM = new THREE.InstancedMesh(cartGeo, timber, carts.length);
  cartIM.castShadow = true;
  const dummy = new THREE.Object3D();
  carts.forEach((c, i) => {
    dummy.position.set(c.x, heightAt(c.x, c.z), c.z);
    dummy.rotation.set(0, c.rotY, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    cartIM.setMatrixAt(i, dummy.matrix);
  });
  g.add(cartIM);
  return g;
}

/** Build a sculpted draped bronze votive statue silhouette via LatheGeometry. */
function buildVotiveStatueGeo() {
  const pts = [
    new THREE.Vector2(0.00, 0.00),
    new THREE.Vector2(0.26, 0.00),
    new THREE.Vector2(0.24, 0.14),
    new THREE.Vector2(0.21, 0.65),
    new THREE.Vector2(0.18, 1.05),
    new THREE.Vector2(0.25, 1.48),
    new THREE.Vector2(0.27, 1.62),
    new THREE.Vector2(0.09, 1.68),
    new THREE.Vector2(0.12, 1.82),
    new THREE.Vector2(0.11, 1.98),
    new THREE.Vector2(0.00, 2.04),
  ];
  return nonIdx(new THREE.LatheGeometry(pts, 10));
}

/** Build Acropolis votive statues, inscribed decree stelai, Agora horoi & street-corner Herms. */
function buildVotivesHermsAndAltars() {
  const g = new THREE.Group();
  g.name = 'athens-votives-herms-stelai';
  const marble = marbleMaterial({ variant: 'pentelic' });
  const bronze = bronzeMaterial();

  // Animated sacrificial brazier flame material
  const flameMat = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
  const fFlick = sin(time.mul(8.5).add(positionWorld.x.mul(1.9))).mul(0.5).add(0.5);
  flameMat.positionNode = positionLocal.add(vec3(
    sin(time.mul(6.2).add(uv().y.mul(4.5))).mul(uv().y).mul(0.08),
    fFlick.mul(uv().y).mul(0.10),
    float(0.0),
  ));
  flameMat.colorNode = mix(color(0xffe17a), color(0xff5e18), uv().y).mul(float(1.15).add(fFlick.mul(0.3)));

  // 1. Acropolis Panathenaic Way votive statues & decree stelai (dense sacred forest of offerings!)
  const acropolisSpots = [
    [-118, -28], [-108, -20], [-95, -18], [-82, -24], [-68, -22], [-56, -26],
    [-42, -28], [-28, -32], [-12, -34], [8, -32], [28, -26], [42, -18],
    [-78, -44], [-55, -52], [-38, -46], [22, -46],
  ];
  const baseGeo = mergeGeometries([
    boxG(1.32, 0.24, 1.32, 0, 0.12, 0),
    boxG(1.06, 1.08, 1.06, 0, 0.78, 0),
    boxG(1.22, 0.18, 1.22, 0, 1.40, 0),
  ], false);
  const figGeo = buildVotiveStatueGeo();
  const baseIM = new THREE.InstancedMesh(baseGeo, marble, acropolisSpots.length);
  const figIM = new THREE.InstancedMesh(figGeo, bronze, acropolisSpots.length);
  baseIM.castShadow = true; baseIM.receiveShadow = true;
  figIM.castShadow = true;

  const dummy = new THREE.Object3D();
  acropolisSpots.forEach(([x, z], i) => {
    const y = heightAt(x, z);
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, i * 0.6, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    baseIM.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, y + 1.49, z);
    dummy.updateMatrix();
    figIM.setMatrixAt(i, dummy.matrix);
  });
  g.add(baseIM, figIM);

  // 2. Street-corner Herms & Agora Horoi (inscribed boundary stones at intersections & NW Stoa of the Herms!)
  const hermSpots = [
    [-388, -495], [-380, -492], [-372, -498], [-392, -488], // Famous Stoa of the Herms cluster NW Agora!
    [-424, -342], [-270, -295], [-348, -455], [-235, -310], // Agora boundary horoi
    [-460, -245], [-555, -105], [-210, -220], [165, -215], [25, 365], [-670, -760],
  ];
  const hermGeo = mergeGeometries([
    boxG(0.62, 0.20, 0.56, 0, 0.10, 0),
    boxG(0.42, 1.45, 0.36, 0, 0.92, 0),
    boxG(0.56, 0.16, 0.18, 0, 1.44, 0), // traditional Herm shoulder bosses
    nonIdx(new THREE.SphereGeometry(0.18, 8, 6).translate(0, 1.82, 0)),
  ], false);
  const hermIM = new THREE.InstancedMesh(hermGeo, marble, hermSpots.length);
  hermIM.castShadow = true;
  hermSpots.forEach(([x, z], i) => {
    dummy.position.set(x, heightAt(x, z), z);
    dummy.rotation.set(0, i * 0.9, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    hermIM.setMatrixAt(i, dummy.matrix);
  });
  g.add(hermIM);

  // 3. Lit bronze sacrificial braziers at major sanctuaries (Great Altar of Athena, Altar of 12 Gods, Hephaisteion)
  const brazierSpots = [
    [12, -56, 1.8], [12, -52, 1.8], [-348.6, -468.1, 0.6], [-442, -455, 0.6], [107, 152, 0.6],
  ];
  const bowlGeo = new THREE.CylinderGeometry(0.68, 0.34, 1.15, 10);
  const flameGeo = new THREE.ConeGeometry(0.42, 0.98, 8);
  for (const [x, z, yOff] of brazierSpots) {
    const y = heightAt(x, z) + yOff;
    const b = new THREE.Mesh(bowlGeo, bronze);
    b.position.set(x, y + 0.55, z);
    b.castShadow = true;
    g.add(b);
    const f = new THREE.Mesh(flameGeo, flameMat);
    f.position.set(x, y + 1.48, z);
    g.add(f);
  }

  return g;
}

export function buildAthensLivingProps() {
  const root = new THREE.Group();
  root.name = 'athens-406bce-living-props';
  root.add(buildAgoraMarketStalls());
  root.add(buildGateStablesAndCarts());
  root.add(buildVotivesHermsAndAltars());
  return root;
}
