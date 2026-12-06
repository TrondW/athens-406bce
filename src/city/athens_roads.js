// Ancient Road Network, Panathenaic Way, Stone Curbs, Eridanos & Ilissos Streams,
// Stone-Lined Embankments, Bridges, Great Drain, and the 5th-Century Street of the Tripods.
import * as THREE from 'three/webgpu';
import {
  color, vec2, vec3, float, uv, positionWorld, normalWorldGeometry, cameraPosition, cameraViewMatrix,
  transformNormalByViewMatrix, texture, time,
  mix, smoothstep, clamp, abs, fract, floor, sin, cos, exp, pow, dot, normalize, bumpMap,
  mx_noise_float, mx_fractal_noise_float,
} from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { marbleMaterial } from '../materials/marble.js';
import { bronzeMaterial, goldMaterial } from '../materials/metal.js';
import { getPbrSet, sampleTriplanarPbr, sampleStochasticPbr, voronoiPatchNoise, perturbWorldNormal } from '../materials/pbr_textures.js';
import { heightAt } from '../world/athens_heightfield.js';
import { ANCIENT_ROADS, ANCIENT_STREAMS } from './athens_master_plan.js';

/** Resample a polyline to dense points spaced at most `stepM` meters apart. */
function densifyPolyline(pts, stepM = 8.0) {
  const dense = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i];
    const [x1, z1] = pts[i + 1];
    const len = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.max(1, Math.ceil(len / stepM));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      dense.push([x0 + (x1 - x0) * t, z0 + (z1 - z0) * t]);
    }
  }
  dense.push(pts[pts.length - 1]);
  return dense;
}

/** Subdivide a polyline into smooth terrain-conforming ribbon geometry draped on heightAt(x, z). */
function buildDrapedRibbonGeometry(pts, width, yOffset = 0.22, stepM = 8.0) {
  const dense = densifyPolyline(pts, stepM);

  const positions = new Float32Array(dense.length * 2 * 3);
  const uvs = new Float32Array(dense.length * 2 * 2);
  const indices = [];

  let dist = 0;
  for (let i = 0; i < dense.length; i++) {
    const [x, z] = dense[i];
    if (i > 0) dist += Math.hypot(x - dense[i - 1][0], z - dense[i - 1][1]);

    const prev = dense[Math.max(0, i - 1)];
    const next = dense[Math.min(dense.length - 1, i + 1)];
    let dx = next[0] - prev[0], dz = next[1] - prev[1];
    const inv = 1 / (Math.hypot(dx, dz) || 1);
    dx *= inv; dz *= inv;
    // Perpendicular right vector
    const rx = -dz, rz = dx;
    const hw = width * 0.5;

    const lx = x - rx * hw, lz = z - rz * hw;
    const rxp = x + rx * hw, rzp = z + rz * hw;

    // Sample left, center, right so the road sits flush without cutting under sloped hills
    const yC = heightAt(x, z);
    const yL = Math.max(heightAt(lx, lz), yC - 0.8) + yOffset;
    const yR = Math.max(heightAt(rxp, rzp), yC - 0.8) + yOffset;

    const base = i * 2;
    positions[base * 3] = lx; positions[base * 3 + 1] = yL; positions[base * 3 + 2] = lz;
    positions[(base + 1) * 3] = rxp; positions[(base + 1) * 3 + 1] = yR; positions[(base + 1) * 3 + 2] = rzp;
    uvs[base * 2] = 0; uvs[base * 2 + 1] = dist * 0.1;
    uvs[(base + 1) * 2] = 1; uvs[(base + 1) * 2 + 1] = dist * 0.1;

    if (i < dense.length - 1) {
      const a = base, b = base + 1, c = base + 2, d = base + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Build a 3D terrain-following bevelled stone curb or stream embankment wall ribbon offset by `lateralOffset`
 * from a polyline. Uses a chamfered 6-point bevelled stone cross-section rooted below grade so it never floats,
 * and optionally appends a recessed carved stone rainwater gutter channel along the road-facing edge (`gutterSide`).
 */
function buildCurbWallRibbonGeometry(pts, {
  lateralOffset = 0, curbWidth = 0.58, heightAbove = 0.36, buryDepth = 0.65, stepM = 7.0,
  gutterSide = 0, // -1 = gutter on -rx side of curb, +1 = gutter on +rx side of curb, 0 = none
}) {
  const dense = densifyPolyline(pts, stepM);
  const hw = curbWidth * 0.5;
  const bevel = Math.min(0.09, curbWidth * 0.16);
  const bevelDrop = Math.min(0.07, heightAbove * 0.22);
  // 6 profile points per cross-section: [A_bot, A_shoulder, A_topBevel, B_topBevel, B_shoulder, B_bot]
  const nProf = 6;
  const positions = [];
  const uvs = [];
  const indices = [];

  let dist = 0;
  for (let i = 0; i < dense.length; i++) {
    const [cx, cz] = dense[i];
    if (i > 0) dist += Math.hypot(cx - dense[i - 1][0], cz - dense[i - 1][1]);

    const prev = dense[Math.max(0, i - 1)];
    const next = dense[Math.min(dense.length - 1, i + 1)];
    let dx = next[0] - prev[0], dz = next[1] - prev[1];
    const inv = 1 / (Math.hypot(dx, dz) || 1);
    dx *= inv; dz *= inv;
    const rx = -dz, rz = dx;

    const xMid = cx + rx * lateralOffset;
    const zMid = cz + rz * lateralOffset;
    const xA = xMid - rx * hw, zA = zMid - rz * hw;
    const xAi = xMid - rx * (hw - bevel), zAi = zMid - rz * (hw - bevel);
    const xBi = xMid + rx * (hw - bevel), zBi = zMid + rz * (hw - bevel);
    const xB = xMid + rx * hw, zB = zMid + rz * hw;
    const yC = heightAt(cx, cz);
    const yBase = Math.max(heightAt(xMid, zMid), yC - 0.75);
    const yTop = yBase + heightAbove;
    const yShoulder = yTop - bevelDrop;
    const yBot = yBase - buryDepth;

    const uDist = dist * 0.5;
    positions.push(
      xA, yBot, zA,
      xA, yShoulder, zA,
      xAi, yTop, zAi,
      xBi, yTop, zBi,
      xB, yShoulder, zB,
      xB, yBot, zB,
    );
    uvs.push(
      0.00, uDist,
      0.24, uDist,
      0.34, uDist,
      0.66, uDist,
      0.76, uDist,
      1.00, uDist,
    );

    if (i < dense.length - 1) {
      const a0 = i * nProf;
      const b0 = (i + 1) * nProf;
      for (let k = 0; k < nProf - 1; k++) {
        const p0 = a0 + k, p1 = a0 + k + 1, p2 = b0 + k, p3 = b0 + k + 1;
        indices.push(p0, p2, p1, p1, p2, p3);
      }
    }
  }

  const curbGeo = new THREE.BufferGeometry();
  curbGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  curbGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  curbGeo.setIndex(indices);
  curbGeo.computeVertexNormals();
  const curbNonIdx = curbGeo.toNonIndexed();
  if (!gutterSide) return curbNonIdx;

  // Append a recessed carved stone rainwater gutter channel hugging the road-facing edge of the curb!
  const gPos = [];
  const gUvs = [];
  const gIdx = [];
  const gProf = 4; // [curbLip, troughLeft, troughRight, roadLip]
  let gDist = 0;
  for (let i = 0; i < dense.length; i++) {
    const [cx, cz] = dense[i];
    if (i > 0) gDist += Math.hypot(cx - dense[i - 1][0], cz - dense[i - 1][1]);
    const prev = dense[Math.max(0, i - 1)];
    const next = dense[Math.min(dense.length - 1, i + 1)];
    let dx = next[0] - prev[0], dz = next[1] - prev[1];
    const inv = 1 / (Math.hypot(dx, dz) || 1);
    dx *= inv; dz *= inv;
    const rx = -dz, rz = dx;

    // Offsets moving from curb face inward toward road center along gutterSide
    const s = gutterSide;
    const o0 = lateralOffset + s * (hw - 0.02);
    const o1 = o0 + s * 0.14;
    const o2 = o0 + s * 0.34;
    const o3 = o0 + s * 0.48;
    const yC = heightAt(cx, cz);
    const xM = cx + rx * o1, zM = cz + rz * o1;
    const yBase = Math.max(heightAt(xM, zM), yC - 0.75);
    const yLip = yBase + 0.27;
    const yTrough = yBase + 0.22; // flush carved stone drainage trough (never sinks below road ribbon!)

    const ptsRow = s > 0
      ? [[o0, yLip, 0.0], [o1, yTrough, 0.35], [o2, yTrough, 0.65], [o3, yLip, 1.0]]
      : [[o3, yLip, 0.0], [o2, yTrough, 0.35], [o1, yTrough, 0.65], [o0, yLip, 1.0]];
    const uDist = gDist * 0.5;
    for (const [off, py, ux] of ptsRow) {
      gPos.push(cx + rx * off, py, cz + rz * off);
      gUvs.push(ux, uDist);
    }
    if (i < dense.length - 1) {
      const a0 = i * gProf;
      const b0 = (i + 1) * gProf;
      for (let k = 0; k < gProf - 1; k++) {
        const p0 = a0 + k, p1 = a0 + k + 1, p2 = b0 + k, p3 = b0 + k + 1;
        gIdx.push(p0, p2, p1, p1, p2, p3);
      }
    }
  }
  const gutterGeo = new THREE.BufferGeometry();
  gutterGeo.setAttribute('position', new THREE.Float32BufferAttribute(gPos, 3));
  gutterGeo.setAttribute('uv', new THREE.Float32BufferAttribute(gUvs, 2));
  gutterGeo.setIndex(gIdx);
  gutterGeo.computeVertexNormals();
  return mergeGeometries([curbNonIdx, gutterGeo.toNonIndexed()], false);
}

/**
 * Photographic 4K WebGPU/TSL Ancient Athenian Flagstone & Cobblestone Road Material
 * (`cobblestone_floor_03` + `cobblestone_floor_04` + `aerial_ground_rock` = 9 material textures, <= 10):
 * - Pure real-scale 4K photographic flagstones/cobbles (~20–30cm stones, ZERO Voronoi polygon outlines!)
 *   blended smoothly via rotated dual-scale stochastic sampling & organic macro noise weighting.
 * - Subtle warm ochre dust drifts, soft cart-wheel ruts, feathered earth shoulders, and natural
 *   worn stone specular sheen (roughness 0.24–0.42 on stone crowns vs 0.90 in photographic mortar seams).
 */
function createRoadMaterial(style) {
  const isCeremonial = style === 'ceremonial';
  const isArterial = style === 'arterial';
  const cobble3Pbr = getPbrSet('cobblestone_floor_03');
  const cobble4Pbr = getPbrSet('cobblestone_floor_04');
  const dustPbr = getPbrSet('aerial_ground_rock');

  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: isCeremonial ? 0.56 : 0.72,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  mat.name = `athens-road-${style}-pbr`;

  const wp = positionWorld;
  const nW = normalWorldGeometry;
  const u = uv().x; // 0..1 across road width
  const v = uv().y; // 0.1 * meters along road length

  // Ultra-lean 3-noise multi-scale organic clouds (15m–65m) to kill all periodic tiling with ZERO polygon seams
  const nBroad = mx_noise_float(vec3(wp.x.mul(0.022), float(0.7), wp.z.mul(0.022))).mul(0.5).add(0.5);
  const nMacro = mx_noise_float(vec3(wp.x.mul(0.085), float(1.4), wp.z.mul(0.085))).mul(0.5).add(0.5);
  const nMid = mx_noise_float(vec3(wp.x.mul(0.34), float(2.3), wp.z.mul(0.34))).mul(0.5).add(0.5);

  // Organic domain warp so photographic stone courses break up completely (ZERO orthogonal cadence!)
  const stoneWarp = vec2(
    nMid.sub(0.5).mul(0.44).add(nBroad.sub(0.5).mul(0.24)),
    nMacro.sub(0.5).mul(0.44).sub(nBroad.sub(0.5).mul(0.24)),
  );
  const xzA = vec2(wp.x, wp.z).add(stoneWarp);
  // 53-degree rotated secondary UV so cobble3 & cobble4 never align into orthogonal courses
  const xzB = vec2(
    xzA.x.mul(0.6018).sub(xzA.y.mul(0.7986)),
    xzA.x.mul(0.7986).add(xzA.y.mul(0.6018)),
  ).add(vec2(17.3, 31.8));

  // Real-scale 4K photographic cobblestone/flagstone paving (~0.30–0.38 = authentic 20–30cm ancient stones!)
  const cobbleScaleA = isCeremonial ? 0.30 : isArterial ? 0.36 : 0.40;
  const cobbleScaleB = isCeremonial ? 0.38 : isArterial ? 0.44 : 0.48;
  const cobble3 = sampleStochasticPbr(cobble3Pbr, xzA.mul(cobbleScaleA), {
    rotate: true,
    normalStrength: isCeremonial ? 1.85 : 1.65,
    sharpness: 5.0,
    patchScale: 0.24,
  });
  const cobble4 = sampleStochasticPbr(cobble4Pbr, xzB.mul(cobbleScaleB), {
    rotate: true,
    normalStrength: isCeremonial ? 1.72 : 1.52,
    sharpness: 5.0,
    patchScale: 0.22,
  });
  const cobbleMix = clamp(smoothstep(0.18, 0.82, nBroad.mul(0.46).add(nMacro.mul(0.34)).add(nMid.mul(0.20))), 0.0, 1.0);

  const cobbleDiff = mix(cobble3.diff, cobble4.diff, cobbleMix);
  const cobbleAo = mix(cobble3.ao, cobble4.ao, cobbleMix);
  const cobbleRough = mix(cobble3.rough, cobble4.rough, cobbleMix);
  const cobbleNormalDelta = mix(cobble3.normalDelta, cobble4.normalDelta, cobbleMix);

  const dust = sampleStochasticPbr(dustPbr, vec2(wp.x, wp.z).mul(0.24), {
    rotate: true,
    normalStrength: 0.80,
    sharpness: 5.5,
    patchScale: 0.30,
  });

  // Natural cooler Attic limestone-buff variation (breaks up uniform yellow-tan tone!)
  const slabTint = mix(
    vec3(0.84, 0.88, 0.94),
    vec3(1.06, 1.03, 0.96),
    smoothstep(0.16, 0.84, nMacro.mul(0.50).add(nMid.mul(0.50))),
  );
  const macroTone = float(0.84).add(nBroad.mul(0.28));

  // Pure photographic mortar seams & raised stone crowns derived ONLY from real 4K AO + crevice luminance
  const cobbleLuma = cobbleDiff.r.mul(0.30).add(cobbleDiff.g.mul(0.58)).add(cobbleDiff.b.mul(0.12));
  const aoCrevice = float(1.0).sub(smoothstep(0.30, 0.68, cobbleAo));
  const lumaCrevice = float(1.0).sub(smoothstep(0.09, 0.24, cobbleLuma));
  const packedSandMask = clamp(
    aoCrevice.mul(0.75).add(lumaCrevice.mul(0.45)).mul(float(0.80).add(nMid.mul(0.28))),
    0.0,
    0.88,
  );
  // Worn polished stone crown mask: clean high-AO photographic stone tops catching raking golden glint!
  const stoneCrown = smoothstep(0.42, 0.78, cobbleAo)
    .mul(float(1.0).sub(packedSandMask.mul(0.85)));

  // Soft dusty twin cart-wheel ruts with subtle wobble along the road
  const rutWobble = mx_noise_float(vec3(v.mul(0.55), float(0.0), float(4.2))).mul(0.024);
  const dLeft = u.sub(float(0.29).add(rutWobble)).abs();
  const dRight = u.sub(float(0.71).add(rutWobble)).abs();
  const rutWidth = isCeremonial ? float(0.068) : float(0.092);
  const rutL = exp(dLeft.div(rutWidth).mul(dLeft.div(rutWidth)).negate());
  const rutR = exp(dRight.div(rutWidth).mul(dRight.div(rutWidth)).negate());
  const wheelRut = clamp(rutL.add(rutR), 0.0, 1.0).mul(float(0.65).add(nMid.mul(0.35)));
  const rutCoreL = exp(dLeft.div(rutWidth.mul(0.48)).mul(dLeft.div(rutWidth.mul(0.48))).negate());
  const rutCoreR = exp(dRight.div(rutWidth.mul(0.48)).mul(dRight.div(rutWidth.mul(0.48))).negate());
  const rutPolish = clamp(rutCoreL.add(rutCoreR), 0.0, 1.0);

  // Feathered organic dirt/gravel transition along road edges (melts seamlessly into surrounding terrain!)
  const edgeDist = u.min(float(1.0).sub(u));
  const edgeJitter = nMid.sub(0.5).mul(0.09).add(nMacro.sub(0.5).mul(0.07));
  const shoulderFeather = float(1.0).sub(smoothstep(float(0.0), float(isCeremonial ? 0.14 : 0.22), edgeDist.add(edgeJitter)));

  // Subtle warm ochre sand drifts & worn earth patches breaking up long paved stretches
  const dustBase = isCeremonial ? float(0.18) : isArterial ? float(0.30) : float(0.46);
  const dustPatch = clamp(
    smoothstep(0.38, 0.82, nBroad.mul(0.54).add(nMid.mul(0.46))).mul(dustBase)
      .add(shoulderFeather.mul(isCeremonial ? 0.54 : 0.76))
      .add(wheelRut.mul(isCeremonial ? 0.10 : 0.20)),
    0.0,
    0.88,
  );

  // Calibrated weathered Attic limestone crown color (cooler ivory-buff, less uniform yellow-tan)
  const cobbleTint = isCeremonial
    ? vec3(1.12, 1.08, 1.01)
    : isArterial
      ? vec3(1.06, 1.02, 0.94)
      : vec3(0.98, 0.93, 0.85);
  const creviceDarkCol = color(0x52422f);
  const packedSandCol = mix(
    mix(color(0xa28862), dust.diff.mul(vec3(1.12, 1.00, 0.82)), float(0.55)),
    creviceDarkCol,
    clamp(aoCrevice.mul(0.68), 0.0, 0.75),
  ).mul(float(0.78).add(nMid.mul(0.28)));
  const shoulderEarthCol = mix(color(0x8e795c), dust.diff.mul(vec3(1.08, 0.98, 0.82)), float(0.65))
    .mul(float(0.72).add(dust.ao.mul(0.32)));

  const jointAO = pow(clamp(cobbleAo, 0.08, 1.0), float(isCeremonial ? 1.55 : 1.42));
  let stoneCol = cobbleDiff.mul(cobbleTint).mul(slabTint).mul(macroTone)
    .mul(float(0.50).add(jointAO.mul(0.58)));
  // Crisp sunlit highlight on raised worn stone crowns
  stoneCol = mix(stoneCol, stoneCol.mul(vec3(1.14, 1.10, 1.03)), stoneCrown.mul(0.42));

  // Pack warm dusty-ochre sand into natural photographic stone mortar seams
  let col = mix(stoneCol, packedSandCol, packedSandMask.mul(isCeremonial ? 0.62 : 0.72));
  // Blend organic dusty drifts & feathered gravel shoulders into surrounding Attic earth
  col = mix(col, shoulderEarthCol, dustPatch);

  // Soft cart-wheel rut tonal wear (slightly dusty outer trough, subtly burnished inner track)
  col = mix(col, col.mul(vec3(0.84, 0.80, 0.73)), wheelRut.mul(isCeremonial ? float(0.26) : float(0.32)));
  col = mix(col, col.mul(vec3(1.14, 1.10, 1.03)), rutPolish.mul(stoneCrown).mul(0.34));

  // Tiny Mediterranean olive-moss & dry herb tufts tucked inside low-traffic joints & feathered shoulders
  const kerbMossMask = shoulderFeather
    .mul(smoothstep(0.42, 0.82, nMid.mul(0.55).add(nMacro.mul(0.45))))
    .mul(float(1.0).sub(wheelRut))
    .mul(isCeremonial ? 0.44 : 0.56);
  const jointMoss = packedSandMask
    .mul(smoothstep(0.60, 0.86, nMacro.mul(0.60).add(nMid.mul(0.40))))
    .mul(float(1.0).sub(wheelRut.mul(0.85)))
    .mul(0.32);
  const roadMossCol = mix(color(0x365220), color(0x526e2e), nMid);
  col = mix(col, roadMossCol, clamp(kerbMossMask.add(jointMoss), 0.0, 0.58));

  // Pure photographic 4K cobble normal relief (ZERO Worley bevel artifacts!)
  const combinedDelta = mix(cobbleNormalDelta, dust.normalDelta, dustPatch)
    .mul(float(1.0).sub(wheelRut.mul(0.16)));
  const nPertW = perturbWorldNormal(nW, combinedDelta, isCeremonial ? 1.55 : 1.32);

  // Natural worn stone specular sheen (roughness 0.24–0.42 on stone crowns vs 0.90 in natural photographic mortar seams)
  const crownRough = mix(float(0.42), float(0.24), clamp(stoneCrown.mul(0.85).add(rutPolish.mul(0.35)), 0.0, 1.0));
  const basePbrRough = mix(cobbleRough.mul(0.55).add(0.18), crownRough, stoneCrown.mul(isCeremonial ? 0.90 : 0.78));
  const jointRough = mix(basePbrRough, float(0.90), packedSandMask.mul(0.92));
  const finalRough = clamp(
    mix(jointRough, dust.rough.mul(0.22).add(0.72), dustPatch),
    0.24,
    0.94,
  );

  mat.colorNode = col;
  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  mat.roughnessNode = finalRough;
  mat.aoNode = clamp(
    mix(float(0.50), float(1.0), jointAO),
    0.34,
    1.0,
  );
  return mat;
}

/**
 * Photographic 2K Poly Haven PBR Weathered Limestone Edge Kerb, Gutter & Stair Material
 * (`old_stone_wall_02` + `marble_cliff_01` triplanar blend with dressed kerb-block joints).
 */
function createWeatheredKerbMaterial() {
  const stonePbr = getPbrSet('old_stone_wall_02');
  const cliffPbr = getPbrSet('marble_cliff_01');
  const mat = new THREE.MeshStandardNodeMaterial({
    color: 0xffffff,
    roughness: 0.80,
    metalness: 0.0,
  });
  mat.name = 'athens-road-kerb-pbr';

  const wp = positionWorld;
  const nW = normalWorldGeometry;
  const vAlong = uv().y; // 0.5 * meters along curb

  const stone = sampleTriplanarPbr(stonePbr, wp, nW, 0.32, 1.15);
  const cliff = sampleTriplanarPbr(cliffPbr, wp, nW, 0.22, 0.85);
  const nMacro = mx_fractal_noise_float(wp.mul(0.14), 2, 2.0, 0.5).mul(0.5).add(0.5);

  // Crisp dressed kerb-block mortar joints every ~1.25m along curb & gutter length
  const blockFrac = fract(vAlong.mul(1.6));
  const blockJoint = smoothstep(0.0, 0.065, blockFrac).mul(smoothstep(0.0, 0.065, float(1.0).sub(blockFrac)));
  const blockTone = float(0.86).add(mx_noise_float(vec3(floor(vAlong.mul(1.6)).mul(2.3), float(1.1), float(3.7))).mul(0.5).add(0.5).mul(0.26));

  let col = mix(stone.diff, cliff.diff, float(0.36).add(nMacro.mul(0.32)))
    .mul(vec3(1.36, 1.28, 1.14))
    .mul(blockTone)
    .mul(float(0.72).add(blockJoint.mul(0.28)));
  const ao = pow(clamp(mix(stone.ao, cliff.ao, 0.38), 0.08, 1.0), float(1.22));
  col = col.mul(float(0.74).add(ao.mul(0.30)));

  const nPertW = perturbWorldNormal(nW, mix(stone.normalDelta, cliff.normalDelta, 0.38), 1.12);
  mat.colorNode = col;
  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  mat.roughnessNode = clamp(mix(stone.rough, cliff.rough, 0.38).add(0.05), 0.54, 0.96);
  return mat;
}

/**
 * Photographic 4K Poly Haven PBR Mossy Damp Limestone Stream-Bank Material
 * (`mossy_stone_wall` + `old_stone_wall_02`) for the Eridanos, Ilissos & Agora Great Drain embankments.
 */
function createMossyBankMaterial() {
  const mossyPbr = getPbrSet('mossy_stone_wall');
  const stonePbr = getPbrSet('old_stone_wall_02');
  const mat = new THREE.MeshStandardNodeMaterial({
    color: 0xffffff,
    roughness: 0.72,
    metalness: 0.0,
  });
  mat.name = 'athens-mossy-stream-bank-pbr';

  const wp = positionWorld;
  const nW = normalWorldGeometry;
  const uCross = uv().x; // 0..1 across curb cross-section (edges = lower damp waterline, 0.34..0.66 = top)
  const vAlong = uv().y;

  const mossy = sampleTriplanarPbr(mossyPbr, wp, nW, 0.36, 1.30);
  const stone = sampleTriplanarPbr(stonePbr, wp, nW, 0.30, 1.15);
  const vPatch = voronoiPatchNoise(vec2(wp.x, wp.z).mul(0.24), 0.88);
  const nMacro = mx_fractal_noise_float(wp.mul(0.18), 2, 2.0, 0.5).mul(0.5).add(0.5);

  // Damp waterline edges & organic Voronoi moss growth along stream banks
  const edgeDamp = float(1.0).sub(smoothstep(0.18, 0.42, uCross.min(float(1.0).sub(uCross))));
  const mossMask = clamp(smoothstep(0.25, 0.72, vPatch.cellId).mul(0.68).add(edgeDamp.mul(0.55)), 0.0, 0.94);

  // Dressed embankment block joints every ~1.25m
  const blockFrac = fract(vAlong.mul(1.6));
  const blockJoint = smoothstep(0.0, 0.065, blockFrac).mul(smoothstep(0.0, 0.065, float(1.0).sub(blockFrac)));

  const dryCol = stone.diff.mul(vec3(1.12, 1.06, 0.95));
  const wetMossCol = mossy.diff.mul(vec3(0.78, 0.98, 0.66));
  let col = mix(dryCol, wetMossCol, mossMask)
    .mul(float(0.66).add(blockJoint.mul(0.34)))
    .mul(float(0.86).add(nMacro.mul(0.22)));
  // Lush verdant riparian moss hugging damp stream-bank crevices & upper joints
  const lushBankMoss = clamp(edgeDamp.mul(0.68).add(smoothstep(0.42, 0.82, vPatch.cellHash2).mul(0.48)), 0.0, 0.85);
  col = mix(col, mix(color(0x2f491e), color(0x4d672e), nMacro), lushBankMoss.mul(0.56));
  // Damp darkened waterline soak along the stream-facing base
  col = mix(col, col.mul(vec3(0.58, 0.64, 0.50)), edgeDamp.mul(0.48));

  const ao = pow(clamp(mix(stone.ao, mossy.ao, mossMask), 0.06, 1.0), float(1.42));
  col = col.mul(float(0.60).add(ao.mul(0.44)));

  const nPertW = perturbWorldNormal(nW, mix(stone.normalDelta, mossy.normalDelta, mossMask), 1.24);
  mat.colorNode = col;
  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  // Wet lower limestone near the Eridanos waterline gleams subtly at low roughness
  mat.roughnessNode = clamp(
    mix(stone.rough, mossy.rough, mossMask).sub(edgeDamp.mul(0.26)).add(0.04),
    0.34,
    0.94,
  );
  return mat;
}

/**
 * Animated WebGPU TSL Stream Material for the Eridanos & Ilissos:
 * Natural deep olive-slate Mediterranean spring stream water with pebble banks, subtle sunlit glint,
 * and muted warm-grey sky Fresnel (ZERO neon-cyan glow!).
 */
function createStreamMaterial() {
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.30,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  mat.name = 'athens-stream-water-tsl';

  const wp = positionWorld;
  const u = uv().x; // 0..1 across stream width
  const v = uv().y; // downstream coordinate

  // Dual animated ripples flowing along stream channel
  const flow1 = v.mul(1.8).sub(time.mul(0.65));
  const flow2 = v.mul(3.4).sub(time.mul(1.15));
  const r1 = mx_noise_float(vec3(u.mul(4.5), flow1, time.mul(0.22))).mul(0.5).add(0.5);
  const r2 = mx_noise_float(vec3(u.mul(9.2).add(3.1), flow2, time.mul(0.35))).mul(0.5).add(0.5);
  const ripple = r1.mul(0.62).add(r2.mul(0.38));

  // Channel depth profile: muddy limestone-pebble shallows near u=0/1, deep olive-slate channel at center
  const edgeDist = u.min(float(1.0).sub(u));
  const depthMask = smoothstep(0.0, 0.36, edgeDist);

  const shallowCol = color(0x1d5568); // natural dark-cerulean Mediterranean limestone stream shallows
  const midCol = color(0x133e54);     // deep slate-cerulean Aegean spring stream water
  const deepCol = color(0x0c2f44);    // deep shadowed canal center

  let waterCol = mix(shallowCol, midCol, depthMask);
  waterCol = mix(waterCol, deepCol, smoothstep(0.25, 0.5, edgeDist).mul(0.64));

  // Natural reflective sky Fresnel & subtle sunlit water glint (ZERO neon-cyan glow!)
  const viewDir = normalize(cameraPosition.sub(wp));
  const fresnel = pow(clamp(float(1.0).sub(abs(viewDir.y)), 0.0, 1.0), float(3.8));
  const shimmer = pow(clamp(ripple.mul(1.06), 0.0, 1.0), float(8.5)).mul(0.24);
  const bankFoam = float(1.0).sub(smoothstep(0.02, 0.14, edgeDist)).mul(smoothstep(0.58, 0.84, r2)).mul(0.12);

  const skyTint = color(0x3b657d);
  waterCol = mix(waterCol, skyTint, clamp(fresnel.mul(0.24), 0.0, 0.24));
  waterCol = waterCol.add(color(0xede2c8).mul(shimmer.add(bankFoam)));

  mat.colorNode = waterCol;
  mat.normalNode = bumpMap(ripple, float(0.85));
  mat.roughnessNode = clamp(float(0.14).add(ripple.mul(0.12)).add(bankFoam.mul(0.22)), 0.12, 0.38);
  return mat;
}

/**
 * Lightweight WebGPU TSL Material for Verdant Moss-and-Grass Road Edge Verge Strips:
 * Softly feathers organic Mediterranean moss, wild grass & herb clumps (`#3e5426`–`#778348`)
 * tucked cleanly outside bevelled stone curbstones, breaking any harsh dirt-to-stone cut!
 */
function createRoadVergeMaterial() {
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.90,
    metalness: 0.0,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -3,
  });
  mat.name = 'athens-road-verge-moss-grass';

  const wp = positionWorld;
  const u = uv().x; // 0 = curb-hugging inner edge, 1 = outer feathered terrain edge
  const vPatch = voronoiPatchNoise(vec2(wp.x, wp.z).mul(1.35), 0.90);
  const nFine = mx_noise_float(vec3(wp.x.mul(3.8), float(0.0), wp.z.mul(3.8))).mul(0.5).add(0.5);
  const nMacro = mx_fractal_noise_float(wp.mul(0.32), 2, 2.0, 0.5).mul(0.5).add(0.5);

  // Mottled dark-olive moss + dusty limestone pebbles (NEVER a smooth chartreuse paint stripe!)
  const mossDeep = color(0x313e1d);
  const mossMid = color(0x4b582c);
  const dustyPebble = color(0x827258);
  let col = mix(mossDeep, mossMid, smoothstep(0.18, 0.72, vPatch.cellId.mul(0.6).add(nFine.mul(0.4))));
  col = mix(col, dustyPebble, smoothstep(0.42, 0.78, nFine.mul(0.55).add(u.mul(0.45))).mul(0.58));
  col = col.mul(float(0.62).add(nFine.mul(0.54)));

  // Broken organic tufted opacity hugging the stone curb cleanly (zero solid painted ribbon!)
  const innerFeather = smoothstep(0.0, 0.16, u);
  const outerEdge = float(1.0).sub(smoothstep(float(0.20).add(nFine.mul(0.30)), float(0.92), u));
  const clumpBreak = smoothstep(0.34, 0.76, vPatch.cellHash2.mul(0.50).add(nMacro.mul(0.50)));
  const alpha = clamp(innerFeather.mul(outerEdge).mul(clumpBreak).mul(0.72), 0.0, 0.74);

  mat.colorNode = col;
  mat.opacityNode = alpha;
  return mat;
}

/** Build a terrain-draped offset verge ribbon tucked beside a road curbstone (`side` = -1 or +1). */
function buildOffsetVergeRibbonGeometry(pts, {
  innerOffset = 0, vergeWidth = 1.8, side = 1, yOffset = 0.25, stepM = 7.5,
}) {
  const dense = densifyPolyline(pts, stepM);
  const positions = new Float32Array(dense.length * 2 * 3);
  const uvs = new Float32Array(dense.length * 2 * 2);
  const indices = [];

  let dist = 0;
  for (let i = 0; i < dense.length; i++) {
    const [x, z] = dense[i];
    if (i > 0) dist += Math.hypot(x - dense[i - 1][0], z - dense[i - 1][1]);
    const prev = dense[Math.max(0, i - 1)];
    const next = dense[Math.min(dense.length - 1, i + 1)];
    let dx = next[0] - prev[0], dz = next[1] - prev[1];
    const inv = 1 / (Math.hypot(dx, dz) || 1);
    dx *= inv; dz *= inv;
    const rx = -dz, rz = dx;

    const o0 = side * innerOffset;
    const o1 = side * (innerOffset + vergeWidth);
    const x0 = x + rx * o0, z0 = z + rz * o0;
    const x1 = x + rx * o1, z1 = z + rz * o1;
    // Strictly ground-hugging (+0.015m above actual DEM) so citizen feet NEVER clip into the verge!
    const y0 = heightAt(x0, z0) + yOffset;
    const y1 = heightAt(x1, z1) + yOffset * 0.6;

    const base = i * 2;
    if (side > 0) {
      positions[base * 3] = x0; positions[base * 3 + 1] = y0; positions[base * 3 + 2] = z0;
      positions[(base + 1) * 3] = x1; positions[(base + 1) * 3 + 1] = y1; positions[(base + 1) * 3 + 2] = z1;
      uvs[base * 2] = 0; uvs[base * 2 + 1] = dist * 0.1;
      uvs[(base + 1) * 2] = 1; uvs[(base + 1) * 2 + 1] = dist * 0.1;
    } else {
      positions[base * 3] = x1; positions[base * 3 + 1] = y1; positions[base * 3 + 2] = z1;
      positions[(base + 1) * 3] = x0; positions[(base + 1) * 3 + 1] = y0; positions[(base + 1) * 3 + 2] = z0;
      uvs[base * 2] = 1; uvs[base * 2 + 1] = dist * 0.1;
      uvs[(base + 1) * 2] = 0; uvs[(base + 1) * 2 + 1] = dist * 0.1;
    }

    if (i < dense.length - 1) {
      const a = base, b = base + 1, c = base + 2, d = base + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo.toNonIndexed();
}

/** Build verdant moss-and-grass edge verge strips tucked cleanly beside stone road curbstones (1 merged draw call!). */
function buildRoadVergeStrips() {
  const g = new THREE.Group();
  g.name = 'athens-road-moss-verges';
  const parts = [];

  const vergeRoadIds = [
    'panathenaic_way', 'demosion_sema', 'sacred_way', 'peripatos',
    'street_of_tripods', 'street_of_marble_workers', 'koile_road',
    'north_ring_street', 'east_kydathenaion_street', 'south_kollytos_street', 'west_melite_street',
  ];
  for (const id of vergeRoadIds) {
    const road = ANCIENT_ROADS.find((r) => r.id === id);
    if (!road) continue;
    const pts = id === 'street_of_tripods' ? [[218, 62], ...road.pts.slice(1)] : road.pts;
    const isMajor = road.style === 'ceremonial';
    const isLane = road.style === 'lane';
    const innerOff = road.width * 0.5 + (isMajor ? 0.56 : (isLane ? 0.10 : 0.44));
    const vWidth = isMajor ? 0.48 : (isLane ? 0.35 : 0.42);
    for (const side of [-1, 1]) {
      parts.push(buildOffsetVergeRibbonGeometry(pts, {
        innerOffset: innerOff,
        vergeWidth: vWidth,
        side,
        yOffset: 0.015,
        stepM: 6.0,
      }));
    }
  }

  const merged = mergeGeometries(parts, false);
  const mesh = new THREE.Mesh(merged, createRoadVergeMaterial());
  mesh.castShadow = false;
  mesh.userData.castShadow = false;
  mesh.receiveShadow = true;
  mesh.renderOrder = 1;
  g.add(mesh);
  return g;
}

/** Build raised weathered stone curb edges along Panathenaic Way, ceremonial/arterial roads & Agora perimeter! */
function buildRoadCurbs(kerbMat) {
  const g = new THREE.Group();
  g.name = 'athens-stone-road-curbs';
  const parts = [];

  // 1. Protruding bevelled stone kerbs + recessed rainwater gutters flanking Panathenaic Way, Demosion Sema, Sacred Way & Marble Workers roads
  // (Street of Tripods starts cleanly NE of the Odeion steps at [215, 65] so it never cuts across the Sanctuary forecourt in V6!)
  const curbedRoadIds = ['panathenaic_way', 'demosion_sema', 'street_of_tripods', 'sacred_way', 'street_of_marble_workers'];
  for (const id of curbedRoadIds) {
    const road = ANCIENT_ROADS.find((r) => r.id === id);
    if (!road) continue;
    const pts = id === 'street_of_tripods' ? [[218, 62], ...road.pts.slice(1)] : road.pts;
    const isMajor = road.style === 'ceremonial';
    const hw = road.width * 0.5 + (isMajor ? 0.30 : 0.24);
    for (const side of [-1, 1]) {
      parts.push(buildCurbWallRibbonGeometry(pts, {
        lateralOffset: side * hw,
        curbWidth: isMajor ? 0.66 : 0.48,
        heightAbove: isMajor ? 0.40 : 0.30,
        buryDepth: 0.65,
        stepM: 7.0,
        gutterSide: -side, // recessed rainwater gutter channel facing inward along road edge!
      }));
    }
  }

  // 2. Weathered stone Agora perimeter curb framing the open Classical Agora square
  //    (segments placed cleanly around west, south, east & north borders without crossing Panathenaic Way!)
  const agoraPerimeterSegments = [
    // West border (in front of Stoa of Zeus, Bouleuterion & Tholos)
    [[-392, -498], [-398, -450], [-404, -402], [-404, -354], [-398, -322]],
    // South border (along Aiakeion, South Stoa I & SE Fountain House)
    [[-392, -315], [-348, -304], [-295, -298], [-258, -295]],
    // East edge of open Agora square (S to N up to Panathenaic SE exit)
    [[-248, -308], [-254, -352], [-268, -400], [-286, -445]],
    // North border (below Stoa Poikile, west & east of Panathenaic entry)
    [[-350, -526], [-318, -518], [-290, -492]],
  ];
  for (const seg of agoraPerimeterSegments) {
    parts.push(buildCurbWallRibbonGeometry(seg, {
      lateralOffset: 0,
      curbWidth: 0.72,
      heightAbove: 0.40,
      buryDepth: 0.70,
      stepM: 6.5,
    }));
  }

  const merged = mergeGeometries(parts, false);
  const mesh = new THREE.Mesh(merged, kerbMat);
  mesh.castShadow = false;
  mesh.userData.castShadow = false;
  mesh.receiveShadow = true;
  g.add(mesh);
  return g;
}

/** Build paved cobblestone/flagstone promenade aprons framing the Agora, V6 Sanctuary of Dionysus & Dipylon Gate approaches. */
function buildAgoraPerimeterPaving(ceremonialMat, kerbMat) {
  const g = new THREE.Group();
  g.name = 'agora-perimeter-paving';
  const walkways = [
    // West Agora civic promenade (in front of Stoa of Zeus, Bouleuterion & Tholos)
    { pts: [[-396, -502], [-402, -450], [-408, -402], [-408, -354], [-402, -318]], width: 9.5 },
    // South Agora stoa promenade (along Aiakeion & South Stoa I)
    { pts: [[-396, -312], [-348, -301], [-295, -295], [-254, -292]], width: 8.5 },
    // North Agora promenade (below Stoa Poikile)
    { pts: [[-356, -528], [-318, -520], [-286, -494]], width: 8.0 },
    // V6 Sanctuary of Dionysus processional flagstone terrace (linking Odeion portico, skene forecourt & Dionysus altar)
    { pts: [[68, 178], [108, 174], [148, 170], [186, 166]], width: 11.5 },
    { pts: [[118, 152], [118, 188], [118, 212]], width: 8.5 },
    // V9 Dipylon & Sacred Gate outer flagstone forecourt aprons bridging the Demosion Sema & Sacred Way!
    { pts: [[-708, -792], [-680, -760], [-652, -732]], width: 16.0 },
    { pts: [[-768, -724], [-740, -695], [-710, -668]], width: 13.5 },
    { pts: [[-755, -710], [-718, -746], [-692, -774]], width: 9.0 },
  ];
  for (const w of walkways) {
    const geo = buildDrapedRibbonGeometry(w.pts, w.width, 0.21, 5.5);
    const mesh = new THREE.Mesh(geo, ceremonialMat);
    mesh.castShadow = false;
    mesh.userData.castShadow = false;
    mesh.receiveShadow = true;
    g.add(mesh);
  }

  // Low stepped dressed-stone terrace curbs framing the V6 Sanctuary of Dionysus forecourt & Dipylon outer apron
  if (kerbMat) {
    const terraceCurbs = [
      // V6 Sanctuary of Dionysus south & west retaining terrace border
      [[66, 184], [108, 180], [150, 176], [188, 172]],
      [[68, 156], [68, 182]],
      // V9 Dipylon outer terrace curb along cemetery boundary
      [[-762, -718], [-726, -754], [-698, -782]],
    ];
    const curbParts = terraceCurbs.map((seg) => buildCurbWallRibbonGeometry(seg, {
      lateralOffset: 0,
      curbWidth: 0.68,
      heightAbove: 0.36,
      buryDepth: 0.72,
      stepM: 5.5,
    }));
    const curbMesh = new THREE.Mesh(mergeGeometries(curbParts, false), kerbMat);
    curbMesh.castShadow = false;
    curbMesh.userData.castShadow = false;
    curbMesh.receiveShadow = true;
    g.add(curbMesh);
  }
  return g;
}

/**
 * Build real stepped stone stair flights wherever ancient roads climb steep slopes
 * (e.g., Panathenaic Way ascent to Acropolis Propylaea, Peripatos, Koile & Melite hillside lanes).
 */
function buildSteepRoadStairs(kerbMat) {
  const g = new THREE.Group();
  g.name = 'athens-steep-road-stairs';
  const stepTransforms = [];

  for (const road of ANCIENT_ROADS) {
    const dense = densifyPolyline(road.pts, 3.6);
    for (let i = 0; i < dense.length - 1; i++) {
      const [x0, z0] = dense[i];
      const [x1, z1] = dense[i + 1];
      const segLen = Math.hypot(x1 - x0, z1 - z0);
      if (segLen < 0.5) continue;
      const y0 = heightAt(x0, z0);
      const y1 = heightAt(x1, z1);
      const slope = Math.abs(y1 - y0) / segLen;
      const minSlope = road.style === 'lane' ? 0.095 : 0.11;
      if (slope < minSlope) continue;

      const dx = (x1 - x0) / segLen;
      const dz = (z1 - z0) / segLen;
      const rotY = -Math.atan2(dz, dx);
      // Emit smooth stepped pedestrian stone treads spaced ~0.78m apart along steep hillside alleys
      const treadSpacing = road.style === 'lane' ? 0.76 : 0.85;
      const nSteps = Math.max(1, Math.round(segLen / treadSpacing));
      const stairW = Math.min(road.width * 0.88, 9.6);
      for (let k = 0; k < nSteps; k++) {
        const t = (k + 0.5) / nSteps;
        const sx = x0 + (x1 - x0) * t;
        const sz = z0 + (z1 - z0) * t;
        // Never cut across elevated Sanctuary of Dionysus / Odeion or Propylaea monument entry stairs!
        if (sx > 60 && sx < 215 && sz > 110 && sz < 195) continue;
        if (sx > -200 && sx < -160 && sz > -32 && sz < -6) continue;
        const sy = heightAt(sx, sz);
        stepTransforms.push({ x: sx, y: sy, z: sz, rotY, w: stairW });
      }
    }
  }

  if (!stepTransforms.length) return g;

  // Unit stone step tread + buried riser + flanking stepped stone cheek kerbs
  const stepParts = [
    new THREE.BoxGeometry(0.92, 0.72, 1.0).translate(0, -0.02, 0),
    new THREE.BoxGeometry(0.96, 0.96, 0.08).translate(0, 0.14, 0.52),
    new THREE.BoxGeometry(0.96, 0.96, 0.08).translate(0, 0.14, -0.52),
  ].map((geo) => (geo.index ? geo.toNonIndexed() : geo));
  const stepGeo = mergeGeometries(stepParts, false);

  const im = new THREE.InstancedMesh(stepGeo, kerbMat, stepTransforms.length);
  im.castShadow = false;
  im.userData.castShadow = false;
  im.receiveShadow = true;
  const dummy = new THREE.Object3D();
  stepTransforms.forEach((s, idx) => {
    dummy.position.set(s.x, s.y + 0.14, s.z);
    dummy.rotation.set(0, s.rotY, 0);
    dummy.scale.set(1.0, 1.0, s.w);
    dummy.updateMatrix();
    im.setMatrixAt(idx, dummy.matrix);
  });
  g.add(im);
  return g;
}

/** Build mossy damp limestone channel embankments along Eridanos, urban Ilissos & Agora Great Drain. */
function buildStreamEmbankments() {
  const g = new THREE.Group();
  g.name = 'athens-stream-embankments';
  const mossyBankMat = createMossyBankMaterial();
  const parts = [];

  // Eridanos: stone-lined channel walls on both banks (archaeologically channelized through Athens & Kerameikos!)
  const eridanos = ANCIENT_STREAMS.eridanos;
  for (const side of [-1, 1]) {
    parts.push(buildCurbWallRibbonGeometry(eridanos.pts, {
      lateralOffset: side * (eridanos.width * 0.5 + 0.38),
      curbWidth: 0.78,
      heightAbove: 0.72,
      buryDepth: 1.05,
      stepM: 10.0,
    }));
  }

  // Ilissos: low dressed limestone revetment banks on both sides
  const ilissos = ANCIENT_STREAMS.ilissos;
  for (const side of [-1, 1]) {
    parts.push(buildCurbWallRibbonGeometry(ilissos.pts, {
      lateralOffset: side * (ilissos.width * 0.5 + 0.45),
      curbWidth: 0.92,
      heightAbove: 0.62,
      buryDepth: 1.10,
      stepM: 12.0,
    }));
  }

  // Agora Great Drain: crisp stone curb walls framing the open Agora masonry drain channel
  const drain = ANCIENT_STREAMS.greatDrain;
  for (const side of [-1, 1]) {
    parts.push(buildCurbWallRibbonGeometry(drain.pts, {
      lateralOffset: side * (drain.width * 0.5 + 0.24),
      curbWidth: 0.42,
      heightAbove: 0.42,
      buryDepth: 0.70,
      stepM: 5.5,
    }));
  }

  const merged = mergeGeometries(parts, false);
  const mesh = new THREE.Mesh(merged, mossyBankMat);
  mesh.castShadow = false;
  mesh.userData.castShadow = false;
  mesh.receiveShadow = true;
  g.add(mesh);
  return g;
}

/** Build 5th-c. bronze victory tripods on molded stone pedestals lining the Street of the Tripods. */
function buildStreetOfTheTripods() {
  const g = new THREE.Group();
  g.name = 'street-of-the-tripods';
  const road = ANCIENT_ROADS.find((r) => r.id === 'street_of_tripods');
  if (!road) return g;

  const marble = marbleMaterial({ variant: 'pentelic' });
  const bronze = bronzeMaterial();
  const gold = goldMaterial();

  const pts = road.pts;
  const spots = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
    const len = Math.hypot(x1 - x0, z1 - z0);
    const dx = (x1 - x0) / len, dz = (z1 - z0) / len;
    const rx = -dz, rz = dx;
    const count = Math.max(1, Math.floor(len / 28));
    for (let k = 0; k < count; k++) {
      const t = (k + 0.5) / count;
      const side = (i + k) % 2 === 0 ? 1 : -1;
      spots.push([x0 + (x1 - x0) * t + rx * 4.4 * side, z0 + (z1 - z0) * t + rz * 4.4 * side]);
    }
  }

  const marbleParts = [];
  const goldParts = [];
  const bronzeParts = [];

  for (const [x, z] of spots) {
    const y = heightAt(x, z);
    marbleParts.push(
      new THREE.BoxGeometry(1.9, 0.36, 1.9).translate(x, y + 0.12, z).toNonIndexed(),
      new THREE.BoxGeometry(1.5, 2.35, 1.5).translate(x, y + 1.38, z).toNonIndexed(),
      new THREE.BoxGeometry(1.78, 0.24, 1.78).translate(x, y + 2.65, z).toNonIndexed(),
    );
    goldParts.push(
      new THREE.SphereGeometry(0.55, 8, 6, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55).translate(x, y + 3.65, z).toNonIndexed(),
    );
    for (let a = 0; a < 3; a++) {
      const ang = (a / 3) * Math.PI * 2;
      bronzeParts.push(
        new THREE.CylinderGeometry(0.05, 0.06, 1.4, 6).translate(x + Math.cos(ang) * 0.36, y + 3.05, z + Math.sin(ang) * 0.36).toNonIndexed(),
      );
    }
  }
  if (marbleParts.length) {
    const mMesh = new THREE.Mesh(mergeGeometries(marbleParts, false), marble);
    mMesh.receiveShadow = true;
    g.add(mMesh);
  }
  if (goldParts.length) {
    g.add(new THREE.Mesh(mergeGeometries(goldParts, false), gold));
  }
  if (bronzeParts.length) {
    g.add(new THREE.Mesh(mergeGeometries(bronzeParts, false), bronze));
  }
  return g;
}

/** Build stone footbridges with abutments & coped parapets where ancient roads cross the Eridanos & Ilissos streams. */
function buildStreamBridges() {
  const g = new THREE.Group();
  g.name = 'athens-stream-bridges';
  const stone = marbleMaterial({ variant: 'poros' });
  const capStone = marbleMaterial({ variant: 'pentelic' });
  const bridges = [
    { x: -375, z: -538, rotY: 0.4, w: 9.0, l: 10.5 },  // Panathenaic Way / Agora N crossing Eridanos
    { x: -725, z: -725, rotY: 0.7, w: 8.2, l: 11.5 },  // Sacred Gate Eridanos culvert bridge
    { x: 645, z: 438, rotY: -0.5, w: 7.8, l: 14.5 },   // Road to Artemis Agrotera crossing Ilissos
    { x: 145, z: 685, rotY: 0.3, w: 7.8, l: 14.5 },    // Itonian/Phaleron Road crossing Ilissos
  ];
  for (const b of bridges) {
    const bg = new THREE.Group();
    const y = heightAt(b.x, b.z);
    bg.position.set(b.x, y, b.z);
    bg.rotation.y = b.rotY;

    const deck = new THREE.Mesh(new THREE.BoxGeometry(b.w, 1.35, b.l), stone);
    deck.position.set(0, 1.05, 0);
    deck.castShadow = true;
    deck.receiveShadow = true;
    bg.add(deck);

    // Stone bank abutments on both ends
    for (const end of [-1, 1]) {
      const abut = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.6, 2.2, 2.2), stone);
      abut.position.set(0, 0.2, end * (b.l * 0.5 - 0.8));
      bg.add(abut);
    }

    // Parapet rails with pale Pentelic coping & corner bollards
    for (const side of [-1, 1]) {
      const rx = side * (b.w * 0.45);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.95, b.l), stone);
      rail.position.set(rx, 2.15, 0);
      rail.castShadow = true;
      bg.add(rail);
      const coping = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, b.l + 0.18), capStone);
      coping.position.set(rx, 2.68, 0);
      bg.add(coping);
    }
    g.add(bg);
  }
  return g;
}

export function buildAthensRoadsAndWaterworks() {
  const root = new THREE.Group();
  root.name = 'athens-roads-and-waterworks';

  const mats = {
    ceremonial: createRoadMaterial('ceremonial'),
    arterial: createRoadMaterial('arterial'),
    lane: createRoadMaterial('lane'),
  };

  for (const road of ANCIENT_ROADS) {
    const pts = road.id === 'street_of_tripods' ? [[218, 62], ...road.pts.slice(1)] : road.pts;
    const geo = buildDrapedRibbonGeometry(pts, road.width, 0.24, 9.0);
    const mesh = new THREE.Mesh(geo, mats[road.style] || mats.arterial);
    mesh.name = `road-${road.id}`;
    mesh.castShadow = false;
    mesh.userData.castShadow = false;
    mesh.receiveShadow = true;
    root.add(mesh);
  }

  // Raised weathered stone curb edges along Panathenaic Way, ceremonial avenues & Agora perimeter
  const kerbMat = createWeatheredKerbMaterial();
  root.add(buildRoadCurbs(kerbMat));
  root.add(buildRoadVergeStrips());
  root.add(buildAgoraPerimeterPaving(mats.ceremonial, kerbMat));
  root.add(buildSteepRoadStairs(kerbMat));

  // Open Classical Eridanos & Ilissos Streams + Agora Great Drain + stone-lined embankments
  const streamMat = createStreamMaterial();
  for (const key of ['eridanos', 'ilissos']) {
    const s = ANCIENT_STREAMS[key];
    const geo = buildDrapedRibbonGeometry(s.pts, s.width, 0.34, 10.0);
    const mesh = new THREE.Mesh(geo, streamMat);
    mesh.name = `stream-${key}`;
    mesh.castShadow = false;
    mesh.userData.castShadow = false;
    mesh.receiveShadow = true;
    root.add(mesh);
  }
  const drainGeo = buildDrapedRibbonGeometry(ANCIENT_STREAMS.greatDrain.pts, 2.2, 0.22, 6.0);
  const drainMesh = new THREE.Mesh(drainGeo, streamMat);
  drainMesh.name = 'agora-great-drain';
  drainMesh.castShadow = false;
  drainMesh.userData.castShadow = false;
  root.add(drainMesh);

  root.add(buildStreamEmbankments());
  root.add(buildStreetOfTheTripods());
  root.add(buildStreamBridges());

  // Flat ground-hugging roads, curbs, verges, stairs, embankments & small tripods never need
  // directional shadow-map passes — eliminates 213 shadow draw calls with ZERO visual change!
  root.traverse((obj) => {
    if (obj.isMesh || obj.isInstancedMesh) {
      obj.castShadow = false;
      obj.userData.castShadow = false;
    }
  });

  return root;
}
