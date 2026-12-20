import {routedCenters,directCenters,directPoints,residentialPaths} from '../city/residential-paths.js';
import {gardenReach} from './garden-season.js';
import {reservesZ} from '../city/kerameikos-z.js';
import {reservesQuarters} from '../city/agora-quarters.js';
import {reservesIndustrial} from '../city/industrial-houses.js';
import {reservesHills} from '../city/hill-sites.js';
import {maxTrunkRadius} from './house-clearance.js';

// 42 cm walker plus 22 cm for the household hydria including its handles.
// This is a conservative plan test, not a simulation of a carrying posture.
export const carryRadius=.64;
const key=(x,z)=>Math.round(x*1000)+','+Math.round(z*1000);

// Separating axes for a segment and an oriented plot. Expand both local
// dimensions, including the whole square at each corner. Contact counts.
export function crossesGardenPlot([x,z],[u,v],box,pad=carryRadius){
  const {cx,cz,halfW,halfD,rotY}=box;
  const dx=(u-x)*.5,dz=(v-z)*.5,a=x+dx-cx,b=z+dz-cz;
  const w=halfW+pad,d=halfD+pad;
  if(Math.abs(a)>w+d+Math.abs(dx)||Math.abs(b)>w+d+Math.abs(dz))return false;
  const c=Math.cos(rotY),s=Math.sin(rotY);
  const m=dx*c-dz*s,n=dx*s+dz*c;
  return Math.abs(a*c-b*s)<=w+Math.abs(m)&&Math.abs(a*s+b*c)<=d+Math.abs(n)&&
    Math.abs(a*dz-b*dx)<=w*Math.abs(n)+d*Math.abs(m);
}

export function gardenCarry(layout,stands){
  // Select only the single registered starting point for a source. A
  // shaft without an approach cannot stand in for a public landing.
  const starts=new Map();
  for(const p of layout.placements[11])starts.set(key(p.x,p.z),undefined);
  function link(center,point){
    const k=key(...center);
    if(starts.has(k))starts.set(k,starts.get(k)===undefined?point:null);
  }
  routedCenters.forEach((p,i)=>link(p,residentialPaths[i].pts[0]));
  directCenters.forEach((p,i)=>link(p,directPoints[i]));
  // A collider may cover only the rear wing. Reserve the nominal plot as
  // well, so neither a private courtyard nor a fountain's own forecourt
  // can become a shortcut. Include the fitted houses and outlying yards.
  const courts=layout.lots.map(({house:p,spec})=>({
    cx:p.x,cz:p.z,rotY:p.rotY,halfW:p.scaleX*spec.W/2,halfD:p.scaleZ*spec.L/2,
  }));
  const plinths=layout.basementSpots.map(p=>({
    cx:p.x,cz:p.z,rotY:p.rotY,halfW:p.scaleX*.518,halfD:p.scaleZ*.518,
  }));
  const groups=[['house',layout.houseColliders],['court',courts],
    ['yard',layout.yardBases],['site',layout.siteBases],['hillside',layout.hillsideBases],
    ['plinth',plinths],['stair',layout.stairBases]];
  return (source,x,z,reach=gardenReach)=>{
    const from=starts.get(key(source.x,source.z));
    if(!from)return {reason:'landing'};
    const to=[x,z],dx=x-from[0],dz=z-from[1],d2=dx*dx+dz*dz;
    const length=Math.hypot(source.x-from[0],source.z-from[1])+Math.sqrt(d2);
    for(const [reason,boxes] of groups)for(const box of boxes){
      if(!crossesGardenPlot(from,to,box))continue;
      // A registered landing can touch its own last step. Only allow
      // leaving that tread outwards, never cutting back up its flight.
      if(reason==='stair'&&box.rotY===source.rotY&&crossesGardenPlot(from,from,box)){
        const s=Math.sin(box.rotY),c=Math.cos(box.rotY);
        if((from[0]-box.cx)*s+(from[1]-box.cz)*c>=box.halfD&&dx*s+dz*c>=0)continue;
      }
      return {reason,from,length};
    }
    if(length>reach)return {reason:'reach',from,length};
    // Fitted sites can have separate wings around an unwalled court.
    // Probe their parcel reservations as well as their individual solids.
    const steps=Math.max(1,Math.ceil(Math.sqrt(d2)/6)),yaw=Math.atan2(dx,dz);
    const halfD=Math.sqrt(d2)/(2*steps)+carryRadius;
    for(let i=0;i<steps;i++){
      const t=(i+.5)/steps,m=from[0]+dx*t,n=from[1]+dz*t;
      for(const reserved of [reservesZ,reservesQuarters,reservesIndustrial,reservesHills]){
        if(reserved(m,n,yaw,carryRadius,halfD))return {reason:'enclosure',from,length};
      }
    }
    for(const stand of stands)for(const p of stand){
      const a=p.x-from[0],b=p.z-from[1];
      const t=Math.min(1,Math.max(0,(a*dx+b*dz)/(d2||1)));
      // The same upper bound as the access reserve, independent of
      // species, and identical for the archived and live stands.
      if((a-t*dx)**2+(b-t*dz)**2<=(carryRadius+maxTrunkRadius)**2)return {reason:'tree',from,length};
    }
    return {reason:'clear',from,length};
  };
}
