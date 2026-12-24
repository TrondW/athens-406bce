// Reconstructed Phidian regalia for Athena Parthenos in cast-local metres
// (feet at y = 0, facing +Z, Athena's left = +X). All additions here are
// conjectural restorations grounded in literary and iconographic testimony
// rather than surviving fragments of the lost 438/7 BCE cult image:
//   - Spear (dory): Pausanias 1.24.5-7; upright beside her left shoulder/shield.
//   - Triple-crested helmet superstructure (central sphinx + flanking Pegasoi
//     + sweeping combed horsehair crests): Pausanias 1.24.5; Varvakeion
//     statuette (Athens NM 129), Aspasios gem, and Athenian tetradrachms.
//   - Draped chiton half-sleeve folds masking the pinched left elbow join
//     left by lowering the Giustiniani substitute's forearm.
import {
  BufferAttribute,
  CatmullRomCurve3,
  LatheGeometry,
  Matrix4,
  Quaternion,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MeshBuilder, ellipsoid, surface, tube } from './geom.js';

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

function finalizeGoldBuilder(mb, recomputeNormals = false) {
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
  if (recomputeNormals) g.computeVertexNormals();
  return g;
}

// ------------------------------------------------------------------ Spear (dory)
export function athenaSpear() {
  const base = new Vector3(2.05, 0.0, -0.58);
  const top = new Vector3(1.74, 10.65, -0.18);
  const axis = new Vector3().subVectors(top, base);
  const len = axis.length();
  const dir = axis.clone().normalize();

  const parts = [];

  // 1. Grounded 4-faceted pyramidal bronze sauroter (butt-spike, 0.00 .. 0.56 m)
  {
    const mb = new MeshBuilder();
    const sRows = 8;
    const corners = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    const rAt = t => 0.009 + 0.036 * Math.pow(t, 0.86);
    for (let f = 0; f < 4; f++) {
      const [ax, az] = corners[f];
      const [bx, bz] = corners[(f + 1) % 4];
      const fBase = mb.count;
      const nx = (ax + bx) * 0.7071, nz = (az + bz) * 0.7071;
      for (let i = 0; i <= sRows; i++) {
        const t = i / sRows;
        const y = 0.56 * t;
        const r = rAt(t);
        const aoA = 0.44 + 0.36 * t + (f % 2 ? 0.04 : -0.04);
        mb.v(ax * r, y, az * r, nx, -0.06, nz, [aoA, 0, 0, 0]);
        mb.v(bx * r, y, bz * r, nx, -0.06, nz, [aoA + 0.05, 0, 0, 0]);
        if (i > 0) {
          const p0 = fBase + (i - 1) * 2;
          const c0 = fBase + i * 2;
          // Outward-facing CCW winding around +Y (ax,az -> bx,bz goes CCW around +Y)
          mb.t(p0, c0 + 1, p0 + 1);
          mb.t(p0, c0, c0 + 1);
        }
      }
    }
    const c0 = mb.v(0, 0, 0, 0, -1, 0, [0.30, 0, 0, 0]);
    const r0 = rAt(0);
    const ring = corners.map(([cx, cz]) => mb.v(cx * r0, 0, cz * r0, 0, -1, 0, [0.36, 0, 0, 0]));
    for (let f = 0; f < 4; f++) mb.t(c0, ring[(f + 1) % 4], ring[f]);
    parts.push(finalizeGoldBuilder(mb, false));
  }

  // Turned gilt collar transition above the sauroter (0.55 .. 0.76 m)
  const collarProfile = [
    new Vector2(0.040, 0.55),
    new Vector2(0.060, 0.575),
    new Vector2(0.066, 0.605),
    new Vector2(0.052, 0.635),
    new Vector2(0.060, 0.665),
    new Vector2(0.056, 0.695),
    new Vector2(0.047, 0.76),
  ];
  appendIndexed(parts, new LatheGeometry(collarProfile, 24), 0, (p, n, i) => {
    const y = p.getY(i);
    return y < 0.62 ? 0.90 : 0.78 + 0.14 * Math.sin((y - 0.62) * 30);
  });

  // 2. Main slender shaft with classical entasis & dark burnished bronze/ash patina
  const shaftEnd = len - 0.94;
  const shaftProfile = [];
  const segs = 18;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const y = 0.74 + (shaftEnd - 0.74) * t;
    const r = 0.045 * (1 - 0.17 * t) + 0.006 * Math.sin(Math.PI * t);
    shaftProfile.push(new Vector2(r, y));
  }
  appendIndexed(parts, new LatheGeometry(shaftProfile, 20), 0, (p, n, i) => {
    const y = p.getY(i);
    return 0.40 + 0.07 * Math.sin(y * 1.9);
  });

  // 3. Sculpted leather & gilt-wire grip binding (4.30 .. 5.24 m)
  for (const gy of [4.29, 5.25]) {
    const guard = new LatheGeometry([
      new Vector2(0.046, gy - 0.035),
      new Vector2(0.062, gy - 0.012),
      new Vector2(0.064, gy + 0.012),
      new Vector2(0.048, gy + 0.035),
    ], 22);
    appendIndexed(parts, guard, 0, 0.96);
  }
  for (let k = 0; k < 13; k++) {
    const y = 4.35 + k * 0.070;
    const ring = new TorusGeometry(0.049, 0.0115, 10, 22).rotateX(Math.PI / 2).translate(0, y, 0);
    appendIndexed(parts, ring, 0, k % 2 ? 0.30 : 0.92);
  }

  // 4. Decorative turned gilt ferrule bands along the shaft
  for (const y of [2.15, 6.48, 8.38]) {
    const fProfile = [
      new Vector2(0.042, y - 0.09),
      new Vector2(0.056, y - 0.075),
      new Vector2(0.052, y - 0.045),
      new Vector2(0.058, y),
      new Vector2(0.052, y + 0.045),
      new Vector2(0.056, y + 0.075),
      new Vector2(0.041, y + 0.09),
    ];
    appendIndexed(parts, new LatheGeometry(fProfile, 24), 0, 0.95);
  }

  // 5. Crisp tapered bronze spearhead socket with twin astragal rings
  const socketProfile = [
    new Vector2(0.037, shaftEnd - 0.08),
    new Vector2(0.056, shaftEnd - 0.05),
    new Vector2(0.062, shaftEnd - 0.02),
    new Vector2(0.050, shaftEnd + 0.015),
    new Vector2(0.058, shaftEnd + 0.04),
    new Vector2(0.052, shaftEnd + 0.14),
    new Vector2(0.042, shaftEnd + 0.22),
  ];
  appendIndexed(parts, new LatheGeometry(socketProfile, 24), 0, (p, n, i) => {
    const y = p.getY(i);
    return y < shaftEnd + 0.05 ? 0.96 : 0.84;
  });

  // 6. Razor-sharp faceted leaf-shaped bronze spearhead blade (shaftEnd + 0.20 .. len)
  {
    const bladeY0 = shaftEnd + 0.20;
    const bladeH = len - bladeY0;
    const mb = new MeshBuilder();
    const rows = 20;
    const profileAt = t => {
      const y = bladeY0 + bladeH * t;
      const w = t < 0.24
        ? 0.036 + 0.088 * Math.sin((t / 0.24) * Math.PI * 0.5)
        : 0.124 * Math.pow(1 - (t - 0.24) / 0.76, 1.24);
      const thick = 0.036 * Math.pow(1 - t, 0.88) + 0.0025;
      return { y, hw: Math.max(0.0015, w), th: thick };
    };
    const facets = [
      { mSign: +1, eSign: +1, aoM: 0.99, aoE: 0.92 },
      { mSign: +1, eSign: -1, aoM: 0.98, aoE: 0.84 },
      { mSign: -1, eSign: -1, aoM: 0.92, aoE: 0.76 },
      { mSign: -1, eSign: +1, aoM: 0.94, aoE: 0.80 },
    ];
    for (const fc of facets) {
      const baseId = mb.count;
      for (let i = 0; i <= rows; i++) {
        const t = i / rows;
        const { y, hw, th } = profileAt(t);
        const midX = fc.eSign * hw * 0.52;
        const midZ = fc.mSign * th * 0.40;
        const nLen = Math.hypot(th, hw) || 1;
        const nx = fc.eSign * (th / nLen);
        const nz = fc.mSign * (hw / nLen);
        const tipGlow = 0.04 * t;
        mb.v(0, y, fc.mSign * th, nx * 0.85, 0.04, nz, [Math.min(1, fc.aoM + tipGlow), 0, 0, 0]);
        mb.v(midX, y, midZ, nx, 0.05, nz, [fc.aoE - 0.08 + tipGlow, 0, 0, 0]);
        mb.v(fc.eSign * hw, y, 0, nx, 0.05, nz * 0.65, [Math.min(1, fc.aoE + 0.08 + tipGlow), 0, 0, 0]);
        if (i > 0) {
          const p0 = baseId + (i - 1) * 3;
          const c0 = baseId + i * 3;
          const flip = (fc.mSign * fc.eSign) < 0;
          for (let k = 0; k < 2; k++) {
            if (!flip) {
              mb.t(p0 + k, p0 + k + 1, c0 + k + 1);
              mb.t(p0 + k, c0 + k + 1, c0 + k);
            } else {
              mb.t(p0 + k, c0 + k + 1, p0 + k + 1);
              mb.t(p0 + k, c0 + k, c0 + k + 1);
            }
          }
        }
      }
    }
    parts.push(finalizeGoldBuilder(mb, false));
  }

  const spear = mergeGeometries(parts);
  const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir);
  const frame = new Matrix4().makeRotationFromQuaternion(q).setPosition(base);
  spear.applyMatrix4(frame);
  return spear;
}

// ------------------------------------------------------------------ Helper: solid sculpted feathered wing
// Two overlapping continuous curved 3D airfoil feather shells with 11 crisp
// carved primary flight feathers, sharp scalloped tips, and recessed quill grooves.
function addSculptedWing(mb, side, ox, oy, oz, scale = 1, sweepBack = 1.0) {
  const tiers = [
    // Primary sweeping classical sickle flight-feather fan
    { len: 0.42 * scale * sweepBack, height: 0.34 * scale, chord: 0.178 * scale, thick: 0.026 * scale, out: 0.078 * scale, nFeathers: 11, aoBase: 0.58, yOff: 0 },
    // Upper overlapping secondary covert feather mantle
    { len: 0.25 * scale * sweepBack, height: 0.20 * scale, chord: 0.108 * scale, thick: 0.022 * scale, out: 0.092 * scale, nFeathers: 8, aoBase: 0.70, yOff: 0.024 * scale },
  ];

  for (const tier of tiers) {
    surface(mb, (u, v, out) => {
      const ang = v * Math.PI * 2;
      const c = 0.5 * (1 - Math.cos(ang));      // 0 = leading edge, 1 = trailing edge
      const faceSign = Math.sin(ang);
      const featherPhase = u * tier.nFeathers * Math.PI * 2;
      // Sharp V-grooved barb channels and distinctly notched feather tips
      const rawWave = 0.5 + 0.5 * Math.cos(featherPhase);
      const quillRib = Math.pow(rawWave, 0.52);
      const tipNotch = Math.pow(rawWave, 1.4);
      const scallop = 1.0 + 0.18 * Math.pow(c, 1.9) * (tipNotch - 0.38) * Math.sin(Math.PI * u);

      const arch = Math.sin(u * Math.PI * 0.78);
      const tipCurl = Math.pow(u, 2.0);
      const rootBlend = Math.min(1, u * 4.5);
      const sx = ox + side * (0.022 * scale + tier.out * (0.30 + 0.85 * Math.sin(u * Math.PI * 0.74)));
      const sy = oy + tier.yOff + tier.height * (0.16 * u + 0.84 * Math.pow(u, 1.32)) + 0.040 * scale * arch;
      const sz = oz - tier.len * (0.90 * u + 0.12 * tipCurl);

      const chordW = tier.chord * (0.58 + 0.50 * Math.sin(Math.pow(u, 0.72) * Math.PI * 0.88)) * (1 - 0.50 * Math.pow(u, 2.6)) * scallop;
      const localThick = tier.thick * (1 - 0.68 * u) * (1 - 0.64 * c) * rootBlend;
      const ribRelief = 0.0085 * scale * (quillRib - 0.42) * c * (1 - 0.30 * u);

      out[0] = sx + side * ((localThick + ribRelief) * faceSign + 0.018 * scale * c * (1 - u));
      out[1] = sy - chordW * c * (0.86 - 0.20 * u);
      out[2] = sz - chordW * c * 0.30;
    }, 44, 18, {
      closedU: false,
      flip: side > 0,
      aux: (u, v) => {
        const ang = v * Math.PI * 2;
        const c = 0.5 * (1 - Math.cos(ang));
        const quill = Math.pow(0.5 + 0.5 * Math.cos(u * tier.nFeathers * Math.PI * 2), 0.65);
        const outer = Math.sin(ang) >= 0 ? 1 : 0.76;
        const ao = Math.min(0.98, Math.max(0.32, (tier.aoBase + 0.22 * u + 0.24 * (quill - 0.35) * c - 0.06 * (1 - c)) * outer));
        return [ao, 0, 0, 0];
      },
    });
  }
}

// ------------------------------------------------------------------ Helper: unified anatomical seated Sphinx
export function addSphinx(mb, ox, oy, oz, scale = 1) {
  // 1. Seamless feline torso -> proud deep chest -> graceful upright neck
  //    (terminates smoothly inside the cranium base at y=0.315 so the dedicated
  //    forward-gazing classical female head joins invisibly with zero upward beak tilt!)
  const spinePts = [
    new Vector3(0, 0.058, -0.185), // rear haunch
    new Vector3(0, 0.084, -0.075), // tucked loin
    new Vector3(0, 0.136,  0.058), // ribcage
    new Vector3(0, 0.186,  0.142), // proud feline chest
    new Vector3(0, 0.258,  0.162), // graceful upright neck
    new Vector3(0, 0.322,  0.168), // upper neck seated inside cranium
  ];
  const spineCurve = new CatmullRomCurve3(spinePts);
  const pt = new Vector3(), tan = new Vector3(), nUp = new Vector3(), nSide = new Vector3(1, 0, 0);

  surface(mb, (u, v, out) => {
    const a = u * Math.PI * 2;
    const cs = Math.cos(a), sn = Math.sin(a);
    spineCurve.getPoint(v, pt);
    spineCurve.getTangent(v, tan).normalize();
    nUp.crossVectors(tan, nSide).normalize();

    const haunch = Math.exp(-Math.pow((v - 0.18) / 0.20, 2));
    const chest  = Math.exp(-Math.pow((v - 0.58) / 0.22, 2));
    const neck   = Math.max(0, (v - 0.68) / 0.32);

    const endCap = v < 0.05 ? Math.sin((v / 0.05) * Math.PI * 0.5)
      : v > 0.94 ? Math.sin(((1 - v) / 0.06) * Math.PI * 0.5) : 1.0;

    const rx = (0.044 + 0.044 * haunch + 0.040 * chest - 0.014 * neck) * endCap;
    const ry = (0.046 + 0.036 * haunch + 0.044 * chest - 0.012 * neck) * endCap;
    const flatBelly = (v < 0.42 && sn < 0) ? sn * 0.58 : sn;

    out[0] = ox + (pt.x + cs * rx) * scale;
    out[1] = oy + (pt.y + flatBelly * ry * nUp.y) * scale;
    out[2] = oz + (pt.z + flatBelly * ry * nUp.z) * scale;
  }, 24, 28, {
    closedU: true,
    flip: false,
    aux: (u, v) => {
      const sn = Math.sin(u * Math.PI * 2);
      const lit = v > 0.70 ? Math.max(0, -sn) : Math.max(0, sn);
      return [Math.min(0.97, 0.62 + 0.22 * lit + 0.12 * v), 0, 0, 0];
    },
  });

  // 2. Dedicated upright, serenely forward-gazing (+Z) classical Greek female head:
  //    horizontal brow, gently recessed eye sockets, straight vertical Greek nose bridge,
  //    subtle lips & rounded chin — all clearly BELOW the royal crescent diadem!
  const hy = oy + 0.355 * scale;
  const hz = oz + 0.172 * scale;
  surface(mb, (u, v, out) => {
    const th = u * Math.PI * 2; // th=0 -> +Z (straight forward face!), th=pi/2 -> +X (left cheek)
    const ph = v * Math.PI;     // ph=0 -> chin (-Y), ph=pi/2 -> eyes/nose, ph=pi -> crown (+Y)
    const sinP = Math.sin(ph), cosP = Math.cos(ph);
    const sx = sinP * Math.sin(th);
    const sy = -cosP;
    const sz = sinP * Math.cos(th);

    // Classical oval proportions: gently narrower jaw/chin (sy < 0), fuller cranium (sy > 0)
    const jawTaper = sy < 0 ? 1.0 + 0.24 * sy : 1.0;
    let rx = 0.055 * jawTaper;
    let ry = 0.068;
    let rz = 0.060 * (sy < -0.2 ? 0.94 : 1.0);

    // Classical facial sculpting strictly on the forward face (sz > 0.3)
    const faceMask = Math.max(0, (sz - 0.25) / 0.75);
    // Horizontal brow ridge at sy ~ +0.28
    const brow = faceMask * Math.exp(-Math.pow((sy - 0.28) / 0.11, 2)) * Math.exp(-Math.pow(sx / 0.65, 2)) * 0.0085;
    // Gently recessed classical eye sockets at sy ~ +0.12, sx ~ ±0.32
    const eyeL = Math.exp(-Math.pow((sx - 0.32) / 0.18, 2)) * Math.exp(-Math.pow((sy - 0.12) / 0.12, 2));
    const eyeR = Math.exp(-Math.pow((sx + 0.32) / 0.18, 2)) * Math.exp(-Math.pow((sy - 0.12) / 0.12, 2));
    const eyes = -faceMask * (eyeL + eyeR) * 0.0065;
    // Straight vertical classical Greek nose bridge (sy in [-0.18, +0.26]) projecting straight +Z
    const noseV = (sy > -0.20 && sy < 0.28) ? Math.sin(((sy + 0.20) / 0.48) * Math.PI * 0.85) : 0;
    const nose = faceMask * Math.exp(-Math.pow(sx / 0.15, 2)) * noseV * 0.0135;
    // Subtle sculpted upper/lower lips at sy ~ -0.36
    const lips = faceMask * Math.exp(-Math.pow((sy + 0.36) / 0.08, 2)) * Math.exp(-Math.pow(sx / 0.28, 2)) * 0.0055;
    // Serene rounded chin at sy ~ -0.66
    const chin = faceMask * Math.exp(-Math.pow((sy + 0.66) / 0.16, 2)) * Math.exp(-Math.pow(sx / 0.32, 2)) * 0.0075;

    out[0] = ox + sx * rx * scale;
    out[1] = hy + sy * ry * scale;
    out[2] = hz + (sz * rz + brow + eyes + nose + lips + chin) * scale;
  }, 28, 22, {
    closedU: true,
    flip: false,
    aux: (u, v) => {
      const th = u * Math.PI * 2, ph = v * Math.PI;
      const sx = Math.sin(ph) * Math.sin(th), sy = -Math.cos(ph), sz = Math.sin(ph) * Math.cos(th);
      const eyeShadow = sz > 0.3 ? (Math.exp(-Math.pow((Math.abs(sx) - 0.32) / 0.18, 2)) * Math.exp(-Math.pow((sy - 0.12) / 0.12, 2))) * 0.18 : 0;
      const ao = 0.72 + 0.24 * Math.max(0, sz) - eyeShadow;
      return [Math.min(0.98, Math.max(0.48, ao)), 0, 0, 0];
    },
  });

  // Classical swept wavy hair rolls framing temples into nape chignon + royal crescent diadem
  for (const s of [-1, 1]) {
    tube(mb, (t, out) => {
      const a = t * Math.PI * 0.94;
      out[0] = ox + s * (0.014 + 0.052 * Math.sin(a)) * scale;
      out[1] = hy + (0.052 - 0.068 * t + 0.009 * Math.sin(t * Math.PI * 3)) * scale;
      out[2] = hz + (0.030 - 0.100 * t) * scale;
    }, t => (0.021 - 0.004 * t + 0.003 * Math.sin(t * Math.PI * 5)) * scale, 12, 7, {
      aux: t => [0.76 + 0.18 * Math.sin(t * Math.PI * 5) ** 2, 0, 0, 0],
    });
  }
  mb.push().translate(ox, hy - 0.012 * scale, hz - 0.062 * scale);
  ellipsoid(mb, 0.034 * scale, 0.028 * scale, 0.028 * scale, 10, 7, [0.76, 0, 0, 0]);
  mb.pop();
  // Royal gilded crescent stephane (diadem) crowning high on the forehead cleanly ABOVE the brow
  tube(mb, (t, out) => {
    const a = (t - 0.5) * Math.PI * 1.02;
    out[0] = ox + Math.sin(a) * 0.056 * scale;
    out[1] = hy + (0.050 + 0.028 * Math.cos(a)) * scale;
    out[2] = hz + (0.006 + Math.cos(a) * 0.048) * scale;
  }, t => (0.009 + 0.011 * Math.sin(Math.PI * t)) * scale, 12, 6, {
    aux: () => [0.98, 0, 0, 0],
  });

  // 3. Seated haunches, sculpted curved forelegs & feline paws resting flat on plinth
  for (const s of [-1, 1]) {
    mb.push().translate(ox + s * 0.066 * scale, oy + 0.066 * scale, oz - 0.108 * scale);
    mb.rotateX(0.32).rotateY(s * 0.18);
    ellipsoid(mb, 0.036 * scale, 0.058 * scale, 0.078 * scale, 10, 8, [0.74, 0, 0, 0]);
    mb.pop();
    tube(mb, (t, out) => {
      out[0] = ox + s * (0.072 - 0.006 * t) * scale;
      out[1] = oy + (0.020 + 0.008 * Math.sin(Math.PI * t)) * scale;
      out[2] = oz + (-0.125 + 0.125 * t) * scale;
    }, t => (0.024 - 0.004 * t) * scale, 8, 7, { aux: () => [0.72, 0, 0, 0] });

    // Smooth curved feline foreleg emerging seamlessly from shoulder into paw
    const legCurve = new CatmullRomCurve3([
      new Vector3(ox + s * 0.058 * scale, oy + 0.185 * scale, oz + 0.125 * scale),
      new Vector3(ox + s * 0.056 * scale, oy + 0.115 * scale, oz + 0.162 * scale),
      new Vector3(ox + s * 0.052 * scale, oy + 0.042 * scale, oz + 0.175 * scale),
      new Vector3(ox + s * 0.052 * scale, oy + 0.014 * scale, oz + 0.212 * scale),
    ]);
    const lp = new Vector3();
    tube(mb, (t, out) => {
      legCurve.getPoint(t, lp);
      out[0] = lp.x; out[1] = lp.y; out[2] = lp.z;
    }, t => (0.032 - 0.011 * t + 0.006 * Math.pow(t, 4)) * scale, 12, 8, {
      aux: t => [0.72 + 0.20 * (1 - t * 0.6), 0, 0, 0],
    });
    for (let toe = -1; toe <= 1; toe++) {
      mb.push().translate(ox + (s * 0.052 + toe * 0.011) * scale, oy + 0.011 * scale, oz + 0.228 * scale);
      ellipsoid(mb, 0.009 * scale, 0.010 * scale, 0.015 * scale, 6, 5, [0.88, 0, 0, 0]);
      mb.pop();
    }
  }

  // 4. Curled lion tail sweeping neatly around the right haunch
  tube(mb, (t, out) => {
    const a = t * Math.PI * 1.15;
    out[0] = ox + (0.01 + 0.088 * Math.sin(a)) * scale;
    out[1] = oy + (0.052 * (1 - t) + 0.018 + 0.016 * Math.sin(t * Math.PI)) * scale;
    out[2] = oz + (-0.185 - 0.038 * Math.sin(t * Math.PI * 0.6) + 0.105 * t) * scale;
  }, t => (0.013 * (1 - 0.35 * t) + 0.008 * Math.pow(t, 4)) * scale, 12, 6, {
    aux: () => [0.76, 0, 0, 0],
  });

  // 5. Paired solid curved layered feathered wings embracing the central crest
  for (const s of [-1, 1]) {
    addSculptedWing(mb, s, ox + s * 0.044 * scale, oy + 0.195 * scale, oz + 0.035 * scale, scale * 1.08, 1.06);
  }
}

// ------------------------------------------------------------------ Helper: unified anatomical winged Pegasos
export function addPegasos(mb, scale = 1, side = 1) {
  // 1. Unified seamless lofted equine body -> arched Parthenon neck -> horse head -> tapered closed muzzle
  const horseSpine = [
    new Vector3(0, 0.072, -0.175), // croup
    new Vector3(0, 0.095, -0.040), // barrel torso
    new Vector3(0, 0.145,  0.105), // chest / withers
    new Vector3(0, 0.245,  0.175), // arched equine neck
    new Vector3(0, 0.335,  0.198), // equine poll / cranium
    new Vector3(0, 0.305,  0.268), // nasal bridge
    new Vector3(0, 0.262,  0.312), // tapered rounded horse muzzle tip
  ];
  const spine = new CatmullRomCurve3(horseSpine);
  const pt = new Vector3(), tan = new Vector3(), nUp = new Vector3(), nSide = new Vector3();

  surface(mb, (u, v, out) => {
    const a = u * Math.PI * 2;
    const cs = Math.cos(a), sn = Math.sin(a);
    spine.getPoint(v, pt);
    spine.getTangent(v, tan).normalize();
    nSide.set(1, 0, 0);
    nUp.crossVectors(tan, nSide).normalize();

    const croup = Math.exp(-Math.pow((v - 0.14) / 0.16, 2));
    const chest = Math.exp(-Math.pow((v - 0.38) / 0.16, 2));
    const neck  = Math.exp(-Math.pow((v - 0.60) / 0.12, 2));
    const jaw   = Math.exp(-Math.pow((v - 0.74) / 0.09, 2));
    const muzzle = Math.max(0, (v - 0.74) / 0.26);

    const endCap = v < 0.04 ? Math.sin((v / 0.04) * Math.PI * 0.5)
      : v > 0.94 ? Math.sin(((1 - v) / 0.06) * Math.PI * 0.5) : 1.0;

    const rx = (0.036 + 0.038 * croup + 0.036 * chest + 0.008 * neck + 0.010 * jaw - 0.018 * muzzle) * endCap;
    const ry = (0.040 + 0.034 * croup + 0.044 * chest + 0.018 * neck + 0.016 * jaw - 0.022 * muzzle) * endCap;
    // Slight jowl flare underneath the horse head (sn < 0 near v ~ 0.74)
    const jowl = jaw * (sn < 0 ? 0.014 * (-sn) : 0);

    out[0] = (pt.x + cs * rx) * scale;
    out[1] = (pt.y + (sn * ry - jowl) * nUp.y) * scale;
    out[2] = (pt.z + (sn * ry - jowl) * nUp.z) * scale;
  }, 20, 36, {
    closedU: true,
    // Verified outward winding: (nSide, nUp, tan) right-handed -> flip: false faces OUTWARD!
    flip: false,
    aux: (u, v) => [Math.min(0.97, 0.62 + 0.20 * Math.max(0, Math.sin(u * Math.PI * 2)) + 0.15 * v), 0, 0, 0],
  });

  // 2. Sculpted crested equine mane ridge along arched neck
  tube(mb, (t, out) => {
    out[0] = 0;
    out[1] = (0.185 + 0.168 * t + 0.022 * Math.sin(Math.PI * t)) * scale;
    out[2] = (0.088 + 0.082 * t - 0.022 * Math.sin(Math.PI * t)) * scale;
  }, t => (0.017 * Math.sin(Math.max(0.08, t) * Math.PI * 0.88) + 0.004) * scale, 10, 6, {
    aux: t => [0.58 + 0.30 * Math.sin(t * Math.PI * 6) ** 2, 0, 0, 0],
  });

  // 3. Twin crisp pointed equine ears atop the poll
  for (const es of [-1, 1]) {
    tube(mb, (t, out) => {
      out[0] = es * (0.020 + 0.010 * t) * scale;
      out[1] = (0.352 + 0.048 * t) * scale;
      out[2] = (0.186 + 0.016 * t) * scale;
    }, t => Math.max(0.002, (0.012 * (1 - 0.82 * t)) * scale), 5, 5, {
      aux: () => [0.95, 0, 0, 0],
    });
  }

  // 4. Smooth S-curved articulated prancing equine forelegs (zero 90° L-pipe bends!)
  for (const ls of [-1, 1]) {
    const stride = ls === side ? 0.036 : -0.012;
    const foreleg = new CatmullRomCurve3([
      new Vector3(ls * 0.044 * scale, 0.145 * scale, 0.108 * scale),                 // shoulder
      new Vector3(ls * 0.044 * scale, 0.128 * scale, (0.182 + stride * 0.5) * scale), // forearm
      new Vector3(ls * 0.044 * scale, 0.104 * scale, (0.228 + stride) * scale),       // curved knee
      new Vector3(ls * 0.044 * scale, 0.052 * scale, (0.212 + stride) * scale),       // cannon bone
      new Vector3(ls * 0.044 * scale, 0.018 * scale, (0.194 + stride) * scale),       // fetlock & hoof
    ]);
    const fp = new Vector3();
    tube(mb, (t, out) => {
      foreleg.getPoint(t, fp);
      out[0] = fp.x; out[1] = fp.y; out[2] = fp.z;
    }, t => {
      const knee = 0.003 * Math.exp(-Math.pow((t - 0.52) / 0.10, 2));
      const hoof = 0.005 * Math.pow(t, 6);
      return (0.026 - 0.012 * t + knee + hoof) * scale;
    }, 16, 8, {
      aux: t => [0.76 + 0.16 * (1 - t), 0, 0, 0],
    });

    // Muscular hind haunch anchored solidly into helmet dome
    mb.push().translate(ls * 0.048 * scale, 0.068 * scale, -0.105 * scale);
    mb.rotateX(0.35);
    ellipsoid(mb, 0.034 * scale, 0.052 * scale, 0.068 * scale, 10, 7, [0.74, 0, 0, 0]);
    mb.pop();
    tube(mb, (t, out) => {
      out[0] = ls * 0.050 * scale;
      out[1] = (0.036 * (1 - t) + 0.004) * scale;
      out[2] = (-0.132 + 0.102 * t) * scale;
    }, t => (0.021 - 0.004 * t) * scale, 7, 6, { aux: () => [0.70, 0, 0, 0] });

    // 5. Paired solid sculpted layered feathered wings hugging the helmet sides
    const wingScale = ls === side ? 0.90 : 0.72;
    addSculptedWing(mb, ls, ls * 0.036 * scale, 0.165 * scale, 0.028 * scale, scale * wingScale, 0.95);
  }
}

// ------------------------------------------------------------------ Helper: crisp combed-hair horsehair crest
// Smooth classical crescent outer silhouette (zero melted taffy blobs!) with
// tight, fine, high-frequency combed directional horsehair ridging and a slim
// sculpted lophos saddle rail tucked cleanly behind the wing roots.
function addOrganicCrest(mb, ox, baseY, baseZ, radiusZ, radiusY, thickness, dropBack, nAlong = 88, startA = 0.54) {
  const endA = Math.PI + dropBack;

  // 1. Slim sculpted gilded bronze lophos crest-holder saddle rail
  const rHoldRatio = 0.54;
  const holdStart = startA + 0.08;
  const holdEnd = Math.PI + 0.10;
  tube(mb, (t, out) => {
    const a = holdStart + (holdEnd - holdStart) * t;
    out[0] = ox;
    out[1] = baseY + Math.sin(a) * radiusY * rHoldRatio;
    out[2] = baseZ + Math.cos(a) * radiusZ * rHoldRatio;
  }, t => thickness * (0.28 + 0.09 * Math.sin(Math.PI * t)), 32, 10, {
    aux: () => [0.95, 0, 0, 0],
  });
  // Curved bronze scroll bracket tucked strictly rearward between the wing roots (invisible from front!)
  tube(mb, (t, out) => {
    out[0] = ox;
    out[1] = baseY + (0.04 + (radiusY * rHoldRatio * 0.94 - 0.04) * t);
    out[2] = baseZ - 0.16 * (1 - 0.55 * t) - 0.05 * Math.sin(t * Math.PI);
  }, t => thickness * (0.30 - 0.08 * t), 10, 8, {
    aux: () => [0.78, 0, 0, 0],
  });

  // 2. Smooth pure crescent volume with tight directional combed-hair micro-fluting
  const smoothstep = (e0, e1, x) => {
    const k = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return k * k * (3 - 2 * k);
  };
  surface(mb, (u, v, out) => {
    const a = startA + (endA - startA) * v;
    const cosA = Math.cos(a), sinA = Math.sin(a);

    // Pure smooth crescent envelope (zero silhouette lumps!)
    const frontEase = smoothstep(0.0, 0.16, v);
    const tailFade = 1.0 - smoothstep(0.66, 1.0, v);
    const env = frontEase * tailFade;
    const tailDrop = a > Math.PI ? 0.24 * Math.pow(a - Math.PI, 1.32) : 0;
    const tailFlareZ = a > Math.PI ? 1.0 + 0.09 * (a - Math.PI) : 1.0;

    const yIn = baseY + radiusY * rHoldRatio * sinA - tailDrop * 0.68;
    const zIn = baseZ + radiusZ * rHoldRatio * cosA * tailFlareZ;

    const plumeH = 0.46 * (0.10 + 0.90 * env);
    const rOutY = radiusY * (rHoldRatio + plumeH);
    const rOutZ = radiusZ * (rHoldRatio + plumeH) * tailFlareZ;
    const yOut = baseY + rOutY * sinA - tailDrop;
    const zOut = baseZ + rOutZ * cosA;

    const ang = u * Math.PI * 2;
    const s = 0.5 * (1 - Math.cos(ang)); // 0 at lophos root, 1 at outer crest ridge
    const sideSign = Math.sin(ang);

    // Clean sleek teardrop profile + fine directional combed-horsehair grooves
    const tear = Math.pow(Math.sin(Math.max(0.002, s) * Math.PI * 0.92), 0.72) * (1 - 0.64 * s);
    // High-frequency radial combed strands sweeping outward along the plume fan
    const radialComb = 0.055 * Math.sin(v * 136.0 + s * 4.0) * Math.sin(s * Math.PI);
    const fineFlow = 0.032 * Math.sin(s * 34.0);
    const halfT = thickness * (0.24 + 0.76 * env) * (tear * (1 + radialComb + fineFlow) + 0.035 * (1 - s) * env);

    const py = yIn + (yOut - yIn) * s;
    const pz = zIn + (zOut - zIn) * s;

    out[0] = ox + sideSign * halfT;
    out[1] = py;
    out[2] = pz;
  }, 26, nAlong, {
    closedU: true,
    flip: true,
    aux: (u, v) => {
      const ang = u * Math.PI * 2;
      const s = 0.5 * (1 - Math.cos(ang));
      // Crisp high-frequency combed horsehair light/shadow striations
      const comb = 0.5 + 0.5 * Math.sin(v * 136.0 + s * 4.0);
      const flow = 0.5 + 0.5 * Math.sin(s * 34.0);
      const ao = 0.42 + 0.34 * s + 0.16 * comb * Math.sin(s * Math.PI) + 0.08 * flow;
      return [Math.min(0.98, Math.max(0.34, ao)), 0, 0, 0];
    },
  });
}

// ------------------------------------------------------------------ Triple-crested helmet superstructure
export function athenaHelmetCrests() {
  const mb = new MeshBuilder();

  // 1. Low, chased & fluted Phidian pedestal saddle (~38% shorter exposed wall,
  //    decorated with 24 crisp vertical classical flutes, a bold mid-band torus/astragal
  //    collar, and stepped cornice deck at y = +0.140 -> world 10.060 m; the tiny scan
  //    stub peak at 10.107 m sits cleanly buried inside the seated Sphinx's solid belly!).
  surface(mb, (u, v, out) => {
    const a = u * Math.PI * 2;
    const cs = Math.cos(a), sn = Math.sin(a);
    const sx = Math.sign(cs) * Math.pow(Math.abs(cs), 0.74);
    const sz = Math.sign(sn) * Math.pow(Math.abs(sn), 0.74);
    let rx, rz, y;
    if (v < 0.58) {
      const t = v / 0.58;
      // Shorter flared fluted classical pedestal with a bold mid-band torus ring (t ~ 0.48)
      const flange = Math.pow(1 - t, 1.5) * 0.038;
      const midTorus = Math.exp(-Math.pow((t - 0.48) / 0.14, 2)) * 0.015;
      // 24 subtle crisp vertical classical flutes carved along the pedestal wall
      const fluteMask = Math.sin(t * Math.PI) * (1 - midTorus / 0.016);
      const flute = 0.0055 * Math.cos(a * 24) * fluteMask;
      rx = 0.124 + flange + midTorus + flute;
      rz = 0.246 + flange * 1.08 + midTorus + flute;
      y = -0.075 + 0.155 * t - 0.042 * (1 - t) * (sx * sx * 0.72 + sz * sz * 0.28);
    } else if (v < 0.86) {
      const t = (v - 0.58) / 0.28;
      // Crisp stepped Greek astragal + beaded ovolo + cornice molding
      const mold = 0.015 * Math.sin(t * Math.PI * 2.5) + 0.010 * t;
      const bead = (t > 0.22 && t < 0.52) ? 0.005 * Math.cos(a * 32) : 0;
      rx = 0.122 + mold + bead;
      rz = 0.244 + mold * 1.06 + bead;
      y = 0.080 + 0.060 * t;
    } else {
      const t = (v - 0.86) / 0.14;
      rx = 0.132 * (1 - t);
      rz = 0.254 * (1 - t);
      y = 0.140;
    }
    out[0] = sx * rx;
    out[1] = y;
    out[2] = sz * rz - 0.015;
  }, 72, 24, {
    closedU: true,
    flip: true,
    aux: (u, v) => {
      if (v < 0.58) {
        const t = v / 0.58;
        const midGlow = Math.exp(-Math.pow((t - 0.48) / 0.14, 2)) * 0.22;
        const fluteAO = 0.14 * Math.cos(u * Math.PI * 48) * Math.sin(t * Math.PI);
        return [Math.min(0.98, Math.max(0.38, 0.66 + 0.16 * t + midGlow + fluteAO)), 0, 0, 0];
      }
      const t = Math.min(1, (v - 0.58) / 0.28);
      const moldShadow = v < 0.86 ? 0.18 * Math.sin(t * Math.PI * 2.5) : 0;
      const beadShadow = (v > 0.64 && v < 0.73) ? 0.08 * Math.cos(u * Math.PI * 64) : 0;
      return [Math.min(0.98, Math.max(0.42, (v > 0.82 ? 0.92 : 0.74 + 0.16 * t) + moldShadow + beadShadow)), 0, 0, 0];
    },
  });

  // 2. Central seated Sphinx on the lower fluted plinth deck (y = 0.140 -> world 10.060 m;
  //    her solid seated belly encloses the 10.107 m scan stub cleanly with zero poke-through!)
  addSphinx(mb, 0, 0.140, 0.00, 1.0);

  // 3. Tall sweeping central combed horsehair crest rising cleanly ABOVE & BEHIND the Sphinx's diadem
  //    (startA = 0.72 lifts the front plume curl cleanly above her diadem so her face reads unobstructed!)
  addOrganicCrest(mb, 0, 0.27, -0.10, 0.68, 0.81, 0.064, 0.64, 88, 0.72);

  // 4. Flanking winged Pegasoi & lateral crests seated snugly into the curved helmet temples
  for (const s of [-1, 1]) {
    mb.push();
    // Sink the viewer-left Pegasos (s=-1) slightly deeper inward to match the left dome slope
    // so zero console tab peeks out beneath her belly!
    const latX = s < 0 ? -0.178 : 0.192;
    const latY = s < 0 ? -0.245 : -0.225;
    mb.translate(latX, latY, -0.05);
    mb.rotateZ(-s * 0.20);

    // Compact dome-hugging mount fillet tucked strictly beneath the horse's barrel
    surface(mb, (u, v, out) => {
      const a = u * Math.PI * 2;
      const cs = Math.cos(a), sn = Math.sin(a);
      let rx, rz, y, xShift;
      if (v < 0.72) {
        const t = v / 0.72;
        rx = 0.048 - 0.006 * t;
        rz = 0.142 - 0.018 * t;
        y = -0.13 + 0.13 * t;
        xShift = -s * 0.062 * (1 - t);
      } else {
        const t = (v - 0.72) / 0.28;
        rx = 0.042 * (1 - t);
        rz = 0.124 * (1 - t);
        y = 0.0;
        xShift = 0;
      }
      out[0] = cs * rx + xShift;
      out[1] = y;
      out[2] = sn * rz - 0.015;
    }, 20, 12, {
      closedU: true,
      flip: true,
      aux: (u, v) => [0.64 + 0.28 * v, 0, 0, 0],
    });

    addPegasos(mb, 0.84, s);
    addOrganicCrest(mb, 0, 0.15, -0.10, 0.50, 0.62, 0.046, 0.52, 68, 0.58);
    mb.pop();
  }

  const g = finalizeGoldBuilder(mb, false);
  const frame = new Matrix4()
    .makeRotationY(0.32)
    .setPosition(-0.03, 9.92, 0.31);
  g.applyMatrix4(frame);
  return g;
}

// ------------------------------------------------------------------ Helper: swept draped Ionic chiton sleeve
// Builds a continuous, outward-wound double-walled draped golden chiton sleeve
// flowing seamlessly from Athena's real collarbone/shoulder socket down over the
// deltoid & upper arm (benchmark: Alan LeQuire's Nashville Athena Parthenos),
// with deep classical pleats, pinched cloth dimples around delicate flattened
// gilded rosette fibula clasps, and a flared rolled cloth hem.
function addSweptChitonSleeve(mb, spinePts, radiusFn, opts = {}) {
  const {
    side = 1,            // +1 = Athena's left (+X), -1 = Athena's right (-X)
    nAlong = 38,
    nAround = 92,
    foldAngles = [0.16, 0.82, 1.48, 2.18, 2.94, 3.74, 4.56, 5.36],
    foldDepths = [0.026, 0.020, 0.030, 0.022, 0.028, 0.020, 0.026, 0.022],
    foldWidths = [0.42, 0.36, 0.46, 0.40, 0.44, 0.36, 0.42, 0.38],
    clasps = [],         // t values along spine where flattened rosette fibula buttons pin the outer crest
    hemSagFn = () => 0,
    innerBridgeFn = () => 0,
    hemFlare = 0.028,    // clean outward bell flare near hem so cloth never clips the arm!
  } = opts;

  const curve = new CatmullRomCurve3(spinePts);
  const pt = new Vector3(), tan = new Vector3(), fwd = new Vector3(), outVec = new Vector3();
  const claspAng = side > 0 ? 0.08 : Math.PI - 0.08; // outer shoulder crest angle in (outVec, fwd)

  function drapeProfile(a, t) {
    let disp = 0, aoSum = 0;
    const twist = a + 0.14 * side * t * Math.sin(a - 0.3);
    for (let k = 0; k < foldAngles.length; k++) {
      let d = twist - foldAngles[k];
      d = Math.atan2(Math.sin(d), Math.cos(d));
      const u = d / foldWidths[k];
      if (Math.abs(u) < Math.PI) {
        const wave = 0.5 * (1 + Math.cos(u));
        // Sharper, deeper shadow valleys matching the carved peplos folds
        const ridge = Math.pow(wave, 1.25);
        disp += foldDepths[k] * (ridge - 0.30);
        aoSum += ridge * (foldDepths[k] / 0.030);
      }
    }
    // Subtle radial cloth pinch right around each fibula clasp + soft cascading ripples below each pin
    let claspPinch = 0, claspAO = 0;
    let dAng = a - claspAng;
    dAng = Math.atan2(Math.sin(dAng), Math.cos(dAng));
    for (const tc of clasps) {
      const dt = t - tc;
      // Tight concave cloth dimple directly under the clasp button
      const dimple = Math.exp(-Math.pow(dt / 0.055, 2) - Math.pow(dAng / 0.24, 2));
      claspPinch -= 0.016 * dimple;
      claspAO -= 0.30 * dimple;
      // Soft radiating drapery ripples fanning downward/outward from the pin
      if (dt > -0.02 && dt < 0.22) {
        const fan = Math.exp(-Math.pow((dt - 0.08) / 0.09, 2)) * Math.exp(-Math.pow(dAng / 0.85, 2));
        const ripple = Math.cos(dAng * 9.0) * fan;
        claspPinch += 0.007 * ripple;
        claspAO += 0.10 * ripple;
      }
    }
    const fine = 0.004 * Math.sin(a * 7 + 0.7) + 0.003 * Math.cos(a * 14 - t * 1.1);
    const amp = 0.65 + 0.35 * Math.pow(t, 0.72);
    return {
      disp: (disp + fine) * amp + claspPinch,
      aoFactor: Math.min(1, Math.max(0, aoSum + claspAO)),
    };
  }

  surface(mb, (u, v, out) => {
    const a = u * Math.PI * 2;
    const cs = Math.cos(a), sn = Math.sin(a);

    let t, radWall;
    if (v <= 0.76) {
      t = v / 0.76;
      radWall = 1.0;
    } else if (v <= 0.87) {
      // Soft rolled folded-cloth hem selvedge (~1.4 cm rounded turn-under)
      const q = (v - 0.76) / 0.11;
      t = 1.0 + 0.018 * Math.sin(q * Math.PI);
      radWall = 1.0 - 0.13 * (1 - Math.cos(q * Math.PI * 0.5));
    } else {
      // Dark shadowed inner sleeve lining receding cleanly up inside the hem
      const q = (v - 0.87) / 0.13;
      t = 1.0 - 0.26 * q;
      radWall = 0.87 - 0.22 * q;
    }

    const tClamped = Math.max(0, Math.min(1, t));
    curve.getPoint(tClamped, pt);
    curve.getTangent(tClamped, tan).normalize();
    fwd.set(0, 0, 1).addScaledVector(tan, -tan.z).normalize();
    outVec.crossVectors(fwd, tan).normalize();

    const { disp } = drapeProfile(a, tClamped);
    const [rxBase, rzBase] = radiusFn(tClamped, cs * side, sn);
    const bridge = innerBridgeFn(tClamped, cs * side, sn);
    // Clean bell flare over the lower 22% of the sleeve so hem troughs stay cleanly proud of the arm
    const flare = tClamped > 0.76 ? hemFlare * Math.pow((tClamped - 0.76) / 0.24, 1.35) : 0;
    const foldAmp = v > 0.87 ? 0.20 : 1.0;
    const rOut = (rxBase + bridge + flare + disp * foldAmp) * radWall;
    const rFwd = (rzBase + flare + disp * foldAmp) * radWall;

    const axialShift = (hemSagFn(tClamped, cs * side, sn) + disp * 0.32 * Math.pow(tClamped, 1.4)) * (v > 0.87 ? 0.4 : 1.0);
    pt.addScaledVector(tan, axialShift)
      .addScaledVector(outVec, cs * rOut)
      .addScaledVector(fwd, sn * rFwd);

    out[0] = pt.x;
    out[1] = pt.y;
    out[2] = pt.z;
  }, nAround, nAlong, {
    closedU: true,
    flip: false,
    aux: (u, v) => {
      if (v > 0.87) return [0.18 + 0.08 * (1 - (v - 0.87) / 0.13), 0, 0, 0];
      const a = u * Math.PI * 2;
      const t = Math.min(1, v / 0.76);
      const { aoFactor } = drapeProfile(a, t);
      const hemRoll = v > 0.76 ? 0.88 : 1.0;
      // Deep burnished shadow troughs matching the carved golden peplos folds
      const ao = (0.18 + 0.78 * Math.pow(aoFactor, 0.76) + 0.04 * t) * hemRoll;
      return [Math.min(0.98, Math.max(0.18, ao)), 0, 0, 0];
    },
  });

  // Delicate flattened gilded rosette fibula button clasps nestled cleanly inside each pinched dimple
  for (const tc of clasps) {
    curve.getPoint(tc, pt);
    curve.getTangent(tc, tan).normalize();
    fwd.set(0, 0, 1).addScaledVector(tan, -tan.z).normalize();
    outVec.crossVectors(fwd, tan).normalize();
    const [rxBase] = radiusFn(tc, 1, 0);
    const pinPos = pt.clone()
      .addScaledVector(outVec, side * (rxBase - 0.004))
      .addScaledVector(fwd, 0.018);
    // Orient button flat against the sleeve outer normal (outVec * side)
    const btnNormal = outVec.clone().multiplyScalar(side);
    const btnQ = new Quaternion().setFromUnitVectors(new Vector3(1, 0, 0), btnNormal);
    const btnMat = new Matrix4().makeRotationFromQuaternion(btnQ).setPosition(pinPos);
    mb.push().apply(btnMat);
    // Flattened rosette button disc (0.012 thick × 0.025 radius) + tiny central jewel boss
    ellipsoid(mb, 0.012, 0.025, 0.025, 14, 8, [0.94, 0, 0, 0]);
    mb.translate(0.008, 0, 0);
    ellipsoid(mb, 0.007, 0.010, 0.010, 10, 6, [0.99, 0, 0, 0]);
    mb.pop();
  }
}

// ------------------------------------------------------------------ Attached Arms & Draped Chiton Shoulders
export function athenaSleeveCuffs() {
  const goldMb = new MeshBuilder();

  // ---- 1. RIGHT SHOULDER: De-pauldroned, closely fitted draped Ionic chiton short sleeve (-X) ----
  // Hugs Athena's real deltoid tightly (~38% less mid-deltoid swell than n9 -> zero pauldron
  // ballooning in back-arms!), tucks its rear/upper flange smoothly INTO the back peplos folds
  // to close the exposed rear ivory patch, and flares softly down to y=6.54 clear of the bicep!
  const rightSpine = [
    new Vector3(-0.88, 7.32, -0.28), // tucked flush inside collarbone & back peplos
    new Vector3(-1.18, 7.06, -0.25), // closely hugging real deltoid curve (zero pauldron!)
    new Vector3(-1.38, 6.80, -0.20), // enclosing the outer octagonal deltoid corner
    new Vector3(-1.49, 6.54, -0.14), // clean flared hem clearing bicep right above armlet
  ];
  addSweptChitonSleeve(goldMb, rightSpine, (t, outSide, sn) => {
    // Sleek, closely fitted deltoid contour (~38% less radial ballooning!)
    const deltoidCurve = Math.sin(Math.pow(t, 0.70) * Math.PI * 0.85);
    const rx = 0.145 + 0.054 * deltoidCurve + 0.016 * t;
    const rz = 0.188 + 0.052 * deltoidCurve + 0.014 * t;
    // Tailored outer deltoid cover + deeper rear tuck (-sn) closing the rear ivory gap in right-side!
    const bumpCover = 0.034 * Math.max(0, outSide) * Math.sin(Math.pow(t, 0.85) * Math.PI);
    const rearTuck = 0.068 * Math.max(0, -sn) * (1 - 0.18 * t);
    return [rx + bumpCover, rz + rearTuck];
  }, {
    side: -1,
    nAlong: 36,
    nAround: 92,
    clasps: [0.36, 0.58, 0.78],
    hemFlare: 0.028,
    hemSagFn: (t, outSide, sn) => (-0.016 * sn + 0.016 * outSide) * Math.pow(t, 1.4),
    innerBridgeFn: (t, outSide, sn) => (0.062 * Math.max(0, -outSide) + 0.045 * Math.max(0, -sn)) * (1 - 0.45 * t),
  });

  // ---- 2. LEFT SHOULDER: Draped Ionic chiton short sleeve (+X, symmetric with right!) ----
  // Flows flush from Athena's real left collarbone/shoulder socket (1.06, 7.44, 0.18)
  // down and slightly BACK (-Z) along the real anatomical humerus to mid-bicep (y=6.34),
  // symmetric in classical Ionic chiton length with her right shoulder sleeve!
  const leftSpine = [
    new Vector3(1.04, 7.45, 0.18), // flush inside real left collarbone/shoulder socket
    new Vector3(1.48, 7.12, 0.14), // natural rounded anatomical left deltoid
    new Vector3(1.76, 6.72, 0.12), // upper bicep descending slightly back (-Z)
    new Vector3(1.92, 6.34, 0.09), // clean flared mid-bicep hem clearing the ivory humerus
  ];
  addSweptChitonSleeve(goldMb, leftSpine, (t, outSide, sn) => {
    // Closely fitted classical deltoid-to-bicep chiton sleeve with invisible top shoulder blend
    const topBlend = Math.min(1, t / 0.24);
    const sTop = topBlend * topBlend * (3 - 2 * topBlend);
    const deltoid = Math.sin(Math.pow(t, 0.72) * Math.PI * 0.85);
    const rx = (0.115 + 0.060 * sTop) + 0.056 * deltoid + 0.015 * t;
    const rz = (0.140 + 0.065 * sTop) + 0.052 * deltoid + 0.013 * t;
    const outerClear = 0.022 * Math.max(0, outSide) * Math.sin(t * Math.PI);
    return [rx + outerClear, rz];
  }, {
    side: +1,
    nAlong: 36,
    nAround: 92,
    clasps: [0.34, 0.56, 0.76],
    hemFlare: 0.036,
    hemSagFn: (t, outSide, sn) => (-0.016 * sn + 0.018 * outSide) * Math.pow(t, 1.4),
    innerBridgeFn: (t, outSide, sn) => (0.110 * Math.max(0, -outSide) + 0.065 * Math.max(0, -sn)) * (1 - 0.45 * t),
  });

  // ---- 3. BIOMECHANICALLY TRUE IVORY LEFT ARM CURVE (shared with wrist bangle & wrist loft) ----
  // Upper arm descends down & slightly BACK to the real elbow apex (2.08, 5.92, 0.07)
  // (pointy olecranon at the BACK -Z, cubital fold at the FRONT +Z!), then bends ~38° FORWARD
  // along the forearm straight into the lofted wrist neck inside the golden wrist bangle!
  const armCurve = new CatmullRomCurve3([
    new Vector3(1.86, 6.52, 0.11), // lower bicep rooted deep inside the golden chiton sleeve
    new Vector3(1.98, 6.20, 0.08), // bare ivory lower bicep emerging cleanly from sleeve hem
    new Vector3(2.08, 5.92, 0.07), // REAL ELBOW APEX (behind shoulder-to-wrist plane! Δz < 0)
    new Vector3(2.16, 5.58, 0.34), // muscular upper forearm bending FORWARD (+Z)
    new Vector3(2.248, 5.245, 0.645), // exact center of golden wrist bangle & wrist-neck loft!
    new Vector3(2.295, 5.06, 0.725), // smoothly tapered end seated deep inside the lofted wrist!
  ]);

  // ---- 4. LEFT WRIST BRACELET: Matching sculpted golden cuff bangle seated at armCurve(0.80) ----
  // Encloses the join between the forearm and the lofted wrist neck seamlessly all 360°
  // while staying completely clear of the 5 downward fingertip test rays (z <= 0.81 < 0.832)!
  {
    const wPos = armCurve.getPoint(0.80);
    const wDir = armCurve.getTangent(0.80).normalize();
    const wQ = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), wDir);
    const bangleProfile = [
      new Vector2(0.146, -0.074),
      new Vector2(0.194, -0.056),
      new Vector2(0.184, -0.028),
      new Vector2(0.200,  0.000),
      new Vector2(0.184,  0.028),
      new Vector2(0.194,  0.056),
      new Vector2(0.146,  0.074),
    ];
    const bangle = new LatheGeometry(bangleProfile, 40).applyQuaternion(wQ).translate(wPos.x, wPos.y, wPos.z);
    bangle.deleteAttribute('uv');
    bangle.computeVertexNormals();
    goldMb.merge(bangle, null, [0.94, 0, 0, 0]);
  }

  const goldGeo = finalizeGoldBuilder(goldMb, true);

  const ivoryMb = new MeshBuilder();
  const fPt = new Vector3(), fTan = new Vector3(), fFwd = new Vector3(), fOut = new Vector3();
  surface(ivoryMb, (u, v, out) => {
    const a = u * Math.PI * 2;
    const cs = Math.cos(a), sn = Math.sin(a); // cs = +out (+X), sn = +fwd (+Z)
    armCurve.getPoint(v, fPt);
    armCurve.getTangent(v, fTan).normalize();
    fFwd.set(0, 0, 1).addScaledVector(fTan, -fTan.z).normalize();
    fOut.crossVectors(fFwd, fTan).normalize();

    // True classical human arm contour:
    //   v=0.00..0.35: muscular lower bicep (0.172 m -> 0.165 m)
    //   v=0.40: anatomical elbow joint (subtle back olecranon point at sn < 0, subtle front crease at sn > 0)
    //   v=0.56: brachioradialis upper-forearm fullness (0.172 m)
    //   v=0.80: classical wrist (0.152 m) matching wristTarget right inside golden bangle
    //   v=0.88..1.00: smooth taper tucked invisibly inside the lofted wrist neck!
    const elbowZone = Math.exp(-Math.pow((v - 0.40) / 0.09, 2));
    const forearmMuscle = Math.exp(-Math.pow((v - 0.56) / 0.16, 2)) * 0.018;
    const olecranon = elbowZone * Math.max(0, -sn) * 0.022;
    const cubitalCrease = -elbowZone * Math.max(0, sn) * 0.010;
    const rootCap = v < 0.06 ? 0.85 + 0.15 * (v / 0.06) : 1.0;
    const wristEndTaper = v > 0.88 ? Math.cos(((v - 0.88) / 0.12) * Math.PI * 0.48) : 1.0;

    const baseR = (0.172 - 0.024 * v + forearmMuscle) * rootCap * wristEndTaper;
    const rOut = baseR * 1.03;
    const rFwd = baseR * 0.97 + (olecranon + cubitalCrease) * wristEndTaper;

    fPt.addScaledVector(fOut, cs * rOut).addScaledVector(fFwd, sn * rFwd);
    out[0] = fPt.x; out[1] = fPt.y; out[2] = fPt.z;
  }, 48, 36, {
    closedU: true,
    flip: false,
    aux: (u, v) => {
      const a = u * Math.PI * 2;
      const sn = Math.sin(a);
      const lit = 0.5 + 0.5 * sn;
      const sleeveShadow = v < 0.18 ? 0.62 + 0.38 * (v / 0.18) : 1.0;
      // Subtle soft anatomical shadow in the front cubital elbow crease
      const elbowShade = 1.0 - 0.14 * Math.exp(-Math.pow((v - 0.40) / 0.07, 2)) * Math.max(0, sn);
      const ao = (0.76 + 0.20 * lit) * sleeveShadow * elbowShade;
      return [Math.min(0.98, Math.max(0.45, ao)), 0, 0, 0];
    },
  });

  const ivoryGeo = ivoryMb.geometry();
  const iCount = ivoryGeo.attributes.position.count;
  const iFinish = new Float32Array(iCount * 2);
  const iAux = ivoryGeo.attributes.aux;
  for (let i = 0; i < iCount; i++) {
    iFinish[2 * i] = 1.0;
    iFinish[2 * i + 1] = iAux ? iAux.getX(i) : 0.88;
  }
  ivoryGeo.setAttribute('finish', new BufferAttribute(iFinish, 2));
  ivoryGeo.deleteAttribute('aux');
  ivoryGeo.computeVertexNormals();

  return mergeGeometries([goldGeo, ivoryGeo]);
}

// ------------------------------------------------------------------ Living Ivory Eyes (Glaukopis)
// Plato (Hippias Major 290b) & Alan LeQuire's Nashville Parthenos: gleaming white
// ivory eyeballs with inlaid grey-blue stone irises ("glaukopis", bright-eyed Athena)
// and crisp dark pupils seated smoothly behind her sculpted eyelids.
export function athenaEyes() {
  const parts = [];
  // Face forward gaze basis matching refineIvory (yaw ~ 0.32 rad -> fwd = (0.315, -0.04, 0.948))
  const gazeFwd = new Vector3(0.315, -0.04, 0.948).normalize();
  const gazeRight = new Vector3(0.949, 0, -0.315).normalize();
  const gazeUp = new Vector3().crossVectors(gazeFwd, gazeRight).normalize();

  // Measured centers of the scan's two eye sockets (right eye = viewer-left, left eye = viewer-right)
  const sockets = [
    new Vector3(0.158, 8.481, 0.818),
    new Vector3(0.465, 8.510, 0.724),
  ];

  for (const ctr of sockets) {
    // 1. Smooth convex gleaming white ivory sclera dome filling the socket cleanly
    const scleraMb = new MeshBuilder();
    const p = new Vector3();
    surface(scleraMb, (u, v, out) => {
      const th = u * Math.PI * 2;
      const rNorm = v; // 0 = center of cornea, 1 = outer rim tucked inside eyelids
      const phi = rNorm * Math.PI * 0.48;
      const sinP = Math.sin(phi), cosP = Math.cos(phi);
      const lx = Math.cos(th) * sinP * 0.048;
      const ly = Math.sin(th) * sinP * 0.031;
      const lz = (cosP - 0.55) * 0.030;
      p.copy(ctr)
        .addScaledVector(gazeRight, lx)
        .addScaledVector(gazeUp, ly)
        .addScaledVector(gazeFwd, lz);
      out[0] = p.x; out[1] = p.y; out[2] = p.z;
    }, 24, 10, {
      closedU: true,
      flip: true,
      aux: (u, v) => [0.98 - 0.12 * v * v, 0, 0, 0],
    });
    const scleraGeo = scleraMb.geometry();
    const scCount = scleraGeo.attributes.position.count;
    const scFin = new Float32Array(scCount * 2);
    for (let i = 0; i < scCount; i++) {
      // finish.x = 1.0, finish.y = 0.0002 -> triggers gleaming white ivory sclera in eyeMask!
      scFin[2 * i] = 0.96;
      scFin[2 * i + 1] = 0.0002;
    }
    scleraGeo.setAttribute('finish', new BufferAttribute(scFin, 2));
    scleraGeo.deleteAttribute('aux');
    scleraGeo.computeVertexNormals();
    parts.push(scleraGeo);

    // 2. Inlaid glaukopis grey-blue stone iris disc seated flush on cornea center
    const irisMb = new MeshBuilder();
    surface(irisMb, (u, v, out) => {
      const th = u * Math.PI * 2;
      const r = v * 0.0205;
      const bulge = Math.sqrt(Math.max(0.0001, 1 - v * v * 0.35)) * 0.0155;
      p.copy(ctr)
        .addScaledVector(gazeRight, Math.cos(th) * r)
        .addScaledVector(gazeUp, Math.sin(th) * r)
        .addScaledVector(gazeFwd, bulge);
      out[0] = p.x; out[1] = p.y; out[2] = p.z;
    }, 24, 6, { closedU: true, flip: true });
    const irisGeo = irisMb.geometry();
    const irCount = irisGeo.attributes.position.count;
    const irFin = new Float32Array(irCount * 2);
    for (let i = 0; i < irCount; i++) {
      // finish.x = 0.45, finish.y = 0.0002 -> luminous glaukopis grey-blue stone iris!
      irFin[2 * i] = 0.45;
      irFin[2 * i + 1] = 0.0002;
    }
    irisGeo.setAttribute('finish', new BufferAttribute(irFin, 2));
    irisGeo.deleteAttribute('aux');
    irisGeo.computeVertexNormals();
    parts.push(irisGeo);

    // 3. Crisp dark obsidian pupil at the exact center of the iris
    const pupMb = new MeshBuilder();
    surface(pupMb, (u, v, out) => {
      const th = u * Math.PI * 2;
      const r = v * 0.0092;
      const bulge = 0.0172 - 0.0012 * v * v;
      p.copy(ctr)
        .addScaledVector(gazeRight, Math.cos(th) * r)
        .addScaledVector(gazeUp, Math.sin(th) * r)
        .addScaledVector(gazeFwd, bulge);
      out[0] = p.x; out[1] = p.y; out[2] = p.z;
    }, 18, 4, { closedU: true, flip: true });
    const pupGeo = pupMb.geometry();
    const puCount = pupGeo.attributes.position.count;
    const puFin = new Float32Array(puCount * 2);
    for (let i = 0; i < puCount; i++) {
      // finish.x = 0.08, finish.y = 0.0002 -> crisp obsidian pupil!
      puFin[2 * i] = 0.08;
      puFin[2 * i + 1] = 0.0002;
    }
    pupGeo.setAttribute('finish', new BufferAttribute(puFin, 2));
    pupGeo.deleteAttribute('aux');
    pupGeo.computeVertexNormals();
    parts.push(pupGeo);
  }

  return mergeGeometries(parts);
}
