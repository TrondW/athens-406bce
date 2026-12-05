// WebGPU + TSL Georeferenced Attica Terrain (Core 2.4km + Macro 30km) & Saronic Gulf Aegean Sea.
// Features ridged-multifractal normal-mapped karst limestone cliffs (sharp angular crags, zero zebra stripes),
// sun-baked Attic terra-rossa + dark-olive Mediterranean maquis/garrigue biomes, fine stony urban ground,
// and animated normal-mapped Aegean Sea waves with Fresnel sky glints.
import * as THREE from 'three/webgpu';
import {
  color, vec3, float, positionWorld, normalWorldGeometry, cameraPosition, cameraViewMatrix,
  transformNormalByViewMatrix,
  mix, smoothstep, clamp, abs, dot, normalize, pow, sin, min, max, reflect, time,
  mx_noise_float, mx_fractal_noise_float,
} from 'three/tsl';
import { heightAt, SEA_LEVEL } from './athens_heightfield.js';
import { SKY_UNIFORMS } from '../core/webgpu_sky.js';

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

/** WebGPU/TSL Attica Biome & Ridged-Karst Normal-Mapped Limestone Terrain Material. */
function createAtticaTerrainMaterial() {
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.90,
    metalness: 0.0,
  });
  mat.name = 'attica-terrain-tsl';

  const wp = positionWorld;
  const nW = normalWorldGeometry;
  const up = clamp(nW.y, 0.0, 1.0);
  const slope = float(1.0).sub(up);

  const dist = cameraPosition.sub(wp).length();
  const fNear = float(1.0).sub(smoothstep(float(45.0), float(380.0), dist));
  const fDetail = float(1.0).sub(smoothstep(float(160.0), float(1600.0), dist));
  const fMacroBump = float(1.0).sub(smoothstep(float(1600.0), float(14000.0), dist));

  // Multi-scale procedural Attic geology, terra-rossa patches & maquis ecology
  const nRegional = mx_fractal_noise_float(wp.mul(0.0012), 3, 2.05, 0.52).mul(0.5).add(0.5);
  const nMacro = mx_fractal_noise_float(wp.mul(0.0065), 3, 2.05, 0.52).mul(0.5).add(0.5);
  const nMid = mx_fractal_noise_float(wp.mul(0.036), 3, 2.05, 0.50).mul(0.5).add(0.5);
  const nDetail = mx_fractal_noise_float(wp.mul(0.24), 2, 2.1, 0.50).mul(0.5).add(0.5);
  const nGrit = mx_noise_float(wp.mul(1.85)).mul(0.5).add(0.5);

  // Ridged-multifractal karst limestone geology (angular fractured crags & broken ledges, zero cellular blobs)
  const rockWarp = mx_fractal_noise_float(wp.mul(0.020), 2, 2.0, 0.5);
  const wpRock = wp.add(vec3(rockWarp.mul(7.0), rockWarp.mul(2.8), rockWarp.mul(-6.2)));
  const rBig = float(1.0).sub(abs(mx_noise_float(vec3(wpRock.x.mul(0.042), wpRock.y.mul(0.085), wpRock.z.mul(0.042)))));
  const rMid = float(1.0).sub(abs(mx_noise_float(vec3(wpRock.x.mul(0.115), wpRock.y.mul(0.21), wpRock.z.mul(0.115)))));
  const rFine = float(1.0).sub(abs(mx_noise_float(wpRock.mul(0.36))));
  // Sharp angular limestone cracks where ridge troughs pinch
  const karstRidge = rBig.mul(0.55).add(rMid.mul(0.30)).add(rFine.mul(0.15));
  const karstFissure = clamp(
    float(1.0).sub(smoothstep(0.18, 0.52, rBig)).mul(0.75)
      .add(float(1.0).sub(smoothstep(0.20, 0.50, rMid)).mul(0.45)),
    0.0,
    1.0
  );
  // Subtle broken geological strata interrupted by vertical rock faces
  const brokenBed = mix(
    float(0.5),
    sin(wp.y.mul(0.42).add(rockWarp.mul(6.2))).mul(0.5).add(0.5),
    smoothstep(0.32, 0.72, rBig)
  );

  // Rich, photographic Mediterranean summer Attic linear-calibrated palette
  const wetSandCol = color(0x6b5840);       // Wet shoreline pebbles near sea level
  const sandCol = color(0xb69c72);          // Phaleron / Piraeus warm sandy shore
  const terraRossa = color(0x7c5436);       // Sun-baked iron-rich Attic terra-rossa earth
  const dryClay = color(0x947652);          // Warm ochre compacted clay & dry hillsides
  const umberSoil = color(0x5a432c);        // Deep fertile soil hollows & shaded earth
  const garrigueCol = color(0x313e1e);      // Deep dark-olive Mediterranean maquis / kermes oak
  const oliveScrub = color(0x222f15);       // Rich dark cypress & olive-grove foliage floor
  const dryPhrygana = color(0x625b35);      // Sun-parched golden summer thyme / phrygana
  const urbanEarth = color(0x8e795b);       // Compacted Agora / Athenian urban earth
  const urbanDust = color(0xa99678);        // Pale limestone dust & trodden gravel paths
  const karstPale = color(0xb9a78c);        // Sun-bleached pale Acropolis / Hymettus limestone crags
  const karstWarm = color(0x937e61);        // Warm weathered buff-ochre karst face
  const karstOchre = color(0x8a643f);       // Iron-oxide stained karst ledges
  const karstCrevice = color(0x362e24);     // Deep shadowed fracture crevices & overhangs
  const mountainPale = color(0xa69b8a);     // High dry Penteli / Hymettus / Parnitha pale limestone
  const mountainDark = color(0x4c463b);     // High mountain fractured crag gullies

  // 1. Valley earth: mottled terra-rossa + dry clay + deeper umber hollows
  let ground = mix(terraRossa, dryClay, smoothstep(0.30, 0.72, nMacro));
  ground = mix(ground, umberSoil, smoothstep(0.58, 0.86, float(1.0).sub(nMid)).mul(0.42));

  // 2. Crisp patchy Mediterranean garrigue / maquis / dark-olive scrubland across Attica plain & hills
  const scrubField = nRegional.mul(0.42).add(nMacro.mul(0.36)).add(nMid.mul(0.22));
  const phryganaMask = smoothstep(0.34, 0.58, scrubField);
  const garrigueMask = smoothstep(0.42, 0.64, scrubField);
  const deepOliveMask = smoothstep(0.56, 0.78, nRegional.mul(0.50).add(nMacro.mul(0.50)));
  ground = mix(ground, dryPhrygana, phryganaMask.mul(0.58));
  ground = mix(ground, garrigueCol, garrigueMask.mul(0.88));
  ground = mix(ground, oliveScrub, deepOliveMask.mul(0.66));

  // 3. Classical Athens urban basin, Acropolis summit & Agora floor (fine compacted stony soil, zero spotty blobs)
  const distCore = wp.xz.length();
  const urbanZone = float(1.0).sub(smoothstep(float(280.0), float(880.0), distCore));
  let urbanFloor = mix(umberSoil, urbanEarth, smoothstep(0.24, 0.74, nMid.mul(0.65).add(nDetail.mul(0.35))));
  urbanFloor = mix(urbanFloor, urbanDust, smoothstep(0.46, 0.80, nDetail.mul(0.60).add(nGrit.mul(0.40))).mul(0.56));
  // Subtle dry grass/thyme tufts around edges of unpaved urban earth
  const urbanTuft = smoothstep(0.66, 0.84, nMid).mul(smoothstep(0.45, 0.78, nDetail)).mul(0.24);
  urbanFloor = mix(urbanFloor, dryPhrygana, urbanTuft);
  ground = mix(ground, urbanFloor, urbanZone.mul(0.80));

  // 4. Coastal Phaleron / Piraeus sand & dark wet waterline near sea level
  const beachMask = float(1.0).sub(smoothstep(float(0.6), float(6.0), wp.y));
  const wetMask = float(1.0).sub(smoothstep(float(0.0), float(1.3), wp.y));
  const shoreCol = mix(sandCol, wetSandCol, wetMask.mul(0.82));
  ground = mix(ground, shoreCol, beachMask);

  // 5. High-altitude Penteli / Hymettus / Parnitha pale dry limestone crags (>200m ASL)
  const hiMask = smoothstep(float(200.0), float(520.0), wp.y);
  const hiCrags = mix(mountainDark, mountainPale, clamp(karstRidge.mul(0.65).add(nMid.mul(0.35)), 0.0, 1.0));
  const hiGully = mix(hiCrags, oliveScrub, smoothstep(0.50, 0.76, nMacro).mul(float(1.0).sub(smoothstep(0.14, 0.34, slope))).mul(0.58));
  ground = mix(ground, hiGully, hiMask.mul(0.86));

  // 6. Steep fractured karst limestone cliffs (slope > 0.14: Acropolis, Areopagus, Pnyx, Lycabettus)
  const organicSlope = slope.add(karstRidge.sub(0.5).mul(0.14));
  const cliffMask = smoothstep(float(0.12), float(0.28), organicSlope);

  let cliffCol = mix(karstWarm, karstPale, clamp(karstRidge.mul(0.75).add(brokenBed.mul(0.25)), 0.0, 1.0));
  cliffCol = mix(cliffCol, karstOchre, smoothstep(0.46, 0.78, nMacro.mul(0.60).add(nMid.mul(0.40))).mul(0.46));
  // Deep angular fracture crevices & recessed shadows
  cliffCol = mix(cliffCol, karstCrevice, karstFissure.mul(0.78));
  // Sparse dry olive scrub tucked onto flatter cliff shelves
  const shelfScrub = smoothstep(0.16, 0.32, up).mul(smoothstep(0.54, 0.78, nMid)).mul(0.42);
  cliffCol = mix(cliffCol, garrigueCol, shelfScrub);

  let finalCol = mix(ground, cliffCol, cliffMask);

  // Fine tactile limestone grit & soil texture modulation
  const gritMod = mix(
    float(1.0),
    float(0.86).add(nDetail.mul(0.16)).add(nGrit.mul(0.12).mul(fNear)),
    fDetail
  );
  finalCol = finalCol.mul(gritMod);

  // 7. Fast ridged-multifractal world-space normalNode (high FPS + crisp jagged karst rock & stony earth)
  const epsCliff = float(0.35);
  const cliffHeight = (p) => {
    const b1 = float(1.0).sub(abs(mx_noise_float(vec3(p.x.mul(0.045), p.y.mul(0.095), p.z.mul(0.045))))).mul(0.85);
    const b2 = float(1.0).sub(abs(mx_noise_float(vec3(p.x.mul(0.13), p.y.mul(0.24), p.z.mul(0.13))))).mul(0.36).mul(fDetail);
    const b3 = mx_noise_float(p.mul(0.42)).mul(0.14).mul(fNear);
    return b1.add(b2).add(b3);
  };
  const hc0 = cliffHeight(wpRock);
  const gradCliff = vec3(
    cliffHeight(wpRock.add(vec3(epsCliff, 0.0, 0.0))).sub(hc0),
    cliffHeight(wpRock.add(vec3(0.0, epsCliff, 0.0))).sub(hc0),
    cliffHeight(wpRock.add(vec3(0.0, 0.0, epsCliff))).sub(hc0)
  ).div(epsCliff).mul(cliffMask.mul(0.78).add(hiMask.mul(0.28))).mul(fMacroBump);

  // Fine gravelly soil & stone micro-relief on valley & urban ground (zero spotty artifacts)
  const epsGround = float(0.12);
  const groundHeight = (p) =>
    mx_noise_float(p.mul(0.55)).mul(0.036)
      .add(mx_noise_float(p.mul(2.4)).mul(0.015).mul(fNear));
  const hg0 = groundHeight(wp);
  const gradGround = vec3(
    groundHeight(wp.add(vec3(epsGround, 0.0, 0.0))).sub(hg0),
    float(0.0),
    groundHeight(wp.add(vec3(0.0, 0.0, epsGround))).sub(hg0)
  ).div(epsGround).mul(float(1.0).sub(cliffMask)).mul(0.48).mul(fDetail);

  const totalGrad = gradCliff.add(gradGround);
  const gTan = totalGrad.sub(nW.mul(dot(totalGrad, nW)));
  const gLen = gTan.length();
  const gScale = min(gLen, float(0.78)).div(max(gLen, float(1e-5)));
  const nPertW = normalize(nW.sub(gTan.mul(gScale)));

  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);
  mat.colorNode = finalCol;
  mat.roughnessNode = clamp(
    mix(float(0.93), float(0.78), cliffMask)
      .add(nDetail.sub(0.5).mul(0.12))
      .sub(wetMask.mul(beachMask).mul(0.42)),
    0.35,
    0.98
  );
  mat.aoNode = clamp(float(1.0).sub(cliffMask.mul(karstFissure).mul(0.48)), 0.45, 1.0);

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
  coreMesh.receiveShadow = true;
  group.add(coreMesh);

  // Macro 30 x 30 km Attica Basin skirt (cuts out inner 1140m so overlap seam is clean with zero z-fight)
  const macroGeo = buildTerrainGridGeometry({ halfExtent: 15000, segments: 384, cutoutHalf: 1140 });
  const macroMesh = new THREE.Mesh(macroGeo, terrainMat);
  macroMesh.name = 'terrain-macro-30km';
  macroMesh.castShadow = false;
  macroMesh.receiveShadow = true;
  group.add(macroMesh);

  // Saronic Gulf / Phaleron Bay / Piraeus Sea plane at y = 0.0
  const seaGeo = new THREE.PlaneGeometry(42000, 42000, 1, 1);
  seaGeo.rotateX(-Math.PI / 2);
  const seaMesh = new THREE.Mesh(seaGeo, createAegeanSeaMaterial());
  seaMesh.position.y = SEA_LEVEL;
  seaMesh.name = 'saronic-gulf-sea';
  seaMesh.castShadow = false;
  seaMesh.receiveShadow = true;
  group.add(seaMesh);

  return group;
}
