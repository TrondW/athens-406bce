// The square that bore Hippodamos' name (Xen. Hell. 2.4.11; Andoc. 1.45), the
// furniture of the wide streets, and the fort on the crown of Mounichia. The
// town had a square and fine streets; everything about their fittings here is
// conjectural.
import {PORT_STREETS,layTownFloors} from './port-layout.js';
import {portTown,toGrid,unclaimed} from './port-town.js';

const hash=(a,b)=>{const v=Math.sin(a*63.7+b*151.3)*43758.5453;return v-Math.floor(v)};
export const SQUARE={x:-6964,z:3281,yaw:.4645,w:38.6,d:30.6,lift:.05};
const c=Math.cos(SQUARE.yaw),s=Math.sin(SQUARE.yaw);
export const square=(u,v)=>[SQUARE.x+c*u+s*v,SQUARE.z-s*u+c*v];
export const fromSquare=(x,z)=>[(x-SQUARE.x)*c-(z-SQUARE.z)*s,(x-SQUARE.x)*s+(z-SQUARE.z)*c];
// A portico along the upper side. Its floor clears the bank behind, so the
// front goes down to the square in broad steps that also serve as seats.
export const STOA={u0:-6,u1:30,back:-31,front:-21,floor:34.02,riser:.2,tread:.34,steps:9,bays:12,height:4.7};

export const FORT={x:-6236,z:3418,yaw:.4,w:33,d:24};

let furniture;
export function avenueThings(){
  if(furniture)return furniture;
  furniture=[];
  const goods=['wineShop','lamps','sausages','barber','figurines','books','butcher','perfume'];
  let n=0;
  for(const f of PORT_STREETS)if(/avenue|cross/.test(f.id)&&f.width>12){
    const [a,b]=f.pts,len=Math.hypot(b[0]-a[0],b[1]-a[1]),tx=(b[0]-a[0])/len,tz=(b[1]-a[1])/len;
    const others=PORT_STREETS.filter(o=>o!==f);
    const near=(x,z)=>others.some(o=>o.pts.slice(1).some((q,i)=>{
      const p=o.pts[i],u=q[0]-p[0],v=q[1]-p[1],t=Math.max(0,Math.min(1,((x-p[0])*u+(z-p[1])*v)/(u*u+v*v)));
      return Math.hypot(x-p[0]-t*u,z-p[1]-t*v)<o.width/2+3.5;
    }));
    // Nothing stands in the mouth of a lane.
    const mouth=(x,z)=>{const [i,k]=toGrid(x,z);return portTown().streets.some(r=>i>r.i0-1.9&&i<r.i1+1.9&&k>r.s0-1.9&&k<r.s1+1.9)};
    // Planes down both sides, with something of use between most of them.
    for(const side of [-1,1])for(let t=14+side*3,i=0;t<len-10;t+=9.5,i++){
      const off=side*5.5,x=a[0]+tx*t-tz*off,z=a[1]+tz*t+tx*off;
      if(near(x,z)||mouth(x,z))continue;
      // Faces the middle of the street.
      const yaw=Math.atan2(tz*side,-tx*side);
      const h=hash(i+side*7,len),kind=i%2===0?'plane':h<.16?'well':h<.40?'bench':h<.80?'stall':h<.90?'herm':'';
      if(kind)furniture.push({kind,x,z,yaw,goods:kind==='stall'?goods[n++%goods.length]:undefined,street:f.id});
    }
  }
  // Planes stand in the corners the slanting links leave between the houses.
  for(const f of PORT_STREETS)if(/link/.test(f.id))for(let k=1;k<f.pts.length;k++){
    const [a,b]=[f.pts[k-1],f.pts[k]],len=Math.hypot(b[0]-a[0],b[1]-a[1]),tx=(b[0]-a[0])/len,tz=(b[1]-a[1])/len;
    for(const side of [-1,1])for(let t=9+side*4;t<len-8;t+=17){
      const off=side*(f.width/2+3.4+2*hash(t,side)),x=a[0]+tx*t-tz*off,z=a[1]+tz*t+tx*off;
      if(!unclaimed(x,z,1.9)||furniture.some(o=>Math.hypot(o.x-x,o.z-z)<7))continue;
      const yaw=Math.atan2(tz*side,-tx*side),h=hash(t+k,side*3);
      furniture.push({kind:h<.72?'plane':h<.86?'bench':'well',x,z,yaw,street:f.id});
    }
  }
  // The open ground below the square: hawkers and benches under more planes.
  for(let v=36,row=0;v<56;v+=6.5,row++)for(let u=-34+(row%2)*4;u<36;u+=8,n++){
    const [x,z]=square(u+hash(u,v)*1.6,v+hash(v,u)*1.6);
    if(!unclaimed(x,z,2.4))continue;
    const kind=['plane','stall','bench','plane','stall'][n%5];
    furniture.push({kind,x,z,yaw:SQUARE.yaw+Math.PI*(hash(u,v+1)<.5),goods:kind==='stall'?goods[n%goods.length]:undefined,street:'square'});
  }
  return furniture;
}
export const placeTrees=()=>avenueThings().filter(o=>o.kind==='plane').map(({x,z})=>({x,z,kind:'plane',small:true,site:'piraeus'}));

const steps=v=>Math.floor((v-STOA.front)/STOA.tread);
function floors(x,z,ground){
  if(x<-7030||x>-6900||z<3215||z>3345)return null;
  const [u,v]=fromSquare(x,z);
  if(u>STOA.u0-.4&&u<STOA.u1+.4&&v>STOA.back-.4){
    if(v<=STOA.front)return STOA.floor;
    const k=steps(v);
    if(k<STOA.steps)return Math.max(ground(x,z)+SQUARE.lift,STOA.floor-STOA.riser*(k+1));
  }
  return Math.abs(u)<SQUARE.w&&Math.abs(v)<SQUARE.d?ground(x,z)+SQUARE.lift:null;
}
layTownFloors(floors);

const solids={well:[.8,.8,1.1],bench:[1,.3,.5],stall:[1.05,.6,2.2],herm:[.25,.25,1.8]};
export function placeObstacles(world){
  const box=(u,v,w,d,minY,maxY,tag='port:stoa')=>{const [cx,cz]=square(u,v);world.addOBB({cx,cz,rotY:SQUARE.yaw,halfW:w/2,halfD:d/2,minY,maxY,tag})};
  const {u0,u1,back,front,floor,bays}=STOA,mid=(u0+u1)/2,len=u1-u0,step=len/bays;
  box(mid,back+.3,len,.6,floor-3,floor+7);
  for(const u of [u0+.3,u1-.3])box(u,(back+front)/2-.6,.6,front-back-1.2,floor-3,floor+7);
  box(mid,back+.95,len-3,.5,floor-1,floor+.45,'port:bench');
  const column=(u,v,radius)=>{const [cx,cz]=square(u,v);world.addCylinder({cx,cz,radius,minY:floor-2,maxY:floor+6,tag:'port:stoa'})};
  for(let i=0;i<=bays;i++)column(u0+.45+(len-.9)*i/bays,front-.55,.36);
  for(let i=1;i<bays;i+=2)column(u0+step*(i+1),(back+front)/2,.27);
  for(const {kind,x,z,yaw} of avenueThings())if(solids[kind]){
    const [halfW,halfD,h]=solids[kind];
    world.addOBB({cx:x,cz:z,rotY:yaw,halfW,halfD,minY:-1,maxY:60+h,tag:'port:'+kind});
  }
  // The fort: four walls with a gate to the south.
  const F=FORT,C=Math.cos(F.yaw),S=Math.sin(F.yaw);
  const wall=(u,v,w,d)=>world.addOBB({cx:F.x+C*u+S*v,cz:F.z-S*u+C*v,rotY:F.yaw,halfW:w,halfD:d,minY:60,maxY:100,tag:'port:fort'});
  wall(0,-F.d,F.w+1.6,1.6);wall(-F.w,0,1.6,F.d);wall(F.w,0,1.6,F.d);
  for(const e of [-1,1])wall(e*(F.w/2+1.4),F.d,F.w/2-1.2,1.6);
  wall(0,-F.d+6.2,18,2.6);
}
export const inFort=(x,z,r=0)=>{
  const u=x-FORT.x,v=z-FORT.z,C=Math.cos(FORT.yaw),S=Math.sin(FORT.yaw);
  return Math.abs(u*C-v*S)<FORT.w+3+r&&Math.abs(u*S+v*C)<FORT.d+3+r;
};
