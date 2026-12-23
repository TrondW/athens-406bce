// Shared Classical temple/stoa flame & incense-smoke helper.
// Plugs directly into the city's existing animated volumetric fire shader:
//   src/materials/gl-brazier.js  -> intercepts material.name === 'sanctuary-brazier-flame'
//                                   with chart(g, 2, 72, 1, -0.052) (2 crossed vanes,
//                                   72 vertices/vane, uv.y=0 at base with uv.x=0 and 1).
// For oil-lamp wicks and hearth/oven smoke plumes, see also:
//   src/materials/gl-wick-fire.js    (OpenEmber 700-2200 K blackbody lamp wicks)
//   src/materials/gl-hearth-smoke.js (continuous rising smoke plumes)
// Never use static opaque MeshBasicMaterial ConeGeometry flames for new fires.
import * as THREE from 'three';

let _flameMat = null;
let _smokeMat = null;

function makeSoftFlameTex() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 64; c.height = 128;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const g = ctx.createRadialGradient(32, 92, 4, 32, 72, 44);
  g.addColorStop(0.00, 'rgba(255,244,185,1.0)');
  g.addColorStop(0.35, 'rgba(255,168,52,0.92)');
  g.addColorStop(0.75, 'rgba(232,78,18,0.45)');
  g.addColorStop(1.00, 'rgba(180,32,8,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeSmokeTex() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 64; c.height = 128;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const g = ctx.createRadialGradient(32, 74, 2, 32, 64, 52);
  g.addColorStop(0.00, 'rgba(218,210,196,0.28)');
  g.addColorStop(0.42, 'rgba(198,190,178,0.12)');
  g.addColorStop(0.78, 'rgba(180,172,162,0.03)');
  g.addColorStop(1.00, 'rgba(165,158,150,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * Returns the shared material whose name triggers src/materials/gl-brazier.js
 * animated volumetric flame shading in WebGL2 (and falls back to a soft radial
 * flame gradient texture in WebGPU/offline renders).
 */
export function getTempleFlameMaterial() {
  if (_flameMat) return _flameMat;
  _flameMat = new THREE.MeshBasicMaterial({
    name: 'sanctuary-brazier-flame',
    map: makeSoftFlameTex(),
    color: 0xffd28a,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  return _flameMat;
}

export function getTempleSmokeMaterial() {
  if (_smokeMat) return _smokeMat;
  _smokeMat = new THREE.MeshBasicMaterial({
    name: 'temple-incense-smoke',
    map: makeSmokeTex(),
    color: 0xdad2c4,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  return _smokeMat;
}

/**
 * Generates 2 crossed non-indexed vertical vanes (72 vertices/vane, 144 total)
 * matching chart(g, 2, 72, 1, -0.052) in src/materials/gl-brazier.js.
 * Returns an array of 2 BufferGeometries to push into flameGeos.
 */
export function makeTempleFlameVanes(width = 0.14, height = 0.24, x = 0, y = 0, z = 0) {
  const out = [];
  for (const ang of [0, Math.PI * 0.5]) {
    const p = new THREE.PlaneGeometry(width, height, 2, 6).toNonIndexed();
    p.translate(0, height * 0.5, 0);
    if (ang) p.rotateY(ang);
    p.translate(x, y, z);
    out.push(p);
  }
  return out;
}

/**
 * Generates 2 crossed subtle incense smoke vanes rising above a brazier or thymiaterion.
 */
export function makeTempleSmokeVanes(width = 0.34, height = 0.85, x = 0, y = 0, z = 0) {
  const out = [];
  for (const ang of [0.35, 0.35 + Math.PI * 0.5]) {
    const p = new THREE.PlaneGeometry(width, height, 1, 2).toNonIndexed();
    p.translate(0, height * 0.5, 0);
    p.rotateY(ang);
    p.translate(x, y, z);
    out.push(p);
  }
  return out;
}
