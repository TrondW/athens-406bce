// WebGPU + TSL Mediterranean Attica Sky Dome, Sculpted Cumulus Clouds & IBL Sky Environment
// Calibrated to luminous Aegean cobalt skies, Kasten-Young Attic sunlight, and sunlit/shaded Mediterranean cumulus.
import * as THREE from 'three/webgpu';
import {
  vec2, vec3, float, int, uniform, positionLocal, time, texture,
  normalize, dot, max, min, clamp, abs, pow, sqrt, smoothstep, mix, exp,
  Fn, Loop, luminance,
} from 'three/tsl';

export const SKY_UNIFORMS = {
  sunDir: uniform(new THREE.Vector3(0.7, 0.55, 0.45).normalize()),
  sunColor: uniform(new THREE.Color(1.0, 0.90, 0.74)),
  zenithColor: uniform(new THREE.Color(0.055, 0.21, 0.68)),
  midSkyColor: uniform(new THREE.Color(0.24, 0.49, 0.86)),
  horizonColor: uniform(new THREE.Color(0.52, 0.72, 0.92)),
  groundColor: uniform(new THREE.Color(0.34, 0.27, 0.20)),
  hazeStrength: uniform(0.28),
  cloudCover: uniform(0.38),
  dayFactor: uniform(1.0),
  envScale: uniform(0.42),
  envSaturation: uniform(0.72),
};

// ── Deterministic tileable 2D Perlin-Worley + Worley + Weather + Cirrus atlas (generated once, ~8ms) ──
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

  // Perlin octaves for billow shape, weather clumps, and stretched cirrus
  const p3 = makeTileablePerlin2D(N, 3, rand);
  const p6 = makeTileablePerlin2D(N, 6, rand);
  const p12 = makeTileablePerlin2D(N, 12, rand);
  const p24 = makeTileablePerlin2D(N, 24, rand);

  // Worley octaves for sculpted cumulus turrets
  const w4 = makeTileableWorley2D(N, 4, rand);
  const w8 = makeTileableWorley2D(N, 8, rand);
  const w16 = makeTileableWorley2D(N, 16, rand);

  // Normalize each channel to full [0, 1] dynamic range so weather clumps & billows never bunch near 0.5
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
    pwArr[i] = pfbm * 0.58 + wfbm * 0.42;
    detArr[i] = w8[i] * 0.55 + w16[i] * 0.45;
    weaArr[i] = p3[i] * 0.62 + w4[i] * 0.26 + p6[i] * 0.12;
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

/** Physically motivated Kasten-Young air-mass solar tint for an elevation (deg). */
function computeAtticaSunColor(altDeg) {
  const e = Math.max(0.5, altDeg);
  const s = Math.sin((e * Math.PI) / 180);
  // Relative air mass (Kasten & Young 1989), capped so low sun stays rich Mediterranean gold
  const am = Math.min(3.8, 1.0 / (s + 0.50572 * Math.pow(e + 6.07995, -1.6364)));
  const kR = 0.020;
  const kG = 0.095;
  const kB = 0.225;
  const r = Math.exp(-kR * (am - 1));
  const g = Math.exp(-kG * (am - 1));
  const b = Math.exp(-kB * (am - 1));
  const m = Math.max(r, g, b, 1e-4);
  return new THREE.Color().setRGB(r / m, g / m, b / m);
}

/** Compute vibrant Aegean Attic sun + sky + fog calibration from 406 BCE solar altitude (deg). */
export function updateSkyFromSolarAltitude(dirArr, altDeg) {
  SKY_UNIFORMS.sunDir.value.set(dirArr[0], dirArr[1], dirArr[2]).normalize();
  const dayT = THREE.MathUtils.smoothstep(altDeg, -2, 22);
  const highT = THREE.MathUtils.smoothstep(altDeg, 8, 52);
  const goldenT = Math.exp(-Math.pow((altDeg - 8.5) / 11.5, 2));
  const nightT = 1.0 - THREE.MathUtils.smoothstep(altDeg, -10, 2);

  SKY_UNIFORMS.dayFactor.value = dayT;

  // Radiant golden Attic sunlight (Kasten-Young extinction)
  const sunCol = computeAtticaSunColor(altDeg);
  SKY_UNIFORMS.sunColor.value.copy(sunCol);

  // Deep luminous Aegean cobalt zenith (linear HDR)
  SKY_UNIFORMS.zenithColor.value.setRGB(
    THREE.MathUtils.lerp(0.008, THREE.MathUtils.lerp(0.028, 0.042, highT), dayT),
    THREE.MathUtils.lerp(0.018, THREE.MathUtils.lerp(0.125, 0.175, highT), dayT),
    THREE.MathUtils.lerp(0.062, THREE.MathUtils.lerp(0.520, 0.700, highT), dayT),
  );

  // Luminous Aegean azure mid-sky (clearly rich cobalt-azure even at 12°–28° elevation)
  SKY_UNIFORMS.midSkyColor.value.setRGB(
    THREE.MathUtils.lerp(0.016, 0.115, dayT) + goldenT * 0.08,
    THREE.MathUtils.lerp(0.032, 0.320, dayT) + goldenT * 0.04,
    THREE.MathUtils.lerp(0.085, 0.780, dayT) - goldenT * 0.08,
  );

  // Crisp coastal Aegean horizon with warm golden-hour rim
  SKY_UNIFORMS.horizonColor.value.setRGB(
    THREE.MathUtils.lerp(0.028, 0.38, dayT) + goldenT * 0.34,
    THREE.MathUtils.lerp(0.042, 0.59, dayT) + goldenT * 0.14,
    THREE.MathUtils.lerp(0.090, 0.86, dayT) - goldenT * 0.16,
  );

  // Warm sunlit Attic limestone & terra-rossa bounce below horizon (crucial for PMREM IBL under-cornice bounce)
  SKY_UNIFORMS.groundColor.value.setRGB(
    THREE.MathUtils.lerp(0.02, 0.35, dayT) + goldenT * 0.06,
    THREE.MathUtils.lerp(0.02, 0.27, dayT) + goldenT * 0.02,
    THREE.MathUtils.lerp(0.03, 0.20, dayT) - goldenT * 0.02,
  );

  SKY_UNIFORMS.hazeStrength.value = 0.16 + goldenT * 0.26 + nightT * 0.08;

  // Aerial perspective fog color: coastal Aegean blue haze for distant Hymettus / Penteli ridges
  const fogColor = SKY_UNIFORMS.horizonColor.value
    .clone()
    .lerp(SKY_UNIFORMS.midSkyColor.value, 0.36)
    .multiplyScalar(0.94);

  // High sun-to-sky contrast matching photorealistic Mediterranean daylight (refs shot5/shot2)
  const sunIntensity = THREE.MathUtils.lerp(0.0, THREE.MathUtils.lerp(6.8, 8.2, highT), THREE.MathUtils.smoothstep(altDeg, -0.5, 16));
  // Subtle hemisphere fill — PMREM IBL supplies the primary real sky & ground bounce
  const hemiIntensity = THREE.MathUtils.lerp(0.06, 0.18, dayT);
  const envIntensity = THREE.MathUtils.lerp(0.28, 0.90, dayT);

  return {
    sunColor: sunCol,
    sunIntensity,
    hemiIntensity,
    envIntensity,
    fogColor,
    dayT,
    goldenT,
  };
}

/**
 * Create an inverted WebGPU/TSL Aegean sky dome with:
 * - Deep luminous cobalt-to-cerulean Rayleigh sky & Mie solar scattering
 * - Multi-layered sunlit puffy Mediterranean cumulus (bright tops + cool shaded bases + directional sun-march)
 * - Delicate high-altitude wispy cirrus streaks
 * - Clean `isEnv` mode for PMREM IBL capture (no solar disk firefly, subdued clouds, warm limestone bounce)
 */
export function createAtticaSkyMesh({ radius = 28000, isEnv = false } = {}) {
  const geo = new THREE.SphereGeometry(radius, isEnv ? 32 : 56, isEnv ? 20 : 36);
  const mat = new THREE.MeshBasicNodeMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });

  const atlas = getCloudAtlasTexture(256);

  // Curved-Earth ray-sphere distance to an altitude h (km) above sea level
  const RE = 6360.0;
  const rayAltDist = (dirY, hKm) => {
    const ry = max(dirY, float(0.015));
    const b = ry.mul(RE);
    const disc = b.mul(b).add(float(2.0 * RE * hKm + hKm * hKm));
    return sqrt(disc).sub(b);
  };

  // Henyey-Greenstein forward scattering phase function (normalized-ish for cloud silver lining)
  const hgPhase = (cosTheta, g) => {
    const g2 = g * g;
    const denom = max(float(1.0 + g2).sub(cosTheta.mul(2.0 * g)), float(0.04));
    return float(1.0 - g2).div(denom.mul(sqrt(denom)).mul(12.56637));
  };

  // Fast 2-tap 3D volumetric cumulus density at (xzKm, hf in [0, 1])
  const sampleCumulusDensity = Fn(([xzKm, hf]) => {
    const cover = SKY_UNIFORMS.cloudCover;
    const drift = vec2(time.mul(0.035), time.mul(-0.015));
    const p = xzKm.add(drift);

    // Tap 1: weather clumps (B) + billow macro shape (R)
    const macro = texture(atlas, p.mul(0.052).add(vec2(0.19, 0.41)));
    // Tap 2: height-sheared 3D cauliflower turret shape (R) + fine Worley erosion (G)
    const turret = texture(atlas, p.mul(0.24).add(vec2(hf.mul(0.32), hf.mul(-0.24))));

    const weatherRaw = macro.b.mul(0.62).add(turret.r.mul(0.38));
    const thresh = float(0.84).sub(cover.mul(0.68));
    const coverage = smoothstep(thresh, thresh.add(0.24), weatherRaw);

    // Cumulus dome profile: crisp flat base, tall billowing cauliflower top proportional to coverage
    const topLimit = float(0.36).add(coverage.mul(0.64));
    const heightProf = smoothstep(float(0.0), float(0.18), hf).mul(
      smoothstep(topLimit, topLimit.mul(0.32), hf),
    );

    const base = turret.r.mul(0.66).add(0.34).mul(heightProf).mul(coverage);
    const erodeWeight = mix(float(0.16), float(0.42), hf);
    const eroded = base.sub(float(1.0).sub(turret.g).mul(erodeWeight).mul(coverage));

    return clamp(smoothstep(float(0.07), float(0.32), eroded).mul(1.65), float(0.0), float(1.0));
  });

  const skyColorNode = Fn(() => {
    const dir = normalize(positionLocal);
    const sunDir = SKY_UNIFORMS.sunDir;
    const elev = clamp(dir.y, -0.25, 1.0);
    const up = max(elev, float(0.0));

    // 1. Two-stage Aegean Rayleigh sky gradient (rich cobalt-azure even at low-mid elevation)
    const lowerT = pow(up, float(0.34));
    const upperT = pow(up, float(0.78));
    let skyCol = mix(SKY_UNIFORMS.horizonColor, SKY_UNIFORMS.midSkyColor, smoothstep(0.0, 0.46, lowerT));
    skyCol = mix(skyCol, SKY_UNIFORMS.zenithColor, smoothstep(0.18, 0.88, upperT));

    // Azimuthal forward-scattering warmth on the sun side vs deeper cobalt anti-solar sky
    const mu = clamp(dot(dir, sunDir), -1.0, 1.0);
    const muPos = max(mu, float(0.0));
    const rayleighAz = float(0.86).add(muPos.mul(muPos).mul(0.18));
    skyCol = skyCol.mul(rayleighAz);

    // Mie solar scattering (broad aureole + crisp corona)
    const mieBroad = pow(muPos, float(5.5)).mul(0.20);
    const mieMid = pow(muPos, float(38.0)).mul(0.55);
    const mieTight = pow(muPos, float(280.0)).mul(isEnv ? 0.0 : 1.45);
    const solarDisk = isEnv ? float(0.0) : smoothstep(0.99976, 0.99993, muPos).mul(18.0);

    // Soft atmospheric horizon band
    const horizonBand = exp(abs(dir.y).mul(-12.5)).mul(SKY_UNIFORMS.hazeStrength);
    skyCol = skyCol.add(SKY_UNIFORMS.sunColor.mul(mieBroad.add(mieMid).add(mieTight).add(solarDisk)));
    skyCol = mix(skyCol, SKY_UNIFORMS.horizonColor.mul(1.04), clamp(horizonBand, 0.0, 0.42));

    // 2. High-altitude wispy cirrus streaks (7.5 km shell) — visible sky only for crisp IBL
    const aboveMask = smoothstep(0.015, 0.085, dir.y);
    if (!isEnv) {
      const tCi = rayAltDist(dir.y, 7.5);
      const ciPos = dir.xz.mul(tCi).add(vec2(time.mul(0.08), time.mul(-0.03)));
      const ciWarp = texture(atlas, ciPos.mul(0.016)).r.sub(0.5).mul(2.2);
      const ciUV = vec2(ciPos.x.mul(0.025).add(ciPos.y.mul(0.014)), ciPos.y.mul(0.072).sub(ciPos.x.mul(0.030)).add(ciWarp.mul(0.08)));
      const ciRaw = texture(atlas, ciUV).a;
      const ciPatch = smoothstep(0.42, 0.80, texture(atlas, ciPos.mul(0.013).add(vec2(0.31, 0.77))).b);
      const ciAlpha = smoothstep(0.54, 0.84, ciRaw).mul(ciPatch).mul(aboveMask).mul(exp(tCi.mul(-0.008))).mul(0.22);
      const ciScatter = SKY_UNIFORMS.sunColor.mul(hgPhase(muPos, 0.65).mul(1.8).add(0.95)).add(SKY_UNIFORMS.midSkyColor.mul(0.30));
      skyCol = mix(skyCol, ciScatter.mul(SKY_UNIFORMS.dayFactor.mul(0.85).add(0.15)), clamp(ciAlpha, 0.0, 0.30));
    }

    // 3. True 3D Volumetric Raymarched Mediterranean Cumulus Slab (1.55 km .. 3.45 km)
    // Marching through a 1.9 km vertical slab gives tall puffy cauliflower domes with bright sunlit tops & cool shaded bases!
    const cloudBase = 1.55;
    const cloudTop = 3.45;
    const cloudThick = cloudTop - cloudBase;
    const tIn = rayAltDist(dir.y, cloudBase);
    const tOut = min(rayAltDist(dir.y, cloudTop), float(34.0));
    const marchLen = max(tOut.sub(tIn), float(0.0));
    const stepsCount = isEnv ? 3 : 7;
    const dt = marchLen.div(float(stepsCount));

    const ambTop = mix(SKY_UNIFORMS.midSkyColor, SKY_UNIFORMS.horizonColor, 0.30).mul(0.82);
    // Cool Aegean blue-slate shaded cloud base (matching media/shot2.jpg)
    const ambBase = mix(SKY_UNIFORMS.zenithColor, SKY_UNIFORMS.horizonColor, 0.42).mul(0.44).add(SKY_UNIFORMS.groundColor.mul(0.12));
    const silverPhase = hgPhase(muPos, 0.74).mul(0.75);
    const powderFactor = float(0.32).mul(clamp(float(0.5).sub(mu.mul(0.5)), 0.0, 1.0));
    const sigmaBase = float(isEnv ? 0.45 : 1.55);

    const accLight = vec3(0.0).toVar();
    const transmittance = float(1.0).toVar();
    const cloudHorizMask = smoothstep(0.04, 0.14, dir.y);

    Loop({ start: int(0), end: int(stepsCount), type: 'int', condition: '<' }, ({ i }) => {
      const tStep = tIn.add(dt.mul(float(i).add(0.5)));
      const p = dir.mul(tStep);
      // Curved-Earth altitude at sample point
      const altKm = p.y.add(tStep.mul(tStep).div(float(2.0 * RE)));
      const hf = clamp(altKm.sub(float(cloudBase)).div(float(cloudThick)), 0.0, 1.0);
      const distFade = exp(tStep.mul(-0.022)).mul(cloudHorizMask);
      const d = sampleCumulusDensity(p.xz, hf).mul(distFade);

      // Single smart sun-march tap toward sunDir + vertical height self-occlusion (4x faster, crisp lit tops vs cool bases)
      const l1 = p.add(sunDir.mul(0.88));
      const hf1 = clamp(l1.y.add(tStep.mul(tStep).div(float(2.0 * RE))).sub(float(cloudBase)).div(float(cloudThick)), 0.0, 1.0);
      const od = sampleCumulusDensity(l1.xz, hf1).mul(1.45).add(float(1.0).sub(hf).mul(d).mul(0.75));

      // Multi-octave Beer-Lambert scattering (keeps sunlit cauliflower crests luminous ivory-white)
      const directTrans = exp(od.mul(-2.6)).mul(0.68).add(exp(od.mul(-0.62)).mul(0.32));
      const powder = mix(float(1.0), float(1.0).sub(exp(od.mul(-3.2))), powderFactor);
      const silver = silverPhase.mul(exp(od.mul(-1.0))).mul(float(1.0).sub(smoothstep(0.18, 0.72, d)));

      const sunTerm = SKY_UNIFORMS.sunColor.mul(directTrans.mul(powder).mul(2.15).add(silver)).mul(SKY_UNIFORMS.dayFactor);
      const ambTerm = mix(ambBase, ambTop, hf.mul(0.85).add(0.10));
      const stepCol = sunTerm.add(ambTerm);

      const stepT = exp(d.mul(sigmaBase).mul(dt).negate());
      accLight.addAssign(transmittance.mul(stepCol).mul(float(1.0).sub(stepT)));
      transmittance.mulAssign(stepT);
    });

    // Gentle aerial perspective veil over far horizon clouds so they melt into coastal Aegean mist
    const cloudOpacity = clamp(float(1.0).sub(transmittance), 0.0, 0.96).mul(aboveMask);
    const aerialT = clamp(float(1.0).sub(exp(tIn.mul(-0.012))), 0.0, 0.45);
    const finalCloudLight = mix(accLight, SKY_UNIFORMS.horizonColor.mul(1.04).mul(cloudOpacity), aerialT);
    skyCol = skyCol.mul(float(1.0).sub(cloudOpacity)).add(finalCloudLight);

    // 4. Below-horizon Attic limestone & Aegean earth bounce (softly blended at horizon)
    const belowMask = smoothstep(-0.01, -0.16, dir.y);
    skyCol = mix(skyCol, SKY_UNIFORMS.groundColor, belowMask);

    // 5. IBL environment calibration: keep shadows sculptural, cool blue-grey + warm ground bounce, never overblown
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
