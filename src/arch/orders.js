// Classical orders: fluted shafts with entasis, Attic bases, Doric / Ionic / Corinthian capitals.
// All dimensions in metres, column local frame: axis = +Y, base of the column at y = 0, front = +Z.
import * as THREE from 'three';
import { MeshBuilder, lathe, surface, box, boxC, tube, ellipsoid, lerp, clamp, smooth, hash3 } from './geom.js';
import { corinthianCapital } from './acanthus.js';
import { atticBase, capital, ionicCapital } from './ionic.js';

export const ORDER_DEFAULTS = {
  doric: { hd: 5.5, flutes: 20, taper: 0.78, base: false },
  ionic: { hd: 9.0, flutes: 24, taper: 0.83, base: true },
  corinthian: { hd: 10.0, flutes: 24, taper: 0.84, base: true },
};

/** detail level → segment counts */
export function seg(detail, lo, hi) { return Math.max(lo, Math.round(lerp(lo, hi, clamp(detail, 0, 1)))); }

/**
 * Shaft radius profile with entasis.  t ∈ [0,1] along the shaft.
 */
export function shaftRadius(R0, taper, entasis, t, apo = 0) {
  let r = lerp(R0, R0 * taper, Math.pow(t, 1.15)) + entasis * R0 * Math.sin(Math.PI * Math.min(1, t * 1.1));
  if (apo > 0) { // apophyge: small flare at both ends (Ionic / Corinthian)
    r += apo * R0 * (Math.exp(-t * 60) + Math.exp(-(1 - t) * 60) * 0.7);
  }
  return r;
}

/**
 * Fluted shaft between y0 and y1.
 * o: { R0, taper, entasis, flutes, fillet (0 = Doric sharp arris, >0 fillet fraction), depth (fraction of flute pitch),
 *      detail, apo, grooves: [y...] incised rings (absolute y), ends: [m, m] plain shaft left below and above
 *      flutes with a fillet, whose ends are cut round,
 *      seed, streak, jointOffset (shader drum joints), broken: {fn(y, angle) → radius delta} }
 */
export function flutedShaft(mb, y0, y1, o) {
  const F = o.flutes, H = y1 - y0;
  const S = o.fillet > 0 ? seg(o.detail, 3, 6) : seg(o.detail, 3, 7);
  const pitch = (Math.PI * 2) / F;
  // A flute between fillets ends in a half circle, a little inside the shaft.
  const ends = o.fillet > 0 && o.ends, cap = (o.R0 * (1 - o.fillet) * pitch) / 2;
  const open = (y) => {
    if (!ends) return 1;
    const d = Math.min(y - y0 - ends[0], y1 - ends[1] - y) / cap;
    return d <= 0 ? 0 : d >= 1 ? 1 : Math.sqrt(1 - (1 - d) ** 2);
  };
  // v samples: denser near the ends + grooves
  const vs = new Set();
  const nRows = ends && !o.broken ? seg(o.detail, 4, 7) : seg(o.detail, 5, 10);
  for (let i = 0; i <= nRows; i++) vs.add(i / nRows);
  if (ends) for (const f of o.detail < 0.3 ? [0, 0.3, 1] : [0, 0.06, 0.22, 0.52, 1]) { vs.add((ends[0] + cap * f) / H); vs.add(1 - (ends[1] + cap * f) / H); }
  for (const g of o.grooves || []) { const t = (g - y0) / H; const w = 0.012 / H; vs.add(t - w); vs.add(t); vs.add(t + w); }
  if (o.footBevel) vs.add(o.footBevel / H);
  if (o.extraRows) for (const t of o.extraRows) vs.add(t);
  const vArr = [...vs].filter((v) => v >= 0 && v <= 1).sort((a, b) => a - b);
  const vFlute = ends && vArr.filter((v) => v * H > ends[0] - 1e-6 && (1 - v) * H > ends[1] - 1e-6);
  const R0 = o.R0, taper = o.taper, ent = o.entasis ?? 0.012, apo = o.apo ?? 0;
  const depthFrac = o.depth ?? (o.fillet > 0 ? 0.44 : 0.25);
  // A circular flute through the two arrises with a fixed central
  // depth. Intersect each radial sample with that arc. The slope stays
  // finite at the edges even at small projected column diameters.
  let arc;
  if(o.circularFlutes&&!o.fillet){
    const half=Math.sin(pitch/2),depth=2*half*depthFrac;
    const sag=depth-(1-Math.cos(pitch/2));
    if(sag>0&&sag<half){
      const radius=(half*half+sag*sag)/(2*sag);
      arc={radius,centre:1-depth+radius};
    }
  }
  const grooveFn = (y) => {
    let d = 0;
    for (const g of o.grooves || []) d = Math.max(d, 1 - Math.abs(y - g) / 0.012);
    return clamp(d, 0, 1);
  };
  const jo = o.jointOffset ?? 0;
  const broken = o.broken;
  for (let f = 0; f < F; f++) {
    const a0 = f * pitch + (o.phase ?? 0);
    const strips = o.fillet > 0
      ? [{ k0: 0, k1: o.fillet, kind: 'fillet' }, { k0: o.fillet, k1: 1, kind: 'flute' }]
      : [{ k0: 0, k1: 1, kind: 'flute' }];
    for (const st of strips) {
      const us = [];
      const ns = st.kind === 'fillet' ? (ends && o.detail > 0.85 ? 2 : 1) : S;
      for (let i = 0; i <= ns; i++) us.push(i / ns);
      const fn = (u, v, out) => {
        const y = y0 + v * H, t = v;
        const R = shaftRadius(R0, taper, ent, t, apo);
        const lost = ((1 - o.fillet) / 2) * (1 - open(y));
        const k = ends ? (st.kind === 'fillet' ? lerp(-lost, st.k1 + lost, u) : lerp(st.k0 + lost, st.k1 - lost, u)) : lerp(st.k0, st.k1, u);
        const ang = a0 + k * pitch;
        let r = R;
        if(arc){
          const a=(k-.5)*pitch,offset=arc.centre*Math.sin(a);
          r=R*(arc.centre*Math.cos(a)-Math.sqrt(Math.max(0,arc.radius**2-offset**2)));
        }else if (st.kind === 'flute') {
          const kk = u; // 0..1 across the flute
          const chord = 2 * R * Math.sin(((st.k1 - st.k0) * pitch) / 2);
          let depth = chord * depthFrac;
          depth *= open(y);
          const prof = o.fillet > 0 ? Math.sqrt(Math.max(0, 1 - (2 * kk - 1) ** 2)) : Math.pow(Math.max(0, 1 - (2 * kk - 1) ** 2), 0.62);
          r = R - depth * prof;
        }
        r -= 0.011 * R0 * grooveFn(y);
        // A rubbed edge at the bearing plane, following the flutes.
        if (o.footBevel) r -= Math.max(0, o.footBevel - v * H);
        if (broken) r += broken(y, ang, r);
        out[0] = r * Math.sin(ang); out[1] = y; out[2] = r * Math.cos(ang);
      };
      const auxFn = (u, v) => {
        const y = y0 + v * H;
        let cav = 0, edge = 0;
        if (st.kind === 'flute') { const kk = u; const p = 1 - (2 * kk - 1) ** 2; cav = 0.18 * p * (ends ? open(y) : 1); edge = (u === 0 || u === 1) ? 0.7 : 0; }
        else edge = 0.35;
        cav = Math.max(cav, grooveFn(y) * 0.9);
        return [cav, edge, o.streak ?? 0.6, 1 + (y + jo) / 100];
      };
      surface(mb, fn, ns, 1, { us, vs: ends && st.kind === 'flute' ? vFlute : vArr, aux: auxFn });
    }
  }
}

// ------------------------------------------------------------------------------ Doric capital
/** Doric capital on a shaft of top radius r1 (incl. annulets, echinus, abacus). Returns height. */
export function doricCapital(mb, D, r1, y0, o = {}) {
  const detail = o.detail ?? 1;
  const segs = seg(detail, 24, 72);
  const hAnn = 0.06 * D, hEch = 0.22 * D, hAb = 0.17 * D;
  const ab = (o.abacus ?? 1.1) * D;
  const rFlute = r1 * 0.94;
  // annulets (4 small steps) + start of echinus
  const pr = [[rFlute, y0, 0.6, 0, true], [r1 * 1.0, y0 + 0.004 * D, 0.5, 0, true]];
  for (let i = 0; i < 4; i++) {
    const yy = y0 + 0.008 * D + i * (hAnn / 4);
    const rr = r1 * (1.005 + 0.012 * i);
    pr.push([rr, yy, 0.35, 0.2, true]);
    pr.push([rr + 0.01 * D, yy + 0.004 * D, 0.1, 0.6]);
    pr.push([rr + 0.01 * D, yy + hAnn / 4 - 0.004 * D, 0.1, 0.6]);
    pr.push([rr, yy + hAnn / 4, 0.35, 0.2, true]);
  }
  const ey0 = y0 + hAnn + 0.008 * D;
  const rb = r1 * 1.06, rt = ab * 0.5 * 0.98;
  if (!o.decorated) {
    const n = seg(detail, 6, 12);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      // classical echinus: steep conical flare that rounds over at the top
      const r = lerp(rb, rt, Math.pow(Math.sin((t * Math.PI) / 2), 1.25));
      pr.push([r, ey0 + t * hEch, i === n ? 0 : 0.05, i === n ? 0.6 : 0]);
    }
    pr.push([rt * 0.97, ey0 + hEch + 0.002 * D, 0.5, 0, true]);
    lathe(mb, pr, segs, { streak: 0.3 });
  } else {
    lathe(mb, pr, segs, { streak: 0.3 });
    // echinus with egg-and-dart band
    const nEgg = Math.round(lerp(28, 40, clamp(D / 2, 0, 1)));
    const nA = seg(detail, nEgg * 3, nEgg * 4), nT = seg(detail, 5, 8);
    surface(mb, (u, v, out) => {
      const a = u * Math.PI * 2;
      const r0 = lerp(rb, rt, Math.pow(Math.sin((v * Math.PI) / 2), 1.25));
      const k = (u * nEgg) % 1;
      const band = smooth(0.15, 0.4, v) * (1 - smooth(0.75, 0.95, v));
      const egg = Math.pow(Math.max(0, 1 - ((k - 0.5) / 0.36) ** 2), 0.6);
      const dart = Math.max(0, 1 - Math.abs(k) / 0.05) + Math.max(0, 1 - Math.abs(k - 1) / 0.05);
      const rim = Math.abs(Math.abs(k - 0.5) - 0.41) < 0.04 ? 0.6 : 0;
      const r = r0 + band * 0.018 * D * (egg - 0.8 * (1 - egg) - 0.4 * rim + dart * 0.6);
      out[0] = r * Math.sin(a); out[1] = ey0 + v * hEch; out[2] = r * Math.cos(a);
    }, nA, nT, {
      closedU: true,
      aux: (u, v) => { const k = (u * nEgg) % 1; const band = smooth(0.15, 0.4, v) * (1 - smooth(0.75, 0.95, v)); return [band * (1 - Math.pow(Math.max(0, 1 - ((k - 0.5) / 0.36) ** 2), 0.5)) * 0.8, 0, 0.3, 0]; },
    });
    lathe(mb, [[rt * 0.6, ey0 + hEch, 0, 0], [rt, ey0 + hEch, 0, 0]], segs, {});
  }
  // abacus (square slab with chamfered edges)
  const ya = ey0 + hEch;
  box(mb, [-ab / 2, ya, -ab / 2], [ab / 2, ya + hAb, ab / 2], 0.012 * D, [0.05, 0, 0.4, 0]);
  return ya + hAb - y0;
}

// ------------------------------------------------------------------------------ full column
const _colCache = new Map();
/**
 * Complete column geometry (cached by options).
 * @param {object} o
 * @param {'doric'|'ionic'|'corinthian'} o.order
 * @param {number} o.height total height incl. base & capital (m)
 * @param {number} [o.diameter] lower shaft diameter (default from order ratio)
 * @param {number} [o.detail=1] 0..1 tessellation level; [o.head]: that of the capital, which nobody meets as near as the foot
 * @param {boolean} [o.decorated] Doric: egg-and-dart echinus
 * @param {boolean} [o.base] override base presence; [o.plinth] Attic base plinth
 * @param {number} [o.flutes] [o.taper] [o.entasis]
 * @param {number} [o.neck] Ionic: height of a carved necking in diameters; the flutes stop below it.
 *   [o.rich] [o.corner] [o.banded]: see ionicCapital; [o.spread] [o.reeds]: see atticBase
 * @param {boolean} [o.capital=true] false → shaft (+base) only, flat top
 * @returns {{geometry: THREE.BufferGeometry, info: object}}
 */
export function columnGeometry(o = {}) {
  const key = JSON.stringify(o);
  if (_colCache.has(key)) return _colCache.get(key);
  const res = buildColumn(new MeshBuilder(), o);
  const out = { geometry: res.mb.geometry(), info: res.info };
  _colCache.set(key, out);
  return out;
}

/** Build a column into an existing builder (at the builder's current transform). */
export function buildColumn(mb, o = {}) {
  const order = o.order || 'doric';
  const d = ORDER_DEFAULTS[order];
  const H = o.height ?? 10;
  const D = o.diameter ?? H / d.hd;
  const detail = o.detail ?? 1, head = o.head ?? detail;
  const taper = o.taper ?? d.taper;
  const flutes = o.flutes ?? d.flutes;
  const hasBase = o.base ?? d.base;
  let y = 0;
  if (hasBase) y = atticBase(mb, D, { detail, plinth: o.plinth ?? (order === 'corinthian'), spread: o.spread, reeds: o.reeds });
  // capital height estimate first
  const capH = o.capital === false ? 0 : order === 'doric' ? 0.06 * D + 0.008 * D + 0.22 * D + 0.17 * D : order === 'ionic' ? capital.height * D : 1.17 * D;
  const shaftTop = H - capH;
  const R0 = D / 2;
  const r1 = shaftRadius(R0, taper, o.entasis ?? 0.012, 1, order === 'doric' ? 0 : 0.04);
  const grooves = order === 'doric' && o.capital !== false ? [shaftTop - 0.05 * D, shaftTop - 0.065 * D, shaftTop - 0.08 * D] : [];
  flutedShaft(mb, y, shaftTop, {
    R0, taper, entasis: o.entasis ?? 0.012, flutes, fillet: order === 'doric' ? 0 : 0.2,
    detail, apo: order === 'doric' ? 0 : 0.04, ends: order === 'doric' ? null : [0.045 * D, (o.neck ? o.neck + 0.075 : 0.045) * D], grooves,
    circularFlutes:o.circularFlutes, footBevel: o.footBevel, jointOffset: o.jointOffset ?? 0, streak: 0.65,
  });
  let ch = 0;
  if (o.capital === false) {
    lathe(mb, [[r1 * 0.9, shaftTop, 0, 0], [0.0001, shaftTop, 0, 0]], seg(detail, 16, 40), {});
  } else if (order === 'doric') ch = doricCapital(mb, D, r1, shaftTop, { detail: head, decorated: o.decorated, abacus: o.abacus });
  else if (order === 'ionic') ch = ionicCapital(mb, D, r1, shaftTop, { detail: head, rich: o.rich, corner: o.corner, banded: o.banded });
  else ch = corinthianCapital(mb, D, r1, shaftTop, { detail: head });
  const info = {
    order, D, R0, Dtop: r1 * 2, baseH: y, shaftTop, capH: ch, height: shaftTop + ch,
    abacus: order === 'doric' ? (o.abacus ?? 1.1) * D : order === 'ionic' ? 1.36 * D : 1.42 * D,
  };
  return { mb, info };
}

/** column dimensions without building geometry (for layout) */
export function columnInfo(o = {}) {
  const order = o.order || 'doric';
  const d = ORDER_DEFAULTS[order];
  const H = o.height ?? 10, D = o.diameter ?? H / d.hd;
  const head = order === 'ionic' && { shaftTop: H - capital.height * D, Dtop: 2 * shaftRadius(D / 2, o.taper ?? d.taper, o.entasis ?? 0.012, 1, 0.04) };
  return { order, D, height: H, abacus: order === 'doric' ? (o.abacus ?? 1.1) * D : order === 'ionic' ? 1.36 * D : 1.42 * D, ...head };
}

export { atticBase, ionicCapital, hash3, ellipsoid, tube, boxC };
