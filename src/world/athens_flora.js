// Realistic Alpha-Cutout Botanical Mediterranean Flora for Golden Age Athens (Summer 406 BCE).
// Pure Three.js r186.1 WebGPU + TSL procedural botanical generator:
//   - Four 512x512 sRGB CanvasTexture alpha-cutout foliage atlases (2x2 spray variants each,
//     with per-cell RGB bleed into transparent texels so mipmaps never produce dark fringes):
//       1. Mediterranean Olive (Olea europaea) — lanceolate grey-green / silvery-sage sprays
//       2. Mediterranean Cypress (Cupressus sempervirens) — shaggy dark-emerald flame tufts
//       3. Oriental Plane Tree (Platanus orientalis) — broad 5-lobed palmate sunlit shade sprays
//       4. Garrigue Scrub & Flowering Oleander (Nerium oleander) — coastal scrub + pink/white blossoms
//   - Multi-branch bark trunks + volumetric bent-normal alpha-cutout foliage crowns merged via
//     mergeGeometries (exactly 2 WebGPU InstancedMesh draw calls per species).
//   - Historically grounded 406 BCE placement respecting Themistoclean Wall, monuments, roads & streams.

import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  color, vec3, float, positionWorld, normalViewGeometry, normalWorldGeometry,
  cameraPosition, texture, mix, smoothstep, clamp, abs, dot, normalize, pow,
  mx_noise_float, mx_fractal_noise_float,
} from 'three/tsl';
import { heightAt, slopeAt, isWater } from './athens_heightfield.js';
import { SKY_UNIFORMS } from '../core/webgpu_sky.js';
import { MONUMENTS_406BCE } from '../data/monuments_406bce.js';
import {
  THEMISTOCLEAN_WALL_RING,
  ANCIENT_ROADS,
  ANCIENT_STREAMS,
  isInsideThemistocleanWall,
  distToPolylineWithTangent,
  queryNearestRoad,
} from '../city/athens_master_plan.js';
import { RNG } from '../core/rng.js';
import { bearingToRotY } from '../geo/enu.js';

const TAU = Math.PI * 2;
const ATLAS_SIZE = 512;
const ATLAS_GRID = 2;
const CELL_SIZE = ATLAS_SIZE / ATLAS_GRID; // 256 px per spray variant

// ════════════════════════════════════════════════════════════════════════════
// 1. VECTOR & GEOMETRY HELPERS
// ════════════════════════════════════════════════════════════════════════════

const clampVal = (x, a, b) => (x < a ? a : x > b ? b : x);
const lerpVal = (a, b, t) => a + (b - a) * t;
const smoothstepVal = (a, b, x) => {
  const t = clampVal((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

const v3 = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  mad: (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ],
  len: (a) => Math.hypot(a[0], a[1], a[2]),
  norm: (a) => {
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  },
};

function perpVec(n) {
  const ref = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  return v3.norm(v3.cross(n, ref));
}

function rotAxis(v, k, angle) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const d = v3.dot(k, v) * (1 - c);
  const cr = v3.cross(k, v);
  return [
    v[0] * c + cr[0] * s + k[0] * d,
    v[1] * c + cr[1] * s + k[1] * d,
    v[2] * c + cr[2] * s + k[2] * d,
  ];
}

/** Deterministic 2D value noise for grove clustering & organic silhouette variation. */
function hash2(ix, iz, seed = 0) {
  let h = (Math.imul(ix | 0, 374761393) + Math.imul(iz | 0, 668265263) + Math.imul(seed | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function noise2(x, z, seed = 0) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz, seed);
  const b = hash2(ix + 1, iz, seed);
  const c = hash2(ix, iz + 1, seed);
  const d = hash2(ix + 1, iz + 1, seed);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbm2(x, z, oct = 3, seed = 11) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1.0;
  let norm = 0;
  for (let i = 0; i < oct; i++) {
    sum += amp * noise2(x * freq, z * freq, seed + i * 37);
    norm += amp;
    freq *= 2.05;
    amp *= 0.5;
  }
  return sum / norm;
}

/**
 * Lightweight BufferGeometry builder emitting non-indexed position/normal/uv/color triangles
 * ready for clean merging via mergeGeometries.
 */
class PartBuilder {
  constructor() {
    this.p = [];
    this.n = [];
    this.uv = [];
    this.c = [];
    this.idx = [];
    this.count = 0;
  }
  v(px, py, pz, nx, ny, nz, u, v, r = 1, g = 1, b = 1) {
    this.p.push(px, py, pz);
    this.n.push(nx, ny, nz);
    this.uv.push(u, v);
    this.c.push(r, g, b);
    return this.count++;
  }
  tri(a, b, c) {
    this.idx.push(a, b, c);
  }
  quad(a, b, c, d) {
    this.idx.push(a, b, c, a, c, d);
  }
  toGeometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.idx);
    const nonIdx = g.toNonIndexed();
    g.dispose();
    return nonIdx;
  }
}

/** Merge an array of BufferGeometries into one single indexed-free geometry with bounds. */
function mergeParts(parts) {
  const valid = parts.filter((g) => g && g.attributes.position && g.attributes.position.count > 0);
  const merged = mergeGeometries(valid, false);
  for (const g of valid) g.dispose();
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}

/** Add a tapered organic branch tube along polyline `pts` with radii `rads`. */
function buildBranchTube(pts, rads, { radial = 6, gnarl = 0.0, twist = 0.0, seed = 0, colorFn = null, cap = true } = {}) {
  const pb = new PartBuilder();
  const n = pts.length;
  if (n < 2) return pb.toGeometry();

  let T = v3.norm(v3.sub(pts[1], pts[0]));
  let N = perpVec(T);
  let along = 0;
  const rings = [];

  for (let k = 0; k < n; k++) {
    if (k > 0) {
      const nextIdx = Math.min(n - 1, k + 1);
      const Tn = v3.norm(v3.sub(pts[nextIdx], pts[k - 1]));
      const ax = v3.cross(T, Tn);
      const sa = v3.len(ax);
      if (sa > 1e-6) N = rotAxis(N, v3.mul(ax, 1 / sa), Math.asin(Math.min(1, sa)));
      T = Tn;
      along += v3.len(v3.sub(pts[k], pts[k - 1]));
    }
    N = v3.norm(v3.sub(N, v3.mul(T, v3.dot(N, T))));
    const B = v3.cross(T, N);
    const r = rads[k];
    const t = k / (n - 1);
    const col = colorFn ? colorFn(t, pts[k]) : [1, 1, 1];
    const ring = [];
    for (let i = 0; i <= radial; i++) {
      const a = (i / radial) * TAU;
      let rr = r;
      if (gnarl > 0) {
        const flute = Math.sin(a * 3 + along * twist + seed * 7.1) * 0.45
          + Math.sin(a * 5 - along * twist * 1.4 + seed * 3.3) * 0.35;
        rr *= 1 + gnarl * flute * 0.22;
      }
      const ca = Math.cos(a);
      const sa2 = Math.sin(a);
      const dir = [
        N[0] * ca + B[0] * sa2,
        N[1] * ca + B[1] * sa2,
        N[2] * ca + B[2] * sa2,
      ];
      const p = v3.mad(pts[k], dir, rr);
      ring.push(pb.v(p[0], p[1], p[2], dir[0], dir[1], dir[2], i / radial, along * 0.5, col[0], col[1], col[2]));
    }
    rings.push(ring);
  }

  for (let k = 0; k < n - 1; k++) {
    for (let i = 0; i < radial; i++) {
      pb.quad(rings[k][i], rings[k][i + 1], rings[k + 1][i + 1], rings[k + 1][i]);
    }
  }
  if (cap) {
    const tip = pts[n - 1];
    const col = colorFn ? colorFn(1, tip) : [1, 1, 1];
    const ci = pb.v(tip[0], tip[1], tip[2], T[0], T[1], T[2], 0.5, along * 0.5, col[0], col[1], col[2]);
    for (let i = 0; i < radial; i++) pb.tri(rings[n - 1][i], rings[n - 1][i + 1], ci);
  }
  return pb.toGeometry();
}

/**
 * UV rectangle for cell index 0..3 inside a 2x2 CanvasTexture (flipY = true).
 * Returns [u0, vBottom, u1, vTop] with a small inset to prevent cell bleeding.
 */
function atlasCellUV(cellIdx, inset = 0.012) {
  const cx = cellIdx % ATLAS_GRID;
  const cy = Math.floor(cellIdx / ATLAS_GRID);
  const s = 1 / ATLAS_GRID;
  const u0 = cx * s + inset * s;
  const u1 = (cx + 1) * s - inset * s;
  const vBottom = 1 - (cy + 1) * s + inset * s;
  const vTop = 1 - cy * s - inset * s;
  return [u0, vBottom, u1, vTop];
}

/**
 * Emit a foliage spray card (optionally curved in 2 segments) with bent volumetric normals
 * and per-vertex crown AO + sunlit tip shading baked into vertex colors.
 */
function emitFoliageCard(pb, origin, up, side, w, h, uvRect, normalFn, colorFn, bend = 0.0, flipU = false) {
  const rows = Math.abs(bend) > 0.005 ? 3 : 2;
  const faceN = v3.norm(v3.cross(side, up));
  const ids = [];
  for (let j = 0; j < rows; j++) {
    const t = j / (rows - 1);
    const bo = bend * t * t * h;
    for (let i = 0; i < 2; i++) {
      const s = i === 0 ? -0.5 : 0.5;
      const p = [
        origin[0] + up[0] * h * t + side[0] * w * s + faceN[0] * bo,
        origin[1] + up[1] * h * t + side[1] * w * s + faceN[1] * bo,
        origin[2] + up[2] * h * t + side[2] * w * s + faceN[2] * bo,
      ];
      const n = normalFn(p, faceN, t);
      const col = colorFn(p, t, s);
      const u = flipU ? (i === 0 ? uvRect[2] : uvRect[0]) : (i === 0 ? uvRect[0] : uvRect[2]);
      const v = lerpVal(uvRect[1], uvRect[3], t); // vBottom at base (t=0) -> vTop at tip (t=1)
      ids.push(pb.v(p[0], p[1], p[2], n[0], n[1], n[2], u, v, col[0], col[1], col[2]));
    }
  }
  for (let j = 0; j < rows - 1; j++) {
    pb.quad(ids[j * 2], ids[j * 2 + 1], ids[j * 2 + 3], ids[j * 2 + 2]);
  }
}

// ════════════════════════════════════════════════════════════════════════════
// 2. HIGH-RES 512x512 PROCEDURAL BOTANICAL CANVASTEXTURE ATLASES
// ════════════════════════════════════════════════════════════════════════════

function makeCanvas(size = ATLAS_SIZE) {
  const cv = document.createElement('canvas');
  cv.width = size;
  cv.height = size;
  return cv;
}

function hexToRgb(h) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixHex(a, b, t, jitter = 0) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  const c0 = clampVal(Math.round((A[0] + (B[0] - A[0]) * t) * (1 + jitter)), 0, 255);
  const c1 = clampVal(Math.round((A[1] + (B[1] - A[1]) * t) * (1 + jitter)), 0, 255);
  const c2 = clampVal(Math.round((A[2] + (B[2] - A[2]) * t) * (1 + jitter)), 0, 255);
  return `rgb(${c0},${c1},${c2})`;
}

/**
 * Dilate opaque leaf RGB colors into transparent pixels per atlas cell (alpha unchanged)
 * so WebGPU bilinear sampling & mipmap downsampling NEVER bleed dark fringes around leaves.
 */
function finalizeCanvasAtlas(cv, name) {
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  const S = cv.width;
  const img = ctx.getImageData(0, 0, S, S);
  const d = img.data;

  // Per-cell average opaque color fallback + 6 dilation passes
  for (let cell = 0; cell < ATLAS_GRID * ATLAS_GRID; cell++) {
    const ox = (cell % ATLAS_GRID) * CELL_SIZE;
    const oy = Math.floor(cell / ATLAS_GRID) * CELL_SIZE;
    let avgR = 0, avgG = 0, avgB = 0, n = 0;
    for (let y = oy; y < oy + CELL_SIZE; y += 2) {
      for (let x = ox; x < ox + CELL_SIZE; x += 2) {
        const i = (y * S + x) * 4;
        if (d[i + 3] > 110) {
          avgR += d[i]; avgG += d[i + 1]; avgB += d[i + 2]; n++;
        }
      }
    }
    if (n > 0) { avgR /= n; avgG /= n; avgB /= n; }

    // 6-pass morphological RGB bleed within cell boundaries
    const filled = new Uint8Array(CELL_SIZE * CELL_SIZE);
    for (let ly = 0; ly < CELL_SIZE; ly++) {
      for (let lx = 0; lx < CELL_SIZE; lx++) {
        const i = ((oy + ly) * S + (ox + lx)) * 4;
        if (d[i + 3] > 20) filled[ly * CELL_SIZE + lx] = 1;
      }
    }

    for (let it = 0; it < 6; it++) {
      const nextFilled = new Uint8Array(filled);
      const snap = new Uint8ClampedArray(d);
      for (let ly = 1; ly < CELL_SIZE - 1; ly++) {
        for (let lx = 1; lx < CELL_SIZE - 1; lx++) {
          const fi = ly * CELL_SIZE + lx;
          if (filled[fi]) continue;
          let r = 0, g = 0, b = 0, cnt = 0;
          const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
          for (const [dx, dy] of dirs) {
            if (filled[(ly + dy) * CELL_SIZE + (lx + dx)]) {
              const ni = ((oy + ly + dy) * S + (ox + lx + dx)) * 4;
              r += snap[ni]; g += snap[ni + 1]; b += snap[ni + 2]; cnt++;
            }
          }
          if (cnt > 0) {
            const ci = ((oy + ly) * S + (ox + lx)) * 4;
            d[ci] = r / cnt;
            d[ci + 1] = g / cnt;
            d[ci + 2] = b / cnt;
            nextFilled[fi] = 1;
          }
        }
      }
      filled.set(nextFilled);
    }

    // Fill any remaining completely transparent pixels with cell average RGB (alpha stays 0)
    for (let ly = 0; ly < CELL_SIZE; ly++) {
      for (let lx = 0; lx < CELL_SIZE; lx++) {
        const fi = ly * CELL_SIZE + lx;
        const ci = ((oy + ly) * S + (ox + lx)) * 4;
        if (!filled[fi]) {
          d[ci] = avgR; d[ci + 1] = avgG; d[ci + 2] = avgB;
        } else if (d[ci + 3] > 0 && d[ci + 3] < 245) {
          // Un-premultiply anti-aliased fringe slightly toward cell color so edges stay clean
          const k = d[ci + 3] / 255;
          d[ci] = d[ci] * k + avgR * (1 - k);
          d[ci + 1] = d[ci + 1] * k + avgG * (1 - k);
          d[ci + 2] = d[ci + 2] * k + avgB * (1 - k);
        }
      }
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.name = name;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

/** Paint a single lanceolate or ovate botanical leaf with gradient, midrib & half-blade shadow. */
function paintLanceLeaf(ctx, x, y, ang, L, W, topPair, botPair, isUnder, rng, shape = 'lance') {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  if (shape === 'lance') {
    ctx.bezierCurveTo(W * 1.15, -L * 0.22, W * 0.95, -L * 0.65, 0, -L);
    ctx.bezierCurveTo(-W * 0.95, -L * 0.65, -W * 1.15, -L * 0.22, 0, 0);
  } else {
    ctx.bezierCurveTo(W * 1.3, -L * 0.14, W * 1.2, -L * 0.72, 0, -L);
    ctx.bezierCurveTo(-W * 1.2, -L * 0.72, -W * 1.3, -L * 0.14, 0, 0);
  }
  ctx.closePath();

  const pal = isUnder ? botPair : topPair;
  const j = (rng.random() - 0.5) * 0.24;
  const grad = ctx.createLinearGradient(0, 0, 0, -L);
  grad.addColorStop(0, mixHex(pal[0], pal[1], 0.0, j - 0.05));
  grad.addColorStop(0.55, mixHex(pal[0], pal[1], 0.55, j));
  grad.addColorStop(1, mixHex(pal[0], pal[1], 1.0, j + 0.05));
  ctx.fillStyle = grad;
  ctx.fill();

  // Folded-blade half shadow
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-W * 0.9, -L * 0.24, -W * 0.85, -L * 0.62, 0, -L);
  ctx.closePath();
  ctx.fill();

  // Midrib vein
  ctx.strokeStyle = isUnder ? 'rgba(218,224,205,0.42)' : 'rgba(22,28,12,0.34)';
  ctx.lineWidth = Math.max(0.75, W * 0.14);
  ctx.beginPath();
  ctx.moveTo(0, -L * 0.03);
  ctx.lineTo(0, -L * 0.9);
  ctx.stroke();
  ctx.restore();
}

/** 1. Mediterranean Olive spray atlas (Olea europaea): dense lanceolate two-tone silver/olive twigs. */
function createOliveAtlas() {
  const cv = makeCanvas(ATLAS_SIZE);
  const ctx = cv.getContext('2d');
  const rng = new RNG('athens-olive-atlas-v1');

  const topDark = ['#2a3423', '#49563c'];
  const botSilver = ['#727d69', '#a5b09a']; // Authentic silvery Aegean sage-olive (zero cartoon bright green!)

  for (let cell = 0; cell < 4; cell++) {
    const ox = (cell % 2) * CELL_SIZE;
    const oy = Math.floor(cell / 2) * CELL_SIZE;
    ctx.save();
    ctx.beginPath();
    ctx.rect(ox + 2, oy + 2, CELL_SIZE - 4, CELL_SIZE - 4);
    ctx.clip();

    const twigs = [];
    const grow = (x, y, ang, len, th, depth) => {
      const steps = Math.max(2, Math.ceil(len / 14));
      const pts = [[x, y]];
      let a = ang;
      for (let i = 0; i < steps; i++) {
        a += (rng.random() - 0.5) * 0.22;
        a *= 0.97;
        x += Math.sin(a) * (len / steps);
        y -= Math.cos(a) * (len / steps);
        x = clampVal(x, ox + 22, ox + CELL_SIZE - 22);
        y = Math.max(oy + 22, y);
        pts.push([x, y]);
      }
      twigs.push({ pts, th, depth, a });
      if (depth >= 2) return;
      const nk = depth === 0 ? 5 + rng.int(0, 1) : 3 + rng.int(0, 1);
      for (let k = 0; k < nk; k++) {
        const t = 0.16 + 0.78 * ((k + rng.random() * 0.45) / nk);
        const idx = Math.floor(t * (pts.length - 1));
        const side = k % 2 === 0 ? 1 : -1;
        grow(
          pts[idx][0],
          pts[idx][1],
          a + side * (0.42 + rng.random() * 0.48),
          len * (0.58 - 0.22 * t) * (0.82 + rng.random() * 0.32),
          th * 0.65,
          depth + 1,
        );
      }
    };

    grow(ox + CELL_SIZE * (0.46 + rng.random() * 0.08), oy + CELL_SIZE - 4, (rng.random() - 0.5) * 0.24, CELL_SIZE * 0.80, 4.2, 0);

    // Draw woody grey-brown twigs
    ctx.lineCap = 'round';
    for (const tw of twigs) {
      ctx.strokeStyle = mixHex('#4a4137', '#73685a', tw.depth * 0.3, 0);
      ctx.lineWidth = Math.max(1.2, tw.th);
      ctx.beginPath();
      ctx.moveTo(tw.pts[0][0], tw.pts[0][1]);
      for (let i = 1; i < tw.pts.length; i++) ctx.lineTo(tw.pts[i][0], tw.pts[i][1]);
      ctx.stroke();
    }

    // Collect dense opposite/decussate lanceolate olive leaf pairs
    const leaves = [];
    for (const tw of twigs) {
      let acc = 0;
      for (let i = 1; i < tw.pts.length; i++) {
        const [x0, y0] = tw.pts[i - 1];
        const [x1, y1] = tw.pts[i];
        const sl = Math.hypot(x1 - x0, y1 - y0);
        const a = Math.atan2(x1 - x0, -(y1 - y0));
        acc += sl;
        const gap = 6.2 + rng.random() * 4.5;
        if (tw.depth === 0 && i < tw.pts.length * 0.22) continue;
        while (acc > gap) {
          acc -= gap;
          const f = 1 - acc / Math.max(sl, 1e-4);
          const lx = x0 + (x1 - x0) * f;
          const ly = y0 + (y1 - y0) * f;
          const L = (28 + rng.random() * 20) * (0.82 + 0.18 * Math.min(1, tw.depth));
          const W = L * (0.18 + rng.random() * 0.05); // Bold lanceolate width for crisp mip silhouette
          for (const side of [-1, 1]) {
            const la = a + side * (0.36 + rng.random() * 0.56);
            leaves.push({ x: lx, y: ly, a: la, L, W, under: rng.random() < 0.44, z: rng.random() });
          }
        }
      }
      // Terminal tuft
      const e = tw.pts[tw.pts.length - 1];
      for (let k = -1; k <= 1; k++) {
        const L = 24 + rng.random() * 14;
        leaves.push({ x: e[0], y: e[1], a: tw.a + k * 0.34 + (rng.random() - 0.5) * 0.15, L, W: L * 0.19, under: rng.random() < 0.4, z: 0.9 + rng.random() * 0.1 });
      }
    }

    leaves.sort((a, b) => a.z - b.z);
    for (const lf of leaves) {
      paintLanceLeaf(ctx, lf.x, lf.y, lf.a, lf.L, lf.W, topDark, botSilver, lf.under, rng, 'lance');
    }
    ctx.restore();
  }

  return finalizeCanvasAtlas(cv, 'athens-olive-atlas');
}

/** 2. Mediterranean Cypress atlas (Cupressus sempervirens): feathery dark-emerald flame tufts. */
function createCypressAtlas() {
  const cv = makeCanvas(ATLAS_SIZE);
  const ctx = cv.getContext('2d');
  const rng = new RNG('athens-cypress-atlas-v1');

  // Rich sunlit Mediterranean emerald Cupressus sempervirens ramp (deep core -> sunlit emerald tips, never black sausages!)
  const RAMP = ['#0d180a', '#142610', '#1c3315', '#25401c', '#2d4a22', '#375728', '#426630', '#507538', '#648744'];
  const rampCol = (l, j = 0) => {
    const li = clampVal(l, 0, 0.999) * (RAMP.length - 1);
    const i = Math.floor(li);
    return mixHex(RAMP[i], RAMP[Math.min(RAMP.length - 1, i + 1)], li - i, j);
  };

  const drawSubSpray = (x, y, w, h, ang, L) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    const j = (rng.random() - 0.5) * 0.18;

    // Pure high-frequency feathery cypress scale-needle shoots (ZERO solid clay blobs!)
    ctx.lineCap = 'round';
    const nf = 11 + rng.int(0, 4);
    const lw = Math.max(1.0, w * 0.13);
    for (let i = 0; i < nf; i++) {
      const s = ((i + 0.5) / nf) * 2 - 1;
      let px = s * w * 0.62 + (rng.random() - 0.5) * w * 0.22;
      let py = -rng.random() * h * 0.18;
      let a = s * 0.46 + (rng.random() - 0.5) * 0.26;
      const len = h * (0.48 + rng.random() * 0.48) * (1 - Math.abs(s) * 0.28);
      const pts = [[px, py]];
      for (let k = 0; k < 5; k++) {
        a = a * 0.84 + (rng.random() - 0.5) * 0.24;
        px += Math.sin(a) * (len / 5);
        py -= Math.cos(a) * (len / 5);
        pts.push([px, py]);
      }
      const front = 0.5 + 0.5 * (1 - Math.abs(s));
      ctx.strokeStyle = rampCol(L * 0.58 * (0.75 + 0.35 * front), j);
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
      ctx.stroke();

      // Dense feathery alternating scale-needle barbs along each cypress shoot
      ctx.lineWidth = Math.max(0.85, lw * 0.68);
      for (let k = 1; k < pts.length; k++) {
        const t = k / (pts.length - 1);
        for (const sd of [-1, 1]) {
          const ta = a + sd * (0.48 + rng.random() * 0.42);
          const tl = h * (0.14 + rng.random() * 0.08) * (1.15 - t * 0.45);
          ctx.strokeStyle = rampCol(L * (0.48 + 0.48 * t) * (0.82 + 0.25 * front) + 0.04, j);
          ctx.beginPath();
          ctx.moveTo(pts[k][0], pts[k][1]);
          ctx.lineTo(pts[k][0] + Math.sin(ta) * tl, pts[k][1] - Math.cos(ta) * tl);
          ctx.stroke();
        }
      }
      // Crisp pointed sunlit needle tip
      const e = pts[pts.length - 1];
      ctx.strokeStyle = rampCol(Math.min(1, L * 0.96 + 0.14), j);
      ctx.lineWidth = Math.max(0.9, lw * 0.72);
      ctx.beginPath();
      ctx.moveTo(e[0], e[1]);
      ctx.lineTo(e[0] + Math.sin(a) * h * 0.09, e[1] - Math.cos(a) * h * 0.09);
      ctx.stroke();
    }
    ctx.restore();
  };

  for (let cell = 0; cell < 4; cell++) {
    const ox = (cell % 2) * CELL_SIZE;
    const oy = Math.floor(cell / 2) * CELL_SIZE;
    ctx.save();
    ctx.beginPath();
    ctx.rect(ox + 2, oy + 2, CELL_SIZE - 4, CELL_SIZE - 4);
    ctx.clip();

    const W = CELL_SIZE - 8;
    const H = CELL_SIZE - 8;
    const cx = ox + CELL_SIZE * 0.5;
    const base = oy + CELL_SIZE - 4;
    const top = oy + 6;
    const wide = 0.38 + (cell % 2) * 0.05;
    const lean = (rng.random() - 0.5) * 0.14;
    const env = (t) => W * wide * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.16)), 0.58) * (1 - 0.28 * t);
    const X = (t, k) => cx + lean * t * W * 0.45 + k * env(t);
    const Y = (t) => base - t * (base - top);

    // NO solid interior underlay blob — build pure layered feathery needle tufts from dark core outward!
    const subs = [];
    const nSubs = 36;
    for (let i = 0; i < nSubs; i++) {
      const t = Math.min(0.92, Math.pow(rng.random(), 0.85) * 0.94);
      const k = (rng.random() * 2 - 1) * 0.86;
      const sh = H * (0.22 + rng.random() * 0.16) * (1 - 0.30 * t);
      subs.push({
        t,
        k,
        w: W * (0.095 + rng.random() * 0.06) * (1 - 0.26 * t),
        h: sh,
        a: k * 0.36 + lean + (rng.random() - 0.5) * 0.34,
        z: rng.random(),
      });
    }
    // Feathery flame leader spire tip
    subs.push({ t: 0.68, k: 0, w: W * 0.10, h: H * 0.36, a: lean, z: 1.0 });

    subs.sort((p, q) => (p.z - p.t * 0.28) - (q.z - q.t * 0.28));
    for (const s of subs) {
      const centre = 1 - Math.abs(s.k);
      const L = clampVal(0.16 + 0.34 * s.t + 0.22 * centre * s.z + 0.30 * s.z, 0.08, 1.0);
      const x = X(s.t, s.k);
      const y = Y(s.t) + s.h * 0.48;
      drawSubSpray(x, y, s.w, s.h, s.a, L);
    }
    ctx.restore();
  }

  return finalizeCanvasAtlas(cv, 'athens-cypress-atlas');
}

/** Paint a deeply 5-lobed palmate Oriental Plane leaf (Platanus orientalis) with palmate veins. */
function paintPalmatePlaneLeaf(ctx, x, y, ang, radius, pal, rng) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);

  const lobes = [
    { a: -Math.PI * 0.5, amp: 1.0, w: 0.46 },
    { a: -Math.PI * 0.5 - 0.72, amp: 0.84, w: 0.42 },
    { a: -Math.PI * 0.5 + 0.72, amp: 0.84, w: 0.42 },
    { a: -Math.PI * 0.5 - 1.38, amp: 0.52, w: 0.38 },
    { a: -Math.PI * 0.5 + 1.38, amp: 0.52, w: 0.38 },
  ];
  const r0 = radius * 0.34;
  const pts = [];
  const N = 72;
  for (let i = 0; i < N; i++) {
    const th = Math.PI * 0.5 + (i / N) * TAU;
    let r = r0;
    for (const L of lobes) {
      let d = Math.abs(((th - L.a + Math.PI * 3) % TAU) - Math.PI);
      const u = d / L.w;
      if (u < 1) r = Math.max(r, r0 + radius * 0.68 * L.amp * Math.pow(1 - u, 1.35));
    }
    // Cordate base notch at petiole (+PI/2)
    const dn = Math.abs(((th - Math.PI * 0.5 + Math.PI * 3) % TAU) - Math.PI);
    r *= 1 - 0.5 * Math.exp(-(dn * dn) / 0.07);
    // Coarse marginal teeth characteristic of Platanus orientalis
    r *= 1 + 0.045 * Math.sin(th * 20 + 0.4);
    pts.push([Math.cos(th) * r, Math.sin(th) * r - radius * 0.45]);
  }

  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]);
    else ctx.lineTo(pts[i][0], pts[i][1]);
  }
  ctx.closePath();

  const j = (rng.random() - 0.5) * 0.22;
  const grad = ctx.createRadialGradient(0, -radius * 0.35, 2, 0, -radius * 0.5, radius * 1.15);
  grad.addColorStop(0, mixHex(pal[0], pal[1], 0.85, j));
  grad.addColorStop(0.55, mixHex(pal[0], pal[1], 0.45, j));
  grad.addColorStop(1, mixHex(pal[0], pal[1], 0.05, j));
  ctx.fillStyle = grad;
  ctx.fill();

  // Palmate veins radiating from petiole to all 5 lobe tips
  ctx.strokeStyle = 'rgba(145, 165, 88, 0.38)';
  ctx.lineWidth = Math.max(0.8, radius * 0.035);
  const baseY = -radius * 0.24;
  for (const L of lobes) {
    const tipR = r0 + radius * 0.62 * L.amp;
    ctx.beginPath();
    ctx.moveTo(0, baseY);
    ctx.lineTo(Math.cos(L.a) * tipR, Math.sin(L.a) * tipR - radius * 0.45);
    ctx.stroke();
  }

  // Subtle dark leaf margin
  ctx.strokeStyle = 'rgba(14, 24, 8, 0.32)';
  ctx.lineWidth = 0.9;
  ctx.stroke();
  ctx.restore();
}

/** 3. Oriental Plane Tree atlas (Platanus orientalis): broad palmate sunlit Mediterranean shade sprays. */
function createPlaneAtlas() {
  const cv = makeCanvas(ATLAS_SIZE);
  const ctx = cv.getContext('2d');
  const rng = new RNG('athens-plane-atlas-v1');

  const shadePal = ['#13200c', '#223514'];
  const midPal = ['#213614', '#3c5720'];
  const sunPal = ['#324b1b', '#55712b'];

  for (let cell = 0; cell < 4; cell++) {
    const ox = (cell % 2) * CELL_SIZE;
    const oy = Math.floor(cell / 2) * CELL_SIZE;
    ctx.save();
    ctx.beginPath();
    ctx.rect(ox + 2, oy + 2, CELL_SIZE - 4, CELL_SIZE - 4);
    ctx.clip();

    // Pale grey-tan Platanus twigs
    ctx.strokeStyle = '#6c6252';
    ctx.lineCap = 'round';
    const bx = ox + CELL_SIZE * 0.5;
    const by = oy + CELL_SIZE - 6;
    const nodes = [];
    const nBranches = 5;
    for (let b = 0; b < nBranches; b++) {
      const u = (b / (nBranches - 1)) * 2 - 1;
      const a = u * 0.72 + (rng.random() - 0.5) * 0.2;
      const len = CELL_SIZE * (0.48 + (1 - Math.abs(u) * 0.35) * 0.26);
      const mx = bx + Math.sin(a * 0.8) * len * 0.52;
      const my = by - Math.cos(a * 0.8) * len * 0.52;
      const ex = bx + Math.sin(a) * len;
      const ey = by - Math.cos(a) * len;
      ctx.lineWidth = 3.2 - Math.abs(u) * 1.1;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(mx, my, ex, ey);
      ctx.stroke();
      nodes.push({ x: mx, y: my, a: a + (rng.random() - 0.5) * 0.6, r: 28 + rng.random() * 10, z: 0.2 + rng.random() * 0.3 });
      nodes.push({ x: lerpVal(mx, ex, 0.55), y: lerpVal(my, ey, 0.55), a: a + (b % 2 ? 0.55 : -0.55), r: 30 + rng.random() * 11, z: 0.4 + rng.random() * 0.35 });
      nodes.push({ x: ex, y: ey, a: a + (rng.random() - 0.5) * 0.35, r: 34 + rng.random() * 12, z: 0.65 + rng.random() * 0.35 });
    }
    // Interior fill leaves
    for (let i = 0; i < 8; i++) {
      const a = (rng.random() - 0.5) * 1.6;
      const d = CELL_SIZE * (0.22 + rng.random() * 0.42);
      nodes.push({
        x: clampVal(bx + Math.sin(a) * d, ox + 36, ox + CELL_SIZE - 36),
        y: clampVal(by - Math.cos(a) * d, oy + 40, oy + CELL_SIZE - 36),
        a: a + (rng.random() - 0.5) * 0.9,
        r: 26 + rng.random() * 13,
        z: rng.random(),
      });
    }

    nodes.sort((a, b) => a.z - b.z);
    for (const nd of nodes) {
      const pal = nd.z < 0.32 ? shadePal : nd.z < 0.72 ? midPal : sunPal;
      paintPalmatePlaneLeaf(ctx, nd.x, nd.y, nd.a, nd.r, pal, rng);
    }
    ctx.restore();
  }

  return finalizeCanvasAtlas(cv, 'athens-plane-atlas');
}

/** Paint a 5-petal Mediterranean Oleander blossom (Nerium oleander) with warm center. */
function paintOleanderBlossom(ctx, x, y, r, isWhite, rng) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rng.random() * TAU);
  const pOuter = isWhite ? '#e2d7c8' : '#c65c7b';
  const pInner = isWhite ? '#f3ece2' : '#e69ab1';
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.rotate((i / 5) * TAU);
    const g = ctx.createLinearGradient(0, 0, 0, -r * 1.35);
    g.addColorStop(0, pInner);
    g.addColorStop(1, pOuter);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-r * 0.45, -r * 0.45, -r * 0.55, -r * 1.1, 0, -r * 1.28);
    ctx.bezierCurveTo(r * 0.55, -r * 1.1, r * 0.45, -r * 0.45, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = isWhite ? '#c9a64c' : '#8a2f4d';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.24, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/**
 * 4. Garrigue & Flowering Oleander atlas (512x512, 2x2 cells):
 *    Cells 0, 1: Dry Mediterranean garrigue / maquis cliff scrub (lentisk, thyme, sage, dry ochre shoots)
 *    Cells 2, 3: Flowering Mediterranean Oleander (whorled dark leaves + rose-pink & creamy-white blossoms)
 */
function createGarrigueOleanderAtlas() {
  const cv = makeCanvas(ATLAS_SIZE);
  const ctx = cv.getContext('2d');
  const rng = new RNG('athens-garrigue-oleander-atlas-v1');

  for (let cell = 0; cell < 4; cell++) {
    const ox = (cell % 2) * CELL_SIZE;
    const oy = Math.floor(cell / 2) * CELL_SIZE;
    const isOleander = cell >= 2;
    ctx.save();
    ctx.beginPath();
    ctx.rect(ox + 2, oy + 2, CELL_SIZE - 4, CELL_SIZE - 4);
    ctx.clip();

    const bx = ox + CELL_SIZE * 0.5;
    const by = oy + CELL_SIZE - 5;
    const twigs = [];
    const nStems = isOleander ? 6 : 8;

    for (let s = 0; s < nStems; s++) {
      const u = (s / (nStems - 1)) * 2 - 1;
      let x = bx + u * 18;
      let y = by;
      let a = u * 0.82 + (rng.random() - 0.5) * 0.25;
      const len = CELL_SIZE * (0.56 + (1 - Math.abs(u) * 0.3) * 0.26);
      const pts = [[x, y]];
      const steps = 6;
      for (let k = 0; k < steps; k++) {
        a += (rng.random() - 0.5) * 0.26;
        x = clampVal(x + Math.sin(a) * (len / steps), ox + 20, ox + CELL_SIZE - 20);
        y = Math.max(oy + 22, y - Math.cos(a) * (len / steps));
        pts.push([x, y]);
      }
      twigs.push({ pts, a });
    }

    ctx.lineCap = 'round';
    for (const tw of twigs) {
      ctx.strokeStyle = isOleander ? '#3e392d' : '#534738';
      ctx.lineWidth = isOleander ? 3.0 : 2.6;
      ctx.beginPath();
      ctx.moveTo(tw.pts[0][0], tw.pts[0][1]);
      for (let i = 1; i < tw.pts.length; i++) ctx.lineTo(tw.pts[i][0], tw.pts[i][1]);
      ctx.stroke();
    }

    const leaves = [];
    const flowers = [];
    for (const tw of twigs) {
      for (let i = 1; i < tw.pts.length; i++) {
        const [x0, y0] = tw.pts[i - 1];
        const [x1, y1] = tw.pts[i];
        const a = Math.atan2(x1 - x0, -(y1 - y0));
        const count = isOleander ? 2 : 3;
        for (let c = 0; c < count; c++) {
          const f = (c + 0.35 + rng.random() * 0.3) / count;
          const lx = x0 + (x1 - x0) * f;
          const ly = y0 + (y1 - y0) * f;
          for (const side of [-1, 1]) {
            const L = isOleander ? (28 + rng.random() * 18) : (16 + rng.random() * 13);
            const W = L * (isOleander ? 0.20 : 0.34);
            leaves.push({
              x: lx,
              y: ly,
              a: a + side * (0.38 + rng.random() * 0.65),
              L,
              W,
              dry: !isOleander && rng.random() < 0.24,
              under: rng.random() < 0.3,
              z: rng.random(),
            });
          }
        }
      }
      // Terminal oleander flower corymbs: delicate clusters of small 5-petal blossoms tucked into foliage
      if (isOleander) {
        const tip = tw.pts[tw.pts.length - 1];
        const mid = tw.pts[Math.max(1, tw.pts.length - 2)];
        const nFl = 4 + rng.int(0, 3);
        for (let f = 0; f < nFl; f++) {
          const anchor = f < 2 ? mid : tip;
          const fa = rng.random() * TAU;
          const fd = rng.random() * 14;
          flowers.push({
            x: clampVal(anchor[0] + Math.cos(fa) * fd, ox + 18, ox + CELL_SIZE - 18),
            y: clampVal(anchor[1] + Math.sin(fa) * fd, oy + 18, oy + CELL_SIZE - 28),
            r: 5.0 + rng.random() * 3.4,
            white: cell === 3 ? rng.random() < 0.62 : rng.random() < 0.16,
          });
        }
      }
    }

    leaves.sort((a, b) => a.z - b.z);
    for (const lf of leaves) {
      if (isOleander) {
        paintLanceLeaf(ctx, lf.x, lf.y, lf.a, lf.L, lf.W, ['#1a2b15', '#344c24'], ['#435737', '#667b54'], lf.under, rng, 'lance');
      } else if (lf.dry) {
        paintLanceLeaf(ctx, lf.x, lf.y, lf.a, lf.L, lf.W, ['#574e2c', '#7c7042'], ['#79704c', '#988f6a'], lf.under, rng, 'ovate');
      } else {
        paintLanceLeaf(ctx, lf.x, lf.y, lf.a, lf.L, lf.W, ['#212e16', '#445529'], ['#566348', '#79856a'], lf.under, rng, 'ovate');
      }
    }
    for (const fl of flowers) {
      paintOleanderBlossom(ctx, fl.x, fl.y, fl.r, fl.white, rng);
    }
    ctx.restore();
  }

  return finalizeCanvasAtlas(cv, 'athens-garrigue-oleander-atlas');
}

/**
 * 5. Ground-Level Clutter Atlas (512x512, 2x2 cells):
 *    Cell 0: Dry golden Mediterranean summer grass tuft (wild oats, ochre arching blades)
 *    Cell 1: Green-gold paving-seam grass & broadleaf weed rosette
 *    Cell 2: Wild Attic thyme / phrygana herb cushion with delicate lavender-blue wildflowers
 *    Cell 3: Tall dry Mediterranean roadside weeds & fennel stalks
 */
function createGroundClutterAtlas() {
  const cv = makeCanvas(ATLAS_SIZE);
  const ctx = cv.getContext('2d');
  const rng = new RNG('athens-ground-clutter-atlas-v1');

  for (let cell = 0; cell < 4; cell++) {
    const ox = (cell % 2) * CELL_SIZE;
    const oy = Math.floor(cell / 2) * CELL_SIZE;
    ctx.save();
    ctx.beginPath();
    ctx.rect(ox + 2, oy + 2, CELL_SIZE - 4, CELL_SIZE - 4);
    ctx.clip();

    const bx = ox + CELL_SIZE * 0.5;
    const by = oy + CELL_SIZE - 4;

    if (cell === 0 || cell === 1) {
      // Arching grass blades radiating from a shadowed root crown
      const isSeam = cell === 1;
      const nBlades = isSeam ? 34 : 42;
      ctx.lineCap = 'round';
      for (let i = 0; i < nBlades; i++) {
        const u = ((i + rng.random() * 0.8) / nBlades) * 2 - 1;
        const sx = bx + u * (isSeam ? 52 : 44) + (rng.random() - 0.5) * 14;
        const sy = by;
        const len = CELL_SIZE * (isSeam ? (0.38 + rng.random() * 0.44) : (0.50 + rng.random() * 0.42)) * (1 - 0.25 * Math.abs(u));
        const lean = u * (0.72 + rng.random() * 0.42) + (rng.random() - 0.5) * 0.3;
        const cx = sx + Math.sin(lean * 0.65) * len * 0.58;
        const cy = sy - Math.cos(lean * 0.55) * len * 0.64;
        const ex = sx + Math.sin(lean * 1.15) * len * 0.96;
        const ey = sy - Math.cos(lean * 0.88) * len * 0.88 + Math.abs(lean) * 18;

        const dry = isSeam ? rng.random() < 0.42 : rng.random() < 0.78;
        const baseCol = dry ? '#5a4924' : '#2a3918';
        const tipCol = dry ? '#c7a95f' : '#6f7e39';
        const grad = ctx.createLinearGradient(sx, sy, ex, ey);
        grad.addColorStop(0, mixHex(baseCol, '#2e2412', 0.35, (rng.random() - 0.5) * 0.14));
        grad.addColorStop(0.55, mixHex(baseCol, tipCol, 0.55, (rng.random() - 0.5) * 0.16));
        grad.addColorStop(1, mixHex(baseCol, tipCol, 1.0, (rng.random() - 0.5) * 0.16));

        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.6 + rng.random() * 2.4;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(cx, cy, ex, ey);
        ctx.stroke();

        // Delicate wild oat seed head on tall golden blades
        if (dry && rng.random() < 0.32 && len > CELL_SIZE * 0.62) {
          ctx.fillStyle = mixHex('#b89a52', '#dec57c', rng.random(), 0);
          for (let s = 0; s < 3; s++) {
            const t = 0.82 + s * 0.07;
            const px = (1 - t) * (1 - t) * sx + 2 * (1 - t) * t * cx + t * t * ex;
            const py = (1 - t) * (1 - t) * sy + 2 * (1 - t) * t * cy + t * t * ey;
            ctx.beginPath();
            ctx.ellipse(px + (s - 1) * 3, py, 2.2, 5.2, lean + 0.3, 0, TAU);
            ctx.fill();
          }
        }
      }
      // Broadleaf weed rosette at base of cell 1
      if (isSeam) {
        for (let k = 0; k < 10; k++) {
          const ang = -1.2 + (k / 9) * 2.4 + (rng.random() - 0.5) * 0.25;
          paintLanceLeaf(ctx, bx + (rng.random() - 0.5) * 56, by - 4, ang, 34 + rng.random() * 22, 9 + rng.random() * 5, ['#213215', '#425b26'], ['#475b34', '#6d7f50'], rng.random() < 0.3, rng, 'ovate');
        }
      }
    } else if (cell === 2) {
      // Wild Attic thyme & blue-lavender Mediterranean wildflowers (inspired by AC Odyssey Parthenon foreground!)
      const nStems = 16;
      ctx.lineCap = 'round';
      const tips = [];
      for (let s = 0; s < nStems; s++) {
        const u = ((s + 0.5) / nStems) * 2 - 1;
        let x = bx + u * 54;
        let y = by;
        let a = u * 0.88 + (rng.random() - 0.5) * 0.3;
        const len = CELL_SIZE * (0.42 + (1 - Math.abs(u) * 0.35) * 0.38);
        const pts = [[x, y]];
        for (let k = 0; k < 4; k++) {
          a += (rng.random() - 0.5) * 0.3;
          x = clampVal(x + Math.sin(a) * (len / 4), ox + 18, ox + CELL_SIZE - 18);
          y = Math.max(oy + 22, y - Math.cos(a) * (len / 4));
          pts.push([x, y]);
        }
        ctx.strokeStyle = '#4e4332';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
        ctx.stroke();

        for (let k = 1; k < pts.length; k++) {
          const [x0, y0] = pts[k - 1];
          const [x1, y1] = pts[k];
          const ang = Math.atan2(x1 - x0, -(y1 - y0));
          for (const side of [-1, 1]) {
            paintLanceLeaf(ctx, x1, y1, ang + side * (0.45 + rng.random() * 0.5), 14 + rng.random() * 10, 5.5, ['#25361d', '#495b38'], ['#5c6c52', '#7e8e72'], rng.random() < 0.35, rng, 'ovate');
          }
        }
        tips.push(pts[pts.length - 1]);
      }
      // Delicate violet-blue & creamy Mediterranean wildflower clusters on tips
      for (const [fx, fy] of tips) {
        if (rng.random() < 0.72) {
          const nF = 2 + rng.int(0, 2);
          for (let f = 0; f < nF; f++) {
            const px = fx + (rng.random() - 0.5) * 16;
            const py = fy + (rng.random() - 0.5) * 14;
            const r = 4.5 + rng.random() * 3.5;
            ctx.fillStyle = rng.random() < 0.72 ? mixHex('#6677b8', '#9aa8e0', rng.random(), 0) : '#e5d9b6';
            for (let p = 0; p < 5; p++) {
              const pa = (p / 5) * TAU;
              ctx.beginPath();
              ctx.ellipse(px + Math.cos(pa) * r * 0.65, py + Math.sin(pa) * r * 0.65, r * 0.48, r * 0.32, pa, 0, TAU);
              ctx.fill();
            }
            ctx.fillStyle = '#d4b450';
            ctx.beginPath();
            ctx.arc(px, py, r * 0.28, 0, TAU);
            ctx.fill();
          }
        }
      }
    } else {
      // Cell 3: Tall dry Attic weeds & wild fennel/herb shoots
      const nStems = 12;
      ctx.lineCap = 'round';
      for (let s = 0; s < nStems; s++) {
        const u = ((s + 0.5) / nStems) * 2 - 1;
        let x = bx + u * 40;
        let y = by;
        let a = u * 0.65 + (rng.random() - 0.5) * 0.22;
        const len = CELL_SIZE * (0.56 + (1 - Math.abs(u) * 0.4) * 0.32);
        const pts = [[x, y]];
        for (let k = 0; k < 5; k++) {
          a += (rng.random() - 0.5) * 0.24;
          x = clampVal(x + Math.sin(a) * (len / 5), ox + 16, ox + CELL_SIZE - 16);
          y = Math.max(oy + 18, y - Math.cos(a) * (len / 5));
          pts.push([x, y]);
        }
        const dry = rng.random() < 0.55;
        ctx.strokeStyle = dry ? '#6c5a32' : '#3a4923';
        ctx.lineWidth = 3.0;
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
        ctx.stroke();

        for (let k = 1; k < pts.length; k++) {
          const [px, py] = pts[k];
          for (const side of [-1, 1]) {
            paintLanceLeaf(ctx, px, py, a + side * (0.4 + rng.random() * 0.6), 20 + rng.random() * 14, 6.2,
              dry ? ['#64542a', '#9c8647'] : ['#243417', '#4a5f28'],
              dry ? ['#8c7a48', '#b7a368'] : ['#52633d', '#75875a'],
              rng.random() < 0.3, rng, 'lance');
          }
        }
      }
    }
    ctx.restore();
  }

  return finalizeCanvasAtlas(cv, 'athens-ground-clutter-atlas');
}

/** Paint a 3-lobed or 5-lobed Mediterranean Ivy leaf (Hedera helix) with pale veins. */
function paintIvyLeaf(ctx, x, y, ang, size, pal, rng) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.beginPath();
  // Classic pointed Hedera helix 3-lobed silhouette pointing downward (+Y)
  ctx.moveTo(0, -size * 0.12);
  ctx.bezierCurveTo(size * 0.42, -size * 0.32, size * 0.92, -size * 0.05, size * 0.78, size * 0.36);
  ctx.bezierCurveTo(size * 0.55, size * 0.42, size * 0.42, size * 0.55, size * 0.38, size * 0.62);
  ctx.bezierCurveTo(size * 0.25, size * 0.85, size * 0.12, size * 1.05, 0, size * 1.18);
  ctx.bezierCurveTo(-size * 0.12, size * 1.05, -size * 0.25, size * 0.85, -size * 0.38, size * 0.62);
  ctx.bezierCurveTo(-size * 0.42, size * 0.55, -size * 0.55, size * 0.42, -size * 0.78, size * 0.36);
  ctx.bezierCurveTo(-size * 0.92, -size * 0.05, -size * 0.42, -size * 0.32, 0, -size * 0.12);
  ctx.closePath();

  const j = (rng.random() - 0.5) * 0.22;
  const grad = ctx.createLinearGradient(0, -size * 0.15, 0, size * 1.15);
  grad.addColorStop(0, mixHex(pal[0], pal[1], 0.15, j));
  grad.addColorStop(0.55, mixHex(pal[0], pal[1], 0.62, j));
  grad.addColorStop(1, mixHex(pal[0], pal[1], 1.0, j + 0.06));
  ctx.fillStyle = grad;
  ctx.fill();

  // Signature pale Hedera helix veins
  ctx.strokeStyle = 'rgba(155, 178, 108, 0.34)';
  ctx.lineWidth = Math.max(0.7, size * 0.065);
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(0, size * 0.98);
  ctx.moveTo(0, size * 0.08); ctx.lineTo(size * 0.58, size * 0.32);
  ctx.moveTo(0, size * 0.08); ctx.lineTo(-size * 0.58, size * 0.32);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(8, 16, 5, 0.35)';
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.restore();
}

/**
 * 6. Cascading Mediterranean Ivy Curtain Atlas (512x512, 2x2 cells):
 *    Airy, lacy hanging dark-emerald Hedera helix vine tendrils with natural open gaps between strands
 *    (draping downward from top edge v=1 -> v=0, matching delicate vines in media/shot5.jpg & shot2.jpg!).
 */
function createIvyCurtainAtlas() {
  const cv = makeCanvas(ATLAS_SIZE);
  const ctx = cv.getContext('2d');
  const rng = new RNG('athens-ivy-curtain-atlas-v2');

  const darkPal = ['#0c1909', '#192f12'];
  const midPal = ['#182d11', '#314f1d'];
  const youngPal = ['#2e4d1b', '#56762c'];

  for (let cell = 0; cell < 4; cell++) {
    const ox = (cell % 2) * CELL_SIZE;
    const oy = Math.floor(cell / 2) * CELL_SIZE;
    ctx.save();
    ctx.beginPath();
    ctx.rect(ox + 2, oy + 2, CELL_SIZE - 4, CELL_SIZE - 4);
    ctx.clip();

    // 4 slender ragged hanging vine streamers with 70% transparent stone gaps between them (media/shot5.jpg!)
    const nStrands = 4;
    const allLeaves = [];
    ctx.lineCap = 'round';

    for (let s = 0; s < nStrands; s++) {
      const u = ((s + 0.5 + (rng.random() - 0.5) * 0.35) / nStrands) * 2 - 1;
      const env = Math.pow(Math.max(0.18, 1 - Math.abs(u) * 0.65), 0.7);
      const isLong = (s === 1 || s === 2);
      const drop = CELL_SIZE * env * (isLong ? (0.78 + rng.random() * 0.16) : (0.28 + rng.random() * 0.42));
      let x = ox + CELL_SIZE * 0.5 + u * CELL_SIZE * 0.42;
      let y = oy + 4;
      const steps = Math.max(5, Math.round(drop / 16));
      const pts = [[x, y]];
      for (let k = 1; k <= steps; k++) {
        x = clampVal(x + (rng.random() - 0.5) * 14, ox + 16, ox + CELL_SIZE - 16);
        y = oy + 4 + (k / steps) * drop;
        pts.push([x, y]);
      }

      ctx.strokeStyle = '#363022';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
      ctx.stroke();

      // Delicate alternating crisp small Hedera leaves with generous stone gaps between tendrils
      for (let k = 0; k < pts.length; k++) {
        const t = k / Math.max(1, pts.length - 1);
        const [px, py] = pts[k];
        const side = (k % 2 === 0 ? 1 : -1);
        for (let c = 0; c < 2; c++) {
          const lx = clampVal(px + side * (c === 0 ? 7 : -6) + (rng.random() - 0.5) * 8, ox + 12, ox + CELL_SIZE - 12);
          const ly = clampVal(py + (rng.random() - 0.5) * 10, oy + 6, oy + CELL_SIZE - 14);
          const sz = (6.8 + rng.random() * 5.2) * (1.06 - 0.34 * t);
          const z = rng.random();
          const isYoung = t > 0.72 && rng.random() < 0.45;
          allLeaves.push({
            x: lx,
            y: ly,
            ang: (rng.random() - 0.5) * 1.1,
            sz,
            z,
            pal: isYoung ? youngPal : z < 0.42 ? darkPal : midPal,
          });
        }
      }
    }

    allLeaves.sort((a, b) => a.z - b.z);
    for (const lf of allLeaves) {
      paintIvyLeaf(ctx, lf.x, lf.y, lf.ang, lf.sz, lf.pal, rng);
    }
    ctx.restore();
  }

  return finalizeCanvasAtlas(cv, 'athens-ivy-curtain-atlas');
}

// ════════════════════════════════════════════════════════════════════════════
// 3. WEBGPU + TSL BOTANICAL MATERIALS (BARK & ALPHA-CUTOUT VOLUMETRIC FOLIAGE)
// ════════════════════════════════════════════════════════════════════════════

function createBarkMaterial(species) {
  const specs = {
    olive: { a: 0x5c554a, b: 0x3b352d, crack: 0x1c1814, lichen: 0x8d8974, rough: 0.92, scaleY: 1.6 },
    cypress: { a: 0x544538, b: 0x382d24, crack: 0x1a1410, lichen: 0x7e7865, rough: 0.90, scaleY: 0.85 },
    plane: { a: 0x9b927f, b: 0x676050, crack: 0x3e3a2f, lichen: 0xbcb5a2, rough: 0.84, scaleY: 1.2 }, // Mottled peeling Platanus bark
    shrub: { a: 0x4b4034, b: 0x322a21, crack: 0x1a1511, lichen: 0x76725e, rough: 0.92, scaleY: 2.2 },
  };
  const sp = specs[species] || specs.olive;

  const mat = new THREE.MeshStandardNodeMaterial({
    roughness: sp.rough,
    metalness: 0.0,
    vertexColors: true,
  });
  mat.name = `athens-bark-${species}`;

  const wp = positionWorld;
  const f1 = mx_fractal_noise_float(vec3(wp.x.mul(3.8), wp.y.mul(sp.scaleY), wp.z.mul(3.8)), 3, 2.0, 0.5).mul(0.5).add(0.5);
  const f2 = mx_noise_float(vec3(wp.x.mul(12.0), wp.y.mul(sp.scaleY * 2.5), wp.z.mul(12.0))).mul(0.5).add(0.5);
  const furrow = smoothstep(0.22, 0.56, f1.mul(0.7).add(f2.mul(0.3)));
  const lichen = smoothstep(0.66, 0.84, mx_noise_float(wp.mul(2.1).add(float(13.7))).mul(0.5).add(0.5));

  let col = mix(color(sp.b), color(sp.a), smoothstep(0.28, 0.78, f1));
  col = mix(color(sp.crack), col, furrow);
  col = mix(col, color(sp.lichen), lichen.mul(species === 'plane' ? 0.55 : 0.28));

  mat.colorNode = col;
  mat.roughnessNode = clamp(float(sp.rough).add(f2.sub(0.5).mul(0.14)), 0.72, 0.98);
  return mat;
}

/**
 * WebGPU MeshStandardNodeMaterial for alpha-cutout botanical foliage cards:
 *   - Uses standard map * vertexColors * instanceColor pipeline (no colorNode override!)
 *   - alphaTest: 0.42 + DoubleSide for crisp botanical cutouts & clean CSM shadows
 *   - Volumetric un-flipped bent crown normals via `normalViewGeometry` (zero X-card black seams!)
 *   - Subtle warm Attic limestone ground bounce + backlit Mediterranean sun translucency
 */
function createFoliageMaterial(map, { name, tint = 0xffffff, roughness = 0.78, trans = 0.24, bounceAmt = 0.14 } = {}) {
  const mat = new THREE.MeshStandardNodeMaterial({
    color: tint,
    map,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    vertexColors: true,
    roughness,
    metalness: 0.0,
  });
  mat.name = name || 'athens-foliage-card';

  // Keep bent crown normals coherent on both sides of double-sided cards
  mat.normalNode = normalViewGeometry;

  // Warm ground bounce + subtle backlit sunlight translucency
  const wp = positionWorld;
  const wn = normalize(normalWorldGeometry);
  const viewDir = normalize(cameraPosition.sub(wp));
  const texRgb = texture(map).rgb;

  const downMask = clamp(float(0.5).sub(wn.y.mul(0.5)), 0.0, 1.0);
  const groundBounce = texRgb.mul(color(0x6e5c42)).mul(downMask.mul(bounceAmt).add(bounceAmt * 0.35));

  const backSun = pow(clamp(dot(viewDir.negate(), SKY_UNIFORMS.sunDir), 0.0, 1.0), float(4.0));
  const rim = float(1.0).sub(abs(dot(wn, viewDir)));
  const translucency = texRgb.mul(SKY_UNIFORMS.sunColor).mul(backSun.mul(rim.mul(0.6).add(0.4)).mul(trans));

  mat.emissiveNode = groundBounce.add(translucency);
  return mat;
}

// ════════════════════════════════════════════════════════════════════════════
// 4. 3D MULTI-BRANCH TRUNKS + CLUSTERED/CROSSED FOLIAGE CROWN GEOMETRIES
// ════════════════════════════════════════════════════════════════════════════

/**
 * Build Mediterranean Olive Tree (Olea europaea) — gnarled multi-branch trunk + spreading silvery-olive crown.
 * Nominal dimensions: height ~4.8m, crown diameter ~5.8m. Optimized (~260 tris/tree) for 60 FPS WebGPU.
 */
function buildOliveGeometries() {
  const rng = new RNG('athens-olive-geo-v3');
  const woodParts = [];
  const crownCenter = [0.05, 3.05, 0.0];
  const crownRX = 2.90;
  const crownRY = 1.65;
  const clusterPts = [];

  // Root-sunk gnarled split trunk (extends -0.7m below 0 so it seats cleanly on sloped Attica hills)
  const trunkH = 1.55;
  const trunkPts = [];
  const trunkRads = [];
  for (let i = 0; i <= 5; i++) {
    const t = i / 5;
    const y = -0.7 + (trunkH + 0.7) * t;
    trunkPts.push([
      Math.sin(t * 3.1) * 0.14 + (t - 0.5) * 0.08,
      y,
      Math.cos(t * 2.4) * 0.12,
    ]);
    trunkRads.push(lerpVal(0.42, 0.25, Math.pow(t, 0.65)) * (i === 0 ? 1.2 : 1.0));
  }
  woodParts.push(buildBranchTube(trunkPts, trunkRads, {
    radial: 5, gnarl: 1.0, twist: 1.6, seed: 1,
    colorFn: (t) => [lerpVal(0.75, 0.92, t), lerpVal(0.75, 0.92, t), lerpVal(0.75, 0.92, t)],
    cap: false,
  }));

  // 4 crooked spreading primary limbs + 4 secondary forked boughs
  const topP = trunkPts[trunkPts.length - 1];
  const nLimbs = 4;
  for (let l = 0; l < nLimbs; l++) {
    const az = (l / nLimbs) * TAU + rng.range(-0.28, 0.28);
    const elev = rng.range(0.56, 0.92);
    const len = rng.range(1.95, 2.60);
    const dir = v3.norm([Math.cos(az) * Math.sin(elev), Math.cos(elev), Math.sin(az) * Math.sin(elev)]);
    const pts = [topP];
    const rads = [0.16];
    let cur = topP;
    let d = dir;
    for (let s = 1; s <= 3; s++) {
      d = v3.norm(v3.add(d, [rng.range(-0.18, 0.18), rng.range(-0.04, 0.16), rng.range(-0.18, 0.18)]));
      cur = v3.mad(cur, d, len / 3);
      pts.push(cur);
      rads.push(lerpVal(0.16, 0.055, s / 3));
    }
    woodParts.push(buildBranchTube(pts, rads, {
      radial: 4, gnarl: 0.6, twist: 1.0, seed: l + 10,
      colorFn: (t) => [lerpVal(0.86, 0.68, t), lerpVal(0.86, 0.68, t), lerpVal(0.86, 0.68, t)],
    }));
    clusterPts.push({ p: pts[pts.length - 1], r: 1.38, outer: true });

    const base = pts[2];
    const sAz = az + (l % 2 === 0 ? 0.68 : -0.68) + rng.range(-0.2, 0.2);
    const sd = v3.norm([Math.cos(sAz) * 0.86, rng.range(0.32, 0.62), Math.sin(sAz) * 0.86]);
    const slen = rng.range(1.15, 1.55);
    const tip = v3.mad(base, sd, slen);
    woodParts.push(buildBranchTube([base, tip], [0.075, 0.028], { radial: 3, seed: l * 7 + 1 }));
    clusterPts.push({ p: tip, r: 1.28, outer: true });
  }

  // Fill irregular Mediterranean olive dome with lush outer pads + 3 dark interior depth pads
  for (let i = 0; i < 10; i++) {
    const az = (i / 10) * TAU + rng.range(-0.22, 0.22);
    const elev = rng.range(-0.18, 0.76);
    const rad = rng.range(0.58, 0.98);
    const lobe = 1 + 0.18 * Math.sin(az * 3 + 0.8);
    const p = [
      crownCenter[0] + Math.cos(az) * Math.cos(elev) * crownRX * rad * lobe,
      crownCenter[1] + Math.sin(elev) * crownRY * rad,
      crownCenter[2] + Math.sin(az) * Math.cos(elev) * crownRX * rad * lobe,
    ];
    clusterPts.push({ p, r: rng.range(1.28, 1.58), outer: true });
  }
  clusterPts.push({ p: [0.1, crownCenter[1] + crownRY * 0.72, -0.15], r: 1.58, outer: true });
  clusterPts.push({ p: [-0.45, crownCenter[1] - 0.12, 0.35], r: 1.55, outer: false });
  clusterPts.push({ p: [0.42, crownCenter[1] - 0.18, -0.35], r: 1.55, outer: false });

  const bentAt = (p) => v3.norm([
    (p[0] - crownCenter[0]) / crownRX,
    (p[1] - crownCenter[1]) / crownRY + 0.25,
    (p[2] - crownCenter[2]) / crownRX,
  ]);
  const depthAO = (p) => {
    const dx = (p[0] - crownCenter[0]) / crownRX;
    const dy = (p[1] - crownCenter[1]) / crownRY;
    const dz = (p[2] - crownCenter[2]) / crownRX;
    const d = Math.hypot(dx, dy, dz);
    return clampVal(0.32 + 0.68 * smoothstepVal(0.22, 1.0, d) * (0.64 + 0.36 * smoothstepVal(-0.8, 0.7, dy)), 0.24, 1.06);
  };

  // Emit dense crossed spray cards for lush dappled olive canopy
  const cells = [0, 1, 2, 3].map((c) => atlasCellUV(c));
  const pb = new PartBuilder();
  for (const cl of clusterPts) {
    const bn = bentAt(cl.p);
    const nCards = cl.outer ? 3 : 2;
    for (let c = 0; c < nCards; c++) {
      const up = v3.norm(v3.add(v3.mul(bn, 0.56), [rng.range(-0.55, 0.55), rng.range(0.25, 0.85), rng.range(-0.55, 0.55)]));
      const side = rotAxis(perpVec(up), up, (c / nCards) * Math.PI + rng.range(-0.35, 0.35));
      const sz = cl.r * rng.range(1.66, 2.06);
      const org = v3.mad(cl.p, up, -sz * 0.45);
      const rect = cells[rng.int(0, 3)];
      const clTint = rng.range(0.88, 1.08) * (cl.outer ? 1.0 : 0.62);
      emitFoliageCard(
        pb,
        org,
        up,
        side,
        sz * 1.04,
        sz,
        rect,
        (q) => v3.norm(v3.add(v3.mul(bentAt(q), 0.72), v3.mul(v3.norm(v3.sub(q, cl.p)), 0.38))),
        (q, t) => {
          const ao = depthAO(q) * lerpVal(0.72, 1.08, t) * clTint;
          return [ao * 0.96, ao * 0.98, ao * 0.94];
        },
        0.0,
        rng.chance(0.5),
      );
    }
  }

  return {
    trunkGeo: mergeParts(woodParts),
    foliageGeo: pb.toGeometry(),
  };
}

/**
 * Build Shaggy Mediterranean Cypress (Cupressus sempervirens 'Stricta') — iconic dark-emerald
 * flame-on-flame silhouette matching media/shot5.jpg & media/shot2.jpg!
 * Nominal height ~14.0m, max radius ~1.12m. Optimized (~210 tris/tree) for 60 FPS WebGPU.
 */
function buildCypressGeometries() {
  const rng = new RNG('athens-cypress-geo-v3');
  const woodParts = [];
  const H = 14.8;
  const y0 = 0.72;
  const Hf = H - y0;
  const Rmax = 1.04;

  const axisAt = (u) => {
    const y = y0 + u * Hf;
    const bend = Math.pow(Math.max(0, (u - 0.55) / 0.45), 2.1);
    return [
      0.16 * u + 0.36 * bend + 0.08 * Math.sin(u * 6.5),
      y,
      -0.10 * u + 0.20 * bend + 0.06 * Math.cos(u * 5.2),
    ];
  };

  // Authentic narrow flame profile (widest at u=0.22, gentle organic bulges, sharp spire tip)
  const profAt = (u) => {
    if (u <= 0) return Rmax * 0.52;
    if (u >= 1) return 0.02;
    const uMax = 0.22;
    let f;
    if (u < uMax) {
      f = 0.52 + 0.48 * Math.pow(Math.sin(0.5 * Math.PI * (u / uMax)), 0.72);
    } else {
      const t = (u - uMax) / (1 - uMax);
      f = Math.pow(1 - t, 0.92) * (1 + 0.32 * t * (1 - t));
    }
    f *= 1 + 0.11 * Math.sin(u * 13.5 + 0.7) + 0.06 * Math.cos(u * 23.0);
    return Rmax * f;
  };

  // Fibrous trunk extending -0.8m underground up into lower-mid crown spine
  const trunkPts = [];
  const trunkRads = [];
  for (let i = 0; i <= 5; i++) {
    const t = i / 5;
    const y = -0.8 + (H * 0.78 + 0.8) * t;
    const u = clampVal((y - y0) / Hf, 0, 1);
    const ax = axisAt(u);
    const k = y > 0 ? 1 : 0;
    trunkPts.push([ax[0] * k, y, ax[2] * k]);
    trunkRads.push(lerpVal(0.24, 0.04, Math.pow(t, 0.75)) * (i === 0 ? 1.3 : 1));
  }
  woodParts.push(buildBranchTube(trunkPts, trunkRads, {
    radial: 5, gnarl: 0.35, twist: 0.5, seed: 42,
    colorFn: (t) => [lerpVal(0.82, 0.38, t), lerpVal(0.80, 0.38, t), lerpVal(0.76, 0.36, t)],
  }));

  const cells = [0, 1, 2, 3].map((c) => atlasCellUV(c));
  const pb = new PartBuilder();

  const envNormal = (th, u) => {
    const e = 0.02;
    const dr = (profAt(Math.min(1, u + e)) - profAt(Math.max(0, u - e))) / (2 * e * Hf);
    return v3.norm([Math.cos(th), -dr + 0.12, Math.sin(th)]);
  };

  // Shaggy tiered flame tufts (~74 crossed/tiered cards = ~148 tris/cypress — lush from every angle!)
  const emitRingLayer = ({ uStart, uEnd, vStep, rMult, cardScale, aroundScale, aoBase, aoTip, crossed }) => {
    let u = uStart;
    let ring = 0;
    while (u < uEnd) {
      const r = profAt(u);
      const tuftW = lerpVal(0.68, 1.24, clampVal(r / Rmax, 0, 1)) * cardScale;
      const tuftH = tuftW * rng.range(1.85, 2.35);
      const count = Math.max(3, Math.round((TAU * Math.max(r * rMult, 0.16)) / (tuftW * aroundScale)));
      const phase = ring * 1.22 + rng.range(0, 0.45);

      for (let i = 0; i < count; i++) {
        const th = phase + ((i + rng.range(-0.28, 0.28)) / count) * TAU;
        const uu = clampVal(u + rng.range(-0.22, 0.22) * (tuftH / Hf), 0.0, 0.96);
        const axP = axisAt(uu);
        const lump = 1 + 0.20 * Math.sin(th * 3 + uu * 14);
        const rr = profAt(uu) * rMult * lump * rng.range(0.86, 1.14);
        const radial = [Math.cos(th), 0, Math.sin(th)];
        const tang = [-radial[2], 0, radial[0]];
        const cPos = [axP[0] + radial[0] * rr, axP[1], axP[2] + radial[2] * rr];
        const en = envNormal(th, uu);

        // Tuft leans mostly up and gently outward like a real shaggy cypress flame
        let up = v3.norm(v3.mad([0, 1, 0], radial, 0.16 + Math.max(0, en[1]) * 0.52 + rng.range(-0.06, 0.12)));
        up = rotAxis(up, radial, rng.range(-0.18, 0.18));

        const nC = crossed ? 2 : 1;
        const rndTint = rng.range(0.84, 1.14);
        for (let c = 0; c < nC; c++) {
          const rotA = c === 0 ? rng.range(-0.22, 0.22) : (rng.chance(0.5) ? 1 : -1) * rng.range(0.88, 1.25);
          const side = rotAxis(tang, up, rotA);
          const cw = tuftW * (c === 0 ? 1.25 : 1.08) * rng.range(0.92, 1.12);
          const ch = tuftH * (c === 0 ? 1.18 : 1.04) * rng.range(0.92, 1.12);
          const org = v3.mad(cPos, up, -ch * 0.42);
          const rect = cells[rng.int(0, 3)];
          emitFoliageCard(
            pb,
            org,
            up,
            side,
            cw,
            ch,
            rect,
            (q) => {
              const qd = v3.sub(q, cPos);
              const qn = v3.len(qd) > 1e-4 ? v3.norm(qd) : en;
              return v3.norm(v3.add(v3.mul(en, 0.65), v3.mul(qn, 0.42)));
            },
            (q, t) => {
              const heightK = clampVal((q[1] - y0) / Hf, 0, 1);
              const ao = lerpVal(aoBase, aoTip, Math.pow(t, 0.85)) * (0.74 + 0.30 * heightK) * rndTint;
              return [ao * lerpVal(0.90, 1.10, t), ao * lerpVal(0.96, 1.06, t), ao * lerpVal(0.94, 0.82, t)];
            },
            0.0,
            rng.chance(0.5),
          );
        }
      }
      u += (tuftW * vStep) / Hf;
      ring++;
    }
  };

  // Inner dark shadow core cards
  emitRingLayer({ uStart: 0.0, uEnd: 0.92, vStep: 1.55, rMult: 0.55, cardScale: 1.24, aroundScale: 1.25, aoBase: 0.24, aoTip: 0.46, crossed: false });
  // Outer ragged flame tufts (fuller layered cypress silhouette matching shot5.jpg!)
  emitRingLayer({ uStart: 0.0, uEnd: 0.96, vStep: 1.24, rMult: 0.96, cardScale: 1.12, aroundScale: 1.08, aoBase: 0.46, aoTip: 1.02, crossed: true });

  // Narrow spiky spire finial at the very top of the cypress
  const tipP = axisAt(0.91);
  const tipUp = v3.norm([0.09, 1.0, 0.05]);
  const tipSide = perpVec(tipUp);
  for (let c = 0; c < 3; c++) {
    const sd = rotAxis(tipSide, tipUp, (c / 3) * Math.PI);
    emitFoliageCard(
      pb,
      v3.mad(tipP, tipUp, -0.35),
      tipUp,
      sd,
      0.86,
      2.1,
      cells[c % 4],
      () => tipUp,
      (q, t) => [lerpVal(0.66, 1.08, t), lerpVal(0.72, 1.06, t), lerpVal(0.64, 0.82, t)],
      0,
      c % 2 === 1,
    );
  }

  return {
    trunkGeo: mergeParts(woodParts),
    foliageGeo: pb.toGeometry(),
  };
}

/**
 * Build Hero Oriental Plane Tree (Platanus orientalis) — Cimon's Agora shade trees & Socrates'
 * Ilissos plane tree (Phaedrus). Broad sweeping boughs + lush palmate shade canopy (~12.2m tall, 11m wide).
 */
function buildPlaneGeometries() {
  const rng = new RNG('athens-plane-geo-v2');
  const woodParts = [];
  const crownCenter = [0.0, 7.6, 0.0];
  const crownRX = 5.4;
  const crownRY = 3.8;
  const pads = [];

  // Thick fluted trunk extending -0.9m underground to 3.4m fork
  const trunkPts = [];
  const trunkRads = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const y = -0.9 + 4.3 * t;
    trunkPts.push([Math.sin(t * 2.1) * 0.14, y, Math.cos(t * 1.9) * 0.10]);
    trunkRads.push(lerpVal(0.68, 0.42, Math.pow(t, 0.6)) * (i === 0 ? 1.25 : 1.0));
  }
  woodParts.push(buildBranchTube(trunkPts, trunkRads, {
    radial: 8, gnarl: 0.55, twist: 0.6, seed: 7,
    colorFn: (t) => [lerpVal(0.78, 0.96, t), lerpVal(0.78, 0.96, t), lerpVal(0.76, 0.94, t)],
    cap: false,
  }));

  const forkP = trunkPts[trunkPts.length - 1];
  // 5 grand primary boughs + central leader
  const boughs = 6;
  for (let b = 0; b < boughs; b++) {
    const isLeader = b === 0;
    const az = isLeader ? 0.4 : ((b - 1) / (boughs - 1)) * TAU + rng.range(-0.22, 0.22);
    const elev = isLeader ? 0.18 : rng.range(0.55, 0.92);
    const len = isLeader ? 5.2 : rng.range(4.4, 5.6);
    let d = v3.norm([Math.cos(az) * Math.sin(elev), Math.cos(elev), Math.sin(az) * Math.sin(elev)]);
    let cur = forkP;
    const pts = [cur];
    const rads = [isLeader ? 0.30 : 0.25];

    for (let s = 1; s <= 5; s++) {
      d = v3.norm(v3.add(d, [rng.range(-0.14, 0.14), isLeader ? 0.06 : rng.range(-0.08, 0.12), rng.range(-0.14, 0.14)]));
      cur = v3.mad(cur, d, len / 5);
      pts.push(cur);
      rads.push(lerpVal(rads[0], 0.08, s / 5));
    }
    woodParts.push(buildBranchTube(pts, rads, {
      radial: 6, gnarl: 0.35, seed: b * 13,
      colorFn: (t) => [lerpVal(0.92, 0.72, t), lerpVal(0.92, 0.72, t), lerpVal(0.90, 0.70, t)],
    }));
    pads.push({ p: pts[pts.length - 1], r: 2.15 });

    // 3 spreading secondary branches per bough
    for (let k = 0; k < 3; k++) {
      const origin = pts[2 + k];
      const sAz = az + (k - 1) * 0.72 + rng.range(-0.25, 0.25);
      const sd = v3.norm([Math.cos(sAz) * 0.88, rng.range(0.24, 0.65), Math.sin(sAz) * 0.88]);
      const slen = rng.range(2.0, 2.9);
      const mid = v3.mad(origin, sd, slen * 0.5);
      const tip = v3.mad(mid, v3.norm(v3.add(sd, [rng.range(-0.18, 0.18), 0.1, rng.range(-0.18, 0.18)])), slen * 0.5);
      woodParts.push(buildBranchTube([origin, mid, tip], [0.11, 0.07, 0.032], { radial: 4, seed: b * 31 + k }));
      pads.push({ p: tip, r: rng.range(1.75, 2.25) });
      pads.push({ p: mid, r: rng.range(1.45, 1.85) });
    }
  }

  // Additional upper sunlit dome pads so canopy casts lush broad shade
  for (let i = 0; i < 12; i++) {
    const az = (i / 12) * TAU + rng.range(-0.2, 0.2);
    const el = rng.range(0.05, 0.82);
    const rad = rng.range(0.6, 0.96);
    pads.push({
      p: [
        crownCenter[0] + Math.cos(az) * Math.cos(el) * crownRX * rad,
        crownCenter[1] + Math.sin(el) * crownRY * rad,
        crownCenter[2] + Math.sin(az) * Math.cos(el) * crownRX * rad,
      ],
      r: rng.range(1.7, 2.3),
    });
  }

  const bentAt = (p) => v3.norm([
    (p[0] - crownCenter[0]) / crownRX,
    (p[1] - crownCenter[1]) / crownRY + 0.28,
    (p[2] - crownCenter[2]) / crownRX,
  ]);
  const depthAO = (p) => {
    const d = Math.hypot(
      (p[0] - crownCenter[0]) / crownRX,
      (p[1] - crownCenter[1]) / crownRY,
      (p[2] - crownCenter[2]) / crownRX,
    );
    const dy = (p[1] - crownCenter[1]) / crownRY;
    return clampVal(0.36 + 0.64 * smoothstepVal(0.2, 1.0, d) * (0.65 + 0.35 * smoothstepVal(-0.8, 0.6, dy)), 0.28, 1.08);
  };

  const cells = [0, 1, 2, 3].map((c) => atlasCellUV(c));
  const pb = new PartBuilder();
  for (const pad of pads) {
    const bn = bentAt(pad.p);
    for (let c = 0; c < 3; c++) {
      const up = v3.norm(v3.add(v3.mul(bn, 0.62), [rng.range(-0.6, 0.6), rng.range(0.2, 0.85), rng.range(-0.6, 0.6)]));
      const side = rotAxis(perpVec(up), up, (c / 3) * Math.PI + rng.range(-0.35, 0.35));
      const sz = pad.r * rng.range(1.38, 1.78);
      const org = v3.mad(pad.p, up, -sz * 0.45);
      const tint = rng.range(0.9, 1.08);
      emitFoliageCard(
        pb,
        org,
        up,
        side,
        sz * 1.05,
        sz,
        cells[rng.int(0, 3)],
        (q) => v3.norm(v3.add(v3.mul(bentAt(q), 0.7), v3.mul(v3.norm(v3.sub(q, pad.p)), 0.4))),
        (q, t) => {
          const ao = depthAO(q) * lerpVal(0.72, 1.08, t) * tint;
          return [ao * 0.98, ao * 1.02, ao * 0.90];
        },
        rng.range(0.06, 0.14),
        rng.chance(0.5),
      );
    }
  }

  return {
    trunkGeo: mergeParts(woodParts),
    foliageGeo: pb.toGeometry(),
  };
}

/**
 * Build Mediterranean Garrigue Scrub or Flowering Oleander Bush geometry.
 * Multi-stem woody base + radiating crossed dome of alpha-cutout spray cards.
 */
function buildShrubGeometries(cellIndices, { seed, width = 2.0, height = 1.45, nCards = 14 } = {}) {
  const rng = new RNG(seed);
  const woodParts = [];
  const pb = new PartBuilder();
  const cells = cellIndices.map((c) => atlasCellUV(c));

  // Woody multi-stem root base (extends -0.45m below grade so cliff shrubs never float!)
  const nStems = 3;
  for (let s = 0; s < nStems; s++) {
    const az = (s / nStems) * TAU + rng.range(-0.35, 0.35);
    const out = width * rng.range(0.18, 0.32);
    const p0 = [Math.cos(az) * 0.08, -0.45, Math.sin(az) * 0.08];
    const p1 = [Math.cos(az) * out, height * rng.range(0.42, 0.56), Math.sin(az) * out];
    woodParts.push(buildBranchTube([p0, p1], [0.05, 0.02], { radial: 3, seed: s + 3 }));
  }

  const cc = [0, height * 0.44, 0];
  const rx = width * 0.5;
  const ry = height * 0.52;
  const bentAt = (p) => v3.norm([(p[0] - cc[0]) / rx, (p[1] - cc[1]) / ry + 0.35, (p[2] - cc[2]) / rx]);

  for (let i = 0; i < nCards; i++) {
    const golden = i * 2.399963 + rng.range(-0.2, 0.2);
    const frac = (i + 0.5) / nCards;
    const rad = Math.sqrt(frac) * rx * 0.85;
    const cx = Math.cos(golden) * rad;
    const cz = Math.sin(golden) * rad;
    const cy = lerpVal(height * 0.24, height * 0.04, frac);
    const outDir = v3.norm([cx * 0.9, height * 0.72, cz * 0.9]);
    const side = rotAxis(perpVec(outDir), outDir, rng.range(0, TAU));
    const ch = height * rng.range(0.78, 1.15);
    const cw = ch * rng.range(0.90, 1.14);
    const org = [cx * 0.55, cy - 0.12, cz * 0.55];
    const tint = rng.range(0.88, 1.10);

    emitFoliageCard(
      pb,
      org,
      outDir,
      side,
      cw,
      ch,
      cells[i % cells.length],
      (q) => bentAt(q),
      (q, t) => {
        const ao = lerpVal(0.54, 1.06, t) * tint;
        return [ao, ao, ao];
      },
      0.0,
      rng.chance(0.5),
    );
  }

  return {
    trunkGeo: mergeParts(woodParts),
    foliageGeo: pb.toGeometry(),
  };
}

/**
 * Build lightweight 4-card crossed Mediterranean ground grass/thyme/weed tuft geometry (~16 tris/tuft).
 * Root sinks -0.06m below Y=0 so tufts never float on slopes or uneven paving seams.
 */
function buildGroundTuftGeometry(cellIndices, { seed, width = 1.05, height = 0.72, nCards = 4 } = {}) {
  const rng = new RNG(seed);
  const pb = new PartBuilder();
  const cells = cellIndices.map((c) => atlasCellUV(c));

  for (let i = 0; i < nCards; i++) {
    const az = (i / nCards) * Math.PI + rng.range(-0.22, 0.22);
    const ox = (rng.random() - 0.5) * width * 0.22;
    const oz = (rng.random() - 0.5) * width * 0.22;
    const tilt = rng.range(0.06, 0.22);
    const up = v3.norm([Math.cos(az) * tilt, 1.0, Math.sin(az) * tilt]);
    const side = rotAxis(perpVec(up), up, az);
    const cw = width * rng.range(0.85, 1.18);
    const ch = height * rng.range(0.80, 1.20);
    const tint = rng.range(0.86, 1.12);
    emitFoliageCard(
      pb,
      [ox, -0.06, oz],
      up,
      side,
      cw,
      ch,
      cells[i % cells.length],
      (q) => v3.norm([q[0] * 0.6, 1.0, q[2] * 0.6]),
      (q, t) => {
        const ao = lerpVal(0.46, 1.06, t) * tint;
        return [ao, ao, ao];
      },
      0.08,
      rng.chance(0.5),
    );
  }
  return pb.toGeometry();
}

/**
 * Build airy 2-layer Cascading Mediterranean Ivy Curtain geometry (origin = top-center wall lip,
 * drapes downward along -Y and faces outward along +Z; 2 thin lacy sheets so stone shows through!).
 */
function buildIvyCurtainGeometry() {
  const rng = new RNG('athens-ivy-curtain-geo-v2');
  const pb = new PartBuilder();
  const cells = [0, 1, 2, 3].map((c) => atlasCellUV(c));

  const layers = [
    { x: 0.0, z: 0.10, w: 3.1, h: 2.95, cell: 0, bend: 0.05, ao: 0.88, rotY: 0.0 },
    { x: 0.25, z: 0.19, w: 2.1, h: 2.15, cell: 2, bend: 0.08, ao: 1.02, rotY: 0.10 },
  ];
  for (const ly of layers) {
    const up = [0, 1, 0];
    const side = [Math.cos(ly.rotY), 0, -Math.sin(ly.rotY)];
    const faceOut = [Math.sin(ly.rotY), 0.18, Math.cos(ly.rotY)];
    emitFoliageCard(
      pb,
      [ly.x, -ly.h + 0.08, ly.z],
      up,
      side,
      ly.w,
      ly.h,
      cells[ly.cell],
      () => v3.norm(faceOut),
      (q, t) => {
        const shade = lerpVal(0.86, 1.04, t) * ly.ao;
        return [shade, shade, shade];
      },
      ly.bend,
      rng.chance(0.5),
    );
  }

  return pb.toGeometry();
}

// ════════════════════════════════════════════════════════════════════════════
// 5. SPATIAL EXCLUSION & TOPOGRAPHIC PLACEMENT RULES (406 BCE ATHENS)
// ════════════════════════════════════════════════════════════════════════════

// Precompute rotated bounding boxes for every Class I monument so no tree clips architecture.
const MONUMENT_BOXES = Object.values(MONUMENTS_406BCE).map((m) => {
  const rot = bearingToRotY(m.bearingDeg || 0);
  const hw = (m.W || (m.radius ? m.radius * 2 : 30)) * 0.5;
  const hl = (m.L || m.D || (m.radius ? m.radius * 2 : 30)) * 0.5;
  return {
    cx: m.enu[0],
    cz: m.enu[1],
    cos: Math.cos(-rot),
    sin: Math.sin(-rot),
    hw,
    hl,
    maxR: Math.hypot(hw, hl),
  };
});

function isInsideMonumentFootprint(x, z, pad = 3.0) {
  for (const b of MONUMENT_BOXES) {
    const dx = x - b.cx;
    const dz = z - b.cz;
    const r = b.maxR + pad;
    if (dx * dx + dz * dz > r * r) continue;
    const lx = dx * b.cos - dz * b.sin;
    const lz = dx * b.sin + dz * b.cos;
    if (Math.abs(lx) < b.hw + pad && Math.abs(lz) < b.hl + pad) return true;
  }
  // Acropolis summit plateau paved precinct (keeps summit clear around Parthenon/Erechtheion/Propylaea)
  const adx = (x + 26) / 138;
  const adz = (z + 18) / 56;
  if (adx * adx + adz * adz < 1.0) return true;
  // Panathenaic West Ramp approach to Propylaea
  if (x > -235 && x < -140 && z > -55 && z < 8) return true;
  // Theatre of Dionysus wooden ikria auditorium
  if (Math.hypot(x - 95, z - 108) < 42 + pad) return true;
  // Pnyx Phase I auditorium bowl
  if (Math.hypot(x + 639, z + 7) < 40 + pad) return true;
  return false;
}

function isTooCloseToWallOrRoad(x, z, roadMargin = 4.0, wallMargin = 8.5) {
  if (distToPolylineWithTangent(x, z, THEMISTOCLEAN_WALL_RING, true).dist < wallMargin) return true;
  const road = queryNearestRoad(x, z);
  if (road.clearance < roadMargin) return true;
  return false;
}

function isInStreamBed(x, z, pad = 3.0) {
  if (distToPolylineWithTangent(x, z, ANCIENT_STREAMS.eridanos.pts).dist < ANCIENT_STREAMS.eridanos.width * 0.5 + pad) return true;
  if (distToPolylineWithTangent(x, z, ANCIENT_STREAMS.ilissos.pts).dist < ANCIENT_STREAMS.ilissos.width * 0.5 + pad) return true;
  return false;
}

/** Populate a paired trunk + foliage InstancedMesh from an array of placement transforms. */
function buildSpeciesPair(name, { trunkGeo, foliageGeo }, trunkMat, foliageMat, instances, { castFoliageShadow = true } = {}) {
  const count = instances.length;
  const group = new THREE.Group();
  group.name = name;
  if (count === 0) return group;

  const trunkIM = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
  const foliageIM = new THREE.InstancedMesh(foliageGeo, foliageMat, count);
  trunkIM.name = `${name}-trunks`;
  foliageIM.name = `${name}-foliage`;

  trunkIM.castShadow = false;
  trunkIM.userData.castShadow = false;
  trunkIM.receiveShadow = true;
  foliageIM.castShadow = castFoliageShadow;
  foliageIM.receiveShadow = true;
  foliageIM.userData.castShadow = castFoliageShadow;

  const dummy = new THREE.Object3D();
  const col = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const it = instances[i];
    dummy.position.set(it.x, it.y, it.z);
    dummy.rotation.set(it.tiltX || 0, it.yaw || 0, it.tiltZ || 0);
    dummy.scale.set(it.sx, it.sy, it.sx);
    dummy.updateMatrix();
    trunkIM.setMatrixAt(i, dummy.matrix);
    foliageIM.setMatrixAt(i, dummy.matrix);

    col.setRGB(it.cr, it.cg, it.cb);
    foliageIM.setColorAt(i, col);
  }
  trunkIM.instanceMatrix.needsUpdate = true;
  foliageIM.instanceMatrix.needsUpdate = true;
  if (foliageIM.instanceColor) foliageIM.instanceColor.needsUpdate = true;

  group.add(trunkIM);
  group.add(foliageIM);
  return group;
}

// ════════════════════════════════════════════════════════════════════════════
// 6. MASTER BUILDER: buildAtticaFlora()
// ════════════════════════════════════════════════════════════════════════════

export function buildAtticaFlora() {
  const root = new THREE.Group();
  root.name = 'attica-mediterranean-flora';

  // --- A. Generate 6 high-res 512x512 sRGB botanical alpha-cutout atlases ---
  const oliveAtlas = createOliveAtlas();
  const cypressAtlas = createCypressAtlas();
  const planeAtlas = createPlaneAtlas();
  const garrigueAtlas = createGarrigueOleanderAtlas();
  const groundClutterAtlas = createGroundClutterAtlas();
  const ivyCurtainAtlas = createIvyCurtainAtlas();

  // --- B. WebGPU + TSL materials (dark calibrated Mediterranean linear albedos) ---
  const oliveBarkMat = createBarkMaterial('olive');
  const cypressBarkMat = createBarkMaterial('cypress');
  const planeBarkMat = createBarkMaterial('plane');
  const shrubBarkMat = createBarkMaterial('shrub');

  const oliveFolMat = createFoliageMaterial(oliveAtlas, {
    name: 'athens-olive-foliage',
    tint: 0xbac0b2, // Authentic silvery Aegean sage-olive (never bright cartoon green in V3!)
    roughness: 0.76,
    trans: 0.22,
    bounceAmt: 0.12,
  });
  const cypressFolMat = createFoliageMaterial(cypressAtlas, {
    name: 'athens-cypress-foliage',
    tint: 0xd0d6c2, // Rich sunlit Mediterranean emerald tips over deep inner core (matching shot5.jpg!)
    roughness: 0.82,
    trans: 0.22,
    bounceAmt: 0.10,
  });
  const planeFolMat = createFoliageMaterial(planeAtlas, {
    name: 'athens-plane-foliage',
    tint: 0xbfc9a4, // Rich deep sunlit Attic river-shade plane leaves
    roughness: 0.70,
    trans: 0.26,
    bounceAmt: 0.13,
  });
  const garrigueFolMat = createFoliageMaterial(garrigueAtlas, {
    name: 'athens-garrigue-foliage',
    tint: 0xbebfae,
    roughness: 0.84,
    trans: 0.16,
    bounceAmt: 0.10,
  });
  const oleanderFolMat = createFoliageMaterial(garrigueAtlas, {
    name: 'athens-oleander-foliage',
    tint: 0xd4d0ca, // Keep rose-pink & creamy-white oleander blossoms crisp and true
    roughness: 0.74,
    trans: 0.20,
    bounceAmt: 0.12,
  });
  const grassTuftMat = createFoliageMaterial(groundClutterAtlas, {
    name: 'athens-ground-tufts',
    tint: 0xd0c6a8,
    roughness: 0.86,
    trans: 0.22,
    bounceAmt: 0.10,
  });
  const ivyCurtainMat = createFoliageMaterial(ivyCurtainAtlas, {
    name: 'athens-ivy-curtains',
    tint: 0xb8c2a6, // Deep glossy Mediterranean Hedera helix matching shot5.jpg & shot2.jpg
    roughness: 0.64,
    trans: 0.18,
    bounceAmt: 0.08,
  });

  // --- C. Build 3D multi-branch + volumetric alpha-card crown geometries ---
  const oliveGeo = buildOliveGeometries();
  const cypressGeo = buildCypressGeometries();
  const planeGeo = buildPlaneGeometries();
  const garrigueGeo = buildShrubGeometries([0, 1], { seed: 'garrigue-geo', width: 1.95, height: 1.25, nCards: 12 });
  const oleanderGeo = buildShrubGeometries([2, 3], { seed: 'oleander-geo', width: 2.35, height: 1.95, nCards: 16 });
  const dryGrassGeo = buildGroundTuftGeometry([0, 1, 3], { seed: 'dry-grass-tuft-geo', width: 1.15, height: 0.74, nCards: 4 });
  const wildThymeGeo = buildGroundTuftGeometry([2, 1], { seed: 'wild-thyme-tuft-geo', width: 1.05, height: 0.56, nCards: 4 });
  const ivyCurtainGeo = buildIvyCurtainGeometry();

  // --- D. Collect historically grounded 406 BCE placements ---
  const rng = new RNG('athens-406bce-flora-scatter-v1');

  // ------------------------------------------------------------------ 1. HERO ORIENTAL PLANE TREES (~22)
  // Cimon's Agora shade trees (Plutarch Cimon 13.8), Acropolis spring terraces, and Socrates' Ilissos plane tree (Phaedrus)
  const planeSpecs = [
    // Classical Agora (10 hero shade trees — framing View 3 & View 4 without blocking Royal Stoa / Stoa of Zeus sightline!)
    [-362, -497, 1.02], // Beside Royal Stoa / Stoa of Zeus terrace (frames View 4 right-mid!)
    [-372, -442, 1.08], // South of Stoa of Zeus, shading Agora west civic square
    [-324, -445, 0.96], // Open Agora east of Altar of Twelve Gods
    [-352, -522, 1.04], // North Agora near Stoa Poikile
    [-312, -525, 0.95], // NE Agora shade tree
    [-368, -365, 1.06], // Near Tholos / SW Agora
    [-335, -330, 1.00], // South-central Agora promenade
    [-295, -328, 1.05], // Shading open front of South Stoa I
    [-265, -305, 0.96], // Near SE Fountain House (Enneakrounos)
    [-272, -412, 0.98], // Eastern Agora shade border
    // Acropolis Slopes & Sacred Springs (4 hero trees)
    [-198, -82, 0.92],  // Klepsydra spring terrace below NW Acropolis cliff
    [-64, 92, 0.98],    // Asclepieion healing spring sanctuary (South Slope)
    [45, 128, 0.95],    // West of Theatre of Dionysus terrace
    [138, 178, 0.92],   // Sanctuary of Dionysus Eleuthereus grove
    // Ilissos Riverbed & Eridanos (8 hero trees — Socrates & Phaedrus!)
    [668, 415, 1.18],   // Socrates & Phaedrus' grand plane tree on the Ilissos bank!
    [718, 405, 1.10],   // Ilissos bank overlooking Temple of Artemis Agrotera (View 8!)
    [618, 442, 1.05],   // Shaded Ilissos bend south of Apollo Delphinios
    [522, 495, 1.02],   // Lower Ilissos river bank
    [825, 362, 1.06],   // Upper Ilissos grove
    [432, 540, 0.96],   // South Ilissos bank near Itonian approach
    [-772, -738, 0.94], // Eridanos stream outside Sacred Gate (View 9!)
    [-865, -772, 0.96], // Eridanos grove along Sacred Way (View 9!)
  ];

  const planes = [];
  for (const [x, z, sc] of planeSpecs) {
    if (isWater(x, z)) continue;
    const y = heightAt(x, z);
    const v = rng.range(0.90, 1.08);
    planes.push({
      x,
      y: y - 0.15,
      z,
      yaw: rng.range(0, TAU),
      tiltX: rng.range(-0.03, 0.03),
      tiltZ: rng.range(-0.03, 0.03),
      sx: sc * rng.range(0.92, 1.08),
      sy: sc * rng.range(0.94, 1.08),
      cr: v * rng.range(0.96, 1.04),
      cg: v * rng.range(0.98, 1.05),
      cb: v * rng.range(0.90, 1.00),
    });
  }

  // ------------------------------------------------------------------ 2. SHAGGY MEDITERRANEAN CYPRESSES (~650)
  const cypresses = [];
  const tryAddCypress = (x, z, scaleMin = 0.72, scaleMax = 1.25, allowSlope = 0.42, roadMargin = 4.2) => {
    if (isWater(x, z)) return false;
    const sl = slopeAt(x, z);
    if (sl > allowSlope) return false;
    if (isInsideMonumentFootprint(x, z, 3.2)) return false;
    if (isTooCloseToWallOrRoad(x, z, roadMargin, 7.5)) return false;
    if (isInStreamBed(x, z, 2.5)) return false;
    const y = heightAt(x, z);
    if (y < 4.0) return false;
    const sy = rng.range(scaleMin, scaleMax);
    const sx = sy * rng.range(0.84, 1.16);
    const v = rng.range(0.84, 1.12);
    cypresses.push({
      x,
      y: y - 0.25,
      z,
      yaw: rng.range(0, TAU),
      tiltX: rng.range(-0.04, 0.04),
      tiltZ: rng.range(-0.04, 0.04),
      sx,
      sy,
      cr: v * rng.range(0.92, 1.06),
      cg: v * rng.range(0.96, 1.06),
      cb: v * rng.range(0.88, 1.02),
    });
    return true;
  };

  // 2a-hero. Curated Photographic Framing Cypresses near Views 1, 2, 4 & 6 (matching media/shot5.jpg & shot2.jpg!)
  // Carefully placed on sanctuary perimeters so Parthenon, Erechtheion, Propylaea & Stoa sightlines stay 100% open!
  const heroCypressSpecs = [
    // Acropolis Summit Perimeter Framing (View 2 & View 1 — iconic dark cypresses framing Parthenon!)
    [-62, -70, 0.88], [-55, -74, 0.78], [-12, -77, 0.92], [32, -62, 0.96], [42, -55, 0.84],
    [54, -28, 0.90], [58, 12, 0.95], [38, 36, 0.88], [-44, 42, 0.82], [-96, 26, 0.76],
    [-124, -58, 0.86], [-112, -64, 0.78],
    // View 1 SW Foreground Cliff Framing (flanking left & right edges of Panathenaic Vista!)
    [-218, 66, 1.05], [-210, 74, 0.88], [-192, 54, 0.96], [-235, 36, 0.92],
    // View 4 Agora Framing (behind Stoa of Zeus & Royal Stoa on Kolonos slope)
    [-424, -496, 0.98], [-422, -468, 0.92], [-428, -445, 0.86], [-392, -532, 0.94],
    // View 6 Theatre of Dionysus & South Slope Framing
    [62, 134, 0.92], [136, 146, 0.98], [148, 132, 0.86], [76, 152, 0.84],
  ];
  for (const [x, z, sc] of heroCypressSpecs) {
    const y = heightAt(x, z);
    const v = rng.range(0.84, 1.04);
    cypresses.push({
      x, y: y - 0.28, z,
      yaw: rng.range(0, TAU),
      tiltX: rng.range(-0.03, 0.03),
      tiltZ: rng.range(-0.03, 0.03),
      sx: sc * rng.range(0.92, 1.08),
      sy: sc,
      cr: v * 0.94, cg: v * 0.98, cb: v * 0.90,
    });
  }

  // 2a. Hero Acropolis Slope & Cliff Rim Clusters (directly inspired by media/shot5.jpg & shot2.jpg!)
  // Ring around the Acropolis cliff flanks (~135 cypresses flanking West, SW, South, East & North slopes)
  for (let i = 0; i < 320 && cypresses.length < 135; i++) {
    const a = rng.range(0, TAU);
    // Elliptical skirt just outside Acropolis retaining walls & along Peripatos slope
    const rx = rng.range(148, 212);
    const rz = rng.range(64, 128);
    const x = -28 + Math.cos(a) * rx;
    const z = -12 + Math.sin(a) * rz;
    // Keep Panathenaic approach ramp open for clean Propylaea vista in View 1
    if (x < -145 && z > -42 && z < 8) continue;
    tryAddCypress(x, z, 0.72, 1.28, 0.48, 3.2);
  }

  // 2b. Kerameikos Demosion Sema (State Cemetery) & Sacred Way cypress avenues (View 9 hero!)
  const demPts = ANCIENT_ROADS.find((r) => r.id === 'demosion_sema')?.pts || [[-678, -781], [-1280, -1380]];
  for (let s = 0; s < demPts.length - 1; s++) {
    const [x0, z0] = demPts[s];
    const [x1, z1] = demPts[s + 1];
    const segLen = Math.hypot(x1 - x0, z1 - z0);
    const nx = -(z1 - z0) / segLen;
    const nz = (x1 - x0) / segLen;
    const steps = Math.floor(segLen / 16);
    for (let k = 1; k < steps; k++) {
      const t = (k + rng.range(-0.25, 0.25)) / steps;
      const bx = x0 + (x1 - x0) * t;
      const bz = z0 + (z1 - z0) * t;
      for (const side of [-1, 1]) {
        if (rng.chance(0.78)) {
          const dist = rng.range(12.5, 24.0);
          tryAddCypress(bx + nx * side * dist, bz + nz * side * dist, 0.80, 1.32, 0.35, 3.8);
        }
        // Second staggered cemetery row
        if (rng.chance(0.45)) {
          const dist = rng.range(26.0, 52.0);
          tryAddCypress(bx + nx * side * dist, bz + nz * side * dist, 0.72, 1.22, 0.35, 3.8);
        }
      }
    }
  }
  // Sacred Way outside Sacred Gate
  const sacPts = [[-735, -740], [-960, -835], [-1350, -980]];
  for (let s = 0; s < sacPts.length - 1; s++) {
    const [x0, z0] = sacPts[s];
    const [x1, z1] = sacPts[s + 1];
    const segLen = Math.hypot(x1 - x0, z1 - z0);
    const nx = -(z1 - z0) / segLen;
    const nz = (x1 - x0) / segLen;
    const steps = Math.floor(segLen / 24);
    for (let k = 1; k < steps; k++) {
      const t = (k + rng.range(-0.25, 0.25)) / steps;
      const bx = x0 + (x1 - x0) * t;
      const bz = z0 + (z1 - z0) * t;
      const side = k % 2 === 0 ? 1 : -1;
      tryAddCypress(bx + nx * side * rng.range(10, 22), bz + nz * side * rng.range(10, 22), 0.76, 1.24, 0.35, 3.5);
    }
  }

  // 2c. Hephaisteion / Kolonos Agoraios Ridge, Areopagus, Pnyx Flanks & Sanctuaries (Views 3, 4, 5, 6, 8)
  const sanctuaryZones = [
    { cx: -465, cz: -456, rMin: 26, rMax: 58, target: 32 }, // Hephaisteion hill & Kolonos ridge (View 3 & 4!)
    { cx: -310, cz: -108, rMin: 34, rMax: 78, target: 26 }, // Areopagus flanks (View 1!)
    { cx: -639, cz: -7, rMin: 46, rMax: 95, target: 34 },   // Pnyx Hill outer perimeter (View 5!)
    { cx: -610, cz: 480, rMin: 20, rMax: 110, target: 42 }, // Mouseion Hill flanks
    { cx: 579, cz: 242, rMin: 56, rMax: 118, target: 45 },  // Olympieion & Apollo Delphinios precinct (View 8!)
    { cx: 768, cz: 436, rMin: 20, rMax: 85, target: 36 },   // Artemis Agrotera & Agrai hill (View 8!)
    { cx: 115, cz: 175, rMin: 22, rMax: 68, target: 24 },   // Sanctuary of Dionysus & South Slope (View 6!)
  ];
  for (const zc of sanctuaryZones) {
    let added = 0;
    for (let tries = 0; tries < zc.target * 6 && added < zc.target; tries++) {
      const a = rng.range(0, TAU);
      const r = rng.range(zc.rMin, zc.rMax);
      const x = zc.cx + Math.cos(a) * r;
      const z = zc.cz + Math.sin(a) * r;
      if (tryAddCypress(x, z, 0.72, 1.22, 0.42, 3.6)) added++;
    }
  }

  // 2d. Suburban sanctuaries, Academy, Lyceum & hill ridges (~remaining up to ~650 cypresses)
  for (let tries = 0; tries < 2200 && cypresses.length < 650; tries++) {
    const a = rng.range(0, TAU);
    const r = rng.range(720, 1550);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (isInsideThemistocleanWall(x, z)) continue;
    // Favor natural groves & ridges via noise
    if (fbm2(x * 0.0028, z * 0.0028, 3, 73) < 0.44) continue;
    tryAddCypress(x, z, 0.74, 1.32, 0.36, 5.0);
  }

  // ------------------------------------------------------------------ 3. OLIVE GROVES (~1,600)
  // Suburban Attica groves, slopes, Academy (NW), Lyceum (E), Hymettus foothills & Ilissos valley
  const olives = [
    // Sacred Olive Tree of Athena inside the Pandroseion directly west of the Erechtheion!
    { x: -38.5, y: heightAt(-38.5, -66.5) - 0.15, z: -66.5, yaw: 0.8, tiltX: 0.02, tiltZ: -0.02, sx: 1.05, sy: 1.02, cr: 0.96, cg: 1.00, cb: 0.92 },
    // Hero Framing Gnarled Olive Trees near Views 1, 2, 4 & 6 (photographic foreground/midground framing!)
    { x: -96.0, y: heightAt(-96.0, -56.0) - 0.18, z: -56.0, yaw: 1.9, tiltX: 0.03, tiltZ: 0.02, sx: 0.92, sy: 0.88, cr: 0.94, cg: 0.98, cb: 0.90 }, // Acropolis NW sanctuary flank (View 2 left)
    { x: -102.0, y: heightAt(-102.0, 22.0) - 0.18, z: 22.0, yaw: 3.1, tiltX: -0.02, tiltZ: 0.03, sx: 0.88, sy: 0.85, cr: 0.92, cg: 0.96, cb: 0.88 }, // Brauroneion/Chalkotheke corner (View 2 right)
    { x: -232.0, y: heightAt(-232.0, 76.0) - 0.22, z: 76.0, yaw: 0.4, tiltX: 0.04, tiltZ: -0.03, sx: 1.18, sy: 1.12, cr: 0.95, cg: 0.98, cb: 0.90 }, // View 1 foreground framing olive!
    { x: -356.0, y: heightAt(-356.0, -444.0) - 0.20, z: -444.0, yaw: 2.4, tiltX: -0.02, tiltZ: 0.02, sx: 1.08, sy: 1.04, cr: 0.96, cg: 0.99, cb: 0.91 }, // View 4 Agora near-left framing olive (clear of camera!)
    { x: -424.0, y: heightAt(-424.0, -478.0) - 0.20, z: -478.0, yaw: 4.1, tiltX: 0.02, tiltZ: 0.02, sx: 1.05, sy: 1.00, cr: 0.92, cg: 0.96, cb: 0.88 }, // Kolonos slope behind Stoa of Zeus (View 4)
    { x: 74.0, y: heightAt(74.0, 146.0) - 0.20, z: 146.0, yaw: 1.2, tiltX: 0.03, tiltZ: -0.02, sx: 1.12, sy: 1.08, cr: 0.95, cg: 0.98, cb: 0.90 }, // View 6 Theatre of Dionysus flank
  ];
  const tryAddOlive = (x, z, allowInside = false) => {
    if (isWater(x, z)) return false;
    if (!allowInside && isInsideThemistocleanWall(x, z)) return false;
    const sl = slopeAt(x, z);
    if (sl > 0.34) return false;
    const y = heightAt(x, z);
    if (y < 6.0 || y > 240.0) return false;
    if (isInsideMonumentFootprint(x, z, 5.5)) return false;
    if (isTooCloseToWallOrRoad(x, z, 5.2, 11.0)) return false;
    if (isInStreamBed(x, z, 5.5)) return false;

    const sy = rng.range(0.76, 1.34);
    const sx = sy * rng.range(0.88, 1.18);
    const v = rng.range(0.84, 1.14);
    // Subtle warm sunlit olive vs cool silvery-sage variation
    const warm = rng.range(-0.06, 0.06);
    olives.push({
      x,
      y: y - 0.22,
      z,
      yaw: rng.range(0, TAU),
      tiltX: rng.range(-0.06, 0.06),
      tiltZ: rng.range(-0.06, 0.06),
      sx,
      sy,
      cr: v * (1 + warm),
      cg: v * (1 + warm * 0.4),
      cb: v * (1 - warm * 0.8),
    });
    return true;
  };

  // 3a. Named historic Attic olive groves (Academy, Outer Kerameikos, North Wall, Lyceum, Ilissos, Sacred Way, Hymettus)
  const oliveGroves = [
    { cx: -520, cz: -950, rx: 280, rz: 120, count: 160 },  // Just outside Dipylon/Eriai NW Wall (visible left in View 9!)
    { cx: -960, cz: -650, rx: 190, rz: 190, count: 130 },  // Just outside Sacred Gate & Eridanos flank (visible right in View 9!)
    { cx: -1120, cz: -1180, rx: 380, rz: 360, count: 220 }, // Plato's Academy & sacred moriai olive groves (NW)
    { cx: 1050, cz: -140, rx: 380, rz: 380, count: 255 },   // Lyceum & eastern foothills (visible in View 1 background!)
    { cx: 1020, cz: 560, rx: 360, rz: 340, count: 215 },    // Ilissos / Agrai & Hymettus lower slopes (SE, View 8!)
    { cx: 180, cz: -1050, rx: 420, rz: 240, count: 175 },   // Northern Acharnian / Lycabettus foothills (N)
    { cx: 180, cz: 960, rx: 460, rz: 320, count: 180 },     // Cynosarges / Phaleron valley (S)
    { cx: -1020, cz: 620, rx: 360, rz: 340, count: 130 },   // SW flanks outside Long Walls / Mouseion
  ];

  for (const gr of oliveGroves) {
    let placed = 0;
    for (let tries = 0; tries < gr.count * 6 && placed < gr.count; tries++) {
      const a = rng.range(0, TAU);
      const rr = Math.sqrt(rng.random());
      const x = gr.cx + Math.cos(a) * gr.rx * rr;
      const z = gr.cz + Math.sin(a) * gr.rz * rr;
      // Natural grove patchiness (clearings + orchard clusters)
      if (fbm2(x * 0.0042, z * 0.0042, 3, 29) < 0.30) continue;
      if (tryAddOlive(x, z, false)) placed++;
    }
  }

  // 3b. Open rocky hill slopes inside the wall (Acropolis lower outer rim, Mouseion, Pnyx flanks — strictly outside built oikiai)
  const innerOliveZones = [
    { cx: -610, cz: 480, rMin: 18, rMax: 85, count: 35 },  // Mouseion Hill slopes
    { cx: -639, cz: -7, rMin: 48, rMax: 84, count: 24 },   // Pnyx outer ridge
    { cx: -310, cz: -108, rMin: 36, rMax: 68, count: 24 }, // Areopagus base slopes (View 1 & View 3!)
    { cx: 560, cz: 320, rMin: 32, rMax: 88, count: 24 },   // Delphinion / Olympieion terraced flank
  ];
  for (const iz of innerOliveZones) {
    let placed = 0;
    for (let tries = 0; tries < iz.count * 8 && placed < iz.count; tries++) {
      const a = rng.range(0, TAU);
      const r = rng.range(iz.rMin, iz.rMax);
      if (tryAddOlive(iz.cx + Math.cos(a) * r, iz.cz + Math.sin(a) * r, true)) placed++;
    }
  }

  // Top up to ~1,600 suburban olives across outer Attica ring
  for (let tries = 0; tries < 2500 && olives.length < 1600; tries++) {
    const a = rng.range(0, TAU);
    const r = rng.range(880, 1850);
    tryAddOlive(Math.cos(a) * r, Math.sin(a) * r, false);
  }

  // ------------------------------------------------------------------ 4. GARRIGUE SCRUB (~560) & FLOWERING OLEANDER (~340)
  const garrigues = [];
  const oleanders = [];

  const tryAddShrub = (list, x, z, { minS = 0.65, maxS = 1.35, maxSlope = 0.58, roadMargin = 2.4, wallMargin = 4.5, tintMode = 'garrigue' } = {}) => {
    if (isWater(x, z)) return false;
    const sl = slopeAt(x, z);
    if (sl > maxSlope) return false;
    const y = heightAt(x, z);
    if (y < 3.0) return false;
    if (isInsideMonumentFootprint(x, z, 1.8)) return false;
    if (isTooCloseToWallOrRoad(x, z, roadMargin, wallMargin)) return false;

    const sy = rng.range(minS, maxS);
    const sx = sy * rng.range(0.85, 1.25);
    const v = rng.range(0.82, 1.14);
    let cr = v, cg = v, cb = v;
    if (tintMode === 'garrigue') {
      const dry = rng.chance(0.32);
      cr = v * (dry ? 1.12 : 0.96);
      cg = v * (dry ? 1.04 : 1.00);
      cb = v * (dry ? 0.80 : 0.88);
    } else {
      cr = v * rng.range(0.95, 1.06);
      cg = v * rng.range(0.94, 1.04);
      cb = v * rng.range(0.94, 1.05);
    }
    list.push({
      x,
      y: y - 0.14,
      z,
      yaw: rng.range(0, TAU),
      tiltX: rng.range(-0.10, 0.10),
      tiltZ: rng.range(-0.10, 0.10),
      sx,
      sy,
      cr,
      cg,
      cb,
    });
    return true;
  };

  // 4a. Garrigue cliff scrub hugging Acropolis karst crags, Areopagus, Pnyx rock, Mouseion & suburban hills (~560)
  // Acropolis cliffs (dense crag tufts visible in View 1 & View 6!)
  for (let tries = 0; tries < 900 && garrigues.length < 210; tries++) {
    const a = rng.range(0, TAU);
    const rx = rng.range(134, 215);
    const rz = rng.range(56, 132);
    const x = -28 + Math.cos(a) * rx;
    const z = -14 + Math.sin(a) * rz;
    if (x < -145 && z > -38 && z < 6) continue; // Keep Panathenaic ramp clear
    tryAddShrub(garrigues, x, z, { minS: 0.62, maxS: 1.38, maxSlope: 0.68, roadMargin: 2.2, wallMargin: 4.0, tintMode: 'garrigue' });
  }
  // Pnyx rock, Areopagus outcrop, Hephaisteion rocky slope & Mouseion crags
  const rockHills = [
    { cx: -639, cz: -7, rMin: 34, rMax: 95, target: 95 },   // Pnyx Hill crags (View 5)
    { cx: -310, cz: -108, rMin: 18, rMax: 74, target: 70 }, // Areopagus rock (View 1)
    { cx: -465, cz: -456, rMin: 20, rMax: 56, target: 50 }, // Kolonos Agoraios rocky rim (View 3 & 4)
    { cx: -610, cz: 480, rMin: 12, rMax: 105, target: 75 }, // Mouseion Hill
    { cx: 650, cz: 360, rMin: 20, rMax: 130, target: 60 },  // Ilissos / Agrai rocky banks (View 8)
  ];
  for (const rh of rockHills) {
    let added = 0;
    for (let tries = 0; tries < rh.target * 6 && added < rh.target; tries++) {
      const a = rng.range(0, TAU);
      const r = rng.range(rh.rMin, rh.rMax);
      if (tryAddShrub(garrigues, rh.cx + Math.cos(a) * r, rh.cz + Math.sin(a) * r, { minS: 0.6, maxS: 1.35, maxSlope: 0.64, tintMode: 'garrigue' })) {
        added++;
      }
    }
  }

  // 4b. Flowering Mediterranean Oleander bushes tucked along Acropolis slopes, Agora edges, Kerameikos roads & streams (~340)
  // Acropolis lower sanctuary walls & Peripatos flanks (View 1 & View 6)
  for (let tries = 0; tries < 450 && oleanders.length < 110; tries++) {
    const a = rng.range(0, TAU);
    const rx = rng.range(145, 208);
    const rz = rng.range(64, 126);
    const x = -28 + Math.cos(a) * rx;
    const z = -12 + Math.sin(a) * rz;
    if (x < -145 && z > -40 && z < 8) continue;
    tryAddShrub(oleanders, x, z, { minS: 0.72, maxS: 1.32, maxSlope: 0.52, roadMargin: 2.6, tintMode: 'oleander' });
  }

  // Classical Agora perimeter accents (Altar of Twelve Gods, Stoa flanks, Hephaisteion slope — Views 3 & 4!)
  const agoraOleanders = [
    [-355, -474], [-341, -464], [-368, -488], [-375, -514], [-382, -460],
    [-392, -432], [-340, -535], [-318, -534], [-388, -365], [-362, -318],
    [-315, -295], [-275, -290], [-258, -285], [-435, -472], [-442, -440],
    [-428, -455], [-350, -458], [-332, -485], [-405, -518], [-448, -482],
  ];
  for (const [x, z] of agoraOleanders) {
    tryAddShrub(oleanders, x + rng.range(-1.5, 1.5), z + rng.range(-1.5, 1.5), { minS: 0.70, maxS: 1.15, maxSlope: 0.45, roadMargin: 2.2, tintMode: 'oleander' });
  }

  // Road edges of Kerameikos Demosion Sema, Sacred Way & Panathenaic Way (View 9 hero!)
  const edgeRoads = ['demosion_sema', 'sacred_way', 'panathenaic_way', 'olympieion_road'];
  for (const rid of edgeRoads) {
    const rd = ANCIENT_ROADS.find((r) => r.id === rid);
    if (!rd) continue;
    for (let s = 0; s < rd.pts.length - 1; s++) {
      const [x0, z0] = rd.pts[s];
      const [x1, z1] = rd.pts[s + 1];
      const segLen = Math.hypot(x1 - x0, z1 - z0);
      const nx = -(z1 - z0) / Math.max(segLen, 1e-4);
      const nz = (x1 - x0) / Math.max(segLen, 1e-4);
      const steps = Math.max(2, Math.floor(segLen / 22));
      for (let k = 0; k < steps; k++) {
        if (oleanders.length >= 250) break;
        const t = (k + rng.range(0.15, 0.85)) / steps;
        const bx = x0 + (x1 - x0) * t;
        const bz = z0 + (z1 - z0) * t;
        const side = rng.chance(0.5) ? 1 : -1;
        const dist = rd.width * 0.5 + rng.range(3.2, 8.5);
        tryAddShrub(oleanders, bx + nx * side * dist, bz + nz * side * dist, { minS: 0.72, maxS: 1.28, maxSlope: 0.42, roadMargin: 2.2, tintMode: 'oleander' });
      }
    }
  }

  // Ilissos & Eridanos stream banks (oleander naturally loves Greek riverbeds — Views 8 & 9!)
  for (const st of [ANCIENT_STREAMS.ilissos, ANCIENT_STREAMS.eridanos]) {
    for (let s = 0; s < st.pts.length - 1; s++) {
      const [x0, z0] = st.pts[s];
      const [x1, z1] = st.pts[s + 1];
      const segLen = Math.hypot(x1 - x0, z1 - z0);
      const nx = -(z1 - z0) / Math.max(segLen, 1e-4);
      const nz = (x1 - x0) / Math.max(segLen, 1e-4);
      const steps = Math.max(3, Math.floor(segLen / 18));
      for (let k = 0; k < steps; k++) {
        if (oleanders.length >= 340) break;
        const t = (k + rng.range(0.1, 0.9)) / steps;
        const bx = x0 + (x1 - x0) * t;
        const bz = z0 + (z1 - z0) * t;
        const side = k % 2 === 0 ? 1 : -1;
        const dist = st.width * 0.5 + rng.range(3.5, 11.0);
        tryAddShrub(oleanders, bx + nx * side * dist, bz + nz * side * dist, { minS: 0.78, maxS: 1.38, maxSlope: 0.45, roadMargin: 2.5, tintMode: 'oleander' });
      }
    }
  }

  // ------------------------------------------------------------------ 5. GROUND CLUTTER TUFTS (~4,400 dry golden grass, weeds & wild thyme!)
  // Kills empty flat dirt planes across Acropolis Summit (Views 1-2), Classical Agora (Views 3-4),
  // Theatre of Dionysus (View 6), Dipylon Gate & Kerameikos (View 9), and Pnyx (View 5)!
  const dryTufts = [];
  const thymeTufts = [];

  const pushTuft = (list, x, z, sx, sy, warmDry = true) => {
    if (isWater(x, z)) return;
    const y = heightAt(x, z);
    if (y < 2.0) return;
    const v = rng.range(0.76, 1.12);
    list.push({
      x,
      y: y - 0.02,
      z,
      yaw: rng.range(0, TAU),
      tiltX: rng.range(-0.12, 0.12),
      tiltZ: rng.range(-0.12, 0.12),
      sx,
      sy,
      cr: v * (warmDry ? rng.range(0.98, 1.12) : rng.range(0.88, 1.02)),
      cg: v * (warmDry ? rng.range(0.92, 1.04) : rng.range(0.92, 1.06)),
      cb: v * (warmDry ? rng.range(0.72, 0.88) : rng.range(0.86, 1.04)),
    });
  };

  // Helper: check if a point is strictly inside a solid building footprint (allows Acropolis summit & Agora ground!)
  const isInsideBuildingCore = (x, z, pad = 0.6) => {
    for (const b of MONUMENT_BOXES) {
      const dx = x - b.cx;
      const dz = z - b.cz;
      const r = b.maxR + pad;
      if (dx * dx + dz * dz > r * r) continue;
      const lx = dx * b.cos - dz * b.sin;
      const lz = dx * b.sin + dz * b.cos;
      if (Math.abs(lx) < b.hw + pad && Math.abs(lz) < b.hl + pad) return true;
    }
    return false;
  };

  // 5a. Acropolis Summit Ground Clutter (~1,150 tufts along Panathenaic curbs, retaining walls, temple/Chalkotheke bases & bedrock seams!)
  const acroPanathenaic = [
    [-131, -24], [-116, -26], [-102, -29], [-86, -34], [-68, -34],
    [-48, -32], [-26, -34], [-4, -36], [18, -34], [34, -22], [36, -6],
  ];
  // Dense grass & wild thyme sprouting right along both marble curbs of the Acropolis Panathenaic Way (View 2 hero!)
  for (let s = 0; s < acroPanathenaic.length - 1; s++) {
    const [x0, z0] = acroPanathenaic[s];
    const [x1, z1] = acroPanathenaic[s + 1];
    const segLen = Math.hypot(x1 - x0, z1 - z0);
    const nx = -(z1 - z0) / Math.max(segLen, 1e-4);
    const nz = (x1 - x0) / Math.max(segLen, 1e-4);
    const steps = Math.max(4, Math.floor(segLen / 1.4));
    for (let k = 0; k < steps; k++) {
      const t = (k + rng.random()) / steps;
      const bx = x0 + (x1 - x0) * t;
      const bz = z0 + (z1 - z0) * t;
      for (const side of [-1, 1]) {
        if (rng.chance(0.75)) {
          const d = 3.8 + rng.range(0.1, 2.2);
          const tx = bx + nx * side * d;
          const tz = bz + nz * side * d;
          if (!isInsideBuildingCore(tx, tz, 0.4)) {
            const isThyme = rng.chance(0.38);
            pushTuft(isThyme ? thymeTufts : dryTufts, tx, tz, rng.range(0.65, 1.35), rng.range(0.55, 1.15), !isThyme);
          }
        }
      }
    }
  }
  // Scatter organic clusters across open Acropolis summit dirt (between Parthenon, Erechtheion, Chalkotheke & walls)
  for (let i = 0; i < 880; i++) {
    const a = rng.range(0, TAU);
    const rr = Math.sqrt(rng.random());
    const x = -28 + Math.cos(a) * 124 * rr;
    const z = -14 + Math.sin(a) * 54 * rr;
    if (isInsideBuildingCore(x, z, 0.5)) continue;
    // Keep paved center of Panathenaic Way clean (only edge seams)
    if (distToPolylineWithTangent(x, z, acroPanathenaic).dist < 3.55) continue;
    // Cluster naturally via noise so it reads like real tufts & weed patches, not uniform confetti
    if (fbm2(x * 0.08, z * 0.08, 2, 101) < 0.36) continue;
    const isThyme = rng.chance(0.32);
    pushTuft(isThyme ? thymeTufts : dryTufts, x, z, rng.range(0.62, 1.45), rng.range(0.48, 1.22), !isThyme);
  }
  // Wild blue-lavender thyme & golden grass framing Athena Promachos & View 2 lower corners (thumb_449m6yXWwR8.jpg!)
  for (let i = 0; i < 130; i++) {
    const x = rng.range(-112, -42);
    const z = rng.range(-54, 14);
    if (isInsideBuildingCore(x, z, 0.5)) continue;
    if (distToPolylineWithTangent(x, z, acroPanathenaic).dist < 3.6) continue;
    const isThyme = rng.chance(0.62);
    pushTuft(isThyme ? thymeTufts : dryTufts, x, z, rng.range(0.75, 1.48), rng.range(0.60, 1.22), !isThyme);
  }
  // Curated lower-corner flowering Mediterranean shrubs framing View 2 (strictly outside Parthenon/Athena sightlines!)
  for (const [ox, oz] of [[-108, -50], [-104, -30], [-98, -14], [-86, -46]]) {
    tryAddShrub(oleanders, ox, oz, { minS: 0.55, maxS: 0.82, maxSlope: 0.55, roadMargin: 1.5, tintMode: 'oleander' });
  }

  // 5b. Classical Agora Ground Clutter (~1,550 tufts around Stoa of Zeus, Royal Stoa, Panathenaic curbs, market & slopes — Views 3 & 4!)
  const panathenaicPts = ANCIENT_ROADS.find((r) => r.id === 'panathenaic_way')?.pts || [];
  // Dense curb tufts along the Panathenaic Way through the Agora
  for (let s = 0; s < panathenaicPts.length - 1; s++) {
    const [x0, z0] = panathenaicPts[s];
    const [x1, z1] = panathenaicPts[s + 1];
    const segLen = Math.hypot(x1 - x0, z1 - z0);
    const nx = -(z1 - z0) / Math.max(segLen, 1e-4);
    const nz = (x1 - x0) / Math.max(segLen, 1e-4);
    const steps = Math.max(4, Math.floor(segLen / 3.2));
    for (let k = 0; k < steps; k++) {
      const t = (k + rng.random()) / steps;
      const bx = x0 + (x1 - x0) * t;
      const bz = z0 + (z1 - z0) * t;
      for (const side of [-1, 1]) {
        if (rng.chance(0.68)) {
          const d = 5.4 + rng.range(0.2, 3.0);
          const tx = bx + nx * side * d;
          const tz = bz + nz * side * d;
          if (!isInsideBuildingCore(tx, tz, 0.5)) {
            const isThyme = rng.chance(0.28);
            pushTuft(isThyme ? thymeTufts : dryTufts, tx, tz, rng.range(0.70, 1.45), rng.range(0.55, 1.25), !isThyme);
          }
        }
      }
    }
  }
  // Open Classical Agora square & Stoa of Zeus / Royal Stoa / Hephaisteion Kolonos slope (Views 3 & 4!)
  for (let i = 0; i < 1250; i++) {
    const x = rng.range(-485, -245);
    const z = rng.range(-548, -278);
    if (isInsideBuildingCore(x, z, 0.6)) continue;
    if (panathenaicPts.length && distToPolylineWithTangent(x, z, panathenaicPts).dist < 5.2) continue;
    if (fbm2(x * 0.055, z * 0.055, 2, 203) < 0.34) continue;
    const isThyme = rng.chance(0.30);
    pushTuft(isThyme ? thymeTufts : dryTufts, x, z, rng.range(0.68, 1.55), rng.range(0.52, 1.28), !isThyme);
  }

  // 5c. Theatre of Dionysus, Odeion & Acropolis South Slope (~820 tufts — View 6 forecourt, parodos & Odeion steps!)
  for (let i = 0; i < 650; i++) {
    const x = rng.range(-20, 235);
    const z = rng.range(35, 225);
    if (isInsideBuildingCore(x, z, 0.8)) continue;
    if (Math.hypot(x - 95, z - 108) < 22) continue; // Keep theatre orchestra floor clean
    if (fbm2(x * 0.05, z * 0.05, 2, 307) < 0.32) continue;
    const isThyme = rng.chance(0.34);
    pushTuft(isThyme ? thymeTufts : dryTufts, x, z, rng.range(0.75, 1.65), rng.range(0.62, 1.38), !isThyme);
  }
  for (let i = 0; i < 170; i++) {
    const x = rng.range(52, 162);
    const z = rng.range(118, 188);
    if (isInsideBuildingCore(x, z, 0.5)) continue;
    const isThyme = rng.chance(0.45);
    pushTuft(isThyme ? thymeTufts : dryTufts, x, z, rng.range(0.72, 1.45), rng.range(0.58, 1.20), !isThyme);
  }

  // 5d. Dipylon Gate, Sacred Gate, Themistoclean Wall Base & Kerameikos Tombs (~980 tufts — View 9!)
  for (let i = 0; i < 820; i++) {
    const x = rng.range(-980, -520);
    const z = rng.range(-1040, -640);
    if (isInsideBuildingCore(x, z, 0.8)) continue;
    if (queryNearestRoad(x, z).clearance < 0.6) continue;
    if (fbm2(x * 0.045, z * 0.045, 2, 409) < 0.32) continue;
    const isThyme = rng.chance(0.32);
    pushTuft(isThyme ? thymeTufts : dryTufts, x, z, rng.range(0.85, 1.80), rng.range(0.68, 1.48), !isThyme);
  }
  // Extra Kerameikos Demosion Sema & Sacred Way tomb-base golden grass, thyme & flowering oleanders (View 9 foreground!)
  for (let i = 0; i < 160; i++) {
    const x = rng.range(-795, -645);
    const z = rng.range(-890, -735);
    if (queryNearestRoad(x, z).clearance < 0.8) continue;
    const isThyme = rng.chance(0.45);
    pushTuft(isThyme ? thymeTufts : dryTufts, x, z, rng.range(0.82, 1.65), rng.range(0.65, 1.38), !isThyme);
    if (i < 24) {
      tryAddShrub(oleanders, x, z, { minS: 0.68, maxS: 1.18, maxSlope: 0.45, roadMargin: 2.2, tintMode: 'oleander' });
    }
  }

  // 5e. Acropolis West Approach Cliff & Pnyx Rocky Edges (~420 tufts — Views 1 & 5!)
  for (let i = 0; i < 420; i++) {
    const isPnyx = i >= 240;
    const x = isPnyx ? rng.range(-710, -570) : rng.range(-265, -135);
    const z = isPnyx ? rng.range(-65, 55) : rng.range(-60, 85);
    if (isInsideBuildingCore(x, z, 0.8)) continue;
    if (fbm2(x * 0.06, z * 0.06, 2, 503) < 0.34) continue;
    const isThyme = rng.chance(0.38);
    pushTuft(isThyme ? thymeTufts : dryTufts, x, z, rng.range(0.75, 1.55), rng.range(0.60, 1.35), !isThyme);
  }

  // ------------------------------------------------------------------ 6. CASCADING MEDITERRANEAN IVY VINE CURTAINS (~260 curtains!)
  // Draping down Acropolis retaining walls, temple/statue pedestals, Stoa cornices & Themistoclean Wall (matching shot5.jpg & shot2.jpg!)
  const ivyCurtains = [];
  const pushIvy = (x, y, z, outX, outZ, sx = 1.0, sy = 1.0) => {
    const len = Math.hypot(outX, outZ) || 1;
    const nx = outX / len;
    const nz = outZ / len;
    const v = rng.range(0.82, 1.12);
    ivyCurtains.push({
      x,
      y,
      z,
      yaw: Math.atan2(nx, nz),
      tiltX: 0,
      tiltZ: 0,
      sx,
      sy,
      cr: v * rng.range(0.92, 1.05),
      cg: v * rng.range(0.96, 1.06),
      cb: v * rng.range(0.86, 1.00),
    });
  };

  // 6a. Acropolis Kimonian (South) & Themistoclean (North) Retaining Walls (outer + select inner parapet drapes — Views 1, 2, 6!)
  const acroWallPts = [
    [-145, -45], [-100, -76], [-35, -82], [40, -68], [105, -42],
    [118, -5], [96, 36], [35, 56], [-45, 56], [-115, 36], [-152, 8],
  ];
  for (let i = 0; i < acroWallPts.length - 1; i++) {
    const [x0, z0] = acroWallPts[i];
    const [x1, z1] = acroWallPts[i + 1];
    const dx = x1 - x0, dz = z1 - z0;
    const segLen = Math.hypot(dx, dz);
    // Outward normal for clockwise Acropolis perimeter
    const outX = dz / segLen, outZ = -dx / segLen;
    const hRim = Math.max(heightAt(x0, z0), heightAt(x1, z1), 146);
    const topY = hRim + 1.55;
    const nPatches = Math.max(3, Math.floor(segLen / 8.5));
    for (let k = 0; k < nPatches; k++) {
      if (rng.chance(0.24)) continue; // Organic clumps & gaps so ashlar stone shows through!
      const t = (k + 0.25 + rng.random() * 0.5) / nPatches;
      const wx = x0 + dx * t;
      const wz = z0 + dz * t;
      // Outer cliff-facing cascade (delicate natural trailing vines along Kimonian & Themistoclean ashlar walls!)
      pushIvy(wx + outX * 1.52, topY, wz + outZ * 1.52, outX, outZ, rng.range(0.75, 1.45), rng.range(0.85, 1.85));
      // Occasional inner summit-facing drape (visible in View 2!)
      if (rng.chance(0.32)) {
        pushIvy(wx - outX * 1.52, topY, wz - outZ * 1.52, -outX, -outZ, rng.range(0.65, 1.15), rng.range(0.65, 1.15));
      }
    }
  }

  // 6b. Athena Nike SW Bastion & Chalkotheke Wall Tops (Views 1 & 2 — never covering carved Athena Promachos inscription!)
  {
    const nike = MONUMENTS_406BCE.athena_nike;
    const ny = heightAt(nike.enu[0], nike.enu[1]) + 3.4;
    pushIvy(nike.enu[0] - 5.6, ny, nike.enu[1] + 2.5, -0.7, 0.7, 0.85, 1.25);
    pushIvy(nike.enu[0] + 1.2, ny, nike.enu[1] + 6.7, 0.1, 1.0, 0.95, 1.40);
    pushIvy(nike.enu[0] - 5.8, ny, nike.enu[1] - 3.2, -1.0, -0.2, 0.80, 1.20);

    // Chalkotheke north-facing wall eaves (right foreground in View 2!)
    const ch = MONUMENTS_406BCE.chalkotheke;
    const cYaw = bearingToRotY(ch.bearingDeg);
    const cCos = Math.cos(cYaw), cSin = Math.sin(cYaw);
    const cy = heightAt(ch.enu[0], ch.enu[1]) + 6.0;
    for (const along of [-14, -4, 8, 16]) {
      const lx = along, lz = -ch.W * 0.5 - 0.18;
      const wx = ch.enu[0] + lx * cCos + lz * cSin;
      const wz = ch.enu[1] - lx * cSin + lz * cCos;
      pushIvy(wx, cy, wz, -cSin, -cCos, rng.range(0.68, 1.10), rng.range(0.65, 1.05));
    }
  }

  // 6c. Classical Agora Solid Enclosure Wall Ivy (Aiakeion & solid side walls — NEVER floating in open Stoa colonnades!)
  const stoaIvySpecs = [
    { m: MONUMENTS_406BCE.aiakeion, h: 3.4, faceSign: 1, count: 4 },
    { m: MONUMENTS_406BCE.aiakeion, h: 3.4, faceSign: -1, count: 3 },
  ];
  for (const st of stoaIvySpecs) {
    const rot = bearingToRotY(st.m.bearingDeg || 0);
    // Forward direction (+Z in local monument space rotated by rotY)
    const fwdX = Math.sin(rot), fwdZ = Math.cos(rot);
    const rightX = Math.cos(rot), rightZ = -Math.sin(rot);
    const halfW = (st.m.W || 24) * 0.44;
    const halfD = (st.m.D || st.m.L || 12) * 0.52;
    const baseY = heightAt(st.m.enu[0], st.m.enu[1]) + st.h;
    for (let k = 0; k < st.count; k++) {
      const u = ((k + 0.5) / st.count) * 2 - 1;
      const along = u * halfW + rng.range(-1.5, 1.5);
      const wx = st.m.enu[0] + rightX * along + fwdX * halfD * st.faceSign;
      const wz = st.m.enu[1] + rightZ * along + fwdZ * halfD * st.faceSign;
      pushIvy(wx, baseY, wz, fwdX * st.faceSign, fwdZ * st.faceSign, rng.range(0.85, 1.45), rng.range(0.62, 1.12));
    }
  }

  // (Themistoclean Wall mid-wall ivy removed per Round 1 critic audit — keeps Dipylon/Sacred Gate ashlar walls crisp!)

  /** Helper for foliage-only InstancedMeshes (ground tufts & cascading ivy curtains). */
  const buildFoliageOnlyIM = (name, geo, mat, list, { castShadow = false } = {}) => {
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    im.name = name;
    im.castShadow = castShadow;
    im.userData.castShadow = castShadow;
    im.receiveShadow = true;
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      dummy.position.set(it.x, it.y, it.z);
      dummy.rotation.set(it.tiltX || 0, it.yaw || 0, it.tiltZ || 0);
      dummy.scale.set(it.sx, it.sy, it.sx);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
      col.setRGB(it.cr, it.cg, it.cb);
      im.setColorAt(i, col);
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    return im;
  };

  // --- E. Assemble paired InstancedMeshes (2 draw calls per species + 3 ground/ivy draw calls!) ---
  root.add(buildSpeciesPair('attica-olives', oliveGeo, oliveBarkMat, oliveFolMat, olives, { castFoliageShadow: true }));
  root.add(buildSpeciesPair('attica-cypresses', cypressGeo, cypressBarkMat, cypressFolMat, cypresses, { castFoliageShadow: true }));
  root.add(buildSpeciesPair('attica-planes', planeGeo, planeBarkMat, planeFolMat, planes, { castFoliageShadow: true }));
  root.add(buildSpeciesPair('attica-garrigue', garrigueGeo, shrubBarkMat, garrigueFolMat, garrigues, { castFoliageShadow: false }));
  root.add(buildSpeciesPair('attica-oleanders', oleanderGeo, shrubBarkMat, oleanderFolMat, oleanders, { castFoliageShadow: true }));
  root.add(buildFoliageOnlyIM('attica-dry-grass-tufts', dryGrassGeo, grassTuftMat, dryTufts, { castShadow: false }));
  root.add(buildFoliageOnlyIM('attica-wild-thyme-tufts', wildThymeGeo, grassTuftMat, thymeTufts, { castShadow: false }));
  root.add(buildFoliageOnlyIM('attica-cascading-ivy', ivyCurtainGeo, ivyCurtainMat, ivyCurtains, { castShadow: false }));

  const triCount = (g) => Math.round((g.attributes.position?.count || 0) / 3);
  const totalFloraTris =
    (triCount(oliveGeo.trunkGeo) + triCount(oliveGeo.foliageGeo)) * olives.length +
    (triCount(cypressGeo.trunkGeo) + triCount(cypressGeo.foliageGeo)) * cypresses.length +
    (triCount(planeGeo.trunkGeo) + triCount(planeGeo.foliageGeo)) * planes.length +
    (triCount(garrigueGeo.trunkGeo) + triCount(garrigueGeo.foliageGeo)) * garrigues.length +
    (triCount(oleanderGeo.trunkGeo) + triCount(oleanderGeo.foliageGeo)) * oleanders.length +
    triCount(dryGrassGeo) * dryTufts.length +
    triCount(wildThymeGeo) * thymeTufts.length +
    triCount(ivyCurtainGeo) * ivyCurtains.length;

  console.log(
    `[flora] built Attica botanical flora: ${olives.length} olives, ${cypresses.length} cypresses, `
    + `${planes.length} hero planes, ${garrigues.length} garrigue tufts, ${oleanders.length} oleanders, `
    + `${dryTufts.length + thymeTufts.length} ground grass/thyme tufts, ${ivyCurtains.length} cascading ivy curtains `
    + `(~${(totalFloraTris / 1e3).toFixed(0)}k tris across 13 draw calls)`,
  );

  return root;
}
