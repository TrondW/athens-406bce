import {homeBase} from './home-site.js';
import {quarterApproaches} from '../city/agora-layout.js';
import {hillApproaches} from '../city/hill-sites.js';
import {reservesZ,zApproaches} from '../city/kerameikos-z.js';
import {industrialApproaches,districtStreets} from '../city/district-streets.js';
import {fantasy} from '../data/period.js';
import {directPoints} from '../city/residential-paths.js';
import {residentialReserves} from '../city/residential-reserves.js';
import {phaleronApproach} from '../city/phaleron-approach.js';
import {sacredWayExtension} from '../city/survey-fortifications.js';
// Root positions feed both the visible tree and the contact/collision
// maps. Resolve overlaps once, before any of the model loads complete.
import {solvedLayout} from '../city/athens_neighborhoods.js';
import {ANCIENT_ROADS,DIPYLON,HISTORIC_GATES,THEMISTOCLEAN_WALL_RING,
  queryNearestRoad,isCivicOrWaterExcluded,roadTrace,roadWidthAt} from '../city/athens_master_plan.js';
import {promenadeReserves} from '../city/road-sections.js';
import {gateCarts} from '../city/barrow.js';
import {gateYard} from '../city/gate-shelter.js';
import {placeFloors} from '../city/public-places.js';
import {yardBases as yardWallBases} from '../city/planned-quarter.js';
import {cityPlan} from '../city/city-plan.js';
import {MONUMENTS_406BCE} from '../data/monuments_406bce.js';
import {bearingToRotY} from '../geo/enu.js';
import {campFootprints} from '../city/long-wall-camp.js';
import {curtainBases} from '../city/wall-margin.js';
import {clearSacredWayPlants} from '../city/sacred-way.js';
import {overlapsStoa} from './stoa-clearance.js';
import {heightAt,slopeAt} from './athens_heightfield.js';
import {reservedBy} from '../data/reserved-ground.js';
import {indoors} from '../city/roofed-rooms.js';

const streetStalls=new Set(['panathenaic_way','street_of_marble_workers','street_of_tripods','peripatos']);
const cell=x=>Math.floor(x/16);
const key=(i,j)=>i*4096+j;
function insert(grid,id,item){
  if(!grid.has(id))grid.set(id,[]);
  grid.get(id).push(item);
}

// Keep the worn strip open right through the turns and rounded ends.
// Fit the largest trunk collider, so an alternative tree species may
// occupy the same spot without taking over a household's access.
export const maxTrunkRadius=.62;
export function residentialTreeReserve(){
  const grid=new Map();
  function add([x,z],[a,b],width=0){
    const half=Math.max(.42,width/2),r=maxTrunkRadius+half;
    const dx=a-x,dz=b-z,d2=dx*dx+dz*dz;
    const segment={x,z,dx,dz,inv:d2?1/d2:0,r2:r*r,wear2:half*half};
    for(let i=cell(Math.min(x,a)-r);i<=cell(Math.max(x,a)+r);i++){
      for(let j=cell(Math.min(z,b)-r);j<=cell(Math.max(z,b)+r);j++)insert(grid,key(i,j),segment);
    }
  }
  for(const {pts,width} of [...residentialReserves(),phaleronApproach,sacredWayExtension]){
    for(let i=1;i<pts.length;i++)add(pts[i-1],pts[i],width);
  }
  for(const p of directPoints)add(p,p);
  // A grass or shrub centre needs only the worn surface. Using the
  // same grid preserves the rounded ends and the direct landings.
  return (x,z,tree=true)=>{
    const near=grid.get(key(cell(x),cell(z)));
    if(!near)return false;
    for(const s of near){
      const a=x-s.x,b=z-s.z;
      const t=Math.min(1,Math.max(0,(a*s.dx+b*s.dz)*s.inv));
      if((a-t*s.dx)**2+(b-t*s.dz)**2<(tree?s.r2:s.wear2))return true;
    }
    return false;
  };
}

// Same species order and last-in-batch priority as the original grove
// spacing pass. Use a second index when searching for transplant sites.
function trunkIndex(){
  const grid=new Map();
  return {
    keep(t){insert(grid,key(cell(t.x),cell(t.z)),t)},
    nearby(x,z,gap=3.4){
      for(let i=cell(x-gap);i<=cell(x+gap);i++){
        for(let j=cell(z-gap);j<=cell(z+gap);j++){
          const roots=grid.get(key(i,j));
          if(roots)for(const t of roots)if((x-t.x)**2+(z-t.z)**2<gap*gap)return true;
        }
      }
      return false;
    },
  };
}

export function spaceTrees(batches,trunks=trunkIndex()){
  for(const trees of batches)for(let i=trees.length-1;i>=0;i--){
    const t=trees[i];
    if(trunks.nearby(t.x,t.z))trees.splice(i,1);
    else trunks.keep(t);
  }
}

// The wall colliders exclude the overhanging tiles and rafters. Compute
// the full oriented envelope once per archetype, including its offset
// from the local origin. Only the queries need the per-tree clearance.
function vacantGround({siteBases=[],archetypes,placements,stairBases,basementSpots,hillsideBases,yardBases}){
  const cells=new Map();
  function add(cx,cz,c,s,w,d,road,floor,strip){
    const entry={cx,cz,c,s,w,d,road,floor,strip};
    const dx=Math.abs(c)*(w+3)+Math.abs(s)*(d+3);
    const dz=Math.abs(c)*(d+3)+Math.abs(s)*(w+3);
    for(let i=cell(cx-dx);i<=cell(cx+dx);i++){
      for(let j=cell(cz-dz);j<=cell(cz+dz);j++)insert(cells,key(i,j),entry);
    }
  }
  for(const [i,house] of archetypes.entries()){
    let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
    for(const g of [house.wall,house.socle,house.roof,house.wood,house.cloth]){
      if(!g)continue;
      if(!g.boundingBox)g.computeBoundingBox();
      const {min,max}=g.boundingBox;
      x0=Math.min(x0,min.x);x1=Math.max(x1,max.x);
      z0=Math.min(z0,min.z);z1=Math.max(z1,max.z);
    }
    for(const p of placements[i]){
      const c=Math.cos(p.rotY),s=Math.sin(p.rotY);
      const u=(x0+x1)*p.scaleX/2,v=(z0+z1)*p.scaleZ/2;
      add(p.x+c*u+s*v,p.z-s*u+c*v,c,s,(x1-x0)*p.scaleX/2,(z1-z0)*p.scaleZ/2);
    }
  }
  for(const b of basementSpots)add(b.x,b.z,Math.cos(b.rotY),Math.sin(b.rotY),b.scaleX*.518,b.scaleZ*.518);
  for(const plots of [siteBases,hillsideBases,yardBases,curtainBases(),[homeBase()]])for(const p of plots)
    // The fences on the open strips were set between the trees, so no shrub or tree gives way to them, only turf.
    add(p.cx,p.cz,Math.cos(p.rotY),Math.sin(p.rotY),p.halfW,p.halfD,undefined,false,String(p.id).startsWith('open-ground'));
  // No tree roots inside a small sanctuary, apart from those planted there.
  for(const p of cityPlan().sites)if(!p.trees)add(p.x,p.z,Math.cos(p.yaw),Math.sin(p.yaw),p.w+.4,p.d+1.2);
  for(const p of placeFloors())add(p.x,p.z,Math.cos(p.yaw),Math.sin(p.yaw),p.w,p.d,undefined,true);
  // Leave one pace of clear space beyond each projecting staircase.
  for(const p of stairBases){
    const c=Math.cos(p.rotY),s=Math.sin(p.rotY);
    add(p.cx+.53*s,p.cz+.53*c,c,s,p.halfW,p.halfD+.53);
  }
  for(const p of campFootprints())add(p.cx,p.cz,Math.cos(p.rotY),Math.sin(p.rotY),p.halfW+.6,p.halfD+.6);
  // The spring's covered drain extends left of the upright spout.
  // Reserve the low coping too, including the sweep of each crown.
  const {outlet,rotY}=DIPYLON;
  const [sx,sz]=DIPYLON.point(outlet.x-.37,outlet.z+.48);
  add(sx,sz,Math.cos(rotY),Math.sin(rotY),.95,.53);
  // A transplanted tree beside the Dipylon apron must also clear the
  // projecting shafts, which extend two metres beyond the cart bed.
  for(const {id,idx,major} of HISTORIC_GATES){
    if(!major)continue;
    const [gx,gz]=THEMISTOCLEAN_WALL_RING[idx];
    const yard=gateYard(id,gx,gz),c=Math.cos(yard.rotY),s=Math.sin(yard.rotY);
    add(yard.x,yard.z,c,s,4.2,2.55);
    add(yard.x+3.08*s,yard.z+3.08*c,c,s,1.06,.45);
    for(const {x,z,rotY} of gateCarts(id,gx,gz)){
      const u=Math.cos(rotY),v=Math.sin(rotY);
      add(x,z,u,v,1.12,1.34);
      add(x+2.37*v,z+2.37*u,u,v,.55,1.04);
    }
  }
  // Hand-placed groups can predate a building or road revision. Apply
  // the final rectangles after seeding, including the Mint workshop.
  for(const {enu:[x,z],W,L,bearingDeg} of Object.values(MONUMENTS_406BCE)){
    if(!W||!L)continue;
    const a=bearingToRotY(bearingDeg);
    add(x,z,Math.cos(a),Math.sin(a),W*.5,L*.5);
  }
  // Short spans keep even the long diagonal highways local to the grid.
  // The width of the marble workers' street varies along the approach.
  for(const road of [...ANCIENT_ROADS,...promenadeReserves,...(fantasy?[]:[...districtStreets,...zApproaches,...industrialApproaches,...quarterApproaches,...hillApproaches])]){
    const pts=roadTrace(road);
    for(let i=1;i<pts.length;i++){
      const [x,z]=pts[i-1],[u,v]=pts[i],dx=u-x,dz=v-z;
      const length=Math.hypot(dx,dz),n=Math.ceil(length/18);
      for(let j=0;j<n;j++){
        const t=(j+.5)/n;
        add(x+t*dx,z+t*dz,dx/length,-dz/length,length/(2*n),road.width*.5,road);
      }
    }
  }
  // Low turf may grow on the verges kept free of trunks beside the procession.
  const verges=new Set(promenadeReserves);
  return (x,z,r,tree,turf)=>{
    if(!fantasy&&reservesZ(x,z,0,r,r))return false;
    if(reservedBy(x,z,'wild',.5*r)||indoors(x,z))return false;
    const plots=cells.get(key(cell(x),cell(z)));
    if(!plots)return true;
    for(const p of plots){
      if(p.strip&&!turf||tree&&(p.road?.shade||p.floor)||turf&&verges.has(p.road))continue;
      const dx=x-p.cx,dz=z-p.cz;
      if(Math.abs(dx*p.c-dz*p.s)>=p.w+r)continue;
      const d=p.road?roadWidthAt(p.road,x,z)*.5:p.d;
      if(Math.abs(dx*p.s+dz*p.c)<d+r)return false;
    }
    return true;
  };
}

// The guarded verge and the groves use the same solved layout. Keep
// the index only for the lifetime of that plan.
const openGround=new WeakMap();
export function plantingClearance(){
  const layout=solvedLayout();
  if(!openGround.has(layout))openGround.set(layout,vacantGround(layout));
  return openGround.get(layout);
}

// A crown that starts below the coping of a yard wall would grow through the
// plaster. Stand the tree back by its spread, or grow it smaller where there
// is no room; higher crowns may lean out over the lane.
const COPING=2.3;
let lanes;
// `trunks` holds every other tree, so that nobody is pushed against a neighbour.
export function clearYardWalls(spots,form,trunks=[]){
  const vacant=plantingClearance();
  if(!lanes){
    lanes=new Map();
    for(const b of yardWallBases(heightAt)){
      const w={x:b.cx,z:b.cz,c:Math.cos(b.rotY),s:Math.sin(b.rotY),l:b.halfW,d:b.halfD},r=b.halfW+4;
      for(let i=cell(b.cx-r);i<=cell(b.cx+r);i++)for(let j=cell(b.cz-r);j<=cell(b.cz+r);j++)insert(lanes,key(i,j),w);
    }
  }
  const spread=k=>Math.max(0,...form.masses.map(m=>(m[1]-m[4])*k<COPING?(Math.hypot(m[0],m[2])+m[3])*k:0));
  const gap=(x,z,w)=>{const dx=x-w.x,dz=z-w.z,u=Math.max(0,Math.abs(dx*w.c-dz*w.s)-w.l),v=dx*w.s+dz*w.c;return {v,free:Math.hypot(u,Math.max(0,Math.abs(v)-w.d))}};
  for(let i=spots.length-1;i>=0;i--){
    const t=spots[i];if(t.court)continue;
    const k=Math.max(t.sx,t.sz??t.sx),want=.9*spread(k),room=(x,z)=>Math.min(9,...(lanes.get(key(cell(x),cell(z)))??[]).map(w=>gap(x,z,w).free));
    if(!want||room(t.x,t.z)>=want)continue;
    let x=t.x,z=t.z;
    for(let n=0;n<4;n++)for(const w of lanes.get(key(cell(x),cell(z)))??[]){
      const {v,free}=gap(x,z,w);if(free>=want)continue;
      const push=(want-free+.02)*(v<0?-1:1);x+=w.s*push;z+=w.c*push;
    }
    const drop=t.y-heightAt(t.x,t.z);
    if(Math.hypot(x-t.x,z-t.z)<4&&room(x,z)>=want-.05&&vacant(x,z,.9,true)&&!trunks.some(l=>l.some(o=>o!==t&&Math.abs(o.x-x)<3.5&&Math.hypot(o.x-x,o.z-z)<3.5))){Object.assign(t,{x,z,y:heightAt(x,z)+drop});continue}
    const fit=Math.max(0,room(t.x,t.z))/want;
    if(fit<.5){spots.splice(i,1);continue}
    for(const a of ['sx','sy','sz'])if(t[a])t[a]*=fit;
  }
}

export function clearHouseRoots(batches,ground,excluded,reserve,saplings){
  const vacant=plantingClearance();
  const available=(x,z,r,tree=false)=>vacant(x,z,r,tree)&&!reserve?.(x,z,r,tree);
  const trunks=trunkIndex(),move=[];
  for(const batch of batches)for(const t of batch){
    const r=Math.max(.88,.76*Math.max(t.sx,t.sz??t.sx));
    if(available(t.x,t.z,r,true))trunks.keep(t);
    else move.push({t,r,batch});
  }
  function clearSite(x,z,r,gap,tree=false){
    if(!available(x,z,r,tree)||trunks.nearby(x,z,gap)||excluded(x,z)||
      overlapsStoa(x,z,1.65)||isCivicOrWaterExcluded(x,z,1.4)||slopeAt(x,z)>.16)return false;
    // The reserve used for parcel layout differs from the visible road.
    // Leave room for counters and awnings along the shop frontages.
    const {road,clearance}=queryNearestRoad(x,z);
    if(clearance<(streetStalls.has(road?.id)?7.5:2.8))return false;
    if(x<=-650&&z<=-685){
      const test=[{x,z}];
      clearSacredWayPlants(test);
      if(!test.length)return false;
    }
    return true;
  }
  for(const {t,r,batch} of move){
    // The broad plane on Mouseion Hill needs more clearance than the
    // trunk alone. The nearest gap clips the white court's roof. Reserve
    // the open bank if it can still take both levels of its crown.
    const bank=Math.hypot(t.x+419.140,t.z-343.680)<.02&&clearSite(-431.6,345,6,6,true);
    // Search outwards in a golden-angle spiral. Favour a wider gap
    // for the low boughs within four metres of the first acceptable site.
    let best=bank?{x:-431.6,z:345}:null;
    for(let i=1;!bank&&i<=650;i++){
      const angle=t.yaw+2.399963*i,d=.41+Math.sqrt(i)*1.08;
      if(best&&d>best.d+4)break;
      const x=t.x+Math.cos(angle)*d,z=t.z+Math.sin(angle)*d;
      if(!clearSite(x,z,r,3.4,true))continue;
      best??={x,z,d};
      if(available(x,z,Math.max(1.95,r*1.57),true)){best={x,z,d};break;}
    }
    if(!best){
      batch.splice(batch.indexOf(t),1);
      continue;
    }
    const {x,z}=best;
    const depth=Math.max(.26,Math.min(.54,heightAt(t.x,t.z)-t.y));
    Object.assign(t,{x,z,y:ground(x,z)-depth});
    trunks.keep(t);
  }

  // Fill gaps only once the mature transplants have settled. Include
  // the new trunks when clipping ground cover on the same parcels.
  if(saplings)spaceTrees([saplings],trunks);

  // Understorey and rock placement runs after the tree layout. Reuse
  // both spatial indices, leaving cliff ledges and clear gardens intact.
  const planted=trunkIndex();
  const clearGround=(spots,r,transplant=true)=>{
    for(let i=spots.length-1;i>=0;i--){
      const t=spots[i],gap=.58+r*.5;
      if(available(t.x,t.z,r)&&!trunks.nearby(t.x,t.z,gap)){
        if(transplant)planted.keep(t);
        continue;
      }
      let moved=false;
      if(transplant)for(let j=1;j<=220;j++){
        const a=t.yaw+j*2.399963,d=.68+.97*Math.sqrt(j);
        const x=t.x+Math.cos(a)*d,z=t.z+Math.sin(a)*d;
        if(!clearSite(x,z,r,gap)||planted.nearby(x,z,r+.16))continue;
        const depth=Math.max(.04,Math.min(.13,ground(t.x,t.z)-t.y));
        Object.assign(t,{x,z,y:ground(x,z)-depth});
        planted.keep(t);
        moved=true;
        break;
      }
      if(!moved)spots.splice(i,1);
    }
  };
  // Where another trunk may be set, its neighbours aside.
  clearGround.open=(x,z,r=.88)=>clearSite(x,z,r,0,true);
  return clearGround;
}
