// Classical Greek Pebble Mosaic generator (psēphōta, late 5th–early 4th c. BCE).
// Grounded in Olynthos domestic andron mosaics (David M. Robinson, ASCSA;
// blue-black, Pentelic ivory, serpentine grey-green, terracotta plum-red & ochre
// natural river pebbles), Piraeus Serangeion (Dragatsis / ASCSA Hesperia), and
// South Stoa I dining room floors (Homer A. Thompson, Hesperia).
// Zero anachronistic Hellenistic/Roman cut-stone tesserae.
// Generates paired sRGB albedo + 3D dome-relief heightmap CanvasTextures that
// render identically in both WebGL2 and WebGPU.
import * as THREE from 'three';

const _matCache = new Map();

const PALETTE = {
  mortar:  [158, 144, 122], // warm lime-mortar bed harmonizing with Attic stone
  slate:   [ 32,  38,  48], // deep blue-black river pebble
  ivory:   [228, 216, 192], // warm Pentelic cream-ivory pebble
  red:     [148,  58,  46], // terracotta plum-red pebble
  green:   [ 78, 102,  86], // serpentine grey-green pebble
  ochre:   [198, 152,  76], // warm yellow-ochre pebble
};

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smooth wave-crest test on polar angle a (rad) and normalized radius r. */
function isWaveCrest(a, r, waves = 16, rInner = 0.56, rOuter = 0.71) {
  if (r < rInner || r > rOuter) return false;
  const t = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const w = (t * waves) / (Math.PI * 2);
  const f = w - Math.floor(w);               // 0..1 within one wave tooth
  const rn = (r - rInner) / (rOuter - rInner); // 0..1 across band
  // Rising spiral crest curling rightward
  const ridge = 0.22 + 0.66 * Math.pow(f, 0.75) - 0.34 * Math.pow(Math.max(0, f - 0.72) / 0.28, 1.8);
  const curl = Math.hypot((f - 0.76) * 2.1, (rn - 0.72) * 2.1) < 0.34;
  return rn < ridge || curl;
}

/** Square Greek Key (meander) test along band distance u ∈ [0,1], radial d ∈ [0,1]. */
function isMeander(u, d) {
  // 8x6 binary Greek key tile
  const grid = [
    [1,1,1,1,1,1,1,1],
    [1,0,0,0,0,0,0,1],
    [1,0,1,1,1,1,0,1],
    [1,0,1,0,0,1,0,1],
    [1,0,1,1,0,1,0,1],
    [1,0,0,0,0,1,0,0],
    [1,1,1,1,1,1,0,0],
    [0,0,0,0,0,0,0,0],
  ];
  const gx = Math.floor((((u % 1) + 1) % 1) * 8) & 7;
  const gy = Math.max(0, Math.min(7, Math.floor(d * 8)));
  return grid[gy][gx] === 1;
}

export const PEBBLE_MOSAIC_STYLES = ['rosette', 'wheel', 'guilloche-star', 'checker-lozenge', 'ivy-scroll', 'meander-panel'];

/** Braided 2-strand Classical guilloche/cable band test. */
function isGuilloche(u, rn) {
  const s1 = 0.5 + 0.30 * Math.sin(u * Math.PI * 2);
  const s2 = 0.5 - 0.30 * Math.sin(u * Math.PI * 2);
  const d1 = Math.abs(rn - s1);
  const d2 = Math.abs(rn - s2);
  if (Math.min(d1, d2) < 0.14) return d1 < d2 ? 'ivory' : 'red';
  if (Math.min(d1, d2) < 0.21) return 'slate';
  return 'slate';
}

/** Sample motif color key at normalized room coordinates (x, z) ∈ [-1, 1]². */
function sampleMotif(x, z, style) {
  const ax = Math.abs(x), az = Math.abs(z);
  const edge = Math.max(ax, az);
  const r = Math.hypot(x, z);
  const a = Math.atan2(z, x);

  if (style === 'guilloche-star') {
    // Olynthos House of Many Colours / Villa of Good Fortune style:
    // braided guilloche cable border + 16-ray compass sunburst medallion
    if (edge > 0.95) return 'slate';
    if (edge > 0.91) return 'ivory';
    if (edge > 0.78) {
      const along = ax > az ? (z * 4.5) : (x * 4.5);
      const rn = (edge - 0.78) / 0.13;
      return isGuilloche(along, rn);
    }
    if (edge > 0.74) return 'ivory';
    if (edge > 0.71) return 'red';
    // Corner diamond medallions in spandrels
    if (r > 0.69) {
      const dm = Math.abs(ax - 0.56) + Math.abs(az - 0.56);
      if (dm < 0.06) return 'ochre';
      if (dm < 0.11) return 'ivory';
      if (dm < 0.14) return 'red';
      return 'slate';
    }
    if (r > 0.66) return 'ivory';
    if (r > 0.61) return 'green';
    if (r > 0.58) return 'ivory';
    if (r < 0.08) return 'red';
    if (r < 0.12) return 'ochre';
    if (r < 0.15) return 'ivory';
    // 16-ray alternating long/short compass sunburst
    const ray = ((a + Math.PI) / (Math.PI * 2)) * 16;
    const rf = Math.abs((ray - Math.floor(ray)) - 0.5) * 2.0;
    const isLong = Math.floor(ray) % 2 === 0;
    const len = (isLong ? 0.55 : 0.39) - (isLong ? 0.30 : 0.22) * rf;
    if (r < len) {
      if (r < 0.24) return isLong ? 'red' : 'green';
      return isLong ? 'ivory' : 'ochre';
    }
    return 'slate';
  }

  if (style === 'checker-lozenge') {
    // Early Classical Geometric / Corinth style:
    // terracotta wave-crest border + diagonal diamond checkerboard court
    if (edge > 0.95) return 'slate';
    if (edge > 0.91) return 'ivory';
    if (edge > 0.77) {
      const along = ax > az ? (z * 3.0) : (x * 3.0);
      const w = along - Math.floor(along);
      const rn = (edge - 0.77) / 0.14;
      const ridge = 0.24 + 0.62 * Math.pow(w, 0.75) - 0.30 * Math.pow(Math.max(0, w - 0.74) / 0.26, 1.8);
      return rn < ridge ? 'ivory' : 'red';
    }
    if (edge > 0.73) return 'slate';
    if (edge > 0.69) return 'ivory';
    // Central rosette medallion interrupting the diamond checkerboard
    if (r < 0.33) {
      if (r > 0.30) return 'slate';
      if (r > 0.26) return 'red';
      if (r > 0.23) return 'ivory';
      if (r < 0.065) return 'ochre';
      const p = Math.cos(a * 8) * 0.5 + 0.5;
      return r < 0.12 + 0.10 * p ? 'green' : 'ivory';
    }
    // Crisp diagonal diamond-lozenge checkerboard
    const u = Math.floor((x + z) * 5.5 + 16);
    const v = Math.floor((x - z) * 5.5 + 16);
    if ((u + v) % 2 === 0) return 'ivory';
    return ((u * 3 + v) % 4 === 0) ? 'green' : 'slate';
  }

  if (style === 'ivy-scroll') {
    // Dionysiac symposium andron style (Olynthos):
    // Greek key frame + circular green ivy-leaf wreath + 8-petal floral rosette
    if (edge > 0.95) return 'slate';
    if (edge > 0.91) return 'ivory';
    if (edge > 0.79) {
      const along = ax > az ? (z * 3.5) : (x * 3.5);
      const across = (edge - 0.79) / 0.12;
      return isMeander(along, across) ? 'ivory' : 'slate';
    }
    if (edge > 0.76) return 'red';
    // Corner rosette buds
    if (r > 0.73) {
      const cr = Math.hypot(ax - 0.62, az - 0.62);
      if (cr < 0.045) return 'ochre';
      if (cr < 0.10 && Math.cos(Math.atan2(az - 0.62, ax - 0.62) * 6) > 0.1) return 'ivory';
      return 'slate';
    }
    if (r > 0.70) return 'ivory';
    // Running ivy-leaf wreath on deep ivory ground
    if (r > 0.49) {
      const stem = Math.abs(r - 0.595 + 0.042 * Math.sin(a * 10));
      if (stem < 0.015) return 'slate';
      const leafSlot = ((a + Math.PI) / (Math.PI * 2)) * 10;
      const lf = leafSlot - Math.floor(leafSlot);
      const out = (Math.floor(leafSlot) % 2 === 0) ? 1 : -1;
      const lr = 0.595 + out * 0.052;
      const dr = (r - lr) * 14.5;
      const da = (lf - 0.5) * 4.2;
      if (Math.hypot(da, dr - 0.25 * Math.abs(da)) < 0.52) return 'green';
      if (Math.hypot(lf - 0.18, (r - 0.595) * 28) < 0.28) return 'red'; // ivy berry cluster
      return 'ivory';
    }
    if (r > 0.46) return 'slate';
    if (r > 0.43) return 'red';
    if (r > 0.40) return 'ivory';
    if (r < 0.075) return 'ochre';
    if (r < 0.105) return 'ivory';
    const p = ((a + Math.PI) / (Math.PI * 2)) * 8;
    const pf = Math.abs((p - Math.floor(p)) - 0.5) * 2.0;
    const tip = 0.37 - 0.17 * pf * pf;
    if (r < tip) return r < 0.23 ? 'red' : 'ivory';
    return 'slate';
  }

  if (style === 'meander-panel') {
    if (edge > 0.94) return 'slate';
    if (edge > 0.89) return 'ivory';
    if (edge > 0.75) {
      const along = ax > az ? (z * 4.0) : (x * 4.0);
      const across = (edge - 0.75) / 0.14;
      return isMeander(along, across) ? 'ivory' : 'slate';
    }
    if (edge > 0.71) return 'red';
    if (edge > 0.67) return 'ivory';
    // Central rosette medallion on cream pebble field
    if (r < 0.44) {
      if (r > 0.40) return 'slate';
      if (r > 0.35) return 'red';
      if (r > 0.32) return 'ivory';
      if (r > 0.11) {
        const petal = Math.cos(a * 8) * 0.5 + 0.5;
        const tip = 0.20 + 0.11 * petal;
        if (r < tip) return (Math.floor(((a + Math.PI) / (Math.PI * 2)) * 16) % 2 === 0) ? 'slate' : 'green';
        return 'ivory';
      }
      if (r > 0.06) return 'ochre';
      return 'red';
    }
    return 'ivory';
  }

  // Outer square meander border shared by 'rosette' & 'wheel'
  if (edge > 0.95) return 'slate';
  if (edge > 0.91) return 'ivory';
  if (edge > 0.79) {
    const along = ax > az ? (z * 3.5) : (x * 3.5);
    const across = (edge - 0.79) / 0.12;
    return isMeander(along, across) ? 'ivory' : 'slate';
  }
  if (edge > 0.76) return 'red';

  // Spandrel corner palmettes between square border and circular wave ring
  if (r > 0.74) {
    const cx = ax - 0.63, cz = az - 0.63;
    const cr = Math.hypot(cx, cz);
    if (cr < 0.14 && cr > 0.025) {
      const ca = Math.atan2(cz, cx);
      if (Math.cos(ca * 5) > 0.25) return 'ivory';
      if (cr < 0.06) return 'ochre';
    }
    return 'slate';
  }

  // Outer thin rings
  if (r > 0.71) return 'ivory';
  if (r > 0.56) return isWaveCrest(a, r, style === 'wheel' ? 14 : 16, 0.56, 0.71) ? 'ivory' : 'slate';
  if (r > 0.52) return 'red';
  if (r > 0.49) return 'ivory';

  if (style === 'wheel') {
    // Bold 8-ray spoked Classical wheel medallion
    if (r < 0.09) return 'ochre';
    if (r < 0.13) return 'ivory';
    const seg = Math.floor((((a + Math.PI) / (Math.PI * 2)) * 16)) % 16;
    const band = Math.floor((r - 0.13) * 14);
    if ((seg + band) % 2 === 0) return 'ivory';
    return (seg % 4 === 1) ? 'red' : 'slate';
  }

  // Default 'rosette': Olynthos 12-petal concentric Attic "sun" rosette
  if (r > 0.45) return 'green';
  if (r > 0.42) return 'ivory';
  if (r < 0.075) return 'ochre';
  if (r < 0.105) return 'ivory';
  const petals = 12;
  const p = ((a + Math.PI) / (Math.PI * 2)) * petals;
  const pf = Math.abs((p - Math.floor(p)) - 0.5) * 2.0; // 0 at center, 1 at edge
  const petalLen = 0.40 - 0.18 * pf * pf;
  if (r < petalLen) {
    if (r < 0.22) return 'red';
    if (r < 0.30) return 'green';
    return 'ivory';
  }
  return 'slate';
}

/**
 * Generates paired albedo + bump CanvasTextures for a river-pebble mosaic.
 * Uses jittered ellipses so every individual natural stone catches raking light.
 */
export function getPebbleMosaicMaterial(style = 'rosette', seed = 1) {
  const key = `${style}:${seed}`;
  if (_matCache.has(key)) return _matCache.get(key);

  const N = 1024;
  const albedo = document.createElement('canvas');
  albedo.width = N; albedo.height = N;
  const actx = albedo.getContext('2d');
  if (!actx) return new THREE.MeshStandardMaterial({ name: `pebble-mosaic:${style}`, color: 0xc8bca6, roughness: 0.62 });
  const aImg = actx.createImageData(N, N);
  const aData = aImg.data;

  const bump = document.createElement('canvas');
  bump.width = N; bump.height = N;
  const bctx = bump.getContext('2d');
  if (!bctx) return new THREE.MeshStandardMaterial({ name: `pebble-mosaic:${style}`, color: 0xc8bca6, roughness: 0.62 });
  const bImg = bctx.createImageData(N, N);
  const bData = bImg.data;

  const rng = mulberry32(seed * 7919 + style.length * 313);

  // Fill warm tinted lime-mortar grout base matching the local motif band so
  // crisp Olynthos wave-crests and Greek keys never dissolve into grey speckles
  for (let py = 0; py < N; py++) {
    const nz = (py / N) * 2 - 1;
    for (let px = 0; px < N; px++) {
      const nx = (px / N) * 2 - 1;
      const m = PALETTE[sampleMotif(nx, nz, style)];
      const i = py * N + px;
      const j = (rng() - 0.5) * 10;
      aData[i * 4]     = Math.max(0, Math.min(255, Math.round(PALETTE.mortar[0] * 0.58 + m[0] * 0.42 + j)));
      aData[i * 4 + 1] = Math.max(0, Math.min(255, Math.round(PALETTE.mortar[1] * 0.58 + m[1] * 0.42 + j)));
      aData[i * 4 + 2] = Math.max(0, Math.min(255, Math.round(PALETTE.mortar[2] * 0.58 + m[2] * 0.42 + j)));
      aData[i * 4 + 3] = 255;
      bData[i * 4] = bData[i * 4 + 1] = bData[i * 4 + 2] = 42;
      bData[i * 4 + 3] = 255;
    }
  }

  // Stamp ~108x108 tightly packed rounded river pebbles snapped to motif color
  const GRID = 108;
  const cell = N / GRID;
  for (let gy = 0; gy < GRID; gy++) {
    for (let gx = 0; gx < GRID; gx++) {
      const cx = (gx + 0.30 + rng() * 0.40) * cell;
      const cy = (gy + 0.30 + rng() * 0.40) * cell;
      const nx = (cx / N) * 2 - 1;
      const nz = (cy / N) * 2 - 1;
      const cKey = sampleMotif(nx, nz, style);
      const base = PALETTE[cKey];
      const shade = (rng() - 0.5) * 16;
      const rw = cell * (0.46 + rng() * 0.11);
      const rh = cell * (0.41 + rng() * 0.11);
      const ang = rng() * Math.PI;
      const ca = Math.cos(ang), sa = Math.sin(ang);

      const x0 = Math.max(0, Math.floor(cx - rw - 1));
      const x1 = Math.min(N - 1, Math.ceil(cx + rw + 1));
      const y0 = Math.max(0, Math.floor(cy - rh - 1));
      const y1 = Math.min(N - 1, Math.ceil(cy + rh + 1));
      for (let py = y0; py <= y1; py++) {
        for (let px = x0; px <= x1; px++) {
          const dx = px - cx, dy = py - cy;
          const u = (dx * ca - dy * sa) / rw;
          const v = (dx * sa + dy * ca) / rh;
          const r2 = u * u + v * v;
          if (r2 >= 1) continue;
          const h = Math.sqrt(1 - r2);
          const off = (py * N + px) * 4;
          const bv = Math.round(70 + h * 180);
          if (bv <= bData[off]) continue;
          const lit = 0.84 + 0.18 * h;
          aData[off]     = Math.max(0, Math.min(255, Math.round((base[0] + shade) * lit)));
          aData[off + 1] = Math.max(0, Math.min(255, Math.round((base[1] + shade) * lit)));
          aData[off + 2] = Math.max(0, Math.min(255, Math.round((base[2] + shade) * lit)));
          bData[off] = bData[off + 1] = bData[off + 2] = bv;
        }
      }
    }
  }

  actx.putImageData(aImg, 0, 0);
  bctx.putImageData(bImg, 0, 0);

  const map = new THREE.CanvasTexture(albedo);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const bumpMap = new THREE.CanvasTexture(bump);
  bumpMap.anisotropy = 4;

  const mat = new THREE.MeshStandardMaterial({
    name: `pebble-mosaic:${style}`,
    map,
    bumpMap,
    bumpScale: 0.006,
    roughness: 0.58, // foot-worn satin river pebble sheen
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  });
  _matCache.set(key, mat);
  return mat;
}

/**
 * Returns a flush horizontal mosaic inlay mesh for an interior room floor.
 * Preserves underlying slab walkability (no collision override).
 */
export function makeMosaicInlayMesh({
  name = 'pebble-mosaic-inlay',
  width = 2.6,
  depth = 2.6,
  x = 0,
  y = 0.008,
  z = 0,
  style = 'rosette',
  seed = 1,
  circular = false,
} = {}) {
  const geo = circular
    ? new THREE.CircleGeometry(width * 0.5, 40)
    : new THREE.PlaneGeometry(width, depth);
  geo.rotateX(-Math.PI * 0.5);
  const mesh = new THREE.Mesh(geo, getPebbleMosaicMaterial(style, seed));
  mesh.name = name;
  mesh.position.set(x, y, z);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  mesh.userData.noMerge = true;
  mesh.userData.walkable = false;
  return mesh;
}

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
  if (!ctx) return new THREE.MeshStandardMaterial({ name: 'temple-eleusinian-inlay', color: 0x31363f, roughness: 0.36 });

  const b = document.createElement('canvas');
  b.width = W; b.height = H;
  const bctx = b.getContext('2d');
  if (!bctx) return new THREE.MeshStandardMaterial({ name: 'temple-eleusinian-inlay', color: 0x31363f, roughness: 0.36 });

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
  mesh.userData.walkable = false;
  return mesh;
}
