// Distances are measured from the eyes in metres. Preserve an actor's
// stance while their head can reach the visitor without a step.
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const limit = (x, amount) => Math.max(-amount, Math.min(amount, x));
const ease = (delta, speed, dt) => delta * -Math.expm1(-speed * dt);

export function followVisitor(r, dt, dx, dy, dz, hear) {
  const distance = Math.hypot(dx, dz);
  const heading = distance < .1 ? r.yaw : Math.atan2(dx, dz);
  const bearing = wrap(heading - r.baseYaw);
  // Hysteresis at both the edge of vision and the edge of earshot. Let
  // shoppers pass behind a listener without turning the whole queue.
  const near = distance < (r.attentive ? 4.4 : 3.85) && Math.abs(dy) < 1.6;
  const peripheral = distance < 1.85 ? 1.84 : 1.58;
  const visible = Math.abs(bearing) < (r.attentive ? 1.98 : peripheral);
  r.attentive = r.speaking || hear || (near && visible);
  const gaze = r.attentive ? bearing : 0;
  const stance = r.baseYaw + gaze - limit(gaze, .31);
  const stride = wrap(stance - r.yaw);
  r.yaw += limit(ease(stride, r.attentive ? 4.7 : 2.7, dt), 2.55 * dt);
  const turn = limit(wrap(r.baseYaw + gaze - r.yaw), .57);
  const pitch = r.attentive ? limit(-Math.atan2(dy, Math.max(.48, distance)), .22) : 0;
  const speed = r.attentive ? 13 : 5;
  r.lookYaw += limit(ease(turn - r.lookYaw, speed, dt), 5.4 * dt);
  r.lookPitch += ease(pitch - r.lookPitch, speed, dt);
  r.attention += ease(Number(r.attentive) - r.attention, speed, dt);
}
