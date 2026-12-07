// Grounded Street-Level First-Person Walker & Seamless Lookout Controller for Athens 406 BCE.
// Gives the protagonist an authentic eye-level (1.68 m) walking vantage through cobbled streets,
// up Peripatos & Theatre steps, straight through open doorways into cached Attic interiors, and
// smoothly shifts CSM shadow cascades & streaming budgets between Street Mode and High Lookouts.
import * as THREE from 'three/webgpu';
import { heightAt } from '../world/athens_heightfield.js';

export class StreetWalkerController {
  constructor(engine, orbitControls, { getWalkableY = null, getInteriorFloorY = null } = {}) {
    this.engine = engine;
    this.controls = orbitControls;
    this.getWalkableY = getWalkableY;
    this.getInteriorFloorY = getInteriorFloorY;

    this.active = false;
    this.eyeHeight = 1.68;
    this.walkSpeed = 5.2;
    this.sprintSpeed = 10.5;
    this.yaw = 0;
    this.pitch = -0.04;
    this.bobPhase = 0;

    // World-space ENU position & velocity (used by predictive city & interior streamers!)
    this.worldPos = new THREE.Vector3(219, 95, 58);
    this.velocity = new THREE.Vector3();
    this.lookDir = new THREE.Vector3(0, 0, -1);

    this.keys = new Set();
    this._dragging = false;
    this._lastMouseX = 0;
    this._lastMouseY = 0;
    this._onModeChange = null;
    this._onInteract = null;

    this._bindEvents();
  }

  onModeChange(cb) { this._onModeChange = cb; }
  onInteract(cb) { this._onInteract = cb; }

  _bindEvents() {
    const dom = this.engine.renderer.domElement;

    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      this.keys.add(k);
      if (k === 'g' && !e.repeat) {
        this.toggle();
      } else if (k === 'e' && !e.repeat && this._onInteract) {
        this._onInteract(this.worldPos, this.lookDir);
      }
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.toLowerCase());
    });

    dom.addEventListener('mousedown', (e) => {
      if (!this.active || e.button !== 0) return;
      this._dragging = true;
      this._lastMouseX = e.clientX;
      this._lastMouseY = e.clientY;
    });
    window.addEventListener('mouseup', () => { this._dragging = false; });
    window.addEventListener('mousemove', (e) => {
      if (!this.active) return;
      let dx = 0, dy = 0;
      if (document.pointerLockElement === dom) {
        dx = e.movementX || 0;
        dy = e.movementY || 0;
      } else if (this._dragging) {
        dx = e.clientX - this._lastMouseX;
        dy = e.clientY - this._lastMouseY;
        this._lastMouseX = e.clientX;
        this._lastMouseY = e.clientY;
      } else {
        return;
      }
      const sens = 0.0028;
      this.yaw -= dx * sens;
      this.pitch = THREE.MathUtils.clamp(this.pitch - dy * sens, -1.22, 1.15);
    });
  }

  _groundYAt(wx, wz) {
    let y = this.getWalkableY ? this.getWalkableY(wx, wz) : heightAt(wx, wz);
    if (this.getInteriorFloorY) {
      const iy = this.getInteriorFloorY(wx, wz);
      if (iy !== null && iy !== undefined) {
        y = Math.max(y, iy);
      }
    }
    return y;
  }

  /** Drop protagonist directly onto a world-space ENU street/interior point at eye level. */
  enterAt(wx, wz, yaw = -0.35, pitch = -0.02) {
    const gy = this._groundYAt(wx, wz);
    this.worldPos.set(wx, gy + this.eyeHeight, wz);
    this.yaw = yaw;
    this.pitch = pitch;
    this.velocity.set(0, 0, 0);
    this.active = true;
    this.controls.enabled = false;
    this.engine.camera.fov = 56;
    this.engine.camera.updateProjectionMatrix();
    this._syncCameraToWorld();
    this.engine.setViewMode('street');
    if (this._onModeChange) this._onModeChange(true);
  }

  /** Enter Walk Mode directly below the current camera position (or at Street of Tripods if aerial). */
  enterFromCurrentCamera() {
    const [wx, wz] = this.engine.floatingOrigin.localToWorldXZ(
      this.engine.camera.position.x,
      this.engine.camera.position.z
    );
    const curAlt = this.engine.camera.position.y - heightAt(wx, wz);
    if (curAlt > 140) {
      // Drop right onto the Street of the Tripods hero vertical-slice block!
      this.enterAt(220.5, 50.0, 0.08, -0.02);
      return;
    }
    const dir = new THREE.Vector3();
    this.engine.camera.getWorldDirection(dir);
    const yaw = Math.atan2(-dir.x, -dir.z);
    const pitch = THREE.MathUtils.clamp(Math.asin(THREE.MathUtils.clamp(dir.y, -0.95, 0.95)), -0.9, 0.8);
    this.enterAt(wx, wz, yaw, pitch);
  }

  exitToOrbit() {
    if (!this.active) return;
    this.active = false;
    this.controls.enabled = true;
    const fwd = this.lookDir.clone().multiplyScalar(14);
    this.controls.target.copy(this.engine.camera.position).add(fwd);
    this.controls.update();
    this.engine.setViewMode('lookout');
    if (this._onModeChange) this._onModeChange(false);
  }

  toggle() {
    if (this.active) this.exitToOrbit();
    else this.enterFromCurrentCamera();
  }

  _syncCameraToWorld(bobOffset = 0) {
    const [lx, lz] = this.engine.floatingOrigin.worldToLocalXZ(this.worldPos.x, this.worldPos.z);
    this.engine.camera.position.set(lx, this.worldPos.y + bobOffset, lz);
    const cosP = Math.cos(this.pitch);
    this.lookDir.set(
      -Math.sin(this.yaw) * cosP,
      Math.sin(this.pitch),
      -Math.cos(this.yaw) * cosP
    ).normalize();
    this.controls.target.set(
      lx + this.lookDir.x * 8,
      this.worldPos.y + bobOffset + this.lookDir.y * 8,
      lz + this.lookDir.z * 8
    );
    this.engine.camera.lookAt(this.controls.target);
  }

  /** Step protagonist smoothly along terrain, stairs & interiors, and auto-switch Street vs Lookout CSM! */
  update(dt) {
    const clampedDt = Math.min(Math.max(dt, 0.001), 0.1);

    if (!this.active) {
      // Sync worldPos & lookDir from OrbitControls so predictive streaming works seamlessly in BOTH modes!
      const [wx, wz] = this.engine.floatingOrigin.localToWorldXZ(
        this.engine.camera.position.x,
        this.engine.camera.position.z
      );
      const prevX = this.worldPos.x, prevZ = this.worldPos.z;
      this.worldPos.set(wx, this.engine.camera.position.y, wz);
      this.velocity.set((wx - prevX) / clampedDt, 0, (wz - prevZ) / clampedDt);
      this.engine.camera.getWorldDirection(this.lookDir);
      const hAbove = this.engine.camera.position.y - heightAt(wx, wz);
      this.engine.setViewMode(hAbove < 12.0 ? 'street' : 'lookout');
      return;
    }

    const fwdX = -Math.sin(this.yaw);
    const fwdZ = -Math.cos(this.yaw);
    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);

    let mx = 0, mz = 0;
    if (this.keys.has('w') || this.keys.has('arrowup')) { mx += fwdX; mz += fwdZ; }
    if (this.keys.has('s') || this.keys.has('arrowdown')) { mx -= fwdX; mz -= fwdZ; }
    if (this.keys.has('d') || this.keys.has('arrowright')) { mx += rightX; mz += rightZ; }
    if (this.keys.has('a') || this.keys.has('arrowleft')) { mx -= rightX; mz -= rightZ; }
    if (this.keys.has('q')) this.yaw += 1.65 * clampedDt;
    if (this.keys.has('e') && this.keys.has('shift')) this.yaw -= 1.65 * clampedDt;

    const mLen = Math.hypot(mx, mz);
    const speed = this.keys.has('shift') ? this.sprintSpeed : this.walkSpeed;
    if (mLen > 1e-4) {
      mx = (mx / mLen) * speed;
      mz = (mz / mLen) * speed;
      this.velocity.set(mx, 0, mz);
      const curX = this.worldPos.x;
      const curZ = this.worldPos.z;
      const curGroundY = Math.max(
        this.worldPos.y - this.eyeHeight,
        this._groundYAt(curX, curZ)
      );

      // 2-probe midpoint step-climb verifier: allows smooth ergonomic stairs/slopes
      // (<= 0.52m per half-step, <= 0.68m per tick) while blocking sheer retaining walls & cliffs!
      const canStepTo = (tx, tz) => {
        const midY = this._groundYAt((curX + tx) * 0.5, (curZ + tz) * 0.5);
        const endY = this._groundYAt(tx, tz);
        const rise1 = midY - curGroundY;
        const rise2 = endY - midY;
        const totalRise = endY - curGroundY;
        if (rise1 <= 0.52 && rise2 <= 0.52 && totalRise <= 0.68) {
          return endY;
        }
        return null;
      };

      const nextX = curX + mx * clampedDt;
      const nextZ = curZ + mz * clampedDt;
      let acceptedX = curX;
      let acceptedZ = curZ;
      let acceptedGroundY = canStepTo(nextX, nextZ);

      if (acceptedGroundY !== null) {
        acceptedX = nextX;
        acceptedZ = nextZ;
      } else {
        // Smooth wall-slide fallback along stair parapets & retaining walls
        const slideX = canStepTo(nextX, curZ);
        const slideZ = canStepTo(curX, nextZ);
        if (slideX !== null && (slideZ === null || Math.abs(mx) >= Math.abs(mz))) {
          acceptedX = nextX;
          acceptedGroundY = slideX;
        } else if (slideZ !== null) {
          acceptedZ = nextZ;
          acceptedGroundY = slideZ;
        }
      }

      if (acceptedGroundY !== null) {
        this.worldPos.x = acceptedX;
        this.worldPos.z = acceptedZ;
        const targetY = acceptedGroundY + this.eyeHeight;
        this.worldPos.y = THREE.MathUtils.lerp(this.worldPos.y, targetY, Math.min(1, clampedDt * 18));
      } else {
        this.velocity.set(0, 0, 0);
      }
      this.bobPhase += clampedDt * (this.keys.has('shift') ? 11.5 : 8.2);
    } else {
      this.velocity.multiplyScalar(0.8);
      const targetY = this._groundYAt(this.worldPos.x, this.worldPos.z) + this.eyeHeight;
      this.worldPos.y = THREE.MathUtils.lerp(this.worldPos.y, targetY, Math.min(1, clampedDt * 14));
    }

    const bob = mLen > 1e-4 ? Math.sin(this.bobPhase) * 0.024 : 0;
    this._syncCameraToWorld(bob);

    // Automatically widen CSM cascades if protagonist climbs up onto high Parthenon/Acropolis summit!
    const isHighLookout = this.worldPos.y > 142;
    this.engine.setViewMode(isHighLookout ? 'lookout' : 'street');
  }
}
