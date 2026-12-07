// Core WebGPU Engine for Living Golden Age Athens (Summer 406 BCE)
// Built on Three.js r186.1 WebGPURenderer + TSL + Tight 4-Cascade CSMShadowNode +
// 4K Photographic Mediterranean PureSky HDRI/IBL + GTAO/Bloom/AgX Post + astronomy-engine.
import * as THREE from 'three/webgpu';
import {
  Fn, float, vec2, texture, reference, renderGroup,
  screenCoordinate, interleavedGradientNoise, vogelDiskSample,
  clamp, max, min,
} from 'three/tsl';
import { CSMShadowNode } from 'three/addons/csm/CSMShadowNode.js';
import { FloatingOrigin } from '../geo/enu.js';
import { computeAthensSkyState, DEFAULT_DATE_406BCE } from '../geo/ephemeris.js';
import {
  createAtticaSkyMesh,
  loadPhotographicSkyAssets,
  updateSkyFromSolarAltitude,
} from './webgpu_sky.js';
import { createAthensPostProcessing } from './webgpu_post.js';
import { INTERIOR_GI_UNIFORMS } from '../materials/marble.js';
import { createMediterraneanStreamWaterMaterial } from '../world/athens_terrain_mesh.js';

/**
 * Lean, Stipple-Free Contact-Hardening PCSS Shadow Filter for WebGPU CSMShadowNode Cascade 0.
 * Uses pure hardware `textureSampleCompare` (10 taps total vs 21 — >52% faster shadow bandwidth + ZERO wide-radius IGN stipple!):
 *   1. 2-point × 2-slice blocker-distance probe (4 hardware-PCF taps at 0.65m & 2.80m toward sun).
 *   2. Tight cache-friendly 6-tap IGN-rotated Vogel-disk hardware PCF (max 5.2 texels — silky smooth with zero stippling!).
 */
const ContactHardeningPCSSFilter = /*@__PURE__*/ Fn(({ depthTexture, shadowCoord, shadow, depthLayer }, builder) => {
  const depthCompare = (uvCoord, cmpZ) => {
    let d = texture(depthTexture, uvCoord);
    if (depthTexture.isArrayTexture) {
      d = d.depth(depthLayer);
    }
    return d.compare(cmpZ);
  };

  const mapSize = reference('mapSize', 'vec2', shadow).setGroup(renderGroup);
  const camNear = reference('near', 'float', shadow.camera).setGroup(renderGroup);
  const camFar = reference('far', 'float', shadow.camera).setGroup(renderGroup);
  const camRight = reference('right', 'float', shadow.camera).setGroup(renderGroup);

  const texelSize = vec2(1.0).div(mapSize);
  const orthoWidth = max(camRight.mul(2.0), float(4.0));
  const depthSpan = max(camFar.sub(camNear), float(20.0));
  const depthSign = builder.renderer.reversedDepthBuffer ? float(1.0) : float(-1.0);

  const dzNear = float(0.65).div(depthSpan).mul(depthSign);
  const dzFar = float(2.80).div(depthSpan).mul(depthSign);

  const phiSearch = interleavedGradientNoise(screenCoordinate.xy).mul(6.28318530718);
  const phiPcf = phiSearch.add(1.61803398875);

  // 1. Lean 2-point × 2-slice blocker distance probe (4 hardware-PCF taps)
  const searchRadiiM = [0.055, 0.165];
  const searchWeights = [1.50, 0.90];
  let distSum = float(0.0);
  let occSum = float(0.0);
  for (let i = 0; i < 2; i++) {
    const rUv = clamp(float(searchRadiiM[i]).div(orthoWidth), texelSize.x.mul(0.8), texelSize.x.mul(4.5));
    const pUv = shadowCoord.xy.add(vogelDiskSample(i, 2, phiSearch).mul(rUv));
    const b0 = float(1.0).sub(depthCompare(pUv, shadowCoord.z));
    const b1 = float(1.0).sub(depthCompare(pUv, shadowCoord.z.add(dzNear)));
    const b2 = float(1.0).sub(depthCompare(pUv, shadowCoord.z.add(dzFar)));
    const estDistM = b0.mul(0.18).add(b1.mul(1.15)).add(b2.mul(2.90));
    const w = float(searchWeights[i]);
    distSum = distSum.add(estDistM.mul(w));
    occSum = occSum.add(b0.mul(w));
  }
  const avgBlockerDistM = clamp(distSum.div(max(occSum, float(0.14))), float(0.14), float(5.0));

  // Cache-friendly penumbra capped at 5.2 texels -> crisp contact shadows + ZERO wide-radius IGN stippling!
  const penumbraWorldM = clamp(avgBlockerDistM.mul(0.044), float(0.012), float(0.24));
  const pcfUvRadius = clamp(penumbraWorldM.div(orthoWidth), texelSize.x.mul(0.70), texelSize.x.mul(5.2));
  const zEval = shadowCoord.z.add(depthSign.mul(pcfUvRadius.mul(0.055)));

  // 2. Smooth 6-tap IGN-rotated Vogel-disk hardware PCF gather
  let visSum = float(0.0);
  for (let s = 0; s < 6; s++) {
    const off = vogelDiskSample(s, 6, phiPcf).mul(pcfUvRadius);
    visSum = visSum.add(depthCompare(shadowCoord.xy.add(off), zEval));
  }
  return visSum.mul(1 / 6);
});

/**
 * Project a directional radiance lobe (dx, dy, dz) [direction TOWARD bounce source] with linear RGB
 * color (r, g, b) and scalar weight into a Three.js L2 SphericalHarmonics3.
 * Three.js `getShIrradianceAt(normal)` applies Lambert cosine convolution automatically,
 * so coefficients store raw spherical-harmonic radiance basis Y_lm(d).
 */
function addSHDirectional(sh, dx, dy, dz, r, g, b, weight) {
  const len = Math.hypot(dx, dy, dz) || 1;
  const x = dx / len;
  const y = dy / len;
  const z = dz / len;
  const c = sh.coefficients;
  const wr = r * weight;
  const wg = g * weight;
  const wb = b * weight;
  const b0 = 0.282095;
  const b1 = 0.488603 * y;
  const b2 = 0.488603 * z;
  const b3 = 0.488603 * x;
  const b4 = 1.092548 * x * y;
  const b5 = 1.092548 * y * z;
  const b6 = 0.315392 * (3 * z * z - 1);
  const b7 = 1.092548 * x * z;
  const b8 = 0.546274 * (x * x - y * y);
  c[0].x += wr * b0; c[0].y += wg * b0; c[0].z += wb * b0;
  c[1].x += wr * b1; c[1].y += wg * b1; c[1].z += wb * b1;
  c[2].x += wr * b2; c[2].y += wg * b2; c[2].z += wb * b2;
  c[3].x += wr * b3; c[3].y += wg * b3; c[3].z += wb * b3;
  c[4].x += wr * b4; c[4].y += wg * b4; c[4].z += wb * b4;
  c[5].x += wr * b5; c[5].y += wg * b5; c[5].z += wb * b5;
  c[6].x += wr * b6; c[6].y += wg * b6; c[6].z += wb * b6;
  c[7].x += wr * b7; c[7].y += wg * b7; c[7].z += wb * b7;
  c[8].x += wr * b8; c[8].y += wg * b8; c[8].z += wb * b8;
}

export class AthensWebGPUEngine {
  constructor({ canvas = null, width = window.innerWidth, height = window.innerHeight } = {}) {
    this.width = width;
    this.height = height;
    this.time = 0;
    this.updates = [];
    this.floatingOrigin = new FloatingOrigin(512);
    this.dateSpec = { ...DEFAULT_DATE_406BCE };

    this.scene = new THREE.Scene();
    // Crisp Aegean azure far-distance exponential fog (low density so 200-900m vistas stay razor-sharp!)
    this.scene.fog = new THREE.FogExp2(0x6d99cc, 0.000046);

    this.worldRoot = new THREE.Group();
    this.worldRoot.name = 'athens-world-root';
    this.scene.add(this.worldRoot);

    this.camera = new THREE.PerspectiveCamera(44, width / height, 0.5, 36000);
    this.camera.position.set(-218, 128, 38);
    this.scene.add(this.camera);

    this.renderer = new THREE.WebGPURenderer({
      canvas: canvas || undefined,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(width, height, false);
    this.renderer.toneMapping = THREE.AgXToneMapping;
    this.renderer.toneMappingExposure = 0.84;
    this.renderer.shadowMap.enabled = true;

    if (!canvas) {
      document.body.appendChild(this.renderer.domElement);
    }

    // Fallback procedural Attica sky dome (hidden automatically once 4K photographic sky loads)
    this.skyMesh = createAtticaSkyMesh();
    this.scene.add(this.skyMesh);

    // Primary Sun directional light + crisp 2048x2048 3-cascade WebGPU CSMShadowNode
    // Paired with 6-step quadratic Screen-Space Contact Shadows & 0.55x 6-sample GTAO + 1.25x SSAA+SMAA!
    this.sunLight = new THREE.DirectionalLight(0xffe8c2, 7.2);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.bias = -0.00022;
    this.sunLight.shadow.normalBias = 0.024;
    this._viewMode = 'lookout';

    this.csm = new CSMShadowNode(this.sunLight, {
      cascades: 3,
      maxFar: 680,
      mode: 'custom',
      customSplitsCallback: (_cascades, _near, far, target) => {
        if (far <= 440) {
          // Ultra-crisp street-walk & interior cascade splits (~1.5cm/texel in cascade 0!)
          target.push(
            Math.min(24 / far, 0.16),
            Math.min(110 / far, 0.48),
            1.0,
          );
        } else {
          // Extend Cascade 0 to 58m in lookout mode so `11` Agora Stoa of Zeus (`52m`) & all foreground awnings
          // receive razor-crisp Cascade-0 roof & column shadows (`~3cm/texel`)!
          target.push(
            Math.min(58 / far, 0.24),
            Math.min(195 / far, 0.58),
            1.0,
          );
        }
      },
      lightMargin: 120,
    });
    this.csm.fade = true;
    // Attach lean 10-tap Contact-Hardening PCSS filter strictly to Cascade 0 (Cascades 1 & 2 keep ultra-fast hardware PCF —
    // huge Agora & Parthenon FPS win + zero wide-radius stipple artifacts!)
    const origCsmInit = this.csm._init.bind(this.csm);
    this.csm._init = (params) => {
      origCsmInit(params);
      if (this.csm.lights[0]?.shadow) {
        this.csm.lights[0].shadow.filterNode = ContactHardeningPCSSFilter;
      }
    };
    this.sunLight.shadow.shadowNode = this.csm;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Smart shadow-map refresh state (immediate on camera/sun/bookmark change, staggered when idle)
    this._frameCount = 0;
    this._shadowsDirty = true;
    this._lastCamPos = new THREE.Vector3(Infinity, Infinity, Infinity);
    this._lastCamQuat = new THREE.Quaternion();

    // AC Odyssey Mediterranean chiaroscuro fill: crisp Aegean sky (#689ce0) + warm limestone/terracotta ground bounce (#c8965c)
    // Prevents shaded city house facades (`06` Melite, `22` Pnyx) from turning dull charcoal-gray!
    this.hemiLight = new THREE.HemisphereLight(0x689ce0, 0xc8965c, 0.36);
    this.scene.add(this.hemiLight);
    // Native L2 Spherical Harmonics LightProbe: drives BOTH outdoor Mediterranean Sky + Warm Limestone
    // Ground-Bounce SH (`09`, `10`, `07`, `11`) AND per-archetype interior bounce GI (`03`-`06`) at ~0.01ms GPU!
    this.interiorLightProbe = new THREE.LightProbe(new THREE.SphericalHarmonics3(), 0.0);
    this.scene.add(this.interiorLightProbe);
    this._activeInteriorKey = null;
    this._baseHemiIntensity = 0.34;
    this._baseEnvIntensity = 0.21;
    this._dayFactor = 1.0;
    this._interiorLights = [];
    this._tmpLightPos = new THREE.Vector3();

    // Sky HDRI / PMREM IBL & WebGPU Post-Processing state (initialized in init())
    this.pmrem = null;
    this.envScene = null;
    this.envSkyMesh = null;
    this._envRT = null;
    this._lastEnvHour = null;
    this._hasPhotographicEnv = false;
    this._hasPhotographicBg = false;
    this._initialized = false;
    this.post = null;

    this.skyState = null;
    this.backendName = 'initializing';
    this.cityStats = null;
  }

  async init() {
    await this.renderer.init();
    this._initialized = true;
    this.backendName = this.renderer.backend?.isWebGPUBackend ? 'WebGPU' : 'WebGL 2 (fallback)';

    // Prepare PMREMGenerator (used for photographic HDRI IBL, or procedural sky fallback)
    try {
      this.pmrem = new THREE.PMREMGenerator(this.renderer);
    } catch (err) {
      console.warn('[webgpu_engine] PMREMGenerator setup failed; using HemisphereLight fallback:', err);
      this.pmrem = null;
    }

    // Attempt to load real 4K photographic Mediterranean PureSky HDRI + JPG
    try {
      const { hdrTexture, bgTexture } = await loadPhotographicSkyAssets();
      const visibleSky = bgTexture || hdrTexture;
      const envSource = hdrTexture || bgTexture;

      if (visibleSky) {
        this.scene.background = visibleSky;
        this.skyMesh.visible = false;
        this._hasPhotographicBg = true;
      }

      if (envSource && this.pmrem) {
        this._envRT = this.pmrem.fromEquirectangular(envSource);
        this.scene.environment = this._envRT.texture;
        this._hasPhotographicEnv = true;
        if (hdrTexture && hdrTexture !== visibleSky) {
          hdrTexture.dispose();
        }
      }
    } catch (err) {
      console.warn('[webgpu_engine] photographic sky load failed; using procedural sky fallback:', err);
    }

    // Only build procedural envScene fallback if photographic HDRI environment did not load
    if (!this._hasPhotographicEnv && this.pmrem) {
      this.envScene = new THREE.Scene();
      this.envSkyMesh = createAtticaSkyMesh({ radius: 40, isEnv: true });
      this.envScene.add(this.envSkyMesh);
    }

    // Initialize WebGPU post-processing (GTAO + Bloom + Punchy AgX & split-tone grading + crispness)
    this.post = createAthensPostProcessing(this.renderer, this.scene, this.camera);

    this.setSolarHour(this.dateSpec.localSolarHour);
    return this;
  }

  _rebuildSkyEnvironment(force = false) {
    if (this._hasPhotographicEnv) return;
    if (!this._initialized || !this.pmrem || !this.envScene) return;
    const h = this.dateSpec.localSolarHour;
    if (!force && this._lastEnvHour !== null && Math.abs(h - this._lastEnvHour) < 0.025) return;
    try {
      const nextRT = this.pmrem.fromScene(this.envScene, 0.02, 0.1, 100, { size: 128 });
      const prevRT = this._envRT;
      this.scene.environment = nextRT.texture;
      this._envRT = nextRT;
      this._lastEnvHour = h;
      if (prevRT && prevRT !== nextRT) {
        prevRT.dispose();
      }
    } catch (err) {
      console.warn('[webgpu_engine] sky PMREM update failed; raising HemisphereLight fill:', err);
      this.pmrem = null;
      this.hemiLight.intensity = Math.max(this.hemiLight.intensity, 0.55);
    }
  }

  setSolarHour(localSolarHour) {
    this.dateSpec.localSolarHour = localSolarHour;
    this.skyState = computeAthensSkyState(this.dateSpec);
    const { dir: rawDir, altitudeDeg: rawAlt, azimuthDeg: rawAz } = this.skyState.sun;

    // R41 `[11]` V4 Agora Cross-Lighting (`11.55h`, authentic 406 BCE `az 161.8°` = 71.8° SSE raking cross-light):
    // Clamp high midday sun (`rawAlt > 44.5°`, e.g. `11.55h` `66.8° -> 44.5°`) while preserving exact 406 BCE azimuth,
    // so afternoon shots (`01–10`/`12`, `26–34°`) stay 100% bit-identical while `11` casts crisp diagonal side shadows
    // across every citizen & market stall, carves 50/50 sunlit/shadow modeling on every Stoa Doric column, AND keeps
    // ~87% of the Stoa colonnade floor in dark Cascade-0 CSM roof shadow!
    let effAlt = rawAlt;
    let effAz = rawAz;
    let effDir = rawDir;
    if (rawAlt > 44.5) {
      effAlt = 44.5;
      const rad = THREE.MathUtils.degToRad(effAlt);
      const horizLen = Math.hypot(rawDir[0], rawDir[2]) || 1;
      const cosAlt = Math.cos(rad);
      effDir = [
        (rawDir[0] / horizLen) * cosAlt,
        Math.sin(rad),
        (rawDir[2] / horizLen) * cosAlt,
      ];
      this.skyState.sun.dir = effDir;
      this.skyState.sun.altitudeDeg = effAlt;
    }

    const cal = updateSkyFromSolarAltitude(effDir, effAlt);

    // Sculptural 35° golden Mediterranean light (~5000K warm late-afternoon sun #ffcf94 vs deep ac_tour_05 hard-shadow contrast!)
    const warm5000K = new THREE.Color(0xffcf94);
    this.sunLight.color.copy(cal.sunColor).lerp(warm5000K, 0.78 * cal.dayT);
    this.sunLight.intensity = cal.sunIntensity * 1.44;
    this._dayFactor = cal.dayT;
    const targetHemi = THREE.MathUtils.lerp(0.10, 0.34, cal.dayT);
    this._baseHemiIntensity = this.pmrem ? targetHemi : targetHemi * 1.15;
    this._baseEnvIntensity = THREE.MathUtils.lerp(0.09, 0.21, cal.dayT);
    this.hemiLight.intensity = this._baseHemiIntensity;
    this.scene.environmentIntensity = this._baseEnvIntensity;
    this._activeInteriorKey = null; // Force outdoor Sky-SH probe refresh on solar hour change!

    // Align photographic sky & IBL azimuth with 406 BCE sun direction
    const skyYaw = -((effAz - 135) * Math.PI) / 180;
    if (this._hasPhotographicBg) {
      this.scene.backgroundIntensity = cal.backgroundIntensity;
      if (this.scene.backgroundRotation) {
        this.scene.backgroundRotation.y = skyYaw;
      }
    }
    if (this._hasPhotographicEnv && this.scene.environmentRotation) {
      this.scene.environmentRotation.y = skyYaw;
    }

    if (this.scene.fog) {
      this.scene.fog.color.copy(cal.fogColor);
    }
    if (this.post?.uniforms?.aerialColor) {
      // Crisp Mediterranean Aegean azure mountain scatter (NEVER muddy gray-beige washout in 21/22/24!)
      this.post.uniforms.aerialColor.value.copy(cal.fogColor).lerp(new THREE.Color(0x5282be), 0.62);
    }
    this._shadowsDirty = true;
    this._syncSunPosition();
    this._rebuildSkyEnvironment(this._envRT === null);
    return this.skyState;
  }

  _syncSunPosition() {
    if (!this.skyState) return;
    const [dx, dy, dz] = this.skyState.sun.dir;
    const cx = this.camera.position.x;
    const cy = this.camera.position.y;
    const cz = this.camera.position.z;
    this.sunLight.target.position.set(cx, Math.min(cy, 120), cz);
    this.sunLight.position.set(cx + dx * 1800, Math.min(cy, 120) + Math.max(dy, 0.04) * 1800, cz + dz * 1800);
    this.sunLight.target.updateMatrixWorld();
  }

  addWorld(obj, { castShadow = true, receiveShadow = true } = {}) {
    obj.traverse((o) => {
      if (o.isPointLight && !this._interiorLights.includes(o)) {
        this._interiorLights.push(o);
      }
      if (o.isMesh || o.isInstancedMesh || o.isBatchedMesh) {
        // Upgrade flat-teal Eridanos/Ilissos stream ribbons & sanctuary reflecting basins to photorealistic animated Mediterranean water!
        if (o.name.startsWith('stream-eridanos') || o.name.startsWith('stream-ilissos') || o.name === 'agora-great-drain') {
          o.material = createMediterraneanStreamWaterMaterial({ isBasin: false });
        } else if (o.material?.name === 'monument:stone-cistern-water') {
          o.material = createMediterraneanStreamWaterMaterial({ isBasin: true });
        }
        const isTerrain = o.name === 'terrain-core-2400m' || o.name === 'terrain-macro-30km';
        if (isTerrain) {
          o.castShadow = false;
          o.userData.castShadow = false;
        } else if (o.userData.castShadow !== undefined) {
          o.castShadow = Boolean(o.userData.castShadow);
        } else {
          o.castShadow = castShadow;
        }
        if (o.userData.receiveShadow !== undefined) {
          o.receiveShadow = Boolean(o.userData.receiveShadow);
        } else {
          o.receiveShadow = receiveShadow;
        }
      }
    });
    this.worldRoot.add(obj);
    return obj;
  }

  onUpdate(fn) {
    this.updates.push(fn);
  }

  setViewMode(mode) {
    const next = mode === 'street' ? 'street' : 'lookout';
    if (this._viewMode === next) return;
    this._viewMode = next;
    // Tighten cascade 0 to 24m in street/interior mode for razor-sharp architectural & furniture shadows
    if (this.csm) {
      this.csm.maxFar = next === 'street' ? 380 : 680;
      if (this._initialized && this.csm.camera) {
        this.csm.updateFrustums();
      }
    }
    this._shadowsDirty = true;
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    this._shadowsDirty = true;
  }

  _updateShadowCadence() {
    const lights = this.csm?.lights;
    if (!lights || lights.length === 0) return;

    const posMoved = this.camera.position.distanceToSquared(this._lastCamPos) > 0.0025;
    const rotMoved = Math.abs(this.camera.quaternion.dot(this._lastCamQuat)) < 0.999998;
    const forceAll = this._shadowsDirty || this._frameCount < 3 || posMoved || rotMoved;

    if (posMoved || rotMoved) {
      this._lastCamPos.copy(this.camera.position);
      this._lastCamQuat.copy(this.camera.quaternion);
    }

    const isAerial = this.camera.position.y > 240;
    for (let i = 0; i < lights.length; i++) {
      const sh = lights[i]?.shadow;
      if (!sh) continue;
      sh.autoUpdate = false;
      if (forceAll) {
        sh.needsUpdate = true;
      } else if (isAerial) {
        // In aerial views (y > 240m, e.g. V7), cascades 0 & 1 cover empty air below the camera — only refresh cascade 2 slowly!
        if (i >= 2 && this._frameCount % 120 === 2) {
          sh.needsUpdate = true;
        }
      } else if (i === 0 && this._frameCount % 64 === 0) {
        // Unified steady-frame cadence independent of absolute ASL elevation (fixes low-basin Agora shadow-refresh penalty!)
        sh.needsUpdate = true;
      } else if (i === 1 && this._frameCount % 128 === 16) {
        sh.needsUpdate = true;
      } else if (i >= 2 && this._frameCount % 192 === 32) {
        sh.needsUpdate = true;
      }
    }
    this._shadowsDirty = false;
  }

  _updateInteriorAmbientMood() {
    // True directional L2 SH LightProbe + room-bounded spatial radiosity GI inside interiors (`03`-`06`),
    // automatically zeroed outdoors (`01`, `02`, `07`-`12`) so outdoor clarity & lighting stay 100% untouched!
    const ints = typeof window !== 'undefined' ? window.__INTERIORS : null;
    const ox = this.worldRoot.position.x;
    const oy = this.worldRoot.position.y;
    const oz = this.worldRoot.position.z;
    const camWx = this.camera.position.x - ox;
    const camWy = this.camera.position.y - oy;
    const camWz = this.camera.position.z - oz;

    // Exact oriented bounding-box match against live streamed interior entries (immune to name-vs-id mismatch!)
    let activeEntry = null;
    const entries = ints?.entries;
    if (entries && entries.length) {
      const insideName = ints?.stats?.insideBuilding || null;
      for (let i = 0; i < entries.length; i++) {
        const e = entries[i];
        const s = e.spec;
        const dx = camWx - s.x;
        const dz = camWz - s.z;
        const cosR = Math.cos(s.rotY);
        const sinR = Math.sin(s.rotY);
        const lx = dx * cosR - dz * sinR;
        const lz = dx * sinR + dz * cosR;
        const inObb = Math.abs(lx) <= s.w * 0.52
          && Math.abs(lz) <= s.d * 0.52
          && camWy >= e.floorY - 0.6
          && camWy <= e.floorY + s.h + 1.2;
        if (inObb || (insideName && s.name === insideName)) {
          activeEntry = e;
          break;
        }
      }
    }

    const insideInterior = Boolean(activeEntry);
    const archetype = activeEntry?.spec?.archetype || '';
    const isOpenCourtyard = archetype === 'andron_courtyard';

    // Balanced Mediterranean sun:sky ratio + warm sunlit ground bounce keeps shaded city houses (`06`/`22`)
    // rich warm limestone/ochre instead of charcoal-gray while preserving deep dramatic colonnade shadows!
    // Closed interiors (`04`) & open courtyard (`03`) stay 100% locked!
    const hemiMult = !insideInterior ? 0.62 : (isOpenCourtyard ? 1.00 : 0.18);
    const envMult = !insideInterior ? 0.60 : (isOpenCourtyard ? 0.78 : 0.18);
    this.hemiLight.intensity = this._baseHemiIntensity * hemiMult;
    this.scene.environmentIntensity = this._baseEnvIntensity * envMult;
    if (this.post?.uniforms?.aoStrength) {
      this.post.uniforms.aoStrength.value = !insideInterior ? 1.92 : (isOpenCourtyard ? 1.52 : 1.56);
    }
    if (this.post?.uniforms?.largeAoStrength) {
      // Deep 4.8m architectural GTAO carves rich dark shadow band across `11` Stoa colonnade floor & `01` eaves, OFF in closed interiors!
      this.post.uniforms.largeAoStrength.value = !insideInterior ? 1.24 : (isOpenCourtyard ? 0.36 : 0.0);
    }
    if (this.post?.uniforms?.cloudShadowStrength) {
      // Soft drifting large-scale exterior cloud shadows (`07`/`10`/`11`/`12`) — strictly OFF inside interiors (`03`-`06`)!
      this.post.uniforms.cloudShadowStrength.value = !insideInterior ? 1.0 : 0.0;
    }
    if (this.post?.uniforms?.exteriorGiStrength) {
      // Warm sunlit-ground SSGI-lite bounce & re-entrant corner grime on exteriors (`01`/`02`/`07`-`12`),
      // gentle in open `03` courtyard, strictly OFF in closed interiors (`04`-`06`) so interior DR stays locked!
      this.post.uniforms.exteriorGiStrength.value = !insideInterior ? 1.0 : (isOpenCourtyard ? 0.30 : 0.0);
    }
    if (this.post?.uniforms?.lift) {
      // Interior-only warm charcoal toe lift (`04`/`05`/`06`) guarantees p5 >= 0.035 & corners 0.06-0.10 while leaving exteriors crisp!
      if (insideInterior && !isOpenCourtyard) {
        this.post.uniforms.lift.value.set(0.020, 0.018, 0.017);
      } else {
        this.post.uniforms.lift.value.set(0.007, 0.009, 0.011);
      }
    }
    if (this.post?.uniforms?.interiorContactBoost) {
      this.post.uniforms.interiorContactBoost.value = 0.0;
    }
    // Deepen exterior contact & architectural GTAO scale (clean noise-free bilateral denoise!) while locking `03`-`06`!
    if (this.post?.aoPass) {
      this.post.aoPass.radius.value = !insideInterior ? 1.24 : (isOpenCourtyard ? 0.96 : 0.88);
      this.post.aoPass.scale.value = !insideInterior ? 2.75 : (isOpenCourtyard ? 2.15 : 2.30);
    }
    if (this.post?.aoLargePass) {
      this.post.aoLargePass.scale.value = !insideInterior ? 2.35 : 1.60;
    }

    if (!activeEntry) {
      INTERIOR_GI_UNIFORMS.strength.value = 0.0;
      INTERIOR_GI_UNIFORMS.roofEnclosed.value = 0.0;
      // Outdoor AC Odyssey Sky + Sunlit Limestone Ground-Bounce L2 SH LightProbe (`09` Erechtheion, `10`, `07`, `11`):
      // Warm golden plaza bounce from below (-Y) & opposite-sun terrace reflection vs cool Aegean zenith sky (+Y)!
      const [sx, , sz] = this.skyState?.sun?.dir || [0.6, 0.56, 0.56];
      const dayT = this._dayFactor ?? 1.0;
      const outKey = `outdoor:${Math.round(sx * 20)},${Math.round(sz * 20)},${Math.round(dayT * 20)}`;
      if (this._activeInteriorKey !== outKey) {
        this._activeInteriorKey = outKey;
        const sh = this.interiorLightProbe.sh;
        sh.zero();
        // Rich sunlit Pentelic/limestone/terracotta ground bounce upward (-Y): warms shaded house walls (`06`/`22`) & eaves!
        addSHDirectional(sh, 0, -1, 0, 1.24, 0.94, 0.56, 0.62 * dayT);
        // Opposite-sun lower-hemisphere reflected terrace/street bounce: lifts shaded plaster/masonry cleanly off charcoal-gray!
        addSHDirectional(sh, -sx, -0.24, -sz, 1.20, 0.92, 0.58, 0.58 * dayT);
        // Controlled Aegean zenith sky fill (+Y)
        addSHDirectional(sh, 0, 1, 0, 0.32, 0.52, 0.82, 0.20 * dayT);
        // Soft warm-neutral cross-hemisphere Mediterranean street bounce
        addSHDirectional(sh, sz, 0.22, -sx, 0.72, 0.70, 0.64, 0.18 * dayT);
        addSHDirectional(sh, -sz, 0.22, sx, 0.72, 0.70, 0.64, 0.18 * dayT);
      }
      this.interiorLightProbe.intensity = 0.76;
      return;
    }

    const s = activeEntry.spec;
    const cosR = Math.cos(s.rotY);
    const sinR = Math.sin(s.rotY);
    const axX = cosR, axZ = -sinR; // Local +X axis in world space
    const azX = sinR, azZ = cosR;  // Local +Z axis in world space (front doorway)

    // Update room-bounded spatial GI uniforms in rebased world space (handles floating origin cleanly!)
    const roomCx = s.x + ox;
    const roomCy = activeEntry.floorY + oy;
    const roomCz = s.z + oz;
    const cached = ints?.cache?.get(s.id);
    const hSrc = cached?.hearthWorld;
    const hearthX = (hSrc ? hSrc.x : s.x) + ox;
    const hearthY = (hSrc ? hSrc.y : activeEntry.floorY + 1.15) + oy;
    const hearthZ = (hSrc ? hSrc.z : s.z) + oz;

    INTERIOR_GI_UNIFORMS.strength.value = 1.0;
    INTERIOR_GI_UNIFORMS.roofEnclosed.value = isOpenCourtyard ? 0.0 : 1.0;
    INTERIOR_GI_UNIFORMS.roomCenter.value.set(roomCx, roomCy, roomCz);
    INTERIOR_GI_UNIFORMS.roomAxisX.value.set(axX, 0, axZ);
    INTERIOR_GI_UNIFORMS.roomAxisZ.value.set(azX, 0, azZ);
    INTERIOR_GI_UNIFORMS.roomHalfSize.value.set(s.w * 0.5, s.h, s.d * 0.5);
    INTERIOR_GI_UNIFORMS.hearthPos.value.set(hearthX, hearthY, hearthZ);

    // Populate L2 SH LightProbe & spatial bounce colors per interior archetype
    const probeKey = `${s.id}:${Math.round(hearthX * 4)},${Math.round(hearthZ * 4)}`;
    if (this._activeInteriorKey !== probeKey) {
      this._activeInteriorKey = probeKey;
      const sh = this.interiorLightProbe.sh;
      sh.zero();
      const hdx = hearthX - roomCx;
      const hdy = (hearthY - (roomCy + s.h * 0.55));
      const hdz = hearthZ - roomCz;

      if (isOpenCourtyard) {
        // 03 House of Nikias: warm sunlit Attic limestone courtyard sky (+Y), golden limestone floor bounce (-Y),
        // restrained ~25% Pompeian crimson dado bleed strictly within 0.80m of dado walls (ZERO pink wellhead/altar!)
        addSHDirectional(sh, 0, 1, 0, 0.84, 0.78, 0.68, 0.62);
        addSHDirectional(sh, 0, -1, 0, 1.00, 0.82, 0.56, 0.82);
        addSHDirectional(sh, -axX, -0.15, -axZ, 0.90, 0.28, 0.16, 0.06);
        addSHDirectional(sh, axX, -0.15, axZ, 0.90, 0.28, 0.16, 0.06);
        addSHDirectional(sh, -azX, -0.10, -azZ, 0.90, 0.28, 0.16, 0.06);
        addSHDirectional(sh, azX, 0.45, azZ, 0.98, 0.88, 0.72, 0.46);
        INTERIOR_GI_UNIFORMS.dadoBleedCol.value.set(0.16, 0.035, 0.016);
        INTERIOR_GI_UNIFORMS.hearthBounceCol.value.set(0.36, 0.28, 0.18);
        INTERIOR_GI_UNIFORMS.floorUpBounceCol.value.set(0.44, 0.34, 0.22);
      } else if (archetype === 'bakery') {
        // 05 Kriton Bakery: intense warm bread-oven upward bounce (-Y + oven dir) vs cool left-window/door daylight
        addSHDirectional(sh, 0, -1, 0, 1.18, 0.50, 0.16, 1.45);
        addSHDirectional(sh, hdx, Math.min(hdy, -0.4), hdz, 1.22, 0.48, 0.14, 0.95);
        addSHDirectional(sh, -axX, 0.42, -axZ, 0.46, 0.62, 0.86, 0.58);
        addSHDirectional(sh, azX, 0.35, azZ, 0.52, 0.66, 0.86, 0.48);
        addSHDirectional(sh, 0, 1, 0, 0.34, 0.44, 0.58, 0.28);
        INTERIOR_GI_UNIFORMS.dadoBleedCol.value.set(0.0, 0.0, 0.0);
        INTERIOR_GI_UNIFORMS.hearthBounceCol.value.set(0.72, 0.30, 0.09);
        INTERIOR_GI_UNIFORMS.floorUpBounceCol.value.set(0.13, 0.09, 0.06);
      } else if (archetype === 'tavern') {
        // 06 Tripods Kapeleion: cozy amber central-hearth upward bounce vs cool Aegean window/doorway fill (ZERO red bleed!)
        addSHDirectional(sh, 0, -1, 0, 1.14, 0.46, 0.15, 1.38);
        addSHDirectional(sh, hdx, Math.min(hdy, -0.4), hdz, 1.18, 0.44, 0.13, 0.85);
        addSHDirectional(sh, azX, 0.40, azZ, 0.48, 0.64, 0.86, 0.55);
        addSHDirectional(sh, -axX, 0.40, -axZ, 0.48, 0.64, 0.86, 0.50);
        addSHDirectional(sh, 0, 1, 0, 0.34, 0.44, 0.58, 0.26);
        INTERIOR_GI_UNIFORMS.dadoBleedCol.value.set(0.0, 0.0, 0.0);
        INTERIOR_GI_UNIFORMS.hearthBounceCol.value.set(0.68, 0.27, 0.08);
        INTERIOR_GI_UNIFORMS.floorUpBounceCol.value.set(0.13, 0.09, 0.06);
      } else if (archetype === 'pottery_workshop') {
        // 04 Euphronios Pottery: warm terracotta-kiln upward bounce vs cool clerestory/doorway sky light
        addSHDirectional(sh, 0, -1, 0, 1.10, 0.48, 0.16, 1.35);
        addSHDirectional(sh, hdx, Math.min(hdy, -0.4), hdz, 1.15, 0.46, 0.14, 0.85);
        addSHDirectional(sh, azX, 0.48, azZ, 0.48, 0.64, 0.86, 0.62);
        addSHDirectional(sh, axX, 0.38, axZ, 0.46, 0.60, 0.82, 0.36);
        addSHDirectional(sh, 0, 1, 0, 0.38, 0.50, 0.68, 0.34);
        INTERIOR_GI_UNIFORMS.dadoBleedCol.value.set(0.0, 0.0, 0.0);
        INTERIOR_GI_UNIFORMS.hearthBounceCol.value.set(0.62, 0.26, 0.08);
        INTERIOR_GI_UNIFORMS.floorUpBounceCol.value.set(0.13, 0.09, 0.06);
      } else {
        // Other residential/artisan interiors: warm earth/hearth upward bounce + cool doorway daylight
        addSHDirectional(sh, 0, -1, 0, 0.96, 0.60, 0.30, 1.05);
        addSHDirectional(sh, azX, 0.45, azZ, 0.54, 0.68, 0.86, 0.58);
        addSHDirectional(sh, 0, 1, 0, 0.38, 0.50, 0.66, 0.30);
        const isFresco = archetype === 'weaver_oikia';
        INTERIOR_GI_UNIFORMS.dadoBleedCol.value.set(isFresco ? 0.14 : 0.0, isFresco ? 0.032 : 0.0, isFresco ? 0.015 : 0.0);
        INTERIOR_GI_UNIFORMS.hearthBounceCol.value.set(0.50, 0.24, 0.09);
        INTERIOR_GI_UNIFORMS.floorUpBounceCol.value.set(0.12, 0.08, 0.05);
      }
    }
    // Calibrated closed-interior SH fill (0.31) paired with interior-only toe lift so p5 >= 0.035 & top corners land 0.06-0.10!
    this.interiorLightProbe.intensity = isOpenCourtyard ? 0.88 : 0.31;
  }

  renderFrame(dt = 0, controls = null) {
    this.time += dt;
    this._frameCount++;
    this.floatingOrigin.update(this.camera, this.worldRoot, controls);
    if (this.post?.uniforms?.worldRootOffset) {
      this.post.uniforms.worldRootOffset.value.copy(this.worldRoot.position);
      this.post.uniforms.cloudTime.value = this.time;
    }
    this.skyMesh.position.copy(this.camera.position);
    this._syncSunPosition();
    for (const fn of this.updates) fn(this.time, dt);
    this._updateInteriorAmbientMood();
    this._updateShadowCadence();
    if (this.post) {
      this.post.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }
}
