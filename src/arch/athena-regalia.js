// Reconstructed Phidian regalia for Athena Parthenos in cast-local metres
// (feet at y = 0, facing +Z, Athena's left = +X). All additions here are
// conjectural restorations grounded in literary and iconographic testimony
// rather than surviving fragments of the lost 438/7 BCE cult image:
//   - Spear (dory): Pausanias 1.24.5-7; upright beside her left shoulder/shield.
//   - Triple-crested helmet superstructure (central sphinx + flanking griffins/
//     Pegasoi + sweeping horsehair crests): Pausanias 1.24.5; Varvakeion
//     statuette (Athens NM 129), Aspasios gem, and Athenian tetradrachms.
import {
  BufferAttribute,
  CatmullRomCurve3,
  CylinderGeometry,
  LatheGeometry,
  Matrix4,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MeshBuilder, tube } from './geom.js';

function withFinish(geo, ivoryVal, aoFn) {
  const g = geo.index ? geo : geo.toNonIndexed();
  g.deleteAttribute('uv');
  if (!g.attributes.normal) g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal;
  const finish = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    finish[2 * i] = ivoryVal;
    finish[2 * i + 1] = aoFn ? aoFn(p, n, i) : 0.85;
  }
  g.setAttribute('finish', new BufferAttribute(finish, 2));
  return g;
}

function normalized(geo, ivoryVal, aoFn) {
  const g = withFinish(geo, ivoryVal, aoFn);
  return g.index ? g : g;
}

function appendIndexed(list, geo, ivoryVal, aoVal = 0.85) {
  const g = geo.index ? geo : (() => {
    const out = geo.clone();
    const count = out.attributes.position.count;
    const idx = new Uint32Array(count);
    for (let i = 0; i < count; i++) idx[i] = i;
    out.setIndex(new BufferAttribute(idx, 1));
    return out;
  })();
  g.deleteAttribute('uv');
  if (!g.attributes.normal) g.computeVertexNormals();
  const count = g.attributes.position.count;
  const finish = new Float32Array(count * 2);
  const ao = typeof aoVal === 'function' ? aoVal : () => aoVal;
  const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < count; i++) {
    finish[2 * i] = ivoryVal;
    finish[2 * i + 1] = ao(p, n, i);
  }
  g.setAttribute('finish', new BufferAttribute(finish, 2));
  list.push(g);
}

// ------------------------------------------------------------------ Spear (dory)
export function athenaSpear() {
  const base = new Vector3(2.05, 0.0, -0.58);
  const top = new Vector3(1.74, 10.65, -0.18);
  const axis = new Vector3().subVectors(top, base);
  const len = axis.length();
  const dir = axis.clone().normalize();

  // Local spear runs along +Y from 0 (sauroter tip on plinth) to len (blade tip).
  const parts = [];

  // 1. Turned bronze sauroter (butt-spike) + collar moldings (0 .. 0.72 m)
  const sauroterProfile = [
    new Vector2(0.002, 0.0),
    new Vector2(0.022, 0.08),
    new Vector2(0.036, 0.42),
    new Vector2(0.048, 0.56),
    new Vector2(0.068, 0.59),
    new Vector2(0.068, 0.625),
    new Vector2(0.052, 0.65),
    new Vector2(0.058, 0.68),
    new Vector2(0.047, 0.72),
  ];
  appendIndexed(parts, new LatheGeometry(sauroterProfile, 20), 0, (p, n, i) => {
    const y = p.getY(i);
    return y < 0.55 ? 0.58 + 0.25 * (y / 0.55) : 0.86;
  });

  // 2. Main slender shaft with slight classical entasis (0.70 .. len - 0.92 m)
  const shaftEnd = len - 0.92;
  const shaftProfile = [];
  const segs = 14;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const y = 0.70 + (shaftEnd - 0.70) * t;
    // Slight swelling around lower third, tapering cleanly toward the socket.
    const r = 0.046 * (1 - 0.16 * t) + 0.006 * Math.sin(Math.PI * t);
    shaftProfile.push(new Vector2(r, y));
  }
  appendIndexed(parts, new LatheGeometry(shaftProfile, 18), 0, (p, n, i) => {
    const y = p.getY(i);
    // Slightly darker patinated gold-wood feel along the shaft so gilt rings pop.
    return 0.64 + 0.10 * Math.sin(y * 1.4);
  });

  // 3. Ringed leather/cord grip wrap around Athena's shoulder-reach height (4.3 .. 5.2 m)
  for (let k = 0; k < 11; k++) {
    const y = 4.35 + k * 0.082;
    const ring = new TorusGeometry(0.050, 0.011, 8, 20).rotateX(Math.PI / 2).translate(0, y, 0);
    appendIndexed(parts, ring, 0, k % 2 ? 0.42 : 0.84);
  }

  // 4. Decorative gilt ferrule bands along the shaft
  for (const y of [2.15, 2.26, 6.45, 6.56, 8.35, 8.46]) {
    const band = new CylinderGeometry(0.055, 0.055, 0.055, 20).translate(0, y, 0);
    appendIndexed(parts, band, 0, 0.92);
    for (const dy of [-0.03, 0.03]) {
      const bead = new TorusGeometry(0.056, 0.009, 6, 20).rotateX(Math.PI / 2).translate(0, y + dy, 0);
      appendIndexed(parts, bead, 0, 0.96);
    }
  }

  // 5. Socketed spearhead collar (shaftEnd - 0.08 .. shaftEnd + 0.24)
  const socketProfile = [
    new Vector2(0.038, shaftEnd - 0.08),
    new Vector2(0.062, shaftEnd - 0.04),
    new Vector2(0.066, shaftEnd + 0.01),
    new Vector2(0.054, shaftEnd + 0.04),
    new Vector2(0.060, shaftEnd + 0.16),
    new Vector2(0.046, shaftEnd + 0.24),
  ];
  appendIndexed(parts, new LatheGeometry(socketProfile, 20), 0, 0.92);

  // 6. Sculpted leaf-shaped spearhead blade with crisp central midrib (shaftEnd + 0.22 .. len)
  const bladeH = len - (shaftEnd + 0.22);
  const mb = new MeshBuilder();
  const rows = 14;
  for (let i = 0; i <= rows; i++) {
    const t = i / rows;
    const y = shaftEnd + 0.22 + bladeH * t;
    // Leaf profile: broad shoulder at ~26%, tapering to a sharp point.
    const w = t < 0.28
      ? 0.042 + 0.095 * Math.sin((t / 0.28) * Math.PI * 0.5)
      : 0.137 * Math.pow(1 - (t - 0.28) / 0.72, 1.18);
    const thick = (1 - 0.78 * t) * 0.036 + 0.004;
    const halfW = Math.max(0.003, w);
    // Diamond cross-section: left edge, front midrib, right edge, back midrib.
    const baseId = mb.count;
    mb.v(-halfW, y, 0, -1, 0, 0, [0.96, 0, 0, 0]);
    mb.v(0, y, thick, 0, 0, 1, [0.99, 0, 0, 0]);
    mb.v(halfW, y, 0, 1, 0, 0, [0.96, 0, 0, 0]);
    mb.v(0, y, -thick, 0, 0, -1, [0.92, 0, 0, 0]);
    if (i > 0) {
      const p0 = baseId - 4;
      for (let k = 0; k < 4; k++) {
        const nk = (k + 1) % 4;
        mb.t(p0 + k, p0 + nk, baseId + nk);
        mb.t(p0 + k, baseId + nk, baseId + k);
      }
    }
  }
  const bladeGeo = mb.geometry();
  bladeGeo.computeVertexNormals();
  const bladeAux = bladeGeo.attributes.aux;
  const bladeFinish = new Float32Array(bladeGeo.attributes.position.count * 2);
  for (let i = 0; i < bladeGeo.attributes.position.count; i++) {
    bladeFinish[2 * i] = 0;
    bladeFinish[2 * i + 1] = bladeAux ? bladeAux.getX(i) : 0.94;
  }
  bladeGeo.setAttribute('finish', new BufferAttribute(bladeFinish, 2));
  bladeGeo.deleteAttribute('aux');
  parts.push(bladeGeo);

  const spear = mergeGeometries(parts);
  const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir);
  const frame = new Matrix4().makeRotationFromQuaternion(q).setPosition(base);
  spear.applyMatrix4(frame);
  return spear;
}

// ------------------------------------------------------------------ Helper: feathered wing
function addWing(mb, side, ox, oy, oz, scale = 1) {
  // Primary sweeping crescent wing built from 7 layered tapered plumes.
  for (let f = 0; f < 7; f++) {
    const u = f / 6;
    const len = (0.36 - 0.14 * u) * scale;
    const rise = (0.28 - 0.22 * u) * scale;
    const back = (-0.28 - 0.08 * (1 - u)) * scale;
    const spread = side * (0.04 + 0.11 * Math.sin(u * Math.PI * 0.85)) * scale;
    tube(mb, (t, out) => {
      out[0] = ox + spread * (0.35 + 0.95 * t);
      out[1] = oy + (rise * t + 0.07 * scale * Math.sin(Math.PI * t)) * (1 - 0.12 * u);
      out[2] = oz + back * t - 0.05 * scale * t * t;
    }, t => Math.max(0.005 * scale, (0.030 - 0.006 * u) * scale * (1 - 0.72 * t * t)), 7, 5, {
      aux: t => [0.76 + 0.20 * t, 0, 0, 0],
    });
  }
}

// ------------------------------------------------------------------ Helper: sphinx / griffin body
function addBeast(mb, ox, oy, oz, scale = 1, isSphinx = false) {
  // Crouching haunches -> arched torso -> upright neck -> proud head.
  tube(mb, (t, out) => {
    out[0] = ox;
    out[1] = oy + scale * (0.04 + 0.12 * Math.sin(t * Math.PI * 0.75) + 0.19 * Math.pow(t, 2.2));
    out[2] = oz + scale * (-0.18 + 0.42 * t);
  }, t => scale * (0.078 + 0.022 * Math.sin(Math.PI * t) - 0.024 * Math.pow(t, 2)), 10, 7, {
    aux: t => [0.72 + 0.20 * t, 0, 0, 0],
  });

  // Head
  const headR = (isSphinx ? 0.068 : 0.056) * scale;
  mb.push().translate(ox, oy + 0.34 * scale, oz + 0.23 * scale);
  mb.scale(headR, headR * 1.12, headR * (isSphinx ? 1.05 : 1.25))
    .merge(new SphereGeometry(1, 10, 8), null, [isSphinx ? 0.90 : 0.88, 0, 0, 0]);
  mb.pop();

  // Snout / beak hint for flanking Pegasoi / griffins
  if (!isSphinx) {
    tube(mb, (t, out) => {
      out[0] = ox;
      out[1] = oy + (0.335 - 0.025 * t) * scale;
      out[2] = oz + (0.26 + 0.08 * t) * scale;
    }, t => Math.max(0.008 * scale, 0.032 * scale * (1 - 0.65 * t)), 4, 5, {
      aux: () => [0.92, 0, 0, 0],
    });
  }

  // Paired forelegs bracing on the helmet crown
  for (const s of [-1, 1]) {
    tube(mb, (t, out) => {
      out[0] = ox + s * 0.052 * scale;
      out[1] = oy + scale * (0.16 * (1 - t) + 0.015);
      out[2] = oz + scale * (0.15 + 0.12 * t);
    }, t => scale * (0.026 - 0.006 * t), 5, 5, {
      aux: () => [0.74, 0, 0, 0],
    });
    // Curled haunch / hind leg
    tube(mb, (t, out) => {
      out[0] = ox + s * 0.062 * scale;
      out[1] = oy + scale * (0.075 * Math.sin(Math.PI * t) + 0.02);
      out[2] = oz + scale * (-0.16 + 0.13 * t);
    }, t => scale * (0.034 - 0.008 * t), 5, 5, {
      aux: () => [0.70, 0, 0, 0],
    });
    addWing(mb, s, ox + s * 0.055 * scale, oy + 0.17 * scale, oz + 0.02 * scale, scale * (isSphinx ? 1.15 : 0.92));
  }
}

// ------------------------------------------------------------------ Helper: fluted horsehair crest
function addHorsehairCrest(mb, ox, baseY, baseZ, radiusZ, radiusY, thickness, dropBack, nRibs = 28) {
  // Arching crescent plume made of a solid inner spine plus fluted radial ribs
  // so light rakes cleanly across individual strands from aisle distance.
  const steps = 26;
  const startA = -0.32;
  const endA = Math.PI + dropBack;
  const curvePts = [];
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const a = startA + (endA - startA) * u;
    const z = baseZ + Math.cos(a) * radiusZ * (a > Math.PI ? 1.06 : 1.0);
    const y = baseY + Math.sin(a) * radiusY;
    curvePts.push(new Vector3(ox, y, z));
  }
  const spline = new CatmullRomCurve3(curvePts);

  // Inner gilded crest-holder saddle rail
  tube(mb, (t, out) => {
    const p = spline.getPoint(t);
    out[0] = p.x;
    out[1] = baseY + (p.y - baseY) * 0.56;
    out[2] = baseZ + (p.z - baseZ) * 0.56;
  }, t => thickness * (0.76 - 0.24 * Math.abs(t - 0.5)), 20, 6, {
    aux: () => [0.92, 0, 0, 0],
  });

  // Solid continuous inner crescent blade core so the horsehair plume reads
  // dense and unified (never spiky gaps) from front and three-quarter angles.
  const bladeSegs = 28;
  const bladeStart = mb.count;
  for (let i = 0; i <= bladeSegs; i++) {
    const u = i / bladeSegs;
    const a = startA + (endA - startA) * u;
    const cosA = Math.cos(a), sinA = Math.sin(a);
    const ribScale = a > Math.PI ? 1.06 : 1.0;
    const rOutZ = radiusZ * ribScale * 0.99;
    const rInZ = rOutZ * 0.54;
    const rInY = radiusY * 0.54;
    const drop = a > Math.PI ? 0.14 * (a - Math.PI) : 0;
    const yIn = baseY + rInY * sinA;
    const zIn = baseZ + rInZ * cosA;
    const yOut = baseY + radiusY * 0.99 * sinA - drop;
    const zOut = baseZ + rOutZ * cosA;
    const halfT = thickness * (0.46 + 0.18 * Math.sin(Math.PI * u));
    const nx = -1, ny = 0, nz = 0;
    // 4 verts per station: left-in, left-out, right-in, right-out
    mb.v(ox - halfT, yIn, zIn, nx, ny, nz, [0.78, 0, 0, 0]);
    mb.v(ox - halfT * 0.25, yOut, zOut, nx, ny, nz, [0.90, 0, 0, 0]);
    mb.v(ox + halfT, yIn, zIn, -nx, ny, nz, [0.78, 0, 0, 0]);
    mb.v(ox + halfT * 0.25, yOut, zOut, -nx, ny, nz, [0.90, 0, 0, 0]);
    if (i > 0) {
      const p0 = bladeStart + (i - 1) * 4;
      const c0 = bladeStart + i * 4;
      // Left face
      mb.t(p0, p0 + 1, c0 + 1); mb.t(p0, c0 + 1, c0);
      // Right face
      mb.t(p0 + 2, c0 + 3, p0 + 3); mb.t(p0 + 2, c0 + 2, c0 + 3);
      // Outer crest edge cap
      mb.t(p0 + 1, p0 + 3, c0 + 3); mb.t(p0 + 1, c0 + 3, c0 + 1);
    }
  }

  // Sweeping outer crest fan: tapered fluted ribs wrapping the solid blade core.
  for (let i = 0; i < nRibs; i++) {
    const u = i / (nRibs - 1);
    const a = startA + (endA - startA) * u;
    const cosA = Math.cos(a), sinA = Math.sin(a);
    const ribScale = a > Math.PI ? 1.06 : 1.0;
    const rOutZ = radiusZ * ribScale;
    const rInZ = rOutZ * 0.54;
    const rInY = radiusY * 0.54;
    const taper = 0.72 + 0.28 * Math.sin(Math.PI * u);
    const rThick = thickness * (0.48 + 0.28 * Math.sin(Math.PI * u));
    tube(mb, (t, out) => {
      const f = 0.0 + 1.0 * t;
      const sway = 0.018 * Math.sin(t * Math.PI) * (i % 2 ? 1 : -1);
      out[0] = ox + sway * 0.25;
      out[1] = baseY + (rInY + (radiusY - rInY) * f) * sinA - (a > Math.PI ? 0.14 * t * (a - Math.PI) : 0);
      out[2] = baseZ + (rInZ + (rOutZ - rInZ) * f) * cosA;
    }, t => Math.max(0.006, rThick * taper * (1 - 0.42 * t)), 6, 5, {
      aux: t => [0.56 + 0.36 * t + 0.04 * (i % 2), 0, 0, 0],
    });
  }
}

// ------------------------------------------------------------------ Triple-crested helmet superstructure
export function athenaHelmetCrests() {
  const mb = new MeshBuilder();

  // Base saddle plate seated gently into the upper helmet dome (cast-local).
  // Measured crown centre in node probe: [-0.03, 10.025, 0.378], maxY = 10.107.
  // Align with Athena's turned head yaw (~0.32 rad matching refineIvory).
  const saddle = new CylinderGeometry(0.14, 0.22, 0.08, 16).translate(0, 0.0, 0);
  mb.merge(saddle, null, [0.90, 0, 0, 0]);

  // Central Sphinx seated atop the helmet midline supporting the tall central crest.
  addBeast(mb, 0, 0.01, -0.02, 1.08, true);

  // Flanking winged Pegasoi / griffins supporting the two lateral crests.
  for (const s of [-1, 1]) {
    addBeast(mb, s * 0.31, -0.10, -0.05, 0.78, false);
  }

  // Tall central sweeping horsehair crest + two flanking lateral crests.
  // Total crest peak ~ 9.95 + 1.00 = 10.95 m (cast-local), leaving ~0.70 m below
  // the coffered cella ceiling at 11.65 m cast-local!
  addHorsehairCrest(mb, 0, 0.20, -0.08, 0.68, 0.80, 0.068, 0.56, 32);
  for (const s of [-1, 1]) {
    addHorsehairCrest(mb, s * 0.30, 0.06, -0.10, 0.50, 0.64, 0.048, 0.44, 24);
  }

  const g = mb.geometry();
  const count = g.attributes.position.count;
  const finish = new Float32Array(count * 2);
  const aux = g.attributes.aux;
  for (let i = 0; i < count; i++) {
    finish[2 * i] = 0;
    finish[2 * i + 1] = aux ? aux.getX(i) : 0.82;
  }
  g.setAttribute('finish', new BufferAttribute(finish, 2));
  g.deleteAttribute('aux');
  g.computeVertexNormals();

  // Place firmly seated on measured helmet crown, aligned to head yaw (0.32 rad).
  const frame = new Matrix4()
    .makeRotationY(0.32)
    .setPosition(0.04, 9.93, 0.31);
  g.applyMatrix4(frame);
  return g;
}

// ------------------------------------------------------------------ Draped golden sleeve cuffs
// Classical fluted chiton sleeve cuffs masking the abrupt horizontal right
// shoulder cut and the pinched left elbow seam left by lowering the Giustiniani
// substitute's arm. Purely restorative drapery; leaves every scan vertex intact.
function addFlutedCuff(mb, p0, p1, r0, r1, nFolds = 10, foldAmp = 0.022) {
  const segs = 12;
  const ringPts = 28;
  const axis = new Vector3().subVectors(p1, p0);
  const up = axis.clone().normalize();
  const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), up);
  const start = mb.count;
  const v = new Vector3(), nrm = new Vector3();

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const baseR = r0 + (r1 - r0) * t;
    const centre = new Vector3().lerpVectors(p0, p1, t);
    // Slight bell flare near the open lower lip
    const flare = 1 + 0.08 * Math.pow(t, 2.0);
    for (let j = 0; j < ringPts; j++) {
      const a = (j / ringPts) * Math.PI * 2;
      const flute = Math.sin(a * nFolds + t * 1.4) * foldAmp * (0.4 + 0.6 * t);
      const r = baseR * flare + flute;
      v.set(Math.cos(a) * r, 0, Math.sin(a) * r).applyQuaternion(q).add(centre);
      nrm.set(Math.cos(a), 0, Math.sin(a)).applyQuaternion(q);
      const ao = 0.62 + 0.30 * (0.5 + 0.5 * Math.sin(a * nFolds + t * 1.4));
      mb.v(v.x, v.y, v.z, nrm.x, nrm.y, nrm.z, [ao, 0, 0, 0]);
    }
    if (i > 0) {
      const rowA = start + (i - 1) * ringPts;
      const rowB = start + i * ringPts;
      for (let j = 0; j < ringPts; j++) {
        const nj = (j + 1) % ringPts;
        // Outward-facing CCW winding
        mb.t(rowA + j, rowB + nj, rowA + nj);
        mb.t(rowA + j, rowB + j, rowB + nj);
      }
    }
  }

  // Thick rolled hem lip ring seated snugly around the forearm exit at p1
  const lip = new TorusGeometry(r1 * 1.09, 0.024, 8, 28)
    .rotateX(Math.PI / 2)
    .applyQuaternion(q)
    .translate(p1.x, p1.y, p1.z);
  mb.merge(lip, null, [0.92, 0, 0, 0]);
}

export function athenaSleeveCuffs() {
  const mb = new MeshBuilder();
  // Left arm draped half-sleeve: smoothly wraps the pinched elbow crease left
  // by lowering the Giustiniani substitute's forearm so the ivory arm emerges
  // cleanly from carved golden folds. Right arm keeps its crisp sculpted
  // shoulder cap & armlet untouched (already clean in v4-right-arm).
  addFlutedCuff(
    mb,
    new Vector3(1.36, 6.26, 0.62),
    new Vector3(1.74, 5.84, 0.84),
    0.29,
    0.22,
    12,
    0.022
  );

  const g = mb.geometry();
  const count = g.attributes.position.count;
  const finish = new Float32Array(count * 2);
  const aux = g.attributes.aux;
  for (let i = 0; i < count; i++) {
    finish[2 * i] = 0;
    finish[2 * i + 1] = aux ? aux.getX(i) : 0.80;
  }
  g.setAttribute('finish', new BufferAttribute(finish, 2));
  g.deleteAttribute('aux');
  g.computeVertexNormals();
  return g;
}
