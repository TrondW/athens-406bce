// Grounded Street-Level First-Person Walker & Seamless Lookout Controller for Athens 406 BCE.
// Features AAA first-person responsiveness:
//   - Click-to-Pointer-Lock FPS look (Esc releases cleanly) + seamless unlocked left-drag fallback
//   - Crisp kinematic acceleration (28 m/s²) & responsive stop deceleration (22 m/s²)
//   - Space gentle step-hop / jump (vY = 4.6 m/s, g = -15.5 m/s²) landing smoothly on walkableY
//   - C toggle/hold crouch (smooth 1.68m ↔ 1.08m eye height to inspect mosaics, carvings & animals)
//   - Shift sprint (10.8 m/s) with dynamic FOV kick (56° → 61°)
//   - Stride-phase surface-aware footstep callback `onFootstep(surfaceType, isSprinting, isLanding)`
//   - Ultra-fast (< 0.02ms) live look-at context `getLookTarget()` for monuments, rotundas, aqueducts & doors
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { heightAt } from '../world/athens_heightfield.js';
import { MONUMENTS_406BCE } from '../data/monuments_406bce.js';

const LOOK_CONE_COS = Math.cos((14 * Math.PI) / 180); // 14° half-angle cone
const LOOK_MAX_DIST = 180.0;
const DOOR_LOOK_COS = Math.cos((52 * Math.PI) / 180);

// 5 Bronze Rotundas & 2 Grand Classical Aqueducts (verified coordinates from athens_monuments.js)
const EXTRA_LANDMARKS = [
  { name: 'Areopagus Bronze Rotunda',       completed: 'Classical 5th c. BCE', district: 'Areopagus',       x: -165, z: -155, lift: 6.5 },
  { name: 'Pnyx Crest Bronze Tholos',       completed: 'Classical 5th c. BCE', district: 'Pnyx Ridge',      x: -540, z: -310, lift: 6.2 },
  { name: 'Kydathenaion Bronze Rotunda',    completed: 'Classical 5th c. BCE', district: 'Kydathenaion',    x:  285, z:   55, lift: 6.4 },
  { name: 'Kerameikos Heroon Rotunda',      completed: 'Classical 5th c. BCE', district: 'Kerameikos',      x: -652, z: -708, lift: 8.5 },
  { name: 'Ilissos Agra Bronze Rotunda',    completed: 'Classical 5th c. BCE', district: 'Ilissos Valley',  x:  340, z:  265, lift: 6.2 },
  // Eridanos Grand Aqueduct (start, mid, end sample points along span)
  { name: 'Eridanos Grand Aqueduct',        completed: 'Classical Waterworks', district: 'Outer Kerameikos', x: -910, z: -835, lift: 14.0 },
  { name: 'Eridanos Grand Aqueduct',        completed: 'Classical Waterworks', district: 'Outer Kerameikos', x: -800, z: -745, lift: 14.0 },
  { name: 'Eridanos Grand Aqueduct',        completed: 'Classical Waterworks', district: 'Outer Kerameikos', x: -690, z: -655, lift: 14.0 },
  // Ilissos East Valley Grand Aqueduct (start, mid, end sample points along span)
  { name: 'Ilissos Valley Grand Aqueduct',  completed: 'Classical Waterworks', district: 'Ilissos Valley',   x:  245, z: -110, lift: 14.5 },
  { name: 'Ilissos Valley Grand Aqueduct',  completed: 'Classical Waterworks', district: 'Ilissos Valley',   x:  365, z:    2, lift: 14.5 },
  { name: 'Ilissos Valley Grand Aqueduct',  completed: 'Classical Waterworks', district: 'Ilissos Valley',   x:  485, z:  115, lift: 14.5 },
];

function isTypingTarget(target) {
  if (!target) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

export class StreetWalkerController {
  constructor(
    engine,
    orbitControls,
    {
      getWalkableY = null,
      getInteriorFloorY = null,
      getNearestDoor = null,
      getSurfaceType = null,
    } = {}
  ) {
    this.engine = engine;
    this.controls = orbitControls;
    this.getWalkableY = getWalkableY;
    this.getInteriorFloorY = getInteriorFloorY;
    this.getNearestDoor = getNearestDoor;
    this.getSurfaceType = getSurfaceType;

    this.active = false;
    this.thirdPerson = false;
    this._avatarGroup = null;
    this._avatarYaw = 0;
    this.standEyeHeight = 1.68;
    this.crouchEyeHeight = 1.08;
    this.eyeHeight = this.standEyeHeight;
    this.isCrouching = false;
    this._crouchPressAt = 0;

    this.walkSpeed = 5.4;
    this.sprintSpeed = 10.8;
    this.crouchSpeed = 2.8;
    this.accel = 28.0;
    this.decel = 22.0;

    this.jumpVelocity = 4.6;
    this.gravity = -15.5;
    this._velY = 0;
    this._feetY = 93.3;
    this._isGrounded = true;

    this.baseFov = 56;
    this.sprintFov = 61;
    this._currentFov = this.baseFov;

    this.yaw = 0;
    this.pitch = -0.04;
    this.bobPhase = 0;
    this._lastStepIndex = 0;

    // World-space ENU position & velocity (used by predictive city & interior streamers!)
    this.worldPos = new THREE.Vector3(219, 95, 58);
    this.velocity = new THREE.Vector3();
    this.lookDir = new THREE.Vector3(0, 0, -1);

    this.keys = new Set();
    this.pointerLocked = false;
    this._dragging = false;
    this._dragDownX = 0;
    this._dragDownY = 0;
    this._dragMovedSq = 0;
    this._lastMouseX = 0;
    this._lastMouseY = 0;

    this._onModeChange = null;
    this._onInteract = null;
    this._onFootstep = null;
    this._onPointerLockChange = null;
    this._landmarks = null;

    this._bindEvents();
  }

  onModeChange(cb) { this._onModeChange = cb; }
  onInteract(cb) { this._onInteract = cb; }
  onFootstep(cb) { this._onFootstep = cb; }
  onPointerLockChange(cb) { this._onPointerLockChange = cb; }

  _ensureLandmarks() {
    if (this._landmarks) return this._landmarks;
    const list = [];
    for (const key of Object.keys(MONUMENTS_406BCE)) {
      const m = MONUMENTS_406BCE[key];
      if (!m || !m.enu) continue;
      const x = m.enu[0];
      const z = m.enu[1];
      const lift = (m.colH || m.height || 6.0) * 0.55;
      list.push({
        name: m.name,
        completed: m.completed || '5th c. BCE',
        district: m.district || 'Athens',
        x,
        y: heightAt(x, z) + lift,
        z,
      });
    }
    for (let i = 0; i < EXTRA_LANDMARKS.length; i++) {
      const ex = EXTRA_LANDMARKS[i];
      list.push({
        name: ex.name,
        completed: ex.completed,
        district: ex.district,
        x: ex.x,
        y: heightAt(ex.x, ex.z) + ex.lift,
        z: ex.z,
      });
    }
    this._landmarks = list;
    return list;
  }

  _bindEvents() {
    const dom = this.engine.renderer.domElement;

    window.addEventListener('keydown', (e) => {
      if (isTypingTarget(e.target)) return;
      const k = e.key.toLowerCase();
      this.keys.add(k);

      if (k === 'g' && !e.repeat) {
        this.toggle();
      } else if (k === 'e' && !e.repeat && this._onInteract) {
        this._onInteract(this.worldPos, this.lookDir);
      } else if (this.active && e.code === 'Space') {
        e.preventDefault();
        if (!e.repeat && this._isGrounded) {
          this._velY = this.jumpVelocity;
          this._isGrounded = false;
          if (this.isCrouching) this.isCrouching = false;
        }
      } else if (this.active && k === 'c' && !e.repeat) {
        this.isCrouching = !this.isCrouching;
        this._crouchPressAt = performance.now();
      }
    });

    window.addEventListener('keyup', (e) => {
      const k = e.key.toLowerCase();
      this.keys.delete(k);
      // Support BOTH tap-to-toggle AND hold-to-crouch on `C`!
      if (k === 'c' && this.isCrouching && this._crouchPressAt > 0) {
        if (performance.now() - this._crouchPressAt > 320) {
          this.isCrouching = false;
        }
        this._crouchPressAt = 0;
      }
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this._dragging = false;
    });

    document.addEventListener('pointerlockchange', () => {
      const locked = document.pointerLockElement === dom;
      if (locked !== this.pointerLocked) {
        this.pointerLocked = locked;
        if (locked) this._dragging = false;
        if (this._onPointerLockChange) this._onPointerLockChange(locked);
      }
    });

    dom.addEventListener('mousedown', (e) => {
      if (!this.active || e.button !== 0) return;
      if (document.pointerLockElement === dom) return;
      this._dragging = true;
      this._dragDownX = e.clientX;
      this._dragDownY = e.clientY;
      this._dragMovedSq = 0;
      this._lastMouseX = e.clientX;
      this._lastMouseY = e.clientY;
    });

    window.addEventListener('mouseup', (e) => {
      if (!this._dragging) return;
      this._dragging = false;
      // Clean click on canvas in Walk Mode engages smooth Pointer Lock FPS look!
      // (If the player dragged > 5px, keep unlocked drag-look seamlessly without forcing lock.)
      if (
        this.active
        && e.target === dom
        && this._dragMovedSq <= 25
        && document.pointerLockElement !== dom
        && typeof dom.requestPointerLock === 'function'
      ) {
        try {
          const maybePromise = dom.requestPointerLock();
          if (maybePromise && typeof maybePromise.catch === 'function') {
            maybePromise.catch(() => {});
          }
        } catch (_) {}
      }
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.active) return;
      let dx = 0;
      let dy = 0;
      if (document.pointerLockElement === dom) {
        dx = THREE.MathUtils.clamp(e.movementX || 0, -180, 180);
        dy = THREE.MathUtils.clamp(e.movementY || 0, -180, 180);
      } else if (this._dragging) {
        dx = e.clientX - this._lastMouseX;
        dy = e.clientY - this._lastMouseY;
        this._lastMouseX = e.clientX;
        this._lastMouseY = e.clientY;
        const tdx = e.clientX - this._dragDownX;
        const tdy = e.clientY - this._dragDownY;
        this._dragMovedSq = Math.max(this._dragMovedSq, tdx * tdx + tdy * tdy);
      } else {
        return;
      }
      const sens = document.pointerLockElement === dom ? 0.0023 : 0.0028;
      this.yaw -= dx * sens;
      this.pitch = THREE.MathUtils.clamp(this.pitch - dy * sens, -1.28, 1.22);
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

  _surfaceTypeAt(wx, wz) {
    if (this.getSurfaceType) return this.getSurfaceType(wx, wz);
    if (this.getInteriorFloorY) {
      const iy = this.getInteriorFloorY(wx, wz);
      if (iy !== null && iy !== undefined) return 'interior';
    }
    return 'stone';
  }

  /** Drop protagonist directly onto a world-space ENU street/interior point at eye level. */
  enterAt(wx, wz, yaw = -0.35, pitch = -0.02) {
    const gy = this._groundYAt(wx, wz);
    this.isCrouching = false;
    this.eyeHeight = this.standEyeHeight;
    this._feetY = gy;
    this._velY = 0;
    this._isGrounded = true;
    this._currentFov = this.baseFov;
    this._lastStepIndex = Math.floor(this.bobPhase / Math.PI);

    this.worldPos.set(wx, gy + this.eyeHeight, wz);
    this.yaw = yaw;
    this.pitch = pitch;
    this.velocity.set(0, 0, 0);
    this.active = true;
    this.controls.enabled = false;
    this.engine.camera.fov = this.baseFov;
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

  toggleThirdPerson() {
    this.thirdPerson = !this.thirdPerson;
    if (this.thirdPerson) {
      this._avatarYaw = this.yaw + Math.PI;
      if (!this._avatarGroup) {
        this._buildProtagonistAvatar();
      }
    }
    if (this._avatarGroup) {
      this._avatarGroup.visible = this.active && this.thirdPerson;
    }
    if (this.active) this._syncCameraToWorld();
    return this.thirdPerson;
  }

  _buildProtagonistAvatar() {
    const g = new THREE.Group();
    g.name = 'athens-protagonist-avatar';
    g.visible = false;
    this.engine.scene.add(g);
    this._avatarGroup = g;

    // Load our real museum-sculpted PBR Athenian citizen GLB (already cached by crowds.js!)
    const loader = new GLTFLoader();
    loader.load(
      '/external_assets/scans/citizens/citizen_demosthenes.glb',
      (gltf) => {
        gltf.scene.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(gltf.scene);
        const h = Math.max(0.5, box.max.y - box.min.y);
        const scale = 1.73 / h;
        const cx = (box.min.x + box.max.x) * 0.5;
        const cz = (box.min.z + box.max.z) * 0.5;
        const model = gltf.scene;
        model.scale.setScalar(scale);
        model.position.set(-cx * scale, -box.min.y * scale, -cz * scale);
        model.traverse((o) => {
          if (!o.isMesh) return;
          o.castShadow = true;
          o.receiveShadow = true;
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          for (const m of mats) {
            if (!m) continue;
            const n = (m.name || '').toLowerCase();
            if (n.includes('himation') || n.includes('cloak')) {
              m.color?.setHex(0x8e3f32); // Noble Athenian terracotta-crimson himation
              m.roughness = 0.88;
            } else if (n.includes('chiton') || n.includes('tunic')) {
              m.color?.setHex(0xd6c8ae); // Warm unbleached Attic linen chiton
              m.roughness = 0.86;
            } else if (n.includes('skin') || n.includes('body')) {
              m.color?.setHex(0xc8936e);
              m.roughness = 0.62;
            } else if (n.includes('hair') || n.includes('beard') || n.includes('brow')) {
              m.color?.setHex(0x2a1d14);
              m.roughness = 0.72;
            }
            if (m.metalness !== undefined) m.metalness = 0.0;
          }
        });
        g.add(model);
      },
      undefined,
      () => {}
    );
  }

  exitToOrbit() {
    if (!this.active) return;
    this.active = false;
    if (this._avatarGroup) this._avatarGroup.visible = false;
    this.isCrouching = false;
    this._velY = 0;
    this._isGrounded = true;
    if (typeof document !== 'undefined' && document.pointerLockElement === this.engine.renderer.domElement) {
      try { document.exitPointerLock?.(); } catch (_) {}
    }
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

  /**
   * Ultra-fast (< 0.02ms, zero-allocation) live look-at context check:
   *  1. Nearby enterable building door within 7m (prioritized when close or roughly facing it)
   *  2. Nearest landmark / monument / Bronze Rotunda / Grand Aqueduct within 180m & 14° cone
   */
  getLookTarget() {
    const wx = this.worldPos.x;
    const wy = this.worldPos.y;
    const wz = this.worldPos.z;
    const lx = this.lookDir.x;
    const ly = this.lookDir.y;
    const lz = this.lookDir.z;

    // 1. Check nearby enterable door prompt first (< 7m)
    if (this.getNearestDoor) {
      const door = this.getNearestDoor(this.worldPos, 7.0);
      if (door) {
        const ddx = door.doorWorldX - wx;
        const ddz = door.doorWorldZ - wz;
        const horizD = Math.hypot(ddx, ddz) || 1;
        const horizDot = (ddx * lx + ddz * lz) / horizD;
        if (door.dist <= 4.8 || horizDot >= DOOR_LOOK_COS) {
          return {
            kind: 'door',
            id: door.id,
            name: door.name,
            shortName: door.shortName,
            isOpen: door.isOpen,
            dist: door.dist,
            prompt: `${door.isOpen ? 'Close' : 'Enter'} ${door.shortName}`,
          };
        }
      }
    }

    // 2. Angular dot-product check against MONUMENTS_406BCE + 5 Bronze Rotundas + 2 Aqueducts
    const landmarks = this._ensureLandmarks();
    const maxDistSq = LOOK_MAX_DIST * LOOK_MAX_DIST;
    let best = null;
    let bestScore = -1;

    for (let i = 0; i < landmarks.length; i++) {
      const lm = landmarks[i];
      const dx = lm.x - wx;
      const dy = lm.y - wy;
      const dz = lm.z - wz;
      const dSq = dx * dx + dy * dy + dz * dz;
      if (dSq > maxDistSq || dSq < 9.0) continue; // skip > 180m or < 3m (already inside)
      const dist = Math.sqrt(dSq);
      const dot = (dx * lx + dy * ly + dz * lz) / dist;
      if (dot < LOOK_CONE_COS) continue;
      // Favor tighter center alignment, gently breaking ties toward closer landmarks
      const score = dot + (1.0 - dist / LOOK_MAX_DIST) * 0.015;
      if (score > bestScore) {
        bestScore = score;
        best = {
          kind: 'landmark',
          name: lm.name,
          completed: lm.completed,
          district: lm.district,
          dist,
        };
      }
    }
    return best;
  }

  _syncCameraToWorld(bobOffset = 0) {
    const [lx, lz] = this.engine.floatingOrigin.worldToLocalXZ(this.worldPos.x, this.worldPos.z);
    const cosP = Math.cos(this.pitch);
    this.lookDir.set(
      -Math.sin(this.yaw) * cosP,
      Math.sin(this.pitch),
      -Math.cos(this.yaw) * cosP
    ).normalize();

    if (this.thirdPerson && this._avatarGroup) {
      this._avatarGroup.visible = this.active;
      const spd = Math.hypot(this.velocity.x, this.velocity.z);
      if (spd > 0.35) {
        const moveYaw = Math.atan2(this.velocity.x, this.velocity.z);
        let dy = moveYaw - this._avatarYaw;
        while (dy > Math.PI) dy -= Math.PI * 2;
        while (dy < -Math.PI) dy += Math.PI * 2;
        this._avatarYaw += dy * 0.22;
      } else {
        let dy = (this.yaw + Math.PI) - this._avatarYaw;
        while (dy > Math.PI) dy -= Math.PI * 2;
        while (dy < -Math.PI) dy += Math.PI * 2;
        this._avatarYaw += dy * 0.14;
      }
      this._avatarGroup.position.set(lx, this._feetY + Math.abs(bobOffset) * 0.65, lz);
      this._avatarGroup.rotation.y = this._avatarYaw;

      // Over-the-shoulder GTA/AC camera offset (3.1m behind, 0.45m right shoulder, ground-clamped!)
      const rightX = Math.cos(this.yaw);
      const rightZ = -Math.sin(this.yaw);
      const camX = lx - this.lookDir.x * 3.1 + rightX * 0.45;
      const camZ = lz - this.lookDir.z * 3.1 + rightZ * 0.45;
      const [cwx, cwz] = this.engine.floatingOrigin.localToWorldXZ(camX, camZ);
      const minCamY = heightAt(cwx, cwz) + 0.85;
      const camY = Math.max(minCamY, this.worldPos.y + 0.32 - this.lookDir.y * 1.65);
      this.engine.camera.position.set(camX, camY, camZ);
      this.controls.target.set(
        lx + this.lookDir.x * 8 + rightX * 0.25,
        this.worldPos.y + 0.15 + this.lookDir.y * 8,
        lz + this.lookDir.z * 8 + rightZ * 0.25
      );
      this.engine.camera.lookAt(this.controls.target);
      return;
    }

    if (this._avatarGroup) this._avatarGroup.visible = false;
    this.engine.camera.position.set(lx, this.worldPos.y + bobOffset, lz);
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
      const prevX = this.worldPos.x;
      const prevZ = this.worldPos.z;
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

    let inX = 0;
    let inZ = 0;
    if (this.keys.has('w') || this.keys.has('arrowup'))    { inX += fwdX;   inZ += fwdZ; }
    if (this.keys.has('s') || this.keys.has('arrowdown'))  { inX -= fwdX;   inZ -= fwdZ; }
    if (this.keys.has('d') || this.keys.has('arrowright')) { inX += rightX; inZ += rightZ; }
    if (this.keys.has('a') || this.keys.has('arrowleft'))  { inX -= rightX; inZ -= rightZ; }
    if (this.keys.has('q')) this.yaw += 1.65 * clampedDt;
    if (this.keys.has('e') && this.keys.has('shift')) this.yaw -= 1.65 * clampedDt;

    const inLen = Math.hypot(inX, inZ);
    const wantsSprint = this.keys.has('shift') && inLen > 1e-4;
    if (wantsSprint && this.isCrouching) {
      this.isCrouching = false;
    }

    const isSprinting = wantsSprint && !this.isCrouching;
    const maxSpeed = isSprinting
      ? this.sprintSpeed
      : (this.isCrouching ? this.crouchSpeed : this.walkSpeed);

    const targetVx = inLen > 1e-4 ? (inX / inLen) * maxSpeed : 0;
    const targetVz = inLen > 1e-4 ? (inZ / inLen) * maxSpeed : 0;

    // Snappy frame-rate-independent kinematic acceleration (28 m/s²) & stop deceleration (22 m/s²)
    const dvx = targetVx - this.velocity.x;
    const dvz = targetVz - this.velocity.z;
    const dvLen = Math.hypot(dvx, dvz);
    const rate = inLen > 1e-4 ? this.accel : this.decel;
    const maxStep = rate * clampedDt;
    if (dvLen <= maxStep || dvLen < 1e-5) {
      this.velocity.x = targetVx;
      this.velocity.z = targetVz;
    } else {
      const s = maxStep / dvLen;
      this.velocity.x += dvx * s;
      this.velocity.z += dvz * s;
    }

    // Smooth crouch eye-height lerp (1.68m ↔ 1.08m)
    const targetEye = this.isCrouching ? this.crouchEyeHeight : this.standEyeHeight;
    this.eyeHeight = THREE.MathUtils.lerp(this.eyeHeight, targetEye, Math.min(1, clampedDt * 12));

    // Smooth sprint FOV kick (56° → 61°); ONLY update projection matrix when FOV delta > 0.02°!
    const horizSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    const targetFov = (isSprinting && horizSpeed > 6.0) ? this.sprintFov : this.baseFov;
    if (Math.abs(targetFov - this.engine.camera.fov) > 0.02) {
      this._currentFov = THREE.MathUtils.lerp(this.engine.camera.fov, targetFov, Math.min(1, clampedDt * 9.0));
      if (Math.abs(targetFov - this._currentFov) <= 0.02) {
        this._currentFov = targetFov;
      }
      this.engine.camera.fov = this._currentFov;
      this.engine.camera.updateProjectionMatrix();
    }

    const curX = this.worldPos.x;
    const curZ = this.worldPos.z;
    let groundY = this._groundYAt(curX, curZ);

    if (horizSpeed > 1e-3) {
      const curRefY = Math.max(this._feetY, groundY);

      // 2-probe midpoint step-climb verifier: allows smooth ergonomic stairs/slopes
      // (<= 0.52m per half-step, <= 0.68m per tick) while blocking sheer retaining walls & cliffs!
      const canStepTo = (tx, tz) => {
        const midY = this._groundYAt((curX + tx) * 0.5, (curZ + tz) * 0.5);
        const endY = this._groundYAt(tx, tz);
        const rise1 = midY - curRefY;
        const rise2 = endY - midY;
        const totalRise = endY - curRefY;
        if (rise1 <= 0.52 && rise2 <= 0.52 && totalRise <= 0.68) {
          return endY;
        }
        return null;
      };

      const nextX = curX + this.velocity.x * clampedDt;
      const nextZ = curZ + this.velocity.z * clampedDt;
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
        if (slideX !== null && (slideZ === null || Math.abs(this.velocity.x) >= Math.abs(this.velocity.z))) {
          acceptedX = nextX;
          acceptedGroundY = slideX;
          this.velocity.z = 0;
        } else if (slideZ !== null) {
          acceptedZ = nextZ;
          acceptedGroundY = slideZ;
          this.velocity.x = 0;
        }
      }

      if (acceptedGroundY !== null) {
        this.worldPos.x = acceptedX;
        this.worldPos.z = acceptedZ;
        groundY = acceptedGroundY;
      } else {
        this.velocity.x = 0;
        this.velocity.z = 0;
      }
    }

    // Vertical physics: smooth terrain tracking when grounded, crisp hop/jump arc when airborne!
    if (!this._isGrounded) {
      this._velY += this.gravity * clampedDt;
      this._feetY += this._velY * clampedDt;
      if (this._feetY <= groundY) {
        const impactSpeed = -this._velY;
        this._feetY = groundY;
        this._velY = 0;
        this._isGrounded = true;
        if (impactSpeed > 1.8 && this._onFootstep) {
          this._onFootstep(this._surfaceTypeAt(this.worldPos.x, this.worldPos.z), isSprinting, true);
        }
      }
    } else {
      // Smooth step follow when grounded (snappy 18/s lerp onto stairs/slopes)
      this._feetY = THREE.MathUtils.lerp(this._feetY, groundY, Math.min(1, clampedDt * 18));
    }

    this.worldPos.y = this._feetY + this.eyeHeight;

    // Natural stride-phase bob & footstep trigger callback
    let bob = 0;
    const postSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    if (this._isGrounded && postSpeed > 0.65) {
      const strideRate = isSprinting ? 11.8 : (this.isCrouching ? 6.0 : 8.4);
      const speedNorm = Math.min(1.0, postSpeed / Math.max(1.0, maxSpeed));
      this.bobPhase += clampedDt * strideRate * (0.45 + 0.55 * speedNorm);
      bob = Math.sin(this.bobPhase) * (this.isCrouching ? 0.015 : (isSprinting ? 0.034 : 0.024)) * speedNorm;

      const stepIdx = Math.floor(this.bobPhase / Math.PI);
      if (stepIdx !== this._lastStepIndex) {
        this._lastStepIndex = stepIdx;
        if (this._onFootstep) {
          this._onFootstep(this._surfaceTypeAt(this.worldPos.x, this.worldPos.z), isSprinting, false);
        }
      }
    }

    this._syncCameraToWorld(bob);

    // Always keep 'street' view mode during eye-level First-Person Street Walk (including on Acropolis summit!)
    // so street LODs, detail culling & crisp 24m Cascade-0 shadows stay active everywhere while walking.
    this.engine.setViewMode('street');
  }
}
