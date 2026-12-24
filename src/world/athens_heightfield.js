import {inCoastalZone,coastElevation} from '../geo/attic-coast.js';
// Georeferenced 406 BCE Athens & Attica DEM Heightfield Loader & Query API.
// Loads binary Float32 ENU heightfields produced by pipeline/build_athens_terrain.py:
//   - Core 2.4 x 2.4 km high-res grid (~2.34 m/px) for Acropolis, Agora, Slopes, Pnyx, Areopagus
//   - Macro 30 x 30 km Attica basin grid (~29.3 m/px) for Hymettus, Penteli, Parnitha, Piraeus, Salamis
// Coordinate frame: Local Acropolis ENU (+X East, +Y Up meters ASL, -Z North).

import {dionysosSlopeHeight} from '../arch/dionysos-plan.js';
import {cutErechtheionTerrace} from '../arch/erechtheion-plan.js';
import {cutAsclepieionTerrace} from '../arch/asclepieion.js';
import {gradeIlissos} from './ilissos-bed.js';
import {gradeCity} from './city-grading.js';
import {cutSouthTerraces,southGround,nearSouthTerraces} from './south-terraces.js';
import {oldPlan} from '../city/city-plan.js';
import {shapeRock,levelSummit,shapeCourts,raiseKolonos,terraceTholos,gradeAcropolisWays} from './way-grading.js';
import {ANCIENT_ROADS} from '../city/athens_master_plan.js';
import {peripatosMainPts} from '../city/peripatos-line.js';
import {fantasy} from '../data/period.js';
import {hephaisteionLevel} from '../arch/hephaisteion.js';
import {MONUMENTS_406BCE} from '../data/monuments_406bce.js';

export const SEA_LEVEL = 0.0;
export let ilissosLevel = () => .145;

let _meta = null;
let _core = null;  // Float32Array (N*N)
let _macro = null; // Float32Array (N*N)
let _beforeSouth = null; // samples the slope before the southern terraces
let _natural = null; // the same grid before the quarters were levelled
let _coreN = 0, _coreHalf = 1200;
let _macroN = 0, _macroHalf = 15000;

// The orchestra, stage and city terrain share the same reference height.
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

      // Blend the excavation back into the hill beyond the upper benches.
      const rz = lz - 4.0;
      const rad = Math.hypot(lx * 0.94, rz);
      // Smooth 10m natural Acropolis hillside flank transition (replaces abrupt 4m 55° triangular wedge in S10!)
      const isBowl = rz < 7.5 ? smooth(7.5, -2.5, rz) : 0;
      const isOrchSouth = (lz > -2.0 && lz < 14.5 && Math.abs(lx) < 16.5)
        ? (1 - smooth(10.0, 14.5, lz)) * (1 - smooth(11.5, 16.5, Math.abs(lx)))
        : 0;
      const wTotal = Math.max(isBowl * (1 - smooth(29.0, 41.0, rad)), isOrchSouth);
      if (wTotal > 0.001) {
        const relief = dionysosSlopeHeight(lx,lz);
        const seatRise = relief + (Math.max(0,(rad-11.4)*.56)-relief) * smooth(31,36,rad);
        const rimBerms = smooth(32.5, 35.0, rad) * (1 - smooth(35.0, 41.0, rad)) * 1.45 * smooth(-2.0, -9.0, rz);
        const targetH = baseH - 0.15 + seatRise + rimBerms;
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
  const finish=()=>{
    cutSteppedTerraces(_core, _coreN, _coreHalf, TRIPODS_APRON_TERRACES);
    ilissosLevel=gradeIlissos(_core,_coreN,_coreHalf,heightAt);
  };
  const platforms=()=>{
    cutErechtheionTerrace(_core, _coreN, _coreHalf, heightAt);
    cutSteppedTerraces(_core, _coreN, _coreHalf, PARTHENON_WEST_TERRACES);
  };
  // Keep the slope as it was before the ways and quarters were levelled. The
  // seeded houses are chosen from it, so they stay where they were.
  const before=_core.slice();
  platforms();finish();_natural=_core;_core=before;
  if(!oldPlan)shapeRock(_core,_coreN,_coreHalf);
  if(!oldPlan)levelSummit(_core,_coreN,_coreHalf);
  if(!oldPlan)shapeCourts(_core,_coreN,_coreHalf);
  if(!oldPlan)raiseKolonos(hephaisteionLevel(heightAt),MONUMENTS_406BCE.hephaisteion)(_core,_coreN,_coreHalf);
  if(!oldPlan)terraceTholos(MONUMENTS_406BCE.tholos)(_core,_coreN,_coreHalf);
  platforms();
  const line=id=>ANCIENT_ROADS.find(r=>r.id===id).pts;
  if(!oldPlan)gradeAcropolisWays(line('panathenaic_way'),line('peripatos'),peripatosMainPts)(_core,_coreN,_coreHalf);
  if(!fantasy)gradeCity(_core,_coreN,_coreHalf);
  finish();
  if(!fantasy)_beforeSouth=cutSouthTerraces(_core,_coreN,_coreHalf,(d,x,z)=>sampleBilinear(d,_coreN,_coreHalf,x,z));
  return _meta;
}

/**
 * Reusable flat cut-and-fill terrace grader operating on the core DEM grid.
 * Because it mutates `_core` at load time, the rendered mesh, CPU `heightAt()`,
 * paving slabs, pedestals, and walkers all stay 100% synchronized.
 */
export function cutSteppedTerraces(data, N, half, terraces) {
  const step = (2 * half) / (N - 1);
  for (const t of terraces) {
    const fade = t.fade ?? 3.5;
    const i0 = Math.max(0, Math.floor((t.xMin - fade + half) / step));
    const i1 = Math.min(N - 1, Math.ceil((t.xMax + fade + half) / step));
    const j0 = Math.max(0, Math.floor((t.zMin - fade + half) / step));
    const j1 = Math.min(N - 1, Math.ceil((t.zMax + fade + half) / step));
    for (let j = j0; j <= j1; j++) {
      const wz = j * step - half;
      const dz = Math.max(0, t.zMin - wz, wz - t.zMax);
      if (dz > fade) continue;
      for (let i = i0; i <= i1; i++) {
        const wx = i * step - half;
        const dx = Math.max(0, t.xMin - wx, wx - t.xMax);
        const d = Math.hypot(dx, dz);
        if (d >= fade) continue;
        const u = 1 - d / fade;
        const w = u * u * (3 - 2 * u);
        const k = j * N + i;
        const delta = t.mode === 'cut' ? Math.min(0, t.level - data[k]) : (t.level - data[k]);
        data[k] += delta * w;
      }
    }
  }
}

// Full Periclean flat Parthenon summit plateau (cut-only, covering the entire
// temple + east/south esplanades to 150.80 m so no east berm blocks the steps
// and no dirt mounds pile against the podium).
const PARTHENON_WEST_TERRACES = [
  { xMin: -47.0, xMax: 68.0, zMin: -25.5, zMax: 32.0, level: 150.80, fade: 8.0, mode: 'cut' },
];

// Flat cut-only street apron in front of house-of-nikias East stair so the sloping
// Tripods grade never cuts diagonally across the lowest marble tread.
const TRIPODS_APRON_TERRACES = [
  { xMin: 223.8, xMax: 227.2, zMin: 40.6, zMax: 46.2, level: 95.42, fade: 3.2, mode: 'cut' },
];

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
  if (_beforeSouth && nearSouthTerraces(x, z)) return southGround(x, z, _beforeSouth(x, z));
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
    const raw=sampleBilinear(_macro, _macroN, _macroHalf, x, z);
    return inCoastalZone(x,z)?coastElevation(x,z,raw):raw;
  }
  return -3.0;
}

// The slope of the south side before its terraces were cut.
export const beforeSouthTerraces=(x,z)=>(_beforeSouth??heightAt)(x,z);

// Height before the quarters were levelled.
export function naturalHeightAt(x,z){
  if(!_natural||Math.max(Math.abs(x),Math.abs(z))>_coreHalf*.96)return heightAt(x,z);
  return sampleBilinear(_natural,_coreN,_coreHalf,x,z);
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
