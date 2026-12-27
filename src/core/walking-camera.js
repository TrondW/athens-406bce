// Camera distances in metres and angles in radians. All offsets are relative
// to the capsule, so rebasing the world origin cannot add a camera impulse.
const clamp = (v, limit) => Math.max(-limit, Math.min(v, limit));
const settle = (v, target, response, dt) => {
  const next = target + (v - target) * Math.exp(-response * dt);
  return target === 0 && Math.abs(next) < 1e-6 ? 0 : next;
};

// Closed-form solution for a critically damped suspension under constant
// acceleration over one frame. The offset returns to zero at cruising speed.
class Suspension {
  offset = 0;
  speed = 0;

  reset() { this.offset = this.speed = 0; }

  advance(dt, acceleration, omega) {
    const equilibrium = acceleration / (omega * omega);
    const displacement = this.offset - equilibrium;
    const c = this.speed + omega * displacement;
    const damping = Math.exp(-omega * dt);
    this.offset = equilibrium + (displacement + c * dt) * damping;
    this.speed = (this.speed - omega * c * dt) * damping;
    if (!acceleration && Math.abs(this.offset) < 1e-6 && Math.abs(this.speed) < 1e-5) this.reset();
    return this.offset;
  }
}

// At full input a stroll takes roughly 72 cm per footfall, a jog 1.15 m
// and a sprint 1.75 m. Short analogue steps remain slow and quiet.
export function stepLength(speed, crouching) {
  if (crouching) return .68;
  return Math.min(1.75, .52 + .18 * speed);
}

export class WalkingCamera {
  east = new Suspension();
  south = new Suspension();
  landing = new Suspension();

  constructor(walker) { this.reset(walker); }

  reset(walker) {
    this.east.reset();
    this.south.reset();
    this.landing.reset();
    this.yaw = walker.yaw;
    this.pitch = walker.pitch;
    this.vx = walker.velocity.x;
    this.vz = walker.velocity.z;
    this.turn = this.tilt = this.weight = this.stairs = 0;
    this.x = this.y = this.z = this.roll = 0;
  }

  advance(walker, dt, distance, rise, impact) {
    // Grip, braking and turns load the camera in the opposite direction.
    const { velocity, yaw, pitch, bobPhase } = walker;
    const ax = (this.vx - velocity.x) / dt;
    const az = (this.vz - velocity.z) / dt;
    this.vx = velocity.x;
    this.vz = velocity.z;
    const x = this.east.advance(dt, .31 * ax, 20);
    const z = this.south.advance(dt, .31 * az, 20);

    // Preserve the player's optical axis for targeting. A turn shifts the
    // camera slightly across the body and banks it around that same axis.
    const delta = yaw - this.yaw;
    const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
    this.turn = settle(this.turn, clamp(turn / dt, 3), 18, dt);
    this.tilt = settle(this.tilt, clamp((pitch - this.pitch) / dt, 2), 18, dt);
    this.yaw = yaw;
    this.pitch = pitch;

    // Vertical compression occurs at each foot plant. Lateral transfer
    // alternates feet, completing one cycle for every two contacts.
    const vigor = Math.min(1, distance / dt / walker.sprintSpeed);
    const strength = walker.isCrouching ? .36 : .32 + .68 * vigor;
    this.weight = settle(this.weight, strength * Math.min(1, distance / dt), 18, dt);
    // The stride clock advances from the travelling feet, including starts
    // and braking. A second metronome beats against the visible arm swing.
    const phase = walker.hero?.embodied ? walker.hero.motion.phase * Math.PI * 2 : bobPhase;
    const transfer = Math.sin(phase) * this.weight;
    const heave = -Math.cos(2 * phase) * this.weight * (walker.hero?.embodied ? .69 : 1);
    const rightX = Math.cos(yaw), rightZ = -Math.sin(yaw);
    const side = .015 * transfer + .003 * this.turn;
    // The visitor's comfort setting scales sway and roll. Stair smoothing
    // stays, since it removes movement.
    const k = walker.headMotion ?? 1;
    this.x = k * clamp(x + side * rightX, .045);
    this.z = k * clamp(z + side * rightZ, .045);
    this.roll = k * clamp(.002 * transfer + .00125 * this.turn + .08 * (x * rightX + z * rightZ), .008);

    // Smooth stair risers separately from the jump arc. Landing speed
    // excites the suspension once, avoiding a one-frame drop at touchdown.
    const lift = -.8 * rise / (17 * dt);
    this.stairs = clamp(settle(this.stairs, lift, 17, dt), .095);
    if (impact > 0) this.landing.speed -= Math.min(3.6, impact * .62);
    this.y = this.stairs + k * (this.landing.advance(dt, 0, 19) + .015 * heave - .003 * this.tilt);
  }
}
