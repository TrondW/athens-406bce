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
import { heightAt, normalAt } from '../world/athens_heightfield.js';
import { THEMISTOCLEAN_WALL_RING, HISTORIC_GATES, distToPolylineWithTangent, ANCIENT_ROADS } from './athens_master_plan.js';
import { MONUMENTS_406BCE } from '../data/monuments_406bce.js';
import { bearingToRotY } from '../geo/enu.js';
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
      // Keep View 4 eye-level camera foreground (-334, -476) & Altar of 12 Gods (-348.6, -468.1) 100% clear!
      if (Math.hypot(x + 334, z + 476) < 24.0) continue;
      if (Math.hypot(x + 348.6, z + 468.1) < 16.0) continue;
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

  // Rich, sun-weathered Classical Mediterranean dyes for market canopies & hanging textiles (zero neon saturation!)
  const dyePalette = [0x244a66, 0x355c74, 0x8f392c, 0xb88635, 0xdfd3bc, 0xd4be96, 0x435763, 0x8b4c35];
  const textilePalette = [0x8c342b, 0xb58330, 0x264c6b, 0x66303f, 0xdcd0b8, 0x455e44];
  // Mediterranean produce colors: olives, figs, pomegranates, citrons, grain, red grapes
  const producePalette = [0x4c5d2c, 0x5c3650, 0xa2372a, 0xc28a2b, 0xc8b272, 0x7e372b];

  const frameIM = new THREE.InstancedMesh(frameGeo, timberMat, stalls.length);
  const canopyIM = new THREE.InstancedMesh(canopyGeo, canopyMat, stalls.length);
  const textileIM = new THREE.InstancedMesh(textileGeo, textileMat, stalls.length);
  const basketIM = new THREE.InstancedMesh(basketGeo, wickerMat, stalls.length * 3);
  const produceIM = new THREE.InstancedMesh(produceGeo, produceMat, stalls.length * 3);
  const amphIM = new THREE.InstancedMesh(amphGeo, terracottaMat, stalls.length * 3);

  frameIM.castShadow = true; frameIM.receiveShadow = true;
  canopyIM.castShadow = true; canopyIM.receiveShadow = true;
  textileIM.castShadow = false; textileIM.userData.castShadow = false;
  basketIM.castShadow = false; basketIM.userData.castShadow = false;
  produceIM.castShadow = false; produceIM.userData.castShadow = false;
  amphIM.castShadow = false; amphIM.userData.castShadow = false;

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

  // Upgraded two-wheeled Attic supply cart with true 8-spoke rimmed wooden wheels & slatted side rails!
  const buildSpokedWheel = (wx) => {
    const wParts = [];
    const rim = new THREE.TorusGeometry(0.60, 0.055, 6, 16);
    rim.rotateY(Math.PI / 2);
    rim.translate(wx, 0.62, 0);
    wParts.push(nonIdx(rim));
    const hub = new THREE.CylinderGeometry(0.11, 0.11, 0.16, 8);
    hub.rotateZ(Math.PI / 2);
    hub.translate(wx, 0.62, 0);
    wParts.push(nonIdx(hub));
    for (let sp = 0; sp < 4; sp++) {
      const a = (sp / 4) * Math.PI;
      const spoke = new THREE.BoxGeometry(0.055, 1.16, 0.055);
      spoke.rotateX(a);
      spoke.translate(wx, 0.62, 0);
      wParts.push(nonIdx(spoke));
    }
    return wParts;
  };
  const cartGeo = mergeGeometries([
    boxG(1.62, 0.16, 2.65, 0, 0.82, 0),    // cart bed planks
    boxG(0.09, 0.12, 2.62, -0.78, 1.04, 0), // left lower rail
    boxG(0.09, 0.12, 2.62, -0.78, 1.36, 0), // left upper rail
    boxG(0.09, 0.12, 2.62, 0.78, 1.04, 0),  // right lower rail
    boxG(0.09, 0.12, 2.62, 0.78, 1.36, 0),  // right upper rail
    boxG(0.08, 0.56, 0.08, -0.78, 1.16, -1.15),
    boxG(0.08, 0.56, 0.08, -0.78, 1.16, 0.0),
    boxG(0.08, 0.56, 0.08, -0.78, 1.16, 1.15),
    boxG(0.08, 0.56, 0.08, 0.78, 1.16, -1.15),
    boxG(0.08, 0.56, 0.08, 0.78, 1.16, 0.0),
    boxG(0.08, 0.56, 0.08, 0.78, 1.16, 1.15),
    boxG(1.62, 0.52, 0.09, 0, 1.14, -1.28), // back gate
    boxG(2.12, 0.12, 0.12, 0, 0.62, 0),     // axle beam
    boxG(0.10, 0.10, 2.25, -0.44, 0.88, 2.25),
    boxG(0.10, 0.10, 2.25, 0.44, 0.88, 2.25),
    ...buildSpokedWheel(-0.94),
    ...buildSpokedWheel(0.94),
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

  // Also park supply carts right inside the Classical Agora, Kerameikos approach & Theatre terrace (Views 3, 4, 6, 9!)
  const extraCarts = [
    { x: -358, z: -468, rotY: 0.42 },  // Agora near Altar of 12 Gods (View 4!)
    { x: -348, z: -489, rotY: -1.15 }, // Agora near Royal Stoa (View 4!)
    { x: -322, z: -412, rotY: 0.85 },  // Central Agora market (View 3!)
    { x: -378, z: -352, rotY: 2.10 },  // SW Agora near Tholos (View 3!)
    { x: -292, z: -312, rotY: -0.55 }, // South Stoa I supply cart (View 3!)
    { x: -725, z: -835, rotY: 0.72 },  // Demosion Sema outside Dipylon Gate (View 9!)
    { x: -782, z: -755, rotY: 1.45 },  // Sacred Way outside Sacred Gate (View 9!)
    { x: 64, z: 142, rotY: 0.35 },     // Theatre of Dionysus prop cart west (View 6!)
    { x: 132, z: 158, rotY: -0.68 },   // Theatre of Dionysus festival cart east (View 6!)
  ];
  carts.push(...extraCarts);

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

/**
 * Build weathered cracked limestone paving slabs, stepping stones & loose pebbles (~1,500 instances)
 * conforming tightly to local terrain slope across Acropolis, Agora, South Slope & Kerameikos!
 */
function buildWeatheredPavingAndPebbles() {
  const g = new THREE.Group();
  g.name = 'athens-weathered-paving-and-pebbles';
  const rnd = mulberry32(40607731);

  // Subtle chamfered limestone flagstone geometry (deep skirt so corners NEVER float on slopes!)
  const slabGeo = nonIdx(new THREE.BoxGeometry(1.0, 0.34, 1.0));
  // Angular weathered limestone cobble/pebble
  const pebbleGeo = nonIdx(new THREE.DodecahedronGeometry(0.24, 0));
  pebbleGeo.scale(1.25, 0.52, 0.95);

  const slabMat = new THREE.MeshStandardNodeMaterial({
    color: 0xffffff,
    roughness: 0.88,
    metalness: 0.0,
  });
  slabMat.name = 'athens-weathered-flagstone-tsl';
  const wp = positionWorld;
  const crackN = mx_noise_float(wp.mul(1.85)).mul(0.5).add(0.5);
  const grainN = mx_noise_float(wp.mul(9.5)).mul(0.5).add(0.5);
  const crackLine = smoothstep(0.46, 0.50, abs(crackN.sub(0.5)));
  slabMat.colorNode = vec3(1.0, 0.98, 0.94).mul(float(0.78).add(grainN.mul(0.22))).mul(float(0.84).add(crackLine.mul(0.16)));
  slabMat.normalNode = bumpMap(grainN.mul(0.55).add(crackLine.mul(0.45)), float(0.55));
  slabMat.roughnessNode = clamp(float(0.86).add(grainN.sub(0.5).mul(0.12)), 0.74, 0.96);

  const pebbleMat = new THREE.MeshStandardNodeMaterial({
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.0,
  });
  pebbleMat.name = 'athens-loose-pebbles-tsl';
  pebbleMat.colorNode = vec3(1.0, 0.97, 0.92).mul(float(0.82).add(grainN.mul(0.20)));

  const slabs = [];
  const pebbles = [];

  const up = new THREE.Vector3(0, 1, 0);
  const nVec = new THREE.Vector3();
  const qSlope = new THREE.Quaternion();
  const qYaw = new THREE.Quaternion();
  const P = new THREE.Vector3();
  const S = new THREE.Vector3();
  const M = new THREE.Matrix4();

  // Earthy, dusty sun-weathered Attic limestone tones that blend seamlessly into Poly Haven ground rock!
  const slabTints = [0x9e907a, 0x948570, 0xa89a82, 0x8d7f6a, 0x998b75, 0x867864];

  const pushSlab = (x, z, w, d, yaw, sink = 0.145) => {
    const y = heightAt(x, z);
    const [nx, ny, nz] = normalAt(x, z, 2.0);
    nVec.set(nx, ny, nz).normalize();
    qSlope.setFromUnitVectors(up, nVec);
    qYaw.setFromAxisAngle(up, yaw);
    qSlope.multiply(qYaw);
    P.set(x, y - sink, z);
    S.set(w, 1.0, d);
    M.compose(P, qSlope, S);
    slabs.push({ mat: M.clone(), hex: slabTints[Math.floor(rnd() * slabTints.length)] });
  };

  const pushPebble = (x, z, sc) => {
    const y = heightAt(x, z);
    P.set(x, y - 0.03 * sc, z);
    qYaw.setFromEuler(new THREE.Euler((rnd() - 0.5) * 0.4, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.4));
    S.set(sc * (0.8 + rnd() * 0.5), sc * (0.65 + rnd() * 0.45), sc * (0.8 + rnd() * 0.5));
    M.compose(P, qYaw, S);
    pebbles.push({ mat: M.clone(), hex: slabTints[Math.floor(rnd() * slabTints.length)] });
  };

  // Tight, continuous fitted flagstone apron ONLY along Stoa of Zeus & Royal Stoa steps (< 3cm seams, zero isolated domino tiles!)
  for (let gx = -391; gx <= -381; gx += 2.0) {
    for (let gz = -514; gz <= -460; gz += 2.0) {
      if (Math.hypot(gx + 348.6, gz + 468.1) < 8.5) continue;
      pushSlab(gx, gz, 1.98, 1.98, 0.18, 0.145);
    }
  }

  // 3. Loose weathered limestone pebbles & stone chips across Acropolis, Agora, South Slope & Kerameikos (~820 pebbles!)
  const pebbleZones = [
    { x0: -125, x1: 38, z0: -68, z1: 38, n: 260, sMin: 0.7, sMax: 2.1 },     // Acropolis summit (Views 1 & 2)
    { x0: -435, x1: -265, z0: -528, z1: -295, n: 280, sMin: 0.7, sMax: 2.0 }, // Classical Agora (Views 3 & 4)
    { x0: 35, x1: 185, z0: 75, z1: 195, n: 130, sMin: 0.9, sMax: 2.4 },       // Theatre of Dionysus (View 6)
    { x0: -910, x1: -610, z0: -960, z1: -690, n: 150, sMin: 0.9, sMax: 2.4 }, // Dipylon Gate & Kerameikos (View 9)
  ];
  for (const pz of pebbleZones) {
    for (let i = 0; i < pz.n; i++) {
      const x = pz.x0 + rnd() * (pz.x1 - pz.x0);
      const z = pz.z0 + rnd() * (pz.z1 - pz.z0);
      pushPebble(x, z, pz.sMin + rnd() * (pz.sMax - pz.sMin));
    }
  }

  const col = new THREE.Color();
  const slabIM = new THREE.InstancedMesh(slabGeo, slabMat, slabs.length);
  slabIM.name = 'athens-weathered-flagstones';
  slabIM.receiveShadow = true;
  slabIM.castShadow = false;
  slabIM.userData.castShadow = false;
  slabs.forEach((s, i) => {
    slabIM.setMatrixAt(i, s.mat);
    col.setHex(s.hex);
    slabIM.setColorAt(i, col);
  });
  slabIM.instanceMatrix.needsUpdate = true;
  slabIM.instanceColor.needsUpdate = true;

  const pebbleIM = new THREE.InstancedMesh(pebbleGeo, pebbleMat, pebbles.length);
  pebbleIM.name = 'athens-loose-pebbles';
  pebbleIM.receiveShadow = true;
  pebbleIM.castShadow = false;
  pebbleIM.userData.castShadow = false;
  pebbles.forEach((p, i) => {
    pebbleIM.setMatrixAt(i, p.mat);
    col.setHex(p.hex);
    pebbleIM.setColorAt(i, col);
  });
  pebbleIM.instanceMatrix.needsUpdate = true;
  pebbleIM.instanceColor.needsUpdate = true;

  g.add(slabIM, pebbleIM);
  return g;
}

/**
 * Build Living Urban & Sanctuary Civic Props:
 *   - Carved Pentelic marble civic benches (exedrai) along Stoa of Zeus, Royal Stoa, Panathenaic Way & Acropolis
 *   - Giant terracotta olive-oil pithoi & stacked wine amphora clusters
 *   - Woven Mediterranean market rugs & carpets laid flush on stone/earth
 *   - Shaded timber pergola trellises draped with grape vines
 *   - Inscribed Pentelic marble decree stelai with pediments (Royal Stoa, Acropolis, Kerameikos)
 *   - Tight street-front shop awnings & overhead shade banners along dense 406 BCE avenues!
 */
function buildUrbanCivicProps() {
  const g = new THREE.Group();
  g.name = 'athens-urban-civic-props';
  const rnd = mulberry32(40608821);

  const marble = marbleMaterial({ variant: 'pentelic' });
  const timber = marbleMaterial({ variant: 'timber' });
  const terracotta = marbleMaterial({ variant: 'terracotta' });
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();

  // ---- 1. CARVED MARBLE CIVIC BENCHES (EXEDRAI) ----
  const benchGeo = mergeGeometries([
    boxG(2.45, 0.14, 0.62, 0, 0.48, 0),       // molded marble seat slab
    boxG(2.54, 0.06, 0.68, 0, 0.54, 0),       // upper seat lip
    boxG(0.22, 0.46, 0.56, -0.96, 0.23, 0),   // left lion-paw pedestal leg
    boxG(0.22, 0.46, 0.56, 0.96, 0.23, 0),    // right lion-paw pedestal leg
    boxG(0.30, 0.12, 0.64, -0.96, 0.06, 0),   // left plinth foot
    boxG(0.30, 0.12, 0.64, 0.96, 0.06, 0),    // right plinth foot
  ], false);

  const benchSpots = [
    // Stoa of Zeus Eleutherios & Royal Stoa forecourt (View 4 — where Socrates & citizens sit!)
    { x: -389, z: -492, ry: 1.75 }, { x: -387, z: -484, ry: 1.75 },
    { x: -385, z: -476, ry: 1.75 }, { x: -383, z: -468, ry: 1.75 },
    { x: -374, z: -502, ry: 1.92 }, { x: -371, z: -511, ry: 1.92 },
    // Along Agora Panathenaic Way & Altar of Twelve Gods (Views 3 & 4)
    { x: -356, z: -478, ry: 0.45 }, { x: -340, z: -460, ry: -2.4 },
    { x: -346, z: -442, ry: 0.75 }, { x: -328, z: -425, ry: 0.75 },
    { x: -312, z: -405, ry: 0.72 }, { x: -298, z: -385, ry: 0.70 },
    { x: -298, z: -302, ry: 0.05 }, { x: -282, z: -302, ry: 0.05 },
    // Acropolis Sanctuary Panathenaic Way & Parthenon Forecourt (View 2!)
    { x: -102, z: -20, ry: 0.12 }, { x: -98, z: -38, ry: -0.15 }, { x: -82, z: -22, ry: 0.15 },
    { x: -74, z: -36, ry: -0.12 }, { x: -64, z: -24, ry: 0.08 },  { x: -46, z: -24, ry: 0.06 },
    { x: -62, z: -44, ry: -0.15 }, { x: -38, z: -46, ry: -0.12 },
    { x: -18, z: -44, ry: -0.18 }, { x: 14, z: -42, ry: -0.25 },
    // Theatre of Dionysus forecourt & Odeion terrace (View 6!) & Kerameikos (View 9!)
    { x: 76, z: 138, ry: 0.25 }, { x: 88, z: 148, ry: 0.12 }, { x: 102, z: 152, ry: -0.08 },
    { x: 114, z: 144, ry: -0.22 }, { x: 126, z: 154, ry: -0.30 }, { x: 72, z: 156, ry: 0.42 },
    { x: -708, z: -815, ry: 0.78 }, { x: -692, z: -798, ry: 0.78 },
  ];
  const benchIM = new THREE.InstancedMesh(benchGeo, marble, benchSpots.length);
  benchIM.name = 'athens-civic-benches';
  benchIM.castShadow = false;
  benchIM.userData.castShadow = false;
  benchIM.receiveShadow = true;
  benchSpots.forEach((b, i) => {
    dummy.position.set(b.x, heightAt(b.x, b.z), b.z);
    dummy.rotation.set(0, b.ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    benchIM.setMatrixAt(i, dummy.matrix);
  });
  benchIM.instanceMatrix.needsUpdate = true;
  g.add(benchIM);

  // ---- 2. HUMAN-SCALE TERRACOTTA OLIVE-OIL PITHOI & STACKED WINE AMPHORAE ----
  const pithosPts = [
    new THREE.Vector2(0.00, 0.00),
    new THREE.Vector2(0.11, 0.02),
    new THREE.Vector2(0.22, 0.22),
    new THREE.Vector2(0.28, 0.48),
    new THREE.Vector2(0.24, 0.68),
    new THREE.Vector2(0.14, 0.82),
    new THREE.Vector2(0.18, 0.90),
    new THREE.Vector2(0.14, 0.92),
    new THREE.Vector2(0.11, 0.80),
    new THREE.Vector2(0.00, 0.74),
  ];
  const pithosGeo = nonIdx(new THREE.LatheGeometry(pithosPts, 10));
  const amphGeo = buildAmphoraGeo();

  const pithosSpots = [];
  const extraAmphSpots = [];
  const addJarCluster = (cx, cz, nPithoi, nAmph) => {
    for (let k = 0; k < nPithoi; k++) {
      const a = (k / Math.max(1, nPithoi)) * Math.PI * 2 + rnd() * 0.6;
      const r = 0.42 + rnd() * 0.85;
      pithosSpots.push({ x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r, sc: 0.78 + rnd() * 0.22, ry: rnd() * Math.PI * 2 });
    }
    for (let k = 0; k < nAmph; k++) {
      const a = rnd() * Math.PI * 2;
      const r = 0.35 + rnd() * 1.4;
      extraAmphSpots.push({ x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r, sc: 0.76 + rnd() * 0.22, ry: rnd() * Math.PI * 2, tilt: rnd() < 0.2 ? 0.20 : 0 });
    }
  };

  // Curated clusters in Views 2, 3, 4, 6, 9 + street-front shops along dense 406 BCE avenues!
  const jarClusters = [
    // Acropolis Chalkotheke storage flank & Erechtheion/Brauroneion terrace (View 2!)
    [-76, 12, 3, 5], [-58, 10, 4, 6], [-94, 4, 2, 4], [-34, -52, 2, 4], [24, -44, 2, 4],
    // Stoa of Zeus & Royal Stoa perimeter (View 4 — tucked cleanly at edges, NOT cluttering mid-walkway!)
    [-382, -496, 2, 4], [-378, -464, 2, 4],
    [-392, -448, 2, 4], [-362, -454, 2, 4],
    // Central & South Agora market clusters (View 3!)
    [-345, -398, 4, 7], [-318, -365, 3, 6], [-292, -315, 4, 6], [-385, -342, 3, 5],
    [-424, -340, 3, 5], [-268, -296, 3, 5],
    // Theatre of Dionysus & South Slope festival forecourt (View 6!)
    [72, 134, 3, 5], [116, 138, 3, 5], [138, 128, 2, 4], [84, 158, 2, 4], [122, 162, 2, 4],
    // Dipylon & Sacred Gates Kerameikos potteries (View 9!)
    [-695, -778, 4, 7], [-745, -748, 4, 6], [-658, -752, 3, 5],
  ];
  for (const [cx, cz, np, na] of jarClusters) addJarCluster(cx, cz, np, na);

  // Pack street-front shop amphora clusters along dense arterial roads (Panathenaic Way, Marble Workers, Tripods)
  for (const rid of ['panathenaic_way', 'street_of_marble_workers', 'street_of_tripods', 'peripatos']) {
    const rd = ANCIENT_ROADS.find((r) => r.id === rid);
    if (!rd) continue;
    for (let s = 0; s < rd.pts.length - 1; s++) {
      const [x0, z0] = rd.pts[s];
      const [x1, z1] = rd.pts[s + 1];
      const segLen = Math.hypot(x1 - x0, z1 - z0);
      const nx = -(z1 - z0) / Math.max(segLen, 1e-4);
      const nz = (x1 - x0) / Math.max(segLen, 1e-4);
      const nStops = Math.max(1, Math.floor(segLen / 34));
      for (let k = 0; k < nStops; k++) {
        const t = (k + 0.3 + rnd() * 0.4) / nStops;
        const side = k % 2 === 0 ? 1 : -1;
        const d = rd.width * 0.5 + 1.6;
        addJarCluster(x0 + (x1 - x0) * t + nx * side * d, z0 + (z1 - z0) * t + nz * side * d, 1, 3);
      }
    }
  }

  const pithosIM = new THREE.InstancedMesh(pithosGeo, terracotta, pithosSpots.length);
  pithosIM.name = 'athens-terracotta-pithoi';
  pithosIM.castShadow = false;
  pithosIM.userData.castShadow = false;
  pithosIM.receiveShadow = true;
  pithosSpots.forEach((p, i) => {
    dummy.position.set(p.x, heightAt(p.x, p.z) - 0.04, p.z);
    dummy.rotation.set(0, p.ry, 0);
    dummy.scale.set(p.sc, p.sc, p.sc);
    dummy.updateMatrix();
    pithosIM.setMatrixAt(i, dummy.matrix);
  });
  pithosIM.instanceMatrix.needsUpdate = true;

  const extraAmphIM = new THREE.InstancedMesh(amphGeo, terracotta, extraAmphSpots.length);
  extraAmphIM.name = 'athens-street-amphorae';
  extraAmphIM.castShadow = false;
  extraAmphIM.userData.castShadow = false;
  extraAmphIM.receiveShadow = true;
  extraAmphSpots.forEach((a, i) => {
    dummy.position.set(a.x, heightAt(a.x, a.z) - 0.03, a.z);
    dummy.rotation.set(a.tilt, a.ry, 0);
    dummy.scale.set(a.sc, a.sc, a.sc);
    dummy.updateMatrix();
    extraAmphIM.setMatrixAt(i, dummy.matrix);
  });
  extraAmphIM.instanceMatrix.needsUpdate = true;
  g.add(pithosIM, extraAmphIM);

  // ---- 3. WOVEN MEDITERRANEAN MARKET RUGS & CARPETS (Views 3 & 4!) ----
  const rugGeo = nonIdx(new THREE.BoxGeometry(2.8, 0.04, 1.9));
  const rugMat = createWovenCanvasMaterial({ animateBreeze: false });
  rugMat.name = 'athens-woven-market-rugs-tsl';
  const rugPalette = [0x8b3329, 0x264b68, 0xa8762c, 0x6b323d, 0x4b5c3e, 0xc9b592];
  const rugSpots = [
    [-376, -482, 0.18], [-370, -472, 0.35], [-360, -464, -0.22], [-355, -482, 0.12],
    [-368, -494, 0.40], [-348, -454, 0.10], [-362, -448, -0.15], [-338, -442, 0.25],
    [-352, -408, 0.05], [-344, -392, -0.18], [-332, -384, 0.22], [-324, -374, 0.08],
    [-358, -372, -0.12], [-340, -360, 0.30], [-312, -352, -0.25], [-298, -338, 0.14],
    [-366, -346, 0.18], [-378, -334, -0.10], [-318, -322, 0.06], [-288, -318, -0.20],
    // Theatre of Dionysus festival forecourt rugs (View 6!)
    [82, 146, 0.22], [108, 150, -0.18], [94, 158, 0.08],
  ];
  const rugIM = new THREE.InstancedMesh(rugGeo, rugMat, rugSpots.length);
  rugIM.name = 'athens-woven-market-rugs';
  rugIM.castShadow = false;
  rugIM.userData.castShadow = false;
  rugIM.receiveShadow = true;
  const upVec = new THREE.Vector3(0, 1, 0);
  const nV = new THREE.Vector3();
  const qS = new THREE.Quaternion();
  const qY = new THREE.Quaternion();
  rugSpots.forEach(([x, z, ry], i) => {
    const [nx, ny, nz] = normalAt(x, z, 1.8);
    nV.set(nx, ny, nz).normalize();
    qS.setFromUnitVectors(upVec, nV);
    qY.setFromAxisAngle(upVec, ry);
    qS.multiply(qY);
    dummy.position.set(x, heightAt(x, z) + 0.03, z);
    dummy.quaternion.copy(qS);
    dummy.scale.set(0.85 + rnd() * 0.45, 1.0, 0.85 + rnd() * 0.45);
    dummy.updateMatrix();
    rugIM.setMatrixAt(i, dummy.matrix);
    col.setHex(rugPalette[i % rugPalette.length]);
    rugIM.setColorAt(i, col);
  });
  rugIM.instanceMatrix.needsUpdate = true;
  rugIM.instanceColor.needsUpdate = true;
  g.add(rugIM);

  // ---- 4. SHADED TIMBER PERGOLA TRELLISES WITH DRAPED GRAPE VINES (Views 3, 4, 6!) ----
  const pergolaFrameGeo = mergeGeometries([
    boxG(0.18, 3.25, 0.18, -2.5, 1.62, -1.7),
    boxG(0.18, 3.25, 0.18, 2.5, 1.62, -1.7),
    boxG(0.18, 3.25, 0.18, -2.5, 1.62, 1.7),
    boxG(0.18, 3.25, 0.18, 2.5, 1.62, 1.7),
    boxG(5.6, 0.16, 0.16, 0, 3.18, -1.7),
    boxG(5.6, 0.16, 0.16, 0, 3.18, 1.7),
    ...[-2.4, -1.6, -0.8, 0, 0.8, 1.6, 2.4].map((rx) => boxG(0.10, 0.12, 3.9, rx, 3.30, 0)),
  ], false);
  const vineParts = [];
  for (let vx = -2.2; vx <= 2.2; vx += 0.85) {
    for (let vz = -1.4; vz <= 1.4; vz += 0.95) {
      const clump = new THREE.DodecahedronGeometry(0.46 + (Math.abs(vx + vz) % 0.22), 1);
      clump.scale(1.35, 0.42, 1.25);
      clump.translate(vx, 3.42 + ((vx * 7 + vz * 13) % 0.12), vz);
      vineParts.push(nonIdx(clump));
    }
  }
  const pergolaVineGeo = mergeGeometries(vineParts, false);
  const vineMat = new THREE.MeshStandardNodeMaterial({ color: 0x2a421a, roughness: 0.82, metalness: 0.0 });
  const vN = mx_noise_float(positionWorld.mul(3.2)).mul(0.5).add(0.5);
  vineMat.colorNode = mix(color(0x1b2d10), color(0x476428), vN);

  const pergolaSpots = [
    { x: -378, z: -454, ry: 0.18 }, // South of Stoa of Zeus (View 4 left!)
    { x: -358, z: -504, ry: 0.35 }, // North of Royal Stoa (View 4 right!)
    { x: -366, z: -432, ry: 0.12 }, // West Agora (View 3!)
    { x: -322, z: -348, ry: -0.20 }, // Central Agora wine terrace (View 3!)
    { x: -428, z: -332, ry: 0.72 }, // Simon the Shoemaker's shop arbor (View 3!)
    { x: -282, z: -308, ry: 0.05 }, // South Stoa I terrace (View 3!)
    { x: 64, z: 130, ry: 0.32 },    // Theatre of Dionysus wine arbor west (View 6!)
    { x: 126, z: 148, ry: -0.28 },  // Theatre of Dionysus festival arbor east (View 6!)
    { x: -712, z: -762, ry: 0.80 }, // Inside Dipylon Gate tavern pergola (View 9!)
  ];
  const pergFrameIM = new THREE.InstancedMesh(pergolaFrameGeo, timber, pergolaSpots.length);
  const pergVineIM = new THREE.InstancedMesh(pergolaVineGeo, vineMat, pergolaSpots.length);
  pergFrameIM.castShadow = true; pergFrameIM.receiveShadow = true;
  pergVineIM.castShadow = true; pergVineIM.receiveShadow = true;
  pergolaSpots.forEach((p, i) => {
    dummy.position.set(p.x, heightAt(p.x, p.z), p.z);
    dummy.rotation.set(0, p.ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    pergFrameIM.setMatrixAt(i, dummy.matrix);
    pergVineIM.setMatrixAt(i, dummy.matrix);
  });
  pergFrameIM.instanceMatrix.needsUpdate = true;
  pergVineIM.instanceMatrix.needsUpdate = true;
  g.add(pergFrameIM, pergVineIM);

  // ---- 5. INSCRIBED PENTELIC MARBLE DECREE STELAI WITH PEDIMENT CROWNS ----
  const steleGeo = mergeGeometries([
    boxG(0.92, 0.24, 0.56, 0, 0.12, 0),       // molded plinth base
    boxG(0.74, 1.85, 0.22, 0, 1.16, 0),       // inscribed marble shaft
    boxG(0.84, 0.12, 0.28, 0, 2.12, 0),       // architrave cornice
    nonIdx(new THREE.ConeGeometry(0.56, 0.34, 4).rotateY(Math.PI / 4).scale(1.08, 1.0, 0.36).translate(0, 2.34, 0)), // triangular pediment crown
  ], false);
  const steleSpots = [
    // Acropolis Panathenaic Way & Erechtheion/Parthenon decree forest (View 2!)
    [-112, -32, 0.15], [-98, -22, -0.10], [-86, -42, 0.22], [-74, -24, 0.08],
    [-60, -40, -0.12], [-48, -22, 0.10], [-36, -42, 0.05], [-24, -26, -0.08],
    [-10, -44, 0.18], [4, -38, -0.14], [18, -42, 0.20], [-54, -56, 0.30],
    // Royal Stoa & Stoa of Zeus (Law Codes of Solon & Athenian Decrees — View 4!)
    [-386, -500, 1.72], [-384, -494, 1.78], [-388, -474, 1.75], [-386, -464, 1.75],
    [-376, -514, 1.88], [-368, -482, 0.42], [-356, -462, -0.35], [-344, -474, 0.55],
    // Agora Metroon / Bouleuterion & South Stoa archives (View 3!)
    [-396, -418, 1.65], [-398, -406, 1.68], [-352, -342, 0.25], [-305, -298, 0.02],
    // Kerameikos Demosion Sema casualty lists & grave stelai (View 9!)
    [-695, -802, 0.78], [-712, -818, 0.78], [-730, -836, 0.78], [-748, -854, 0.78],
    [-686, -826, -2.35], [-704, -844, -2.35], [-722, -862, -2.35], [-740, -880, -2.35],
    // Theatre of Dionysus choregic decree stelai (View 6!)
    [76, 142, 0.15], [90, 154, 0.05], [106, 156, -0.12], [118, 142, -0.18], [130, 146, -0.25], [68, 152, 0.35],
  ];
  const steleIM = new THREE.InstancedMesh(steleGeo, marble, steleSpots.length);
  steleIM.name = 'athens-decree-stelai';
  steleIM.castShadow = false;
  steleIM.userData.castShadow = false;
  steleIM.receiveShadow = true;
  steleSpots.forEach(([x, z, ry], i) => {
    const sc = 0.88 + rnd() * 0.28;
    dummy.position.set(x, heightAt(x, z), z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    steleIM.setMatrixAt(i, dummy.matrix);
  });
  steleIM.instanceMatrix.needsUpdate = true;
  g.add(steleIM);

  // ---- 5b. CHOREGIC BRONZE TRIPOD MONUMENTS (Sanctuary of Dionysus & Theatre Forecourt — View 6!) ----
  const bronze = bronzeMaterial();
  const tripodBaseGeo = mergeGeometries([
    boxG(1.9, 0.32, 1.9, 0, 0.16, 0),
    boxG(1.45, 0.30, 1.45, 0, 0.47, 0),
    boxG(1.05, 1.45, 1.05, 0, 1.34, 0),
    boxG(1.22, 0.18, 1.22, 0, 2.15, 0),
  ], false);
  const tripodBronzeGeo = mergeGeometries([
    // 3 bronze tripod legs + cauldron bowl + twin ring handles
    boxG(0.08, 1.28, 0.08, 0.32, 2.84, 0.0, 0, 0, 0.14),
    boxG(0.08, 1.28, 0.08, -0.16, 2.84, 0.28, -0.12, 0, -0.08),
    boxG(0.08, 1.28, 0.08, -0.16, 2.84, -0.28, 0.12, 0, -0.08),
    nonIdx(new THREE.SphereGeometry(0.46, 10, 8, 0, Math.PI * 2, Math.PI * 0.4, Math.PI * 0.6).translate(0, 3.38, 0)),
    nonIdx(new THREE.TorusGeometry(0.16, 0.035, 6, 10).translate(0.42, 3.54, 0)),
    nonIdx(new THREE.TorusGeometry(0.16, 0.035, 6, 10).translate(-0.42, 3.54, 0)),
  ], false);
  const tripodSpots = [
    [78, 148, 0.2], [116, 152, -0.3], [134, 138, -0.5], [66, 140, 0.4],
  ];
  const triBaseIM = new THREE.InstancedMesh(tripodBaseGeo, marble, tripodSpots.length);
  const triBronzeIM = new THREE.InstancedMesh(tripodBronzeGeo, bronze, tripodSpots.length);
  triBaseIM.castShadow = true; triBaseIM.receiveShadow = true;
  triBronzeIM.castShadow = false; triBronzeIM.userData.castShadow = false;
  tripodSpots.forEach(([x, z, ry], i) => {
    dummy.position.set(x, heightAt(x, z), z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    triBaseIM.setMatrixAt(i, dummy.matrix);
    triBronzeIM.setMatrixAt(i, dummy.matrix);
  });
  triBaseIM.instanceMatrix.needsUpdate = true;
  triBronzeIM.instanceMatrix.needsUpdate = true;
  g.add(triBaseIM, triBronzeIM);

  // ---- 5c. VARIED WOODEN PRODUCE CRATES & MERCHANT TABLES (V4 Agora edge & V6 forecourt!) ----
  const crateClusterGeo = mergeGeometries([
    boxG(1.35, 0.78, 0.72, 0, 0.39, 0),       // merchant wooden table/bench
    boxG(0.68, 0.46, 0.54, -0.95, 0.23, 0.18, 0, 0.22),
    boxG(0.58, 0.42, 0.48, -0.92, 0.66, 0.16, 0, -0.14),
    boxG(0.64, 0.44, 0.52, 0.92, 0.22, -0.12, 0, -0.18),
  ], false);
  const crateSpots = [
    [-366, -468, 0.25], [-374, -488, 1.55], [-360, -492, 0.85],
    [82, 136, 0.22], [112, 146, -0.35],
  ];
  const crateIM = new THREE.InstancedMesh(crateClusterGeo, timber, crateSpots.length);
  crateIM.name = 'athens-wooden-crate-tables';
  crateIM.castShadow = false;
  crateIM.userData.castShadow = false;
  crateIM.receiveShadow = true;
  crateSpots.forEach(([x, z, ry], i) => {
    dummy.position.set(x, heightAt(x, z), z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    crateIM.setMatrixAt(i, dummy.matrix);
  });
  crateIM.instanceMatrix.needsUpdate = true;
  g.add(crateIM);

  // ---- 6. TIGHT STREET-FRONT SHOP AWNINGS ALONG DENSE 406 BCE AVENUES ----
  // Packs narrow street edges (Marble Workers, Tripods, Panathenaic Way, Peripatos) with lively shopfront awnings!
  const awningGeo = mergeGeometries([
    boxG(0.10, 2.45, 0.10, -1.65, 1.22, 1.15),
    boxG(0.10, 2.45, 0.10, 1.65, 1.22, 1.15),
    boxG(3.6, 0.08, 2.45, 0, 2.68, 0.15, 0.24), // pitched shade cloth awning
  ], false);
  const awningMat = createWovenCanvasMaterial({ animateBreeze: true });
  const awningSpots = [];
  for (const rid of ['panathenaic_way', 'street_of_marble_workers', 'street_of_tripods', 'peripatos']) {
    const rd = ANCIENT_ROADS.find((r) => r.id === rid);
    if (!rd) continue;
    for (let s = 0; s < rd.pts.length - 1; s++) {
      const [x0, z0] = rd.pts[s];
      const [x1, z1] = rd.pts[s + 1];
      const dx = x1 - x0, dz = z1 - z0;
      const segLen = Math.hypot(dx, dz);
      const nx = -dz / Math.max(segLen, 1e-4);
      const nz = dx / Math.max(segLen, 1e-4);
      const nAwn = Math.max(1, Math.floor(segLen / 28));
      for (let k = 0; k < nAwn; k++) {
        const t = (k + 0.25 + rnd() * 0.5) / nAwn;
        const side = (s + k) % 2 === 0 ? 1 : -1;
        const wx = x0 + dx * t + nx * side * (rd.width * 0.5 + 2.4);
        const wz = z0 + dz * t + nz * side * (rd.width * 0.5 + 2.4);
        // Keep Acropolis summit, View 4 camera foreground, Altar of 12 Gods & ALL monuments 100% clear of awnings!
        if (Math.hypot(wx + 26, wz + 18) < 150) continue;
        if (Math.hypot(wx + 334, wz + 476) < 26) continue;
        if (Math.hypot(wx + 348.6, wz + 468.1) < 16) continue;
        let nearMon = false;
        for (const m of Object.values(MONUMENTS_406BCE)) {
          if (Math.hypot(wx - m.enu[0], wz - m.enu[1]) < 16) { nearMon = true; break; }
        }
        if (nearMon) continue;
        awningSpots.push({ x: wx, z: wz, ry: Math.atan2(-nx * side, -nz * side) });
      }
    }
  }
  if (awningSpots.length > 0) {
    const awningIM = new THREE.InstancedMesh(awningGeo, awningMat, awningSpots.length);
    awningIM.name = 'athens-streetfront-awnings';
    awningIM.castShadow = true;
    awningIM.receiveShadow = true;
    awningSpots.forEach((a, i) => {
      dummy.position.set(a.x, heightAt(a.x, a.z), a.z);
      dummy.rotation.set(0, a.ry, 0);
      dummy.scale.set(0.9 + rnd() * 0.3, 1.0, 0.9 + rnd() * 0.25);
      dummy.updateMatrix();
      awningIM.setMatrixAt(i, dummy.matrix);
      col.setHex(rugPalette[i % rugPalette.length]);
      awningIM.setColorAt(i, col);
    });
    awningIM.instanceMatrix.needsUpdate = true;
    awningIM.instanceColor.needsUpdate = true;
    g.add(awningIM);
  }

  return g;
}

export function buildAthensLivingProps() {
  const root = new THREE.Group();
  root.name = 'athens-406bce-living-props';
  root.add(buildAgoraMarketStalls());
  root.add(buildGateStablesAndCarts());
  root.add(buildVotivesHermsAndAltars());
  root.add(buildWeatheredPavingAndPebbles());
  root.add(buildUrbanCivicProps());
  return root;
}
