// Where people stand, sit and walk in Piraeus: porters, sellers and clerks on
// the wharves, crews at the sheds, neighbours in the streets and the square.
import {PORT_FEATURES,PORT_STREETS,grid,quayBay} from './port-layout.js';
import {onGoods,porterPaths,quayPlan} from './port-quay.js';
import {STOA,avenueThings,square} from './port-places.js';
import {portTown} from './port-town.js';

export const PORT_DISTRICTS=['port_emporion','port_navy','port_town'];
const hash=(a,b)=>{const v=Math.sin(a*57.1+b*113.9)*43758.5453;return v-Math.floor(v)};
// Citizen types of living/crowds.js: working and trading men, then women.
const men=[0,1,2,1,6,1],women=[3,4,7,8];

const line=(id,pts)=>{
  const cum=[0];
  for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
  return {road:{id,pts},cum,total:cum.at(-1),closed:false};
};
const walker=(explicitDistrict,archIdx,pre,n,laneOffset=0,dir=1)=>({kind:'walker',archIdx,pre,u:hash(n,21),dir,speed:(.92+.2*hash(n,22))/pre.total,
  laneOffset,phase:6.28*hash(n,23),scale:.95+.1*hash(n,24),strideAmp:1,explicitDistrict});
let porters;
// The older crowd's porters. Their loads are drawn by world/port-loads.js, from
// the same steps. The townspeople have porterPosts() in living/folk-stages.js.
export const portPorters=()=>porters??=porterPaths().flatMap((pts,i)=>[0,1].map(k=>
  ({...walker('port_emporion',[1,2,1,6][(i+k)%4],line('port-porters-'+i,pts),i*2+k),u:(.17+.5*k+.11*i)%1,load:['yoke','sack','jar','yoke'][(i+k)%4]})));

export function portPeople(){
  const out=[];
  let n=0;
  const add=(explicitDistrict,x,z,yaw,{woman=.2,roam=0}={})=>{
    const h=hash(++n,3),list=h<woman?women:men,archIdx=list[Math.floor(hash(n,4)*list.length)];
    out.push({kind:roam?'wander':'circle',archIdx,x,z,cx:x,cz:z,yaw,wanderR:roam,phase:6.28*hash(n,5),scale:.94+.12*hash(n,6),strideAmp:0,explicitDistrict});
  };
  // Two or three people turned to one another.
  const talk=(where,x,z,options)=>{
    const count=hash(++n,7)<.6?2:3,turn=6.28*hash(n,8);
    for(let i=0;i<count;i++){const a=turn+6.28*i/count;add(where,x+.62*Math.sin(a),z+.62*Math.cos(a),a+Math.PI,options)}
  };
  // Someone behind the desk or the goods, and customers before it.
  const serve={scales:[[.1,-1.05,0],[-.75,1.25,3.0],[.5,1.35,3.5]],measures:[[-.2,-.75,0],[.6,1.0,3.3]],bank:[[-.35,1.0,3.1],[.45,1.1,3.5]],
    scribe:[[.1,1.05,3.2]],samples:[[.35,-1.2,0],[-.6,1.05,3.1],[.55,1.0,3.3]],grain:[[1.75,.35,-1.6]],bales:[[-1.5,.2,1.6]],salt:[[-.1,-.95,0]],ware:[[-.1,1.0,3.1]]};
  for(const o of quayPlan()){
    const c=Math.cos(o.yaw),s=Math.sin(o.yaw);
    for(const [u,v,turn] of serve[o.kind]??[])if(hash(++n,11)<.86&&!(o.v>0&&v>.9)&&!onGoods(o.x+c*u+s*v,o.z-s*u+c*v))
      add('port_emporion',o.x+c*u+s*v,o.z-s*u+c*v,o.yaw+turn+(hash(n,12)-.5)*.3,{woman:.08});
  }
  for(const f of PORT_FEATURES){
    if(!f.shore)continue;
    const c=Math.cos(f.yaw),s=Math.sin(f.yaw),at=(u,v)=>[f.shore[0]+u*c+v*s,f.shore[1]-u*s+v*c];
    if(f.kind==='quay')for(let i=1;i<f.count;i++){
      const u=quayBay(f,i);
      if(hash(i,f.shore[0])<.62)talk('port_emporion',...at(u-1.4+2.6*hash(i,5),-7.9-.6*hash(i,1)),{woman:.14});
      if(i%2===0&&hash(i,f.shore[1])<.6)talk('port_emporion',...at(u-1.2+3*hash(i,6),-16.7-1.6*hash(i,7)),{woman:.1});
    }
    // Ship's gangs beside the hulls, under the outriggers.
    if(f.kind==='shipsheds')for(let i=0;i<f.count;i++)if(hash(i,f.shore[0])<.45)
      add('port_navy',...at(6.48*(i+.5)-f.span/2+(hash(i,4)<.5?-2.45:2.45),2-30*hash(i,5)),f.yaw+Math.PI*2*hash(i,6),{woman:0});
  }
  out.push(...portPorters());
  // The square: round the stalls and the altar, on the steps and under the roof.
  for(const [u,v,r,k] of [[-18,10,6.4,5],[0,11,6.4,5],[18,12.5,6.4,5],[0,-4,3.4,3],[13,-11,2.6,2],[-17,-15,2.4,2],[24,-3,4,2],[-8,-9,3,2],[9,3,2.5,1],[-27,4,2.5,2]])
    for(let i=0;i<k;i++){const a=6.28*(i+hash(u,i)*.6)/k,q=r*(.8+.35*hash(i,v));talk('port_town',...square(u+q*Math.sin(a),v+q*Math.cos(a)),{woman:.3})}
  for(let i=0;i<9;i++)talk('port_town',...square(STOA.u0+3+3.6*i+hash(i,2),i%2?-23.6-.8*hash(i,3):-28.2),{woman:.2});
  for(const [k,pts] of [[0,[[-32,22],[-9,20],[9,21],[33,24]]],[1,[[-33,-2],[-12,-1],[8,-7.5],[32,-9]]],[2,[[-10,27],[-9,2],[-13,-22]]],[3,[[9,26],[9.5,6],[11,-14]]]])
    for(let i=0;i<3;i++){const w=++n;out.push(walker('port_town',[1,3,0,7,2,8][w%6],line('port-square-'+k,pts.map(p=>square(...p))),w,(i-1)*.8,i%2?1:-1))}
  // At a few doors, and out on the wider streets.
  for(const p of portTown().plots){
    const h=hash(p.key*71,p.b);
    if(h<.032)talk('port_town',...grid(p.street+p.side*(p.main?.9:1.0),(p.s0+p.s1)/2+2),{woman:.42});
    else if(p.main&&h<.075)add('port_town',...grid(p.street+p.side*.7,p.s0+3),6.28*h*7,{woman:.35});
  }
  for(const o of avenueThings()){
    const front=v=>[o.x+Math.sin(o.yaw)*v,o.z+Math.cos(o.yaw)*v];
    if(o.kind==='stall'){add('port_town',...front(-1.05),o.yaw,{woman:.3});if(hash(++n,46)<.45)talk('port_town',...front(1.75),{woman:.4})}
    if(o.kind==='well')add('port_town',...front(1.35),o.yaw+Math.PI,{woman:1});
  }
  for(const f of PORT_STREETS)if(/avenue|cross/.test(f.id)){
    const pre=line('port-'+f.id,f.pts),count=Math.round(pre.total/52);
    for(let i=0;i<count;i++){const w=++n;out.push(walker('port_town',[1,0,2,3,1,7,2,4][w%8],pre,w,(i%2?1:-1)*(1.3+1.2*hash(w,9)),i%3?1:-1))}
  }
  return out;
}

// Seated: bankers and clerks at their tables, sail-menders, idlers on the steps.
export function portSeated(){
  const out=[];
  let n=0;
  const sit=(seatGroup,x,y,z,yaw,archIdx,on=.34)=>out.push({archIdx,seatGroup,x:x+on*Math.sin(yaw),y,z:z+on*Math.cos(yaw),yaw,phase:6.28*hash(++n,31),scale:.95+.08*hash(n,32)});
  for(const o of quayPlan()){
    const c=Math.cos(o.yaw),s=Math.sin(o.yaw),put=(u,v,arch)=>sit('port-quay-'+Math.floor(o.x/60)+'.'+Math.floor(o.z/60),o.x+c*u+s*v,1.61,o.z-s*u+c*v,o.yaw,arch,.06);
    if(o.kind==='bank')put(.02,-.62,14);
    if(o.kind==='scribe')put(-.05,-.60,10);
    if(o.kind==='sail'){put(-.95,-1.17,10);put(.85,-1.17,14)}
  }
  for(let i=0;i<9;i++){
    const u=STOA.u0+2.6+3.7*i+1.4*hash(i,41),k=2+Math.floor(3*hash(i,42)),[x,z]=square(u,STOA.front+STOA.tread*(k+.35));
    sit('port-square',x,STOA.floor-STOA.riser*(k+3),z,.4645+(hash(i,43)-.5)*.5,[10,14,11,10][i%4]);
  }
  for(let i=0;i<7;i++){const [x,z]=square(STOA.u0+3.5+4.6*i+hash(i,44),STOA.back+.95);sit('port-square',x,STOA.floor,z,.4645,[14,10,11][i%3])}
  for(const o of avenueThings())if(o.kind==='bench')for(const e of [-.45,.45])if(hash(++n,45)<.7)
    sit('port-avenue-'+Math.floor(o.x/60)+'.'+Math.floor(o.z/60),o.x+e*Math.cos(o.yaw),undefined,o.z-e*Math.sin(o.yaw),o.yaw,[10,11,14,13][n%4],.08);
  return out;
}
