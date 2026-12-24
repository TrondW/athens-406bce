// WebGPU + TSL Photographic 2K PBR Classical Attic Metal Materials (Gilded Gold, Burnished Bronze, Verdigris Patina).
// Keeps full API compatibility (`goldMaterial`, `bronzeMaterial`, `patinaBronzeMaterial`).
// Samples real 2K Poly Haven `metal_plate` normal/roughness/AO + diffuse micro-grain in world-space triplanar,
// layered with `aux` cavity tarnish, burnished edge gleam, and Aegean verdigris patina.
import {declareFinish} from './finish.js';
import * as THREE from 'three/webgpu';
import {
  Fn, color, uniform, vec2, vec3, vec4, float, attribute,
  positionWorld, normalWorld, normalView, cameraPosition, cameraViewMatrix,
  transformNormalByViewMatrix,
  mix, smoothstep, clamp, pow, max, min, abs, dot, cross, normalize, reflect, select, sin, cos, dFdx, dFdy,
  mx_noise_float,
} from 'three/tsl';
import { SKY_UNIFORMS } from '../core/webgpu_sky.js';
import { getNodePbrSet, sampleDominantPlanarPbr, perturbWorldNormal } from './pbr_textures.js';

const _cache = new Map();

/** Safely read optional `aux` vec4 attribute (x=cavity, y=edge) without WebGPU warnings. */
const readSafeAux = Fn((_, builder) => {
  if (builder.hasGeometryAttribute('aux')) {
    return attribute('aux', 'vec4');
  }
  return vec4(0.0);
});

/** Safely read optional `color` vec3 vertex-color attribute without WebGPU warnings. */
const readSafeVertexColor = Fn((_, builder) => {
  if (builder.hasGeometryAttribute('color')) {
    return attribute('color', 'vec3');
  }
  return vec3(1.0);
});

function toHex(c, fallback) {
  if (c == null) return fallback;
  if (typeof c === 'number') return c;
  if (typeof c.getHex === 'function') return c.getHex();
  return new THREE.Color(c).getHex();
}

/** Blend bright caller chrome-yellow tints softly toward authentic dark patinated 406 BCE bronze. */
function antiqueHex(hex, targetHex, weight) {
  const c = new THREE.Color(hex);
  const t = new THREE.Color(targetHex);
  c.lerp(t, weight);
  return c.getHex();
}

/** Quantize 24-bit RGB hex to nearest 16/channel so near-identical bronze tints share one cached material instance. */
function quantizeHex(hex) {
  const r = Math.min(255, ((hex >> 16) & 255) + 8) & 0xf0;
  const g = Math.min(255, ((hex >> 8) & 255) + 8) & 0xf0;
  const b = Math.min(255, (hex & 255) + 8) & 0xf0;
  return (r << 16) | (g << 8) | b;
}

function makeMetal(key, finish, {
  baseHex,
  darkHex,
  edgeGiltHex = 0xc49844,
  patinaHex = 0x395140,
  roughness = 0.44,
  metalness = 0.76,
  wear = 0.46,
  patina = 0.48,
  bump = 0.56,
  iblGain = 0.16,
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
  declareFinish(mat, { ...finish, tinted: true });

  // Use uniforms for all per-variant scalar & color parameters so ALL 74 metal materials share ~2 compiled WebGPU/MSL pipelines!
  const baseCol = uniform(new THREE.Color(baseHex));
  const darkCol = uniform(new THREE.Color(darkHex));
  const giltEdgeCol = uniform(new THREE.Color(edgeGiltHex));
  const patCol = uniform(new THREE.Color(patinaHex));
  const uRough = uniform(roughness);
  const uMetal = uniform(metalness);
  const uWear = uniform(wear);
  const uPatina = uniform(patina);
  const uBump = uniform(bump);
  const uIblGain = uniform(iblGain);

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

  // Lean 3-fetch dominant-planar photographic metal micro-grain (constant normalStrength -> 100% shared WGSL!)
  const metalPbr = getNodePbrSet('metal_plate');
  const tri = sampleDominantPlanarPbr(metalPbr, wp, nW, 0.95, 0.58);
  const nPat = mx_noise_float(wp.mul(1.8).add(vec3(4.1, 1.7, 2.9))).mul(0.5).add(0.5);
  // Zero-loop fast hand-hammered classical bronze micro-facet modulation
  const hA = sin(wp.x.mul(14.3).add(wp.z.mul(10.7))).mul(cos(wp.y.mul(13.1).sub(wp.z.mul(9.2))));
  const hB = sin(wp.y.mul(16.7).add(wp.x.mul(11.4)).sub(wp.z.mul(12.8)));
  const hammerHash = hA.mul(0.30).add(hB.mul(0.20)).add(0.5);
  const hammerDelta = vec3(hA, hB, hA.sub(hB).mul(0.6)).mul(uBump.mul(0.08));

  const nPertW = perturbWorldNormal(nW, tri.normalDelta.add(hammerDelta).mul(fHi), 0.65);
  mat.normalNode = transformNormalByViewMatrix(nPertW, cameraViewMatrix);

  const metalLum = tri.diff.r.mul(0.30).add(tri.diff.g.mul(0.59)).add(tri.diff.b.mul(0.11));
  const microVar = clamp(metalLum.div(float(0.032)), 0.68, 1.32);

  // Authentic dark Corinthian bronze patina in body & crevices, subtle turquoise-green Aegean verdigris in rain-exposed
  // hollows & sheltered recesses, and warm sunlit burnished bronze-gold ONLY on raised drapery folds, shields & rims!
  const curvRaised = smoothstep(float(0.06), float(0.40), dFdx(nW).length().add(dFdy(nW).length())).mul(fHi);
  const raisedEdge = clamp(max(edge, curvRaised), 0.0, 1.0);
  const tarnishMask = clamp(
    cav.mul(0.88).add(smoothstep(0.32, 0.76, nPat).mul(uWear.mul(0.76))).mul(float(1.0).sub(raisedEdge.mul(0.68))),
    0.0,
    1.0
  );
  const patCloud = sin(wp.x.mul(2.3).add(wp.z.mul(2.1))).mul(cos(wp.y.mul(2.7).sub(wp.x.mul(1.8)))).mul(0.5).add(0.5);
  const rainExposed = clamp(upMask.mul(0.52).add(cav.mul(0.64)), 0.0, 1.0);
  const creviceVerdigris = clamp(
    smoothstep(0.28, 0.68, nPat.mul(0.50).add(patCloud.mul(0.40)).add(rainExposed.mul(0.52)))
      .mul(float(1.0).sub(raisedEdge.mul(0.80)))
      .mul(uPatina),
    0.0,
    0.88
  );
  const turquoisePocket = clamp(
    smoothstep(0.42, 0.78, cav.mul(0.65).add(upMask.mul(0.45)).add(patCloud.mul(0.35)))
      .mul(creviceVerdigris),
    0.0,
    0.72
  );

  let col = baseCol.mul(mix(float(1.0), microVar, float(0.74)));
  col = col.mul(float(0.90).add(hammerHash.mul(0.20)));
  col = mix(col, darkCol, tarnishMask);
  const olivePatina = mix(color(0x2d4234), patCol, patCloud.mul(0.62));
  const aegeanVerdigris = color(0x3f7a6c); // Authentic copper-carbonate turquoise-green rain crevice patina
  col = mix(col, olivePatina, creviceVerdigris);
  col = mix(col, aegeanVerdigris, turquoisePocket.mul(0.65));
  // Sunlit burnished Corinthian bronze-gilt sheen strictly on raised edges, helmet crests & drapery folds!
  col = mix(col, giltEdgeCol, raisedEdge.mul(0.72));
  if (vertexColors) {
    col = col.mul(readSafeVertexColor());
  }

  // Authentic museum-grade bronze roughness (0.32..0.58 on burnished edges/body, up to 0.94 in matte verdigris crevices)
  const finalRough = clamp(
    mix(uRough, tri.rough.mul(0.40).add(0.34), float(0.54))
      .add(tarnishMask.mul(0.20))
      .add(creviceVerdigris.mul(0.36))
      .add(turquoisePocket.mul(0.14))
      .sub(raisedEdge.mul(0.12)),
    0.32,
    0.94
  );
  const finalMetal = clamp(
    uMetal.sub(creviceVerdigris.mul(0.70)).sub(cav.mul(0.22)).add(raisedEdge.mul(0.12)),
    0.10,
    0.88
  );

  // Restrained hammered + anisotropic bronze glint (NEVER blinding plastic chrome!)
  const viewDir = normalize(cameraPosition.sub(wp));
  const halfVec = normalize(SKY_UNIFORMS.sunDir.add(viewDir));
  const refl = reflect(viewDir.negate(), nPertW);
  const ndotv = clamp(dot(nPertW, viewDir), 0.0, 1.0);
  const fresnel = pow(float(1.0).sub(ndotv), float(3.8));
  const sunAlign = max(dot(refl, SKY_UNIFORMS.sunDir), float(0.0));
  const shininess = mix(float(52.0), float(12.0), finalRough);
  const sunGlint = pow(sunAlign, shininess).mul(float(0.95).sub(finalRough.mul(0.68)));

  const refUp = select(abs(nPertW.y).lessThan(float(0.96)), vec3(0.0, 1.0, 0.0), vec3(1.0, 0.0, 0.0));
  const tanW = normalize(cross(refUp, nPertW));
  const tDotH = dot(tanW, halfVec);
  const anisoLobe = pow(clamp(float(1.0).sub(tDotH.mul(tDotH)), 0.0, 1.0), mix(float(18.0), float(5.0), finalRough))
    .mul(max(dot(nPertW, SKY_UNIFORMS.sunDir), float(0.0)))
    .mul(float(0.28).mul(float(1.0).sub(finalRough)));

  const cavityOcc = clamp(float(1.0).sub(cav.mul(0.58)).mul(mix(float(0.60), float(1.0), tri.ao)), 0.28, 1.0);
  const iblSpec = col.mul(SKY_UNIFORMS.sunColor.mul(sunGlint.add(anisoLobe)))
    .mul(finalMetal)
    .mul(float(0.45).add(fresnel.mul(0.55)))
    .mul(cavityOcc);
  // Subtle warm Mediterranean sunlit-ground bounce so dark patinated bronze keeps rich sculptural form in shadow
  const warmBronzeBounce = col.mul(vec3(1.22, 0.98, 0.68)).mul(0.082).mul(cavityOcc);

  mat.colorNode = col;
  mat.roughnessNode = finalRough;
  mat.metalnessNode = finalMetal;
  mat.aoNode = cavityOcc;
  mat.emissiveNode = iblSpec.mul(uIblGain).add(warmBronzeBounce);

  _cache.set(key, mat);
  return mat;
}

/** Antique hammered bronze-gilt (tripods, acroteria, gilded domes/accents — dark weathered bronze w/ gilt edges!). */
export function goldMaterial(o = {}) {
  const rawHex = toHex(o.color, 0x5c4724);
  const hex = quantizeHex(antiqueHex(rawHex, 0x564222, 0.68));
  const dark = quantizeHex(toHex(o.dark, 0x221a0e));
  const rough = Math.round(Math.max(o.roughness ?? 0.44, 0.40) * 8) / 8;
  const wear = Math.round((o.wear ?? 0.54) * 5) / 5;
  return makeMetal(`gold:${hex}:${dark}:${rough}:${wear}:${o.side ?? 0}:${o.vertexColors ? 1 : 0}`, { kind: 'gold' }, {
    baseHex: hex,
    darkHex: dark,
    edgeGiltHex: 0xb88f3e,
    patinaHex: 0x38503f,
    roughness: rough,
    metalness: 0.72,
    wear,
    patina: 0.42,
    bump: 0.54,
    iblGain: 0.11,
    side: o.side ?? THREE.FrontSide,
    vertexColors: !!o.vertexColors,
  });
}

/** Classical dark patinated Corinthian statuary bronze (Athena Promachos, Agora statues, tripods, doors). */
export function bronzeMaterial(o = {}) {
  const rawHex = toHex(o.color, 0x4f3f29);
  const hex = quantizeHex(antiqueHex(rawHex, 0x4a3b26, 0.62));
  const dark = quantizeHex(toHex(o.dark, 0x1a140c));
  const patHex = quantizeHex(toHex(o.patinaColor, 0x3a6456));
  const rough = Math.round(Math.max(o.roughness ?? 0.44, 0.37) * 8) / 8;
  const wear = Math.round((o.wear ?? 0.52) * 5) / 5;
  const patina = Math.round(Math.max(o.patina ?? 0.52, 0.40) * 5) / 5;
  return makeMetal(`bronze:${hex}:${dark}:${patHex}:${rough}:${wear}:${patina}:${o.side ?? 0}:${o.vertexColors ? 1 : 0}`, { kind: 'bronze' }, {
    baseHex: hex,
    darkHex: dark,
    edgeGiltHex: 0xc29542,
    patinaHex: patHex,
    roughness: rough,
    metalness: 0.78,
    wear,
    patina,
    bump: 0.62,
    iblGain: 0.18,
    side: o.side ?? THREE.FrontSide,
    vertexColors: !!o.vertexColors,
  });
}

/** Heavily weathered outdoor bronze with olive-verdigris patina & rubbed bronze-gilt edges. */
export function patinaBronzeMaterial(o = {}) {
  const rawHex = toHex(o.color, 0x3f3322);
  const hex = quantizeHex(antiqueHex(rawHex, 0x3c3020, 0.55));
  const dark = quantizeHex(toHex(o.dark, 0x15110a));
  const patHex = quantizeHex(toHex(o.patinaColor, 0x355342));
  const rough = Math.round(Math.max(o.roughness ?? 0.48, 0.40) * 8) / 8;
  const wear = Math.round((o.wear ?? 0.58) * 5) / 5;
  const patina = Math.round(Math.max(o.patina ?? 0.68, 0.54) * 5) / 5;
  return makeMetal(`patina:${hex}:${dark}:${patHex}:${rough}:${wear}:${patina}:${o.side ?? 0}:${o.vertexColors ? 1 : 0}`, { kind: 'bronze', color: 0x556051 }, {
    baseHex: hex,
    darkHex: dark,
    edgeGiltHex: 0x9c7838,
    patinaHex: patHex,
    roughness: rough,
    metalness: 0.72,
    wear,
    patina,
    bump: 0.60,
    iblGain: 0.13,
    side: o.side ?? THREE.FrontSide,
    vertexColors: !!o.vertexColors,
  });
}
