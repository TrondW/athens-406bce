// WebGPU + TSL Georeferenced Attica Terrain (Core 2.4km + Macro 30km) & Saronic Gulf Sea.
import * as THREE from 'three/webgpu';
import {
  color, vec2, vec3, float, positionWorld, normalWorld, cameraPosition,
  mix, smoothstep, clamp, abs, dot, normalize, pow, time,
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

/** WebGPU/TSL Attica Biome & Karst Limestone Material. */
function createAtticaTerrainMaterial() {
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.90,
    metalness: 0.0,
  });
  mat.name = 'attica-terrain-tsl';

  const wp = positionWorld;
  const wn = normalWorld;
  const up = clamp(wn.y, 0.0, 1.0);
  const slope = float(1.0).sub(up);

  // Multi-scale procedural Attic geology & vegetation variation
  const nMacro = mx_fractal_noise_float(wp.mul(0.0022), 3, 2.0, 0.5).mul(0.5).add(0.5);
  const nMid = mx_fractal_noise_float(wp.mul(0.018), 3, 2.0, 0.5).mul(0.5).add(0.5);
  const nDetail = mx_noise_float(wp.mul(0.16)).mul(0.5).add(0.5);

  // Limestone horizontal strata for steep cliffs (Acropolis, Areopagus, Pnyx, Lycabettus, Hymettus)
  const strata = mx_noise_float(vec3(wp.x.mul(0.03), wp.y.mul(0.28), wp.z.mul(0.03))).mul(0.5).add(0.5);

  // Authentic Mediterranean summer Attic palette (linear-friendly values)
  const sandCol = color(0xc9b48a);        // Phaleron / Piraeus coastal sand & pebble
  const earthCol = color(0x9b805e);       // Sun-baked Attic terra rossa / compacted Agora/road clay
  const garrigueCol = color(0x5f6b41);    // Dry thyme, olive scrub & Mediterranean maquis
  const oliveCol = color(0x495736);       // Deeper olive & plane grove valleys
  const karstLight = color(0xbfb39d);     // Exposed pale Acropolis / Hymettus limestone
  const karstDark = color(0x7c7263);      // Weathered cliff crevices & karst ledges
  const mountainCol = color(0xa59a8a);    // High dry Penteli / Hymettus mountain stone (>420m)

  // Valley earth vs olive/garrigue scrub
  const vegMask = smoothstep(0.32, 0.72, nMacro.mul(0.65).add(nMid.mul(0.35)));
  let ground = mix(earthCol, garrigueCol, vegMask);
  ground = mix(ground, oliveCol, smoothstep(0.62, 0.88, nMacro).mul(0.55));

  // Subtle dusty pale trail/urban floor inside the central Athens bowl (within ~650m of Acropolis/Agora)
  const distCore = wp.xz.length();
  const urbanDust = float(1.0).sub(smoothstep(220.0, 780.0, distCore));
  ground = mix(ground, color(0xb79f7d), urbanDust.mul(0.52));

  // Coastal sand near sea level (<5.5m ASL)
  const beachMask = float(1.0).sub(smoothstep(0.5, 6.5, wp.y));
  ground = mix(ground, sandCol, beachMask);

  // High mountain bare limestone (>340m on Hymettus, Penteli, Parnitha)
  const hiMask = smoothstep(280.0, 620.0, wp.y);
  ground = mix(ground, mountainCol, hiMask.mul(0.78));

  // Steep limestone cliffs (Acropolis karst faces, Pnyx rock, Lycabettus)
  const cliffMask = smoothstep(0.11, 0.30, slope);
  const cliffCol = mix(karstDark, karstLight, clamp(strata.mul(0.7).add(nDetail.mul(0.3)), 0.0, 1.0));
  let finalCol = mix(ground, cliffCol, cliffMask);

  // Subtle micro-detail modulation
  finalCol = finalCol.mul(float(0.88).add(nDetail.mul(0.22)));

  mat.colorNode = finalCol;
  mat.roughnessNode = clamp(mix(float(0.92), float(0.76), cliffMask).add(nDetail.sub(0.5).mul(0.12)), 0.55, 0.98);
  return mat;
}

/** WebGPU/TSL Saronic Gulf / Phaleron Bay Aegean Sea Material. */
function createAegeanSeaMaterial() {
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.14,
    metalness: 0.08,
  });
  mat.name = 'aegean-sea-tsl';

  const wp = positionWorld;
  const viewDir = normalize(cameraPosition.sub(wp));
  const fresnel = pow(clamp(float(1.0).sub(abs(viewDir.y)), 0.0, 1.0), float(4.2));

  // Multi-scale animated wave shimmer
  const t = time.mul(0.25);
  const w1 = mx_noise_float(vec3(wp.x.mul(0.015).add(t), wp.z.mul(0.015).sub(t.mul(0.7)), t.mul(0.3)));
  const w2 = mx_noise_float(vec3(wp.x.mul(0.06).sub(t.mul(1.4)), wp.z.mul(0.055).add(t), t.mul(0.5)));
  const ripple = w1.mul(0.6).add(w2.mul(0.4)).mul(0.5).add(0.5);

  // Deep Aegean sapphire-cobalt -> reflective Mediterranean sky toward horizon
  const deepAegean = color(0x0b2d4f);
  const turquoise = color(0x165b73);
  const baseWater = mix(deepAegean, turquoise, ripple.mul(0.38));

  // Specular sun glitter path
  const halfVec = normalize(SKY_UNIFORMS.sunDir.add(viewDir));
  const nPerturb = normalize(vec3(w1.mul(0.06), float(1.0), w2.mul(0.06)));
  const glint = pow(clamp(dot(nPerturb, halfVec), 0.0, 1.0), float(180.0)).mul(2.2);

  const seaCol = mix(baseWater, SKY_UNIFORMS.horizonColor.mul(0.85), clamp(fresnel.mul(0.72), 0.0, 0.78))
    .add(SKY_UNIFORMS.sunColor.mul(glint));

  mat.colorNode = seaCol;
  mat.roughnessNode = clamp(float(0.11).add(ripple.mul(0.09)), 0.06, 0.28);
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

  // Macro 30 x 30 km Attica Basin skirt (cuts out inner 1160m so overlap seam is clean with zero z-fight)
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
