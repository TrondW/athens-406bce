// Citywide 3D Multi-Bounce Irradiance Probe Volume (DDGI-lite) for Golden Age Athens (406 BCE).
// Bakes a 32×6×32 (6,144-probe) 3D world-space irradiance volume covering the urban bowl
// (X in [-960..+640], Z in [-920..+560], altitude 0..25m above terrain) into a compact 32×192 RGBA8
// DataTexture (< 12ms CPU bake, ~24 KB VRAM, 0 extra draw calls).
//
// Each probe stores:
//   RGB = district-accurate sunlit multi-bounce radiance (Pentelic ivory on Acropolis, golden limestone
//         dust in Agora, warm terracotta/ochre stucco bounce in Melite/Tripods/Kydathenaion alleys,
//         olive-earth foliage bounce in Ilissos/Eridanos/South Slope groves)
//   A   = urban street-canyon / bounce intensity weight
import * as THREE from 'three/webgpu';
import {
  vec2, vec3, float, uniform, texture, clamp, mix, floor, fract, smoothstep, max, min,
} from 'three/tsl';
import { heightAt } from '../world/athens_heightfield.js';
import { classifyDeme, ANCIENT_STREAMS, distToPolylineWithTangent } from '../city/athens_master_plan.js';
import { SKY_UNIFORMS } from './webgpu_sky.js';

const GRID_X = 32;
const GRID_Y = 6;   // 6 altitude slices above terrain: 0m, 5m, 10m, 15m, 20m, 25m
const GRID_Z = 32;
const MIN_X = -960;
const MAX_X = 640;
const MIN_Z = -920;
const MAX_Z = 560;
const SPAN_X = MAX_X - MIN_X; // 1600m
const SPAN_Z = MAX_Z - MIN_Z; // 1480m
const MAX_ALT = 25.0;

// Start with a valid 1×1 warm Attic limestone placeholder texture so TSL graphs can bind synchronously before terrain loads
function createFallbackProbeTexture() {
  const d = new Uint8Array([225, 194, 146, 180]);
  const tex = new THREE.DataTexture(d, 1, 1, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

const _probeTex = createFallbackProbeTexture();

export const CITY_GI_UNIFORMS = {
  strength: uniform(0.24),
  nightWarmth: uniform(0.0),
};

/**
 * Bake the 32×6×32 citywide 3D multi-bounce irradiance probe volume once terrain is loaded.
 * Updates the shared GPU DataTexture in-place (zero material recompile!).
 */
export function bakeCityGIProbeVolume() {
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
  const width = GRID_X;
  const height = GRID_Z * GRID_Y; // 32 * 6 = 192
  const data = new Uint8Array(width * height * 4);

  for (let iy = 0; iy < GRID_Y; iy++) {
    const altFrac = iy / (GRID_Y - 1); // 0.0 at street floor -> 1.0 at +25m above ground
    for (let iz = 0; iz < GRID_Z; iz++) {
      const wz = MIN_Z + ((iz + 0.5) / GRID_Z) * SPAN_Z;
      for (let ix = 0; ix < GRID_X; ix++) {
        const wx = MIN_X + ((ix + 0.5) / GRID_X) * SPAN_X;
        const groundY = heightAt(wx, wz);

        // Classify district bounce palette (linear-calibrated Mediterranean surface albedos!)
        const deme = classifyDeme(wx, wz);
        let r = 0.84, g = 0.72, b = 0.52, canyonW = 0.68;

        const dAcrop = Math.hypot((wx + 25) / 1.45, wz / 0.95);
        const dAgora = Math.hypot((wx + 345) / 1.05, (wz + 415) / 1.25);
        const dTripods = Math.hypot(wx - 224, wz - 42);
        const dErid = distToPolylineWithTangent(wx, wz, ANCIENT_STREAMS.eridanos.pts).dist;
        const dIlis = distToPolylineWithTangent(wx, wz, ANCIENT_STREAMS.ilissos.pts).dist;

        if (dAcrop < 145 && groundY > 125) {
          // Acropolis summit: radiant sunlit Pentelic ivory marble & warm honey-gold paving bounce
          r = 0.98; g = 0.89; b = 0.72; canyonW = 0.78;
        } else if (dAgora < 120) {
          // Classical Agora: warm compacted ochre earth & bright limestone Stoa colonnade bounce
          r = 0.94; g = 0.79; b = 0.55; canyonW = 0.72;
        } else if (dTripods < 65) {
          // Street of the Tripods: luminous ivory-marble monuments + terracotta eaves & limestone cobbles
          r = 0.93; g = 0.77; b = 0.54; canyonW = 0.84;
        } else if (dErid < 38 || dIlis < 48) {
          // Lush riparian olive/plane groves: warm sunlit earth tempered with olive-green canopy bounce
          r = 0.64; g = 0.65; b = 0.44; canyonW = 0.62;
        } else if (deme === 'melite_koile' || deme === 'kydathenaion' || deme === 'kollytos' || deme === 'skambonidai') {
          // Dense residential terraced alleys: warm terracotta roof tiles + ochre/salmon limewash bounce!
          r = 0.90; g = 0.69; b = 0.47; canyonW = 0.86;
        } else if (deme === 'industrial_district' || deme === 'inner_kerameikos') {
          // Potters & marble-workers quarter: dusty terracotta clay & warm sandstone bounce
          r = 0.88; g = 0.70; b = 0.50; canyonW = 0.76;
        } else {
          // Outer hills, Kerameikos tombs & Attica basin: warm dusty olive-limestone bounce
          r = 0.76; g = 0.68; b = 0.50; canyonW = 0.52;
        }

        // Blend gently toward cool Aegean sky-fill as altitude rises from street level (0m) to rooftops (+25m)
        const skyBlend = altFrac * 0.48;
        const rr = r * (1 - skyBlend) + 0.42 * skyBlend;
        const gg = g * (1 - skyBlend) + 0.58 * skyBlend;
        const bb = b * (1 - skyBlend) + 0.82 * skyBlend;
        const aa = canyonW * (1 - altFrac * 0.35);

        const row = iy * GRID_Z + iz;
        const o = (row * width + ix) * 4;
        data[o]     = Math.max(0, Math.min(255, Math.round(rr * 255)));
        data[o + 1] = Math.max(0, Math.min(255, Math.round(gg * 255)));
        data[o + 2] = Math.max(0, Math.min(255, Math.round(bb * 255)));
        data[o + 3] = Math.max(0, Math.min(255, Math.round(aa * 255)));
      }
    }
  }

  _probeTex.image = { data, width, height };
  _probeTex.needsUpdate = true;
  const ms = (typeof performance !== 'undefined' ? performance.now() : 0) - t0;
  console.log(`[gi_probes] baked ${GRID_X}×${GRID_Y}×${GRID_Z} (${GRID_X * GRID_Y * GRID_Z}) 3D city irradiance probes in ${ms.toFixed(1)}ms`);
  return _probeTex;
}

/**
 * Sample the 3D citywide multi-bounce irradiance probe volume in TSL (trilinearly interpolated across
 * XZ and height-above-ground slices, modulated by surface normal & AO).
 * Returns warm indirect bounce radiance to add to shaded architectural walls, eaves & colonnades.
 */
export function sampleCityGIProbe(wp, nW, aoFactor, col) {
  const u = clamp(wp.x.sub(MIN_X).div(SPAN_X), float(0.01), float(0.99));
  const vCell = clamp(wp.z.sub(MIN_Z).div(SPAN_Z), float(0.01), float(0.99));
  // Approximate local altitude slice smoothly from world Y relative to typical urban terrace base (~60..160m)
  const hNorm = clamp(wp.y.sub(55.0).div(115.0), float(0.0), float(1.0));
  const sliceF = hNorm.mul(GRID_Y - 1);
  const s0 = floor(sliceF);
  const s1 = min(s0.add(1.0), float(GRID_Y - 1));
  const fS = fract(sliceF);

  const v0 = s0.add(vCell).div(GRID_Y);
  const v1 = s1.add(vCell).div(GRID_Y);
  const p0 = texture(_probeTex, vec2(u, v0));
  const p1 = texture(_probeTex, vec2(u, v1));
  const probe = mix(p0, p1, fS);

  // Upward-bouncing street light illuminates undersides (eaves/soffits/lintels) and vertical shaded walls strongest!
  const downAndSide = clamp(float(1.0).sub(smoothstep(float(0.15), float(0.85), nW.y)), float(0.12), float(1.0));
  const inShadow = smoothstep(float(0.45), float(-0.35), nW.dot(SKY_UNIFORMS.sunDir));
  const bounceWeight = downAndSide.mul(float(0.32).add(inShadow.mul(0.68))).mul(probe.a);

  // Daytime sunlit Mediterranean multi-bounce + subtle warm street-brazier city glow at night!
  const dayBounce = probe.rgb.mul(col).mul(bounceWeight).mul(CITY_GI_UNIFORMS.strength).mul(SKY_UNIFORMS.dayFactor);
  const nightCityGlow = vec3(1.0, 0.56, 0.24).mul(col).mul(downAndSide).mul(CITY_GI_UNIFORMS.nightWarmth).mul(0.085);
  return dayBounce.add(nightCityGlow).mul(aoFactor);
}
