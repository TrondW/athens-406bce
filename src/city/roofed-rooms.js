// Ground that lies under a roof in the excavated houses, where no grass or
// weeds should be laid. Courts, yards and passages are not included.
import {MONUMENTS_406BCE} from '../data/monuments_406bce.js';
import {bearingToRotY} from '../geo/enu.js';
import {kitchen} from '../arch/prytaneis-hall.js';
import {drainHoles} from '../world/agora-drain.js';
import {klepsydraGround,klepsydraHoles} from '../arch/klepsydra-plan.js';
import {quarterPlans,quarterPoint,forkPlots} from './agora-layout.js';
import {terraceTip} from './agora-simon.js';
import {northHouses,housePoint} from './areopagus-block.js';
import {industrialPlans,industrialPoint} from './industrial-houses.js';

function inside(x,z,ring){
  let odd=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [a,b]=ring[i],[c,d]=ring[j];
    if((b>z)!==(d>z)&&x<a+(z-b)*(c-a)/(d-b))odd=!odd;
  }
  return odd;
}
const corners=([l,t,r,b],pad=0)=>[[l-pad,t-pad],[r+pad,t-pad],[r+pad,b+pad],[l-pad,b+pad]];

let rooms;
function survey(){
  const roofs=[],open=[];
  for(const p of [...quarterPlans,...forkPlots])for(const w of p.wings)
    roofs.push(corners(w.rect,.25).map(q=>quarterPoint(p,...q)));
  // Simon's work yard, trodden bare, and the filled tip of his terrace.
  const [shop]=forkPlots;
  for(const ring of [shop.outline,terraceTip])roofs.push(ring.map(q=>quarterPoint(shop,...q)));
  for(const h of northHouses){
    roofs.push(corners(h.rect,.2).map(q=>housePoint(...q)));
    open.push(corners(h.court,-.25).map(q=>housePoint(...q)));
  }
  for(const p of industrialPlans){
    roofs.push(p.outline.map(q=>industrialPoint(...q)));
    open.push(p.court.map(q=>industrialPoint(...q)));
  }
  // The floor of the Tholos and its kitchen, and the bed of the Great Drain.
  const {enu:[tx,tz],bearingDeg}=MONUMENTS_406BCE.tholos,a=bearingToRotY(bearingDeg),c=Math.cos(a),s=Math.sin(a);
  const {enu:[hx,hz],bearingDeg:hb,W,L}=MONUMENTS_406BCE.new_bouleuterion,e=bearingToRotY(hb);
  roofs.push(corners([-W/2,-L/2,W/2,L/2]).map(([x,z])=>[hx+x*Math.cos(e)+z*Math.sin(e),hz-x*Math.sin(e)+z*Math.cos(e)]));
  const local=([x,z])=>[tx+x*c+z*s,tz-x*s+z*c],{x:[k0,k1],z:[m0,m1]}=kitchen;
  roofs.push(Array.from({length:32},(_,i)=>local([9.3*Math.sin(i*Math.PI/16),9.3*Math.cos(i*Math.PI/16)])));
  roofs.push(corners([k0,m0,k1,m1],.1).map(local),...drainHoles(),...klepsydraGround(),...klepsydraHoles());
  return rooms=[roofs,open].map(list=>list.map(ring=>{
    const x=ring.map(q=>q[0]),z=ring.map(q=>q[1]);
    return {ring,box:[Math.min(...x),Math.min(...z),Math.max(...x),Math.max(...z)]};
  }));
}
export function underRoof(x,z){
  const [roofs,open]=rooms??survey();
  const hit=({ring,box:[l,t,r,b]})=>x>=l&&x<=r&&z>=t&&z<=b&&inside(x,z,ring);
  return roofs.some(hit)&&!open.some(hit);
}
