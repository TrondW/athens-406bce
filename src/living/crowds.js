// Living Classical Athenian Citizens (~850 Animated NPCs in 4 WebGPU InstancedMesh Draw Calls!)
// Populates arterial roads (Panathenaic Way, Piraeus Road, Street of Marble Workers, Tripods, Peripatos),
// Plethousa Agora market crowds, Socratic philosophical circles (Stoa of Zeus, Royal Stoa, Simon's Shop),
// Pnyx Phase I Assembly, and Acropolis pilgrims ascending to the Parthenon.
import * as THREE from 'three/webgpu';
import {
  vec3, float, uv, positionLocal, positionWorld, time, instancedBufferAttribute,
  mix, smoothstep, clamp, abs, sin, cos, bumpMap, mx_noise_float,
} from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { heightAt } from '../world/athens_heightfield.js';
import { ANCIENT_ROADS } from '../city/athens_master_plan.js';
import { mulberry32 } from '../core/rng.js';

function nonIdx(g) {
  const out = g.index ? g.toNonIndexed() : g;
  if (!out.getAttribute('normal')) out.computeVertexNormals();
  return out;
}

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

/**
 * Build sculpted Classical draped Chiton geometry via LatheGeometry:
 * Flared lower pleated skirt -> gently cinched waist -> bloused kolpos torso -> draped shoulder yoke.
 */
function buildChitonGeo() {
  const pts = [
    new THREE.Vector2(0.245, 0.24), // hem at lower calf
    new THREE.Vector2(0.230, 0.42),
    new THREE.Vector2(0.205, 0.66),
    new THREE.Vector2(0.175, 0.88), // hip
    new THREE.Vector2(0.155, 1.00), // cinched waist belt (zone)
    new THREE.Vector2(0.188, 1.08), // soft bloused kolpos overhang
    new THREE.Vector2(0.195, 1.24), // chest
    new THREE.Vector2(0.215, 1.38), // broad draped shoulders
    new THREE.Vector2(0.115, 1.44), // neckline
  ];
  const lathe = new THREE.LatheGeometry(pts, 10);
  // Subtle natural front-to-back anatomical flattening (wider across shoulders X than chest depth Z)
  lathe.scale(1.06, 1.0, 0.78);
  return nonIdx(lathe);
}

/**
 * Build sculpted asymmetric Classical Himation cloak geometry:
 * Swept diagonally from left shoulder across chest/back and draped down to mid-thigh.
 */
function buildHimationGeo() {
  const parts = [];
  // Swept diagonal torso wrap (slightly larger than chiton so zero z-fighting!)
  const wrapPts = [
    new THREE.Vector2(0.228, 0.56),
    new THREE.Vector2(0.215, 0.78),
    new THREE.Vector2(0.205, 0.98),
    new THREE.Vector2(0.222, 1.18),
    new THREE.Vector2(0.208, 1.34),
  ];
  const wrap = new THREE.LatheGeometry(wrapPts, 9, Math.PI * 0.12, Math.PI * 1.58);
  wrap.scale(1.08, 1.0, 0.84);
  // Tilt wrap slightly for authentic diagonal himation drape across one shoulder
  wrap.rotateZ(0.16);
  wrap.translate(-0.02, 0.02, 0.0);
  parts.push(nonIdx(wrap));

  // Left-shoulder draped overfall sash & back cape fold
  const sash = new THREE.CylinderGeometry(0.085, 0.125, 0.86, 8);
  sash.scale(1.25, 1.0, 0.55);
  sash.rotateZ(0.22);
  sash.rotateX(-0.08);
  sash.translate(-0.14, 1.06, -0.05);
  parts.push(nonIdx(sash));

  // Soft shoulder roll collar crossing chest diagonally
  const roll = new THREE.CylinderGeometry(0.055, 0.062, 0.44, 7);
  roll.rotateZ(1.18);
  roll.translate(0.0, 1.24, 0.13);
  parts.push(nonIdx(roll));

  return mergeGeometries(parts, false);
}

/**
 * Build cleanly proportioned human head, neck, forearms/hands & lower legs/sandaled feet.
 */
function buildBodySkinGeo() {
  const parts = [];
  // Oval sculpted head (slightly elongated vertically for natural proportions)
  const head = new THREE.SphereGeometry(0.115, 10, 8);
  head.scale(0.92, 1.12, 1.0);
  head.translate(0, 1.62, 0.01);
  parts.push(nonIdx(head));

  // Slender neck connecting head to chiton neckline
  const neck = new THREE.CylinderGeometry(0.052, 0.058, 0.14, 7);
  neck.translate(0, 1.48, 0.0);
  parts.push(nonIdx(neck));

  // Tapered lower legs & sandaled feet peeking below chiton hem
  for (const sx of [-1, 1]) {
    const leg = new THREE.CylinderGeometry(0.056, 0.042, 0.34, 7);
    leg.translate(sx * 0.085, 0.17, 0);
    parts.push(nonIdx(leg));

    const foot = new THREE.BoxGeometry(0.085, 0.045, 0.16);
    foot.translate(sx * 0.085, 0.022, 0.035);
    parts.push(nonIdx(foot));
  }

  // Left arm (slightly tucked holding himation fold) & right arm (natural stride/gesture pose)
  const armL = new THREE.CylinderGeometry(0.048, 0.038, 0.50, 7);
  armL.rotateZ(0.16);
  armL.rotateX(0.18);
  armL.translate(-0.23, 1.14, 0.05);
  parts.push(nonIdx(armL));

  const armR = new THREE.CylinderGeometry(0.048, 0.038, 0.52, 7);
  armR.rotateZ(-0.18);
  armR.rotateX(-0.08);
  armR.translate(0.24, 1.12, 0.02);
  parts.push(nonIdx(armR));

  return mergeGeometries(parts, false);
}

/**
 * Build sculpted dark hair cap + Classical Athenian beard silhouette.
 */
function buildHairAndBeardGeo() {
  const parts = [];
  // Sculpted hair crown & curly back hair cap enveloping top & rear of cranium
  const crown = new THREE.SphereGeometry(0.124, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62);
  crown.scale(0.96, 1.06, 1.04);
  crown.rotateX(-0.28);
  crown.translate(0, 1.64, -0.012);
  parts.push(nonIdx(crown));

  // Back hair roll / Classical bun at nape
  const backHair = new THREE.SphereGeometry(0.085, 8, 6);
  backHair.scale(1.05, 0.92, 0.72);
  backHair.translate(0, 1.59, -0.085);
  parts.push(nonIdx(backHair));

  // Classical trimmed Athenian beard / jawline cap (gives unmistakable close-up character in View 4!)
  const beard = new THREE.SphereGeometry(0.078, 8, 6);
  beard.scale(0.95, 0.92, 0.82);
  beard.translate(0, 1.525, 0.058);
  parts.push(nonIdx(beard));

  return mergeGeometries(parts, false);
}

/**
 * Shared GPU TSL vertex displacement for realistic walking stride & gentle idle sway.
 * motionNode = vec2(strideAmp, phase) per citizen instance!
 */
function buildCitizenMotionPositionNode(motionNode) {
  const lp = positionLocal;
  const strideAmp = motionNode.x;
  const phase = motionNode.y;

  // Smooth left (-1) to right (+1) mask so chiton skirt stretches naturally between stepping legs
  const sideLR = smoothstep(-0.05, 0.05, lp.x).mul(2.0).sub(1.0);
  const strideCycle = sin(time.mul(6.2).add(phase));

  // Lower legs & chiton hem swing rhythmically forward/back along local +Z
  const legMask = float(1.0).sub(smoothstep(0.05, 0.78, lp.y));
  const legSwingZ = strideCycle.mul(sideLR).mul(legMask).mul(strideAmp).mul(0.17);
  const legLiftY = clamp(strideCycle.mul(sideLR), 0.0, 1.0).mul(legMask).mul(strideAmp).mul(0.045);

  // Arms counter-swing opposite to legs during walking
  const armBandY = smoothstep(0.82, 0.98, lp.y).mul(float(1.0).sub(smoothstep(1.36, 1.46, lp.y)));
  const armOuterX = smoothstep(0.15, 0.22, abs(lp.x));
  const armSwingZ = strideCycle.mul(sideLR).negate().mul(armBandY).mul(armOuterX).mul(strideAmp).mul(0.13);

  // Gentle idle breathing / conversational sway for upper torso & head (strongest on stationary Socratic citizens!)
  const upperMask = smoothstep(0.90, 1.55, lp.y);
  const idleSwayX = sin(time.mul(1.45).add(phase)).mul(upperMask).mul(0.022);
  const idleNodZ = cos(time.mul(1.15).add(phase.mul(1.7))).mul(upperMask).mul(0.018);

  return lp.add(vec3(idleSwayX, legLiftY, legSwingZ.add(armSwingZ).add(idleNodZ)));
}

/** Procedural WebGPU TSL Draped Garment Material (pleated chiton or diagonal-folded himation). */
function createGarmentMaterial(motionNode, { isHimation = false } = {}) {
  const mat = new THREE.MeshStandardNodeMaterial({
    color: 0xffffff,
    roughness: 0.86,
    metalness: 0.0,
    side: isHimation ? THREE.DoubleSide : THREE.FrontSide,
  });
  mat.name = isHimation ? 'citizen-himation-tsl' : 'citizen-chiton-tsl';

  mat.positionNode = buildCitizenMotionPositionNode(motionNode);

  const u = uv().x;
  const v = uv().y;
  const wp = positionWorld;

  // Vertical pleated chiton folds or diagonal himation drapery folds
  const foldCoord = isHimation ? u.mul(48.0).add(v.mul(22.0)) : u.mul(64.0);
  const folds = cos(foldCoord).mul(0.5).add(0.5);
  const fineWeave = mx_noise_float(wp.mul(8.5)).mul(0.5).add(0.5);

  // Authentic Classical Greek woven hem border band along lower edge
  const hemBand = smoothstep(0.05, 0.08, v).mul(float(1.0).sub(smoothstep(0.14, 0.17, v)));
  // Subtle waist shadow under kolpos overhang on chiton
  const waistAO = isHimation
    ? float(1.0)
    : float(1.0).sub(smoothstep(0.54, 0.62, v).mul(float(1.0).sub(smoothstep(0.66, 0.74, v))).mul(0.22));

  // Neutral-warm multiplier preserving per-citizen instanceColor cleanly
  let shade = vec3(1.0, 0.99, 0.96)
    .mul(float(0.76).add(folds.mul(0.28)))
    .mul(float(0.92).add(fineWeave.mul(0.12)))
    .mul(waistAO);

  // Subtle darker or gilded woven Greek hem stripe
  const borderTint = isHimation ? vec3(1.16, 1.08, 0.88) : vec3(0.68, 0.58, 0.50);
  shade = mix(shade, borderTint, hemBand.mul(0.52));

  mat.colorNode = shade;
  mat.normalNode = bumpMap(folds.mul(0.75).add(fineWeave.mul(0.25)), float(0.65));
  mat.roughnessNode = clamp(float(0.84).add(float(1.0).sub(folds).mul(0.10)), 0.72, 0.95);
  return mat;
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
        strideAmp: 1.0,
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
      strideAmp: 0.65,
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
        strideAmp: 0.0,
      });
    }
  }

  // 4. Pnyx Phase I Democratic Assembly (~90 citizens gathered on bedrock facing NNE toward bema!)
  for (let i = 0; i < 90; i++) {
    const x = -639 + (rnd() - 0.5) * 44;
    const z = -7 + (rnd() - 0.25) * 30;
    agents.push({
      kind: 'circle',
      x, z, yaw: 0.42, // Facing NNE toward orator at lower retaining wall
      phase: rnd() * Math.PI * 2,
      scale: 0.88 + rnd() * 0.14,
      strideAmp: 0.0,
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
      strideAmp: 0.55,
    });
  }

  // Per-instance GPU motion attribute: vec2(strideAmp, phase) shared across all 4 InstancedMeshes!
  const motionArr = new Float32Array(agents.length * 2);
  for (let i = 0; i < agents.length; i++) {
    motionArr[i * 2] = agents[i].strideAmp;
    motionArr[i * 2 + 1] = agents[i].phase;
  }
  const motionAttr = new THREE.InstancedBufferAttribute(motionArr, 2);
  const motionNode = instancedBufferAttribute(motionAttr);

  // 4 clean sculpted geometries -> 4 total WebGPU InstancedMesh draw calls for all 850+ citizens!
  const chitonGeo = buildChitonGeo();
  const himationGeo = buildHimationGeo();
  const skinGeo = buildBodySkinGeo();
  const hairGeo = buildHairAndBeardGeo();

  const chitonMat = createGarmentMaterial(motionNode, { isHimation: false });
  const himationMat = createGarmentMaterial(motionNode, { isHimation: true });

  const skinMat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.72, metalness: 0.0 });
  skinMat.positionNode = buildCitizenMotionPositionNode(motionNode);

  const hairMat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.84, metalness: 0.0 });
  hairMat.positionNode = buildCitizenMotionPositionNode(motionNode);

  const chitonIM = new THREE.InstancedMesh(chitonGeo, chitonMat, agents.length);
  const himationIM = new THREE.InstancedMesh(himationGeo, himationMat, agents.length);
  const skinIM = new THREE.InstancedMesh(skinGeo, skinMat, agents.length);
  const hairIM = new THREE.InstancedMesh(hairGeo, hairMat, agents.length);
  chitonIM.castShadow = true;
  himationIM.castShadow = false;

  // Authentic 5th-century BCE Attic clothing dyes, complementary himation cloaks, skin & hair tones
  const chitonPalette = [
    0xf2ece0, 0xebe2d0, 0xe3d6be, 0xd8c7a8, 0xc98a2e,
    0xb54434, 0x3b5978, 0x6c7548, 0xe8d9be, 0x8a4d3b,
  ];
  const himationPalette = [
    0x9e3429, 0x264b73, 0xc88d2c, 0x4b5c3e, 0xd9cab0,
    0x7c3932, 0x325878, 0xb67b36, 0x5c4738, 0xe8dec8,
  ];
  const skinPalette = [0xd19f7c, 0xc7926d, 0xbd8660, 0xd8a885, 0xb57c58];
  const hairPalette = [0x1c1714, 0x261e18, 0x33251c, 0x161312, 0x473628, 0x6c665f];

  const col = new THREE.Color();
  for (let i = 0; i < agents.length; i++) {
    col.setHex(chitonPalette[Math.floor(rnd() * chitonPalette.length)]);
    chitonIM.setColorAt(i, col);
    col.setHex(himationPalette[Math.floor(rnd() * himationPalette.length)]);
    himationIM.setColorAt(i, col);
    col.setHex(skinPalette[Math.floor(rnd() * skinPalette.length)]);
    skinIM.setColorAt(i, col);
    col.setHex(hairPalette[Math.floor(rnd() * hairPalette.length)]);
    hairIM.setColorAt(i, col);
  }
  chitonIM.instanceColor.needsUpdate = true;
  himationIM.instanceColor.needsUpdate = true;
  skinIM.instanceColor.needsUpdate = true;
  hairIM.instanceColor.needsUpdate = true;

  const dummy = new THREE.Object3D();
  const updateCrowds = (t) => {
    for (let i = 0; i < agents.length; i++) {
      const a = agents[i];
      let x, z, yaw, bob = 0, roll = 0;
      if (a.kind === 'walker') {
        let u = (a.u + t * a.speed * a.dir) % 1;
        if (u < 0) u += 1;
        const p = samplePolyline(a.pre.road.pts, a.pre.cum, a.pre.total, u);
        // Perpendicular lane offset
        x = p.x - p.tz * a.laneOffset;
        z = p.z + p.tx * a.laneOffset;
        yaw = Math.atan2(p.tx * a.dir, p.tz * a.dir);
        const sVal = Math.sin(t * 6.2 + a.phase);
        bob = Math.abs(sVal) * 0.055;
        roll = sVal * 0.032;
      } else if (a.kind === 'wander') {
        const ang = t * a.speed + a.phase;
        x = a.cx + Math.cos(ang) * a.wanderR;
        z = a.cz + Math.sin(ang * 0.8) * a.wanderR;
        const vx = -Math.sin(ang) * a.wanderR * a.speed;
        const vz = Math.cos(ang * 0.8) * 0.8 * a.wanderR * a.speed;
        yaw = Math.atan2(vx, vz);
        const sVal = Math.sin(t * 5.0 + a.phase);
        bob = Math.abs(sVal) * 0.038;
        roll = sVal * 0.022;
      } else {
        x = a.x;
        z = a.z;
        yaw = a.yaw + Math.sin(t * 0.85 + a.phase) * 0.16;
        bob = 0;
        roll = Math.sin(t * 1.1 + a.phase) * 0.014;
      }
      const y = heightAt(x, z);
      dummy.position.set(x, y + bob, z);
      dummy.rotation.set(0, yaw, roll);
      dummy.scale.set(a.scale, a.scale, a.scale);
      dummy.updateMatrix();
      chitonIM.setMatrixAt(i, dummy.matrix);
      himationIM.setMatrixAt(i, dummy.matrix);
      skinIM.setMatrixAt(i, dummy.matrix);
      hairIM.setMatrixAt(i, dummy.matrix);
    }
    chitonIM.instanceMatrix.needsUpdate = true;
    himationIM.instanceMatrix.needsUpdate = true;
    skinIM.instanceMatrix.needsUpdate = true;
    hairIM.instanceMatrix.needsUpdate = true;
  };

  updateCrowds(0);
  if (engine) engine.onUpdate((t) => updateCrowds(t));

  group.add(chitonIM, himationIM, skinIM, hairIM);
  console.log(`[living] populated ${agents.length} animated Classical Athenian citizens (4 WebGPU draw calls).`);
  return { group, citizenCount: agents.length };
}
