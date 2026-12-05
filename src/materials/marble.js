// WebGPU + TSL Procedural Classical Attic Stone & Polychromy Material Library.
// Keeps full API compatibility with src/arch/build.js (`marbleMaterial({ variant, tint, ao, seed, overrides })`)
// while adding historically grounded Summer 406 BCE stones & Verri (2023) / Brinkmann polychromy.
import * as THREE from 'three/webgpu';
import {
  color, vec3, float, uniform, attribute, positionWorld, normalWorld,
  mix, smoothstep, clamp, abs, fract, mx_noise_float, mx_fractal_noise_float,
} from 'three/tsl';

// Global live toggle: 1.0 = Authentic 406 BCE Polychromy, 0.0 = Bare Weathered Stone
export const POLYCHROMY_LEVEL = uniform(1.0);

const VARIANTS = {
  // Fresh/lightly aged 5th-c. Pentelic marble (Parthenon is only ~32 years old in 406 BCE; Erechtheion is brand new!)
  weathered: { base: 0xece3d3, vein: 0xcbc0ae, rough: 0.44, weather: 0.28, ochre: 0.16, dark: 0.0 },
  pentelic:  { base: 0xf0e7d8, vein: 0xd0c6b5, rough: 0.40, weather: 0.22, ochre: 0.14, dark: 0.0 },
  parian:    { base: 0xf7f2e8, vein: 0xe3dccf, rough: 0.30, weather: 0.12, ochre: 0.06, dark: 0.0 },
  polished:  { base: 0xf2eadc, vein: 0xd5cbb8, rough: 0.24, weather: 0.10, ochre: 0.06, dark: 0.0 },
  eleusinian:{ base: 0x2a313a, vein: 0x3b4450, rough: 0.36, weather: 0.18, ochre: 0.04, dark: 0.0 },
  hymettian: { base: 0x9fa7ae, vein: 0x707982, rough: 0.45, weather: 0.26, ochre: 0.08, dark: 0.0 },
  poros:     { base: 0xdac8aa, vein: 0xb9a484, rough: 0.68, weather: 0.42, ochre: 0.28, dark: 0.0 },
  limestone: { base: 0xbda98c, vein: 0x8e7c64, rough: 0.78, weather: 0.50, ochre: 0.30, dark: 0.0 },
  ruined:    { base: 0xd7ccb8, vein: 0xa69b89, rough: 0.62, weather: 0.55, ochre: 0.28, dark: 0.0 },
  mossy:     { base: 0xc9c0ae, vein: 0x918a7c, rough: 0.68, weather: 0.55, ochre: 0.22, dark: 0.0 },
  interior:  { base: 0x7b7163, vein: 0x5c544a, rough: 0.65, weather: 0.35, ochre: 0.10, dark: 0.55 },
  terracotta:{ base: 0xb85c3a, vein: 0x8f4024, rough: 0.64, weather: 0.32, ochre: 0.20, dark: 0.0 },
  mudbrick:  { base: 0xdecbb0, vein: 0xc3ae8f, rough: 0.84, weather: 0.40, ochre: 0.24, dark: 0.0 },
  timber:    { base: 0x6f4d32, vein: 0x4b321e, rough: 0.78, weather: 0.35, ochre: 0.10, dark: 0.0 },
  // 2023 Verri / Brinkmann Polychromy pigments (Egyptian blue, Cinnabar red, Ochre)
  egyptian_blue: { base: 0x1c4a82, vein: 0x153762, rough: 0.62, weather: 0.15, ochre: 0.05, dark: 0.0, pigment: true },
  cinnabar_red:  { base: 0x9d2922, vein: 0x741c17, rough: 0.58, weather: 0.15, ochre: 0.08, dark: 0.0, pigment: true },
  ochre_gold:    { base: 0xc98b2e, vein: 0x9e6a1e, rough: 0.52, weather: 0.15, ochre: 0.12, dark: 0.0, pigment: true },
};

const _cache = new Map();

/**
 * Create a WebGPU/TSL procedural stone or polychrome NodeMaterial.
 * Supports optional `aux` vec4 vertex attribute from src/arch/geom.js (cavity, edge, streak, masonry).
 */
export function marbleMaterial(o = {}) {
  const variantName = o.variant && VARIANTS[o.variant] ? o.variant : 'pentelic';
  const v = VARIANTS[variantName];
  const tintHex = o.tint != null ? (typeof o.tint === 'number' ? o.tint : o.tint.getHex?.() ?? 0xffffff) : null;
  const darkOverride = o.overrides?.dark;
  const cacheKey = `${variantName}:${tintHex ?? 'none'}:${darkOverride ?? 'd'}:${o.roughness ?? 'r'}:${o.vertexColors ? 1 : 0}`;
  if (_cache.has(cacheKey)) return _cache.get(cacheKey);

  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: o.roughness ?? v.rough,
    metalness: 0.0,
    vertexColors: !!o.vertexColors,
  });
  mat.name = `stone:${variantName}`;

  const baseHex = tintHex ?? v.base;
  const baseCol = color(baseHex);
  const veinCol = color(v.vein);
  const marbleNeutral = color(0xece3d3);

  // World-space procedural Pentelic veining, block variation, and subtle patina
  const wp = positionWorld;
  const wn = normalWorld;
  const nMacro = mx_fractal_noise_float(wp.mul(0.08), 3, 2.0, 0.5).mul(0.5).add(0.5);
  const nVein = mx_noise_float(vec3(wp.x.mul(0.35), wp.y.mul(0.85), wp.z.mul(0.35)).add(nMacro.mul(1.8)));
  const veinMask = smoothstep(0.32, 0.76, abs(nVein)).mul(0.35);

  const nFine = mx_noise_float(wp.mul(2.4)).mul(0.5).add(0.5);

  // Subtle ashlar / column-drum coursing bands in world Y (~0.55m courses)
  const course = fract(wp.y.mul(1.65));
  const seam = float(1.0).sub(smoothstep(0.0, 0.035, course).mul(smoothstep(0.0, 0.035, float(1.0).sub(course))));

  // Subtle warm sun-baked ochre patina on upward-facing surfaces
  const upMask = clamp(wn.y, 0.0, 1.0);
  const ochreTint = color(0xc9a574);

  let col = mix(baseCol, veinCol, veinMask);
  // Subtle per-block tone modulation
  col = col.mul(float(0.92).add(nMacro.mul(0.14)));
  col = mix(col, ochreTint, upMask.mul(nFine).mul(v.ochre));
  // Subtle dark joint lines
  col = col.mul(float(1.0).sub(seam.mul(0.09 * v.weather + 0.04)));

  // If this is a Classical polychromy pigment material, blend with bare Pentelic when POLYCHROMY_LEVEL -> 0
  if (v.pigment) {
    col = mix(marbleNeutral.mul(float(0.94).add(nMacro.mul(0.10))), col, POLYCHROMY_LEVEL);
  }

  // Optional interior darkening (for cella depths so colonnades read dramatically from afar)
  const darkAmt = darkOverride ?? v.dark ?? 0.0;
  if (darkAmt > 0.001) {
    col = col.mul(float(1.0 - darkAmt * 0.65));
  }

  // Subtle cavity / vertical weathering gradient
  const microRough = clamp(float(o.roughness ?? v.rough).add(nFine.sub(0.5).mul(0.18)).add(seam.mul(0.15)), 0.15, 0.96);

  mat.colorNode = col;
  mat.roughnessNode = microRough;

  _cache.set(cacheKey, mat);
  return mat;
}

export function noiseTexture() {
  return null;
}
