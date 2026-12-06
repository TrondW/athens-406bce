// WebGPU + TSL Photographic 2K PBR Classical Attic Metal Materials (Gilded Gold, Burnished Bronze, Verdigris Patina).
// Keeps full API compatibility (`goldMaterial`, `bronzeMaterial`, `patinaBronzeMaterial`).
// Samples real 2K Poly Haven `metal_plate` normal/roughness/AO + diffuse micro-grain in world-space triplanar,
// layered with `aux` cavity tarnish, burnished edge gleam, and Aegean verdigris patina.
import * as THREE from 'three/webgpu';
import {
  Fn, color, vec2, vec3, vec4, float, attribute,
  positionWorld, normalWorld, normalView, cameraPosition, cameraViewMatrix,
  transformNormalByViewMatrix,
  mix, smoothstep, clamp, pow, max, min, abs, dot, cross, normalize, reflect, select, dFdx, dFdy,
  mx_noise_float,
} from 'three/tsl';
import { SKY_UNIFORMS } from '../core/webgpu_sky.js';
import { getPbrSet, sampleTriplanarPbr, voronoiPatchNoise, perturbWorldNormal } from './pbr_textures.js';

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
  const nPat = mx_noise_float(wp.mul(1.8).add(vec3(4.1, 1.7, 2.9))).mul(0.5).add(0.5);
  // Subtle hand-hammered classical bronze/gold micro-facet dimples via Voronoi cells
  const hammerVor = voronoiPatchNoise(vec2(wp.x.add(wp.z.mul(0.73)), wp.y.mul(1.12).add(wp.z.mul(0.41))).mul(11.5), 0.92);
  const hammerDimple = hammerVor.f1.sub(0.38).mul(0.18).mul(float(bump));
  const hammerDelta = vec3(
    hammerVor.cellId.sub(0.5).mul(hammerDimple),
    hammerVor.cellHash2.sub(0.5).mul(hammerDimple),
    hammerVor.cellId.sub(hammerVor.cellHash2).mul(hammerDimple)
  );

  const baseCol = color(baseHex);
  const darkCol = color(darkHex);
  const patCol = color(patinaHex);

  const nPertW = perturbWorldNormal(nW, tri.normalDelta.add(hammerDelta).mul(fHi), 0.68);
  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);

  // Normalize photographic metal diffuse luminance (~0.032 linear mean) for crisp hammered/scratched modulation
  const metalLum = tri.diff.r.mul(0.30).add(tri.diff.g.mul(0.59)).add(tri.diff.b.mul(0.11));
  const microVar = clamp(metalLum.div(float(0.032)), 0.70, 1.32);

  // Tarnish in crevices & hollows, warm brushed-gold burnished highlights on raised drapery folds & edges
  const curvRaised = smoothstep(float(0.05), float(0.38), dFdx(nW).length().add(dFdy(nW).length())).mul(fHi);
  const raisedEdge = clamp(max(edge, curvRaised), 0.0, 1.0);
  const tarnishMask = clamp(
    cav.mul(0.84).add(smoothstep(0.48, 0.82, nPat).mul(wear * 0.62)).mul(float(1.0).sub(raisedEdge.mul(0.55))),
    0.0,
    1.0
  );
  // Dark olive-verdigris copper-carbonate oxidation blooms in deep crevices, recessed folds & rain-exposed ledges (ac_landmarks_01.jpg)
  const vorPat = voronoiPatchNoise(vec2(wp.x.add(wp.z), wp.y).mul(2.4), 0.90);
  const creviceVerdigris = clamp(
    smoothstep(0.36, 0.72, nPat.mul(0.50).add(vorPat.cellId.mul(0.50)).add(cav.mul(0.58)).add(upMask.mul(0.16)))
      .mul(float(1.0).sub(raisedEdge.mul(0.65)))
      .mul(patina > 0.001 ? float(patina) : float(0.0)),
    0.0,
    0.92
  );

  let col = baseCol.mul(mix(float(1.0), microVar, float(0.68)));
  col = col.mul(float(0.95).add(hammerVor.cellId.mul(0.10)));
  col = mix(col, darkCol, tarnishMask);
  // Warm brushed-gold specular sheen on raised drapery ridges & hammered rims
  const brushedGold = baseCol.mul(vec3(1.28, 1.18, 0.92)).add(vec3(0.06, 0.045, 0.015));
  col = mix(col, brushedGold, raisedEdge.mul(0.66));
  // Rich dark olive-verdigris patina in crevices
  const olivePatina = mix(color(0x3a4a33), patCol, vorPat.cellHash2.mul(0.55));
  col = mix(col, olivePatina, creviceVerdigris);

  const finalRough = clamp(
    mix(float(roughness), tri.rough, float(0.46))
      .add(tarnishMask.mul(0.28))
      .add(creviceVerdigris.mul(0.46))
      .sub(raisedEdge.mul(0.13)),
    0.10,
    0.94
  );
  const finalMetal = clamp(
    float(metalness).sub(creviceVerdigris.mul(0.78)).sub(cav.mul(0.26)).add(raisedEdge.mul(0.08)),
    0.08,
    0.96
  );

  // Rich hammered + anisotropic metallic specular glint complementing the scene's Sky PMREM environment map
  const viewDir = normalize(cameraPosition.sub(wp));
  const halfVec = normalize(SKY_UNIFORMS.sunDir.add(viewDir));
  const refl = reflect(viewDir.negate(), nPertW);
  const ndotv = clamp(dot(nPertW, viewDir), 0.0, 1.0);
  const fresnel = pow(float(1.0).sub(ndotv), float(4.0));
  const sunAlign = max(dot(refl, SKY_UNIFORMS.sunDir), float(0.0));
  const shininess = mix(float(135.0), float(18.0), finalRough);
  const sunGlint = pow(sunAlign, shininess).mul(float(1.40).sub(finalRough.mul(0.90)));

  // Anisotropic brushed/hammered highlight stretched along circumferential tangent
  const refUp = select(abs(nPertW.y).lessThan(float(0.96)), vec3(0.0, 1.0, 0.0), vec3(1.0, 0.0, 0.0));
  const tanW = normalize(cross(refUp, nPertW));
  const tDotH = dot(tanW, halfVec);
  const anisoLobe = pow(clamp(float(1.0).sub(tDotH.mul(tDotH)), 0.0, 1.0), mix(float(28.0), float(6.0), finalRough))
    .mul(max(dot(nPertW, SKY_UNIFORMS.sunDir), float(0.0)))
    .mul(float(0.42).mul(float(1.0).sub(finalRough)));

  const cavityOcc = clamp(float(1.0).sub(cav.mul(0.62)).mul(mix(float(0.62), float(1.0), tri.ao)), 0.28, 1.0);
  const iblSpec = col.mul(SKY_UNIFORMS.sunColor.mul(sunGlint.add(anisoLobe)))
    .mul(finalMetal)
    .mul(float(0.55).add(fresnel.mul(0.45)))
    .mul(cavityOcc);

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
    bump: 0.46,
    iblGain: 0.38,
    side: o.side ?? THREE.FrontSide,
    vertexColors: !!o.vertexColors,
  });
}

/** Burnished & aged Classical Corinthian bronze (statues, shields, braziers, doors — ac_landmarks_01.jpg). */
export function bronzeMaterial(o = {}) {
  const hex = toHex(o.color, 0xc29950);
  const dark = toHex(o.dark, 0x352815);
  const patHex = toHex(o.patinaColor, 0x3f5742);
  const rough = o.roughness ?? 0.28;
  const wear = o.wear ?? 0.38;
  const patina = o.patina ?? 0.28;
  return makeMetal(`bronze:${hex}:${dark}:${patHex}:${rough}:${wear}:${patina}:${o.side ?? 0}`, {
    baseHex: hex,
    darkHex: dark,
    patinaHex: patHex,
    roughness: rough,
    metalness: 0.90,
    wear,
    patina,
    bump: 0.56,
    iblGain: 0.46,
    side: o.side ?? THREE.FrontSide,
    vertexColors: !!o.vertexColors,
  });
}

/** Weathered outdoor bronze with authentic olive-verdigris patina (Athena Promachos, monuments). */
export function patinaBronzeMaterial(o = {}) {
  const hex = toHex(o.color, 0xa28046);
  const dark = toHex(o.dark, 0x2b2315);
  const patHex = toHex(o.patinaColor, 0x3e5b47);
  const rough = o.roughness ?? 0.32;
  const wear = o.wear ?? 0.48;
  const patina = o.patina ?? 0.52;
  return makeMetal(`patina:${hex}:${dark}:${patHex}:${rough}:${wear}:${patina}:${o.side ?? 0}`, {
    baseHex: hex,
    darkHex: dark,
    patinaHex: patHex,
    roughness: rough,
    metalness: 0.88,
    wear,
    patina,
    bump: 0.58,
    iblGain: 0.40,
    side: o.side ?? THREE.FrontSide,
    vertexColors: !!o.vertexColors,
  });
}
