import {hallColliders} from '../arch/prytaneis-hall.js';
import {bronzePedestal,fountainHouses,southeastFixtures,publicWells,civicSeats,civicBasins,washingBasins,royalSeats,royalBasin} from '../city/civic-fixtures.js';
import {courtObstacles,courtProfiles} from '../arch/civic-courts.js';
import {councilPlan,councilFloor} from '../arch/council.js';
import {chamberColliders} from '../arch/council-chamber.js';
import {simonColliders} from '../city/agora-simon.js';
import {airingSite,airingTable,benchSite,bench} from '../city/kydathenaion.js';
import {yardObstacles} from '../city/kerameikos-yard.js';
import {burialSolids} from '../city/kerameikos-plots.js';
import {atticaGround} from '../world/attica-ground.js';
import {treeStems} from '../data/tree-reach.js';
import {tripodsObstacles} from '../living/market-stock.js';
import {doorStands,leafSolids} from '../city/gate-leaves.js';
import {gateYard,shelterObstacles} from '../city/gate-shelter.js';
import {publicPlaces} from '../city/public-places.js';
import {court as delphinion,courtLevel,courtSides} from '../world/delphinion-court.js';
import {peripatosObstacles} from '../city/peripatos-sites.js';
import {streetSupplyObstacles} from '../city/street-supplies.js';
import {porosPlan} from '../arch/poros-building.js';
import {prisonFittings} from '../arch/office-fittings.js';
import {twelveGodsPlan,twelveGodsBasin} from '../arch/twelve-gods.js';
import {masons,workpieces} from '../world/summit-masons.js';
import {summitStores,storeLayout} from '../world/summit-stores.js';
import {giftFootprints} from '../world/summit-gifts.js';
import {southeastFootprints} from '../data/summit-east.js';
import {summitFootprints,summitFixtures,smallerDedications,exedraWalls} from '../world/summit-votives.js';
import {koileLoad,koilePoint} from '../city/koile.js';
import {agraiCrossing} from '../city/agrai.js';
import {campClearance} from '../city/long-wall-camp.js';
import {olympieionFloor,olympieionCourses,courseHeight} from '../arch/olympieion-plan.js';
import {erechtheionBase,erechtheionPlan,northWellEnabled,leafPlan,leaves} from '../arch/erechtheion-plan.js';
import {basinAt,oilJars,stairTreads,westOpenings} from '../arch/erechtheion-west-room.js';
import {cellaThings,leafEnds} from '../arch/erechtheion-image.js';
import {templeRope} from './temple-rope.js';
import {doorway as greatDoor} from '../arch/erechtheion-door.js';
import {pandroseionBarriers,stoaColumns} from '../arch/pandroseion.js';
import {odeionPlan,odeionLevel,odeionCheeks} from '../arch/odeion.js';
import {gatewayPlan} from '../arch/propylaea.js';
import {courtWalls} from '../arch/entrance-court.js';
import {courtGatewayPlan} from '../arch/court-gateway.js';
import {trophyPosts} from '../world/summit-paving.js';
import {nikePlan} from '../arch/nike-plan.js';
import {pnyxPlan} from '../arch/pnyx.js';
import {dionysosSeatingPlan} from '../arch/dionysos-plan.js';
import {dionysosSkenePlan} from '../arch/dionysos-skene.js';
import {archaicDionysusPlan} from '../arch/dionysos-temple-plan.js';
import {hephaisteionPlan,hephaisteionLevel,hephaisteionBounds} from '../arch/hephaisteion.js';
import {ilissosPlan} from '../arch/ilissos.js';
import {porchObstacles} from '../streaming/porch-layout.js';
import {workshopFixtures,doorway,leafProgress} from '../streaming/workshop-layout.js';
import {sanctuary} from '../arch/naos.js';
import {southStoaPlan,southStoaBase} from '../arch/south-stoa.js';
import {galleryPlan} from '../arch/south-stoa-gallery.js';
import {terraceWallWidth} from '../arch/terrace-walls.js';
import {terraceWalls,terraceEdges,southFrames} from '../world/south-terraces.js';
import {southGoodsSolids} from '../arch/south-forecourts.js';
import {lifeSolids} from '../arch/south-stoa-life.js';
import { agoraStoa, northStoaBase, royalBenches, royalPorch } from '../arch/agora-stoa.js';
import { stoaFittings } from '../arch/poikile-decor.js';
import { asclepieionPlan } from '../arch/asclepieion.js';
import { earlierHeroesPlan } from '../arch/eponymous-heroes.js';
import { summitPoint } from '../world/parthenon-axis.js';
import { doorSwing } from '../arch/temple.js';
import { greatRobe } from '../data/great-robe.js';
import { parthenon, plan as temple, parthenonEdges, partitionZ, westColumns, eastColumns, chamberLamps, coffers } from '../arch/parthenon.js';
import { fantasy } from '../data/period.js';
import {drainColliders} from '../world/agora-drain.js';
import {klepsydraColliders} from '../arch/klepsydra.js';
// Spatial-Hashed 2.5D Capsule & Camera Spring-Arm Collision World for Classical Athens (406 BCE).
// Handles:
//   - Procedural neighborhood houses (exact OBB footprints)
//   - All 8 enterable hero houses (hollow 4-wall + split front doorway + live open/close door blocker + interior fixtures)
//   - Major monuments (temple cellas, Propylaea flanking wings w/ open gateway, Stoa back/side walls w/ open colonnade,
//     Tholos, Rotunda columns + statue plinths, Lysikrates Choregic Shrine, altars, fountains, benches)
//   - Themistoclean Fortification Wall & Long Walls (cleanly carved open at all historic city gates!)
//   - All 7,281 tree trunks (olive, cypress, plane, stone pine cylinders)
//   - Dynamic moving ox-carts (live OBBs polled each frame)
//   - 3rd-person camera spring-arm raycast (`raycastCameraArm`) so camera NEVER clips inside walls!
import { heightAt } from '../world/athens_heightfield.js';
import {portObstacles} from '../geo/port-layout.js';
import {townObstacles} from '../geo/port-town.js';
import {fleetObstacles} from '../geo/port-fleet.js';
import { MONUMENTS_406BCE } from '../data/monuments_406bce.js';
import { THEMISTOCLEAN_WALL_RING, HISTORIC_GATES, LONG_WALLS, gateFoot, gatePlan, gateCourt, gateClosure } from '../city/athens_master_plan.js';
import {carriedSpans} from '../geo/wall-channels.js';
import { bearingToRotY } from '../geo/enu.js';

const CELL_SIZE = 16.0;
// Stones that people keep their distance from: bases, stelai, altars, basins.
const STONES=/statue|base$|pedestal|plinth|altar|stele|stelai|basin|tripod|shrine|trophy|horos|heroes|promachos|twelve-gods|royal_stoa-laws|^grave:stone/;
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

// A house on a slope stands on its socle, and on the downhill side that reaches metres below its floor. Its solid goes
// down with it, or he walks in under the house. What hangs in it, a lintel or an upper floor, keeps its lower edge.
const SOCLE = 6;
const footOf = (box, id, low = box.minY) => box.overhead || id || box.minY > low + .05 ? box.minY : box.minY - SOCLE;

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
    tag = 'wall', isPassable = null, blocksCamera = true, name = null, stepHeight = .20,
  }) {
    if (halfW <= 0.01 || halfD <= 0.01) return;
    const cosR = Math.cos(rotY);
    const sinR = Math.sin(rotY);
    const extX = Math.abs(halfW * cosR) + Math.abs(halfD * sinR);
    const extZ = Math.abs(halfW * sinR) + Math.abs(halfD * cosR);
    const col = {
      kind: 'obb',
      cx, cz, halfW, halfD, cosR, sinR,
      minY, maxY, tag, name, isPassable, blocksCamera, stepHeight,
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
      cx, cz, halfW, halfD, rotY: spec.rotY + (opts.localYaw || 0), minY, maxY, tag,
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
      isPassable: opts.isPassable ?? null,
    });
  }

  /** Populate the neighborhood houses, skipping any near enterable hero shells. */
  populateNeighborhoodHouses(houseColliders, enterableEntries = []) {
    if (!Array.isArray(houseColliders)) return;
    for (let i = 0; i < houseColliders.length; i++) {
      const h = houseColliders[i];
      // Preserve stair reservations in the planting and plot plans. The
      // walkable tread supplies support while the closed doorway stops entry.
      if (h.walkableSteps) continue;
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
      // Irregular plots may reserve a larger area for terrain and planting
      // than the fitted faces beside a staircase or passage actually enclose.
      if (h.collisionParts?.length) {
        const low = Math.min(...h.collisionParts.filter(part => !part.overhead).map(part => part.minY));
        for (const part of h.collisionParts) this.addOBB({ ...part, minY: footOf(part, h.id, low), tag: 'house', name: part.id ?? h.id });
      } else {
        this.addOBB({
          cx: h.cx,
          cz: h.cz,
          halfW: h.halfW,
          halfD: h.halfD,
          rotY: h.rotY,
          minY: footOf(h, h.id),
          maxY: h.maxY,
          tag: 'house',
          name: h.id, // yard walls, altars and stalls come with the houses; this tells them apart
        });
      }
      if(h.fixtures)for(const fixture of h.fixtures)this.addOBB(fixture);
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
    const doorHalfOpen=doorway.width*.5;
    const leaves=[],updates=[];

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

      // A partly opened gap admits a capsule only when both leaves
      // actually clear it. The open leaves still stand inside the room.
      const cos=Math.cos(s.rotY),sin=Math.sin(s.rotY);
      const halfW=doorway.leaf*.5;
      for(const side of [-1,1]){
        const x=side*(doorHalfOpen-doorway.hinge),z=hd-doorway.inset;
        const px=s.x+x*cos+z*sin,pz=s.z-x*sin+z*cos;
        const leaf={kind:'obb',halfW,halfD:doorway.halfDepth,minY:entry.floorY+.04,maxY:entry.floorY+2.54,
          blocksCamera:true,tag:'door:'+s.id};
        leaves.push(leaf);
        let last;
        updates.push(()=>{
          const t=leafProgress(entry,side);
          if(t===last)return;
          last=t;
          const angle=s.rotY+t*(side<0?doorway.left:doorway.right);
          leaf.cosR=Math.cos(angle);
          leaf.sinR=Math.sin(angle);
          leaf.cx=px-side*halfW*leaf.cosR;
          leaf.cz=pz+side*halfW*leaf.sinR;
        });
      }

      // Use the same local origins as the streamed furnishings even before
      // a room is mounted. Leave the narrow routes beside each fixture open.
      const {boxes,circles}=workshopFixtures(s);
      const low=entry.floorY,tag='interior-prop:'+s.id;
      for(const [x,z,w,d,height,localYaw=0] of boxes)
        this._addLocalOBB(s,x,z,w/2,d/2,low,low+height,tag,{localYaw});
      for(const [x,z,radius,height] of circles)
        this._addLocalCyl(s,x,z,radius,low,low+height,tag,{blocksCamera:height>1.4});
      if(entry.stairPlan){
        for(const [x,z,w,d,base,top] of porchObstacles(s,entry.stairPlan))
          this._addLocalOBB(s,x,z,w/2,d/2,low+base,low+top,'porch:'+s.id);
      }
    }
    if(leaves.length)this.addDynamicProvider(()=>{
      for(let i=0;i<updates.length;i++)updates[i]();
      return leaves;
    });
  }

  /** Populate solid temple cellas, Stoa back walls, Tholos, Rotundas, Choragic Shrine & Tripods props. */
  populateMonumentsAndProps({animals=true}={}) {
    campClearance(this,heightAt);
    portObstacles(this);
    townObstacles(this);
    fleetObstacles(this);
    yardObstacles(this,heightAt);
    for(const {x,z,rotY,halfW,halfD,minY,maxY} of burialSolids(atticaGround))this.addOBB({cx:x,cz:z,rotY,halfW,halfD,minY,maxY,tag:'grave:stone'}); // not built in the survey study
    {
      const h=heightAt(airingSite.x,airingSite.z),tag='prop:airing-rail';
      this._addLocalOBB(airingSite,0,0,1.78,.11,h-.23,h+1.73,tag);
      for(const sign of [-1,1])this._addLocalOBB(airingSite,1.59*sign,0,.066,.4,h-.23,h+.57,tag);
      const {x,z,w,d,y}=airingTable;
      this._addLocalOBB(airingSite,x,z,w*.5,d*.5,h-.23,h+y+.627,tag);
      const base=heightAt(benchSite.x,benchSite.z);
      this._addLocalOBB(benchSite,0,0,bench.w*.5,bench.d*.5,base-.21,base+bench.y+.59,'prop:bread-stand');
    }
    for(const site of masons){
      const y=heightAt(site.x,site.z);
      for(const {kind,x,z,w,d,h} of workpieces(site)){
        if(kind==='upright')this._addLocalCyl(site,x,z,w,y-.4,y+h+.25,'acropolis:stonework');
        else this._addLocalOBB(site,x,z,w,d,y-.4,y+h+.25,'acropolis:stonework');
      }
    }
    for(const store of summitStores){
      const {back,front,painted:[x,z]}=storeLayout(store);
      for(const [cx,cz,radius] of [...back.map(p=>[...p,.34]),...front.map(p=>[...p,.22]),[x,z,.26],[x+.52,z+.32,.17]]){
        const y=heightAt(cx,cz);
        this.addCylinder({cx,cz,radius,minY:y-.12,maxY:y+.83,tag:'acropolis:storage',blocksCamera:false});
      }
    }
    if(!fantasy)for(const w of drainColliders())this.addOBB({...w,blocksCamera:false});
    if(!fantasy)for(const w of klepsydraColliders())this.addOBB({...w,blocksCamera:false});
    for(const w of courtWalls())this.addOBB({...w,blocksCamera:true});
    for(const [cx,cz] of trophyPosts){const y=heightAt(cx,cz);this.addCylinder({cx,cz,radius:.45,minY:y-.5,maxY:y+3,tag:'acropolis:trophy'})}
    const court=[...summitFootprints(),...summitFixtures(),...smallerDedications(),...exedraWalls(),...giftFootprints(),...southeastFootprints()];
    for(const {pos:[cx,cz],rot,halfW,halfD,radius,h,tag='dedication'} of court){
      const y=heightAt(cx,cz),depth=tag==='dedication'?1.5:.25;
      const base={cx,cz,minY:y-depth,maxY:y+h,tag:'acropolis:'+tag,blocksCamera:tag!=='bench'};
      if(radius)this.addCylinder({...base,radius});
      else this.addOBB({...base,halfW,halfD,rotY:rot});
    }
    if (!fantasy) {
      const site = earlierHeroesPlan(heightAt);
      this.addOBB({cx:site.cx, cz:site.cz, halfW:site.width/2, halfD:site.length/2,
        minY:site.bottomY, maxY:site.topY, tag:'monument:eponymous-heroes'});
    }
    for (const [id, m] of Object.entries(MONUMENTS_406BCE)) {
      if (!m || !m.enu) continue;
      const [mx, mz] = m.enu;
      const gy = heightAt(mx, mz);
      const rotY = bearingToRotY(m.bearingDeg || 0);
      const h = (m.colH || m.height || 7.5) + 4.0;

      if(id==='altar_twelve_gods'){
        const {floor,solids}=twelveGodsPlan(m,heightAt);
        for(const {x,z,w,d,h,tag} of solids){
          this._addLocalOBB({x:mx,z:mz,rotY},x,z,w/2,d/2,floor-.4,floor+h,'monument:twelve-gods-'+tag);
        }
        const {x,z}=twelveGodsBasin,y=heightAt(x,z);
        this.addCylinder({cx:x,cz:z,radius:.68,minY:y-.02,maxY:y+1.12,
          tag:'prop:twelve-gods-basin',blocksCamera:true});
        continue;
      }
      if(id==='state_prison'){
        const spec={x:mx,z:mz,rotY};
        for(const {x,z,w,d} of porosPlan(m).solid)
          this._addLocalOBB(spec,x,z,w/2,d/2,gy-4,gy+9,'monument:state_prison',{blocksCamera:true});
        for(const {x,z,w,d} of prisonFittings(porosPlan(m)))this._addLocalOBB(spec,x,z,w/2,d/2,gy-4,gy+4,'monument:state_prison-fitting');
        continue;
      }
      // Circular Tholos wall
      if (m.radius) {
        if(id==='tholos'){
          const spec={x:mx,z:mz,rotY};
          for(const c of hallColliders()){
            if(c.radius)this._addLocalCyl(spec,c.x,c.z,c.radius,gy+c.y0,gy+c.y1,c.tag);
            else this._addLocalOBB(spec,c.x,c.z,c.w,c.d,gy+c.y0,gy+c.y1,c.tag,{localYaw:c.yaw,blocksCamera:c.y1>2});
          }
          continue;
        }
        this.addCylinder({
          cx: mx, cz: mz, radius: m.radius*.92,
          minY: gy - 2.0, maxY: gy + h, tag: `monument:${id}`,
        });
        continue;
      }

      if(id==='court_gateway'){
        const spec={x:mx,z:mz,rotY},{walls,columns}=courtGatewayPlan(m);
        for(const w of walls)this._addLocalOBB(spec,w.x,w.z,w.w/2,w.d/2,gy-2,gy+6,'monument:court-gateway',{blocksCamera:true});
        for(const [x,z] of columns)this._addLocalCyl(spec,x,z,.33,gy-2,gy+6,'monument:court-gateway-column',{blocksCamera:true});
        continue;
      }

      // Five traversable bays with the Ionic colonnade to the west.
      if (id === 'propylaea') {
        const spec={x:mx,z:mz,rotY},gate=gatewayPlan();
        const solid=(x,z,w,d,tag)=>this._addLocalOBB(spec,x,z,w/2,d/2,
          gy-2,gy+12,'monument:propylaea-'+tag,{blocksCamera:true});
        for(const side of [-1,1])solid(side*9.8,(gate.east+gate.west)/2,.95,gate.west-gate.east-2*1.54,'wing');
        for(const b of gate.wing.walls)solid(b.x,b.z,b.w,b.d,'wing');
        for(const {x,w} of gate.piers)solid(x,gate.z,w,gate.depth+.16,'pier');
        const column=(x,z,r)=>this._addLocalCyl(spec,x,z,r,gy-2,gy+12,
          'monument:propylaea-column',{blocksCamera:true});
        for(const z of [gate.west,gate.east])for(const x of gate.facades)column(x,z,.775);
        for(const z of gate.ionic)for(const x of [-gate.axis,gate.axis])column(x,z,.70);
        for(const z of gate.wing.columns)for(const x of [-gate.wing.colX,gate.wing.colX])column(x,z,.495);
        continue;
      }

      // Keep the orchestra and aisles open. The timber stage has real
      // walls, inward-opening leaves and a route through to the rear.
      if (id === 'theatre_dionysus') {
        if (!fantasy) {
          const site={x:mx,z:mz,rotY};
          const stage=dionysosSkenePlan();
          for(const b of stage.barriers)
            this._addLocalOBB(site,b.x,b.z,b.w/2,b.d/2,gy-.12,gy+4.9,'monument:theatre-skene');
          for(const b of stage.retaining)
            this._addLocalOBB(site,b.x,b.z,b.w/2,b.d/2,gy+stage.apron.base,gy+stage.floor,'monument:theatre-retaining');
          for(const r of dionysosSeatingPlan().rails)
            this._addLocalOBB(site,r.x,r.z,r.length/2,.068,
              gy+Math.min(r.from,r.to)-1.2,gy+Math.max(r.from,r.to)+.05,
              'monument:theatre-rail',{localYaw:r.yaw});
        }
        continue;
      }

      if(id==='pnyx_phase_1'){
        if(!fantasy){
          const site={x:mx,z:mz,rotY},p=pnyxPlan(heightAt);
          for(const b of p.benches)
            this._addLocalOBB(site,b.x,b.z,b.width/2,.23,
              gy+p.floor-.04,gy+p.floor+.48,'monument:pnyx-bench',{localYaw:b.yaw});
          // The lower face retains the terrace. Keep the assembly floor
          // open and both shoulders accessible from the natural slope.
          for(const run of p.runs){
            const spans=Math.ceil(run.length/2),width=run.length/spans;
            for(let i=0;i<spans;i++){
              const [x,z]=p.point(run,(i+.5)*width-run.length/2);
              const high=p.soil(x,z),low=p.ground(x,z);
              if(high-low>.32)
                this._addLocalOBB(site,x,z,width/2,.26,gy+low-1,
                  gy+high-.13,'monument:pnyx-wall',{localYaw:run.yaw});
            }
          }
        }
        continue;
      }

      if (id === 'simon_shoemaker') {
        for (const b of simonColliders(heightAt))
          this._addLocalOBB({x:b.cx,z:b.cz,rotY:b.rotY},0,0,b.halfW,b.halfD,b.minY,b.maxY,'monument:'+id);
        continue;
      }

      if (Object.hasOwn(courtProfiles,id)) {
        const {walls,base,top}=courtObstacles(m,courtProfiles[id].H,heightAt,id);
        for(const [x,z,w,d,cap=top] of walls)
          this._addLocalOBB({x:mx,z:mz,rotY},x,z,w/2,d/2,base,cap,'monument:'+id);
        continue;
      }

      if (id === 'dionysus_sanctuary') {
        const p=archaicDionysusPlan(heightAt);
        for(const [x,z,w,d,part] of p.obstacles){
          const footing=part==='stair'||part==='edge';
          this._addLocalOBB(p,x,z,w/2,d/2,p.low-2,p.floor+(footing?.25:p.height),
            'monument:dionysus-'+part,{blocksCamera:!footing});
        }
        for(const u of p.columns)this._addLocalCyl(p,u,p.end,p.diameter/2,
          p.floor-.15,p.floor+p.height,'monument:dionysus-column',{blocksCamera:true});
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

      if (id==='odeion_pericles'&&!fantasy) {
        const p=odeionPlan(m),spec={x:mx,z:mz,rotY};
        const floor=odeionLevel(m,heightAt),top=floor+8.4;
        for(const [x,z,width,depth,part] of p.walls){
          this._addLocalOBB(spec,x,z,width/2,depth/2,floor-17,
            part==='parapet'?floor+.16:top,'monument:odeion-'+part,{blocksCamera:true});
        }
        for(const x of p.columns)this._addLocalCyl(spec,x,p.axis,.53,floor-.1,floor+7.2,
          'monument:odeion-column',{blocksCamera:true});
        for(const wall of odeionCheeks(m,floor,heightAt))
          this._addLocalOBB(spec,wall.x,wall.z,wall.w/2,wall.d/2,floor-18,wall.top,
            'monument:odeion-stair-wall',{blocksCamera:true});
        continue;
      }

      if(m.council){
        const spec={x:mx,z:mz,rotY};
        for(const b of councilPlan(m).blockers)this._addLocalOBB(spec,b.x,b.z,b.w/2,b.d/2,
          gy-2,gy+m.H+2,'monument:'+id);
        const floor=councilFloor(m,heightAt);
        if(m.council==='chamber')for(const b of chamberColliders()){
          if(b.radius)this._addLocalCyl(spec,b.x,b.z,b.radius,floor+b.y0,floor+b.y1,b.tag);
          else this._addLocalOBB(spec,b.x,b.z,b.w,b.d,floor+b.y0,floor+b.y1,b.tag);
        }
        continue;
      }

      if (id === 'asclepieion') {
        const p = asclepieionPlan();
        const [x,z] = p.enu, spec = {x,z,rotY};
        const ground = heightAt(x,z), floor = ground + p.lift;
        for (const wall of p.walls) this._addLocalOBB(spec,wall.x,wall.z,wall.width/2,wall.depth/2,
          ground-.35,floor+p.wallH,'monument:asclepieion-wall');
        for (const col of p.columns) this._addLocalCyl(spec,col.x,col.z,p.diameter*.6825,
          ground,floor+p.colH,'monument:asclepieion-column',{blocksCamera:true});
        for (const f of [...p.couches,...p.tables]) this._addLocalOBB(spec,f.x,f.z,
          f.width/2,f.depth/2,floor-.02,floor+f.height,'monument:asclepieion-furniture');
        this._addLocalCyl(spec,p.stand.x,p.stand.z,.16,
          ground,ground+p.stand.height+.37,'monument:asclepieion-pitcher');
        for (const ob of [...p.enclosure,p.spring,p.altar,p.trapeza]) this._addLocalOBB(spec,ob.x,ob.z,
          ob.width/2,ob.depth/2,ground-.35,ground+ob.height,'monument:asclepieion-court');
        continue;
      }

      if (id==='south_stoa_i') {
        const p=southStoaPlan(m),spec={x:mx,z:mz,rotY};
        const floor=southStoaBase(m,heightAt)+p.floor,top=floor+p.wallH;
        const solid=(x,z,w,d,tag,cap=top,localYaw=0)=>this._addLocalOBB(spec,x,z,w/2,d/2,
          floor-.38,cap,'monument:south_stoa_i-'+tag,{localYaw,blocksCamera:true});
        for(const w of p.walls)solid(w.x,w.z,w.width,w.depth,'wall');
        for(const {x,z,span,across,t} of p.doors){
          const reach=across?0:span/2;
          for(const s of [-1,1]){
            const u=s*(span/2+.04);
            solid(across?x:x+u,across?z-u:z-reach/2,.08,t+reach,'door',floor+p.doorH,across?Math.PI/2:0);
          }
        }
        for(const b of p.couches)solid(b.x,b.z,b.width,b.depth,'couch',floor+.65,b.angle);
        for(const t of p.tables)solid(t.x,t.z,t.width,t.depth,'table',floor+t.height,t.angle);
        for(const s of p.stands)solid(s.x,s.z,s.width,s.depth,'stand',floor+s.height,s.angle);
        for(const s of lifeSolids(p))solid(s.x,s.z,s.width,s.depth,s.tag,floor+s.h,s.angle);
        const shaft=(x,z,r)=>this._addLocalCyl(spec,x,z,r,floor-.38,top,
          'monument:south_stoa_i-column',{blocksCamera:true});
        for(const [x,z] of p.columns)shaft(x,z,p.exterior.diameter/2);
        for(const x of p.inner.xs)shaft(x,p.inner.z,p.inner.radius);
        // The gallery stands level with the road behind. Nobody walks in there.
        const q=galleryPlan(p),base=southStoaBase(m,heightAt);
        this._addLocalOBB(spec,0,(q.back+q.front)/2,q.W/2,q.depth/2,base+q.base-.1,base+q.top+1,
          'monument:south_stoa_i-gallery',{blocksCamera:true});
        for(const w of terraceWalls(heightAt))
          this._addLocalOBB({x:w.x,z:w.z,rotY:w.yaw},0,w.last?.32:0,terraceWallWidth/2,w.length/2+(w.last?.32:0),w.foot,Math.max(w.a,w.b),'terrace-wall');
        for(const w of terraceEdges(heightAt)){
          const posts=w.posts??[],end=.32*posts.length;
          this._addLocalOBB({x:w.x,z:w.z,rotY:w.yaw},0,.32*posts.reduce((n,k)=>n+k,0),terraceWallWidth/2,w.length/2+end,w.foot,w.stop,'terrace-wall');
        }
        for(const [name,goods] of Object.entries(southGoodsSolids)){
          const f=southFrames[name],y=f.level-f.step;
          for(const s of goods)this._addLocalOBB({x:f.x,z:f.z,rotY:Math.atan2(f.s,f.c)},s.u,s.v,s.w,s.d,y-.2,y+s.h,'prop:'+name+'-goods');
        }
        continue;
      }

      // The Agora orders share the renderer's exact centres. Leave every
      // intercolumniation open, including the courtyard side of each wing.
      if (id.includes('stoa') || id.startsWith('brauroneion') || id === 'se_fountain_house') {
        const spec = { x: mx, z: mz, rotY };
        const hw = W * 0.5;
        const hd = L * 0.5;
        this._addLocalOBB(spec, 0, -hd + 0.45, hw, 0.45, gy - 2.0, gy + h, `monument:${id}`);
        this._addLocalOBB(spec, -hw + 0.45, 0, 0.45, hd, gy - 2.0, gy + h, `monument:${id}`);
        this._addLocalOBB(spec,  hw - 0.45, 0, 0.45, hd, gy - 2.0, gy + h, `monument:${id}`);
        if(id==='se_fountain_house'){
          const {columns,basinW,basinZ}=southeastFixtures(W,L);
          const floor=southStoaBase(m,heightAt)+.30;
          for(const [x,z] of columns)this._addLocalCyl(spec,x,z,4.2/11,
            floor-.38,floor+4.2,'monument:se_fountain_house-column',{blocksCamera:true});
          this._addLocalOBB(spec,0,basinZ,basinW/2+.19,1.24,
            floor-.20,floor+.762,'monument:se_fountain_house-basin',{blocksCamera:true});
        }
        if (m.rooms) {
          const {width,projection,engaged} = m.rooms;
          for (const side of [-1,1]) {
            this._addLocalOBB(spec,side*(hw-width/2),hd+projection/2,width/2,projection/2,
              gy-2,gy+h,'monument:brauroneion-room',{blocksCamera:true});
            for (const z of engaged) this._addLocalCyl(spec,side*(hw-width),hd+(projection-.35)/2+z,
              m.colH/11,gy-2,gy+h,'monument:brauroneion-engaged',{blocksCamera:true});
          }
        }
        if(m.colH){
          const bays = Math.round(W / 2.85);
          for(let i=0;i<bays;i++)this._addLocalCyl(spec,-hw+1.05+i*(W-2.1)/(bays-1),hd-.72,
            m.colH/11,gy-2,gy+h,'monument:brauroneion-column',{blocksCamera:true});
        }
        const plan = agoraStoa(m);
        if (plan) {
          if(plan.id==='royal'){
            const y=northStoaBase(m,heightAt)+.325;
            for(const {x,z,w,d} of royalBenches(m))
              this._addLocalOBB(spec,x,z,w/2,d/2,y-.035,y+.471,'monument:royal_stoa-bench',{blocksCamera:true});
            for(const [x,z] of royalPorch.columns)
              this._addLocalCyl(spec,x,z,.215,y-.4,y+2.79,'monument:royal_stoa-porch',{blocksCamera:true});
            const {x,z,w,d}=royalPorch.lawBase;
            this._addLocalOBB(spec,x,z,w/2,d/2,y-.32,y+1.88,'monument:royal_stoa-laws',{blocksCamera:true});
          }
          if(['royal','painted','zeus'].includes(m.stoaPlan)){
            const y=northStoaBase(m,heightAt)+.325;
            for(const f of stoaFittings(m.stoaPlan,m.D))
              this._addLocalOBB(spec,f.x,f.z,f.w/2,f.d/2,y-.035,y+f.h,'monument:stoa-'+f.kind,{blocksCamera:false});
          }
          const shaft = (x,z,r) => this._addLocalCyl(spec,x,z,r,gy-2,gy+h,`monument:${id}-column`,{blocksCamera:true});
          for (const [x,z] of plan.columns) shaft(x,z,plan.exterior.diameter / 2);
          for (const x of plan.inner.xs) shaft(x,0,plan.inner.radius);
          if (plan.wing) {
            const extension = plan.wing.depth - 2.55;
            for (const side of [-1,1]) this._addLocalOBB(spec, side*(hw-.31), hd+extension/2, .31, extension/2,
              gy-2, gy+h, `monument:${id}-wing`);
          }
        }
        continue;
      }

      if (id === 'parthenon') {
        const spec = { x:mx, z:mz, rotY };
        const min = gy-6, max = gy+h+2;
        const { positions, cw, t, z1, zPorchF, D, pD, pxs, doorW, anta } = temple;
        const slab=(x,z,w,d,name)=>this._addLocalOBB(spec,x,z,w,d,min,max,'monument:parthenon-'+name);
        {const {side,rail:r}=greatRobe;this._addLocalOBB(spec,side*r.x,(r.from+r.to)/2,.04,(r.to-r.from)/2+.05,min,max,'monument:parthenon-robe-rail',{blocksCamera:false});}
        for(const {x,z,w,d,low,high,tag} of parthenonEdges(heightAt)){
          this._addLocalOBB(spec,x,z,w,d,low,high,'monument:parthenon-'+tag,{blocksCamera:false});
        }
        slab(0,partitionZ-.12,cw/2-t,.6,'partition');
        slab(0,sanctuary.centre,sanctuary.halfWidth,sanctuary.halfDepth,'plinth');
        for(const [x,z,w] of coffers)slab(x,z,w/2+.04,.46,'chest');
        for(const [x,,z] of chamberLamps)
          this._addLocalCyl(spec,x,z,.43,min,max,'monument:parthenon-lamp',{blocksCamera:true});
        for(const [x,z] of [...westColumns,...eastColumns])
          this._addLocalCyl(spec,x,z,z<partitionZ?.75:.55,min,max,'monument:parthenon-inner',{blocksCamera:true});
        const pillar = (x,z,r) => this._addLocalCyl(spec,x,z,r,min,max,'monument:parthenon-col',{blocksCamera:true});
        for (const [x,z] of positions) pillar(x,z,D/2);
        for (const side of [-1,1]) {
          for (const x of pxs) pillar(x,side*zPorchF,pD/2);
          slab(side*(cw-t)/2,0,t/2,z1+anta.d+.02,'anta');
          for(const end of [-1,1])slab(side*(cw-anta.w)/2,end*(z1+anta.d/2),anta.w/2,anta.d/2+.02,'anta');
          const swing=side>0?parthenon.eastSwing:doorSwing.west;
          for(const edge of [-1,1]){
            slab(edge*(cw+doorW)/4,side*(z1-t/2),(cw-doorW)/4,t/2,'wall');
            // Pivot at the inner jamb, with the same swing as bronzeDoor().
            const dx=doorW/2-Math.cos(swing)*doorW/4+.07*Math.sin(swing);
            const dz=z1-t-.1-Math.sin(swing)*doorW/4-.07*Math.cos(swing);
            const [cx,cz]=summitPoint(edge*dx,side*dz);
            this.addOBB({cx,cz,halfW:doorW/4,halfD:.13,rotY:rotY-edge*side*swing,
              minY:min,maxY:max,tag:'monument:parthenon-door'});
          }
        }
        continue;
      }

      if(id==='olympieion_unfinished' && !fantasy){
        const site={x:mx,z:mz,rotY};
        const floor=olympieionFloor(m,heightAt);
        for(const {x,start,end,width,tier} of olympieionCourses(m)){
          const top=floor+(tier+1)*courseHeight;
          this._addLocalOBB(site,x,(start+end)/2,width/2,(end-start)/2,top-courseHeight,top,
            'monument:olympieion-course');
        }
        for(const [x,z,h] of m.drums)
          this._addLocalCyl(site,x,z,1.21,floor-.015,floor+h,'monument:olympieion-drum',{blocksCamera:true});
        continue;
      }

      if(id==='hephaisteion'){
        const p=hephaisteionPlan(),site={x:mx,z:mz,rotY};
        const floor=hephaisteionLevel(heightAt),top=floor+p.colH;
        for(const b of hephaisteionBounds(heightAt,floor)){
          const tag='monument:hephaisteion-'+b.tag;
          if(b.d)this._addLocalOBB(site,b.x,b.z,b.w,b.d,floor-9,b.top,tag);
          else this._addLocalCyl(site,b.x,b.z,b.w,floor-9,b.top,tag,{blocksCamera:true});
        }
        for(const wall of p.walls)this._addLocalOBB(site,wall.x,wall.z,wall.width/2,
          wall.depth/2,gy-2,top,'monument:hephaisteion-wall');
        for(const leaf of p.doors){
          this.addOBB({cx:mx+leaf.x*Math.cos(rotY)+leaf.z*Math.sin(rotY),
            cz:mz-leaf.x*Math.sin(rotY)+leaf.z*Math.cos(rotY),
            halfW:leaf.width/2,halfD:leaf.depth/2,rotY:rotY+leaf.rotY,
            minY:floor,maxY:top,tag:'monument:hephaisteion-door'});
        }
        const col=(x,z,d)=>this._addLocalCyl(site,x,z,d/2,gy-1,top,
          'monument:hephaisteion-col',{blocksCamera:true});
        for(const [x,z] of p.positions)col(x,z,p.D);
        for(const x of p.pxs)for(const z of [p.zPorchF,p.zPorchB])col(x,z,p.pD);
        for(const [x,z] of p.inner)col(x,z,p.innerD);
        const d=p.dais;
        this._addLocalOBB(site,d.x,d.z,d.width/2,d.depth/2,floor,top,
          'monument:hephaisteion-dais',{blocksCamera:true});
        continue;
      }

      if(id==='artemis_agrotera'){
        const p=ilissosPlan(m),site={x:mx,z:mz,rotY};
        const wall=(x,z,hw,hd)=>this._addLocalOBB(site,x,z,hw,hd,gy-2,gy+h,'monument:ilissos-wall');
        const end=p.z1+p.frontAntae;
        wall(0,p.z0+p.t/2,p.cw/2,p.t/2);
        for(const side of [-1,1]){
          wall(side*(p.cw-p.t)/2,(end+p.z0)/2,p.t/2,(end-p.z0)/2);
          wall(side*(p.cw+p.doorW)/4,p.z1-p.t/2,(p.cw-p.doorW)/4,p.t/2);
          // Same jamb, inset and opening angle as the bronze leaves.
          const a=doorSwing.east;
          const u=side*(p.doorW/2-Math.cos(a)*p.doorW/4+.07*Math.sin(a));
          const v=p.z1-p.t-.1-Math.sin(a)*p.doorW/4-.07*Math.cos(a);
          this.addOBB({cx:mx+u*Math.cos(rotY)+v*Math.sin(rotY),cz:mz-u*Math.sin(rotY)+v*Math.cos(rotY),
            halfW:p.doorW/4,halfD:.09,rotY:rotY-side*a,minY:gy-2,maxY:gy+h,tag:'monument:ilissos-door'});
          for(const x of p.xs)this._addLocalCyl(site,x,side*p.zP,m.D/2,gy-2,gy+h,
            'monument:ilissos-column',{blocksCamera:true});
        }
        continue;
      }

      if(id==='erechtheion'){
        const plan=erechtheionPlan(m),{cella,east,north:n,court,south}=plan;
        const site={x:mx,z:mz,rotY},base=erechtheionBase(heightAt);
        const barrier=(x,z,w,d,tag='monument:erechtheion',top=9)=>
          this._addLocalOBB(site,x,z,w/2,d/2,base-8,base+top,tag);
        // One goes into the temple of Athena by the east door between its two open leaves, and into the room behind
        // the west front from the north porch or from the precinct. The inner rooms between them are shut.
        const {room,west:r,yard}=plan,clear=room.door.half-room.door.lining,side=cella.w/2,open=westOpenings(plan,greatDoor);
        const between=(x0,x1,z0,z1,tag,top)=>barrier((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,tag,top);
        between(-side,side,r.front,room.back);
        between(-side,-r.half,cella.back,r.front);
        between(r.half,side,cella.back,open.north.a);between(r.half,side,open.north.b,r.front);
        between(-side-.25,open.west.a+.05,cella.back-r.ledge,r.back);between(open.west.b-.05,side,cella.back-r.ledge,r.back);
        // The open leaves of its doors, the side of the stair and the basin.
        for(const v of [open.north.a,open.north.b])between(r.half-1.22,r.half,v-.09,v+.09,'monument:erechtheion-door',r.floor+4.9);
        for(const u of [open.west.a,open.west.b])between(u-.05,u+.05,r.back,r.back+.52,'monument:erechtheion-door',r.floor+2.3);
        for(const [x0,x1,z0,z1,y] of stairTreads(plan))
          if(y>r.floor+.45)between(x0,x1,z0,z1-.02,'monument:erechtheion-stair',y-.30);
        this._addLocalCyl(site,basinAt[0],r.front+basinAt[1],.62,base+r.floor-.2,base+r.floor+.64,'monument:erechtheion-basin');
        this._addLocalOBB(site,-2.46,r.front-oilJars.off,.62,.17,base+r.floor-.2,base+r.floor+.56,'monument:erechtheion-jars',{blocksCamera:false});
        for(const s of [-1,1]){
          barrier(s*(room.half+side)/2,(room.back+room.face)/2,side-room.half,room.face-room.back);
          barrier(s*(clear+side)/2,(room.front+room.face)/2,side-clear,room.face-room.front);
        }
        for(const {x,z,turn,hand} of leaves(plan)){
          const u=x+hand*Math.cos(turn)*leafPlan.width/2,v=z-hand*Math.sin(turn)*leafPlan.width/2;
          this.addOBB({cx:mx+u*Math.cos(rotY)+v*Math.sin(rotY),cz:mz-u*Math.sin(rotY)+v*Math.cos(rotY),
            halfW:leafPlan.width/2,halfD:leafPlan.thick/2,rotY:rotY+turn,minY:base-1,maxY:base+5,tag:'monument:erechtheion-door'});
        }
        // Furniture of the cella, and the rope between the leaves, which the servant of the temple can take off its ring.
        for(const [name,u,v,du,dv,h] of cellaThings)
          this._addLocalOBB(site,u,v,du,dv,base+room.floor-1,base+room.floor+h,'monument:erechtheion-'+name,{blocksCamera:name==='image'});
        {const [a,b]=leafEnds(plan);this._addLocalOBB(site,(a[0]+b[0])/2,(a[1]+b[1])/2,(b[0]-a[0])/2,.05,base+room.floor-1,base+room.floor+1.1,
          'monument:erechtheion-rope',{blocksCamera:false,isPassable:()=>templeRope.open});}
        barrier(south.x,south.z,south.w+.49,south.d+.49);
        if(northWellEnabled)barrier(n.well.x,n.well.z,2*n.well.rim,2*n.well.rim,'monument:erechtheion-well',n.floor+.46);
        // Deny entry through the buried sides of the podium. The low bounding tops leave the treads traversable.
        between(-7.22,-side,cella.back-.30,cella.back+.30,'monument:erechtheion-terrace',court.southTop);
        between(side,yard.deep,yard.head+.02,yard.head+.5,'monument:erechtheion-terrace',yard.top-.35);
        const returnZ=n.z-n.d/2;
        for(const [a,b] of [[returnZ,n.passage-n.portal/2],[n.passage+n.portal/2,cella.back]]){
          barrier(n.wall-.32,(a+b)/2,.64,b-a);
        }
        for(const [x,z,diameter] of [...east,...n.columns]){
          this._addLocalCyl(site,x,z,diameter*.65,base-6,base+8,
            'monument:erechtheion-col',{blocksCamera:true});
        }
        for(const q of [-1,1])barrier(q*3.5,court.gate,4.35,.64,'pandroseion:gate',n.floor+2.8);
        for(const [name,x,z,w,d,top] of pandroseionBarriers(plan))barrier(x,z,w,d,name,n.floor+top);
        for(const [x,z] of stoaColumns(plan))this._addLocalCyl(site,x,z,.22,base+n.floor-1,base+n.floor+2.6,'pandroseion:stoa-column');
        this._addLocalCyl(site,...court.olive,1.82,base-6,base+3,'pandroseion:olive');
        continue;
      }

      if(id==='athena_nike'){
        // The bronze leaves are shut. Neither porch is part of the
        // closed cella. Its solid western wall stops before the columns.
        const p=nikePlan(m),site={x:mx,z:mz,rotY},base=gy+4.2;
        const barrier=(x,z,w,d,tag,top=base+m.colH)=>this._addLocalOBB(
          site,x,z,w/2,d/2,base-1,top,'monument:athena_nike-'+tag,{blocksCamera:true});
        barrier(0,(p.z1+p.z0)/2,p.cw,p.z1-p.z0,'cella');
        for(const side of [-1,1]){
          for(const x of p.xs)this._addLocalCyl(site,x,side*p.zP,p.radius,
            base-.3,base+m.colH,'monument:athena_nike-column',{blocksCamera:true});
          barrier(side*5.6,0,.28,13.5,'parapet',base+.63);
        }
        barrier(0,-6.5,11.4,.28,'parapet',base+.63);
        continue;
      }

      // Peripteral temples: solid inner marble cella (54% W x 60% L) PLUS perimeter column cylinders
      // so approach stairs & peristyle stay walkable while players weave cleanly between solid marble columns!
      const isTemple = id === 'olympieion' || id === 'temple_ares';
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
      if(id==='apollo_delphinios'){
        const site={x:mx,z:mz,rotY},c=Math.cos(rotY),s=Math.sin(rotY),floor=courtLevel((u,v)=>heightAt(mx+u*c+v*s,mz-u*s+v*c));
        for(const [u,v,w,d] of courtSides())this._addLocalOBB(site,u,v,w,d,floor-7,floor+.3,'monument:apollo_delphinios-court',{blocksCamera:false});
        this._addLocalOBB(site,...delphinion.altar,2,1.15,floor-.3,floor+1.36,'monument:apollo_delphinios-altar',{blocksCamera:false});
      }
    }

    // 5 Classical Bronze Rotundas: solid central statue plinth + 8 perimeter column cylinders (open walkable portico!)
    const ROTUNDAS = !fantasy ? [] : [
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

    // Low rails protect the Agrai span and screen the raised approaches.
    const agrai=agraiCrossing(heightAt);
    for(const side of [-1,1]){
      this._addLocalOBB(agrai,side*(agrai.half-.105),0,.07,agrai.span,
        agrai.y-3,agrai.y+.93,'bridge:agrai-handrail');
      for(const {v,top,footing} of agrai.steps){
        if(top-footing<.19)continue;
        this._addLocalOBB(agrai,side*(agrai.half+.11),v,.11,agrai.tread/2,
          agrai.y+footing-.35,agrai.y+top+.26,'bridge:agrai-step',{blocksCamera:false});
      }
    }
    // Jar rack and covered carrier under the stepped Koile landing.
    const grade=heightAt(...koilePoint(0,0));
    this._addLocalOBB(koileLoad,0,.036,1.136,.3,grade-.23,grade+1.5,'prop:koile-jars');
    this._addLocalOBB(koileLoad,1.493,-.018,.342,.321,grade-.37,grade+.61,'prop:koile-basket');

    for(const seat of civicSeats){
      const {x,z,ry}=seat;
      const y=heightAt(x,z);
      this.addOBB({cx:x,cz:z,halfW:1.27,halfD:.34,rotY:ry,minY:y-.26,maxY:y+.57,
        tag:royalSeats.includes(seat)?'prop:royal-seat':'prop:civic-seat',blocksCamera:true});
    }
    // The turned basin of athens_living_props.js reaches .72 m from its middle.
    for(const [x,z] of washingBasins){
      const y=heightAt(x,z);
      this.addCylinder({cx:x,cz:z,radius:.74,minY:y-.12,maxY:y+1.30,tag:'prop:washing-basin',blocksCamera:true});
    }
    for(const basin of civicBasins){
      const {x,z}=basin,y=heightAt(x,z);
      this.addCylinder({cx:x,cz:z,radius:.68,minY:y-.12,maxY:y+1.14,
        tag:basin===royalBasin?'prop:royal-basin':'prop:civic-basin',blocksCamera:true});
    }

    // Market handbarrow, workshop loads and both northern supply carts.
    tripodsObstacles(this,heightAt,{animals});
    streetSupplyObstacles(this,heightAt);
    peripatosObstacles(this,heightAt);
    for(const gate of HISTORIC_GATES)if(gate.major){
      const site=gateYard(gate.id,...THEMISTOCLEAN_WALL_RING[gate.idx]);
      shelterObstacles(this,site,heightAt);
    }
    for(const yard of publicPlaces().stables)shelterObstacles(this,yard,heightAt);
  }

  /** Populate Themistoclean Fortification Wall & Long Walls with clean walkable passages at all historic gates! */
  populateFortificationWalls() {
    // Gate positions are indices into the circuit. Match the wall builder's
    // end distances instead of dropping entire chunks near a doorway.
    const gates = new Map(HISTORIC_GATES.map(g=>[g.idx,g]));

    const addWallPolyline = (pts, tag, halfWidth=2.15) => {
      if (!pts || pts.length < 2) return;
      for(const {i,start,stop,towers,gate0:gate} of carriedSpans(pts,gates)){
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        const dx = b[0] - a[0];
        const dz = b[1] - a[1];
        const totalLen = Math.hypot(dx, dz);
        if (totalLen < 1.0) continue;
        if(gate){
          const {tw,td,offset}=gatePlan(gate);
          const [x,z]=a, y=heightAt(x,z);
          const spec={x,z,rotY:-Math.atan2(dz,dx)};
          for(const side of [-1,1]){
            this._addLocalOBB(spec,side*offset,0,tw/2,td/2,y-3,y+13,'gate:'+gate.id);
            if(gate.id==='sacred'||gate.id==='dipylon')
              this._addLocalOBB(spec,side*offset,0,tw/2+.81,td/2+.81,y-3,y+1.56,'gate:'+gate.id);
            else{
              const c=Math.cos(spec.rotY),s=Math.sin(spec.rotY),foot=gateFoot(gate,side,(u,v)=>heightAt(x+u*c+v*s,z-u*s+v*c)-y);
              for(const [w,d,top] of foot.steps)this._addLocalOBB(spec,foot.x,0,w,d,y-3,y+top,'gate:'+gate.id);
            }
          }
          const closure=gateClosure(gate);
          if(closure){
            const y=heightAt(closure.x,closure.z);
            for(const b of closure.supports)this._addLocalOBB(closure,b.x,b.z,b.w/2,b.d/2,
              y-2,y+(closure.towers.includes(b)?10.18:closure.head),'gate:'+gate.id+'-inner',
              {blocksCamera:true,isPassable:closure.doors.includes(b)?doorStands(b):null});
            // Only the projecting stone case and lip obstruct the walker.
            // The drain is flush with its surrounding paving.
            if(closure.outlet){
              const {x,z,w,d,lip}=closure.outlet;
              const base=heightAt(...closure.point(x,z+lip));
              this._addLocalOBB(closure,x,z+d/2,w/2,d/2,base-.2,base+.7,'prop:dipylon-spring',{blocksCamera:true});
              this._addLocalOBB(closure,x,z+(d+lip)/2,.064,(lip-d)/2,
                base+.42,base+.56,'prop:dipylon-spring',{blocksCamera:true});
            }
          }
          for(const {a,b,width} of gateCourt(gate)){
            const dx=b[0]-a[0],dz=b[1]-a[1];
            const ha=heightAt(...a),hb=heightAt(...b);
            this.addOBB({cx:(a[0]+b[0])/2,cz:(a[1]+b[1])/2,
              halfW:Math.hypot(dx,dz)/2,halfD:width/2,rotY:-Math.atan2(dz,dx),
              minY:Math.min(ha,hb)-1.35,maxY:Math.max(ha,hb)+5.55,tag:'gate-court:'+gate.id});
          }
        }
        for(const t of towers){
          const base=heightAt(t.x,t.z);
          this.addOBB({cx:t.x,cz:t.z,rotY:t.rotY,halfW:t.half,halfD:t.half,
            minY:base-4,maxY:base+15*t.sy,tag:'tower:'+tag});
        }
        const run=stop-start;
        if(run<=0)continue;
        const steps = Math.ceil(run / 12.0);
        const chunkLen = run / steps;
        const rotY = Math.atan2(dx, dz);
        for (let s = 0; s < steps; s++) {
          const u = (start + (s + 0.5)*chunkLen) / totalLen;
          const cx = a[0] + dx * u;
          const cz = a[1] + dz * u;
          const gy = heightAt(cx, cz);
          this.addOBB({
            cx, cz,
            halfW: halfWidth,
            halfD: chunkLen * 0.5 + 0.25,
            rotY,
            minY: gy - 3.0,
            maxY: gy + 11.5,
            tag,
          });
        }
      }
    };

    addWallPolyline(THEMISTOCLEAN_WALL_RING, 'wall:themistoclean');
    leafSolids(this);
    if (LONG_WALLS?.north) addWallPolyline(LONG_WALLS.north, 'wall:long-north',1.8);
    if (LONG_WALLS?.south) addWallPolyline(LONG_WALLS.south, 'wall:long-south',1.8);
    if (LONG_WALLS?.phaleric) addWallPolyline(LONG_WALLS.phaleric, 'wall:long-phaleric',1.6);
  }

  /** Populate Agora market stalls, crossroads marble herms, choregic pedestals & public fountains. */
  populateStreetObstacles({ marketStalls = [], herms = [], stoneObstacles = [], cheeks = [] } = {}) {
    for(const {x,z,r} of cheeks){const y=heightAt(x,z);this.addCylinder({cx:x,cz:z,radius:r,minY:y-.5,maxY:y+1.6,tag:'prop:market-stall',blocksCamera:false})}
    for(const ob of stoneObstacles)this.addOBB(ob);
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
      // Match the rotated square plinth, including the corners which a cylinder misses.
      if (h[3] === 'tripod' || h[3] === 'shrine' || h[3] === 'column' || h[3] === 'pedestal') {
        const half=h[5]??(h[3]==='shrine'?1.68:1.15);
        this.addOBB({ cx:h[0], cz:h[1], halfW:half, halfD:half, rotY:h[4],
          minY:gy-1.5, maxY:gy+(h[6]??(h[3]==='shrine'?8:4.5)), tag:'monument:' + h[3] });
        continue;
      }
      // Compact solid marble pedestal core (smaller than crowd exclusion pad so sidewalks stay open!)
      const r = Math.min(1.15, Math.max(0.45, (h[2] ?? 1.6) * 0.42));
      this.addCylinder({
        cx: h[0], cz: h[1], radius: r,
        minY: gy - 0.5, maxY: gy + 2.8,
        tag: 'prop:herm-pedestal',
        blocksCamera: false,
      });
    }
    // The bronze group's upper step stands proud of the marble die.
    // A circular obstacle at this spot blocked the aisle along the side.
    const pedestalY=heightAt(bronzePedestal.x,bronzePedestal.z)-.08;
    this._addLocalOBB(bronzePedestal,0,0,1.75,1.05,pedestalY-.5,pedestalY+.50,'prop:statue-base');
    this._addLocalOBB(bronzePedestal,0,0,1.51,.83,pedestalY+.46,pedestalY+2.06,'prop:statue-base');
    // The other statues of athens_sculptures.js that stand in the town, with the lowest step of each base.
    for(const [x,z,rotY,half,top] of [[-384,-484,Math.PI*.44,1.29,1.9],[104.5,148,.22,1.28,1.9],[-381,-472,Math.PI*.62,1.10,1.9]])
      this._addLocalOBB({x,z,rotY},0,0,half,half,heightAt(x,z)-.6,heightAt(x,z)+top,'prop:statue-base');
    for(const fountain of fountainHouses){
      const y=heightAt(fountain.x,fountain.z);
      // Separate the low basin from the rear wall so the elevated camera
      // can look across the coping without treating the water as masonry.
      this._addLocalOBB(fountain,0,0,2.05,1.45,y-.5,y+.42,'prop:fountain');
      this._addLocalOBB(fountain,0,.08,1.89,1.14,y+.38,y+1.125,'prop:fountain');
      this._addLocalOBB(fountain,0,-.9,1.87,.31,y+.38,y+3.14,'prop:fountain');
    }
    for(const well of publicWells){
      const y=heightAt(well.x,well.z),tag='prop:draw-well';
      this.addCylinder({cx:well.x,cz:well.z,radius:1.26,minY:y-.25,maxY:y+.24,tag});
      this.addCylinder({cx:well.x,cz:well.z,radius:.95,minY:y+.24,maxY:y+1.25,tag});
      // Keep the space above the coping visible between the posts.
      for(const side of [-1,1])this._addLocalOBB(well,side*1.025,0,.069,.073,y+.24,y+2.27,tag);
      this._addLocalOBB(well,0,0,1.23,.48,y+2.27,y+2.59,tag);
    }
  }

  /** Populate solid trunk cylinder colliders for all 7,281 Attica trees. */
  populateTreeTrunks(treeColliders) {
    if (!Array.isArray(treeColliders)) return;
    for (let i = 0; i < treeColliders.length; i++) {
      const t = treeColliders[i], c = Math.cos(t.yaw ?? 0), s = Math.sin(t.yaw ?? 0);
      // An old olive forks at the knee and leans away from its root: each stem
      // is met where it is drawn. A tree without such a list is one round trunk.
      for (const [u, v, r] of treeStems[t.kind] ?? [[0, 0, 0]]) this.addCylinder({
        cx: t.x + c * u * t.sx + s * v * t.sz || t.x,
        cz: t.z - s * u * t.sx + c * v * t.sz || t.z,
        radius: r ? r * Math.max(t.sx, t.sz) : t.r,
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

  /** The nearest statue base, stele, altar or basin within r of a place: how far its edge is (below 0 inside) and the way out of it, or null. */
  stoneNear(x,z,r){
    let best=null;
    for(const c of this._collect(x-r,x+r,z-r,z+r)){
      if(!STONES.test(c.tag??''))continue;
      const dx=x-c.cx,dz=z-c.cz;let d,nx,nz;
      if(c.kind==='cyl'){const n=Math.hypot(dx,dz)||1e-6;d=n-c.radius;nx=dx/n;nz=dz/n}
      else{
        const u=dx*c.cosR-dz*c.sinR,v=dx*c.sinR+dz*c.cosR,a=Math.abs(u)-c.halfW,b=Math.abs(v)-c.halfD;let lx,lz;
        if(a>0&&b>0){d=Math.hypot(a,b);lx=Math.sign(u)*a/d;lz=Math.sign(v)*b/d}else if(a>b){d=a;lx=Math.sign(u)||1;lz=0}else{d=b;lx=0;lz=Math.sign(v)||1}
        nx=lx*c.cosR+lz*c.sinR;nz=-lx*c.sinR+lz*c.cosR;
      }
      if(d<r&&(!best||d<best.d))best={d,nx,nz,tag:c.tag};
    }
    return best;
  }

  /**
   * Resolve a vertical player capsule (x, z, feetY, radius, height) against ALL solid colliders
   * with four iterations and a final solid-only pass in a crowd.
   * Mutates `velocity` (optional {x, z}) to strip ONLY the inward normal component on contact.
   */
  resolveCapsule(x, z, feetY, bodyRadius = 0.38, height = 1.72, velocity = null, solidRadius = bodyRadius) {
    const pad = Math.max(bodyRadius, solidRadius) + 1.5;
    const candidates = this._collect(x - pad, x + pad, z - pad, z + pad);
    const headY = feetY + height;
    let cx = x;
    let cz = z;
    let hitCount = 0;
    let hitTag = null;
    let lastNx = 0;
    let lastNz = 0;

    // A shoulder can turn past a moving neighbour. Its smaller social
    // distance must not also let a post or a wall into his stride.
    const crowded = solidRadius > bodyRadius;
    for (let iter = 0; iter < (crowded ? 5 : 4); iter++) {
      let movedThisIter = false;
      for (let i = 0; i < candidates.length; i++) {
        const c = candidates[i];
        // Vertical clearance: allow walking cleanly on top of terraces/steps or under arches!
        if (feetY >= c.maxY - (c.stepHeight ?? .20) || headY <= c.minY + 0.12) continue;
        if (c.isPassable && c.isPassable()) continue;

        // If trapped between a person and a wall, give the wall priority
        // on the last iteration. The neighbour can still move away.
        const person = crowded && c.tag === 'person';
        if (iter === 4 && person) continue;
        const radius = person ? bodyRadius : solidRadius;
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
  // also(c): of the low things that a lens swings through, which count all the same.
  raycastCameraArm(ox, oy, oz, tx, ty, tz, camRadius = 0.36, also = null) {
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
      if (c.blocksCamera === false && !also?.(c)) continue;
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
