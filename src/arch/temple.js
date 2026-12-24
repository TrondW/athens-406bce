// Temple generators: Doric/Ionic peripteral temple (Parthenon-type), prostyle / amphiprostyle
// small temples. Building-local frame: origin at the centre of the stylobate top, front = +Z,
// width along X, length along Z. Returns a Building (call .finalize({position, rotY}) to place it).
import * as THREE from 'three';
import { Building } from './build.js';
import { MeshBuilder, box, boxC, lathe, sweep, rectPath, extrudeOutline, surface, ellipsoid, tube, lerp, clamp, hash3 } from './geom.js';
import { columnGeometry, columnInfo, ORDER_DEFAULTS } from './orders.js';
import { Run, doricRun, ionicRun, pediment, tiledRoof } from './entablature.js';
import { lionHeadRelief, wreath, rosette, shield } from './ornament.js';
import { balustrade } from './elements.js';

const PI = Math.PI;

/** axis positions for n columns over `span` (first to last axis) with Doric corner contraction k */
export function columnAxes(span, n, k = 1) {
  if (n < 2) return [0];
  if (n === 2) return [-span / 2, span / 2];
  const s = span / (2 * k + (n - 3));
  const c = k * s;
  const out = [-span / 2];
  let x = -span / 2 + c;
  for (let i = 1; i < n - 1; i++) { out.push(x); x += s; }
  out.push(span / 2);
  return out;
}

/** Doric triglyph centres along a run (s coords) from its column axes. even: over the narrower bays at both ends
 *  the middle one moves over until the metopes on its two sides are alike. */
export function triglyphCentres(axes, fA, tw, even = false) {
  const t = [axes[0] - fA + tw / 2];
  for (let i = 0; i < axes.length - 1; i++) {
    if (i > 0) t.push(axes[i]);
    t.push((axes[i] + axes[i + 1]) / 2);
  }
  t.push(axes[axes.length - 1] + fA - tw / 2);
  if (even) for (const [k, a, b] of [[1, 0, 2], [t.length - 2, t.length - 3, t.length - 1]]) t[k] = (t[a] + t[b]) / 2;
  return t;
}

/**
 * Sizes of a Doric order above the capitals. fA: face of the architrave from the axis of the columns, dA: its
 * thickness; hA, hF, hG: heights of architrave, frieze and level cornice; ov: how far that projects; tw: triglyph;
 * hR, simaH: raking cornice and its gutter, square to the slope; set: the tympanum behind the face of the
 * architrave. All are proportions of the lower diameter unless plan.outer brings measured ones. A measured gable
 * also gives eaves, the low course under the tiles of the flanks: its raking cornice starts with its upper face,
 * not its underside, at the edge of the level cornice, and hangs into the field.
 */
export function orderOf({ ci, D, outer }, { hA = 0.72, hF = 0.72 } = {}) {
  return { fA: ci.abacus * 0.5 * 0.97, dA: Math.max(1.0 * D, ci.abacus * 0.95), hA: hA * D, hF: hF * D, hG: 0.38 * D,
    ov: 0.42 * D, tw: 0.44 * D, hR: 0.32 * D, simaH: 0.24 * D, set: 0.07 * D, ...outer };
}

/** The field of a gable in temple metres. floor: top of the level cornice; half: half its width there; height: at the
 *  axis, up to the raking cornice; back: |z| of the tympanum; depth: of the shelf, from there to its edge. */
export function gableField(plan) {
  const e = orderOf(plan), pitch = plan.pitch * PI / 180, slope = Math.tan(pitch);
  const hang = e.eaves === undefined ? 0 : e.hR / Math.cos(pitch);
  const half = plan.ax + e.fA + e.ov - hang / slope;
  return { floor: plan.colH + e.hA + e.hF + e.hG, half, height: half * slope, slope, back: plan.az + e.fA - e.set, depth: e.ov + e.set };
}

/** The metopes of a Doric temple, numbered on each side from the viewer's left. at: middle of the field in the face of
 *  the architrave, width between the triglyphs, height between architrave and crown of the frieze. */
export function metopeFields(plan) {
  const e = orderOf(plan), foot = plan.colH + e.hA, height = e.hF - 0.08 * plan.D, list = [];
  for (const [wall, axes, face, sign] of [['east', plan.xs, plan.az, 1], ['west', plan.xs, -plan.az, -1],
    ['north', plan.zs, plan.ax, -1], ['south', plan.zs, -plan.ax, 1]]) {
    const t = triglyphCentres(axes, e.fA, e.tw, e.even), end = wall === 'east' || wall === 'west', plane = face + Math.sign(face) * e.fA;
    for (let n = 1; n < t.length; n++) {
      const i = sign > 0 ? n : t.length - n, along = (t[i - 1] + t[i]) / 2;
      list.push({ wall, n, along, width: t[i] - t[i - 1] - e.tw, height, foot, face: plane,
        at: end ? [along, foot + height / 2, plane] : [plane, foot + height / 2, along] });
    }
  }
  return list;
}

/**
 * (r5) Arcaded substructure facade (refs 1, 3, 9: sanctuaries stand on terraces whose walls are pierced
 * by dark arches — the bright-pier / dark-arch rhythm is what reads from 500–1000 m). Writes a facade in
 * the XY plane facing +Z: piers with pilaster strips, arched openings with archivolts + keystones and a
 * dark recess behind, sill, cornice band. The facade occupies z ∈ [z - depth, z].
 * o: { x0, x1, y0 (bottom, local), y1 (top of the cornice), z, depth (1.3), bay (4.2), open (0.6), detail }
 */
export function arcadeFacade(B, o) {
  const mb = B.marble, mi = B.mb.interior;
  const { x0, x1, y0, y1 } = o;
  const z = o.z ?? 0, t = o.depth ?? 2.2, detail = o.detail ?? 1;
  const W = x1 - x0, H = y1 - y0;
  if (W < 3 || H < 2.5) { box(mb, [x0, y0, z - t], [x1, y1, z], 0.03, [0.1, 0.2, 0.6, 3.062]); return; }
  const band = Math.min(1.1, Math.max(0.5, H * 0.1));
  const sill = Math.min(0.9, H * 0.08);
  const n = Math.max(1, Math.round(W / (o.bay ?? 4.2)));
  const bw = W / n, ow = bw * (o.open ?? 0.6), r = ow / 2;
  const yS = y0 + sill, yC = y1 - band;
  const ya = Math.max(yS + 0.6, yC - r - 0.5);
  const rr = Math.min(r, Math.max(0.3, yC - 0.35 - ya));
  const ash = [0.05, 0.2, 0.6, 3.062];
  const arcN = detail > 0.5 ? 14 : 8;
  for (let i = 0; i <= n; i++) {
    const xc = x0 + i * bw, pw = (bw - ow) / 2;
    const px0 = Math.max(x0, xc - pw), px1 = Math.min(x1, xc + pw);
    box(mb, [px0, y0, z - t], [px1, yC, z], 0.02, ash);
    if (px1 - px0 > 0.45) box(mb, [(px0 + px1) / 2 - (px1 - px0) * 0.32, yS, z], [(px0 + px1) / 2 + (px1 - px0) * 0.32, yC - 0.08, z + 0.1], 0.015, [0.08, 0.5, 0.6, 0]);
    // impost block
    box(mb, [px0 - 0.06, ya - 0.24, z - 0.02], [px1 + 0.06, ya, z + 0.08], 0.015, [0.1, 0.5, 0.4, 0]);
  }
  for (let i = 0; i < n; i++) {
    const xc = x0 + (i + 0.5) * bw;
    box(mb, [xc - ow / 2, y0, z - t], [xc + ow / 2, yS, z], 0.02, ash);
    const pts = [[-ow / 2, ya]];
    for (let k = 1; k < arcN; k++) { const a = PI - (k / arcN) * PI; pts.push([Math.cos(a) * ow / 2, ya + Math.sin(a) * rr]); }
    pts.push([ow / 2, ya], [ow / 2, yC], [-ow / 2, yC]);
    mb.push(); mb.translate(xc, 0, z - t); extrudeOutline(mb, pts, t, { aux: ash, auxSide: [0.35, 0.3, 0.3, 0] }); mb.pop();
    // archivolt + keystone
    const ring = [];
    for (let k = 0; k <= arcN; k++) { const a = PI - (k / arcN) * PI; ring.push([Math.cos(a) * (ow / 2 + 0.3), ya + Math.sin(a) * (rr + 0.3)]); }
    for (let k = arcN; k >= 0; k--) { const a = PI - (k / arcN) * PI; ring.push([Math.cos(a) * ow / 2, ya + Math.sin(a) * rr]); }
    mb.push(); mb.translate(xc, 0, z); extrudeOutline(mb, ring, 0.07, { aux: [0.1, 0.5, 0.3, 0], auxSide: [0.2, 0.6, 0.2, 0], back: false }); mb.pop();
    box(mb, [xc - 0.22, ya + rr - 0.05, z - 0.02], [xc + 0.22, Math.min(yC, ya + rr + 0.5), z + 0.12], 0.015, [0.1, 0.6, 0.3, 0]);
    // dark recess (back wall + soffit) — reads as a deep opening
    box(mi, [xc - ow / 2, yS, z - t - 0.05], [xc + ow / 2, ya + rr, z - t + 0.01], 0, [0.9, 0, 0, 0]);
  }
  // cornice band (two fasciae + crown)
  box(mb, [x0 - 0.05, yC, z - t], [x1 + 0.05, yC + band * 0.55, z + 0.08], 0.02, [0.1, 0.4, 0.6, 0]);
  box(mb, [x0 - 0.2, yC + band * 0.55, z - t], [x1 + 0.2, y1, z + 0.28], 0.03, [0.15, 0.8, 0.7, 0]);
}

/**
 * Stepped crepidoma made of individual chamfered blocks.
 * Top of the top step is y = 0; steps go down. W × L = stylobate size.
 */
export function crepidoma(B, W, L, o = {}) {
  const mb = o.paving ?? B.marble;
  const steps = o.steps ?? 3, sh = o.stepH ?? 0.5, tr = o.tread ?? 0.7;
  const seed = o.seed ?? 0, detail = o.detail ?? 1;
  const blockL = o.blockL ?? 1.9;
  for (let k = 0; k < steps; k++) {
    const w = W + 2 * tr * k, l = L + 2 * tr * k;
    const y1 = -k * sh, y0 = y1 - sh;
    // core
    box(mb, [-w / 2 + 0.25, y0, -l / 2 + 0.25], [w / 2 - 0.25, y1 - 0.02, l / 2 - 0.25], 0, [0.2, 0, 0, 0], { top: k === 0 ? undefined : false });
    if (detail < 0.35) { box(mb, [-w / 2, y0, -l / 2], [w / 2, y1, l / 2], 0.02, [0, 0.6, 0.15, 0]); continue; }
    // A fitted stylobate supplies its own perimeter in the dressed mesh.
    if(k===0 && o.stylobateDepth)continue;
    // perimeter blocks (stone courses)
    const sides = [
      { a: [-w / 2, l / 2], b: [w / 2, l / 2] }, { a: [w / 2, l / 2], b: [w / 2, -l / 2] },
      { a: [w / 2, -l / 2], b: [-w / 2, -l / 2] }, { a: [-w / 2, -l / 2], b: [-w / 2, l / 2] },
    ];
    sides.forEach((sd, si) => {
      const run = new Run(sd.a, sd.b);
      run.frame(mb);
      const depth = 0.8;
      let s = si % 2 === 0 ? 0 : depth; // corners owned by front/back
      const end = run.len - (si % 2 === 0 ? 0 : depth);
      let bi = 0;
      while (s < end - 0.05) {
        const r = hash3(seed + k * 101, si * 977 + bi, 5);
        let len = blockL * (0.7 + 0.6 * r);
        if (end - s - len < 0.6) len = end - s;
        const sag = (hash3(seed, si * 31 + bi, k) - 0.5) * 0.012;
        const out = (hash3(seed + 3, si * 17 + bi, k) - 0.5) * 0.01;
        box(mb, [s + 0.004, y0, -depth], [s + len - 0.004, y1 + sag, out], 0.035, [0.05, 1, 0.1, 0]);
        s += len; bi++;
      }
      mb.pop();
    });
  }
  // euthynteria / foundation going into the ground
  const w = W + 2 * tr * steps, l = L + 2 * tr * steps;
  const fy = -steps * sh;
  box(B.marble, [-w / 2 - 0.15, fy - (o.foundation ?? 3), -l / 2 - 0.15], [w / 2 + 0.15, fy, l / 2 + 0.15], 0.03, [0.2, 0.2, 0.4, 3.06]);
  // (r5) arcaded terrace walls on the visible faces of a tall podium (hill sanctuary, refs 1/3/9)
  if (o.arcade && (o.foundation ?? 3) > 4) {
    const A = o.arcade, t = A.depth ?? 2.2;
    const yb = Math.max(fy - (o.foundation ?? 3), A.bottom ?? -1e9);
    for (const f of A.faces || ['front', 'left', 'right']) {
      const rot = { front: 0, right: PI / 2, left: -PI / 2, back: PI }[f] ?? 0;
      const along = f === 'front' || f === 'back' ? w : l, across = f === 'front' || f === 'back' ? l : w;
      const zf = across / 2 + 0.15 + t, hl = along / 2 + 0.15 + (f === 'front' || f === 'back' ? t : 0);
      B.marble.push(); B.mb.interior.push(); B.marble.rotateY(rot); B.mb.interior.rotateY(rot);
      arcadeFacade(B, { x0: -hl, x1: hl, y0: yb, y1: fy, z: zf, depth: t, bay: A.bay, open: A.open, detail });
      // balustrade along the terrace edge (the dotted rail line reads from afar, refs 1, 2, 9)
      if (A.balustrade !== false && 2 * hl > 5) { B.marble.push(); B.marble.translate(-hl + 1.4, fy, zf - 0.35); balustrade(B.marble, { length: 2 * hl - 2.8, height: 1.0, spacing: 0.32, postEvery: 3.2, detail: Math.min(detail, 0.45) }); B.marble.pop(); }
      B.marble.pop(); B.mb.interior.pop();
    }
    B.occBox([-w / 2 - 0.15 - t, yb, -l / 2 - 0.15 - t], [w / 2 + 0.15 + t, fy, l / 2 + 0.15 + t]);
    // statues on pedestals at the front corners of the terrace (small white figures that read from afar)
    if (A.statues !== false) for (const s of [-1, 1]) B.info.statues.push({ pos: [s * (w / 2 + t - 0.5), fy, l / 2 + t - 0.5], dir: [0, 0, 1], size: 2.4, tag: 'terrace-podium', needsPedestal: true });
    // braziers on the terrace front (fire glints on the far sanctuary terraces)
    if (A.braziers !== false) for (const s of [-1, 1]) B.info.braziers.push({ pos: [s * w * 0.25, fy, l / 2 + t - 0.9], dir: [0, 0, 1], size: 0.9, tag: 'terrace-podium', needsStand: true });
  }
  // top paving of the stylobate (inside the colonnade)
  const inset=o.stylobateDepth??.8;
  // A flush fitted pavement needs the backing slab below its deepest
  // joint. Raised pavements already supply that clearance themselves.
  box(mb, [-W / 2 + inset, -0.03, -L / 2 + inset], [W / 2 - inset, o.stylobateBed ?? 0, L / 2 - inset], 0, [0.05, 0, 0, 5.18]);
  B.occBox([-w / 2, fy - 1, -l / 2], [w / 2, 0, l / 2]);
}

/** central staircase in front of the crepidoma (people-scale steps) */
export function frontStairs(B, width, totalH, zFront, o = {}) {
  const mb = B.marble;
  const n = Math.max(2, Math.round(totalH / (o.riser ?? 0.24)));
  const rh = totalH / n, tr = o.tread ?? 0.42;
  for (let i = 0; i < n; i++) {
    const y1 = -i * rh, y0 = y1 - rh;
    const z0 = zFront + i * tr;
    const segs = Math.max(1, Math.round(width / 2.2));
    for (let k = 0; k < segs; k++) {
      const x0 = -width / 2 + (width / segs) * k, x1 = x0 + width / segs;
      const sag = (hash3(i, k, 77) - 0.5) * 0.01;
      box(mb, [x0 + 0.003, y0 - 0.2, zFront - 0.5], [x1 - 0.003, y1 + 0.014 + sag * 0.3, z0 + tr], 0.03, [0.05, 1, 0.05, 0]);
    }
  }
  B.occBox([-width / 2 - 0.7, -totalH - 0.2, zFront - 0.5], [width / 2 + 0.7, 0, zFront + n * tr]);
  return { depth: n * tr };
}

export const doorSwing = Object.freeze({west:1.24,east:1.05});

/** bronze double door (leaves open by `open` rad) in an opening of w × h at z = 0 facing +Z */
function bronzeDoor(B, w, h, open = 0.9) {
  const mz = B.bronze;
  for (const s of [-1, 1]) {
    mz.push();
    mz.translate(s * w / 2, 0, -0.1);
    mz.rotateY(-s * open);
    const lw = w / 2, t = 0.14;
    // leaf
    box(mz, [s < 0 ? 0 : -lw, 0, -t], [s < 0 ? lw : 0, h, 0], 0.01, [0.1, 0.3, 0, 0]);
    // panels (raised) + studs
    const x0 = s < 0 ? 0.12 : -lw + 0.12, x1 = s < 0 ? lw - 0.12 : -0.12;
    const np = 4;
    for (let i = 0; i < np; i++) {
      const y0 = 0.25 + (i * (h - 0.5)) / np + 0.08, y1 = 0.25 + ((i + 1) * (h - 0.5)) / np - 0.08;
      box(mz, [x0, y0, 0], [x1, y1, 0.03], 0.012, [0.3, 0.6, 0, 0]);
      const ns = 4;
      for (let j = 0; j < ns; j++) {
        const sx = lerp(x0 + 0.1, x1 - 0.1, j / (ns - 1));
        for (const sy of [y0 + 0.08, y1 - 0.08]) { mz.push(); mz.translate(sx, sy, 0.035); ellipsoid(mz, 0.035, 0.035, 0.025, 6, 4, [0.1, 0.8, 0, 0]); mz.pop(); }
      }
      // lion-head knocker on the second panel
      if (i === 1) {
        mz.push(); mz.translate((x0 + x1) / 2, (y0 + y1) / 2, 0.028);
        shield(mz, 0.21, { segs: 28 });
        mz.push(); mz.translate(0, 0, 0.012); mz.scale(0.78, 0.78, 0.9); lionHeadRelief(mz, 26); mz.pop();
        tube(mz, (q, p) => { p[0] = 0.105 * Math.sin(q * 2 * PI); p[1] = -0.165 + 0.105 * Math.cos(q * 2 * PI); p[2] = 0.105 + 0.02 * Math.cos(q * 2 * PI); }, 0.011, 24, 6);
        mz.pop();
      }
    }
    mz.pop();
  }
}

/** End of a side wall in the porch. o.anta: {w breadth of its front, d how far it comes out from the door wall,
 *  strip its breadth on the long side}. The wall itself, thickness t, is there already. */
function spur(mb, { cw, z0, z1, t, floorY, anta }, s, dir, hc) {
  const hw = cw / 2, wall = dir > 0 ? z1 : -z0, end = wall + anta.d, aux = [0.05, 0, 0.45, 3.05], out = 0.022;
  const part = (x0, x1, y0, y1, d0, d1, bevel, a) => box(mb, [Math.min(s * x0, s * x1), y0, Math.min(dir * d0, dir * d1)],
    [Math.max(s * x0, s * x1), y1, Math.max(dir * d0, dir * d1)], bevel, a);
  const seam = hw - t + 0.02;
  part(hw - anta.w, seam, floorY, hc, wall - 0.02, end + out, 0.004, aux);
  part(seam, hw + out, floorY, hc, end - anta.strip, end + out, 0.004, aux);
  const cap = [0.2, 0.3, 0.6, 0];
  part(hw - anta.w - 0.07, seam, hc - 0.35, hc, wall - 0.02, end + 0.07, 0.02, cap);
  part(seam, hw + 0.07, hc - 0.35, hc, end - anta.strip - 0.05, end + 0.07, 0.02, cap);
}

/**
 * Cella: walls with ashlar, antae, door, interior floor; optional pronaos/opisthodomos porches.
 * o: { cw (outer width), z0, z1 (back/front outer wall faces), t (wall thickness), h (wall top), floorY,
 *      doorW, doorH, frontAntae (m), backAntae, gild }
 */
function cella(B, o) {
  const mb = o.dark ? B.mb.interior : B.marble, mi = B.mb.interior; // o.dark: shadowed cella walls seen through the peristyle (ref 5)
  const { cw, z0, z1, t, h, floorY } = o;
  const hw = cw / 2;
  const aux = [0.05, 0, 0.45, 3.05];
  const ext = o.frontAntae ?? 0, extB = o.backAntae ?? 0;
  // side walls (incl. antae). o.frieze: a band is cut back for a carved frieze.
  const bed = o.frieze, courses = bed ? [[floorY, bed.foot, 0], [bed.foot, bed.top, bed.set], [bed.top, h, 0]] : [[floorY, h, 0]];
  for (const s of [-1, 1]) {
    for (const [y0, y1, set] of courses) box(mb, [s < 0 ? -hw + set : hw - t, y0, z0 - extB], [s < 0 ? -hw + t : hw - set, y1, z1 + ext], 0.02, aux);
    // interior face darker (separate thin skin)
    box(mi, [s < 0 ? -hw + t : hw - t - 0.02, floorY, z0], [s < 0 ? -hw + t + 0.02 : hw - t, h, z1], 0, [0.3, 0, 0, 3.05]);
    // anta capitals (moulded) at the wall ends
    const xa = s < 0 ? -hw - 0.07 : hw - t - 0.07, xb = s < 0 ? -hw + t + 0.07 : hw + 0.07;
    const hc = o.antaCapY ?? h - 0.3;
    if (o.anta) { for (const dir of [-1, 1]) spur(mb, o, s, dir, hc); continue; }
    if (ext > 0) box(mb, [xa, hc - 0.35, z1 + ext - 0.9], [xb, hc, z1 + ext + 0.07], 0.02, [0.2, 0.3, 0.6, 0]);
    if (extB > 0) box(mb, [xa, hc - 0.35, z0 - extB - 0.07], [xb, hc, z0 - extB + 0.9], 0.02, [0.2, 0.3, 0.6, 0]);
  }
  // front & back walls with doorways (o.darkFront: porch walls in the porch shade read dark from afar)
  const dw = o.doorW, dh = o.doorH;
  for (const [zw, dir] of [[z1, 1], [z0, -1]]) {
    const zA = dir > 0 ? zw - t : zw, zB = dir > 0 ? zw : zw + t;
    const mw = o.darkFront && (dir > 0 || o.darkBack) ? mi : mb;
    if(dir>0&&o.screen){
      o.screen(B,o);
      B.bronze.push().translate(0,floorY,zB);
      bronzeDoor(B,dw,dh,0);
      B.bronze.pop();
      continue;
    }
    if(dir<0&&o.solidBack){
      box(mw,[-hw+t,floorY,zA],[hw-t,h,zB],.02,aux);
      continue;
    }
    box(mw, [-hw + t, floorY, zA], [-dw / 2, h, zB], 0.02, aux);
    box(mw, [dw / 2, floorY, zA], [hw - t, h, zB], 0.02, aux);
    box(mw, [-dw / 2, floorY + dh, zA], [dw / 2, h, zB], 0.02, aux);
    // moulded door frame (architrave around the opening)
    const fr = 0.32;
    const facePlane = dir > 0 ? zB : zA;
    mb.push(); mb.translate(0, floorY, facePlane); if (dir < 0) mb.rotateY(PI);
    box(mb, [-dw / 2 - fr, 0, -0.02], [-dw / 2, dh + fr, 0.12], 0.02, [0.15, 0.4, 0.3, 0]);
    box(mb, [dw / 2, 0, -0.02], [dw / 2 + fr, dh + fr, 0.12], 0.02, [0.15, 0.4, 0.3, 0]);
    box(mb, [-dw / 2 - fr - 0.25, dh + fr, -0.02], [dw / 2 + fr + 0.25, dh + fr + 0.45, 0.22], 0.025, [0.1, 0.4, 0.5, 0]);
    // consoles under the cornice
    for (const s of [-1, 1]) box(mb, [s * (dw / 2 + fr) - 0.12, dh - 0.3, 0.1], [s * (dw / 2 + fr) + 0.12, dh + fr, 0.3], 0.02, [0.2, 0.4, 0.3, 0]);
    mb.pop();
    if (dir > 0 || o.westDoor) {
      B.bronze.push();
      B.bronze.translate(0, floorY, dir>0 ? zA : zB);
      if (dir<0) B.bronze.rotateY(PI);
      bronzeDoor(B, dw, dh, dir>0 ? o.eastSwing??doorSwing.east : doorSwing.west);
      B.bronze.pop();
    }
  }
  // interior: floor + dark ceiling skin
  box(mi, [-hw + t, floorY - 0.02, z0 + t], [hw - t, floorY + (o.westDoor || o.solidBack ? .012 : 0), z1 - t], 0, [0.4, 0, 0, 5.15]);
  B.occBox([-hw, floorY, z0 - extB], [-hw + t, h, z1 + ext]);
  B.occBox([hw - t, floorY, z0 - extB], [hw, h, z1 + ext]);
  if (o.anta) for (const s of [-1, 1]) for (const [a, b] of [[z1, z1 + ext], [z0 - extB, z0]])
    B.occBox([s < 0 ? -hw : hw - o.anta.w, floorY, a], [s < 0 ? -hw + o.anta.w : hw, h, b]);
  for (const [zw, dir] of [[z1, 1], [z0, -1]]) {
    const zA = dir > 0 ? zw - t : zw, zB = dir > 0 ? zw : zw + t;
    if(dir<0&&o.solidBack){
      B.occBox([-hw,floorY,zA],[hw,h,zB]);
      continue;
    }
    B.occBox([-hw, floorY, zA], [-dw / 2, h, zB]);
    B.occBox([dw / 2, floorY, zA], [hw, h, zB]);
    B.occBox([-dw / 2, floorY + dh, zA], [dw / 2, h, zB]);
  }
}

// Architecture and pedestrian collision must share the contracted corner bays.
export function peripteralPlan(o = {}) {
  const order = o.order || 'doric';
  const W = o.W ?? 31, L = o.L ?? 70, nf = o.front ?? 8, ns = o.side ?? 17;
  const colH = o.colH ?? 10.4;
  const ci = columnInfo({ order, height: colH, diameter: o.D });
  const D = ci.D;
  const e = 0.55 * D;
  const ax = W / 2 - e, az = L / 2 - e;
  const k = order === 'doric' ? 0.84 : 1;
  const xs = columnAxes(2 * ax, nf, k), zs = columnAxes(2 * az, ns, k);
  const positions = [];
  xs.forEach((x, i) => { positions.push([x, az, 'f', i]); positions.push([x, -az, 'b', i]); });
  zs.slice(1, -1).forEach((z, i) => { positions.push([ax, z, 'r', i]); positions.push([-ax, z, 'l', i]); });
  const cw = o.cellaW ?? Math.max(4, 2 * (ax - 1.85 * D));
  const porchN = o.porch ?? (nf >= 8 ? 6 : nf >= 6 ? 4 : 2);
  const t = Math.max(0.6, 0.5 * D);
  const floorY = 0.45;
  const aisleEnd = (o.aisleEnd ?? 2.5) * D, porchDepth = (o.porchDepth ?? 1.9) * D;
  const zPorchF = az - aisleEnd, zPorchB = -az + aisleEnd;
  const z1 = zPorchF - porchDepth, z0 = zPorchB + porchDepth;
  const pD = D * 0.88;
  const pxs = columnAxes(cw - 2 * t * 0.5 - pD * 0.2, porchN, 1);
  const doorW = Math.min(cw * 0.3, 0.45 * colH);
  return { W, L, nf, ns, colH, ci, D, ax, az, xs, zs, positions, cw, porchN, t, floorY, porchDepth, zPorchF, zPorchB, z0, z1, pD, pxs, doorW, pitch: o.pitch ?? 14.5 };
}

/**
 * Peripteral temple.
 * @param {object} o
 *  order 'doric'|'ionic'; front, side: column counts; W, L stylobate; colH; steps, stepH, tread;
 *  pitch (deg); plaques (gilded triglyph plaques); gild 0..1; acroteria 'palmette'|'nike'|'none';
 *  corners 'griffin'|'palmette'|'none'; porch: number of prostyle porch columns (pronaos/opisthodomos);
 *  stairs: {width} front stairs; detail; seed; name; banners: true → banner slots between porch columns
 */
export function peripteralTemple(o = {}) {
  const t0 = performance.now();
  const order = o.order || 'doric';
  const B = new Building(o.name || 'temple', { detail: o.detail ?? 1, seed: o.seed ?? 1, variant: o.variant, tint: o.tint, overrides: o.overrides, roofTint: o.roofTint, interiorDark: o.interiorDark, roles: o.roles ?? { columns: { cull: 'standing' }, porchColumns: { cull: 'standing' } } });
  const detail = B.detail;
  const plan = o.plan ?? peripteralPlan(o);
  const { W, L, nf, ns, colH, ci, D, ax, az, xs, zs, positions, cw, porchN, t, floorY, porchDepth, zPorchF, zPorchB, z0, z1, pD, pxs, doorW } = plan;
  const pitch = ((o.pitch ?? 14.5) * PI) / 180;
  const seed = o.seed ?? 1;
  // ---------------------------------------------------------------- crepidoma + stairs
  // The ground sampler must never pick up roof or entablature triangles.
  if (o.walkableFloor) B.mb.paving = new MeshBuilder();
  const paving = B.mb.paving ?? B.marble;
  crepidoma(B, W, L, { paving, stylobateDepth:o.stylobateDepth, stylobateBed:o.stylobateBed,
    steps: o.steps ?? 3, stepH: o.stepH ?? 0.5, tread: o.tread ?? 0.7, seed, detail, foundation: o.foundation ?? 4, arcade: o.arcade });
  const crepH = (o.steps ?? 3) * (o.stepH ?? 0.5);
  if (o.stairs) {
    const zf = L / 2 + (o.steps ?? 3) * (o.tread ?? 0.7);
    // ramp-like stair centred on the front, cutting through the steps
    B.marble.push(); B.marble.translate(0, 0, 0);
    frontStairs(B, o.stairs.width ?? 9, crepH, L / 2 - 0.2, { riser: 0.25 });
    B.marble.pop();
    void zf;
  }
  // ---------------------------------------------------------------- columns (instanced)
  const colGeo = columnGeometry({ order, height: colH, diameter: D, detail: detail * (o.columnDetail ?? 1), decorated: o.decoratedEchinus ?? (order === 'doric' && detail > 0.6) });
  const m4 = new THREE.Matrix4();
  for (const [x, z, side, i] of positions) {
    const r = hash3(seed, Math.round(x * 10), Math.round(z * 10));
    const rot = Math.floor(r * 4) * (PI / 2); // quarter turns keep the square abacus aligned
    const tilt = 0.0035;
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.sign(z) * tilt * (Math.abs(z) > az - 0.1 ? 1 : 0), rot, Math.sign(x) * tilt * (Math.abs(x) > ax - 0.1 ? 1 : 0), 'XYZ'));
    m4.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(1, 1 + (r - 0.5) * 0.0015, 1));
    if(o.stylobateDepth){
      // Retain the inward offset of the capital. Incline the axis without
      // rotating either bearing plane away from the stone touching it.
      m4.elements[1]=m4.elements[9]=0;
      m4.elements[5]=1;
    }
    B.addInstance('columns', colGeo.geometry, m4);
    B.occCyl(x, z, D / 2, 0, colH);
  }
  // ---------------------------------------------------------------- entablature runs
  const { fA, dA, hA, hF, hG, ov, tw, hR, simaH, set, eaves: lowEaves, even } = orderOf(plan, o);
  const runs = [
    { run: new Run([-ax, az], [ax, az]), axes: xs.map((x) => x + ax), owner: true, id: 'front' },
    { run: new Run([ax, az], [ax, -az]), axes: zs.map((z) => az - z).sort((a, b) => a - b), owner: false, id: 'right' },
    { run: new Run([ax, -az], [-ax, -az]), axes: xs.map((x) => ax - x).sort((a, b) => a - b), owner: true, id: 'back' },
    { run: new Run([-ax, -az], [-ax, az]), axes: zs.map((z) => z + az), owner: false, id: 'left' },
  ];
  let yTop = 0;
  for (const R of runs) {
    if (order === 'doric') {
      const trig = triglyphCentres(R.axes, fA, tw, even);
      const res = doricRun(B, R.run, { y0: colH, D, fA, dA, hA, hF, hG, tw, triglyphs: trig, axes: R.axes, owner: R.owner, detail, seed: seed + R.id.length, ov, plaques: !!o.plaques, gild: o.gild ?? 0, metopes: B.info.metopes, runId: R.id, coursed: o.coursed ?? detail > 0.5 });
      yTop = res.yTop;
    } else {
      const res = ionicRun(B, R.run, { y0: colH, D, fA, dA, owner: R.owner, detail, gild: o.gild ?? 0, frieze: o.frieze ?? 'plain', ov: 0.5 * D });
      yTop = res.yCorona;
    }
  }
  const ovE = order === 'doric' ? ov : 0.5 * D;
  // entablature occluders (ring)
  const yE0 = colH, yE1 = yTop;
  B.occBox([-ax - fA - ovE, yE0, az + fA - dA], [ax + fA + ovE, yE1, az + fA + ovE]);
  B.occBox([-ax - fA - ovE, yE0, -az - fA - ovE], [ax + fA + ovE, yE1, -az - fA + dA]);
  B.occBox([ax + fA - dA, yE0, -az - fA], [ax + fA + ovE, yE1, az + fA]);
  B.occBox([-ax - fA - ovE, yE0, -az - fA], [-ax - fA + dA, yE1, az + fA]);
  // ---------------------------------------------------------------- pediments + roof
  const sunk = lowEaves !== undefined;
  const half = ax + fA + ovE;
  const gutterWidth = 0.35 * D;
  const mitred = o.eaves || o.mitredRakes;
  const pedInfo = [];
  for (const R of [runs[0], runs[2]]) {
    const res = pediment(B, R.run, { yBase: yTop, fA, ov: ovE, D, pitch, hR, simaH, mR: set, sunk,
      returnWidth: mitred ? gutterWidth : 0, acroteria: o.acroteria ?? 'palmette', corners: o.corners ?? 'palmette', detail, gild: o.gild ?? 0, pediments: B.info.pediments, acroScale: o.acroScale ?? 1, apexGroup: o.apexGroup, rakingAntefixes: o.rakingAntefixes ?? detail > 0.45, recess: o.pedRecess ?? 0 });
    pedInfo.push(res);
  }
  const yEaves = yTop + (lowEaves ?? hR / Math.cos(pitch));
  // The fitted rake owns each corner. End the long course at its back
  // instead of laying two coincident front faces over one another.
  // A low course runs on under the end of the raking gutter.
  const gutterEnd = sunk ? az + fA + ovE - 0.045 * D : mitred ? az + pedInfo[0].back : az + fA + ovE;
  for (const s of [-1, 1]) {
    box(B.marble, [s < 0 ? -half : half - gutterWidth, yTop, -gutterEnd], [s < 0 ? -half + gutterWidth : half, yEaves, gutterEnd], 0.01 * D, [0.05, 0.3, 0.6, 0]);
    if ((o.gild ?? 0) > 0) box(B.gold, [s < 0 ? -half - 0.012 : half - 0.02, yEaves - 0.06 * D, -az - fA - ovE], [s < 0 ? -half + 0.02 : half + 0.012, yEaves - 0.035 * D, az + fA + ovE], 0, [0.2, 0.3, 0, 0]);
  }
  const roof = tiledRoof(B, { xo: half, z0: -az - fA - ovE + 0.1 * D, z1: az + fA + ovE - 0.1 * D,
    yEaves, pitch, antefixes: true, eaves: o.eaves, ridgePalmettes: detail > 0.5,
    corner: sunk ? [yTop - yEaves + 0.008, yTop - yEaves + simaH / Math.cos(pitch) + 0.03] : undefined,
    gild: o.gild ?? 0, antefixH: Math.min(0.55, 0.26 * D) });
  B.occFn([-half, yTop, -az - fA - ovE], [half, roof.yRidge, az + fA + ovE], (x, y) => y < yEaves + (half - Math.abs(x)) * Math.tan(pitch));
  // ---------------------------------------------------------------- ceiling (beams + coffers) over the peristyle
  // plan.wallTop: the caller lays the marble ceiling and the beam over the porch columns itself.
  // Only a rough deck stays here, above the coffers, to shut out the light under the roof.
  const own = plan.wallTop !== undefined;
  const ceilY = plan.wallTop ?? colH + hA + hF * 0.85, deckY = own ? ceilY + .43 : ceilY;
  const mbI = B.mb.interior;
  const deckX=ax+fA-dA, deckZ=az+fA-dA;
  const deck=o.highCella ? [
    [-deckX,-deckZ,deckX,z0+t/2], [-deckX,z1-t/2,deckX,deckZ],
    [-deckX,z0+t/2,-cw/2+t/2,z1-t/2], [cw/2-t/2,z0+t/2,deckX,z1-t/2],
  ] : [[-deckX,-deckZ,deckX,deckZ]];
  for(const [x,z,X,Z] of deck){
    box(mbI,[x,deckY,z],[X,deckY+(own?.2:.4),Z],0,[.4,0,0,0]);
    B.occBox([x,deckY,z],[X,deckY+(own?.2:.4),Z]);
  }
  // beams across the aisles
  const beamW = 0.32, beamH = 0.42;
  for (const s of own ? [] : [-1, 1]) {
    for (let z = -az + 0.6; z < az - 0.4; z += 1.35) box(B.marble, [s < 0 ? -ax - fA + dA : cw / 2, ceilY - beamH, z - beamW / 2], [s < 0 ? -cw / 2 : ax + fA - dA, ceilY, z + beamW / 2], 0.02, [0.35, 0, 0, 0]);
    // (r5) coffers: longitudinal ribs split each beam bay into square lacunaria with a gilded star (hero temple)
    if (detail > 0.6) {
      const xa = s < 0 ? -ax - fA + dA : cw / 2, xb = s < 0 ? -cw / 2 : ax + fA - dA, aw = xb - xa;
      const nC = Math.max(1, Math.round(aw / 1.15));
      for (let k = 1; k < nC; k++) { const x = xa + (k * aw) / nC; box(B.marble, [x - 0.07, ceilY - beamH * 0.55, -az + 0.6], [x + 0.07, ceilY, az - 0.4], 0.01, [0.4, 0.2, 0, 0]); }
      for (let z = -az + 0.6 + 0.675; z < az - 0.4 - 0.3; z += 1.35) for (let k = 0; k < nC; k++) {
        B.gold.push(); B.gold.translate(xa + ((k + 0.5) * aw) / nC, ceilY - 0.01, z); B.gold.rotateX(Math.PI / 2); rosette(B.gold, 0.16, 8, { detail: 'low' }); B.gold.pop();
      }
    }
  }
  // beams over the front/back aisles are added after the porch positions are known
  // ---------------------------------------------------------------- cella + porches
  // cella platform (2 low steps)
  box(paving, [-cw / 2 - 0.6, 0, zPorchB - D * 0.8], [cw / 2 + 0.6, floorY * 0.5, zPorchF + D * 0.8], 0.02, [0.1, 0.8, 0.1, 5.15]);
  const porchBed=o.stylobateDepth?floorY-.0052:floorY;
  box(paving, [-cw / 2 - 0.2, floorY * 0.5, zPorchB - D * 0.6], [cw / 2 + 0.2, porchBed, zPorchF + D * 0.6], o.stylobateDepth ? .003 : .02, [0.1, 0.8, 0.1, 5.15]);
  const wallTop = ceilY;
  cella(B, { cw, z0, z1, t, h: wallTop, floorY, doorW, doorH: Math.min(colH * 0.85, wallTop - floorY - 1.5), frontAntae: plan.frontAntae ?? porchDepth - 0.4 * D,
    backAntae: plan.backAntae ?? porchDepth - 0.4 * D, solidBack: o.solidBack,
    antaCapY: plan.antaCapY, anta: plan.anta, frieze: plan.frieze, westDoor: o.westDoor, eastSwing:o.eastSwing, dark: !!o.darkCella });
  // porch columns + architrave + frieze band over them
  const porchTop = plan.porchTop ?? colH, pH = porchTop - floorY;
  const pGeo = columnGeometry({ order, height: pH, diameter: pD, detail: detail * 0.8, decorated: false });
  for (const zp of [zPorchF, zPorchB]) {
    pxs.forEach((x, i) => {
      const r = hash3(seed + 5, i, Math.round(zp));
      m4.compose(new THREE.Vector3(x, floorY, zp), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.floor(r * 4) * (PI / 2), 0)), new THREE.Vector3(1, 1, 1));
      B.addInstance('porchColumns', pGeo.geometry, m4);
      B.occCyl(x, zp, pD / 2, floorY, porchTop);
    });
    // architrave over porch columns spanning wall to wall
    const dir = zp > 0 ? 1 : -1;
    const halfBeam = dir > 0 && plan.spanFront ? deckX : cw / 2;
    if (!own) box(B.marble, [-halfBeam, colH, zp - 0.55 * pD], [halfBeam, colH + hA, zp + 0.55 * pD], 0.015, [0.05, 0, 0.5, 0]);
    // continuous frieze around the cella top (Parthenon frieze band) with shield/rosette rhythm
    if (!own) box(B.marble, [-halfBeam, colH + hA, zp - 0.55 * pD], [halfBeam, ceilY, zp + 0.55 * pD], 0.015, [0.15, 0, 0.5, 3.04]);
    B.occBox([-halfBeam, porchTop, zp - 0.55 * pD], [halfBeam, ceilY, zp + 0.55 * pD]);
    if (detail > 0.4 && o.porchPlaques !== false && !own) {
      for (let i = 0; i < porchN - 1; i++) {
        const x = (pxs[i] + pxs[i + 1]) / 2;
        const tgt = (o.gild ?? 0) > 0 ? B.gold : B.marble;
        tgt.push(); tgt.translate(x, colH + hA * 0.5, zp + dir * 0.55 * pD); if (dir < 0) tgt.rotateY(PI);
        shield(tgt, Math.min(0.42, hA * 0.36), { segs: 24 }); tgt.pop();
      }
    }
    // banner slots between the porch columns (skip the central door bay)
    if (o.banners !== false) {
      const mid = (porchN - 2) / 2;
      for (let i = 0; i < porchN - 1; i++) {
        if (porchN % 2 === 0 && Math.abs(i - mid) < 0.6) continue;
        const x = (pxs[i] + pxs[i + 1]) / 2;
        const gap = pxs[i + 1] - pxs[i] - pD;
        B.info.banners.push({ pos: [x, colH - 0.15, zp], dir: [0, 0, dir], width: Math.min(2.6, gap * 0.82), height: Math.min(8.8, pH * 0.86), size: Math.min(8.8, pH * 0.86), tag: 'temple-pronaos', anchor: 'top-centre', priority: 1 });
      }
    }
  }
  for (const dir of own ? [] : [1, -1]) {
    const za = dir > 0 ? zPorchF + 0.55 * pD : -az - fA + dA, zb = dir > 0 ? az + fA - dA : zPorchB - 0.55 * pD;
    for (let x = -ax + 0.5; x < ax - 0.3; x += 1.35) box(B.marble, [x - beamW / 2, ceilY - beamH, za], [x + beamW / 2, ceilY, zb], 0.02, [0.35, 0, 0, 0]);
  }
  // optional banner slots on the outer front colonnade (ref 6): two symmetric bays, lower priority
  if (o.banners !== false && nf >= 6) {
    for (const zr of [az, -az]) {
      const dir = zr > 0 ? 1 : -1;
      for (const i of [1, nf - 3]) {
        const x = (xs[i] + xs[i + 1]) / 2, gap = xs[i + 1] - xs[i] - D;
        B.info.banners.push({ pos: [x, colH - 0.1, zr], dir: [0, 0, dir], width: Math.min(2.4, gap * 0.85), height: Math.min(8, colH * 0.72), size: Math.min(8, colH * 0.72), tag: 'temple-peristyle', anchor: 'top-centre', priority: 2 });
      }
    }
  }
  // side walls of the cella frieze band (over the cella side walls)
  for (const s of own ? [] : [-1, 1]) {
    box(B.marble, [s < 0 ? -cw / 2 : cw / 2 - t, wallTop - 0.01, zPorchB - 0.55 * pD], [s < 0 ? -cw / 2 + t : cw / 2, ceilY + 0.4, zPorchF + 0.55 * pD], 0, [0.2, 0, 0, 0]);
  }
  // statue slot inside the cella (cult statue, faces the door)
  B.info.statues.push({ pos: [0, floorY, (z0 + z1) / 2 - 2], dir: [0, 0, 1], size: Math.min(colH * 0.95, wallTop - floorY - 0.8), tag: 'temple-cella', interior: true });
  // ceiling occluder (interior) + cella interior volume closed

  // ---------------------------------------------------------------- info
  B.info.anchors = { W, L, D, colH, crepH, yTop, yEaves, yRidge: roof.yRidge, pitch, half, fA, ax, az, cw, zPorchF, zPorchB, columns: positions.map(([x, z]) => [x, z]), porchColumns: pxs, ovE, hR, simaH, set, sunk };
  B.info.footprint = { hw: W / 2 + (o.steps ?? 3) * (o.tread ?? 0.7) + 0.3, hd: L / 2 + (o.steps ?? 3) * (o.tread ?? 0.7) + 0.3 + (o.stairs ? 0 : 0) };
  B.genMs = Math.round(performance.now() - t0);
  return B;
}

/**
 * Prostyle (porch only at the front) or amphiprostyle (both ends) small temple.
 * o: { order, porch: n columns, W (stylobate width), L, colH, amphi, pitch, gild, frieze, acroteria, corners, steps, detail, seed }
 */
export function prostyleTemple(o = {}) {
  const t0 = performance.now();
  const order = o.order || 'ionic';
  const B = new Building(o.name || 'prostyle', { detail: o.detail ?? 1, seed: o.seed ?? 2, variant: o.variant, tint: o.tint, overrides: o.overrides, roofTint: o.roofTint, interiorDark: o.interiorDark, roles: o.roles ?? { columns: { cull: 'standing' }, cornerColumns: { cull: 'standing' }, porchColumns: { cull: 'standing' } } });
  const detail = B.detail, seed = o.seed ?? 2;
  const n = o.porch ?? 4;
  const colH = o.colH ?? 7;
  const ci = columnInfo({ order, height: colH, diameter: o.D });
  const D = ci.D;
  const W = o.W ?? (n - 1) * 2.6 * D + 1.6 * D;
  const L = o.L ?? W * 1.7;
  const e = 0.6 * D;
  const ax = o.plan?.xs.at(-1) ?? W / 2 - e;
  const steps = o.steps ?? 3;
  if (o.walkableFloor) B.mb.paving = new MeshBuilder();
  crepidoma(B, W, L, { paving:B.mb.paving, steps, stepH: o.stepH ?? 0.36, tread: o.tread ?? 0.45, seed, detail, foundation: o.foundation ?? 3, arcade: o.arcade });
  const crepH = steps * (o.stepH ?? 0.36);
  const xs = o.plan?.xs ?? columnAxes(2 * ax, n, 1);
  const zP = o.plan?.zP ?? L / 2 - e;
  const porchD = o.porchDepth ?? 2.2 * D;
  const z1 = o.plan?.z1 ?? zP - porchD;
  const z0 = o.plan?.z0 ?? (o.amphi ? -zP + porchD : -L / 2 + 0.2);
  const fine = detail * (o.columnDetail ?? 1);
  // Volutes are read from below, never at arm's length.
  const shape = { order, height: colH, diameter: D, detail: fine, head: order === 'ionic' ? Math.min(fine, .45) : fine, banded: o.banded };
  const colGeo = columnGeometry(shape);
  // The outer columns of an Ionic front carry a volute on the diagonal (Smith 1892, no. 408).
  const endGeo = o.plan && order === 'ionic' && columnGeometry({ ...shape, corner: true });
  const m4 = new THREE.Matrix4();
  const rows = o.amphi ? [zP, -zP] : [zP];
  for (const z of rows) xs.forEach((x, i) => {
    const r = hash3(seed, i, Math.round(z)), end = endGeo && (i === 0 || i === xs.length - 1);
    const turn = end ? (x > 0 ? (z > 0 ? 0 : PI / 2) : z > 0 ? -PI / 2 : PI) : o.plan ? (z < 0 ? PI : 0) : Math.floor(r * 4) * (PI / 2);
    m4.makeRotationY(turn).setPosition(x, 0, z);
    B.addInstance(end ? 'cornerColumns' : 'columns', end ? endGeo.geometry : colGeo.geometry, m4);
    B.occCyl(x, z, D / 2, 0, colH);
  });
  // cella walls (full width) from z0 to z1
  const cw = o.plan?.cw ?? W - 0.3;
  const t = o.plan?.t ?? Math.max(0.5, 0.45 * D);
  cella(B, {cw,z0,z1,t,h:colH,floorY:0,doorH:colH*.7,
    doorW:o.plan?.doorW??Math.min(cw*.36,colH*.42),
    frontAntae:o.plan?.frontAntae??porchD-.4*D,
    backAntae:o.plan?.backAntae??(o.amphi?porchD-.4*D:0),
    screen:o.plan?.screen,eastSwing:o.plan?.eastSwing,solidBack:o.plan?.solidBack,darkFront:o.darkPorch??true,darkBack:!!o.amphi&&!o.plan?.solidBack});
  // entablature: around the whole rectangle at the wall line (walls carry it on the flanks)
  const fA = ci.abacus * 0.5 * 0.97, dA = Math.max(0.9 * D, ci.abacus * 0.9);
  const zE = zP, zB = o.amphi ? -zP : -L / 2 + fA + 0.1;
  const runs = [
    { run: new Run([-ax, zE], [ax, zE]), axes: xs.map((x) => x + ax), owner: true, id: 'front' },
    { run: new Run([ax, zE], [ax, zB]), axes: [0, zE - zB], owner: false, id: 'right' },
    { run: new Run([ax, zB], [-ax, zB]), axes: o.amphi ? xs.map((x) => ax - x).sort((a, b) => a - b) : [0, 2 * ax], owner: true, id: 'back' },
    { run: new Run([-ax, zB], [-ax, zE]), axes: [0, zE - zB], owner: false, id: 'left' },
  ];
  let yTop = 0;
  const tw = 0.44 * D;
  for (const R of runs) {
    if (order === 'doric') {
      const axesFull = R.owner ? R.axes : (() => { const a = []; const nn = Math.max(1, Math.round(R.run.len / (2.3 * D))); for (let i = 0; i <= nn; i++) a.push((R.run.len * i) / nn); return a; })();
      const res = doricRun(B, R.run, { y0: colH, D, fA, dA, hA: 0.72 * D, hF: 0.72 * D, hG: 0.38 * D, tw, triglyphs: triglyphCentres(axesFull, fA, tw), axes: axesFull, owner: R.owner, detail, seed, plaques: !!o.plaques, gild: o.gild ?? 0, metopes: B.info.metopes, runId: R.id });
      yTop = res.yTop;
    } else {
      const res = ionicRun(B, R.run, { ...o.plan?.cornice, y0: colH, D, fA, dA, owner: R.owner, detail, gild: o.gild ?? 0, frieze: o.frieze ?? 'rosettes', ov: 0.5 * D });
      yTop = res.yCorona;
    }
  }
  const ovE = order === 'doric' ? 0.42 * D : 0.5 * D;
  B.occBox([-ax - fA - ovE, colH, zB - fA - ovE], [ax + fA + ovE, yTop, zE + fA + ovE]);
  const pitch = ((o.pitch ?? 15) * PI) / 180;
  const hR = 0.32 * D, simaH = 0.24 * D;
  for (const R of [runs[0], runs[2]]) {
    pediment(B, R.run, { yBase: yTop, fA, ov: ovE, D, pitch, hR, simaH, returnWidth:o.plan?.returnWidth, acroteria: o.acroteria ?? 'palmette', corners: o.corners ?? 'palmette', detail, gild: o.gild ?? 0, pediments: B.info.pediments, acroScale: o.acroScale ?? 1.1 });
  }
  const half = ax + fA + ovE;
  const yEaves = yTop + hR / Math.cos(pitch);
  // Stop the side fascia behind the mitred return so there is only
  // one face on the gable plane.
  const inset=o.plan?.returnWidth ? .03*D : 0;
  const stop=o.plan?.returnWidth ? ovE+.5*D : 0;
  for(const s of [-1,1])box(B.marble,
    [s<0 ? -half+inset : half-.35*D, yTop, zB-fA-ovE+stop],
    [s<0 ? -half+.35*D : half-inset, yEaves, zE+fA+ovE-stop],
    .01*D,[.05,.3,.6,0]);
  const roof = tiledRoof(B, { xo: half, z0: zB - fA - ovE + 0.1 * D, z1: zE + fA + ovE - 0.1 * D, yEaves, pitch, antefixes: detail > 0.3, ridgePalmettes: false, gild: o.gild ?? 0, antefixH: Math.min(0.45, 0.24 * D) });
  B.occFn([-half, yTop, zB - fA - ovE], [half, roof.yRidge, zE + fA + ovE], (x, y) => y < yEaves + (half - Math.abs(x)) * Math.tan(pitch));
  // porch ceiling
  if (!o.plan?.openCeiling) box(B.mb.interior, [-ax - fA + dA * 0.5, colH + 0.5 * D, z1], [ax + fA - dA * 0.5, colH + 0.5 * D + 0.3, zE], 0, [0.4, 0, 0, 0]);
  B.occBox([-ax, colH + 0.5 * D, z1], [ax, colH + 0.8 * D, zE]);
  // statue slots flanking the front steps
  if (o.flankStatues !== false) for (const s of [-1, 1]) B.info.statues.push({ pos: [s * (W / 2 + 0.6), -crepH, L / 2 + steps * (o.tread ?? 0.45) + 1.2], dir: [0, 0, 1], size: colH * 0.32, tag: 'temple-flank', needsPedestal: true });
  if (o.banners) {
    for (let i = 0; i < n - 1; i++) if (!(n % 2 === 0 && i === (n - 2) / 2)) B.info.banners.push({ pos: [(xs[i] + xs[i + 1]) / 2, colH - 0.1, z1 + 0.3], dir: [0, 0, 1], width: 1.8, height: colH * 0.6, size: colH * 0.6, tag: 'temple-porch', anchor: 'top-centre', priority: 2 });
  }
  B.info.anchors = { W, L, D, colH, crepH, yTop, yEaves, yRidge: roof.yRidge, pitch };
  B.info.footprint = { hw: W / 2 + steps * (o.tread ?? 0.45) + 0.3, hd: L / 2 + steps * (o.tread ?? 0.45) + 0.3 };
  B.genMs = Math.round(performance.now() - t0);
  return B;
}
