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
// A paved street that runs on across the open channel is not a pair of dead ends:
// it is carried over in its full width, on the same low span as the ring street.
const LONG=7,SHORT=4.5,LANDING=ANCIENT_STREAMS.eridanos.width/2+.9;
let spans=null;
export function streetSpans(){
  if(spans)return spans;
  spans=[];const {streets}=cityPlan(),river=openChannel([ANCIENT_STREAMS.eridanos.pts]);
  for(const s of streets){
    const [[a,b],[c,d]]=s.pts,L=Math.hypot(c-a,d-b),tx=(c-a)/L,tz=(d-b)/L;
    for(const run of river)for(let i=1;i<run.length;i++){
      const [e,f]=run[i-1],[g,h]=run[i],D=(c-a)*(h-f)-(d-b)*(g-e);if(!D)continue;
      const t=((e-a)*(h-f)-(f-b)*(g-e))/D,w=((e-a)*(d-b)-(f-b)*(c-a))/D;
      if(t<0||t>1||w<0||w>1)continue;
      const x=a+t*(c-a),z=b+t*(d-b),yaw=-Math.atan((h-f)/(g-e)),cos=Math.cos(yaw),sin=Math.sin(yaw),across=tx*sin+tz*cos,skew=(tx*cos-tz*sin)/across;
      // A road beside the water that only grazes it is no crossing.
      if(Math.abs(skew)>1.2||[RING_CROSSING,eastRingCrossing].some(o=>Math.hypot(o.x-x,o.z-z)<16))continue;
      const stretch=Math.hypot(1,skew),ends=streets.filter(o=>o!==s).flatMap(o=>[o.pts[0],o.pts.at(-1)].map(p=>({p,half:o.width/2})));
      // Each ramp is as long as it can be before the next street opens or this one ends.
      const ramps=[-1,1].map(side=>{
        const dir=side*Math.sign(across);let room=(dir>0?(1-t)*L:t*L)/stretch-LANDING-.5;
        for(const {p,half} of ends){const u=((p[0]-x)*tx+(p[1]-z)*tz)*dir,v=Math.abs((p[1]-z)*tx-(p[0]-x)*tz);if(u>0&&v<s.width/2+2.5)room=Math.min(room,(u-half)/stretch-LANDING)}
        return Math.min(LONG,room);
      });
      // Without room for the ramps it stays a footbridge.
      if(Math.min(...ramps)<SHORT)continue;
      spans.push({street:s.id,x,z,yaw,skew,ramps,half:s.width/2*stretch,at:t*L,dir:Math.sign(across),stretch,
        point:(u,v)=>[x+cos*u+sin*v,z-sin*u+cos*v]});
    }
  }
  return spans;
}
/** Metres along street `id` that lie on a bridge or its ramps. */
export const spanned=id=>streetSpans().filter(o=>o.street===id).map(o=>{
  const reach=[0,1].map(k=>(LANDING+o.ramps[k])*o.stretch-.35);
  return o.dir>0?[o.at-reach[0],o.at+reach[1]]:[o.at-reach[1],o.at+reach[0]];
});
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
