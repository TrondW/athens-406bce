// Themistoclean City Wall (~6.5 km circuit), 9 Historic Gates, Square Towers & Long Walls to Piraeus
// Historically grounded 406 BCE construction: rough stone socle + plastered sun-dried mudbrick ramparts,
// crenellated battlements, timber wall-walk brackets, quoin-dressed double-tower gates with Aegean-blue
// Athenian banners, and wartime pitched-canvas refugee encampments with campfires (Thucydides 2.17).
import * as THREE from 'three/webgpu';
import {
  color, vec2, vec3, float, uv, attribute, positionLocal, positionWorld, normalWorld, normalWorldGeometry,
  cameraViewMatrix, transformNormalByViewMatrix, texture, normalMap, time,
  mix, smoothstep, clamp, abs, select, fract, floor, sin, cos, pow, bumpMap, mx_noise_float, mx_fractal_noise_float,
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
import {dryWallSpans} from '../geo/wall-channels.js';
import {courtTower,courtDoors} from './kerameikos-gates.js';
import {buildLongWallShelters,shelterCloth} from './long-wall-shelters.js';
import {campKitchen} from './camp-kitchen.js';
import {campEarth} from './camp-earth.js';
import {waysideOffering} from './itonian-offering.js';
import {roadsideWork} from './roadside-work.js';
import {campSites} from './long-wall-camp.js';
import {stoneFaces,stoneBed,coreWidth} from './kerameikos-stone.js';
import {beamSpacing,deckRebate,galleryFinish} from './kerameikos-walk.js';
import {runoff,outerPlaster,plasterTint} from './curtain-runoff.js';
import {wallMargin,marginClumps,highwayMargins} from './wall-margin.js';
import {plantingClearance} from '../world/house-clearance.js';
import { mulberry32 } from '../core/rng.js';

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

/** Animated WebGPU TSL Aegean-blue Athenian Gatehouse Banner material with gold border & owl emblem motif. */
function createAthenianBannerMaterial() {
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.78,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  mat.name = 'athens-gate-banner-tsl';

  const u = uv().x;
  const v = uv().y; // 1 = top rod, 0 = bottom swallowtail hem
  const wp = positionWorld;

  // Gentle breeze billow anchored at top crossbar (v = 1 -> 0 displacement)
  const hang = float(1.0).sub(v);
  const wave = sin(time.mul(2.3).add(wp.x.mul(0.25)).add(wp.z.mul(0.25)).add(hang.mul(4.5)))
    .mul(hang.mul(hang)).mul(0.22);
  const ripple = cos(time.mul(3.6).add(u.mul(6.0)).add(hang.mul(5.5))).mul(hang).mul(0.05);
  mat.positionNode = positionLocal.add(vec3(float(0.0), float(0.0), wave.add(ripple)));

  // Woven fabric texture
  const weave = sin(u.mul(90.0)).mul(sin(v.mul(180.0))).mul(0.03);
  const clothNoise = mx_noise_float(wp.mul(2.5)).mul(0.5).add(0.5);

  // V6 Vibrant Royal Aegean Blue (#1e4675) + Burnished Gold Athena Owl & Olive Wreath Banner (media/shot1.jpg & shot2.jpg!)
  const aegeanDeep = color(0x112c56);
  const aegeanMid = color(0x1e4675);
  const goldTrim = color(0xe4b64a);

  const sideBorder = smoothstep(0.06, 0.085, u).mul(float(1.0).sub(smoothstep(0.125, 0.15, u)))
    .add(smoothstep(0.85, 0.875, u).mul(float(1.0).sub(smoothstep(0.915, 0.94, u))));
  const innerLine = smoothstep(0.165, 0.18, u).mul(float(1.0).sub(smoothstep(0.195, 0.21, u)))
    .add(smoothstep(0.79, 0.805, u).mul(float(1.0).sub(smoothstep(0.82, 0.835, u))));
  const hemBorder = smoothstep(0.12, 0.145, v).mul(float(1.0).sub(smoothstep(0.185, 0.21, v)))
    .add(smoothstep(0.87, 0.89, v).mul(float(1.0).sub(smoothstep(0.92, 0.94, v))));

  // Stylized Athenian golden olive-wreath medallion + owl body & wings centered on upper-middle banner
  const du = u.sub(0.5).mul(1.0);
  const dv = v.sub(0.58).mul(2.4);
  const rad = du.mul(du).add(dv.mul(dv)).sqrt();
  const wreathRing = smoothstep(0.24, 0.27, rad).mul(float(1.0).sub(smoothstep(0.31, 0.34, rad)));
  const owlBody = float(1.0).sub(smoothstep(0.09, 0.13, du.mul(1.35).mul(du.mul(1.35)).add(dv.mul(0.85).mul(dv.mul(0.85))).sqrt()));
  const owlHead = float(1.0).sub(smoothstep(0.06, 0.09, du.mul(1.15).mul(du.mul(1.15)).add(dv.sub(0.11).mul(dv.sub(0.11))).sqrt()));
  const goldMask = clamp(sideBorder.add(innerLine.mul(0.75)).add(hemBorder).add(wreathRing).add(owlBody.mul(0.92)).add(owlHead.mul(0.95)), 0.0, 1.0);

  const sunFade = float(1.0).sub(smoothstep(0.0, 0.35, v)).mul(0.10);
  let col = mix(aegeanDeep, aegeanMid, clothNoise.mul(0.50).add(v.mul(0.32)));
  col = mix(col, goldTrim, goldMask);
  col = mix(col, col.mul(vec3(1.10, 1.06, 1.00)), sunFade);
  col = col.mul(float(0.90).add(weave.mul(1.8)).add(clothNoise.mul(0.12)));

  mat.colorNode = col;
  mat.metalnessNode = goldMask.mul(0.42);
  mat.roughnessNode = clamp(mix(float(0.84), float(0.42), goldMask), 0.38, 0.92);
  return mat;
}

/** Build a subdivided hanging banner geometry with swallowtail notch at bottom (top at y = 0, hangs down to -H). */
function buildBannerGeo(W = 1.65, H = 4.6) {
  const nx = 4, ny = 8;
  const parts = [];
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const u0 = i / nx, u1 = (i + 1) / nx;
      const v0 = j / ny, v1 = (j + 1) / ny;
      const pt = (u, v) => {
        const x = (u - 0.5) * W;
        // Subtle swallowtail V-cut along bottom edge (v == 0)
        const notch = (1 - v) * (1 - v) * Math.max(0, 1 - Math.abs(u - 0.5) * 2.2) * 0.55;
        const y = -(1 - v) * H + notch;
        return [x, y, 0];
      };
      parts.push(quadG(pt(u0, v0), pt(u1, v0), pt(u1, v1), pt(u0, v1), [u0, v0], [u1, v0], [u1, v1], [u0, v1]));
    }
  }
  return mergeGeometries(parts, false);
}

/** Weathered woven canvas TSL material for wartime Long Walls refugee tents. */
function createRefugeeCanvasMaterial() {
  const mat = new THREE.MeshStandardNodeMaterial({
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  mat.name = 'refugee-weathered-canvas-tsl';
  // Share the stitched linen with the individually fitted households.
  // This kit uses one UV interval for the entire length of a panel.
  mat.map=mat.bumpMap=shelterCloth().clone();
  mat.map.repeat.set(4.6,3.62);
  mat.bumpScale=.0024;

  const wp = positionWorld;
  const u = uv().x;
  const v = uv().y;
  const weave = sin(u.mul(120.0)).mul(sin(v.mul(120.0))).mul(0.03);
  const grime = mx_noise_float(wp.mul(0.85)).mul(0.5).add(0.5);
  const dustBase = float(1.0).sub(smoothstep(0.0, 0.38, v));
  const seam = smoothstep(0.46, 0.50, abs(u.sub(0.5))).mul(0.18);

  let col = vec3(1.0, 0.98, 0.93).mul(float(0.82).add(grime.mul(0.24)).add(weave));
  col = mix(col, col.mul(vec3(0.72, 0.65, 0.56)), dustBase.mul(0.55));
  col = col.mul(float(1.0).sub(seam));

  mat.colorNode = col.mul(texture(mat.map,uv().mul(vec2(4.6,3.62))).rgb);
  mat.normalNode = bumpMap(grime.mul(0.5).add(weave.mul(5.0)), float(0.28));
  return mat;
}

/** Animated translucent additive volumetric fire TSL material (ZERO opaque orange cones!). */
function createCampfireFlameMaterial() {
  const mat = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  mat.name = 'refugee-campfire-flame-tsl';

  const u = uv().x.sub(0.5).mul(2.0);
  const v = uv().y;
  const wp = positionWorld;
  const turb = mx_noise_float(vec3(u.mul(3.4).add(wp.x), v.mul(4.8).sub(time.mul(4.8)), wp.z)).mul(0.34);
  const halfW = float(0.86).mul(pow(clamp(float(1.0).sub(v), 0.001, 1.0), float(0.85))).mul(smoothstep(0.0, 0.16, v));
  const dist = abs(u.add(turb.mul(v))).div(halfW.add(0.001));
  const mask = smoothstep(1.0, 0.12, dist).mul(smoothstep(1.0, 0.42, v)).mul(smoothstep(0.0, 0.08, v));
  const core = smoothstep(0.74, 0.05, dist).mul(float(1.0).sub(v.mul(0.75)));

  const colOuter = color(0xff4208);
  const colMid = color(0xff9b1e);
  const colCore = color(0xfff0aa);
  const flameCol = mix(mix(colOuter, colMid, smoothstep(0.10, 0.55, core)), colCore, smoothstep(0.55, 0.92, core));
  mat.colorNode = flameCol.mul(float(2.2));
  mat.opacityNode = clamp(mask.mul(0.90), 0.0, 1.0);
  return mat;
}

/** Build crossed volumetric flame vane geometry for gate torches & campfires (replaces solid ConeGeometry!). */
function buildCrossedFlameGeo(w = 0.56, h = 0.92) {
  const parts = [];
  for (const ang of [0, Math.PI * 0.33, Math.PI * 0.67]) {
    const p = new THREE.PlaneGeometry(w, h, 3, 6);
    p.translate(0, h * 0.5, 0);
    p.rotateY(ang);
    parts.push(nonIdx(p));
  }
  return mergeGeometries(parts, false);
}

/** Add projecting alternating long/short stone corner quoins up all 4 vertical corners of a tower. */
function addTowerQuoins(group, porosMat, tw, th, td, xCenter, yBase, zCenter) {
  const quoinParts = [];
  const courseH = 0.72;
  const nCourses = Math.floor((th - 0.6) / courseH);
  for (let c = 0; c < nCourses; c++) {
    const cy = yBase + 0.4 + c * courseH;
    const even = c % 2 === 0;
    const qx = even ? 1.05 : 0.62;
    const qz = even ? 0.62 : 1.05;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        quoinParts.push(boxG(
          qx, courseH - 0.08, qz,
          xCenter + sx * (tw * 0.5 - qx * 0.5 + 0.14),
          cy,
          zCenter + sz * (td * 0.5 - qz * 0.5 + 0.14),
        ));
      }
    }
  }
  // Horizontal stone stringcourse & top cornice band
  quoinParts.push(boxG(tw + 0.42, 0.36, td + 0.42, xCenter, yBase + th * 0.52, zCenter));
  quoinParts.push(boxG(tw + 0.52, 0.42, td + 0.52, xCenter, yBase + th - 0.15, zCenter));

  const mesh = new THREE.Mesh(mergeGeometries(quoinParts, false), porosMat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
}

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

/**
 * Build the terrain-following curtain. Near the Sacred Gate the masonry
 * follows the phase-2 interpretation in Theocharaki (2011), p. 112.
 * The reconstructed upper works include plastered mudbrick and a
 * continuous parapet walk with terracotta coping.
 */
function buildFortificationPolyline(pts, { closed = false, gateIndices = new Map(), wallH = 7.2, thick = 3.2, name = 'wall', doubleBattlements = false, sharedMats }) {
  const group = new THREE.Group();
  group.name = name;

  const { socleMat, mudbrickMat, porosMat, roofMat, timberMat, bronzeMat, darkSlitMat, bannerMat, flameMat, thresholdMat } = sharedMats;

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
  const fitted=[];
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

  for(const {i,start:dStart,stop:dEnd,towers,gate0,gate1,startBank,endBank} of dryWallSpans(pts,gateIndices,halfT*.58)){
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

    // The phase-2 repair is securely attested only in the Kerameikos.
    // Limit the fitted faces to the western approach and Dipylou run.
    const kerameikos=closed && [gate0,gate1].some(g=>g?.id==='sacred'||g?.id==='dipylon');
    const gallery=closed&&gate0?.id==='dipylon'
      ? galleryFinish(stations,halfT,yRampartTop,towers)
      : null;
    if(!isLongWall){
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
      }
    }else{
      // Retain the distant Long Walls profile.
      pushContinuousRibbon(socleGeos, stations, nx, nz, {
        y0Offset: -4.8,
        y1Offset: 1.35,
        halfBotOut: halfT + 0.64,
        halfBotIn: halfT + 0.32,
        halfTopOut: halfT + 0.44,
        halfTopIn: halfT + 0.22,
        includeTop: false,
      });
      // The narrow, horizontal ledge caught a full sun pixel at every
      // grazing stair-step along the course. Slope the upper arris into
      // the second course and share both edges with the adjacent stone.
      pushContinuousRibbon(socleGeos, stations, nx, nz, {
        y0Offset: 1.35,
        y1Offset: 1.45,
        halfBotOut: halfT + 0.44,
        halfBotIn: halfT + 0.22,
        halfTopOut: halfT + 0.34,
        halfTopIn: halfT + 0.20,
        includeTop: false,
      });
      pushContinuousRibbon(socleGeos, stations, nx, nz, {
        y0Offset: 1.45,
        y1Offset: yStringBot,
        halfBotOut: halfT + 0.34,
        halfBotIn: halfT + 0.20,
        halfTopOut: halfT + 0.20,
        halfTopIn: halfT + 0.10,
        includeTop: false,
      });

      // Cap the two stepped courses.
      pushContinuousRibbon(socleGeos, stations, nx, nz, {
        y0Offset: yStringBot,
        y1Offset: yStringTop,
        halfBotOut: halfT + 0.38,
        halfBotIn: halfT + 0.14,
        halfTopOut: halfT + 0.30,
        halfTopIn: halfT + 0.12,
        includeTop: true,
        includeBottom: true,
      });
    }

    // 3. Sun-dried mudbrick/lime-stucco (emplekton) superstructure
    const drains=isLongWall?null:runoff(stations,towers,halfT,yRampartTop,24418+i);
    if(drains?.outlets.size)copingGeos.push(drains.tiles);
    pushContinuousRibbon(rampartGeos, stations, nx, nz, {
      outlets:drains?.outlets,
      y0Offset: yStringTop,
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
      const merlonW = isLongWall ? 2.45 : 1.98;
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
        // Simpler caps on the distant sectors.
        copingGeos.push(makeSlopedWallBox(merlonW + 0.30, 0.15, 1.12, mx, yMid + yBreastTop + merlonH + 0.06, mz, slopePitch));
        copingGeos.push(makeSlopedWallBox(merlonW + 0.22, 0.13, 0.74, mx, yMid + yBreastTop + merlonH + 0.19, mz, slopePitch));
        copingGeos.push(makeSlopedWallBox(merlonW + 0.16, 0.11, 0.34, mx, yMid + yBreastTop + merlonH + 0.30, mz, slopePitch));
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
    if(mat===socleMat||mat===mudbrickMat)for(const geo of geos)wallProfile(geo);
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
    for (let c = 0; c < 10; c++) {
      const cy = -0.8 + c * 1.12;
      const even = c % 2 === 0;
      const qx = even ? 0.92 : 0.56;
      const qz = even ? 0.56 : 0.92;
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          tBodyParts.push(boxG(qx, 0.96, qz, sx * (tW * 0.5 - qx * 0.5 + 0.12), cy, sz * (tW * 0.5 - qz * 0.5 + 0.12)));
        }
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

    const tBodyIM = new THREE.InstancedMesh(tBodyGeo, porosMat, towerTransforms.length);
    const tTimberIM = new THREE.InstancedMesh(tTimberGeo, timberMat, towerTransforms.length);
    const tRoofIM = new THREE.InstancedMesh(tRoofGeo, roofMat, towerTransforms.length);
    tBodyIM.castShadow = true; tBodyIM.receiveShadow = true;
    tTimberIM.castShadow = false; tTimberIM.userData.castShadow = false;
    tRoofIM.castShadow = false; tRoofIM.userData.castShadow = false;

    towerTransforms.forEach((t,idx)=>{
      dummy.position.set(t.x, t.y, t.z);
      dummy.rotation.set(0, t.rotY, 0);
      dummy.scale.set(t.scale,t.sy,t.scale);
      dummy.updateMatrix();
      tBodyIM.setMatrixAt(idx, dummy.matrix);
      tTimberIM.setMatrixAt(idx, dummy.matrix);
      tRoofIM.setMatrixAt(idx, dummy.matrix);
    });
    for(const im of [tBodyIM,tTimberIM,tRoofIM])im.userData.staticPlacements=true;
    group.add(tBodyIM, tTimberIM, tRoofIM);
  }

  // Monumental Double-Tower Gatehouses (Dipylon, Sacred Gate, Piraeus Gate, etc.)
  // with deep sloped-terrain plinths, dressed Pentelic stone threshold paving slabs, sunk bronze
  // gate-pivot sockets (`strophinges`), carved stone wheel-guard bollards (`proboloi`),
  // projecting corner quoins, crenellated gallery parapets & crisp battlement shadow corbels!
  const bannerGeo = buildBannerGeo(2.55, 7.6);
  const gateAudit = [];
  for (const gs of gateSpecs) {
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
    const dressed=closure?stoneFaces(95000+gs.gate.idx*100):null;
    const backing=width=>dressed?coreWidth(width):width;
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
      const upperH = dressed ? .72 : 1.48;
      const upperTop = lowerTop + upperH;
      if (lowerBot > minCornerRel) worstCornerGap = Math.max(worstCornerGap, lowerBot - minCornerRel);

      // 2-tier stepped ashlar stone plinth base seating tower deeply into sloped terrain (0 floating corners!)
      if(dressed){
        const foot=Math.max(lowerBot,minCornerRel-.45);
        dressed.plinth(tx,tw/2+.81,td/2+.81,foot,lowerTop,toWorldXZ,y);
        dressed.plinth(tx,tw/2+.42,td/2+.42,lowerTop,upperTop,toWorldXZ,y);
      }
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

      if(dressed){
        courtTower(g,sharedMats,tx,tw,td,upperTop+.20,th,[-1.8,1.8]);
      }else{
        // Main dressed ashlar tower shaft extending cleanly down into foundation plinth
        const towerBot = Math.min(-2.5, lowerBot + 0.5);
        const towerH = th - towerBot;
        const tower = new THREE.Mesh(new THREE.BoxGeometry(tw, towerH, td), porosMat);
        tower.position.set(tx, towerBot + towerH * 0.5, 0);
        tower.castShadow = true;
        tower.receiveShadow = true;
        g.add(tower);

        // Projecting alternating long/short stone corner quoins + stringcourses (clamped to exact tower roof height `th`)
        const quoinBase = Math.max(0, lowerTop - 0.25);
        addTowerQuoins(g, socleMat, tw, th - quoinBase, td, tx, quoinBase, 0);

        // Recessed 3D wooden shuttered tower windows (stone lintel & sill, cedar casing, paired open wooden shutters & bronze straps!)
        for (const fz of [-1, 1]) {
          for (const sx of [-1.8, 1.8]) {
            const wy = th - 3.6;
            const wz = fz * (td * 0.5 + 0.03);
            const slit = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.65, 0.16), darkSlitMat);
            slit.position.set(tx + sx, wy, wz);
            g.add(slit);
            const lintel = new THREE.Mesh(chamferBox(1.36, 0.26, 0.34, 0.032, 1), socleMat);
            lintel.position.set(tx + sx, wy + 0.94, fz * (td * 0.5 + 0.10));
            g.add(lintel);
            const sill = new THREE.Mesh(chamferBox(1.30, 0.22, 0.36, 0.030, 2), socleMat);
            sill.position.set(tx + sx, wy - 0.92, fz * (td * 0.5 + 0.12));
            g.add(sill);
            // Cedar timber window jambs & paired open defensive wooden shutters
            for (const jx of [-0.46, 0.46]) {
              const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.64, 0.20), timberMat);
              jamb.position.set(tx + sx + jx, wy, fz * (td * 0.5 + 0.08));
              g.add(jamb);
              const shut = new THREE.Mesh(new THREE.BoxGeometry(0.44, 1.56, 0.09), timberMat);
              shut.position.set(tx + sx + (jx < 0 ? -0.68 : 0.68), wy, fz * (td * 0.5 + 0.16));
              shut.rotation.y = (jx < 0 ? 1 : -1) * fz * 0.30;
              g.add(shut);
              // Forged bronze shutter hinge strap
              const strap = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.11), bronzeMat);
              strap.position.set(tx + sx + (jx < 0 ? -0.64 : 0.64), wy + 0.42, fz * (td * 0.5 + 0.17));
              strap.rotation.y = (jx < 0 ? 1 : -1) * fz * 0.30;
              g.add(strap);
            }
          }
        }

      }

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
      // Low carved poros battlement cornice parapet rim framing the shallow roof eave
      if(!dressed)for (const fz of [-1, 1]) {
        for (let mi = -2; mi <= 2; mi++) {
          const merl = new THREE.Mesh(chamferBox(1.05, 0.72, 0.48, 0.040, 1), socleMat);
          merl.position.set(tx + mi * (tw * 0.21), th + 0.36, fz * (td * 0.5 + 0.08));
          merl.castShadow = false; merl.userData.castShadow = false;
          g.add(merl);
        }
      }
      if (false) {
        for (const fz of [-1, 1]) {
          const bz = fz * (td * 0.5 + 0.46);
          // Projecting timber banner crossbar + bronze finials
          const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.85, 8), timberMat);
          bar.rotation.z = Math.PI / 2;
          bar.position.set(tx, th - 3.65, bz);
          g.add(bar);

          for (const ex of [-1.48, 1.48]) {
            const finial = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), bronzeMat);
            finial.position.set(tx + ex, th - 3.65, bz);
            g.add(finial);
          }

          // Projecting horizontal bracket arm tying banner rod into tower wall
          const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.62), timberMat);
          arm.position.set(tx, th - 3.65, fz * (td * 0.5 + 0.22));
          g.add(arm);

          // Animated royal-blue & gold Athenian Owl banner draped dramatically down tower face
          const banner = new THREE.Mesh(bannerGeo, bannerMat);
          banner.position.set(tx, th - 3.70, bz);
          if (fz < 0) banner.rotation.y = Math.PI;
          banner.castShadow = true;
          g.add(banner);
        }
      }
    }

    // Both Kerameikos courts open at the country end. Bypass the
    // generic outer gallery, hardware and paving for these two gates.
    if(closure){
      group.add(g,courtDoors(closure,sharedMats,buildTiledPyramidRoofGeo));
      for(const {stations,half,top} of gs.courtRuns)dressed.curtain(stations,half,{top,capEnds:true});
      fitted.push(dressed.finish('plinths-'+gs.gate.id,sharedMats.limestone));
      gateAudit.push({id:gs.gate.id,worstCornerGap:Number(worstCornerGap.toFixed(3)),
        hasThreshold:true,bollards:0,pivotSockets:closure.doors.length});
      continue;
    }

    // Overhead bridge / lintel gallery spanning the gate passage + shadowed arch/lintel recess + crenellated battlements
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(gw + 2.2, 3.8, 6.6), porosMat);
    lintel.position.set(0, 8.6, 0);
    lintel.castShadow = true;
    lintel.receiveShadow = true;
    g.add(lintel);

    // Deeply recessed Classical trabeated gate portal: flat shadowed soffit, drafted horizontal ashlar flat-arch
    // lintel course (ZERO crooked diagonal blocks jutting below the soffit in G12!) & stepped stone impost corbels!
    const vaultSoffit = new THREE.Mesh(new THREE.BoxGeometry(gw + 0.2, 0.42, 6.2), darkSlitMat);
    vaultSoffit.position.set(0, 6.68, 0);
    g.add(vaultSoffit);
    for (const fz of [-1, 1]) {
      // Deeply recessed dark portal shadow frame cleanly tucked behind lintel face
      const archShadow = new THREE.Mesh(new THREE.BoxGeometry(gw + 0.2, 0.48, 0.34), darkSlitMat);
      archShadow.position.set(0, 6.82, fz * 3.12);
      g.add(archShadow);
      // Crisp Classical Greek horizontal drafted flat-arch ashlar lintel blocks seated FLUSH at soffit y = 6.72..7.58m!
      const nBlocks = 7;
      const spanW = gw + 0.4;
      const blkW = spanW / nBlocks;
      for (let v = 0; v < nBlocks; v++) {
        const isKey = v === Math.floor(nBlocks / 2);
        const bx = -spanW * 0.5 + (v + 0.5) * blkW;
        const bh = isKey ? 1.02 : 0.84;
        const bd = isKey ? 0.56 : 0.44;
        // Seat bottom strictly at y = 6.72m (flush with lintel soffit — ZERO dangling tilted blocks below lintel!)
        const bStone = new THREE.Mesh(chamferBox(blkW - 0.05, bh, bd, 0.032, 1), socleMat);
        bStone.position.set(bx, 6.72 + bh * 0.5, fz * (isKey ? 3.38 : 3.32));
        bStone.castShadow = true;
        bStone.receiveShadow = true;
        g.add(bStone);
      }
      // Crisp moulded horizontal architrave taenia crowning the drafted lintel blocks
      const taenia = new THREE.Mesh(chamferBox(gw + 1.4, 0.22, 0.52, 0.035, 2), socleMat);
      taenia.position.set(0, 7.66, fz * 3.36);
      taenia.castShadow = true;
      g.add(taenia);
      // Flanking stepped stone impost corbel jambs supporting the horizontal lintel cleanly
      for (const sx of [-1, 1]) {
        const corbel = new THREE.Mesh(chamferBox(0.95, 0.92, 0.68, 0.042, 1), socleMat);
        corbel.position.set(sx * (gw * 0.48 - 0.22), 6.26, fz * 3.18);
        corbel.castShadow = true;
        g.add(corbel);
      }
    }

    const galleryCornice = new THREE.Mesh(chamferBox(gw + 2.5, 0.36, 7.35, 0.048, 2), socleMat);
    galleryCornice.position.set(0, 10.66, 0);
    galleryCornice.castShadow = true;
    g.add(galleryCornice);

    // Projecting carved stone cornice corbels beneath overhead gate gallery (crisp battlement shadow band in G12!)
    const nCorbels = Math.max(5, Math.round(gw / 1.15));
    for (const fz of [-1, 1]) {
      for (let ci = 0; ci < nCorbels; ci++) {
        const cx = -gw * 0.46 + (ci / Math.max(1, nCorbels - 1)) * gw * 0.92;
        const corb = new THREE.Mesh(chamferBox(0.28, 0.34, 0.42, 0.028, 1), socleMat);
        corb.position.set(cx, 10.34, fz * 3.44);
        corb.castShadow = true;
        g.add(corb);
      }
    }

    // Crenellated merlons crowning the overhead gate bridge on both outer & inner edges with 2-tier pitched terracotta coping
    const nGateMerlons = Math.max(3, Math.round(gw / 2.2));
    for (const fz of [-1, 1]) {
      for (let m = 0; m < nGateMerlons; m++) {
        const mx = -gw * 0.44 + (m / Math.max(1, nGateMerlons - 1)) * gw * 0.88;
        const merlon = new THREE.Mesh(chamferBox(1.18, 1.32, 0.64, 0.045, 1), porosMat);
        merlon.position.set(mx, 11.46, fz * 3.05);
        merlon.castShadow = true;
        g.add(merlon);
        const capLower = new THREE.Mesh(chamferBox(1.38, 0.16, 0.88, 0.032, 2), roofMat);
        capLower.position.set(mx, 12.18, fz * 3.05);
        capLower.castShadow = true;
        g.add(capLower);
        const capRidge = new THREE.Mesh(chamferBox(1.26, 0.13, 0.46, 0.028, 2), roofMat);
        capRidge.position.set(mx, 12.31, fz * 3.05);
        g.add(capRidge);
      }
    }

    // Authentic 5th-c. hoplite shields & watch-torches on Dipylon & Sacred Gate arches (ZERO medieval blue banners!)
    if (isMajor) {
      const gateTorchFlameGeo = buildCrossedFlameGeo(0.58, 0.88);
      for (const fz of [-1, 1]) {
        // Hanging round wooden defense shields (hoplite aspides w/ bronze rims & bosses) along gatehouse battlements!
        const shieldDiskGeo = new THREE.CylinderGeometry(0.56, 0.56, 0.10, 12);
        shieldDiskGeo.rotateX(Math.PI / 2);
        const shieldRimGeo = new THREE.TorusGeometry(0.55, 0.055, 6, 14);
        const shieldBossGeo = new THREE.SphereGeometry(0.14, 8, 6);
        for (const sx of [-gw * 0.36, -gw * 0.16, gw * 0.16, gw * 0.36]) {
          const shZ = fz * 3.44;
          const disk = new THREE.Mesh(shieldDiskGeo, timberMat);
          disk.position.set(sx, 11.35, shZ);
          disk.castShadow = false; disk.userData.castShadow = false;
          g.add(disk);
          const rim = new THREE.Mesh(shieldRimGeo, bronzeMat);
          rim.position.set(sx, 11.35, shZ + fz * 0.05);
          rim.castShadow = false; rim.userData.castShadow = false;
          g.add(rim);
          const boss = new THREE.Mesh(shieldBossGeo, bronzeMat);
          boss.position.set(sx, 11.35, shZ + fz * 0.08);
          boss.castShadow = false; boss.userData.castShadow = false;
          g.add(boss);
        }

        // Glowing bronze fire braziers on battlement corners + wall-bracketed bronze torch sconces flanking portal jambs!
        const brazierPositions = [
          { x: -gw * 0.48, y: 10.85, z: fz * 3.15, wallMount: false },
          { x:  gw * 0.48, y: 10.85, z: fz * 3.15, wallMount: false },
          { x: -gw * 0.48 - 1.1, y: 3.85, z: fz * (td * 0.5 + 0.58), wallMount: true },
          { x:  gw * 0.48 + 1.1, y: 3.85, z: fz * (td * 0.5 + 0.58), wallMount: true },
        ];
        for (const bp of brazierPositions) {
          const { x: bx, y: by, z: bz, wallMount } = bp;
          if (wallMount) {
            // Sturdy forged-bronze wall sconce backplate, horizontal arm & angled knee brace anchoring torch cleanly into tower face!
            const wallZ = fz * (td * 0.5);
            const plate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.05, 0.12), bronzeMat);
            plate.position.set(bx, by + 0.18, wallZ + fz * 0.04);
            plate.castShadow = false; plate.userData.castShadow = false;
            g.add(plate);
            const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.68), bronzeMat);
            arm.position.set(bx, by + 0.48, wallZ + fz * 0.30);
            arm.castShadow = false; arm.userData.castShadow = false;
            g.add(arm);
            const strut = new THREE.Mesh(beamBetweenG([bx, by - 0.25, wallZ + fz * 0.06], [bx, by + 0.46, bz], 0.10, 0.10), bronzeMat);
            strut.castShadow = false; strut.userData.castShadow = false;
            g.add(strut);
          }
          // Bronze pedestal/cup + flared bronze fire bowl + translucent volumetric fire vanes
          const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.78, 12), bronzeMat);
          stand.position.set(bx, by + 0.42, bz);
          stand.castShadow = false; stand.userData.castShadow = false;
          g.add(stand);
          const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.24, 0.36, 14), bronzeMat);
          bowl.position.set(bx, by + 0.96, bz);
          bowl.castShadow = false; bowl.userData.castShadow = false;
          g.add(bowl);
          const flame = new THREE.Mesh(gateTorchFlameGeo, flameMat);
          flame.position.set(bx, by + 1.08, bz);
          flame.castShadow = false; flame.userData.castShadow = false;
          g.add(flame);
        }
      }

      // Wood-and-rope supply hoist derrick projecting from the inner (+Z) Dipylon / Sacred Gate tower!
      const hx = offset;
      const hz = td * 0.5;
      const hoistParts = [
        boxG(0.24, 0.24, 3.1, hx, th - 1.8, hz + 1.45), // projecting timber hoist boom
        beamBetweenG([hx, th - 3.6, hz + 0.15], [hx, th - 1.85, hz + 2.15], 0.18, 0.18), // angled timber knee strut
        nonIdx(new THREE.CylinderGeometry(0.28, 0.28, 0.14, 10).rotateZ(Math.PI / 2).translate(hx, th - 2.18, hz + 2.75)), // pulley wheel
        boxG(0.07, 5.2, 0.07, hx, th - 4.75, hz + 2.75), // taut hoist rope
        boxG(1.15, 0.92, 1.05, hx, th - 7.65, hz + 2.75, 0, 0.22), // suspended wooden supply crate
      ];
      const hoistMesh = new THREE.Mesh(mergeGeometries(hoistParts, false), timberMat);
      hoistMesh.castShadow = false; hoistMesh.userData.castShadow = false;
      g.add(hoistMesh);
    }

    // -------------------------------------------------------------------------
    // Round 51: Authentic Dressed Pentelic Stone Gate Threshold Paving Slabs,
    // Sunk Bronze Pivot Sockets (`strophinges`), Central Locking-Bolt Plate &
    // Carved Stone Wheel-Guard Bollards (`proboloi`) across ALL 9 Historic Gates!
    // -------------------------------------------------------------------------
    const paveMat = thresholdMat || porosMat;
    const zRows = [
      { z: -4.45, len: 1.35, yLift: 0.135, isApron: true },
      { z: -2.85, len: 1.75, yLift: 0.195, isApron: false },
      { z: -1.15, len: 1.55, yLift: 0.215, isApron: false },
      { z:  0.00, len: 0.88, yLift: 0.238, isSill: true }, // Monumental central threshold sill (`oudos`)!
      { z:  1.15, len: 1.55, yLift: 0.215, isApron: false },
      { z:  2.85, len: 1.75, yLift: 0.195, isApron: false },
      { z:  4.45, len: 1.35, yLift: 0.135, isApron: true },
    ];
    const nCols = Math.max(4, Math.round(gw / 1.85));
    const slabSpanW = (gw + 0.36) / nCols;
    for (let ri = 0; ri < zRows.length; ri++) {
      const row = zRows[ri];
      const stagger = (!row.isSill && ri % 2 === 1) ? slabSpanW * 0.25 : 0;
      for (let ci = 0; ci < nCols; ci++) {
        const sx = -((gw + 0.36) * 0.5) + (ci + 0.5) * slabSpanW + (ci > 0 && ci < nCols - 1 ? stagger * 0.35 : 0);
        const hC = relGroundAt(sx, row.z);
        const hF = relGroundAt(sx, row.z + row.len * 0.45);
        const hB = relGroundAt(sx, row.z - row.len * 0.45);
        const hL = relGroundAt(sx - slabSpanW * 0.45, row.z);
        const hR = relGroundAt(sx + slabSpanW * 0.45, row.z);
        const pitchX = -Math.atan2(hF - hB, row.len * 0.90);
        const pitchZ = Math.atan2(hR - hL, slabSpanW * 0.90);
        const slabH = 0.86; // solid ashlar depth rooted -0.65m into terrain (0 floating corners!)
        const slab = new THREE.Mesh(
          new THREE.BoxGeometry(slabSpanW - 0.045, slabH, row.len - 0.04),
          paveMat,
        );
        slab.position.set(sx, hC + row.yLift - slabH * 0.5, row.z);
        slab.rotation.set(pitchX, 0, pitchZ);
        slab.castShadow = false;
        slab.userData.castShadow = false;
        slab.receiveShadow = true;
        g.add(slab);
      }
    }

    // Central forged-bronze gate-bar locking-bolt socket plate sunk flush into the central threshold sill
    {
      const boltY = relGroundAt(0, 0) + 0.245;
      const boltPlate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.045, 0.46), bronzeMat);
      boltPlate.position.set(0, boltY, 0);
      boltPlate.castShadow = false; boltPlate.userData.castShadow = false;
      g.add(boltPlate);
      const boltHole = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.055, 0.16), darkSlitMat);
      boltHole.position.set(0, boltY + 0.004, 0);
      boltHole.castShadow = false; boltHole.userData.castShadow = false;
      g.add(boltHole);
    }

    // Sunk circular forged-bronze gate-pivot sockets (`strophinges`) directly beneath both heavy timber gate leaves!
    for (const side of [-1, 1]) {
      const pivX = side * (gw * 0.48 - 0.14);
      const pivZ = -0.34;
      const pivY = relGroundAt(pivX, pivZ) + 0.24;
      // Dressed Pentelic corner pivot-socket stone block
      const pivBlock = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.88, 0.76), paveMat);
      pivBlock.position.set(pivX, pivY - 0.43, pivZ);
      pivBlock.castShadow = false; pivBlock.userData.castShadow = false;
      pivBlock.receiveShadow = true;
      g.add(pivBlock);
      // Sunk forged-bronze outer pivot collar ring, inner bearing cup & radial anchor straps
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.036, 7, 16).rotateX(Math.PI * 0.5), bronzeMat);
      collar.position.set(pivX, pivY + 0.02, pivZ);
      collar.castShadow = false; collar.userData.castShadow = false;
      g.add(collar);
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.045, 14), bronzeMat);
      cup.position.set(pivX, pivY + 0.015, pivZ);
      cup.castShadow = false; cup.userData.castShadow = false;
      g.add(cup);
      const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.052, 12), darkSlitMat);
      bore.position.set(pivX, pivY + 0.018, pivZ);
      bore.castShadow = false; bore.userData.castShadow = false;
      g.add(bore);
      const strapA = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.026, 0.07), bronzeMat);
      strapA.position.set(pivX, pivY + 0.014, pivZ);
      strapA.castShadow = false; strapA.userData.castShadow = false;
      g.add(strapA);
      const strapB = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.026, 0.56), bronzeMat);
      strapB.position.set(pivX, pivY + 0.014, pivZ);
      strapB.castShadow = false; strapB.userData.castShadow = false;
      g.add(strapB);
    }

    // Carved Stone Wheel-Guard Bollards (`proboloi`) flanking ALL 4 inner & outer gate passage jamb corners!
    for (const side of [-1, 1]) {
      for (const fz of [-1, 1]) {
        const bx = side * (gw * 0.48 - 0.34);
        const bz = fz * 3.55;
        const by = relGroundAt(bx, bz) + 0.20;
        // Grounded dressed stone plinth deeply buried -0.78m into passage edge
        const bPlinth = new THREE.Mesh(chamferBox(0.76, 1.02, 0.76, 0.042, 1), socleMat);
        bPlinth.position.set(bx, by - 0.36, bz);
        bPlinth.castShadow = true;
        bPlinth.receiveShadow = true;
        g.add(bPlinth);
        // Tapered monolithic carved Attic stone wheel-deflector post (octagonal shaft tilted gently away from road!)
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.31, 1.04, 8), paveMat);
        shaft.position.set(bx + side * 0.03, by + 0.62, bz);
        shaft.rotation.z = -side * 0.08;
        shaft.castShadow = true;
        shaft.receiveShadow = true;
        g.add(shaft);
        // Carved stone collar molding + domed bollard finial cap
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.24, 0.10, 10), socleMat);
        neck.position.set(bx + side * 0.07, by + 1.12, bz);
        neck.castShadow = false; neck.userData.castShadow = false;
        g.add(neck);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 7).scale(1.0, 0.72, 1.0), paveMat);
        dome.position.set(bx + side * 0.08, by + 1.20, bz);
        dome.castShadow = false; dome.userData.castShadow = false;
        g.add(dome);
      }
    }

    // Open bronze-studded heavy planked timber gate doors swung inward inside passage (seated on local passage terrain!)
    const doorLen = gw * 0.42;
    const bossGeo = new THREE.SphereGeometry(0.11, 7, 5);
    bossGeo.scale(0.55, 1.0, 1.0);
    for (const side of [-1, 1]) {
      const doorX = side * (gw * 0.48);
      const doorZ = -gw * 0.22;
      const doorBaseY = relGroundAt(doorX, doorZ) + 0.22;
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.46, 6.4, doorLen), timberMat);
      door.position.set(doorX, doorBaseY + 3.2, doorZ);
      door.castShadow = true;
      g.add(door);
      // Heavy vertical oak framing stiles & cross-rail ledges on gate leaf
      for (const szOff of [-doorLen * 0.44, 0, doorLen * 0.44]) {
        const stile = new THREE.Mesh(new THREE.BoxGeometry(0.54, 6.32, 0.24), timberMat);
        stile.position.set(doorX, doorBaseY + 3.2, doorZ + szOff);
        g.add(stile);
      }
      // Heavy bronze reinforcement hinge bands + raised hemispherical domed bronze bosses/studs across timber leaves
      for (const by of [1.1, 2.4, 3.8, 5.2]) {
        const band = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.22, doorLen - 0.10), bronzeMat);
        band.position.set(doorX, doorBaseY + by, doorZ);
        g.add(band);
        // 5 raised hemispherical bronze rivet studs along each bronze band on both faces
        for (let st = 0; st < 5; st++) {
          const sz = doorZ - doorLen * 0.38 + (st / 4) * (doorLen * 0.76);
          const stud = new THREE.Mesh(bossGeo, bronzeMat);
          stud.position.set(doorX - side * 0.29, doorBaseY + by, sz);
          g.add(stud);
        }
      }
      // Heavy bronze gate-pull ring knocker & escutcheon boss
      const escutcheon = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.22, 0.08, 10).rotateZ(Math.PI * 0.5), bronzeMat);
      escutcheon.position.set(doorX - side * 0.28, doorBaseY + 2.55, doorZ - doorLen * 0.28);
      g.add(escutcheon);
      const ringBoss = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.048, 7, 12), bronzeMat);
      ringBoss.rotation.y = Math.PI / 2;
      ringBoss.position.set(doorX - side * 0.32, doorBaseY + 2.34, doorZ - doorLen * 0.28);
      g.add(ringBoss);
    }
    gateAudit.push({ id: gs.gate.id, worstCornerGap: Number(worstCornerGap.toFixed(3)), hasThreshold: true, bollards: 4, pivotSockets: 2 });
    group.add(g);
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
    if (obj.material === sharedMats.bannerMat || obj.material === sharedMats.flameMat) {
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
    group.add(m);
  }
  // Each small sector retains its indexed faces and its own culling bounds.
  for(const mesh of fitted)group.add(mesh);
  return group;
}

/** Build a pitched weathered-canvas tent geometry with catenary-sagging side slopes & open front flap. */
function buildRefugeeTentGeos() {
  const W = 4.2, L = 4.6, hWall = 1.05, hRidge = 2.65;
  const hw = W * 0.5, hl = L * 0.5;

  // Subdivided pitched canvas roof + side walls + back triangular gable (sagging gently between ridge & eaves)
  const canvasParts = [];
  const nx = 4, nz = 4;
  for (const sx of [-1, 1]) {
    const pt = (u, v) => {
      // u = 0..1 along length (-hl..+hl), v = 0..1 from eave (sx*hw, hWall) to ridge (0, hRidge)
      const z = -hl + u * L;
      const x = sx * hw * (1 - v);
      const sag = 0.14 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
      const y = hWall + (hRidge - hWall) * v - sag;
      return [x, y, z];
    };
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        const u0 = i / nx, u1 = (i + 1) / nx;
        const v0 = j / nz, v1 = (j + 1) / nz;
        if (sx < 0) {
          canvasParts.push(quadG(pt(u0, v0), pt(u1, v0), pt(u1, v1), pt(u0, v1), [u0, v0], [u1, v0], [u1, v1], [u0, v1]));
        } else {
          canvasParts.push(quadG(pt(u1, v0), pt(u0, v0), pt(u0, v1), pt(u1, v1), [u1, v0], [u0, v0], [u0, v1], [u1, v1]));
        }
      }
    }
    // Lower vertical canvas skirt walls (ground -> hWall)
    const z0 = -hl, z1 = hl;
    if (sx > 0) {
      canvasParts.push(quadG([hw, 0, z1], [hw, 0, z0], [hw, hWall, z0], [hw, hWall, z1], [1, 0], [0, 0], [0, 0.35], [1, 0.35]));
    } else {
      canvasParts.push(quadG([-hw, 0, z0], [-hw, 0, z1], [-hw, hWall, z1], [-hw, hWall, z0], [0, 0], [1, 0], [1, 0.35], [0, 0.35]));
    }
  }
  // Closed back wall (-Z)
  canvasParts.push(quadG([hw, 0, -hl], [-hw, 0, -hl], [-hw, hWall, -hl], [hw, hWall, -hl], [0, 0], [1, 0], [1, 0.35], [0, 0.35]));
  canvasParts.push(triG([hw, hWall, -hl], [-hw, hWall, -hl], [0, hRidge, -hl], [0, 0.35], [1, 0.35], [0.5, 1]));
  // Tie both flaps into the rafters and leave a clear entrance.
  const lintel=hRidge-(hRidge-hWall)*.45/hw;
  canvasParts.push(quadG([-hw, 0, hl], [-0.72, 0, hl], [-0.45, lintel, hl], [-hw, hWall, hl], [0, 0], [0.35, 0], [.393,.86], [0,.35]));
  canvasParts.push(quadG([0.72, 0, hl], [hw, 0, hl], [hw, hWall, hl], [0.45, lintel, hl], [0.65, 0], [1, 0], [1,.35], [.607,.86]));
  canvasParts.push(triG([-.45,lintel,hl],[.45,lintel,hl],[0,hRidge,hl],[.393,.86],[.607,.86],[.5,1]));

  // Exposed timber A-frame poles, projecting ridge beam, lean-to windbreak, supply crates & firewood beside tent
  const timberParts = [
    boxG(0.14, 0.14, L + 0.72, 0, hRidge + 0.04, 0), // projecting ridge pole
    boxG(0.12, hRidge + 0.25, 0.12, 0, hRidge * 0.5, -hl - 0.08), // rear king post
    ...[-1,1].map(s=>beamBetweenG([s*(hw+.06),hWall,hl+.04],[0,hRidge+.04,hl+.04],.1,.12)),
    boxG(0.10, hWall + 0.15, 0.10, -hw - 0.06, hWall * 0.5, -hl),
    boxG(0.10, hWall + 0.15, 0.10, hw + 0.06, hWall * 0.5, -hl),
    boxG(0.10, hWall + 0.15, 0.10, -hw - 0.06, hWall * 0.5, hl),
    boxG(0.10, hWall + 0.15, 0.10, hw + 0.06, hWall * 0.5, hl),
    // Side lean-to awning frame poles
    boxG(0.09, 1.55, 0.09, -hw - 1.15, 0.77, -0.85),
    boxG(0.09, 1.55, 0.09, -hw - 1.15, 0.77, 1.15),
    boxG(0.09, 0.09, 2.35, -hw - 1.15, 1.54, 0.15),
    // Supply crates, wooden barrel, stacked firewood bundle & leaning windbreak beside entrance
    boxG(0.88, 0.68, 0.74, hw + 0.68, 0.34, hl - 0.55),
    boxG(0.60, 0.50, 0.58, hw + 0.65, 0.92, hl - 0.50, 0, 0.25),
    nonIdx(new THREE.CylinderGeometry(0.32, 0.30, 0.86, 8).translate(hw + 1.38, 0.43, hl - 0.25)), // wooden supply cask
    boxG(0.95, 0.28, 0.44, -hw - 0.62, 0.14, hl - 0.40, 0, 0.14),
    boxG(0.88, 0.24, 0.36, -hw - 0.60, 0.38, hl - 0.40, 0, -0.08),
    // Clothesline poles & hanging weathered linen blanket between tent & windbreak
    boxG(0.08, 1.85, 0.08, hw + 1.85, 0.92, -0.45),
    boxG(0.08, 1.84, 0.08, hw + 1.85, 0.91, 1.77),
    boxG(0.05, 0.05, 2.35, hw + 1.85, 1.72, 0.65),
  ];
  // Sew the shade to the middle seam of three roof panels. The old
  // detached edge hovered over the eave and exposed a strip of sky.
  const join=u=>[-hw/2,(hWall+hRidge)/2-.14*Math.sin(Math.PI*u),-hl+u*L];
  const rail=u=>[-hw-1.15,1.56,-.95+2.2*(u-.25)*2];
  for(const u of [.25,.5]){
    const v=u+.25;
    canvasParts.push(quadG(join(u),rail(u),rail(v),join(v),[u,0],[u,.64],[v,.64],[v,0]));
  }
  canvasParts.push(quadG(
    [hw + 1.88, 0.72, -0.10], [hw + 1.88, 0.72, 1.22],
    [hw + 1.85, 1.70, 1.22], [hw + 1.85, 1.70, -0.10],
    [0, 0], [1, 0], [1, 1], [0, 1],
  ));

  // Terracotta water/grain amphorae tucked beside refugee tents
  const clayParts = [];
  const profile=[[.113,0],[.186,.3],[.158,.435],[.077,.523],[.09,.598],[.063,.608],[.054,.51]];
  for(const [x,z,s] of [[hw+.45,hl+.28,1],[hw+.82,hl+.42,.86]]){
    const shape=new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),8);
    clayParts.push(nonIdx(shape.scale(s,s,s).translate(x,0,z)));
    clayParts.push(nonIdx(new THREE.CircleGeometry(.057*s,8).rotateX(-Math.PI/2).translate(x,.51*s,z)));
  }

  return {
    canvasGeo: mergeGeometries(canvasParts, false),
    timberGeo: mergeGeometries(timberParts, false),
    clayGeo: mergeGeometries(clayParts, false),
  };
}

/** Build dense wartime 406 BCE refugee camp inside the Long Walls corridor & inner wall margins (Thucydides 2.17). */
function buildLongWallsRefugeeShelters(sharedMats) {
  const group = new THREE.Group();
  group.name = 'long-walls-refugee-shelters';
  const rnd = mulberry32(4060217);

  const timberMat = sharedMats.timberMat;
  const canvasMat = createRefugeeCanvasMaterial();
  const stoneMat = sharedMats.socleMat;
  const clayMat = new THREE.MeshStandardMaterial({color:0x9c563d,roughness:.86});
  clayMat.name='refugee-pottery';
  const flameMat = sharedMats.flameMat;
  const emberMat = new THREE.MeshBasicNodeMaterial({ color: 0xff5a14 });

  const {tents,fires}=campSites();
  const count=tents.length;
  const { canvasGeo, timberGeo, clayGeo } = buildRefugeeTentGeos();
  const canvasIM = new THREE.InstancedMesh(canvasGeo, canvasMat, count);
  const timberIM = new THREE.InstancedMesh(timberGeo, timberMat, count);
  const clayIM = new THREE.InstancedMesh(clayGeo, clayMat, count);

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
  const flameGeo = buildCrossedFlameGeo(0.72, 1.08);

  const ringIM = new THREE.InstancedMesh(fireRingGeo, stoneMat, fireCount);
  const tripodIM = new THREE.InstancedMesh(tripodGeo, timberMat, fireCount);
  const emberIM = new THREE.InstancedMesh(emberGeo, emberMat, fireCount);
  const flameIM = new THREE.InstancedMesh(flameGeo, flameMat, fireCount);

  const tentPalette = [0xe4d5b7, 0xd4be97, 0xc7aa82, 0xceb38e, 0xbc8c68, 0x9aa49e, 0xdccaa8, 0xb89672];
  const col = new THREE.Color();
  for(const [i,{matrix}] of tents.entries()){
    for(const batch of [canvasIM,timberIM,clayIM])batch.setMatrixAt(i,matrix);
    canvasIM.setColorAt(i,col.setHex(tentPalette[Math.floor(rnd()*tentPalette.length)]));
  }
  for(const [i,{matrix}] of fires.entries()){
    for(const batch of [ringIM,tripodIM,emberIM,flameIM])batch.setMatrixAt(i,matrix);
  }
  canvasIM.instanceColor.needsUpdate = true;
  for (const im of [timberIM, clayIM, emberIM, flameIM]) {
    im.castShadow = false;
    im.userData.castShadow = false;
  }
  // The cloth carries the distant shelter silhouette. Submit only tents
  // in the sun frustum during the depth pass, even on the long road views.
  for(const im of [canvasIM,tripodIM,ringIM]){
    im.castShadow=im.receiveShadow=im.userData.castShadow=true;
    filterStaticInstances(im,.12,true,Infinity,true);
  }
  for(const im of [canvasIM,timberIM,clayIM,ringIM,tripodIM])im.userData.staticPlacements=true;
  group.add(canvasIM, timberIM, clayIM, ringIM, tripodIM, emberIM, flameIM);
  group.add(buildLongWallShelters(),campKitchen(),campEarth());
  return group;
}

export function buildAthensFortifications(soil=heightAt) {
  const root = new THREE.Group();
  root.name = 'athens-406bce-fortifications';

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
    bannerMat: createAthenianBannerMaterial(),
    flameMat: createCampfireFlameMaterial(),
  };

  // 1. ~6.5 km Themistoclean City Wall + 9 Historic Gates + Towers + Battlements & Banners
  root.add(buildFortificationPolyline(THEMISTOCLEAN_WALL_RING, {
    closed: true,
    gateIndices: gateMap,
    wallH: 7.4,
    thick: 3.2,
    name: 'themistoclean-city-wall',
    sharedMats,
  }));

  // 2. North, Middle/South & Phaleric Long Walls stretching SW to Piraeus & Phaleron!
  root.add(buildFortificationPolyline(LONG_WALLS.north, {
    closed: false, wallH: 8.2, thick: 3.6, name: 'long-wall-north', doubleBattlements: true, sharedMats,
  }));
  root.add(buildFortificationPolyline(LONG_WALLS.south, {
    closed: false, wallH: 8.2, thick: 3.6, name: 'long-wall-south', doubleBattlements: true, sharedMats,
  }));
  root.add(buildFortificationPolyline(LONG_WALLS.phaleric, {
    closed: false, wallH: 7.0, thick: 3.2, name: 'long-wall-phaleric', doubleBattlements: true, sharedMats,
  }));

  // 3. Dense wartime 406 BCE pitched-canvas refugee camps with glowing campfires between the Long Walls & inner wall margins
  root.add(buildLongWallsRefugeeShelters(sharedMats));
  const vacant=plantingClearance();
  root.add(wallMargin(soil,vacant),roadsideWork(vacant));
  root.add(marginClumps('long-walls:highway-verges',highwayMargins(atticaGround,vacant),92));
  root.add(waysideOffering(soil,sharedMats.limestone));

  return root;
}
