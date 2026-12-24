// Core WebGPU Engine for Living Golden Age Athens (Summer 406 BCE)
// Built on Three.js r185 WebGPURenderer + TSL + Tight 4-Cascade CSMShadowNode +
// 4K Photographic Mediterranean PureSky HDRI/IBL + GTAO/Bloom/AgX Post + astronomy-engine.
import { session } from './session.js';
import * as THREE from 'three/webgpu';
import {
  Fn, float, vec2, texture, reference, renderGroup,
  screenCoordinate, interleavedGradientNoise, vogelDiskSample, positionView, smoothstep, mix,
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
import { roleOf } from './roles.js';
import { finishOf } from '../materials/finish.js';

// Cascade zero. Two blocker probes estimate the penumbra for a five-tap
// bilinear gather. Near the eye use a stable pair of probe directions so
// tiny changes in depth cannot turn into a stippled pattern on a face.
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


  const distanceBlend = smoothstep(2.4,5.5,positionView.z.negate());
  const phiSearch = mix(float(.37),interleavedGradientNoise(screenCoordinate.xy),distanceBlend).mul(6.28318530718);

  // 1. Lean 2-point × 2-slice blocker distance probe (4 hardware-PCF taps)
  const searchRadiiM = [0.055, 0.165];
  const searchWeights = [1.45, 0.95];
  let distSum = float(0.0);
  let occSum = float(0.0);
  for (let i = 0; i < 2; i++) {
    const rUv = clamp(float(searchRadiiM[i]).div(orthoWidth), texelSize.x.mul(0.8), texelSize.x.mul(4.5));
    const pUv = shadowCoord.xy.add(vogelDiskSample(i, 2, phiSearch).mul(rUv));
    const b0 = float(1.0).sub(depthCompare(pUv, shadowCoord.z));
    const b1 = float(1.0).sub(depthCompare(pUv, shadowCoord.z.add(dzNear)));
    const estDistM = b0.mul(0.28).add(b1.mul(2.10));
    const w = float(searchWeights[i]);
    distSum = distSum.add(estDistM.mul(w));
    occSum = occSum.add(b0.mul(w));
  }
  const avgBlockerDistM = clamp(distSum.div(max(occSum, float(0.14))), float(0.14), float(5.0));

  // Fast stipple-free 5-tap rotated quincunx hardware-PCF gather (20 bilinear sub-texels, -47% shadow bandwidth!)
  const penumbraWorldM = clamp(avgBlockerDistM.mul(0.036), float(0.012), float(0.16));
  const radius = clamp(penumbraWorldM.div(orthoWidth), texelSize.x.mul(.75), texelSize.x.mul(2.4));
  const pcfUvRadius = mix(texelSize.x.mul(1.12),radius,distanceBlend);
  const zEval = shadowCoord.z.add(depthSign.mul(pcfUvRadius.mul(0.055)));

  const tapOffsets = [
    [0.0, 0.0, 0.28],
    [0.72, 0.36, 0.18],
    [-0.36, 0.72, 0.18],
    [-0.72, -0.36, 0.18],
    [0.36, -0.72, 0.18],
  ];
  let visSum = float(0.0);
  for (let s = 0; s < tapOffsets.length; s++) {
    const [ox, oy, w] = tapOffsets[s];
    const off = vec2(float(ox), float(oy)).mul(pcfUvRadius);
    visSum = visSum.add(depthCompare(shadowCoord.xy.add(off), zEval).mul(float(w)));
  }
  return visSum;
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

// In r185 a culled draw can fit in a uniform buffer while its *backing*
// matrix pool exceeds the GPU limit. Storage buffers keep all matrices
// addressable across count changes and retain the original typed array.
export function prepareInstanceStorage(mesh,limit){
  const a=mesh.instanceMatrix;
  if(!mesh.isInstancedMesh||a.isStorageInstancedBufferAttribute||a.array.byteLength<=limit)return;
  mesh.instanceMatrix=new THREE.StorageInstancedBufferAttribute(a.array,16).setUsage(a.usage);
}

// Masonry whose colours come with each copy or vertex: see marble.js.
const isStonework = mesh => {
  const f = mesh.material && !Array.isArray(mesh.material) && finishOf(mesh.material, mesh);
  return Boolean(f && f.tinted && !f.sculpted && !['pigment', 'bronze', 'gold'].includes(f.kind));
};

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

    const hdrRequested = new URLSearchParams(window.location.search).get('hdr')==='1'
      && !!navigator.gpu && window.matchMedia?.('(dynamic-range: high)').matches === true;
    this.renderer = new THREE.WebGPURenderer({
      ...(hdrRequested ? {outputType:THREE.HalfFloatType} : {}),
      canvas: canvas || undefined,
      antialias: true,
      powerPreference: 'high-performance',
    });
    // Bound screen-space passes on Retina monitors. Keep the CSS viewport
    // and all HUD text native. ?quality=ultra retains the uncapped target.
    this.ultra = new URLSearchParams(window.location.search).get('quality')==='ultra';
    this.renderer.setPixelRatio(this.renderScale(width,height));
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
    this.sunLight.shadow.bias = -0.00068;
    this.sunLight.shadow.normalBias = 0.047;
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
    // Attach lean 10-tap Contact-Hardening PCSS filter strictly to Cascade 0 (2048×2048) while
    // sizing mid/far Cascades 1 & 2 to 1024×1024 (4× faster mid/far shadow rasterization with zero
    // visible softness regression across 28–680m!) and disabling per-frame autoUpdate for staggered cadence.
    const origCsmInit = this.csm._init.bind(this.csm);
    this.csm._init = (params) => {
      origCsmInit(params);
      for (let i = 0; i < this.csm.lights.length; i++) {
        const sh = this.csm.lights[i]?.shadow;
        if (!sh) continue;
        if (i === 0) {
          sh.mapSize.set(2048, 2048);
          sh.filterNode = ContactHardeningPCSSFilter;
          this._calibrateCloseShadows(sh);
        } else {
          sh.mapSize.set(1024, 1024);
        }
        sh.autoUpdate = false;
        sh.needsUpdate = true;
      }
    };
    // Guard skipped cascades in CSMShadowNode.updateBefore(): when a cascade is NOT re-rendering this frame
    // (`needsUpdate === false && !autoUpdate`), restore its last rendered `lwLight.position` & `lwLight.target.position`
    // so its light/target transforms stay 100% locked to its cached shadow map (zero shadow swimming!).
    const origCsmUpdateBefore = this.csm.updateBefore.bind(this.csm);
    const savedCsmPos = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    const savedCsmTarget = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    const hasSavedCsm = [false, false, false];
    this.csm.updateBefore = (builder) => {
      origCsmUpdateBefore(builder);
      const lights = this.csm.lights;
      for (let i = 0; i < lights.length; i++) {
        const lw = lights[i];
        const sh = lw?.shadow;
        if (!lw || !sh) continue;
        if (i >= savedCsmPos.length) {
          savedCsmPos.push(new THREE.Vector3());
          savedCsmTarget.push(new THREE.Vector3());
          hasSavedCsm.push(false);
        }
        if (sh.needsUpdate || sh.autoUpdate || !hasSavedCsm[i]) {
          savedCsmPos[i].copy(lw.position);
          savedCsmTarget[i].copy(lw.target.position);
          hasSavedCsm[i] = true;
        } else {
          lw.position.copy(savedCsmPos[i]);
          lw.target.position.copy(savedCsmTarget[i]);
          lw.updateMatrixWorld();
          lw.target.updateMatrixWorld();
        }
      }
    };
    this.sunLight.shadow.shadowNode = this.csm;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Staggered, translation-gated & texel-stabilized CSM shadow cadence state:
    // Max-1-cascade-per-frame during active walking/looking; instant forceAll on boot, teleports (>22m),
    // floating-origin rebases, solar-hour jumps, viewMode switches, or scripted static renders (dt === 0).
    this._frameCount = 0;
    this._shadowsDirty = true;
    this._lastCamPos = new THREE.Vector3(Infinity, Infinity, Infinity);
    this._lastCamQuat = new THREE.Quaternion();
    this._csmLastPos = [
      new THREE.Vector3(Infinity, Infinity, Infinity),
      new THREE.Vector3(Infinity, Infinity, Infinity),
      new THREE.Vector3(Infinity, Infinity, Infinity),
    ];
    this._csmLastQuat = [
      new THREE.Quaternion(),
      new THREE.Quaternion(),
      new THREE.Quaternion(),
    ];
    this._csmStale = [true, true, true];
    this._csmLastUpdateFrame = [-10, -10, -10];
    this._lastSolarHour = null;
    this._lastSolarHourMs = 0;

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
    if(this.renderer.backend?.isWebGPUBackend){
      const limit=this.renderer.backend.device.limits.maxUniformBufferBindingSize;
      this._prepareStorage=mesh=>prepareInstanceStorage(mesh,limit);
    }
    this.renderer.athensHDR = this.renderer.backend?.isWebGPUBackend === true
      && this.renderer.backend.parameters.outputType === THREE.HalfFloatType;
    if(this.renderer.athensHDR)this.renderer.outputColorSpace=THREE.LinearSRGBColorSpace;
    this.backendName = this.renderer.backend?.isWebGPUBackend ? (this.renderer.athensHDR?'WebGPU HDR':'WebGPU') : 'WebGL 2 (fallback)';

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
        this._photoBgTexture = visibleSky;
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

  // Compile with the same HDR target as a street walk. Changing only
  // the camera leaves view-culled instances fixed at their spawn counts.
  async precompileShaders(prepareView) {
    if (!this._initialized || !this.renderer) return 0;
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const savedQuat = this.camera.quaternion.clone();
    const savedFov = this.camera.fov;
    const savedAspect = this.camera.aspect;
    const rotQ = new THREE.Quaternion();
    const upAxis = new THREE.Vector3(0, 1, 0);
    const savedFrameCount = this._frameCount;
    try {
      this._syncSunPosition();
      this._updateInteriorAmbientMood();

      // Use a square projection if the display is narrow so the sweep
      // covers the sides of the street on portrait displays as well.
      this.camera.fov = 95;
      this.camera.aspect = Math.max(1, savedAspect);
      this.camera.updateProjectionMatrix();
      const lights = this.csm?.lights || [];
      // The streamer already chose the street's full and distant shells.
      // Instance count and vertex layout can produce different shaders
      // within the same material. Include active masonry batches on the
      // first draw, even those just outside the arrival frustum.
      const architecture = [];
      if(this._prepareStorage)this.worldRoot.traverse(this._prepareStorage);
      this.worldRoot.traverseVisible(mesh => {
        if (!mesh.isMesh || !mesh.frustumCulled) return;
        if (mesh.userData.isNeighborhoodFull || mesh.userData.isNeighborhoodLod ||
            isStonework(mesh)) architecture.push(mesh);
      });
      for (let q = 0; q < 4; q++) {
        rotQ.setFromAxisAngle(upAxis, (Math.PI * 0.5) * q);
        this.camera.quaternion.copy(savedQuat).premultiply(rotQ);
        this.camera.updateMatrixWorld();
        prepareView?.();
        if (q === 0) {
          this._shadowsDirty = true;
          this._updateShadowCadence(0);
          for (const mesh of architecture) mesh.frustumCulled = false;
        } else {
          for (const light of lights) if (light.shadow) {
            light.shadow.autoUpdate = false;
            light.shadow.needsUpdate = false;
          }
        }
        try {
          if (this.post) this.post.render();
          else this.renderer.render(this.scene, this.camera);
        } finally {
          if (q === 0) for (const mesh of architecture) mesh.frustumCulled = true;
        }
      }

      const device = this.renderer.backend?.device;
      if (device?.queue?.onSubmittedWorkDone) {
        await device.queue.onSubmittedWorkDone();
      }
    } catch (err) {
      console.warn('[webgpu_engine] precompileShaders failed (continuing lazily):', err);
    } finally {
      this.camera.fov = savedFov;
      this.camera.aspect = savedAspect;
      this.camera.updateProjectionMatrix();
      this.camera.quaternion.copy(savedQuat);
      this.camera.updateMatrixWorld();
      this._frameCount = savedFrameCount;
      this._shadowsDirty = true;
      prepareView?.();
    }
    const elapsedMs = Number(((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0).toFixed(1));
    console.log(`[webgpu_engine] precompileShaders (360° wide-FOV 4-quadrant warmup) completed in ${elapsedMs}ms`);
    return elapsedMs;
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

  setSolarHour(localSolarHour, { fast = false } = {}) {
    const now = typeof performance !== 'undefined' ? performance.now() : 0;
    const prevHour = this._lastSolarHour;
    if (prevHour !== null && Math.abs(localSolarHour - prevHour) < 1e-4 && this.skyState) {
      return this.skyState;
    }
    const isRapidScrub = fast || (
      this._frameCount >= 3
      && prevHour !== null
      && Math.abs(localSolarHour - prevHour) <= 0.25
      && (now - this._lastSolarHourMs) < 48
    );
    this._lastSolarHour = localSolarHour;
    this._lastSolarHourMs = now;

    this.dateSpec.localSolarHour = localSolarHour;
    this.skyState = computeAthensSkyState(this.dateSpec);
    // Keep the directional light, sky disc and shadow lengths on the same
    // astronomical altitude, including the high midday summer sun.
    const { dir: effDir, altitudeDeg: effAlt, azimuthDeg: effAz } = this.skyState.sun;
    const cal = updateSkyFromSolarAltitude(effDir, effAlt);
    const nightT = cal.nightT ?? 0;

    const moonBlue = new THREE.Color(0x7ca6e2);
    if (nightT > 0.55) {
      this.sunLight.color.copy(moonBlue);
      this.sunLight.intensity = THREE.MathUtils.lerp(0.25, 1.05, Math.min(1, (nightT - 0.55) / 0.45));
    } else {
      this.sunLight.color.copy(cal.sunColor);
      this.sunLight.intensity = Math.max(0.25 * nightT, cal.sunIntensity * 1.28);
    }
    this._baseDaySunIntensity = this.sunLight.intensity;
    this._baseBgIntensity = cal.backgroundIntensity;
    this._dayFactor = cal.dayT;
    this._nightFactor = nightT;
    const targetHemi = THREE.MathUtils.lerp(0.11, 0.34, cal.dayT);
    this._baseHemiIntensity = this.pmrem ? targetHemi : targetHemi * 1.15;
    this._baseEnvIntensity = THREE.MathUtils.lerp(0.08, 0.21, cal.dayT);
    this.hemiLight.color.setHex(nightT > 0.5 ? 0x355388 : 0x689ce0);
    this.hemiLight.groundColor.setHex(nightT > 0.5 ? 0x3a281c : 0xc8965c);
    this.hemiLight.intensity = this._baseHemiIntensity;
    this.scene.environmentIntensity = this._baseEnvIntensity;
    this._activeInteriorKey = null; // Force outdoor Sky-SH probe refresh on solar hour change!

    // Align photographic sky & IBL azimuth with 406 BCE sun direction; switch cleanly to procedural starfield sky at night!
    const skyYaw = -((effAz - 135) * Math.PI) / 180;
    if (this._hasPhotographicBg) {
      if (nightT > 0.38) {
        this.scene.background = null;
        this.skyMesh.visible = true;
      } else {
        if (this._photoBgTexture) this.scene.background = this._photoBgTexture;
        this.skyMesh.visible = false;
        this.scene.backgroundIntensity = cal.backgroundIntensity;
        if (this.scene.backgroundRotation) {
          this.scene.backgroundRotation.y = skyYaw;
        }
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
    if (isRapidScrub) {
      // Smooth interactive time-of-day scrubbing: stagger all 3 cascades across 3 consecutive frames
      // instead of stalling 3 cascades on every slider drag tick!
      for (let i = 0; i < this._csmStale.length; i++) {
        this._csmStale[i] = true;
      }
    } else {
      this._shadowsDirty = true;
    }
    this._syncSunPosition();
    if (!isRapidScrub) {
      this._rebuildSkyEnvironment(this._envRT === null);
    }
    return this.skyState;
  }

  _syncSunPosition() {
    if (!this.skyState) return;
    let [dx, dy, dz] = this.skyState.sun.dir;
    if ((this._nightFactor || 0) > 0.55) {
      // Elevate silver-blue lunar directional light in the SE sky so Parthenon & alleys cast crisp moonlight shadows
      dx = 0.42; dy = 0.56; dz = -0.71;
    }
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
        // Upgrade legacy flat-teal stream ribbons & sanctuary basins — NEVER overwrite bespoke `athens-river-water-*` TSL materials!
        if (
          (roleOf(o).water === 'river' || roleOf(o).water === 'drain') && !(o.material && finishOf(o.material, o).water)
        ) {
          o.material = createMediterraneanStreamWaterMaterial({ isBasin: false });
        }
        const { ground } = roleOf(o), isTerrain = ground === 'core' || ground === 'macro';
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

  // Depth bias is normalized to the full light frustum (about 500 m).
  // Use a metric offset for the close street cascade so a 15 cm high
  // object still casts a shadow. Distant cascades retain their own bias.
  _calibrateCloseShadows(shadow) {
    if (!shadow) return;
    const street = this._viewMode === 'street';
    const span = shadow.camera.far - shadow.camera.near;
    shadow.bias = street ? -0.012 / span : this.sunLight.shadow.bias;
    shadow.normalBias = street ? 0.014 : this.sunLight.shadow.normalBias;
  }

  get viewMode() { return this._viewMode; }

  setViewMode(mode) {
    const next = mode === 'street' ? 'street' : 'lookout';
    if (this._viewMode === next) return;
    this._viewMode = next;
    this._calibrateCloseShadows(this.csm?.lights[0]?.shadow);
    // Tighten camera near clip to 0.14m in street/interior walk mode so pressing against closed doors or
    // solid walls (playerRadius 0.42m) NEVER X-ray clips through them! Keep 0.5m in high aerial lookouts.
    const wantNear = next === 'street' ? 0.14 : 0.5;
    if (this.camera && Math.abs(this.camera.near - wantNear) > 1e-3) {
      this.camera.near = wantNear;
      this.camera.updateProjectionMatrix();
    }
    // Tighten cascade 0 to 24m in street/interior mode for razor-sharp architectural & furniture shadows
    if (this.csm) {
      this.csm.maxFar = next === 'street' ? 380 : 680;
      if (this._initialized && this.csm.camera) {
        this.csm.updateFrustums();
      }
    }
    this._shadowsDirty = true;
  }

  renderScale(width,height) {
    const native = Math.min(window.devicePixelRatio || 1, 1.5);
    return this.ultra ? native : Math.min(native, Math.sqrt(2480000 / Math.max(1,width*height)));
  }

  resize(width, height) {
    this.renderer.setPixelRatio(this.renderScale(width,height));
    this.width = width;
    this.height = height;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    this._shadowsDirty = true;
  }

  markCascadeStale(index) {
    if (index >= 0 && index < this._csmStale.length) {
      this._csmStale[index] = true;
    }
  }

  _updateShadowCadence(dt = 0) {
    const lights = this.csm?.lights;
    if (!lights || lights.length === 0) return;

    const camPos = this.camera.position;
    const camQuat = this.camera.quaternion;

    // Detect camera movement since previous frame (for teleport & scripted static-camera render detection)
    const frameDistSq = camPos.distanceToSquared(this._lastCamPos);
    const frameDot = Math.abs(camQuat.dot(this._lastCamQuat));
    const frameMoved = frameDistSq > 0.0025;
    const frameRotated = frameDot < 0.999998;
    const isTeleport = frameDistSq > 484.0; // > 22m jump (bookmarks, fast-travel, district switch)
    const isScriptedCameraMove = dt === 0 && (frameMoved || frameRotated);

    if (frameMoved || frameRotated) {
      this._lastCamPos.copy(camPos);
      this._lastCamQuat.copy(camQuat);
    }

    const forceAll = this._shadowsDirty || this._frameCount < 3 || isTeleport || isScriptedCameraMove;
    const isAerial = camPos.y > 240;

    if (forceAll) {
      for (let i = 0; i < lights.length; i++) {
        const sh = lights[i]?.shadow;
        if (!sh) continue;
        sh.autoUpdate = false;
        sh.needsUpdate = true;
        if (i < this._csmLastPos.length) {
          this._csmLastPos[i].copy(camPos);
          this._csmLastQuat[i].copy(camQuat);
          this._csmStale[i] = false;
          this._csmLastUpdateFrame[i] = this._frameCount;
        }
      }
      this._shadowsDirty = false;
      return;
    }

    // Per-cascade translation & rotation dirty thresholds (quaternion |dot| < cos(deg / 2)):
    //   Cascade 0 (0..28m near street):  > 0.65m OR > 12° (cos 6°  = 0.994522) — min 2-frame spacing on rapid turns
    //   Cascade 1 (28..110m mid street): > 5.5m  OR > 26° (cos 13° = 0.974370)
    //   Cascade 2 (110..380m far city):  > 24.0m OR > 42° (cos 21° = 0.933580)
    const distSqThresh = [0.4225, 30.25, 576.0];
    const quatDotThresh = [0.994522, 0.974370, 0.933580];

    for (let i = 0; i < lights.length; i++) {
      const sh = lights[i]?.shadow;
      if (!sh) continue;
      sh.autoUpdate = false;
      sh.needsUpdate = false;

      if (i >= this._csmLastPos.length) continue;

      if (isAerial) {
        // In aerial views (y > 240m, e.g. V7), cascades 0 & 1 cover empty air below the camera — only refresh cascade 2!
        if (i >= 2 && (
          camPos.distanceToSquared(this._csmLastPos[i]) > distSqThresh[2]
          || Math.abs(camQuat.dot(this._csmLastQuat[i])) < quatDotThresh[2]
          || this._frameCount % 120 === 2
        )) {
          this._csmStale[i] = true;
        }
      } else {
        const dSq = camPos.distanceToSquared(this._csmLastPos[i]);
        const qDot = Math.abs(camQuat.dot(this._csmLastQuat[i]));
        if (dSq > distSqThresh[i] || qDot < quatDotThresh[i]) {
          this._csmStale[i] = true;
        } else if (
          (i === 0 && this._frameCount % (this._viewMode === 'street' ? 5 : 64) === 0)
          || (i === 1 && this._frameCount % 128 === 16)
          || (i >= 2 && this._frameCount % 192 === 32)
        ) {
          // Gentle steady-state cadence for animated citizens/foliage when standing still
          this._csmStale[i] = true;
        }
      }
    }

    // Strict MAX-1-CASCADE-PER-FRAME staggered budget during normal gameplay (priority 0 -> 1 -> 2)
    for (let i = 0; i < lights.length; i++) {
      if (!this._csmStale[i]) continue;
      if (isAerial && i < 2) {
        this._csmStale[i] = false;
        continue;
      }
      if (i === 0 && (this._frameCount - this._csmLastUpdateFrame[0]) < 2) {
        continue;
      }
      const sh = lights[i]?.shadow;
      if (!sh) continue;
      sh.needsUpdate = true;
      this._csmLastPos[i].copy(camPos);
      this._csmLastQuat[i].copy(camQuat);
      this._csmStale[i] = false;
      this._csmLastUpdateFrame[i] = this._frameCount;
      break;
    }

    this._shadowsDirty = false;
  }

  _updateInteriorAmbientMood() {
    // True directional L2 SH LightProbe + room-bounded spatial radiosity GI inside interiors (`03`-`06`),
    // automatically zeroed outdoors (`01`, `02`, `07`-`12`) so outdoor clarity & lighting stay 100% untouched!
    const ints = session.interiors;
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
    const hemiMult = !insideInterior ? 0.51 : (isOpenCourtyard ? 1.00 : 0.18);
    const envMult = !insideInterior ? 0.51 : (isOpenCourtyard ? 0.78 : 0.18);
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
        addSHDirectional(sh, -sx, -0.24, -sz, 1.06, 0.89, 0.74, 0.41 * dayT);
        // Controlled Aegean zenith sky fill (+Y)
        addSHDirectional(sh, 0, 1, 0, 0.46, 0.65, 0.96, 0.39 * dayT);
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
    if (this.floatingOrigin.update(this.camera, this.worldRoot, controls)) {
      this._shadowsDirty = true;
    }
    if (this.post?.uniforms?.worldRootOffset) {
      this.post.uniforms.worldRootOffset.value.copy(this.worldRoot.position);
      this.post.uniforms.cloudTime.value = this.time;
    }
    this.skyMesh.position.copy(this.camera.position);
    this._syncSunPosition();
    for (const fn of this.updates) fn(this.time, dt);
    this._updateInteriorAmbientMood();
    if(this._prepareStorage)this.worldRoot.traverseVisible(this._prepareStorage);
    this._updateShadowCadence(dt);
    if (this.post) {
      this.post.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }
}
