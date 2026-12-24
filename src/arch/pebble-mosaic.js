// Inlaid marble panels for temple floors, in two stones. Pebble floors, which
// once were drawn here as well, are now laid stone by stone: pebble-floor.js.
import {standable,HIGH} from '../world/ground.js';
import {declareFinish} from '../materials/finish.js';
import * as THREE from 'three';

const _inlayCache = new Map();

/**
 * Generates paired albedo + stone-joint bump CanvasTextures for Classical
 * 5th-c. BCE Eleusinian limestone & Pentelic marble geometric floor inlays
 * (inspired by Pheidias's dark-Eleusinian-and-white-marble floor before Zeus
 * at Olympia, and Attic sanctuary curbing). Zero Roman opus-sectile swirls.
 */
export function getTempleMarbleInlayMaterial(aspect = 1.0) {
  const key = `inlay:${aspect.toFixed(1)}`;
  if (_inlayCache.has(key)) return _inlayCache.get(key);

  const W = 512;
  const H = Math.max(512, Math.min(1024, Math.round(W * Math.max(1, aspect))));
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  if (!ctx) return declareFinish(new THREE.MeshStandardMaterial({ name: 'temple-eleusinian-inlay', color: 0x31363f, roughness: 0.36 }),{kind:'marble'});

  const b = document.createElement('canvas');
  b.width = W; b.height = H;
  const bctx = b.getContext('2d');
  if (!bctx) return declareFinish(new THREE.MeshStandardMaterial({ name: 'temple-eleusinian-inlay', color: 0x31363f, roughness: 0.36 }),{kind:'marble'});

  // Deep blue-black Eleusinian limestone outer border
  ctx.fillStyle = '#2b2f36';
  ctx.fillRect(0, 0, W, H);
  bctx.fillStyle = '#c8c8c8';
  bctx.fillRect(0, 0, W, H);

  // Subtle natural marble veining across entire slab
  const drawVeins = (color, alpha, count) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    for (let i = 0; i < count; i++) {
      ctx.beginPath();
      let x = (i * 97) % W, y = (i * 151) % H;
      ctx.moveTo(x, y);
      for (let s = 0; s < 5; s++) {
        x += 32 + ((i + s * 17) % 28);
        y += 18 - ((i * 3 + s * 19) % 36);
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();
  };

  // Warm gilt-ochre outer hairline fillet
  const b1 = 22;
  ctx.strokeStyle = '#c8a24e';
  ctx.lineWidth = 4;
  ctx.strokeRect(b1, b1, W - b1 * 2, H - b1 * 2);

  // Pentelic ivory marble Greek-key fret strip framing the border
  const b2 = 34;
  const b3 = 72;
  ctx.fillStyle = '#e5dac4';
  ctx.fillRect(b2, b2, W - b2 * 2, H - b2 * 2);
  ctx.fillStyle = '#2b2f36';
  ctx.fillRect(b2 + 6, b2 + 6, W - (b2 + 6) * 2, H - (b2 + 6) * 2);

  // Draw crisp Classical Greek key blocks along perimeter
  ctx.fillStyle = '#dfd2b8';
  const step = 32;
  const drawKey = (x, y, sz) => {
    ctx.fillRect(x, y, sz - 4, 4);
    ctx.fillRect(x, y, 4, sz - 4);
    ctx.fillRect(x, y + sz - 8, sz - 10, 4);
    ctx.fillRect(x + sz - 8, y + 6, 4, sz - 10);
    ctx.fillRect(x + 8, y + 8, sz - 20, 4);
    ctx.fillRect(x + 8, y + 8, 4, 10);
  };
  for (let x = b2 + 10; x < W - b2 - 34; x += step) {
    drawKey(x, b2 + 9, 26);
    drawKey(x, H - b2 - 35, 26);
  }
  for (let y = b2 + 42; y < H - b2 - 60; y += step) {
    drawKey(b2 + 9, y, 26);
    drawKey(W - b2 - 35, y, 26);
  }

  // Deep madder-red hairline fillet framing the inner ashlar field
  ctx.strokeStyle = '#7e2f26';
  ctx.lineWidth = 4;
  ctx.strokeRect(b3, b3, W - b3 * 2, H - b3 * 2);

  // Inner dark Eleusinian limestone ashlar carpet with crisp dressed joints
  const b4 = 80;
  ctx.fillStyle = '#31363f';
  ctx.fillRect(b4, b4, W - b4 * 2, H - b4 * 2);
  const cols = 4;
  const rows = Math.max(4, Math.round(cols * aspect));
  const cw = (W - b4 * 2) / cols;
  const ch = (H - b4 * 2) / rows;
  ctx.strokeStyle = '#1d2026';
  ctx.lineWidth = 2;
  bctx.strokeStyle = '#404040';
  bctx.lineWidth = 3;
  for (let r = 0; r < rows; r++) {
    for (let cl = 0; cl < cols; cl++) {
      const shade = ((r * 7 + cl * 13) % 5) * 4;
      ctx.fillStyle = `rgb(${44 + shade}, ${49 + shade}, ${57 + shade})`;
      ctx.fillRect(b4 + cl * cw, b4 + r * ch, cw, ch);
      ctx.strokeRect(b4 + cl * cw, b4 + r * ch, cw, ch);
      bctx.strokeRect(b4 + cl * cw, b4 + r * ch, cw, ch);
    }
  }
  drawVeins('#8c96a4', 0.14, 18);

  // Subtle central diamond-in-square Pentelic marble emblemata inlay
  const cx = W * 0.5, cy = H * 0.5;
  const dR = Math.min(cw, ch) * 0.72;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.PI * 0.25);
  ctx.fillStyle = '#e2d5bc';
  ctx.fillRect(-dR * 0.65, -dR * 0.65, dR * 1.3, dR * 1.3);
  ctx.fillStyle = '#2b2f36';
  ctx.fillRect(-dR * 0.44, -dR * 0.44, dR * 0.88, dR * 0.88);
  ctx.fillStyle = '#c8a24e';
  ctx.fillRect(-dR * 0.18, -dR * 0.18, dR * 0.36, dR * 0.36);
  ctx.restore();

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.anisotropy = 4;

  const mat = new THREE.MeshStandardMaterial({
    name: 'temple-eleusinian-inlay',
    map,
    bumpMap,
    bumpScale: 0.0028,
    roughness: 0.36, // honed foot-worn Eleusinian limestone sheen
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  _inlayCache.set(key, mat);
  return mat;
}

export function makeTempleInlayMesh({
  name = 'temple-floor-inlay',
  width = 4.0,
  depth = 6.0,
  x = 0,
  y = 0.008,
  z = 0,
} = {}) {
  const geo = new THREE.PlaneGeometry(width, depth);
  geo.rotateX(-Math.PI * 0.5);
  const mesh = new THREE.Mesh(geo, getTempleMarbleInlayMaterial(depth / width));
  mesh.name = name;
  mesh.position.set(x, y, z);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  mesh.userData.noMerge = true;
  standable(mesh,HIGH); // the inlay is the floor people see and tread
  return mesh;
}
