// Distances are measured from the eyes in metres. Preserve an actor's
// stance while their head can reach the visitor without a step.
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const limit = (x, amount) => Math.max(-amount, Math.min(amount, x));
const ease = (delta, speed, dt) => delta * -Math.expm1(-speed * dt);

// The opening above the street reflected just inside the upper lid, in
// cornea UVs. This point clears the resting lids on all eight portraits.
export const cornealHighlight = Object.freeze([.434,.491]);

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

// lookYaw and lookPitch are the smoothed bearing from the stance. The scan's
// pupils sit to one side of that axis, and its face may already be turned.
// Convert the bearing into neck angles without changing the step or the
// timing of the glance. Keep the scan's own resting pose when disengaged.
export function aimPortrait(r, distance, lean) {
  let yaw=r.lookYaw, pitch=r.lookPitch;
  if (r.sight && r.attention>.001) {
    const {pivot,offset,direction}=r.sight;
    const range=Math.max(.48,distance);
    const side=range*Math.sin(yaw), height=r.head-range*Math.tan(pitch);
    const c=Math.cos(lean),s=Math.sin(lean);
    // Instance scale applies to the resting eye. The pose shaders add
    // the animated displacement in world metres, after that scale.
    const x=c*side+s*height-r.scale*(pivot.x+offset.x)+offset.x;
    const y=c*height-s*side-r.scale*(pivot.y+offset.y)+offset.y;
    const z=range*Math.cos(yaw)-r.scale*(pivot.z+offset.z)+offset.z;
    // The target and a point on the unturned pupil ray must be the same
    // distance from the pivot. Rotate that point in shader order, Y then X.
    const along=offset.dot(direction);
    const t=Math.sqrt(Math.max(0,along*along+x*x+y*y+z*z-offset.lengthSq()))-along;
    const u=offset.x+t*direction.x, v=offset.y+t*direction.y, w=offset.z+t*direction.z;
    const forward=Math.sqrt(Math.max(0,u*u+w*w-x*x));
    const turn=Math.atan2(x,forward)-Math.atan2(u,w);
    const nod=Math.atan2(v,forward)-Math.atan2(y,z);
    yaw+=r.attention*(limit(turn,.72)-yaw);
    pitch+=r.attention*(limit(nod,.28)-pitch);
  }
  r.gaze.setXYZ(r.index,yaw,pitch,r.attention);
  r.gaze.needsUpdate=true;
}
