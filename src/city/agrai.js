// The position and timber crossing are interpretive. Derive the axis and
// span from the same Ilissos centreline as the water and gravel margins.
import {ANCIENT_STREAMS,ANCIENT_ROADS} from './athens_master_plan.js';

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

// Locate the two carriageways at their actual intersections with the
// river. The frame is parallel to the banks. Skew accounts for the
// oblique street, including the full width of both cart lanes.
function roadCrossing(road,ramps,stream=ANCIENT_STREAMS.ilissos,start=1){
  const pts=stream.pts;
  const route=ANCIENT_ROADS.find(r=>r.id===road);
  for(let i=1;i<pts.length;i++)for(let j=start;j<route.pts.length;j++){
    const [a,b]=pts[i-1],[d,e]=pts[i];
    const [u,v]=route.pts[j-1],[r,t]=route.pts[j];
    const dx=d-a,dz=e-b,fx=r-u,fz=t-v,det=dx*fz-dz*fx;
    if(Math.abs(det)<1e-8)continue;
    const river=((u-a)*fz-(v-b)*fx)/det;
    const street=((u-a)*dz-(v-b)*dx)/det;
    if(river<0||river>1||street<0||street>1)continue;
    const x=a+dx*river,z=b+dz*river;
    const yaw=-Math.atan(dz/dx),c=Math.cos(yaw),s=Math.sin(yaw);
    const skew=(fx*c-fz*s)/(fx*s+fz*c);
    const point=(u,v)=>[x+c*u+s*v,z-s*u+c*v];
    const half=(route.width*.5+.32)*Math.hypot(1,skew);
    return {road,x,z,yaw,point,skew,half,ramps,bank:stream===ANCIENT_STREAMS.ilissos?bank:undefined};
  }
  throw new Error(road+' misses the river');
}
export const ilissosCrossings=[
  roadCrossing('phaleron_road',[7,9]),
  roadCrossing('olympieion_road',[9,7]),
];

// The western span is already authored on the first street segment.
export const eastRingCrossing=roadCrossing('north_ring_street',[4.5,4.5],ANCIENT_STREAMS.eridanos,2);

// An interpretive timber crossing on the open reach of the Eridanos, separate
// from the Panathenaic road, with room to step down beside the road's kerb.
export function timberFootbridge(height){
  const river=ANCIENT_STREAMS.eridanos,x=-432.9;
  const i=river.pts.findIndex(([u])=>u<x);
  const [ax,az]=river.pts[i-1],[cx,cz]=river.pts[i];
  const z=az+(cz-az)*(x-ax)/(cx-ax),yaw=-Math.atan2(az-cz,ax-cx),c=Math.cos(yaw),s=Math.sin(yaw);
  const point=(u,v)=>[x+u*c+v*s,z-u*s+v*c],bank=river.width/2+.42;
  return {x,z,yaw,point,ground:(u,v)=>height(...point(u,v)),bank,end:bank+.48,half:1.32,tread:.34};
}
