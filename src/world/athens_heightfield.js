// Georeferenced 406 BCE Athens & Attica DEM Heightfield Loader & Query API.
// Loads binary Float32 ENU heightfields produced by pipeline/build_athens_terrain.py:
//   - Core 2.4 x 2.4 km high-res grid (~2.34 m/px) for Acropolis, Agora, Slopes, Pnyx, Areopagus
//   - Macro 30 x 30 km Attica basin grid (~29.3 m/px) for Hymettus, Penteli, Parnitha, Piraeus, Salamis
// Coordinate frame: Local Acropolis ENU (+X East, +Y Up meters ASL, -Z North).

export const SEA_LEVEL = 0.0;

let _meta = null;
let _core = null;  // Float32Array (N*N)
let _macro = null; // Float32Array (N*N)
let _coreN = 0, _coreHalf = 1200;
let _macroN = 0, _macroHalf = 15000;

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
