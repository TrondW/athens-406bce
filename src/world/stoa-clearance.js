// Keep the final tree layout, collision cylinders and canopy occlusion
// in agreement even for hand-placed roots. Use the actual oriented plans
// instead of excluding the surrounding walks and shaded courtyards.
import {MONUMENTS_406BCE as sites} from '../data/monuments_406bce.js';
import {agoraStoa,royalPorch} from '../arch/agora-stoa.js';
import {bearingToRotY} from '../geo/enu.js';

const halls=[sites.south_stoa_i,sites.stoa_poikile,sites.royal_stoa,sites.stoa_zeus]
  .map(site=>{
    const {enu:[x,z],W,D,stoaPlan,bearingDeg}=site;
    const yaw=bearingToRotY(bearingDeg);
    const bounds=[[-W/2,W/2,-D/2,D/2]];
    if(stoaPlan==='zeus'){
      const {width,depth}=agoraStoa(site).wing;
      bounds.push([-W/2,-W/2+width,D/2,D/2+depth],[W/2-width,W/2,D/2,D/2+depth]);
    }
    if(stoaPlan==='royal'){
      const [[low,end],,[high]]=royalPorch.columns;
      bounds.push([low-.32,high+.32,D/2,end+.36]);
    }
    return {x,z,c:Math.cos(yaw),s:Math.sin(yaw),bounds};
  });

/** The halls as plain boxes, eaves included, for the crowns round them (tree-room.js). */
export const stoaBoxes=(eave=.45)=>halls.flatMap(({x,z,c,s,bounds})=>bounds.map(([x0,x1,z0,z1])=>{
  const u=(x0+x1)/2,v=(z0+z1)/2;
  return {x,z,cx:x+c*u+s*v,cz:z-s*u+c*v,halfW:(x1-x0)/2+eave,halfD:(z1-z0)/2+eave,rotY:Math.atan2(s,c)};
}));

export function overlapsStoa(x,z,pad){
  for(const hall of halls){
    const dx=x-hall.x,dz=z-hall.z;
    if(Math.abs(dx)>50||Math.abs(dz)>50)continue;
    const u=hall.c*dx-hall.s*dz,v=hall.s*dx+hall.c*dz;
    if(hall.bounds.some(([x0,x1,z0,z1])=>u>x0-pad&&u<x1+pad&&v>z0-pad&&v<z1+pad))return true;
  }
  return false;
}

export function clearStoaRoots(batches){
  // Do this after tree generation and inter-tree spacing. Removing a
  // misplaced tree must not advance the RNG or reseat its neighbours.
  for(const trees of batches)for(let i=trees.length-1;i>=0;i--){
    const {x,z,sx=1,sz=1}=trees[i];
    const pad=.52+Math.max(sx,sz)*.59;
    if(overlapsStoa(x,z,pad))trees.splice(i,1);
  }
}
