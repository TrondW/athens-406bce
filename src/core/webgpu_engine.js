// Core WebGPU Engine for Living Golden Age Athens (Summer 406 BCE)
// Built on Three.js r186.1 WebGPURenderer + TSL + CSMShadowNode + Live Sky PMREM IBL + GTAO/Bloom/AgX Post + astronomy-engine.
import * as THREE from 'three/webgpu';
import { CSMShadowNode } from 'three/addons/csm/CSMShadowNode.js';
import { FloatingOrigin } from '../geo/enu.js';
import { computeAthensSkyState, DEFAULT_DATE_406BCE } from '../geo/ephemeris.js';
import { createAtticaSkyMesh, updateSkyFromSolarAltitude } from './webgpu_sky.js';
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
    // Luminous Mediterranean coastal blue aerial perspective across the 30 km Attica basin
    this.scene.fog = new THREE.FogExp2(0x88b0d8, 0.000028);

    this.worldRoot = new THREE.Group();
    this.worldRoot.name = 'athens-world-root';
    this.scene.add(this.worldRoot);

    this.camera = new THREE.PerspectiveCamera(46, width / height, 0.8, 36000);
    this.camera.position.set(-220, 178, 125);
    this.scene.add(this.camera);

    this.renderer = new THREE.WebGPURenderer({
      canvas: canvas || undefined,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height, false);
    this.renderer.toneMapping = THREE.AgXToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.shadowMap.enabled = true;

    if (!canvas) {
      document.body.appendChild(this.renderer.domElement);
    }

    // Visible Attica sky dome (follows camera)
    this.skyMesh = createAtticaSkyMesh();
    this.scene.add(this.skyMesh);

    // Primary Sun directional light + 4-cascade WebGPU CSMShadowNode
    this.sunLight = new THREE.DirectionalLight(0xffe8c4, 6.4);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.bias = -0.00012;
    this.sunLight.shadow.normalBias = 0.045;

    this.csm = new CSMShadowNode(this.sunLight, {
      cascades: 4,
      maxFar: 2000,
      mode: 'practical',
      lightMargin: 320,
    });
    this.csm.fade = true;
    this.sunLight.shadow.shadowNode = this.csm;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Subtle hemisphere bounce companion (PMREM sky IBL provides primary ambient sky + ground reflection)
    this.hemiLight = new THREE.HemisphereLight(0x78b0ec, 0x9e825e, 0.22);
    this.scene.add(this.hemiLight);

    // Live Sky PMREM IBL & WebGPU Post-Processing state (initialized in init() after renderer.init())
    this.pmrem = null;
    this.envScene = null;
    this.envSkyMesh = null;
    this._envRT = null;
    this._lastEnvHour = null;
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

    // Prepare dedicated compact sky scene for live PMREM IBL capture (radius 40 inside near=0.1..far=100)
    try {
      this.pmrem = new THREE.PMREMGenerator(this.renderer);
      this.envScene = new THREE.Scene();
      this.envSkyMesh = createAtticaSkyMesh({ radius: 40, isEnv: true });
      this.envScene.add(this.envSkyMesh);
    } catch (err) {
      console.warn('[webgpu_engine] PMREMGenerator setup failed; using HemisphereLight fallback:', err);
      this.pmrem = null;
      this.envScene = null;
    }

    // Initialize WebGPU post-processing (GTAO + Bloom + Punchy AgX & split-tone grading, with direct-render fallback)
    this.post = createAthensPostProcessing(this.renderer, this.scene, this.camera);

    this.setSolarHour(this.dateSpec.localSolarHour);
    return this;
  }

  _rebuildSkyEnvironment(force = false) {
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
      this.hemiLight.intensity = Math.max(this.hemiLight.intensity, 0.95);
    }
  }

  setSolarHour(localSolarHour) {
    this.dateSpec.localSolarHour = localSolarHour;
    this.skyState = computeAthensSkyState(this.dateSpec);
    const { dir, altitudeDeg } = this.skyState.sun;
    const cal = updateSkyFromSolarAltitude(dir, altitudeDeg);

    this.sunLight.color.copy(cal.sunColor);
    this.sunLight.intensity = cal.sunIntensity;
    // If PMREM is active, keep hemisphere fill subtle; if PMREM failed, boost hemiLight so scene stays well-lit
    this.hemiLight.intensity = this.pmrem ? cal.hemiIntensity : THREE.MathUtils.lerp(0.20, 1.0, cal.dayT);
    this.scene.environmentIntensity = cal.envIntensity;
    if (this.scene.fog) {
      this.scene.fog.color.copy(cal.fogColor);
    }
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
        if (o.userData.castShadow === undefined) o.castShadow = castShadow;
        if (o.userData.receiveShadow === undefined) o.receiveShadow = receiveShadow;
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
  }

  renderFrame(dt = 0, controls = null) {
    this.time += dt;
    this.floatingOrigin.update(this.camera, this.worldRoot, controls);
    this.skyMesh.position.copy(this.camera.position);
    this._syncSunPosition();
    for (const fn of this.updates) fn(this.time, dt);
    if (this.post) {
      this.post.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }
}
