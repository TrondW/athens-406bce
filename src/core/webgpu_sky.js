// WebGPU + TSL Mediterranean Attica Sky Dome & Solar Disk (driven by 406 BCE astronomy-engine).
import * as THREE from 'three/webgpu';
import {
  color, vec3, float, uniform, positionLocal,
  normalize, dot, max, clamp, abs, pow, smoothstep, mix, exp,
} from 'three/tsl';

export const SKY_UNIFORMS = {
  sunDir: uniform(new THREE.Vector3(0.7, 0.55, 0.45).normalize()),
  sunColor: uniform(new THREE.Color(1.0, 0.93, 0.80)),
  zenithColor: uniform(new THREE.Color(0.11, 0.30, 0.68)),
  horizonColor: uniform(new THREE.Color(0.68, 0.79, 0.90)),
  groundColor: uniform(new THREE.Color(0.32, 0.36, 0.34)),
  hazeStrength: uniform(0.38),
};

/** Compute physically motivated Attic sun + sky palette from solar altitude (deg). */
export function updateSkyFromSolarAltitude(dirArr, altDeg) {
  SKY_UNIFORMS.sunDir.value.set(dirArr[0], dirArr[1], dirArr[2]).normalize();
  const dayT = THREE.MathUtils.smoothstep(altDeg, -2, 24);
  const goldenT = Math.exp(-Math.pow((altDeg - 6) / 10, 2));
  const nightT = 1.0 - THREE.MathUtils.smoothstep(altDeg, -10, 2);

  // Sun color: bright warm Mediterranean white at midday -> golden amber at low sun
  const sunCol = new THREE.Color().setRGB(
    THREE.MathUtils.lerp(1.0, 1.0, dayT),
    THREE.MathUtils.lerp(0.52, 0.94, dayT),
    THREE.MathUtils.lerp(0.24, 0.82, dayT),
  );
  SKY_UNIFORMS.sunColor.value.copy(sunCol);

  // Clear Attic cobalt-blue zenith -> twilight navy -> night indigo
  SKY_UNIFORMS.zenithColor.value.setRGB(
    THREE.MathUtils.lerp(0.015, 0.10, dayT),
    THREE.MathUtils.lerp(0.025, 0.31, dayT),
    THREE.MathUtils.lerp(0.06, 0.72, dayT),
  );

  // Warm Mediterranean coastal horizon with golden-hour glow
  SKY_UNIFORMS.horizonColor.value.setRGB(
    THREE.MathUtils.lerp(0.04, 0.66, dayT) + goldenT * 0.32,
    THREE.MathUtils.lerp(0.05, 0.78, dayT) + goldenT * 0.12,
    THREE.MathUtils.lerp(0.09, 0.90, dayT) - goldenT * 0.18,
  );

  SKY_UNIFORMS.hazeStrength.value = 0.28 + goldenT * 0.25 + nightT * 0.1;

  return {
    sunColor: sunCol,
    sunIntensity: THREE.MathUtils.lerp(0.0, 4.4, THREE.MathUtils.smoothstep(altDeg, -1, 18)),
    hemiIntensity: THREE.MathUtils.lerp(0.18, 0.95, dayT),
    dayT,
    goldenT,
  };
}

/** Create an inverted WebGPU/TSL sky dome mesh centered on the camera. */
export function createAtticaSkyMesh() {
  const geo = new THREE.SphereGeometry(28000, 48, 32);
  const mat = new THREE.MeshBasicNodeMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });

  const dir = normalize(positionLocal);
  const elev = clamp(dir.y, -0.2, 1.0);
  const upT = pow(max(elev, float(0.0)), float(0.55));
  const skyGrad = mix(SKY_UNIFORMS.horizonColor, SKY_UNIFORMS.zenithColor, upT);

  // Mie forward scattering halo + crisp solar disk
  const mu = max(dot(dir, SKY_UNIFORMS.sunDir), float(0.0));
  const mie = pow(mu, float(10.0)).mul(0.28).add(pow(mu, float(96.0)).mul(0.75));
  const disk = smoothstep(0.99972, 0.99993, mu).mul(14.0);

  // Horizon atmospheric band
  const horizonBand = exp(abs(dir.y).mul(-12.0)).mul(SKY_UNIFORMS.hazeStrength);
  let skyCol = skyGrad.add(SKY_UNIFORMS.sunColor.mul(mie.add(disk)));
  skyCol = mix(skyCol, SKY_UNIFORMS.horizonColor.mul(1.06), clamp(horizonBand, 0.0, 0.65));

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
