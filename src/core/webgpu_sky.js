// WebGPU + TSL Mediterranean Attica Sky, 4K Photographic PureSky HDRI/IBL & Clean Procedural Fallback
// Calibrated for deep shot5.jpg chiaroscuro: radiant golden sunlit marble vs rich charcoal-umber shadows.
import * as THREE from 'three/webgpu';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import {
  vec2, vec3, float, uniform, positionLocal, time, texture,
  normalize, dot, max, min, clamp, abs, pow, sqrt, smoothstep, mix, exp, floor, fract, sin,
  Fn, luminance,
} from 'three/tsl';

export const SKY_UNIFORMS = {
  sunDir: uniform(new THREE.Vector3(0.7, 0.55, 0.45).normalize()),
  sunColor: uniform(new THREE.Color(1.0, 0.90, 0.74)),
  zenithColor: uniform(new THREE.Color(0.048, 0.20, 0.66)),
  midSkyColor: uniform(new THREE.Color(0.22, 0.48, 0.85)),
  horizonColor: uniform(new THREE.Color(0.54, 0.73, 0.92)),
  groundColor: uniform(new THREE.Color(0.30, 0.24, 0.17)),
  hazeStrength: uniform(0.26),
  cloudCover: uniform(0.32),
  dayFactor: uniform(1.0),
  envScale: uniform(0.50),
  envSaturation: uniform(0.78),
};

// ── Deterministic tileable 2D Perlin-Worley soft cloud atlas (fallback only when HDRI unavailable) ──
let _cloudAtlas = null;

function mulberry32(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeTileablePerlin2D(N, period, rand) {
  const gx = new Float32Array(period * period);
  const gy = new Float32Array(period * period);
  for (let i = 0; i < period * period; i++) {
    const a = rand() * Math.PI * 2;
    gx[i] = Math.cos(a);
    gy[i] = Math.sin(a);
  }
  const out = new Float32Array(N * N);
  for (let y = 0; y < N; y++) {
    const fy = (y / N) * period;
    const y0 = Math.floor(fy) % period;
    const y1 = (y0 + 1) % period;
    const ty = fy - Math.floor(fy);
    const sy = ty * ty * ty * (ty * (ty * 6 - 15) + 10);
    for (let x = 0; x < N; x++) {
      const fx = (x / N) * period;
      const x0 = Math.floor(fx) % period;
      const x1 = (x0 + 1) % period;
      const tx = fx - Math.floor(fx);
      const sx = tx * tx * tx * (tx * (tx * 6 - 15) + 10);

      const i00 = y0 * period + x0;
      const i10 = y0 * period + x1;
      const i01 = y1 * period + x0;
      const i11 = y1 * period + x1;

      const n00 = gx[i00] * tx + gy[i00] * ty;
      const n10 = gx[i10] * (tx - 1) + gy[i10] * ty;
      const n01 = gx[i01] * tx + gy[i01] * (ty - 1);
      const n11 = gx[i11] * (tx - 1) + gy[i11] * (ty - 1);

      const nx0 = n00 + (n10 - n00) * sx;
      const nx1 = n01 + (n11 - n01) * sx;
      out[y * N + x] = 0.5 + 0.5 * (nx0 + (nx1 - nx0) * sy);
    }
  }
  return out;
}

function makeTileableWorley2D(N, cells, rand) {
  const px = new Float32Array(cells * cells);
  const py = new Float32Array(cells * cells);
  for (let i = 0; i < cells * cells; i++) {
    px[i] = rand();
    py[i] = rand();
  }
  const out = new Float32Array(N * N);
  for (let y = 0; y < N; y++) {
    const fy = (y / N) * cells;
    const cy = Math.floor(fy);
    for (let x = 0; x < N; x++) {
      const fx = (x / N) * cells;
      const cx = Math.floor(fx);
      let best = 4.0;
      for (let dy = -1; dy <= 1; dy++) {
        const ny = ((cy + dy) % cells + cells) % cells;
        for (let dx = -1; dx <= 1; dx++) {
          const nx = ((cx + dx) % cells + cells) % cells;
          const idx = ny * cells + nx;
          const ddx = (cx + dx + px[idx]) - fx;
          const ddy = (cy + dy + py[idx]) - fy;
          const d2 = ddx * ddx + ddy * ddy;
          if (d2 < best) best = d2;
        }
      }
      out[y * N + x] = Math.max(0, 1.0 - Math.sqrt(best));
    }
  }
  return out;
}

function getCloudAtlasTexture(N = 256) {
  if (_cloudAtlas) return _cloudAtlas;
  const rand = mulberry32(4060812);

  const p3 = makeTileablePerlin2D(N, 3, rand);
  const p6 = makeTileablePerlin2D(N, 6, rand);
  const p12 = makeTileablePerlin2D(N, 12, rand);
  const p24 = makeTileablePerlin2D(N, 24, rand);
  const w4 = makeTileableWorley2D(N, 4, rand);
  const w8 = makeTileableWorley2D(N, 8, rand);
  const w16 = makeTileableWorley2D(N, 16, rand);

  const norm = (arr) => {
    let mn = Infinity;
    let mx = -Infinity;
    for (let i = 0; i < arr.length; i++) {
      if (arr[i] < mn) mn = arr[i];
      if (arr[i] > mx) mx = arr[i];
    }
    const inv = 1 / Math.max(mx - mn, 1e-5);
    for (let i = 0; i < arr.length; i++) arr[i] = (arr[i] - mn) * inv;
    return arr;
  };

  const pwArr = new Float32Array(N * N);
  const detArr = new Float32Array(N * N);
  const weaArr = new Float32Array(N * N);
  const cirArr = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) {
    const pfbm = p3[i] * 0.48 + p6[i] * 0.28 + p12[i] * 0.15 + p24[i] * 0.09;
    const wfbm = w4[i] * 0.58 + w8[i] * 0.28 + w16[i] * 0.14;
    pwArr[i] = pfbm * 0.62 + wfbm * 0.38;
    detArr[i] = w8[i] * 0.55 + w16[i] * 0.45;
    weaArr[i] = p3[i] * 0.65 + w4[i] * 0.22 + p6[i] * 0.13;
    cirArr[i] = p6[i] * 0.42 + p12[i] * 0.36 + p24[i] * 0.22;
  }
  norm(pwArr);
  norm(detArr);
  norm(weaArr);
  norm(cirArr);

  const data = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) {
    const o = i * 4;
    data[o] = Math.round(pwArr[i] * 255);
    data[o + 1] = Math.round(detArr[i] * 255);
    data[o + 2] = Math.round(weaArr[i] * 255);
    data[o + 3] = Math.round(cirArr[i] * 255);
  }

  const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  _cloudAtlas = tex;
  return tex;
}

/**
 * Load real CC0 4K photographic Mediterranean PureSky equirectangular sky & 2K HDRI IBL.
 * Gracefully returns { bgTexture, hdrTexture } (either may be null if unavailable).
 */
export async function loadPhotographicSkyAssets({
  hdrUrl = '/external_assets/pbr/sky/sky_2k.hdr',
  jpgUrl = '/external_assets/pbr/sky/sky_4k.jpg',
} = {}) {
  const hdrLoader = new HDRLoader();
  const texLoader = new THREE.TextureLoader();

  const loadHdr = () =>
    new Promise((resolve) => {
      hdrLoader.load(
        hdrUrl,
        (tex) => {
          tex.mapping = THREE.EquirectangularReflectionMapping;
          tex.colorSpace = THREE.LinearSRGBColorSpace;
          resolve(tex);
        },
        undefined,
        () => resolve(null),
      );
    });

  const loadJpg = () =>
    new Promise((resolve) => {
      texLoader.load(
        jpgUrl,
        (tex) => {
          tex.mapping = THREE.EquirectangularReflectionMapping;
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.minFilter = THREE.LinearMipmapLinearFilter;
          tex.magFilter = THREE.LinearFilter;
          tex.generateMipmaps = true;
          tex.needsUpdate = true;
          resolve(tex);
        },
        undefined,
        () => resolve(null),
      );
    });

  const [hdrTexture, bgTexture] = await Promise.all([loadHdr(), loadJpg()]);
  return { hdrTexture, bgTexture };
}

/** Physically motivated Kasten-Young air-mass solar tint for an elevation (deg). */
function computeAtticaSunColor(altDeg) {
  const e = Math.max(0.5, altDeg);
  const s = Math.sin((e * Math.PI) / 180);
  // Relative air mass (Kasten & Young 1989) calibrated for warm golden Mediterranean sunlight (~0xffe2b0)
  const am = Math.min(5.5, 1.0 / (s + 0.50572 * Math.pow(e + 6.07995, -1.6364)));
  const kR = 0.015;
  const kG = 0.115;
  const kB = 0.285;
  const r = Math.exp(-kR * (am - 1));
  const g = Math.exp(-kG * (am - 1));
  const b = Math.exp(-kB * (am - 1));
  const m = Math.max(r, g, b, 1e-4);
  return new THREE.Color().setRGB(r / m, g / m, b / m);
}

/**
 * Compute shot5.jpg-grade chiaroscuro sun + sky + IBL + fog calibration from 406 BCE solar altitude.
 * High sun-to-ambient contrast: radiant golden marble (sun 6.8–7.8) vs deep charcoal-umber shadows
 * (hemi 0.18–0.24, env 0.38–0.46).
 */
export function updateSkyFromSolarAltitude(dirArr, altDeg) {
  SKY_UNIFORMS.sunDir.value.set(dirArr[0], dirArr[1], dirArr[2]).normalize();
  const dayT = THREE.MathUtils.smoothstep(altDeg, -2, 20);
  const highT = THREE.MathUtils.smoothstep(altDeg, 10, 50);
  const goldenT = Math.exp(-Math.pow((altDeg - 18.0) / 15.0, 2));
  const nightT = 1.0 - THREE.MathUtils.smoothstep(altDeg, -10, 2);

  SKY_UNIFORMS.dayFactor.value = dayT;

  // Radiant golden Attic sunlight (Kasten-Young extinction)
  const sunCol = computeAtticaSunColor(altDeg);
  SKY_UNIFORMS.sunColor.value.copy(sunCol);

  // Deep luminous Aegean cobalt zenith
  SKY_UNIFORMS.zenithColor.value.setRGB(
    THREE.MathUtils.lerp(0.008, THREE.MathUtils.lerp(0.030, 0.044, highT), dayT),
    THREE.MathUtils.lerp(0.018, THREE.MathUtils.lerp(0.135, 0.185, highT), dayT),
    THREE.MathUtils.lerp(0.062, THREE.MathUtils.lerp(0.540, 0.720, highT), dayT),
  );

  // Luminous Aegean azure mid-sky
  SKY_UNIFORMS.midSkyColor.value.setRGB(
    THREE.MathUtils.lerp(0.016, 0.120, dayT) + goldenT * 0.05,
    THREE.MathUtils.lerp(0.032, 0.335, dayT) + goldenT * 0.03,
    THREE.MathUtils.lerp(0.085, 0.785, dayT) - goldenT * 0.05,
  );

  // Crisp coastal Aegean horizon with subtle golden-hour warmth
  SKY_UNIFORMS.horizonColor.value.setRGB(
    THREE.MathUtils.lerp(0.028, 0.40, dayT) + goldenT * 0.24,
    THREE.MathUtils.lerp(0.042, 0.60, dayT) + goldenT * 0.10,
    THREE.MathUtils.lerp(0.090, 0.85, dayT) - goldenT * 0.12,
  );

  // Warm Attic limestone & earth bounce below horizon (luminous ochre under-cornice bounce like ac_landmarks_01.jpg)
  SKY_UNIFORMS.groundColor.value.setRGB(
    THREE.MathUtils.lerp(0.020, 0.30, dayT) + goldenT * 0.05,
    THREE.MathUtils.lerp(0.018, 0.24, dayT) + goldenT * 0.025,
    THREE.MathUtils.lerp(0.022, 0.17, dayT) - goldenT * 0.01,
  );

  SKY_UNIFORMS.hazeStrength.value = 0.20 + goldenT * 0.22 + nightT * 0.08;

  // Soft Mediterranean coastal azure-ivory aerial perspective for distant Attica mountains & valleys
  const fogColor = SKY_UNIFORMS.horizonColor.value
    .clone()
    .lerp(SKY_UNIFORMS.midSkyColor.value, 0.52)
    .multiplyScalar(0.95);

  // Dramatic AC Odyssey Mediterranean chiaroscuro balance (radiant sunlit marble vs rich cool-blue/warm-ochre shadow fill):
  // Direct golden sun: 6.2–7.0 | Hemisphere bounce: 0.13–0.17 | IBL environment: 0.24–0.30
  const sunIntensity = THREE.MathUtils.lerp(
    0.0,
    THREE.MathUtils.lerp(6.2, 7.0, highT),
    // Full strength from 9 degrees, so a low sun still outweighs the blue sky.
    THREE.MathUtils.smoothstep(altDeg, -0.5, 9),
  );
  const hemiIntensity = THREE.MathUtils.lerp(0.04, THREE.MathUtils.lerp(0.13, 0.17, highT), dayT);
  const envIntensity = THREE.MathUtils.lerp(0.08, THREE.MathUtils.lerp(0.24, 0.30, highT), dayT);
  const backgroundIntensity = THREE.MathUtils.lerp(0.13, THREE.MathUtils.lerp(0.92, 1.04, highT), dayT);

  return {
    sunColor: sunCol,
    sunIntensity,
    hemiIntensity,
    envIntensity,
    backgroundIntensity,
    fogColor,
    dayT,
    goldenT,
    nightT,
  };
}

/**
 * Clean, non-striped procedural Aegean sky dome (fallback when 4K photographic HDRI is not loaded,
 * and clean IBL fallback for PMREMGenerator).
 * Uses soft dome-projected puffs (dir.xz / (dir.y + 0.38)) so clouds NEVER compress into horizontal pancakes.
 */
export function createAtticaSkyMesh({ radius = 28000, isEnv = false } = {}) {
  const geo = new THREE.SphereGeometry(radius, isEnv ? 32 : 56, isEnv ? 20 : 36);
  const mat = new THREE.MeshBasicNodeMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });

  const atlas = getCloudAtlasTexture(256);

  const skyColorNode = Fn(() => {
    const dir = normalize(positionLocal);
    const sunDir = SKY_UNIFORMS.sunDir;
    const elev = clamp(dir.y, -0.25, 1.0);
    const up = max(elev, float(0.0));

    // 1. Two-stage Aegean Rayleigh sky gradient
    const lowerT = pow(up, float(0.38));
    const upperT = pow(up, float(0.82));
    let skyCol = mix(SKY_UNIFORMS.horizonColor, SKY_UNIFORMS.midSkyColor, smoothstep(0.0, 0.48, lowerT));
    skyCol = mix(skyCol, SKY_UNIFORMS.zenithColor, smoothstep(0.18, 0.88, upperT));

    // Azimuthal forward-scattering warmth vs deeper cobalt anti-solar sky
    const mu = clamp(dot(dir, sunDir), -1.0, 1.0);
    const muPos = max(mu, float(0.0));
    const rayleighAz = float(0.88).add(muPos.mul(muPos).mul(0.16));
    skyCol = skyCol.mul(rayleighAz);

    // Mie golden-hour solar forward scattering
    const mieBroad = pow(muPos, float(4.8)).mul(0.24);
    const mieMid = pow(muPos, float(32.0)).mul(0.54);
    const mieTight = pow(muPos, float(240.0)).mul(isEnv ? 0.0 : 1.45);
    const solarDisk = isEnv ? float(0.0) : smoothstep(0.99976, 0.99993, muPos).mul(16.0);

    const horizonBand = exp(abs(dir.y).mul(-11.0)).mul(SKY_UNIFORMS.hazeStrength);
    skyCol = skyCol.add(SKY_UNIFORMS.sunColor.mul(mieBroad.add(mieMid).add(mieTight).add(solarDisk)));
    skyCol = mix(skyCol, SKY_UNIFORMS.horizonColor.mul(1.03), clamp(horizonBand, 0.0, 0.38));

    // 2. Soft dome-projected Mediterranean fair-weather cumulus (NO horizontal pancake compression!)
    if (!isEnv) {
      const domeUV = dir.xz.div(up.add(0.42)).mul(0.32).add(vec2(time.mul(0.002), time.mul(-0.001)));
      const macro = texture(atlas, domeUV.mul(0.65).add(vec2(0.17, 0.43)));
      const detail = texture(atlas, domeUV.mul(1.85).add(vec2(0.51, 0.29)));
      const shape = macro.r.mul(0.68).add(detail.r.mul(0.32));
      const weather = smoothstep(0.42, 0.76, macro.b);
      const puffMask = smoothstep(0.48, 0.78, shape).mul(weather);
      // Smoothly fade out near the horizon so zero horizontal bands can ever form
      const elevFade = smoothstep(0.10, 0.32, dir.y);
      const cloudAlpha = clamp(puffMask.mul(elevFade).mul(0.78), 0.0, 0.85);

      // Lit warm-ivory top vs cool Aegean slate-blue shadow underside
      const sunOffsetUV = domeUV.add(sunDir.xz.mul(0.045));
      const sunSample = texture(atlas, sunOffsetUV.mul(0.65).add(vec2(0.17, 0.43))).r;
      const litFactor = clamp(float(0.68).add(shape.sub(sunSample).mul(1.4)).add(muPos.mul(0.18)), 0.25, 1.15);
      const cloudLit = SKY_UNIFORMS.sunColor.mul(1.18).add(SKY_UNIFORMS.midSkyColor.mul(0.18));
      const cloudShade = mix(SKY_UNIFORMS.zenithColor, SKY_UNIFORMS.horizonColor, 0.55).mul(0.62);
      const cloudCol = mix(cloudShade, cloudLit, clamp(litFactor, 0.0, 1.0)).mul(SKY_UNIFORMS.dayFactor.mul(0.85).add(0.15));
      skyCol = mix(skyCol, cloudCol, cloudAlpha);
    }

    // 2b. Crisp Pinpoint Moonlit Attica Night Starfield & Lunar Halo when sun dips below horizon (`dayFactor < 0.35`)
    if (!isEnv) {
      const nightMask = float(1.0).sub(smoothstep(float(0.02), float(0.32), SKY_UNIFORMS.dayFactor));
      const starGrid = dir.mul(195.0);
      const starCell = floor(starGrid);
      const starLocal = fract(starGrid).sub(0.5);
      const starHash = fract(sin(dot(starCell, vec3(12.9898, 78.233, 37.719))).mul(43758.5453));
      const starOffset = vec3(
        fract(starHash.mul(17.1)).sub(0.5),
        fract(starHash.mul(31.7)).sub(0.5),
        fract(starHash.mul(53.3)).sub(0.5),
      ).mul(0.55);
      const starDist = starLocal.sub(starOffset).length();
      const starPinpoint = smoothstep(float(0.14), float(0.025), starDist);
      const starTwinkle = sin(time.mul(2.4).add(starHash.mul(62.8))).mul(0.25).add(0.75);
      const starBright = smoothstep(float(0.965), float(0.998), starHash)
        .mul(starPinpoint)
        .mul(smoothstep(float(0.06), float(0.32), dir.y))
        .mul(starTwinkle)
        .mul(nightMask);
      const starCol = mix(vec3(0.76, 0.86, 1.0), vec3(1.0, 0.90, 0.74), fract(starHash.mul(17.3)));
      // Soft Aegean silver full moon riding in the SE night sky
      const moonDir = normalize(vec3(0.42, 0.56, -0.71));
      const moonMu = max(dot(dir, moonDir), float(0.0));
      const moonDisk = smoothstep(float(0.99935), float(0.99968), moonMu).mul(2.8);
      const moonHalo = pow(moonMu, float(48.0)).mul(0.22).add(pow(moonMu, float(6.0)).mul(0.045));
      skyCol = skyCol.add(starCol.mul(starBright.mul(2.2))).add(vec3(0.72, 0.84, 1.0).mul(moonDisk.add(moonHalo)).mul(nightMask));
    }

    // 3. Below-horizon dark warm Attic earth bounce
    const belowMask = smoothstep(-0.01, -0.16, dir.y);
    skyCol = mix(skyCol, SKY_UNIFORMS.groundColor, belowMask);

    if (isEnv) {
      const lum = luminance(skyCol);
      skyCol = mix(vec3(lum), skyCol, SKY_UNIFORMS.envSaturation).mul(SKY_UNIFORMS.envScale);
    }

    return skyCol;
  })();

  mat.colorNode = skyColorNode;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = isEnv ? 0 : -1000;
  mesh.name = isEnv ? 'attica-sky-env' : 'attica-sky';
  return mesh;
}
