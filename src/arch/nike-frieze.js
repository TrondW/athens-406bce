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
import { reliefFigure } from './frieze-relief.js';

// Pentelic marble, carved in the block, with thin remains of paint over it.
const POLYS = {
  0: [0.90, 0.85, 0.76], // hero, bare marble
  1: [0.84, 0.70, 0.61], // warrior, madder chlamys worn thin
  2: [0.74, 0.79, 0.83], // seated god, blue himation
  3: [0.90, 0.83, 0.67], // standing goddess, ochre
  4: [0.84, 0.72, 0.64], // elder, madder mantle
  5: [0.89, 0.83, 0.73], // fallen warrior
  6: [0.83, 0.74, 0.62], // horse, bay
};

function buildRun(figures, wall, len, h) {
  const parts = [];
  // The relief depth is an estimate, about a fifth of the band's height.
  const depth = h * .19;
  const usable = len - 0.16;
  let x = -usable / 2, idx = 0;
  while (x < usable / 2 - 0.05) {
    // [cycle, turn of the bodies]. Poses and order are ours.
    const [cycle, turn] = {
      east: [[2, 3, 2, 4, 2, 3, 3], .38],      // assembly of the gods
      north: [[0, 6, 1, 5, 0, 1, 6, 1], .30],  // northern Greeks, with cavalry
      south: [[0, 1, 5, 0, 1, 0, 1, 5], .34],  // Persians
      west: [[1, 0, 1, 5, 0, 1, 0], .36],      // hoplites
    }[wall];
    const id = cycle[idx % cycle.length], mirror = (idx * 7 + (idx >> 1)) % 3 ? 1 : -1;
    const fh = (id === 5 ? .60 : id === 2 ? .84 : .93 - .04 * (idx % 3)) * h;
    const step = h * (id === 6 ? .86 : id === 5 ? .52 : id === 2 ? .66 : .54);
    const src = figures[id];
    if (src) {
      const g = reliefFigure(src, { height: fh, relief: depth * (id === 5 ? .8 : 1), wide: id === 6 ? 1 : 1.1,
        yaw: turn * Math.sin(idx * 2.4 + 1), mirror, tint: POLYS[id], bury: id === 5 ? .08 : .30 });
      g.translate(x + step * .5, -h * .47, .011);
      parts.push(g);
    }
    x += step;
    idx++;
  }
  if (!parts.length) return null;
  const merged = mergeGeometries(parts);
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
