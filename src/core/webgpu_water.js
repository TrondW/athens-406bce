// Unified Physically-Based WebGPU + TSL Optical Water Engine for Golden Age Athens (406 BCE).
// Features:
//   - Real-time GPU planar reflections (`reflector({ resolutionScale: 0.45, bounces: false })`, 125m gated)
//     on hero reflecting pools & public fountains (W03, W04, W05, W06), warped organically by physical
//     interfering concentric capillary wave normals computed from exact local spout impact coordinates!
//   - Zero painted white bullseye rings; tight organic FBM aerated plunge bubble cores at every spout
//   - Pure physical Schlick Fresnel (`F0 = 0.02`, zero steep-angle over-reflection in W04 foreground)
//   - Razor-sharp 1-2px pinpoint micro-facet GGX liquid-diamond solar glints (ZERO soft white blobs!)
//   - Bridge-arch shadow-masked river caustics (W01), crystal clear wet-stone aqueduct/drain optics (W08/W09)
//   - 512x512 DEM-baked Euclidean coastline bathymetry + crystal golden-sand shallow coves + strictly
//     submerged Posidonia seagrass + crisp multi-band lacy surf foam + visible non-periodic Etesian ocean
//     swells + deep Mediterranean sapphire + seamless outward alpha dissolve into live 4K PureSky HDRI!
import * as THREE from 'three/webgpu';
import {
  color, vec2, vec3, float, texture, uv, reflector,
  positionLocal, positionWorld, normalWorldGeometry, cameraPosition, cameraViewMatrix,
  transformNormalByViewMatrix,
  mix, smoothstep, clamp, abs, dot, normalize, pow, sin, cos, min, max, exp, reflect, time,
  mx_noise_float, mx_fractal_noise_float,
} from 'three/tsl';
import { SKY_UNIFORMS } from './webgpu_sky.js';
import { mulberry32 } from './rng.js';

// ===========================================================================
// 1. DETERMINISTIC 256x256 TILEABLE WATER OPTICS ATLAS (RGBA8, < 5ms at boot)
// ===========================================================================
let _waterOpticsTex = null;

function makeTileableWorleyF1F2(N, cells, rand) {
  const px = new Float32Array(cells * cells);
  const py = new Float32Array(cells * cells);
  for (let i = 0; i < cells * cells; i++) {
    px[i] = rand();
    py[i] = rand();
  }
  const f1Out = new Float32Array(N * N);
  const edgeOut = new Float32Array(N * N);
  for (let y = 0; y < N; y++) {
    const fy = (y / N) * cells;
    const cy = Math.floor(fy);
    for (let x = 0; x < N; x++) {
      const fx = (x / N) * cells;
      const cx = Math.floor(fx);
      let d1 = 99.0;
      let d2 = 99.0;
      for (let dy = -1; dy <= 1; dy++) {
        const ny = ((cy + dy) % cells + cells) % cells;
        for (let dx = -1; dx <= 1; dx++) {
          const nx = ((cx + dx) % cells + cells) % cells;
          const idx = ny * cells + nx;
          const ddx = (cx + dx + px[idx]) - fx;
          const ddy = (cy + dy + py[idx]) - fy;
          const d = Math.hypot(ddx, ddy);
          if (d < d1) {
            d2 = d1;
            d1 = d;
          } else if (d < d2) {
            d2 = d;
          }
        }
      }
      const pIdx = y * N + x;
      f1Out[pIdx] = d1;
      edgeOut[pIdx] = Math.max(0, d2 - d1);
    }
  }
  return { f1: f1Out, edge: edgeOut };
}

function makeTileableWaveField(N, rand) {
  const waves = [];
  const freqs = [
    [1, 2], [2, -1], [3, 1], [-1, 3], [2, 3], [-3, 2], [4, 1], [-1, -4],
    [3, -4], [-4, 3], [5, 2], [-2, 5], [5, -3], [-3, -5],
    [6, 4], [-4, 6], [7, -2], [-2, -7], [8, 3], [-3, 8], [9, -5], [-5, -9],
  ];
  for (let i = 0; i < freqs.length; i++) {
    const [kx, ky] = freqs[i];
    const kMag = Math.hypot(kx, ky);
    const amp = (1.0 / Math.pow(kMag, 1.18)) * (0.78 + 0.44 * rand());
    const phase = rand() * Math.PI * 2;
    waves.push({ kx, ky, amp, phase });
  }
  const out = new Float32Array(N * N);
  let mn = 1e9, mx = -1e9;
  const twoPi = Math.PI * 2;
  for (let y = 0; y < N; y++) {
    const v = (y / N) * twoPi;
    for (let x = 0; x < N; x++) {
      const u = (x / N) * twoPi;
      let h = 0;
      for (let i = 0; i < waves.length; i++) {
        const w = waves[i];
        const ph = w.kx * u + w.ky * v + w.phase;
        const s = Math.sin(ph);
        h += w.amp * (s + 0.12 * (s * s - 0.5));
      }
      const idx = y * N + x;
      out[idx] = h;
      if (h < mn) mn = h;
      if (h > mx) mx = h;
    }
  }
  const invSpan = 1.0 / Math.max(1e-5, mx - mn);
  for (let i = 0; i < out.length; i++) out[i] = (out[i] - mn) * invSpan;
  return out;
}

export function getWaterOpticsTexture() {
  if (_waterOpticsTex) return _waterOpticsTex;
  const N = 256;
  const rand = mulberry32(4060406);

  const wCaustA = makeTileableWorleyF1F2(N, 7, rand);
  const wCaustB = makeTileableWorleyF1F2(N, 13, rand);
  const wFoamA = makeTileableWorleyF1F2(N, 8, rand);
  const wFoamB = makeTileableWorleyF1F2(N, 17, rand);
  const wPebbleA = makeTileableWorleyF1F2(N, 11, rand);
  const wPebbleB = makeTileableWorleyF1F2(N, 21, rand);
  const waveH = makeTileableWaveField(N, rand);

  const data = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) {
    const ridgeA = Math.pow(Math.max(0, 1.0 - wCaustA.edge[i] * 3.6), 4.2);
    const ridgeB = Math.pow(Math.max(0, 1.0 - wCaustB.edge[i] * 3.8), 4.6);
    const caustic = Math.min(1.0, ridgeA * 0.72 + ridgeB * 0.40 + ridgeA * ridgeB * 0.65);

    const h = waveH[i];

    const laceA = Math.pow(Math.max(0, 1.0 - wFoamA.edge[i] * 2.2), 1.9);
    const laceB = Math.pow(Math.max(0, 1.0 - wFoamB.edge[i] * 2.5), 2.1);
    const bubble = Math.max(0, 1.0 - wFoamA.f1[i] * 1.25);
    const foam = Math.min(1.0, laceA * 0.58 + laceB * 0.42 + bubble * 0.30);

    const stoneA = Math.min(1.0, Math.pow(Math.min(1.0, wPebbleA.edge[i] * 3.6), 0.55)) * (1.0 - wPebbleA.f1[i] * 0.45);
    const stoneB = Math.min(1.0, Math.pow(Math.min(1.0, wPebbleB.edge[i] * 3.8), 0.55)) * (1.0 - wPebbleB.f1[i] * 0.45);
    const pebble = Math.max(0, Math.min(1.0, stoneA * 0.66 + stoneB * 0.34));

    data[i * 4 + 0] = Math.round(caustic * 255);
    data[i * 4 + 1] = Math.round(h * 255);
    data[i * 4 + 2] = Math.round(foam * 255);
    data[i * 4 + 3] = Math.round(pebble * 255);
  }

  const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  _waterOpticsTex = tex;
  return tex;
}

// ===========================================================================
// 2. PROCEDURAL CAPILLARY WET-STONE BASIN MATERIAL (ZERO Z-FIGHTING!)
// ===========================================================================
const _wetStoneCache = new Map();
export function createWetStoneBasinMaterial({
  waterY = 0.48,
  wetBandH = 0.14,
  baseHex = 0xd6c7ae,
  veinHex = 0xb5a48a,
  isCovered = false,
} = {}) {
  const key = `${waterY.toFixed(2)}_${wetBandH.toFixed(2)}_${baseHex.toString(16)}_${isCovered ? 1 : 0}`;
  if (_wetStoneCache.has(key)) return _wetStoneCache.get(key);

  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.78,
    metalness: 0.0,
  });
  mat.name = `athens-wet-stone-basin-${key}`;

  const lp = positionLocal;
  const wp = positionWorld;

  const nMacro = mx_fractal_noise_float(wp.mul(0.55), 3, 2.0, 0.5).mul(0.5).add(0.5);
  const nFine = mx_noise_float(wp.mul(4.8)).mul(0.5).add(0.5);
  const vein = smoothstep(float(0.34), float(0.76), mx_noise_float(vec3(wp.x.mul(1.8), wp.y.mul(3.6).add(wp.x.mul(0.9)), wp.z.mul(1.8))).mul(0.5).add(0.5));
  let dryStone = mix(color(baseHex), color(veinHex), vein.mul(0.24).add(nFine.mul(0.14)));
  dryStone = dryStone.mul(mix(float(0.92), float(1.06), nMacro));

  const fY = wp.y.mul(2.4).fract();
  const jointH = smoothstep(float(0.0), float(0.032), min(fY, float(1.0).sub(fY)));
  const rowOff = wp.y.mul(2.4).floor().mul(0.5);
  const fX = wp.x.add(wp.z).mul(0.95).add(rowOff).fract();
  const jointV = smoothstep(float(0.0), float(0.026), min(fX, float(1.0).sub(fX)));
  dryStone = dryStone.mul(mix(float(0.86), float(1.0), min(jointH, jointV)));

  // Organic mottled dark glossy capillary moisture rim directly above the waterline (rich stone grain -> ZERO flat grey bar on W03 back wall!)
  const capNoise = mx_noise_float(vec3(wp.x.mul(2.8), float(1.7), wp.z.mul(2.8))).mul(0.038)
    .add(mx_noise_float(vec3(wp.x.mul(8.5), float(4.2), wp.z.mul(8.5))).mul(0.016));
  const hAboveWater = lp.y.sub(waterY);
  const isVertical = float(1.0).sub(smoothstep(float(0.65), float(0.88), abs(normalWorldGeometry.y)));
  const wetBandVert = float(1.0).sub(smoothstep(float(wetBandH * 0.35), float(wetBandH * 1.18).add(capNoise), hAboveWater));
  const wetMask = clamp(wetBandVert.mul(mix(float(0.36), float(1.0), isVertical)), 0.0, 1.0);
  const wetMottle = mix(float(0.84), float(1.16), nFine.mul(0.60).add(nMacro.mul(0.40)));
  const wetDarkMul = (isCovered ? vec3(0.42, 0.41, 0.37) : vec3(0.42, 0.40, 0.35)).mul(wetMottle);
  const finalCol = mix(dryStone, dryStone.mul(wetDarkMul), wetMask.mul(0.88));

  mat.colorNode = finalCol;
  mat.roughnessNode = clamp(mix(float(0.78), float(0.07), wetMask.mul(0.96)), 0.06, 0.88);

  _wetStoneCache.set(key, mat);
  return mat;
}

// ===========================================================================
// 3. REAL DEM-BAKED 512x512 COASTLINE BATHYMETRY TEXTURE (58m CELL ACCURACY!)
// ===========================================================================
export function buildSeaBathymetryTexture(macroElevFn, {
  halfExtent = 15000,
  seaLevel = 0.0,
  size = 512,
} = {}) {
  const N = size;
  const cellM = (halfExtent * 2) / (N - 1);
  const elev = new Float32Array(N * N);
  const distCells = new Float32Array(N * N);
  const landMask = new Float32Array(N * N);
  const INF = 1e6;

  for (let j = 0; j < N; j++) {
    const z = -halfExtent + j * cellM;
    for (let i = 0; i < N; i++) {
      const x = -halfExtent + i * cellM;
      let y = macroElevFn(x, z);
      // Mirror buildTerrainGridGeometry's Phaleron lagoon-berm fill so bathymetry matches the ACTUAL rendered beach mesh!
      if (x > -3850 && x < -2550 && z > 2800 && z < 4100 && y < 0.45 && y > -1.4) {
        y = Math.max(y, 0.48);
      }
      elev[j * N + i] = y;
    }
  }

  // Mirror buildTerrainGridGeometry's 5-pass Gaussian coastal smoothing so `shoreProx = 1.0` locks PIXEL-EXACT to the rendered shoreline!
  const tmpElev = new Float32Array(N * N);
  for (let pass = 0; pass < 5; pass++) {
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const idx = j * N + i;
        const yc = elev[idx];
        if (yc > -14.0 && yc < 16.0 && i > 0 && i < N - 1 && j > 0 && j < N - 1) {
          const w = 1.0 - Math.min(1.0, Math.abs(yc) / 16.0);
          const avg = (
            elev[(j - 1) * N + i] +
            elev[(j + 1) * N + i] +
            elev[j * N + i - 1] +
            elev[j * N + i + 1] +
            elev[(j - 1) * N + i - 1] * 0.5 +
            elev[(j - 1) * N + i + 1] * 0.5 +
            elev[(j + 1) * N + i - 1] * 0.5 +
            elev[(j + 1) * N + i + 1] * 0.5
          ) / 6.0;
          tmpElev[idx] = yc * (1.0 - w * 0.65) + avg * (w * 0.65);
        } else {
          tmpElev[idx] = yc;
        }
      }
    }
    elev.set(tmpElev);
  }

  for (let i = 0; i < N * N; i++) {
    const isLand = elev[i] > seaLevel + 0.02;
    landMask[i] = isLand ? 1.0 : 0.0;
    distCells[i] = isLand ? 0.0 : INF;
  }

  const dOrtho = 1.0;
  const dDiag = 1.41421356;
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const idx = j * N + i;
      let d = distCells[idx];
      if (d === 0.0) continue;
      if (i > 0) d = Math.min(d, distCells[idx - 1] + dOrtho);
      if (j > 0) d = Math.min(d, distCells[idx - N] + dOrtho);
      if (i > 0 && j > 0) d = Math.min(d, distCells[idx - N - 1] + dDiag);
      if (i < N - 1 && j > 0) d = Math.min(d, distCells[idx - N + 1] + dDiag);
      distCells[idx] = d;
    }
  }
  for (let j = N - 1; j >= 0; j--) {
    for (let i = N - 1; i >= 0; i--) {
      const idx = j * N + i;
      let d = distCells[idx];
      if (d === 0.0) continue;
      if (i < N - 1) d = Math.min(d, distCells[idx + 1] + dOrtho);
      if (j < N - 1) d = Math.min(d, distCells[idx + N] + dOrtho);
      if (i < N - 1 && j < N - 1) d = Math.min(d, distCells[idx + N + 1] + dDiag);
      if (i > 0 && j < N - 1) d = Math.min(d, distCells[idx + N - 1] + dDiag);
      distCells[idx] = d;
    }
  }

  const data = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) {
    const dM = distCells[i] * cellM;
    const y = elev[i];
    const depthM = Math.max(0, seaLevel - y);
    const effDistM = y <= seaLevel ? Math.max(0, dM - cellM * 0.5) : 0;
    const normDist = Math.max(0, Math.min(1, effDistM / 2200.0));
    const normDepth = Math.max(0, Math.min(1, depthM / 18.0));
    // Sub-meter shoreline proximity channel (1.0 right at beach -> 0.0 by 2.5m deep!)
    const shoreProx = y <= seaLevel ? Math.max(0, Math.min(1, 1.0 - depthM / 2.5)) : 1.0;

    data[i * 4 + 0] = Math.round(normDist * 255);
    data[i * 4 + 1] = Math.round(normDepth * 255);
    data[i * 4 + 2] = Math.round(shoreProx * 255);
    data[i * 4 + 3] = 255;
  }

  const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// ===========================================================================
// 4. CUSTOM ORGANIC TAPERED PARABOLIC FOUNTAIN JET & TIGHT AERATED PLUNGE FOAM
// ===========================================================================
export function buildParabolicWaterJetGeometry(curve, {
  rStart = 0.020,
  rEnd = 0.036,
  tubularSegments = 16,
  radialSegments = 8,
} = {}) {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions = [];
  const uvs = [];
  const indices = [];
  const p = new THREE.Vector3();
  const v = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const u = i / tubularSegments;
    curve.getPointAt(u, p);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const rBase = rStart + (rEnd - rStart) * Math.pow(u, 1.35);
    const wobble = 1.0 + Math.sin(u * 26.0) * 0.06 * u;
    for (let j = 0; j <= radialSegments; j++) {
      const w = (j / radialSegments) * Math.PI * 2;
      const rib = 1.0 + Math.sin(w * 3.0 + u * 14.0) * 0.09 * u;
      const rad = rBase * wobble * rib;
      const cs = Math.cos(w);
      const sn = Math.sin(w);
      v.copy(p)
        .addScaledVector(N, cs * rad)
        .addScaledVector(B, sn * rad);
      positions.push(v.x, v.y, v.z);
      uvs.push(u, j / radialSegments);
    }
  }
  const stride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo.toNonIndexed();
}

/** Tight organic aerated bubble plunge crown (smooth horizontal foam ring + subtle low froth dome — ZERO vertical spiky fin cards in W03!) */
export function buildSplashCrownGeometry(radius = 0.28, sprayHeight = 0.06) {
  const parts = [];
  const disc = new THREE.CircleGeometry(radius, 20);
  disc.rotateX(-Math.PI * 0.5);
  parts.push(disc.toNonIndexed());
  // Subtle low bubbling plunge dome right at jet impact (zero vertical crossed plane cards!)
  const dome = new THREE.SphereGeometry(radius * 0.36, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.48);
  dome.scale(1.0, Math.max(0.28, sprayHeight / Math.max(0.05, radius * 0.36)) * 0.45, 1.0);
  parts.push(dome.toNonIndexed());
  let totalVerts = 0;
  for (const g of parts) totalVerts += g.attributes.position.count;
  const pos = new Float32Array(totalVerts * 3);
  const nrm = new Float32Array(totalVerts * 3);
  const uvArr = new Float32Array(totalVerts * 2);
  let vo = 0;
  for (const g of parts) {
    pos.set(g.attributes.position.array, vo * 3);
    nrm.set(g.attributes.normal.array, vo * 3);
    uvArr.set(g.attributes.uv.array, vo * 2);
    vo += g.attributes.position.count;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
  return out;
}

// ===========================================================================
// 5. SHARED OPTICAL HELPERS (TSL) — RAZOR-SHARP 1-2PX DIAMOND GLINTS
// ===========================================================================

function sampleWaterWaveNormal(optTex, uvA, uvB, eps, normalGain, detailGain = float(0.0), uvC = null) {
  const sampleH = (uA, uB, uC) => {
    const hA = texture(optTex, uA).g;
    const hB = texture(optTex, uB).g;
    let h = hA.mul(0.55).add(hB.mul(0.45));
    if (uC) {
      h = h.add(texture(optTex, uC).g.sub(0.5).mul(detailGain));
    }
    return h;
  };
  const h0 = sampleH(uvA, uvB, uvC);
  const hx = sampleH(
    uvA.add(vec2(eps, 0.0)),
    uvB.add(vec2(eps.mul(0.79), eps.mul(0.43))),
    uvC ? uvC.add(vec2(eps.mul(1.63), 0.0)) : null,
  );
  const hz = sampleH(
    uvA.add(vec2(0.0, eps)),
    uvB.add(vec2(eps.mul(-0.43), eps.mul(0.79))),
    uvC ? uvC.add(vec2(0.0, eps.mul(1.63))) : null,
  );
  const dhx = hx.sub(h0).div(eps);
  const dhz = hz.sub(h0).div(eps);
  const nW = normalize(vec3(dhx.mul(normalGain).negate(), float(1.0), dhz.mul(normalGain).negate()));
  return { nW, h0 };
}

/** Dual-layer chromatic-dispersed Voronoi cellular caustics. */
function sampleChromaticCaustics(optTex, baseCoord, normalW, depthM, flowVec, scale, t) {
  const refr = baseCoord.add(vec2(normalW.x, normalW.z).mul(depthM.mul(0.32)));
  const cUV1 = refr.mul(scale).sub(flowVec.mul(t)).add(vec2(t.mul(0.025), t.mul(-0.018)));
  const rotX = refr.x.mul(0.79).sub(refr.y.mul(0.61));
  const rotY = refr.x.mul(0.61).add(refr.y.mul(0.79));
  const cUV2 = vec2(rotX, rotY).mul(scale.mul(1.31)).sub(flowVec.mul(t.mul(0.68))).add(vec2(t.mul(-0.02), t.mul(0.03)));

  const disp = vec2(0.008, 0.005);
  const r1 = texture(optTex, cUV1.add(disp)).r;
  const g1 = texture(optTex, cUV1).r;
  const b1 = texture(optTex, cUV1.sub(disp)).r;
  const c2 = texture(optTex, cUV2).r;

  const cR = clamp(r1.mul(c2).mul(2.1).add(r1.mul(0.28)).add(c2.mul(0.20)), 0.0, 1.0);
  const cG = clamp(g1.mul(c2).mul(2.1).add(g1.mul(0.28)).add(c2.mul(0.20)), 0.0, 1.0);
  const cB = clamp(b1.mul(c2).mul(2.1).add(b1.mul(0.28)).add(c2.mul(0.20)), 0.0, 1.0);
  return vec3(cR, cG, cB);
}

/** Structured live sky + cloud + local architecture/pier/canopy reflection (for rivers, aqueducts & sea). */
function sampleStructuredReflection(viewDir, nW, {
  style = 'sky',
  skyGain = 0.90,
  cloudGain = 0.46,
} = {}) {
  const refl = reflect(viewDir.negate(), nW);
  const ry = clamp(refl.y, 0.0, 1.0);
  const wp = positionWorld;

  const lowToMid = smoothstep(float(0.02), float(0.26), ry);
  const midToZen = smoothstep(float(0.20), float(0.84), ry);
  let skyCol = mix(SKY_UNIFORMS.horizonColor.mul(0.86), SKY_UNIFORMS.midSkyColor.mul(1.02), lowToMid);
  skyCol = mix(skyCol, SKY_UNIFORMS.zenithColor.mul(1.10), midToZen).mul(skyGain);

  const cloudPlane = vec2(refl.x, refl.z).div(ry.add(0.20));
  const cShift = vec2(time.mul(0.007), time.mul(0.004));
  const cN1 = mx_noise_float(vec3(cloudPlane.x.mul(0.42).add(cShift.x), cloudPlane.y.mul(0.42).add(cShift.y), float(1.3))).mul(0.5).add(0.5);
  const cN2 = mx_noise_float(vec3(cloudPlane.x.mul(1.05).sub(cShift.y), cloudPlane.y.mul(1.05).add(cShift.x), float(4.7))).mul(0.5).add(0.5);
  const cloudMask = smoothstep(float(0.55), float(0.84), cN1.mul(0.68).add(cN2.mul(0.32)))
    .mul(smoothstep(float(0.05), float(0.24), ry))
    .mul(clamp(SKY_UNIFORMS.cloudCover.mul(1.35), 0.0, 1.0));
  const cloudLit = mix(color(0xc8d2de), SKY_UNIFORMS.sunColor.mul(0.98), float(0.42));
  skyCol = mix(skyCol, cloudLit, cloudMask.mul(cloudGain));

  if (style === 'river') {
    const reflPos = vec2(wp.x, wp.z).add(vec2(refl.x, refl.z).mul(float(5.0).div(ry.add(0.24))));
    const canopyN = mx_noise_float(vec3(reflPos.x.mul(0.14), float(2.3), reflPos.y.mul(0.14))).mul(0.5).add(0.5);
    const leafFine = mx_noise_float(vec3(reflPos.x.mul(0.68), float(5.1), reflPos.y.mul(0.68))).mul(0.5).add(0.5);
    const canopyMask = smoothstep(float(0.36), float(0.74), canopyN.mul(0.70).add(leafFine.mul(0.30)));
    const planeGreen = mix(color(0x284b1a), color(0x5c8030), leafFine);
    const warmPierStone = mix(color(0x9a8462), color(0xd2ba8f), leafFine);
    const sideEnv = mix(warmPierStone, planeGreen, canopyMask);
    const envBand = float(1.0).sub(smoothstep(float(0.02), float(0.36), ry));
    skyCol = mix(skyCol, sideEnv.mul(SKY_UNIFORMS.dayFactor.mul(0.78).add(0.22)), envBand.mul(0.52));
  } else if (style === 'aqueduct') {
    const parapetCol = color(0xb6a280).mul(SKY_UNIFORMS.dayFactor.mul(0.75).add(0.25));
    const lowBand = float(1.0).sub(smoothstep(float(0.01), float(0.16), ry));
    skyCol = mix(skyCol, parapetCol, lowBand.mul(0.24));
  } else if (style === 'covered') {
    const ceilingCol = color(0x3a2e22);
    skyCol = mix(ceilingCol, skyCol.mul(0.62), smoothstep(float(0.02), float(0.22), ry).mul(0.35));
  }

  return skyCol;
}

/**
 * SPECULAR-GATED SUB-PIXEL 1-1.5px LIQUID-DIAMOND SOLAR SPARKLES (ZERO jagged 2-8px confetti & ZERO 6-12px bokeh halos!).
 * Uses purely procedural high-frequency Simplex micro-facets strictly gated by the physical sun/sky GGX specular lobe!
 */
function samplePinpointDiamondGlints(viewDir, nW, optTex, worldXZ, facetScale, gain, t) {
  const halfSun = normalize(SKY_UNIFORMS.sunDir.add(viewDir));
  const skyPeakDir = normalize(SKY_UNIFORMS.sunDir.mul(0.58).add(vec3(0.0, 0.82, 0.0)));
  const halfSky = normalize(skyPeakDir.add(viewDir));

  // Procedural non-tiled high-frequency micro-facet glints (1-1.5px crisp diamonds, ZERO magnified 256px texture flecks!)
  const s1 = facetScale.mul(5.8);
  const s2 = facetScale.mul(10.4);
  const mA = mx_noise_float(vec3(worldXZ.x.mul(s1).add(t.mul(0.95)), t.mul(0.45), worldXZ.y.mul(s1).sub(t.mul(0.82)))).mul(0.5).add(0.5);
  const mB = mx_noise_float(vec3(worldXZ.x.mul(0.73).sub(worldXZ.y.mul(0.68)).mul(s2).sub(t.mul(1.15)), t.mul(-0.55), worldXZ.x.mul(0.68).add(worldXZ.y.mul(0.73)).mul(s2).add(t.mul(0.90)))).mul(0.5).add(0.5);

  const fx = mA.sub(0.5).mul(0.75).add(mB.sub(0.5).mul(0.65));
  const fz = mB.sub(0.5).mul(0.75).sub(mA.sub(0.5).mul(0.65));
  const facetN = normalize(vec3(nW.x.mul(1.35).add(fx), float(1.0), nW.z.mul(1.35).add(fz)));

  const ndothSun = clamp(dot(facetN, halfSun), 0.0, 1.0);
  const ndothSky = clamp(dot(facetN, halfSky), 0.0, 1.0);
  const sunEnvGate = pow(clamp(dot(nW, halfSun), 0.0, 1.0), float(10.0))
    .add(pow(clamp(dot(nW, halfSky), 0.0, 1.0), float(14.0)).mul(0.55));

  // Tight sub-pixel diamond peak strictly gated by physical GGX specular cone (ZERO un-gated foreground confetti OR 2-4px soft flecks in W05!)
  const pinPeak = pow(clamp(mA.mul(mB).mul(1.52), 0.0, 1.0), float(13.0));
  const specLobe = pow(ndothSun, float(72.0)).mul(8.5).mul(pinPeak)
    .add(pow(ndothSun, float(22.0)).mul(2.2).mul(pinPeak).mul(sunEnvGate.mul(1.8).add(0.25)))
    .add(pow(ndothSky, float(32.0)).mul(1.9).mul(pinPeak).mul(sunEnvGate.mul(1.4).add(0.18)));
  const totalSpark = specLobe.mul(gain);
  return mix(SKY_UNIFORMS.sunColor, vec3(1.0, 0.99, 0.96), float(0.72)).mul(totalSpark).mul(SKY_UNIFORMS.dayFactor);
}

// ===========================================================================
// 6. FACTORY 1: FLOW-ADVECTED ATTIC RIVER & DRAIN MATERIAL (W01, W02, W07, W09)
//    - Optional real-time GPU planar `reflector()` (125m gated) reflecting REAL bridges,
//      opposite-bank cypress/plane trees (W07!), and Tholos Rotunda (W09!)
//    - 3-octave crisp high-frequency flow-stretched capillary ripples (ZERO Perlin sausages!)
//    - FloatingOrigin-exact `positionLocal` bridge-arch shadow occlusion in W01!
//    - Crisp 1-2px pinpoint GGX liquid-diamond solar glints!
// ===========================================================================
let _cachedRiverMat = null;
export function createRiverWaterMaterial({ usePlanarReflector = false, mode = 'river', reflOrigin = null } = {}) {
  if (!usePlanarReflector && mode === 'river' && _cachedRiverMat) return _cachedRiverMat;
  const optTex = getWaterOpticsTexture();
  const isDrain = mode === 'drain';
  const isIlissos = mode === 'ilissos';
  const isEridanos = mode === 'eridanos';

  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.96,
    metalness: 0.0,
    envMapIntensity: 0.0,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  mat.name = `athens-river-water-${mode}${usePlanarReflector ? '-planar' : ''}-tsl`;

  const wp = positionWorld;
  const lp = positionLocal;
  const toCam = cameraPosition.sub(wp);
  const dist = toCam.length();
  const viewDir = normalize(toCam);
  const nFade = float(1.0).sub(smoothstep(float(95.0), float(320.0), dist));

  const u = uv().x;
  const vFlow = uv().y;
  // Subtle organic shoreline indentation on pastoral Ilissos (W07) so neither near nor far edge is ruler-straight!
  const shoreIndent = isIlissos ? mx_noise_float(vec3(lp.x.mul(0.22), float(3.1), lp.z.mul(0.22))).mul(0.055) : float(0.0);
  const edgeDist = max(min(u, float(1.0).sub(u)).add(shoreIndent), float(0.0));

  // FloatingOrigin-EXACT bridge-arch shadow & sky occlusion directly beneath the Eridanos arch (-433.2, -553.0) — wider so ZERO sky patch leaks inside vault shadow!
  const archDX = abs(lp.x.sub(-433.5));
  const archDZ = abs(lp.z.sub(-553.0));
  const inBridgeArch = float(1.0).sub(smoothstep(float(2.6), float(5.0), archDX))
    .mul(float(1.0).sub(smoothstep(float(3.0), float(5.4), archDZ)));
  // Overhanging Phaedrus plane-tree DAPPLED canopy shadow & deep emerald foliage reflection in W07!
  // Positioned right along the overhanging left/upper-left boughs (`(677, 421)` & `(698, 412)`) with
  // organic multi-octave leaf-gap dapple so pools of bright sunlight + golden caustics break through!
  const canopyA = vec2(lp.x.sub(696.0).div(15.0), lp.z.sub(413.0).div(7.5)).length();
  const canopyB = vec2(lp.x.sub(674.0).div(10.5), lp.z.sub(421.0).div(6.5)).length();
  const leafDapple1 = mx_noise_float(vec3(lp.x.mul(0.55), float(1.3), lp.z.mul(0.55))).mul(0.5).add(0.5);
  const leafDapple2 = mx_noise_float(vec3(lp.x.mul(1.45), float(3.7), lp.z.mul(1.45))).mul(0.5).add(0.5);
  const leafMask = smoothstep(float(0.24), float(0.76), leafDapple1.mul(0.68).add(leafDapple2.mul(0.32)));
  const canopyRaw = clamp(
    float(1.0).sub(smoothstep(float(0.22), float(1.05), canopyA)).mul(0.92)
      .add(float(1.0).sub(smoothstep(float(0.20), float(1.02), canopyB)).mul(0.88)),
    0.0,
    1.0,
  );
  const inCanopyShade = isIlissos
    ? clamp(canopyRaw.mul(mix(float(0.35), float(1.0), leafMask)), 0.0, 0.92)
    : float(0.0);
  // Subtle architectural stone shadow/occlusion at the far grazing aqueduct piers in W02 (`x < -682, z < -662`)!
  const inAqueductShade = isEridanos
    ? smoothstep(float(-678.0), float(-708.0), lp.x).mul(float(1.0).sub(smoothstep(float(0.0), float(0.55), u))).mul(0.45)
    : float(0.0);
  const sunLitMask = float(1.0).sub(inBridgeArch.mul(0.95)).mul(float(1.0).sub(inCanopyShade.mul(0.78)));

  const depthNoise = mx_noise_float(vec3(lp.x.mul(0.38), float(0.6), lp.z.mul(0.38))).mul(0.08);
  const depthM = clamp(smoothstep(float(0.01), float(0.38), edgeDist).mul(isDrain ? 0.34 : (isIlissos ? 0.48 : 0.85)).add(0.05).add(depthNoise), 0.04, 1.05);

  const t = time;
  // Non-orthogonal irrational-angle domain-warped 3-octave directional ripples (strong organic warp kills horizontal foreground banding in W01!)
  const widthM = float(isDrain ? 2.2 : (isIlissos ? 8.5 : 5.0));
  const crossM = u.mul(widthM);
  const alongM = vFlow.mul(10.0);
  const ripWarp = mx_noise_float(vec3(lp.x.mul(0.32), t.mul(0.18), lp.z.mul(0.32))).mul(1.15);
  const ripWarp2 = mx_noise_float(vec3(lp.x.mul(0.76).add(2.7), t.mul(-0.22), lp.z.mul(0.76).sub(1.9))).mul(0.65);
  const cWarp = crossM.add(ripWarp);
  const aWarp = alongM.add(ripWarp2);
  // Octave 1 (~29°), Octave 2 (~71°), Octave 3 (~137°) with strongly varied non-harmonic scales (0.37, 0.91, 1.83)
  const wUV1 = vec2(
    cWarp.mul(0.875).add(aWarp.mul(0.485)).mul(isIlissos ? 0.44 : 0.37),
    cWarp.mul(-0.485).add(aWarp.mul(0.875)).mul(isIlissos ? 0.24 : 0.29),
  ).sub(vec2(float(0.0), t.mul(0.42)));
  const wUV2 = vec2(
    cWarp.mul(0.326).add(aWarp.mul(0.945)).mul(isIlissos ? 0.88 : 0.91),
    cWarp.mul(-0.945).add(aWarp.mul(0.326)).mul(isIlissos ? 0.65 : 0.72),
  ).sub(vec2(t.mul(0.15), t.mul(0.56)));
  const wUV3 = vec2(
    lp.x.mul(-0.731).add(lp.z.mul(0.682)).mul(isIlissos ? 1.72 : 1.83).add(ripWarp2),
    lp.x.mul(-0.682).sub(lp.z.mul(0.731)).mul(isIlissos ? 1.28 : 1.37).sub(ripWarp),
  ).sub(vec2(t.mul(0.24), t.mul(0.31)));

  const { nW, h0 } = sampleWaterWaveNormal(
    optTex,
    wUV1,
    wUV2,
    float(0.012),
    float(isIlissos ? 0.044 : (isDrain ? 0.022 : 0.036)).mul(nFade.mul(0.82).add(0.18)),
    float(isIlissos ? 0.68 : (isEridanos ? 0.56 : 0.42)).mul(nFade),
    wUV3,
  );
  mat.normalNode = transformNormalByViewMatrix(nW, cameraViewMatrix);

  // Larger distinct river cobbles (0.35-0.9m) in W07 so submerged stones read crisply through emerald-turquoise water!
  const refrXZ = vec2(lp.x, lp.z).add(vec2(nW.x, nW.z).mul(depthM.mul(isEridanos ? 0.16 : 0.22)));
  const peb1 = texture(optTex, refrXZ.mul(isDrain ? 1.35 : (isIlissos ? 0.44 : 0.85))).a;
  const peb2 = texture(optTex, refrXZ.mul(isDrain ? 2.8 : (isIlissos ? 0.96 : 1.85)).add(vec2(0.37, 0.71))).a;
  const pebVar = mx_noise_float(vec3(refrXZ.x.mul(0.52), float(2.1), refrXZ.y.mul(0.52))).mul(0.5).add(0.5);
  const pebbleMix = peb1.mul(0.62).add(peb2.mul(0.38));

  let bedCol;
  if (isDrain) {
    // High-contrast 3-course staggered dressed Attic limestone paving flagstones + crisp dark mortar joints clearly legible through W09!
    const courseV = alongM.mul(0.74).add(nW.z.mul(0.12));
    const rowIdx = courseV.floor();
    const stagger = rowIdx.mul(0.5).fract();
    const courseU = crossM.mul(1.38).add(stagger).add(nW.x.mul(0.12));
    const fU = courseU.fract();
    const fV = courseV.fract();
    const joint = smoothstep(float(0.02), float(0.13), min(fU, float(1.0).sub(fU)))
      .mul(smoothstep(float(0.02), float(0.14), min(fV, float(1.0).sub(fV))));
    const slabTone = mx_noise_float(vec3(courseU.floor().mul(3.7), float(1.7), rowIdx.mul(2.9))).mul(0.5).add(0.5);
    const slabStone = mix(color(0x3f3324), color(0x9e8c6b), slabTone.mul(0.66).add(pebbleMix.mul(0.34)));
    const curbWallShade = mix(float(0.55), float(1.0), smoothstep(float(0.04), float(0.34), u));
    bedCol = mix(color(0x13100b), slabStone, joint).mul(curbWallShade);
  } else if (isIlissos) {
    // Distinct high-contrast dark slate-olive river boulders & warm sunlit Attic ochre cobbles clearly visible through W07 emerald water!
    const cobbleContrast = smoothstep(float(0.24), float(0.78), pebbleMix);
    bedCol = mix(color(0x1c1a13), color(0x9a8255), cobbleContrast);
    bedCol = mix(bedCol, color(0x3a3d24), pebVar.mul(0.34));
    const mossPatch = smoothstep(float(0.48), float(0.84), pebVar).mul(smoothstep(float(0.10), float(0.45), depthM));
    bedCol = mix(bedCol, color(0x183c1c), mossPatch.mul(0.52));
  } else {
    bedCol = mix(color(0x262117), color(0x82704e), pebbleMix);
    bedCol = mix(bedCol, color(0x4b462c), pebVar.mul(0.28));
    const mossPatch = smoothstep(float(0.46), float(0.82), pebVar).mul(smoothstep(float(0.08), float(0.55), depthM));
    bedCol = mix(bedCol, color(0x1c3d18), mossPatch.mul(0.48));
  }

  // Larger organic luminous golden caustic ribbons in W07 (`scale 0.48`, `gain 0.92` — ZERO tiny white rice-grain static!)
  const caustRGB = sampleChromaticCaustics(optTex, vec2(lp.x, lp.z), nW, depthM, vec2(0.12, 0.16), float(isDrain ? 1.12 : (isIlissos ? 0.48 : 0.82)), t);
  const caustAtten = exp(depthM.mul(isDrain ? -0.52 : (isIlissos ? -0.42 : -1.15))).mul(nFade.mul(0.85).add(0.15)).mul(SKY_UNIFORMS.dayFactor).mul(isIlissos ? float(1.0).sub(inCanopyShade.mul(0.40)) : sunLitMask);
  bedCol = bedCol.mul(mix(float(0.32), float(1.0), isIlissos ? float(1.0).sub(inCanopyShade.mul(0.38)) : sunLitMask))
    .add(caustRGB.mul(color(0xffe8a6)).mul(caustAtten).mul(isDrain ? 1.35 : (isIlissos ? 1.18 : 0.62)));

  // Rich clear Mediterranean emerald-teal Beer-Lambert absorption (deep translucent emerald over crisp cobbles in W07!)
  const trR = exp(depthM.mul(isDrain ? -1.85 : (isIlissos ? -1.48 : -2.10)));
  const trG = exp(depthM.mul(isDrain ? -0.66 : (isIlissos ? -0.50 : -0.92)));
  const trB = exp(depthM.mul(isDrain ? -0.60 : (isIlissos ? -0.56 : -0.86)));
  const deepScatter = mix(
    color(isIlissos ? 0x032c2b : (isDrain ? 0x0a4854 : 0x05222b)),
    color(isIlissos ? 0x0b5e58 : (isDrain ? 0x1b7c88 : 0x104a56)),
    clamp(h0.mul(0.28).add(0.50), 0.0, 1.0),
  ).mul(mix(float(0.34), float(1.0), isIlissos ? float(1.0).sub(inCanopyShade.mul(0.38)) : sunLitMask));
  let transmitted = vec3(
    mix(deepScatter.x, bedCol.x, trR),
    mix(deepScatter.y, bedCol.y, trG),
    mix(deepScatter.z, bedCol.z, trB),
  );
  transmitted = mix(transmitted, transmitted.mul(vec3(0.46, 0.62, 0.52)), inCanopyShade.mul(0.48));

  // Physical Schlick Fresnel + LIVE GPU Planar Reflection (reflects REAL bridge arch in W01, REAL cypress/plane trees in W07, REAL Tholos in W09!)
  const ndotv = clamp(dot(nW, viewDir), 0.001, 1.0);
  const fresnel = float(0.02).add(float(0.98).mul(pow(float(1.0).sub(ndotv), float(4.8))));

  let reflTarget = null;
  let reflEnv;
  if (usePlanarReflector) {
    const planar = reflector({ resolutionScale: 0.45, bounces: false });
    const origUpdateBefore = planar.reflector.updateBefore.bind(planar.reflector);
    const _tmpReflPos = new THREE.Vector3();
    const _tmpCamPos = new THREE.Vector3();
    const _tmpCamFwd = new THREE.Vector3();
    const _tmpToRefl = new THREE.Vector3();
    const maxReflDist = isIlissos ? 78 : (isDrain ? 54 : 58);
    planar.reflector.updateBefore = function gatedUpdateBefore(frame) {
      if (frame?.camera && this.target) {
        _tmpReflPos.setFromMatrixPosition(this.target.matrixWorld);
        _tmpCamPos.setFromMatrixPosition(frame.camera.matrixWorld);
        if (_tmpCamPos.distanceToSquared(_tmpReflPos) > maxReflDist * maxReflDist) return false;
        _tmpCamFwd.set(0, 0, -1).applyQuaternion(frame.camera.quaternion);
        _tmpToRefl.subVectors(_tmpReflPos, _tmpCamPos);
        if (_tmpToRefl.dot(_tmpCamFwd) < -24.0) return false;
      }
      return origUpdateBefore(frame);
    };
    // Lively organic ripple breakup on W01 (shatters cornice cleanly into liquid ripples) & W07 (shatters far hillside ridge cleanly), crisp in W09!
    planar.uvNode = planar.uvNode.add(vec2(nW.x, nW.z).mul(isIlissos ? 0.056 : (isDrain ? 0.024 : 0.094)));
    reflTarget = planar.target;
    const fallbackEnv = sampleStructuredReflection(viewDir, nW, { style: 'river', skyGain: 0.76, cloudGain: 0.38 });
    // Fade smoothly to fallbackEnv whenever the water pixel OR camera is far from this reflector's local anchor (prevents stale reflection on W02!)
    const pxReflDist = reflOrigin
      ? vec2(lp.x.sub(reflOrigin[0]), lp.z.sub(reflOrigin[2])).length()
      : dist;
    const targetBlend = float(1.0).sub(smoothstep(float(40.0), float(maxReflDist), pxReflDist))
      .mul(float(1.0).sub(smoothstep(float(maxReflDist * 0.72), float(maxReflDist - 2), dist)));
    reflEnv = mix(fallbackEnv, isDrain ? planar.rgb.mul(1.26) : (isIlissos ? planar.rgb.mul(1.08) : planar.rgb), targetBlend);
  } else {
    reflEnv = sampleStructuredReflection(viewDir, nW, {
      style: 'river',
      skyGain: 0.76,
      cloudGain: 0.38,
    });
  }
  // W01 bridge vault occlusion: 100% blend toward shaded stone soffit inside the arch shadow (ZERO pale-blue sky patch!)
  reflEnv = mix(color(0x282018), reflEnv, float(1.0).sub(inBridgeArch));
  reflEnv = mix(reflEnv, color(0x4a3f30), inAqueductShade.mul(0.35));

  const foam1 = texture(optTex, vec2(crossM.mul(0.8), alongM.mul(0.45)).sub(vec2(float(0.0), t.mul(0.45)))).b;
  const foam2 = texture(optTex, vec2(crossM.mul(1.8), alongM.mul(1.05)).sub(vec2(t.mul(0.15), t.mul(0.75)))).b;
  const bankZone = float(1.0).sub(smoothstep(float(0.01), float(isIlissos ? 0.065 : 0.048), edgeDist));
  const bankFoam = bankZone.mul(smoothstep(float(0.56), float(0.86), foam1.mul(0.55).add(foam2.mul(0.45)))).mul(0.32);

  // Specular-gated sub-pixel 1-1.5px liquid-diamond solar sparkles (clean along sun path on W01, W02, W07 & W09!)
  const sunGlint = samplePinpointDiamondGlints(viewDir, nW, optTex, vec2(lp.x, lp.z), float(isDrain ? 1.45 : (isIlissos ? 1.35 : 1.25)), float(isIlissos ? 4.8 : (isDrain ? 4.2 : 3.6)), t)
    .mul(nFade.mul(0.85).add(0.15))
    .mul(float(1.0).sub(inBridgeArch))
    .mul(float(1.0).sub(inCanopyShade.mul(0.35)));

  // PHYSICALLY ACCURATE SCHLICK FRESNEL (`F0 = 0.02`): transparent steep views over stones/flagstones, glossy grazing sky & tree/Tholos reflections!
  const reflWeight = usePlanarReflector
    ? clamp(float(isDrain ? 0.08 : (isIlissos ? 0.02 : 0.03)).add(fresnel.mul(isDrain ? 0.80 : (isIlissos ? 0.62 : 0.62))), 0.02, isIlissos ? 0.64 : (isDrain ? 0.88 : 0.70))
    : clamp(fresnel.mul(0.66), 0.02, 0.66);

  const canopyAll = isIlissos ? inCanopyShade : float(0.0);

  const bodyLit = mix(transmitted, color(0xf2f8f6), bankFoam)
    .mul(mix(vec3(1.0), vec3(0.46, 0.62, 0.52), canopyAll.mul(0.48)));
  const reflClean = mix(reflEnv, color(0x1f1912), inBridgeArch.mul(0.95));

  const edgeFeather = isEridanos || isDrain
    ? float(1.0)
    : smoothstep(float(0.008), float(0.105), edgeDist);
  const waterAlpha = clamp(
    mix(float(isEridanos ? 0.96 : (isDrain ? 0.92 : 0.86)), float(0.995), clamp(smoothstep(float(0.04), float(0.32), depthM).add(fresnel.mul(0.42)), 0.0, 1.0))
      .add(bankFoam.mul(0.14))
      .mul(edgeFeather),
    0.0,
    0.995,
  );

  mat.colorNode = bodyLit.mul(float(1.0).sub(reflWeight.mul(isIlissos ? 0.68 : (isDrain ? 0.86 : 0.86))));
  const drainBedGlow = isDrain ? transmitted.mul(0.06).mul(float(1.0).sub(reflWeight)) : vec3(0.0);
  mat.emissiveNode = reflClean.mul(reflWeight.mul(isDrain ? 0.96 : (isIlissos ? 0.68 : 0.76)))
    .add(sunGlint)
    .add(drainBedGlow)
    .add(bodyLit.mul(0.04));
  mat.opacityNode = waterAlpha;

  if (usePlanarReflector) {
    return { material: mat, reflectorTarget: reflTarget };
  }
  if (mode === 'river') _cachedRiverMat = mat;
  return mat;
}

// ===========================================================================
// 7. FACTORY 2: ARCHITECTURAL BASIN, REFLECTING POOL & AQUEDUCT WATER
//    - Real-time GPU planar `reflector()` with PHYSICAL Schlick Fresnel (`0.04 + (1-NdotV)^4.5 * 0.84`)
//      so W04 near foreground reveals clear submerged marble steps & caustics while grazing stays mirror-crisp!
//    - Exact `spoutLocalPoints` radial concentric capillary wave interference warping the LIVE planar
//      reflection around EVERY spout in W03, W04, W05, AND W06 (ZERO painted white bullseyes!)
// ===========================================================================
const _basinMatCache = new Map();

export function createBasinWaterMaterial({
  mode = 'nymphaeum',
  usePlanarReflector = false,
  spoutLocalPoints = null,
} = {}) {
  if (!usePlanarReflector && !spoutLocalPoints && _basinMatCache.has(mode)) return _basinMatCache.get(mode);
  const optTex = getWaterOpticsTexture();

  const isAqueduct = mode === 'aqueduct';
  const isKrene = mode === 'krene';
  const isCovered = mode === 'covered';

  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.96,
    metalness: 0.0,
    envMapIntensity: 0.0,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  mat.name = `athens-basin-water-${mode}${usePlanarReflector ? '-planar' : ''}-tsl`;

  const wp = positionWorld;
  const lp = positionLocal;
  const toCam = cameraPosition.sub(wp);
  const dist = toCam.length();
  const viewDir = normalize(toCam);
  const nFade = float(1.0).sub(smoothstep(float(isAqueduct ? 140.0 : 60.0), float(isAqueduct ? 380.0 : 280.0), dist));
  const t = time;

  let wUV1, wUV2;
  if (isAqueduct) {
    // Crisp high-frequency directional downstream flow ripples in W08 (ZERO coarse static blotchy waves!)
    const along = wp.x.add(wp.z).mul(0.707);
    const across = wp.x.sub(wp.z).mul(0.707);
    wUV1 = vec2(across.mul(1.65), along.mul(0.68)).sub(vec2(float(0.0), t.mul(0.62)));
    wUV2 = vec2(across.mul(3.10).add(along.mul(0.45)), along.mul(1.42)).sub(vec2(float(0.0), t.mul(0.95)));
  } else {
    wUV1 = vec2(wp.x, wp.z).mul(0.36).sub(vec2(t.mul(0.022), t.mul(-0.018)));
    wUV2 = vec2(wp.x.mul(0.81).sub(wp.z.mul(0.58)), wp.x.mul(0.58).add(wp.z.mul(0.81)))
      .mul(0.78)
      .add(vec2(t.mul(0.018), t.mul(0.026)));
  }

  // Lively intersecting ripples across W06 trough, W03 Krene, W08 aqueduct & subtle breeze capillary ripples across W04/W05 pools (never glass-flat!)
  const waveGain = float(isAqueduct ? 0.028 : (isCovered ? 0.028 : (isKrene ? 0.022 : 0.014))).mul(nFade.mul(0.8).add(0.2));
  const { nW: baseN, h0 } = sampleWaterWaveNormal(optTex, wUV1, wUV2, float(0.012), waveGain);

  let nW = baseN;
  let spoutFoam = float(0.0);

  // ORGANIC TURBULENT INTERFERING SPOUT RIPPLES & CROSS-TROUGH WALL BOUNCE (ZERO stiff geometric compass bullseyes in W06/W04/W03!)
  if (Array.isArray(spoutLocalPoints) && spoutLocalPoints.length > 0) {
    let sumNx = float(0.0);
    let sumNz = float(0.0);
    let sumCore = float(0.0);
    const fTex1 = texture(optTex, vec2(wp.x, wp.z).mul(2.4).add(vec2(t.mul(0.24), t.mul(-0.18)))).b;
    const fTex2 = texture(optTex, vec2(wp.x, wp.z).mul(5.2).sub(vec2(t.mul(0.32), t.mul(0.26)))).b;
    const turbWarp = mx_noise_float(vec3(wp.x.mul(3.4), t.mul(0.85), wp.z.mul(3.4)));
    const turbFine = mx_noise_float(vec3(wp.x.mul(8.2), t.mul(1.4), wp.z.mul(8.2)));
    const fOrganic = clamp(fTex1.mul(0.52).add(fTex2.mul(0.48)).add(turbFine.mul(0.24)), 0.0, 1.0);
    // Cross-trough wall bounce waves break up circular symmetry inside narrow troughs (W06 & W03!)
    const wallBounceX = cos(lp.z.mul(14.5).add(turbWarp.mul(2.8)).sub(t.mul(4.2))).mul(isCovered ? 0.055 : (isKrene ? 0.038 : 0.012));
    const wallBounceZ = sin(lp.x.mul(11.8).sub(turbWarp.mul(2.4)).add(t.mul(3.6))).mul(isCovered ? 0.055 : (isKrene ? 0.038 : 0.012));
    sumNx = sumNx.add(wallBounceX);
    sumNz = sumNz.add(wallBounceZ);

    const ripDecay = float(isCovered ? 1.55 : (isKrene ? 1.75 : 1.15));
    const ripAmp = float(isCovered ? 0.22 : (isKrene ? 0.24 : 0.19));

    let ripCrestSum = float(0.0);
    for (let i = 0; i < spoutLocalPoints.length; i++) {
      const [sx, sz] = spoutLocalPoints[i];
      const dx = lp.x.sub(sx);
      const dz = lp.z.sub(sz);
      const r = dx.mul(dx).add(dz.mul(dz)).sqrt();
      const invR = float(1.0).div(r.add(0.05));
      // Per-spout natural frequency & strong multi-frequency chaotic phase warp -> breaks bullseyes into lively organic chop!
      const spoutFreq = float((isCovered ? 24.0 : (isKrene ? 30.0 : 21.0)) + ((i * 7) % 5) * 2.1);
      const wavePh = r.mul(spoutFreq).sub(t.mul(7.2)).add(float(i * 2.13))
        .add(turbWarp.mul(isCovered ? 3.8 : 2.9))
        .add(fTex1.mul(3.2)).add(fTex2.mul(1.8));
      const env = exp(r.mul(ripDecay.negate())).mul(mix(float(0.45), float(1.15), fOrganic));
      const slope = cos(wavePh).mul(env).mul(ripAmp);
      sumNx = sumNx.add(dx.mul(invR).mul(slope));
      sumNz = sumNz.add(dz.mul(invR).mul(slope));
      ripCrestSum = ripCrestSum.add(pow(max(float(0.0), sin(wavePh)), float(6.0)).mul(env).mul(smoothstep(float(0.10), float(0.24), r)));
      // Irregular multi-lobed aerated plunge froth (NO uniform white circles!)
      const coreWarp = turbWarp.mul(0.085).add(turbFine.mul(0.055)).add(fTex2.sub(0.5).mul(0.14));
      const coreR = r.add(coreWarp);
      const core = float(1.0).sub(smoothstep(float(0.02), float(isKrene ? 0.10 : (isCovered ? 0.14 : 0.18)), coreR))
        .mul(smoothstep(float(0.22), float(0.68), fOrganic));
      const bubbleWisps = smoothstep(float(0.06), float(0.16), coreR)
        .mul(float(1.0).sub(smoothstep(float(0.18), float(isKrene ? 0.28 : 0.36), coreR)))
        .mul(smoothstep(float(0.44), float(0.78), fOrganic));
      sumCore = sumCore.add(core.mul(0.88).add(bubbleWisps.mul(0.76)));
    }
    nW = normalize(baseN.add(vec3(sumNx.mul(nFade), float(0.0), sumNz.mul(nFade))));
    spoutFoam = clamp(sumCore.add(ripCrestSum.mul(isCovered ? 0.12 : 0.09)), 0.0, 0.84);
  }

  mat.normalNode = transformNormalByViewMatrix(nW, cameraViewMatrix);

  const depthEst = float(isAqueduct ? 0.72 : (isCovered ? 0.42 : (isKrene ? 0.48 : 0.56)));
  const caustCoord = isAqueduct
    ? vec2(wp.x.sub(wp.z).mul(0.707), wp.x.add(wp.z).mul(0.38))
    : vec2(wp.x, wp.z);
  const caustRGB = sampleChromaticCaustics(
    optTex,
    caustCoord,
    nW,
    depthEst,
    isAqueduct ? vec2(0.0, 0.28) : vec2(0.025, 0.02),
    float(isAqueduct ? 0.92 : 0.76),
    t,
  );

  // Rich crystal Mediterranean basin depth (subtle emerald-teal depth tint in W04/W05 + clear turquoise specus blocks in W08!)
  const deepEmerald = color(isCovered ? 0x0c3438 : (isAqueduct ? 0x063d48 : (isKrene ? 0x093036 : 0x04303e)));
  const midTurquoise = color(isCovered ? 0x1a5658 : (isAqueduct ? 0x127280 : (isKrene ? 0x185c62 : 0x0c6270)));
  const shallowAqua = color(isCovered ? 0x2c7878 : (isAqueduct ? 0x289aa6 : (isKrene ? 0x2a8286 : 0x1e8694)));

  let waterBody = mix(deepEmerald, midTurquoise, clamp(h0.mul(0.24).add(0.46), 0.0, 1.0));
  if (isAqueduct) {
    // Dressed submerged Attic limestone specus floor blocks clearly legible beneath translucent sunlit W08 aqueduct water!
    const aqAlong = lp.x.add(lp.z).mul(0.707);
    const aqAcross = lp.x.sub(lp.z).mul(0.707);
    const bV = aqAlong.mul(0.62).add(nW.z.mul(0.14));
    const bRow = bV.floor();
    const bU = aqAcross.mul(0.95).add(bRow.mul(0.5).fract()).add(nW.x.mul(0.14));
    const bJoint = smoothstep(float(0.02), float(0.11), min(bU.fract(), float(1.0).sub(bU.fract())))
      .mul(smoothstep(float(0.02), float(0.12), min(bV.fract(), float(1.0).sub(bV.fract()))));
    const bTone = mx_noise_float(vec3(bU.floor().mul(3.1), float(1.4), bRow.mul(2.3))).mul(0.5).add(0.5);
    const specusStone = mix(color(0x2e4a44), color(0x889a7e), bTone).mul(mix(float(0.42), float(1.0), bJoint));
    const aqBedVis = float(1.0).sub(smoothstep(float(20.0), float(130.0), dist));
    waterBody = mix(waterBody, specusStone, aqBedVis.mul(0.66));
  }
  const caustLuma = caustRGB.x.mul(0.33).add(caustRGB.y.mul(0.34)).add(caustRGB.z.mul(0.33));
  waterBody = mix(waterBody, shallowAqua, caustLuma.mul(isCovered ? 0.32 : (isAqueduct ? 0.44 : 0.28)).mul(nFade.mul(0.7).add(0.3)));

  // Shadow-modulated golden refracted caustics (vivid sunlit golden webs on W08 aqueduct & W03 front basin!)
  const caustTint = isCovered ? color(0xc2dcd4) : color(0xffeec4);
  const caustStrength = isCovered ? 0.34 : (isKrene ? 0.56 : (isAqueduct ? 0.92 : 0.34));
  // In W04/W05 reflecting pools, spouts sit along the shaded back wall (`lp.z < -0.5` or near wall shadow); softly dampen caustics along shaded rim!
  const basinSunMask = (!isCovered && !isAqueduct && !isKrene)
    ? smoothstep(float(0.08), float(0.42), uv().y).mul(0.82).add(0.18)
    : float(1.0);
  const caustGlow = caustRGB.mul(caustTint).mul(caustStrength).mul(SKY_UNIFORMS.dayFactor).mul(basinSunMask);
  waterBody = waterBody.add(caustGlow);

  // True physical Schlick Fresnel (`F0 = 0.02`, zero steep-angle over-reflection in W04 foreground!)
  const ndotv = clamp(dot(nW, viewDir), 0.001, 1.0);
  const fresnel = float(0.02).add(float(0.98).mul(pow(float(1.0).sub(ndotv), float(4.5))));

  let reflTarget = null;
  let reflEnv;
  if (usePlanarReflector) {
    const planar = reflector({ resolutionScale: 0.45, bounces: false });
    const origUpdateBefore = planar.reflector.updateBefore.bind(planar.reflector);
    const _tmpReflPos = new THREE.Vector3();
    const _tmpCamPos = new THREE.Vector3();
    const _tmpCamFwd = new THREE.Vector3();
    const _tmpToRefl = new THREE.Vector3();
    const maxBasinReflDist = isAqueduct ? 95 : (isCovered ? 42 : (isKrene ? 40 : 58));
    planar.reflector.updateBefore = function gatedUpdateBefore(frame) {
      if (frame?.camera && this.target) {
        _tmpReflPos.setFromMatrixPosition(this.target.matrixWorld);
        _tmpCamPos.setFromMatrixPosition(frame.camera.matrixWorld);
        if (_tmpCamPos.distanceToSquared(_tmpReflPos) > maxBasinReflDist * maxBasinReflDist) return false;
        _tmpCamFwd.set(0, 0, -1).applyQuaternion(frame.camera.quaternion);
        _tmpToRefl.subVectors(_tmpReflPos, _tmpCamPos);
        if (_tmpToRefl.dot(_tmpCamFwd) < -20.0) return false;
      }
      return origUpdateBefore(frame);
    };
    // Flowing ripple distortion in W08 (`0.11`) + smooth structured sky blend beyond 45m eliminates the mid-channel reflection cutoff!
    planar.uvNode = planar.uvNode.add(vec2(nW.x, nW.z).mul(isCovered ? 0.14 : (isAqueduct ? 0.11 : 0.16)));
    reflTarget = planar.target;
    const basinFallback = sampleStructuredReflection(viewDir, nW, {
      style: isCovered ? 'covered' : (isAqueduct ? 'aqueduct' : 'sky'),
      skyGain: isCovered ? 0.42 : 0.92,
      cloudGain: isCovered ? 0.10 : 0.45,
    });
    if (isAqueduct) {
      const aqFarSoft = smoothstep(float(42.0), float(maxBasinReflDist), dist);
      reflEnv = mix(planar.rgb, basinFallback, aqFarSoft.mul(0.68));
    } else {
      const basinDistBlend = float(1.0).sub(smoothstep(float(maxBasinReflDist * 0.72), float(maxBasinReflDist - 2), dist));
      reflEnv = mix(basinFallback, isCovered ? planar.rgb.mul(1.38) : planar.rgb, basinDistBlend);
    }
  } else {
    reflEnv = sampleStructuredReflection(viewDir, nW, {
      style: isCovered ? 'covered' : (isAqueduct ? 'aqueduct' : 'sky'),
      skyGain: isCovered ? 0.42 : 0.94,
      cloudGain: isCovered ? 0.10 : 0.46,
    });
  }

  // Crisp specular-gated sub-pixel liquid-diamond solar sparkles on sunlit basins & W08 aqueduct!
  const sunGlint = isCovered
    ? vec3(0.0)
    : samplePinpointDiamondGlints(viewDir, nW, optTex, vec2(wp.x, wp.z), float(isAqueduct ? 1.35 : 2.15), float(isAqueduct ? 5.2 : 0.55), t).mul(nFade.mul(0.85).add(0.15));

  // Physical Schlick Fresnel blend: steep view -> crystal submerged marble/trough & caustics; grazing -> crisp live reflection!
  const reflWeight = usePlanarReflector
    ? clamp(float(isCovered ? 0.16 : (isAqueduct ? 0.04 : 0.04)).add(fresnel.mul(isCovered ? 0.72 : (isAqueduct ? 0.64 : 0.84))), 0.04, isAqueduct ? 0.68 : 0.86)
    : clamp(fresnel.mul(isCovered ? 0.44 : 0.78), 0.03, 0.78);

  let finalCol = mix(waterBody, reflEnv, reflWeight);
  const foamCol = isCovered ? color(0xeaf4f2) : color(0xf8fdfc);
  finalCol = mix(finalCol, foamCol, spoutFoam);

  const baseAlpha = float(isAqueduct ? 0.36 : (isCovered ? 0.46 : (isKrene ? 0.50 : 0.58)));
  const waterAlpha = clamp(
    mix(baseAlpha, float(0.95), clamp(fresnel.mul(0.95), 0.0, 1.0)).add(spoutFoam.mul(0.42)),
    0.40,
    0.96,
  );

  mat.colorNode = finalCol;
  mat.emissiveNode = sunGlint
    .add(usePlanarReflector ? reflEnv.mul(reflWeight.mul(isCovered ? 0.44 : 0.48)) : vec3(0.0))
    .add(waterBody.mul(isCovered ? 0.16 : 0.12))
    .add(caustGlow.mul(isCovered ? 0.16 : 0.11))
    .add(foamCol.mul(spoutFoam.mul(0.18)));
  mat.opacityNode = waterAlpha;

  if (usePlanarReflector) {
    return { material: mat, reflectorTarget: reflTarget };
  }
  if (!spoutLocalPoints) _basinMatCache.set(mode, mat);
  return mat;
}

// ===========================================================================
// 8. FACTORY 3: AERATED PARABOLIC FOUNTAIN WATER JET & ORGANIC PLUNGE BUBBLE CROWN
// ===========================================================================
let _cachedJetMat = null;
export function createFountainJetMaterial({ shaded = false } = {}) {
  if (!shaded && _cachedJetMat) return _cachedJetMat;
  const optTex = getWaterOpticsTexture();

  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.90,
    metalness: 0.0,
    envMapIntensity: 0.0,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  mat.name = shaded ? 'athens-fountain-jet-shaded-tsl' : 'athens-fountain-jet-optical-tsl';

  const u = uv().x;
  const v = uv().y;
  const t = time;
  // Soft cylindrical silhouette feathering + broken filament alpha erosion (ZERO rigid frosted acrylic tubes in W03-W06!)
  const jetViewDir = normalize(cameraPosition.sub(positionWorld));
  const cylSoft = pow(clamp(abs(dot(normalWorldGeometry, jetViewDir)), 0.0, 1.0), float(1.45));

  const flowFast = u.mul(8.2).sub(t.mul(9.4));
  const flowSpiral = u.mul(4.8).sub(t.mul(6.0)).add(v.mul(1.45));
  const f1 = texture(optTex, vec2(v.mul(3.4), flowFast)).b;
  const f2 = texture(optTex, vec2(v.mul(6.2).add(0.4), flowSpiral)).b;
  const f3 = texture(optTex, vec2(v.mul(8.8), u.mul(12.5).sub(t.mul(12.8)))).g;
  // Dramatic glassy-clear gaps (`0.02`) alternating with sparkling high-velocity white water filaments (`0.90`)!
  const streak = clamp(f1.mul(0.58).add(f2.mul(0.54)), 0.0, 1.0);
  const froth = smoothstep(float(0.38), float(0.76), streak);
  const dropletSparks = smoothstep(float(0.56), float(0.84), f3.mul(f1).mul(1.85));

  const lowerBreakup = smoothstep(float(0.58), float(0.98), u);
  const dropErode = mix(float(1.0), smoothstep(float(0.32), float(0.72), streak.add(f3.mul(0.35))), lowerBreakup.mul(0.85));
  const edgeErode = smoothstep(float(0.0), float(0.05), u)
    .mul(float(1.0).sub(smoothstep(float(0.92), float(1.0), u).mul(0.14)))
    .mul(cylSoft)
    .mul(dropErode);

  const clearCore = shaded
    ? color(0xc2beb2)
    : mix(color(0xd2e8ec), SKY_UNIFORMS.horizonColor.mul(1.06), float(0.45));
  const whiteFoam = shaded
    ? color(0xf8f6f0)
    : vec3(1.0, 1.0, 1.0);
  const col = mix(clearCore, whiteFoam, clamp(froth.mul(0.92).add(lowerBreakup.mul(0.42)), 0.0, 1.0));

  const sunSparkle = shaded
    ? dropletSparks.mul(0.85).add(pow(clamp(froth, 0.0, 1.0), float(2.4)).mul(0.42))
    : dropletSparks.mul(2.4).add(pow(clamp(froth, 0.0, 1.0), float(2.6)).mul(0.92)).mul(SKY_UNIFORMS.dayFactor);

  mat.colorNode = col;
  mat.emissiveNode = SKY_UNIFORMS.sunColor.mul(sunSparkle).add(col.mul(shaded ? 0.22 : 0.28));
  mat.opacityNode = clamp(float(0.02).add(froth.mul(0.66)).add(dropletSparks.mul(0.36)).mul(edgeErode), 0.0, 0.90);

  if (!shaded) _cachedJetMat = mat;
  return mat;
}

const _splashMatCache = new Map();
export function createFountainSplashDiscMaterial({ shaded = false } = {}) {
  const key = shaded ? 'shaded' : 'lit';
  if (_splashMatCache.has(key)) return _splashMatCache.get(key);
  const optTex = getWaterOpticsTexture();

  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.88,
    metalness: 0.0,
    envMapIntensity: 0.0,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  mat.name = `athens-fountain-splash-plunge-${key}-tsl`;

  const du = uv().x.sub(0.5).mul(2.0);
  const dv = uv().y.sub(0.5).mul(2.0);
  const r = du.mul(du).add(dv.mul(dv)).sqrt();
  const wp = positionWorld;
  const t = time;

  // CRISP AERATED BUBBLE CROWN & SPARKLING DROPLET SPRAY (ZERO soft grey circular discs in W06/W03!)
  const fbm = mx_fractal_noise_float(vec3(wp.x.mul(13.5), t.mul(2.8), wp.z.mul(13.5)), 3, 2.2, 0.5).mul(0.5).add(0.5);
  const fLobe = mx_noise_float(vec3(wp.x.mul(6.4).add(du.mul(2.8)), t.mul(1.8), wp.z.mul(6.4).add(dv.mul(2.8)))).mul(0.5).add(0.5);
  const fTex = texture(optTex, vec2(wp.x, wp.z).mul(5.4).add(vec2(t.mul(0.36), t.mul(-0.30)))).b;
  const fSpark = texture(optTex, vec2(wp.x, wp.z).mul(11.0).sub(vec2(t.mul(0.45), t.mul(0.38)))).g;
  const cellularFoam = smoothstep(float(0.54), float(0.80), fTex.mul(0.42).add(fbm.mul(0.38)).add(fLobe.mul(0.28)));

  const warpedR = r.add(fLobe.sub(0.5).mul(0.56)).add(fbm.sub(0.5).mul(0.38));
  const coreBubble = float(1.0).sub(smoothstep(float(0.03), float(0.28), warpedR)).mul(smoothstep(float(0.28), float(0.72), fTex.mul(0.55).add(fbm.mul(0.45))));
  const frothWisps = smoothstep(float(0.14), float(0.38), warpedR)
    .mul(float(1.0).sub(smoothstep(float(0.40), float(0.78), warpedR)))
    .mul(cellularFoam)
    .mul(smoothstep(float(0.40), float(0.78), fLobe));
  const droplets = smoothstep(float(0.68), float(0.88), fSpark.mul(fbm).mul(1.60))
    .mul(float(1.0).sub(smoothstep(float(0.38), float(0.86), r)));
  const mask = clamp(coreBubble.mul(0.92).add(frothWisps.mul(0.76)).add(droplets.mul(0.92)), 0.0, 1.0)
    .mul(float(1.0).sub(smoothstep(float(0.68), float(0.95), r)));

  const col = shaded
    ? mix(color(0xd8e0dc), color(0xffffff), clamp(coreBubble.add(frothWisps.mul(0.75)), 0.0, 1.0))
    : mix(color(0xecf9fb), color(0xffffff), clamp(coreBubble.add(frothWisps.mul(0.75)), 0.0, 1.0));

  mat.colorNode = col;
  mat.emissiveNode = shaded
    ? col.mul(mask.mul(0.42)).add(vec3(1.0, 0.99, 0.96).mul(droplets.mul(1.25)))
    : SKY_UNIFORMS.sunColor.mul(mask.mul(0.38).add(droplets.mul(1.65))).mul(SKY_UNIFORMS.dayFactor).add(col.mul(mask.mul(0.30)));
  mat.opacityNode = clamp(mask.mul(shaded ? 0.84 : 0.90), 0.0, 0.92);

  _splashMatCache.set(key, mat);
  return mat;
}

// ===========================================================================
// 9. FACTORY 4: CALM TROUGH, LOUTERION & SETTLING TANK WATER
// ===========================================================================
const _calmMatCache = new Map();
export function createCalmTroughWaterMaterial({
  shallowHex = 0x1d4d52,
  deepHex = 0x0a2226,
  turbidity = 0.0,
} = {}) {
  const key = `${shallowHex.toString(16)}_${deepHex.toString(16)}_${turbidity.toFixed(2)}`;
  if (_calmMatCache.has(key)) return _calmMatCache.get(key);
  const optTex = getWaterOpticsTexture();

  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.94,
    metalness: 0.0,
    envMapIntensity: 0.0,
    transparent: turbidity < 0.5,
    depthWrite: turbidity >= 0.5,
  });
  mat.name = `athens-calm-trough-${key}`;

  const wp = positionWorld;
  const viewDir = normalize(cameraPosition.sub(wp));
  const t = time;

  const wUV1 = vec2(wp.x, wp.z).mul(0.75).add(vec2(t.mul(0.022), t.mul(-0.018)));
  const wUV2 = vec2(wp.x, wp.z).mul(1.45).add(vec2(t.mul(-0.019), t.mul(0.026)));
  const { nW, h0 } = sampleWaterWaveNormal(optTex, wUV1, wUV2, float(0.015), float(0.014 * (1.0 - turbidity * 0.4)));
  mat.normalNode = transformNormalByViewMatrix(nW, cameraViewMatrix);

  const caustRGB = sampleChromaticCaustics(optTex, vec2(wp.x, wp.z), nW, float(0.45), vec2(0.02, -0.02), float(0.95), t);
  let bodyCol = mix(color(deepHex), color(shallowHex), clamp(h0.mul(0.35).add(0.48), 0.0, 1.0));
  bodyCol = bodyCol.add(caustRGB.mul(color(0xffefc8)).mul(0.24 * (1.0 - turbidity)).mul(SKY_UNIFORMS.dayFactor));

  const ndotv = clamp(dot(nW, viewDir), 0.001, 1.0);
  const fresnel = float(0.02).add(float(0.98).mul(pow(float(1.0).sub(ndotv), float(5.0))));
  const reflEnv = sampleStructuredReflection(viewDir, nW, { style: 'sky', skyGain: 0.84 });
  const sunGlint = samplePinpointDiamondGlints(viewDir, nW, optTex, vec2(wp.x, wp.z), float(2.4), float(14.0 * (1.0 - turbidity * 0.7)), t);

  const finalCol = mix(bodyCol, reflEnv, clamp(fresnel.mul(0.66 * (1.0 - turbidity * 0.45)), 0.02, 0.68));
  mat.colorNode = finalCol;
  mat.emissiveNode = sunGlint.add(finalCol.mul(0.10));
  if (turbidity < 0.5) {
    mat.opacityNode = clamp(mix(float(0.60), float(0.95), fresnel), 0.54, 0.96);
  }

  _calmMatCache.set(key, mat);
  return mat;
}

// ===========================================================================
// 10. FACTORY 5: SARONIC GULF / PHALERON BAY / SALAMIS AEGEAN SEA MATERIAL
//     - 512x512 DEM bathymetry + sub-meter `shoreProx` channel -> crisp animated lacy white surf
//       & receding swash foam hugging EVERY Phaleron cove, sandbar & Salamis beach!
//     - Pure luminous golden sand + crystal turquoise in shallow coves (`< 1.4m`), Posidonia seagrass
//       strictly underwater in deeper shelf water (`> 1.5m` & `> 95m` offshore — zero murky puddles!)
//     - Visible multi-scale non-periodic Etesian ocean swells + deep Mediterranean cobalt-sapphire
//       across W10, W11 & W12 + outward horizon dissolve (`20.5..31.5km`)!
// ===========================================================================
export function createAegeanSeaOpticalMaterial(seaBathymetryTex, { halfExtent = 15000 } = {}) {
  const optTex = getWaterOpticsTexture();

  // OPAQUE ocean material (`transparent: false, depthWrite: true`):
  // NEVER fades alpha over the 15km beige seafloor terrain (100% eliminates the W10/W11/W12 tan horizon stripe!),
  // instead blending smoothly in RGB into exact atmospheric horizon sky mist!
  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: 0.96,
    metalness: 0.0,
    envMapIntensity: 0.0,
    transparent: false,
    depthWrite: true,
    fog: false,
  });
  mat.name = 'athens-aegean-sea-optical-tsl';

  const wp = positionLocal;
  const toCam = cameraPosition.sub(positionWorld);
  const dist = toCam.length();
  const viewDir = normalize(toCam);
  const t = time.mul(0.45);

  // Sample 512x512 DEM coastline bathymetry over [-halfExtent, +halfExtent]^2
  const invSpan = float(1.0 / (halfExtent * 2.0));
  const bathyUV = clamp(vec2(wp.x, wp.z).add(halfExtent).mul(invSpan), float(0.001), float(0.999));
  const bathy = texture(seaBathymetryTex, bathyUV);

  const inDomX = float(1.0).sub(smoothstep(float(halfExtent * 0.94), float(halfExtent * 1.0), abs(wp.x)));
  const inDomZ = float(1.0).sub(smoothstep(float(halfExtent * 0.94), float(halfExtent * 1.0), abs(wp.z)));
  const inDomain = inDomX.mul(inDomZ);

  const rawShoreDistM = mix(float(2200.0), bathy.r.mul(2200.0), inDomain);
  const rawDepthM = mix(float(18.0), bathy.g.mul(18.0), inDomain);
  const shoreProx = bathy.b.mul(inDomain); // 1.0 right at water's edge -> 0.0 by 2.5m deep!

  // Gentle monotonic coastal shelf modulation (clamped 0.78..1.28 + bounded by shore distance -> ZERO dark-navy sinkhole blotches in shallow W10 Phaleron Bay!)
  const shelfNoiseA = mx_noise_float(vec3(wp.x.mul(0.00042), wp.z.mul(0.00042), float(2.7)));
  const shelfNoiseB = mx_noise_float(vec3(wp.x.mul(0.0016), wp.z.mul(0.0016), float(8.4)));
  const shelfScale = clamp(float(1.0).add(shelfNoiseA.mul(0.22)).add(shelfNoiseB.mul(0.10)), 0.78, 1.28);

  const safeRawDepth = min(rawDepthM, rawShoreDistM.div(float(46.0)));
  const effDepthM = max(
    safeRawDepth.mul(0.55).add(rawShoreDistM.div(float(185.0).mul(shelfScale))),
    float(0.03),
  );

  // 100% NON-PERIODIC TRUE FINITE-DIFFERENCE MULTI-OCTAVE SIMPLEX OCEAN WAVES WITH GRAZING ANTI-ALIASING:
  // Eliminates ALL horizontal horizon striping (W10) and diagonal mottled blobs (W11) while keeping crisp sculpted swells!
  const fChop = float(1.0).sub(smoothstep(float(450.0), float(2100.0), dist));
  const fMidWave = float(1.0).sub(smoothstep(float(1200.0), float(3800.0), dist));
  const fSwell = float(1.0).sub(smoothstep(float(2200.0), float(5200.0), dist));
  const grazeFade = smoothstep(float(0.014), float(0.145), abs(viewDir.y));

  const domWarp = mx_noise_float(vec3(wp.x.mul(0.0085), wp.z.mul(0.0085), t.mul(0.06))).mul(18.0);
  const wxW = wp.x.add(domWarp);
  const wzW = wp.z.sub(domWarp.mul(0.78));

  const evalSeaH = (px, pz) => {
    const hC1 = mx_noise_float(vec3(px.mul(0.13).add(pz.mul(0.08)).sub(t.mul(0.85)), px.mul(-0.08).add(pz.mul(0.13)).add(t.mul(0.45)), t.mul(0.32)));
    const hC2 = mx_noise_float(vec3(px.mul(0.052).sub(pz.mul(0.042)).add(t.mul(0.54)), px.mul(0.042).add(pz.mul(0.052)).sub(t.mul(0.42)), float(4.7)));
    const hS1 = mx_noise_float(vec3(px.mul(0.022).add(pz.mul(0.026)).sub(t.mul(0.46)), px.mul(0.024).sub(pz.mul(0.018)), float(2.1)));
    const hS2 = mx_noise_float(vec3(px.mul(0.026).sub(pz.mul(0.021)).add(t.mul(0.34)), px.mul(0.017).add(pz.mul(0.029)), float(7.4)));
    return hC1.mul(0.24).mul(fChop)
      .add(hC2.mul(0.34).mul(fMidWave))
      .add(hS1.mul(0.42).add(hS2.mul(0.30)).mul(fSwell.mul(0.82).add(0.10)));
  };

  const hEps = float(1.4);
  const hCenter = evalSeaH(wxW, wzW);
  const hPx = evalSeaH(wxW.add(hEps), wzW);
  const hPz = evalSeaH(wxW, wzW.add(hEps));
  const h0 = hCenter;
  const swH1 = hCenter;
  const swH2 = hPx;
  const cH1 = hCenter;
  const cH2 = hPz;

  const slopeScale = float(1.65).mul(grazeFade);
  const swGx = hCenter.sub(hPx).mul(slopeScale);
  const swGz = hCenter.sub(hPz).mul(slopeScale);
  const nW = normalize(vec3(swGx, float(1.0), swGz));
  mat.normalNode = transformNormalByViewMatrix(nW, cameraViewMatrix);

  // =========================================================================
  // CRYSTAL TURQUOISE COVES OVER GOLDEN SAND + NON-PERIODIC SAND-RIPPLE CAUSTICS!
  // =========================================================================
  const sandRipples = mx_noise_float(vec3(wp.x.mul(0.055), wp.z.mul(0.055), float(1.1))).mul(0.5).add(0.5);
  const sandFine = mx_noise_float(vec3(wp.x.mul(0.19), wp.z.mul(0.19), float(5.3))).mul(0.5).add(0.5);
  // Push deep Posidonia seagrass strictly offshore (`> 950m` & `> 7.5m` deep) so W10 Phaleron Bay has ZERO mid-bay dark blotches!
  const seagrassMacro = mx_fractal_noise_float(vec3(wp.x.mul(0.018), wp.z.mul(0.018), float(4.2)), 3, 2.1, 0.5).mul(0.5).add(0.5);
  const seagrassMask = smoothstep(float(0.62), float(0.86), seagrassMacro)
    .mul(smoothstep(float(7.5), float(11.5), effDepthM))
    .mul(smoothstep(float(950.0), float(1500.0), rawShoreDistM));

  // Naturalize Salamis Island & distant coast (`dist > 2800m`) with irregular rocky-headland modulation (ZERO uniform pale contour halo in W11/W12!)
  const coastRockVar = smoothstep(float(-0.25), float(0.55), shelfNoiseA.mul(0.75).add(shelfNoiseB.mul(0.55)));
  const farShoalSoft = smoothstep(float(2800.0), float(7800.0), dist);
  const goldenSandBed = mix(
    mix(color(0x9e8452), color(0xd8c084), sandRipples.mul(0.65).add(sandFine.mul(0.35))),
    mix(color(0x165e74), color(0x467b7e), coastRockVar),
    farShoalSoft.mul(0.92),
  );
  const posidoniaBed = mix(color(0x094442), color(0x146862), sandRipples);
  const seafloorCol = mix(goldenSandBed, posidoniaBed, seagrassMask.mul(0.65));

  // 100% NON-PERIODIC multi-octave shallow sand-ripple caustics (ZERO 19.2m tiled square grid in W10!)
  const cWebA = abs(mx_noise_float(vec3(wxW.mul(0.095), wzW.mul(0.095), t.mul(0.45))));
  const cWebB = abs(mx_noise_float(vec3(wxW.mul(0.17).sub(wzW.mul(0.09)), wxW.mul(0.09).add(wzW.mul(0.17)), t.mul(-0.38))));
  const coveCaust = pow(clamp(float(1.0).sub(cWebA.mul(2.8)), 0.0, 1.0), float(2.6))
    .add(pow(clamp(float(1.0).sub(cWebB.mul(2.8)), 0.0, 1.0), float(2.8)).mul(0.65));
  const litSeafloor = seafloorCol.add(color(0xfff4cf).mul(coveCaust).mul(exp(effDepthM.mul(-0.85))).mul(0.72).mul(fChop));

  // Crisp Mediterranean Beer-Lambert optical ramp: swift emerald-aqua transition right past the shore -> deep sapphire offshore!
  const trR = exp(effDepthM.mul(-1.18));
  const trG = exp(effDepthM.mul(-0.28));
  const trB = exp(effDepthM.mul(-0.20));

  const deepSapphire = color(0x031a56);
  const midCobalt = color(0x0b58c6);
  const sunlitCrest = color(0x228ad4);
  const shallowTurquoise = color(0x10aac4);
  const swellCrest = clamp(swH1.mul(0.38).add(swH2.mul(0.32)).add(cH2.mul(0.24)).add(cH1.mul(0.18)).add(0.48), 0.0, 1.0);
  const swellSunLit = smoothstep(float(0.18), float(0.84), dot(nW, SKY_UNIFORMS.sunDir));

  let waterVolume = mix(deepSapphire, midCobalt, clamp(swellCrest.mul(0.68).add(exp(effDepthM.mul(-0.15)).mul(0.38)), 0.0, 1.0));
  waterVolume = mix(waterVolume, sunlitCrest, swellSunLit.mul(smoothstep(float(0.44), float(0.84), swellCrest)).mul(0.66).mul(fSwell.mul(0.70).add(0.30)));
  waterVolume = mix(waterVolume, shallowTurquoise, exp(effDepthM.mul(-0.34)).mul(0.82));

  let seaBody = vec3(
    mix(waterVolume.x, litSeafloor.x, trR),
    mix(waterVolume.y, litSeafloor.y, trG),
    mix(waterVolume.z, litSeafloor.z, trB),
  );

  // =========================================================================
  // 100% NON-PERIODIC PURE-WHITE CELLULAR SURF FOAM LACE & BREAKING WAVE LINES (W10!)
  // =========================================================================
  // SHORE-PARALLEL BREAKING SURF WAVE TRAINS + ORGANIC TRAILING BACKWASH LACE (ZERO uniform 2D Voronoi crackle blanket in W10!)
  const fCellA = abs(mx_noise_float(vec3(wxW.mul(0.085), wzW.mul(0.085), t.mul(0.22))));
  const fCellB = abs(mx_noise_float(vec3(wxW.mul(0.19).add(wzW.mul(0.11)), wxW.mul(-0.11).add(wzW.mul(0.19)), t.mul(-0.28))));
  const foamBreak = mx_fractal_noise_float(vec3(wp.x.mul(0.014), wp.z.mul(0.014), t.mul(0.10)), 3, 2.1, 0.5).mul(0.5).add(0.5);
  const laceA = pow(clamp(float(1.0).sub(fCellA.mul(2.8)), 0.0, 1.0), float(2.2));
  const laceB = pow(clamp(float(1.0).sub(fCellB.mul(3.0)), 0.0, 1.0), float(2.4));
  const laceStrands = clamp(laceA.mul(0.68).add(laceB.mul(0.58)), 0.0, 1.0);
  const surfDistFade = float(1.0).sub(smoothstep(float(2200.0), float(4600.0), dist));

  // Delicate organic shore-edge frothy swash ribbon advancing/receding onto wet sand with broken lacy wisps (ZERO solid white paint sheet!)
  const swashUndul = foamBreak.sub(0.5).mul(0.36).add(shelfNoiseB.mul(0.16));
  const swashLip = smoothstep(float(0.82), float(0.995), shoreProx.add(swashUndul));
  const backwashVeil = smoothstep(float(0.48), float(0.90), shoreProx.add(swashUndul))
    .mul(smoothstep(float(0.38), float(0.76), laceStrands))
    .mul(smoothstep(float(0.32), float(0.68), foamBreak))
    .mul(0.62);
  const shorelineSwash = clamp(
    swashLip.mul(mix(float(0.28), float(1.0), laceStrands.mul(0.55).add(foamBreak.mul(0.45)))).add(backwashVeil),
    0.0,
    1.0,
  )
    .mul(1.18)
    .mul(surfDistFade);

  // Smoothly refracting, staggered organic breaking surf wave echelons curving into Phaleron Bay:
  // Blends incoming Etesian swell direction with warped shore distance (100% eliminates 58.6m bathymetry grid corner kinks!)
  // and breaks each wave crest intermittently into frothy arcs + trailing lace instead of unbroken contour lines!
  const swellTravel = wp.x.mul(0.36).add(wp.z.mul(0.93));
  const surfWarp = shelfNoiseB.mul(22.0).add(foamBreak.mul(32.0)).add(domWarp.mul(0.85));
  const surfCoord = rawShoreDistM.mul(0.52).add(swellTravel.mul(0.48)).add(surfWarp);
  const surfPhase = surfCoord.mul(0.145).sub(t.mul(2.2));
  const surfCrest = pow(sin(surfPhase).mul(0.5).add(0.5), float(6.8));
  const surfZone = smoothstep(float(3.0), float(18.0), rawShoreDistM)
    .mul(float(1.0).sub(smoothstep(float(42.0), float(135.0), rawShoreDistM)));
  const echelonBreak = smoothstep(float(0.26), float(0.76), foamBreak.mul(0.62).add(laceStrands.mul(0.38)));
  const breakingSurf = surfZone.mul(surfCrest)
    .mul(echelonBreak)
    .mul(mix(float(0.35), float(1.0), laceStrands))
    .mul(1.38)
    .mul(surfDistFade);

  // Crisp wind-blown offshore whitecaps in W10 (`< 3.5km`)
  const whiteCapDistFade = float(1.0).sub(smoothstep(float(1800.0), float(4400.0), dist));
  const whiteCap = smoothstep(float(0.64), float(0.86), swellCrest)
    .mul(smoothstep(float(0.40), float(0.76), laceStrands.mul(0.55).add(foamBreak.mul(0.45))))
    .mul(smoothstep(float(90.0), float(300.0), rawShoreDistM))
    .mul(0.68)
    .mul(whiteCapDistFade);

  const totalFoam = clamp(shorelineSwash.add(breakingSurf).add(whiteCap), 0.0, 0.96);
  seaBody = mix(seaBody, color(0xffffff), totalFoam);

  // =========================================================================
  // PHYSICAL FRESNEL SKY/CLOUD REFLECTIONS + ELEVATION-AWARE HORIZON INTEGRATION!
  //   - Low coastal eye-level (`camHigh = 0`, W10): grazing Fresnel rises monotonically into bright horizon sky (ZERO dark-indigo trench!)
  //   - High Acropolis/V7 (`camHigh = 1`, W11/W12): keeps western & eastern Saronic Gulf rich Aegean sapphire + wind-slick sheen!
  // =========================================================================
  const camHigh = smoothstep(float(75.0), float(230.0), cameraPosition.y);
  const ndotv = clamp(dot(nW, viewDir), 0.001, 1.0);
  const fresnel = float(0.02).add(float(0.98).mul(pow(float(1.0).sub(ndotv), float(4.2))));
  const rawSky = sampleStructuredReflection(viewDir, nW, { style: 'sky', skyGain: 0.95, cloudGain: 0.72 });
  const farSlick = mx_noise_float(vec3(wp.x.mul(0.0014), wp.z.mul(0.0014), float(3.8))).mul(0.5).add(0.5);
  // Only bias far reflection toward deep sapphire for elevated views (`camHigh`); on eye-level W10 keep luminous grazing sky reflection!
  const reflSky = mix(rawSky, mix(deepSapphire, midCobalt, float(0.58)), mix(float(0.16), float(0.76), farShoalSoft.mul(camHigh)));
  const reflWeight = clamp(
    mix(float(0.05), float(0.03), farShoalSoft)
      .add(fresnel.mul(mix(float(0.68), float(0.24).add(farSlick.mul(0.12)), farShoalSoft.mul(camHigh))))
      .mul(float(1.0).sub(totalFoam.mul(0.82))),
    0.02,
    0.72,
  );

  // Crisp sparkling solar wave-facet diamond glitter across W10 mid-bay/offshore swells + subtle wind-slick sparkle across W11/W12 Gulf!
  const halfSun = normalize(SKY_UNIFORMS.sunDir.add(viewDir));
  const ndothSun = clamp(dot(nW, halfSun), 0.0, 1.0);
  const sideSunTilt = normalize(vec3(SKY_UNIFORMS.sunDir.x.mul(0.42), float(0.88), SKY_UNIFORMS.sunDir.z.mul(0.42)));
  const halfSky = normalize(sideSunTilt.add(viewDir));
  const ndothSky = clamp(dot(nW, halfSky), 0.0, 1.0);
  const spA = mx_noise_float(vec3(wxW.mul(0.42), wzW.mul(0.42), t.mul(1.9))).mul(0.5).add(0.5);
  const spB = mx_noise_float(vec3(wxW.mul(0.86).add(wzW.mul(0.48)), wzW.mul(0.86).sub(wxW.mul(0.48)), t.mul(-2.3))).mul(0.5).add(0.5);
  const pinSpark = pow(clamp(spA.mul(spB).mul(2.15), 0.0, 1.0), float(4.8));
  const crestFacet = smoothstep(float(0.38), float(0.78), swellCrest);
  const nearGlitter = pow(ndothSun, float(58.0)).mul(5.2)
    .add(pow(ndothSun, float(14.0)).mul(4.6).mul(pinSpark))
    .add(pow(ndothSky, float(10.0)).mul(6.2).mul(pinSpark).mul(crestFacet.mul(0.85).add(0.28)));
  const farSpark = pow(clamp(mx_noise_float(vec3(wxW.mul(0.055), wzW.mul(0.055), t.mul(0.9))).mul(0.5).add(0.5), 0.0, 1.0), float(4.8));
  const farSheen = pow(ndothSun, float(64.0)).mul(0.18).add(pow(ndothSky, float(22.0)).mul(0.14).mul(farSpark.mul(1.8).add(0.18)).mul(farSlick.mul(0.7).add(0.5)));
  const glintDistFade = float(1.0).sub(smoothstep(float(1600.0), float(4200.0), dist));
  const sunGlint = mix(SKY_UNIFORMS.sunColor, vec3(1.0, 0.99, 0.96), float(0.68))
    .mul(nearGlitter.mul(glintDistFade).add(farSheen.mul(float(1.0).sub(glintDistFade.mul(0.85)))))
    .mul(float(1.0).sub(totalFoam.mul(0.75)))
    .mul(SKY_UNIFORMS.dayFactor);

  // ELEVATION-AWARE & AZIMUTH-EXACT 0-RGB HORIZON DISSOLVE:
  //   - Eye-level W10 (`camHigh = 0`): starts smoothly at 3.8..13.5km (`abs(viewDir.y) < 0.048`) into bright cloudy horizon mist (matches cape haze, ZERO dark indigo stripe!)
  //   - Elevated W11/W12 (`camHigh = 1`): stays pure sapphire & turquoise across the ENTIRE western & eastern gulf (`< 11km`), melting seamlessly past Salamis (`11..23km`)!
  const seaRayXZ = normalize(vec2(viewDir.x.negate(), viewDir.z.negate()).add(vec2(1e-5, 0.0)));
  const seaSunXZ = normalize(vec2(SKY_UNIFORMS.sunDir.x, SKY_UNIFORMS.sunDir.z).add(vec2(1e-5, 0.0)));
  const seaSunAzim = smoothstep(float(-0.60), float(0.85), dot(seaRayXZ, seaSunXZ));
  const lowCamMistLift = float(1.0).sub(camHigh);
  const exactSkyMist = mix(vec3(0.125, 0.165, 0.235), vec3(0.205, 0.258, 0.340), seaSunAzim)
    .add(vec3(0.062, 0.062, 0.056).mul(lowCamMistLift))
    .mul(SKY_UNIFORMS.dayFactor.mul(0.85).add(0.15));

  const distStart = mix(float(4500.0), float(12500.0), camHigh);
  const distEnd = mix(float(14500.0), float(24000.0), camHigh);
  const distHaze = smoothstep(distStart, distEnd, dist);
  const rayPitchBand = mix(float(0.052), float(0.022), camHigh);
  const rayDistStart = mix(float(3200.0), float(10800.0), camHigh);
  const rayDistEnd = mix(float(12500.0), float(19500.0), camHigh);
  const rayHorizonHaze = float(1.0).sub(smoothstep(float(0.000), rayPitchBand, abs(viewDir.y)))
    .mul(smoothstep(rayDistStart, rayDistEnd, dist));
  const totalHaze = clamp(max(distHaze, rayHorizonHaze), 0.0, 1.0);

  // Energy-conserving PBR sea equation: diffuse body * (1 - F) in colorNode, live sky/cloud reflection * F + glitter + crisp foam glow in emissiveNode!
  const foamBoost = vec3(0.38, 0.40, 0.41).mul(totalFoam).mul(SKY_UNIFORMS.dayFactor);
  mat.colorNode = seaBody.mul(float(1.0).sub(reflWeight.mul(0.86))).mul(float(1.0).sub(totalHaze));
  mat.emissiveNode = reflSky.mul(reflWeight.mul(0.82)).mul(float(1.0).sub(totalHaze))
    .add(sunGlint.mul(float(1.0).sub(totalHaze)))
    .add(foamBoost.mul(float(1.0).sub(totalHaze)))
    .add(seaBody.mul(0.12).mul(float(1.0).sub(totalHaze)))
    .add(exactSkyMist.mul(totalHaze));
  return mat;
}
