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

/** Sample motif color key at normalized room coordinates (x, z) ∈ [-1, 1]². */
function sampleMotif(x, z, style) {
  const ax = Math.abs(x), az = Math.abs(z);
  const edge = Math.max(ax, az);
  const r = Math.hypot(x, z);
  const a = Math.atan2(z, x);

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
  const aImg = actx.createImageData(N, N);
  const aData = aImg.data;

  const bump = document.createElement('canvas');
  bump.width = N; bump.height = N;
  const bctx = bump.getContext('2d');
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
