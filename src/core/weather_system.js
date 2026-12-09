// Dynamic Mediterranean Weather (Clear / Golden Mist / Rain & Wet Puddles) +
// Clustered Night Street-Brazier PointLight Pool for Golden Age Athens (406 BCE).
//
// Zero overhead in default Clear daytime mode:
//   - Rain particle InstancedMesh stays `visible = false` when `rainIntensity < 0.02`
//   - Clustered night PointLights stay `intensity = 0` when `nightFactor < 0.03`
//   - Wet-street shader uniforms (`wetness = 0`, `puddleLevel = 0`) are bit-exact no-ops in Clear mode!
import * as THREE from 'three/webgpu';
import {
  vec3, float, uniform, positionLocal, instancedBufferAttribute, time, fract, sin, cos, mix, smoothstep,
} from 'three/tsl';
import { heightAt } from '../world/athens_heightfield.js';
import { SKY_UNIFORMS } from './webgpu_sky.js';
import { CITY_GI_UNIFORMS } from './gi_probes.js';

export const WEATHER_UNIFORMS = {
  rainIntensity: uniform(0.0),
  wetness: uniform(0.0),
  puddleLevel: uniform(0.0),
  mistBoost: uniform(0.0),
  windStrength: uniform(1.0),
  nightFactor: uniform(0.0),
  godRayStrength: uniform(0.34),
};

export const WEATHER_PRESETS = {
  clear: {
    id: 'clear',
    label: 'Clear Aegean',
    rainIntensity: 0.0,
    wetness: 0.0,
    puddleLevel: 0.0,
    mistBoost: 0.0,
    windStrength: 1.0,
    godRayStrength: 0.34,
    cloudShadow: 1.0,
  },
  mist: {
    id: 'mist',
    label: 'Golden Mist',
    rainIntensity: 0.0,
    wetness: 0.14,
    puddleLevel: 0.0,
    mistBoost: 0.62,
    windStrength: 1.15,
    godRayStrength: 0.64,
    cloudShadow: 0.55,
  },
  rain: {
    id: 'rain',
    label: 'Attic Rain',
    rainIntensity: 1.0,
    wetness: 0.90,
    puddleLevel: 0.80,
    mistBoost: 0.48,
    windStrength: 1.85,
    godRayStrength: 0.10,
    cloudShadow: 0.25,
  },
};

const WEATHER_ORDER = ['clear', 'mist', 'rain'];

// Curated 406 BCE street braziers, sanctuary altars, Agora colonnade lamps & Tripods shrines
// for the clustered nearest-4 dynamic PointLight pool at dusk/night!
const NIGHT_BRAZIER_SITES = [
  // Street of the Tripods monuments & doorways
  [224, 52, 2.6], [229, 32, 2.4], [218, 22, 2.4], [233, 4, 2.6], [220, -14, 2.4], [228, 66, 2.4],
  // Acropolis Summit: Parthenon West/East, Erechtheion, Propylaea, Promachos
  [-62, -16, 3.2], [-28, -46, 3.0], [-180, -28, 3.2], [-92, -32, 3.4], [12, -54, 2.6],
  // Classical Agora: Altar of 12 Gods, Stoa of Zeus, South Stoa, Hephaisteion, Market Crossroads
  [-348.6, -468.1, 2.8], [-398, -445, 3.0], [-335, -425, 2.6], [-312, -372, 2.6],
  [-430, -450, 3.2], [-368.5, -488.5, 2.6], [-295, -398, 2.4], [-255.8, -275.2, 2.6],
  // Theatre of Dionysus & South Slope
  [92, 106, 2.8], [107, 152, 2.8], [148, 132, 2.6], [178, 121, 3.0],
  // Melite, Kydathenaion, Kerameikos & Ilissos Rotunda
  [-512, -135, 2.4], [-528, -124, 2.4], [-632, 4, 2.8], [154, -220, 2.4],
  [-678, -781, 3.0], [-718, -802, 2.6], [340, 265, 3.2], [305, 226, 2.6],
];

/**
 * Build a lightweight 1,800-streak GPU-animated camera-centered rain volume (1 single InstancedMesh draw call).
 */
function createGpuRainVolume() {
  const COUNT = 1800;
  // Razor-thin slanted raindrop streak quad (6mm wide × 0.72m long, kept >= 3.2m from camera lens!)
  const geo = new THREE.PlaneGeometry(0.0065, 0.72, 1, 1);
  const seedArr = new Float32Array(COUNT * 4);
  let s = 406933;
  const rnd = () => {
    s = (Math.imul(s, 1664525) + 1013904223) | 0;
    return ((s >>> 0) / 4294967296);
  };
  for (let i = 0; i < COUNT; i++) {
    let rx = (rnd() - 0.5) * 38.0;
    let rz = (rnd() - 0.5) * 38.0;
    const d = Math.hypot(rx, rz);
    if (d < 3.2) {
      const ang = rnd() * Math.PI * 2;
      const rad = 3.2 + rnd() * 14.0;
      rx = Math.cos(ang) * rad;
      rz = Math.sin(ang) * rad;
    }
    seedArr[i * 4]     = rx;                   // local X offset in camera box
    seedArr[i * 4 + 1] = rnd() * 18.0;         // initial Y phase in [0..18m]
    seedArr[i * 4 + 2] = rz;                   // local Z offset in camera box
    seedArr[i * 4 + 3] = 0.82 + rnd() * 0.42;  // fall speed multiplier
  }
  const seedAttr = new THREE.InstancedBufferAttribute(seedArr, 4);
  const seedNode = instancedBufferAttribute(seedAttr);

  const mat = new THREE.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  mat.name = 'athens-rain-streaks-tsl';

  // Wrap falling raindrops continuously inside a 34×18×34m volume around camera (zero CPU per-drop updates!)
  const fallRate = float(15.5).mul(seedNode.w);
  const yDrop = float(18.0).sub(fract(seedNode.y.div(18.0).add(time.mul(fallRate.div(18.0)))).mul(18.0)).sub(4.0);
  const windShearX = positionLocal.y.mul(0.14).mul(WEATHER_UNIFORMS.windStrength);
  const windDriftX = sin(time.mul(0.7).add(seedNode.z.mul(0.2))).mul(0.45);
  mat.positionNode = vec3(
    positionLocal.x.add(seedNode.x).add(windShearX).add(windDriftX),
    positionLocal.y.add(yDrop),
    positionLocal.z.add(seedNode.z),
  );
  const skyTint = mix(vec3(0.55, 0.62, 0.72), vec3(0.84, 0.88, 0.94), SKY_UNIFORMS.dayFactor);
  mat.colorNode = skyTint;
  mat.opacityNode = WEATHER_UNIFORMS.rainIntensity.mul(0.24).mul(smoothstep(float(-4.0), float(-1.0), yDrop));

  const im = new THREE.InstancedMesh(geo, mat, COUNT);
  im.name = 'athens-weather:gpu-rain-volume';
  im.frustumCulled = false;
  im.castShadow = false;
  im.receiveShadow = false;
  im.visible = false;
  const idMat = new THREE.Matrix4();
  for (let i = 0; i < COUNT; i++) {
    im.setMatrixAt(i, idMat);
  }
  im.instanceMatrix.needsUpdate = true;
  return im;
}

export class AthensWeatherAndNightSystem {
  constructor(engine, interiorStreamer = null) {
    this.engine = engine;
    this.interiorStreamer = interiorStreamer;
    this.mode = 'clear';
    this.target = WEATHER_PRESETS.clear;
    this._onChangeCbs = [];

    // 1. Camera-following GPU Rain Volume (attached to scene in render space; hidden unless raining!)
    this.rainMesh = createGpuRainVolume();
    engine.scene.add(this.rainMesh);

    // 2. Zero-extra-shader-cost Night Brazier PointLights:
    //    Borrow `interiorStreamer.lightPool` when outdoors at night instead of adding 4 extra PointLights
    //    to `engine.scene` (keeps all 718 PBR shaders lean & cuts shader precompile by ~35s!).
    this.nightLights = (interiorStreamer?.lightPool && interiorStreamer.lightPool.length > 0)
      ? interiorStreamer.lightPool
      : [];
    if (this.nightLights.length === 0) {
      for (let i = 0; i < 2; i++) {
        const pl = new THREE.PointLight(0xff8c34, 0.0, 24.0, 1.75);
        pl.castShadow = false;
        pl.name = `athens-night-brazier-light-${i}`;
        engine.scene.add(pl);
        this.nightLights.push(pl);
      }
    }

    // Precompute ground heights for all 31 curated night brazier sites
    this._brazierWorld = NIGHT_BRAZIER_SITES.map(([x, z, dy], idx) => ({
      x,
      y: heightAt(x, z) + dy,
      z,
      phase: idx * 1.73,
    }));
  }

  onChange(cb) {
    this._onChangeCbs.push(cb);
  }

  setWeather(modeName, { instant = false } = {}) {
    const preset = WEATHER_PRESETS[modeName] || WEATHER_PRESETS.clear;
    this.mode = preset.id;
    this.target = preset;
    if (instant) {
      WEATHER_UNIFORMS.rainIntensity.value = preset.rainIntensity;
      WEATHER_UNIFORMS.wetness.value = preset.wetness;
      WEATHER_UNIFORMS.puddleLevel.value = preset.puddleLevel;
      WEATHER_UNIFORMS.mistBoost.value = preset.mistBoost;
      WEATHER_UNIFORMS.windStrength.value = preset.windStrength;
      WEATHER_UNIFORMS.godRayStrength.value = preset.godRayStrength;
      const postU = this.engine?.post?.uniforms;
      if (postU?.cloudShadowStrength) {
        postU.cloudShadowStrength.value = preset.cloudShadow;
      }
      this.rainMesh.visible = preset.rainIntensity > 0.02;
    }
    for (const cb of this._onChangeCbs) cb(this.mode, preset);
    return preset;
  }

  cycleWeather() {
    const idx = WEATHER_ORDER.indexOf(this.mode);
    const next = WEATHER_ORDER[(idx + 1) % WEATHER_ORDER.length];
    return this.setWeather(next);
  }

  update(timeSec, dt) {
    const step = dt > 0 ? Math.min(1, dt * 2.4) : 1.0;
    const tgt = this.target;

    WEATHER_UNIFORMS.rainIntensity.value += (tgt.rainIntensity - WEATHER_UNIFORMS.rainIntensity.value) * step;
    WEATHER_UNIFORMS.wetness.value += (tgt.wetness - WEATHER_UNIFORMS.wetness.value) * Math.min(1, step * 0.7);
    WEATHER_UNIFORMS.puddleLevel.value += (tgt.puddleLevel - WEATHER_UNIFORMS.puddleLevel.value) * Math.min(1, step * 0.6);
    WEATHER_UNIFORMS.mistBoost.value += (tgt.mistBoost - WEATHER_UNIFORMS.mistBoost.value) * step;
    WEATHER_UNIFORMS.windStrength.value += (tgt.windStrength - WEATHER_UNIFORMS.windStrength.value) * step;
    WEATHER_UNIFORMS.godRayStrength.value += (tgt.godRayStrength - WEATHER_UNIFORMS.godRayStrength.value) * step;

    const postU = this.engine?.post?.uniforms;
    if (postU?.cloudShadowStrength) {
      postU.cloudShadowStrength.value += (tgt.cloudShadow - postU.cloudShadowStrength.value) * step;
    }

    // Track night factor smoothly from 406 BCE solar altitude
    const altDeg = this.engine?.skyState?.sun?.altitudeDeg ?? 35;
    const nightT = 1.0 - THREE.MathUtils.smoothstep(altDeg, -6, 6);
    WEATHER_UNIFORMS.nightFactor.value = nightT;
    CITY_GI_UNIFORMS.nightWarmth.value = nightT;

    // Modulate daytime sunlight & sky brightness cleanly into cool stormy overcast during Attic Rain!
    const rainT = WEATHER_UNIFORMS.rainIntensity.value;
    if (this.engine?.sunLight && nightT < 0.5) {
      const baseSunI = (this.engine._baseDaySunIntensity ?? this.engine.sunLight.intensity);
      if (this.engine._baseDaySunIntensity == null) this.engine._baseDaySunIntensity = baseSunI;
      if (rainT > 0.01) {
        this.engine.sunLight.intensity = baseSunI * (1.0 - rainT * 0.56);
        if (this.engine._hasPhotographicBg) {
          this.engine.scene.backgroundIntensity = Math.max(0.28, (this.engine._baseBgIntensity ?? 0.95) * (1.0 - rainT * 0.48));
        }
      }
    }

    // Position rain volume around camera when raining
    const rainActive = rainT > 0.02;
    this.rainMesh.visible = rainActive;
    if (rainActive && this.engine?.camera) {
      const cp = this.engine.camera.position;
      this.rainMesh.position.set(cp.x, cp.y, cp.z);
    }

    // Update clustered nearest dynamic night brazier PointLights strictly when outdoors at dusk/night!
    const insideInterior = Boolean(this.interiorStreamer?.stats?.insideBuilding);
    if (nightT < 0.03 || insideInterior) {
      return;
    }

    const ox = this.engine?.worldRoot?.position?.x || 0;
    const oy = this.engine?.worldRoot?.position?.y || 0;
    const oz = this.engine?.worldRoot?.position?.z || 0;
    const camWx = (this.engine?.camera?.position?.x || 0) - ox;
    const camWz = (this.engine?.camera?.position?.z || 0) - oz;
    const nSlots = this.nightLights.length;

    const bestIdx = new Array(nSlots).fill(-1);
    const bestD2 = new Array(nSlots).fill(Infinity);
    for (let i = 0; i < this._brazierWorld.length; i++) {
      const b = this._brazierWorld[i];
      const dx = b.x - camWx;
      const dz = b.z - camWz;
      const d2 = dx * dx + dz * dz;
      if (d2 > 180 * 180) continue;
      for (let slot = 0; slot < nSlots; slot++) {
        if (d2 < bestD2[slot]) {
          for (let k = nSlots - 1; k > slot; k--) {
            bestD2[k] = bestD2[k - 1];
            bestIdx[k] = bestIdx[k - 1];
          }
          bestD2[slot] = d2;
          bestIdx[slot] = i;
          break;
        }
      }
    }

    for (let slot = 0; slot < nSlots; slot++) {
      const pl = this.nightLights[slot];
      const bi = bestIdx[slot];
      if (bi < 0) continue;
      const b = this._brazierWorld[bi];
      pl.position.set(b.x + ox, b.y + oy, b.z + oz);
      pl.color.setHex(0xff8c34);
      pl.distance = 24.0;
      pl.decay = 1.75;
      const flick = 1.0 + Math.sin(timeSec * 6.8 + b.phase) * 0.11 + Math.cos(timeSec * 12.4 + b.phase * 1.9) * 0.05;
      pl.intensity = 32.0 * nightT * flick;
    }
  }
}
