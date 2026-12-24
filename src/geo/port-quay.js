// What stands on the three wharves of the Emporion, and who works there.
// One plan serves the models, the collisions and the people.
//
// u runs along the shore and v towards the water, from each wharf's middle.
// The walk along the front, v -1.8 to 2, stays open, and so do the heads of
// the jetties and stairs and the bays where a street arrives.
//
// Evidence: the officers of the port are in Ath. Pol. 51 (ten metronomoi, five
// of them for Piraeus; ten overseers of the harbour) and in the grain law of
// Lysias 22. Samples were shown and money changed at the Deigma (Xen. Hell.
// 5.1.21; Dem. 35.29). The goods follow Hermippos fr. 63, a list of the 420s:
// hides and salt fish, grain, sailcloth and papyrus, figs, ivory, carpets.
// Where each thing stands is invented.
import {PORT_FEATURES,quayBay,quayJetties} from './port-layout.js';

const hash=(a,b)=>{const v=Math.sin(a*41.3+b*97.1)*43758.5453;return v-Math.floor(v)};
// Half width, half depth and height of the solid part.
export const quaySolids={
  scales:[1.0,.75,2.4],measures:[1.1,.4,1.1],bank:[.78,.42,1],scribe:[.75,.42,1],samples:[1.15,.42,1],
  grain:[1.35,.85,1.5],bales:[1.15,.75,1.4],timber:[2.85,.85,1.5],crane:[1.0,.85,6],
  salt:[1.05,.6,1],ware:[1.1,.6,1.1],hides:[.85,.6,.8],papyrus:[.85,.5,1],anchors:[1.05,.6,.7],
  sail:[1.9,.95,.35],chian:[1.1,.8,1.4],mende:[1.1,.8,1.4],thasos:[1.1,.8,1.4],
  chianRow:[.95,.5,1],mendeRow:[.95,.5,1],thasosRow:[.95,.5,1],
};
const desks={
  'emporion-centre':['bank','scales','samples','measures','bank','scribe','samples','bank'],
  'emporion-north':['measures','scales','chianRow','scribe','samples','scales','thasosRow'],
  'emporion-south':['scales','scribe','samples','bank','measures','mendeRow'],
};
const open=['chian','grain','bales','mende','ware','thasos','grain','papyrus'];
const front=['chianRow','salt','anchors','bales','mendeRow','grain','sail','thasosRow','ware'];
const rear=['timber','grain','sail','thasos','hides','chian','salt','bales'];

let plan;
export function quayPlan(){
  if(plan)return plan;
  plan=[];
  let a=0,b=0,c=0;
  for(const f of PORT_FEATURES)if(f.kind==='quay'){
    const cos=Math.cos(f.yaw),sin=Math.sin(f.yaw),k0=f.shore[0];
    const put=(kind,u,v,turn=0,extra={})=>plan.push({kind,u,v,turn,feature:f.id,yaw:f.yaw+turn,
      x:f.shore[0]+u*cos+v*sin,y:1.6,z:f.shore[1]-u*sin+v*cos,...extra});
    for(let i=0;i<f.count;i++){
      const u=quayBay(f,i),h=n=>hash(i*3+n,k0),wob=n=>(h(n)-.5)*.2;
      const road=(f.id==='emporion-north'&&i>=f.count-2)||(f.id!=='emporion-north'&&i<=1);
      // Under the awnings: the desks, with goods on the other side.
      if(i%2){
        const kind=desks[f.id][(i-1)/2%desks[f.id].length];
        put(kind,u-.75,-3.75,wob(1));
        put(i%4===1?'anchors':'hides',u+1.25,-5.05,wob(2));
      }else if(i!==0||!road)put(open[a++%open.length],u-.5,-4.2,wob(3)),h(4)<.6&&put(front[(a*2)%front.length],u+1.9,-3.9,1.45+wob(5));
      // Along the edge, clear of stairs and gangways.
      const berth=i%5===2,stair=i%5===0,arrival=i%5===3;
      if(berth){
        put('crane',u-1.9,3.05);
        put(front[(b+3)%front.length],u+1.05,3.05,wob(6));
      }else if(arrival)put('chianRow',u+1.9,3.05,wob(7));
      else if(!stair)put(front[b++%front.length],u-1.55,3.1,wob(8));
      // Behind, against the foot of the portico, clear of its stair.
      if(!road&&i%3!==1)put(rear[c++%rear.length],u+wob(9)*3,-10.1,wob(10));
    }
  }
  return plan;
}

// Whether a spot is taken up by goods, with r metres around it.
export const onGoods=(x,z,r=.28)=>quayPlan().some(o=>{
  const dx=x-o.x,dz=z-o.z;
  if(Math.abs(dx)>4||Math.abs(dz)>4)return false;
  const c=Math.cos(o.yaw),s=Math.sin(o.yaw),[w,d]=quaySolids[o.kind];
  return Math.abs(dx*c-dz*s)<w+r&&Math.abs(dx*s+dz*c)<d+r;
});

export function quayObstacles(target){
  for(const {kind,x,z,yaw} of quayPlan()){
    if(kind==='sail')continue;
    const [halfW,halfD,h]=quaySolids[kind];
    target.addOBB({cx:x,cz:z,rotY:yaw,halfW,halfD,minY:1,maxY:1.6+h,tag:'port:'+kind});
  }
}

// Porters go between the ships and the goods along the front with their loads.
// Two to a jetty, a metre apart. The one on the side they turn to keeps nearer
// the edge, so that neither crosses the other's way or that of the next jetty.
export function porterPaths(){
  const paths=[];
  for(const f of PORT_FEATURES)if(f.kind==='quay'){
    const c=Math.cos(f.yaw),s=Math.sin(f.yaw),at=(u,v)=>[f.shore[0]+u*c+v*s,f.shore[1]-u*s+v*c];
    quayJetties(f).forEach((u,k)=>{
      const way=u>0?-1:1;
      paths.push([at(u+way*.5,24),at(u+way*.5,4),at(u+way*.5,1.1),at(u+way*10,.7)]);
      paths.push([at(u-way*.5,22),at(u-way*.5,-.5),at(u+way*12,-.9)]);
    });
  }
  return paths;
}
