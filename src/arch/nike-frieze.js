// Continuous 4-sided exterior Ionic frieze of the Temple of Athena Nike
// (Kallikrates, c. 426-421 BCE).
//
// Primary references:
// - Acropolis Museum & British Museum (surviving blocks split between Athens
//   and London; original frieze height ~44-45 cm, scaled here to the model's
//   built Ionic entablature band yF0..yF1).
// - East: Assembly of the Olympian Gods.
// - South: Battle against the Persians (Marathon, 490 BCE).
// - North: Battle against northern Greeks / Boiotians (with cavalry).
// - West: Inter-Greek hoplite battle.
//
// Interpretive reconstruction: reuses sculpted casts from parthenon-relief.bin
// with Classical polychromy (Egyptian-blue ground, madder-red upper taenia,
// Pentelic/ochre/cinnabar figures).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { columnInfo } from './orders.js';

const POLYS = {
  0: [0.88, 0.71, 0.52], // hoplite / hero: warm ochre flesh
  1: [0.76, 0.36, 0.28], // warrior: cinnabar-madder chlamys
  2: [0.34, 0.48, 0.66], // seated Olympian: Egyptian-blue himation
  3: [0.90, 0.75, 0.54], // standing goddess / maiden: golden ochre
  4: [0.78, 0.40, 0.30], // elder / Zeus: madder mantle
  5: [0.85, 0.70, 0.52], // fallen warrior
  6: [0.68, 0.49, 0.34], // cavalry horse: warm bay-ochre coat
};

function makeFigure(figures, id, height, width, depth, yaw, mirror, tintScale = 1.0) {
  const src = figures[id];
  if (!src) return null;
  const g = src.clone();
  g.rotateY(yaw);
  g.computeBoundingBox();
  const sz = g.boundingBox.getSize(new THREE.Vector3());
  if (sz.y < 1e-4 || sz.z < 1e-4) return null;
  g.center();
  g.scale((mirror * width) / Math.max(1e-4, sz.x), height / sz.y, depth / sz.z);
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
    const surf = 0.5 * (z + Math.sqrt(z * z + 0.0008)) + 0.004;
    position.setZ(i, surf - (surf + 0.003) * back);
    const proud = THREE.MathUtils.clamp(position.getZ(i) / Math.max(0.015, depth), 0, 1);
    const ao = (0.64 + 0.36 * proud) * tintScale;
    const ivory = proud * 0.14;
    col[i * 3]     = Math.min(1, base[0] * ao + ivory);
    col[i * 3 + 1] = Math.min(1, base[1] * ao + ivory * 0.94);
    col[i * 3 + 2] = Math.min(1, base[2] * ao + ivory * 0.80);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

function buildRun(figures, wall, len, h) {
  const parts = [];
  const depth = 0.042;
  const usable = len - 0.16;
  let x = -usable / 2, idx = 0;
  while (x < usable / 2 - 0.12) {
    let id, w, fh, yaw = 0, mirror = idx % 2 === 0 ? 1 : -1, step = 0.24;
    if (wall === 'east') {
      // Assembly of the Olympian Gods
      const cycle = [2, 3, 2, 4, 2, 3, 2];
      id = cycle[idx % cycle.length];
      fh = 0.90 * h;
      w = id === 2 ? 0.21 : 0.16;
      yaw = mirror * 0.38;
      step = id === 2 ? 0.25 : 0.20;
    } else if (wall === 'north') {
      // Battle vs northern Greeks / Boiotians (includes cavalry)
      const cycle = [0, 6, 1, 5, 0, 6, 1];
      id = cycle[idx % cycle.length];
      fh = id === 5 ? 0.56 * h : 0.90 * h;
      w = id === 6 ? 0.34 : id === 5 ? 0.24 : 0.17;
      yaw = mirror * 0.18;
      step = id === 6 ? 0.32 : 0.21;
    } else if (wall === 'south') {
      // Battle of Marathon (Greeks vs Persians)
      const cycle = [0, 1, 5, 0, 1, 0, 5];
      id = cycle[idx % cycle.length];
      fh = id === 5 ? 0.56 * h : 0.90 * h;
      w = id === 5 ? 0.24 : 0.17;
      yaw = mirror * 0.22;
      step = 0.21;
    } else {
      // West: inter-Greek hoplite battle
      const cycle = [1, 0, 1, 5, 0, 1];
      id = cycle[idx % cycle.length];
      fh = id === 5 ? 0.56 * h : 0.90 * h;
      w = id === 5 ? 0.24 : 0.17;
      yaw = mirror * 0.24;
      step = 0.21;
    }
    const g = makeFigure(figures, id, fh, w, depth, yaw, mirror);
    if (g) {
      g.translate(x + step * 0.45, -h * 0.48 + fh * 0.5, 0.010);
      parts.push(g);
    }
    x += step;
    idx++;
  }
  if (!parts.length) return null;
  const merged = mergeGeometries(parts);
  if (merged) merged.computeVertexNormals();
  return merged;
}

export function buildNikeIonicFrieze(grp, spec, figures) {
  if (!grp || !spec || !figures?.length) return null;
  const { D, abacus } = columnInfo({ order: 'ionic', height: spec.colH });
  const e = 0.6 * D;
  const fA = abacus * 0.5 * 0.97;
  const ax = spec.W * 0.5 - e;
  const zP = spec.L * 0.5 - e;
  const halfX = ax + fA + 0.016;
  const halfZ = zP + fA + 0.016;
  const hA = 0.6 * D, hF = 0.55 * D;
  const yMid = spec.colH + hA + hF * 0.5;
  const friezeH = hF * 0.96;

  const fg = new THREE.Group();
  fg.name = 'TempleOfAthenaNike:ionic-frieze';

  const bgMat = new THREE.MeshStandardMaterial({ name: 'Nike:frieze-ground', color: 0x26415c, roughness: 0.86, metalness: 0.0 });
  const taeniaMat = new THREE.MeshStandardMaterial({ name: 'Nike:frieze-taenia', color: 0x7b3a2e, roughness: 0.82, metalness: 0.0 });
  const figMat = new THREE.MeshStandardMaterial({ name: 'Nike:frieze-figures', vertexColors: true, roughness: 0.62, metalness: 0.02 });

  const bgGeos = [], topGeos = [];
  const walls = [
    { name: 'east',  len: halfX * 2, pos: [0, yMid, halfZ],  rotY: 0 },
    { name: 'west',  len: halfX * 2, pos: [0, yMid, -halfZ], rotY: Math.PI },
    { name: 'north', len: halfZ * 2, pos: [halfX, yMid, 0],  rotY: Math.PI * 0.5 },
    { name: 'south', len: halfZ * 2, pos: [-halfX, yMid, 0], rotY: -Math.PI * 0.5 },
  ];

  for (const w of walls) {
    const m4 = new THREE.Matrix4().makeRotationY(w.rotY).setPosition(w.pos[0], w.pos[1], w.pos[2]);
    const bg = new THREE.BoxGeometry(w.len, friezeH, 0.022);
    bg.applyMatrix4(m4);
    bgGeos.push(bg);

    const top = new THREE.BoxGeometry(w.len + 0.03, 0.032, 0.048);
    top.translate(0, friezeH * 0.5 + 0.014, 0.012);
    top.applyMatrix4(m4);
    topGeos.push(top);

    const geo = buildRun(figures, w.name, w.len, friezeH);
    if (geo) {
      const mesh = new THREE.Mesh(geo, figMat);
      mesh.name = `Nike:frieze-${w.name}`;
      mesh.position.set(w.pos[0], w.pos[1], w.pos[2]);
      mesh.rotation.y = w.rotY;
      mesh.receiveShadow = true;
      mesh.castShadow = false;
      mesh.userData.noMerge = true;
      fg.add(mesh);
    }
  }

  for (const [name, geos, mat] of [
    ['Nike:frieze-blue-backing', bgGeos, bgMat],
    ['Nike:frieze-madder-taenia', topGeos, taeniaMat],
  ]) {
    const mesh = new THREE.Mesh(mergeGeometries(geos), mat);
    mesh.name = name;
    mesh.receiveShadow = true;
    mesh.userData.noMerge = true;
    fg.add(mesh);
  }
  grp.add(fg);
  return fg;
}
