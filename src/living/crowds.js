// Living Classical Athenian Citizens (~850 Animated NPCs in 2 WebGPU InstancedMesh Draw Calls!)
// Populates arterial roads (Panathenaic Way, Piraeus Road, Street of Marble Workers, Tripods, Peripatos),
// Plethousa Agora market crowds, Socratic philosophical circles (Stoa of Zeus, Royal Stoa, Simon's Shop),
// Pnyx Phase I Assembly, and Acropolis pilgrims ascending to the Parthenon.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { heightAt } from '../world/athens_heightfield.js';
import { ANCIENT_ROADS } from '../city/athens_master_plan.js';
import { mulberry32 } from '../core/rng.js';

/** Sample position & facing along a polyline at normalized parameter u in [0, 1]. */
function samplePolyline(pts, cumLens, totalLen, u) {
  const target = Math.max(0, Math.min(totalLen, u * totalLen));
  let i = 0;
  while (i < cumLens.length - 2 && cumLens[i + 1] < target) i++;
  const segLen = Math.max(1e-4, cumLens[i + 1] - cumLens[i]);
  const t = (target - cumLens[i]) / segLen;
  const x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t;
  const z = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t;
  const dx = pts[i + 1][0] - pts[i][0], dz = pts[i + 1][1] - pts[i][1];
  const inv = 1 / (Math.hypot(dx, dz) || 1);
  return { x, z, tx: dx * inv, tz: dz * inv };
}

function precomputeRoad(road) {
  const cum = [0];
  let total = 0;
  for (let i = 0; i < road.pts.length - 1; i++) {
    total += Math.hypot(road.pts[i + 1][0] - road.pts[i][0], road.pts[i + 1][1] - road.pts[i][1]);
    cum.push(total);
  }
  return { road, cum, total };
}

export function buildAthensCrowds(engine) {
  const group = new THREE.Group();
  group.name = 'athens-406bce-living-citizens';
  const rnd = mulberry32(40603991);

  const agents = [];

  // 1. Road Walkers (~420 citizens streaming along major arteries!)
  const walkerRoads = [
    { id: 'panathenaic_way', count: 130 },
    { id: 'street_of_marble_workers', count: 65 },
    { id: 'peripatos', count: 60 },
    { id: 'street_of_tripods', count: 45 },
    { id: 'sacred_way', count: 35 },
    { id: 'demosion_sema', count: 35 },
    { id: 'acharnian_road', count: 25 },
    { id: 'itonian_road', count: 25 },
  ];
  for (const wr of walkerRoads) {
    const r = ANCIENT_ROADS.find((x) => x.id === wr.id);
    if (!r) continue;
    const pre = precomputeRoad(r);
    for (let i = 0; i < wr.count; i++) {
      agents.push({
        kind: 'walker',
        pre,
        u: rnd(),
        dir: rnd() < 0.5 ? 1 : -1,
        speed: (1.15 + rnd() * 0.65) / Math.max(pre.total, 1),
        laneOffset: (rnd() - 0.5) * (r.width * 0.62),
        phase: rnd() * Math.PI * 2,
        scale: 0.92 + rnd() * 0.16,
      });
    }
  }

  // 2. Agora Market Crowds & Shoppers (~220 citizens in Plethousa Agora!)
  const marketCenters = [
    [-355, -455, 32], [-340, -380, 38], [-290, -340, 28], [-375, -335, 24],
  ];
  for (let i = 0; i < 220; i++) {
    const [cx, cz, rad] = marketCenters[i % marketCenters.length];
    const ang = rnd() * Math.PI * 2;
    const dist = Math.sqrt(rnd()) * rad;
    agents.push({
      kind: 'wander',
      cx: cx + Math.cos(ang) * dist,
      cz: cz + Math.sin(ang) * dist,
      wanderR: 1.2 + rnd() * 2.4,
      phase: rnd() * Math.PI * 2,
      speed: 0.4 + rnd() * 0.7,
      scale: 0.90 + rnd() * 0.18,
    });
  }

  // 3. Philosophical Circles (Socrates at Stoa of Zeus, Royal Stoa, Simon's Shop, Ilissos Plane Tree!)
  const socraticCircles = [
    { cx: -386, cz: -480, count: 14, r: 4.0 }, // Stoa of Zeus Eleutherios (Socrates & interlocutors)
    { cx: -374, cz: -506, count: 10, r: 3.5 }, // Royal Stoa (Euthyphro encounter)
    { cx: -434, cz: -332, count: 10, r: 3.2 }, // Shop of Simon the Shoemaker
    { cx: 710, cz: 416, count: 4, r: 2.2 },    // Ilissos plane tree (Socrates & Phaedrus)
  ];
  for (const sc of socraticCircles) {
    for (let i = 0; i < sc.count; i++) {
      const a = (i / sc.count) * Math.PI * 2;
      agents.push({
        kind: 'circle',
        x: sc.cx + Math.cos(a) * sc.r,
        z: sc.cz + Math.sin(a) * sc.r,
        yaw: Math.atan2(-Math.cos(a), -Math.sin(a)), // Facing inward toward speaker!
        phase: rnd() * Math.PI * 2,
        scale: 0.95 + rnd() * 0.12,
      });
    }
  }

  // 4. Pnyx Phase I Democratic Assembly (~90 citizens seated on bedrock facing NNE toward bema!)
  for (let i = 0; i < 90; i++) {
    const x = -639 + (rnd() - 0.5) * 44;
    const z = -7 + (rnd() - 0.25) * 30;
    agents.push({
      kind: 'circle',
      x, z, yaw: 0.42, // Facing NNE toward orator at lower retaining wall
      phase: rnd() * Math.PI * 2,
      scale: 0.88 + rnd() * 0.14,
    });
  }

  // 5. Acropolis Sanctuary Worshippers & Panathenaic Pilgrims (~80 citizens around Parthenon & Propylaea)
  const acroZones = [[-115, -24, 24], [-55, -18, 28], [-10, -35, 22], [12, -54, 14]];
  for (let i = 0; i < 80; i++) {
    const [cx, cz, rad] = acroZones[i % acroZones.length];
    const a = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd()) * rad;
    agents.push({
      kind: 'wander',
      cx: cx + Math.cos(a) * d,
      cz: cz + Math.sin(a) * d,
      wanderR: 1.0 + rnd() * 2.5,
      phase: rnd() * Math.PI * 2,
      speed: 0.35 + rnd() * 0.45,
      scale: 0.92 + rnd() * 0.15,
    });
  }

  // Articulated Classical draped chiton + shoulder himation silhouette (2 draw calls for 850 citizens!)
  const skirt = new THREE.CylinderGeometry(0.18, 0.28, 0.92, 8); skirt.translate(0, 0.52, 0);
  const torso = new THREE.CylinderGeometry(0.24, 0.19, 0.54, 8); torso.translate(0, 1.18, 0);
  const cloak = new THREE.BoxGeometry(0.50, 0.44, 0.24); cloak.rotateZ(0.18); cloak.translate(-0.04, 1.16, -0.02);
  const robeGeo = mergeGeometries([skirt.toNonIndexed(), torso.toNonIndexed(), cloak.toNonIndexed()], false);

  const head = new THREE.SphereGeometry(0.15, 8, 6); head.translate(0, 1.62, 0);
  const legL = new THREE.CylinderGeometry(0.06, 0.05, 0.35, 5); legL.translate(-0.09, 0.17, 0);
  const legR = new THREE.CylinderGeometry(0.06, 0.05, 0.35, 5); legR.translate(0.09, 0.17, 0);
  const armL = new THREE.CylinderGeometry(0.055, 0.045, 0.52, 5); armL.rotateZ(0.22); armL.translate(-0.26, 1.12, 0.04);
  const armR = new THREE.CylinderGeometry(0.055, 0.045, 0.52, 5); armR.rotateZ(-0.22); armR.translate(0.26, 1.12, 0.04);
  const headGeo = mergeGeometries([head.toNonIndexed(), legL.toNonIndexed(), legR.toNonIndexed(), armL.toNonIndexed(), armR.toNonIndexed()], false);

  const robeMat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.86, metalness: 0.0 });
  const skinMat = new THREE.MeshStandardNodeMaterial({ color: 0xc99672, roughness: 0.72, metalness: 0.0 });

  const robeIM = new THREE.InstancedMesh(robeGeo, robeMat, agents.length);
  const headIM = new THREE.InstancedMesh(headGeo, skinMat, agents.length);
  robeIM.castShadow = true;

  // Authentic 5th-century BCE Attic clothing dyes (unbleached wool, ochre, madder red, saffron, indigo, olive)
  const garmentPalette = [
    0xebe2d0, 0xe3d6be, 0xd8c7a8, 0xb54434, 0xc98a2e,
    0x375274, 0x6c7548, 0x8a4d3b, 0xf2ece0, 0x7b634b,
  ];
  const col = new THREE.Color();
  for (let i = 0; i < agents.length; i++) {
    col.setHex(garmentPalette[Math.floor(rnd() * garmentPalette.length)]);
    robeIM.setColorAt(i, col);
  }
  robeIM.instanceColor.needsUpdate = true;

  const dummy = new THREE.Object3D();
  const updateCrowds = (t) => {
    for (let i = 0; i < agents.length; i++) {
      const a = agents[i];
      let x, z, yaw, bob = 0;
      if (a.kind === 'walker') {
        let u = (a.u + t * a.speed * a.dir) % 1;
        if (u < 0) u += 1;
        const p = samplePolyline(a.pre.road.pts, a.pre.cum, a.pre.total, u);
        // Perpendicular lane offset
        x = p.x - p.tz * a.laneOffset;
        z = p.z + p.tx * a.laneOffset;
        yaw = Math.atan2(p.tx * a.dir, p.tz * a.dir);
        bob = Math.abs(Math.sin(t * 6.2 + a.phase)) * 0.07;
      } else if (a.kind === 'wander') {
        const ang = t * a.speed + a.phase;
        x = a.cx + Math.cos(ang) * a.wanderR;
        z = a.cz + Math.sin(ang * 0.8) * a.wanderR;
        yaw = ang + Math.PI * 0.5;
        bob = Math.abs(Math.sin(t * 4.5 + a.phase)) * 0.05;
      } else {
        x = a.x;
        z = a.z;
        yaw = a.yaw + Math.sin(t * 0.8 + a.phase) * 0.15;
        bob = 0;
      }
      const y = heightAt(x, z);
      dummy.position.set(x, y + bob, z);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(a.scale, a.scale, a.scale);
      dummy.updateMatrix();
      robeIM.setMatrixAt(i, dummy.matrix);
      headIM.setMatrixAt(i, dummy.matrix);
    }
    robeIM.instanceMatrix.needsUpdate = true;
    headIM.instanceMatrix.needsUpdate = true;
  };

  updateCrowds(0);
  if (engine) engine.onUpdate((t) => updateCrowds(t));

  group.add(robeIM, headIM);
  console.log(`[living] populated ${agents.length} animated Classical Athenian citizens.`);
  return { group, citizenCount: agents.length };
}
