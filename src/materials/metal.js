// WebGPU + TSL Classical Attic Metal Materials (Gilded Bronze, Corinthian Bronze, Patinated Bronze).
// Keeps full API compatibility with src/arch/build.js (`goldMaterial`, `bronzeMaterial`, `patinaBronzeMaterial`).
import * as THREE from 'three/webgpu';
import { color, float, positionWorld, mix, clamp, mx_noise_float } from 'three/tsl';

const _cache = new Map();

function makeMetal(key, { baseHex, darkHex, roughness, metalness, wear = 0.25 }) {
  if (_cache.has(key)) return _cache.get(key);
  const mat = new THREE.MeshStandardNodeMaterial({ roughness, metalness });
  mat.name = `metal:${key}`;
  const n = mx_noise_float(positionWorld.mul(1.8)).mul(0.5).add(0.5);
  mat.colorNode = mix(color(darkHex), color(baseHex), clamp(float(1.0 - wear).add(n.mul(wear)), 0.0, 1.0));
  mat.roughnessNode = clamp(float(roughness).add(n.sub(0.5).mul(0.16)), 0.12, 0.88);
  _cache.set(key, mat);
  return mat;
}

export function goldMaterial(o = {}) {
  const hex = o.color?.getHex?.() ?? 0xe8bd5b;
  const dark = o.dark?.getHex?.() ?? 0x9c7426;
  return makeMetal(`gold:${hex}:${o.roughness ?? 0.24}`, {
    baseHex: hex,
    darkHex: dark,
    roughness: o.roughness ?? 0.24,
    metalness: 0.94,
    wear: o.wear ?? 0.22,
  });
}

export function bronzeMaterial(o = {}) {
  const hex = o.color?.getHex?.() ?? 0x9f723b;
  const dark = o.dark?.getHex?.() ?? 0x4b3216;
  return makeMetal(`bronze:${hex}:${o.roughness ?? 0.36}`, {
    baseHex: hex,
    darkHex: dark,
    roughness: o.roughness ?? 0.36,
    metalness: 0.88,
    wear: o.wear ?? 0.32,
  });
}

export function patinaBronzeMaterial(o = {}) {
  const hex = o.color?.getHex?.() ?? 0x4d7766;
  const dark = o.dark?.getHex?.() ?? 0x3b3528;
  return makeMetal(`patina:${hex}:${o.roughness ?? 0.56}`, {
    baseHex: hex,
    darkHex: dark,
    roughness: o.roughness ?? 0.56,
    metalness: 0.58,
    wear: o.wear ?? 0.45,
  });
}
