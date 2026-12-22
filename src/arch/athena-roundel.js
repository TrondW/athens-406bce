// The Roman Strangford fragment (British Museum 1864,0220.18) preserves
// the Gorgon and groups of the Amazonomachy. Harrison's 4.5 m field and
// 27 figures are one proposed restoration. The tilt, poses, spacing and
// gold treatment are interpretive. Reuse the small metope casts for the
// surrounding battle while sculpting cohesive Phidias & Pericles figures.
// https://www.ascsa.edu.gr/uploads/media/hesperia/147300.pdf#page=12
// https://museum.classics.cam.ac.uk/collections/casts/strangford-shield
import {
  BufferAttribute,
  CatmullRomCurve3,
  LatheGeometry,
  MathUtils,
  Matrix4,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { gorgoneion } from './athena-relief.js';
import { MeshBuilder, ellipsoid, fbm3, surface, tube } from './geom.js';

const radius = 2.25;
const front = [[0, .403], [.17, .39], [.36, .343], [.62, .26], [.84, .134], [.918, .067], [.95, .052]];
const back = [[0, .297], [.16, .286], [.35, .251], [.62, .158], [.83, .015], [.913, -.052], [.96, -.065]];
const outline = [...front, [.963, .074], [.98, .074], [.997, .058], [1, .019], [1, -.021],
  [.993, -.049], [.96, -.065], [.913, -.052], [.83, .015], [.62, .158], [.35, .251], [.16, .286], [0, .297]]
  .reverse().map(([r, h]) => new Vector2(radius * r, h));

// Surrounding 25 metope battle figures (skipping the lower-left Phidias and
// lower-right Pericles slots so those two famous portrait figures are sculpted
// as cohesive, complete 2-armed Phidian reliefs with zero stacked ghost limbs!).
// The 12 o'clock seated figure is nudged outward to y = 0.965 to clear the beaded collar.
const composition = [
  [5, .231, -1.805, .524, 1.47, .204],
  [1, .775, -1.27, .701, -1.108, -.257],
  [0, 1.117, -1.125, .877, -1.314, .388],
  [5, 1.354, -.616, .376, 1.39, -.174],
  [0, 1.639, -.413, .756, -1.121, -.891],
  [8, .992, -.488, .862, .972, -.264],
  [0, 1.748, .284, .88, -1.113, .074],
  [1, 1.361, .666, .71, -.712, .232],
  [0, .952, .569, .852, 2.155, .416],
  [1, .774, .043, .599, .824, .071],
  [0, 1.028, 1.25, .813, -.635, .375],
  [1, .565, 1.502, .727, -1.06, .003],
  [8, .014, 1.585, .988, .958, .014],
  [0, -.46, 1.067, .846, 1.359, -.385],
  [5, .118, .965, .512, -1.126, -.07],
  [1, -.634, 1.501, .733, 1.039, -.149],
  [0, -1.115, 1.161, .882, -2.07, .734],
  [5, -1.512, .658, .531, -.906, .705],
  [8, -1.153, .239, .933, 1.302, -.31],
  [0, -1.728, -.043, .898, 1.214, -.145],
  [5, -.82, -.594, .481, 1.431, 1.117],
  [8, -1.33, -.747, .874, 1.071, -.381],
  [1, -.811, .058, .688, -1.193, .341],
  [1, -.759, -1.252, .676, .98, -.19],
  [5, -1.013, -1.418, .413, 1.23, -.783],
];

function height(r) {
  for (let i = 1; i < front.length; i++) {
    const [hi, h1] = front[i];
    if (r <= hi) {
      const [lo, h0] = front[i - 1];
      return h0 + (h1 - h0) * (r - lo) / (hi - lo);
    }
  }
  return front.at(-1)[1];
}

function backHeight(r) {
  for (let i = 1; i < back.length; i++) {
    const [hi, h1] = back[i];
    if (r <= hi) {
      const [lo, h0] = back[i - 1];
      return h0 + (h1 - h0) * (r - lo) / (hi - lo);
    }
  }
  return back.at(-1)[1];
}

// Inner face Gigantomachy frieze (Pliny NH 36.18) and hoplite shield hardware
const innerGigantomachy = [
  [0, 1.22, 0.00, 0.72, 1.15, 0.18],
  [1, 1.02, 0.68, 0.66, -0.95, -0.22],
  [8, 0.54, 1.12, 0.74, 0.90, 0.12],
  [5, 0.00, 1.30, 0.48, 1.42, -0.14],
  [0, -0.62, 1.10, 0.72, -1.18, -0.26],
  [1, -1.04, 0.64, 0.66, 1.05, 0.18],
  [8, -1.24, 0.00, 0.74, -0.88, -0.16],
  [5, -1.02, -0.66, 0.48, -1.35, 0.22],
  [0, -0.58, -1.12, 0.72, 1.20, 0.20],
  [1, 0.00, -1.26, 0.64, -1.12, -0.18],
  [8, 0.60, -1.08, 0.74, -0.96, 0.14],
  [5, 1.04, -0.62, 0.48, 1.32, -0.19],
];

function finalizeGold(mb, recomputeNormals = false) {
  const g = mb.geometry();
  const count = g.attributes.position.count;
  const finish = new Float32Array(2 * count);
  const aux = g.attributes.aux;
  for (let i = 0; i < count; i++) {
    finish[2 * i] = 0;
    finish[2 * i + 1] = aux ? aux.getX(i) : 0.84;
  }
  g.setAttribute('finish', new BufferAttribute(finish, 2));
  g.deleteAttribute('aux');
  if (recomputeNormals) g.computeVertexNormals();
  return g;
}

function conformBack(piece, depth) {
  const { position: p, normal: n } = piece.attributes;
  const finish = new Float32Array(2 * p.count);
  piece.computeBoundingBox();
  const { min, max } = piece.boundingBox;
  for (let i = 0; i < p.count; i++) {
    const r = Math.hypot(p.getX(i), p.getY(i)) / radius;
    const raw = p.getZ(i);
    // Figures on the concave reverse are rotated π to face -Z:
    // -Z (min.z) is their proud sculpted front, +Z (max.z) is their rear skirt!
    const frontFace = (max.z - raw) / (max.z - min.z);
    const backMask = MathUtils.smoothstep(n.getZ(i), .24, .82);
    const d = MathUtils.lerp(.016 + depth * frontFace, -.008, backMask);
    p.setZ(i, backHeight(r) - d);
    finish[2 * i + 1] = .42 + .54 * MathUtils.smoothstep(d / depth, .04, .80);
  }
  piece.setAttribute('finish', new BufferAttribute(finish, 2));
  piece.computeVertexNormals();
  return piece;
}

function addInnerHardware(parts) {
  const mb = new MeshBuilder();
  const zBack = (x, y) => backHeight(Math.hypot(x, y) / radius);

  // 1. Sculpted bronze porpax (flat-arched hoplite arm-band with raised edge beads & central rib)
  surface(mb, (u, v, out) => {
    const x = -0.58 + 1.16 * v;
    const arch = 0.145 * Math.pow(Math.sin(Math.PI * v), 0.90);
    const baseZ = zBack(x, 0) - 0.016 - arch;
    const a = u * Math.PI * 2;
    const sy = Math.cos(a);
    const sz = Math.sin(a);
    const halfW = 0.066 + 0.014 * Math.sin(Math.PI * v);
    const edgeBead = Math.pow(Math.abs(sy), 6) * 0.008;
    const midRib = Math.exp(-Math.pow(sy / 0.22, 2)) * 0.007 * (sz < 0 ? 1 : 0);
    const halfT = 0.014 + edgeBead + midRib;
    out[0] = x;
    out[1] = sy * halfW;
    out[2] = baseZ + sz * halfT;
  }, 20, 28, {
    closedU: true,
    aux: (u, v) => {
      const a = u * Math.PI * 2;
      const sy = Math.cos(a);
      const facing = Math.sin(a) < 0 ? 1 : 0.65;
      const bead = Math.pow(Math.abs(sy), 5) * 0.16 + Math.exp(-Math.pow(sy / 0.22, 2)) * 0.14;
      return [Math.min(0.97, (0.66 + 0.22 * Math.sin(Math.PI * v) + bead) * facing), 0, 0, 0];
    },
  });

  // 2. Two ornate embossed 12-petal circular rosette anchor plates facing -Z
  //    (flip: false -> outward normal points -Z, proudly visible behind domed bronze rivets!)
  for (const s of [-1, 1]) {
    const ax = s * 0.58;
    const az = zBack(ax, 0);
    surface(mb, (u, v, out) => {
      const a = u * Math.PI * 2;
      const petal = 1.0 + 0.10 * Math.cos(a * 12);
      const r = 0.125 * v * petal;
      const dome = Math.cos(v * Math.PI * 0.5);
      const petalBump = 0.009 * (0.5 + 0.5 * Math.cos(a * 12)) * Math.sin(v * Math.PI);
      const x = ax + Math.cos(a) * r;
      const y = Math.sin(a) * r * 1.10;
      out[0] = x;
      out[1] = y;
      out[2] = zBack(x, y) - (0.010 + 0.028 * dome + petalBump);
    }, 48, 12, {
      closedU: true,
      flip: false,
      aux: (u, v) => [0.58 + 0.28 * (1 - v * 0.4) + 0.12 * Math.cos(u * Math.PI * 24), 0, 0, 0],
    });
    mb.push().translate(ax, 0, az - 0.042);
    ellipsoid(mb, 0.036, 0.036, 0.022, 12, 8, [0.97, 0, 0, 0]);
    mb.pop();
  }

  // 3. Concentric chased inner framing moldings seated flush to the concave wall
  for (const [rr, tubeR, ao] of [
    [0.34, 0.020, 0.90],
    [0.75, 0.015, 0.80],
    [radius * 0.80, 0.016, 0.78],
    [radius * 0.895, 0.024, 0.88],
  ]) {
    surface(mb, (u, v, out) => {
      const a = u * Math.PI * 2;
      const b = v * Math.PI * 2;
      const locR = rr + Math.cos(b) * tubeR;
      out[0] = Math.cos(a) * locR;
      out[1] = Math.sin(a) * locR;
      out[2] = backHeight(locR / radius) - 0.004 - Math.sin(b) * tubeR * 0.85;
    }, 64, 10, {
      closedU: true,
      flip: true,
      aux: (u, v) => [ao * (0.74 + 0.26 * Math.max(0, Math.sin(v * Math.PI * 2))), 0, 0, 0],
    });
  }

  // 4. Perimeter antilabe (twisted bronze/leather grip cord) + 4 sculpted staple loops
  const cordR = radius * 0.852;
  const cordZ = backHeight(0.852) - 0.036;
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI * 0.5 + 0.42;
    const cx = Math.cos(a) * cordR, cy = Math.sin(a) * cordR;
    tube(mb, (t, out) => {
      const span = (t - 0.5) * 0.09;
      const px = cx - Math.sin(a) * span;
      const py = cy + Math.cos(a) * span;
      out[0] = px;
      out[1] = py;
      out[2] = zBack(px, py) + 0.004 - 0.048 * Math.sin(Math.PI * t);
    }, () => 0.014, 10, 7, { aux: () => [0.92, 0, 0, 0] });
    mb.push().translate(cx, cy, zBack(cx, cy) - 0.008);
    ellipsoid(mb, 0.044, 0.044, 0.012, 10, 6, [0.84, 0, 0, 0]);
    mb.pop();
  }
  tube(mb, (t, out) => {
    const a = 0.42 + t * Math.PI * 1.5;
    const sag = 0.022 * Math.pow(Math.sin(t * Math.PI * 3), 2);
    out[0] = Math.cos(a) * cordR;
    out[1] = Math.sin(a) * cordR;
    out[2] = cordZ - sag;
  }, t => 0.019 + 0.003 * Math.sin(t * Math.PI * 36), 60, 8, {
    aux: t => [0.46 + 0.24 * Math.pow(Math.sin(t * Math.PI * 18), 2), 0, 0, 0],
  });

  parts.push(finalizeGold(mb, false));
}

// ------------------------------------------------------------------ Helpers: Phidian relief sculpture primitives
function addReliefLimb(mb, pts, radii, zAt, nT = 16, nR = 10, aoBase = 0.90) {
  const curve = new CatmullRomCurve3(pts.map(([x, y, dz]) => new Vector3(x, y, zAt(x, y) + dz)));
  const radAt = t => {
    const segs = radii.length - 1;
    const ft = Math.max(0, Math.min(segs - 1e-6, t * segs));
    const idx = Math.floor(ft);
    const local = ft - idx;
    return radii[idx] + (radii[idx + 1] - radii[idx]) * local;
  };
  const pt = new Vector3(), pa = new Vector3(), pb = new Vector3();
  surface(mb, (u, v, out) => {
    curve.getPoint(v, pt);
    curve.getPoint(Math.max(0, v - 0.02), pa);
    curve.getPoint(Math.min(1, v + 0.02), pb);
    let tx = pb.x - pa.x, ty = pb.y - pa.y;
    const tl = Math.hypot(tx, ty) || 1;
    tx /= tl; ty /= tl;
    const nx = -ty, ny = tx;
    const ang = u * Math.PI * 2;
    const endTaper = (v < 0.04 || v > 0.96) ? 0.35 : 1.0;
    const r = radAt(v) * endTaper;
    const cs = Math.cos(ang), sn = Math.sin(ang);
    out[0] = pt.x + nx * cs * r;
    out[1] = pt.y + ny * cs * r;
    out[2] = pt.z + sn * r * 0.62;
  }, nR, nT, {
    closedU: true,
    aux: (u, v) => {
      const sn = Math.sin(u * Math.PI * 2);
      return [Math.min(0.98, Math.max(0.40, aoBase * (0.60 + 0.40 * Math.max(0, sn)))), 0, 0, 0];
    },
  });
}

// Sculpted Greek relief torso & fluted tunic / cuirass skirt conforming to shield dome
function addReliefTorso(mb, cx, cy, lean, zAt, { isCuirass = false } = {}) {
  const csL = Math.cos(lean), snL = Math.sin(lean);
  const toXY = (lx, ly) => [cx + lx * csL - ly * snL, cy + lx * snL + ly * csL];
  surface(mb, (u, v, out) => {
    const a = u * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    // v=0 hem of skirt (-0.28) -> v=0.35 waist (-0.06) -> v=0.80 broad shoulders (+0.16) -> v=1.0 neck (+0.23)
    const ly = -0.28 + 0.51 * v;
    const skirtFlare = v < 0.36 ? 0.042 * Math.pow(1 - v / 0.36, 1.2) : 0;
    const shoulderSwell = Math.exp(-Math.pow((v - 0.78) / 0.18, 2)) * 0.048;
    const waistCinched = Math.exp(-Math.pow((v - 0.38) / 0.14, 2)) * 0.022;
    const cap = v < 0.05 ? Math.sin((v / 0.05) * Math.PI * 0.5)
      : v > 0.94 ? Math.sin(((1 - v) / 0.06) * Math.PI * 0.5) : 1.0;

    const halfW = (0.088 + skirtFlare + shoulderSwell - waistCinched) * cap;
    // Vertical chiton pleats / pteruges leather skirt fluting on front half (sa > 0)
    const pleatFreq = isCuirass ? 10 : 7;
    const pleatZone = isCuirass ? (v < 0.36 ? 1 : 0) : (v < 0.85 ? 1 : 0);
    const pleats = pleatZone * (sa > 0 ? 0.011 * Math.cos(ca * Math.PI * pleatFreq * 0.5) * sa : 0);
    // Muscular pectoral plates on cuirass or exomis chest
    const pecs = (v > 0.54 && v < 0.80 && sa > 0)
      ? (isCuirass ? 0.014 : 0.008) * Math.sin(((v - 0.54) / 0.26) * Math.PI) * Math.sin(Math.abs(ca) * Math.PI) * sa
      : 0;
    // Waist belt ridge at v ~ 0.38
    const belt = Math.exp(-Math.pow((v - 0.38) / 0.04, 2)) * 0.012 * Math.max(0, sa);

    const lx = ca * halfW;
    const [wx, wy] = toXY(lx, ly);
    const baseDepth = 0.044 * cap + pleats + pecs + belt;
    out[0] = wx;
    out[1] = wy;
    out[2] = zAt(wx, wy) + 0.018 + (sa > 0 ? sa * baseDepth : sa * 0.016);
  }, 24, 20, {
    closedU: true,
    flip: true,
    aux: (u, v) => {
      const a = u * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const pleatFreq = isCuirass ? 10 : 7;
      const pleatAO = (v < (isCuirass ? 0.36 : 0.85) && sa > 0) ? 0.14 * Math.cos(ca * Math.PI * pleatFreq * 0.5) : 0;
      const beltAO = Math.exp(-Math.pow((v - 0.38) / 0.04, 2)) * 0.12;
      return [Math.min(0.98, Math.max(0.38, 0.56 + 0.32 * Math.max(0, sa) + pleatAO + beltAO)), 0, 0, 0];
    },
  });
}

// Organic irregular rough-hewn Acropolis boulder in authentic Phidian relief
function addOrganicBoulder(mb, cx, cy, zBase, rx, ry, rz) {
  surface(mb, (u, v, out) => {
    const th = u * Math.PI * 2;
    const ph = v * Math.PI;
    const sx = Math.sin(ph) * Math.cos(th);
    const sy = Math.sin(ph) * Math.sin(th);
    const sz = Math.cos(ph);
    const asym = 1.0 + 0.16 * sx * sy - 0.12 * Math.max(0, -sy) + 0.10 * Math.cos(th * 3 + 0.7);
    const rock = fbm3(sx * 2.4 + 3.1, sy * 2.4 - 2.3, sz * 2.4 + 1.7, 3);
    const crag = 0.74 + 0.44 * rock + 0.08 * Math.sin(sx * 6.5 + sy * 4.2);
    const rMod = asym * crag;
    out[0] = cx + sx * rx * rMod;
    out[1] = cy + sy * ry * rMod;
    out[2] = zBase + (sz * 0.82 + 0.22) * rz * rMod;
  }, 20, 14, {
    closedU: true,
    flip: true,
    aux: (u, v) => {
      const th = u * Math.PI * 2, ph = v * Math.PI;
      const sx = Math.sin(ph) * Math.cos(th), sy = Math.sin(ph) * Math.sin(th), sz = Math.cos(ph);
      const n = fbm3(sx * 3.1 + 1.2, sy * 3.1 + 4.4, sz * 3.1, 2);
      return [Math.min(0.97, Math.max(0.40, 0.48 + 0.34 * Math.max(0, sz) + 0.22 * n)), 0, 0, 0];
    },
  });
}

function addOuterLegendDetails(parts) {
  const mb = new MeshBuilder();
  const zAt = (x, y) => height(Math.hypot(x, y) / radius);

  // 1. Sharpened stepped medallion collar & 56-bead astragal border seated flush on dome
  const collarProfile = [
    [-0.048, -0.008, 0.38],
    [-0.032, 0.022, 0.86],
    [-0.012, 0.034, 0.96],
    [0.010, 0.026, 0.92],
    [0.026, 0.008, 0.46],
    [0.046, 0.010, 0.54],
    [0.068, 0.024, 0.92],
    [0.088, 0.022, 0.88],
    [0.104, -0.006, 0.42],
  ];
  const medR = 0.595;
  surface(mb, (u, v, out) => {
    const a = u * Math.PI * 2;
    const idx = v * (collarProfile.length - 1);
    const i0 = Math.min(collarProfile.length - 2, Math.floor(idx));
    const f = idx - i0;
    const rOff = collarProfile[i0][0] + (collarProfile[i0 + 1][0] - collarProfile[i0][0]) * f;
    const dz = collarProfile[i0][1] + (collarProfile[i0 + 1][1] - collarProfile[i0][1]) * f;
    const bead = (v > 0.62 && v < 0.88) ? 0.0055 * Math.cos(a * 56) : 0;
    const rr = medR + rOff;
    const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
    out[0] = x;
    out[1] = y;
    out[2] = zAt(x, y) + dz + bead;
  }, 96, collarProfile.length - 1, {
    closedU: true,
    flip: true,
    aux: (u, v) => {
      const idx = v * (collarProfile.length - 1);
      const i0 = Math.min(collarProfile.length - 2, Math.floor(idx));
      const f = idx - i0;
      const ao = collarProfile[i0][2] + (collarProfile[i0 + 1][2] - collarProfile[i0][2]) * f;
      const bead = (v > 0.62 && v < 0.88) ? 0.08 * Math.cos(u * Math.PI * 112) : 0;
      return [Math.min(0.99, Math.max(0.32, ao + bead)), 0, 0, 0];
    },
  });

  // 2. Richly modeled Medusa surround: lush parted hair waves filling the medallion moat +
  //    12 fuller sinuous serpents with distinct sculpted viper heads + intertwined Herakles-knot under chin.
  for (const sign of [-1, 1]) {
    // 7 fuller waved classical hair locks fanning across the entire upper & side medallion moat
    for (let h = 0; h < 7; h++) {
      const baseA = 0.08 + h * 0.34;
      tube(mb, (t, out) => {
        const a = baseA + 0.18 * Math.sin(t * Math.PI * 2.1) + 0.14 * t;
        const rr = 0.22 + 0.31 * t;
        const x = sign * rr * Math.sin(a);
        const y = rr * Math.cos(a) + 0.03;
        const rootDive = t < 0.20 ? Math.pow(t / 0.20, 0.7) : 1.0;
        out[0] = x;
        out[1] = y;
        out[2] = zAt(x, y) + (0.012 + 0.072 * rootDive * (1 - 0.35 * t) + 0.022 * Math.sin(t * Math.PI));
      }, t => Math.max(0.004, 0.036 * Math.sin(Math.max(0.06, t) * Math.PI * 0.86) * (1 - 0.45 * t)), 16, 9, {
        aux: t => [0.58 + 0.34 * Math.sin(t * Math.PI * 3.5) ** 2, 0, 0, 0],
      });
    }

    // 5 outward-coiling serpents per side (10 total) filling the medallion moat with distinct viper heads
    for (let k = 0; k < 5; k++) {
      const a0 = 0.28 + k * 0.50;
      const curvePts = [];
      const steps = 24;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const rr = 0.24 + 0.32 * t;
        const wave = 0.068 * Math.sin(t * Math.PI * 2.4 + k * 1.1) * Math.sin(t * Math.PI * 0.94);
        const curl = 0.24 * Math.pow(t, 2.0) * (k % 2 ? 1 : -1);
        const aa = a0 + curl;
        const x = sign * (Math.sin(aa) * rr + Math.cos(aa) * wave);
        const y = Math.cos(aa) * rr - Math.sin(aa) * wave;
        const emerge = Math.min(1, t * 3.5);
        const dz = 0.012 + (0.056 * Math.sin(Math.pow(t, 0.85) * Math.PI) + 0.028 * Math.pow(t, 2.0)) * emerge;
        curvePts.push([x, y, zAt(x, y) + dz]);
      }
      tube(mb, (t, out) => {
        const ft = Math.min(steps - 1e-6, t * steps);
        const i0 = Math.floor(ft), f = ft - i0;
        const p0 = curvePts[i0], p1 = curvePts[i0 + 1];
        out[0] = p0[0] + (p1[0] - p0[0]) * f;
        out[1] = p0[1] + (p1[1] - p0[1]) * f;
        out[2] = p0[2] + (p1[2] - p0[2]) * f;
      }, t => {
        if (t < 0.06) return 0.020 + 0.018 * (t / 0.06);
        if (t > 0.78) {
          const h = (t - 0.78) / 0.22;
          // Distinct broad triangular viper head tapering sharply to pointed snout
          const jawFlare = Math.sin(Math.pow(h, 0.58) * Math.PI);
          return Math.max(0.002, 0.016 * (1 - h) + 0.024 * jawFlare);
        }
        return 0.038 * (1 - 0.48 * Math.pow((t - 0.06) / 0.72, 1.05));
      }, 26, 10, {
        aux: (t, j) => {
          const scales = 0.10 * Math.sin(t * Math.PI * 32);
          const dorsal = 0.18 * Math.pow(Math.sin(j * Math.PI), 2);
          const headGlow = t > 0.78 ? 0.18 : 0;
          return [Math.min(0.99, Math.max(0.38, 0.58 + 0.18 * t + scales + dorsal + headGlow)), 0, 0, 0];
        },
      });
    }

    // Paired intertwined Herakles-knot serpents beneath Medusa's chin:
    // emerge invisibly from behind her upper jaw, sweep beneath chin, cross twice in a knot,
    // and lift twin flared viper heads outward framing her lower cheeks!
    {
      const knotCurve = new CatmullRomCurve3([
        new Vector3(sign * 0.26, -0.02, zAt(sign * 0.26, -0.02) - 0.006),
        new Vector3(sign * 0.34, -0.24, zAt(sign * 0.34, -0.24) + 0.044),
        new Vector3(sign * 0.12, -0.45, zAt(sign * 0.12, -0.45) + 0.058 + (sign > 0 ? 0.014 : 0)),
        new Vector3(-sign * 0.08, -0.47, zAt(-sign * 0.08, -0.47) + 0.060 + (sign < 0 ? 0.014 : 0)),
        new Vector3(-sign * 0.26, -0.41, zAt(-sign * 0.26, -0.41) + 0.068),
        new Vector3(-sign * 0.36, -0.34, zAt(-sign * 0.36, -0.34) + 0.072),
      ]);
      const kp = new Vector3();
      tube(mb, (t, out) => {
        knotCurve.getPoint(t, kp);
        out[0] = kp.x; out[1] = kp.y; out[2] = kp.z;
      }, t => {
        if (t < 0.08) return 0.018 + 0.018 * (t / 0.08);
        if (t > 0.80) {
          const h = (t - 0.80) / 0.20;
          return Math.max(0.002, 0.015 * (1 - h) + 0.024 * Math.sin(Math.pow(h, 0.58) * Math.PI));
        }
        return 0.036 * (1 - 0.36 * t);
      }, 28, 10, {
        aux: (t, j) => [Math.min(0.98, 0.62 + 0.18 * Math.pow(Math.sin(j * Math.PI), 2) + 0.08 * Math.sin(t * Math.PI * 26) + (t > 0.80 ? 0.16 : 0)), 0, 0, 0],
      });
    }
  }

  // 3. Framed outer rim bead & rocky ground-ring framing the Amazonomachy field
  const rimBead = new TorusGeometry(radius * 0.935, 0.022, 8, 72).translate(0, 0, zAt(radius * 0.935, 0) + 0.013);
  mb.merge(rimBead, null, [0.92, 0, 0, 0]);
  const groundR = radius * 0.865;
  const groundRing = new TorusGeometry(groundR, 0.014, 6, 72).translate(0, 0, zAt(groundR, 0) + 0.008);
  mb.merge(groundRing, null, [0.68, 0, 0, 0]);

  // 4. COHESIVE PHIDIAS RELIEF (lower-left of Medusa; Plutarch, Pericles 31.4):
  //    Single complete sculpted 2-armed bald bearded sculptor in belted exomis tunic,
  //    striding legs planted firmly on the rocky ground, hoisting an irregular Acropolis boulder!
  {
    const cx = -0.32, cy = -1.16;
    const zHead = zAt(cx, cy + 0.24) + 0.032;

    // Belted Greek craftsman's exomis tunic & muscular torso
    addReliefTorso(mb, cx, cy, 0.06, zAt, { isCuirass: false });

    // Two strong striding legs planted firmly toward the shield's rocky ground
    addReliefLimb(mb, [
      [cx - 0.055, cy - 0.22, 0.034],
      [cx - 0.105, cy - 0.36, 0.044],
      [cx - 0.145, cy - 0.50, 0.040],
      [cx - 0.185, cy - 0.53, 0.034],
    ], [0.046, 0.036, 0.026, 0.022], zAt, 16, 10, 0.88);
    addReliefLimb(mb, [
      [cx + 0.055, cy - 0.22, 0.034],
      [cx + 0.088, cy - 0.37, 0.044],
      [cx + 0.115, cy - 0.51, 0.040],
      [cx + 0.160, cy - 0.53, 0.034],
    ], [0.046, 0.036, 0.026, 0.022], zAt, 16, 10, 0.90);

    // Single anatomical bald sculptor's head + brow + cohesive classical beard
    mb.push().translate(cx + 0.004, cy + 0.265, zHead + 0.020);
    ellipsoid(mb, 0.058, 0.072, 0.042, 14, 10, (u, v) => [0.78 + 0.20 * Math.sin(v * Math.PI), 0, 0, 0]);
    mb.pop();
    mb.push().translate(cx + 0.012, cy + 0.255, zHead + 0.054);
    ellipsoid(mb, 0.012, 0.018, 0.012, 8, 5, [0.96, 0, 0, 0]);
    mb.pop();
    mb.push().translate(cx + 0.006, cy + 0.202, zHead + 0.028);
    ellipsoid(mb, 0.044, 0.044, 0.026, 12, 8, (u, v) => [0.66 + 0.20 * Math.sin(u * Math.PI * 10) ** 2, 0, 0, 0]);
    mb.pop();

    // Two asymmetric muscular arms seamlessly rooted in Phidias's shoulders hoisting the boulder
    addReliefLimb(mb, [
      [cx - 0.075, cy + 0.130, 0.036], // left shoulder rooted into torso
      [cx - 0.182, cy + 0.240, 0.052], // left elbow braced wide
      [cx - 0.152, cy + 0.375, 0.060], // left forearm
      [cx - 0.080, cy + 0.445, 0.062], // left hand gripping boulder underside
    ], [0.042, 0.032, 0.025, 0.026], zAt, 16, 10, 0.90);
    addReliefLimb(mb, [
      [cx + 0.075, cy + 0.135, 0.036], // right shoulder rooted into torso
      [cx + 0.172, cy + 0.255, 0.052], // right elbow raised slightly higher
      [cx + 0.138, cy + 0.388, 0.060], // right forearm
      [cx + 0.062, cy + 0.448, 0.062], // right hand clasping boulder
    ], [0.042, 0.032, 0.025, 0.026], zAt, 16, 10, 0.92);

    // Organic irregular rough-hewn Acropolis boulder hoisted cleanly overhead
    addOrganicBoulder(mb, cx - 0.010, cy + 0.505, zAt(cx - 0.010, cy + 0.505) + 0.044, 0.144, 0.106, 0.056);
  }

  // 5. COHESIVE PERICLES RELIEF (lower-right of Medusa; Plutarch, Pericles 31.4):
  //    Single complete 2-armed Athenian strategos in muscle cuirass & pteruges skirt,
  //    striding legs, pushed-back crested Corinthian helmet, left arm braced naturally at waist,
  //    and SINGLE right arm crossing obliquely across his lower face gripping his bronze spear!
  {
    const cx = 0.33, cy = -1.10;
    const zHead = zAt(cx, cy + 0.27) + 0.032;

    // Sculpted Greek muscle cuirass & fluted pteruges leather skirt
    addReliefTorso(mb, cx, cy, -0.07, zAt, { isCuirass: true });

    // Two dynamic striding warrior legs
    addReliefLimb(mb, [
      [cx - 0.050, cy - 0.22, 0.034],
      [cx - 0.095, cy - 0.38, 0.046],
      [cx - 0.138, cy - 0.52, 0.040],
      [cx - 0.180, cy - 0.54, 0.034],
    ], [0.046, 0.036, 0.026, 0.022], zAt, 16, 10, 0.88);
    addReliefLimb(mb, [
      [cx + 0.052, cy - 0.21, 0.034],
      [cx + 0.105, cy - 0.36, 0.046],
      [cx + 0.132, cy - 0.51, 0.040],
      [cx + 0.175, cy - 0.53, 0.034],
    ], [0.046, 0.036, 0.026, 0.022], zAt, 16, 10, 0.90);

    // Classical strategos face + pushed-back crested Corinthian helmet
    mb.push().translate(cx + 0.015, cy + 0.255, zHead + 0.016);
    ellipsoid(mb, 0.052, 0.064, 0.038, 12, 8, [0.88, 0, 0, 0]);
    mb.pop();
    mb.push().translate(cx + 0.020, cy + 0.310, zHead + 0.024);
    mb.rotateZ(-0.14);
    ellipsoid(mb, 0.060, 0.074, 0.046, 14, 10, [0.95, 0, 0, 0]);
    mb.pop();
    // Helmet visor brow rim
    tube(mb, (t, out) => {
      const a = (t - 0.5) * Math.PI * 0.95;
      const px = cx + 0.020 + Math.sin(a) * 0.056;
      const py = cy + 0.296 + Math.cos(a) * 0.026;
      out[0] = px;
      out[1] = py;
      out[2] = zAt(px, py) + 0.064 + 0.012 * Math.cos(a);
    }, () => 0.012, 10, 6, { aux: () => [0.98, 0, 0, 0] });
    // Sweeping Corinthian helmet horsehair plume
    tube(mb, (t, out) => {
      const a = -0.35 + t * 2.55;
      const px = cx + 0.005 + Math.cos(a) * 0.094;
      const py = cy + 0.340 + Math.sin(a) * 0.088 - 0.04 * t * t;
      out[0] = px;
      out[1] = py;
      out[2] = zAt(px, py) + 0.046 + 0.014 * Math.sin(t * Math.PI);
    }, t => 0.024 * Math.sin(Math.max(0.08, t) * Math.PI * 0.88) + 0.005, 16, 8, {
      aux: t => [0.74 + 0.22 * Math.sin(t * Math.PI * 5) ** 2, 0, 0, 0],
    });

    // Left arm seamlessly rooted in cuirass shoulder resting downward at waist
    addReliefLimb(mb, [
      [cx - 0.072, cy + 0.135, 0.036],
      [cx - 0.130, cy + 0.025, 0.046],
      [cx - 0.108, cy - 0.085, 0.048],
    ], [0.040, 0.030, 0.024], zAt, 12, 8, 0.84);

    // SINGLE anatomical right arm sweeping across his lower face/chin, fist gripping the spear!
    const fistX = cx + 0.005, fistY = cy + 0.230;
    addReliefLimb(mb, [
      [cx + 0.078, cy + 0.140, 0.038], // right shoulder rooted in cuirass
      [cx + 0.172, cy + 0.085, 0.054], // muscular bent elbow
      [cx + 0.095, cy + 0.170, 0.072], // curved forearm crossing chest/jaw
      [fistX,      fistY,      0.082], // clenched fist veiling lower face & gripping spear
    ], [0.042, 0.032, 0.028, 0.028], zAt, 16, 10, 0.94);
    // Sculpted clenched knuckles wrapped snugly around the spear shaft
    mb.push().translate(fistX, fistY, zAt(fistX, fistY) + 0.086);
    ellipsoid(mb, 0.028, 0.024, 0.024, 10, 7, [0.97, 0, 0, 0]);
    mb.pop();

    // Slender bronze spear passing directly through Pericles's clenched fist!
    const sp0 = [fistX - 0.25, fistY - 0.23];
    const sp1 = [fistX + 0.36, fistY + 0.34];
    const sdx = sp1[0] - sp0[0], sdy = sp1[1] - sp0[1];
    const sLen = Math.hypot(sdx, sdy);
    const ux = sdx / sLen, uy = sdy / sLen;
    const px = -uy, py = ux;

    tube(mb, (t, out) => {
      const x = sp0[0] + sdx * t;
      const y = sp0[1] + sdy * t;
      out[0] = x;
      out[1] = y;
      out[2] = zAt(x, y) + 0.084;
    }, t => 0.0105 * (1 - 0.15 * t), 16, 7, {
      aux: () => [0.95, 0, 0, 0],
    });

    // Razor-crisp 4-faceted bronze leaf spearhead
    const tipBaseX = sp1[0], tipBaseY = sp1[1];
    const bladeLen = 0.115;
    const tipX = tipBaseX + ux * bladeLen, tipY = tipBaseY + uy * bladeLen;
    const shX = tipBaseX + ux * (bladeLen * 0.26), shY = tipBaseY + uy * (bladeLen * 0.26);
    const hw = 0.024;
    const zB = zAt(tipBaseX, tipBaseY) + 0.084;
    const zS = zAt(shX, shY) + 0.094;
    const zT = zAt(tipX, tipY) + 0.084;
    const pBase = [tipBaseX, tipBaseY, zB];
    const pMid = [shX, shY, zS + 0.012];
    const pL = [shX + px * hw, shY + py * hw, zS - 0.004];
    const pR = [shX - px * hw, shY - py * hw, zS - 0.004];
    const pTip = [tipX, tipY, zT];
    mb.triP(pBase, pR, pMid, [0.96, 0, 0, 0]);
    mb.triP(pBase, pMid, pL, [0.88, 0, 0, 0]);
    mb.triP(pMid, pR, pTip, [0.99, 0, 0, 0]);
    mb.triP(pMid, pTip, pL, [0.90, 0, 0, 0]);
  }

  parts.push(finalizeGold(mb, false));
}

function conform(piece, depth = 0) {
  const { position: p, normal: n } = piece.attributes;
  const finish = new Float32Array(2 * p.count);
  if (depth) piece.computeBoundingBox();
  for (let i = 0; i < p.count; i++) {
    const r = Math.hypot(p.getX(i), p.getY(i)) / radius;
    let d = p.getZ(i), light;
    if (depth) {
      const { min, max } = piece.boundingBox;
      const frontFace = (d - min.z) / (max.z - min.z);
      const backMask = MathUtils.smoothstep(-n.getZ(i), .17, .76);
      d = MathUtils.lerp(.012 + depth * frontFace, -.012, backMask);
      light = .41 + .56 * MathUtils.smoothstep(d / depth, .01, .77);
    } else {
      light = piece.attributes.finish.getY(i);
      d = Math.max(d, -0.052);
    }
    p.setZ(i, height(r) + d);
    finish[2 * i + 1] = light;
  }
  piece.setAttribute('finish', new BufferAttribute(finish, 2));
  piece.computeVertexNormals();
  return piece;
}

export function athenaRoundel(cast, figures) {
  const tilt = .174, yaw = .733, s = Math.sin(yaw), c = Math.cos(yaw), e = Math.sin(tilt), d = Math.cos(tilt);
  const frame = new Matrix4().makeBasis(
    new Vector3(s, 0, -c), new Vector3(c * e, d, s * e), new Vector3(c * d, -e, s * d)
  ).setPosition(2.405, radius * d + .003, .253);
  const field = new LatheGeometry(outline, 112).rotateX(Math.PI / 2);
  field.deleteAttribute('uv');
  const { position, normal } = field.attributes;
  const finish = new Float32Array(2 * position.count);
  for (let i = 0; i < position.count; i++) {
    const r = Math.hypot(position.getX(i), position.getY(i)) / radius;
    const v = normal.getZ(i);
    const isBack = v < -0.25;
    const backBand = 0.04 * Math.sin(r * Math.PI * 10);
    const face = isBack
      ? .26 + .05 * (1 + v) + backBand - .07 * MathUtils.smoothstep(r, .82, .92)
      : .54 + .046 * v - .113 * MathUtils.smoothstep(r, .91, .95);
    const rim = .76 + .206 * Math.abs(v);
    finish[2 * i + 1] = Math.max(.14, MathUtils.lerp(face, rim, MathUtils.smoothstep(r, .95, .963)));
  }
  field.setAttribute('finish', new BufferAttribute(finish, 2));
  const parts = [field], face = gorgoneion(cast, { snakes: false });
  if (face) parts.push(conform(face.scale(2.68, 2.68, 1.72).translate(0, 0, .014)));
  for (const [id, x, y, h, turn, lean] of composition) {
    const piece = figures[id].clone().rotateY(turn);
    piece.computeBoundingBox();
    const size = piece.boundingBox.getSize(new Vector3());
    piece.center().scale(h / size.y, h / size.y, h / size.y);
    piece.rotateZ(lean).translate(x, y, 0);
    piece.computeVertexNormals();
    parts.push(conform(piece, .029 + .061 * h));
  }
  for (const [id, x, y, h, turn, lean] of innerGigantomachy) {
    const piece = figures[id].clone().rotateY(turn + Math.PI);
    piece.computeBoundingBox();
    const size = piece.boundingBox.getSize(new Vector3());
    piece.center().scale(h / size.y, h / size.y, h / size.y);
    piece.rotateZ(lean).translate(x, y, 0);
    piece.computeVertexNormals();
    parts.push(conformBack(piece, .042 + .068 * h));
  }
  addOuterLegendDetails(parts);
  addInnerHardware(parts);
  return mergeGeometries(parts).applyMatrix4(frame);
}
