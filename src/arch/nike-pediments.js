// Fragmentary pedimental sculpture groups of the Temple of Athena Nike
// (workshop of Agorakritos, c. 426-421 BCE; Acropolis Museum).
//
// Primary references:
// - Acropolis Museum: surviving Pentelic/Parian marble fragments (head of
//   Athena with double dowel holes for a gilt bronze crest, torsos, falling
//   warrior/Giant).
// - East pediment: Gigantomachy (Olympian gods vs Giants).
// - West pediment: Amazonomachy (Greeks vs Amazons).
//
// Interpretive restoration: surviving pieces are too fragmentary to fix exact
// poses; this uses scaled Classical relief casts from parthenon-relief.bin
// with Verri/Classical polychromy against a weathered Egyptian-blue tympanum.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { columnInfo } from './orders.js';

const POLYS = {
  0: [0.88, 0.71, 0.52], // god / hero: warm ochre
  1: [0.76, 0.36, 0.28], // Giant / Amazon: cinnabar-madder
  2: [0.34, 0.48, 0.66], // deity / mantle: Egyptian blue
  3: [0.90, 0.75, 0.54], // Athena / goddess: golden ochre
  4: [0.78, 0.40, 0.30], // elder / Zeus: madder crimson
  5: [0.85, 0.70, 0.52], // fallen warrior / Giant
  6: [0.68, 0.49, 0.34], // horse / Amazon mount
};

function makePedFigure(figures, id, h, w, depth, yaw, mirror) {
  const src = figures[id];
  if (!src) return null;
  const g = src.clone();
  g.rotateY(yaw);
  g.computeBoundingBox();
  const sz = g.boundingBox.getSize(new THREE.Vector3());
  if (sz.y < 1e-4 || sz.z < 1e-4) return null;
  g.center();
  g.scale((mirror * w) / Math.max(1e-4, sz.x), h / sz.y, depth / sz.z);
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
    const surf = 0.5 * (z + Math.sqrt(z * z + 0.0012)) + 0.006;
    position.setZ(i, surf - (surf + 0.004) * back);
    const proud = THREE.MathUtils.clamp(position.getZ(i) / Math.max(0.025, depth), 0, 1);
    const ao = 0.66 + 0.34 * proud;
    const ivory = proud * 0.14;
    col[i * 3]     = Math.min(1, base[0] * ao + ivory);
    col[i * 3 + 1] = Math.min(1, base[1] * ao + ivory * 0.94);
    col[i * 3 + 2] = Math.min(1, base[2] * ao + ivory * 0.80);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

export function buildNikePediments(grp, spec, figures) {
  if (!grp || !spec || !figures?.length) return null;
  const { D, abacus } = columnInfo({ order: 'ionic', height: spec.colH });
  const e = 0.6 * D;
  const fA = abacus * 0.5 * 0.97;
  const ax = spec.W * 0.5 - e;
  const zP = spec.L * 0.5 - e;
  const ov = 0.5 * D;
  const pitch = (14 * Math.PI) / 180;
  const half = ax + fA + ov;
  const yBase = spec.colH + 1.70 * D;
  const tympHalfW = half - ov - 0.12;
  const apexH = (half - ov - 0.08) * Math.tan(pitch) - 0.04;
  const zFace = zP + fA - 0.03;

  const pg = new THREE.Group();
  pg.name = 'TempleOfAthenaNike:pediment-sculptures';

  const blueMat = new THREE.MeshStandardMaterial({
    name: 'Nike:tympanum-blue',
    color: 0x1e3c5a,
    roughness: 0.86,
    metalness: 0.0,
  });
  const figMat = new THREE.MeshStandardMaterial({
    name: 'Nike:pediment-figures',
    vertexColors: true,
    roughness: 0.56,
    metalness: 0.02,
  });

  // Slightly inset triangle backing on East (+Z) & West (-Z) gables
  const tri = new THREE.Shape();
  tri.moveTo(-tympHalfW, 0);
  tri.lineTo(tympHalfW, 0);
  tri.lineTo(0, apexH);
  tri.closePath();
  const baseTymp = new THREE.ShapeGeometry(tri);

  const tympGeos = [];
  const figGeos = [];

  // Figure roster: [uFractionOfHalfW, figId, heightRatioOfAvailable, width, depth, yaw]
  const eastRoster = [
    [ 0.00, 3, 0.92, 0.34, 0.095,  0.00], // Athena at center
    [-0.18, 0, 0.88, 0.32, 0.088,  0.22], // Zeus / god
    [ 0.18, 4, 0.88, 0.32, 0.088, -0.22], // Poseidon / god
    [-0.36, 1, 0.86, 0.32, 0.085,  0.28], // Giant
    [ 0.36, 2, 0.84, 0.32, 0.085, -0.28], // battling deity
    [-0.56, 0, 0.82, 0.28, 0.080,  0.30], // god
    [ 0.56, 1, 0.82, 0.28, 0.080, -0.30], // Giant
    [-0.76, 5, 0.72, 0.36, 0.070,  0.15], // fallen Giant (corner)
    [ 0.76, 5, 0.72, 0.36, 0.070, -0.15], // fallen Giant (corner)
  ];
  const westRoster = [
    [ 0.00, 0, 0.90, 0.34, 0.095,  0.00], // Greek champion
    [-0.20, 6, 0.84, 0.48, 0.088,  0.12], // Amazon mount
    [ 0.20, 1, 0.86, 0.32, 0.088, -0.24], // Amazon warrior
    [-0.40, 1, 0.84, 0.30, 0.085,  0.24], // Amazon
    [ 0.40, 0, 0.84, 0.30, 0.085, -0.24], // Greek hoplite
    [-0.60, 0, 0.80, 0.28, 0.080,  0.28], // hoplite
    [ 0.60, 5, 0.74, 0.34, 0.072, -0.18], // fallen warrior
    [-0.78, 5, 0.70, 0.34, 0.068,  0.12], // fallen corner
    [ 0.78, 5, 0.70, 0.34, 0.068, -0.12], // fallen corner
  ];

  for (const [sign, rotY, roster] of [[1, 0, eastRoster], [-1, Math.PI, westRoster]]) {
    const m4 = new THREE.Matrix4().makeRotationY(rotY).setPosition(0, yBase, sign * zFace);
    const tg = baseTymp.clone();
    tg.applyMatrix4(m4);
    tympGeos.push(tg);

    for (const [uFrac, id, hFrac, w, d, yaw] of roster) {
      const u = uFrac * tympHalfW;
      const avail = apexH * (1 - Math.abs(uFrac) * 0.96);
      const fh = Math.max(0.14, avail * hFrac);
      const g = makePedFigure(figures, id, fh, w, d, yaw, uFrac < 0 ? 1 : -1);
      if (!g) continue;
      g.translate(u, fh * 0.5 + 0.015, 0.036);
      g.applyMatrix4(m4);
      figGeos.push(g);
    }
  }

  const mBlue = new THREE.Mesh(mergeGeometries(tympGeos), blueMat);
  mBlue.name = 'Nike:tympanum-backing';
  mBlue.receiveShadow = true;
  mBlue.userData.noMerge = true;

  const mFigs = new THREE.Mesh(mergeGeometries(figGeos), figMat);
  mFigs.name = 'Nike:pediment-reliefs';
  mFigs.receiveShadow = true;
  mFigs.userData.noMerge = true;

  pg.add(mBlue, mFigs);
  grp.add(pg);
  return pg;
}
