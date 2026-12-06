// WebGPU + TSL Photographic 2K PBR Classical Attic Metal Materials (Gilded Gold, Burnished Bronze, Verdigris Patina).
// Keeps full API compatibility (`goldMaterial`, `bronzeMaterial`, `patinaBronzeMaterial`).
// Samples real 2K Poly Haven `metal_plate` normal/roughness/AO + diffuse micro-grain in world-space triplanar,
// layered with `aux` cavity tarnish, burnished edge gleam, and Aegean verdigris patina.
import * as THREE from 'three/webgpu';
import {
  Fn, color, vec3, vec4, float, attribute,
  positionWorld, normalWorld, normalView, cameraPosition, cameraViewMatrix,
  transformNormalByViewMatrix,
  mix, smoothstep, clamp, pow, max, dot, normalize, reflect,
  mx_fractal_noise_float,
} from 'three/tsl';
import { SKY_UNIFORMS } from '../core/webgpu_sky.js';
import { getPbrSet, sampleTriplanarPbr, perturbWorldNormal } from './pbr_textures.js';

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
  bump = 0.45,
  iblGain = 0.32,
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
    : normalize(normalWorld);
  const aux = readSafeAux();
  const cav = clamp(aux.x, 0.0, 1.0);
  const edge = clamp(aux.y, 0.0, 1.0);
  const upMask = clamp(nW.y, 0.0, 1.0);

  const dist = cameraPosition.sub(wp).length();
  const fHi = float(1.0).sub(smoothstep(float(18.0), float(150.0), dist));

  // Real 2K Poly Haven photographic metal micro-grain, scratches & hammered normal map
  const metalPbr = getPbrSet('metal_plate');
  const tri = sampleTriplanarPbr(metalPbr, wp, nW, 0.95, bump);
  const nPat = mx_fractal_noise_float(wp.mul(1.8).add(vec3(4.1, 1.7, 2.9)), 3, 2.0, 0.5).mul(0.5).add(0.5);

  const baseCol = color(baseHex);
  const darkCol = color(darkHex);
  const patCol = color(patinaHex);

  const nPertW = perturbWorldNormal(nW, tri.normalDelta.mul(fHi), 0.62);
  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);

  // Normalize photographic metal diffuse luminance (~0.032 linear mean) for crisp hammered/scratched modulation
  const metalLum = tri.diff.r.mul(0.30).add(tri.diff.g.mul(0.59)).add(tri.diff.b.mul(0.11));
  const microVar = clamp(metalLum.div(float(0.032)), 0.72, 1.28);

  // Tarnish in crevices & hollows, bright burnished highlights on exposed edges
  const tarnishMask = clamp(
    cav.mul(0.82).add(smoothstep(0.52, 0.84, nPat).mul(wear * 0.56)),
    0.0,
    1.0
  );
  // Verdigris copper-carbonate oxidation blooms in crevices & rain-exposed upper hollows
  const patinaMask = patina > 0.001
    ? clamp(smoothstep(0.44, 0.74, nPat.add(cav.mul(0.45)).add(upMask.mul(0.18))).mul(patina), 0.0, 0.90)
    : float(0.0);

  let col = baseCol.mul(mix(float(1.0), microVar, float(0.65)));
  col = mix(col, darkCol, tarnishMask);
  col = mix(col, baseCol.mul(1.18), edge.mul(0.55));
  col = mix(col, patCol, patinaMask);

  const finalRough = clamp(
    mix(float(roughness), tri.rough, float(0.45))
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

  // Subtle solar specular glint boost complementing the scene's Sky PMREM environment map
  const viewDir = normalize(cameraPosition.sub(wp));
  const refl = reflect(viewDir.negate(), nPertW);
  const ndotv = clamp(dot(nPertW, viewDir), 0.0, 1.0);
  const fresnel = pow(float(1.0).sub(ndotv), float(4.0));
  const sunAlign = max(dot(refl, SKY_UNIFORMS.sunDir), float(0.0));
  const shininess = mix(float(120.0), float(18.0), finalRough);
  const sunGlint = pow(sunAlign, shininess).mul(float(1.35).sub(finalRough.mul(0.90)));

  const cavityOcc = clamp(float(1.0).sub(cav.mul(0.62)).mul(mix(float(0.62), float(1.0), tri.ao)), 0.28, 1.0);
  const iblSpec = col.mul(SKY_UNIFORMS.sunColor.mul(sunGlint)).mul(finalMetal).mul(float(0.55).add(fresnel.mul(0.45))).mul(cavityOcc);

  mat.colorNode = col;
  mat.roughnessNode = finalRough;
  mat.metalnessNode = finalMetal;
  mat.aoNode = cavityOcc;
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
    bump: 0.34,
    iblGain: 0.36,
    side: o.side ?? THREE.FrontSide,
    vertexColors: !!o.vertexColors,
  });
}

/** Burnished & lightly aged Classical Corinthian bronze (statues, shields, braziers, doors). */
export function bronzeMaterial(o = {}) {
  const hex = toHex(o.color, 0xb88642);
  const dark = toHex(o.dark, 0x322210);
  const rough = o.roughness ?? 0.29;
  const wear = o.wear ?? 0.36;
  const patina = o.patina ?? 0.12;
  return makeMetal(`bronze:${hex}:${dark}:${rough}:${wear}:${patina}:${o.side ?? 0}`, {
    baseHex: hex,
    darkHex: dark,
    roughness: rough,
    metalness: 0.90,
    wear,
    patina,
    bump: 0.44,
    iblGain: 0.42,
    side: o.side ?? THREE.FrontSide,
    vertexColors: !!o.vertexColors,
  });
}

/** Weathered outdoor bronze with authentic Aegean verdigris patina (Athena Promachos, monuments). */
export function patinaBronzeMaterial(o = {}) {
  const hex = toHex(o.color, 0x8b6738);
  const dark = toHex(o.dark, 0x261d11);
  const patHex = toHex(o.patinaColor, 0x3b6c58);
  const rough = o.roughness ?? 0.34;
  const wear = o.wear ?? 0.48;
  const patina = o.patina ?? 0.44;
  return makeMetal(`patina:${hex}:${dark}:${patHex}:${rough}:${wear}:${patina}:${o.side ?? 0}`, {
    baseHex: hex,
    darkHex: dark,
    patinaHex: patHex,
    roughness: rough,
    metalness: 0.88,
    wear,
    patina,
    bump: 0.46,
    iblGain: 0.38,
    side: o.side ?? THREE.FrontSide,
    vertexColors: !!o.vertexColors,
  });
}
