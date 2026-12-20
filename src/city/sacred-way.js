// The roadside shop is conjectural. Place the stall, its pegs and the
// adjacent drying rack between the travelled way and the grave plots.
import {ANCIENT_ROADS} from './athens_master_plan.js';
import {touchesBurialPlot} from './kerameikos-plots.js';

const road=ANCIENT_ROADS.find(r=>r.id==='sacred_way');
const [[a,b],[c,d]]=road.pts.slice(2);
const len=Math.hypot(c-a,d-b),dx=(c-a)/len,dz=(d-b)/len;
const bearing=Math.atan2(dz,-dx);
const place=(distance,setback)=>[a+dx*distance-dz*setback,b+dz*distance+dx*setback];
function stock(distance,setback,turn=0){
  const [x,z]=place(distance,setback);
  return {x,z,ry:bearing+turn};
}
const [x,z]=place(14,7.2);
export const sacredPottery={
  stall:{x,z,rotY:bearing,type:0},
  sacks:stock(18.55,5.56,.18),
  painted:stock(20.65,6.79,.14),
  rack:stock(29.18,6.36),
  store:place(27.06,7.55),
  vase:place(21.72,7.92),
  jars:[[22.5,7.85],[23.32,7.78],[24.09,7.92],[24.91,7.73],
    [22.67,7.12],[23.42,7.02],[24.25,7.15],[25.04,7],[25.76,7.21],[26.29,7.98]]
    .map(([u,v])=>place(u,v)),
};

// Apply after seeding. Preserve the cypress avenues and flower patches
// between tombs, keeping their roots outside the plinths on both roads.
export function clearSacredWayPlants(spots){
  for(let i=spots.length-1;i>=0;i--){
    const {x,z}=spots[i];
    if(x>-650||z>-685)continue;
    const u=(x-a)*dx+(z-b)*dz,v=(z-b)*dx-(x-a)*dz;
    const shop=u>=10.4&&u<=30.9&&v>=4.85&&v<=9.75;
    if(shop||touchesBurialPlot(x,z,.72))spots.splice(i,1);
  }
}
