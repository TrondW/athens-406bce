import {whole} from '../core/in-steps.js';
import {declareRole} from '../core/roles.js';
import {fantasy} from '../data/period.js';
import {cutTerrain} from './terrain-holes.js';
import {layGround} from './south-ground-patch.js';
import {nearSouthTerraces} from './south-terraces.js';
import {drainHoles} from './agora-drain.js';
import {klepsydraHoles} from '../arch/klepsydra-plan.js';
import {quarterHoles} from '../city/quarter-rooms.js';
import {homeHole} from './home-site.js';
import {buildPortModel} from './port-model.js';
import {refineHarbours,basinSampler} from './harbour-terrain.js';
import {carveAtticRivers,buildAtticRivers} from './attic-rivers.js';
import {terraceCut,refineNorthTerrain} from './house-terraces.js';
// WebGPU + TSL Georeferenced Attica Terrain (Core 2.4km + Macro 30km), Sculpted 3D Attic Limestone
// Cliff Crag Buttresses & Saronic Gulf Aegean Sea.
// Samples real 4K/2K CC0 Poly Haven photographic PBR maps (`stony_dirt_path` 4K, `marble_cliff_01` 2K,
// plus `flower_scattered_dirt`, `gravel_floor` and canopy and settlement masks = 10 material textures total,
// staying strictly <= 14 fragment texture bindings with CSM/PMREM, well under WebGPU 16-slot limit)
// with dual-scale anti-tiling horizontal-stratified Attic limestone cliffs, rich Mediterranean hillside
// woodland ground cover, worn cart tracks, sharp mountain ridges, and animated Aegean Sea waves.
import * as THREE from 'three/webgpu';
import {mergeVertices,toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
import {bareRock} from '../materials/ground-layers.js';
import {grottoes} from '../arch/north-grottoes.js';
import { slopeWalks } from '../city/peripatos-route.js';
import { hash3, vnoise3 } from '../arch/geom.js';
import {approachTexture, showApproaches, planSpan, originX, originZ} from '../city/house-approaches.js';
import {eridanosBed} from './eridanos-bed.js';
import {cityPlan} from '../city/city-plan.js';
import {terrainSurface} from './ground-dressing.js';
import {terrainTiles} from './terrain-tiles.js';
import {filterStaticCasters} from './tree-batches.js';
import {splitBoulder,weatheredTalus} from './limestone-talus.js';
import {refineLyceum} from './lyceum-terrain.js';
import {refineLongWallTerrain} from './long-wall-terrain.js';
import {ANCIENT_ROADS,ANCIENT_STREAMS,distToPolylineWithTangent,roadTrace,roadWidthAt} from '../city/athens_master_plan.js';
import {groveTexture,groveSpan} from './grove-contact.js';
import {
  color, vec2, vec3, float, texture, positionLocal, positionWorld, normalWorld, cameraPosition, cameraViewMatrix,
  transformNormalByViewMatrix,
  mix, smoothstep, clamp, abs, dot, normalize, pow, sin, cos, min, max, reflect, time,
  fract, floor, step, select,
  mx_noise_float, mx_fractal_noise_float,
} from 'three/tsl';
import { getCoreGrid, heightAt, naturalHeightAt, beforeSouthTerraces, normalAt, slopeAt, SEA_LEVEL } from './athens_heightfield.js';
import { rimDistance } from '../data/summit-survey.js';
import { layRim } from './rim-ground.js';
import { oldPlan } from '../city/city-plan.js';
import { SKY_UNIFORMS } from '../core/webgpu_sky.js';
import {
  buildSeaBathymetryTexture,
  createAegeanSeaOpticalMaterial,
  createRiverWaterMaterial,
  createBasinWaterMaterial,
} from '../core/webgpu_water.js';
import {
  getNodePbrSet, sampleCliffTriplanarPbr, sampleAntiTileGroundPbr,
  sampleStochasticPbr, sampleStochasticColor, applyHorizontalPomUv, heightBlendWeight, voronoiPatchNoise, perturbWorldNormal,
} from '../materials/pbr_textures.js';
import { marbleMaterial } from '../materials/marble.js';
import { mulberry32 } from '../core/rng.js';

/** Smoothstep helper for CPU terrain geometry sculpting. */
function cpuSmoothstep(e0, e1, x) {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

// Shore controls and the DEM are shared with walking and bathymetry.
const macroTerrainElevationAt=heightAt;

// The cliff sculpt displaces steep points in X and Z as well as Y.
// Let slope-side stonework reconstruct just the adjacent terrain faces.
// The height grid is coarser than the Acropolis wall is thick. Bring the two
// rows of vertices nearest its face in under the masonry, one at the level of
// the terrace and one at the foot, so the rock never shows as a row of teeth.
export function wallRow(x,z){
  if(oldPlan||x<-172||x>172||z<-128||z>94)return null;
  const {d,past,foot}=rimDistance(x,z);
  if(past>0||d>=.15||d<=-4.95)return null;
  const l=Math.abs(d),outer=d>-2.6,goal=outer?-.9:-2.85;
  if(l<1e-6)return null;
  const u=(x-foot[0])/d,v=(z-foot[1])/d;
  return {x:foot[0]+u*goal,z:foot[1]+v*goal,y:outer?heightAt(foot[0]+u*2.4,foot[1]+v*2.4):heightAt(foot[0]-u*4,foot[1]-v*4)};
}

export function writeCorePoint(positions,idx,x,z){
  const row=wallRow(x,z);
  if(row){
    positions[idx*3]=row.x;positions[idx*3+1]=row.y;positions[idx*3+2]=row.z;
    return;
  }
  let px = x;
  let pz = z;
  let y = terraceCut(x, z, coreVertex(x, z));
  // The southern terraces have soil of their own over this grid (layGround).
  if (nearSouthTerraces(x, z)) y = beforeSouthTerraces(x, z);

  if (y > 110.0 && y < 152.5) {
    // Geometrically terrace & facet steep Acropolis limestone escarpments directly in the core mesh!
    const acDist = Math.hypot((x + 12) / 215, (z - 4) / 145);
    const theatreDist = Math.hypot((x - 93) * 0.94, z - 104);
    if (acDist < 1.18 && theatreDist > 36.5) {
      const sl = slopeAt(x, z, 2.5);
      const wCliff = cpuSmoothstep(0.26, 0.52, sl)
        * cpuSmoothstep(110.0, 118.0, y)
        * cpuSmoothstep(152.8, 149.2, y)
        // A bank raised for a road is earth. Do not carve it as rock.
        * (x < -170 ? 1 - cpuSmoothstep(.02, .12, heightAt(x, z) - naturalHeightAt(x, z)) : 1);
      if (wCliff > 0.01) {
        // Irregular phase-warped bedding + non-uniform bastions/chimneys synced with sculpt mesh
        const yRel = y - 130.0;
        const dip = x * 0.055 - z * 0.035 + 2.2 * Math.sin(x * 0.017 - 0.5);
        const warp = 1.65 * Math.sin(x * 0.036 + z * 0.028) + 0.85 * Math.cos(x * 0.082 - z * 0.064);
        const yEff = yRel + dip + warp;
        const phi = yEff * 0.21 + 0.34 * Math.sin(yEff * 0.26 + x * 0.022) + 0.20 * Math.cos(yEff * 0.42 - z * 0.026);
        const fl = Math.floor(phi);
        const fr = phi - fl;
        const yStep = y + ((fl + cpuSmoothstep(0.66, 0.97, fr)) - phi) * 4.0;
        const terraceAmt = (0.60 + 0.30 * (0.5 + 0.5 * Math.sin(x * 0.038 - z * 0.028))) * wCliff;
        y = y * (1 - terraceAmt) + yStep * terraceAmt;

        const nrm = normalAt(x, z, 2.5);
        const hLen = Math.hypot(nrm[0], nrm[2]) || 1;
        const outX = nrm[0] / hLen;
        const outZ = nrm[2] / hLen;
        const strike = x * 0.92 + z * 0.39 + Math.sin(yRel * 0.11 + x * 0.03) * 3.8;
        const jut = (Math.sin(strike * 0.085 + 0.7 * Math.sin(strike * 0.031)) * 1.35) * wCliff;
        px += outX * jut;
        pz += outZ * jut;
      }
    }
  }

  positions[idx * 3] = px;
  positions[idx * 3 + 1] = y;
  positions[idx * 3 + 2] = pz;
}

/** Build a PlaneGeometry (XZ) sampled from heightAt(x, z), optionally cutting out an inner square. */
function buildTerrainGridGeometry({ halfExtent, segments, cutoutHalf = 0 }) {
  const N = segments + 1;
  const positions = new Float32Array(N * N * 3);
  const uvs = new Float32Array(N * N * 2);
  const step = (halfExtent * 2) / segments;

  for (let j = 0; j < N; j++) {
    const z = -halfExtent + j * step;
    for (let i = 0; i < N; i++) {
      const x = -halfExtent + i * step;
      const idx = j * N + i;
      if(cutoutHalf>0){
        positions[idx * 3] = x;
        positions[idx * 3 + 1] = macroTerrainElevationAt(x,z);
        positions[idx * 3 + 2] = z;
      }else writeCorePoint(positions,idx,x,z);
      uvs[idx * 2] = i / segments;
      uvs[idx * 2 + 1] = j / segments;
    }
  }

  const indices = [];
  for (let j = 0; j < segments; j++) {
    const cz = -halfExtent + (j + 0.5) * step;
    for (let i = 0; i < segments; i++) {
      const cx = -halfExtent + (i + 0.5) * step;
      if (cutoutHalf > 0 && Math.abs(cx) < cutoutHalf && Math.abs(cz) < cutoutHalf) {
        continue;
      }
      const a = j * N + i;
      const b = a + 1;
      const c = a + N;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** WebGPU/TSL Photographic 2K PBR Attica Biome & Karst Limestone Terrain Material. */
function createAtticaTerrainMaterial() {
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.90,
    metalness: 0.0,
  });
  mat.name = 'attica-terrain-pbr-tsl';

  // 10 material texture bindings (3 stony_dirt_path + 3 rock_boulder_dry + 1 flower_scattered_dirt + 1 gravel_floor + 1 shelter + 1 settlement)
  // (+ CSM/PMREM <= 14 total fragment texture bindings, safely under WebGPU's 16-slot limit!)
  const groundRockPbr = getNodePbrSet('stony_dirt_path');         // 4K lin mean (0.082, 0.050, 0.028)
  const cliffPbr = getNodePbrSet('rock_boulder_dry');             // 2K real CC0 dry weathered limestone rock scan (lin mean 0.401, 0.340, 0.273)
  const flowerDirtPbr = getNodePbrSet('flower_scattered_dirt');   // 2K diff-only lin mean (0.161, 0.086, 0.054)
  const gravelPbr = getNodePbrSet('gravel_floor');                // 2K diff-only lin mean (0.386, 0.260, 0.152)

  // Use `positionLocal` (exact un-rebased ENU coords!) for ALL world-space biomes, rivers, walls & zones so
  // FloatingOrigin rebasing at V8 (`[740,390]`), V7 (`[520,620]`), V5 (`[-654,-34]`) & V9 (`[-785,-895]`) NEVER shifts biomes!
  const wp = positionLocal;
  const nW = normalize(normalWorld);
  const up = clamp(nW.y, 0.0, 1.0);
  const slope = float(1.0).sub(up);

  const dist = cameraPosition.sub(positionWorld).length();
  const fEye = float(1.0).sub(smoothstep(float(24.0), float(92.0), dist));
  const fNear = float(1.0).sub(smoothstep(float(85.0), float(520.0), dist));
  const fDetail = float(1.0).sub(smoothstep(float(280.0), float(2800.0), dist));
  const fMacroBump = float(1.0).sub(smoothstep(float(2500.0), float(18000.0), dist));

  // Non-periodic multi-scale Simplex terrain noise (ZERO sin(x)*cos(z) 450m checkerboard across 30km Attica plain!)
  const nRegional = mx_noise_float(vec3(wp.x.mul(0.00085), wp.y.mul(0.0016), wp.z.mul(0.00085))).mul(0.5).add(0.5);
  const nBasin = mx_noise_float(vec3(wp.x.mul(0.0034).add(nRegional.mul(1.8)), wp.y.mul(0.0045), wp.z.mul(0.0034).sub(nRegional.mul(1.6)))).mul(0.5).add(0.5);
  const nMacro = mx_noise_float(vec3(wp.x.mul(0.015), wp.y.mul(0.022), wp.z.mul(0.015))).mul(0.5).add(0.5);
  const nMid = mx_noise_float(vec3(wp.x.mul(0.085), wp.y.mul(0.030), wp.z.mul(0.085))).mul(0.5).add(0.5);
  // Purely organic domain-warped biome clouds (100% non-periodic at ALL altitudes from 1.5m to 500m V7!)
  const nCloud160 = clamp(nBasin.mul(0.62).add(nRegional.mul(0.38)), 0.0, 1.0);
  const nCloud35 = clamp(nMacro.mul(0.56).add(nMid.mul(0.24)).add(nBasin.mul(0.20)), 0.0, 1.0);
  const vorEdgeFast = abs(mx_noise_float(vec3(wp.x.mul(0.042).add(nMacro.mul(1.4)), float(2.7), wp.z.mul(0.042).sub(nBasin.mul(1.3)))));
  // Derived countryside mosaic signals
  const fieldA = clamp(nBasin.mul(0.58).add(nRegional.mul(0.42)), 0.0, 1.0);
  const fieldB = clamp(nMacro.mul(0.54).add(nBasin.mul(0.46)), 0.0, 1.0);

  // Fast 2D point-to-segment distance helper for lush Eridanos, Ilissos & Kephissos riparian corridors
  const segDist2D = (px, pz, ax, az, bx, bz) => {
    const abx = float(bx - ax);
    const abz = float(bz - az);
    const apx = px.sub(ax);
    const apz = pz.sub(az);
    const t = clamp(apx.mul(abx).add(apz.mul(abz)).div(float((bx - ax) * (bx - ax) + (bz - az) * (bz - az))), 0.0, 1.0);
    const dx = apx.sub(abx.mul(t));
    const dz = apz.sub(abz.mul(t));
    return vec2(dx, dz).length();
  };

  // Analytic distance to Eridanos, Ilissos & Kephissos Plain riparian river corridors across all of Attica!
  const dEridanos = min(
    min(
      segDist2D(wp.x, wp.z, 1180, -920, -68, -523),
      segDist2D(wp.x, wp.z, -68, -523, -690, -670)
    ),
    segDist2D(wp.x, wp.z, -690, -670, -2400, -1180)
  );
  const dIlissos = min(
    min(
      segDist2D(wp.x, wp.z, 2650, -520, 1280, 90),
      segDist2D(wp.x, wp.z, 1280, 90, 540, 480)
    ),
    min(
      segDist2D(wp.x, wp.z, 540, 480, 60, 730),
      segDist2D(wp.x, wp.z, 60, 730, -1550, 1850)
    )
  );
  const dKephissos = min(
    segDist2D(wp.x, wp.z, -1650, -5200, -2250, -1200),
    segDist2D(wp.x, wp.z, -2250, -1200, -2680, 2900)
  );
  const dRiver = min(min(dEridanos, dIlissos), dKephissos);
  const riverWidth = mix(float(78.0), float(290.0), smoothstep(float(900.0), float(2200.0), wp.xz.length()));
  const riparianMask = float(1.0).sub(smoothstep(float(14.0), riverWidth, dRiver.add(nBasin.sub(0.5).mul(110.0)).add(nMid.sub(0.5).mul(26.0))))
    .mul(smoothstep(float(2.5), float(10.0), wp.y))
    .mul(float(1.0).sub(smoothstep(float(140.0), float(185.0), wp.y)));
  const riparianCore = float(1.0).sub(smoothstep(float(6.0), mix(float(28.0), float(95.0), smoothstep(float(900.0), float(2200.0), wp.xz.length())), dRiver.add(nMid.sub(0.5).mul(14.0))))
    .mul(riparianMask);

  // Fast 4-tap Hex/Voronoi Stochastic 4K ground PBR (`stony_dirt_path` — 3-tap stochastic near + 1-tap rotated far)
  // Keep crisp 4K pebbles razor-sharp across V6/V9 foreground & midground (out to 160-420m!) before far octave blend
  // Smooth continuous antiTileBlend (ZERO discontinuous vorPatch.cellId polygon seam lines!)
  const antiTileBlend = clamp(nCloud35.mul(0.20).add(smoothstep(float(160.0), float(420.0), dist).mul(0.80)), 0.0, 1.0);
  const pbrEarth = sampleAntiTileGroundPbr(groundRockPbr, wp, 0.52, 0.095, antiTileBlend, 1.95);

  // True 100% Anti-Tiled Hex-Grid Stochastic foreground ground blending (strictly 8 material texture bindings <= 10!):
  // Replaces ALL raw non-stochastic single-tap `eyeStoneDiff`/`gravelDiff`/`flowerDiff` & `sin*cos` checkerboard patches!
  const detWarp = vec2(nCloud35.sub(0.5).mul(1.8), nMid.sub(0.5).mul(1.8));
  const uvFlower = vec2(wp.x.mul(0.84).sub(wp.z.mul(0.54)), wp.x.mul(0.54).add(wp.z.mul(0.84))).mul(0.58).add(detWarp.mul(0.55));
  const uvGravel = vec2(wp.x.mul(0.62).add(wp.z.mul(0.78)), wp.z.mul(0.62).sub(wp.x.mul(0.78))).mul(0.72).sub(detWarp.mul(0.50));
  const flowerDiff = sampleStochasticColor(flowerDirtPbr.map, uvFlower, { patchScale: 0.98, sharpness: 5.5 });
  const gravelDiff = sampleStochasticColor(gravelPbr.map, uvGravel, { patchScale: 0.98, sharpness: 5.5 });
  const flowerDetail = pow(clamp(flowerDiff.div(vec3(0.161, 0.086, 0.054)), 0.34, 2.05), vec3(1.16));
  const gravelDetail = pow(clamp(gravelDiff.div(vec3(0.386, 0.260, 0.152)), 0.34, 2.05), vec3(1.26));
  // Height proxies derived cleanly from real scan luminance (bright pebbles/leaves = raised, dark soil = low!)
  const gravelHeight = clamp(dot(gravelDiff, vec3(0.299, 0.587, 0.114)).div(float(0.34)), 0.0, 1.0);
  const flowerHeight = clamp(dot(flowerDiff, vec3(0.299, 0.587, 0.114)).div(float(0.16)), 0.0, 1.0);

  // Near-field stochastic micro-grit octave (reuses `groundRockPbr` at calm 1.12/m -> ZERO oatmeal/confetti grain in S06/S10!)
  const fCloseGrit = float(1.0).sub(smoothstep(float(4.0), float(28.0), dist));
  const fMicroDirt = float(1.0).sub(smoothstep(float(48.0), float(165.0), dist));
  const microSt = sampleStochasticPbr(groundRockPbr, vec2(wp.x, wp.z).mul(1.12), {
    rotate: true,
    normalStrength: 0.62,
    sharpness: 5.5,
    patchScale: 1.05,
    dualScale: false,
    pomHeight: 0.0,
  });
  const eyeStoneDiff = pbrEarth.diff;
  const eyeStoneArm = vec3(pbrEarth.ao, pbrEarth.rough, float(0.0));
  const eyeStoneDet = pow(clamp(pbrEarth.diff.div(vec3(0.082, 0.050, 0.028)), 0.38, 1.92), vec3(1.14));
  const eyeStoneAo = clamp(pbrEarth.ao.mul(mix(float(1.0), microSt.ao, fMicroDirt.mul(0.38))), 0.28, 1.0);
  const eyeNormDelta = microSt.normalDelta.mul(float(0.58).add(fCloseGrit.mul(0.24))).mul(fMicroDirt);
  // Pure non-periodic organic pebble patch mask (replaces `sin(0.74x)*cos(0.68z)` checkerboard!)
  const eyePebblePatch = smoothstep(0.28, 0.76, nMid.mul(0.52).add(nCloud35.mul(0.32)).add(nMacro.mul(0.16)));
  const eyeGravelWeight = heightBlendWeight(eyeStoneAo, gravelHeight, eyePebblePatch.mul(0.68), 0.13);
  const eyeFlowerWeight = heightBlendWeight(eyeStoneAo, flowerHeight, smoothstep(0.32, 0.78, nCloud35.mul(0.55).add(nMid.mul(0.45))).mul(0.62), 0.15);
  // Real photoscanned near-field earth/gravel/herb albedo (100% tile-free, calibrated to Attic sunlit soil!)
  const eyePhotoEarth = mix(
    mix(eyeStoneDiff.mul(vec3(1.88, 1.76, 1.50)), gravelDiff.mul(vec3(0.88, 0.90, 0.92)), eyeGravelWeight),
    flowerDiff.mul(vec3(1.18, 1.24, 1.12)),
    eyeFlowerWeight.mul(0.44)
  );

  // Real CC0 dry rock scan (`rock_boulder_dry`) with 2-octave high-freq rock normal (`~4.1m` + `~0.55m`)
  // and pure horizontal side-wall triplanar on steep faces -> ZERO vertical smear on `07`/`08` Acropolis slopes!
  const farMtnFade = smoothstep(float(450.0), float(1800.0), dist);
  const fCliffClose = float(1.0).sub(smoothstep(float(40.0), float(240.0), dist));
  const cliffScale = mix(float(0.24), float(0.045), farMtnFade);
  const pbrCliff = sampleCliffTriplanarPbr(cliffPbr, wp, nW, cliffScale, 1.52);

  const cliffPbrDiff = pbrCliff.diff;
  const cliffPbrRough = pbrCliff.rough;
  const cliffPbrAo = clamp(pbrCliff.ao, 0.62, 1.0);
  const cliffPbrNorm = pbrCliff.normalDelta;
  // Smooth low-contrast normalization (0.76..1.22) kills the dark round lichen "paw-print" spots baked in rock_boulder_dry/diff.jpg!
  const cliffNormRaw = clamp(cliffPbrDiff.div(vec3(0.4011, 0.3401, 0.2733)), 0.76, 1.22);
  const cliffNormModEarly = mix(vec3(1.0), cliffNormRaw, float(0.60).add(fCliffClose.mul(0.20)));
  const pbrCliffCrack = float(0.0);

  // Zero-extra-noise ridged karst crags & fissures derived from reused nRegional/nMacro/nCloud35/nMid!
  const rMtn = float(1.0).sub(abs(nRegional.mul(2.0).sub(1.0)));
  const rBig = float(1.0).sub(abs(nMacro.mul(2.0).sub(1.0)));
  const rFine = float(1.0).sub(abs(nCloud35.mul(2.0).sub(1.0)));
  const karstRidge = mix(rBig.mul(0.65).add(rFine.mul(0.35)), rMtn.mul(0.55).add(rBig.mul(0.45)), farMtnFade);
  const karstFissure = clamp(
    float(1.0).sub(smoothstep(0.10, 0.34, rBig)).mul(0.48)
      .add(float(1.0).sub(smoothstep(0.04, 0.24, vorEdgeFast)).mul(0.26)),
    0.0,
    0.74
  );

  // High-contrast normalized photographic detail + height-blended eye-level Poly Haven scan fidelity (`01`/`11`!)
  const earthDetailBase = pow(clamp(pbrEarth.diff.div(vec3(0.082, 0.050, 0.028)), 0.20, 2.40), vec3(1.42));
  const eyeMicroMix = mix(eyeStoneDet, gravelDetail, eyeGravelWeight);
  const earthDetail = mix(earthDetailBase, earthDetailBase.mul(mix(vec3(1.0), eyeMicroMix, float(0.68))), fEye);
  const groundTexDetail = earthDetail;
  const groundPbrRough = mix(pbrEarth.rough, mix(eyeStoneArm.g, float(0.76), eyeGravelWeight), fEye.mul(0.65));
  const groundPbrAo = mix(pbrEarth.ao, pbrEarth.ao.mul(mix(float(0.50), float(1.14), eyeStoneAo)), max(fEye, fMicroDirt.mul(0.65)).mul(0.86));
  const groundPbrNorm = pbrEarth.normalDelta.add(eyeNormDelta.mul(max(fEye, fMicroDirt.mul(0.68))));

  // Rich photographic Mediterranean summer Attic linear-calibrated palette
  const wetSandCol = color(0x635038);       // Wet shoreline pebbles near sea level
  const sandCol = color(0xb6996c);          // Phaleron / Piraeus warm sandy shore
  const terraRossa = color(0x8e5030);       // Rich iron-oxide Mediterranean Attic terra-rossa clay!
  const dryClay = color(0x96754e);          // Warm ochre compacted clay & sunlit hillsides
  const umberSoil = color(0x4a3520);        // Deep fertile loamy hollows & shaded soil
  const wildGrassOlive = color(0x3a6220);   // Rich Mediterranean olive-emerald wild grass & thyme turf
  const wildGrassGold = color(0x6e7e34);    // Sunlit warm Attic herb & golden meadow grass
  const riparianDeep = color(0x265418);     // Deep emerald-moss Eridanos & Ilissos riparian grass
  const riparianMid = color(0x427428);      // Fertile damp stream-valley grass & reeds
  const garrigueCol = color(0x2c4a1c);      // Rich Mediterranean maquis / kermes oak scrub
  const oliveScrub = color(0x1e3814);       // Lush dark olive-orchard & cypress canopy floor
  const barleyGold = color(0xb6964b);       // Warm golden summer Attica barley / wheat fields
  const dryPhrygana = color(0x52642a);      // Fragrant summer thyme / phrygana maquis
  const urbanEarth = color(0x887458);       // Compacted Agora / Athenian urban stony gravel & earth
  const acropolisSummit = color(0x9d8e75);  // Warm sun-baked dusty buff/ochre-limestone Acropolis plateau (NEVER snow-white!)
  const atticLimestone = color(0x9e917b);   // Warm-grey Attic karst cliff limestone harmonized w/ photogrammetry monoliths
  const karstOchre = color(0x8d7253);       // Warm iron-oxide stained karst ledges
  const karstCrevice = color(0x473d31);     // Natural shadowed limestone crevices (never pitch black!)
  const mountainPale = color(0xa69b8a);     // High dry Penteli / Hymettus / Parnitha pale limestone
  const mountainDark = color(0x4a4337);     // High mountain fractured crag gullies

  // (Procedural smeared purple/yellow ground blobs removed — crisp 3D flowers live in athens_flora.js!)

  // 1. Fertile Attica Countryside & Suburban Patchwork (V7 Aerial + V9 Outer Kerameikos):
  //    Organic Voronoi agricultural plots outside the Themistoclean Wall:
  //    lush dark-green olive orchards, terraced vineyard stripes, golden summer barley fields,
  //    cypress-hedged garden estates, and green-dappled rocky foothills!
  const distCore = wp.xz.length();
  const outsideWall = smoothstep(float(700.0), float(960.0), distCore);
  const nPlain = nCloud160;

  // Base earth & grass substrate (100% smooth C1-continuous signals — ZERO Voronoi cell seams!)
  const smoothOrganicA = clamp(nCloud35.mul(0.52).add(nMacro.mul(0.32)).add(vorEdgeFast.mul(0.16)), 0.0, 1.0);
  const smoothOrganicB = clamp(nMid.mul(0.46).add(float(1.0).sub(nCloud35).mul(0.34)).add(nCloud160.mul(0.20)), 0.0, 1.0);

  let ground = mix(dryClay, terraRossa, smoothstep(0.32, 0.72, smoothOrganicA.mul(0.48).add(nPlain.mul(0.52))).mul(0.60));
  ground = mix(ground, umberSoil, smoothstep(0.54, 0.84, float(1.0).sub(nMid)).mul(0.40));
  const valleyFlowerMask = smoothstep(0.38, 0.74, smoothOrganicB.mul(0.58).add(nMid.mul(0.42))).mul(fNear);
  const valleyTex = mix(groundTexDetail, flowerDetail, valleyFlowerMask.mul(0.56));
  ground = ground.mul(mix(vec3(1.0), valleyTex, float(0.88).mul(fDetail).add(0.12)));

  // Late-summer Attic dry-grass, sun-cured golden ochre & dusty sage-olive mosaic across valleys & Kerameikos (`12`!)
  // Kills uniform saturated green lawn with organic parched ochre patches, dusty bare-earth breaks & olive scrub clumps!
  const grassField = smoothOrganicA.mul(0.38).add(nMacro.mul(0.30)).add(nMid.mul(0.32));
  const lateSummerDry = smoothstep(0.22, 0.78, smoothOrganicB.mul(0.46).add(nCloud35.mul(0.34)).add(nMid.mul(0.20)));
  const kerameikosOchre = mix(color(0x9b8856), color(0xb39d69), smoothstep(0.26, 0.78, nCloud160.mul(0.50).add(nMid.mul(0.50))));
  const kerameikosDust = color(0x8d7658);
  const meadowTone = mix(
    mix(color(0x3a6022), kerameikosOchre, lateSummerDry.mul(0.68)),
    terraRossa,
    smoothstep(0.56, 0.86, smoothOrganicA.mul(0.55).add(float(1.0).sub(nMid).mul(0.45))).mul(0.48)
  );
  const meadowGrass = meadowTone.mul(mix(vec3(1.0), valleyTex, float(0.86)));
  const meadowMask = smoothstep(0.34, 0.70, grassField)
    .mul(smoothstep(0.74, 0.90, up))
    .mul(smoothstep(0.24, 0.68, pbrEarth.ao));
  ground = mix(ground, meadowGrass, meadowMask.mul(0.76));

  // Photographic Classical Mediterranean Attica Basin Patchwork outside the Themistoclean Wall (`21` V8, `22` V5, `24` V7!):
  // Zero grid/tiling at any altitude: rotated domain-warped Classical Attic agricultural estates, terraced olive groves
  // with tree-crown dapple, tilled reddish-terracotta `terra rossa` vineyards with contour furrows, golden summer barley
  // plots, dark cypress/olive hedgerows, silvery maquis scrub & exposed pale limestone karst ridges!
  const rotU1 = wp.x.mul(0.92).sub(wp.z.mul(0.39)).add(nRegional.sub(0.5).mul(620.0)).add(nBasin.sub(0.5).mul(180.0));
  const rotV1 = wp.x.mul(0.39).add(wp.z.mul(0.92)).add(nBasin.sub(0.5).mul(540.0)).sub(nRegional.sub(0.5).mul(220.0));
  const parcelU = rotU1.div(260.0);
  const parcelV = rotV1.div(195.0);
  const pCell = vec2(floor(parcelU), floor(parcelV));
  const pFrac = vec2(fract(parcelU), fract(parcelV));
  const pHash1 = fract(sin(dot(pCell, vec2(127.1, 311.7))).mul(43758.5453));
  const pHash2 = fract(sin(dot(pCell.add(vec2(19.3, 47.1)), vec2(269.5, 183.3))).mul(43758.5453));
  const pHash3 = fract(sin(dot(pCell.add(vec2(71.7, 13.9)), vec2(113.5, 271.9))).mul(43758.5453));
  // Soft organic hedgerow / stone-terrace wall border between Attic estates (faded cleanly on steep hills)
  const pEdgeD = min(min(pFrac.x, float(1.0).sub(pFrac.x)), min(pFrac.y, float(1.0).sub(pFrac.y)));
  const hedgeBorder = float(1.0).sub(smoothstep(float(0.015), float(0.075), pEdgeD))
    .mul(smoothstep(0.24, 0.72, nBasin.mul(0.55).add(pHash3.mul(0.45))))
    .mul(float(1.0).sub(smoothstep(0.08, 0.20, slope)));

  // Aerial olive-grove canopy dapple & tilled vineyard furrow micro-pattern (outer plains only, >1.05km from city center!)
  const orchardDapple = smoothstep(0.34, 0.72, nMacro.mul(0.52).add(nMid.mul(0.48)));
  const furrowCoord = select(pHash2.greaterThan(0.5), rotU1, rotV1);
  const furrowFade = smoothstep(float(1050.0), float(1500.0), distCore);
  const furrowWave = mix(float(0.5), sin(furrowCoord.mul(0.28)).mul(0.5).add(0.5), furrowFade);
  const texModFar = mix(vec3(1.0), groundTexDetail, float(0.42).mul(fDetail).add(0.16));

  // Rich linear-calibrated Attica biome colors (lush olive greens + warm terracotta terra-rossa + golden harvest!)
  const oliveOrchardDeep = mix(color(0x223817), color(0x415628), orchardDapple.mul(0.68).add(pHash2.mul(0.32)))
    .mul(texModFar);
  const sageMaquisCol = mix(color(0x3f4e28), color(0x646c3a), nBasin.mul(0.55).add(nMacro.mul(0.45)))
    .mul(mix(vec3(1.0), valleyTex, float(0.44).mul(fDetail).add(0.14)));
  const vineyardTerraCol = mix(color(0x76472c), color(0x9a603e), furrowWave.mul(0.42).add(pHash3.mul(0.58)))
    .mul(mix(vec3(0.84, 0.88, 0.78), vec3(1.06, 1.00, 0.94), furrowWave.mul(0.60).add(0.25)))
    .mul(texModFar);
  const barleyGoldField = mix(color(0x9a824a), color(0xb4995c), smoothstep(0.22, 0.78, nMacro.mul(0.55).add(pHash2.mul(0.45))))
    .mul(texModFar);
  const karstRidgeField = mix(color(0x8c816c), color(0xa99e88), fieldA)
    .mul(texModFar);
  const cypressHedgeCol = color(0x1b2e13);

  // Smooth parcel-to-parcel Attic countryside mosaic (blended organically with nBasin so parcel borders feel natural!)
  // Bias western Phaleron/Kephissos lowland (`x < -750`) slightly greener/terracotta so `24` V7 left plain matches east Attica!
  const westPlainBias = smoothstep(float(-650.0), float(-1800.0), wp.x).mul(0.18);
  const parcelBiome = clamp(pHash1.mul(0.68).add(nBasin.mul(0.32)).sub(westPlainBias), 0.0, 1.0);
  let plotCol = mix(oliveOrchardDeep, sageMaquisCol, smoothstep(0.22, 0.42, parcelBiome));
  plotCol = mix(plotCol, vineyardTerraCol, smoothstep(0.42, 0.64, parcelBiome).mul(0.88));
  plotCol = mix(plotCol, barleyGoldField, smoothstep(0.70, 0.88, parcelBiome).mul(0.80));
  // Terracotta-ochre Attic `terra rossa` in dry drainage gullies & foothill washes
  const gullyTerraMask = smoothstep(0.54, 0.82, float(1.0).sub(nRegional).mul(0.55).add(nMacro.mul(0.45)))
    .mul(smoothstep(0.03, 0.14, slope));
  plotCol = mix(plotCol, vineyardTerraCol, gullyTerraMask.mul(0.62));
  // Exposed pale Attic limestone karst patches on gentle rocky rises
  plotCol = mix(plotCol, karstRidgeField, smoothstep(0.07, 0.18, slope).mul(smoothstep(0.38, 0.76, fieldA)).mul(0.74));
  // Deep olive/cypress orchard clumps & estate windbreak hedgerows breaking up the plain
  const deepGroveBlotch = smoothstep(0.46, 0.78, nBasin.mul(0.52).add(pHash2.mul(0.48)));
  plotCol = mix(plotCol, oliveOrchardDeep.mul(0.88), deepGroveBlotch.mul(0.52));
  plotCol = mix(plotCol, cypressHedgeCol, hedgeBorder.mul(0.74));
  // Verdant olive/cypress/willow belts along Kephissos, Ilissos & Eridanos across the outer Attica basin!
  const outerRiparianCol = mix(color(0x1e3f15), color(0x3a5d22), orchardDapple).mul(texModFar);
  plotCol = mix(plotCol, outerRiparianCol, riparianMask.mul(0.86));

  // Apply lush Attic countryside outside the Themistoclean Wall down to coastal elevation `1.4..6.2m`
  // (extends full olive/vineyard/maquis patchwork smoothly west of the Long Walls to Phaleron coves in `24` V7!)
  const lowlandAgrMask = outsideWall
    .mul(smoothstep(float(1.4), float(6.2), wp.y))
    .mul(float(1.0).sub(smoothstep(float(155.0), float(235.0), wp.y)))
    .mul(smoothstep(0.68, 0.88, up));
  ground = mix(ground, plotCol, lowlandAgrMask.mul(0.92));

  // 2. Classical Athens urban basin + Kerameikos / Sanctuary fringes:
  //    Lush Mediterranean wild grass & herbs (`#5f6e3c`–`#7a854b`) carpeting outer Kerameikos (V9),
  //    Acropolis gentle ledges (V1), Theatre/Sanctuary fringes (V6), and Agora edges (V3),
  //    broken naturally by worn dusty-ochre footpaths, compacted market earth, rocky pale limestone scree,
  //    and scattered golden/purple wildflower flecks!
  const urbanZone = float(1.0).sub(smoothstep(float(320.0), float(1080.0), distCore));
  const gravelPathMask = smoothstep(0.32, 0.72, smoothOrganicA.mul(0.58).add(nMacro.mul(0.42))).mul(fDetail);
  const urbanTex = mix(earthDetail, gravelDetail, gravelPathMask.mul(0.64));
  let urbanFloor = mix(urbanEarth, color(0x9a886c), gravelPathMask.mul(0.38)).mul(urbanTex);
  urbanFloor = mix(urbanFloor, umberSoil.mul(earthDetail), smoothstep(0.50, 0.82, float(1.0).sub(nMid)).mul(0.44));

  // Exposed stony pale limestone scree & rock outcrops breaking up V1, V6 & V9 earth (smooth continuous edges!)
  const rockOutcropMask = smoothstep(0.56, 0.82, smoothOrganicA.mul(0.55).add(nMid.mul(0.45)))
    .mul(smoothstep(0.08, 0.30, vorEdgeFast))
    .mul(fDetail);
  urbanFloor = mix(urbanFloor, atticLimestone.mul(cliffNormModEarly), rockOutcropMask.mul(0.68));
  // Crisp micro-AO shadow contrast on stony pebbles & compacted earth crevices
  urbanFloor = urbanFloor.mul(mix(float(0.50), float(1.12), groundPbrAo));

  // Sanctuary/parkland masks needed early so urban cart-rut stripes NEVER paint across Ilissos Valley (`21` V8) or Pnyx (`22` V5)!
  const distIlissosPark = vec2(wp.x.sub(605.0).div(295.0), wp.z.sub(315.0).div(210.0)).length();
  const ilissosParkZone = float(1.0).sub(smoothstep(float(0.62), float(1.12), distIlissosPark))
    .mul(smoothstep(float(0.62), float(0.86), up));
  const distPnyxSlope = vec2(wp.x.add(620.0).div(220.0), wp.z.add(40.0).div(185.0)).length();
  const pnyxSlopeZone = float(1.0).sub(smoothstep(float(0.65), float(1.15), distPnyxSlope))
    .mul(smoothstep(float(0.58), float(0.86), up));

  // Non-periodic organic trodden earth paths inside urban lanes (kills periodic sin-stripe banding on S06 upper-left slope!)
  const trackNoise = mx_noise_float(vec3(wp.x.mul(0.048).add(nMacro.mul(1.6)), float(3.1), wp.z.mul(0.048).sub(nMid.mul(1.2))));
  const noRutMask = clamp(float(1.0).sub(max(max(ilissosParkZone, pnyxSlopeZone), outsideWall)), 0.0, 1.0);
  const cartRut = float(1.0).sub(smoothstep(float(0.04), float(0.20), abs(trackNoise)))
    .mul(smoothstep(0.28, 0.72, nMacro))
    .mul(up)
    .mul(fDetail)
    .mul(noRutMask);
  urbanFloor = mix(urbanFloor, urbanFloor.mul(vec3(0.68, 0.62, 0.54)), cartRut.mul(0.42));

  // Keep the entire Classical Agora civic plaza (`x in [-428..-278], z in [-526..-304]`) & Theatre of Dionysus
  // orchestra (`[93, 104]`) strictly compacted warm ochre-limestone earth & fine market gravel (ZERO green golf-course lawn!),
  // while interweaving lush wild grass, dappled olive-moss & dusty footpaths across South Slope, hillsides & Kerameikos!
  const distAgora = vec2(wp.x.add(353.0).div(84.0), wp.z.add(415.0).div(114.0)).length();
  const agoraOpenCenter = float(1.0).sub(smoothstep(float(0.72), float(1.06), distAgora));
  const distOrchestra = vec2(wp.x.sub(93.0), wp.z.sub(104.0)).length();
  const theatreOrchestra = float(1.0).sub(smoothstep(float(24.0), float(38.0), distOrchestra));
  const urbanGrassWeight = float(1.0).sub(agoraOpenCenter.mul(0.96)).mul(float(1.0).sub(theatreOrchestra));

  // Inside the dense walled residential city, keep street verges & house lanes predominantly warm sun-baked
  // compacted Attic ochre-limestone earth & stony gravel (ZERO sterile green golf-course carpet between houses!),
  // concentrating lush dappled olive-moss & meadow grass on sacred hillside parks, Acropolis slopes, Areopagus,
  // Pnyx, Philopappos, riparian valleys & outer Attica countryside!
  const distSouthSlope = vec2(wp.x.sub(85.0).div(225.0), wp.z.sub(142.0).div(105.0)).length();
  const southSlopeWoodland = float(1.0).sub(smoothstep(float(0.65), float(1.18), distSouthSlope))
    .mul(float(1.0).sub(theatreOrchestra))
    .mul(smoothstep(float(0.76), float(0.92), up));
  const distAcropolisSkirt = vec2(wp.x.add(10.0).div(270.0), wp.z.sub(15.0).div(195.0)).length();
  const hillsideParkMask = clamp(
    southSlopeWoodland
      .add(float(1.0).sub(smoothstep(float(0.68), float(1.12), distAcropolisSkirt)).mul(0.78))
      .add(smoothstep(float(0.05), float(0.16), slope).mul(0.55))
      .add(outsideWall.mul(0.85)),
    0.0,
    1.0
  ).mul(float(1.0).sub(agoraOpenCenter.mul(0.98))).mul(float(1.0).sub(theatreOrchestra));

  const lushUrbanGrassMask = smoothstep(0.32, 0.70, smoothOrganicB.mul(0.42).add(nMid.mul(0.34)).add(nMacro.mul(0.24)))
    .mul(smoothstep(0.24, 0.68, pbrEarth.ao))
    .mul(float(1.0).sub(cartRut.mul(0.82)))
    .mul(float(1.0).sub(rockOutcropMask.mul(0.72)))
    .mul(urbanGrassWeight)
    .mul(mix(float(0.42), float(0.86), hillsideParkMask));
  const lushUrbanGrassCol = mix(wildGrassOlive, wildGrassGold, smoothOrganicA.mul(0.55).add(nMid.mul(0.45)))
    .mul(mix(vec3(1.0), mix(earthDetail, flowerDetail, 0.58), float(0.88)));
  urbanFloor = mix(urbanFloor, lushUrbanGrassCol, lushUrbanGrassMask);

  // Rich multi-tone urban residential earth: woven mossy wild grass verges, iron-rich Attic terra-rossa clay washes,
  // pale crushed-limestone gravel scree & deep fertile soil hollows (eliminates flat uniform sandy tan carpet!)
  const residentialEarthMask = urbanZone.mul(float(1.0).sub(hillsideParkMask.mul(0.84))).mul(float(1.0).sub(riparianMask));
  const vergeDirtPatch = smoothstep(0.24, 0.72, eyePebblePatch.mul(0.52).add(nMid.mul(0.48)));
  const vergeTerraPatch = smoothstep(0.42, 0.78, nMacro.mul(0.52).add(float(1.0).sub(nMid).mul(0.48)));
  const vergeMossPatch = smoothstep(0.44, 0.78, smoothOrganicB.mul(0.55).add(nMid.mul(0.45)))
    .mul(urbanGrassWeight).mul(float(1.0).sub(cartRut.mul(0.85)));
  const residentialVergeBase = mix(color(0x765f44), color(0xb09874), smoothstep(0.18, 0.80, smoothOrganicA.mul(0.50).add(nMacro.mul(0.50))))
    .mul(mix(earthDetail, gravelDetail, clamp(eyeGravelWeight.add(0.28), 0.0, 1.0)))
    .mul(mix(float(0.42), float(1.18), groundPbrAo));
  let residentialVergeCol = mix(residentialVergeBase, eyePhotoEarth.mul(mix(float(0.58), float(1.16), groundPbrAo)), fEye.mul(0.64));
  residentialVergeCol = mix(residentialVergeCol, color(0x725b42).mul(eyeStoneDet).mul(mix(float(0.50), float(1.14), eyeStoneAo)), vergeDirtPatch.mul(fEye).mul(0.48));
  residentialVergeCol = mix(residentialVergeCol, terraRossa.mul(earthDetail), vergeTerraPatch.mul(0.52));
  residentialVergeCol = mix(residentialVergeCol, lushUrbanGrassCol, vergeMossPatch.mul(0.58));
  residentialVergeCol = mix(residentialVergeCol, residentialVergeCol.mul(vec3(0.68, 0.62, 0.54)), cartRut.mul(0.44));
  // Preserve hillside/parkland green grass underneath instead of overwriting it with 78% uniform tan!
  urbanFloor = mix(urbanFloor, residentialVergeCol, residentialEarthMask.mul(float(1.0).sub(lushUrbanGrassMask.mul(0.68))).mul(0.72));

  // Rich dappled Mediterranean woodland moss, dry golden meadow & iron-oxide soil pockets on sacred hillsides
  const hillsideMossShade = mix(color(0x314b1e), color(0x4b682a), nMid)
    .mul(mix(vec3(1.0), valleyTex, float(0.80)));
  const hillsideTerraPatch = mix(terraRossa, color(0x886442), nCloud35)
    .mul(mix(vec3(1.0), earthDetail, float(0.82)));
  const dappledMossMask = smoothstep(0.30, 0.68, nCloud35.mul(0.52).add(smoothOrganicA.mul(0.48)))
    .mul(hillsideParkMask)
    .mul(float(1.0).sub(agoraOpenCenter.mul(0.98)))
    .mul(float(1.0).sub(theatreOrchestra));
  const terraSoilMask = smoothstep(0.50, 0.82, float(1.0).sub(nMacro).mul(0.55).add(smoothOrganicB.mul(0.45)))
    .mul(clamp(hillsideParkMask.mul(0.65).add(float(0.28)), 0.0, 1.0))
    .mul(float(1.0).sub(agoraOpenCenter.mul(0.70)))
    .mul(float(1.0).sub(theatreOrchestra));
  urbanFloor = mix(urbanFloor, hillsideMossShade, dappledMossMask.mul(0.74));
  urbanFloor = mix(urbanFloor, hillsideTerraPatch, terraSoilMask.mul(0.54));

  // Calm compacted Agora earth with broad organic trodden lanes (kills speckled gravel carpet in S12!)
  const agoraGravelMix = smoothstep(0.34, 0.78, smoothOrganicA.mul(0.54).add(nMid.mul(0.46)));
  // Pure non-periodic broad Agora earth paths (4-9m compacted clay lanes!)
  const agPathNoiseA = mx_noise_float(vec3(wp.x.mul(0.038).add(nMacro.mul(1.8)), float(2.7), wp.z.mul(0.038).sub(nMid.mul(1.4))));
  const agPathNoiseB = mx_noise_float(vec3(wp.x.mul(0.032).sub(nMid.mul(1.6)), float(6.1), wp.z.mul(0.048).add(nMacro.mul(1.5))));
  const agPathA = float(1.0).sub(smoothstep(float(0.07), float(0.28), abs(agPathNoiseA)));
  const agPathB = float(1.0).sub(smoothstep(float(0.07), float(0.26), abs(agPathNoiseB)));
  const agTrodden = clamp(max(agPathA.mul(0.80), agPathB.mul(0.66)).mul(float(0.64).add(nMid.mul(0.36))), 0.0, 1.0);
  const agDustPool = smoothstep(0.52, 0.84, smoothOrganicB.mul(0.56).add(nMacro.mul(0.44))).mul(float(1.0).sub(agTrodden.mul(0.55)));
  const agoraMacroTone = mix(color(0x7c674c), color(0xbca786), smoothstep(0.18, 0.82, nCloud35.mul(0.58).add(nMacro.mul(0.42))));
  const agoraEarthBase = mix(agoraMacroTone, color(0xb29d7c), agoraGravelMix.mul(0.44))
    .mul(mix(vec3(1.0), mix(earthDetail, gravelDetail, eyeGravelWeight.mul(0.52)), float(0.66)))
    .mul(mix(float(0.68), float(1.12), groundPbrAo));
  let agoraEarthCol = mix(agoraEarthBase, eyePhotoEarth.mul(mix(float(0.72), float(1.10), groundPbrAo)), fEye.mul(0.42));
  // Subtle damp/dusty AO along Great Drain east curb line so curb-to-earth contact feels grounded (kills razor curb seam in S12!)
  const agDrainCurbX = float(-389.6);
  const agDrainContact = float(1.0).sub(smoothstep(float(0.15), float(1.75), abs(wp.x.sub(agDrainCurbX)))).mul(agoraOpenCenter);
  agoraEarthCol = mix(agoraEarthCol, agoraEarthCol.mul(vec3(0.56, 0.50, 0.42)), clamp(agTrodden.mul(0.76).add(agDrainContact.mul(0.44)), 0.0, 0.82));
  agoraEarthCol = mix(agoraEarthCol, color(0xcfbe9e), agDustPool.mul(0.54));
  // Scattered straw/leaf/sherd micro-flecks on the Agora terrain margin (faded cleanly with distance!)
  const agDist = cameraPosition.sub(positionWorld).length();
  const agHi = float(1.0).sub(smoothstep(float(14.0), float(52.0), agDist)).mul(agoraOpenCenter);
  const agCell = floor(vec2(wp.x, wp.z).mul(5.2));
  const agH = fract(sin(dot(agCell, vec2(127.1, 311.7))).mul(43758.5453));
  const agStraw = step(float(0.76), agH).mul(step(agH, float(0.90))).mul(agHi);
  const agSherd = step(float(0.95), agH).mul(agHi);
  agoraEarthCol = mix(agoraEarthCol, color(0xb69a60), agStraw.mul(0.42));
  agoraEarthCol = mix(agoraEarthCol, color(0x9e5636), agSherd.mul(0.55));
  urbanFloor = mix(urbanFloor, agoraEarthCol, agoraOpenCenter.mul(0.92));

  // Warm compacted dusty-ochre beaten earth inside the Theatre of Dionysus dancing orchestra
  const orchestraEarth = color(0x9b825d).mul(mix(vec3(1.0), earthDetail, float(0.84)));
  urbanFloor = mix(urbanFloor, orchestraEarth, theatreOrchestra.mul(0.92));

  ground = mix(ground, urbanFloor, urbanZone.mul(0.90));

  // 2b. Verdant Ilissos & Eridanos Riparian Valley Meadows + Wet Pebble Streambed (`21` V8 Olympieion foreground!):
  //     Restores unmistakably lush Mediterranean emerald-olive river valley banks & stony wet stream core!
  const riparianGrassCol = mix(
    mix(color(0x274d1b), color(0x426628), smoothstep(0.20, 0.78, nMid.mul(0.50).add(smoothOrganicA.mul(0.50)))),
    color(0x637138),
    smoothstep(0.56, 0.86, smoothOrganicB.mul(0.55).add(nCloud35.mul(0.45))).mul(0.42)
  ).mul(mix(vec3(1.0), valleyTex, float(0.78)));
  const riparianDampCol = mix(
    color(0x213c2a),
    mix(color(0x524634), color(0x9a917e), smoothstep(0.45, 0.82, gravelHeight)),
    smoothstep(0.32, 0.76, float(1.0).sub(nMid)).mul(0.56)
  );
  ground = mix(ground, riparianGrassCol, riparianMask.mul(0.84));
  ground = mix(ground, riparianDampCol, riparianCore.mul(0.78));

  // 2b2. Dedicated SE Olympieion / Ilissos Valley Parkland & Glossy Wet Pebble Riparian Banks (V8 & W07 Phaedrus Riverbank!)
  //      Opaque terrain darkening along BOTH banks of the real Ilissos stream `(740,395)->(540,480)` eliminates ALL reed alpha-ghosting!
  const dIlissosCreek = min(
    segDist2D(wp.x, wp.z, 795, 290, 625, 340),
    segDist2D(wp.x, wp.z, 625, 340, 445, 410)
  ).add(nMid.sub(0.5).mul(14.0)).add(nMacro.sub(0.5).mul(22.0));
  const ilissosWaveEdge = mx_noise_float(vec3(wp.x.mul(0.048), float(2.9), wp.z.mul(0.048))).sub(0.5).mul(1.55);
  const dIlissosRiver = min(
    segDist2D(wp.x, wp.z, 960, 290, 740, 395),
    min(
      segDist2D(wp.x, wp.z, 740, 395, 540, 480),
      segDist2D(wp.x, wp.z, 540, 480, 310, 595)
    )
  ).add(ilissosWaveEdge).add(nMid.sub(0.5).mul(0.90)).add(nMacro.sub(0.5).mul(0.60));
  // Symmetrical undulating 0.8-2.0m glossy dark damp mud/sand margin hugging BOTH near AND far Ilissos shorelines (never ruler-straight!)
  const ilissosRiverBankWet = float(1.0).sub(smoothstep(float(4.8), float(7.9), dIlissosRiver));
  const ilissosMeadowBand = float(1.0).sub(smoothstep(float(16.0), float(88.0), dIlissosCreek)).mul(ilissosParkZone);
  const ilissosWetChannel = float(1.0).sub(smoothstep(float(3.5), float(13.5), dIlissosCreek)).mul(ilissosParkZone);

  const ruggedZone = clamp(max(ilissosParkZone, pnyxSlopeZone), 0.0, 1.0);
  const rugScrub = smoothstep(0.32, 0.70, nMacro.mul(0.52).add(nMid.mul(0.48)));
  const rugBedrock = smoothstep(0.54, 0.78, nCloud35.mul(0.55).add(vorEdgeFast.mul(0.45))).mul(float(1.0).sub(ilissosWetChannel));
  const rugTerra = smoothstep(0.46, 0.78, float(1.0).sub(nMacro).mul(0.55).add(nBasin.mul(0.45)));
  const rugScrubCol = mix(color(0x2d481d), color(0x4f622c), nMid).mul(mix(vec3(1.0), valleyTex, float(0.78)));
  const rugBedrockCol = mix(color(0x948976), color(0xb2a792), nMid).mul(mix(cliffNormModEarly, gravelDetail, float(0.50)));
  const rugTerraCol = mix(color(0x7a4e32), color(0x946644), nMid).mul(earthDetail);
  const ilissosLushCol = mix(color(0x2a4f1e), color(0x4b6a2c), nMid.mul(0.55).add(nMacro.mul(0.45))).mul(mix(vec3(1.0), valleyTex, float(0.76)));
  const ilissosStreamBedCol = mix(color(0x1f362b), color(0x4b5542), smoothstep(0.35, 0.80, gravelHeight))
    .mul(mix(vec3(1.0), gravelDetail, float(0.68)));
  let ruggedCol = mix(ground, rugTerraCol, rugTerra.mul(0.64));
  ruggedCol = mix(ruggedCol, rugScrubCol, rugScrub.mul(0.76));
  ruggedCol = mix(ruggedCol, rugBedrockCol, rugBedrock.mul(0.70));
  ruggedCol = mix(ruggedCol, ilissosLushCol, ilissosMeadowBand.mul(0.84));
  ruggedCol = mix(ruggedCol, ilissosStreamBedCol, ilissosWetChannel.mul(0.88));
  ground = mix(ground, ruggedCol, ruggedZone.mul(0.90));
  // Rich dark glossy wet mud & river-pebble margin along BOTH near & far banks of Ilissos (W07!)
  const wetRiverBankCol = mix(color(0x1b150e), color(0x1b2913), smoothstep(0.32, 0.76, nMid.mul(0.60).add(nMacro.mul(0.40))))
    .mul(mix(vec3(1.0), gravelDetail, float(0.88)));
  ground = mix(ground, wetRiverBankCol, ilissosRiverBankWet.mul(0.90));

  // 2c. Keep terrain ground pure organic Attic limestone earth, dry grass & olive-moss (ZERO smeared confetti blobs!)

  // 2d. Broad 35m–160m Macro FBM Biome Clouds (kills ALL subtle ground repetition in V3, V6, V7, V9!):
  //     Sun-bleached limestone dust, dry golden Mediterranean grass, rich olive-green wild herb patches,
  //     dark humic soil near water/hollows, and pale stony karst scree!
  const nonSpecialFloor = float(1.0).sub(theatreOrchestra.mul(0.95));
  const bleachedDustCol = color(0xbba98c).mul(mix(vec3(1.0), gravelDetail, float(0.68)));
  const dryGoldenGrassCol = color(0x837a46).mul(mix(vec3(1.0), valleyTex, float(0.74)));
  const wildHerbOliveCol = color(0x3b5922).mul(mix(vec3(1.0), valleyTex, float(0.76)));
  const humicSoilCol = color(0x473826).mul(mix(vec3(1.0), earthDetail, float(0.72)));
  const karstScreeCol = color(0xa89d8a).mul(mix(vec3(1.0), cliffNormModEarly, float(0.62)));

  const dustCloudMask = smoothstep(0.60, 0.86, nCloud160.mul(0.58).add(nCloud35.mul(0.42)))
    .mul(nonSpecialFloor).mul(0.22);
  const goldGrassCloudMask = smoothstep(0.50, 0.80, nCloud35.mul(0.55).add(float(1.0).sub(nCloud160).mul(0.45)))
    .mul(urbanGrassWeight).mul(smoothstep(0.68, 0.88, up)).mul(mix(float(0.14), float(0.34), hillsideParkMask));
  const herbCloudMask = smoothstep(0.48, 0.80, nMacro.mul(0.52).add(float(1.0).sub(nCloud35).mul(0.48)))
    .mul(urbanGrassWeight).mul(smoothstep(0.60, 0.86, up)).mul(mix(float(0.12), float(0.40), hillsideParkMask));
  const humicCloudMask = smoothstep(0.56, 0.84, float(1.0).sub(nMacro).mul(0.55).add(nCloud35.mul(0.45)))
    .mul(clamp(riparianMask.mul(0.85).add(float(0.28)), 0.0, 1.0))
    .mul(nonSpecialFloor).mul(0.30);
  const screeCloudMask = smoothstep(0.58, 0.84, nCloud160.mul(0.45).add(nMid.mul(0.55)))
    .mul(smoothstep(0.06, 0.24, slope)).mul(nonSpecialFloor).mul(0.42);

  ground = mix(ground, bleachedDustCol, dustCloudMask);
  ground = mix(ground, dryGoldenGrassCol, goldGrassCloudMask);
  ground = mix(ground, wildHerbOliveCol, herbCloudMask);
  ground = mix(ground, humicSoilCol, humicCloudMask);
  ground = mix(ground, karstScreeCol, screeCloudMask);
  // Broad 80m–160m natural sun-baked tonal undulation across the entire Attica basin
  ground = ground.mul(float(0.88).add(nCloud160.mul(0.14)).add(nCloud35.mul(0.10)));

  // Eye-level (< 48m) rich Mediterranean verge & hillside breakup:
  // Vibrant olive-emerald wild grass & thyme turf interwoven with terra-rossa soil pockets & pale crushed limestone grit!
  const eyeDirtReveal = eyePebblePatch.mul(smoothstep(0.32, 0.78, eyeStoneAo)).mul(fEye).mul(float(1.0).sub(riparianCore));
  const eyeVergeSoil = mix(color(0x885638), color(0xa8926e), eyePebblePatch)
    .mul(mix(eyeStoneDet, gravelDetail, float(0.48)))
    .mul(mix(float(0.50), float(1.14), eyeStoneAo));
  const eyeHerbClump = mix(color(0x345e1c), color(0x6c7c32), eyePebblePatch)
    .mul(flowerDetail)
    .mul(mix(float(0.62), float(1.12), eyeStoneAo));
  ground = mix(ground, eyeVergeSoil, eyeDirtReveal.mul(0.24).mul(nonSpecialFloor));
  ground = mix(ground, eyeHerbClump, float(1.0).sub(eyePebblePatch).mul(fEye).mul(urbanGrassWeight).mul(0.58));

  // R43/R44 `[12]` Bold 3x Macro (12–35m) Kerameikos & Suburban Wall-Skirt Ground Breakup (0 extra bindings!):
  // Extended inner reach cleanly to wall foot (`smoothstep(640, 860, distCore)`) so under R44 direct 16.1h sunlight
  // every Kerameikos tomb peribolos, vineyard verge, dusty ochre footpath & pale limestone ridge pops razor-sharp!
  const kerameikosZone = smoothstep(float(640.0), float(860.0), distCore)
    .mul(float(1.0).sub(smoothstep(float(1250.0), float(1650.0), distCore)))
    .mul(float(1.0).sub(smoothstep(float(78.0), float(118.0), wp.y)))
    .mul(smoothstep(float(0.66), float(0.86), up))
    .mul(float(1.0).sub(smoothstep(float(320.0), float(580.0), dist)));
  const kerMacroA = mx_noise_float(vec3(wp.x.mul(0.032), float(1.3), wp.z.mul(0.032))).mul(0.5).add(0.5);
  const kerMacroB = mx_noise_float(vec3(wp.x.mul(0.058), float(4.7), wp.z.mul(0.058))).mul(0.5).add(0.5);
  const kerMicro = mx_noise_float(vec3(wp.x.mul(0.19), float(9.2), wp.z.mul(0.19))).mul(0.5).add(0.5);
  // Broad 4–8m dusty pale-ochre footpaths weaving through Kerameikos tomb plots & along the Themistoclean Wall foot
  const kerTrackA = mx_noise_float(vec3(wp.x.mul(0.026).add(kerMacroA.mul(2.1)), float(2.1), wp.z.mul(0.026).sub(kerMacroB.mul(1.7))));
  const kerTrackB = mx_noise_float(vec3(wp.x.mul(0.044).sub(kerMacroB.mul(1.8)), float(6.4), wp.z.mul(0.044).add(kerMacroA.mul(1.6))));
  const kerPathMask = clamp(
    max(
      float(1.0).sub(smoothstep(float(0.05), float(0.24), abs(kerTrackA))),
      float(1.0).sub(smoothstep(float(0.04), float(0.20), abs(kerTrackB))).mul(0.85)
    ).mul(float(0.65).add(kerMicro.mul(0.35))),
    0.0,
    1.0
  ).mul(kerameikosZone);
  // Bold 12–28m exposed pale-grey Attic limestone ridges & stony cemetery bedrock outcrops (`0xb8ad98` / `0xcbc1ad`)!
  const kerOutcropField = mx_noise_float(vec3(wp.x.mul(0.048).add(kerMacroB.mul(1.2)), float(11.3), wp.z.mul(0.048))).mul(0.5).add(0.5);
  const kerOutcropMask = smoothstep(float(0.46), float(0.72), kerOutcropField.mul(0.66).add(kerMicro.mul(0.34)))
    .mul(float(1.0).sub(kerPathMask.mul(0.55)))
    .mul(kerameikosZone);
  // High-contrast 15–35m late-summer parched straw-gold grass patches vs deep dark olive-thyme scrub hollows!
  const kerOchreMask = smoothstep(float(0.32), float(0.68), kerMacroA.mul(0.60).add(kerMicro.mul(0.40)))
    .mul(float(1.0).sub(kerPathMask.mul(0.45)))
    .mul(kerameikosZone);
  const kerScrubClump = smoothstep(float(0.52), float(0.78), float(1.0).sub(kerOutcropField).mul(0.58).add(kerMacroB.mul(0.42)))
    .mul(float(1.0).sub(kerPathMask.mul(0.85)))
    .mul(float(1.0).sub(kerOutcropMask.mul(0.75)))
    .mul(kerameikosZone);
  // Rich multi-biome Kerameikos cemetery ground: olive-green Mediterranean meadow turf, warm terra-rossa soil, pale limestone ridges & narrow footpaths!
  const kerPathCol = mix(color(0x968262), color(0xab9676), kerMicro).mul(mix(gravelDetail, earthDetail, float(0.34))).mul(mix(float(0.66), float(1.14), groundPbrAo));
  const kerOutcropCol = mix(color(0x8c806c), color(0xa89c86), kerMicro).mul(mix(cliffNormModEarly, gravelDetail, float(0.44))).mul(mix(float(0.62), float(1.14), cliffPbrAo));
  const kerOchreCol = mix(color(0x8c5636), color(0xa88f54), smoothstep(0.20, 0.80, kerMacroB)).mul(mix(gravelDetail, valleyTex, float(0.52))).mul(mix(float(0.74), float(1.12), groundPbrAo));
  const kerScrubCol = mix(color(0x2e541c), color(0x4e6c2a), kerMicro).mul(mix(vec3(1.0), valleyTex, float(0.80)));
  ground = mix(ground, kerOchreCol, kerOchreMask.mul(0.42));
  ground = mix(ground, kerScrubCol, kerScrubClump.mul(0.78));
  ground = mix(ground, kerOutcropCol, kerOutcropMask.mul(0.42));
  ground = mix(ground, kerPathCol, kerPathMask.mul(0.34));

  // R43 `[07]` East Acropolis Shoulder & Upper Flank Breakup behind Odeion of Pericles (0 extra bindings!):
  // Replaces the smooth dark-green moss triangle on the east Acropolis shoulder (`x > 55, y > 92m`) with sun-baked dry
  // straw-ochre grass, exposed pale-grey karst limestone rock ledges, stony ochre trails & patchy dark olive-scrub pockets!
  const distEastShoulder = vec2(wp.x.sub(165.0).div(135.0), wp.z.sub(22.0).div(110.0)).length();
  const eastShoulderZone = float(1.0).sub(smoothstep(float(0.62), float(1.15), distEastShoulder))
    .mul(smoothstep(float(86.0), float(104.0), wp.y))
    .mul(float(1.0).sub(theatreOrchestra));
  const shRockField = mx_noise_float(vec3(wp.x.mul(0.068), wp.y.mul(0.14), wp.z.mul(0.068))).mul(0.5).add(0.5);
  const shPathField = mx_noise_float(vec3(wp.x.mul(0.036).add(nMacro.mul(1.8)), wp.y.mul(0.05), wp.z.mul(0.036)));
  const shDryMask = smoothstep(float(0.22), float(0.72), nMacro.mul(0.52).add(nMid.mul(0.48))).mul(eastShoulderZone);
  const shRockLedgeMask = smoothstep(float(0.44), float(0.72), shRockField.mul(0.65).add(slope.mul(1.4))).mul(eastShoulderZone);
  const shPathMask = float(1.0).sub(smoothstep(float(0.04), float(0.18), abs(shPathField))).mul(eastShoulderZone);
  const shScrubPocket = smoothstep(float(0.60), float(0.84), float(1.0).sub(shRockField).mul(0.58).add(nMid.mul(0.42)))
    .mul(float(1.0).sub(shPathMask.mul(0.85)))
    .mul(eastShoulderZone);
  const shDryGrassCol = mix(color(0xaa955e), color(0xc2ac72), nMid).mul(mix(earthDetail, valleyTex, float(0.48)));
  const shRockLedgeCol = mix(color(0x9a907d), color(0xbfb5a0), nMid).mul(mix(cliffNormModEarly, gravelDetail, float(0.42))).mul(mix(float(0.54), float(1.14), cliffPbrAo));
  const shPathCol = color(0xc5b28e).mul(mix(gravelDetail, earthDetail, float(0.38)));
  const shScrubCol = mix(color(0x364420), color(0x4f5c2d), nMid).mul(mix(vec3(1.0), valleyTex, float(0.76)));
  ground = mix(ground, shDryGrassCol, shDryMask.mul(0.82));
  ground = mix(ground, shScrubCol, shScrubPocket.mul(0.68));
  ground = mix(ground, shRockLedgeCol, shRockLedgeMask.mul(0.88));
  ground = mix(ground, shPathCol, shPathMask.mul(0.82));

  // Dedicated Acropolis Summit Plateau (exact Acropolis ellipse, `wp.y > 126`):
  // R42 `[10]` Richer carved Acropolis bedrock shelves, dusty ochre worn earth & crisp gravel-pebble crevices
  // breaking up the flat cream margins left & right of the Panathenaic Sacred Way — ZERO green lawn!
  const distAcropolis = vec2(wp.x.add(15.0).div(195.0), wp.z.add(10.0).div(115.0)).length();
  const acropolisBedrock = smoothstep(float(124.0), float(136.0), wp.y)
    .mul(float(1.0).sub(smoothstep(float(0.85), float(1.08), distAcropolis)));
  const bedrockLedgeMask = acropolisBedrock.mul(smoothstep(0.24, 0.74, smoothOrganicA.mul(0.52).add(nMid.mul(0.48))));
  const cliffNormMod = cliffNormModEarly;
  const summitFineDetail = mix(earthDetail, gravelDetail, float(0.64));
  const summitRockShelf = smoothstep(float(0.46), float(0.78), mx_noise_float(vec3(wp.x.mul(0.16), wp.y.mul(0.22), wp.z.mul(0.16))).mul(0.5).add(0.5));
  let summitLimestoneCol = mix(
    color(0x9a8668).mul(mix(vec3(1.0), summitFineDetail, float(0.90))),
    atticLimestone.mul(mix(summitFineDetail, cliffNormMod, float(0.58))),
    smoothstep(0.28, 0.74, bedrockLedgeMask.mul(0.55).add(summitRockShelf.mul(0.45)))
  );
  summitLimestoneCol = mix(summitLimestoneCol, color(0x7c6a52).mul(earthDetail), float(1.0).sub(summitRockShelf).mul(smoothstep(0.32, 0.78, nMid)).mul(0.46));
  summitLimestoneCol = summitLimestoneCol.mul(mix(float(0.60), float(1.12), groundPbrAo));
  ground = mix(ground, summitLimestoneCol, acropolisBedrock);

  // 4. Coastal Phaleron / Piraeus fine-grained natural golden Mediterranean beach sand, subtle shell/pebble micro-speckle & coastal dune scrub!
  //    (100% isotropic fine sand grain — ZERO giant corrugated sinusoidal washboard stripes!)
  const coastalZone = smoothstep(float(2100.0), float(3100.0), wp.z)
    .mul(float(1.0).sub(smoothstep(float(12.0), float(28.0), wp.y)));
  const beachMask = max(
    float(1.0).sub(smoothstep(float(0.6), float(6.5), wp.y)),
    coastalZone.mul(0.95),
  );
  const duneRipple = mx_noise_float(vec3(wp.x.mul(0.055), float(2.3), wp.z.mul(0.055))).mul(0.5).add(0.5);
  const sandGrainA = mx_noise_float(vec3(wp.x.mul(1.85), float(5.1), wp.z.mul(1.85))).mul(0.5).add(0.5);
  const sandGrainB = mx_noise_float(vec3(wp.x.mul(4.35).add(wp.z.mul(1.7)), float(9.2), wp.z.mul(4.35).sub(wp.x.mul(1.7)))).mul(0.5).add(0.5);
  const sandGrain = sandGrainA.mul(0.55).add(sandGrainB.mul(0.45));
  const shellPebble = smoothstep(float(0.64), float(0.86), mx_noise_float(vec3(wp.x.mul(0.75), float(8.4), wp.z.mul(0.75))).mul(0.5).add(0.5));
  const duneScrub = smoothstep(float(0.58), float(0.84), nMid.mul(0.55).add(duneRipple.mul(0.45)))
    .mul(smoothstep(float(2.4), float(7.5), wp.y))
    .mul(coastalZone);
  const wetMask = float(1.0).sub(smoothstep(float(0.0), float(0.18).add(duneRipple.mul(0.08)), wp.y)).mul(smoothstep(float(0.94), float(0.995), up));
  let shoreCol = mix(sandCol.mul(0.94), color(0xd6c29a), duneRipple.mul(0.42))
    .mul(float(0.90).add(sandGrain.mul(0.20)))
    .mul(mix(earthDetail, gravelDetail, float(0.62)));
  shoreCol = mix(shoreCol, color(0xb7a688).mul(gravelDetail), shellPebble.mul(0.36));
  shoreCol = mix(shoreCol, mix(color(0x525d30), color(0x7c7b46), duneRipple).mul(valleyTex), duneScrub.mul(0.52));
  shoreCol = mix(shoreCol, shoreCol.mul(vec3(0.66, 0.61, 0.52)), wetMask.mul(0.58));
  ground = mix(ground, shoreCol, beachMask);

  // 5. Distant Penteli / Hymettus / Parnitha / Aegaleo / Lycabettus mountains (`22` V5, `16` V2, `19` V6, `23` V9, `24` V7!):
  //    R48: Authentic warm sun-baked August Attic dusty-ochre/taupe limestone + muted olive-pine maquis slopes
  //    (STRICT linear albedo ceiling <= 0.24 & isotropic non-striped crag relief -> ZERO snow-white Swiss-Alps zebra stripes!)
  const hiMask = smoothstep(float(86.0), float(225.0), wp.y).mul(smoothstep(float(320.0), float(650.0), distCore));
  const farRangeMask = smoothstep(float(1100.0), float(2800.0), dist).mul(hiMask);
  const farNormFade = float(1.0).sub(smoothstep(float(450.0), float(1800.0), dist));

  // Soft isotropic 3D geological ridge/gully relief (NO horizontal `yBed * 0.042` zebra stripes!)
  const mtnCragH = (p) => {
    const r1 = float(1.0).sub(abs(mx_noise_float(p.mul(0.0028).add(vec3(2.1, 1.3, 4.9)))));
    const r2 = mx_noise_float(p.mul(0.0075).add(vec3(8.7, 3.1, 6.2))).mul(0.5).add(0.5);
    return r1.mul(0.58).add(r2.mul(0.42));
  };
  const mStep = float(24.0);
  const mH0 = mtnCragH(wp);
  const mHx = mtnCragH(wp.add(vec3(mStep, float(0.0), float(0.0))));
  const mHy = mtnCragH(wp.add(vec3(float(0.0), mStep, float(0.0))));
  const mHz = mtnCragH(wp.add(vec3(float(0.0), float(0.0), mStep)));
  const mtnKarstNorm = vec3(mH0.sub(mHx), mH0.sub(mHy).mul(0.85), mH0.sub(mHz)).mul(0.58).mul(hiMask).mul(fMacroBump);

  const mtnSunFace = clamp(dot(nW, SKY_UNIFORMS.sunDir).mul(0.85).add(0.24), 0.0, 1.0);
  // Strictly grounded August Attica mountain palette (all sRGB <= 0x847a69 -> linear <= 0.22, ZERO snow-white!)
  const mtnScrubDeep = color(0x212d1a);     // Shaded Aleppo pine & cypress woodland folds
  const mtnScrubDark = color(0x313e23);     // Mediterranean kermes-oak & lentisk olive maquis
  const mtnScrubMid = color(0x4b5332);      // Sun-baked late-summer silver-olive garrigue
  const mtnTerraWash = color(0x694c34);     // Warm Attic dry terra-rossa erosion chutes
  const mtnRidgeRock = color(0x746a5a);     // Sun-baked August Attic dusty ochre-taupe limestone
  const mtnCrestTaupe = color(0x847a69);    // Warm weathered upper grey-taupe limestone crest (NEVER white!)
  const mtnGullyShade = color(0x222922);    // Cool shadowed mountain valleys

  const mtnElevVar = smoothstep(float(160.0), float(460.0), wp.y);
  const mtnScrubClump = smoothstep(0.22, 0.78, nMacro.mul(0.54).add(nMid.mul(0.46)));
  const mtnForestPatch = smoothstep(0.20, 0.80, nBasin.mul(0.56).add(nRegional.mul(0.44)));
  const mtnRockPocket = smoothstep(0.38, 0.78, mH0.mul(0.55).add(nBasin.mul(0.45)));
  const mtnSlopeRock = clamp(
    smoothstep(0.09, 0.28, slope).mul(float(0.48).add(mtnRockPocket.mul(0.52)))
      .add(mtnRockPocket.mul(mtnElevVar).mul(0.38)),
    0.0,
    0.85
  );
  const mtnGullyMask = smoothstep(0.50, 0.82, float(1.0).sub(nBasin).mul(0.55).add(nMacro.mul(0.45)))
    .mul(smoothstep(0.04, 0.16, slope));

  let hiMountain = mix(mtnScrubDeep, mtnScrubDark, mtnForestPatch);
  hiMountain = mix(hiMountain, mtnScrubMid, mtnScrubClump.mul(0.62));
  hiMountain = mix(hiMountain, mtnTerraWash, mtnGullyMask.mul(0.44));
  hiMountain = mix(hiMountain, mix(mtnRidgeRock, mtnCrestTaupe, mtnElevVar.mul(0.65)), mtnSlopeRock.mul(0.80));
  hiMountain = mix(hiMountain, mtnGullyShade, float(1.0).sub(mtnSunFace).mul(0.45));
  // Restrained grounded solar tone (0.68..1.02 — ZERO blown-out white mountain highlights!)
  hiMountain = hiMountain.mul(float(0.68).add(mtnSunFace.mul(0.34)));
  ground = mix(ground, hiMountain, hiMask);

  // 6. Real-Geometry Pale Grey Acropolis Karst Limestone Cliffs:
  //    Strictly mask off distant mountains (`farRangeMask`) & mid-distant gentle hills (`dist > 950m` -> keep olive-grey maquis, ZERO snow scatter!)
  const theatreFlankZone = float(1.0).sub(smoothstep(float(32.0), float(50.0), distOrchestra))
    .mul(smoothstep(float(72.0), float(82.0), wp.z));
  const organicSlope = slope.add(karstRidge.sub(0.5).mul(0.03));
  const farHillExclude = smoothstep(float(850.0), float(1600.0), dist);
  // Restrict fractured karst boulder-rock strictly to steep cliff faces (`slope > 0.34`) outside the rounded
  // Theatre of Dionysus earth-limestone flank (`theatreFlankZone`), which gets its own unified triplanar
  // warm Attic earth-limestone blend below (ZERO dark charcoal cliff streaks & ZERO abrupt gravel seam in S10!)
  const theatreSteepFlank = theatreFlankZone.mul(smoothstep(float(0.03), float(0.18), organicSlope));
  const cliffMask = smoothstep(float(0.34), float(0.50), organicSlope)
    .mul(float(1.0).sub(farRangeMask.mul(0.95)))
    .mul(float(1.0).sub(farHillExclude.mul(0.95)))
    .mul(float(1.0).sub(theatreFlankZone));
  const steepStrataMask = smoothstep(float(0.38), float(0.56), slope);

  // Broad pale Attic limestone cliff beds — ZERO straight line/joint/bedding terms (no R15/R22 tile grid!).
  // R37 upgraded 3-octave ridged/angular Simplex macro relief: hits `08` eye-level (`40–120m`) with crisp fractured
  // crag facets, deep undercut ledge shadowing & strong geological albedo breakup, while staying distance-stable in `07`!
  const cliffMacroFade = float(1.0).sub(smoothstep(float(650.0), float(1350.0), dist)).mul(float(1.0).sub(hiMask.mul(0.95)));
  const cliffPbrFade = float(1.0).sub(smoothstep(float(280.0), float(600.0), dist));
  const nearCliff08 = float(1.0).sub(smoothstep(float(95.0), float(210.0), dist)).mul(cliffMacroFade);
  const macroRockH = (p) => {
    const n1 = mx_noise_float(p.mul(vec3(0.068, 0.145, 0.068)).add(vec3(2.3, 1.1, 4.7)));
    const n2 = mx_noise_float(p.mul(vec3(0.165, 0.310, 0.165)).add(vec3(9.1, 3.7, 6.2)));
    const n3 = mx_noise_float(p.mul(vec3(0.360, 0.620, 0.360)).add(vec3(17.4, 8.3, 12.9)));
    // Pure non-periodic ridged shaping (`1 - |n|`) kills pillowy sine softness -> sharp angular karst crag facets!
    const r1 = float(1.0).sub(abs(n1));
    const r2 = float(1.0).sub(abs(n2));
    const r3 = float(1.0).sub(abs(n3));
    const baseField = n1.mul(0.24).add(r1.mul(r1).mul(0.26)).add(r2.mul(0.24)).add(r3.mul(0.16).mul(float(0.35).add(nearCliff08.mul(0.65))));
    return clamp(baseField.add(0.18), 0.0, 1.0);
  };
  const fdStep = mix(float(1.55), float(0.82), nearCliff08);
  const cMH0 = macroRockH(wp);
  const cMHx = macroRockH(wp.add(vec3(fdStep, float(0.0), float(0.0))));
  const cMHy = macroRockH(wp.add(vec3(float(0.0), fdStep, float(0.0))));
  const cMHz = macroRockH(wp.add(vec3(float(0.0), float(0.0), fdStep)));
  const normGain08 = mix(float(2.55), float(4.25), nearCliff08);
  const cliffMacroNorm = vec3(cMH0.sub(cMHx), cMH0.sub(cMHy).mul(1.32), cMH0.sub(cMHz)).mul(normGain08).mul(cliffMacroFade);
  const cMacroBoss = smoothstep(float(0.56), float(0.84), cMH0);
  const cMacroHollow = float(1.0).sub(smoothstep(float(0.20), float(0.52), cMH0));
  // Real recessed overhang ledge shadow (`cMHy > cMH0` -> rock bulges OUT above!) vs sunlit upper shelf lip (`cMH0 > cMHy`)!
  const cLedgeOverhang = smoothstep(float(0.015), float(0.145), cMHy.sub(cMH0)).mul(cliffMacroFade);
  const cLedgeTopLip = smoothstep(float(0.015), float(0.135), cMH0.sub(cMHy)).mul(cliffMacroFade);
  const cCragCleft = pow(cMacroHollow, float(1.55)).mul(cliffMacroFade);

  const macroRockA = clamp(nCloud160.mul(0.42).add(nMacro.mul(0.58)), 0.0, 1.0);
  const macroRockB = clamp(nCloud35.mul(0.58).add(nMacro.mul(0.42)), 0.0, 1.0);
  const angularFissure = clamp(cCragCleft.mul(0.75).add(cLedgeOverhang.mul(0.55)), 0.0, 1.0);

  // Authentic pale weathered grey + ochre-buff + iron-oxide Acropolis limestone blobs (ZERO dark paw-print spots, ZERO grid lines!)
  const limestoneSunlit = color(0xd2cabd);
  const limestoneMid = color(0x938c80);
  const limestoneOchreBed = color(0xb4956b);
  const limestoneIronBed = color(0x946f49);
  const limestoneDeep = color(0x5d5a53);
  const ironOxidePatch = color(0xa68254);
  const greyLichenPatch = color(0x63684c);
  const waterStreakGrey = color(0x4c4338);

  // R39 Acropolis Geology-Driven Colour Banding + Organic Horizontal Bedding Striations (material-only, ZERO straight CAD lines!):
  // Cream-grey Acropolis karst limestone cap (`yGeo > 132m`) over warmer red-brown Athenian schist/marl lower band (`yGeo < 130m`)!
  const strataWarp = mx_noise_float(wp.mul(vec3(0.032, 0.045, 0.032)).add(vec3(4.1, 1.3, 7.9))).mul(4.8)
    .add(mx_noise_float(wp.mul(vec3(0.095, 0.11, 0.095)).add(vec3(11.3, 2.7, 3.5))).mul(1.6));
  const yGeo = wp.y.add(strataWarp);
  const capLimestoneMask = smoothstep(float(125.0), float(136.0), yGeo);
  const unconformityBand = smoothstep(float(122.0), float(130.0), yGeo)
    .mul(float(1.0).sub(smoothstep(float(130.0), float(137.0), yGeo)));

  // Non-periodic undulating horizontal sedimentary strata (7:1 stretched 3D Simplex -> natural 1.5–4.5m bedding striations!)
  const bedAt = (yCoord) =>
    mx_noise_float(vec3(wp.x.mul(0.018), yCoord.mul(0.42), wp.z.mul(0.018)).add(vec3(1.9, 3.3, 6.1))).mul(0.32)
      .add(mx_noise_float(vec3(wp.x.mul(0.042), yCoord.mul(0.95), wp.z.mul(0.042)).add(vec3(8.4, 1.7, 2.3))).mul(0.18))
      .add(0.5);
  const bed0 = bedAt(yGeo);
  const bedUp = bedAt(yGeo.add(0.42));
  const cliffVertMask = float(1.0).sub(abs(nW.y));
  const bedSlopeY = bed0.sub(bedUp).mul(3.6).mul(cliffVertMask).mul(cliffMacroFade);
  const bedLightBand = smoothstep(float(0.56), float(0.84), bed0);
  const bedDarkSeam = float(1.0).sub(smoothstep(float(0.18), float(0.44), bed0));

  const broadBlob = smoothstep(0.16, 0.84, macroRockA.mul(0.55).add(macroRockB.mul(0.45)));

  // R46 `[19/18]` Sub-Metre Angular Rock Fracture Network strictly on steep cliff walls (ZERO fingerprint UV swirl on rolled-over cliff rim!)
  const fracFade08 = float(1.0).sub(smoothstep(float(175.0), float(360.0), dist)).mul(cliffMacroFade).mul(steepStrataMask);
  const fracWarp = vec3(
    mx_noise_float(wp.mul(0.24).add(vec3(3.1, 7.4, 1.9))),
    mx_noise_float(wp.mul(0.24).add(vec3(11.7, 2.3, 8.6))),
    mx_noise_float(wp.mul(0.24).add(vec3(6.3, 14.1, 4.2)))
  ).mul(0.58);
  const wpFrac = wp.add(fracWarp);
  // Two non-periodic domain-warped intersecting rock joint sets (steep diagonal fractures + stepped bedding cracks)
  const fracFieldA = mx_noise_float(wpFrac.mul(vec3(0.54, 0.36, 0.54)).add(vec3(2.9, 5.1, 13.7)));
  const fracFieldB = mx_noise_float(wpFrac.mul(vec3(0.32, 0.96, 0.32)).add(vec3(19.3, 4.2, 7.8)));
  const crackA = float(1.0).sub(smoothstep(float(0.018), float(0.125), abs(fracFieldA)));
  const crackB = float(1.0).sub(smoothstep(float(0.022), float(0.145), abs(fracFieldB)));
  const rockFracCrack = clamp(max(crackA, crackB.mul(0.58)), 0.0, 1.0).mul(fracFade08);
  // Sharp sub-metre faceted rock heightfield (0.28m FD step) -> real angular stone chips & planar rock facets in `08`!
  const fracFacetH = (p) => {
    const f1 = float(1.0).sub(abs(mx_noise_float(p.mul(vec3(0.68, 1.15, 0.68)).add(vec3(5.3, 9.7, 2.1)))));
    const f2 = float(1.0).sub(abs(mx_noise_float(p.mul(vec3(1.35, 2.10, 1.35)).add(vec3(14.1, 3.8, 11.4)))));
    return f1.mul(f1).mul(0.62).add(f2.mul(0.38));
  };
  const fStep = float(0.28);
  const fH0 = fracFacetH(wpFrac);
  const fHx = fracFacetH(wpFrac.add(vec3(fStep, float(0.0), float(0.0))));
  const fHy = fracFacetH(wpFrac.add(vec3(float(0.0), fStep, float(0.0))));
  const fHz = fracFacetH(wpFrac.add(vec3(float(0.0), float(0.0), fStep)));
  const cliffFracNorm = vec3(fH0.sub(fHx), fH0.sub(fHy).mul(1.22), fH0.sub(fHz))
    .mul(mix(float(2.4), float(3.8), float(1.0).sub(capLimestoneMask)))
    .mul(fracFade08);
  const facetCrest = smoothstep(float(0.46), float(0.82), fH0).mul(fracFade08);
  const blockToneA = smoothstep(float(0.24), float(0.76), mx_noise_float(wpFrac.mul(vec3(0.42, 0.72, 0.42)).add(vec3(8.7, 1.5, 16.2))).mul(0.5).add(0.5));
  const blockToneB = smoothstep(float(0.26), float(0.74), mx_noise_float(wpFrac.mul(vec3(0.78, 1.25, 0.78)).add(vec3(21.4, 6.9, 3.3))).mul(0.5).add(0.5));

  // Upper Cream-Grey Acropolis Limestone Cap vs Lower Fractured Grey-Ochre-Schist Athenian Flysch/Marl Formation!
  // Replaces monotonous smooth chocolate-brown mud with authentic fractured slate-grey / weathered buff / iron-schist blocks!
  let capStone = mix(color(0x888176), color(0xd8d0c0), smoothstep(0.18, 0.82, broadBlob.mul(0.55).add(bedLightBand.mul(0.30)).add(blockToneA.mul(0.15))));
  capStone = mix(capStone, color(0xc2ad8a), smoothstep(0.42, 0.82, macroRockB).mul(0.40));
  let lowerSchist = mix(color(0x69645a), color(0x9a7d5c), smoothstep(0.18, 0.82, blockToneA.mul(0.58).add(bedLightBand.mul(0.42))));
  lowerSchist = mix(lowerSchist, color(0x8d6143), smoothstep(0.36, 0.80, broadBlob.mul(0.52).add(blockToneB.mul(0.48))).mul(0.52));
  lowerSchist = mix(lowerSchist, color(0xb7aa92), smoothstep(0.56, 0.88, blockToneB.mul(0.55).add(facetCrest.mul(0.45))).mul(0.46));
  const cliffBase = mix(lowerSchist, capStone, capLimestoneMask);

  let cliffCol = cliffBase.mul(cliffNormMod).mul(float(0.86).add(broadBlob.mul(0.24)).add(blockToneA.mul(0.10)));
  // Horizontal bedding striations (cream/ochre bed faces + recessed dark bedding planes + geological unconformity!)
  cliffCol = mix(cliffCol, cliffCol.mul(vec3(1.16, 1.13, 1.07)), bedLightBand.mul(0.46).mul(cliffMacroFade));
  cliffCol = mix(cliffCol, cliffCol.mul(vec3(0.58, 0.54, 0.49)), bedDarkSeam.mul(0.44).mul(cliffMacroFade));
  cliffCol = mix(cliffCol, cliffCol.mul(vec3(0.56, 0.50, 0.44)), unconformityBand.mul(0.52));
  // Crisp sub-metre fracture cracks & sunlit angular facet crests (R42 lifted floor `0x463e36` kills ink-black zebra streaks!)
  cliffCol = mix(cliffCol, cliffCol.mul(vec3(1.16, 1.13, 1.08)), facetCrest.mul(0.40));
  cliffCol = mix(cliffCol, color(0x463e36), rockFracCrack.mul(mix(float(0.42), float(0.28), capLimestoneMask)));
  // Craggy macro boss crests, warm sunlit ledge lips, deep crevice/overhang darkening & dark angular clefts!
  cliffCol = mix(cliffCol, cliffCol.mul(vec3(1.22, 1.17, 1.08)), cMacroBoss.mul(float(0.46).add(nearCliff08.mul(0.24))).mul(cliffMacroFade));
  cliffCol = mix(cliffCol, mix(color(0xc2a87e), color(0xa28c68), nMid), cLedgeTopLip.mul(float(0.44).add(nearCliff08.mul(0.24))));
  cliffCol = mix(cliffCol, cliffCol.mul(vec3(0.32, 0.30, 0.28)), cLedgeOverhang.mul(float(0.64).add(nearCliff08.mul(0.26))));
  cliffCol = mix(cliffCol, cliffCol.mul(vec3(0.28, 0.27, 0.25)), cCragCleft.mul(float(0.68).add(nearCliff08.mul(0.24))));

  // Organic ochre crust & dusty grey-olive lichen blotches + soft vertical rainwater/varnish streaks (ZERO straight lines!)
  const ironPatchMask = smoothstep(0.52, 0.84, nCloud35.mul(0.55).add(nMacro.mul(0.45))).mul(0.42);
  const greyLichenMask = smoothstep(0.50, 0.84, float(1.0).sub(nCloud35).mul(0.55).add(nMid.mul(0.45))).mul(0.44);
  cliffCol = mix(cliffCol, ironOxidePatch.mul(cliffNormMod), ironPatchMask);
  cliffCol = mix(cliffCol, greyLichenPatch.mul(cliffNormMod), greyLichenMask);

  const rainCurtain = smoothstep(0.52, 0.84, nCloud35.mul(0.55).add(nMid.mul(0.45)))
    .mul(smoothstep(0.30, 0.74, nMacro))
    .mul(steepStrataMask);
  cliffCol = mix(cliffCol, waterStreakGrey.mul(cliffNormMod), rainCurtain.mul(0.28));
  // R44 `[07/08]` Dry-ochre scree & fractured talus micro-detail woven inside steep dark concave chutes
  // (breaks up the 2 smooth dark-grey vertical shadow chutes on the upper-left cliff of `07` without losing crag depth!)
  const chuteMask = clamp(cMacroHollow.mul(0.65).add(rainCurtain.mul(0.55)), 0.0, 1.0).mul(steepStrataMask).mul(cliffMacroFade);
  const chuteOchreScree = mix(color(0x8e724e), color(0xb2966c), smoothstep(0.25, 0.78, blockToneA.mul(0.55).add(facetCrest.mul(0.45))))
    .mul(cliffNormMod);
  cliffCol = mix(cliffCol, chuteOchreScree, chuteMask.mul(smoothstep(0.28, 0.78, blockToneB.mul(0.60).add(facetCrest.mul(0.40)))).mul(0.56));
  cliffCol = cliffCol.mul(mix(float(0.52), float(1.08), cliffPbrAo));

  // Ledge-top dry-grass, golden Attic summer scrub & dusty pale-sage lichen slope mask on horizontal/gently-sloped rock shelves!
  const ledgeSlopeMask = smoothstep(0.46, 0.78, up).mul(smoothstep(0.20, 0.70, nCloud35.mul(0.50).add(nMid.mul(0.50))));
  const ledgeDryGrassCol = mix(color(0x8e804e), color(0x556032), smoothstep(0.28, 0.74, nMid));
  const ledgeLichenCol = mix(color(0x7c7f5a), color(0x9a8c66), nMacro);
  const shelfScrubCol = mix(ledgeLichenCol, ledgeDryGrassCol, smoothstep(0.30, 0.72, up.mul(0.65).add(nMid.mul(0.35))));
  cliffCol = mix(cliffCol, shelfScrubCol, ledgeSlopeMask.mul(0.86));

  // Exclude distant hills & mountains (`farHillExclude` + `hiMask`) from `talusZone`!
  // Otherwise `nCloud35` (`sin(0.068x)*cos(0.064z)`) paints a 92m pale scree diamond quilt across Mount Hymettus & Penteli in 12!
  const talusZone = smoothstep(float(0.12), float(0.20), organicSlope)
    .mul(float(1.0).sub(smoothstep(float(0.22), float(0.36), organicSlope)))
    .mul(smoothstep(0.30, 0.74, nCloud35.mul(0.55).add(nMid.mul(0.45))))
    .mul(float(1.0).sub(theatreFlankZone))
    .mul(float(1.0).sub(farHillExclude))
    .mul(float(1.0).sub(hiMask));
  const screeFanCol = mix(color(0x9a9180), color(0x7c7466), smoothstep(0.25, 0.75, nMid))
    .mul(mix(gravelDetail, cliffNormMod, float(0.45)))
    .mul(mix(float(0.68), float(1.06), groundPbrAo));
  const groundWithScree = mix(ground, screeFanCol, talusZone.mul(0.52));

  // Unified seamless triplanar warm Attic earth-limestone hillside across the ENTIRE Theatre flank (`P1-4` in S10!):
  // Uses smooth triplanar `cliffNormRaw` (ZERO dark charcoal `cCragCleft`/`bedDarkSeam` streaks AND ZERO abrupt seam to oatmeal gravel!)
  const thSlopeCloud = smoothstep(float(-0.34), float(0.34), mx_noise_float(wp.mul(0.16)));
  const thSlopeFine = smoothstep(float(-0.34), float(0.34), mx_noise_float(wp.mul(0.68).add(vec3(3.1, 1.7, 5.9))));
  const thScrubPocket = smoothstep(0.52, 0.84, thSlopeCloud.mul(0.58).add(thSlopeFine.mul(0.42)));
  const thLimestoneEarth = mix(color(0x9a886b), color(0xc0ae8f), thSlopeCloud.mul(0.62).add(thSlopeFine.mul(0.38)))
    .mul(mix(vec3(1.0), cliffNormRaw, float(0.55)))
    .mul(mix(float(0.84), float(1.08), cliffPbrAo));
  const thUnifiedFlank = mix(thLimestoneEarth, color(0x6e6c45).mul(mix(vec3(1.0), cliffNormRaw, float(0.42))), thScrubPocket.mul(0.28));
  let baseFinalCol = mix(groundWithScree, cliffCol, cliffMask);
  baseFinalCol = mix(baseFinalCol, thUnifiedFlank, theatreSteepFlank.mul(0.94));
  // Apply symmetrical glossy wet dark pebble & mossy mud riverbank AFTER scree/cliff so BOTH near & sloped far banks of W07 Ilissos are unmistakably wet!
  baseFinalCol = mix(baseFinalCol, wetRiverBankCol, ilissosRiverBankWet.mul(0.90));

  // Organic soft low-tide wet caramel swash (`0.00..0.14m` & flat slope `up > 0.95`) -> ZERO abrupt hard dark brown step or dune glare in W10!
  const swashNoise = mx_noise_float(vec3(wp.x.mul(0.018), float(0.8), wp.z.mul(0.018))).mul(0.055)
    .add(mx_noise_float(vec3(wp.x.mul(0.075), float(1.7), wp.z.mul(0.075))).mul(0.025));
  const flatSwashSlope = smoothstep(float(0.95), float(0.995), up);
  const coastalSwash = float(1.0).sub(smoothstep(float(0.005), float(0.14).add(swashNoise), wp.y))
    .mul(smoothstep(float(-2.5), float(-0.02), wp.y))
    .mul(flatSwashSlope);
  const wetSandBase = baseFinalCol.mul(vec3(0.56, 0.50, 0.43));
  const finalCol = mix(baseFinalCol, wetSandBase, coastalSwash.mul(0.76));

  // Gentle macro wind-sculpted beach dune undulation (`0.03..0.09/m` -> zero Nyquist frost!) + close-range sand grain (<165m ONLY!)
  const sandNormFade = float(1.0).sub(smoothstep(float(55.0), float(165.0), dist)).mul(beachMask);
  const duneMacroFade = float(1.0).sub(smoothstep(float(650.0), float(1800.0), dist)).mul(beachMask);
  const duneWaveA = mx_noise_float(vec3(wp.x.mul(0.034), float(2.1), wp.z.mul(0.048))).sub(0.5);
  const duneWaveB = mx_noise_float(vec3(wp.x.mul(0.082).add(wp.z.mul(0.04)), float(5.7), wp.z.mul(0.082))).sub(0.5);
  const sandRippleN = vec3(
    sandGrainA.sub(0.5).mul(0.12).mul(sandNormFade).add(duneWaveA.mul(0.075).add(duneWaveB.mul(0.045)).mul(duneMacroFade)),
    float(0.0),
    sandGrainB.sub(0.5).mul(0.12).mul(sandNormFade).add(duneWaveB.mul(0.075).sub(duneWaveA.mul(0.045)).mul(duneMacroFade)),
  );

  // 7. Distance-stable 5-15m Simplex macro lumps/ledges + undulating horizontal bedding normal + sub-metre fracture facets + 2-octave `rock_boulder_dry`!
  const cliffCombinedNorm = cliffMacroNorm
    .add(vec3(float(0.0), bedSlopeY, float(0.0)))
    .add(cliffFracNorm)
    .add(cliffPbrNorm.mul(fDetail.mul(0.95).add(nearCliff08.mul(0.75)).add(0.48)).mul(cliffPbrFade));

  const groundNormMix = mix(
    groundPbrNorm.mul(fDetail.mul(0.84).add(fNear.mul(0.44)).add(kerameikosZone.mul(0.95)).add(eastShoulderZone.mul(0.70))),
    cliffPbrNorm.mul(fDetail.mul(0.92).add(kerOutcropMask.mul(1.15)).add(shRockLedgeMask.mul(1.15))),
    clamp(bedrockLedgeMask.mul(0.76).add(kerOutcropMask.mul(0.90)).add(shRockLedgeMask.mul(0.88)), 0.0, 1.0)
  ).mul(farNormFade);
  const pbrNormDelta = mix(
    mix(
      groundNormMix.mul(float(1.0).sub(hiMask.mul(0.85))).add(mtnKarstNorm).add(sandRippleN),
      cliffPbrNorm.mul(0.62),
      theatreSteepFlank.mul(0.92)
    ),
    cliffCombinedNorm,
    cliffMask
  );

  // Physically-based grazing-angle normal horizon attenuation on ground slopes (kills parallel horizontal streaking on S07/S05 shoulders & S12 plaza!)
  const terrViewDir = normalize(cameraPosition.sub(wp));
  const terrGrazingAtten = mix(smoothstep(float(0.08), float(0.36), abs(dot(nW, terrViewDir))), float(1.0), cliffMask);
  const nPertW = perturbWorldNormal(nW, pbrNormDelta.mul(terrGrazingAtten), 0.90);

  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  // Shelter follows the same ENU coordinates as the trees, even after
  // an origin change. Keep the red-brown of fallen leaves subtle on
  // exposed ground and attenuate indirect light separately.
  const canopy=texture(groveTexture(),wp.xz.div(groveSpan).add(.5)).r;
  const shelter=canopy.mul(float(1).sub(cliffMask)).mul(float(1).sub(beachMask));
  const duff=vec3(.49,.44,.365).mul(mix(.84,1.07,nMid));
  let groundSurface = finalCol.mul(mix(vec3(1),duff,shelter));
  let footing = float(0), worn = float(0);
  if (showApproaches) {
    // The dirt paths share the ground geometry. Sample local metres, so
    // neither the stair shadows nor the scuffs move when the origin shifts.
    const field=texture(approachTexture(),wp.xz.sub(vec2(originX,originZ)).div(planSpan));
    const inhabited=fNear.mul(float(1).sub(cliffMask)).mul(float(1).sub(beachMask));
    footing=field.r.mul(inhabited);
    const traffic=field.g.mul(inhabited);
    const wear=traffic.mul(mix(.77,1.19,eyeStoneAo));
    worn=smoothstep(.09,.71,wear);
    const rim=smoothstep(.03,.34,wear).mul(float(1).sub(smoothstep(.36,.70,wear)));
    // Pale limestone grit pushed to the edges of the compacted track.
    const grit=color(0xcfb38b).mul(gravelDetail);
    const track=color(0x9c7954).mul(mix(earthDetail,gravelDetail,.21));
    groundSurface=mix(groundSurface,grit,rim.mul(.52));
    groundSurface=mix(groundSurface,track,worn.mul(.83));
    groundSurface=groundSurface.mul(mix(vec3(1),vec3(.56,.49,.42),footing));
  }
  mat.colorNode = groundSurface;
  // Strictly matte dry limestone cliffs (`0.84 - 0.96`), matte distant mountains (`0.94`),
  // AND glossy mirror-wet coastal wave-swash tidal sand (`0.06`) right along Phaleron Bay coves!
  const baseTerrainRough = clamp(
    mix(
      mix(groundPbrRough.mul(0.55).add(0.42), float(0.94), hiMask),
      cliffPbrRough.mul(0.24).add(0.74).add(angularFissure.mul(0.08)).add(rockFracCrack.mul(0.05)),
      cliffMask
    ),
    0.40,
    0.98
  );
  // Strictly matte dry coastal sand (`0.99` -> ZERO grazing specular glare on W10 right sand dune!),
  // restrained damp swash (`0.36..0.44` strictly on flat `y < 0.09m`), and glossy wet dark mud/pebbles (`0.14`)
  // tightly along the actual 1-2m Ilissos shoreline (W07)!
  const dryBeachRough = mix(baseTerrainRough, float(0.99), beachMask.mul(0.99));
  const swashRough = mix(dryBeachRough, float(0.36).add(sandGrain.mul(0.08)), coastalSwash.mul(0.88));
  const creekDryRough = mix(swashRough, float(0.85), ilissosWetChannel.mul(0.85));
  mat.roughnessNode = mix(creekDryRough, float(0.14), ilissosRiverBankWet.mul(0.95)).mul(float(1).sub(worn.mul(.09)));
  const pbrAo = mix(
    float(1.0),
    mix(groundPbrAo, cliffPbrAo.mul(float(1.0).sub(angularFissure.mul(0.54))).mul(float(1.0).sub(rockFracCrack.mul(0.34))), cliffMask),
    farNormFade
  );
  const terrainAo = clamp(
    mix(float(0.52), float(1.0), pbrAo)
      .mul(float(1.0).sub(cliffMask.mul(cMacroHollow).mul(0.42).mul(cliffMacroFade))),
    0.22,
    1.0
  );
  mat.aoNode = terrainAo.mul(float(1).sub(shelter.mul(.31))).mul(float(1).sub(footing.mul(.41)));
  // Subtle Attic sky ambient bounce on steep limestone cliffs (zero emissive blue speckles on wet gravel or dry sand!)
  mat.emissiveNode = finalCol.mul(cliffMask).mul(mix(float(0.024), float(0.046), up)).mul(terrainAo);

  return mat;
}

/** WebGPU/TSL Saronic Gulf / Phaleron Bay Aegean Sea Material backed by exact DEM-baked 512x512 coastline bathymetry. */
function createAegeanSeaMaterial() {
  const bathyTex = buildSeaBathymetryTexture(macroTerrainElevationAt, {
    halfExtent: 15000,
    seaLevel: SEA_LEVEL,
    size: 1537,
  });
  return createAegeanSeaOpticalMaterial(bathyTex, { halfExtent: 15000 });
}

/** Unified optical Mediterranean stream & basin water helper. */
export function createMediterraneanStreamWaterMaterial({ isBasin = false } = {}) {
  return isBasin ? createBasinWaterMaterial({ mode: 'nymphaeum' }) : createRiverWaterMaterial();
}

/**
 * Build a closed-volume, procedurally sculpted stratified Attic limestone rock geometry.
 * Uses quantized horizontal geological bedding shelves + angular fracture plane cuts so
 * every 3D crag buttress and boulder has crisp faceted rock geometry with ZERO open backs
 * or thin floating sheets, fusing 100% seamlessly with the terrain's world-space triplanar limestone shader.
 */
function buildSculptedLimestoneGeometry({ detail = 2, sx = 1.0, sy = 0.60, sz = 0.88, strataSteps = 4.5, seed = 17 } = {}) {
  const baseGeo = new THREE.IcosahedronGeometry(1.0, detail);
  const pos = baseGeo.attributes.position;
  const v = new THREE.Vector3();

  // Deterministic pseudo-random fracture plane normals for crisp angular Attic karst facets
  const rnd = mulberry32(seed);
  const planes = [];
  for (let p = 0; p < 7; p++) {
    const theta = rnd() * Math.PI * 2;
    const phi = Math.acos(2 * rnd() - 1);
    planes.push({
      nx: Math.sin(phi) * Math.cos(theta),
      ny: Math.cos(phi) * 0.72,
      nz: Math.sin(phi) * Math.sin(theta),
      cut: 0.68 + rnd() * 0.24,
    });
  }

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const len = v.length() || 1;
    const dx = v.x / len;
    const dy = v.y / len;
    const dz = v.z / len;

    // Multi-frequency deterministic rock lump displacement
    const n1 = Math.sin(dx * 3.1 + seed * 0.7) * Math.cos(dz * 2.9 - seed * 0.4) * Math.sin(dy * 2.5 + 0.6);
    const n2 = Math.sin(dx * 6.7 - dz * 5.3 + dy * 4.1 + seed) * 0.5;
    let r = 1.0 + n1 * 0.16 + n2 * 0.08;

    // Stepped horizontal geological limestone bedding shelves
    const strataPhase = (dy + dx * 0.10 - dz * 0.08) * strataSteps;
    const strataShelf = Math.sin(strataPhase * Math.PI) * 0.075 + Math.sin(strataPhase * Math.PI * 2.0) * 0.035;
    r += strataShelf * (1.0 - Math.abs(dy) * 0.65);

    // Flatten slightly on top & bottom so ledges stack cleanly and boulders sit solidly in soil
    let px = dx * r * sx;
    let py = dy * r * sy;
    let pz = dz * r * sz;

    // Crisp angular fracture plane bevel cuts (carves sharp karst rock faces!)
    for (let p = 0; p < planes.length; p++) {
      const pl = planes[p];
      const d = (px / sx) * pl.nx + (py / sy) * pl.ny + (pz / sz) * pl.nz;
      if (d > pl.cut) {
        const push = (d - pl.cut) * 0.62;
        px -= pl.nx * push * sx;
        py -= pl.ny * push * sy;
        pz -= pl.nz * push * sz;
      }
    }

    // Tuck underside gently so boulder/crag bottoms seat deep without underside overhangs
    if (py < -sy * 0.48) {
      py = -sy * 0.48 + (py + sy * 0.48) * 0.35;
    }

    pos.setXYZ(i, px, py, pz);
  }

  // Keep the fracture planes on ledges and buttresses. Field stones
  // receive their shared edge normals after the clearance pass.
  baseGeo.computeVertexNormals();
  baseGeo.computeBoundingSphere();
  return baseGeo;
}

/**
 * Build bold, sculpted 3D Attic limestone cliff crag buttresses, layered karst ledges & grounded
 * talus boulders tightly embedded into the Acropolis South, SE, SW, West & North cliffs, plus
 * Areopagus, Pnyx & South Slope grove floors. Uses our unified stratified Attic limestone shader.
 */
/**
 * Shared irregular vertical-columnar Attic karst surface sampler for the Acropolis South & SE Cliff
 * (`x in -32..156, z in 14..92`). Combines monotonic C∞ phase-warped irregular bedding (3.0..7.2m
 * organic bed spacing), explicitly jittered non-uniform columnar bastions & vertical fracture chimneys
 * (±45% spacing & 2.5x width variance — ZERO evenly-spaced pleated curtain!), and smooth broad brow
 * lips so vertical faces stay >=70° with ZERO sawtooth ledge-lip teeth!
 */
const _CLIFF_CHIMNEYS = [
  { pos: -18, w: 3.8, d: 2.30, drift:  0.14 },
  { pos:   4, w: 5.4, d: 2.45, drift: -0.10 },
  { pos:  19, w: 3.1, d: 1.90, drift:  0.12 },
  { pos:  44, w: 6.2, d: 2.60, drift: -0.13 },
  { pos:  62, w: 3.5, d: 2.05, drift:  0.09 },
  { pos:  88, w: 5.0, d: 2.35, drift: -0.11 },
  { pos: 112, w: 3.9, d: 2.00, drift:  0.13 },
  { pos: 138, w: 5.6, d: 2.25, drift: -0.09 },
];
const _CLIFF_BASTIONS = [
  { pos:  -7, w:  7.8, h: 1.95 },
  { pos:  12, w:  5.2, h: 1.45 },
  { pos:  31, w: 10.2, h: 2.35 },
  { pos:  53, w:  6.4, h: 1.75 },
  { pos:  75, w: 10.8, h: 2.20 },
  { pos: 100, w:  8.4, h: 1.85 },
  { pos: 125, w:  9.2, h: 2.00 },
];

// Warped Voronoi joints in the plane of the exposed face. Let adjacent
// limestone blocks erode to different depths, then cut into both sides
// of each joint where the distances to the two nearest centres converge.
function fractureDepth(strike, yRel) {
  const u = .19 * strike - .043 * yRel + .21 * (vnoise3(.22 * strike, .10 * yRel, 47) - .5);
  const v = .26 * yRel - .024 * strike + .16 * (vnoise3(.12 * strike, .22 * yRel, 77) - .5);
  const gx = Math.floor(u), gy = Math.floor(v);
  let near = Infinity, next = Infinity, offset = 0;
  for (let j = gy - 1; j <= gy + 1; j++) {
    for (let i = gx - 1; i <= gx + 1; i++) {
      const x = u - i - (.12 + .76 * hash3(i, j, 880));
      const y = v - j - (.12 + .76 * hash3(i, j, 37));
      const d = x*x + y*y;
      if (d < near) {
        next = near;
        near = d;
        offset = hash3(i, j, 93) - .5;
      } else if (d < next) next = d;
    }
  }
  return .77 * Math.min(1, (next - near) * 4) - .45 + .87 * offset;
}

// The rock below the rest of the circuit wall, continued from the south cliff.
// It stands down where the caves and the southern sculpt have their own faces.
function rimWeight(x, z, baseY, sl) {
  if (oldPlan || x < -146 || x > 170 || z < -122 || z > 66) return 0;
  const {d, past, foot} = rimDistance(x, z);
  if (past > 0 || d < -2 || d > 24) return 0;
  const reach = 9 + 8 * vnoise3(.055 * x, 3, .055 * z);
  const south = cpuSmoothstep(-34, -22, x) * cpuSmoothstep(12, 19, z);
  const caves = Math.min(cpuSmoothstep(5, 8.5, Math.hypot(x - 143, z + 10)),
    foot[1] < -40 ? cpuSmoothstep(-133, -126, x) : cpuSmoothstep(-144, -134, x));
  return cpuSmoothstep(-2, -1, d) * (1 - cpuSmoothstep(reach, reach + 6, d))
    * Math.max(cpuSmoothstep(.22, .42, sl), 1 - cpuSmoothstep(5, 9.5, d)) * cpuSmoothstep(111, 117, baseY) * (1 - south) * caves;
}

export function sampleAcropolisSouthCliffPoint(x, z) {
  return cliffPoint(x, z);
}

function cliffPoint(x, z, rim = false) {
  const x0 = -32, x1 = 156, z0 = 14, z1 = 92;
  const tx = (x - x0) / (x1 - x0);
  const tz = (z - z0) / (z1 - z0);
  // Close to the wall the height grid already climbs to the summit. Read the
  // slope a little further out and carry it up to the masonry.
  let qx = x, qz = z, lift = 0;
  if (rim) {
    const {d, foot} = rimDistance(x, z), near = 4.2;
    if (d < near && Math.abs(d) > .02) {
      qx = foot[0] + (x - foot[0]) / d * near;
      qz = foot[1] + (z - foot[1]) / d * near;
      lift = Math.min(6.2, (near - d) * (.85 + 1.1 * vnoise3(.085 * x, 5, .085 * z)));
    }
  }
  const baseY = heightAt(qx, qz) + lift;
  const sl = slopeAt(qx, qz, 2.0);
  const theatreDist = Math.hypot((x - 93) * 0.94, z - 104);
  const edgeFade = cpuSmoothstep(0.0, 0.06, tx) * cpuSmoothstep(1.0, 0.94, tx)
    * cpuSmoothstep(0.0, 0.06, tz) * cpuSmoothstep(1.0, 0.94, tz);
  const w = rim ? rimWeight(x, z, baseY, sl) : edgeFade
    * cpuSmoothstep(0.24, 0.48, sl)
    * cpuSmoothstep(113.0, 120.0, baseY)
    * cpuSmoothstep(152.8, 149.2, baseY)
    * cpuSmoothstep(36.0, 41.5, theatreDist)
    // Recess the crags into the core above the Peripatos. The retaining
    // wall and its gutter extend beyond the gravel on the uphill side.
    * (z < 62 ? 1 : cpuSmoothstep(4.8, 8.1, distToPolylineWithTangent(x, z, slopeWalks[0].pts).dist));

  const nrm = normalAt(qx, qz, 2.0);
  const hLen = Math.hypot(nrm[0], nrm[2]) || 1;
  const outX = nrm[0] / hLen;
  const outZ = nrm[2] / hLen;

  // The bedding dips gently, with local variations in the joint heights.
  const yRel = baseY - 130.0;
  const dip = x * 0.055 - z * 0.035 + 2.2 * Math.sin(x * 0.017 - 0.5);
  const warp = 1.65 * Math.sin(x * 0.036 + z * 0.028)
    + 0.85 * Math.cos(x * 0.082 - z * 0.064)
    + 0.30 * Math.sin(x * 0.15 + z * 0.12)
    + 2.17 * (vnoise3(.12*x, .23*z, 87) - .5);
  const yEff = yRel + dip + warp;
  const phi = yEff * 0.21
    + 0.34 * Math.sin(yEff * 0.26 + x * 0.022)
    + 0.20 * Math.cos(yEff * 0.42 - z * 0.026);
  const fl = Math.floor(phi);
  const fr = phi - fl;
  const stepRise = cpuSmoothstep(0.66, 0.97, fr);
  const yStep = baseY + ((fl + stepRise) - phi) * 4.3;
  const terraceBlend = .11 + .25 * vnoise3(x*.078, yRel*.081, z*.12);
  const yTerraced = baseY * (1 - terraceBlend) + yStep * terraceBlend;

  // Keep the original large buttresses and deep fissures.
  const strike = x * 0.92 + z * 0.39
    + Math.sin(yRel * 0.10 + x * 0.032) * 3.0
    + Math.cos(x * 0.044 - z * 0.034) * 1.9;
  let chimneyCut = 0;
  for (let k = 0; k < _CLIFF_CHIMNEYS.length; k++) {
    const ch = _CLIFF_CHIMNEYS[k];
    const ad = Math.abs(strike - (ch.pos + yRel * ch.drift)) / ch.w;
    // Crisp flat-walled rock chimney cleft (`1 - smoothstep(0.35, 1.0, ad)`)
    const c = (1.0 - cpuSmoothstep(0.35, 1.05, ad)) * ch.d;
    if (c > chimneyCut) chimneyCut = c;
  }
  let bastionLift = 0;
  for (let k = 0; k < _CLIFF_BASTIONS.length; k++) {
    const b = _CLIFF_BASTIONS[k];
    const ad = Math.abs(strike - b.pos) / b.w;
    // Flat-fronted plateau bastion (`1.0` across center 0..0.64, crisp steep edge drop 0.64..1.05 — NO bulbous wax lobes!)
    const plat = (1.0 - cpuSmoothstep(0.64, 1.06, ad)) * b.h;
    if (plat > bastionLift) bastionLift = plat;
  }
  const grain = .68 * (vnoise3(.82*x + .34*z, .73*yRel, 71) - .5);
  const shear = .68 * (vnoise3(.24*strike, .16*fl, .08*yRel) - .5);
  const relief = .52 + 1.09 * (vnoise3(.12*strike, .084*yRel, 134) - .5);
  const buttress = (bastionLift - .55) * relief - .34 * chimneyCut
    + shear + fractureDepth(strike, yRel) + grain;

  const browBell = cpuSmoothstep(0.40, 0.68, fr) * (1.0 - cpuSmoothstep(0.68, 0.96, fr));
  const lipJut = browBell * 0.78 * terraceBlend;

  // Tuck cleanly -2.8m inside bedrock wherever w == 0 so boundaries merge seamlessly into terrain!
  const proud = -2.8 * (1 - w) + (1.21 + buttress + lipJut) * w;
  return {
    x: x + outX * proud,
    y: baseY * (1 - w) + (yTerraced + buttress * 0.12) * w,
    z: z + outZ * proud,
    w,
    fr,
    isShelf: w > 0.55 && terraceBlend > 0.22 && fr > 0.10 && fr < 0.52,
  };
}

// Plants need the same relaxed triangles as the live cliff. Standalone
// builders may request those faces without building the terrain group.
const cliffByGrid=new WeakMap();
export function southCliffSurface(){
  return cliffByGrid.get(getCoreGrid().data)??buildSouthCliffGeometry();
}

// Geometry shared by the live crags, Cycles studies and diffuse tracer.
// Keep the clipped grid in world space, including its overhang at the foot.
export function buildSouthCliffGeometry() {
  const x0 = -32, x1 = 156, z0 = 14, z1 = 92;
  const segX = 296, segZ = 97;
  const nx = segX + 1, nz = segZ + 1;
  const pos = new Float32Array(nx * nz * 3);
  const uvArr = new Float32Array(nx * nz * 2);
  const weights = new Float32Array(nx * nz);
  const frArr = new Float32Array(nx * nz);

  // Space each column by its run and rise. Uniform steps in plan put up
  // to 6.24 metres of nearly vertical rock between consecutive vertices.
  const distance = new Float64Array(nz);
  const pitch = (z1 - z0) / segZ;
  for (let i = 0; i < nx; i++) {
    const tx = i / segX, x = x0 + tx * (x1 - x0);
    let h = heightAt(x, z0);
    for (let j = 1; j < nz; j++) {
      const y = heightAt(x, z0 + j * pitch);
      distance[j] = distance[j - 1] + pitch + .76 * Math.abs(y - h);
      h = y;
    }
    let k = 1;
    for (let j = 0; j < nz; j++) {
      const u = j / segZ * distance[segZ];
      while (k < segZ && distance[k] < u) k++;
      const t = (u - distance[k - 1]) / (distance[k] - distance[k - 1]);
      const z = z0 + (k - 1 + t) * pitch;
      const tz = (z - z0) / (z1 - z0);
      const idx = j * nx + i;

      const pt = sampleAcropolisSouthCliffPoint(x, z);
      weights[idx] = pt.w;
      frArr[idx] = pt.fr;

      pos[idx * 3] = pt.x;
      pos[idx * 3 + 1] = pt.y;
      pos[idx * 3 + 2] = pt.z;
      uvArr[idx * 2] = tx;
      uvArr[idx * 2 + 1] = tz;
    }
  }

  // Relax projecting lips horizontally and keep the bed heights intact.
  const tmp = new Float32Array(pos.length);
  tmp.set(pos);
  for (let j = 1; j < nz - 1; j++) {
    for (let i = 1; i < nx - 1; i++) {
      const idx = j * nx + i;
      if (weights[idx] < 0.05) continue;
      const fr = frArr[idx];
      if (fr < 0.54 || fr > 0.92) continue;
      const k = idx * 3;
      const kL = (idx - 1) * 3, kR = (idx + 1) * 3;
      const kD = (idx - nx) * 3, kU = (idx + nx) * 3;
      const a = 0.24;
      pos[k]     = tmp[k]     * (1 - a) + (tmp[kL]     + tmp[kR]     + tmp[kD]     + tmp[kU])     * (a * 0.25);
      pos[k + 2] = tmp[k + 2] * (1 - a) + (tmp[kL + 2] + tmp[kR + 2] + tmp[kD + 2] + tmp[kU + 2]) * (a * 0.25);
    }
  }

  const indices = [];
  for (let j = 0; j < segZ; j++) {
    for (let i = 0; i < segX; i++) {
      const a = j * nx + i;
      const b = a + 1;
      const c = a + nx;
      const d = c + 1;
      if (weights[a] < 0.008 && weights[b] < 0.008 && weights[c] < 0.008 && weights[d] < 0.008) continue;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const grid=getCoreGrid().data;
  if(grid)cliffByGrid.set(grid,geo);
  return geo;
}

// One face for each side of the hill the southern sculpt does not cover, on a
// plain grid that keeps only the cells with rock in them.
export function buildRimCliffs() {
  const step = .72, faces = {north: [-134, 126, -122, -34], east: [108, 170, -48, 24], southwest: [-146, -18, 4, 66]};
  const out = {};
  for (const [name, [x0, x1, z0, z1]] of Object.entries(faces)) {
    const n = Math.ceil((x1 - x0) / step), m = Math.ceil((z1 - z0) / step), pts = new Array((n + 1) * (m + 1));
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
      const x = x0 + i * step, z = z0 + j * step;
      // The north and east faces share the corner at x 117.
      if (name === 'north' && x > 117.4 || name === 'east' && z < -34 && x < 116.6) continue;
      const {d, past} = rimDistance(x, z);
      if (past > 0 || d < -2.2 || d > 25) continue;
      const p = pts[j * (n + 1) + i] = cliffPoint(x, z, true);
      if (d < -.8) p.y -= .4 - d;
    }
    // Where a column of the rock meets the wall its top could overshoot and
    // stand up as a thin spike. No point rises far above its neighbours.
    const raw = pts.map(p => p?.y);
    for (let k = 0; k < pts.length; k++) {
      if (!pts[k]) continue;
      const ring = [-1, 1, -n - 1, n + 1, -n - 2, -n, n, n + 2].map(o => raw[k + o]).filter(y => y !== undefined).sort((a, b) => b - a);
      if (ring.length > 2) pts[k].y = Math.min(pts[k].y, ring[2] + .9);
    }
    // The grid is too coarse for an edge: what it makes of one is a crease. Rounded
    // off it gives the swell of the hill; the edges are in the picture and the blocks.
    for (let round = 0; round < 3; round++) {
      const old = pts.map(p => p && [p.x, p.y, p.z]);
      for (let k = 0; k < pts.length; k++) {
        const near = [-1, 1, -n - 1, n + 1].map(o => old[k + o]);
        if (!pts[k] || near.some(q => !q) || rimDistance(old[k][0], old[k][2]).d < 1) continue;
        ['x', 'y', 'z'].forEach((axis, i) => { pts[k][axis] = .4 * old[k][i] + .15 * (near[0][i] + near[1][i] + near[2][i] + near[3][i]); });
      }
    }
    // Toward its foot the relief ran out in low round swellings that lay on the
    // slope like pillows. There the soil covers it, and what is left breaks off.
    for (const p of pts) {
      if (!p || rimDistance(p.x, p.z).d < 4.2) continue;
      const rise = p.y - heightAt(p.x, p.z);
      if (rise > -.2) p.y -= 1.15 * (1 - cpuSmoothstep(.45, 2.3, rise));
    }
    // The skin of a great cave carries its own rock. None of this stands in the hollow.
    for (const c of grottoes) if (c.overhang) for (const p of pts) {
      if (!p) continue;
      const a = p.x - c.x, b = p.z - c.z, u = Math.cos(c.yaw) * a - Math.sin(c.yaw) * b, v = Math.sin(c.yaw) * a + Math.cos(c.yaw) * b;
      if (Math.abs(u) < c.width / 2 + .6 && v > -4.2 && v < 7.5) p.y = Math.min(p.y, heightAt(p.x, p.z) - .5);
    }
    const used = new Map(), pos = [], uv = [], index = [];
    const id = k => {
      if (!used.has(k)) {
        used.set(k, pos.length / 3);
        const p = pts[k];
        pos.push(p.x, p.y, p.z);
        uv.push((p.x + 32) / 188, (p.z - 14) / 78);
      }
      return used.get(k);
    };
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
      const a = j * (n + 1) + i, q = [a, a + 1, a + n + 1, a + n + 2];
      if (q.some(k => !pts[k]) || q.every(k => pts[k].w < .008)) continue;
      const [b, c, e, f] = q.map(id);
      index.push(b, e, c, c, e, f);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(index);
    g.computeVertexNormals();
    out[name] = g;
  }
  return out;
}

// The lie of the drawn ground under each point of a cliff and the height above it,
// for the material: at its foot the rock takes on the soil it comes out of.
// The drawn triangles are stepped and pushed outward here, half a metre off heightAt.
function setFooting(geometry, bare = 0) {
  const p = geometry.attributes.position, out = new Float32Array(4 * p.count), nodes = new Map();
  const point = (i, j) => {
    const k = i * 65536 + j;
    let q = nodes.get(k);
    if (!q) { nodes.set(k, q = [0, 0, 0]); writeCorePoint(q, 0, i * corePitch, j * corePitch); }
    return q;
  };
  const lie = (i, j) => {
    const q = point(i, j);
    if (q.n) return q.n;
    const a = point(i + 1, j), b = point(i - 1, j), c = point(i, j + 1), d = point(i, j - 1);
    const u = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], v = [c[0] - d[0], c[1] - d[1], c[2] - d[2]];
    const n = [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]], l = Math.hypot(...n);
    return q.n = n.map(e => e / l);
  };
  for (let k = 0; k < p.count; k++) {
    const x = p.getX(k), z = p.getZ(k), ci = Math.floor(x / corePitch), cj = Math.floor(z / corePitch);
    let y = heightAt(x, z), n = normalAt(x, z, 2), top = -Infinity;
    for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) for (const t of [[[i, j], [i, j + 1], [i + 1, j]], [[i + 1, j], [i, j + 1], [i + 1, j + 1]]]) {
      const [a, b, c] = t.map(q => point(...q)), D = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
      const s = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / D, r = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / D, w = 1 - s - r;
      if (s < -1e-6 || r < -1e-6 || w < -1e-6) continue;
      const h = s * a[1] + r * b[1] + w * c[1];
      if (h <= top) continue;
      top = y = h;
      const [A, B, C] = t.map(q => lie(...q));
      n = [0, 1, 2].map(e => s * A[e] + r * B[e] + w * C[e]);
    }
    out.set([n[0], n[1], n[2], p.getY(k) - y + bare], 4 * k);
  }
  geometry.setAttribute('footing', new THREE.BufferAttribute(out, 4));
}

// Where a hard bed breaks, blocks of it stand out of the slope: split limestone
// with blunt arrises, wider than tall, lying with the beds and half sunk in. Each
// has some hundred faces of its own; the cliff mesh is too coarse to carry an edge.
// They stand in groups and rows, not evenly. Placing conjectural.
export function buildCliffBlocks(cliff, seed) {
  const p = cliff.attributes.position, n = cliff.attributes.normal, pos = [], index = [], taken = [];
  const shapes = [0, 1, 2, 3].map(q => {
    const ico = mergeVertices(new THREE.IcosahedronGeometry(1, 3).deleteAttribute('uv').deleteAttribute('normal')), v = new THREE.Vector3(), a = ico.attributes.position, cuts = [];
    for (let i = 0; i < 11; i++) { const e = hash3(i, q, 31) * 6.283, h = hash3(i, q, 47) * 2 - 1, s = Math.sqrt(1 - h * h); cuts.push([new THREE.Vector3(Math.cos(e) * s, h, Math.sin(e) * s), .56 + .24 * hash3(i, q, 59)]); }
    for (let i = 0; i < a.count; i++) {
      v.fromBufferAttribute(a, i);
      for (const [c, d] of cuts) { const o = v.dot(c) - d; if (o > 0) v.addScaledVector(c, -o); }
      v.multiplyScalar(1 + .03 * (vnoise3(4 * v.x + 9 * q, 4 * v.y, 4 * v.z) - .5));
      a.setXYZ(i, v.x, v.y, v.z);
    }
    return ico;
  });
  for (let k = 0; k < p.count; k++) {
    const x = p.getX(k), y = p.getY(k), z = p.getZ(k), up = n.getY(k), a = hash3(k, seed, 5);
    if (up > .86 || up < .12) continue;
    const {d, past} = rimDistance(x, z);
    if (past > 0 || d < 1.6 || y < heightAt(x, z) - .35) continue;
    // A bed crops out along a height that rises and falls slowly along the hill.
    const bed = y / 3.4 + 1.6 * vnoise3(x * .045, 3, z * .045), near = Math.abs(bed - Math.round(bed)) * 2;
    if (a > .30 * cpuSmoothstep(.55, .15, near) * cpuSmoothstep(.44, .62, vnoise3(x * .13, 7, z * .13))) continue;
    const s = .42 + .95 * hash3(k, seed, 17) ** 2;
    // Walks, caves and their forecourts stay free.
    if (slopeWalks.some(w => distToPolylineWithTangent(x, z, w.pts).dist < w.width / 2 + .7 + s) || grottoes.some(c => Math.hypot(x - c.x, z - c.z) < (c.width ?? 4) / 2 + 4.5 + s)) continue;
    if (taken.some(([u, v, w]) => Math.hypot(u - x, v - z) < .62 * (s + w))) continue;
    taken.push([x, z, s]);
    const shape = shapes[Math.floor(hash3(k, seed, 23) * 4)], b = shape.attributes.position, first = pos.length / 3;
    const l = Math.hypot(n.getX(k), n.getZ(k)) || 1, ox = n.getX(k) / l, oz = n.getZ(k) / l, turn = .7 * (hash3(k, seed, 29) - .5), c = Math.cos(turn), e = Math.sin(turn), dip = .16 * (hash3(k, seed, 37) - .5);
    const wide = s * (1.15 + .6 * hash3(k, seed, 41)), tall = s * (.62 + .3 * hash3(k, seed, 43)), deep = s * .85, back = .32 * deep,
      // The front lies back with the hill. Upright, one looks from the foot under every block, and its shaded belly reads as a hole.
      lie = .85 * Math.min(1.7, up / Math.sqrt(1 - up * up));
    for (let i = 0; i < b.count; i++) {
      const u = b.getX(i) * wide, h = b.getY(i) * tall + dip * u, o = b.getZ(i) * deep, U = c * u - e * o, O = e * u + c * o - back - lie * h;
      pos.push(x + oz * U + ox * O, y - .10 * tall + h, z - ox * U + oz * O);
    }
    for (const i of shape.index.array) index.push(first + i);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2).map((_, i) => i % 2 ? (pos[(i - 1) / 2 * 3 + 2] - 14) / 78 : (pos[i / 2 * 3] + 32) / 188), 2));
  g.setIndex(index);
  const split = toCreasedNormals(g, .42); // flat faces, hard edges
  split.userData.blocks = taken.length;
  return split;
}

function buildAcropolisCliffCrags() {
  const group = new THREE.Group();
  group.name = 'attic-limestone-cliff-crags';

  const rnd = mulberry32(4061993);
  const karstMat = marbleMaterial({ variant: 'limestone', seed: 4.06 });

  // Use the coarse, unweathered stone as the placement envelope.
  const ledgeGeo = buildSculptedLimestoneGeometry({ detail: 2, sx: 1.24, sy: 0.54, sz: 0.92, strataSteps: 4.5, seed: 31 });
  const buttressGeo = buildSculptedLimestoneGeometry({ detail: 2, sx: 0.96, sy: 0.78, sz: 0.86, strataSteps: 3.8, seed: 73 });
  const boulderGeo = buildSculptedLimestoneGeometry({ detail: 1, sx: 0.92, sy: 0.58, sz: 0.84, strataSteps: 2.6, seed: 109 });

  const heroLedges = [];
  const fastLedges = [];
  const heroButtresses = [];
  const fastButtresses = [];
  const boulders = [];

  // Strict monument, Theatre seating, Odeion, Sanctuary court & road clearance check
  const isClearForCrag = (wx, wz) => {
    // Theatre of Dionysus seating & orchestra (stay strictly uphill/clear of timber ikria!)
    if (Math.hypot(wx - 95, wz - 108) < 45.5) return false;
    // Odeion of Pericles footprint + margin
    if (wx > 128 && wx < 228 && wz > 72 && wz < 172) return false;
    // Sanctuary of Dionysus paved court
    if (wx > 70 && wx < 148 && wz > 130 && wz < 204) return false;
    // Asclepieion terrace
    if (Math.hypot(wx + 31, wz - 71) < 25) return false;
    // Propylaea & West Panathenaic ramp
    if (wx > -238 && wx < -134 && wz > -56 && wz < 10) return false;
    // Athena Nike summit temple
    if (Math.hypot(wx + 159.4, wz + 3.2) < 15 && heightAt(wx, wz) > 136) return false;
    // Erechtheion & North summit temples
    if (Math.hypot(wx + 23, wz + 65) < 30) return false;
    return true;
  };

  /**
   * Place a sculpted limestone crag deeply embedded into a cliff face (45-60% buried inside mountain
   * along inward slope normal so ZERO edges float and horizontal strata step organically out of the rock!).
   */
  const addEmbeddedCrag = (wx, wz, {
    kind = 'ledge',
    bedding = null,
    scaleX = 8.5,
    scaleY = 4.8,
    scaleZ = 7.2,
    inwardSink = 0.42,
    vertSink = 0.24,
    lean = 0, roll = 0,
    maxTop = 149.2,
    minSlope = 0.07,
    castShadow = false,
  } = {}) => {
    if (!isClearForCrag(wx, wz)) return;
    const sl = slopeAt(wx, wz, 2.5);
    if (sl < minSlope) return;

    const [nx, ny, nz] = normalAt(wx, wz, 3.0);
    const hLen = Math.hypot(nx, nz) || 1.0;
    const outX = nx / hLen;
    const outZ = nz / hLen;

    // Push crag center INWARD into the mountain so the back half is 100% seated inside bedrock!
    const px = wx - outX * scaleZ * inwardSink;
    const pz = wz - outZ * scaleZ * inwardSink;
    const wy = heightAt(wx, wz);

    // Align broad face roughly along cliff contour with organic geological variation
    const yaw = Math.atan2(outX, outZ) + (rnd() - 0.5) * 0.55;
    const tiltX = (rnd() - 0.5) * 0.08 + lean;
    const tiltZ = (rnd() - 0.5) * 0.10 + roll;

    const halfH = scaleY * (kind === 'ledge' ? 0.54 : 0.78);
    const py = Math.min(wy - halfH * vertSink, maxTop - halfH);

    // On the steep SW face, lay the broad bed along the dip of the
    // cliff. Keep the same random draws for the remaining outcrops.
    const entry = bedding ? {
      x:wx, y:wy-bedding.sink, z:wz, rx:bedding.dip, ry:Math.atan2(outX,outZ), rz:0,
      sx:bedding.width, sy:bedding.thickness, sz:bedding.length, order:'YXZ',
    } : { x: px, y: py, z: pz, rx: tiltX, ry: yaw, rz: tiltZ, sx: scaleX, sy: scaleY, sz: scaleZ };
    if (kind === 'ledge') {
      if (castShadow) heroLedges.push(entry);
      else fastLedges.push(entry);
    } else {
      if (castShadow) heroButtresses.push(entry);
      else fastButtresses.push(entry);
    }
  };

  const south = new THREE.Mesh(buildSouthCliffGeometry(), karstMat);
  setFooting(south.geometry);
  south.name = 'acropolis-south-cliff-terraced-sculpt';
  declareRole(south,{ground:'outcrop'});
  south.castShadow = south.userData.castShadow = south.receiveShadow = true;
  group.add(south);

  if (!oldPlan) for (const [name, geometry] of Object.entries(buildRimCliffs())) {
    const face = new THREE.Mesh(geometry, karstMat);
    setFooting(geometry);
    face.name = 'acropolis-rim-cliff-' + name;
    declareRole(face, { ground: 'outcrop' });
    face.castShadow = face.userData.castShadow = face.receiveShadow = true;
    group.add(face);
    const blocks = new THREE.Mesh(buildCliffBlocks(geometry, name.length), karstMat);
    setFooting(blocks.geometry, 3);
    blocks.name = 'acropolis-rim-blocks-' + name;
    declareRole(blocks, { ground: 'outcrop' });
    blocks.castShadow = blocks.userData.castShadow = blocks.receiveShadow = true;
    group.add(blocks);
  }

  // Legacy floating South/SE pancake crags REMOVED (replaced by the continuous real 3D terraced cliff sculpt above!)
  const southCliffGrid = [];
  const seShoulderCrags = [];

  // 3. ACROPOLIS NORTH, EAST & FAR-WEST CLIFF REINFORCEMENT (strictly outside South Cliff sculpt bbox -> ZERO 08 upper-left blobs!)
  const rimReinforceArcs = [
    // North cliff overlooking Agora & Klepsydra (V3 & V7)
    // About four metres out from the surveyed wall.
    [-122, -72],
    // Outcrops that hold the caves of Apollo, Zeus and Pan.
    [-158, -59], [-147.5, -62.5], [-138, -66.5],
    [-70, -93], [-38, -96], [10, -92], [33, -80], [58, -71], [84, -56],
    // East cliff below Belvedere
    [124, -40], [139, -11], [142, 6],
    // West / SW cliff ledges strictly west of the South Cliff sculpt (below Nike Bastion & Kimonian wall, V1)
    [-166, 20],
    // Dip in radians and recess in metres, fitted to the displaced
    // cliff triangles. The underside stays buried along the entire lip.
    [-138, 17, {width:4.8,thickness:3.4,length:9,dip:.59,sink:1.6}],
    [-122, 23, {width:4.8,thickness:3.4,length:9,dip:.83,sink:2.2}],
    [-100, 30, {width:6.4,thickness:3.4,length:7,dip:.89,sink:1.6}],
    [-78, 38, {width:6.4,thickness:2.8,length:9,dip:.95,sink:2.2}],
  ];
  for (let i = 0; i < rimReinforceArcs.length; i++) {
    const [cx, cz, bedding] = rimReinforceArcs[i];
    // The continuous rock face replaces the loose outcrops beyond the caves.
    // Draw their numbers all the same, so the other hills keep their stones.
    if (!oldPlan && i > 3) { for (let k = 0; k < 6; k++) rnd(); continue; }
    // West of the Apollo cave the old horizontal lip hung 5.3 m above
    // the bank. Follow the dip of the exposed slope down to bedrock.
    const northwest = i === 0;
    addEmbeddedCrag(cx, cz, {
      bedding,
      kind: northwest || i % 2 === 1 ? 'buttress' : 'ledge',
      scaleX: 10.0 + rnd() * 2.6,
      scaleY: (4.8 + rnd() * 1.4) * (northwest ? 3 : 1),
      scaleZ: (8.2 + rnd() * 1.8) * (northwest ? .82 : 1),
      inwardSink: northwest ? .65 : .46,
      vertSink: northwest ? .27 : .26,
      lean: northwest ? .39 : 0,
      roll: northwest ? .28 : 0,
      maxTop: 148.5,
      minSlope: 0.08,
      castShadow: false,
    });
  }

  // 4. AREOPAGUS ("ROCK OF ARES"), EAST ACROPOLIS SLOPE & PNYX NATURAL ATTIC LIMESTONE OUTCROPS
  const hillOutcrops = [
    // Areopagus rocky flanks & Areopagus Rotunda hillside ([-310, -108] & [-220..-125, -170..-98] — shot_074!)
    [-286, -88, 8.2], [-304, -80, 8.8], [-324, -84, 8.4], [-338, -98, 7.8],
    [-294, -132, 8.0], [-318, -136, 8.6], [-276, -112, 7.8],
    [-212, -132, 7.6], [-198, -118, 8.2], [-152, -116, 8.0], [-134, -124, 7.8], [-128, -142, 7.2],
    // East Acropolis Slope above Street of the Tripods ([175..215, -35..55] — shot_075!)
    [176, 42, 8.4], [184, 24, 8.0], [188, 4, 8.2], [186, -18, 8.0], [174, -38, 7.8],
    // Pnyx karst escarpment & bedrock slope ([-639, -7] — shot_071!)
    [-610, -44, 9.2], [-635, -50, 9.6], [-662, -46, 9.0], [-678, -22, 8.6], [-602, 24, 8.4],
    [-674, 18, 8.2], [-658, 36, 7.8], [-616, 38, 7.6],
  ];
  for (let i = 0; i < hillOutcrops.length; i++) {
    const [ox, oz, sc] = hillOutcrops[i];
    addEmbeddedCrag(ox, oz, {
      kind: 'ledge',
      scaleX: sc,
      scaleY: sc * 0.46,
      scaleZ: sc * 0.80,
      inwardSink: 0.48,
      vertSink: 0.34,
      maxTop: 140.0,
      minSlope: 0.05,
      castShadow: false,
    });
  }

  // 5. GROUNDED LIMESTONE TALUS BOULDERS NESTLED INTO SOIL (South Slope groves, cliff foot, Areopagus, Pnyx!)
  //    Strictly castShadow = false, deeply seated 38% into soil, slope <= 0.40, clear of roads/Theatre/Odeion/court!
  const boulderZones = [
    // Acropolis South Cliff base & Peripatos rocky verge (west of Theatre & east of Theatre/above Odeion)
    { x0: -48, x1: 54, z0: 76, z1: 165, count: 38, sMin: 1.0, sMax: 2.3 },
    { x0: 126, x1: 175, z0: 56, z1: 92, count: 24, sMin: 1.1, sMax: 2.4 },
    { x0: 226, x1: 285, z0: 55, z1: 185, count: 24, sMin: 1.0, sMax: 2.2 },
    { x0: 14, x1: 68, z0: 148, z1: 210, count: 20, sMin: 0.9, sMax: 1.9 },
    { x0: 152, x1: 235, z0: 172, z1: 218, count: 18, sMin: 0.9, sMax: 1.9 },
    // V1 SW Acropolis karst skirts
    { x0: -235, x1: -95, z0: 28, z1: 96, count: 30, sMin: 1.1, sMax: 2.5 },
    // Areopagus, NW Acropolis/Areopagus Rotunda hillside, East Acropolis/Tripods slope & Pnyx rocky groves
    { x0: -365, x1: -255, z0: -155, z1: -65, count: 24, sMin: 1.0, sMax: 2.4 },
    { x0: -232, x1: -118, z0: -168, z1: -98, count: 24, sMin: 1.0, sMax: 2.3 },
    { x0: 174,  x1: 218,  z0: -42,  z1: 58,  count: 26, sMin: 1.0, sMax: 2.3 },
    { x0: -710, x1: -575, z0: -75, z1: 60, count: 24, sMin: 1.0, sMax: 2.3 },
    // Outside West Pnyx Themistoclean Wall & Peiraic Gate rocky limestone approaches (shot_043, shot_056!)
    { x0: -998, x1: -922, z0: -155, z1: 55, count: 28, sMin: 1.0, sMax: 2.5 },
    { x0: -1028, x1: -956, z0: -430, z1: -280, count: 22, sMin: 1.0, sMax: 2.4 },
    // Ilissos River mossy banks, Diochares/Lyceum road verges & Itonian Gate approach boulders (shot_085, 086, 089, 093!)
    { x0: 445, x1: 775, z0: 375, z1: 540, count: 32, sMin: 0.9, sMax: 2.2, stream: ANCIENT_STREAMS.ilissos },
    { x0: 765, x1: 1020, z0: -225, z1: -95, count: 24, sMin: 0.9, sMax: 2.1 },
    { x0: 60,  x1: 245, z0: 635, z1: 745, count: 22, sMin: 1.0, sMax: 2.2 },
  ];
  for (const bz of boulderZones) {
    let placed = 0;
    for (let tries = 0; tries < bz.count * 5 && placed < bz.count; tries++) {
      const bx = bz.x0 + rnd() * (bz.x1 - bz.x0);
      const bzCoord = bz.z0 + rnd() * (bz.z1 - bz.z0);
      // Keep ENTIRE Street of the Tripods frontage (`01` crop_02 & `S06` Tripods houses/benches) clear of low-poly procedural boulders!
      if (bx > 202 && bx < 228 && bzCoord > -30 && bzCoord < 72) continue;
      // Keep the entire Acropolis South/SE Cliff face clear of smooth procedural boulders (`08` upper-left!)
      if (bx > -38 && bx < 158 && bzCoord > 18 && bzCoord < 94) continue;
      // Keep T04 Phaedrus Plane open sandy bank & distant bank margin clear of stray isolated dark karst discs (`T04`)!
      if (bx > 600 && bx < 700 && bzCoord > 375 && bzCoord < 435) continue;
      if (!isClearForCrag(bx, bzCoord)) continue;
      const sl = slopeAt(bx, bzCoord, 2.0);
      if (sl > 0.40) continue;
      const by = heightAt(bx, bzCoord);
      if (by < 12.0) continue;
      const s = bz.sMin + rnd() * (bz.sMax - bz.sMin);
      const sy = s * (0.58 + rnd() * 0.28);
      // Seat deeply (38% + slope sink) so boulders look half-buried in Attic soil, NEVER floating!
      boulders.push({
        x: bx,
        y: by + sy * 0.14 - sl * s * 0.45,
        z: bzCoord,
        stream: bz.stream,
        rx: (rnd() - 0.5) * 0.24,
        ry: rnd() * Math.PI * 2,
        rz: (rnd() - 0.5) * 0.24,
        sx: s * (0.88 + rnd() * 0.34),
        sy,
        sz: s * (0.85 + rnd() * 0.32),
      });
      placed++;
    }
  }

  const dummy = new THREE.Object3D();
  const cragMatrix = (it) => {
    dummy.position.set(it.x, it.y, it.z);
    dummy.rotation.set(it.rx, it.ry, it.rz, it.order ?? 'XYZ');
    dummy.scale.set(it.sx, it.sy, it.sz);
    dummy.updateMatrix();
    return dummy.matrix;
  };
  const spawnCragBatch = (geo, list, batchName, doCast) => {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(geo, karstMat, list.length);
    im.name = batchName;
    // The same weathered rock as the faces they fell from.
    declareRole(im,{ground:'outcrop'});bareRock(im);
    im.castShadow = doCast;
    im.userData.castShadow = doCast;
    im.receiveShadow = true;
    for (let i = 0; i < list.length; i++) {
      im.setMatrixAt(i, cragMatrix(list[i]));
    }
    im.instanceMatrix.needsUpdate = true;
    if(doCast)filterStaticCasters(im,.035);
    group.add(im);
  };

  // Keep the much larger cliff batches out of the shadow pass.
  // Broken along beds and joints. The smooth envelope lay on the cliff like pillows.
  spawnCragBatch(splitBoulder(ledgeGeo, 131), [...heroLedges, ...fastLedges], 'acropolis-cliff-ledges', false);
  spawnCragBatch(buttressGeo, [...heroButtresses, ...fastButtresses], 'acropolis-cliff-buttresses', false);
  // The lower Peripatos, Panathenaic steps and city gates all cross talus.
  // Filter after distribution so no other district changes its seed. Only
  // near a road do we check each point on the final weathered silhouette.
  const approaches=ANCIENT_ROADS.map(road=>({road,pts:roadTrace(road),
    margin:(road.width+(road.widening?.extra??0))*.5+.46}));
  // The streets between the houses were cleared like the great roads (B197).
  for(const street of cityPlan().streets)approaches.push({road:street,pts:street.pts,margin:street.width*.5+.46});
  const talus=weatheredTalus(boulderGeo);
  const point=new THREE.Vector3(),vertices=talus.attributes.position;
  const extent=talus.boundingSphere.radius+talus.boundingSphere.center.length();
  const clear=boulders.filter(rock=>{
    const {x,z,sx,sy,sz,stream}=rock;
    // Seat a stone deeper where the ground beside it was levelled.
    if(Math.abs(heightAt(x,z)-naturalHeightAt(x,z))>.02)rock.y-=.08*sy;
    const reach=extent*Math.max(sx,sy,sz);
    if(cityPlan().sites.some(s=>Math.hypot(s.x-x,s.z-z)<Math.hypot(s.w,s.d)+reach))return false;
    // The stream builder supplies the low, water-worn rocks. Keep the
    // much larger hillside outcrops off the channel without reseeding.
    if(stream&&distToPolylineWithTangent(x,z,stream.pts).dist<.5*stream.width+reach)return false;
    for(const {road,pts,margin} of approaches){
      if(distToPolylineWithTangent(x,z,pts).dist>margin+reach)continue;
      const transform=cragMatrix(rock);
      for(let i=0;i<vertices.count;i++){
        point.fromBufferAttribute(vertices,i).applyMatrix4(transform);
        const edge=roadWidthAt(road,point.x,point.z)*.5+.46; // offset plus half the kerb
        if(distToPolylineWithTangent(point.x,point.z,pts).dist<edge)return false;
      }
    }
    return true;
  });
  // The field stones sit just above the grade on the downhill side.
  // Let the sun catch those gaps. Only light-visible stones cast.
  // Four split shapes in place of one smooth one, in the same envelope.
  for(let k=0;k<4;k++)spawnCragBatch(splitBoulder(talus,11+k*17), clear.filter((_,i)=>i%4===k), 'attica-grounded-limestone-boulders'+(k?'-'+k:''), true);

  return group;
}

// The offline light bake samples the same triangles without constructing
// textures or sea. Both builds sample the basin at the outer rim.
export function buildAtticaCoreGeometry() {
  return refineNorthTerrain(buildTerrainGridGeometry({ halfExtent: 1200, segments: 512, cutoutHalf: 0 }));
}

// Fifteen 78.125 m basin cells separate the origin from the first
// visible triangle. The city and basin overlap for another 28.125 m.
export const basinEdge=15*30000/384, corePitch=2400/512, rimStart=basinEdge-8*corePitch;
const basinByGrid=new WeakMap();
export function buildAtticaBasinGeometry() {
  const geo=refineLongWallTerrain(buildTerrainGridGeometry({ halfExtent: 15000, segments: 384, cutoutHalf: 1140 }));
  const port=refineHarbours(geo,macroTerrainElevationAt);
  const grid=getCoreGrid().data;
  // The rivers keep their own bed; the Lyceum is levelled beside it.
  const surface=refineLyceum(geo,carveAtticRivers(geo,basinSampler(geo,heightAt),port));
  if(grid)basinByGrid.set(grid,surface);
  return geo;
}

// The final column of the Long Walls patch still belongs to the finer
// mesh. The coarse face on the other side was cut out completely.
export function basinSurface(x,z){
  const grid=getCoreGrid().data;
  if(!grid)return heightAt(x,z);
  if(!basinByGrid.has(grid))buildAtticaBasinGeometry();
  return basinByGrid.get(grid)(x===-basinEdge?x-1e-9:x,z);
}

// Lift the inner lip above the coarse triangles. Lower the outer lip
// just beneath them. The uppermost visible face thus changes within
// the overlap without exposing either cut edge.
export function coreVertex(x,z){
  const y=heightAt(x,z),r=Math.max(Math.abs(x),Math.abs(z));
  if(r<=rimStart)return z<-495&&z>-956?eridanosBed().vertex(x,z,y):y;
  if(!getCoreGrid().data)return y;
  const below=basinSurface(x,z);
  // At a bend of the coarser grid, the line between two fine vertices
  // can cut across the ridge. Allow for half the tangent second
  // difference so adjacent triangles clear the bend between samples.
  const alongX=Math.abs(x)<Math.abs(z);
  const dx=alongX?corePitch:0,dz=alongX?0:corePitch;
  const bend=basinSurface(x+dx,z+dz)+basinSurface(x-dx,z-dz)-2*below;
  const crest=below+.05-Math.min(0,bend)*.5;
  const foot=below-.05-Math.max(0,bend)*.5;
  const inner=y+Math.max(0,crest-y)*cpuSmoothstep(rimStart,basinEdge,r);
  return inner+(foot-inner)*cpuSmoothstep(basinEdge,1200,r);
}

export function* terrainSteps() {
  const group = new THREE.Group();
  group.name = 'attica-terrain-and-sea';

  const terrainMat = createAtticaTerrainMaterial();

  // High-res core 2.4 x 2.4 km (Acropolis, Agora, Slopes, Pnyx, Areopagus, Olympieion)
  // Render after buildings/roads (`renderOrder = 4`) so GPU early-Z/HSR rejects ~90% of occluded terrain pixels in streets!
  const macroGeo = buildAtticaBasinGeometry();
  yield;
  const coreGeo = buildAtticaCoreGeometry();
  yield;
  // The drain lies below the square, so the drawn soil is opened over it.
  if(getCoreGrid().data&&!fantasy)cutTerrain(coreGeo,drainHoles());
  // The spring house and the court beside it are sunk in the slope.
  if(getCoreGrid().data&&!fantasy)cutTerrain(coreGeo,klepsydraHoles());
  // The houses about the Agora have level floors, dug into the slope.
  if(getCoreGrid().data&&!fantasy)cutTerrain(coreGeo,quarterHoles());
  // So has the hero's.
  if(getCoreGrid().data&&!fantasy)cutTerrain(coreGeo,homeHole());
  yield;
  if(getCoreGrid().data&&!fantasy)layGround(coreGeo,terrainSurface(coreGeo.attributes.position,heightAt));
  // The coarse cells sag along the inner foot of the Acropolis wall.
  yield;
  if(getCoreGrid().data&&!oldPlan)layRim(coreGeo);
  yield;
  const coreMesh = new THREE.Mesh(coreGeo, terrainMat);
  coreMesh.name = 'terrain-core-2400m';
  declareRole(coreMesh,{ground:'core',runs:'terrain'});
  coreMesh.castShadow = false;
  coreMesh.userData.castShadow = false;
  coreMesh.receiveShadow = true;
  coreMesh.renderOrder = 4;
  group.add(...terrainTiles(coreMesh,512));
  yield;

  // Macro 30 x 30 km Attica Basin skirt (384x384 -> smooth organic Phaleron coves & Salamis shoreline!)
  // Shadows follow the camera beyond the core grid. The four inner
  // quadrants contain the fortified roads, camps and shore settlements.
  const macroMesh = new THREE.Mesh(macroGeo, terrainMat);
  macroMesh.name = 'terrain-macro-30km';
  declareRole(macroMesh,{ground:'macro',runs:'terrain'});
  macroMesh.castShadow = false;
  macroMesh.userData.castShadow = false;
  macroMesh.receiveShadow = false;
  macroMesh.renderOrder = 5;
  const basin=terrainTiles(macroMesh,384);
  for(const tile of basin){
    const {min,max}=tile.geometry.boundingBox;
    if(min.x<1200&&max.x>-1200&&min.z<1200&&max.z>-1200){
      tile.receiveShadow=tile.userData.receiveShadow=true;
    }
  }
  group.add(...basin);
  yield;
  group.add(buildPortModel(basinSurface));
  group.add(buildAtticRivers(macroGeo,createMediterraneanStreamWaterMaterial()));

  // Sculpted 3D stratified Attic limestone cliff crag buttresses, ledges & grounded talus boulders
  yield;
  group.add(buildAcropolisCliffCrags());
  yield;

  // Saronic Gulf / Phaleron Bay / Piraeus Sea plane at y = 0.0 (64km expanse -> seamless horizon melt!)
  const seaGeo = new THREE.PlaneGeometry(64000, 64000, 1, 1);
  seaGeo.rotateX(-Math.PI / 2);
  const seaMesh = new THREE.Mesh(seaGeo, createAegeanSeaMaterial());
  seaMesh.position.y = SEA_LEVEL;
  seaMesh.name = 'saronic-gulf-sea';
  declareRole(seaMesh,{water:'sea'});
  seaMesh.castShadow = false;
  seaMesh.userData.castShadow = false;
  seaMesh.receiveShadow = false;
  seaMesh.renderOrder = 6;
  group.add(seaMesh);

  return group;
}
/** The same at one go. */
export const buildAtticaTerrainGroup=()=>whole(terrainSteps);
