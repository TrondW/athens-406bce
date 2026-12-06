// Living City Infrastructure & Street Furniture for Summer 406 BCE Athens:
//   - Plethousa Agora ("Full Market"): 72 Classical wicker & dyed-linen market stalls (skenai)
//     with catenary-sagging draped woven canopies, produce crates, woven baskets, hanging textiles,
//     money-changers' tables (trapezai), & sculpted Attic terracotta amphorae
//   - Gate Stables, Water Troughs & Spoked Two-Wheeled Carts inside Athens' major gates
//   - Acropolis Votive Statues, Inscribed Decree Stelai, Sacrificial Braziers, & Street-Corner Herms
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  color, vec3, float, uv, positionLocal, positionWorld, cameraPosition, time,
  mix, smoothstep, clamp, abs, sin, cos, pow, dot, normalize,
  bumpMap, mx_noise_float, mx_fractal_noise_float,
} from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SKY_UNIFORMS } from '../core/webgpu_sky.js';
import { marbleMaterial } from '../materials/marble.js';
import { bronzeMaterial, goldMaterial } from '../materials/metal.js';
import { getPbrSet } from '../materials/pbr_textures.js';
import { heightAt, normalAt } from '../world/athens_heightfield.js';
import { waitForFloraModels } from '../world/athens_flora.js';
import { THEMISTOCLEAN_WALL_RING, HISTORIC_GATES, distToPolylineWithTangent, ANCIENT_ROADS } from './athens_master_plan.js';
import { MONUMENTS_406BCE } from '../data/monuments_406bce.js';
import { bearingToRotY } from '../geo/enu.js';
import { mulberry32 } from '../core/rng.js';

// Shared async Poly Haven 3D Prop GLB loader & exported readiness barrier for athens_main.js
const _propGltfLoader = new GLTFLoader();
const _propModelPromises = [];

export function waitForPropModels() {
  return Promise.all([..._propModelPromises, waitForFloraModels()]);
}

function spawnPolyHavenProp(parent, url, name, instances, { castShadow = false, tint = 0xffffff, roughness = 0.80, overrideMaterial = null } = {}) {
  if (!instances || instances.length === 0) return;
  const p = new Promise((resolve) => {
    _propGltfLoader.load(
      url,
      (gltf) => {
        let srcMesh = null;
        gltf.scene.traverse((o) => {
          if (!srcMesh && o.isMesh && o.geometry) srcMesh = o;
        });
        if (!srcMesh) { resolve(null); return; }
        const geo = srcMesh.geometry;
        if (!geo.attributes.normal) geo.computeVertexNormals();
        const rawMat = Array.isArray(srcMesh.material) ? srcMesh.material[0] : srcMesh.material;
        const mat = overrideMaterial || new THREE.MeshStandardNodeMaterial({
          color: tint,
          map: rawMat?.map || null,
          normalMap: rawMat?.normalMap || null,
          roughnessMap: rawMat?.roughnessMap || null,
          roughness,
          metalness: rawMat?.metalness ?? 0.0,
        });
        if (!overrideMaterial) mat.name = `${name}-mat`;
        const im = new THREE.InstancedMesh(geo, mat, instances.length);
        im.name = name;
        im.castShadow = castShadow;
        im.userData.castShadow = castShadow;
        im.receiveShadow = true;
        const d = new THREE.Object3D();
        for (let i = 0; i < instances.length; i++) {
          const it = instances[i];
          d.position.set(it.x, it.y, it.z);
          d.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0);
          const sx = it.sx ?? it.sc ?? 1;
          const sy = it.sy ?? it.sc ?? 1;
          const sz = it.sz ?? it.sc ?? 1;
          d.scale.set(sx, sy, sz);
          d.updateMatrix();
          im.setMatrixAt(i, d.matrix);
        }
        im.instanceMatrix.needsUpdate = true;
        parent.add(im);
        console.log(`[props] instanced Poly Haven 3D ${name}: ${instances.length} instances`);
        resolve(im);
      },
      undefined,
      () => resolve(null),
    );
  });
  _propModelPromises.push(p);
}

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
function buildDrapedCanopyGeo(W = 5.2, D = 3.9, hBack = 2.94, hFront = 2.46) {
  const nx = 10, nz = 8;
  const parts = [];

  const pt = (u, v) => {
    const x = (u - 0.5) * W;
    const z = (v - 0.5) * D;
    const baseY = hBack + (hFront - hBack) * v;
    // Deep graceful AC Odyssey catenary sag in center + sculpted edge drape along unsupported spans
    const centerSag = 0.42 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
    const edgeSag = 0.13 * Math.sin(Math.PI * u) + 0.085 * Math.sin(Math.PI * v);
    // Subtle cross-drape cloth ripple
    const ripple = 0.025 * Math.sin(u * Math.PI * 3.0) * Math.sin(v * Math.PI);
    const y = baseY - centerSag - edgeSag - ripple;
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

  // Hanging scalloped front valance (+Z edge, v = 1) + corner linen tassels
  for (let i = 0; i < nx; i++) {
    const u0 = i / nx, u1 = (i + 1) / nx;
    const pA = pt(u0, 1), pB = pt(u1, 1);
    const d0 = 0.32 + 0.07 * Math.sin(u0 * Math.PI * 5.0);
    const d1 = 0.32 + 0.07 * Math.sin(u1 * Math.PI * 5.0);
    parts.push(quadG(
      [pA[0], pA[1] - d0, pA[2] + 0.03],
      [pB[0], pB[1] - d1, pB[2] + 0.03],
      pB, pA,
      [u0, 0.99], [u1, 0.99], [u1, 0.88], [u0, 0.88],
    ));
    // Subtle hanging linen tassels at alternate valance peaks
    if (i % 2 === 0) {
      const mx = (pA[0] + pB[0]) * 0.5;
      const my = (pA[1] - d0 + pB[1] - d1) * 0.5;
      const mz = (pA[2] + pB[2]) * 0.5 + 0.04;
      parts.push(nonIdx(new THREE.ConeGeometry(0.032, 0.14, 5).translate(mx, my - 0.06, mz)));
    }
  }

  // Hanging side valances (-X and +X edges)
  for (const side of [0, 1]) {
    const uEdge = side;
    const outX = side === 0 ? -0.02 : 0.02;
    for (let j = 0; j < nz; j++) {
      const v0 = j / nz, v1 = (j + 1) / nz;
      const pA = pt(uEdge, v0), pB = pt(uEdge, v1);
      const d0 = 0.26 + 0.05 * Math.sin(v0 * Math.PI * 4.0);
      const d1 = 0.26 + 0.05 * Math.sin(v1 * Math.PI * 4.0);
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
 * WebGPU TSL Subsurface-Translucent Woven & Bordered Linen Canvas Material for Agora market canopies & hanging textiles.
 * Features backlit Mediterranean sun-glow (dot(-sunDir, viewDir)) + gentle breeze billow + woven linen grid + Greek border stripes.
 * Multiplied automatically by InstancedMesh.instanceColor in Three.js WebGPU!
 */
function createWovenCanvasMaterial({ animateBreeze = true, sssGain = 1.0, baseTint = null } = {}) {
  const mat = new THREE.MeshStandardNodeMaterial({
    color: 0xffffff,
    roughness: 0.88,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  mat.name = animateBreeze ? 'agora-woven-canopy-sss-tsl' : 'agora-hanging-textile-sss-tsl';

  const u = uv().x;
  const v = uv().y;
  const wp = positionWorld;

  if (animateBreeze) {
    // Gentle breeze billow in the sagging canopy center, anchored tightly at the 4 pole corners
    const pinMask = sin(u.mul(3.14159)).mul(sin(v.mul(3.14159)));
    const billow = sin(time.mul(2.1).add(wp.x.mul(0.35)).add(wp.z.mul(0.35))).mul(pinMask).mul(0.068);
    mat.positionNode = positionLocal.add(vec3(float(0.0), billow, float(0.0)));
  }

  // Crisp woven linen warp/weft fabric grid + natural flax slub
  const warp = sin(u.mul(180.0)).mul(0.5).add(0.5);
  const weft = sin(v.mul(160.0)).mul(0.5).add(0.5);
  const weave = warp.mul(0.5).add(weft.mul(0.5)).sub(0.5).mul(0.085);
  const slub = mx_noise_float(wp.mul(3.2)).mul(0.5).add(0.5);

  // Authentic AC Odyssey multi-stripe gold-trimmed navy/ochre border bands along canopy hems & edges (ac_landmarks_04.jpg!)
  const frontBand1 = smoothstep(0.80, 0.82, v).mul(float(1.0).sub(smoothstep(0.85, 0.87, v)));
  const frontBand2 = smoothstep(0.89, 0.905, v).mul(float(1.0).sub(smoothstep(0.935, 0.95, v)));
  const goldHem = smoothstep(0.955, 0.968, v).mul(float(1.0).sub(smoothstep(0.985, 0.995, v)));
  const sideBand = smoothstep(0.035, 0.055, u).mul(float(1.0).sub(smoothstep(0.08, 0.10, u)))
    .add(smoothstep(0.90, 0.92, u).mul(float(1.0).sub(smoothstep(0.945, 0.965, u))));
  // Subtle alternating geometric Greek key ticks inside main border band
  const keyTick = smoothstep(0.35, 0.65, sin(u.mul(110.0)).mul(0.5).add(0.5));
  const borderMask = clamp(frontBand1.mul(float(0.65).add(keyTick.mul(0.35))).add(sideBand), 0.0, 1.0);
  const goldStripeMask = clamp(frontBand2.add(goldHem), 0.0, 1.0);

  // Thin center translucency mask + natural draped fold shading
  const thinMask = sin(u.mul(3.14159)).mul(sin(v.mul(3.14159)));
  const sagShade = float(0.86).add(thinMask.mul(0.16));

  let col = (baseTint ? color(baseTint) : vec3(1.0, 0.99, 0.96)).mul(sagShade).mul(float(0.92).add(slub.mul(0.14)).add(weave));
  const foldShade = float(0.90).add(sin(u.mul(18.0).add(v.mul(7.0))).mul(0.10));
  col = col.mul(foldShade);
  col = mix(col, vec3(0.08, 0.21, 0.42), borderMask.mul(0.55));
  col = mix(col, vec3(1.42, 1.08, 0.36), goldStripeMask.mul(0.86));

  // Subsurface backlit sun transmission: warm golden linen glow when backlit by Aegean sun (keeps jewel blues & crimsons rich!)
  const viewDir = normalize(cameraPosition.sub(wp));
  const sunDir = SKY_UNIFORMS.sunDir;
  const backSun = pow(clamp(dot(sunDir.negate(), viewDir), 0.0, 1.0), float(2.0));
  const sunUp = clamp(sunDir.y.mul(1.8), 0.30, 1.0);
  const sssFactor = float(0.08).add(backSun.mul(0.46)).mul(sunUp).mul(float(sssGain));
  const clothThin = float(0.52).add(thinMask.mul(0.48)).mul(float(1.0).sub(borderMask.mul(0.55)));
  mat.emissiveNode = vec3(1.04, 0.80, 0.46).mul(sssFactor).mul(clothThin).mul(float(0.85).add(slub.mul(0.25)));

  mat.colorNode = col;
  mat.normalNode = bumpMap(slub.mul(0.55).add(weave.mul(4.5)), float(0.52));
  mat.roughnessNode = clamp(float(0.88).add(slub.sub(0.5).mul(0.10)), 0.78, 0.96);
  return mat;
}

/**
 * Custom TSL Attic Red-Figure & Black-Figure Painted Terracotta Band Shader for hero pottery!
 * Renders glossy Attic black slip on foot/neck/lip with warm terracotta belly frieze, Greek meander borders & painted motifs.
 */
function createAtticPaintedPotteryMaterial({ style = 'red-figure', height = 0.80 } = {}) {
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.34,
    metalness: 0.04,
  });
  mat.name = `athens-attic-${style}-pottery-tsl`;

  const hy = clamp(positionLocal.y.div(float(height)), 0.0, 1.0);
  const u = uv().x;
  const wp = positionWorld;
  const clayNoise = mx_noise_float(wp.mul(18.0)).mul(0.5).add(0.5);
  const wheelGroove = sin(hy.mul(140.0)).mul(0.5).add(0.5);

  // Decorative belly frieze band (0.24..0.72), flanked by narrow Greek key / meander borders
  const inFrieze = smoothstep(0.22, 0.25, hy).mul(float(1.0).sub(smoothstep(0.69, 0.72, hy)));
  const lowBorder = smoothstep(0.16, 0.18, hy).mul(float(1.0).sub(smoothstep(0.22, 0.24, hy)));
  const highBorder = smoothstep(0.71, 0.73, hy).mul(float(1.0).sub(smoothstep(0.77, 0.79, hy)));
  const borderBand = clamp(lowBorder.add(highBorder), 0.0, 1.0);

  // Crisp Greek key / meander & palmette frieze patterns along circumference
  const keyPat = smoothstep(0.35, 0.65, sin(u.mul(96.0)).mul(sin(hy.mul(130.0))).mul(0.5).add(0.5));
  const figureWave = smoothstep(0.32, 0.68, sin(u.mul(36.0)).mul(cos(hy.mul(18.0).sub(2.4))).mul(0.5).add(0.5));
  const rayBand = smoothstep(0.04, 0.07, hy).mul(float(1.0).sub(smoothstep(0.14, 0.16, hy)));
  const rays = smoothstep(0.42, 0.58, sin(u.mul(72.0)).mul(0.5).add(0.5));

  const atticClay = color(0xd86b3a).mul(float(0.90).add(clayNoise.mul(0.18)));
  const atticSlip = color(0x1f1a17).mul(float(0.85).add(clayNoise.mul(0.25)));
  const ochreTrim = color(0xe4a25a);

  let col;
  let slipMask;
  if (style === 'red-figure') {
    const redMask = clamp(inFrieze.mul(figureWave.mul(0.88)).add(borderBand.mul(keyPat)).add(rayBand.mul(rays)), 0.0, 1.0);
    col = mix(atticSlip, atticClay, redMask);
    col = mix(col, ochreTrim, borderBand.mul(float(1.0).sub(keyPat)).mul(0.28));
    slipMask = float(1.0).sub(redMask);
  } else {
    const blackBody = float(1.0).sub(inFrieze);
    const blackFig = inFrieze.mul(figureWave);
    slipMask = clamp(blackBody.add(blackFig).add(borderBand.mul(keyPat)), 0.0, 1.0);
    col = mix(atticClay, atticSlip, slipMask);
  }

  mat.colorNode = col;
  mat.roughnessNode = mix(float(0.44), float(0.22), slipMask).add(clayNoise.sub(0.5).mul(0.06));
  mat.normalNode = bumpMap(wheelGroove.mul(0.35).add(clayNoise.mul(0.45)), float(0.28));
  return mat;
}

/** Animated glowing charcoal forge ember bed TSL material for the Bronze-Smith / Armorer shop! */
function createForgeEmberMaterial() {
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.82,
    metalness: 0.05,
  });
  mat.name = 'athens-forge-charcoal-embers-tsl';
  const wp = positionWorld;
  const n1 = mx_noise_float(wp.mul(9.5)).mul(0.5).add(0.5);
  const pulse = sin(time.mul(3.2).add(wp.x.mul(2.4)).add(wp.z.mul(1.7))).mul(0.5).add(0.5);
  const hot = smoothstep(0.32, 0.78, n1.mul(0.75).add(pulse.mul(0.25)));
  mat.colorNode = mix(color(0x1b1715), color(0x6b220c), hot);
  mat.emissiveNode = mix(color(0xff3c08), color(0xffbe38), pow(hot, float(2.0))).mul(hot).mul(float(1.85).add(pulse.mul(0.95)));
  mat.normalNode = bumpMap(n1, float(0.75));
  return mat;
}

/** Whitewashed gypsum wood notice boards (leukomata) with crisp dark terracotta/ink Greek decree lines! */
function createLeukomataDecreeMaterial() {
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.86,
    metalness: 0.0,
  });
  mat.name = 'athens-eponymous-leukomata-tsl';
  const u = uv().x;
  const v = uv().y;
  const wp = positionWorld;
  const grain = mx_noise_float(wp.mul(10.0)).mul(0.5).add(0.5);
  // Warm wooden border frame around each gypsum tablet
  const inTablet = smoothstep(0.06, 0.09, u).mul(float(1.0).sub(smoothstep(0.91, 0.94, u)))
    .mul(smoothstep(0.06, 0.09, v)).mul(float(1.0).sub(smoothstep(0.91, 0.94, v)));
  const inMargins = smoothstep(0.12, 0.15, u).mul(float(1.0).sub(smoothstep(0.85, 0.88, u)))
    .mul(smoothstep(0.12, 0.15, v)).mul(float(1.0).sub(smoothstep(0.85, 0.88, v)));
  // Crisp horizontal rows of painted Greek letters
  const lineWave = smoothstep(0.58, 0.80, sin(v.mul(115.0)).mul(0.5).add(0.5));
  const wordBreak = smoothstep(0.24, 0.42, mx_noise_float(vec3(u.mul(20.0), v.mul(52.0), float(1.7))).mul(0.5).add(0.5));
  const inkMask = inMargins.mul(lineWave).mul(wordBreak);
  const rubricBand = smoothstep(0.78, 0.83, v).mul(float(1.0).sub(smoothstep(0.85, 0.89, v))).mul(inMargins);

  const woodFrame = color(0x6e4e32).mul(float(0.88).add(grain.mul(0.20)));
  const chalkBase = color(0xefe6d2).mul(float(0.92).add(grain.mul(0.12)));
  const charcoalInk = color(0x2d221c);
  const vermilionInk = color(0x9e3222);
  let tabletCol = mix(chalkBase, charcoalInk, inkMask.mul(0.82));
  tabletCol = mix(tabletCol, vermilionInk, rubricBand.mul(lineWave).mul(0.88));
  const col = mix(woodFrame, tabletCol, inTablet);

  mat.colorNode = col;
  mat.normalNode = bumpMap(grain.mul(0.6).add(inTablet.mul(0.4)), float(0.38));
  return mat;
}

/** Translucent frothy silver-white specular flowing water jet TSL material for Classical Stone Fountain Houses (Krenai). */
function createFountainWaterJetMaterial() {
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.06,
    metalness: 0.12,
    transparent: true,
    depthWrite: false,
  });
  mat.name = 'athens-krene-water-jet-tsl';
  const u = uv().x;
  const v = uv().y;
  const streak = sin(v.mul(36.0).sub(time.mul(11.0)).add(sin(u.mul(18.0)).mul(1.8))).mul(0.5).add(0.5);
  const sparkle = pow(streak, float(2.4));
  const coreFade = smoothstep(0.0, 0.15, v).mul(float(1.0).sub(smoothstep(0.92, 1.0, v)));
  mat.colorNode = mix(color(0x9ec4cc), color(0xf4fafc), sparkle);
  mat.emissiveNode = color(0xdaf0f5).mul(sparkle.mul(0.32));
  mat.opacityNode = clamp(float(0.28).add(sparkle.mul(0.42)).mul(float(0.65).add(coreFade.mul(0.35))), 0.18, 0.70);
  return mat;
}

/** Deep realistic dark-turquoise reflective rippling fountain basin water pool TSL material. */
function createFountainPoolMaterial() {
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.07,
    metalness: 0.06,
  });
  mat.name = 'athens-krene-water-pool-tsl';
  const u = uv().x.sub(0.5);
  const v = uv().y.sub(0.46);
  const wp = positionWorld;
  const r1 = u.mul(u).add(v.mul(v)).sqrt();
  const r2 = u.add(0.31).mul(u.add(0.31)).add(v.mul(v)).sqrt();
  const r3 = u.sub(0.31).mul(u.sub(0.31)).add(v.mul(v)).sqrt();
  const rip = sin(r1.mul(58.0).sub(time.mul(6.4)))
    .add(sin(r2.mul(54.0).sub(time.mul(5.8))))
    .add(sin(r3.mul(54.0).sub(time.mul(6.1))))
    .mul(0.18).add(0.5);
  // Crisp white frothy splash-foam rings directly under the 3 lion-spout water jets!
  const ring = (r) => smoothstep(0.015, 0.035, r).mul(float(1.0).sub(smoothstep(0.055, 0.095, r)))
    .add(float(1.0).sub(smoothstep(0.0, 0.042, r)).mul(0.85));
  const splash = clamp(ring(r1).add(ring(r2)).add(ring(r3)), 0.0, 1.0);
  // Deep translucent Aegean teal-slate water with restrained Fresnel glint (ZERO washed-out flat grey!)
  const viewDir = normalize(cameraPosition.sub(wp));
  const fresnel = pow(float(1.0).sub(clamp(viewDir.y, 0.0, 1.0)), float(3.4));
  const glint = pow(clamp(rip, 0.0, 1.0), float(5.0));
  let col = mix(color(0x0d2e38), color(0x215b69), clamp(rip, 0.0, 1.0));
  col = mix(col, color(0x367382), fresnel.mul(0.22));
  col = mix(col, color(0xeaf7fa), splash.mul(0.85));
  mat.colorNode = col;
  mat.emissiveNode = color(0x6ec8d8).mul(glint.mul(0.22)).add(color(0xd8f2f7).mul(splash.mul(0.25)));
  mat.normalNode = bumpMap(rip.add(splash.mul(0.6)), float(0.92));
  return mat;
}

/** Subtle rising translucent frankincense smoke wisps TSL material (opacity <= 0.22, zero steam-pipe look!). */
function createIncenseSmokeMaterial() {
  const mat = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  mat.name = 'athens-thymiaterion-incense-smoke-tsl';
  const u = uv().x;
  const v = uv().y;
  const wp = positionWorld;

  // Delicate curling upward drift
  const swayX = sin(time.mul(1.35).add(v.mul(5.2)).add(wp.x)).mul(v).mul(0.32);
  const swayZ = cos(time.mul(1.10).add(v.mul(4.6)).add(wp.z)).mul(v).mul(0.28);
  mat.positionNode = positionLocal.add(vec3(swayX, float(0.0), swayZ));

  // Soft wispy fBM smoke opacity strictly capped <= 0.22 so it reads as delicate incense!
  const smokeN = mx_fractal_noise_float(vec3(u.mul(3.4).add(wp.x.mul(0.2)), v.mul(4.0).sub(time.mul(0.55)), wp.z.mul(0.2))).mul(0.5).add(0.5);
  const wisp = smoothstep(0.32, 0.82, smokeN);
  const edgeFade = smoothstep(0.08, 0.42, u).mul(float(1.0).sub(smoothstep(0.58, 0.92, u)));
  const vertFade = smoothstep(0.0, 0.20, v).mul(float(1.0).sub(smoothstep(0.48, 1.0, v)));
  const alpha = clamp(wisp.mul(edgeFade).mul(vertFade).mul(0.24), 0.0, 0.22);

  mat.colorNode = mix(color(0xc8bfb2), color(0xe4ddd2), v);
  mat.opacityNode = alpha;
  return mat;
}

/** Weathered oak stave + dark iron hoop TSL material for Poly Haven Barrel_01.glb. */
function createOakBarrelMaterial() {
  const wood = getPbrSet('rough_wood', 2);
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.84,
    metalness: 0.05,
  });
  mat.name = 'athens-oak-hooped-barrel-tsl';

  const ly = positionLocal.y; // Normalized 0..0.96m barrel height
  const u = uv().x;
  const staveGroove = smoothstep(0.10, 0.35, abs(sin(u.mul(44.0))));
  const n = mx_noise_float(positionWorld.mul(6.5)).mul(0.5).add(0.5);

  // 4 crisp horizontal dark hammered-iron barrel hoops
  const band = (h) => float(1.0).sub(smoothstep(0.018, 0.032, abs(ly.sub(h))));
  const hoopMask = clamp(band(0.14).add(band(0.34)).add(band(0.62)).add(band(0.82)), 0.0, 1.0);

  const oakLight = color(0x8e6b47);
  const oakDark = color(0x4f3822);
  const woodCol = mix(oakDark, oakLight, clamp(staveGroove.mul(0.72).add(n.mul(0.28)), 0.0, 1.0));
  const ironCol = color(0x282624).mul(float(0.85).add(n.mul(0.30)));

  mat.colorNode = mix(woodCol, ironCol, hoopMask);
  mat.metalnessNode = mix(float(0.02), float(0.78), hoopMask);
  mat.roughnessNode = mix(float(0.86), float(0.42), hoopMask);
  mat.normalNode = bumpMap(staveGroove.mul(0.55).add(hoopMask.mul(0.85)), float(0.65));
  mat.map = wood.map;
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

/** Build 5 specialized Classical Athenian shop archetypes (kykloi) across the Agora (V3, V4), Theatre (V6) & Dipylon (V9):
 *    0 = Attic Pottery Merchant (Kerameus) — 3-tier display shelves + Attic red/black-figure vases, pots & jugs
 *    1 = Textile & Wool Dyer Shop — tall hanging racks + sun-translucent crimson/saffron/indigo cloaks, bolts & woven rugs
 *    2 = Olive Oil, Wine & Produce Vendor — tables, iron-hooped barrels, cheese boxes, wicker produce/bread baskets, brass vessels & scales
 *    3 = Bronze-Smith / Armorer & Cobbler (Simon's Workshop!) — glowing charcoal forge, hoplite shields, Corinthian helmets, spears & stools
 *    4 = Money-Changer (Trapezites) & Scribe Stall — banking table, bronze coin trays, wax tablets, papyrus scrolls & iron-banded strongbox
 */
function buildAgoraMarketStalls(propPools) {
  const g = new THREE.Group();
  g.name = 'agora-plethousa-market';
  const rnd = mulberry32(4060930);

  // Corner guy-rope helper from pole top to ground stake
  const ropeG = (x0, y0, z0, x1, y1, z1, r = 0.018) => {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
    const len = Math.hypot(dx, dy, dz);
    const cyl = new THREE.CylinderGeometry(r, r, len, 5);
    const q = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(dx / len, dy / len, dz / len),
    );
    cyl.applyQuaternion(q);
    cyl.translate((x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5);
    return nonIdx(cyl);
  };

  // Shared 4-post awning frame base helper — weathered turned cylindrical timber poles with sculpted rings & finials (ac_landmarks_04.jpg!)
  const turnedPole = (px, h, pz) => [
    nonIdx(new THREE.CylinderGeometry(0.068, 0.084, h, 6).translate(px, h * 0.5, pz)),
    nonIdx(new THREE.TorusGeometry(0.088, 0.022, 4, 8).rotateX(Math.PI * 0.5).translate(px, h * 0.44, pz)),
    nonIdx(new THREE.TorusGeometry(0.082, 0.022, 4, 8).rotateX(Math.PI * 0.5).translate(px, h - 0.14, pz)),
    nonIdx(new THREE.OctahedronGeometry(0.082, 0).translate(px, h + 0.05, pz)),
  ];
  const basePosts = (w, d, hB, hF) => {
    const hw = w * 0.5, hd = d * 0.5;
    return [
      ...turnedPole(-hw, hB, -hd),
      ...turnedPole(hw, hB, -hd),
      ...turnedPole(-hw, hF, hd),
      ...turnedPole(hw, hF, hd),
      boxG(w + 0.22, 0.09, 0.09, 0, hB - 0.08, -hd),
      boxG(w + 0.22, 0.09, 0.09, 0, hF - 0.08, hd),
      boxG(0.08, 0.08, d + 0.18, -hw, (hB + hF) * 0.5 - 0.06, 0, Math.atan2(hB - hF, d)),
      boxG(0.08, 0.08, d + 0.18, hw, (hB + hF) * 0.5 - 0.06, 0, Math.atan2(hB - hF, d)),
      ropeG(-hw, hB - 0.10, -hd, -hw - 0.52, 0.02, -hd - 0.45),
      ropeG(hw, hB - 0.10, -hd, hw + 0.52, 0.02, -hd - 0.45),
      ropeG(-hw, hF - 0.10, hd, -hw - 0.52, 0.02, hd + 0.45),
      ropeG(hw, hF - 0.10, hd, hw + 0.52, 0.02, hd + 0.45),
    ];
  };

  // ---- ARCHETYPE 0: ATTIC POTTERY MERCHANT (KERAMEUS) ----
  const potteryFrameGeo = mergeGeometries([
    ...basePosts(4.6, 3.3, 2.94, 2.44),
    // 3-tier stepped wooden display shelving along back wall
    boxG(3.9, 0.10, 0.62, 0, 0.56, -1.18),
    boxG(3.9, 0.10, 0.54, 0, 1.18, -1.28),
    boxG(3.9, 0.10, 0.46, 0, 1.78, -1.36),
    boxG(0.12, 1.85, 0.58, -1.85, 0.92, -1.26),
    boxG(0.12, 1.85, 0.58, 0.0, 0.92, -1.26),
    boxG(0.12, 1.85, 0.58, 1.85, 0.92, -1.26),
    // Side low display plinth & front inspection bench
    boxG(0.75, 0.52, 2.1, -1.78, 0.26, 0.15),
    boxG(2.8, 0.10, 0.95, 0.25, 0.84, 0.65),
    boxG(0.12, 0.82, 0.84, -1.02, 0.41, 0.65),
    boxG(0.12, 0.82, 0.84, 1.52, 0.41, 0.65),
  ], false);

  // ---- ARCHETYPE 1: TEXTILE & WOOL DYER SHOP ----
  const textileFrameGeo = mergeGeometries([
    ...basePosts(4.8, 3.4, 3.04, 2.48),
    // Tall timber cloth-hanging racks (rear high rail, mid display rail, left & right cross-rails)
    boxG(4.4, 0.09, 0.09, 0, 2.55, -1.25),
    boxG(4.4, 0.09, 0.09, 0, 1.88, -0.55),
    boxG(0.12, 2.60, 0.12, -2.05, 1.30, -1.25),
    boxG(0.12, 2.60, 0.12, 2.05, 1.30, -1.25),
    boxG(0.09, 0.09, 2.9, -2.25, 2.15, 0.10),
    boxG(0.09, 0.09, 2.9, 2.25, 2.15, 0.10),
    // Low folding table & stacked dye crates
    boxG(3.2, 0.10, 1.05, 0, 0.86, 0.62),
    boxG(2.9, 0.78, 0.88, 0, 0.42, 0.62),
  ], false);

  // Draped wool cloaks, hanging bolts & wool skeins (split into 2 color layers for rich multi-dye look!)
  const makeDrapedPanel = (x0, yTop, z0, w, h, axis = 'x') => {
    const segs = [];
    const ny = 4;
    for (let j = 0; j < ny; j++) {
      const v0 = j / ny, v1 = (j + 1) / ny;
      const y0 = yTop - v0 * h, y1 = yTop - v1 * h;
      const s0 = Math.sin(v0 * Math.PI) * 0.09;
      const s1 = Math.sin(v1 * Math.PI) * 0.09;
      if (axis === 'x') {
        segs.push(quadG(
          [x0 - w * 0.5, y0, z0 + s0], [x0 + w * 0.5, y0, z0 + s0],
          [x0 + w * 0.5, y1, z0 + s1], [x0 - w * 0.5, y1, z0 + s1],
          [0, v0], [1, v0], [1, v1], [0, v1],
        ));
      } else {
        segs.push(quadG(
          [x0 + s0, y0, z0 - w * 0.5], [x0 + s0, y0, z0 + w * 0.5],
          [x0 + s1, y1, z0 + w * 0.5], [x0 + s1, y1, z0 - w * 0.5],
          [0, v0], [1, v0], [1, v1], [0, v1],
        ));
      }
    }
    return segs;
  };
  const textileDrapePrimaryGeo = mergeGeometries([
    // Rear high draped dyed woolen cloaks (crimson / saffron / indigo)
    ...makeDrapedPanel(-1.25, 2.54, -1.24, 1.05, 1.48, 'x'),
    ...makeDrapedPanel(1.18, 2.54, -1.24, 1.08, 1.42, 'x'),
    // Left side hanging cloth banner
    ...makeDrapedPanel(-2.24, 2.14, -0.35, 0.96, 1.24, 'z'),
    // Stacked folded cloth bolts on counter left
    boxG(0.68, 0.14, 0.48, -0.95, 0.98, 0.62, 0, 0.08),
    boxG(0.62, 0.13, 0.45, -0.94, 1.12, 0.62, 0, -0.06),
    boxG(0.56, 0.12, 0.42, -0.95, 1.24, 0.63, 0, 0.11),
    // Woven Greek rug laid flat in front of textile shop
    boxG(2.45, 0.04, 1.45, 0.0, 0.02, 2.15),
  ], false);
  const textileDrapeAccentGeo = mergeGeometries([
    // Center rear contrast cloak + right side hanging cloth + hanging skeins of wool!
    ...makeDrapedPanel(0.0, 2.54, -1.22, 1.12, 1.52, 'x'),
    ...makeDrapedPanel(2.24, 2.14, 0.25, 0.92, 1.18, 'z'),
    // Hanging skeins of dyed wool along mid crossbar
    ...[-1.3, -0.85, -0.4, 0.4, 0.85, 1.3].map((sx) =>
      nonIdx(new THREE.CylinderGeometry(0.065, 0.085, 0.58, 7).translate(sx, 1.58, -0.55)),
    ),
    // Folded bolts on counter right
    boxG(0.64, 0.14, 0.46, 0.88, 0.98, 0.62, 0, -0.10),
    boxG(0.58, 0.13, 0.42, 0.86, 1.11, 0.62, 0, 0.07),
  ], false);

  // ---- ARCHETYPE 2: OLIVE OIL, WINE & PRODUCE VENDOR ----
  const produceFrameGeo = mergeGeometries([
    ...basePosts(4.6, 3.3, 2.90, 2.40),
    // Merchant counter table + rear bench + stacked wooden produce crates
    boxG(3.85, 0.12, 1.22, 0, 0.92, 0.45),
    boxG(3.62, 0.78, 1.02, 0, 0.44, 0.45),
    boxG(3.2, 0.64, 0.66, 0, 0.32, -1.08),
    boxG(0.84, 0.54, 0.64, -1.62, 0.27, 1.32, 0, 0.14),
    boxG(0.74, 0.46, 0.56, -1.58, 0.77, 1.30, 0, -0.09),
    boxG(0.80, 0.52, 0.62, 1.42, 0.26, 1.28, 0, -0.18),
  ], false);

  // ---- ARCHETYPE 3: BRONZE-SMITH / ARMORER & COBBLER (SIMON'S WORKSHOP!) ----
  const armorerFrameGeo = mergeGeometries([
    ...basePosts(4.8, 3.5, 3.00, 2.46),
    // Wooden weapon & armor display rack along back-right
    boxG(2.6, 0.12, 0.55, 0.85, 0.12, -1.15),
    boxG(0.12, 1.95, 0.12, -0.35, 1.02, -1.15),
    boxG(0.12, 1.95, 0.12, 2.05, 1.02, -1.15),
    boxG(2.55, 0.10, 0.10, 0.85, 1.85, -1.15),
    boxG(2.55, 0.10, 0.10, 0.85, 1.08, -1.15),
    // Heavy oak anvil stump + tool bench + stacked wooden crates
    nonIdx(new THREE.CylinderGeometry(0.32, 0.36, 0.76, 10).translate(-0.55, 0.38, 0.55)),
    boxG(1.85, 0.12, 0.88, 1.15, 0.86, 0.48),
    boxG(1.65, 0.76, 0.72, 1.15, 0.40, 0.48),
    boxG(0.78, 0.52, 0.58, -1.82, 0.26, 1.18, 0, 0.15),
    boxG(0.68, 0.44, 0.50, -1.78, 0.74, 1.16, 0, -0.12),
    // 4 wooden spear shafts leaning in weapon rack
    ...[-0.15, 0.05, 1.68, 1.88].map((sx) =>
      nonIdx(new THREE.CylinderGeometry(0.022, 0.024, 2.35, 6).rotateX(-0.14).translate(sx, 1.16, -1.04)),
    ),
  ], false);

  // Stone charcoal forge hearth (left side of armorer shop)
  const forgeStoneGeo = mergeGeometries([
    boxG(1.22, 0.88, 1.12, -1.48, 0.44, -0.78),
    boxG(1.32, 0.14, 1.22, -1.48, 0.92, -0.78),
    // Stone wind-hood backing
    boxG(1.18, 0.78, 0.24, -1.48, 1.36, -1.24),
  ], false);
  // Glowing charcoal bed inside forge
  const forgeEmberGeo = mergeGeometries([
    nonIdx(new THREE.CylinderGeometry(0.42, 0.46, 0.16, 10).translate(-1.48, 0.98, -0.74)),
    nonIdx(new THREE.DodecahedronGeometry(0.24, 1).scale(1.6, 0.45, 1.4).translate(-1.48, 1.06, -0.74)),
  ], false);
  // Gleaming bronze hoplite shields (aspides), Corinthian helmets, spearheads & anvil!
  const armorerBronzeGeo = mergeGeometries([
    // 3 round convex hoplite shields (aspides) displayed on weapon rack
    ...[0.38, 0.88, 1.38].map((sx) =>
      nonIdx(new THREE.CylinderGeometry(0.42, 0.44, 0.09, 14).rotateX(Math.PI / 2 - 0.18).translate(sx, 1.46, -1.06)),
    ),
    ...[0.38, 0.88, 1.38].map((sx) =>
      nonIdx(new THREE.TorusGeometry(0.42, 0.032, 6, 16).rotateX(-0.18).translate(sx, 1.46, -1.02)),
    ),
    // 2 Corinthian bronze helmets displayed on counter / rack pegs
    ...[0.68, 1.32].map((hx) =>
      nonIdx(new THREE.SphereGeometry(0.16, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.72).translate(hx, 1.06, 0.48)),
    ),
    ...[0.68, 1.32].map((hx) =>
      nonIdx(new THREE.TorusGeometry(0.16, 0.032, 6, 10, Math.PI).rotateY(Math.PI / 2).translate(hx, 1.18, 0.48)),
    ),
    // 4 bronze spearheads atop shafts
    ...[-0.15, 0.05, 1.68, 1.88].map((sx) =>
      nonIdx(new THREE.ConeGeometry(0.042, 0.26, 5).rotateX(-0.14).translate(sx, 2.38, -1.21)),
    ),
    // Forged bronze anvil atop oak stump
    boxG(0.44, 0.20, 0.22, -0.55, 0.86, 0.55),
    nonIdx(new THREE.ConeGeometry(0.09, 0.24, 6).rotateZ(-Math.PI / 2).translate(-0.24, 0.90, 0.55)),
  ], false);

  // ---- ARCHETYPE 4: MONEY-CHANGER (TRAPEZITES) & SCRIBE STALL ----
  const scribeFrameGeo = mergeGeometries([
    ...basePosts(4.3, 3.1, 2.84, 2.38),
    // Neat wooden banking counter (trapeza) with raised back rim & privacy rail
    boxG(3.35, 0.11, 1.10, 0, 0.88, 0.35),
    boxG(3.15, 0.80, 0.92, 0, 0.42, 0.35),
    boxG(3.40, 0.08, 0.08, 0, 1.05, -0.18),
    // Heavy oak iron-banded strongbox tucked behind banking table
    boxG(0.92, 0.56, 0.58, -1.18, 0.28, -0.92, 0, 0.16),
    boxG(0.96, 0.08, 0.62, -1.18, 0.58, -0.92, 0, 0.16),
    // Rear scroll shelving cabinet
    boxG(1.65, 1.35, 0.44, 0.85, 0.68, -1.12),
  ], false);

  // Bronze coin trays, stacked tetradrachms, balance scale & strongbox iron bands
  const scribeBronzeGeo = mergeGeometries([
    // Two shallow bronze coin counting trays + stacked coin piles
    nonIdx(new THREE.CylinderGeometry(0.24, 0.21, 0.04, 12).translate(-0.62, 0.96, 0.42)),
    nonIdx(new THREE.CylinderGeometry(0.20, 0.18, 0.04, 12).translate(-0.08, 0.96, 0.48)),
    nonIdx(new THREE.CylinderGeometry(0.045, 0.045, 0.08, 8).translate(-0.68, 1.01, 0.40)),
    nonIdx(new THREE.CylinderGeometry(0.045, 0.045, 0.06, 8).translate(-0.56, 1.00, 0.45)),
    nonIdx(new THREE.CylinderGeometry(0.045, 0.045, 0.09, 8).translate(-0.12, 1.01, 0.46)),
    // Strongbox metal straps & clasp
    boxG(0.08, 0.62, 0.62, -1.46, 0.31, -0.92, 0, 0.16),
    boxG(0.08, 0.62, 0.62, -0.90, 0.31, -0.92, 0, 0.16),
    // Brass balance scale on right counter
    nonIdx(new THREE.CylinderGeometry(0.10, 0.13, 0.04, 8).translate(0.95, 0.96, 0.45)),
    nonIdx(new THREE.CylinderGeometry(0.020, 0.026, 0.40, 6).translate(0.95, 1.18, 0.45)),
    boxG(0.44, 0.022, 0.022, 0.95, 1.35, 0.45, 0, 0.20, 0.05),
    nonIdx(new THREE.CylinderGeometry(0.085, 0.055, 0.032, 8).translate(0.75, 1.15, 0.49)),
    nonIdx(new THREE.CylinderGeometry(0.085, 0.055, 0.032, 8).translate(1.15, 1.19, 0.41)),
  ], false);

  // Ivory wax writing tablets (diptychs) & rolled papyrus scrolls!
  const scribeIvoryGeo = mergeGeometries([
    // Open diptych wax writing tablets on banking table
    boxG(0.32, 0.03, 0.42, 0.42, 0.95, 0.36, 0, 0.18),
    boxG(0.32, 0.03, 0.42, 0.72, 0.96, 0.31, 0, 0.18, 0.12),
    // Rolled papyrus scrolls stacked on counter & standing in scroll bucket
    nonIdx(new THREE.CylinderGeometry(0.038, 0.038, 0.44, 8).rotateZ(Math.PI / 2).rotateY(0.25).translate(-1.12, 0.97, 0.38)),
    nonIdx(new THREE.CylinderGeometry(0.036, 0.036, 0.42, 8).rotateZ(Math.PI / 2).rotateY(-0.18).translate(-1.08, 0.97, 0.50)),
    nonIdx(new THREE.CylinderGeometry(0.036, 0.036, 0.42, 8).rotateZ(Math.PI / 2).rotateY(0.10).translate(-1.10, 1.03, 0.44)),
    // Upright scrolls on rear cabinet
    ...[0.42, 0.54, 0.66, 0.98, 1.12, 1.24].map((sx) =>
      nonIdx(new THREE.CylinderGeometry(0.035, 0.035, 0.36, 7).translate(sx, 1.52, -1.08)),
    ),
  ], false);

  // Brass merchant balance scale (for Produce Vendors)
  const scaleGeo = mergeGeometries([
    nonIdx(new THREE.CylinderGeometry(0.11, 0.14, 0.04, 8).translate(0.92, 1.00, 0.55)),
    nonIdx(new THREE.CylinderGeometry(0.022, 0.028, 0.42, 6).translate(0.92, 1.22, 0.55)),
    boxG(0.46, 0.024, 0.024, 0.92, 1.40, 0.55, 0, 0.22, 0.06),
    nonIdx(new THREE.CylinderGeometry(0.09, 0.06, 0.035, 8).translate(0.71, 1.19, 0.59)),
    nonIdx(new THREE.CylinderGeometry(0.09, 0.06, 0.035, 8).translate(1.13, 1.23, 0.51)),
  ], false);

  // Golden-crusted Attic round bread loaves stacked on Produce counters
  const breadGeo = mergeGeometries([
    nonIdx(new THREE.SphereGeometry(0.16, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.62).scale(1.25, 0.72, 1.15).translate(-1.02, 0.99, 0.45)),
    nonIdx(new THREE.SphereGeometry(0.15, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.62).scale(1.20, 0.70, 1.10).translate(-0.78, 0.99, 0.62)),
    nonIdx(new THREE.SphereGeometry(0.14, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.62).scale(1.22, 0.68, 1.12).translate(-0.92, 1.10, 0.52)),
  ], false);

  const canopyGeo = buildDrapedCanopyGeo(5.2, 3.9, 2.94, 2.44);
  const basketGeo = buildWickerBasketGeo();
  const amphGeo = buildAmphoraGeo();
  const produceGeo = nonIdx(new THREE.SphereGeometry(0.28, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.65));

  // ---- CURATED HERO SHOWCASE SHOPS (V4 AGORA, V6 THEATRE, V9 DIPYLON) + AGORA KYKLOI CLUSTERS ----
  const stalls = [];
  // 1. Curated V4 Agora Showcase Shops (3 dramatically distinct hero shops cleanly framed in V4 + all 5 across V3/V6/V9!)
  const curatedShops = [
    // V4 Left-Midground (+Z side): Attic Pottery Merchant (Kerameus) + vibrant Textile & Wool Dyer + Armorer/Produce!
    { x: -366.5, z: -464.0, rotY: 2.48, type: 0 },        // Attic Pottery Merchant (Kerameus) — red/black-figure vases on 3-tier shelves!
    { x: -374.5, z: -458.0, rotY: 2.28, type: 1 },        // Textile & Wool Dyer Shop — overflowing crimson/saffron/indigo cloth bolts!
    { x: -383.5, z: -454.0, rotY: 1.52, type: 3 },        // Bronze-Smith / Armorer (Simon's Workshop!) — gleaming hoplite shields & forge!
    // V4 Right-Midground (-Z side): Olive Oil/Produce Vendor & Money-Changer/Scribe facing South into V4
    { x: -364.5, z: -498.5, rotY: 0.25, type: 2 },        // Olive Oil, Wine & Produce Vendor — baskets, barrels, brass scales!
    { x: -375.0, z: -501.5, rotY: 0.20, type: 4 },        // Money-Changer (Trapezites) & Scribe — coin trays, wax tablets, scrolls!
    // V6 Theatre of Dionysus Festival Shops
    { x: 74, z: 138, rotY: 0.28, type: 2 },               // Wine & Produce Festival Vendor
    { x: 86, z: 162, rotY: Math.PI - 0.15, type: 0 },     // Attic Pottery Souvenir Merchant
    { x: 118, z: 138, rotY: -0.32, type: 1 },             // Festive Saffron/Crimson Textile Stall
    { x: 132, z: 152, rotY: -0.58, type: 4 },             // Festival Scribe & Money-Changer
    // V9 Dipylon Gate & Kerameikos (literally "Potter's Quarter"!)
    { x: -692, z: -772, rotY: 0.78, type: 0 },            // Kerameikos Master Potter's Stall #1
    { x: -746, z: -744, rotY: 0.92, type: 0 },            // Kerameikos Master Potter's Stall #2
    { x: -678, z: -788, rotY: 0.75, type: 2 },            // Dipylon Gate Provisions & Wine Vendor
    { x: -724, z: -754, rotY: 1.15, type: 3 },            // Kerameikos Bronze-Smith & Wheelwright
  ];
  stalls.push(...curatedShops);

  // 2. Market clusters (kykloi) across the open Classical Agora (V3!) — strictly keeping Panathenaic Way & V4 walkway open!
  const panathenaic = ANCIENT_ROADS.find((r) => r.id === 'panathenaic_way').pts;
  const clusters = [
    { cx: -355, cz: -446, rx: 30, rz: 20, count: 14, rot: 0.20, types: [0, 1, 2, 4] },
    { cx: -340, cz: -380, rx: 38, rz: 30, count: 24, rot: 0.05, types: [0, 1, 2, 3, 4] },
    { cx: -290, cz: -340, rx: 30, rz: 24, count: 16, rot: -0.15, types: [1, 2, 0, 4] },
    { cx: -378, cz: -335, rx: 24, rz: 18, count: 12, rot: 0.10, types: [3, 0, 2, 1] }, // SW Agora near Simon's Workshop!
  ];

  for (const c of clusters) {
    let tries = 0;
    let added = 0;
    while (added < c.count && tries < c.count * 12) {
      tries++;
      const x = c.cx + (rnd() - 0.5) * c.rx * 2;
      const z = c.cz + (rnd() - 0.5) * c.rz * 2;
      if (distToPolylineWithTangent(x, z, panathenaic).dist < 11.2) continue;
      // Keep View 4 eye-level camera foreground (-348, -478), Altar of 12 Gods (-348.6, -468.1) & V6 Agora SW Nymphaeum (-355, -408) clear!
      if (Math.hypot(x + 348, z + 478) < 22.0) continue;
      if (Math.hypot(x + 348.6, z + 468.1) < 15.0) continue;
      if (Math.hypot(x + 355, z + 408) < 22.0) continue;
      if (stalls.some((s) => Math.hypot(x - s.x, z - s.z) < 6.4)) continue;
      stalls.push({
        x,
        z,
        rotY: c.rot + (rnd() - 0.5) * 0.28,
        type: c.types[(added + Math.floor(rnd() * c.types.length)) % c.types.length],
      });
      added++;
    }
  }

  // Materials
  const timberMat = marbleMaterial({ variant: 'timber' });
  const porosMat = marbleMaterial({ variant: 'poros' });
  const canopyMat = createWovenCanvasMaterial({ animateBreeze: true, sssGain: 1.0 });
  const textileMat = createWovenCanvasMaterial({ animateBreeze: false, sssGain: 0.72 });
  const wickerMat = createWickerMaterial();
  const terracottaMat = marbleMaterial({ variant: 'terracotta' });
  const bronzeMat = bronzeMaterial();
  const forgeEmberMat = createForgeEmberMaterial();
  const produceMat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.72, metalness: 0.0 });
  const breadMat = new THREE.MeshStandardNodeMaterial({ color: 0xc58e49, roughness: 0.84, metalness: 0.0 });
  const ivoryMat = new THREE.MeshStandardNodeMaterial({ color: 0xeae0c8, roughness: 0.55, metalness: 0.0 });

  // Archetype-specific V6 Classical Mediterranean jewel-tone canopy palettes:
  // Deep Aegean royal blue (#1e4675), rich madder crimson (#8f2d28), warm saffron gold (#cf9532), deep emerald-teal (#245c50) & crisp warm linen!
  const canopyPalettesByType = [
    [0x1e4675, 0xcf9532, 0xede4d0, 0x8f2d28], // 0: Pottery — Aegean royal blue, saffron gold, crisp linen, madder crimson
    [0x8f2d28, 0x1e4675, 0xcf9532, 0x245c50], // 1: Textile Dyer — rich madder crimson, Aegean royal blue, saffron gold, emerald-teal!
    [0x245c50, 0xcf9532, 0xede4d0, 0x1e4675], // 2: Olive Oil / Wine / Produce — deep emerald-teal, saffron gold, warm linen, Aegean blue
    [0x1e4675, 0x8f2d28, 0xcf9532, 0x245c50], // 3: Bronze-Smith / Armorer — Aegean royal blue, madder crimson, saffron gold, emerald-teal
    [0x1e4675, 0xede4d0, 0xcf9532, 0x245c50], // 4: Money-Changer / Scribe — civic Aegean royal blue, crisp linen, saffron gold, teal
  ];
  const textilePrimaryPalette = [0x8f2d28, 0x1e4675, 0xcf9532, 0x245c50, 0xa2302a];
  const textileAccentPalette = [0xd8a238, 0x1c4878, 0x9b2e28, 0xf0e8d6, 0x245c50];
  const producePalette = [0x4c5d2c, 0x5c3650, 0xa2372a, 0xc28a2b, 0xc8b272, 0x7e372b];

  // Bucket stalls by archetype
  const byType = [[], [], [], [], []];
  for (const s of stalls) byType[s.type].push(s);

  const frameGeos = [potteryFrameGeo, textileFrameGeo, produceFrameGeo, armorerFrameGeo, scribeFrameGeo];
  const frameNames = ['shops-pottery-frames', 'shops-textile-frames', 'shops-produce-frames', 'shops-armorer-frames', 'shops-scribe-frames'];

  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const toWorld = (s, lx, lz) => {
    const c = Math.cos(s.rotY), sn = Math.sin(s.rotY);
    return [s.x + lx * c + lz * sn, s.z - lx * sn + lz * c];
  };

  // Shared canopies for all stalls (color-coded per shop archetype, castShadow = false for V7/V9 >= 32 FPS!)
  const canopyIM = new THREE.InstancedMesh(canopyGeo, canopyMat, stalls.length);
  canopyIM.name = 'agora-translucent-canopies';
  canopyIM.castShadow = false;
  canopyIM.userData.castShadow = false;
  canopyIM.receiveShadow = true;

  stalls.forEach((s, i) => {
    const y = heightAt(s.x, s.z);
    dummy.position.set(s.x, y, s.z);
    dummy.rotation.set(0, s.rotY, 0);
    const scX = s.type === 4 ? 0.90 : s.type === 1 ? 1.04 : 1.0;
    const scZ = s.type === 4 ? 0.90 : 1.0;
    dummy.scale.set(scX, 1.0, scZ);
    dummy.updateMatrix();
    canopyIM.setMatrixAt(i, dummy.matrix);
    const pal = canopyPalettesByType[s.type];
    col.setHex(pal[Math.floor(rnd() * pal.length)]);
    canopyIM.setColorAt(i, col);
  });
  canopyIM.instanceMatrix.needsUpdate = true;
  canopyIM.instanceColor.needsUpdate = true;
  g.add(canopyIM);

  // Per-archetype frame InstancedMeshes
  for (let t = 0; t < 5; t++) {
    const list = byType[t];
    if (list.length === 0) continue;
    const im = new THREE.InstancedMesh(frameGeos[t], timberMat, list.length);
    im.name = frameNames[t];
    im.castShadow = true;
    im.receiveShadow = true;
    list.forEach((s, i) => {
      dummy.position.set(s.x, heightAt(s.x, s.z), s.z);
      dummy.rotation.set(0, s.rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    });
    im.instanceMatrix.needsUpdate = true;
    g.add(im);
  }

  // ---- POPULATE ARCHETYPE 0: ATTIC POTTERY MERCHANTS (KERAMEUS) ----
  const potteryStalls = byType[0];
  if (potteryStalls.length > 0 && propPools) {
    const amphIM = new THREE.InstancedMesh(amphGeo, terracottaMat, potteryStalls.length * 4);
    amphIM.castShadow = false; amphIM.userData.castShadow = false;
    potteryStalls.forEach((s, i) => {
      const y = heightAt(s.x, s.z);
      // Shelf Tier 1 (y+0.61), Tier 2 (y+1.23), Tier 3 (y+1.83) packed with varied Poly Haven Attic pottery!
      const shelfItems = [
        { pool: 'ceramicVase2', lx: -1.35, ly: 0.61, lz: -1.16, sc: 0.72 },
        { pool: 'ceramicVase3', lx: -0.55, ly: 0.61, lz: -1.16, sc: 0.68 },
        { pool: 'antiqueVases', lx: 0.35, ly: 0.61, lz: -1.16, sc: 0.66 },
        { pool: 'ceramicVase4', lx: 1.25, ly: 0.61, lz: -1.16, sc: 0.78 },
        { pool: 'smallVases', lx: -1.25, ly: 1.23, lz: -1.26, sc: 0.74 },
        { pool: 'jugs', lx: -0.45, ly: 1.23, lz: -1.26, sc: 0.88 },
        { pool: 'ceramicPot', lx: 0.35, ly: 1.23, lz: -1.26, sc: 0.90 },
        { pool: 'ceramicVase2', lx: 1.20, ly: 1.23, lz: -1.26, sc: 0.64 },
        { pool: 'jugs', lx: -1.10, ly: 1.83, lz: -1.35, sc: 0.82 },
        { pool: 'ceramicVase4', lx: 0.0, ly: 1.83, lz: -1.35, sc: 0.74 },
        { pool: 'ceramicPot', lx: 1.05, ly: 1.83, lz: -1.35, sc: 0.84 },
        // Front inspection table hero red/black-figure vases & ground display cluster!
        { pool: 'ceramicVase3', lx: -0.45, ly: 0.89, lz: 0.65, sc: 0.82 },
        { pool: 'ceramicVase2', lx: 0.35, ly: 0.89, lz: 0.68, sc: 0.78 },
        { pool: 'jugs', lx: 1.02, ly: 0.89, lz: 0.62, sc: 0.95 },
        { pool: 'antiqueVases', lx: -1.78, ly: 0.52, lz: 0.55, sc: 0.96 },
        { pool: 'ceramicVase3', lx: 1.95, ly: 0.0, lz: 0.95, sc: 1.08 },
        { pool: 'ceramicPot', lx: -1.52, ly: 0.0, lz: 1.38, sc: 1.02 },
      ];
      for (const it of shelfItems) {
        const [wx, wz] = toWorld(s, it.lx, it.lz);
        const wy = it.ly > 0.05 ? y + it.ly : heightAt(wx, wz);
        propPools[it.pool].push({ x: wx, y: wy, z: wz, ry: s.rotY + rnd() * Math.PI * 2, sc: it.sc * (0.92 + rnd() * 0.16) });
      }
      // 4 terracotta amphorae flanking booth entrance & hanging from eaves
      for (let k = 0; k < 4; k++) {
        const lx = k < 2 ? 1.95 + k * 0.38 : (k === 2 ? -1.45 : 1.45);
        const lz = k < 2 ? -0.15 + k * 0.55 : 1.56;
        const [ax, az] = toWorld(s, lx, lz);
        dummy.position.set(ax, k < 2 ? heightAt(ax, az) : y + 1.84, az);
        dummy.rotation.set(k < 2 ? 0 : 0.08, s.rotY + k * 1.1, k < 2 ? 0 : 0.05);
        const asc = k < 2 ? 0.88 + rnd() * 0.24 : 0.52;
        dummy.scale.set(asc, asc, asc);
        dummy.updateMatrix();
        amphIM.setMatrixAt(i * 4 + k, dummy.matrix);
      }
    });
    amphIM.instanceMatrix.needsUpdate = true;
    g.add(amphIM);
  }

  // ---- POPULATE ARCHETYPE 1: TEXTILE & WOOL DYER SHOPS ----
  const textileStalls = byType[1];
  if (textileStalls.length > 0) {
    const texPriIM = new THREE.InstancedMesh(textileDrapePrimaryGeo, textileMat, textileStalls.length);
    const texAccIM = new THREE.InstancedMesh(textileDrapeAccentGeo, textileMat, textileStalls.length);
    texPriIM.castShadow = false; texPriIM.userData.castShadow = false; texPriIM.receiveShadow = true;
    texAccIM.castShadow = false; texAccIM.userData.castShadow = false; texAccIM.receiveShadow = true;
    textileStalls.forEach((s, i) => {
      const y = heightAt(s.x, s.z);
      dummy.position.set(s.x, y, s.z);
      dummy.rotation.set(0, s.rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      texPriIM.setMatrixAt(i, dummy.matrix);
      texAccIM.setMatrixAt(i, dummy.matrix);
      col.setHex(textilePrimaryPalette[i % textilePrimaryPalette.length]);
      texPriIM.setColorAt(i, col);
      col.setHex(textileAccentPalette[(i + 2) % textileAccentPalette.length]);
      texAccIM.setColorAt(i, col);
      if (propPools) {
        const [bx, bz] = toWorld(s, -1.85, 1.05);
        propPools.cheeseBoxes.push({ x: bx, y: heightAt(bx, bz), z: bz, ry: s.rotY + 0.25, sc: 1.12 });
        const [px, pz] = toWorld(s, 1.85, 0.95);
        propPools.ceramicPot.push({ x: px, y: heightAt(px, pz), z: pz, ry: rnd() * Math.PI * 2, sc: 1.18 });
        const [tx, tz] = toWorld(s, 0.0, 1.85);
        if (i % 2 === 0) propPools.tables.push({ x: tx, y: heightAt(tx, tz), z: tz, ry: s.rotY, sc: 0.96 });
      }
    });
    texPriIM.instanceMatrix.needsUpdate = true; texPriIM.instanceColor.needsUpdate = true;
    texAccIM.instanceMatrix.needsUpdate = true; texAccIM.instanceColor.needsUpdate = true;
    g.add(texPriIM, texAccIM);
  }

  // ---- POPULATE ARCHETYPE 2: OLIVE OIL, WINE & PRODUCE VENDORS ----
  const produceStalls = byType[2];
  if (produceStalls.length > 0) {
    const scaleIM = new THREE.InstancedMesh(scaleGeo, bronzeMat, produceStalls.length);
    const breadIM = new THREE.InstancedMesh(breadGeo, breadMat, produceStalls.length);
    const basketIM = new THREE.InstancedMesh(basketGeo, wickerMat, produceStalls.length * 4);
    const produceIM = new THREE.InstancedMesh(produceGeo, produceMat, produceStalls.length * 4);
    for (const im of [scaleIM, breadIM, basketIM, produceIM]) {
      im.castShadow = false; im.userData.castShadow = false; im.receiveShadow = true;
    }
    const basketOffsets = [
      [-0.36, 0.98, 0.46, 0.85],
      [0.36, 0.98, 0.44, 0.92],
      [1.12, 0.00, 1.34, 1.14],
      [-0.65, 0.00, 1.48, 1.04],
    ];
    produceStalls.forEach((s, i) => {
      const y = heightAt(s.x, s.z);
      dummy.position.set(s.x, y, s.z);
      dummy.rotation.set(0, s.rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      scaleIM.setMatrixAt(i, dummy.matrix);
      breadIM.setMatrixAt(i, dummy.matrix);

      for (let b = 0; b < 4; b++) {
        const [lx, ly, lz, sc] = basketOffsets[b];
        const [wx, wz] = toWorld(s, lx, lz);
        const wy = ly > 0.1 ? y + ly : heightAt(wx, wz);
        dummy.position.set(wx, wy, wz);
        dummy.rotation.set(0, s.rotY + b * 1.1, 0);
        dummy.scale.set(sc, sc, sc);
        dummy.updateMatrix();
        basketIM.setMatrixAt(i * 4 + b, dummy.matrix);

        dummy.position.set(wx, wy + 0.44 * sc, wz);
        dummy.scale.set(sc * 1.05, sc * 0.72, sc * 1.05);
        dummy.updateMatrix();
        produceIM.setMatrixAt(i * 4 + b, dummy.matrix);
        col.setHex(producePalette[Math.floor(rnd() * producePalette.length)]);
        produceIM.setColorAt(i * 4 + b, col);
      }

      if (propPools) {
        const [bx1, bz1] = toWorld(s, -2.02, 0.72);
        propPools.barrels.push({ x: bx1, y: heightAt(bx1, bz1), z: bz1, ry: rnd() * Math.PI * 2, sc: 0.90 + rnd() * 0.14 });
        const [bx2, bz2] = toWorld(s, -1.96, -0.25);
        propPools.barrels2.push({ x: bx2, y: heightAt(bx2, bz2), z: bz2, ry: rnd() * Math.PI * 2, sc: 0.92 + rnd() * 0.14 });
        const [cx, cz] = toWorld(s, 0.25, 1.38);
        propPools.cheeseBoxes.push({ x: cx, y: heightAt(cx, cz), z: cz, ry: s.rotY + 0.12, sc: 1.08 });
        const [bpX, bpZ] = toWorld(s, 1.48, 0.45);
        propPools.brassPots.push({ x: bpX, y: y + 0.98, z: bpZ, ry: rnd() * Math.PI * 2, sc: 0.92 });
        const [bvX, bvZ] = toWorld(s, -1.48, 0.48);
        propPools.brassVases.push({ x: bvX, y: y + 0.98, z: bvZ, ry: rnd() * Math.PI * 2, sc: 0.84 });
        if (i % 2 === 0) {
          const [tx, tz] = toWorld(s, -0.15, 2.02);
          propPools.tables.push({ x: tx, y: heightAt(tx, tz), z: tz, ry: s.rotY + (rnd() - 0.5) * 0.18, sc: 0.98 });
        }
      }
    });
    scaleIM.instanceMatrix.needsUpdate = true;
    breadIM.instanceMatrix.needsUpdate = true;
    basketIM.instanceMatrix.needsUpdate = true;
    produceIM.instanceMatrix.needsUpdate = true;
    produceIM.instanceColor.needsUpdate = true;
    g.add(scaleIM, breadIM, basketIM, produceIM);
  }

  // ---- POPULATE ARCHETYPE 3: BRONZE-SMITH / ARMORER & COBBLER (SIMON'S WORKSHOP!) ----
  const armorerStalls = byType[3];
  if (armorerStalls.length > 0) {
    const forgeStoneIM = new THREE.InstancedMesh(forgeStoneGeo, porosMat, armorerStalls.length);
    const forgeEmberIM = new THREE.InstancedMesh(forgeEmberGeo, forgeEmberMat, armorerStalls.length);
    const armorerBronzeIM = new THREE.InstancedMesh(armorerBronzeGeo, bronzeMat, armorerStalls.length);
    forgeStoneIM.castShadow = true; forgeStoneIM.receiveShadow = true;
    forgeEmberIM.castShadow = false; forgeEmberIM.userData.castShadow = false;
    armorerBronzeIM.castShadow = false; armorerBronzeIM.userData.castShadow = false;
    armorerStalls.forEach((s, i) => {
      const y = heightAt(s.x, s.z);
      dummy.position.set(s.x, y, s.z);
      dummy.rotation.set(0, s.rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      forgeStoneIM.setMatrixAt(i, dummy.matrix);
      forgeEmberIM.setMatrixAt(i, dummy.matrix);
      armorerBronzeIM.setMatrixAt(i, dummy.matrix);
      if (propPools) {
        const [chX, chZ] = toWorld(s, 0.35, 1.38);
        propPools.chairs.push({ x: chX, y: heightAt(chX, chZ), z: chZ, ry: s.rotY + 2.4, sc: 0.96 });
        const [ch2X, ch2Z] = toWorld(s, -0.55, 1.52);
        propPools.chairs.push({ x: ch2X, y: heightAt(ch2X, ch2Z), z: ch2Z, ry: s.rotY - 2.6, sc: 0.92 });
        const [qbX, qbZ] = toWorld(s, -1.98, 0.15);
        propPools.barrels2.push({ x: qbX, y: heightAt(qbX, qbZ), z: qbZ, ry: rnd() * Math.PI * 2, sc: 0.92 });
        const [bpX, bpZ] = toWorld(s, 1.72, 0.45);
        propPools.brassPots.push({ x: bpX, y: y + 0.92, z: bpZ, ry: rnd() * Math.PI * 2, sc: 1.05 });
        const [t2X, t2Z] = toWorld(s, 1.85, 1.48);
        propPools.tables2.push({ x: t2X, y: heightAt(t2X, t2Z), z: t2Z, ry: s.rotY - 0.18, sc: 0.94 });
      }
    });
    forgeStoneIM.instanceMatrix.needsUpdate = true;
    forgeEmberIM.instanceMatrix.needsUpdate = true;
    armorerBronzeIM.instanceMatrix.needsUpdate = true;
    g.add(forgeStoneIM, forgeEmberIM, armorerBronzeIM);
  }

  // ---- POPULATE ARCHETYPE 4: MONEY-CHANGER (TRAPEZITES) & SCRIBE STALLS ----
  const scribeStalls = byType[4];
  if (scribeStalls.length > 0) {
    const scribeBronzeIM = new THREE.InstancedMesh(scribeBronzeGeo, bronzeMat, scribeStalls.length);
    const scribeIvoryIM = new THREE.InstancedMesh(scribeIvoryGeo, ivoryMat, scribeStalls.length);
    scribeBronzeIM.castShadow = false; scribeBronzeIM.userData.castShadow = false;
    scribeIvoryIM.castShadow = false; scribeIvoryIM.userData.castShadow = false;
    scribeStalls.forEach((s, i) => {
      const y = heightAt(s.x, s.z);
      dummy.position.set(s.x, y, s.z);
      dummy.rotation.set(0, s.rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      scribeBronzeIM.setMatrixAt(i, dummy.matrix);
      scribeIvoryIM.setMatrixAt(i, dummy.matrix);
      if (propPools) {
        const [chX, chZ] = toWorld(s, 0.10, -0.58);
        propPools.chairs.push({ x: chX, y: heightAt(chX, chZ), z: chZ, ry: s.rotY, sc: 0.96 });
        const [t2X, t2Z] = toWorld(s, -0.05, 1.48);
        if (i % 2 === 0) propPools.tables2.push({ x: t2X, y: heightAt(t2X, t2Z), z: t2Z, ry: s.rotY, sc: 0.92 });
        const [jX, jZ] = toWorld(s, 1.32, 0.35);
        propPools.jugs.push({ x: jX, y: y + 0.93, z: jZ, ry: rnd() * Math.PI * 2, sc: 0.78 });
      }
    });
    scribeBronzeIM.instanceMatrix.needsUpdate = true;
    scribeIvoryIM.instanceMatrix.needsUpdate = true;
    g.add(scribeBronzeIM, scribeIvoryIM);
  }

  return g;
}

/** Build Stables, Water Troughs & Spoked Two-Wheeled Attic Carts loaded with real Poly Haven barrels & amphorae! */
function buildGateStablesAndCarts(propPools) {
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
  // Burlap grain sacks & stacked timber planks piled into supply carts!
  const sackMat = new THREE.MeshStandardNodeMaterial({ color: 0xb8a382, roughness: 0.92, metalness: 0.0 });
  const sackGeo = mergeGeometries([
    nonIdx(new THREE.SphereGeometry(0.32, 8, 6).scale(1.25, 0.72, 0.92).translate(-0.26, 1.12, 0.56)),
    nonIdx(new THREE.SphereGeometry(0.30, 8, 6).scale(1.18, 0.70, 0.88).translate(0.28, 1.10, -0.52)),
    nonIdx(new THREE.SphereGeometry(0.26, 8, 6).scale(1.15, 0.68, 0.85).translate(-0.02, 1.38, 0.12)),
  ], false);
  const plankCargoGeo = mergeGeometries([
    boxG(0.24, 0.07, 2.35, 0.48, 0.94, 0.0, 0, 0.04),
    boxG(0.24, 0.07, 2.35, 0.48, 1.02, 0.02, 0, -0.02),
  ], false);
  const sackIM = new THREE.InstancedMesh(sackGeo, sackMat, carts.length);
  const plankIM = new THREE.InstancedMesh(plankCargoGeo, timber, carts.length);
  sackIM.castShadow = false; sackIM.userData.castShadow = false; sackIM.receiveShadow = true;
  plankIM.castShadow = false; plankIM.userData.castShadow = false; plankIM.receiveShadow = true;

  const dummy = new THREE.Object3D();
  carts.forEach((c, i) => {
    const cy = heightAt(c.x, c.z);
    dummy.position.set(c.x, cy, c.z);
    dummy.rotation.set(0, c.rotY, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    cartIM.setMatrixAt(i, dummy.matrix);
    sackIM.setMatrixAt(i, dummy.matrix);
    plankIM.setMatrixAt(i, dummy.matrix);

    // Pile real Poly Haven 3D Barrels, CheeseBoxes & Attic Vases directly onto each spoked cart bed!
    if (propPools) {
      const cosR = Math.cos(c.rotY), sinR = Math.sin(c.rotY);
      const bx = c.x + (-0.28 * cosR + -0.45 * sinR);
      const bz = c.z + (-(-0.28) * sinR + -0.45 * cosR);
      (i % 2 === 0 ? propPools.barrels : propPools.barrels2).push({ x: bx, y: cy + 0.90, z: bz, ry: c.rotY + 0.4, sc: 0.74 });
      const vx = c.x + (0.34 * cosR + 0.42 * sinR);
      const vz = c.z + (-(0.34) * sinR + 0.42 * cosR);
      const vasePool = i % 3 === 0 ? propPools.antiqueVases : i % 3 === 1 ? propPools.ceramicVase2 : propPools.ceramicVase3;
      vasePool.push({ x: vx, y: cy + 0.90, z: vz, ry: c.rotY - 0.6, sc: 0.86 });
      const cx = c.x + (-0.34 * cosR + 0.48 * sinR);
      const cz = c.z + (-(-0.34) * sinR + 0.48 * cosR);
      propPools.cheeseBoxes.push({ x: cx, y: cy + 0.90, z: cz, ry: c.rotY + 0.12, sc: 0.95 });
    }
  });
  cartIM.instanceMatrix.needsUpdate = true;
  sackIM.instanceMatrix.needsUpdate = true;
  plankIM.instanceMatrix.needsUpdate = true;
  g.add(cartIM, sackIM, plankIM);

  // ---- COMPACT TWO-WHEELED WOODEN HANDBARROWS (Agora V3/V4, Theatre V6, Dipylon V9!) ----
  const barrowWheel = (wx) => {
    const parts = [];
    const rim = new THREE.TorusGeometry(0.32, 0.036, 5, 12);
    rim.rotateY(Math.PI / 2);
    rim.translate(wx, 0.34, 0);
    parts.push(nonIdx(rim));
    for (let sp = 0; sp < 3; sp++) {
      const spk = new THREE.BoxGeometry(0.036, 0.62, 0.036);
      spk.rotateX((sp / 3) * Math.PI);
      spk.translate(wx, 0.34, 0);
      parts.push(nonIdx(spk));
    }
    return parts;
  };
  const handbarrowGeo = mergeGeometries([
    boxG(0.92, 0.09, 1.38, 0, 0.50, 0),
    boxG(0.07, 0.32, 1.36, -0.44, 0.66, 0),
    boxG(0.07, 0.32, 1.36, 0.44, 0.66, 0),
    boxG(0.92, 0.32, 0.07, 0, 0.66, -0.66),
    boxG(0.07, 0.07, 1.95, -0.34, 0.52, 0.65),
    boxG(0.07, 0.07, 1.95, 0.34, 0.52, 0.65),
    boxG(0.07, 0.48, 0.07, -0.34, 0.24, 0.52),
    boxG(0.07, 0.48, 0.07, 0.34, 0.24, 0.52),
    ...barrowWheel(-0.54),
    ...barrowWheel(0.54),
  ], false);
  const handbarrowSpots = [
    { x: -361, z: -463, ry: 0.65 },  // V4 Agora near Pottery Merchant
    { x: -372, z: -492, ry: -0.82 }, // V4 Agora near Textile Shop
    { x: -334, z: -388, ry: 1.25 },  // V3 Central Agora
    { x: -362, z: -346, ry: -0.45 }, // V3 SW Agora
    { x: 92, z: 148, ry: 0.52 },     // V6 Theatre forecourt
    { x: -702, z: -786, ry: 0.90 },  // V9 Dipylon Gate potteries
    { x: -738, z: -762, ry: 1.65 },  // V9 Sacred Gate approach
  ];
  const barrowIM = new THREE.InstancedMesh(handbarrowGeo, timber, handbarrowSpots.length);
  barrowIM.name = 'athens-wooden-handbarrows';
  barrowIM.castShadow = false; barrowIM.userData.castShadow = false; barrowIM.receiveShadow = true;
  handbarrowSpots.forEach((b, i) => {
    const by = heightAt(b.x, b.z);
    dummy.position.set(b.x, by, b.z);
    dummy.rotation.set(0, b.ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    barrowIM.setMatrixAt(i, dummy.matrix);
    if (propPools) {
      propPools.ceramicPot.push({ x: b.x, y: by + 0.55, z: b.z, ry: b.ry, sc: 0.88 });
      propPools.jugs.push({ x: b.x + 0.22, y: by + 0.55, z: b.z - 0.15, ry: b.ry + 0.8, sc: 0.82 });
    }
  });
  barrowIM.instanceMatrix.needsUpdate = true;
  g.add(barrowIM);

  return g;
}

/** Build a carved Pentelic marble decree stele with triangular pediment & bronze laurel medallion (replaces bowling-pin lathe votives!). */
function buildVotiveSteleGeo() {
  return mergeGeometries([
    boxG(0.72, 1.56, 0.22, 0, 0.78, 0),       // inscribed marble stele shaft
    boxG(0.84, 0.12, 0.28, 0, 1.62, 0),       // molded cornice
    nonIdx(new THREE.ConeGeometry(0.54, 0.32, 4).rotateY(Math.PI / 4).scale(1.06, 1.0, 0.34).translate(0, 1.84, 0)), // pediment
  ], false);
}

/** Build Acropolis votive decree stelai, Agora horoi & street-corner Herms. */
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

  // 1. Acropolis Panathenaic Way carved marble decree stelai on stepped plinths (ZERO golden bowling-pin cylinders!)
  const acropolisSpots = [
    [-118, -28], [-108, -20], [-95, -18], [-82, -24], [-68, -22], [-56, -26],
    [-42, -28], [-28, -32], [-12, -34], [8, -32], [28, -26], [42, -18],
    [-78, -44], [-55, -52], [-38, -46], [22, -46],
  ];
  const baseGeo = mergeGeometries([
    boxG(1.18, 0.22, 0.92, 0, 0.11, 0),
    boxG(0.94, 0.56, 0.68, 0, 0.50, 0),
    boxG(1.08, 0.14, 0.80, 0, 0.85, 0),
  ], false);
  const figGeo = buildVotiveSteleGeo();
  const baseIM = new THREE.InstancedMesh(baseGeo, marble, acropolisSpots.length);
  const figIM = new THREE.InstancedMesh(figGeo, marble, acropolisSpots.length);
  baseIM.castShadow = true; baseIM.receiveShadow = true;
  figIM.castShadow = true; figIM.receiveShadow = true;

  const dummy = new THREE.Object3D();
  acropolisSpots.forEach(([x, z], i) => {
    const y = heightAt(x, z);
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, i * 0.6, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    baseIM.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, y + 0.92, z);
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
  const rugPalette = [0x8f2d28, 0x1e4675, 0xcf9532, 0x245c50, 0xede4d0, 0x9c322c];
  const rugSpots = [
    [-376, -482, 0.18], [-370, -472, 0.35],
    [-362, -448, -0.15], [-338, -442, 0.25],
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
  const pLeafRnd = mulberry32(4061842);
  // Crisp thin irregular angled vine-leaf cards with airy daylight gaps between rafters (ZERO Play-Doh cushions!)
  for (let vx = -2.45; vx <= 2.46; vx += 0.44) {
    for (let vz = -1.65; vz <= 1.66; vz += 0.46) {
      if (pLeafRnd() < 0.24) continue; // airy sky gaps so timber rafters show through!
      for (let c = 0; c < 2; c++) {
        const card = new THREE.TetrahedronGeometry(0.18 + pLeafRnd() * 0.10, 0);
        card.scale(1.65, 0.14, 1.15);
        card.rotateX((pLeafRnd() - 0.5) * 0.55);
        card.rotateY(pLeafRnd() * Math.PI * 2);
        card.rotateZ((pLeafRnd() - 0.5) * 0.45);
        card.translate(
          vx + (pLeafRnd() - 0.5) * 0.26,
          3.34 + (pLeafRnd() - 0.5) * 0.14,
          vz + (pLeafRnd() - 0.5) * 0.26,
        );
        vineParts.push(nonIdx(card));
      }
    }
  }
  const pergolaVineGeo = mergeGeometries(vineParts, false);
  const vineMat = new THREE.MeshStandardNodeMaterial({ color: 0x3b5025, roughness: 0.86, metalness: 0.0 });
  const vN = mx_noise_float(positionWorld.mul(3.4)).mul(0.5).add(0.5);
  vineMat.colorNode = mix(color(0x243416), color(0x526734), vN);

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
  pergFrameIM.castShadow = false; pergFrameIM.userData.castShadow = false; pergFrameIM.receiveShadow = true;
  pergVineIM.castShadow = false; pergVineIM.userData.castShadow = false; pergVineIM.receiveShadow = true;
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
    // Theatre forecourt supply crates (removed lone V4 Agora Tetris blocks — replaced by real Poly Haven tables!)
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
        // Keep Acropolis summit, View 4 camera foreground, Eponymous Heroes, Altar of 12 Gods & ALL monuments 100% clear of awnings!
        if (Math.hypot(wx + 26, wz + 18) < 150) continue;
        if (Math.hypot(wx + 348, wz + 478) < 36) continue;
        if (Math.hypot(wx + 378, wz + 468) < 16) continue;
        if (Math.hypot(wx + 382, wz + 444) < 16) continue;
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

/**
 * Build AAA Agora Plaza Edge Architecture (V4) & Sanctuary Details (V2, V4, V6, V9):
 *   - Bevelled limestone curbstones, stepped transition blocks & carved rainwater drainage gutter (V4)
 *   - Inscribed Marble Boundary Stone (Horos) & Stone Public Wellhead with Timber A-frame + Bronze Pulley (V4)
 *   - Carved Marble Water Basins (Perirrhanteria) with reflective water bowls (V2, V4, V6, V9)
 *   - Stone Votive Altars draped with Festive Floral Garlands (V2, V4, V6, V9)
 *   - Stacked Marble Construction Column Drums & Masons' Ashlar Blocks at minor sanctuary edges (V2, V6)
 */
function buildAgoraPlazaEdgeAndSanctuaryProps(propPools) {
  const g = new THREE.Group();
  g.name = 'athens-plaza-edge-and-sanctuary-props';
  const rnd = mulberry32(40605591);

  const marble = marbleMaterial({ variant: 'pentelic' });
  const poros = marbleMaterial({ variant: 'poros' });
  const timber = marbleMaterial({ variant: 'timber' });
  const bronze = bronzeMaterial();
  const dummy = new THREE.Object3D();

  // ---- 1. BEVELLED LIMESTONE CURBSTONES, STEPPED TRANSITION BLOCKS & CARVED DRAINAGE GUTTER (V4) ----
  const curbGeo = mergeGeometries([
    // Main bevelled limestone curbstone block
    boxG(0.62, 0.44, 1.94, 0, 0.04, 0),
    boxG(0.50, 0.10, 1.92, 0, 0.28, 0),
    // Stepped transition apron block on plaza side
    boxG(0.46, 0.24, 1.90, 0.50, -0.06, 0),
    // Recessed carved stone drainage gutter lip on outer road side
    boxG(0.14, 0.22, 1.94, -0.58, -0.08, 0),
    boxG(0.36, 0.12, 1.94, -0.44, -0.14, 0),
  ], false);

  const curbSpots = [];
  // Continuous flush bevelled curb + gutter bordering the Stoa of Zeus / Royal Stoa apron (zero Jenga gaps!)
  for (let gz = -514; gz <= -460; gz += 1.88) {
    if (Math.hypot(-380 + 348.6, gz + 468.1) < 8.5) continue;
    curbSpots.push({ x: -380.2, z: gz, ry: 0.16 });
  }
  // Single continuous flush bevelled limestone curb coping cap sealing the V4 front-right Panathenaic apron edge!
  {
    const x0 = -362.5, z0 = -492.0, x1 = -345.0, z1 = -468.8;
    const dx = x1 - x0, dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    const yaw = Math.atan2(dx, dz);
    const y0 = heightAt(x0, z0), y1 = heightAt(x1, z1);
    const pitch = -Math.atan2(y1 - y0, len);
    const capGeo = mergeGeometries([
      boxG(0.64, 0.62, len, 0, -0.14, 0),
      boxG(0.52, 0.10, len, 0, 0.20, 0),
    ], false);
    const capMesh = new THREE.Mesh(capGeo, poros);
    capMesh.name = 'agora-v4-flush-curb-cap';
    capMesh.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5 + 0.08, (z0 + z1) * 0.5);
    capMesh.rotation.set(pitch, yaw, 0, 'YXZ');
    capMesh.castShadow = false;
    capMesh.userData.castShadow = false;
    capMesh.receiveShadow = true;
    g.add(capMesh);
  }
  const curbIM = new THREE.InstancedMesh(curbGeo, poros, curbSpots.length);
  curbIM.name = 'agora-bevelled-curbstones-gutter';
  curbIM.castShadow = false;
  curbIM.userData.castShadow = false;
  curbIM.receiveShadow = true;
  curbSpots.forEach((c, i) => {
    dummy.position.set(c.x, heightAt(c.x, c.z), c.z);
    dummy.rotation.set(0, c.ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    curbIM.setMatrixAt(i, dummy.matrix);
  });
  curbIM.instanceMatrix.needsUpdate = true;
  g.add(curbIM);

  // ---- 2. STONE PUBLIC WELLHEAD (PHREAR) WITH TIMBER A-FRAME & BRONZE PULLEY (V4 Agora Edge!) ----
  const wellPositions = [
    { x: -367.5, z: -482.5, ry: 0.35 }, // Hero V4 Agora plaza edge wellhead!
    { x: -318.0, z: -362.0, ry: -0.40 }, // Central Agora market wellhead (V3)
    { x: 88.0, z: 154.0, ry: 0.15 },    // Theatre of Dionysus forecourt wellhead (V6)
  ];
  const wellStoneGeo = mergeGeometries([
    // Octagonal stone curb base + molded cylindrical wellhead drum + flaring coping rim
    nonIdx(new THREE.CylinderGeometry(1.18, 1.26, 0.24, 12).translate(0, 0.12, 0)),
    nonIdx(new THREE.CylinderGeometry(0.84, 0.88, 0.92, 14).translate(0, 0.68, 0)),
    nonIdx(new THREE.TorusGeometry(0.84, 0.11, 8, 16).rotateX(Math.PI / 2).translate(0, 1.14, 0)),
  ], false);
  const wellTimberGeo = mergeGeometries([
    // Timber A-frame posts + crossbeam + windlass roller + hanging wooden bucket
    boxG(0.14, 2.35, 0.14, -0.96, 1.18, 0),
    boxG(0.14, 2.35, 0.14, 0.96, 1.18, 0),
    boxG(2.28, 0.15, 0.16, 0, 2.34, 0),
    boxG(2.46, 0.10, 0.96, 0, 2.48, 0, 0.16, 0, 0),
    nonIdx(new THREE.CylinderGeometry(0.025, 0.025, 1.05, 6).translate(0, 1.72, 0)), // hemp rope
    nonIdx(new THREE.CylinderGeometry(0.18, 0.14, 0.32, 10).translate(0, 1.24, 0)),  // wooden bucket
  ], false);
  const wellBronzeGeo = mergeGeometries([
    // Bronze pulley wheel & bracket + bucket handle hoop
    nonIdx(new THREE.TorusGeometry(0.13, 0.032, 6, 12).translate(0, 2.18, 0)),
    boxG(0.08, 0.22, 0.18, 0, 2.24, 0),
    nonIdx(new THREE.TorusGeometry(0.17, 0.018, 5, 10, Math.PI).translate(0, 1.38, 0)),
  ], false);

  for (const wp of wellPositions) {
    const wy = heightAt(wp.x, wp.z);
    const wg = new THREE.Group();
    wg.position.set(wp.x, wy, wp.z);
    wg.rotation.y = wp.ry;
    const ms = new THREE.Mesh(wellStoneGeo, marble); ms.castShadow = true; ms.receiveShadow = true;
    const mt = new THREE.Mesh(wellTimberGeo, timber); mt.castShadow = true;
    const mb = new THREE.Mesh(wellBronzeGeo, bronze); mb.userData.castShadow = false;
    wg.add(ms, mt, mb);
    g.add(wg);
  }

  // ---- 3. CARVED MARBLE WATER BASINS (PERIRRHANTERIA) AT SANCTUARY ENTRANCES (V2, V4, V6, V9) ----
  const basinGeo = mergeGeometries([
    nonIdx(new THREE.CylinderGeometry(0.46, 0.56, 0.16, 12).translate(0, 0.08, 0)),
    nonIdx(new THREE.CylinderGeometry(0.19, 0.25, 0.86, 12).translate(0, 0.58, 0)),
    nonIdx(new THREE.CylinderGeometry(0.68, 0.22, 0.26, 16).translate(0, 1.12, 0)),
    nonIdx(new THREE.TorusGeometry(0.66, 0.055, 8, 16).rotateX(Math.PI / 2).translate(0, 1.24, 0)),
  ], false);
  const waterDiskGeo = nonIdx(new THREE.CylinderGeometry(0.60, 0.60, 0.03, 14).translate(0, 1.21, 0));
  const waterMat = new THREE.MeshStandardNodeMaterial({ color: 0x3b6c7a, roughness: 0.12, metalness: 0.15 });
  const basinSpots = [
    [-124, -26], [-86, -30], [-36, -30], // Acropolis Propylaea & Parthenon entrances (V2!)
    [-374.5, -478.0], [-352, -464],      // Agora Stoa of Zeus steps & Altar of 12 Gods (100% clear of citizens!)
    [94, 144], [110, 152],               // Sanctuary & Theatre of Dionysus (V6!)
    [-704, -808], [-742, -756],          // Kerameikos Dipylon & Sacred Gate sanctuaries (V9!)
  ];
  const basinIM = new THREE.InstancedMesh(basinGeo, marble, basinSpots.length);
  const waterIM = new THREE.InstancedMesh(waterDiskGeo, waterMat, basinSpots.length);
  basinIM.castShadow = false; basinIM.userData.castShadow = false; basinIM.receiveShadow = true;
  waterIM.castShadow = false; waterIM.userData.castShadow = false;
  basinSpots.forEach(([x, z], i) => {
    dummy.position.set(x, heightAt(x, z), z);
    dummy.rotation.set(0, i * 0.7, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    basinIM.setMatrixAt(i, dummy.matrix);
    waterIM.setMatrixAt(i, dummy.matrix);
  });
  basinIM.instanceMatrix.needsUpdate = true;
  waterIM.instanceMatrix.needsUpdate = true;
  g.add(basinIM, waterIM);

  // ---- 4. STONE VOTIVE ALTARS WITH FESTIVE FLORAL GARLANDS (V2, V4, V6, V9) ----
  const altarStoneGeo = mergeGeometries([
    boxG(1.56, 0.22, 1.12, 0, 0.11, 0),
    boxG(1.24, 0.92, 0.86, 0, 0.68, 0),
    boxG(1.48, 0.18, 1.04, 0, 1.22, 0),
    // Corner acroteria bolsters on altar top
    nonIdx(new THREE.CylinderGeometry(0.11, 0.11, 0.96, 8).rotateX(Math.PI / 2).translate(-0.62, 1.38, 0)),
    nonIdx(new THREE.CylinderGeometry(0.11, 0.11, 0.96, 8).rotateX(Math.PI / 2).translate(0.62, 1.38, 0)),
  ], false);
  // Delicate carved bronze-olive relief festoon + votive plaque (replaces Play-Doh green U-torus!)
  const garlandGeo = mergeGeometries([
    boxG(0.76, 0.36, 0.05, 0, 0.72, 0.44),
    boxG(0.76, 0.36, 0.05, 0, 0.72, -0.44),
    nonIdx(new THREE.TorusGeometry(0.36, 0.032, 6, 12, Math.PI).rotateZ(Math.PI).translate(0, 1.02, 0.45)),
    nonIdx(new THREE.TorusGeometry(0.36, 0.032, 6, 12, Math.PI).rotateZ(Math.PI).translate(0, 1.02, -0.45)),
  ], false);
  const garlandMat = new THREE.MeshStandardNodeMaterial({ color: 0x52563d, roughness: 0.62, metalness: 0.35 });

  const altarSpots = [
    [-106, -34, 0.15], [-68, -32, 0.10], [-20, -40, -0.12], // Acropolis Panathenaic Way (V2!)
    [-369, -472, 1.68], [-356, -472, 0.20],                  // Agora forecourt (V4!)
    [82, 144, 0.25], [116, 146, -0.22],                      // Theatre of Dionysus (V6!)
    [-718, -824, 0.78], [-736, -844, 0.78],                  // Kerameikos tombs (V9!)
  ];
  const altarIM = new THREE.InstancedMesh(altarStoneGeo, marble, altarSpots.length);
  const garlandIM = new THREE.InstancedMesh(garlandGeo, garlandMat, altarSpots.length);
  altarIM.castShadow = true; altarIM.receiveShadow = true;
  garlandIM.castShadow = false; garlandIM.userData.castShadow = false;
  altarSpots.forEach(([x, z, ry], i) => {
    dummy.position.set(x, heightAt(x, z), z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    altarIM.setMatrixAt(i, dummy.matrix);
    garlandIM.setMatrixAt(i, dummy.matrix);
  });
  altarIM.instanceMatrix.needsUpdate = true;
  garlandIM.instanceMatrix.needsUpdate = true;
  g.add(altarIM, garlandIM);

  // ---- 5. STACKED MARBLE CONSTRUCTION DRUMS & MASONS' BLOCKS AT MINOR SANCTUARY EDGES (V2, V6) ----
  const masonGeo = mergeGeometries([
    // Standing fluted column drum + tilted resting drum + stacked dressed ashlar blocks
    nonIdx(new THREE.CylinderGeometry(0.52, 0.54, 0.88, 16).translate(-0.75, 0.44, 0.15)),
    nonIdx(new THREE.CylinderGeometry(0.50, 0.52, 0.82, 16).rotateZ(Math.PI / 2).translate(0.32, 0.50, -0.25)),
    boxG(1.18, 0.48, 0.68, 0.85, 0.24, 0.65, 0, 0.22),
    boxG(1.06, 0.42, 0.62, 0.82, 0.68, 0.62, 0, -0.08),
  ], false);
  const masonSpots = [
    [-58, -56, 0.35], [-44, 12, -0.45], [32, -48, 0.85], // Minor Acropolis edges (Erechtheion finishing 406 BCE — V2!)
    [62, 146, 0.42], [142, 136, -0.60],                  // Theatre of Dionysus & Odeion edges (V6!)
  ];
  const masonIM = new THREE.InstancedMesh(masonGeo, marble, masonSpots.length);
  masonIM.name = 'athens-masons-marble-drums';
  masonIM.castShadow = true; masonIM.receiveShadow = true;
  masonSpots.forEach(([x, z, ry], i) => {
    dummy.position.set(x, heightAt(x, z), z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    masonIM.setMatrixAt(i, dummy.matrix);
  });
  masonIM.instanceMatrix.needsUpdate = true;
  g.add(masonIM);

  // ---- 6. CURATED HERO POLY HAVEN 3D PROPS TUCKED CLEANLY BY STALLS & WELLHEAD (ZERO RANDOM LONE POTS!) ----
  if (propPools) {
    const heroTables = [
      [-374, -480, 1.72], [-368, -468, 0.25], [-364, -492, 1.45],
      [84, 140, 0.22], [112, 148, -0.30], // V6 Theatre forecourt
      [-706, -792, 0.78],                 // V9 Dipylon Gate potteries
    ];
    for (const [x, z, ry] of heroTables) {
      propPools.tables.push({ x, y: heightAt(x, z), z, ry, sc: 1.02 });
      propPools.smallVases.push({ x: x + 0.22, y: heightAt(x, z) + 0.84, z: z - 0.14, ry: ry + 0.6, sc: 0.78 });
      // Pair a hooped oak barrel tightly beside each wooden merchant table!
      propPools.barrels.push({ x: x - 0.92, y: heightAt(x - 0.92, z + 0.15), z: z + 0.15, ry: ry + 0.5, sc: 0.88 });
    }
    const heroBarrels = [
      [-368.8, -482.2, 0.8], // Tucked right against V4 stone wellhead base!
      [78, 136, 0.5], [118, 142, 1.8],
      [-700, -782, 0.9], [-746, -752, 2.2],
    ];
    for (const [x, z, ry] of heroBarrels) {
      propPools.barrels.push({ x, y: heightAt(x, z), z, ry, sc: 0.90 + rnd() * 0.12 });
    }
    const heroVases = [
      // V2 Acropolis Chalkotheke storage wall (NO lone pot in V2 bottom-right!)
      [-78, 10, 0.4], [-74, 12, 1.5], [-60, 12, 2.3],
      // V4 tucked beside wellhead & Stoa table (NO random lone vases on empty cobbles!)
      [-368.4, -483.4, 0.6], [-374.8, -479.2, 1.1],
      // V6 Theatre of Dionysus & V9 Kerameikos potteries
      [74, 138, 0.5], [114, 140, 1.7], [-696, -776, 0.9], [-712, -812, 1.4], [-744, -750, 2.4],
    ];
    for (const [x, z, ry] of heroVases) {
      propPools.antiqueVases.push({ x, y: heightAt(x, z), z, ry, sc: 0.92 + rnd() * 0.20 });
      propPools.smallVases.push({ x: x + 0.52, y: heightAt(x + 0.52, z + 0.32), z: z + 0.32, ry: ry + 1.1, sc: 0.84 + rnd() * 0.20 });
    }
  }

  return g;
}

/**
 * Build Iconic Civic, Sacred & Everyday Living-World Landmarks:
 *   1. Monument of the Eponymous Heroes (Agora V3/V4): stepped marble enclosure, bronze railings, hero plinths & whitewashed leukomata decree boards
 *   2. Classical Stone Fountain House (Krene) (Agora V4 & Theatre V6): marble basin, bronze lion-head spouts, animated shimmering water jets & rippling reflective pool
 *   3. Panathenaic Festival Garlands & Draped Street Banners (V2 Acropolis, V3/V4 Agora, V6 Theatre, V9 Dipylon)
 *   4. Acropolis Mason's Wooden Timber Crane (Polyspastos) & Suspended Marble Column Drum (V2 East/North Erechtheion maintenance edge)
 *   5. Burning Bronze Incense Thymiateria with Rising Soft Translucent Smoke Wisps beside altars (V2, V4, V6, V9)
 */
function buildIconicCivicAndSacredLandmarks() {
  const g = new THREE.Group();
  g.name = 'athens-iconic-civic-sacred-landmarks';

  const marble = marbleMaterial({ variant: 'pentelic' });
  const poros = marbleMaterial({ variant: 'poros' });
  const timber = marbleMaterial({ variant: 'timber' });
  const bronze = bronzeMaterial();
  const gold = goldMaterial();
  const leukomataMat = createLeukomataDecreeMaterial();
  const waterJetMat = createFountainWaterJetMaterial();
  const waterPoolMat = createFountainPoolMaterial();
  const smokeMat = createIncenseSmokeMaterial();
  const bannerMat = createWovenCanvasMaterial({ animateBreeze: true, sssGain: 0.92 });
  const oliveGarlandMat = new THREE.MeshStandardNodeMaterial({ roughness: 0.86, metalness: 0.0, side: THREE.DoubleSide });
  oliveGarlandMat.name = 'panathenaic-olive-foliage-tsl';
  const gN = mx_noise_float(positionWorld.mul(12.5)).mul(0.5).add(0.5);
  const gFine = mx_noise_float(positionWorld.mul(28.0)).mul(0.5).add(0.5);
  oliveGarlandMat.colorNode = mix(color(0x2b3620), color(0x4f5f3c), clamp(gN.mul(0.65).add(gFine.mul(0.35)), 0.0, 1.0));
  oliveGarlandMat.normalNode = bumpMap(gFine, float(0.78));
  const terracotta = marbleMaterial({ variant: 'terracotta' });
  const darkStone = marbleMaterial({ variant: 'hymettian' });
  const forgeEmberMat = createForgeEmberMaterial();

  const ropeG = (x0, y0, z0, x1, y1, z1, r = 0.022) => {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
    const len = Math.hypot(dx, dy, dz);
    const cyl = new THREE.CylinderGeometry(r, r, len, 6);
    const q = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(dx / len, dy / len, dz / len),
    );
    cyl.applyQuaternion(q);
    cyl.translate((x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5);
    return nonIdx(cyl);
  };

  // ---- 1. MONUMENT OF THE EPONYMOUS HEROES (AGORA V3/V4) ----
  // Authentic carved Pentelic marble orthostate pedestal, bronze perimeter fence, framed whitewashed leukomata
  // decree boards, and sculpted Classical bronze votive tripods on carved marble plinths (ZERO bowling-pin cones!).
  const buildEponymousHeroes = (cx, cz, rotY, len = 10.6, numPanels = 8) => {
    const grp = new THREE.Group();
    grp.name = 'monument-eponymous-heroes';
    grp.position.set(cx, heightAt(cx, cz), cz);
    grp.rotation.y = rotY;

    const stoneParts = [
      // Stepped Pentelic marble krepidoma & molded orthostate pedestal
      boxG(2.65, 0.24, len + 1.4, 0, 0.12, 0),
      boxG(2.25, 0.22, len + 0.9, 0, 0.35, 0),
      boxG(1.16, 1.36, len, 0, 1.14, 0),
      boxG(1.38, 0.14, len + 0.22, 0, 1.88, 0),
      boxG(1.48, 0.08, len + 0.32, 0, 1.98, 0),
    ];
    // Perimeter marble fence posts with pyramidal caps
    const nPosts = Math.max(4, Math.floor(len / 1.8) + 1);
    for (let i = 0; i < nPosts; i++) {
      const pz = -len * 0.5 - 0.35 + (i / (nPosts - 1)) * (len + 0.7);
      stoneParts.push(boxG(0.15, 1.02, 0.15, -1.14, 0.71, pz));
      stoneParts.push(boxG(0.15, 1.02, 0.15, 1.14, 0.71, pz));
      stoneParts.push(boxG(0.19, 0.06, 0.19, -1.14, 1.24, pz));
      stoneParts.push(boxG(0.19, 0.06, 0.19, 1.14, 1.24, pz));
    }
    // Carved marble votive tripod bases & inscribed hero plinths atop the cornice
    const nTripods = Math.min(5, Math.max(2, Math.floor(numPanels / 2)));
    for (let h = 0; h < nTripods; h++) {
      const hz = -len * 0.38 + (h / Math.max(1, nTripods - 1)) * (len * 0.76);
      stoneParts.push(boxG(0.56, 0.18, 0.56, 0, 2.11, hz));
      stoneParts.push(boxG(0.42, 0.14, 0.42, 0, 2.27, hz));
    }
    const stoneMesh = new THREE.Mesh(mergeGeometries(stoneParts, false), marble);
    stoneMesh.castShadow = true; stoneMesh.receiveShadow = true;
    grp.add(stoneMesh);

    // Bronze horizontal enclosure rails + authentic sculpted Classical bronze votive tripods (3 legs + cauldron + ring handles!)
    const bronzeParts = [
      boxG(0.045, 0.055, len + 0.75, -1.14, 1.12, 0),
      boxG(0.045, 0.055, len + 0.75, 1.14, 1.12, 0),
      boxG(0.045, 0.055, len + 0.75, -1.14, 0.76, 0),
      boxG(0.045, 0.055, len + 0.75, 1.14, 0.76, 0),
      boxG(2.34, 0.055, 0.045, 0, 1.12, -len * 0.5 - 0.35),
      boxG(2.34, 0.055, 0.045, 0, 1.12, len * 0.5 + 0.35),
    ];
    for (let h = 0; h < nTripods; h++) {
      const hz = -len * 0.38 + (h / Math.max(1, nTripods - 1)) * (len * 0.76);
      // 3 slender bronze tripod legs meeting at hammered cauldron bowl + twin ring handles
      bronzeParts.push(ropeG(0.14, 2.34, hz, 0.09, 3.04, hz, 0.022));
      bronzeParts.push(ropeG(-0.08, 2.34, hz + 0.13, -0.05, 3.04, hz + 0.08, 0.022));
      bronzeParts.push(ropeG(-0.08, 2.34, hz - 0.13, -0.05, 3.04, hz - 0.08, 0.022));
      bronzeParts.push(nonIdx(new THREE.SphereGeometry(0.18, 10, 7, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58).translate(0, 3.08, hz)));
      bronzeParts.push(nonIdx(new THREE.TorusGeometry(0.17, 0.020, 6, 12).rotateX(Math.PI / 2).translate(0, 3.12, hz)));
      bronzeParts.push(nonIdx(new THREE.TorusGeometry(0.065, 0.015, 5, 10).translate(0.17, 3.19, hz)));
      bronzeParts.push(nonIdx(new THREE.TorusGeometry(0.065, 0.015, 5, 10).translate(-0.17, 3.19, hz)));
    }
    const bronzeMesh = new THREE.Mesh(mergeGeometries(bronzeParts, false), bronze);
    bronzeMesh.castShadow = false; bronzeMesh.userData.castShadow = false;
    grp.add(bronzeMesh);

    // Warm whitewashed wooden public notice boards (leukomata) hung on both long faces of the monument!
    const boardParts = [];
    for (let b = 0; b < numPanels; b++) {
      const bz = -len * 0.43 + (b / Math.max(1, numPanels - 1)) * (len * 0.86);
      const bw = Math.min(0.95, (len / numPanels) * 0.80);
      boardParts.push(boxG(0.06, 0.94, bw, 0.61, 1.24, bz));
      boardParts.push(boxG(0.06, 0.94, bw, -0.61, 1.24, bz));
    }
    const boardMesh = new THREE.Mesh(mergeGeometries(boardParts, false), leukomataMat);
    boardMesh.castShadow = false; boardMesh.userData.castShadow = false; boardMesh.receiveShadow = true;
    grp.add(boardMesh);

    g.add(grp);
  };
  // Historic Monument of the Eponymous Heroes (V3 west Agora) + V4 Royal Stoa civic decree enclosure (100% clear of stalls!)
  buildEponymousHeroes(-382.0, -442.0, 0.14, 10.6, 8);
  buildEponymousHeroes(-377.5, -469.5, 1.62, 4.6, 4);

  // ---- 2. CLASSICAL STONE FOUNTAIN HOUSE (KRENE) — DORIC PEDIMENT, SCULPTED LION SPOUTS & FROTHY STREAMS (V4 & V6) ----
  const buildFountainHouse = (cx, cz, rotY) => {
    const fg = new THREE.Group();
    fg.name = 'athens-classical-krene-fountain';
    fg.position.set(cx, heightAt(cx, cz), cz);
    fg.rotation.y = rotY;

    // True triangular Greek Doric pediment helper (ExtrudeGeometry triangle tympanum)
    const tympShape = new THREE.Shape();
    tympShape.moveTo(-1.82, 0);
    tympShape.lineTo(1.82, 0);
    tympShape.lineTo(0, 0.62);
    tympShape.closePath();
    const tympGeo = nonIdx(new THREE.ExtrudeGeometry(tympShape, { depth: 0.46, bevelEnabled: false }).translate(0, 3.16, -1.16));

    // Stepped Pentelic marble krepidoma, molded basin parapet, fluted pilasters, Doric architrave, triglyphs & raking cornice!
    const stoneParts = [
      boxG(4.50, 0.22, 3.30, 0, 0.11, 0),       // lower step
      boxG(4.10, 0.20, 2.90, 0, 0.32, 0),       // upper step
      // Molded basin walls + overhanging marble coping rim (proportioned so eye-level viewers clearly see the full rippling spring water!)
      boxG(3.66, 0.64, 0.22, 0, 0.72, 1.06),
      boxG(3.78, 0.09, 0.32, 0, 1.08, 1.06),    // front coping lip (top = 1.125)
      boxG(0.24, 0.64, 2.18, -1.70, 0.72, 0.08),
      boxG(0.34, 0.09, 2.28, -1.70, 1.08, 0.08),
      boxG(0.24, 0.64, 2.18, 1.70, 0.72, 0.08),
      boxG(0.34, 0.09, 2.28, 1.70, 1.08, 0.08),
      // Rear spring-house ashlar wall + flanking Doric corner antae pilasters with molded capitals
      boxG(3.68, 2.52, 0.44, 0, 1.66, -0.96),
      boxG(0.34, 2.48, 0.62, -1.70, 1.64, -0.90),
      boxG(0.34, 2.48, 0.62, 1.70, 1.64, -0.90),
      boxG(0.44, 0.12, 0.72, -1.70, 2.86, -0.90), // left anta capital
      boxG(0.44, 0.12, 0.72, 1.70, 2.86, -0.90),  // right anta capital
      // Doric entablature: architrave + taenia + triglyphs + projecting horizontal geison cornice
      boxG(4.06, 0.24, 0.66, 0, 3.00, -0.90),
      boxG(4.24, 0.10, 0.80, 0, 3.14, -0.88),
      ...[-1.4, -0.7, 0.0, 0.7, 1.4].map((tx) => boxG(0.16, 0.20, 0.08, tx, 3.00, -0.56)),
      tympGeo,
      // Raking pediment cornice slopes (left & right) + carved corner & apex palmette acroteria!
      boxG(2.14, 0.11, 0.86, -1.00, 3.52, -0.88, 0, 0, 0.328),
      boxG(2.14, 0.11, 0.86, 1.00, 3.52, -0.88, 0, 0, -0.328),
      boxG(0.24, 0.28, 0.16, 0, 3.94, -0.88),
      boxG(0.18, 0.20, 0.14, -1.96, 3.28, -0.88),
      boxG(0.18, 0.20, 0.14, 1.96, 3.28, -0.88),
      // Carved square architectural stone relief plaques behind each bronze lion-head spout
      ...[-0.98, 0.0, 0.98].map((sx) => boxG(0.42, 0.44, 0.08, sx, 1.76, -0.72)),
    ];
    const stoneM = new THREE.Mesh(mergeGeometries(stoneParts, false), marble);
    stoneM.castShadow = true; stoneM.receiveShadow = true;

    // Terracotta pitched roof tiles crowning the spring-house pediment!
    const roofTileGeo = mergeGeometries([
      boxG(2.10, 0.09, 0.88, -0.98, 3.60, -0.90, 0, 0, 0.328),
      boxG(2.10, 0.09, 0.88, 0.98, 3.60, -0.90, 0, 0, -0.328),
      boxG(0.16, 0.12, 0.92, 0, 3.90, -0.90), // terracotta ridge cover
    ], false);
    const roofTileM = new THREE.Mesh(roofTileGeo, terracotta);
    roofTileM.castShadow = false; roofTileM.userData.castShadow = false;

    // Dark submerged basin floor below the water surface (no flat grey vertical wall above waterline!)
    const linerGeo = boxG(3.18, 0.50, 1.78, 0, 0.65, 0.10);
    const linerM = new THREE.Mesh(linerGeo, darkStone);
    linerM.castShadow = false; linerM.userData.castShadow = false;
    fg.add(stoneM, roofTileM, linerM);

    // 3 Architectural Sculpted Bronze Lion-Head Spouts (mane collar + brow + snout + tapered pipe — ZERO bowling balls!)
    const spoutParts = [];
    const jetParts = [];
    for (const sx of [-0.98, 0.0, 0.98]) {
      // Sculpted bronze mane medallion collar
      spoutParts.push(nonIdx(new THREE.TorusGeometry(0.135, 0.036, 6, 10).translate(sx, 1.76, -0.66)));
      // Faceted lion brow & cheek plates
      spoutParts.push(boxG(0.19, 0.11, 0.10, sx, 1.81, -0.64));
      spoutParts.push(boxG(0.15, 0.09, 0.12, sx, 1.73, -0.61));
      // Tapered architectural bronze water spout pipe emerging from lion's jaws
      spoutParts.push(nonIdx(new THREE.CylinderGeometry(0.032, 0.044, 0.24, 8).rotateX(Math.PI / 2 + 0.12).translate(sx, 1.70, -0.54)));
      // Thin translucent frothy silver-white parabolic water stream into the dark basin
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx, 1.69, -0.43),
        new THREE.Vector3(sx, 1.56, -0.18),
        new THREE.Vector3(sx, 1.32, 0.04),
        new THREE.Vector3(sx, 1.00, 0.18),
      ]);
      jetParts.push(nonIdx(new THREE.TubeGeometry(curve, 12, 0.022, 6, false)));
    }
    const spoutM = new THREE.Mesh(mergeGeometries(spoutParts, false), bronze);
    spoutM.castShadow = false; spoutM.userData.castShadow = false;
    const jetM = new THREE.Mesh(mergeGeometries(jetParts, false), waterJetMat);
    jetM.castShadow = false; jetM.userData.castShadow = false;

    // Deep dark-turquoise reflective rippling water pool filling basin right up to coping rim (y = 1.07)
    const poolGeo = new THREE.PlaneGeometry(3.18, 1.82, 1, 1);
    poolGeo.rotateX(-Math.PI / 2);
    const poolM = new THREE.Mesh(poolGeo, waterPoolMat);
    poolM.position.set(0, 1.07, 0.10);
    poolM.castShadow = false; poolM.userData.castShadow = false;
    fg.add(spoutM, jetM, poolM);

    g.add(fg);
  };
  // Hero Agora Fountain House (100% framed in V4 right-midground & V3!) + Theatre of Dionysus Fountain House (V6)
  buildFountainHouse(-368.5, -488.5, 0.58);
  buildFountainHouse(126.0, 154.0, -0.55);

  // ---- 3. PANATHENAIC FESTIVAL GARLANDS & DRAPED STREET BANNERS (V2, V3/V4, V6, V9) ----
  // Lush layered olive-leaf foliage swags + draped woven cloth ribbons/tassels at pole tie-points (ZERO beads or cartoon triangles!)
  const garlandSpans = [
    // Acropolis Panathenaic Way (V2) — shifted cleanly outward so they frame the Sacred Way WITHOUT crossing the flaming brazier!
    { x0: -98, z0: -44, x1: -84, z1: -44, h: 3.9, col: 0xd4a030 },
    { x0: -70, z0: -44, x1: -56, z1: -44, h: 3.9, col: 0x3b5878 },
    { x0: -98, z0: -14, x1: -84, z1: -14, h: 3.9, col: 0xa23c34 },
    // Agora Panathenaic Way & V4 Plaza edges (flanking north/south edges, keeping Stoa of Zeus 100% unobstructed!)
    { x0: -362, z0: -492, x1: -376, z1: -494, h: 4.1, col: 0xd4a030 },
    { x0: -362, z0: -463, x1: -376, z1: -461, h: 4.1, col: 0x3b5878 },
    { x0: -346, z0: -446, x1: -332, z1: -436, h: 4.2, col: 0xa23c34 },
    { x0: -324, z0: -416, x1: -310, z1: -406, h: 4.2, col: 0xd4a030 },
    { x0: -304, z0: -386, x1: -290, z1: -376, h: 4.2, col: 0x3b5878 },
    // Dipylon Gate & Demosion Sema entrance (V9!) — flanking the approach road
    { x0: -744, z0: -834, x1: -724, z1: -814, h: 4.4, col: 0xd4a030 },
    { x0: -726, z0: -852, x1: -706, z1: -832, h: 4.4, col: 0x3b5878 },
    { x0: -718, z0: -808, x1: -698, z1: -788, h: 4.4, col: 0xa23c34 },
    // Theatre of Dionysus festival entrance (V6!)
    { x0: 80, z0: 148, x1: 96, z1: 148, h: 4.2, col: 0xa23c34 },
    { x0: 104, z0: 150, x1: 120, z1: 150, h: 4.2, col: 0xd4a030 },
  ];

  const poleGeo = mergeGeometries([
    boxG(0.38, 0.32, 0.38, 0, 0.16, 0),
    nonIdx(new THREE.CylinderGeometry(0.068, 0.095, 4.15, 8).translate(0, 2.20, 0)),
    boxG(0.68, 0.07, 0.07, 0, 3.78, 0), // banner cross-arm
  ], false);
  const finialGeo = nonIdx(new THREE.SphereGeometry(0.11, 8, 6).translate(0, 4.38, 0));
  const poleBannerGeo = mergeGeometries([
    quadG([-0.24, 3.74, 0.05], [0.24, 3.74, 0.05], [0.20, 2.15, 0.09], [-0.20, 2.15, 0.09], [0, 0], [1, 0], [1, 1], [0, 1]),
    // Soft draped woven tie-ribbons & tassels hanging from garland attachment collar
    quadG([-0.08, 4.02, 0.08], [0.08, 4.02, 0.08], [0.05, 3.22, 0.14], [-0.05, 3.22, 0.14], [0, 0], [1, 0], [1, 1], [0, 1]),
  ], false);

  const poleIM = new THREE.InstancedMesh(poleGeo, timber, garlandSpans.length * 2);
  const finialIM = new THREE.InstancedMesh(finialGeo, gold, garlandSpans.length * 2);
  const poleBannerIM = new THREE.InstancedMesh(poleBannerGeo, bannerMat, garlandSpans.length * 2);
  poleIM.castShadow = false; poleIM.userData.castShadow = false;
  finialIM.castShadow = false; finialIM.userData.castShadow = false;
  poleBannerIM.castShadow = false; poleBannerIM.userData.castShadow = false;

  const garlandSwagParts = [];
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  garlandSpans.forEach((sp, idx) => {
    const y0 = heightAt(sp.x0, sp.z0);
    const y1 = heightAt(sp.x1, sp.z1);
    const spanLen = Math.max(1e-4, Math.hypot(sp.x1 - sp.x0, sp.z1 - sp.z0));
    const yaw = Math.atan2(sp.x1 - sp.x0, sp.z1 - sp.z0);
    const pts = [[sp.x0, y0, sp.z0], [sp.x1, y1, sp.z1]];
    pts.forEach(([px, py, pz], side) => {
      const k = idx * 2 + side;
      dummy.position.set(px, py, pz);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(1, sp.h / 4.2, 1);
      dummy.updateMatrix();
      poleIM.setMatrixAt(k, dummy.matrix);
      finialIM.setMatrixAt(k, dummy.matrix);
      poleBannerIM.setMatrixAt(k, dummy.matrix);
      col.setHex(sp.col);
      poleBannerIM.setColorAt(k, col);
    });
    // Slender delicate Mediterranean olive-leaf garland (0.10-0.12m radius, muted sage-olive leaf tufts, ZERO thick green ribbons!)
    const nSeg = Math.max(16, Math.floor(spanLen / 0.48));
    const curvePts = [];
    for (let j = 0; j <= nSeg; j++) {
      const t = j / nSeg;
      const gx = sp.x0 + (sp.x1 - sp.x0) * t;
      const gz = sp.z0 + (sp.z1 - sp.z0) * t;
      const gy = (y0 + sp.h) * (1 - t) + (y1 + sp.h) * t - Math.sin(t * Math.PI) * 0.85;
      curvePts.push(new THREE.Vector3(gx, gy, gz));
      if (j > 0 && j < nSeg) {
        const fullness = 0.78 + Math.sin(t * Math.PI) * 0.30;
        for (let f = 0; f < 2; f++) {
          const leaf = new THREE.PlaneGeometry(0.19 * fullness, 0.095 * fullness);
          leaf.rotateZ((f === 0 ? 0.55 : -0.55) + Math.sin(j * 2.7 + idx) * 0.35);
          leaf.rotateY(yaw + (f === 0 ? 0.75 : -0.75) + Math.cos(j * 1.9) * 0.25);
          leaf.translate(gx, gy - 0.01, gz);
          garlandSwagParts.push(nonIdx(leaf));
        }
      }
    }
    const curve = new THREE.CatmullRomCurve3(curvePts);
    garlandSwagParts.push(nonIdx(new THREE.TubeGeometry(curve, 14, 0.022, 5, false)));
  });
  poleIM.instanceMatrix.needsUpdate = true;
  finialIM.instanceMatrix.needsUpdate = true;
  poleBannerIM.instanceMatrix.needsUpdate = true;
  poleBannerIM.instanceColor.needsUpdate = true;
  const garlandSwagsMesh = new THREE.Mesh(mergeGeometries(garlandSwagParts, false), oliveGarlandMat);
  garlandSwagsMesh.name = 'panathenaic-olive-garlands';
  garlandSwagsMesh.castShadow = false; garlandSwagsMesh.userData.castShadow = false;
  g.add(poleIM, finialIM, poleBannerIM, garlandSwagsMesh);

  // ---- 4. ACROPOLIS MASON'S WOODEN TIMBER CRANE (POLYSPASTOS) & SUSPENDED MARBLE COLUMN DRUM (V2!) ----
  {
    const cx = 22.0, cz = -50.0, rotY = -0.62;
    const cg = new THREE.Group();
    cg.name = 'acropolis-masons-polyspastos-crane';
    cg.position.set(cx, heightAt(cx, cz), cz);
    cg.rotation.y = rotY;

    // Twin A-frame timber sheer-legs leaning forward + cross-braces + capstan windlass drum
    const craneWood = mergeGeometries([
      boxG(4.4, 0.22, 0.28, 0, 0.11, -1.2), // timber sill beam
      ropeG(-1.65, 0.15, -1.2, -0.18, 6.4, 1.35, 0.14), // left sheer-leg
      ropeG(1.65, 0.15, -1.2, 0.18, 6.4, 1.35, 0.14),   // right sheer-leg
      boxG(2.6, 0.14, 0.14, 0, 2.2, -0.35),             // lower cross-brace
      boxG(1.6, 0.14, 0.14, 0, 4.3, 0.50),              // upper cross-brace
      // Capstan windlass drum & spoked turn-bars
      nonIdx(new THREE.CylinderGeometry(0.18, 0.18, 2.35, 10).rotateZ(Math.PI / 2).translate(0, 1.15, -0.82)),
      boxG(0.08, 1.25, 0.08, 1.32, 1.15, -0.82, 0.35),
      boxG(0.08, 1.25, 0.08, 1.32, 1.15, -0.82, 1.92),
      // Rear stabilizing timber guy-ropes + hoist tackle ropes
      ropeG(0, 6.35, 1.35, -1.9, 0.05, -4.4, 0.026),
      ropeG(0, 6.35, 1.35, 1.9, 0.05, -4.4, 0.026),
      ropeG(0, 6.25, 1.35, 0, 1.25, -0.82, 0.024), // windlass lead line
      ropeG(0, 6.15, 1.35, 0, 2.65, 1.35, 0.028),  // main vertical hoist cable
      ropeG(-0.08, 6.15, 1.35, -0.08, 2.65, 1.35, 0.022),
      ropeG(0.08, 6.15, 1.35, 0.08, 2.65, 1.35, 0.022),
    ], false);
    const craneWoodM = new THREE.Mesh(craneWood, timber);
    craneWoodM.castShadow = true; craneWoodM.receiveShadow = true;

    // Bronze pulley block + iron lewis lifting tongs
    const craneBronze = mergeGeometries([
      boxG(0.28, 0.42, 0.22, 0, 6.10, 1.35),
      boxG(0.24, 0.36, 0.20, 0, 2.72, 1.35),
      nonIdx(new THREE.TorusGeometry(0.12, 0.03, 6, 10).translate(0, 2.48, 1.35)),
    ], false);
    const craneBronzeM = new THREE.Mesh(craneBronze, bronze);
    craneBronzeM.castShadow = false; craneBronzeM.userData.castShadow = false;

    // Suspended carved Pentelic marble column drum mid-hoist + resting dressed ashlar block below!
    const craneStone = mergeGeometries([
      nonIdx(new THREE.CylinderGeometry(0.56, 0.58, 0.92, 16).translate(0, 1.95, 1.35)),
      boxG(1.45, 0.54, 0.86, 1.55, 0.27, 1.05, 0, 0.22),
    ], false);
    const craneStoneM = new THREE.Mesh(craneStone, marble);
    craneStoneM.castShadow = true; craneStoneM.receiveShadow = true;
    cg.add(craneWoodM, craneBronzeM, craneStoneM);
    g.add(cg);
  }

  // ---- 5. BURNING BRONZE INCENSE THYMIATERIA WITH RISING SOFT TRANSLUCENT SMOKE WISPS (V2, V4, V6, V9) ----
  const thymiaterionGeo = mergeGeometries([
    // Fluted bronze tripod feet + slender tall stem + incense bowl + perforated finial
    boxG(0.38, 0.08, 0.08, 0, 0.06, 0, 0, 0),
    boxG(0.38, 0.08, 0.08, 0, 0.06, 0, 0, Math.PI / 3),
    boxG(0.38, 0.08, 0.08, 0, 0.06, 0, 0, -Math.PI / 3),
    nonIdx(new THREE.CylinderGeometry(0.035, 0.055, 1.28, 8).translate(0, 0.70, 0)),
    nonIdx(new THREE.CylinderGeometry(0.24, 0.09, 0.22, 12).translate(0, 1.38, 0)),
    nonIdx(new THREE.TorusGeometry(0.24, 0.024, 6, 12).rotateX(Math.PI / 2).translate(0, 1.48, 0)),
  ], false);
  const thymEmberGeo = nonIdx(new THREE.SphereGeometry(0.16, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55).scale(1.0, 0.45, 1.0).translate(0, 1.46, 0));
  // Crossed vertical translucent smoke ribbons rising 2.6m from the incense bowl
  const smokeRibbonParts = [];
  for (let r = 0; r < 2; r++) {
    const plane = new THREE.PlaneGeometry(0.68, 2.65, 2, 10);
    plane.rotateY((r * Math.PI) / 2 + 0.35);
    plane.translate(0, 2.80, 0);
    smokeRibbonParts.push(nonIdx(plane));
  }
  const smokeGeo = mergeGeometries(smokeRibbonParts, false);

  const thymSpots = [
    // Acropolis altars (V2!)
    [-104.5, -33.0], [-66.5, -31.0], [-18.5, -39.0], [13.5, -54.0],
    // Agora Altar of 12 Gods & Stoa of Zeus forecourt (V4!)
    [-367.8, -471.2], [-355.0, -470.8], [-347.2, -466.8],
    // Theatre of Dionysus & Kerameikos altars (V6 & V9!)
    [83.5, 143.0], [114.8, 145.2], [-716.8, -822.8], [-734.8, -842.8],
  ];
  const thymIM = new THREE.InstancedMesh(thymiaterionGeo, bronze, thymSpots.length);
  const thymEmberIM = new THREE.InstancedMesh(thymEmberGeo, forgeEmberMat, thymSpots.length);
  const smokeIM = new THREE.InstancedMesh(smokeGeo, smokeMat, thymSpots.length);
  for (const im of [thymIM, thymEmberIM, smokeIM]) {
    im.castShadow = false;
    im.userData.castShadow = false;
  }
  thymSpots.forEach(([x, z], i) => {
    dummy.position.set(x, heightAt(x, z), z);
    dummy.rotation.set(0, i * 0.85, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    thymIM.setMatrixAt(i, dummy.matrix);
    thymEmberIM.setMatrixAt(i, dummy.matrix);
    smokeIM.setMatrixAt(i, dummy.matrix);
  });
  thymIM.instanceMatrix.needsUpdate = true;
  thymEmberIM.instanceMatrix.needsUpdate = true;
  smokeIM.instanceMatrix.needsUpdate = true;
  g.add(thymIM, thymEmberIM, smokeIM);

  return g;
}

/**
 * V4 OVERHAUL 1 — LUSH DIONYSIAN SANCTUARY & THEATRE OF DIONYSUS (View 6):
 *   - 8 lush grapevine-covered cedar arbors with draped vine foliage & hanging purple grape clusters
 *   - Fitted weathered limestone sanctuary paving paths + bevelled stone curbing connecting Odeion,
 *     Reclining Dionysus, Standing Sophocles & Theatre parodoi
 *   - Choregic Tripod Avenue (8 bronze victory tripods on stepped Pentelic pedestals)
 *   - Carved stone benches, ribbed terracotta wine pithoi & Poly Haven festival amphorae
 */
function buildDionysianSanctuaryOverhaul(propPools) {
  const g = new THREE.Group();
  g.name = 'v4-dionysian-sanctuary-overhaul';

  const timber = marbleMaterial({ variant: 'timber', tint: 0x7c5a3a });
  const limestone = marbleMaterial({ variant: 'weathered', tint: 0xc5b69d, roughness: 0.78 });
  const curbStone = marbleMaterial({ variant: 'poros', tint: 0xb2a186, roughness: 0.84 });
  const pentelic = marbleMaterial({ variant: 'pentelic', tint: 0xd8cbb4 });
  const bronze = bronzeMaterial();
  const terraPithos = marbleMaterial({ variant: 'terracotta', tint: 0xb8623d });

  // Muted authentic Mediterranean dark olive-vine green (ZERO neon lime or Play-Doh green!)
  const vineLeafMat = new THREE.MeshStandardNodeMaterial({ color: 0x3b5025, roughness: 0.86, metalness: 0.0 });
  const vn = mx_noise_float(positionWorld.mul(3.1)).mul(0.5).add(0.5);
  vineLeafMat.colorNode = mix(color(0x253517), color(0x526634), vn);

  // Deep Dionysian purple wine-grape cluster material
  const grapeMat = new THREE.MeshStandardNodeMaterial({ color: 0x3b1846, roughness: 0.42, metalness: 0.04 });
  const gn = mx_noise_float(positionWorld.mul(6.5)).mul(0.5).add(0.5);
  grapeMat.colorNode = mix(color(0x280d34), color(0x5c2468), gn);

  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const nVec = new THREE.Vector3();
  const qSlope = new THREE.Quaternion();
  const qYaw = new THREE.Quaternion();
  const M = new THREE.Matrix4();
  const P = new THREE.Vector3();
  const S = new THREE.Vector3();
  const rnd = mulberry32(406601);

  // ---- 1. LUSH GRAPEVINE-COVERED WOODEN ARBORS & PERGOLAS ----
  const arborW = 6.2, arborD = 4.4, arborH = 3.15;
  const arborTimberGeo = mergeGeometries([
    // 4 thick cedar corner posts (sunk -0.9m for sloped V6 terrain!)
    boxG(0.24, arborH + 0.9, 0.24, -arborW * 0.46, arborH * 0.5 - 0.45, -arborD * 0.44),
    boxG(0.24, arborH + 0.9, 0.24,  arborW * 0.46, arborH * 0.5 - 0.45, -arborD * 0.44),
    boxG(0.24, arborH + 0.9, 0.24, -arborW * 0.46, arborH * 0.5 - 0.45,  arborD * 0.44),
    boxG(0.24, arborH + 0.9, 0.24,  arborW * 0.46, arborH * 0.5 - 0.45,  arborD * 0.44),
    // Angled knee-braces
    boxG(0.14, 0.85, 0.14, -arborW * 0.40, arborH - 0.35, -arborD * 0.44, 0, 0, -0.68),
    boxG(0.14, 0.85, 0.14,  arborW * 0.40, arborH - 0.35, -arborD * 0.44, 0, 0,  0.68),
    boxG(0.14, 0.85, 0.14, -arborW * 0.40, arborH - 0.35,  arborD * 0.44, 0, 0, -0.68),
    boxG(0.14, 0.85, 0.14,  arborW * 0.40, arborH - 0.35,  arborD * 0.44, 0, 0,  0.68),
    // Heavy main eaves girders
    boxG(arborW + 0.7, 0.20, 0.20, 0, arborH, -arborD * 0.44),
    boxG(arborW + 0.7, 0.20, 0.20, 0, arborH,  arborD * 0.44),
    // 9 overhead trellis rafters
    ...[-2.8, -2.1, -1.4, -0.7, 0, 0.7, 1.4, 2.1, 2.8].map((rx) => boxG(0.11, 0.14, arborD + 0.6, rx, arborH + 0.14, 0)),
    // Longitudinal vine purlins
    ...[-1.6, -0.8, 0, 0.8, 1.6].map((rz) => boxG(arborW + 0.5, 0.08, 0.08, 0, arborH + 0.23, rz)),
  ], false);

  // Thin, lacy irregular angled grapevine leaf-cards with airy daylight gaps over timber rafters (ZERO Play-Doh cushions!)
  const vineCanopyParts = [];
  const arbRnd = mulberry32(406612);
  for (let vx = -2.95; vx <= 2.96; vx += 0.46) {
    for (let vz = -2.05; vz <= 2.06; vz += 0.48) {
      if (arbRnd() < 0.26) continue; // open sky gaps so cedar rafters read cleanly!
      for (let c = 0; c < 2; c++) {
        const leaf = new THREE.TetrahedronGeometry(0.18 + arbRnd() * 0.11, 0);
        leaf.scale(1.65, 0.14, 1.15);
        leaf.rotateX((arbRnd() - 0.5) * 0.55);
        leaf.rotateY(arbRnd() * Math.PI * 2);
        leaf.rotateZ((arbRnd() - 0.5) * 0.45);
        leaf.translate(
          vx + (arbRnd() - 0.5) * 0.28,
          arborH + 0.26 + (arbRnd() - 0.5) * 0.16,
          vz + (arbRnd() - 0.5) * 0.28,
        );
        vineCanopyParts.push(nonIdx(leaf));
      }
    }
  }
  // Delicate climbing vine leaf sprigs wrapping the 4 timber posts
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      for (let h = 0.55; h < arborH; h += 0.42) {
        const ang = h * 2.8 + sx;
        const sprig = new THREE.TetrahedronGeometry(0.14, 0);
        sprig.scale(1.4, 0.22, 0.9);
        sprig.rotateY(ang);
        sprig.rotateZ(0.45);
        sprig.translate(
          sx * (arborW * 0.46) + Math.cos(ang) * 0.16,
          h,
          sz * (arborD * 0.44) + Math.sin(ang) * 0.16,
        );
        vineCanopyParts.push(nonIdx(sprig));
      }
    }
  }
  const arborVineGeo = mergeGeometries(vineCanopyParts, false);

  // Hanging purple wine-grape clusters dangling beneath the trellis rafters!
  const grapeParts = [];
  for (let gx = -2.2; gx <= 2.21; gx += 1.1) {
    for (let gz = -1.3; gz <= 1.31; gz += 1.3) {
      const cone = new THREE.ConeGeometry(0.16, 0.42, 6);
      cone.rotateX(Math.PI);
      cone.translate(gx + Math.sin(gx + gz) * 0.18, arborH - 0.14, gz + Math.cos(gx * 2) * 0.14);
      grapeParts.push(nonIdx(cone));
    }
  }
  const arborGrapeGeo = mergeGeometries(grapeParts, false);

  const arborSpots = [
    // West Sanctuary Dionysian Vine Arcade (strictly clear of Dionysus Reflecting Court (66, 160, r=20m)!)
    { x: 64,  z: 124, ry: 0.24 },
    { x: 70,  z: 136, ry: 0.20 },
    // East Sanctuary Vine Arcade (bridging between Reclining Dionysus & Odeion steps in V6!)
    { x: 124, z: 124, ry: -0.22 },
    { x: 131, z: 138, ry: -0.26 },
    { x: 137, z: 152, ry: -0.18 },
    // Mid-South Sanctuary Festival Arbor near Temple of Dionysus approach
    { x: 118, z: 156, ry: -0.12 },
  ];

  const arbTimberIM = new THREE.InstancedMesh(arborTimberGeo, timber, arborSpots.length);
  const arbVineIM = new THREE.InstancedMesh(arborVineGeo, vineLeafMat, arborSpots.length);
  const arbGrapeIM = new THREE.InstancedMesh(arborGrapeGeo, grapeMat, arborSpots.length);
  for (const im of [arbTimberIM, arbVineIM, arbGrapeIM]) {
    im.castShadow = false;
    im.userData.castShadow = false;
    im.receiveShadow = true;
  }
  arborSpots.forEach((p, i) => {
    dummy.position.set(p.x, heightAt(p.x, p.z), p.z);
    dummy.rotation.set(0, p.ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    arbTimberIM.setMatrixAt(i, dummy.matrix);
    arbVineIM.setMatrixAt(i, dummy.matrix);
    arbGrapeIM.setMatrixAt(i, dummy.matrix);
  });
  arbTimberIM.instanceMatrix.needsUpdate = true;
  arbVineIM.instanceMatrix.needsUpdate = true;
  arbGrapeIM.instanceMatrix.needsUpdate = true;
  g.add(arbTimberIM, arbVineIM, arbGrapeIM);

  // ---- 2. SEAMLESS ORGANIC WEATHERED LIMESTONE SANCTUARY PAVING COURT, PATHS & CURBING ----
  // V6: Completely eliminates alternating square checkerboard tiles! Uses continuous terrain-conforming
  // stone terrace & path ribbons rendered with non-repeating 4K photographic Voronoi flagstone PBR.
  const sanctuaryPavingMat = marbleMaterial({ variant: 'flagstone', tint: 0xc9bca4 });
  const paveGeos = [];
  const curbMats = [];

  const pushContinuousRibbon = (pts, width = 4.2) => {
    // Subdivide polyline into smooth terrain-conforming cross-sections (skirt -> edge -> crown -> edge -> skirt)
    const samplePts = [];
    for (let s = 0; s < pts.length - 1; s++) {
      const [x0, z0] = pts[s];
      const [x1, z1] = pts[s + 1];
      const dx = x1 - x0, dz = z1 - z0;
      const len = Math.hypot(dx, dz);
      const dirX = dx / Math.max(len, 1e-4), dirZ = dz / Math.max(len, 1e-4);
      const rx = -dirZ, rz = dirX;
      const yaw = Math.atan2(dirX, dirZ) - Math.PI * 0.5;
      const steps = Math.max(2, Math.round(len / 1.8));
      const stepL = len / steps;
      for (let k = 0; k < steps; k++) {
        const t = k / steps;
        samplePts.push({ x: x0 + dx * t, z: z0 + dz * t, rx, rz });
        // Bevelled curb stones flanking both sides of the sanctuary path
        const tc = (k + 0.5) / steps;
        const cx = x0 + dx * tc;
        const cz = z0 + dz * tc;
        for (const side of [-1, 1]) {
          const kx = cx + rx * (side * (width * 0.5 + 0.22));
          const kz = cz + rz * (side * (width * 0.5 + 0.22));
          const ky = heightAt(kx, kz);
          const [nx, ny, nz] = normalAt(kx, kz, 2.2);
          nVec.set(nx, ny, nz).normalize();
          qSlope.setFromUnitVectors(up, nVec);
          qYaw.setFromAxisAngle(up, yaw);
          qSlope.multiply(qYaw);
          P.set(kx, ky - 0.26, kz);
          S.set(stepL * 0.98, 0.68, 0.36);
          M.compose(P, qSlope, S);
          curbMats.push(M.clone());
        }
      }
      if (s === pts.length - 2) {
        samplePts.push({ x: x1, z: z1, rx, rz });
      }
    }
    const halfW = width * 0.5;
    const profX = [-halfW - 0.28, -halfW, 0, halfW, halfW + 0.28];
    const profY = [-0.18, 0.055, 0.085, 0.055, -0.18];
    const cols = profX.length;
    const rows = samplePts.length;
    const pos = [];
    const uvs = [];
    const idx = [];
    for (let r = 0; r < rows; r++) {
      const sp = samplePts[r];
      for (let c = 0; c < cols; c++) {
        const wx = sp.x + sp.rx * profX[c];
        const wz = sp.z + sp.rz * profX[c];
        const wy = heightAt(wx, wz) + profY[c];
        pos.push(wx, wy, wz);
        uvs.push(wx * 0.25, wz * 0.25);
      }
    }
    for (let r = 0; r < rows - 1; r++) {
      for (let c = 0; c < cols - 1; c++) {
        const a = r * cols + c;
        const b = a + 1;
        const d = (r + 1) * cols + c;
        const e = d + 1;
        idx.push(a, b, d, b, e, d);
      }
    }
    const gRibbon = new THREE.BufferGeometry();
    gRibbon.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    gRibbon.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    gRibbon.setIndex(idx);
    gRibbon.computeVertexNormals();
    paveGeos.push(nonIdx(gRibbon));
  };

  // Path A: Odeion West Portico steps -> Reclining Dionysus -> cleanly into Theatre West parodos behind skene wing!
  pushContinuousRibbon([[146, 130], [124, 130], [104, 128], [86, 125], [78, 120], [77, 113]], 4.0);
  // Path B: Theatre East parodos -> Reclining Dionysus -> Standing Sophocles -> Temple of Dionysus!
  pushContinuousRibbon([[112, 114], [102, 126], [103, 146], [106, 162]], 4.0);
  // Path C: Sanctuary West Festival Promenade (linking West vine arbors to Sophocles plaza & Odeion south steps)
  pushContinuousRibbon([[72, 142], [88, 146], [104, 148], [124, 146], [144, 142]], 3.6);

  // Seamless continuous organic elliptical limestone courtyard terrace around Reclining Dionysus & Sophocles
  // (conforms smoothly to South Slope terrain with tucked ground skirt — ZERO grid, ZERO alternating tiles!)
  {
    const cx = 99, cz = 136, rx = 14.2, rz = 11.4;
    const rings = 10, segs = 40;
    const pos = [];
    const uvs = [];
    const idx = [];
    // Center vertex
    const cy0 = heightAt(cx, cz) + 0.09;
    pos.push(cx, cy0, cz);
    uvs.push(cx * 0.25, cz * 0.25);
    for (let r = 1; r <= rings; r++) {
      const frac = r / rings;
      const isSkirt = r === rings;
      const radMul = isSkirt ? 1.035 : frac;
      const yLift = isSkirt ? -0.18 : (0.09 - Math.pow(frac, 3.0) * 0.04);
      for (let s = 0; s < segs; s++) {
        const ang = (s / segs) * Math.PI * 2;
        // Subtle organic boundary wave so terrace feels hand-fitted rather than a machine circle
        const organic = 1.0 + 0.035 * Math.sin(ang * 3.0 + 0.6) + 0.022 * Math.cos(ang * 5.0 - 0.4);
        const wx = cx + Math.cos(ang) * rx * radMul * organic;
        const wz = cz + Math.sin(ang) * rz * radMul * organic;
        const wy = heightAt(wx, wz) + yLift;
        pos.push(wx, wy, wz);
        uvs.push(wx * 0.25, wz * 0.25);
      }
    }
    // Inner fan triangles
    for (let s = 0; s < segs; s++) {
      const a = 1 + s;
      const b = 1 + ((s + 1) % segs);
      idx.push(0, b, a);
    }
    // Concentric rings
    for (let r = 1; r < rings; r++) {
      const base0 = 1 + (r - 1) * segs;
      const base1 = 1 + r * segs;
      for (let s = 0; s < segs; s++) {
        const sn = (s + 1) % segs;
        const a = base0 + s;
        const b = base0 + sn;
        const d = base1 + s;
        const e = base1 + sn;
        idx.push(a, b, d, b, e, d);
      }
    }
    const courtGeo = new THREE.BufferGeometry();
    courtGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    courtGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    courtGeo.setIndex(idx);
    courtGeo.computeVertexNormals();
    paveGeos.push(nonIdx(courtGeo));

    // Fitted bevelled stone perimeter curb framing the oval limestone courtyard (leaves clean gaps at path entries!)
    const nCurb = 36;
    const pathEntries = [[113, 130], [85, 126], [103, 125], [103, 147], [86, 146], [112, 146]];
    for (let s = 0; s < nCurb; s++) {
      const ang = (s / nCurb) * Math.PI * 2;
      const organic = 1.0 + 0.035 * Math.sin(ang * 3.0 + 0.6) + 0.022 * Math.cos(ang * 5.0 - 0.4);
      const kx = cx + Math.cos(ang) * (rx + 0.18) * organic;
      const kz = cz + Math.sin(ang) * (rz + 0.18) * organic;
      if (pathEntries.some(([px, pz]) => Math.hypot(kx - px, kz - pz) < 3.4)) continue;
      // Tangent along ellipse
      const tx = -Math.sin(ang) * rx;
      const tz =  Math.cos(ang) * rz;
      const yaw = Math.atan2(tx, tz) - Math.PI * 0.5;
      const segArc = (Math.PI * 2 / nCurb) * Math.hypot(tx, tz);
      const ky = heightAt(kx, kz);
      const [nx, ny, nz] = normalAt(kx, kz, 2.2);
      nVec.set(nx, ny, nz).normalize();
      qSlope.setFromUnitVectors(up, nVec);
      qYaw.setFromAxisAngle(up, yaw);
      qSlope.multiply(qYaw);
      P.set(kx, ky - 0.24, kz);
      S.set(segArc * 0.96, 0.70, 0.44);
      M.compose(P, qSlope, S);
      curbMats.push(M.clone());
    }
  }

  const sanctuaryCourtMesh = new THREE.Mesh(mergeGeometries(paveGeos, false), sanctuaryPavingMat);
  sanctuaryCourtMesh.name = 'v6-sanctuary-dionysus-seamless-limestone-court';
  sanctuaryCourtMesh.castShadow = false;
  sanctuaryCourtMesh.userData.castShadow = false;
  sanctuaryCourtMesh.receiveShadow = true;

  const curbIM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), curbStone, curbMats.length);
  for (let i = 0; i < curbMats.length; i++) curbIM.setMatrixAt(i, curbMats[i]);
  curbIM.instanceMatrix.needsUpdate = true;
  curbIM.castShadow = false; curbIM.userData.castShadow = false; curbIM.receiveShadow = true;
  g.add(sanctuaryCourtMesh, curbIM);

  // ---- 3. CHOREGIC TRIPOD AVENUE (8 Bronze Victory Tripods on Stepped Pentelic Pedestals!) ----
  const pedGeo = mergeGeometries([
    boxG(1.55, 0.65, 1.55, 0, 0.02, 0),
    boxG(1.22, 0.24, 1.22, 0, 0.44, 0),
    boxG(0.88, 1.45, 0.88, 0, 1.28, 0),
    boxG(1.06, 0.16, 1.06, 0, 2.08, 0),
  ], false);
  const tripParts = [];
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2;
    const leg = new THREE.CylinderGeometry(0.04, 0.055, 1.28, 6);
    leg.translate(Math.cos(a) * 0.28, 2.74, Math.sin(a) * 0.28);
    tripParts.push(nonIdx(leg));
  }
  const bowl = new THREE.SphereGeometry(0.46, 12, 8, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58);
  bowl.translate(0, 3.44, 0);
  tripParts.push(nonIdx(bowl));
  const rimRing = new THREE.TorusGeometry(0.46, 0.045, 6, 14);
  rimRing.rotateX(Math.PI * 0.5);
  rimRing.translate(0, 3.46, 0);
  tripParts.push(nonIdx(rimRing));
  for (let k = 0; k < 2; k++) {
    const ear = new THREE.TorusGeometry(0.14, 0.028, 5, 10);
    ear.translate(k === 0 ? -0.46 : 0.46, 3.56, 0);
    tripParts.push(nonIdx(ear));
  }
  const tripodGeo = mergeGeometries(tripParts, false);

  const tripodSpots = [
    [138, 127], [128, 132], [118, 134], [112, 123],
    [84, 123],  [78, 132],  [86, 143],  [114, 146],
  ];
  const pedIM = new THREE.InstancedMesh(pedGeo, pentelic, tripodSpots.length);
  const tripIM = new THREE.InstancedMesh(tripodGeo, bronze, tripodSpots.length);
  for (const im of [pedIM, tripIM]) {
    im.castShadow = false; im.userData.castShadow = false; im.receiveShadow = true;
  }
  tripodSpots.forEach(([x, z], i) => {
    dummy.position.set(x, heightAt(x, z), z);
    dummy.rotation.set(0, i * 0.45, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    pedIM.setMatrixAt(i, dummy.matrix);
    tripIM.setMatrixAt(i, dummy.matrix);
  });
  pedIM.instanceMatrix.needsUpdate = true;
  tripIM.instanceMatrix.needsUpdate = true;
  g.add(pedIM, tripIM);

  // ---- 4. CARVED STONE BENCHES, TERRACOTTA WINE PITHOI & FESTIVAL AMPHORAE ----
  const benchGeo = mergeGeometries([
    boxG(2.35, 0.14, 0.62, 0, 0.50, 0),
    boxG(0.24, 0.65, 0.56, -0.92, 0.14, 0),
    boxG(0.24, 0.65, 0.56,  0.92, 0.14, 0),
  ], false);
  const benchSpots = [
    [64, 124, 0.24], [70, 136, 0.20], [124, 124, -0.22], [131, 138, -0.26],
    [91, 133, 0.30], [107, 133, -0.30], [95, 149, 0.18], [115, 150, -0.18],
    // V6 East Theatre lawn & Sanctuary courtyard perimeter benches
    [127, 118, -0.52], [130, 130, -0.35],
  ];
  const benchIM = new THREE.InstancedMesh(benchGeo, pentelic, benchSpots.length);
  benchIM.castShadow = false; benchIM.userData.castShadow = false; benchIM.receiveShadow = true;
  benchSpots.forEach(([x, z, ry], i) => {
    dummy.position.set(x, heightAt(x, z), z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    benchIM.setMatrixAt(i, dummy.matrix);
  });
  benchIM.instanceMatrix.needsUpdate = true;
  g.add(benchIM);

  // Ribbed Dionysian terracotta wine pithoi (large round-bellied festival storage jars!)
  const pithosProfile = [
    new THREE.Vector2(0.18, 0.0),
    new THREE.Vector2(0.42, 0.22),
    new THREE.Vector2(0.56, 0.64),
    new THREE.Vector2(0.48, 1.06),
    new THREE.Vector2(0.28, 1.24),
    new THREE.Vector2(0.36, 1.36),
    new THREE.Vector2(0.30, 1.38),
  ];
  const pithosGeo = nonIdx(new THREE.LatheGeometry(pithosProfile, 12));
  const pithosSpots = [
    [61.5, 122.5], [62.8, 121.8], [67.5, 136.5], [73.5, 150.5],
    [126.5, 122.2], [127.8, 123.4], [133.5, 136.8], [139.5, 150.2],
    [93.5, 126.8], [104.2, 126.5], [101.2, 146.5], [107.8, 146.2],
    [82.5, 118.2], [103.5, 118.4],
  ];
  const pithosIM = new THREE.InstancedMesh(pithosGeo, terraPithos, pithosSpots.length);
  pithosIM.castShadow = false; pithosIM.userData.castShadow = false; pithosIM.receiveShadow = true;
  pithosSpots.forEach(([x, z], i) => {
    const sc = 0.85 + (i % 4) * 0.10;
    dummy.position.set(x, heightAt(x, z) - 0.14, z);
    dummy.rotation.set(0, i * 1.1, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    pithosIM.setMatrixAt(i, dummy.matrix);
    // Pair with Poly Haven painted festival amphorae
    if (propPools) {
      const ax = x + 0.85, az = z + 0.45;
      const pool = i % 2 === 0 ? propPools.antiqueVases : propPools.ceramicVase2;
      pool.push({ x: ax, y: heightAt(ax, az), z: az, ry: i * 1.7, targetH: 0.92 + (i % 3) * 0.14 });
    }
  });
  pithosIM.instanceMatrix.needsUpdate = true;
  g.add(pithosIM);

  return g;
}

/**
 * V4 OVERHAUL 2 — LUSH KERAMEIKOS ATTIC VINEYARDS, ORCHARD TERRACE WALLS, POTTERY KILN COMPOUND
 * & CEMETERY GARDENS (View 9):
 *   - 10 terraced Classical Attic vineyard trellis rows with lush green grapevines & purple grapes
 *     transforming the empty left expanse outside the NW Themistoclean Wall
 *   - Low dry-stone orchard & garden terrace walls bordering Demosion Sema & Kerameikos tombs
 *   - Suburban Kerameikos Pottery Kiln Compound (3 domed brick kilns, glowing fireboxes, oak
 *     woodpiles & rows of drying terracotta amphorae)
 *   - Carved marble cemetery benches, ritual louteria water basins & flowering planter urns
 */
function buildKerameikosGardensVineyardsAndKilns(propPools) {
  const g = new THREE.Group();
  g.name = 'v4-kerameikos-gardens-vineyards-kilns';

  const stakeTimber = marbleMaterial({ variant: 'timber', tint: 0x6c4f33 });
  const dryStone = marbleMaterial({ variant: 'poros', tint: 0xa99b84, roughness: 0.90 });
  const kilnBrick = marbleMaterial({ variant: 'terracotta', tint: 0xab5536 });
  const pentelic = marbleMaterial({ variant: 'pentelic', tint: 0xd6c8b2 });
  const emberMat = createForgeEmberMaterial();
  const waterMat = createFountainPoolMaterial();

  // Rich muted summer dark-olive grapevine green (#344e22 -> #536d35, lush summer foliage, ZERO neon lime!)
  const vineMat = new THREE.MeshStandardNodeMaterial({ color: 0x3d5828, roughness: 0.84, metalness: 0.0 });
  const vn = mx_noise_float(positionWorld.mul(2.8)).mul(0.5).add(0.5);
  vineMat.colorNode = mix(color(0x2d461d), color(0x556f36), vn);

  const grapeMat = new THREE.MeshStandardNodeMaterial({ color: 0x3b1846, roughness: 0.44, metalness: 0.04 });
  const flowerMat = new THREE.MeshStandardNodeMaterial({ color: 0xb8485c, roughness: 0.74, metalness: 0.0 });
  const fn = mx_noise_float(positionWorld.mul(4.5)).mul(0.5).add(0.5);
  flowerMat.colorNode = mix(color(0x9e3448), color(0xd88e9c), fn);

  const dummy = new THREE.Object3D();
  const rnd = mulberry32(406901);

  // ---- 1. CLASSICAL ATTIC VINEYARD TRELLIS ROWS (Lush 1.55x summer dark-olive leaf sprays, airy gaps, ZERO spheres!) ----
  const bayLen = 5.5;
  const trellisWoodGeo = mergeGeometries([
    boxG(0.10, 2.00, 0.10, -bayLen * 0.5, 0.68, 0),
    boxG(0.10, 2.00, 0.10,  0,            0.68, 0),
    boxG(0.10, 2.00, 0.10,  bayLen * 0.5, 0.68, 0),
    boxG(bayLen + 0.1, 0.07, 0.07, 0, 1.48, 0),
    boxG(bayLen + 0.1, 0.06, 0.06, 0, 0.92, 0),
  ], false);

  const trellisVineParts = [];
  const tvRnd = mulberry32(406915);
  for (let vx = -bayLen * 0.48; vx <= bayLen * 0.48; vx += 0.38) {
    for (let vy = 0.70; vy <= 1.62; vy += 0.30) {
      if (tvRnd() < 0.16) continue; // airy organic gaps showing timber stakes & rails
      const leaf = new THREE.TetrahedronGeometry((0.18 + tvRnd() * 0.10) * 1.55, 0);
      leaf.scale(1.52, 0.62, 0.28);
      leaf.rotateX((tvRnd() - 0.5) * 0.85);
      leaf.rotateY((tvRnd() - 0.5) * 1.45);
      leaf.rotateZ((tvRnd() - 0.5) * 0.70);
      leaf.translate(vx + (tvRnd() - 0.5) * 0.22, vy + (tvRnd() - 0.5) * 0.14, (tvRnd() - 0.5) * 0.30);
      trellisVineParts.push(nonIdx(leaf));
    }
  }
  const trellisVineGeo = mergeGeometries(trellisVineParts, false);

  const trellisGrapeParts = [];
  for (let gx = -2.0; gx <= 2.01; gx += 1.0) {
    const gr = new THREE.ConeGeometry(0.11, 0.28, 5);
    gr.rotateX(Math.PI);
    gr.translate(gx, 1.18, 0.24);
    trellisGrapeParts.push(nonIdx(gr));
  }
  const trellisGrapeGeo = mergeGeometries(trellisGrapeParts, false);

  const trellisSpots = [];
  // Main terraced vineyard block outside NW Themistoclean Wall (Dipylon -> Eriai, V9 left!)
  const vineYaw = 0.36; // Parallel to NW Themistoclean Wall slope
  const vc = Math.cos(vineYaw), vs = Math.sin(vineYaw);
  for (let row = 0; row < 12; row++) {
    const rowOffZ = row * 4.8;
    const nBays = row < 8 ? 13 : 10;
    for (let b = 0; b < nBays; b++) {
      const lx = (b - 2) * bayLen;
      const wx = -670 + lx * vc + rowOffZ * vs;
      const wz = -840 - lx * vs + rowOffZ * -vc;
      // Keep cleanly outside the NW wall line & east of Demosion Sema road
      const wallZ = -781 + (-845 - -781) * ((wx - -678) / (-510 - -678));
      if (wz > wallZ - 24) continue;
      if (wx < -712 + (wz + 820) * 0.95) continue; // clear Demosion Sema
      trellisSpots.push({ x: wx, z: wz, ry: vineYaw });
    }
  }
  // Second smaller vineyard garden plot on far right outer Kerameikos (beyond tombs)
  for (let row = 0; row < 4; row++) {
    for (let b = 0; b < 5; b++) {
      const wx = -806 + b * 5.4;
      const wz = -828 - row * 5.2;
      trellisSpots.push({ x: wx, z: wz, ry: 0.14 });
    }
  }

  const trWoodIM = new THREE.InstancedMesh(trellisWoodGeo, stakeTimber, trellisSpots.length);
  const trVineIM = new THREE.InstancedMesh(trellisVineGeo, vineMat, trellisSpots.length);
  const trGrapeIM = new THREE.InstancedMesh(trellisGrapeGeo, grapeMat, trellisSpots.length);
  for (const im of [trWoodIM, trVineIM, trGrapeIM]) {
    im.castShadow = false; im.userData.castShadow = false; im.receiveShadow = true;
  }
  trellisSpots.forEach((p, i) => {
    dummy.position.set(p.x, heightAt(p.x, p.z), p.z);
    dummy.rotation.set(0, p.ry, 0);
    dummy.scale.set(1, 0.92 + (i % 5) * 0.05, 1);
    dummy.updateMatrix();
    trWoodIM.setMatrixAt(i, dummy.matrix);
    trVineIM.setMatrixAt(i, dummy.matrix);
    trGrapeIM.setMatrixAt(i, dummy.matrix);
  });
  trWoodIM.instanceMatrix.needsUpdate = true;
  trVineIM.instanceMatrix.needsUpdate = true;
  trGrapeIM.instanceMatrix.needsUpdate = true;
  g.add(trWoodIM, trVineIM, trGrapeIM);

  // ---- 2. LOW DRY-STONE ORCHARD & GARDEN TERRACE WALLS ----
  const wallSegGeo = mergeGeometries([
    boxG(3.6, 1.35, 0.68, 0, 0.22, 0),     // rugged fieldstone course sunk -0.45m
    boxG(3.66, 0.16, 0.78, 0, 0.96, 0),    // flat weathered coping capstones
  ], false);
  const wallRuns = [
    // Bordering the left vineyard & orchard terraces along Demosion Sema east edge (V9 left!)
    [[-678, -818], [-694, -834], [-714, -856], [-736, -880]],
    // Vineyard lower retaining wall parallel to Themistoclean Wall
    [[-672, -834], [-625, -852], [-578, -870]],
    // Vineyard upper garden terrace wall
    [[-686, -876], [-634, -894], [-582, -912]],
    // Bordering Kerameikos tomb precincts on the right of Demosion Sema (V9 right!)
    [[-730, -792], [-752, -810], [-776, -830]],
    [[-752, -772], [-774, -790], [-796, -808]],
  ];
  const wallMats = [];
  for (const run of wallRuns) {
    for (let s = 0; s < run.length - 1; s++) {
      const [x0, z0] = run[s];
      const [x1, z1] = run[s + 1];
      const dx = x1 - x0, dz = z1 - z0;
      const len = Math.hypot(dx, dz);
      const steps = Math.max(2, Math.round(len / 3.55));
      const yaw = Math.atan2(dx, dz) - Math.PI * 0.5;
      for (let k = 0; k < steps; k++) {
        const t = (k + 0.5) / steps;
        const wx = x0 + dx * t;
        const wz = z0 + dz * t;
        dummy.position.set(wx, heightAt(wx, wz), wz);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set((len / steps) / 3.55, 0.92 + rnd() * 0.16, 1);
        dummy.updateMatrix();
        wallMats.push(dummy.matrix.clone());
      }
    }
  }
  const dryWallIM = new THREE.InstancedMesh(wallSegGeo, dryStone, wallMats.length);
  dryWallIM.castShadow = false; dryWallIM.userData.castShadow = false; dryWallIM.receiveShadow = true;
  wallMats.forEach((m, i) => dryWallIM.setMatrixAt(i, m));
  dryWallIM.instanceMatrix.needsUpdate = true;
  g.add(dryWallIM);

  // ---- 3. SUBURBAN KERAMEIKOS POTTERY KILN COMPOUND (Walled Work Yard + Clay Apron + 3 Domed Kilns + Drying Racks!) ----
  const clayApronMat = marbleMaterial({ variant: 'mudbrick', tint: 0xb6997a, roughness: 0.92 });
  // Compacted clay-and-flagstone kiln compound work yard centered at (-642, -823)
  {
    const yard = new THREE.Group();
    const ycx = -642, ycz = -823;
    yard.position.set(ycx, heightAt(ycx, ycz), ycz);
    yard.rotation.y = 0.34;
    const apron = new THREE.Mesh(new THREE.BoxGeometry(30.0, 0.85, 16.5), clayApronMat);
    apron.position.set(0, -0.36, 0);
    apron.castShadow = false; apron.userData.castShadow = false; apron.receiveShadow = true;
    yard.add(apron);
    // Low dry-stone compound yard enclosure walls (with open entry gate on West/Demosion Sema side)
    const yWallGeos = [
      boxG(30.4, 1.45, 0.65, 0, 0.32, -8.2),      // North/rear wall
      boxG(30.4, 1.45, 0.65, 0, 0.32,  8.2),      // South/wall-side border
      boxG(0.65, 1.45, 16.8, 15.0, 0.32, 0),      // East end wall
      boxG(0.65, 1.45, 5.4, -15.0, 0.32, -5.5),   // West gate left pier
      boxG(0.65, 1.45, 5.4, -15.0, 0.32,  5.5),   // West gate right pier
    ];
    const yWallM = new THREE.Mesh(mergeGeometries(yWallGeos, false), dryStone);
    yWallM.castShadow = false; yWallM.userData.castShadow = false; yWallM.receiveShadow = true;
    yard.add(yWallM);

    // Timber pottery drying rack shed along the north edge of the kiln compound
    const rackM = new THREE.Mesh(mergeGeometries([
      boxG(0.16, 2.6, 0.16, -6.5, 1.1, -5.8), boxG(0.16, 2.6, 0.16, 0, 1.1, -5.8), boxG(0.16, 2.6, 0.16, 6.5, 1.1, -5.8),
      boxG(0.16, 2.2, 0.16, -6.5, 0.9, -3.6), boxG(0.16, 2.2, 0.16, 0, 0.9, -3.6), boxG(0.16, 2.2, 0.16, 6.5, 0.9, -3.6),
      boxG(13.8, 0.12, 2.8, 0, 2.38, -4.7, 0.14, 0, 0),
      boxG(13.2, 0.10, 1.2, 0, 0.85, -4.8),
      boxG(13.2, 0.10, 1.2, 0, 1.45, -4.8),
    ], false), stakeTimber);
    rackM.castShadow = false; rackM.userData.castShadow = false; rackM.receiveShadow = true;
    yard.add(rackM);

    // Clay levigation water settling tank beside the drying rack
    const tank = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.72, 2.2), dryStone);
    tank.position.set(-10.5, 0.28, -4.6);
    tank.castShadow = false; tank.userData.castShadow = false; tank.receiveShadow = true;
    const tankWater = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.08, 1.6), waterMat);
    tankWater.position.set(-10.5, 0.62, -4.6);
    tankWater.castShadow = false; tankWater.userData.castShadow = false;
    yard.add(tank, tankWater);

    g.add(yard);
  }

  const kilnSpots = [
    { x: -654, z: -818, ry: -0.55 },
    { x: -642, z: -822, ry: -0.45 },
    { x: -630, z: -826, ry: -0.35 },
  ];
  for (const ks of kilnSpots) {
    const kg = new THREE.Group();
    kg.position.set(ks.x, heightAt(ks.x, ks.z), ks.z);
    kg.rotation.y = ks.ry;

    // Stone plinth + lower kiln firing chamber + corbelled terracotta dome + chimney flue!
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.55, 1.35, 14), dryStone);
    base.position.y = 0.25;
    base.receiveShadow = true; base.castShadow = false; base.userData.castShadow = false;
    kg.add(base);

    const dome = new THREE.Mesh(new THREE.SphereGeometry(2.15, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), kilnBrick);
    dome.scale.set(1.0, 1.25, 1.0);
    dome.position.y = 0.85;
    dome.castShadow = true; dome.receiveShadow = true;
    kg.add(dome);

    const flue = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.62, 0.85, 10), kilnBrick);
    flue.position.y = 3.55;
    flue.castShadow = false; flue.userData.castShadow = false;
    kg.add(flue);

    // Projecting brick stoking firebox tunnel + glowing kiln ember bed!
    const firebox = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.15, 1.65), kilnBrick);
    firebox.position.set(0, 0.52, 2.05);
    firebox.castShadow = false; firebox.userData.castShadow = false;
    kg.add(firebox);
    const embers = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.55, 0.24), emberMat);
    embers.position.set(0, 0.36, 2.86);
    embers.castShadow = false; embers.userData.castShadow = false;
    kg.add(embers);

    // Stacked split-oak kiln woodpile beside the firebox
    const woodpile = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.85, 0.95), stakeTimber);
    woodpile.position.set(2.35, 0.40, 1.65);
    woodpile.castShadow = false; woodpile.userData.castShadow = false;
    kg.add(woodpile);

    g.add(kg);

    // Orderly rows of fresh sun-drying terracotta amphorae & pots outside each kiln!
    if (propPools) {
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 4; c++) {
          const px = ks.x - 2.6 + c * 1.15;
          const pz = ks.z - 4.2 - r * 1.25;
          const pool = (r + c) % 3 === 0 ? propPools.ceramicPot : (r + c) % 3 === 1 ? propPools.ceramicVase4 : propPools.jugs;
          pool.push({ x: px, y: heightAt(px, pz), z: pz, ry: c * 0.8, targetH: 0.74 + (c % 2) * 0.16 });
        }
      }
    }
  }

  // ---- 4. CARVED MARBLE CEMETERY BENCHES, FLOWERING PLANTER URNS & RITUAL WATER BASINS (LOUTERIA) ----
  const cBenchGeo = mergeGeometries([
    boxG(2.25, 0.14, 0.60, 0, 0.48, 0),
    boxG(0.22, 0.62, 0.52, -0.88, 0.12, 0),
    boxG(0.22, 0.62, 0.52,  0.88, 0.12, 0),
  ], false);
  const cBenchSpots = [
    [-698, -808, 0.78], [-716, -826, 0.78], [-734, -844, 0.78],
    [-708, -836, -2.35], [-726, -854, -2.35], [-746, -792, 0.65], [-764, -806, 0.58],
  ];
  const cBenchIM = new THREE.InstancedMesh(cBenchGeo, pentelic, cBenchSpots.length);
  cBenchIM.castShadow = false; cBenchIM.userData.castShadow = false; cBenchIM.receiveShadow = true;
  cBenchSpots.forEach(([x, z, ry], i) => {
    dummy.position.set(x, heightAt(x, z), z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    cBenchIM.setMatrixAt(i, dummy.matrix);
  });
  cBenchIM.instanceMatrix.needsUpdate = true;
  g.add(cBenchIM);

  // Ritual marble louteria water basins along the Demosion Sema & Kerameikos tombs
  const louterionGeo = mergeGeometries([
    nonIdx(new THREE.CylinderGeometry(0.32, 0.42, 0.18, 10).translate(0, 0.09, 0)),
    nonIdx(new THREE.CylinderGeometry(0.14, 0.18, 0.86, 10).translate(0, 0.56, 0)),
    nonIdx(new THREE.CylinderGeometry(0.58, 0.24, 0.24, 12).translate(0, 1.06, 0)),
  ], false);
  const basinWaterGeo = nonIdx(new THREE.CylinderGeometry(0.50, 0.50, 0.04, 12).translate(0, 1.15, 0));
  const basinSpots = [
    [-692, -800], [-712, -820], [-732, -840], [-702, -828], [-742, -784], [-760, -798],
  ];
  const loutIM = new THREE.InstancedMesh(louterionGeo, pentelic, basinSpots.length);
  const loutWaterIM = new THREE.InstancedMesh(basinWaterGeo, waterMat, basinSpots.length);
  for (const im of [loutIM, loutWaterIM]) {
    im.castShadow = false; im.userData.castShadow = false; im.receiveShadow = true;
  }
  basinSpots.forEach(([x, z], i) => {
    dummy.position.set(x, heightAt(x, z), z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    loutIM.setMatrixAt(i, dummy.matrix);
    loutWaterIM.setMatrixAt(i, dummy.matrix);
  });
  loutIM.instanceMatrix.needsUpdate = true;
  loutWaterIM.instanceMatrix.needsUpdate = true;
  g.add(loutIM, loutWaterIM);

  // Flowering marble planter urns along Demosion Sema, Dipylon Wall foot & Kerameikos tombs
  const urnProfile = [
    new THREE.Vector2(0.24, 0.0), new THREE.Vector2(0.18, 0.16),
    new THREE.Vector2(0.42, 0.52), new THREE.Vector2(0.46, 0.78),
    new THREE.Vector2(0.36, 0.92), new THREE.Vector2(0.44, 1.02),
  ];
  const urnGeo = nonIdx(new THREE.LatheGeometry(urnProfile, 10));
  const bushParts = [];
  for (let b = 0; b < 5; b++) {
    const a = (b / 5) * Math.PI * 2;
    const f = new THREE.DodecahedronGeometry(0.32, 0);
    f.scale(1.15, 0.92, 1.15);
    f.translate(Math.cos(a) * 0.22, 1.18 + (b % 2) * 0.14, Math.sin(a) * 0.22);
    bushParts.push(nonIdx(f));
  }
  const urnBushGeo = mergeGeometries(bushParts, false);
  const bloomParts = [];
  for (let b = 0; b < 6; b++) {
    const a = (b / 6) * Math.PI * 2 + 0.3;
    const fl = new THREE.DodecahedronGeometry(0.12, 0);
    fl.translate(Math.cos(a) * 0.34, 1.32 + (b % 2) * 0.14, Math.sin(a) * 0.34);
    bloomParts.push(nonIdx(fl));
  }
  const urnBloomGeo = mergeGeometries(bloomParts, false);

  const urnSpots = [
    [-686, -792], [-704, -812], [-722, -830], [-740, -848],
    [-694, -820], [-714, -840], [-732, -858], [-748, -778],
    [-762, -790], [-774, -804], [-666, -798], [-648, -806],
  ];
  const urnIM = new THREE.InstancedMesh(urnGeo, pentelic, urnSpots.length);
  const uBushIM = new THREE.InstancedMesh(urnBushGeo, vineMat, urnSpots.length);
  const uBloomIM = new THREE.InstancedMesh(urnBloomGeo, flowerMat, urnSpots.length);
  for (const im of [urnIM, uBushIM, uBloomIM]) {
    im.castShadow = false; im.userData.castShadow = false; im.receiveShadow = true;
  }
  urnSpots.forEach(([x, z], i) => {
    dummy.position.set(x, heightAt(x, z), z);
    dummy.rotation.set(0, i * 0.9, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    urnIM.setMatrixAt(i, dummy.matrix);
    uBushIM.setMatrixAt(i, dummy.matrix);
    uBloomIM.setMatrixAt(i, dummy.matrix);
  });
  urnIM.instanceMatrix.needsUpdate = true;
  uBushIM.instanceMatrix.needsUpdate = true;
  uBloomIM.instanceMatrix.needsUpdate = true;
  g.add(urnIM, uBushIM, uBloomIM);

  return g;
}

/**
 * V4 OVERHAUL 3 — LUSH AGORA FLOWER & GARLAND SELLER STALLS, GRAPEVINE TAVERN PERGOLAS
 * & SCULPTED TERRACOTTA OLIVE/LAUREL PLANTERS (Views 3 & 4):
 */
function buildAgoraLushFlowerStallAndPlanters(propPools) {
  const g = new THREE.Group();
  g.name = 'v4-agora-flower-stalls-and-planters';

  const timber = marbleMaterial({ variant: 'timber', tint: 0x825d3b });
  const terracotta = marbleMaterial({ variant: 'terracotta', tint: 0xc26c44 });
  const canopyMat = createWovenCanvasMaterial({ animateBreeze: true, sssGain: 1.0 });

  const shrubMat = new THREE.MeshStandardNodeMaterial({ color: 0x3b5025, roughness: 0.84, metalness: 0.0 });
  const sn = mx_noise_float(positionWorld.mul(3.4)).mul(0.5).add(0.5);
  shrubMat.colorNode = mix(color(0x263818), color(0x556a38), sn);

  // Muted authentic Mediterranean floral tones (ZERO chunky neon gem balls!)
  const roseMat = new THREE.MeshStandardNodeMaterial({ color: 0xba485c, roughness: 0.72, metalness: 0.0 });
  const saffronMat = new THREE.MeshStandardNodeMaterial({ color: 0xd49c3a, roughness: 0.72, metalness: 0.0 });
  const jasmineMat = new THREE.MeshStandardNodeMaterial({ color: 0xebe3d3, roughness: 0.74, metalness: 0.0 });
  const grapeMat = new THREE.MeshStandardNodeMaterial({ color: 0x3d194a, roughness: 0.44, metalness: 0.04 });

  const dummy = new THREE.Object3D();

  // ---- 1. VIBRANT FLOWER & GARLAND SELLER STALLS (100% clear of marble Herm bust at [-362.5, -471.5]!) ----
  const flowerStallSpots = [
    { x: -366.2, z: -477.2, ry: 0.42 },  // Cleanly framed in V4 left-midground, 6.8m clear of Herm bust & 5.5m clear of wellhead!
    { x: -352.0, z: -438.0, ry: 0.18 },  // Central Agora Flower Market (V3!)
  ];
  // Rich AC Odyssey hero flower-stall canopy material (Aegean navy-blue & gold-trimmed ochre — NEVER flat blinding white!)
  const heroFlowerCanopyMat = createWovenCanvasMaterial({ animateBreeze: true, sssGain: 0.45, baseTint: 0x26415e });
  const darkTimber = marbleMaterial({ variant: 'timber', tint: 0x6b4e34 });
  const wickerMat = createWickerMaterial();
  const atticPotMat = createAtticPaintedPotteryMaterial({ style: 'red-figure', height: 0.65 });
  const lavMat = new THREE.MeshStandardNodeMaterial({ color: 0x7369b8, roughness: 0.78, metalness: 0.0 });

  for (let fsi = 0; fsi < flowerStallSpots.length; fsi++) {
    const fs = flowerStallSpots[fsi];
    const fg = new THREE.Group();
    fg.position.set(fs.x, heightAt(fs.x, fs.z), fs.z);
    fg.rotation.y = fs.ry;

    // Dark weathered turned cedar poles with collar rings + timber stall frame + stepped display bench (ac_landmarks_04.jpg!)
    const pole = (px, h, pz) => [
      nonIdx(new THREE.CylinderGeometry(0.068, 0.084, h, 6).translate(px, h * 0.5, pz)),
      nonIdx(new THREE.TorusGeometry(0.088, 0.022, 4, 8).rotateX(Math.PI * 0.5).translate(px, h * 0.44, pz)),
      nonIdx(new THREE.TorusGeometry(0.082, 0.022, 4, 8).rotateX(Math.PI * 0.5).translate(px, h - 0.14, pz)),
      nonIdx(new THREE.OctahedronGeometry(0.082, 0).translate(px, h + 0.05, pz)),
    ];
    const frameMesh = new THREE.Mesh(mergeGeometries([
      ...pole(-1.9, 3.06, -1.2),
      ...pole( 1.9, 3.06, -1.2),
      ...pole(-1.9, 2.66,  1.2),
      ...pole( 1.9, 2.66,  1.2),
      boxG(4.1, 0.10, 0.10, 0, 3.00, -1.2),
      boxG(4.1, 0.10, 0.10, 0, 2.60,  1.2),
      // 3-tier stepped dark weathered cedar flower & pottery benches (lowered cleanly below sagging catenary sail!)
      boxG(3.5, 0.10, 0.76, 0, 0.50,  0.72),
      boxG(3.5, 0.10, 0.70, 0, 0.86,  0.10),
      boxG(3.5, 0.10, 0.64, 0, 1.18, -0.50),
      // Front merchant counter apron & side timber braces
      boxG(3.5, 0.48, 0.08, 0, 0.25,  1.05),
      boxG(0.10, 0.84, 0.64, -1.55, 0.50, 0.10),
      boxG(0.10, 0.84, 0.64,  1.55, 0.50, 0.10),
    ], false), darkTimber);
    frameMesh.castShadow = false; frameMesh.userData.castShadow = false; frameMesh.receiveShadow = true;
    fg.add(frameMesh);

    // Rich AC Odyssey Aegean navy-blue & gold-trimmed catenary draped shade sail (ample clearance above all bouquets!)
    const can = new THREE.Mesh(buildDrapedCanopyGeo(4.4, 3.0, 3.06, 2.66), heroFlowerCanopyMat);
    can.castShadow = false; can.userData.castShadow = false; can.receiveShadow = true;
    fg.add(can);

    // Varied sculptural Attic pottery, wide terracotta herb bowls, wicker flower baskets & organic bouquets (ZERO identical tiny cup rows!)
    const potGeos = [];
    const paintedGeos = [];
    const basketGeos = [];
    const leafGeos = [];
    const roseGeos = [];
    const safGeos = [];
    const lavGeos = [];

    const amphProf = [
      new THREE.Vector2(0.08, 0.0), new THREE.Vector2(0.18, 0.22),
      new THREE.Vector2(0.16, 0.40), new THREE.Vector2(0.08, 0.52), new THREE.Vector2(0.12, 0.58),
    ];
    const bowlProf = [
      new THREE.Vector2(0.14, 0.0), new THREE.Vector2(0.24, 0.14), new THREE.Vector2(0.22, 0.22),
    ];

    // Varied, asymmetric organic curation across the 3 lowered tiers (ZERO sail clipping!)
    const curatedItems = [
      // Front low bench (y=0.55, z=0.72) — wide herb bowls, wicker baskets & tall flanking amphora
      { x: -1.32, y: 0.55, z: 0.72, kind: 'painted', sc: 0.96, bloom: 'lav' },
      { x: -0.68, y: 0.55, z: 0.74, kind: 'basket',  sc: 0.98, bloom: 'rose' },
      { x:  0.04, y: 0.55, z: 0.70, kind: 'bowl',    sc: 1.12, bloom: 'lav' },
      { x:  0.76, y: 0.55, z: 0.74, kind: 'basket',  sc: 0.92, bloom: 'saf' },
      { x:  1.34, y: 0.55, z: 0.70, kind: 'bowl',    sc: 1.00, bloom: 'rose' },
      // Mid bench (y=0.91, z=0.10) — mixed painted Attic vases & herb bowls
      { x: -1.24, y: 0.91, z: 0.12, kind: 'bowl',    sc: 1.08, bloom: 'rose' },
      { x: -0.46, y: 0.91, z: 0.08, kind: 'painted', sc: 0.88, bloom: 'lav' },
      { x:  0.32, y: 0.91, z: 0.12, kind: 'basket',  sc: 1.02, bloom: 'lav' },
      { x:  1.12, y: 0.91, z: 0.10, kind: 'painted', sc: 0.94, bloom: 'saf' },
      // Top rear bench (y=1.23, z=-0.50) — sculptural Attic amphorae & lush rosemary/lavender planters
      { x: -1.16, y: 1.23, z: -0.48, kind: 'painted', sc: 0.98, bloom: 'lav' },
      { x: -0.32, y: 1.23, z: -0.52, kind: 'bowl',    sc: 1.12, bloom: 'rose' },
      { x:  0.52, y: 1.23, z: -0.48, kind: 'painted', sc: 0.94, bloom: 'lav' },
      { x:  1.24, y: 1.23, z: -0.50, kind: 'bowl',    sc: 1.02, bloom: 'saf' },
    ];
    curatedItems.forEach((it, idx) => {
      const topH = it.kind === 'painted' ? 0.56 * it.sc : it.kind === 'basket' ? 0.28 * it.sc : 0.22 * it.sc;
      if (it.kind === 'painted') {
        paintedGeos.push(nonIdx(new THREE.LatheGeometry(amphProf, 10).scale(it.sc, it.sc, it.sc).translate(it.x, it.y, it.z)));
      } else if (it.kind === 'basket') {
        basketGeos.push(nonIdx(new THREE.CylinderGeometry(0.24 * it.sc, 0.18 * it.sc, 0.26 * it.sc, 9).translate(it.x, it.y + 0.13 * it.sc, it.z)));
      } else {
        potGeos.push(nonIdx(new THREE.LatheGeometry(bowlProf, 10).scale(it.sc, it.sc, it.sc).translate(it.x, it.y, it.z)));
      }
      // Lush feathery rosemary/olive foliage sprays
      for (let lf = 0; lf < 7; lf++) {
        const a = lf * 0.90 + idx * 1.1;
        const rad = 0.04 + (lf % 3) * 0.05;
        leafGeos.push(nonIdx(new THREE.TetrahedronGeometry(0.11, 0).scale(1.5, 0.36, 0.70).rotateY(a).rotateZ(0.38).translate(it.x + Math.cos(a) * rad, it.y + topH + 0.06 + (lf % 3) * 0.04, it.z + Math.sin(a) * rad)));
      }
      // Organic floral sprigs
      for (let bf = 0; bf < 7; bf++) {
        const a = bf * 0.92 + idx * 0.7;
        const rad = 0.03 + (bf % 3) * 0.045;
        const bloom = nonIdx(new THREE.DodecahedronGeometry(0.042 + (bf % 2) * 0.014, 0).scale(1.15, 0.85, 1.15).translate(it.x + Math.cos(a) * rad, it.y + topH + 0.14 + (bf % 3) * 0.04, it.z + Math.sin(a) * rad));
        if (it.bloom === 'lav') lavGeos.push(bloom);
        else if (it.bloom === 'rose') roseGeos.push(bloom);
        else safGeos.push(bloom);
      }
    });

    // Hanging braided laurel wreaths along front eave
    for (let w = 0; w < 4; w++) {
      const wx = -1.20 + w * 0.80;
      leafGeos.push(nonIdx(new THREE.TorusGeometry(0.20, 0.055, 6, 10).translate(wx, 2.34, 1.22)));
      const b = nonIdx(new THREE.DodecahedronGeometry(0.065, 0).translate(wx, 2.16, 1.26));
      if (w % 2 === 0) lavGeos.push(b); else safGeos.push(b);
    }

    const addPart = (geos, mat) => {
      if (!geos.length) return;
      const m = new THREE.Mesh(mergeGeometries(geos, false), mat);
      m.castShadow = false; m.userData.castShadow = false; m.receiveShadow = true;
      fg.add(m);
    };
    addPart(potGeos, terracotta);
    addPart(paintedGeos, atticPotMat);
    addPart(basketGeos, wickerMat);
    addPart(leafGeos, shrubMat);
    addPart(roseGeos, roseMat);
    addPart(safGeos, saffronMat);
    addPart(lavGeos, lavMat);
    g.add(fg);
  }

  // ---- 2. LARGE SCULPTED CLASSICAL KRATER PLANTER URNS HOLDING LUSH FEATHERY OLIVE/LAUREL SHRUBS (V4 & V3!) ----
  // Smooth 24-segment Classical bell-krater silhouette with moulded foot & rolled lip (eliminates lumpy faceted pot in crop5!)
  const planterProfile = [
    new THREE.Vector2(0.00, 0.00), new THREE.Vector2(0.26, 0.00), new THREE.Vector2(0.28, 0.05),
    new THREE.Vector2(0.20, 0.11), new THREE.Vector2(0.17, 0.18), new THREE.Vector2(0.24, 0.25),
    new THREE.Vector2(0.35, 0.40), new THREE.Vector2(0.41, 0.56), new THREE.Vector2(0.40, 0.72),
    new THREE.Vector2(0.36, 0.82), new THREE.Vector2(0.43, 0.88), new THREE.Vector2(0.45, 0.92),
    new THREE.Vector2(0.40, 0.94), new THREE.Vector2(0.34, 0.90),
  ];
  const planterPotGeo = new THREE.LatheGeometry(planterProfile, 24);
  planterPotGeo.computeVertexNormals();
  const planterUrnMat = marbleMaterial({ variant: 'pentelic', tint: 0xd8c8ae, roughness: 0.62 });
  // Crisp multi-twigged feathery Mediterranean olive/laurel sprays (ZERO smooth broccoli blobs!)
  const shrubParts = [];
  const twigRnd = mulberry32(406412);
  for (let b = 0; b < 26; b++) {
    const a = (b / 26) * Math.PI * 2 + (twigRnd() - 0.5) * 0.4;
    const rad = 0.08 + twigRnd() * 0.36;
    const h = 0.96 + twigRnd() * 0.68;
    const leafCard = new THREE.TetrahedronGeometry(0.13 + twigRnd() * 0.06, 0);
    leafCard.scale(1.45, 0.42, 0.78);
    leafCard.rotateX((twigRnd() - 0.5) * 0.9);
    leafCard.rotateY(a);
    leafCard.rotateZ((twigRnd() - 0.5) * 0.8);
    leafCard.translate(Math.cos(a) * rad, h, Math.sin(a) * rad);
    shrubParts.push(nonIdx(leafCard));
  }
  const planterShrubGeo = mergeGeometries(shrubParts, false);
  const planterBlossomGeo = mergeGeometries([
    nonIdx(new THREE.DodecahedronGeometry(0.065, 0).translate(0.24, 1.32, 0.14)),
    nonIdx(new THREE.DodecahedronGeometry(0.060, 0).translate(-0.22, 1.38, -0.16)),
    nonIdx(new THREE.DodecahedronGeometry(0.065, 0).translate(0.08, 1.50, -0.18)),
    nonIdx(new THREE.DodecahedronGeometry(0.055, 0).translate(-0.12, 1.24, 0.22)),
  ], false);

  const planterSpots = [
    // Flanking Stoa of Zeus Eleutherios steps & wings (V4!)
    [-390.5, -497.5], [-390.5, -467.5], [-387.5, -482.5], [-389.0, -474.5], [-389.0, -490.5],
    // Flanking Royal Stoa portico (V4 right!)
    [-376.5, -514.5], [-376.5, -503.0],
    // Flanking Flower Stall & Stoa forecourt (cleanly clear of V4 camera at -348, -478!)
    [-364.5, -468.5], [-368.5, -473.5], [-372.0, -460.0],
    // V3 Agora central walkways & South Stoa / Bouleuterion terrace
    [-364, -442], [-348, -432], [-388, -412], [-392, -398], [-320, -352], [-302, -304],
  ];

  const pPotIM = new THREE.InstancedMesh(planterPotGeo, planterUrnMat, planterSpots.length);
  const pShrubIM = new THREE.InstancedMesh(planterShrubGeo, shrubMat, planterSpots.length);
  const pBloomIM = new THREE.InstancedMesh(planterBlossomGeo, roseMat, planterSpots.length);
  for (const im of [pPotIM, pShrubIM, pBloomIM]) {
    im.castShadow = false; im.userData.castShadow = false; im.receiveShadow = true;
  }
  planterSpots.forEach(([x, z], i) => {
    const sc = 0.92 + (i % 3) * 0.10;
    dummy.position.set(x, heightAt(x, z), z);
    dummy.rotation.set(0, i * 1.3, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    pPotIM.setMatrixAt(i, dummy.matrix);
    pShrubIM.setMatrixAt(i, dummy.matrix);
    pBloomIM.setMatrixAt(i, dummy.matrix);
  });
  pPotIM.instanceMatrix.needsUpdate = true;
  pShrubIM.instanceMatrix.needsUpdate = true;
  pBloomIM.instanceMatrix.needsUpdate = true;
  g.add(pPotIM, pShrubIM, pBloomIM);

  // ---- 3. TAVERN BENCHES, HANGING GRAPE CLUSTERS & WINE AMPHORAE UNDER AGORA PERGOLAS ----
  const tavBenchGeo = mergeGeometries([
    boxG(2.2, 0.10, 0.44, 0, 0.46, -0.78),
    boxG(2.2, 0.10, 0.44, 0, 0.46,  0.78),
    boxG(2.4, 0.12, 0.86, 0, 0.78,  0.0),
    boxG(0.14, 0.78, 0.72, -0.95, 0.39, 0),
    boxG(0.14, 0.78, 0.72,  0.95, 0.39, 0),
  ], false);
  const pergGrapeGeo = mergeGeometries([
    nonIdx(new THREE.ConeGeometry(0.14, 0.38, 6).rotateX(Math.PI).translate(-1.5, 3.02, -0.8)),
    nonIdx(new THREE.ConeGeometry(0.14, 0.38, 6).rotateX(Math.PI).translate( 0.0, 3.00,  0.7)),
    nonIdx(new THREE.ConeGeometry(0.14, 0.38, 6).rotateX(Math.PI).translate( 1.5, 3.04, -0.6)),
    nonIdx(new THREE.ConeGeometry(0.14, 0.38, 6).rotateX(Math.PI).translate(-0.8, 3.02,  0.9)),
    nonIdx(new THREE.ConeGeometry(0.14, 0.38, 6).rotateX(Math.PI).translate( 1.2, 3.00,  0.8)),
  ], false);
  const agoraPergs = [
    { x: -378, z: -454, ry: 0.18 },
    { x: -358, z: -504, ry: 0.35 },
    { x: -366, z: -432, ry: 0.12 },
    { x: -322, z: -348, ry: -0.20 },
    { x: -428, z: -332, ry: 0.72 },
  ];
  const tbIM = new THREE.InstancedMesh(tavBenchGeo, timber, agoraPergs.length);
  const pgIM = new THREE.InstancedMesh(pergGrapeGeo, grapeMat, agoraPergs.length);
  for (const im of [tbIM, pgIM]) {
    im.castShadow = false; im.userData.castShadow = false; im.receiveShadow = true;
  }
  agoraPergs.forEach((p, i) => {
    dummy.position.set(p.x, heightAt(p.x, p.z), p.z);
    dummy.rotation.set(0, p.ry, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    tbIM.setMatrixAt(i, dummy.matrix);
    pgIM.setMatrixAt(i, dummy.matrix);
    if (propPools) {
      const ax = p.x + 2.1, az = p.z + 1.2;
      propPools.barrels.push({ x: ax, y: heightAt(ax, az), z: az, ry: i * 1.1, targetH: 0.96 });
      const vx = p.x - 2.1, vz = p.z + 1.1;
      propPools.antiqueVases.push({ x: vx, y: heightAt(vx, vz), z: vz, ry: i * 0.7, targetH: 0.88 });
    }
  });
  tbIM.instanceMatrix.needsUpdate = true;
  pgIM.instanceMatrix.needsUpdate = true;
  g.add(tbIM, pgIM);

  return g;
}

/**
 * AC Odyssey Agora & Kerameikos Living Craft Props (`ac_tour_05.jpg`, `ac_landmarks_04.jpg`):
 * - Stacked plump burlap grain/flour sacks
 * - Weathered timber drying racks & stacked wooden crates
 * - Painted Attic red/black-figure pithoi & amphora clusters
 * - Carved marble water basins (louteria) on fluted pedestals
 * - Low dry-stone garden curbs edging Agora & Kerameikos beds
 * Strictly InstancedMeshes, castShadow = false & userData.castShadow = false, V4 Herm 100% clear!
 */
function buildAgoraCraftSacksBasinsAndCurbs() {
  const g = new THREE.Group();
  g.name = 'agora-craft-sacks-basins-curbs';

  const burlapMat = new THREE.MeshStandardNodeMaterial({ color: 0xcab998, roughness: 0.94, metalness: 0.0 });
  const timberMat = marbleMaterial({ variant: 'timber' });
  const marbleMat = marbleMaterial({ variant: 'pentelic', tint: 0xe2d5be });
  const curbStoneMat = marbleMaterial({ variant: 'poros', tint: 0xc0b096 });
  const waterMat = createFountainPoolMaterial();
  const atticPithosMat = createAtticPaintedPotteryMaterial({ style: 'red-figure', height: 1.05 });

  // 1. Stacked Burlap Grain/Flour Sacks (plump pillow-sack stack of 5 sacks like ac_tour_05.jpg!)
  const makeSack = (sx, sy, sz, ry = 0, rz = 0, sc = 1.0) => {
    const s = new THREE.SphereGeometry(0.36 * sc, 10, 7);
    s.scale(1.42, 0.56, 0.88);
    s.rotateZ(rz);
    s.rotateY(ry);
    s.translate(sx, sy, sz);
    return nonIdx(s);
  };
  const sackStackGeo = mergeGeometries([
    makeSack(-0.34, 0.18, 0.0, 0.12, 0.0, 1.05),
    makeSack( 0.36, 0.18, 0.08, -0.18, 0.0, 1.02),
    makeSack(-0.02, 0.18, 0.52, 0.06, 0.0, 0.96),
    makeSack(-0.18, 0.50, 0.16, -0.08, 0.04, 0.95),
    makeSack( 0.24, 0.50, 0.24, 0.22, -0.05, 0.92),
    makeSack( 0.02, 0.80, 0.20, 0.10, 0.02, 0.86),
  ], false);

  const sackSpots = [
    // V4 Agora midground (clear of camera -348,-478 & Herm!)
    { x: -362.5, z: -463.0, ry: 0.45 },
    { x: -371.0, z: -459.5, ry: 1.15 },
    { x: -361.5, z: -496.0, ry: -0.35 },
    { x: -378.5, z: -498.5, ry: 0.80 },
    // V3 Agora central market lanes
    { x: -350.0, z: -440.0, ry: 0.22 },
    { x: -335.0, z: -386.0, ry: 1.40 },
    { x: -318.0, z: -362.0, ry: -0.60 },
    // V6 Theatre Festival stalls
    { x: 78.5, z: 141.0, ry: 0.50 },
    { x: 114.0, z: 142.0, ry: -0.40 },
    // V9 Dipylon Gate & Kerameikos potter's yard (ac_tour_05.jpg!)
    { x: -688.0, z: -769.0, ry: 0.72 },
    { x: -741.5, z: -741.0, ry: 1.05 },
    { x: -674.0, z: -784.0, ry: 0.40 },
    { x: -720.0, z: -751.0, ry: -0.25 },
  ];

  // 2. Weathered Timber Drying Rack + Wooden Crates (ac_tour_05.jpg!)
  const rackGeo = mergeGeometries([
    // Slatted wooden drying/storage rack
    boxG(0.10, 1.92, 0.10, -0.88, 0.96, -0.32),
    boxG(0.10, 1.92, 0.10,  0.88, 0.96, -0.32),
    boxG(0.10, 1.92, 0.10, -0.88, 0.96,  0.32),
    boxG(0.10, 1.92, 0.10,  0.88, 0.96,  0.32),
    boxG(1.90, 0.08, 0.68,  0.0, 0.52, 0.0),
    boxG(1.90, 0.08, 0.68,  0.0, 1.16, 0.0),
    boxG(1.90, 0.08, 0.68,  0.0, 1.78, 0.0),
    // Stacked wooden crates beside rack
    boxG(0.76, 0.54, 0.58, 1.42, 0.27, 0.08, 0, 0.14),
    boxG(0.66, 0.46, 0.50, 1.40, 0.77, 0.06, 0, -0.10),
  ], false);

  const rackSpots = [
    { x: -369.5, z: -466.5, ry: 2.35 },
    { x: -380.0, z: -456.5, ry: 1.55 },
    { x: -367.5, z: -501.0, ry: 0.25 },
    { x: -695.0, z: -775.0, ry: 0.80 },
    { x: -749.0, z: -747.5, ry: 0.95 },
    { x: -727.5, z: -757.0, ry: 1.10 },
  ];

  // 3. Painted Attic Red/Black-Figure Pithoi & Amphora Ground Clusters (`ac_tour_05.jpg`, `ac_landmarks_04.jpg`!)
  const pithosProf = [
    new THREE.Vector2(0.18, 0.0), new THREE.Vector2(0.24, 0.14),
    new THREE.Vector2(0.42, 0.44), new THREE.Vector2(0.40, 0.72),
    new THREE.Vector2(0.24, 0.88), new THREE.Vector2(0.32, 0.98),
    new THREE.Vector2(0.26, 1.02),
  ];
  const p1 = nonIdx(new THREE.LatheGeometry(pithosProf, 12));
  const p2 = nonIdx(new THREE.LatheGeometry(pithosProf, 12).scale(0.76, 0.82, 0.76).translate(0.64, 0, 0.22));
  const p3 = nonIdx(new THREE.LatheGeometry(pithosProf, 12).scale(0.62, 0.68, 0.62).translate(-0.56, 0, 0.34));
  const pithosClusterGeo = mergeGeometries([p1, p2, p3], false);

  const pithosSpots = [
    { x: -364.0, z: -466.0, ry: 0.4 },
    { x: -372.5, z: -462.5, ry: 1.6 },
    { x: -367.0, z: -495.5, ry: -0.7 },
    { x: -386.5, z: -484.0, ry: 0.9 },
    { x: -352.0, z: -436.0, ry: 2.1 },
    { x: -690.0, z: -767.0, ry: 0.5 },
    { x: -744.0, z: -740.0, ry: 1.2 },
    { x: 84.0, z: 158.0, ry: 0.3 },
  ];

  // 4. Carved Marble Water Basins (Louteria) on Fluted Pedestals
  const louterionProf = [
    new THREE.Vector2(0.38, 0.0), new THREE.Vector2(0.36, 0.12),
    new THREE.Vector2(0.22, 0.20), new THREE.Vector2(0.18, 0.76),
    new THREE.Vector2(0.26, 0.84), new THREE.Vector2(0.62, 0.98),
    new THREE.Vector2(0.68, 1.12), new THREE.Vector2(0.62, 1.14),
    new THREE.Vector2(0.54, 1.00), new THREE.Vector2(0.0, 0.92),
  ];
  const basinGeo = nonIdx(new THREE.LatheGeometry(louterionProf, 16));
  const basinWaterGeo = nonIdx(new THREE.CircleGeometry(0.56, 16).rotateX(-Math.PI * 0.5).translate(0, 1.06, 0));

  const basinSpots = [
    // Stoa of Zeus & Royal Stoa sanctuary forecourt (V4!)
    { x: -385.5, z: -482.5 },
    { x: -374.0, z: -508.5 },
    // Agora Panathenaic Way & Fountain terrace (V3)
    { x: -358.0, z: -446.0 },
    { x: -326.0, z: -356.0 },
    // Dionysian Sanctuary (V6)
    { x: 96.0, z: 146.5 },
    // Dipylon Gate courtyard (V9)
    { x: -684.0, z: -782.0 },
  ];

  // 5. Low Dry-Stone Garden Curbs edging Agora & Kerameikos beds
  const curbGeo = mergeGeometries([
    boxG(3.6, 0.32, 0.42, 0, 0.16, 0),
    boxG(3.72, 0.10, 0.50, 0, 0.34, 0),
  ], false);
  const curbSpots = [
    { x: -389.5, z: -492.0, ry: Math.PI * 0.5 },
    { x: -389.5, z: -473.0, ry: Math.PI * 0.5 },
    { x: -376.0, z: -508.5, ry: Math.PI * 0.5 },
    { x: -698.0, z: -762.0, ry: 0.78 },
    { x: -738.0, z: -748.0, ry: 0.85 },
  ];

  const dummy = new THREE.Object3D();
  const spawnIM = (geo, mat, list, name, yOff = 0) => {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    im.name = name;
    im.castShadow = false;
    im.userData.castShadow = false;
    im.receiveShadow = true;
    list.forEach((p, i) => {
      dummy.position.set(p.x, heightAt(p.x, p.z) + yOff, p.z);
      dummy.rotation.set(0, p.ry || 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    });
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
    g.add(im);
  };

  spawnIM(sackStackGeo, burlapMat, sackSpots, 'agora:burlap-grain-sacks', -0.02);
  spawnIM(rackGeo, timberMat, rackSpots, 'agora:timber-drying-racks', -0.02);
  spawnIM(pithosClusterGeo, atticPithosMat, pithosSpots, 'agora:painted-attic-pithoi', -0.02);
  spawnIM(basinGeo, marbleMat, basinSpots, 'agora:marble-louteria-basins', -0.02);
  spawnIM(basinWaterGeo, waterMat, basinSpots, 'agora:marble-louteria-water', -0.02);
  spawnIM(curbGeo, curbStoneMat, curbSpots, 'agora:dry-stone-garden-curbs', -0.04);

  return g;
}

export function buildAthensLivingProps() {
  const root = new THREE.Group();
  root.name = 'athens-406bce-living-props';
  const propPools = {
    tables: [],
    tables2: [],
    barrels: [],
    barrels2: [],
    antiqueVases: [],
    smallVases: [],
    ceramicVase2: [],
    ceramicVase3: [],
    ceramicVase4: [],
    ceramicPot: [],
    jugs: [],
    brassPots: [],
    brassVases: [],
    cheeseBoxes: [],
    chairs: [],
  };
  root.add(buildAgoraMarketStalls(propPools));
  root.add(buildGateStablesAndCarts(propPools));
  root.add(buildVotivesHermsAndAltars());
  root.add(buildWeatheredPavingAndPebbles());
  root.add(buildUrbanCivicProps());
  root.add(buildAgoraPlazaEdgeAndSanctuaryProps(propPools));
  root.add(buildIconicCivicAndSacredLandmarks());
  root.add(buildDionysianSanctuaryOverhaul(propPools));
  root.add(buildKerameikosGardensVineyardsAndKilns(propPools));
  root.add(buildAgoraLushFlowerStallAndPlanters(propPools));
  root.add(buildAgoraCraftSacksBasinsAndCurbs());

  // Spawn ALL 15 real 100% CC0 Poly Haven 3D Props (WebGPU InstancedMeshes, awaited via waitForPropModels() with zero 404s!)
  const oakBarrelMat = createOakBarrelMaterial();
  const atticRedFigureMat = createAtticPaintedPotteryMaterial({ style: 'red-figure', height: 0.82 });
  const atticBlackFigureMat = createAtticPaintedPotteryMaterial({ style: 'black-figure', height: 0.78 });
  const brassVesselMat = bronzeMaterial();

  // Merchant tables, stools & wooden crates/casks
  spawnPolyHavenProp(root, '/external_assets/pbr/models/props/WoodenTable_01.glb', 'polyhaven-wooden-tables', propPools.tables, { castShadow: false, roughness: 0.84 });
  spawnPolyHavenProp(root, '/external_assets/pbr/models/props/WoodenTable_02.glb', 'polyhaven-wooden-tables-02', propPools.tables2, { castShadow: false, roughness: 0.84 });
  spawnPolyHavenProp(root, '/external_assets/pbr/models/props/WoodenChair_01.glb', 'polyhaven-wooden-chairs', propPools.chairs, { castShadow: false, roughness: 0.85 });
  spawnPolyHavenProp(root, '/external_assets/pbr/models/props/CheeseBox_01.glb', 'polyhaven-cheese-boxes', propPools.cheeseBoxes, { castShadow: false, roughness: 0.86 });
  spawnPolyHavenProp(root, '/external_assets/pbr/models/props/Barrel_01.glb', 'polyhaven-wine-barrels', propPools.barrels, { castShadow: false, overrideMaterial: oakBarrelMat });
  spawnPolyHavenProp(root, '/external_assets/pbr/models/props/Barrel_02.glb', 'polyhaven-wine-barrels-02', propPools.barrels2, { castShadow: false, overrideMaterial: oakBarrelMat });

  // Varied Attic Pottery silhouettes (hero vases with custom TSL Attic red-figure & black-figure painted terracotta bands!)
  spawnPolyHavenProp(root, '/external_assets/pbr/models/props/antique_ceramic_vase_01.glb', 'polyhaven-antique-vases', propPools.antiqueVases, { castShadow: false, overrideMaterial: atticRedFigureMat });
  spawnPolyHavenProp(root, '/external_assets/pbr/models/props/ceramic_vase_01.glb', 'polyhaven-ceramic-vases', propPools.smallVases, { castShadow: false, tint: 0xe2bea0, roughness: 0.68 });
  spawnPolyHavenProp(root, '/external_assets/pbr/models/props/ceramic_vase_02.glb', 'polyhaven-ceramic-vases-02', propPools.ceramicVase2, { castShadow: false, overrideMaterial: atticBlackFigureMat });
  spawnPolyHavenProp(root, '/external_assets/pbr/models/props/ceramic_vase_03.glb', 'polyhaven-ceramic-vases-03', propPools.ceramicVase3, { castShadow: false, overrideMaterial: atticRedFigureMat });
  spawnPolyHavenProp(root, '/external_assets/pbr/models/props/ceramic_vase_04.glb', 'polyhaven-ceramic-vases-04', propPools.ceramicVase4, { castShadow: false, tint: 0xd9a884, roughness: 0.66 });
  spawnPolyHavenProp(root, '/external_assets/pbr/models/props/ceramic_pot.glb', 'polyhaven-ceramic-pots', propPools.ceramicPot, { castShadow: false, tint: 0xcf9b78, roughness: 0.72 });
  spawnPolyHavenProp(root, '/external_assets/pbr/models/props/jug_01.glb', 'polyhaven-terracotta-jugs', propPools.jugs, { castShadow: false, tint: 0xd8a682, roughness: 0.65 });

  // Gleaming hammered bronze/brass vessels
  spawnPolyHavenProp(root, '/external_assets/pbr/models/props/brass_pot_01.glb', 'polyhaven-brass-pots', propPools.brassPots, { castShadow: false, overrideMaterial: brassVesselMat });
  spawnPolyHavenProp(root, '/external_assets/pbr/models/props/brass_vase_01.glb', 'polyhaven-brass-vases', propPools.brassVases, { castShadow: false, overrideMaterial: brassVesselMat });

  // Lock userData.castShadow = false on all non-shadow-casting props so addWorld() never re-enables shadows on small clutter!
  root.traverse((o) => {
    if (o.isMesh && !o.castShadow) o.userData.castShadow = false;
  });

  return root;
}
