import {suburbanVerge} from '../world/gymnasium-groves.js';
import {filterStaticInstances} from '../world/tree-batches.js';
import {addIlissosMargins} from '../world/ilissos-margins.js';
import {buildAgraiBridge} from './agrai-bridge.js';
import {agraiAbutment} from './agrai.js';
import { facadeGrid,lightFacade } from '../streaming/facade-light.js';
import { koileSurface } from './koile.js';
import { marbleRepairs } from './marble-workers.js';
import { cartOffset, HALF_TRACK } from './cart-routes.js';
import {tripodBowl,tripodLeg} from './tripod-bronze.js';
import {healingApproach} from '../arch/asclepieion.js';
import { chorusRelief } from './chorus_relief.js';
import { fantasy } from '../data/period.js';
// Ancient Road Network, Panathenaic Way, Stone Curbs, Eridanos & Ilissos Streams,
// Stone-Lined Embankments, Bridges, Great Drain, and the 5th-Century Street of the Tripods.
import * as THREE from 'three/webgpu';
import {
  color, vec2, vec3, float, uv, attribute, positionWorld, positionGeometry, normalWorldGeometry, cameraPosition, cameraViewMatrix,
  transformNormalByViewMatrix, texture, time,
  mix, smoothstep, clamp, abs, fract, floor, sin, cos, exp, pow, dot, normalize, bumpMap,
  mx_noise_float, mx_fractal_noise_float,
} from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { marbleMaterial, agoraPlazaEarthMaterial } from '../materials/marble.js';
import { bronzeMaterial, goldMaterial } from '../materials/metal.js';
import { getPbrSet, sampleTriplanarPbr, sampleAntiTilePlanarPbr, sampleStochasticPbr, voronoiPatchNoise, perturbWorldNormal } from '../materials/pbr_textures.js';
import { heightAt } from '../world/athens_heightfield.js';
import { terrainSurface } from '../world/ground-dressing.js';
import { ANCIENT_ROADS, ANCIENT_STREAMS, LOWER_PERIPATOS, SACRED_WAY_CROSSING, RING_CROSSING, roadWidthAt } from './athens_master_plan.js';
import { createRiverWaterMaterial } from '../core/webgpu_water.js';
import { WEATHER_UNIFORMS } from '../core/weather_system.js';
import { surfaceRelief } from '../materials/relief.js';
import { SKY_UNIFORMS } from '../core/webgpu_sky.js';

/** Resample a polyline to dense points spaced at most `stepM` meters apart. */
function densifyPolyline(pts, stepM = 8.0) {
  const dense = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i];
    const [x1, z1] = pts[i + 1];
    const len = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.max(1, Math.ceil(len / stepM));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      dense.push([x0 + (x1 - x0) * t, z0 + (z1 - z0) * t]);
    }
  }
  dense.push(pts[pts.length - 1]);
  return dense;
}

/** Compute minimum distance from (px, pz) to a polyline. */
function distToPolyline2D(px, pz, pts) {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i];
    const [bx, bz] = pts[i + 1];
    const vx = bx - ax, vz = bz - az;
    const len2 = vx * vx + vz * vz;
    if (len2 < 1e-6) {
      const d = Math.hypot(px - ax, pz - az);
      if (d < best) best = d;
      continue;
    }
    const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / len2));
    const d = Math.hypot(px - (ax + vx * t), pz - (az + vz * t));
    if (d < best) best = d;
  }
  return best;
}

/** True if (x, z) lies inside the narrow Melite Y-fork gore between street_of_marble_workers & west_melite_street (G03!). */
function isInsideMeliteGore(x, z) {
  // Fork apex [-555, -105], extending ~34m SE between [-555,-105]->[-495,-170] and [-555,-105]->[-365,-220]
  const dx = x - (-555), dz = z - (-105);
  const d = Math.hypot(dx, dz);
  if (d > 35.5) return false;
  if (d < 4.5) return true;
  // Direction vectors along the two diverging arms from [-555, -105]
  // Arm A (marble_workers): (60, -65) -> unit (0.6783, -0.7348)
  // Arm B (west_melite):   (190, -115) -> unit (0.8555, -0.5178)
  const ux = dx / d, uz = dz / d;
  // Point is between Arm A and Arm B (with small angular pad) if cross(A, u) >= -0.08 and cross(u, B) >= -0.08
  const crossAU = 0.6783 * uz - (-0.7348) * ux;
  const crossUB = ux * (-0.5178) - uz * 0.8555;
  return crossAU >= -0.06 && crossUB >= -0.06;
}

/**
 * Split a polyline into clean sub-polylines excluding points that fall inside crossing roads
 * (within `road.width * 0.5 + extraPad`) or the fused Melite Y-gore, so curbs & verges NEVER slice across streets!
 */
function splitPolylineExcludingRoads(pts, exclRoads, extraPad = 1.4, stepM = 3.5, excludeMeliteGore = false) {
  const dense = densifyPolyline(pts, stepM);
  const runs = [];
  let cur = [];
  for (let i = 0; i < dense.length; i++) {
    const [x, z] = dense[i];
    let blocked = excludeMeliteGore && isInsideMeliteGore(x, z);
    if (!blocked) {
      for (let r = 0; r < exclRoads.length; r++) {
        const er = exclRoads[r];
        if (distToPolyline2D(x, z, er.pts) < roadWidthAt(er,x,z) * 0.5 + extraPad) {
          blocked = true;
          break;
        }
      }
    }
    if (blocked) {
      if (cur.length >= 2) runs.push(cur);
      cur = [];
    } else {
      cur.push([x, z]);
    }
  }
  if (cur.length >= 2) runs.push(cur);
  return runs;
}

/**
 * Subdivide a polyline into smooth terrain-conforming ribbon geometry draped on heightAt(x, z).
 * Uses modest `+0.075–0.090m` street elevation with `-0.45m` ground-buried bevelled side skirts and feathered
 * start/end earth ramps so paved stone stays crisp without burying street props/animals or creating step lips!
 */
function buildDrapedRibbonGeometry(pts, width, yOffset = 0.085, stepM = 4.5, skirt = true, road = null) {
  const dense = densifyPolyline(pts, stepM);
  const cols = skirt ? 5 : 2;
  const skirtW = Math.min(0.78, width * 0.16);

  const positions = new Float32Array(dense.length * cols * 3);
  const uvs = new Float32Array(dense.length * cols * 2);
  const indices = [];

  let dist = 0;
  for (let i = 0; i < dense.length; i++) {
    const [x, z] = dense[i];
    if (i > 0) dist += Math.hypot(x - dense[i - 1][0], z - dense[i - 1][1]);

    const prev = dense[Math.max(0, i - 1)];
    const next = dense[Math.min(dense.length - 1, i + 1)];
    let dx = next[0] - prev[0], dz = next[1] - prev[1];
    const inv = 1 / (Math.hypot(dx, dz) || 1);
    dx *= inv; dz *= inv;
    // Perpendicular right vector
    const rx = -dz, rz = dx;
    const hw = (road ? roadWidthAt(road,x,z) : width) * 0.5;

    // Feather start & end caps smoothly into earth on paved roads/aprons (zero abrupt floating ends!)
    const endRamp = (skirt && dense.length >= 3 && (i === 0 || i === dense.length - 1)) ? -0.12 : yOffset;

    const lx = x - rx * hw, lz = z - rz * hw;
    const rxp = x + rx * hw, rzp = z + rz * hw;

    // Sample left, center, right so the road sits flush at modest +0.075..0.09m without burying props/animals
    const yC = heightAt(x, z);
    const yL = Math.max(heightAt(lx, lz), yC - 0.60) + endRamp;
    const yR = Math.max(heightAt(rxp, rzp), yC - 0.60) + endRamp;
    // Subtle physical dished central wheel-rut & rainwater drainage trough (-1.4cm gentle center dish!)
    const yMid = Math.max(yC + endRamp - 0.014, (yL + yR) * 0.5 - 0.018);

    const base = i * cols;
    const vCoord = dist * 0.1;
    if (skirt) {
      const olx = x - rx * (hw + skirtW), olz = z - rz * (hw + skirtW);
      const orx = x + rx * (hw + skirtW), orz = z + rz * (hw + skirtW);
      const yOL = Math.min(heightAt(olx, olz) - 0.45, yL - 0.45);
      const yOR = Math.min(heightAt(orx, orz) - 0.45, yR - 0.45);

      positions[base * 3] = olx; positions[base * 3 + 1] = yOL; positions[base * 3 + 2] = olz;
      positions[(base + 1) * 3] = lx; positions[(base + 1) * 3 + 1] = yL; positions[(base + 1) * 3 + 2] = lz;
      positions[(base + 2) * 3] = x; positions[(base + 2) * 3 + 1] = yMid; positions[(base + 2) * 3 + 2] = z;
      positions[(base + 3) * 3] = rxp; positions[(base + 3) * 3 + 1] = yR; positions[(base + 3) * 3 + 2] = rzp;
      positions[(base + 4) * 3] = orx; positions[(base + 4) * 3 + 1] = yOR; positions[(base + 4) * 3 + 2] = orz;

      uvs[base * 2] = 0.0; uvs[base * 2 + 1] = vCoord;
      uvs[(base + 1) * 2] = 0.06; uvs[(base + 1) * 2 + 1] = vCoord;
      uvs[(base + 2) * 2] = 0.50; uvs[(base + 2) * 2 + 1] = vCoord;
      uvs[(base + 3) * 2] = 0.94; uvs[(base + 3) * 2 + 1] = vCoord;
      uvs[(base + 4) * 2] = 1.0; uvs[(base + 4) * 2 + 1] = vCoord;

      if (i < dense.length - 1) {
        const nextBase = (i + 1) * cols;
        for (let c = 0; c < cols - 1; c++) {
          const a = base + c, b = base + c + 1, p = nextBase + c, q = nextBase + c + 1;
          indices.push(a, b, p, b, q, p);
        }
      }
    } else {
      positions[base * 3] = lx; positions[base * 3 + 1] = yL; positions[base * 3 + 2] = lz;
      positions[(base + 1) * 3] = rxp; positions[(base + 1) * 3 + 1] = yR; positions[(base + 1) * 3 + 2] = rzp;
      uvs[base * 2] = 0; uvs[base * 2 + 1] = vCoord;
      uvs[(base + 1) * 2] = 1; uvs[(base + 1) * 2 + 1] = vCoord;

      if (i < dense.length - 1) {
        const a = base, b = base + 1, c = base + 2, d = base + 3;
        indices.push(a, b, c, b, d, c);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Build a HORIZONTAL cross-section level channel water ribbon for masonry-walled canals (`eridanos`, `greatDrain`):
 * Samples `heightAt` across 5 lateral points at every cross-section and places the flat water plane cleanly
 * ABOVE the highest terrain bulge (`maxBed + liftAboveBed`), guaranteeing ZERO terrain triangles or fin seams
 * ever poke through the water surface in W01, W02, or W09!
 */
function channelLevel(x,z,rx,rz,hw,lift){
  let bed=-Infinity;
  for(const f of [-1,-.5,0,.5,1])bed=Math.max(bed,heightAt(x+rx*hw*f,z+rz*hw*f));
  return bed+lift;
}

function buildLevelChannelWaterGeometry(pts, width, liftAboveBed = 0.34, stepM = 2.4) {
  const dense = densifyPolyline(pts, stepM);
  const positions = new Float32Array(dense.length * 2 * 3);
  const uvs = new Float32Array(dense.length * 2 * 2);
  const indices = [];
  const hw = width * 0.5;
  let dist = 0;
  for (let i = 0; i < dense.length; i++) {
    const [x, z] = dense[i];
    if (i > 0) dist += Math.hypot(x - dense[i - 1][0], z - dense[i - 1][1]);
    const prev = dense[Math.max(0, i - 1)];
    const next = dense[Math.min(dense.length - 1, i + 1)];
    let dx = next[0] - prev[0], dz = next[1] - prev[1];
    const inv = 1 / (Math.hypot(dx, dz) || 1);
    dx *= inv; dz *= inv;
    const rx = -dz, rz = dx;
    const yW=channelLevel(x,z,rx,rz,hw,liftAboveBed);
    const lx = x - rx * hw, lz = z - rz * hw;
    const rxp = x + rx * hw, rzp = z + rz * hw;
    const base = i * 2;
    const vCoord = dist * 0.1;
    positions[base * 3] = lx; positions[base * 3 + 1] = yW; positions[base * 3 + 2] = lz;
    positions[(base + 1) * 3] = rxp; positions[(base + 1) * 3 + 1] = yW; positions[(base + 1) * 3 + 2] = rzp;
    uvs[base * 2] = 0; uvs[base * 2 + 1] = vCoord;
    uvs[(base + 1) * 2] = 1; uvs[(base + 1) * 2 + 1] = vCoord;
    if (i < dense.length - 1) {
      const a = base, b = base + 1, c = base + 2, d = base + 3;
      indices.push(a, b, c, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Build a 3D terrain-following bevelled stone curb or stream embankment wall ribbon offset by `lateralOffset`
 * from a polyline. Uses a chamfered 6-point bevelled stone cross-section rooted below grade so it never floats,
 * and optionally appends a recessed carved stone rainwater gutter channel along the road-facing edge (`gutterSide`).
 */
function buildCurbWallRibbonGeometry(pts, {
  profile=null, lateralOffset = 0, curbWidth = 0.58, heightAbove = 0.36, buryDepth = 0.65, stepM = 7.0,
  minCrest=null,
  gutterSide = 0, // -1 = gutter on -rx side of curb, +1 = gutter on +rx side of curb, 0 = none
}) {
  const dense = densifyPolyline(pts, stepM);
  const hw = curbWidth * 0.5;
  const bevel = Math.min(0.09, curbWidth * 0.16);
  const bevelDrop = Math.min(0.07, heightAbove * 0.22);
  // 6 profile points per cross-section: [A_bot, A_shoulder, A_topBevel, B_topBevel, B_shoulder, B_bot]
  const nProf = 6;
  const positions = [];
  const uvs = [];
  const indices = [];

  let dist = 0;
  for (let i = 0; i < dense.length; i++) {
    const [cx, cz] = dense[i];
    if (i > 0) dist += Math.hypot(cx - dense[i - 1][0], cz - dense[i - 1][1]);

    const prev = dense[Math.max(0, i - 1)];
    const next = dense[Math.min(dense.length - 1, i + 1)];
    let dx = next[0] - prev[0], dz = next[1] - prev[1];
    const inv = 1 / (Math.hypot(dx, dz) || 1);
    dx *= inv; dz *= inv;
    const rx = -dz, rz = dx;

    // Subtle hand-dressed limestone block undulation & chamfered shoulder so curbs never look like machine knife-edges!
    const jitterH = Math.sin(dist * 1.45 + cx * 0.17) * 0.024 + Math.cos(dist * 3.1 - cz * 0.13) * 0.012;
    const jitterW = Math.sin(dist * 1.9 + cz * 0.21) * 0.022;
    const hwLoc = hw + jitterW;
    const bevLoc = Math.max(bevel, hwLoc * 0.24);
    const offset=lateralOffset+(profile ? Math.sign(lateralOffset)*(roadWidthAt(profile,cx,cz)-profile.width)*.5 : 0);
    const xMid = cx + rx * offset;
    const zMid = cz + rz * offset;
    const xA = xMid - rx * hwLoc, zA = zMid - rz * hwLoc;
    const xAi = xMid - rx * (hwLoc - bevLoc), zAi = zMid - rz * (hwLoc - bevLoc);
    const xBi = xMid + rx * (hwLoc - bevLoc), zBi = zMid + rz * (hwLoc - bevLoc);
    const xB = xMid + rx * hwLoc, zB = zMid + rz * hwLoc;
    const yC = heightAt(cx, cz);
    // Sample inner, center & outer edges so sloped hills (e.g. Eridanos Aqueduct bank in W02) NEVER bury the stone curb!
    const yBase = Math.max(heightAt(xMid, zMid), heightAt(xA, zA), heightAt(xB, zB), yC - 0.50);
    const yTop = Math.max(yBase+heightAbove+jitterH,minCrest?.(cx,cz,rx,rz)??-Infinity);
    const yShoulder = yTop - Math.max(bevelDrop, 0.075);
    const yBot = yBase - buryDepth;

    const uDist = dist * 0.5;
    positions.push(
      xA, yBot, zA,
      xA, yShoulder, zA,
      xAi, yTop, zAi,
      xBi, yTop, zBi,
      xB, yShoulder, zB,
      xB, yBot, zB,
    );
    uvs.push(
      0.00, uDist,
      0.24, uDist,
      0.34, uDist,
      0.66, uDist,
      0.76, uDist,
      1.00, uDist,
    );

    if (i < dense.length - 1) {
      const a0 = i * nProf;
      const b0 = (i + 1) * nProf;
      for (let k = 0; k < nProf - 1; k++) {
        const p0 = a0 + k, p1 = a0 + k + 1, p2 = b0 + k, p3 = b0 + k + 1;
        // Outward-facing CCW winding on ALL 5 faces (left wall, bevel, top coping +Y, bevel, right wall)!
        indices.push(p0, p1, p2, p1, p3, p2);
      }
    }
  }

  // Watertight solid outward-facing end-caps at BOTH ends (`i = 0` & `i = dense.length - 1`) -> ZERO open hollow curb cutaways (W01 P0-3!)
  if (dense.length >= 2) {
    const s0 = 0;
    indices.push(s0, s0 + 5, s0 + 1, s0 + 1, s0 + 5, s0 + 2, s0 + 2, s0 + 5, s0 + 4, s0 + 2, s0 + 4, s0 + 3);
    const e0 = (dense.length - 1) * nProf;
    indices.push(e0, e0 + 1, e0 + 5, e0 + 1, e0 + 2, e0 + 5, e0 + 2, e0 + 4, e0 + 5, e0 + 2, e0 + 3, e0 + 4);
  }

  const curbGeo = new THREE.BufferGeometry();
  curbGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  curbGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  curbGeo.setIndex(indices);
  curbGeo.computeVertexNormals();
  const curbNonIdx = curbGeo.toNonIndexed();
  if (!gutterSide) return curbNonIdx;

  // Append a recessed carved stone rainwater gutter channel hugging the road-facing edge of the curb!
  const gPos = [];
  const gUvs = [];
  const gIdx = [];
  // Koile's pronounced crossfall exposes the underside of the channel
  // on the high side of the road. Return the lip into the roadbed.
  const returned = profile?.id === 'koile_road';
  const gProf = returned ? 6 : 4;
  let gDist = 0;
  for (let i = 0; i < dense.length; i++) {
    const [cx, cz] = dense[i];
    if (i > 0) gDist += Math.hypot(cx - dense[i - 1][0], cz - dense[i - 1][1]);
    const prev = dense[Math.max(0, i - 1)];
    const next = dense[Math.min(dense.length - 1, i + 1)];
    let dx = next[0] - prev[0], dz = next[1] - prev[1];
    const inv = 1 / (Math.hypot(dx, dz) || 1);
    dx *= inv; dz *= inv;
    const rx = -dz, rz = dx;

    // Offsets moving from curb face inward toward road center along gutterSide
    const s = gutterSide;
    const o0 = lateralOffset + (profile ? Math.sign(lateralOffset)*(roadWidthAt(profile,cx,cz)-profile.width)*.5 : 0) + s * (hw - 0.02);
    const o1 = o0 + s * 0.14;
    const o2 = o0 + s * 0.34;
    const o3 = o0 + s * 0.48;
    const yC = heightAt(cx, cz);
    const xM = cx + rx * o1, zM = cz + rz * o1;
    const yBase = Math.max(heightAt(xM, zM), yC - 0.75);
    // Round 52: Seat carved stone rainwater gutter cleanly ABOVE the modest +0.075-0.09m road ribbon
    // and NEVER higher than its parent curb (`heightAbove + 0.01`), eliminating moire & floating gutter slabs!
    const yLip = yBase + Math.min(0.132, Math.max(0.102, heightAbove + 0.01));
    const yTrough = yLip - 0.024;

    const ptsRow = s > 0
      ? [[o0, yLip, 0.0], [o1, yTrough, 0.35], [o2, yTrough, 0.65], [o3, yLip, 1.0]]
      : [[o3, yLip, 0.0], [o2, yTrough, 0.35], [o1, yTrough, 0.65], [o0, yLip, 1.0]];
    if(returned){
      const foot=off=>Math.min(yBase,heightAt(cx+rx*off,cz+rz*off))-.19;
      const left=ptsRow[0][0],right=ptsRow[3][0];
      ptsRow.unshift([left,foot(left),-.28]);
      ptsRow.push([right,foot(right),1.28]);
    }
    const uDist = gDist * 0.5;
    for (const [off, py, ux] of ptsRow) {
      gPos.push(cx + rx * off, py, cz + rz * off);
      gUvs.push(ux, uDist);
    }
    if (i < dense.length - 1) {
      const a0 = i * gProf;
      const b0 = (i + 1) * gProf;
      for (let k = 0; k < gProf - 1; k++) {
        const p0 = a0 + k, p1 = a0 + k + 1, p2 = b0 + k, p3 = b0 + k + 1;
        if(returned)gIdx.push(p0,p1,p2,p1,p3,p2);
        else gIdx.push(p0,p2,p1,p1,p2,p3);
      }
    }
  }
  if(returned&&dense.length>1){
    const end=(dense.length-1)*gProf;
    for(let j=1;j<gProf-1;j++)gIdx.push(0,j+1,j,end,end+j,end+j+1);
  }
  const gutterGeo = new THREE.BufferGeometry();
  gutterGeo.setAttribute('position', new THREE.Float32BufferAttribute(gPos, 3));
  gutterGeo.setAttribute('uv', new THREE.Float32BufferAttribute(gUvs, 2));
  gutterGeo.setIndex(gIdx);
  gutterGeo.computeVertexNormals();
  return mergeGeometries([curbNonIdx, gutterGeo.toNonIndexed()], false);
}

// Distance to the modelled wheels across this road section, in metres.
function wheelContact(dust) {
  const offset = attribute('cartOffset', 'float');
  const d = abs(abs(offset.add(dust.sub(.5).mul(.19))).sub(HALF_TRACK));
  // The flank carries loose grit, while the core is a narrower rubbed band.
  const band = float(1).sub(smoothstep(.046,.255,d));
  return {
    rut: band.mul(dust.mul(.46).add(.49)),
    polish: float(1).sub(smoothstep(.018,.092,d)),
  };
}

// Road and apron vertices are authored in the same city coordinates.
// Compaction follows the ribbon while grit runs across its boundaries.
function createStreetMaterial({rockCut=false,workshop=false}={}) {
  const mat=new THREE.MeshStandardNodeMaterial({
    roughness:.91, polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-2,
  });
  mat.name='athens-road-packed-earth';
  const p=positionGeometry.xz;
  const soil=getPbrSet('stony_dirt_path'), fines=getPbrSet('gravel_floor');
  const cloud=(scale,h)=>mx_noise_float(vec3(p.mul(scale),h)).mul(.65);
  const wash=cloud(.15,1.2), drift=cloud(.62,7.3), dust=cloud(2.5,11.4);
  const gritUV=vec2(p.x.mul(.321).sub(p.y.mul(.143)),p.x.mul(.143).add(p.y.mul(.321)))
    .add(vec2(drift,wash).mul(.047));
  const mask=texture(soil.armMap,gritUV);
  const cavity=mask.r.oneMinus();
  const chipped=clamp(texture(soil.map,gritUV).g.div(.046).sub(1),-.74,2);
  const pebble=smoothstep(.36,1.44,chipped);
  const edge=abs(uv().x.sub(.5).mul(2).add(drift.mul(.27)).add(dust.mul(.061)));
  const path=smoothstep(.14,.82,edge).oneMinus().mul(wash.mul(.32).add(.71).add(dust.mul(.18)));
  const margin=smoothstep(.48,.92,edge);
  const {rut,polish}=wheelContact(drift.add(.5));
  const wear=clamp(path.mul(.78).add(rut.mul(.58)).add(polish.mul(.33)),0,1);
  const loose=clamp(margin.mul(.31).add(.42).add(dust.mul(.42)).sub(wear.mul(.32)),.12,.92);
  const sand=clamp(texture(fines.map,p.mul(.58)).g.div(.25).sub(1),-.68,1.15);
  const clay=mix(vec3(.31,.204,.125),vec3(.462,.344,.235),wash.add(.5))
    .mul(drift.mul(.15).add(1).add(dust.mul(.067)).add(sand.mul(.38).mul(wear.mul(.52).oneMinus())))
    .mul(chipped.mul(.35).sub(cavity.mul(.29)).mul(loose).add(1).sub(path.mul(.115)).sub(rut.mul(.165)));
  const wet=clamp(WEATHER_UNIFORMS.wetness.mul(path.mul(.25).add(.72).add(rut.mul(.46))
    .add(cavity.mul(.31)).sub(dust.mul(.42))),0,1);
  const relief=sand.mul(.44).add(loose.mul(chipped.mul(.66).sub(cavity.mul(.81)))).mul(.0021)
    .add(dust.mul(.004)).sub(rut.mul(.0045)).sub(polish.mul(.0017));
  mat.normalNode=surfaceRelief(relief,1,.33);
  mat.colorNode=mix(clay,vec3(.48,.409,.321),pebble.mul(loose).mul(.62)).mul(wet.mul(.39).oneMinus());
  const dry=mask.g.sub(.68).mul(.10).add(.934).sub(wear.mul(.112)).sub(polish.mul(.059));
  mat.roughnessNode=mix(dry,float(.51).sub(rut.mul(.24)),wet);
  if(workshop){
    // The pale levelling course shows through in islands. Water darkens
    // the powder, and compacted grit catches less relief in the tracks.
    const fines=attribute('marbleFines','float');
    const patch=smoothstep(.11,.73,fines.add(drift.mul(.23)).add(dust.mul(.22)))
      .mul(smoothstep(.005,.18,fines));
    const dusting=vec3(.56,.498,.403).mul(sand.mul(.18).add(dust.mul(.11)).add(1)
      .add(pebble.mul(.29)).sub(cavity.mul(.26)).sub(rut.mul(.18)));
    mat.colorNode=mix(mat.colorNode,dusting.mul(wet.mul(.43).oneMinus()),patch);
    mat.roughnessNode=mix(mat.roughnessNode,float(.88).sub(wear.mul(.16)).sub(wet.mul(.38)),patch);
    mat.normalNode=surfaceRelief(relief.mul(patch.mul(wear).mul(.32).oneMinus())
      .add(pebble.mul(patch).mul(.0016)),1,.33);
  }
  if(rockCut){
    // Exposed shoulders bleach. Fines and water remain in the hollow.
    const bed=attribute('bedrock','vec2');
    const rock=smoothstep(.16,.81,bed.x.add(drift.mul(.18)));
    const groove=bed.y;
    const tone=vec3(.389,.341,.273).mul(wash.mul(.24).add(dust.mul(.091))
      .add(sand.mul(.17)).add(1).sub(groove.mul(.32)));
    mat.colorNode=mix(mat.colorNode,tone.mul(wet.mul(groove.mul(.22).add(.32)).oneMinus()),rock);
    mat.roughnessNode=mix(mat.roughnessNode,float(.84).sub(groove.mul(.24)).sub(wet.mul(.31)),rock);
    mat.normalNode=surfaceRelief(relief.mul(rock.mul(.61).oneMinus()),1,.33);
  }
  return mat;
}

function createRoadMaterial(style) {
  const isCeremonial = style === 'ceremonial';
  const isArterial = style === 'arterial';
  const cobble3Pbr = getPbrSet('cobblestone_floor_03');
  const cobble4Pbr = getPbrSet('cobblestone_floor_04');
  const dustPbr = getPbrSet('aerial_ground_rock');

  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: isCeremonial ? 0.56 : 0.72,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  mat.name = `athens-road-${style}-pbr`;

  const wp = positionWorld;
  const nW = normalWorldGeometry;
  const u = uv().x; // 0..1 across road width

  // Ultra-lean 3-noise multi-scale organic clouds (15m–65m) to kill all periodic tiling with ZERO polygon seams
  const nBroad = mx_noise_float(vec3(wp.x.mul(0.022), float(0.7), wp.z.mul(0.022))).mul(0.5).add(0.5);
  const nMacro = mx_noise_float(vec3(wp.x.mul(0.085), float(1.4), wp.z.mul(0.085))).mul(0.5).add(0.5);
  const nMid = mx_noise_float(vec3(wp.x.mul(0.34), float(2.3), wp.z.mul(0.34))).mul(0.5).add(0.5);

  // Organic domain warp so photographic stone courses break up completely (ZERO orthogonal cadence!)
  const stoneWarp = vec2(
    nMid.sub(0.5).mul(0.44).add(nBroad.sub(0.5).mul(0.24)),
    nMacro.sub(0.5).mul(0.44).sub(nBroad.sub(0.5).mul(0.24)),
  );
  const xzA = vec2(wp.x, wp.z).add(stoneWarp);
  // 53-degree rotated secondary UV so cobble3 & cobble4 never align into orthogonal courses
  const xzB = vec2(
    xzA.x.mul(0.6018).sub(xzA.y.mul(0.7986)),
    xzA.x.mul(0.7986).add(xzA.y.mul(0.6018)),
  ).add(vec2(17.3, 31.8));

  // Real-scale 4K photographic cobblestone/flagstone paving with TRUE per-tile Hex-Stochastic anti-tiling (`patchScale ~ 1.05` -> ZERO repeating dark blobs!)
  const cobbleScaleA = isCeremonial ? 0.30 : isArterial ? 0.36 : 0.40;
  const cobbleScaleB = isCeremonial ? 0.38 : isArterial ? 0.44 : 0.48;
  const cobble3 = sampleStochasticPbr(cobble3Pbr, xzA.mul(cobbleScaleA), {
    rotate: true,
    // Parallax takes a UV offset. Keep the relief near two centimetres
    // regardless of the road's texture scale.
    pomHeight: .021 * cobbleScaleA,
    wheelMarks: false,
    normalStrength: isCeremonial ? 1.15 : 1.18,
    sharpness: 5.5,
    patchScale: 1.06,
    dualScale: false,
  });
  const cobble4 = sampleStochasticPbr(cobble4Pbr, xzB.mul(cobbleScaleB), {
    rotate: true,
    // The smaller infill stones read with normal relief alone.
    pomHeight: 0,
    normalStrength: isCeremonial ? 1.04 : 1.09,
    sharpness: 5.5,
    patchScale: 1.02,
    dualScale: false,
  });
  // Prefer intact stone crowns across a narrow repair boundary. A broad
  // opacity dissolve superimposes two incompatible sets of mortar joints.
  const bed=nBroad.mul(.31).add(nMacro.mul(.44)).add(nMid.mul(.25));
  const cobbleMix=smoothstep(.474,.545,bed.add(cobble4.ao.sub(cobble3.ao).mul(.107)));

  const cobbleDiff = mix(cobble3.diff, cobble4.diff, cobbleMix);
  const cobbleAo = mix(cobble3.ao, cobble4.ao, cobbleMix);
  const cobbleRough = mix(cobble3.rough, cobble4.rough, cobbleMix);
  // Undo the second bed's 53-degree projection before combining normals.
  const b=cobble4.normalXY;
  const secondary=vec3(b.x.mul(.6018).add(b.y.mul(.7986)),0,b.y.mul(.6018).sub(b.x.mul(.7986)));
  const cobbleNormalDelta = mix(cobble3.normalDelta, secondary, cobbleMix);

  const dust = sampleStochasticPbr(dustPbr, vec2(wp.x, wp.z).mul(0.26), {
    rotate: true,
    normalStrength: 0.72,
    sharpness: 5.5,
    patchScale: 0.96,
    dualScale: false,
    pomHeight: 0.0,
  });

  // Natural cooler Attic limestone-buff variation (breaks up uniform yellow-tan tone!)
  const slabTint = mix(
    vec3(0.84, 0.88, 0.94),
    vec3(1.06, 1.03, 0.96),
    smoothstep(0.16, 0.84, nMacro.mul(0.50).add(nMid.mul(0.50))),
  );
  const macroTone = float(0.84).add(nBroad.mul(0.28));

  // Pure photographic mortar seams & raised stone crowns derived ONLY from real 4K AO + crevice luminance
  const cobbleLuma = cobbleDiff.r.mul(0.30).add(cobbleDiff.g.mul(0.58)).add(cobbleDiff.b.mul(0.12));
  const aoCrevice = float(1.0).sub(smoothstep(0.28, 0.64, cobbleAo));
  const lumaCrevice = float(1.0).sub(smoothstep(0.08, 0.20, cobbleLuma));
  const packedSandMask = clamp(
    aoCrevice.mul(0.68).add(lumaCrevice.mul(0.22)).mul(float(0.82).add(nMid.mul(0.24))),
    0.0,
    0.82,
  );
  // Worn polished stone crown mask: clean high-AO photographic stone tops catching raking golden glint!
  const stoneCrown = smoothstep(0.42, 0.78, cobbleAo)
    .mul(float(1.0).sub(packedSandMask.mul(0.85)));

  const {rut:wheelRut,polish:rutPolish}=wheelContact(nMid);

  // Feathered organic dirt/gravel transition along road edges (tighter so arterial/lane cobbles stay crisp & readable!)
  const edgeDist = u.min(float(1.0).sub(u));
  const edgeJitter=nMid.sub(.5).mul(.10).add(nMacro.sub(.5).mul(.065))
    .add(dust.diff.g.sub(.145).mul(.115));
  const shoulderFeather = float(1.0).sub(smoothstep(float(0.0), float(isCeremonial ? 0.09 : isArterial ? 0.13 : 0.15), edgeDist.add(edgeJitter)));

  // Subtle warm ochre sand drifts & worn earth patches breaking up long paved stretches (NEVER flat bare beige!)
  const dustBase = isCeremonial ? float(0.14) : isArterial ? float(0.20) : float(0.28);
  const dustPatch = clamp(
    smoothstep(0.42, 0.84, nBroad.mul(0.54).add(nMid.mul(0.46))).mul(dustBase)
      .add(shoulderFeather.mul(isCeremonial ? 0.34 : isArterial ? 0.44 : 0.50))
      .add(wheelRut.mul(isCeremonial ? 0.08 : 0.14)),
    0.0,
    0.72,
  );

  // Calibrated weathered Attic limestone crown color (warm sunlit ivory-buff limestone slabs & cobbles)
  const cobbleTint = isCeremonial
    ? vec3(1.16, 1.11, 1.02)
    : isArterial
      ? vec3(1.10, 1.05, 0.96)
      : vec3(1.04, 0.98, 0.89);
  const creviceDarkCol = color(0x7c6d58);
  const packedSandCol = mix(
    mix(color(0xa28862), dust.diff.mul(vec3(1.12, 1.00, 0.82)), float(0.55)),
    creviceDarkCol,
    clamp(aoCrevice.mul(0.68), 0.0, 0.75),
  ).mul(float(0.78).add(nMid.mul(0.28)));
  const shoulderEarthCol = mix(color(0x988264), dust.diff.mul(vec3(1.10, 1.00, 0.84)), float(0.62))
    .mul(float(0.76).add(dust.ao.mul(0.28)));

  const jointAO = pow(clamp(cobbleAo, 0.08, 1.0), float(isCeremonial ? 1.55 : 1.42));
  let stoneCol = cobbleDiff.mul(cobbleTint).mul(slabTint).mul(macroTone)
    .mul(float(0.50).add(jointAO.mul(0.58)));

  // Keep a lighter swept margin. Drawing another rectangular grid over
  // the stone photograph split intact cobbles and produced radial bands
  // at curved junctions, especially at the opening on Tripods.
  const margin=smoothstep(.045,.094,edgeDist).mul(float(1).sub(smoothstep(.12,.195,edgeDist)));
  stoneCol=stoneCol.mul(mix(vec3(1),vec3(1.096,1.068,1.023),margin.mul(stoneCrown)));

  // Crisp sunlit highlight on raised worn stone crowns
  stoneCol = mix(stoneCol, stoneCol.mul(vec3(1.14, 1.10, 1.03)), stoneCrown.mul(0.42));

  // Pack warm dusty-ochre sand into natural photographic stone mortar seams
  let col = mix(stoneCol, packedSandCol, packedSandMask.mul(isCeremonial ? 0.62 : 0.72));
  // Blend organic dusty drifts & feathered gravel shoulders into surrounding Attic earth
  col = mix(col, shoulderEarthCol, dustPatch);

  // Soft cart-wheel rut tonal wear + dished central drainage rut darkening & dusty kerbside gutter grime
  const centerDish = exp(u.sub(0.5).div(0.11).mul(u.sub(0.5).div(0.11)).negate());
  const kerbGutter = smoothstep(0.04, 0.12, edgeDist).mul(float(1.0).sub(smoothstep(0.12, 0.21, edgeDist)));
  col = mix(col, col.mul(vec3(0.80, 0.76, 0.69)), clamp(wheelRut.mul(0.32).add(centerDish.mul(0.24)).add(kerbGutter.mul(0.26)), 0.0, 0.56));
  col = mix(col, col.mul(vec3(1.12, 1.08, 1.01)), rutPolish.mul(stoneCrown).mul(0.30));

  // Lived-in ancient street dung / damp earth / dusty hoof-traffic patches breaking up uniform cobbles
  const grimePatch = smoothstep(0.68, 0.88, nMid.mul(0.58).add(nMacro.mul(0.42)))
    .mul(float(1.0).sub(shoulderFeather.mul(0.5)))
    .mul(0.46);
  const grimeCol = mix(color(0x5a4732), color(0x766146), nBroad);
  col = mix(col, grimeCol, grimePatch);

  // Mediterranean olive-moss & dry street weeds peeking visibly from cobble joints & kerbside gutters
  const kerbMossMask = clamp(shoulderFeather.add(kerbGutter.mul(0.75)), 0.0, 1.0)
    .mul(smoothstep(0.36, 0.78, nMid.mul(0.55).add(nMacro.mul(0.45))))
    .mul(float(1.0).sub(wheelRut))
    .mul(isCeremonial ? 0.56 : 0.64);
  const jointMoss = packedSandMask
    .mul(smoothstep(0.50, 0.80, nMacro.mul(0.58).add(nMid.mul(0.42))))
    .mul(float(1.0).sub(wheelRut.mul(0.82)))
    .mul(0.48);
  const roadMossCol = mix(color(0x3f5425), color(0x636c33), nMid);
  col = mix(col, roadMossCol, clamp(kerbMossMask.add(jointMoss), 0.0, 0.68));

  // Classical Agora (406 BCE) beaten-earth & crushed-gravel transition:
  // Historically the Panathenaic Way through the open Agora square (x=-412..-258, z=-532..-304) was
  // compacted earth & gravel with worn cart-ruts and only sparse half-buried limestone flagstones!
  const agX = smoothstep(float(-416.0), float(-400.0), wp.x).mul(float(1.0).sub(smoothstep(float(-268.0), float(-250.0), wp.x)));
  const agZ = smoothstep(float(-536.0), float(-518.0), wp.z).mul(float(1.0).sub(smoothstep(float(-316.0), float(-298.0), wp.z)));
  const agoraEarthMask = clamp(agX.mul(agZ), 0.0, 1.0);
  const agoraPebbleBreak = smoothstep(0.56, 0.84, nMid.mul(0.55).add(nMacro.mul(0.45)));
  const agoraEarthBlend = agoraEarthMask.mul(mix(float(0.84), float(0.46), agoraPebbleBreak.mul(stoneCrown)));
  const agoraDustBase = mix(
    mix(color(0x9a8465), color(0xb49d7d), nBroad),
    dust.diff.mul(vec3(1.16, 1.04, 0.86)),
    float(0.58),
  ).mul(float(0.80).add(dust.ao.mul(0.28)));
  const agoraRutDark = mix(agoraDustBase, agoraDustBase.mul(vec3(0.76, 0.72, 0.65)), clamp(wheelRut.mul(0.55).add(grimePatch.mul(0.65)), 0.0, 0.65));
  col = mix(col, agoraRutDark, agoraEarthBlend);

  // Pure photographic 4K cobble normal relief (ZERO Worley bevel artifacts!)
  const combinedDelta = mix(cobbleNormalDelta, dust.normalDelta, clamp(dustPatch.add(agoraEarthBlend.mul(0.85)), 0.0, 1.0))
    .mul(float(1.0).sub(wheelRut.mul(0.16)));
  const nPertW = perturbWorldNormal(nW, combinedDelta, isCeremonial ? 1.55 : 1.32);

  // Physically realistic dry sun-baked Attic limestone cobble roughness ([0.76, 0.96] — ZERO blinding wet-plastic white glare!)
  const crownRough = mix(float(0.84), float(0.75), clamp(stoneCrown.mul(0.85).add(rutPolish.mul(0.35)), 0.0, 1.0));
  const basePbrRough = mix(cobbleRough.mul(0.35).add(0.58), crownRough, stoneCrown.mul(isCeremonial ? 0.85 : 0.72));
  const jointRough = mix(basePbrRough, float(0.94), packedSandMask.mul(0.92));
  const finalRough = clamp(
    mix(jointRough, dust.rough.mul(0.18).add(0.80), clamp(dustPatch.add(agoraEarthBlend.mul(0.9)), 0.0, 1.0)),
    0.75,
    0.97,
  );

  // Dynamic Mediterranean Rain wet-cobblestone darkening, rain puddles & specular sky sheen (bit-exact no-op when wetness === 0!)
  const wetR = WEATHER_UNIFORMS.wetness;
  const rPuddleN = mx_noise_float(vec3(wp.x.mul(0.24), float(1.7), wp.z.mul(0.24))).mul(0.55)
    .add(mx_noise_float(vec3(wp.x.mul(0.72), float(4.3), wp.z.mul(0.72))).mul(0.45))
    .mul(0.5).add(0.5);
  const rPuddle = smoothstep(float(0.46), float(0.74), rPuddleN).mul(WEATHER_UNIFORMS.puddleLevel);
  const rViewDir = normalize(cameraPosition.sub(wp));
  const rFresnel = pow(clamp(float(1.0).sub(clamp(dot(nPertW, rViewDir), 0.0, 1.0)), 0.0, 1.0), float(4.0));
  const rDropT = fract(time.mul(2.1).add(rPuddleN.mul(6.0)));
  const rRipple = sin(rDropT.mul(18.0).sub(vec2(fract(wp.x.mul(0.85)).sub(0.5), fract(wp.z.mul(0.85)).sub(0.5)).length().mul(26.0)))
    .mul(float(1.0).sub(rDropT)).mul(rPuddle).mul(WEATHER_UNIFORMS.rainIntensity);
  const wetCol = mix(col, col.mul(vec3(0.46, 0.48, 0.52)), wetR.mul(0.85));
  const wetFinalRough = mix(mix(finalRough, float(0.22), wetR), float(0.045), rPuddle);
  const wetEmissive = mix(SKY_UNIFORMS.horizonColor, SKY_UNIFORMS.midSkyColor, float(0.40))
    .mul(rFresnel.mul(rPuddle.mul(0.95).add(wetR.mul(0.26))).add(clamp(rRipple, 0.0, 1.0).mul(0.14)))
    .mul(SKY_UNIFORMS.dayFactor.mul(0.75).add(0.25));

  mat.colorNode = wetCol;
  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  mat.roughnessNode = wetFinalRough;
  mat.emissiveNode = wetEmissive;
  mat.aoNode = clamp(
    mix(mix(float(0.50), float(1.0), jointAO), float(0.82).add(dust.ao.mul(0.18)), agoraEarthBlend),
    0.34,
    1.0,
  );
  return mat;
}

/**
 * Authentic 406 BCE Classical Attic compacted beaten-earth, crushed gravel & worn footpath material
 * for the open Classical Agora plaza & Kerameikos rutted cemetery/kiln tracks (ZERO uniform cobble carpet!).
 */
function createBeatenEarthPlazaMaterial(withCart=false) {
  const dustPbr = getPbrSet('stony_dirt_path');
  // Pure crushed limestone gravel (`gravel_floor`, ZERO `cobblestone_floor_04` cells -> kills P0-2 cobble-scales on S09 Peripatos embankment!)
  const gravelPbr = getPbrSet('gravel_floor');

  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.93,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  mat.name = 'athens-beaten-earth-gravel-plaza';

  const wp = positionWorld;
  const nW = normalWorldGeometry;
  const u = uv().x;
  const viewDir = normalize(cameraPosition.sub(wp));

  const nBroad = smoothstep(float(-0.36), float(0.36), mx_noise_float(vec3(wp.x.mul(0.055), float(1.1), wp.z.mul(0.055))));
  const nMacro = smoothstep(float(-0.36), float(0.36), mx_noise_float(vec3(wp.x.mul(0.18), float(2.7), wp.z.mul(0.18))));
  const nFine = smoothstep(float(-0.36), float(0.36), mx_noise_float(vec3(wp.x.mul(0.62), float(4.3), wp.z.mul(0.62))));
  const nMicro = smoothstep(float(-0.36), float(0.36), mx_noise_float(vec3(wp.x.mul(2.85), float(6.9), wp.z.mul(2.85))));
  const nGrit = smoothstep(float(-0.36), float(0.36), mx_noise_float(vec3(wp.x.mul(7.4), float(9.3), wp.z.mul(7.4))));

  // World-space slope-projected isotropic sampling (ZERO UV comb lines & ZERO polygonal cobble-cell scales on tilted S09 embankments!)
  const earth = sampleAntiTilePlanarPbr(dustPbr, wp, nW, 0.34, 0.88, { rotate: true, patchScale: 0.96, sharpness: 5.5 });
  const gravel = sampleAntiTilePlanarPbr(gravelPbr, wp, nW, 0.54, 0.78, { rotate: true, patchScale: 0.96, sharpness: 5.5 });

  // 1. Warm sun-baked Attic hardpan clay-earth with broad organic soil & dry-grass patch heterogeneity
  const warmEarth = mix(color(0x8e7658), color(0xb79f7d), nBroad);
  let col = mix(warmEarth, earth.diff.mul(vec3(1.16, 1.05, 0.88)), float(0.62))
    .mul(float(0.78).add(earth.ao.mul(0.28)));

  // 2. Scattered crushed limestone gravel & scree flecks (22-38% texture breakup, ZERO cobble cells!)
  const gravelMask = smoothstep(0.42, 0.78, nMacro.mul(0.55).add(nFine.mul(0.45))).mul(0.54);
  const gravelCol = gravel.diff.mul(vec3(1.06, 1.00, 0.90)).mul(float(0.76).add(gravel.ao.mul(0.28)));
  const rut=withCart?wheelContact(nFine).rut:float(0);
  const loose=gravelMask.mul(float(1).sub(rut.mul(.72)));
  col=mix(col,gravelCol,loose);

  // World-space trodden footpaths weaving organically across plazas & hillside terraces
  const pathWarp1 = mx_noise_float(vec3(wp.x.mul(0.09), float(1.7), wp.z.mul(0.09))).mul(2.1);
  const pathWarp2 = mx_noise_float(vec3(wp.x.mul(0.11), float(5.3), wp.z.mul(0.11))).mul(1.8);
  const dLaneA = abs(wp.z.add(float(471.5)).add(pathWarp1));
  const laneA = exp(dLaneA.div(2.45).mul(dLaneA.div(2.45)).negate());
  const dLaneB = abs(wp.z.add(float(485.5)).add(pathWarp2));
  const laneB = exp(dLaneB.div(2.35).mul(dLaneB.div(2.35)).negate());
  const dLaneC = abs(wp.x.add(float(379.5)).add(pathWarp1.mul(0.65)));
  const laneC = exp(dLaneC.div(3.1).mul(dLaneC.div(3.1)).negate());
  const troddenPaths = clamp(laneA.add(laneB).add(laneC.mul(0.85)), 0.0, 1.0)
    .mul(float(0.65).add(nFine.mul(0.35)));
  const viewGrazingE = smoothstep(float(0.08), float(0.34), abs(dot(nW, viewDir)));
  earth.normalDelta = earth.normalDelta.mul(viewGrazingE);
  gravel.normalDelta = gravel.normalDelta.mul(viewGrazingE);

  const stainPatch = smoothstep(0.58, 0.86, nFine.mul(0.50).add(nMacro.mul(0.50))).mul(0.46);
  const darkEarthCol = color(0x5b4732);
  col = mix(col, darkEarthCol, clamp(rut.mul(0.30).add(troddenPaths.mul(0.38)).add(stainPatch.mul(0.55)), 0.0, 0.56));

  // 4. Stall-base dust/grime pooling & damp earth splash rings around V4 market stalls, wellhead & fountain!
  const radialSpot = (sx, sz, rad) => {
    const dx = wp.x.sub(float(sx));
    const dz = wp.z.sub(float(sz));
    const d2 = dx.mul(dx).add(dz.mul(dz));
    return exp(d2.div(float(rad * rad)).negate());
  };
  const stallPool = clamp(
    radialSpot(-366.2, -477.2, 3.8)   // V4 foreground flower stall
      .add(radialSpot(-366.5, -464.0, 4.0)) // V4 left pottery stall
      .add(radialSpot(-374.5, -458.0, 3.8)) // V4 left textile stall
      .add(radialSpot(-364.5, -498.5, 3.8)) // V4 right produce stall
      .add(radialSpot(-375.0, -501.5, 3.6)), // V4 right scribe stall
    0.0,
    1.0,
  );
  const wellDamp = clamp(
    radialSpot(-367.5, -482.5, 2.8)         // V4 public stone wellhead splash earth
      .add(radialSpot(-358.2, -489.0, 3.6)), // V4 Krene fountain stone runoff
    0.0,
    1.0,
  );
  // Loose pale swept dust rim around stalls + darker compacted soil directly underneath stalls & wet wellhead
  const stallDustRim = smoothstep(0.18, 0.55, stallPool).mul(float(1.0).sub(smoothstep(0.55, 0.92, stallPool)));
  col = mix(col, color(0xbca786), stallDustRim.mul(0.28).mul(float(0.6).add(nFine.mul(0.4))));
  col = mix(col, color(0x54422f), smoothstep(0.45, 0.92, stallPool).mul(0.38));
  col = mix(col, color(0x4a3b2b), wellDamp.mul(0.48));

  // 5. High-frequency market floor micro-detail in BOTH albedo & normal:
  //    scattered golden packing straw flecks, dusty olive leaf litter, muted terracotta sherd chips & limestone grit!
  const strawSignal = mx_noise_float(vec3(wp.x.mul(5.8).add(wp.z.mul(2.1)), float(11.3), wp.z.mul(5.8).sub(wp.x.mul(2.1)))).mul(0.5).add(0.5);
  const strawMask = smoothstep(0.76, 0.90, strawSignal.mul(0.65).add(nMicro.mul(0.35)))
    .mul(float(0.32).add(stallPool.mul(0.68)));
  const sherdSignal = mx_noise_float(vec3(wp.x.mul(6.4), float(17.1), wp.z.mul(6.4))).mul(0.5).add(0.5);
  const sherdMask = smoothstep(0.83, 0.94, sherdSignal.mul(0.70).add(nGrit.mul(0.30)))
    .mul(float(0.28).add(stallPool.mul(0.72)));
  const leafSignal = mx_noise_float(vec3(wp.x.mul(4.3), float(23.7), wp.z.mul(4.3))).mul(0.5).add(0.5);
  const leafMask = smoothstep(0.78, 0.91, leafSignal.mul(0.62).add(nFine.mul(0.38))).mul(0.46);

  col = mix(col, color(0xc9b072), strawMask.mul(0.75));   // dry golden packing straw/chaff flecks
  col = mix(col, color(0x9e5939), sherdMask.mul(0.80));   // broken terracotta sherd chips
  col = mix(col, color(0x5a5f34), leafMask.mul(0.65));    // dry olive/plane-tree fallen leaf litter

  // Rich multi-tone world-space ground variation: warm iron-rich terra-rossa clay pockets + wild Mediterranean herb/moss patches!
  const terraWash = smoothstep(0.48, 0.84, nBroad.mul(0.55).add(float(1.0).sub(nMacro).mul(0.45))).mul(0.34);
  col = mix(col, color(0x945b3a), terraWash);
  const edgeWeeds = smoothstep(0.50, 0.84, nMacro.mul(0.55).add(nFine.mul(0.45)))
    .mul(smoothstep(0.44, 0.80, nBroad)).mul(0.48);
  col = mix(col, color(0x4c642a), edgeWeeds);

  // Micro-relief normal perturbation combining PBR dirt + gravel + straw/sherd/pebble grit!
  const gritDx = sin(wp.x.mul(16.5).add(nMicro.mul(6.0))).mul(0.14)
    .add(strawMask.mul(0.24)).add(sherdMask.mul(0.30));
  const gritDz = cos(wp.z.mul(16.5).sub(nGrit.mul(6.0))).mul(0.14)
    .sub(leafMask.mul(0.18)).add(sherdMask.mul(0.22));
  const combinedDelta = mix(earth.normalDelta, gravel.normalDelta, loose).mul(float(1).sub(rut.mul(.28)))
    .add(vec3(gritDx, float(0.0), gritDz));
  const nPertW = perturbWorldNormal(nW, combinedDelta, 1.38);

  mat.colorNode = col;
  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  // Compaction & damp wellhead splash lower roughness locally; loose dust stays chalk-matte!
  const baseRough = clamp(earth.rough.mul(0.24).add(0.76).sub(troddenPaths.mul(0.07)).sub(rut.mul(.11)).sub(wellDamp.mul(0.24)), 0.62, 0.97);
  mat.roughnessNode = baseRough;
  mat.aoNode = clamp(float(0.74).add(earth.ao.mul(0.26)).sub(stallPool.mul(0.12)), 0.52, 1.0);
  return mat;
}

/**
 * Photographic 2K Poly Haven PBR Weathered Limestone Edge Kerb, Gutter & Stair Material
 * (`old_stone_wall_02` + `marble_cliff_01` triplanar blend with dressed kerb-block joints).
 */
function createWeatheredKerbMaterial() {
  const stonePbr = getPbrSet('old_stone_wall_02');
  const marblePbr = getPbrSet('marble_01');
  const mat = new THREE.MeshStandardNodeMaterial({
    color: 0xffffff,
    roughness: 0.82,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -3,
  });
  mat.name = 'athens-road-kerb-pbr';

  const wp = positionWorld;
  const nW = normalWorldGeometry;
  const vAlong = uv().y; // 0.5 * meters along curb

  // Authentic coursed Attic limestone ashlar retaining wall & curb masonry (kills poured-concrete look in S09 & streaks in S12!)
  const stone = sampleAntiTilePlanarPbr(stonePbr, wp, nW, 0.48, 1.12, { rotate: false, patchScale: 0.94 });
  const marb = sampleAntiTilePlanarPbr(marblePbr, wp, nW, 0.36, 0.86, { rotate: false, patchScale: 0.94 });
  const nMacro = mx_fractal_noise_float(wp.mul(0.11), 2, 2.0, 0.5).mul(0.5).add(0.5);
  const nChisel = mx_noise_float(wp.mul(4.2)).mul(0.5).add(0.5);

  // Crisp staggered isodomic ashlar blocks (0.52m height x 1.15m length) with recessed mortar shadows & per-block quarry tone!
  const courseY = fract(wp.y.div(0.52));
  const rowI = floor(wp.y.div(0.52));
  const stagger = fract(rowI.mul(0.5)).mul(0.5);
  const blockFrac = fract(vAlong.mul(1.74).add(stagger));
  const blockJoint = smoothstep(0.0, 0.044, blockFrac).mul(smoothstep(0.0, 0.044, float(1.0).sub(blockFrac)));
  const courseJoint = smoothstep(0.0, 0.052, courseY).mul(smoothstep(0.0, 0.052, float(1.0).sub(courseY)));
  const isVertKerb = float(1.0).sub(smoothstep(0.45, 0.78, abs(nW.y)));
  const masonryJoint = mix(blockJoint, blockJoint.min(courseJoint), isVertKerb);
  const blockIdxX = floor(vAlong.mul(1.74).add(stagger));
  const blockRand = mx_noise_float(vec3(blockIdxX.mul(2.3), rowI.mul(3.7), float(3.7))).mul(0.5).add(0.5);
  const blockTone = mix(vec3(0.87, 0.85, 0.81), vec3(1.12, 1.09, 1.02), blockRand);

  const marbNorm = clamp(marb.diff.div(vec3(0.475, 0.341, 0.212)), 0.74, 1.22);
  const stoneLuma = stone.diff.r.mul(0.30).add(stone.diff.g.mul(0.58)).add(stone.diff.b.mul(0.12));
  const stoneNorm = clamp(vec3(stoneLuma).div(vec3(0.21)), 0.72, 1.24);
  const combinedNorm = mix(marbNorm, stoneNorm, float(0.46).add(nMacro.mul(0.18)));
  let col = color(0xc9bda5)
    .mul(combinedNorm)
    .mul(blockTone)
    .mul(float(0.94).add(nChisel.mul(0.12)))
    .mul(float(0.68).add(masonryJoint.mul(0.32)));
  const ao = pow(clamp(mix(marb.ao, stone.ao, 0.45), 0.34, 1.0), float(1.10));
  col = col.mul(float(0.80).add(ao.mul(0.22)));

  const nPertW = perturbWorldNormal(nW, mix(marb.normalDelta, stone.normalDelta, 0.48), 1.05);
  mat.colorNode = col;
  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  mat.roughnessNode = clamp(mix(marb.rough, stone.rough, 0.35).add(0.10), 0.72, 0.96);
  return mat;
}

/**
 * Photographic 4K Poly Haven PBR Mossy Damp Limestone Stream-Bank Material
 * (`mossy_stone_wall` + `old_stone_wall_02`) for the Eridanos, Ilissos & Agora Great Drain embankments.
 */
function createMossyBankMaterial() {
  const mossyPbr = getPbrSet('mossy_stone_wall');
  const stonePbr = getPbrSet('old_stone_wall_02');
  const mat = new THREE.MeshStandardNodeMaterial({
    color: 0xffffff,
    roughness: 0.72,
    metalness: 0.0,
  });
  mat.name = 'athens-mossy-stream-bank-pbr';

  const wp = positionWorld;
  const nW = normalWorldGeometry;
  const uCross = uv().x; // 0..1 across curb cross-section (edges = lower damp waterline, 0.34..0.66 = top)
  const vAlong = uv().y;

  // Crisp meter-scale dressed limestone masonry on stream banks & Agora Great Drain walls (kills blurry low-res wall in S12!)
  const mossy = sampleAntiTilePlanarPbr(mossyPbr, wp, nW, 0.58, 1.24, { rotate: false, patchScale: 0.94 });
  const stone = sampleAntiTilePlanarPbr(stonePbr, wp, nW, 0.54, 1.22, { rotate: false, patchScale: 0.94 });
  const vPatch = voronoiPatchNoise(vec2(wp.x, wp.z).mul(0.24), 0.88);
  const nMacro = mx_fractal_noise_float(wp.mul(0.18), 2, 2.0, 0.5).mul(0.5).add(0.5);

  // Restrict glossy wet waterline strictly to the LOWER waterline strip (`uCross < 0.14`) so Eridanos/Ilissos waterlines stay
  // glistening wet (W01/W02/W09) while the ENTIRE exposed upper Great Drain retaining wall in S12 (`0-100%`) renders crisp,
  // matte coursed Attic limestone masonry with ZERO sunlit mirror glare washout and ZERO discontinuity at Bouleuterion shadow `X=72.3%`!
  const edgeDamp = float(1.0).sub(smoothstep(0.08, 0.15, uCross.min(float(1.0).sub(uCross))));
  const mossMask = clamp(smoothstep(0.38, 0.82, vPatch.cellId).mul(0.28).add(edgeDamp.mul(0.62)), 0.0, 0.82);

  // Crisp dressed embankment ashlar block joints (0.42m courses x 0.92m staggered blocks — consistent across 0-100% of S12!)
  const cRow = floor(wp.y.div(0.42));
  const cFrac = fract(wp.y.div(0.42));
  const cJoint = smoothstep(0.0, 0.075, cFrac).mul(smoothstep(0.0, 0.075, float(1.0).sub(cFrac)));
  const blockFrac = fract(vAlong.mul(1.85).add(fract(cRow.mul(0.5)).mul(0.5)));
  const vBlockJoint = smoothstep(0.0, 0.065, blockFrac).mul(smoothstep(0.0, 0.065, float(1.0).sub(blockFrac)));
  const blockJoint = cJoint.min(vBlockJoint);
  const blockTone = smoothstep(float(-0.34), float(0.34), mx_noise_float(vec3(floor(vAlong.mul(1.85)).mul(2.1), cRow.mul(3.7), float(1.9))));

  // Warm sunlit weathered Attic limestone embankment blocks with crisp mortar joints & restrained riparian waterline moss!
  const rawStone = stone.diff;
  const rawLuma = rawStone.r.mul(0.30).add(rawStone.g.mul(0.59)).add(rawStone.b.mul(0.11));
  const stoneNorm = clamp(mix(vec3(rawLuma), rawStone, float(0.48)).div(vec3(0.24, 0.21, 0.17)), 0.62, 1.30);
  const dryCol = color(0xcabca2).mul(stoneNorm).mul(mix(vec3(0.88, 0.86, 0.82), vec3(1.12, 1.09, 1.02), blockTone));
  const wetMossCol = mix(color(0x9a967a).mul(stoneNorm), mossy.diff.mul(vec3(1.02, 1.08, 0.82)), float(0.48));
  let col = mix(dryCol, wetMossCol, mossMask.mul(0.58))
    .mul(float(0.68).add(blockJoint.mul(0.32)))
    .mul(float(0.90).add(nMacro.mul(0.18)));
  // Restrained olive-moss tucked only along damp lower waterline crevices
  const lushBankMoss = edgeDamp.mul(smoothstep(0.42, 0.80, vPatch.cellHash2)).mul(0.60);
  col = mix(col, mix(color(0x3f5228), color(0x586b34), nMacro), lushBankMoss.mul(0.48));
  // Rich glossy wet capillary waterline soak strictly along lower water-facing masonry (uCross < 0.14!)
  col = mix(col, col.mul(vec3(0.40, 0.42, 0.38)), edgeDamp.mul(0.84));

  const ao = pow(clamp(mix(stone.ao, mossy.ao, mossMask.mul(0.45)), 0.26, 1.0), float(1.12));
  col = col.mul(float(0.78).add(ao.mul(0.26)));

  const nPertW = perturbWorldNormal(nW, mix(stone.normalDelta, mossy.normalDelta, mossMask.mul(0.55)), 1.18);
  mat.colorNode = col;
  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  // Dry upper limestone masonry stays strictly matte (0.80..0.94 -> ZERO sunlit mirror washout in S12!), wet lower strip gleams (0.10)!
  mat.roughnessNode = clamp(
    mix(float(0.84), stone.rough, float(0.45)).sub(edgeDamp.mul(0.74)),
    0.10,
    0.94,
  );
  return mat;
}

/**
 * Feathered Dark Wet River-Pebble & Damp Capillary Bank Apron Material (`W01`, `W02`, `W07`):
 * Sits cleanly beneath and slightly wider than the Eridanos & Ilissos water ribbons so water NEVER clips
 * onto bone-dry beige sand — instead transitioning organically across glistening dark wet river pebbles!
 */
function createWetRiverbankApronMaterial() {
  const dirtPbr = getPbrSet('stony_dirt_path');
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.11,
    metalness: 0.02,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  mat.name = 'athens-wet-riverbank-apron-tsl';

  const wp = positionWorld;
  const nW = normalWorldGeometry;
  const u = uv().x;
  const edgeDist = u.min(float(1.0).sub(u));
  const noiseEdge = mx_noise_float(vec3(wp.x.mul(0.85), float(1.4), wp.z.mul(0.85))).mul(0.06);
  const wetAlpha = smoothstep(float(0.01), float(0.18).add(noiseEdge), edgeDist);
  const coreWet = smoothstep(float(0.06), float(0.24), edgeDist);

  const dirt = sampleStochasticPbr(dirtPbr, vec2(wp.x, wp.z).mul(0.62), {
    rotate: true,
    normalStrength: 1.45,
    sharpness: 5.0,
    patchScale: 0.30,
  });
  const nMoss = mx_noise_float(vec3(wp.x.mul(1.2), float(3.7), wp.z.mul(1.2))).mul(0.5).add(0.5);
  let wetCol = dirt.diff.mul(vec3(0.42, 0.40, 0.34));
  wetCol = mix(wetCol, color(0x24361b), smoothstep(0.48, 0.82, nMoss).mul(0.38));
  wetCol = mix(wetCol.mul(1.26), wetCol.mul(0.72), coreWet);

  mat.colorNode = wetCol;
  mat.normalNode = transformNormalByViewMatrix(perturbWorldNormal(nW, dirt.normalDelta, 1.25), cameraViewMatrix);
  mat.roughnessNode = clamp(mix(float(0.62), float(0.09), coreWet), 0.09, 0.78);
  mat.opacityNode = clamp(wetAlpha.mul(0.95), 0.0, 0.96);
  return mat;
}

/**
 * Unified Physically-Based WebGPU TSL Optical Water Material for Eridanos, Ilissos & Great Drain:
 * Multi-scale capillary wave normals, parallax-refracted limestone pebble bed + dual-layer Voronoi caustics,
 * Beer-Lambert exponential absorption, live Attic sky+cloud Schlick Fresnel, GGX sun glitter & bank riffle foam.
 */
function createStreamMaterial() {
  return createRiverWaterMaterial();
}

/**
 * Photographic WebGPU TSL Material for Feathered Dusty-Earth & Gravel Road Shoulder Aprons:
 * Overlaps the outer cobblestone edge and feathers organically across the road-to-terrain seam
 * with real PBR `stony_dirt_path` albedo + normal relief, completely eliminating any razor-sharp
 * Quake-2 geometric border between cobblestones and hillside grass! (3 texture bindings <= 10).
 */
function createRoadVergeMaterial() {
  const dirtPbr = getPbrSet('stony_dirt_path');
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.92,
    metalness: 0.0,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -4,
  });
  mat.name = 'athens-road-verge-earth-shoulder';

  const wp = positionWorld;
  const nW = normalWorldGeometry;
  const viewDirV = normalize(cameraPosition.sub(wp));
  const u = uv().x; // 0 = inner cobble overlap, ~0.26 = road edge seam, 1 = outer feathered terrain edge
  const vPatch = voronoiPatchNoise(vec2(wp.x, wp.z).mul(0.55), 0.90);
  const nFine = smoothstep(float(-0.36), float(0.36), mx_noise_float(vec3(wp.x.mul(1.85), float(0.4), wp.z.mul(1.85))));
  const nMacro = smoothstep(float(-0.36), float(0.36), mx_noise_float(vec3(wp.x.mul(0.28), float(2.1), wp.z.mul(0.28))));
  const nDust = smoothstep(float(-0.36), float(0.36), mx_noise_float(vec3(wp.x.mul(0.75), float(5.3), wp.z.mul(0.75))));

  // Isotropic world-space stochastic earth & pebble shoulder with grazing-angle normal attenuation (kills P1-2 parallel horizontal streaking in S07/S05!)
  const dirt = sampleAntiTilePlanarPbr(dirtPbr, wp, nW, 0.44, 0.92, {
    rotate: true,
    sharpness: 5.5,
    patchScale: 0.98,
  });

  // Sun-baked coarse Attic limestone gravel, warm terra-rossa earth pockets, wheel/foot rut variation & olive-green verge weeds!
  const dustyLimestone = color(0xbba888);
  const warmEarth = color(0x7a593d);
  const terraEarth = color(0x8d5536);
  const dryHerb = color(0x456226);
  const pebbleScatter = smoothstep(float(0.50), float(0.82), nFine.mul(0.52).add(vPatch.cellId.mul(0.48)));
  const stoneChip = smoothstep(float(0.64), float(0.88), nFine.mul(0.45).add(vPatch.cellHash2.mul(0.55)));
  const gritPebble = smoothstep(float(0.38), float(0.80), nFine.mul(0.52).add(dirt.ao.mul(0.48)));
  const footRut = float(1.0).sub(smoothstep(float(0.04), float(0.20), abs(u.sub(float(0.52).add(nMacro.sub(0.5).mul(0.24))))));
  let col = mix(warmEarth, dustyLimestone, smoothstep(0.16, 0.84, nMacro.mul(0.50).add(vPatch.cellId.mul(0.50))));
  col = mix(col, dirt.diff.mul(vec3(1.22, 1.11, 0.94)), float(0.76));
  col = mix(col, terraEarth, smoothstep(0.50, 0.84, nDust.mul(0.55).add(vPatch.cellId.mul(0.45))).mul(0.34));
  col = mix(col, col.mul(vec3(1.22, 1.18, 1.10)), gritPebble.mul(0.36));
  col = mix(col, color(0xaa9c84), stoneChip.mul(0.38));
  col = mix(col, color(0x968870), pebbleScatter.mul(0.24));
  col = mix(col, col.mul(vec3(0.76, 0.72, 0.65)), footRut.mul(0.32));
  // Richer wild olive-green verge grass & Mediterranean herbs creeping naturally along outer road shoulders!
  const herbMask = smoothstep(0.30, 0.82, u).mul(smoothstep(0.34, 0.76, vPatch.cellHash2.mul(0.55).add(nDust.mul(0.45))));
  col = mix(col, dryHerb, herbMask.mul(0.62));
  col = col.mul(float(0.64).add(dirt.ao.mul(0.44))).mul(float(0.78).add(nMacro.mul(0.28)).add(nDust.mul(0.12)));

  // Crisp rocky-grit height-modulated cobble edge breakup (kills blurry alpha ghost-fade in S07!)
  const gritEdge = dirt.ao.sub(0.5).mul(0.24).add(nFine.sub(0.5).mul(0.26)).add(nMacro.sub(0.5).mul(0.22));
  const innerFade = smoothstep(float(0.06), float(0.20), u.add(gritEdge));
  const outerFade = float(1.0).sub(smoothstep(float(0.34).add(gritEdge), float(0.92), u));
  const organicBreak = float(0.66).add(smoothstep(0.20, 0.78, vPatch.cellId.mul(0.45).add(nDust.mul(0.55))).mul(0.34));
  const alpha = clamp(innerFade.mul(outerFade).mul(organicBreak).mul(0.94), 0.0, 0.94);

  const viewGrazingV = smoothstep(float(0.08), float(0.34), abs(dot(nW, viewDirV)));
  const nPertW = perturbWorldNormal(nW, dirt.normalDelta.mul(viewGrazingV), 1.12);
  mat.colorNode = col;
  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  mat.roughnessNode = clamp(dirt.rough.mul(0.25).add(0.74), 0.78, 0.96);
  mat.opacityNode = alpha;
  return mat;
}

/** Build a terrain-draped overlapping shoulder apron straddling the road-to-terrain edge (`side` = -1 or +1). */
function buildOffsetVergeRibbonGeometry(pts, {
  profile=null, innerOffset = 0, vergeWidth = 2.2, side = 1, yOffset = 0.25, stepM = 5.5, tripods = false,
}) {
  const dense = densifyPolyline(pts, stepM);
  const cols = 3; // [inner cobble overlap, exact road edge seam, outer terrain fade]
  const positions = new Float32Array(dense.length * cols * 3);
  const uvs = new Float32Array(dense.length * cols * 2);
  const indices = [];

  let dist = 0;
  for (let i = 0; i < dense.length; i++) {
    const [x, z] = dense[i];
    if (i > 0) dist += Math.hypot(x - dense[i - 1][0], z - dense[i - 1][1]);
    const prev = dense[Math.max(0, i - 1)];
    const next = dense[Math.min(dense.length - 1, i + 1)];
    let dx = next[0] - prev[0], dz = next[1] - prev[1];
    const inv = 1 / (Math.hypot(dx, dz) || 1);
    dx *= inv; dz *= inv;
    const rx = -dz, rz = dx;

    const inner=innerOffset+(profile ? (roadWidthAt(profile,x,z)-profile.width)*.5 : 0);
    const o0 = side * inner;
    const o1 = side * (inner + vergeWidth * 0.28);
    const o2 = side * (inner + vergeWidth);
    const x0 = x + rx * o0, z0 = z + rz * o0;
    const x1 = x + rx * o1, z1 = z + rz * o1;
    const x2 = x + rx * o2, z2 = z + rz * o2;
    const yC = heightAt(x, z);
    // The translucent shoulder beside the dedication was high enough to see
    // several cm of each foot through it. Taper the soil down to grade here,
    // keeping the inner edge on the cobbles and blending back along the road.
    const landing = tripods ? 1 - THREE.MathUtils.smoothstep(Math.hypot(x-220,z-53.5), 8, 16) : 0;
    const y0 = Math.max(heightAt(x0, z0), yC - 0.8) + yOffset;
    const y1 = Math.max(heightAt(x1, z1) + 0.055 - .042*landing, y0 - 0.14);
    const y2 = heightAt(x2, z2) + 0.025 - .023*landing;

    const base = i * cols;
    const vCoord = dist * 0.1;
    if (side > 0) {
      positions[base * 3] = x0; positions[base * 3 + 1] = y0; positions[base * 3 + 2] = z0;
      positions[(base + 1) * 3] = x1; positions[(base + 1) * 3 + 1] = y1; positions[(base + 1) * 3 + 2] = z1;
      positions[(base + 2) * 3] = x2; positions[(base + 2) * 3 + 1] = y2; positions[(base + 2) * 3 + 2] = z2;
      uvs[base * 2] = 0.0; uvs[base * 2 + 1] = vCoord;
      uvs[(base + 1) * 2] = 0.28; uvs[(base + 1) * 2 + 1] = vCoord;
      uvs[(base + 2) * 2] = 1.0; uvs[(base + 2) * 2 + 1] = vCoord;
    } else {
      positions[base * 3] = x2; positions[base * 3 + 1] = y2; positions[base * 3 + 2] = z2;
      positions[(base + 1) * 3] = x1; positions[(base + 1) * 3 + 1] = y1; positions[(base + 1) * 3 + 2] = z1;
      positions[(base + 2) * 3] = x0; positions[(base + 2) * 3 + 1] = y0; positions[(base + 2) * 3 + 2] = z0;
      uvs[base * 2] = 1.0; uvs[base * 2 + 1] = vCoord;
      uvs[(base + 1) * 2] = 0.28; uvs[(base + 1) * 2 + 1] = vCoord;
      uvs[(base + 2) * 2] = 0.0; uvs[(base + 2) * 2 + 1] = vCoord;
    }

    if (i < dense.length - 1) {
      const nextBase = (i + 1) * cols;
      for (let c = 0; c < cols - 1; c++) {
        const a = base + c, b = base + c + 1, p = nextBase + c, q = nextBase + c + 1;
        indices.push(a, b, p, b, q, p);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo.toNonIndexed();
}

/** Build feathered dusty-earth & pebble shoulder aprons straddling EVERY road edge (1 merged draw call!). */
function buildRoadVergeStrips(vergeMat) {
  const g = new THREE.Group();
  g.name = 'athens-road-moss-verges';
  const parts = [];

  const vergeRoadIds = [
    'panathenaic_way', 'demosion_sema', 'sacred_way', 'peripatos',
    'street_of_tripods', 'street_of_marble_workers', 'koile_road',
    'north_ring_street', 'east_kydathenaion_street', 'south_kollytos_street', 'west_melite_street',
  ];
  for (const id of vergeRoadIds) {
    const road = ANCIENT_ROADS.find((r) => r.id === id);
    if (!road) continue;
    const pts = id === 'street_of_tripods' ? [[218, 62], ...road.pts.slice(1)] : road.pts;
    const otherRoads = [
      ...ANCIENT_ROADS.filter((r) => r.id !== id && !r.interurban),
      // Exclude Eridanos & Ilissos stream channels so NO road curb ever slices diagonally across riverbanks (W01!)
      { width: ANCIENT_STREAMS.eridanos.width + 2.8, pts: ANCIENT_STREAMS.eridanos.pts },
      { width: ANCIENT_STREAMS.ilissos.width + 2.8, pts: ANCIENT_STREAMS.ilissos.pts },
    ];
    // Split road verges cleanly at crossing road junctions & fused Melite Y-gore (eliminates G03 V-trench!)
    const excludeGore = id === 'street_of_marble_workers' || id === 'west_melite_street';
    const subRuns = splitPolylineExcludingRoads(pts, otherRoads, 1.2, 4.0, excludeGore);
    const isHeroEdge = id === 'street_of_tripods' || id === 'peripatos';
    const isMajor = road.style === 'ceremonial';
    // Start INSIDE the cobblestone margin so dusty Attic earth feathers seamlessly over the road edge!
    const innerOff = isHeroEdge ? road.width * 0.5 - 0.62 : (isMajor ? road.width * 0.5 - 0.35 : road.width * 0.5 - 0.42);
    const vWidth = isHeroEdge ? 2.75 : (isMajor ? 1.85 : 1.55);
    for (const run of subRuns) {
      for (const side of [-1, 1]) {
        parts.push(buildOffsetVergeRibbonGeometry(run, {
          profile: road, innerOffset: innerOff,
          vergeWidth: vWidth,
          side,
          yOffset: 0.098,
          stepM: isHeroEdge ? 3.2 : 5.0,
          tripods: id === 'street_of_tripods',
        }));
      }
    }
  }

  // Also feather the upper Peripatos sacred walkway edges along South Slope!
  const peripatosSacredPts = [
    [-172, 48], [-142, 72], [-104, 83], [-64, 85], [-31, 86],
    [4, 86], [34, 84], [54, 80], [72, 74], [94, 71],
    [118, 72], [138, 76], [162, 78], [192, 74], [218, 62],
  ];
  for (const side of [-1, 1]) {
    parts.push(buildOffsetVergeRibbonGeometry(peripatosSacredPts, {
      innerOffset: 2.05,
      vergeWidth: 2.35,
      side,
      yOffset: 0.095,
      stepM: 3.5,
    }));
  }

  const merged = mergeGeometries(parts, false);
  const mesh = new THREE.Mesh(merged, vergeMat || createRoadVergeMaterial());
  mesh.castShadow = false;
  mesh.userData.castShadow = false;
  mesh.receiveShadow = true;
  mesh.renderOrder = 1;
  g.add(mesh);
  return g;
}

// Work in city coordinates, before the floating origin is applied. Only the
// road, apron and shoulder triangles near these props are needed. The usual
// walking clearance would leave small objects hanging several cm above them.
export function tripodsGround(roads, positions = roads.parent?.getObjectByName('terrain-core-2400m-0')?.geometry.attributes.position) {
  const earth = terrainSurface(positions, heightAt);
  const faces = [];
  const region = new THREE.Box3(new THREE.Vector3(213, -Infinity, -19), new THREE.Vector3(237, Infinity, 63));
  const box = new THREE.Box3(), tri = new THREE.Triangle();
  for (const name of ['road-street_of_tripods', 'athens-road-junction-aprons', 'athens-road-moss-verges']) {
    roads.getObjectByName(name)?.traverse(m => {
      if (!m.isMesh) return;
      const {index, attributes: {position}} = m.geometry;
      const read = (p, i) => p.fromBufferAttribute(position, index ? index.getX(i) : i);
      for (let i = 0; i < (index ?? position).count; i += 3) {
        read(tri.a, i); read(tri.b, i + 1); read(tri.c, i + 2);
        box.makeEmpty().expandByPoint(tri.a).expandByPoint(tri.b).expandByPoint(tri.c);
        if (region.intersectsBox(box)) faces.push(tri.clone());
      }
    });
  }
  const ray = new THREE.Ray(new THREE.Vector3(), new THREE.Vector3(0, -1, 0));
  const hit = new THREE.Vector3();
  return (x, z) => {
    let y = earth(x, z);
    if (!Number.isFinite(y)) y = heightAt(x, z);
    ray.origin.set(x, y + 1, z);
    for (const {a,b,c} of faces) {
      if (ray.intersectTriangle(a, b, c, false, hit)) y = Math.max(y, hit.y);
    }
    return y;
  };
}

/**
 * Scatter organic hand-dressed weathered limestone curb stones & loose cobble edge blocks
 * along Street of the Tripods & Peripatos (strictly gapped clear of all 8 hero enterable doorways!).
 */
function buildTripodsAndPeripatosCurbBlocks(kerbMat) {
  const g = new THREE.Group();
  g.name = 'athens-tripods-loose-curb-blocks';

  // Doorway exclusion zones of our 8 hero enterable buildings on Street of the Tripods
  const heroDoorways = [
    [226.76, 43.30], [230.85, 22.71], [234.07, 1.26], [216.25, 25.29],
    [218.55, 3.82], [236.39, -21.11], [222.13, -19.29], [223.80, 62.61],
    // Also keep East Peripatos stair landing clear
    [217.0, 63.0], [202.0, 72.0],
  ];
  const isNearDoor = (x, z) => {
    for (let i = 0; i < heroDoorways.length; i++) {
      if (Math.hypot(x - heroDoorways[i][0], z - heroDoorways[i][1]) < 4.6) return true;
    }
    // Keep the entire hero Street of the Tripods enterable-building zone (z = -28..54) clear of stray jutting curb blocks (G02!)
    if (x > 214 && x < 242 && z > -28 && z < 54) return true;
    // The diagonal approach crosses the margin of the first choral dedication.
    // Keep the same clear apron as the pedestrian route around the steps.
    if (Math.hypot(x - 220, z - 53.5) < (fantasy ? 4.4 : 2.1)) return true;
    return false;
  };

  const blocks = [];
  const sampleEdgeBlocks = (pts, halfW, stepM, seedBase) => {
    const dense = densifyPolyline(pts, stepM);
    for (let i = 0; i < dense.length - 1; i++) {
      const [x0, z0] = dense[i];
      const [x1, z1] = dense[i + 1];
      const dx = x1 - x0, dz = z1 - z0;
      const len = Math.hypot(dx, dz) || 1;
      const ux = dx / len, uz = dz / len;
      const rx = -uz, rz = ux;
      const yaw = Math.atan2(ux, uz);
      for (const side of [-1, 1]) {
        const h = Math.sin(i * 12.9898 + side * 78.233 + seedBase) * 43758.5453;
        const r1 = h - Math.floor(h);
        const h2 = Math.sin(i * 39.346 + side * 11.135 + seedBase) * 43758.5453;
        const r2 = h2 - Math.floor(h2);
        // Natural ancient gaps (~24% open earth/grass pockets so it never looks like a rigid modern curb!)
        if (r1 < 0.24) continue;
        const mx = (x0 + x1) * 0.5 + rx * (side * (halfW + 0.06 + (r2 - 0.5) * 0.14));
        const mz = (z0 + z1) * 0.5 + rz * (side * (halfW + 0.06 + (r2 - 0.5) * 0.14));
        if (isNearDoor(mx, mz)) continue;
        // Keep foreground bottom-left of `01_tripods_street_eye` clear of stretched curb blocks
        // (we place sculpted fluted column drum & displaced Doric capital fragments there instead!)
        if (mx > 212 && mx < 221 && mz > 55.5 && mz < 64.5) continue;
        const my = heightAt(mx, mz);
        blocks.push({
          x: mx,
          y: my + 0.02 + (r1 - 0.5) * 0.04,
          z: mz,
          rx: (r2 - 0.5) * 0.06,
          ry: yaw + (r1 - 0.5) * 0.09,
          rz: (r1 - 0.5) * 0.05,
          sx: 0.30 + r2 * 0.12,
          sy: 0.30 + r1 * 0.08,
          sz: 0.68 + r1 * 0.42,
        });
      }
    }
  };

  const tripods = ANCIENT_ROADS.find((r) => r.id === 'street_of_tripods');
  if (tripods) {
    // Focus rich hand-laid stone blocks along the entire visible Tripods promenade & beyond
    const tPts = [[218, 62], [225, 55], [245, -85], [165, -215]];
    sampleEdgeBlocks(tPts, tripods.width * 0.5 + 0.10, 1.35, 17.3);
  }
  // Also scatter weathered limestone edge stones along the East Peripatos -> Tripods shoulder
  sampleEdgeBlocks([[162, 78], [192, 74], [218, 62]], 2.65, 1.65, 51.9);

  // Round 43 [01]: Continuous flush line of abutted half-embedded Attic poros cut-stone kerbstones
  // tracing the exact left grass-to-cobble seam in `01_tripods_street_eye` (aligned along the seam tangent,
  // zero domino gaps, <= 6.5cm proud above cobble grade, rooted deep below earth!)
  const kerbStart = [214.20, 62.45];
  const kerbEnd   = [219.48, 55.40];
  const kDx = kerbEnd[0] - kerbStart[0];
  const kDz = kerbEnd[1] - kerbStart[1];
  const kTotalLen = Math.hypot(kDx, kDz);
  const kTangentYaw = Math.atan2(kDx, kDz); // +Z of block runs EXACTLY along the kerb line!
  const nKerbStones = 11;
  const kStep = kTotalLen / nKerbStones;
  for (let ki = 0; ki < nKerbStones; ki++) {
    const t = (ki + 0.5) / nKerbStones;
    const kx = kerbStart[0] + kDx * t;
    const kz = kerbStart[1] + kDz * t;
    const h = Math.sin(ki * 41.7 + 3.1) * 43758.5453;
    const r1 = h - Math.floor(h);
    const h2 = Math.sin(ki * 73.1 + 9.4) * 43758.5453;
    const r2 = h2 - Math.floor(h2);
    const ky = heightAt(kx, kz);
    // Block geometry top sits at y + 0.44 * sy; with sy = 0.22 and yOff = -0.045, top is +5.2cm proud (<= 8cm!)
    blocks.push({
      x: kx + (r1 - 0.5) * 0.025,
      y: ky - 0.048 + (r2 - 0.5) * 0.014,
      z: kz + (r2 - 0.5) * 0.025,
      rx: (r2 - 0.5) * 0.025,
      ry: kTangentYaw + (r1 - 0.5) * 0.035,
      rz: (r1 - 0.5) * 0.025,
      sx: 0.25 + r2 * 0.03,
      sy: 0.22 + r1 * 0.02,
      sz: kStep + 0.04, // Slight overlap/abutment -> continuous flush stone kerb with ZERO domino gaps!
    });
    // Round 44 [01]: Tuck 1-2 tiny weathered poros stone pebbles organically along the curb-to-dirt seam!
    for (let pi = 0; pi < 2; pi++) {
      const ph = Math.sin((ki * 2 + pi) * 91.3 + 5.7) * 43758.5453;
      const pr = ph - Math.floor(ph);
      if (pi === 1 && pr < 0.35) continue;
      const sideOff = (pi === 0 ? -0.22 : 0.20) + (pr - 0.5) * 0.14;
      const px = kx + sideOff;
      const pz = kz + (pr - 0.5) * 0.48;
      const py = heightAt(px, pz);
      blocks.push({
        x: px,
        y: py - 0.012,
        z: pz,
        rx: (pr - 0.5) * 0.22,
        ry: pr * Math.PI * 2,
        rz: (r1 - 0.5) * 0.20,
        sx: 0.07 + pr * 0.06,
        sy: 0.05 + pr * 0.04,
        sz: 0.09 + r2 * 0.07,
      });
    }
  }

  if (!blocks.length) return g;

  // Cut a bevel into a single stone. A second box on top reads as a detached
  // slab when the lower part disappears into the sloping shoulder.
  const blockGeo = new THREE.BoxGeometry(1, 1, 1, 1, 2, 1).toNonIndexed();
  const bp = blockGeo.attributes.position;
  for (let i = 0; i < bp.count; i++) {
    const h = bp.getY(i);
    bp.setXYZ(i, bp.getX(i) * (h > 0 ? .84 : 1), h > 0 ? .44 : h < 0 ? -.68 : .32,
      bp.getZ(i) * (h > 0 ? .92 : 1));
  }
  blockGeo.computeVertexNormals();
  const im = new THREE.InstancedMesh(blockGeo, kerbMat, blocks.length);
  im.name = 'tripods-weathered-curb-blocks';
  im.castShadow = false;
  im.userData.castShadow = false;
  im.receiveShadow = true;

  const dummy = new THREE.Object3D();
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    dummy.position.set(b.x, b.y, b.z);
    // Follow the grade along the long axis. A level buried block otherwise
    // protrudes on its downhill end while disappearing uphill.
    const dx = Math.sin(b.ry) * b.sz * .5, dz = Math.cos(b.ry) * b.sz * .5;
    const rise = heightAt(b.x + dx, b.z + dz) - heightAt(b.x - dx, b.z - dz);
    dummy.rotation.set(b.rx - Math.atan2(rise, b.sz), b.ry, b.rz, 'YXZ');
    dummy.scale.set(b.sx, b.sy, b.sz);
    dummy.updateMatrix();
    im.setMatrixAt(i, dummy.matrix);
  }
  im.instanceMatrix.needsUpdate = true;
  im.computeBoundingBox();
  im.computeBoundingSphere();
  g.add(im);

  // Carved Attic rainwater drainage gutter along Street of the Tripods (seated flush at cobble margin,
  // cleanly gapped past hero enterable buildings & West-side stair corridors so zero slabs jut out in G02!)
  {
    const gutterMat = marbleMaterial({ variant: 'mossyAshlar', tint: 0x766c5c, roughness: 0.92 });
    const gutterRuns = [
      [[240.5, -24.0], [244.5, -62.0], [245.0, -85.0]],
    ];
    for (const gutterPts of gutterRuns) {
      for (const side of [-1, 1]) {
        const gutGeo = buildCurbWallRibbonGeometry(gutterPts, {
          lateralOffset: side * 2.88,
          curbWidth: 0.28,
          heightAbove: 0.19,
          buryDepth: 0.55,
          stepM: 3.5,
          gutterSide: -side,
        });
        const gutM = new THREE.Mesh(gutGeo, gutterMat);
        gutM.name = `tripods-stone-gutter-${side > 0 ? 'E' : 'W'}`;
        gutM.castShadow = false; gutM.userData.castShadow = false; gutM.receiveShadow = true;
        g.add(gutM);
      }
    }
  }
  return g;
}

/** Build raised weathered limestone curbstones & rainwater gutters citywide (cleanly gapped at intersections!). */
function buildRoadCurbs(kerbMat) {
  const g = new THREE.Group();
  g.name = 'athens-stone-road-curbs';
  const parts = [];

  // 1. Raised bevelled limestone curbstones + carved stone rainwater gutters flanking ALL major & neighborhood urban roads!
  //    Cleanly gapped wherever another road crosses so NO curb ever slices across a junction!
  const curbedRoadIds = [
    'panathenaic_way', 'demosion_sema', 'sacred_way', 'peripatos',
    'street_of_marble_workers', 'koile_road', 'west_melite_street',
    'north_ring_street', 'east_kydathenaion_street', 'south_kollytos_street',
    'acharnian_road', 'lyceum_road', 'olympieion_road', 'itonian_road',
  ];
  for (const id of curbedRoadIds) {
    const road = ANCIENT_ROADS.find((r) => r.id === id);
    if (!road) continue;
    const isMajor = road.style === 'ceremonial';
    const isLane = road.style === 'lane';
    const isPeripatos = id === 'peripatos';
    const otherRoads = [
      ...ANCIENT_ROADS.filter((r) => r.id !== id && !r.interurban),
      // Exclude Eridanos & Ilissos stream channels so NO road curb ever slices diagonally across riverbanks (W01!)
      { width: ANCIENT_STREAMS.eridanos.width + 2.8, pts: ANCIENT_STREAMS.eridanos.pts },
      { width: ANCIENT_STREAMS.ilissos.width + 2.8, pts: ANCIENT_STREAMS.ilissos.pts },
    ];
    // For Peripatos, curb the residential South/East/North lower loop (avoid overlapping upper cliff analemmata!)
    const ptsToCurb = isPeripatos ? LOWER_PERIPATOS : road.pts;
    const excludeGore = id === 'street_of_marble_workers' || id === 'west_melite_street';
    // Agora Picture Book 16, p. 8 dates the Way's open stone gutters to
    // Hellenistic and Roman phases. Leave both gravel shoulders exposed
    // through the square, from the northern entry to the southeast exit.
    let sections=[ptsToCurb];
    if(id==='panathenaic_way'){
      const atZ=(i,z)=>{
        const [a,b]=road.pts[i],[c,d]=road.pts[i+1];
        return [a+(c-a)*(z-b)/(d-b),z];
      };
      const north=road.pts.findIndex(([,z])=>z>=-551);
      const south=road.pts.findIndex(([,z])=>z>=-294);
      sections=[[...road.pts.slice(0,north),atZ(north-1,-551)],
        [atZ(south-1,-294),...road.pts.slice(south)]];
    }
    const subRuns = sections.flatMap(section=>splitPolylineExcludingRoads(section, otherRoads, isMajor ? 2.2 : 1.85, isMajor ? 5.0 : 4.2, excludeGore));
    const hw = road.width * 0.5 + (isMajor ? 0.32 : isLane ? 0.20 : 0.24);
    for (const run of subRuns) {
      for (const side of [-1, 1]) {
        parts.push(buildCurbWallRibbonGeometry(run, {
          profile: road, lateralOffset: side * hw,
          curbWidth: isMajor ? 0.62 : isLane ? 0.34 : 0.44,
          heightAbove: isMajor ? 0.18 : isLane ? 0.11 : 0.14,
          buryDepth: 0.68,
          stepM: isMajor ? 5.5 : 4.5,
          gutterSide: isLane || road.northNeck ? 0 : -side,
        }));
      }
    }
  }

  // 2. Weathered stone Agora perimeter curb framing the open Classical Agora square
  //    (segments placed cleanly around west, south, east & north borders without crossing Panathenaic Way!)
  const agoraPerimeterSegments = [
    // West border (in front of Stoa of Zeus, Bouleuterion & Tholos — shifted cleanly east of Agora Great Drain!)
    [[-392, -498], [-395.5, -450], [-397.2, -402], [-397.2, -354], [-394.5, -322]],
    // South border (along Aiakeion, South Stoa I & SE Fountain House)
    [[-392, -315], [-348, -304], [-295, -298], [-258, -295]],
    // East edge of open Agora square (S to N up to Panathenaic SE exit)
    [[-248, -308], [-254, -352], [-268, -400], [-286, -445]],
    // North border (below Stoa Poikile, west & east of Panathenaic entry)
    [[-350, -526], [-318, -518], [-290, -492]],
  ];
  for (const seg of agoraPerimeterSegments) {
    parts.push(buildCurbWallRibbonGeometry(seg, {
      lateralOffset: 0,
      curbWidth: 0.72,
      heightAbove: 0.40,
      buryDepth: 0.70,
      stepM: 6.5,
    }));
  }

  const merged = mergeGeometries(parts, false);
  const mesh = new THREE.Mesh(merged, kerbMat);
  mesh.castShadow = false;
  mesh.userData.castShadow = false;
  mesh.receiveShadow = true;
  g.add(mesh);
  return g;
}

/** Build paved promenade aprons & 406 BCE compacted earth/gravel Agora plaza + Kerameikos dirt tracks. */
function buildAgoraPerimeterPaving(ceremonialMat, kerbMat, earthPlazaMat) {
  const g = new THREE.Group();
  g.name = 'agora-perimeter-paving';
  const earthMat = earthPlazaMat || ceremonialMat;

  // Authentic 406 BCE Classical Agora compacted beaten-earth & gravel floor + worn Kerameikos cart tracks!
  const earthWalkways = [
    // West Agora civic beaten-earth & gravel terrace (in front of Stoa of Zeus, Bouleuterion & Tholos)
    { pts: [[-396, -502], [-402, -450], [-408, -402], [-408, -354], [-402, -318]], width: 11.5 },
    // Open V4 Agora central beaten-earth & gravel market floor bridging Stoa of Zeus -> Altar of Twelve Gods -> Royal Stoa
    { pts: [[-386, -508], [-378, -482], [-370, -456]], width: 22.0 },
    // South Agora compacted earth promenade (along Aiakeion & South Stoa I)
    { pts: [[-396, -312], [-348, -301], [-295, -295], [-254, -292]], width: 9.0 },
    // North Agora compacted earth promenade (below Stoa Poikile)
    { pts: [[-356, -528], [-318, -520], [-286, -494]], width: 8.5 },
    // Kerameikos sweeping worn dirt cart-roads & tomb-plot tracks branching off Demosion Sema & Sacred Way (V9 / 12!)
    { pts: [[-706, -802], [-746, -826], [-784, -854], [-822, -882]], width: 5.8 },
    { pts: [[-742, -748], [-768, -772], [-794, -798], [-820, -822]], width: 4.8 },
    { pts: [[-688, -804], [-654, -818], [-612, -834], [-568, -854]], width: 5.6 },
    { pts: [[-726, -826], [-752, -812], [-776, -800]], width: 3.8 },
  ];
  for (const w of earthWalkways) {
    const geo = buildDrapedRibbonGeometry(w.pts, w.width, 0.072, 4.5);
    const mesh = new THREE.Mesh(geo, earthMat);
    mesh.castShadow = false;
    mesh.userData.castShadow = false;
    mesh.receiveShadow = true;
    g.add(mesh);
  }

  const walkways = [
    // V6 Sanctuary of Dionysus processional flagstone terrace (linking Odeion portico, skene forecourt & Dionysus altar)
    { pts: [[68, 178], [108, 174], [148, 170], [186, 166]], width: 11.5 },
    { pts: [[118, 152], [118, 188], [118, 212]], width: 8.5 },
    // V9 Dipylon & Sacred Gate outer flagstone forecourt aprons bridging the Demosion Sema & Sacred Way!
    { pts: [[-708, -792], [-680, -760], [-652, -732]], width: 14.0 },
    { pts: [[-768, -724], [-740, -695], [-710, -668]], width: 12.0 },
    { pts: [[-755, -710], [-718, -746], [-692, -774]], width: 8.2 },
  ];
  // Terminate the Kerameikos aprons before the open channel and its
  // dressed banks. The two separate passages share no paved crossing.
  const bankRuns=(pts,width)=>pts[0][0]<-700
    ? splitPolylineExcludingRoads(pts,[ANCIENT_STREAMS.eridanos],width*.5+1.25,1)
    : [pts];
  for (const w of walkways)for(const pts of bankRuns(w.pts,w.width)) {
    const geo = buildDrapedRibbonGeometry(pts, w.width, 0.082, 4.5);
    const mesh = new THREE.Mesh(geo, ceremonialMat);
    mesh.castShadow = false;
    mesh.userData.castShadow = false;
    mesh.receiveShadow = true;
    g.add(mesh);
  }

  // Low stepped dressed-stone terrace curbs framing the V6 Sanctuary of Dionysus forecourt & Dipylon outer apron
  if (kerbMat) {
    const terraceCurbs = [
      // V6 Sanctuary of Dionysus south & west retaining terrace border
      [[66, 184], [108, 180], [150, 176], [188, 172]],
      [[68, 156], [68, 182]],
      // V9 Dipylon outer terrace curb along cemetery boundary
      [[-762, -718], [-726, -754], [-698, -782]],
    ];
    const curbParts = terraceCurbs.flatMap(pts=>bankRuns(pts,.68)).map((seg) => buildCurbWallRibbonGeometry(seg, {
      lateralOffset: 0,
      curbWidth: 0.68,
      heightAbove: 0.36,
      buryDepth: 0.72,
      stepM: 5.5,
    }));
    const curbMesh = new THREE.Mesh(mergeGeometries(curbParts, false), kerbMat);
    curbMesh.castShadow = false;
    curbMesh.userData.castShadow = false;
    curbMesh.receiveShadow = true;
    g.add(curbMesh);
  }

  // Kerameikos Plain Mottled Wild-Grass Meadow & Dark Tilled Vineyard Soil Patchwork (breaks up flat beige earth in V9/12!)
  {
    const dirtPbr = getPbrSet('stony_dirt_path');
    const rockPbr = getPbrSet('aerial_ground_rock');

    // 1) Broad mottled Mediterranean olive-meadow, golden dry grass & worn earth patchwork draping outer Kerameikos
    const dromos=ANCIENT_ROADS.find(r=>r.id==='demosion_sema');
    const buildDrapedGroundPatch = (x0, x1, z0, z1, nx, nz, yLift, sinkEdge = 0.22) => {
      const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz);
      geo.rotateX(-Math.PI * 0.5);
      const pos = geo.attributes.position;
      const cx = (x0 + x1) * 0.5, cz = (z0 + z1) * 0.5;
      const hx = (x1 - x0) * 0.5, hz = (z1 - z0) * 0.5;
      for (let i = 0; i < pos.count; i++) {
        const lx = pos.getX(i), lz = pos.getZ(i);
        const wx = cx + lx, wz = cz + lz;
        const ex = Math.max(0, 1.0 - Math.abs(lx) / hx);
        const ez = Math.max(0, 1.0 - Math.abs(lz) / hz);
        const edgeW = Math.min(1.0, Math.min(ex, ez) * 6.0);
        let lift = -sinkEdge * (1.0 - edgeW) + yLift * edgeW;
        // Tuck cleanly below grade inside the walled city & paved gate forecourts (south/east of NW Themistoclean Wall)
        const wallZ = -781.0 - Math.max(0, wx + 678.0) * 0.38;
        if (wz > wallZ - 4.0 && wx > -735.0) lift = -0.45;
        // The old coarse meadow crossed the road at exactly the same
        // height. Lower a strip under the full carriageway and both edges.
        const verge=distToPolyline2D(wx,wz,dromos.pts)-dromos.width*.5;
        if(verge<4.5)lift=Math.min(lift,-.16+.21*Math.max(0,(verge-1.5)/3));
        pos.setXYZ(i, wx, heightAt(wx, wz) + lift, wz);
      }
      geo.computeVertexNormals();
      return geo;
    };

    const meadowMat = new THREE.MeshStandardNodeMaterial({
      roughness: 0.94,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    meadowMat.name = 'kerameikos-mediterranean-meadow-patchwork';
    const wpM = positionWorld;
    const nW_M = normalWorldGeometry;
    // Crisp aerial-readable multi-scale Mediterranean cemetery ground (domain-warped 1.5-6m stony scree & dry scrub -> KILLS P1-3 fuzzy 36m airbrushed ochre/brown splats in S08!)
    const warpX = mx_noise_float(vec3(wpM.x.mul(0.065), float(1.2), wpM.z.mul(0.065))).mul(5.5);
    const warpZ = mx_noise_float(vec3(wpM.x.mul(0.065).add(11.3), float(3.4), wpM.z.mul(0.065).sub(7.1))).mul(5.5);
    const wpW = vec3(wpM.x.add(warpX), wpM.y, wpM.z.add(warpZ));
    const n1 = smoothstep(float(-0.34), float(0.34), mx_noise_float(vec3(wpW.x.mul(0.085), float(0.8), wpW.z.mul(0.085))));
    const n2 = smoothstep(float(-0.34), float(0.34), mx_noise_float(vec3(wpW.x.mul(0.22), float(2.1), wpW.z.mul(0.22))));
    const n3 = smoothstep(float(-0.34), float(0.34), mx_noise_float(vec3(wpM.x.mul(0.52), float(3.9), wpM.z.mul(0.52))));
    const n4 = smoothstep(float(-0.34), float(0.34), mx_noise_float(vec3(wpM.x.mul(1.25), float(7.3), wpM.z.mul(1.25))));
    // Aerial-crisp stochastic gravel & limestone scree scales (0.28/0.34/m survive 150-240m V9 distance cleanly!)
    const dirtS = sampleStochasticPbr(dirtPbr, vec2(wpM.x, wpM.z).mul(0.32), {
      rotate: true, normalStrength: 1.48, sharpness: 5.5, patchScale: 0.96,
    });
    const pebbleS = sampleStochasticPbr(rockPbr, vec2(wpM.x, wpM.z).mul(0.26), {
      rotate: true, normalStrength: 1.42, sharpness: 5.5, patchScale: 0.96,
    });
    // Harmonized dry-Attica stony cemetery earth, crisp fine grass tufts & limestone gravel (ZERO oversized rust-brown or bleached ovals!)
    const grassPatch = smoothstep(0.30, 0.72, n1.mul(0.34).add(n2.mul(0.38)).add(n3.mul(0.28)));
    const lushPatch = smoothstep(0.42, 0.76, n2.mul(0.38).add(n3.mul(0.36)).add(n4.mul(0.26)));
    const screePatch = smoothstep(0.44, 0.78, n2.mul(0.32).add(n3.mul(0.38)).add(n4.mul(0.30)));
    const oliveGrassCol = mix(color(0x46522a), color(0x646b3c), n4).mul(mix(float(0.76), float(1.14), dirtS.ao));
    const goldenStrawCol = mix(color(0x887c54), color(0x9e9066), n3).mul(mix(float(0.74), float(1.16), dirtS.ao));
    const screeCol = pebbleS.diff.mul(vec3(1.06, 1.01, 0.92)).mul(mix(float(0.70), float(1.18), pebbleS.ao));
    const earthCol = mix(dirtS.diff.mul(vec3(0.98, 0.90, 0.76)), screeCol, float(0.48))
      .mul(float(0.72).add(dirtS.ao.mul(0.34)));
    let mCol = mix(earthCol, goldenStrawCol, grassPatch.mul(0.66));
    mCol = mix(mCol, oliveGrassCol, lushPatch.mul(grassPatch).mul(0.70));
    mCol = mix(mCol, screeCol, screePatch.mul(0.58));
    // Crisp sub-metre dry grit & pebble micro-contrast surviving aerial view
    mCol = mCol.mul(float(0.88).add(n4.mul(0.24)));
    meadowMat.colorNode = mCol;
    meadowMat.normalNode = transformNormalByViewMatrix(perturbWorldNormal(nW_M, mix(dirtS.normalDelta, pebbleS.normalDelta, screePatch.mul(0.65)), 1.42), cameraViewMatrix);
    meadowMat.roughnessNode = clamp(dirtS.rough.mul(0.20).add(0.78), 0.86, 0.97);
    meadowMat.aoNode = clamp(float(0.68).add(dirtS.ao.mul(0.32)), 0.50, 1.0);

    const kerMeadow = new THREE.Mesh(buildDrapedGroundPatch(-835, -555, -922, -748, 96, 60, 0.046, 0.24), meadowMat);
    kerMeadow.name = 'kerameikos-outer-meadow-patch';
    // This transparent detail layer overlays continuous Attic terrain.
    // Keep its normal and scree samples local to the cemetery in street mode.
    kerMeadow.userData.streetDetailMaxDist = 460;
    kerMeadow.castShadow = false; kerMeadow.userData.castShadow = false; kerMeadow.receiveShadow = true;
    g.add(kerMeadow);

    // 2) Rich dark tilled loam vineyard soil with softly feathered organic edges (ZERO blurry sine stripes in S08!)
    const loamMat = new THREE.MeshStandardNodeMaterial({
      roughness: 0.95,
      metalness: 0.0,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    loamMat.name = 'kerameikos-tilled-vineyard-loam';
    const wpL = positionWorld;
    const uvL = uv();
    const loamN = smoothstep(float(-0.34), float(0.34), mx_noise_float(vec3(wpL.x.mul(0.18), float(1.3), wpL.z.mul(0.18))));
    const loamClod = smoothstep(float(-0.34), float(0.34), mx_noise_float(vec3(wpL.x.mul(0.85), float(4.1), wpL.z.mul(0.85))));
    const loamPbr = sampleStochasticPbr(dirtPbr, vec2(wpL.x, wpL.z).mul(0.58), {
      rotate: true, normalStrength: 1.38, sharpness: 5.5, patchScale: 0.98,
    });
    const darkLoam = mix(color(0x52402e), color(0x7c654a), loamN.mul(0.58).add(loamClod.mul(0.42)));
    loamMat.colorNode = mix(darkLoam, loamPbr.diff.mul(vec3(0.88, 0.78, 0.64)), float(0.58))
      .mul(float(0.70).add(loamPbr.ao.mul(0.36)));
    const edgeU = uvL.x.min(float(1.0).sub(uvL.x));
    const edgeV = uvL.y.min(float(1.0).sub(uvL.y));
    const edgeFeath = smoothstep(float(0.02), float(0.18), edgeU.min(edgeV).add(loamN.sub(0.5).mul(0.09)));
    loamMat.opacityNode = edgeFeath.mul(0.92);
    loamMat.normalNode = transformNormalByViewMatrix(perturbWorldNormal(normalWorldGeometry, loamPbr.normalDelta, 1.25), cameraViewMatrix);
    loamMat.roughnessNode = float(0.94);

    for (const [vx0, vx1, vz0, vz1, nm] of [
      [-698, -592, -894, -836, 'kerameikos-vineyard-loam-main'],
      [-814, -776, -850, -820, 'kerameikos-vineyard-loam-west'],
    ]) {
      const lm = new THREE.Mesh(buildDrapedGroundPatch(vx0, vx1, vz0, vz1, 10, 8, 0.115, 0.08), loamMat);
      lm.name = nm;
      lm.castShadow = false; lm.userData.castShadow = false; lm.receiveShadow = true;
      g.add(lm);
    }
  }
  return g;
}

/**
 * Build a solid, terrain-grounded, strictly ergonomic Classical Greek dressed-limestone stair flight
 * along polyline `pts`:
 * - Guaranteed ergonomic risers strictly in `[0.17, 0.20]m` and treads strictly in `[0.34, 0.42]m`
 *   (grouping moderate hillside slopes into rhythmic ergonomic step flights separated by flush landings!).
 * - Grounded chamfered cheek curbs extending `>= 0.85m` (`> 0.65m`) below lowest cross-slope terrain.
 * - Smooth beveled flush entry & exit landing aprons (`<= 0.04m` edge lip, ZERO air gaps or jutting ends!).
 * - All geometry non-indexed with verified outward normals & meter-scaled UVs (`0` WebGPU warnings).
 */
function buildErgonomicStairFlightGeometry(pts, width = 3.6, opts = {}) {
  const {
    isStreet = false,
    baseYOff = 0.085,
    cheekHeight = isStreet ? 0.085 : 0.22,
    cheekWidth = isStreet ? 0.28 : 0.36,
    cheekBury = 0.85,
    audit = null,
  } = opts;

  if (!pts || pts.length < 2) return null;

  // 1. Dense arc-length resampling (every 0.25m) with cross-slope terrain sampling
  const dense = densifyPolyline(pts, 0.25);
  const nD = dense.length;
  if (nD < 2) return null;

  const stations = [];
  const hw = width * 0.5;
  let totalLen = 0;
  for (let i = 0; i < nD; i++) {
    const [x, z] = dense[i];
    if (i > 0) totalLen += Math.hypot(x - dense[i - 1][0], z - dense[i - 1][1]);
    const prev = dense[Math.max(0, i - 1)];
    const next = dense[Math.min(nD - 1, i + 1)];
    let tx = next[0] - prev[0];
    let tz = next[1] - prev[1];
    const tLen = Math.hypot(tx, tz) || 1;
    tx /= tLen; tz /= tLen;
    const rx = -tz, rz = tx; // right-handed +right = forward × up

    const yC = heightAt(x, z);
    const yL = heightAt(x - rx * (hw + cheekWidth), z - rz * (hw + cheekWidth));
    const yR = heightAt(x + rx * (hw + cheekWidth), z + rz * (hw + cheekWidth));
    const yMinCross = Math.min(yC, yL, yR);
    const yTarget = Math.max(yC, (yL + yR) * 0.5) + baseYOff;
    stations.push({ s: totalLen, x, z, tx, tz, rx, rz, yC, yL, yR, yMinCross, yTarget });
  }
  if (totalLen < 2.2) return null;

  // 2-pass gentle smoothing of interior yTarget to suppress tiny DEM grid jitter while keeping exact flush endpoints
  for (let pass = 0; pass < 2; pass++) {
    const sm = stations.map((st) => st.yTarget);
    for (let i = 1; i < stations.length - 1; i++) {
      sm[i] = stations[i - 1].yTarget * 0.25 + stations[i].yTarget * 0.5 + stations[i + 1].yTarget * 0.25;
    }
    for (let i = 1; i < stations.length - 1; i++) stations[i].yTarget = sm[i];
  }

  const sampleAt = (sQuery) => {
    const sq = Math.max(0, Math.min(totalLen, sQuery));
    let lo = 0, hi = stations.length - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (stations[mid].s <= sq) lo = mid;
      else hi = mid;
    }
    const a = stations[lo], b = stations[hi];
    const span = Math.max(1e-6, b.s - a.s);
    const t = (sq - a.s) / span;
    let tx = a.tx + (b.tx - a.tx) * t;
    let tz = a.tz + (b.tz - a.tz) * t;
    const tl = Math.hypot(tx, tz) || 1;
    tx /= tl; tz /= tl;
    const rx = -tz, rz = tx;
    return {
      s: sq,
      x: a.x + (b.x - a.x) * t,
      z: a.z + (b.z - a.z) * t,
      tx, tz, rx, rz,
      yC: a.yC + (b.yC - a.yC) * t,
      yL: a.yL + (b.yL - a.yL) * t,
      yR: a.yR + (b.yR - a.yR) * t,
      yMinCross: Math.min(a.yMinCross, b.yMinCross),
      yTarget: a.yTarget + (b.yTarget - a.yTarget) * t,
    };
  };

  // Non-indexed mesh accumulator with verified outward winding & meter-scaled UVs
  const pos = [];
  const uvs = [];
  const pushQuad = (a, b, c, d, ua, ub, uc, ud) => {
    pos.push(
      a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2],
      a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2],
    );
    uvs.push(
      ua[0], ua[1], ub[0], ub[1], uc[0], uc[1],
      ua[0], ua[1], uc[0], uc[1], ud[0], ud[1],
    );
  };

  const emitStoneSlab = (s0, s1, yTop0, yTop1, halfW, buryExtra = 0.85, nosingFwd = 0) => {
    const st0 = sampleAt(s0);
    const st1 = sampleAt(s1);
    const yBot = Math.min(st0.yMinCross, st1.yMinCross) - buryExtra;
    const p = (st, lat, py) => [st.x + st.rx * lat, py, st.z + st.rz * lat];

    const L0T = p(st0, -halfW, yTop0), R0T = p(st0, halfW, yTop0);
    const L1T = p(st1, -halfW, yTop1), R1T = p(st1, halfW, yTop1);
    const L0B = p(st0, -halfW, yBot),  R0B = p(st0, halfW, yBot);
    const L1B = p(st1, -halfW, yBot),  R1B = p(st1, halfW, yBot);

    const wM = halfW * 2;
    const lM = Math.max(0.05, s1 - s0);
    const h0 = Math.max(0.1, yTop0 - yBot);
    const h1 = Math.max(0.1, yTop1 - yBot);
    const v0 = s0 * 0.5, v1 = s1 * 0.5;

    // Top (+Y), Start (-fwd), End (+fwd), Left (-right), Right (+right)
    pushQuad(L0T, R0T, R1T, L1T, [0, v0], [wM * 0.5, v0], [wM * 0.5, v1], [0, v1]);
    pushQuad(L0B, R0B, R0T, L0T, [0, 0], [wM * 0.5, 0], [wM * 0.5, h0 * 0.5], [0, h0 * 0.5]);
    pushQuad(R1B, L1B, L1T, R1T, [0, 0], [wM * 0.5, 0], [wM * 0.5, h1 * 0.5], [0, h1 * 0.5]);
    pushQuad(L1B, L0B, L0T, L1T, [v1, 0], [v0, 0], [v0, h0 * 0.5], [v1, h1 * 0.5]);
    pushQuad(R0B, R1B, R1T, R0T, [v0, 0], [v1, 0], [v1, h1 * 0.5], [v0, h0 * 0.5]);

    // Optional subtle dressed stone nosing cap (2.2cm overhang, 5.5cm thick) on step treads
    if (nosingFwd !== 0) {
      const capH = 0.055;
      const n0 = nosingFwd < 0 ? Math.max(0, s0 - 0.022) : s0;
      const n1 = nosingFwd > 0 ? Math.min(totalLen, s1 + 0.022) : s1;
      const stN0 = sampleAt(n0), stN1 = sampleAt(n1);
      const nw = halfW + 0.015;
      const cL0T = p(stN0, -nw, yTop0 + 0.004), cR0T = p(stN0, nw, yTop0 + 0.004);
      const cL1T = p(stN1, -nw, yTop1 + 0.004), cR1T = p(stN1, nw, yTop1 + 0.004);
      const cL0B = p(stN0, -nw, yTop0 - capH),  cR0B = p(stN0, nw, yTop0 - capH);
      const cL1B = p(stN1, -nw, yTop1 - capH),  cR1B = p(stN1, nw, yTop1 - capH);
      if (nosingFwd < 0) {
        pushQuad(cL0B, cR0B, cR0T, cL0T, [0, 0], [wM * 0.5, 0], [wM * 0.5, 0.08], [0, 0.08]);
      } else {
        pushQuad(cR1B, cL1B, cL1T, cR1T, [0, 0], [wM * 0.5, 0], [wM * 0.5, 0.08], [0, 0.08]);
      }
      pushQuad(cL0T, cR0T, cR1T, cL1T, [0, n0 * 0.5], [wM * 0.5, n0 * 0.5], [wM * 0.5, n1 * 0.5], [0, n1 * 0.5]);
    }
    return lM;
  };

  // Profile envelope points `{ s, yTop }` for continuous grounded cheek curbs
  const profile = [];

  // 2. Smooth flush beveled entry apron landing (s = 0 -> entryLen)
  const entryLen = Math.min(1.25, totalLen * 0.15);
  const exitLen = Math.min(1.25, totalLen * 0.15);
  const sMax = totalLen - exitLen;
  const stStart = sampleAt(0);
  const stEntryEnd = sampleAt(entryLen);
  const yStartFlush = stStart.yTarget - 0.025; // sits flush into road ribbon / terrain (ZERO lip!)
  let curY = stEntryEnd.yTarget;
  // Clamp entry apron vertical ramp to <= 0.14m so entry is always silky smooth
  if (Math.abs(curY - yStartFlush) > 0.14) {
    curY = yStartFlush + Math.sign(curY - yStartFlush) * 0.14;
  }
  emitStoneSlab(0, entryLen, yStartFlush, curY, hw, cheekBury, 0);
  profile.push({ s: 0, yTop: yStartFlush }, { s: entryLen, yTop: curY });

  // 3. Step-and-landing ergonomic flight generator (riser strictly in [0.17, 0.20]m, tread strictly in [0.34, 0.42]m!)
  let curS = entryLen;
  let stepsInBurst = 0;
  const maxBurst = isStreet ? 3 : 6;
  let flightSteps = 0;

  while (curS < sMax - 0.34) {
    const remS = sMax - curS;
    const lookS = Math.min(sMax, curS + 0.38);
    const stLook = sampleAt(lookS);
    const delta = stLook.yTarget - curY;
    const farS = Math.min(sMax, curS + Math.min(remS, 2.0));
    const localSlope = Math.abs(sampleAt(farS).yTarget - curY) / Math.max(0.38, farS - curS);

    const forceRestLanding = stepsInBurst >= maxBurst && localSlope < 0.40 && remS >= 1.15;
    const needsStep = !forceRestLanding && Math.abs(delta) >= 0.17;

    if (needsStep) {
      const sign = delta >= 0 ? 1 : -1;
      // Strictly ergonomic riser [0.17, 0.20]m and tread [0.34, 0.42]m!
      const riser = Math.max(0.17, Math.min(0.20, Math.abs(delta) > 0.20 ? 0.195 : Math.abs(delta)));
      let tread = Math.abs(delta) > 0.20 ? 0.35 : 0.38;
      // Cleanly absorb near-end remainder within [0.34, 0.42] to prevent tiny sliver steps
      if (remS < 0.72 && remS >= 0.34) {
        tread = Math.max(0.34, Math.min(0.42, remS));
      }
      const nextS = Math.min(sMax, curS + tread);
      const actualTread = nextS - curS;
      if (actualTread < 0.34) break;
      const newY = curY + sign * riser;

      // Subtle nosing overhangs the exposed riser face (start face when ascending, end face when descending)
      emitStoneSlab(curS, nextS, newY, newY, hw, cheekBury, sign > 0 ? -1 : 1);
      profile.push({ s: curS, yTop: Math.max(curY, newY) }, { s: nextS, yTop: newY });

      if (audit) {
        audit.steps++;
        audit.minRiser = Math.min(audit.minRiser, riser);
        audit.maxRiser = Math.max(audit.maxRiser, riser);
        audit.minTread = Math.min(audit.minTread, actualTread);
        audit.maxTread = Math.max(audit.maxTread, actualTread);
      }
      curY = newY;
      curS = nextS;
      stepsInBurst++;
      flightSteps++;
    } else {
      // Flush dressed-stone resting landing slab until terrain changes by >= 0.17m (max 1.35m per slab)
      let landEnd = Math.min(sMax, curS + 0.44);
      const maxLandS = Math.min(sMax, curS + 1.35);
      while (landEnd < maxLandS) {
        const probeS = Math.min(maxLandS, landEnd + 0.18);
        if (Math.abs(sampleAt(probeS).yTarget - curY) >= 0.175) break;
        landEnd = probeS;
      }
      if (landEnd - curS < 0.10) break;
      // Allow a tiny <= 3.0% drainage pitch on long flat landings so gentle slopes stay flush with earth
      const landDelta = sampleAt(landEnd).yTarget - curY;
      const maxGentle = (landEnd - curS) * 0.03;
      const yLandEnd = curY + Math.max(-maxGentle, Math.min(maxGentle, landDelta));
      emitStoneSlab(curS, landEnd, curY, yLandEnd, hw, cheekBury, 0);
      profile.push({ s: landEnd, yTop: yLandEnd });
      curY = yLandEnd;
      curS = landEnd;
      stepsInBurst = 0;
    }
  }

  // 4. Smooth flush beveled exit landing apron (curS -> totalLen), inserting 1 ergonomic step if needed!
  const stEnd = sampleAt(totalLen);
  const yEndFlush = stEnd.yTarget - 0.025;
  let remExit = totalLen - curS;
  while (Math.abs(yEndFlush - curY) >= 0.17 && remExit >= 0.72) {
    const sign = yEndFlush >= curY ? 1 : -1;
    const riser = Math.max(0.17, Math.min(0.20, Math.abs(yEndFlush - curY)));
    const tread = 0.36;
    const nextS = curS + tread;
    const newY = curY + sign * riser;
    emitStoneSlab(curS, nextS, newY, newY, hw, cheekBury, sign > 0 ? -1 : 1);
    profile.push({ s: curS, yTop: Math.max(curY, newY) }, { s: nextS, yTop: newY });
    if (audit) {
      audit.steps++;
      audit.minRiser = Math.min(audit.minRiser, riser);
      audit.maxRiser = Math.max(audit.maxRiser, riser);
      audit.minTread = Math.min(audit.minTread, tread);
      audit.maxTread = Math.max(audit.maxTread, tread);
    }
    curY = newY;
    curS = nextS;
    remExit = totalLen - curS;
    flightSteps++;
  }
  if (totalLen - curS > 0.08) {
    emitStoneSlab(curS, totalLen, curY, yEndFlush, hw, cheekBury, 0);
    profile.push({ s: totalLen, yTop: yEndFlush });
  }
  if (flightSteps === 0) return null;

  // 5. Continuous Grounded Chamfered Limestone Cheek Curbs on BOTH sides (extending >= -0.85m into terrain!)
  //    Smoothly taper cheekHeight to 0.0m over entry/exit aprons so there are ZERO jutting ends!
  const nCheekSegs = Math.max(6, Math.ceil(totalLen / 1.1));
  const evalProfileTop = (sq) => {
    for (let i = 0; i < profile.length - 1; i++) {
      if (sq >= profile[i].s && sq <= profile[i + 1].s) {
        const span = Math.max(1e-5, profile[i + 1].s - profile[i].s);
        const t = (sq - profile[i].s) / span;
        return profile[i].yTop + (profile[i + 1].yTop - profile[i].yTop) * t;
      }
    }
    return profile[profile.length - 1].yTop;
  };
  const cheekStations = [];
  for (let i = 0; i <= nCheekSegs; i++) {
    const s = (i / nCheekSegs) * totalLen;
    const st = sampleAt(s);
    const taperIn = Math.min(1, s / Math.max(0.6, entryLen));
    const taperOut = Math.min(1, (totalLen - s) / Math.max(0.6, exitLen));
    const endTaper = Math.min(taperIn, taperOut);
    const yStepEnv = evalProfileTop(s);
    const yCheekTop = Math.max(yStepEnv + cheekHeight * endTaper, st.yTarget + 0.02);
    cheekStations.push({ st, yTop: yCheekTop, s });
  }

  for (const side of [-1, 1]) {
    const cCenterLat = side * (hw + cheekWidth * 0.48);
    const cHalfW = cheekWidth * 0.5;
    const bev = Math.min(0.055, cheekWidth * 0.18);
    const latIn = cCenterLat - cHalfW;
    const latInB = latIn + bev;
    const latOutB = cCenterLat + cHalfW - bev;
    const latOut = cCenterLat + cHalfW;

    for (let i = 0; i < cheekStations.length - 1; i++) {
      const a = cheekStations[i], b = cheekStations[i + 1];
      const yBotA = Math.min(a.st.yMinCross, side < 0 ? a.st.yL : a.st.yR) - cheekBury;
      const yBotB = Math.min(b.st.yMinCross, side < 0 ? b.st.yL : b.st.yR) - cheekBury;
      const pt = (cs, lat, py) => [cs.st.x + cs.st.rx * lat, py, cs.st.z + cs.st.rz * lat];
      const yShA = a.yTop - 0.05;
      const yShB = b.yTop - 0.05;

      const pA = [
        pt(a, latIn, yBotA), pt(a, latIn, yShA), pt(a, latInB, a.yTop),
        pt(a, latOutB, a.yTop), pt(a, latOut, yShA), pt(a, latOut, yBotA),
      ];
      const pB = [
        pt(b, latIn, yBotB), pt(b, latIn, yShB), pt(b, latInB, b.yTop),
        pt(b, latOutB, b.yTop), pt(b, latOut, yShB), pt(b, latOut, yBotB),
      ];
      const uProf = [0.0, 0.25, 0.35, 0.65, 0.75, 1.0];
      const vA = a.s * 0.5, vB = b.s * 0.5;
      for (let k = 0; k < 5; k++) {
        // Check outward normal along profile from latIn (-right) -> top (+Y) -> latOut (+right):
        // Segment k goes from p[k] -> p[k+1]; (p[k+1]-p[k]) × (+forward) points outward!
        pushQuad(pA[k], pA[k + 1], pB[k + 1], pB[k], [uProf[k], vA], [uProf[k + 1], vA], [uProf[k + 1], vB], [uProf[k], vB]);
      }
      // Cap start & end faces of cheek curb cleanly
      if (i === 0) {
        pushQuad(pA[0], pA[5], pA[4], pA[1], [0, 0], [0.4, 0], [0.4, 0.5], [0, 0.5]);
        pushQuad(pA[1], pA[4], pA[3], pA[2], [0, 0.5], [0.4, 0.5], [0.35, 0.6], [0.05, 0.6]);
      }
      if (i === cheekStations.length - 2) {
        pushQuad(pB[5], pB[0], pB[1], pB[4], [0, 0], [0.4, 0], [0.4, 0.5], [0, 0.5]);
        pushQuad(pB[4], pB[1], pB[2], pB[3], [0, 0.5], [0.4, 0.5], [0.35, 0.6], [0.05, 0.6]);
      }
    }
  }

  if (audit) {
    audit.flights++;
    audit.minCheekBury = Math.min(audit.minCheekBury, cheekBury);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Build continuous, grounded, strictly ergonomic weathered-limestone stair flights (`0.17–0.20m` risers ×
 * `0.34–0.42m` treads, `-0.85m` cheek curbs, smooth flush entry/exit landings) on every sloped city street
 * (Peripatos, Melite, Koile, South Slope, Acropolis approaches), strictly clear of road junctions!
 */
function buildSteepRoadStairs(kerbMat) {
  const g = new THREE.Group();
  g.name = 'athens-steep-road-stairs';
  const flightGeos = [];
  const audit = { flights: 0, steps: 0, minRiser: 99, maxRiser: 0, minTread: 99, maxTread: 0, minCheekBury: 99 };

  for (const road of ANCIENT_ROADS) {
    if (road.interurban) continue;
    const otherRoads = ANCIENT_ROADS.filter((r) => r.id !== road.id);
    const dense = densifyPolyline(road.pts, 3.2);
    const minSlope = road.style === 'lane' ? 0.145 : 0.165;
    const stairW = Math.min(road.width * 0.86, 6.4);

    // Group contiguous steep, junction-free segments into unbroken multi-point stair runs
    const runs = [];
    let curRun = [];
    const isBlockedPoint = (sx, sz) => {
      // Keep clear of Theatre/Odeion Sanctuary court & Propylaea monumental ramp
      if (sx > 60 && sx < 215 && sz > 110 && sz < 195) return true;
      if (sx > -205 && sx < -158 && sz > -34 && sz < -4) return true;
      for (let r = 0; r < otherRoads.length; r++) {
        if (distToPolyline2D(sx, sz, otherRoads[r].pts) < roadWidthAt(otherRoads[r],sx,sz) * 0.5 + 5.8) return true;
      }
      return false;
    };

    for (let i = 0; i < dense.length - 1; i++) {
      const [x0, z0] = dense[i];
      const [x1, z1] = dense[i + 1];
      const segLen = Math.hypot(x1 - x0, z1 - z0);
      if (segLen < 0.5) continue;
      const mx = (x0 + x1) * 0.5, mz = (z0 + z1) * 0.5;
      const slope = Math.abs(heightAt(x1, z1) - heightAt(x0, z0)) / segLen;
      const valid = slope >= minSlope && !isBlockedPoint(mx, mz) && !isBlockedPoint(x0, z0) && !isBlockedPoint(x1, z1);
      if (valid) {
        if (!curRun.length) curRun.push([x0, z0]);
        curRun.push([x1, z1]);
      } else {
        if (curRun.length >= 2) runs.push(curRun);
        curRun = [];
      }
    }
    if (curRun.length >= 2) runs.push(curRun);

    for (const run of runs) {
      const width = road.northNeck ? Math.min(...run.map(([x,z])=>roadWidthAt(road,x,z)*.86)) : stairW;
      const geo = buildErgonomicStairFlightGeometry(run, width, {
        isStreet: true,
        baseYOff: 0.085,
        cheekHeight: 0.085, // low flush street cheek curb so walking laterally onto side house stairs is <= 0.18m!
        cheekWidth: 0.28,
        cheekBury: 0.85,
        audit,
      });
      if (geo) flightGeos.push(geo);
    }
  }

  g.userData.stairAudit = audit;
  if (!flightGeos.length) return g;

  const merged = flightGeos.length === 1 ? flightGeos[0] : mergeGeometries(flightGeos, false);
  const mesh = new THREE.Mesh(merged, kerbMat);
  mesh.name = 'athens-steep-road-stairs-mesh';
  mesh.castShadow = false;
  mesh.userData.castShadow = false;
  mesh.userData.walkable = true;
  mesh.receiveShadow = true;
  g.add(mesh);
  return g;
}

// Keep each continuous channel wall intact. Group the loose stones by
// distance along the watercourse, so the two rivers on opposite sides of
// the city don't share a single frustum test. Positions stay in world metres.
export function streamBankSections() {
  const sections = [];
  let parts = [];
  function finishSection() {
    if (!parts.length) return;
    const geometry = mergeGeometries(parts, false);
    geometry.computeBoundingSphere();
    sections.push(geometry);
    parts = [];
  }
  const crossingRoads = ANCIENT_ROADS.filter((r) => !r.interurban);

  // The Sacred Way spans both banks. Carry the masonry and water through
  // the opening on the same grid so the two ribbons turn together.
  const eridanos = ANCIENT_STREAMS.eridanos;
  // Only the first segment of the collector street has a deck. Preserve
  // the existing gap where it crosses the river again in the east.
  const bankCuts=crossingRoads.filter(r=>r.id!==SACRED_WAY_CROSSING.road)
    .map(r=>r.id===RING_CROSSING.road?{...r,pts:r.pts.slice(1)}:r);
  const eriRuns=splitPolylineExcludingRoads(eridanos.pts,bankCuts,-1.2,2.0);
  // The channel surface follows the highest bed sample. Keep the lower
  // bank above that same surface on the sloping approach to the gate.
  const eridanosCrest=(x,z,rx,rz)=>x<-465&&x>-715?
    channelLevel(x,z,rx,rz,eridanos.width*.5-.02,.36)+.15:-Infinity;
  for (const run of eriRuns) {
    for (const side of [-1, 1]) {
      parts.push(buildCurbWallRibbonGeometry(run, {
        lateralOffset: side * (eridanos.width * 0.5 + 0.42),
        minCrest: eridanosCrest,
        curbWidth: 0.96,
        heightAbove: 0.82,
        buryDepth: 2.20,
        stepM: 2.4,
      }));
    }
    finishSection();
  }

  const boulderPlaced = [];
  const roughenRiverBoulder = (geo, seed) => {
    const pos = geo.attributes.position;
    for (let vi = 0; vi < pos.count; vi++) {
      const vx = pos.getX(vi), vy = pos.getY(vi), vz = pos.getZ(vi);
      // Smooth water-worn displacement (<= 0.14 so zero self-intersecting dark polygon folds on W07 river boulders!)
      const disp = 1.0 + 0.13 * Math.sin(vx * 6.1 + seed) * Math.cos(vz * 5.7 - seed * 0.7) + 0.08 * Math.sin(vy * 7.5 + vx * 4.4 + seed * 1.3);
      pos.setXYZ(vi, vx * disp, vy * disp, vz * disp);
    }
    geo.computeVertexNormals();
    return geo;
  };

  // Organic angular mossy river-stone clusters tucked strictly along Eridanos embankment corners (ZERO smooth mid-stream potatoes!)
  const boulderPts = densifyPolyline(eridanos.pts, 6.2);
  for (let i = 0; i < boulderPts.length - 1; i++) {
    if (i % 32 === 0) finishSection();
    const [bx, bz] = boulderPts[i];
    if (bx < -760 || bx > -250) continue;
    let onRoad = false;
    for (let r = 0; r < crossingRoads.length; r++) {
      if (distToPolyline2D(bx, bz, crossingRoads[r].pts) < crossingRoads[r].width * 0.5 + 2.4) {
        onRoad = true;
        break;
      }
    }
    if (onRoad) continue;
    const [nx0, nz0] = boulderPts[i + 1];
    const len = Math.hypot(nx0 - bx, nz0 - bz) || 1;
    const rx = -(nz0 - bz) / len, rz = (nx0 - bx) / len;
    const tx = (nx0 - bx) / len, tz = (nz0 - bz) / len;
    const h = Math.sin(i * 27.3 + bx * 0.19) * 43758.5453;
    const r1 = h - Math.floor(h);
    const h2 = Math.sin(i * 53.7 + bz * 0.23) * 43758.5453;
    const r2 = h2 - Math.floor(h2);
    if (r1 < 0.52) continue;
    const side = (r2 > 0.5 ? 1 : -1);
    const nRocks = r1 > 0.78 ? 3 : 2;
    for (let c = 0; c < nRocks; c++) {
      const ch = Math.sin(i * 19.1 + c * 41.7) * 43758.5453;
      const rc = ch - Math.floor(ch);
      // Hug right against the wet inner stone masonry wall (`eridanos.width * 0.5 - 0.14..0.38`)
      const off = eridanos.width * 0.5 - 0.12 - rc * 0.28;
      const along = (c - 1) * 0.65 + (rc - 0.5) * 0.45;
      const px = bx + rx * side * off + tx * along;
      const pz = bz + rz * side * off + tz * along;
      const py = heightAt(px, pz) + 0.08;
      const rad = (c === 0 ? 0.34 : 0.16 + rc * 0.14);
      const bRaw = new THREE.IcosahedronGeometry(rad, 1);
      const bGeo = roughenRiverBoulder(bRaw.index ? bRaw.toNonIndexed() : bRaw, i * 3.7 + c * 11.3);
      bGeo.scale(1.08 + rc * 0.42, 0.46 + r1 * 0.26, 0.84 + r2 * 0.38);
      bGeo.rotateY((r1 + c * 0.43) * Math.PI * 2);
      bGeo.rotateX((rc - 0.5) * 0.35);
      bGeo.translate(px, py, pz);
      parts.push(bGeo);
      boulderPlaced.push({ x: px, z: pz, r: rad * 1.4 });
    }
  }

  // Pastoral Ilissos River (W07): varied angular limestone rock clusters & river cobbles along BOTH banks (ZERO smooth oval pancakes!)
  const ilissos = ANCIENT_STREAMS.ilissos;
  const iliPts = densifyPolyline(ilissos.pts, 4.8);
  for (let i = 0; i < iliPts.length - 1; i++) {
    if (i % 40 === 0) finishSection();
    const [bx, bz] = iliPts[i];
    let onRoad = false;
    for (let r = 0; r < crossingRoads.length; r++) {
      if (distToPolyline2D(bx, bz, crossingRoads[r].pts) < crossingRoads[r].width * 0.5 + 2.0) {
        onRoad = true;
        break;
      }
    }
    if (onRoad) continue;
    const [nx0, nz0] = iliPts[i + 1];
    const len = Math.hypot(nx0 - bx, nz0 - bz) || 1;
    const rx = -(nz0 - bz) / len, rz = (nx0 - bx) / len;
    const tx = (nx0 - bx) / len, tz = (nz0 - bz) / len;
    for (const side of [-1, 1]) {
      const h1 = Math.sin(i * 31.1 + side * 17.3 + bx * 0.13) * 43758.5453;
      const r1 = h1 - Math.floor(h1);
      const h2 = Math.sin(i * 61.7 + side * 9.1 + bz * 0.19) * 43758.5453;
      const r2 = h2 - Math.floor(h2);
      if (r1 < 0.48) continue;
      const nCluster = r1 > 0.74 ? 4 : 2;
      for (let c = 0; c < nCluster; c++) {
        const ch = Math.sin(i * 43.3 + c * 29.7 + side * 11.1) * 43758.5453;
        const rc = ch - Math.floor(ch);
        const off = ilissos.width * 0.5 - 0.10 + (rc - 0.25) * 1.10;
        const alongOff = (c - 1.2) * 0.85 + (r2 - 0.5) * 0.9;
        let px = bx + rx * side * off + tx * alongOff;
        let pz = bz + rz * side * off + tz * alongOff;
        const rad = c === 0 ? (0.40 + r1 * 0.22) : (0.16 + rc * 0.18);
        // Carry the cluster downstream of the stone seat. Its offset
        // from the water and the spacing between stones stay unchanged.
        if (agraiAbutment(px,pz,rad*1.4)) {
          px += 3.65*tx;
          pz += 3.65*tz;
        }
        const py = heightAt(px, pz) + 0.01;
        // Smooth water-worn natural river cobbles: displace & compute smooth vertex normals WHILE INDEXED, then toNonIndexed!
        const bRaw = new THREE.IcosahedronGeometry(rad, 2);
        roughenRiverBoulder(bRaw, i * 5.1 + c * 17.3 + side * 2.9);
        const bGeo = bRaw.index ? bRaw.toNonIndexed() : bRaw;
        bGeo.scale(1.05 + rc * 0.58, 0.44 + r1 * 0.28, 0.80 + r2 * 0.48);
        bGeo.rotateY((r1 + c * 0.51) * Math.PI * 2);
        bGeo.rotateZ((rc - 0.5) * 0.32);
        bGeo.translate(px, py, pz);
        parts.push(bGeo);
        boulderPlaced.push({ x: px, z: pz, r: rad * 1.4 });
      }
    }
  }

  // Agora Great Drain: solid bevel-capped stone curb walls framing the open Agora masonry drain channel (`inner = ±1.06m`, `outer = ±1.66m`)
  const drain = ANCIENT_STREAMS.greatDrain;
  finishSection();
  for (const side of [-1, 1]) {
    parts.push(buildCurbWallRibbonGeometry(drain.pts, {
      lateralOffset: side * (drain.width * 0.5 + 0.36),
      curbWidth: 0.60,
      heightAbove: 0.62,
      buryDepth: 1.20,
      stepM: 4.5,
    }));
  }

  finishSection();
  return {sections, boulderPlaced};
}

function buildStreamEmbankments() {
  const g = new THREE.Group();
  g.name = 'athens-stream-embankments';
  const mossyBankMat = createMossyBankMaterial();
  const {sections, boulderPlaced} = streamBankSections();
  for (const geometry of sections) {
    const mesh = new THREE.Mesh(geometry, mossyBankMat);
    mesh.castShadow = false;
    mesh.userData.castShadow = false;
    mesh.receiveShadow = true;
    g.add(mesh);
  }
  const crossingRoads = ANCIENT_ROADS.filter((r) => !r.interurban);

  // Lush 3D Mediterranean riparian reeds & sedge clusters hugging the wet banks of Eridanos (W02) & Ilissos (W07 & T04)!
  // Soft backlit MeshLambertNodeMaterial with warm olive-gold sky-fill eliminates black unlit backsides (`P1-3`)!
  const reedMat = new THREE.MeshLambertNodeMaterial({
    reflectivity: 0.0,
    side: THREE.DoubleSide,
  });
  reedMat.name = 'athens-riparian-reeds-tsl';
  const rPos = positionWorld;
  const rV = uv().y;
  const rN = mx_noise_float(rPos.mul(1.8)).mul(0.5).add(0.5);
  const reedCol = mix(color(0x465b2c), mix(color(0x6c8240), color(0xa69c5c), rN), smoothstep(float(0.12), float(0.95), rV));
  reedMat.colorNode = reedCol;
  reedMat.emissiveNode = reedCol.mul(mix(float(0.26), float(0.42), rV));

  // P1-2 FIX (T20): Graceful PARABOLIC fountain-arching 24-blade riparian sedge/Phragmites tuft (drooping outward & downward -> ZERO stiff straight toothpick spikes in T04!)
  const tuftBlades = [];
  for (let b = 0; b < 24; b++) {
    const a = (b / 24) * Math.PI * 2 + ((b * 13) % 7) * 0.16;
    const h = 0.38 + ((b * 37) % 11) * 0.068;
    const droop = 0.42 + ((b * 19) % 7) * 0.095;
    const w = 0.012 + (b % 3) * 0.003;
    const ox = Math.cos(a) * (0.02 + (b % 5) * 0.038);
    const oz = Math.sin(a) * (0.02 + (b % 5) * 0.038);
    const px = -Math.sin(a) * w, pz = Math.cos(a) * w;
    const dx = Math.cos(a), dz = Math.sin(a);
    const p1x = ox + dx * droop * 0.30, p1y = h * 0.56, p1z = oz + dz * droop * 0.30;
    const p2x = ox + dx * droop * 0.84, p2y = h * 0.88, p2z = oz + dz * droop * 0.84;
    const p3x = ox + dx * droop * 1.52, p3y = h * 0.54, p3z = oz + dz * droop * 1.52;
    const bGeo = new THREE.BufferGeometry();
    bGeo.setAttribute('position', new THREE.Float32BufferAttribute([
      ox - px, 0, oz - pz,
      ox + px, 0, oz + pz,
      p1x + px * 0.78, p1y, p1z + pz * 0.78,
      ox - px, 0, oz - pz,
      p1x + px * 0.78, p1y, p1z + pz * 0.78,
      p1x - px * 0.78, p1y, p1z - pz * 0.78,

      p1x - px * 0.78, p1y, p1z - pz * 0.78,
      p1x + px * 0.78, p1y, p1z + pz * 0.78,
      p2x + px * 0.45, p2y, p2z + pz * 0.45,
      p1x - px * 0.78, p1y, p1z - pz * 0.78,
      p2x + px * 0.45, p2y, p2z + pz * 0.45,
      p2x - px * 0.45, p2y, p2z - pz * 0.45,

      p2x - px * 0.45, p2y, p2z - pz * 0.45,
      p2x + px * 0.45, p2y, p2z + pz * 0.45,
      p3x, p3y, p3z,
    ], 3));
    bGeo.setAttribute('uv', new THREE.Float32BufferAttribute([
      0, 0, 1, 0, 1, 0.44,
      0, 0, 1, 0.44, 0, 0.44,
      0, 0.44, 1, 0.44, 1, 0.80,
      0, 0.44, 1, 0.80, 0, 0.80,
      0, 0.80, 1, 0.80, 0.5, 1.0,
    ], 2));
    bGeo.computeVertexNormals();
    tuftBlades.push(bGeo);
  }
  const reedTuftGeo = mergeGeometries(tuftBlades, false);
  const reedSpots = [];
  for (const sKey of ['eridanos', 'ilissos']) {
    const st = ANCIENT_STREAMS[sKey];
    const sPts = densifyPolyline(st.pts, sKey === 'ilissos' ? 3.2 : 4.2);
    for (let i = 0; i < sPts.length - 1; i++) {
      const [bx, bz] = sPts[i];
      if (sKey === 'eridanos' && (bx < -790 || bx > -320)) continue;
      let onRoad = false;
      for (let r = 0; r < crossingRoads.length; r++) {
        if (distToPolyline2D(bx, bz, crossingRoads[r].pts) < crossingRoads[r].width * 0.5 + 2.4) {
          onRoad = true;
          break;
        }
      }
      if (onRoad) continue;
      const [nx0, nz0] = sPts[i + 1];
      const len = Math.hypot(nx0 - bx, nz0 - bz) || 1;
      const rx = -(nz0 - bz) / len, rz = (nx0 - bx) / len;
      const tx = (nx0 - bx) / len, tz = (nz0 - bz) / len;
      for (const side of [-1, 1]) {
        const h1 = Math.sin(i * 41.7 + side * 23.1 + bx * 0.17) * 43758.5453;
        const r1 = h1 - Math.floor(h1);
        const h2 = Math.sin(i * 73.3 + side * 13.7 + bz * 0.21) * 43758.5453;
        const r2 = h2 - Math.floor(h2);
        // Riparian reeds strictly in damp shoreline pockets along pastoral Ilissos (`+0.44..1.02m` on wet gravel bank);
        // keep dressed masonry-walled Eridanos curbs clean (no stiff spikes sprouting out of dressed limestone canal walls in W02!)
        if (sKey === 'eridanos') continue;
        // P1-3 FIX (T18): Natural irregular non-uniform clumping along Ilissos shoreline (breaks regular spacing in T04!)
        if (r1 < 0.56) continue;
        const baseOff = st.width * 0.5 + 0.38 + r2 * 0.68;
        const nTufts = r1 > 0.82 ? 5 : (r1 > 0.68 ? 3 : 2);
        const clumpShift = Math.sin(i * 2.7 + side * 1.9) * 1.35;
        for (let tIdx = 0; tIdx < nTufts; tIdx++) {
          const th = Math.sin(i * 29.3 + tIdx * 57.1 + side * 19.7) * 43758.5453;
          const rt = th - Math.floor(th);
          const off = baseOff + (rt - 0.35) * 0.55;
          const along = clumpShift + (tIdx - (nTufts - 1) * 0.5) * 0.42 + (rt - 0.5) * 0.65;
          const px = bx + rx * side * off + tx * along;
          const pz = bz + rz * side * off + tz * along;
          if (agraiAbutment(px,pz,.47)) continue;
          // Strictly exclude boulders so NO reed tuft ever spears through a river stone!
          let hitsBoulder = false;
          for (let bi = 0; bi < boulderPlaced.length; bi++) {
            const b = boulderPlaced[bi];
            const dx = px - b.x, dz = pz - b.z;
            if (dx * dx + dz * dz < (b.r + 0.55) * (b.r + 0.55)) {
              hitsBoulder = true;
              break;
            }
          }
          if (hitsBoulder) continue;
          reedSpots.push({ x: px, y: heightAt(px, pz) - 0.02, z: pz, ry: (r1 + rt * 0.6) * Math.PI * 2, sc: 0.48 + rt * 0.92 });
        }
      }
    }
  }
  if (reedSpots.length) {
    const reedIM = new THREE.InstancedMesh(reedTuftGeo, reedMat, reedSpots.length);
    reedIM.name = 'athens-riparian-reeds';
    reedIM.castShadow = false;
    reedIM.userData.castShadow = false;
    reedIM.receiveShadow = true;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < reedSpots.length; i++) {
      const sp = reedSpots[i];
      dummy.position.set(sp.x, sp.y, sp.z);
      dummy.rotation.set(0, sp.ry, 0);
      dummy.scale.set(sp.sc, sp.sc * (0.85 + (i % 3) * 0.15), sp.sc);
      dummy.updateMatrix();
      reedIM.setMatrixAt(i, dummy.matrix);
    }
    reedIM.instanceMatrix.needsUpdate = true;
    filterStaticInstances(reedIM,.55);
    g.add(reedIM);
  }
  return g;
}

/** Build a genuinely fluted Classical marble column shaft (real concave flutes + entasis!) */
function buildFlutedShaftGeo(rBot, rTop, height, nFlutes = 12) {
  const segs = nFlutes * 2;
  const rows = 5;
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let j = 0; j <= rows; j++) {
    const t = j / rows;
    const y = t * height;
    // Gentle classical entasis swell around 1/3 height
    const entasis = Math.sin(t * Math.PI) * 0.012;
    const rBase = rBot + (rTop - rBot) * t + entasis;
    for (let i = 0; i <= segs; i++) {
      const ang = (i / segs) * Math.PI * 2;
      const isFlute = i % 2 === 1;
      const r = isFlute ? rBase * 0.86 : rBase;
      positions.push(Math.cos(ang) * r, y, Math.sin(ang) * r);
      uvs.push(i / segs, t);
    }
  }
  const stride = segs + 1;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < segs; i++) {
      const a = j * stride + i;
      const b = a + 1;
      const c = (j + 1) * stride + i;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo.toNonIndexed();
}

// Bronze cauldron with three bowed legs and ring handles.
function appendSculptedBronzeTripod(bronzeParts, goldParts, x, yBase, z, sc = 1.0, detail = false) {
  const addB = (geo) => bronzeParts.push((geo.index ? geo.toNonIndexed() : geo));
  const addG = (geo) => goldParts.push((geo.index ? geo.toNonIndexed() : geo));

  // 1. Central carved bronze floral support pedestal / omphalos rod rising under cauldron belly
  const centerPts = [
    new THREE.Vector2(0.00, 0.00),
    new THREE.Vector2(0.18, 0.00),
    new THREE.Vector2(0.15, 0.08),
    new THREE.Vector2(0.09, 0.16),
    new THREE.Vector2(0.06, 0.56),
    new THREE.Vector2(0.11, 0.70),
    new THREE.Vector2(0.07, 0.84),
    new THREE.Vector2(0.16, 0.96),
    new THREE.Vector2(0.00, 1.00),
  ].map((p) => new THREE.Vector2(p.x * sc, p.y * sc));
  addB(new THREE.LatheGeometry(centerPts, 14).translate(x, yBase, z));

  // 2. Three curved S-profile bronze lion-paw tripod legs + clawed feet + horizontal stretcher ring
  const legRingR = 0.44 * sc;
  addB(new THREE.TorusGeometry(0.36 * sc, 0.026 * sc, 7, 18).rotateX(Math.PI * 0.5).translate(x, yBase + 0.48 * sc, z));
  addB(new THREE.TorusGeometry(0.45 * sc, 0.028 * sc, 7, 18).rotateX(Math.PI * 0.5).translate(x, yBase + 0.94 * sc, z));

  for (let a = 0; a < 3; a++) {
    const ang = (a / 3) * Math.PI * 2 + 0.35;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    // Sculpted lion-paw bronze foot & pad
    const foot = new THREE.BoxGeometry(0.16 * sc, 0.09 * sc, 0.24 * sc);
    foot.rotateY(-ang + Math.PI * 0.5);
    foot.translate(x + ca * (legRingR + 0.04 * sc), yBase + 0.045 * sc, z + sa * (legRingR + 0.04 * sc));
    addB(foot);
    const pawKnuckle = new THREE.SphereGeometry(0.075 * sc, 8, 6).scale(1.15, 0.65, 1.35);
    pawKnuckle.rotateY(-ang + Math.PI * 0.5);
    pawKnuckle.translate(x + ca * (legRingR + 0.09 * sc), yBase + 0.06 * sc, z + sa * (legRingR + 0.09 * sc));
    addG(pawKnuckle);

    addB(tripodLeg(detail).scale(sc,sc,sc).rotateY(-ang).translate(x,yBase,z));

    // Diagonal bronze cross-brace from leg knee to central omphalos stem
    const brace = new THREE.CylinderGeometry(0.022 * sc, 0.022 * sc, 0.44 * sc, 6);
    const bp0 = new THREE.Vector3(ca * 0.08 * sc, 0.64 * sc, sa * 0.08 * sc);
    const bp1 = new THREE.Vector3(ca * (legRingR - 0.05 * sc), 0.46 * sc, sa * (legRingR - 0.05 * sc));
    const bdv = new THREE.Vector3().subVectors(bp1, bp0);
    brace.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), bdv.clone().normalize()));
    brace.translate(x + (bp0.x + bp1.x) * 0.5, yBase + (bp0.y + bp1.y) * 0.5, z + (bp0.z + bp1.z) * 0.5);
    addB(brace);

    // Ornate upright Classical ring handle (`ous`) crowning each leg at cauldron rim!
    const hR = 0.58 * sc;
    const hY = yBase + 1.696 * sc;
    const ring = new THREE.TorusGeometry(0.16 * sc, 0.024 * sc, detail?10:7, detail?36:16);
    ring.rotateY(-ang + Math.PI * 0.5);
    ring.translate(x + ca * hR, hY, z + sa * hR);
    addG(ring);
    // Sculpted palmette/scroll attachment boss below ring handle
    const boss = new THREE.SphereGeometry(0.065 * sc, 8, 6).scale(1.0, 1.25, 0.65);
    boss.rotateY(-ang + Math.PI * 0.5);
    boss.translate(x + ca * hR, yBase + 1.465 * sc, z + sa * hR);
    addG(boss);
  }

  addB(tripodBowl(detail).scale(sc,sc,sc).translate(x,yBase,z));
  // The two narrow bands seat into the turned lip and shoulder.
  for(const [r,h,t] of [[.606,1.504,.016],[.572,1.395,.012]]){
    addG(new THREE.TorusGeometry(r*sc,t*sc,6,detail?72:24)
      .rotateX(Math.PI*.5).translate(x,yBase+h*sc,z));
  }
}

/**
 * Append a museum-grade Lysikrates-style Choregic Shrine monument:
 *   - 3-tier stepped Pentelic crepidoma rooted deep into sloped street earth
 *   - Moulded orthostate square podium with corner pilasters, dentils, overhanging cornice & bronze plaque
 *   - Circular tholos drum ringed by 6 fluted engaged Corinthian/Doric marble half-columns with sculpted capitals
 *   - Carved 3-fascia circular architrave, frieze, 24 dentils & overhanging cornice with antefixes
 *   - Imbricated conical marble roof with 12 radial sculpted scroll ribs + ornate floral acanthus finial
 *   - Gadrooned bronze victory tripod cauldron on 3 curved lion-paw legs with upright ring handles!
 */
function appendLysikratesChoregicShrine(marbleParts, trimParts, bronzeParts, goldParts, x, y, z, yaw = 0, extraDrop = 0) {
  const pushM = (geo) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    marbleParts.push(g);
  };
  const pushT = (geo) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    trimParts.push(g);
  };
  const pushB = (geo) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    bronzeParts.push(g);
  };

  // 1. Deep foundation skirt rooted below ALL 4 sloped street corners + 3-tier stepped crepidoma (ZERO hovering edges!)
  const fH = 1.65 + Math.max(0.65, extraDrop);
  pushT(new THREE.BoxGeometry(3.36, fH, 3.36).translate(0, 0.12 - fH * 0.5, 0));
  pushM(new THREE.BoxGeometry(3.00, 0.20, 3.00).translate(0, 0.14, 0));
  pushM(new THREE.BoxGeometry(2.72, 0.18, 2.72).translate(0, 0.33, 0));
  pushM(new THREE.BoxGeometry(2.44, 0.14, 2.44).translate(0, 0.49, 0));

  // 2. Moulded Orthostate Square Podium with Corner Pilasters, Dentils & Cornice Cap (y = 0.56 .. 2.16)
  pushM(new THREE.BoxGeometry(2.32, 0.12, 2.32).translate(0, 0.62, 0)); // base moulding
  pushM(new THREE.BoxGeometry(2.12, 1.24, 2.12).translate(0, 1.30, 0)); // main orthostate core
  // Recessed corner pilasters + subtle mid-podium drafted horizontal joint trim
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      pushT(new THREE.BoxGeometry(0.24, 1.26, 0.24).translate(sx * 0.97, 1.30, sz * 0.97));
    }
  }
  pushT(new THREE.BoxGeometry(2.22, 0.08, 2.22).translate(0, 0.88, 0)); // orthostate dado cap
  // Podium architrave, crisp dentil row on all 4 faces, and bold overhanging geison cornice
  pushM(new THREE.BoxGeometry(2.24, 0.11, 2.24).translate(0, 1.96, 0));
  for (let side = 0; side < 4; side++) {
    const a = side * Math.PI * 0.5;
    for (let d = -3; d <= 3; d++) {
      const dg = new THREE.BoxGeometry(0.14, 0.09, 0.14).translate(d * 0.29, 2.05, 1.14);
      dg.rotateY(a);
      pushT(dg);
    }
  }
  pushM(new THREE.BoxGeometry(2.48, 0.15, 2.48).translate(0, 2.15, 0)); // projecting cornice cap
  pushT(new THREE.BoxGeometry(2.22, 0.11, 2.22).translate(0, 2.28, 0)); // circular drum transition plinth

  // Carved marble-framed dedicatory choregic inscription tablets with warm gilded lettering trim (replaces pitch-black G02 plaque!)
  for (const fz of [-1, 1]) {
    pushT(new THREE.BoxGeometry(1.06, 0.50, 0.06).translate(0, 1.38, fz * 1.07));
    pushM(new THREE.BoxGeometry(0.92, 0.36, 0.08).translate(0, 1.38, fz * 1.08));
    const gTrim = new THREE.BoxGeometry(0.84, 0.05, 0.04).translate(0, 1.48, fz * 1.115);
    const gTrim2 = new THREE.BoxGeometry(0.74, 0.04, 0.04).translate(0, 1.36, fz * 1.115);
    const gTrim3 = new THREE.BoxGeometry(0.62, 0.04, 0.04).translate(0, 1.26, fz * 1.115);
    for (const gt of [gTrim, gTrim2, gTrim3]) {
      const gn = gt.toNonIndexed();
      if (yaw) gn.rotateY(yaw);
      gn.translate(x, y, z);
      goldParts.push(gn);
    }
  }

  // 3. Circular Tholos Drum with 6 Fluted Engaged Corinthian Marble Half-Columns (y = 2.34 .. 4.30)
  const styloPts = [
    new THREE.Vector2(0.0, 2.32),
    new THREE.Vector2(1.06, 2.32),
    new THREE.Vector2(1.06, 2.44),
    new THREE.Vector2(1.00, 2.48),
    new THREE.Vector2(0.96, 2.54),
    new THREE.Vector2(0.0, 2.54),
  ];
  pushM(new THREE.LatheGeometry(styloPts, 24));

  // Smooth circular marble cella wall recessed behind the 6 engaged columns
  pushT(new THREE.CylinderGeometry(0.84, 0.86, 1.76, 24).translate(0, 3.42, 0));
  // Sculpted bronze & gilded-laurel victory shield medallions (`aspides` / `phialai`) tucked between the 6 columns!
  const pushG = (geo) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    goldParts.push(g);
  };
  for (let c = 0; c < 6; c++) {
    const midA = ((c + 0.5) / 6) * Math.PI * 2;
    const mx = Math.cos(midA) * 0.855;
    const mz = Math.sin(midA) * 0.855;
    // Slightly dished bronze shield backing disc
    const disc = new THREE.CylinderGeometry(0.18, 0.19, 0.035, 16);
    disc.rotateX(Math.PI * 0.5);
    disc.rotateY(-midA + Math.PI * 0.5);
    disc.translate(mx, 3.84, mz);
    pushB(disc);
    // Raised gilded laurel wreath rim ring
    const rim = new THREE.TorusGeometry(0.17, 0.022, 6, 16);
    rim.rotateY(-midA + Math.PI * 0.5);
    rim.translate(Math.cos(midA) * 0.872, 3.84, Math.sin(midA) * 0.872);
    pushG(rim);
    // Central gilded shield omphalos boss
    const boss = new THREE.SphereGeometry(0.055, 8, 6).scale(1.0, 1.0, 0.55);
    boss.rotateY(-midA + Math.PI * 0.5);
    boss.translate(Math.cos(midA) * 0.880, 3.84, Math.sin(midA) * 0.880);
    pushG(boss);
  }

  // 6 Fluted Engaged Corinthian Columns (Attic base + 12-flute entasis shaft + acanthus bell capital + abacus!)
  const basePts = [
    new THREE.Vector2(0.0, 0.00),
    new THREE.Vector2(0.19, 0.00),
    new THREE.Vector2(0.19, 0.045),
    new THREE.Vector2(0.175, 0.075),
    new THREE.Vector2(0.145, 0.11),
    new THREE.Vector2(0.165, 0.14),
    new THREE.Vector2(0.142, 0.165),
  ];
  const capPts = [
    new THREE.Vector2(0.122, 0.00),
    new THREE.Vector2(0.142, 0.03),
    new THREE.Vector2(0.132, 0.08),
    new THREE.Vector2(0.168, 0.18),
    new THREE.Vector2(0.205, 0.25),
    new THREE.Vector2(0.180, 0.27),
  ];
  for (let c = 0; c < 6; c++) {
    const ang = (c / 6) * Math.PI * 2;
    const cx = Math.cos(ang) * 0.86;
    const cz = Math.sin(ang) * 0.86;

    const bPlinth = new THREE.BoxGeometry(0.36, 0.06, 0.36);
    bPlinth.rotateY(-ang);
    bPlinth.translate(cx, 2.56, cz);
    pushM(bPlinth);
    pushM(new THREE.LatheGeometry(basePts, 12).translate(cx, 2.58, cz));

    // Real 12-fluted marble shaft with entasis
    pushM(buildFlutedShaftGeo(0.142, 0.122, 1.32, 12).translate(cx, 2.74, cz));

    // Corinthian kalathos bell + 6 outward-curling acanthus leaf volutes + abacus
    pushM(new THREE.LatheGeometry(capPts, 12).translate(cx, 4.05, cz));
    for (let lf = 0; lf < 6; lf++) {
      const la = ang + (lf / 6) * Math.PI * 2;
      const leaf = new THREE.ConeGeometry(0.050, 0.15, 5);
      leaf.rotateZ(0.42);
      leaf.rotateY(-la);
      leaf.translate(cx + Math.cos(la) * 0.142, 4.19, cz + Math.sin(la) * 0.142);
      pushT(leaf);
    }
    const abacus = new THREE.BoxGeometry(0.38, 0.07, 0.38);
    abacus.rotateY(-ang);
    abacus.translate(cx, 4.34, cz);
    pushM(abacus);
  }

  // 4. Carved Circular Entablature — 3-Fascia Architrave, Sculpted Frieze, 24 Dentils & Overhanging Geison (y = 4.37 .. 4.94)
  const entabPts = [
    new THREE.Vector2(0.00, 4.37),
    new THREE.Vector2(0.95, 4.37),
    new THREE.Vector2(0.95, 4.46),
    new THREE.Vector2(0.99, 4.47),
    new THREE.Vector2(0.99, 4.55),
    new THREE.Vector2(1.03, 4.57),
    new THREE.Vector2(0.98, 4.60),
    new THREE.Vector2(0.98, 4.76), // circular sculpted frieze zone
    new THREE.Vector2(1.06, 4.79),
    new THREE.Vector2(1.22, 4.84), // overhanging cornice geison
    new THREE.Vector2(1.22, 4.92),
    new THREE.Vector2(1.16, 4.95),
    new THREE.Vector2(0.00, 4.95),
  ];
  pushM(new THREE.LatheGeometry(entabPts, 28));

  // 24 crisp dentil blocks beneath overhanging circular geison + 12 upright perimeter palmette antefixes
  for (let d = 0; d < 24; d++) {
    const a = (d / 24) * Math.PI * 2;
    const dg = new THREE.BoxGeometry(0.09, 0.09, 0.14);
    dg.rotateY(-a + Math.PI * 0.5);
    dg.translate(Math.cos(a) * 1.07, 4.78, Math.sin(a) * 1.07);
    pushT(dg);
  }
  for (let p = 0; p < 12; p++) {
    const a = (p / 12) * Math.PI * 2;
    const ant = new THREE.ConeGeometry(0.08, 0.17, 5).scale(1.0, 1.0, 0.42);
    ant.rotateY(-a + Math.PI * 0.5);
    ant.translate(Math.cos(a) * 1.15, 5.02, Math.sin(a) * 1.15);
    pushM(ant);
  }

  // 5. Sculpted Flush Imbricated Conical Marble Roof + Graceful Acanthus Calyx Finial (ZERO protruding spikes!)
  //    Stepped leaf-scale imbricated dome-cone hugging the cornice cleanly up to the floral tripod plinth!
  const roofPts = [
    new THREE.Vector2(1.14, 4.95),
    new THREE.Vector2(1.00, 5.03),
    new THREE.Vector2(1.03, 5.06), // imbricated leaf-tile step 1
    new THREE.Vector2(0.84, 5.14),
    new THREE.Vector2(0.87, 5.17), // imbricated leaf-tile step 2
    new THREE.Vector2(0.66, 5.26),
    new THREE.Vector2(0.69, 5.29), // imbricated leaf-tile step 3
    new THREE.Vector2(0.46, 5.38),
    new THREE.Vector2(0.49, 5.41), // imbricated leaf-tile step 4
    new THREE.Vector2(0.28, 5.51),
    new THREE.Vector2(0.24, 5.66), // floral finial stem
    new THREE.Vector2(0.38, 5.74), // sculpted calyx tripod seat
    new THREE.Vector2(0.34, 5.80),
    new THREE.Vector2(0.00, 5.80),
  ];
  pushM(new THREE.LatheGeometry(roofPts, 28));

  // Subtle flush carved calyx lotus leaves hugging the apex stem cleanly (no outward pincushion sticks!)
  for (let f = 0; f < 6; f++) {
    const a = (f / 6) * Math.PI * 2;
    const frond = new THREE.SphereGeometry(0.11, 7, 5).scale(0.85, 1.45, 0.55);
    frond.rotateY(-a + Math.PI * 0.5);
    frond.translate(Math.cos(a) * 0.25, 5.64, Math.sin(a) * 0.25);
    pushT(frond);
  }

  // 6. Gadrooned Lathe-Sculpted Bronze Victory Tripod Cauldron on 3 Curved Lion-Paw Legs with Ring Handles!
  appendSculptedBronzeTripod(bronzeParts, goldParts, x, y + 5.78, z, 0.96);
}

/** Append an articulated classical marble Choregic pedestal (stepped crepidoma, pilasters, dentils, cornice & bronze tripod). */
function appendChoregicPedestal(marbleParts, trimParts, bronzeParts, goldParts, x, y, z, yaw = 0, extraDrop = 0, prize = false) {
  const pushM = (geo) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    marbleParts.push(g);
  };
  const pushT = (geo) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    trimParts.push(g);
  };
  const pushG = (geo) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (yaw) g.rotateY(yaw);
    g.translate(x, y, z);
    goldParts.push(g);
  };

  // Deep foundation plinth rooted deeply below ALL 4 sloped street corners (eliminates G05 downhill overhang!) + 2-step crepidoma
  const fH = 1.75 + Math.max(0.75, extraDrop);
  pushT(new THREE.BoxGeometry(2.30, fH, 2.30).translate(0, 0.12 - fH * 0.5, 0));
  pushM(new THREE.BoxGeometry(1.94, 0.22, 1.94).translate(0, 0.16, 0));
  pushM(new THREE.BoxGeometry(1.70, 0.18, 1.70).translate(0, 0.36, 0));
  // Moulded base + orthostate shaft + corner pilasters + carved marble-framed gilded dedication tablet (ZERO pitch-black plaque!)
  pushM(new THREE.BoxGeometry(1.56, 0.12, 1.56).translate(0, 0.50, 0));
  if (prize) {
    // Separate bedding courses with a shallow reveal. The central slab
    // stays continuous behind the wreath and receives a denser light grid.
    for(const [bottom,top] of [[.55,.805],[.810,2.108],[2.113,2.37]]){
      pushM(new THREE.BoxGeometry(1.40,top-bottom,1.40).translate(0,(bottom+top)/2,0));
    }
    pushT(new THREE.BoxGeometry(1.384,1.48,1.384).translate(0,1.46,0));
  }else pushM(new THREE.BoxGeometry(1.40, 1.82, 1.40).translate(0, 1.46, 0));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      pushT(new THREE.BoxGeometry(0.18, 1.84, 0.18).translate(sx * 0.64, 1.46, sz * 0.64));
    }
  }
  pushT(new THREE.BoxGeometry(0.82, 0.46, 0.06).translate(0, 1.55, 0.71));
  pushM(new THREE.BoxGeometry(0.70, 0.34, 0.08).translate(0, 1.55, 0.72));
  pushG(new THREE.BoxGeometry(0.58, 0.045, 0.04).translate(0, 1.63, 0.755));
  pushG(new THREE.BoxGeometry(0.48, 0.04, 0.04).translate(0, 1.52, 0.755));
  if (prize) {
    const pushB=geometry=>{
      const g=geometry.index ? geometry.toNonIndexed() : geometry;
      bronzeParts.push(g.rotateY(yaw).translate(x,y,z));
    };
    chorusRelief(pushM,pushT,pushB,pushG);
  }
  // Profiled cornice cap + dentils + tripod plinth
  pushM(new THREE.BoxGeometry(1.56, 0.12, 1.56).translate(0, 2.40, 0));
  pushM(new THREE.BoxGeometry(1.76, 0.18, 1.76).translate(0, 2.54, 0));
  pushT(new THREE.BoxGeometry(1.36, 0.12, 1.36).translate(0, 2.68, 0));

  appendSculptedBronzeTripod(bronzeParts, goldParts, x, y + 2.74, z, 0.92, prize);
}

// Keep the main dedication in object space for Blender and the street.
// A fixed deep footing is independent of minor changes to the terrain.
export function prizeParts(){
  const marble=[],trim=[],bronze=[],gilt=[];
  appendChoregicPedestal(marble,trim,bronze,gilt,0,0,0,0,1.8,true);
  return [marble,trim,bronze,gilt].map((pieces,i)=>{
    const g=mergeGeometries(pieces,false);
    return i<2?facadeGrid(g,-6,{detail:true}):g;
  });
}

// Keep the offering and the masonry on the same site, even on sloping terrain.
// The foundation uses the DEM rather than the walkable paving on top of it.
export function tripodSites(terrain = heightAt) {
  const road = ANCIENT_ROADS.find(r => r.id === 'street_of_tripods');
  if (!road) return [];
  // Keep pedestals strictly clear of all 8 hero enterable Tripods buildings & their doorways!
  const heroBuildings = [
    [232.0, 42.5, 7.6], [235.5, 22.0, 7.2], [238.5, 0.5, 7.0], [211.5, 26.0, 7.4],
    [214.0, 4.5, 7.2], [241.0, -22.0, 7.2], [217.5, -18.5, 7.2], [229.0, 62.5, 7.8],
  ];
  const isClearOfHeroHouses = (x, z) => {
    for (const [hx, hz, hr] of heroBuildings) {
      if (Math.hypot(x - hx, z - hz) < hr) return false;
    }
    return true;
  };

  const pts = [[218, 62], ...road.pts.slice(1)];
  const spots = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
    const len = Math.hypot(x1 - x0, z1 - z0);
    const dx = (x1 - x0) / len, dz = (z1 - z0) / len;
    const rx = -dz, rz = dx;
    const yaw = Math.atan2(dx, dz);
    const count = Math.max(2, Math.floor(len / 14));
    for (let k = 0; k < count; k++) {
      const t = (k + 0.5) / count;
      const side = (i + k) % 2 === 0 ? 1 : -1;
      const lat = 4.6 * side;
      const sx = x0 + (x1 - x0) * t + rx * lat;
      const sz = z0 + (z1 - z0) * t + rz * lat;
      if (!isClearOfHeroHouses(sx, sz)) continue;
      spots.push({
        x: sx,
        z: sz,
        yaw,
        shrine: fantasy && k % 3 === 1 && i <= 1,
      });
    }
  }

  return spots.map(({x,z,yaw,shrine}) => {
    const rFoot = shrine ? 1.68 : 1.15;
    const yC = terrain(x, z);
    const yMin = Math.min(
      yC,
      terrain(x - rFoot, z - rFoot), terrain(x + rFoot, z - rFoot),
      terrain(x - rFoot, z + rFoot), terrain(x + rFoot, z + rFoot),
    );
    // Seat crepidoma snugly at street grade while extending solid foundation deeply below downhill outer corner (ZERO G05 undercut!)
    const y = Math.min(yC - 0.04, yMin + 0.30);
    const extraDrop = Math.max(1.15, (y - yMin) + 1.45);
    return {x, y, z, yaw, shrine, extraDrop, prize: !fantasy && Math.hypot(x-220,z-53.5)<.15};
  });
}

/** Choral dedications. The Lysikrates monument belongs to 335/334 BCE. */
function buildStreetOfTheTripods(frontLight) {
  const g = new THREE.Group();
  g.name = 'street-of-the-tripods';

  const marble = marbleMaterial({ variant: 'pentelic', tint: 0xe2d8c5 });
  const trimMarble = marbleMaterial({ variant: 'pentelic', tint: 0xcfc2aa });
  const bronze = bronzeMaterial();
  const gold = goldMaterial();

  const marbleParts = [];
  const trimParts = [];
  const goldParts = [];
  const bronzeParts = [];

  for (const {x,y,z,yaw,shrine,extraDrop,prize} of tripodSites()) {
    if (shrine) {
      appendLysikratesChoregicShrine(marbleParts, trimParts, bronzeParts, goldParts, x, y, z, yaw, extraDrop);
    } else if(prize) {
      const materials=[marble,trimMarble,bronze,gold];
      const labels=['stone','moulding','wreath','gilding'];
      for(const [i,geo] of prizeParts().entries()){
        const piece=new THREE.Mesh(geo,materials[i]);
        piece.name='tripods-prize-'+labels[i];
        piece.position.set(x,y,z);
        piece.rotation.y=yaw;
        piece.castShadow=piece.receiveShadow=true;
        if(frontLight&&i<2)lightFacade(piece,geo,frontLight);
        g.add(piece);
      }
    } else {
      appendChoregicPedestal(marbleParts, trimParts, bronzeParts, goldParts, x, y, z, yaw, extraDrop);
    }
  }
  if (marbleParts.length) {
    const mMesh = new THREE.Mesh(mergeGeometries(marbleParts, false), marble);
    mMesh.name = 'tripods-choregic-marble';
    mMesh.receiveShadow = true;
    g.add(mMesh);
  }
  if (trimParts.length) {
    const tMesh = new THREE.Mesh(mergeGeometries(trimParts, false), trimMarble);
    tMesh.name = 'tripods-choregic-trim';
    tMesh.receiveShadow = true;
    g.add(tMesh);
  }
  if (goldParts.length) {
    const gMesh = new THREE.Mesh(mergeGeometries(goldParts, false), gold);
    gMesh.name = 'tripods-choregic-gilt';
    g.add(gMesh);
  }
  if (bronzeParts.length) {
    const bMesh = new THREE.Mesh(mergeGeometries(bronzeParts, false), bronze);
    bMesh.name = 'tripods-choregic-bronze';
    g.add(bMesh);
  }
  return g;
}

function bridgePlank(w,h,d,index){
  // Cut the top arris in the same solid. Closed seams at the plank
  // edges keep the walking surface continuous down to centimetres.
  const part=new THREE.BoxGeometry(w,h,d,1,2,1).toNonIndexed();
  const {position:p,normal:n,uv:chart}=part.attributes;
  const colors=new Float32Array(p.count*3);
  const long=w>d?0:2;
  const tone=new THREE.Color(0xaf8461).multiplyScalar(.84+.16*Math.cos(index*5.13));
  for(let k=0;k<p.count;k++){
    const v=p.getY(k),bevel=v>0?.013:0;
    // Four millimetres over 6.5 keeps the bevel above the walk
    // sampler's upward-normal cutoff, including between planks.
    const X=p.getX(k)*(1-bevel/w),Y=v===0?h/2-.004:v,Z=p.getZ(k)*(1-bevel/d);
    p.setXYZ(k,X,Y,Z);
    const endGrain=Math.abs(n.getComponent(k,long));
    const along=endGrain?Y:long===0?X:Z,across=(long===0?Z:X)+Y;
    chart.setXY(k,across*.76+index*.283,along*.61+.093*index);
    const factor=(1-.32*endGrain)*(v<0?.76:1);
    colors[3*k]=tone.r*factor;colors[3*k+1]=tone.g*factor;colors[3*k+2]=tone.b*factor;
  }
  part.setAttribute('color',new THREE.BufferAttribute(colors,3));
  part.computeVertexNormals();
  return part;
}

// Two conjectural timber crossings. The river stays open beneath each
// street, with the full carriageway carried across on low ramps.
function fitEridanosSpan(axis,timber,stoneParts,ramps,capParts){
  const {x,z,yaw,point,skew,half}=axis;
  const grade=(u,v)=>heightAt(...point(u+skew*v,v));
  const end=ANCIENT_STREAMS.eridanos.width*.5+.9;
  const slope=THREE.MathUtils.clamp((grade(0,end)-grade(0,-end))/(2*end),-.095,.095);
  let seat=-Infinity;
  for(const side of [-1,1])for(const u of [-half,0,half])for(const d of [end-.96,end]){
    const v=side*d;
    // The lower joist end also has to clear the high side of the water
    // section. Project back to the channel axis at this bearing.
    const [cx,cz]=point(u+skew*v,0);
    const level=channelLevel(cx,cz,Math.sin(yaw),Math.cos(yaw),end-.92,.36);
    seat=Math.max(seat,Math.max(grade(u,v)+.91,level+.30)-slope*v);
  }
  const beam=.402,board=.098,deck=seat+beam+board;
  // Shear in plan as well as elevation. The ends meet the banks square,
  // while the long edges lie exactly parallel to the road.
  function fit(parts,geo,profile){
    const pos=geo.attributes.position;
    for(let i=0;i<pos.count;i++){
      const u=pos.getX(i),v=pos.getZ(i);
      pos.setXYZ(i,u+skew*v,profile(u,pos.getY(i),v),v);
    }
    geo.computeVertexNormals();
    parts.push(geo.rotateY(yaw).translate(x,0,z));
  }
  const plane=(u,y,v)=>y+slope*v;
  function wood(u,y,v,w,h,d){
    fit(timber,bridgePlank(w,h,d,timber.length).translate(u,y,v),plane);
  }
  const width=half*2;
  const bays=2*Math.ceil((width-.54)/1.7)+1;
  for(let i=0;i<=bays;i++)wood((i-bays/2)*(width-.54)/bays,seat+beam/2,0,.42,beam,end*2-.05);
  const count=38,depth=2*end/count;
  for(let i=0;i<count;i++){
    // Stagger the joints over alternate beams, keeping individual boards
    // shorter than the full width of the oblique crossing.
    const joint=(i%2?1.5:-1.5)*(width-.54)/bays;
    for(const side of [-1,1]){
      const edge=side*(half+.018*Math.sin(3.73*i));
      // A fraction of a millimetre below the bevel closes float-rounding
      // cracks where the oblique ends meet at city-scale coordinates.
      wood((edge+joint)*.5,deck-board/2,(i+.5)*depth-end,Math.abs(edge-joint)+.0003,board,depth+.0003);
    }
  }
  for(const side of [-1,1]){
    wood(side*(half-.17),deck+.08,0,.274,.16,2*end);
    const box=(w,h,d)=>new THREE.BoxGeometry(w,h,d,1,1,1).toNonIndexed();
    fit(stoneParts,box(width+.16,1.44,.94).translate(0,seat-.72,side*(end-.47)),plane);
    const length=axis.ramps[side>0?1:0];
    const toe=side*(end+length);
    const top=(u,v)=>{
      const t=(Math.abs(v)-end)/length;
      return (deck+side*slope*end)*(1-t)+(grade(u,toe)+.04)*t;
    };
    fit(ramps,box(width,1,length).translate(0,0,side*(end+length/2)),
      (u,y,v)=>y>0?top(u,v):grade(u,v)-.28);
    // Low edge blocks return along the sloping cheek of each ramp.
    const blocks=Math.ceil(length*1.5),run=length/blocks;
    for(const edge of [-1,1])for(let i=0;i<blocks;i++){
      const v=side*(end+(i+.5)*run);
      fit(capParts,box(.46,1,run-.008).translate(edge*half,0,v),
        (u,y,v)=>top(u,v)+(y>0?.142:-.21));
    }
  }
}

/** Crossing structures for the Eridanos and Ilissos. */
function buildStreamBridges(kerbMat) {
  const g = new THREE.Group();
  g.name = 'athens-stream-bridges';
  // Warm weathered Attic poros stone masonry + aged Pentelic coping (reuses shared uniform marbleMaterial pipeline: 0 extra shader compiles!)
  const stone = marbleMaterial({ variant: 'poros', tint: 0xb2a084, roughness: 0.90 });
  const capStone = marbleMaterial({ variant: 'pentelic', tint: 0xcabca4, roughness: 0.86 });
  const stoneParts = [];
  const capParts = [];

  const pushPart = (arr, geo, bx, by, bz, rotY) => {
    const gOut = geo.index ? geo.toNonIndexed() : geo;
    if (rotY) gOut.rotateY(rotY);
    gOut.translate(bx, by, bz);
    arr.push(gOut);
  };

  // 1a. Clean square dressed-limestone roadside culvert parapets where Eridanos passes under Panathenaic Way (-453.9, -555.5)
  //     Strictly square & horizontal along road edges (±5.85m) — ZERO tilted loose blocks dipping into water!
  {
    const cx = -453.9, cz = -555.5;
    const cy = heightAt(cx, cz);
    const yaw = Math.atan2(97, 83);
    const roadHalfW = 5.85;
    const spanZ = 7.2;
    for (const side of [-1, 1]) {
      const fx = side * roadHalfW;
      pushPart(stoneParts, new THREE.BoxGeometry(0.74, 1.45, spanZ + 2.0).translate(fx, -0.08, 0), cx, cy, cz, yaw);
      pushPart(capParts, new THREE.BoxGeometry(0.92, 0.16, spanZ + 2.2).translate(fx, 0.68, 0), cx, cy, cz, yaw);
      for (const ez of [-1, 1]) {
        pushPart(stoneParts, new THREE.BoxGeometry(1.10, 1.65, 1.05).translate(fx + side * 0.20, -0.14, ez * (spanZ * 0.5 + 0.85)), cx, cy, cz, yaw);
        pushPart(capParts, new THREE.BoxGeometry(1.26, 0.18, 1.20).translate(fx + side * 0.20, 0.72, ez * (spanZ * 0.5 + 0.85)), cx, cy, cz, yaw);
      }
    }
  }

  // An interpretive timber crossing on the open reach, separate from the
  // Panathenaic road. Locate it from the river axis and allow room to step
  // down beside the existing road curb on the south bank.
  {
    const river=ANCIENT_STREAMS.eridanos;
    const bx=-432.9;
    const i=river.pts.findIndex(([x])=>x<bx);
    const [ax,az]=river.pts[i-1], [cx,cz]=river.pts[i];
    const bz=az+(cz-az)*(bx-ax)/(cx-ax);
    const yaw=-Math.atan2(az-cz,ax-cx),c=Math.cos(yaw),s=Math.sin(yaw);
    const grade=(u,v)=>heightAt(bx+u*c+v*s,bz-u*s+v*c);
    const bank=river.width/2+.42;
    const end=bank+.48, half=1.32;
    // Carry the beams on stone seats over the highest bank coping.
    let seat=grade(0,0)+.89;
    for(const side of [-1,1])for(const x of [-half,0,half])
      seat=Math.max(seat,grade(x,side*bank)+.89);
    const beam=.266, board=.091, deck=seat+beam+board;
    const timber=[];
    function wood(x,y,z,w,h,d,index){
      pushPart(timber,bridgePlank(w,h,d,index).translate(x,y,z),bx,0,bz,yaw);
    }
    for(let k=0;k<5;k++)wood((k-2)*.565,seat+beam/2,0,.205,beam,2*end-.08,k);
    const count=25,depth=2*end/count;
    for(let k=0;k<count;k++){
      const variation=.014*Math.sin(k*4.1);
      wood(variation*.23,deck-board/2,end-(k+.5)*depth,half*2+variation,board,depth,k+5);
    }
    for(const side of [-1,1]){
      wood(side*(half-.092),deck+.069,0,.137,.138,2*end,side+33);
      const landing=side*end;
      const bottom=grade(0,landing)-.60;
      pushPart(stoneParts,new THREE.BoxGeometry(2*half+.24,seat-bottom,.96)
        .translate(0,(seat+bottom)*.5,side*bank),bx,0,bz,yaw);
      // Seven tread blocks and the deck provide eight low rises. Calculate
      // each flight from its own landing, preserving the open water below.
      const tread=.34, low=grade(0,landing+side*7*tread);
      for(let j=1;j<=7;j++){
        const z=landing+side*(j-.5)*tread;
        const top=deck+(low-deck)*j/8;
        const foot=grade(0,z)-.21;
        pushPart(stoneParts,new THREE.BoxGeometry(half*2+.04,top-foot,tread)
          .translate(0,(top+foot)*.5,z),bx,0,bz,yaw);
      }
    }
    const {map,normalMap,roughnessMap}=getPbrSet('rough_wood');
    const timberMat=new THREE.MeshStandardNodeMaterial({
      map,normalMap,roughnessMap,roughness:.96,vertexColors:true,
    });
    timberMat.normalScale.setScalar(.47);
    const span=new THREE.Mesh(mergeGeometries(timber,false),timberMat);
    span.name='eridanos-timber-footbridge';
    span.userData.walkable=true;
    span.receiveShadow=true;
    g.add(span);
    const decks=[],ramps=[];
    for(const axis of [SACRED_WAY_CROSSING,RING_CROSSING])
      fitEridanosSpan(axis,decks,stoneParts,ramps,capParts);
    for(const [name,parts,mat] of [['eridanos-road-decks',decks,timberMat],['eridanos-road-ramps',ramps,stone]]){
      const walk=new THREE.Mesh(mergeGeometries(parts,false),mat);
      walk.name=name;
      walk.userData.walkable=true;
      walk.receiveShadow=true;
      g.add(walk);
    }
  }

  // The Agrai timber crossing has separate walkable and support meshes.
  const bridges = [
    { x: 145, z: 685, rotY: 0.3, w: 7.8, l: 14.5 },    // Itonian/Phaleron Road crossing Ilissos
  ];
  for (const b of bridges) {
    const y = heightAt(b.x, b.z);
    pushPart(stoneParts, new THREE.BoxGeometry(b.w, 1.35, b.l).translate(0, 1.05, 0), b.x, y, b.z, b.rotY);
    for (const end of [-1, 1]) {
      pushPart(stoneParts, new THREE.BoxGeometry(b.w + 0.6, 2.2, 2.2).translate(0, 0.2, end * (b.l * 0.5 - 0.8)), b.x, y, b.z, b.rotY);
    }
    for (const side of [-1, 1]) {
      const rx = side * (b.w * 0.45);
      pushPart(stoneParts, new THREE.BoxGeometry(0.52, 0.95, b.l).translate(rx, 2.15, 0), b.x, y, b.z, b.rotY);
      pushPart(capParts, new THREE.BoxGeometry(0.68, 0.16, b.l + 0.18).translate(rx, 2.68, 0), b.x, y, b.z, b.rotY);
    }
  }

  if (stoneParts.length) {
    const m = new THREE.Mesh(mergeGeometries(stoneParts, false), stone);
    m.name = 'athens-bridges-stone';
    m.receiveShadow = true;
    g.add(m);
  }
  if (capParts.length) {
    const m = new THREE.Mesh(mergeGeometries(capParts, false), capStone);
    m.name = 'athens-bridges-coping';
    m.receiveShadow = true;
    g.add(m);
  }
  return g;
}

/**
 * Build instanced Classical Athenian carved limestone Milestones & Road Boundary Pillars (`Horoi`)
 * spaced gracefully along Panathenaic Way, Demosion Sema, Sacred Way & arterial streets (1 draw call!).
 */
function buildRoadMilestones(kerbMat) {
  const g = new THREE.Group();
  g.name = 'athens-road-milestones';
  const spots = [];
  const milestoneRoadIds = ['panathenaic_way', 'demosion_sema', 'sacred_way', 'street_of_marble_workers', 'koile_road', 'olympieion_road'];
  for (const id of milestoneRoadIds) {
    const road = ANCIENT_ROADS.find((r) => r.id === id);
    if (!road) continue;
    const spacing = road.style === 'ceremonial' ? 42.0 : 68.0;
    const dense = densifyPolyline(road.pts, spacing);
    let lastMarker=dense[0];
    for (let i = 1; i < dense.length - 1; i++) {
      const [x, z] = dense[i];
      const [nx, nz] = dense[i + 1];
      const dx = nx - x, dz = nz - z;
      const len = Math.hypot(dx, dz) || 1;
      const rx = -dz / len, rz = dx / len;
      const side = (i % 2 === 0) ? 1 : -1;
      const off = roadWidthAt(road,x,z) * 0.5 + 0.92;
      const mx = x + rx * side * off;
      const mz = z + rz * side * off;
      if(id==='street_of_marble_workers'){
        // Several close bends around the workshops are needed to fit
        // the grade. Keep a single boundary stone per long frontage.
        if(Math.hypot(x-lastMarker[0],z-lastMarker[1])<spacing*.8)continue;
        if(ANCIENT_ROADS.some(r=>distToPolyline2D(mx,mz,r.pts)<roadWidthAt(r,mx,mz)*.5+.54))continue;
        lastMarker=dense[i];
      }
      // Keep camera positions & junctions clear
      if (Math.hypot(mx - (-455), mz - (-558)) < 10.0) continue;
      if (Math.hypot(mx - (-512), mz - (-135)) < 8.0) continue;
      spots.push({ x: mx, y: heightAt(mx, mz), z: mz, rotY: Math.atan2(dx, dz) });
    }
  }
  if (!spots.length) return g;

  const parts = [
    new THREE.BoxGeometry(0.66, 0.52, 0.56).translate(0, -0.04, 0).toNonIndexed(), // rooted stepped plinth
    new THREE.BoxGeometry(0.42, 1.38, 0.34).translate(0, 0.88, 0).toNonIndexed(),  // inscribed limestone horos stele shaft
    new THREE.BoxGeometry(0.54, 0.14, 0.44).translate(0, 1.62, 0).toNonIndexed(),  // molded Attic cornice cap
    new THREE.BoxGeometry(0.36, 0.12, 0.28).translate(0, 1.74, 0).toNonIndexed(),  // top pediment crown
  ];
  const geo = mergeGeometries(parts, false);
  const im = new THREE.InstancedMesh(geo, kerbMat, spots.length);
  im.name = 'athens-horoi-milestones-im';
  im.castShadow = false;
  im.userData.castShadow = false;
  im.receiveShadow = true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < spots.length; i++) {
    const s = spots[i];
    dummy.position.set(s.x, s.y, s.z);
    dummy.rotation.set(0, s.rotY, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    im.setMatrixAt(i, dummy.matrix);
  }
  im.instanceMatrix.needsUpdate = true;
  g.add(im);
  return g;
}

/**
 * Build a solid terrain-hugging strictly ergonomic carved limestone stair flight connecting (x0, z0) -> (x1, z1),
 * with `0.17–0.20m` risers × `0.34–0.42m` treads, flush entry/exit landings & `-0.85m` grounded cheek curbs!
 */
function buildGroundedStoneStairFlightGeometry(x0, z0, x1, z1, width = 3.6, audit = null) {
  return buildErgonomicStairFlightGeometry([[x0, z0], [x1, z1]], width, {
    isStreet: false,
    baseYOff: 0.085,
    cheekHeight: 0.22,
    cheekWidth: 0.36,
    cheekBury: 0.85,
    audit,
  });
}

/**
 * Build Authentic 406 BCE South Slope / Peripatos Sacred Walkway, Dry-Stone Retaining Walls
 * (`analemmata`), Rainwater Runoff Channels, and Carved Stone Stair Flights!
 * Transforms the bare hillside beside the Theatre of Dionysus & Odeion of Pericles (V6)
 * into a terraced Classical sanctuary precinct hugging the foot of the Acropolis South Cliff.
 */
export function buildSouthSlopePeripatosTerrace(ceremonialMat, kerbMat) {
  const g = new THREE.Group();
  g.name = 'peripatos-south-slope-terrace';

  // 1. Stone-paved Upper Peripatos Sacred Walkway hugging the Acropolis South Cliff foot:
  //    Acropolis W Approach -> Asclepieion Terrace -> Theatre Upper Rim -> Theatre-Odeion Saddle -> Street of Tripods!
  const peripatosMainPts = [
    [-172, 48], [-142, 72], [-104, 83], [-64, 85], [-31, 86],
    [4, 86], [34, 84], [54, 80], [72, 74], [94, 71],
    [118, 72], [138, 76], [162, 78], [192, 74], [218, 62],
  ];
  // Branching paved promenade terrace descending the Theatre-Odeion saddle & West Theatre terraces into Sanctuary court
  const saddlePromenadePts = [[136.5, 76], [136.5, 96], [136.5, 114], [136.5, 130]];
  const westTerraceWalkPts = [[52, 82], [49, 98], [53, 114], [64, 128]];
  const asclepieionApronPts = [[-46, 84], [-31, 84], [-16, 84]];

  const walkways = [
    { name: 'road-peripatos-sacred-walkway', pts: peripatosMainPts, width: 5.2, yOff: 0.085, stepM: 4.0 },
    { name: 'road-peripatos-saddle-promenade', pts: saddlePromenadePts, width: 4.4, yOff: 0.082, stepM: 3.8 },
    { name: 'road-peripatos-west-terrace', pts: westTerraceWalkPts, width: 3.8, yOff: 0.082, stepM: 3.8 },
    { name: 'road-asclepieion-terrace-apron', pts: asclepieionApronPts, width: 7.2, yOff: 0.085, stepM: 3.8 },
  ];
  // Authentic Peripatos compacted Attic gravel & beaten-earth sacred footpath (kills cracked-clay/cobble pattern on tilted S09 slope!)
  const peripatosPathMat = createBeatenEarthPlazaMaterial();
  for (const w of walkways) {
    const mesh = new THREE.Mesh(buildDrapedRibbonGeometry(w.pts, w.width, w.yOff, w.stepM, true), peripatosPathMat);
    mesh.name = w.name;
    mesh.castShadow = false;
    mesh.userData.castShadow = false;
    mesh.receiveShadow = true;
    g.add(mesh);
  }

  // 2. Dry-stone & dressed-poros Retaining Walls (`analemmata`) + Cliff-foot Rainwater Runoff Channel!
  //    Stops cleanly at [198, 72] BEFORE the East Peripatos stairs descend to Street of the Tripods (zero protruding strip in shot_100!)
  const wallParts = [];
  // Break both the stonework and its gutter above the sanctuary stairs.
  const runs=[
    [...peripatosMainPts.slice(0,3),...healingApproach.west],
    [...healingApproach.east,...peripatosMainPts.slice(6,-1)],
  ];
  for(const run of runs)wallParts.push(buildCurbWallRibbonGeometry(run, {
    lateralOffset: healingApproach.offset,
    curbWidth: healingApproach.width,
    heightAbove: healingApproach.height,
    buryDepth: 1.35,
    stepM: 4.5,
    gutterSide: 1, // carved drainage gutter channel along walkway foot of cliff wall!
  }));

  // Downhill terraced parapet retaining wall along South edge of Peripatos (gapped cleanly at stair heads & ending cleanly at [201, 74]!)
  const downhillWallRuns = [
    [[-168, 52], [-140, 76], [-104, 87], [-64, 89], [-36, 90]],
    [[-26, 90], [4, 90], [34, 88], [48, 85]],
    [[58, 82], [72, 77], [94, 74], [118, 75], [132, 78]],
    [[141, 79], [162, 81], [188, 78]],
  ];
  for (const seg of downhillWallRuns) {
    wallParts.push(buildCurbWallRibbonGeometry(seg, {
      lateralOffset: 0,
      curbWidth: 0.72,
      heightAbove: 0.62,
      buryDepth: 1.30,
      stepM: 4.5,
    }));
  }

  // Stepped South Slope Sanctuary & Garden Retaining Terraces (`analemmata`) flanking Theatre of Dionysus (V6!)
  const slopeTerraceWalls = [
    // West South-Slope stepped terraces (left of Theatre in V6!)
    [[12, 95], [29, 96], [45, 97]],
    [[16, 109], [33, 110], [49, 111]],
    [[22, 123], [39, 124], [55, 125]],
    // Theatre-Odeion Saddle stepped garden terraces (right of Theatre, left of Odeion in V6 — flanking saddle stairs!)
    [[122, 85], [132.5, 85]],
    [[140.5, 85], [150, 85]],
    [[122, 99], [132.5, 99]],
    [[140.5, 99], [148, 99]],
    [[123, 113], [132.5, 113]],
    [[140.5, 113], [146, 113]],
    // Asclepieion lower sanctuary retaining wall
    [[-52, 98], [-35, 98]],
    [[-27, 98], [-8, 98]],
  ];
  for (const seg of slopeTerraceWalls) {
    wallParts.push(buildCurbWallRibbonGeometry(seg, {
      lateralOffset: 0,
      curbWidth: 0.78,
      heightAbove: 0.92,
      buryDepth: 1.45,
      stepM: 4.0,
    }));
  }

  const wallMesh = new THREE.Mesh(mergeGeometries(wallParts, false), kerbMat);
  wallMesh.name = 'peripatos-analemmata-walls';
  wallMesh.castShadow = false;
  wallMesh.userData.castShadow = false;
  wallMesh.receiveShadow = true;
  g.add(wallMesh);

  // 3. Carved Stone Stair Flights connecting Peripatos down to Theatre, Odeion, Sanctuary Court & Asclepieion!
  const stairGroup = new THREE.Group();
  stairGroup.name = 'peripatos-south-slope-stairs';
  const peripatosAudit = { flights: 0, steps: 0, minRiser: 99, maxRiser: 0, minTread: 99, maxTread: 0, minCheekBury: 99 };
  const stairFlights = [
    // Hero Theatre-Odeion Saddle Stairway (upper Peripatos -> Sanctuary Path A & Odeion West Portico in V6!)
    buildGroundedStoneStairFlightGeometry(136.5, 78, 136.5, 122, 3.8, peripatosAudit),
    // West Theatre Terrace Stairway (upper Peripatos -> West Dionysian vine arcade in V6!)
    buildGroundedStoneStairFlightGeometry(51.5, 83, 55.5, 118, 3.3, peripatosAudit),
    // Asclepieion Sanctuary Approach Stairway
    buildGroundedStoneStairFlightGeometry(-31, 88, -31, 108, 3.8, peripatosAudit),
    // East Peripatos -> Street of the Tripods connector stairs (gentle 4-step rhythmic approach!)
    buildGroundedStoneStairFlightGeometry(202, 72, 217, 63, 3.6, peripatosAudit),
  ].filter(Boolean);
  stairGroup.userData.stairAudit = peripatosAudit;
  if (stairFlights.length) {
    // Reuse shared weathered limestone kerbMat (eliminates duplicate shader compile on cold boot!)
    const stairMesh = new THREE.Mesh(mergeGeometries(stairFlights, false), kerbMat);
    stairMesh.name = 'peripatos-stone-stair-flights';
    stairMesh.castShadow = false;
    stairMesh.userData.castShadow = false;
    stairMesh.userData.walkable = true;
    stairMesh.receiveShadow = true;
    stairGroup.add(stairMesh);
  }
  g.add(stairGroup);

  return g;
}

/**
 * Build a formal dressed Attic limestone plaza apron, feathered dusty-earth outer ring, weathered
 * hand-dressed limestone edge blocks, concentric stepped curb & approach promenade around the
 * Ilissos Bronze Rotunda (340, 265) for Shot 12 & G11.
 * Reuses existing `ceremonialMat`, `kerbMat` & `vergeMat` (0 extra shader compiles!).
 */
function buildIlissosRotundaPrecinct(ceremonialMat, kerbMat, vergeMat) {
  const g = new THREE.Group();
  g.name = 'ilissos-rotunda-paved-precinct';
  const cx = 340.0, cz = 265.0;
  const R = 23.5;

  // 1. Terrain-conforming circular dressed Attic limestone flagstone plaza apron (modest +0.085m + deep -0.45m skirt)
  const nRad = 5;
  const nSeg = 48;
  const pos = [];
  const uvs = [];
  const idx = [];
  const rings = [0, 7.2, 14.5, 20.5, R, R + 1.05];
  for (let ri = 0; ri < rings.length; ri++) {
    const r = rings[ri];
    const isSkirt = ri === rings.length - 1;
    for (let si = 0; si <= nSeg; si++) {
      const ang = (si / nSeg) * Math.PI * 2;
      const wx = cx + Math.cos(ang) * r;
      const wz = cz + Math.sin(ang) * r;
      const wy = heightAt(wx, wz) + (isSkirt ? -0.45 : 0.085);
      pos.push(wx, wy, wz);
      // Map u in [0.20..0.80] (avoiding edge-feather & center-dish) & circumferential v = arcLen*0.1 for crisp radial flagstones!
      uvs.push(0.20 + (ri / nRad) * 0.60, (ang * Math.max(4.0, r)) * 0.1);
    }
  }
  const stride = nSeg + 1;
  for (let ri = 0; ri < nRad; ri++) {
    for (let si = 0; si < nSeg; si++) {
      const a = ri * stride + si;
      const b = a + 1;
      const c = (ri + 1) * stride + si;
      const d = c + 1;
      // Counter-clockwise from +Y so face normal points strictly UP (+Y)!
      idx.push(a, b, c, b, d, c);
    }
  }
  const discGeo = new THREE.BufferGeometry();
  discGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  discGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  discGeo.setIndex(idx);
  discGeo.computeVertexNormals();

  // Ceremonial limestone approach promenade + radiating verge stepping walkways (breaks up bare outer verges in crop_09!)
  const approachPts = [[292, 208], [305, 226], [322, 245], [336, 260]];
  const leftVergePathPts = [[320, 254], [304, 260], [288, 266]];
  const rightVergePathPts = [[352, 244], [366, 234], [380, 224]];
  const plazaParts = [
    discGeo.toNonIndexed(),
    buildDrapedRibbonGeometry(approachPts, 11.2, 0.088, 3.8, true).toNonIndexed(),
    buildDrapedRibbonGeometry(leftVergePathPts, 3.4, 0.080, 3.8, true).toNonIndexed(),
    buildDrapedRibbonGeometry(rightVergePathPts, 3.4, 0.080, 3.8, true).toNonIndexed(),
  ];
  const plazaMesh = new THREE.Mesh(mergeGeometries(plazaParts, false), ceremonialMat);
  plazaMesh.name = 'ilissos-rotunda-limestone-plaza';
  plazaMesh.castShadow = false;
  plazaMesh.userData.castShadow = false;
  plazaMesh.userData.walkable = true;
  plazaMesh.receiveShadow = true;
  g.add(plazaMesh);

  // 2. Seamless 2.8m-wide Feathered Dusty-Earth & Pebble Verge Ring straddling the circular plaza outer seam (G11!)
  if (vergeMat) {
    const vSeg = 64;
    const vRings = [
      { r: R - 0.72, u: 0.0, yOff: 0.102 },
      { r: R + 0.08, u: 0.28, yOff: 0.055 },
      { r: R + 2.15, u: 1.0, yOff: 0.015 },
    ];
    const vPos = [];
    const vUvs = [];
    const vIdx = [];
    for (let ri = 0; ri < vRings.length; ri++) {
      const vr = vRings[ri];
      for (let si = 0; si <= vSeg; si++) {
        const ang = (si / vSeg) * Math.PI * 2;
        const wx = cx + Math.cos(ang) * vr.r;
        const wz = cz + Math.sin(ang) * vr.r;
        vPos.push(wx, heightAt(wx, wz) + vr.yOff, wz);
        vUvs.push(vr.u, (ang * vr.r) * 0.1);
      }
    }
    const vStride = vSeg + 1;
    for (let ri = 0; ri < vRings.length - 1; ri++) {
      for (let si = 0; si < vSeg; si++) {
        const a = ri * vStride + si;
        const b = a + 1;
        const c = (ri + 1) * vStride + si;
        const d = c + 1;
        vIdx.push(a, b, c, b, d, c);
      }
    }
    const ringVergeGeo = new THREE.BufferGeometry();
    ringVergeGeo.setAttribute('position', new THREE.Float32BufferAttribute(vPos, 3));
    ringVergeGeo.setAttribute('uv', new THREE.Float32BufferAttribute(vUvs, 2));
    ringVergeGeo.setIndex(vIdx);
    ringVergeGeo.computeVertexNormals();
    const ringVergeMesh = new THREE.Mesh(ringVergeGeo.toNonIndexed(), vergeMat);
    ringVergeMesh.name = 'ilissos-rotunda-feathered-edge-verge';
    ringVergeMesh.castShadow = false;
    ringVergeMesh.userData.castShadow = false;
    ringVergeMesh.receiveShadow = true;
    ringVergeMesh.renderOrder = 1;
    g.add(ringVergeMesh);
  }

  // 3. Low stepped weathered limestone precinct curb arcs + flanking approach curbs & verge stone drainage runnels
  const curbParts = [];
  const arcRanges = [
    [-0.45, 1.95],  // South & West curved precinct border
    [2.68, 3.68],   // West-North curved border stopping cleanly at NW approach mouth
    [4.24, 5.20],   // North-East curved border resuming cleanly past NW approach mouth
  ];
  for (const [a0, a1] of arcRanges) {
    const arcPts = [];
    const steps = 16;
    for (let k = 0; k <= steps; k++) {
      const ang = a0 + (k / steps) * (a1 - a0);
      arcPts.push([cx + Math.cos(ang) * (R + 0.36), cz + Math.sin(ang) * (R + 0.36)]);
    }
    curbParts.push(buildCurbWallRibbonGeometry(arcPts, {
      lateralOffset: 0,
      curbWidth: 0.64,
      heightAbove: 0.21,
      buryDepth: 0.78,
      stepM: 3.6,
    }));
  }
  // Flanking stone curbs along the NW ceremonial approach promenade + slotted border runnels on radiating verge paths
  const approachCurbPts = [[294, 211], [305, 226], [318, 241]];
  for (const side of [-1, 1]) {
    curbParts.push(buildCurbWallRibbonGeometry(approachCurbPts, {
      lateralOffset: side * 5.90,
      curbWidth: 0.56,
      heightAbove: 0.24,
      buryDepth: 0.75,
      stepM: 4.0,
      gutterSide: -side,
    }));
    curbParts.push(buildCurbWallRibbonGeometry(leftVergePathPts, {
      lateralOffset: side * 1.88,
      curbWidth: 0.32,
      heightAbove: 0.14,
      buryDepth: 0.55,
      stepM: 4.0,
    }));
    curbParts.push(buildCurbWallRibbonGeometry(rightVergePathPts, {
      lateralOffset: side * 1.88,
      curbWidth: 0.32,
      heightAbove: 0.14,
      buryDepth: 0.55,
      stepM: 4.0,
    }));
  }
  const curbMesh = new THREE.Mesh(mergeGeometries(curbParts, false), kerbMat);
  curbMesh.name = 'ilissos-rotunda-precinct-curbs';
  curbMesh.castShadow = false;
  curbMesh.userData.castShadow = false;
  curbMesh.receiveShadow = true;
  g.add(curbMesh);

  // 4. Organic Hand-Dressed Radial Limestone Edge Blocks & Outer Half-Buried Verge Stones (1 InstancedMesh draw call!)
  //    Softens the circular flagstone perimeter into surrounding soil in G11 & Shot 12!
  const edgeBlocks = [];
  const isPathOpening = (angNorm) => (
    (angNorm > 3.68 && angNorm < 4.22) || // NW ceremonial approach mouth
    (angNorm > 3.16 && angNorm < 3.44) || // West radiating verge path mouth
    (angNorm > 5.42 && angNorm < 5.74)    // NE radiating verge path mouth
  );
  const nRimStones = 76;
  for (let i = 0; i < nRimStones; i++) {
    const ang = (i / nRimStones) * Math.PI * 2;
    if (isPathOpening(ang)) continue;
    const h1 = Math.sin(i * 31.7 + 4.3) * 43758.5453;
    const r1 = h1 - Math.floor(h1);
    const h2 = Math.sin(i * 67.1 + 9.2) * 43758.5453;
    const r2 = h2 - Math.floor(h2);
    // Inner flush radial header kerbstone straddling the outer flagstone seam (R = 23.45m)
    const rStone = R - 0.04 + (r1 - 0.5) * 0.24;
    const sx = cx + Math.cos(ang) * rStone;
    const sz = cz + Math.sin(ang) * rStone;
    const sy = heightAt(sx, sz);
    edgeBlocks.push({
      x: sx,
      y: sy - 0.02 + (r2 - 0.5) * 0.025,
      z: sz,
      rx: (r2 - 0.5) * 0.05,
      ry: -ang + (r1 - 0.5) * 0.08,
      rz: (r1 - 0.5) * 0.05,
      sx: 0.58 + r1 * 0.28,
      sy: 0.42 + r2 * 0.12,
      sz: 0.96 + r2 * 0.42,
    });
    // Outer organic half-buried weathered limestone verge stepping stones dissolving circle into earth (R = 24.3..25.3m)
    if (r1 > 0.34) {
      const rOut = R + 0.85 + r2 * 0.95;
      const ox = cx + Math.cos(ang + 0.02) * rOut;
      const oz = cz + Math.sin(ang + 0.02) * rOut;
      const oy = heightAt(ox, oz);
      edgeBlocks.push({
        x: ox,
        y: oy - 0.03 + (r1 - 0.5) * 0.025,
        z: oz,
        rx: (r1 - 0.5) * 0.08,
        ry: -ang + (r2 - 0.5) * 0.55,
        rz: (r2 - 0.5) * 0.08,
        sx: 0.42 + r2 * 0.34,
        sy: 0.26 + r1 * 0.10,
        sz: 0.50 + r1 * 0.38,
      });
    }
  }
  if (edgeBlocks.length) {
    const ebParts = [
      new THREE.BoxGeometry(1.0, 1.0, 1.0).translate(0, -0.34, 0).toNonIndexed(),
      new THREE.BoxGeometry(0.88, 0.14, 0.92).translate(0, 0.22, 0).toNonIndexed(),
    ];
    const ebGeo = mergeGeometries(ebParts, false);
    const ebIM = new THREE.InstancedMesh(ebGeo, kerbMat, edgeBlocks.length);
    ebIM.name = 'ilissos-rotunda-organic-edge-blocks';
    ebIM.castShadow = false;
    ebIM.userData.castShadow = false;
    ebIM.receiveShadow = true;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < edgeBlocks.length; i++) {
      const b = edgeBlocks[i];
      dummy.position.set(b.x, b.y, b.z);
      dummy.rotation.set(b.rx, b.ry, b.rz);
      dummy.scale.set(b.sx, b.sy, b.sz);
      dummy.updateMatrix();
      ebIM.setMatrixAt(i, dummy.matrix);
    }
    ebIM.instanceMatrix.needsUpdate = true;
    ebIM.computeBoundingBox();
    ebIM.computeBoundingSphere();
    g.add(ebIM);
  }

  return g;
}

/**
 * Build flush terrain-conforming dusty Attic poros limestone civic walkways & Great Drain cover-slab
 * footbridges across the flat Classical Agora (Shot 08, Shot 11, G08 Tholos & Bouleuterion).
 * Uses smooth terrain-draped ribbons (`yOffset = 0.068`, `-0.45m` skirt) with ZERO stepped box slabs
 * on sloped residential hills and ZERO dark side-border seam lines! (0 extra shader compiles).
 */
function buildAgoraStonePathsAndRunnels(ceremonialMat, kerbMat) {
  const g = new THREE.Group();
  g.name = 'agora-stone-paths-and-runnels';

  const paths = [
    // Agora West market stone walkway crossing open plaza in Shot 08 -> stalls & Stoa of Zeus!
    { pts: [[-334, -418], [-352, -432], [-370, -448], [-388, -464]], width: 2.6 },
    // North market spur linking walkway to the flower/pottery stall row
    { pts: [[-350, -430], [-358, -448], [-364, -464]], width: 2.1 },
    // Shot 11 (`crop_08`) walkway west of foreground poultry & donkey cart
    { pts: [[-300, -396], [-292, -378], [-285, -360]], width: 2.2 },
    // G08 Agora Western Civic Plaza smooth draped approach leading cleanly flush to Tholos Great Drain bridge!
    { pts: [[-376, -390], [-389, -387], [-398.2, -384.8]], width: 3.3 },
  ];

  // Crisp curb-parallel 2-course running-bond dressed limestone slabs (`uvGrid: 2` -> ZERO diagonal tile skew in S12/Shot 08!)
  const warmPaverMat = marbleMaterial({ variant: 'pentelic', tint: 0xd0c2a8, roughness: 0.88, uvGrid: 2 });
  const stoneParts = [];
  const kerbParts = [];
  const bridgeParts = [];

  for (const p of paths) {
    // Flush terrain-draped dressed limestone walkway ribbon + flanking dressed border kerbs (ZERO untextured bevel or razor seam!)
    stoneParts.push(buildDrapedRibbonGeometry(p.pts, p.width, 0.044, 3.0, true).toNonIndexed());
    if (kerbMat) {
      for (const side of [-1, 1]) {
        kerbParts.push(buildCurbWallRibbonGeometry(p.pts, {
          lateralOffset: side * (p.width * 0.5 + 0.14),
          curbWidth: 0.34,
          heightAbove: 0.075,
          buryDepth: 0.32,
          stepM: 3.0,
        }));
      }
    }
  }
  if (kerbParts.length && kerbMat) {
    const kMesh = new THREE.Mesh(mergeGeometries(kerbParts, false), kerbMat);
    kMesh.name = 'agora-walkway-border-kerbs';
    kMesh.castShadow = false;
    kMesh.userData.castShadow = false;
    kMesh.receiveShadow = true;
    g.add(kMesh);
  }

  // Dressed limestone Great Drain cover-slab footbridges in front of Agora Tholos & Bouleuterion (G08!)
  for (const [bx, bz, bw, bl] of [
    [-402.5, -384.0, 3.8, 3.4], // Tholos front entry bridge across Great Drain
    [-401.5, -404.0, 3.4, 3.2], // Bouleuterion front entry bridge across Great Drain
  ]) {
    const by = heightAt(bx, bz);
    const nSlabs = 3;
    for (let s = 0; s < nSlabs; s++) {
      const sz = bz + (s - 1) * (bl / nSlabs);
      const bridgeSlab = new THREE.BoxGeometry(bw, 0.42, bl / nSlabs - 0.06).toNonIndexed();
      bridgeSlab.translate(bx, by + 0.04, sz);
      bridgeParts.push(bridgeSlab);
    }
    // Low grounded stone kerb cheeks flanking Great Drain crossing
    for (const ez of [-1, 1]) {
      const curb = new THREE.BoxGeometry(bw + 0.24, 0.56, 0.26).toNonIndexed();
      curb.translate(bx, by + 0.08, bz + ez * (bl * 0.5 + 0.10));
      bridgeParts.push(curb);
    }
  }

  const mergedMesh = new THREE.Mesh(mergeGeometries(stoneParts, false), warmPaverMat);
  mergedMesh.name = 'agora-limestone-paths-and-runnels';
  mergedMesh.castShadow = false;
  mergedMesh.userData.castShadow = false;
  mergedMesh.userData.walkable = true;
  mergedMesh.receiveShadow = true;
  g.add(mergedMesh);

  if (bridgeParts.length) {
    const brMesh = new THREE.Mesh(mergeGeometries(bridgeParts, false), kerbMat);
    brMesh.name = 'agora-great-drain-footbridges';
    brMesh.castShadow = false;
    brMesh.userData.castShadow = false;
    brMesh.userData.walkable = true;
    brMesh.receiveShadow = true;
    g.add(brMesh);
  }
  return g;
}

export function buildAthensRoadsAndWaterworks(frontLight=null, {tripodsSurfaceOnly=false}={}) {
  const root = new THREE.Group();
  root.name = 'athens-roads-and-waterworks';

  const plain = tripodsSurfaceOnly ? new THREE.MeshBasicMaterial() : null;
  const mats = plain ? { street: plain } : {
    ceremonial: createRoadMaterial('ceremonial'),
    street: createStreetMaterial(),
  };

  const peripatosEarthMat = plain || createBeatenEarthPlazaMaterial(true);
  for (const road of ANCIENT_ROADS) {
    if (tripodsSurfaceOnly && road.id !== 'street_of_tripods') continue;
    const pts = road.id === 'street_of_tripods' ? [[218, 62], ...road.pts.slice(1)] : road.pts;
    const isLongWallHwy = road.interurban;
    const isHeroStreet = road.id === 'street_of_tripods' || road.id === 'peripatos';
    // Carry the same grade and mesh density through the gates as on the urban streets.
    const yOff = road.style === 'ceremonial' ? 0.088 : road.style === 'arterial' ? 0.082 : 0.074;
    const cut=road.id==='koile_road';
    const workshop=road.id==='street_of_marble_workers';
    const step=workshop ? 1.45 : cut ? 1.55 : isHeroStreet ? 2.6 : isLongWallHwy ? 2.8 : 4.2;
    const ribbon = buildDrapedRibbonGeometry(pts,road.width,yOff,step,true,road);
    const geo = cut ? koileSurface(ribbon,road,heightAt) : ribbon;
    // Ceremonial width does not imply paving. Reserve cut stone for
    // separately modelled precincts, steps, kerbs and thresholds.
    if(workshop)marbleRepairs(geo,road);
    const roadMat = cut||workshop ? createStreetMaterial({rockCut:cut,workshop})
      : road.id === 'peripatos' ? peripatosEarthMat : mats.street;
    const offsets = new Float32Array(geo.attributes.uv.count);
    const {uv,position}=geo.attributes;
    for(let i=0;i<offsets.length;i++) offsets[i]=cartOffset(road,uv.getX(i),
      roadWidthAt(road,position.getX(i),position.getZ(i)));
    geo.setAttribute('cartOffset',new THREE.BufferAttribute(offsets,1));
    const mesh = new THREE.Mesh(geo, roadMat);
    mesh.name = `road-${road.id}`;
    mesh.castShadow = false;
    mesh.userData.castShadow = false;
    mesh.userData.walkable = true;
    mesh.receiveShadow = true;
    root.add(mesh);
  }

  // Earth aprons cover the Melite fork and the urban junctions.
  {
    const jParts = [];

    // 1. Melite Y-fork gore apron fusing street_of_marble_workers ([-555,-105]->[-495,-170]) & west_melite_street ([-555,-105]->[-365,-220])
    {
      const nLen = 22;
      const nCross = 5;
      const maxD = 34.0;
      const l1 = Math.hypot(-495 - (-555), -170 - (-105));
      const l2 = Math.hypot(-365 - (-555), -220 - (-105));
      const gPos = [], gUvs = [], gIdx = [];
      for (let r = 0; r <= nLen; r++) {
        const d = 1.0 + (r / nLen) * (maxD - 1.0);
        const p1x = -555 + (60 / l1) * d, p1z = -105 + (-65 / l1) * d;
        const p2x = -555 + (190 / l2) * d, p2z = -105 + (-115 / l2) * d;
        // Smoothly taper the far trailing edge (d > 31m) into surrounding dirt so there is zero hard back lip
        const endFade = r === nLen ? -0.26 : (r === nLen - 1 ? 0.03 : 0.090);
        for (let c = 0; c <= nCross; c++) {
          const t = c / nCross;
          const wx = p1x + (p2x - p1x) * t;
          const wz = p1z + (p2z - p1z) * t;
          const wy = heightAt(wx, wz) + endFade;
          gPos.push(wx, wy, wz);
          // Keep u in [0.24..0.76] so road shader renders pure crisp cobbles with zero shoulder dirt strip!
          gUvs.push(0.24 + t * 0.52, d * 0.1);
        }
      }
      const st = nCross + 1;
      for (let r = 0; r < nLen; r++) {
        for (let c = 0; c < nCross; c++) {
          const a = r * st + c, b = a + 1, c_ = (r + 1) * st + c + 1, d_ = (r + 1) * st + c;
          // Verified +Y upward normal: (p2 - p1) × (+d) = +Y!
          gIdx.push(a, b, c_, a, c_, d_);
        }
      }
      const goreGeo = new THREE.BufferGeometry();
      goreGeo.setAttribute('position', new THREE.Float32BufferAttribute(gPos, 3));
      goreGeo.setAttribute('uv', new THREE.Float32BufferAttribute(gUvs, 2));
      goreGeo.setIndex(gIdx);
      goreGeo.computeVertexNormals();
      jParts.push(goreGeo.toNonIndexed());
    }

    // 2. Flush circular junction discs at major urban Y/T forks
    const junctions = [
      [-555, -105, 5.4], // G03 Melite apex
      [-495, -170, 4.8], // Koile Road × street_of_marble_workers
      [218, 62, 5.4],    // Peripatos × Street of the Tripods
      [20, -295, 4.8],   // Street of the Tripods × Kydathenaion Street
      [175, 165, 5.4],   // Peripatos × Olympieion Road
    ];
    for (const [jx, jz, jR] of junctions) {
      const nS = 24;
      const rRing = [0, jR * 0.55, jR, jR + 0.80];
      const pArr = [], uArr = [], iArr = [];
      for (let ri = 0; ri < rRing.length; ri++) {
        const r = rRing[ri];
        const isEdge = ri === rRing.length - 1;
        for (let si = 0; si <= nS; si++) {
          const a = (si / nS) * Math.PI * 2;
          const wx = jx + Math.cos(a) * r, wz = jz + Math.sin(a) * r;
          pArr.push(wx, heightAt(wx, wz) + (isEdge ? -0.22 : 0.092), wz);
          uArr.push(0.28 + (ri / 3) * 0.44, (a * Math.max(2.0, r)) * 0.1);
        }
      }
      const st = nS + 1;
      for (let ri = 0; ri < rRing.length - 1; ri++) {
        for (let si = 0; si < nS; si++) {
          const a = ri * st + si, b = a + 1, c = (ri + 1) * st + si, d = c + 1;
          iArr.push(a, b, c, b, d, c);
        }
      }
      const jGeo = new THREE.BufferGeometry();
      jGeo.setAttribute('position', new THREE.Float32BufferAttribute(pArr, 3));
      jGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uArr, 2));
      jGeo.setIndex(iArr);
      jGeo.computeVertexNormals();
      jParts.push(jGeo.toNonIndexed());
    }
    const jMesh = new THREE.Mesh(mergeGeometries(jParts, false), mats.street);
    jMesh.name = 'athens-road-junction-aprons';
    jMesh.castShadow = false;
    jMesh.userData.castShadow = false;
    jMesh.userData.walkable = true;
    jMesh.receiveShadow = true;
    root.add(jMesh);
  }

  // Reuse the same intersections and shoulder triangles for offline placement.
  if (tripodsSurfaceOnly) {
    root.add(buildRoadVergeStrips(plain));
    return root;
  }

  // Raised weathered stone curb edges along Panathenaic Way, ceremonial avenues, neighborhood lanes & Agora perimeter
  const kerbMat = createWeatheredKerbMaterial();
  const vergeMat = createRoadVergeMaterial();
  const earthPlazaMat = agoraPlazaEarthMaterial();
  root.add(buildRoadCurbs(kerbMat));
  root.add(suburbanVerge(heightAt));
  root.add(buildRoadVergeStrips(vergeMat));
  root.add(buildTripodsAndPeripatosCurbBlocks(kerbMat));
  root.add(buildAgoraPerimeterPaving(mats.ceremonial, kerbMat, earthPlazaMat));
  const peripatosTerrace = buildSouthSlopePeripatosTerrace(mats.ceremonial, kerbMat);
  const steepRoadStairs = buildSteepRoadStairs(kerbMat);
  root.add(peripatosTerrace);
  root.add(steepRoadStairs);

  // Open Classical Eridanos & Ilissos Streams + Agora Great Drain with REAL-TIME GPU PLANAR REFLECTIONS (distance-gated!)
  const panathenaicRoad = ANCIENT_ROADS.find((r) => r.id === 'panathenaic_way');
  const streamCrossings = [panathenaicRoad].filter(Boolean);

  // 1. Eridanos Masonry Canal (W01 & W02): split into East (`x >= -560`, live W01 footbridge planar reflector) and West (`x < -560`,
  //    live W02 Kerameikos aqueduct-pier & house planar reflector!), matched `extraPad = -1.2` -> ZERO cutaway/seam in W01 & live reflections in BOTH W01 & W02!
  {
    const s = ANCIENT_STREAMS.eridanos;
    const eriEastOrigin = [-434.0, heightAt(-434.0, -553.0) + 0.36, -553.0];
    const { material: eriEastMat, reflectorTarget: eriEastRefl } = createRiverWaterMaterial({ usePlanarReflector: true, mode: 'eridanos', reflOrigin: eriEastOrigin });
    eriEastRefl.position.set(eriEastOrigin[0], eriEastOrigin[1], eriEastOrigin[2]);
    eriEastRefl.rotation.x = -Math.PI * 0.5;
    root.add(eriEastRefl);

    const eriWestOrigin = [-686.0, heightAt(-686.0, -666.0) + 0.36, -666.0];
    const { material: eriWestMat, reflectorTarget: eriWestRefl } = createRiverWaterMaterial({ usePlanarReflector: true, mode: 'eridanos', reflOrigin: eriWestOrigin });
    eriWestRefl.position.set(eriWestOrigin[0], eriWestOrigin[1], eriWestOrigin[2]);
    eriWestRefl.rotation.x = -Math.PI * 0.5;
    root.add(eriWestRefl);

    const runs = splitPolylineExcludingRoads(s.pts, streamCrossings, -1.2, 2.0);
    const eastGeos = [];
    const westGeos = [];
    for (const pts of runs) {
      const midX = pts[Math.floor(pts.length * 0.5)][0];
      const geo = buildLevelChannelWaterGeometry(pts, s.width - 0.04, 0.36, 2.2).toNonIndexed();
      if (midX < -540) westGeos.push(geo);
      else eastGeos.push(geo);
    }
    if (eastGeos.length) {
      const meshE = new THREE.Mesh(eastGeos.length === 1 ? eastGeos[0] : mergeGeometries(eastGeos, false), eriEastMat);
      meshE.name = 'stream-eridanos-east';
      meshE.castShadow = false; meshE.userData.castShadow = false; meshE.receiveShadow = false; meshE.userData.receiveShadow = false;
      root.add(meshE);
    }
    if (westGeos.length) {
      const meshW = new THREE.Mesh(westGeos.length === 1 ? westGeos[0] : mergeGeometries(westGeos, false), eriWestMat);
      meshW.name = 'stream-eridanos-west';
      meshW.castShadow = false; meshW.userData.castShadow = false; meshW.receiveShadow = false; meshW.userData.receiveShadow = false;
      root.add(meshW);
    }
  }

  // 2. Pastoral Ilissos River (W07): live GPU planar reflector reflecting REAL opposite-bank cypresses, plane trees & hillside!
  //    (Opaque terrain shader handles wet dark pebble banks -> ZERO floating transparent apron ghosting reeds!)
  {
    const s = ANCIENT_STREAMS.ilissos;
    const iliOrigin = [678.0, heightAt(678.0, 421.0) + 0.145, 421.0];
    const { material: iliMat, reflectorTarget: iliRefl } = createRiverWaterMaterial({ usePlanarReflector: true, mode: 'ilissos', reflOrigin: iliOrigin });
    iliRefl.position.set(iliOrigin[0], iliOrigin[1], iliOrigin[2]);
    iliRefl.rotation.x = -Math.PI * 0.5;
    root.add(iliRefl);

    const mesh = new THREE.Mesh(buildDrapedRibbonGeometry(s.pts, s.width, 0.145, 3.5, false), iliMat);
    mesh.name = 'stream-ilissos';
    mesh.castShadow = false;
    mesh.userData.castShadow = false;
    mesh.receiveShadow = true;
    root.add(mesh);
    addIlissosMargins(root,mesh.geometry.attributes.position,heightAt);
  }

  // 3. Agora Great Drain (W09): level masonry-framed channel + live GPU planar reflector reflecting REAL Tholos & Metroon!
  {
    const s = ANCIENT_STREAMS.greatDrain;
    const drainOrigin = [-401.0, heightAt(-401.0, -372.0) + 0.24, -372.0];
    const { material: drainMat, reflectorTarget: drainRefl } = createRiverWaterMaterial({ usePlanarReflector: true, mode: 'drain', reflOrigin: drainOrigin });
    drainRefl.position.set(drainOrigin[0], drainOrigin[1], drainOrigin[2]);
    drainRefl.rotation.x = -Math.PI * 0.5;
    root.add(drainRefl);

    const drainGeo = buildLevelChannelWaterGeometry(s.pts, s.width + 0.04, 0.24, 3.0);
    const drainMesh = new THREE.Mesh(drainGeo, drainMat);
    drainMesh.name = 'agora-great-drain';
    drainMesh.castShadow = false;
    drainMesh.userData.castShadow = false;
    root.add(drainMesh);
  }

  root.add(buildStreamEmbankments());
  root.add(buildStreetOfTheTripods(frontLight));
  const crossings=buildStreamBridges(kerbMat);
  const agrai=buildAgraiBridge(heightAt);
  crossings.add(agrai.walk);
  root.add(crossings,agrai.frame);
  if (fantasy) root.add(buildIlissosRotundaPrecinct(mats.ceremonial, kerbMat, vergeMat));
  root.add(buildAgoraStonePathsAndRunnels(mats.ceremonial, kerbMat));
  root.add(buildRoadMilestones(kerbMat));

  root.userData.roadStairAudit = {
    streetStairs: steepRoadStairs.userData.stairAudit,
    peripatosStairs: peripatosTerrace.getObjectByName('peripatos-south-slope-stairs')?.userData?.stairAudit || null,
  };

  // Flat ground-hugging roads, curbs, verges, stairs, embankments & small tripods never need
  // directional shadow-map passes — eliminates 213 shadow draw calls with ZERO visual change!
  const sharedPaving=new Set(Object.values(mats));
  root.traverse((obj) => {
    if (obj.isMesh || obj.isInstancedMesh) {
      if(sharedPaving.has(obj.material)&&!obj.geometry.hasAttribute('cartOffset')){
        const offLane=new Float32Array(obj.geometry.attributes.position.count).fill(cartOffset(null,0));
        obj.geometry.setAttribute('cartOffset',new THREE.BufferAttribute(offLane,1));
      }
      obj.castShadow = false;
      obj.userData.castShadow = false;
    }
  });

  return root;
}
