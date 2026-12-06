// Living Classical Athenian Citizens (~1,420 Articulated, Grounded NPCs in WebGPU InstancedMesh Draw Calls!)
// Features:
//   - Natural human anatomical proportions & sculpted draped classical robes (pleated chiton + diagonal himation)
//   - Articulated bent arms (holding himation fold, gesturing in Socratic debate, or carrying amphorae/baskets/staffs)
//   - Dedicated seated citizen geometry for Pnyx Phase I Assembly, Stoa of Zeus/Royal Stoa benches & Theatre of Dionysus
//   - Earthy, authentic 5th-century BCE Mediterranean natural dyes (zero neon toy primary colors)
//   - Crisp cast shadows (castShadow = true) firmly grounded at heightAt(x, z) with zero floating feet!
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
 * Build anatomically proportioned Classical draped Chiton:
 * Sculpted flared pleated skirt -> natural hip taper -> belted waist (zone) -> bloused kolpos torso ->
 * broad shoulders with draped short sleeves (eliminating bowling-pin tube silhouettes!).
 */
function buildStandingChitonGeo() {
  const parts = [];

  // Pleated lower skirt with organic elliptical cross-section and fluted drapery ribs
  const pts = [
    new THREE.Vector2(0.215, 0.28), // hem at mid-calf
    new THREE.Vector2(0.205, 0.48),
    new THREE.Vector2(0.190, 0.72), // thigh
    new THREE.Vector2(0.185, 0.90), // pelvis / hip
    new THREE.Vector2(0.148, 1.03), // cinched waist belt (zone)
    new THREE.Vector2(0.184, 1.12), // soft bloused kolpos overhang
    new THREE.Vector2(0.194, 1.28), // ribcage / chest
    new THREE.Vector2(0.218, 1.40), // broad anatomical shoulders
    new THREE.Vector2(0.105, 1.45), // collarbone / neckline
  ];
  const lathe = new THREE.LatheGeometry(pts, 10);
  // Subtle pleated ripple + natural anatomical torso flattening (wider across X shoulders than Z chest depth)
  const pos = lathe.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const a = Math.atan2(z, x);
    const pleat = y < 1.0 ? (1.0 + 0.055 * Math.sin(a * 9.0)) : (1.0 + 0.025 * Math.sin(a * 7.0));
    pos.setXYZ(i, x * 1.08 * pleat, y, z * 0.74 * pleat);
  }
  lathe.computeVertexNormals();
  parts.push(nonIdx(lathe));

  // Draped shoulder sleeves capping left & right deltoids
  for (const sx of [-1, 1]) {
    const sleeve = new THREE.CylinderGeometry(0.068, 0.078, 0.22, 6);
    sleeve.rotateZ(sx * -0.26);
    sleeve.translate(sx * 0.225, 1.32, 0.0);
    parts.push(nonIdx(sleeve));
  }

  return mergeGeometries(parts, false);
}

/**
 * Build sculpted asymmetric Classical Himation cloak:
 * Flowing diagonal wrap from left shoulder across chest/back, gathered at the right hip,
 * with a hanging left-arm overfall drape and trailing back fold.
 */
function buildStandingHimationGeo() {
  const parts = [];

  // Diagonal torso wrap (swept around waist/chest with sculpted cloth thickness)
  const wrapPts = [
    new THREE.Vector2(0.232, 0.54),
    new THREE.Vector2(0.218, 0.76),
    new THREE.Vector2(0.204, 0.98),
    new THREE.Vector2(0.224, 1.18),
    new THREE.Vector2(0.206, 1.36),
  ];
  const wrap = new THREE.LatheGeometry(wrapPts, 12, Math.PI * 0.08, Math.PI * 1.62);
  wrap.scale(1.10, 1.0, 0.80);
  wrap.rotateZ(0.18);
  wrap.translate(-0.02, 0.02, 0.0);
  parts.push(nonIdx(wrap));

  // Draped left-shoulder cape & flowing vertical overfall fold
  const cape = new THREE.CylinderGeometry(0.095, 0.145, 0.96, 8);
  cape.scale(1.22, 1.0, 0.52);
  cape.rotateZ(0.18);
  cape.rotateX(-0.07);
  cape.translate(-0.15, 1.00, -0.055);
  parts.push(nonIdx(cape));

  // Rolled diagonal himation collar crossing chest from left shoulder to right hip
  const roll = new THREE.CylinderGeometry(0.056, 0.064, 0.48, 8);
  roll.rotateZ(1.12);
  roll.translate(0.0, 1.22, 0.135);
  parts.push(nonIdx(roll));

  // Trailing gathered cloak fold draped over left forearm
  const forearmFold = new THREE.CylinderGeometry(0.052, 0.088, 0.48, 7);
  forearmFold.scale(0.85, 1.0, 0.65);
  forearmFold.rotateX(0.12);
  forearmFold.translate(-0.22, 0.86, 0.10);
  parts.push(nonIdx(forearmFold));

  return mergeGeometries(parts, false);
}

/**
 * Build articulated human head, neck, bent upper/lower arms, hands, muscular calves & grounded sandaled feet.
 * Feet extend to y = -0.02 so citizens NEVER float even on sloped terrain!
 */
function buildStandingSkinGeo() {
  const parts = [];

  // Sculpted classical head with subtle brow, nose ridge & tapered jaw (smooth-shaded 8x6 for high FPS!)
  const head = new THREE.SphereGeometry(0.106, 8, 6);
  const hPos = head.attributes.position;
  for (let i = 0; i < hPos.count; i++) {
    let x = hPos.getX(i), y = hPos.getY(i), z = hPos.getZ(i);
    // Taper lower jaw slightly, add subtle front brow & nose ridge (+Z)
    if (y < 0) x *= 0.86 + 0.14 * (1 + y / 0.106);
    if (z > 0.05 && Math.abs(x) < 0.032 && y > -0.02 && y < 0.045) z += 0.018 * (1 - Math.abs(x) / 0.032);
    if (z > 0.04 && y > 0.03 && y < 0.065) z += 0.008;
    hPos.setXYZ(i, x * 0.90, y * 1.15, z * 1.02);
  }
  head.computeVertexNormals();
  head.translate(0, 1.63, 0.01);
  parts.push(nonIdx(head));

  // Slender anatomical neck
  const neck = new THREE.CylinderGeometry(0.048, 0.056, 0.15, 5);
  neck.translate(0, 1.49, 0.0);
  parts.push(nonIdx(neck));

  // Left arm: upper arm down -> bent elbow -> forearm tucked across waist holding himation
  const upperL = new THREE.CylinderGeometry(0.046, 0.040, 0.28, 5);
  upperL.rotateZ(0.18);
  upperL.translate(-0.245, 1.20, 0.01);
  parts.push(nonIdx(upperL));
  const foreL = new THREE.CylinderGeometry(0.038, 0.032, 0.26, 5);
  foreL.rotateZ(-1.05);
  foreL.rotateY(-0.35);
  foreL.translate(-0.16, 1.06, 0.12);
  parts.push(nonIdx(foreL));

  // Right arm: natural relaxed posture (upper arm gently down, forearm softly bent — zero stiff outstretched arms!)
  const upperR = new THREE.CylinderGeometry(0.045, 0.039, 0.28, 5);
  upperR.rotateZ(-0.14);
  upperR.rotateX(0.06);
  upperR.translate(0.245, 1.19, 0.015);
  parts.push(nonIdx(upperR));
  const foreR = new THREE.CylinderGeometry(0.037, 0.030, 0.26, 5);
  foreR.rotateX(0.32);
  foreR.rotateZ(0.10);
  foreR.translate(0.255, 0.96, 0.085);
  parts.push(nonIdx(foreR));

  // Grounded muscular lower legs & leather-sandaled feet (extending to y = -0.02!)
  for (const sx of [-1, 1]) {
    const zStance = sx < 0 ? -0.035 : 0.045;
    const calf = new THREE.CylinderGeometry(0.055, 0.038, 0.36, 5);
    calf.translate(sx * 0.088, 0.17, zStance);
    parts.push(nonIdx(calf));

    const foot = new THREE.BoxGeometry(0.086, 0.052, 0.19);
    foot.translate(sx * 0.088, 0.006, zStance + 0.042);
    parts.push(nonIdx(foot));
  }

  return mergeGeometries(parts, false);
}

/** Build sculpted curly classical hair mass (wavy temple locks, full crown & trimmed beard — lean smooth-shaded tris!). */
function buildStandingHairGeo() {
  const parts = [];
  const crown = new THREE.SphereGeometry(0.114, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.68);
  const cPos = crown.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const x = cPos.getX(i), y = cPos.getY(i), z = cPos.getZ(i);
    const a = Math.atan2(z, x);
    const curl = 1.0 + 0.065 * Math.sin(a * 8.0 + y * 24.0);
    cPos.setXYZ(i, x * 0.96 * curl, y * 1.06, z * 1.05 * curl);
  }
  crown.computeVertexNormals();
  crown.rotateX(-0.34);
  crown.translate(0, 1.65, -0.015);
  parts.push(nonIdx(crown));

  const backHair = new THREE.SphereGeometry(0.088, 6, 5);
  backHair.scale(1.08, 0.98, 0.78);
  backHair.translate(0, 1.59, -0.082);
  parts.push(nonIdx(backHair));

  // Soft side temple curls blending hair naturally into beard/jawline
  for (const sx of [-1, 1]) {
    const temple = new THREE.SphereGeometry(0.044, 5, 4);
    temple.scale(0.75, 1.35, 0.95);
    temple.translate(sx * 0.082, 1.61, 0.015);
    parts.push(nonIdx(temple));
  }

  const beard = new THREE.SphereGeometry(0.068, 6, 5);
  beard.scale(0.94, 0.98, 0.82);
  beard.translate(0, 1.535, 0.056);
  parts.push(nonIdx(beard));

  return mergeGeometries(parts, false);
}

/**
 * Build Seated Classical Citizen geometry (for Stoa of Zeus benches, Pnyx Assembly, & Theatre of Dionysus!).
 * Seat height ~0.48m, thighs horizontal forward (+Z), calves down to grounded feet at y = -0.02.
 */
function buildSeatedCitizenGeometries() {
  const chitonParts = [];
  const skinParts = [];
  const hairParts = [];

  // Seated torso (slight attentive forward lean)
  const torsoPts = [
    new THREE.Vector2(0.195, 0.46), // seated hip
    new THREE.Vector2(0.155, 0.62), // waist
    new THREE.Vector2(0.188, 0.76), // chest
    new THREE.Vector2(0.210, 0.90), // shoulders
    new THREE.Vector2(0.102, 0.96), // neckline
  ];
  const torso = new THREE.LatheGeometry(torsoPts, 10);
  torso.scale(1.06, 1.0, 0.76);
  torso.rotateX(0.09);
  torso.translate(0, 0.0, 0.02);
  chitonParts.push(nonIdx(torso));

  // Draped thighs extending horizontally forward (+Z) over bench seat
  const lap = new THREE.BoxGeometry(0.38, 0.19, 0.44);
  lap.translate(0, 0.50, 0.20);
  chitonParts.push(nonIdx(lap));

  // Draped cloth falling over knees down to mid-calf
  const kneeDrape = new THREE.BoxGeometry(0.36, 0.34, 0.14);
  kneeDrape.rotateX(0.12);
  kneeDrape.translate(0, 0.32, 0.40);
  chitonParts.push(nonIdx(kneeDrape));

  // Head & neck (seated height ~1.14m)
  const head = new THREE.SphereGeometry(0.106, 9, 7);
  head.scale(0.90, 1.12, 1.0);
  head.translate(0, 1.14, 0.08);
  skinParts.push(nonIdx(head));
  const neck = new THREE.CylinderGeometry(0.046, 0.054, 0.13, 6);
  neck.translate(0, 1.01, 0.07);
  skinParts.push(nonIdx(neck));

  // Seated bent arms resting on knees / gesturing
  for (const sx of [-1, 1]) {
    const uArm = new THREE.CylinderGeometry(0.044, 0.038, 0.26, 6);
    uArm.rotateX(0.28);
    uArm.rotateZ(sx * -0.14);
    uArm.translate(sx * 0.22, 0.78, 0.12);
    skinParts.push(nonIdx(uArm));

    const fArm = new THREE.CylinderGeometry(0.036, 0.030, 0.24, 6);
    fArm.rotateX(1.25);
    fArm.translate(sx * 0.19, 0.64, 0.27);
    skinParts.push(nonIdx(fArm));

    // Lower legs & grounded sandaled feet
    const calf = new THREE.CylinderGeometry(0.050, 0.036, 0.34, 6);
    calf.rotateX(0.10);
    calf.translate(sx * 0.10, 0.17, 0.42);
    skinParts.push(nonIdx(calf));

    const foot = new THREE.BoxGeometry(0.084, 0.048, 0.18);
    foot.translate(sx * 0.10, 0.005, 0.48);
    skinParts.push(nonIdx(foot));
  }

  // Hair & beard
  const crown = new THREE.SphereGeometry(0.115, 9, 7, 0, Math.PI * 2, 0, Math.PI * 0.64);
  crown.scale(0.95, 1.06, 1.04);
  crown.rotateX(-0.25);
  crown.translate(0, 1.16, 0.06);
  hairParts.push(nonIdx(crown));
  const beard = new THREE.SphereGeometry(0.068, 7, 5);
  beard.translate(0, 1.05, 0.125);
  hairParts.push(nonIdx(beard));

  return {
    chitonGeo: mergeGeometries(chitonParts, false),
    skinGeo: mergeGeometries(skinParts, false),
    hairGeo: mergeGeometries(hairParts, false),
  };
}

/** Build carried Attic props (shoulder amphora seated flush ON right shoulder / philosopher staff). */
function buildCarriedPropGeometries() {
  // 1. Sleek Attic terracotta amphora seated flush ON the right shoulder (zero floating earside jug!)
  const amphPts = [
    new THREE.Vector2(0.00, 0.00), new THREE.Vector2(0.045, 0.02),
    new THREE.Vector2(0.115, 0.22), new THREE.Vector2(0.105, 0.36),
    new THREE.Vector2(0.052, 0.46), new THREE.Vector2(0.075, 0.53),
    new THREE.Vector2(0.045, 0.54),
  ];
  const amph = new THREE.LatheGeometry(amphPts, 8);
  amph.rotateZ(-0.18);
  amph.rotateX(0.10);
  amph.translate(0.19, 1.35, 0.01);

  // 2. Philosopher walking staff (bakteria) held naturally in relaxed right hand
  const staff = new THREE.CylinderGeometry(0.017, 0.014, 1.44, 6);
  staff.rotateX(0.05);
  staff.translate(0.27, 0.72, 0.14);

  return {
    amphoraGeo: nonIdx(amph),
    staffGeo: nonIdx(staff),
  };
}

/**
 * Shared GPU TSL vertex displacement for natural walking stride & conversational gesturing.
 * motionNode = vec2(strideAmp, phase) per citizen instance.
 * Strictly keeps grounded feet pinned near Y=0 (zero upward float!).
 */
function buildCitizenMotionPositionNode(motionNode) {
  const lp = positionLocal;
  const strideAmp = motionNode.x;
  const phase = motionNode.y;

  const sideLR = smoothstep(-0.04, 0.04, lp.x).mul(2.0).sub(1.0);
  const strideCycle = sin(time.mul(5.8).add(phase));

  // Lower legs & chiton hem swing rhythmically forward/back along local +Z
  const legMask = float(1.0).sub(smoothstep(0.04, 0.78, lp.y));
  const legSwingZ = strideCycle.mul(sideLR).mul(legMask).mul(strideAmp).mul(0.16);
  // Only the swinging foot lifts slightly (2.5 cm) while the planted foot stays firmly grounded!
  const legLiftY = clamp(strideCycle.mul(sideLR), 0.0, 1.0).mul(legMask).mul(strideAmp).mul(0.025);

  // Arms counter-swing opposite to legs while walking, or gesture gently during Socratic debate!
  const armBandY = smoothstep(0.84, 1.00, lp.y).mul(float(1.0).sub(smoothstep(1.36, 1.46, lp.y)));
  const armOuterX = smoothstep(0.16, 0.23, abs(lp.x));
  const armSwingZ = strideCycle.mul(sideLR).negate().mul(armBandY).mul(armOuterX).mul(strideAmp).mul(0.12);
  const debateGestureY = sin(time.mul(2.4).add(phase)).mul(armBandY).mul(smoothstep(0.18, 0.24, lp.x)).mul(float(1.0).sub(strideAmp)).mul(0.055);

  // Subtle natural breathing & conversational head/torso sway
  const upperMask = smoothstep(0.92, 1.56, lp.y);
  const idleSwayX = sin(time.mul(1.35).add(phase)).mul(upperMask).mul(0.018);
  const idleNodZ = cos(time.mul(1.05).add(phase.mul(1.7))).mul(upperMask).mul(0.015);

  return lp.add(vec3(idleSwayX, legLiftY.add(debateGestureY), legSwingZ.add(armSwingZ).add(idleNodZ)));
}

/** Procedural WebGPU TSL Draped Garment Material (pleated chiton or diagonal-folded himation). */
function createGarmentMaterial(motionNode, { isHimation = false, staticSeated = false } = {}) {
  const mat = new THREE.MeshStandardNodeMaterial({
    color: 0xffffff,
    roughness: 0.88,
    metalness: 0.0,
    side: isHimation ? THREE.DoubleSide : THREE.FrontSide,
  });
  mat.name = staticSeated ? 'citizen-seated-chiton-tsl' : isHimation ? 'citizen-himation-tsl' : 'citizen-chiton-tsl';

  if (!staticSeated && motionNode) {
    mat.positionNode = buildCitizenMotionPositionNode(motionNode);
  }

  const u = uv().x;
  const v = uv().y;
  const wp = positionWorld;

  const foldCoord = isHimation ? u.mul(44.0).add(v.mul(20.0)) : u.mul(58.0);
  const folds = cos(foldCoord).mul(0.5).add(0.5);
  const fineWeave = mx_noise_float(wp.mul(9.0)).mul(0.5).add(0.5);

  // Authentic woven Greek meander/stripe hem border along lower garment edge
  const hemBand = smoothstep(0.05, 0.08, v).mul(float(1.0).sub(smoothstep(0.13, 0.16, v)));
  const waistAO = (isHimation || staticSeated)
    ? float(1.0)
    : float(1.0).sub(smoothstep(0.54, 0.62, v).mul(float(1.0).sub(smoothstep(0.66, 0.74, v))).mul(0.26));

  let shade = vec3(1.0, 0.99, 0.96)
    .mul(float(0.66).add(folds.mul(0.36)))
    .mul(float(0.90).add(fineWeave.mul(0.16)))
    .mul(waistAO);

  const borderTint = isHimation ? vec3(1.12, 1.04, 0.86) : vec3(0.62, 0.52, 0.44);
  shade = mix(shade, borderTint, hemBand.mul(0.52));

  mat.colorNode = shade;
  mat.normalNode = bumpMap(folds.mul(0.78).add(fineWeave.mul(0.22)), float(0.85));
  mat.roughnessNode = clamp(float(0.84).add(float(1.0).sub(folds).mul(0.12)), 0.72, 0.96);
  return mat;
}

export function buildAthensCrowds(engine) {
  const group = new THREE.Group();
  group.name = 'athens-406bce-living-citizens';
  const rnd = mulberry32(40603991);

  const agents = [];
  const seatedAgents = [];

  // 1. Dense Road Walkers (~580 citizens streaming along major 406 BCE arteries!)
  const walkerRoads = [
    { id: 'panathenaic_way', count: 185 },
    { id: 'street_of_marble_workers', count: 90 },
    { id: 'peripatos', count: 80 },
    { id: 'street_of_tripods', count: 65 },
    { id: 'sacred_way', count: 55 },
    { id: 'demosion_sema', count: 50 },
    { id: 'acharnian_road', count: 30 },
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
        speed: (1.05 + rnd() * 0.60) / Math.max(pre.total, 1),
        laneOffset: (rnd() - 0.5) * (r.width * 0.64),
        phase: rnd() * Math.PI * 2,
        scale: 0.93 + rnd() * 0.15,
        strideAmp: 1.0,
        prop: rnd() < 0.09 ? 'amphora' : rnd() < 0.14 ? 'staff' : null,
      });
    }
  }

  // 2. Agora Market Crowds & Shoppers (~310 citizens packing Plethousa Agora & Stoa forecourts!)
  const marketCenters = [
    [-366, -478, 22], // Stoa of Zeus & Royal Stoa foreground (View 4!)
    [-355, -455, 30], [-340, -380, 38], [-290, -340, 28], [-375, -335, 24],
  ];
  for (let i = 0; i < 310; i++) {
    const [cx, cz, rad] = marketCenters[i % marketCenters.length];
    const ang = rnd() * Math.PI * 2;
    const dist = Math.sqrt(rnd()) * rad;
    agents.push({
      kind: 'wander',
      cx: cx + Math.cos(ang) * dist,
      cz: cz + Math.sin(ang) * dist,
      wanderR: 1.0 + rnd() * 2.2,
      phase: rnd() * Math.PI * 2,
      speed: 0.35 + rnd() * 0.65,
      scale: 0.91 + rnd() * 0.16,
      strideAmp: 0.65,
      prop: rnd() < 0.09 ? 'amphora' : rnd() < 0.12 ? 'staff' : null,
    });
  }

  // 3. Philosophical Circles (Socrates at Stoa of Zeus, Royal Stoa, Simon's Shop, Ilissos Plane Tree!)
  const socraticCircles = [
    { cx: -380, cz: -478, count: 16, r: 3.6 }, // Stoa of Zeus Eleutherios (Socrates & interlocutors — View 4!)
    { cx: -372, cz: -504, count: 12, r: 3.4 }, // Royal Stoa (Euthyphro encounter — View 4!)
    { cx: -358, cz: -472, count: 10, r: 3.0 }, // Near Altar of Twelve Gods (View 4 foreground!)
    { cx: -434, cz: -332, count: 12, r: 3.2 }, // Shop of Simon the Shoemaker
    { cx: 710, cz: 416, count: 6, r: 2.2 },    // Ilissos plane tree (Socrates & Phaedrus)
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
        prop: i % 3 === 0 ? 'staff' : null,
      });
    }
  }

  // 4. Acropolis Sanctuary Worshippers & Panathenaic Pilgrims (~145 citizens around Parthenon, Erechtheion & Propylaea — View 2!)
  const acroZones = [
    [-115, -24, 18], [-74, -26, 18], [-48, -24, 22], [-18, -32, 22],
    [-36, -50, 14], [12, -48, 16], [-62, -6, 16],
  ];
  for (let i = 0; i < 145; i++) {
    const [cx, cz, rad] = acroZones[i % acroZones.length];
    const a = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd()) * rad;
    const wx = cx + Math.cos(a) * d;
    const wz = cz + Math.sin(a) * d;
    // Strictly keep Athena Promachos marble pedestal & steps (-92, -32) 100% clear of clipping citizens!
    if (Math.hypot(wx + 92, wz + 32) < 8.5) continue;
    const isDebating = rnd() < 0.35;
    agents.push({
      kind: isDebating ? 'circle' : 'wander',
      x: wx,
      z: wz,
      cx: wx,
      cz: wz,
      yaw: rnd() * Math.PI * 2,
      wanderR: 0.9 + rnd() * 2.0,
      phase: rnd() * Math.PI * 2,
      speed: 0.30 + rnd() * 0.42,
      scale: 0.93 + rnd() * 0.14,
      strideAmp: isDebating ? 0.0 : 0.55,
      prop: rnd() < 0.08 ? 'amphora' : rnd() < 0.14 ? 'staff' : null,
    });
  }

  // 5. Standing Pnyx Assembly + Theatre of Dionysus Forecourt + Dipylon Gate Crowds (~140 citizens — Views 5, 6, 9!)
  for (let i = 0; i < 65; i++) {
    agents.push({
      kind: 'circle',
      x: -639 + (rnd() - 0.5) * 42,
      z: -7 + (rnd() - 0.25) * 28,
      yaw: 0.42 + (rnd() - 0.5) * 0.2,
      phase: rnd() * Math.PI * 2,
      scale: 0.90 + rnd() * 0.14,
      strideAmp: 0.0,
      prop: rnd() < 0.2 ? 'staff' : null,
    });
  }
  // Theatre of Dionysus & Odeion visitors (View 6!)
  for (let i = 0; i < 45; i++) {
    const a = rnd() * Math.PI * 2;
    const d = 10 + rnd() * 34;
    agents.push({
      kind: 'wander',
      cx: 95 + Math.cos(a) * d,
      cz: 135 + Math.sin(a) * d * 0.7,
      wanderR: 1.0 + rnd() * 2.0,
      phase: rnd() * Math.PI * 2,
      speed: 0.35 + rnd() * 0.45,
      scale: 0.92 + rnd() * 0.14,
      strideAmp: 0.55,
      prop: rnd() < 0.15 ? 'staff' : null,
    });
  }
  // Dipylon & Sacred Gate Kerameikos visitors (View 9!)
  for (let i = 0; i < 35; i++) {
    agents.push({
      kind: 'wander',
      cx: -705 + (rnd() - 0.5) * 75,
      cz: -805 + (rnd() - 0.5) * 75,
      wanderR: 1.2 + rnd() * 2.4,
      phase: rnd() * Math.PI * 2,
      speed: 0.40 + rnd() * 0.45,
      scale: 0.92 + rnd() * 0.14,
      strideAmp: 0.6,
      prop: rnd() < 0.22 ? 'amphora' : null,
    });
  }

  // 6. SEATED CITIZENS (~155 listeners seated on Stoa of Zeus/Royal Stoa benches, Acropolis benches, Pnyx & Theatre of Dionysus!)
  // Stoa of Zeus & Royal Stoa marble civic benches (View 4!)
  const benchSeats = [
    [-389, -492, 1.75], [-387, -484, 1.75], [-385, -476, 1.75], [-383, -468, 1.75],
    [-374, -502, 1.92], [-371, -511, 1.92],
    [-356, -478, 0.45], [-340, -460, -2.4],
    [-102, -20, 0.12], [-82, -22, 0.15], [-64, -24, 0.08], [-46, -24, 0.06],
    [-62, -44, -0.15], [-38, -46, -0.12],
  ];
  for (const [bx, bz, bry] of benchSeats) {
    const rx = Math.cos(bry), rz = -Math.sin(bry);
    for (const off of [-0.62, 0.58]) {
      if (rnd() < 0.22) continue;
      seatedAgents.push({
        x: bx + rx * off,
        z: bz + rz * off,
        yaw: bry + (rnd() - 0.5) * 0.18,
        scale: 0.94 + rnd() * 0.10,
      });
    }
  }
  // Seated Pnyx Phase I Democratic Assembly listeners (~75 seated on the rock slope facing NNE!)
  for (let i = 0; i < 75; i++) {
    seatedAgents.push({
      x: -639 + (rnd() - 0.5) * 38,
      z: -5 + (rnd() - 0.3) * 24,
      yaw: 0.42 + (rnd() - 0.5) * 0.15,
      scale: 0.90 + rnd() * 0.12,
    });
  }
  // Seated Theatre of Dionysus spectators on the 5th-c. wooden ikria tiers (~55 spectators — View 6!)
  for (let i = 0; i < 55; i++) {
    const ang = -Math.PI * 0.82 + rnd() * Math.PI * 0.64; // Semicircle north of orchestra looking S/SSE
    const r = 17 + rnd() * 19;
    const x = 92 + Math.cos(ang) * r;
    const z = 100 + Math.sin(ang) * r;
    seatedAgents.push({
      x,
      z,
      yaw: Math.atan2(92 - x, 108 - z),
      scale: 0.92 + rnd() * 0.10,
    });
  }

  // Per-instance GPU motion attribute: vec2(strideAmp, phase) shared across standing InstancedMeshes!
  const motionArr = new Float32Array(agents.length * 2);
  for (let i = 0; i < agents.length; i++) {
    motionArr[i * 2] = agents[i].strideAmp;
    motionArr[i * 2 + 1] = agents[i].phase;
  }
  const motionAttr = new THREE.InstancedBufferAttribute(motionArr, 2);
  const motionNode = instancedBufferAttribute(motionAttr);

  // Build sculpted geometries
  const chitonGeo = buildStandingChitonGeo();
  const himationGeo = buildStandingHimationGeo();
  const skinGeo = buildStandingSkinGeo();
  const hairGeo = buildStandingHairGeo();
  const seatedGeo = buildSeatedCitizenGeometries();
  const propGeo = buildCarriedPropGeometries();

  const chitonMat = createGarmentMaterial(motionNode, { isHimation: false });
  const himationMat = createGarmentMaterial(motionNode, { isHimation: true });
  const seatedChitonMat = createGarmentMaterial(null, { staticSeated: true });

  // Subtle TSL facial/neck/limb shading on skin & curly hair bump so close-up heads in View 4 never look like smooth eggs!
  const skinShadeNode = (() => {
    const lp = positionLocal;
    const neckAO = float(1.0).sub(smoothstep(1.42, 1.50, lp.y).mul(float(1.0).sub(smoothstep(1.52, 1.60, lp.y))).mul(0.24));
    const micro = mx_noise_float(positionWorld.mul(16.0)).mul(0.08).add(0.96);
    return vec3(1.0, 0.98, 0.96).mul(neckAO).mul(micro);
  })();
  const hairNoise = mx_noise_float(positionWorld.mul(22.0)).mul(0.5).add(0.5);

  const skinMat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.74, metalness: 0.0 });
  skinMat.positionNode = buildCitizenMotionPositionNode(motionNode);
  skinMat.colorNode = skinShadeNode;
  const seatedSkinMat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.74, metalness: 0.0 });
  seatedSkinMat.colorNode = vec3(1.0, 0.98, 0.96).mul(mx_noise_float(positionWorld.mul(14.0)).mul(0.08).add(0.96));

  const hairMat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.88, metalness: 0.0 });
  hairMat.positionNode = buildCitizenMotionPositionNode(motionNode);
  hairMat.colorNode = vec3(1.0, 0.99, 0.97).mul(float(0.74).add(hairNoise.mul(0.32)));
  hairMat.normalNode = bumpMap(hairNoise, float(0.45));
  const seatedHairMat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.88, metalness: 0.0 });
  seatedHairMat.colorNode = vec3(1.0, 0.99, 0.97).mul(float(0.74).add(hairNoise.mul(0.32)));

  // Separate InstancedMeshes for carried amphorae & philosopher walking staffs with matched per-instance motion!
  const amphIndices = [];
  const staffIndices = [];
  for (let i = 0; i < agents.length; i++) {
    if (agents[i].prop === 'amphora') amphIndices.push(i);
    else if (agents[i].prop === 'staff') staffIndices.push(i);
  }
  const makeSubMotionNode = (indices) => {
    const arr = new Float32Array(Math.max(1, indices.length) * 2);
    for (let k = 0; k < indices.length; k++) {
      arr[k * 2] = agents[indices[k]].strideAmp;
      arr[k * 2 + 1] = agents[indices[k]].phase;
    }
    return instancedBufferAttribute(new THREE.InstancedBufferAttribute(arr, 2));
  };
  const amphPropMat = new THREE.MeshStandardNodeMaterial({ color: 0x9e5938, roughness: 0.82, metalness: 0.0 });
  amphPropMat.positionNode = buildCitizenMotionPositionNode(makeSubMotionNode(amphIndices));
  const staffPropMat = new THREE.MeshStandardNodeMaterial({ color: 0x5c4632, roughness: 0.88, metalness: 0.0 });
  staffPropMat.positionNode = buildCitizenMotionPositionNode(makeSubMotionNode(staffIndices));

  const chitonIM = new THREE.InstancedMesh(chitonGeo, chitonMat, agents.length);
  const himationIM = new THREE.InstancedMesh(himationGeo, himationMat, agents.length);
  const skinIM = new THREE.InstancedMesh(skinGeo, skinMat, agents.length);
  const hairIM = new THREE.InstancedMesh(hairGeo, hairMat, agents.length);

  // PERF: castShadow = true ONLY on main chiton silhouette; false on himation + small sub-meshes (saves ~700k shadow tris!)
  chitonIM.castShadow = true; chitonIM.userData.castShadow = true; chitonIM.receiveShadow = true;
  himationIM.castShadow = false; himationIM.userData.castShadow = false; himationIM.receiveShadow = true;
  skinIM.castShadow = false; skinIM.userData.castShadow = false; skinIM.receiveShadow = true;
  hairIM.castShadow = false; hairIM.userData.castShadow = false;

  const amphPropIM = new THREE.InstancedMesh(propGeo.amphoraGeo, amphPropMat, Math.max(1, amphIndices.length));
  const staffPropIM = new THREE.InstancedMesh(propGeo.staffGeo, staffPropMat, Math.max(1, staffIndices.length));
  amphPropIM.castShadow = false; amphPropIM.userData.castShadow = false;
  staffPropIM.castShadow = false; staffPropIM.userData.castShadow = false;

  // Authentic, earthy 5th-century BCE Mediterranean natural dyes (unbleached wool, madder, woad, ochre, walnut, olive — zero neon!)
  const chitonPalette = [
    0xded5c3, 0xd4c8b2, 0xcabca3, 0xbfb096, 0xe3dac8,
    0x9b6e35, 0x8a4234, 0x3b4e63, 0x5a6342, 0x73503f,
  ];
  const himationPalette = [
    0x7e342a, 0x2a425c, 0x9c7232, 0x45523a, 0xc7b89e,
    0x683530, 0x354d63, 0x8f6234, 0x544437, 0xd4c8b2,
  ];
  const skinPalette = [0xc99674, 0xbe8966, 0xb37c59, 0xd1a07e, 0xa87250];
  const hairPalette = [0x171310, 0x221a14, 0x2e2118, 0x12100f, 0x3f3023, 0x625d56];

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

  // Seated citizens InstancedMeshes (grounded firmly on benches & slopes with crisp cast shadows on chiton only!)
  const seatedChitonIM = new THREE.InstancedMesh(seatedGeo.chitonGeo, seatedChitonMat, seatedAgents.length);
  const seatedSkinIM = new THREE.InstancedMesh(seatedGeo.skinGeo, seatedSkinMat, seatedAgents.length);
  const seatedHairIM = new THREE.InstancedMesh(seatedGeo.hairGeo, seatedHairMat, seatedAgents.length);
  seatedChitonIM.castShadow = true; seatedChitonIM.userData.castShadow = true; seatedChitonIM.receiveShadow = true;
  seatedSkinIM.castShadow = false; seatedSkinIM.userData.castShadow = false;
  seatedHairIM.castShadow = false; seatedHairIM.userData.castShadow = false;

  const dummy = new THREE.Object3D();
  for (let i = 0; i < seatedAgents.length; i++) {
    const s = seatedAgents[i];
    dummy.position.set(s.x, heightAt(s.x, s.z) - 0.04, s.z);
    dummy.rotation.set(0, s.yaw, 0);
    dummy.scale.set(s.scale, s.scale, s.scale);
    dummy.updateMatrix();
    seatedChitonIM.setMatrixAt(i, dummy.matrix);
    seatedSkinIM.setMatrixAt(i, dummy.matrix);
    seatedHairIM.setMatrixAt(i, dummy.matrix);
    col.setHex(chitonPalette[Math.floor(rnd() * chitonPalette.length)]);
    seatedChitonIM.setColorAt(i, col);
    col.setHex(skinPalette[Math.floor(rnd() * skinPalette.length)]);
    seatedSkinIM.setColorAt(i, col);
    col.setHex(hairPalette[Math.floor(rnd() * hairPalette.length)]);
    seatedHairIM.setColorAt(i, col);
  }
  seatedChitonIM.instanceMatrix.needsUpdate = true;
  seatedSkinIM.instanceMatrix.needsUpdate = true;
  seatedHairIM.instanceMatrix.needsUpdate = true;
  seatedChitonIM.instanceColor.needsUpdate = true;
  seatedSkinIM.instanceColor.needsUpdate = true;
  seatedHairIM.instanceColor.needsUpdate = true;

  const updateCrowds = (t) => {
    let aIdx = 0;
    let sIdx = 0;
    for (let i = 0; i < agents.length; i++) {
      const a = agents[i];
      let x, z, yaw, dip = 0, roll = 0;
      if (a.kind === 'walker') {
        let u = (a.u + t * a.speed * a.dir) % 1;
        if (u < 0) u += 1;
        const p = samplePolyline(a.pre.road.pts, a.pre.cum, a.pre.total, u);
        x = p.x - p.tz * a.laneOffset;
        z = p.z + p.tx * a.laneOffset;
        yaw = Math.atan2(p.tx * a.dir, p.tz * a.dir);
        const sVal = Math.sin(t * 5.8 + a.phase);
        // Subtle downward knee dip during mid-stride instead of upward float -> ZERO floating feet!
        dip = -Math.abs(sVal) * 0.014;
        roll = sVal * 0.024;
      } else if (a.kind === 'wander') {
        const ang = t * a.speed + a.phase;
        x = a.cx + Math.cos(ang) * a.wanderR;
        z = a.cz + Math.sin(ang * 0.8) * a.wanderR;
        const vx = -Math.sin(ang) * a.wanderR * a.speed;
        const vz = Math.cos(ang * 0.8) * 0.8 * a.wanderR * a.speed;
        yaw = Math.atan2(vx, vz);
        const sVal = Math.sin(t * 4.8 + a.phase);
        dip = -Math.abs(sVal) * 0.010;
        roll = sVal * 0.018;
      } else {
        x = a.x;
        z = a.z;
        yaw = a.yaw + Math.sin(t * 0.85 + a.phase) * 0.14;
        dip = 0;
        roll = Math.sin(t * 1.1 + a.phase) * 0.012;
      }
      // Deflect any walking/wandering citizen cleanly outside Athena Promachos pedestal (-92, -32) & Altar of 12 Gods (-348.6, -468.1)!
      const pdx = x + 92, pdz = z + 32;
      const pDist = Math.hypot(pdx, pdz);
      if (pDist < 7.2) {
        const inv = 7.4 / Math.max(pDist, 0.01);
        x = -92 + pdx * inv;
        z = -32 + pdz * inv;
      }
      const adx = x + 348.6, adz = z + 468.1;
      const aDist = Math.hypot(adx, adz);
      if (aDist < 7.5) {
        const inv = 7.7 / Math.max(aDist, 0.01);
        x = -348.6 + adx * inv;
        z = -468.1 + adz * inv;
      }
      const y = heightAt(x, z);
      dummy.position.set(x, y + dip, z);
      dummy.rotation.set(0, yaw, roll);
      dummy.scale.set(a.scale, a.scale, a.scale);
      dummy.updateMatrix();
      chitonIM.setMatrixAt(i, dummy.matrix);
      himationIM.setMatrixAt(i, dummy.matrix);
      skinIM.setMatrixAt(i, dummy.matrix);
      hairIM.setMatrixAt(i, dummy.matrix);
      if (a.prop === 'amphora') amphPropIM.setMatrixAt(aIdx++, dummy.matrix);
      else if (a.prop === 'staff') staffPropIM.setMatrixAt(sIdx++, dummy.matrix);
    }
    chitonIM.instanceMatrix.needsUpdate = true;
    himationIM.instanceMatrix.needsUpdate = true;
    skinIM.instanceMatrix.needsUpdate = true;
    hairIM.instanceMatrix.needsUpdate = true;
    amphPropIM.instanceMatrix.needsUpdate = true;
    staffPropIM.instanceMatrix.needsUpdate = true;
  };

  updateCrowds(0);
  if (engine) engine.onUpdate((t) => updateCrowds(t));

  group.add(chitonIM, himationIM, skinIM, hairIM, amphPropIM, staffPropIM, seatedChitonIM, seatedSkinIM, seatedHairIM);
  const totalCitizens = agents.length + seatedAgents.length;
  console.log(`[living] populated ${totalCitizens} articulated Classical Athenian citizens (${agents.length} standing/walking + ${seatedAgents.length} seated, 9 WebGPU draw calls).`);
  return { group, citizenCount: totalCitizens };
}
