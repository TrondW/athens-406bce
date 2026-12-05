// Geodetic WGS84 <-> Local Tangent Plane (ENU) conversion & Floating-Origin rebasing.
// Anchored at the Parthenon stylobate center (37.9715°N, 23.7267°E).
// Matches Three.js right-handed Y-up & athenaion compass: +X = East, +Y = Up, -Z = North (meters).

const WGS84_A = 6378137.0;
const WGS84_F = 1.0 / 298.257223563;
const WGS84_E2 = WGS84_F * (2.0 - WGS84_F);
const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

export const ATHENS_ORIGIN = Object.freeze({
  lat: 37.9715,
  lon: 23.7267,
  elev: 0.0,
});

const LAT0 = ATHENS_ORIGIN.lat * DEG2RAD;
const SIN0 = Math.sin(LAT0);
const COS0 = Math.cos(LAT0);
const RN = WGS84_A / Math.sqrt(1.0 - WGS84_E2 * SIN0 * SIN0);
const RM = (WGS84_A * (1.0 - WGS84_E2)) / Math.pow(1.0 - WGS84_E2 * SIN0 * SIN0, 1.5);

/** Convert WGS84 (lat, lon in degrees, elev in meters) -> Three.js ENU [xEast, yUp, zSouth] in Float64. */
export function wgs84ToENU(lat, lon, elev = 0) {
  const dLat = (lat - ATHENS_ORIGIN.lat) * DEG2RAD;
  const dLon = (lon - ATHENS_ORIGIN.lon) * DEG2RAD;
  const xEast = dLon * RN * COS0;
  const north = dLat * RM;
  return [xEast, elev - ATHENS_ORIGIN.elev, -north];
}

/** Convert Three.js ENU (xEast, zSouth in meters) -> { lat, lon } in WGS84 degrees. */
export function enuToWGS84(xEast, zSouth) {
  const north = -zSouth;
  const lat = ATHENS_ORIGIN.lat + (north / RM) * RAD2DEG;
  const lon = ATHENS_ORIGIN.lon + (xEast / (RN * COS0)) * RAD2DEG;
  return { lat, lon };
}

/**
 * Convert a compass bearing (deg clockwise from North: 0=N, 90=E, 180=S, 270=W)
 * into a Three.js rotation.y for objects whose local +Z faces forward.
 */
export function bearingToRotY(compassDeg) {
  const rad = compassDeg * DEG2RAD;
  return Math.atan2(Math.sin(rad), -Math.cos(rad));
}

/**
 * Floating-Origin manager to prevent Float32 precision jitter across the 30x30 km Attica basin.
 * Stores canonical world shift in Float64 snapped to `snapMeters` (default 512m) so shadow
 * texels and terrain vertex grids never swim during rebasing.
 */
export class FloatingOrigin {
  constructor(snapMeters = 512) {
    this.snap = snapMeters;
    this.offsetX = 0; // Float64 world ENU coordinate currently sitting at local X = 0
    this.offsetZ = 0; // Float64 world ENU coordinate currently sitting at local Z = 0
  }

  /** Local scene coordinate -> true ENU world coordinate */
  localToWorldXZ(lx, lz) {
    return [lx + this.offsetX, lz + this.offsetZ];
  }

  /** True ENU world coordinate -> local scene coordinate */
  worldToLocalXZ(wx, wz) {
    return [wx - this.offsetX, wz - this.offsetZ];
  }

  /**
   * Check if camera has drifted beyond `snap` meters from local origin.
   * If so, shifts camera, optional controls target, and worldRoot cleanly.
   * Returns true if a rebase occurred.
   */
  update(camera, worldRoot, controls = null) {
    const sx = Math.trunc(camera.position.x / this.snap) * this.snap;
    const sz = Math.trunc(camera.position.z / this.snap) * this.snap;
    if (sx === 0 && sz === 0) return false;
    this.offsetX += sx;
    this.offsetZ += sz;
    camera.position.x -= sx;
    camera.position.z -= sz;
    if (controls?.target) {
      controls.target.x -= sx;
      controls.target.z -= sz;
    }
    if (worldRoot) {
      worldRoot.position.x = -this.offsetX;
      worldRoot.position.z = -this.offsetZ;
    }
    return true;
  }
}
