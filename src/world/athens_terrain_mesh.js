// WebGPU + TSL Georeferenced Attica Terrain (Core 2.4km + Macro 30km) & Saronic Gulf Aegean Sea.
// Samples real 2K CC0 Poly Haven photographic PBR maps (`aerial_ground_rock`, `coast_sand_rocks_02`,
// `marble_cliff_01`, `rock_boulder_dry`) with dual-scale rotated anti-tiling UVs + triplanar cliff mapping,
// layered with Attica terra-rossa, dark-olive maquis/garrigue biomes, and animated Aegean Sea waves.
import * as THREE from 'three/webgpu';
import {
  color, vec3, float, positionWorld, normalWorld, cameraPosition, cameraViewMatrix,
  transformNormalByViewMatrix,
  mix, smoothstep, clamp, abs, dot, normalize, pow, sin, min, max, reflect, time,
  mx_noise_float, mx_fractal_noise_float,
} from 'three/tsl';
import { heightAt, SEA_LEVEL } from './athens_heightfield.js';
import { SKY_UNIFORMS } from '../core/webgpu_sky.js';
import {
  getPbrSet, sampleCliffTriplanarPbr, sampleAntiTileGroundPbr, perturbWorldNormal,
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
      const y = heightAt(x, z);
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

  // Stay strictly <= 6 material texture bindings (+ CSM/PMREM <= 12 total, well under WebGPU 16-slot limit)
  const groundRockPbr = getPbrSet('aerial_ground_rock');
  const cliffPbr = getPbrSet('marble_cliff_01');

  const wp = positionWorld;
  const nW = normalize(normalWorld);
  const up = clamp(nW.y, 0.0, 1.0);
  const slope = float(1.0).sub(up);

  const dist = cameraPosition.sub(wp).length();
  const fNear = float(1.0).sub(smoothstep(float(65.0), float(480.0), dist));
  const fDetail = float(1.0).sub(smoothstep(float(280.0), float(2800.0), dist));
  const fMacroBump = float(1.0).sub(smoothstep(float(2500.0), float(18000.0), dist));

  // Multi-scale procedural Attic geology, terra-rossa patches & maquis ecology masks
  const nRegional = mx_fractal_noise_float(wp.mul(0.0014), 3, 2.1, 0.54).mul(0.5).add(0.5);
  const nMacro = mx_fractal_noise_float(wp.mul(0.0075), 3, 2.08, 0.54).mul(0.5).add(0.5);
  const nMid = mx_fractal_noise_float(wp.mul(0.038), 3, 2.05, 0.52).mul(0.5).add(0.5);

  // Dual-scale rotated anti-tiling 2K photographic ground PBR (`aerial_ground_rock` — 3 bindings, ZERO Play-Doh!)
  const antiTileBlend = clamp(nMacro.mul(0.48).add(smoothstep(float(55.0), float(280.0), dist).mul(0.55)), 0.0, 1.0);
  const pbrEarth = sampleAntiTileGroundPbr(groundRockPbr, wp, 0.14, 0.036, antiTileBlend, 1.25);
  // Reuse same 3 `aerial_ground_rock` bindings at finer pebble scale for crisp close-up gravel/stone grit
  const pbrPebble = sampleAntiTileGroundPbr(groundRockPbr, wp.add(vec3(11.4, 0.0, 19.2)), 0.32, 0.085, antiTileBlend, 1.15);

  // Horizontal-strata triplanar 2K karst cliff PBR (`marble_cliff_01` — 3 bindings, ZERO vertical UV stretching!)
  const pbrCliffA = sampleCliffTriplanarPbr(cliffPbr, wp, nW, 0.115, 1.22);
  const wpCliffRot = vec3(
    wp.x.mul(0.8).sub(wp.z.mul(0.6)),
    wp.y.mul(1.05),
    wp.x.mul(0.6).add(wp.z.mul(0.8))
  ).add(vec3(17.2, 5.4, 23.8));
  const pbrCliffB = sampleCliffTriplanarPbr(cliffPbr, wpCliffRot, nW, 0.044, 0.95);
  // Distant mountain rock strata scale (reusing same 3 bindings — kills smooth Play-Doh mountains in V3 & V9!)
  const pbrMtnRock = sampleCliffTriplanarPbr(cliffPbr, wp, nW, 0.0095, 1.10);
  const farMtnFade = smoothstep(float(450.0), float(1800.0), dist);

  const cliffTexMix = smoothstep(0.28, 0.72, nMid);
  const nearCliffDiff = mix(pbrCliffA.diff, pbrCliffB.diff, cliffTexMix.mul(0.52));
  const nearCliffRough = mix(pbrCliffA.rough, pbrCliffB.rough, cliffTexMix.mul(0.52));
  const nearCliffAo = mix(pbrCliffA.ao, pbrCliffB.ao, cliffTexMix.mul(0.52));
  const nearCliffNorm = mix(pbrCliffA.normalDelta, pbrCliffB.normalDelta, cliffTexMix.mul(0.48));

  const cliffPbrDiff = mix(nearCliffDiff, pbrMtnRock.diff, farMtnFade.mul(0.72));
  const cliffPbrRough = mix(nearCliffRough, pbrMtnRock.rough, farMtnFade.mul(0.72));
  const cliffPbrAo = mix(nearCliffAo, pbrMtnRock.ao, farMtnFade.mul(0.72));
  const cliffPbrNorm = mix(nearCliffNorm, pbrMtnRock.normalDelta, farMtnFade.mul(0.72));

  // Ridged-multifractal macro karst geology (angular fractured crags & crevices across Acropolis, Hymettus & Parnitha)
  const rockWarp = mx_fractal_noise_float(wp.mul(0.018), 2, 2.0, 0.5);
  const wpRock = wp.add(vec3(rockWarp.mul(8.5), rockWarp.mul(3.2), rockWarp.mul(-7.4)));
  const rMtn = float(1.0).sub(abs(mx_noise_float(vec3(wpRock.x.mul(0.0055), wpRock.y.mul(0.014), wpRock.z.mul(0.0055)))));
  const rBig = float(1.0).sub(abs(mx_noise_float(vec3(wpRock.x.mul(0.042), wpRock.y.mul(0.085), wpRock.z.mul(0.042)))));
  const rMid = float(1.0).sub(abs(mx_noise_float(vec3(wpRock.x.mul(0.115), wpRock.y.mul(0.21), wpRock.z.mul(0.115)))));
  const karstRidge = mix(rBig.mul(0.62).add(rMid.mul(0.38)), rMtn.mul(0.65).add(rBig.mul(0.35)), farMtnFade);
  const karstFissure = clamp(
    float(1.0).sub(smoothstep(0.18, 0.50, rBig)).mul(0.75)
      .add(float(1.0).sub(smoothstep(0.20, 0.48, rMid)).mul(0.42)),
    0.0,
    1.0
  );

  // High-contrast normalized photographic detail factors (kills smooth beige mud on Agora, Kerameikos & Theatre!)
  const earthDetail = pow(clamp(pbrEarth.diff.div(vec3(0.226, 0.150, 0.109)), 0.28, 2.10), vec3(1.36));
  const pebbleDetail = pow(clamp(pbrPebble.diff.div(vec3(0.226, 0.150, 0.109)), 0.30, 2.05), vec3(1.30));
  const pebbleMix = smoothstep(0.26, 0.74, nMid);
  const groundTexDetail = mix(earthDetail, pebbleDetail, pebbleMix.mul(0.55));
  const groundPbrRough = mix(pbrEarth.rough, pbrPebble.rough, pebbleMix.mul(0.55));
  const groundPbrAo = mix(pbrEarth.ao, pbrPebble.ao, pebbleMix.mul(0.55));
  const groundPbrNorm = mix(pbrEarth.normalDelta, pbrPebble.normalDelta, pebbleMix.mul(0.55));

  // Rich photographic Mediterranean summer Attic linear-calibrated palette
  const wetSandCol = color(0x635038);       // Wet shoreline pebbles near sea level
  const sandCol = color(0xb2976d);          // Phaleron / Piraeus warm sandy shore
  const terraRossa = color(0x7c5335);       // Sun-baked iron-rich Attic terra-rossa earth
  const dryClay = color(0x91734f);          // Warm ochre compacted clay & dry hillsides
  const umberSoil = color(0x563f28);        // Deep fertile soil hollows & shaded earth
  const garrigueCol = color(0x2f3c1c);      // Deep dark-olive Mediterranean maquis / kermes oak
  const oliveScrub = color(0x202d14);       // Rich dark cypress & olive-grove foliage floor
  const dryPhrygana = color(0x5e5732);      // Sun-parched golden summer thyme / phrygana
  const urbanEarth = color(0x887355);       // Compacted Agora / Athenian urban gravel & earth
  const karstOchre = color(0x8a643f);       // Iron-oxide stained karst ledges
  const karstCrevice = color(0x30281f);     // Deep shadowed fracture crevices & overhangs
  const mountainPale = color(0xa69b8a);     // High dry Penteli / Hymettus / Parnitha pale limestone
  const mountainDark = color(0x4a4439);     // High mountain fractured crag gullies

  // 1. Valley earth: real photographic `aerial_ground_rock` + terra-rossa / dry clay / umber variation
  let ground = mix(terraRossa, dryClay, smoothstep(0.30, 0.72, nMacro));
  ground = mix(ground, umberSoil, smoothstep(0.58, 0.86, float(1.0).sub(nMid)).mul(0.42));
  ground = mix(ground.mul(groundTexDetail), pbrEarth.diff.mul(1.12), float(0.38).mul(fDetail));

  // 2. Patchy Mediterranean garrigue / maquis / dark-olive scrubland across Attica plain & hills
  const scrubField = nRegional.mul(0.42).add(nMacro.mul(0.36)).add(nMid.mul(0.22));
  const phryganaMask = smoothstep(0.34, 0.58, scrubField);
  const garrigueMask = smoothstep(0.42, 0.64, scrubField);
  const deepOliveMask = smoothstep(0.56, 0.78, nRegional.mul(0.50).add(nMacro.mul(0.50)));
  ground = mix(ground, dryPhrygana.mul(mix(vec3(1.0), groundTexDetail, float(0.65))), phryganaMask.mul(0.56));
  ground = mix(ground, garrigueCol.mul(mix(vec3(1.0), groundTexDetail, float(0.55))), garrigueMask.mul(0.86));
  ground = mix(ground, oliveScrub.mul(mix(vec3(1.0), groundTexDetail, float(0.45))), deepOliveMask.mul(0.64));

  // 3. Classical Athens urban basin, Acropolis bedrock summit & Agora compacted rocky gravel
  const distCore = wp.xz.length();
  const urbanZone = float(1.0).sub(smoothstep(float(260.0), float(880.0), distCore));
  // Rich, warm sun-baked compacted Attic earth + exposed rocky gravel (zero flat pale beige!)
  let urbanFloor = mix(pbrEarth.diff.mul(0.92), urbanEarth.mul(pebbleDetail), pebbleMix.mul(0.55));
  urbanFloor = mix(urbanFloor, umberSoil.mul(earthDetail), smoothstep(0.54, 0.86, float(1.0).sub(nMid)).mul(0.42));
  // Exposed weathered karst limestone bedrock patches on Acropolis summit plateau
  const acropolisBedrock = smoothstep(float(138.0), float(152.0), wp.y).mul(float(1.0).sub(smoothstep(float(150.0), float(260.0), distCore)));
  urbanFloor = mix(urbanFloor, cliffPbrDiff.mul(0.78), acropolisBedrock.mul(smoothstep(0.36, 0.72, nMid)).mul(0.68));
  // Subtle dry grass/thyme tufts tucked into rocky urban pockets
  const urbanTuft = smoothstep(0.64, 0.84, nMid).mul(smoothstep(0.46, 0.80, pbrEarth.ao)).mul(0.30);
  urbanFloor = mix(urbanFloor, dryPhrygana.mul(earthDetail), urbanTuft);
  ground = mix(ground, urbanFloor, urbanZone.mul(0.86));

  // 4. Coastal Phaleron / Piraeus sand & dark wet waterline near sea level
  const beachMask = float(1.0).sub(smoothstep(float(0.6), float(6.0), wp.y));
  const wetMask = float(1.0).sub(smoothstep(float(0.0), float(1.3), wp.y));
  const shoreCol = mix(sandCol.mul(pebbleDetail), wetSandCol.mul(pebbleDetail), wetMask.mul(0.82));
  ground = mix(ground, shoreCol, beachMask);

  // 5. Distant Penteli / Hymettus / Parnitha / Tourkovounia mountains (rocky karst strata + dark-olive macchia scrub)
  const hiMask = smoothstep(float(150.0), float(460.0), wp.y);
  const mtnRockMod = pow(clamp(pbrMtnRock.diff.div(vec3(0.42, 0.31, 0.21)), 0.36, 1.75), vec3(1.30));
  const hiCrags = mix(mountainDark, mountainPale.mul(0.76), clamp(karstRidge.mul(0.60).add(nMid.mul(0.40)), 0.0, 1.0)).mul(mtnRockMod);
  // Crisp patchy dark-olive macchia / kermes oak / ochre scree breakup across mountain ridges (kills Play-Doh hills!)
  const mtnMacchia = smoothstep(0.32, 0.64, nRegional.mul(0.40).add(nMacro.mul(0.38)).add(nMid.mul(0.22)))
    .mul(float(1.0).sub(smoothstep(0.18, 0.42, slope)));
  const mtnScree = smoothstep(0.48, 0.76, nMacro).mul(smoothstep(0.10, 0.28, slope));
  let hiMountain = mix(hiCrags, oliveScrub.mul(mix(vec3(1.0), mtnRockMod, float(0.55))), mtnMacchia.mul(0.82));
  hiMountain = mix(hiMountain, terraRossa.mul(mtnRockMod), mtnScree.mul(0.42));
  ground = mix(ground, hiMountain, hiMask.mul(0.88));

  // 6. Steep fractured karst limestone cliffs (slope > 0.10: Acropolis, Areopagus, Pnyx, Lycabettus, Hymettus)
  const organicSlope = slope.add(karstRidge.sub(0.5).mul(0.14));
  const cliffMask = smoothstep(float(0.10), float(0.25), organicSlope);

  // Rugged weathered horizontal-strata karst limestone (dark crevice AO + ochre stains + shelf scrub)
  let cliffCol = cliffPbrDiff.mul(float(0.58).add(karstRidge.mul(0.32)));
  cliffCol = mix(cliffCol, karstOchre.mul(mix(vec3(1.0), earthDetail, float(0.55))), smoothstep(0.42, 0.76, nMacro.mul(0.60).add(nMid.mul(0.40))).mul(0.42));
  cliffCol = mix(cliffCol, karstCrevice, karstFissure.mul(0.84));
  const shelfScrub = smoothstep(0.14, 0.34, up).mul(smoothstep(0.46, 0.74, nMid)).mul(0.52);
  cliffCol = mix(cliffCol, garrigueCol, shelfScrub);

  const finalCol = mix(ground, cliffCol, cliffMask);

  // 7. Combine macro geological ridged cliff/mountain relief + real 2K photographic normal maps
  const epsCliff = float(0.45);
  const cliffHeight = (p) => {
    const b0 = float(1.0).sub(abs(mx_noise_float(vec3(p.x.mul(0.007), p.y.mul(0.016), p.z.mul(0.007))))).mul(1.85).mul(farMtnFade);
    const b1 = float(1.0).sub(abs(mx_noise_float(vec3(p.x.mul(0.045), p.y.mul(0.095), p.z.mul(0.045))))).mul(0.82);
    const b2 = float(1.0).sub(abs(mx_noise_float(vec3(p.x.mul(0.13), p.y.mul(0.24), p.z.mul(0.13))))).mul(0.32).mul(fDetail);
    return b0.add(b1).add(b2);
  };
  const hc0 = cliffHeight(wpRock);
  const mtnSlopeBoost = smoothstep(float(0.05), float(0.22), slope).mul(farMtnFade).mul(0.68);
  const gradCliffMacro = vec3(
    cliffHeight(wpRock.add(vec3(epsCliff, 0.0, 0.0))).sub(hc0),
    cliffHeight(wpRock.add(vec3(0.0, epsCliff, 0.0))).sub(hc0),
    cliffHeight(wpRock.add(vec3(0.0, 0.0, epsCliff))).sub(hc0)
  ).div(epsCliff).mul(cliffMask.mul(0.64).add(hiMask.mul(0.36)).add(mtnSlopeBoost)).mul(fMacroBump);

  // Tangent-plane photographic normal perturbation (ground pebbles/earth + horizontal-strata cliff rock + mountain strata)
  const pbrNormDelta = mix(
    groundPbrNorm.mul(fDetail.mul(0.75).add(fNear.mul(0.40))).add(pbrMtnRock.normalDelta.mul(farMtnFade.mul(hiMask).mul(0.65))),
    cliffPbrNorm.mul(fDetail.add(farMtnFade.mul(0.55))),
    cliffMask
  );

  // Combine: subtract macro height gradient + add tangent-space photographic normal delta
  const totalDeltaW = pbrNormDelta.sub(gradCliffMacro);
  const nPertW = perturbWorldNormal(nW, totalDeltaW, 0.80);

  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  mat.colorNode = finalCol;
  mat.roughnessNode = clamp(
    mix(groundPbrRough, cliffPbrRough, cliffMask)
      .mul(0.75)
      .add(mix(float(0.26), float(0.20), cliffMask))
      .sub(wetMask.mul(beachMask).mul(0.45)),
    0.34,
    0.98
  );
  const pbrAo = mix(groundPbrAo, cliffPbrAo, cliffMask);
  mat.aoNode = clamp(
    mix(float(0.52), float(1.0), pbrAo).mul(float(1.0).sub(cliffMask.mul(karstFissure).mul(0.44))),
    0.30,
    1.0
  );

  return mat;
}

/** WebGPU/TSL Saronic Gulf / Phaleron Bay Aegean Sea Material with animated normal-mapped waves. */
function createAegeanSeaMaterial() {
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.12,
    metalness: 0.05,
  });
  mat.name = 'aegean-sea-tsl';

  const wp = positionWorld;
  const toCam = cameraPosition.sub(wp);
  const dist = toCam.length();
  const viewDir = normalize(toCam);

  // Smooth distance attenuation so far horizon waves don't alias into moire
  const fWaveMid = float(1.0).sub(smoothstep(float(1200.0), float(12000.0), dist));
  const fWaveFine = float(1.0).sub(smoothstep(float(300.0), float(3800.0), dist));

  const t = time.mul(0.32);

  // 3-octave animated Aegean wave heightfield (Etesian swell + cross wind chop + sparkling capillaries)
  const waveH = (x, z) => {
    const p1 = vec3(x.mul(0.011).add(t.mul(0.45)), z.mul(0.013).sub(t.mul(0.32)), t.mul(0.18));
    const p2 = vec3(x.mul(0.042).sub(t.mul(0.95)), z.mul(0.036).add(t.mul(0.75)), t.mul(0.34));
    const p3 = vec3(x.mul(0.15).add(t.mul(1.6)), z.mul(0.14).sub(t.mul(1.3)), t.mul(0.52));
    const h1 = mx_noise_float(p1).mul(0.52);
    const h2 = mx_noise_float(p2).mul(0.22).mul(fWaveMid);
    const h3 = mx_noise_float(p3).mul(0.065).mul(fWaveFine);
    return h1.add(h2).add(h3);
  };

  // World-space finite-difference wave slope -> exact wave normal
  const eps = float(0.45);
  const h0 = waveH(wp.x, wp.z);
  const dhx = waveH(wp.x.add(eps), wp.z).sub(h0).div(eps);
  const dhz = waveH(wp.x, wp.z.add(eps)).sub(h0).div(eps);
  const waveAmp = float(0.54);
  const nW = normalize(vec3(dhx.mul(waveAmp).negate(), float(1.0), dhz.mul(waveAmp).negate()));

  mat.normalNode = transformNormalByViewMatrix(nW, cameraViewMatrix);

  // True Schlick Fresnel (water n = 1.33 -> F0 = 0.02)
  const ndotv = clamp(dot(nW, viewDir), 0.0, 1.0);
  const fresnel = float(0.02).add(float(0.98).mul(pow(float(1.0).sub(ndotv), float(5.0))));

  // Deep sapphire-cobalt Saronic Gulf + luminous Aegean turquoise-teal crests & nearshore glow
  const crestMask = clamp(h0.mul(0.9).add(0.5), 0.0, 1.0);
  const deepAegean = color(0x061f3f);
  const midAegean = color(0x0b3c5e);
  const turquoise = color(0x13697a);
  const shoreGlow = float(1.0).sub(smoothstep(float(4500.0), float(9500.0), wp.xz.length()));
  let waterBody = mix(deepAegean, midAegean, crestMask.mul(0.65));
  waterBody = mix(waterBody, turquoise, clamp(crestMask.mul(0.42).add(shoreGlow.mul(0.32)), 0.0, 0.72));

  // Sky reflection along rippled reflection vector
  const refl = reflect(viewDir.negate(), nW);
  const reflSky = mix(
    SKY_UNIFORMS.horizonColor.mul(0.92),
    SKY_UNIFORMS.zenithColor.mul(1.08),
    pow(clamp(refl.y, 0.0, 1.0), float(0.55))
  );

  // Crisp GGX-like dual-lobe solar glints dancing across wave facets
  const halfVec = normalize(SKY_UNIFORMS.sunDir.add(viewDir));
  const ndoth = clamp(dot(nW, halfVec), 0.0, 1.0);
  const tightGlint = pow(ndoth, float(320.0)).mul(3.4);
  const broadSheen = pow(ndoth, float(44.0)).mul(0.38);
  const sunGlint = SKY_UNIFORMS.sunColor.mul(tightGlint.add(broadSheen));

  const seaCol = mix(waterBody, reflSky, clamp(fresnel.mul(0.88), 0.0, 0.86));
  mat.colorNode = seaCol;
  mat.emissiveNode = sunGlint.add(reflSky.mul(fresnel).mul(0.18));
  mat.roughnessNode = clamp(float(0.08).add(float(1.0).sub(fWaveMid).mul(0.10)).add(crestMask.mul(0.05)), 0.05, 0.24);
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
  const macroGeo = buildTerrainGridGeometry({ halfExtent: 15000, segments: 384, cutoutHalf: 1140 });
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
