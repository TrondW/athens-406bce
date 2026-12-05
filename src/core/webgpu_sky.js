// WebGPU + TSL Mediterranean Attica Sky Dome, Drifting Cumulus Clouds & Solar Disk
// Tuned to vibrant Aegean cobalt-blue skies + warm golden Attic sunlight (driven by 406 BCE astronomy-engine).
import * as THREE from 'three/webgpu';
import {
  color, vec3, float, uniform, positionLocal, time,
  normalize, dot, max, clamp, abs, pow, smoothstep, mix, exp,
  mx_fractal_noise_float,
} from 'three/tsl';

export const SKY_UNIFORMS = {
  sunDir: uniform(new THREE.Vector3(0.7, 0.55, 0.45).normalize()),
  sunColor: uniform(new THREE.Color(1.0, 0.94, 0.80)),
  zenithColor: uniform(new THREE.Color(0.06, 0.28, 0.72)),
  horizonColor: uniform(new THREE.Color(0.58, 0.77, 0.94)),
  groundColor: uniform(new THREE.Color(0.42, 0.39, 0.33)),
  hazeStrength: uniform(0.32),
};

/** Compute vibrant Aegean Attic sun + sky palette from 406 BCE solar altitude (deg). */
export function updateSkyFromSolarAltitude(dirArr, altDeg) {
  SKY_UNIFORMS.sunDir.value.set(dirArr[0], dirArr[1], dirArr[2]).normalize();
  const dayT = THREE.MathUtils.smoothstep(altDeg, -2, 24);
  const goldenT = Math.exp(-Math.pow((altDeg - 9) / 12, 2));
  const nightT = 1.0 - THREE.MathUtils.smoothstep(altDeg, -10, 2);

  // Warm Mediterranean sun (rich golden honey at low angles, radiant warm white at midday)
  const sunCol = new THREE.Color().setRGB(
    1.0,
    THREE.MathUtils.lerp(0.56, 0.93, dayT),
    THREE.MathUtils.lerp(0.24, 0.78, dayT),
  );
  SKY_UNIFORMS.sunColor.value.copy(sunCol);

  // Deep luminous Aegean azure zenith
  SKY_UNIFORMS.zenithColor.value.setRGB(
    THREE.MathUtils.lerp(0.015, 0.065, dayT),
    THREE.MathUtils.lerp(0.03, 0.29, dayT),
    THREE.MathUtils.lerp(0.08, 0.76, dayT),
  );

  // Bright coastal azure horizon with warm golden-hour rim
  SKY_UNIFORMS.horizonColor.value.setRGB(
    THREE.MathUtils.lerp(0.04, 0.58, dayT) + goldenT * 0.34,
    THREE.MathUtils.lerp(0.06, 0.78, dayT) + goldenT * 0.14,
    THREE.MathUtils.lerp(0.11, 0.95, dayT) - goldenT * 0.18,
  );

  SKY_UNIFORMS.hazeStrength.value = 0.24 + goldenT * 0.24 + nightT * 0.08;

  return {
    sunColor: sunCol,
    sunIntensity: THREE.MathUtils.lerp(0.0, 5.2, THREE.MathUtils.smoothstep(altDeg, -1, 18)),
    hemiIntensity: THREE.MathUtils.lerp(0.20, 1.05, dayT),
    dayT,
    goldenT,
  };
}

/** Create an inverted WebGPU/TSL Aegean sky dome with soft drifting Mediterranean cumulus wisps. */
export function createAtticaSkyMesh() {
  const geo = new THREE.SphereGeometry(28000, 48, 32);
  const mat = new THREE.MeshBasicNodeMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });

  const dir = normalize(positionLocal);
  const elev = clamp(dir.y, -0.2, 1.0);
  const upT = pow(max(elev, float(0.0)), float(0.48));
  const skyGrad = mix(SKY_UNIFORMS.horizonColor, SKY_UNIFORMS.zenithColor, upT);

  // Mie forward scattering halo + crisp solar disk
  const mu = max(dot(dir, SKY_UNIFORMS.sunDir), float(0.0));
  const mie = pow(mu, float(8.0)).mul(0.26).add(pow(mu, float(84.0)).mul(0.85));
  const disk = smoothstep(0.99972, 0.99993, mu).mul(16.0);

  // Horizon atmospheric glow
  const horizonBand = exp(abs(dir.y).mul(-11.0)).mul(SKY_UNIFORMS.hazeStrength);
  let skyCol = skyGrad.add(SKY_UNIFORMS.sunColor.mul(mie.add(disk)));
  skyCol = mix(skyCol, SKY_UNIFORMS.horizonColor.mul(1.08), clamp(horizonBand, 0.0, 0.58));

  // Soft sunlit Mediterranean cumulus clouds projected onto high cloud dome
  const cloudPlane = dir.xz.div(max(dir.y, float(0.06)).add(0.14)).mul(1.35);
  const drift = time.mul(0.008);
  const c1 = mx_fractal_noise_float(vec3(cloudPlane.x.add(drift), cloudPlane.y.mul(1.1), float(1.7)), 4, 2.1, 0.52);
  const c2 = mx_fractal_noise_float(vec3(cloudPlane.x.mul(2.3).sub(drift.mul(0.7)), cloudPlane.y.mul(2.2), float(4.2)), 3, 2.0, 0.5);
  const cloudRaw = c1.mul(0.72).add(c2.mul(0.28));
  const cloudAlpha = smoothstep(0.12, 0.58, cloudRaw).mul(smoothstep(0.03, 0.22, dir.y)).mul(0.72);
  const cloudLit = mix(SKY_UNIFORMS.horizonColor.mul(0.96), color(0xfff9ee).mul(1.12), smoothstep(-0.2, 0.7, mu).mul(0.75).add(0.25));
  skyCol = mix(skyCol, cloudLit, clamp(cloudAlpha, 0.0, 0.75));

  // Below horizon subtle reflection color
  const belowMask = smoothstep(-0.02, -0.14, dir.y);
  skyCol = mix(skyCol, SKY_UNIFORMS.groundColor, belowMask);

  mat.colorNode = skyCol;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1000;
  mesh.name = 'attica-sky';
  return mesh;
}
