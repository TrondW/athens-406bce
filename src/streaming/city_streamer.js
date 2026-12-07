// Scalable Visibility-Driven City Spatial Streamer & Street-vs-Lookout HLOD Coordinator for Athens 406 BCE.
// Exploits street-level occlusion & viewpoint altitude so 100% of the GPU budget concentrates on
// near-field realism when walking at street level, while automatically keeping distant district
// silhouettes crisp & lean when the protagonist climbs up to high lookouts (Parthenon, Pnyx, Areopagus).
import * as THREE from 'three/webgpu';
import { heightAt } from '../world/athens_heightfield.js';

export class AthensCityStreamer {
  constructor(engine, { livingPropsGroup = null, cityGroup = null, interiorStreamer = null } = {}) {
    this.engine = engine;
    this.livingPropsGroup = livingPropsGroup;
    this.cityGroup = cityGroup;
    this.interiorStreamer = interiorStreamer;

    this.chunkSize = 64; // 64m x 64m spatial visibility grid
    this.nearClutterMeshes = [];
    this.midClutterMeshes = [];

    this._lastUpdatePos = new THREE.Vector3(Infinity, Infinity, Infinity);
    this._lastMode = null;

    this.stats = {
      tierMode: 'lookout',
      chunkKey: '0,0',
      activeNearChunks: 9,
      culledFarPropBatches: 0,
      totalPropBatches: 0,
      altitudeAboveGround: 0,
    };

    this._indexSceneBatches();
  }

  _indexSceneBatches() {
    if (!this.livingPropsGroup) return;
    const box = new THREE.Box3();
    const center = new THREE.Vector3();

    this.livingPropsGroup.traverse((obj) => {
      if (!obj.isMesh && !obj.isInstancedMesh) return;
      // Never distance-cull primary sanctuary courts, hero flower stalls, fountains, or monuments!
      const n = obj.name || '';
      if (
        n.includes('sanctuary-dionysus') ||
        n.includes('krene') ||
        n.includes('flower-stall') ||
        n.includes('flagstone')
      ) return;

      if (!obj.geometry.boundingSphere) obj.geometry.computeBoundingSphere();
      if (obj.isInstancedMesh && obj.count > 0) {
        // Estimate bounding box from first/sampled instances for small localized prop clusters
        box.makeEmpty();
        const m = new THREE.Matrix4();
        const p = new THREE.Vector3();
        const step = Math.max(1, Math.floor(obj.count / 16));
        for (let i = 0; i < obj.count; i += step) {
          obj.getMatrixAt(i, m);
          p.setFromMatrixPosition(m);
          box.expandByPoint(p);
        }
        if (box.isEmpty()) return;
        box.getCenter(center);
        const radius = box.min.distanceTo(box.max) * 0.5;
        // Localized small prop clusters (radius < 140m) can be cleanly horizon-culled when far away at street level!
        if (radius < 140) {
          this.nearClutterMeshes.push({ obj, cx: center.x, cz: center.z, radius });
        }
      }
    });
    this.stats.totalPropBatches = this.nearClutterMeshes.length;
  }

  update(worldPos, velocity, lookDir, timeSec, dt) {
    // 1. Update predictive interior streamer every frame (smooth door swings + hearth flicker + velocity prefetch)
    if (this.interiorStreamer) {
      this.interiorStreamer.update(worldPos, velocity, lookDir, timeSec, dt);
    }

    // 2. Compute current 64m spatial chunk + altitude above terrain
    const gx = Math.floor(worldPos.x / this.chunkSize);
    const gz = Math.floor(worldPos.z / this.chunkSize);
    const alt = Math.max(0, worldPos.y - heightAt(worldPos.x, worldPos.z));
    const isHighLookout = alt > 18 || worldPos.y > 142;
    const mode = isHighLookout ? 'lookout' : 'street';

    this.stats.chunkKey = `${gx},${gz}`;
    this.stats.altitudeAboveGround = alt;
    this.stats.tierMode = mode;

    // 3. Re-evaluate spatial clutter visibility whenever moving >= 6m or switching Street <-> Lookout mode
    if (worldPos.distanceToSquared(this._lastUpdatePos) < 36 && mode === this._lastMode) {
      return;
    }
    this._lastUpdatePos.copy(worldPos);
    this._lastMode = mode;

    // At street level, buildings & hills occlude tiny props > 195m away — cull them to focus GPU power on near realism!
    // At high lookouts (Parthenon/Aerial), keep landmark silhouettes visible cleanly out to 460m.
    const cullDist = mode === 'street' ? 195 : 460;
    let culled = 0;
    for (let i = 0; i < this.nearClutterMeshes.length; i++) {
      const item = this.nearClutterMeshes[i];
      const dist = Math.hypot(worldPos.x - item.cx, worldPos.z - item.cz) - item.radius;
      const visible = dist <= cullDist;
      item.obj.visible = visible;
      if (!visible) culled++;
    }
    this.stats.culledFarPropBatches = culled;
  }
}
