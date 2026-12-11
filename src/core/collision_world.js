// Spatial-Hashed 2.5D Capsule & Camera Spring-Arm Collision World for Classical Athens (406 BCE).
// Handles:
//   - All 5,285 procedural neighborhood houses (exact OBB footprints)
//   - All 8 enterable hero houses (hollow 4-wall + split front doorway + live open/close door blocker + interior fixtures)
//   - Major monuments (temple cellas, Propylaea flanking wings w/ open gateway, Stoa back/side walls w/ open colonnade,
//     Tholos, Rotunda columns + statue plinths, Lysikrates Choregic Shrine, altars, fountains, benches)
//   - Themistoclean Fortification Wall & Long Walls (cleanly carved open at all historic city gates!)
//   - All 7,281 tree trunks (olive, cypress, plane, stone pine cylinders)
//   - Dynamic moving ox-carts (live OBBs polled each frame)
//   - 3rd-person camera spring-arm raycast (`raycastCameraArm`) so camera NEVER clips inside walls!
import { heightAt } from '../world/athens_heightfield.js';
import { MONUMENTS_406BCE } from '../data/monuments_406bce.js';
import { THEMISTOCLEAN_WALL_RING, HISTORIC_GATES, LONG_WALLS } from '../city/athens_master_plan.js';
import { bearingToRotY } from '../geo/enu.js';

const CELL_SIZE = 16.0;
const INV_CELL = 1.0 / CELL_SIZE;

function cellKey(gx, gz) {
  return ((gx + 8192) << 15) | ((gz + 8192) & 0x7fff);
}

function clamp(v, lo, hi) {
  return v < lo ? lo : (v > hi ? hi : v);
}

/**
 * Exact 2D ray-vs-AABB intersection in local OBB space:
 * Ray: P(t) = (ox + t*dx, oz + t*dz) for t in [0, 1].
 * Returns earliest entry t in [0, 1] or null if no hit.
 */
function raySlab2D(ox, oz, dx, dz, hw, hd) {
  let tMin = 0.0;
  let tMax = 1.0;

  if (Math.abs(dx) < 1e-7) {
    if (ox < -hw || ox > hw) return null;
  } else {
    const inv = 1.0 / dx;
    let t1 = (-hw - ox) * inv;
    let t2 = (hw - ox) * inv;
    if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }

  if (Math.abs(dz) < 1e-7) {
    if (oz < -hd || oz > hd) return null;
  } else {
    const inv = 1.0 / dz;
    let t1 = (-hd - oz) * inv;
    let t2 = (hd - oz) * inv;
    if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }

  return tMin >= 0.0 && tMin <= 1.0 ? tMin : null;
}

/** Exact 2D ray-vs-circle intersection for t in [0, 1]. */
function rayCircle2D(ox, oz, dx, dz, cx, cz, r) {
  const fx = ox - cx;
  const fz = oz - cz;
  const a = dx * dx + dz * dz;
  if (a < 1e-8) return null;
  const b = 2.0 * (fx * dx + fz * dz);
  const c = fx * fx + fz * fz - r * r;
  let disc = b * b - 4.0 * a * c;
  if (disc < 0) return null;
  disc = Math.sqrt(disc);
  const t1 = (-b - disc) / (2.0 * a);
  if (t1 >= 0.0 && t1 <= 1.0) return t1;
  const t2 = (-b + disc) / (2.0 * a);
  if (t2 >= 0.0 && t2 <= 1.0 && c < 0) return 0.0;
  return null;
}

export class AthensCollisionWorld {
  constructor() {
    this.grid = new Map(); // cellKey -> Array<collider>
    this.staticCount = 0;
    this.dynamicProviders = []; // Array<() => Array<collider>>
    this._queryStamp = 0;
    this._scratchCandidates = [];
  }

  /** Insert a static OBB collider into every spatial cell it overlaps. */
  addOBB({
    cx, cz, halfW, halfD, rotY = 0, minY = -1e4, maxY = 1e4,
    tag = 'wall', isPassable = null, blocksCamera = true,
  }) {
    if (halfW <= 0.01 || halfD <= 0.01) return;
    const cosR = Math.cos(rotY);
    const sinR = Math.sin(rotY);
    const extX = Math.abs(halfW * cosR) + Math.abs(halfD * sinR);
    const extZ = Math.abs(halfW * sinR) + Math.abs(halfD * cosR);
    const col = {
      kind: 'obb',
      cx, cz, halfW, halfD, cosR, sinR,
      minY, maxY, tag, isPassable, blocksCamera,
      _stamp: 0,
    };
    this._insert(col, cx - extX, cx + extX, cz - extZ, cz + extZ);
  }

  /** Insert a static Cylinder collider into every spatial cell it overlaps. */
  addCylinder({
    cx, cz, radius, minY = -1e4, maxY = 1e4,
    tag = 'pillar', isPassable = null, blocksCamera = true,
  }) {
    if (radius <= 0.01) return;
    const col = {
      kind: 'cyl',
      cx, cz, radius,
      minY, maxY, tag, isPassable, blocksCamera,
      _stamp: 0,
    };
    this._insert(col, cx - radius, cx + radius, cz - radius, cz + radius);
  }

  /** Register a dynamic collider provider (e.g. rolling ox-carts). */
  addDynamicProvider(fn) {
    if (typeof fn === 'function') this.dynamicProviders.push(fn);
  }

  _insert(col, minX, maxX, minZ, maxZ) {
    const gx0 = Math.floor(minX * INV_CELL);
    const gx1 = Math.floor(maxX * INV_CELL);
    const gz0 = Math.floor(minZ * INV_CELL);
    const gz1 = Math.floor(maxZ * INV_CELL);
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const k = cellKey(gx, gz);
        let bucket = this.grid.get(k);
        if (!bucket) {
          bucket = [];
          this.grid.set(k, bucket);
        }
        bucket.push(col);
      }
    }
    this.staticCount++;
  }

  /** Helper: place a local-space OBB inside an oriented building frame (spec.x, spec.z, spec.rotY). */
  _addLocalOBB(spec, lx, lz, halfW, halfD, minY, maxY, tag, opts = {}) {
    const cosR = Math.cos(spec.rotY);
    const sinR = Math.sin(spec.rotY);
    const cx = spec.x + lx * cosR + lz * sinR;
    const cz = spec.z - lx * sinR + lz * cosR;
    this.addOBB({
      cx, cz, halfW, halfD, rotY: spec.rotY, minY, maxY, tag,
      isPassable: opts.isPassable || null,
      blocksCamera: opts.blocksCamera ?? true,
    });
  }

  /** Helper: place a local-space Cylinder inside an oriented building frame. */
  _addLocalCyl(spec, lx, lz, radius, minY, maxY, tag, opts = {}) {
    const cosR = Math.cos(spec.rotY);
    const sinR = Math.sin(spec.rotY);
    const cx = spec.x + lx * cosR + lz * sinR;
    const cz = spec.z - lx * sinR + lz * cosR;
    this.addCylinder({
      cx, cz, radius, minY, maxY, tag,
      blocksCamera: opts.blocksCamera ?? false,
    });
  }

  /** Populate all 5,285 procedural neighborhood houses (skipping any near enterable hero shells). */
  populateNeighborhoodHouses(houseColliders, enterableEntries = []) {
    if (!Array.isArray(houseColliders)) return;
    for (let i = 0; i < houseColliders.length; i++) {
      const h = houseColliders[i];
      // Never overlap a hero enterable building footprint
      let overlapsHero = false;
      for (let j = 0; j < enterableEntries.length; j++) {
        const s = enterableEntries[j].spec;
        if (Math.hypot(h.cx - s.x, h.cz - s.z) < 7.2) {
          overlapsHero = true;
          break;
        }
      }
      if (overlapsHero) continue;
      this.addOBB({
        cx: h.cx,
        cz: h.cz,
        halfW: h.halfW,
        halfD: h.halfD,
        rotY: h.rotY,
        minY: h.minY,
        maxY: h.maxY,
        tag: 'house',
      });
    }
  }

  /**
   * Populate hollow 4-wall + split front doorway + live swinging door blocker + interior fixtures
   * for all 8 enterable hero buildings!
   */
  populateEnterableBuildings(entries) {
    if (!Array.isArray(entries)) return;
    const wallT = 0.44;
    const halfT = wallT * 0.5;
    const doorHalfOpen = 1.18; // Leaves a generous 2.36m clear doorway opening once door opens

    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      const s = entry.spec;
      const hw = s.w * 0.5;
      const hd = s.d * 0.5;
      const minY = entry.floorY - 2.0;
      const maxY = entry.floorY + s.h + 1.2;

      // Back wall (-Z)
      this._addLocalOBB(s, 0, -hd + halfT, hw, halfT, minY, maxY, `enterable-wall:${s.id}`);
      // Left wall (-X)
      this._addLocalOBB(s, -hw + halfT, 0, halfT, hd, minY, maxY, `enterable-wall:${s.id}`);
      // Right wall (+X)
      this._addLocalOBB(s, hw - halfT, 0, halfT, hd, minY, maxY, `enterable-wall:${s.id}`);

      // Front wall (+Z) split cleanly around centered doorway opening x in [-doorHalfOpen, +doorHalfOpen]
      const wingLen = Math.max(0.3, hw - doorHalfOpen);
      const wingCenter = doorHalfOpen + wingLen * 0.5;
      this._addLocalOBB(s, -wingCenter, hd - halfT, wingLen * 0.5, halfT, minY, maxY, `enterable-wall:${s.id}`);
      this._addLocalOBB(s,  wingCenter, hd - halfT, wingLen * 0.5, halfT, minY, maxY, `enterable-wall:${s.id}`);

      // Dynamic closed-door blocker: SOLID when doorOpenT <= 0.40, PASSABLE when swung open!
      this._addLocalOBB(s, 0, hd - halfT, doorHalfOpen + 0.08, halfT * 0.85, minY, entry.floorY + 2.6, `door:${s.id}`, {
        isPassable: () => entry.doorOpenT > 0.40,
        blocksCamera: true,
      });

      // Solid interior centerpiece fixtures so player walks around kilns, bread ovens, hearths & wellheads
      if (s.archetype === 'andron_courtyard') {
        // Courtyard stone wellhead / altar slightly offset in courtyard
        this._addLocalCyl(s, -1.65, 0.35, 0.72, entry.floorY, entry.floorY + 1.4, `interior-prop:${s.id}`);
      } else if (s.archetype === 'pottery_workshop') {
        // Blazing domed terracotta pottery kiln in back-right corner
        this._addLocalCyl(s, hw - 1.95, -hd + 2.05, 1.35, entry.floorY, entry.floorY + 2.6, `interior-prop:${s.id}`);
      } else if (s.archetype === 'bakery') {
        // Masonry bread oven & rotary stone mill
        this._addLocalCyl(s, hw - 1.85, -hd + 1.95, 1.30, entry.floorY, entry.floorY + 2.4, `interior-prop:${s.id}`);
      } else if (s.archetype === 'tavern') {
        // Central tavern hearth
        this._addLocalCyl(s, 0.0, -0.65, 0.92, entry.floorY, entry.floorY + 1.4, `interior-prop:${s.id}`);
      } else if (s.archetype === 'olive_press') {
        // Heavy stone olive-press vat
        this._addLocalCyl(s, 0.0, -0.9, 1.05, entry.floorY, entry.floorY + 1.6, `interior-prop:${s.id}`);
      }
    }
  }

  /** Populate solid temple cellas, Stoa back walls, Tholos, Rotundas, Choragic Shrine & Tripods props. */
  populateMonumentsAndProps() {
    for (const [id, m] of Object.entries(MONUMENTS_406BCE)) {
      if (!m || !m.enu) continue;
      const [mx, mz] = m.enu;
      const gy = heightAt(mx, mz);
      const rotY = bearingToRotY(m.bearingDeg || 0);
      const h = (m.colH || m.height || 7.5) + 4.0;

      // Circular Tholos wall
      if (m.radius) {
        this.addCylinder({
          cx: mx, cz: mz, radius: m.radius * 0.92,
          minY: gy - 2.0, maxY: gy + h, tag: `monument:${id}`,
        });
        continue;
      }

      // Propylaea: open central ceremonial gateway + solid flanking north & south marble wings!
      if (id === 'propylaea') {
        const spec = { x: mx, z: mz, rotY };
        this._addLocalOBB(spec, -7.8, 0, 4.0, 9.5, gy - 2.0, gy + 12.0, 'monument:propylaea-wing');
        this._addLocalOBB(spec,  7.8, 0, 4.0, 9.5, gy - 2.0, gy + 12.0, 'monument:propylaea-wing');
        continue;
      }

      // Theatre of Dionysus & Pnyx are open amphitheatres / assembly terraces — keep freely walkable!
      if (id === 'theatre_dionysus' || id === 'pnyx' || id === 'dionysus_sanctuary' || id === 'aiakeion') {
        continue;
      }

      // Colossal Athena Promachos bronze statue pedestal
      if (id === 'athena_promachos') {
        this.addOBB({
          cx: mx, cz: mz, halfW: 2.8, halfD: 2.8, rotY,
          minY: gy - 1.5, maxY: gy + 10.5, tag: 'monument:athena_promachos',
        });
        continue;
      }

      const W = m.W || 10.0;
      const L = m.L || m.D || 10.0;

      // Stoas: solid back wall + solid side return walls so the front colonnade stays 100% walkable!
      if (id.includes('stoa') || id === 'brauroneion' || id === 'se_fountain_house') {
        const spec = { x: mx, z: mz, rotY };
        const hw = W * 0.5;
        const hd = L * 0.5;
        this._addLocalOBB(spec, 0, -hd + 0.45, hw, 0.45, gy - 2.0, gy + h, `monument:${id}`);
        this._addLocalOBB(spec, -hw + 0.45, 0, 0.45, hd, gy - 2.0, gy + h, `monument:${id}`);
        this._addLocalOBB(spec,  hw - 0.45, 0, 0.45, hd, gy - 2.0, gy + h, `monument:${id}`);
        continue;
      }

      // Peripteral temples: solid inner marble cella (54% W x 60% L) PLUS perimeter column cylinders
      // so approach stairs & peristyle stay walkable while players weave cleanly between solid marble columns!
      const isTemple = id === 'parthenon' || id === 'erechtheion' || id === 'hephaisteion'
        || id === 'athena_nike' || id === 'olympieion' || id === 'temple_ares';
      const scaleW = isTemple ? 0.54 : 0.88;
      const scaleL = isTemple ? 0.60 : 0.88;
      this.addOBB({
        cx: mx,
        cz: mz,
        halfW: W * 0.5 * scaleW,
        halfD: L * 0.5 * scaleL,
        rotY,
        minY: gy - 2.0,
        maxY: gy + h,
        tag: `monument:${id}`,
      });
      if (id === 'parthenon' || id === 'hephaisteion' || id === 'erechtheion') {
        const spec = { x: mx, z: mz, rotY };
        const nX = id === 'parthenon' ? 8 : (id === 'hephaisteion' ? 6 : 6);
        const nZ = id === 'parthenon' ? 17 : (id === 'hephaisteion' ? 13 : 8);
        const colR = id === 'parthenon' ? 0.92 : (id === 'hephaisteion' ? 0.52 : 0.44);
        const spanW = W * 0.46;
        const spanL = L * 0.46;
        for (let ix = 0; ix < nX; ix++) {
          const lx = -spanW + (2 * spanW * ix) / Math.max(1, nX - 1);
          this._addLocalCyl(spec, lx, -spanL, colR, gy - 1.0, gy + h, `monument:${id}-col`, { blocksCamera: true });
          this._addLocalCyl(spec, lx,  spanL, colR, gy - 1.0, gy + h, `monument:${id}-col`, { blocksCamera: true });
        }
        for (let iz = 1; iz < nZ - 1; iz++) {
          const lz = -spanL + (2 * spanL * iz) / Math.max(1, nZ - 1);
          this._addLocalCyl(spec, -spanW, lz, colR, gy - 1.0, gy + h, `monument:${id}-col`, { blocksCamera: true });
          this._addLocalCyl(spec,  spanW, lz, colR, gy - 1.0, gy + h, `monument:${id}-col`, { blocksCamera: true });
        }
      }
    }

    // 5 Classical Bronze Rotundas: solid central statue plinth + 8 perimeter column cylinders (open walkable portico!)
    const ROTUNDAS = [
      { x: -165, z: -155, r: 7.4 },
      { x: -540, z: -310, r: 7.4 },
      { x:  285, z:   55, r: 7.4 },
      { x: -652, z: -708, r: 8.6 },
      { x:  340, z:  265, r: 7.4 },
    ];
    for (let i = 0; i < ROTUNDAS.length; i++) {
      const rt = ROTUNDAS[i];
      const gy = heightAt(rt.x, rt.z);
      this.addCylinder({ cx: rt.x, cz: rt.z, radius: 1.55, minY: gy - 1.5, maxY: gy + 8.0, tag: 'monument:rotunda-plinth' });
      for (let c = 0; c < 8; c++) {
        const a = (c / 8) * Math.PI * 2;
        this.addCylinder({
          cx: rt.x + Math.cos(a) * rt.r,
          cz: rt.z + Math.sin(a) * rt.r,
          radius: 0.48,
          minY: gy - 1.5,
          maxY: gy + 9.0,
          tag: 'monument:rotunda-col',
        });
      }
    }

    // Street of the Tripods hero monuments, marble benches & wooden carts
    const tripodsGy = heightAt(220.0, 53.5);
    // Lysikrates Choregic Shrine square marble crepidoma & pedestal
    this.addOBB({
      cx: 220.0, cz: 53.5, halfW: 2.05, halfD: 2.05, rotY: 0.14,
      minY: tripodsGy - 1.5, maxY: tripodsGy + 9.5, tag: 'monument:lysikrates-shrine',
    });
    // Tripods foreground market handbarrow & supply cart
    this.addOBB({
      cx: 222.0, cz: 58.0, halfW: 0.85, halfD: 1.15, rotY: 0.35,
      minY: heightAt(222.0, 58.0) - 0.5, maxY: heightAt(222.0, 58.0) + 1.5, tag: 'prop:cart', blocksCamera: false,
    });
    this.addOBB({
      cx: 234.5, cz: -38.0, halfW: 1.0, halfD: 1.5, rotY: 0.15,
      minY: heightAt(234.5, -38.0) - 0.5, maxY: heightAt(234.5, -38.0) + 1.8, tag: 'prop:cart', blocksCamera: false,
    });
    // 6 Tripods marble street benches
    const benches = [
      [225.4, 57.6], [226.4, 36.8], [217.2, 32.0],
      [230.2, 16.5], [218.2, 10.6], [221.4, -12.6],
    ];
    for (const [bx, bz] of benches) {
      const bgy = heightAt(bx, bz);
      this.addCylinder({ cx: bx, cz: bz, radius: 0.72, minY: bgy - 0.5, maxY: bgy + 0.95, tag: 'prop:bench', blocksCamera: false });
    }
  }

  /** Populate Themistoclean Fortification Wall & Long Walls with clean walkable passages at all historic gates! */
  populateFortificationWalls() {
    const gates = Array.isArray(HISTORIC_GATES) ? HISTORIC_GATES : [];
    const nearGate = (x, z) => {
      for (let i = 0; i < gates.length; i++) {
        const g = gates[i];
        const gx = g.enu ? g.enu[0] : (g.x ?? 1e9);
        const gz = g.enu ? g.enu[1] : (g.z ?? 1e9);
        if (Math.hypot(x - gx, z - gz) < 8.5) return true;
      }
      return false;
    };

    const addWallPolyline = (pts, closed, tag) => {
      if (!pts || pts.length < 2) return;
      const segCount = closed ? pts.length : pts.length - 1;
      for (let i = 0; i < segCount; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        const dx = b[0] - a[0];
        const dz = b[1] - a[1];
        const totalLen = Math.hypot(dx, dz);
        if (totalLen < 1.0) continue;
        // Subdivide into ~12m chunks so historic gate openings carve cleanly out of the wall!
        const steps = Math.max(1, Math.ceil(totalLen / 12.0));
        const chunkLen = totalLen / steps;
        const rotY = Math.atan2(dx, dz);
        for (let s = 0; s < steps; s++) {
          const u = (s + 0.5) / steps;
          const cx = a[0] + dx * u;
          const cz = a[1] + dz * u;
          if (nearGate(cx, cz)) continue;
          const gy = heightAt(cx, cz);
          this.addOBB({
            cx, cz,
            halfW: 2.15,
            halfD: chunkLen * 0.5 + 0.25,
            rotY,
            minY: gy - 3.0,
            maxY: gy + 11.5,
            tag,
          });
        }
      }
    };

    addWallPolyline(THEMISTOCLEAN_WALL_RING, true, 'wall:themistoclean');
    if (LONG_WALLS?.north) addWallPolyline(LONG_WALLS.north, false, 'wall:long-north');
    if (LONG_WALLS?.south) addWallPolyline(LONG_WALLS.south, false, 'wall:long-south');
  }

  /** Populate Agora market stalls, crossroads marble herms, choregic pedestals & public fountains. */
  populateStreetObstacles({ marketStalls = [], herms = [] } = {}) {
    for (let i = 0; i < marketStalls.length; i++) {
      const st = marketStalls[i];
      if (!st || !Number.isFinite(st.x) || !Number.isFinite(st.z)) continue;
      const gy = heightAt(st.x, st.z);
      this.addOBB({
        cx: st.x,
        cz: st.z,
        halfW: (st.w ?? 2.6) * 0.45,
        halfD: (st.d ?? 1.8) * 0.45,
        rotY: st.rotY ?? st.yaw ?? 0,
        minY: gy - 0.5,
        maxY: gy + 2.5,
        tag: 'prop:market-stall',
        blocksCamera: false,
      });
    }
    for (let i = 0; i < herms.length; i++) {
      const h = herms[i];
      if (!h || !Number.isFinite(h[0]) || !Number.isFinite(h[1])) continue;
      const gy = heightAt(h[0], h[1]);
      // Compact solid marble pedestal core (smaller than crowd exclusion pad so sidewalks stay open!)
      const r = Math.min(1.15, Math.max(0.45, (h[2] ?? 1.6) * 0.42));
      this.addCylinder({
        cx: h[0], cz: h[1], radius: r,
        minY: gy - 0.5, maxY: gy + 2.8,
        tag: 'prop:herm-pedestal',
        blocksCamera: false,
      });
    }
    // Public marble fountains (Agora Krene & South Slope Krene)
    const fountains = [[-362.5, -454.5, 1.9], [148.0, 92.0, 1.7]];
    for (const [fx, fz, fr] of fountains) {
      const gy = heightAt(fx, fz);
      this.addCylinder({ cx: fx, cz: fz, radius: fr, minY: gy - 0.5, maxY: gy + 2.4, tag: 'prop:fountain', blocksCamera: true });
    }
  }

  /** Populate solid trunk cylinder colliders for all 7,281 Attica trees. */
  populateTreeTrunks(treeColliders) {
    if (!Array.isArray(treeColliders)) return;
    for (let i = 0; i < treeColliders.length; i++) {
      const t = treeColliders[i];
      this.addCylinder({
        cx: t.x,
        cz: t.z,
        radius: t.r,
        minY: t.y - 1.5,
        maxY: t.y + 4.5,
        tag: 'tree',
        blocksCamera: false, // Thin trunks shouldn't violently jitter 3rd-person camera
      });
    }
  }

  /** Collect all unique static + dynamic colliders overlapping an AABB. */
  _collect(minX, maxX, minZ, maxZ) {
    const stamp = ++this._queryStamp;
    const out = this._scratchCandidates;
    out.length = 0;

    const gx0 = Math.floor(minX * INV_CELL);
    const gx1 = Math.floor(maxX * INV_CELL);
    const gz0 = Math.floor(minZ * INV_CELL);
    const gz1 = Math.floor(maxZ * INV_CELL);
    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const bucket = this.grid.get(cellKey(gx, gz));
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const c = bucket[i];
          if (c._stamp !== stamp) {
            c._stamp = stamp;
            out.push(c);
          }
        }
      }
    }

    for (let p = 0; p < this.dynamicProviders.length; p++) {
      const dyn = this.dynamicProviders[p]();
      if (!dyn) continue;
      for (let i = 0; i < dyn.length; i++) {
        out.push(dyn[i]);
      }
    }
    return out;
  }

  /**
   * Resolve a vertical player capsule (x, z, feetY, radius, height) against ALL solid colliders
   * with 4 Gauss-Seidel iterations and silky tangential wall-sliding!
   * Mutates `velocity` (optional {x, z}) to strip ONLY the inward normal component on contact.
   */
  resolveCapsule(x, z, feetY, radius = 0.38, height = 1.72, velocity = null) {
    const pad = radius + 1.5;
    const candidates = this._collect(x - pad, x + pad, z - pad, z + pad);
    const headY = feetY + height;
    let cx = x;
    let cz = z;
    let hitCount = 0;
    let hitTag = null;
    let lastNx = 0;
    let lastNz = 0;

    for (let iter = 0; iter < 4; iter++) {
      let movedThisIter = false;
      for (let i = 0; i < candidates.length; i++) {
        const c = candidates[i];
        // Vertical clearance: allow walking cleanly on top of terraces/steps or under arches!
        if (feetY >= c.maxY - 0.20 || headY <= c.minY + 0.12) continue;
        if (c.isPassable && c.isPassable()) continue;

        let pushX = 0;
        let pushZ = 0;
        let nx = 0;
        let nz = 0;

        if (c.kind === 'cyl') {
          const dx = cx - c.cx;
          const dz = cz - c.cz;
          const minDist = c.radius + radius;
          const dSq = dx * dx + dz * dz;
          if (dSq >= minDist * minDist) continue;
          const d = Math.sqrt(dSq);
          if (d > 1e-5) {
            nx = dx / d;
            nz = dz / d;
            const pen = minDist - d;
            pushX = nx * pen;
            pushZ = nz * pen;
          } else {
            nx = 1; nz = 0;
            pushX = minDist;
          }
        } else {
          // OBB: transform capsule center to OBB local space
          const dx = cx - c.cx;
          const dz = cz - c.cz;
          const lx = dx * c.cosR - dz * c.sinR;
          const lz = dx * c.sinR + dz * c.cosR;

          const clx = clamp(lx, -c.halfW, c.halfW);
          const clz = clamp(lz, -c.halfD, c.halfD);
          const dlx = lx - clx;
          const dlz = lz - clz;
          const dSq = dlx * dlx + dlz * dlz;
          if (dSq >= radius * radius) continue;

          let pLx = 0;
          let pLz = 0;
          let nLx = 0;
          let nLz = 0;
          if (dSq > 1e-8) {
            const d = Math.sqrt(dSq);
            nLx = dlx / d;
            nLz = dlz / d;
            const pen = radius - d;
            pLx = nLx * pen;
            pLz = nLz * pen;
          } else {
            // Center strictly inside OBB: eject cleanly along shallowest face normal!
            const penX = c.halfW - Math.abs(lx) + radius;
            const penZ = c.halfD - Math.abs(lz) + radius;
            if (penX < penZ) {
              nLx = lx >= 0 ? 1 : -1;
              pLx = nLx * penX;
            } else {
              nLz = lz >= 0 ? 1 : -1;
              pLz = nLz * penZ;
            }
          }
          // Rotate local pushout & normal back to world XZ
          pushX = pLx * c.cosR + pLz * c.sinR;
          pushZ = -pLx * c.sinR + pLz * c.cosR;
          nx = nLx * c.cosR + nLz * c.sinR;
          nz = -nLx * c.sinR + nLz * c.cosR;
        }

        cx += pushX;
        cz += pushZ;
        hitCount++;
        hitTag = c.tag;
        lastNx = nx;
        lastNz = nz;
        movedThisIter = true;

        // Tangential wall-slide: remove ONLY inward velocity so player glides smoothly along walls!
        if (velocity) {
          const vn = velocity.x * nx + velocity.z * nz;
          if (vn < 0) {
            velocity.x -= vn * nx;
            velocity.z -= vn * nz;
          }
        }
      }
      if (!movedThisIter) break;
    }

    return { x: cx, z: cz, hitCount, hitTag, normalX: lastNx, normalZ: lastNz };
  }

  /**
   * 3rd-Person Camera Spring-Arm & LOS Raycast from `(ox, oy, oz)` to `(tx, ty, tz)`.
   * Returns fraction `t in [0.14, 1.0]` along segment (1.0 = completely unobstructed, <1.0 = wall pullback!).
   * Handles origins already inside an expanded OBB (`tHit === 0`) safely instead of leaking through walls!
   */
  raycastCameraArm(ox, oy, oz, tx, ty, tz, camRadius = 0.36) {
    const minX = Math.min(ox, tx) - camRadius - 0.5;
    const maxX = Math.max(ox, tx) + camRadius + 0.5;
    const minZ = Math.min(oz, tz) - camRadius - 0.5;
    const maxZ = Math.max(oz, tz) + camRadius + 0.5;
    const candidates = this._collect(minX, maxX, minZ, maxZ);

    const dx = tx - ox;
    const dy = ty - oy;
    const dz = tz - oz;
    let bestT = 1.0;

    for (let i = 0; i < candidates.length; i++) {
      const c = candidates[i];
      if (c.blocksCamera === false) continue;
      if (c.isPassable && c.isPassable()) continue;
      const segMinY = Math.min(oy, ty) - camRadius;
      const segMaxY = Math.max(oy, ty) + camRadius;
      if (segMinY > c.maxY || segMaxY < c.minY) continue;

      let tHit = null;
      if (c.kind === 'cyl') {
        tHit = rayCircle2D(ox, oz, dx, dz, c.cx, c.cz, c.radius + camRadius);
      } else {
        const relX = ox - c.cx;
        const relZ = oz - c.cz;
        const lox = relX * c.cosR - relZ * c.sinR;
        const loz = relX * c.sinR + relZ * c.cosR;
        const ldx = dx * c.cosR - dz * c.sinR;
        const ldz = dx * c.sinR + dz * c.cosR;
        tHit = raySlab2D(lox, loz, ldx, ldz, c.halfW + camRadius, c.halfD + camRadius);
      }

      if (tHit !== null && tHit >= 0.0 && tHit < bestT) {
        const hitY = oy + dy * tHit;
        if (hitY >= c.minY - camRadius && hitY <= c.maxY + camRadius) {
          // Pull back slightly before the hit plane so frustum corners never graze wall faces!
          bestT = tHit <= 0.002 ? 0.14 : Math.max(0.14, tHit - 0.03);
        }
      }
    }

    return Math.max(0.14, bestT);
  }
}
