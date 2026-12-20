// Optional walking trial on the opposite side of the road from the ox
// cart. This is steering, not another street or an ancient traffic rule.
// The atlas measures the original axis and retains the exact landings.
import {ANCIENT_ROADS,roadTrace} from '../src/city/athens_master_plan.js';
import {CART_ROUTES} from '../src/city/cart-routes.js';
import {ovenSites} from '../src/city/street-supplies.js';
function roadSections(id,margin,limit=Infinity){
  const road=ANCIENT_ROADS.find(r=>r.id===id);
  const lane=CART_ROUTES.find(r=>r.roadId===id).lane;
  const offset=Math.sign(lane)*Math.min(margin,road.width/2-.65);
  const trace=roadTrace(road);
  return trace.slice(1).slice(0,limit).map(([u,v],i)=>{
    const [x,z]=trace[i],d=Math.hypot(u-x,v-z);
    const tx=(u-x)/d,tz=(v-z)/d;
    return {id,tx,tz,offset,width:road.width,contains:([a,b])=>{
      const dx=a-x,dz=b-z,s=tx*dx+tz*dz;
      return s>=-1e-5&&s<=d+1e-5&&Math.abs(tx*dz-tz*dx)<1e-5;
    }};
  });
}
// At the Kerameikos end of the broad avenue a cart turns back across
// its wheel tracks. Give the shafts room to turn on that first straight.
const sections=[...roadSections('peripatos',1.12),...roadSections('panathenaic_way',2.35,1)];
// Walk a quarter metre farther out on the lane's southern shoulder by
// the projecting oven corner. Keep the unshifted line as a control.
const oven=ovenSites.find(o=>o.x< -650);
export function pedestrianLine(points){
  const legs=points.slice(1).map((p,i)=>sections.find(s=>s.contains(p)&&s.contains(points[i])));
  return points.map((p,i)=>{
    if(!i||i===points.length-1)return p;
    const distance=oven?Math.hypot(p[0]-oven.x,p[1]-oven.z):Infinity;
    if(distance<3&&p[1]>oven.z+1)return [p[0],p[1]+.25*Math.min(1,3-distance)];
    const left=legs[i-1]??legs[i],right=legs[i]??left;
    if(!left||left.id!==right.id)return p;
    const {tx,tz,offset,width}=left;
    // The east approach to this junction passes the herm at (-72,168).
    // A 1 m wide carrier clips its base at the usual roadside offset.
    // Ease inward for the final approach, still off the ox-cart axis.
    const atHerm=p[0]===-75&&p[1]===165&&(
      (legs[i-1]?.id==='peripatos'&&points[i-1][0]>p[0])||
      (legs[i]?.id==='peripatos'&&points[i+1][0]>p[0]));
    const margin=atHerm?Math.sign(offset)*Math.min(.90,Math.abs(offset)):offset;
    const k=margin/(1+tx*right.tx+tz*right.tz);
    const x=k*(tz+right.tz),z=-k*(tx+right.tx);
    return Math.hypot(x,z)<=width/2-.42?[p[0]+x,p[1]+z]:p;
  });
}
