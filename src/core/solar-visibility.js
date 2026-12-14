import { MathUtils } from 'three';

// The background never writes depth. Keep the terrain in the atmospheric
// pass right out to the last part of the frustum. These are window depths
// for 70% and 97% of the camera's range, independent of its near plane.
// A fixed 0.9965 threshold admitted a wall at 40 m in the walking camera.
export function skyDepthRange(camera, out) {
  const k = camera.near / (camera.far - camera.near);
  return out.set(1 - k * (.3 / .7), 1 - k * (.03 / .97));
}

// Use the actual projection for portrait and landscape. A sun just past
// the image edge can still cast a shaft into the frame. Fade the estimate
// to zero as its screen-space occlusion evidence runs out.
export function shaftVisibility(sunUV, aspect) {
  const dx = Math.max(0, Math.abs(sunUV.x - .5) - .5) * aspect;
  const dy = Math.max(0, Math.abs(sunUV.y - .5) - .5);
  return 1 - MathUtils.smoothstep(Math.hypot(dx, dy), 0, .20);
}
