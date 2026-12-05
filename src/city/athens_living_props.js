// Living City Infrastructure & Street Furniture for Summer 406 BCE Athens:
//   - Plethousa Agora ("Full Market"): 72 temporary wicker & dyed-linen market stalls (skenai),
//     money-changers' tables (trapezai), stacked Attic amphorae & storage pithoi
//   - Gate Stables, Wagon Parks & Two-Wheeled Carts inside Dipylon, Piraeus, Acharnian & Itonian Gates
//   - Acropolis Votive Statues, Inscribed Decree Stelai, Sacrificial Altars, & Street-Corner Herms
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { marbleMaterial } from '../materials/marble.js';
import { bronzeMaterial, goldMaterial } from '../materials/metal.js';
import { heightAt } from '../world/athens_heightfield.js';
import { THEMISTOCLEAN_WALL_RING, HISTORIC_GATES, distToPolylineWithTangent, ANCIENT_ROADS } from './athens_master_plan.js';
import { mulberry32 } from '../core/rng.js';

function boxG(w, h, d, x, y, z, rx = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rx) g.rotateX(rx);
  g.translate(x, y, z);
  return g.index ? g.toNonIndexed() : g;
}

/** Build ~72 temporary Classical wicker & dyed-linen market booths (skenai) across the open Agora square. */
function buildAgoraMarketStalls() {
  const g = new THREE.Group();
  g.name = 'agora-plethousa-market';
  const rnd = mulberry32(4060930);

  // Larger, dramatic AC Odyssey-inspired draped canvas market shade sails over timber stalls
  const frameGeo = mergeGeometries([
    boxG(0.16, 2.85, 0.16, -2.3, 1.42, -1.6),
    boxG(0.16, 2.85, 0.16, 2.3, 1.42, -1.6),
    boxG(0.16, 2.45, 0.16, -2.3, 1.22, 1.6),
    boxG(0.16, 2.45, 0.16, 2.3, 1.22, 1.6),
    boxG(3.8, 0.95, 1.2, 0, 0.48, 0.45), // merchant counter / trapezai bench
  ], false);
  const canopyGeo = boxG(5.1, 0.10, 3.8, 0, 2.70, 0, 0.12);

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
      if (stalls.some((s) => Math.hypot(x - s.x, z - s.z) < 6.0)) continue;
      stalls.push({ x, z, rotY: c.rot + (rnd() - 0.5) * 0.28 });
      added++;
    }
  }

  const timberMat = marbleMaterial({ variant: 'timber' });
  const linenMat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.88, metalness: 0.0 });
  const dyePalette = [0x1f5678, 0x2b6b8c, 0xb53c2e, 0xd8a138, 0xf2e7d0, 0xe8d4ae, 0x3b607a];

  const frameIM = new THREE.InstancedMesh(frameGeo, timberMat, stalls.length);
  const canopyIM = new THREE.InstancedMesh(canopyGeo, linenMat, stalls.length);
  frameIM.castShadow = true;
  canopyIM.castShadow = true;
  canopyIM.receiveShadow = true;

  // Stacked Attic terracotta amphorae beside every stall
  const amphGeo = new THREE.CylinderGeometry(0.14, 0.24, 0.82, 8);
  amphGeo.translate(0, 0.41, 0);
  const amphIM = new THREE.InstancedMesh(amphGeo, marbleMaterial({ variant: 'terracotta' }), stalls.length * 3);

  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  stalls.forEach((s, i) => {
    const y = heightAt(s.x, s.z);
    dummy.position.set(s.x, y, s.z);
    dummy.rotation.set(0, s.rotY, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    frameIM.setMatrixAt(i, dummy.matrix);
    canopyIM.setMatrixAt(i, dummy.matrix);
    col.setHex(dyePalette[Math.floor(rnd() * dyePalette.length)]);
    canopyIM.setColorAt(i, col);

    for (let k = 0; k < 3; k++) {
      dummy.position.set(s.x + (k - 1) * 0.55 + 1.9, y, s.z + (k % 2) * 0.45);
      dummy.rotation.set(0, k * 1.2, 0);
      dummy.scale.set(0.85 + rnd() * 0.3, 0.85 + rnd() * 0.3, 0.85 + rnd() * 0.3);
      dummy.updateMatrix();
      amphIM.setMatrixAt(i * 3 + k, dummy.matrix);
    }
  });
  canopyIM.instanceColor.needsUpdate = true;
  g.add(frameIM, canopyIM, amphIM);
  return g;
}

/** Build Stables, Water Troughs & Two-Wheeled Attic Carts inside Athens' major gates. */
function buildGateStablesAndCarts() {
  const g = new THREE.Group();
  g.name = 'athens-gate-stables-and-carts';
  const timber = marbleMaterial({ variant: 'timber' });
  const roofMat = marbleMaterial({ variant: 'terracotta' });
  const stone = marbleMaterial({ variant: 'poros' });

  const majorGates = HISTORIC_GATES.filter((gt) => gt.major);
  const cartGeo = mergeGeometries([
    boxG(1.6, 0.7, 2.6, 0, 1.05, 0),
    boxG(0.14, 1.2, 1.2, -0.92, 0.6, 0),
    boxG(0.14, 1.2, 1.2, 0.92, 0.6, 0),
    boxG(0.12, 0.12, 2.2, -0.4, 0.95, 2.2),
    boxG(0.12, 0.12, 2.2, 0.4, 0.95, 2.2),
  ], false);

  const carts = [];
  for (const gt of majorGates) {
    const [gx, gz] = THEMISTOCLEAN_WALL_RING[gt.idx];
    // Push ~26m inward toward city center (0, 0) from gatehouse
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

    const back = new THREE.Mesh(new THREE.BoxGeometry(14.0, 3.6, 0.5), stone);
    back.position.set(0, 1.8, -2.8);
    back.castShadow = true;
    shed.add(back);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.35, 6.8), roofMat);
    roof.position.set(0, 3.9, 0);
    roof.rotation.x = 0.12;
    roof.castShadow = true;
    shed.add(roof);
    for (let p = -6; p <= 6; p += 3) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.4, 0.24), timber);
      post.position.set(p, 1.7, 2.8);
      shed.add(post);
    }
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

/** Build Acropolis votive statues, inscribed decree stelai, Agora horoi & street-corner Herms. */
function buildVotivesHermsAndAltars() {
  const g = new THREE.Group();
  g.name = 'athens-votives-herms-stelai';
  const marble = marbleMaterial({ variant: 'pentelic' });
  const bronze = bronzeMaterial();
  const flameMat = new THREE.MeshBasicNodeMaterial({ color: 0xff9a33 });

  // 1. Acropolis Panathenaic Way votive statues & decree stelai (dense sacred forest of offerings!)
  const acropolisSpots = [
    [-118, -28], [-108, -20], [-95, -18], [-82, -24], [-68, -22], [-56, -26],
    [-42, -28], [-28, -32], [-12, -34], [8, -32], [28, -26], [42, -18],
    [-78, -44], [-55, -52], [-38, -46], [22, -46],
  ];
  const baseGeo = new THREE.BoxGeometry(1.1, 1.35, 1.1);
  const figGeo = new THREE.CylinderGeometry(0.24, 0.30, 1.95, 10);
  const baseIM = new THREE.InstancedMesh(baseGeo, marble, acropolisSpots.length);
  const figIM = new THREE.InstancedMesh(figGeo, bronze, acropolisSpots.length);
  baseIM.castShadow = true;
  figIM.castShadow = true;

  const dummy = new THREE.Object3D();
  acropolisSpots.forEach(([x, z], i) => {
    const y = heightAt(x, z);
    dummy.position.set(x, y + 0.65, z);
    dummy.rotation.set(0, i * 0.6, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    baseIM.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, y + 2.25, z);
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
    boxG(0.42, 1.55, 0.36, 0, 0.78, 0),
    boxG(0.32, 0.36, 0.32, 0, 1.72, 0),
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
  const bowlGeo = new THREE.CylinderGeometry(0.65, 0.35, 1.1, 10);
  const flameGeo = new THREE.ConeGeometry(0.42, 0.95, 8);
  for (const [x, z, yOff] of brazierSpots) {
    const y = heightAt(x, z) + yOff;
    const b = new THREE.Mesh(bowlGeo, bronze);
    b.position.set(x, y + 0.55, z);
    g.add(b);
    const f = new THREE.Mesh(flameGeo, flameMat);
    f.position.set(x, y + 1.45, z);
    g.add(f);
  }

  return g;
}

export function buildAthensLivingProps() {
  const root = new THREE.Group();
  root.name = 'athens-406bce-living-props';
  root.add(buildAgoraMarketStalls());
  root.add(buildGateStablesAndCarts());
  root.add(buildVotivesHermsAndAltars());
  return root;
}
