// WebGPU + TSL Georeferenced Attica Terrain (Core 2.4km + Macro 30km), Sculpted 3D Attic Limestone
// Cliff Crag Buttresses & Saronic Gulf Aegean Sea.
// Samples real 4K/2K CC0 Poly Haven photographic PBR maps (`stony_dirt_path` 4K, `marble_cliff_01` 2K,
// plus diffuse detail taps from `flower_scattered_dirt` & `gravel_floor` = 8 material textures total,
// staying strictly <= 12 fragment texture bindings with CSM/PMREM, well under WebGPU 16-slot limit)
// with dual-scale anti-tiling horizontal-stratified Attic limestone cliffs, rich Mediterranean hillside
// woodland ground cover, worn cart tracks, sharp mountain ridges, and animated Aegean Sea waves.
import * as THREE from 'three/webgpu';
import {
  color, vec2, vec3, float, texture, positionLocal, positionWorld, normalWorld, cameraPosition, cameraViewMatrix,
  transformNormalByViewMatrix,
  mix, smoothstep, clamp, abs, dot, normalize, pow, sin, cos, min, max, reflect, time,
  fract, floor, step, select,
  mx_noise_float, mx_fractal_noise_float,
} from 'three/tsl';
import { heightAt, normalAt, slopeAt, SEA_LEVEL } from './athens_heightfield.js';
import { SKY_UNIFORMS } from '../core/webgpu_sky.js';
import {
  getPbrSet, sampleCliffTriplanarPbr, sampleAntiTileGroundPbr,
  sampleStochasticPbr, applyHorizontalPomUv, heightBlendWeight, voronoiPatchNoise, perturbWorldNormal,
} from '../materials/pbr_textures.js';
import { marbleMaterial } from '../materials/marble.js';
import { mulberry32 } from '../core/rng.js';

/** Smoothstep helper for CPU terrain geometry sculpting. */
function cpuSmoothstep(e0, e1, x) {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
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
      let px = x;
      let pz = z;
      let y = heightAt(x, z);

      if (cutoutHalf > 0) {
        // Organically sculpted Attica / Saronic Gulf & Eleusis Bay coastline with sweeping bays,
        // rocky limestone headlands, and a distant Salamis/Aegina island silhouette (ZERO straight sea line!)
        const nwProj = -x * 0.66 - z * 0.75;
        const alongCoast = -x * 0.75 + z * 0.66;
        const coastWarp = Math.sin(alongCoast * 0.00052 + 0.55) * 820.0
          + Math.cos(alongCoast * 0.00128 - 0.85) * 360.0
          + Math.sin(alongCoast * 0.00275 + 1.65) * 145.0;
        const coastProj = nwProj + coastWarp;
        if (coastProj > 3500) {
          const seaT = Math.min(1, Math.max(0, (coastProj - 3500) / 2700));
          const smoothSeaT = seaT * seaT * (3 - 2 * seaT);
          y = y * (1 - smoothSeaT) + (-18.0) * smoothSeaT;
          // Distant Salamis / Aegean island silhouette rising gently out of the far gulf (western flank)
          const islU = (alongCoast - 2200) / 3600;
          const islV = (coastProj - 10800) / 1700;
          const islR2 = islU * islU + islV * islV;
          if (islR2 < 1.0) {
            const islDome = (1.0 - islR2) * (1.0 - islR2);
            const islRidge = 0.65 + 0.35 * Math.sin(alongCoast * 0.0021 + coastProj * 0.0014);
            y = Math.max(y, -4.0 + islDome * islRidge * 148.0);
          }
        }
        // Sculpt crisp 2-layer jagged Mediterranean mountain ridge silhouettes & spur gullies on distant Attica ranges (12!):
        // Near foothill spur band (3.2–7.8km) + taller distant Attica mountain spine (7.8–14.8km) for crisp atmospheric depth steps!
        if (y > 68.0) {
          const distR = Math.hypot(x, z);
          const mW = cpuSmoothstep(68.0, 210.0, y);
          const farSpineW = cpuSmoothstep(6800.0, 11200.0, distR);
          const foothillW = cpuSmoothstep(2800.0, 5200.0, distR) * (1.0 - farSpineW * 0.55);
          // Smooth natural ridge emphasis over the real 30km Copernicus GLO-30 SRTM DEM (NO periodic sin*cos egg-crate!)
          const r1 = 1.0 - Math.abs(Math.sin(x * 0.00052 + z * 0.00041 + 1.15 * Math.cos(z * 0.00031 - x * 0.00021)));
          const r2 = 1.0 - Math.abs(Math.sin(x * 0.00095 - z * 0.00078 + 0.95 * Math.sin(x * 0.00058 + z * 0.00044)));
          const peakSculpt = (r1 * r1 * r1 * 95.0 + r2 * r2 * 44.0) - 24.0;
          const twoLayerLift = foothillW * (r2 * r2 * 38.0 - 10.0) + farSpineW * (r1 * r1 * 88.0 + r2 * r2 * 32.0);
          y += mW * (peakSculpt + twoLayerLift);
        }
      } else if (y > 110.0 && y < 152.5) {
        // Geometrically terrace & facet steep Acropolis limestone escarpments directly in the core mesh!
        const acDist = Math.hypot((x + 12) / 215, (z - 4) / 145);
        const theatreDist = Math.hypot((x - 93) * 0.94, z - 104);
        if (acDist < 1.18 && theatreDist > 36.5) {
          const sl = slopeAt(x, z, 2.5);
          const wCliff = cpuSmoothstep(0.26, 0.52, sl)
            * cpuSmoothstep(110.0, 118.0, y)
            * cpuSmoothstep(152.8, 149.2, y);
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

  // Strictly 8 material texture bindings (3 stony_dirt_path + 3 rock_boulder_dry + 1 flower_scattered_dirt + 1 gravel_floor)
  // (+ CSM/PMREM <= 12 total fragment texture bindings, safely under WebGPU's 16-slot limit!)
  const groundRockPbr = getPbrSet('stony_dirt_path');         // 4K lin mean (0.082, 0.050, 0.028)
  const cliffPbr = getPbrSet('rock_boulder_dry');             // 2K real CC0 dry weathered limestone rock scan (lin mean 0.401, 0.340, 0.273)
  const flowerDirtPbr = getPbrSet('flower_scattered_dirt');   // 2K diff-only lin mean (0.161, 0.086, 0.054)
  const gravelPbr = getPbrSet('gravel_floor');                // 2K diff-only lin mean (0.386, 0.260, 0.152)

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

  // True 1:1 eye-level texel density (`<= 25m` POM + height-based blending of 3 real Poly Haven ground scans:
  // `stony_dirt_path` 0.66/m + `gravel_floor` 0.84/m + `flower_scattered_dirt` 0.68/m — ZERO extra texture bindings, strictly 8!)
  const detWarp = vec2(nCloud35.sub(0.5).mul(1.8), nMid.sub(0.5).mul(1.8));
  const uvFlower = vec2(wp.x.mul(0.84).sub(wp.z.mul(0.54)), wp.x.mul(0.54).add(wp.z.mul(0.84))).mul(0.68).add(detWarp.mul(0.65));
  const uvGravel = vec2(wp.x.mul(0.62).add(wp.z.mul(0.78)), wp.z.mul(0.62).sub(wp.x.mul(0.78))).mul(0.84).sub(detWarp.mul(0.55));
  const flowerDiff = texture(flowerDirtPbr.map, uvFlower).rgb;
  const gravelDiff = texture(gravelPbr.map, uvGravel).rgb;
  const flowerDetail = pow(clamp(flowerDiff.div(vec3(0.161, 0.086, 0.054)), 0.24, 2.25), vec3(1.24));
  const gravelDetail = pow(clamp(gravelDiff.div(vec3(0.386, 0.260, 0.152)), 0.24, 2.25), vec3(1.42));
  // Height proxies derived cleanly from real scan luminance (bright pebbles/leaves = raised, dark soil = low!)
  const gravelHeight = clamp(dot(gravelDiff, vec3(0.299, 0.587, 0.114)).div(float(0.34)), 0.0, 1.0);
  const flowerHeight = clamp(dot(flowerDiff, vec3(0.299, 0.587, 0.114)).div(float(0.16)), 0.0, 1.0);

  // Near-field (< 25m POM, < 92m fEye) photographic soil/pebble relief on `stony_dirt_path` (0.66 repeats/m)
  // + 2nd high-frequency `2.35/m` crusty dirt/grit micro-normal octave (0 extra bindings! extends out to 165m for 06/08/10/11/12!)
  const fCloseGrit = float(1.0).sub(smoothstep(float(4.0), float(28.0), dist));
  const fMicroDirt = float(1.0).sub(smoothstep(float(48.0), float(165.0), dist));
  const uvEyeRaw = vec2(wp.x.mul(0.88).add(wp.z.mul(0.47)), wp.z.mul(0.88).sub(wp.x.mul(0.47))).mul(0.66);
  const uvEyeStone = applyHorizontalPomUv(groundRockPbr, uvEyeRaw, positionWorld, cameraPosition, 0.028);
  const eyeStoneDiff = texture(groundRockPbr.map, uvEyeStone).rgb;
  const eyeStoneArm = texture(groundRockPbr.armMap, uvEyeStone).rgb;
  const eyeStoneTn = texture(groundRockPbr.normalMap, uvEyeStone).xy.mul(2.0).sub(1.0);
  const uvMicroDirt = vec2(wp.x.mul(0.74).sub(wp.z.mul(0.67)), wp.x.mul(0.67).add(wp.z.mul(0.74))).mul(2.35);
  const microDirtTn = texture(groundRockPbr.normalMap, uvMicroDirt).xy.mul(2.0).sub(1.0);
  const microDirtAo = clamp(texture(groundRockPbr.armMap, uvMicroDirt).r, 0.28, 1.0);
  const eyeStoneDet = pow(clamp(eyeStoneDiff.div(vec3(0.082, 0.050, 0.028)), 0.22, 2.35), vec3(1.44));
  const eyeStoneAo = clamp(eyeStoneArm.r.mul(mix(float(1.0), microDirtAo, fMicroDirt.mul(0.60))), 0.16, 1.0);
  const eyeNormDelta = vec3(
    eyeStoneTn.x.mul(0.88).sub(eyeStoneTn.y.mul(0.47)),
    float(0.0),
    eyeStoneTn.x.mul(0.47).add(eyeStoneTn.y.mul(0.88))
  ).mul(1.94).add(
    vec3(
      microDirtTn.x.mul(0.74).add(microDirtTn.y.mul(0.67)),
      float(0.0),
      microDirtTn.y.mul(0.74).sub(microDirtTn.x.mul(0.67))
    ).mul(float(1.28).add(fCloseGrit.mul(0.44))).mul(fMicroDirt)
  );
  const eyePebblePatch = smoothstep(0.24, 0.76, sin(wp.x.mul(0.74).add(nMid.mul(3.4))).mul(cos(wp.z.mul(0.68).sub(nCloud35.mul(2.9)))).mul(0.5).add(0.5));
  const eyeGravelWeight = heightBlendWeight(eyeStoneAo, gravelHeight, eyePebblePatch.mul(0.72), 0.13);
  const eyeFlowerWeight = heightBlendWeight(eyeStoneAo, flowerHeight, smoothstep(0.32, 0.78, nCloud35.mul(0.55).add(nMid.mul(0.45))).mul(0.65), 0.15);
  // Real photoscanned near-field earth/gravel/herb albedo (height-blended, calibrated to Attic sunlit soil!)
  const eyePhotoEarth = mix(
    mix(eyeStoneDiff.mul(vec3(1.88, 1.76, 1.50)), gravelDiff.mul(vec3(0.86, 0.88, 0.90)), eyeGravelWeight),
    flowerDiff.mul(vec3(1.18, 1.24, 1.12)),
    eyeFlowerWeight.mul(0.48)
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
  const sandCol = color(0xb2976d);          // Phaleron / Piraeus warm sandy shore
  const terraRossa = color(0x7c5335);       // Sun-baked iron-rich Attic terra-rossa earth
  const dryClay = color(0x91734f);          // Warm ochre compacted clay & dry hillsides
  const umberSoil = color(0x523c26);        // Deep fertile soil hollows & compacted ruts
  const wildGrassOlive = color(0x456029);   // Authentic weathered Mediterranean olive-sage wild grass
  const wildGrassGold = color(0x616f38);    // Sun-cured warm Attic herb & dry meadow grass (no cartoon yellow!)
  const riparianDeep = color(0x2a521d);     // Deep emerald-moss Eridanos & Ilissos riparian grass
  const riparianMid = color(0x456e2b);      // Fertile damp stream-valley grass & reeds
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
    mix(color(0x525e34), kerameikosOchre, lateSummerDry.mul(0.78)),
    kerameikosDust,
    smoothstep(0.58, 0.86, smoothOrganicA.mul(0.55).add(float(1.0).sub(nMid).mul(0.45))).mul(0.52)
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

  // Crisp worn chariot-track & footpath darkening (strictly inside walled urban lanes; zero stripes in Ilissos/Pnyx/outer fields!)
  const trackWarp = nMacro.sub(0.5).mul(22.0);
  const trackCoord = wp.x.mul(0.64).add(wp.z.mul(0.77)).add(trackWarp);
  const trackBand = abs(sin(trackCoord.mul(0.28)));
  const noRutMask = clamp(float(1.0).sub(max(max(ilissosParkZone, pnyxSlopeZone), outsideWall)), 0.0, 1.0);
  const cartRut = float(1.0).sub(smoothstep(float(0.03), float(0.18), abs(trackBand.sub(0.32))))
    .mul(smoothstep(0.24, 0.66, nMacro))
    .mul(up)
    .mul(fDetail)
    .mul(noRutMask);
  urbanFloor = mix(urbanFloor, urbanFloor.mul(vec3(0.52, 0.45, 0.36)), cartRut.mul(0.66));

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

  const lushUrbanGrassMask = smoothstep(0.40, 0.74, smoothOrganicB.mul(0.40).add(nMid.mul(0.36)).add(nMacro.mul(0.24)))
    .mul(smoothstep(0.28, 0.72, pbrEarth.ao))
    .mul(float(1.0).sub(cartRut.mul(0.88)))
    .mul(float(1.0).sub(rockOutcropMask.mul(0.78)))
    .mul(urbanGrassWeight)
    .mul(mix(float(0.20), float(0.72), hillsideParkMask));
  const lushUrbanGrassCol = mix(wildGrassOlive, wildGrassGold, smoothOrganicA.mul(0.58).add(nMid.mul(0.42)))
    .mul(mix(vec3(1.0), mix(earthDetail, flowerDetail, 0.52), float(0.86)));
  urbanFloor = mix(urbanFloor, lushUrbanGrassCol, lushUrbanGrassMask);

  // Warm compacted ochre-limestone urban residential earth, stony grit, terracotta soil & dusty wheel/footpath ruts (`01`/`06`/`10`/`12`!)
  // R47: crisper gravel/pebble breakup, darker trodden footpaths, pale crushed-limestone grit & terra-rossa washes killing blurred tan!
  const residentialEarthMask = urbanZone.mul(float(1.0).sub(hillsideParkMask.mul(0.78))).mul(float(1.0).sub(riparianMask));
  const vergeDirtPatch = smoothstep(0.24, 0.72, eyePebblePatch.mul(0.52).add(nMid.mul(0.48)));
  const vergeTerraPatch = smoothstep(0.52, 0.82, nMacro.mul(0.55).add(float(1.0).sub(nMid).mul(0.45)));
  const residentialVergeBase = mix(color(0x7d684c), color(0xa99270), smoothstep(0.20, 0.78, smoothOrganicA.mul(0.50).add(nMacro.mul(0.50))))
    .mul(mix(earthDetail, gravelDetail, clamp(eyeGravelWeight.add(0.26), 0.0, 1.0)))
    .mul(mix(float(0.42), float(1.18), groundPbrAo));
  let residentialVergeCol = mix(residentialVergeBase, eyePhotoEarth.mul(mix(float(0.54), float(1.18), groundPbrAo)), fEye.mul(0.80));
  // Subtle close-range crushed limestone & mineral pebble grain breaking flat bare earth around hillside stairs (G03/G04/G08/G10!)
  const gritSpeck = sin(wp.x.mul(18.5).add(nMid.mul(6.0))).mul(cos(wp.z.mul(17.3).sub(nMacro.mul(5.2)))).mul(0.5).add(0.5);
  residentialVergeCol = residentialVergeCol.mul(mix(float(1.0), float(0.92).add(gritSpeck.mul(0.16)), fCloseGrit));
  residentialVergeCol = mix(residentialVergeCol, color(0x6e563c).mul(eyeStoneDet).mul(mix(float(0.42), float(1.14), eyeStoneAo)), vergeDirtPatch.mul(fEye).mul(0.58));
  residentialVergeCol = mix(residentialVergeCol, color(0x885738).mul(earthDetail), vergeTerraPatch.mul(0.36));
  residentialVergeCol = mix(residentialVergeCol, residentialVergeCol.mul(vec3(0.58, 0.52, 0.44)), cartRut.mul(0.68));
  urbanFloor = mix(urbanFloor, residentialVergeCol, residentialEarthMask.mul(0.80));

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
  urbanFloor = mix(urbanFloor, hillsideMossShade, dappledMossMask.mul(0.58));
  urbanFloor = mix(urbanFloor, hillsideTerraPatch, terraSoilMask.mul(0.40));

  // Authentic Classical Athenian Agora compacted beaten-earth & gravel plaza with darker trodden footpaths,
  // pale windblown dust pooling & scattered straw/leaf/sherd micro-detail (matches agoraPlazaEarthMaterial in 11!)
  const agoraGravelMix = smoothstep(0.26, 0.74, smoothOrganicA.mul(0.52).add(nMid.mul(0.48)));
  const agPathA = float(1.0).sub(smoothstep(float(0.14), float(0.44), abs(sin(wp.x.mul(0.14).add(wp.z.mul(0.10)).add(nMacro.mul(2.4))))));
  const agPathB = float(1.0).sub(smoothstep(float(0.12), float(0.38), abs(cos(wp.x.mul(0.11).sub(wp.z.mul(0.16)).add(nMid.mul(2.0))))));
  const agTrodden = clamp(max(agPathA.mul(0.82), agPathB.mul(0.68)).mul(float(0.62).add(nMid.mul(0.38))), 0.0, 1.0);
  const agDustPool = smoothstep(0.56, 0.86, smoothOrganicB.mul(0.55).add(nMacro.mul(0.45))).mul(float(1.0).sub(agTrodden.mul(0.55)));
  const agoraMacroTone = mix(color(0x6e5940), color(0xc2ae8c), smoothstep(0.20, 0.80, nCloud35.mul(0.54).add(nMacro.mul(0.46))));
  const agoraEarthBase = mix(agoraMacroTone, color(0xb8a382), agoraGravelMix.mul(0.58))
    .mul(mix(earthDetail, gravelDetail, eyeGravelWeight))
    .mul(mix(float(0.52), float(1.16), groundPbrAo));
  let agoraEarthCol = mix(agoraEarthBase, eyePhotoEarth.mul(mix(float(0.62), float(1.16), groundPbrAo)), fEye.mul(0.68));
  agoraEarthCol = mix(agoraEarthCol, agoraEarthCol.mul(vec3(0.44, 0.38, 0.31)), agTrodden.mul(0.90));
  agoraEarthCol = mix(agoraEarthCol, color(0xd2c2a4), agDustPool.mul(0.58));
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

  // 2b2. Dedicated R50 SE Olympieion / Ilissos Valley Parkland & Matte Damp Pebble Spring Meadow (`21` V8: `x=570..735, z=270..395`!)
  //      100% FloatingOrigin-exact via `wp = positionLocal`, zero plow/rut stripes & strictly matte damp streambed!
  const dIlissosCreek = min(
    segDist2D(wp.x, wp.z, 795, 290, 625, 340),
    segDist2D(wp.x, wp.z, 625, 340, 445, 410)
  ).add(nMid.sub(0.5).mul(14.0)).add(nMacro.sub(0.5).mul(22.0));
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

  // Eye-level (< 48m) stochastic Mediterranean verge & hillside micro-breakup:
  // Breaks smooth green grass aprons into stony ochre earth, crushed limestone grit, and dried thyme/herb tufts!
  const eyeDirtReveal = eyePebblePatch.mul(smoothstep(0.32, 0.78, eyeStoneAo)).mul(fEye).mul(float(1.0).sub(riparianCore));
  const eyeVergeSoil = mix(color(0x8e795a), color(0xa38e6d), eyePebblePatch)
    .mul(mix(eyeStoneDet, gravelDetail, float(0.48)))
    .mul(mix(float(0.52), float(1.12), eyeStoneAo));
  const eyeHerbClump = mix(color(0x4a5b2c), color(0x746b3e), eyePebblePatch)
    .mul(flowerDetail)
    .mul(mix(float(0.64), float(1.08), eyeStoneAo));
  ground = mix(ground, eyeVergeSoil, eyeDirtReveal.mul(0.42).mul(nonSpecialFloor));
  ground = mix(ground, eyeHerbClump, float(1.0).sub(eyePebblePatch).mul(fEye).mul(urbanGrassWeight).mul(0.28));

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
  const kerPathCol = mix(color(0xcab692), color(0xdfd0b0), kerMicro).mul(mix(gravelDetail, earthDetail, float(0.34))).mul(mix(float(0.64), float(1.18), groundPbrAo));
  const kerOutcropCol = mix(color(0xb0a48e), color(0xc9bfa9), kerMicro).mul(mix(cliffNormModEarly, gravelDetail, float(0.42))).mul(mix(float(0.56), float(1.18), cliffPbrAo));
  const kerOchreCol = mix(color(0xbfa466), color(0xd2b97a), smoothstep(0.22, 0.78, kerMacroB)).mul(mix(earthDetail, valleyTex, float(0.44)));
  const kerScrubCol = mix(color(0x2b381b), color(0x414e26), kerMicro).mul(mix(vec3(1.0), valleyTex, float(0.78)));
  ground = mix(ground, kerOchreCol, kerOchreMask.mul(0.84));
  ground = mix(ground, kerScrubCol, kerScrubClump.mul(0.82));
  ground = mix(ground, kerOutcropCol, kerOutcropMask.mul(0.90));
  ground = mix(ground, kerPathCol, kerPathMask.mul(0.92));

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

  // 4. Coastal Phaleron / Piraeus sand & dark wet waterline near sea level
  const beachMask = float(1.0).sub(smoothstep(float(0.6), float(6.0), wp.y));
  const wetMask = float(1.0).sub(smoothstep(float(0.0), float(1.3), wp.y));
  const shoreCol = mix(sandCol.mul(earthDetail), wetSandCol.mul(earthDetail), wetMask.mul(0.82));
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
  const cliffMask = smoothstep(float(0.19), float(0.32), organicSlope)
    .mul(float(1.0).sub(farRangeMask.mul(0.95)))
    .mul(float(1.0).sub(farHillExclude.mul(0.95)))
    .mul(float(1.0).sub(theatreFlankZone));
  const steepStrataMask = smoothstep(float(0.24), float(0.44), slope);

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

  const finalCol = mix(groundWithScree, cliffCol, cliffMask);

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
    groundNormMix.mul(float(1.0).sub(hiMask.mul(0.85))).add(mtnKarstNorm),
    cliffCombinedNorm,
    cliffMask
  );

  const nPertW = perturbWorldNormal(nW, pbrNormDelta, 0.90);

  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  mat.colorNode = finalCol;
  // Strictly matte dry limestone cliffs (`0.84 - 0.96`), matte distant mountains (`0.94`), and matte damp Ilissos pebble bed (`0.85` — zero sunset glare!)
  const baseTerrainRough = clamp(
    mix(
      mix(groundPbrRough.mul(0.55).add(0.42), float(0.94), hiMask),
      cliffPbrRough.mul(0.24).add(0.74).add(angularFissure.mul(0.08)).add(rockFracCrack.mul(0.05)),
      cliffMask
    ).sub(wetMask.mul(beachMask).mul(0.45)),
    0.40,
    0.98
  );
  mat.roughnessNode = mix(baseTerrainRough, float(0.85), ilissosWetChannel.mul(0.90));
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
  mat.aoNode = terrainAo;
  // Subtle Attic sky ambient bounce on steep limestone cliffs (restrained so deep vertical shadow chimneys stay dramatic!)
  mat.emissiveNode = finalCol.mul(cliffMask).mul(mix(float(0.024), float(0.046), up)).mul(terrainAo);

  return mat;
}

/** WebGPU/TSL Saronic Gulf / Phaleron Bay Aegean Sea Material with deep sapphire-cobalt bathymetry, turquoise coves, surf foam & sparkling wave glints. */
function createAegeanSeaMaterial() {
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.08,
    metalness: 0.05,
    fog: false,
  });
  mat.name = 'aegean-sea-tsl';

  // FloatingOrigin-exact ENU coordinates (`positionLocal`) for shoreline bathymetry & waves, `positionWorld` for camera vector!
  const wp = positionLocal;
  const toCam = cameraPosition.sub(positionWorld);
  const dist = toCam.length();
  const viewDir = normalize(toCam);

  // Smooth distance attenuation so far horizon waves shimmer cleanly without moire aliasing
  const fWaveMid = float(1.0).sub(smoothstep(float(1800.0), float(15000.0), dist));
  const fWaveFine = float(1.0).sub(smoothstep(float(450.0), float(5500.0), dist));

  const t = time.mul(0.46);

  // Layered animated Etesian swell + opposing cross-wave ripples + fine capillary glint noise
  const waveH = (x, z) => {
    const phA = x.mul(0.018).add(z.mul(0.013)).add(t.mul(1.10));
    const phB = x.mul(-0.014).add(z.mul(0.025)).sub(t.mul(0.84));
    const phC = x.mul(0.044).sub(z.mul(0.036)).add(t.mul(1.55));
    const swell = sin(phA).mul(0.32).add(sin(phB).mul(0.24)).add(sin(phC).mul(0.12).mul(fWaveMid));
    const p1 = vec3(x.mul(0.0085).add(t.mul(0.42)), z.mul(0.0095).sub(t.mul(0.30)), t.mul(0.18));
    const p2 = vec3(x.mul(0.038).sub(t.mul(0.95)), z.mul(0.034).add(t.mul(0.76)), t.mul(0.34));
    const p3 = vec3(x.mul(0.15).add(t.mul(1.75)), z.mul(0.14).sub(t.mul(1.35)), t.mul(0.52));
    const h1 = mx_noise_float(p1).mul(0.46).add(swell.mul(0.48));
    const h2 = mx_noise_float(p2).mul(0.28).mul(fWaveMid);
    const h3 = mx_noise_float(p3).mul(0.11).mul(fWaveFine);
    return h1.add(h2).add(h3);
  };

  // World-space finite-difference layered wave slope -> crisp animated ripple normal
  const eps = float(0.55);
  const h0 = waveH(wp.x, wp.z);
  const dhx = waveH(wp.x.add(eps), wp.z).sub(h0).div(eps);
  const dhz = waveH(wp.x, wp.z.add(eps)).sub(h0).div(eps);
  const waveAmp = float(0.76);
  const nW = normalize(vec3(dhx.mul(waveAmp).negate(), float(1.0), dhz.mul(waveAmp).negate()));

  mat.normalNode = transformNormalByViewMatrix(nW, cameraViewMatrix);

  // Exact analytical shoreline distance matching buildTerrainGridGeometry's curved coastline!
  const nwProj = wp.x.mul(-0.66).sub(wp.z.mul(0.75));
  const alongCoast = wp.x.mul(-0.75).add(wp.z.mul(0.66));
  const coastWarp = sin(alongCoast.mul(0.00052).add(0.55)).mul(820.0)
    .add(cos(alongCoast.mul(0.00128).sub(0.85)).mul(360.0))
    .add(sin(alongCoast.mul(0.00275).add(1.65)).mul(145.0));
  const coastProj = nwProj.add(coastWarp);
  // Shore hits SEA_LEVEL roughly around coastProj ~ 4550..4950 (plus southern Phaleron shore around r ~ 4600)
  const nwShoreDist = max(coastProj.sub(4720.0), float(0.0));
  const southShoreDist = max(wp.z.sub(3600.0), float(0.0));
  const shoreDistM = max(nwShoreDist, southShoreDist);

  // True Schlick Fresnel (water n = 1.333 -> F0 = 0.02)
  const ndotv = clamp(dot(nW, viewDir), 0.0, 1.0);
  const fresnel = float(0.02).add(float(0.98).mul(pow(float(1.0).sub(ndotv), float(4.6))));

  // Authentic photographic Aegean bathymetry: deep cobalt-sapphire open sea -> marine azure -> crystal turquoise coves -> surf foam!
  const crestMask = clamp(h0.mul(0.85).add(0.5), 0.0, 1.0);
  const deepSapphire = color(0x061f47);        // Deep open Saronic Gulf sapphire-cobalt
  const midCobalt = color(0x0b3c72);           // Sunlit Aegean marine cobalt-blue
  const shelfTurquoise = color(0x14778e);      // Coastal shelf turquoise
  const shallowAquaSand = color(0x3ca39c);     // Crystal sandy cove shallows
  const foamCol = color(0xeeeae0);             // Crisp white Mediterranean surf foam

  const shelfMask = float(1.0).sub(smoothstep(float(180.0), float(1450.0), shoreDistM));
  const coveMask = float(1.0).sub(smoothstep(float(25.0), float(340.0), shoreDistM));
  const surfNoise = mx_noise_float(vec3(wp.x.mul(0.018), wp.z.mul(0.018), t.mul(0.45))).mul(0.5).add(0.5);
  const surfWave = sin(shoreDistM.mul(0.085).sub(t.mul(2.2)).add(surfNoise.mul(3.5))).mul(0.5).add(0.5);
  const surfFoam = float(1.0).sub(smoothstep(float(0.0), float(155.0), shoreDistM))
    .mul(smoothstep(0.46, 0.84, surfWave.mul(0.60).add(surfNoise.mul(0.40))));
  const whiteCap = smoothstep(0.76, 0.94, crestMask).mul(smoothstep(0.52, 0.85, surfNoise)).mul(0.32).mul(fWaveMid);

  let waterBody = mix(deepSapphire, midCobalt, clamp(crestMask.mul(0.55).add(shelfMask.mul(0.55)), 0.0, 1.0));
  waterBody = mix(waterBody, shelfTurquoise, clamp(shelfMask.mul(0.72).add(crestMask.mul(0.18).mul(shelfMask)), 0.0, 0.88));
  waterBody = mix(waterBody, shallowAquaSand, clamp(coveMask.mul(0.82), 0.0, 0.86));
  waterBody = mix(waterBody, foamCol, clamp(surfFoam.mul(0.78).add(whiteCap), 0.0, 0.86));

  // Crisp Fresnel Aegean sky reflection along rippled reflection vector
  const refl = reflect(viewDir.negate(), nW);
  const reflSky = mix(
    SKY_UNIFORMS.midSkyColor.mul(0.88),
    SKY_UNIFORMS.zenithColor.mul(1.12),
    pow(clamp(refl.y, 0.0, 1.0), float(0.48))
  );

  // Sparkling solar sun-glitter path dancing across animated Aegean wave facets
  const halfVec = normalize(SKY_UNIFORMS.sunDir.add(viewDir));
  const ndoth = clamp(dot(nW, halfVec), 0.0, 1.0);
  const diamondGlint = pow(ndoth, float(420.0)).mul(14.0);
  const midGlitter = pow(ndoth, float(78.0)).mul(3.60);
  const sunPathSheen = pow(ndoth, float(18.0)).mul(0.85);
  const sunGlint = SKY_UNIFORMS.sunColor.mul(diamondGlint.add(midGlitter).add(sunPathSheen)).mul(SKY_UNIFORMS.dayFactor);

  // Seamless far-horizon aerial feathering (`8.5..24.5km`) so Saronic Gulf dissolves smoothly into golden-azure
  // Aegean sky haze in `24` V7 with ZERO hard horizontal sea-plane cutoff line!
  const seaHaze = smoothstep(float(8200.0), float(23500.0), dist);
  const farSkyFeather = smoothstep(float(14500.0), float(29000.0), dist);
  const horizonAzure = mix(SKY_UNIFORMS.horizonColor, SKY_UNIFORMS.midSkyColor, float(0.36)).mul(0.82);
  const skyFadeCol = mix(horizonAzure, color(0x8ea0b2), float(0.42));

  const seaColRaw = mix(waterBody, reflSky, clamp(fresnel.mul(0.58), 0.0, 0.56));
  let seaCol = mix(seaColRaw, horizonAzure, seaHaze.mul(0.72));
  seaCol = mix(seaCol, skyFadeCol, farSkyFeather.mul(0.92));
  mat.colorNode = seaCol;
  mat.emissiveNode = mix(
    sunGlint.add(waterBody.mul(0.14)).add(reflSky.mul(fresnel).mul(0.22)),
    skyFadeCol.mul(0.26),
    clamp(seaHaze.mul(0.72).add(farSkyFeather.mul(0.28)), 0.0, 1.0)
  );
  mat.roughnessNode = clamp(float(0.05).add(float(1.0).sub(fWaveMid).mul(0.09)).add(surfFoam.mul(0.55)), 0.05, 0.68);
  return mat;
}

/**
 * Photorealistic Animated Mediterranean Stream / River / Cistern Water Material (`07` Eridanos, `12` Ilissos, `19` Sanctuary Pool).
 * Layered flowing wave normals, Schlick Fresnel Aegean sky reflection, crisp sunlit sparkle glints,
 * shallow turquoise-amber pebble-bed edge transition with subtle caustics shimmer, and delicate bank foam.
 */
let _cachedStreamWaterMat = null;
let _cachedBasinWaterMat = null;
export function createMediterraneanStreamWaterMaterial({ isBasin = false } = {}) {
  if (isBasin && _cachedBasinWaterMat) return _cachedBasinWaterMat;
  if (!isBasin && _cachedStreamWaterMat) return _cachedStreamWaterMat;

  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.08,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    side: isBasin ? THREE.DoubleSide : THREE.FrontSide,
  });
  mat.name = isBasin ? 'athens-mediterranean-basin-water-tsl' : 'athens-mediterranean-stream-water-tsl';

  // FloatingOrigin-exact ENU coordinates (`positionLocal`) for shoreline bathymetry & waves, `positionWorld` for camera vector!
  const wp = positionLocal;
  const toCam = cameraPosition.sub(positionWorld);
  const dist = toCam.length();
  const viewDir = normalize(toCam);
  const t = time.mul(isBasin ? 0.45 : 0.92);

  // Flowing multi-octave world-space wave heightfield (zero UV dependency -> works on streams, drains & basins!)
  const flowX = isBasin ? t.mul(0.14) : t.mul(0.75);
  const flowZ = isBasin ? t.mul(-0.11) : t.mul(0.52);
  const rippleH = (x, z) => {
    const n1 = mx_noise_float(vec3(x.mul(0.55).sub(flowX), z.mul(0.55).sub(flowZ), t.mul(0.32)));
    const n2 = mx_noise_float(vec3(x.mul(1.65).add(flowX.mul(1.35)), z.mul(1.65).sub(flowZ.mul(1.20)), t.mul(0.55)));
    const n3 = sin(x.mul(3.8).add(z.mul(2.9)).sub(t.mul(3.2))).mul(cos(x.mul(2.7).sub(z.mul(4.1)).add(t.mul(2.4)))).mul(0.22);
    return n1.mul(0.52).add(n2.mul(0.32)).add(n3.mul(0.16));
  };

  const eps = float(0.14);
  const h0 = rippleH(wp.x, wp.z);
  const dhx = rippleH(wp.x.add(eps), wp.z).sub(h0).div(eps);
  const dhz = rippleH(wp.x, wp.z.add(eps)).sub(h0).div(eps);
  const nFade = float(1.0).sub(smoothstep(float(90.0), float(340.0), dist));
  const waveGain = float(isBasin ? 0.34 : 0.48).mul(nFade.mul(0.75).add(0.25));
  const nW = normalize(vec3(dhx.mul(waveGain).negate(), float(1.0), dhz.mul(waveGain).negate()));
  mat.normalNode = transformNormalByViewMatrix(nW, cameraViewMatrix);

  // Authentic Greek spring-fed river absorption: deep olive-emerald channel + warm amber-olive pebble-bed shallows
  // (kills bright cyan swimming-pool tint in `07` Eridanos while keeping crisp sky Fresnel & golden sun sparkles!)
  const crest = clamp(h0.mul(0.75).add(0.5), 0.0, 1.0);
  const causticRaw = float(1.0).sub(abs(mx_noise_float(vec3(wp.x.mul(2.1).sub(flowX), wp.z.mul(2.1).sub(flowZ), t.mul(0.62)))));
  const caustics = pow(clamp(causticRaw, 0.0, 1.0), float(4.8)).mul(nFade);

  const shallowAmberOlive = color(0x4b4a33);   // Warm sunlit wet Attic limestone-pebble & moss shallows
  const midOliveEmerald = color(0x1b3c34);     // Natural Classical Attic spring-stream olive-emerald
  const deepRiverSlate = color(0x0b1f1c);      // Deep shadowed river / temple-basin absorption

  let waterBody = mix(deepRiverSlate, midOliveEmerald, smoothstep(0.18, 0.84, crest));
  waterBody = mix(waterBody, shallowAmberOlive, clamp(caustics.mul(0.44).add(crest.mul(0.24)), 0.0, 0.56));
  // Subtle warm golden-olive sunlit caustic shimmer over submerged riverbed stones (NEVER neon mint/cyan!)
  waterBody = waterBody.add(color(0xa6ad88).mul(caustics.mul(0.09)).mul(SKY_UNIFORMS.dayFactor));

  // Realistic restrained Schlick Fresnel reflecting natural sky + crisp golden solar sparkle glints
  const ndotv = clamp(dot(nW, viewDir), 0.0, 1.0);
  const fresnel = float(0.025).add(float(0.975).mul(pow(float(1.0).sub(ndotv), float(4.6))));
  const refl = reflect(viewDir.negate(), nW);
  const reflSky = mix(
    SKY_UNIFORMS.horizonColor.mul(0.48),
    SKY_UNIFORMS.midSkyColor.mul(0.68),
    pow(clamp(refl.y, 0.0, 1.0), float(0.55))
  );

  const halfVec = normalize(SKY_UNIFORMS.sunDir.add(viewDir));
  const ndoth = clamp(dot(nW, halfVec), 0.0, 1.0);
  const sparkleTight = pow(ndoth, float(300.0)).mul(7.5);
  const sparkleBroad = pow(ndoth, float(56.0)).mul(1.15);
  const sunSparkle = SKY_UNIFORMS.sunColor.mul(sparkleTight.add(sparkleBroad)).mul(SKY_UNIFORMS.dayFactor);

  // Delicate white edge foam flecks along rapid ripples
  const microFoam = smoothstep(0.84, 0.98, crest).mul(isBasin ? float(0.04) : float(0.14)).mul(nFade);
  const finalCol = mix(mix(waterBody, reflSky, clamp(fresnel.mul(0.42), 0.0, 0.42)), color(0xdcd6c8), microFoam);

  mat.colorNode = finalCol;
  mat.emissiveNode = sunSparkle.add(reflSky.mul(fresnel).mul(0.045));
  mat.roughnessNode = clamp(float(0.08).add(microFoam.mul(0.42)).add(float(1.0).sub(crest).mul(0.08)), 0.08, 0.54);

  if (isBasin) _cachedBasinWaterMat = mat;
  else _cachedStreamWaterMat = mat;
  return mat;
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

  // Keep smooth indexed vertex normals so triplanar 2K limestone normal maps carry micro-facets without low-poly flat triangles!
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

export function sampleAcropolisSouthCliffPoint(x, z) {
  const x0 = -32, x1 = 156, z0 = 14, z1 = 92;
  const tx = (x - x0) / (x1 - x0);
  const tz = (z - z0) / (z1 - z0);
  const baseY = heightAt(x, z);
  const sl = slopeAt(x, z, 2.0);
  const theatreDist = Math.hypot((x - 93) * 0.94, z - 104);
  const edgeFade = cpuSmoothstep(0.0, 0.06, tx) * cpuSmoothstep(1.0, 0.94, tx)
    * cpuSmoothstep(0.0, 0.06, tz) * cpuSmoothstep(1.0, 0.94, tz);
  const w = edgeFade
    * cpuSmoothstep(0.24, 0.48, sl)
    * cpuSmoothstep(113.0, 120.0, baseY)
    * cpuSmoothstep(152.8, 149.2, baseY)
    * cpuSmoothstep(36.0, 41.5, theatreDist);

  const nrm = normalAt(x, z, 2.0);
  const hLen = Math.hypot(nrm[0], nrm[2]) || 1;
  const outX = nrm[0] / hLen;
  const outZ = nrm[2] / hLen;

  // Monotonic C∞ phase-warped bedding centered at y=130m (organic 3.0m..7.2m irregular beds + gentle dip)
  // Clean 3-quad riser span (`0.66..0.97`) keeps faces >=70° while eliminating 1-quad diagonal sawtooth teeth!
  const yRel = baseY - 130.0;
  const dip = x * 0.055 - z * 0.035 + 2.2 * Math.sin(x * 0.017 - 0.5);
  const warp = 1.65 * Math.sin(x * 0.036 + z * 0.028)
    + 0.85 * Math.cos(x * 0.082 - z * 0.064)
    + 0.30 * Math.sin(x * 0.15 + z * 0.12);
  const yEff = yRel + dip + warp;
  const phi = yEff * 0.21
    + 0.34 * Math.sin(yEff * 0.26 + x * 0.022)
    + 0.20 * Math.cos(yEff * 0.42 - z * 0.026);
  const fl = Math.floor(phi);
  const fr = phi - fl;
  const stepRise = cpuSmoothstep(0.66, 0.97, fr);
  const yStep = baseY + ((fl + stepRise) - phi) * 4.3;
  const terraceBlend = 0.66 + 0.28 * cpuSmoothstep(-0.35, 0.55, Math.sin(x * 0.038 - z * 0.028 + 0.4));
  const yTerraced = baseY * (1 - terraceBlend) + yStep * terraceBlend;

  // Irregular geological strike coordinate -> FLAT-FACED PLATEAU bastions with tight chamfered edges
  // (clamped smoothstep plateau, NOT rounded Gaussian wax pillows!) + 0.8–2.0m vertical fracture fluting!
  // Frozen at clean R16 cliff geometry per Opus Round 17 verdict (#381).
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
  // 0.8–2.0m crisp vertical fracture fluting running down the flat limestone faces (matches ac_tour_01.jpg!)
  const flute = Math.sin(strike * 2.4 + Math.cos(yRel * 0.18) * 0.8) * 0.28
    + Math.cos(strike * 4.6 - yRel * 0.14) * 0.14;
  const buttress = (bastionLift - 0.62) - chimneyCut + flute;

  // Broad, smooth-bell overhang brow (spans 3–4 quads -> real under-ledge shadow with ZERO knife-edge sawtooth teeth!)
  const browBell = cpuSmoothstep(0.40, 0.68, fr) * (1.0 - cpuSmoothstep(0.68, 0.96, fr));
  const lipJut = browBell * 0.72 * terraceBlend;

  // Tuck cleanly -2.8m inside bedrock wherever w == 0 so boundaries merge seamlessly into terrain!
  const proud = -2.8 * (1 - w) + (0.85 + buttress + lipJut) * w;
  return {
    x: x + outX * proud,
    y: baseY * (1 - w) + (yTerraced + buttress * 0.12) * w,
    z: z + outZ * proud,
    w,
    fr,
    isShelf: w > 0.55 && terraceBlend > 0.60 && fr > 0.10 && fr < 0.52,
  };
}

function buildAcropolisCliffCrags() {
  const group = new THREE.Group();
  group.name = 'attic-limestone-cliff-crags';

  const rnd = mulberry32(4061993);
  const karstMat = marbleMaterial({ variant: 'limestone', seed: 4.06 });

  // Ultra-lean smooth-indexed stratified limestone geometries (320t / 320t / 80t — 4x fewer tris, crisp 2K normal relief!)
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
    if (Math.hypot(wx + 167, wz - 1.5) < 15 && heightAt(wx, wz) > 136) return false;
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
    scaleX = 8.5,
    scaleY = 4.8,
    scaleZ = 7.2,
    inwardSink = 0.42,
    vertSink = 0.24,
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
    const tiltX = (rnd() - 0.5) * 0.08;
    const tiltZ = (rnd() - 0.5) * 0.10;

    const halfH = scaleY * (kind === 'ledge' ? 0.54 : 0.78);
    const py = Math.min(wy - halfH * vertSink, maxTop - halfH);

    const entry = { x: px, y: py, z: pz, rx: tiltX, ry: yaw, rz: tiltZ, sx: scaleX, sy: scaleY, sz: scaleZ };
    if (kind === 'ledge') {
      if (castShadow) heroLedges.push(entry);
      else fastLedges.push(entry);
    } else {
      if (castShadow) heroButtresses.push(entry);
      else fastButtresses.push(entry);
    }
  };

  // 1 & 2. HIGH-RES 0.92m-RESOLUTION 3D IRREGULAR FRACTURED ACROPOLIS SOUTH & SE CLIFF SCULPT (~8.1K tris, castShadow=true!)
  //        Uses `sampleAcropolisSouthCliffPoint`: spatially varying 2.6–7.0m tilted strata + fault blocks + angular karst
  //        buttresses & chimneys (ZERO uniform horizontal staircase, ZERO floating chips!).
  const buildTerracedAcropolisSouthCliff = () => {
    const x0 = -32, x1 = 156, z0 = 14, z1 = 92;
    // Crisp 196x82 flat-faced columnar plateau Acropolis cliff sculpt (~7.5K tris, castShadow=true, ultra-fast!)
    const segX = 196, segZ = 82;
    const nx = segX + 1, nz = segZ + 1;
    const pos = new Float32Array(nx * nz * 3);
    const uvArr = new Float32Array(nx * nz * 2);
    const weights = new Float32Array(nx * nz);
    const frArr = new Float32Array(nx * nz);

    for (let j = 0; j < nz; j++) {
      const tz = j / segZ;
      const z = z0 + tz * (z1 - z0);
      for (let i = 0; i < nx; i++) {
        const tx = i / segX;
        const x = x0 + tx * (x1 - x0);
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

    // 1 gentle XZ-only relaxation pass STRICTLY on diagonal riser-to-ledge brow quads (`fr in 0.54..0.92`)
    // Eliminates diagonal quad sawtooth teeth on ledge lips while leaving vertical >=70° faces 100% crisp!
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
    const mesh = new THREE.Mesh(geo, karstMat);
    mesh.name = 'acropolis-south-cliff-terraced-sculpt';
    mesh.castShadow = true;
    mesh.userData.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };
  group.add(buildTerracedAcropolisSouthCliff());

  // Legacy floating South/SE pancake crags REMOVED (replaced by the continuous real 3D terraced cliff sculpt above!)
  const southCliffGrid = [];
  const seShoulderCrags = [];

  // 3. ACROPOLIS NORTH, EAST & FAR-WEST CLIFF REINFORCEMENT (strictly outside South Cliff sculpt bbox -> ZERO 08 upper-left blobs!)
  const rimReinforceArcs = [
    // North cliff overlooking Agora & Klepsydra (V3 & V7)
    [-125, -72], [-105, -82], [-82, -88], [-58, -90], [-34, -90], [-10, -86], [14, -80], [38, -74], [64, -64], [88, -52],
    // East cliff below Belvedere
    [116, -34], [128, -14], [132, 6],
    // West / SW cliff ledges strictly west of the South Cliff sculpt (below Nike Bastion & Kimonian wall, V1)
    [-166, 20], [-146, 34], [-126, 46], [-102, 56], [-78, 62],
  ];
  for (let i = 0; i < rimReinforceArcs.length; i++) {
    const [cx, cz] = rimReinforceArcs[i];
    addEmbeddedCrag(cx, cz, {
      kind: i % 2 === 0 ? 'ledge' : 'buttress',
      scaleX: 10.0 + rnd() * 2.6,
      scaleY: 4.8 + rnd() * 1.4,
      scaleZ: 8.2 + rnd() * 1.8,
      inwardSink: 0.46,
      vertSink: 0.26,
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
    { x0: 445, x1: 775, z0: 375, z1: 540, count: 32, sMin: 0.9, sMax: 2.2 },
    { x0: 765, x1: 1020, z0: -225, z1: -95, count: 24, sMin: 0.9, sMax: 2.1 },
    { x0: 60,  x1: 245, z0: 635, z1: 745, count: 22, sMin: 1.0, sMax: 2.2 },
  ];
  for (const bz of boulderZones) {
    let placed = 0;
    for (let tries = 0; tries < bz.count * 5 && placed < bz.count; tries++) {
      const bx = bz.x0 + rnd() * (bz.x1 - bz.x0);
      const bzCoord = bz.z0 + rnd() * (bz.z1 - bz.z0);
      // Keep Tripods Street foreground verge (`01` crop_02) clear of low-poly procedural boulders so CC0 photoscan rocks own it!
      if (bx > 200 && bx < 226 && bzCoord > 42 && bzCoord < 72) continue;
      // Keep the entire Acropolis South/SE Cliff face clear of smooth procedural boulders (`08` upper-left!)
      if (bx > -38 && bx < 158 && bzCoord > 18 && bzCoord < 94) continue;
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
  const spawnCragBatch = (geo, list, batchName, doCast) => {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(geo, karstMat, list.length);
    im.name = batchName;
    im.castShadow = doCast;
    im.userData.castShadow = doCast;
    im.receiveShadow = true;
    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      dummy.position.set(it.x, it.y, it.z);
      dummy.rotation.set(it.rx, it.ry, it.rz);
      dummy.scale.set(it.sx, it.sy, it.sz);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
    group.add(im);
  };

  // Keep castShadow = false & userData.castShadow = false on all crag/boulder instanced batches (zero CSM overhead!)
  spawnCragBatch(ledgeGeo, [...heroLedges, ...fastLedges], 'acropolis-cliff-ledges', false);
  spawnCragBatch(buttressGeo, [...heroButtresses, ...fastButtresses], 'acropolis-cliff-buttresses', false);
  spawnCragBatch(boulderGeo, boulders, 'attica-grounded-limestone-boulders', false);

  return group;
}

export function buildAtticaTerrainGroup() {
  const group = new THREE.Group();
  group.name = 'attica-terrain-and-sea';

  const terrainMat = createAtticaTerrainMaterial();

  // High-res core 2.4 x 2.4 km (Acropolis, Agora, Slopes, Pnyx, Areopagus, Olympieion)
  const coreGeo = buildTerrainGridGeometry({ halfExtent: 1200, segments: 512, cutoutHalf: 0 });
  const coreMesh = new THREE.Mesh(coreGeo, terrainMat);
  coreMesh.name = 'terrain-core-2400m';
  coreMesh.castShadow = false;
  coreMesh.userData.castShadow = false;
  coreMesh.receiveShadow = true;
  group.add(coreMesh);

  // Macro 30 x 30 km Attica Basin skirt (cuts out inner 1140m so overlap seam is clean with zero z-fight)
  const macroGeo = buildTerrainGridGeometry({ halfExtent: 15000, segments: 256, cutoutHalf: 1140 });
  const macroMesh = new THREE.Mesh(macroGeo, terrainMat);
  macroMesh.name = 'terrain-macro-30km';
  macroMesh.castShadow = false;
  macroMesh.userData.castShadow = false;
  macroMesh.receiveShadow = true;
  group.add(macroMesh);

  // Sculpted 3D stratified Attic limestone cliff crag buttresses, ledges & grounded talus boulders
  group.add(buildAcropolisCliffCrags());

  // Saronic Gulf / Phaleron Bay / Piraeus Sea plane at y = 0.0 (64km expanse -> seamless horizon melt!)
  const seaGeo = new THREE.PlaneGeometry(64000, 64000, 1, 1);
  seaGeo.rotateX(-Math.PI / 2);
  const seaMesh = new THREE.Mesh(seaGeo, createAegeanSeaMaterial());
  seaMesh.position.y = SEA_LEVEL;
  seaMesh.name = 'saronic-gulf-sea';
  seaMesh.castShadow = false;
  seaMesh.userData.castShadow = false;
  seaMesh.receiveShadow = true;
  group.add(seaMesh);

  return group;
}
