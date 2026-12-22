// Continuous ~160 m Ionic Panathenaic frieze around the exterior top of the
// Parthenon cella wall and hexastyle pronaos/opisthodomos entablatures.
//
// Primary references:
// - Jenkins, I. (1994), The Parthenon Frieze (British Museum Press):
//   ~159.4 m circumference, 1.01-1.06 m tall, shallow 4-6 cm bas-relief.
// - Verri et al., Antiquity (2023): VIL Egyptian-blue, yellow-ochre, and
//   cinnabar/madder pigment traces on Parthenon marble sculpture.
//
// Figure sequence is interpretive (reuses the project's 9 sculpted relief
// casts from parthenon-relief.bin arranged by canonical wall subject:
// East = maidens + seated Olympians + central peplos scene;
// West = cavalry mounting; North/South = cavalry, chariots & procession).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const POLYS = {
  0: [0.88, 0.71, 0.52], // striding youth / rider: warm ochre flesh
  1: [0.76, 0.36, 0.28], // active figure / marshal: cinnabar-madder cloak
  2: [0.34, 0.48, 0.66], // seated Olympian: Egyptian-blue himation
  3: [0.90, 0.75, 0.54], // maiden (ergastine): golden-ochre peplos
  4: [0.78, 0.40, 0.30], // elder / official: madder-crimson mantle
  5: [0.85, 0.70, 0.52], // reclining / crouching youth
  6: [0.68, 0.49, 0.34], // cavalry horse: warm bay-ochre coat
  8: [0.32, 0.46, 0.64], // youth / warrior B: weathered Egyptian blue
};

// Reorient a cast into flat shallow bas-relief facing +Z with baked Classical
// polychromy and proud-depth crevice AO.
function makeReliefFigure(figures, id, height, width, depth, yaw, mirror, tintScale = 1.0) {
  const src = figures[id];
  if (!src) return null;
  const g = src.clone();
  g.rotateY(yaw);
  g.computeBoundingBox();
  const size = g.boundingBox.getSize(new THREE.Vector3());
  if (size.y < 1e-4 || size.z < 1e-4) return null;
  g.center();
  const sx = (mirror * width) / Math.max(1e-4, size.x);
  const sy = height / size.y;
  const sz = depth / size.z;
  g.scale(sx, sy, sz);
  if (mirror < 0) {
    const idx = g.index.array;
    for (let i = 0; i < idx.length; i += 3) {
      const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t;
    }
  }
  g.deleteAttribute('uv');
  g.computeVertexNormals();
  const { position, normal } = g.attributes;
  const base = POLYS[id] || [0.88, 0.74, 0.56];
  const col = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    const z = position.getZ(i);
    const back = THREE.MathUtils.smoothstep(-normal.getZ(i), 0.5, 0.96);
    const surf = 0.5 * (z + Math.sqrt(z * z + 0.0016)) + 0.008;
    position.setZ(i, surf - (surf + 0.006) * back);
    const proud = THREE.MathUtils.clamp(position.getZ(i) / Math.max(0.03, depth), 0, 1);
    const ao = (0.64 + 0.36 * proud) * tintScale;
    const ivory = proud * 0.14;
    col[i * 3]     = Math.min(1, base[0] * ao + ivory);
    col[i * 3 + 1] = Math.min(1, base[1] * ao + ivory * 0.94);
    col[i * 3 + 2] = Math.min(1, base[2] * ao + ivory * 0.80);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

// Fill one frieze face in local space (along X from -halfLen..+halfLen, facing +Z).
function buildWallRun(figures, wallName, len, friezeH) {
  const parts = [];
  const depth = 0.068;
  // Slightly inset from corners so adjacent walls never z-fight.
  const margin = 0.55;
  const usable = len - margin * 2;
  let x = -usable / 2;
  let idx = 0;

  while (x < usable / 2 - 0.35) {
    const norm = (x + usable / 2) / usable; // 0..1 along wall
    let id, w, h, yaw = 0, mirror = 1, step = 0.72, tint = 1.0;

    if (wallName === 'east') {
      // Canonical East Frieze: maidens at both ends, eponymous heroes,
      // seated Olympians flanking the central peplos ceremony.
      const d = Math.abs(norm - 0.5);
      mirror = norm < 0.5 ? 1 : -1;
      if (d < 0.045) {
        // Central peplos folding priests & child
        id = idx % 2 === 0 ? 4 : 3;
        h = 0.92 * friezeH; w = 0.44; yaw = mirror * 0.25; step = 0.56; tint = 1.06;
      } else if (d < 0.24) {
        // Seated Olympian deities (slightly larger isocephaly scale)
        id = 2;
        h = 0.86 * friezeH; w = 0.62; yaw = mirror * 0.55; step = 0.84;
        tint = (idx % 3 === 0) ? 1.04 : 0.96;
      } else if (d < 0.32) {
        // Standing Eponymous Heroes / marshals
        id = idx % 2 === 0 ? 4 : 0;
        h = 0.94 * friezeH; w = 0.44; yaw = mirror * 0.28; step = 0.50;
      } else {
        // Procession of Ergastinai maidens
        id = 3;
        h = 0.92 * friezeH; w = 0.44; yaw = mirror * 0.32; step = 0.48;
      }
    } else if (wallName === 'west') {
      // Canonical West Frieze: cavalry preparing & mounting horses.
      mirror = (idx % 5 === 0) ? 1 : -1;
      if (idx % 2 === 0) {
        id = 6; // horse
        h = 0.88 * friezeH; w = 1.02; yaw = mirror * 0.14; step = 0.86;
      } else {
        id = idx % 3 === 0 ? 0 : 1;
        h = 0.88 * friezeH; w = 0.48; yaw = mirror * 0.28; step = 0.52;
      }
    } else {
      // North & South Friezes: moving from West toward East.
      mirror = wallName === 'north' ? 1 : -1;
      if (norm < 0.52) {
        // Galloping cavalry ranks (tight overlap, dynamic forward surge)
        id = idx % 3 === 0 ? 0 : 6;
        if (id === 6) { h = 0.90 * friezeH; w = 1.10; yaw = mirror * 0.10; step = 0.82; }
        else          { h = 0.86 * friezeH; w = 0.48; yaw = mirror * 0.24; step = 0.46; }
      } else if (norm < 0.72) {
        // Four-horse chariot & apobates zone
        id = idx % 2 === 0 ? 6 : 1;
        if (id === 6) { h = 0.92 * friezeH; w = 1.14; yaw = mirror * 0.08; step = 0.90; }
        else          { h = 0.92 * friezeH; w = 0.48; yaw = mirror * 0.22; step = 0.50; }
      } else {
        // Elders, musicians & sacrificial procession toward the East
        const cycle = [4, 3, 0, 4, 1, 3];
        id = cycle[idx % cycle.length];
        h = 0.92 * friezeH; w = 0.44; yaw = mirror * 0.26; step = 0.48;
      }
    }

    const g = makeReliefFigure(figures, id, h, w, depth, yaw, mirror, tint);
    if (g) {
      g.translate(x + step * 0.45, -friezeH * 0.48 + h * 0.5, 0.015);
      parts.push(g);
    }
    x += step;
    idx++;
  }

  if (!parts.length) return null;
  const merged = mergeGeometries(parts);
  if (!merged) return null;
  merged.computeVertexNormals();
  return merged;
}

/**
 * Mount the continuous ~160 m Ionic Panathenaic frieze on the Parthenon group.
 * @param {THREE.Group} grp Parthenon building group (temple-local frame).
 * @param {object} plan peripteralPlan(parthenon) dimensions.
 * @param {Array<THREE.BufferGeometry>} figures 9 casts from parthenon-relief.bin.
 */
export function buildParthenonIonicFrieze(grp, plan, figures) {
  if (!grp || !plan || !figures?.length) return null;
  const friezeH = 1.02;
  // Sit right beneath the peristyle coffered ceiling beam soffit (colH + 0.15).
  const yMid = plan.colH - 0.62;
  const halfX = plan.cw * 0.5 + 0.04;
  // Mount flush on the solid cella exterior wall (z0..z1) — behind the
  // hexastyle pronaos/opisthodomos columns. Project East/West 0.24 m as a
  // continuous Ionic frieze course supported directly by the 0.22 m doorway
  // cornices (solidly returned into the wall via 0.28 m deep backing slabs).
  const zFront = plan.z1 + 0.24;
  const zBack = plan.z0 - 0.24;
  const halfZ = (plan.z1 - plan.z0) * 0.5 + 0.04;
  const fullX = halfX * 2;
  const fullZ = halfZ * 2;

  const friezeGrp = new THREE.Group();
  friezeGrp.name = 'Parthenon:panathenaic-frieze';

  // Continuous Egyptian-blue ground slab & Pentelic/madder framing mouldings.
  const bgMat = new THREE.MeshStandardMaterial({
    name: 'Parthenon:frieze-ground',
    color: 0x26415c,
    roughness: 0.86,
    metalness: 0.0,
  });
  const taeniaMat = new THREE.MeshStandardMaterial({
    name: 'Parthenon:frieze-taenia',
    color: 0x7b3a2e,
    roughness: 0.82,
    metalness: 0.0,
  });
  const sillMat = new THREE.MeshStandardMaterial({
    name: 'Parthenon:frieze-sill',
    color: 0xdfd3be,
    roughness: 0.78,
    metalness: 0.0,
  });
  const figMat = new THREE.MeshStandardMaterial({
    name: 'Parthenon:frieze-figures',
    vertexColors: true,
    roughness: 0.62,
    metalness: 0.02,
  });

  const bgGeos = [], topGeos = [], botGeos = [];
  const walls = [
    { name: 'east',  len: fullX, pos: [0, yMid, zFront], rotY: 0 },
    { name: 'west',  len: fullX, pos: [0, yMid, zBack],  rotY: Math.PI },
    { name: 'north', len: fullZ, pos: [halfX, yMid, 0],  rotY: Math.PI * 0.5 },
    { name: 'south', len: fullZ, pos: [-halfX, yMid, 0], rotY: -Math.PI * 0.5 },
  ];

  for (const w of walls) {
    const m4 = new THREE.Matrix4()
      .makeRotationY(w.rotY)
      .setPosition(w.pos[0], w.pos[1], w.pos[2]);

    const isEnd = w.name === 'east' || w.name === 'west';
    const bgDepth = isEnd ? 0.28 : 0.04;
    const bg = new THREE.BoxGeometry(w.len, friezeH, bgDepth);
    if (isEnd) bg.translate(0, 0, -bgDepth * 0.5 + 0.02);
    bg.applyMatrix4(m4);
    bgGeos.push(bg);

    const topDepth = isEnd ? 0.36 : 0.13;
    const top = new THREE.BoxGeometry(w.len + 0.08, 0.14, topDepth);
    top.translate(0, friezeH * 0.5 + 0.07, isEnd ? -topDepth * 0.5 + 0.11 : 0.045);
    top.applyMatrix4(m4);
    topGeos.push(top);

    const botDepth = isEnd ? 0.34 : 0.11;
    const bot = new THREE.BoxGeometry(w.len + 0.06, 0.11, botDepth);
    bot.translate(0, -friezeH * 0.5 - 0.055, isEnd ? -botDepth * 0.5 + 0.09 : 0.035);
    bot.applyMatrix4(m4);
    botGeos.push(bot);

    const reliefGeo = buildWallRun(figures, w.name, w.len, friezeH);
    if (reliefGeo) {
      const mesh = new THREE.Mesh(reliefGeo, figMat);
      mesh.name = `Parthenon:frieze-${w.name}`;
      mesh.position.set(w.pos[0], w.pos[1], w.pos[2]);
      mesh.rotation.y = w.rotY;
      mesh.receiveShadow = true;
      mesh.castShadow = false;
      mesh.userData.noMerge = true;
      friezeGrp.add(mesh);
    }
  }

  const mBg = new THREE.Mesh(mergeGeometries(bgGeos), bgMat);
  mBg.name = 'Parthenon:frieze-blue-backing';
  mBg.receiveShadow = true;
  mBg.userData.noMerge = true;

  const mTop = new THREE.Mesh(mergeGeometries(topGeos), taeniaMat);
  mTop.name = 'Parthenon:frieze-madder-taenia';
  mTop.receiveShadow = true;
  mTop.userData.noMerge = true;

  const mBot = new THREE.Mesh(mergeGeometries(botGeos), sillMat);
  mBot.name = 'Parthenon:frieze-lower-moulding';
  mBot.receiveShadow = true;
  mBot.userData.noMerge = true;

  friezeGrp.add(mBg, mTop, mBot);
  grp.add(friezeGrp);
  return friezeGrp;
}
