// The planned streets of the northern quarters come down to the Eridanos and go
// on behind it. Nothing is known of small bridges here, but the walled bed must
// have been crossed on foot; each street gets the plain timber span that stands
// near the Panathenaic Way (agrai.js). Carts take the roads.
import {ANCIENT_STREAMS,RING_CROSSING} from './athens_master_plan.js';
import {eastRingCrossing,timberFootbridge} from './agrai.js';
import {anchors,cityPlan,contains,corners} from './city-plan.js';
import {openChannel} from '../world/eridanos-bed.js';

const nearest=(run,[x,z])=>{
  let best={d:Infinity};
  for(let j=1;j<run.length;j++){
    const [a,b]=run[j-1],[c,d]=run[j],l=(c-a)**2+(d-b)**2,t=Math.max(0,Math.min(1,((x-a)*(c-a)+(z-b)*(d-b))/l));
    const p=[a+t*(c-a),b+t*(d-b)],D=Math.hypot(p[0]-x,p[1]-z);if(D<best.d)best={d:D,x:p[0],z:p[1]};
  }
  return best;
};
/** Every place where planned streets come down to the open channel on both banks, with its bridge. */
export function streetFootbridges(height){
  const plan=cityPlan(),runs=openChannel([ANCIENT_STREAMS.eridanos.pts]),out=[];
  const apart=(p,q,d)=>Math.hypot(p.x-q.x,p.z-q.z)>d;
  for(const s of plan.streets)for(const end of [s.pts[0],s.pts.at(-1)])for(const run of runs){
    const at=nearest(run,end);if(at.d>5)continue;
    const bridge=timberFootbridge(height,at.x);
    if(![RING_CROSSING,eastRingCrossing,timberFootbridge(height),...out].every(o=>apart(o,bridge,16)))continue;
    // A street must go on behind the water, and both flights need room beside the houses.
    const foot=bridge.end+9*bridge.tread,inside=(l,u,v)=>contains(corners(l),bridge.point(u,v));
    if(![-1,1].every(k=>anchors.some(l=>l.street&&inside(l,0,k*(foot+3)))))continue;
    if([-1,1].some(k=>[-1,0,1].some(u=>[bridge.end,foot,foot+3,foot+6].some(v=>[...plan.lots,...anchors.filter(l=>!l.street)].some(l=>inside(l,u*bridge.half,k*v))))))continue;
    out.push({...bridge,street:s.id});
  }
  return out;
}
