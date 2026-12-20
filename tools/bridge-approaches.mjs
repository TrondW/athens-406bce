// Steering corrections inside two inferred walking corridors. These points
// are for the service graph only. Do not modify the historical street trace,
// household landings or the drawing of the river.
import {ANCIENT_STREAMS,RING_CROSSING} from '../src/city/athens_master_plan.js';

export {eastBankWalk} from '../src/city/east-bank-walk.js';

const {width,pts}=ANCIENT_STREAMS.eridanos;
const end=width/2+.9;
// Same open-reach timber crossing as buildStreamBridges. A pedestrian
// following the bank should go round the bottom tread, not over its side.
const bx=-432.9;
const i=pts.findIndex(([x])=>x<bx);
const [x0,z0]=pts[i-1],[x1,z1]=pts[i];
const slope=(z1-z0)/(x1-x0);
const stair={x:bx,z:z0+(bx-x0)*slope,yaw:-Math.atan(slope),skew:0,half:1.34};
export const bankApproaches=[
  {...RING_CROSSING,toe:end+RING_CROSSING.ramps[0],clearance:1.20},
  {...stair,toe:end+7*.34,clearance:.8}
];
export function atBank({x,z,yaw,skew},[a,b]){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const v=s*(a-x)+c*(b-z);
  return [c*(a-x)-s*(b-z)-skew*v,v];
}

function bypass(p,q,site){
  const {x,z,yaw,half,toe,skew,clearance}=site;
  if(x<Math.min(p[0],q[0])-12||x>Math.max(p[0],q[0])+12||
     z<Math.min(p[1],q[1])-12||z>Math.max(p[1],q[1])+12)return [];
  const [a,b]=atBank(site,p),[u,v]=atBank(site,q);
  const w=half+clearance;
  if(!((a<=-w&&u>=w)||(a>=w&&u<=-w)))return [];
  const along=t=>b+(v-b)*(t-a)/(u-a);
  // Only a transverse movement on the upstream side of the two flights.
  // Do not divert the through route along the deck or a parallel lane.
  if(Math.abs(along(0)+toe)>2.2||along(0)<-toe-.6)return [];
  const c=Math.cos(yaw),s=Math.sin(yaw),across=-toe-.86;
  const turn=(t,d)=>{
    const local=t+skew*d;
    return [x+c*local+s*d,z-s*local+c*d];
  };
  // Rejoin the untouched street line within five metres so that door
  // projections farther up the block keep their original street edge.
  const start=Math.sign(a)*w,finish=Math.sign(u)*w,reach=w+5;
  const result=[turn(start,across),turn(finish,across)];
  if(Math.abs(a)>reach)result.unshift(turn(Math.sign(a)*reach,along(Math.sign(a)*reach)));
  if(Math.abs(u)>reach)result.push(turn(Math.sign(u)*reach,along(Math.sign(u)*reach)));
  return result;
}

export function approachPath(path){
  const {pts}=path;
  let result;
  for(let j=1;j<pts.length;j++){
    const p=pts[j-1],q=pts[j];
    for(const site of bankApproaches){
      const added=bypass(p,q,site);
      if(!added.length)continue;
      if(!result)result=pts.slice(0,j);
      result.push(...added);
    }
    if(result)result.push(q);
  }
  return result?{...path,pts:result}:path;
}
