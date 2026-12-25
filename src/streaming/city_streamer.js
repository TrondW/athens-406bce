// Scalable Visibility-Driven City Spatial Streamer, Shadow-Caster Distance Gate & Street-vs-Lookout
// HLOD Coordinator for Athens 406 BCE.
// Exploits street-level occlusion, CSM cascade reach & viewpoint altitude so 100% of the GPU budget
// concentrates on near-field realism when walking at street level (boosting Agora & street FPS cleanly
// with ZERO visible geometry loss!), while keeping distant district & monument silhouettes crisp at high lookouts.
import { session } from '../core/session.js';
import * as THREE from 'three/webgpu';
import { heightAt } from '../world/athens_heightfield.js';

const PROTECTED_NAME_RE = /sanctuary|krene|flower-stall|flagstone|parthenon|erechtheion|propylaea|nike|hephaisteion|stoa|theatre|odeion|olympieion|pnyx|dipylon|wall|road|stream|terrain|sea|cliff|aqueduct|rotunda|promachos|athena|lysikrates/i;
const AMBIENT_FX_RE = /swallow|bird|dove|dust|mote|flora|tree|olive|cypress|pine|plane/i;

export class AthensCityStreamer {
  constructor(engine, { livingPropsGroup = null, cityGroup = null, interiorStreamer = null } = {}) {
    this.engine = engine;
    this.livingPropsGroup = livingPropsGroup;
    this.cityGroup = cityGroup;
    this.interiorStreamer = interiorStreamer;

    this.chunkSize = 64; // 64m x 64m spatial visibility grid
    this.streetDetailMeshes = [];
    this._swapping = new Map(); // cell -> { shown, left } while both forms stand
    this.neighborhoodCells = new Map(); // cellKey -> { full: [], lod: [], minX, maxX, minZ, maxZ, cx, cz, radius }
    this.enterableShells = [];
    this.monumentDetailMeshes = [];
    this.nearClutterMeshes = [];
    this.detailMeshes = [];
    this.acropolisSummitMeshes = [];
    this.citizenBatches = [];
    this.shadowCasters = [];
    this._indexedMeshSet = new WeakSet();
    this._indexedShellSet = new WeakSet();
    this._reindexedAfterReady = false;

    this._lastUpdatePos = new THREE.Vector3(Infinity, Infinity, Infinity);
    this._lastMode = null;

    this.stats = {
      tierMode: 'lookout',
      chunkKey: '0,0',
      activeNearChunks: 9,
      culledFarPropBatches: 0,
      culledStreetDetails: 0,
      culledMonumentDetails: 0,
      culledEnterableShells: 0,
      lodSwappedCells: 0,
      culledShadowCasters: 0,
      occludedByTerrain: 0,
      totalPropBatches: 0,
      altitudeAboveGround: 0,
    };

    // Conservative 96x96 terrain-ridge horizon occluder grid (`[-1150, +1150]` -> ~24m cell)
    // Mathematically culls opposite-side low-rise buildings, trees, props & citizens hidden behind Acropolis/Areopagus/Pnyx hills!
    this._occN = 96;
    this._occMin = -1150;
    this._occSpan = 2300;
    this._occGrid = new Float32Array(this._occN * this._occN);
    this._buildTerrainOcclusionGrid();

    this._indexSceneBatches();
  }

  _buildTerrainOcclusionGrid() {
    const N = this._occN;
    const step = this._occSpan / N;
    for (let gz = 0; gz < N; gz++) {
      const z0 = this._occMin + gz * step;
      for (let gx = 0; gx < N; gx++) {
        const x0 = this._occMin + gx * step;
        // Conservative minimum of 5 samples inside cell so we NEVER over-occlude a ridge gap!
        const hC = heightAt(x0 + step * 0.5, z0 + step * 0.5);
        const h1 = heightAt(x0 + step * 0.2, z0 + step * 0.2);
        const h2 = heightAt(x0 + step * 0.8, z0 + step * 0.2);
        const h3 = heightAt(x0 + step * 0.2, z0 + step * 0.8);
        const h4 = heightAt(x0 + step * 0.8, z0 + step * 0.8);
        this._occGrid[gz * N + gx] = Math.min(hC, h1, h2, h3, h4);
      }
    }
  }

  _sampleOccMinY(wx, wz) {
    const u = ((wx - this._occMin) / this._occSpan) * this._occN;
    const v = ((wz - this._occMin) / this._occSpan) * this._occN;
    const gx = Math.max(0, Math.min(this._occN - 1, Math.floor(u)));
    const gz = Math.max(0, Math.min(this._occN - 1, Math.floor(v)));
    return this._occGrid[gz * this._occN + gx];
  }

  _isTerrainOccluded(camWx, camWy, camWz, tx, topY, tz, dist) {
    if (dist < 130) return false;
    const dx = tx - camWx;
    const dz = tz - camWz;
    const eyeY = camWy + 1.8;
    const tgtTopY = topY + 7.0; // Generous +7m skyline safety margin (Acropolis/temples/tall cypresses NEVER pop!)
    // Sample 5 interior points along the 2D sightline; if solid terrain ridge rises >4m above sightline, target is hidden!
    for (let s = 1; s <= 5; s++) {
      const t = s / 6;
      const sx = camWx + dx * t;
      const sz = camWz + dz * t;
      const rayY = eyeY + (tgtTopY - eyeY) * t;
      if (this._sampleOccMinY(sx, sz) > rayY + 4.0) {
        return true;
      }
    }
    return false;
  }

  _computeWorldBounds(obj, box, center, matTmp, posTmp) {
    if (!obj.geometry) return null;
    if (!obj.geometry.boundingSphere) obj.geometry.computeBoundingSphere();
    const bs = obj.geometry.boundingSphere;
    if (!bs || !Number.isFinite(bs.radius)) return null;

    // Convert to pure floating-origin-invariant ENU world coordinates by subtracting worldRoot.position!
    const ox = this.engine?.worldRoot?.position?.x || 0;
    const oy = this.engine?.worldRoot?.position?.y || 0;
    const oz = this.engine?.worldRoot?.position?.z || 0;

    if (obj.isInstancedMesh) {
      if (obj.count <= 0 && !obj.userData.filteredTrees && !obj.userData.streetActors) return null;
      obj.updateWorldMatrix(true, false);
      // A stand can have a tighter rendering sphere than its streaming
      // cell. Preserve the full cell's distance and shadow decisions.
      const bounds=obj.userData.streamingSphere || obj.boundingSphere;
      if (bounds && Number.isFinite(bounds.radius) && bounds.radius > 0) {
        center.copy(bounds.center).applyMatrix4(obj.matrixWorld);
        const s = obj.matrixWorld.getMaxScaleOnAxis() || 1.0;
        return {
          cx: center.x - ox,
          cy: center.y - oy,
          cz: center.z - oz,
          radius: bounds.radius * s,
        };
      }
      box.makeEmpty();
      const step = Math.max(1, Math.floor(obj.count / 24));
      for (let i = 0; i < obj.count; i += step) {
        obj.getMatrixAt(i, matTmp);
        posTmp.setFromMatrixPosition(matTmp).applyMatrix4(obj.matrixWorld);
        box.expandByPoint(posTmp);
      }
      if (box.isEmpty()) return null;
      box.getCenter(center);
      const radius = box.min.distanceTo(box.max) * 0.5 + bs.radius;
      return { cx: center.x - ox, cy: center.y - oy, cz: center.z - oz, radius };
    }

    obj.updateWorldMatrix(true, false);
    center.copy(bs.center).applyMatrix4(obj.matrixWorld);
    const s = obj.matrixWorld.getMaxScaleOnAxis() || 1.0;
    return { cx: center.x - ox, cy: center.y - oy, cz: center.z - oz, radius: bs.radius * s };
  }

  _inspectAncestors(obj, stopAt) {
    let cur = obj;
    let isProtected = false;
    let isFlora = false;
    while (cur && cur !== stopAt) {
      const nm = cur.name || '';
      if (PROTECTED_NAME_RE.test(nm)) isProtected = true;
      if (nm.includes('flora')) isFlora = true;
      cur = cur.parent;
    }
    return { isProtected, isFlora };
  }

  _registerNeighborhoodCellMesh(obj, bounds, cellKey, isLod) {
    let cell = this.neighborhoodCells.get(cellKey);
    if (!cell) {
      cell = {
        full: [],
        lod: [],
        minX: Infinity,
        maxX: -Infinity,
        minZ: Infinity,
        maxZ: -Infinity,
        cx: bounds.cx,
        cy: bounds.cy,
        cz: bounds.cz,
        radius: bounds.radius,
      };
      this.neighborhoodCells.set(cellKey, cell);
    }
    if (isLod) {
      cell.lod.push(obj);
    } else {
      cell.full.push(obj);
    }
    cell.minX = Math.min(cell.minX, bounds.cx - bounds.radius);
    cell.maxX = Math.max(cell.maxX, bounds.cx + bounds.radius);
    cell.minZ = Math.min(cell.minZ, bounds.cz - bounds.radius);
    cell.maxZ = Math.max(cell.maxZ, bounds.cz + bounds.radius);
    cell.cx = (cell.minX + cell.maxX) * 0.5;
    cell.cz = (cell.minZ + cell.maxZ) * 0.5;
    cell.radius = Math.hypot((cell.maxX - cell.minX) * 0.5, (cell.maxZ - cell.minZ) * 0.5);
  }

  reIndex() {
    this._indexSceneBatches();
    this._lastUpdatePos.set(Infinity, Infinity, Infinity);
  }

  _indexSceneBatches() {
    const box = new THREE.Box3();
    const center = new THREE.Vector3();
    const matTmp = new THREE.Matrix4();
    const posTmp = new THREE.Vector3();
    const worldRoot = this.engine?.worldRoot;

    // Helper to index any mesh/instancedMesh safely without duplicates or conflicting visibility lists
    const indexMesh = (obj, topGroup, flags) => {
      if ((!obj.isMesh && !obj.isInstancedMesh) || this._indexedMeshSet.has(obj) || obj.userData.selfStreamed) return;
      const bounds = this._computeWorldBounds(obj, box, center, matTmp, posTmp);
      if (!bounds) return;

      const n = obj.name || '';
      const ud = obj.userData || {};
      const { isProtected, isFlora: hasFloraAncestor } = this._inspectAncestors(obj, worldRoot);
      const isFlora = flags.isFlora || hasFloraAncestor;

      let visManaged = false;

      // Contract A: Residential 4×4 cell Full ↔ Lod swap (`isNeighborhoodFull` / `isNeighborhoodLod` + `cellKey`)
      if (ud.cellKey != null && (ud.isNeighborhoodFull || ud.isNeighborhoodLod)) {
        this._registerNeighborhoodCellMesh(obj, bounds, String(ud.cellKey), Boolean(ud.isNeighborhoodLod));
        visManaged = true;
      }

      // Contract B: Explicit `userData.streetDetailMaxDist` (direct or inherited from parent civic/district group)
      // Takes precedence over `PROTECTED_NAME_RE` across ALL worldRoot children!
      let explicitMaxDist = (typeof ud.streetDetailMaxDist === 'number' && Number.isFinite(ud.streetDetailMaxDist))
        ? ud.streetDetailMaxDist
        : null;
      if (explicitMaxDist === null) {
        let cur = obj.parent;
        while (cur && cur !== worldRoot) {
          const cud = cur.userData;
          if (cud && typeof cud.streetDetailMaxDist === 'number' && Number.isFinite(cud.streetDetailMaxDist)) {
            explicitMaxDist = cud.streetDetailMaxDist;
            break;
          }
          cur = cur.parent;
        }
      }
      if (!visManaged && explicitMaxDist !== null) {
        // Cap nearfast tree tiles at 145m in street mode (farLod canopies take over seamlessly beyond 145m!)
        const effMaxDist = (isFlora && /-nearfast-t\d/i.test(n)) ? Math.min(explicitMaxDist, 145) : explicitMaxDist;
        this.streetDetailMeshes.push({
          obj,
          cx: bounds.cx,
          cy: bounds.cy,
          cz: bounds.cz,
          radius: bounds.radius,
          maxDist: effMaxDist,
        });
        visManaged = true;
      }

      // Catch untagged distant hero flora tiles (`attica-*-hero-t*`) so 300k-tri tree batches don't render from 900m away in street alleys!
      if (!visManaged && isFlora && obj.isInstancedMesh && bounds.radius < 220 && /-hero-t\d/i.test(n)) {
        this.streetDetailMeshes.push({
          obj,
          cx: bounds.cx,
          cy: bounds.cy,
          cz: bounds.cz,
          radius: bounds.radius,
          maxDist: 185,
        });
        visManaged = true;
      }

      // Acropolis summit-top paving, balustrades, stairs & banners sit at y >= 136m behind 18m vertical retaining walls:
      // 100% invisible when walking in lower city streets (camWy < 124m), while cliffs & temples stay visible!
      if (!visManaged && flags.isAcropolisDetail) {
        let cur = obj;
        let isSummitSurface = false;
        while (cur && cur !== worldRoot) {
          const cn = cur.name || '';
          if (
            cn === 'acropolis-paving-terraces'
            || cn === 'acropolis-marble-balustrades'
            || cn === 'parthenon-approach-stairs'
            || cn === 'acropolis-athenian-owl-banners'
            || cn === 'acropolis-athenian-owl-banners-legacy'
            || cn === 'acropolis-lookdev:merged-paving'
          ) {
            isSummitSurface = true;
            break;
          }
          cur = cur.parent;
        }
        if (isSummitSurface) {
          this.acropolisSummitMeshes.push(obj);
          visManaged = true;
        }
      }

      // Fallback legacy/general spatial culling for untagged batches (never conflicts with Contract A/B!)
      if (!visManaged) {
        if (flags.isLivingProps) {
          const isAmbientFx = AMBIENT_FX_RE.test(n);
          if (!isProtected && !isFlora && !isAmbientFx && (
            (obj.isInstancedMesh && bounds.radius < 140)
            || (!obj.isInstancedMesh && bounds.radius < 35)
          )) {
            this.nearClutterMeshes.push({ obj, cx: bounds.cx, cz: bounds.cz, radius: bounds.radius });
          }
        } else if (flags.isAcropolisDetail) {
          if (!isProtected && !isFlora && bounds.radius < 28) {
            this.detailMeshes.push({ obj, cx: bounds.cx, cz: bounds.cz, radius: bounds.radius });
          }
        } else if (flags.isCitizens) {
          // Never touch camera-local dynamic pools (`dyn-hero`, `mid`) or theatre audience managed by crowds.js!
          if (
            obj.isInstancedMesh
            && bounds.radius < 240
            && !n.startsWith('citizens:dyn-hero-')
            && !n.startsWith('citizens:mid-')
            && !n.includes('theatre')
          ) {
            this.citizenBatches.push({ obj, cx: bounds.cx, cz: bounds.cz, radius: bounds.radius });
          }
        } else if (flags.isMonuments && !isFlora) {
          // Street-mode ONLY distance culling for low-elevation (cy <= 122m), non-protected, localized (<35m)
          // monument sub-meshes (NEVER hides Acropolis/skyline landmarks, Rotundas, Aqueducts, or trees!)
          if (!isProtected && bounds.cy <= 122 && bounds.radius < 35) {
            this.monumentDetailMeshes.push({ obj, cx: bounds.cx, cz: bounds.cz, radius: bounds.radius });
          }
        }
      }

      // Shadow-caster distance gating (orthogonal to `.visible` — only toggles `.castShadow`!)
      // Never gate camera-local dynamic citizen pools (`dyn-hero`, `mid`) whose positions move with the camera!
      const isDynCitizenPool = flags.isCitizens && (n.startsWith('citizens:dyn-hero-') || n.startsWith('citizens:mid-'));
      if (obj.castShadow && !isDynCitizenPool && (flags.isLivingProps || flags.isCitizens || flags.isAcropolisDetail || flags.isMonuments || flags.isNeighborhoods || isFlora)) {
        let kind = 'arch';
        if (flags.isCitizens) kind = 'citizen';
        else if (flags.isLivingProps) kind = 'prop';
        else if (flags.isAcropolisDetail || (!isFlora && bounds.radius < 18)) kind = 'small';
        this.shadowCasters.push({
          obj,
          cx: bounds.cx,
          cz: bounds.cz,
          radius: bounds.radius,
          kind,
        });
      }

      this._indexedMeshSet.add(obj);
    };

    // 1. Index livingPropsGroup first (preserved!)
    if (this.livingPropsGroup) {
      const lpFlags = { isLivingProps: true, isCitizens: false, isAcropolisDetail: false, isMonuments: false, isNeighborhoods: false, isFlora: false };
      this.livingPropsGroup.traverse((obj) => indexMesh(obj, this.livingPropsGroup, lpFlags));
    }

    // 2. Traverse ALL worldRoot children so shared userData contracts (`streetDetailMaxDist`,
    //    `isNeighborhoodFull`/`isNeighborhoodLod`) & shadow gating cover 100% of districts & flora!
    if (worldRoot) {
      const ox = worldRoot.position?.x || 0;
      const oz = worldRoot.position?.z || 0;
      for (const topGroup of worldRoot.children) {
        if (topGroup === this.livingPropsGroup) continue;
        const gName = topGroup.name || '';

        // Index exterior enterable building shells (`enterable-shell-*` / `enterable-shell:*` / `isEnterableShell`)
        // so distant districts (e.g. Agora/Melite >360m away) skip traversing 500+ Tripods shell meshes in street mode!
        if (gName.includes('enterable')) {
          for (const child of topGroup.children) {
            if (this._indexedShellSet.has(child)) continue;
            const cn = child.name || '';
            const isShell = Boolean(child.userData?.isEnterableShell)
              || cn.startsWith('enterable-shell-')
              || cn.startsWith('enterable-shell:');
            if (!isShell) continue;
            child.updateWorldMatrix(true, true);
            box.setFromObject(child);
            if (box.isEmpty()) continue;
            box.getCenter(center);
            const radius = Math.hypot((box.max.x - box.min.x) * 0.5, (box.max.z - box.min.z) * 0.5);
            this.enterableShells.push({
              group: child,
              cx: center.x - ox,
              cz: center.z - oz,
              radius,
            });
            this._indexedShellSet.add(child);
          }
          continue;
        }

        const flags = {
          isLivingProps: gName.includes('living-props'),
          isCitizens: gName.includes('living-citizens'),
          isAcropolisDetail: gName.includes('acropolis-lookdev'),
          isMonuments: gName.includes('monuments'),
          isNeighborhoods: gName.includes('neighborhoods'),
          isFlora: gName.includes('flora'),
        };
        topGroup.traverse((obj) => indexMesh(obj, topGroup, flags));
      }
    }

    this.stats.totalPropBatches = this.nearClutterMeshes.length;
  }

  /**
   * A form of a house seen for the first time waits unseen for its shader (src/core/late-shaders.js
   * takes its layers away). Until then the other form stays, or doors and eaves would hang in the sky (B276).
   */
  settleSwaps() {
    for (const [cell, { shown, left }] of this._swapping) {
      if (shown.some(m => m.layers.mask === 0)) continue;
      for (const m of left) m.visible = false;
      this._swapping.delete(cell);
    }
  }

  update(worldPos, velocity, lookDir, timeSec, dt) {
    this.settleSwaps();
    // 1. Update predictive interior streamer every frame (smooth door swings + hearth flicker + velocity prefetch)
    if (this.interiorStreamer) {
      this.interiorStreamer.update(worldPos, velocity, lookDir, timeSec, dt);
    }

    // Re-index once after async GLB scans (citizens, props, acropolis detail, flora) finish mounting!
    if (!this._reindexedAfterReady && session.ready) {
      this._reindexedAfterReady = true;
      this.reIndex();
    }

    // 2. Compute current 64m spatial chunk + altitude above terrain
    const gx = Math.floor(worldPos.x / this.chunkSize);
    const gz = Math.floor(worldPos.z / this.chunkSize);
    const alt = Math.max(0, worldPos.y - heightAt(worldPos.x, worldPos.z));
    // An orbit camera at the foot of the colonnade is still at street level.
    // Reserve full distant detail for aerial shots and cliff-edge panoramas.
    const isWalkActive = session.walking;
    const isHighLookout = !isWalkActive && (alt > 18 ||
      (worldPos.y > 142 && worldPos.y - heightAt(worldPos.x+lookDir.x*46,worldPos.z+lookDir.z*46) > 22));
    const mode = isHighLookout ? 'lookout' : 'street';

    this.stats.chunkKey = `${gx},${gz}`;
    this.stats.altitudeAboveGround = alt;
    this.stats.tierMode = mode;

    // 3. Re-evaluate spatial clutter visibility, HLOD swaps & shadow-caster range whenever moving >= 6m or switching mode
    const moveDistSq = worldPos.distanceToSquared(this._lastUpdatePos);
    const modeChanged = mode !== this._lastMode;
    if (moveDistSq < 36 && !modeChanged) {
      return;
    }
    const isTeleport = moveDistSq > 484.0; // > 22m jump (bookmarks, fast-travel, initial ready reindex)
    this._lastUpdatePos.copy(worldPos);
    this._lastMode = mode;

    // Compare purely in ENU world coordinates (100% invariant to floating-origin rebasing!)
    const camWx = worldPos.x;
    const camWy = worldPos.y;
    const camWz = worldPos.z;
    const isStreet = mode === 'street';
    const allowHorizonOcc = isStreet && alt < 8.0;
    let occludedCount = 0;

    // 3a. Shared Contract: explicit `userData.streetDetailMaxDist` + conservative horizon occlusion on compact batches
    let culledDetails = 0;
    // The film's 4K frames resolve small parts two to three times farther away.
    // `detailScale` drops below one only on a machine that cannot keep up.
    const near = this.engine?.farDetail ? 1 : this.detailScale ?? 1;
    const reach = this.engine?.farDetail ? 2.5 : near;
    for (let i = 0; i < this.streetDetailMeshes.length; i++) {
      const item = this.streetDetailMeshes[i];
      const dCenter = Math.hypot(camWx - item.cx, camWz - item.cz);
      const edgeDist = dCenter - item.radius;
      let visible = !isStreet || (edgeDist <= item.maxDist * near);
      // Seen from the air, roof tiles smaller than a pixel are not worth drawing.
      if (!isStreet && item.obj.userData.lodEverywhere) visible = Math.hypot(Math.max(0, edgeDist), camWy - item.cy) <= item.maxDist * reach;
      if (visible && allowHorizonOcc && item.radius < 110 && edgeDist > 160) {
        const topY = Math.max(item.cy + item.radius, heightAt(item.cx, item.cz) + 22.0);
        if (this._isTerrainOccluded(camWx, camWy, camWz, item.cx, topY, item.cz, dCenter)) {
          visible = false;
          occludedCount++;
        }
      }
      item.obj.visible = visible;
      if (!visible) culledDetails++;
    }
    this.stats.culledStreetDetails = culledDetails;

    // 3b. Shared Contract: Residential 4×4 cell Full ↔ Lod swap at 145m nearest-edge in street mode
    //     (strictly matched to SPATIAL_TILE_DETAIL_DIST=145 so shutters/doors/trims NEVER float over swapped LOD walls!)
    let swappedCells = 0;
    for (const cell of this.neighborhoodCells.values()) {
      const canSwap = cell.lod.length > 0;
      const dCell = Math.hypot(camWx - cell.cx, camWz - cell.cz);
      const cellEdgeDist = dCell - cell.radius;
      let useFull = !isStreet || !canSwap || (cellEdgeDist <= 145 * near);
      const own = canSwap && cell.full[0]?.userData.lodDistance;
      if (own) useFull = Math.hypot(Math.max(0, cellEdgeDist), Math.max(0, camWy - cell.cy - 6)) <= own * reach;
      const [shown, left] = useFull ? [cell.full, cell.lod] : [cell.lod, cell.full];
      const swap = left.some(m => m.visible) && shown.some(m => !m.visible);
      for (const m of shown) m.visible = true;
      // The form that leaves stands until the other one is drawn, see settleSwaps.
      if (swap) this._swapping.set(cell, { shown, left });
      else { this._swapping.delete(cell); for (const m of left) m.visible = false; }
      if (!useFull) swappedCells++;
    }
    this.stats.lodSwappedCells = swappedCells;
    this.stats.occludedByTerrain = occludedCount;

    // 3b2. Distant enterable exterior shells (>320m or behind terrain ridges in street mode; 100% visible on Tripods & lookout!)
    let culledShells = 0;
    for (let i = 0; i < this.enterableShells.length; i++) {
      const sh = this.enterableShells[i];
      const dSh = Math.hypot(camWx - sh.cx, camWz - sh.cz);
      let visible = !isStreet || ((dSh - sh.radius) <= 320);
      if (visible && allowHorizonOcc && (dSh - sh.radius) > 150) {
        if (this._isTerrainOccluded(camWx, camWy, camWz, sh.cx, heightAt(sh.cx, sh.cz) + 12.0, sh.cz, dSh)) {
          visible = false;
          occludedCount++;
        }
      }
      sh.group.visible = visible;
      if (!visible) culledShells++;
    }
    this.stats.culledEnterableShells = culledShells;

    // 3c. Low-elevation localized monument sub-meshes (>210m or behind terrain ridges in street mode; 100% visible in lookout!)
    let culledMon = 0;
    for (let i = 0; i < this.monumentDetailMeshes.length; i++) {
      const item = this.monumentDetailMeshes[i];
      const dM = Math.hypot(camWx - item.cx, camWz - item.cz);
      let visible = !isStreet || ((dM - item.radius) <= 210);
      if (visible && allowHorizonOcc && (dM - item.radius) > 130) {
        if (this._isTerrainOccluded(camWx, camWy, camWz, item.cx, heightAt(item.cx, item.cz) + 14.0, item.cz, dM)) {
          visible = false;
          occludedCount++;
        }
      }
      item.obj.visible = visible;
      if (!visible) culledMon++;
    }
    this.stats.culledMonumentDetails = culledMon;

    // 3d. Localized livingProps clutter visibility culling (untagged props)
    const cullDist = (isStreet ? 88 : 460) * near;
    let culled = 0;
    for (let i = 0; i < this.nearClutterMeshes.length; i++) {
      const item = this.nearClutterMeshes[i];
      const dC = Math.hypot(camWx - item.cx, camWz - item.cz);
      let visible = (dC - item.radius) <= cullDist;
      if (visible && allowHorizonOcc && (dC - item.radius) > 80) {
        if (this._isTerrainOccluded(camWx, camWy, camWz, item.cx, heightAt(item.cx, item.cz) + 8.0, item.cz, dC)) {
          visible = false;
          occludedCount++;
        }
      }
      item.obj.visible = visible;
      if (!visible) culled++;
    }
    this.stats.culledFarPropBatches = culled;

    // 3e. Localized summit/precinct detail props (>190m away in street mode)
    //     + summit-top paving/balustrades hidden when walking below Acropolis cliff walls (camWy < 124m)!
    const detDist = (isStreet ? 190 : 900) * near;
    for (let i = 0; i < this.detailMeshes.length; i++) {
      const item = this.detailMeshes[i];
      const dist = Math.hypot(camWx - item.cx, camWz - item.cz) - item.radius;
      item.obj.visible = dist <= detDist;
    }
    const showAcropolisSummit = !isStreet || camWy >= 122.0 || Math.hypot(camWx + 50, camWz + 15) < 125.0;
    for (let i = 0; i < this.acropolisSummitMeshes.length; i++) {
      this.acropolisSummitMeshes[i].visible = showAcropolisSummit;
    }

    // 3f. Untagged off-district citizen batches (>105m or behind terrain ridges in street mode; 100% visible in lookout mode!)
    const citVisDist = isStreet ? 105 : 2400;
    for (let i = 0; i < this.citizenBatches.length; i++) {
      const item = this.citizenBatches[i];
      const dCit = Math.hypot(camWx - item.cx, camWz - item.cz);
      let visible = (dCit - item.radius) <= citVisDist;
      if (visible && allowHorizonOcc && (dCit - item.radius) > 90) {
        if (this._isTerrainOccluded(camWx, camWy, camWz, item.cx, heightAt(item.cx, item.cz) + 4.0, item.cz, dCit)) {
          visible = false;
          occludedCount++;
        }
      }
      item.obj.visible = visible;
    }
    this.stats.occludedByTerrain = occludedCount;

    // 3g. CSM-matched shadow-caster distance gating (street-mode cascades reach ~150m cleanly; lookout ranges stay full!)
    const isAerial = worldPos.y > 240;
    const maxCitShadow = isAerial ? 0 : (isStreet ? 48 : 155);
    const maxSmallShadow = isAerial ? 0 : (isStreet ? 68 : 230);
    const maxPropShadow = isAerial ? 0 : (isStreet ? 58 : 220);
    const maxArchShadow = isStreet ? 175 : 700;

    let culledShadows = 0;
    let shadowChanged = false;
    for (let i = 0; i < this.shadowCasters.length; i++) {
      const sc = this.shadowCasters[i];
      const limit = sc.kind === 'citizen'
        ? maxCitShadow
        : (sc.kind === 'prop' ? maxPropShadow : (sc.kind === 'small' ? maxSmallShadow : maxArchShadow));
      const dist = Math.hypot(camWx - sc.cx, camWz - sc.cz) - sc.radius;
      const shouldCast = limit > 0 && dist <= limit;
      if (sc.obj.castShadow !== shouldCast) {
        sc.obj.castShadow = shouldCast;
        shadowChanged = true;
      }
      if (!shouldCast) culledShadows++;
    }
    this.stats.culledShadowCasters = culledShadows;
    if (shadowChanged && this.engine) {
      if (modeChanged || isTeleport || typeof this.engine.markCascadeStale !== 'function') {
        this.engine._shadowsDirty = true;
      } else {
        // Zero-spike staggered mid/far refresh during normal 6m walking strides!
        this.engine.markCascadeStale(1);
        this.engine.markCascadeStale(2);
      }
    }
  }
}
