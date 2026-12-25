// The city wall of 406 BCE, its thirteen gates and towers, and the Long Walls.
// "The foundations are of all sorts of stones, in some places not worked to
// fit but set down as each man brought them, and many grave stelai and worked
// stones were built in" (Thuc. 1.93). Above the stone stands sun-dried brick
// under lime plaster. See docs/FORTIFICATION_SURVEY.md. Upper works are inferred.
import {whole} from '../core/in-steps.js';
import {declareFinish} from '../materials/finish.js';
import * as THREE from 'three/webgpu';
import {
  color, vec2, vec3, float, uv, attribute, positionLocal, positionWorld, normalWorld, normalWorldGeometry,
  cameraViewMatrix, transformNormalByViewMatrix, texture, normalMap,   mix, smoothstep, clamp, abs, select, fract, floor, sin, cos, pow, bumpMap, mx_noise_float, mx_fractal_noise_float
} from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { chamferBox } from '../arch/geom.js';
import { marbleMaterial } from '../materials/marble.js';
import { bronzeMaterial } from '../materials/metal.js';
import { getNodePbrSet, sampleTriplanarPbr, sampleAntiTilePlanarPbr, perturbWorldNormal, voronoiPatchNoise } from '../materials/pbr_textures.js';
import { heightAt } from '../world/athens_heightfield.js';
import {atticaGround} from '../world/attica-ground.js';
import {filterStaticInstances} from '../world/tree-batches.js';
import { THEMISTOCLEAN_WALL_RING, HISTORIC_GATES, LONG_WALLS, gatePlan, gateCourt, gateClosure } from './athens_master_plan.js';
import {carriedSpans} from '../geo/wall-channels.js';
import {eridanosBed} from '../world/eridanos-bed.js';
import {courtTower,courtDoors} from './kerameikos-gates.js';
import {roadGate} from './road-gates.js';
import {buildLongWallShelters} from './long-wall-shelters.js';
import {campKitchen} from './camp-kitchen.js';
import {campEarth} from './camp-earth.js';
import {waysideOffering} from './itonian-offering.js';
import {roadsideWork} from './roadside-work.js';
import {campSites} from './long-wall-camp.js';
import {declareRole} from '../core/roles.js';
import {campDwellings} from './camp-dwellings.js';
import {stoneFaces,stoneBed,coreWidth} from './kerameikos-stone.js';
import {beamSpacing,deckRebate,galleryFinish} from './kerameikos-walk.js';
import {runoff,outerPlaster,plasterTint} from './curtain-runoff.js';
import {wallMargin,marginClumps,highwayMargins} from './wall-margin.js';
import {plantingClearance} from '../world/house-clearance.js';
import { mulberry32 } from '../core/rng.js';
import {fire,fireMaterial} from '../materials/fire-kit.js';

function nonIdx(g) {
  const out = g.index ? g.toNonIndexed() : g;
  if (!out.getAttribute('normal')) out.computeVertexNormals();
  return out;
}

function boxG(w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  if (rz) g.rotateZ(rz);
  g.translate(x, y, z);
  return nonIdx(g);
}

function quadG(p0, p1, p2, p3, uv0, uv1, uv2, uv3) {
  const positions = new Float32Array([
    p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2],
    p0[0], p0[1], p0[2], p2[0], p2[1], p2[2], p3[0], p3[1], p3[2],
  ]);
  const uvs = new Float32Array([
    uv0[0], uv0[1], uv1[0], uv1[1], uv2[0], uv2[1],
    uv0[0], uv0[1], uv2[0], uv2[1], uv3[0], uv3[1],
  ]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  g.computeVertexNormals();
  return g;
}

function triG(p0, p1, p2, uv0, uv1, uv2) {
  const positions = new Float32Array([
    p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2],
  ]);
  const uvs = new Float32Array([
    uv0[0], uv0[1], uv1[0], uv1[1], uv2[0], uv2[1],
  ]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  g.computeVertexNormals();
  return g;
}

/** Create an oriented 3D beam (BoxGeometry) spanning from p0 to p1. */
function beamBetweenG(p0, p1, w, h) {
  const v0 = new THREE.Vector3(p0[0], p0[1], p0[2]);
  const v1 = new THREE.Vector3(p1[0], p1[1], p1[2]);
  const dir = new THREE.Vector3().subVectors(v1, v0);
  const len = dir.length();
  const mid = new THREE.Vector3().addVectors(v0, v1).multiplyScalar(0.5);
  const g = new THREE.BoxGeometry(w, h, len);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.normalize());
  g.applyQuaternion(q);
  g.translate(mid.x, mid.y, mid.z);
  return nonIdx(g);
}

/**
 * Build a true 3D corrugated-tile pyramid roof for watchtowers & gatehouse towers with:
 * - 4 overhanging triangular roof slopes with meter-accurate UVs (u along eave, v up slope)
 * - 4 raised 3D diagonal hip-ridge terracotta ribs (kalypteres) + apex finial
 * - Crisp eave fascia rim around all 4 sides
 */
function buildTiledPyramidRoofGeo(w, d, h, overhang = 0.65) {
  const ex = w * 0.5 + overhang;
  const ez = d * 0.5 + overhang;
  const thick = 0.18;
  const slopeX = Math.hypot(ex, h);
  const slopeZ = Math.hypot(ez, h);
  const fullW = ex * 2;
  const fullD = ez * 2;

  const parts = [];
  // +Z slope (facing +Z, +Y)
  parts.push(triG([-ex, thick, ez], [ex, thick, ez], [0, h + thick, 0], [0, 0], [fullW, 0], [ex, slopeZ]));
  // -Z slope (facing -Z, +Y)
  parts.push(triG([ex, thick, -ez], [-ex, thick, -ez], [0, h + thick, 0], [0, 0], [fullW, 0], [ex, slopeZ]));
  // +X slope (facing +X, +Y)
  parts.push(triG([ex, thick, ez], [ex, thick, -ez], [0, h + thick, 0], [0, 0], [fullD, 0], [ez, slopeX]));
  // -X slope (facing -X, +Y)
  parts.push(triG([-ex, thick, -ez], [-ex, thick, ez], [0, h + thick, 0], [0, 0], [fullD, 0], [ez, slopeX]));

  // Eave fascia rim on all 4 sides
  parts.push(quadG([-ex, 0, ez], [ex, 0, ez], [ex, thick, ez], [-ex, thick, ez], [0, 0], [fullW, 0], [fullW, thick], [0, thick]));
  parts.push(quadG([ex, 0, -ez], [-ex, 0, -ez], [-ex, thick, -ez], [ex, thick, -ez], [0, 0], [fullW, 0], [fullW, thick], [0, thick]));
  parts.push(quadG([ex, 0, ez], [ex, 0, -ez], [ex, thick, -ez], [ex, thick, ez], [0, 0], [fullD, 0], [fullD, thick], [0, thick]));
  parts.push(quadG([-ex, 0, -ez], [-ex, 0, ez], [-ex, thick, ez], [-ex, thick, -ez], [0, 0], [fullD, 0], [fullD, thick], [0, thick]));

  // 4 raised 3D diagonal terracotta hip-ridge ribs (kalypteres) + terracotta apex finial
  const apex = [0, h + thick + 0.08, 0];
  parts.push(beamBetweenG([ex, thick + 0.04, ez], apex, 0.28, 0.18));
  parts.push(beamBetweenG([-ex, thick + 0.04, ez], apex, 0.28, 0.18));
  parts.push(beamBetweenG([ex, thick + 0.04, -ez], apex, 0.28, 0.18));
  parts.push(beamBetweenG([-ex, thick + 0.04, -ez], apex, 0.28, 0.18));
  parts.push(nonIdx(new THREE.CylinderGeometry(0.10, 0.28, 0.52, 8).translate(0, h + thick + 0.26, 0)));

  return mergeGeometries(parts, false);
}

/** Animated translucent additive volumetric fire TSL material (ZERO opaque orange cones!). */
// Four normalized bytes carry the terrain datum, rise above the bedding,
// fall below the cap and the transverse box coordinate through both merges.
// The long sloped runs use the height of their own section at each station.
function wallProfile(g,towerTop=null){
  if(g.hasAttribute('wallProfile'))return;
  const {position:p,uv:chart}=g.attributes;
  const data=new Uint8Array(p.count*4);
  const scale=255/24;
  const encode=m=>Math.round(Math.max(0,Math.min(24,m))*scale);
  const ribbon=g.userData.ribbonHeight;
  let height=0;
  if(!ribbon&&p.count===36){
    let low=Infinity,high=-Infinity;
    for(let i=0;i<p.count;i++){
      const y=p.getY(i);
      low=Math.min(low,y);high=Math.max(high,y);
    }
    height=high-low;
  }
  for(let i=0;i<p.count;i++){
    const y=p.getY(i);
    // Instanced towers already place local zero on the sampled footing.
    const ground=towerTop===null?y-atticaGround(p.getX(i),p.getZ(i),heightAt):y;
    const shaft=towerTop>0&&i<36;
    const rise=ribbon?chart.getY(i)/.35:shaft?y+6:chart.getY(i)*height;
    const span=ribbon||(shaft?towerTop+6:height);
    data[4*i]=encode(ground+8);
    data[4*i+1]=encode(rise);
    data[4*i+2]=encode(span-rise);
    data[4*i+3]=height||shaft?Math.round(chart.getX(i)*255):128;
  }
  g.setAttribute('wallProfile',new THREE.BufferAttribute(data,4,true));
}

// Project the horizontal coordinate along the actual face. Using x+z
// collapses the courses on diagonally oriented stretches of the circuit.
function wallExposure(wp,n,streak=null){
  const profile=attribute('wallProfile','vec4');
  const grade=profile.x.mul(24).sub(8),rise=profile.y.mul(24),drop=profile.z.mul(24);
  const run=wp.x.mul(n.z).sub(wp.z.mul(n.x)).div(n.xz.length().max(.3));
  const side=abs(n.y).oneMinus();
  const body=smoothstep(.54,1.63,rise.add(drop)).mul(side);
  const corner=smoothstep(.81,1,abs(profile.w.mul(2).sub(1)));
  const rain=streak??smoothstep(-.24,.31,mx_noise_float(vec3(run.mul(1.6),wp.y.mul(.16),.73)));
  const foot=smoothstep(.025,rain.mul(.46).add(.38),grade).oneMinus().mul(side);
  const shade=smoothstep(.02,.39,drop).oneMinus().mul(body);
  const runoff=smoothstep(.12,2.6,drop).oneMinus().mul(rain).mul(body);
  const dirt=foot.mul(.31).add(shade.mul(.21)).add(runoff.mul(.16)).add(corner.mul(body).mul(.09));
  return {run,body,shade,foot,rise,drop,tone:vec3(.88,1,1.14).mul(dirt).oneMinus()};
}

/** Coursed limestone and poros at the base of the curtain. */
function createWallStoneSocleMaterial() {
  const oldStonePbr = getNodePbrSet('old_stone_wall_02');
  const marblePbr = getNodePbrSet('marble_01');
  const mat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.84, metalness: 0.0 });
  mat.name = 'themistoclean-wall-socle-pbr';
  declareFinish(mat,{kind:'wallStone',variant:'campStone',wear:'socle'});

  const wp = positionWorld;
  const nW = normalWorldGeometry;
  const oldS = sampleAntiTilePlanarPbr(oldStonePbr, wp, nW, 0.26, 1.08, { rotate: false, patchScale: 0.94 });
  const marbS = sampleAntiTilePlanarPbr(marblePbr, wp, nW, 0.22, 0.68, { rotate: false, patchScale: 0.92 });
  const nBlock = mx_noise_float(wp.mul(0.32)).mul(0.5).add(0.5);
  const nWallSpan = mx_noise_float(wp.mul(0.045)).mul(0.5).add(0.5);

  // Authentic Kerameikos Themistoclean coursed limestone ashlar courses (0.68m courses, staggered spolia blocks)
  const rowIdx = floor(wp.y.div(0.68));
  const cFrac = fract(wp.y.div(0.68));
  const rowShift = fract(rowIdx.mul(0.5).add(sin(rowIdx.mul(3.7)).mul(0.18)));
  const exposure=wallExposure(wp,nW);
  const horizRun = exposure.run.div(1.38).add(rowShift);
  const colIdx = floor(horizRun);
  const vFrac = fract(horizRun);
  const cJoint = smoothstep(0.0, 0.095, cFrac).mul(smoothstep(0.0, 0.095, float(1.0).sub(cFrac)));
  const vJoint = smoothstep(0.0, 0.062, vFrac).mul(smoothstep(0.0, 0.062, float(1.0).sub(vFrac)));
  const ashlarMask = mix(float(1),cJoint.mul(vJoint),exposure.body);

  // Clearly contrasting sunlit pale buff-grey Attic limestone blocks (distinct from ochre mudbrick upper curtain in 12!)
  const blockRand = mx_noise_float(vec3(colIdx.mul(2.3), rowIdx.mul(4.1), float(0.7))).mul(0.5).add(0.5);
  const blockTint = mix(vec3(0.80, 0.78, 0.73), vec3(1.22, 1.18, 1.10), blockRand);

  const stoneBase = mix(oldS.diff, marbS.diff, float(0.48));
  const stoneDiff = stoneBase.mul(vec3(1.78, 1.68, 1.50)).mul(blockTint);
  let col = stoneDiff.mul(float(0.62).add(ashlarMask.mul(0.38))).mul(float(0.82).add(nBlock.mul(0.16)).add(nWallSpan.mul(0.16)));
  const ao = pow(clamp(mix(oldS.ao, marbS.ao, float(0.35)), 0.14, 1.0), float(1.28));
  col = col.mul(float(0.66).add(ao.mul(0.36)));

  const nPertW = perturbWorldNormal(nW, mix(oldS.normalDelta, marbS.normalDelta, float(0.35)), 1.32);
  mat.colorNode = col.mul(exposure.tone);
  mat.aoNode = exposure.foot.mul(.21).add(exposure.shade.mul(.15)).oneMinus();
  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  mat.roughnessNode = clamp(oldS.rough.add(float(1.0).sub(ashlarMask).mul(0.18)).add(0.04), 0.60, 0.96);
  return mat;
}

/** Photographic PBR 406 BCE plastered sun-dried mudbrick superstructure with weathered lime-stucco, rain streaks & tie-beam courses. */
function createWallMudbrickMaterial() {
  const plasterPbr = getNodePbrSet('plastered_stone_wall');
  const mat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.90, metalness: 0.0 });
  mat.name = 'themistoclean-wall-mudbrick-pbr';
  declareFinish(mat,{kind:'plaster',color:0xd6c8ad,wear:'mudbrick'});
  mat.vertexColors=true;

  const wp = positionWorld;
  const nW = normalWorldGeometry;

  const base = sampleAntiTilePlanarPbr(plasterPbr, wp, nW, 0.28, 1.05, { rotate: true, patchScale: 0.96 });
  const nBay = smoothstep(float(-0.34), float(0.34), mx_noise_float(wp.mul(0.028).add(vec3(3.1, 0.7, 7.9))));
  const nMacro = smoothstep(float(-0.34), float(0.34), mx_noise_float(wp.mul(0.085).add(vec3(1.2, 5.4, 2.8))));
  const nDetail = smoothstep(float(-0.34), float(0.34), mx_noise_float(wp.mul(0.42)));
  const streak = smoothstep(float(-0.34), float(0.34), mx_noise_float(vec3(wp.x.mul(0.52), wp.y.mul(0.055), wp.z.mul(0.52))));
  const fineStreak = smoothstep(float(-0.34), float(0.34), mx_noise_float(vec3(wp.x.mul(1.9), wp.y.mul(0.14), wp.z.mul(1.9))));

  // Crisp sun-dried mudbrick courses (0.46m courses visible at V9/S08 range!) + orthogonal horizontal coordinate
  const exposure=wallExposure(wp,nW,fineStreak);
  const uWall = exposure.run;
  const bRow = floor(wp.y.div(0.46));
  const bFrac = fract(wp.y.div(0.46));
  const bShift = fract(bRow.mul(0.5).add(sin(bRow.mul(2.9)).mul(0.14)));
  const bHFrac = fract(uWall.div(0.92).add(bShift));
  const bHJoint = smoothstep(0.0, 0.11, bFrac).mul(smoothstep(0.0, 0.11, float(1.0).sub(bFrac)));
  const bVJoint = smoothstep(0.0, 0.075, bHFrac).mul(smoothstep(0.0, 0.075, float(1.0).sub(bHFrac)));
  const brickMask = mix(float(1),bHJoint.mul(bVJoint),exposure.body);
  // Intermittent weathered cedar tie-beam reveals ONLY where lime plaster has eroded away (kills endless horizontal stripes!)
  const tieRaw = float(1.0).sub(smoothstep(0.0, 0.055, abs(fract(wp.y.div(1.75)).sub(0.5))));

  const rawLuma = base.diff.r.mul(0.30).add(base.diff.g.mul(0.59)).add(base.diff.b.mul(0.11));
  const normBase = clamp(mix(vec3(rawLuma), base.diff, float(0.46)).div(vec3(0.36, 0.33, 0.29)), 0.68, 1.22);
  const brickRand = smoothstep(float(-0.35), float(0.35), mx_noise_float(vec3(floor(uWall.div(0.92)).mul(2.1), bRow.mul(3.7), float(1.1))));
  const bayHue = mix(vec3(0.88, 0.85, 0.80), vec3(1.10, 1.05, 0.96), nBay);
  // Harmonized dusty Attic ochre-sandstone mudbrick matching Dipylon stone towers (kills saturated orange cow-print contrast in S08!)
  const brickColor = mix(color(0x9a8468), color(0xbca584), brickRand).mul(bayHue);
  const mortarCol = color(0x7c6a52);

  const adobeBody = mix(mortarCol, brickColor, float(0.46).add(brickMask.mul(0.54))).mul(normBase);
  const plasterPeel = color(0xc4b59a).mul(normBase).mul(mix(vec3(0.90), vec3(1.08), nBay)).mul(float(0.92).add(brickMask.mul(0.08)));
  // Course-aware organic lime-stucco weathering (subtle course-guided flaking -> kills cow-print amoeba islands in S08!)
  const courseErode = mx_noise_float(vec3(uWall.mul(0.18), bRow.mul(0.65), float(4.3))).mul(0.24);
  const plasterMask = smoothstep(0.30, 0.68, nMacro.mul(0.46).add(nBay.mul(0.22)).add(nDetail.mul(0.24)).add(courseErode));
  let col = mix(adobeBody, plasterPeel, plasterMask.mul(0.68));

  // Subtle weathered timber lacing ONLY peeking through eroded mudbrick zones (NOT continuous horizontal stripes!)
  const tieCourse = tieRaw.mul(float(1.0).sub(plasterMask)).mul(smoothstep(0.35, 0.72, nDetail));
  col = mix(col, color(0x73553b), tieCourse.mul(0.42));

  // Round 51: Authentic stone-socle-to-mudbrick weathering transition right above the water-table stringcourse!
  //   - Thin crushed-limestone leveling mortar seam directly on top of stone socle (vAlongH -> 0)
  //   - Organic wavy capillary-damp & rain-splash erosion band exposing darker weathered mudbrick joints
  const baseWave = nDetail.mul(0.14).add(streak.mul(0.10));
  const baseSplash = smoothstep(.01,float(.32).add(baseWave),exposure.rise).oneMinus().mul(exposure.body);
  const beddingSeam = smoothstep(0,.064,exposure.rise).oneMinus().mul(exposure.body);
  const dampMudbrick = mix(color(0x6e5138), adobeBody.mul(vec3(0.76, 0.72, 0.66)), float(0.55));
  col = mix(col, dampMudbrick, baseSplash.mul(0.64));
  col = mix(col, color(0xa6987e), beddingSeam.mul(0.72));

  // Natural rainwater weathering streaks & crisp under-cornice overhang shadow descending from battlements
  const rainDrip = smoothstep(0.34, 0.78, streak.mul(0.58).add(fineStreak.mul(0.42)));
  col = col.mul(exposure.tone).mul(rainDrip.mul(.12).mul(smoothstep(.1,3.1,exposure.drop).oneMinus()).oneMinus());
  col = col.mul(float(0.84).add(rainDrip.mul(0.16))).mul(float(0.76).add(base.ao.mul(0.28)));

  const nPertW = perturbWorldNormal(nW, base.normalDelta, 1.32);
  mat.colorNode = col;
  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  mat.roughnessNode = clamp(base.rough.add(0.10).add(baseSplash.mul(0.05)), 0.78, 0.98);
  return mat;
}

/** Photographic 2K PBR dressed ashlar poros masonry for towers & monumental gatehouses (`old_stone_wall_02` + `marble_01`). */
function createGateAshlarMaterial() {
  const stonePbr = getNodePbrSet('old_stone_wall_02');
  const marblePbr = getNodePbrSet('marble_01');
  const mat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.78, metalness: 0.0 });
  mat.name = 'themistoclean-gate-ashlar-pbr';
  declareFinish(mat,{kind:'wallStone',color:0xc3b294,wear:'gate'});

  const wp = positionWorld;
  const nW = normalWorldGeometry;
  const stone = sampleAntiTilePlanarPbr(stonePbr, wp, nW, 0.24, 1.02, { rotate: false, patchScale: 0.94 });
  const marb = sampleAntiTilePlanarPbr(marblePbr, wp, nW, 0.26, 0.68, { rotate: false, patchScale: 0.92 });
  const nMacro = mx_fractal_noise_float(wp.mul(0.085), 2, 2.0, 0.5).mul(0.5).add(0.5);

  // Crisp running-bond ashlar masonry courses (0.68m height x 1.35m block length)
  const rowIdx = floor(wp.y.div(0.68));
  const rowFrac = fract(wp.y.div(0.68));
  const rowShift = fract(rowIdx.mul(0.5).add(sin(rowIdx.mul(3.7)).mul(.13)));
  const exposure=wallExposure(wp,nW);
  const horizCoord = exposure.run.div(1.35).add(rowShift);
  const colIdx = floor(horizCoord);
  const colFrac = fract(horizCoord);

  const hJoint = smoothstep(0.0, 0.055, rowFrac).mul(smoothstep(0.0, 0.055, float(1.0).sub(rowFrac)));
  const vJoint = smoothstep(0.0, 0.038, colFrac).mul(smoothstep(0.0, 0.038, float(1.0).sub(colFrac)));
  const ashlarMask = mix(float(1),hJoint.mul(vJoint),exposure.body);
  const blockTone = float(0.86).add(mx_noise_float(vec3(colIdx.mul(2.1), rowIdx.mul(3.3), float(1.9))).mul(0.5).add(0.5).mul(0.24));

  let col = mix(stone.diff, marb.diff, float(0.34).add(nMacro.mul(0.20)))
    .mul(vec3(1.22, 1.13, 0.97))
    .mul(blockTone)
    .mul(float(0.74).add(ashlarMask.mul(0.26)));
  const ao = pow(clamp(mix(stone.ao, marb.ao, float(0.35)), 0.06, 1.0), float(1.38));
  col = col.mul(float(0.64).add(ao.mul(0.40)));

  const nPertW = perturbWorldNormal(nW, mix(stone.normalDelta, marb.normalDelta, float(0.32)), 1.12);
  mat.colorNode = col.mul(exposure.tone);
  mat.aoNode = exposure.foot.mul(.21).add(exposure.shade.mul(.15)).oneMinus();
  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  mat.roughnessNode = clamp(mix(stone.rough, marb.rough, float(0.32)).add(float(1.0).sub(ashlarMask).mul(0.18)).add(0.05), 0.54, 0.96);
  return mat;
}

/** Photographic 2K PBR corrugated terracotta tiles for fortification towers & merlon coping (`clay_roof_tiles_03`). */
function createWallRoofTileMaterial() {
  const tilePbr = getNodePbrSet('clay_roof_tiles_03');
  const mat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.74, metalness: 0.0 });
  mat.name = 'themistoclean-wall-terracotta-pbr';
  declareFinish(mat,{kind:'roof',color:0xb9805c,wear:'terracotta'});

  const wp = positionWorld;
  const tileUV = uv().mul(vec2(0.55, 0.55));
  const diff = texture(tilePbr.map, tileUV).rgb;
  const arm = texture(tilePbr.armMap, tileUV).rgb;

  // Sunlit weathered dusty Attic terracotta clay tiles (warm baked clay & sienna, crisp barrel-tile corrugation!)
  const cell = vec2(floor(uv().x.mul(1.85)), floor(uv().y.mul(1.65)));
  const h1 = fract(sin(cell.x.mul(127.1).add(cell.y.mul(311.7))).mul(43758.5453));
  const tileTint = mix(vec3(0.90, 0.68, 0.52), vec3(1.10, 0.86, 0.66), h1);
  const barrelWave = cos(uv().x.mul(11.42)).mul(0.5).add(0.5);
  const deepAO = pow(clamp(arm.r, 0.14, 1.0), float(1.32));

  // Exposure changes continuously across the coping. Avoid slicing a
  // roof into vertical colour bands at arbitrary world-coordinate ticks.
  const chalk=smoothstep(-.28,.34,mx_noise_float(wp.mul(.25))).mul(normalWorldGeometry.y.max(0));
  const shelter=normalWorldGeometry.y.negate().max(0).mul(.27).oneMinus();
  const col = diff.mul(tileTint)
    .mul(vec3(.86,.88,.90).add(vec3(.15,.25,.31).mul(chalk))).mul(shelter)
    .mul(float(0.68).add(deepAO.mul(0.42)))
    .mul(float(0.80).add(barrelWave.mul(0.24)));
  mat.colorNode = col;
  mat.normalNode = normalMap(texture(tilePbr.normalMap, tileUV), vec2(1.75, 1.75));
  mat.roughnessNode = clamp(arm.g.mul(0.90).add(0.06).add(chalk.mul(.06)), 0.48, 0.95);
  return mat;
}

/** Photographic 2K PBR heavy weathered timber for wall-walk decks, eaves & gate doors (`rough_wood`). */
function createWallTimberMaterial() {
  const woodPbr = getNodePbrSet('rough_wood');
  const mat = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.84, metalness: 0.0 });
  mat.name = 'themistoclean-wall-timber-pbr';
  declareFinish(mat,{kind:'wood',variant:'campTimber'});

  const wp = positionWorld;
  const nW = normalWorldGeometry;
  const s = sampleTriplanarPbr(woodPbr, wp, nW, 0.42, 0.82);
  const nPertW = perturbWorldNormal(nW, s.normalDelta, 0.74);
  const warmWood = mix(s.diff.mul(vec3(1.48, 1.28, 1.04)), vec3(0.62, 0.48, 0.35), float(0.24));
  mat.colorNode = warmWood.mul(float(0.84).add(s.ao.mul(0.20)));
  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  mat.roughnessNode = clamp(s.rough.add(0.08), 0.62, 0.96);
  return mat;
}

/**
 * Append a continuous terrain-following extruded rectangular/trapezoidal ribbon strip along `stations`
 * into `targetList` (array of BufferGeometries). ZERO vertical segment joints or stair-stepping!
 * Each station is `{ x, z, y, d }` with shared segment horizontal normal `(nx, nz)` where +n = inward, -n = outward.
 */
function pushContinuousRibbon(targetList, stations, nx, nz, {
  y0Offset, y1Offset,
  halfBotOut, halfBotIn,
  halfTopOut, halfTopIn,
  includeTop = true,
  includeBottom = false,
  capEnds = true,
  outlets=null,
}) {
  const n = stations.length;
  if (n < 2) return;
  const pos = [];
  const norm = [];
  const uvs = [];
  const h0 = y1Offset - y0Offset;
  const tint=[];
  const batterOut = (halfBotOut - halfTopOut) / Math.max(0.01, h0);
  const batterIn = (halfBotIn - halfTopIn) / Math.max(0.01, h0);
  const oLen = Math.hypot(nx, batterOut, nz) || 1;
  const iLen = Math.hypot(nx, batterIn, nz) || 1;
  // Exact uniform per-face analytical normals eliminate ALL diagonal triangle shading facets on sloped terrain!
  const nOutFace = [-nx / oLen, batterOut / oLen, -nz / oLen];
  const nInFace = [nx / iLen, batterIn / iLen, nz / iLen];
  // Wall tangent = (nz, 0, -nx) since nx = -tz, nz = tx
  const tanX = nz, tanZ = -nx;

  const pushQ = (a, b, c, d, ua, ub, uc, ud, nVec) => {
    pos.push(
      a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2],
      a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2],
    );
    uvs.push(
      ua[0], ua[1], ub[0], ub[1], uc[0], uc[1],
      ua[0], ua[1], uc[0], uc[1], ud[0], ud[1],
    );
    for (let v = 0; v < 6; v++) norm.push(nVec[0], nVec[1], nVec[2]);
  };

  const pt = (st, offN, offY) => [
    st.x + (st.miter?.[0] ?? nx) * offN, st.y + offY, st.z + (st.miter?.[1] ?? nz) * offN,
  ];

  for (let k = 0; k < n - 1; k++) {
    const s0 = stations[k];
    const s1 = stations[k + 1];
    // Outer face (-n direction) with uniform analytical outward normal
    const oB0 = pt(s0, -halfBotOut, y0Offset);
    const oB1 = pt(s1, -halfBotOut, y0Offset);
    const oT1 = pt(s1, -halfTopOut, y1Offset);
    const oT0 = pt(s0, -halfTopOut, y1Offset);
    if(outlets){
      while(tint.length<pos.length)tint.push(255);
      outerPlaster(s0,s1,outlets.get(s0),nOutFace,h0,y0Offset,halfBotOut,pos,norm,uvs,tint);
    }else pushQ(oB1, oB0, oT0, oT1, [s1.d * 0.25, 0], [s0.d * 0.25, 0], [s0.d * 0.25, h0 * 0.35], [s1.d * 0.25, h0 * 0.35], nOutFace);

    // Inner face (+n direction) with uniform analytical inward normal
    const iB0 = pt(s0, halfBotIn, y0Offset);
    const iB1 = pt(s1, halfBotIn, y0Offset);
    const iT1 = pt(s1, halfTopIn, y1Offset);
    const iT0 = pt(s0, halfTopIn, y1Offset);
    pushQ(iB0, iB1, iT1, iT0, [s0.d * 0.25, 0], [s1.d * 0.25, 0], [s1.d * 0.25, h0 * 0.35], [s0.d * 0.25, h0 * 0.35], nInFace);

    if (includeTop) {
      const topW = halfTopOut + halfTopIn;
      const dLen = Math.max(0.01, s1.d - s0.d);
      const dy = s1.y - s0.y;
      const tLen = Math.hypot(dy, dLen);
      const nTop = [(-dy / tLen) * tanX, dLen / tLen, (-dy / tLen) * tanZ];
      pushQ(oT0, iT0, iT1, oT1, [s0.d * 0.25, 0], [s0.d * 0.25, topW * 0.25], [s1.d * 0.25, topW * 0.25], [s1.d * 0.25, 0], nTop);
    }
    if (includeBottom) {
      const botW = halfBotOut + halfBotIn;
      pushQ(oB0, oB1, iB1, iB0, [s0.d * 0.25, 0], [s1.d * 0.25, 0], [s1.d * 0.25, botW * 0.25], [s0.d * 0.25, botW * 0.25], [0, -1, 0]);
    }
  }

  if (capEnds) {
    const first = stations[0];
    const last = stations[n - 1];
    const w0 = halfBotOut + halfBotIn;
    // The first face looks back along the run. Both windings must
    // agree with their normals for the exposed returns at the river.
    if(!first.miter)pushQ(
      pt(first, -halfBotOut, y0Offset), pt(first, halfBotIn, y0Offset),
      pt(first, halfTopIn, y1Offset), pt(first, -halfTopOut, y1Offset),
      [0, 0], [w0 * 0.25, 0], [w0 * 0.25, h0 * 0.35], [0, h0 * 0.35],
      [-tanX, 0, -tanZ],
    );
    if(!last.miter)pushQ(
      pt(last, halfBotIn, y0Offset), pt(last, -halfBotOut, y0Offset),
      pt(last, -halfTopOut, y1Offset), pt(last, halfTopIn, y1Offset),
      [0, 0], [w0 * 0.25, 0], [w0 * 0.25, h0 * 0.35], [0, h0 * 0.35],
      [tanX, 0, tanZ],
    );
  }

  const g = new THREE.BufferGeometry();
  g.userData.ribbonHeight=h0;
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  if(outlets)plasterTint(g,tint);
  targetList.push(g);
}

const inletRise=1.15; // stone stands this much higher over the water, for headroom
// Two openings under the wall where the stream comes in: abutments, a pier between,
// corbels that narrow the head, lintels up to the foot of the brickwork, and bars.
function riverInlet({water,stations,p0,tx,tz,nx,nz,half,top},stone,timber){
  const a=stations[0],b=stations.at(-1),level=eridanosBed().stage(water.point[0]),g=(b.d-a.d)/2;
  const crown=u=>a.y+(b.y-a.y)*(u+g)/(2*g)+top;
  // u runs along the wall from the middle of the stream, v through it with the water.
  const block=(list,u0,u1,y0,y1,v0=-half,v1=half,square=false)=>{
    const box=nonIdx(new THREE.BoxGeometry(1,1,1)),p=box.attributes.position;
    for(let i=0;i<p.count;i++){
      const u=u0+(u1-u0)*(p.getX(i)+.5),v=v0+(v1-v0)*(p.getZ(i)+.5),end=Math.abs(Math.abs(u)-g)<.02;
      const s=water.at+u+(square&&end?0:v*water.skew),h=p.getY(i)<0?y0:typeof y1==='function'?y1(Math.max(-g,Math.min(g,s-water.at))):y1;
      p.setXYZ(i,p0[0]+tx*s+nx*v,h,p0[1]+tz*s+nz*v);
    }
    box.computeVertexNormals();list.push(box);
  };
  const low=level-2.2,soffit=Math.min(crown(-g),crown(g))-.78,edge=Math.min(water.half-.1,g-1),pier=.55;
  for(const side of [-1,1]){
    const span=(p,q)=>side<0?[-q,-p]:[p,q];
    block(stone,...span(edge,g),low,soffit,-half,half,true);
    for(const [reach,drop] of [[.24,.68],[.48,.34]]){
      block(stone,...span(edge-reach,edge+.02),soffit-drop,soffit-drop+.34,-half+.03,half-.03);
      block(stone,...span(pier-.02,pier+reach),soffit-drop,soffit-drop+.34,-half+.03,half-.03);
    }
    const n=Math.round((edge-pier)/.27);
    for(let i=1;i<n;i++){const u=side*(pier+(edge-pier)*i/n);block(timber,u-.045,u+.045,low+1,soffit-.02,-.65,-.56)}
    for(const y of [level+.35,soffit-.5])block(timber,...span(pier-.05,edge+.05),y,y+.13,-.56,-.46);
  }
  block(stone,-pier,pier,low,soffit,-half-.35,half+.12);
  block(stone,-g,g,soffit,crown,-half,half,true);
}

// Two tiled slopes and a row of cover tiles over one merlon.
function tileSaddle(length){
  const l=length/2,w=.56,e=.05,r=.36,parts=[];
  for(const s of [-1,1]){
    const a=[-l,e,s*w],b=[l,e,s*w],c=[l,r,0],d=[-l,r,0],uv=[[0,0],[length,0],[length,.64],[0,.64]];
    parts.push(s>0?quadG(a,b,c,d,...uv):quadG(b,a,d,c,...uv));
    parts.push(s>0?quadG([-l,-.03,w],[l,-.03,w],b,a,[0,0],[length,0],[length,.08],[0,.08]):quadG([l,-.03,-w],[-l,-.03,-w],a,b,[0,0],[length,0],[length,.08],[0,.08]));
    const x=s*l,z=s*w;
    parts.push(quadG([x,-.03,z],[x,-.03,-z],[x,e,-z],[x,e,z],[0,0],[1,0],[1,.08],[0,.08]),triG([x,e,z],[x,e,-z],[x,r,0],[0,0],[1,0],[.5,.4]));
    const n=5;for(let i=0;i<n;i++){const u=-l+.09+(length-.18)*i/(n-1);parts.push(beamBetweenG([u,e+.03,s*(w+.02)],[u,r+.02,0],.11,.07));}
  }
  parts.push(boxG(length+.04,.11,.2,0,r+.03,0),boxG(length,.05,2*w,0,-.045,0));
  return mergeGeometries(parts,false);
}

// Most of the walk lies open to the sky. The decree that roofs it from end
// to end is a century later (IG II2 463, 307/6 BCE), but towers and works of
// this war already had covered walks (Thuc. 3.21). About one length in four
// carries a light tiled roof for the watch. Which ones is conjectural.
const roofedWalk=(i,gate)=>!gate&&(i*7+3)%4===1;
function roofWalk(stations,{nx,nz,half,eave,deck,hidden},tiles,timber){
  const at=(s,n,y)=>[s.x+nx*n,s.y+y,s.z+nz*n],out=-half-.5,inn=half+1.32,rise=.95,run=inn-out;
  const top=n=>eave+rise*(n-out)/run;
  for(let k=1;k<stations.length;k++){
    const a=stations[k-1],b=stations[k],L=b.d-a.d,u=a.d,v=b.d,S=Math.hypot(run,rise);
    if(hidden((u+v)/2))continue;
    tiles.push(quadG(at(b,out,top(out)+.12),at(a,out,top(out)+.12),at(a,inn,top(inn)+.12),at(b,inn,top(inn)+.12),[v,0],[u,0],[u,S],[v,S]));
    timber.push(quadG(at(a,out,top(out)),at(b,out,top(out)),at(b,inn,top(inn)),at(a,inn,top(inn)),[0,0],[L,0],[L,S],[0,S]));
    tiles.push(quadG(at(b,out,top(out)),at(a,out,top(out)),at(a,out,top(out)+.12),at(b,out,top(out)+.12),[v,0],[u,0],[u,.12],[v,.12]));
    tiles.push(quadG(at(a,inn,top(inn)),at(b,inn,top(inn)),at(b,inn,top(inn)+.12),at(a,inn,top(inn)+.12),[u,0],[v,0],[v,.12],[u,.12]));
    const n=Math.max(1,Math.round(L/2.6));
    for(let i=0;i<n;i++){
      const t=(i+.5)/n,s={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t};
      timber.push(beamBetweenG(at(s,half+1.0,deck),at(s,half+1.0,top(half+1.0)-.1),.15,.15));
      timber.push(beamBetweenG(at(s,out+.06,top(out)-.09),at(s,inn-.05,top(inn)-.09),.13,.15));
      timber.push(beamBetweenG(at(s,half+1.0,top(half)-.95),at(s,half+.2,top(half)-.16),.09,.1));
    }
    timber.push(beamBetweenG(at(a,half+1.0,top(half+1)-.24),at(b,half+1.0,top(half+1)-.24),.14,.16));
    const m=Math.round(L/.62);
    for(let i=0;i<m;i++){
      const t=(i+.5)/m,s={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t};
      tiles.push(beamBetweenG(at(s,out-.02,top(out)+.15),at(s,inn+.02,top(inn)+.15),.15,.09));
    }
  }
}

/**
 * Build the terrain-following curtain. Near the Sacred Gate the masonry
 * follows the phase-2 interpretation in Theocharaki (2011), p. 112.
 * The reconstructed upper works include plastered mudbrick and a
 * continuous parapet walk with terracotta coping.
 */
function buildFortificationPolyline(pts, { closed = false, gateIndices = new Map(), wallH = 7.2, thick = 3.2, name = 'wall', doubleBattlements = false, sharedMats }) {
  const group = new THREE.Group();
  group.name = name;

  const { socleMat, mudbrickMat, porosMat, roofMat, timberMat, bronzeMat, darkSlitMat, flameMat, thresholdMat } = sharedMats;

  const isLongWall = name.startsWith('long-wall-');
  const grade=isLongWall?(x,z)=>atticaGround(x,z,heightAt):heightAt;
  const socleGeos = [];
  const rampartGeos = [];
  const copingGeos = [];
  const walkGeos = [];
  const towerTransforms = [];
  const gateSpecs = [];

  // Keep the existing crown alignment and the distant Long Walls. A
  // lower stone bed replaces the high band on the urban circuit.
  const fitted=[],courses=group.userData.courses=[];
  const socleH = isLongWall ? 3.75 : stoneBed;
  const stringH = 0.44;        // Prominent projecting stone water-table stringcourse casting a crisp horizontal shadow band
  const corniceH = 0.42;       // Deep overhanging stone parapet drip cornice under battlements
  const breastH = 0.88;        // Continuous mudbrick/stucco breastwork wall
  const merlonH = 1.48;        // Bold stepped Classical battlements (epalxeis) with crisp shadow relief
  const yStringBot = socleH;
  const yStringTop = isLongWall ? socleH + stringH : socleH;
  const yRampartTop = wallH + 3.24; // Existing crown datum in metres above local grade.
  const yCorniceTop = yRampartTop + corniceH;
  const yBreastTop = yCorniceTop + breastH;
  const halfT = thick * 0.5;
  const battlementSides = doubleBattlements ? [-1, 1] : [-1]; // -n is outward on clockwise ring

  const sampleStep = isLongWall ? 16.0 : 6.5;

  for(const {i,start:dStart,stop:dEnd,towers,gate0,gate1,startBank,endBank,water} of carriedSpans(pts,gateIndices,halfT*.58)){
    const p0 = pts[i];
    const p1 = pts[(i + 1) % pts.length];
    const dx = p1[0] - p0[0], dz = p1[1] - p0[1];
    const totalLen = Math.hypot(dx, dz);
    if (totalLen < 2) continue;
    const tx = dx / totalLen, tz = dz / totalLen;
    // Clockwise ring -> inward normal (+Z in local rotY frame) is (-tz, tx); outward (-Z) is (tz, -tx)
    const nx = -tz, nz = tx;
    const rotY = -Math.atan2(dz, dx);

    if (gate0) {
      gateSpecs.push({ x: p0[0], z: p0[1], rotY, gate: gate0 });
    }
    if (dEnd-dStart < 4) continue;

    // Build smooth continuous stations along the entire wall run from gate/corner to gate/corner
    const meetsTower=(at,pad)=>towers.some(t=>Math.abs(t.at-at)<t.half+pad);
    const runLen = dEnd - dStart;
    const nSub = Math.max(2, Math.ceil(runLen / sampleStep));
    const rawStations = [];
    for (let k = 0; k <= nSub; k++) {
      const dist = dStart + (k / nSub) * runLen;
      const sx = p0[0] + tx * dist;
      const sz = p0[1] + tz * dist;
      // Sample center and outer/inner foot edges so the continuous socle always clears the slope cleanly
      const hC = grade(sx, sz);
      const hOut = grade(sx - nx * (halfT + 0.35), sz - nz * (halfT + 0.35));
      const hIn = grade(sx + nx * (halfT + 0.35), sz + nz * (halfT + 0.35));
      const hBase = Math.max(hC, (hOut + hIn) * 0.5);
      rawStations.push({ x: sx, z: sz, y: hBase, d: dist });
    }
    // Gentle 2-pass terrain smoothing along the wall crest so masonry flows gracefully over micro-bumps
    let stations = rawStations;
    for (let pass = 0; pass < 2; pass++) {
      const next = stations.map((st, idx) => {
        if (idx === 0 || idx === stations.length - 1) return { ...st };
        const avg = stations[idx - 1].y * 0.25 + st.y * 0.5 + stations[idx + 1].y * 0.25;
        return { ...st, y: Math.max(st.y - 0.12, avg) };
      });
      stations = next;
    }

    // Over the water the wall keeps the line between its two banks.
    if(water){const a=rawStations[0],b=rawStations.at(-1);stations=rawStations.map((s,k)=>({...s,y:a.y+(b.y-a.y)*k/nSub}))}

    // The phase-2 repair is securely attested only in the Kerameikos.
    // Limit the fitted faces to the western approach and Dipylou run.
    const kerameikos=closed && [gate0,gate1].some(g=>g?.id==='sacred'||g?.id==='dipylon');
    const gallery=closed&&gate0?.id==='dipylon'
      ? galleryFinish(stations,halfT,yRampartTop,towers)
      : null;
    if(water)riverInlet({water,stations,p0,tx,tz,nx,nz,half:halfT+.29,top:socleH+inletRise},socleGeos,walkGeos);
    else if(!isLongWall){
      const half=halfT+.29;
      const core=kerameikos?coreWidth(2*half)*.5:half;
      pushContinuousRibbon(socleGeos,stations,nx,nz,{
        y0Offset:-4.8,y1Offset:socleH,
        halfBotOut:core,halfTopOut:core,halfBotIn:core,halfTopIn:core,
      });
      if(kerameikos){
        const stone=stoneFaces(40600+i*1024);
        stone.curtain(stations,half);
        fitted.push(stone.finish('curtain-'+i,sharedMats.limestone));
      }else courses.push({stations,half,nx,nz,towers});
    }else{
      // One battered face from the ground to the cap. Its courses lie level while
      // the wall climbs, so a set-back that followed the slope cut through the blocks.
      pushContinuousRibbon(socleGeos, stations, nx, nz, {
        y0Offset: -4.8,
        y1Offset: yStringBot,
        halfBotOut: halfT + 0.72,
        halfBotIn: halfT + 0.37,
        halfTopOut: halfT + 0.20,
        halfTopIn: halfT + 0.10,
        includeTop: false,
      });

      // One capping course on the stone foot.
      pushContinuousRibbon(socleGeos, stations, nx, nz, {
        y0Offset: yStringBot,
        y1Offset: yStringTop-.17,
        halfBotOut: halfT + 0.38,
        halfBotIn: halfT + 0.14,
        halfTopOut: halfT + 0.34,
        halfTopIn: halfT + 0.13,
        includeTop: false,
        includeBottom: true,
      });
      // Its top is weathered back to the brick so that rain runs off. A flat ledge
      // was thinner than a pixel from afar and glittered as a dotted line.
      pushContinuousRibbon(socleGeos, stations, nx, nz, {
        y0Offset: yStringTop-.17,
        y1Offset: yStringTop,
        halfBotOut: halfT + 0.34,
        halfBotIn: halfT + 0.13,
        halfTopOut: halfT - 0.01,
        halfTopIn: halfT - 0.01,
        includeTop: false,
      });
    }

    // 3. Sun-dried mudbrick/lime-stucco (emplekton) superstructure
    const drains=isLongWall||water?null:runoff(stations,towers,halfT,yRampartTop,24418+i);
    if(drains?.outlets.size)copingGeos.push(drains.tiles);
    pushContinuousRibbon(rampartGeos, stations, nx, nz, {
      outlets:drains?.outlets,
      y0Offset: yStringTop+(water?inletRise:0),
      y1Offset: yRampartTop,
      halfBotOut: halfT,
      halfBotIn: halfT,
      halfTopOut: halfT,
      halfTopIn: halfT,
      includeTop: true,
    });

    // 4. Deep overhanging stone parapet drip-course / cornice under the battlements (with underside soffit for crisp shadow!)
    pushContinuousRibbon(socleGeos, stations, nx, nz, {
      y0Offset: yRampartTop - 0.08,
      y1Offset: yCorniceTop,
      halfBotOut: halfT + 0.18,
      halfBotIn: halfT + 0.04,
      halfTopOut: halfT + 0.46,
      halfTopIn: halfT + 0.10,
      includeTop: true,
      includeBottom: true,
    });

    // 5. Continuous parapet walkway (parodos) breastwork + stepped merlons (epalxeis) + continuous terracotta saddle coping
    for (const bSide of battlementSides) {
      const bOut = bSide < 0 ? halfT + 0.14 : -(halfT - 0.62);
      const bIn = bSide < 0 ? -(halfT - 0.62) : halfT + 0.14;
      pushContinuousRibbon(rampartGeos, stations, nx, nz, {
        y0Offset: yCorniceTop,
        y1Offset: yBreastTop,
        halfBotOut: bOut,
        halfBotIn: bIn,
        halfTopOut: bOut,
        halfTopIn: bIn,
        includeTop: false,
        // The inner parapet overhangs its cornice by 40 mm. Close the
        // underside so the sky cannot show through from the camp.
        includeBottom: isLongWall && bSide > 0,
      });
      // Continuous terracotta sill coping along embrasure top of breastwork
      pushContinuousRibbon(copingGeos, stations, nx, nz, {
        y0Offset: yBreastTop,
        y1Offset: yBreastTop + 0.10,
        halfBotOut: bOut + 0.06,
        halfBotIn: bIn + 0.06,
        halfTopOut: bOut + 0.04,
        halfTopIn: bIn + 0.04,
        includeTop: true,
        includeBottom: true,
      });

      // Helper to sample exact smoothed wall elevation along this stretch
      const sampleStationY = (d) => {
        const u = Math.max(0, Math.min(1, (d - dStart) / Math.max(0.01, runLen))) * nSub;
        const idx = Math.min(nSub - 1, Math.floor(u));
        const frac = u - idx;
        return stations[idx].y * (1 - frac) + stations[idx + 1].y * frac;
      };

      // Classical spaced crenellated merlons (epalxeis) + pitched 3D terracotta saddle coping tiles
      const merlonPitch = isLongWall ? 4.4 : 3.5;
      const merlonW = isLongWall ? 2.45 : 2.62;
      const roofed=!isLongWall&&!gallery&&roofedWalk(i,gate0||gate1);
      if(roofed)roofWalk(stations,{nx,nz,half:halfT,eave:yBreastTop+merlonH+.06,deck:yRampartTop-.16,hidden:d=>meetsTower(d,.25)},copingGeos,walkGeos);
      const mStart = dStart + 1.8;
      const mEnd = dEnd - 1.8;
      const bCenterN = bSide * (halfT - 0.24);
      const makeSlopedWallBox = (w, h, d, wx, wy, wz, pitch) => {
        const g = new THREE.BoxGeometry(w, h, d);
        if (pitch) g.rotateZ(pitch); // pitch along local +X tangent FIRST
        if (rotY) g.rotateY(rotY);   // then orient local +X along world wall tangent
        g.translate(wx, wy, wz);
        return nonIdx(g);
      };
      for (let md = mStart; md <= mEnd; md += merlonPitch) {
        if(meetsTower(md,merlonW*.5+.14))continue;
        const y0 = sampleStationY(md - merlonW * 0.5);
        const y1 = sampleStationY(md + merlonW * 0.5);
        const yMid = (y0 + y1) * 0.5;
        const slopePitch = Math.atan2(y1 - y0, merlonW);
        const mx = p0[0] + tx * md + nx * bCenterN;
        const mz = p0[1] + tz * md + nz * bCenterN;

        // Merlon body (extends slightly into breastwork so sloped walls have zero gaps)
        rampartGeos.push(makeSlopedWallBox(merlonW, merlonH + 0.24, 0.74, mx, yMid + yBreastTop + merlonH * 0.5 - 0.08, mz, slopePitch));

        if(gallery){
          gallery.saddle(md,merlonW,bCenterN,yBreastTop+merlonH-yRampartTop);
          continue;
        }
        if(isLongWall){
          copingGeos.push(makeSlopedWallBox(merlonW + 0.30, 0.15, 1.12, mx, yMid + yBreastTop + merlonH + 0.06, mz, slopePitch));
          copingGeos.push(makeSlopedWallBox(merlonW + 0.22, 0.13, 0.74, mx, yMid + yBreastTop + merlonH + 0.19, mz, slopePitch));
          continue;
        }
        // A saddle of roof tiles, its eaves clear of the plaster. Under
        // the roofed lengths the rafters rest here instead.
        const place=g=>nonIdx(g.rotateZ(slopePitch).rotateY(rotY).translate(mx,yMid+yBreastTop+merlonH+.03,mz));
        if(!roofed)copingGeos.push(place(tileSaddle(merlonW+.22)));
        // Timber flaps close the narrow openings, hinged at the head
        // (thyrides, IG II2 463). Some are propped open for the watch.
        const next=md+merlonPitch;
        if(next<=mEnd&&!meetsTower(next,merlonW*.5+.14)&&!meetsTower(md+merlonPitch/2,.5)){
          const gap=merlonPitch-merlonW,h=.98,seed=Math.sin(md*12.99+i*78.2)*43758.5,open=seed-Math.floor(seed);
          const fx=p0[0]+tx*(md+merlonPitch/2),fz=p0[1]+tz*(md+merlonPitch/2),fy=sampleStationY(md+merlonPitch/2)+yBreastTop+.1;
          const flap=new THREE.BoxGeometry(gap+.02,h,.055).translate(0,-h/2,0).rotateX(open<.38?-.86:open<.5?-.3:0).translate(0,h+.06,-.05);
          const bar=new THREE.BoxGeometry(gap+.3,.13,.17).translate(0,h+.12,0);
          for(const g of [flap,bar])walkGeos.push(nonIdx(g.rotateZ(slopePitch).rotateY(rotY).translate(fx+nx*bCenterN,fy,fz+nz*bCenterN)));
        }
      }

      if (!isLongWall && bSide === -1) {
        const counterfortPitch = 26.0;
        const bStart = dStart + 13.0;
        const bEnd = dEnd - 13.0;
        for (let bd = bStart; !kerameikos && bd <= bEnd; bd += counterfortPitch) {
          if(meetsTower(bd,.78))continue;
          const by = sampleStationY(bd);
          const bxBase = p0[0] + tx * bd - nx * (halfT + 0.40);
          const bzBase = p0[1] + tz * bd - nz * (halfT + 0.40);
          // Projecting base on the remaining sectors.
          socleGeos.push(makeSlopedWallBox(1.52, socleH + 1.8, 0.78, bxBase, by + (socleH - 1.8) * 0.5, bzBase, 0));
          socleGeos.push(makeSlopedWallBox(1.66, 0.34, 0.90, bxBase, by + yStringTop - 0.04, bzBase, 0));
        }

        // Weathered timber wall-walk beam brackets & drainage corbels tucked gracefully beneath the overhanging cornice
        const beams=[];
        for (let cd = dStart + beamSpacing; cd <= dEnd - beamSpacing; cd += beamSpacing)beams.push(cd);
        // The exposed end over the Eridanos has no tower to receive
        // the handrail. Support the last short bay and its free end.
        if(startBank||gate0?.id==='sacred'){
          beams.unshift(dStart+.11);
        }
        if(endBank||gate1?.id==='sacred'){
          const end=dEnd-.11,previous=beams.at(-1)??dStart;
          if(end-previous>beamSpacing+.12)beams.push((previous+end)/2);
          beams.push(end);
        }
        for (const cd of beams) {
          if(meetsTower(cd,.12))continue;
          const cy = sampleStationY(cd);
          const cx = p0[0] + tx * cd - nx * (halfT + 0.24);
          const cz = p0[1] + tz * cd - nz * (halfT + 0.24);
          walkGeos.push(makeSlopedWallBox(0.24, 0.26, 0.58, cx, cy + yRampartTop - 0.20, cz, 0));
          // Seat the continuous city-side handrail on uprights and joists.
          const bx=p0[0]+tx*cd,bz=p0[1]+tz*cd;
          const off=halfT+1.03;
          walkGeos.push(makeSlopedWallBox(.128,.934,.126,bx+nx*off,cy+yRampartTop+.193,bz+nz*off,0));
          walkGeos.push(makeSlopedWallBox(.16,.19,1.31,bx+nx*(halfT+.49),cy+yRampartTop-.45,bz+nz*(halfT+.49),0));
        }
      }
    }

    // 6. Continuous inner patrol walkway timber deck & rail (city-facing +n side only, clean outer masonry face!)
    if (!isLongWall) {
      if(gallery){
        const {timber,stone,tiles}=gallery.finish();
        walkGeos.push(timber);
        socleGeos.push(stone);
        copingGeos.push(tiles);
      }
      pushContinuousRibbon(walkGeos, stations, nx, nz, {
        y0Offset: yRampartTop - 0.36,
        y1Offset: yRampartTop - 0.16 - (gallery ? deckRebate : 0),
        halfBotOut: -(halfT - 0.10),
        halfBotIn: halfT + 1.12,
        halfTopOut: -(halfT - 0.10),
        halfTopIn: halfT + 1.12,
        includeTop: true,
        includeBottom: true,
      });
      pushContinuousRibbon(walkGeos, stations, nx, nz, {
        y0Offset: yRampartTop + 0.64,
        y1Offset: yRampartTop + 0.78,
        halfBotOut: -(halfT + 0.96),
        halfBotIn: halfT + 1.10,
        halfTopOut: -(halfT + 0.96),
        halfTopIn: halfT + 1.10,
        includeTop: true,
        includeBottom: true,
      });
    }

    for(const t of towers){
      const foot=[grade(t.x,t.z)];
      for(const a of [-t.half,t.half])for(const b of [-t.half,t.half])
        foot.push(grade(t.x+a*tx+b*nx,t.z+a*tz+b*nz));
      towerTransforms.push({...t,y:Math.max(...foot)});
    }
  }

  // Recessed courts use the existing fabric and batches. Keep the centre
  // open to the sky and follow the local slope back to the inner street.
  for(const gs of gateSpecs){
    const sides=gateCourt(gs.gate);
    gs.courtRuns=[];
    // Both lengths at a corner share one diagonal plane. Each course
    // keeps its own width all the way around the outside of the bend.
    const miters=new Map();
    for(const {a,b} of sides){
      const next=sides.find(s=>s.a===b);
      if(!next)continue;
      const ux=b[0]-a[0],uz=b[1]-a[1],u=Math.hypot(ux,uz);
      const vx=next.b[0]-b[0],vz=next.b[1]-b[1],v=Math.hypot(vx,vz);
      const divisor=u*v+ux*vx+uz*vz;
      miters.set(b,[-(uz*v+vz*u)/divisor,(ux*v+vx*u)/divisor]);
    }
    for(const {a,b,width} of sides){
      const dx=b[0]-a[0], dz=b[1]-a[1], length=Math.hypot(dx,dz);
      const steps=Math.ceil(length/2.5);
      const stations=Array.from({length:steps+1},(_,i)=>{
        const t=i/steps, x=a[0]+t*dx, z=a[1]+t*dz;
        return {x,z,d:t*length,y:heightAt(x,z)};
      });
      stations[0].miter=miters.get(a);
      stations.at(-1).miter=miters.get(b);
      const layer=(list,base,top,half,crest=half)=>pushContinuousRibbon(list,stations,-dz/length,dx/length,{
        y0Offset:base,y1Offset:top,halfBotOut:half,halfTopOut:crest,halfBotIn:half,halfTopIn:crest,
        includeTop:list!==socleGeos,
        // The tile projects 125 mm beyond the narrower plaster face.
        // Its soffit is visible from the Eridanos and inside the courts.
        includeBottom:list===copingGeos||crest<half,
      });
      // The visible limestone beds into the backing. A sloping shoulder
      // covers the top joints without a narrow sunlit shelf at eye height.
      const half=width/2+.01,top=1.38;
      gs.courtRuns.push({stations,half,top});
      layer(socleGeos,-1.35,top,coreWidth(2*half)*.5);
      layer(socleGeos,top-.02,1.51,half,width/2-.09);
      layer(rampartGeos,1.51,5.375,width/2-.09);
      layer(copingGeos,5.36,5.55,width/2+.035);
    }
  }

  // Merge the entire continuous curtain wall into just 4 batched draw calls (ZERO per-segment instancing artifacts!)
  const addBatchedCurtain = (geos, mat, castShadow, label) => {
    if (!geos.length) return;
    if(mat===mudbrickMat)for(const geo of geos)plasterTint(geo);
    if(mat===socleMat||mat===mudbrickMat||label==='tower-quoins')for(const geo of geos)wallProfile(geo);
    const merged = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
    if (!merged) return;
    const mesh = new THREE.Mesh(merged, mat);
    mesh.castShadow = castShadow;
    mesh.userData.castShadow = castShadow;
    mesh.receiveShadow = true;
    mesh.name = `${name}:${label}`;
    group.add(mesh);
  };
  addBatchedCurtain(socleGeos, socleMat, !isLongWall, 'continuous-socle');
  addBatchedCurtain(rampartGeos, mudbrickMat, !isLongWall, 'continuous-mudbrick-rampart');
  addBatchedCurtain(copingGeos, roofMat, false, 'continuous-terracotta-coping');
  addBatchedCurtain(walkGeos, timberMat, false, 'continuous-parodos-walk');

  const dummy = new THREE.Object3D();

  // One instanced masonry shell with openings on all four returns.
  // The floor clears the wall walk and the roof clears the parapet.
  if (towerTransforms.length > 0) {
    const tH=wallH+9.50,tW=7,wy=tH-3.90,low=wy-.69,high=wy+.69;
    const tBodyParts=[
      boxG(tW,low+6,tW,0,(low-6)/2,0),
      boxG(tW,tH-2-high,tW,0,(high+tH-2)/2,0),
      boxG(tW+.45,.38,tW+.45,0,tH-2.35,0),
      boxG(tW+.35,.32,tW+.35,0,wallH*.65,0),
    ];
    const jamb=.46;
    for(const f of [-1,1]){
      const face=f*(tW-jamb)/2;
      // Two open windows on the broad face and one at either side.
      for(const [a,b] of [[-tW/2,-1.83],[-1.07,1.07],[1.83,tW/2]])
        tBodyParts.push(boxG(b-a,1.38,jamb,(a+b)/2,wy,face));
      for(const side of [-1,1]){
        const end=tW/2-jamb;
        tBodyParts.push(boxG(jamb,1.38,end-.38,face,wy,side*(end+.38)/2));
      }
    }
    // Corner quoins on watchtowers
    const quoins=[];
    // They lie in the level 68 cm courses of the tower, long and short in turn, so
    // they are set in the world and not in the frame of the instanced tower.
    const covers=isLongWall?towerTransforms:towerTransforms.filter((t,i)=>!(i%2)),BED=.68;
    for(const t of covers){
      const half=tW*.5*t.scale,c=Math.cos(t.rotY),s=Math.sin(t.rotY),foot=Math.floor((t.y-1.3)/BED),head=Math.floor((t.y+(low-.1)*t.sy)/BED);
      for(let r=foot;r<head;r++)for(const [sx,sz] of [[-1,-1],[-1,1],[1,-1],[1,1]]){
        const long=r%2===0===(sx===sz),qx=long?1.06:.6,qz=long?.6:1.06,x=sx*(half-qx/2+.012),z=sz*(half-qz/2+.012);
        quoins.push(boxG(qx,BED,qz,0,0,0).rotateY(t.rotY).translate(t.x+x*c+z*s,(r+.5)*BED,t.z-x*s+z*c));
      }
    }
    const tBodyGeo = mergeGeometries(tBodyParts, false);
    wallProfile(tBodyGeo,low);

    const tTimberParts = [
      boxG(tW-2*jamb,.075,tW-2*jamb,0,low+.0375,0),
      boxG(tW + 1.05, 0.26, tW + 1.05, 0, tH - 2.12, 0), // overhanging timber eave plate
    ];
    for (const side of [-1, 1]) {
      for (const wx of [-1.45, 1.45]) {
        // Framed cedar window casing + lintel/sill + paired side-hinged wooden defensive shutters swung open!
        tTimberParts.push(
          boxG(0.96, 0.14, 0.22, wx, wy + 0.74, side * (tW * 0.5 + 0.08)),
          boxG(0.96, 0.14, 0.24, wx, wy - 0.74, side * (tW * 0.5 + 0.09)),
          boxG(0.11, 1.44, 0.20, wx - 0.42, wy, side * (tW * 0.5 + 0.07)),
          boxG(0.11, 1.44, 0.20, wx + 0.42, wy, side * (tW * 0.5 + 0.07)),
          // Left & right open wooden shutter leaves framing the tower embrasure
          boxG(0.38, 1.32, 0.09, wx - 0.62, wy, side * (tW * 0.5 + 0.15), 0, side * 0.28),
          boxG(0.38, 1.32, 0.09, wx + 0.62, wy, side * (tW * 0.5 + 0.15), 0, -side * 0.28),
        );
      }
      tTimberParts.push(
        boxG(0.22, 0.14, 0.96, side * (tW * 0.5 + 0.08), tH - 3.16, 0),
        boxG(0.24, 0.14, 0.96, side * (tW * 0.5 + 0.09), tH - 4.64, 0),
        boxG(0.09, 1.32, 0.38, side * (tW * 0.5 + 0.15), tH - 3.9, -0.62, 0, -side * 0.28),
        boxG(0.09, 1.32, 0.38, side * (tW * 0.5 + 0.15), tH - 3.9, 0.62, 0, side * 0.28),
      );
    }
    for(const rx of [-2.2,0,2.2])
      tTimberParts.push(boxG(.18,.18,tW+1.45,rx,tH-2.26,0));
    const tTimberGeo = mergeGeometries(tTimberParts, false);

    // Authentic 5th-c. Athenian low-pitched classical tile garrison roof (shallow ~14° slope, ZERO medieval orange pyramid!)
    const tRoofGeo = buildTiledPyramidRoofGeo(tW, tW, 0.96, 0.48);
    tRoofGeo.translate(0, tH - 2.02, 0);

    // Every other tower of the city wall has a stone foot, a brick shaft
    // under plaster and an open fighting platform in place of the roof.
    const open=isLongWall?[]:towerTransforms.filter((t,i)=>i%2),covered=isLongWall?towerTransforms:towerTransforms.filter((t,i)=>!(i%2));
    const sets=[[covered,[[tBodyGeo,porosMat,true],[tTimberGeo,timberMat],[tRoofGeo,roofMat]]]];
    if(open.length){
      const foot=mergeGeometries([boxG(tW+.36,8.1,tW+.36,0,-1.95,0),boxG(tW+.54,.2,tW+.54,0,2.1,0),
        boxG(tW+.3,.2,tW+.3,0,tH-2.05,0)],false);
      const deck=tH-1.95,shaft=[boxG(tW,low-2.1,tW,0,(low+2.1)/2,0),boxG(tW,tH-2-high,tW,0,(high+tH-2)/2,0)],caps=[];
      for(const f of [-1,1]){
        const face=f*(tW-jamb)/2;
        for(const [a,b] of [[-tW/2,-1.83],[-1.07,1.07],[1.83,tW/2]])shaft.push(boxG(b-a,1.38,jamb,(a+b)/2,wy,face));
        for(const side of [-1,1]){const end=tW/2-jamb;shaft.push(boxG(jamb,1.38,end-.38,face,wy,side*(end+.38)/2))}
        shaft.push(boxG(tW+.2,.75,.48,0,deck+.37,f*(tW/2-.14)),boxG(.48,.75,tW-.7,f*(tW/2-.14),deck+.37,0));
        for(let i=0;i<4;i++){
          const u=(i-1.5)*1.86;
          shaft.push(boxG(1.2,1.2,.48,u,deck+1.35,f*(tW/2-.14)));
          caps.push(tileSaddle(1.32).scale(1,.75,.6).translate(u,deck+1.97,f*(tW/2-.14)));
          if(i%3){shaft.push(boxG(.48,1.2,1.2,f*(tW/2-.14),deck+1.35,u));
            caps.push(tileSaddle(1.32).scale(1,.75,.6).rotateY(Math.PI/2).translate(f*(tW/2-.14),deck+1.97,u))}
        }
      }
      const brick=mergeGeometries(shaft,false);
      wallProfile(foot,0);wallProfile(brick,0);plasterTint(brick);
      // Shutters, sills and the ends of the floor beams.
      const wood=[...tTimberParts.filter((g,i)=>i!==1&&i<tTimberParts.length-3),boxG(tW-.6,.12,tW-.6,0,deck+.02,0)];
      for(const y of [low-.4,tH-2.35])for(let i=-2;i<=2;i++)wood.push(boxG(.17,.19,tW+.5,i*1.45,y,0));
      sets.push([open,[[foot,porosMat,true],[brick,mudbrickMat,true],[mergeGeometries(wood,false),timberMat],[mergeGeometries(caps,false),roofMat]]]);
    }
    if(quoins.length)addBatchedCurtain(quoins,porosMat,false,'tower-quoins');
    for(const [spots,kinds] of sets)for(const [geo,mat,cast] of kinds){
      const im=new THREE.InstancedMesh(geo,mat,spots.length);
      im.castShadow=!!cast;if(!cast)im.userData.castShadow=false;else im.receiveShadow=true;
      spots.forEach((t,i)=>{
        dummy.position.set(t.x,t.y,t.z);dummy.rotation.set(0,t.rotY,0);dummy.scale.set(t.scale,t.sy,t.scale);
        dummy.updateMatrix();im.setMatrixAt(i,dummy.matrix);
      });
      im.userData.staticPlacements=true;
      group.add(im);
    }
  }

  // Monumental Double-Tower Gatehouses (Dipylon, Sacred Gate, Piraeus Gate, etc.)
  // with deep sloped-terrain plinths, dressed Pentelic stone threshold paving slabs, sunk bronze
  // gate-pivot sockets (`strophinges`), carved stone wheel-guard bollards (`proboloi`),
  // projecting corner quoins, crenellated gallery parapets & crisp battlement shadow corbels!
  const gateAudit = [];
  for (const gs of gateSpecs) {
    if(!gateClosure(gs.gate)){
      const {group:road,leaves,limestone,audit}=roadGate(gs,sharedMats,{quadG,triG,beamBetweenG,boxG,merge:mergeGeometries,hipRoof:buildTiledPyramidRoofGeo,saddle:tileSaddle});
      group.add(road);fitted.push(limestone,leaves);gateAudit.push(audit);
      continue;
    }
    const g = new THREE.Group();
    g.name = `gate-${gs.gate.id}`;
    const y = heightAt(gs.x, gs.z);
    g.position.set(gs.x, y, gs.z);
    g.rotation.y = gs.rotY;

    const cosR = Math.cos(gs.rotY);
    const sinR = Math.sin(gs.rotY);
    const toWorldXZ = (lx, lz) => [gs.x + lx * cosR + lz * sinR, gs.z - lx * sinR + lz * cosR];
    const relGroundAt = (lx, lz) => {
      const [wx, wz] = toWorldXZ(lx, lz);
      return heightAt(wx, wz) - y;
    };

    const gw = gs.gate.width;
    const isMajor = !!gs.gate.major;
    const {tw,td,offset}=gatePlan(gs.gate);
    const th = isMajor ? 15.0 : 12.2;
    let worstCornerGap = 0;

    const closure=gateClosure(gs.gate);
    const dressed=stoneFaces(95000+gs.gate.idx*100);
    const backing=coreWidth;
    // Flanking twin stone gate towers with per-corner terrain-seated 2-tier stepped stone plinths, ashlar courses & quoins
    for (const side of [-1, 1]) {
      const tx = side * offset;
      // Sample ALL 4 outer plinth corners + tower center to guarantee ZERO floating corners & ZERO buried plinths on sloped hills!
      const pHalfW = tw * 0.5 + 0.82;
      const pHalfD = td * 0.5 + 0.82;
      let minCornerRel = relGroundAt(tx, 0);
      let maxCornerRel = minCornerRel;
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const hRel = relGroundAt(tx + sx * pHalfW, sz * pHalfD);
          if (hRel < minCornerRel) minCornerRel = hRel;
          if (hRel > maxCornerRel) maxCornerRel = hRel;
        }
      }
      const lowerBot = Math.min(-3.8, minCornerRel - 2.6);
      const lowerTop = Math.max(1.08, maxCornerRel + 0.42);
      const lowerH = lowerTop - lowerBot;
      const upperH = .72;
      const upperTop = lowerTop + upperH;
      if (lowerBot > minCornerRel) worstCornerGap = Math.max(worstCornerGap, lowerBot - minCornerRel);

      // 2-tier stepped ashlar stone plinth base seating tower deeply into sloped terrain (0 floating corners!)
      const foot=Math.max(lowerBot,minCornerRel-.45);
      dressed.plinth(tx,tw/2+.81,td/2+.81,foot,lowerTop,toWorldXZ,y);
      dressed.plinth(tx,tw/2+.42,td/2+.42,lowerTop,upperTop,toWorldXZ,y);
      const plinthLower = new THREE.Mesh(new THREE.BoxGeometry(backing(tw + 1.62), lowerH, backing(td + 1.62)), socleMat);
      plinthLower.position.set(tx, (lowerBot + lowerTop) * 0.5, 0);
      plinthLower.receiveShadow = true;
      g.add(plinthLower);

      const plinthUpper = new THREE.Mesh(new THREE.BoxGeometry(backing(tw + 0.84), upperH, backing(td + 0.84)), socleMat);
      plinthUpper.position.set(tx, lowerTop + upperH * 0.5, 0);
      plinthUpper.castShadow = true;
      plinthUpper.receiveShadow = true;
      g.add(plinthUpper);

      const plinthCap = new THREE.Mesh(chamferBox(tw + 1.02, 0.26, td + 1.02, 0.045, 2), porosMat);
      plinthCap.position.set(tx, upperTop + 0.10, 0);
      plinthCap.castShadow = true;
      g.add(plinthCap);

      courtTower(g,sharedMats,tx,tw,td,upperTop+.20,th,[-1.8,1.8]);

      // Overhanging timber eave fascia + projecting rafter tails + 3D corrugated-tile hipped pyramid roof
      const eave = new THREE.Mesh(new THREE.BoxGeometry(tw + 1.15, 0.30, td + 1.15), timberMat);
      eave.position.set(tx, th + 0.08, 0);
      g.add(eave);
      for (const rx of [-tw * 0.34, 0, tw * 0.34]) {
        const rafter = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.20, td + 1.55), timberMat);
        rafter.position.set(tx + rx, th - 0.08, 0);
        g.add(rafter);
      }

      // Authentic 5th-c. Classical low-pitched garrison roof (~13° slope, NO medieval pyramid cap & NO fantasy blue banners!)
      const gateRoofGeo = buildTiledPyramidRoofGeo(tw, td, 1.18, 0.52);
      const roof = new THREE.Mesh(gateRoofGeo, roofMat);
      roof.position.set(tx, th + 0.20, 0);
      roof.castShadow = true;
      g.add(roof);
    }

    // Both Kerameikos courts open at the country end.
    const court=courtDoors(closure,sharedMats,buildTiledPyramidRoofGeo);
    group.add(g,court.group);fitted.push(court.leaves);
    for(const {stations,half,top} of gs.courtRuns)dressed.curtain(stations,half,{top,capEnds:true});
    fitted.push(dressed.finish('plinths-'+gs.gate.id,sharedMats.limestone));
    gateAudit.push({id:gs.gate.id,worstCornerGap:Number(worstCornerGap.toFixed(3)),
      hasThreshold:true,bollards:0,pivotSockets:closure.doors.length});
  }
  group.userData.gateAudit = gateAudit;

  // Batch-merge all static non-banner Mesh children by (material, castShadow) so 1,400+ wall/tower/gate/stud
  // meshes collapse into ~8 batched WebGPU draw calls with ZERO visual change!
  group.updateMatrixWorld(true);
  const buckets = new Map();
  const toRemove = [];
  const skipShadowMats = new Set([sharedMats.bronzeMat, sharedMats.darkSlitMat, sharedMats.timberMat]);

  group.traverse((obj) => {
    if (!obj.isMesh || obj.isInstancedMesh) return;
    if (obj.material === sharedMats.flameMat) {
      obj.castShadow = false;
      obj.userData.castShadow = false;
      return;
    }
    const cs = !isLongWall && !skipShadowMats.has(obj.material) && obj.castShadow !== false && obj.userData.castShadow !== false;
    const key = `${obj.material.uuid}|${cs ? 1 : 0}`;
    if (!buckets.has(key)) buckets.set(key, { mat: obj.material, castShadow: cs, geos: [] });
    const raw = obj.geometry;
    const gClone = raw.index ? raw.toNonIndexed() : raw.clone();
    gClone.applyMatrix4(obj.matrixWorld);
    if (!gClone.attributes.normal) gClone.computeVertexNormals();
    if (!gClone.attributes.uv) {
      const n = gClone.attributes.position.count;
      gClone.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    }
    for (const k of Object.keys(gClone.attributes)) {
      if (k !== 'position' && k !== 'normal' && k !== 'uv' && k !== 'wallProfile' && !(k==='color'&&obj.material===mudbrickMat)) gClone.deleteAttribute(k);
    }
    if(obj.material===mudbrickMat)plasterTint(gClone);
    if(obj.material===socleMat||obj.material===mudbrickMat||obj.material===porosMat)wallProfile(gClone);
    buckets.get(key).geos.push(gClone);
    toRemove.push(obj);
  });

  for (const obj of toRemove) {
    if (obj.parent) obj.parent.remove(obj);
  }
  for (const b of buckets.values()) {
    if (!b.geos.length) continue;
    const merged = b.geos.length === 1 ? b.geos[0] : mergeGeometries(b.geos, false);
    if (!merged) continue;
    const m = new THREE.Mesh(merged, b.mat);
    m.castShadow = b.castShadow;
    m.userData.castShadow = b.castShadow;
    m.receiveShadow = true;
    m.name = `${name}:batched-${b.castShadow ? 'shadow' : 'fast'}`;
    declareRole(m, { sector: isLongWall ? 840 : 320 });
    if(!isLongWall && b.mat === mudbrickMat && b.castShadow) declareRole(m, { occluder: 'cityWall' });
    group.add(m);
  }
  // Each small sector retains its indexed faces and its own culling bounds.
  // The leaves of the gates are among them: they turn (gate-leaves.js).
  for(const mesh of fitted)group.add(mesh);
  return group;
}

/** Build a pitched weathered-canvas tent geometry with catenary-sagging side slopes & open front flap. */
/** Build dense wartime 406 BCE refugee camp inside the Long Walls corridor & inner wall margins (Thucydides 2.17). */
function buildLongWallsRefugeeShelters(sharedMats) {
  const group = new THREE.Group();
  group.name = 'long-walls-refugee-shelters';
  const timberMat = sharedMats.timberMat;
  const stoneMat = sharedMats.socleMat;
  const flameMat = sharedMats.flameMat;
  const emberMat = new THREE.MeshBasicNodeMaterial({ color: 0xff5a14 });

  const {fires}=campSites();
  // Campfire rings + wooden cooking tripods over 48 glowing campfires along the Long Walls corridor & inner wall camps
  const fireCount=fires.length;
  const ringParts = [];
  for (let s = 0; s < 10; s++) {
    const a = (s / 10) * Math.PI * 2;
    ringParts.push(boxG(0.32, 0.26, 0.28, Math.cos(a) * 0.72, 0.12, Math.sin(a) * 0.72, 0, a));
  }
  const fireRingGeo = mergeGeometries(ringParts, false);
  // This instanced stonework shares the socle material at local grade.
  wallProfile(fireRingGeo,0);
  const tripodParts = [];
  for (let a = 0; a < 3; a++) {
    const ang = (a / 3) * Math.PI * 2;
    tripodParts.push(beamBetweenG([Math.cos(ang) * 0.88, 0.0, Math.sin(ang) * 0.88], [0, 1.55, 0], 0.08, 0.08));
  }
  const pot=[[.1,.62],[.254,.74],[.26,.94],[.22,1.01],[.186,1.01],[.2,.8],[.075,.71]];
  tripodParts.push(nonIdx(new THREE.LatheGeometry(pot.map(p=>new THREE.Vector2(...p)),9)));
  tripodParts.push(nonIdx(new THREE.CircleGeometry(.107,9).rotateX(Math.PI/2).translate(0,.62,0)));
  tripodParts.push(nonIdx(new THREE.CircleGeometry(.081,9).rotateX(-Math.PI/2).translate(0,.71,0)));
  for(const x of [-.21,.21])tripodParts.push(beamBetweenG([x,.97,0],[0,1.52,0],.025,.025));
  const tripodGeo = mergeGeometries(tripodParts, false);
  const emberGeo = nonIdx(new THREE.CylinderGeometry(0.58, 0.64, 0.14, 10).translate(0, 0.08, 0));
  // Under the pot, whose floor hangs 62 cm above the ring.
  const flameGeo = fire('hearth', { y: 0.15, bowl: 0.40, height: 0.62 });

  const ringIM = new THREE.InstancedMesh(fireRingGeo, stoneMat, fireCount);
  const tripodIM = new THREE.InstancedMesh(tripodGeo, timberMat, fireCount);
  const emberIM = new THREE.InstancedMesh(emberGeo, emberMat, fireCount);
  const flameIM = new THREE.InstancedMesh(flameGeo, flameMat, fireCount);

  for(const [i,{matrix}] of fires.entries()){
    for(const batch of [ringIM,tripodIM,emberIM,flameIM])batch.setMatrixAt(i,matrix);
  }
  for(const batch of [ringIM,tripodIM,emberIM,flameIM])declareRole(batch,{look:'camp'});
  for (const im of [emberIM, flameIM]) {
    im.castShadow = false;
    im.userData.castShadow = false;
  }
  for(const im of [tripodIM,ringIM]){
    im.castShadow=im.receiveShadow=im.userData.castShadow=true;
    filterStaticInstances(im,.12,true,Infinity,true);
  }
  for(const im of [ringIM,tripodIM])im.userData.staticPlacements=true;
  group.add(ringIM, tripodIM, emberIM, flameIM);
  group.add(buildLongWallShelters(),campKitchen(),campEarth(),campDwellings());
  return group;
}

export function* wallSteps(soil=heightAt) {
  const root = new THREE.Group();
  root.name = 'athens-406bce-fortifications';
  declareRole(root,{front:'own'});

  const gateMap = new Map(HISTORIC_GATES.map((g) => [g.idx, g]));
  const sharedMats = {
    socleMat: createWallStoneSocleMaterial(),
    limestone: marbleMaterial({variant:'limestone',vertexColors:true,coursing:0}),
    mudbrickMat: createWallMudbrickMaterial(),
    porosMat: createGateAshlarMaterial(),
    thresholdMat: marbleMaterial({ variant: 'pentelic', tint: 0xcfc2ab, roughness: 0.84, weatheredTrim: true }),
    roofMat: createWallRoofTileMaterial(),
    timberMat: createWallTimberMaterial(),
    bronzeMat: bronzeMaterial(),
    darkSlitMat: new THREE.MeshStandardNodeMaterial({ color: 0x352a22, roughness: 0.94, metalness: 0.0 }),
    flameMat: fireMaterial(),
  };

  root.add(buildFortificationPolyline(THEMISTOCLEAN_WALL_RING, {
    closed: true,
    gateIndices: gateMap,
    wallH: 7.4,
    thick: 3.2,
    name: 'themistoclean-city-wall',
    sharedMats,
  }));

  // 2. North, Middle/South & Phaleric Long Walls stretching SW to Piraeus & Phaleron!
  yield;
  root.add(buildFortificationPolyline(LONG_WALLS.north, {
    closed: false, wallH: 8.2, thick: 3.6, name: 'long-wall-north', doubleBattlements: true, sharedMats,
  }));
  yield;
  root.add(buildFortificationPolyline(LONG_WALLS.south, {
    closed: false, wallH: 8.2, thick: 3.6, name: 'long-wall-south', doubleBattlements: true, sharedMats,
  }));
  yield;
  root.add(buildFortificationPolyline(LONG_WALLS.phaleric, {
    closed: false, wallH: 7.0, thick: 3.2, name: 'long-wall-phaleric', doubleBattlements: true, sharedMats,
  }));

  // 3. Dense wartime 406 BCE pitched-canvas refugee camps with glowing campfires between the Long Walls & inner wall margins
  yield;
  root.add(buildLongWallsRefugeeShelters(sharedMats));
  yield;
  const vacant=plantingClearance();
  root.add(wallMargin(soil,vacant),roadsideWork(vacant));
  yield;
  root.add(marginClumps('long-walls:highway-verges',highwayMargins(atticaGround,vacant),92));
  yield;
  root.add(waysideOffering(soil,sharedMats.limestone));
  // Flames for the gate torches and watch fires (gate-fires.js).
  // Read by outworks.js for the fitted stones near the walker.
  root.userData.limestone=sharedMats.limestone;

  return root;
}
/** The same at one go. */
export function buildAthensFortifications(...how){return whole(()=>wallSteps(...how))}
