// Ships at their moorings, and what the crews and dockers have set down on the
// wharves. Xenophon has 110 triremes fitted out here within thirty days in the
// summer of 406 (Hell. 1.6.24). The berths themselves are conjectural.
import {ATTIC_SHORE,ATTIC_CHANNELS,ATTIC_MOLES,coastDistance} from './attic-coast.js';
import {PORT_FEATURES,PORT_VESSELS,bay,back,frame,quayJetties} from './port-layout.js';
import {quayObstacles} from './port-quay.js';
import {HILL_ROAD,insideTown,onHill} from './port-town.js';

const hash=(a,b)=>{const v=Math.sin(a*91.7+b*47.3)*43758.5453;return v-Math.floor(v)};
const toLine=(pts,x,z)=>{
  let best=1e9;
  for(let i=1;i<pts.length;i++){
    const [a,b]=pts[i-1],u=pts[i][0]-a,v=pts[i][1]-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)));
    best=Math.min(best,Math.hypot(x-a-t*u,z-b-t*v));
  }
  return best;
};
const SIZE={trireme:[18.5,3.3],merchant:[10.4,3.2],boat:[4.6,1.4]},DRAFT={trireme:17,merchant:19,boat:6.5};
const world=(f,u,v)=>{const c=Math.cos(f.yaw),s=Math.sin(f.yaw);return [f.shore[0]+u*c+v*s,f.shore[1]-u*s+v*c]};

let fleet;
export function portFleet(){
  if(fleet)return fleet;
  fleet=[];
  const taken=PORT_VESSELS.map(v=>({at:v.point,r:SIZE[v.type][0]}));
  const add=(type,[x,z],yaw,sail='furled',extra)=>{
    const [L]=SIZE[type];
    for(const k of [-1,0,1])if(coastDistance(x+k*L*Math.sin(yaw),z+k*L*Math.cos(yaw))>-DRAFT[type]*(x>-5400?4:1))return;
    if(Object.values(ATTIC_CHANNELS).some(p=>toLine(p,x,z)<24+L*.3))return;
    if(Object.values(ATTIC_MOLES).flat().some(p=>toLine(p,x,z)<12+L))return;
    // Long hulls may lie side by side, so measure across each of them.
    for(const o of taken){
      const dx=x-o.at[0],dz=z-o.at[1],side=o.yaw===undefined?null:Math.abs(dx*Math.cos(o.yaw)-dz*Math.sin(o.yaw)),along=o.yaw===undefined?0:Math.abs(dx*Math.sin(o.yaw)+dz*Math.cos(o.yaw));
      const parallel=side!==null&&Math.abs(Math.sin(o.yaw-yaw))<.2;
      if(parallel?side<o.w+SIZE[type][1]+1.2&&along<o.r+L+1:Math.hypot(dx,dz)<o.r+L)return;
    }
    taken.push({at:[x,z],r:L,yaw,w:SIZE[type][1]});
    fleet.push({type,at:[x,z],yaw,sail,...extra});
  };
  for(const f of PORT_FEATURES)if(f.kind==='quay'){
    // Lighters carry cargo in from the ships that lie further out.
    const kept=u=>quayJetties(f).some(a=>Math.abs(a-u)<7.5||Math.abs(a-4.9-u)<7.5);
    for(let u=-f.span/2+4;u<f.span/2;u+=9)if(!kept(u)&&hash(u,f.shore[0])<.8)add('boat',world(f,u,12.5+3*hash(u,2)),f.yaw+Math.PI/2+(hash(u,3)-.5)*1.1,'none');
    for(const [row,share] of [[52,.85],[82,.5]])for(let u=-f.span/2+4;u<f.span/2;u+=12.4)
      if(hash(u,row+f.shore[1])<share)add('merchant',world(f,u,row+3*hash(u,5)),f.yaw+Math.PI+(hash(u,6)-.5)*.16);
  }
  // Triremes drawn up off the sheds, sterns to the land and ready to leave.
  for(const f of PORT_FEATURES)if(f.kind==='shipsheds'){
    const share=f.port==='kantharos'?.55:.30;
    for(let u=-f.span/2+6;u<f.span/2-5;u+=9.8)if(hash(f.shore[0],u)<share)add('trireme',world(f,u,47+4*hash(u,1)),f.yaw+(hash(u,8)-.5)*.1,'none');
  }
  // Ships riding at anchor in the great harbour, and small craft everywhere.
  for(let i=0;i<300;i++){
    const x=-8250+920*hash(i,11),z=2600+850*hash(i,12);
    if(coastDistance(x,z)>-45)continue;
    const kind=hash(i,13);
    if(i<70)add(kind<.75?'merchant':'trireme',[x,z],-.5+.5*hash(i,14),kind<.3?'set':kind<.75?'furled':'none');
    else if(i<150)add('boat',[x,z],6.28*hash(i,15),kind<.5?'set':'none');
  }
  for(let i=0;i<34;i++){
    add('boat',[-6985+300*hash(i,21),3700+330*hash(i,22)],6.28*hash(i,23),'none');
    add('boat',[-5960+260*hash(i,24),3700+230*hash(i,25)],6.28*hash(i,26),'none');
    // The fishermen of Phaleron, whose small fry were a byword (Ar. Ach. 901).
    add('boat',[-3700+900*hash(i,27),4040+420*hash(i,28)],6.28*hash(i,29),hash(i,30)<.6?'set':'none');
  }
  return fleet;
}

// Open shore, where boats are hauled out and nets dried on poles.
let strand;
export function boatStrand(){
  if(strand)return strand;
  strand=[];
  const beach=(a,b,gap)=>{
    const f=frame(a,b);
    for(let u=-f.len/2+8;u<f.len/2-7;u+=gap){
      const h=hash(u,a[0]),v=h<.62?-7-2*hash(u,3):-17-3*hash(u,4),[x,z]=f.point(u,v);
      strand.push({kind:h<.62?'boat':'nets',x,z,yaw:f.yaw+(hash(u,5)-.5)*.5});
    }
  };
  beach([-7930,2630],[-7810,2520],9);beach([-7810,2520],[-7700,2510],8.5);beach([-7700,2510],[-7580,2570],9);
  beach([-7950,2770],[-7930,2630],10);beach([-7440,3240],[-7530,3380],14);
  beach([-3230,4000],[-3410,3980],10);beach([-3990,3710],[-3740,3860],15);
  return strand;
}
// Worn rock along the outer shore of Akte, Mounichia and Eetioneia.
let rocks;
export function shoreRocks(){
  if(rocks)return rocks;
  rocks=[];
  const run=(from,to,gap)=>{
    const i=ATTIC_SHORE.findIndex(p=>p[0]===from[0]&&p[1]===from[1]),j=ATTIC_SHORE.findIndex(p=>p[0]===to[0]&&p[1]===to[1]);
    for(let k=i;k<j;k++){
      const f=frame(ATTIC_SHORE[k],ATTIC_SHORE[k+1]);
      for(let u=-f.len/2;u<f.len/2;u+=gap*(.4+1.2*hash(u,k))){
        const [x,z]=f.point(u,-3+8*hash(u,k+.5));
        if(Object.values(ATTIC_MOLES).flat().some(p=>toLine(p,x,z)<5))continue;
        rocks.push({x,z,size:.5+2.3*hash(u,k+2)**2.4,yaw:6.28*hash(u,k+3),flat:.45+.4*hash(u,k+4)});
      }
    }
  };
  run([-8480,3190],[-8260,3360],3.2);run([-8210,3560],[-8840,3890],4);
  run([-7090,4330],[-6840,4150],3);run([-6735,4160],[-5810,3990],3);run([-5660,3810],[-5500,3280],4.2);
  // Limestone breaking through the crown of the hill of Mounichia.
  for(let i=0;i<95;i++){
    const a=6.28*hash(i,41),r=390*Math.sqrt(hash(i,42)),big=hash(i,46);
    for(let j=0;j<5+9*big;j++){
      const k=i*17+j,d=(2+9*big)*hash(k,47),x=-6222+r*Math.sin(a)+d*Math.sin(j*2.4),z=3424+r*Math.cos(a)+.6*d*Math.cos(j*2.4);
      if(toLine(HILL_ROAD.pts,x,z)<8||insideTown(x,z)||!onHill(x,z))continue;
      rocks.push({x,z,size:.4+(.8+1.5*big)*hash(k,43),yaw:a+.5*hash(k,44),flat:.28+.4*hash(k,45)});
    }
  }
  return rocks;
}

// One slip in five or so stands empty: its ship is out with the fleet that
// sailed for Arginousai (Xen. Hell. 1.6.24).
let slips;
export function slippedShips(){
  if(slips)return slips;
  slips=[];
  for(const f of PORT_FEATURES)if(f.kind==='shipsheds')for(let i=0;i<f.count;i++){
    const v0=Math.sin((f.shore[0]+i)*12.9898+f.shore[1]*78.233)*43758.5453,h=v0-Math.floor(v0);
    if(h<.24)continue;
    const v=back+22.5+h*3,[x,z]=world(f,bay*(i+.5)-f.span/2,v);
    slips.push({x,y:.84-v/12,z,yaw:f.yaw});
  }
  return slips;
}

export function fleetObstacles(target){
  for(const {x,z,yaw} of slippedShips())target.addOBB({cx:x,cz:z,rotY:yaw,halfW:1.5,halfD:16.6,minY:-3,maxY:9,tag:'port:slipped'});
  quayObstacles(target);
  for(const {type,at:[cx,cz],yaw} of portFleet()){
    const [halfW,halfD]=type==='boat'?[1,3.3]:type==='trireme'?[1.9,16.5]:[2.2,8];
    target.addOBB({cx,cz,rotY:yaw,halfW,halfD,minY:-3,maxY:2.1,tag:'port:'+type});
  }
  for(const {kind,x,z,yaw} of boatStrand())target.addOBB({cx:x,cz:z,rotY:yaw,halfW:kind==='boat'?1.1:2.4,halfD:kind==='boat'?3.9:.3,minY:-1,maxY:4,tag:'port:'+kind});
}
