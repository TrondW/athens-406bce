// Continuous Ionic sculptural friezes over the Hephaisteion pronaos (East)
// and opisthodomos (West) end walls.
//
// Primary references:
// - Thompson, H. A., Hesperia 18 (1949), p. 99; Koch, H. (1955), Studien
//   zum Theseustempel in Athen.
// - East frieze: Battle of Theseus & the Pallantidai watched by two flanking
//   groups of seated Olympian gods.
// - West frieze: Centauromachy (Lapiths vs Centaurs, including Kaineus).
//
// Interpretive reconstruction: reuses sculpted casts from parthenon-relief.bin
// with Classical polychromy (Egyptian-blue ground, madder-red upper taenia,
// warm Pentelic/ochre/cinnabar figures).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const POLYS = {
  0: [0.88, 0.71, 0.52], // Lapith / hero: warm ochre flesh
  1: [0.76, 0.36, 0.28], // warrior: cinnabar-madder chlamys
  2: [0.34, 0.48, 0.66], // seated Olympian: Egyptian-blue himation
  3: [0.90, 0.75, 0.54], // maiden / figure: golden-ochre peplos
  4: [0.78, 0.40, 0.30], // elder / hero: madder mantle
  5: [0.85, 0.70, 0.52], // fallen warrior / Kaineus
  7: [0.60, 0.42, 0.29], // centaur: chestnut hide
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

function buildRun(figures, isEast, len, h) {
  const parts = [];
  const depth = 0.068;
  const usable = len - 0.50;
  let x = -usable / 2, idx = 0;
  while (x < usable / 2 - 0.25) {
    const norm = (x + usable / 2) / usable;
    let id, w, fh, yaw = 0, mirror = 1, step = 0.52;
    if (isEast) {
      // Flanking groups of seated Olympians watching the central battle
      const d = Math.abs(norm - 0.5);
      mirror = norm < 0.5 ? 1 : -1;
      if (d > 0.23 && d < 0.39) {
        id = 2; fh = 0.86 * h; w = 0.54; yaw = mirror * 0.45; step = 0.64;
      } else {
        const cycle = [0, 1, 5, 0, 1];
        id = cycle[idx % cycle.length];
        fh = id === 5 ? 0.58 * h : 0.90 * h;
        w = id === 5 ? 0.60 : 0.44;
        yaw = mirror * 0.25; step = 0.48;
      }
    } else {
      // West Centauromachy: alternating rearing centaurs & Lapith warriors
      mirror = idx % 2 === 0 ? 1 : -1;
      if (idx % 2 === 0) {
        id = 7; fh = 0.90 * h; w = 0.68; yaw = mirror * 0.14; step = 0.64;
      } else {
        id = idx % 3 === 1 ? 0 : 1;
        fh = 0.88 * h; w = 0.44; yaw = mirror * 0.26; step = 0.48;
      }
    }
    const g = makeFigure(figures, id, fh, w, depth, yaw, mirror);
    if (g) {
      g.translate(x + step * 0.45, -h * 0.48 + fh * 0.5, 0.015);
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

export function buildHephaisteionIonicFriezes(grp, plan, figures) {
  if (!grp || !plan || !figures?.length) return null;
  const friezeH = 0.82;
  const yMid = plan.colH - 0.53; // ~5.18 m, cleanly beneath coffered ceiling
  const len = plan.cw;
  // Clear East doorway consoles (0.30 m projection in temple.js) cleanly.
  const zFront = plan.z1 + 0.31;
  const zBack = plan.z0 - 0.22;

  const fg = new THREE.Group();
  fg.name = 'Hephaisteion:ionic-friezes';

  const bgMat = new THREE.MeshStandardMaterial({ name: 'Hephaisteion:frieze-ground', color: 0x26415c, roughness: 0.86, metalness: 0.0 });
  const taeniaMat = new THREE.MeshStandardMaterial({ name: 'Hephaisteion:frieze-taenia', color: 0x7b3a2e, roughness: 0.82, metalness: 0.0 });
  const sillMat = new THREE.MeshStandardMaterial({ name: 'Hephaisteion:frieze-sill', color: 0xdfd3be, roughness: 0.78, metalness: 0.0 });
  const figMat = new THREE.MeshStandardMaterial({ name: 'Hephaisteion:frieze-figures', vertexColors: true, roughness: 0.62, metalness: 0.02 });

  const bgGeos = [], topGeos = [], botGeos = [];
  for (const w of [
    { name: 'east', isEast: true,  pos: [0, yMid, zFront], rotY: 0 },
    { name: 'west', isEast: false, pos: [0, yMid, zBack],  rotY: Math.PI },
  ]) {
    const m4 = new THREE.Matrix4().makeRotationY(w.rotY).setPosition(w.pos[0], w.pos[1], w.pos[2]);
    const bgD = w.isEast ? 0.35 : 0.26;
    const bg = new THREE.BoxGeometry(len, friezeH, bgD);
    bg.translate(0, 0, -bgD * 0.5 + 0.02);
    bg.applyMatrix4(m4);
    bgGeos.push(bg);

    const topD = w.isEast ? 0.43 : 0.34;
    const top = new THREE.BoxGeometry(len + 0.06, 0.11, topD);
    top.translate(0, friezeH * 0.5 + 0.055, -topD * 0.5 + 0.10);
    top.applyMatrix4(m4);
    topGeos.push(top);

    const botD = w.isEast ? 0.41 : 0.32;
    const bot = new THREE.BoxGeometry(len + 0.06, 0.09, botD);
    bot.translate(0, -friezeH * 0.5 - 0.045, -botD * 0.5 + 0.09);
    bot.applyMatrix4(m4);
    botGeos.push(bot);

    const geo = buildRun(figures, w.isEast, len, friezeH);
    if (geo) {
      const mesh = new THREE.Mesh(geo, figMat);
      mesh.name = `Hephaisteion:frieze-${w.name}`;
      mesh.position.set(w.pos[0], w.pos[1], w.pos[2]);
      mesh.rotation.y = w.rotY;
      mesh.receiveShadow = true;
      mesh.castShadow = false;
      mesh.userData.noMerge = true;
      fg.add(mesh);
    }
  }

  for (const [name, geos, mat] of [
    ['Hephaisteion:frieze-blue-backing', bgGeos, bgMat],
    ['Hephaisteion:frieze-madder-taenia', topGeos, taeniaMat],
    ['Hephaisteion:frieze-lower-moulding', botGeos, sillMat],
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
