// The Ionic frieze of the Parthenon, about 160 m round the cella: the procession to Athena.
// East side: nine blocks, carved and painted in pipeline/parthenon_frieze after the stones, the drawings of 1674 and the
// catalogue of A. H. Smith (1892). Block V, the gods and the robe, is the best of them and keeps its full shape for longer.
// Who stands where, and what is conjectural, block by block: data/history/parthenon-sculpture.json.
// West, north and south still carry the older casts, in an order of our own, until their blocks are carved; the first one that
// is, West II with two riders, stands in its place among them.
// Blue ground and traces of paint: Verri et al., Antiquity 97 (2023).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lists, placeRelief } from '../sculpt/relief-library.js';

// Its neighbours in the order: the field of a gable and the metopes, read from the same plan.
export { gableField, metopeFields } from './temple.js';

/**
 * Where the frieze runs, in temple metres above the stylobate; the sources stand with the plan (parthenon.js).
 * On the long sides it crowns the cella wall, on the fronts it stands on the architrave of the porch columns.
 * x, z: planes of its ground, 21.18 m long on the fronts and 58.50 m on the sides, 159.4 m round, four corners with
 * no gap. The ground lies `cut` behind the face of the wall, so the highest relief ends flush with that; the stone
 * behind is 12 mm deeper still.
 */
export function friezeSeat({ cw, zPorchF, porchBeam, frieze: { foot, top, cut } }) {
  const x = cw / 2 - cut, z = zPorchF + porchBeam / 2 - cut;
  return { foot, top, height: top - foot, x, z, cut, length: 4 * (x + z) };
}

// The carved blocks, left to right as the eye meets them, and their lengths in metres. Block V is as long as the stone, 4.42 m.
// Smith gives no length for the others, only the whole front (69 ft 6 in, 21.18 m): theirs are taken from the museums'
// photographs, and the spaces between their figures drawn together by 3.4 in a hundred so that all end at the corners.
// Files: assets/reliefs/NAME; `parthenon` is the list with their common picture for the distance.
export const friezeBlocks = Object.freeze({
  east: [.599, 1.179, 3.131, 3.333, 4.42, 4.28, 2.019, 1.546, .676].map((w, i) => ({ name: `pf-e${i + 1}`, w, size: i > 2 && i < 6 ? 6 : 3 })),
});
// Single blocks in the row of casts: `at` metres from the left corner. West II, two riders, stands beside the one marshal of
// block I at the north corner; the width of block I is our estimate.
export const friezeFinds = Object.freeze({ west: [{ name: 'pf-w2', w: 1.72, at: .62, size: 6 }] });
// The blue of the ground on all four sides: that of block V, which the packer writes here (pipeline/parthenon_frieze/block.py).
export const GROUND = 0x7b8f9d;
if (!lists.includes('parthenon')) lists.push('parthenon');

const SIDES = { east: [0, 0, 1], west: [Math.PI, 0, -1], north: [Math.PI / 2, 1, 0], south: [-Math.PI / 2, -1, 0] };
// One block with its middle u metres right of the middle of the side, its ground in the plane of the seat.
// Nobody stands nearer than ten metres: near shape to 12.6 m, middle shape to 42 m, then one picture for all.
// The blocks with the gods and West II have twice that reach: every fold is shape to 25 m, light mesh and slope picture go to 84 m.
function layBlock(parent, side, seat, b, u, wide = 1) {
  const [ry, fx, fz] = SIDES[side];
  return placeRelief({ name: b.name, parent, x: fx * seat.x + Math.cos(ry) * u, y: seat.foot, z: fz * seat.z - Math.sin(ry) * u, ry, wide, size: b.size, cast: false, worn: -.55 });
}
/** Lays the blocks of one side edge to edge from corner to corner, on the ground plane of the seat. */
export function layBlocks(parent, side, seat) {
  const blocks = friezeBlocks[side], length = 2 * (SIDES[side][2] ? seat.x : seat.z);
  const wide = length / blocks.reduce((n, b) => n + b.w, 0);
  if (Math.abs(wide - 1) > .004) throw Error(`the ${side} side is ${length.toFixed(2)} m long, its blocks do not fit`);
  let at = -length / 2;
  return blocks.map(b => {
    const u = at + b.w * wide / 2; at += b.w * wide;
    return layBlock(parent, side, seat, b, u, wide);
  });
}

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
  const taken = friezeFinds[wallName] || [], free = (a, b) => taken.every(f => b < f.at - len / 2 || a > f.at + f.w - len / 2);
  const parts = [];
  const depth = 0.068;
  const margin = 0.06;
  const usable = len - margin * 2;
  let x = -usable / 2;
  let idx = 0;

  while (x < usable / 2 - 0.35) {
    const norm = (x + usable / 2) / usable; // 0..1 along wall
    let id, w, h, yaw = 0, mirror = 1, step = 0.72, tint = 1.0;

    if (wallName === 'west') {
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
      // Both long sides move from the west to the east: to the viewer's left on the north, to his right on the south.
      const north = wallName === 'north', along = north ? 1 - norm : norm;
      mirror = north ? -1 : 1;
      if (along < 0.52) {
        // Galloping cavalry ranks (tight overlap, dynamic forward surge)
        id = idx % 3 === 0 ? 0 : 6;
        if (id === 6) { h = 0.90 * friezeH; w = 1.10; yaw = mirror * 0.10; step = 0.82; }
        else          { h = 0.86 * friezeH; w = 0.48; yaw = mirror * 0.24; step = 0.46; }
      } else if (along < 0.72) {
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

    const mid = x + step * 0.45, g = free(mid - w / 2, mid + w / 2) && makeReliefFigure(figures, id, h, w, depth, yaw, mirror, tint);
    if (g) {
      g.translate(x + step * 0.45, -friezeH * 0.48 + h * 0.5, 0.004);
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
  const seat = friezeSeat(plan), friezeH = seat.height;
  const yMid = seat.foot + friezeH / 2;

  const friezeGrp = new THREE.Group();
  friezeGrp.name = 'Parthenon:panathenaic-frieze';

  // Continuous Egyptian-blue ground. The mouldings below and above belong to parthenon-ceiling.js.
  const bgMat = new THREE.MeshStandardMaterial({
    name: 'Parthenon:frieze-ground',
    color: GROUND, // seen from the steps the former dark one swallowed whoever stood in the shade
    roughness: 0.86,
    metalness: 0.0,
  });
  const figMat = new THREE.MeshStandardMaterial({
    name: 'Parthenon:frieze-figures',
    vertexColors: true,
    roughness: 0.62,
    metalness: 0.02,
  });

  const bgGeos = [];
  const walls = [
    { name: 'east',  len: 2 * seat.x, pos: [0, yMid, seat.z],  rotY: 0 },
    { name: 'west',  len: 2 * seat.x, pos: [0, yMid, -seat.z], rotY: Math.PI },
    { name: 'north', len: 2 * seat.z, pos: [seat.x, yMid, 0],  rotY: Math.PI * 0.5 },
    { name: 'south', len: 2 * seat.z, pos: [-seat.x, yMid, 0], rotY: -Math.PI * 0.5 },
  ];

  for (const w of walls) {
    const m4 = new THREE.Matrix4()
      .makeRotationY(w.rotY)
      .setPosition(w.pos[0], w.pos[1], w.pos[2]);

    // Each side runs from corner to corner, its face in the plane of the seat. Carved blocks bring their own ground:
    // behind them it stands back, and shows only until their files are there.
    const carved = !!friezeBlocks[w.name];
    const finds = friezeFinds[w.name] || [], back = (a, b, z) => {
      if (b - a < 1e-3) return;
      const bg = new THREE.BoxGeometry(b - a, friezeH, 0.05);
      bg.translate((a + b) / 2, 0, z);
      bg.applyMatrix4(m4);
      bgGeos.push(bg);
    };
    if (carved) { back(-w.len / 2, w.len / 2, -0.034); layBlocks(friezeGrp, w.name, seat); continue; }
    let from = -w.len / 2;
    for (const f of finds) {
      const a = f.at - w.len / 2;
      back(from, a, -0.025); back(a, a + f.w, -0.034); from = a + f.w;
      layBlock(friezeGrp, w.name, seat, f, a + f.w / 2);
    }
    back(from, w.len / 2, -0.025);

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

  friezeGrp.add(mBg);
  grp.add(friezeGrp);
  return friezeGrp;
}
