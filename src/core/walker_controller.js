import { sacred } from '../game/hero-ledges.js';
import { fantasy } from '../data/period.js';
// Best-in-Class Street-Level First/Third-Person Walker & Camera Controller for Classical Athens (406 BCE).
// Designed for seamless play across ALL 3 input modalities:
//   1. Keyboard-First (zero mouse required!):
//        WASD move/strafe · Arrow Keys smooth yaw+pitch look (with ramp acceleration) ·
//        Shift sprint · Alt stroll · C / Ctrl crouch (tap or hold) · Space jump (Coyote Time + Buffer) ·
//        E / F interact (doors) · V 1st/3rd person · - / = camera zoom · G Walk/Orbit
//   2. Keyboard + Mouse:
//        Short click -> crisp Pointer Lock FPS/TPS look (Esc/Map/Help auto-unlocks cleanly) ·
//        Hold & Drag (Left or Right click) -> smooth unlocked look ·
//        Mouse Wheel -> seamless zoom 1st-person <-> 3rd-person shoulder <-> wide camera
//   3. Full Gamepad / Controller (`navigator.getGamepads()`):
//        Left Stick 360° analog walk/jog/run · Right Stick exponential camera look + outer boost ·
//        A Jump · B Crouch · X Interact · Y Camera Toggle · L3/LB/RT Sprint · R3 Center Camera ·
//        Start/View Map · D-Pad Weather / Time / Walk-Orbit
//   4. Physics & Camera Feel:
//        Sub-stepped 2.5D solid capsule collision with silky tangential wall-sliding across all
//        5,285 houses, enterable walls & closed doors, monuments, city walls, trees & rolling ox-carts;
//        3rd-person shoulder spring-arm raycast with instant wall pull-in & smooth ease-out!
import * as THREE from 'three/webgpu';
import { heightAt } from '../world/athens_heightfield.js';
import { ATTIC_WALK_LIMITS } from '../geo/attic-coast.js';
import { MONUMENTS_406BCE } from '../data/monuments_406bce.js';
import { WalkingCamera, stepLength } from './walking-camera.js';
import {LOW,depthFor,roomOver} from '../game/headroom.js';

const LOOK_CONE_COS = Math.cos((14 * Math.PI) / 180);
const LOOK_MAX_DIST = 180.0;
const DOOR_LOOK_COS = Math.cos((55 * Math.PI) / 180);

const EXTRA_LANDMARKS = !fantasy ? [
  { name: 'Choral victory tripod', completed: 'Reconstruction', district: 'Street of Tripods', x: 220, z: 53.5, lift: 2.7 },
] : [
  { name: 'Lysikrates Choregic Shrine',     completed: '335–334 BCE · later period', district: 'Street of Tripods', x:  220.0, z:   53.5, lift: 3.4 },
  { name: 'Areopagus Bronze Rotunda',       completed: 'Imagined', district: 'Areopagus',         x: -165,   z: -155,   lift: 6.5 },
  { name: 'Pnyx Crest Bronze Tholos',       completed: 'Imagined', district: 'Pnyx Ridge',      x: -540, z: -310, lift: 6.2 },
  { name: 'Kydathenaion Bronze Rotunda',    completed: 'Imagined', district: 'Kydathenaion',    x:  285, z:   55, lift: 6.4 },
  { name: 'Kerameikos Heroon Rotunda',      completed: 'Imagined', district: 'Kerameikos',      x: -652, z: -708, lift: 8.5 },
  { name: 'Ilissos Agra Bronze Rotunda',    completed: 'Imagined', district: 'Ilissos Valley',  x:  340, z:  265, lift: 6.2 },
  { name: 'Eridanos Grand Aqueduct',        completed: 'Imagined', district: 'Outer Kerameikos', x: -910, z: -835, lift: 14.0 },
  { name: 'Eridanos Grand Aqueduct',        completed: 'Imagined', district: 'Outer Kerameikos', x: -800, z: -745, lift: 14.0 },
  { name: 'Eridanos Grand Aqueduct',        completed: 'Imagined', district: 'Outer Kerameikos', x: -690, z: -655, lift: 14.0 },
  { name: 'Ilissos Valley Grand Aqueduct',  completed: 'Imagined', district: 'Ilissos Valley',   x:  245, z: -110, lift: 14.5 },
  { name: 'Ilissos Valley Grand Aqueduct',  completed: 'Imagined', district: 'Ilissos Valley',   x:  365, z:    2, lift: 14.5 },
  { name: 'Ilissos Valley Grand Aqueduct',  completed: 'Imagined', district: 'Ilissos Valley',   x:  485, z:  115, lift: 14.5 },
];

function isTypingTarget(target) {
  if (!target) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

function dampAlpha(lambda, dt) {
  return 1.0 - Math.exp(-lambda * dt);
}

/** Round, with a little play at the rim too: an old stick no longer reaches it everywhere. */
function applyRadialDeadzone(x, y, dz = 0.14, exponent = 1.5) {
  const mag = Math.hypot(x, y);
  if (mag <= dz) return { x: 0, y: 0, mag: 0 };
  const clamped = Math.min(1.0, mag);
  const norm = Math.min(1, (clamped - dz) / (0.96 - dz));
  const curved = Math.pow(norm, exponent);
  return { x: (x / mag) * curved, y: (y / mag) * curved, mag: curved };
}

const onTop = (c, x, z) => {
  const dx = x - c.cx, dz = z - c.cz;
  if (c.kind === 'cyl') return dx * dx + dz * dz <= (c.radius + .06) ** 2;
  return Math.abs(dx * c.cosR - dz * c.sinR) <= c.halfW + .06 && Math.abs(dx * c.sinR + dz * c.cosR) <= c.halfD + .06;
};

/** m/s: so fast he is let out of a solid thing that he already stands in. */
const GLIDE = 2.4;

export class StreetWalkerController {
  constructor(
    engine,
    orbitControls,
    {
      getWalkableY = null,
      seaLevel = -Infinity,
      getInteriorFloorY = null,
      getNearestDoor = null,
      getSurfaceType = null,
      collisionWorld = null,
      isModalOpen = null,
      showAvatar = true,
      reducedMotion = null,
    } = {}
  ) {
    this.engine = engine;
    this.controls = orbitControls;
    this.getWalkableY = getWalkableY;
    this.seaLevel = seaLevel;
    this.getInteriorFloorY = getInteriorFloorY;
    this.getNearestDoor = getNearestDoor;
    this.getSurfaceType = getSurfaceType;
    this.collisionWorld = collisionWorld;
    this.isModalOpen = isModalOpen;
    this.showAvatar = showAvatar;
    this._motionPreference = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
    this.reducedMotion = reducedMotion ?? (new URLSearchParams(globalThis.location?.search).get('motion') === 'off' ? true : null);

    this.active = false;
    this.thirdPerson = false;
    this._avatarYaw = 0;
    this.hero = null;        // src/game/hero.js: the body, its movement and the follow camera
    this.treads = null;      // low blocks that are ground: [{cx,cz,cosR,sinR,halfW,halfD,maxY}]
    this.perch = null;       // the wall or box he stands on, from the collision world
    this._wantsThird = false; // 'now': the visitor asked. 'cut': at the next door, journey or closed menu
    this.viewChoice = 'third'; // what an ordinary visit begins with, see src/game/hero-controls.js
    this.onViewChoice = null;
    this.guided = false;       // a guided walk is seen through the visitor's own eyes
    this._given = false;       // the visitor has been given control
    this.pads = { run: 4, jump: 0, crouch: 1, act: 2, view: 11, shoulder: 5, behind: 3 };
    this.runToggles = false;
    this._running = false;
    this._shoulderSide = 1; // +1 right shoulder, -1 left shoulder

    // 3rd-person spring-arm zoom & collision pullback state
    this._desiredArmDist = 3.2;
    this._currentArmDist = 0.0;
    this._armMin = 1.85;
    this._armMax = 5.2;
    this._lastArmFraction = 1.0;

    // Eye heights & smooth landing settle
    this.standEyeHeight = 1.68;
    this.crouchEyeHeight = 1.08;
    this.eyeHeight = this.standEyeHeight;
    this.isCrouching = false;
    this._crouchPressAt = 0;
    this._landDip = 0;

    // Grounded, realistic locomotion speeds & crisp physics
    this.strollSpeed = 1.32;
    this.walkSpeed = 3.45;
    this.sprintSpeed = 6.8;
    this.crouchSpeed = 1.55;
    this.accel = 18.0;
    this.decel = 22.0;
    this.airAccel = 11.0;
    this.playerRadius = 0.42;
    this.playerHeight = 1.72;
    this.duck = 0; // 0 to 1: how far he goes down under what hangs over his way (game/headroom.js)

    // Jump feel: Coyote Time (0.13s) + Jump Input Buffer (0.13s)
    this.jumpVelocity = 4.9;
    this.gravity = -16.0;
    this._velY = 0;
    this._feetY = 93.3;
    this._isGrounded = true;
    this._coyoteTimer = 0;
    this._jumpBufferTimer = this._actBufferTimer = 0;
    this._own = new Set(); // Shift and Alt pressed on the keyboard itself
    this._padYawVel = this._padPitchVel = this._padRim = this._recenterV = this._recenterP = 0;

    this.baseFov = 56;
    this.sprintFov = 58.5;
    this._currentFov = this.baseFov;

    // Camera orientation + keyboard smooth look ramp + Invert-Y preference
    this.yaw = 0;
    this.pitch = -0.04;
    this.invertY = false;
    this.lookScale = 1;
    this.headMotion = 1;
    this.axes = [0, 0];
    this.touchMove = null; // {x, y, mag, run} from a thumb, set by src/ui/touch.js
    this.autoWalk = null;  // {x, z, pace} in city axes, set by a guided walk
    this._recenterTargetYaw = null;
    this._keyLookYawVel = 0;
    this._keyLookPitchVel = 0;
    this._keyLookHoldTime = 0;
    this._padMapNavCooldown = 0;
    this.bobPhase = 0;
    this._lastStepIndex = 0;

    // World-space ENU position, velocity & look direction
    this.worldPos = new THREE.Vector3(218.5, 96.5, 62.5);
    this.velocity = new THREE.Vector3();
    this._head = new WalkingCamera(this);
    this.lookDir = new THREE.Vector3(0, 0, -1);
    this.lastCollision = { hitCount: 0, hitTag: null, normalX: 0, normalZ: 0 };

    // Unified input tracking (`this.keys` kept compatible with external harness `walker.keys.add('w')`)
    this.keys = new Set();
    this._codes = new Set();
    this._typed = new Map();
    this.activeInputDevice = 'keyboard'; // 'keyboard' | 'mouse' | 'gamepad' | 'touch'
    this.gamepadConnected = false;
    this.gamepadName = '';
    this._prevPadButtons = new Array(18).fill(false);
    this._virtualGamepad = null; // Optional synthetic gamepad state for automated playtesting!

    this.pointerLocked = false;
    this._dragging = false;
    this._dragButton = -1;
    this._dragDownX = 0;
    this._dragDownY = 0;
    this._dragMovedSq = 0;
    this._lastMouseX = 0;
    this._lastMouseY = 0;

    // Callbacks wired by athens_main.js
    this._onModeChange = null;
    this._onInteract = null;
    this._onFootstep = null;
    this._onPointerLockChange = null;
    this._onCameraModeChange = null;
    this._onInputDeviceChange = null;
    this._onGamepadAction = null;
    this._landmarks = null;

    this._bindEvents();
  }

  onModeChange(cb) { this._onModeChange = cb; }
  onInteract(cb) { this._onInteract = cb; }
  /** E, X or the button on glass: first what Lykos himself can do, then talk and doors. */
  interact() { this._actBufferTimer = this._act() ? 0 : 0.12; }
  /** False if there was nothing to do. Then the press is remembered for a moment: he may be half a step short. */
  _act() { return this.hero?.act() || this._onInteract?.(this.worldPos, this.lookDir) !== false; }
  onFootstep(cb) { this._onFootstep = cb; }
  onPointerLockChange(cb) { this._onPointerLockChange = cb; }
  onCameraModeChange(cb) { this._onCameraModeChange = cb; }
  onInputDeviceChange(cb) { this._onInputDeviceChange = cb; }
  onGamepadAction(cb) { this._onGamepadAction = cb; }

  // A null override follows changes to the system setting while playing.
  get reducedMotion() { return this._reduceMotion ?? this._motionPreference?.matches ?? false; }
  set reducedMotion(value) { this._reduceMotion = value; }

  toggleInvertY() {
    this.invertY = !this.invertY;
    return this.invertY;
  }

  /** Smoothly recenter camera behind protagonist (3rd-person) or level pitch to horizon (1st-person). */
  recenterCamera() {
    if (this.thirdPerson) {
      this._recenterTargetYaw = (this.hero?.leads ? this.hero.yaw : this._avatarYaw) - Math.PI;
      this._recenterW = 9;
    }
    this._recenterV = this._recenterP = 0;
    if (!this.thirdPerson) this.pitch = -0.03;
  }

  setCollisionWorld(cw) {
    this.collisionWorld = cw;
  }

  /** Set or clear a synthetic gamepad object for automated controls verification. */
  setVirtualGamepad(pad) {
    this._virtualGamepad = pad || null;
    if (pad) {
      this.gamepadConnected = true;
      this.gamepadName = pad.id || 'Virtual Gamepad';
      this._setInputDevice('gamepad');
    }
  }

  _setInputDevice(dev) {
    if (this.activeInputDevice !== dev) {
      this.activeInputDevice = dev;
      if (this._onInputDeviceChange) this._onInputDeviceChange(dev, this.gamepadName);
    }
  }

  suspendInput() {
    this.keys.clear();
    this._codes.clear();
    this._dragging = false;
    this._jumpBufferTimer = this._actBufferTimer = 0;
    this.velocity.set(0, 0, 0);
    this._resetCameraMotion();
    this.releasePointerLock();
  }

  _resetCameraMotion() {
    this._keyLookYawVel = this._keyLookPitchVel = this._keyLookHoldTime = 0;
    this._padYawVel = this._padPitchVel = this._padRim = 0;
    this._recenterTargetYaw = null;
    this._landDip = 0;
    this._head.reset(this);
  }

  releasePointerLock() {
    const dom = this.engine?.renderer?.domElement;
    if (typeof document !== 'undefined' && dom && document.pointerLockElement === dom) {
      try { document.exitPointerLock?.(); } catch (_) {}
    }
    this._dragging = false;
  }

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
        record: 'monument-' + key,
        x, y: heightAt(x, z) + lift, z,
      });
    }
    for (let i = 0; i < EXTRA_LANDMARKS.length; i++) {
      const ex = EXTRA_LANDMARKS[i];
      list.push({
        name: ex.name,
        completed: ex.completed,
        district: ex.district,
        x: ex.x, y: heightAt(ex.x, ex.z) + ex.lift, z: ex.z,
      });
    }
    this._landmarks = list;
    return list;
  }

  /** Nothing stays pressed when the window, or the hand, is elsewhere. */
  _dropKeys() {
    this.keys.clear();
    this._codes.clear();
    this._typed.clear();
    this._dragging = this._running = false;
    this.touchMove = null;
  }

  /**
   * Shift or Alt let go while another program had the keyboard (a screenshot,
   * the change of language): every later event of the hand tells the truth.
   * A key the visitor has put on another place comes as a made event and is left alone.
   */
  _modifiers(e) {
    if (!e.isTrusted) return;
    for (const [name, down] of [['Shift', e.shiftKey], ['Alt', e.altKey]]) {
      if (down !== false || !this._own.has(name)) continue;
      this._own.delete(name);
      this._codes.delete(name + 'Left'); this._codes.delete(name + 'Right'); this.keys.delete(name.toLowerCase());
    }
  }

  /** Raw movement of the mouse, without the system's own acceleration, where the browser can. */
  _lockPointer(dom) {
    const plain = () => { try { dom.requestPointerLock()?.catch?.(() => {}); } catch (_) {} };
    try {
      const asked = dom.requestPointerLock({ unadjustedMovement: true });
      if (asked?.catch) asked.catch((e) => { if (e?.name === 'NotSupportedError') plain(); });
    } catch (_) { plain(); }
  }

  _hasMoveKey(code, lowerKey) {
    return this._codes.has(code) || this.keys.has(lowerKey);
  }

  _bindEvents() {
    const dom = this.engine.renderer.domElement;

    window.addEventListener('keydown', (e) => {
      if (isTypingTarget(e.target)) return;
      // Never hijack browser shortcuts (Cmd+R, Ctrl+R, Cmd+W, Cmd+M, etc.)!
      if (e.metaKey || (e.ctrlKey && e.code !== 'ControlLeft')) return;
      const modalOpen = this.isModalOpen ? this.isModalOpen() : false;
      const k = e.key.toLowerCase();
      const code = e.code;

      // Prevent browser scrolling on navigation keys while exploring (Walk OR Orbit mode!)
      if (
        !modalOpen
        && (code === 'Space' || code === 'ArrowUp' || code === 'ArrowDown' || code === 'ArrowLeft' || code === 'ArrowRight')
      ) {
        e.preventDefault();
      }

      this._modifiers(e);
      if (modalOpen) return;
      if (e.isTrusted && (k === 'shift' || k === 'alt')) this._own.add(e.key);
      this.keys.add(k);
      this._codes.add(code);
      // With Alt or Shift down the same key may come up under another name.
      this._typed.set(code, k);
      if (code.startsWith('Shift') && !e.repeat) {
        if (this.runToggles) this._running = !this._running;
        this._dash = performance.now() - (this._shiftAt ?? -1e4) < 340;
        this._shiftAt = performance.now();
      }
      if (code.startsWith('Alt') && !e.repeat) this._altAt = performance.now();
      if (
        code === 'KeyW' || code === 'KeyA' || code === 'KeyS' || code === 'KeyD'
        || code.startsWith('Arrow')
      ) {
        this._setInputDevice('keyboard');
      }

      if (code === 'KeyG' && !e.repeat) {
        this.toggle();
      } else if (this.active && (code === 'KeyE' || code === 'KeyF') && !e.repeat) {
        this.interact();
      } else if (this.active && code === 'Space' && !e.repeat) {
        this._jumpBufferTimer = 0.13;
      } else if (this.active && (code === 'KeyC' || code === 'ControlLeft') && !e.repeat) {
        this.isCrouching = !this.isCrouching;
        this._crouchPressAt = performance.now();
      } else if (this.active && code === 'KeyQ' && !e.repeat) {
        if (!this.thirdPerson) this.hero?.inspect?.();
        else this._shoulderSide = -this._shoulderSide;
      } else if (this.active && (code === 'Minus' || code === 'Equal')) {
        this._adjustCameraZoom(code === 'Minus' ? 0.55 : -0.55);
      }
    });

    window.addEventListener('keyup', (e) => {
      const k = e.key.toLowerCase();
      const code = e.code;
      this.keys.delete(k);
      this.keys.delete(this._typed.get(code));
      this._typed.delete(code);
      this._codes.delete(code);
      // While Cmd is down macOS does not tell when other keys come up.
      if (code.startsWith('Meta')) this._dropKeys();
      if ((code === 'KeyC' || code === 'ControlLeft') && this.isCrouching && this._crouchPressAt > 0) {
        if (performance.now() - this._crouchPressAt > 300) {
          this.isCrouching = false;
        }
        this._crouchPressAt = 0;
      }
    });

    window.addEventListener('blur', () => this._dropKeys());
    document.addEventListener?.('visibilitychange', () => { if (document.hidden) this._dropKeys(); });

    document.addEventListener('pointerlockchange', () => {
      const locked = document.pointerLockElement === dom;
      if (locked !== this.pointerLocked) {
        this.pointerLocked = locked;
        if (locked) {
          this._dragging = false;
          this._setInputDevice('mouse');
        }
        if (this._onPointerLockChange) this._onPointerLockChange(locked);
      }
    });

    // Disable right-click context menu on canvas in Walk Mode so right-drag look feels seamless
    dom.addEventListener('contextmenu', (e) => {
      if (this.active) e.preventDefault();
    });

    dom.addEventListener('mousedown', (e) => {
      if (!this.active) return;
      if (this.isModalOpen && this.isModalOpen()) return;
      if (e.button !== 0 && e.button !== 2) return;
      if (document.pointerLockElement === dom) return;
      this._dragging = true;
      this._dragButton = e.button;
      this._dragDownX = e.clientX;
      this._dragDownY = e.clientY;
      this._dragMovedSq = 0;
      this._lastMouseX = e.clientX;
      this._lastMouseY = e.clientY;
      this._setInputDevice('mouse');
    });

    window.addEventListener('mouseup', (e) => {
      if (!this._dragging) return;
      const btn = this._dragButton;
      this._dragging = false;
      this._dragButton = -1;
      // Short left-click directly on canvas engages crisp Pointer Lock FPS/TPS look;
      // dragging (> 5px) or right-dragging stays unlocked without trapping cursor!
      if (
        this.active
        && !(this.isModalOpen && this.isModalOpen())
        && btn === 0
        && e.target === dom
        && this._dragMovedSq <= 25
        && document.pointerLockElement !== dom
        && typeof dom.requestPointerLock === 'function'
      ) {
        this._lockPointer(dom);
      }
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.active) return;
      this._modifiers(e);
      if (this.isModalOpen && this.isModalOpen()) return;
      let dx = 0;
      let dy = 0;
      if (document.pointerLockElement === dom) {
        // Browsers now and then report a leap that no hand made. What a hand can do grows with the time since the last report.
        const since = Math.min(120, Math.max(0, (e.timeStamp ?? 0) - (this._mouseAt ?? 0)));
        const most = Math.max(180, 60 + 12 * since);
        dx = THREE.MathUtils.clamp(e.movementX || 0, -most, most);
        dy = THREE.MathUtils.clamp(e.movementY || 0, -most, most);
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
      this._mouseAt = e.timeStamp;
      this._setInputDevice('mouse');
      this._recenterTargetYaw = null;
      const sens = (document.pointerLockElement === dom ? 0.0022 : 0.0027) * this.lookScale;
      const ySign = this.invertY ? -1 : 1;
      this.yaw -= dx * sens;
      this.pitch = THREE.MathUtils.clamp(this.pitch - dy * sens * ySign, -1.25, 1.18);
    });

    // Smooth trackpad & stepped mouse-wheel zoom (`deltaMode`-normalized!) between 1st <-> 3rd person!
    dom.addEventListener('wheel', (e) => {
      if (!this.active) return;
      if (this.isModalOpen && this.isModalOpen()) return;
      e.preventDefault();
      this._setInputDevice('mouse');
      const rawPx = e.deltaMode === 1 ? e.deltaY * 32 : (e.deltaMode === 2 ? e.deltaY * 400 : e.deltaY);
      const delta = THREE.MathUtils.clamp(rawPx * 0.0048, -0.55, 0.55);
      if (Math.abs(delta) > 0.005) this._adjustCameraZoom(delta);
    }, { passive: false });

    // Gamepad hot-plug detection
    window.addEventListener('gamepadconnected', (e) => {
      this.gamepadConnected = true;
      this.gamepadName = e.gamepad?.id || 'Controller';
      this._setInputDevice('gamepad');
    });
    window.addEventListener('gamepaddisconnected', () => {
      const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
      const any = Array.from(pads || []).find(Boolean);
      this.gamepadConnected = Boolean(any);
      this.gamepadName = any?.id || '';
      if (!this.gamepadConnected) this._setInputDevice('keyboard');
    });
  }

  _adjustCameraZoom(deltaM) {
    if (!this.thirdPerson) {
      if (deltaM > 0.02) {
        this._desiredArmDist = Math.max(this._armMin + 0.35, 2.35);
        this.setThirdPerson(true, { fromWheel: true });
      }
      return;
    }
    // In a small room the view is in his eyes already: out of them shows him, further in is nowhere.
    if (this.hero?.leads && this.hero.camera?.inEyes) { if (deltaM > 0.02) this.hero.other(); return; }
    const next = this._desiredArmDist + deltaM;
    if (next < this._armMin - 0.30) {
      this.setThirdPerson(false, { fromWheel: true });
    } else {
      this._desiredArmDist = THREE.MathUtils.clamp(next, this._armMin, this._armMax);
    }
  }

  /**
   * Out of what is solid. A man who walks into a wall is pushed back by no more than the step he made; but beside a stair's
   * cheek the wall becomes solid only when his feet come below its top, and he stands in it already: that used to throw him half
   * a metre aside from one picture to the next. Beyond his own step he is moved at GLIDE and is out in a few pictures.
   */
  _clearOf(x, z, tall, velocity, step, dt) {
    const solidRadius = this.hero?.squeeze && !this.hero.horse?.ridden ? Math.max(.42, this.playerRadius) : this.playerRadius;
    const res = this.collisionWorld.resolveCapsule(x, z, this._feetY, this.playerRadius, tall, velocity, solidRadius);
    if (res.hitCount) {
      const dx = res.x - x, dz = res.z - z, push = Math.hypot(dx, dz), most = 1.5 * step + GLIDE * dt;
      if (push > most) { res.x = x + dx * most / push; res.z = z + dz * most / push; }
    }
    return res;
  }

  // A bench may stand less than one body-width from a wall. The wall
  // clears the eye while he is on the bench, but once he steps down
  // the two colliders can push him into one another indefinitely.
  _roomBelow(c, x, z, ground, tall) {
    if (!this.collisionWorld || c.maxY-ground < .24 || onTop(c,x,z)) return true;
    const dx=x-c.cx, dz=z-c.cz;
    let nx,nz;
    if (c.kind==='cyl') {
      const length=Math.hypot(dx,dz);
      nx=dx/length; nz=dz/length;
    } else {
      const u=dx*c.cosR-dz*c.sinR, v=dx*c.sinR+dz*c.cosR;
      const du=u-THREE.MathUtils.clamp(u,-c.halfW,c.halfW);
      const dv=v-THREE.MathUtils.clamp(v,-c.halfD,c.halfD);
      const length=Math.hypot(du,dv);
      nx=(du*c.cosR+dv*c.sinR)/length;
      nz=(dv*c.cosR-du*c.sinR)/length;
    }
    const r=Math.max(.42,this.playerRadius);
    const px=x+nx*(r-.06), pz=z+nz*(r-.06);
    const floor=this._groundYAt(px,pz);
    if (floor>=c.maxY-.24) return true;
    const landing=this.collisionWorld.resolveCapsule(px,pz,floor+.025,r,tall,null);
    // A pair of opposite contacts can sum to zero displacement.
    return !landing.hitCount || (landing.hitCount<5 && (landing.x-px)*nx+(landing.z-pz)*nz>-.035);
  }

  _groundYAt(wx, wz) {
    // The way under a bridge is not the way over it: say where the feet are.
    let y = this.getWalkableY ? this.getWalkableY(wx, wz, this._feetY) : heightAt(wx, wz);
    if (this.getInteriorFloorY) {
      const iy = this.getInteriorFloorY(wx, wz);
      if (iy !== null && iy !== undefined) {
        y = Math.max(y, iy);
      }
    }
    if (this.perch && this.perch.maxY > y && onTop(this.perch, wx, wz)) y = this.perch.maxY;
    // Low blocks one steps up on, while a scene wants them (life/court/stone.js).
    if (this.treads) for (const t of this.treads) if (t.maxY > y && t.maxY < y + .5 && onTop(t, wx, wz)) y = t.maxY;
    // The sea extends into the southwest corner of the playable map.
    // Transfer support from the bottom to buoyancy at shoulder depth.
    return Math.max(y, this.seaLevel - 1.31);
  }

  _surfaceTypeAt(wx, wz) {
    if (this._feetY < this.seaLevel - .025) return 'water';
    if (this.getSurfaceType) return this.getSurfaceType(wx, wz);
    if (this.getInteriorFloorY) {
      const iy = this.getInteriorFloorY(wx, wz);
      if (iy !== null && iy !== undefined) return 'interior';
    }
    return 'stone';
  }

  /** Drop protagonist cleanly onto an unobstructed ENU street/interior point at eye level. */
  /** free: he is set down by a story or a map, not by hand, and then never with his face to a wall. */
  enterAt(wx, wz, yaw = -0.35, pitch = -0.02, free = false) {
    this.perch = null;
    let sx = wx;
    let sz = wz;
    this._feetY = Infinity; // arriving from nowhere, so on the highest floor
    let gy = this._groundYAt(sx, sz);
    // Guarantee spawn point NEVER starts clipped inside a building wall or monument plinth!
    if (this.collisionWorld) {
      const resolved = this.collisionWorld.resolveCapsule(sx, sz, gy, this.playerRadius, this.playerHeight, null);
      sx = resolved.x;
      sz = resolved.z;
      gy = this._groundYAt(sx, sz);
      // The city may have been built on since that place was chosen.
      if (free) yaw = this.hero?.clearView?.(sx, gy, sz, yaw) ?? yaw;
    }

    this.isCrouching = false;
    this.eyeHeight = this.standEyeHeight;
    this._feetY = gy;
    this._velY = 0;
    this._landDip = 0;
    this._isGrounded = true;
    this._coyoteTimer = 0.13;
    this._jumpBufferTimer = this._actBufferTimer = 0;
    this._currentFov = this.baseFov;
    this.bobPhase = this._lastStepIndex = 0;

    this.worldPos.set(sx, gy + this.eyeHeight, sz);
    this.yaw = this._seenYaw = yaw;
    this.pitch = this._seenPitch = pitch;
    this._avatarYaw = yaw + Math.PI;
    this._currentArmDist = this.thirdPerson ? this._desiredArmDist : 0;
    this.velocity.set(0, 0, 0);
    this._resetCameraMotion();
    this.active = true;
    this._atCut();
    this.hero?.appear();
    this.controls.enabled = false;
    this.engine.camera.fov = this.baseFov;
    this.engine.camera.updateProjectionMatrix();
    this._syncCameraToWorld(0, 0.016);
    this.engine.setViewMode('street');
    if (this._onModeChange) this._onModeChange(true);
  }

  /** Enter Walk Mode directly below the current camera position (or cleanly on Street of Tripods if aerial). */
  enterFromCurrentCamera() {
    const [wx, wz] = this.engine.floatingOrigin.localToWorldXZ(
      this.engine.camera.position.x,
      this.engine.camera.position.z
    );
    const curAlt = this.engine.camera.position.y - heightAt(wx, wz);
    if (curAlt > 120) {
      this.enterAt(218.5, 62.5, -0.48, 0.005);
      return;
    }
    const dir = new THREE.Vector3();
    this.engine.camera.getWorldDirection(dir);
    const yaw = Math.atan2(-dir.x, -dir.z);
    const pitch = THREE.MathUtils.clamp(Math.asin(THREE.MathUtils.clamp(dir.y, -0.95, 0.95)), -0.9, 0.8);
    this.enterAt(wx, wz, yaw, pitch);
  }

  setThirdPerson(on, { fromWheel = false, asked = false } = {}) {
    const next = Boolean(on);
    // On horseback the view stays behind him.
    if (!next && !this.guided && this.active && this.hero?.kind === 'horse') return true;
    if (fromWheel) this.onViewChoice?.(next ? 'third' : 'first');
    // His body is still loading: change over when he can be seen.
    if (this.showAvatar && next && !this.hero?.motion) {
      this._wantsThird = asked || fromWheel ? 'now' : 'cut';
      this.callHero?.();
      return this.thirdPerson;
    }
    this._wantsThird = false;
    if (this.thirdPerson === next) return this.thirdPerson;
    const continuing = this.hero?.embodied;
    this.thirdPerson = next;
    if (this.thirdPerson) {
      this._avatarYaw = this.yaw + Math.PI;
      if (!fromWheel) this._desiredArmDist = 3.2;
      if (continuing) this.hero.camera.reset(false);
      else this.hero?.appear(!asked && !fromWheel);
      if (asked && this.hero?.camera) this.hero.camera.refuse = true; // he wants to see him, in a small room too
      if (this._currentArmDist < 0.5) this._currentArmDist = Math.min(this._desiredArmDist, 2.2);
    } else {
      this._currentArmDist = 0;
    }
    if (!this.thirdPerson) {
      if (!this.hero?.embodied) this.hero?.hide();
      this._currentFov = this.baseFov + .01;
    }
    if (this.active) {
      this._head.reset(this);
      this._syncCameraToWorld(0, 0.016);
    }
    if (this._onCameraModeChange) this._onCameraModeChange(this.thirdPerson);
    return this.thirdPerson;
  }

  toggleThirdPerson() {
    if (this.thirdPerson && this.hero?.other?.()) return true;
    const next = this._wantsThird === 'now' ? false : !this.thirdPerson;
    this.onViewChoice?.(next ? 'third' : 'first');
    return this.setThirdPerson(next, { asked: true });
  }

  /** An ordinary visit is handed over: behind Lykos, unless the visitor chose his eyes. */
  startView() {
    this.guided = false;
    this._given = true;
    return this.setThirdPerson(this.viewChoice !== 'first');
  }

  /** His body is ready. In the middle of a walk he waits for a cut; behind the dark (`unseen`) nobody sees one. */
  heroArrived() {
    if (this._wantsThird === 'now' || (this._wantsThird && (!this._given || this.unseen?.()))) this.setThirdPerson(true);
  }

  _atCut() {
    if (this._wantsThird && !this.guided && this.hero?.motion) this.setThirdPerson(true);
  }

  exitToOrbit() {
    if (!this.active) return;
    this.active = false;
    this.hero?.hide();
    this.perch = null;
    this.isCrouching = false;
    this._velY = 0;
    this._isGrounded = true;
    this.releasePointerLock();
    this.controls.enabled = true;
    // Smooth handoff: keep exact camera position & place Orbit target 18m along lookDir
    const fwd = this.lookDir.clone().multiplyScalar(18);
    this.controls.target.copy(this.engine.camera.position).add(fwd);
    this.controls.update();
    this.engine.setViewMode('lookout');
    this._streetNear = null;
    if (this._onModeChange) this._onModeChange(false);
  }

  toggle() {
    if (this.active) this.exitToOrbit();
    else this.enterFromCurrentCamera();
  }

  /**
   * The right stick. Small movements turn slowly and exactly; held at the rim
   * the turn gathers speed after a fifth of a second, to look round quickly.
   * It begins and ends within a few hundredths of a second, never at a stroke.
   */
  _padLook(rs, ySign, dt) {
    if (rs.mag > 0.001) this._recenterTargetYaw = null;
    this._padRim = rs.mag > 0.86 ? Math.min(0.75, this._padRim + dt) : Math.max(0, this._padRim - 4 * dt);
    const u = THREE.MathUtils.smoothstep(this._padRim, 0.18, 0.7), fast = 2.6 * (1 + 0.55 * u) * this.lookScale;
    const go = (v, to) => {
      const k = Math.abs(to) > Math.abs(v) ? 34 : 48, rest = Math.exp(-k * dt), next = to + (v - to) * rest;
      return [next, to * dt + (v - to) * (1 - rest) / k];
    };
    const [vy, turn] = go(this._padYawVel, -rs.x * fast), [vp, nod] = go(this._padPitchVel, -rs.y * 1.75 * ySign * this.lookScale);
    this._padYawVel = Math.abs(vy) < 1e-4 && !rs.mag ? 0 : vy; this._padPitchVel = Math.abs(vp) < 1e-4 && !rs.mag ? 0 : vp;
    if (turn) this.yaw += turn;
    if (nod) this.pitch = THREE.MathUtils.clamp(this.pitch + nod, -1.25, 1.18);
  }

  /** Poll active physical or virtual Gamepad with radial deadzones & edge-triggered button actions. */
  _pollGamepad(dt) {
    let pad = this._virtualGamepad;
    if (!pad && typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function') {
      const pads = navigator.getGamepads();
      if (pads) {
        for (let i = 0; i < pads.length; i++) {
          if (pads[i] && pads[i].connected) { pad = pads[i]; break; }
        }
      }
    }
    if (!pad) return null;

    if (!this.gamepadConnected) {
      this.gamepadConnected = true;
      this.gamepadName = pad.id || 'Controller';
    }

    const axes = pad.axes || [];
    const btns = pad.buttons || [];
    const pressed = (idx) => {
      const b = btns[idx];
      return b ? (typeof b === 'object' ? (b.pressed || b.value > 0.5) : Boolean(b)) : false;
    };
    const value = (idx) => {
      const b = btns[idx];
      return b ? (typeof b === 'object' ? (b.value ?? (b.pressed ? 1 : 0)) : (b ? 1 : 0)) : 0;
    };

    const ls = applyRadialDeadzone(axes[0] || 0, axes[1] || 0, 0.14, 1.45);
    const rs = applyRadialDeadzone(axes[2] || 0, axes[3] || 0, 0.14, 1.85);

    const anyStick = ls.mag > 0.01 || rs.mag > 0.01;
    let anyBtn = false;
    const justPressed = (idx) => {
      const cur = pressed(idx);
      const prev = Boolean(this._prevPadButtons[idx]);
      if (cur) anyBtn = true;
      return cur && !prev;
    };

    const modalOpen = this.isModalOpen ? this.isModalOpen() : false;

    // Global gamepad actions (Map, Modal Navigation, Walk/Orbit, Weather, Time)
    if (justPressed(9)) {
      if (this._onGamepadAction) this._onGamepadAction('map');
    } else if (justPressed(8)) {
      if (this._onGamepadAction) this._onGamepadAction('menu');
    }
    if (modalOpen) {
      if (justPressed(1)) {
        if (this._onGamepadAction) this._onGamepadAction('close_modal');
      } else if (justPressed(0)) {
        if (this._onGamepadAction) this._onGamepadAction('map_confirm');
      }
      this._padMapNavCooldown = Math.max(0, this._padMapNavCooldown - dt);
      const navAxis = Math.abs(ls.x) >= Math.abs(ls.y) ? ls.x : ls.y;
      const navStep = justPressed(15) || justPressed(13) ? 1
        : (justPressed(14) || justPressed(12) ? -1
        : (this._padMapNavCooldown <= 0 && Math.abs(navAxis) > 0.45 ? Math.sign(navAxis) : 0));
      if (navStep !== 0 && this._onGamepadAction) {
        this._padMapNavCooldown = 0.22;
        const across = pressed(14) || pressed(15) || (!pressed(12) && !pressed(13) && Math.abs(ls.x) >= Math.abs(ls.y));
        this._onGamepadAction(navStep > 0 ? 'map_next' : 'map_prev', across ? (navStep > 0 ? 'right' : 'left') : (navStep > 0 ? 'down' : 'up'));
      }
    } else {
      if (justPressed(13)) {
        this.toggle();
      }
      if (justPressed(12)) {
        if (this._onGamepadAction) this._onGamepadAction('weather');
      }
      if (justPressed(14)) {
        if (this._onGamepadAction) this._onGamepadAction('time_back');
      }
      if (justPressed(15)) {
        if (this._onGamepadAction) this._onGamepadAction('time_fwd');
      }
    }

    if (this.active && !modalOpen) {
      if (justPressed(this.pads.jump)) this._jumpBufferTimer = 0.13; // A / Cross: Jump
      if (justPressed(this.pads.crouch)) this.isCrouching = !this.isCrouching; // B / Circle: Crouch toggle
      if (justPressed(this.pads.act)) this.interact(); // X / Square: Door
      if (justPressed(this.pads.behind)) this.recenterCamera(); // Y / Triangle: look ahead
      if (justPressed(this.pads.shoulder)) {
        if (this.thirdPerson) this._shoulderSide = -this._shoulderSide;
      }
      if (justPressed(10)) this._running = !this._running; // L3: run until the stick is let go
      if (justPressed(this.pads.view)) this.toggleThirdPerson(); // R3: 1st/3rd camera
    }

    // Update edge-trigger latch for next frame
    for (let i = 0; i < Math.min(18, btns.length); i++) {
      this._prevPadButtons[i] = pressed(i);
    }

    if (anyStick || anyBtn) this._setInputDevice('gamepad');

    // Apply Right Stick analog camera look with smooth C1 outer-rim boost curve!
    const ySign = this.invertY ? -1 : 1;
    if (this.active && !modalOpen) this._padLook(rs, ySign, dt);

    // Full Gamepad Orbit / Lookout Mode controls when `!this.active && !modalOpen`!
    if (!this.active && !modalOpen) {
      if (ls.mag > 0.01) {
        const orbitFwd = new THREE.Vector3();
        const orbitRight = new THREE.Vector3();
        this.engine.camera.getWorldDirection(orbitFwd);
        orbitRight.crossVectors(orbitFwd, this.engine.camera.up).normalize();
        const flySpd = (pressed(10) ? 140 : 48) * dt;
        const delta = new THREE.Vector3()
          .addScaledVector(orbitFwd, -ls.y * flySpd)
          .addScaledVector(orbitRight, ls.x * flySpd);
        this.engine.camera.position.add(delta);
        this.controls.target.add(delta);
      }
      if (rs.mag > 0.01) {
        const off = this.engine.camera.position.clone().sub(this.controls.target);
        const sph = new THREE.Spherical().setFromVector3(off);
        sph.theta -= rs.x * 1.65 * dt;
        sph.phi = THREE.MathUtils.clamp(sph.phi + rs.y * 1.25 * ySign * dt, 0.12, Math.PI * 0.49);
        off.setFromSpherical(sph);
        this.engine.camera.position.copy(this.controls.target).add(off);
      }
      const zoomIn = value(7);  // RT zooms in
      const zoomOut = value(6); // LT zooms out
      if (zoomIn > 0.1 || zoomOut > 0.1) {
        const off = this.engine.camera.position.clone().sub(this.controls.target);
        const scale = 1.0 + (zoomOut - zoomIn) * 1.35 * dt;
        off.multiplyScalar(THREE.MathUtils.clamp(scale, 0.85, 1.15));
        if (off.length() >= 2.5 && off.length() <= 10000) {
          this.engine.camera.position.copy(this.controls.target).add(off);
        }
      }
      const altDelta = (pressed(5) ? 1 : 0) - (pressed(4) ? 1 : 0); // RB up, LB down
      if (altDelta !== 0) {
        this.engine.camera.position.y += altDelta * 36 * dt;
        this.controls.target.y += altDelta * 36 * dt;
      }
      // Keep Gamepad Orbit camera cleanly above real Attica ground surface!
      const [gwx, gwz] = this.engine.floatingOrigin.localToWorldXZ(this.engine.camera.position.x, this.engine.camera.position.z);
      const minOrbitY = heightAt(gwx, gwz) + 2.0;
      if (this.engine.camera.position.y < minOrbitY) this.engine.camera.position.y = minOrbitY;
    }

    const padSprint = pressed(this.pads.run) || value(7) > 0.35;
    return { moveX: ls.x, moveY: ls.y, moveMag: ls.mag, sprint: padSprint, dash: value(7) > 0.85 };
  }

  /** Ultra-fast (< 0.02ms) live look-at context check for doors & landmarks. */
  getLookTarget() {
    if (!this.active) return null;
    const wx = this.worldPos.x;
    const wy = this.worldPos.y;
    const wz = this.worldPos.z;
    const lx = this.lookDir.x;
    const ly = this.lookDir.y;
    const lz = this.lookDir.z;

    if (this.getNearestDoor) {
      const door = this.getNearestDoor(this.worldPos, 7.0);
      if (door) {
        const dx = door.doorWorldX - wx;
        const dz = door.doorWorldZ - wz;
        const d2 = Math.hypot(dx, dz) || 1;
        const lookHoriz = Math.hypot(lx, lz) || 1;
        const dot2 = (dx * lx + dz * lz) / (d2 * lookHoriz);
        if (door.dist < 4.2 || dot2 >= DOOR_LOOK_COS) {
          return {
            kind: 'door',
            id: door.id,
            name: door.shortName,
            fullName: door.name,
            dist: door.dist,
            isOpen: door.isOpen,
            prompt: door.isOpen ? `Close ${door.shortName}` : `Enter ${door.shortName}`,
          };
        }
      }
    }

    // Suppress distant outdoor landmarks when inside an interior building!
    if (this.getInteriorFloorY && this.getInteriorFloorY(wx, wz) !== null) {
      return null;
    }

    const list = this._ensureLandmarks();
    const maxDistSq = LOOK_MAX_DIST * LOOK_MAX_DIST;
    let best = null;
    let bestScore = -1;
    for (let i = 0; i < list.length; i++) {
      const lm = list[i];
      const dx = lm.x - wx;
      const dy = lm.y - wy;
      const dz = lm.z - wz;
      const dSq = dx * dx + dy * dy + dz * dz;
      if (dSq > maxDistSq || dSq < 6.0) continue;
      const dist = Math.sqrt(dSq);
      const dot = (dx * lx + dy * ly + dz * lz) / dist;
      if (dot < LOOK_CONE_COS) continue;
      // Line-of-sight occlusion check: NEVER X-ray label distant aqueducts/monuments through solid house walls!
      if (this.collisionWorld && dist > 14.0) {
        const los = this.collisionWorld.raycastCameraArm(wx, wy, wz, lm.x, lm.y, lm.z, 0.06);
        if (los < 0.92) continue;
      }
      // Prefer closer visible monuments (e.g., Lysikrates Shrine 9m ahead over distant aqueduct 175m behind!)
      const score = dot + (1.0 - dist / LOOK_MAX_DIST) * 0.08;
      if (score > bestScore) {
        bestScore = score;
        best = {
          kind: 'landmark',
          name: lm.name,
          completed: lm.completed,
          district: lm.district,
          record: lm.record,
          dist,
        };
      }
    }
    return best;
  }

  _syncCameraToWorld(bobOffset = 0, dt = 0.016) {
    const [lx, lz] = this.engine.floatingOrigin.worldToLocalXZ(this.worldPos.x, this.worldPos.z);
    const cosP = Math.cos(this.pitch);
    this.lookDir.set(
      -Math.sin(this.yaw) * cosP,
      Math.sin(this.pitch),
      -Math.cos(this.yaw) * cosP
    ).normalize();

    // The street lens cuts the neckline off when looking down. Restore
    // the normal near plane on leaving first person, including a guide.
    const lens = this.engine.camera;
    if (this.hero?.embodied && lens.near > .05) {
      this._streetNear = lens.near;
      lens.near = .045;
      lens.updateProjectionMatrix();
    } else if (!this.hero?.embodied && this._streetNear != null) {
      if (lens.near === .045) {
        lens.near = this._streetNear;
        lens.updateProjectionMatrix();
      }
      this._streetNear = null;
    }
    if (this.hero?.leads) {
      if (this.active) this.hero.frame(dt);
      return;
    }
    if (this.active) this.hero?.apart(dt);
    if (this.thirdPerson) {
      // Taper shoulder offset smoothly toward 0 as arm compresses tight against a wall, AND raycast
      // from capsule center -> shoulder pivot so the camera ray origin NEVER starts inside a side wall!
      const rightX = Math.cos(this.yaw) * this._shoulderSide;
      const rightZ = -Math.sin(this.yaw) * this._shoulderSide;
      const pivotH = this.isCrouching ? 1.05 : 1.52;
      const basePivY = this._feetY + pivotH + this._landDip * 0.5;
      const armTaper = THREE.MathUtils.clamp((this._currentArmDist - 0.9) / 0.8, 0.0, 1.0);
      let shoulderOff = 0.42 * armTaper;
      if (this.collisionWorld && shoulderOff > 0.02) {
        const [cwx0, cwz0] = this.engine.floatingOrigin.localToWorldXZ(lx, lz);
        const [swx, swz] = this.engine.floatingOrigin.localToWorldXZ(lx + rightX * shoulderOff, lz + rightZ * shoulderOff);
        const pivFrac = this.collisionWorld.raycastCameraArm(cwx0, basePivY, cwz0, swx, basePivY, swz, 0.24);
        shoulderOff *= Math.min(1.0, pivFrac);
      }
      const pivLx = lx + rightX * shoulderOff;
      const pivLy = basePivY;
      const pivLz = lz + rightZ * shoulderOff;

      // Desired spherical spring-arm endpoint behind lookDir
      const desLx = pivLx - this.lookDir.x * this._desiredArmDist;
      const desLy = pivLy - this.lookDir.y * this._desiredArmDist + 0.16;
      const desLz = pivLz - this.lookDir.z * this._desiredArmDist;

      // Solid 3rd-person spring-arm wall-collision raycast!
      let frac = 1.0;
      if (this.collisionWorld) {
        const [pwx, pwz] = this.engine.floatingOrigin.localToWorldXZ(pivLx, pivLz);
        const [dwx, dwz] = this.engine.floatingOrigin.localToWorldXZ(desLx, desLz);
        frac = this.collisionWorld.raycastCameraArm(pwx, pivLy, pwz, dwx, desLy, dwz, 0.36);
      }
      this._lastArmFraction = frac;
      const targetArmDist = this._desiredArmDist * frac;

      // Asymmetric AAA spring-arm damping: instant pull-in on wall contact, smooth ease-out in open air!
      const armLambda = targetArmDist < this._currentArmDist ? 28.0 : 7.0;
      this._currentArmDist += (targetArmDist - this._currentArmDist) * dampAlpha(armLambda, dt);

      const camLx = pivLx - this.lookDir.x * this._currentArmDist;
      const camLz = pivLz - this.lookDir.z * this._currentArmDist;
      const [cwx, cwz] = this.engine.floatingOrigin.localToWorldXZ(camLx, camLz);
      const minCamY = Math.max(this.seaLevel + .32, this._groundYAt(cwx, cwz) + 0.42);
      const camLy = Math.max(minCamY, pivLy - this.lookDir.y * this._currentArmDist + 0.16 * (this._currentArmDist / Math.max(0.1, this._desiredArmDist)));

      this.engine.camera.position.set(camLx, camLy, camLz);
      this.controls.target.set(
        pivLx + this.lookDir.x * 12,
        pivLy + this.lookDir.y * 12,
        pivLz + this.lookDir.z * 12
      );
      this.engine.camera.lookAt(this.controls.target);
      return;
    }

    this._lastArmFraction = 1.0;
    const head = this._head;
    const eyeX = lx + head.x, eyeY = Math.max(this.seaLevel + .26, this.worldPos.y + head.y), eyeZ = lz + head.z;
    this.engine.camera.position.set(eyeX, eyeY, eyeZ);
    this.controls.target.set(
      eyeX + this.lookDir.x * 8,
      eyeY + this.lookDir.y * 8,
      eyeZ + this.lookDir.z * 8
    );
    this.engine.camera.lookAt(this.controls.target);
    if (head.roll) this.engine.camera.rotateZ(head.roll);
  }

  /**
   * One picture. A long one is played in even steps of about a sixtieth of a
   * second, so that he walks, turns and is followed the same way on a slow
   * machine as on a fast one. A turn of the view by the hand since the last
   * picture is spread over them; at the end of the picture it is there in full.
   */
  update(dt) {
    if (!(dt > 0) || !Number.isFinite(dt)) return;
    const whole = Math.min(dt, 0.1);
    const pad = this._pollGamepad(whole);
    const n = this.active && this.hero?.leads ? Math.max(1, Math.ceil(whole * 60 - 0.25)) : 1;
    let turn = 0, nod = 0;
    if (n > 1 && this._seenYaw !== undefined) {
      turn = this.yaw - this._seenYaw; nod = this.pitch - this._seenPitch;
      if (Math.abs(turn) > 2 || Math.abs(nod) > 1) turn = nod = 0;
      this.yaw -= turn; this.pitch -= nod;
    }
    for (let i = 0; i < n; i++) {
      if (turn) this.yaw += turn / n;
      if (nod) this.pitch += nod / n;
      this._advance(whole / n, pad);
    }
    this._seenYaw = this.yaw; this._seenPitch = this.pitch;
  }

  /** Bring the view round to `yaw` by itself, softly; any look of the player's ends it. W: how fast, 1/s. */
  turnView(yaw, W = 3.8) { this._recenterTargetYaw = yaw; this._recenterV = this._recenterP = 0; this._recenterW = W; }

  /** What keys, stick and thumb ask for together: to the right and ahead, seen from the camera. */
  _readAxes(padState) {
    const held = (code, key) => this._hasMoveKey(code, key) ? 1 : 0, touch = this.touchMove, a = this.axes;
    a[0] = held('KeyD', 'd') - held('KeyA', 'a') + (touch ? touch.x : 0);
    a[1] = held('KeyW', 'w') - held('KeyS', 's') - (touch ? touch.y : 0);
    // Standard Gamepad: axis 1 = -1 forward, +1 backward; axis 0 = -1 left, +1 right
    if (padState && padState.moveMag > 0.01) { a[0] += padState.moveX; a[1] -= padState.moveY; }
    this.hurry = this._codes.has('ShiftLeft') || this._codes.has('ShiftRight') || this.keys.has('shift') || Boolean(padState?.sprint) || Boolean(touch?.run);
  }

  /** Step protagonist smoothly with keyboard, mouse, gamepad, solid collisions & wall-sliding! */
  _advance(clampedDt, padState) {
    const modalOpen = this.isModalOpen ? this.isModalOpen() : false;

    if (!this.active) {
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

    // Freeze locomotion & look cleanly while Map modal is open. `stepping`: a page has him take a step himself (life/wear/aisle.js).
    if (modalOpen && !this.stepping) {
      this._wasModal = true;
      this.velocity.multiplyScalar(Math.max(0, 1 - clampedDt * 14));
      this._syncCameraToWorld(0, clampedDt);
      return;
    }

    if (this._wantsThird) {
      const indoors = this.getInteriorFloorY?.(this.worldPos.x, this.worldPos.z) != null;
      if (this._wasModal || (this._indoors !== undefined && indoors !== this._indoors)) this._atCut();
      this._indoors = indoors;
    }
    this._wasModal = false;

    if (this._actBufferTimer > 0) {
      this._actBufferTimer -= clampedDt;
      if (this._act()) this._actBufferTimer = 0;
    }
    this._readAxes(padState);
    // 1. Smooth Keyboard Camera Look (Arrow Keys: ← → ↑ ↓ with smooth ramp-up & deceleration!)
    let lookYawIn = 0;
    let lookPitchIn = 0;
    if (this._codes.has('ArrowLeft')  || this.keys.has('arrowleft'))  lookYawIn += 1;
    if (this._codes.has('ArrowRight') || this.keys.has('arrowright')) lookYawIn -= 1;
    if (this._codes.has('ArrowUp')    || this.keys.has('arrowup'))    lookPitchIn += 1;
    if (this._codes.has('ArrowDown')  || this.keys.has('arrowdown'))  lookPitchIn -= 1;

    if (lookYawIn !== 0 || lookPitchIn !== 0) {
      this._recenterTargetYaw = null;
      this._keyLookHoldTime = Math.min(0.28, this._keyLookHoldTime + clampedDt);
    } else {
      this._keyLookHoldTime = 0;
    }
    const ramp = 0.42 + 0.58 * Math.min(1.0, this._keyLookHoldTime / 0.22);
    const targetYawVel = lookYawIn * 2.15 * ramp * this.lookScale;
    const targetPitchVel = lookPitchIn * 1.45 * ramp * this.lookScale;
    const lookDamp = dampAlpha(18.0, clampedDt);
    this._keyLookYawVel += (targetYawVel - this._keyLookYawVel) * lookDamp;
    this._keyLookPitchVel += (targetPitchVel - this._keyLookPitchVel) * lookDamp;
    if (Math.abs(this._keyLookYawVel) > 1e-4) this.yaw += this._keyLookYawVel * clampedDt;
    if (Math.abs(this._keyLookPitchVel) > 1e-4) {
      this.pitch = THREE.MathUtils.clamp(this.pitch + this._keyLookPitchVel * clampedDt, -1.25, 1.18);
    }

    // Smooth R3 camera recenter toward `_recenterTargetYaw` when triggered
    if (this._recenterTargetYaw !== null) {
      let dy = this._recenterTargetYaw - this.yaw;
      while (dy > Math.PI) dy -= Math.PI * 2;
      while (dy < -Math.PI) dy += Math.PI * 2;
      // Critically damped: it sets off softly and comes to rest behind him without swinging over.
      const W = this._recenterW ?? 9, rest = Math.exp(-W * clampedDt), c = this._recenterV - W * dy;
      const left = (dy - c * clampedDt) * rest;
      this._recenterV = (this._recenterV - W * c * clampedDt) * rest;
      this.yaw += dy - left;
      const p = this.pitch + 0.10, d = this._recenterP + W * p;
      if (this.thirdPerson) { this.pitch += (p + d * clampedDt) * rest - p; this._recenterP = (this._recenterP - W * d * clampedDt) * rest; }
      if (Math.abs(left) < 0.002 && Math.abs(this._recenterV) < 0.02) this._recenterTargetYaw = null;
    }

    if (this.hero?.carry(clampedDt)) {
      this._jumpBufferTimer = Math.max(0, this._jumpBufferTimer - clampedDt);
      this._syncCameraToWorld(0, clampedDt);
      this.engine.setViewMode('street');
      return;
    }
    if (this.perch && !onTop(this.perch, this.worldPos.x, this.worldPos.z)) this.perch = null;

    // 2. Camera-Relative Movement Input (WASD + Gamepad Left Stick!)
    const fwdX = -Math.sin(this.yaw);
    const fwdZ = -Math.cos(this.yaw);
    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);

    let [localRight, localFwd] = this.axes;
    const touch = this.touchMove;
    // Being walked along a route. Any movement of the visitor's own wins.
    if (this.autoWalk && Math.hypot(localFwd, localRight) < .05) {
      const { x, z, pace } = this.autoWalk;
      localFwd = (x * fwdX + z * fwdZ) * pace;
      localRight = (x * rightX + z * rightZ) * pace;
    }

    const rawMag = Math.hypot(localFwd, localRight);
    const analogScale = rawMag > 1.0 ? 1.0 : rawMag;
    const inX = rawMag > 1e-4 ? (fwdX * localFwd + rightX * localRight) / rawMag : 0;
    const inZ = rawMag > 1e-4 ? (fwdZ * localFwd + rightZ * localRight) / rawMag : 0;
    this.wish = analogScale > .15 ? [inX, inZ] : null; // where he wants to go, for the people in his way

    if (analogScale < .15 && this._strode) this._running = false;
    this._strode = analogScale >= .15;
    const shiftHeld = this.runToggles ? this._running : this._running || this._codes.has('ShiftLeft') || this._codes.has('ShiftRight') || this.keys.has('shift');
    const altHeld = this._codes.has('AltLeft') || this._codes.has('AltRight') || this.keys.has('alt');
    const wantsSprint = (shiftHeld || Boolean(padState?.sprint) || Boolean(touch?.run)) && analogScale > 0.15;
    if (wantsSprint && this.isCrouching) {
      this.isCrouching = false;
    }

    const immersion = THREE.MathUtils.smoothstep(this.seaLevel - this._feetY, .015, 1.0);
    if (immersion > .45) this.isCrouching = false;
    const isSprinting = wantsSprint && !this.isCrouching && immersion < .12;
    const baseMaxSpeed = isSprinting
      ? this.sprintSpeed
      : (this.isCrouching ? this.crouchSpeed : (altHeld ? this.strollSpeed : this.walkSpeed));
    const maxSpeed = THREE.MathUtils.lerp(baseMaxSpeed, Math.min(1.25,baseMaxSpeed), immersion) * analogScale;

    const want = {
      x: inX, z: inZ, amount: analogScale, walk: altHeld, run: wantsSprint,
      sprint: wantsSprint && ((shiftHeld && this._dash) || Boolean(padState?.dash)),
      analog: Boolean(padState?.moveMag > .01 || touch), slow: immersion > .12 ? maxSpeed : 0,
    };
    // What he carries may have a say in how he goes (game/story-ember.js).
    const laden = this.laden?.(want, this.autoWalk ? 0 : localRight);
    const led = this.hero?.leads ? this.hero.steer(clampedDt, want) : null;
    const own = laden ? Math.min(maxSpeed, want.slow) * want.amount : maxSpeed;
    const targetVx = led ? led.x : want.x * own;
    const targetVz = led ? led.z : want.z * own;

    // Integrate only until reaching the target, then cruise for any time
    // remaining in the frame. Use the interval mean for the capsule sweep
    // so a start or a stop travels the same distance at 30 and 120 Hz.
    const startX = this.worldPos.x, startZ = this.worldPos.z;
    const startY = this._feetY, startedGrounded = this._isGrounded;
    const reduced = this.reducedMotion;
    let impact = 0;
    const dvx = targetVx - this.velocity.x;
    const dvz = targetVz - this.velocity.z;
    const dvLen = Math.hypot(dvx, dvz);
    const rate = !this._isGrounded ? this.airAccel : (analogScale > 1e-4 ? this.accel : this.decel);
    const rampSeconds = led ? 0 : Math.min(clampedDt, dvLen / rate);
    const fraction = led || dvLen <= rate * clampedDt ? 1 : rate * clampedDt / dvLen;
    const endVx = fraction === 1 ? targetVx : this.velocity.x + dvx * fraction;
    const endVz = fraction === 1 ? targetVz : this.velocity.z + dvz * fraction;
    const blend = .5 * rampSeconds / clampedDt;
    // Lykos' own legs say how far they carry him in this time, not only how fast he is at its end.
    const meanVx = led?.mx ?? endVx + (this.velocity.x - endVx) * blend;
    const meanVz = led?.mz ?? endVz + (this.velocity.z - endVz) * blend;
    this.velocity.set(meanVx, 0, meanVz);

    // Smooth crouch eye-height lerp & landing settle spring
    const targetEye = THREE.MathUtils.lerp(this.standEyeHeight, this.crouchEyeHeight, this.isCrouching ? 1 : this.duck);
    this.eyeHeight += (targetEye - this.eyeHeight) * dampAlpha(13.0, clampedDt);
    this._landDip += (0 - this._landDip) * dampAlpha(14.0, clampedDt);

    const horizSpeed = this.meant = Math.hypot(this.velocity.x, this.velocity.z);
    // A rider cannot duck; a man on foot can.
    const tall = this.hero?.horse?.ridden ? this.playerHeight : LOW;
    this.duck = tall === LOW ? depthFor(roomOver(this.collisionWorld, this.worldPos.x, this.worldPos.z, this._feetY, this.velocity.x, this.velocity.z)) : 0;
    if (this.duck > .05) this._jumpBufferTimer = 0;

    // 3. Sub-Stepped Horizontal Movement + Solid Wall Collision + Angle-Independent Tangential Sliding!
    let curX = this.worldPos.x;
    let curZ = this.worldPos.z;
    let groundY = this._groundYAt(curX, curZ);
    this.lastCollision = { hitCount: 0, hitTag: null, normalX: 0, normalZ: 0 };

    if (horizSpeed > 1e-3) {
      const totalDist = horizSpeed * clampedDt;
      const subSteps = Math.max(1, Math.min(6, Math.ceil(totalDist / 0.24)));
      const subDt = clampedDt / subSteps;
      const SLIDE_ANGLES = [0.26, -0.26, 0.52, -0.52, 0.78, -0.78, 1.05, -1.05, 1.28, -1.28, 1.44, -1.44];

      for (let s = 0; s < subSteps; s++) {
        const curRefY = Math.max(this._feetY, groundY);
        const canStepTo = (tx, tz, dirX = 0, dirZ = 0) => {
          const gy = this._groundYAt(tx, tz);
          if (this.perch && startedGrounded && !this._roomBelow(this.perch,tx,tz,gy,tall)) return null;
          if (gy - curRefY > 0.72) {
            const midY = this._groundYAt((curX + tx) * 0.5, (curZ + tz) * 0.5);
            if (!(midY - curRefY <= 0.48 && gy - midY <= 0.48)) return null;
          }
          // Capsule forward-rim clearance probe (0.26m) keeps eye cleanly outside sheer terrace faces!
          if (dirX !== 0 || dirZ !== 0) {
            const rimY = this._groundYAt(tx + dirX * 0.26, tz + dirZ * 0.26);
            if (rimY - Math.max(curRefY, gy) > 0.78) return null;
          }
          // No creeping up a steep face by small steps or slides: up is refused where the
          // ground both falls away on one side and rises on the other within half a stride.
          const rise = gy - groundY, slide = dirX === 0 && dirZ === 0;
          if (rise > 0.004 && (slide || rise > 0.35 * Math.hypot(tx - curX, tz - curZ))) {
            for (let k = 0; k < 4; k++) {
              const px = Math.cos(k * Math.PI / 4) * 0.55, pz = Math.sin(k * Math.PI / 4) * 0.55;
              const a = this._groundYAt(tx + px, tz + pz) - gy;
              if (Math.abs(a) > 0.75 && a * (this._groundYAt(tx - px, tz - pz) - gy) < -0.75 * Math.abs(a)) return null;
            }
          }
          return gy;
        };

        let nextX = curX + this.velocity.x * subDt;
        let nextZ = curZ + this.velocity.z * subDt;
        const vLen0 = Math.hypot(this.velocity.x, this.velocity.z) || 1;
        const vDirX = this.velocity.x / vLen0;
        const vDirZ = this.velocity.z / vLen0;

        // First resolve solid wall, house, closed-door, monument, tree & ox-cart collisions!
        if (this.collisionWorld) {
          const res = this._clearOf(nextX, nextZ, tall, this.velocity, vLen0 * subDt, subDt);
          nextX = res.x;
          nextZ = res.z;
          if (res.hitCount > 0) {
            this.lastCollision = res;
          }
        }

        // Verify vertical step-climbability; if blocked by a rotated terrace ledge or sheer cliff,
        // estimate the exact 8-direction outward ledge normal and glide smoothly along the tangent!
        let acceptedGroundY = canStepTo(nextX, nextZ, vDirX, vDirZ);
        if (acceptedGroundY !== null) {
          curX = nextX;
          curZ = nextZ;
          groundY = acceptedGroundY;
        } else {
          const stepDx = this.velocity.x * subDt;
          const stepDz = this.velocity.z * subDt;
          const stepLen = Math.hypot(stepDx, stepDz);
          let slid = false;

          // 1) Estimate outward ledge normal by probing an 8-point ring of radius 0.58m around (curX, curZ)
          let gradNx = 0;
          let gradNz = 0;
          for (let ri = 0; ri < 8; ri++) {
            const a = (ri * Math.PI) / 4;
            const px = Math.cos(a);
            const pz = Math.sin(a);
            const sampleY = this._groundYAt(curX + px * 0.58, curZ + pz * 0.58);
            if (sampleY - curRefY > 0.72) {
              // High terrace is in direction (px, pz) -> outward normal points (-px, -pz)!
              gradNx -= px;
              gradNz -= pz;
            }
          }
          const gLen = Math.hypot(gradNx, gradNz);
          if (gLen > 0.05 && stepLen > 1e-4) {
            const nx = gradNx / gLen;
            const nz = gradNz / gLen;
            // Tangential projection of step onto ledge tangent (stripping only inward normal!)
            const vn = stepDx * nx + stepDz * nz;
            const tDx = stepDx - Math.min(0, vn) * nx;
            const tDz = stepDz - Math.min(0, vn) * nz;
            const tLen = Math.hypot(tDx, tDz);
            if (tLen > stepLen * 0.08) {
              // Tiny outward bias (0.035m) keeps capsule cleanly unstuck from the terrace face
              let candX = curX + tDx + nx * 0.035;
              let candZ = curZ + tDz + nz * 0.035;
              if (this.collisionWorld) {
                const cRes = this._clearOf(candX, candZ, tall, null, stepLen + 0.035, subDt);
                candX = cRes.x;
                candZ = cRes.z;
                if (cRes.hitCount > 0) this.lastCollision = cRes;
              }
              const candY = canStepTo(candX, candZ, 0, 0);
              if (candY !== null) {
                const tnx = tDx / tLen;
                const tnz = tDz / tLen;
                const proj = this.velocity.x * tnx + this.velocity.z * tnz;
                this.velocity.x = tnx * Math.max(0, proj);
                this.velocity.z = tnz * Math.max(0, proj);
                if (!this.lastCollision.hitTag) {
                  this.lastCollision = { hitCount: 1, hitTag: 'terrace-ledge', normalX: nx, normalZ: nz };
                }
                curX = candX;
                curZ = candZ;
                groundY = candY;
                slid = true;
              }
            }
          }

          // 2) Fallback angular deflection sweep if ring gradient was symmetric (e.g. tight inner corner)
          if (!slid && stepLen > 1e-4) {
            for (let ai = 0; ai < SLIDE_ANGLES.length; ai++) {
              const ang = SLIDE_ANGLES[ai];
              const cA = Math.cos(ang);
              const sA = Math.sin(ang);
              const rx = (stepDx * cA - stepDz * sA) * cA;
              const rz = (stepDx * sA + stepDz * cA) * cA;
              let candX = curX + rx;
              let candZ = curZ + rz;
              if (this.collisionWorld) {
                const cRes = this._clearOf(candX, candZ, tall, null, stepLen + 0.035, subDt);
                candX = cRes.x;
                candZ = cRes.z;
                if (cRes.hitCount > 0) this.lastCollision = cRes;
              }
              const candY = canStepTo(candX, candZ, 0, 0);
              if (candY !== null && Math.hypot(candX - curX, candZ - curZ) > stepLen * 0.08) {
                const tx = candX - curX;
                const tz = candZ - curZ;
                const tLen = Math.hypot(tx, tz) || 1;
                const tnx = tx / tLen;
                const tnz = tz / tLen;
                const proj = this.velocity.x * tnx + this.velocity.z * tnz;
                this.velocity.x = tnx * Math.max(0, proj);
                this.velocity.z = tnz * Math.max(0, proj);
                if (!this.lastCollision.hitTag) {
                  this.lastCollision = { hitCount: 1, hitTag: 'terrace-ledge', normalX: -tnz, normalZ: tnx };
                }
                curX = candX;
                curZ = candZ;
                groundY = candY;
                slid = true;
                break;
              }
            }
          }
          if (!slid) {
            if (!this.lastCollision.hitTag) {
              this.lastCollision = { hitCount: 1, hitTag: 'terrace-ledge', normalX: 0, normalZ: 0 };
            }
            this.velocity.x = 0;
            this.velocity.z = 0;
            break;
          }
        }
      }

      // Keep the complete Long Walls and harbour approaches accessible.
      const {west,east,north,south}=ATTIC_WALK_LIMITS;
      curX = THREE.MathUtils.clamp(curX, west, east);
      curZ = THREE.MathUtils.clamp(curZ, north, south);
      this.worldPos.x = curX;
      this.worldPos.z = curZ;
    } else if (this.collisionWorld) {
      // Even when idle, gently push player out if a rolling ox-cart or closing door overlaps!
      const res = this._clearOf(curX, curZ, tall, null, 0, clampedDt);
      if (res.hitCount > 0) {
        this.worldPos.x = res.x;
        this.worldPos.z = res.z;
        groundY = this._groundYAt(res.x, res.z);
        this.lastCollision = res;
      }
    }

    // Carry the end-of-frame speed only along the unobstructed tangent
    // returned by the solver. Keep stops and multi-contact corners at rest.
    if (this.velocity.x === meanVx && this.velocity.z === meanVz) {
      this.velocity.set(endVx, 0, endVz);
    } else {
      const speedSq = this.velocity.lengthSq();
      const along = endVx * this.velocity.x + endVz * this.velocity.z;
      this.velocity.multiplyScalar(speedSq > 1e-10 ? Math.max(0, along / speedSq) : 0);
    }

    // 4. Coyote Time + Jump Input Buffering + Speed-Scaled Stair-Descent Ground Snap
    if (this._isGrounded) {
      this._coyoteTimer = 0.13;
      const stepDownSnap = isSprinting ? 0.64 : 0.45;
      if (this._feetY - groundY > stepDownSnap) {
        this._isGrounded = false;
      }
    } else {
      this._coyoteTimer = Math.max(0, this._coyoteTimer - clampedDt);
    }

    if (this.seaLevel - groundY > .72 && !this.hero?.swim?.on) this._jumpBufferTimer = 0;
    if (this._jumpBufferTimer > 0) {
      this._jumpBufferTimer = Math.max(0, this._jumpBufferTimer - clampedDt);
      if (this.hero?.leap()) {
        this._jumpBufferTimer = 0;
      } else if (this._isGrounded || this._coyoteTimer > 0) {
        this._velY = this.jumpVelocity;
        this._isGrounded = false;
        this._coyoteTimer = 0;
        this._jumpBufferTimer = 0;
        if (this.isCrouching) this.isCrouching = false;
      }
    }

    if (!this._isGrounded) {
      this._velY += this.gravity * clampedDt;
      if (led && this._velY < 0 && !this.perch) {
        const x = this.worldPos.x, z = this.worldPos.z;
        for (const c of this.collisionWorld?._collect(x - .5, x + .5, z - .5, z + .5) ?? [])
          if (!c.isPassable?.() && !sacred(c) && c.maxY > groundY && c.maxY <= this._feetY + .05 && c.maxY > this._feetY - .8 && onTop(c, x, z)) { this.perch = c; groundY = c.maxY; }
      }
      this._feetY += this._velY * clampedDt;
      if (this._feetY <= groundY) {
        const impactSpeed = -this._velY;
        if (this.hero?.leads) this.hero.landed(impactSpeed * impactSpeed / (-2 * this.gravity));
        this._feetY = groundY;
        this._velY = 0;
        this._isGrounded = true;
        this._coyoteTimer = 0.13;
        if (impactSpeed > 1.6) {
          impact = impactSpeed;
          if (this.thirdPerson && !reduced) this._landDip = -Math.min(0.11, impactSpeed * 0.018);
          if (this._onFootstep && !led) {
            this._onFootstep(this._surfaceTypeAt(this.worldPos.x, this.worldPos.z), isSprinting, true);
          }
        }
      }
    } else {
      this._feetY += (groundY - this._feetY) * dampAlpha(20.0, clampedDt);
    }

    this.worldPos.y = this._feetY + this.eyeHeight;

    // 5. Only count distance actually travelled on the ground. A blocked
    // movement key, a cart pushing an idle player and jumps add no steps.
    let bob = 0;
    const grounded = startedGrounded && this._isGrounded;
    const actualSpeed = Math.min(horizSpeed, Math.hypot(this.worldPos.x - startX, this.worldPos.z - startZ) / clampedDt);
    const distance = grounded && actualSpeed > .001 ? actualSpeed * clampedDt * (1 - immersion) : 0;
    if (distance > 0) {
      const speed = distance / clampedDt;
      this.bobPhase += Math.PI * distance / stepLength(speed, this.isCrouching);
      if (this.thirdPerson && !reduced) {
        const speedNorm = Math.min(1.0, speed / baseMaxSpeed);
        bob = Math.sin(this.bobPhase) * (this.isCrouching ? 0.014 : (isSprinting ? 0.032 : 0.022)) * speedNorm;
      }

      const stepIdx = Math.floor(this.bobPhase / Math.PI);
      if (stepIdx !== this._lastStepIndex) {
        this._lastStepIndex = stepIdx;
        if (this._onFootstep && !led) {
          this._onFootstep(this._surfaceTypeAt(this.worldPos.x, this.worldPos.z), isSprinting, false);
        }
      }
    }

    // The lens eases wider with actual running speed, including the
    // deceleration phase. Leave independently framed story shots alone.
    const running = reduced ? 0 : THREE.MathUtils.smoothstep(actualSpeed, this.walkSpeed, this.sprintSpeed);
    const targetFov = this.baseFov + running * (this.sprintFov - this.baseFov);
    if (!led && targetFov !== this._currentFov) {
      this._currentFov += (targetFov - this._currentFov) * dampAlpha(9.5, clampedDt);
      if (reduced || Math.abs(targetFov - this._currentFov) <= .02) this._currentFov = targetFov;
      this.engine.camera.fov = this._currentFov;
      this.engine.camera.updateProjectionMatrix();
    }
    if (!this.thirdPerson) {
      if (reduced) this._head.reset(this);
      else this._head.advance(this, clampedDt, distance, grounded ? this._feetY - startY : 0, impact);
    }
    this._syncCameraToWorld(bob, clampedDt);
    this.engine.setViewMode('street');
  }
}
