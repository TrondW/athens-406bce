// 100% Procedural WebAudio Mediterranean Soundscape for Living Golden Age Athens (406 BCE).
// Zero external audio files (zero 404s!), graceful silent no-op when AudioContext is unavailable
// or suspended, auto-unlocks cleanly on first user click/keydown, and synthesizes:
//   1. Warm pink-noise Aegean coastal breeze (elevation- & indoor-aware)
//   2. Subtle Attic summer cicada shimmer (sun- & indoor-aware)
//   3. Surface-aware footsteps (limestone cobble tap vs packed earth crunch vs interior timber/mosaic)
//   4. Spatialized gentle Agora marketplace murmur near [-340, -440]
//   5. Soft flowing stream / fountain trickle near Eridanos, Ilissos & Enneakrounos
//   6. Warm cedar door swing + cast-bronze latch click on [E]
import { ATTIC_SPRINGS } from '../geo/attic-waters.js';
import { ANCIENT_STREAMS } from '../city/athens_master_plan.js';

const AGORA_CENTER_X = -340;
const AGORA_CENTER_Z = -440;

const FOUNTAIN_POINTS = [
  { x: -255.84, z: -275.25, radius: 42 }, // Southeast Fountain House (Enneakrounos)
  { ...ATTIC_SPRINGS.find(s=>s.id==='klepsydra'), radius: 36 }, // Klepsydra spring (NW Acropolis slope)
  { x:  232.0,  z:   42.5,  radius: 10 }, // Courtyard well in House of Nikias (very subtle)
];

function nearestPointOnPolyline2D(px, pz, pts) {
  let bestD = Infinity;
  let bestX = px;
  let bestZ = pz;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i];
    const [bx, bz] = pts[i + 1];
    const vx = bx - ax;
    const vz = bz - az;
    const len2 = vx * vx + vz * vz;
    if (len2 < 1e-6) continue;
    const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / len2));
    const cx = ax + vx * t;
    const cz = az + vz * t;
    const d = Math.hypot(px - cx, pz - cz);
    if (d < bestD) {
      bestD = d;
      bestX = cx;
      bestZ = cz;
    }
  }
  return { dist: bestD, x: bestX, z: bestZ };
}

/** Stereo pan [-1..+1] from listener worldPos & lookDir to a world XZ source. */
function computeStereoPan(wx, wz, lookDir, sx, sz) {
  const dx = sx - wx;
  const dz = sz - wz;
  const dist = Math.hypot(dx, dz);
  if (dist < 1.0) return 0;
  // Right vector in XZ for Three.js (+Y up): cross(lookDir, up) = (-lookDir.z, lookDir.x)
  const fx = lookDir?.x ?? 0;
  const fz = lookDir?.z ?? -1;
  const fLen = Math.hypot(fx, fz) || 1;
  const rx = -fz / fLen;
  const rz = fx / fLen;
  const dotR = (dx * rx + dz * rz) / dist;
  return Math.max(-0.85, Math.min(0.85, dotR * 0.85));
}

function createPinkNoiseBuffer(ctx, durationSec = 4.0) {
  const length = Math.floor(ctx.sampleRate * durationSec);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  // Paul Kellet's pink noise filter + seamless crossfade wrap
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.095;
    b6 = white * 0.115926;
    data[i] = Math.max(-1, Math.min(1, pink));
  }
  // Smooth loop seam over 2048 samples
  const fade = Math.min(2048, Math.floor(length * 0.1));
  for (let i = 0; i < fade; i++) {
    const t = i / fade;
    const endIdx = length - fade + i;
    data[endIdx] = data[endIdx] * (1 - t) + data[i] * t;
  }
  return buffer;
}

function createWhiteNoiseBuffer(ctx, durationSec = 2.0) {
  const length = Math.floor(ctx.sampleRate * durationSec);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

export class AthensAudioEngine {
  constructor({people=true, animals=true}={}) {
    this.people=people;
    this.animals=animals;
    this.ctx = null;
    this.supported = typeof window !== 'undefined'
      && Boolean(window.AudioContext || window.webkitAudioContext);
    this.initialized = false;
    this.muted = false;
    this.masterVolume = 0.58;
    this._onMuteChange = null;
    this._lastUpdateMs = 0;

    // Audio graph nodes (built lazily on first user gesture)
    this._masterGain = null;
    this._pinkBuf = null;
    this._whiteBuf = null;
    this._breezeGain = null;
    this._breezeFilter = null;
    this._cicadaGain = null;
    this._agoraGain = null;
    this._agoraPan = null;
    this._waterGain = null;
    this._waterPan = null;

    this._bindUnlockGestures();
  }

  onMuteChange(cb) {
    this._onMuteChange = cb;
  }

  get isMuted() {
    return this.muted;
  }

  _bindUnlockGestures() {
    if (!this.supported || typeof window === 'undefined') return;
    const unlock = () => {
      if (!this.initialized) {
        this._initGraph();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (this.ctx && this.ctx.state === 'running') {
        window.removeEventListener('pointerdown', unlock, true);
        window.removeEventListener('keydown', unlock, true);
        window.removeEventListener('touchstart', unlock, true);
      }
    };
    window.addEventListener('pointerdown', unlock, { capture: true, passive: true });
    window.addEventListener('keydown', unlock, { capture: true, passive: true });
    window.addEventListener('touchstart', unlock, { capture: true, passive: true });
  }

  _createPanner() {
    if (typeof this.ctx.createStereoPanner === 'function') {
      return this.ctx.createStereoPanner();
    }
    const passthrough = this.ctx.createGain();
    passthrough.pan = { value: 0, setTargetAtTime() {} };
    return passthrough;
  }

  // A review can render the same graph into an isolated stereo stream.
  // Only the normal gameplay path connects to the speakers.
  _initGraph(output=null) {
    if (this.initialized || !this.supported) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = output?.context ?? new AudioCtx();
      const ctx = this.ctx;

      this._masterGain = ctx.createGain();
      this._masterGain.gain.value = this.muted ? 0.0 : this.masterVolume;
      this._masterGain.connect(output ?? ctx.destination);

      this._pinkBuf = createPinkNoiseBuffer(ctx, 4.0);
      this._whiteBuf = createWhiteNoiseBuffer(ctx, 2.0);

      // 1. Warm Pink-Noise Aegean Coastal Breeze
      const breezeSrc = ctx.createBufferSource();
      breezeSrc.buffer = this._pinkBuf;
      breezeSrc.loop = true;

      this._breezeFilter = ctx.createBiquadFilter();
      this._breezeFilter.type = 'lowpass';
      this._breezeFilter.frequency.value = 460;
      this._breezeFilter.Q.value = 0.7;

      const breezeLfo = ctx.createOscillator();
      breezeLfo.type = 'sine';
      breezeLfo.frequency.value = 0.085;
      const breezeLfoGain = ctx.createGain();
      breezeLfoGain.gain.value = 135;
      breezeLfo.connect(breezeLfoGain);
      breezeLfoGain.connect(this._breezeFilter.frequency);

      this._breezeGain = ctx.createGain();
      this._breezeGain.gain.value = 0.095;

      breezeSrc.connect(this._breezeFilter);
      this._breezeFilter.connect(this._breezeGain);
      this._breezeGain.connect(this._masterGain);
      breezeSrc.start();
      breezeLfo.start();

      if (this.animals) {
        // 2. Subtle Attic Summer Cicada Shimmer (4.6 kHz filtered shimmer + rhythmic 13.5 Hz Mediterranean pulse)
        const cicadaSrc = ctx.createBufferSource();
        cicadaSrc.buffer = this._whiteBuf;
        cicadaSrc.loop = true;

        const cicadaBp = ctx.createBiquadFilter();
        cicadaBp.type = 'bandpass';
        cicadaBp.frequency.value = 4650;
        cicadaBp.Q.value = 7.5;

        const cicadaHp = ctx.createBiquadFilter();
        cicadaHp.type = 'highpass';
        cicadaHp.frequency.value = 3600;

        // Gentle rhythmic flutter + slow swell so it feels natural, never harsh
        const pulseGain = ctx.createGain();
        pulseGain.gain.value = 0.62;
        const pulseLfo = ctx.createOscillator();
        pulseLfo.type = 'sine';
        pulseLfo.frequency.value = 13.8;
        const pulseDepth = ctx.createGain();
        pulseDepth.gain.value = 0.28;
        pulseLfo.connect(pulseDepth);
        pulseDepth.connect(pulseGain.gain);

        const swellGain = ctx.createGain();
        swellGain.gain.value = 0.65;
        const swellLfo = ctx.createOscillator();
        swellLfo.type = 'sine';
        swellLfo.frequency.value = 0.16;
        const swellDepth = ctx.createGain();
        swellDepth.gain.value = 0.30;
        swellLfo.connect(swellDepth);
        swellDepth.connect(swellGain.gain);

        this._cicadaGain = ctx.createGain();
        this._cicadaGain.gain.value = 0.015;

        cicadaSrc.connect(cicadaBp);
        cicadaBp.connect(cicadaHp);
        cicadaHp.connect(pulseGain);
        pulseGain.connect(swellGain);
        swellGain.connect(this._cicadaGain);
        this._cicadaGain.connect(this._masterGain);
        cicadaSrc.start();
        pulseLfo.start();
        swellLfo.start();
      }

      if (this.people) {
        // 3. Spatialized Gentle Agora Murmur (dual vocal-formant bandpass layers)
        const agoraSrc = ctx.createBufferSource();
        agoraSrc.buffer = this._pinkBuf;
        agoraSrc.loop = true;
        agoraSrc.playbackRate.value = 0.94;

        const f1 = ctx.createBiquadFilter();
        f1.type = 'bandpass';
        f1.frequency.value = 390;
        f1.Q.value = 3.2;

        const f2 = ctx.createBiquadFilter();
        f2.type = 'bandpass';
        f2.frequency.value = 920;
        f2.Q.value = 3.8;

        const chatterLfo = ctx.createOscillator();
        chatterLfo.type = 'sine';
        chatterLfo.frequency.value = 0.42;
        const chatterDepth = ctx.createGain();
        chatterDepth.gain.value = 95;
        chatterLfo.connect(chatterDepth);
        chatterDepth.connect(f2.frequency);

        const agoraMix = ctx.createGain();
        agoraMix.gain.value = 1.0;

        this._agoraGain = ctx.createGain();
        this._agoraGain.gain.value = 0.0;
        this._agoraPan = this._createPanner();

        agoraSrc.connect(f1);
        agoraSrc.connect(f2);
        f1.connect(agoraMix);
        f2.connect(agoraMix);
        agoraMix.connect(this._agoraGain);
        this._agoraGain.connect(this._agoraPan);
        this._agoraPan.connect(this._masterGain);
        agoraSrc.start();
        chatterLfo.start();
      }

      // 4. Spatialized Flowing Stream / Fountain Trickle (Eridanos, Ilissos, Enneakrounos)
      const waterSrc = ctx.createBufferSource();
      waterSrc.buffer = this._whiteBuf;
      waterSrc.loop = true;

      const wLow = ctx.createBiquadFilter();
      wLow.type = 'bandpass';
      wLow.frequency.value = 980;
      wLow.Q.value = 1.8;

      const wSparkle = ctx.createBiquadFilter();
      wSparkle.type = 'bandpass';
      wSparkle.frequency.value = 2850;
      wSparkle.Q.value = 2.6;

      const waterLfo = ctx.createOscillator();
      waterLfo.type = 'sine';
      waterLfo.frequency.value = 1.85;
      const waterLfoGain = ctx.createGain();
      waterLfoGain.gain.value = 380;
      waterLfo.connect(waterLfoGain);
      waterLfoGain.connect(wSparkle.frequency);

      const waterMix = ctx.createGain();
      waterMix.gain.value = 0.7;

      this._waterGain = ctx.createGain();
      this._waterGain.gain.value = 0.0;
      this._waterPan = this._createPanner();

      waterSrc.connect(wLow);
      waterSrc.connect(wSparkle);
      wLow.connect(waterMix);
      wSparkle.connect(waterMix);
      waterMix.connect(this._waterGain);
      this._waterGain.connect(this._waterPan);
      this._waterPan.connect(this._masterGain);
      waterSrc.start();
      waterLfo.start();

      // 5. Dynamic Mediterranean Rainfall Patter Layer (silent when Clear; warm muffled patter indoors!)
      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = this._whiteBuf;
      rainSrc.loop = true;
      this._rainFilter = ctx.createBiquadFilter();
      this._rainFilter.type = 'bandpass';
      this._rainFilter.frequency.value = 1650;
      this._rainFilter.Q.value = 0.65;
      this._rainGain = ctx.createGain();
      this._rainGain.gain.value = 0.0;
      rainSrc.connect(this._rainFilter);
      this._rainFilter.connect(this._rainGain);
      this._rainGain.connect(this._masterGain);
      rainSrc.start();

      this.initialized = true;
    } catch (_) {
      this.supported = false;
      this.ctx = null;
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.initialized && this.ctx && this._masterGain) {
      const now = this.ctx.currentTime;
      this._masterGain.gain.cancelScheduledValues(now);
      this._masterGain.gain.setTargetAtTime(this.muted ? 0.0 : this.masterVolume, now, 0.045);
    }
    if (this._onMuteChange) this._onMuteChange(this.muted);
  }

  toggleMute() {
    if (!this.initialized && this.supported) {
      this._initGraph();
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }
    this.setMuted(!this.muted);
    return this.muted;
  }

  /** Update spatial ambient layers at ~10 Hz (zero per-frame overhead). */
  update(worldPos, lookDir, { insideInterior = false, solarHour = 12.0, altitudeAboveGround = 1.7, rainIntensity = 0.0 } = {}) {
    if (!this.initialized || !this.ctx || this.ctx.state !== 'running' || this.muted) return;
    const nowMs = performance.now();
    if (nowMs - this._lastUpdateMs < 95) return;
    this._lastUpdateMs = nowMs;

    const now = this.ctx.currentTime;
    const wx = worldPos.x;
    const wy = worldPos.y;
    const wz = worldPos.z;

    // 1. Aegean coastal breeze: airy on high ridges (Acropolis/Pnyx), gentle in streets, muffled indoors
    const ridgeBoost = Math.max(0, Math.min(1, (wy - 85) / 85));
    const altFade = Math.max(0.25, 1.0 - Math.max(0, altitudeAboveGround - 80) / 380);
    const breezeTarget = insideInterior
      ? 0.022
      : (0.075 + ridgeBoost * 0.068) * altFade;
    this._breezeGain.gain.setTargetAtTime(breezeTarget, now, 0.25);
    this._breezeFilter.frequency.setTargetAtTime(insideInterior ? 240 : 420 + ridgeBoost * 240, now, 0.25);

    const groundProximity = Math.max(0, 1.0 - Math.max(0, altitudeAboveGround - 12) / 95);
    if (this._cicadaGain) {
      const sunWarmth = Math.max(0.18, Math.sin(Math.max(0, Math.min(1, (solarHour - 6.0) / 13.0)) * Math.PI));
      const cicadaTarget = insideInterior
        ? 0.0028
        : 0.017 * sunWarmth * groundProximity * (1.0 - Math.min(1, rainIntensity * 0.9));
      this._cicadaGain.gain.setTargetAtTime(cicadaTarget, now, 0.30);
    }

    // 5. Dynamic Attic Rainfall Ambience (silenced when clear; warmly low-pass muffled inside roofed houses!)
    if (this._rainGain && this._rainFilter) {
      const rainTarget = rainIntensity * (insideInterior ? 0.036 : 0.115);
      this._rainGain.gain.setTargetAtTime(rainTarget, now, 0.25);
      this._rainFilter.frequency.setTargetAtTime(insideInterior ? 620 : 1850, now, 0.25);
    }

    if (this._agoraGain) {
      // 3. Spatialized Agora marketplace murmur near [-340, -440]
      const dAgora = Math.hypot(wx - AGORA_CENTER_X, wz - AGORA_CENTER_Z);
      const agoraT = Math.max(0, 1.0 - dAgora / 175.0);
      const agoraTarget = (insideInterior ? 0.25 : 1.0) * agoraT * agoraT * 0.14 * groundProximity;
      this._agoraGain.gain.setTargetAtTime(agoraTarget, now, 0.25);
      if (agoraTarget > 0.001) {
        const pan = computeStereoPan(wx, wz, lookDir, AGORA_CENTER_X, AGORA_CENTER_Z);
        this._agoraPan.pan.setTargetAtTime(pan, now, 0.18);
      }
    }

    // 4. Spatialized flowing stream / fountain trickle (Eridanos, Ilissos, Enneakrounos, Klepsydra)
    let bestWater = nearestPointOnPolyline2D(wx, wz, ANCIENT_STREAMS.eridanos.pts);
    let maxReach = 68;
    const ilissos = nearestPointOnPolyline2D(wx, wz, ANCIENT_STREAMS.ilissos.pts);
    if (ilissos.dist < bestWater.dist) {
      bestWater = ilissos;
      maxReach = 82;
    }
    for (let i = 0; i < FOUNTAIN_POINTS.length; i++) {
      const fp = FOUNTAIN_POINTS[i];
      const d = Math.hypot(wx - fp.x, wz - fp.z);
      if (d < bestWater.dist && d < fp.radius) {
        bestWater = { dist: d, x: fp.x, z: fp.z };
        maxReach = fp.radius;
      }
    }
    const waterT = Math.max(0, 1.0 - bestWater.dist / maxReach);
    const waterTarget = waterT * waterT * (insideInterior ? 0.035 : 0.115) * Math.max(0.2, groundProximity);
    this._waterGain.gain.setTargetAtTime(waterTarget, now, 0.22);
    if (waterTarget > 0.001) {
      const wPan = computeStereoPan(wx, wz, lookDir, bestWater.x, bestWater.z);
      this._waterPan.pan.setTargetAtTime(wPan, now, 0.16);
    }
  }

  /**
   * Synthesize surface-aware footstep (`'stone'` | `'dirt'` | `'interior'`).
   * Crisp limestone cobble tap vs soft dirt crunch vs warm interior timber/mosaic step!
   */
  // Five plucked strings. The upper partials die out before the fundamental.
  pluck(string) {
    const ctx = this.ctx;
    if (!ctx || !this._masterGain || this.isMuted) return;
    const f = [0, 220, 247.5, 264, 330, 366.67][string];
    if (!f) return;
    const now = ctx.currentTime;
    for (const [partial, amplitude, decay] of [[1, .24, 1.6], [2.002, .1, .82], [3.01, .072, .48], [5.04, .044, .19], [7.09, .025, .09]]) {
      const osc = ctx.createOscillator(), envelope = ctx.createGain();
      osc.frequency.setValueAtTime(f * partial * 1.006, now);
      osc.frequency.exponentialRampToValueAtTime(f * partial, now + .046);
      envelope.gain.setValueAtTime(0, now);
      envelope.gain.linearRampToValueAtTime(amplitude, now + .005);
      envelope.gain.exponentialRampToValueAtTime(.0001, now + decay);
      osc.connect(envelope).connect(this._masterGain);
      osc.start(now);
      osc.stop(now + decay + .02);
    }
  }

  playFootstep(surfaceType = 'stone', isSprinting = false, isLanding = false) {
    if (!this.initialized || !this.ctx || this.ctx.state !== 'running' || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const pitchJitter = 0.90 + Math.random() * 0.20;
    const volScale = (isLanding ? 1.35 : (isSprinting ? 1.18 : 0.85));

    // Noise burst component
    const src = ctx.createBufferSource();
    src.buffer = surfaceType === 'dirt' ? this._pinkBuf : this._whiteBuf;
    const offset = Math.random() * 1.2;

    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    if (surfaceType === 'water') {
      // Spread the splash across the step and leave off the dry heel tap.
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(620 * pitchJitter, now);
      filter.frequency.exponentialRampToValueAtTime(2800 * pitchJitter, now + .14);
      filter.Q.value = .82;
      env.gain.setValueAtTime(.0001, now);
      env.gain.linearRampToValueAtTime(.102 * volScale, now + .034);
      env.gain.exponentialRampToValueAtTime(.0001, now + .23);
    } else if (surfaceType === 'dirt') {
      // Soft granular dirt/gravel crunch
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(980 * pitchJitter, now);
      filter.Q.value = 1.4;
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.11 * volScale, now + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.082);
    } else if (surfaceType === 'interior') {
      // Warm hollow interior wood / mosaic tap
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(420 * pitchJitter, now);
      filter.Q.value = 2.6;
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.105 * volScale, now + 0.007);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.068);
    } else {
      // Crisp Attic limestone cobble / marble sandal tap
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1850 * pitchJitter, now);
      filter.Q.value = 2.1;
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.088 * volScale, now + 0.004);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.042);
    }

    src.connect(filter);
    filter.connect(env);
    env.connect(this._masterGain);
    src.start(now, offset, surfaceType === 'water' ? .24 : .12);
    if (surfaceType === 'water') return;

    // Subtle low heel thump for physical grounded weight
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'sine';
    const baseHz = surfaceType === 'interior' ? 132 : (surfaceType === 'dirt' ? 96 : 165);
    osc.frequency.setValueAtTime(baseHz * pitchJitter, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.055);
    oscGain.gain.setValueAtTime(0.0001, now);
    oscGain.gain.linearRampToValueAtTime((isLanding ? 0.14 : 0.065) * volScale, now + 0.005);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.060);
    osc.connect(oscGain);
    oscGain.connect(this._masterGain);
    osc.start(now);
    osc.stop(now + 0.068);
  }

  /**
   * Warm cedar double-door swing + cast-bronze latch click on [E] or proximity swing!
   */
  playDoorSound(isOpening = true, source = 'interact') {
    if (!this.initialized || !this.ctx || this.ctx.state !== 'running' || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const gainScale = source === 'interact' ? 1.0 : 0.52;

    // 1. Cast-bronze latch click (metallic damped harmonic pair)
    const latch1 = ctx.createOscillator();
    const latch2 = ctx.createOscillator();
    const latchGain = ctx.createGain();
    latch1.type = 'triangle';
    latch2.type = 'sine';
    latch1.frequency.setValueAtTime(isOpening ? 1680 : 1420, now);
    latch2.frequency.setValueAtTime(isOpening ? 2940 : 2460, now);
    latchGain.gain.setValueAtTime(0.0001, now);
    latchGain.gain.linearRampToValueAtTime(0.085 * gainScale, now + 0.003);
    latchGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);
    latch1.connect(latchGain);
    latch2.connect(latchGain);
    latchGain.connect(this._masterGain);
    latch1.start(now);
    latch2.start(now);
    latch1.stop(now + 0.055);
    latch2.stop(now + 0.055);

    // 2. Warm heavy cedar pivot swing (filtered woody swoosh + subtle hinge resonance)
    const woodSrc = ctx.createBufferSource();
    woodSrc.buffer = this._pinkBuf;
    const woodBp = ctx.createBiquadFilter();
    woodBp.type = 'bandpass';
    woodBp.Q.value = 3.4;
    woodBp.frequency.setValueAtTime(isOpening ? 210 : 320, now + 0.02);
    woodBp.frequency.exponentialRampToValueAtTime(isOpening ? 340 : 165, now + 0.30);

    const woodGain = ctx.createGain();
    woodGain.gain.setValueAtTime(0.0001, now + 0.02);
    woodGain.gain.linearRampToValueAtTime(0.14 * gainScale, now + 0.09);
    woodGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);

    woodSrc.connect(woodBp);
    woodBp.connect(woodGain);
    woodGain.connect(this._masterGain);
    woodSrc.start(now + 0.02, Math.random() * 1.5, 0.36);

    // 3. Soft solid cedar thud when closing
    if (!isOpening) {
      const thud = ctx.createOscillator();
      const thudGain = ctx.createGain();
      thud.type = 'sine';
      thud.frequency.setValueAtTime(118, now + 0.24);
      thud.frequency.exponentialRampToValueAtTime(46, now + 0.34);
      thudGain.gain.setValueAtTime(0.0001, now + 0.24);
      thudGain.gain.linearRampToValueAtTime(0.13 * gainScale, now + 0.252);
      thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
      thud.connect(thudGain);
      thudGain.connect(this._masterGain);
      thud.start(now + 0.24);
      thud.stop(now + 0.38);
    }
  }
}
