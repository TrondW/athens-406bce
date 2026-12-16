// The position and timber crossing are interpretive. Derive the axis and
// span from the same Ilissos centreline as the water and gravel margins.
import {ANCIENT_STREAMS} from './athens_master_plan.js';

const {pts,width}=ANCIENT_STREAMS.ilissos;
const [[a,b],[d,e]]=pts.slice(2,4);
const x=645,z=b+(e-b)*(x-a)/(d-a),rotY=Math.atan((e-b)/(a-d));
const c=Math.cos(rotY),s=Math.sin(rotY);
const point=(u,v)=>[x+c*u+s*v,z-s*u+c*v];
const half=1.35,bank=width/2,span=bank+1.15,rise=.178,tread=.37;

// Leave both stone seats and the returns at the ends of the stair clear.
export function agraiAbutment(px,pz,radius){
  const u=(px-x)*c-(pz-z)*s,v=(px-x)*s+(pz-z)*c;
  return Math.abs(u)<half+.4+radius && Math.abs(v)<span+5+radius;
}

export function agraiCrossing(height){
  const ground=(u,v)=>height(...point(u,v));
  let y=ground(0,0)+.69;
  for(const side of [-1,1])for(const u of [-half,0,half])
    y=Math.max(y,ground(u,side*bank)+.69);
  const steps=[];
  for(const side of [-1,1]){
    for(let i=0;i<32;i++){
      const v=side*(span+(i+.5)*tread),top=-i*rise;
      const footing=Math.min(ground(-half,v),ground(0,v),ground(half,v))-y;
      if(top<footing-.078)break;
      steps.push({v,top,footing});
    }
  }
  return {x,y,z,rotY,point,ground,half,bank,span,rise,tread,steps};
}
