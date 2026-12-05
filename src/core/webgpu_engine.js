// Core WebGPU Engine for Living Golden Age Athens (Summer 406 BCE)
// Built on Three.js r186.1 WebGPURenderer (automatic WebGL 2 fallback) + TSL + CSMShadowNode + astronomy-engine.
import * as THREE from 'three/webgpu';
import { CSMShadowNode } from 'three/addons/csm/CSMShadowNode.js';
import { FloatingOrigin } from '../geo/enu.js';
import { computeAthensSkyState, DEFAULT_DATE_406BCE } from '../geo/ephemeris.js';
import { createAtticaSkyMesh, updateSkyFromSolarAltitude, SKY_UNIFORMS } from './webgpu_sky.js';

export class AthensWebGPUEngine {
  constructor({ canvas = null, width = window.innerWidth, height = window.innerHeight } = {}) {
    this.width = width;
    this.height = height;
    this.time = 0;
    this.updates = [];
    this.floatingOrigin = new FloatingOrigin(512);
    this.dateSpec = { ...DEFAULT_DATE_406BCE };

    this.scene = new THREE.Scene();
    // Atmospheric blue haze calibrated for 30 km Attica mountain vistas (Hymettus/Penteli/Salamis)
    this.scene.fog = new THREE.FogExp2(0xa8c3dc, 0.000042);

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
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;

    if (!canvas) {
      document.body.appendChild(this.renderer.domElement);
    }

    // Sky dome (follows camera)
    this.skyMesh = createAtticaSkyMesh();
    this.scene.add(this.skyMesh);

    // Primary Sun directional light + 4-cascade WebGPU CSMShadowNode
    this.sunLight = new THREE.DirectionalLight(0xfff1dc, 4.4);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.bias = -0.00012;
    this.sunLight.shadow.normalBias = 0.05;

    this.csm = new CSMShadowNode(this.sunLight, {
      cascades: 4,
      maxFar: 2200,
      mode: 'practical',
      lightMargin: 300,
    });
    this.csm.fade = true;
    this.sunLight.shadow.shadowNode = this.csm;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Mediterranean sky/earth hemisphere bounce (warm limestone bounce from below, crisp Aegean blue from above)
    this.hemiLight = new THREE.HemisphereLight(0x88b8ea, 0x9b8667, 0.88);
    this.scene.add(this.hemiLight);

    this.skyState = null;
    this.backendName = 'initializing';
  }

  async init() {
    await this.renderer.init();
    this.backendName = this.renderer.backend?.isWebGPUBackend ? 'WebGPU' : 'WebGL 2 (fallback)';
    this.setSolarHour(this.dateSpec.localSolarHour);
    return this;
  }

  setSolarHour(localSolarHour) {
    this.dateSpec.localSolarHour = localSolarHour;
    this.skyState = computeAthensSkyState(this.dateSpec);
    const { dir, altitudeDeg } = this.skyState.sun;
    const cal = updateSkyFromSolarAltitude(dir, altitudeDeg);

    this.sunLight.color.copy(cal.sunColor);
    this.sunLight.intensity = cal.sunIntensity;
    this.hemiLight.intensity = cal.hemiIntensity;
    this.scene.fog.color.copy(SKY_UNIFORMS.horizonColor.value);
    this._syncSunPosition();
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
    this.renderer.render(this.scene, this.camera);
  }
}
