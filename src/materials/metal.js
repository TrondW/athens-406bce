// WebGPU + TSL Classical Attic Metal Materials (Gilded Gold, Burnished Bronze, Verdigris Patina Bronze).
// Keeps full API compatibility (`goldMaterial`, `bronzeMaterial`, `patinaBronzeMaterial`).
// Features world-space hammered/micro-scratched normalNode, safe `aux` cavity tarnish & edge gleam,
// and an analytical Mediterranean sky/sun/limestone environment reflection so metals gleam richly
// even when no scene.environment cubemap is bound.
import * as THREE from 'three/webgpu';
import {
  Fn, color, vec3, vec4, float, attribute,
  positionWorld, normalWorldGeometry, normalView, cameraPosition, cameraViewMatrix,
  transformNormalByViewMatrix,
  mix, smoothstep, clamp, pow, min, max, dot, normalize, reflect,
  mx_noise_float, mx_fractal_noise_float,
} from 'three/tsl';
import { SKY_UNIFORMS } from '../core/webgpu_sky.js';

const _cache = new Map();

/** Safely read optional `aux` vec4 attribute (x=cavity, y=edge) without WebGPU warnings. */
const readSafeAux = Fn((_, builder) => {
  if (builder.hasGeometryAttribute('aux')) {
    return attribute('aux', 'vec4');
  }
  return vec4(0.0);
});

function toHex(c, fallback) {
  if (c == null) return fallback;
  if (typeof c === 'number') return c;
  if (typeof c.getHex === 'function') return c.getHex();
  return new THREE.Color(c).getHex();
}

function makeMetal(key, {
  baseHex,
  darkHex,
  patinaHex = 0x3b725e,
  roughness = 0.32,
  metalness = 0.88,
  wear = 0.30,
  patina = 0.0,
  bump = 0.22,
  iblGain = 0.65,
  side = THREE.FrontSide,
  vertexColors = false,
}) {
  if (_cache.has(key)) return _cache.get(key);

  const mat = new THREE.MeshStandardNodeMaterial({
    roughness,
    metalness,
    side,
    vertexColors: !!vertexColors,
  });
  mat.name = `metal:${key}`;

  const wp = positionWorld;
  const nW = side === THREE.DoubleSide
    ? normalize(normalView.transformNormalByInverseViewMatrix(cameraViewMatrix))
    : normalWorldGeometry;
  const aux = readSafeAux();
  const cav = clamp(aux.x, 0.0, 1.0);
  const edge = clamp(aux.y, 0.0, 1.0);
  const upMask = clamp(nW.y, 0.0, 1.0);

  const dist = cameraPosition.sub(wp).length();
  const fHi = float(1.0).sub(smoothstep(float(14.0), float(130.0), dist));

  // Multi-scale hammered metal & fine scratch micro-variation
  const nHammer = mx_fractal_noise_float(wp.mul(3.4), 2, 2.1, 0.5).mul(0.5).add(0.5);
  const nScratch = mx_noise_float(vec3(wp.x.mul(22.0), wp.y.mul(7.0), wp.z.mul(22.0))).mul(0.5).add(0.5);
  const nPat = mx_fractal_noise_float(wp.mul(1.8).add(vec3(4.1, 1.7, 2.9)), 3, 2.0, 0.5).mul(0.5).add(0.5);

  const baseCol = color(baseHex);
  const darkCol = color(darkHex);
  const patCol = color(patinaHex);

  // World-space finite-difference hammered / micro-scratched normal perturbation
  const eps = float(0.018);
  const metalH = (p) => {
    const dimple = mx_noise_float(p.mul(11.0)).mul(0.017);
    const scratch = mx_noise_float(vec3(p.x.mul(26.0), p.y.mul(8.0), p.z.mul(26.0))).mul(0.009);
    return dimple.add(scratch);
  };
  const h0 = metalH(wp);
  const gradW = vec3(
    metalH(wp.add(vec3(eps, 0.0, 0.0))).sub(h0),
    metalH(wp.add(vec3(0.0, eps, 0.0))).sub(h0),
    metalH(wp.add(vec3(0.0, 0.0, eps))).sub(h0)
  ).div(eps).mul(float(bump)).mul(fHi);

  const gTan = gradW.sub(nW.mul(dot(gradW, nW)));
  const gLen = gTan.length();
  const gScale = min(gLen, float(0.56)).div(max(gLen, float(1e-5)));
  const nPertW = normalize(nW.sub(gTan.mul(gScale)));
  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);

  // Tarnish in crevices & hollows, bright burnished highlights on exposed edges
  const tarnishMask = clamp(
    cav.mul(0.82).add(smoothstep(0.54, 0.84, nPat).mul(wear * 0.56)),
    0.0,
    1.0
  );
  // Verdigris copper-carbonate oxidation blooms in crevices & rain-exposed upper hollows
  const patinaMask = patina > 0.001
    ? clamp(smoothstep(0.44, 0.74, nPat.add(cav.mul(0.45)).add(upMask.mul(0.18))).mul(patina), 0.0, 0.90)
    : float(0.0);

  let col = mix(baseCol.mul(0.84), baseCol.mul(1.08), nHammer.mul(0.65).add(nScratch.mul(0.35)));
  col = mix(col, darkCol, tarnishMask);
  col = mix(col, baseCol.mul(1.18), edge.mul(0.55));
  col = mix(col, patCol, patinaMask);

  const finalRough = clamp(
    float(roughness)
      .add(nScratch.sub(0.5).mul(0.14))
      .add(tarnishMask.mul(0.24))
      .add(patinaMask.mul(0.42))
      .sub(edge.mul(0.08)),
    0.10,
    0.92
  );
  const finalMetal = clamp(
    float(metalness).sub(patinaMask.mul(0.75)).sub(cav.mul(0.28)),
    0.08,
    0.96
  );

  // Analytical Mediterranean IBL reflection so gold acroteria, shields & bronze statues gleam
  // against the Aegean sky & warm sunlit limestone even without a dedicated envMap cubemap.
  const viewDir = normalize(cameraPosition.sub(wp));
  const refl = reflect(viewDir.negate(), nPertW);
  const ndotv = clamp(dot(nPertW, viewDir), 0.0, 1.0);
  const fresnel = pow(float(1.0).sub(ndotv), float(4.0));

  const skyUp = pow(clamp(refl.y, 0.0, 1.0), float(0.55));
  const envSky = mix(SKY_UNIFORMS.horizonColor, SKY_UNIFORMS.zenithColor, skyUp);
  const envGround = mix(color(0x755e42), color(0xc5a87a), clamp(refl.y.add(1.0), 0.0, 1.0));
  const horizBlend = smoothstep(finalRough.mul(-0.45).sub(0.06), finalRough.mul(0.45).add(0.08), refl.y);
  const envDome = mix(envGround, envSky, horizBlend);

  const sunAlign = max(dot(refl, SKY_UNIFORMS.sunDir), float(0.0));
  const shininess = mix(float(110.0), float(14.0), finalRough);
  const sunGlint = pow(sunAlign, shininess).mul(float(1.45).sub(finalRough.mul(0.95)));
  const envRadiance = envDome.mul(0.72).add(SKY_UNIFORMS.sunColor.mul(sunGlint));

  const cavityOcc = float(1.0).sub(cav.mul(0.60));
  const iblSpec = col.mul(envRadiance).mul(finalMetal).mul(float(0.54).add(fresnel.mul(0.46))).mul(cavityOcc);

  mat.colorNode = col;
  mat.roughnessNode = finalRough;
  mat.metalnessNode = finalMetal;
  mat.aoNode = clamp(cavityOcc, 0.30, 1.0);
  mat.emissiveNode = iblSpec.mul(float(iblGain));

  _cache.set(key, mat);
  return mat;
}

/** Gilded gold leaf & hammered gold (Parthenon acroteria, shields, Athena Promachos trim). */
export function goldMaterial(o = {}) {
  const hex = toHex(o.color, 0xe5b74f);
  const dark = toHex(o.dark, 0x805817);
  const rough = o.roughness ?? 0.23;
  const wear = o.wear ?? 0.24;
  return makeMetal(`gold:${hex}:${dark}:${rough}:${wear}:${o.side ?? 0}`, {
    baseHex: hex,
    darkHex: dark,
    roughness: rough,
    metalness: 0.90,
    wear,
    patina: 0.0,
    bump: 0.17,
    iblGain: 0.66,
    side: o.side ?? THREE.FrontSide,
    vertexColors: !!o.vertexColors,
  });
}

/** Burnished & lightly aged Classical Corinthian bronze (statues, shields, braziers, doors). */
export function bronzeMaterial(o = {}) {
  const hex = toHex(o.color, 0xb07d42);
  const dark = toHex(o.dark, 0x492f15);
  const rough = o.roughness ?? 0.32;
  const wear = o.wear ?? 0.34;
  const patina = o.patina ?? 0.08;
  return makeMetal(`bronze:${hex}:${dark}:${rough}:${wear}:${patina}:${o.side ?? 0}`, {
    baseHex: hex,
    darkHex: dark,
    roughness: rough,
    metalness: 0.85,
    wear,
    patina,
    bump: 0.24,
    iblGain: 0.68,
    side: o.side ?? THREE.FrontSide,
    vertexColors: !!o.vertexColors,
  });
}

/** Weathered outdoor bronze with authentic Aegean verdigris patina (Athena Promachos, monuments). */
export function patinaBronzeMaterial(o = {}) {
  const hex = toHex(o.color, 0x946a3b);
  const dark = toHex(o.dark, 0x3d2b18);
  const patHex = toHex(o.patinaColor, 0x457c67);
  const rough = o.roughness ?? 0.42;
  const wear = o.wear ?? 0.46;
  const patina = o.patina ?? 0.54;
  return makeMetal(`patina:${hex}:${dark}:${patHex}:${rough}:${wear}:${patina}:${o.side ?? 0}`, {
    baseHex: hex,
    darkHex: dark,
    patinaHex: patHex,
    roughness: rough,
    metalness: 0.78,
    wear,
    patina,
    bump: 0.26,
    iblGain: 0.62,
    side: o.side ?? THREE.FrontSide,
    vertexColors: !!o.vertexColors,
  });
}
