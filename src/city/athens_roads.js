// Ancient Road Network, Panathenaic Way, Stone Curbs, Eridanos & Ilissos Streams,
// Stone-Lined Embankments, Bridges, Great Drain, and the 5th-Century Street of the Tripods.
import * as THREE from 'three/webgpu';
import {
  color, vec3, float, uv, positionWorld, cameraPosition, time,
  mix, smoothstep, clamp, abs, fract, floor, sin, cos, exp, pow, dot, normalize, bumpMap,
  mx_noise_float, mx_fractal_noise_float,
} from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { marbleMaterial } from '../materials/marble.js';
import { bronzeMaterial, goldMaterial } from '../materials/metal.js';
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
 * Build a 3D terrain-following stone curb or stream embankment wall ribbon offset by `lateralOffset`
 * from a polyline. Has outer wall, flat top cap, and inner wall rooted below grade so it never floats.
 */
function buildCurbWallRibbonGeometry(pts, { lateralOffset = 0, curbWidth = 0.58, heightAbove = 0.36, buryDepth = 0.65, stepM = 7.0 }) {
  const dense = densifyPolyline(pts, stepM);
  const hw = curbWidth * 0.5;
  // 4 profile points per cross-section: [outerBottom, outerTop, innerTop, innerBottom]
  const nProf = 4;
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
    const xB = xMid + rx * hw, zB = zMid + rz * hw;
    const yC = heightAt(cx, cz);
    const yBase = Math.max(heightAt(xMid, zMid), yC - 0.75);
    const yTop = yBase + heightAbove;
    const yBot = yBase - buryDepth;

    const uDist = dist * 0.5;
    // 0: A bottom, 1: A top, 2: B top, 3: B bottom
    positions.push(
      xA, yBot, zA,
      xA, yTop, zA,
      xB, yTop, zB,
      xB, yBot, zB,
    );
    uvs.push(
      0.0, uDist,
      0.3, uDist,
      0.7, uDist,
      1.0, uDist,
    );

    if (i < dense.length - 1) {
      const a0 = i * nProf;
      const b0 = (i + 1) * nProf;
      for (let k = 0; k < 3; k++) {
        const p0 = a0 + k, p1 = a0 + k + 1, p2 = b0 + k, p3 = b0 + k + 1;
        indices.push(p0, p2, p1, p1, p2, p3);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo.toNonIndexed();
}

/**
 * WebGPU TSL Ancient Athenian Road Material:
 * - Ceremonial (Panathenaic Way, Demosion Sema, Street of Tripods): warm Pentelic/limestone
 *   flagstone paving with staggered ashlar joints, worn cart-wheel ruts & pale shoulder bands.
 * - Arterial & Lane: compacted Attic gravel & cobblestones with longitudinal cart-wheel ruts.
 */
function createRoadMaterial(style) {
  const isCeremonial = style === 'ceremonial';
  const isArterial = style === 'arterial';
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: isCeremonial ? 0.78 : 0.88,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  mat.name = `athens-road-${style}-tsl`;

  const wp = positionWorld;
  const u = uv().x; // 0..1 across road width
  const v = uv().y; // 0.1 * meters along road length

  // Multi-scale Attic dust & gravel noise
  const nMacro = mx_fractal_noise_float(wp.mul(0.08), 3, 2.0, 0.5).mul(0.5).add(0.5);
  const nMid = mx_noise_float(wp.mul(0.42)).mul(0.5).add(0.5);
  const nFine = mx_noise_float(wp.mul(2.8)).mul(0.5).add(0.5);

  // Subtle organic coordinate warp so stone paving joints read ancient & hand-fitted
  const warpU = mx_noise_float(wp.mul(0.32)).mul(0.022);
  const warpV = mx_noise_float(wp.mul(0.32).add(vec3(17.3, 0.0, 9.1))).mul(0.025);

  // Flagstone (ceremonial) or irregular cobble (arterial/lane) running-bond grid
  const colsAcross = isCeremonial ? float(7.0) : isArterial ? float(10.0) : float(7.5);
  const rowsPer10m = isCeremonial ? float(7.5) : float(14.0);

  const vg = v.add(warpV).mul(rowsPer10m);
  const rowIdx = floor(vg);
  const vFrac = fract(vg);
  // Stagger alternate courses by 0.5 stone width
  const rowShift = fract(rowIdx.mul(0.5));
  const ug = u.add(warpU).mul(colsAcross).add(rowShift);
  const colIdx = floor(ug);
  const uFrac = fract(ug);

  // Per-stone tonal & color variation
  const stoneSeed = mx_noise_float(vec3(colIdx.mul(2.17), rowIdx.mul(3.41), float(1.7))).mul(0.5).add(0.5);

  // Crisp recessed mortar / sand-filled joints between flagstones or cobbles
  const jointW = isCeremonial ? float(0.072) : float(0.095);
  const jU = smoothstep(0.0, jointW, uFrac).mul(smoothstep(0.0, jointW, float(1.0).sub(uFrac)));
  const jV = smoothstep(0.0, jointW, vFrac).mul(smoothstep(0.0, jointW, float(1.0).sub(vFrac)));
  const stoneMask = jU.mul(jV); // 1 on stone face, 0 inside mortar/dirt joint
  const jointMask = float(1.0).sub(stoneMask);

  // Worn cart-wheel ruts: parallel longitudinal tracks at u = 0.29 & u = 0.71 (+ subtle inner pair on ceremonial)
  const rutWobble = mx_noise_float(vec3(v.mul(0.6), float(0.0), float(4.2))).mul(0.018);
  const dLeft = u.sub(float(0.29).add(rutWobble)).abs();
  const dRight = u.sub(float(0.71).add(rutWobble)).abs();
  const rutWidth = isCeremonial ? float(0.062) : float(0.080);
  const rutL = exp(dLeft.div(rutWidth).mul(dLeft.div(rutWidth)).negate());
  const rutR = exp(dRight.div(rutWidth).mul(dRight.div(rutWidth)).negate());
  const wheelRut = clamp(rutL.add(rutR), 0.0, 1.0).mul(float(0.76).add(nMid.mul(0.24)));

  // Edge dust & kerb shoulder shading near u = 0 and u = 1
  const edgeDist = u.min(float(1.0).sub(u));
  const shoulderDust = float(1.0).sub(smoothstep(0.0, 0.11, edgeDist));

  // Authentic sun-baked Attic palettes (warm limestone flagstones so joints & wheel ruts read crisply even at noon!)
  const stoneLight = isCeremonial ? color(0xd5c4a6) : isArterial ? color(0xc4af8d) : color(0xb49976);
  const stoneDark = isCeremonial ? color(0xb29d7d) : isArterial ? color(0x9b8464) : color(0x8c7455);
  const mortarCol = isCeremonial ? color(0x736148) : color(0x6b5840);
  const rutCol = isCeremonial ? color(0x887559) : color(0x776349);
  const dustEdgeCol = color(0xc2af8f);

  let col = mix(stoneDark, stoneLight, clamp(stoneSeed.mul(0.66).add(nMacro.mul(0.34)), 0.0, 1.0));
  // Darken joints with packed earth & lime sand
  col = mix(col, mortarCol, jointMask.mul(isCeremonial ? float(0.86) : float(0.58)));
  // Darken & smooth worn cart-wheel ruts
  col = mix(col, rutCol, wheelRut.mul(isCeremonial ? float(0.48) : float(0.54)));
  // Light warm Attic dust along road shoulders
  col = mix(col, dustEdgeCol, shoulderDust.mul(0.35));
  // Fine gravel/limestone grain modulation
  col = col.mul(float(0.90).add(nFine.mul(0.18)));

  // Height field for normal bumpMap: raised stones, recessed joints, recessed wheel ruts
  const roadH = stoneMask.mul(isCeremonial ? float(0.62) : float(0.42))
    .sub(wheelRut.mul(0.34))
    .add(nFine.mul(0.14));

  mat.colorNode = col;
  mat.normalNode = bumpMap(roadH, isCeremonial ? float(1.25) : float(0.88));
  mat.roughnessNode = clamp(
    float(isCeremonial ? 0.74 : 0.86)
      .add(jointMask.mul(0.16))
      .sub(wheelRut.mul(0.14))
      .add(nFine.sub(0.5).mul(0.10)),
    0.50,
    0.97,
  );
  return mat;
}

/**
 * Animated WebGPU TSL Stream Material for the Eridanos & Ilissos:
 * Flowing downstream wavelets, shallow sun-warmed pebble banks, deep cool channel,
 * subtle Fresnel sky glint & animated sunlit water shimmer.
 */
function createStreamMaterial() {
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.14,
    metalness: 0.08,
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

  // Channel depth profile: shallow gravel banks near u=0/1, deeper cool teal at center
  const edgeDist = u.min(float(1.0).sub(u));
  const depthMask = smoothstep(0.0, 0.34, edgeDist);

  const shallowCol = color(0x737d67); // sunlit limestone pebble shallows
  const midCol = color(0x275761);     // natural cool Attica spring stream teal
  const deepCol = color(0x183f4a);    // deeper shaded channel

  let waterCol = mix(shallowCol, midCol, depthMask);
  waterCol = mix(waterCol, deepCol, smoothstep(0.25, 0.5, edgeDist).mul(0.55));

  // Animated sunlit shimmer & subtle foam streaks along rapids/banks
  const viewDir = normalize(cameraPosition.sub(wp));
  const fresnel = pow(clamp(float(1.0).sub(abs(viewDir.y)), 0.0, 1.0), float(3.4));
  const shimmer = pow(clamp(ripple.mul(1.10), 0.0, 1.0), float(7.5)).mul(0.45);
  const bankFoam = float(1.0).sub(smoothstep(0.02, 0.14, edgeDist)).mul(smoothstep(0.55, 0.80, r2)).mul(0.24);

  const skyTint = color(0x9fc2d6);
  waterCol = mix(waterCol, skyTint, clamp(fresnel.mul(0.45), 0.0, 0.52));
  waterCol = waterCol.add(color(0xfff0cc).mul(shimmer.add(bankFoam)));

  mat.colorNode = waterCol;
  mat.normalNode = bumpMap(ripple, float(0.85));
  mat.roughnessNode = clamp(float(0.10).add(ripple.mul(0.12)).add(bankFoam.mul(0.25)), 0.06, 0.38);
  return mat;
}

/** Build raised pale limestone curb edges along Panathenaic Way, ceremonial roads & Agora perimeter! */
function buildRoadCurbs() {
  const g = new THREE.Group();
  g.name = 'athens-stone-road-curbs';
  const curbMat = marbleMaterial({ variant: 'pentelic' });
  const parts = [];

  // 1. Raised pale stone curbs flanking both sides of Panathenaic Way, Demosion Sema & Street of Tripods
  const curbedRoadIds = ['panathenaic_way', 'demosion_sema', 'street_of_tripods'];
  for (const id of curbedRoadIds) {
    const road = ANCIENT_ROADS.find((r) => r.id === id);
    if (!road) continue;
    const hw = road.width * 0.5 + 0.28;
    for (const side of [-1, 1]) {
      parts.push(buildCurbWallRibbonGeometry(road.pts, {
        lateralOffset: side * hw,
        curbWidth: 0.62,
        heightAbove: 0.38,
        buryDepth: 0.65,
        stepM: 7.0,
      }));
    }
  }

  // 2. Pale stone Agora perimeter curb framing the open Classical Agora square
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
  const mesh = new THREE.Mesh(merged, curbMat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);
  return g;
}

/** Build dressed-stone channel embankments along Eridanos, urban Ilissos & Agora Great Drain. */
function buildStreamEmbankments() {
  const g = new THREE.Group();
  g.name = 'athens-stream-embankments';
  const stoneMat = marbleMaterial({ variant: 'poros' });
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
  const mesh = new THREE.Mesh(merged, stoneMat);
  mesh.castShadow = true;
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

  const plinthGeo = new THREE.BoxGeometry(1.9, 0.36, 1.9);
  const baseGeo = new THREE.BoxGeometry(1.5, 2.35, 1.5);
  const capGeo = new THREE.BoxGeometry(1.78, 0.24, 1.78);
  const bowlGeo = new THREE.SphereGeometry(0.55, 10, 8, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55);
  const legGeo = new THREE.CylinderGeometry(0.05, 0.06, 1.4, 6);

  for (const [x, z] of spots) {
    const y = heightAt(x, z);
    const pl = new THREE.Mesh(plinthGeo, marble);
    pl.position.set(x, y + 0.12, z);
    g.add(pl);
    const b = new THREE.Mesh(baseGeo, marble);
    b.position.set(x, y + 1.38, z);
    b.castShadow = true;
    g.add(b);
    const cap = new THREE.Mesh(capGeo, marble);
    cap.position.set(x, y + 2.65, z);
    g.add(cap);
    const bowl = new THREE.Mesh(bowlGeo, gold);
    bowl.position.set(x, y + 3.65, z);
    g.add(bowl);
    for (let a = 0; a < 3; a++) {
      const ang = (a / 3) * Math.PI * 2;
      const leg = new THREE.Mesh(legGeo, bronze);
      leg.position.set(x + Math.cos(ang) * 0.36, y + 3.05, z + Math.sin(ang) * 0.36);
      g.add(leg);
    }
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
    const geo = buildDrapedRibbonGeometry(road.pts, road.width, 0.24, 9.0);
    const mesh = new THREE.Mesh(geo, mats[road.style] || mats.arterial);
    mesh.name = `road-${road.id}`;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    root.add(mesh);
  }

  // Raised pale stone curb edges along Panathenaic Way, ceremonial avenues & Agora perimeter
  root.add(buildRoadCurbs());

  // Open Classical Eridanos & Ilissos Streams + Agora Great Drain + stone-lined embankments
  const streamMat = createStreamMaterial();
  for (const key of ['eridanos', 'ilissos']) {
    const s = ANCIENT_STREAMS[key];
    const geo = buildDrapedRibbonGeometry(s.pts, s.width, 0.34, 10.0);
    const mesh = new THREE.Mesh(geo, streamMat);
    mesh.name = `stream-${key}`;
    mesh.receiveShadow = true;
    root.add(mesh);
  }
  const drainGeo = buildDrapedRibbonGeometry(ANCIENT_STREAMS.greatDrain.pts, 2.2, 0.22, 6.0);
  const drainMesh = new THREE.Mesh(drainGeo, streamMat);
  drainMesh.name = 'agora-great-drain';
  root.add(drainMesh);

  root.add(buildStreamEmbankments());
  root.add(buildStreetOfTheTripods());
  root.add(buildStreamBridges());

  return root;
}
