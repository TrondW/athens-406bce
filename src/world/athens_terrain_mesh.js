// WebGPU + TSL Georeferenced Attica Terrain (Core 2.4km + Macro 30km) & Saronic Gulf Aegean Sea.
// Samples real 4K/2K CC0 Poly Haven photographic PBR maps (`stony_dirt_path` 4K, `marble_cliff_01` 2K,
// plus diffuse detail taps from `flower_scattered_dirt` & `gravel_floor` = 8 material textures total,
// staying strictly <= 12 fragment texture bindings with CSM/PMREM, well under WebGPU 16-slot limit)
// with Voronoi-blended stony paths, wildflower/dry thyme patches, worn cart tracks, sharp mountain ridges,
// and animated dual-wave shimmering Aegean Sea waves.
import * as THREE from 'three/webgpu';
import {
  color, vec2, vec3, float, texture, positionWorld, normalWorld, cameraPosition, cameraViewMatrix,
  transformNormalByViewMatrix,
  mix, smoothstep, clamp, abs, dot, normalize, pow, sin, cos, min, max, reflect, time,
  mx_noise_float, mx_fractal_noise_float,
} from 'three/tsl';
import { heightAt, SEA_LEVEL } from './athens_heightfield.js';
import { SKY_UNIFORMS } from '../core/webgpu_sky.js';
import {
  getPbrSet, sampleCliffTriplanarPbr, sampleAntiTileGroundPbr,
  sampleStochasticPbr, voronoiPatchNoise, perturbWorldNormal,
} from '../materials/pbr_textures.js';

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
      let y = heightAt(x, z);
      // In the far macro skirt (V7 aerial horizon looking W/NW toward Saronic Gulf & Bay of Eleusis),
      // smoothly open the far coastal basin (>3.6km W/NW) below SEA_LEVEL so the gleaming azure Aegean Sea
      // sweeps unmistakably across the upper V7 horizon (never touching core Athens or E/N mountains!)
      if (cutoutHalf > 0) {
        const nwProj = -x * 0.66 - z * 0.75;
        if (nwProj > 3200) {
          const seaT = Math.min(1, Math.max(0, (nwProj - 3200) / 2600));
          const smoothSeaT = seaT * seaT * (3 - 2 * seaT);
          y = y * (1 - smoothSeaT) + (-18.0) * smoothSeaT;
        }
      }
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;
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
  const cliffPbr = getPbrSet('rock_boulder_dry');             // 2K weathered grey-buff karst rock (ZERO orange marble stripes!)
  const flowerDirtPbr = getPbrSet('flower_scattered_dirt');   // 2K diff-only lin mean (0.161, 0.086, 0.054)
  const gravelPbr = getPbrSet('gravel_floor');                // 2K diff-only lin mean (0.386, 0.260, 0.152)

  const wp = positionWorld;
  const nW = normalize(normalWorld);
  const up = clamp(nW.y, 0.0, 1.0);
  const slope = float(1.0).sub(up);

  const dist = cameraPosition.sub(wp).length();
  const fNear = float(1.0).sub(smoothstep(float(65.0), float(480.0), dist));
  const fDetail = float(1.0).sub(smoothstep(float(280.0), float(2800.0), dist));
  const fMacroBump = float(1.0).sub(smoothstep(float(2500.0), float(18000.0), dist));

  // Ultra-lean 5-octave reused 3D noise budget (cut from 21 -> 5 mx_noise_float calls/pixel for +6–8 FPS on V7/V6/V9!)
  const nRegional = mx_noise_float(vec3(wp.x.mul(0.0014), wp.y.mul(0.0022), wp.z.mul(0.0014))).mul(0.5).add(0.5);
  const nCloud160 = mx_noise_float(vec3(wp.x.mul(0.0062).add(17.3), wp.y.mul(0.008), wp.z.mul(0.0062).sub(29.1))).mul(0.5).add(0.5);
  const nMacro = mx_noise_float(vec3(wp.x.mul(0.015), wp.y.mul(0.022), wp.z.mul(0.015))).mul(0.5).add(0.5);
  const nCloud35 = mx_noise_float(vec3(wp.x.mul(0.032).sub(41.2), wp.y.mul(0.038), wp.z.mul(0.032).add(23.7))).mul(0.5).add(0.5);
  const nMid = mx_noise_float(vec3(wp.x.mul(0.085), wp.y.mul(0.030), wp.z.mul(0.085))).mul(0.5).add(0.5);
  const vorPatch = voronoiPatchNoise(wp.xz.mul(0.042).add(vec2(nCloud35.mul(0.45), nMacro.mul(-0.45))), 0.90);
  // Zero-extra-noise derived countryside mosaic signals
  const fieldA = clamp(nCloud160.mul(0.62).add(nRegional.mul(0.38)), 0.0, 1.0);
  const fieldB = clamp(nMacro.mul(0.58).add(nCloud35.mul(0.42)), 0.0, 1.0);

  // Fast 2D point-to-segment distance helper for lush Eridanos & Ilissos riparian corridors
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

  // Analytic distance to Eridanos (NE Lycabettus -> N Agora -> Sacred Gate -> Kerameikos) & Ilissos (E -> S Olympieion -> Phaleron)
  const dEridanos = min(
    min(
      segDist2D(wp.x, wp.z, 1180, -920, -68, -523),
      segDist2D(wp.x, wp.z, -68, -523, -690, -670)
    ),
    segDist2D(wp.x, wp.z, -690, -670, -1280, -900)
  );
  const dIlissos = min(
    min(
      segDist2D(wp.x, wp.z, 1280, 90, 540, 480),
      segDist2D(wp.x, wp.z, 540, 480, 60, 730)
    ),
    segDist2D(wp.x, wp.z, 60, 730, -740, 1240)
  );
  const dRiver = min(dEridanos, dIlissos);
  const riparianMask = float(1.0).sub(smoothstep(float(14.0), float(78.0), dRiver.add(nMid.sub(0.5).mul(24.0))))
    .mul(smoothstep(float(3.0), float(10.0), wp.y))
    .mul(float(1.0).sub(smoothstep(float(125.0), float(150.0), wp.y)));
  const riparianCore = float(1.0).sub(smoothstep(float(6.0), float(28.0), dRiver.add(nMid.sub(0.5).mul(10.0))))
    .mul(riparianMask);

  // Fast 4-tap Hex/Voronoi Stochastic 4K ground PBR (`stony_dirt_path` — 3-tap stochastic near + 1-tap rotated far)
  // Keep crisp 4K pebbles razor-sharp across V6/V9 foreground & midground (out to 160-420m!) before far octave blend
  const antiTileBlend = clamp(vorPatch.cellId.mul(0.22).add(smoothstep(float(160.0), float(420.0), dist).mul(0.78)), 0.0, 1.0);
  const pbrEarth = sampleAntiTileGroundPbr(groundRockPbr, wp, 0.52, 0.095, antiTileBlend, 1.95);

  // Single-tap domain-warped Voronoi-offset photographic wildflowers/dry thyme & compacted Agora gravel detail
  const detWarp = vec2(nCloud35.sub(0.5).mul(1.8), nMid.sub(0.5).mul(1.8));
  const uvFlower = vec2(wp.x.mul(0.84).sub(wp.z.mul(0.54)), wp.x.mul(0.54).add(wp.z.mul(0.84))).mul(0.36).add(detWarp).add(vec2(vorPatch.cellId.mul(3.1), vorPatch.cellHash2.mul(2.7)));
  const uvGravel = vec2(wp.x.mul(0.62).add(wp.z.mul(0.78)), wp.z.mul(0.62).sub(wp.x.mul(0.78))).mul(0.42).sub(detWarp.mul(0.85)).add(vec2(vorPatch.cellHash2.mul(4.3), vorPatch.cellId.mul(1.9)));
  const flowerDiff = texture(flowerDirtPbr.map, uvFlower).rgb;
  const gravelDiff = texture(gravelPbr.map, uvGravel).rgb;
  const flowerDetail = pow(clamp(flowerDiff.div(vec3(0.161, 0.086, 0.054)), 0.24, 2.25), vec3(1.24));
  const gravelDetail = pow(clamp(gravelDiff.div(vec3(0.386, 0.260, 0.152)), 0.24, 2.15), vec3(1.38));

  // Crisp 3-tap fractured karst cliff PBR (`rock_boulder_dry` — unified warm weathered grey-buff karst, ZERO snow-white blowout!)
  const farMtnFade = smoothstep(float(450.0), float(1800.0), dist);
  const cliffScale = mix(float(0.22), float(0.032), farMtnFade);
  const pbrCliff = sampleCliffTriplanarPbr(cliffPbr, wp, nW, cliffScale, 1.55);

  const cliffPbrDiff = pbrCliff.diff;
  const cliffPbrRough = pbrCliff.rough;
  const cliffPbrAo = pbrCliff.ao;
  const cliffPbrNorm = pbrCliff.normalDelta;
  // Calibrate strictly around `rock_boulder_dry` true linear mean (~0.46) clamped to [0.58, 1.14] (NEVER >0.72 sRGB snow-white!)
  const cliffLum = dot(cliffPbrDiff, vec3(0.299, 0.587, 0.114));
  const cliffNeutral = mix(cliffPbrDiff, vec3(cliffLum), float(0.42));
  const cliffNormModEarly = pow(clamp(cliffNeutral.div(vec3(0.46, 0.43, 0.38)), 0.58, 1.14), vec3(1.15));

  // Zero-extra-noise ridged karst crags & fissures derived from reused nRegional/nMacro/nCloud35/nMid!
  const rMtn = float(1.0).sub(abs(nRegional.mul(2.0).sub(1.0)));
  const rBig = float(1.0).sub(abs(nMacro.mul(2.0).sub(1.0)));
  const rFine = float(1.0).sub(abs(nCloud35.mul(2.0).sub(1.0)));
  const karstRidge = mix(rBig.mul(0.65).add(rFine.mul(0.35)), rMtn.mul(0.55).add(rBig.mul(0.45)), farMtnFade);
  const karstFissure = clamp(
    float(1.0).sub(smoothstep(0.10, 0.34, rBig)).mul(0.48)
      .add(float(1.0).sub(smoothstep(0.04, 0.22, vorPatch.edge)).mul(0.26)),
    0.0,
    0.74
  );

  // High-contrast normalized photographic detail around exact 4K `stony_dirt_path` linear mean (0.082, 0.050, 0.028)
  const earthDetail = pow(clamp(pbrEarth.diff.div(vec3(0.082, 0.050, 0.028)), 0.20, 2.40), vec3(1.42));
  const groundTexDetail = earthDetail;
  const groundPbrRough = pbrEarth.rough;
  const groundPbrAo = pbrEarth.ao;
  const groundPbrNorm = pbrEarth.normalDelta;

  // Rich photographic Mediterranean summer Attic linear-calibrated palette
  const wetSandCol = color(0x635038);       // Wet shoreline pebbles near sea level
  const sandCol = color(0xb2976d);          // Phaleron / Piraeus warm sandy shore
  const terraRossa = color(0x7c5335);       // Sun-baked iron-rich Attic terra-rossa earth
  const dryClay = color(0x91734f);          // Warm ochre compacted clay & dry hillsides
  const umberSoil = color(0x523c26);        // Deep fertile soil hollows & compacted ruts
  const wildGrassOlive = color(0x456328);   // Deeper lush Mediterranean olive-emerald wild grass
  const wildGrassGold = color(0x657d36);    // Sun-warmed verdant Attic meadow & herb grass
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

  // Fast procedural golden & purple Mediterranean wildflower flecks (zero extra 3D noise ALU!)
  const flwWaveA = sin(wp.x.mul(2.15).add(sin(wp.z.mul(1.73)).mul(2.4))).mul(sin(wp.z.mul(2.31).sub(cos(wp.x.mul(1.91)).mul(2.1)))).mul(0.5).add(0.5);
  const flwWaveB = sin(wp.x.mul(2.67).add(11.3).sub(cos(wp.z.mul(2.09)).mul(2.2))).mul(cos(wp.z.mul(2.53).add(sin(wp.x.mul(1.63)).mul(2.3)))).mul(0.5).add(0.5);
  const flwCluster = smoothstep(0.46, 0.78, vorPatch.cellHash2.mul(0.55).add(nMid.mul(0.45))).mul(fNear);
  const goldFlowerMask = smoothstep(0.84, 0.96, flwWaveA).mul(flwCluster);
  const purpleFlowerMask = smoothstep(0.86, 0.97, flwWaveB).mul(flwCluster);

  // 1. Fertile Attica Countryside & Suburban Patchwork (V7 Aerial + V9 Outer Kerameikos):
  //    Organic Voronoi agricultural plots outside the Themistoclean Wall:
  //    lush dark-green olive orchards, terraced vineyard stripes, golden summer barley fields,
  //    cypress-hedged garden estates, and green-dappled rocky foothills!
  const distCore = wp.xz.length();
  const outsideWall = smoothstep(float(700.0), float(960.0), distCore);
  const nPlain = nCloud160;

  // Base earth & grass substrate
  let ground = mix(dryClay, terraRossa, smoothstep(0.32, 0.72, vorPatch.cellId.mul(0.45).add(nPlain.mul(0.55))).mul(0.60));
  ground = mix(ground, umberSoil, smoothstep(0.54, 0.84, float(1.0).sub(nMid)).mul(0.40));
  const valleyFlowerMask = smoothstep(0.38, 0.74, vorPatch.cellHash2.mul(0.58).add(nMid.mul(0.42))).mul(fNear);
  const valleyTex = mix(groundTexDetail, flowerDetail, valleyFlowerMask.mul(0.62));
  ground = ground.mul(mix(vec3(1.0), valleyTex, float(0.88).mul(fDetail).add(0.12)));

  // Lush mottled Mediterranean wild grass & herbs carpeting gentle valleys & outer Kerameikos (ZERO flat golf-course turf!)
  const grassField = vorPatch.cellId.mul(0.38).add(nMacro.mul(0.30)).add(nMid.mul(0.32));
  const meadowTone = mix(wildGrassOlive, wildGrassGold, smoothstep(0.24, 0.76, vorPatch.cellHash2.mul(0.55).add(nMid.mul(0.45))));
  const meadowGrass = meadowTone.mul(mix(vec3(1.0), valleyTex, float(0.86)));
  const meadowMask = smoothstep(0.38, 0.72, grassField)
    .mul(smoothstep(0.74, 0.90, up))
    .mul(smoothstep(0.24, 0.68, pbrEarth.ao));
  ground = mix(ground, meadowGrass, meadowMask.mul(0.74));

  // Fertile Mediterranean Attica Countryside outside the Themistoclean Wall (V7 Aerial — ZERO barren Sahara yellow!):
  // Lush dark olive-green orchards, emerald-sage maquis hillsides, sunlit golden-ochre barley patches & rocky karst ridges!
  const oliveOrchardDeep = mix(oliveScrub, garrigueCol, nCloud35).mul(mix(vec3(1.0), groundTexDetail, float(0.52)));
  const sageMaquisCol = mix(color(0x3f6128), color(0x597834), fieldB).mul(mix(vec3(1.0), valleyTex, float(0.56)));
  const barleyGoldField = mix(color(0x9a8852), color(0xb09b60), smoothstep(0.30, 0.72, nCloud35))
    .mul(mix(vec3(1.0), valleyTex, float(0.56)));
  const karstRidgeField = mix(color(0x8d8676), color(0xa29a88), fieldA)
    .mul(mix(vec3(1.0), groundTexDetail, float(0.48)));

  // Balanced fertile Mediterranean mosaic (~45% lush olive groves, ~30% sage maquis, ~25% golden barley & karst outcrops)
  const mosaicSel = fieldA.mul(0.55).add(nMacro.mul(0.45));
  let plotCol = mix(oliveOrchardDeep, sageMaquisCol, smoothstep(0.30, 0.56, mosaicSel));
  plotCol = mix(plotCol, barleyGoldField, smoothstep(0.56, 0.78, mosaicSel).mul(0.76));
  plotCol = mix(plotCol, karstRidgeField, smoothstep(0.72, 0.88, fieldA).mul(0.60));
  // Soft broad organic olive-grove dark-green patches & subtle warm dusty-ochre earth washes (ZERO iso-contour rings!)
  const deepGroveBlotch = smoothstep(0.54, 0.78, fieldB.mul(0.55).add(nCloud35.mul(0.45)));
  plotCol = mix(plotCol, color(0x2b401b).mul(mix(vec3(1.0), groundTexDetail, float(0.48))), deepGroveBlotch.mul(0.70));
  const warmOchreWash = smoothstep(0.58, 0.84, nCloud160.mul(0.55).add(float(1.0).sub(nMacro).mul(0.45)))
    .mul(float(1.0).sub(deepGroveBlotch.mul(0.75)));
  plotCol = mix(plotCol, color(0xb09f7c).mul(mix(vec3(1.0), groundTexDetail, float(0.46))), warmOchreWash.mul(0.44));
  // Soft misty atmospheric coastal fade as Attica plain approaches the Saronic Gulf horizon
  const coastalHorizonFade = smoothstep(float(3200.0), float(9500.0), dist).mul(outsideWall);
  const coastalHazeCol = mix(SKY_UNIFORMS.horizonColor, SKY_UNIFORMS.midSkyColor, float(0.34)).mul(0.90);
  plotCol = mix(plotCol, coastalHazeCol, coastalHorizonFade.mul(0.48));

  // Apply fertile Attica countryside outside city walls on low-to-mid elevations (<210m)
  const lowlandAgrMask = outsideWall
    .mul(smoothstep(float(4.0), float(18.0), wp.y))
    .mul(float(1.0).sub(smoothstep(float(150.0), float(220.0), wp.y)))
    .mul(smoothstep(0.72, 0.90, up))
    .mul(smoothstep(float(140.0), float(420.0), dist));
  ground = mix(ground, plotCol, lowlandAgrMask.mul(0.90));

  // 2. Classical Athens urban basin + Kerameikos / Sanctuary fringes:
  //    Lush Mediterranean wild grass & herbs (`#5f6e3c`–`#7a854b`) carpeting outer Kerameikos (V9),
  //    Acropolis gentle ledges (V1), Theatre/Sanctuary fringes (V6), and Agora edges (V3),
  //    broken naturally by worn dusty-ochre footpaths, compacted market earth, rocky pale limestone scree,
  //    and scattered golden/purple wildflower flecks!
  const urbanZone = float(1.0).sub(smoothstep(float(320.0), float(1080.0), distCore));
  const gravelPathMask = smoothstep(0.32, 0.72, vorPatch.cellId.mul(0.58).add(nMacro.mul(0.42))).mul(fDetail);
  const urbanTex = mix(earthDetail, gravelDetail, gravelPathMask.mul(0.64));
  let urbanFloor = mix(urbanEarth, color(0x9a886c), gravelPathMask.mul(0.38)).mul(urbanTex);
  urbanFloor = mix(urbanFloor, umberSoil.mul(earthDetail), smoothstep(0.50, 0.82, float(1.0).sub(nMid)).mul(0.44));

  // Exposed stony pale limestone scree & rock outcrops breaking up V1, V6 & V9 earth
  const rockOutcropMask = smoothstep(0.56, 0.82, vorPatch.cellId.mul(0.55).add(nMid.mul(0.45)))
    .mul(smoothstep(0.08, 0.30, vorPatch.edge))
    .mul(fDetail);
  urbanFloor = mix(urbanFloor, atticLimestone.mul(cliffNormModEarly), rockOutcropMask.mul(0.68));
  // Crisp micro-AO shadow contrast on stony pebbles & compacted earth crevices
  urbanFloor = urbanFloor.mul(mix(float(0.50), float(1.12), groundPbrAo));

  // Crisp worn chariot-track & footpath darkening (reuses nMacro for zero extra noise ALU)
  const trackWarp = nMacro.sub(0.5).mul(22.0);
  const trackCoord = wp.x.mul(0.64).add(wp.z.mul(0.77)).add(trackWarp);
  const trackBand = abs(sin(trackCoord.mul(0.28)));
  const cartRut = float(1.0).sub(smoothstep(float(0.03), float(0.18), abs(trackBand.sub(0.32))))
    .mul(smoothstep(0.24, 0.66, nMacro))
    .mul(up)
    .mul(fDetail);
  urbanFloor = mix(urbanFloor, urbanFloor.mul(vec3(0.52, 0.45, 0.36)), cartRut.mul(0.66));

  // Keep busy Agora market center (`[-356, -386]`) & V6 Theatre of Dionysus orchestra (`[92.1, 100.8]`)
  // strictly compacted warm dusty-ochre earth (ZERO green lawn!), while interweaving mottled wild grass
  // and stony dusty-ochre footpaths across Agora edges, Sanctuary fringes & Kerameikos!
  const distAgora = vec2(wp.x.add(356.0), wp.z.add(386.0)).length();
  const agoraOpenCenter = float(1.0).sub(smoothstep(float(38.0), float(82.0), distAgora));
  const distOrchestra = vec2(wp.x.sub(93.0), wp.z.sub(104.0)).length();
  const theatreOrchestra = float(1.0).sub(smoothstep(float(24.0), float(38.0), distOrchestra));
  const urbanGrassWeight = float(1.0).sub(agoraOpenCenter.mul(0.74)).mul(float(1.0).sub(theatreOrchestra));

  const lushUrbanGrassMask = smoothstep(0.32, 0.68, vorPatch.cellHash2.mul(0.42).add(nMid.mul(0.36)).add(nMacro.mul(0.22)))
    .mul(smoothstep(0.28, 0.72, pbrEarth.ao))
    .mul(float(1.0).sub(cartRut.mul(0.90)))
    .mul(float(1.0).sub(rockOutcropMask.mul(0.82)))
    .mul(urbanGrassWeight)
    .mul(0.68);
  const lushUrbanGrassCol = mix(wildGrassOlive, wildGrassGold, vorPatch.cellId.mul(0.60).add(nMid.mul(0.40)))
    .mul(mix(vec3(1.0), mix(earthDetail, flowerDetail, 0.55), float(0.88)));
  urbanFloor = mix(urbanFloor, lushUrbanGrassCol, lushUrbanGrassMask);
  // Warm compacted dusty-ochre beaten earth inside the Theatre of Dionysus dancing orchestra
  const orchestraEarth = color(0x9b825d).mul(mix(vec3(1.0), earthDetail, float(0.84)));
  urbanFloor = mix(urbanFloor, orchestraEarth, theatreOrchestra.mul(0.92));

  ground = mix(ground, urbanFloor, urbanZone.mul(0.90));

  // 2b. Lush Riparian Green along Eridanos & Ilissos valleys (`#3f572b`–`#587039` mossy grass & damp fertile earth)
  const riparianGrassCol = mix(riparianDeep, riparianMid, smoothstep(0.25, 0.78, nMid.mul(0.55).add(vorPatch.cellId.mul(0.45))))
    .mul(mix(vec3(1.0), valleyTex, float(0.76)));
  const riparianDampCol = mix(riparianDeep.mul(0.76), umberSoil.mul(0.82), smoothstep(0.35, 0.78, float(1.0).sub(nMid)).mul(0.45));
  ground = mix(ground, riparianGrassCol, riparianMask.mul(0.78));
  ground = mix(ground, riparianDampCol, riparianCore.mul(0.52));

  // 2c. Scattered golden & purple Mediterranean wildflower flecks on grassy patches (visible up close in V1/V3/V6/V9!)
  const grassAnywhere = clamp(lushUrbanGrassMask.add(meadowMask.mul(float(1.0).sub(urbanZone))).add(riparianMask.mul(0.5)), 0.0, 1.0)
    .mul(float(1.0).sub(theatreOrchestra));
  ground = mix(ground, color(0xd8b948), goldFlowerMask.mul(grassAnywhere).mul(0.70));
  ground = mix(ground, color(0x8b57a8), purpleFlowerMask.mul(grassAnywhere).mul(0.62));

  // 2d. Broad 35m–160m Macro FBM Biome Clouds (kills ALL subtle ground repetition in V3, V6, V7, V9!):
  //     Sun-bleached limestone dust, dry golden Mediterranean grass, rich olive-green wild herb patches,
  //     dark humic soil near water/hollows, and pale stony karst scree!
  const nonSpecialFloor = float(1.0).sub(theatreOrchestra.mul(0.95));
  const bleachedDustCol = color(0xbba98c).mul(mix(vec3(1.0), gravelDetail, float(0.68)));
  const dryGoldenGrassCol = color(0x888f42).mul(mix(vec3(1.0), valleyTex, float(0.74)));
  const wildHerbOliveCol = color(0x3b5922).mul(mix(vec3(1.0), valleyTex, float(0.76)));
  const humicSoilCol = color(0x473826).mul(mix(vec3(1.0), earthDetail, float(0.72)));
  const karstScreeCol = color(0xa89d8a).mul(mix(vec3(1.0), cliffNormModEarly, float(0.62)));

  const dustCloudMask = smoothstep(0.60, 0.86, nCloud160.mul(0.58).add(nCloud35.mul(0.42)))
    .mul(nonSpecialFloor).mul(0.22);
  const goldGrassCloudMask = smoothstep(0.50, 0.80, nCloud35.mul(0.55).add(float(1.0).sub(nCloud160).mul(0.45)))
    .mul(urbanGrassWeight).mul(smoothstep(0.68, 0.88, up)).mul(0.36);
  const herbCloudMask = smoothstep(0.48, 0.80, nMacro.mul(0.52).add(float(1.0).sub(nCloud35).mul(0.48)))
    .mul(urbanGrassWeight).mul(smoothstep(0.60, 0.86, up)).mul(0.42);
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

  // Dedicated Acropolis Summit Plateau (exact Acropolis ellipse, `wp.y > 126`):
  // 100% warm sun-baked dusty buff/ochre-limestone (`#ad9a7a`) with exposed karst outcrops — ZERO green lawn!
  const distAcropolis = vec2(wp.x.add(15.0).div(195.0), wp.z.add(10.0).div(115.0)).length();
  const acropolisBedrock = smoothstep(float(124.0), float(136.0), wp.y)
    .mul(float(1.0).sub(smoothstep(float(0.85), float(1.08), distAcropolis)));
  const bedrockLedgeMask = acropolisBedrock.mul(smoothstep(0.24, 0.70, vorPatch.cellId.mul(0.55).add(nMid.mul(0.45))));
  const cliffNormMod = cliffNormModEarly;
  const summitLimestoneCol = mix(
    color(0xac9978).mul(mix(vec3(1.0), earthDetail, float(0.76))),
    atticLimestone.mul(cliffNormMod),
    smoothstep(0.30, 0.70, bedrockLedgeMask)
  );
  ground = mix(ground, summitLimestoneCol, acropolisBedrock);

  // 4. Coastal Phaleron / Piraeus sand & dark wet waterline near sea level
  const beachMask = float(1.0).sub(smoothstep(float(0.6), float(6.0), wp.y));
  const wetMask = float(1.0).sub(smoothstep(float(0.0), float(1.3), wp.y));
  const shoreCol = mix(sandCol.mul(earthDetail), wetSandCol.mul(earthDetail), wetMask.mul(0.82));
  ground = mix(ground, shoreCol, beachMask);

  // 5. Distant Penteli / Hymettus / Parnitha / Tourkovounia mountains (rocky karst strata + dark-olive macchia scrub)
  // Gate by distCore > 350m so mountain macchia NEVER bleeds onto the Acropolis summit plateau!
  const hiMask = smoothstep(float(155.0), float(460.0), wp.y).mul(smoothstep(float(300.0), float(620.0), distCore));
  const mtnRockMod = cliffNormModEarly;
  const hiCrags = mix(mountainDark, mountainPale.mul(0.78), clamp(karstRidge.mul(0.60).add(nMid.mul(0.40)), 0.0, 1.0)).mul(mtnRockMod);
  const mtnMacchia = smoothstep(0.32, 0.64, nRegional.mul(0.40).add(nMacro.mul(0.38)).add(nMid.mul(0.22)))
    .mul(float(1.0).sub(smoothstep(0.18, 0.42, slope)));
  const mtnScree = smoothstep(0.48, 0.76, nMacro).mul(smoothstep(0.10, 0.28, slope));
  let hiMountain = mix(hiCrags, mix(oliveScrub, dryPhrygana, nMid.mul(0.42)).mul(mix(vec3(1.0), mtnRockMod, float(0.55))), mtnMacchia.mul(0.84));
  hiMountain = mix(hiMountain, terraRossa.mul(mtnRockMod), mtnScree.mul(0.42));
  ground = mix(ground, hiMountain, hiMask.mul(0.88));

  // 6. Unified Warm Weathered Grey-Buff Attica Karst Cliffs (`#9c9282`–`#b4a895`, never >0.72 lum, never charcoal-slate!):
  const organicSlope = slope.add(karstRidge.sub(0.5).mul(0.06));
  const cliffMask = smoothstep(float(0.08), float(0.22), organicSlope);
  const steepStrataMask = smoothstep(float(0.26), float(0.44), slope);

  // Crisp angular karst fracture crevices & dusty golden-ochre rock cracks (0 extra 3D noise!)
  const vertCrack = float(1.0).sub(smoothstep(0.05, 0.24, abs(nMid.mul(2.0).sub(1.0))));
  const angularFissure = clamp(
    karstFissure.mul(0.46).add(vertCrack.mul(steepStrataMask).mul(0.44)),
    0.0,
    0.72,
  );
  // Calibrated warm weathered grey-buff Attica limestone (matches media/shot1.jpg rock on BOTH sunlit West & shaded South cliffs!)
  const karstGreyBuff = mix(color(0x8a806f), color(0xa69b88), clamp(karstRidge.mul(0.55).add(nCloud35.mul(0.45)), 0.0, 1.0));
  let cliffCol = karstGreyBuff.mul(cliffNormMod).mul(float(0.76).add(karstRidge.mul(0.18)));
  // Warm dusty limestone-ochre scree & sunlit weathering pockets
  cliffCol = mix(cliffCol, color(0x9a896f).mul(cliffNormMod), smoothstep(0.48, 0.82, nMacro.mul(0.55).add(vorPatch.cellId.mul(0.45))).mul(0.32));
  // Warm dusty umber-ochre rock crevices (never cold dark charcoal!)
  cliffCol = mix(cliffCol, color(0x4d4133), angularFissure.mul(0.50));
  const shelfScrub = smoothstep(0.16, 0.38, up).mul(smoothstep(0.52, 0.80, nCloud35)).mul(0.36);
  cliffCol = mix(cliffCol, garrigueCol, shelfScrub);

  const finalCol = mix(ground, cliffCol, cliffMask);

  // 7. Crisp fractured karst normal relief + 4K stony earth normals (0 extra 3D noise ALU!)
  const groundNormMix = mix(
    groundPbrNorm.mul(fDetail.mul(0.80).add(fNear.mul(0.40))),
    cliffPbrNorm.mul(fDetail.mul(0.85)),
    bedrockLedgeMask.mul(0.72)
  );
  const pbrNormDelta = mix(
    groundNormMix,
    cliffPbrNorm.mul(fDetail.mul(1.22).add(farMtnFade.mul(0.55))),
    cliffMask
  );

  const nPertW = perturbWorldNormal(nW, pbrNormDelta, 0.88);

  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  mat.colorNode = finalCol;
  // Strictly matte dry limestone cliffs (`0.84 - 0.96`) — KILLS V1 shiny diagonal washboard highlights!
  mat.roughnessNode = clamp(
    mix(
      groundPbrRough.mul(0.55).add(0.42),
      cliffPbrRough.mul(0.28).add(0.72),
      cliffMask
    ).sub(wetMask.mul(beachMask).mul(0.45)),
    0.40,
    0.98
  );
  const pbrAo = mix(groundPbrAo, cliffPbrAo, cliffMask);
  mat.aoNode = clamp(
    mix(float(0.58), float(1.0), pbrAo).mul(float(1.0).sub(cliffMask.mul(karstFissure).mul(0.34))),
    0.34,
    1.0
  );

  return mat;
}

/** WebGPU/TSL Saronic Gulf / Phaleron Bay Aegean Sea Material with animated dual-wave ripples & solar glitter path. */
function createAegeanSeaMaterial() {
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.08,
    metalness: 0.06,
    fog: false,
  });
  mat.name = 'aegean-sea-tsl';

  const wp = positionWorld;
  const toCam = cameraPosition.sub(wp);
  const dist = toCam.length();
  const viewDir = normalize(toCam);

  // Smooth distance attenuation so far horizon waves shimmer cleanly without moire aliasing
  const fWaveMid = float(1.0).sub(smoothstep(float(1400.0), float(14000.0), dist));
  const fWaveFine = float(1.0).sub(smoothstep(float(350.0), float(4500.0), dist));

  const t = time.mul(0.42);

  // Dual-wave directional Etesian swell + opposing cross-wave ripples + sparkling capillary noise
  const waveH = (x, z) => {
    // Primary NW->SE Etesian wind swell (Gerstner-like sharpened sine + noise)
    const phA = x.mul(0.024).add(z.mul(0.017)).add(t.mul(1.15));
    const phB = x.mul(-0.019).add(z.mul(0.031)).sub(t.mul(0.88));
    const swell = sin(phA).mul(0.30).add(sin(phB).mul(0.22));
    const p1 = vec3(x.mul(0.012).add(t.mul(0.48)), z.mul(0.014).sub(t.mul(0.34)), t.mul(0.22));
    const p2 = vec3(x.mul(0.048).sub(t.mul(1.05)), z.mul(0.042).add(t.mul(0.82)), t.mul(0.38));
    const p3 = vec3(x.mul(0.17).add(t.mul(1.85)), z.mul(0.16).sub(t.mul(1.45)), t.mul(0.58));
    const h1 = mx_noise_float(p1).mul(0.48).add(swell.mul(0.45));
    const h2 = mx_noise_float(p2).mul(0.26).mul(fWaveMid);
    const h3 = mx_noise_float(p3).mul(0.095).mul(fWaveFine);
    return h1.add(h2).add(h3);
  };

  // World-space finite-difference dual-wave slope -> crisp animated ripple normal
  const eps = float(0.42);
  const h0 = waveH(wp.x, wp.z);
  const dhx = waveH(wp.x.add(eps), wp.z).sub(h0).div(eps);
  const dhz = waveH(wp.x, wp.z.add(eps)).sub(h0).div(eps);
  const waveAmp = float(0.62);
  const nW = normalize(vec3(dhx.mul(waveAmp).negate(), float(1.0), dhz.mul(waveAmp).negate()));

  mat.normalNode = transformNormalByViewMatrix(nW, cameraViewMatrix);

  // True Schlick Fresnel (water n = 1.333 -> F0 = 0.02)
  const ndotv = clamp(dot(nW, viewDir), 0.0, 1.0);
  const fresnel = float(0.02).add(float(0.98).mul(pow(float(1.0).sub(ndotv), float(5.0))));

  // Vivid sparkling Aegean cobalt-to-turquoise Saronic Gulf (gleams unmistakably across V7 horizon!)
  const crestMask = clamp(h0.mul(0.88).add(0.5), 0.0, 1.0);
  const deepCobalt = color(0x03388f);
  const midAegean = color(0x077ed4);
  const nearshoreTurquoise = color(0x0ecae3);
  const sunlitFoamTint = color(0xbef8ff);
  const shoreGlow = float(1.0).sub(smoothstep(float(4200.0), float(12000.0), wp.xz.length()));
  let waterBody = mix(deepCobalt, midAegean, clamp(crestMask.mul(0.68).add(shoreGlow.mul(0.44)), 0.0, 1.0));
  waterBody = mix(waterBody, nearshoreTurquoise, clamp(crestMask.mul(0.44).add(shoreGlow.mul(0.68)), 0.0, 0.92));
  // Sunlit turquoise subsurface scatter on wave crests facing the sun
  const crestScatter = smoothstep(0.54, 0.88, crestMask).mul(max(dot(nW, SKY_UNIFORMS.sunDir), float(0.0))).mul(0.42);
  waterBody = mix(waterBody, sunlitFoamTint, crestScatter);

  // Crisp Fresnel sky reflection along rippled reflection vector
  const refl = reflect(viewDir.negate(), nW);
  const reflSky = mix(
    SKY_UNIFORMS.midSkyColor.mul(0.95),
    SKY_UNIFORMS.zenithColor.mul(1.25),
    pow(clamp(refl.y, 0.0, 1.0), float(0.46))
  );

  // Triple-lobe crisp solar specular sun-glitter path dancing across Aegean wave facets & V7 sea horizon
  const halfVec = normalize(SKY_UNIFORMS.sunDir.add(viewDir));
  const ndoth = clamp(dot(nW, halfVec), 0.0, 1.0);
  const diamondGlint = pow(ndoth, float(340.0)).mul(10.5);
  const midGlitter = pow(ndoth, float(64.0)).mul(3.40);
  const sunPathSheen = pow(ndoth, float(14.0)).mul(1.22);
  const sunGlint = SKY_UNIFORMS.sunColor.mul(diamondGlint.add(midGlitter).add(sunPathSheen));

  // Smooth atmospheric coastal mist blending the Saronic Gulf softly into the Aegean horizon while keeping vivid turquoise-cobalt!
  const seaHaze = smoothstep(float(3800.0), float(14500.0), dist);
  const coastalMist = mix(SKY_UNIFORMS.horizonColor, SKY_UNIFORMS.midSkyColor, float(0.40)).mul(0.92);

  const seaColRaw = mix(waterBody, reflSky, clamp(fresnel.mul(0.44), 0.0, 0.42));
  const seaCol = mix(seaColRaw, coastalMist, seaHaze.mul(0.68));
  mat.colorNode = seaCol;
  mat.emissiveNode = mix(
    sunGlint.add(waterBody.mul(0.36)).add(reflSky.mul(fresnel).mul(0.18)),
    coastalMist.mul(0.34),
    seaHaze.mul(0.72)
  );
  mat.roughnessNode = clamp(float(0.05).add(float(1.0).sub(fWaveMid).mul(0.08)).add(crestMask.mul(0.03)), 0.05, 0.20);
  return mat;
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

  // Saronic Gulf / Phaleron Bay / Piraeus Sea plane at y = 0.0
  const seaGeo = new THREE.PlaneGeometry(42000, 42000, 1, 1);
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
