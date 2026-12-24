import {residentialPaths} from './residential-paths.js';
import {cityPlan,oldPlan} from './city-plan.js';
import {THEMISTOCLEAN_WALL_RING,HISTORIC_GATES,distToPolylineWithTangent} from './athens_master_plan.js';
import {moved,stands} from './standing-houses.js';
import {eastBankWalk} from './east-bank-walk.js';

// A trail lasts as long as the house it leads to.
// A trail is gone too where a new house, a yard wall or the moved city wall
// closes it.
let solid;
const gates=HISTORIC_GATES.map(g=>THEMISTOCLEAN_WALL_RING[g.idx]);
function crossesWall([x,z],[u,v]){
  // The whole stretch is out of reach of the wall. Nearly all of them are.
  if(distToPolylineWithTangent((x+u)/2,(z+v)/2,THEMISTOCLEAN_WALL_RING,true).dist>Math.hypot(u-x,v-z)/2+4.001)return false;
  const n=Math.ceil(Math.hypot(u-x,v-z)/1.5)||1;
  for(let k=0;k<=n;k++){
    const a=x+(u-x)*k/n,b=z+(v-z)*k/n;
    if(gates.some(([p,q])=>Math.hypot(p-a,q-b)<9))continue;
    if(distToPolylineWithTangent(a,b,THEMISTOCLEAN_WALL_RING,true).dist<4)return true;
  }
  return false;
}
const known=new WeakMap();
function closed(path){
  if(!known.has(path))known.set(path,blocked(path));
  return known.get(path);
}
function blocked({pts}){
  if(oldPlan)return false;
  solid??=[...cityPlan().lots,...cityPlan().blocks.flatMap(b=>(b.walls??[]).map(([[a,c],[u,v]])=>
    ({x:(a+u)/2,z:(c+v)/2,yaw:Math.atan2(c-v,u-a),w:Math.hypot(u-a,v-c)/2+.15,d:.25})))]
    .map(s=>({...s,c:Math.cos(s.yaw),e:Math.sin(s.yaw),r:Math.hypot(s.w,s.d)+.41}));
  if(pts.some(([x,z],i)=>i&&crossesWall(pts[i-1],[x,z])))return true;
  let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
  for(const [x,z] of pts){x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z)}
  const near=solid.filter(b=>b.x>x0-b.w-b.d-40&&b.x<x1+b.w+b.d+40&&b.z>z0-b.w-b.d-40&&b.z<z1+b.w+b.d+40&&pts.some(([x,z])=>Math.hypot(b.x-x,b.z-z)<b.w+b.d+40));
  for(let i=1;i<pts.length;i++){
    const [x,z]=pts[i-1],[u,v]=pts[i],L=Math.hypot(u-x,v-z),n=Math.ceil(L/.2)||1;
    // Only what stands within reach of this stretch.
    const by=near.filter(s=>{const t=L?Math.min(1,Math.max(0,((s.x-x)*(u-x)+(s.z-z)*(v-z))/(L*L))):0;return Math.hypot(s.x-x-t*(u-x),s.z-z-t*(v-z))<s.r});
    if(!by.length)continue;
    for(let k=0;k<=n;k++){
      const a=x+(u-x)*k/n,b=z+(v-z)*k/n;
      if(by.some(s=>{const p=a-s.x,q=b-s.z,{c,e}=s;
        return Math.hypot(Math.max(0,Math.abs(p*c-q*e)-s.w),Math.max(0,Math.abs(p*e+q*c)-s.d))<.4}))return true;
    }
  }
  return false;
}
export const stillWalked=p=>stands(p.door)&&(oldPlan||!moved.has(p.door))&&!closed(p);

// Keep the solver's open strip as well as the lower approach actually
// used on foot. Only placement uses this union. It is not a second road.
let reserves;
export function residentialReserves(){
  if(reserves)return reserves.slice();
  const extra=[];
  for(const [i,path] of eastBankWalk(residentialPaths).entries()){
    const raw=residentialPaths[i];
    if(path===raw)continue;
    // Include the last shared vertex so the first turn has no gap.
    const first=path.pts.findIndex((p,j)=>p!==raw.pts[j]);
    if(first>=0)extra.push({width:path.width,pts:path.pts.slice(Math.max(0,first-1))});
  }
  reserves=residentialPaths.concat(extra).filter(stillWalked);
  return reserves.slice();
}
