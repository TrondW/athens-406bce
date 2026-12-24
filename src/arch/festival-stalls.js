// Temporary pitches flanking the Dionysian court, in metres. The locations,
// timber joinery and colours are scenic choices. Ground samples include the
// raised oval, path ribbons and soil between them.
import {MeshBuilder,boxC} from './geom.js';
import {ensureStoneUV} from './temple-distance.js';
import {linenRoof} from '../city/market-frames.js';

export const festivalStalls=[
  {x:86.2,z:144.2,ry:.48,tint:0xc2b296},
  {x:112.4,z:143.8,ry:-.52,tint:0x9a5c46},
];
export const festivalBasket=[1.115,.789];
export const supplyTables=[
  {x:82,z:136,ry:.22},
  {x:111.84,z:140.43,ry:-.35},
];
const bearings=[3.02,1.98,2.1,2.49];

function station(ground,{x,z,ry}){
  const c=Math.cos(ry),s=Math.sin(ry),y=ground(x,z);
  const locate=(u,v)=>[x+u*c+v*s,z-u*s+v*c];
  const level=(u,v)=>ground(...locate(u,v))-y;
  function leg(m,u,v,h,w){
    let bottom=level(u,v);
    for(const du of [-w/2,w/2])for(const dv of [-w/2,w/2])
      bottom=Math.min(bottom,level(u+du,v+dv));
    bottom-=.013;
    boxC(m,u,(bottom+h)/2,v,w,h-bottom,w,.004);
  }
  return {y,locate,level,leg};
}

function counter(m,leg,width,depth,top,z){
  const dx=width*.5-.12,dz=depth*.5-.097;
  for(let j=0;j<4;j++){
    const v=z+(j-1.5)*depth*.25;
    boxC(m,0,top-.025,v,width,.05,depth*.25-.003,.003);
  }
  for(const side of [-1,1]){
    boxC(m,side*dx,top-.087,z,.095,.074,depth-.045,.004);
    for(const end of [-1,1])leg(m,side*dx,z+end*dz,top-.124,.086);
    boxC(m,0,top-.101,z+side*dz,2*dx-.09,.102,.052,.004);
    m.push().translate(side*(dx-.148),top-.213,z-dz).rotateZ(-side*.62);
    boxC(m,0,0,0,.36,.052,.056,.003);
    m.pop();
  }
}

export function festivalStand(ground,site,index){
  const m=new MeshBuilder(),{leg,locate,y}=station(ground,site);
  const [w,d,rear,front]=bearings;
  const slope=Math.atan2(front-rear,d);
  for(const end of [-1,1]){
    const top=(end>0?front:rear)-.02;
    for(const side of [-1,1])leg(m,side*w/2,end*d/2,top-.084,.103);
    // Turn the broad face to match the awning. A level crossbar cut
    // through the cloth on the low side, even with a taut centre.
    m.push().translate(0,top-.042/Math.cos(slope),end*d/2).rotateX(-slope);
    boxC(m,0,0,0,w+.116,.084,.078,.006);
    m.pop();
  }
  // Both side rails follow the pitch. Drop the inner edge below the
  // seam so that the first fold of the cloth does not pass through it.
  const seat=(rear+front)/2-.02-.044/Math.cos(slope);
  for(const side of [-1,1]){
    m.push().translate(side*(w/2+.016),seat,0).rotateX(-slope);
    boxC(m,0,0,0,.066,.088,Math.hypot(d,front-rear)-.078,.005);
    m.pop();
  }
  // Leave space between the shoppers, the front posts and the counter.
  counter(m,leg,2.4,.82,.86,-.184);
  const frame=m.geometry();
  ensureStoneUV(frame);
  const cloth=linenRoof(index,bearings,.075,true).translate(0,.002,0);
  return {frame,cloth,locate,y};
}

// Slatted boxes sit on level crosspieces above the slope. Give each
// corner its own leg length. Only the top box has equal feet.
function crate(m,leg,x,z,top){
  for(const side of [-1,1]){
    const u=x+side*.246,v=z+side*.196;
    for(const end of [-1,1])leg(m,u,z+end*.196,top,.048);
    for(let j=0;j<4;j++){
      const y=top-.049-j*.092;
      boxC(m,x,y,v+side*.033,.56,.081,.021,.002);
      boxC(m,u+side*.033,y,z,.021,.081,.436,.002);
    }
    boxC(m,x,top-.385,v,.56,.044,.063,.002);
  }
  for(let j=0;j<4;j++)boxC(m,x+(j-1.5)*.11,top-.348,z,.107,.033,.418,.002);
}

export function festivalStores(ground){
  const m=new MeshBuilder();
  for(const site of supplyTables){
    const {y,leg,level}=station(ground,site);
    m.push().translate(site.x,y,site.z).rotateY(site.ry);
    counter(m,leg,1.29,.71,.78,0);
    for(const side of [-1,1]){
      const x=side*.973,z=-side*.117;
      const top=Math.max(...[-.28,.28].flatMap(dx=>[-.23,.23].map(dz=>level(x+dx,z+dz))))+.439;
      crate(m,leg,x,z,top);
      if(side<0){
        const foot=(m,u,v,h,w)=>boxC(m,u,(top+h)/2,v,w,h-top,w,.003);
        crate(m,foot,x,z,top+.407);
      }
    }
    m.pop();
  }
  const g=m.geometry();
  ensureStoneUV(g);
  return g;
}

// The front of the awning is open. Give each post and the narrow counter
// its own footprint so visitors can still stand under the cloth.
export function festivalObstacles(ground){
  const boxes=[];
  function add({x,z,ry},u,v,w,d,h){
    const cx=x+Math.cos(ry)*u+Math.sin(ry)*v,cz=z-Math.sin(ry)*u+Math.cos(ry)*v;
    const y=ground(cx,cz);
    boxes.push({cx,cz,halfW:w/2,halfD:d/2,rotY:ry,minY:y-.4,maxY:y+h,
      tag:'prop:festival-stall',blocksCamera:false});
  }
  const [w,d,rear,front]=bearings;
  for(const site of festivalStalls){
    add(site,0,-.184,2.4,.82,.86);
    for(const side of [-1,1])for(const end of [-1,1])
      add(site,side*w/2,end*d/2,.103,.103,end<0?rear:front);
  }
  for(const site of supplyTables){
    add(site,0,0,1.29,.71,.78);
    for(const side of [-1,1])add(site,side*.973,-side*.117,.56,.48,side<0?.846:.439);
  }
  return boxes;
}
