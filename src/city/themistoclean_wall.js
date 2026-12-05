// Themistoclean City Wall (~6.5 km circuit), 9 Historic Gates, Square Towers & Long Walls to Piraeus
// Historically grounded 406 BCE construction: rough stone socle + plastered sun-dried mudbrick ramparts,
// timber battlements, double-tower gates, and wartime refugee lean-tos inside the Long Walls (Thucydides 2.17).
import * as THREE from 'three/webgpu';
import { marbleMaterial } from '../materials/marble.js';
import { bronzeMaterial } from '../materials/metal.js';
import { heightAt } from '../world/athens_heightfield.js';
import { THEMISTOCLEAN_WALL_RING, HISTORIC_GATES, LONG_WALLS } from './athens_master_plan.js';
import { mulberry32 } from '../core/rng.js';

/** Build a terrain-following fortified curtain wall with stone socle, mudbrick rampart, battlements & towers. */
function buildFortificationPolyline(pts, { closed = false, gateIndices = new Map(), towerSpacing = 58, wallH = 7.2, thick = 3.2, name = 'wall' }) {
  const group = new THREE.Group();
  group.name = name;

  const socleMat = marbleMaterial({ variant: 'limestone' });
  const mudbrickMat = marbleMaterial({ variant: 'mudbrick' });
  const porosMat = marbleMaterial({ variant: 'poros' });
  const roofMat = marbleMaterial({ variant: 'terracotta' });
  const timberMat = marbleMaterial({ variant: 'timber' });

  const segTransforms = [];
  const towerTransforms = [];
  const gateSpecs = [];

  const nSegs = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < nSegs; i++) {
    const p0 = pts[i];
    const p1 = pts[(i + 1) % pts.length];
    const dx = p1[0] - p0[0], dz = p1[1] - p0[1];
    const totalLen = Math.hypot(dx, dz);
    const rotY = -Math.atan2(dz, dx);

    const gate0 = gateIndices.get(i);
    const gate1 = gateIndices.get((i + 1) % pts.length);
    const startSkip = gate0 ? gate0.width * 0.65 : 0;
    const endSkip = gate1 ? gate1.width * 0.65 : 0;
    const usable = totalLen - startSkip - endSkip;

    if (gate0) {
      gateSpecs.push({ x: p0[0], z: p0[1], rotY, gate: gate0 });
    }
    if (usable < 4) continue;

    // Subdivide wall curtain into ~18m terrain-following blocks so it hugs hills & valleys seamlessly
    const steps = Math.max(1, Math.ceil(usable / 18.0));
    const stepLen = usable / steps;
    let distSinceTower = towerSpacing * 0.5;

    for (let s = 0; s < steps; s++) {
      const dMid = startSkip + (s + 0.5) * stepLen;
      const t = dMid / totalLen;
      const mx = p0[0] + dx * t;
      const mz = p0[1] + dz * t;
      const y = heightAt(mx, mz);
      segTransforms.push({ x: mx, y, z: mz, rotY, len: stepLen + 0.8 });

      distSinceTower += stepLen;
      if (distSinceTower >= towerSpacing && s < steps - 1) {
        distSinceTower = 0;
        towerTransforms.push({ x: mx, y, z: mz, rotY });
      }
    }
  }

  // Instanced curtain wall segments (stone socle + mudbrick rampart + parapet)
  const dummy = new THREE.Object3D();
  const socleGeo = new THREE.BoxGeometry(1, 7.0, thick + 0.5);
  const rampartGeo = new THREE.BoxGeometry(1, wallH, thick);
  const parapetGeo = new THREE.BoxGeometry(1, 1.35, 0.75);

  const socleIM = new THREE.InstancedMesh(socleGeo, socleMat, segTransforms.length);
  const rampartIM = new THREE.InstancedMesh(rampartGeo, mudbrickMat, segTransforms.length);
  const parapetIM = new THREE.InstancedMesh(parapetGeo, mudbrickMat, segTransforms.length);
  rampartIM.castShadow = true;
  rampartIM.receiveShadow = true;
  socleIM.receiveShadow = true;

  segTransforms.forEach((s, idx) => {
    dummy.position.set(s.x, s.y - 1.5, s.z);
    dummy.rotation.set(0, s.rotY, 0);
    dummy.scale.set(s.len, 1, 1);
    dummy.updateMatrix();
    socleIM.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(s.x, s.y + 2.0 + wallH * 0.5, s.z);
    dummy.updateMatrix();
    rampartIM.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(s.x, s.y + 2.0 + wallH + 0.65, s.z);
    dummy.updateMatrix();
    parapetIM.setMatrixAt(idx, dummy.matrix);
  });
  group.add(socleIM, rampartIM, parapetIM);

  // Instanced square defensive watchtowers with pitched terracotta roofs
  if (towerTransforms.length > 0) {
    const tBodyGeo = new THREE.BoxGeometry(6.8, wallH + 6.5, 6.8);
    const tRoofGeo = new THREE.ConeGeometry(5.3, 2.4, 4);
    tRoofGeo.rotateY(Math.PI / 4);
    const tBodyIM = new THREE.InstancedMesh(tBodyGeo, porosMat, towerTransforms.length);
    const tRoofIM = new THREE.InstancedMesh(tRoofGeo, roofMat, towerTransforms.length);
    tBodyIM.castShadow = true;
    tBodyIM.receiveShadow = true;
    tRoofIM.castShadow = true;

    towerTransforms.forEach((t, idx) => {
      dummy.position.set(t.x, t.y + (wallH + 6.5) * 0.5 - 2.2, t.z);
      dummy.rotation.set(0, t.rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      tBodyIM.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(t.x, t.y + wallH + 5.5, t.z);
      dummy.updateMatrix();
      tRoofIM.setMatrixAt(idx, dummy.matrix);
    });
    group.add(tBodyIM, tRoofIM);
  }

  // Monumental Double-Tower Gatehouses at each historic Athens gate
  for (const gs of gateSpecs) {
    const g = new THREE.Group();
    g.name = `gate-${gs.gate.id}`;
    const y = heightAt(gs.x, gs.z);
    g.position.set(gs.x, y, gs.z);
    g.rotation.y = gs.rotY;

    const gw = gs.gate.width;
    const tw = gs.gate.major ? 7.8 : 6.0;
    const th = gs.gate.major ? 14.5 : 12.0;

    // Flanking twin stone gate towers
    for (const side of [-1, 1]) {
      const tx = side * (gw * 0.5 + tw * 0.45);
      const tower = new THREE.Mesh(new THREE.BoxGeometry(tw, th + 5, tw + 1.5), porosMat);
      tower.position.set(tx, th * 0.5 - 2.5, 0);
      tower.castShadow = true;
      tower.receiveShadow = true;
      g.add(tower);

      const roof = new THREE.Mesh(new THREE.ConeGeometry(tw * 0.78, 2.8, 4), roofMat);
      roof.rotation.y = Math.PI / 4;
      roof.position.set(tx, th + 1.4, 0);
      roof.castShadow = true;
      g.add(roof);
    }

    // Overhead bridge / lintel gallery spanning the gate passage
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(gw + 2.0, 3.6, 6.2), porosMat);
    lintel.position.set(0, 8.2, 0);
    lintel.castShadow = true;
    g.add(lintel);

    // Open bronze-studded timber gate doors swung inward inside passage
    for (const side of [-1, 1]) {
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.45, 6.2, gw * 0.42), timberMat);
      door.position.set(side * (gw * 0.48), 3.1, -gw * 0.22);
      g.add(door);
    }
    group.add(g);
  }

  return group;
}

/** Build wartime 406 BCE refugee lean-tos & shanties sheltering inside the Long Walls corridor (Thucydides 2.17). */
function buildLongWallsRefugeeShelters() {
  const group = new THREE.Group();
  group.name = 'long-walls-refugee-shelters';
  const rnd = mulberry32(4060217);

  const wallMat = marbleMaterial({ variant: 'timber' });
  const thatchMat = marbleMaterial({ variant: 'mudbrick' });
  const count = 90;

  const baseGeo = new THREE.BoxGeometry(4.2, 2.5, 3.4);
  const roofGeo = new THREE.BoxGeometry(4.6, 0.28, 3.9);
  const baseIM = new THREE.InstancedMesh(baseGeo, wallMat, count);
  const roofIM = new THREE.InstancedMesh(roofGeo, thatchMat, count);
  baseIM.castShadow = true;

  const dummy = new THREE.Object3D();
  const north = LONG_WALLS.north;
  const south = LONG_WALLS.south;

  for (let i = 0; i < count; i++) {
    // Cluster shelters along the first 1.5 km closest to Athens Piraeus Gate
    const useNorth = i % 2 === 0;
    const pts = useNorth ? north : south;
    const segIdx = i % 2;
    const t = rnd();
    const p0 = pts[segIdx], p1 = pts[segIdx + 1];
    const dx = p1[0] - p0[0], dz = p1[1] - p0[1];
    const len = Math.hypot(dx, dz);
    const nx = -dz / len, nz = dx / len;
    const inward = useNorth ? -1 : 1; // Tuck inside the protected corridor!
    const offset = (5.5 + rnd() * 6.0) * inward;
    const x = p0[0] + dx * t + nx * offset;
    const z = p0[1] + dz * t + nz * offset;
    const y = heightAt(x, z);
    const rotY = -Math.atan2(dz, dx) + (rnd() - 0.5) * 0.22;
    const s = 0.78 + rnd() * 0.52;

    dummy.position.set(x, y + 1.1 * s, z);
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    baseIM.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, y + 2.4 * s, z);
    dummy.rotation.set(0.16, rotY, 0);
    dummy.updateMatrix();
    roofIM.setMatrixAt(i, dummy.matrix);
  }
  group.add(baseIM, roofIM);
  return group;
}

export function buildAthensFortifications() {
  const root = new THREE.Group();
  root.name = 'athens-406bce-fortifications';

  const gateMap = new Map(HISTORIC_GATES.map((g) => [g.idx, g]));

  // 1. ~6.5 km Themistoclean City Wall + 9 Historic Gates + Towers
  root.add(buildFortificationPolyline(THEMISTOCLEAN_WALL_RING, {
    closed: true,
    gateIndices: gateMap,
    towerSpacing: 56,
    wallH: 7.4,
    thick: 3.2,
    name: 'themistoclean-city-wall',
  }));

  // 2. North, Middle/South & Phaleric Long Walls stretching SW to Piraeus & Phaleron!
  root.add(buildFortificationPolyline(LONG_WALLS.north, {
    closed: false, towerSpacing: 95, wallH: 8.2, thick: 3.6, name: 'long-wall-north',
  }));
  root.add(buildFortificationPolyline(LONG_WALLS.south, {
    closed: false, towerSpacing: 95, wallH: 8.2, thick: 3.6, name: 'long-wall-south',
  }));
  root.add(buildFortificationPolyline(LONG_WALLS.phaleric, {
    closed: false, towerSpacing: 120, wallH: 7.0, thick: 3.2, name: 'long-wall-phaleric',
  }));

  // 3. Wartime 406 BCE refugee lean-tos sheltering between the Long Walls
  root.add(buildLongWallsRefugeeShelters());

  return root;
}
