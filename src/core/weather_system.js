// Dynamic Mediterranean Weather (Clear / Golden Mist / Rain & Wet Puddles) +
// night lamps (night-lights.js) for Golden Age Athens (406 BCE).
//
// Zero overhead in default Clear daytime mode:
//   - Rain lines stay `visible = false` when `rainIntensity < 0.02`
//   - Wet-street shader uniforms (`wetness = 0`, `puddleLevel = 0`) are bit-exact no-ops in Clear mode!
import * as THREE from 'three/webgpu';
import { uniform } from 'three/tsl';
import { createNightLights, doorSills } from './night-lights.js';
import { heightAt } from '../world/athens_heightfield.js';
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

// Falling rain as fine lines that stay put in the world: the walker moves
// through the shower instead of carrying it along. One draw of 9,000 lines.
function createRain() {
  const count = 9000, seeds = new Float32Array(count * 2 * 4), ends = new Float32Array(count * 2 * 3);
  let s = 406933;
  const rnd = () => {
    s = (Math.imul(s, 1664525) + 1013904223) | 0;
    return (s >>> 0) / 4294967296;
  };
  for (let i = 0; i < count; i++) {
    const seed = [rnd(), rnd(), rnd(), rnd()];
    seeds.set(seed, i * 8); seeds.set(seed, i * 8 + 4);
    ends[i * 6 + 4] = 1;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(ends, 3));
  geometry.setAttribute('seed', new THREE.BufferAttribute(seeds, 4));
  const material = new THREE.ShaderMaterial({
    name: 'athens-rain', transparent: true, depthWrite: false, toneMapped: false,
    uniforms: { time: { value: 0 }, rain: WEATHER_UNIFORMS.rainIntensity, tint: { value: new THREE.Color(.5, .55, .6) } },
    vertexShader: /* glsl */`
      attribute vec4 seed; uniform float time, rain; varying float fade;
      void main() {
        const vec3 box = vec3(30., 20., 30.);
        float speed = 8.2 + 1.6 * seed.w, gust = .8 + .35 * sin(time * .43);
        vec3 fall = vec3(1.1 * gust, -speed, .5);
        // Wrapped round the eye, but fixed to the street between wraps.
        vec3 p = mod(seed.xyz * box + fall * time - cameraPosition, box) - .5 * box;
        float far = length(p);
        p += cameraPosition - fall * position.y * (.030 + .016 * seed.w);
        fade = rain * step(seed.w, .15 + .85 * rain) * smoothstep(1.1, 3.2, far) * (1. - smoothstep(10., 15., far)) * mix(1., .35, position.y);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 tint; varying float fade;
      void main() { gl_FragColor = vec4(tint, .62 * fade); }`,
  });
  const lines = new THREE.LineSegments(geometry, material);
  lines.name = 'athens-weather:rain'; lines.frustumCulled = false; lines.visible = false; lines.renderOrder = 9500;
  lines.raycast = () => {};
  return lines;
}

export class AthensWeatherAndNightSystem {
  constructor(engine, interiorStreamer = null) {
    this.engine = engine;
    this.interiorStreamer = interiorStreamer;
    this.mode = 'clear';
    this.target = WEATHER_PRESETS.clear;
    this._onChangeCbs = [];

    // 1. Camera-following GPU Rain Volume (attached to scene in render space; hidden unless raining!)
    this.rainMesh = createRain();
    engine.scene.add(this.rainMesh);

    // 2. Night lamps and fires, lit in the presentation pass. The two point
    //    lights of the room streamer stay with its rooms.
    this.engine.nightLights = createNightLights({root: engine.worldRoot, sills: doorSills(engine.worldRoot), ground: heightAt});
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
    // Streets wet quickly and dry slowly, so the sun comes out on wet stone.
    const soak = (to, now, rate, seconds) => dt > 0 && to < now ? Math.min(1, dt / seconds) : Math.min(1, step * rate);

    WEATHER_UNIFORMS.rainIntensity.value += (tgt.rainIntensity - WEATHER_UNIFORMS.rainIntensity.value) * step;
    WEATHER_UNIFORMS.wetness.value += (tgt.wetness - WEATHER_UNIFORMS.wetness.value) * soak(tgt.wetness, WEATHER_UNIFORMS.wetness.value, 0.7, 45);
    WEATHER_UNIFORMS.puddleLevel.value += (tgt.puddleLevel - WEATHER_UNIFORMS.puddleLevel.value) * soak(tgt.puddleLevel, WEATHER_UNIFORMS.puddleLevel.value, 0.25, 70);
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
      const u = this.rainMesh.material.uniforms, sky = this.engine.atticSky?.uniforms.airSide.value;
      u.time.value = timeSec % 3600;
      if (sky) u.tint.value.copy(sky).multiplyScalar(1.5);
    }

    this.engine.insideRoom = Boolean(this.interiorStreamer?.stats?.insideBuilding);
  }
}
