// Core WebGPU Engine for Living Golden Age Athens (Summer 406 BCE)
// Built on Three.js r186.1 WebGPURenderer + TSL + Tight 4-Cascade CSMShadowNode +
// 4K Photographic Mediterranean PureSky HDRI/IBL + GTAO/Bloom/AgX Post + astronomy-engine.
import * as THREE from 'three/webgpu';
import { CSMShadowNode } from 'three/addons/csm/CSMShadowNode.js';
import { FloatingOrigin } from '../geo/enu.js';
import { computeAthensSkyState, DEFAULT_DATE_406BCE } from '../geo/ephemeris.js';
import {
  createAtticaSkyMesh,
  loadPhotographicSkyAssets,
  updateSkyFromSolarAltitude,
} from './webgpu_sky.js';
import { createAthensPostProcessing } from './webgpu_post.js';

export class AthensWebGPUEngine {
  constructor({ canvas = null, width = window.innerWidth, height = window.innerHeight } = {}) {
    this.width = width;
    this.height = height;
    this.time = 0;
    this.updates = [];
    this.floatingOrigin = new FloatingOrigin(512);
    this.dateSpec = { ...DEFAULT_DATE_406BCE };

    this.scene = new THREE.Scene();
    // Luminous Mediterranean coastal blue-grey aerial perspective across the 30 km Attica basin
    this.scene.fog = new THREE.FogExp2(0x82a8ce, 0.000090);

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

    // Primary Sun directional light + tight 3-cascade WebGPU CSMShadowNode
    // Cascade 0 covers 0–55 m at 1536² (~3.5 cm/texel) for razor-sharp flutes, steps, stalls & citizens!
    this.sunLight = new THREE.DirectionalLight(0xffe8c2, 7.8);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1536, 1536);
    this.sunLight.shadow.bias = -0.00015;
    this.sunLight.shadow.normalBias = 0.025;

    this.csm = new CSMShadowNode(this.sunLight, {
      cascades: 3,
      maxFar: 680,
      mode: 'custom',
      customSplitsCallback: (_cascades, _near, far, target) => {
        target.push(
          Math.min(55 / far, 0.25),
          Math.min(210 / far, 0.60),
          1.0,
        );
      },
      lightMargin: 120,
    });
    this.csm.fade = true;
    this.sunLight.shadow.shadowNode = this.csm;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Smart shadow-map refresh state (immediate on camera/sun/bookmark change, staggered when idle)
    this._frameCount = 0;
    this._shadowsDirty = true;
    this._lastCamPos = new THREE.Vector3(Infinity, Infinity, Infinity);
    this._lastCamQuat = new THREE.Quaternion();

    // AC Odyssey sculptural shadow fill: cool Aegean sky (#8bb8e6) + warm Pentelic limestone bounce (#c9ae86)
    // Restrained to ~0.68 so shadows stay rich, grounded & luminous (NEVER milky washed-out or crushed black!)
    this.hemiLight = new THREE.HemisphereLight(0x8bb8e6, 0xc9ae86, 0.68);
    this.scene.add(this.hemiLight);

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
    const { dir, altitudeDeg, azimuthDeg } = this.skyState.sun;
    const cal = updateSkyFromSolarAltitude(dir, altitudeDeg);

    // AC Odyssey sculptural sunlight vs luminous cool-blue/warm-limestone shadow rig:
    // Crisp raking golden sun (#ffe8c2, 1.28x) balanced against cool-sky (#8bb8e6) / limestone (#c9ae86) fill (0.68)
    const warmGoldSun = new THREE.Color(0xffe8c2);
    this.sunLight.color.copy(cal.sunColor).lerp(warmGoldSun, 0.50 * cal.dayT);
    this.sunLight.intensity = cal.sunIntensity * 1.28;
    const targetHemi = THREE.MathUtils.lerp(0.12, 0.68, cal.dayT);
    this.hemiLight.intensity = this.pmrem ? targetHemi : targetHemi * 1.15;
    this.scene.environmentIntensity = THREE.MathUtils.lerp(0.10, 0.28, cal.dayT);

    // Align photographic sky & IBL azimuth with 406 BCE sun direction
    const skyYaw = -((azimuthDeg - 135) * Math.PI) / 180;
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
      this.post.uniforms.aerialColor.value.copy(cal.fogColor);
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
      if (o.isMesh || o.isInstancedMesh || o.isBatchedMesh) {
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
    const isElevatedVista = !isAerial && this.camera.position.y > 75;
    for (let i = 0; i < lights.length; i++) {
      const sh = lights[i]?.shadow;
      if (!sh) continue;
      sh.autoUpdate = false;
      if (forceAll) {
        sh.needsUpdate = true;
      } else if (isAerial) {
        // In aerial views (y > 240m, e.g. V7), cascades 0 & 1 cover empty air below the camera — only refresh cascade 2 slowly!
        if (i >= 2 && this._frameCount % 90 === 2) {
          sh.needsUpdate = true;
        }
      } else if (isElevatedVista) {
        // In mid-altitude panoramic vistas (75m < y <= 240m, e.g. V9/V3/V6), stagger cascades 1 & 2 gently on static frames
        if (i === 1 && this._frameCount % 48 === 8) {
          sh.needsUpdate = true;
        } else if (i >= 2 && this._frameCount % 72 === 16) {
          sh.needsUpdate = true;
        }
      } else if (i === 0 && this._frameCount % 24 === 0) {
        sh.needsUpdate = true;
      } else if (i === 1 && this._frameCount % 48 === 8) {
        sh.needsUpdate = true;
      } else if (i >= 2 && this._frameCount % 72 === 16) {
        sh.needsUpdate = true;
      }
    }
    this._shadowsDirty = false;
  }

  renderFrame(dt = 0, controls = null) {
    this.time += dt;
    this._frameCount++;
    this.floatingOrigin.update(this.camera, this.worldRoot, controls);
    this.skyMesh.position.copy(this.camera.position);
    this._syncSunPosition();
    for (const fn of this.updates) fn(this.time, dt);
    this._updateShadowCadence();
    if (this.post) {
      this.post.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }
}
