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
import {zRooms} from './kerameikos-z.js';
import {hillRooms} from './hill-sites.js';
import {southFrames,terraceWorld} from '../world/south-terraces.js';
import {standingPlots,grandPoint,outline,forecourt} from './grand-plots.js';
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

// Temples, stoas, halls and other public buildings with a floor, by the plan
// that the model itself uses. Some give a depth D in place of a length L, and
// the hall of the Asklepieion stands apart from the surveyed point.
const roofless=new Set(['court_gateway','great_altar_athena','altar_twelve_gods','aiakeion','olympieion_unfinished','arrephorion','zeus_polieus','athena_promachos']);
export function publicHalls(){
  return Object.entries(MONUMENTS_406BCE).filter(([id,m])=>m.W&&(m.L??m.D)&&!roofless.has(id)).map(([,m])=>{
    const [x,z]=(m.westPorch??m).enu,a=bearingToRotY(m.bearingDeg),c=Math.cos(a),s=Math.sin(a),l=m.L??m.D;
    return corners([-m.W/2,-l/2,m.W/2,l/2]).map(([u,v])=>[x+u*c+v*s,z-u*s+v*c]);
  });
}
let rooms$;
function survey(){
  const roofs=[],open=[],bare=[];
  for(const p of [...quarterPlans,...forkPlots])for(const w of p.wings)
    roofs.push(corners(w.rect,.25).map(q=>quarterPoint(p,...q)));
  // Courts of the excavated houses are trodden bare.
  for(const p of quarterPlans)if(p.wings.length&&p.outline&&p.id!=='agora-strategeion')bare.push(p.outline.map(q=>quarterPoint(p,...q)));
  // Simon's work yard, trodden bare, and the filled tip of his terrace.
  const [shop]=forkPlots;
  for(const ring of [shop.outline,terraceTip])bare.push(ring.map(q=>quarterPoint(shop,...q)));
  for(const h of northHouses){
    roofs.push(corners(h.rect,.2).map(q=>housePoint(...q)));
    open.push(corners(h.court,-.25).map(q=>housePoint(...q)));
  }
  roofs.push(...zRooms,...hillRooms());
  for(const p of industrialPlans){
    roofs.push(p.outline.map(q=>industrialPoint(...q)));
    open.push(p.court.map(q=>industrialPoint(...q)));
  }
  // The larger houses: roofed but for the court, and bare all over.
  for(const p of standingPlots){
    roofs.push(outline(p,.3));open.push(corners(p.rooms.court.rect).map(q=>grandPoint(p,...q)));bare.push(outline(p,.3),forecourt(p));
  }
  // The floor of the Tholos and its kitchen, and the bed of the Great Drain.
  const {enu:[tx,tz],bearingDeg}=MONUMENTS_406BCE.tholos,a=bearingToRotY(bearingDeg),c=Math.cos(a),s=Math.sin(a);
  const {enu:[hx,hz],bearingDeg:hb,W,L}=MONUMENTS_406BCE.new_bouleuterion,e=bearingToRotY(hb);
  roofs.push(corners([-W/2,-L/2,W/2,L/2]).map(([x,z])=>[hx+x*Math.cos(e)+z*Math.sin(e),hz-x*Math.sin(e)+z*Math.cos(e)]));
  const local=([x,z])=>[tx+x*c+z*s,tz-x*s+z*c],{x:[k0,k1],z:[m0,m1]}=kitchen;
  roofs.push(Array.from({length:32},(_,i)=>local([9.3*Math.sin(i*Math.PI/16),9.3*Math.cos(i*Math.PI/16)])));
  // South Stoa I, the Southeast Fountain House and the Mint.
  for(const f of Object.values(southFrames))roofs.push(corners([-f.w,-f.d,f.w,f.d],.3).map(q=>terraceWorld(f,...q)));
  roofs.push(...publicHalls());
  roofs.push(corners([k0,m0,k1,m1],.1).map(local),...drainHoles(),...klepsydraGround(),...klepsydraHoles());
  return rooms$=[roofs,open,bare].map(list=>list.map(ring=>{
    const x=ring.map(q=>q[0]),z=ring.map(q=>q[1]);
    return {ring,box:[Math.min(...x),Math.min(...z),Math.max(...x),Math.max(...z)]};
  }));
}
// Asked for every tuft and straw, so it makes nothing.
function some(list,x,z){
  for(let i=0;i<list.length;i++){const {ring,box}=list[i];if(x>=box[0]&&x<=box[2]&&z>=box[1]&&z<=box[3]&&inside(x,z,ring))return true}
  return false;
}
// Ground without grass: rooms and trodden courts.
export function underRoof(x,z){
  const r=rooms$??survey();
  return some(r[2],x,z)||some(r[0],x,z)&&!some(r[1],x,z);
}
// Rooms alone, where no rain streaks a wall.
export function indoors(x,z){
  const r=rooms$??survey();
  return some(r[0],x,z)&&!some(r[1],x,z);
}
/** Outlines of all roofed floors, courts not taken out. */
export const rooms=()=>(rooms$??survey())[0].map(r=>r.ring);
