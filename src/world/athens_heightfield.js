// Georeferenced 406 BCE Athens & Attica DEM Heightfield Loader & Query API.
// Loads binary Float32 ENU heightfields produced by pipeline/build_athens_terrain.py:
//   - Core 2.4 x 2.4 km high-res grid (~2.34 m/px) for Acropolis, Agora, Slopes, Pnyx, Areopagus
//   - Macro 30 x 30 km Attica basin grid (~29.3 m/px) for Hymettus, Penteli, Parnitha, Piraeus, Salamis
// Coordinate frame: Local Acropolis ENU (+X East, +Y Up meters ASL, -Z North).

import {cutAsclepieionTerrace} from '../arch/asclepieion.js';

export const SEA_LEVEL = 0.0;

let _meta = null;
let _core = null;  // Float32Array (N*N)
let _macro = null; // Float32Array (N*N)
let _coreN = 0, _coreHalf = 1200;
let _macroN = 0, _macroHalf = 15000;

/**
 * Sculpt the historically authentic concave Acropolis South Slope hillside amphitheatre bowl
 * for the 5th-century Theatre of Dionysus directly into the core DEM heightfield (`_core`)!
 * Excavates the flat orchestra terrace into the hillside and raises/blends natural earthen
 * flanks around both wings of the koilon so the theatre truly nests INTO the Acropolis slope
 * instead of sitting on top as standalone bleachers.
 */
function sculptTheatreOfDionysusBowl(data, N, halfExtent) {
  const cx = 92.11;
  const cz = 100.79;
  // Exact match to `bearingToRotY(168.0)` in src/geo/enu.js: local +Z faces South-SSE (+12°), local -Z ascends Acropolis North!
  const rad168 = (168.0 * Math.PI) / 180;
  const rotY = Math.atan2(Math.sin(rad168), -Math.cos(rad168));
  const cosR = Math.cos(rotY);
  const sinR = Math.sin(rotY);

  // Reference elevation at Theatre orchestra center (carved gently ~1.2m into the slope so Skene & Sanctuary align!)
  const baseH = sampleBilinear(data, N, halfExtent, cx, cz) - 1.15;
  const step = (2 * halfExtent) / (N - 1);

  const iMin = Math.max(0, Math.floor((cx - 46 + halfExtent) / step));
  const iMax = Math.min(N - 1, Math.ceil((cx + 46 + halfExtent) / step));
  const jMin = Math.max(0, Math.floor((cz - 46 + halfExtent) / step));
  const jMax = Math.min(N - 1, Math.ceil((cz + 46 + halfExtent) / step));

  const smooth = (e0, e1, v) => {
    const t = Math.max(0, Math.min(1, (v - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };

  for (let j = jMin; j <= jMax; j++) {
    const wz = -halfExtent + j * step;
    for (let i = iMin; i <= iMax; i++) {
      const wx = -halfExtent + i * step;
      const dx = wx - cx;
      const dz = wz - cz;
      // Inverse of Three.js Y-rotation `rotY`: world (dx, dz) -> local (lx, lz)
      // Three.js rotation.y maps local (lx, lz) -> world (lx*cosR + lz*sinR, -lx*sinR + lz*cosR)
      const lx = dx * cosR - dz * sinR;
      const lz = dx * sinR + dz * cosR;

      const curH = data[j * N + i];

      // Unified seamless blend between the flat orchestra floor (`rad < 11.4m` + south extension to Skene)
      // and the concave horseshoe Acropolis hillside bowl (`rad 11.4..29m`, natural rim berms `29..41m`) —
      // zero `continue;` seam so terrain stays cleanly `-0.35..-0.82m` below ALL 16 tiers with zero dirt poke-through!
      const rz = lz - 4.0;
      const rad = Math.hypot(lx * 0.94, rz);
      // Smooth 10m natural Acropolis hillside flank transition (replaces abrupt 4m 55° triangular wedge in S10!)
      const isBowl = rz < 7.5 ? smooth(7.5, -2.5, rz) : 0;
      const isOrchSouth = (lz > -2.0 && lz < 14.5 && Math.abs(lx) < 16.5)
        ? (1 - smooth(10.0, 14.5, lz)) * (1 - smooth(11.5, 16.5, Math.abs(lx)))
        : 0;
      const wTotal = Math.max(isBowl * (1 - smooth(29.0, 41.0, rad)), isOrchSouth);
      if (wTotal > 0.001) {
        const seatSlopeH = baseH + Math.max(0, (rad - 11.4) * 0.56);
        const rimBerms = smooth(29.2, 33.5, rad) * (1 - smooth(35.0, 41.0, rad)) * 1.45 * smooth(-2.0, -9.0, rz);
        const targetH = rad < 11.4 ? (baseH - 0.15) : (seatSlopeH - 0.35 + rimBerms);
        data[j * N + i] = curH * (1 - wTotal) + targetH * wTotal;
      }
    }
  }
}

export async function loadAthensTerrain(baseUrl = '') {
  if (_meta && _core && _macro) return _meta;
  const metaRes = await fetch(`${baseUrl}/external_assets/terrain/athens_terrain_meta.json`);
  if (!metaRes.ok) throw new Error(`Failed to load athens_terrain_meta.json (${metaRes.status})`);
  _meta = await metaRes.json();

  const [coreBuf, macroBuf] = await Promise.all([
    fetch(`${baseUrl}${_meta.core.file}`).then((r) => {
      if (!r.ok) throw new Error(`Failed to load core terrain (${r.status})`);
      return r.arrayBuffer();
    }),
    fetch(`${baseUrl}${_meta.macro.file}`).then((r) => {
      if (!r.ok) throw new Error(`Failed to load macro terrain (${r.status})`);
      return r.arrayBuffer();
    }),
  ]);

  _core = new Float32Array(coreBuf);
  _macro = new Float32Array(macroBuf);
  _coreN = _meta.core.gridN;
  _coreHalf = _meta.core.halfExtentM;
  _macroN = _meta.macro.gridN;
  _macroHalf = _meta.macro.halfExtentM;

  // Carve the real concave Acropolis South Slope hillside bowl for the Theatre of Dionysus!
  sculptTheatreOfDionysusBowl(_core, _coreN, _coreHalf);
  cutAsclepieionTerrace(_core, _coreN, _coreHalf);
  return _meta;
}

export function getTerrainMeta() { return _meta; }
export function getCoreGrid() { return { data: _core, gridN: _coreN, halfExtent: _coreHalf }; }
export function getMacroGrid() { return { data: _macro, gridN: _macroN, halfExtent: _macroHalf }; }

function sampleBilinear(data, N, halfExtent, x, z) {
  const fx = ((x + halfExtent) / (2 * halfExtent)) * (N - 1);
  const fz = ((z + halfExtent) / (2 * halfExtent)) * (N - 1);
  const cx = Math.max(0, Math.min(N - 1.0001, fx));
  const cz = Math.max(0, Math.min(N - 1.0001, fz));
  const x0 = cx | 0, z0 = cz | 0;
  const tx = cx - x0, tz = cz - z0;
  const i00 = z0 * N + x0;
  const h00 = data[i00], h10 = data[i00 + 1];
  const h01 = data[i00 + N], h11 = data[i00 + N + 1];
  const h0 = h00 + (h10 - h00) * tx;
  const h1 = h01 + (h11 - h01) * tx;
  return h0 + (h1 - h0) * tz;
}

/** Sample true 406 BCE elevation (meters ASL) at any ENU (x East, z South) coordinate. */
export function heightAt(x, z) {
  if (!_core || !_macro) return 0;
  const ax = Math.abs(x), az = Math.abs(z);
  const r = Math.max(ax, az);
  if (r <= _coreHalf * 0.96) {
    return sampleBilinear(_core, _coreN, _coreHalf, x, z);
  }
  if (r < _coreHalf) {
    const t = (r - _coreHalf * 0.96) / (_coreHalf * 0.04);
    const s = t * t * (3 - 2 * t);
    const hc = sampleBilinear(_core, _coreN, _coreHalf, x, z);
    const hm = sampleBilinear(_macro, _macroN, _macroHalf, x, z);
    return hc * (1 - s) + hm * s;
  }
  if (r <= _macroHalf) {
    return sampleBilinear(_macro, _macroN, _macroHalf, x, z);
  }
  return -3.0;
}

export function normalAt(x, z, eps = 2.0) {
  const hL = heightAt(x - eps, z);
  const hR = heightAt(x + eps, z);
  const hD = heightAt(x, z - eps);
  const hU = heightAt(x, z + eps);
  const nx = hL - hR;
  const ny = 2 * eps;
  const nz = hD - hU;
  const inv = 1 / Math.hypot(nx, ny, nz);
  return [nx * inv, ny * inv, nz * inv];
}

export function slopeAt(x, z, eps = 2.0) {
  return 1 - normalAt(x, z, eps)[1];
}

export function isWater(x, z) {
  return heightAt(x, z) <= SEA_LEVEL;
}
